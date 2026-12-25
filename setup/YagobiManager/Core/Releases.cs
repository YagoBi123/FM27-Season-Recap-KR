using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;

namespace YagobiManager.Core
{
    public sealed class ReleaseAsset
    {
        public string Name;
        public string Url;
        public long Size;
    }

    public sealed class Release
    {
        public string Tag;
        public Version Version;
        public string Title;
        public string Body;
        public bool PreRelease;
        public DateTime Published;
        public string Page;
        public List<ReleaseAsset> Assets = new List<ReleaseAsset>();

        /// <summary>The new all-in-one setup program of this release, or null (older releases only have the Inno setup).</summary>
        public ReleaseAsset SetupAsset
        {
            get { return Assets.FirstOrDefault(a => Releases.SetupName.IsMatch(a.Name ?? "")); }
        }
    }

    /// <summary>Reading GitHub's /releases answer and picking the release to offer.</summary>
    public static class Releases
    {
        public const string Repository = "YagoBi123/FM27-Season-Recap-KR";
        public const string Api = "https://api.github.com/repos/" + Repository + "/releases?per_page=15";
        public const string Page = "https://github.com/" + Repository + "/releases/latest";
        public const string Issues = "https://github.com/" + Repository + "/issues/new";

        internal static readonly Regex SetupName = new Regex(@"^Yagobi-Setup-v\d+(\.\d+){1,3}\.exe$", RegexOptions.IgnoreCase);

        public static Version ParseVersion(string text)
        {
            if (string.IsNullOrWhiteSpace(text)) return null;
            var m = Regex.Match(text, @"(\d+)\.(\d+)(?:\.(\d+))?(?:\.(\d+))?");
            if (!m.Success) return null;
            int a = int.Parse(m.Groups[1].Value), b = int.Parse(m.Groups[2].Value);
            int c = m.Groups[3].Success ? int.Parse(m.Groups[3].Value) : 0;
            return new Version(a, b, c);
        }

        public static string Show(Version v)
        {
            return v == null ? "?" : v.Major + "." + v.Minor + "." + Math.Max(0, v.Build);
        }

        public static List<Release> Parse(string json)
        {
            var list = new List<Release>();
            var root = Json.Parse(json) as List<object>;
            if (root == null) return list;
            foreach (var node in root)
            {
                if (Json.Bool(node, "draft")) continue;
                var r = new Release
                {
                    Tag = Json.Str(node, "tag_name") ?? "",
                    Title = Json.Str(node, "name") ?? "",
                    Body = Json.Str(node, "body") ?? "",
                    PreRelease = Json.Bool(node, "prerelease"),
                    Page = Json.Str(node, "html_url") ?? Page,
                };
                r.Version = ParseVersion(r.Tag);
                DateTime when;
                if (DateTime.TryParse(Json.Str(node, "published_at") ?? "", System.Globalization.CultureInfo.InvariantCulture,
                        System.Globalization.DateTimeStyles.AdjustToUniversal | System.Globalization.DateTimeStyles.AssumeUniversal, out when))
                    r.Published = when;
                foreach (var a in Json.Arr(node, "assets"))
                    r.Assets.Add(new ReleaseAsset { Name = Json.Str(a, "name"), Url = Json.Str(a, "browser_download_url"), Size = (long)Json.Num(a, "size") });
                if (r.Version != null) list.Add(r);
            }
            return list;
        }

        /// <summary>
        /// The release to offer: the newest one marked latest by the project (not a pre-release), or with
        /// <paramref name="previews"/> the newest of all. <paramref name="latestTag"/> is GitHub's "latest" (may be null).
        /// </summary>
        public static Release Pick(List<Release> all, bool previews, string latestTag)
        {
            if (all == null || all.Count == 0) return null;
            if (previews) return all.OrderByDescending(r => r.Version).First();
            if (!string.IsNullOrEmpty(latestTag))
            {
                var tagged = all.FirstOrDefault(r => string.Equals(r.Tag, latestTag, StringComparison.OrdinalIgnoreCase));
                if (tagged != null) return tagged;
            }
            return all.Where(r => !r.PreRelease).OrderByDescending(r => r.Version).FirstOrDefault();
        }

        /// <summary>mgr-fresh-v1: installing what this program carries would take the PC to an older version than it has.</summary>
        public static bool WouldGoDown(Version carried, Version installed)
        {
            return carried != null && installed != null && ParseVersion(Show(carried)) < ParseVersion(Show(installed));
        }

        /// <summary>mgr-fresh-v1: the offered release when it has a setup program and is not older than what is installed, else null.</summary>
        public static Release NotOlder(Release offered, Version installed)
        {
            return offered != null && offered.SetupAsset != null && offered.Version != null && !WouldGoDown(offered.Version, installed) ? offered : null;
        }

        /// <summary>The first lines of the release notes as short bullet points (headings and images left out).</summary>
        public static List<string> Highlights(string body, int max)
        {
            var result = new List<string>();
            int more = 0;
            foreach (var raw in (body ?? "").Replace("\r", "").Split('\n'))
            {
                string line = raw.Trim();
                if (!(line.StartsWith("- ") || line.StartsWith("* ") || line.StartsWith("• "))) continue;
                line = line.Substring(2).Trim();
                line = Regex.Replace(line, @"!\[[^\]]*\]\([^)]*\)", "");
                line = Regex.Replace(line, @"\[([^\]]+)\]\([^)]*\)", "$1");
                line = line.Replace("**", "").Replace("`", "").Trim();
                if (line.Length == 0) continue;
                if (result.Count < max) result.Add(line.Length > 70 ? line.Substring(0, 68) + "…" : line);
                else more++;
            }
            if (more > 0) result.Add(more <= 30 ? "그 밖에 " + more + "가지" : "그 밖에도 많이 바뀌었어요");
            return result;
        }
    }
}
