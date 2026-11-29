using System;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    /// <summary>
    /// Finds the newest release of this edition on GitHub from the release's file names
    /// (FM27-SeasonRecap-KR-Basic-v2.13.0.zip / FM27-SeasonRecap-KR-AI-v3.7.0.zip), so the
    /// basic and AI editions each compare with their own version number.
    /// </summary>
    internal static class UpdateCheck
    {
        private static readonly Regex AssetName = new(@"""name""\s*:\s*""[^""]*-(AI|Basic)-v(\d+(?:\.\d+){1,3})\.zip""", RegexOptions.IgnoreCase);
        private static readonly Regex PageUrl = new(@"""html_url""\s*:\s*""(https://github\.com/[^""]+/releases/tag/[^""]+)""");

        /// <summary>The newest version of the edition in a GitHub "latest release" answer, or null.</summary>
        public static string LatestVersion(string json, bool aiEdition)
        {
            if (string.IsNullOrEmpty(json)) return null;
            string wanted = aiEdition ? "AI" : "Basic";
            Version best = null;
            foreach (Match match in AssetName.Matches(json))
            {
                if (!string.Equals(match.Groups[1].Value, wanted, StringComparison.OrdinalIgnoreCase)) continue;
                if (Version.TryParse(match.Groups[2].Value, out var version) && (best == null || version > best)) best = version;
            }
            return best?.ToString();
        }

        /// <summary>The release page in the answer (falls back to the "latest" page of the repository).</summary>
        public static string ReleasePage(string json, string repository)
        {
            var match = string.IsNullOrEmpty(json) ? null : PageUrl.Match(json);
            return match != null && match.Success ? match.Groups[1].Value : "https://github.com/" + repository + "/releases/latest";
        }

        public static bool IsNewer(string latest, string current) =>
            Version.TryParse(latest, out var a) && Version.TryParse(Strip(current), out var b) && a > b;

        private static string Strip(string version)
        {
            if (string.IsNullOrEmpty(version)) return version;
            int cut = version.IndexOfAny(new[] { '-', '+', ' ' });
            return cut > 0 ? version.Substring(0, cut) : version;
        }
    }
}
