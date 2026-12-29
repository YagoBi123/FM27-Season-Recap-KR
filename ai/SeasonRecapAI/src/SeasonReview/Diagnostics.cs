using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading;

namespace SeasonReview
{
    /// <summary>
    /// What happened, kept on disk across game sessions, and a one-click bundle for a bug report.
    ///
    /// The mod's own log lines (info, warnings, errors) go to BepInEx\SeasonRecap-logs\events.log
    /// (the BepInEx log is cleared each time the game starts, so an error from yesterday is gone
    /// there). The Yagobi page sends its script errors here too. "문제 보고" puts the logs, the
    /// system facts, the settings and the dashboard data in one zip on the desktop, with personal
    /// folder names hidden, ready to attach to a GitHub issue.
    /// </summary>
    internal static class Diagnostics
    {
        private static readonly object Gate = new object();
        private static readonly StringBuilder Pending = new StringBuilder();
        private static Timer _flush;
        private static string _folder, _events;
        private static string _gameVersion = "?", _unityVersion = "?";
        private static int _pageLines;
        private static DateTime _pageMinute;
        private const long MaxEventsBytes = 1024 * 1024;

        /// <summary>The folder of the mod's logs (BepInEx\SeasonRecap-logs).</summary>
        public static string Folder => _folder ?? Path.Combine(BepInEx.Paths.BepInExRootPath, "SeasonRecap-logs");

        /// <summary>Starts the event log. Called once, on the game's main thread, as the plugin loads.</summary>
        public static void Start()
        {
            try
            {
                _folder = Path.Combine(BepInEx.Paths.BepInExRootPath, "SeasonRecap-logs");
                Directory.CreateDirectory(_folder);
                _events = Path.Combine(_folder, "events.log");
                // Two files at most: the current one and the one before.
                if (File.Exists(_events) && new FileInfo(_events).Length > MaxEventsBytes)
                    File.Copy(_events, Path.Combine(_folder, "events.1.log"), true);
                if (File.Exists(_events) && new FileInfo(_events).Length > MaxEventsBytes) File.Delete(_events);
                try { _gameVersion = UnityEngine.Application.version; _unityVersion = UnityEngine.Application.unityVersion; } catch (Exception) { }
                Write("");
                Write("==================== " + DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + " 게임 시작 ====================");
                Write("모드 " + Plugin.Name + " " + Plugin.Version + " · 게임 " + _gameVersion + " · " + SafeOs());
                Plugin.L.LogEvent += OnLog;
                _crash = (s, e) =>
                {
                    Write("[치명적 오류] " + e.ExceptionObject);
                    Flush(null);
                };
                AppDomain.CurrentDomain.UnhandledException += _crash;
                _flush = new Timer(Flush, null, 2000, 2000);
            }
            catch (Exception e)
            {
                _events = null;
                Plugin.L.LogWarning("Event log not started: " + e.Message);
            }
        }

        private static UnhandledExceptionEventHandler _crash;

        /// <summary>hot-v1: this core is being swapped out; the next one starts its own log hooks.</summary>
        public static void Stop()
        {
            try { Plugin.L.LogEvent -= OnLog; } catch (Exception) { }
            try { if (_crash != null) AppDomain.CurrentDomain.UnhandledException -= _crash; } catch (Exception) { }
            _crash = null;
            try { _flush?.Dispose(); } catch (Exception) { }
            _flush = null;
            try { Flush(null); } catch (Exception) { }
        }

        /// <summary>One line in events.log (hot-v1 swaps are noted there).</summary>
        public static void Note(string text) { try { Write(text); } catch (Exception) { } }

        private static void OnLog(object sender, BepInEx.Logging.LogEventArgs e)
        {
            try
            {
                string level = e.Level.ToString();
                if (level.IndexOf("Debug", StringComparison.OrdinalIgnoreCase) >= 0) return;
                string tag = level.IndexOf("Error", StringComparison.OrdinalIgnoreCase) >= 0 || level.IndexOf("Fatal", StringComparison.OrdinalIgnoreCase) >= 0 ? "[오류] "
                    : level.IndexOf("Warning", StringComparison.OrdinalIgnoreCase) >= 0 ? "[경고] " : "";
                Write(tag + e.Data);
                if (tag == "[오류] ") Flush(null);
            }
            catch (Exception) { /* a diagnostic only */ }
        }

