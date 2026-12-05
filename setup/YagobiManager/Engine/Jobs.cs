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
        /// <summary>auto-update-v1: the mod first and Yagobi.exe last, so the open Yagobi window keeps showing
        /// "업데이트 중" until the very end and is closed only for the few seconds its own files are copied.</summary>
        public bool AppLast;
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
                string edition = _o.Edition == Edition.Ai ? "ai" : "basic";
                string staging = Path.Combine(Path.GetTempPath(), "yagobi-setup-" + Guid.NewGuid().ToString("N"));
                Payload.Extract("app.zip", Path.Combine(staging, "app"));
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
            Set("app", StepState.Active);
            bool wasOpen = Shell.CloseApp(Shell.AppFolder);
            CopyTree(Path.Combine(staging, "app"), Shell.AppFolder);
            File.WriteAllText(Path.Combine(Shell.AppFolder, "Yagobi.ini"), "Port=" + Game.LivePort(_o.GameDir), Encoding.ASCII);
            Shell.TryDeleteFolder(staging);
            Set("app", StepState.Done, wasOpen ? "열려 있던 창은 설치 뒤 다시 열어요" : @"AppData\Local\Programs\Yagobi");
            return wasOpen;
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
                "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File \"" + script + "\" -GameDir \"" + game + "\" -FromSetup -Quiet -ReplaceLoader " + (_o.ReplaceOldLoader ? "yes" : "no"))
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
                if (p.ExitCode != 0)
                    throw new Exception(failure ?? "모드 설치가 끝나지 않았어요 (코드 " + p.ExitCode + "). 자세한 기록을 확인해 주세요.");
            }
            Waiting = null;
            if (Step("mod").State != StepState.Done) Set("mod", StepState.Done);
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
                        case "done": Set("mod", StepState.Done, "BepInEx\\plugins\\" + (_o.Edition == Edition.Ai ? "SeasonRecapAI" : "SeasonRecapKR")); break;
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
                if (_o.DesktopShortcut) Shell.Shortcut(Path.Combine(Shell.Desktop, "Yagobi.lnk"), Shell.AppExe, null, "Yagobi - FM27 실시간 대시보드", null);
                Shell.Shortcut(Path.Combine(Shell.StartMenuFolder, "Yagobi.lnk"), Shell.AppExe, null, "Yagobi - FM27 실시간 대시보드", null);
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
                    string cfg = Path.Combine(_o.GameDir, "BepInEx", "config", _o.Edition == Edition.Ai ? "fm27.seasonrecap.ko.ai.cfg" : "fm27.seasonrecap.ko.cfg");
                    var lines = File.Exists(cfg) ? File.ReadAllLines(cfg, Encoding.UTF8).ToList() : new List<string>();
                    Directory.CreateDirectory(Path.GetDirectoryName(cfg));
                    File.WriteAllLines(cfg, Cfg.Set(lines, "Artwork", "LogoPackFolder", _o.LogoFolder), new UTF8Encoding(false));
                    Log("로고 팩 폴더: " + _o.LogoFolder);
                }
                catch (Exception e) { Log("로고 팩 설정 실패: " + e.Message); }
            }

            try { Shell.Register(Payload.Version, _o.Edition, Shell.FolderSizeKb(Shell.AppFolder)); }
            catch (Exception e) { Log("앱 목록 등록 실패: " + e.Message); }

            History.Add(new HistoryEntry { When = DateTime.Now, Version = Releases.Show(Payload.EditionVersion(_o.Edition)), Edition = _o.Edition, Action = _o.Action, SetupCopy = keep });
            ReopenApp = reopen;
        }

        public bool ReopenApp { get; private set; }
    }

    /// <summary>Takes 야고비 off this PC. BepInEx, FM27 and its saves always stay; records (Y코인, cards, archive, reports) stay unless removeData/removeReports.</summary>
    internal static class Uninstaller
    {
        public static List<string> Run(string gameDir, bool removeData, bool removeReports)
        {
            var notes = new List<string>();
            Shell.CloseApp(Shell.AppFolder);
            // FM코리아 12-04 ("지웠는데 업데이트 팝업이 계속 떠요"): the mod has to go from every FM27 folder this PC knows
            // (the one picked, the remembered one, Steam's), including old copies under other names in plugins and a
            // pending in-game update, or FM keeps loading it and it keeps offering updates.
            foreach (var dir in GameDirs(gameDir))
            {
                RemoveMod(dir, notes);
                if (removeData)
                {
                    foreach (var cfg in new[] { "fm27.seasonrecap.ko", "fm27.seasonrecap.ko.ai" })
                        foreach (var f in Directory.Exists(Path.Combine(dir, "BepInEx", "config")) ? Directory.GetFiles(Path.Combine(dir, "BepInEx", "config"), cfg + ".*") : new string[0])
                        {
                            // fm27.seasonrecap.ko.* also matches the AI edition's files, which is intended here.
                            Shell.TryDelete(f);
                        }
                    notes.Add("지움: 모드 설정");
                    // jacob 12-03 "모두 삭제 = 야고비의 모든 것": the mod's logs and update staging in BepInEx too (never FM's own files)
                    foreach (var name in new[] { "SeasonRecap-logs", "Yagobi-update" })
                    {
                        string f = Path.Combine(dir, "BepInEx", name);
                        if (Directory.Exists(f)) { Shell.TryDeleteFolder(f); notes.Add("지움: BepInEx\\" + name); }
                    }
                }
            }
            foreach (var lnk in new[] { Path.Combine(Shell.Desktop, "Yagobi.lnk"), Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "Yagobi.lnk") })
                Shell.TryDelete(lnk);
            Shell.TryDeleteFolder(Shell.StartMenuFolder);
            Shell.Unregister();
            Shell.RetireOldInstaller();

            // The program folder (this program may be running from it: the rest is removed after it closes).
            foreach (var entry in Directory.Exists(Shell.AppFolder) ? Directory.GetFileSystemEntries(Shell.AppFolder) : new string[0])
            {
                if (string.Equals(Path.GetFileName(entry), "Yagobi-Setup.exe", StringComparison.OrdinalIgnoreCase)) continue;
                if (Directory.Exists(entry)) Shell.TryDeleteFolder(entry); else Shell.TryDelete(entry);
            }
            notes.Add("지움: 야고비 프로그램");
            if (removeData)
            {
                Shell.TryDeleteFolder(Path.Combine(Game.LocalAppData, "Yagobi"));
                Shell.TryDeleteFolder(Path.Combine(Game.LocalAppData, "SeasonRecapKR"));
                Shell.TryDeleteFolder(Path.Combine(Game.LocalAppData, "FM27-SeasonRecap"));
                notes.Add("지움: 야고비 설정 · Y코인 · 카드 · 화면 캐시 · 빌드 도구");
            }
            if (removeReports)
            {
                foreach (var root in Game.UserDataFolders())
                {
                    string reports = Path.Combine(root, "SeasonReviews-KO");
                    if (Directory.Exists(reports)) { Shell.TryDeleteFolder(reports); notes.Add("지움: 시즌 결산 기록"); }
                }
            }
            return notes;
        }

        /// <summary>Every FM27 folder to clean: the one given, the remembered one and the one Steam has (each once).</summary>
        internal static List<string> GameDirs(string gameDir)
        {
            var dirs = new List<string>();
            var found = new List<string> { gameDir };
            try { found.Add(Game.Remembered()); } catch (Exception) { }
            try { found.Add(Game.FindSteamGame(Game.SteamRoots())); } catch (Exception) { }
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
        internal static void RemoveMod(string gameDir, List<string> notes)
        {
            string plugins = Path.Combine(gameDir, "BepInEx", "plugins");
            foreach (var name in Game.OurPluginFolders)
            {
                string folder = Path.Combine(plugins, name);
                if (!Directory.Exists(folder)) continue;
                Shell.TryDeleteFolder(folder);
                notes.Add(Directory.Exists(folder) ? "남음: plugins\\" + name + " (FM27을 끈 뒤 다시 지워 주세요)" : "지움: plugins\\" + name);
            }
            try
            {
                if (Directory.Exists(plugins))
                    foreach (var dll in Directory.GetFiles(plugins, "*", SearchOption.AllDirectories))
                    {
                        if (!Game.IsOurModFile(Path.GetFileName(dll))) continue;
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
