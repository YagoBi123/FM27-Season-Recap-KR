using System;
using System.Collections.Generic;

namespace SeasonReview
{
    // cast-scenes-v1 (jacob 12-26 "추천 세 가지 (1~3번)" + "29가지 다"): what else the last seconds of play tell. Read from the same looks as CastPlay; nothing certain = nothing told.
    internal static partial class CastPlay
    {
        private const double Mid = CastMath.Width / 2, Post = 3.66;
        private static bool Joined(CastMath.Look older, CastMath.Look newer) => !newer.Cut && newer.Ms - older.Ms is > 0 and <= 900;   // no cut between them
        private static int Row(CastMath.Look l, int side, int no) { for (int i = 0; i < l.Men; i++) if (l.Side[i] == side && l.No[i] == no) return i; return -1; }

        // ---- 1. a free kick of ours, before it is taken ----

        internal sealed class Kick { internal double BallX, BallY, GoalX, Metres; internal int Wall; }   // places as FM has them: this one is drawn on the grass itself

        /// <summary>The ball lies still in front of their goal, one of ours stands at it, all of theirs keep their distance and at least two of them stand in its way.</summary>
        internal static Kick Placed(CastMath.Ring ring, bool right)
        {
            const int Looks = 6; if (ring.Back(0) is not { } now || ring.Back(Looks - 1) is not { } first || now.Ms - first.Ms > 2600 || !CastMath.Fresh(ring, first.Ms)) return null;
            for (int i = 1; i < Looks; i++) if (Far(now.BallX, now.BallY, ring.Back(i).BallX, ring.Back(i).BallY) > .35) return null;
            double x = X(now.BallX, right), y = Y(now.BallY, right), gone = Far(x, y, CastMath.Length, Mid);
            if (gone is < 16 or > 38 || x > 100 || y is < 3 or > CastMath.Width - 3 || x > 88.5 && Math.Abs(y - Mid) < 20.15) return null;   // a penalty, a corner, a throw-in
            if (now.Nearest(1, now.BallX, now.BallY, out double ours) < 0 || ours > 8 || now.Nearest(2, now.BallX, now.BallY, out double theirs) < 0 || theirs < 7.2) return null;
            int wall = 0;
            for (int i = 0; i < now.Men; i++)
            {
                if (now.Side[i] != 2) continue; double mx = X(now.X[i], right) - x, my = Y(now.Y[i], right) - y, along = (mx * (CastMath.Length - x) + my * (Mid - y)) / gone, off = Math.Abs(mx * (Mid - y) - my * (CastMath.Length - x)) / gone;
                if (along is > 7 and < 12.5 && off < 4.6) wall++;
            }
            return wall >= 2 ? new Kick { BallX = now.BallX, BallY = now.BallY, GoalX = right ? CastMath.Length : 0, Metres = gone, Wall = wall } : null;
        }

        // ---- a shot, and what stood around it ----

        internal sealed class Shot
        {
            internal int No; internal long Ms; internal double X, Y, EndY, Metres, Room, KeeperY = double.NaN; internal bool In, Goal;   // EndY: where it would cross the line; Room: to the nearest of the others; In: between the posts
            internal int Block, Kicked, Reached; internal readonly List<Dot> Foes = new();   // Hot: between the ball and the goal
        }

        // Past a man at full speed and straight on: he stood beside its way and did not touch it.
        private static bool Flies(CastMath.Ring ring, int i)
        {
            if (ring.Back(i + 1) is not { } a || ring.Back(i) is not { } b || ring.Back(i - 1) is not { } c || !Joined(a, b) || !Joined(b, c)) return false;
            double ax = b.BallX - a.BallX, ay = b.BallY - a.BallY, bx = c.BallX - b.BallX, by = c.BallY - b.BallY, one = Math.Sqrt(ax * ax + ay * ay), two = Math.Sqrt(bx * bx + by * by);
            return one > 2.2 && two > 2.2 && (ax * bx + ay * by) / (one * two) > .985;
        }

        /// <summary>Why the last look for a shot found none; for the log.</summary>
        internal static string NoShot = "";

