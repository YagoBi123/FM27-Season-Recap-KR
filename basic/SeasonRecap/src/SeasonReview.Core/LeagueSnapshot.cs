using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;

namespace SeasonReview
{
    // dlg-v1. Plain data + System.IO only. The host sets Root on the main thread in both modes.
    internal static class LeagueSnapshot
    {
        internal static string Root;
        internal static readonly string[] Keys = { "xg", "shots", "xa", "kp", "cc", "drb", "prog", "tkc", "int", "pcp", "hdc" };
        private const int PointLimit = 700, ByteTarget = 40000;
        private static readonly JsonSerializerOptions Options = new()
        {
            DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull,
            Encoder = System.Text.Encodings.Web.JavaScriptEncoder.Create(System.Text.Unicode.UnicodeRanges.All)
        };

        // Use the actual save (as PreviewBook does), before any browser alias or linked-career grouping.
        internal static string Career(string rawGameName, string rawGameStartDate)
        {
            string name = SeasonEnd.CareerName(SeasonDataBuilder.Text(rawGameName));
            return string.IsNullOrWhiteSpace(name) ? null : name + "|" + (SeasonDataBuilder.Text(rawGameStartDate) ?? "");
        }

        private static string FileFor(string career)
        {
            int split = career?.IndexOf('|') ?? -1;
            string root = Root;
            if (string.IsNullOrWhiteSpace(root) || split < 1 || split != career.LastIndexOf('|')) return null;
            string start = career.Substring(split + 1);
            string folder = ReportFiles.CareerFolder(career.Substring(0, split), start.Length == 0 ? null : start);
            // dlg-path-v1 (PC 12-16): CareerFolder is "careers/<name>_<hash>", so check the whole path stays inside Root
            // instead of asking for a single name.
            if (string.IsNullOrWhiteSpace(folder) || Path.IsPathRooted(folder) || folder.Contains("..")) return null;
            string rootFull = Path.GetFullPath(root), full = Path.GetFullPath(Path.Combine(rootFull, folder));
            if (!full.StartsWith(rootFull.TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar) + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)) return null;
            return Path.Combine(full, "league-base.json");
        }

        // dlg-want-v1 (Fable R-2, lightness rule): the league walk runs only for a save where 데이터랩 or the
        // 결산만 lab page was opened at least once. A small marker file next to league-base.json keeps that.
        private static string _wantKey; private static bool _wantVal; private static DateTime _wantAt;
        internal static void Want(string career)
        {
            try
            {
                string path = FileFor(career);
                if (path == null) return;
                string marker = Path.Combine(Path.GetDirectoryName(path), "league-want");
                if (!File.Exists(marker)) { Directory.CreateDirectory(Path.GetDirectoryName(path)); File.WriteAllText(marker, "1"); }
                lock (Options) { _wantKey = career; _wantVal = true; _wantAt = DateTime.UtcNow; }
            }
            catch (Exception) { }
        }
        internal static string WantInfo(string career)
        {
            string path = null; bool on = false;
            try { path = FileFor(career); on = path != null && File.Exists(Path.Combine(Path.GetDirectoryName(path), "league-want")); } catch (Exception) { }
            return "career=" + (career ?? "null") + " root=" + (Root ?? "null") + " file=" + (path ?? "null") + " want=" + on;
        }
        internal static bool Wanted(string career)
        {
            if (string.IsNullOrEmpty(career)) return false;
            lock (Options) { if (_wantKey == career && (_wantVal || DateTime.UtcNow - _wantAt < TimeSpan.FromSeconds(60))) return _wantVal; }
            bool on = false;
            try { string path = FileFor(career); on = path != null && File.Exists(Path.Combine(Path.GetDirectoryName(path), "league-want")); } catch (Exception) { }
            lock (Options) { _wantKey = career; _wantVal = on; _wantAt = DateTime.UtcNow; }
            return on;
        }

        internal static (string Date, string Season, int Played) Last(string career, string div)
        {
            Read(career, null, div, null, out var stamp);
            return stamp;
        }

        // The scheduling stamp survives even a day with no qualified players. Consumers get no
        // baseline for that day, a different season/division or a save rewound before this snapshot.
        internal static string Read(string career, DateTime? date, string division, string season) =>
            Read(career, date, division, season, out _);

