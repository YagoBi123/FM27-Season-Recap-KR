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
            if (id == "nova")
            {
                var back = Canvas.Empty(w, height, scale); back.Fill(k.Bg); KitField(back, k); float fit = photo.Rgba == null ? 0f : Math.Min(218f / photo.W, (height - 10f) / photo.H), px = w - 4f - photo.W * fit, py = height - photo.H * fit;
                for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++)
                {
                    float u = (x + .5f) / scale, v = (y + .5f) / scale, ramp = Clamp(u / 90f); int at = (y * back.W + x) * 4, ink = back.Px[at] << 16 | back.Px[at + 1] << 8 | back.Px[at + 2]; float cover = ramp * .9f;
                    if (fit > 0f && u > px && v > py) { var (rgb, a) = Pixel(photo, (u - px) / fit - .5f, (v - py) / fit - .5f); a *= Clamp((u - px) / 26f); ink = Mix(ink, rgb, a); cover = Math.Max(cover, a); }
                    float low = Clamp((v / height - .56f) / .44f); c.Put(x, y, Mix(ink, 0x070c33, low * low * .94f), Math.Max(cover, low * ramp));
                }
                if (!string.IsNullOrEmpty(minute) && Can(minute)) Text(c, minute, 900, 26f, w - 18f - Measure(minute, 900, 26f, -.4f), Line(12f, 36f, 26f), 0xffffff, -.4f);
                if (photo.Rgba == null) Low();
                return c.Done();
            }
            if (id == "isle")
            {
                var back = Canvas.Empty(FieldW, height, scale); back.Fill(k.Side); Lay(back, 0f, 0f);
                if (photo.Rgba != null) { float fit = Math.Max(FieldW * 1.04f / photo.W, height * .86f / photo.H); Face(photo, (FieldW - 14f - photo.W * fit) / 2f, height - photo.H * fit, fit, (u, v) => u < FieldW); } else Low();
                c.Clear = true; var edge = Canvas.Empty(FieldW, height, scale); edge.Clear = true; Bolt(edge, 0f, FieldW - 27f, height, k.Bg, k.Pill, 4f, false);   // the lightning over his shoulder, the plate behind it
                for (int y = 0; y < c.H; y++) for (int x = 0; x < edge.W; x++) { int at = (y * edge.W + x) * 4; if (edge.Px[at + 3] > 0) c.Blend(x, y, edge.Px[at] << 16 | edge.Px[at + 1] << 8 | edge.Px[at + 2], edge.Px[at + 3] / 255f); }
                if (logo.Rgba != null) Mark(c, logo, 32f, 32f, 42f);   // the user's own logo of the league, over his shoulder
            }
            return c.Done();

            void Low() { if (!string.IsNullOrEmpty(number) && Can(number)) Text(c, number, 900, 44f, id == "nova" ? w - 24f - Measure(number, 900, 44f, -3f) : 20f, Line(height - 50f, 46f, 44f), id == "isle" ? k.Low : 0xffffff, -3f); }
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
                var g = Canvas.Empty(wide, Low, scale); g.Fill(isle ? 0x57215e : 0x101a78);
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
                    Slab(c, leave, w + 20f, lean, 0f, 0x4b1553, 0x4b1553); Slab(c, 0f, tab, 0f, lean, 0x00ff85, 0x00ff85);
                    ink = 0x37003c; up = 0x00ff85; down = 0xff86a5; soft = 0xdcc8df;
                }
                else
                {
                    Slab(c, leave, w + 1f, 0f, 0f, 0x070c33, 0x070c33); Slab(c, 0f, tab, 0f, 0f, 0xffffff, 0xffffff); c.Box(leave, 0f, 1f, H, 0x46508c, 0x46508c);
                    ink = 0x070c33; up = 0x9fd8ff; down = 0xff9db8; soft = 0xc3ccf5;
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
                            else { c.Disc(x, mid, 8.5f, paint); c.Shape(new[] { x - 4.4f, mid + 2.6f * f, x, mid - 3.8f * f, x + 4.4f, mid + 2.6f * f }, 0x37003c); }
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