        /// <summary>The last shot of one side (1 = ours), a moment after it came to the goal. Places as that side attacks: to the right.</summary>
        internal static Shot Struck(CastMath.Ring ring, bool right, long now, int side = 1, int wait = 1500)
        {
            if (side == 2) right = !right; Shot No(string why) { NoShot = why; return null; } NoShot = "";
            int Owner(CastMath.Look l, out int m) { int s = Holder(l, out m); return s == 0 ? 0 : s == side ? 1 : 2; }
            bool Near(CastMath.Look l) => X(l.BallX, right) >= 99 && Math.Abs(l.BallY - Mid) <= 12;
            int at = -1; bool goal = false;
            for (int i = 0; ring.Back(i) is { } l && now - l.Ms < 7000; i++)
            {
                if (X(l.BallX, right) >= 103.7 && Math.Abs(l.BallY - Mid) < 4.2) goal = true;
                if (Near(l) && ring.Back(i + 1) is { } before && !Near(before)) { at = i; break; }
            }
            if (at < 0) return No("not near the goal"); if (now - ring.Back(at).Ms < wait) return No("too soon");
            int shot = -1, man = -1;
            for (int i = at + 1; ring.Back(i) is { } l && ring.Back(at).Ms - l.Ms <= 2000; i++) { if (!Joined(l, ring.Back(i - 1))) return No("a cut on its way"); int s = Owner(l, out man); if (s == 0 || Flies(ring, i)) continue; if (s == 2) return No("the other side had it"); shot = i; break; }
            if (shot < 0) return No("nobody had it in the 2 s before");
            var kick = ring.Back(shot); var there = ring.Back(at); double far = Far(kick.BallX, kick.BallY, there.BallX, there.BallY);
            var r = new Shot { No = kick.No[man], Ms = kick.Ms, X = X(kick.BallX, right), Y = Y(kick.BallY, right), Kicked = shot, Reached = at, Goal = goal };
            double pace = far / Math.Max(.2, (there.Ms - kick.Ms) / 1000d); if (r.X is < 65 or > 100 || far < 4 || pace < 11) return No(FormattableString.Invariant($"from {r.X:0}, {far:0.0} m, {pace:0.0} m/s"));
            r.Metres = Far(r.X, r.Y, CastMath.Length, Mid);
            // where the line of the shot meets the goal line; the look furthest forward on its way says it best
            var tip = there; for (int i = at; i >= 0 && ring.Back(i).Ms - there.Ms <= 500 && (i == at || !ring.Back(i).Cut); i--) if (X(ring.Back(i).BallX, right) > X(tip.BallX, right) + .2) tip = ring.Back(i);
            double tx = X(tip.BallX, right), ty = Y(tip.BallY, right); if (tx - r.X < 1) return No("not forward");
            r.EndY = r.Y + (ty - r.Y) * (CastMath.Length - r.X) / (tx - r.X); r.In = Math.Abs(r.EndY - Mid) <= Post + .1;
            int foe = 3 - side, keeper = -1; double deep = 96, room = double.MaxValue;
            for (int i = 0; i < kick.Men; i++) if (kick.Side[i] == foe && X(kick.X[i], right) > deep && Math.Abs(kick.Y[i] - Mid) < 11) { deep = X(kick.X[i], right); keeper = i; }
            for (int i = 0; i < kick.Men; i++)
            {
                if (kick.Side[i] != foe) continue; double mx = X(kick.X[i], right), my = Y(kick.Y[i], right); room = Math.Min(room, Far(mx, my, r.X, r.Y));
                double q = (mx - r.X) / (CastMath.Length - r.X); bool hot = i != keeper && q is > .02 and < 1.02 && my > r.Y + (Mid - Post - r.Y) * q - .8 && my < r.Y + (Mid + Post - r.Y) * q + .8;
                if (hot) r.Block++;
                r.Foes.Add(new Dot { No = kick.No[i], X = mx, Y = my, Hot = hot });
            }
            r.Room = room == double.MaxValue ? 0 : room;
            if (keeper >= 0) { int k = Row(tip, foe, kick.No[keeper]); if (k >= 0) r.KeeperY = Y(tip.Y[k], right); }
            return r;
        }

