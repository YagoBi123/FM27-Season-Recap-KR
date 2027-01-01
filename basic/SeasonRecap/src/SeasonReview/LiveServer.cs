using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;

namespace SeasonReview
{
    /// <summary>
    /// Yagobi: a tiny web server on this PC only (127.0.0.1). It hands the dashboard page and
    /// the latest published season data to the Yagobi window or any browser on the same PC.
    /// It runs on its own background thread and never touches the game or Unity; requests from
    /// other machines cannot reach it, and pages of other sites are refused by the Host check.
    /// </summary>
    internal static class LiveServer
    {
        // One immutable hint for the current fixture. The web ledger is the sole authority.
        // The HTTP worker never queries Unity, the save, or FM.
        private sealed record ClubGoalHint(string Date, string Home, string Away, bool MineHome, int Base, long At);
        private static volatile ClubGoalHint _clubGoal;

        internal static void ClearClubGoal() => _clubGoal = null;

        private static bool ReceiveClubGoal(string body)
        {
            if (string.IsNullOrEmpty(body) || body.Length > 2048) return false;
            try
            {
                using var json = System.Text.Json.JsonDocument.Parse(body, new System.Text.Json.JsonDocumentOptions { MaxDepth = 2 });
                var r = json.RootElement;
                int prior = r.GetProperty("base").GetInt32();
                if (prior == -1) { _clubGoal = null; return true; }
                string date = r.GetProperty("date").GetString(), home = r.GetProperty("home").GetString(), away = r.GetProperty("away").GetString();
                if (prior is < 0 or > 9999999 || string.IsNullOrWhiteSpace(date) || string.IsNullOrWhiteSpace(home) ||
                    string.IsNullOrWhiteSpace(away) || home == away) return false;
                _clubGoal = new ClubGoalHint(date, home, away, r.GetProperty("mineHome").GetBoolean(), prior, Environment.TickCount64);
                return true;
            }
            catch (Exception) { return false; }
        }

        internal static int ClubGoalNumber(string date, string home, string away, bool mineHome, int goals)
        {
            var hint = _clubGoal;
            if (hint == null || hint.Date != date || hint.Home != home || hint.Away != away || hint.MineHome != mineHome ||
                goals is <= 0 or > 99 || Environment.TickCount64 - hint.At >= 60000) return 0;
            return hint.Base + goals;
        }

        private static TcpListener _listener;
        private static volatile bool _running;
        private static int _port;

        // Only the main WebView with an active checklist marks its normal version
        // poll. No new endpoint, timer, FM access or UI object on the HTTP thread.
        private static long _checklistHostAt, _checklistAsk;

        internal static bool TryOpenChecklist()
        {
            long last = Volatile.Read(ref _checklistHostAt);
            if (!_running || last == 0 || Environment.TickCount64 - last >= 3000)
            {
                Interlocked.Exchange(ref _checklistAsk, 0);
                return false;
            }
            Interlocked.Exchange(ref _checklistAsk, DateTimeOffset.UtcNow.ToUnixTimeMilliseconds());
            return true;
        }

        // Keep the original cached body intact. Only an explicit click creates
        // a modified response. Handle both text and UTF-8 VersionBody variants.
        private static string ChecklistBody(string body, long at)
        {
            if (string.IsNullOrEmpty(body) || body[0] != '{' || body.Length < 3) return body;
            return body.Insert(1, "\"ovckAsk\":" + at.ToString(System.Globalization.CultureInfo.InvariantCulture) + ",");
        }

        private static byte[] ChecklistBody(byte[] body, long at) =>
            Encoding.UTF8.GetBytes(ChecklistBody(Encoding.UTF8.GetString(body), at));

        // dlg-v1: published on the main thread. A request can only select the currently
        // loaded save, never supply a directory or a key for a different save.
        internal sealed record LeagueContext(string Career, DateTime? Day, string Division, string Season);
        internal static volatile LeagueContext CurrentLeague;

        private static string LeagueJson(string target, bool teams)
        {
            var active = CurrentLeague;
            int q = target.IndexOf('?');
            if (q < 0 || string.IsNullOrWhiteSpace(active?.Career)) return "{}";
            try
            {
                string requested = null;
                bool peek = false;   // lrank-v1b (Fable c44 FIX-2): the scorer card only reads; it must not turn the 데이터랩 walk on
                foreach (string part in target.Substring(q + 1).Split('&'))
                {
                    if (part == "peek=1") { peek = true; continue; }
                    if (!part.StartsWith("c=", StringComparison.Ordinal)) continue;
                    if (requested != null) return "{}";
                    requested = Uri.UnescapeDataString(part.Substring(2).Replace('+', ' '));
                }
                if (!string.Equals(requested, active.Career, StringComparison.Ordinal)) return "{}";
                if (!teams && !peek) LeagueSnapshot.Want(active.Career);
                string json = teams ? LiveHub.LabTeamsJson(active.Career, active.Day, active.Division, active.Season)
                    : LeagueSnapshot.Read(active.Career, active.Day, active.Division, active.Season);
                return ReferenceEquals(CurrentLeague, active) && !string.IsNullOrEmpty(json) ? json : "{}";
            }
            catch (Exception) { return "{}"; }
        }

        /// <summary>Yagobi answers here, or the overlay edition reads for itself (feed-v1).</summary>
        public static bool Running => _running || Plugin.Overlays;
        public static string Url => "http://127.0.0.1:" + _port.ToString(System.Globalization.CultureInfo.InvariantCulture) + "/";

        public static void Start()
        {
            try
            {
                try { TacticBook.File = System.IO.Path.Combine(BepInEx.Paths.ConfigPath, Plugin.Guid + ".tactic-book.json"); } catch (Exception) { }   // tsc-v1: the recap reads it in every mode
                try { PreviewBook.File = System.IO.Path.Combine(BepInEx.Paths.ConfigPath, Plugin.Guid + ".preview-book.json"); } catch (Exception) { }   // prv-book-v1: the recap reads it in every mode
                if (_running || Plugin.LiveEnabled == null || !Plugin.LiveEnabled.Value) return;
                if (Plugin.Overlays) StartFeed();
                if (Plugin.RecapOnly) return;   // recap-only-v1: no Yagobi, no dashboard, no in-match reads
                _port = Math.Max(1024, Math.Min(65535, Plugin.LivePort?.Value ?? 27027));
                LiveHub.ModVersion = Plugin.Version;
                try { PiProbe.Configure(Path.Combine(BepInEx.Paths.BepInExRootPath, "SeasonReview")); } catch (Exception) { }
                LiveHub.BeforePictures = () => Plugin.LoadArtworkDecoder();
                try { LeagueForm.File = System.IO.Path.Combine(BepInEx.Paths.ConfigPath, Plugin.Guid + ".live-form.json"); } catch (Exception) { }
                try { MonthBook.File = System.IO.Path.Combine(BepInEx.Paths.ConfigPath, Plugin.Guid + ".live-months.json"); } catch (Exception) { }
                try { YouthBook.File = System.IO.Path.Combine(BepInEx.Paths.ConfigPath, Plugin.Guid + ".youth-book.json"); } catch (Exception) { }
                _listener = new TcpListener(IPAddress.Loopback, _port);
                _listener.Start();
                _running = true;
                var thread = new Thread(Loop) { IsBackground = true, Name = "Yagobi" };
                thread.Start();
                Plugin.L.LogInfo("Yagobi ready: " + Url);
                AutoOpen();
            }
            catch (Exception e)
            {
                _running = false;
                Plugin.L.LogWarning("Yagobi could not start (port " + _port + "): " + e.Message);
                if (e is SocketException) RetryBind();   // port-retry-v1
            }
        }

