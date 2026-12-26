using System;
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
        internal string Kind; internal float Length = 6f;
        /// <summary>Drawn on the pitch, so it has to follow the camera in every frame.</summary>
        internal virtual bool Grass => false;
        /// <summary>The first second from which nothing moves any more.</summary>
        internal virtual float Still => 2.4f;
        /// <summary>The 정보판 and the 비서 rest while it is up. "" = no; "rank" = only while the board shows the table; "all" = always.</summary>
        internal virtual string Rests => "";
        internal abstract void Draw(CastInk k, CastTone c, ICastEye eye, float t);

        internal void Frame(CastInk k, CastTone c, ICastEye eye, float t)
        {
            k.A = 1f - Seg(t, Length - Leave, Leave);
            Draw(k, c, eye, t);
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
            Plate(k, c, x, y, w, h, e); k.Field(x, y, w, 34, 0, 0, c.From, c.To, e);
            k.Say(title, x + 12, y + 17, w * (right.Length > 0 ? .6f : 1f) - 24, 19, c.On, e); k.Say(right, x + w * .6f, y + 17, w * .4f - 12, 17, c.On, e, 1);
            return (x, y);
        }

        protected static float Clamp(float v, float lo, float hi) => v < lo ? lo : v > hi ? hi : v;
    }

    /// <summary>2. 공격 방향: three lanes of a small pitch, each arrow as long as its share.</summary>
    internal sealed class CastDir : CastScene
    {
        internal int[] Shares; internal string When = "";
        internal CastDir() { Kind = "dir"; Length = 6.2f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float w = 380, row = 36; float e = Ease(t, 0, .35f); var (x, y) = Card(k, c, Title(), When, w, 34 + 3 * row + 16, t);
            int most = 0; for (int i = 1; i < 3; i++) if (Shares[i] > Shares[most]) most = i;
            for (int i = 0; i < 3; i++)
            {
                float at = y + 42 + i * row, mid = at + (row - 3) / 2, x0 = x + 84, len = 40 + (w - 84 - 62 - 40 - 16) * Shares[i] / Math.Max(1f, Shares[most]), go = 24 + (len - 24) * Ease(t, .25f + i * .15f, .8f); bool hot = i == most;
                k.Box(x + 8, at, w - 16, row - 3, 4, i % 2 == 0 ? 0x2f7d3a : 0x378843, e);
                k.Say(i == 0 ? "왼쪽" : i == 1 ? "가운데" : "오른쪽", x + 18, mid, 62, 17, 0xffffff, e);
                int ink = hot ? c.To : 0xffffff; float a = (hot ? 1f : .75f) * e;
                k.Start(); k.To(x0, mid - 7); k.To(x0 + go - 16, mid - 7); k.To(x0 + go - 16, mid - 14); k.To(x0 + go, mid); k.To(x0 + go - 16, mid + 14); k.To(x0 + go - 16, mid + 7); k.To(x0, mid + 7); k.Fill(ink, a);
                k.Say(Pct(Shares[i]), x + w - 72, mid, 56, 19, 0xffffff, e, 1);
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
            Circle(k, eye, _x, _y, 1.9 * e, 0, 360, 0xffffff, .9f, 2.6f);
            Circle(k, eye, _x, _y, 2.5 * e, t * 70, t * 70 + 230, c.To, 1f, 5f);
            bool left = u > k.W - 470; float w = 344, h = 88, s = left ? -1 : 1, px = Clamp(left ? u - 100 - w : u + 100, 12, k.W - w - 12), py = Clamp(v - 128, 96, k.H - 200);
            k.Start(); k.To(u + s * 26, v - 10); k.To(u + s * (26 + 38 * b), v - 10 - (v - 10 - py - h / 2) * b); k.To(left ? px + w : px, py + h / 2); k.Stroke(0xffffff, .9f * b, 2.4f);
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
                Circle(k, eye, m.X, m.Y, 1.5 * e, 0, 360, m.Hot ? c.To : c.Us, .42f, 0); Circle(k, eye, m.X, m.Y, 1.5 * e, 0, 360, 0xffffff, .9f, 2);
                k.Line(u, py + 50, u, top, 0xffffff, e, 2);
                if (m.Hot) k.Field(px, py, w, 50, 0, 0, c.From, c.To, e); else Plate(k, c, px, py, w, 50, e, 8);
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
            const int ink = 0x7fe0ff; int n = Way.Count - 1; if (n < 1) return;
            float lx = 0, ly = 0, shown = Ease(t, 0, .35f); bool was = false;
            for (int i = 0; i <= 28; i++)
            {
                double q = i / 28.0 * shown, f = q * n; int j = Math.Min(n - 1, (int)f); f -= j;
                double x = Way[j].X + (Way[j + 1].X - Way[j].X) * f, y = Way[j].Y + (Way[j + 1].Y - Way[j].Y) * f;
                if (!eye.Spot(x, y, High * 4 * q * (1 - q), out float u, out float v)) { was = false; continue; }
                if (was) k.Line(lx, ly, u, v, ink, .06f + (float)q * .85f, 2.5f + (float)q * 6f);
                lx = u; ly = v; was = true;
            }
            var end = Way[n]; Circle(k, eye, end.X, end.Y, 1.7 * Ease(t, .3f, .3f), 0, 360, ink, .95f, 3.2f);
            float b = Ease(t, .35f, .3f); if (!was || lx < 0 || lx > k.W || ly < 60 || ly > k.H - 110) return;
            float px = Clamp(lx + 34, 12, k.W - 232), py = Clamp(ly - 96, 92, k.H - 240);
            Plate(k, c, px, py, 220, 74, b); k.Say(Metres + "m", px + 16, py + 27, 188, 33, ink, b); k.Say(Who, px + 16, py + 56, 188, 17, c.Text, b);
        }
    }

    /// <summary>4. 골이 된 길: the passes that led to the goal, numbers on a small pitch and the names beside it.</summary>
    internal sealed class CastPath : CastScene
    {
        internal CastMath.GoalPath Path; internal readonly List<string> Names = new();
        internal CastPath() { Kind = "path"; Length = 7f; }
        internal const float Wide = 430, High = 34 + 244 * .648f + 20;
        internal float X = 14, Y = 330;
        /// <summary>jacob 12-26 "저 선수카드 밑으로보내면좋을듯", "아니면 오른쪽 상단이나": right under the scorer card; no room between it and FM's line of words =
        /// at the top right, between FM's replay box and the chat. The card in units of CastInk, w 0 = none is up. True = the place is another one.</summary>
        internal bool Seat(float cx, float cy, float cw, float ch, float wide)
        {
            const float Gap = 8, Floor = 624;
            float x = 14, y = 330;
            bool Free(float a, float b) => cw <= 0 || a >= cx + cw + Gap - 1 || a + Wide <= cx - Gap + 1 || b >= cy + ch + Gap - 1 || b + High <= cy - Gap + 1;
            if (cw > 0 && cx + cw / 2 < wide / 2) { x = Math.Max(8, cx); y = cy + ch + Gap; }
            if (y + High > Floor || !Free(x, y)) { x = wide - Wide - 14; y = 100; if (!Free(x, y)) { x = 14; y = Floor - High; } }
            if (Math.Abs(x - X) < 3 && Math.Abs(y - Y) < 3) return false;
            X = x; Y = y; return true;
        }
        internal override float Still => 3.8f;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var P = Path.Touches; int n = P.Count; const float w = Wide, pw = 244, ph = pw * .648f; float step = Math.Min(.5f, 2.4f / n), e = Ease(t, 0, .35f);
            var (x, y) = Card(k, c, "골이 된 길", "패스 " + Path.Passes + "번, " + Math.Max(1, (int)Math.Round(Path.Seconds)) + "초", w, High, t, X, Y);
            float gx = x + 10, gy = y + 44;
            k.Box(gx, gy, pw, ph, 3, 0x2f7d3a, e); for (int i = 0; i < 5; i++) k.Box(gx + pw * i / 5, gy, pw / 10, ph, 0, 0x378843, e);
            k.Start(); k.To(gx, gy); k.To(gx + pw, gy); k.To(gx + pw, gy + ph); k.To(gx, gy + ph); k.Stroke(0xffffff, .7f * e, 1.5f, true); k.Line(gx + pw / 2, gy, gx + pw / 2, gy + ph, 0xffffff, .6f * e, 1.5f);
            bool turn = Path.GoalX < CastMath.Length / 2;   // we always play to the right here, whichever goal it was in the match
            float U(double m) => gx + (float)((turn ? CastMath.Length - m : m) / CastMath.Length) * pw;
            float V(double m) => gy + (float)((turn ? CastMath.Width - m : m) / CastMath.Width) * ph;
            for (int i = 0; i < n; i++)
            {
                float q = Seg(t, .4f + i * step, step); if (q <= 0f) break;
                bool shot = i == n - 1; double tx = shot ? Path.GoalX : P[i + 1].X, ty = shot ? Path.GoalY : P[i + 1].Y;
                k.Line(U(P[i].X), V(P[i].Y), U(P[i].ToX), V(P[i].ToY), 0xffffff, .8f, 1.6f);   // he carries it first (thin), then it goes on
                k.Line(U(P[i].ToX), V(P[i].ToY), U(P[i].ToX + (tx - P[i].ToX) * q), V(P[i].ToY + (ty - P[i].ToY) * q), shot ? c.To : 0xffffff, 1, shot ? 4.5f : 3);
            }
            float row = Math.Min(27f, ph / n);
            for (int i = 0; i < n; i++)
            {
                float q = Ease(t, .3f + i * step, .3f); if (q <= 0f) break;
                bool shot = i == n - 1; int fill = shot ? c.To : 0xffffff, ink = shot ? c.On : 0x1c0b2e; float ry = gy + row * (i + .5f), rx = gx + pw + 20;
                float dx = Clamp(U(P[i].X), gx + 9, gx + pw - 9), dy = Clamp(V(P[i].Y), gy + 9, gy + ph - 9);
                k.Dot(dx, dy, 9, fill, q); k.Say((i + 1).ToString(), dx - 10, dy, 20, 13, ink, q, 0);
                k.Dot(rx, ry, 9, fill, q); k.Say((i + 1).ToString(), rx - 10, ry, 20, 13, ink, q, 0); k.Say(Names[i], rx + 16, ry, x + w - rx - 24, 17, c.Text, q);
            }
        }
    }

    /// <summary>5. 골 순간 영화 화면: black bars, his name large, the picture between them a little darker.
    /// jacob 12-26 "이건조아" (a picture of 7.3.0): keep this look as it is.</summary>
    internal sealed class CastFilm : CastScene
    {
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
        internal sealed class Man { internal string Name, Rate; internal double Deep, Side; internal bool Best; }   // metres from our goal, and from our left
        internal readonly List<Man> Men = new(); internal string Shape;
        internal CastXi() { Kind = "xi"; Length = 7.5f; }
        internal override float Still => 2f;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float w = 404, row = 45; float e = Ease(t, 0, .35f);
            var lines = new List<double>(); foreach (var m in Men.OrderBy(m => m.Deep)) if (lines.Count == 0 || m.Deep - lines[^1] > 5) lines.Add(m.Deep);
            bool rated = Men.Exists(m => m.Rate.Length > 0); float h = 34 + lines.Count * row + 12;
            var (x, y) = Card(k, c, rated ? "오늘의 선발, 시즌 평점" : "오늘의 선발", Shape ?? "", w, h, t);
            k.Box(x + 8, y + 40, w - 16, h - 48, 4, 0x2f7d3a, e);
            foreach (var m in Men)
            {
                int line = lines.FindLastIndex(d => m.Deep >= d); float q = Ease(t, .2f + line * .15f, .35f), cx = x + 54 + (float)(Math.Clamp((m.Side - 11) / (CastMath.Width - 22), 0, 1)) * (w - 108), cy = y + h - 10 - (line + .5f) * row;
                k.Box(cx - 45, cy - 19, 90, 38, 6, m.Best ? c.To : Mix(c.Deep, c.Main, .5f), q); int ink = m.Best ? c.On : c.Text;
                k.Say(m.Name, cx - 42, rated ? cy - 8 : cy, 84, 15, ink, q, 0); k.Say(m.Rate, cx - 42, cy + 9, 84, 14, m.Best ? c.On : c.Accent, q, 0);
            }
        }
    }

    /// <summary>7. 점수판에서 터지는 골: opens out of FM's score at the top left and closes into it again.</summary>
    internal sealed class CastBoard : CastScene
    {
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
            Plate(k, c, x, y, Wide, High, e, 10); k.Box(x + 12, y + 8, 5, 16, 2, ink, e); k.Say(S.Title, x + 24, y + 16, Wide - 36, 16, c.Text, e);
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

    /// <summary>9. 추격 순위 탑. Rows: A = place, B = club, C = points behind the first, On = ours, Ink = club colour, V = row it had before (0 …).</summary>
    internal sealed class CastTower : CastScene
    {
        internal CastStore.Show S;
        internal CastTower() { Kind = "tower"; Length = 8f; }
        internal override string Rests => "rank";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float w = 290, row = 38; int n = S.Rows.Count; float e = Ease(t, 0, .5f), m = Ease(t, .9f, .6f), x = 14 - 360 * (1 - e), y = S.Mark > 0 ? 192 : 140, foot = S.Note.Length + S.Sub.Length > 0 ? 62 : 8;
            Plate(k, c, x, y, w, 44 + n * row + foot, 1, 12);
            k.Say(S.Title.Length > 0 ? S.Title : "지금 순위", x + 14, y + 22, 150, 20, c.Text); k.Say("1위와 차이", x + 150, y + 23, 126, 16, c.Dim, 1, 1);
            for (int pass = 0; pass < 2; pass++)
                for (int i = 0; i < n; i++)
                {
                    var r = S.Rows[i]; bool us = r.On == 1; if (us != (pass == 1)) continue;   // ours on top when two change places
                    float at = y + 44 + ((float)r.V + (i - (float)r.V) * m) * row;
                    if (us) k.Field(x, at, w, row - 3, 0, 0, c.From, c.To); else k.Box(x, at, w, row - 3, 0, Mix(c.Main, 0xffffff, .04f));
                    int ink = us ? c.On : c.Text; float mid = at + (row - 3) / 2;
                    k.Say(r.A, x + 4, mid, 32, 19, ink, 1, 0); k.Box(x + 40, mid - 12, 6, 24, 3, Seen(r.Ink, c.Dim)); k.Say(r.B, x + 56, mid, 160, 19, ink); k.Say(r.C, x + 216, mid, 60, 18, us ? c.On : c.Dim, 1, 1);
                }
            float b = Ease(t, 1.6f, .4f), f = y + 44 + n * row + 18;
            k.Say(S.Note, x + 14, f, w - 28, 18, c.Text, b); k.Say(S.Sub, x + 14, f + 24, w - 28, 15, c.Dim, b);
        }
    }

    /// <summary>10. 따라잡아야 할 기록 선. Rows: B = name, V = points, On = this season; Mark = the line, Tag = its words.
    /// race-small-v1 (jacob 12-26, a wide plate over FM's half-time figures: "가려"): one small card in the empty left end of the head strip of FM's result page, beside the crests.</summary>
    internal sealed class CastRace : CastScene
    {
        internal const float X = 34, Y = 98, Wide = 446, High = 112;   // the club's name begins at 530, the line-ups under 224
        internal CastStore.Show S;
        internal CastRace() { Kind = "race"; Length = 9f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float x0 = X + 132, row = 25; int n = Math.Min(3, S.Rows.Count); float e = Ease(t, 0, .4f), run = Ease(t, .3f, 1.5f), h = High - (3 - n) * row; double most = double.IsNaN(S.Mark) ? 1 : S.Mark;
            foreach (var r in S.Rows) most = Math.Max(most, r.V);
            float At(double v) => x0 + (float)(v / (most * 1.05)) * (X + Wide - 12 - x0);
            Plate(k, c, X, Y, Wide, h, e, 10); k.Say(S.Title, X + 14, Y + 17, 240, 18, c.Text, e);
            for (int i = 0; i < n; i++)
            {
                var r = S.Rows[i]; float top = Y + 34 + i * row, x = At(r.V * run); bool us = r.On == 1, inside = x - x0 > 64;
                k.Say(r.B, X + 14, top + 10, 110, 16, us ? c.Text : c.Dim, e);
                if (us) k.Field(x0, top, x - x0, 21, 0, 0, c.From, c.To, e); else k.Box(x0, top, x - x0, 21, 3, Mix(c.Main, 0xffffff, .42f), e);
                k.Say((int)Math.Round(r.V * run) + "점", inside ? x - 62 : x + 6, top + 10, 56, 16, 0xffffff, e * Seg(t, .6f, .3f), inside ? 1 : -1);
            }
            if (double.IsNaN(S.Mark)) return;
            float b = Ease(t, 1f, .4f), mx = At(S.Mark), w = Em(S.Tag) * 15 + 20;
            k.Line(mx, Y + 28, mx, Y + h - 6, 0xffd84d, b, 3); k.Box(X + Wide - 10 - w, Y + 5, w, 24, 6, 0xffd84d, b); k.Say(S.Tag, X + Wide - 10 - w + 4, Y + 17, w - 8, 15, 0x2a1500, b, 0);
        }
    }

    /// <summary>11. 오늘의 맞대결. Rows: A ours, B what, C theirs, On 1 = ours is better, 2 = theirs. Title/Tag = our man and his job, Sub/Note = theirs.
    /// duel-strip-v1 (jacob 12-26, a picture of it over FM's line-up): one low strip in the middle, under FM's own line-up (which ends at 651 of 818).</summary>
    internal sealed class CastDuel : CastScene
    {
        internal CastStore.Show S; internal string Face, Foe;
        internal CastDuel() { Kind = "duel"; Length = 8.5f; }
        internal override string Rests => "all";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float w = 1080, side = 250, h = 104;
            float e = Ease(t, 0, .45f), x = (k.W - w) / 2, y = k.H - 134 + 26 * (1 - e), mid = w - 2 * side; int n = Math.Min(5, S.Rows.Count);
            k.Box(x, y, w, h, 12, Mix(c.Deep, c.Main, .5f), e);
            Side(x, S.Title, S.Tag, Face, (int)S.Mark, c.Us, false); Side(x + w - side, S.Sub, S.Note, Foe, S.At, c.Them, true);
            k.Field(x + side, y, mid, 28, 0, 0, c.From, c.To, e); k.Say("오늘의 맞대결", x + side, y + 14, mid, 18, c.On, e, 0);
            float cell = mid / n;
            for (int i = 0; i < n; i++)
            {
                var r = S.Rows[i]; float b = Ease(t, .4f + i * .12f, .35f), at = x + side + cell * i;
                if (i > 0) k.Line(at, y + 42, at, y + h - 12, 0xffffff, .14f * e, 1.5f);
                k.Say(r.B, at + 4, y + 44, cell - 8, 15, c.Dim, b, 0);
                k.Say(r.A, at + 4, y + 76, cell / 2 - 10, 27, r.On == 1 ? c.Accent : c.Text, b, 0); k.Say(r.C, at + cell / 2 + 6, y + 76, cell / 2 - 10, 27, r.On == 2 ? c.Accent : c.Text, b, 0);
                k.Line(at + cell / 2, y + 66, at + cell / 2, y + 86, 0xffffff, .3f * b, 1.5f);
            }
            void Side(float at, string name, string job, string face, int no, int club, bool right)
            {
                int dark = Mix(club, 0x000000, .3f); float pic = right ? at + side - 90 : at + 12, words = right ? at + 10 : at + 100;
                k.Box(at, y, side, h, right ? 0 : 12, right ? 12 : 0, right ? 12 : 0, right ? 0 : 12, dark, e);
                if (face != null) k.Show(face, pic, y + 13, 78, 78, 8, e); else if (no > 0) k.Say(no.ToString(), pic, y + 52, 78, 50, 0xffffff, e, 0);
                k.Say(name, words, y + 41, 140, 26, 0xffffff, e, right ? 1 : -1); k.Say(job, words, y + 73, 140, 16, 0xe6dcf0, e, right ? 1 : -1);
            }
        }
    }

    /// <summary>12. 승격 포인트: a line under FM's score and a soft glow round the edge of the screen. Mark 1 = it is the danger of going down.</summary>
    internal sealed class CastPoint : CastScene
    {
        internal CastStore.Show S;
        internal CastPoint() { Kind = "point"; Length = 8f; }
        internal override float Still => 99f;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            bool down = S.Mark == 1; int ink = down ? 0xff5a4d : 0xffc93c; float e = Ease(t, 0, .4f), beat = .5f + .5f * (float)Math.Sin(t * 4), deep = 26 + 10 * beat;
            const int Steps = 12;
            for (int i = 0; i < Steps; i++) { float d = deep * (1 - i / (float)Steps), a = (.012f + .009f * beat) * e; k.Box(0, 0, k.W, d, 0, ink, a); k.Box(0, k.H - d, k.W, d, 0, ink, a); k.Box(0, d, d, k.H - 2 * d, 0, ink, a); k.Box(k.W - d, d, d, k.H - 2 * d, 0, ink, a); }
            const float y = 140, h = 44;   // under FM's own card of the bench at the top left, which ends at 132
            float tag = Em(S.Title) * 21 + 34, w = Math.Min((tag + 18 + Em(S.Sub) * 17 + 16) * e, 440);
            Plate(k, c, 14, y, w, h, 1, 4); if (w > tag + 12) k.Field(14, y, tag, h, 0, 10, ink, Mix(ink, 0xffffff, .12f));
            k.Say(S.Title, 26, y + 22, tag - 20, 21, down ? 0xffffff : 0x2a1500, Seg(t, .25f, .2f)); k.Say(S.Sub, 14 + tag + 22, y + 22, 440 - tag - 34, 17, c.Text, Seg(t, .35f, .25f));
        }
    }
}
