using System;

namespace SeasonReview
{
    internal sealed partial class BoardArt
    {
        // Two worker pictures, top row first. The panel moves these, never a canvas.
        internal static Picture MotionCover(string id, float scale, float w, float h)
        {
            if (string.IsNullOrEmpty(id) || !(scale > 0f && w > 0f && h > 0f)) return default;
            var g = Canvas.Empty(w, h, scale);
            float x0 = w * .5f, y0 = h * .5f;
            const int white = 0xffffff;
            switch (id)
            {
                case "isle":
                {
                    CoverInk.Shade(g, 0x4b0a63, 0x37003c);
                    ReadOnlySpan<int> colours = stackalloc int[] { 0x04f5ff, 0xe90052, 0x00ff85, 0x8b5cff, 0x04f5ff };
                    ReadOnlySpan<int> teeth = stackalloc int[] { 9, -7, 11, -9, 6, -8, 9 };
                    for (int k = 0; k < 5; k++)
                    {
                        float cx = w * (.095f + k * .2f), x = 0f, y = 0f;
                        for (int i = 0; i <= 6; i++)
                        {
                            float u = i / 6f, px = cx + teeth[i] * 1.6f + h * .45f * (.5f - u), py = u * (h + 10f) - 5f;
                            if (i > 0) g.Stroke(x, y, px, py, 9f, colours[k]);
                            x = px; y = py;
                        }
                    }
                    break;
                }
                case "nova":
                    CoverInk.Shade(g, 0x0a1470, 0x1a0b5e);
                    for (int i = 0; i < 9; i++)
                    {
                        int ink = i % 3 == 0 ? 0x7ff0ff : i % 3 == 1 ? 0x6d7bff : 0xff5fd2;
                        CoverInk.Arc(g, x0, h * 1.2f, w * (.24f + i * .07f), h * (.4f + i * .13f), 1.6f, Mix(0x130f67, ink, .58f), true);
                    }
                    for (int i = 0; i < 16; i++) CoverInk.Star(g, w * CoverInk.Noise(i), h * CoverInk.Noise(i + 30), 3f + CoverInk.Noise(i + 60) * 6f, i, white);
                    break;
                case "liga":
                    g.Fill(0xff4b44);
                    for (int i = -2; i * 56 < w; i++)
                    {
                        int k = (i + 4) % 4;
                        if (k == 2) continue;
                        CoverInk.Slash(g, 14f + i * 56f, -1f, h + 1f, 40f, k == 3 ? 10f : 34f, k == 0 ? 0x0f0e1c : k == 1 ? 0xffb000 : white);
                    }
                    break;
                case "bund":
                    g.Fill(0xd3010c);
                    for (int i = 0; i < 7; i++)
                    {
                        float len = w * (.3f + .6f * CoverInk.Noise(i));
                        float x = CoverInk.Noise(i + 7) * (w - .5f * len) - .25f * len;
                        int ink = i % 3 == 0 ? 0x530006 : 0xf8d9db;
                        g.Box(x, h * i / 7f + 4f, len, i % 2 == 0 ? 11f : 5f, ink, ink);
                    }
                    break;
                case "seri":
                {
                    g.Fill(0x06205e);
                    float step = h / 4f, tile = step * 1.9f;
                    for (int j = 0; j < 4; j++) for (int i = -1; i * tile < w; i++)
                    {
                        float x = (i + .5f * (j & 1)) * tile, y = j * step;
                        int ink = Mix(0x143296, 0x286ef0, .5f + .5f * MathF.Sin(i * 1.3f + j * 2f + 3f));
                        g.Box(x, y, tile, step - 1f, ink, Mix(ink, 0x06205e, .28f));
                        g.Box(x, y, tile, 1.5f, 0xabcaff, 0x6994f5);
                        g.Box(x, y, 1.25f, step - 1f, 0x85aff8, 0x3967c3);
                    }
                    break;
                }
                case "facup":
                    for (int i = 0; i < g.W; i++)
                    {
                        int ink = Mix(0x960618, 0xe61a30, .5f + .5f * MathF.Sin(25.2f * i / g.W - 3f));
                        for (int y = 0; y < g.H; y++) g.Put(i, y, ink, 1f);
                    }
                    g.Box(0f, h * .12f, w, 4f, white, white);
                    g.Box(0f, h * .86f, w, 4f, white, white);
                    break;
                case "roar":
                    g.Fill(0x141414);
                    for (int i = 0; i < 9; i++)
                    {
                        float p = (i + .7f) / 9f, r = p * p * w * .7f;
                        CoverInk.Octagon(g, x0, y0, r, 2f + r * .03f, i % 3 == 0 ? white : 0xff7a1a);
                    }
                    break;
                case "road":
                {
                    g.Fill(0x0c1a15);
                    float step = w / 16f;
                    for (int i = 0; i < 16; i++)
                    {
                        float offset = CoverInk.Noise(i) * 18f;
                        g.Box(i * step, 0f, 1.4f, h, 0x2bea5e, 0x2bea5e);
                        for (int j = -1; j * 18f < h; j++)
                        {
                            bool lit = (i + j) % 3 == 0;
                            int ink = lit ? 0x2bea5e : 0x1d7d3c;
                            g.Box((i + .25f) * step, j * 18f + offset, step * .5f, lit ? 9f : 4f, ink, ink);
                        }
                    }
                    break;
                }
                case "lcup":
                    g.Fill(0x0b4a35);
                    for (int i = 0; i < 6; i++)
                    {
                        int ink = (i & 1) == 0 ? 0x2fd16b : 0x128a4d;
                        g.Box(0f, h * (i + .5f) / 6f - 4f, w, 8f, ink, ink);
                    }
                    for (int i = 0; i <= 12; i++) g.Box(w * i / 12f - 5f, 0f, 10f, h, 0x083626, 0x083626);
                    break;
                case "shield":
                {
                    ReadOnlySpan<int> silver = stackalloc int[] { 0x8d98aa, 0xf4f8fd, 0x98a3b5, white, 0x8893a6, 0xe6ecf4 };
                    for (int x = 0; x < g.W; x++)
                    {
                        float u = x * 5f / g.W;
                        int i = (int)u, ink = Mix(silver[i], silver[i + 1], u - i);
                        for (int y = 0; y < g.H; y++) g.Put(x, y, ink, 1f);
                    }
                    CoverInk.Rings(g, x0, y0, 42f, 0f, 1.4f, false);
                    CoverInk.Slash(g, x0 - 74f, 0f, h, 50f, 50f, 0xffb875);
                    break;
                }
                case "copa":
                case "coppa":
                {
                    bool flag = id == "coppa";
                    g.Fill(flag ? 0x0f2247 : 0xe4082f);
                    for (int k = 0; k < 3; k++)
                    {
                        int ink = flag ? (k == 0 ? 0x009246 : k == 1 ? 0xf2f4f6 : 0xce2b37) : k == 0 ? 0xff9c1a : k == 1 ? 0xffc23a : 0x17163d;
                        for (int x = 0; x < g.W; x++)
                        {
                            float u = x * 30f / g.W;
                            float wave = flag ? MathF.Sin(u * .42f - 4f + k * .4f) * 12f : MathF.Sin(u * .6f + 3f + k * 2f) * 9f;
                            float y = (h * ((flag ? .2f : .25f) + .27f * k) + wave) * scale;
                            CoverInk.Column(g, x, y, flag ? y + h * .21f * scale : g.H, ink);
                        }
                    }
                    break;
                }
                case "sce":
                    for (int y = 0; y < g.H; y++)
                    {
                        float p = y * 8f / g.H;
                        int k = (int)p;
                        float x = x0 + ((k & 1) == 0 ? -18f : 18f) * (1f - Math.Abs((p - k) * 2f - 1f));
                        for (int i = 0; i < g.W; i++) g.Put(i, y, Mix(0xffc400, 0xc60b1e, Clamp(x * scale - i)), 1f);
                    }
                    break;
                case "sci":
                    g.Fill(0x081434);
                    for (int i = 0; i < 20; i++)
                    {
                        float t = .5f + .5f * MathF.Sin(i * .7f - 5f);
                        int ink = (i & 1) != 0 ? Mix(0x967637, 0xe6bc78, t) : Mix(0x081434, 0x162e66, t);
                        g.Box(w * i / 20f, 0f, w / 20f + 1f, h, ink, ink);
                    }
                    break;
                case "pokal":
                    g.Fill(0x034c43);
                    CoverInk.Rings(g, x0, y0, 46f, 16f, 11f, true);
                    break;
                case "dsc":
                {
                    g.Fill(0x0b0b0c);
                    float step = h / 4f, tile = w / Math.Max(1, MathF.Round(w / step));
                    for (int j = 0; j < 4; j++) for (int i = 0; (i + .5f) * tile < w; i++)
                    {
                        float x = i * tile, y = j * step, pos = CoverInk.Noise(i * 7 + j);
                        int ink = CoverInk.Noise(i * 3 + j + (int)(pos + 3.4f)) > .6f ? 0xd8b56a : 0x241f14;
                        g.Box(x + 1f, y + 1f, tile - 2f, step - 2f, ink, ink);
                        g.Box(x + 1f, y + step / 2f - 1f, tile - 2f, 2f, 0, 0);
                        g.Box(x + 1f, y + 1f + step * .5f * pos, tile - 2f, 1.5f, 0xcdb985, 0x82724e);
                    }
                    break;
                }
                default: return default;
            }
            return g.Done();
        }