        /// <summary>shot-why-v1 (PC 12-28: 17 shots, none found): the last looks in one line, the oldest first: ms before now, FM's clock, the ball, who has it, C = a cut.</summary>
        internal static string Tell(CastMath.Ring ring, int most = 16)
        {
            var say = new System.Text.StringBuilder(); if (ring.Back(0) is not { } now) return "no looks";
            for (int i = Math.Min(most, ring.Count) - 1; i >= 0; i--) { var l = ring.Back(i); int s = Holder(l, out int m); say.Append(FormattableString.Invariant($" {l.Ms - now.Ms}/{l.Slice} {l.BallX:0.0},{l.BallY:0.0}{(s == 0 ? "" : (s == 1 ? " us" : " them") + l.No[m])}{(l.Cut ? " C" : "")};")); }
            return say.ToString();
        }

        /// <summary>The ball is close to one of the goals, or was just hit hard: a shot may have been there.</summary>
        internal static bool Hot(CastMath.Ring ring) => ring.Back(0) is { } b && (Math.Min(b.BallX, CastMath.Length - b.BallX) < 7 && Math.Abs(b.BallY - Mid) < 14
            || Math.Min(b.BallX, CastMath.Length - b.BallX) < 32 && !b.Cut && ring.Back(1) is { } a && Far(a.BallX, a.BallY, b.BallX, b.BallY) > 4);

        // ---- 7. the last seconds from above ----

        internal sealed class Reel { internal readonly List<Frame> Frames = new(); internal double Metres; internal int No; internal long Ms; internal string When = ""; }
        internal sealed class Frame { internal double T, BallX, BallY; internal int[] No, Side; internal double[] X, Y; }

        /// <summary>A copy of the looks from some seconds before a shot until just after it came to the goal.</summary>
        internal static Reel Copy(CastMath.Ring ring, bool right, Shot shot, double before = 5)
        {
            int from = shot.Kicked, to = Math.Max(0, shot.Reached - 2); var kick = ring.Back(shot.Kicked);
            while (ring.Back(from + 1) is { } l && Joined(l, ring.Back(from)) && kick.Ms - l.Ms <= before * 1000) from++;
            var r = new Reel { Metres = shot.Metres, No = shot.No, Ms = shot.Ms }; long start = ring.Back(from).Ms; if (kick.Ms - start < 1500) return null;
            for (int i = from; i >= to; i--)
            {
                var l = ring.Back(i); var f = new Frame { T = (l.Ms - start) / 1000d, BallX = X(l.BallX, right), BallY = Y(l.BallY, right), No = new int[l.Men], Side = new int[l.Men], X = new double[l.Men], Y = new double[l.Men] };
                for (int m = 0; m < l.Men; m++) { f.No[m] = l.No[m]; f.Side[m] = l.Side[m]; f.X[m] = X(l.X[m], right); f.Y[m] = Y(l.Y[m], right); }
                r.Frames.Add(f);
            }
            return r;
        }

        // ---- 3. a sprint ----

        internal sealed class Run { internal int No; internal double Metres, Seconds; internal long Ms; internal readonly List<Dot> Way = new(); internal int Speed => (int)Math.Round(Metres / Seconds * 3.6); }

