using System;
using System.Collections.Generic;

namespace SeasonReview
{
    // laliga-cast-v1 (jacob 12-26 00:29 KST "여섯 가지 다"): the arithmetic behind the broadcast graphics (ReportPanel.InFmCast). System only, no FM object.
    // Places are metres on a 105 × 68 pitch, as FM's own 2D picture has them (x along the pitch).
    internal static class CastMath
    {
        internal const double Length = 105, Width = 68;

        /// <summary>Where a place of the pitch is in the 3D match: world = At + x·Along + y·Across. Found from the players, who stand in both pictures.</summary>
        internal sealed class Fit
        {
            internal readonly double[] Along = new double[3], Across = new double[3], At = new double[3], Up = new double[3];
            /// <summary>Metres between where the players are and where this says they are.</summary>
            internal double Off = double.MaxValue;
            internal bool Good => Off < 1.5;

            internal void Place(double x, double y, double high, out double wx, out double wy, out double wz)
            {
                wx = At[0] + Along[0] * x + Across[0] * y + Up[0] * high;
                wy = At[1] + Along[1] * x + Across[1] * y + Up[1] * high;
                wz = At[2] + Along[2] * x + Across[2] * y + Up[2] * high;
            }

            /// <summary>The place of the pitch under a point of the world.</summary>
            internal bool Back(double wx, double wy, double wz, out double x, out double y)
            {
                double aa = 0, ab = 0, bb = 0, pa = 0, pb = 0;
                for (int i = 0; i < 3; i++) { double d = (i == 0 ? wx : i == 1 ? wy : wz) - At[i]; aa += Along[i] * Along[i]; ab += Along[i] * Across[i]; bb += Across[i] * Across[i]; pa += d * Along[i]; pb += d * Across[i]; }
                double det = aa * bb - ab * ab;
                if (!(det > 1e-12)) { x = y = 0; return false; }
                x = (pa * bb - pb * ab) / det; y = (pb * aa - pa * ab) / det;
                return true;
            }

            /// <summary>Least squares over n men: x, y in metres, world as x y z triples. False = too few men, or all in one line.</summary>
            internal bool Solve(double[] x, double[] y, double[] world, int n)
            {
                Off = double.MaxValue;
                if (n < 8) return false;
                double mx = 0, my = 0;
                for (int i = 0; i < n; i++) { mx += x[i]; my += y[i]; }
                mx /= n; my /= n;
                double xx = 0, xy = 0, yy = 0;
                for (int i = 0; i < n; i++) { double a = x[i] - mx, b = y[i] - my; xx += a * a; xy += a * b; yy += b * b; }
                double det = xx * yy - xy * xy;
                if (!(xx > 40) || !(yy > 40) || det < .05 * xx * yy) return false;
                for (int k = 0; k < 3; k++)
                {
                    double mean = 0, xw = 0, yw = 0;
                    for (int i = 0; i < n; i++) mean += world[i * 3 + k];
                    mean /= n;
                    for (int i = 0; i < n; i++) { double w = world[i * 3 + k] - mean; xw += (x[i] - mx) * w; yw += (y[i] - my) * w; }
                    Along[k] = (xw * yy - yw * xy) / det; Across[k] = (yw * xx - xw * xy) / det;
                    At[k] = mean - Along[k] * mx - Across[k] * my;
                }
                double la = Size(Along), lc = Size(Across);
                if (!(la > 1e-6) || !(lc > 1e-6) || la / lc is < .7 or > 1.4) return false;   // a pitch is not squeezed in either picture
                // Up: straight out of the grass, one metre long, on the side FM calls up (its world has y upwards).
                Up[0] = Along[1] * Across[2] - Along[2] * Across[1];
                Up[1] = Along[2] * Across[0] - Along[0] * Across[2];
                Up[2] = Along[0] * Across[1] - Along[1] * Across[0];
                double up = Size(Up), turn = Up[1] < 0 ? -1 : 1;
                if (!(up > 1e-9)) return false;
                for (int k = 0; k < 3; k++) Up[k] *= turn * la / up;
                double sum = 0;
                for (int i = 0; i < n; i++)
                {
                    Place(x[i], y[i], 0, out double a, out double b, out double c);
                    a -= world[i * 3]; b -= world[i * 3 + 1]; c -= world[i * 3 + 2];
                    sum += a * a + b * b + c * c;
                }
                Off = Math.Sqrt(sum / n) / la;
                return Good;
            }

