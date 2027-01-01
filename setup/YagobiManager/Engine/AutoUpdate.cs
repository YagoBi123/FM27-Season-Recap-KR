using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading;
using YagobiManager.Core;

namespace YagobiManager.Engine
{
    /// <summary>
    /// auto-update-v1 (jacob 12-05 "알아서 자동업데이트"): <c>Yagobi-Setup-vX.exe --auto</c>, started hidden by Yagobi.exe
    /// when it has downloaded a newer setup program and FM27 is closed. No window: the same install job as the
    /// 업데이트 button, with the mod first and Yagobi.exe last (AppLast), and around it
    ///   1. never while FM27 runs (checked here, and install.ps1 waits for the game again before copying),
    ///   2. a copy of what it replaces (Programs\Yagobi and our two plugin folders, nothing else),
    ///   3. a check of the result (the mod's DLL there, its version the one this program carries),
    ///   4. on any failure the copy goes back, so the PC keeps the version that worked.
    /// What happened is written to %LOCALAPPDATA%\Yagobi\update\last.txt for Yagobi.exe to show (one line + 패치 노트).
    /// BepInEx itself, other mods, configs, FM27 saves and 야고비's records are never touched.
    /// </summary>
    internal static class AutoUpdate
    {
        public static string Folder { get { return Path.Combine(Game.LocalAppData, "Yagobi", "update"); } }
        public static string ResultFile { get { return Path.Combine(Folder, "last.txt"); } }
        private static string Snapshot { get { return Path.Combine(Folder, "rollback"); } }

        // Exit codes Yagobi.exe reads: 0 updated, 2 FM27 is running (try later), 3 nothing to do, 4 failed and put back, 5 failed and could not put back.
        public const int Updated = 0, GameRunning = 2, Nothing = 3, RolledBack = 4, Broken = 5;

        private static StreamWriter _log;

        private static void Log(string text)
        {
            try { _log?.WriteLine(DateTime.Now.ToString("HH:mm:ss", CultureInfo.InvariantCulture) + "  " + text); _log?.Flush(); } catch (Exception) { }
            try { Console.WriteLine(text); } catch (Exception) { }
        }

