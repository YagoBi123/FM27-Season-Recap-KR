using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    // cast-tactic-v1 (jacob 12-26 "경기중 라리가식 전술오버레이 시안 더 가져와바", card "추천 다섯 가지"): what the tactical graphics tell, read from the looks that are kept
    // anyway (CastMath.Ring), the positions in FM's match rows and the totals of the match. System only. Nothing certain = nothing told.
    // Places come out as CastPitch has them: metres, ours attack to the right, our left side at y = 0.
    internal static partial class CastPlay
    {
        private const double Reach = 2.2, Clear = .25;

        internal struct Dot { internal int No; internal double X, Y; internal bool Hot; }

        /// <summary>1 = one of ours has the ball, 2 = one of theirs, 0 = nobody or not certain; at = his row in the look.</summary>
        private static int Holder(CastMath.Look l, out int at)
        {
            int us = l.Nearest(1, l.BallX, l.BallY, out double mine), them = l.Nearest(2, l.BallX, l.BallY, out double his); at = -1;
            if (us >= 0 && mine <= Reach && mine + Clear <= his) { at = us; return 1; }
            if (them >= 0 && his <= Reach && his + Clear <= mine) { at = them; return 2; }
            return 0;
        }

        private static double X(double x, bool right) => right ? x : CastMath.Length - x;
        private static double Y(double y, bool right) => right ? y : CastMath.Width - y;
        private static double Far(double ax, double ay, double bx, double by) => Math.Sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));
        private static List<Dot> Men(CastMath.Look l, int side, bool right)
        {
            var men = new List<Dot>(); for (int i = 0; i < l.Men; i++) if (l.Side[i] == side) men.Add(new Dot { No = l.No[i], X = X(l.X[i], right), Y = Y(l.Y[i], right) });
            return men;
        }

        // ---- 1. one pass that leaves opponents behind ----

        internal sealed class Pass { internal int From, To, Beaten; internal double X0, Y0, X1, Y1, Metres; internal long Ms; internal readonly List<Dot> Foes = new(); }   // Hot: left behind by it

        /// <summary>A forward pass that has just been taken by another man of ours. Beaten = opponents who stood in front of the ball when it was played and behind it when it arrived.</summary>
        internal static Pass Over(CastMath.Ring ring, bool right, int least = 3)
        {
            if (ring.Back(0) is not { } now || Holder(now, out int to) != 1) return null;
            int who = now.No[to], got = 0;
            while (!ring.Back(got).Cut && ring.Back(got + 1) is { } l && Holder(l, out int at) == 1 && l.No[at] == who) if (++got > 6) return null;   // he has had it for a while: it was told, or was nothing
            if (got < 1) return null;                                                                                        // one look can be a ball that only passes him
            var end = ring.Back(got);
            for (int i = got + 1; ring.Back(i) is { } l; i++)
            {
                if (end.Ms - l.Ms > 4500 || !Joined(l, ring.Back(i - 1))) return null;
                int side = Holder(l, out int at); if (side == 0) continue; if (side == 2) return null;
                var p = new Pass { From = l.No[at], To = who, X0 = X(l.BallX, right), Y0 = Y(l.BallY, right), X1 = X(end.BallX, right), Y1 = Y(end.BallY, right), Ms = end.Ms };
                p.Metres = Far(p.X0, p.Y0, p.X1, p.Y1);
                if (p.X1 - p.X0 < 10 || p.X1 < 45) return null;   // a goal kick to the half-way line beats six men and says nothing
                for (int m = 0; m < end.Men; m++)
                {
                    if (end.Side[m] != 2) continue;
                    double x = X(end.X[m], right); bool behind = false;
                    if (x < p.X1 - .5) for (int n = 0; n < l.Men; n++) if (l.Side[n] == 2 && l.No[n] == end.No[m]) { behind = X(l.X[n], right) > p.X0 + .5; break; }
                    if (behind) p.Beaten++;
                    p.Foes.Add(new Dot { No = end.No[m], X = x, Y = Y(end.Y[m], right), Hot = behind });
                }
                return p.Beaten >= least ? p : null;
            }
            return null;
        }

        // ---- 2. more of ours than of theirs on one side ----

        internal sealed class More { internal bool Left, Ball; internal int Us, Them; internal double From, To, Low, High; internal readonly List<Dot> Ours = new(), Foes = new(); }   // Hot: inside the field

        /// <summary>While we have the ball in their half: one side of it where at least two more of ours than of theirs stand, for a second and more.</summary>
        internal static More Free(CastMath.Ring ring, bool right)
        {
            const int Looks = 5; const double Third = CastMath.Width / 3;
            if (ring.Back(Looks - 1) is not { } first || ring.Back(0) is not { } now || now.Ms - first.Ms > 2200) return null;
            double ball = X(now.BallX, right), high = Y(now.BallY, right); if (ball < 50 || ball > 98 || Holder(first, out _) == 2) return null;
            bool ours = false; for (int i = 0; i < Looks; i++) { int side = Holder(ring.Back(i), out _); if (side == 2 || i < Looks - 1 && ring.Back(i).Cut) return null; ours |= side == 1; }
            if (!ours) return null;
            double from = Math.Clamp(ball - 8, 54, 72), to = Math.Min(103, from + 32); More best = null;
            foreach (bool left in new[] { true, false })
            {
                double low = left ? 0 : 2 * Third, top = left ? Third : CastMath.Width; int us = 0, them = 0; bool holds = true;
                for (int i = Looks - 1; i >= 0 && holds; i--)
                {
                    var l = ring.Back(i); us = them = 0;
                    for (int m = 0; m < l.Men; m++) if (X(l.X[m], right) is var x && Y(l.Y[m], right) is var y && x >= from && x <= to && y >= low - .5 && y <= top + .5) { if (l.Side[m] == 1) us++; else if (l.Side[m] == 2) them++; }
                    holds = us >= 3 && us - them >= 2;
                }
                if (!holds || best != null && best.Us - best.Them >= us - them) continue;
                best = new More { Left = left, Ball = high >= low - 4 && high <= top + 4, Us = us, Them = them, From = from, To = to, Low = low, High = top };
            }
            if (best == null) return null;
            foreach (int side in new[] { 1, 2 }) foreach (var one in Men(now, side, right)) { var d = one; d.Hot = d.X >= best.From && d.X <= best.To && d.Y >= best.Low - .5 && d.Y <= best.High + .5; (side == 1 ? best.Ours : best.Foes).Add(d); }
            return best;
        }

        // ---- 3. from the ball won to the shot ----

        internal sealed class Penalty { internal bool Ours; internal int Kicker, Keeper; internal long Ms; }

        /// <summary>penalty-card-v1: the ball lies on the penalty spot, one man stands behind it, the keeper is on his line and the box is empty but for them.
        /// The same places say it in every camera and in FM's own order of things, so no word of FM has to be read.</summary>
        internal static Penalty Spot(CastMath.Ring ring)
        {
            if (ring.Back(0) is not { } now) return null;
            bool high = now.BallX > CastMath.Length / 2; double spot = high ? CastMath.Length - 11 : 11, mid = CastMath.Width / 2, line = high ? CastMath.Length : 0;
            for (int i = 0; ; i++)   // it has lain there for half a second
            {
                if (ring.Back(i) is not { } l || Far(l.BallX, l.BallY, spot, mid) > 1.1 || i > 0 && ring.Back(i - 1).Cut) return null;
                if (now.Ms - l.Ms >= 500) break;
            }
            int man = -1, keeper = -1, inside = 0; double near = 14, back = 3;
            for (int m = 0; m < now.Men; m++)
            {
                double fromLine = Math.Abs(now.X[m] - line), side = Math.Abs(now.Y[m] - mid), far = Far(now.X[m], now.Y[m], spot, mid);
                if (fromLine < back && side < 4.5) { back = fromLine; keeper = m; continue; }
                if (fromLine < 16 && side < 19.6) inside++;
                if (far < near && fromLine > 10 && side < 9) { near = far; man = m; }
            }
            if (man < 0 || keeper < 0 || inside > 1 || now.Side[man] == 0 || now.Side[man] == now.Side[keeper]) return null;
            return new Penalty { Ours = now.Side[man] == 1, Kicker = now.No[man], Keeper = now.No[keeper], Ms = now.Ms };
        }

        /// <summary>It has been taken: the ball is off the spot.</summary>
        internal static bool Kicked(CastMath.Ring ring) => ring.Back(0) is not { } l || Math.Min(Far(l.BallX, l.BallY, 11, CastMath.Width / 2), Far(l.BallX, l.BallY, CastMath.Length - 11, CastMath.Width / 2)) > 1.6;

        internal sealed class Break { internal double Seconds, Metres, Run; internal int Shooter; internal long Ms; internal readonly List<Dot> Way = new(), Foes = new(); }   // Way: the corners of the ball's way, the shot last; Run: how far it went in all

        /// <summary>The corners of a way: what lies nearer than off to a straight line between two of them is left out.</summary>
        private static void Plain(List<Dot> all, int from, int to, double off, List<Dot> into)
        {
            if (into.Count == 0) into.Add(all[from]); int at = -1; double most = off, len = Far(all[from].X, all[from].Y, all[to].X, all[to].Y);
            for (int i = from + 1; i < to; i++)
            {
                double d = len < .1 ? Far(all[i].X, all[i].Y, all[from].X, all[from].Y) : Math.Abs((all[to].X - all[from].X) * (all[i].Y - all[from].Y) - (all[to].Y - all[from].Y) * (all[i].X - all[from].X)) / len;
                if (d > most) { most = d; at = i; }
            }
            if (at < 0) { into.Add(all[to]); return; }
            Plain(all, from, at, off, into); Plain(all, at, to, off, into);
        }

        /// <summary>We won the ball and shot within ten seconds, at least 25 m further forward. Told a moment after the shot; one that went in is told as a goal instead.</summary>
        internal static Break Counter(CastMath.Ring ring, bool right, long now)
        {
            bool Near(CastMath.Look l) => X(l.BallX, right) >= 99 && Math.Abs(l.BallY - CastMath.Width / 2) <= 12;
            int at = -1;
            for (int i = 0; ring.Back(i) is { } l && now - l.Ms < 7000; i++)
            {
                if (X(l.BallX, right) >= 103.7 && Math.Abs(l.BallY - CastMath.Width / 2) < 4.2) return null;   // in the net, or as good as
                if (Near(l) && ring.Back(i + 1) is { } before && !Near(before)) { at = i; break; }
            }
            if (at < 0 || now - ring.Back(at).Ms < 1500 || !CastMath.Fresh(ring, ring.Back(at).Ms)) return null;
            int shot = -1, man = -1;
            for (int i = at + 1; ring.Back(i) is { } l && ring.Back(at).Ms - l.Ms <= 2000; i++) { if (!Joined(l, ring.Back(i - 1))) return null; int side = Holder(l, out man); if (side == 2) return null; if (side == 1) { shot = i; break; } }
            if (shot < 0) return null;
            var kick = ring.Back(shot); var there = ring.Back(at); double sx = X(kick.BallX, right), sy = Y(kick.BallY, right), far = Far(kick.BallX, kick.BallY, there.BallX, there.BallY);
            if (sx < 65 || sx > 99 || far < 5 || far / Math.Max(.2, (there.Ms - kick.Ms) / 1000d) < 11) return null;   // slower than this was a cross that ran out, or a dribble
            int start = shot, theirs = 0; bool won = false;
            for (int i = shot + 1; ring.Back(i) is { } l; i++)
            {
                if (!Joined(l, ring.Back(i - 1)) || kick.Ms - ring.Back(start).Ms > 10000) return null;   // another moment of the match lies between, or it took too long
                int side = Holder(l, out _); if (side == 2) { if (++theirs >= 2) { won = true; break; } continue; }
                if (side == 1) { theirs = 0; start = i; }
            }
            if (!won) return null;
            var first = ring.Back(start); double fx = X(first.BallX, right);
            var b = new Break { Seconds = CastMath.Seconds(first, kick), Metres = sx - fx, Shooter = kick.No[man], Ms = kick.Ms };
            if (b.Seconds > 10 || b.Seconds < 2 || b.Metres < 25) return null;
            if (ring.Back(start - 4) is { } soon && Far(first.BallX, first.BallY, soon.BallX, soon.BallY) < .8) return null;   // a ball that lies still is a free kick, not a ball won
            var all = new List<Dot>(); double top = fx;
            for (int i = start; i >= shot; i--)
            {
                var l = ring.Back(i); double x = X(l.BallX, right), y = Y(l.BallY, right); top = Math.Max(top, x);
                if (y is < .1 or > CastMath.Width - .1 || top - x > 12) return null;   // it went out, or back a long way: not straight to the shot
                if (all.Count > 0) b.Run += Far(all[^1].X, all[^1].Y, x, y); all.Add(new Dot { X = x, Y = y });
            }
            if (b.Run > 1.7 * Far(fx, all[0].Y, sx, sy) + 6 || b.Run / b.Seconds > 25) return null;   // round about, or faster than a ball goes from man to man
            Plain(all, 0, all.Count - 1, 2.5, b.Way);
            b.Foes.AddRange(Men(kick, 2, right));
            return b;
        }

        // ---- 4. another formation ----

        internal struct Seat { internal double X0, Y0, X1, Y1; }   // before and after

        /// <summary>One side's eleven as FM's match rows have them. Another shape counts once it has stood for a while: a look at another moment of play, or a man on his way off, is no change.</summary>
        internal sealed class ShapeWatch
        {
            private const long Hold = 45000;
            private List<(int No, string Place)> _was, _new; private string _shape, _next; private long _since; private int _sinceMin;
            internal string From, To; internal int Minute; internal readonly List<Seat> Seats = new();
            internal void Clear() { _was = _new = null; _shape = _next = From = To = null; Seats.Clear(); }

            /// <summary>True = the shape has changed: From, To, Minute and Seats say how. Seats lie as that side plays: from its own goal and from its left.</summary>
            internal bool Take(List<(int No, string Place)> men, int minute, long now)
            {
                if (men == null || men.Count != 11 || CastMath.Formation(men.ConvertAll(m => m.Place)) is not { } shape) return false;
                if (_shape == null || shape == _shape) { _shape = shape; _was = men; _next = null; return false; }
                if (shape != _next) { _next = shape; _since = now; _sinceMin = minute; }
                _new = men;
                if (now - _since < Hold || minute - _sinceMin < 2) return false;
                From = _shape; To = shape; Minute = _sinceMin; Pair(); _shape = shape; _was = men; _next = null;
                return true;
            }

            // Every man goes from his old seat to his new one; who came on takes the seat of the nearest man who is gone.
            private void Pair()
            {
                Seats.Clear(); var a = CastMath.Seats(_was.ConvertAll(m => m.Place)); var b = CastMath.Seats(_new.ConvertAll(m => m.Place)); var free = new List<int>(); for (int i = 0; i < 11; i++) if (!_new.Exists(m => m.No == _was[i].No)) free.Add(i);
                for (int i = 0; i < 11; i++)
                {
                    int old = _was.FindIndex(m => m.No == _new[i].No);
                    if (old < 0) { double near = double.MaxValue; foreach (int f in free) if (Far(a[f].Deep, a[f].Side, b[i].Deep, b[i].Side) is var d && d < near) { near = d; old = f; } free.Remove(old); }
                    if (old < 0) old = i;
                    Seats.Add(new Seat { X0 = a[old].Deep, Y0 = a[old].Side, X1 = b[i].Deep, Y1 = b[i].Side });
                }
            }
        }

        // ---- 5. ten minutes after a change of ours ----

        internal sealed class After { internal string Title; internal double Xg0, Xg1, Against0, Against1; internal double? Shots0, Shots1; }

        internal sealed class AfterWatch
        {
            internal const int Span = 10;
            private int _at = -1, _rank; private string _to = "";
            internal void Clear() => _at = -1;

            /// <summary>rank: 3 = how we play (to = its name), 2 = the formation, 1 = anything else. A newer change starts the ten minutes again.</summary>
            internal void Note(int minute, int rank, string to) { if (_at >= 0 && minute - _at <= 2 && minute >= _at && rank < _rank) return; _at = minute; _rank = rank; _to = to ?? ""; }

            /// <summary>Once, when the ten minutes are over. Null = not yet, not known, or nothing happened before and after.</summary>
            internal After Take(int minute, FlowBook book)
            {
                if (_at < 0 || minute < _at + Span) return null;
                int at = _at; _at = -1;
                if (at < Span || minute > at + Span + 2 || !book.Since(at, out var late) || !book.Since(at - Span, out var all)) return null;
                var r = new After { Title = Title(_rank, _to), Xg1 = late.Xu, Xg0 = Math.Max(0, all.Xu - late.Xu), Against1 = late.Xt, Against0 = Math.Max(0, all.Xt - late.Xt), Shots1 = late.Su, Shots0 = all.Su is double s && late.Su is double l && s >= l ? s - l : null };
                if (r.Shots0 == null || r.Shots1 == null) r.Shots0 = r.Shots1 = null;
                return (r.Shots0 ?? 0) + (r.Shots1 ?? 0) + r.Xg0 + r.Xg1 > .02 ? r : null;
            }

            internal static string Title(int rank, string to) => rank == 1 || to.Length == 0 ? "전술 바꾼 뒤 10분" : to + Ro(to) + " 바꾼 뒤 10분";
        }

        /// <summary>로 or 으로.</summary>
        internal static string Ro(string word)
        {
            char c = word.Length > 0 ? word[^1] : 'a'; if (c is >= '가' and <= '힣') return (c - '가') % 28 is 0 or 8 ? "로" : "으로";
            return c is '0' or '3' or '6' ? "으로" : "로";
        }

        /// <summary>"4-2-3-1" out of FM's name of a formation; "" = none in it.</summary>
        internal static string Digits(string text) => Regex.Match(text ?? "", @"(?<!\d)[1-9](?:\s*[-–]\s*[1-9]){1,5}(?!\d)") is { Success: true } m ? Regex.Replace(m.Value, @"\s", "").Replace('–', '-') : "";

        /// <summary>FM's own Korean names of how a side plays; "" = not known.</summary>
        internal static string Mind(string text)
        {
            string s = Regex.Replace(text ?? "", @"\s", "").ToLower(CultureInfo.InvariantCulture);
            return s switch { "verydefensive" => "극단적 수비형", "defensive" => "수비형", "cautious" => "신중형", "balanced" => "일반형", "positive" => "지배형", "attacking" => "공격형", "veryattacking" => "극단적 공격형",
                _ => s.Length is > 1 and < 10 && Regex.IsMatch(text, "^[가-힣 ]+$") ? text.Trim() : "" };
        }
    }
}
