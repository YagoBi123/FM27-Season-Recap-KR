using System;
using System.Collections.Generic;
using System.Globalization;
using static SeasonReview.CastInk;

namespace SeasonReview
{
    /// <summary>grass-cast-v1: how each graphic with a place lies on the pitch (CastTurf), and the short line at the bottom left that says what it is. Mockup he picked: grass-cast-1228.
    /// White = the scene, the clear colour of the look = who or what it is about. What stands on a man goes with him; what is a place stays.</summary>
    internal static class CastLay
    {
        private const int W = CastTurf.White; private const double Mid = CastMath.Width / 2, End = CastMath.Length, Post = 3.66;

        /// <summary>The places that must be in the picture for it to be understood, as the scene has them. Null = this one is a card.</summary>
        internal static List<(double X, double Y)> Marks(CastScene scene)
        {
            var all = new List<(double, double)>(); void Dots(IEnumerable<CastPlay.Dot> men) { foreach (var m in men) if (m.Hot) all.Add((m.X, m.Y)); }
            switch (scene)
            {
                case CastDir: break;
                case CastTail s: if (s.Way.Count < 2) return null; all.Add(s.Way[0]); all.Add(s.Way[^1]); break;
                case CastBack s: all.Add((s.S.X, s.S.Y)); break;
                case CastOver s: all.Add((s.Pass.X0, s.Pass.Y0)); all.Add((s.Pass.X1, s.Pass.Y1)); break;
                case CastCount s: all.Add((s.S.Way[0].X, s.S.Way[0].Y)); all.Add((s.S.Way[^1].X, s.S.Way[^1].Y)); break;
                case CastPath s: foreach (var p in s.Path.Touches) all.Add((p.ToX, p.ToY)); all.Add((s.Path.GoalX, s.Path.GoalY)); break;
                case CastGhost s: foreach (var p in s.S.Way) all.Add((p.X, p.Y)); break;
                case CastSprint s: all.Add((s.S.Way[^1].X, s.S.Way[^1].Y)); all.Add((s.S.Way[s.S.Way.Count / 2].X, s.S.Way[s.S.Way.Count / 2].Y)); break;
                case CastDribble s: all.Add((s.S.Way[^1].X, s.S.Way[^1].Y)); Dots(s.S.Beaten); break;
                case CastPull s: all.Add((s.S.X0, s.S.Y0)); all.Add((s.S.X1, s.S.Y1)); break;
                case CastOpen s: all.Add((s.S.X, s.S.Y)); break;
                case CastWall s: all.Add((s.S.X, s.S.Y)); all.Add((End, Mid)); break;
                case CastMore s: all.Add((s.S.From, (s.S.Low + s.S.High) / 2)); all.Add((s.S.To, (s.S.Low + s.S.High) / 2)); break;
                case CastBat s: if (s.S.All.Count == 0) return null; foreach (var p in s.S.All) all.Add((p.X, p.Y)); all.Add((End, Mid)); break;
                case CastCross: all.Add((88.5, Mid)); all.Add((100, Mid)); break;
                case CastFree s: all.Add((s.S.BallX, s.S.BallY)); all.Add((s.S.GoalX, Mid)); break;
                case CastOffside s: all.Add((s.S.X, s.S.Y)); break;
                case CastKeeper s: all.Add((s.S.X, s.S.Y)); all.Add((s.S.X * .45, Mid + (s.S.Y - Mid) * .45)); break;   // and most of the way he came
                case CastChase: break;
                default: return null;
            }
            return all;
        }

