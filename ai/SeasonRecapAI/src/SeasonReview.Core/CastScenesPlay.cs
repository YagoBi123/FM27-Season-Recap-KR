using System;
using System.Collections.Generic;
using System.Globalization;
using static SeasonReview.CastInk;

namespace SeasonReview
{
    // cast-scenes-v1 (jacob 12-26 "A랑B랜덤으로나오게", "추천 세 가지 (1~3번)", "29가지 다"): the graphics of the scene that was just seen. What they tell is worked out in CastPlayScenes.
    // 정보판 = figures and words, these = the scene as a picture; never a win % and never a forecast.

    /// <summary>15. 긴 패스: two looks that take turns by chance. A: a fine line in the air, a dotted shadow, both men named in the strip. B (Lawn): the distance measured out on the grass, no card.</summary>
    internal sealed class CastTail : CastScene
    {
        internal readonly List<(double X, double Y)> Way = new(); internal string From = "", To = "", FromFace, ToFace; internal int Metres; internal double High; internal bool Shot, Lawn;
        internal CastTail() { Kind = "tail"; Length = 3.4f; }
        internal override bool Grass => true;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            int n = Way.Count - 1; if (n < 1) return; float shown = Ease(t, 0, .4f), e = Ease(t, .35f, .3f); var a = Way[0]; var z = Way[n];
            k.Lay(1f, 0f, 0f);   // the way lies on the grass, wherever its card was put
            if (Lawn) { Measure(k, c, eye, a, z, shown, e); return; }
            const int parts = 30, spots = 15; float[] u = new float[parts + 1], v = new float[parts + 1]; bool whole = true;
            for (int i = 0; i < spots; i++)
            {
                double q = (i + .5) / spots; if (q > shown) break; double sx = a.X + (z.X - a.X) * q, sy = a.Y + (z.Y - a.Y) * q;
                Circle(k, eye, sx, sy, .24, 0, 360, 0x04160a, .42f, 0);
            }
            for (int i = 0; i <= parts && whole; i++)
            {
                double q = i / (double)parts * shown, f = q * n; int j = Math.Min(n - 1, (int)f); f -= j;
                whole = eye.Spot(Way[j].X + (Way[j + 1].X - Way[j].X) * f, Way[j].Y + (Way[j + 1].Y - Way[j].Y) * f, High * 4 * q * (1 - q), out u[i], out v[i]);
            }
            Circle(k, eye, a.X, a.Y, 1.1, 0, 360, 0xffffff, .5f * shown, 1.6f);
            if (whole)
            {
                (float X, float Y) Side(int i, float by) { int p = Math.Max(0, i - 1), b = Math.Min(parts, i + 1); float dx = u[b] - u[p], dy = v[b] - v[p], far = Math.Max(.01f, (float)Math.Sqrt(dx * dx + dy * dy)), half = by * (.7f + 1.6f * i / parts * shown); return (u[i] - dy / far * half, v[i] + dx / far * half); }
                for (int i = 0; i < parts; i++)   // pieces that share their edges: none lies on another
                {
                    float q = (i + 1f) / parts * shown; var p = Side(i, -1); var b = Side(i + 1, -1); var d = Side(i + 1, 1); var g = Side(i, 1);
                    k.Start(); k.To(p.X, p.Y); k.To(b.X, b.Y); k.To(d.X, d.Y); k.To(g.X, g.Y); k.Fill(0xffffff, .25f + .5f * q);
                }
            }
            Circle(k, eye, z.X, z.Y, 1.7 * e, 0, 360, c.To, .24f, 0); Circle(k, eye, z.X, z.Y, 1.7 * e, 0, 360, c.To, .85f, 2.8f);
            k.Lay(Z, Dx, Dy);
            if (!Shot && Em(From) + Em(To) > 18f) { Tall(k, c, t); return; }
            const float h = 46, face = 32; float o = Ease(t, .1f, .3f), tag = Em(Metres + "m") * 25 + 24, one = FromFace != null ? face + 7 : 0, two = ToFace != null ? face + 7 : 0, mid = Shot ? 0 : 34;
            string left = From, right = Shot ? "슛" : To; float size = Math.Min(18, (404 - tag - 24 - one - two - mid - (Shot ? 10 : 0)) / Math.Max(1, Em(left) + Em(right))), lw = Em(left) * size + 2, rw = Em(right) * size + 2, w = tag + 12 + one + lw + (Shot ? 8 : mid + two) + rw + 12, x = 14 - 40 * (1 - o), y0 = 620 - h, my = y0 + h / 2, at = x + tag + 12;
            k.Card(14, y0, w, h); Plate(k, c, x, y0, w, h, o, 9); k.Box(x, y0, tag, h, 9, 0, 0, 9, Mix(c.From, c.To, .55f), o); k.Say(Metres + "m", x + 4, my, tag - 8, 25, c.On, o, 0);
            if (FromFace != null) { k.Show(FromFace, at, my - face / 2, face, face, face / 2, o); at += one; }
            k.Say(left, at, my, lw, size, c.Text, o); at += lw;
            if (Shot) { k.Say(right, at + 8, my, rw, size, c.Accent, o); return; }
            k.Line(at + 7, my, at + 26, my, c.To, o, 2.6f); k.Start(); k.To(at + 20, my - 6); k.To(at + 27, my); k.To(at + 20, my + 6); k.Stroke(c.To, o, 2.6f); at += mid;
            if (ToFace != null) { k.Show(ToFace, at, my - face / 2, face, face, face / 2, o); at += two; }
            k.Say(right, at, my, rw, size, c.Text, o);
        }

