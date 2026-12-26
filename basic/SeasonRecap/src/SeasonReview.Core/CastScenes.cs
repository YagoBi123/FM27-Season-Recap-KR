using System;
using System.Globalization;
using System.Collections.Generic;
using System.Linq;
using static SeasonReview.CastInk;

namespace SeasonReview
{
    // laliga-cast-v1 (jacob 12-26 "여섯 가지 다", "일곱 가지", "우선 다 만들어보고 별로면 그것만빼고"): the broadcast graphics, each on its own so that any of
    // them can be taken out. A scene only says what is on the screen at a time (CastInk); nothing here knows FM.
    // jacob 12-26 "위에 정보창이랑 겹치는건없는건가" + "서로의 시너지가나게": every scene keeps to its place. Left column under FM's score (x 8 to 408),
    // the lower band that ends before the fan chat (x to 1186, y 408 to 632), and the grass. The place of the 정보판 (top centre) stays free.
    internal abstract class CastScene
    {
        internal const float Leave = .35f;
        protected const float Veil = .62f;   // how solid the lines are that lie on the grass: the match shows through (jacob 12-26)
        internal string Kind; internal float Length = 6f, Dx, Dy, Z = 1f;   // Z: how large the user made its card; Dx, Dy: how far that then lies from its first place
        // corner-v2 (jacob 12-26 "왼쪽밑에나오게할까 이번에 추가한 오버레이들"): the small cards share one place and one size, so moving one moves them all.
        internal static readonly string[] Places = { "corner", "path", "race", "duel" };
        internal virtual string Place => "corner";
        /// <summary>The foot of the card stays where it is when it gets another height or size; false = its top.</summary>
        internal virtual bool Low => true;
        /// <summary>Drawn on the pitch, so it has to follow the camera in every frame.</summary>
        internal virtual bool Grass => false;
        /// <summary>A card at the left edge: it comes from there and goes back there.</summary>
        internal virtual bool Slides => !Grass && Place is ("corner" or "path");
        /// <summary>The first second from which nothing moves any more.</summary>
        internal virtual float Still => 2.4f;
        /// <summary>The 정보판 and the 비서 rest while it is up. "" = no; "rank" = only while the board shows the table; "all" = always.</summary>
        internal virtual string Rests => "";
        internal abstract void Draw(CastInk k, CastTone c, ICastEye eye, float t);

        internal void Frame(CastInk k, CastTone c, ICastEye eye, float t)
        {
            float q = Seg(t, Length - Leave, Leave); k.A = 1f - q * q * (3f - 2f * q);
            // soft-v1: a card goes out to the side it came from, slowly at first
            k.Lay(Z, Dx - (Slides ? 28f * q * q * Z : 0f), Dy); Draw(k, c, eye, t); k.Lay(1f, 0f, 0f); k.A = 1f;
        }

        protected static string Pct(int n) => n + "%";
        protected static void Plate(CastInk k, CastTone c, float x, float y, float w, float h, float a, float round = 10f) { k.Box(x, y, w, h, round, Mix(c.Deep, c.Main, .5f), a); }   // solid: FM blends in linear light, where even 97 % lets a white panel through

        // A circle lying on the grass. from, to: degrees.
        protected static void Circle(CastInk k, ICastEye eye, double x, double y, double r, double from, double to, int rgb, float a, float wide)
        {
            if (r <= .05) return;
            bool all = to - from >= 359.9; int n = Math.Max(8, (int)((to - from) / 9));
            k.Start();
            for (int i = 0; i < (all ? n : n + 1); i++)
            {
                double q = (from + (to - from) * i / n) * Math.PI / 180;
                if (!eye.Spot(x + r * Math.Cos(q), y + r * Math.Sin(q), 0, out float sx, out float sy)) { k.Fill(0, 0f); return; }
                k.To(sx, sy);
            }
            if (wide > 0f) k.Stroke(rgb, a, wide, all); else k.Fill(rgb, a);
        }

        /// <summary>corner-v1 (jacob 12-26 "하이라이트를 가려", "왼쪽으로 옮기든지 좀 작게해서"): what comes while the match plays is one small card at the bottom left,
        /// above FM's line of words. Returns its left and top edge.</summary>
        protected static (float X, float Y) Card(CastInk k, CastTone c, string title, string right, float w, float h, float t) => Card(k, c, title, right, w, h, t, 14, 620 - h);
        protected static (float X, float Y) Card(CastInk k, CastTone c, string title, string right, float w, float h, float t, float left, float y)
        {
            float e = Ease(t, 0, .35f), x = left + (left < k.W / 2 ? -40 : 40) * (1 - e);
            k.Card(left, y, w, h); Plate(k, c, x, y, w, h, e); k.Band(x, y, w, 34, 10, false, c.From, c.To, e);
            float side = right.Length > 0 ? Math.Min(w * .5f, Em(right) * 17 + 8) : 0;
            k.Say(title, x + 12, y + 17, w - side - 28, 19, c.On, e); k.Say(right, x + w - side - 12, y + 17, side, 17, c.On, e, 1);
            return (x, y);
        }

        protected static float Clamp(float v, float lo, float hi) => v < lo ? lo : v > hi ? hi : v;
    }

    /// <summary>2. 공격 방향: three arrows on the small pitch, each as long and as broad as its share.</summary>
    internal sealed class CastDir : CastScene
    {
        internal const float Wide = 372, High = 162;
        internal int[] Shares; internal string When = "";
        internal CastDir() { Kind = "dir"; Length = 6.2f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            float e = Ease(t, 0, .35f); var (x, y) = Card(k, c, Title(), When, Wide, High, t); var p = new CastPitch(k, x, y + 34, Wide, High - 34, e); p.Ground(10);
            int most = 0; for (int i = 1; i < 3; i++) if (Shares[i] > Shares[most]) most = i;
            for (int i = 0; i < 3; i++)
            {
                double part = Shares[i] / Math.Max(1.0, Shares[most]), row = i == 0 ? 12 : i == 1 ? 34 : 56, go = Ease(t, .25f + i * .15f, .8f); bool hot = i == most;
                p.Arrow(26, 26 + 8 + (14 + 40 * part - 4) * go, row, 2 + 2.6 * part, hot ? c.To : 0xffffff);
                p.Tell(Pct(Shares[i]), p.U(22, row), p.V(row), hot ? 21 : 18, 0xffffff, 1, 1);
            }
        }
        internal string Title()
        {
            int most = Shares[0] >= Shares[1] && Shares[0] >= Shares[2] ? 0 : Shares[2] >= Shares[1] ? 2 : 1; string side = most == 0 ? "왼쪽" : most == 1 ? "가운데" : "오른쪽";
            return Shares[most] >= 50 ? side + " 공격이 절반 이상" : side + " 공격이 많아요";
        }
    }