        internal static Picture MotionMark(string id, float scale, Picture logo, Picture ball) =>
            MotionMark(id, scale, logo, ball, null);

        // All group silhouettes share a 104-square origin. A flag cord starts at the
        // centre line; the other groups are centred on both axes. No artwork is cached here.
        internal static Picture MotionMark(string id, float scale, Picture logo, Picture ball, BoardArt art)
        {
            if (string.IsNullOrEmpty(id) || !(scale > 0f)) return default;
            var g = Canvas.Empty(104f, 104f, scale);
            g.Clear = true;
            const int white = 0xffffff;
            bool hasLogo = logo.Rgba != null && logo.W > 0 && logo.H > 0;
            switch (id)
            {
                case "isle":
                {
                    Span<float> bolt = stackalloc float[] { 84, 3, 48, 47, 67, 49, 24, 101, 48, 58, 29, 56 };
                    for (int i = 0; i < bolt.Length; i += 2)
                    {
                        int j = (i + 2) % bolt.Length;
                        g.Stroke(bolt[i], bolt[i + 1], bolt[j], bolt[j + 1], 5f, 0x37003c);
                    }
                    CoverInk.Polygon(g, bolt, 0x04f5ff);
                    for (int i = 0; i < bolt.Length; i += 2) bolt[i] = 55f + (bolt[i] - 52f) * .65f;
                    CoverInk.Polygon(g, bolt, white);
                    break;
                }
                case "nova":
                case "bund":
                    if (ball.Rgba != null && ball.W > 0 && ball.H > 0) Mark(g, ball, 52f, 52f, 102f);
                    else if (id == "nova")
                    {
                        g.Disc(52, 52, 49, 0xf4f6ff);
                        if (hasLogo) Mark(g, logo, 52f, 52f, 71f);
                        else
                        {
                            CoverInk.Star(g, 52, 52, 21, .14f, 0x1b2bb8);
                            for (int i = 0; i < 5; i++)
                            {
                                float t = i * MathF.PI * .4f - .81f;
                                CoverInk.Star(g, 52 + 35 * MathF.Cos(t), 52 + 35 * MathF.Sin(t), 12, t, 0x1b2bb8);
                            }
                        }
                    }
                    else
                    {
                        g.Disc(52, 52, 51, 0x16171a);
                        g.Disc(52, 52, 48, white);
                        if (hasLogo) Mark(g, logo, 52f, 52f, 70f);
                        else
                        {
                            g.Pentagon(52, 52, 18f, 0x16171a);
                            for (int i = 0; i < 5; i++)
                            {
                                float t = i * MathF.PI * .4f - MathF.PI / 2f, dx = MathF.Cos(t), dy = MathF.Sin(t);
                                g.Stroke(52 + 16 * dx, 52 + 16 * dy, 52 + 38 * dx, 52 + 38 * dy, 3, 0x16171a);
                                g.Stroke(52 + 43 * dx + 10 * dy, 52 + 43 * dy - 10 * dx, 52 + 43 * dx - 10 * dy, 52 + 43 * dy + 10 * dx, 11, 0x16171a);
                            }
                        }
                    }
                    break;
                case "liga":
                    CoverInk.Slash(g, 2f, 1f, 103f, 32f, 6f, 0x0f0e1c);
                    CoverInk.Slash(g, 20f, 1f, 103f, 32f, 10f, 0xffb000);
                    CoverInk.Slash(g, 49f, 1f, 103f, 32f, 22f, 0xff4b44);
                    break;
                case "seri":
                    for (int i = 0; i < 8; i++)
                    {
                        float x = (i % 4) * 24f + 1f + (i / 4) * 5f, y = 31 + (i / 4) * 18f + CoverInk.Noise(i) * 8;
                        g.Box(x, y, 24, 13, 0x628bff, i % 2 == 0 ? 0x1f5cff : 0x0a3fae);
                        g.Box(x, y, 24, 2, 0xa9c8ff, 0x628bff);
                        g.Box(x, y + 11, 24, 2, 0x0d398b, 0x06205e);
                    }
                    break;
                case "facup":
                {
                    Span<float> pennant = stackalloc float[6];
                    for (int i = 0; i < 17; i++)
                    {
                        float x = i * 104f / 17f, right = (i + 1) * 104f / 17f;
                        float y = 52f + MathF.Sin(i * MathF.PI / 17f) * 1.6f, next = 52f + MathF.Sin((i + 1) * MathF.PI / 17f) * 1.6f;
                        g.Stroke(x, y, right, next, .65f, white);
                        pennant[0] = x + .45f; pennant[1] = y; pennant[2] = right - .45f; pennant[3] = next;
                        pennant[4] = x + 3f + MathF.Sin(i * .7f) * .45f; pennant[5] = y + 4.2f;
                        CoverInk.Polygon(g, pennant, (i & 1) == 0 ? 0xc8102e : white);
                    }
                    break;
                }
                case "roar":
                    CoverInk.Octagon(g, 52, 52, 53, 3.8f, 0xff7a1a);
                    CoverInk.Octagon(g, 52, 52, 41, 2f, white);
                    CoverInk.Octagon(g, 52, 52, 31, 2.8f, 0xff7a1a);
                    break;
                case "road":
                    g.Disc(52, 52, 48, 0x0c1a15);
                    for (int i = 0; i < 24; i++)
                    {
                        float dx = MathF.Cos(i * MathF.PI / 12), dy = MathF.Sin(i * MathF.PI / 12);
                        float r = i % 4 == 0 ? 32 : 37;
                        g.Stroke(52 + r * dx, 52 + r * dy, 52 + 42 * dx, 52 + 42 * dy, 2.5f, i % 4 == 0 ? 0x2bea5e : 0xc2ccc6);
                    }
                    g.Hoop(52, 52, 26, 5, 0x2bea5e);
                    CoverInk.Arc(g, 55, 48, 7, 9, 3.4f, 0x2bea5e, true);
                    g.Box(42, 48, 20, 14, 0x2bea5e, 0x2bea5e);
                    CoverInk.Polygon(g, stackalloc float[] { 45, 1, 59, 1, 52, 12 }, white);
                    break;
                case "lcup":
                    // Keep the buffalo on green through the full turn, even beyond the cover.
                    g.Disc(52, 52, 50, 0x083626);
                    g.Disc(52, 52, 46, 0x0b6b3a);
                    if (hasLogo) Mark(g, logo, 52f, 52f, 74f);
                    else
                    {
                        CoverInk.Polygon(g, stackalloc float[] { 12, 29, 35, 41, 47, 38, 57, 38, 69, 41, 92, 29, 84, 47, 70, 50, 62, 74, 42, 74, 34, 50, 20, 47 }, 0xe4f1ea);
                        g.Box(42, 66, 20, 8, 0x2fd16b, 0x2fd16b);
                        g.Stroke(41, 49, 47, 53, 3, 0x083626); g.Stroke(63, 49, 57, 53, 3, 0x083626);
                    }
                    break;
                case "shield":
                    for (int y = 0; y < g.H; y++) for (int x = 0; x < g.W; x++)
                    {
                        float u = (x + .5f) / g.S - 52, v = (y + .5f) / g.S - 52;
                        float r = MathF.Sqrt(u * u + v * v);
                        if (r > 51.5f) continue;
                        float t = Clamp(.5f + (u + v) / 144f);
                        int ink = t < .45f ? Mix(white, 0x9aa5b7, t / .45f) : t < .6f ? Mix(0x9aa5b7, 0xeef3f9, (t - .45f) / .15f) : Mix(0xeef3f9, 0x7d889b, (t - .6f) / .4f);
                        g.Put(x, y, r > 48f ? 0x5f6a7c : ink, .5f + (51f - r) * scale);
                    }
                    g.Hoop(52, 52, 40, 2, 0x6c778a); g.Hoop(52, 52, 27, 2, 0x6c778a);
                    if (hasLogo) Mark(g, logo, 52, 52, 39);
                    else g.Hoop(52, 52, 15, 2, 0x6c778a);
                    for (int i = 0; i < 8; i++) g.Disc(52 + 32.5f * MathF.Cos(i * MathF.PI / 4f), 52 + 32.5f * MathF.Sin(i * MathF.PI / 4f), 3.4f, 0xff7a1a);
                    break;
                case "copa":
                    for (int i = 0; i < 18; i++)
                    {
                        float x = CoverInk.Noise(i + 5), y = CoverInk.Noise(i + 8);
                        g.Disc(4 + 96 * x, 26 + 48 * y, 1.8f + 2f * CoverInk.Noise(i + 2), i % 3 == 0 ? 0xe4082f : 0xffc23a);
                    }
                    break;
                case "sce":
                    CoverInk.Polygon(g, stackalloc float[] { 2, 27, 34, 27, 51, 52, 34, 77, 2, 77, 19, 52 }, 0x8f0716);
                    CoverInk.Polygon(g, stackalloc float[] { 102, 27, 70, 27, 53, 52, 70, 77, 102, 77, 85, 52 }, 0xffdc4a);
                    for (int i = 0; i < 8; i++)
                    {
                        float t = (i + .5f) * MathF.PI / 4f;
                        CoverInk.Star(g, 52 + 46 * MathF.Cos(t), 52 + 39 * MathF.Sin(t), 3, i, i % 2 == 0 ? 0xffc400 : white);
                    }
                    break;
                case "coppa":
                    for (int k = 0; k < 3; k++) for (int x = 0; x < g.W; x++)
                    {
                        float t = (x + .5f) / g.W, y = 52 + (k - 1) * 8 + MathF.Sin(3.78f * t + .25f * k - 2f) * 17f;
                        float half = 3.5f * MathF.Sin(t * MathF.PI);
                        CoverInk.Column(g, x, (y - half) * scale, (y + half) * scale, k == 0 ? 0x009246 : k == 1 ? 0xf2f4f6 : 0xce2b37);
                    }
                    break;
                case "sci":
                    for (int i = 0; i < 9; i++)
                    {
                        float x = i * 11.5f + 2, h = 62 - 7 * Math.Abs(i - 4);
                        int ink = (i & 1) == 0 ? 0x0a1a3c : 0xdcc38a;
                        g.Box(x, 52 - h * .5f, 8, h, ink, ink);
                        g.Box(x, 52 - h * .5f, 1.2f, h, white, white);
                    }
                    break;
                case "pokal":
                    for (int i = 0; i < 4; i++)
                    {
                        float y = 71f - i * 13f, r = 48f - i * 6.5f;
                        CoverInk.Arc(g, 52, y + 2.5f, r, 8, 6, 0x7d5a12);
                        CoverInk.Arc(g, 52, y, r, 8, 5.5f, 0xe9c468);
                        CoverInk.Arc(g, 52, y - 1.3f, r, 8, 1.8f, 0xfff0b8);
                    }
                    break;
                case "dsc":
                {
                    var letters = CoverInk.Flaps;
                    for (int i = 0; i < letters.Length; i++)
                    {
                        float x = i * 13f + .35f;
                        g.Box(x, 43, 12.3f, 18, 0x17140c, 0x17140c);
                        if (art != null) art.BoardWords(g, letters[i], x + 1, 52, 10.3f, 12.5f, 800, 0xf2dfae, 1);
                        else g.Box(x + 2, 46, 8.3f, 12, 0xd8b56a, 0x977138);
                        g.Box(x, 51.65f, 12.3f, .7f, 0, 0);
                    }
                    break;
                }
                default: return default;
            }
            return g.Done();
        }

