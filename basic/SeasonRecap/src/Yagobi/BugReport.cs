using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;

namespace Yagobi
{
    /// <summary>
    /// rpt-v1 🐞 오류 신고 (jacob 2026-12-05 "오류 신고 버튼 한 번에"): one press makes one zip in
    /// 문서\야고비 오류 신고, shows it in Explorer and opens the GitHub bug form already filled in (version, FM version,
    /// edition, what was written). Yagobi.exe makes it, not the game mod, so it also works when FM27 is off or has crashed.
    ///
    /// In the zip: what was written, a capture of Yagobi's own window (when asked), Yagobi's log, the mod's logs
    /// (BepInEx\SeasonRecap-logs), BepInEx's logs, the mod settings, the installer's logs, FM's Player.log and recent crash
    /// files. Not in it: saves, accounts, AI keys. The Windows user name, the PC name, e-mail addresses and anything shaped
    /// like a key or token are hidden in every text file. Nothing is sent by itself: the person drops the zip on the form.
    /// </summary>
    internal static class BugReport
    {
        private const string IssueNew = "https://github.com/YagoBi123/FM27-Season-Recap-KR/issues/new";
        private const long MaxText = 3L * 1024 * 1024;       // a log's last 3 MB
        private const long MaxDump = 8L * 1024 * 1024;       // one crash dump, at most
        private const long MaxZip = 24L * 1024 * 1024;       // GitHub takes files up to 25 MB

        public sealed class Result
        {
            public bool Ok;
            public string File, Name, Shown, Issue, Why;
            public bool Shot, Dump;
            public int Count;
        }

        /// <summary>문서\야고비 오류 신고 (the desktop when there is no Documents folder).</summary>
        public static string Folder
        {
            get
            {
                string docs = "";
                try { docs = Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments); } catch (Exception) { }
                if (string.IsNullOrEmpty(docs) || !Directory.Exists(docs)) docs = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                return Path.Combine(docs, "야고비 오류 신고");
            }
        }

        /// <summary>Makes the zip. kind = bug | ux | idea, from = where the button was (app, waiting, tray). Runs off the window's thread.</summary>
        public static Result Make(string kind, string note, string page, string view, byte[] png, string from, bool dump = false)
        {
            var r = new Result();
            if (kind != "ux" && kind != "idea") kind = "bug";
            string kindKo = kind == "idea" ? "아이디어" : kind == "ux" ? "불편해요" : "버그";
            var facts = Facts();
            string ver = facts.Mod ?? "";
            string dir = Folder, file = null;
            try
            {
                Directory.CreateDirectory(dir);
                string name = "야고비_오류신고_" + (ver.Length > 0 ? "v" + ver + "_" : "") + DateTime.Now.ToString("MMdd-HHmmss") + ".zip";
                file = Path.Combine(dir, name);
                bool tooBig = false;
                for (int pass = 0; pass < 2; pass++)
                {
                    if (File.Exists(file)) File.Delete(file);
                    r.Count = 0;
                    r.Dump = false;
                    using (var zip = ZipFile.Open(file, ZipArchiveMode.Create))
                    {
                        Text(zip, "신고내용.txt", "종류: " + kindKo + "\n" + FactsText(facts) + "만든 곳: " + (from == "waiting" ? "FM 기다리는 화면" : from == "tray" ? "알림 영역 아이콘" : from == "boot" ? "야고비 화면 시작 실패" : "야고비 화면")
                            + (string.IsNullOrEmpty(view) ? "" : "\n보던 화면: " + view) + "\n\n[적은 내용]\n" + (string.IsNullOrWhiteSpace(note) ? "(없음)" : note.Trim()) + "\n", r);
                        Text(zip, "읽어주세요.txt",
                            "야고비 🐞 오류 신고 파일이에요.\n"
                            + "GitHub 신고 양식 맨 아래 칸에 이 zip을 그대로 끌어다 놓아 주세요.\n\n"
                            + "들어 있는 것: 적은 내용, 야고비 화면 캡처(야고비 창만, 고른 경우), 야고비 · 모드 · BepInEx · 설치 기록, 모드 설정, FM의 Player.log와 최근 충돌 기록.\n"
                            + "빠진 것: 세이브 파일, 계정, AI 키" + (dump ? "" : ", 충돌 덤프") + ". 글자로 된 기록에서는 컴퓨터 사용자 이름 · PC 이름 · 이메일 · 키처럼 생긴 글자를 가렸어요.\n"
                            + (dump ? "직접 고른 충돌 덤프(.dmp)가 들어 있을 수 있어요. 컴퓨터 메모리 일부라서 안의 내용은 가리지 못해요. 공개 글에는 올리지 않는 게 좋아요.\n" : ""), r);
                        if (png != null && png.Length > 0)
                        {
                            var e = zip.CreateEntry("야고비화면.png", CompressionLevel.Fastest);
                            using (var s = e.Open()) s.Write(png, 0, png.Length);
                            r.Shot = true; r.Count++;
                        }
                        if (!string.IsNullOrWhiteSpace(page)) Text(zip, "야고비/화면기록.txt", page, r);
                        Logs(zip, facts, r);
                        Crashes(zip, dump, tooBig, r);
                    }
                    if (!dump || new FileInfo(file).Length <= MaxZip) break;
                    dump = false; tooBig = true;   // too big for GitHub: once more without the crash dump
                }
                try { foreach (var f in new DirectoryInfo(dir).GetFiles("야고비_오류신고_*.zip").OrderByDescending(f => f.LastWriteTimeUtc).Skip(10)) f.Delete(); } catch (Exception) { }
                r.Ok = true;
                r.File = file;
                r.Name = name;
                r.Shown = Hide(file);
                r.Issue = IssueUrl(kind, kindKo, note, view, facts, name, from);
                YLog.Write("오류 신고 파일 만듦: " + name + " · " + r.Count + "개" + (r.Shot ? " · 화면" : "") + (r.Dump ? " · 충돌 파일" : "") + " · " + (new FileInfo(file).Length / 1024) + " KB");
            }
            catch (Exception e)
            {
                YLog.Write("[오류] 오류 신고 파일을 못 만듦: " + e.Message);
                try { if (file != null && File.Exists(file)) File.Delete(file); } catch (Exception) { }
                r.Ok = false;
                r.Why = e is UnauthorizedAccessException || e is IOException ? "문서 폴더에 파일을 쓸 수 없었어요" : "파일을 만들다 문제가 생겼어요";
                r.Issue = IssueUrl(kind, kindKo, note, view, facts, null, from);
            }
            return r;
        }

