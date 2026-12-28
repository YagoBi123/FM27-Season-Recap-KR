using System;
using System.IO;
using System.Net.Http;
using System.Threading.Tasks;

namespace SeasonReview
{
    /// <summary>
    /// Looks in the background 45 s after the game starts and then every hour whether a newer
    /// release of this edition is on GitHub. A new version gives one corner notice and a
    /// "new version" button in the review window that opens the download page. Nothing is
    /// downloaded or installed by the mod itself.
    /// </summary>
    internal static class UpdateNotice
    {
        // Once an hour while the game is open, so a release shows up mid-session too (one small request; GitHub allows 60 an hour).
        private const double HoursBetweenChecks = 1;
        private static volatile string _latest, _page;
        /// <summary>From the last check: the download of this edition, its size and the release notes (Yagobi's update dialog).</summary>
        public static volatile string AssetUrl, Notes;
        public static long AssetSize;
        /// <summary>From the last check: the release is a bug-fix hotfix (its title or the top of its notes say so).</summary>
        public static volatile bool Hotfix;
        // The corner notice waits for this run's first check, so a hotfix is named as one (the saved state has no title).
        private static volatile bool _fresh;
        private static volatile bool _toastDue;
        private static volatile bool _checking;
        private static DateTime _checkedAt = DateTime.MinValue, _askedAt = DateTime.MinValue;
        private static volatile string _error;

        /// <summary>When GitHub was last asked (UTC; MinValue when never), and whether a check is running now.</summary>
        public static DateTime CheckedAt => _checkedAt;
        public static bool Checking => _checking;
        /// <summary>The last check's problem in plain words, or null.</summary>
        public static string Error => _error;
        private static string _notified;

        /// <summary>The newer version, or null when this one is current (or nothing is known).</summary>
        public static string Available => _latest != null && !TestBuild && UpdateCheck.IsNewer(_latest, Plugin.Version) ? _latest : null;

        /// <summary>test-build-v1: a PC test kit puts test-build.txt next to the DLL, so a candidate build never announces the release it is being tested for.</summary>
        private static bool? _test;
        public static bool TestBuild { get { if (_test == null) { try { var f = new System.IO.FileInfo(System.IO.Path.Combine(Plugin.Folder ?? "", "test-build.txt")); _test = f.Exists && f.Length > 0; } catch (Exception) { _test = false; } } return _test.Value; } }
        public static string Page => _page ?? "https://github.com/" + Repository + "/releases/latest";

        /// <summary>recap-info-v1: the 결산 ⚙ row links the FAQ and the bug form of the same repository.</summary>
        internal static string Repository => string.IsNullOrWhiteSpace(Plugin.UpdateRepository?.Value)
            ? "YagoBi123/FM27-Season-Recap-KR" : Plugin.UpdateRepository.Value.Trim().Trim('/');

        private static string StatePath => Path.Combine(BepInEx.Paths.ConfigPath, Plugin.Guid + ".update.txt");
        private static bool AiEdition => Plugin.Guid.EndsWith(".ai", StringComparison.Ordinal);

        public static void Start()
        {
            try
            {
                if (Plugin.UpdateCheckEnabled?.Value == false) return;
                DateTime checkedAt = DateTime.MinValue;
                if (File.Exists(StatePath))
                {
                    var parts = File.ReadAllText(StatePath).Split('\n');
                    if (parts.Length >= 4)
                    {
                        DateTime.TryParse(parts[0].Trim(), System.Globalization.CultureInfo.InvariantCulture,
                            System.Globalization.DateTimeStyles.RoundtripKind, out checkedAt);
                        _latest = Empty(parts[1]);
                        _page = Empty(parts[2]);
                        _notified = Empty(parts[3]);
                        _checkedAt = checkedAt;
                    }
                }
                if (Available != null && _notified != _latest) _toastDue = true;
                // First check 45 s after every start, then every hour while the game stays open
                // (a release made mid-session shows within the hour). One small request each time.
                var wait = TimeSpan.FromSeconds(45);
                var stop = _stop = new System.Threading.CancellationTokenSource();   // hot-v1: ends with this core
                Task.Run(async () =>
                {
                    try
                    {
                        await Task.Delay(wait, stop.Token);
                        while (!stop.IsCancellationRequested)
                        {
                            await CheckOnce();
                            await Task.Delay(TimeSpan.FromHours(HoursBetweenChecks), stop.Token);
                        }
                    }
                    catch (OperationCanceledException) { }
                });
            }
            catch (Exception e) { Plugin.L.LogInfo("Update check skipped: " + e.Message); }
        }