        /// <summary>A script error or note from the Yagobi page (at most 40 a minute).</summary>
        public static void Page(string body)
        {
            if (string.IsNullOrWhiteSpace(body)) return;
            lock (Gate)
            {
                if (DateTime.UtcNow - _pageMinute > TimeSpan.FromMinutes(1)) { _pageMinute = DateTime.UtcNow; _pageLines = 0; }
                if (++_pageLines > 40) return;
            }
            string text = body.Replace("\r", " ").Replace("\n", " ⏎ ");
            if (text.Length > 1500) text = text.Substring(0, 1500) + "…";
            Write("[화면] " + text);
        }

        private static void Write(string line)
        {
            if (_events == null) return;
            lock (Gate) Pending.Append(DateTime.Now.ToString("HH:mm:ss")).Append(' ').Append(line).Append('\n');
        }

        private static void Flush(object _)
        {
            string text;
            lock (Gate)
            {
                if (Pending.Length == 0 || _events == null) return;
                text = Pending.ToString();
                Pending.Clear();
            }
            try
            {
                lock (Gate)
                {
                    // A very long session: the file starts over (the full one is kept as events.1.log).
                    if (File.Exists(_events) && new FileInfo(_events).Length > 2 * MaxEventsBytes)
                    {
                        File.Copy(_events, Path.Combine(Folder, "events.1.log"), true);
                        File.WriteAllText(_events, "", new UTF8Encoding(false));
                    }
                    using var stream = new FileStream(_events, FileMode.Append, FileAccess.Write, FileShare.ReadWrite);
                    var bytes = new UTF8Encoding(false).GetBytes(text);
                    stream.Write(bytes, 0, bytes.Length);
                }
            }
            catch (Exception) { /* a diagnostic only */ }
        }

        /// <summary>
        /// Makes the report zip on the desktop and returns its full path (null when it could not be made).
        /// <paramref name="page"/> is what the Yagobi page adds: its recent steps and errors, the screen size.
        /// </summary>
        public static string Bundle(string page)
        {
            Flush(null);
            string desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
            if (string.IsNullOrEmpty(desktop) || !Directory.Exists(desktop)) desktop = Folder;
            Directory.CreateDirectory(desktop);
            string file = Path.Combine(desktop, "야고비_오류보고_" + DateTime.Now.ToString("MMdd_HHmm") + ".zip");
            try
            {
                if (File.Exists(file)) File.Delete(file);
                using (var zip = ZipFile.Open(file, ZipArchiveMode.Create))
                {
                    Add(zip, "읽어주세요.txt",
                        "이 파일은 FM27 시즌 결산 · Yagobi 오류 제보용 묶음이에요.\n"
                        + "GitHub 이슈(오류 제보)에 이 zip을 그대로 끌어다 놓아 주세요.\n\n"
                        + "들어 있는 것: 모드·게임·Windows 정보, 모드 기록(로그), 설정, Yagobi 화면 데이터.\n"
                        + "들어 있지 않은 것: 세이브 파일, 비밀번호, 계정 정보. 컴퓨터 사용자 이름은 가려져 있어요.\n");
                    AddLogs(zip, page);
                }
                Plugin.L.LogInfo("Report bundle made: " + Path.GetFileName(file));
                return file;
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning("Report bundle not made: " + e.Message);
                try { if (File.Exists(file)) File.Delete(file); } catch (Exception) { }
                return null;
            }
        }

