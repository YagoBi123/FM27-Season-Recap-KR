using System;

namespace SeasonReview
{
    /// <summary>goal-bar-v1: the 16 competitions. Each has its own way to open, its own pattern, its own road for the logo and its own way to bring the
    /// letters in. Units are those of the bar (about 850 x 216). Our own drawing throughout; the names in Part() are pieces of the user's logo (GoalBarLogo).</summary>
    internal sealed partial class GoalBar
    {
        private const int White = 0xffffff;

        // Slanted colour edge between the logo's place and the words.
        private Action Edge(int first, int second = -1) => () =>
        {
            float q = OC(P(t, 1.62f, .4f)); if (q <= 0f) return;
            Sl(W * .283f, 11f, H * q, 24f * q, first, q); if (second >= 0) Sl(W * .283f + 17f, 5f, H * q, 24f * q, second, q);
        };
        // Three beams that cross the word's field once, while the score stands.
        private Action<float> Beams(int a, int b, int d, float k = 24f) => z => { float x = L(W * .28f, W + 90f, z); Beam(x - 62f, 46f, k, a, .75f); Beam(x + 2f, 14f, k, b, .75f); Beam(x + 28f, 34f, k, d, .6f); };
        private void Name(string part, float y, float tall, int col = -1, float x = .148f) { float p = OC(P(t, 1.86f, .34f)); Pic(part, W * x, H * y + (1f - p) * 12f, H * tall, p, 0f, col); }
        private void Tri(float ax, float ay, float bx, float by, float cx, float cy, int col, float a) { if (a > 0f) g.Poly(col, a, stackalloc float[] { ax, ay, bx, by, cx, cy }); }
        private void Quad(float ax, float ay, float bx, float by, float cx, float cy, float dx, float dy, int col, float a) { if (a > 0f) g.Poly(col, a, stackalloc float[] { ax, ay, bx, by, cx, cy, dx, dy }); }

        private Scene SceneOf(string id) => id switch
        {
            "roar" => Roar(), "road" => Road(), "isle" => Isle(), "facup" => Facup(), "lcup" => Lcup(), "shield" => Shield(), "liga" => Liga(), "copa" => Copa(),
            "sce" => Sce(), "seri" => Seri(), "coppa" => Coppa(), "sci" => Sci(), "bund" => Bund(), "pokal" => Pokal(), "dsc" => Dsc(), _ => Nova()
        };

        /// <summary>챔피언스리그: the star ball fills the bar and turns, then draws back into the whole logo; the letters draw together, the middle first.</summary>
        private Scene Nova()
        {
            const int Light = 0x59d3ff, Deep = 0x0b0a5e;
            void Bands()
            {
                float b = P(c, .03f, .42f), z = 1f - P(t, 4.12f, .36f), o = t < Rest + .02f ? OC(P(c, 0f, .3f)) : 1f - IC(P(t, 4.2f, .3f)); if (o <= 0f) return;
                g.Save(); g.ClipBox(W / 2f * (1f - o), 0, W * o, H);
                for (int q = -1; q <= 1; q += 2)
                {
                    if (b < 1f) { Sl(W / 2f - 60f + q * L(-40f, W * .62f, OC(b)), 120f, H, q * 34f, Light); Sl(W / 2f - 30f + q * L(-120f, W * .62f, IO(b)), 60f, H, q * 34f, White); }
                    if (t > 4.12f) { Sl(W / 2f - 60f + q * L(0f, W * .55f, z), 120f, H, q * 34f, Light); Sl(W / 2f - 30f + q * L(0f, W * .38f, z), 60f, H, q * 34f, White); }
                }
                g.Restore();
            }
            return new Scene
            {
                W = 860, H = 216, Back = Deep, Open = 'M', Cover = () => t < Rest + .02f ? OC(P(c, 0f, .3f)) : 1f - IC(P(t, 4.2f, .3f)), Front = Bands, Font = new Type("o6", 104f), Figures = new Type("o6", 52f), X = new[] { .435f, .565f, .70f, .815f }, WordY = .39f, ScoreY = .765f, ScoreH = 48f, Late = 1.62f, Step = .1f, Outward = true,
                Needs = new[] { "ucl" },
                Under = () =>
                {
                    float la = OC(P(t, .42f, .6f)), side = IO(P(t, 1.5f, .5f)) * 62f, d = Math.Min(t - .4f, 1.25f) * 44f + Math.Max(0f, t - 1.65f) * 8f;   // bent light lines
                    for (int i = 0; i < 7; i++)
                    {
                        float s = i - 3, p = OC(P(t, .4f + i * .05f, 1.1f)), a = la * (i % 2 == 1 ? .5f : .28f), w = i % 2 == 1 ? 1.2f : 4f; int col = i % 2 == 1 ? Light : 0x6d74ff;
                        for (int q = -1; q <= 1; q += 2)
                        {
                            float x = W / 2f + q * (150f + s * 22f + p * 150f + d + side), y = H * .5f + s * 5f; w = MathF.Abs(w);
                            g.Poly(col, a, stackalloc float[] { x - q * 70f - w, -10f, x - q * 70f + w, -10f, x + q * 26f + w, y, x - q * 70f + w, H + 10f, x - q * 70f - w, H + 10f, x + q * 26f - w, y });
                        }
                    }
                },
                Hero = () =>
                {
                    var logo = Part("ucl"); float m = IO(P(t, 1.5f, .5f));
                    void Ball(float x, float y, float h, float a, float r, int col = -1) => g.Draw(logo, x, y, h, a, r, col, .24f, 0f, .74f, .482f);
                    for (int i = 2; i > 0; i--) for (int q = -1; q <= 1; q += 2) { float p = OC(P(t, .42f + i * .06f, .75f)); Ball(W / 2f + q * (p * i * 190f + (t - .4f) * 48f), H * .52f, H * 1.12f, (i == 2 ? .1f : .2f) * p * (1f - m), q * ((1f - p) * 1.1f + t * .4f), 0x7f8cff); }
                    float e = BK(P(t, .28f, .5f), 1.1f), x = L(W / 2f, W * .155f, m);
                    Ball(x, L(H * .52f, H * .08f + H * .84f * .241f, m), L(H * (.55f + .85f * e) + P(t, .6f, 1f) * 46f, H * .84f * .482f, m), OC(P(t, .26f, .16f)), -Math.Max(0f, 1.86f - t) * .62f - (1f - OC(P(t, .28f, .7f))) * .8f);
                    float ty = OC(P(t, 1.82f, .35f)); g.Draw(logo, x, H * .08f + H * .84f * .741f + (1f - ty) * 14f, H * .84f * .518f, ty, 0f, -1, 0f, .482f, 1f, 1f);
                },
                Side = () => { float e = OC(P(t, 1.75f, .4f)); g.Rect(W * .305f, H * (.5f - .32f * e), 3f, H * .64f * e, Light); },
                Beat = z => Sl(L(W * .3f, W * 1.05f, z), 70f, H, 26f, 0x5a68ff, .4f),
                Move = l => { float p = OC(Cl(l.U / .6f)), s = l.I - (l.N - 1) / 2f; l.Put(s * (1f - p) * 70f * l.Zoom + s * (t - 2f) * 1.2f * l.Zoom, 0f, 0f, .9f + .1f * p, 1f, p); }
            };
        }

