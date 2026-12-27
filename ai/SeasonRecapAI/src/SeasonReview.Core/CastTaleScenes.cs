using System;
using System.Collections.Generic;
using System.Globalization;
using static SeasonReview.CastInk;

namespace SeasonReview
{
    // cast-tale-v1 (jacob 12-26 "38 39 40 41 42 44좋고 A유지하자"): the six cards. What they tell is worked out in CastTale. Same look and same corner as the others.

    /// <summary>38. 오프사이드 선: their second last man (or the ball) in white, our man in the bright colour. Theirs: the other way round.</summary>
    internal sealed class CastOffside : CastFront
    {
        internal CastPlay.Line S; internal bool Theirs;
        internal CastOffside() { Kind = "offside"; Length = 6f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            double from = Math.Clamp(S.Last - 26, 30, 58); var (p, _, _, e, _) = Open(k, c, CastPlay.Rough(S.Metres), "쯤 앞섰어요", Theirs ? "상대 오프사이드였어요" : "오프사이드였어요", Name, t, from); int foe = Theirs ? 0xffffff : Foe(c), mate = Theirs ? Foe(c) : 0xffffff, hot = Theirs ? Mark(mate) : c.To; const double W = CastMath.Width;
            double a = Ease(t, .3f, .45f), b = Ease(t, .7f, .45f); p.Quad(S.Last, 0, CastMath.Length, 0, CastMath.Length, W * a, S.Last, W * a, 0xffffff, .13f);
            p.Way(1, 3.4f, 0xffffff, false, (S.Last, 0), (S.Last, W * a)); if (b > 0) p.Way(1, 3.4f, hot, false, (S.X, 0), (S.X, W * b));
            Pins(p, S.Mates, mate, e, from); Pins(p, S.Foes, foe, e, from); if (S.BallX > from) p.PinAt(p.U(S.BallX, S.BallY), p.V(S.BallY), 4, Gold, e);
            if (Theirs) p.Pin(S.X, S.Y, 9.5f, mate, e); else Him(p, S.X, S.Y, c, e, 30);
        }
    }

