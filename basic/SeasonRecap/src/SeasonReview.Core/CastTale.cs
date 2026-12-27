using System;
using System.Collections.Generic;

namespace SeasonReview
{
    // cast-tale-v1 (jacob 12-26 "38 39 40 41 42 44좋고 A유지하자"): six more things the last seconds of play tell: the offside line, today's shots of one man, how far wide,
    // one against three, who drew them away, where the crosses came down. Read from the same looks as CastPlay; nothing certain = nothing told.
    internal static partial class CastPlay
    {
        private static double Of(double v, double size, bool right) => right ? v : size - v;
        // Who of one side has the ball: 1 = that side, 2 = the other one, 0 = nobody or not certain.
        private static int Owner(CastMath.Look l, int side, out int at) { int s = Holder(l, out at); return s == 0 ? 0 : s == side ? 1 : 2; }
        // A ball that lay still around that look: a corner, a free kick, a throw-in. Not an open play.
        private static bool Still(CastMath.Ring ring, int i)
        {
            for (int j = i; j < i + 6; j++) if (ring.Back(j) is { } a && ring.Back(j + 2) is { } b && Far(a.BallX, a.BallY, b.BallX, b.BallY) < .3) return true;
            return false;
        }

        // ---- 38. the offside line ----

        internal sealed class Line { internal int No; internal long Ms; internal double Metres, X, Y, BallX, BallY, Last; internal readonly List<Dot> Mates = new(), Foes = new(); }   // Last: the second last of the others, or the ball when it was nearer to the goal

        /// <summary>The pass FM has called offside: asked only while its count of offsides says there was one. Where the men stood at the moment of the pass lies between two looks and is worked out from
        /// the way of the ball. Null = by these places nobody was a metre ahead, so FM's call cannot be shown. Places as that side attacks: to the right.</summary>
        internal static Line Offside(CastMath.Ring ring, bool right, long now, int side = 1, double least = 1)
        {
            if (side == 2) right = !right; int foe = 3 - side;
            for (int k = 2; ring.Back(k) is { } kick && now - kick.Ms < 20000; k++)
            {
                var one = ring.Back(k - 1); var two = ring.Back(k - 2);
                if (Owner(kick, side, out int at) != 1 || !Joined(kick, one) || !Joined(one, two) || Owner(one, side, out int still) == 1 && one.No[still] == kick.No[at]) continue;
                double took = (one.Ms - kick.Ms) / 1000d, pace = Far(one.BallX, one.BallY, two.BallX, two.BallY) / ((two.Ms - one.Ms) / 1000d), gone = Far(kick.BallX, kick.BallY, one.BallX, one.BallY); if (pace < 6 && gone / took < 6) continue;
                double q = 1 - Math.Clamp(gone / Math.Max(6, pace) / took, 0, 1), ball = Of(kick.BallX, CastMath.Length, right); if (Still(ring, k)) continue;   // straight from a set piece: a throw-in, a corner and a goal kick know no offside
                (double X, double Y) Then(int s, int row) { int n = Row(one, s, kick.No[row]); double x = kick.X[row], y = kick.Y[row]; if (n >= 0) { x += (one.X[n] - x) * q; y += (one.Y[n] - y) * q; } return (Of(x, CastMath.Length, right), Of(y, CastMath.Width, right)); }
                double first = 0, second = 0; int others = 0; for (int i = 0; i < kick.Men; i++) if (kick.Side[i] == foe) { others++; double x = Then(foe, i).X; if (x > first) { second = first; first = x; } else second = Math.Max(second, x); }
                if (others < 7) continue; double last = Math.Max(second, ball);
                for (int i = 0; i < kick.Men; i++)
                {
                    if (kick.Side[i] != side || i == at) continue; var (x, y) = Then(side, i); if (x < CastMath.Length / 2 + .5 || x - last < least || x - last > 12 || !Sought(k, kick.No[i], kick.No[at])) continue;
                    var r = new Line { No = kick.No[i], Ms = kick.Ms, Metres = x - last, X = x, Y = y, BallX = ball, BallY = Of(kick.BallY, CastMath.Width, right), Last = last };
                    for (int m = 0; m < kick.Men; m++) if (m != i && kick.Side[m] is 1 or 2) { var (mx, my) = Then(kick.Side[m], m); (kick.Side[m] == side ? r.Mates : r.Foes).Add(new Dot { X = mx, Y = my, Hot = kick.Side[m] == foe && mx == second }); }
                    return r;
                }
            }
            return null;

            // The ball came to him, and his side did not simply play on with it.
            bool Sought(int k, int who, int from)
            {
                int hit = -1; for (int j = k - 1; j >= 0 && ring.Back(j) is { } l && l.Ms - ring.Back(k).Ms < 4000 && Joined(ring.Back(j + 1), l); j--) { int m = Row(l, side, who); if (m >= 0 && Far(l.X[m], l.Y[m], l.BallX, l.BallY) < 3.5) { hit = j; break; } if (Owner(l, side, out int has) == 1 && l.No[has] != from) return false; }
                if (hit < 0) return false; int on = 0; for (int j = hit - 1; j >= 0 && Joined(ring.Back(j + 1), ring.Back(j)); j--) if (Owner(ring.Back(j), side, out _) == 1) on++;
                return on < 14;
            }
        }