        /// <summary>프리미어리그: mint, cyan and pink sweep, the lion lands heavily between two colour slabs, the letters punch out of colour blocks.</summary>
        private Scene Isle()
        {
            const int Violet = 0x37003c, Mint = 0x00ff85, Pink = 0xff2882, Cyan = 0x04f5ff; var blocks = new[] { Mint, Cyan, Pink, Mint };
            static int Blend(int a, int b, float p) { int M(int s) => (int)L(a >> s & 255, b >> s & 255, p); return M(16) << 16 | M(8) << 8 | M(0); }
            void Shift(float to)   // the three colours up to the line `to`
            {
                g.Save(); g.ClipPoly(stackalloc float[] { -100, 0, to + 34, 0, to - 34, H, -100, H });
                for (int i = 0; i < 40; i++) { float q = (i + .5f) / 40f; g.Rect(i * W / 40f - .5f, 0, W / 40f + 1f, H, q < .55f ? Blend(Mint, Cyan, q / .55f) : Blend(Cyan, Pink, (q - .55f) / .45f)); }
                g.Restore();
            }
            return new Scene
            {
                W = 880, H = 206, Back = Violet, Open = 'L', Cover = () => t < Rest + .02f ? IO(P(c, .22f, .3f)) : 1f - IC(P(t, 4.1f, .26f)), Behind = () => { if (t < Rest + .02f) { if (c < .52f) Shift(L(-60f, W + 60f, OC(P(c, 0f, .3f)))); } else if (t >= 4.1f) Shift(L(W + 60f, -80f, IC(P(t, 4.2f, .3f)))); },
                Font = new Type("of", 112f), Figures = new Type("of", 52f), ScoreY = .795f, ScoreH = 46f, Needs = new[] { "lion" },
                Under = () =>
                {
                    float pa = OC(P(t, .5f, .5f)), go = Math.Min(t, 1.6f) * 46f + Math.Max(0f, t - 1.6f) * 15f;
                    if (Part("lion") != null) for (int a = 0; a < 2; a++) for (int i = -1; i < 10; i++) Pic("lion", i * 104f + a * 52f + (a == 1 ? -1 : 1) * go, H * (.24f + a * .54f), 88f, pa * .55f, 0f, 0x6a1b72);
                    else for (int i = -2; i < 10; i++) Sl(i * 104f + go, 40f, H, 30f, 0x4d0a54, pa * .8f);
                    float s = OC(P(t, .62f, .9f)), far = P(t, .62f, 1.4f) * 125f, on = P(t, .6f, .12f) * (1f - m), thin = P(t, .66f, .12f) * (1f - m);
                    Sl(W / 2f - 20f - s * 205f - far, 34f, H, 24f, Mint, on); Sl(W / 2f - 20f + s * 205f + far, 34f, H, 24f, Pink, on); Sl(W / 2f - 6f - s * 250f - far, 10f, H, 24f, Cyan, thin); Sl(W / 2f + 4f + s * 250f + far, 10f, H, 24f, Cyan, thin);
                },
                Hero = () =>
                {
                    for (int q = -1; q <= 1; q += 2) { float p = OC(P(t, .62f, .7f)); Pic("lion", W / 2f + q * (p * 150f + P(t, .7f, 1.2f) * 60f), H * .55f, H * 1.2f, .75f * p * (1f - m), 0f, 0x8f3d99); }
                    float e = IC(P(t, .3f, .26f)), land = P(t, .56f, .34f), bump = Sin(land * PI) * (1f - land) * .13f, kick = t > .56f && t < .8f ? Sin((t - .56f) * 52f) * 7f * (1f - (t - .56f) / .24f) : 0f;
                    Pic("lion", L(W / 2f, W * .145f, m) + kick, L(H * .6f, H * .5f, m), L(L(H * 2.7f, H * 1.38f, e) * (1f - bump) + P(t, .6f, 1f) * 44f, H * .9f, m), P(t, .3f, .1f), (1f - m) * (L(-.1f, 0f, OC(P(t, .3f, .5f))) + Sin(Math.Max(0f, t - .62f) * 5.2f) * .05f));
                },
                Side = () =>
                {
                    float q = OC(P(t, 1.6f, .4f)); Sl(W * .283f, 12f, H * q, 24f * q, Mint, q); Sl(W * .283f + 18f, 5f, H * q, 24f * q, Pink, q);
                    for (int i = 0; i < 3; i++) { float p = OC(P(t, 2.1f + i * .09f, .4f)); g.Rect(W - 16f * p, H * (.12f + i * .27f) + Sin(t * 1.7f + i) * 3f, 16f, H * .22f, blocks[i]); }
                },
                Beat = z => { float x = L(W * .3f, W + 80f, z); Beam(x - 70f, 46f, 24f, Pink, .7f); Beam(x - 8f, 16f, 24f, Cyan, .6f); Beam(x + 22f, 46f, 24f, Mint, .6f); },
                Move = l =>
                {
                    float p = OC(P(l.U, 0f, .18f)), z = IO(P(l.U, .16f, .24f)), bw = 112f * l.Zoom; g.ClipBox(l.X - bw / 2f - 8f, H * .08f, bw + 16f, H * .56f);
                    if (l.U > .1f) l.Put(0f, (1f - BK(P(l.U, .1f, .36f), 1.7f)) * H * .6f);
                    if (z < 1f) { float y = H * .1f, h = H * .52f; g.Rect(l.X - bw / 2f, L(y + h * (1f - p), y, z), bw, h * (z > 0f ? 1f - z : p), blocks[l.I % 4]); }
                }
            };
        }

