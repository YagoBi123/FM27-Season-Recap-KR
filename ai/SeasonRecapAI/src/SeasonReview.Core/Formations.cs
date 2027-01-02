using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    /// <summary>form-one-v1 (jacob 2027-01-01 "포메이션 시스템을 하나로" · "에펨처럼 포메 기준 같게"): the one place that names a shape and puts the men on a pitch.
    /// The app's twin is fmShape / xiLayout in live/app.js. dev/checks/form_one.json is the table both are tested with, so change the two together.
    /// Name, as FM writes it: defence first, one number per line FM has (DM, M and AM are lines of their own), a wing-back belongs to the defence, and wide men of the
    /// AM line with no No. 10 between them stand in the front line. FM's own exceptions: "4-3-3 DM", "4-4-1-1 2DM", "3-4-3 DM". One holder + one midfielder are the pair of a 4-2-3-1.</summary>
    internal static class Formations
    {
        /// <summary>A man's place: Line 0 keeper, 1 defence, 2 holders and wing-backs, 3 midfield, 4 attacking midfield, 5 strikers. Side -2 left … 2 right, null = FM did not say.</summary>
        internal readonly record struct Spot(int Line, bool WingBack, bool Wide, int? Side);
        /// <summary>X = percent across from our left. Deep = half a step behind the others of his row.</summary>
        internal sealed class Seat<T> { internal T Item; internal Spot Spot; internal double Side, X; internal bool Deep; internal int Order; }
        internal sealed class Row<T> { internal int Line; internal bool Merged; internal List<Seat<T>> Men = new(); }

        /// <summary>What FM itself called a set of places since the game was started: that wins over the count.</summary>
        private static readonly ConcurrentDictionary<string, string> Said = new();

        /// <summary>FM's codes (DL, DCR, WBL, DMCL, AMR, STC), the short ones (LB, CB, LWB, CDM, CAM, LW, ST) and the cards' "MC&lt;" / "MC&gt;". Null = no place at all.</summary>
        internal static Spot? Read(string position, int? line = null, int? side = null)
        {
            string code = "";
            foreach (char c in position ?? "") if (c is >= 'a' and <= 'z' or >= 'A' and <= 'Z' or '<' or '>') code += char.ToUpperInvariant(c);
            int? own = side;
            if (code.EndsWith('<')) own ??= -1; else if (code.EndsWith('>')) own ??= 1;
            code = code.TrimEnd('<', '>');
            code = code switch { "LB" => "DL", "RB" => "DR", "CB" or "D" => "DC", "LWB" => "WBL", "RWB" => "WBR", "CDM" or "DM" => "DMC", "LM" => "ML", "RM" => "MR", "CM" or "M" => "MC",
                "LW" => "AML", "RW" => "AMR", "CAM" or "AM" => "AMC", "CF" or "ST" or "F" or "SC" => "STC", "SW" => "DC", _ => code };
            if (code == "GK") return new Spot(0, false, false, 0);
            foreach (var (band, at) in new[] { ("WB", 2), ("DM", 2), ("AM", 4), ("ST", 5), ("D", 1), ("M", 3) })
            {
                if (!code.StartsWith(band, StringComparison.Ordinal)) continue;
                int? told = code[band.Length..] switch { "L" => -2, "R" => 2, "CL" or "LC" => -1, "CR" or "RC" => 1, _ => null };
                return new Spot(at, band == "WB", told is -2 or 2, told is -2 or 2 ? told : own ?? told);
            }
            return line is >= 0 and <= 5 ? new Spot(line.Value, false, own is -2 or 2, own) : null;
        }

        private static int[] Count(IEnumerable<Spot?> men)
        {
            var c = new int[7]; int n = 0;   // D, DM, M, wide M, AM, wide AM, ST
            foreach (var man in men)
            {
                if (man is not { } s) return null;
                if (s.Line == 0) continue;
                c[s.Line == 1 || s.WingBack ? 0 : s.Line switch { 2 => 1, 3 => s.Wide ? 3 : 2, 4 => s.Wide ? 5 : 4, _ => 6 }]++; n++;
            }
            return n == 10 && c[0] is >= 2 and <= 6 ? c : null;
        }

        /// <summary>"4-2-3-1" from the places of a whole team; null when they are not ten men and a keeper.</summary>
        internal static string Name(IEnumerable<Spot?> men)
        {
            if (Count(men) is not { } c) return null;
            if (Said.TryGetValue(string.Join(",", c), out var said)) return said;
            int dm = c[1], m = c[2] + c[3], a = c[4] + c[5], f = c[6];
            if (c[1] == 1 && c[2] == 1 && c[3] == 0 && a > 0) { dm = 2; m = 0; }
            else if (c[1] == 2 && c[2] == 0 && c[3] == 2 && a > 0) { dm = 0; m = 4; }
            else if (c[0] == 4 && c[1] == 1 && m == 2 && c[3] == 0 && c[4] == 0 && a + f == 3) { dm = 0; m = 3; }
            if (c[4] == 0) { f += a; a = 0; }
            return string.Join("-", new[] { c[0], dm, m, a, f }.Where(n => n > 0));
        }
        internal static string Name(IEnumerable<string> positions) => Name(positions.Select(p => Read(p)));

        /// <summary>The digits of a name FM gave ("4-2-3-1 DM 넓게"), or null. FM writes its "4-3-3 DM" both ways.</summary>
        internal static string Digits(string name)
        {
            var hit = System.Text.RegularExpressions.Regex.Match(name ?? "", @"(?<![\d-])\d(?:\s*[-–]\s*\d){1,4}(?![\d-])");
            var s = new string(hit.Value.Where(c => c is not ' ').ToArray()).Replace('–', '-');
            return s.Split('-').Sum(t => int.TryParse(t, out int n) ? n : 0) != 10 ? null : s == "4-1-2-3" ? "4-3-3" : s;
        }
        internal static void Learn(string name, IEnumerable<string> positions)
        {
            if (Digits(name) is { } said && Count(positions.Select(p => Read(p))) is { } c) Said[string.Join(",", c)] = said;
        }
        internal static void Forget() => Said.Clear();

        /// <summary>Rows from the keeper up. FM's five columns: outside men at 10 and 90, a pair at 36 and 64 (29 and 71 round a man in the middle); an empty column stays empty.
        /// A wing-back shares the holders' row half a step behind them; a lone holder and a lone midfielder under attacking midfielders are one row.</summary>
        internal static List<Row<T>> Rows<T>(IReadOnlyList<T> items, Func<T, Spot?> read)
        {
            var seats = new List<Seat<T>>();
            for (int i = 0; i < items.Count; i++) { var s = read(items[i]) ?? new Spot(3, false, false, null); seats.Add(new Seat<T> { Item = items[i], Spot = s, Side = s.Side ?? 0, Order = i }); }
            var rows = seats.GroupBy(s => s.Spot.Line).OrderBy(g => g.Key).Select(g => new Row<T> { Line = g.Key, Men = g.ToList() }).ToList();
            int dir = 0;
            foreach (var row in rows) foreach (var p in row.Men) foreach (var q in row.Men) if (p.Side < 0 && q.Side > 0) dir += p.Order > q.Order ? 1 : -1;
            // Central men FM gave no side: FM lists a line from right to left, unless this list plainly runs the other way.
            foreach (var row in rows)
            {
                var g = row.Men.Where(p => p.Side == 0).OrderBy(p => dir < 0 ? p.Order : -p.Order).ToArray(); int n = g.Length;
                for (int i = 0; n > 1 && i < n; i++) g[i].Side = n == 2 ? (i == 0 ? -1 : 1) : n == 3 ? i - 1 : (i - (n - 1) / 2.0) * .85;
            }
            for (int r = 0; r < rows.Count; r++)
            {
                if (rows[r].Line != 2) continue;
                var back = rows[r]; var hold = back.Men.Where(p => !p.Spot.WingBack).ToArray();
                if (hold.Length == 1 && r + 1 < rows.Count && rows[r + 1] is { Line: 3, Men: { Count: 1 } up } && Math.Abs(up[0].Side) < 2 && rows.Any(q => q.Line == 4))
                {
                    var h = hold[0]; var m = up[0];
                    if (h.Side <= m.Side) { h.Side = -1; m.Side = 1; } else { h.Side = 1; m.Side = -1; }
                    h.Deep = true; back.Men.Add(m); back.Merged = true; rows.RemoveAt(r + 1);
                }
                if (hold.Length > 0 && back.Men.Any(p => p.Spot.WingBack)) { back.Merged = true; foreach (var p in back.Men) if (p.Spot.WingBack) p.Deep = true; }
            }
            foreach (var row in rows)
            {
                bool middle = row.Men.Any(p => p.Side == 0); double near = !middle ? 14 : row.Men.Count > 4 ? 20 : 21;
                foreach (var p in row.Men) { double s = Math.Abs(p.Side); p.X = 50 + Math.Sign(p.Side) * (s == 2 ? 40 : s == 1 ? near : s * 20); }
                row.Men.Sort((a, b) => a.X != b.X ? a.X.CompareTo(b.X) : a.Order - b.Order);
                for (int i = 1; i < row.Men.Count; i++) if (row.Men[i].X - row.Men[i - 1].X < 17) row.Men[i].X = row.Men[i - 1].X + 17;
                double lo = row.Men[0].X, hi = row.Men[^1].X;
                if (hi - lo > 82) foreach (var p in row.Men) p.X = 9 + (p.X - lo) * 82 / (hi - lo);
                else if (hi > 91) foreach (var p in row.Men) p.X -= hi - 91;
            }
            return rows;
        }
    }
}