        /// <summary>FM counts the offsides of a side. The count can go up before its pictures show the scene, or after: for a while both are looked for.</summary>
        internal sealed class FlagWatch
        {
            private readonly double[] _was = { -1, -1 }; private readonly long[] _till = new long[2], _told = new long[2];
            internal void Clear() { _was[0] = _was[1] = -1; _till[0] = _till[1] = _told[0] = _told[1] = 0; }
            internal void Count(int side, double n, long now) { int i = side - 1; if (_was[i] >= 0 && n > _was[i]) _till[i] = now + 40000; _was[i] = n; }
            internal bool Up(int side, long now) => now < _till[side - 1];
            /// <summary>True = this scene is new. The flag is down again after it.</summary>
            internal bool Take(int side, long ms) { int i = side - 1; if (ms <= _told[i]) return false; _told[i] = ms; _till[i] = 0; return true; }
        }

        // ---- 39. the shots of one man today ----

        internal struct Try { internal double X, Y, EndX, EndY; internal char Result; internal int Min; }   // Result as shotmap-v1 has it: g goal, s saved, b blocked, p post, m wide or over
        internal sealed class Tries { internal int No; internal long Ms; internal readonly List<Try> All = new(); }
        internal static string Outcome(char r) => r switch { 'g' => "골", 's' => "선방", 'b' => "막힘", 'p' => "골대", _ => "빗나감" };

        // ---- 40. how far wide ----

        internal sealed class Wide { internal int No; internal long Ms; internal double Off, Metres; internal bool Left; }   // Off: metres beside the post; Left: as the man who shot sees it

        /// <summary>A shot of ours that crossed the goal line at most two metres beside a post. Not one that was touched on its way, came back, or left between the posts (over the bar: how high it was is not known).</summary>
        internal static Wide Missed(CastMath.Ring ring, bool right, long now)
        {
            if (Struck(ring, right, now) is not { } s) return null; double off = Math.Abs(s.EndY - Mid) - Post; if (off is < .3 or > 2.2) return null;
            double far = 0; for (int i = s.Kicked - 1; i >= 0 && ring.Back(i) is { } l && l.Ms - ring.Back(s.Reached).Ms < 1500; i--)
            {
                if (l.Cut) break;
                double x = Of(l.BallX, CastMath.Length, right), y = Of(l.BallY, CastMath.Width, right); if (x < far - 2) return null; far = Math.Max(far, x);   // it came back: a save, a post, a leg
                if (x < CastMath.Length - .5 && Math.Abs(s.Y + (s.EndY - s.Y) * (x - s.X) / Math.Max(1, CastMath.Length - s.X) - y) > .9) return null;   // not a straight way
            }
            return far < CastMath.Length - .6 ? null : new Wide { No = s.No, Ms = s.Ms, Off = off, Metres = s.Metres, Left = s.EndY < Mid };
        }
        /// <summary>In steps of half a metre: the looks are not finer than that.</summary>
        internal static string Rough(double metres) { double n = Math.Max(.5, Math.Round(metres * 2, MidpointRounding.AwayFromZero) / 2); return n.ToString("0.#", System.Globalization.CultureInfo.InvariantCulture) + "m"; }

        // ---- 41. fewer than they were, and it held ----

        internal sealed class Held { internal int No, Us, Them; internal long Ms; internal bool Back; }   // Back: he was not among those behind the ball, he came from behind

        /// <summary>They came with at least two more than we had behind the ball (our keeper not counted), and one of ours took it off them before a shot. Not after a corner or a free kick.</summary>
        internal static Held Stopped(CastMath.Ring ring, bool right, int keeper)
        {
            if (keeper <= 0 || ring.Back(0) is not { } now || Holder(now, out int who) != 1 || now.No[who] == keeper) return null;
            int won = 0; while (won < 7 && ring.Back(won + 1) is { } l && Joined(l, ring.Back(won)) && Holder(l, out int m) == 1 && l.No[m] == now.No[who]) won++;
            if (won is < 1 or >= 7) return null; Held best = null; HashSet<int> last = null; int run = 0, theirs = 0; long taken = ring.Back(won).Ms;
            for (int i = won + 1; ring.Back(i) is { } l && Joined(l, ring.Back(i - 1)) && taken - l.Ms < 9000; i++)
            {
                int side = Holder(l, out _); if (side == 1) { if (theirs > 0) break; continue; } if (side == 2) theirs++; if (theirs == 0) { if (taken - l.Ms > 2000) return null; continue; }
                double ball = X(l.BallX, right); if (ball < 3 && Math.Abs(l.BallY - Mid) < 8) return null;   // it was at our goal already
                var ours = new HashSet<int>(); int foes = 0; for (int m = 0; m < l.Men; m++) { double x = X(l.X[m], right); if (l.Side[m] == 1 && l.No[m] != keeper && x < ball - .3) ours.Add(l.No[m]); else if (l.Side[m] == 2 && x < ball + 4) foes++; }
                bool outnumbered = ball is > 8 and < 50 && ours.Count is > 0 and <= 3 && foes - ours.Count >= 2 && foes <= 6; if (!outnumbered) { run = 0; continue; }
                if (Still(ring, i)) return null; if (++run < 3 || best != null && foes - ours.Count <= best.Them - best.Us) continue; last = ours; best = new Held { No = now.No[who], Us = ours.Count, Them = foes, Ms = taken };
            }
            if (best == null || theirs < 3) return null; best.Back = !last.Contains(best.No); return Struck(ring, right, now.Ms, 2, 0) is { } s && now.Ms - s.Ms < 9000 ? null : best;
        }