        /// <summary>FA컵: the bar is the cup's own ribbon; the logo swings in on it, the letters swing down like bunting.</summary>
        private Scene Facup()
        {
            const int Red = 0xd5101f, Dark = 0xa50c18, Pale = 0xff6b74;
            return new Scene
            {
                W = 800, H = 236, Back = White, Open = 'L', Shut = 'R', Cover = () => t < Rest + .02f ? OC(P(c, 0f, .3f)) : 1f - IC(P(t, 4.14f, .34f)), Font = new Type("mo", 92f), Figures = new Type("mo", 50f), X = new[] { .455f, .587f, .715f, .823f }, ScoreY = .76f, ScoreH = 50f, Late = 1.8f, Step = .12f, Needs = new[] { "fa" },
                Under = () => { },
                Hero = () => Bunting(true), Side = () =>
                {
                    float q = OC(P(t, 1.5f, .42f)); if (q <= 0f) return;
                    Field(q);
                },
                Beat = _ => { },
                Move = l =>
                {
                    float p = OC(P(l.U, 0f, .26f)), v = t - 3.05f - l.I * .07f, r = Cos(l.U * 9f) * .62f * MathF.Exp(-l.U * 4.2f) + (v > 0f ? Sin(v * 9f) * .07f * MathF.Exp(-v * 3.5f) : 0f);
                    g.Move(l.X, -6f); g.Turn(r); g.Move(-l.X, 6f); l.Put(0f, -(1f - p) * H * .5f, 0f, 1f, 1f, p);
                },
                Front = () =>
                {
                    if (c < .6f && t < Rest) { float b = P(c, 0f, .44f); Sl(L(-160f, W + 100f, OC(b)), 92f, H, 30f, Red); Sl(L(-330f, W + 100f, IO(b)), 44f, H, 30f, Dark); }
                    if (t > 4.1f) Sl(L(-140f, W + 60f, IC(P(t, 4.12f, .38f))), 92f, H, 30f, Red);
                }
            };
            void Field(float q)   // the red field of the words comes in from the right
            {
                float x = L(W + 60f, W * .345f, q); Quad(x + 18f, 0, W + 90f, 0, W + 90f, H, x - 42f, H, White, 1f); g.Alpha = 1f; Quad(x + 30f, 0, W + 90f, 0, W + 90f, H, x - 30f, H, Red, 1f);
                float j = (t - 1.5f) * 8f; for (int i = 0; i < 3; i++) Sl(L(W * 1.1f, W * (.905f + i * .036f), OC(P(t, 1.7f + i * .12f, .8f))) - j, 14f, H, 30f, i == 1 ? 0xff5560 : Dark, .8f);
                float z = P(t, 2.95f, .75f); if (z > 0f && z < 1f && _s.Beat != null) { float b = L(W * .25f, W + 90f, IO(z)); Beam(b - 60f, 64f, 30f, Dark, 1f); Beam(b + 16f, 18f, 30f, Pale, .9f); }
                g.Alpha = f;
            }
            void Bunting(bool _)
            {
                float d = BK(P(t, .2f, .5f), 1.3f), sw = t > .3f ? Sin((t - .3f) * 6.4f) * .1f * MathF.Exp(-(t - .3f) * .75f) : 0f, h = L(H * 1.27f + P(t, .6f, 1f) * 30f, H * 1.13f, m), lx = L(W / 2f, W * .17f, m), ly = L(L(-H * 1.1f, H * .475f, d), H * .47f, m), k = h / 1000f;
                g.Save(); g.Move(lx, -H * .6f); g.Turn(sw * (1f - m)); g.Move(-lx, H * .6f);
                void Ribbon(float y0, float y1, float p, float a) { g.Save(); g.Move(lx, ly); g.Turn(-.211f); g.Rect(-W * 1.4f, y0 * k, W * 2.8f * OC(p), (y1 - y0) * k, Red, a); g.Restore(); }
                Ribbon(-128f, 119f, 1f, 1f); float th = OC(P(t, .5f, .5f)) * (1f - m); if (th > 0f) { Ribbon(-205f, -168f, P(t, .4f, .6f), .22f * th); Ribbon(160f, 197f, P(t, .46f, .6f), .22f * th); }
                float on = P(t, .55f, .5f) * (1f - m);
                if (on > 0f) for (int i = 0; i < 22; i++)
                {
                    float x = Mod(i * .618f % 1f * W + i * 17f + t * 60f, W), y = (Mod(i * .37f + t * .55f, 1.2f) - .1f) * H, w = 26f + i % 3 * 10f, wave = MathF.Abs(Cos(t * 3f + i)) * 8f + 2f; if (MathF.Abs(x - lx) < h * .36f) continue;
                    g.Save(); g.Move(x, y); g.Turn(-.5f + Sin(t * 2.2f + i) * .5f); g.Rect(-w / 2f, -wave / 2f, w, wave, i % 2 == 1 ? Dark : Pale, on); g.Restore();
                }
                Pic("fab", lx, ly, h); Pic("fa", lx, ly, h, 1f, 0f, Red); g.Restore();
            }
        }

        // Logo and its emblem cut out alone: the emblem fills the bar first, the whole logo waits at home.
        private void Whole2(string part, float home) { if (m > .55f) Pic(part, W * .15f, H * .5f, H * home, Cl((m - .55f) * 4f)); }

        /// <summary>유로파리그: eight-sided rings open like a tunnel; the letters burst out of small rings.</summary>
        private Scene Roar()
        {
            const int Orange = 0xff6a00;
            return new Scene
            {
                W = 860, H = 216, Back = 0x121113, Sweep = new[] { Orange, 0xffb27a }, Open = 'O', Font = new Type("of", 106f), Figures = new Type("of", 51f), Needs = new[] { "uel_s", "uel_f" }, Side = Edge(Orange),
                Under = () => { float x = L(L(W / 2f, W * .15f, m), W * .78f, m * .9f); for (int i = 0; i < 7; i++) { float r = Mod(i / 7f + t * .24f, 1f) * W * .62f + 20f; g.Ring(x, H * .5f, r, L(5f, 22f, r / W), i % 2 == 1 ? Orange : 0x5a2a0c, (1f - m * .72f) * Cl((t - .32f) * 4f) * Cl(r / 90f), TAU / 16f + t * .12f, TAU, 8); } },
                Hero = () =>
                {
                    for (int q = -1; q <= 1; q += 2) Pic("uel_s", W / 2f + q * (OC(P(t, .4f, .6f)) * 210f + u * 46f), H * .52f, H * 1.15f, .8f * P(t, .4f, .2f) * (1f - m), 0f, 0x7a3a10);
                    Whole2("uel_f", .86f); Pic("uel_s", L(W / 2f, W * .15f, m), L(H * .52f, H * .285f, m), L(H * 1.36f * BK(P(t, .3f, .46f), 1.4f) + u * 46f, H * .43f, m), 1f - Cl((m - .72f) * 4f), (1f - OC(P(t, .3f, .7f))) * -.785f);
                },
                Beat = z => { for (int i = 0; i < 3; i++) g.Ring(W * .63f, H * .45f, z * W * .5f - i * 46f, 16f - i * 3f, Orange, Math.Min(1f, (1f - z) * 1.1f), TAU / 16f, TAU, 8); },
                Move = l => { float s = BK(Cl(l.U / .36f), 2.2f), k = Cl(l.U / .42f); g.Ring(l.X, l.Y, (30f + OC(k) * 46f) * l.Zoom, 14f * (1f - k), Orange, 1f - k, TAU / 16f, TAU, 8); l.Put(0, 0, 0, s, s, Cl(l.U / .1f)); }
            };
        }