        /// <summary>For the installer CI: makes a zip as the 오류 신고 button would and writes what happened to <paramref name="answer"/>.</summary>
        public static void Cli(string answer, bool dump = false)
        {
            var r = Make("bug", "CI 시험: 경기 끝나고 결과 카드가 안 떠요", "[Yagobi 화면 정보]\n시험 " + Environment.GetFolderPath(Environment.SpecialFolder.UserProfile) + "\\AppData\\Local\\Yagobi", "대시보드", new byte[] { 137, 80, 78, 71 }, "app", dump);
            try { File.WriteAllText(answer, "ok=" + r.Ok + "\nfile=" + r.File + "\ncount=" + r.Count + "\nshot=" + r.Shot + "\ndump=" + r.Dump + "\nissue=" + r.Issue + "\nwhy=" + r.Why + "\n", new UTF8Encoding(false)); } catch (Exception) { }
        }

        /// <summary>Shows the zip selected in Explorer.</summary>
        public static void Reveal(string file)
        {
            try
            {
                if (!string.IsNullOrEmpty(file) && File.Exists(file)) Process.Start(new ProcessStartInfo("explorer.exe", "/select,\"" + file + "\"") { UseShellExecute = false });
                else { Directory.CreateDirectory(Folder); Process.Start(new ProcessStartInfo("explorer.exe", "\"" + Folder + "\"") { UseShellExecute = false }); }
            }
            catch (Exception e) { YLog.Write("오류 신고 폴더 열기 실패: " + e.Message); }
        }