        // ---- 42. who drew them away ----

        internal sealed class Pull { internal int From, To, Men; internal long Ms; internal double X0, Y0, X1, Y1, Room; internal readonly List<Dot> Foes = new(); }   // Hot: around the man who drew them

        /// <summary>One of ours has passed with three of theirs around him, and the man who has it now is free. The places are those of the pass for the first, of the arrival for the second.</summary>
        internal static Pull Drew(CastMath.Ring ring, bool right)
        {
            const double Around = 7, Room = 5; if (ring.Back(0) is not { } now || Holder(now, out int to) != 1) return null; int who = now.No[to], got = 0;
            while (!ring.Back(got).Cut && ring.Back(got + 1) is { } l && Holder(l, out int at) == 1 && l.No[at] == who) if (++got > 6) return null;
            if (got < 1) return null; var end = ring.Back(got);
            for (int i = got + 1; ring.Back(i) is { } l; i++)
            {
                if (!Joined(l, ring.Back(i - 1)) || end.Ms - l.Ms > 3500) return null; int side = Holder(l, out int at); if (side == 0) continue; if (side == 2) return null;
                int row = Row(end, 1, who); if (row < 0) return null;
                var p = new Pull { From = l.No[at], To = who, Ms = end.Ms, X0 = X(l.X[at], right), Y0 = Y(l.Y[at], right), X1 = X(end.X[row], right), Y1 = Y(end.Y[row], right) };
                if (p.X0 < 50 || p.X1 < 58 || Far(p.X0, p.Y0, p.X1, p.Y1) < 9 || p.X1 < p.X0 - 8) return null; end.Nearest(2, end.X[row], end.Y[row], out double room); if (room < Room) return null; p.Room = room;
                foreach (var d in Men(l, 2, right)) { var m = d; m.Hot = Far(m.X, m.Y, p.X0, p.Y0) <= Around; if (m.Hot) p.Men++; p.Foes.Add(m); }
                return p.Men >= 3 ? p : null;
            }
            return null;
        }

        // ---- 44. where the crosses came down ----

        internal struct Landing { internal double X, Y; internal bool Ours; }

        /// <summary>Fed once a look: a ball of ours from the side into their area, and who was at it first. Corners and free kicks do not count, nor what went on to the goal itself.</summary>
        internal sealed class CrossWatch
        {
            private long _kick = -1, _last = -1; internal readonly List<Landing> All = new();
            internal void Clear() { _kick = _last = -1; All.Clear(); }
            internal void Take(CastMath.Ring ring, bool right)
            {
                if (ring.Back(0) is not { } now || now.Ms == _last || ring.Back(1) is not { } l) return; _last = now.Ms;
                double x = X(l.BallX, right), y = Y(l.BallY, right); if (x is < 88 or > 104.5 || Math.Abs(y - Mid) > 20.15 || x > 102.5 && Math.Abs(y - Mid) < 4 || Flies(ring, 1)) return;
                l.Nearest(1, l.BallX, l.BallY, out double mine); l.Nearest(2, l.BallX, l.BallY, out double his); if (Math.Min(mine, his) > Reach) return;
                for (int i = 2; ring.Back(i) is { } k && Joined(k, ring.Back(i - 1)) && l.Ms - k.Ms <= 3000; i++)
                {
                    int side = Holder(k, out _); if (side == 0 || Flies(ring, i)) continue; double kx = X(k.BallX, right), ky = Y(k.BallY, right), far = Far(kx, ky, x, y);
                    if (side == 2 || k.Ms == _kick || kx < 76 || Math.Abs(ky - Mid) < 15 || far < 11 || Math.Abs(ky - y) < 9 || far / ((l.Ms - k.Ms) / 1000d) < 8 || Still(ring, i)) return;
                    _kick = k.Ms; if (All.Count < 40) All.Add(new Landing { X = x, Y = y, Ours = mine <= his }); return;
                }
            }
            /// <summary>0 = the left third of the area, 1 = its middle, 2 = the right; n of them came down there.</summary>
            internal int Most(out int n) { var by = new int[3]; foreach (var one in All) by[Third(one.Y)]++; int at = 0; for (int i = 1; i < 3; i++) if (by[i] > by[at]) at = i; n = by[at]; return at; }
            internal static int Third(double y) => y < Mid - 6.72 ? 0 : y > Mid + 6.72 ? 2 : 1;
        }
    }
}