        /// <summary>One of ours has just finished a run of 30 m and more at full speed, not far from the ball. Its time comes from FM's own clock of the match: without that nothing is told.</summary>
        internal static Run Sprint(CastMath.Ring ring, bool right, int keeper = 0)
        {
            if (ring.Back(0) is not { Slice: >= 0 } now || ring.Back(3) is not { } three) return null; Run best = null;
            for (int m = 0; m < now.Men; m++)
            {
                if (now.Side[m] != 1 || now.No[m] == keeper || Far(now.X[m], now.Y[m], now.BallX, now.BallY) > 25) continue; int no = now.No[m];
                double Pace(CastMath.Look a, CastMath.Look b) { int i = Row(a, 1, no), j = Row(b, 1, no); double t = (b.Slice - a.Slice) / 4d; return i < 0 || j < 0 || t <= 0 || a.Slice < 0 || !Joined(a, b) && b.Ms - a.Ms > 1800 ? -1 : Far(a.X[i], a.Y[i], b.X[j], b.Y[j]) / t; }
                if (Pace(three, now) is < 0 or > 4.5) continue;   // he still runs
                int end = 1; while (end < 8 && ring.Back(end + 2) is { } l && Pace(l, ring.Back(end)) is >= 0 and < 5.6) end++;
                int start = end; while (ring.Back(start + 2) is { } l && Joined(ring.Back(start + 1), ring.Back(start)) && Pace(l, ring.Back(start)) is >= 5.6 and < 11) start++;
                if (start - end < 8) continue;
                var a0 = ring.Back(start); var z = ring.Back(end); double way = 0; var run = new Run { No = no, Seconds = (z.Slice - a0.Slice) / 4d, Ms = z.Ms };
                for (int i = start; i >= end; i--)
                {
                    int r = Row(ring.Back(i), 1, no); if (r < 0 || i < start && ring.Back(i).Cut) { way = 0; break; } var d = new Dot { X = X(ring.Back(i).X[r], right), Y = Y(ring.Back(i).Y[r], right) };
                    if (run.Way.Count > 0) way += Far(run.Way[^1].X, run.Way[^1].Y, d.X, d.Y); run.Way.Add(d);
                }
                run.Metres = way; if (way < 30 || run.Seconds < 3 || way / run.Seconds is < 6.2 or > 9.9 || Far(run.Way[0].X, run.Way[0].Y, run.Way[^1].X, run.Way[^1].Y) < way * .8) continue;
                if (best == null || best.Metres < way) best = run;
            }
            return best;
        }

        // ---- 9. men left behind with the ball at the foot ----

        internal sealed class Solo { internal int No; internal long Ms; internal readonly List<Dot> Way = new(), Beaten = new(), Foes = new(); internal readonly List<int> Who = new(); }

        /// <summary>One of ours kept the ball past at least two of theirs, and has just given it away, lost it or stopped. Beaten in the order he passed them, where he did.</summary>
        internal static Solo Past(CastMath.Ring ring, bool right, int least = 2)
        {
            int free = 0, man = -1; while (free < 8 && ring.Back(free) is { } l && !(Holder(l, out man) == 1)) { if (l.Cut) return null; free++; }
            if (ring.Back(free) is not { } last || man < 0 || free == 0) return null;   // he still has it
            int no = last.No[man], from = free, gap = 0;
            for (int i = free + 1; ring.Back(i) is { } l && Joined(l, ring.Back(i - 1)); i++) { int s = Holder(l, out int m); if (s == 1 && l.No[m] == no) { from = i; gap = 0; } else if (s != 0 || ++gap > 2) break; }
            if (from - free < 5) return null;
            var r = new Solo { No = no, Ms = last.Ms }; var ahead = new HashSet<int>();
            for (int i = from; i >= free; i--)
            {
                var l = ring.Back(i); int row = Row(l, 1, no); if (row < 0) continue; double x = X(l.X[row], right), y = Y(l.Y[row], right);
                if (r.Way.Count == 0 || i == free || Far(r.Way[^1].X, r.Way[^1].Y, x, y) > 1.2) r.Way.Add(new Dot { X = x, Y = y });
                for (int m = 0; m < l.Men; m++)
                {
                    if (l.Side[m] != 2) continue; double fx = X(l.X[m], right), fy = Y(l.Y[m], right), d = Far(x, y, fx, fy); int foe = l.No[m];
                    if (fx > x + .4 && d < 4.5) ahead.Add(foe); else if (fx < x - .8 && d < 4.5 && ahead.Remove(foe) && !r.Who.Contains(foe)) { r.Who.Add(foe); r.Beaten.Add(new Dot { X = fx, Y = fy, Hot = true }); }
                }
            }
            if (r.Who.Count < least || r.Way.Count < 3 || r.Way[^1].X - r.Way[0].X < 7) return null;
            for (int m = 0; m < last.Men; m++) if (last.Side[m] == 2 && !r.Who.Contains(last.No[m])) r.Foes.Add(new Dot { X = X(last.X[m], right), Y = Y(last.Y[m], right) });
            return r;
        }

        // ---- 12. won back at once ----

        internal sealed class Back { internal double Seconds, X0, Y0, X, Y, Metres; internal int Men, No; internal long Ms; internal readonly List<Dot> Ours = new(), Foes = new(); }   // X0, Y0: where it was lost; Hot: close to the ball