        /// <summary>Whether it can be shown on the pitch now. where: what keeps it off.</summary>
        internal static bool Fits(CastScene scene, CastTurf g, ICastEye eye, out string why)
        {
            why = "no place on the pitch"; if (!eye.Ready || Marks(scene) is not { } marks) { if (!eye.Ready) why = "the camera is not followed"; return false; }
            g.Begin(scene.Flip, eye); why = "out of the picture";
            if (scene is CastDir dir) { dir.At = double.NaN; double best = 1e9; for (double x = 24; x <= 74; x += 2) { bool all = true; float mid = 0; foreach (var (a, b) in new[] { (-8d, 12d), (34d, 12d), (-8d, 56d), (34d, 56d), (12d, 34d) }) { all &= g.See(x + a, b, out float u, out float v) && u > 30 && u < g.Wide - 256 && v > 96 && v < g.High - 228; mid = u; } if (all && Math.Abs(mid - g.Wide * .44) < best) { best = Math.Abs(mid - g.Wide * .44); dir.At = x; } } return !double.IsNaN(dir.At); }
            if (scene is CastChase chase) return g.Live(1, chase.No, out double cx, out double cy) && g.Live(2, Number(chase.Foe), out _, out _) && Seen(g, cx, cy);
            // Seen flat from behind, or a man from close by: neither is a pitch to draw on.
            var (mx, my) = marks[0]; if (!g.See(mx, my, out float mu, out float mv) || !g.See(mx + 1, my, out float au, out float av) || !g.See(mx, my + 1, out float bu, out float bv)) return false;
            double size = Math.Abs((au - mu) * (bv - mv) - (bu - mu) * (av - mv)); if (size is < 9 or > 900) { why = "the camera stands too " + (size < 9 ? "low or far" : "near"); return false; }
            int seen = 0; double middle = 0; foreach (var (x, y) in marks) { if (Seen(g, x, y)) seen++; if (g.See(x, y, out float pu, out _)) middle += pu / marks.Count; }
            if (middle < g.Wide * .1 || middle > g.Wide * .86) return false;   // most of it would hang over the edge
            return seen > 0 && seen >= marks.Count * .7;
        }
        /// <summary>It has gone out of the picture: half of its places can no longer be seen.</summary>
        internal static bool Gone(CastScene scene, CastTurf g)
        {
            if (scene is CastFree or CastChase or CastDir || Marks(scene) is not { Count: > 0 } marks) return false; int seen = 0; foreach (var (x, y) in marks) if (g.See(x, y, out float u, out float v) && u > 0 && u < g.Wide && v > 40 && v < g.High - 18) seen++; return seen * 2 < marks.Count;
        }
        private static bool Seen(CastTurf g, double x, double y) => g.See(x, y, out float u, out float v) && !g.Under(u, v) && u > 24 && u < g.Wide - 126 && v > 84 && v < g.High - 178;
        private static int Number(string s) => int.TryParse(s, NumberStyles.Integer, CultureInfo.InvariantCulture, out int n) ? n : 0;
        private static string N(int n) => n.ToString(CultureInfo.InvariantCulture);
        private static string M(double metres) => Math.Round(metres).ToString("0", CultureInfo.InvariantCulture) + "m";
        private static string One(double metres) => metres.ToString("0.0", CultureInfo.InvariantCulture) + "m";
        /// <summary>한, 두, 세 … before what is counted.</summary>
        internal static string Of(int n) => n switch { 1 => "한", 2 => "두", 3 => "세", 4 => "네", 5 => "다섯", 6 => "여섯", 7 => "일곱", 8 => "여덟", _ => N(n) };
        private static string Him(string name, string rest) => string.IsNullOrEmpty(name) ? rest : name + ", " + rest;