        private static string Read(string career, DateTime? date, string div, string season,
            out (string Date, string Season, int Played) stamp)
        {
            stamp = default;
            try
            {
                string path = FileFor(career);
                if (path == null || !File.Exists(path)) return "{}";
                // Do not block a concurrent atomic replacement on Windows. This handle sees
                // exactly the revision that was present when it opened.
                using var stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read | FileShare.Delete);
                if (stream.Length > 128 * 1024) return "{}";
                using var reader = new StreamReader(stream, Encoding.UTF8);
                string json = reader.ReadToEnd();
                using var doc = JsonDocument.Parse(json);
                var root = doc.RootElement;
                if (root.GetProperty("c").GetString() != career || root.GetProperty("div").GetString() != div) return "{}";
                string day = root.GetProperty("date").GetString(), savedSeason = root.GetProperty("season").GetString();
                if (!DateTime.TryParseExact(day, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var saved)) return "{}";
                int played = root.GetProperty("played").GetInt32();
                if (played < 1 || string.IsNullOrWhiteSpace(savedSeason) || root.GetProperty("n").ValueKind != JsonValueKind.Object ||
                    root.GetProperty("q").ValueKind != JsonValueKind.Object || root.GetProperty("p").ValueKind != JsonValueKind.Array) return "{}";
                stamp = (day, savedSeason, played);
                return date.HasValue && saved <= date.Value.Date && season == savedSeason &&
                    root.GetProperty("q").EnumerateObject().Any() ? json : "{}";
            }
            catch (Exception) { return "{}"; } // no cache, locked during rotation or malformed
        }

        internal static string Group(string position)
        {
            var pos = string.Concat((position ?? "").Where(c => !char.IsWhiteSpace(c) && c != '(' && c != ')')).ToUpperInvariant();
            if (pos.StartsWith("WB", StringComparison.Ordinal) || pos.StartsWith("D/WB", StringComparison.Ordinal) ||
                pos is "LB" or "RB" or "LWB" or "RWB" or "FB" or "DL" or "DR" or "DLR" or "DRL") return "FB";
            if (pos.StartsWith("DC", StringComparison.Ordinal) || pos is "DLC" or "DRC" or "CB" or "SW" or "DSW") return "CB";
            if (pos.StartsWith("DM", StringComparison.Ordinal) || pos.StartsWith("MC", StringComparison.Ordinal) ||
                pos is "CDM" or "CM" or "M" or "MLC" or "MRC") return "CM";
            if (pos is "W" or "LW" or "RW" or "LM" or "RM" or "ML" or "MR" or "MLR" or "MRL" or "AML" or "AMR" or "AMLR" or "AMRL") return "W";
            if (pos.StartsWith("AMC", StringComparison.Ordinal) || pos is "AM" or "CAM" or "AMLC" or "AMRC") return "AM";
            if (pos.StartsWith("ST", StringComparison.Ordinal) || pos is "CF" or "FC") return "ST";
            return null; // keeper or unknown
        }

        internal static string ShortName(string name)
        {
            string text = (name ?? "").Trim();
            return text.Length <= 14 ? text : text.Substring(0, char.IsHighSurrogate(text[13]) ? 13 : 14).TrimEnd();
        }

        // Same unit epsilon and positive half-up rounding as labLeagueScore in app.js.
        private static double Round(double x) => Math.Round((x + 2.2204460492503131e-16) * 100, MidpointRounding.AwayFromZero) / 100;

        private static double? Value(LeagueBase.Player player, string key, bool fractionalPassRate)
        {
            if (player.Stats == null || !player.Stats.TryGetValue(key, out var v) || !double.IsFinite(v) || v < 0) return null;
            if (key == "pcp")
            {
                // The regular player board uses 0..100. One is 100% only on a fractional board.
                if (fractionalPassRate) v *= 100;
                else if (v > 100) v /= 100;
                return v <= 100 ? Round(v) : null;
            }
            return player.Minutes > 0 ? Round(v * 90.0 / player.Minutes) : null;
        }

        // Twenty equal probability intervals including both endpoints. Rounding before comparison
        // keeps a row's own rate tied with its copy in an exact (non-quantile) distribution.
        private static double[] Quantiles(double[] values)
        {
            var result = new double[21];
            for (int i = 0; i <= 20; i++)
            {
                double index = i * (values.Length - 1) / 20.0;
                int lo = (int)index, hi = (int)Math.Ceiling(index);
                result[i] = Round(values[lo] + (values[hi] - values[lo]) * (index - lo));
            }
            return result;
        }

        internal static int Percentile(double[] sorted, double value)
        {
            if (sorted.Length < 3) return 0;
            int lo = 0;
            while (lo < sorted.Length && sorted[lo] < value) lo++;
            if (lo == sorted.Length) return 99;
            int end = lo;
            while (end < sorted.Length && sorted[end] == value) end++;
            if (lo == 0 && end == 0) return 1;
            double index = end > lo ? (lo + end - 1) * 0.5 :
                lo - 1 + (value - sorted[lo - 1]) / (sorted[lo] - sorted[lo - 1]);
            return Math.Max(1, Math.Min(99, (int)Math.Round(index * 100 / (sorted.Length - 1), MidpointRounding.AwayFromZero)));
        }

        // Called once on the worker after a complete read. A real zero counts as a reading.
        // p = [group, minutes, shortName, ...Keys]. Only our own players have a report join ID.
        internal static string[] Save(string career, string date, string div, string season, int played, List<LeagueBase.Player> players)
        {
            string file = FileFor(career) ?? throw new IOException("Missing career folder");
            var dropped = Keys.Where(key => !players.Any(p => !p.Ours && p.Stats.TryGetValue(key, out var v)
                && double.IsFinite(v) && v >= 0 && (key != "pcp" || v <= 10000))).ToArray();
            bool fractionalPassRate = players.Any(p => p.Stats.TryGetValue("pcp", out var v) && v > 0 && v < 1)
                && !players.Any(p => p.Stats.TryGetValue("pcp", out var v) && v > 1);
            var rows = new List<(string Group, bool Ours, long? Id, object[] Point)>();
            foreach (var player in players)
            {
                if (player.Minutes < 450) continue;
                string group = Group(player.Position);
                if (group == null) continue;
                var point = new object[3 + Keys.Length];
                point[0] = group; point[1] = player.Minutes; point[2] = ShortName(player.Name);
                for (int i = 0; i < Keys.Length; i++)
                    if (!dropped.Contains(Keys[i])) point[3 + i] = Value(player, Keys[i], fractionalPassRate);
                rows.Add((group, player.Ours, player.Id, point));
            }

            var n = new Dictionary<string, int>();
            var q = new Dictionary<string, Dictionary<string, double[]>>();
            var counts = new Dictionary<string, Dictionary<string, int>>();
            var totals = new Dictionary<string, Dictionary<string, double>>();
            foreach (var group in rows.GroupBy(row => row.Group))
            {
                int size = n[group.Key] = group.Count();
                var metrics = new Dictionary<string, double[]>();
                var partialCounts = new Dictionary<string, int>();
                var groupSums = new Dictionary<string, double>();
                for (int i = 0; i < Keys.Length; i++)
                {
                    var sample = group.Where(row => row.Point[i + 3] != null).ToArray();
                    if (sample.Length < 3 || !sample.Any(row => !row.Ours))
                    {
                        foreach (var row in sample) row.Point[i + 3] = null;
                        continue;
                    }
                    var values = sample.Select(row => (double)row.Point[i + 3]).OrderBy(x => x).ToArray();
                    metrics[Keys[i]] = size > 120 ? Quantiles(values) : values;
                    groupSums[Keys[i]] = Round(values.Sum());
                    if (values.Length != size) partialCounts[Keys[i]] = values.Length;
                }
                if (metrics.Count > 0) q[group.Key] = metrics;
                if (partialCounts.Count > 0) counts[group.Key] = partialCounts;
                if (groupSums.Count > 0) totals[group.Key] = groupSums;
            }

            // Preserve all distributions and all report rows. If needed only thin the map, evenly
            // across position groups and clubs rather than taking the first teams in the table.
            var own = rows.Where(row => row.Ours).Take(PointLimit).ToArray();
            var ids = own.Select(row => row.Id).ToArray();
            var others = rows.Where(row => !row.Ours).OrderBy(row => row.Group, StringComparer.Ordinal).ToArray();
            int take = Math.Min(PointLimit - own.Length, others.Length);
            string Pack(int count)
            {
                var p = own.Select(row => row.Point).Concat(Enumerable.Range(0, count)
                    .Select(i => others[(int)((i + 0.5) * others.Length / count)].Point)).ToArray();
                // Sampled dots must not move the full league's mean lines.
                var sums = p.Length < rows.Count ? totals : null;
                return JsonSerializer.Serialize(new { c = career, date, div, season, played, n, q, counts, sums, ours = own.Length, ids, p }, Options);
            }
            string json = Pack(take);
            if (Encoding.UTF8.GetByteCount(json) > ByteTarget)
            {
                int low = 0, high = take;
                json = Pack(0);
                while (high - low > 1)
                {
                    int mid = (low + high) / 2;
                    string candidate = Pack(mid);
                    if (Encoding.UTF8.GetByteCount(candidate) <= ByteTarget) { low = mid; json = candidate; }
                    else high = mid;
                }
            }

            Directory.CreateDirectory(Path.GetDirectoryName(file));
            string tmp = file + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                File.WriteAllText(tmp, json, new UTF8Encoding(false));
                if (File.Exists(file)) File.Replace(tmp, file, null);
                else File.Move(tmp, file);
            }
            finally { if (File.Exists(tmp)) File.Delete(tmp); }
            return dropped;
        }
    }
}
