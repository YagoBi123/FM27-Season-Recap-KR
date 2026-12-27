using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;

namespace Yagobi
{
    /// <summary>
    /// auto-update-v1 (jacob 12-05): new versions come in by themselves.
    ///  · The release's Yagobi-Setup-vX.exe is downloaded quietly in the background (size and SHA-256 checked).
    ///  · It is applied only from the waiting screen with FM27 closed: on Yagobi's start, or a while after FM27 closed.
    ///    It runs hidden as "Yagobi-Setup-vX.exe --auto", which keeps a copy of what it replaces and puts it back
    ///    when anything fails (see YagobiManager AutoUpdate). FM27's files are never touched while it runs.
    ///  · Afterwards Yagobi shows one line, and the dashboard's 패치 노트 shows what changed.
    ///  · Settings: 자동 업데이트 on/off (on unless switched off), in Yagobi's 설정 and on the 패치 노트 screen.
    /// </summary>
    internal static class AutoUpdate
    {
        private static string SettingFile => Path.Combine(Settings.Folder, "autoupdate.txt");
        private static string VersionsFolder => Path.Combine(Settings.Folder, "setup", "versions");
        private static string UpdateFolder => Path.Combine(Settings.Folder, "update");
        private static string ResultFile => Path.Combine(UpdateFolder, "last.txt");
        private static string ShownFile => Path.Combine(UpdateFolder, "shown.txt");

        /// <summary>On unless the person switched it off.</summary>
        public static bool Enabled
        {
            get { try { return !File.Exists(SettingFile) || File.ReadAllText(SettingFile).Trim() != "0"; } catch (Exception) { return true; } }
            set { try { Directory.CreateDirectory(Settings.Folder); File.WriteAllText(SettingFile, value ? "1" : "0"); } catch (Exception) { } }
        }

        // ── hot-v1: FM 켠 채로 바로 적용 (jacob 12-05 "매번 FM 껐다 킬 필요없게" / "싫은 사람 있을 수 있으니 켜고 끄고") ──
        // On unless switched off. Off = a new version waits for the next FM27 start, as before. The loader in the game
        // reads the same file (and never switches during a match).
        private static string HotFile => Path.Combine(Settings.Folder, "hotupdate.txt");

        public static bool HotEnabled
        {
            get { try { return !File.Exists(HotFile) || File.ReadAllText(HotFile).Trim() != "0"; } catch (Exception) { return true; } }
            set { try { Directory.CreateDirectory(Settings.Folder); File.WriteAllText(HotFile, value ? "1" : "0"); } catch (Exception) { } }
        }

        public static bool HotChosen { get { try { return File.Exists(HotFile); } catch (Exception) { return false; } } }

        /// <summary>The game folder has the FM-켠-채 loader (core\current.txt).</summary>
        public static bool HotLoader(UpdateInfo info)
        {
            try
            {
                if (info?.GameDir == null || info.Edition == null) return false;
                string plugin = Path.Combine(info.GameDir, "BepInEx", "plugins", info.Edition == "AI" ? "SeasonRecapAI" : "SeasonRecapKR");
                return File.Exists(Path.Combine(plugin, "core", "current.txt")) && !Updater.OnePiece(plugin);
            }
            catch (Exception) { return false; }
        }

        /// <summary>The person has picked on or off at least once (the 패치 노트 asks until then).</summary>
        public static bool Chosen { get { try { return File.Exists(SettingFile); } catch (Exception) { return false; } } }

        /// <summary>FM27 is running: an fm.exe of this engine (GameAssembly.dll beside it, any FM folder: the safe side), or one whose
        /// path Windows hides but whose window says Football Manager. fm-run-v2 (FM코리아 12-11): any program named fm.exe counted before.</summary>
        public static bool GameRunning()
        {
            try
            {
                foreach (var name in new[] { "fm", "FM27" })
                    foreach (var p in Process.GetProcessesByName(name))
                        using (p)
                        {
                            string path = null; try { path = p.MainModule?.FileName; } catch (Exception) { }
                            if (path != null) { string dir = Path.GetDirectoryName(path); if (dir != null && File.Exists(Path.Combine(dir, "GameAssembly.dll"))) return true; continue; }
                            string title = ""; try { title = p.MainWindowTitle ?? ""; } catch (Exception) { }
                            if (System.Text.RegularExpressions.Regex.IsMatch(title, "Football Manager|FM ?27", System.Text.RegularExpressions.RegexOptions.IgnoreCase)) return true;
                        }
            }
            catch (Exception) { }
            return false;
        }