        /// <summary>The line at the bottom left.</summary>
        internal static (string When, string Say) Say(CastScene scene) => scene switch
        {
            CastDir s => (s.When, s.Title()),
            CastTail s => ("", s.Shot ? s.From + "의 긴 슛" : s.To + "에게 간 긴 패스"),
            CastBack s => (s.When, s.By.Length > 0 ? s.By + ", " + s.Seconds + "초 만에 되찾았어요" : "우리가 공을 잃고 " + s.Seconds + "초 만에 되찾았어요"),
            CastOver s => (s.When, Him(s.From, "상대 " + Of(s.Pass.Beaten) + " 명을 한 번에 넘긴 패스")),
            CastCount s => (s.When, s.By.Length > 0 ? "공을 뺏고 " + s.Seconds + "초 만에 " + s.By + "의 슛" : "우리가 공을 뺏고 " + s.Seconds + "초 만에 슛"),
            CastPath s => ("", "골이 된 길, 패스 " + s.Path.Passes + "번"),
            CastGhost s => (s.When, Him(s.Name, "골을 만든 움직임")),
            CastSprint s => (s.When, Him(s.Name, CastSprint.Took(s.S.Seconds) + " 만에 달렸어요")),
            CastDribble s => (s.When, Him(s.Name, "상대 " + Of(s.S.Who.Count) + " 명을 제쳤어요")),
            CastPull s => (s.When, Him(s.Name, "상대 " + Of(s.S.Men) + " 명을 끌고 갔어요")),
            CastOpen s => (s.When, Him(s.Name, "아무도 안 붙었어요")),
            CastWall s => (s.When, Him(s.Name, "슛 앞에 " + (s.Theirs ? "우리가 " : "상대가 ") + Of(s.S.Block) + " 명")),
            CastMore s => (s.When, s.S.Ball ? s.Side + "에 우리가 더 많아요" : s.Side + "이 비었어요"),
            CastBat s => (s.When, Him(s.Name, "오늘 슛 " + s.S.All.Count + "번" + (Goals(s) is > 0 and var n ? ", " + n + "골" : ""))),
            CastCross s => (s.When, "크로스 " + s.S.Count + "번" + (Lean(s) ? " 중 " + s.Most + "번이 " + (s.Third == 0 ? "왼쪽" : s.Third == 1 ? "가운데" : "오른쪽") : ", 고르게")),
            CastFree s => ("", "프리킥, 벽 " + s.S.Wall + "명"),
            CastOffside s => (s.When, s.Theirs ? "상대 오프사이드였어요" : Him(s.Name, "오프사이드였어요")),
            CastKeeper s => (s.When, string.IsNullOrEmpty(s.Name) ? "우리 골키퍼가 나와서 끊었어요" : s.Name + ", 앞으로 나와서 끊었어요"),
            CastChase s => ("", Him(s.Name, s.Turn > 0 ? "벌어지는 중" : s.Turn < 0 ? "수비가 따라붙는 중" : "수비에게 쫓기는 중")),
            _ => ("", ""),
        };
        private static int Goals(CastBat s) { int n = 0; foreach (var p in s.S.All) if (p.Result == 'g') n++; return n; }
        private static bool Lean(CastCross s) => s.Most * 2 > s.S.Count;

        /// <summary>The caption: how wide it is follows its words.</summary>
        internal static void Caption(CastScene scene, CastInk k, CastTone c, float t)
        {
            var (when, say) = Say(scene); if (scene.Trial) when = "시험"; const float h = 42, size = 18.5f; float e = Ease(t, 0, .35f), tag = when.Length > 0 ? Em(when) * size + 22 : 0, w = Math.Min(560, tag + Em(say) * size + 28), left = 14, y = 620 - h;
            float x = left - 40 * (1 - e), my = y + h / 2; k.Card(left, y, w, h); k.Box(x, y, w, h, 0, Mix(c.Deep, c.Main, .5f), e); if (tag > 0) { k.Box(x, y, tag, h, 0, Mix(c.From, c.To, .55f), e); k.Say(when, x + 5, my, tag - 10, size, c.On, e, 0); }
            k.Say(say, x + tag + 13, my, w - tag - 24, size, c.Text, e);
        }