        /// <summary>We lost the ball and have it again within five seconds, in their half.</summary>
        internal static Back Regain(CastMath.Ring ring, bool right)
        {
            if (ring.Back(1) is not { } one || ring.Back(0).Cut || Holder(ring.Back(0), out _) != 1 || Holder(one, out _) != 1) return null;
            int won = 1, theirs = 0; for (int i = 2; ring.Back(i) is { } l; i++) { if (!Joined(l, ring.Back(i - 1))) return null; int s = Holder(l, out _); if (s == 1) { if (i > 4) return null; won = i; } else if (s == 2) { theirs = i; break; } else if (i > 8) return null; }
            if (theirs == 0) return null;
            int lost = -1, held = 0; for (int i = theirs; ring.Back(i) is { } l; i++) { if (i > theirs && !Joined(l, ring.Back(i - 1))) return null; int s = Holder(l, out _); if (s == 2) held++; else if (s == 1) { lost = i; break; } if (ring.Back(won).Ms - l.Ms > 5600) return null; }
            if (lost < 0 || held < 3 || ring.Back(lost + 1) is not { } had || !Joined(had, ring.Back(lost)) || Holder(had, out _) == 2) return null;   // a ball that jumps from leg to leg was never theirs
            var at = ring.Back(won); double x = X(at.BallX, right), y = Y(at.BallY, right); var b = new Back { X0 = X(ring.Back(lost).BallX, right), Y0 = Y(ring.Back(lost).BallY, right), Seconds = CastMath.Seconds(ring.Back(lost), at), X = x, Y = y, Ms = at.Ms, Metres = Far(x, y, CastMath.Length, Mid) };
            if (x < 56 || b.Seconds is < 1.25 or > 5.4) return null;
            if (Holder(at, out int him) == 1) b.No = at.No[him];
            foreach (var one1 in Men(at, 1, right)) { var d = one1; d.Hot = Far(d.X, d.Y, x, y) < 9; if (d.Hot) b.Men++; b.Ours.Add(d); }
            b.Foes.AddRange(Men(at, 2, right)); return b.Men >= 2 ? b : null;
        }

        // ---- 19. our keeper far off his line ----

        internal sealed class Out { internal double X, Y, Metres; internal long Ms; internal readonly List<Dot> Foes = new(); }

        /// <summary>Our keeper took or cleared the ball outside his area while one of theirs was after it.</summary>
        internal static Out Sweeper(CastMath.Ring ring, bool right, int keeper)
        {
            if (keeper <= 0) return null;
            for (int i = 1; i < 7 && ring.Back(i) is { } l && Joined(l, ring.Back(i - 1)); i++)
            {
                if (Holder(l, out int at) != 1 || l.No[at] != keeper) continue; double x = X(l.X[at], right), y = Y(l.Y[at], right);
                if (x < 17.5 && Math.Abs(y - Mid) < 21 || x > 50) return null;
                l.Nearest(2, l.X[at], l.Y[at], out double near); if (near > 14) return null;
                bool chased = false; for (int j = i + 1; ring.Back(j) is { } b && Joined(b, ring.Back(j - 1)) && l.Ms - b.Ms <= 3500; j++) { int s = Holder(b, out _); if (s == 1 && l.Ms - b.Ms > 400 && !chased && b.No[Math.Max(0, Row(b, 1, keeper))] != keeper) return null; if (s == 2) { chased = true; break; } }
                if (!chased) return null;
                var o = new Out { X = x, Y = y, Ms = l.Ms, Metres = Far(x, y, 0, Mid) }; foreach (var d in Men(l, 2, right)) if (d.X < 56) o.Foes.Add(d); return o;
            }
            return null;
        }

        // ---- 14. how the scorer came there ----

