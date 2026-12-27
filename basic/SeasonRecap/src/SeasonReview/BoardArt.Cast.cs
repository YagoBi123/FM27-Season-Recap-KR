using System;

namespace SeasonReview
{
    /// <summary>cast-v1 (jacob 12-24 18:56 KST '완전 똑같이만들어', 19:16 '선수 득점칸이나 정보나 비서말같은것도'): the two sets drawn after a real broadcast keep its places too.
    /// 잉글랜드 중계: his photo on the club's colour at the left, green lightning along its edge. 유럽 대항전 중계: the photo melts into the plate at the right, the minute above it.</summary>
    internal sealed partial class BoardArt
    {
        private const float FieldW = 206f;

        private Picture SideOwn(float scale, Kit k, float height, string number, Picture photo, string minute, string goals, string name, Picture logo)
        {
            const float w = Scorer.SideW; var c = Canvas.Empty(w, height, scale); string id = k.Wear.Wear;
            if (CompArt.Of(id) is { Edge: not null } look)
            {
                var back = Canvas.Empty(FieldW, height, scale); back.Fill(k.Side); Lay(back, 0f, 0f);
                if (photo.Rgba != null) { float fit = Math.Max(FieldW * 1.04f / photo.W, height * .86f / photo.H); Face(photo, (FieldW - 14f - photo.W * fit) / 2f, height - photo.H * fit, fit, (u, v) => u < FieldW); } else Low();
                c.Clear = true; Cut(look);
                if (logo.Rgba != null) Mark(c, logo, 32f, 32f, 42f);   // the user's own logo of the league, over his shoulder
            }
            return c.Done();

            // Where the photo ends and the plate begins: the shape and the colours of the competition.
            void Cut(CompArt look)
            {
                int end = Math.Min(c.W, (int)Math.Round(FieldW * scale)); for (int y = 0; y < c.H; y++) for (int x = 0; x < end; x++)
                {
                    float plate = 0f, trim = 0f;
                    for (int q = 0; q < 4; q++)
                    {
                        float u = (x + ((q & 1) == 0 ? .25f : .75f)) / scale, v = (y + (q < 2 ? .25f : .75f)) / scale, past = Past(u, v);   // past: how far beyond the photo's end, in units
                        if (past >= 0f) plate += .25f; else if (past >= -Wide()) trim += .25f;
                    }
                    if (trim > 0f) c.Blend(x, y, look.TrimAt(y, c.H), trim / Math.Max(.25f, 1f - plate)); if (plate > 0f) c.Blend(x, y, k.Bg, plate);
                }
                float Wide() => look.Edge == "bolt" ? 17f : look.Edge == "slant" ? 13f : 7f;
                float Past(float u, float v)
                {
                    float t = v / height;
                    if (look.Edge == "bolt") return u - (FieldW - 4f - 30f * t - (t < .5f ? 0f : -16f) - (t < .5f ? 6f * t : 0f));
                    if (look.Edge == "slant") return u - (FieldW - 40f * t);
                    if (look.Edge == "disc") { float r = height * .66f, dx = u - (FieldW - 2f - r), dy = v - height * .5f; return dx < 0f ? -99f : (float)Math.Sqrt(dx * dx + dy * dy) - r; }
                    return u - (FieldW - 6f);
                }
            }
            void Low() { if (!string.IsNullOrEmpty(number) && Can(number)) Text(c, number, 900, 44f, 20f, Line(height - 50f, 46f, 44f), k.Low, -3f); }
            void Lay(Canvas from, float x0, float y0)
            {
                int dx = (int)Math.Round(x0 * scale), dy = (int)Math.Round(y0 * scale);
                for (int y = 0; y < from.H && y + dy < c.H; y++) Buffer.BlockCopy(from.Px, y * from.W * 4, c.Px, ((y + dy) * c.W + dx) * 4, Math.Min(from.W, c.W - dx) * 4);
            }
            void Face(Picture p, float x0, float y0, float fit, Func<float, float, bool> seen)
            {
                for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++)
                { float u = (x + .5f) / scale, v = (y + .5f) / scale; if (u < x0 || v < y0 || u >= x0 + p.W * fit || v >= y0 + p.H * fit || !seen(u, v)) continue; var (rgb, a) = Pixel(p, (u - x0) / fit - .5f, (v - y0) / fit - .5f); c.Blend(x, y, rgb, a); }
            }
        }