        internal static void Draw(CastScene scene, CastTurf g, float t)
        {
            int G = g.Hot; float E(float from, float takes) => Ease(t, from, takes); void Rings(IEnumerable<CastPlay.Dot> men, int side, float from) { int i = 0; foreach (var m in men) if (m.Hot) { var (x, y) = g.Man(side, m.No, m.X, m.Y); Foe(side, m.No, x, y, E(from + i++ * .12f, .35f)); } }
            void Foe(int side, int no, double x, double y, float e) { g.Ring(x, y, 1.45 * e, .16, W, .95, .12); if (g.Live(side, no, out double a, out double b) && Near(x, y, a, b)) g.Point(x, y, "", e); }   // one of theirs: a fine ring, and the arrow while he stands there
            void Star(int no, string name, double x, double y, float e, double r = 1.6) { g.Ring(x, y, r * e, .24, G, .97, .3); if (g.Live(1, no, out double a, out double b) && Near(x, y, a, b)) g.Point(a, b, name, e); }   // who it is about: his ring and his name
            static bool Near(double x, double y, double a, double b) => Math.Abs(x - a) + Math.Abs(y - b) < 3;
            List<(double X, double Y)> Line(params (double, double)[] p) => new(p);
            switch (scene)
            {
                case CastDir s:
                {
                    int most = 0; for (int i = 1; i < 3; i++) if (s.Shares[i] > s.Shares[most]) most = i;
                    for (int i = 0; i < 3; i++)
                    {
                        double part = s.Shares[i] / Math.Max(1.0, s.Shares[most]), y = i == 0 ? 12 : i == 1 ? 34 : 56, to = s.At + 9 + 21 * part; bool hot = i == most;
                        g.Way(Line((s.At, y), (to, y)), E(.2f + i * .15f, .8f), .3 + .7 * part, hot ? g.Hot : W, hot ? .95 : .75, true, true, false, .8 + .45 * part); g.Word(s.Shares[i] + "%", s.At, y, 0, E(.3f + i * .15f, .4f), hot ? 1 : .82, hot, null, true);
                    }
                    break;
                }
                case CastTail s:
                {
                    var a = s.Way[0]; var z = s.Way[^1]; g.Ring(a.X, a.Y, 1.2, .2, W, .8 * E(0, .2f)); g.Way(Line(a, z), E(.1f, .6f), .3, W, .9, false, true); g.Ring(z.X, z.Y, 1.7 * E(.55f, .3f), .3, s.Shot ? G : W, .95, .25);
                    g.Word(s.Metres + "m", (a.X + z.X) / 2, (a.Y + z.Y) / 2, 1.5, .95 * E(.4f, .3f), 1, false, Line(a, ((a.X * 2 + z.X) / 3, (a.Y * 2 + z.Y) / 3), ((a.X + z.X) / 2, (a.Y + z.Y) / 2), ((a.X + 2 * z.X) / 3, (a.Y + 2 * z.Y) / 3), z)); break;
                }
                case CastBack s:
                    g.Ring(s.S.X0, s.S.Y0, 1.2 * E(0, .25f), .22, W, .85, .15); Leg(g, (s.S.X0, s.S.Y0), (s.S.X, s.S.Y), 1.2, 2.6, E(.2f, .6f), .36, W, .9, false); g.Ring(s.S.X, s.S.Y, 2.4 * E(.7f, .35f), .32, G, .95, .28);
                    g.Word(s.Seconds + "초", s.S.X, s.S.Y, 3.2, .95 * E(.7f, .3f), 1, false, Line((s.S.X0, s.S.Y0))); break;
                case CastOver s:
                {
                    var p = s.Pass; var (x, y) = g.Man(1, p.To, p.X1, p.Y1); g.Ring(p.X0, p.Y0, 1.5, .22, W, .8 * E(0, .2f)); g.Way(Line((p.X0, p.Y0), (p.X1, p.Y1)), E(.1f, .7f), .3, W, .95, true, true); Star(p.To, s.To, x, y, E(.6f, .3f)); Rings(p.Foes, 2, .5f);
                    g.Word(p.Beaten + "명", (p.X0 + p.X1) / 2, (p.Y0 + p.Y1) / 2, 2, .95 * E(.5f, .3f), 1, false, With(Between((p.X0, p.Y0), (p.X1, p.Y1)), p.Foes)); break;
                }
                case CastCount s:
                {
                    var way = Way(s.S.Way); var soft = CastTurf.Smooth(way); var a = way[0]; var z = way[^1]; g.Ring(a.X, a.Y, 1.7, .28, W, .95 * E(0, .2f), .2); g.Way(soft, E(.1f, .8f), .3, W, .9, false, true); g.Way(Line(z, (End - .6, Mid)), E(.85f, .35f), .34, G, .95, true);
                    var m = way[way.Count / 2]; g.Word(s.Seconds + "초", m.X, m.Y, 2.4, .95 * E(.6f, .3f), 1, false, soft); break;
                }
                case CastPath s:
                {
                    var P = s.Path.Touches; int n = P.Count; float step = Math.Min(.42f, 1.7f / n); (double X, double Y) goal = (s.Path.GoalX, s.Path.GoalY); var all = new List<(double X, double Y)>(); foreach (var p in P) all.Add((p.ToX, p.ToY));
                    for (int i = 0; i + 1 < n; i++) Leg(g, all[i], all[i + 1], 1.7, 1.9, E(.1f + i * step, step), .28, W, .92, true);
                    for (int i = 0; i < n; i++) g.Ring(all[i].X, all[i].Y, 1.5 * E(.05f + i * step, .25f), .26, i == n - 1 ? G : W, .95, .25);
                    Leg(g, all[n - 1], goal, 1.6, 0, E(.1f + n * step, .25f), .26, G, .95, false); var m = all[n / 2]; all.Add(goal); g.Word(s.Path.Passes + "번", m.X, m.Y, 2.2, .95 * E(.8f, .3f), 1, false, Legs(all)); break;
                }
                case CastGhost s:
                {
                    var way = Way(s.S.Way); int n = way.Count; g.Way(CastTurf.Smooth(way), E(.1f, 1), .2, W, .8, false, true, true); for (int i = 0; i < n; i++) g.Ring(way[i].X, way[i].Y, (.9 + .16 * i) * E(.1f + i * .2f, .25f), .22, i == n - 1 ? G : W, .4 + .56 * i / Math.Max(1, n - 1), .15 + .05 * i);
                    g.Word(M(s.S.Metres), way[n / 2].X, way[n / 2].Y, 1.8, .95 * E(.7f, .3f), 1, false, Legs(way)); break;
                }
                case CastSprint s: { g.Ring(s.S.Way[0].X, s.S.Way[0].Y, .9 * E(0, .2f), .24, W, .85, .5); var now = Trail(scene, g, s.S.Way, s.S.No, E(.05f, .6f), .34); Star(s.S.No, s.Name, now.X, now.Y, E(.05f, .6f), 1.5); g.Word(M(s.S.Metres), now.X, now.Y, 2.4, .95 * E(.4f, .3f), .9, false, Legs(Way(s.S.Way))); break; }
                case CastDribble s:
                {
                    var now = Trail(scene, g, s.S.Way, s.S.No, E(.05f, .6f), .3); Star(s.S.No, s.Name, now.X, now.Y, E(.05f, .6f), 1.5); for (int i = 0; i < s.S.Beaten.Count; i++) { var b = s.S.Beaten[i]; var (x, y) = g.Man(2, i < s.S.Who.Count ? s.S.Who[i] : 0, b.X, b.Y); Foe(2, i < s.S.Who.Count ? s.S.Who[i] : 0, x, y, E(.4f + i * .12f, .35f)); }
                    g.Word(s.S.Who.Count + "명", now.X, now.Y, 2.4, .95 * E(.5f, .3f), .9, false, With(Legs(Way(s.S.Way)), s.S.Beaten)); break;
                }
                case CastPull s:
                {
                    var p = s.S; double r = Math.Min(p.Room, 5) * E(.8f, .4f); Rings(p.Foes, 2, .3f); g.Ring(p.X0, p.Y0, 1.3 * E(.1f, .3f), .24, W, .95, .2); Leg(g, (p.X0, p.Y0), (p.X1, p.Y1), 1.6, 1.4, E(.4f, .5f), .36, W, .9, true); g.Disc(p.X1, p.Y1, r, W, .18); g.Way(Round(p.X1, p.Y1, r), 1, .2, W, .9, false, false, true);
                    g.Word(p.Men + "명", p.X0, p.Y0, 6, .95 * E(.5f, .3f), 1, false, With(Between((p.X0, p.Y0), (p.X1, p.Y1)), p.Foes)); break;
                }
                case CastOpen s:
                {
                    var (x, y) = g.Man(1, s.S.No, s.S.X, s.S.Y); double r = s.S.Room * E(.1f, .5f); g.Disc(x, y, r, W, .17); g.Way(Round(x, y, r), 1, .2, W, .9, false, false, true); Star(s.S.No, s.Name, x, y, E(0, .2f), 1.3); g.Word(One(s.S.Room), x, y, s.S.Room + .6, .95 * E(.4f, .3f), .85); break;
                }
                case CastWall s:
                {
                    var p = s.S; double q = E(.1f, .5f); g.Area(W, .24, (p.X, p.Y), (p.X + (End - p.X) * q, p.Y + (Mid - Post - p.Y) * q), (p.X + (End - p.X) * q, p.Y + (Mid + Post - p.Y) * q)); g.Ring(p.X, p.Y, 1.6, .2, W, .9); foreach (var m in p.Foes) if (m.Hot) Foe(s.Theirs ? 1 : 2, m.No, m.X, m.Y, E(.5f, .35f));
                    g.Word(M(p.Metres), p.X, p.Y, 2.4, .95 * E(.4f, .3f), 1, false, Between((p.X, p.Y), (End, Mid))); break;   // the places of the shot: they stay
                }
                case CastMore s:
                {
                    var p = s.S; double q = E(.1f, .5f), to = p.From + (p.To - p.From) * q; g.Area(W, .2, (p.From, p.Low), (to, p.Low), (to, p.High), (p.From, p.High)); g.Way(Line((p.From, p.Low), (to, p.Low), (to, p.High), (p.From, p.High), (p.From, p.Low)), 1, .22, W, .9, false, false, true); Rings(p.Foes, 2, .5f);
                    double off = Math.Max(p.High - p.Low, Math.Abs(p.To - p.From)) / 2 + .6; var walls = Box(p.From, p.Low, p.To, p.High); g.Word(p.Us + " 대 " + p.Them, (p.From + p.To) / 2, (p.Low + p.High) / 2, off, .95 * E(.4f, .3f), 1, false, walls); break;
                }
                case CastBat s:
                {
                    int net = -1, n = s.S.All.Count; float step = Math.Min(.28f, 1.3f / Math.Max(1, n)); var ends = new List<(double, double)>();
                    for (int i = 0; i < n; i++) { var p = s.S.All[i]; bool goal = p.Result == 'g'; float from = .1f + i * step; g.Ring(p.X, p.Y, (goal ? 1.6 : 1) * E(from, .2f), goal ? .32 : .2, goal ? G : W, goal ? .95 : .7, goal ? .55 : .15); Leg(g, (p.X, p.Y), (Math.Min(p.EndX, End - .3), p.EndY), 1.4, 0, E(from + .05f, .3f), goal ? .5 : .2, goal ? G : W, goal ? .95 : .5, true); if (goal) net = i; ends.AddRange(Between((p.X, p.Y), (p.EndX, p.EndY))); }
                    var last = s.S.All[net < 0 ? n - 1 : net]; g.Word(net < 0 ? n + "번" : Goals(s) + "골", last.X, last.Y, net < 0 ? 2 : 3, .95 * E(.8f, .3f), 1, net >= 0, ends); break;   // a goal is bright and thick, and the figure says it; the line has the rest
                }
                case CastCross s:
                {
                    bool lean = Lean(s); double top = s.Third == 0 ? 13.85 : s.Third == 1 ? 27.28 : 40.72, low = top + 13.43, b = E(.8f, .5f); int i = 0; var spots = new List<(double, double)>();
                    if (lean) { g.Area(W, .16 * b, (88.5, top), (End - .3, top), (End - .3, low), (88.5, low)); g.Way(Line((88.5, top), (End - .3, top), (End - .3, low), (88.5, low), (88.5, top)), b, .2, W, .9, false, false, true); }
                    foreach (var p in s.S) { bool own = lean && CastPlay.CrossWatch.Third(p.Y) == s.Third; g.Ring(p.X, p.Y, 1.1 * E(.15f + .8f * i++ / s.S.Count, .25f), .24, own ? G : W, .95, own ? .8 : .1); spots.Add((p.X, p.Y)); }
                    if (lean) spots.AddRange(Box(88.5, top, End - .3, low)); g.Word((lean ? s.Most : s.S.Count) + "번", lean ? 96.6 : 88.5, lean ? (top + low) / 2 : Mid, lean ? 8.7 : 1.5, .95 * E(.6f, .3f), 1, false, spots); break;
                }
                case CastFree s:
                {
                    var p = s.S; double dx = p.GoalX - p.BallX, dy = Mid - p.BallY, far = Math.Max(1, Math.Sqrt(dx * dx + dy * dy)), turn = Math.Atan2(dy, dx), b = E(.5f, .4f); dx /= far; dy /= far; g.Area(W, .2 * E(.3f, .4f), (p.BallX, p.BallY), (p.GoalX, Mid - Post), (p.GoalX, Mid + Post));
                    g.Way(Line((p.BallX + dx * 1.4, p.BallY + dy * 1.4), (p.GoalX, Mid)), E(.1f, .7f), .22, W, .9, false, false, true); var arc = new List<(double, double)>(); for (int i = 0; i <= 20; i++) { double q = turn + (i / 10.0 - 1) * .6; arc.Add((p.BallX + 9.15 * Math.Cos(q), p.BallY + 9.15 * Math.Sin(q))); } g.Way(arc, b, .3, G, .95); g.Ring(p.BallX, p.BallY, 1.1, .24, W, .95, .3);
                    g.Word(M(p.Metres), p.BallX, p.BallY, 2.2, .95 * E(.4f, .3f), 1, false, Between((p.BallX, p.BallY), (p.GoalX, Mid))); break;
                }
                case CastOffside s:
                {
                    var p = s.S; double q = E(.1f, .6f); double far = Math.Min(End - .2, p.X + 5); g.Area(G, .15, (p.Last, .2), (far, .2), (far, .2 + 67.6 * q), (p.Last, .2 + 67.6 * q)); g.Way(Line((p.Last, .2), (p.Last, 67.8)), q, .14, G, .95);   // bright and thin, with a strip only as far as he was: not one more white line of the pitch
                    CastPlay.Dot? on = null; foreach (var m in p.Foes) if (Math.Abs(m.X - p.Last) < .8 && (on is not { } was || Math.Abs(m.Y - p.Y) < Math.Abs(was.Y - p.Y))) on = m; if (on is { } held) g.Ring(held.X, held.Y, 1.4 * E(.4f, .3f), .24, W, .95, .2);   // the man the line belongs to
                    g.Ring(p.X, p.Y, 1.6 * E(.6f, .3f), .28, G, .95, .45);
                    var line = new List<(double, double)>(); for (double y = p.Y - 12; y <= p.Y + 12; y += 3) line.Add((p.Last, y)); g.Word(CastPlay.Rough(p.Metres), p.X, p.Y, 2.4, .95 * E(.6f, .3f), 1, false, line); break;
                }
                case CastKeeper s:
                    Leg(g, (.2, Mid), (s.S.X, s.S.Y), 0, 2.2, E(.1f, .7f), .32, W, .9, true); g.Ring(s.S.X, s.S.Y, 1.9 * E(.7f, .3f), .3, G, .95, .3); g.Word(M(s.S.Metres), s.S.X, s.S.Y, 2.6, .95 * E(.6f, .3f), 1, false, Between((0, Mid), (s.S.X, s.S.Y))); break;
                case CastChase s:
                {
                    if (!g.Live(1, s.No, out double x, out double y) || !g.Live(2, Number(s.Foe), out double u, out double v)) break; double gap = Math.Sqrt((x - u) * (x - u) + (y - v) * (y - v)); s.Seen = s.Seen < 0 || Math.Abs(gap - s.Seen) > 3 ? gap : s.Seen + (gap - s.Seen) * .12;
                    Star(s.No, s.Name, x, y, E(0, .3f), 1.35); Foe(2, Number(s.Foe), u, v, E(.1f, .3f)); Leg(g, (x, y), (u, v), 1.35, 1.35, E(.2f, .3f), .24, W, .95, false); g.Word(One(s.Seen), x, y, 2.6, .95 * E(.2f, .3f), .8, false, Line((u, v))); break;
                }
            }
        }