            // grass-cast-v1: the pitch does not move in FM's world, but each look at the running men finds it a little elsewhere; a drawing on the grass would tremble with that. So the good looks are averaged.
            private int _looks, _apart;
            internal bool Settled => _looks >= 8;
            internal void Forget() { _looks = _apart = 0; Off = double.MaxValue; }
            /// <summary>One more look. hold: something lies on the grass now, so nothing is moved under it.</summary>
            internal void Take(Fit look, bool hold)
            {
                if (!look.Good) return;
                if (_looks > 0)
                {
                    double most = 0, unit = Math.Max(1e-6, Size(Along));
                    for (int i = 0; i < 4; i++) { double x = i % 2 * Length, y = i / 2 * Width; Place(x, y, 0, out double a, out double b, out double c); look.Place(x, y, 0, out double d, out double e, out double f); most = Math.Max(most, Math.Sqrt((a - d) * (a - d) + (b - e) * (b - e) + (c - f) * (c - f)) / unit); }
                    if (most > 8) { if (++_apart < 12) return; _looks = 0; }   // again and again far away: another pitch than the one that was learnt
                    else if (hold) return;
                }
                _apart = 0; _looks = Math.Min(_looks + 1, 400); double part = 1.0 / _looks;
                for (int k = 0; k < 3; k++) { At[k] += (look.At[k] - At[k]) * part; Along[k] += (look.Along[k] - Along[k]) * part; Across[k] += (look.Across[k] - Across[k]) * part; Up[k] += (look.Up[k] - Up[k]) * part; }
                Off = look.Off;
            }

            private static double Size(double[] v) => Math.Sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
        }

        // ---- the last seconds of play ----

        /// <summary>One look at the 2D picture. Side: 1 = ours, 2 = theirs, 0 = not known.</summary>
        internal sealed class Look
        {
            internal const int Most = 24;
            internal long Ms; internal double BallX, BallY; internal int Men, Slice = -1;   // Slice: FM's own clock of the match, four a second; -1 = not known
            internal bool Cut;   // one-play-v1: this look does not go on from the one before it
            internal readonly int[] No = new int[Most], Side = new int[Most];
            internal readonly double[] X = new double[Most], Y = new double[Most];

            internal int Nearest(int side, double x, double y, out double metres)
            {
                int best = -1; metres = double.MaxValue;
                for (int i = 0; i < Men; i++)
                {
                    if (Side[i] != side) continue;
                    double d = Math.Sqrt((X[i] - x) * (X[i] - x) + (Y[i] - y) * (Y[i] - y));
                    if (d < metres) { metres = d; best = i; }
                }
                return best;
            }
        }

        /// <summary>The last 16 seconds, four looks a second. The looks are used again, so nothing is made while the match runs.</summary>
        internal sealed class Ring
        {
            internal const int Keep = 64;
            private readonly Look[] _looks = new Look[Keep];
            private int _n;
            internal int Count => Math.Min(_n, Keep);
            internal Look Next() => _looks[_n % Keep] ??= new Look();
            internal void Take() { _n++; if (Back(0) is { } now) now.Cut = Back(1) is { } was && !GoesOn(was, now); }
            internal void Clear() => _n = 0;
            /// <summary>0 = the newest.</summary>
            internal Look Back(int i) => i < 0 || i >= Count ? null : _looks[(_n - 1 - i) % Keep];
        }