        internal sealed partial class Voice
        {
            /// <summary>The 비서 in the place these sets give her: a square field that begins the plate (a round picture on the plate for the game cards).</summary>
            private Picture Square(BoardArt art, float scale, Picture photo)
            {
                const float left = 8f, wide = PhotoW - left; bool isle = Skin.Wear == "isle"; var c = Canvas.Empty(PhotoW, H(art), scale); float top = Up;
                var g = Canvas.Empty(wide, Low, scale); { var look = CompArt.Of(Skin.Wear); for (int y = 0; y < g.H; y++) for (int x = 0; x < g.W; x++) g.Put(x, y, isle ? look.TrimAt(y, g.H) : look.At(x / scale, y / scale, 1 / scale, wide, Low), 1f); }
                if (photo.Rgba != null)
                {
                    float fit = Math.Max(wide / photo.W, Low / photo.H), px = (wide - photo.W * fit) / 2f;
                    for (int y = 0; y < g.H; y++) for (int x = 0; x < g.W; x++) { var (rgb, a) = Pixel(photo, ((x + .5f) / scale - px) / fit - .5f, (y + .5f) / scale / fit - .5f); g.Blend(x, y, rgb, a); }
                }
                else art.Text(g, "비서", 900, 24f, (wide - art.Measure("비서", 900, 24f)) / 2f, Low / 2f + .356f * 24f, 0xffffff);
                int dx = (int)Math.Round(left * scale), dy = (int)Math.Round(top * scale);
                for (int y = 0; y < g.H && y + dy < c.H; y++) Buffer.BlockCopy(g.Px, y * g.W * 4, c.Px, ((y + dy) * c.W + dx) * 4, Math.Min(g.W, c.W - dx) * 4);
                return c.Done();
            }
        }

        internal sealed partial class Line1
        {
            /// <summary>A substitution of 잉글랜드 중계 and 유럽 대항전 중계: who comes on the set's own plate, who goes on a second field. Same places and width as the shared line.</summary>
            internal Picture PaintSub(BoardArt art, float scale, Tone t)
            {
                if (Kind != "sub" || t.Wear is not ("isle" or "nova")) return default;
                float w = W(art), tab = TabW(art), mid = H / 2f, at = Start(art), leave = w; foreach (var b in Bits) { at += b.Gap; if (b.What == What.Down) leave = at - 11f; at += Wide(art, b); }
                float full = Tall; var c = Canvas.Empty(w, full, scale); float round = Math.Min(t.Round, H / 2f) * scale; string id = t.Wear;
                for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++) { float cover = Corner(x, y, c.W, c.H, round); if (cover > 0f) c.Put(x, y, t.Plate((x + .5f) / c.W), cover); }
                int up, down, soft, ink; float lean = id == "nova" ? 0f : 9f;
                if (id == "isle")
                {
                    Slab(c, leave, w + 20f, lean, 0f, 0xe4d8eb, 0xe4d8eb); Slab(c, 0f, tab, 0f, lean, 0x05e3ff, 0x5aa0ff);
                    ink = 0x37003c; up = 0x0f7f56; down = 0xc2134f; soft = t.Soft;
                }
                else
                {
                    Slab(c, leave, w + 1f, 0f, 0f, 0x04073a, 0x04073a); Slab(c, 0f, tab, 0f, 0f, 0xffffff, 0xffffff); c.Box(leave, 0f, 1f, H, 0x3546b4, 0x3546b4);
                    ink = 0x0a1172; up = 0x7ff0ff; down = 0xff8fb4; soft = t.Soft;
                }
                float big = id == "nova" ? 23f : 20f; art.Text(c, Tab, 900, big, (tab - lean * .8f - art.Measure(Tab, 900, big)) / 2f, Line(0f, H, big), ink);
                at = Start(art); foreach (var b in Bits)
                {
                    at += b.Gap; float wide = Wide(art, b), x = at + wide / 2f;
                    switch (b.What)
                    {
                        case What.Text: art.Text(c, b.Text, b.Weight, b.Size, at, Line(0f, H, b.Size), b.Tint == Tint.Ink ? t.Ink : soft); break;
                        case What.Crest: Stamp1(c, b.Crest, at, (H - Badge) / 2f, Badge); break;
                        case What.Up or What.Down:
                            float f = b.What == What.Up ? 1f : -1f; int paint = f > 0f ? up : down;
                            if (id == "nova") { c.Stroke(x - 6f, mid + 3f * f, x, mid - 3.5f * f, 3.2f, paint); c.Stroke(x, mid - 3.5f * f, x + 6f, mid + 3f * f, 3.2f, paint); }
                            else { c.Disc(x, mid, 8.5f, paint); c.Shape(new[] { x - 4.4f, mid + 2.6f * f, x, mid - 3.8f * f, x + 4.4f, mid + 2.6f * f }, 0xffffff); }
                            break;
                    }
                    at += wide;
                }
                LowRow(art, c, w, t.Ink, LineDress.Of(t).Soft, LineDress.Of(t).Hot, LineDress.Of(t).Bad, Mix(t.Plate(.5f), LineDress.Of(t).Soft, .3f));
                return c.Done();
            }
        }
    }
}