        // From one place to another, but clear of the rings round them.
        private static void Leg(CastTurf g, (double X, double Y) a, (double X, double Y) z, double skip, double stop, float q, double wide, int rgb, double al, bool head)
        {
            double dx = z.X - a.X, dy = z.Y - a.Y, far = Math.Sqrt(dx * dx + dy * dy); if (far <= skip + stop + .2) return; dx /= far; dy /= far; g.Way(new[] { (a.X + dx * skip, a.Y + dy * skip), (z.X - dx * stop, z.Y - dy * stop) }, q, wide, rgb, al, head, false, false, .85);
        }
        private static List<(double X, double Y)> Way(List<CastPlay.Dot> men) { var all = new List<(double, double)>(); foreach (var m in men) all.Add((m.X, m.Y)); return all; }
        private static List<(double X, double Y)> Round(double x, double y, double r) { var all = new List<(double, double)>(); for (int i = 0; i <= 48; i++) { double q = i * Math.PI / 24; all.Add((x + r * Math.Cos(q), y + r * Math.Sin(q))); } return all; }
        private static List<(double X, double Y)> Between((double X, double Y) a, (double X, double Y) z) { var all = new List<(double, double)>(); for (int i = 0; i <= 10; i++) all.Add((a.X + (z.X - a.X) * i / 10, a.Y + (z.Y - a.Y) * i / 10)); return all; }
        private static List<(double X, double Y)> Box(double x0, double y0, double x1, double y1) => Legs(new() { (x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0) });
        private static List<(double X, double Y)> With(List<(double X, double Y)> all, List<CastPlay.Dot> men) { foreach (var m in men) if (m.Hot) { all.Add((m.X, m.Y)); all.Add((m.X, m.Y)); } return all; }
        private static List<(double X, double Y)> Legs(List<(double X, double Y)> p) { var all = new List<(double, double)>(); for (int i = 0; i + 1 < p.Count; i++) all.AddRange(Between(p[i], p[i + 1])); return all; }