        /// <summary>one-play-v1 (jacob 12-27, 72': the ball "went" 700 m in six seconds): between two clips FM runs the match many times faster, and the picture jumps to the next clip without a pause.
        /// Two looks belong to one play only when FM's clock went on at the pace of a clip and neither the ball nor the men are further away than they can have gone.</summary>
        internal static bool GoesOn(Look was, Look now)
        {
            double t = (now.Ms - was.Ms) / 1000d; if (t <= 0) return false;
            if (was.Slice >= 0 && now.Slice >= 0)
            {
                int gone = now.Slice - was.Slice; if (gone < 0 || gone > 1 + 8 * t) return false;   // back to an earlier moment, or more than twice as fast
                t = Math.Max(t, gone / 4d);
            }
            if (Way(was.BallX, was.BallY, now.BallX, now.BallY) > 45 * t + 5) return false;
            int far = 0;
            for (int i = 0; i < now.Men; i++)
            {
                int j = i < was.Men && was.No[i] == now.No[i] && was.Side[i] == now.Side[i] ? i : -1;
                for (int k = 0; j < 0 && k < was.Men; k++) if (was.No[k] == now.No[i] && was.Side[k] == now.Side[i]) j = k;
                if (j >= 0 && Way(was.X[j], was.Y[j], now.X[i], now.Y[i]) > 12 * t + 2 && ++far >= 4) return false;
            }
            return true;
        }
        /// <summary>No other moment of the match has begun since then: what was read there belongs to the play that is on the screen, and to the minute on the clock.</summary>
        internal static bool Fresh(Ring ring, long ms) { for (int i = 0; ring.Back(i) is { } l && l.Ms > ms; i++) if (l.Cut) return false; return true; }
        private static double Way(double ax, double ay, double bx, double by) => Math.Sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));

        /// <summary>Seconds of the match between two looks: by FM's clock where it is known, since a clip can run faster than real time.</summary>
        internal static double Seconds(Look from, Look to) => from.Slice >= 0 && to.Slice > from.Slice ? (to.Slice - from.Slice) / 4d : (to.Ms - from.Ms) / 1000d;

        internal sealed class Touch { internal int No; internal double X, Y, ToX, ToY; internal long From, To; }

        internal sealed class GoalPath
        {
            internal readonly List<Touch> Touches = new();   // the first one first
            internal double GoalX, GoalY, Shot;              // Shot: metres from the last touch to the goal
            internal double Seconds; internal long Net; internal int Beaten;    // Beaten: opponents behind the ball at the end who stood in front of it at the start
            internal int Passes => Touches.Count - 1;
        }

        private const double Reach = 2.2, Clear = .25; private const long Loose = 3500; internal const int MostTouches = 6;

        /// <summary>Who had the ball on its way into the goal, read backwards from the net. Null = no goal in these looks, or fewer than two of our men in it.</summary>
        internal static GoalPath PathOf(Ring ring)
        {
            int at = -1;
            for (int i = 0; i < ring.Count; i++)
            {
                var l = ring.Back(i);
                if ((l.BallX <= 1.3 || l.BallX >= Length - 1.3) && l.BallY is > 27 and < 41) { at = i; break; }
            }
            if (at < 0) return null;
            // The first look with the ball in the net: later ones only show it lying there.
            var net = ring.Back(at); bool right = net.BallX > Length / 2;
            while (!ring.Back(at).Cut && ring.Back(at + 1) is { } earlier && earlier.BallX > Length / 2 == right && (earlier.BallX <= 1.3 || earlier.BallX >= Length - 1.3)) { at++; net = earlier; }
            var path = new GoalPath { Net = net.Ms, GoalX = right ? Length : 0, GoalY = Math.Clamp(net.BallY, 30.5, 37.5) };
            Touch now = null; int theirs = 0; Look first = null, last = null; long seen = net.Ms;
            for (int i = at + 1; ring.Back(i) is { } l; i++)
            {
                if (seen - l.Ms > Loose || ring.Back(i - 1).Cut) break;
                int us = l.Nearest(1, l.BallX, l.BallY, out double mine), them = l.Nearest(2, l.BallX, l.BallY, out double his);
                if (them >= 0 && his <= Reach && his + Clear < mine) { if (++theirs >= 2 && path.Touches.Count > 0) break; continue; }
                if (us < 0 || mine > Reach || mine + Clear > his) continue;
                theirs = 0; seen = l.Ms; first = l; last ??= l;
                if (now == null || now.No != l.No[us])
                {
                    if (path.Touches.Count == MostTouches) break;
                    now = new Touch { No = l.No[us], ToX = l.BallX, ToY = l.BallY, To = l.Ms };
                    path.Touches.Insert(0, now);
                }
                now.X = l.BallX; now.Y = l.BallY; now.From = l.Ms;
            }
            if (path.Touches.Count < 2) return null;
            Measure(path);
            path.Seconds = Math.Max(0, Seconds(first, net));
            path.Beaten = Math.Max(0, Ahead(first, right) - Ahead(last, right));
            return path;
        }

        /// <summary>path-why-v1: which goal the last looks had the ball in: +1 = the one at x = 105, −1 = the one at 0, 0 = none. After a goal of ours it is the one we attack.</summary>
        internal static int NetOf(Ring ring)
        {
            for (int i = 0; i < ring.Count; i++) if (ring.Back(i) is { } l && (l.BallX <= 1.3 || l.BallX >= Length - 1.3) && l.BallY is > 27 and < 41) return l.BallX > Length / 2 ? 1 : -1;
            return 0;
        }

        /// <summary>path-why-v1: in words for the log, why a goal has no way to show. path: what PathOf found, before EndWith.</summary>
        internal static string WhyNoPath(Ring ring, GoalPath path, int scorer, int helper)
        {
            double seen = ring.Count > 1 ? (ring.Back(0).Ms - ring.Back(ring.Count - 1).Ms) / 1000d : 0; string looks = FormattableString.Invariant($"{ring.Count} looks over {seen:0.0} s");
            if (path == null)
            {
                if (NetOf(ring) == 0) return "the ball was not seen in the net, " + looks;
                int sides = 0; for (int i = 0; i < ring.Back(0).Men; i++) if (ring.Back(0).Side[i] == 1) sides++;
                return "fewer than two of ours on the way, " + looks + ", ours known " + sides;
            }
            var way = new string[path.Touches.Count]; for (int i = 0; i < way.Length; i++) way[i] = path.Touches[i].No.ToString(System.Globalization.CultureInfo.InvariantCulture);
            return FormattableString.Invariant($"the way {string.Join(" > ", way)} does not end with FM's {helper} > {scorer}, ") + looks;
        }

        private static void Measure(GoalPath path)
        {
            var end = path.Touches[^1];
            path.Shot = Math.Sqrt((end.ToX - path.GoalX) * (end.ToX - path.GoalX) + (end.ToY - Width / 2) * (end.ToY - Width / 2));
        }

        /// <summary>The way must end with the scorer FM names. A header or a first-time shot falls between two looks: then he is added where he came nearest
        /// to the ball after the last touch. helper: FM's assist, 0 = none or not known; he has to be the man before. False = this is not certainly the way.</summary>
        internal static bool EndWith(Ring ring, GoalPath path, int scorer, int helper)
        {
            var all = path.Touches;
            if (all[^1].No != scorer)
            {
                Look best = null; double near = 4.5;
                for (int i = 0; ring.Back(i) is { } l && l.Ms >= all[^1].To; i++)
                {
                    if (l.Ms > path.Net) continue;
                    for (int m = 0; m < l.Men; m++)
                        if (l.Side[m] == 1 && l.No[m] == scorer && Math.Sqrt((l.X[m] - l.BallX) * (l.X[m] - l.BallX) + (l.Y[m] - l.BallY) * (l.Y[m] - l.BallY)) is var d && d < near) { near = d; best = l; }
                }
                if (best == null) return false;
                all.Add(new Touch { No = scorer, X = best.BallX, Y = best.BallY, ToX = best.BallX, ToY = best.BallY, From = best.Ms, To = best.Ms });
                if (all.Count > MostTouches) { all.RemoveAt(0); path.Seconds = Math.Max(0, (path.Net - all[0].From) / 1000d); }
                Measure(path);
            }
            return helper <= 0 || all[^2].No == helper;
        }

        private static int Ahead(Look l, bool right)
        {
            int n = 0;
            for (int i = 0; i < l.Men; i++) if (l.Side[i] == 2 && (right ? l.X[i] > l.BallX : l.X[i] < l.BallX)) n++;
            return n;
        }

        // ---- which side the attacks go through ----

        /// <summary>-1 left, 0 centre, 1 right, from the position as FM writes it (DL, AMR, STC …). A goalkeeper has none.</summary>
        internal static int? LaneOf(string position)
        {
            if (string.IsNullOrEmpty(position) || position.StartsWith("GK", StringComparison.Ordinal)) return null;
            return position[^1] switch { 'L' => -1, 'R' => 1, _ => 0 };
        }

        /// <summary>Three whole percents that make 100. Null = too few passes to say anything.</summary>
        internal static int[] Shares(double left, double centre, double right, double least = 15)
        {
            double sum = left + centre + right;
            if (!(sum >= least)) return null;
            int a = (int)Math.Round(left * 100 / sum), c = (int)Math.Round(right * 100 / sum);
            return new[] { a, 100 - a - c, c };
        }

        /// <summary>"4-2-3-1" from the eleven positions; null when they do not make ten men and a goalkeeper.</summary>
        internal static string Formation(IEnumerable<string> positions)
        {
            int back = 0, holding = 0, middle = 0, behind = 0, front = 0, keeper = 0;
            foreach (string p in positions)
            {
                if (string.IsNullOrEmpty(p)) return null;
                if (p.StartsWith("GK", StringComparison.Ordinal)) keeper++;
                else if (p.StartsWith("DM", StringComparison.Ordinal)) holding++;
                else if (p[0] is 'D' or 'W' || p.StartsWith("SW", StringComparison.Ordinal)) back++;
                else if (p.StartsWith("AM", StringComparison.Ordinal)) behind++;
                else if (p[0] == 'M') middle++;
                else front++;
            }
            if (keeper != 1 || back + holding + middle + behind + front != 10) return null;
            string s = back.ToString();
            foreach (int n in new[] { holding, middle, behind, front }) if (n > 0) s += "-" + n;
            return s;
        }

        /// <summary>cast-pair-v1 (jacob 12-29 "중미자리 둘이 바꿔서나온거같은데"): FM's mask also says which man of a central pair he is (0x100000 the left one, 0x200000 the right one).
        /// He gets "&lt;" or "&gt;" behind his position, so everything that looks at its beginning goes on as before.</summary>
        internal static string PairSide(string position, int mask) =>
            LaneOf(position) != 0 ? position : ((mask >> 20) & 3) switch { 1 => position + "<", 2 => position + ">", _ => position };

        /// <summary>Where each of the eleven stands on the pitch, in metres from our own goal and from our left: the men of one line share its width.
        /// The middle men stand by the side FM gives them; without one the list tells it, and FM lists a line from right to left.</summary>
        internal static (double Deep, double Side)[] Seats(IReadOnlyList<string> positions)
        {
            static int Line(string p) => string.IsNullOrEmpty(p) ? 3 : p.StartsWith("GK", StringComparison.Ordinal) ? 0 : p.StartsWith("DM", StringComparison.Ordinal) ? 2
                : p[0] is 'D' or 'W' || p.StartsWith("SW", StringComparison.Ordinal) ? 1 : p.StartsWith("AM", StringComparison.Ordinal) ? 4 : p[0] == 'M' ? 3 : 5;
            static int Across(string p) => string.IsNullOrEmpty(p) ? 0 : p[^1] switch { 'L' => -2, 'R' => 2, '<' => -1, '>' => 1, _ => 0 };
            double[] deep = { 6, 24, 38, 50, 65, 82 };
            var seats = new (double, double)[positions.Count];
            for (int line = 0; line < 6; line++)
            {
                var men = new List<int>();
                for (int i = 0; i < positions.Count; i++) if (Line(positions[i]) == line) men.Add(i);
                men.Sort((a, b) => { int d = Across(positions[a]) - Across(positions[b]); return d != 0 ? d : b - a; });
                int left = men.FindAll(i => LaneOf(positions[i]) == -1).Count, right = men.FindAll(i => LaneOf(positions[i]) == 1).Count, mid = men.Count - left - right;
                for (int n = 0; n < men.Count; n++)
                {
                    bool wide = n < left || n >= men.Count - right;
                    double side = n < left ? 11 + n * 12 : n >= men.Count - right ? Width - 11 - (men.Count - 1 - n) * 12
                        : mid == 1 ? Width / 2 + Across(positions[men[n]]) * 8.5   // one man beside the middle, as in FM's own picture
                        : Width / 2 + (n - left - (mid - 1) / 2.0) * Math.Min(17, 36.0 / mid);
                    seats[men[n]] = (deep[line] + (wide && line is 1 or 3 ? 4 : 0), side);
                }
            }
            return seats;
        }

        // ---- the ball's tail ----

        /// <summary>A long fast ball that has just come down: the looks (newest = 0) from its start to its end. False = none.</summary>
        internal static bool LongBall(Ring ring, out int from, out int to, out double metres)
        {
            const double Fast = 3.4, Least = 26;   // metres in one look (0.25 s); metres in all
            from = to = 0; metres = 0;
            double Step(int i) => ring.Back(i + 1) is { } a && ring.Back(i) is { Cut: false } b && b.Ms - a.Ms < 600 ? Math.Sqrt((b.BallX - a.BallX) * (b.BallX - a.BallX) + (b.BallY - a.BallY) * (b.BallY - a.BallY)) : -1;
            if (Step(0) is < 0 or >= Fast) return false;           // still on its way, or a gap
            to = 1; while (to < 4 && Step(to) is >= 0 and < Fast) to++;   // it came down within the last second
            from = to;
            while (Step(from) is >= Fast and < 14) from++;         // 14 m in a quarter of a second is a jump of the picture
            if (from - to < 3 || Step(from) is < 0 or >= 14) return false;   // where it was kicked has to be seen, not only a ball that is in the air already when a clip begins
            var first = ring.Back(from); var last = ring.Back(to);
            metres = Math.Sqrt((last.BallX - first.BallX) * (last.BallX - first.BallX) + (last.BallY - first.BallY) * (last.BallY - first.BallY));
            double way = 0; for (int i = to; i < from; i++) way += Step(i);
            return metres >= Least && metres > way * .93;           // one kick, not two
        }

        // ---- the long GOAL ----

        /// <summary>How many O's a goal of this chance gets: one from 35 % up, seven or eight for a shot that hardly ever goes in.</summary>
        internal static int LongO(double chance) => !(chance > 0) || chance >= .35 ? 1 : 1 + (int)Math.Round(7 * (1 - chance / .35));

        /// <summary>How likely the shot of a goal was, from the match totals: FM adds the shot, its expected goals and the goal within a few seconds of each other.
        /// Known only when exactly one shot came with the goal. Numbers and the goals of one side.</summary>
        internal sealed class ShotChance
        {
            private const double Before = 3, After = 6;
            private readonly struct Step { internal readonly double At, Shots, Xg; internal Step(double at, double shots, double xg) { At = at; Shots = shots; Xg = xg; } }
            private readonly List<Step> _steps = new();
            private readonly Dictionary<int, double> _known = new();
            private string _match; private int _goals = -1, _owed; private double _shots = -1, _xg, _goalAt;

            internal void Read(string match, double shots, double xg, int goals, double now)
            {
                if (match != _match) { _match = match; _goals = goals; _shots = shots; _xg = xg; _owed = 0; _steps.Clear(); _known.Clear(); return; }
                if (_owed > 0 && now - _goalAt > After) _owed = 0;
                if (shots != _shots || xg != _xg)
                {
                    if (shots >= _shots && xg >= _xg) _steps.Add(new Step(now, shots - _shots, xg - _xg));
                    _shots = shots; _xg = xg;
                }
                if (goals != _goals)
                {
                    if (goals < _goals) { for (int g = goals + 1; g <= _goals; g++) _known.Remove(g); _owed = 0; }   // taken back
                    else { _owed = goals - _goals == 1 && _owed == 0 ? goals : 0; _goalAt = now; }                     // two at once: nobody knows which shot was which
                    _goals = goals;
                }
                if (_owed > 0)
                {
                    double n = 0, chance = 0;
                    foreach (var s in _steps) if (s.At >= _goalAt - Before) { n += s.Shots; chance += s.Xg; }
                    if (n == 1 && chance is > 0 and < 1) _known[_owed] = chance; else _known.Remove(_owed);
                    if (n > 1) _owed = 0;
                }
                _steps.RemoveAll(s => now - s.At > Before + After + 1);
            }

            /// <summary>For our n-th goal of the match; null = not known (yet).</summary>
            internal double? Of(int goal) => _known.TryGetValue(goal, out double c) ? c : null;
        }

        /// <summary>Pushes points that lie nearer than gap to each other apart, inside the box. The others stay where they are.</summary>
        internal static void Apart(float[] x, float[] y, float gap, float left, float top, float right, float foot)
        {
            int n = x.Length;
            for (int round = 0; round < 60; round++)
            {
                bool any = false;
                for (int i = 0; i < n; i++) { x[i] = Math.Clamp(x[i], left, right); y[i] = Math.Clamp(y[i], top, foot); }
                for (int i = 0; i < n; i++)
                    for (int j = i + 1; j < n; j++)
                    {
                        float dx = x[j] - x[i], dy = y[j] - y[i], far = (float)Math.Sqrt(dx * dx + dy * dy);
                        if (far >= gap - .3f) continue;
                        any = true;
                        if (far < .5f) { double turn = (i * 5 + j) * 2.4; dx = (float)Math.Cos(turn); dy = (float)Math.Sin(turn); far = 1f; }
                        float by = (gap - Math.Min(far, gap)) / 2f / far; x[i] -= dx * by; y[i] -= dy * by; x[j] += dx * by; y[j] += dy * by;
                    }
                if (!any) return;
            }
            for (int i = 0; i < n; i++) { x[i] = Math.Clamp(x[i], left, right); y[i] = Math.Clamp(y[i], top, foot); }
        }
    }
}