        /// <summary>컨퍼런스리그: arcs turn like a dial, the letters ride in on the same circle.</summary>
        private Scene Road()
        {
            const int Green = 0x1edc3c;
            return new Scene
            {
                W = 860, H = 216, Back = 0x0b1410, Sweep = new[] { Green, 0xb9ffc4 }, Open = 'C', Font = new Type("of", 104f), Figures = new Type("of", 51f), Needs = new[] { "uecl_s", "uecl_f" }, Side = Edge(Green),
                Under = () =>
                {
                    float x = L(W / 2f, W * .63f, m), y = L(H * .52f, H * 1.55f, m);
                    for (int i = 0; i < 6; i++)
                    {
                        float r = L(120f + i * 52f, 230f + i * 46f, m), s = tt * (i % 2 == 1 ? -1 : 1) * (1.1f - i * .08f) + i, a = Cl((t - .34f - i * .04f) * 5f) * (i % 2 == 1 ? .85f : 1f) * (1f - m * .45f);
                        for (int k = 0; k < 2; k++) g.Ring(x, y, r, i % 2 == 1 ? 6f : 18f, i % 2 == 1 ? Green : 0x135c25, a, s + k * PI, s + k * PI + 1.25f);
                    }
                },
                Hero = () => { Whole2("uecl_f", .8f); Pic("uecl_s", L(W / 2f, W * .15f, m), L(H * .52f, H * .305f, m), L(H * (.5f + .86f * OC(P(t, .3f, .5f))) + u * 46f, H * .4f, m), Cl((t - .3f) * 8f) * (1f - Cl((m - .72f) * 4f)), (1f - OQ(P(t, .3f, 1.1f))) * -2.6f); },
                Beat = z => { float s = -PI * 1.05f + z * PI * 1.1f; for (int i = 0; i < 3; i++) g.Ring(W * .63f, H * 1.55f, 250f + i * 40f, 26f - i * 7f, Green, .7f * Sin(z * PI), s - i * .1f, s + .5f - i * .1f); },
                Move = l => { float q = (1f - OQ(Cl(l.U / .5f))) * .9f, cx = W * .63f, dx = l.X - cx, r = MathF.Sqrt(330f * 330f + dx * dx), b = MathF.Atan2(dx, 330f); l.Put(cx + Sin(b + q) * r - l.X, 330f - Cos(b + q) * r, q, 1f, 1f, Cl(l.U / .12f)); }
            };
        }

        /// <summary>라리가: slanted shutters; the mark closes along its own diagonal, the letters slide along it.</summary>
        private Scene Liga()
        {
            const int Coral = 0xff4b44, Ink = 0x1b1b1f, Deep = 0xc81f22;
            return new Scene
            {
                W = 850, H = 216, Back = Coral, Sweep = new[] { Ink, 0xffd2c9 }, Open = 'D', Font = new Type("fg", 112f), Figures = new Type("fg", 52f), Needs = new[] { "liga_s", "liga_f" }, Side = Edge(Ink, White), Beat = Beams(Ink, White, Deep, 78f),
                Under = () => { for (int i = -2; i < 12; i++) Sl(i * 92f + Mod(u * 60f + tt * 22f, 92f), 46f * OC(P(t, .32f + MathF.Abs(i - 5) * .025f, .5f)) * (1f - m * .55f), H, H * .36f, i % 2 != 0 ? 0xe8332f : 0xff6a60); },
                Hero = () =>
                {
                    float h = L(H * 1.42f + u * 44f, H * .92f * .475f, m), x = L(W / 2f + u * 16f * (1f - m), W * .146f, m), y = L(H * .5f, H * .325f, m), d = (1f - OQ(P(t, .3f, .5f))) * H * 1.5f;
                    for (int q = -1; q <= 1; q += 2) Pic("liga_s", x + q * (u * 150f + 30f) * (1f - m), y, h, .55f * (1f - m) * P(t, .45f, .2f), 0f, Deep);
                    for (int q = -1; q <= 1; q += 2) { float a = y + d * q; g.Save(); if (q < 0) g.ClipBox(0, -500, W, a + 500f); else g.ClipBox(0, a, W, 900); Pic("liga_s", x - q * d * .62f, y + q * d, h, 1f - Cl((m - .8f) * 5f)); g.Restore(); }
                    Pic("liga_f", W * .146f, H * .5f, H * .86f * .74f, Cl((m - .8f) * 5f));
                },
                Move = l => { float d = (l.I % 2 == 1 ? 1 : -1) * (1f - OQ(Cl(l.U / .42f))) * H * .9f; g.ClipBox(l.X - 90f, H * .06f, 180f, H * .58f); l.Put(-d * .62f, d); }
            };
        }

        /// <summary>분데스리가: the player runs in and shoots, the ball crosses the bar and leaves the letters behind it.</summary>
        private Scene Bund()
        {
            const int Red = 0xd3010c, Dark = 0x8f0008;
            void Ball(float x, float y, float h, float a, float r = 0f) => g.Disc(x, y, h / 2f, White, a);
            return new Scene
            {
                W = 860, H = 210, Back = Red, Sweep = new[] { White, 0x1a1a1c }, Open = 'R', Font = new Type("mo", 100f), Figures = new Type("mo", 49f), Late = 1.72f, Step = .1f, Needs = new[] { "bund_p" }, Side = Edge(White, 0x1a1a1c),
                Under = () => { for (int i = 0; i < 13; i++) { float x = W + 200f - Mod(tt * (300f + i % 4 * 170f) * .62f + i * 173f, W + 400f); g.Rect(x, i * .618f % 1f * H, 70f + i % 5 * 46f, i % 3 != 0 ? 7f : 4f, i % 3 != 0 ? 0xa80009 : 0xf0434b, Cl((t - .32f) * 4f) * (1f - m * .4f)); } },
                Hero = () =>
                {
                    float run = OC(P(t, .28f, .42f)), h = L(H * 1.1f + u * 34f, H * .6f, m), x = L(L(-W * .35f, W * .4f, run) + u * 34f, W * .135f, m), y = L(H * .53f, H * .39f, m), r = t < .8f ? -.16f * (1f - P(t, .62f, .16f)) : Sin((t - .8f) * 4f) * .02f;
                    for (int q = 1; q < 3; q++) Pic("bund_p", x - q * (46f + u * 22f) * (1f - m), y, h, (.7f - q * .2f) * (1f - m), r, Dark);
                    Pic("bund_p", x, y, h, 1f, r * (1f - m));
                    float size = L(H * .35f, H * .166f, m), k = P(t, .76f, .42f), fx = x + h * .62f, fy = y - h * .02f, bx, by;   // the ball waits at his foot, then it is struck through the field
                    if (t < .76f) { bx = L(W * 1.15f, fx, OC(P(t, .4f, .36f))); by = H * .36f - MathF.Abs(Sin((t - .4f) * 9f)) * 14f; } else { bx = fx + k * W * .75f; by = fy - Sin(k * 2f) * H * .26f; }
                    if (t >= 1.6f) { float z = P(t, 1.66f, .52f); bx = L(W * .3f, W * 1.1f, z); by = H * .36f + Sin(z * 9f) * 8f; }
                    if (k > 0f && k < 1f || t > 1.66f && t < 2.2f) for (int i = 1; i < 6; i++) Ball(bx - i * 26f, by + i * (t < 1.6f ? 4f : 0f), size * (1f - i * .1f), .34f - i * .055f);
                    Ball(bx, by, size, 1f);
                    float p = OC(P(t, 1.9f, .34f)); Ball(W * .135f + H * .336f, H * .385f, H * .166f * BK(p), p); Text("BUNDESLIGA", W * .142f, H * .89f + (1f - p) * 12f, new Type("fg", 23f), White, p, .5f);
                },
                Beat = z => { for (int i = 6; i >= 0; i--) Ball(L(W * .3f, W * 1.1f, z) - i * 22f, H * .36f - Sin(z * PI) * H * .5f + i * 3f, H * .2f * (1f - i * .08f), i > 0 ? .3f - i * .04f : 1f); },
                Move = l => l.Put(-26f * (1f - l.P), 0, 0, .6f + .4f * BK(Cl(l.U / .3f), 2f), 1f, Cl(l.U / .08f))
            };
        }