        // port-retry-v1 (FM코리아 12-16, queue A7: FM closed on its loading screen and started again, and Yagobi never saw the new
        // FM): the FM that is going away can hold the port a little longer, and the one try at load was the only one. The port is
        // asked again every 3 s for two minutes on a worker (System.* only), and the server starts the moment it is free.
        private static int _bindTry;
        /// <summary>The port is still held (by the FM27 going away) and is being asked again: not a failed start (hot-v1, YagobiCore.Healthy).</summary>
        internal static bool Waiting { get; private set; }
        private static void RetryBind()
        {
            int gen = Interlocked.Increment(ref _bindTry);
            Waiting = true;
            var t = new Thread(() =>
            {
                for (int i = 1; i <= 40; i++)
                {
                    Thread.Sleep(3000);
                    if (_running || gen != Volatile.Read(ref _bindTry)) return;
                    TcpListener l = null;
                    try { l = new TcpListener(IPAddress.Loopback, _port); l.Start(); }
                    catch (Exception) { try { l?.Stop(); } catch (Exception) { } continue; }
                    if (_running || gen != Volatile.Read(ref _bindTry)) { try { l.Stop(); } catch (Exception) { } return; }
                    _listener = l;
                    _running = true; Waiting = false;
                    new Thread(Loop) { IsBackground = true, Name = "Yagobi" }.Start();
                    Plugin.L.LogInfo("Yagobi ready: " + Url + " (the port was busy for " + (i * 3) + " s)");
                    AutoOpen();
                    return;
                }
                Waiting = false;
                Plugin.L.LogWarning("Yagobi gave up on port " + _port + " after 2 minutes: another program keeps it");
            }) { IsBackground = true, Name = "Yagobi-port" };
            t.Start();
        }

        // feed-v1: the overlay editions. No port is opened; the match scripts ask the same answers directly.
        private static void StartFeed()
        {
            LiveHub.ModVersion = Plugin.Version;
            LiveHub.BeforePictures = () => Plugin.LoadArtworkDecoder();
            InFmCfg.ConfigFolder = BepInEx.Paths.ConfigPath;
            InFmCfg.SeedOverlays();
            LeagueForm.File = Path.Combine(BepInEx.Paths.ConfigPath, Plugin.Guid + ".live-form.json");
            OverlayFeed.Picture = FeedPicture;
            OverlayFeed.Log = text => Plugin.L.LogInfo(text);
            OverlayFeed.SaveFile = Path.Combine(BepInEx.Paths.ConfigPath, Plugin.Guid + ".overlay-notes.json");
            OverlayFeed.MatchOn = () => LiveMatch.LiveNow;
            OverlayFeed.Source = LiveText;
            OverlayFeed.Http = FeedAnswer;
            OverlayFeed.Start();
        }

        // On the feed's thread: System and SeasonReview.Core only.
        private static string FeedAnswer(string method, string url, string body)
        {
            int cut = url.IndexOf('?'); string path = cut < 0 ? url : url.Substring(0, cut);
            switch (path)
            {
                case "/api/version": return "{\"version\":" + LiveHub.Version + ",\"fv\":" + LiveHub.FullVersion + (LiveHub.Flags is string flags && LiveMatch.LiveNow ? ",\"flags\":" + flags : "") + "}";
                case "/api/live": return url.EndsWith("?m=1", StringComparison.Ordinal) && !LiveHub.NoDataYet ? LiveHub.MatchPart : LiveHub.Json ?? "{\"version\":0}";
                case "/api/infm": if (InFmCfg.ArrangeUp || ArrangeRows.Sending) ArrangeRows.ReadPoll(url); return InFmPushStore.MarkPolled();
                case "/api/infm/push": if (method == "POST" && Encoding.UTF8.GetByteCount(body) <= InFmPushStore.MaxBodyBytes) InFmPushStore.Receive(body); return "{\"ok\":true}";
                case "/api/lab/league": return LeagueJson(url, false);
                case "/api/clubgoal": return method == "POST" && ReceiveClubGoal(body) ? "{\"ok\":true}" : "{\"ok\":false}";
                case "/api/moment": return method == "POST" && InFmMomentStore.Receive(body) ? "{\"ok\":true}" : "{\"ok\":false}";
                case "/api/cast/ball": return BallTalk.Ask(Environment.TickCount64);   // ball-chat-v1
                case "/api/cast": return CastStore.Status(method == "POST" && CastStore.Receive(body));   // laliga-cast-v1
                case "/api/feed/moments": return InFmCfg.Moments;
                case "/api/log": return "{}";
            }
            return null;
        }

        // The pictures a win or player of the match scene carries, as base64.
        private static string FeedPicture(string url)
        {
            int cut = url.IndexOf('?'); string path = cut < 0 ? url : url.Substring(0, cut); byte[] png = null;
            uint? Number() => uint.TryParse(path.Substring(path.LastIndexOf('/') + 1), System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out var n) ? n : null;
            if (path == "/img/crest") png = LiveHub.Picture("crest", null);
            else if (path.StartsWith("/img/face/", StringComparison.Ordinal) && Number() is { } face) png = LiveHub.Picture("face", face);
            else if (path.StartsWith("/img/club/", StringComparison.Ordinal) && Number() is { } club) png = LiveHub.Picture("club", club);
            return png == null || png.Length > 300_000 ? null : Convert.ToBase64String(png);
        }

        private static string LiveText(string name)
        {
            using var file = typeof(Plugin).Assembly.GetManifestResourceStream("SeasonReview.live." + name); if (file == null) return null;
            using var text = new StreamReader(file, Encoding.UTF8); return text.ReadToEnd();
        }

        // v5.18.1: "FM 켜면 야고비도 같이 켜기" (Yagobi writes %LocalAppData%\Yagobi\fm-start.txt = 1). Opens the Yagobi
        // program a few seconds after the game starts, unless it is already running.
        private static void AutoOpen()
        {
            try
            {
                string flag = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Yagobi", "fm-start.txt");
                if (!File.Exists(flag) || File.ReadAllText(flag).Trim() != "1") return;
                var t = new Thread(() =>
                {
                    try
                    {
                        Thread.Sleep(6000);
                        if (!_running) return;
                        if (Process.GetProcessesByName("Yagobi").Length > 0) return;
                        Plugin.L.LogInfo("Yagobi: opening with the game (setting on)");
                        Open();
                    }
                    catch (Exception e) { Plugin.L.LogInfo("Yagobi auto open skipped: " + e.Message); }
                }) { IsBackground = true, Name = "Yagobi-open" };
                t.Start();
            }
            catch (Exception) { }
        }

        public static void Stop()
        {
            CurrentLeague = null;
            Interlocked.Exchange(ref _checklistHostAt, 0);
            Interlocked.Exchange(ref _checklistAsk, 0);
            _running = false;
            Waiting = false; Interlocked.Increment(ref _bindTry);   // port-retry-v1: a waiting retry ends here
            try { _listener?.Stop(); } catch (Exception) { }
        }

        /// <summary>Opens the dashboard as an app window (Edge or Chrome without the address bar), or in the default browser.</summary>
        public static void Open()
        {
            if (!_running) return;
            try
            {
                LiveHub.RequestRefresh();
                // The Yagobi program when it is installed (its own window, icon and taskbar entry).
                string program = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Yagobi", "Yagobi.exe");
                if (File.Exists(program))
                {
                    // Through Explorer: started by the game, Yagobi would count as part of FM27 in Steam and keep
                    // the game "running" there while its window is open. Explorer passes no arguments, so the
                    // port goes in Yagobi.ini (read at start) in case it changed since the install.
                    try
                    {
                        string ini = Path.Combine(Path.GetDirectoryName(program) ?? "", "Yagobi.ini");
                        string line = "Port=" + _port.ToString(System.Globalization.CultureInfo.InvariantCulture);
                        if (!File.Exists(ini) || File.ReadAllText(ini).Trim() != line) File.WriteAllText(ini, line + "\r\n");
                    }
                    catch (Exception e) { Plugin.L.LogInfo("Yagobi.ini not written: " + e.Message); }
                    if (UpdateInstaller.LaunchOutside(program)) return;
                    Process.Start(new ProcessStartInfo(program, "--port " + _port.ToString(System.Globalization.CultureInfo.InvariantCulture))
                    {
                        UseShellExecute = false,
                        WorkingDirectory = Path.GetDirectoryName(program),
                    });
                    return;
                }
                foreach (var browser in new[]
                {
                    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Microsoft", "Edge", "Application", "msedge.exe"),
                    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft", "Edge", "Application", "msedge.exe"),
                    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Google", "Chrome", "Application", "chrome.exe"),
                    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Google", "Chrome", "Application", "chrome.exe"),
                    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Google", "Chrome", "Application", "chrome.exe"),
                })
                {
                    if (!File.Exists(browser)) continue;
                    // Outside the game too: a browser started from here would keep FM27 "running" in Steam.
                    if (UpdateInstaller.RunOutside(browser, "--app=" + Url + " \"--window-size=1440,920\"", "yagobi-open")) return;
                    Process.Start(new ProcessStartInfo(browser, "--app=" + Url + " --window-size=1440,920") { UseShellExecute = false });
                    return;
                }
                if (!UpdateInstaller.LaunchOutside(Url, Path.GetTempPath())) Process.Start(new ProcessStartInfo(Url) { UseShellExecute = true });
            }
            catch (Exception e) { Plugin.L.LogWarning("Could not open Yagobi: " + e.Message); }
        }