        /// <summary>His places in the seconds before the shot, five of them, the last at the shot. Null = he hardly moved.</summary>
        internal static Run Ghosts(CastMath.Ring ring, bool right, Shot shot, double before = 4.5)
        {
            int from = shot.Kicked; var kick = ring.Back(from); if (Row(kick, 1, shot.No) < 0) return null;
            while (ring.Back(from + 1) is { } l && Joined(l, ring.Back(from)) && kick.Ms - l.Ms <= before * 1000 && Row(l, 1, shot.No) >= 0) from++;
            if (from - shot.Kicked < 6) return null; var r = new Run { No = shot.No, Ms = kick.Ms, Seconds = CastMath.Seconds(ring.Back(from), kick) }; double way = 0; Dot last = default;
            for (int i = from; i >= shot.Kicked; i--) { var l = ring.Back(i); int m = Row(l, 1, shot.No); var d = new Dot { X = X(l.X[m], right), Y = Y(l.Y[m], right) }; if (i < from) way += Far(last.X, last.Y, d.X, d.Y); last = d; }
            for (int n = 0; n < 5; n++) { var l = ring.Back(from - (from - shot.Kicked) * n / 4); int m = Row(l, 1, shot.No); r.Way.Add(new Dot { X = X(l.X[m], right), Y = Y(l.Y[m], right) }); }
            r.Metres = way; return way >= 12 && Far(r.Way[0].X, r.Way[0].Y, r.Way[4].X, r.Way[4].Y) >= 9 ? r : null;
        }

        // ---- 10. how hard the goal was ----

        /// <summary>Our own mark out of 99, from how far it was, how many stood in the way and how seldom FM lets such a shot in (null = not known).</summary>
        internal static int Hard(double metres, int block, double? chance)
        {
            double rare = chance is double q ? 45 * (.35 - Math.Min(.35, q)) : 6; return (int)Math.Round(Math.Clamp(40 + 1.1 * Math.Max(0, metres - 6) + 3.2 * block + rare, 40, 99));
        }
        internal static string HardWord(int mark) => mark >= 90 ? "원더골!" : mark >= 80 ? "정말 어려운 골" : mark >= 70 ? "쉽지 않은 골" : "침착한 골";

        // ---- what goes on while the ball runs ----

        /// <summary>Our spell on the ball: passes in a row and the time in their half. Fed once a look; a cut or their touch ends it.</summary>
        internal sealed class Spell
        {
            private long _last = -1, _half = -1; private int _man, _theirs, _slice;
            internal int Passes; internal double Seconds; internal bool Lost = true;
            internal void Clear() { _last = _half = -1; _man = _theirs = Passes = 0; Seconds = 0; Lost = true; }
            internal void Take(CastMath.Ring ring, bool right)
            {
                if (ring.Back(0) is not { } l || l.Ms == _last) return; bool cut = _last >= 0 && (l.Cut || l.Ms - _last > 1100); _last = l.Ms; if (cut) End();
                int side = Holder(l, out int at);
                if (side == 2) { if (++_theirs >= 2) End(); return; }
                if (side == 1) { _theirs = 0; int no = l.No[at]; if (Lost) { Lost = false; Passes = 0; Seconds = 0; _half = -1; } else if (_man != no) Passes++; _man = no; }
                if (Lost) return;
                double x = X(l.BallX, right); if (x < 54) { _half = -1; Seconds = 0; } else { if (_half < 0) { _half = l.Ms; _slice = l.Slice; } Seconds = _slice >= 0 && l.Slice > _slice ? (l.Slice - _slice) / 4d : (l.Ms - _half) / 1000d; }
            }
            private void End() { Lost = true; _half = -1; _theirs = 0; _man = 0; }   // the figures stay for the card that is going out
        }