        /// <summary>세리에 A: cut-stone triangles turn over, the logo is put together from three pieces and catches the light.</summary>
        private Scene Seri()
        {
            const int Blue = 0x1a55d8, Pale = 0x5fe0ff;
            return new Scene
            {
                W = 850, H = 216, Back = 0x06103f, Sweep = new[] { 0x1a7cff, Pale }, Open = 'T', Font = new Type("ss", 122f), Figures = new Type("ss", 58f), Needs = new[] { "seri_s", "seri_t" }, Side = Edge(Pale, 0x1a7cff),
                Under = () =>
                {
                    float h = H / 2f, w = W / 11f * 1.02f;
                    for (int r = 0; r < 2; r++) for (int i = -1; i <= 22; i++)
                    {
                        float x = i * w / 2f, k = (Sin(tt * 2.6f - i * .55f - r * 1.4f) + 1f) / 2f, a = Cl((t - .36f - MathF.Abs(i - 11) * .02f) * 5f) * (1f - m * .55f); int col = k > .78f ? Blue : k > .5f ? 0x0f2a86 : 0x0a1a5c;
                        if ((i + r) % 2 != 0) Tri(x, r * h + h, x + w, r * h + h, x + w / 2f, r * h, col, a); else Tri(x, r * h, x + w, r * h, x + w / 2f, r * h + h, col, a);
                    }
                },
                Hero = () =>
                {
                    var s = Part("seri_s"); float h = L(H * 1.4f + u * 46f, H * .62f, m), w = h * s.W / s.H, x = L(W / 2f, W * .148f, m), y = L(H * .5f, H * .37f, m);
                    for (int i = 0; i < 3; i++)
                    {
                        float d = (1f - OQ(P(t, .3f + i * .09f, .5f))) * H * 1.3f; g.Save(); g.Move(x + (i == 0 ? -d : i == 1 ? d : 0f), y + (i == 2 ? d : -d * .5f));
                        if (d > .2f) { if (i == 0) g.ClipBox(-.6f * w, -.6f * h, .62f * w, .83f * h); else if (i == 1) g.ClipBox(.02f * w, -.6f * h, .58f * w, .83f * h); else g.ClipBox(-.6f * w, .23f * h, 1.2f * w, .37f * h); } else if (i > 0) { g.Restore(); continue; }
                        Pic("seri_s", 0, 0, h, Cl((t - .3f - i * .09f) * 9f)); g.Restore();
                    }
                    if (t > .8f)
                    {
                        float at = x - w * .7f + (t * .9f % 1.3f - .15f) * w * 1.5f; g.Save(); g.ClipPoly(stackalloc float[] { x - w * .24f, y - h / 2f, x + w * .24f, y - h / 2f, x + w / 2f, y + h * .22f, x, y + h / 2f, x - w / 2f, y + h * .22f });
                        Quad(at, y - h / 2f, at + w * .16f, y - h / 2f, at - w * .1f, y + h / 2f, at - w * .26f, y + h / 2f, White, .28f); g.Restore();
                    }
                    Name("seri_t", .83f, .2f);
                },
                Beat = z => { for (int i = 0; i < 4; i++) { float x = L(W * .25f, W * 1.2f, z) - i * 58f; if (x <= W * .33f) continue; if (i % 2 == 1) Tri(x - 60f, 0, x + 60f, 0, x, H, 0x1fb6ff, .75f); else Tri(x - 60f, H, x + 60f, H, x, 0, Blue, .75f); } },
                Move = l => { float k = Cl(l.U / .3f), z = 50f * l.Zoom; l.Put(0, 0, 0, Sin(OC(Cl(l.U / .4f)) * PI / 2f), 1f, Cl(l.U / .1f)); if (k < 1f) Tri(l.X - z, H * .62f, l.X + z, H * .62f, l.X, H * .1f, Pale, 1f - k); }
            };
        }

        /// <summary>카라바오컵: the head from the logo charges the bar and shakes it; the letters are knocked over and get up.</summary>
        private Scene Lcup()
        {
            const int Red = 0xe3131b;
            return new Scene
            {
                W = 850, H = 220, Back = 0x00864a, Sweep = new[] { Red, White }, Open = 'Z', Font = new Type("mo", 104f), Figures = new Type("mo", 50f), Needs = new[] { "lcup_h", "lcup_f" }, Side = Edge(White, Red), Beat = Beams(Red, White, Red),
                Under = () => { float x = L(W / 2f, W * .63f, m), k = OC(P(t, .42f, .5f)) * (1f - m * .55f); for (int i = 0; i < 18; i++) { float a = i * TAU / 18f + t * .35f; Tri(x, H * .5f, x + Cos(a - .085f) * W, H * .5f + Sin(a - .085f) * W, x + Cos(a + .085f) * W, H * .5f + Sin(a + .085f) * W, 0x00a45c, k); } },
                Hero = () =>
                {
                    float e = IC(P(t, .22f, .34f)), hit = Math.Max(0f, t - .56f), shake = hit < .35f ? Sin(hit * 60f) * 9f * (1f - hit / .35f) : 0f;
                    for (int i = 1; i < 4; i++) { float k = P(t, .58f + i * .05f, .55f); if (k > 0f) g.Ring(W / 2f, H * .52f, H * .5f + OC(k) * W * .4f, 20f * (1f - k), i % 2 == 1 ? White : Red, 1f - k); }
                    float dust = P(t, .6f, .7f); if (dust > 0f && dust < 1f) for (int i = 0; i < 12; i++) { float q = i * TAU / 12f; g.Disc(W / 2f + Cos(q) * (90f + OC(dust) * 260f), H * .62f + Sin(q) * (40f + OC(dust) * 90f), 16f * (1f - dust) + 4f, 0xd9f5e6, (1f - dust) * .9f); }
                    Pic("lcup_h", L(W / 2f + shake, W * .15f, m), L(H * .52f, H * .3f, m), L(L(H * .45f, H * 1.26f, e) + u * 42f, H * .3f, m), 1f - Cl((m - .35f) * 3f), t > .6f ? Sin((t - .6f) * 6.5f) * .07f : 0f);
                    float p = IO(P(t, 1.6f, .4f)); Pic("lcup_f", W * .15f, H * .5f + (1f - p) * H * 1.1f, H * .9f, Cl(p * 3f), (1f - p) * .3f);
                },
                Move = l => { float v = l.U, r = v < .22f ? -1.35f * (1f - IC(v / .22f)) : Sin((v - .22f) * 16f) * .2f * MathF.Exp(-(v - .22f) * 7f), x = l.X - 34f * l.Zoom, y = l.Y + l.M / 2f; g.Move(x, y); g.Turn(r); g.Move(-x, -y); l.Put(0, 0, 0, 1f, 1f, Cl(v / .08f)); }
            };
        }