        private static System.Threading.CancellationTokenSource _stop;

        /// <summary>hot-v1: the hourly check ends (this core is being swapped out).</summary>
        public static void Stop() { try { _stop?.Cancel(); } catch (Exception) { } }

        private static async Task CheckOnce()
        {
                    if (_checking) return;
                    _checking = true;
                    try
                    {
                        using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(15) };
                        http.DefaultRequestHeaders.UserAgent.ParseAdd("FM27-Season-Recap-KR/" + Plugin.Version);
                        http.DefaultRequestHeaders.Accept.ParseAdd("application/vnd.github+json");
                        string json = await http.GetStringAsync("https://api.github.com/repos/" + Repository + "/releases/latest");
                        string latest = UpdateCheck.LatestVersion(json, AiEdition);
                        ReadAsset(json);
                        if (latest != null)
                        {
                            _latest = latest;
                            _page = UpdateCheck.ReleasePage(json, Repository);
                        }
                        if (Available != null && _notified != _latest) _toastDue = true;
                        // recap-only-v1: no Yagobi to press the update chip, so the 결산만 install gets the new
                        // version by itself (download now, install after FM27 closes).
                        if (Available != null && AssetUrl != null && Plugin.RecapOnly && Plugin.RecapAutoInstall?.Value != false)
                            UpdateInstaller.Start(auto: true);
                        _checkedAt = DateTime.UtcNow;
                        _error = null;
                        _fresh = true;
                        Save();
                        Plugin.L.LogInfo(Available != null
                            ? $"Update check: version {_latest} is available ({_page})."
                            : $"Update check: {Plugin.Version} is the newest version.");
                    }
                    catch (Exception e)
                    {
                        _error = e is HttpRequestException || e is TaskCanceledException
                            ? "GitHub에 연결하지 못했어요. 인터넷 연결을 확인해 주세요."
                            : "업데이트를 확인하지 못했어요.";
                        Plugin.L.LogInfo("Update check skipped: " + e.Message);
                    }
                    finally { _checking = false; }
        }

        /// <summary>Checks now (Yagobi asks before downloading when the last check is not in memory).</summary>
        public static Task CheckNow() => CheckOnce();

        /// <summary>Yagobi's "check for updates": at most once a minute, so GitHub is never asked in a loop.</summary>
        public static bool CheckSoon()
        {
            if (_checking || DateTime.UtcNow - _askedAt < TimeSpan.FromSeconds(60)) return false;
            _askedAt = DateTime.UtcNow;
            Task.Run(async () => { try { await CheckOnce(); } catch (Exception) { } });
            return true;
        }

