using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>grass-cast-v1, the test in a real match (jacob 12-28 "근데 테스트에서 제대로 나오는지는 확인해"): each graphic of the pitch once, made of the men who stand round the ball now, so that all can be looked at in one half.
    /// What it says is made up; only config/yagobi-grass.txt with the word test starts it. Places as our side attacks: to the right.</summary>
    internal static class CastTrial
    {
        internal const int Count = 19;

        internal static CastScene Make(int at, CastMath.Look l, bool right) { var scene = Of(at, l, right); if (scene != null) scene.Trial = true; return scene; }

        private static CastScene Of(int at, CastMath.Look l, bool right)
        {
            double X(double x) => right ? x : CastMath.Length - x; double Y(double y) => right ? y : CastMath.Width - y;
            double bx = Math.Clamp(X(l.BallX), 14, 96), by = Math.Clamp(Y(l.BallY), 10, 58); const string When = "시험";
            List<CastPlay.Dot> Near(int side)
            {
                var all = new List<CastPlay.Dot>(); for (int i = 0; i < l.Men; i++) if (l.Side[i] == side) all.Add(new CastPlay.Dot { No = l.No[i], X = X(l.X[i]), Y = Y(l.Y[i]), Hot = true });
                all.Sort((a, b) => (Math.Abs(a.X - bx) + Math.Abs(a.Y - by)).CompareTo(Math.Abs(b.X - bx) + Math.Abs(b.Y - by))); return all;
            }
            var us = Near(1); var them = Near(2); if (us.Count < 4 || them.Count < 5) return null; var a = us[0]; var b = us[1]; var c = us[2];
            CastPlay.Dot D(double x, double y, int no = 0) => new() { No = no, X = Math.Clamp(x, 2, 103), Y = Math.Clamp(y, 2, 66) }; double Far(double x, double y, double u, double v) => Math.Sqrt((x - u) * (x - u) + (y - v) * (y - v));
            CastPlay.Shot Shot(CastPlay.Dot who, int block) { var s = new CastPlay.Shot { No = who.No, X = who.X, Y = who.Y, Metres = Far(who.X, who.Y, 105, 34), Room = Math.Clamp(Far(who.X, who.Y, them[0].X, them[0].Y), 3, 9), Block = block, EndY = 34 }; for (int i = 0; i < block; i++) s.Foes.Add(them[i]); return s; }
            string Name(CastPlay.Dot d) => d.No + "번"; bool near = bx > 62;   // near: their goal is in the picture as well
            switch (at)
            {
                case 0: return new CastDir { Shares = new[] { 43, 17, 40 }, When = When };
                case 1: { var t = new CastTail { From = Name(a), To = Name(b), Metres = (int)Math.Round(Far(bx, by, b.X, b.Y)) }; t.Way.Add((l.BallX, l.BallY)); t.Way.Add(right ? (b.X, b.Y) : (CastMath.Length - b.X, CastMath.Width - b.Y)); return t; }
                case 2: return new CastBack { When = When, S = new CastPlay.Back { Seconds = 3, X0 = Math.Max(4, bx - 9), Y0 = by, X = bx, Y = Math.Clamp(by + 6, 4, 64), Metres = 40 } };
                case 3: { var p = new CastPlay.Pass { From = a.No, To = b.No, Beaten = 3, X0 = a.X, Y0 = a.Y, X1 = b.X, Y1 = b.Y, Metres = 20 }; p.Foes.AddRange(them.GetRange(0, 3)); return new CastOver { Pass = p, From = Name(a), To = Name(b), When = When }; }
                case 4: { if (!near) return null; var w = new CastPlay.Break { Seconds = 8, Metres = 40 }; w.Way.AddRange(new[] { D(bx - 14, by + 9), D(bx - 6, by - 6), D(bx, by) }); return new CastCount { S = w, When = When }; }
                case 5: { if (!near) return null; double gx = right ? 105 : 0; var g = new CastMath.GoalPath { GoalX = gx, GoalY = 34, Seconds = 7 }; var scene = new CastPath { Path = g }; foreach (var d in new[] { D(bx - 12, by + 9), D(bx - 4, by - 8), D(bx, by) }) { double x = X(d.X), y = Y(d.Y); g.Touches.Add(new CastMath.Touch { X = x, Y = y, ToX = x, ToY = y }); scene.Names.Add(""); scene.Faces.Add(null); } return scene; }
                case 6: { var r = new CastPlay.Run { No = a.No, Metres = 23, Seconds = 4 }; for (int i = 0; i < 5; i++) r.Way.Add(D(bx - 18 + i * 4.5, by + 8 - i * 2)); return new CastGhost { S = r, Name = Name(a), When = When }; }
                case 7: { var r = new CastPlay.Run { No = a.No, Metres = 31, Seconds = 4 }; for (int i = 0; i < 6; i++) r.Way.Add(D(a.X - 20 + i * 4, a.Y + 6 - i * 1.2)); return new CastSprint { S = r, Name = Name(a), When = When }; }
                case 8: { var s = new CastPlay.Solo { No = a.No }; s.Way.AddRange(new[] { D(a.X - 12, a.Y + 3), D(a.X - 8, a.Y + 1), D(a.X - 4, a.Y + 3), a }); s.Who.AddRange(new[] { them[0].No, them[1].No }); s.Beaten.AddRange(them.GetRange(0, 2)); return new CastDribble { S = s, Name = Name(a), When = When }; }
                case 9: { var p = new CastPlay.Pull { From = a.No, To = b.No, Men = 3, X0 = a.X, Y0 = a.Y, X1 = b.X, Y1 = b.Y, Room = 5 }; p.Foes.AddRange(them.GetRange(0, 3)); return new CastPull { S = p, Name = Name(a), To = Name(b), When = When }; }
                case 10: return new CastOpen { S = Shot(c, 0), Name = Name(c), When = When };
                case 11: return new CastChase { No = a.No, Name = Name(a), Foe = them[0].No.ToString(System.Globalization.CultureInfo.InvariantCulture), Gap = 2, Turn = -1 };
                case 12: { double from = Math.Clamp(bx - 12, 4, 80), low = by < 34 ? 1 : 45; var m = new CastPlay.More { Left = by < 34, Ball = true, Us = 4, Them = 2, From = from, To = from + 24, Low = low, High = low + 22 }; foreach (var one in them) if (one.X > m.From && one.X < m.To && one.Y > m.Low && one.Y < m.High) m.Foes.Add(one); return new CastMore { S = m, When = When }; }
                case 13: return near ? new CastWall { S = Shot(a, 3), Name = Name(a), When = When } : null;
                case 14: { if (!near) return null; var t = new CastPlay.Tries { No = a.No }; for (int i = 0; i < 4; i++) t.All.Add(new CastPlay.Try { X = 84 + i * 4, Y = 46 - i * 6, EndX = 105, EndY = 40 - i * 3, Result = i == 3 ? 'g' : 's' }); return new CastBat { S = t, Name = Name(a), When = When }; }
                case 15: { if (!near) return null; var all = new List<CastPlay.Landing>(); foreach (var (x, y) in new[] { (96d, 24d), (92, 19), (98, 20), (94, 33), (91, 38), (97, 44), (101, 25) }) all.Add(new CastPlay.Landing { X = x, Y = y }); return new CastCross { S = all, Third = 0, Most = 4, When = When, Late = true }; }
                case 16: return near ? new CastFree { S = new CastPlay.Kick { BallX = l.BallX, BallY = l.BallY, GoalX = right ? 105 : 0, Metres = Far(bx, by, 105, 34), Wall = 4 } } : null;
                case 17: { if (bx < 54) return null; var line = new CastPlay.Line { No = a.No, Last = Math.Max(4, a.X - 2), X = a.X, Y = a.Y, Metres = 2 }; line.Foes.Add(D(line.Last, a.Y > 34 ? a.Y - 9 : a.Y + 9)); return new CastOffside { S = line, Name = Name(a), When = When }; }
                case 18: return bx < 40 ? new CastKeeper { S = new CastPlay.Out { X = Math.Max(19, bx - 4), Y = by, Metres = 25 }, Name = Name(a), When = When } : null;
                default: return null;
            }
        }
    }
}
