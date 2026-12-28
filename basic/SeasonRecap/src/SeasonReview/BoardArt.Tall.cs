using System;
using System.Threading;

namespace SeasonReview
{
    /// <summary>board-tall-v1 (jacob 12-28 00:21 KST '1번사진이 너무 작아보이는데 2번 자리까지 합치거나하면', picked B '띠와 로고 칸까지 합치기'): on the plate that the 정보판 shares
    /// with the 비서 the title band is gone and our badge at the right too. The minute and the name of the card stand small over the card, the card itself is up to 1.26
    /// times as large and goes on to the right end. Every card is laid out as before, only to another right end (Card.End), and then enlarged here as a whole.
    /// A card that shows a man large keeps the field at the right for his photo. The plate that stands alone is as it was.</summary>
    internal sealed partial class BoardArt
    {
        private const float TallLeft = 16f, TallMid = 62f, TallRoom = 82f;   // left end of the words; middle and height of what is under the name of the card

        internal abstract partial class Card
        {
            /// <summary>Told once, when the card is made and it is known whether he has a photo.</summary>
            internal void Stretch()
            {
                bool man = Photo != null; Tall = true; K = Math.Min(man ? 1.12f : 1.26f, TallRoom / (Foot - Top));
                End = TallLeft + ((man ? 436f : Width - TallLeft) - TallLeft) / K; if (this is Proof p) p.Shows.End = End;
            }
            internal float AtX(float x) => TallLeft + (x - TallLeft) * K;
            internal float AtY(float y) => TallMid + (y - (Top + Foot) / 2f) * K;
        }

        /// <summary>Where the name of the card must end.</summary>
        private static float TagEnd(Card c) => c.Tall && c.Photo == null ? Width - TallLeft : 436f;

        private static byte[] _layer;   // the layer of the card painted last; two workers at once make a second one
        private void PaintTall(Card c, Canvas g, float scale, Tone tone)
        {
            float x0 = c.AtX(0f), y0 = c.AtY(0f); int left = (int)Math.Round(x0 * scale), top = (int)Math.Round(y0 * scale);
            int w = Math.Max(1, (int)Math.Round((Width - x0) * scale)), h = Math.Max(1, (int)Math.Round((Height - y0) * scale)), size = w * h * 4;
            var px = Interlocked.Exchange(ref _layer, null); if (px == null || px.Length < size) px = new byte[size]; else Array.Clear(px, 0, size);
            var on = new Canvas { W = w, H = h, S = scale * c.K, Px = px, Clear = true }; c.Paint(this, on, tone);
            for (int y = Math.Max(0, -top); y < on.H && y + top < g.H; y++) for (int x = Math.Max(0, -left); x < on.W && x + left < g.W; x++)
            {
                int i = (y * on.W + x) * 4; byte a = on.Px[i + 3]; if (a > 0) g.Blend(x + left, y + top, on.Px[i] << 16 | on.Px[i + 1] << 8 | on.Px[i + 2], a / 255f);
            }
            _layer = px;
        }

        private static void FitTall(Card c, Part[] parts)
        {
            for (int i = 0; i < parts.Length; i++)
            {
                ref var p = ref parts[i];
                if (p.Look == Look.Glint) { if (c.Photo == null) { p.Dx -= Width - p.X; p.X = Width; } continue; }   // the light crosses the whole plate
                p.X = c.AtX(p.X); p.Y = c.AtY(p.Y); p.W *= c.K; p.H *= c.K; p.Dx *= c.K; p.Dy *= c.K; if (p.Look != Look.Dial) p.Edge *= c.K;   // the edge of a dial is how far it is filled
            }
        }

        internal sealed partial class Tone
        {
            internal bool Tall; private int _band = -1;
            /// <summary>Takes the title band away. Its colour stays as a thin line along the top, and what was written on it gets a colour for the plate.</summary>
            private void Merge()
            {
                Tall = true; if (Head < 0) return;
                _band = Head; Head = -1; if (Chip < 0 && Contrast(Lit, Bg) < 4.5) Lit = Ink; if (Contrast(Tag, Bg) < 4.5) Tag = Soft;
            }
            internal int Band => _band;
        }

        /// <summary>The line that is left of the title band, along the whole joined plate; this picture begins at x, in units of the card.</summary>
        private static void Hem(Canvas c, Tone t, float x) => Hem(c, t, x + One.For(t.Alone).Before, 1f);
        /// <summary>The same on the plate under everything.</summary>
        private static void Hem(Canvas c, Tone t) => Hem(c, t, 0f, One.CardK);
        private static void Hem(Canvas c, Tone t, float from, float k)
        {
            if (t.Band < 0) return;
            var look = CompArt.Of(t.Wear); float whole = One.For(t.Alone).PlateW / One.CardK, high = 3f * k; int parts = look?.Rule?.Length ?? 0;
            if (parts > 1) { for (int i = 0; i < parts; i++) c.Box((whole * i / parts - from) * k, 0f, whole / parts * k, high, look.Rule[i], look.Rule[i]); return; }
            if (look?.Band != null) { for (float x = 0f; x < c.W / c.S; x += 1f) { int ink = look.HeadAt(from + x / k, whole); c.Box(x, 0f, 1f, high, ink, ink); } return; }
            int one = parts == 1 ? look.Rule[0] : t.Band; c.Box(0f, 0f, c.W / c.S, high, one, one);
        }
    }
}