        /// <summary>The system facts, the page's notes, the logs, the settings and the dashboard data (for 문제 보고 and 🐞 피드백).</summary>
        private static void AddLogs(ZipArchive zip, string page)
        {
            Add(zip, "시스템정보.txt", SystemFacts());
            if (!string.IsNullOrWhiteSpace(page)) Add(zip, "화면기록.txt", page);
            AddFile(zip, Path.Combine(Folder, "events.log"), "모드기록/events.log");
            AddFile(zip, Path.Combine(Folder, "events.1.log"), "모드기록/events-이전.log");
            AddFile(zip, Path.Combine(BepInEx.Paths.BepInExRootPath, "LogOutput.log"), "BepInEx/LogOutput.log");
            AddFile(zip, Path.Combine(BepInEx.Paths.BepInExRootPath, "ErrorLog.log"), "BepInEx/ErrorLog.log");
            AddFile(zip, Path.Combine(BepInEx.Paths.BepInExRootPath, Plugin.Guid + ".trail.log"), "모드기록/trail.log");
            AddFile(zip, Path.Combine(BepInEx.Paths.BepInExRootPath, Plugin.Guid + ".trail-prev.log"), "모드기록/trail-이전.log");
            AddFile(zip, Path.Combine(BepInEx.Paths.ConfigPath, Plugin.Guid + ".cfg"), "설정/" + Plugin.Guid + ".cfg");
            // Yagobi's own log and the installer's logs.
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            AddFile(zip, Path.Combine(local, "Yagobi", "Yagobi.log"), "Yagobi/Yagobi.log");
            AddFile(zip, Path.Combine(local, "Yagobi", "Yagobi.1.log"), "Yagobi/Yagobi-이전.log");
            AddFile(zip, Path.Combine(local, "Programs", "Yagobi", "Yagobi.ini"), "Yagobi/Yagobi.ini");
            string installs = Path.Combine(local, "FM27-SeasonRecap", "logs");
            if (Directory.Exists(installs))
                foreach (var log in new DirectoryInfo(installs).GetFiles("install-*.log").OrderByDescending(f => f.LastWriteTimeUtc).Take(3))
                    AddFile(zip, log.FullName, "설치기록/" + log.Name);
            // The dashboard data as the page has it (players, matches, table): enough to see the same screen.
            string json = null;
            try { json = LiveHub.Json; } catch (Exception) { }
            if (!string.IsNullOrEmpty(json)) Add(zip, "Yagobi/live-data.json", json);
        }

        /// <summary>fb-v1: where 🐞 피드백 zips go (BepInEx\SeasonRecap-logs\feedback); the newest 30 are kept.</summary>
        public static string FeedbackFolder => Path.Combine(Folder, "feedback");
        private static readonly Regex FeedbackId = new Regex("^fb[0-9a-z]{4,16}$");

        /// <summary>
        /// fb-v1 (jacob 2026-12-04): one press of 🐞 피드백 → one zip with what was written, the capture Yagobi.exe took of its
        /// own window (%LOCALAPPDATA%\Yagobi\feedback\&lt;id&gt;.png, moved into the zip) and the same logs as 문제 보고.
        /// Returns the JSON answer for the page.
        /// </summary>
        public static string Feedback(string json)
        {
            Flush(null);
            string id = "", kind = "bug", note = "", page = "", ver = "", view = "";
            try
            {
                using var doc = JsonDocument.Parse(string.IsNullOrEmpty(json) ? "{}" : json);
                string S(string k) => doc.RootElement.TryGetProperty(k, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() ?? "" : "";
                id = S("shot"); kind = S("kind"); note = S("note"); page = S("page"); ver = S("ver"); view = S("view");
            }
            catch (Exception) { note = json ?? ""; }
            if (kind != "bug" && kind != "ux" && kind != "idea") kind = "bug";
            string kindKo = kind == "idea" ? "아이디어" : kind == "ux" ? "불편해요" : "버그";
            string dir = FeedbackFolder, file = null;
            bool shot = false;
            try
            {
                Directory.CreateDirectory(dir);
                file = Path.Combine(dir, "야고비_피드백_" + DateTime.Now.ToString("MMdd_HHmmss") + "_" + kindKo + ".zip");
                if (File.Exists(file)) File.Delete(file);
                string shots = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Yagobi", "feedback");
                string png = FeedbackId.IsMatch(id) ? Path.Combine(shots, id + ".png") : null;
                using (var zip = ZipFile.Open(file, ZipArchiveMode.Create))
                {
                    Add(zip, "피드백.txt", "종류: " + kindKo + "\n야고비: " + (string.IsNullOrEmpty(ver) ? Plugin.Version : ver) + "\n보낸 시각: " + DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss")
                        + (string.IsNullOrEmpty(view) ? "" : "\n보던 화면: " + view) + "\n\n" + (string.IsNullOrWhiteSpace(note) ? "(내용 없음)" : note) + "\n");
                    Add(zip, "읽어주세요.txt",
                        "야고비 🐞 피드백 묶음이에요. GitHub 이슈에 이 zip을 그대로 끌어다 놓아 주세요.\n\n"
                        + "들어 있는 것: 적은 내용, 야고비 화면 캡처(야고비 창만), 모드·야고비·설치 기록, 설정, 대시보드 데이터.\n"
                        + "빠진 것: 세이브 파일, 계정, AI 키. 컴퓨터 사용자 이름 · PC 이름 · 이메일 · 키처럼 생긴 글자는 가렸어요.\n");
                    if (png != null && File.Exists(png))
                    {
                        try { zip.CreateEntryFromFile(png, "스크린샷.png", CompressionLevel.Fastest); shot = true; } catch (Exception e) { Add(zip, "스크린샷.읽지못함.txt", e.Message); }
                    }
                    AddLogs(zip, page);
                }
                try { if (png != null && File.Exists(png)) File.Delete(png); } catch (Exception) { }
                // old captures that never made it into a zip, and zips past the newest 30
                try { if (Directory.Exists(shots)) foreach (var f in new DirectoryInfo(shots).GetFiles("fb*.png")) if (f.LastWriteTimeUtc < DateTime.UtcNow.AddDays(-1)) f.Delete(); } catch (Exception) { }
                try { foreach (var f in new DirectoryInfo(dir).GetFiles("야고비_피드백_*.zip").OrderByDescending(f => f.LastWriteTimeUtc).Skip(30)) f.Delete(); } catch (Exception) { }
                Plugin.L.LogInfo("Feedback saved: " + Path.GetFileName(file) + (shot ? " (with capture)" : ""));
                return "{\"ok\":true,\"name\":\"" + LiveServer.JsonText(Path.GetFileName(file)) + "\",\"shot\":" + (shot ? "true" : "false") + ",\"folder\":\"" + LiveServer.JsonText(Hide(dir)) + "\"}";
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning("Feedback not saved: " + e.Message);
                try { if (file != null && File.Exists(file)) File.Delete(file); } catch (Exception) { }
                return "{\"ok\":false}";
            }
        }

        private static void Add(ZipArchive zip, string name, string text)
        {
            var entry = zip.CreateEntry(name, CompressionLevel.Optimal);
            using var writer = new StreamWriter(entry.Open(), new UTF8Encoding(true));
            writer.Write(Hide(text));
        }

        /// <summary>A text file (its last 3 MB), read even while the game or BepInEx still writes it.</summary>
        private static void AddFile(ZipArchive zip, string path, string name)
        {
            try
            {
                if (!File.Exists(path)) return;
                using var stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
                const long max = 3 * 1024 * 1024;
                string head = "";
                if (stream.Length > max) { stream.Seek(-max, SeekOrigin.End); head = "(앞부분 생략: 마지막 3MB만)\n"; }
                using var reader = new StreamReader(stream, Encoding.UTF8, true);
                Add(zip, name, head + reader.ReadToEnd());
            }
            catch (Exception e) { Add(zip, name + ".읽지못함.txt", e.Message); }
        }

        /// <summary>Personal folder names out: the user folder and the account name become placeholders.</summary>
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
            }
            catch (Exception) { }
            return Scrub(text);
        }