        /// <param name="failTest">CI only (--auto-fail-test): fail after installing, to prove the files go back.</param>
        /// <param name="hot">hot-v1 (--hot): with FM27 running and the FM-켠-채 loader installed, only the new core is
        /// prepared (core\next.txt); the loader switches to it in the game at a quiet moment and writes the result.</param>
        public static int Run(string editionArg, bool failTest, string gameArg, bool reopen = true, bool hot = false)
        {
            _reopen = reopen;
            var state = Game.Inspect(gameArg);
            string from = state.ModVersion == null ? "" : Releases.Show(state.ModVersion);
            string to = Releases.Show(Payload.EditionVersion(state.Edition == Edition.None ? Edition.Basic : state.Edition));
            Directory.CreateDirectory(Folder);
            string logFile = Path.Combine(Folder, "auto-" + DateTime.Now.ToString("yyyyMMdd-HHmmss", CultureInfo.InvariantCulture) + ".log");
            try { _log = new StreamWriter(logFile, false, new UTF8Encoding(true)); } catch (Exception) { _log = null; }
            Shell.KeepNewest(Folder, "auto-*.log", 6, new[] { logFile });
            try
            {
                Log("자동 업데이트 v" + Releases.Show(Payload.Version) + " · 지금 " + (from == "" ? "?" : from) + " · " + Environment.OSVersion.VersionString);
                if (!Payload.Complete) { Log("설치할 파일이 없는 빌드"); return Write("skip", from, to, "개발용 빌드", logFile, Nothing); }
                if (state.GameProblem != null) { Log("게임 폴더 문제: " + state.GameProblem); return Write("skip", from, to, state.GameProblem, logFile, Nothing); }
                if (state.Edition == Edition.None) { Log("설치된 모드 없음"); return Write("skip", from, to, "설치된 야고비 모드가 없어요", logFile, Nothing); }
                Edition edition = state.Edition;
                if (!string.IsNullOrEmpty(editionArg)) edition = Editions.Parse(editionArg);
                // recap-v1: an automatic update keeps the form that is installed (a basic "--edition basic" from an older
                // Yagobi.exe never turns 결산만 into 야고비 전부; 결산만 has no Yagobi.exe to start one anyway)
                if (Editions.Light(state.Edition) && edition == Edition.Basic) edition = state.Edition;
                to = Releases.Show(Payload.EditionVersion(edition));
                if (!failTest && state.ModVersion != null && Payload.EditionVersion(edition) != null && Payload.EditionVersion(edition) <= state.ModVersion)
                {
                    Log("이미 최신 (" + from + ")");
                    return Write("skip", from, to, "이미 최신 버전", logFile, Nothing);
                }
                if (Game.IsGameRunning(state.GameDir))
                {
                    if (hot && !Editions.Light(edition) && state.Edition == edition && Game.HasHotLoader(state.GameDir, edition) && HotEnabled)
                        return RunHot(state.GameDir, edition, from, to, logFile);
                    Log("FM27이 켜져 있어서 다음에");
                    return Write("wait", from, to, "FM27이 켜져 있어요", logFile, GameRunning);
                }

                // 2. what gets replaced, kept aside
                var saved = Save(state.GameDir);
                Log("되돌리기용 복사본: " + string.Join(", ", saved));

                // PC re-check 12-05: the install job writes its "자동 업데이트 vX" history line before the check, so a failed try
                // left a second line for vX ('지금 사용 중' twice). Keep the history as it was, to put back with the files.
                _history = ReadHistory();

                // 1 + 3. the install itself, then the check
                string error = null;
                var job = new InstallJob(new InstallOptions
                {
                    Edition = edition,
                    GameDir = state.GameDir,
                    ReplaceOldLoader = false,       // a different BepInEx is a choice for the person, never a silent one
                    DesktopShortcut = File.Exists(Path.Combine(Shell.Desktop, "Yagobi.lnk")),
                    Action = "자동 업데이트",
                    AppLast = true,
                });
                job.Line += l => Log("  | " + l);
                job.RunNow();
                if (job.Error != null) error = job.Error;
                if (error == null && failTest) error = "CI 시험: 일부러 실패";
                if (error == null) error = Verify(state.GameDir, edition);
                if (job.LogFile != null) Log("설치 기록: " + job.LogFile);

                if (error == null)
                {
                    Log("완료: " + from + " → " + to);
                    Shell.TryDeleteFolder(Snapshot);
                    Reopen();
                    return Write("ok", from, to, null, logFile, Updated);
                }

                // 4. back to what worked
                Log("[실패] " + error);
                string back = Restore(state.GameDir);
                Reopen();
                // PC check 12-05: the install itself wrote "자동 업데이트 vX" into history; say that it did not stay.
                FailedHistory(from, edition, back == null);
                if (back == null) { Log("예전 버전으로 되돌렸어요 (" + from + ")"); return Write("rolledback", from, to, error, logFile, RolledBack); }
                Log("[되돌리기 실패] " + back);
                return Write("broken", from, to, error + " / 되돌리기: " + back, logFile, Broken);
            }
            catch (Exception e)
            {
                Log("[오류] " + e);
                string back = Directory.Exists(Snapshot) ? Restore(state.GameDir) : null;
                if (_history != null) { try { FailedHistory(from, state.Edition == Edition.None ? Edition.Basic : state.Edition, back == null); } catch (Exception) { } }
                Reopen();
                return Write(back == null ? "rolledback" : "broken", from, to, e.Message, logFile, back == null ? RolledBack : Broken);
            }
            finally
            {
                _history = null;
                try { _log?.Dispose(); } catch (Exception) { }
                _log = null;
            }
        }

        private static byte[] _history;   // history.txt as it was before the install job (empty array: there was none)

        private static byte[] ReadHistory()
        {
            try { return File.Exists(History.FilePath) ? File.ReadAllBytes(History.FilePath) : new byte[0]; } catch (Exception) { return null; }
        }