    /// <summary>3. 선수 발밑 표시: a ring that follows one man, his figure beside it.</summary>
    internal sealed class CastRing : CastScene
    {
        internal int No; internal string Name = "", Label = "", Value = "", Face; private double _x, _y; private bool _seen;
        internal CastRing() { Kind = "ring"; Length = 5.6f; }
        internal override bool Grass => true;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            float e = Ease(t, .05f, .5f), b = Ease(t, .4f, .4f);
            if (eye.Man(1, No, out double x, out double y)) { _x = x; _y = y; _seen = true; }
            if (!_seen || !eye.Spot(_x, _y, 0, out float u, out float v) || u < -40 || u > k.W + 40 || v < 60 || v > k.H - 90) return;   // out of the picture: nothing hangs in the air
            Circle(k, eye, _x, _y, 1.9 * e, 0, 360, c.To, .16f, 0);
            Circle(k, eye, _x, _y, 1.9 * e, 0, 360, 0xffffff, Veil, 2.6f);
            Circle(k, eye, _x, _y, 2.5 * e, t * 70, t * 70 + 230, c.To, Veil + .1f, 5f);
            bool left = u > k.W - 470; float w = 344, h = 88, s = left ? -1 : 1, px = Clamp(left ? u - 100 - w : u + 100, 12, k.W - w - 12), py = Clamp(v - 128, 96, k.H - 200);
            k.Start(); k.To(u + s * 26, v - 10); k.To(u + s * (26 + 38 * b), v - 10 - (v - 10 - py - h / 2) * b); k.To(left ? px + w : px, py + h / 2); k.Stroke(0xffffff, Veil * b, 2.4f);
            Plate(k, c, px, py, w, h, b);
            float at = px + 18;
            if (Face != null) { k.Show(Face, px + 12, py + 12, 64, 64, 32, b); at = px + 90; }
            float vw = Math.Min(130, Em(Value) * 34 + 4);
            k.Say(Name, at, py + 30, px + w - at - vw - 24, 25, c.Text, b); k.Say(Label, at, py + 60, px + w - at - vw - 24, 17, c.Dim, b);
            k.Say(Value, px + w - vw - 14, py + h / 2, vw, 34, c.Accent, b, 1);
        }
    }

    /// <summary>14. 선수 머리 위 실시간 기록: small plates over up to three of our men near the ball.</summary>
    internal sealed class CastTag : CastScene
    {
        internal sealed class Man { internal int No; internal string Name, Line; internal double X, Y; internal bool Seen, Hot; }
        internal readonly List<Man> Men = new(); private readonly float[] _px = new float[4], _py = new float[4];
        internal CastTag() { Kind = "tag"; Length = 5.2f; }
        internal override bool Grass => true;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            int put = 0;
            for (int i = 0; i < Men.Count && i < 4; i++)
            {
                var m = Men[i]; float e = Ease(t, .1f + i * .15f, .4f);
                if (eye.Man(1, m.No, out double x, out double y)) { m.X = x; m.Y = y; m.Seen = true; }
                if (!m.Seen || !eye.Spot(m.X, m.Y, 0, out float u, out float v) || u < 20 || u > k.W - 20 || v < 150 || v > k.H - 190) continue;
                eye.Spot(m.X, m.Y, 2.4, out _, out float top); top = Math.Min(top, v - 26);
                float w = Math.Max(118, Math.Max(Em(m.Name) * 19, Em(m.Line) * 16) + 26), px = Clamp(u - w / 2, 8, k.W - w - 8), py = top - 66; bool free = py > 92;
                for (int j = 0; j < put; j++) if (Math.Abs(_px[j] - px) < 190 && Math.Abs(_py[j] - py) < 56) free = false;   // two men side by side: only the first is named
                if (!free) continue;
                _px[put] = px; _py[put++] = py;
                Circle(k, eye, m.X, m.Y, 1.5 * e, 0, 360, m.Hot ? c.To : c.Us, .3f, 0); Circle(k, eye, m.X, m.Y, 1.5 * e, 0, 360, 0xffffff, Veil, 2);
                k.Line(u, py + 50, u, top, 0xffffff, Veil * e, 2);
                k.Box(px, py, w, 50, 8, m.Hot ? Mix(c.From, c.To, .5f) : Mix(c.Deep, c.Main, .5f), .82f * e);
                k.Say(m.Name, px + 6, py + 17, w - 12, 19, m.Hot ? c.On : c.Text, e, 0); k.Say(m.Line, px + 6, py + 37, w - 12, 15.5f, m.Hot ? c.On : c.Dim, e, 0);
            }
        }
    }

    /// <summary>15. 공이 남기는 꼬리: the way the ball has just gone, brighter towards its end.</summary>
    internal sealed class CastTail : CastScene
    {
        internal readonly List<(double X, double Y)> Way = new(); internal string Who = ""; internal int Metres; internal double High;
        internal CastTail() { Kind = "tail"; Length = 2.6f; }
        internal override bool Grass => true;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const int ink = 0x7fe0ff; const float w = 316, h = 42; int n = Way.Count - 1; if (n < 1) return;
            k.Lay(1f, 0f, 0f);   // the way lies on the grass, wherever its card was put
            float shown = Ease(t, 0, .35f), e = Ease(t, .3f, .3f);
            if (High > 0 && eye.Spot(Way[0].X, Way[0].Y, 0, out float gu, out float gv) && eye.Spot(Way[0].X + (Way[n].X - Way[0].X) * shown, Way[0].Y + (Way[n].Y - Way[0].Y) * shown, 0, out float hu, out float hv)) k.Line(gu, gv, hu, hv, 0, .2f, 5);   // its shadow
            // See-through (jacob 12-26 "살짝 불투명이여도좋을듯"): one ribbon whose pieces share their edges, so no piece lies on another; a thin dark edge keeps it seen on bright grass.
            const int parts = 28; float[] u = new float[parts + 1], v = new float[parts + 1]; bool whole = true;
            for (int i = 0; i <= parts && whole; i++)
            {
                double q = i / (double)parts * shown, f = q * n; int j = Math.Min(n - 1, (int)f); f -= j;
                whole = eye.Spot(Way[j].X + (Way[j + 1].X - Way[j].X) * f, Way[j].Y + (Way[j + 1].Y - Way[j].Y) * f, High * 4 * q * (1 - q), out u[i], out v[i]);
            }
            if (whole)
            {
                (float X, float Y) Side(int i, float by)
                {
                    int a = Math.Max(0, i - 1), b = Math.Min(parts, i + 1); float dx = u[b] - u[a], dy = v[b] - v[a], far = Math.Max(.01f, (float)Math.Sqrt(dx * dx + dy * dy)), half = by * (.8f + 4.4f * i / parts * shown);
                    return (u[i] - dy / far * half, v[i] + dx / far * half);
                }
                for (int i = 0; i < parts; i++)
                {
                    float q = (i + 1f) / parts * shown; var a = Side(i, -1); var b = Side(i + 1, -1); var d = Side(i + 1, 1); var g = Side(i, 1);
                    k.Start(); k.To(a.X, a.Y); k.To(b.X, b.Y); k.To(d.X, d.Y); k.To(g.X, g.Y); k.Fill(Mix(ink, 0xffffff, Math.Max(0, q * 2 - 1)), .04f + q * Veil);
                }
                foreach (int way in new[] { -1, 1 }) { k.Start(); for (int i = parts / 3; i <= parts; i++) { var a = Side(i, way * 1.25f); k.To(a.X, a.Y); } k.Stroke(0x0b3a4a, .3f, 1.1f); }
            }
            var end = Way[n]; Circle(k, eye, end.X, end.Y, 1.7 * e, 0, 360, ink, .16f, 0); Circle(k, eye, end.X, end.Y, 1.7 * e, 0, 360, 0xffffff, Veil, 3);
            k.Lay(Z, Dx, Dy);
            float o = Ease(t, .1f, .3f), x = 14 - 40 * (1 - o), y = 620 - h, tag = Em(Metres + "m") * 24 + 26; k.Card(14, y, w, h); Plate(k, c, x, y, w, h, o, 8);
            k.Box(x, y, tag, h, 8, 0, 0, 8, ink, o); k.Say(Metres + "m", x + 4, y + h / 2, tag - 8, 24, 0x08202a, o, 0); k.Say(Who, x + tag + 12, y + h / 2, w - tag - 22, 18, c.Text, o);
        }
    }

    /// <summary>4. 골이 된 길: the passes that led to the goal, on the part of the small pitch they went through, the men with their pictures and names.</summary>
    internal sealed class CastPath : CastScene
    {
        internal CastMath.GoalPath Path; internal readonly List<string> Names = new(), Faces = new();   // Faces: the key of his picture, null = none
        internal CastPath() { Kind = "path"; Length = 7f; }
        internal const float Wide = 372, High = 196;
        internal float X = 14, Y = 330;
        internal override string Place => "path"; internal override bool Low => false;
        /// <summary>jacob 12-26 "저 선수카드 밑으로보내면좋을듯", "아니면 오른쪽 상단이나": right under the scorer card; no room between it and FM's line of words =
        /// at the top right, between FM's replay box and the chat. The card in units of CastInk, w 0 = none is up. True = the place is another one.</summary>
        internal bool Seat(float cx, float cy, float cw, float ch, float wide, float zoom = 1f)
        {
            const float Gap = 8, Floor = 624; float w = Wide * zoom, h = High * zoom;
            float x = 14, y = Floor - 4 - h;
            bool Free(float a, float b) => cw <= 0 || a >= cx + cw + Gap - 1 || a + w <= cx - Gap + 1 || b >= cy + ch + Gap - 1 || b + h <= cy - Gap + 1;
            if (cw > 0 && cx + cw / 2 < wide / 2) { x = Math.Max(8, cx); y = cy + ch + Gap; }
            if (y + h > Floor || !Free(x, y)) { x = wide - w - 14; y = 100; if (!Free(x, y)) { x = 14; y = Floor - h; } }
            if (Math.Abs(x - X) < 3 && Math.Abs(y - Y) < 3) return false;
            X = x; Y = y; return true;
        }
        internal override float Still => 3.8f;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var P = Path.Touches; int n = P.Count; float step = Math.Min(.5f, 2.4f / n), e = Ease(t, 0, .35f);
            var (x, y) = Card(k, c, "골이 된 길", "패스 " + Path.Passes + "번, " + Math.Max(1, (int)Math.Round(Path.Seconds)) + "초", Wide, High, t, X, Y);
            bool turn = Path.GoalX < CastMath.Length / 2;   // we always play to the right here, whichever goal it was in the match
            double L(double m) => turn ? CastMath.Length - m : m; double A(double m) => turn ? CastMath.Width - m : m;
            double back = CastMath.Length; foreach (var one in P) back = Math.Min(back, Math.Min(L(one.X), L(one.ToX)));
            var p = new CastPitch(k, x, y + 34, Wide, High - 34, e, Math.Clamp(back - 9, 0, 48)); p.Ground(10);
            float[] sx = new float[n], sy = new float[n], z = new float[n];   // where they stand: at the ball, but never on each other (jacob 12-26, four in one heap)
            for (int i = 0; i < n; i++) { sx[i] = p.U(L(P[i].ToX), A(P[i].ToY)); sy[i] = p.V(A(P[i].ToY)); z[i] = (n > 4 ? 28 : 33) * p.Near(A(P[i].ToY)); }
            CastMath.Apart(sx, sy, n > 4 ? 36 : 42, x + 24, y + 34 + 38, x + Wide - 30, y + High - 20);
            float gu = p.U(CastMath.Length, A(Path.GoalY)), gv = p.V(A(Path.GoalY));
            for (int i = 0; i < n; i++)
            {
                float q = Seg(t, .4f + i * step, step); if (q <= 0f) break;
                bool shot = i == n - 1; float tx = shot ? gu : sx[i + 1], ty = shot ? gv : sy[i + 1], far = (float)Math.Sqrt((tx - sx[i]) * (tx - sx[i]) + (ty - sy[i]) * (ty - sy[i]));
                p.Fly(sx[i], sy[i], tx, ty, shot ? 4 : Math.Clamp(far * .12f, 5, 16), q, shot ? c.To : CastPitch.Ball, shot ? 6 : 4);
            }
            var order = new int[n]; for (int i = 0; i < n; i++) order[i] = i; Array.Sort(order, (a, b) => sy[a].CompareTo(sy[b]));   // the near ones in front
            foreach (int i in order)
            {
                float q = Ease(t, .3f + i * step, .3f); if (q <= 0f) continue; bool shot = i == n - 1; int edge = shot ? c.To : 0xffffff;
                if (i < Faces.Count && Faces[i] != null) p.FaceAt(Faces[i], sx[i], sy[i], z[i], edge, q); else p.PinAt(sx[i], sy[i], z[i] * .42f, edge, q, (i + 1).ToString(), shot ? c.On : 0x1c0b2e);
            }
            // the names: the scorer first, then backwards; one that finds no free place near its man is moved to the least covered one
            var taken = new List<(float X, float Y, float W, float H)>(); for (int i = 0; i < n; i++) taken.Add((sx[i] - z[i] / 2, sy[i] - z[i] * 1.1f, z[i], z[i] * 1.1f));
            for (int i = n - 1; i >= 0; i--)
            {
                float size = i == n - 1 ? 14.5f : 13.5f, w = Em(Names[i]) * size + 12, h = size * 1.32f, best = float.MaxValue, bx = 0, by = 0;
                foreach (var (ox, oy) in new[] { (0f, h / 2 + 3), (0f, -z[i] * 1.12f - h / 2 - 1), (z[i] / 2 + w / 2 + 4, -z[i] * .56f), (-z[i] / 2 - w / 2 - 4, -z[i] * .56f) })
                {
                    float px = Clamp(sx[i] + ox, x + 4 + w / 2, x + Wide - 4 - w / 2), py = Clamp(sy[i] + oy, y + 36 + h / 2, y + High - 2 - h / 2), cost = best == float.MaxValue ? 0 : 1;
                    foreach (var o in taken) { float a = Math.Min(px + w / 2, o.X + o.W) - Math.Max(px - w / 2, o.X), b = Math.Min(py + h / 2, o.Y + o.H) - Math.Max(py - h / 2, o.Y); if (a > 0 && b > 0) cost += a * b; }
                    if (cost < best) { best = cost; bx = px; by = py; }
                }
                taken.Add((bx - w / 2, by - h / 2, w, h)); p.Tell(Names[i], bx, by, size, 0xffffff, Ease(t, .3f + i * step, .3f));
            }
        }
    }

    /// <summary>5. 골 순간 영화 화면: black bars, his name large, the picture between them a little darker.
    /// jacob 12-26 "이건조아" (a picture of 7.3.0): keep this look as it is.</summary>
    internal sealed class CastFilm : CastScene
    {
        internal override bool Slides => false;
        internal string Name = "", Over = "", Under = "", Hs = "", As = "", Home, Away; internal bool OursHome = true;
        internal CastFilm() { Kind = "film"; Length = 3.4f; }
        internal override float Still => 1f; internal override string Rests => "all";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            float e = Ease(t, 0, .5f), b = Ease(t, .4f, .5f), top = 88 * e, foot = 150 * e, px = 84 + 24 * (1 - b);
            k.Box(0, 0, k.W, k.H, 0, 0x05030a, .38f * e);
            k.Box(0, 0, k.W, top, 0, 0, 1); k.Box(0, k.H - foot, k.W, foot, 0, 0, 1);
            k.Say(Over, px, 470, 700, 27, c.Accent, b); k.Say(Name, px, 546, 900, 108, 0xffffff, b); k.Say(Under, px, 624, 700, 27, 0xf1ecf6, b);
            float cx = k.W - 330, cy = k.H - 84;
            k.Show(Home, cx, cy - 24, 48, 48, 0, b); k.Show(Away, cx + 198, cy - 24, 48, 48, 0, b);
            k.Say(Hs, cx + 52, cy, 56, 48, OursHome ? 0xffffff : 0xb9b2c4, b, 0); k.Say(":", cx + 110, cy, 24, 32, 0xb9b2c4, b, 0); k.Say(As, cx + 138, cy, 56, 48, OursHome ? 0xb9b2c4 : 0xffffff, b, 0);
        }
    }

    /// <summary>6. 선발 명단: our eleven where they play, our goal at the bottom, with their season ratings.</summary>
    internal sealed class CastXi : CastScene
    {
        internal override bool Slides => false;
        /// <summary>Rate: "7.4", "첫 출전", "3경기" or "" when nothing is known. Face: the key of his picture, null = his shirt number.</summary>
        internal sealed class Man { internal string Name, Rate, Face; internal int No; internal double Deep, Side; internal bool Best; }   // metres from our goal, and from our left
        internal readonly List<Man> Men = new(); internal string Shape;
        internal CastXi() { Kind = "xi"; Length = 7.5f; }
        internal override float Still => 2f;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            // xi-card-v2 (jacob 12-26, a picture of the flat green box): a pitch with its lines that gets narrower and darker to the far end, every man with his face, all rows with the same air
            const float w = 404, high = 274, faceHigh = 25, block = 40; float e = Ease(t, 0, .35f);
            var lines = new List<double>(); foreach (var m in Men.OrderBy(m => m.Deep)) if (lines.Count == 0 || m.Deep - lines[^1] > 5) lines.Add(m.Deep);
            var (x, y) = Card(k, c, Men.Exists(m => m.Rate.Length > 0 && char.IsDigit(m.Rate[0]) && m.Rate.Contains('.')) ? "오늘의 선발, 시즌 평점" : "오늘의 선발", Shape ?? "", w, high, t);
            float gx = x + 4, gy = y + 36, gw = w - 8, gh = high - 40, mid = x + w / 2;
            const int stripes = 10;
            for (int i = 0; i < stripes; i++) k.Box(gx, gy + i * gh / stripes, gw, gh / stripes + (i < stripes - 1 ? .6f : 0), 0, 0, i == stripes - 1 ? 6 : 0, i == stripes - 1 ? 6 : 0, Mix(0x17492a, i % 2 == 0 ? 0x2f8046 : 0x276f3c, .35f + .65f * i / (stripes - 1)), e);
            // the lines, seen from behind our own goal: X -1 … 1 across, Y 0 (their end) … 1 (ours)
            float U(double side, double down) => mid + (float)(side * (gw / 2 - 30 + 22 * down)); float V(double down) => gy + 7 + (float)(down * (.86 + .14 * down)) * (gh - 14);
            void Way(float a, bool closed, params (double X, double Y)[] p) { k.Start(); foreach (var (px, py) in p) k.To(U(px, py), V(py)); k.Stroke(0xffffff, a * e, 1.3f, closed); }
            void Round(double cy, double ry, double from, double to) { k.Start(); for (int i = 0; i <= 20; i++) { double q = (from + (to - from) * i / 20) * Math.PI / 180, py = cy + Math.Sin(q) * ry; k.To(U(Math.Cos(q) * .27, py), V(py)); } k.Stroke(0xffffff, .34f * e, 1.3f); }
            Way(.42f, true, (-1, 0), (1, 0), (1, 1), (-1, 1)); Way(.34f, false, (-1, .5), (1, .5)); Round(.5, .115, 0, 360);
            foreach (bool ours in new[] { false, true })
            {
                double D(double d) => ours ? 1 - d : d;
                Way(.34f, false, (-.58, D(0)), (-.58, D(.155)), (.58, D(.155)), (.58, D(0))); Way(.34f, false, (-.27, D(0)), (-.27, D(.055)), (.27, D(.055)), (.27, D(0)));
                if (ours) Round(.845, .055, 180, 360); else Round(.155, .055, 0, 180);
            }
            float row = (gh - 8) / Math.Max(1, lines.Count);
            float Across(Man m, int line) => mid + (float)(Math.Clamp((m.Side - 11) / (CastMath.Width - 22), 0, 1) * 2 - 1) * (gw / 2 - 52 - 4f * line / lines.Count);
            int plate = Mix(c.Deep, c.Main, .5f);
            for (int line = lines.Count - 1; line >= 0; line--)
            {
                var men = Men.FindAll(m => lines.FindLastIndex(d => m.Deep >= d) == line); men.Sort((a, b) => a.Side.CompareTo(b.Side));
                float room = 100; for (int i = 1; i < men.Count; i++) room = Math.Min(room, Across(men[i], line) - Across(men[i - 1], line) - 4);
                float q = Ease(t, .2f + line * .13f, .35f), top = gy + 4 + (lines.Count - 1 - line + .5f) * row - block / 2 + 6 * (1 - q), size = 13.5f;
                foreach (var m in men) size = Math.Min(size, Math.Max(10.5f, (room - 10) / Math.Max(1f, CastInk.Em(m.Name))));   // one size in a row
                foreach (var m in men)
                {
                    float cx = Across(m, line), my = top + faceHigh / 2, wide = Math.Min(room, CastInk.Em(m.Name) * size + 14), tag = m.Rate.Length == 0 ? 0 : CastInk.Em(m.Rate) * 12.5f + 9, left = cx - (faceHigh + (tag > 0 ? tag + 2 : 0)) / 2, fx = left + faceHigh / 2;
                    k.Box(cx - wide / 2 + 2, top + block - 2.5f, wide - 4, 4, 2, 0x0a2413, .45f * q);   // his shadow on the grass
                    k.Dot(fx, my, faceHigh / 2 + 1.5f, m.Best ? c.To : 0xffffff, q); k.Dot(fx, my, faceHigh / 2, m.Face != null ? 0x55606a : plate, q);
                    if (m.Face != null) k.Show(m.Face, left, top, faceHigh, faceHigh, faceHigh / 2, q); else if (m.No > 0) k.Say(m.No.ToString(CultureInfo.InvariantCulture), left, my, faceHigh, 13, 0xffffff, q, 0);
                    if (tag > 0) { k.Box(left + faceHigh + 3, my - 8.5f, tag, 17, 4, m.Best ? c.To : plate, q); k.Say(m.Rate, left + faceHigh + 3, my, tag, 12.5f, m.Best ? c.On : c.Accent, q, 0); }
                    k.Box(cx - wide / 2, top + faceHigh - 1 + 1.5f, wide, 16, 4, m.Best ? c.To : plate, q); k.Say(m.Name, cx - wide / 2 + 3, top + faceHigh + 8.5f, wide - 6, size, m.Best ? c.On : c.Text, q, 0);
                }
            }
        }
    }

    /// <summary>7. 점수판에서 터지는 골: opens out of FM's score at the top left and closes into it again.</summary>
    internal sealed class CastBoard : CastScene
    {
        internal override bool Slides => false;
        internal string Name = "", When = "", Hs = "", As = "", Crest; internal int Club = 0x143a94; internal bool Theirs;
        internal CastBoard() { Kind = "board"; Length = 5.6f; }
        internal override float Still => 99f;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            float shut = Seg(t, Length - .4f, .4f), e = Ease(t, 0, .4f) * (1 - shut * shut), b = Ease(t, .3f, .4f) * (1 - Seg(t, Length - .55f, .2f)); k.A = 1f - Seg(t, Length - .1f, .1f);
            float x = 8, y = 10, w = 250 + 224 * e, h = 34 + 134 * e; int dark = Mix(Club, 0x000000, .34f);
            k.Box(x, y, w, h, 10 * e, dark);
            for (int i = 0; i < 8; i++)   // stripes that run through the plate; cut at its edges by hand
            {
                float s = x - 60 + (i * 70 + t * 34 % 70), lean = h * .32f; if (s < x || s + 30 + lean > x + w) continue;
                k.Start(); k.To(s + lean, y); k.To(s + 30 + lean, y); k.To(s + 30, y + h); k.To(s, y + h); k.Fill(Club, .75f * e);
            }
            k.Show(Crest, x + 18, y + 26, 114, 114, 0, b);
            float at = x + (Crest != null ? 154 : 24) + 26 * (1 - b);
            k.Say(Theirs ? "실점" : "GOAL", at, y + 52, 200, 62, 0xffffff, b); k.Say(Name, at, y + 106, 200, 25, 0xffffff, b); k.Say(When, at, y + 138, 120, 20, 0xffffff, .85f * b);
            k.Say(Hs + " : " + As, x + w - 128, y + 136, 112, 38, 0xffffff, b, 1);
        }
    }

    /// <summary>8. 흐름이 뒤집힌 순간. Off at first (jacob 12-26 "너무 크고 안이쁘고", "자리만 뺏고"); its id was "flip" in 7.3.0, so a list saved there does not bring it back.
    /// flow-card-v2: one card of 300 × 108, bars that fill its height, ours up. Rows: A = minute under the bar or "", V = theirs (−) … ours (+), On = goals (1 ours, 2 theirs, 3 both); At = the row of the turn.</summary>
    internal sealed class CastFlip : CastScene
    {
        internal const float Wide = 300, High = 108;
        internal CastStore.Show S; internal string Ours, Theirs;   // the crests
        internal CastFlip() { Kind = "flow"; Length = 7f; }
        internal override float Still => 2.2f; internal override string Rests => "flow";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            float e = Ease(t, 0, .35f), x = 14 - 40 * (1 - e), y = 620 - High, x0 = x + 46, y0 = y + 61, half = 27; int n = S.Rows.Count, from = Math.Clamp(S.At, 0, n - 1);
            float step = (Wide - 58) / n; double most = 2; foreach (var r in S.Rows) most = Math.Max(most, Math.Abs(r.V));
            bool up = S.Rows[n - 1].V > 0; int ink = up ? c.Us : c.Them;
            k.Card(14, y, Wide, High); Plate(k, c, x, y, Wide, High, e, 10); k.Box(x + 12, y + 8, 5, 16, 2, ink, e); k.Say(S.Title, x + 24, y + 16, Wide - 36, 16, c.Text, e);
            k.Box(x0 + from * step - 1, y + 30, (n - from) * step + 2, 2 * half + 8, 4, ink, .24f * Ease(t, 1.3f, .4f));   // from the turn on
            Side(S.Sub, Ours, c.Us, y0 - 15); Side(S.Note, Theirs, c.Them, y0 + 15);
            for (int i = 0; i < n; i++)
            {
                var r = S.Rows[i]; float at = x0 + i * step, tall = (float)(Math.Abs(r.V) / most) * half * Ease(t, .1f + i * 1.1f / n, .35f), w = Math.Max(2, step - 1.6f), g = Ease(t, 1f + i * .5f / n, .3f);
                if (r.V != 0) k.Box(at, r.V > 0 ? y0 - tall : y0, w, tall, 0, r.V > 0 ? c.Us : c.Them, e);
                if ((r.On & 1) != 0) Goal(at + w / 2, y0 - half + 1, g); if ((r.On & 2) != 0) Goal(at + w / 2, y0 + half - 1, g);
                if (r.A.Length > 0) k.Say(r.A, Clamp(at + w / 2 - 20, x0 - 8, x + Wide - 46), y + High - 9, 40, 12, c.Dim, e, 0);
            }
            k.Line(x0, y0, x0 + n * step, y0, 0xffffff, .55f * e, 1);
            void Side(string name, string crest, int rgb, float at) { if (crest != null) k.Show(crest, x + 11, at - 13, 26, 26, 0, e); else { k.Dot(x + 24, at, 10, rgb, e); k.Say(name.Length > 0 ? name.Substring(0, 1) : "", x + 14, at, 20, 13, 0xffffff, e, 0); } }
            void Goal(float gx, float gy, float a) { k.Dot(gx, gy, 6.5f, c.Deep, a); k.Dot(gx, gy, 5, 0xffffff, a); k.Dot(gx, gy, 2, 0x20242c, a); }
        }
    }

    /// <summary>9. 추격 순위 탑: our line and the one above and below it. Rows: A = place, B = club, C = points (ours) or how many more or fewer than ours,
    /// On = ours, Ink = club colour, V = row it had before (0 …), W of ours = places moved (up +).</summary>
    internal sealed class CastTower : CastScene
    {
        internal const float Wide = 320;
        internal CastStore.Show S;
        internal CastTower() { Kind = "tower"; Length = 7f; }
        internal override string Rests => "rank";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float row = 33, more = 11; int n = Math.Min(4, S.Rows.Count), us = Math.Max(0, S.Rows.FindIndex(r => r.On == 1)); bool foot = S.Note.Length > 0;
            float e = Ease(t, 0, .35f), m = Ease(t, .9f, .6f), h = n * row + more + (foot ? 34 : 6), x = 14 - 40 * (1 - e), y = 620 - h;
            k.Card(14, y, Wide, h); Plate(k, c, x, y, Wide, h, e);
            float Now(int i) => Math.Min((float)S.Rows[i].V, n - 1) + (i - Math.Min((float)S.Rows[i].V, n - 1)) * m; float ours = Now(us);
            for (int pass = 0; pass < 2; pass++)
                for (int i = 0; i < n; i++)
                {
                    var r = S.Rows[i]; bool me = i == us; if (me != (pass == 1)) continue;   // ours on top when two change places
                    float at = y + Now(i) * row + (me ? 0 : more * Clamp(Now(i) - ours, 0, 1)), high = me ? row + more : row, mid = at + high / 2, size = me ? 20 : 17; int ink = me ? c.On : c.Dim;
                    if (me) k.Band(x, at, Wide, high, i == 0 && m >= 1 ? 10 : 0, false, c.From, c.To, e);
                    k.Say(r.A, x + 6, mid, 30, size, ink, e, 0); k.Box(x + 40, mid - 10, 5, 20, 2, Seen(r.Ink, c.Dim), e);
                    float value = Em(r.C) * size + 6, moved = me && r.W != 0 ? 44 : 0; k.Say(r.B, x + 54, mid, Wide - 54 - value - moved - 20, size, ink, e); k.Say(r.C, x + Wide - 12 - value, mid, value, size, ink, e, 1);
                    if (moved > 0)
                    {
                        float b = Ease(t, 1.5f, .3f), bx = x + 54 + Math.Min(Em(r.B) * size, Wide - 54 - value - moved - 20) + 8; bool up = r.W > 0; int mark = up ? 0x0f7a3c : 0xb3263a;
                        k.Box(bx, mid - 10, 36, 20, 5, 0xffffff, b); k.Start(); k.To(bx + 5, mid + (up ? 5 : -5)); k.To(bx + 11, mid + (up ? -5 : 5)); k.To(bx + 17, mid + (up ? 5 : -5)); k.Fill(mark, b); k.Say(Math.Abs((int)r.W).ToString(), bx + 17, mid, 17, 14, mark, b, 0);
                    }
                }
            if (foot) { float at = y + n * row + more; k.Box(x + 10, at, Wide - 20, 1, 0, Mix(c.Main, 0xffffff, .2f), e); k.Say(S.Note, x + 14, at + 17, Wide - 28, 16.5f, 0xffc94d, Ease(t, 1.6f, .4f)); }
        }
    }

    /// <summary>10. 따라잡아야 할 기록 선. Rows: B = name, V = points, On = this season; Mark = the line, Tag = its words.
    /// race-small-v1 (jacob 12-26, a wide plate over FM's half-time figures: "가려"): one small card in the empty left end of the head strip of FM's result page, beside the crests.</summary>
    internal sealed class CastRace : CastScene
    {
        internal const float X = 34, Y = 98, Wide = 446, High = 112;   // the club's name begins at 530, the line-ups under 224
        internal CastStore.Show S;
        internal CastRace() { Kind = "race"; Length = 9f; }
        internal override string Place => "race"; internal override bool Low => false;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float x0 = X + 132, row = 25; int n = Math.Min(3, S.Rows.Count); float e = Ease(t, 0, .4f), run = Ease(t, .3f, 1.5f), h = High - (3 - n) * row; double most = double.IsNaN(S.Mark) ? 1 : S.Mark;
            foreach (var r in S.Rows) most = Math.Max(most, r.V);
            float At(double v) => x0 + (float)(v / (most * 1.05)) * (X + Wide - 12 - x0);
            k.Card(X, Y, Wide, h); Plate(k, c, X, Y, Wide, h, e, 10); k.Say(S.Title, X + 14, Y + 17, 240, 18, c.Text, e);
            for (int i = 0; i < n; i++)
            {
                var r = S.Rows[i]; float top = Y + 34 + i * row, x = At(r.V * run); bool us = r.On == 1, inside = x - x0 > 64;
                float end = inside ? x - 6 : x + 62; if (!double.IsNaN(S.Mark) && At(S.Mark) is var line && end > line - 6 && end - 56 < line + 6) end = line - x0 > 70 ? line - 8 : line + 64;   // never under the yellow line (jacob 12-26, a picture)
                k.Say(r.B, X + 14, top + 10, 110, 16, us ? c.Text : c.Dim, e);
                if (us) k.Field(x0, top, x - x0, 21, 0, 0, c.From, c.To, e); else k.Box(x0, top, x - x0, 21, 3, Mix(c.Main, 0xffffff, .42f), e);
                k.Say((int)Math.Round(r.V * run) + "점", end - 56, top + 10, 56, 16, 0xffffff, e * Seg(t, .6f, .3f), 1);
            }
            if (double.IsNaN(S.Mark)) return;
            float b = Ease(t, 1f, .4f), mx = At(S.Mark), w = Em(S.Tag) * 15 + 20;
            k.Line(mx, Y + 28, mx, Y + h - 6, 0xffd84d, b, 3); k.Box(X + Wide - 10 - w, Y + 5, w, 24, 6, 0xffd84d, b); k.Say(S.Tag, X + Wide - 10 - w + 4, Y + 17, w - 8, 15, 0x2a1500, b, 0);
        }
    }

    /// <summary>11. 오늘의 맞대결. Rows: A ours, B what, C theirs, On 1 = ours is better, 2 = theirs. Title/Tag = our man and his club and job, Sub/Note = theirs.
    /// duel-strip-v3 (PC 12-26: a card of 142 still lay over the corner of FM's line-up, whose foot is at 715): a low strip under it, the figures side by side.
    /// The better figure is larger and has the longer half of the bar, so it is not told by a colour alone.</summary>
    internal sealed class CastDuel : CastScene
    {
        internal const float Wide = 780, High = 94, Gap = 6;   // from 718 to 812
        internal CastStore.Show S; internal string Face, Foe;
        internal CastDuel() { Kind = "duel"; Length = 8.5f; }
        internal override string Place => "duel"; internal override string Rests => "all";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float side = 126; float top = k.H - Gap - High;
            float e = Ease(t, 0, .4f), x = 14 - 40 * (1 - e), y = top, mid = x + Wide / 2; int n = Math.Min(5, S.Rows.Count), deep = Mix(c.Deep, c.Main, .3f), us = Vivid(c.Us), them = Vivid(c.Them);
            k.Card(14, top, Wide, High); k.Box(x, y, Wide, High, 10, deep, e);
            Club(x, S.Title, S.Tag, Face, (int)S.Mark, us, false); Club(x + Wide - side, S.Sub, S.Note, Foe, S.At, them, true);
            k.Band(mid - 74, y + 5, 148, 22, 6, true, c.From, c.To, e); k.Say("오늘의 맞대결", mid - 70, y + 16, 140, 15, c.On, e, 0);
            float col = (Wide - 2 * side - 8) / Math.Max(1, n);
            for (int i = 0; i < n; i++)
            {
                var r = S.Rows[i]; float at = x + side + 4 + i * col, cx = at + col / 2, go = Ease(t, .35f + i * .1f, .6f), bar = col - 20; double a = Figure(r.A), b = Figure(r.C), less = Math.Max(a, b) > 0 ? Math.Min(a, b) / Math.Max(a, b) : 1;
                if (i > 0) k.Box(at - .5f, y + 38, 1, High - 48, 0, Mix(deep, 0xffffff, .2f), e);
                k.Say(r.B, at + 4, y + 40, col - 8, 13.5f, c.Dim, e, 0);
                Half(r.A, r.On != 2, us, -1); Half(r.C, r.On != 1, them, 1);
                void Half(string value, bool best, int rgb, int way)
                {
                    float room = bar / 2 - 2, len = Math.Max(3, room * (best ? 1 : (float)Math.Min(less, .94)) * go), from = cx + way * 2;
                    k.Say(value, way < 0 ? cx - col / 2 + 4 : cx + 4, y + 61, col / 2 - 8, best ? 21 : 16, best ? 0xffffff : c.Dim, e, 0);
                    k.Box(way < 0 ? from - room : from, y + 77, room, 8, 2, Mix(deep, 0xffffff, .12f), e); k.Box(way < 0 ? from - len : from, y + 77, len, 8, 2, best ? rgb : Mix(rgb, 0x8a8494, .7f), e);
                }
            }
            void Club(float at, string name, string job, string face, int no, int club, bool right)
            {
                int dark = Mix(club, 0x000000, .12f);   // the clear colour at the outer edge, running into the card
                k.Field(right ? at : at + 9, y, side - 9, High, 0, 0, right ? deep : dark, right ? dark : deep, e);
                k.Box(right ? at + side - 10 : at, y, 10, High, right ? 0 : 10, right ? 10 : 0, right ? 10 : 0, right ? 0 : 10, dark, e);
                float cx = at + side / 2, cy = y + 30;
                if (S.At == 0) { if (face != null) k.Show(face, cx - 25, cy - 25, 50, 50, 0, e); }   // two clubs: the crest as it is
                else { k.Dot(cx, cy, 26, 0xffffff, e); k.Dot(cx, cy, 24, dark, e); if (face != null) k.Show(face, cx - 24, cy - 24, 48, 48, 24, e); else if (no > 0) k.Say(no.ToString(), cx - 22, cy, 44, 25, 0xffffff, e, 0); }
                k.Say(name, at + 5, y + 67, side - 10, 16.5f, 0xffffff, e, 0); k.Say(job, at + 5, y + 83, side - 10, 12.5f, 0xf3ecf8, e, 0);
            }
        }
        // "3위" = 3, "7.4" = 7.4
        private static double Figure(string text) { int n = 0; while (n < text.Length && (char.IsDigit(text[n]) || text[n] == '.')) n++; return double.TryParse(text.Substring(0, n), NumberStyles.Float, CultureInfo.InvariantCulture, out double v) ? v : 0; }
    }

    /// <summary>12. 우승·승격 포인트: a band at the bottom left with the trophy of the competition standing out of it (jacob 12-26 "가능하면 그 대회 트로피나오게").
    /// Mark 1 = it is the danger of going down; then, and when staying up is at stake, a sign stands in for the trophy.</summary>
    internal sealed class CastPoint : CastScene
    {
        internal CastStore.Show S; internal string Trophy;   // the key of its picture, null = none (yet)
        internal CastPoint() { Kind = "point"; Length = 8f; }
        internal override float Still => 1.6f;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float h = 68, cup = 98; bool down = S.Mark == 1, stay = S.Title.StartsWith("잔류", StringComparison.Ordinal), up = S.Title.StartsWith("승격", StringComparison.Ordinal);
            int ink = down ? 0xff5a4d : stay ? 0x4fd18b : up ? 0xcfd8e6 : 0xffc93c; float tile = 90, w = Clamp(tile + 14 + Math.Max(Em(S.Sub) * 20.5f, Em(S.Title) * 17) + 20, 250, 420), e = Ease(t, 0, .4f), x = 14 - 40 * (1 - e), y = 620 - h, tall = Trophy != null ? 108 : h;
            k.Card(14, 620 - tall, w, tall); k.Box(x, y, w, h, 10, ink, e); k.Box(x, y, w, h - 4, 10, 10, 6, 6, Mix(c.Deep, c.Main, .5f), e);
            const int steps = 14; int pale = Mix(ink, 0xffffff, .62f);   // the slanted tile, brighter to the right
            k.Box(x, y, 14, h - 4, 10, 0, 0, 6, ink, e);
            for (int i = 0; i < steps; i++) { float a = x + 10 + (tile - 22) * i / steps, b = x + 10 + (tile - 22) * Math.Min(steps, i + 2) / steps, lean = 12f; k.Start(); k.To(a + lean * i / steps, y); k.To(b + lean * Math.Min(steps, i + 2) / steps, y); k.To(b, y + h - 4); k.To(a, y + h - 4); k.Fill(Mix(ink, pale, i / (steps - 1f)), e); }
            float mx = x + 41, my = y + 32, pop = Ease(t, .2f, .5f);
            if (Trophy != null) k.Show(Trophy, x + 4, y + h - 8 - cup + 14 * (1 - pop), 78, cup, 0, pop);
            else
            {
                k.Dot(mx, my, 22, 0x2a1500, pop); k.Start();
                if (down) { k.To(mx - 5, my - 12); k.To(mx + 5, my - 12); k.To(mx + 5, my); k.To(mx + 12, my); k.To(mx, my + 13); k.To(mx - 12, my); k.To(mx - 5, my); k.Fill(ink, pop); }
                else if (stay) { k.To(mx - 10, my); k.To(mx - 3, my + 8); k.To(mx + 11, my - 8); k.Stroke(ink, pop, 5); }
                else { for (int i = 0; i < 10; i++) { double q = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 == 0 ? 15 : 6.4; k.To(mx + (float)(Math.Cos(q) * r), my + (float)(Math.Sin(q) * r)); } k.Fill(ink, pop); }
            }
            float at = x + tile + 14, room = w - tile - 26, s = Ease(t, .25f, .35f); k.Say(S.Title, at, y + 20, room, 17, ink, s); k.Say(S.Sub, at, y + 44, room, 20.5f, c.Text, s);
        }
    }

    /// <summary>cast-tactic-v1 (jacob 12-26, card "추천 다섯 가지"): one card for the new tactical graphics: title and minute, the small pitch, one line under it.</summary>
    internal abstract class CastPlate : CastScene
    {
        internal const float Wide = 372, High = 196, Line = 30;
        internal string When = "";
        protected const int Gold = 0xffc94d;

        protected (CastPitch P, float X, float Y, float E) Open(CastInk k, CastTone c, string title, float t)
        {
            var (x, y) = Card(k, c, title, When, Wide, High, t); float e = Ease(t, 0, .35f); var p = new CastPitch(k, x, y + 34, Wide, High - 34 - Line, e); p.Ground(0); return (p, x, y, e);
        }

        protected static void Under(CastInk k, CastTone c, float x, float y, string left, string right, float e)
        {
            float side = right.Length > 0 ? Em(right) * 17 + 4 : 0; k.Say(left, x + 12, y + High - Line / 2, Wide - 36 - side, 17, c.Text, e); k.Say(right, x + Wide - 12 - side, y + High - Line / 2, side, 17, Gold, e, 1);
        }

        /// <summary>An arrow between two words: FM's font may have none.</summary>
        protected static void Point(CastInk k, float x, float y, float w, int rgb, float a, float wide)
        {
            float head = wide * 2.6f; k.Line(x, y, x + w - 1, y, rgb, a, wide); k.Start(); k.To(x + w - head, y - head); k.To(x + w, y); k.To(x + w - head, y + head); k.Stroke(rgb, a, wide);
        }

        private static int Off(int a, int b) => Math.Abs((a >> 16 & 255) - (b >> 16 & 255)) + Math.Abs((a >> 8 & 255) - (b >> 8 & 255)) + Math.Abs((a & 255) - (b & 255));
        /// <summary>The ring under a man of that colour: gold, or light blue under a yellow shirt.</summary>
        protected static int Mark(int foe) => Off(foe, Gold) < 170 ? 0x7fe0ff : Gold;

        /// <summary>Their colour, dark when it could be taken for one of ours (white, or the bright one of the card).</summary>
        protected static int Foe(CastTone c)
        {
            int them = Vivid(c.Them); return Off(them, 0xffffff) < 190 || Off(them, c.To) < 110 ? 0x2e3647 : them;
        }
    }

    /// <summary>16. 상대를 넘긴 패스: the ball in the air, and a gold ring under every opponent it left behind.</summary>
    internal sealed class CastOver : CastPlate
    {
        internal CastPlay.Pass Pass; internal string From = "", To = "";
        internal CastOver() { Kind = "over"; Length = 6f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var (p, x, y, e) = Open(k, c, "상대 " + Pass.Beaten + "명을 넘긴 패스", t); int foe = Foe(c); float fly = Ease(t, .4f, .9f), b = Ease(t, 1.1f, .4f);
            int mark = Mark(foe); foreach (var m in Pass.Foes) if (m.Hot) p.Disc(m.X, m.Y, 11.5f * (.6f + .4f * b), mark, .34f * b, mark);
            p.Disc(Pass.X1, Pass.Y1, 11.5f, c.To, .45f * b, c.To);
            Pass.Foes.Sort((a, d) => a.Y.CompareTo(d.Y)); foreach (var m in Pass.Foes) p.Pin(m.X, m.Y, 7, foe, e);
            p.Pin(Pass.X0, Pass.Y0, 8, 0xffffff, e); p.Pin(Pass.X1, Pass.Y1, 8.5f, c.To, e);
            float u0 = p.U(Pass.X0, Pass.Y0), v0 = p.V(Pass.Y0) - 6, u1 = p.U(Pass.X1, Pass.Y1), v1 = p.V(Pass.Y1) - 6; p.Fly(u0, v0, u1, v1, Clamp((float)Pass.Metres * .55f, 8, 20), fly, CastPitch.Ball, 4.5f);
            string far = (int)Math.Round(Pass.Metres) + "m"; float room = Wide - 24 - Em(far) * 17 - 4 - 14 - 34, size = Math.Min(17, room / Math.Max(1, Em(From) + Em(To))), a1 = Em(From) * size + 2, at = x + 12, mid = y + High - Line / 2;
            k.Say(From, at, mid, a1, size, c.Text, e); Point(k, at + a1 + 7, mid, 18, c.Text, e, 2); k.Say(To, at + a1 + 33, mid, Em(To) * size + 2, size, c.Text, e); k.Say(far, x + Wide - 12 - 70, mid, 70, 17, Gold, e, 1);
        }
    }

    /// <summary>17. 수적 우위: the side of their half where more of ours stand.</summary>
    internal sealed class CastMore : CastPlate
    {
        internal CastPlay.More S;
        internal CastMore() { Kind = "more"; Length = 6f; }
        internal string Side => S.Left ? "왼쪽" : "오른쪽";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var (p, x, y, e) = Open(k, c, S.Ball ? Side + "에 우리가 더 많아요" : Side + "이 비었어요", t); int foe = Foe(c); float z = Ease(t, .3f, .5f), b = Ease(t, .7f, .4f); double to = S.From + (S.To - S.From) * z;
            p.Quad(S.From, S.Low, to, S.Low, to, S.High, S.From, S.High, c.To, .32f); Dashes(S.From, S.Low, to, S.Low); Dashes(to, S.Low, to, S.High); Dashes(to, S.High, S.From, S.High); Dashes(S.From, S.High, S.From, S.Low);
            var all = new List<(CastPlay.Dot D, bool Us)>(); foreach (var m in S.Ours) all.Add((m, true)); foreach (var m in S.Foes) all.Add((m, false)); all.Sort((a, d) => a.D.Y.CompareTo(d.D.Y));
            foreach (var (d, us) in all) p.Pin(d.X, d.Y, d.Hot && us ? 8.5f : 7, !us ? foe : d.Hot ? c.To : 0xffffff, e);
            double my = (S.Low + S.High) / 2; string text = S.Us + " 대 " + S.Them; p.Tell(text, p.U(S.From, my) - 8, p.V(my) + (S.Left ? 4 : -4), 25, 0xffffff, b, 1);
            Under(k, c, x, y, "우리 " + Count(S.Us) + ", 상대 " + Count(S.Them), Side + " 앞", e);
            void Dashes(double ax, double ay, double bx, double by) { double far = Math.Sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by)); for (double d = 0; d < far; d += 4.4) { double q = d / far, r = Math.Min(1, (d + 2.6) / far); p.Way(1, 1.8f, 0xffffff, false, (ax + (bx - ax) * q, ay + (by - ay) * q), (ax + (bx - ax) * r, ay + (by - ay) * r)); } }
        }
        private static string Count(int n) => n switch { 0 => "없음", 1 => "하나", 2 => "둘", 3 => "셋", 4 => "넷", 5 => "다섯", _ => n + "명" };
    }

    /// <summary>18. 역습 시계: the way of the ball from where it was won to the shot.</summary>
    internal sealed class CastCount : CastPlate
    {
        internal CastPlay.Break S;
        internal CastCount() { Kind = "count"; Length = 6f; }
        internal int Seconds => Math.Max(1, (int)Math.Round(S.Seconds));
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const int ink = 0x7fe0ff; var (p, x, y, e) = Open(k, c, "뺏고 " + Seconds + "초 만에 슛", t); int foe = Foe(c), n = S.Way.Count - 1; var a = S.Way[0]; var z = S.Way[n]; float run = Seg(t, .4f, 1.3f) * n, shot = Ease(t, 1.7f, .35f);
            p.Disc(a.X, a.Y, 13, ink, .45f, ink);
            S.Foes.Sort((m, d) => m.Y.CompareTo(d.Y)); foreach (var m in S.Foes) p.Pin(m.X, m.Y, 7, foe, e);
            for (int pass = 0; pass < 2; pass++)
                for (int i = 0; i < n && i < run; i++)
                {
                    var g = S.Way[i]; var h = S.Way[i + 1]; float q = Math.Min(1, run - i), wide = 3 + 3f * i / Math.Max(1, n - 1); double hx = g.X + (h.X - g.X) * q, hy = g.Y + (h.Y - g.Y) * q;
                    if (pass == 0) p.Way(1, wide + 2.4f, CastPitch.Shade, false, (g.X, g.Y), (hx, hy)); else { p.Way(1, wide, ink, false, (g.X, g.Y), (hx, hy)); k.Dot(p.U(hx, hy), p.V(hy), wide / 2, ink, e); }
                }
            if (shot > 0) p.Way(1, 3.4f, c.To, false, (z.X, z.Y), (z.X + (CastMath.Length - z.X) * shot, z.Y + (34 - z.Y) * shot));
            p.Pin(z.X, z.Y, 8.5f, c.To, Ease(t, 1.3f, .3f));
            float u = p.U(a.X, a.Y), v = p.V(a.Y); p.Tell("여기서 뺏음", u, v + 20 > p.Foot - 11 ? v - 18 : v + 19, 14, 0xffffff, Ease(t, .3f, .3f));
            Under(k, c, x, y, (int)Math.Round(S.Metres) + "m 전진", "슛까지 " + Seconds + "초", e);
        }
    }

    /// <summary>19. 상대가 바꿨다: their men go from the old seats to the new ones. They play to the left here, against ours.</summary>
    internal sealed class CastTurn : CastPlate
    {
        internal string From = "", To = ""; internal readonly List<CastPlay.Seat> Seats = new();
        internal CastTurn() { Kind = "turn"; Length = 7f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var (p, x, y, e) = Open(k, c, "상대가 바꿨어요", t); int foe = Foe(c); float go = Seg(t, .9f, 1f); go = go * go * (3 - 2 * go);
            var now = new List<(double X, double Y)>();
            foreach (var s in Seats)
            {
                double x0 = CastMath.Length - s.X0, y0 = CastMath.Width - s.Y0, x1 = CastMath.Length - s.X1, y1 = CastMath.Width - s.Y1, mx = x0 + (x1 - x0) * go, my = y0 + (y1 - y0) * go; now.Add((mx, my));
                if (Math.Abs(x0 - x1) + Math.Abs(y0 - y1) < 3) continue;
                p.Disc(x0, y0, 8, 0xffffff, .12f, 0xe6ede8); if (go > 0) p.Way(.75f, 1.8f, 0xffffff, false, (x0, y0), (mx, my));
            }
            now.Sort((a, b) => a.Y.CompareTo(b.Y)); foreach (var (mx, my) in now) p.Pin(mx, my, 7.5f, foe, e);
            float mid = y + High - Line / 2, w = Em(To) * 20 + 4; k.Say(From, x + 12, mid, 120, 17, c.Dim, e); k.Say(To, x + Wide - 12 - w, mid, w, 20, c.Accent, e, 1);
            Point(k, x + Wide / 2 - 26, mid, 52 * Math.Max(.35f, go), c.To, e, 2.4f);
        }
    }

    /// <summary>20. 전술 바꾼 뒤: shots and expected goals of ours in the ten minutes before and after a change.</summary>
    internal sealed class CastAfter : CastPlate
    {
        internal CastPlay.After S;
        internal CastAfter() { Kind = "after"; Length = 7f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            bool shots = S.Shots0 != null; float high = shots ? 176 : 122, e = Ease(t, 0, .35f), at; var (x, y) = Card(k, c, S.Title, When, Wide, high, t); at = y + 44; int grey = Mix(c.Main, 0xffffff, .42f);
            if (shots) { Pair("슈팅", S.Shots0.Value, S.Shots1.Value, "0", .3f); at += 54; }
            Pair("xG", S.Xg0, S.Xg1, "0.00", .45f);
            float foot = y + high - 15; k.Box(x + 12, foot - 6, 12, 12, 3, grey, e); k.Say("바꾸기 전 10분", x + 29, foot, 130, 14.5f, c.Dim, e); float w = Em("바꾼 뒤 10분") * 14.5f + 3; k.Box(x + Wide - 12 - w - 17, foot - 6, 12, 12, 3, c.To, e); k.Say("바꾼 뒤 10분", x + Wide - 12 - w, foot, w, 14.5f, c.Text, e);
            void Pair(string name, double was, double now, string form, float from)
            {
                const float left = 74, room = 216; double most = Math.Max(Math.Max(was, now), .01); float a = Math.Max(5, (float)(was / most) * room) * Ease(t, from, .6f), b = Math.Max(5, (float)(now / most) * room) * Ease(t, from + .35f, .7f);
                k.Say(name, x + 14, at + 19, 56, 17, c.Text, e); k.Box(x + left, at, a, 15, 4, grey, e); k.Say(was.ToString(form, CultureInfo.InvariantCulture), x + left + a + 8, at + 8, 60, 16, c.Dim, e);
                if (b > 12) k.Band(x + left, at + 19, b, 17, 4, true, c.From, c.To, e); else k.Box(x + left, at + 19, b, 17, 2, c.To, e); k.Say(now.ToString(form, CultureInfo.InvariantCulture), x + left + b + 8, at + 28, 60, 19, 0xffffff, e);
            }
        }
    }
}