        private static class CoverInk
        {
            internal static readonly string[] Flaps = { "S", "U", "P", "E", "R", "C", "U", "P" };

            internal static float Noise(int seed)
            {
                double value = Math.Sin(seed * 127.1 + 3.7) * 43758.5;
                return (float)(value - Math.Floor(value));
            }

            internal static void Shade(Canvas g, int a, int b)
            {
                float factor = 1f / (g.W * g.W + g.H * g.H);
                for (int y = 0; y < g.H; y++) for (int x = 0; x < g.W; x++)
                    g.Put(x, y, Mix(a, b, (x * g.W + y * g.H) * factor), 1f);
            }

            internal static void Column(Canvas g, int x, float top, float bottom, int ink)
            {
                for (int y = Math.Max(0, (int)top); y < g.H && y < bottom; y++)
                    g.Blend(x, y, ink, Math.Min(y + 1, bottom) - Math.Max(y, top));
            }

            // Clamp scans to the texture. Compute fractional coverage at both edges
            // instead of sampling every interior pixel of each polygon sixteen times.
            private static void Row(Canvas g, int y, float from, float to, int ink)
            {
                for (int x = Math.Max(0, (int)from); x < g.W && x < to; x++)
                    g.Blend(x, y, ink, Math.Min(x + 1, to) - Math.Max(x, from));
            }