        /// <summary>A failed try: history goes back to how it was (no line for the version that did not stay), plus one line
        /// that says what happened. That line keeps the setup copy of the version now in use when there is one, so the
        /// 설치 기록 offers "이 버전으로 되돌리기" for it later.</summary>
        private static void FailedHistory(string from, Edition edition, bool putBack)
        {
            try
            {
                if (_history != null)
                {
                    if (_history.Length == 0) Shell.TryDelete(History.FilePath);
                    else File.WriteAllBytes(History.FilePath, _history);
                }
            }
            catch (Exception e) { Log("기록 되돌리기 실패: " + e.Message); }
            string copy = from == "" ? null : Path.Combine(History.Folder, "versions", "Yagobi-Setup-v" + from + ".exe");
            History.Add(new HistoryEntry
            {
                When = DateTime.Now, Version = from == "" ? "?" : from, Edition = edition,
                Action = putBack ? "자동 업데이트 실패 → 되돌림" : "자동 업데이트 실패 (되돌리기 못 함)",
                SetupCopy = copy != null && File.Exists(copy) ? copy : null,
            });
            _history = null;
        }

        /// <summary>hot-v1: 'FM 켠 채로 바로 적용' (%LOCALAPPDATA%\Yagobi\hotupdate.txt; on unless "0"). Same file the loader reads.</summary>
        public static bool HotEnabled
        {
            get { try { var f = Path.Combine(Game.LocalAppData, "Yagobi", "hotupdate.txt"); return !File.Exists(f) || File.ReadAllText(f).Trim() != "0"; } catch (Exception) { return true; } }
        }

        /// <summary>
        /// hot-v1, FM27 running: build the new core into core\&lt;version&gt;\ and point core\next.txt at it (install.ps1
        /// -StageCore, nothing else in the game folder changes), then Yagobi.exe when its files differ. No copy is kept
        /// here: what runs in the game is not touched, and the loader goes back by itself if the new core fails.
        /// "staged" in last.txt; the loader writes "ok" or "rolledback" once it has switched (Yagobi shows that one).
        /// </summary>
        private static int RunHot(string gameDir, Edition edition, string from, string to, string logFile)
        {
            Log("FM27이 켜져 있어요 · FM 켠 채로 업데이트: 새 본체 준비");
            var job = new InstallJob(new InstallOptions
            {
                Edition = edition,
                GameDir = gameDir,
                ReplaceOldLoader = false,
                DesktopShortcut = File.Exists(Path.Combine(Shell.Desktop, "Yagobi.lnk")),
                Action = "자동 업데이트 (FM 켠 채)",
                AppLast = true,
                StageCore = true,
            });
            job.Line += l => Log("  | " + l);
            job.RunNow();
            if (job.LogFile != null) Log("설치 기록: " + job.LogFile);
            if (job.NoHotLoader)
            {
                Log("FM 켠 채 업데이트를 받을 수 없는 설치 → FM27이 꺼지면");
                return Write("wait", from, to, "FM27이 켜져 있어요", logFile, GameRunning);
            }
            string error = job.Error;
            if (error == null)
            {
                string waiting = Game.HotCoreVersion(Path.Combine(gameDir, "BepInEx", "plugins", Editions.PluginFolder(edition)));
                if (waiting == null || Releases.Show(Releases.ParseVersion(waiting)) != to) error = "준비된 본체 버전이 " + (waiting ?? "없음") + "이에요 (기대 " + to + ")";
            }
            Reopen();
            if (error == null)
            {
                Log("준비 끝: 경기 중이 아닐 때 게임 안에서 " + from + " → " + to + " 으로 바뀌어요");
                return Write("staged", from, to, null, logFile, Updated);
            }
            Log("[실패] " + error + " · 게임 안 야고비는 그대로");
            return Write("rolledback", from, to, error, logFile, RolledBack);
        }

        /// <summary>The mod's DLL is where FM loads it and, when its version can be read, it is the one this program carries.</summary>
        internal static string Verify(string gameDir, Edition edition)
        {
            Version v;
            var found = Game.InstalledEdition(gameDir, out v);
            if (found != edition) return "설치 뒤 모드 파일을 찾지 못했어요";
            var want = Payload.EditionVersion(edition);
            if (v != null && want != null && Releases.Show(v) != Releases.Show(want)) return "설치된 버전이 " + Releases.Show(v) + "이에요 (기대 " + Releases.Show(want) + ")";
            if (Editions.Light(edition)) return File.Exists(Shell.AppExe) ? "야고비 프로그램 없는 판인데 Yagobi.exe가 남아 있어요" : null;   // recap-v1
            if (!File.Exists(Shell.AppExe)) return "Yagobi.exe가 없어요";
            return null;
        }