        /// <summary>커뮤니티 실드: the plate rolls in like a coin, heraldic squares turn over, the letters flip like coins.</summary>
        private Scene Shield()
        {
            const int Gold = 0xe0b64a, Pale = 0xf3d27a;
            return new Scene
            {
                W = 840, H = 216, Back = 0xb30d18, Sweep = new[] { Pale, White }, Open = 'S', Font = new Type("mo", 98f), Figures = new Type("mo", 49f), Needs = new[] { "shield_s" }, Side = Edge(Pale, White), Beat = Beams(Gold, White, Gold),
                Under = () =>
                {
                    float w = W / 12f, h = H / 3f;
                    for (int r = 0; r < 3; r++) for (int i = r % 2; i < 12; i += 2) { float k = Sin(tt * 2.6f - i * .5f - r * .8f), s = MathF.Abs(k) * .8f + .2f; g.Rect(i * w + w / 2f * (1f - s), r * h, w * s, h, k > .55f ? Gold : k > .1f ? 0xd8222d : 0x8d0811, Cl((t - .34f - i * .02f) * 5f) * (1f - m * .6f) * (k > .55f ? .5f : 1f)); }
                },
                Hero = () =>
                {
                    float r = OC(P(t, .28f, .62f)), h = L(H * 1.2f + u * 40f, H * .72f, m), x = L(L(-H, W / 2f, r) + u * 26f, W * .15f, m), y = L(H * .5f, H * .4f, m), q = ((r - 1f) * 4.6f + (u - 1.3f) * .35f) * (1f - m);
                    g.Ring(x, y, h * .56f + 6f, 8f * (1f - m) + 3f, Pale, 1f, TAU / 16f + q, TAU, 8); Pic("shield_s", x, y, h, 1f, q);
                    if (t > .75f) { g.Save(); g.ClipPie(x, y, h * .48f, 0f, TAU); Sl(x - h * .8f + (t - .75f) * 1.1f % 1.1f * h * 1.6f, h * .13f, H, 26f, White, .55f); g.Restore(); }
                    float p = OC(P(t, 1.86f, .34f)); Text("COMMUNITY SHIELD", W * .15f, H * .9f + (1f - p) * 12f, new Type("mo", 14.5f), White, p, .5f);
                },
                Move = l => { float v = Cl(l.U / .38f), s = Cos((1f - OC(v)) * PI * 1.5f); if (s < 0f || v < .35f) { float h = H * .5f * Math.Max(.04f, MathF.Abs(s)); g.Rect(l.X - 52f * l.Zoom, l.Y - h / 2f, 104f * l.Zoom, h, Pale); } else l.Put(0, 0, 0, 1f, s); }
            };
        }

        /// <summary>코파 델 레이: one big circle is drawn round the bar and the logo is drawn in by it; the letters come up inside circles.</summary>
        private Scene Copa()
        {
            const int Navy = 0x1a1033, Pink = 0xff8a9f;
            return new Scene
            {
                W = 850, H = 220, Back = 0xe4002f, Sweep = new[] { Navy, Pink }, Open = 'C', Font = new Type("b8", 132f), Figures = new Type("b8", 62f), X = new[] { .455f, .57f, .69f, .795f }, Needs = new[] { "copa_s", "copa_t" }, Side = Edge(Navy, White),
                Under = () => { for (int i = 0; i < 7; i++) { float p = OC(P(t, .34f + i * .05f, .6f)), s = tt * (i % 2 == 1 ? 1.4f : -1.2f) + i; g.Ring(W * (i - .5f) / 6f + Sin(tt * 1.3f + i) * 46f, H * (i % 2 == 1 ? .2f : .85f), 130f + i % 3 * 24f, 18f, i % 2 == 1 ? 0xff3a5e : 0xb80026, .9f * (1f - m * .5f), s, s + p * 4.4f); } },
                Hero = () =>
                {
                    float h = L(H * 1.36f + u * 52f, H * .9f, m), x = L(W / 2f, W * .148f, m), y = L(H * .5f, H * .5f, m), p = IO(P(t, .2f, .46f)), s = -PI / 2f + t * 1.5f;
                    if (m < 1f) g.Ring(x, y, h * .62f + u * 60f * (1f - m), 12f * (1f - m) + .01f, White, .95f * (1f - m), s, s + p * 5f);
                    g.Save(); if (p < 1f) g.ClipPie(x, y, h * 1.2f, -PI / 2f, -PI / 2f + TAU * p + .001f); Pic("copa_s", x, y, h, 1f, (1f - OC(P(t, .32f, 1f))) * -.5f, Navy); g.Restore();
                    float k = BK(P(t, .72f, .34f), 1.8f); Pic("copa_t", x + h * .006f, y - h * .17f, h * .25f * k, Cl(k * 2f));
                },
                Beat = z => { for (int i = 0; i < 3; i++) g.Ring(L(W * .35f, W * 1.15f, z) - i * 70f, H * .5f, H * .7f, 22f - i * 5f, i % 2 == 1 ? Pink : Navy, .7f); },
                Move = l => { g.ClipPie(l.X, l.Y, 82f * OC(Cl(l.U / .3f)), 0f, TAU); if (l.U < .3f) g.Rect(l.X - 90f, 0, 180f, H, Navy, 1f - l.U / .3f); l.Put(0, (1f - OQ(Cl(l.U / .44f))) * H * .55f); }
            };
        }

        /// <summary>스페인 슈퍼컵: an orange sun grows ring by ring, two halves of the logo meet in front of it, the letters come from both ends.</summary>
        private Scene Sce()
        {
            const int Sun = 0xff4a14, Gold = 0xffc64a;
            return new Scene
            {
                W = 850, H = 216, Back = 0x171233, Sweep = new[] { Sun, Gold }, Open = 'V', Font = new Type("ub", 80f), Figures = new Type("ub", 41f), X = new[] { .42f, .56f, .705f, .825f }, Inward = true, Step = .17f, Needs = new[] { "sce_s", "sce_t" }, Side = Edge(Sun, Gold),
                Under = () =>
                {
                    float x = L(W / 2f, W * .63f, m), y = L(H * .5f, H * 1.25f, m), f0 = tt * .62f, fl = MathF.Floor(f0), en = OC(P(t, .32f, .55f)) * L(1f, 1.25f, m);
                    for (int k = 6; k >= 0; k--) { float q = k + f0 - fl; g.Disc(x, y, H * (.1f + .32f * q) * en, ((int)(k - fl) % 2 + 2) % 2 == 1 ? Sun : 0x8e2230, (1f - m * .6f) * Cl(1.25f - q * .2f) * (k == 0 ? q : 1f)); }
                },
                Hero = () =>
                {
                    float h = L(H * 1.36f + u * 42f, H * .64f, m), x = L(W / 2f, W * .148f, m), y = L(H * .5f, H * .38f, m), e = BK(P(t, .32f, .48f), 1.1f), d = (1f - e) * W * .45f; g.Ring(x, y + h * .02f, h * .47f, 5f, Sun, m);
                    for (int q = -1; q <= 1; q += 2) { g.Save(); g.Move(x + q * d, 0); g.ClipBox(q < 0 ? -500 : 0, -200, 500, 900); Pic("sce_s", 0, y, h, Cl((t - .32f) * 9f), q * (1f - e) * .5f); g.Restore(); }
                    Name("sce_t", .86f, .135f);
                },
                Beat = z => { for (int q = -1; q <= 1; q += 2) for (int i = 0; i < 2; i++) { float x = W * .63f + q * L(0f, W * .45f, z) - q * i * 40f; if (x > W * .33f) Sl(x, i == 1 ? 14f : 34f, H, q * 30f, i == 1 ? Gold : Sun, .75f); } },
                Move = l => l.Put((l.Left ? -1 : 1) * (1f - OQ(Cl(l.U / .46f))) * 200f, 0, 0, 1f, 1f, Cl(l.U / .14f))
            };
        }