        public static void Open(string url)
        {
            if (url == null || !url.StartsWith(IssueNew, StringComparison.Ordinal)) return;
            try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); } catch (Exception e) { YLog.Write("오류 신고 양식 열기 실패: " + e.Message); }
        }

        // ── what this PC has ────────────────────────────────────────────────────────────────────────
        private sealed class Info
        {
            public string GameDir, Mod, Fm, Windows, WebView;
            public bool Ai, Installed;
        }

        private static Info Facts()
        {
            var f = new Info();
            try
            {
                f.GameDir = Updater.GameDir();
                if (f.GameDir != null) { bool ai; string v; f.Installed = Updater.Installed(f.GameDir, out ai, out v); f.Ai = ai; f.Mod = v; }
            }
            catch (Exception) { }
            f.Fm = FmVersion(f.GameDir);
            try
            {
                using (var k = Microsoft.Win32.Registry.LocalMachine.OpenSubKey(@"SOFTWARE\Microsoft\Windows NT\CurrentVersion"))
                {
                    string product = k?.GetValue("ProductName") as string, disp = k?.GetValue("DisplayVersion") as string, build = k?.GetValue("CurrentBuild") as string;
                    int b; if (product != null && int.TryParse(build, out b) && b >= 22000) product = product.Replace("Windows 10", "Windows 11");   // the registry still says 10 on 11
                    f.Windows = (product ?? Environment.OSVersion.ToString()) + (disp != null ? " " + disp : "") + (build != null ? " (빌드 " + build + ")" : "");
                }
            }
            catch (Exception) { f.Windows = Environment.OSVersion.ToString(); }
            try { f.WebView = Microsoft.Web.WebView2.Core.CoreWebView2Environment.GetAvailableBrowserVersionString(); } catch (Exception) { f.WebView = "없음"; }
            return f;
        }

        private static readonly Regex GameLine = new Regex(@"· 게임 ([0-9][0-9A-Za-z.\-]*)");

        /// <summary>FM's version: the mod writes "모드 … · 게임 27.1.1 · …" to events.log each time the game starts.</summary>
        private static string FmVersion(string gameDir)
        {
            if (gameDir == null) return null;
            try
            {
                string log = Path.Combine(gameDir, "BepInEx", "SeasonRecap-logs", "events.log");
                string text = Tail(log, 256 * 1024);
                if (text == null) return null;
                var all = GameLine.Matches(text);
                return all.Count > 0 ? all[all.Count - 1].Groups[1].Value : null;
            }
            catch (Exception) { return null; }
        }

        private static string FactsText(Info f)
        {
            var b = new StringBuilder();
            b.Append("야고비: ").Append(f.Mod != null ? "v" + f.Mod : "(모드를 찾지 못함)").Append(f.Installed ? (f.Ai ? " · AI판" : " · 기본판") : "").Append('\n');
            b.Append("FM27: ").Append(f.Fm ?? "(모름)").Append('\n');
            b.Append("Windows: ").Append(f.Windows ?? "-").Append('\n');
            b.Append("WebView2: ").Append(f.WebView ?? "-").Append('\n');
            try { b.Append("화면: ").Append(string.Join(", ", System.Windows.Forms.Screen.AllScreens.Select(s => s.Bounds.Width + "x" + s.Bounds.Height + (s.Primary ? "(주)" : "")))).Append('\n'); } catch (Exception) { }
            b.Append("만든 시각: ").Append(DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss")).Append('\n');
            b.Append("FM27 폴더: ").Append(f.GameDir != null ? Hide(f.GameDir) : "(설치 기록 없음)").Append('\n');
            return b.ToString();
        }

        // ── logs ────────────────────────────────────────────────────────────────────────────────────
        private static void Logs(ZipArchive zip, Info facts, Result r)
        {
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            AddText(zip, Path.Combine(Settings.Folder, "Yagobi.log"), "야고비/Yagobi.log", r);
            AddText(zip, Path.Combine(Settings.Folder, "Yagobi.1.log"), "야고비/Yagobi-이전.log", r);
            AddText(zip, Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Yagobi.ini"), "야고비/Yagobi.ini", r);
            Newest(zip, Path.Combine(Settings.Folder, "setup", "logs"), "*.log", 2, "설치기록/", r);
            Newest(zip, Path.Combine(local, "FM27-SeasonRecap", "logs"), "install-*.log", 3, "설치기록/", r);
            string g = facts.GameDir;
            if (g != null)
            {
                string bep = Path.Combine(g, "BepInEx");
                AddText(zip, Path.Combine(bep, "SeasonRecap-logs", "events.log"), "모드기록/events.log", r);
                AddText(zip, Path.Combine(bep, "SeasonRecap-logs", "events.1.log"), "모드기록/events-이전.log", r);
                AddText(zip, Path.Combine(bep, "LogOutput.log"), "BepInEx/LogOutput.log", r);
                AddText(zip, Path.Combine(bep, "ErrorLog.log"), "BepInEx/ErrorLog.log", r);
                Newest(zip, bep, "*.trail*.log", 2, "모드기록/", r);
                Newest(zip, Path.Combine(bep, "config"), "yagobi.recap*.cfg", 2, "설정/", r);
                Newest(zip, Path.Combine(bep, "config"), "fm27.seasonrecap*.cfg", 2, "설정/", r);
                try
                {
                    var b = new StringBuilder();
                    string plugins = Path.Combine(bep, "plugins");
                    if (Directory.Exists(plugins))
                    {
                        foreach (var d in Directory.GetDirectories(plugins).OrderBy(x => x, StringComparer.OrdinalIgnoreCase))
                            b.Append("- ").Append(Path.GetFileName(d)).Append(" : ").Append(string.Join(", ", Directory.GetFiles(d, "*.dll").Select(Path.GetFileName).Take(8))).Append('\n');
                        foreach (var dll in Directory.GetFiles(plugins, "*.dll")) b.Append("- ").Append(Path.GetFileName(dll)).Append('\n');
                    }
                    Text(zip, "BepInEx/설치된모드.txt", b.Length > 0 ? b.ToString() : "(plugins 폴더 없음)\n", r);
                }
                catch (Exception) { }
            }
            // FM's own log (Unity writes it next to its crash folder)
            string fmLow = Path.Combine(LocalLow(), "Sports Interactive", "Football Manager 27");
            AddText(zip, Path.Combine(fmLow, "Player.log"), "FM/Player.log", r);
            AddText(zip, Path.Combine(fmLow, "Player-prev.log"), "FM/Player-이전.log", r);
        }

        /// <summary>Recent crash files: FM's backtrace folder and Windows' CrashDumps (FM or Yagobi only). A list of the
        /// last 14 days, their small text files, and, only when the player ticked it (dump-ask-v1: a dump holds pieces of the
        /// PC's memory that cannot be masked), the newest dump of the last 3 days when it is 8 MB or less.</summary>
        private static List<FileInfo> CrashFiles()
        {
            var found = new List<FileInfo>();
            try
            {
                string bt = Path.Combine(LocalLow(), "Sports Interactive", "Football Manager 27", "backtrace");
                if (Directory.Exists(bt)) found.AddRange(new DirectoryInfo(bt).GetFiles("*", SearchOption.AllDirectories));
            }
            catch (Exception) { }
            try
            {
                string cd = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "CrashDumps");
                if (Directory.Exists(cd))
                    found.AddRange(new DirectoryInfo(cd).GetFiles("*.dmp").Where(f => f.Name.StartsWith("fm", StringComparison.OrdinalIgnoreCase) || f.Name.StartsWith("Yagobi", StringComparison.OrdinalIgnoreCase)));
            }
            catch (Exception) { }
            return found;
        }

        private static bool IsDump(FileInfo f) => f.Name.EndsWith(".dmp", StringComparison.OrdinalIgnoreCase) && f.Length > 0 && f.Length <= MaxDump && f.LastWriteTime > DateTime.Now.AddDays(-3);

        /// <summary>dump-ask-v1: is there a dump the player could add? (Two small folders are listed, only when the popup opens.)</summary>
        public static bool HasDump()
        {
            try { return CrashFiles().Any(IsDump); } catch (Exception) { return false; }
        }

        private static void Crashes(ZipArchive zip, bool withDump, bool tooBig, Result r)
        {
            var recent = CrashFiles().Where(f => f.LastWriteTime > DateTime.Now.AddDays(-14)).OrderByDescending(f => f.LastWriteTimeUtc).Take(40).ToList();
            if (recent.Count == 0) { Text(zip, "충돌기록/목록.txt", "최근 14일 동안 FM27 · 야고비 충돌 파일이 없어요.\n", r); return; }
            var list = new StringBuilder("최근 14일 충돌 파일 (새것부터)\n");
            foreach (var f in recent) list.Append("- ").Append(Hide(f.FullName)).Append(" · ").Append(f.Length / 1024).Append(" KB · ").Append(f.LastWriteTime.ToString("yyyy-MM-dd HH:mm")).Append('\n');
            Text(zip, "충돌기록/목록.txt", list.ToString(), r);
            var fresh = recent.Where(f => f.LastWriteTime > DateTime.Now.AddDays(-3)).ToList();
            int n = 0;
            foreach (var f in fresh.Where(f => IsText(f.Name) && f.Length <= 1024 * 1024).Take(6))
                AddText(zip, f.FullName, "충돌기록/" + (++n) + "-" + f.Name, r);
            var dmp = fresh.FirstOrDefault(IsDump);
            if (dmp == null) return;
            if (!withDump) { Text(zip, "충돌기록/덤프-뺌.txt", (tooBig ? "충돌 덤프를 넣으면 25 MB를 넘어서 뺐어요." : "충돌 덤프는 컴퓨터 메모리 일부라서 넣지 않았어요.") + " 파일은 PC에 그대로 있고, 위치는 목록.txt에 있어요.\n", r); return; }
            try
            {
                using (var src = new FileStream(dmp.FullName, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
                using (var dst = zip.CreateEntry("충돌기록/" + dmp.Name, CompressionLevel.Optimal).Open())
                    src.CopyTo(dst);
                r.Dump = true; r.Count++;
            }
            catch (Exception e) { Text(zip, "충돌기록/" + dmp.Name + ".읽지못함.txt", e.Message, r); }
        }

        private static bool IsText(string name)
        {
            string x = Path.GetExtension(name).ToLowerInvariant();
            return x == ".txt" || x == ".log" || x == ".json" || x == ".xml" || x == ".ini";
        }

        private static string LocalLow()
        {
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            return Path.Combine(Path.GetDirectoryName(local.TrimEnd('\\', '/')) ?? local, "LocalLow");
        }

        private static void Newest(ZipArchive zip, string dir, string pattern, int take, string prefix, Result r)
        {
            try
            {
                if (!Directory.Exists(dir)) return;
                foreach (var f in new DirectoryInfo(dir).GetFiles(pattern).OrderByDescending(f => f.LastWriteTimeUtc).Take(take))
                    AddText(zip, f.FullName, prefix + f.Name, r);
            }
            catch (Exception) { }
        }

        /// <summary>A text file's last 3 MB, read even while FM, BepInEx or Yagobi still writes it, with personal bits hidden.</summary>
        private static void AddText(ZipArchive zip, string path, string name, Result r)
        {
            try
            {
                if (!File.Exists(path)) return;
                string text = Tail(path, MaxText);
                if (text == null) return;
                Text(zip, name, text, r);
            }
            catch (Exception e) { Text(zip, name + ".읽지못함.txt", e.Message, r); }
        }

        private static string Tail(string path, long max)
        {
            if (!File.Exists(path)) return null;
            using (var stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
            {
                string head = "";
                if (stream.Length > max) { stream.Seek(-max, SeekOrigin.End); head = "(앞부분 생략: 마지막 " + (max / 1024 / 1024) + "MB만)\n"; }
                using (var reader = new StreamReader(stream, Encoding.UTF8, true)) return head + reader.ReadToEnd();
            }
        }

        private static void Text(ZipArchive zip, string name, string text, Result r)
        {
            var entry = zip.CreateEntry(name, CompressionLevel.Optimal);
            using (var w = new StreamWriter(entry.Open(), new UTF8Encoding(true))) w.Write(Hide(text));
            r.Count++;
        }

        // ── the GitHub form ─────────────────────────────────────────────────────────────────────────
        /// <summary>The bug form (.github/ISSUE_TEMPLATE/bug_report.yml) or, for an idea, the suggestion form, with the
        /// fields filled through their ids. GitHub keeps the whole address under about 8 000 characters.</summary>
        private static string IssueUrl(string kind, string kindKo, string note, string view, Info f, string zipName, string from)
        {
            note = Hide((note ?? "").Trim());
            if (note.Length > 1200) note = note.Substring(0, 1200) + "…";
            string first = note.Split('\n')[0].Trim();
            if (first.Length > 60) first = first.Substring(0, 60) + "…";
            var q = new List<string>();
            void Add(string k, string v) { if (!string.IsNullOrEmpty(v)) q.Add(k + "=" + Uri.EscapeDataString(v)); }
            string tail = "\n\n---\n야고비 " + (f.Mod != null ? "v" + f.Mod : "?") + " · FM27 " + (f.Fm ?? "?") + " · " + (f.Windows ?? "") + (string.IsNullOrEmpty(view) ? "" : " · 보던 화면 " + view);
            if (kind == "idea")
            {
                Add("template", "feature_request.yml");
                Add("title", "[제안] " + first);
                Add("idea", (note.Length > 0 ? note : "") + tail);
            }
            else
            {
                Add("template", "bug_report.yml");
                Add("title", (kind == "ux" ? "[불편] " : "[버그] ") + first);
                if (f.Installed) Add("edition", f.Ai ? "AI판" : "기본판 (AI 없음)");
                if (f.Mod != null) Add("version", "v" + f.Mod);
                if (f.Fm != null) Add("fm", f.Fm);
                Add("where", from == "waiting" ? "FM27이 켜지지 않거나 연결이 안 될 때" : "Yagobi (실시간 대시보드)");
                if (note.Length > 0) Add("what", note);
                Add("log", (zipName != null ? "📎 `" + zipName + "` ← 방금 열린 폴더(문서 › 야고비 오류 신고)에서 이 칸으로 끌어다 놓아 주세요." : "(오류 신고 파일을 만들지 못했어요)") + tail);
            }
            return IssueNew + "?" + string.Join("&", q);
        }

        // ── personal bits out ───────────────────────────────────────────────────────────────────────
        /// <summary>The user folder and the account name become placeholders; keys, tokens, e-mails and the PC name are hidden
        /// (the same rules as the mod's Diagnostics.Hide/Scrub).</summary>
        internal static string Hide(string text)
        {
            if (string.IsNullOrEmpty(text)) return text ?? "";
            try
            {
                string profile = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
                if (!string.IsNullOrEmpty(profile) && profile.Length > 3)
                {
                    text = Replace(text, profile, "%USERPROFILE%");
                    text = Replace(text, profile.Replace('\\', '/'), "%USERPROFILE%");
                    text = Replace(text, profile.Replace("\\", "\\\\"), "%USERPROFILE%");
                }
                string user = Environment.UserName;
                if (!string.IsNullOrEmpty(user) && user.Length >= 2)
                {
                    text = Replace(text, "\\Users\\" + user, "\\Users\\(사용자)");
                    text = Replace(text, "/Users/" + user, "/Users/(사용자)");
                    text = Replace(text, "\\\\Users\\\\" + user, "\\\\Users\\\\(사용자)");
                }
                foreach (var s in Secrets) text = s.Item1.Replace(text, s.Item2);
                string pc = Environment.MachineName;
                if (!string.IsNullOrEmpty(pc) && pc.Length >= 4) text = Regex.Replace(text, @"(?<![A-Za-z0-9])" + Regex.Escape(pc) + @"(?![A-Za-z0-9])", "(PC 이름)", RegexOptions.IgnoreCase);
                // rpt-user-v2 (PC check 12-06: install logs had "(PC 이름)\<user>" from a DOMAIN\user line): the bare user name anywhere
                if (!string.IsNullOrEmpty(user) && user.Length >= 3) text = Regex.Replace(text, @"(?<![A-Za-z0-9])" + Regex.Escape(user) + @"(?![A-Za-z0-9])", "(사용자)", RegexOptions.IgnoreCase);
            }
            catch (Exception) { }
            return text;
        }

        private static readonly Tuple<Regex, string>[] Secrets =
        {
            Tuple.Create(new Regex(@"sk-(?:ant-|proj-)?[A-Za-z0-9_\-]{16,}", RegexOptions.Compiled), "sk-(가림)"),
            Tuple.Create(new Regex(@"AIza[0-9A-Za-z_\-]{30,}", RegexOptions.Compiled), "AIza(가림)"),
            Tuple.Create(new Regex(@"\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[abpr]-[A-Za-z0-9\-]{10,})", RegexOptions.Compiled), "(토큰 가림)"),
            Tuple.Create(new Regex(@"(?i)\b(bearer\s+)[A-Za-z0-9._~+/\-]{16,}=*", RegexOptions.Compiled), "$1(가림)"),
            Tuple.Create(new Regex(@"(?i)(""?(?:api[_-]?key|x-api-key|authorization|access[_-]?token|refresh[_-]?token|secret|password|passwd)""?\s*[:=]\s*""?)[^""\s,;}]{6,}", RegexOptions.Compiled), "$1(가림)"),
            Tuple.Create(new Regex(@"[A-Za-z0-9._%+\-]{1,64}@[A-Za-z0-9\-]{1,63}(?:\.[A-Za-z0-9\-]{1,63})*\.[A-Za-z]{2,10}\b", RegexOptions.Compiled), "(이메일)"),
            // steam-hide-v1 (#369: BepInEx ErrorLog.log carried the Steam account number into a public issue)
            Tuple.Create(new Regex(@"(?<![0-9])7656119[0-9]{10}(?![0-9])", RegexOptions.Compiled), "(Steam 번호)"),
        };

        private static string Replace(string text, string find, string with)
        {
            var b = new StringBuilder();
            int at = 0;
            while (true)
            {
                int i = text.IndexOf(find, at, StringComparison.OrdinalIgnoreCase);
                if (i < 0) break;
                b.Append(text, at, i - at).Append(with);
                at = i + find.Length;
            }
            if (at == 0) return text;
            b.Append(text, at, text.Length - at);
            return b.ToString();
        }
    }
}