        /// <summary>One of ours runs with the ball and one of theirs is behind him.</summary>
        internal sealed class Chase
        {
            private long _last = -1; private double _was; private int _miss;
            internal int No, Foe; internal double Gap, Metres; internal int Turn; internal bool Over = true;   // Turn: 1 = he gets away, -1 = he is being caught
            internal void Clear() { _last = -1; Over = true; Metres = 0; }
            internal void Take(CastMath.Ring ring, bool right)
            {
                if (ring.Back(0) is not { } l || l.Ms == _last || ring.Back(1) is not { } p) return; bool cut = !Joined(p, l); _last = l.Ms; int side = Holder(l, out int at);
                if (cut || side == 2 || side == 1 && !Over && l.No[at] != No) { Over = true; Metres = 0; }
                if (cut || side != 1) { if (side == 0 && !Over && ++_miss > 3) { Over = true; Metres = 0; } return; }
                _miss = 0; int no = l.No[at]; if (no != No) { No = no; Metres = 0; Foe = 0; Over = true; }
                int was = Row(p, 1, no); double t = Math.Max(.1, (l.Ms - p.Ms) / 1000d), step = was < 0 ? 0 : X(l.X[at], right) - X(p.X[was], right); if (step / t < 3.6) { Metres = Math.Max(0, Metres - 1); if (step / t < 1.5) { Over = true; Metres = 0; } return; }
                Metres += step; double x = X(l.X[at], right), near = 9; int foe = 0;
                for (int m = 0; m < l.Men; m++) if (l.Side[m] == 2 && X(l.X[m], right) < x + .6 && Far(l.X[m], l.Y[m], l.X[at], l.Y[at]) is var d && d < near) { near = d; foe = l.No[m]; }
                if (foe == 0) { Over = true; return; }
                Turn = foe != Foe || Over ? 0 : near > _was + .12 ? 1 : near < _was - .12 ? -1 : Turn; Foe = foe; Gap = _was = near; if (Metres >= 14) Over = false;
            }
        }

        /// <summary>Who of ours goes alone at their keeper now; 0 = nobody. Only when two looks in a row say so.</summary>
        internal static int Alone(CastMath.Ring ring, bool right)
        {
            int who = 0; if (ring.Back(0) is not { Cut: false }) return 0;
            for (int i = 0; i < 2; i++)
            {
                if (ring.Back(i) is not { } l || Holder(l, out int at) != 1) return 0; double x = X(l.X[at], right), y = Y(l.Y[at], right); if (x is < 66 or > 99 || Math.Abs(y - Mid) > 22 || i == 1 && l.No[at] != who) return 0; who = l.No[at];
                int front = 0; double keeper = 0; for (int m = 0; m < l.Men; m++) if (l.Side[m] == 2) { double fx = X(l.X[m], right); if (fx > x - .5) { front++; keeper = Math.Max(keeper, fx); } }
                if (front != 1 || keeper < 90) return 0;
            }
            return who;
        }

        // ---- 11. the duel of the day goes on ----

        /// <summary>Our man and theirs from before the kick-off: a point for who goes past the other with the ball or takes it off him.</summary>
        internal sealed class DuelWatch
        {
            internal int Us, Them, Ours, Theirs; private long _last = -1, _held = -1, _front = -1, _rest; private int _holder, _frontOf;
            internal void Clear() { Us = Them = Ours = Theirs = 0; _last = _held = _front = -1; _holder = _frontOf = 0; _rest = 0; }
            /// <summary>True = the score has just changed.</summary>
            internal bool Take(CastMath.Ring ring, bool right)
            {
                if (Us == 0 || Them == 0 || ring.Back(0) is not { } l || l.Ms == _last) return false; bool cut = l.Cut || l.Ms - _last > 1100; _last = l.Ms; if (cut) { _holder = _frontOf = 0; }
                int side = Holder(l, out int at), a = Row(l, 1, Us), b = Row(l, 2, Them); if (side == 0) return false; int now = side == 1 && l.No[at] == Us ? 1 : side == 2 && l.No[at] == Them ? 2 : 0; if (now == 0) { _holder = _frontOf = 0; return false; }
                bool point = false;
                if (_holder != 0 && _holder != now && l.Ms - _held < 1600) point = a >= 0 && b >= 0 && Far(l.X[a], l.Y[a], l.X[b], l.Y[b]) < 5;   // taken off him, not a pass that went astray
                else if (a >= 0 && b >= 0 && Far(l.X[a], l.Y[a], l.X[b], l.Y[b]) is var d)
                {
                    double lead = (X(l.X[a], right) - X(l.X[b], right)); bool past = lead > 1.2;   // ours attack to the right, theirs to the left: past the other means the same order for both
                    bool before = lead < -.4; if (before && d < 4) { _frontOf = now; _front = l.Ms; } else if (past && _frontOf == now && l.Ms - _front < 2500 && d < 6) { point = true; _frontOf = 0; }
                }
                _holder = now; _held = l.Ms; if (!point || l.Ms < _rest) return false; _rest = l.Ms + 4000; if (now == 1) Ours++; else Theirs++; return true;
            }
        }
    }
}