        // fb-v1: secrets and contact data out of everything that goes into a report zip.
        private static readonly (Regex find, string with)[] Secrets =
        {
            (new Regex(@"sk-(?:ant-|proj-)?[A-Za-z0-9_\-]{16,}", RegexOptions.Compiled), "sk-(가림)"),
            (new Regex(@"AIza[0-9A-Za-z_\-]{30,}", RegexOptions.Compiled), "AIza(가림)"),
            (new Regex(@"\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[abpr]-[A-Za-z0-9\-]{10,})", RegexOptions.Compiled), "(토큰 가림)"),
            (new Regex(@"(?i)\b(bearer\s+)[A-Za-z0-9._~+/\-]{16,}=*", RegexOptions.Compiled), "$1(가림)"),
            (new Regex(@"(?i)(""?(?:api[_-]?key|x-api-key|authorization|access[_-]?token|refresh[_-]?token|secret|password|passwd)""?\s*[:=]\s*""?)[^""\s,;}]{6,}", RegexOptions.Compiled), "$1(가림)"),
            (new Regex(@"[A-Za-z0-9._%+\-]{1,64}@[A-Za-z0-9\-]{1,63}(?:\.[A-Za-z0-9\-]{1,63})*\.[A-Za-z]{2,10}\b", RegexOptions.Compiled), "(이메일)"),
            // steam-hide-v1 (#369: BepInEx ErrorLog.log carried the Steam account number into a public issue)
            (new Regex(@"(?<![0-9])7656119[0-9]{10}(?![0-9])", RegexOptions.Compiled), "(Steam 번호)"),
        };