            internal static void Polygon(Canvas g, ReadOnlySpan<float> path, int ink)
            {
                float top = g.H, bottom = 0;
                for (int i = 1; i < path.Length; i += 2)
                {
                    top = Math.Min(top, path[i] * g.S);
                    bottom = Math.Max(bottom, path[i] * g.S);
                }
                Span<float> cuts = stackalloc float[path.Length / 2];
                for (int y = Math.Max(0, (int)top); y < g.H && y < bottom; y++)
                {
                    float v = (y + .5f) / g.S;
                    int count = 0;
                    for (int a = 0, b = path.Length - 2; a < path.Length; b = a, a += 2)
                    {
                        float y0 = path[a + 1], y1 = path[b + 1];
                        if ((y0 > v) == (y1 > v)) continue;
                        float x = (path[a] + (path[b] - path[a]) * (v - y0) / (y1 - y0)) * g.S;
                        int j = count++;
                        while (j > 0 && cuts[j - 1] > x) { cuts[j] = cuts[j - 1]; j--; }
                        cuts[j] = x;
                    }
                    for (int i = 1; i < count; i += 2) Row(g, y, cuts[i - 1], cuts[i], ink);
                }
            }

            internal static void Slash(Canvas g, float x, float top, float bottom, float lean, float wide, int ink) =>
                Polygon(g, stackalloc float[] { x + lean, top, x + lean + wide, top, x + wide, bottom, x, bottom }, ink);