        private static void Loop()
        {
            while (_running)
            {
                TcpClient client;
                try { client = _listener.AcceptTcpClient(); }
                catch (Exception)
                {
                    if (!_running) break;
                    Thread.Sleep(250);
                    continue;
                }
                ThreadPool.QueueUserWorkItem(_ => Serve(client));
            }
        }

        private static void Serve(TcpClient client)
        {
            try
            {
                using (client)
                {
                    client.ReceiveTimeout = 4000;
                    client.SendTimeout = 30000;
                    var stream = client.GetStream();
                    string head = ReadHead(stream, out var rest);
                    if (head == null) return;
                    var lines = head.Split(new[] { "\r\n" }, StringSplitOptions.None);
                    var first = lines[0].Split(' ');
                    if (first.Length < 2) { Send(stream, 400, "text/plain", "bad request"); return; }
                    string method = first[0].ToUpperInvariant(), target = first[1];
                    string host = null, origin = null, inm = null;
                    int length = 0;
                    foreach (var line in lines)
                    {
                        int colon = line.IndexOf(':');
                        if (colon <= 0) continue;
                        string name = line.Substring(0, colon).Trim();
                        string value = line.Substring(colon + 1).Trim();
                        if (name.Equals("Host", StringComparison.OrdinalIgnoreCase)) host = value;
                        else if (name.Equals("Origin", StringComparison.OrdinalIgnoreCase)) origin = value;
                        else if (name.Equals("Content-Length", StringComparison.OrdinalIgnoreCase)) int.TryParse(value, out length);
                        else if (name.Equals("If-None-Match", StringComparison.OrdinalIgnoreCase)) inm = value;   // file-etag-v1
                    }
                    // Only pages of this server: another site in the browser cannot read the data.
                    string port = ":" + _port.ToString(System.Globalization.CultureInfo.InvariantCulture);
                    if (host != "127.0.0.1" + port && host != "localhost" + port) { Send(stream, 403, "text/plain", "forbidden"); return; }
                    if (origin != null && origin != "http://127.0.0.1" + port && origin != "http://localhost" + port) { Send(stream, 403, "text/plain", "forbidden"); return; }

                    string path = target.Split('?')[0];
                    // A snapshot only. Asking for shots must never arm or renew the 2D reader.
                    if (method == "GET" && path == "/api/pitch/shots") { Send(stream, 200, "application/json; charset=utf-8", GoalClip.ShotsJson()); return; }
                    if (path == "/api/pitch/clips") { int qq = target.IndexOf('?'); Send(stream, 200, "application/json; charset=utf-8", GoalClip.Json(qq >= 0 ? target.Substring(qq + 1) : null)); return; }   // gclip-v1
                    if (method == "POST" && path == "/api/refresh")
                    {
                        LiveHub.RequestRefresh();
                        Send(stream, 200, "application/json", "{\"ok\":true}");
                        return;
                    }
                    if (method == "GET" && path == "/api/infm/perf") { Send(stream, 200, "application/json; charset=utf-8", InFmPerf.Json); return; }
                    if (method == "POST" && path == "/api/recap-stage")
                    {
                        bool valid = target == path + "?on=1" || target == path + "?on=0";
                        bool ok = valid && RecapStage.SetAutomatic(target == path + "?on=1");
                        Send(stream, ok ? 200 : 400, "application/json", ok ? "{\"ok\":true}" : "{\"ok\":false}");
                        return;
                    }
                    if (path == "/api/infm/config")
                    {
                        if (string.IsNullOrEmpty(InFmCfg.ConfigFolder)) InFmCfg.ConfigFolder = BepInEx.Paths.ConfigPath;
                        if (method == "GET") { Send(stream, 200, "application/json; charset=utf-8", InFmCfg.ReadHttpJson()); return; }
                        if (method == "POST")
                        {
                            if (length > InFmCfg.MaxConfigBytes) { Send(stream, 413, "application/json", "{\"error\":\"payload too large\"}"); return; }
                            Send(stream, 200, "application/json; charset=utf-8", InFmCfg.SaveHttpJson(ReadBody(stream, rest, length, InFmCfg.MaxConfigBytes))); return;
                        }
                    }
                    if (method == "GET" && path == "/api/infm") { /* background HTTP thread: volatile string read only, 0 Unity/FM calls */ InFmPushStore.MarkWebHost(target); Send(stream, 200, "application/json; charset=utf-8", InFmPushStore.MarkPolled()); return; }
                    if (method == "POST" && path == "/api/clubgoal")
                    {
                        if (length > 2048) { Send(stream, 413, "application/json", "{\"ok\":false}"); return; }
                        bool ok = ReceiveClubGoal(ReadBody(stream, rest, length, 2048));
                        Send(stream, 200, "application/json", ok ? "{\"ok\":true}" : "{\"ok\":false}");
                        return;
                    }
                    if (method == "POST" && path == "/api/moment")   // momentfx-v1: one scene to play, or which save scene is worn
                    {
                        if (length > InFmMomentStore.MaxBodyBytes) { Send(stream, 413, "application/json", "{\"error\":\"payload too large\"}"); return; }
                        bool taken = InFmMomentStore.Receive(ReadBody(stream, rest, length, InFmMomentStore.MaxBodyBytes));
                        Send(stream, 200, "application/json", taken ? "{\"ok\":true}" : "{\"ok\":false}");
                        return;
                    }
                    if (method == "GET" && path == "/api/cast/ball") { Send(stream, 200, "application/json; charset=utf-8", BallTalk.Ask(Environment.TickCount64)); return; }   // ball-chat-v1: a kept line of text, 0 Unity/FM calls
                    if (method == "POST" && path == "/api/goal/film")   // goal-film-v1: the page's mp4 of a goal whose pictures are here
                    {
                        if (length > GoalPhotos.MaxFilmBytes) { Send(stream, 413, "application/json", "{\"error\":\"payload too large\"}"); return; }
                        int at = target.IndexOf("?n=", StringComparison.Ordinal);
                        bool kept = at > 0 && GoalPhotos.SaveMovie(Uri.UnescapeDataString(target.Substring(at + 3)), GoalPhotos.ReadData(stream, rest, length));
                        Send(stream, 200, "application/json", kept ? "{\"ok\":true}" : "{\"ok\":false}");
                        return;
                    }
                    if (method == "POST" && path == "/api/goal/keep")   // photo-card-v1: the goal pictures that became cards; file names only
                    {
                        if (length > GoalPhotos.MaxHeldBytes) { Send(stream, 413, "application/json", "{\"error\":\"payload too large\"}"); return; }
                        Send(stream, 200, "application/json", GoalPhotos.Hold(ReadBody(stream, rest, length, GoalPhotos.MaxHeldBytes)) ? "{\"ok\":true}" : "{\"ok\":false}");
                        return;
                    }
                    if (method == "POST" && path == "/api/recap/book")   // mid-look-v1: this season's matches from the page's archive, kept in memory
                    {
                        if (length > MidBook.MaxBodyBytes) { Send(stream, 413, "application/json", "{\"error\":\"payload too large\"}"); return; }
                        Send(stream, 200, "application/json", MidBook.Receive(ReadBody(stream, rest, length, MidBook.MaxBodyBytes)) ? "{\"ok\":true}" : "{\"ok\":false}");
                        return;
                    }
                    if (method == "GET" && path == "/api/recap/fun")   // season-story-v1: one window at the season's end, never FM's and the page's together
                    {
                        Send(stream, 200, "application/json", RecapFun.WindowJson(Plugin.PanelEnabled.Value && Plugin.AutoOpenPanel.Value));
                        return;
                    }
                    if (method == "POST" && path == "/api/recap/fun")   // season-fun-v1: what only the page knows of the finished season, kept in memory
                    {
                        if (length > RecapFun.MaxBodyBytes) { Send(stream, 413, "application/json", "{\"error\":\"payload too large\"}"); return; }
                        Send(stream, 200, "application/json", RecapFun.Receive(ReadBody(stream, rest, length, RecapFun.MaxBodyBytes)) ? "{\"ok\":true}" : "{\"ok\":false}");
                        return;
                    }
                    if (method == "POST" && path == "/api/cast")   // laliga-cast-v1: one broadcast graphic, or the season ratings
                    {
                        if (length > CastStore.MaxBodyBytes) { Send(stream, 413, "application/json", "{\"error\":\"payload too large\"}"); return; }
                        bool taken = CastStore.Receive(ReadBody(stream, rest, length, CastStore.MaxBodyBytes));
                        Send(stream, 200, "application/json; charset=utf-8", CastStore.Status(taken));
                        return;
                    }
                    if (method == "POST" && path == "/api/infm/push")
                    {
                        // background HTTP thread: stores UTF-8 string + timestamp only, 0 Unity/FM calls.
                        if (length > InFmPushStore.MaxBodyBytes) { Send(stream, 413, "application/json", "{\"error\":\"payload too large\"}"); return; }
                        InFmPushStore.Receive(ReadBody(stream, rest, length, InFmPushStore.MaxBodyBytes));
                        Send(stream, 200, "application/json", "{\"ok\":true}");
                        return;
                    }
                    if (path == "/api/ingame")
                    {
                        // v5.16.4: the in-game season panel (its key, its pop-ups and notices) on or off, from Yagobi's settings.
                        if (method == "POST")
                        {
                            string q = target.Contains("?") ? target.Substring(target.IndexOf('?') + 1) : "";
                            if (q.Contains("on=0")) Plugin.PanelEnabled.Value = false;
                            else if (q.Contains("on=1")) Plugin.PanelEnabled.Value = true;
                            // v5.19: the in-game key is changed from Yagobi's shortcut window ("key=Ctrl+F6", or "key=Off").
                            // It must not be the report key; ReportPanel re-reads it on the next frame.
                            foreach (var part in q.Split('&'))
                            {
                                if (!part.StartsWith("key=", StringComparison.Ordinal)) continue;
                                string want = Uri.UnescapeDataString(part.Substring(4).Replace("+", "%2B")).Trim();
                                if (Hotkey.TryParse(want, out var hk) && (hk.Disabled || !Hotkey.TryParse(Plugin.HotkeyText.Value, out var rep) || rep.ToString() != hk.ToString()))
                                    Plugin.PanelHotkeyText.Value = hk.ToString();
                            }
                        }
                        Send(stream, 200, "application/json", "{\"on\":" + (Plugin.PanelEnabled.Value ? "true" : "false") + ",\"key\":\"" + (Plugin.PanelHotkeyText.Value ?? "").Replace("\"", "") + "\"}");
                        return;
                    }
                    if (path == "/api/scout/deep")
                    {
                        // v5.20 AI 영입 추천 (②): POST ?n=250 asks for one deeper read of FM's own player-search result
                        // (read only, never during a match, own time limit); GET returns the state and the last list.
                        if (method == "POST")
                        {
                            int n = ScoutDeep.Default;
                            int q = target.IndexOf("n=", StringComparison.Ordinal);
                            if (q >= 0) int.TryParse(target.Substring(q + 2).Split('&')[0], System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out n);
                            ScoutDeep.Request(n);
                        }
                        // rc-poll-v1: ?lite=1 = state only, without the (up to 300-row) list the page already has
                        Send(stream, 200, "application/json; charset=utf-8", method != "POST" && target.IndexOf("lite=1", StringComparison.Ordinal) >= 0 ? ScoutDeep.Status(false) : ScoutDeep.Json);
                        return;
                    }
                    if (method == "GET" && path == "/api/faces")   // face-more-v1: FM's own faces that came since the page last asked
                    {
                        Send(stream, 200, "application/json; charset=utf-8", FmFaces.News(target));
                        return;
                    }
                    if (method == "GET" && path == "/api/lab/faces")   // lab-face-v1: which of these players have a face in the packs
                    {
                        Send(stream, 200, "application/json; charset=utf-8", LabFaces.Ask(target));
                        return;
                    }
                    if (method == "GET" && (path == "/api/lab/league" || path == "/api/lab/teams"))
                    {
                        Send(stream, 200, "application/json; charset=utf-8", LeagueJson(target, path == "/api/lab/teams"));
                        return;
                    }
                    if (path == "/api/scout/world")
                    {
                        // world-v1 🌍 전체 선수 훑기 (영입 AI): POST ?go=1&scope=nation|cont&age=34&c=<career> starts (or carries on) the
                        // league walk, POST ?stop=1 stops it; GET returns progress, GET ?players=1 also the kept candidates (≤ 1,000).
                        string WorldQ(string wk) { int wat = target.IndexOf((target.Contains("?" + wk + "=") ? "?" : "&") + wk + "=", StringComparison.Ordinal); return wat < 0 ? null : Uri.UnescapeDataString(target.Substring(wat + wk.Length + 2).Split('&')[0]); }
                        if (method != "POST") ScoutWorld.CareerIs(WorldQ("c"));   // the page's career: another one drops the walk (no mixing of saves)
                        if (method == "POST")
                        {
                            if (WorldQ("stop") == "1") ScoutWorld.Stop();
                            else if (WorldQ("go") == "1")
                            {
                                int.TryParse(WorldQ("age") ?? "", System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out int age);
                                ScoutWorld.Start(WorldQ("scope") ?? "nation", age, WorldQ("c"));
                            }
                        }
                        Send(stream, 200, "application/json; charset=utf-8", ScoutWorld.Json(WorldQ("players") == "1"));
                        return;
                    }
                    if (path == "/api/scout/filter")
                    {
                        // v5.20 AI 영입 추천 (①, 실험 기능, 기본 꺼짐): put the conditions into FM's own search screen.
                        // Only a status for now: the FM search-filter events are learned first (see ScoutFilter).
                        Send(stream, 200, "application/json; charset=utf-8", method == "POST" ? ScoutFilter.Queue(ReadBody(stream, rest, length)) : ScoutFilter.Status);
                        return;
                    }
                    if (method == "GET" && path == "/api/tactics/pilocks")
                    {
                        // Snapshot only. No FM access and no probe start from HTTP.
                        Send(stream, 200, "application/json; charset=utf-8", PiProbe.Json);
                        return;
                    }
                    if (method == "GET" && path == "/api/tactics/positions")
                    {
                        Send(stream, 200, "application/json; charset=utf-8", PositionReports.Json(target));
                        return;
                    }
                    if (path == "/api/tactics/mine")
                    {
                        // my-tac-v1: the tactic in use as FM's tactics screen shows it (read only); POST = read it again soon
                        Send(stream, 200, "application/json; charset=utf-8", method == "POST" ? MyTactic.Request() : MyTactic.Json);
                        return;
                    }
                    if (method == "POST" && path == "/api/preview/book")
                    {
                        // prv-book-v1: what the season preview said, for the in-FM recap's '시즌 전 예상' sentence
                        Send(stream, 200, "application/json; charset=utf-8", PreviewBook.Save(ReadBody(stream, rest, length)));
                        return;
                    }
                    if (path == "/api/preview")
                    {
                        // prv-fm-v1: last season's final table of our league + FM's media prediction for every team (read only); POST ?y=YYYY = read it
                        Send(stream, 200, "application/json; charset=utf-8", method == "POST" ? SeasonPreview.Request(target.Contains("?") ? target.Substring(target.IndexOf('?') + 1) : "") : SeasonPreview.Json);
                        return;
                    }
                    if (path == "/api/cup-bracket")
                    {
                        // cup-bracket-v1: the bracket of a cup we play in (read only); POST ?c=name = its tab is open, read it
                        Send(stream, 200, "application/json; charset=utf-8", CupBracket.Ask(target.Contains("?") ? target.Substring(target.IndexOf('?') + 1) : "", method == "POST"));
                        return;
                    }
                    if (path == "/api/comp-scorers")
                    {
                        // comp-scorers-v1: the scorers of the competition of our next match (read only)
                        Send(stream, 200, "application/json; charset=utf-8", CompScorers.Json);
                        return;
                    }
                    if (path == "/api/tactics/files")
                    {
                        // tsc-v1: names + save times of the tactics saved with FM's own 저장 (files are never opened)
                        Send(stream, 200, "application/json; charset=utf-8", TacticBook.FilesJson(Plugin.FmUserFolder()));
                        return;
                    }
                    if (method == "POST" && path == "/api/tactics/book")
                    {
                        // tsc-v1: this season's tactic ranking summary, for the in-FM recap's one line
                        Send(stream, 200, "application/json; charset=utf-8", TacticBook.Save(ReadBody(stream, rest, length)));
                        return;
                    }
                    if (path == "/api/capa")
                    {
                        // v5.17.5: CA/PA opt-in from Yagobi's settings (off / ca / both). Off by default; applies from the next read.
                        if (method == "POST")
                        {
                            string q = target.Contains("?") ? target.Substring(target.IndexOf('?') + 1) : "";
                            string mode = q.Contains("mode=both") ? "both" : q.Contains("mode=ca") ? "ca" : "off";
                            Plugin.CaPaMode.Value = mode;
                            HiddenValues.AbilityMode = mode == "both" ? 2 : mode == "ca" ? 1 : 0;
                            if (HiddenValues.AbilityMode == 0) { HiddenValues.AbilityNamesSeen.Clear(); HiddenValues.AbilityProbeFound.Clear(); }
                            else HiddenValues.ProbeWanted = true; // capa-probe-v1: find the game's own CA/PA names (names only)
                            LiveHub.RequestRefresh();
                        }
                        Send(stream, 200, "application/json", "{\"mode\":\"" + (Plugin.CaPaMode?.Value ?? "off").Replace("\"", "") + "\"}");
                        return;
                    }
                    if (method == "POST" && path == "/api/training/apply")
                    {
                        // v5.15: individual-training orders; the next read sends them to the game.
                        string body = ReadBody(stream, rest, length);
                        string answer = TrainingWrite.Queue(body);
                        LiveHub.RequestRefresh();
                        Send(stream, 200, "application/json; charset=utf-8", answer);
                        return;
                    }
                    if (method == "POST" && path == "/api/career-link")
                    {
                        // v5.20 (#34): link this save's archive with another save name of the same career (or decline/unlink).
                        string body = ReadBody(stream, rest, length);
                        string answer = CareerLinks.Act(body, message => Plugin.L.LogInfo(message));
                        LiveHub.RequestRefresh();
                        Send(stream, 200, "application/json; charset=utf-8", answer);
                        return;
                    }
                    if (method == "POST" && path == "/api/match/sub")
                    {
                        // v5.18 Quick Sub: substitutions for the running match; sent on the game's main thread.
                        string body = ReadBody(stream, rest, length);
                        Send(stream, 200, "application/json; charset=utf-8", SubWrite.Queue(body));
                        return;
                    }
                    if (method == "POST" && path == "/api/fm/open")
                    {
                        // fm-link-v1: a player or a screen of FM, opened as a click in FM would (nothing is written to the game).
                        Send(stream, 200, "application/json; charset=utf-8", FmLinkState.Queue(ReadBody(stream, rest, length)));
                        return;
                    }
                    if (method == "GET" && path == "/api/fm/open")
                    {
                        Send(stream, 200, "application/json; charset=utf-8", FmLinkState.Status);
                        return;
                    }
                    if (method == "POST" && path == "/api/fm/follow")
                    {
                        FmLinkState.Want(!ReadBody(stream, rest, length).Contains("false", StringComparison.Ordinal));
                        Send(stream, 200, "application/json; charset=utf-8", "{\"ok\":true}");
                        return;
                    }
                    if (method == "POST" && path == "/api/match/pause")
                    {
                        Send(stream, 200, "application/json; charset=utf-8", PauseWrite.Queue());
                        return;
                    }
                    if (method == "GET" && path == "/api/match/pause")
                    {
                        Send(stream, 200, "application/json; charset=utf-8", PauseWrite.Status);
                        return;
                    }
                    if (path == "/api/inbox/open")
                    {
                        // "FM에서 처리하기": open this message in FM's own inbox (same as clicking it there). GET = result.
                        Send(stream, 200, "application/json; charset=utf-8", method == "POST" ? InboxRead.AskOpen(ReadBody(stream, rest, length)) : InboxRead.OpenStatus);
                        return;
                    }
                    if (path == "/api/inbox" && (method == "GET" || method == "POST"))
                    {
                        // v5.19 받은 편지함: FM's inbox read into Yagobi (read only). GET returns the last read and asks for a
                        // new one when it is a few seconds old; POST always asks.
                        if (method == "POST") ReadBody(stream, rest, length);
                        InboxRead.Ask(method == "POST");
                        Send(stream, 200, "application/json; charset=utf-8", InboxRead.Status);
                        return;
                    }
                    if (path == "/api/office/control" && (method == "GET" || method == "POST"))
                    {
                        // office-v1 감독실: FM control. The host (FmControl) owns permission, the lock and the checks; the page only asks.
                        Send(stream, 200, "application/json; charset=utf-8", method == "POST" ? OfficeHost.Post(ReadBody(stream, rest, length)) : OfficeHost.Status());
                        return;
                    }
                    if (method == "GET" && path == "/api/match/sub")
                    {
                        Send(stream, 200, "application/json; charset=utf-8", SubWrite.Status);
                        return;
                    }
                    if (method == "GET" && path == "/api/training/apply")
                    {
                        Send(stream, 200, "application/json; charset=utf-8", TrainingWrite.Status);
                        return;
                    }
                    if (method == "POST" && path == "/api/update/check")
                    {
                        UpdateNotice.CheckSoon();
                        Send(stream, 200, "application/json; charset=utf-8", UpdateInstaller.StatusJson());
                        return;
                    }
                    if (method == "POST" && path == "/api/ai/write")
                    {
                        // AI edition: write now (the dashboard's button, or after a match when the person turned that on).
                        bool auto = target.Contains("auto=1");
                        Send(stream, 200, "application/json; charset=utf-8", AiStart?.Invoke(auto) ?? NoAi);
                        return;
                    }
                    if (method == "POST" && path == "/api/ai/ask")
                    {
                        // AI edition: a short piece on request (a diary, advice on a note, a briefing on the next opponent).
                        string body = ReadBody(stream, rest, length);
                        Send(stream, 200, "application/json; charset=utf-8", AiAsk?.Invoke(body) ?? NoAi);
                        return;
                    }
                    if (method == "POST" && path == "/api/plugins/toggle")
                    {
                        // v5.17 플러그인 점검: one plugin off or on again (applies when FM27 restarts).
                        Send(stream, 200, "application/json; charset=utf-8", PluginCheck.Toggle(ReadBody(stream, rest, length)));
                        return;
                    }
                    if (method == "GET" && path == "/api/plugins")
                    {
                        Send(stream, 200, "application/json; charset=utf-8", PluginCheck.StatusJson());
                        return;
                    }
                    if (method == "POST" && path == "/api/log")
                    {
                        // A script error (or a short note) from the Yagobi page, kept in the event log.
                        Diagnostics.Page(ReadBody(stream, rest, length));
                        Send(stream, 200, "application/json", "{\"ok\":true}");
                        return;
                    }
                    if (method == "POST" && path == "/api/diag/bundle")
                    {
                        // "문제 보고": the logs and facts in one zip on the desktop; the folder opens.
                        string file = Diagnostics.Bundle(ReadBody(stream, rest, length));
                        if (file != null) UpdateInstaller.LaunchOutside(Path.GetDirectoryName(file));
                        Send(stream, 200, "application/json; charset=utf-8", file == null ? "{\"ok\":false}"
                            : "{\"ok\":true,\"name\":\"" + JsonText(Path.GetFileName(file)) + "\",\"folder\":\"" + JsonText(Diagnostics.Hide(Path.GetDirectoryName(file))) + "\"}");
                        return;
                    }
                    if (method == "POST" && path == "/api/diag/feedback")
                    {
                        // fb-v1 🐞 피드백: one zip (what was written, Yagobi's screen capture, the logs) in SeasonRecap-logs\feedback.
                        Send(stream, 200, "application/json; charset=utf-8", Diagnostics.Feedback(ReadBody(stream, rest, length)));
                        return;
                    }
                    if (method == "POST" && path == "/api/diag/feedback/open")
                    {
                        string dir = Diagnostics.FeedbackFolder;
                        try { Directory.CreateDirectory(dir); } catch (Exception) { }
                        UpdateInstaller.LaunchOutside(dir);
                        Send(stream, 200, "application/json", "{\"ok\":true}");
                        return;
                    }
                    if (method == "POST" && path == "/api/update/install")
                    {
                        UpdateInstaller.Start();
                        Send(stream, 200, "application/json; charset=utf-8", UpdateInstaller.StatusJson());
                        return;
                    }
                    if (method != "GET" && method != "HEAD") { Send(stream, 405, "text/plain", "method not allowed"); return; }
                    Route(stream, path, inm, target);   // live-part-v1b: /api/live?m=1 needs the query
                }
            }
            catch (Exception) { /* a closed window or a timeout: nothing to do */ }
        }