        // ── the copy kept aside ──

        private static IEnumerable<KeyValuePair<string, string>> Places(string gameDir)
        {
            yield return new KeyValuePair<string, string>("app", Shell.AppFolder);
            foreach (var name in Game.OurPluginFolders)
                yield return new KeyValuePair<string, string>("plugins-" + name, Path.Combine(gameDir, "BepInEx", "plugins", name));
        }

        /// <summary>Copies Programs\Yagobi (without the unpacked package) and our plugin folders; notes which did not exist.</summary>
        internal static List<string> Save(string gameDir)
        {
            Shell.TryDeleteFolder(Snapshot);
            Directory.CreateDirectory(Snapshot);
            var list = new List<string>();
            var absent = new List<string>();
            foreach (var p in Places(gameDir))
            {
                if (!Directory.Exists(p.Value)) { absent.Add(p.Key); continue; }
                Copy(p.Value, Path.Combine(Snapshot, p.Key), p.Key == "app" ? new[] { "package" } : null);
                list.Add(p.Key);
            }
            File.WriteAllText(Path.Combine(Snapshot, "absent.txt"), string.Join("\n", absent), Encoding.UTF8);
            File.WriteAllText(Path.Combine(Snapshot, "ready.txt"), "1", Encoding.ASCII);   // written last: a half copy is never put back
            return list;
        }

        /// <summary>Puts the copy back; null when done. Waits for FM27 to close first (its plugin files are locked while it runs).</summary>
        internal static string Restore(string gameDir)
        {
            try
            {
                if (!File.Exists(Path.Combine(Snapshot, "ready.txt"))) return "되돌리기용 복사본이 없어요";
                for (int i = 0; Game.IsGameRunning(gameDir); i++)
                {
                    if (i == 0) Log("FM27이 꺼지면 되돌려요");
                    if (i > 6 * 60 * 12) return "FM27이 12시간 넘게 켜져 있어요";   // 5 s steps
                    Thread.Sleep(5000);
                }
                var absent = new HashSet<string>((File.ReadAllText(Path.Combine(Snapshot, "absent.txt"), Encoding.UTF8)).Split(new[] { '\n' }, StringSplitOptions.RemoveEmptyEntries));
                Shell.CloseApp(Shell.AppFolder);
                string self = Path.GetFullPath(System.Reflection.Assembly.GetExecutingAssembly().Location);
                var problems = new List<string>();
                foreach (var p in Places(gameDir))
                {
                    string kept = Path.Combine(Snapshot, p.Key);
                    if (Directory.Exists(kept))
                    {
                        // Files the failed install added are removed; every kept file goes back as it was.
                        if (Directory.Exists(p.Value))
                            foreach (var f in Directory.GetFiles(p.Value, "*", SearchOption.AllDirectories))
                            {
                                string rel = f.Substring(p.Value.Length).TrimStart('\\', '/');
                                if (p.Key == "app" && (rel.StartsWith("package", StringComparison.OrdinalIgnoreCase) || string.Equals(Path.GetFullPath(f), self, StringComparison.OrdinalIgnoreCase))) continue;
                                if (!File.Exists(Path.Combine(kept, rel))) Shell.TryDelete(f);
                            }
                        Copy(kept, p.Value, null);
                    }
                    else if (absent.Contains(p.Key) && p.Key != "app" && Directory.Exists(p.Value))
                    {
                        Shell.TryDeleteFolder(p.Value);   // a plugin folder the failed install created
                    }
                    if (Directory.Exists(kept) && !Same(kept, p.Value)) problems.Add(p.Key);
                }
                if (problems.Count > 0) return "되돌리지 못한 곳: " + string.Join(", ", problems);
                Shell.TryDeleteFolder(Snapshot);
                return null;
            }
            catch (Exception e) { return e.Message; }
        }

