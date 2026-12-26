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
        internal const float Leave = .35f, BandRight = 1186f;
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

        /// <summary>The flat little pitch in the lower band, with a title, for scenes that lost the camera.</summary>
        protected static CastFlat Pitch(CastInk k, CastTone c, ICastEye eye, float x, float y, float w, float a)
        {
            float h = w * .648f; Plate(k, c, x - 14, y - 14, w + 28, h + 28, a);
            k.Box(x, y, w, h, 4, 0x2f7d3a, a);
            for (int i = 0; i < 5; i++) k.Box(x + w * i / 5, y, w / 10, h, 0, 0xffffff, .05f * a);
            k.Start(); k.To(x, y); k.To(x + w, y); k.To(x + w, y + h); k.To(x, y + h); k.Stroke(0xffffff, .7f * a, 2, true);
            k.Line(x + w / 2, y, x + w / 2, y + h, 0xffffff, .6f * a, 2);
            return new CastFlat { X = x, Y = y, W = w, H = h, Real = eye };
        }

        protected static float Clamp(float v, float lo, float hi) => v < lo ? lo : v > hi ? hi : v;
    }

    /// <summary>2. 잔디 위 공격 방향: three arrows, as wide as their share.</summary>
    internal sealed class CastDir : CastScene
    {
        internal int[] Shares; internal int Attack = 1, LeftLow = 1; internal string When = "";
        internal CastDir() { Kind = "dir"; Length = 6.2f; }
        internal override bool Grass => true;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            if (!eye.Ready) eye = Pitch(k, c, eye, 60, 372, 390, Ease(t, 0, .3f));
            bool flat = !eye.Ready; int most = 0;
            for (int i = 1; i < 3; i++) if (Shares[i] > Shares[most]) most = i;
            double At(double x) => Attack > 0 ? x : CastMath.Length - x;
            for (int i = 0; i < 3; i++)
            {
                double mid = (i == 0 ? 13.5 : i == 1 ? 34 : 54.5), y = LeftLow > 0 ? mid : CastMath.Width - mid;   // left, centre, right as we look forward
                double half = 1.4 + Shares[i] * .085, head = half + 2.2, x0 = 56, x1 = 56 + 25 * Ease(t, .2f + i * .22f, .8f), tip = x1 + 6;
                bool hot = i == most; float a = hot ? .88f : .5f; int rgb = hot ? c.To : 0xffffff;
                k.Start(); bool ok = true;
                foreach (var (x, o) in stackalloc[] { (x0, -half), (x1, -half), (x1, -head), (tip, 0d), (x1, head), (x1, half), (x0, half) })
                { ok &= eye.Spot(At(x), y + o, 0, out float sx, out float sy); if (ok) k.To(sx, sy); }
                k.Fill(rgb, ok ? a : 0f);
                if (!ok || !eye.Spot(At(54.5), y, 0, out float lx, out float ly)) continue;
                float b = Ease(t, .6f + i * .22f, .4f), w = flat ? 116 : 162, h = flat ? 30 : 48, z = flat ? 16 : 24; string side = i == 0 ? "왼쪽" : i == 1 ? "가운데" : "오른쪽";
                lx += Attack > 0 ? -w - 6 : 6;
                k.Box(lx, ly - h / 2, w, h, 9, hot ? c.To : Mix(c.Deep, c.Main, .5f), b);
                k.Say(side, lx + 8, ly, w * .5f - 10, z * .8f, hot ? c.On : c.Text, b);
                k.Say(Pct(Shares[i]), lx + w * .5f + 4, ly, w * .5f - 12, z * 1.15f, hot ? c.On : c.Text, b, 1);
            }
            float p = Ease(t, 1.3f, .4f), px = flat ? 492 : 380, py = 556;
            Plate(k, c, px, py, 500, 74, p);
            k.Field(px, py, 88, 74, 0, 14, c.From, c.To, p); k.Say(When, px + 4, py + 37, 80, 24, c.On, p, 0);
            k.Say(Title(), px + 118, py + 25, 366, 25, c.Text, p);
            k.Say("왼쪽 " + Shares[0] + "%, 가운데 " + Shares[1] + "%, 오른쪽 " + Shares[2] + "%", px + 118, py + 54, 366, 17, c.Dim, p);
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

    /// <summary>4. 골이 된 길: the passes that led to the goal, one after the other.</summary>
    internal sealed class CastPath : CastScene
    {
        internal CastMath.GoalPath Path; internal readonly List<string> Names = new(); private readonly float[] _px = new float[CastMath.MostTouches], _py = new float[CastMath.MostTouches], _pw = new float[CastMath.MostTouches];
        internal CastPath() { Kind = "path"; Length = 6.6f; }
        internal override bool Grass => true; internal override string Rests => "all";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var P = Path.Touches; int n = P.Count; float step = Math.Min(.55f, 2.2f / n);
            if (eye.Ready) k.Box(0, 0, k.W, k.H, 0, 0x06030a, .32f * Ease(t, 0, .4f)); else eye = Pitch(k, c, eye, 454, 128, 582, Ease(t, 0, .3f));
            for (int i = 0; i < n; i++)
            {
                float e = Seg(t, .4f + i * step, step); if (e <= 0f) break;
                bool shot = i == n - 1; double tx = shot ? Path.GoalX : P[i + 1].X, ty = shot ? Path.GoalY : P[i + 1].Y;
                // he carries it first (thin), then it goes on
                if (Far(P[i].X, P[i].Y, P[i].ToX, P[i].ToY) > 2.5) Way(k, eye, P[i].X, P[i].Y, P[i].ToX, P[i].ToY, Math.Min(1, e * 2), 0xffffff, 2.4f, false);
                Way(k, eye, P[i].ToX, P[i].ToY, tx, ty, e, shot ? c.To : 0xffffff, shot ? 8 : 4.6f, !shot);
            }
            for (int i = 0; i < n; i++)
            {
                float e = Ease(t, .3f + i * step, .3f); bool shot = i == n - 1; if (e <= 0f || !eye.Spot(P[i].X, P[i].Y, 0, out float u, out float v)) continue;
                Circle(k, eye, P[i].X, P[i].Y, 1.6 * e, 0, 360, c.To, .16f, 0); Circle(k, eye, P[i].X, P[i].Y, 1.6 * e, 0, 360, 0xffffff, 1, 2.6f);
                float w = Em(Names[i]) * 19 + 50, px = Clamp(shot ? u - w - 16 : u + 22, 8, k.W - w - 8), py = Clamp(shot ? v - 44 : v + 2, 60, k.H - 210);
                for (int pass = 0; pass < i; pass++) for (int j = 0; j < i; j++) if (px < _px[j] + _pw[j] + 4 && _px[j] < px + w + 4 && Math.Abs(py - _py[j]) < 37) py = _py[j] + 38;   // names never lie on each other
                _px[i] = px; _py[i] = py; _pw[i] = w;
                k.Box(px, py, w, 34, 17, c.Deep, e); k.Dot(px + 19, py + 17, 13, shot ? c.To : 0xffffff, e);
                k.Say((i + 1).ToString(), px + 6, py + 17, 26, 17, shot ? c.On : 0x1c0b2e, e, 0); k.Say(Names[i], px + 38, py + 17, w - 44, 19, c.Text, e);
            }
            float b = Ease(t, .5f + n * step, .4f), x0 = 440, y0 = 548; if (b <= 0f) return;
            Plate(k, c, x0, y0, 610, 84, b); k.Field(x0, y0, 156, 84, 0, 20, c.From, c.To, b); k.Say("골이 된 길", x0 + 8, y0 + 42, 138, 23, c.On, b, 0);
            int cells = Path.Beaten > 0 ? 4 : 3, at = 0; float cw = 434f / cells;
            void Cell(string big, string small) { float cx = x0 + 176 + cw * at++; if (at > 1) k.Line(cx, y0 + 18, cx, y0 + 66, 0xffffff, .14f * b, 1.5f); k.Say(big, cx, y0 + 32, cw, 33, c.Text, b, 0); k.Say(small, cx, y0 + 64, cw, 16, c.Dim, b, 0); }
            Cell(Path.Passes + "번", "패스"); Cell(Math.Max(1, (int)Math.Round(Path.Seconds)) + "초", "걸린 시간");
            if (Path.Beaten > 0) Cell(Path.Beaten + "명", "제친 상대");
            Cell(Math.Max(1, (int)Math.Round(Path.Shot)) + "m", "슛 거리");
        }
        private static double Far(double a, double b, double c, double d) => Math.Sqrt((a - c) * (a - c) + (b - d) * (b - d));
        private static void Way(CastInk k, ICastEye eye, double x0, double y0, double x1, double y1, float e, int rgb, float wide, bool dots)
        {
            double far = Far(x0, y0, x1, y1); int n = dots ? Math.Max(2, (int)(far / 1.3)) : 1;
            for (int i = 0; i < n; i++)
            {
                double a = i / (double)n, b = dots ? a + .5 / n : 1; if (a > e) break; b = Math.Min(b, e);
                if (eye.Spot(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, 0, out float u, out float v) && eye.Spot(x0 + (x1 - x0) * b, y0 + (y1 - y0) * b, 0, out float p, out float q)) k.Line(u, v, p, q, rgb, 1, wide);
            }
        }
    }

    /// <summary>5. 골 순간 영화 화면: black bars, everything but the scorer in the dark, his name large.</summary>
    internal sealed class CastFilm : CastScene
    {
        internal string Name = "", Over = "", Under = "", Hs = "", As = "", Home, Away; internal bool OursHome = true; internal int No;
        private const int Soft = 18;
        private readonly float[][] _rings = Enumerable.Range(0, Soft + 1).Select(_ => new float[72]).ToArray();
        internal CastFilm() { Kind = "film"; Length = 3.4f; }
        internal override bool Grass => true; internal override string Rests => "all";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            float e = Ease(t, 0, .5f), b = Ease(t, .4f, .5f), top = 88 * e, foot = 150 * e;
            if (No > 0 && eye.Ready && eye.Man(1, No, out double x, out double y) && eye.Spot(x, y, .9, out float u, out float v) && u > 0 && u < k.W && v > 60 && v < k.H - 120)
            {
                for (int r = 0; r <= Soft; r++) { float rx = r == Soft ? k.W * 1.6f : 76 + r * 13, ry = r == Soft ? k.W * 1.6f : rx * .56f; for (int i = 0; i < 36; i++) { double q = i * Math.PI / 18; _rings[r][i * 2] = u + rx * (float)Math.Cos(q); _rings[r][i * 2 + 1] = v + ry * (float)Math.Sin(q); } }
                for (int r = 0; r < Soft; r++) k.Between(_rings[r], _rings[r + 1], 36, 0x05030a, e * .82f * (r + 1) / Soft);
                Circle(k, eye, x, y, 1.9, t * 50, t * 50 + 280, c.To, e, 4.5f);
            }
            else k.Box(0, 0, k.W, k.H, 0, 0x05030a, .38f * e);
            k.Box(0, 0, k.W, top, 0, 0, 1); k.Box(0, k.H - foot, k.W, foot, 0, 0, 1);
            float px = 84 + 24 * (1 - b);
            k.Say(Over, px, 470, 700, 27, c.Accent, b); k.Say(Name, px, 546, 900, 108, 0xffffff, b); k.Say(Under, px, 624, 700, 27, 0xf1ecf6, b);
            float cx = k.W - 330, cy = k.H - 84;
            k.Show(Home, cx, cy - 24, 48, 48, 0, b); k.Show(Away, cx + 198, cy - 24, 48, 48, 0, b);
            k.Say(Hs, cx + 52, cy, 56, 48, OursHome ? 0xffffff : 0xb9b2c4, b, 0); k.Say(":", cx + 110, cy, 24, 32, 0xb9b2c4, b, 0); k.Say(As, cx + 138, cy, 56, 48, OursHome ? 0xb9b2c4 : 0xffffff, b, 0);
        }
    }

    /// <summary>6. 잔디 위 선발 명단: our eleven as cards that stand where they play.</summary>
    internal sealed class CastXi : CastScene
    {
        internal sealed class Man { internal string Name, Rate, Face; internal int No; internal double X, Y; internal bool Best; }
        internal readonly List<Man> Men = new(); internal string Shape, Crest;   // sorted by the far touchline first
        internal CastXi() { Kind = "xi"; Length = 7.5f; }
        internal override bool Grass => true; internal override string Rests => "all";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            float bx = 290, by = 562;
            if (eye.Ready) k.Box(0, 0, k.W, k.H, 0, 0x06030a, .4f * Ease(t, 0, .5f)); else eye = Pitch(k, c, eye, 180, 104, 690, Ease(t, 0, .3f));
            for (int i = 0; i < Men.Count; i++)
            {
                var m = Men[i]; float e = Ease(t, .2f + i * .1f, .4f); if (e <= 0f || !eye.Spot(m.X, m.Y, 0, out float u, out float v) || u < -60 || u > k.W + 60 || v < 40) continue;
                float z = eye.Ready ? .66f + .3f * Clamp(v / k.H, 0, 1) : .62f, w = 112 * z, h = 124 * z, x = u - w / 2, y = v - h + 18 * (1 - e);
                Circle(k, eye, m.X, m.Y, 2.4 * e, 0, 360, m.Best ? c.To : 0xffffff, m.Best ? .7f : .3f, 0);
                if (m.Best) k.Field(x, y, w, h, 0, 0, c.From, c.To, e); else Plate(k, c, x, y, w, h, e, 10 * z);
                if (m.Face != null) k.Show(m.Face, x + w * .16f, y + 3 * z, w * .68f, w * .68f, 6 * z, e); else k.Say(m.No > 0 ? m.No.ToString() : "", x, y + 38 * z, w, 46 * z, m.Best ? c.On : c.Text, e, 0);
                k.Say(m.Name, x + 4 * z, y + 89 * z, w - 8 * z, 19 * z, m.Best ? c.On : c.Text, e, 0); k.Say(m.Rate, x, y + 110 * z, w, 17 * z, m.Best ? c.On : c.Accent, e, 0);
            }
            float b = Ease(t, 1.5f, .4f); Plate(k, c, bx, by, 470, 72, b);
            if (Crest != null) k.Show(Crest, bx + 18, by + 14, 44, 44, 0, b);
            bool rated = Men.Exists(m => m.Rate.Length > 0);
            k.Say("오늘의 선발", bx + 76, by + 36, 190, 26, c.Text, b);
            if (Shape != null) k.Say(Shape, bx + 260, rated ? by + 25 : by + 36, 192, 26, c.Text, b, 1);
            if (rated) k.Say("숫자는 시즌 평점", bx + 260, Shape != null ? by + 53 : by + 36, 192, 16, c.Dim, b, 1);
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

    /// <summary>8. 흐름이 뒤집힌 순간. Rows: A = minute under the line or "", V = −10 (theirs) … 10 (ours); At = the row of the turn.</summary>
    internal sealed class CastFlip : CastScene
    {
        internal CastStore.Show S;
        internal CastFlip() { Kind = "flip"; Length = 7f; }
        internal override float Still => 2.2f; internal override string Rests => "flow";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            float e = Ease(t, 0, .35f), y0 = 524, x0 = 120, x1 = BandRight - 36; int n = S.Rows.Count;
            k.Box(0, 412, BandRight, 220, 0, c.Deep, .9f * e);
            float X(float i) => x0 + (x1 - x0) * i / (n - 1);
            float Y(double v) => y0 - (float)v * 8.6f;
            float run = Ease(t, .1f, 1.3f) * (n - 1);
            for (int side = 1; side >= -1; side -= 2)
            {
                k.Start(); k.To(x0, y0);
                for (int i = 0; i < n && i <= run; i++)
                {
                    double v = S.Rows[i].V * side;
                    if (i > 0 && S.Rows[i - 1].V * side * v < 0) { double p = S.Rows[i - 1].V * side; k.To(X(i - 1 + (float)(p / (p - v))), y0); }   // where it crosses the line
                    k.To(X(i), side > 0 ? Y(-Math.Max(0, v)) : Y(Math.Max(0, v)));
                }
                float last = Math.Min(run, n - 1); int f = (int)last;
                if (f < n - 1) { double v = (S.Rows[f].V + (S.Rows[f + 1].V - S.Rows[f].V) * (last - f)) * side; k.To(X(last), side > 0 ? Y(-Math.Max(0, v)) : Y(Math.Max(0, v))); }
                k.To(X(last), y0); k.Fill(side > 0 ? c.Us : c.Them, 1);
            }
            k.Line(x0, y0, x1, y0, 0xffffff, .5f * e, 2);
            k.Say(S.Note, 14, y0 - 34, 98, 21, Mix(c.Them, 0xffffff, .6f), e); k.Say(S.Sub, 14, y0 + 34, 98, 21, Mix(c.Us, 0xffffff, .6f), e);
            for (int i = 0; i < n; i++) if (S.Rows[i].A.Length > 0) k.Say(S.Rows[i].A, X(i) - 40, 620, 80, 16, c.Dim, e, 0);
            float b = Ease(t, 1.3f, .4f), at = X(Math.Max(0, S.At)), w = Math.Min(520, Em(S.Title) * 26 + 44), px = Clamp(at - w * .4f, 130, BandRight - w - 16);
            k.Line(at, y0, at, 440, 0xffffff, b, 3); k.Dot(at, y0, 10, 0xffffff, b);
            k.Field(px, 390, w, 54, 0, 0, c.From, c.To, b); k.Say(S.Title, px + 16, 417, w - 32, 26, c.On, b, 0);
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
            const float w = 330, row = 50; int n = S.Rows.Count; float e = Ease(t, 0, .5f), m = Ease(t, .9f, .6f), x = 14 - 360 * (1 - e), y = S.Mark > 0 ? 120 : 62, foot = S.Note.Length + S.Sub.Length > 0 ? 74 : 8;
            Plate(k, c, x, y, w, 58 + n * row + foot, 1, 12);
            k.Say(S.Title.Length > 0 ? S.Title : "지금 순위", x + 18, y + 30, 170, 24, c.Text); k.Say("1위와 차이", x + 170, y + 31, 144, 18, c.Dim, 1, 1);
            for (int pass = 0; pass < 2; pass++)
                for (int i = 0; i < n; i++)
                {
                    var r = S.Rows[i]; bool us = r.On == 1; if (us != (pass == 1)) continue;   // ours on top when two change places
                    float at = y + 58 + ((float)r.V + (i - (float)r.V) * m) * row;
                    if (us) k.Field(x, at, w, row - 3, 0, 0, c.From, c.To); else k.Box(x, at, w, row - 3, 0, Mix(c.Main, 0xffffff, .04f));
                    int ink = us ? c.On : c.Text; float mid = at + (row - 3) / 2;
                    k.Say(r.A, x + 6, mid, 36, 23, ink, 1, 0); k.Box(x + 46, mid - 15, 7, 30, 3, Seen(r.Ink, c.Dim)); k.Say(r.B, x + 64, mid, 186, 23, ink); k.Say(r.C, x + 246, mid, 70, 21, us ? c.On : c.Dim, 1, 1);
                }
            float b = Ease(t, 1.6f, .4f), f = y + 58 + n * row + 22;
            k.Say(S.Note, x + 18, f, w - 32, 20, c.Text, b); k.Say(S.Sub, x + 18, f + 27, w - 32, 16, c.Dim, b);
        }
    }

    /// <summary>10. 따라잡아야 할 기록 선. Rows: B = name, V = points, On = this season; Mark = the line, Tag = its words.</summary>
    internal sealed class CastRace : CastScene
    {
        internal CastStore.Show S;
        internal CastRace() { Kind = "race"; Length = 7.5f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            int n = Math.Min(3, S.Rows.Count); float e = Ease(t, 0, .4f), run = Ease(t, .3f, 1.5f), h = 84 + n * 52, y = 632 - h, x0 = 246; double most = double.IsNaN(S.Mark) ? 1 : S.Mark;
            foreach (var r in S.Rows) most = Math.Max(most, r.V);
            float X(double v) => x0 + (float)(v / (most * 1.08)) * (1160 - x0);
            Plate(k, c, 14, y, 1172, h, e, 12); k.Say(S.Title, 44, y + 36, 520, 27, c.Text, e);
            for (int i = 0; i < n; i++)
            {
                var r = S.Rows[i]; float at = y + 70 + i * 52, x = X(r.V * run); bool us = r.On == 1;
                k.Say(r.B, 36, at + 17, x0 - 56, 22, us ? c.Text : c.Dim, e, 1);
                if (us) k.Field(x0, at, x - x0, 34, 0, 0, c.From, c.To, e); else k.Box(x0, at, x - x0, 34, 5, Mix(c.Main, 0xffffff, .42f), e);
                k.Say((int)Math.Round(r.V * run) + "점", x - 108, at + 17, 98, 23, 0xffffff, e * Seg(t, .6f, .3f), 1);
            }
            if (double.IsNaN(S.Mark)) return;
            float b = Ease(t, 1f, .4f), mx = X(S.Mark), w = Em(S.Tag) * 20 + 30, px = Clamp(mx - w / 2, 560, 1172 - w);
            k.Line(mx, y + 50, mx, y + h - 12, 0xffd84d, b, 5); k.Box(px, y + 14, w, 36, 8, 0xffd84d, b); k.Say(S.Tag, px + 8, y + 32, w - 16, 20, 0x2a1500, b, 0);
        }
    }

    /// <summary>11. 오늘의 맞대결. Rows: A ours, B what, C theirs, On 1 = ours is better, 2 = theirs. Title/Tag = our man and his job, Sub/Note = theirs.</summary>
    internal sealed class CastDuel : CastScene
    {
        internal CastStore.Show S; internal string Face, Foe;
        internal CastDuel() { Kind = "duel"; Length = 8.5f; }
        internal override string Rests => "all";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            float e = Ease(t, 0, .5f); int n = Math.Min(5, S.Rows.Count); const float y = 122, h = 420, L = 52, M = 394, R = 806;
            k.Box(0, 0, k.W, k.H, 0, 0x06030a, .46f * e);
            Man(L - 60 * (1 - e), S.Title, S.Tag, Face, (int)S.Mark, c.Us); Man(R + 60 * (1 - e), S.Sub, S.Note, Foe, S.At, c.Them);
            Plate(k, c, M, y, 400, h, e, 0); k.Field(M, y, 400, 60, 0, 0, c.From, c.To, e); k.Say("오늘의 맞대결", M + 20, y + 30, 360, 27, c.On, e, 0);
            float row = (h - 60) / n;
            for (int i = 0; i < n; i++)
            {
                var r = S.Rows[i]; float b = Ease(t, .5f + i * .14f, .4f), mid = y + 60 + row * (i + .5f);
                if (i > 0) k.Line(M, mid - row / 2, M + 400, mid - row / 2, 0xffffff, .09f * e, 1.5f);
                k.Say(r.A, M + 8, mid, 104, 33, r.On == 1 ? c.Accent : c.Dim, b, 0); k.Say(r.B, M + 112, mid, 176, 20, c.Text, b, 0); k.Say(r.C, M + 288, mid, 104, 33, r.On == 2 ? c.Accent : c.Dim, b, 0);
            }
            void Man(float x, string name, string job, string face, int no, int club)
            {
                int dark = Mix(club, 0x000000, .25f);
                for (int i = 0; i < 12; i++) { float a = y + h * i / 12; k.Box(x, a, 330, h - h * i / 12, 0, Mix(dark, c.Deep, i / 11f), e); }
                k.Box(x + 35, y + 24, 260, 260, 12, 0xffffff, .09f * e);
                if (face != null) k.Show(face, x + 35, y + 24, 260, 260, 12, e); else if (no > 0) k.Say(no.ToString(), x + 35, y + 154, 260, 150, 0xffffff, e, 0);
                k.Say(name, x + 12, y + 326, 306, 38, 0xffffff, e, 0); k.Say(job, x + 12, y + 368, 306, 20, 0xe6dcf0, e, 0);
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
            bool down = S.Mark == 1; int ink = down ? 0xff5a4d : 0xffc93c; float e = Ease(t, 0, .4f), beat = .5f + .5f * (float)Math.Sin(t * 4), deep = 52 + 18 * beat;
            const int Steps = 12;
            for (int i = 0; i < Steps; i++) { float d = deep * (1 - i / (float)Steps), a = (.012f + .009f * beat) * e; k.Box(0, 0, k.W, d, 0, ink, a); k.Box(0, k.H - d, k.W, d, 0, ink, a); k.Box(0, d, d, k.H - 2 * d, 0, ink, a); k.Box(k.W - d, d, d, k.H - 2 * d, 0, ink, a); }
            float tag = Em(S.Title) * 27 + 44, w = (tag + 22 + Em(S.Sub) * 22 + 20) * e; w = Math.Min(w, 552);   // the 정보판 begins at 580
            Plate(k, c, 8, 52, w, 56, 1); if (w > tag + 14) k.Field(8, 52, tag, 56, 0, 13, ink, Mix(ink, 0xffffff, .12f));
            k.Say(S.Title, 20, 80, tag - 20, 27, down ? 0xffffff : 0x2a1500, Seg(t, .25f, .2f)); k.Say(S.Sub, 8 + tag + 26, 80, 552 - tag - 40, 22, c.Text, Seg(t, .35f, .25f));
        }
    }

    /// <summary>13. 슈팅 스카이라인. Rows: A = minute, V = theirs, W = ours, On = goals (1 ours, 2 theirs, 3 both).</summary>
    internal sealed class CastSky : CastScene
    {
        internal CastStore.Show S;
        internal CastSky() { Kind = "sky"; Length = 9f; }
        internal override float Still => 3.2f; internal override string Rests => "all";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            int n = S.Rows.Count; double most = 4; foreach (var r in S.Rows) most = Math.Max(most, Math.Max(r.V, r.W));
            float e = Ease(t, 0, .4f), foot = 572, floor = (float)Math.Min(38, 160 / most), step = (BandRight - 100) / n, b = Math.Min(50, step * .4f);
            for (int i = 0; i < 9; i++) k.Box(0, 170 + i * 14, BandRight, 14, 0, c.Deep, (i + 1) / 10f * e);
            k.Box(0, 296, BandRight, 312, 0, c.Deep, e);   // solid, and above the line of the 비서
            k.Say(S.Title, 60, 324, 460, 30, c.Text, e); k.Say(S.Sub, 60, 356, 460, 19, c.Dim, e);
            for (int i = 0; i < n; i++)
            {
                var r = S.Rows[i]; float up = Ease(t, .2f + i * .11f, .5f), x = 60 + i * step;
                Tower(x + step * .06f, r.V, c.Them, (r.On & 2) != 0, i); Tower(x + step * .06f + b + 3, r.W, c.Us, (r.On & 1) != 0, i + 5);
                k.Say(r.A, x, 591, step, 17, c.Dim, e, 0);
                void Tower(float at, double shots, int ink, bool goal, int seed)
                {
                    float h = (float)shots * floor * up; if (h < 1) return;
                    k.Box(at, foot - h, b, h, 0, ink, e);
                    for (int f = 0; f < shots * up - .3; f++) for (int w = 0; w < 3; w++) k.Box(at + b * (.14f + w * .27f), foot - f * floor - floor * .72f, b * .17f, floor * .4f, 0, 0xffe9a8, ((f + w + seed) % 3 != 0 ? .85f : .25f) * e);
                    if (goal) { float g = Ease(t, 1.2f + i * .08f, .4f); k.Dot(at + b / 2, foot - h - 24, 19, c.To, g); k.Say("골", at + b / 2 - 19, foot - h - 24, 38, 18, c.On, g, 0); }
                }
            }
            k.Line(40, foot, BandRight - 30, foot, 0xffffff, .6f * e, 2);
        }
    }
}