        // Two long names: one under the other.
        private void Tall(CastInk k, CastTone c, float t)
        {
            const float h = 66; float o = Ease(t, .1f, .3f), tag = Em(Metres + "m") * 25 + 24, size = Math.Min(17, (404 - tag - 50) / Math.Max(1, Math.Max(Em(From), Em(To)))), w = tag + 48 + Math.Max(Em(From), Em(To)) * size + 2, x = 14 - 40 * (1 - o), y = 620 - h, at = x + tag + 12;
            k.Card(14, y, w, h); Plate(k, c, x, y, w, h, o, 9); k.Box(x, y, tag, h, 9, 0, 0, 9, Mix(c.From, c.To, .55f), o); k.Say(Metres + "m", x + 4, y + h / 2, tag - 8, 25, c.On, o, 0);
            k.Say(From, at, y + 21, w - tag - 24, size, c.Text, o); float my = y + 45; k.Line(at, my, at + 18, my, c.To, o, 2.6f); k.Start(); k.To(at + 12, my - 6); k.To(at + 19, my); k.To(at + 12, my + 6); k.Stroke(c.To, o, 2.6f); k.Say(To, at + 26, my, w - tag - 48, size, c.Text, o);
        }

        private void Measure(CastInk k, CastTone c, ICastEye eye, (double X, double Y) a, (double X, double Y) z, float shown, float e)
        {
            double far = Math.Max(1, Math.Sqrt((z.X - a.X) * (z.X - a.X) + (z.Y - a.Y) * (z.Y - a.Y))), dx = (z.X - a.X) / far, dy = (z.Y - a.Y) / far; const float Paint = .78f;
            void Bar(double from, double to, double half, double off, float o)
            {
                k.Start(); foreach (var (d, s) in new[] { (from, off - half), (to, off - half), (to, off + half), (from, off + half) }) { if (!eye.Spot(a.X + dx * d - dy * s, a.Y + dy * d + dx * s, 0, out float u, out float v)) { k.Fill(0, 0); return; } k.To(u, v); } k.Fill(0xffffff, o);
            }
            double end = far * shown; Bar(1.1, Math.Max(1.2, end - 1.7), .17, 0, Paint);
            for (int m = 5; m < end - 2; m += 5) { double half = m % 10 == 0 ? 1.4 : .75; float o = m % 10 == 0 ? Paint : .55f; Bar(m - .13, m + .13, (half - .17) / 2, (half + .17) / 2, o); Bar(m - .13, m + .13, (half - .17) / 2, -(half + .17) / 2, o); }   // beside the line, not on it: see-through paint on paint would shine
            Circle(k, eye, a.X, a.Y, 1.1, 0, 360, 0xffffff, .6f * shown, 1.8f); Circle(k, eye, z.X, z.Y, 1.7 * e, 0, 360, c.To, .24f, 0); Circle(k, eye, z.X, z.Y, 1.7 * e, 0, 360, c.To, .85f, 2.8f);
            var (ex, ey) = CastLawn.Down(eye, a.X, a.Y); double mx = (a.X + z.X) / 2, my = (a.Y + z.Y) / 2, slope = Math.Abs(ex != 0 ? dx * CastLawn.Long(Metres + "m", 3.4) : dy * CastLawn.Long(Metres + "m", 3.4)) / 2 + 4.4;
            CastLawn.Write(k, eye, Metres + "m", mx + ex * slope, my + ey * slope, 3.4, 0xffffff, Paint * e);
            Name(From, a.X, a.Y); if (Shot) return; Name(To, z.X, z.Y);
            void Name(string who, double x, double y) { double way = (x - mx) * ex + (y - my) * ey >= 0 ? 3.3 : -5; if (CastLawn.Plain(who) is { } plain) CastLawn.Write(k, eye, plain, x + ex * way, y + ey * way, plain.Length > 9 ? 1.35 : 1.65, 0xffffff, .82f * e); }
        }
    }

    /// <summary>1. 프리킥 거리와 벽: the way to the goal and the distance their wall has to keep. It is there until the ball is kicked.</summary>
    internal sealed class CastFree : CastScene
    {
        internal CastPlay.Kick S; internal string Who = "";
        internal CastFree() { Kind = "free"; Length = 14f; }
        internal override bool Grass => true;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            k.Lay(1f, 0f, 0f); float e = Ease(t, 0, .5f), b = Ease(t, .4f, .4f); double gx = S.GoalX, dx = gx - S.BallX, dy = CastMath.Width / 2 - S.BallY, far = Math.Max(1, Math.Sqrt(dx * dx + dy * dy)), turn = Math.Atan2(dy, dx) * 180 / Math.PI;
            bool a0 = eye.Spot(S.BallX, S.BallY, 0, out float u, out float v), a1 = eye.Spot(S.BallX + (gx - S.BallX) * e, S.BallY + (CastMath.Width / 2 - 3.66 - S.BallY) * e, 0, out float u1, out float v1), a2 = eye.Spot(S.BallX + (gx - S.BallX) * e, S.BallY + (CastMath.Width / 2 + 3.66 - S.BallY) * e, 0, out float u2, out float v2);
            if (a0 && a1 && a2) { k.Start(); k.To(u, v); k.To(u1, v1); k.To(u2, v2); k.Fill(c.To, .2f); }
            for (double d = 1.2; d < far * e - .8; d += 2.2) if (eye.Spot(S.BallX + dx / far * d, S.BallY + dy / far * d, 0, out float p, out float q) && eye.Spot(S.BallX + dx / far * (d + 1.2), S.BallY + dy / far * (d + 1.2), 0, out float r, out float s)) k.Line(p, q, r, s, 0xffffff, Veil, 2.4f);
            Circle(k, eye, S.BallX, S.BallY, 9.15, turn - 34 * b, turn + 34 * b, 0xffc94d, .8f * b, 3.4f); Circle(k, eye, S.BallX, S.BallY, 1, 0, 360, 0xffffff, Veil, 2);
            k.Lay(Z, Dx, Dy); const float h = 46; float o = Ease(t, .1f, .3f), x = 14 - 40 * (1 - o), y = 620 - h, my = y + h / 2; string m = Math.Round(S.Metres).ToString("0", CultureInfo.InvariantCulture) + "m", wall = "벽 " + S.Wall + "명"; float tag = Em(m) * 25 + 24, ww = Em(wall) * 17 + 4, w = tag + 12 + Em("프리킥") * 18 + 18 + ww + 12;
            k.Card(14, y, w, h); Plate(k, c, x, y, w, h, o, 9); k.Box(x, y, tag, h, 9, 0, 0, 9, Mix(c.From, c.To, .55f), o); k.Say(m, x + 4, my, tag - 8, 25, c.On, o, 0); k.Say("프리킥", x + tag + 12, my, Em("프리킥") * 18 + 4, 18, c.Text, o); k.Say(wall, x + w - 12 - ww, my, ww, 17, 0xffc94d, o, 1);
        }
    }

    /// <summary>The part of the pitch in front of their goal, with men on it.</summary>
    internal abstract class CastFront : CastPlate
    {
        internal string Name = "", Face;
        protected void Him(CastPitch p, double x, double y, CastTone c, float a, float z = 32) { if (Face != null) p.FaceAt(Face, p.U(x, y), p.V(y), z * p.Near(y), c.To, a); else p.Pin(x, y, 9.5f, c.To, a); }
        protected static void Pins(CastPitch p, List<CastPlay.Dot> men, int rgb, float a, double from) { men.Sort((m, d) => m.Y.CompareTo(d.Y)); foreach (var m in men) if (m.X > from) p.Pin(m.X, m.Y, 7, rgb, a); }
        internal static string Count(int n) => n switch { 1 => "하나", 2 => "둘", 3 => "셋", 4 => "넷", 5 => "다섯", 6 => "여섯", 7 => "일곱", 8 => "여덟", _ => n + "명" };
    }

    /// <summary>What follows a goal: one of them, next to the scorer card.</summary>
    internal abstract class CastGoal : CastFront
    {
        internal float X = 14, Y = 330; protected override float Px => X; protected override float Py => Y;
        internal override string Place => Turf != null ? "corner" : "path"; internal override bool Low => Turf != null;   // on the grass only its line is left, where the lines of the others are
        internal virtual float W => Wide; internal virtual float H => High;
        /// <summary>jacob 12-26 "저 선수카드 밑으로보내면좋을듯", "아니면 오른쪽 상단이나": right under the scorer card; no room between it and FM's line of words =
        /// at the top right, between FM's replay box and the chat. The card in units of CastInk, w 0 = none is up. True = the place is another one.</summary>
        internal bool Seat(float cx, float cy, float cw, float ch, float wide, float zoom = 1f)
        {
            const float Gap = 8, Floor = 624; float w = W * zoom, band = Best.Length > 0 ? 35 * zoom : 0, h = H * zoom + band;   // the ribbon stands on top of it
            float x = 14, y = Floor - 4 - h;
            bool Free(float a, float b) => cw <= 0 || a >= cx + cw + Gap - 1 || a + w <= cx - Gap + 1 || b >= cy + ch + Gap - 1 || b + h <= cy - Gap + 1;
            if (cw > 0 && cx + cw / 2 < wide / 2) { x = Math.Max(8, cx); y = cy + ch + Gap; }
            if (y + h > Floor || !Free(x, y)) { x = wide - w - 14; y = 100; if (!Free(x, y)) { x = 14; y = Floor - h; } }
            y += band; if (Math.Abs(x - X) < 3 && Math.Abs(y - Y) < 3) return false;
            X = x; Y = y; return true;
        }
    }

    /// <summary>2. 슛 앞에 선 수비: who stood between the shot and the goal. Theirs: the shot of the man of theirs we watch today (23), our men in front of it.</summary>
    internal sealed class CastWall : CastFront
    {
        internal CastPlay.Shot S; internal bool Theirs;
        internal CastWall() { Kind = "wall"; Length = 6f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            double from = S.X - 12; var (p, _, _, e, _) = Open(k, c, M(S.Metres), "골문까지", "슛 앞에 " + Count(S.Block) + (S.Block is 1 or 2 or 4 ? "가" : "이") + " 있었어요", Name, t, from);
            int foe = Theirs ? 0xffffff : Foe(c), mark = Theirs ? c.To : Mark(foe); float b = Ease(t, .5f, .4f); double q = Ease(t, .25f, .5f), top = CastMath.Width / 2 - 3.66, foot = CastMath.Width / 2 + 3.66;
            p.Quad(S.X, S.Y, S.X + (CastMath.Length - S.X) * q, S.Y + (top - S.Y) * q, S.X + (CastMath.Length - S.X) * q, S.Y + (foot - S.Y) * q, S.X, S.Y, Theirs ? Foe(c) : c.To, .34f);
            foreach (var m in S.Foes) if (m.Hot) p.Disc(m.X, m.Y, 11.5f * (.6f + .4f * b), mark, .34f * b, mark);
            Pins(p, S.Foes, foe, e, from); if (Theirs) p.Pin(S.X, S.Y, 9.5f, Foe(c), e); else Him(p, S.X, S.Y, c, e);
        }
    }

    /// <summary>13. 노마크 거리: how far away the nearest of theirs was at the shot.</summary>
    internal sealed class CastOpen : CastFront
    {
        internal CastPlay.Shot S;
        internal CastOpen() { Kind = "open"; Length = 6f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const int gold = 0xffc94d; double from = S.X - 16; var (p, _, _, e, _) = Open(k, c, S.Room.ToString("0.0", CultureInfo.InvariantCulture) + "m", "가장 가까운 상대", "아무도 안 붙었어요", Name, t, from); float b = Ease(t, .3f, .6f); double r = S.Room * b;
            var ring = new (double, double)[36]; for (int i = 0; i < 36; i++) { double q = i * Math.PI / 18; ring[i] = (Math.Clamp(S.X + r * Math.Cos(q), Math.Max(0, from), CastMath.Length + 3), Math.Clamp(S.Y + r * Math.Sin(q), 0, CastMath.Width)); }
            k.Start(); foreach (var (rx, ry) in ring) k.To(p.U(rx, ry), p.V(ry)); k.Fill(gold, .24f * e); for (int i = 0; i < 36; i += 2) p.Way(.95f, 2, gold, false, ring[i], ring[(i + 1) % 36]);
            CastPlay.Dot near = default; double best = double.MaxValue; foreach (var m in S.Foes) { double d = (m.X - S.X) * (m.X - S.X) + (m.Y - S.Y) * (m.Y - S.Y); if (d < best) { best = d; near = m; } }
            if (best < double.MaxValue) p.Way(.95f * b, 3, 0xffffff, false, (S.X, S.Y), (S.X + (near.X - S.X) * b, S.Y + (near.Y - S.Y) * b));
            Pins(p, S.Foes, Foe(c), e, from); Him(p, S.X, S.Y, c, e);
        }
    }

    /// <summary>17. 골문 어디로 갔나: left, middle or right as the man who shot sees it. How high it was is not known, so nothing says it.</summary>
    internal sealed class CastMouth : CastFront
    {
        internal CastPlay.Shot S;
        internal CastMouth() { Kind = "mouth"; Length = 6f; }
        internal static int Part(double endY) => endY < CastMath.Width / 2 - 1.3 ? 0 : endY > CastMath.Width / 2 + 1.3 ? 2 : 1;
        private static readonly string[] Words = { "왼쪽", "가운데", "오른쪽" };
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            int part = Part(S.EndY); var (x, y, e, _) = Head(k, c, Words[part], double.IsNaN(S.KeeperY) ? "슛 방향" : "골키퍼는 " + Words[Part(S.KeeperY)], "골문 어디로 갔나", Name, t); float b = Ease(t, .35f, .45f), top = y + Top, high = High - Top, gx = x + 66, gy = top + 17, gw = 240, gh = high - 41;
            k.Box(x, top, Wide, high, 0, 0, 10, 10, CastPitch.Night, e); k.Box(x, top + high - 26, Wide, 26, 0, 0, 10, 10, 0x2f8443, e); k.Box(gx, gy, gw, gh, 0, 0x3a5c45, e);
            k.Box(gx + part * gw / 3, gy, gw / 3, gh, 0, Mix(0x3a5c45, c.To, .6f * b), e);
            for (int i = 1; i < 18; i++) k.Line(gx + gw * i / 18, gy, gx + gw * i / 18, gy + gh, 0xffffff, .13f * e, 1); for (int i = 1; i < 6; i++) k.Line(gx, gy + gh * i / 6, gx + gw, gy + gh * i / 6, 0xffffff, .13f * e, 1);
            for (int i = 1; i < 3; i++) for (float d = 2; d < gh - 4; d += 11) k.Line(gx + gw * i / 3, gy + d, gx + gw * i / 3, gy + Math.Min(gh, d + 6), 0xffffff, .55f * e, 2);
            k.Start(); k.To(gx, gy + gh); k.To(gx, gy); k.To(gx + gw, gy); k.To(gx + gw, gy + gh); k.Stroke(0xffffff, e, 5);
            float At(double w) => gx + gw * (float)Math.Clamp((w - CastMath.Width / 2 + 3.66) / 7.32, .06, .94);
            if (!double.IsNaN(S.KeeperY)) { float kx = At(S.KeeperY); k.Box(kx - 15, gy + gh - 2, 30, 6, 3, CastPitch.Shade, e); k.Dot(kx, gy + gh - 15, 15.5f, 0xffffff, e); k.Dot(kx, gy + gh - 15, 13.5f, 0x1f9d55, e); }
            float bx = At(S.EndY), by = gy + gh * .42f, sx = x + Wide / 2 + (bx - x - Wide / 2) * b, sy = top + high - 6 + (by - top - high + 6) * b; k.Dot(sx, sy, 12.5f, 0x1c0b2e, e); k.Dot(sx, sy, 10, 0xffffff, e);
        }
    }

    /// <summary>3. 전력 질주.</summary>
    internal sealed class CastSprint : CastFront
    {
        internal CastPlay.Run S;
        internal CastSprint() { Kind = "sprint"; Length = 6f; }
        internal static string Took(double s) => Math.Round(s).ToString("0", CultureInfo.InvariantCulture) + "초";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var (p, _, _, e, _) = Open(k, c, M(S.Metres), "평균 " + S.Speed + "km/h", Took(S.Seconds) + " 만에 달렸어요", Name, t); int n = S.Way.Count - 1; float run = Seg(t, .3f, 1.1f) * n; const int ink = 0x7fe0ff; var a = S.Way[0]; double hx = a.X, hy = a.Y;
            p.Disc(a.X, a.Y, 9, 0xffffff, .2f, 0xffffff);
            for (int pass = 0; pass < 2; pass++) for (int i = 0; i < n && i < run; i++) { var g = S.Way[i]; var h = S.Way[i + 1]; float q = Math.Min(1, run - i), wide = 2.6f + 3.4f * i / n; hx = g.X + (h.X - g.X) * q; hy = g.Y + (h.Y - g.Y) * q; if (pass == 0) p.Way(1, wide + 2.4f, CastPitch.Shade, false, (g.X, g.Y), (hx, hy)); else { p.Way(1, wide, ink, false, (g.X, g.Y), (hx, hy)); k.Dot(p.U(hx, hy), p.V(hy), wide / 2, ink, e); } }
            Him(p, hx, hy, c, e, 34);
        }
    }

    /// <summary>9. 몇 명 제쳤나.</summary>
    internal sealed class CastDribble : CastFront
    {
        internal CastPlay.Solo S; internal int Turn = 1;   // how many times he did it today
        internal CastDribble() { Kind = "dribble"; Length = 6f; }
        internal static string Times(int n) => n switch { 2 => "오늘 두 번째", 3 => "오늘 세 번째", 4 => "오늘 네 번째", _ => "" };
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var z = S.Way[^1]; double from = S.Way[0].X - 12, far = 0; var (p, _, _, e, _) = Open(k, c, S.Who.Count + "명", "제쳤어요", Times(Turn) is { Length: > 0 } times ? times + " 돌파" : "공을 몰고 지나갔어요", Name, t, from); int foe = Foe(c), mark = Mark(foe), n = S.Way.Count - 1; float run = Seg(t, .3f, 1.2f) * n; const int ink = 0x7fe0ff; double hx = S.Way[0].X, hy = S.Way[0].Y;
            Pins(p, S.Foes, foe, e, from + 1);
            for (int pass = 0; pass < 2; pass++) for (int i = 0; i < n && i < run; i++) { var g = S.Way[i]; var h = S.Way[i + 1]; float q = Math.Min(1, run - i); hx = g.X + (h.X - g.X) * q; hy = g.Y + (h.Y - g.Y) * q; if (pass == 0) p.Way(1, 6.8f, CastPitch.Shade, false, (g.X, g.Y), (hx, hy)); else { p.Way(1, 4.4f, ink, false, (g.X, g.Y), (hx, hy)); k.Dot(p.U(hx, hy), p.V(hy), 2.2f, ink, e); } }
            for (int i = 0; i < S.Beaten.Count; i++)
            {
                var m = S.Beaten[i]; far = Math.Max(0, Seg(t, .5f + .9f * i / Math.Max(1, S.Beaten.Count - 1), .25f)); p.Disc(m.X, m.Y, 10.5f, mark, .34f * (float)far, mark); p.Pin(m.X, m.Y, 7, foe, e);
                float up = p.V(m.Y) - 24 * p.Near(m.Y); if (up < p.Foot - 118) up = p.V(m.Y) + 16; p.Tell((i + 1).ToString(CultureInfo.InvariantCulture), p.U(m.X, m.Y), up, 15, mark, (float)far);
            }
            Him(p, hx, hy, c, e);
        }
    }

    /// <summary>12. 바로 되찾기.</summary>
    internal sealed class CastBack : CastFront
    {
        internal CastPlay.Back S; internal string By = "";   // the man who won it back
        internal CastBack() { Kind = "back"; Length = 6f; }
        internal int Seconds => Math.Max(1, (int)Math.Round(S.Seconds));
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            // back-clear-v1 (jacob 12-28): where it was lost and where it was won back, with the words on the grass; of the men only those near it, and whose they are
            const int gold = 0xffc94d, near = 16; double from = Math.Min(S.X0, S.X) - 20; int foe = Foe(c); var (p, x, y, e, _) = Open(k, c, Seconds + "초", "만에 되찾음", "공을 잃고 바로 되찾았어요", "골문까지 " + M(S.Metres), t, from); Sides(k, c, x, y, e, foe);
            double Off(CastPlay.Dot m) => Math.Sqrt((m.X - S.X) * (m.X - S.X) + (m.Y - S.Y) * (m.Y - S.Y)); var men = new List<(CastPlay.Dot D, bool Us)>(); foreach (var m in S.Ours) if (Off(m) < near) men.Add((m, true)); foreach (var m in S.Foes) if (Off(m) < near) men.Add((m, false)); men.Sort((a, d) => a.D.Y.CompareTo(d.D.Y));
            float b = Ease(t, .5f, .8f), w = Ease(t, 1.2f, .35f), u0 = p.U(S.X0, S.Y0), v0 = p.V(S.Y0), u1 = p.U(S.X, S.Y), v1 = p.V(S.Y), far = (float)Math.Sqrt((u1 - u0) * (u1 - u0) + (v1 - v0) * (v1 - v0)); bool apart = far > 16, over = v0 <= v1;
            p.Disc(S.X, S.Y, 15 * w, gold, .42f * w, gold); foreach (var (d, us) in men) p.Pin(d.X, d.Y, 7, us ? 0xffffff : foe, e);
            if (apart) { float gu = u0 + (u1 - u0) * b, gv = v0 + (v1 - v0) * b; k.Line(u0, v0, gu, gv, CastPitch.Shade, e, 7); k.Line(u0, v0, gu, gv, 0x7fe0ff, e, 4); k.Dot(u0, v0, 6.4f, 0x0b2413, e); k.Dot(u0, v0, 5, 0x7fe0ff, e); }
            k.Dot(u1, v1, 7.4f, 0x0b2413, w); k.Dot(u1, v1, 6, gold, w);
            // one word over its place and one under it; no room there, or both on one side = the first one beside its place, on the side the ball did not go to
            float roof = p.V(0) + 3, foot = p.Foot - 11, low = over || !apart || v1 - 21 < roof ? 1 : -1; if (v1 + 21 * low > foot) low = -1; float lv = v0 - 19 * low, lu = u0; if (lv < roof || lv > foot) { lv = v0; lu += u0 <= u1 ? -31 : 31; }
            if (apart) p.Tell("뺏김", lu, lv, 14, 0x7fe0ff, Ease(t, .3f, .3f)); p.Tell("되찾음", u1, v1 + 21 * low, 14, gold, w);
        }
    }

    /// <summary>19. 골키퍼가 나온 거리: our own goal is at the left.</summary>
    internal sealed class CastKeeper : CastFront
    {
        internal CastPlay.Out S;
        internal CastKeeper() { Kind = "keeper"; Length = 6f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var (p, _, _, e, _) = Open(k, c, M(S.Metres), "골문에서", "골키퍼가 끊었어요", Name, t); float q = Ease(t, .3f, .8f); double hx = S.X * q, hy = CastMath.Width / 2 + (S.Y - CastMath.Width / 2) * q;
            p.Way(1, 6.4f, CastPitch.Shade, false, (0, CastMath.Width / 2), (hx, hy)); p.Way(1, 4, 0x7fe0ff, false, (0, CastMath.Width / 2), (hx, hy)); p.Disc(1, CastMath.Width / 2, 7, 0xffffff, .3f, 0xffffff);
            Pins(p, S.Foes, Foe(c), e, 1); Him(p, hx, hy, c, e, 34);
        }
    }

    /// <summary>14. 잔상 다시 보기: how the scorer came to where he shot.</summary>
    internal sealed class CastGhost : CastGoal
    {
        internal CastPlay.Run S; internal readonly List<CastPlay.Dot> Foes = new();
        internal CastGhost() { Kind = "ghost"; Length = 6.4f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            double from = CastMath.Length; foreach (var d in S.Way) from = Math.Min(from, d.X); from -= 12; var (p, _, _, e, _) = Open(k, c, M(S.Metres), CastSprint.Took(S.Seconds) + " 동안", "골을 만든 움직임", Name, t, from);
            for (int i = 0; i < 4; i++) { float q = Seg(t, .3f + i * .28f, .28f); if (q > 0) p.Way(.8f, 2.6f, 0x7fe0ff, false, (S.Way[i].X, S.Way[i].Y), (S.Way[i].X + (S.Way[i + 1].X - S.Way[i].X) * q, S.Way[i].Y + (S.Way[i + 1].Y - S.Way[i].Y) * q)); }
            Pins(p, Foes, Foe(c), e, from);
            for (int i = 0; i < 5; i++)
            {
                float a = Ease(t, .3f + i * .28f, .25f) * new[] { .34f, .46f, .6f, .78f, 1f }[i]; if (a <= 0) continue; var d = S.Way[i]; float z = (22 + 3 * i) * p.Near(d.Y);
                if (Face != null) p.FaceAt(Face, p.U(d.X, d.Y), p.V(d.Y), z, i == 4 ? c.To : 0xffffff, a); else p.Pin(d.X, d.Y, 6 + .8f * i, i == 4 ? c.To : 0xffffff, a);
            }
        }
    }

    /// <summary>7. 위에서 다시 보기, and 25. the best chance of the first half: the places run once more.</summary>
    internal sealed class CastAgain : CastPlate
    {
        internal CastPlay.Reel S; internal string Title = "위에서 다시 보기", Name = ""; internal bool Half;   // Half: at the break
        private readonly double _x0;
        internal CastAgain(CastPlay.Reel reel) { Kind = "again"; S = reel; Length = (float)Math.Clamp(reel.Frames[^1].T + 2.1, 4.5, 9.5); double x = CastMath.Length; foreach (var f in reel.Frames) x = Math.Min(x, f.BallX); _x0 = Math.Clamp(x - 14, 0, 50); }
        internal override float Still => Length;
        internal override bool Break => Half;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var (p, x, y, e, _) = Open(k, c, M(S.Metres), "골문까지", Title, " ", t, _x0); float tile = Clamp(Em(M(S.Metres)) * 26 + 22, 88, 164); k.Say(Name, x + tile + 11, y + 37, Wide - tile - 22 - 106, 14.5f, c.On, e); Sides(k, c, x, y, e, Foe(c));
            var F = S.Frames; double end = F[^1].T, at = Math.Clamp(t - .7, 0, end); int i = 0; while (i < F.Count - 2 && F[i + 1].T <= at) i++; var a = F[i]; var b = F[i + 1]; double q = b.T > a.T ? Math.Clamp((at - a.T) / (b.T - a.T), 0, 1) : 0;
            var all = new List<(double X, double Y, int Side, bool Him)>(a.No.Length);
            for (int m = 0; m < a.No.Length; m++)
            {
                double mx = a.X[m], my = a.Y[m]; for (int n = 0; n < b.No.Length; n++) if (b.No[n] == a.No[m] && b.Side[n] == a.Side[m]) { mx += (b.X[n] - mx) * q; my += (b.Y[n] - my) * q; break; }
                if (a.Side[m] != 0 && mx > _x0 + 1 && mx < CastMath.Length + 1) all.Add((mx, my, a.Side[m], a.Side[m] == 1 && a.No[m] == S.No));
            }
            for (int j = Math.Max(0, i - 7); j <= i; j++) { var f = F[j]; bool last = j == i; double nx = last ? a.BallX + (b.BallX - a.BallX) * q : F[j + 1].BallX, ny = last ? a.BallY + (b.BallY - a.BallY) * q : F[j + 1].BallY; p.Way(.35f + .6f * (j - i + 8) / 8f, 3, 0x7fe0ff, false, (f.BallX, f.BallY), (nx, ny)); }
            all.Sort((m, n) => m.Y.CompareTo(n.Y)); int foe = Foe(c); foreach (var m in all) { if (m.Him) p.Disc(m.X, m.Y, 11, c.To, .5f, c.To); p.Pin(m.X, m.Y, m.Him ? 8 : 6.4f, m.Side == 2 ? foe : m.Him ? c.To : 0xffffff, e); }
            double bx = a.BallX + (b.BallX - a.BallX) * q, by = a.BallY + (b.BallY - a.BallY) * q; k.Dot(p.U(bx, by), p.V(by) - 2, 4.6f, 0x1c0b2e, e); k.Dot(p.U(bx, by), p.V(by) - 2, 3.4f, 0xffc94d, e);
            k.Box(x + 12, y + High - 7, Wide - 24, 3.4f, 1.7f, 0x0b2413, e); k.Box(x + 12, y + High - 7, (float)((Wide - 24) * at / end), 3.4f, 1.7f, Gold, e);
        }
    }

    /// <summary>10. 골 난이도.</summary>
    internal sealed class CastHard : CastGoal
    {
        internal int Mark, Block; internal double Metres; internal double? Chance; internal override float W => 364; internal override float H => 118;
        internal CastHard() { Kind = "hard"; Length = 6f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float w = 364, h = 118, side = 112; float e = Ease(t, 0, .35f), b = Ease(t, .3f, .9f), x = X + (X < k.W / 2 ? -40 : 40) * (1 - e), y = Y, at = x + side + 15, room = w - side - 27; k.Card(X, y, w, h); Plate(k, c, x, y, w, h, e);
            k.Box(x, y, side, h, 10, 0, 0, 10, Mix(c.From, c.To, .55f), e); k.Say(((int)Math.Round(Mark * b)).ToString(CultureInfo.InvariantCulture), x + 6, y + 49, side - 12, 54, c.On, e, 0); k.Say("골 난이도", x + 6, y + 95, side - 12, 15.5f, c.On, e, 0);
            string line = Block > 0 ? "앞에 상대 " + CastFront.Count(Block) : "", xg = Chance is double q ? "xG " + q.ToString("0.00", CultureInfo.InvariantCulture) : "";
            k.Say(CastPlay.HardWord(Mark), at, y + 24, room, 21, 0xffc94d, e); k.Say(Name + ", 골문까지 " + Math.Round(Metres).ToString("0", CultureInfo.InvariantCulture) + "m", at, y + 58, room, 17, c.Text, e); k.Say(line.Length > 0 && xg.Length > 0 ? line + ", " + xg : line + xg, at, y + 87, room, 17, c.Dim, e);
        }
    }

    /// <summary>11. 맞대결 중간 점수.</summary>
    internal sealed class CastScore : CastScene
    {
        internal string Ours = "", Theirs = "", Face, Foe; internal int A, B, FoeNo; internal bool Us;   // Us: the last point was ours
        internal CastScore() { Kind = "score"; Length = 5f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float w = 404, h = 122, z = 50; float e = Ease(t, 0, .35f), b = Ease(t, .4f, .35f); var (x, y) = Card(k, c, "맞대결 중간 점수", "제치거나 뺏으면 1점", w, h, t); float my = y + 65, foot = y + h - 15, name = w / 2 - 20, size = Math.Min(16, name / Math.Max(1, Math.Max(Em(Ours), Em(Theirs))));
            Man(x + 12, Face, Ours, c.To, "우리"); k.Say(Ours, x + 12, foot, name, size, c.Text, e); k.Say(Theirs, x + w - 12 - name, foot, name, size, c.Text, e, 1); Man(x + w - 12 - z, Foe, Theirs, Vivid(c.Them), FoeNo > 0 ? FoeNo.ToString(CultureInfo.InvariantCulture) : "");
            float mid = x + w / 2, big = 40; k.Say(A.ToString(CultureInfo.InvariantCulture), mid - 58, my, 44, big + (Us ? 4 * (1 - b) : 0), Us ? 0xffc94d : c.Text, e, 1); k.Say("대", mid - 12, my + 3, 24, 19, c.Dim, e, 0); k.Say(B.ToString(CultureInfo.InvariantCulture), mid + 14, my, 44, big + (Us ? 0 : 4 * (1 - b)), Us ? c.Text : 0xffc94d, e);
            void Man(float px, string face, string who, int rgb, string stand) { k.Dot(px + z / 2, my, z / 2, face != null ? 0x55606a : rgb, e); if (face != null) k.Show(face, px, my - z / 2, z, z, z / 2, e); else k.Say(stand == "우리" ? "" : stand, px, my, z, 24, 0xffffff, e, 0); }
        }
    }

    /// <summary>What runs while the ball runs: a small strip whose figures go on. Done = the scene is over; it stays readable for a moment and goes.</summary>
    internal abstract class CastLive : CastScene
    {
        internal bool Done; internal float Least = 1.4f;
        protected CastLive() { Length = 40f; }
        internal override float Still => Length;
        protected (float X, float Y, float E) Strip(CastInk k, CastTone c, float w, float h, float t) { float e = Ease(t, 0, .3f), x = 14 - 40 * (1 - e), y = 620 - h; k.Card(14, y, w, h); Plate(k, c, x, y, w, h, e); return (x, y, e); }
    }

    /// <summary>8. 패스 콤보.</summary>
    internal sealed class CastCombo : CastLive
    {
        internal int Passes; private int _was; private float _at;
        internal CastCombo() { Kind = "combo"; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var (x, y, e) = Strip(k, c, 240, 88, t); if (Passes != _was) { _was = Passes; _at = t; } float pop = 1 - Ease(t, _at, .3f);
            k.Box(x, y, 104, 88, 10, 0, 0, 10, Mix(c.From, c.To, .55f + .3f * pop), e); k.Say(Passes.ToString(CultureInfo.InvariantCulture), x + 4, y + 44, 96, 52 + 7 * pop, c.On, e, 0); k.Say("패스 콤보", x + 118, y + 27, 114, 19, c.Text, e);
            int n = Math.Min(16, Passes); for (int i = 0; i < n; i++) { float h = 8 + i * 1.3f; k.Box(x + 118 + i * 7, y + 74 - h, 4.6f, h, 2, i >= 10 ? 0xffc94d : Mix(c.Main, 0xffffff, .5f + .05f * Math.Min(i, 10)), e); }
        }
    }

    /// <summary>18. 몰아붙인 시간.</summary>
    internal sealed class CastSiege : CastLive
    {
        internal double Seconds, Record;   // Record: the longest spell today before this one
        internal CastSiege() { Kind = "siege"; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var (x, y, e) = Strip(k, c, 306, 80, t); float mx = x + 43, my = y + 40; string s = ((int)Seconds).ToString(CultureInfo.InvariantCulture); k.Start(); for (int i = 0; i < 40; i++) { double q = i * Math.PI / 20; k.To(mx + 25 * (float)Math.Cos(q), my + 25 * (float)Math.Sin(q)); } k.Stroke(Mix(c.Deep, 0xffffff, .25f), e, 6.5f, true);
            double part = Math.Clamp(Seconds % 60 / 60, .02, 1); k.Start(); for (int i = 0; i <= 40; i++) { double q = -Math.PI / 2 + part * i / 40 * 2 * Math.PI; k.To(mx + 25 * (float)Math.Cos(q), my + 25 * (float)Math.Sin(q)); } k.Stroke(c.To, e, 6.5f);
            k.Say(s, mx - 20, my, 40, 21, c.Text, e, 0); k.Say(s + "초째 몰아붙이는 중", x + 84, y + 28, 214, 19, c.Text, e); k.Say(Record > 0 && Seconds > Record ? "오늘 가장 길어요" : "상대 진영에서 공을 지켰어요", x + 84, y + 54, 214, 15.5f, Record > 0 && Seconds > Record ? 0xffc94d : c.Dim, e);
        }
    }

    /// <summary>15. 따라붙는 간격.</summary>
    internal sealed class CastChase : CastLive
    {
        internal string Name = "", Face, Foe = ""; internal double Gap; internal int Turn; internal int No; internal double Seen = -1; private double _shown = -1;
        internal CastChase() { Kind = "chase"; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float w = 372, h = 72, z = 48; var (x, y, e) = Strip(k, c, w, h, t); float my = y + h / 2; _shown = _shown < 0 ? Gap : _shown + (Gap - _shown) * .12; string gap = _shown.ToString("0.0", CultureInfo.InvariantCulture) + "m", say = Turn > 0 ? "벌어지는 중" : Turn < 0 ? "따라붙는 중" : "쫓기는 중";
            k.Dot(x + 12 + z / 2, my, z / 2, Face != null ? 0x55606a : c.To, e); if (Face != null) k.Show(Face, x + 12, my - z / 2, z, z, z / 2, e); else k.Say(No > 0 ? No.ToString(CultureInfo.InvariantCulture) : "", x + 12, my, z, 21, c.On, e, 0);
            k.Dot(x + w - 12 - z / 2, my, z / 2 - 1, Vivid(c.Them), e); k.Say(Foe, x + w - 12 - z, my, z, 21, 0xffffff, e, 0); float l = x + 72, r = x + w - 72;
            k.Say(gap, l, y + 25, 96, 25, c.Text, e, 1); k.Say(say, l + 106, y + 26, r - l - 106, 15.5f, Turn < 0 ? 0xff9a76 : 0xffc94d, e); k.Box(l, y + 48, r - l, 5, 2.5f, Mix(c.Deep, 0xffffff, .22f), e); k.Box(l, y + 48, (r - l) * (float)Math.Clamp(_shown / 9, .04, 1), 5, 2.5f, c.To, e);
        }
    }

    /// <summary>20. 골키퍼와 1대1.</summary>
    internal sealed class CastOne : CastLive
    {
        internal string Name = "", Face; internal int No;
        internal CastOne() { Kind = "one"; Least = 1f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float w = 330, h = 64, z = 42, side = 108; var (x, y, e) = Strip(k, c, w, h, t); float my = y + h / 2, beat = .5f + .5f * (float)Math.Sin(t * 9); k.Box(x, y, side, h, 10, 0, 0, 10, Mix(Mix(c.From, c.To, .55f), c.To, beat), e); k.Say("1 대 1", x + 4, my, side - 8, 27, c.On, e, 0);
            float at = x + side + 13; k.Dot(at + z / 2, my, z / 2, Face != null ? 0x55606a : c.To, e); if (Face != null) k.Show(Face, at, my - z / 2, z, z, z / 2, e); else k.Say(No > 0 ? No.ToString(CultureInfo.InvariantCulture) : "", at, my, z, 19, c.On, e, 0);
            k.Say(Name, at + z + 10, y + 22, w - side - z - 33, 18, c.Text, e); k.Say("골키퍼만 남았어요", at + z + 10, y + 44, w - side - z - 33, 15.5f, 0xffc94d, e);
        }
    }
}
