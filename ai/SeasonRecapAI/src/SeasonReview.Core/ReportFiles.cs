using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;

namespace SeasonReview
{
    /// <summary>File names and writing for finished reports.</summary>
    internal static class ReportFiles
    {
        public static string BaseName(SeasonData data)
        {
            if (data.ReadyForFinalReview) return BaseName(data.Club, data.Season, null);
            var name = BaseName(data.Club, data.Season, data.Date);
            return data.Date.HasValue ? name : name + "_interim";
        }

        /// <summary>
        /// "&lt;Club&gt;_&lt;Season&gt;" for a season-end report, e.g. "Beşiktaş_2026-27";
        /// interim reports get the in-game date appended so they never replace the final one.
        /// </summary>
        public static string BaseName(string club, string season, DateTime? interimDate)
        {
            var name = Clean(club ?? "Club") + "_" + Clean(season ?? "Season");
            if (interimDate != null) name += "_" + interimDate.Value.ToString("yyyy-MM-dd");
            return name;
        }

        private static string Clean(string text)
        {
            var invalid = Path.GetInvalidFileNameChars();
            var s = new StringBuilder(text.Length);
            foreach (char c in text.Trim())
            {
                if (c == '/' || c == '\\' || c == ':') s.Append('-');
                else if (char.IsWhiteSpace(c)) s.Append('_');
                else if (Array.IndexOf(invalid, c) >= 0 || c == '*' || c == '?' || c == '"' || c == '<' || c == '>' || c == '|') continue;
                else s.Append(c);
            }
            var result = s.ToString().Trim('.', '_', '-');
            return result.Length == 0 ? "_" : result;
        }

        /// <summary>
        /// The career's own folder below the reports folder, e.g. "careers/Manager_-_Club_1a2b3c4d":
        /// a readable name plus a short hash of the career's save name and start date, so two saves
        /// with the same club never overwrite each other's season reports. Null when the career is unknown.
        /// </summary>
        public static string CareerFolder(string career, string careerStart)
        {
            if (string.IsNullOrWhiteSpace(career) || string.IsNullOrWhiteSpace(careerStart)) return null;
            var hash = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(Encoding.UTF8.GetBytes(career + "\n" + careerStart)))
                .Substring(0, 8).ToLowerInvariant();
            var name = Clean(career);
            if (name.Length > 40) name = name.Substring(0, 40).TrimEnd('.', '_', '-');
            return Path.Combine("careers", name + "_" + hash);
        }

        private static readonly System.Text.RegularExpressions.Regex SeasonReportName =
            new(@"^(?<club>.+)_(?<season>\d{4}(?:-\d{2,4})?)\.html$", System.Text.RegularExpressions.RegexOptions.IgnoreCase);

        /// <summary>
        /// Season-end reports ("Club_2025-26.html") of this career's folder, then older ones left in
        /// the reports folder itself (written before reports had a folder per career), newest first,
        /// without <paramref name="currentBase"/>. The label is the season, with the club when it is another club.
        /// </summary>
        public static List<(string Label, string Path)> SeasonReports(string root, string careerFolder, string club, string currentBase, int max)
        {
            var found = new List<(string Season, string Club, string Path)>();
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            if (string.IsNullOrEmpty(root)) return new List<(string, string)>();
            string ownClub = BaseName(club, "2000", null);
            ownClub = ownClub.Substring(0, ownClub.Length - "_2000".Length);
            // past-own-v1 (jacob 12-09, a 2026/27 Bradford save listed '2027-28 · 레이턴 오리엔트'): only seasons before this one, and
            // from the loose reports folder only this club's files (another career's leftovers lived there); the career's own folder keeps every club.
            var nowMatch = SeasonReportName.Match((currentBase ?? "") + ".html");
            string nowYear = nowMatch.Success ? nowMatch.Groups["season"].Value.Substring(0, 4) : null;
            string ownFolder = careerFolder == null ? null : Path.Combine(root, careerFolder);
            foreach (var folder in new[] { ownFolder, root })
            {
                if (folder == null || !Directory.Exists(folder)) continue;
                bool loose = ownFolder == null || !string.Equals(folder, ownFolder, StringComparison.OrdinalIgnoreCase);
                foreach (var path in Directory.GetFiles(folder, "*.html"))
                {
                    string name = Path.GetFileName(path);
                    var match = SeasonReportName.Match(name);
                    if (!match.Success || !seen.Add(name)) continue;
                    if (string.Equals(Path.GetFileNameWithoutExtension(name), currentBase, StringComparison.OrdinalIgnoreCase)) continue;
                    if (nowYear != null && string.CompareOrdinal(match.Groups["season"].Value.Substring(0, 4), nowYear) >= 0) continue;
                    if (loose && !string.Equals(match.Groups["club"].Value, ownClub, StringComparison.OrdinalIgnoreCase)) continue;
                    found.Add((match.Groups["season"].Value, match.Groups["club"].Value, path));
                }
            }
            return found.OrderByDescending(r => r.Season, StringComparer.Ordinal).ThenBy(r => r.Club, StringComparer.Ordinal).Take(max)
                .Select(r => (string.Equals(r.Club, ownClub, StringComparison.OrdinalIgnoreCase) ? r.Season : r.Season + " · " + r.Club.Replace('_', ' '), r.Path))
                .ToList();
        }

        /// <summary>Fills the browser page's season menu: other seasons' reports, linked relative to <paramref name="pageFolder"/>.</summary>
        public static void AddSeasonMenu(ReportDocument document, string root, string pageFolder, string title)
        {
            try
            {
                document.OtherSeasons.Clear();
                document.OtherSeasonsTitle = title;
                string current = BaseName(document.Club, document.Season, null);
                foreach (var (label, path) in SeasonReports(root, document.CareerFolder, document.Club, current, 30))
                {
                    var relative = Path.GetRelativePath(pageFolder, path).Replace('\\', '/');
                    var href = string.Join("/", relative.Split('/').Select(part => part == ".." ? part : Uri.EscapeDataString(part)));
                    document.OtherSeasons.Add((label, href));
                }
            }
            catch (Exception) { document.OtherSeasons.Clear(); }
        }

        /// <summary>Writes "&lt;name&gt;.html" and "&lt;name&gt;.md"; returns the HTML path.</summary>
        public static string Write(string folder, string baseName, string html, string markdown)
        {
            DiskWrites.Demand("report files");
            Directory.CreateDirectory(folder);
            var utf8 = new UTF8Encoding(false);
            var htmlPath = Path.Combine(folder, baseName + ".html");
            WriteAtomically(htmlPath, html, utf8);
            WriteAtomically(Path.Combine(folder, baseName + ".md"), markdown, utf8);
            return htmlPath;
        }

        // Write to a temporary file first so a crash never leaves a half-written report.
        private static void WriteAtomically(string path, string content, Encoding encoding)
        {
            var temp = path + ".tmp";
            File.WriteAllText(temp, content, encoding);
            if (File.Exists(path)) File.Delete(path);
            File.Move(temp, path);
        }
    }
}
