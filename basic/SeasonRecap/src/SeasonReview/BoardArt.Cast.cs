using System;

namespace SeasonReview
{
    /// <summary>cast-v1 (jacob 12-24 18:56 KST '완전 똑같이만들어', 19:16 '선수 득점칸이나 정보나 비서말같은것도'): the three sets drawn after a real broadcast or game keep its places too.
    /// 잉글랜드 중계: his photo on a lime square at the left, the emblem on its edge. 유럽 대항전 중계: the photo melts into the plate at the right, the minute in a white box.
    /// 축구 게임 카드: a player card on its stage at the left; the tag on it is his goals this season.</summary>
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
                    float low = Clamp((v / height - .56f) / .44f); c.Put(x, y, Mix(ink, 0x07077c, low * low * .94f), Math.Max(cover, low * ramp));
                }
                Rainbow(c, Scorer.SideX, Scorer.W, 0f, 3f);
                if (!string.IsNullOrEmpty(minute) && Can(minute)) { float wide = Math.Max(66f, Measure(minute, 900, 24f, -.4f) + 26f); c.Box(w - 14f - wide, 14f, wide, 36f, 0xffffff, 0xffffff); Text(c, minute, 900, 24f, w - 14f - wide / 2f - Measure(minute, 900, 24f, -.4f) / 2f, Line(14f, 36f, 24f), 0x0a0a50, -.4f); }
                if (photo.Rgba == null) Low();
                return c.Done();
            }
            if (id == "isle")
            {
                var back = Canvas.Empty(FieldW, height, scale); back.Fill(k.Side); KitField(back, k); Lay(back, 0f, 0f);
                if (photo.Rgba != null) { float fit = Math.Max(FieldW * 1.04f / photo.W, height * .8f / photo.H); Face(photo, (FieldW - photo.W * fit) / 2f, height - photo.H * fit, fit, (u, v) => u < FieldW); } else Low();
                c.Clear = true; bool head = photo.Rgba != null; float cx = head ? FieldW - 36f : FieldW - 6f, cy = head ? 31f : height - 61f, wide = head ? 52f : 66f;   // over his head on the lime field: photo packs print the name along the foot
                if (logo.Rgba != null) Mark(c, logo, cx, cy, wide); else Emblem(c, cx, cy, wide * .88f, k.Low); return c.Done();
            }
            var stage = Canvas.Empty(FieldW + 8f, height, scale); stage.Fill(k.Low); KitField(stage, k); Lay(stage, 0f, 0f);
            PlayerCard(c, (FieldW + 8f - 160f) / 2f, (height - 227f) / 2f, 160f, photo, number, goals, name); return c.Done();

            void Low() { if (!string.IsNullOrEmpty(number) && Can(number)) Text(c, number, 900, 44f, (id == "nova" ? w : FieldW) - 24f - Measure(number, 900, 44f, -3f), Line(id == "nova" ? height - 50f : 14f, 46f, 44f), id == "isle" ? k.Low : 0xffffff, -3f); }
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
                const float left = 8f, wide = PhotoW - left; bool game = Skin.Wear == "fcut", isle = Skin.Wear == "isle"; var c = Canvas.Empty(PhotoW, H(art), scale); float top = Up;
                var g = Canvas.Empty(wide, Low, scale); g.Fill(isle ? 0xe4ff1a : PlateAt(0f)); if (isle) Zigs(g, 0f, 0f, wide, Low, 0xc9e80a, 1f); else if (!Urgent) { if (game) Cloth(g, Skin, Band); else Star(g, wide * .5f, Low * .55f, 44f, 12f, 1.5f, 0x4a63ff, 1f); }
                float size = game ? 56f : wide, cx = wide / 2f + (game ? 3f : 0f), cy = Low / 2f;
                if (photo.Rgba != null)
                {
                    float fit = game ? size / Math.Min(photo.W, photo.H) : Math.Max(wide / photo.W, Low / photo.H), px = cx - photo.W * fit / 2f, py = game ? cy - size / 2f : 0f;
                    for (int y = 0; y < g.H; y++) for (int x = 0; x < g.W; x++)
                    {
                        float u = (x + .5f) / scale, v = (y + .5f) / scale, cover = game ? Clamp((size / 2f - (float)Math.Sqrt((u - cx) * (u - cx) + (v - cy) * (v - cy))) * scale + .5f) : 1f; if (cover <= 0f) continue;
                        var (rgb, a) = Pixel(photo, (u - px) / fit - .5f, (v - py) / fit - .5f); g.Blend(x, y, rgb, a * cover);
                    }
                }
                else { float letters = 24f, w = art.Measure("비서", 900, letters); if (game) g.Disc(cx, cy, size / 2f, 0x3a2a80); art.Text(g, "비서", 900, letters, cx - w / 2f, cy + .356f * letters, isle ? 0x37003c : 0xffffff); }
                if (game) g.Hoop(cx, cy, size / 2f, 2f, Skin.Ours); else if (!isle) Rainbow(g, 0f, W, 0f, 2f);
                int dx = (int)Math.Round(left * scale), dy = (int)Math.Round(top * scale);
                for (int y = 0; y < g.H && y + dy < c.H; y++) Buffer.BlockCopy(g.Px, y * g.W * 4, c.Px, ((y + dy) * c.W + dx) * 4, Math.Min(g.W, c.W - dx) * 4);
                return c.Done();
            }
        }

        // A crowned ball: stands where the competition's own emblem is not at hand.
        private static readonly float[] Crown = { 22, 34, 14, 6, 34, 18, 50, 0, 66, 18, 86, 6, 78, 34 };
        private static void Emblem(Canvas c, float cx, float cy, float wide, int ink)
        {
            float s = wide / 112f, x0 = cx - 50f * s, y0 = cy - 56f * s; float X(float x) => x0 + x * s; float Y(float y) => y0 + y * s; var p = new float[Crown.Length];
            for (int i = 0; i < p.Length; i++) p[i] = i % 2 == 0 ? X(Crown[i]) : Y(Crown[i]);
            for (int i = 0; i < p.Length; i += 2) c.Stroke(p[i], p[i + 1], p[(i + 2) % p.Length], p[(i + 3) % p.Length], 15f * s, 0xffffff);
            c.Disc(X(50f), Y(74f), 45.5f * s, 0xffffff); Poly(c, p, ink, 1f, 0f, 0f, 999f, 999f); c.Disc(X(50f), Y(74f), 38f * s, ink);
            Poly(c, new[] { X(50f), Y(56f), X(67f), Y(68f), X(61f), Y(88f), X(39f), Y(88f), X(33f), Y(68f) }, 0xffffff, 1f, 0f, 0f, 999f, 999f);
            foreach (var (ax, ay, bx, by) in new[] { (50f, 56f, 50f, 42f), (67f, 68f, 81f, 62f), (61f, 88f, 70f, 101f), (39f, 88f, 30f, 101f), (33f, 68f, 19f, 62f) }) c.Stroke(X(ax), Y(ay), X(bx), Y(by), 4.5f * s, 0xffffff);
        }

        private static readonly float[] CardEdge = { 50, 0, 88, 8, 100, 12, 100, 121, 95, 126, 50, 142, 5, 126, 0, 121, 0, 12, 12, 8 };
        /// <summary>The colour of the tag on a player card: his goals this season, 5 silver, 8 gold, 11 platinum.</summary>
        internal static (int A, int B, int Ink) Level(int goals) => goals > 10 ? (0xf4feff, 0x9fe9f5, 0x04323c) : goals > 7 ? (0xffe52e, 0xffcf12, 0x17130a) : goals > 4 ? (0xeef1f4, 0xb6bfc8, 0x14181d) : (0xe2a06f, 0xb87448, 0x2a1405);

        private void PlayerCard(Canvas c, float x0, float y0, float wide, Picture photo, string number, string goals, string name)
        {
            float s = wide / 100f; float X(float x) => x0 + x * s; float Y(float y) => y0 + y * s;
            float[] Edge(float k) { var p = new float[CardEdge.Length]; for (int i = 0; i < p.Length; i += 2) { p[i] = X(50f + (CardEdge[i] - 50f) * k); p[i + 1] = Y(71f + (CardEdge[i + 1] - 71f) * k); } return p; }
            Poly(c, Edge(1f), 0x0a0f2e, 1f, 0f, 0f, 999f, 999f); Poly(c, Edge(.984f), 0xb9c4e6, 1f, 0f, 0f, 999f, 999f); Poly(c, Edge(.955f), 0x0b1030, 1f, 0f, 0f, 999f, 999f);
            // what is on the card is drawn on its own and cut to the shape
            var on = Canvas.Empty(wide, 142f * s, c.S); int[] deep = { 0x2a4bd0, 0x10195c, 0x070b2a };
            for (int j = 0; j < on.H; j++) for (int i = 0; i < on.W; i++) { float u = (i + .5f) / on.S / s - 68f, v = ((j + .5f) / on.S / s - 57f) / 1.42f, d = Clamp((float)Math.Sqrt(u * u + v * v) / 50f); on.Put(i, j, d < .55f ? Mix(deep[0], deep[1], d / .55f) : Mix(deep[1], deep[2], (d - .55f) / .45f), 1f); }
            foreach (var (rx, ry, thick) in new[] { (34f, 20f, 5f), (42f, 25f, 3.2f), (50f, 31f, 1.6f), (27f, 15f, 1.6f) }) for (int i = 0; i < 48; i++)
            { (float x, float y) At(int n) { double a = n * Math.PI / 24, t = -52 * Math.PI / 180, ex = Math.Cos(a) * rx, ey = Math.Sin(a) * ry; return ((float)(60 + ex * Math.Cos(t) - ey * Math.Sin(t)) * s, (float)(50 + ex * Math.Sin(t) + ey * Math.Cos(t)) * s); } var (ax, ay) = At(i); var (bx, by) = At(i + 1); Thin(on, ax, ay, bx, by, thick * s, 0xcfdcff, .12f + .5f * Math.Abs((float)Math.Sin(i * Math.PI / 48))); }
            if (photo.Rgba != null)
            {
                float fit = Math.Max(78f * s / photo.W, 76f * s / photo.H), px = 61f * s - photo.W * fit / 2f, py = 92f * s - photo.H * fit;
                for (int j = Math.Max(0, (int)(py * on.S)); j < Math.Min(on.H, 92f * s * on.S); j++) for (int i = Math.Max(0, (int)(px * on.S)); i < on.W; i++) { float u = (i + .5f) / on.S - px, v = (j + .5f) / on.S - py; if (u < 0f || v < 0f || u >= photo.W * fit) continue; var (rgb, a) = Pixel(photo, u / fit - .5f, v / fit - .5f); on.Blend(i, j, rgb, a * Clamp(u / (8f * s)) * Clamp((v + .5f) / (4f * s))); }
            }
            on.Box(0f, 92f * s, wide, 50f * s, 0x060922, 0x060922); on.Box(0f, 91.6f * s, wide, .8f * s, 0x7f93e6, 0x7f93e6);
            Poly(c, Edge(.936f), 0xff00ff, 1f, 0f, 0f, 999f, 999f, on, x0, y0);
            if (!string.IsNullOrEmpty(number) && Can(number))
            {
                float cx = X(20f), cy = Y(31f), r = 12f * s; var hex = new float[12]; for (int turn = 0; turn < 2; turn++) { for (int i = 0; i < 6; i++) { double a = (i * 60 - 90) * Math.PI / 180, q = r * (turn == 0 ? 1f : .87f); hex[i * 2] = cx + (float)(Math.Cos(a) * q); hex[i * 2 + 1] = cy + (float)(Math.Sin(a) * q); } Poly(c, hex, turn == 0 ? 0xffffff : 0x0b1030, 1f, 0f, 0f, 999f, 999f); }
                Text(c, number, 900, 11f * s, cx - Measure(number, 900, 11f * s) / 2f, cy + .356f * 11f * s, 0xffffff);
            }
            if (int.TryParse(goals, out int many) && many > 0 && Can(goals))
            { var (a, b, ink) = Level(many); c.Box(X(-1f), Y(79f), 29f * s, 17f * s, a, b); Text(c, goals, 900, 14f * s, X(13.5f) - Measure(goals, 900, 14f * s) / 2f, Y(87.5f) + .356f * 14f * s, ink); }
            if (!string.IsNullOrEmpty(name) && Can(name)) { float size = 11.5f * s; while (size > 8.5f * s && Measure(name, 800, size, -.4f) > 84f * s) size -= .5f; string said = Cut(name, 800, size, 84f * s, -.4f); Text(c, said, 800, size, X(50f) - Measure(said, 800, size, -.4f) / 2f, Y(106f) + .356f * size, 0xffffff, -.4f); }
            float bx0 = X(50f), by0 = Y(122f); c.Disc(bx0, by0, 6.4f * s, 0xffffff); c.Disc(bx0, by0, 5.6f * s, 0x0b1030); c.Pentagon(bx0, by0, 3.4f * s, 0xffffff);
        }

        internal sealed partial class Line1
        {
            /// <summary>A substitution of 잉글랜드 중계, 유럽 대항전 중계 and 축구 게임 카드: who comes on the set's own plate, who goes on a second field. Same places and width as the shared line.</summary>
            internal Picture PaintSub(BoardArt art, float scale, Tone t)
            {
                if (Kind != "sub" || t.Wear is not ("isle" or "nova" or "fcut")) return default;
                float w = W(art), tab = TabW(art), mid = H / 2f, at = Start(art), leave = w; foreach (var b in Bits) { at += b.Gap; if (b.What == What.Down) leave = at - 11f; at += Wide(art, b); }
                float full = Tall; var c = Canvas.Empty(w, full, scale); float round = Math.Min(t.Round, H / 2f) * scale; string id = t.Wear;
                for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++) { float cover = Corner(x, y, c.W, c.H, round); if (cover > 0f) c.Put(x, y, t.Plate((x + .5f) / c.W), cover); }
                int up, down, soft, ink; float lean = id == "nova" ? 0f : 9f;
                if (id == "isle")
                {
                    Slab(c, leave, w + 20f, lean, 0f, 0xeee6f0, 0xeee6f0); Slab(c, 0f, tab, 0f, lean, 0x37003c, 0x37003c); Zigs(c, 0f, 0f, tab - lean, H, 0x5a2360, 1.2f); Slab(c, tab - 1f, tab + 3f, lean, lean, 0xe4ff1a, 0xe4ff1a);
                    ink = 0xffffff; up = 0x00a651; down = 0xe0264f; soft = 0x5c3a62;
                }
                else if (id == "nova")
                {
                    Slab(c, leave, w + 1f, 0f, 0f, 0x05024a, 0x05024a); Star(c, leave - 34f, 40f, 86f, 14f, 1.2f, 0x2f55ff, .5f); Slab(c, 0f, tab, 0f, 0f, 0xffffff, 0xffffff); c.Box(leave, 0f, 1.5f, H, 0x4a63ff, 0x4a63ff);
                    ink = 0x0a0a50; up = 0x4fe0e8; down = 0xff8fb0; soft = 0xdfe4ff;
                }
                else
                {
                    Slab(c, leave, w + 20f, lean, 0f, 0x232838, 0x232838); Slab(c, 0f, tab, 0f, lean, 0x1fe06c, 0x35ef85); Slab(c, tab + 2f, tab + 5f, lean, lean, 0x1fe06c, 0x1fe06c);
                    ink = 0x07150c; up = 0x1fe06c; down = 0xff6a6a; soft = 0xd6dbe6;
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
                            else if (id == "isle") { c.Disc(x, mid, 8.5f, paint); c.Shape(new[] { x - 4.4f, mid + 2.6f * f, x, mid - 3.8f * f, x + 4.4f, mid + 2.6f * f }, 0xffffff); }
                            else c.Shape(new[] { x - 7f, mid + 5f * f, x, mid - 6.5f * f, x + 7f, mid + 5f * f, x, mid + 1.5f * f }, paint);
                            break;
                    }
                    at += wide;
                }
                LowRow(art, c, w, t.Ink, LineDress.Of(t).Soft, LineDress.Of(t).Hot, LineDress.Of(t).Bad, Mix(t.Plate(.5f), LineDress.Of(t).Soft, .3f));
                if (id == "nova") Edge(c, 0f, t, full, w);
                if (id == "fcut") { Edge(c, 0f, t, full, w); for (int x = 0; x < c.W; x++) for (int y = 0; y < Math.Max(1, (int)(1.8f * scale)); y++) { float u = (x + .5f) / c.W, a = Clamp(1f - Math.Abs(u - .4f) / .22f), z = Clamp(1f - Math.Abs(u - .7f) / .2f); c.Blend(x, y, 0xc9ffe0, a); c.Blend(x, c.H - 1 - y, 0x9db4ff, z); } }
                return c.Done();
            }
        }
    }
}