        internal static string Scrub(string text)
        {
            if (string.IsNullOrEmpty(text)) return text ?? "";
            try
            {
                foreach (var (find, with) in Secrets) text = find.Replace(text, with);
                string pc = Environment.MachineName;
                if (!string.IsNullOrEmpty(pc) && pc.Length >= 4) text = Regex.Replace(text, @"(?<![A-Za-z0-9])" + Regex.Escape(pc) + @"(?![A-Za-z0-9])", "(PC 이름)", RegexOptions.IgnoreCase);
            }
            catch (Exception) { }
            return text;
        }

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

        private static string SafeOs()
        {
            try { return RuntimeInformation.OSDescription.Trim() + (Environment.Is64BitOperatingSystem ? " (64비트)" : " (32비트)"); }
            catch (Exception) { return Environment.OSVersion.ToString(); }
        }

        private static string SystemFacts()
        {
            var b = new StringBuilder();
            void Line(string name, Func<string> value)
            {
                string v;
                try { v = value() ?? "-"; } catch (Exception e) { v = "(읽지 못함: " + e.Message + ")"; }
                b.Append(name).Append(": ").Append(v).Append('\n');
            }
            Line("만든 시각", () => DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + " (UTC" + TimeZoneInfo.Local.GetUtcOffset(DateTime.Now).ToString(@"hh\:mm") + ")");
            Line("모드", () => Plugin.Name + " " + Plugin.Version + " (" + Plugin.Guid + ")");
            Line("게임 버전", () => _gameVersion);
            Line("Unity", () => _unityVersion);
            Line("BepInEx", () => typeof(BepInEx.Paths).Assembly.GetName().Version?.ToString());
            Line(".NET", () => RuntimeInformation.FrameworkDescription);
            Line("Windows", SafeOs);
            Line("CPU 코어", () => Environment.ProcessorCount.ToString());
            Line("언어", () => System.Globalization.CultureInfo.CurrentUICulture.Name);
            Line("게임 폴더", () => BepInEx.Paths.GameRootPath);
            Line("Yagobi 대시보드", () => (Plugin.LiveEnabled?.Value ?? false ? "켜짐" : "꺼짐") + " · 포트 " + (Plugin.LivePort?.Value ?? 0) + " · " + (LiveServer.Running ? "실행 중" : "멈춤"));
            Line("Yagobi 설치", () =>
            {
                string exe = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Yagobi", "Yagobi.exe");
                return File.Exists(exe) ? "있음 (" + File.GetLastWriteTime(exe).ToString("yyyy-MM-dd HH:mm") + ")" : "없음";
            });
            Line("대시보드 데이터", () => { var j = LiveHub.Json; return j == null ? "아직 없음" : (j.Length / 1024) + " KB · 버전 " + LiveHub.Version; });
            Line("업데이트 상태", UpdateInstaller.StatusJson);
            b.Append("\n[BepInEx\\plugins 안의 모드]\n");
            try
            {
                foreach (var dir in Directory.GetDirectories(BepInEx.Paths.PluginPath).OrderBy(d => d, StringComparer.OrdinalIgnoreCase))
                {
                    var dlls = Directory.GetFiles(dir, "*.dll").Select(f => Path.GetFileName(f)).ToList();
                    b.Append("- ").Append(Path.GetFileName(dir)).Append(dlls.Count > 0 ? " : " + string.Join(", ", dlls.Take(8)) + (dlls.Count > 8 ? " …" : "") : "").Append('\n');
                }
                foreach (var dll in Directory.GetFiles(BepInEx.Paths.PluginPath, "*.dll")) b.Append("- ").Append(Path.GetFileName(dll)).Append('\n');
            }
            catch (Exception e) { b.Append("(읽지 못함: ").Append(e.Message).Append(")\n"); }
            b.Append("\n[이 모드 폴더의 파일]\n");
            try
            {
                string mine = Plugin.Folder;
                if (mine != null)
                    foreach (var f in new DirectoryInfo(mine).GetFiles("*", SearchOption.AllDirectories).OrderBy(f => f.FullName, StringComparer.OrdinalIgnoreCase).Take(80))
                        b.Append("- ").Append(f.FullName.Substring(mine.Length).TrimStart('\\', '/')).Append(" · ").Append(f.Length / 1024).Append(" KB · ")
                            .Append(f.LastWriteTime.ToString("yyyy-MM-dd HH:mm")).Append('\n');
            }
            catch (Exception e) { b.Append("(읽지 못함: ").Append(e.Message).Append(")\n"); }
            return b.ToString();
        }
    }
}