        /// <summary>AI edition: the writing status as JSON, and a request to write now (the argument: asked automatically).</summary>
        public static Func<string> AiStatus;
        public static Func<bool, string> AiStart;
        public static Func<string, string> AiAsk;
        private const string NoAi = "{\"edition\":false}";

        private static void Route(NetworkStream stream, string path, string inm = null, string target = null)
        {
            // v5.17: screens in their own files (mod-<name>.js), loaded by the page when first needed.
            // Pixel Town 3. Only literal bundled paths can reach SendFile.
            switch (path)
            {
                case "/pt-atlas.webp": SendFile(stream, "pt-atlas.webp", "image/webp", inm); return;
                case "/pt-buildings.webp": SendFile(stream, "pt-buildings.webp", "image/webp", inm); return;
                case "/pt-events.webp": SendFile(stream, "pt-events.webp", "image/webp", inm); return;
                case "/pt-facilities.webp": SendFile(stream, "pt-facilities.webp", "image/webp", inm); return;
                case "/pt-heading.woff2": SendFile(stream, "pt-heading.woff2", "font/woff2", inm); return;
                case "/pt-keepsakes.webp": SendFile(stream, "pt-keepsakes.webp", "image/webp", inm); return;
                case "/pt-large.webp": SendFile(stream, "pt-large.webp", "image/webp", inm); return;
                case "/pt-people.webp": SendFile(stream, "pt-people.webp", "image/webp", inm); return;
                case "/pt-places.webp": SendFile(stream, "pt-places.webp", "image/webp", inm); return;
                case "/pt-rooms-art.webp": SendFile(stream, "pt-rooms-art.webp", "image/webp", inm); return;
                case "/pt-shops.webp": SendFile(stream, "pt-shops.webp", "image/webp", inm); return;
                case "/pt-skylines.webp": SendFile(stream, "pt-skylines.webp", "image/webp", inm); return;
                case "/pt-small.webp": SendFile(stream, "pt-small.webp", "image/webp", inm); return;
                case "/pt-stadium-art.webp": SendFile(stream, "pt-stadium-art.webp", "image/webp", inm); return;
                case "/pt-streets.webp": SendFile(stream, "pt-streets.webp", "image/webp", inm); return;
                case "/pt-town-day.webp": SendFile(stream, "pt-town-day.webp", "image/webp", inm); return;
                case "/pt-commute.webp": SendFile(stream, "pt-commute.webp", "image/webp", inm); return;
                case "/pt-hub.webp": SendFile(stream, "pt-hub.webp", "image/webp", inm); return;
                case "/pt-gallery.webp": SendFile(stream, "pt-gallery.webp", "image/webp", inm); return;
                case "/pt-heirlooms.webp": SendFile(stream, "pt-heirlooms.webp", "image/webp", inm); return;
                case "/pt-courts.webp": SendFile(stream, "pt-courts.webp", "image/webp", inm); return;
                case "/pt-markets.webp": SendFile(stream, "pt-markets.webp", "image/webp", inm); return;
                case "/pt-platforms.webp": SendFile(stream, "pt-platforms.webp", "image/webp", inm); return;
                case "/pt-sm-01.webp": SendFile(stream, "pt-sm-01.webp", "image/webp", inm); return;
                case "/pt-sm-02.webp": SendFile(stream, "pt-sm-02.webp", "image/webp", inm); return;
                case "/pt-sm-03.webp": SendFile(stream, "pt-sm-03.webp", "image/webp", inm); return;
                case "/pt-sm-04.webp": SendFile(stream, "pt-sm-04.webp", "image/webp", inm); return;
                case "/pt-sm-05.webp": SendFile(stream, "pt-sm-05.webp", "image/webp", inm); return;
                case "/pt-sm-06.webp": SendFile(stream, "pt-sm-06.webp", "image/webp", inm); return;
                case "/pt-sm-07.webp": SendFile(stream, "pt-sm-07.webp", "image/webp", inm); return;
                case "/pt-sm-08.webp": SendFile(stream, "pt-sm-08.webp", "image/webp", inm); return;
                case "/pt-sm-derby.webp": SendFile(stream, "pt-sm-derby.webp", "image/webp", inm); return;
                case "/pt-sm-down.webp": SendFile(stream, "pt-sm-down.webp", "image/webp", inm); return;
                case "/pt-sm-final.webp": SendFile(stream, "pt-sm-final.webp", "image/webp", inm); return;
                case "/pt-sm-rise.webp": SendFile(stream, "pt-sm-rise.webp", "image/webp", inm); return;
                case "/pt-sm-safe.webp": SendFile(stream, "pt-sm-safe.webp", "image/webp", inm); return;
                case "/pt-sm-win.webp": SendFile(stream, "pt-sm-win.webp", "image/webp", inm); return;
                case "/pt-corridor9.webp": SendFile(stream, "pt-corridor9.webp", "image/webp", inm); return;
                case "/pt-street9.webp": SendFile(stream, "pt-street9.webp", "image/webp", inm); return;
                case "/pt-crafts9.webp": SendFile(stream, "pt-crafts9.webp", "image/webp", inm); return;
                case "/pt-deco10.webp": SendFile(stream, "pt-deco10.webp", "image/webp", inm); return;
            }
            // round-rev-v1: the photos of 라운드 리뷰 and the shirt shapes that take a club's colour.
            if (path.StartsWith("/rr-", StringComparison.Ordinal) && System.Text.RegularExpressions.Regex.IsMatch(path, "^/rr-(?:(?:net|fans|stad|tun)|(?:win|hug|alone|slide|lee)(?:-0)?|duel(?:-[01])?)\\.webp$"))
            {
                SendFile(stream, path.Substring(1), "image/webp", inm);
                return;
            }
            // paper-new-v1: the newspaper's photos.
            if (path.StartsWith("/np-", StringComparison.Ordinal) && System.Text.RegularExpressions.Regex.IsMatch(path, "^/np-(?:net|stad|glove|spot|rain|day|bench|boots|scarf|tunnel|board)\\.webp$"))
            {
                SendFile(stream, path.Substring(1), "image/webp", inm);
                return;
            }
            if (path.StartsWith("/mod-", StringComparison.Ordinal) && path.EndsWith(".js", StringComparison.Ordinal)
                && System.Text.RegularExpressions.Regex.IsMatch(path, "^/mod-[a-z0-9-]{1,40}\\.js$"))
            {
                SendFile(stream, path.Substring(1), "text/javascript; charset=utf-8", inm);
                return;
            }
            // goalfx-v1: the coin shop previews the centre goal scenes from the very packs FM draws (embedded once, under infm).
            if ((path.StartsWith("/goalfx-", StringComparison.Ordinal) || path.StartsWith("/moment-", StringComparison.Ordinal))
                && System.Text.RegularExpressions.Regex.IsMatch(path, "^/(?:goalfx|moment)-[a-z-]{1,20}\\.bin$"))
            {
                SendFile(stream, path.Substring(1), "application/octet-stream", inm);
                return;
            }
            // goal-bar-v1: a competition's goal bar as a film for the previews, /goalbar/<id>-<goal 0..2>-<english 0|1>-<size in %>-<still 0|1>
            if (path.StartsWith("/goalbar/", StringComparison.Ordinal))
            {
                var ask = System.Text.RegularExpressions.Regex.Match(path, "^/goalbar/([a-z]{3,6})-([0-2])-([01])-([1-9][0-9])-([01])$"); byte[] film = null;
                try { if (ask.Success) film = GoalBarFilm.Make(ask.Groups[1].Value, ask.Groups[2].Value[0] - '0', ask.Groups[3].Value == "1", int.Parse(ask.Groups[4].Value, System.Globalization.CultureInfo.InvariantCulture) / 100f, ask.Groups[5].Value == "1"); } catch (Exception) { film = null; }
                if (film == null) { Send(stream, 404, "text/plain", "not found"); return; }
                Send(stream, 200, "application/octet-stream", film);
                return;
            }
            // v6-css-route-v1 (12-08 '흰띠'): the 야고비 6 look layers (v6-base/v6-read/v6-lite.css) were never served here (404),
            // so every v6 rule was missing on the PC (white unstyled buttons on 홈 and 매치센터); the dev mock server served them.
            if (path.StartsWith("/v6-", StringComparison.Ordinal) && path.EndsWith(".css", StringComparison.Ordinal)
                && System.Text.RegularExpressions.Regex.IsMatch(path, "^/v6-[a-z0-9-]{1,30}\\.css$"))
            {
                SendFile(stream, path.Substring(1), "text/css; charset=utf-8", inm);
                return;
            }
            switch (path)
            {
                case "/":
                case "/index.html":
                case "/_ovmain.html": // ovmem: private entry, SAME origin and app bytes. Older servers answer 404.
                    SendFile(stream, "index.html", "text/html; charset=utf-8", inm, path == "/_ovmain.html");
                    return;
                case "/app.js":
                    SendFile(stream, "app.js", "text/javascript; charset=utf-8", inm);
                    return;
                case "/app.css":
                    SendFile(stream, "app.css", "text/css; charset=utf-8", inm);
                    return;
                case "/api/version":
                {
                    LiveHub.Touch();
                    string version = "{\"version\":" + LiveHub.Version.ToString(System.Globalization.CultureInfo.InvariantCulture)
                        + ",\"report\":" + (LiveHub.Html != null ? "true" : "false")
                        + ",\"html\":" + LiveHub.HtmlVersion.ToString(System.Globalization.CultureInfo.InvariantCulture) + LiveHub.ProblemField() + Compat.VersionField()
                        + ",\"fv\":" + LiveHub.FullVersion.ToString(System.Globalization.CultureInfo.InvariantCulture)   // live-part-v1
                        + (LiveHub.Flags is string fl && LiveMatch.LiveNow ? ",\"flags\":" + fl + (SeasonController.ReadOtherAt != 0 && unchecked((uint)(Environment.TickCount - SeasonController.ReadOtherAt)) < 800u ? ",\"rb\":1" : "") + (TacWatch.On ? ",\"tc\":1" : "") + (PanelWatch.On ? ",\"fp\":1" : "") + (PanelWatch.TeamReport ? ",\"tr\":1" : ",\"tr\":0") /* cup-day-v1 */ : "") + "}";   // flag-busy-v1
                    if (!LiveMatch.LiveNow && FmLinkState.View is string shown) version = version.Substring(0, version.Length - 1) + ",\"fm\":" + shown + "}"; // fm-link-v1
                    if (target == "/api/version?ovck=1")
                    {
                        Volatile.Write(ref _checklistHostAt, Environment.TickCount64);
                        long at = Interlocked.Exchange(ref _checklistAsk, 0);
                        if (at > 0 && DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() - at < 5000)
                            version = ChecklistBody(version, at);
                    }
                    Send(stream, 200, "application/json", version);
                    return;
                }
                case "/api/compat":
                    Send(stream, 200, "application/json; charset=utf-8", Compat.Json());
                    return;
                case "/api/season-merit":
                    Send(stream, 200, "application/json; charset=utf-8", LiveHub.MeritJson());
                    return;
                case "/api/live":
                    LiveHub.Touch();
                    if (target != null && target.EndsWith("?m=1", StringComparison.Ordinal) && !LiveHub.NoDataYet) { Send(stream, 200, "application/json; charset=utf-8", LiveHub.MatchPart); return; }   // live-part-v1
                    Send(stream, 200, "application/json; charset=utf-8", LiveHub.Json ?? "{\"version\":0}");
                    return;
                case "/api/club":   // no-club-v1
                    Send(stream, 200, "application/json; charset=utf-8", LiveHub.NoClubJson);
                    return;
                case "/api/update":
                    Send(stream, 200, "application/json; charset=utf-8", UpdateInstaller.StatusJson());
                    return;
                case "/api/ai":
                    Send(stream, 200, "application/json; charset=utf-8", AiStatus?.Invoke() ?? NoAi);
                    return;
                case "/report":
                    LiveHub.Touch();
                    Send(stream, 200, "text/html; charset=utf-8", LiveHub.Html ?? WaitingPage());
                    return;
            }
            if (path.StartsWith("/img/complogo/", StringComparison.Ordinal))
            {
                // v5.18: a competition's logo from the logo packs, for the scoreboards.
                string name = null;
                try { name = Uri.UnescapeDataString(path.Substring("/img/complogo/".Length)); } catch (Exception) { name = null; }
                var logo = !string.IsNullOrWhiteSpace(name) && name.Length <= 120 ? LiveHub.Picture("complogo", null, name) : null;
                if (logo == null) { Send(stream, 404, "text/plain", "not found"); return; }
                Send(stream, 200, "image/png", logo, cache: true);
                return;
            }
            if (path.StartsWith("/img/trophy/", StringComparison.Ordinal))   // drawn-trophy-v1
            {
                string name;
                try { name = Uri.UnescapeDataString(path.Substring("/img/trophy/".Length)); } catch (Exception) { name = null; }
                var picture = !string.IsNullOrWhiteSpace(name) && name.Length <= 120 ? LiveHub.Picture("trophy", null, name) : null;
                if (picture == null) { Send(stream, 404, "text/plain", "not found"); return; }
                Send(stream, 200, "image/png", picture, cache: true);   // lg-tro-pack-v1: the table head asks on every redraw
                return;
            }
            if (path.StartsWith("/img/comp/", StringComparison.Ordinal))
            {
                // A competition's logo or trophy by its name, as the graphics packs have it.
                string name = null;
                try { name = Uri.UnescapeDataString(path.Substring("/img/comp/".Length)); } catch (Exception) { name = null; }
                var picture = !string.IsNullOrWhiteSpace(name) && name.Length <= 120 ? LiveHub.Picture("comp", null, name) : null;
                if (picture == null) { Send(stream, 404, "text/plain", "not found"); return; }
                Send(stream, 200, "image/png", picture, cache: true);
                return;
            }
            if (path.StartsWith("/img/film/", StringComparison.Ordinal))   // goal-film-v1: the goal's mp4, or its pictures until the page has made one
            {
                var film = GoalPhotos.Film(path.Substring("/img/film/".Length), out bool movie);
                if (film == null) { Send(stream, 404, "text/plain", "not found"); return; }
                Send(stream, 200, movie ? "video/mp4" : "application/octet-stream", film);
                return;
            }
            if (path.StartsWith("/img/goal/", StringComparison.Ordinal))   // goal-photo-v1: FM's own screen at one of our goals
            {
                var photo = GoalPhotos.Read(path.Substring("/img/goal/".Length));
                if (photo == null) { Send(stream, 404, "text/plain", "not found"); return; }
                Send(stream, 200, "image/jpeg", photo, cache: true);
                return;
            }
            if (path.StartsWith("/img/pface/", StringComparison.Ordinal))   // lab-face-v1: another club's player, straight from the face pack
            {
                var face = uint.TryParse(path.Substring("/img/pface/".Length), System.Globalization.NumberStyles.None,
                    System.Globalization.CultureInfo.InvariantCulture, out var person) ? LabFaces.Png(person) : null;
                if (face == null) { Send(stream, 404, "text/plain", "not found"); return; }
                Send(stream, 200, "image/png", face, cache: true);
                return;
            }
            if (path == "/img/crest" || path == "/img/league" || path.StartsWith("/img/face/", StringComparison.Ordinal) || path.StartsWith("/img/club/", StringComparison.Ordinal))
            {
                string kind = path == "/img/crest" ? "crest" : path == "/img/league" ? "league" : path.StartsWith("/img/face/", StringComparison.Ordinal) ? "face" : "club";
                uint? id = null;
                if (kind != "crest" && kind != "league")
                {
                    if (!uint.TryParse(path.Substring(path.LastIndexOf('/') + 1), System.Globalization.NumberStyles.None,
                        System.Globalization.CultureInfo.InvariantCulture, out var number)) { Send(stream, 404, "text/plain", "not found"); return; }
                    id = number;
                }
                var png = LiveHub.Picture(kind, id);
                if (png == null) { Send(stream, 404, "text/plain", "not found"); return; }
                Send(stream, 200, "image/png", png, cache: true);
                return;
            }
            Send(stream, 404, "text/plain", "not found");
        }

