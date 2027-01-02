using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading;
using YagobiManager.Core;

namespace YagobiManager.Engine
{
    internal enum StepState { Pending, Active, Done, Skipped, Failed }

    internal sealed class StepInfo
    {
        public string Id;
        public string Title;
        public string Detail;
        public StepState State;
    }

    internal sealed class InstallOptions
    {
        public Edition Edition = Edition.Basic;
        public string GameDir;
        public bool ReplaceOldLoader = true;
        public bool DesktopShortcut = true;
        public string Action = "설치";      // 설치 / 업데이트 / 복구 / 판 바꾸기 / 되돌리기
        public string LogoFolder;            // set only when the person picked one by hand
        public string FaceFolder;            // face-dir-v1: same, for a face pack outside the FM27 문서 folder
        /// <summary>auto-update-v1: the mod first and Yagobi.exe last, so the open Yagobi window keeps showing
        /// "업데이트 중" until the very end and is closed only for the few seconds its own files are copied.</summary>
        public bool AppLast;
        /// <summary>hot-v1 (FM 켠 채 업데이트): FM27 may be running. install.ps1 -StageCore only builds the new core into
        /// core\&lt;version&gt;\ and writes core\next.txt; the loader in the game switches to it at a quiet moment.
        /// Yagobi.exe is replaced only when its files differ (its window closes and comes back for a few seconds).</summary>
        public bool StageCore;
    }

    /// <summary>install.ps1 -StageCore found no FM-켠-채 loader (an older install): a normal install with FM27 closed is needed.</summary>
    internal sealed class NoHotLoaderException : Exception
    {
        public NoHotLoaderException() : base("FM 켠 채 업데이트를 받을 수 없는 설치예요 (FM27을 끈 뒤 한 번 설치하면 돼요)") { }
    }

    /// <summary>
    /// Installs Yagobi.exe and one edition of the mod. Yagobi's files are copied here; the mod goes in through the
    /// edition's own install.ps1 (the same script the zip download and the in-game update use), started hidden
    /// with -Quiet so this window shows its progress. Runs on a worker thread; events come from that thread.
    /// </summary>
    internal sealed class InstallJob
    {
        public readonly List<StepInfo> Steps = new List<StepInfo>
        {
            new StepInfo { Id = "prepare", Title = "설치 파일 준비" },
            new StepInfo { Id = "app", Title = "야고비 프로그램 설치" },
            new StepInfo { Id = "loader", Title = "모드 로더 BepInEx 준비" },
            new StepInfo { Id = "firstrun", Title = "FM27 첫 실행 준비" },
            new StepInfo { Id = "sdk", Title = "빌드 도구 준비 (처음 한 번)" },
            new StepInfo { Id = "mod", Title = "시즌 결산 모드 넣기" },
            new StepInfo { Id = "finish", Title = "바로가기 · 등록" },
        };

        public event Action Changed;
        public event Action<string> Line;
        /// <summary>"game" (waiting for FM27 to close), "firstrun", "firstrun-manual", or null when nothing is awaited.</summary>
        public string Waiting { get; private set; }
        public double Percent { get; private set; }
        public string Error { get; private set; }
        public string LogFile { get; private set; }
        public bool Finished { get; private set; }
        /// <summary>hot-v1: StageCore found no FM-켠-채 loader (see <see cref="NoHotLoaderException"/>).</summary>
        public bool NoHotLoader { get; private set; }
        public bool Cancelled { get; private set; }

        private readonly InstallOptions _o;
        private Process _ps;
        private StreamWriter _log;
        private readonly object _gate = new object();

        public InstallJob(InstallOptions options) { _o = options; }

        private StepInfo Step(string id) { return Steps.First(s => s.Id == id); }

        private void Set(string id, StepState state, string detail = null)
        {
            lock (_gate)
            {
                var s = Step(id);
                if (state == StepState.Active)
                {
                    // Everything before an active step has ended: running ones are done, untouched ones were not needed.
                    foreach (var before in Steps.TakeWhile(x => x.Id != id))
                    {
                        if (before.State == StepState.Active) before.State = StepState.Done;
                        else if (before.State == StepState.Pending) { before.State = StepState.Skipped; before.Detail = before.Detail ?? "필요 없음"; }
                    }
                    Percent = 0;
                }
                s.State = state;
                if (detail != null) s.Detail = detail;
            }
            Fire();
        }

        private void Fire()
        {
            try { Changed?.Invoke(); } catch (Exception) { }
        }

        private void Log(string text)
        {
            lock (_gate)
            {
                try { _log?.WriteLine(DateTime.Now.ToString("HH:mm:ss") + "  " + text); _log?.Flush(); } catch (Exception) { }
            }
            try { Line?.Invoke(text); } catch (Exception) { }
        }

        public void Cancel()
        {
            Cancelled = true;
            var p = _ps;
            if (p != null) { try { Shell.KillScript(p.Id); } catch (Exception) { } }
        }

        public void Start()
        {
            var t = new Thread(Run) { IsBackground = true, Name = "install", Priority = ThreadPriority.BelowNormal };
            t.Start();
        }

        /// <summary>auto-update-v1: the same job on the calling thread (the hidden automatic update has no window to keep alive).</summary>
        public void RunNow() { Run(); }