        private static void ReadAsset(string json)
        {
            try
            {
                using var doc = System.Text.Json.JsonDocument.Parse(json);
                var root = doc.RootElement;
                string title = root.TryGetProperty("name", out var nm) && nm.ValueKind == System.Text.Json.JsonValueKind.String ? nm.GetString() ?? "" : "";
                string head = "";
                if (root.TryGetProperty("body", out var body) && body.ValueKind == System.Text.Json.JsonValueKind.String)
                {
                    string text = body.GetString() ?? "";
                    Notes = text.Length > 4000 ? text.Substring(0, 4000) : text;
                    head = text.Length > 1500 ? text.Substring(0, 1500) : text;
                }
                Hotfix = System.Text.RegularExpressions.Regex.IsMatch(title + " " + head, "hotfix|핫픽스", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
                if (!root.TryGetProperty("assets", out var assets) || assets.ValueKind != System.Text.Json.JsonValueKind.Array) return;
                string wanted = AiEdition ? "-AI-v" : "-Basic-v";
                // recap-only-v1: the 결산만 install takes the small recap zip (no Yagobi.exe); the basic zip
                // is the fallback for a release made before that zip existed (its installer keeps the marker).
                if (Plugin.RecapOnly && !AiEdition && HasAsset(assets, "-RecapOnly-v")) wanted = "-RecapOnly-v";
                foreach (var asset in assets.EnumerateArray())
                {
                    string name = asset.TryGetProperty("name", out var n) ? n.GetString() : null;
                    string url = asset.TryGetProperty("browser_download_url", out var u) ? u.GetString() : null;
                    if (name == null || url == null || name.IndexOf(wanted, StringComparison.OrdinalIgnoreCase) < 0
                        || !name.EndsWith(".zip", StringComparison.OrdinalIgnoreCase)) continue;
                    if (!url.StartsWith("https://github.com/", StringComparison.OrdinalIgnoreCase)) continue;
                    AssetUrl = url;
                    AssetSize = asset.TryGetProperty("size", out var size) && size.TryGetInt64(out var bytes) ? bytes : 0;
                    return;
                }
            }
            catch (Exception) { /* the page link still works */ }
        }

        private static bool HasAsset(System.Text.Json.JsonElement assets, string part)
        {
            foreach (var asset in assets.EnumerateArray())
                if (asset.TryGetProperty("name", out var n) && n.ValueKind == System.Text.Json.JsonValueKind.String
                    && (n.GetString() ?? "").IndexOf(part, StringComparison.OrdinalIgnoreCase) >= 0
                    && (n.GetString() ?? "").EndsWith(".zip", StringComparison.OrdinalIgnoreCase)) return true;
            return false;
        }

        /// <summary>The version to announce in the corner once, or null.</summary>
        public static string TakeToast()
        {
            if (!_toastDue || !_fresh || Available == null) return null;
            if (YagobiDoesIt(_latest) == 2) return null;   // upd-quiet-v1: stays due, so it still comes up if the automatic update gives up or is switched off
            _toastDue = false;
            _notified = _latest;
            Save();
            return _latest;
        }

        // upd-quiet-v1 (jacob 12-27 "자동업데이트하면 이런것도 필요없는거아냐?"): the Yagobi app installs a new version by itself, so the
        // corner notice that asks for a press is only for the cases where nothing happens without the person.
        // 0 = the person has to press (app closed, 자동 업데이트 off, or two failed tries for this version),
        // 1 = it installs by itself once FM27 is closed (no FM-켠-채 loader in this install, or that switch is off),
        // 2 = it switches with FM27 open, nothing to say. Files of the app: %LOCALAPPDATA%\Yagobi (AutoUpdate.cs). Looked at once a minute.
        private static DateTime _doesAt = DateTime.MinValue;
        private static int _does;
        public static int YagobiDoesIt(string version)
        {
            if (Plugin.RecapOnly) return 0;
            if ((DateTime.UtcNow - _doesAt).TotalSeconds < 60) return _does;
            _doesAt = DateTime.UtcNow;
            _does = 0;
            try
            {
                string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Yagobi");
                if (!Directory.Exists(dir) || System.Diagnostics.Process.GetProcessesByName("Yagobi").Length == 0) return 0;
                bool Off(string name) { string f = Path.Combine(dir, name); return File.Exists(f) && File.ReadAllText(f).Trim() == "0"; }
                if (Off("autoupdate.txt")) return 0;
                string last = Path.Combine(dir, "update", "last.txt"), to = null;
                int fails = 0;
                if (File.Exists(last))
                    foreach (var line in File.ReadAllLines(last))
                    {
                        if (line.StartsWith("to=", StringComparison.OrdinalIgnoreCase)) to = line.Substring(3).Trim();
                        else if (line.StartsWith("fails=", StringComparison.OrdinalIgnoreCase)) int.TryParse(line.Substring(6).Trim(), out fails);
                    }
                if (to == version && fails >= 2) return 0;
                bool loader = File.Exists(Path.Combine(Plugin.Folder ?? "", "core", "current.txt"));
                _does = loader && !Off("hotupdate.txt") ? 2 : 1;
            }
            catch (Exception) { _does = 0; }
            return _does;
        }

        private static void Save()
        {
            try
            {
                File.WriteAllText(StatePath, DateTime.UtcNow.ToString("o") + "\n" + (_latest ?? "") + "\n" + (_page ?? "") + "\n" + (_notified ?? "") + "\n");
            }
            catch (Exception) { /* only a reminder */ }
        }

        private static string Empty(string text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();
    }
}