    /// <summary>39. 오늘 이 선수의 슛: his last four, each on a little pitch of its own. After a goal it stands with the scorer card, else in the corner.</summary>
    internal sealed class CastBat : CastGoal
    {
        internal CastPlay.Tries S; internal int Turn; internal bool Goal;   // Turn: his how manieth of the match, 0 = FM's own count says something else
        internal CastBat() { Kind = "bat"; Length = 7f; }
        internal override string Place => Goal ? "path" : "corner"; internal override bool Low => !Goal; internal override float H => 170;
        protected override float Py => Goal ? Y : 620 - H; protected override float Px => Goal ? X : 14;
        internal static string Nth(int n) => n switch { 1 => "첫", 2 => "두", 3 => "세", 4 => "네", 5 => "다섯", 6 => "여섯", 7 => "일곱", 8 => "여덟", 9 => "아홉", 10 => "열", _ => "" };
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float w = Wide, head = 42; float e = Ease(t, 0, .35f), px = Px, x = px + (px < k.W / 2 ? -40 : 40) * (1 - e), y = Py, at = x + 12; k.Card(px, y, w, H); Plate(k, c, x, y, w, H, e); k.Band(x, y, w, head, 10, false, c.From, c.To, e);
            if (Face != null) { k.Show(Face, x + 8, y + 5, 32, 32, 16, e); at = x + 49; }
            string say = Nth(Turn) is { Length: > 0 } nth ? ", 오늘 " + nth + " 번째 슛" : ", 오늘의 슛"; k.Say(Name + say, at, y + head / 2, x + w - 10 - at, 18.5f, c.On, e);
            int n = Math.Min(4, S.All.Count), first = S.All.Count - n; const float gap = 8, one = (w - 24 - 3 * gap) / 4, tall = 58; float left = x + 12 + (w - 24 - n * one - (n - 1) * gap) / 2;
            for (int i = 0; i < n; i++)
            {
                var s = S.All[first + i]; float a = e * Ease(t, .25f + .3f * i, .3f), l = left + i * (one + gap), top = y + head + 11; if (a <= 0) continue; int ink = s.Result == 'g' ? Gold : s.Result is 's' or 'p' ? 0x7fe0ff : c.Dim, dot = s.Result is 'g' or 's' or 'p' ? ink : 0xffffff;
                // their half and a little more, the goal at the right; what ends outside it is drawn to the edge
                float U(double m) => l + 3 + (float)(Math.Clamp(m, 50, 105) - 50) / 55 * (one - 9); float V(double m) => top + 3 + (float)Math.Clamp(m / CastMath.Width, 0, 1) * (tall - 6);
                k.Box(l, top, one, tall, 5, 0x276f39, a); void Area(double d, double half, float q) { k.Start(); k.To(U(105), V(34 - half)); k.To(U(105 - d), V(34 - half)); k.To(U(105 - d), V(34 + half)); k.To(U(105), V(34 + half)); k.Stroke(0xffffff, q * a, 1.3f); }
                Area(16.5, 20.15, .5f); Area(5.5, 9.15, .4f); k.Box(U(105) - 1, V(29), 4, V(39) - V(29), 0, 0xffffff, a);
                float go = Ease(t, .4f + .3f * i, .4f), u0 = U(s.X), v0 = V(s.Y), u1 = u0 + (U(s.EndX) - u0) * go, v1 = v0 + (V(s.EndY) - v0) * go; k.Line(u0, v0, u1, v1, dot, a, 3); k.Dot(u0, v0, 5, 0x0b2413, a); k.Dot(u0, v0, 4, dot, a);
                k.Say(CastPlay.Outcome(s.Result), l, top + tall + 16, one, 16.5f, ink, a, 0); k.Say(s.Min > 0 ? s.Min + "′" : "", l, top + tall + 37, one, 15, c.Dim, a, 0);
            }
        }
    }

    /// <summary>40. 얼마나 빗나갔나: the post large, the ball beside it.</summary>
    internal sealed class CastWide : CastFront
    {
        internal CastPlay.Wide S;
        internal CastWide() { Kind = "miss"; Length = 5f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var (x, y, e, _) = Head(k, c, CastPlay.Rough(S.Off), "쯤 빗나감", (S.Left ? "왼쪽" : "오른쪽") + "으로 빗나갔어요", Name, t); float b = Ease(t, .3f, .5f), m = Ease(t, .8f, .35f), top = y + Top, high = High - Top, foot = top + high - 24; const float metre = 62, ball = 11;
            float F(float u) => S.Left ? x + Wide - u : x + u;   // u from the side where the goal is
            void Block(float u, float v, float w, float h, int rgb, float a) => k.Box(S.Left ? F(u + w) : F(u), v, w, h, 0, rgb, a);
            k.Box(x, top, Wide, high, 0, 0, 10, 10, CastPitch.Night, e); k.Box(x, foot, Wide, 24, 0, 0, 10, 10, 0x2f8443, e); const float post = 158; float bar = top + 13;
            for (int i = 1; i <= 9; i++) k.Line(F(post - i * 16.5f), bar, F(post - i * 16.5f), foot, 0xffffff, .16f * e, 1); for (float v = bar + 13; v < foot; v += 13) k.Line(F(0), v, F(post), v, 0xffffff, .16f * e, 1);
            Block(0, bar - 3, post + 3, 6, 0xffffff, e); Block(post - 3, bar - 3, 6, foot - bar + 6, 0xffffff, e);
            float side = post + 3 + ball + (float)S.Off * metre, by = foot - 28, sx = Wide - 10 + (side - Wide + 10) * b, sy = foot + 13 + (by - foot - 13) * b;
            for (float q = 0; q < b - .02f; q += .16f) { float r = Math.Min(b, q + .09f); k.Line(F(Wide - 10 + (side - Wide + 10) * q), foot + 13 + (by - foot - 13) * q, F(Wide - 10 + (side - Wide + 10) * r), foot + 13 + (by - foot - 13) * r, 0x7fe0ff, .9f * e, 3); }
            float l = post + 4, z = side - ball - 1; if (m > 0) { k.Line(F(l), by, F(l + (z - l) * m), by, Gold, e, 3); k.Line(F(l + 1), by - 8, F(l + 1), by + 8, Gold, e * m, 3); if (z - l > 8) k.Line(F(z), by - 8, F(z), by + 8, Gold, e * m, 3); }
            k.Dot(F(sx), sy, ball + 2, 0x1c0b2e, e); k.Dot(F(sx), sy, ball, 0xffffff, e);
        }
    }

    /// <summary>41. 1 대 3을 막았다: a low band, for our defenders.</summary>
    internal sealed class CastHeld : CastPlate
    {
        internal CastPlay.Held S; internal string Name = "";
        internal CastHeld() { Kind = "clutch"; Length = 6f; }
        internal string Say => S.Back ? "따라와서 막았어요" : S.Us == 1 ? "혼자 막았어요" : S.Us == 2 ? "둘이서 막았어요" : "셋이서 막았어요";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float h = 82, tag = 100, step = 25; int foe = Vivid(c.Them); float e = Ease(t, 0, .35f), men = (S.Us + S.Them) * step + 26, room = Math.Max(Em(Say) * 16, Math.Min(200, Em(Name) * 18.5f)) + 4, w = tag + 14 + men + 14 + room + 12, x = 14 - 40 * (1 - e), y = 620 - h, my = y + h / 2;
            k.Card(14, y, w, h); Plate(k, c, x, y, w, h, e); k.Box(x, y, tag, h, 10, 0, 0, 10, Mix(c.From, c.To, .55f), e); k.Say(S.Us + " 대 " + S.Them, x + 6, my, tag - 12, 30, c.On, e, 0); float at = x + tag + 14 + step / 2;
            for (int i = 0; i < S.Us + S.Them; i++)
            {
                bool us = i < S.Us; if (i == S.Us) { k.Box(at - 8, my - 1.5f, 16, 3, 1.5f, Mix(c.Deep, 0xffffff, .4f), e); at += 26; } float a = e * Ease(t, .2f + .1f * i, .25f);
                k.Dot(at, my - 11, 6.6f, us ? 0xffffff : foe, a); k.Box(at - 9.5f, my - 2, 19, 19, 9, 9, 2, 2, us ? 0xffffff : foe, a); at += step;
            }
            at = x + tag + 14 + men + 14; k.Say(Name, at, my - 12, room, 18.5f, c.Text, e); k.Say(Say, at, my + 13, room, 16, Gold, e);
        }
    }

    /// <summary>42. 누가 끌고 갔나: the man who drew them, and the one who was free because of it.</summary>
    internal sealed class CastPull : CastFront
    {
        internal CastPlay.Pull S; internal string To = "";
        internal CastPull() { Kind = "pull"; Length = 6f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            double from = Math.Min(S.X0, S.X1) - 16; var (p, _, _, e, _) = Open(k, c, S.Men + "명", "끌고 옴", Josa(Name, "이", "가") + " 끌고", Josa(To, "이", "가") + " 비었어요", t, from); float a = Ease(t, .25f, .5f), b = Ease(t, .9f, .5f); int foe = Foe(c); from = Math.Clamp(from, 0, 58);
            Round(S.X0, S.Y0, 7.6 * a, c.To, .3f); Round(S.X1, S.Y1, Math.Min(S.Room, 8) * b, Gold, .32f);
            foreach (var m in S.Foes) if (m.Hot) p.Way(.95f * a, 2.6f, 0xffffff, false, (m.X, m.Y), (m.X + (S.X0 - m.X) * a, m.Y + (S.Y0 - m.Y) * a));
            if (b > 0) p.Fly(p.U(S.X0, S.Y0), p.V(S.Y0) - 6, p.U(S.X1, S.Y1), p.V(S.Y1) - 6, 9, b, CastPitch.Ball, 3.4f);
            Pins(p, S.Foes, foe, e, from); if (S.Y1 < S.Y0) { p.Pin(S.X1, S.Y1, 8.5f, 0xffffff, e); Him(p, S.X0, S.Y0, c, e, 30); } else { Him(p, S.X0, S.Y0, c, e, 30); p.Pin(S.X1, S.Y1, 8.5f, 0xffffff, e); }
            void Round(double mx, double my0, double r, int rgb, float o)
            {
                if (r < .3) return; var ring = new (double, double)[32]; for (int i = 0; i < 32; i++) { double q = i * Math.PI / 16; ring[i] = (Math.Clamp(mx + r * Math.Cos(q), from, CastMath.Length), Math.Clamp(my0 + r * Math.Sin(q), 0, CastMath.Width)); }
                k.Start(); foreach (var (rx, ry) in ring) k.To(p.U(rx, ry), p.V(ry)); k.Fill(rgb, o * e); p.Way(1, 2.2f, rgb, true, ring);
            }
        }
        /// <summary>이 or 가 after a name, by its last sound; a name in Latin letters by its last letter.</summary>
        internal static string Josa(string w, string closed, string open)
        {
            if (string.IsNullOrEmpty(w)) return w ?? ""; char z = w[^1]; bool shut = z is >= '가' and <= '힣' ? (z - '가') % 28 != 0 : char.IsDigit(z) ? "013678".Contains(z) : "lmnrLMNR".Contains(z); return w + (shut ? closed : open);
        }
    }

    /// <summary>44. 크로스가 떨어진 자리: at half-time, all that were seen.</summary>
    internal sealed class CastCross : CastPlate
    {
        internal List<CastPlay.Landing> S = new(); internal int Third, Most;
        internal CastCross() { Kind = "cross"; Length = 8f; When = "하프타임"; }
        internal override bool Break => true;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            bool lean = Most * 2 > S.Count; var (x, y, e, _) = Head(k, c, (lean ? Most : S.Count) + "번", lean ? Third == 0 ? "왼쪽" : Third == 1 ? "가운데" : "오른쪽" : "고르게", "크로스가 떨어진 자리", "모두 " + S.Count + "번", t); float b = Ease(t, 1.2f, .5f); int foe = Foe(c); var p = new CastPitch(k, x, y + Top, Wide, High - Top, e, 72); p.Ground(10);
            if (lean && b > 0) { double top = Third == 0 ? 13.85 : Third == 1 ? 27.28 : 40.72, low = top + 13.43; p.Quad(88.5, top, 105, top, 105, low, 88.5, low, Gold, .34f * b); p.Way(b, 2.2f, Gold, true, (88.5, top), (105, top), (105, low), (88.5, low)); }
            var all = new List<CastPlay.Landing>(S); for (int i = 0; i < all.Count; i++) { float a = Ease(t, .3f + .8f * i / all.Count, .25f); if (a <= 0) continue; p.Disc(all[i].X, all[i].Y, 7.4f, all[i].Ours ? 0xffffff : foe, .99f * a, all[i].Ours ? 0x1c0b2e : 0xffffff); }
            float my = y + 37, at = x + Wide - 11 - 2 * 51 + 6; Mark(0xffffff, "우리"); Mark(foe, "상대");
            void Mark(int rgb, string who) { k.Dot(at, my, 6.4f, rgb == 0xffffff ? 0x1c0b2e : 0xffffff, e); k.Dot(at, my, 5, rgb, e); k.Say(who, at + 10, my, 36, 14.5f, c.On, e); at += 51; }
        }
    }
}
