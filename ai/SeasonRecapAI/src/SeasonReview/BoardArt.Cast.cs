using System;

namespace SeasonReview
{
    /// <summary>cast-v1 (jacob 12-24 18:56 KST '완전 똑같이만들어', 19:16 '선수 득점칸이나 정보나 비서말같은것도'): the two sets drawn after a real broadcast keep its places too.
    /// 잉글랜드 중계: his photo on the club's colour at the left, green lightning along its edge. 유럽 대항전 중계: the photo melts into the plate at the right, the minute above it.</summary>
    internal sealed partial class BoardArt
    {
        // The cut is a function of the row. Only boundary pixels need antialiasing. Sampling the
        // photograph, its ground and its trim together avoids another full-sized picture and mask.
        private Picture SideOwn(float scale, Kit k, float height, string number, Picture photo, string minute, string goals, string name, Picture logo)
        {
            var c = Canvas.Empty(Scorer.SideW, height, scale);
            string id = k.Wear.Wear; bool has = photo.Rgba != null && photo.W > 0 && photo.H > 0;
            bool cutout = has && photo.Rgba[3] < 96 && photo.Rgba[(photo.W - 1) * 4 + 3] < 96;
            float fit = has ? Math.Max(204f / photo.W, height * (cutout ? .89f : 1f) / photo.H) : 1f;
            float ox = 96f - photo.W * fit * .5f, oy = (height - photo.H * fit) * (cutout ? 1f : .08f);
            float trim = id switch { "isle" => 17f, "seri" or "dsc" => 14f, "coppa" => 21f, "nova" or "facup" or "bund" => 0f, _ => 6f };
            int edge = id switch { "isle" => 0xff2a86, "liga" => k.Side, "seri" => 0x24c8ff, "roar" => 0xff6a00, "road" => 0x1edc3c, "copa" => 0x1a1033, "dsc" => 0xffce00, "lcup" => 0xffffff, _ => k.Accent };
            for (int y = 0; y < c.H; y++)
            {
                float v = (y + .5f) / scale, t = v / height, u = Math.Abs(2f * t - 1f);
                float inset = id switch
                {
                    "roar" => Math.Max(0f, 24f - Math.Min(v, height - v)),
                    "road" => Curve(36f),
                    "shield" => Math.Max(0f, 40f - Math.Min(v, height - v)),
                    "lcup" => t <= .78f ? 0f : 100f * (1f - MathF.Sqrt((1f - t) / .22f)),
                    "copa" => 95f * (1f - MathF.Sqrt(Math.Max(0f, 1f - u * u))),
                    "sce" => v < 90f ? Curve(90f) : 0f,
                    _ => 0f
                };
                float Curve(float r) { float d = Math.Max(0f, r - Math.Min(v, height - v)); return r - MathF.Sqrt(Math.Max(0f, r * r - d * d)); }
                float end = id switch
                {
                    "isle" => 215f - 38f * t + (t > .41f ? 15f : 0f),
                    "seri" or "dsc" => 222f - 50f * t,
                    "pokal" => 212f - 23f * t,
                    "coppa" => 207f + 6f * MathF.Sin(t * MathF.PI * 2f),
                    "sci" => 204f + 7f * MathF.Sin(t * MathF.PI * 2f),
                    "nova" => 194f,
                    _ => 202f - inset
                };
                float low = Clamp((v / height - .70f) * 3.8f);
                int ground = Mix(k.Side, Mix(k.Side, 0, .26f), t);
                float sy = (v - oy) / fit - .5f;
                for (int x = Math.Max(0, (int)(inset * scale)); x < c.W && x < end * scale; x++)
                {
                    float px = (x + .5f) / scale, d = end - px; int ink = ground;
                    if (has && d > trim - 1f && v >= oy)
                    {
                        var (rgb, a) = Pixel(photo, (px - ox) / fit - .5f, sy);
                        ink = Mix(ink, rgb, a);
                    }
                    if (low > 0f) ink = Mix(ink, 0x080d20, .68f * low);
                    if (d < trim + 1f)
                    {
                        int band = id switch
                        {
                            "isle" when d > 8f => 0xb52bc9,
                            "seri" when d < 5f => 0x022b61,
                            "coppa" => d > 14f ? 0x0a9b4a : d > 7f ? 0xffc61a : 0xe3342f,
                            "dsc" => d > 9f ? 0x15171b : d > 4f ? 0xdd0000 : 0xffce00,
                            _ => edge
                        };
                        if (trim > 0f) ink = Mix(ink, band, Clamp((trim - d) * scale + .5f));
                    }
                    c.Put(x, y, ink, Clamp(Math.Min(end * scale - x, x + 1f - inset * scale)));
                }
            }
            if (logo.Rgba != null) Mark(c, logo, id is "copa" or "sce" or "shield" ? 84f : 34f, 34f, 42f);
            if (!string.IsNullOrEmpty(number) && Can(number))
            {
                float y = height - (id is "copa" or "lcup" ? 43f : 34f);
                CastText(this, c, number, 900, has ? 32f : 47f, 37f, y, 108f, 0xffffff, .5f);
            }
            return c.Done();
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