            internal static void Star(Canvas g, float x, float y, float radius, float turn, int ink)
            {
                Span<float> path = stackalloc float[20];
                for (int i = 0; i < 10; i++)
                {
                    float t = turn - MathF.PI / 2 + MathF.PI * i / 5, r = (i & 1) == 0 ? radius : radius * .45f;
                    path[i * 2] = x + r * MathF.Cos(t); path[i * 2 + 1] = y + r * MathF.Sin(t);
                }
                Polygon(g, path, ink);
            }

            internal static void Arc(Canvas g, float x, float y, float rx, float ry, float thickness, int ink, bool upper = false)
            {
                int n = rx < 25f ? 16 : rx < 130f ? 32 : 54;
                float lastX = x - rx, lastY = y;
                for (int i = 1; i <= (upper ? n : n * 2); i++)
                {
                    float t = MathF.PI * i / n, u = x - MathF.Cos(t) * rx, v = y - MathF.Sin(t) * ry;
                    g.Stroke(lastX, lastY, u, v, thickness, ink);
                    lastX = u; lastY = v;
                }
            }

            internal static void Octagon(Canvas g, float x, float y, float r, float thickness, int ink)
            {
                float a = r * .9238795f, b = r * .3826834f;
                ReadOnlySpan<float> path = stackalloc float[] { a, b, b, a, -b, a, -a, b, -a, -b, -b, -a, b, -a, a, -b };
                for (int i = 0; i < path.Length; i += 2)
                {
                    int next = (i + 2) % path.Length;
                    g.Stroke(x + path[i], y + path[i + 1], x + path[next], y + path[next + 1], thickness, ink);
                }
            }

            // Only two short spans per visible ring, including an antialiased inner edge.
            internal static void Rings(Canvas g, float x, float y, float pitch, float shift, float width, bool gold)
            {
                for (int j = 0; j < g.H; j++)
                {
                    float v = (j + .5f) / g.S - y, u = (j + .5f) / g.H;
                    int ink = !gold ? 0x71809b : u < .5f ? Mix(0xfff0b8, 0xc79a35, u * 2f) : Mix(0xc79a35, 0x7d5a12, u * 2f - 1f);
                    for (int i = 1; i <= 8; i++)
                    {
                        float r = pitch * i + shift, inside = r - width / 2, outside = r + width / 2;
                        if (outside <= Math.Abs(v)) continue;
                        float a = MathF.Sqrt(Math.Max(0, inside * inside - v * v));
                        float b = MathF.Sqrt(outside * outside - v * v);
                        Row(g, j, (x - b) * g.S, (x - a) * g.S, ink);
                        Row(g, j, (x + a) * g.S, (x + b) * g.S, ink);
                    }
                }
            }
        }
    }
}
