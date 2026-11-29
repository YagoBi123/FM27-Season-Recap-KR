using System;
using System.IO;
using System.Net.Http;
using System.Threading.Tasks;

namespace SeasonReview
{
    /// <summary>
    /// Looks once a day (in the background, a while after the game starts) whether a newer
    /// release of this edition is on GitHub. A new version gives one corner notice and a
    /// "new version" button in the review window that opens the download page. Nothing is
    /// downloaded or installed by the mod itself.
    /// </summary>
    internal static class UpdateNotice
    {
        private const double HoursBetweenChecks = 12;
        private static volatile string _latest, _page;
        /// <summary>From the last check: the download of this edition, its size and the release notes (Yagobi's update dialog).</summary>
        public static volatile string AssetUrl, Notes;
        public static long AssetSize;
        private static volatile bool _toastDue;
        private static string _notified;

        /// <summary>The newer version, or null when this one is current (or nothing is known).</summary>
        public static string Available => _latest != null && UpdateCheck.IsNewer(_latest, Plugin.Version) ? _latest : null;
        public static string Page => _page ?? "https://github.com/" + Repository + "/releases/latest";

        private static string Repository => string.IsNullOrWhiteSpace(Plugin.UpdateRepository?.Value)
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
                    }
                }
                if (Available != null && _notified != _latest) _toastDue = true;
                // First check 45 s after start (or when 12 hours have passed since the last one),
                // then every 12 hours while the game stays open. One small request each time.
                var wait = TimeSpan.FromHours(HoursBetweenChecks) - (DateTime.UtcNow - checkedAt);
                if (wait < TimeSpan.FromSeconds(45)) wait = TimeSpan.FromSeconds(45);
                Task.Run(async () =>
                {
                    await Task.Delay(wait);
                    while (true)
                    {
                        await CheckOnce();
                        await Task.Delay(TimeSpan.FromHours(HoursBetweenChecks));
                    }
                });
            }
            catch (Exception e) { Plugin.L.LogInfo("Update check skipped: " + e.Message); }
        }

        private static async Task CheckOnce()
        {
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
                        Save();
                        Plugin.L.LogInfo(Available != null
                            ? $"Update check: version {_latest} is available ({_page})."
                            : $"Update check: {Plugin.Version} is the newest version.");
                    }
                    catch (Exception e) { Plugin.L.LogInfo("Update check skipped: " + e.Message); }
        }

        /// <summary>Checks now (Yagobi asks before downloading when the last check is not in memory).</summary>
        public static Task CheckNow() => CheckOnce();

        private static void ReadAsset(string json)
        {
            try
            {
                using var doc = System.Text.Json.JsonDocument.Parse(json);
                var root = doc.RootElement;
                if (root.TryGetProperty("body", out var body) && body.ValueKind == System.Text.Json.JsonValueKind.String)
                {
                    string text = body.GetString() ?? "";
                    Notes = text.Length > 4000 ? text.Substring(0, 4000) : text;
                }
                if (!root.TryGetProperty("assets", out var assets) || assets.ValueKind != System.Text.Json.JsonValueKind.Array) return;
                string wanted = AiEdition ? "-AI-v" : "-Basic-v";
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

        /// <summary>The version to announce in the corner once, or null.</summary>
        public static string TakeToast()
        {
            if (!_toastDue || Available == null) return null;
            _toastDue = false;
            _notified = _latest;
            Save();
            return _latest;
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