        /// <summary>코파 이탈리아: three ribbons wave through a white bar, the letters ride on the same wave.</summary>
        private Scene Coppa()
        {
            const int Navy = 0x14235c, Green = 0x009246, Yellow = 0xffc62e, Red = 0xce2b37; var three = new[] { Green, Yellow, Red };
            void Wave(float y, float w, int col, float at, float a, float p)
            {
                Span<float> q = stackalloc float[164]; int n = 0; float far = (W + 20f) * p;
                for (int i = 0; i <= 40; i++) { float x = far * i / 40f; q[n++] = x; q[n++] = y + Sin(x * .0105f + at * 3.6f) * 24f; }
                for (int i = 40; i >= 0; i--) { float x = far * i / 40f; q[n++] = x; q[n++] = y + w + Sin(x * .0105f + at * 3.6f + .35f) * 24f; }
                g.Poly(col, a, q);
            }
            return new Scene
            {
                W = 850, H = 216, Back = 0xfbfbf8, Ink = Navy, Sweep = new[] { Green, White, Red }, Open = 'W', Font = new Type("of", 106f), Figures = new Type("of", 51f), Needs = new[] { "coppa_s", "coppa_t" }, Side = Edge(Navy),
                Under = () => { for (int i = 0; i < 3; i++) Wave(L(H * (.12f + i * .27f), H * (.93f + i * .04f), m), L(H * .2f, H * .04f, m), three[i], t + i * .25f, L(.92f, 1f, m), OC(P(t, .36f + i * .07f, .6f))); },
                Hero = () =>
                {
                    float x = L(W / 2f, W * .146f, m), y = L(H * .5f, H * .36f, m) + Sin(t * 3.6f + x * .0105f) * 7f * (1f - m), h = L(H * 1.02f * BK(P(t, .44f, .44f), 1.5f) + u * 36f, H * .62f, m), w = (H * .92f + u * 34f) * (1f - m) * OC(P(t, .36f, .4f));
                    g.Disc(x, H * .5f, w * .72f, 0xfbfbf8); g.Ring(x, H * .5f, w * .72f + 9f, 4f, Navy, (1f - m) * P(t, .5f, .2f));
                    Pic("coppa_s", x, y, h, Cl((t - .44f) * 9f), Sin(t * 3.6f) * .05f * (1f - m)); Name("coppa_t", .79f, .08f, Navy, .146f);
                },
                Beat = z => { for (int i = 0; i < 3; i++) { float x = L(W * .25f, W * 1.15f, z) - i * 34f; if (x > W * .32f) Sl(x, 24f, H, 24f, three[i], .75f); } },
                Move = l => { float k = MathF.Exp(-l.U * 3.4f), q = l.X * .0105f + l.U * 9f; l.Put(0, Sin(q) * 46f * k - (1f - Cl(l.U / .2f)) * 50f, Cos(q) * .3f * k, 1f, 1f, Cl(l.U / .14f)); }
            };
        }

        /// <summary>이탈리아 슈퍼컵: tall columns slide past each other, the two halves of the logo lock from above and below, the letters too.</summary>
        private Scene Sci()
        {
            const int Blue = 0x0f45ff, Sky = 0x19b5ff;
            return new Scene
            {
                W = 850, H = 216, Back = 0x0a2fd0, Sweep = new[] { White, Sky }, Open = 'K', Font = new Type("ss", 122f), Figures = new Type("ss", 58f), Needs = new[] { "sci_a", "sci_b", "sci_t" }, Side = Edge(White, Sky),
                Under = () =>
                {
                    float w = W / 14f;
                    for (int i = 0; i < 14; i++)
                    {
                        int d = i % 2 == 1 ? 1 : -1; float y = Mod(tt * .55f * d + i * .31f, 1f), a = Cl((t - .34f - MathF.Abs(i - 6.5f) * .025f) * 5f) * (1f - m * .55f);
                        for (int q = -1; q <= 0; q++) { float top = (y + q) * H * 1.6f; Quad(i * w, top, i * w + w + .5f, top + 18f * d, i * w + w + .5f, top + H * .8f + 18f * d, i * w, top + H * .8f, i % 2 == 1 ? Blue : 0x0722a0, a); }
                    }
                },
                Hero = () =>
                {
                    float h = L(H * 1.36f + u * 46f, H * .66f, m), k = h / 384f, x = L(W / 2f, W * .148f, m), y = L(H * .5f, H * .38f, m), e = OQ(P(t, .3f, .55f)), d = (1f - e) * H * 1.7f + (e >= .99f ? Sin(u * 2.4f) * 7f * (1f - m) : 0f), ghost = .8f * (1f - m) * P(t, .5f, .2f); var a = Part("sci_a"); var b = Part("sci_b");
                    float ax = (a.Place.X - 488f) * k, ay = (a.Place.Y - 387f) * k, bx = (b.Place.X - 488f) * k, by = (b.Place.Y - 387f) * k;
                    for (int q = -1; q <= 1; q += 2) { float go = q * (130f + u * 60f) * (1f - m); Pic("sci_a", x + ax + go, y + ay + q * 30f, a.Tall * k, ghost, 0f, 0x2a63ff); Pic("sci_b", x + bx + go, y + by + q * 30f, b.Tall * k, ghost, 0f, 0x2a63ff); }
                    Pic("sci_a", x + ax, y + ay - d, a.Tall * k); Pic("sci_b", x + bx, y + by + d, b.Tall * k, 1f, 0f, 0x4fd0ff); Name("sci_t", .86f, .125f);
                },
                Beat = z => { for (int i = 0; i < 6; i++) { float h = H * Sin(Cl(z * 2.2f - i * .2f) * PI); g.Rect(W * (.345f + i * .105f), i % 2 == 1 ? 0 : H - h, W * .105f, h, i % 2 == 1 ? Sky : Blue, .8f); } },
                Move = l => { g.ClipBox(l.X - 70f, H * .05f, 140f, H * .61f); l.Put(0, (l.I % 2 == 1 ? 1 : -1) * H * .66f * (1f - OQ(Cl(l.U / .46f)))); }
            };
        }