        private static string WaitingPage() =>
            "<!doctype html><meta charset=utf-8><body style=\"background:#0b1018;color:#cfd6e2;font:16px system-ui;display:grid;place-items:center;height:90vh\">"
            + "<p>시즌 결산을 준비하고 있어요. 잠시 후 다시 열어 주세요.</p></body>";

        /// <summary>A page file: from the live folder beside the mod when it exists (so the page can be
        /// updated without restarting the game), otherwise from the copy built into the mod.</summary>
        // file-etag-v1 (6.7 꾸러미 ⑤): every page file used to be read again in full (app.js 3.5 MB copied out of the DLL inside FM)
        // and sent with no-store, so WebView2 kept nothing. Now each file carries a tag (disk: time + size; built in: the DLL's
        // build id) and 'no-cache': WebView2 keeps its copy and asks "still this one?" → 304 with no body and no read.
        private static readonly string BuildTag = Tag(typeof(Plugin).Assembly.ManifestModule.ModuleVersionId.ToString("N").Substring(0, 12));

        private static string Tag(string raw) => "\"" + raw + "\"";

        private static bool SameTag(string inm, string etag)
        {
            if (inm == null || etag == null) return false;
            foreach (var part in inm.Split(','))
            {
                var t = part.Trim();
                if (t == etag || t == "W/" + etag) return true;
            }
            return false;
        }