        private static string SetupPath(string name) => Path.Combine(VersionsFolder, name);

        /// <summary>The checked setup program for this release, or null when it is not downloaded (or not checked) yet.</summary>
        public static string Ready(UpdateInfo info)
        {
            try
            {
                if (info?.SetupName == null) return null;
                string exe = SetupPath(info.SetupName), ok = exe + ".ok";
                if (!File.Exists(exe) || !File.Exists(ok)) return null;
                if (info.SetupSize > 0 && new FileInfo(exe).Length != info.SetupSize) return null;
                return File.ReadAllText(ok).Trim() == Sha256(exe) ? exe : null;
            }
            catch (Exception) { return null; }
        }

        /// <summary>Downloads the setup program in the background (low priority) and checks it; returns its path.</summary>
        public static async Task<string> PrefetchAsync(UpdateInfo info)
        {
            string ready = Ready(info);
            if (ready != null) return ready;
            if (info?.SetupUrl == null) return null;
            Directory.CreateDirectory(VersionsFolder);
            string exe = SetupPath(info.SetupName), part = exe + ".part";
            try { File.Delete(part); } catch (Exception) { }
            try { ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12; } catch (Exception) { }
            using (var client = new WebClient())
            {
                client.Headers[HttpRequestHeader.UserAgent] = "Yagobi-Updater";
                await client.DownloadFileTaskAsync(new Uri(info.SetupUrl), part);
            }
            var size = new FileInfo(part).Length;
            if ((info.SetupSize > 0 && size != info.SetupSize) || size < 100000) { try { File.Delete(part); } catch (Exception) { } throw new IOException("받은 설치 파일 크기가 달라요"); }
            string sha = await Task.Run(() => Sha256(part));
            if (info.SetupSha256 != null && sha != info.SetupSha256) { try { File.Delete(part); } catch (Exception) { } throw new IOException("받은 설치 파일이 원본과 달라요 (SHA-256)"); }
            try { File.Delete(exe); } catch (Exception) { }
            File.Move(part, exe);
            File.WriteAllText(exe + ".ok", sha);
            // Older downloads go (Yagobi-Setup keeps its own copies for going back; those carry no .ok).
            try
            {
                foreach (var f in Directory.GetFiles(VersionsFolder, "*.part")) { try { File.Delete(f); } catch (Exception) { } }
            }
            catch (Exception) { }
            return exe;
        }

        private static string Sha256(string file)
        {
            using (var sha = SHA256.Create())
            using (var s = File.OpenRead(file))
                return BitConverter.ToString(sha.ComputeHash(s)).Replace("-", "").ToLowerInvariant();
        }

        /// <summary>Starts the hidden update; the process, or null. <paramref name="reopen"/> false: Yagobi is closing for good, no window comes back.</summary>
        /// <param name="hot">hot-v1: FM27 is running; only the new core is prepared (built at low priority so the game keeps its frames).</param>
        public static Process Start(string exe, UpdateInfo info, bool reopen = true, bool hot = false)
        {
            var start = new ProcessStartInfo(exe, "--auto --edition " + (info.Edition == "AI" ? "ai" : "basic") + (reopen ? "" : " --no-reopen") + (hot ? " --hot" : "")
                + (info.GameDir != null ? " --game \"" + info.GameDir.TrimEnd('\\') + "\"" : ""))
            {
                UseShellExecute = false,
                CreateNoWindow = true,
                WindowStyle = ProcessWindowStyle.Hidden,
                WorkingDirectory = Path.GetDirectoryName(exe) ?? "",
            };
            var process = Process.Start(start);
            // Its build tools inherit "below normal" (Windows gives a child the parent's class when it is below normal).
            if (hot && process != null) { try { process.PriorityClass = ProcessPriorityClass.BelowNormal; } catch (Exception) { } }
            return process;
        }

        /// <summary>last.txt as written by Yagobi-Setup --auto (empty when none).</summary>
        public static Dictionary<string, string> Last()
        {
            var map = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            try
            {
                if (File.Exists(ResultFile))
                    foreach (var line in File.ReadAllLines(ResultFile, Encoding.UTF8))
                    {
                        int eq = line.IndexOf('=');
                        if (eq > 0) map[line.Substring(0, eq)] = line.Substring(eq + 1);
                    }
            }
            catch (Exception) { }
            return map;
        }

        private static string Get(Dictionary<string, string> map, string key) { string v; return map.TryGetValue(key, out v) ? v : ""; }

