using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>Actual slots from existing match masks and VizFm. No live reads or dependence on today's tactic.</summary>
    internal static class ActualPositions
    {
        internal sealed record Scope(string Directory, string Career, string CareerStart, string Club, string Season, string Day);
        internal sealed record Point(double X, double Y);
        internal sealed record Player(string Name, int No, int Mask, Point All, Point Att, Point Def)
        {
            public Point At(string phase) => phase switch { "att" => Att, "def" => Def, "all" => All, _ => null };
        }
        internal sealed record Game(string Date, string Home, string Away, string Season, string Form, string Run,
            string Score, double Len, double Wid, Player[] Players);
        internal sealed record Form(string id, string label, int n);
        internal sealed record Row(string name, int no, string pos, string role, double x, double y, double bx, double by,
            double forward, double right, double dist, bool hot, string line, int n);
        internal sealed record Board(string form, Form[] forms, int n, string phase, Row[] rows);

        private const int Limit = 38;
        private static readonly object Gate = new();
        private static readonly CultureInfo Inv = CultureInfo.InvariantCulture;

        // Same bits, sides and plan as app.js mcBitSlot / xiLayout / vizPlan. Keep the sides of central pairs.
        private readonly record struct Slot(string Pos, string Role, int Band, int Side)
        {
            public int Bit => Pos == "SW" ? 1 : 1 << (Band * 5 + Side + 2);
            public double X => .5 + Side * .19;
            public double Y => Pos == "SW" ? .125 : Band switch
            {
                0 => .05, 1 => .20, 2 => .34, 3 => .47, 4 => .62, _ => .78
            };
        }

        private static Slot Decode(int mask)
        {
            int pair = (mask >> 20) & 3;
            if (mask <= 0 || pair == 3) return default;
            int side = pair == 1 ? -1 : pair == 2 ? 1 : 0;
            return (mask & 0x7fff) switch
            {
                1 => new("GK", "골키퍼", 0, 0), 2 => new("SW", "스위퍼", 1, 0),
                4 => new("RB", "오른쪽 풀백", 1, 2), 8 => new("LB", "왼쪽 풀백", 1, -2),
                16 => new("CB", "중앙 수비수", 1, side),
                32 => new("RWB", "오른쪽 윙백", 2, 2), 64 => new("LWB", "왼쪽 윙백", 2, -2),
                128 => new("CDM", "수비형 미드필더", 2, side),
                256 => new("RM", "오른쪽 미드필더", 3, 2), 512 => new("LM", "왼쪽 미드필더", 3, -2),
                1024 => new("CM", "중앙 미드필더", 3, side),
                2048 => new("RW", "오른쪽 윙어", 4, 2), 4096 => new("LW", "왼쪽 윙어", 4, -2),
                8192 => new("CAM", "공격형 미드필더", 4, side),
                16384 => new("ST", "공격수", 5, side), _ => default
            };
        }

        // shapeOfPos names the formation. The numeric suffix distinguishes different actual slot sets
        // with the same familiar name, e.g. two DMs vs two CMs in a 4-2-3-1.
        private static string Formation(Player[] xi)
        {
            if (xi?.Length != 11) return null;
            int bits = 0, gk = 0, cb = 0, d = 0, wb = 0, dm = 0, m = 0, wm = 0, am = 0, w = 0, f = 0;
            var names = new HashSet<string>(StringComparer.Ordinal);
            foreach (var p in xi)
            {
                if (p == null || string.IsNullOrWhiteSpace(p.Name) || !names.Add(p.Name)) return null;
                var s = Decode(p.Mask);
                if (s.Pos == null || (bits & s.Bit) != 0) return null; // no inferred side for an ambiguous pair
                bits |= s.Bit;
                switch (s.Pos)
                {
                    case "GK": gk++; break;
                    case "CB": case "SW": cb++; break;
                    case "RB": case "LB": d++; break;
                    case "RWB": case "LWB": wb++; break;
                    case "CDM": dm++; break;
                    case "LM": case "RM": wm++; m++; break;
                    case "CM": m++; break;
                    case "CAM": am++; break;
                    case "LW": case "RW": w++; break;
                    case "ST": f++; break;
                }
            }
            d += cb;
            // Two wingers in the midfield line already cover the flanks of a 5-4-1.
            // Otherwise count wing-backs beside a central three as midfield, e.g. 3-5-2.
            if (cb >= 3 && !(wb == 2 && wm == 2)) { m += wb + dm; dm = 0; } else d += wb;
            if (am == 0) f += w; else am += w;
            if (dm == 1 && m == 2 && wm == 0 && !(am == 1 && w == 0)) { m++; dm = 0; }
            if (dm == 1 && m == 1 && wm == 0 && am > 0) { dm++; m = 0; }
            if (gk != 1 || d < 3 || d > 5 || m > 5 || f > 4) return null;
            var parts = new[] { d, dm, m, am, f }.Where(v => v > 0).ToArray();
            return parts.Length < 3 ? null : string.Join("-", parts) + "-" + bits.ToString(Inv);
        }

        private static bool Date(string day, out DateTime value) =>
            DateTime.TryParseExact(day, "yyyy-MM-dd", Inv, DateTimeStyles.None, out value);
        private static bool Current(Scope scope, string date)
        {
            if (scope == null || string.IsNullOrWhiteSpace(scope.Season) || !Date(scope.Day, out var today)
                || !Date(date, out var day) || day > today) return false;
            return SeasonDataBuilder.SeasonStart(scope.Season) is not DateTime start || day >= start;
        }
        private static bool OnPitch(Point p, double len, double wid) =>
            p != null && Math.Abs(p.X) <= wid / 2 && Math.Abs(p.Y) <= len / 2;
        private static bool Pitch(double len, double wid) => len is >= 90 and <= 120 && wid is >= 45 and <= 90;

        // LiveMatch can have resolved the full squad name when VizFm still has "Dael F...".
        private static bool Matches(Player p, string name, int shirt)
        {
            if (p.No > 0 && shirt > 0 && p.No != shirt) return false;
            if (p.Name == name) return true;
            if (shirt <= 0 || p.No != shirt) return false;
            static bool Prefix(string shortName, string full)
            {
                if (!shortName.EndsWith("...", StringComparison.Ordinal) && !shortName.EndsWith("…", StringComparison.Ordinal)) return false;
                var stem = shortName.TrimEnd('.', '…').TrimEnd();
                return stem.Length >= 3 && full.StartsWith(stem, StringComparison.Ordinal);
            }
            return Prefix(name, p.Name) || Prefix(p.Name, name);
        }

        // Capture either the verified LastFixture map, or the transient "|ft" map for a preview.
        // A shirt alone, substitutions, and another game's current XI never fill gaps in the starting XI.
        internal static Game Capture(Scope scope, LiveMatch.Detail match, string vizJson)
        {
            if (match == null || string.IsNullOrEmpty(vizJson) || !Current(scope, match.date) ||
                string.IsNullOrWhiteSpace(scope.Club) || string.IsNullOrWhiteSpace(match.home) ||
                string.IsNullOrWhiteSpace(match.away) || match.home == match.away ||
                (match.mineHome ? match.home : match.away) != scope.Club) return null;
            var men = match.mineHome ? match.hMen : match.aMen;
            if (men == null || men.Count < 11) return null;
            try
            {
                using var doc = JsonDocument.Parse(vizJson);
                var root = doc.RootElement;
                string Text(string key) => root.TryGetProperty(key, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;
                bool ft = root.TryGetProperty("ft", out var flag) && flag.ValueKind == JsonValueKind.True;
                string run = Text("gcRun");
                if (Text("home") != match.home || Text("away") != match.away ||
                    root.GetProperty("weHome").GetBoolean() != match.mineHome ||
                    run != null && match.gcRun != null && run != match.gcRun) return null;
                if (ft)
                {
                    if (Text("key") != match.home + "|" + match.away + "|" + match.date + "|ft") return null;
                }
                else if (!match.done || Text("date") != match.date ||
                    ScoreConflict(match.hs, "hs") || ScoreConflict(match.@as, "as")) return null;
                bool ScoreConflict(string score, string key) => int.TryParse(score, out int n)
                    && root.TryGetProperty(key, out var v) && v.TryGetInt32(out int value) && n != value;

                var raw = root.GetProperty("raw");
                double len = raw.GetProperty("len").GetDouble(), wid = raw.GetProperty("wid").GetDouble();
                if (!Pitch(len, wid)) return null;
                var us = raw.GetProperty("us");
                var xi = new Player[11];
                for (int i = 0; i < xi.Length; i++)
                {
                    var man = men[i];
                    if (man?.x == null || man.on.HasValue || !man.x.TryGetValue("Position", out double value)
                        || value <= 0 || value > int.MaxValue || value != Math.Truncate(value)) return null;
                    int mask = (int)value & 0x307fff;
                    xi[i] = new Player(SeasonDataBuilder.Text(man.name), man.no ?? 0, mask, null, null, null);
                }
                var form = Formation(xi);
                if (form == null) return null;
                Point[] Phase(string key)
                {
                    if (!us.TryGetProperty(key, out var rows) || rows.ValueKind != JsonValueKind.Array) return null;
                    var points = new Point[11];
                    foreach (var row in rows.EnumerateArray())
                    {
                        if (row.ValueKind != JsonValueKind.Array || row.GetArrayLength() < 4 ||
                            row[1].ValueKind != JsonValueKind.String) continue;
                        var name = SeasonDataBuilder.Text(row[1].GetString());
                        if (name == null) continue;
                        int shirt = row[0].ValueKind == JsonValueKind.Number && row[0].TryGetInt32(out int n) ? n : 0;
                        int index = Array.FindIndex(xi, p => Matches(p, name, shirt));
                        if (index < 0) continue;
                        if (points[index] != null || row[2].ValueKind != JsonValueKind.Number ||
                            row[3].ValueKind != JsonValueKind.Number) return null;
                        points[index] = new Point(row[2].GetDouble(), row[3].GetDouble());
                    }
                    return points.All(p => OnPitch(p, len, wid)) && points.Distinct().Count() > 1 ? points : null;
                }
                var all = Phase("all"); var att = Phase("att"); var def = Phase("def");
                if (all == null && att == null && def == null) return null;
                for (int i = 0; i < xi.Length; i++) xi[i] = xi[i] with { All = all?[i], Att = att?[i], Def = def?[i] };
                return new Game(match.date, match.home, match.away, scope.Season, form, run ?? match.gcRun,
                    match.hs + "-" + match.@as, len, wid, xi);
            }
            catch (Exception ex) when (ex is JsonException or KeyNotFoundException or InvalidOperationException or FormatException)
            {
                return null;
            }
        }

        private static bool Same(Game a, Game b) => a.Date == b.Date && a.Home == b.Home && a.Away == b.Away;
        private static bool Valid(Game g)
        {
            if (g == null || g.Form == null || !Date(g.Date, out _) || !Pitch(g.Len, g.Wid) ||
                string.IsNullOrWhiteSpace(g.Home) || string.IsNullOrWhiteSpace(g.Away) || g.Home == g.Away ||
                string.IsNullOrWhiteSpace(g.Season) || Formation(g.Players) != g.Form) return false;
            bool complete = false;
            foreach (var phase in Phases)
            {
                int count = 0;
                foreach (var p in g.Players)
                    if (p.At(phase) is Point point)
                    {
                        if (!OnPitch(point, g.Len, g.Wid)) return false;
                        count++;
                    }
                if (count == 11) complete = true;
                else if (count != 0) return false;
            }
            return complete;
        }
        private static readonly string[] Phases = { "all", "att", "def" };

        private static string HistoryPath(Scope s)
        {
            if (s == null || string.IsNullOrWhiteSpace(s.Directory) || string.IsNullOrWhiteSpace(s.Career)
                || string.IsNullOrWhiteSpace(s.Club) || !Date(s.Day, out _)) return null;
            byte[] key = JsonSerializer.SerializeToUtf8Bytes(new[] { s.Career, s.CareerStart ?? "", s.Club });
            return Path.Combine(s.Directory, "actual-positions", Convert.ToHexString(SHA256.HashData(key)) + ".json");
        }

        private static Game[] Load(string path, string club)
        {
            if (path == null || !File.Exists(path)) return Array.Empty<Game>();
            using var file = File.OpenRead(path);
            if (file.Length > 512 * 1024) throw new InvalidDataException();
            return (JsonSerializer.Deserialize<Game[]>(file) ?? Array.Empty<Game>())
                .Where(g => Valid(g) && (g.Home == club || g.Away == club))
                .OrderByDescending(g => g.Date, StringComparer.Ordinal).DistinctBy(g => (g.Date, g.Home, g.Away))
                .Take(Limit).ToArray();
        }

        internal static Game[] Read(Scope scope)
        {
            try
            {
                lock (Gate)
                {
                    var path = HistoryPath(scope);
                    if (path != null) return Load(path, scope.Club)
                        .Where(g => g.Season == scope.Season && Current(scope, g.Date)).ToArray();
                }
            }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or InvalidDataException or JsonException or ArgumentException) { }
            return Array.Empty<Game>();
        }

        // The same LastFixture can be published repeatedly while the pass map / shot map fills in.
        // A replay replaces its own fixture, never adding a second sample to a season.
        internal static bool Append(Scope scope, Game game)
        {
            if (!Valid(game) || !Current(scope, game.Date) || scope.Season != game.Season ||
                (scope.Club != game.Home && scope.Club != game.Away)) return false;
            DiskWrites.Demand("actual positions");
            lock (Gate)
            {
                string temp = null;
                try
                {
                    string path = HistoryPath(scope);
                    if (path == null) return false;
                    var games = Load(path, scope.Club);
                    var old = games.FirstOrDefault(g => Same(g, game));
                    if (old != null && old.Score == game.Score)
                    {
                        if (old.Run != null && game.Run == null) return false;
                        if (old.Run == game.Run && (old.Players.SequenceEqual(game.Players) &&
                            old.Len == game.Len && old.Wid == game.Wid ||
                            Phases.Any(k => old.Players[0].At(k) != null && game.Players[0].At(k) == null))) return false;
                    }
                    var next = games.Where(g => !Same(g, game)).Prepend(game)
                        .OrderByDescending(g => g.Date, StringComparer.Ordinal).Take(Limit).ToArray();
                    if (!next.Contains(game)) return false;
                    Directory.CreateDirectory(Path.GetDirectoryName(path));
                    temp = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
                    using (var stream = File.Create(temp)) JsonSerializer.Serialize(stream, next);
                    File.Move(temp, path, overwrite: true);
                    temp = null;
                    return true;
                }
                catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or InvalidDataException or JsonException or ArgumentException)
                {
                    return false;
                }
                finally
                {
                    if (temp != null)
                        try { File.Delete(temp); }
                        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException) { }
                }
            }
        }

        // Take the last five before splitting by formation, not the last five uses of one formation.
        // The last XI supplies the displayed names. Average only games in the same slot for each man.
        internal static Board Summarize(Game[] history, bool season = false, string phase = "att", string form = null, Game preview = null)
        {
            var games = (history ?? Array.Empty<Game>()).AsEnumerable();
            if (preview != null) games = games.Prepend(preview);
            var window = games.Where(Valid).OrderByDescending(g => g.Date, StringComparer.Ordinal)
                .DistinctBy(g => (g.Date, g.Home, g.Away)).Take(season ? Limit : 5).ToArray();
            var groups = window.GroupBy(g => g.Form).OrderByDescending(group => group.Count()).ToArray();
            static string Label(string key) => key[..key.LastIndexOf('-')];
            var forms = groups.Select(group =>
            {
                var label = Label(group.Key);
                var variants = groups.Where(q => Label(q.Key) == label).Select(q => q.Key).OrderBy(k => k, StringComparer.Ordinal).ToArray();
                if (variants.Length > 1) label += " · " + (Array.IndexOf(variants, group.Key) + 1).ToString(Inv);
                return new Form(group.Key, label, group.Count());
            }).ToArray();
            if (string.IsNullOrWhiteSpace(form)) form = forms.FirstOrDefault()?.id;
            var chosen = window.Where(g => g.Form == form && g.Players[0].At(phase) != null).ToArray();
            if (chosen.Length == 0) return new Board(form, forms, 0, phase, Array.Empty<Row>());
            var rows = chosen[0].Players.Select(p => Mean(chosen, p, phase))
                .OrderByDescending(r => r.dist).ThenBy(r => r.no).ToArray();
            return new Board(form, forms, chosen.Length, phase, rows);
        }

        private static Row Mean(Game[] games, Player starter, string phase)
        {
            var slot = Decode(starter.Mask);
            double x = 0, y = 0, length = 0, width = 0;
            int n = 0;
            foreach (var g in games)
            {
                var p = Array.Find(g.Players, a => a.Mask == starter.Mask && a.Name == starter.Name &&
                    (a.No == starter.No || a.No <= 0 || starter.No <= 0));
                if (p == null) continue;
                var at = p.At(phase);
                x += at.X; y += at.Y; length += g.Len; width += g.Wid;
                n++;
            }
            // VizFm metres are centred, +X to our right and +Y towards the goal we attack on either side.
            // Average offsets in metres, even when the pitch dimensions vary from game to game.
            double forward = (y - (slot.Y - .5) * length) / n, right = (x - (slot.X - .5) * width) / n;
            double dist = Math.Round(Math.Sqrt(forward * forward + right * right), 8);
            var direction = new List<string>(2);
            if (Math.Abs(forward) >= 2) direction.Add(forward > 0 ? "앞" : "뒤");
            if (Math.Abs(right) >= 2)
                direction.Add(slot.Side == 0 ? (right > 0 ? "오른쪽" : "왼쪽") :
                    slot.Side * right < 0 ? "안쪽" : "바깥쪽");
            // Never round 5.96 m up to the 6 m highlight threshold.
            string metres = (Math.Floor(dist * 10) / 10).ToString("0.#", Inv) + "m";
            string line = slot.Role + " " + starter.Name + " · " +
                (dist < .5 ? "기준 자리와 일치" : direction.Count == 0 ? "기준 자리에서 " + metres :
                 "자리보다 " + metres + " " + string.Join("·", direction));
            return new Row(starter.Name, starter.No, slot.Pos, slot.Role, .5 + x / width, .5 + y / length,
                slot.X, slot.Y, forward, right, dist, dist >= 6, line, n);
        }
    }
}