        /// <summary>Every file of <paramref name="kept"/> is in <paramref name="live"/> with the same size and bytes.</summary>
        private static bool Same(string kept, string live)
        {
            foreach (var f in Directory.GetFiles(kept, "*", SearchOption.AllDirectories))
            {
                string other = Path.Combine(live, f.Substring(kept.Length).TrimStart('\\', '/'));
                if (!File.Exists(other)) return false;
                var a = new FileInfo(f); var b = new FileInfo(other);
                if (a.Length != b.Length) return false;
                if (a.Length < 64 * 1024 * 1024 && !File.ReadAllBytes(f).SequenceEqual(File.ReadAllBytes(other))) return false;
            }
            return true;
        }

        private static void Copy(string from, string to, string[] skipTop)
        {
            Directory.CreateDirectory(to);
            foreach (var dir in Directory.GetDirectories(from, "*", SearchOption.AllDirectories))
            {
                string rel = dir.Substring(from.Length + 1);
                if (Skip(rel, skipTop)) continue;
                Directory.CreateDirectory(Path.Combine(to, rel));
            }
            foreach (var file in Directory.GetFiles(from, "*", SearchOption.AllDirectories))
            {
                string rel = file.Substring(from.Length + 1);
                if (Skip(rel, skipTop) || rel.EndsWith(".old-yagobi", StringComparison.OrdinalIgnoreCase)) continue;
                string target = Path.Combine(to, rel);
                for (int attempt = 0; ; attempt++)
                {
                    try { File.Copy(file, target, true); break; }
                    catch (IOException) when (attempt < 10) { Thread.Sleep(500); }
                    catch (UnauthorizedAccessException) when (attempt < 10) { Thread.Sleep(500); }
                }
            }
        }

        private static bool Skip(string rel, string[] skipTop)
        {
            if (skipTop == null) return false;
            string top = rel.Split('\\', '/')[0];
            return skipTop.Any(s => string.Equals(s, top, StringComparison.OrdinalIgnoreCase));
        }

        private static bool _reopen = true;

        private static void Reopen()
        {
            try { if (_reopen && File.Exists(Shell.AppExe) && Process0()) Shell.ReopenApp(); } catch (Exception) { }
        }

        /// <summary>True when no Yagobi window is open now (the job closes it; it comes back here).</summary>
        private static bool Process0()
        {
            var list = System.Diagnostics.Process.GetProcessesByName("Yagobi");
            foreach (var p in list) p.Dispose();
            return list.Length == 0;
        }

        /// <summary>go-back-v1: the person went back from this version. Every Yagobi.exe leaves a version alone after two failures, so it is
        /// written as such ("skip" is no result anyone shows). Same lines as Yagobi.exe's own GoBack.SkipLines.</summary>
        internal static void Skip(string version)
        {
            try
            {
                Directory.CreateDirectory(Folder);
                File.WriteAllLines(ResultFile, new[] { "result=skip", "from=", "to=" + version, "at=" + DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture), "error=", "log=", "fails=2" }, new UTF8Encoding(false));
            }
            catch (Exception) { }
        }

        /// <summary>last.txt, key=value lines, for Yagobi.exe.</summary>
        internal static int Write(string result, string from, string to, string error, string log, int code)
        {
            try
            {
                Directory.CreateDirectory(Folder);
                var lines = new List<string>
                {
                    "result=" + result,
                    "from=" + (from ?? ""),
                    "to=" + (to ?? ""),
                    "at=" + DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture),
                    "error=" + (error ?? "").Replace("\r", " ").Replace("\n", " "),
                    "log=" + (log ?? ""),
                };
                // How many times this version failed in a row: Yagobi.exe stops trying after two.
                int fails = 0;
                try
                {
                    var old = File.Exists(ResultFile) ? File.ReadAllLines(ResultFile, Encoding.UTF8) : new string[0];
                    string oldTo = old.Where(l => l.StartsWith("to=")).Select(l => l.Substring(3)).FirstOrDefault();
                    string oldFails = old.Where(l => l.StartsWith("fails=")).Select(l => l.Substring(6)).FirstOrDefault();
                    if (oldTo == to) int.TryParse(oldFails, out fails);
                }
                catch (Exception) { }
                if (result == "rolledback" || result == "broken") fails++;
                if (result == "staged") lines.Add("hot=1");
                else if (result == "ok") fails = 0;
                lines.Add("fails=" + fails);
                File.WriteAllLines(ResultFile, lines, new UTF8Encoding(false));
            }
            catch (Exception) { }
            return code;
        }
    }
}