        // These two policies isolate the main document's execution context while retaining localStorage
        // and storage events across windows. Same-origin /report iframe also needs a compatible COEP.
        private const string EmbedPolicy = "Cross-Origin-Embedder-Policy: credentialless\r\n";
        private const string MainPolicy = "Cross-Origin-Opener-Policy: same-origin\r\n" + EmbedPolicy;

        private static void SendFile(NetworkStream stream, string name, string type, string inm = null, bool isolatedMain = false)
        {
            string policy = isolatedMain ? MainPolicy : "";
            byte[] bytes = null;
            string etag = null;
            try
            {
                string folder = Plugin.Folder;
                string file = folder == null ? null : Path.Combine(folder, "live", name);
                if (file != null && File.Exists(file))
                {
                    var info = new FileInfo(file);
                    etag = Tag("d" + info.LastWriteTimeUtc.Ticks.ToString("x") + "-" + info.Length.ToString("x"));
                    if (SameTag(inm, etag)) { NotModified(stream, etag, policy); return; }
                    bytes = File.ReadAllBytes(file);
                }
            }
            catch (Exception) { bytes = null; etag = null; }
            if (bytes == null)
            {
                etag = Tag("r" + BuildTag.Trim('"') + "-" + name);
                if (SameTag(inm, etag)) { NotModified(stream, etag, policy); return; }
                try
                {
                    using var resource = typeof(Plugin).Assembly.GetManifestResourceStream((name.StartsWith("goalfx-", StringComparison.Ordinal) || name.StartsWith("moment-", StringComparison.Ordinal) ? "SeasonReview.infm." : "SeasonReview.live.") + name);
                    if (resource != null)
                    {
                        using var copy = new MemoryStream();
                        resource.CopyTo(copy);
                        bytes = copy.ToArray();
                    }
                }
                catch (Exception) { bytes = null; }
            }
            if (bytes == null) { Send(stream, 404, "text/plain", "missing " + name); return; }
            Send(stream, 200, type, bytes, etag: etag, policy: policy);
        }