        private void Run()
        {
            try
            {
                Directory.CreateDirectory(Shell.LogFolder);
                LogFile = Path.Combine(Shell.LogFolder, "setup-" + DateTime.Now.ToString("yyyyMMdd-HHmmss") + ".log");
                _log = new StreamWriter(LogFile, false, new UTF8Encoding(true));
                Shell.KeepNewest(Shell.LogFolder, "setup-*.log", 8, new[] { LogFile });
                Log("야고비 설치 프로그램 v" + Releases.Show(Payload.Version) + " · " + _o.Action + " · " + History.Ko(_o.Edition) + " · " + Environment.OSVersion.VersionString);
                Log("게임 폴더: " + _o.GameDir);

                // 1. unpack
                Set("prepare", StepState.Active);
                string package = Path.Combine(Shell.AppFolder, "package");
                string edition = Editions.Package(_o.Edition);
                bool recap = Editions.Light(_o.Edition);
                string staging = Path.Combine(Path.GetTempPath(), "yagobi-setup-" + Guid.NewGuid().ToString("N"));
                // recap-v1: the recap-only edition carries no Yagobi.exe (its files are not even unpacked)
                if (!recap) Payload.Extract("app.zip", Path.Combine(staging, "app"));
                Directory.CreateDirectory(Shell.AppFolder);
                Shell.TryDeleteFolder(package);
                Payload.Extract(edition + ".zip", Path.Combine(package, edition));
                Set("prepare", StepState.Done, Releases.Show(Payload.EditionVersion(_o.Edition)));
                if (Cancelled) throw new OperationCanceledException();

                bool wasOpen = false;
                if (_o.AppLast)
                {
                    // 3–6. the mod, through install.ps1 (auto-update-v1: before Yagobi.exe, see AppLast)
                    Set("loader", StepState.Active);
                    RunScript(Path.Combine(package, edition));
                    if (Cancelled) throw new OperationCanceledException();
                    wasOpen = CopyApp(staging);
                }
                else
                {
                    // 2. Yagobi.exe (fine while FM27 runs: only the game's own mod files are locked then)
                    wasOpen = CopyApp(staging);
                    if (Cancelled) throw new OperationCanceledException();

                    // 3–6. the mod, through install.ps1
                    Set("loader", StepState.Active);
                    RunScript(Path.Combine(package, edition));
                    if (Cancelled) throw new OperationCanceledException();
                }

                // 7. shortcuts, Apps & Features, history
                Set("finish", StepState.Active);
                Finish(wasOpen);
                Set("finish", StepState.Done);
                Finished = true;
                Log("완료");
                Fire();
            }
            catch (Exception e)
            {
                NoHotLoader = e is NoHotLoaderException;
                Error = Cancelled || e is OperationCanceledException ? "설치를 멈췄어요. 다시 실행하면 이어서 설치해요." : e.Message;
                Log("[실패] " + e);
                lock (_gate) foreach (var s in Steps.Where(s => s.State == StepState.Active)) s.State = StepState.Failed;
                Finished = true;
                Fire();
            }
            finally
            {
                lock (_gate) { try { _log?.Dispose(); } catch (Exception) { } _log = null; }
            }
        }

        /// <summary>Step 2: Yagobi.exe's files into Programs\Yagobi (the open window is closed first); true when one was open.</summary>
        private bool CopyApp(string staging)
        {
            if (Editions.Light(_o.Edition)) { RemoveApp(); Shell.TryDeleteFolder(staging); return false; }
            Set("app", StepState.Active);
            if (_o.StageCore && SameTree(Path.Combine(staging, "app"), Shell.AppFolder))
            {
                Shell.TryDeleteFolder(staging);
                Set("app", StepState.Done, "바뀐 것 없음 (창은 그대로)");
                return false;
            }
            bool wasOpen = Shell.CloseApp(Shell.AppFolder);
            CopyTree(Path.Combine(staging, "app"), Shell.AppFolder);
            File.WriteAllText(Path.Combine(Shell.AppFolder, "Yagobi.ini"), "Port=" + Game.LivePort(_o.GameDir), Encoding.ASCII);
            Shell.TryDeleteFolder(staging);
            Set("app", StepState.Done, wasOpen ? "열려 있던 창은 설치 뒤 다시 열어요" : @"AppData\Local\Programs\Yagobi");
            return wasOpen;
        }

        /// <summary>recap-v1: 결산만 keeps no Yagobi.exe. Coming from 야고비 전부, the program's own files go (the open window is
        /// closed first); this setup program, its package and every record (Y코인 · 카드 · 기록실 in %LOCALAPPDATA%\Yagobi)
        /// stay, so switching back to 전부 later picks the records up again.</summary>
        private void RemoveApp()
        {
            Set("app", StepState.Active, "야고비 프로그램 없이");
            int removed = 0;
            if (File.Exists(Shell.AppExe))
            {
                Shell.CloseApp(Shell.AppFolder);
                foreach (var file in Directory.GetFiles(Shell.AppFolder))
                {
                    string name = Path.GetFileName(file);
                    if (KeepInRecap(name)) continue;
                    for (int attempt = 0; ; attempt++)
                    {
                        try { File.Delete(file); removed++; break; }
                        catch (IOException) when (attempt < 10) { Thread.Sleep(500); }
                        catch (UnauthorizedAccessException) when (attempt < 10) { Thread.Sleep(500); }
                    }
                }
                foreach (var dir in Directory.GetDirectories(Shell.AppFolder))
                    if (!KeepInRecap(Path.GetFileName(dir))) Shell.TryDeleteFolder(dir);
                Log("야고비 프로그램 파일 " + removed + "개를 지웠어요 (기록은 그대로).");
            }
            Set("app", StepState.Skipped, removed > 0 ? "야고비 프로그램은 지움 · 기록은 그대로" : "필요 없음");
        }

        /// <summary>What stays in Programs\Yagobi for the recap-only edition: this program and the package it installs from.</summary>
        internal static bool KeepInRecap(string name)
        {
            return string.Equals(name, "Yagobi-Setup.exe", StringComparison.OrdinalIgnoreCase)
                || string.Equals(name, "package", StringComparison.OrdinalIgnoreCase)
                || string.Equals(name, "uninstall.ps1", StringComparison.OrdinalIgnoreCase);
        }