        /// <summary>Two failures in a row for this version: no more automatic tries (the 업데이트 button still works).</summary>
        public static bool GaveUp(string version)
        {
            var last = Last();
            int fails;
            return Get(last, "to") == version && int.TryParse(Get(last, "fails"), out fails) && fails >= 2;
        }

        /// <summary>The result not shown yet: ("ok"|"rolledback"|"broken", from, to), or null.</summary>
        public static string[] Unshown()
        {
            var last = Last();
            string result = Get(last, "result"), at = Get(last, "at");
            if (result != "ok" && result != "rolledback" && result != "broken") return null;   // "staged" = still waiting in the game
            try { if (File.Exists(ShownFile) && File.ReadAllText(ShownFile).Trim() == at) return null; } catch (Exception) { }
            // hot-v1: at most one "업데이트됐어요" a day (fixes can now come in any time); a failure is always said.
            if (result == "ok" && Get(last, "hot") == "1")
            {
                try { if (File.Exists(ShownFile) && File.ReadAllText(ShownFile).Trim().StartsWith(DateTime.Now.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), StringComparison.Ordinal)) return null; } catch (Exception) { }
            }
            // Older than two days: not news any more.
            DateTime when;
            if (DateTime.TryParseExact(at, "yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture, DateTimeStyles.None, out when) && (DateTime.Now - when).TotalDays > 2) return null;
            // A failed try is old news once another version came in (by hand, or a later update).
            if (result != "ok" && Replaced(Get(last, "from"))) return null;
            return new[] { result, Get(last, "from"), Get(last, "to"), Get(last, "error"), Get(last, "hot") };
        }

        private static bool Replaced(string from)
        {
            try
            {
                bool ai; string have, dir = Updater.GameDir(); Version a, b;
                return dir != null && Updater.Installed(dir, out ai, out have) && Version.TryParse(have ?? "", out a) && Version.TryParse(from, out b) && a != b;
            }
            catch (Exception) { return false; }
        }

        public static void MarkShown()
        {
            try { Directory.CreateDirectory(UpdateFolder); File.WriteAllText(ShownFile, Get(Last(), "at")); } catch (Exception) { }
        }

        /// <summary>CI (--autoupdate-selftest [report]): asks GitHub, downloads the newest setup program the background way and checks it.
        /// 0 = found, downloaded, size and SHA-256 match; 1 = something failed. Writes what it saw to the report file.</summary>
        public static int SelfTest(string report)
        {
            var lines = new List<string>();
            int code = 1;
            try
            {
                var info = Updater.CheckAsync().GetAwaiter().GetResult();
                lines.Add("check: error=" + (info.Error ?? "-") + " edition=" + info.Edition + " installed=" + (info.Installed ?? "?") + " latest=" + info.Latest + " newer=" + info.Newer);
                lines.Add("setup: " + (info.SetupName ?? "-") + " size=" + info.SetupSize + " sha256=" + (info.SetupSha256 ?? "-"));
                if (info.Error == null && info.SetupUrl != null)
                {
                    string exe = PrefetchAsync(info).GetAwaiter().GetResult();
                    lines.Add("downloaded: " + exe + " ready=" + (Ready(info) != null));
                    string again = PrefetchAsync(info).GetAwaiter().GetResult();   // second call: no new download
                    lines.Add("second call reuses: " + (again == exe));
                    if (exe != null && Ready(info) != null && again == exe) code = 0;
                }
            }
            catch (Exception e) { lines.Add("error: " + e); }
            lines.Add(code == 0 ? "OK" : "FAILED");
            try { if (report != null) File.WriteAllLines(report, lines, new UTF8Encoding(false)); } catch (Exception) { }
            return code;
        }

        /// <summary>One line for the waiting screen.</summary>
        public static string Line(string[] r)
        {
            if (r == null) return null;
            if (r[0] == "ok" && r.Length > 4 && r[4] == "1") return "✅ FM을 끄지 않고 v" + r[2] + "로 업데이트했어요 · 바뀐 점은 설정 › 패치 노트에서 볼 수 있어요";
            if (r[0] == "ok") return "✅ 자동 업데이트 완료: v" + r[2] + " · 바뀐 점은 FM27을 켜면 패치 노트로 보여 드려요";
            return "⚠️ v" + r[2] + " 자동 업데이트가 끝나지 않아 예전 버전" + (r[1].Length > 0 ? "(v" + r[1] + ")" : "") + " 그대로예요 · '지금 업데이트'로 다시 해 볼 수 있어요";
        }
    }
}