        private static void NotModified(NetworkStream stream, string etag, string policy)
        {
            var bytes = Encoding.ASCII.GetBytes("HTTP/1.1 304 Not Modified\r\n" + policy + "ETag: " + etag + "\r\nCache-Control: no-cache\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
            stream.Write(bytes, 0, bytes.Length);
            stream.Flush();
            Finish(stream);
        }

        /// <summary>The request's head; whatever of the body came with it is handed back in <paramref name="rest"/>.</summary>
        private static string ReadHead(NetworkStream stream, out byte[] rest)
        {
            rest = Array.Empty<byte>();
            var buffer = new byte[8192];
            int total = 0;
            while (total < buffer.Length)
            {
                int read = stream.Read(buffer, total, buffer.Length - total);
                if (read <= 0) break;
                total += read;
                int end = HeadEnd(buffer, total);
                if (end >= 0)
                {
                    rest = new byte[total - end - 4];
                    Array.Copy(buffer, end + 4, rest, 0, rest.Length);
                    return Encoding.ASCII.GetString(buffer, 0, end);
                }
            }
            return null;
        }

        private static int HeadEnd(byte[] bytes, int count)
        {
            for (int i = 0; i + 3 < count; i++)
                if (bytes[i] == 13 && bytes[i + 1] == 10 && bytes[i + 2] == 13 && bytes[i + 3] == 10) return i;
            return -1;
        }

        /// <summary>A small request body (UTF-8, at most 32 KB); longer ones are cut.</summary>
        internal static string JsonText(string text)
        {
            var b = new StringBuilder();
            foreach (char c in text ?? "")
            {
                if (c == '"' || c == '\\') b.Append('\\').Append(c);
                else if (c < ' ') b.Append(' ');
                else b.Append(c);
            }
            return b.ToString();
        }

        private static string ReadBody(NetworkStream stream, byte[] rest, int length, int maxBytes = 32 * 1024)
        {
            if (length <= 0) return "";
            length = Math.Min(length, maxBytes);
            var body = new byte[length];
            int have = Math.Min(rest.Length, length);
            Array.Copy(rest, body, have);
            while (have < length)
            {
                int read = stream.Read(body, have, length - have);
                if (read <= 0) break;
                have += read;
            }
            return Encoding.UTF8.GetString(body, 0, have);
        }

        private static void Send(NetworkStream stream, int status, string type, string body) =>
            Send(stream, status, type, Encoding.UTF8.GetBytes(body ?? ""),
                policy: type.StartsWith("text/html", StringComparison.OrdinalIgnoreCase) ? EmbedPolicy : ""); // /report

        private static void Send(NetworkStream stream, int status, string type, byte[] body, bool cache = false, string etag = null, string policy = "")
        {
            string reason = status switch { 200 => "OK", 400 => "Bad Request", 403 => "Forbidden", 404 => "Not Found", 405 => "Method Not Allowed", 413 => "Payload Too Large", _ => "Error" };
            var head = new StringBuilder();
            head.Append("HTTP/1.1 ").Append(status).Append(' ').Append(reason).Append("\r\n");
            head.Append(policy);
            head.Append("Content-Type: ").Append(type).Append("\r\n");
            head.Append("Content-Length: ").Append(body.Length).Append("\r\n");
            if (etag != null) head.Append("ETag: ").Append(etag).Append("\r\nCache-Control: no-cache\r\n");
            else head.Append(cache ? "Cache-Control: max-age=300\r\n" : "Cache-Control: no-store\r\n");
            head.Append("X-Content-Type-Options: nosniff\r\n");
            head.Append("Connection: close\r\n\r\n");
            var bytes = Encoding.ASCII.GetBytes(head.ToString());
            stream.Write(bytes, 0, bytes.Length);
            // In pieces: a traffic filter on the PC (AdGuard and the like) reads the page files slowly,
            // and one large write could run into the send timeout half way.
            for (int at = 0; at < body.Length; at += 65536)
                stream.Write(body, at, Math.Min(65536, body.Length - at));
            stream.Flush();
            Finish(stream);
        }

        /// <summary>Ends the answer politely: says "nothing more to send", then waits a moment for the other
        /// side to close. Closing at once made Windows reset the connection when a filter program sat in
        /// between, and the large page files arrived cut off.</summary>
        private static void Finish(NetworkStream stream)
        {
            try
            {
                var socket = stream.Socket;
                socket.Shutdown(SocketShutdown.Send);
                socket.ReceiveTimeout = 1500;
                var spare = new byte[2048];
                var until = DateTime.UtcNow.AddSeconds(3);
                while (DateTime.UtcNow < until && socket.Receive(spare) > 0) { }
            }
            catch (Exception) { /* already closed by the other side: fine */ }
        }
    }
}