        private void RunScript(string editionFolder)
        {
            string script = Directory.GetFiles(editionFolder, "install.ps1", SearchOption.AllDirectories).FirstOrDefault();
            if (script == null) throw new FileNotFoundException("모드 설치 스크립트(install.ps1)를 찾지 못했어요.");
            string ps = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), "WindowsPowerShell", "v1.0", "powershell.exe");
            // No trailing backslash inside the quotes (\" would escape the quote); a drive root stays a root.
            string game = (_o.GameDir ?? "").TrimEnd('\\', '/');
            if (game.EndsWith(":")) game += "\\.";
            var info = new ProcessStartInfo(ps,
                "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File \"" + script + "\" -GameDir \"" + game + "\" -FromSetup -Quiet -ReplaceLoader " + (_o.ReplaceOldLoader ? "yes" : "no") + (_o.StageCore ? " -StageCore" : "")
                // recap-v1: the basic script is told which of its two forms to leave (the AI script has no such switch)
                + (_o.Edition == Edition.Ai ? "" : " -RecapOnly " + (Editions.Light(_o.Edition) ? "on" : "off") + " -Overlays " + Editions.Overlays(_o.Edition)))
            {
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                RedirectStandardInput = true,
                StandardOutputEncoding = Encoding.UTF8,
                StandardErrorEncoding = Encoding.UTF8,
                WorkingDirectory = Path.GetDirectoryName(script),
            };
            // A PSModulePath inherited from PowerShell 7 (e.g. this program started from a pwsh window) makes
            // Windows PowerShell 5.1 load 7's modules and lose Get-FileHash and friends; 5.1 rebuilds its own.
            info.EnvironmentVariables.Remove("PSModulePath");
            info.EnvironmentVariables["DOTNET_CLI_TELEMETRY_OPTOUT"] = "1";
            info.EnvironmentVariables["DOTNET_NOLOGO"] = "1";
            string failure = null;
            using (var p = new Process { StartInfo = info })
            {
                p.OutputDataReceived += (s, e) => { if (e.Data != null) failure = OnLine(e.Data) ?? failure; };
                p.Start();
                _ps = p;
                try { p.StandardInput.Close(); } catch (Exception) { }
                p.BeginOutputReadLine();
                // curl's progress bar redraws one line with \r; read the error stream ourselves so each redraw counts.
                var errors = new Thread(() =>
                {
                    try
                    {
                        var split = new LineSplitter();
                        var buffer = new char[512];
                        int n;
                        while ((n = p.StandardError.Read(buffer, 0, buffer.Length)) > 0)
                            foreach (var piece in split.Feed(buffer, n)) OnError(piece);
                        var last = split.Flush();
                        if (last != null) OnError(last);
                    }
                    catch (Exception) { }
                }) { IsBackground = true, Name = "install-stderr" };
                errors.Start();
                p.WaitForExit();
                errors.Join(3000);
                _ps = null;
                if (Cancelled) throw new OperationCanceledException();
                if (_o.StageCore && p.ExitCode == 3) throw new NoHotLoaderException();
                if (p.ExitCode != 0)
                    throw new Exception(failure ?? "모드 설치가 끝나지 않았어요 (코드 " + p.ExitCode + "). 자세한 기록을 확인해 주세요.");
            }
            Waiting = null;
            if (Step("mod").State != StepState.Done) Set("mod", StepState.Done);
        }

        /// <summary>hot-v1: every file of the new Yagobi.exe folder is already there, byte for byte.</summary>
        internal static bool SameTree(string from, string to)
        {
            try
            {
                if (!Directory.Exists(from) || !Directory.Exists(to)) return false;
                foreach (var f in Directory.GetFiles(from, "*", SearchOption.AllDirectories))
                {
                    string other = Path.Combine(to, f.Substring(from.Length).TrimStart('\\', '/'));
                    if (!File.Exists(other) || new FileInfo(other).Length != new FileInfo(f).Length) return false;
                    if (!File.ReadAllBytes(f).SequenceEqual(File.ReadAllBytes(other))) return false;
                }
                return true;
            }
            catch (Exception) { return false; }
        }

        /// <summary>One line from install.ps1; returns the failure text when it is a "@@fail" line.</summary>
        private string OnLine(string line)
        {
            var m = Markers.Read(line);
            switch (m.Kind)
            {
                case "step":
                    switch (m.Name)
                    {
                        case "start": break;
                        case "loader": Set("loader", StepState.Active, "be." + Game.ShippedLoaderBuild + " 받기 · 확인"); break;
                        case "loader-update": Set("loader", StepState.Active, "예전 BepInEx는 BepInEx\\backup-be… 폴더로"); break;
                        case "firstrun": Set("firstrun", StepState.Active, "1~3분"); break;
                        case "sdk": Set("sdk", StepState.Active, ".NET SDK 약 300MB"); break;
                        case "build": Set("mod", StepState.Active, "이 PC의 게임 파일에 맞춰 만드는 중"); break;
                        case "copy": Set("mod", StepState.Active, "파일 복사"); break;
                        case "done": Set("mod", StepState.Done, "BepInEx\\plugins\\" + Editions.PluginFolder(_o.Edition) + (Editions.Light(_o.Edition) ? " · " + History.Ko(_o.Edition) : "")); break;
                    }
                    break;
                case "wait":
                    Waiting = m.Name == "end" ? null : m.Name;
                    Fire();
                    break;
                case "fail":
                    Log("[모드 설치 실패] " + m.Name);
                    return m.Name;
                default:
                    if (line.Trim().Length > 0) Log(line);
                    break;
            }
            return null;
        }

        private DateTime _lastPercentLog = DateTime.MinValue;

        private void OnError(string line)
        {
            // curl's progress bar comes as many partial lines; keep the number, not the noise.
            var m = Markers.Read(line);
            if (m.Kind == "percent")
            {
                Percent = m.Percent;
                Fire();
                if ((DateTime.Now - _lastPercentLog).TotalSeconds > 10) { _lastPercentLog = DateTime.Now; Log("받는 중 " + m.Percent.ToString("0") + "%"); }
                return;
            }
            if (line.Trim().Trim('#', ' ').Length > 0) Log(line);
        }

        private static void CopyTree(string from, string to)
        {
            foreach (var dir in Directory.GetDirectories(from, "*", SearchOption.AllDirectories))
                Directory.CreateDirectory(Path.Combine(to, dir.Substring(from.Length + 1)));
            foreach (var file in Directory.GetFiles(from, "*", SearchOption.AllDirectories))
            {
                string target = Path.Combine(to, file.Substring(from.Length + 1));
                for (int attempt = 0; ; attempt++)
                {
                    try { File.Copy(file, target, true); break; }
                    catch (IOException) when (attempt < 10) { Thread.Sleep(500); }
                }
            }
        }

        private void Finish(bool reopen)
        {
            Game.Remember(_o.GameDir);
            bool retired = Shell.RetireOldInstaller();
            if (retired) Log("예전 설치 프로그램(Inno Setup) 등록을 정리했어요.");

            // This program itself, so 야고비 설치·관리 can be opened later (and from Apps & Features).
            string self = System.Reflection.Assembly.GetExecutingAssembly().Location;
            if (!string.Equals(Path.GetFullPath(self), Path.GetFullPath(Shell.ManagerExe), StringComparison.OrdinalIgnoreCase))
            {
                try { File.Copy(self, Shell.ManagerExe, true); } catch (Exception e) { Log("관리 프로그램 복사 실패: " + e.Message); }
            }
            // A copy per version, for going back to it later.
            string keep = null;
            try
            {
                string cache = Path.Combine(History.Folder, "versions");
                Directory.CreateDirectory(cache);
                keep = Path.Combine(cache, "Yagobi-Setup-v" + Releases.Show(Payload.Version) + ".exe");
                if (!string.Equals(Path.GetFullPath(self), Path.GetFullPath(keep), StringComparison.OrdinalIgnoreCase)) File.Copy(self, keep, true);
                Shell.KeepNewest(cache, "Yagobi-Setup-v*.exe", 3, new[] { keep });
            }
            catch (Exception e) { Log("버전 보관 실패: " + e.Message); keep = null; }

            // Shortcuts (the old ones of the same name are replaced; the old Programs\Yagobi.lnk from the zip installer goes).
            try
            {
                Shell.TryDelete(Path.Combine(Shell.Desktop, "MOTTA Live.lnk"));
                Shell.TryDelete(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "Yagobi.lnk"));
                if (Editions.Light(_o.Edition))
                {
                    // recap-v1: no program to open, so no Yagobi icons (the season review opens inside FM27 with Ctrl+F6)
                    Shell.TryDelete(Path.Combine(Shell.Desktop, "Yagobi.lnk"));
                    Shell.TryDelete(Path.Combine(Shell.StartMenuFolder, "Yagobi.lnk"));
                }
                else
                {
                    if (_o.DesktopShortcut) Shell.Shortcut(Path.Combine(Shell.Desktop, "Yagobi.lnk"), Shell.AppExe, null, "Yagobi - FM27 실시간 대시보드", null);
                    Shell.Shortcut(Path.Combine(Shell.StartMenuFolder, "Yagobi.lnk"), Shell.AppExe, null, "Yagobi - FM27 실시간 대시보드", null);
                }
                Shell.Shortcut(Path.Combine(Shell.StartMenuFolder, "야고비 설치·관리.lnk"), Shell.ManagerExe, null, "업데이트 · 복구 · 판 바꾸기 · 제거", Shell.ManagerExe);
                string helper = Path.Combine(Shell.AppFolder, "package", "ai", "AI_연결_도우미.cmd");
                string helperLink = Path.Combine(Shell.StartMenuFolder, "AI 연결 도우미.lnk");
                if (_o.Edition == Edition.Ai && File.Exists(helper)) Shell.Shortcut(helperLink, helper, null, "내 AI 연결하기", Shell.AppExe);
                else Shell.TryDelete(helperLink);
            }
            catch (Exception e) { Log("바로가기 만들기 실패: " + e.Message); }

            // The logo pack folder, when picked by hand.
            if (!string.IsNullOrWhiteSpace(_o.LogoFolder))
            {
                try
                {
                    string cfg = Path.Combine(_o.GameDir, "BepInEx", "config", Editions.Config(_o.Edition));
                    var lines = File.Exists(cfg) ? File.ReadAllLines(cfg, Encoding.UTF8).ToList() : new List<string>();
                    Directory.CreateDirectory(Path.GetDirectoryName(cfg));
                    File.WriteAllLines(cfg, Cfg.Set(lines, "Artwork", "LogoPackFolder", _o.LogoFolder), new UTF8Encoding(false));
                    Log("로고 팩 폴더: " + _o.LogoFolder);
                }
                catch (Exception e) { Log("로고 팩 설정 실패: " + e.Message); }
            }
            // face-dir-v1: the face pack folder, when picked by hand (the mod also reads graphics\faces by itself).
            if (!string.IsNullOrWhiteSpace(_o.FaceFolder))
            {
                try
                {
                    string cfg = Path.Combine(_o.GameDir, "BepInEx", "config", Editions.Config(_o.Edition));
                    var lines = File.Exists(cfg) ? File.ReadAllLines(cfg, Encoding.UTF8).ToList() : new List<string>();
                    Directory.CreateDirectory(Path.GetDirectoryName(cfg));
                    File.WriteAllLines(cfg, Cfg.Set(lines, "Artwork", "FacePackFolder", _o.FaceFolder), new UTF8Encoding(false));
                    Log("얼굴 팩 폴더: " + _o.FaceFolder);
                }
                catch (Exception e) { Log("얼굴 팩 설정 실패: " + e.Message); }
            }

            try { Shell.Register(Payload.Version, _o.Edition, Shell.FolderSizeKb(Shell.AppFolder)); }
            catch (Exception e) { Log("앱 목록 등록 실패: " + e.Message); }

            History.Add(new HistoryEntry { When = DateTime.Now, Version = Releases.Show(Payload.EditionVersion(_o.Edition)), Edition = _o.Edition, Action = _o.Action, SetupCopy = keep });
            ReopenApp = reopen && !Editions.Light(_o.Edition);
        }

        public bool ReopenApp { get; private set; }
    }

    /// <summary>Takes 야고비 off this PC. BepInEx, FM27, its saves, other mods and logo packs always stay.
    /// del-v2 (jacob 12-05 "싹 다 / 기록 남기기"): keepRecords = only the records stay (Y코인 · 카드 · 기록실 in the screen
    /// engine's storage, the season reports, 야고비 백업, the mod's record books); everything else 야고비 made goes.
    /// keepRecords = false: every file 야고비 made goes. Leftovers() then lists what is still there (0 = clean).</summary>
    internal static class Uninstaller
    {
        public static List<string> Run(string gameDir, bool removeData, bool removeReports) => Run(gameDir, !(removeData || removeReports));

        public static List<string> Run(string gameDir, bool keepRecords)
        {
            var notes = new List<string>();
            Shell.CloseApp(Shell.AppFolder);
            // FM코리아 12-04 ("지웠는데 업데이트 팝업이 계속 떠요"): the mod has to go from every FM27 folder this PC knows
            // (the one picked, the remembered one, Steam's, Game Pass), including old copies under other names in plugins and a
            // pending in-game update, or FM keeps loading it and it keeps offering updates.
            bool other = false;   // name-v1
            foreach (var dir in GameDirs(gameDir))
            {
                string bep = Path.Combine(dir, "BepInEx");
                var ours = Game.OurConfigFiles(dir);
                if (Game.HasOtherMod(dir)) { other = true; notes.Add("남김: MOTTA Season Recap KR (다른 모드라서 그 모드의 파일과 설정은 그대로 둬요)"); }
                RemoveMod(dir, notes);
                foreach (var f in ours)
                {
                    // the mod's settings (.cfg) always go; its record books (.json: 월간 · 유스 · 폼) stay when records are kept
                    if (keepRecords && f.EndsWith(".json", StringComparison.OrdinalIgnoreCase)) continue;
                    Shell.TryDelete(f);
                }
                notes.Add(keepRecords ? "지움: 모드 설정 (기록 파일은 남김)" : "지움: 모드 설정 · 기록 파일");
                foreach (var name in new[] { "SeasonRecap-logs", "Yagobi-update", "SeasonReview" })
                {
                    string f = Path.Combine(bep, name);
                    if (Directory.Exists(f)) { Shell.TryDeleteFolder(f); notes.Add("지움: BepInEx\\" + name); }
                }
                foreach (var f in Directory.Exists(Path.Combine(bep, "cache")) ? Directory.GetFiles(Path.Combine(bep, "cache"), "yagobi-*") : new string[0]) Shell.TryDelete(f);
                Loader(dir, keepRecords, notes);
            }
            foreach (var lnk in Shortcuts()) Shell.TryDelete(lnk);
            Shell.TryDeleteFolder(Shell.StartMenuFolder);
            Shell.Unregister();
            Shell.RetireOldInstaller();

            // The program folder (this program may be running from it: the rest is removed after it closes).
            foreach (var entry in Directory.Exists(Shell.AppFolder) ? Directory.GetFileSystemEntries(Shell.AppFolder) : new string[0])
            {
                if (string.Equals(Path.GetFileName(entry), "Yagobi-Setup.exe", StringComparison.OrdinalIgnoreCase)) continue;
                if (Directory.Exists(entry)) Shell.TryDeleteFolder(entry); else Shell.TryDelete(entry);
            }
            notes.Add("지움: 야고비 프로그램 · 바로가기 · 시작 메뉴 · 앱 목록");

            // %LOCALAPPDATA%\Yagobi: settings, logs, dumps, update files, AI keys, the screen engine's caches. Kept with records:
            // the screen engine's Local Storage / IndexedDB (Y코인 · 카드 · 기록실) and the 야고비 백업 fallback folder.
            string yag = Path.Combine(Game.LocalAppData, "Yagobi");
            if (keepRecords) { PruneExcept(yag, KeptUnderYagobi()); notes.Add("지움: 설정 · 로그 · 화면 캐시 · 업데이트 파일 (기록 · Y코인 · 카드는 남김)"); }
            else { Shell.TryDeleteFolder(yag); notes.Add("지움: 기록 · Y코인 · 카드 · 설정 · 로그 · 화면 캐시"); }
            Shell.TryDeleteFolder(Path.Combine(Game.LocalAppData, "SeasonRecapKR"));
            Shell.TryDeleteFolder(Path.Combine(Game.LocalAppData, "FM27-SeasonRecap"));
            if (!keepRecords)
            {
                foreach (var root in Game.UserDataFolders())
                    foreach (var name in Game.ReportFolders(other).Concat(new[] { "야고비 백업" }))
                    {
                        string f = Path.Combine(root, name);
                        if (Directory.Exists(f)) { Shell.TryDeleteFolder(f); notes.Add("지움: " + name); }
                    }
            }
            // what an interrupted install or update left in %TEMP%
            try
            {
                string tmp = Path.GetTempPath();
                foreach (var d in Directory.GetDirectories(tmp, "yagobi-setup-*")) Shell.TryDeleteFolder(d);
                foreach (var f in Directory.GetFiles(tmp, "yagobi-*.zip")) Shell.TryDelete(f);
            }
            catch (Exception) { }
            // trace-v1 (jacob 12-06 "야고비때문에 생긴 흔적은 다 없애줘야"): the rest 야고비 writes outside its own folders.
            foreach (var t in Traces(keepRecords)) { if (Directory.Exists(t)) Shell.TryDeleteFolder(t); else Shell.TryDelete(t); }
            notes.Add(keepRecords ? "지움: 오류 신고 파일 · AI 임시 파일" : "지움: 오류 신고 파일 · AI 임시 파일 · 다운로드 폴더의 Yagobi_ 파일");
            var left = Leftovers(gameDir, keepRecords);
            notes.Add(left.Count == 0 ? "확인: 남은 야고비 파일 0개" : "남음: " + left.Count + "개 (FM27이나 야고비 창을 닫고 다시 지워 주세요)");
            foreach (var l in left.Take(12)) notes.Add("남음: " + l);
            return notes;
        }

        /// <summary>unbep-v1 (FM코리아 12-06 "야고비 지웠는데 BepInEx 창이 계속 떠요", jacob "저런것도 다 지워져야"): with 야고비
        /// gone, a BepInEx that loads nothing else is taken out too (its start file first, so FM never starts a half loader;
        /// then doorstop_config.ini, .doorstop_version, its dotnet runtime and the BepInEx folder). Any other plugin or patcher
        /// dll keeps BepInEx for that mod, with only its log window turned off. With records kept, the mod's .json record
        /// books stay in BepInEx\config (inert without the start file); a reinstall puts the loader back next to them.
        /// keep-others-v1: only BepInEx's own files and 야고비's go. A switched-off mod counts as another mod, and any other file
        /// (another mod's settings, notes, backups) stays where it is and is named in the notes.</summary>
        internal static void Loader(string dir, bool keepRecords, List<string> notes)
        {
            string bep = Path.Combine(dir, "BepInEx");
            if (!Directory.Exists(bep)) return;
            var others = OtherLoaderMods(bep);
            if (others.Count > 0)
            {
                notes.Add("남김: BepInEx (다른 모드가 써요: " + string.Join(", ", others.Take(3)) + (others.Count > 3 ? " 외 " + (others.Count - 3) + "개" : "") + ")");
                QuietConsole(bep, notes);
                return;
            }
            string ini = Path.Combine(dir, "doorstop_config.ini");
            try
            {
                if (File.Exists(ini) && !System.Text.RegularExpressions.Regex.IsMatch(File.ReadAllText(ini), @"(?im)^\s*target_assembly\s*=.*BepInEx"))
                { notes.Add("남김: BepInEx (doorstop_config.ini가 다른 로더를 가리켜요)"); return; }
            }
            catch (Exception) { return; }
            // ver-proxy-v1: winhttp.dll or version.dll, whichever is BepInEx's; another program's file of that name stays.
            var proxies = Game.LoaderProxies(dir);
            foreach (var p in proxies) Shell.TryDelete(p);
            var held = Game.LoaderProxies(dir);
            if (held.Count > 0) { notes.Add("남음: " + string.Join(" · ", held.Select(Path.GetFileName)) + " · BepInEx (FM27을 끈 뒤 다시 지워 주세요)"); return; }
            Shell.TryDelete(ini);
            Shell.TryDelete(Path.Combine(dir, ".doorstop_version"));
            string runtime = Path.Combine(dir, "dotnet");
            if (File.Exists(Path.Combine(runtime, "coreclr.dll"))) Shell.TryDeleteFolder(runtime);
            var kept = ClearLoaderFolder(bep, keepRecords);
            var others2 = kept.Where(f => !IsRecordBook(f)).ToList();
            notes.Add("지움: BepInEx (야고비 말고 쓰는 모드가 없어서" + string.Concat(proxies.Select(p => " · " + Path.GetFileName(p))) + " · doorstop · dotnet" + (keepRecords && kept.Count > others2.Count ? " · 기록 파일만 BepInEx\\config에 남김)" : ")"));
            if (others2.Count > 0)
                notes.Add("남김: 야고비 것이 아닌 파일 " + others2.Count + "개 (BepInEx\\" + string.Join(", BepInEx\\", others2.Take(3).Select(f => f.Substring(bep.Length).TrimStart('\\', '/'))) + (others2.Count > 3 ? " …" : "") + ")");
        }

        /// <summary>keep-others-v1: what BepInEx itself puts in its folder (its zip, what it makes on the first start, its logs)
        /// and what 야고비 adds next to it. Every other name is somebody else's.</summary>
        static readonly string[] LoaderFolders = { "core", "cache", "interop", "unity-libs", "SeasonRecap-logs", "Yagobi-update", "SeasonReview" };

        static bool IsLoaderFile(string name)
        {
            const StringComparison ic = StringComparison.OrdinalIgnoreCase;
            return name.StartsWith("yagobi.recap", ic) || name.StartsWith("fm27.seasonrecap.ko", ic) || name.Equals("BepInEx.cfg", ic) || name.Equals("yagobi-keep-console.txt", ic)
                || name.EndsWith(".log", ic) && (name.StartsWith("LogOutput", ic) || name.StartsWith("ErrorLog", ic));
        }

        static bool IsRecordBook(string file)
        {
            string name = Path.GetFileName(file);
            return (name.StartsWith("yagobi.recap", StringComparison.OrdinalIgnoreCase) || name.StartsWith("fm27.seasonrecap.ko", StringComparison.OrdinalIgnoreCase)) && name.EndsWith(".json", StringComparison.OrdinalIgnoreCase);
        }

        /// <summary>keep-others-v1: takes BepInEx's own files and 야고비's out of the BepInEx folder, then the folders left empty.
        /// Returns the files that stay (the record books when they are kept, and everything that is not ours).</summary>
        internal static List<string> ClearLoaderFolder(string bep, bool keepRecords)
        {
            try
            {
                foreach (var d in Directory.GetDirectories(bep))
                {
                    string name = Path.GetFileName(d);
                    if (LoaderFolders.Contains(name, StringComparer.OrdinalIgnoreCase) || name.StartsWith("backup-be", StringComparison.OrdinalIgnoreCase)) Shell.TryDeleteFolder(d);
                }
                foreach (var dir in new[] { bep, Path.Combine(bep, "config") })
                    foreach (var f in Directory.Exists(dir) ? Directory.GetFiles(dir) : new string[0])
                        if (IsLoaderFile(Path.GetFileName(f)) && !(keepRecords && IsRecordBook(f))) Shell.TryDelete(f);
                RemoveEmptyFolders(bep);
                return Directory.Exists(bep) ? Directory.GetFiles(bep, "*", SearchOption.AllDirectories).ToList() : new List<string>();
            }
            catch (Exception) { return new List<string>(); }
        }

        static void RemoveEmptyFolders(string dir)
        {
            foreach (var d in Directory.GetDirectories(dir)) RemoveEmptyFolders(d);
            try { if (!Directory.EnumerateFileSystemEntries(dir).Any()) Directory.Delete(dir); } catch (Exception) { }
        }

        /// <summary>trace-v1: what 야고비 writes outside the game folder, %LOCALAPPDATA%\\Yagobi and the program: 🐞 오류 신고 zips
        /// (문서 or 바탕 화면 \\야고비 오류 신고, the older 바탕 화면 야고비_오류보고_*.zip), the AI edition's temp work folder and the
        /// delete button's copy of uninstall.ps1. 싹 다 지우기 also takes the Yagobi_* files the screens saved to 다운로드
        /// (share cards, CSV, 백업 .json); 기록 남기고 지우기 keeps those as the player's own.</summary>
        internal static List<string> Traces(bool keepRecords)
        {
            var list = new List<string>();
            try
            {
                foreach (var root in new[] { Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), Shell.Desktop })
                {
                    if (string.IsNullOrEmpty(root)) continue;
                    list.Add(Path.Combine(root, "야고비 오류 신고"));
                    if (Directory.Exists(root)) list.AddRange(Directory.GetFiles(root, "야고비_오류보고_*.zip"));
                }
                string tmp = Path.GetTempPath();
                list.Add(Path.Combine(tmp, "SeasonRecapAI"));
                list.Add(Path.Combine(tmp, "yagobi-uninstall.ps1"));
                if (!keepRecords)
                {
                    string dl = Downloads();
                    if (dl != null && Directory.Exists(dl)) list.AddRange(Directory.GetFiles(dl, "Yagobi_*"));
                }
            }
            catch (Exception) { }
            return list.Where(p => File.Exists(p) || Directory.Exists(p)).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        }

        static string Downloads()
        {
            try
            {
                using (var k = Microsoft.Win32.Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders"))
                {
                    var v = k?.GetValue("{374DE290-123F-4565-9164-39C4925E467B}") as string;
                    if (!string.IsNullOrEmpty(v)) return Environment.ExpandEnvironmentVariables(v);
                }
            }
            catch (Exception) { }
            string home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
            return string.IsNullOrEmpty(home) ? null : Path.Combine(home, "Downloads");
        }

        /// <summary>Other mods' plugin and patcher dlls, switched-off ones too (Mod.dll.off, plugins_disabled\Mod.dll …): the player
        /// may turn those on again. Our own dlls and their .off copies are left out.</summary>
        internal static List<string> OtherLoaderMods(string bep)
        {
            var list = new List<string>();
            string[] roots;
            try { roots = Directory.GetDirectories(bep).Where(d => Path.GetFileName(d).StartsWith("plugins", StringComparison.OrdinalIgnoreCase) || Path.GetFileName(d).StartsWith("patchers", StringComparison.OrdinalIgnoreCase)).ToArray(); }
            catch (Exception) { return new List<string> { "plugins" }; }   // unreadable: keep BepInEx to be safe
            foreach (var root in roots)
            {
                string sub = Path.GetFileName(root);
                try
                {
                    foreach (var dll in Directory.GetFiles(root, "*", SearchOption.AllDirectories))
                    {
                        string name = Path.GetFileName(dll);
                        int at = name.IndexOf(".dll", StringComparison.OrdinalIgnoreCase);
                        if (at <= 0 || at + 4 < name.Length && name[at + 4] != '.') continue;   // Mod.dll, Mod.dll.off; not Mod.dllx
                        // name-v1: 야고비 has no patcher, so "SeasonRecap…" under patchers is the other mod's updater; its plugin is known by what is in it
                        if (!sub.StartsWith("patchers", StringComparison.OrdinalIgnoreCase) && !Game.IsOtherMod(dll) &&
                            (Game.IsOurModFile(name) || name.StartsWith("SeasonRecap", StringComparison.OrdinalIgnoreCase) || name.StartsWith("SeasonReview", StringComparison.OrdinalIgnoreCase))) continue;
                        list.Add(name.Substring(0, at));
                    }
                }
                catch (Exception) { list.Add(sub); }   // unreadable: keep BepInEx to be safe
            }
            return list.Distinct(StringComparer.OrdinalIgnoreCase).OrderBy(n => n, StringComparer.OrdinalIgnoreCase).ToList();
        }

        /// <summary>BepInEx stays for other mods: its log window goes off ([Logging.Console] Enabled = false), unless the
        /// player asked to keep it (BepInEx\config\yagobi-keep-console.txt).</summary>
        static void QuietConsole(string bep, List<string> notes)
        {
            try
            {
                string dir = Path.Combine(bep, "config"), cfg = Path.Combine(dir, "BepInEx.cfg");
                if (File.Exists(Path.Combine(dir, "yagobi-keep-console.txt"))) return;
                var lines = File.Exists(cfg) ? File.ReadAllLines(cfg) : new string[0];
                if (string.Equals(Cfg.Get(lines, "Logging.Console", "Enabled"), "false", StringComparison.OrdinalIgnoreCase)) return;
                Directory.CreateDirectory(dir);
                File.WriteAllLines(cfg, Cfg.Set(lines, "Logging.Console", "Enabled", "false"), new UTF8Encoding(false));
                notes.Add("바꿈: BepInEx 로그 창 끔 (BepInEx\\config\\BepInEx.cfg)");
            }
            catch (Exception) { }
        }

        static IEnumerable<string> Shortcuts()
        {
            string programs = Environment.GetFolderPath(Environment.SpecialFolder.Programs);
            yield return Path.Combine(Shell.Desktop, "Yagobi.lnk");
            yield return Path.Combine(Shell.Desktop, "MOTTA Live.lnk");
            yield return Path.Combine(Shell.Desktop, "야고비.lnk");
            yield return Path.Combine(programs, "Yagobi.lnk");
        }

        /// <summary>Under %LOCALAPPDATA%\Yagobi, what holds the records (relative paths).</summary>
        static string[] KeptUnderYagobi() => new[]
        {
            Path.Combine("WebView2", "EBWebView", "Default", "Local Storage"),
            Path.Combine("WebView2", "EBWebView", "Default", "IndexedDB"),
            "야고비 백업",
        };

        /// <summary>Deletes everything under root except the given sub-folders (and the folders that lead to them).</summary>
        static void PruneExcept(string root, string[] keep)
        {
            if (!Directory.Exists(root)) return;
            var kept = keep.Select(k => Path.GetFullPath(Path.Combine(root, k)).TrimEnd('\\')).ToList();
            Func<string, bool> isKept = p => kept.Any(k => string.Equals(p, k, StringComparison.OrdinalIgnoreCase) || p.StartsWith(k + "\\", StringComparison.OrdinalIgnoreCase));
            Func<string, bool> leadsTo = p => kept.Any(k => k.StartsWith(p + "\\", StringComparison.OrdinalIgnoreCase));
            Action<string> walk = null;
            walk = dir =>
            {
                foreach (var f in Directory.GetFiles(dir)) if (!isKept(Path.GetFullPath(f))) Shell.TryDelete(f);
                foreach (var d in Directory.GetDirectories(dir))
                {
                    string full = Path.GetFullPath(d).TrimEnd('\\');
                    if (isKept(full)) continue;
                    if (leadsTo(full)) walk(full); else Shell.TryDeleteFolder(full);
                }
            };
            try { walk(Path.GetFullPath(root).TrimEnd('\\')); } catch (Exception) { }
        }

        /// <summary>del-v2: every 야고비 file still on this PC (what was kept on purpose not counted). Empty = clean.
        /// Yagobi-Setup.exe in the program folder is not counted: it is removed right after this program closes.</summary>
        internal static List<string> Leftovers(string gameDir, bool keepRecords)
        {
            var left = new List<string>();
            bool other = false;
            Action<string> file = f => { if (File.Exists(f)) left.Add(f); };
            Action<string> folder = d => { if (Directory.Exists(d)) left.Add(d + "\\"); };
            try
            {
                foreach (var dir in GameDirs(gameDir))
                {
                    string bep = Path.Combine(dir, "BepInEx"), plugins = Path.Combine(bep, "plugins");
                    other |= Game.HasOtherMod(dir);
                    foreach (var name in Game.OurPluginFolders) if (!OtherModsFolder(Path.Combine(plugins, name))) folder(Path.Combine(plugins, name));
                    if (Directory.Exists(plugins)) foreach (var f in Directory.GetFiles(plugins, "*", SearchOption.AllDirectories)) if (Game.IsOurModPath(f)) left.Add(f);
                    foreach (var f in Game.OurConfigFiles(dir)) if (!(keepRecords && f.EndsWith(".json", StringComparison.OrdinalIgnoreCase))) left.Add(f);
                    foreach (var name in new[] { "SeasonRecap-logs", "Yagobi-update", "SeasonReview" }) folder(Path.Combine(bep, name));
                    if (Directory.Exists(Path.Combine(bep, "cache"))) foreach (var f in Directory.GetFiles(Path.Combine(bep, "cache"), "yagobi-*")) left.Add(f);
                }
                foreach (var l in Shortcuts()) file(l);
                folder(Shell.StartMenuFolder);
                if (Directory.Exists(Shell.AppFolder))
                    foreach (var e in Directory.GetFileSystemEntries(Shell.AppFolder))
                        if (!string.Equals(Path.GetFileName(e), "Yagobi-Setup.exe", StringComparison.OrdinalIgnoreCase)) left.Add(e);
                try { using (var k = Microsoft.Win32.Registry.CurrentUser.OpenSubKey(Shell.UninstallKey)) if (k != null) left.Add("HKCU\\" + Shell.UninstallKey); } catch (Exception) { }
                string yag = Path.Combine(Game.LocalAppData, "Yagobi");
                if (Directory.Exists(yag))
                {
                    if (!keepRecords) left.Add(yag + "\\");
                    else
                    {
                        var kept = KeptUnderYagobi().Select(k => Path.GetFullPath(Path.Combine(yag, k)).TrimEnd('\\')).ToList();
                        foreach (var f in Directory.GetFiles(yag, "*", SearchOption.AllDirectories))
                        {
                            string full = Path.GetFullPath(f);
                            if (!kept.Any(k => full.StartsWith(k + "\\", StringComparison.OrdinalIgnoreCase))) left.Add(full);
                        }
                    }
                }
                folder(Path.Combine(Game.LocalAppData, "SeasonRecapKR"));
                folder(Path.Combine(Game.LocalAppData, "FM27-SeasonRecap"));
                if (!keepRecords) foreach (var root in Game.UserDataFolders()) { foreach (var name in Game.ReportFolders(other)) folder(Path.Combine(root, name)); folder(Path.Combine(root, "야고비 백업")); }
                string tmp = Path.GetTempPath();
                foreach (var d in Directory.GetDirectories(tmp, "yagobi-setup-*")) left.Add(d + "\\");
                foreach (var f in Directory.GetFiles(tmp, "yagobi-*.zip")) left.Add(f);
                foreach (var t in Traces(keepRecords)) { if (Directory.Exists(t)) left.Add(t + "\\"); else file(t); }
                foreach (var dir in GameDirs(gameDir))
                {
                    // unbep-v1: a BepInEx that only 야고비 used should be gone too
                    string bep = Path.Combine(dir, "BepInEx");
                    if (Directory.Exists(bep) && OtherLoaderMods(bep).Count == 0) left.AddRange(Game.LoaderProxies(dir));
                }
            }
            catch (Exception e) { left.Add("(확인 실패: " + e.Message + ")"); }
            return left;
        }

        /// <summary>Every FM27 folder to clean: the one given, the remembered one and the one Steam has (each once).</summary>
        internal static List<string> GameDirs(string gameDir)
        {
            var dirs = new List<string>();
            var found = new List<string> { gameDir };
            try { found.Add(Game.Remembered()); } catch (Exception) { }
            try { found.Add(Game.FindSteamGame(Game.SteamRoots())); } catch (Exception) { }
            // del-v2: Game Pass (X:\\XboxGames\\Football Manager 27\\Content) on every fixed drive
            try
            {
                foreach (var drive in DriveInfo.GetDrives())
                {
                    if (drive.DriveType != DriveType.Fixed) continue;
                    string xg = Path.Combine(drive.RootDirectory.FullName, "XboxGames");
                    if (!Directory.Exists(xg)) continue;
                    foreach (var g in Directory.GetDirectories(xg, "*Football Manager 2*")) { found.Add(Path.Combine(g, "Content")); found.Add(g); }
                }
            }
            catch (Exception) { }
            foreach (var d in found)
            {
                if (string.IsNullOrWhiteSpace(d) || !Game.HasGameFiles(d)) continue;
                string full = Path.GetFullPath(d).TrimEnd('\\');
                if (!dirs.Any(x => string.Equals(x, full, StringComparison.OrdinalIgnoreCase))) dirs.Add(full);
            }
            return dirs;
        }

        /// <summary>Our mod files in one FM27 folder: the plugin folders, stray copies of our DLLs anywhere under plugins
        /// (old ZIPs, .off / .bak copies), and the in-game update waiting in BepInEx\Yagobi-update. Other mods are not touched.</summary>
        static bool OtherModsFolder(string folder)
        {
            string dll = Path.Combine(folder, Path.GetFileName(folder) + ".dll");
            return Game.IsOtherMod(dll) || Game.IsOtherMod(dll + ".off");
        }

        internal static void RemoveMod(string gameDir, List<string> notes)
        {
            string plugins = Path.Combine(gameDir, "BepInEx", "plugins");
            foreach (var name in Game.OurPluginFolders)
            {
                string folder = Path.Combine(plugins, name);
                if (!Directory.Exists(folder)) continue;
                if (OtherModsFolder(folder))
                {
                    // only what 야고비 left beside the other mod's DLL
                    foreach (var d in new[] { "core", File.Exists(Path.Combine(folder, "live", "mod-notes.js")) ? "live" : null }) if (d != null) Shell.TryDeleteFolder(Path.Combine(folder, d));
                    foreach (var f in new[] { Editions.RecapMarker, Editions.OverlayMarker, "test-build.txt", "Jint.dll", "Acornima.dll" }) Shell.TryDelete(Path.Combine(folder, f));
                    continue;
                }
                Shell.TryDeleteFolder(folder);
                notes.Add(Directory.Exists(folder) ? "남음: plugins\\" + name + " (FM27을 끈 뒤 다시 지워 주세요)" : "지움: plugins\\" + name);
            }
            try
            {
                if (Directory.Exists(plugins))
                    foreach (var dll in Directory.GetFiles(plugins, "*", SearchOption.AllDirectories))
                    {
                        if (!Game.IsOurModPath(dll)) continue;
                        Shell.TryDelete(dll);
                        string rel = dll.Substring(plugins.Length).TrimStart('\\');
                        notes.Add(File.Exists(dll) ? "남음: plugins\\" + rel + " (FM27을 끈 뒤 다시 지워 주세요)" : "지움: plugins\\" + rel);
                    }
            }
            catch (Exception) { }
            string update = Path.Combine(gameDir, "BepInEx", "Yagobi-update");
            if (Directory.Exists(update)) { Shell.TryDeleteFolder(update); notes.Add("지움: 기다리던 게임 안 업데이트"); }
        }

        /// <summary>Removes the leftover program folder once this program has closed.</summary>
        public static void CleanUpAfterExit()
        {
            try
            {
                // The folder goes in through an environment variable: no batch file, so no code page can garble a
                // non-English user name.
                var info = new ProcessStartInfo("cmd.exe", "/d /c ping 127.0.0.1 -n 3 >nul & rmdir /s /q \"%YAGOBI_REMOVE%\"")
                { CreateNoWindow = true, UseShellExecute = false, WindowStyle = ProcessWindowStyle.Hidden };
                info.EnvironmentVariables["YAGOBI_REMOVE"] = Shell.AppFolder;
                Process.Start(info);
            }
            catch (Exception) { }
        }
    }
}