        /// <summary>DFB 포칼: gold, red and black bars run past, the logo stacks up ring by ring, the letters are stamped and throw sparks.</summary>
        private Scene Pokal()
        {
            const int Red = 0xdd0000, Gold = 0xffce00; var bars = new[] { 0xa87c12, Red, 0x5a430c }; var cuts = new[] { 0f, .17f, .42f, .53f, .66f, 1f };
            return new Scene
            {
                W = 850, H = 220, Back = 0x141414, Sweep = new[] { Red, Gold }, Open = 'S', Font = new Type("b8", 132f), Figures = new Type("b8", 62f), X = new[] { .455f, .57f, .69f, .795f }, Needs = new[] { "pokal_s", "pokal_t" }, Beat = Beams(Red, Gold, Red),
                Under = () => { for (int i = 0; i < 8; i++) { float p = OC(P(t, .34f + i * .035f, .5f)), w = (W * .32f + i % 3 * 40f) * p, x = W / 2f + (i % 2 == 1 ? 1 : -1) * (W * .12f + Mod(tt * 90f + i * 60f, W * .5f)); g.Pill(x - w / 2f, H * (i + .5f) / 8f - H * .045f, w, H * .075f, H * .04f, bars[i % 3], (1f - m * .72f) * .9f * p); } },
                Hero = () =>
                {
                    var s = Part("pokal_s"); float h = L(H * 1.38f + u * 46f, H * .7f, m), x = L(W / 2f, W * .148f, m), y = L(H * .51f, H * .4f, m);
                    for (int q = -1; q <= 1; q += 2) Pic("pokal_s", x + q * (130f + u * 70f) * (1f - m), y, h, (1f - m) * P(t, .6f, .25f), 0f, 0x4a3a10);
                    if (t > 1f) Pic("pokal_s", x, y, h);
                    else for (int i = 4; i >= 0; i--) { float at = .3f + (4 - i) * .065f, e = BK(P(t, at, .36f), 1.1f), a = cuts[i], b = cuts[i + 1]; g.Draw(s, x + (1f - e) * (i % 2 == 1 ? 1 : -1) * W * .55f, y + ((a + b) / 2f - .5f) * h, h * (b - a), Cl((t - at) * 12f), 0f, -1, 0f, a, 1f, b); }
                    Name("pokal_t", .88f, .125f);
                },
                Side = () => { float q = OC(P(t, 1.62f, .4f)); if (q > 0f) for (int i = 0; i < 3; i++) Sl(W * .28f + i * 11f, 8f, H * Cl(q * 1.3f - i * .12f), 22f * q, i == 0 ? White : i == 1 ? Red : Gold, q); },
                Move = l =>
                {
                    float p = IC(Cl(l.U / .17f)), k = Cl((l.U - .17f) / .35f); if (k > 0f && k < 1f) for (int i = 0; i < 8; i++) { float a = i * TAU / 8f + .3f; g.Rect(l.X + Cos(a) * (46f + OC(k) * 46f) * l.Zoom - 4f, l.Y + Sin(a) * (46f + OC(k) * 40f) - 4f, 8f, 8f, Gold, 1f - k); }
                    float s = L(2.6f, 1f, p) * (k > 0f ? 1f - .08f * Sin(k * PI) * (1f - k) : 1f); l.Put(0, 0, 0, s, s, p);
                }
            };
        }

        /// <summary>독일 슈퍼컵: three rows run against each other like belts, our own S of three stripes locks together, the letters slide in as three strips.</summary>
        private Scene Dsc()
        {
            const int Red = 0xdd0000, Gold = 0xffce00; var rows = new[] { 0x3a3f47, 0x6b1a1e, 0x5e521a }; var three = new[] { White, Red, Gold };
            void Mark(float x, float y, float h, float p)
            {
                float w = h * .92f, b = h * .27f, k = b * .5f;
                for (int i = 0; i < 3; i++) { float e = Cl(p * 1.5f - i * .22f), at = x + (i == 1 ? 1 : -1) * (1f - OQ(e)) * h * 3f, top = y - h / 2f + i * (h - b) / 2f; Quad(at - w / 2f + k, top, at + w / 2f + k * .4f, top, at + w / 2f - k, top + b, at - w / 2f - k * .4f, top + b, three[i], Cl(e * 5f)); }
                float q = Cl((p - .9f) * 10f); if (q <= 0f) return;
                Quad(x - w / 2f + b * .2f, y - h / 2f + b, x - w / 2f + b * 1.2f, y - h / 2f + b, x - w / 2f + b * 1.05f, y - b / 2f, x - w / 2f, y - b / 2f, White, q); Quad(x + w / 2f - b, y + b / 2f, x + w / 2f - b * .05f, y + b / 2f, x + w / 2f - b * .2f, y + h / 2f - b, x + w / 2f - b * 1.2f, y + h / 2f - b, Red, q);
            }
            return new Scene
            {
                W = 850, H = 216, Back = 0x23262b, Sweep = new[] { Gold, Red, White }, Open = 'S', Font = new Type("ub", 80f), Figures = new Type("ub", 41f), X = new[] { .42f, .56f, .705f, .825f }, Side = Edge(Gold, Red),
                Under = () => { for (int r = 0; r < 3; r++) { g.Save(); g.Move(0, r * H / 3f); for (int i = -1; i < 9; i++) Sl(Mod(i * 130f + tt * 120f * (r % 2 == 1 ? 1 : -1), 1170f) - 130f, 72f, H / 3f - 8f, 16f, rows[r], Cl((t - .34f) * 4f) * (1f - m * .6f)); g.Restore(); } },
                Hero = () =>
                {
                    if (Whole != null) { AsItIs(); return; }
                    Mark(L(W / 2f, W * .148f, m), L(H * .5f, H * .38f, m), L(H * 1.02f + u * 42f, H * .56f, m), P(t, .3f, .62f)); float p = OC(P(t, 1.86f, .34f));
                    Text("DEUTSCHER", W * .148f, H * .79f + (1f - p) * 12f, new Type("ub", 17f), 0xc9ced6, p, 1.5f); Text("SUPERCUP", W * .148f, H * .905f + (1f - p) * 12f, new Type("ub", 24f), White, p);
                },
                Beat = z => { g.Save(); g.ClipBox(W * .32f, 0, W, H); for (int i = 0; i < 3; i++) { float k = Cl(z * 1.4f - i * .15f); g.Rect(i == 1 ? L(W, W * .2f, k) : L(W * .2f, W, k), i * H / 3f, 170f, H / 3f, i == 0 ? White : i == 1 ? Red : Gold, .6f); } g.Restore(); },
                Move = l => { float v = Cl(l.U / .42f), d = 1f - OQ(v); if (d <= .001f) { l.Put(); return; } for (int i = 0; i < 3; i++) { g.Save(); g.ClipBox(l.X - 140f, H * (.12f + i * .16f), 280f, H * .16f); l.Put(d * (i == 1 ? 1 : -1) * 130f * (1f + i * .2f), 0, 0, 1f, 1f, Cl(v * 4f)); g.Restore(); } }
            };
        }
    }
}