        // The way he came, and he himself with a ring; while he goes on, the line goes with him. Once he is lost, or far from where it ended, the ring stays at its end.
        private static (double X, double Y) Trail(CastScene scene, CastTurf g, List<CastPlay.Dot> way, int no, float q, double wide)
        {
            var on = scene.Trail ??= new List<(double X, double Y)>(); var last = on.Count > 0 ? on[^1] : (way[^1].X, way[^1].Y);
            // He turns, or has gone on for ten metres: the way that is told is over and his ring stays at its end (PC 12-28: a line that came back, and nobody knew where the 31 m were).
            var end = way[^1]; var back = way[Math.Max(0, way.Count - 3)]; bool alive = g.Live(1, no, out double x, out double y); double dx = end.X - back.X, dy = end.Y - back.Y, mx = x - last.Item1, my = y - last.Item2, step = Math.Sqrt(mx * mx + my * my);
            if (alive && step > 1.2 && (mx * dx + my * dy < .35 * step * Math.Sqrt(dx * dx + dy * dy) || Math.Abs(x - end.X) + Math.Abs(y - end.Y) > 10)) scene.Stopped = true;
            if (alive && !scene.Stopped && Math.Abs(x - last.Item1) + Math.Abs(y - last.Item2) is var far && far is > 1.2 and < 14 && on.Count < 60) { on.Add((x, y)); last = (x, y); }
            var all = Way(way); if (all.Count > 9) { var thin = new List<(double X, double Y)>(); for (int i = 0; i < all.Count; i += 2) thin.Add(all[i]); if (all.Count % 2 == 0) thin.Add(all[^1]); all = thin; }
            for (int i = 2; i < on.Count; i += 3) all.Add(on[i]); if (on.Count > 0 && on.Count % 3 != 0) all.Add(on[^1]);
            g.Way(CastTurf.Smooth(all, 4), q, wide, W, .92, false, true); return last;
        }
    }
}
