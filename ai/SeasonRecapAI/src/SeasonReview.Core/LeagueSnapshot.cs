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
        private const int PointLimit = 700, ByteTarget = 64 * 1024;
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
                // Minutes and goal totals can be ready before the first 450-minute cohort.
                bool hasData = root.GetProperty("q").EnumerateObject().Any() ||
                    (root.TryGetProperty("y21", out var young) && young.ValueKind == JsonValueKind.Object && young.EnumerateObject().Any()) ||
                    (root.TryGetProperty("cross", out var cross) && cross.ValueKind == JsonValueKind.Object && cross.EnumerateObject().Any()) ||
                    (root.TryGetProperty("cards", out var cards) && cards.ValueKind == JsonValueKind.Object && cards.EnumerateObject().Any()) ||
                    (root.TryGetProperty("teams", out var teams) && teams.ValueKind == JsonValueKind.Array && teams.GetArrayLength() > 0);
                return date.HasValue && saved <= date.Value.Date && season == savedSeason && hasData ? json : "{}";
            }
            catch (Exception) { return "{}"; } // no cache, locked during rotation or malformed
        }

        internal static string Group(string position)
        {
            var pos = string.Concat((position ?? "").Where(c => !char.IsWhiteSpace(c) && c != '(' && c != ')')).ToUpperInvariant();
            if (pos.StartsWith("GK", StringComparison.Ordinal) || pos is "G" or "GOALKEEPER") return "GK";
            if (pos.StartsWith("WB", StringComparison.Ordinal) || pos.StartsWith("D/WB", StringComparison.Ordinal) ||
                pos is "LB" or "RB" or "LWB" or "RWB" or "FB" or "DL" or "DR" or "DLR" or "DRL") return "FB";
            if (pos.StartsWith("DC", StringComparison.Ordinal) || pos is "DLC" or "DRC" or "CB" or "SW" or "DSW") return "CB";
            if (pos.StartsWith("DM", StringComparison.Ordinal) || pos.StartsWith("MC", StringComparison.Ordinal) ||
                pos is "CDM" or "CM" or "M" or "MLC" or "MRC") return "CM";
            if (pos is "W" or "LW" or "RW" or "LM" or "RM" or "ML" or "MR" or "MLR" or "MRL" or "AML" or "AMR" or "AMLR" or "AMRL") return "W";
            if (pos.StartsWith("AMC", StringComparison.Ordinal) || pos is "AM" or "CAM" or "AMLC" or "AMRC") return "AM";
            if (pos.StartsWith("ST", StringComparison.Ordinal) || pos is "CF" or "FC") return "ST";
            return null; // unknown
        }

        internal static string ShortName(string name) => Clip(name, 14);

        private static string Clip(string name, int limit)
        {
            string text = (name ?? "").Trim();
            return text.Length <= limit ? text : text.Substring(0, char.IsHighSurrogate(text[limit - 1]) ? limit - 1 : limit).TrimEnd();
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

        // dlg-cards-v1. The map's sample is lossy. Rank complete rosters before sampling
        // and keep the full-list index of our first entry, even when it misses the cut.
        private static Dictionary<string, object> PlayerCards(List<LeagueBase.Player> players,
            HashSet<string> dropped, DateTime today, int clubLimit = int.MaxValue)
        {
            var boards = new Dictionary<string, List<(LeagueBase.Player Player, double Score, double Tie)>>();
            foreach (var player in players)
            {
                double? Stat(string key) => !dropped.Contains(key) && player.Stats.TryGetValue(key, out double v) ? v : null;
                void Add(string key, double? score, double? tie = null)
                {
                    if (score is not double v || !double.IsFinite(v) || v < 0 || v > int.MaxValue) return;
                    if (v == 0 && key is not ("expiry" or "x-air" or "x-acc" or "ev-cs")) return;
                    if (!boards.TryGetValue(key, out var list)) boards[key] = list = new();
                    list.Add((player, v, tie ?? 0));
                }

                if (Group(player.Position) == "GK")
                {
                    // dlg-cs-v1 (PC 12-16: ClubStartsThisSeason empty at other clubs): keepers play whole games, so full 90s stand in.
                    var starts = Stat("starts") is double st && st > 0 ? st : (double?)Math.Floor(player.Minutes / 90.0);
                    var cs = Stat("cs");
                    if (starts >= 5 && cs <= starts) Add("ev-cs", cs * 100 / starts, starts);
                    continue;
                }

                int mins = player.Minutes;
                var goals = Stat("goals");
                var assists = Stat("assists");
                var age = Stat("age");
                var rating = Stat("rating");
                Add("ga", goals + assists, goals);
                if (Stat("apps") >= 5 && rating is > 0 and <= 10)
                {
                    Add("rate", rating);
                    if (age >= 30) Add("vet", rating);
                }
                Add("mins", mins);
                if (age is > 0 and <= 22) Add("young", mins);
                if (goals >= 3 && mins > 0) Add("gpm", mins / goals);
                if (mins >= 900 && !dropped.Contains("FullContract.EndDate") &&
                    player.ContractEnd is DateTime end && end >= today)
                    Add("expiry", (end - today).Days);

                Add("x-cards", Stat("yc") + 2 * Stat("rc"));
                if (mins < 270) continue;
                var headers = Stat("hda");
                var shots = Stat("shots");
                if (headers >= 5 && Stat("hdc") is double won)
                    Add("x-air", Math.Min(100, won * 100 / headers.Value), headers);
                if (shots >= 8 && Stat("sot") <= shots) Add("x-acc", Stat("sot") * 100 / shots, shots);
                var gap = Stat("xa") - assists;
                if (gap >= 0.5) Add("x-xa", gap);
                Add("x-fld", Stat("fld"));

                if (mins < 450) continue;
                double? Per90(double? v) => v * 90 / mins;
                Add("cc", Per90(Stat("cc")));
                Add("xg", Per90(Stat("xg")));
                Add("drb", Per90(Stat("drb")));
                Add("tkc", Per90(Stat("tkc")));
                var distance = Per90(Stat("dist"));
                if (distance > 3) Add("x-dist", distance);
                Add("x-spr", Stat("spr90")); // already per 90
                Add("x-prog", Per90(Stat("prog")));
                Add("x-pwon", Per90(Stat("pwon")));
                Add("x-wall", Per90(Stat("blk") + Stat("clr")));
            }

            var cards = new Dictionary<string, object>();
            foreach (var board in boards)
            {
                bool ascending = board.Key is "gpm" or "expiry";
                var ranked = board.Value.OrderBy(r => ascending ? r.Score : -r.Score)
                    .ThenByDescending(r => r.Tie).ThenBy(r => r.Player.Name, StringComparer.Ordinal)
                    .ThenBy(r => r.Player.Club, StringComparer.Ordinal).ThenBy(r => r.Player.Id);
                var top = new List<object[]>(10);
                object[] best = null;
                int rank = 0;
                foreach (var row in ranked)
                {
                    rank++;
                    var player = row.Player;
                    if (rank > 10 && best != null) break;
                    if (rank > 10 && !player.Ours) continue;
                    string name = Clip(player.Name, 18);
                    object value = board.Key == "expiry"
                        ? (object)player.ContractEnd.Value.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)
                        : Round(row.Score);
                    if (rank <= 10) top.Add(new object[] { name, Clip(player.Club, clubLimit), player.ClubId, value, player.Ours ? 1 : 0 });
                    if (best == null && player.Ours) best = new object[] { name, rank, value };
                }
                cards[board.Key] = new { top, best };
            }
            return cards;
        }


        // lrank-v1: whole-league goal / assist position for EVERY one of our players (not only the best), keyed by FM id.
        // [rank, value, tied 0/1]; competition ranking (equal values share the place). Zero values are not ranked.
        private static object OurRanks(List<LeagueBase.Player> players, HashSet<string> dropped)
        {
            object Board(string key)
            {
                if (dropped.Contains(key)) return null;
                var vals = new List<double>(players.Count);
                foreach (var pl in players) if (pl.Stats.TryGetValue(key, out double v) && double.IsFinite(v) && v > 0 && v < 1000) vals.Add(v);
                if (vals.Count == 0) return null;
                vals.Sort(); vals.Reverse();
                var mine = new Dictionary<string, int[]>();
                foreach (var pl in players)
                {
                    if (!pl.Ours || pl.Id is not long id || !pl.Stats.TryGetValue(key, out double v) || !double.IsFinite(v) || v <= 0 || v >= 1000) continue;
                    int better = 0, same = 0;
                    foreach (var x in vals) { if (x > v) better++; else if (x == v) same++; else break; }
                    mine[id.ToString(CultureInfo.InvariantCulture)] = new[] { better + 1, (int)Math.Round(v), same > 1 ? 1 : 0 };
                }
                return mine.Count == 0 ? null : new { n = vals.Count, m = mine };
            }
            var g = Board("goals"); var a = Board("assists");
            return g == null && a == null ? null : new { g, a };
        }

        // 7.1 Lab 23/24. Compute before pruning the scatter plot. Each field position
        // contributes at most two numbers per comparison, never a new per-player row.
        private static (Dictionary<string, long[]> Young, Dictionary<string, double[]> Cross)
            PositionBaselines(List<LeagueBase.Player> players)
        {
            var young = new Dictionary<string, long[]>();
            var cross = new Dictionary<string, double[]>();
            foreach (var group in players.Where(p => p.Minutes > 0).GroupBy(p => Group(p.Position)))
            {
                if (group.Key == null || group.Key == "GK") continue;
                int known = 0;
                long total = 0, youth = 0;
                bool otherAge = false, otherCross = false;
                var rates = new List<double>();
                foreach (var p in group)
                {
                    if (p.Stats.TryGetValue("age", out double age) && age > 0 && age < 100 && age == Math.Truncate(age))
                    {
                        known++;
                        otherAge |= !p.Ours;
                        total += p.Minutes;
                        if (age <= 21) youth += p.Minutes;
                    }

                    if (p.Minutes < 450 || !p.Stats.TryGetValue("cra", out double attempts) ||
                        !p.Stats.TryGetValue("crc", out double complete) ||
                        !double.IsFinite(attempts) || !double.IsFinite(complete) ||
                        attempts < 20 || attempts > int.MaxValue || complete < 0 || complete > attempts ||
                        attempts != Math.Truncate(attempts) || complete != Math.Truncate(complete)) continue;
                    otherCross |= !p.Ours;
                    rates.Add(100.0 * complete / attempts);
                }
                if (known >= 3 && otherAge) young[group.Key] = new[] { youth, total };
                if (rates.Count < 3 || !otherCross) continue;
                rates.Sort();
                double median = (rates[(rates.Count - 1) / 2] + rates[rates.Count / 2]) / 2;
                cross[group.Key] = new double[] { rates.Count, Round(median) };
            }
            return (young.Count > 0 ? young : null, cross.Count > 0 ? cross : null);
        }

        // Called once on the worker after a complete read. A real zero counts as a reading.
        // p = [group, minutes, shortName, ...Keys]. Only our own players have a report join ID.
        internal static (string[] Dropped, int Bytes) Save(string career, string date, string div,
            string season, int played, List<LeagueBase.Player> players)
        {
            string file = FileFor(career) ?? throw new IOException("Missing career folder");
            var keys = LeagueBase.Player.Numbers.Select(field => field.Key);
            var dropped = new HashSet<string>(keys.Where(key => !players.Any(p => !p.Ours &&
                p.Stats.TryGetValue(key, out var v) && double.IsFinite(v) && v >= 0 &&
                (key != "pcp" || v <= 10000) && (key != "rating" || v is > 0 and <= 10))));
            if (!players.Any(p => !p.Ours && p.ContractEnd.HasValue)) dropped.Add("FullContract.EndDate");
            if (!players.Any(p => !p.Ours && p.ClubId.HasValue)) dropped.Add("Club.UniqueId");
            var today = DateTime.ParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture);
            var cards = PlayerCards(players, dropped, today);
            var (y21, cross) = PositionBaselines(players);
            var rk = OurRanks(players, dropped);   // lrank-v1 (jacob live 12-16: scorer card had no league rank for a 4-goal player off FM's top-30 board)
            var teams = LivePublished.LabTeamRuns(career, date, div, season, played);
            if (teams?.Length == 0) teams = null;
            bool? q21 = null;
            bool fractionalPassRate = players.Any(p => p.Stats.TryGetValue("pcp", out var v) && v > 0 && v < 1)
                && !players.Any(p => p.Stats.TryGetValue("pcp", out var v) && v > 1);
            var rows = new List<(string Group, bool Ours, long? Id, object[] Point)>();
            foreach (var player in players)
            {
                if (player.Minutes < 450) continue;
                string group = Group(player.Position);
                if (group == null || group == "GK") continue;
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
                return JsonSerializer.Serialize(new { c = career, date, div, season, played, n, q, q21, counts, sums,
                    ours = own.Length, ids, p, cards, teams, rk, y21, cross }, Options);
            }

            string json = Pack(take);
            if (Encoding.UTF8.GetByteCount(json) > ByteTarget)
            {
                json = Pack(0);
                // If even the distributions + own dots + leaders do not fit, reuse the
                // 21-point curves for smaller groups too. Never truncate a ranking or
                // move its cut-off with the scatter plot's sample size.
                if (Encoding.UTF8.GetByteCount(json) > ByteTarget)
                {
                    foreach (var group in q.Values)
                        foreach (var key in group.Keys.ToArray())
                            if (group[key].Length > 21) group[key] = Quantiles(group[key]);
                    q21 = true;
                    json = Pack(0);
                }
                if (Encoding.UTF8.GetByteCount(json) > ByteTarget)
                {
                    // Very long multibyte club labels repeat up to 220 times.
                    cards = PlayerCards(players, dropped, today, clubLimit: 16);
                    json = Pack(0);
                }
                // An optional comparison must never prevent an otherwise valid save.
                if (Encoding.UTF8.GetByteCount(json) > ByteTarget && (y21 != null || cross != null))
                {
                    y21 = null;
                    cross = null;
                    json = Pack(0);
                }
                int low = 0, high = take + 1;
                while (high - low > 1)
                {
                    int mid = (low + high) / 2;
                    string candidate = Pack(mid);
                    if (Encoding.UTF8.GetByteCount(candidate) <= ByteTarget) { low = mid; json = candidate; }
                    else high = mid;
                }
            }

            int bytes = Encoding.UTF8.GetByteCount(json);
            if (bytes > ByteTarget) throw new IOException($"league-base.json would exceed {ByteTarget} bytes ({bytes}); keeping previous file.");

            Directory.CreateDirectory(Path.GetDirectoryName(file));
            string tmp = file + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                File.WriteAllText(tmp, json, new UTF8Encoding(false));
                if (File.Exists(file)) File.Replace(tmp, file, null);
                else File.Move(tmp, file);
            }
            finally { if (File.Exists(tmp)) File.Delete(tmp); }
            return (dropped.ToArray(), bytes);
        }
    }
}
