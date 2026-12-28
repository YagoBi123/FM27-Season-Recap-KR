using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>comp-mark-v1: a competition's logo from the user's graphics folder (CompMark.cs) where our drawn emblem stands: its own colours, its own shape. System only.</summary>
    internal sealed partial class BoardArt
    {
        // comp-mark-v1: the competition's own logo from the user's graphics folder, whole, at most `wide` across and high.
        private static void Mark(Canvas c, Picture logo, float cx, float cy, float wide)
        {
            float size = wide * c.S, step = Math.Max(logo.W, logo.H) / size, x0 = cx * c.S - logo.W / step / 2f, y0 = cy * c.S - logo.H / step / 2f;
            for (int y = Math.Max(0, (int)y0 - 1); y < c.H && y < y0 + size + 1f; y++) for (int x = Math.Max(0, (int)x0 - 1); x < c.W && x < x0 + size + 1f; x++)
            { var (rgb, a) = Area(logo, (x - x0) * step, (y - y0) * step, step); if (a > 0f) c.Blend(x, y, rgb, a); }
        }

        /// <summary>The logo in the middle of a w×h picture, whole and in its own shape. Flip: lowest row first, as the graphics card wants it.</summary>
        internal static byte[] Fit(Picture logo, int w, int h, bool flip)
        {
            var to = new byte[w * h * 4]; float step = Math.Max(logo.W / (float)w, logo.H / (float)h), x0 = (w - logo.W / step) / 2f, y0 = (h - logo.H / step) / 2f;
            for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) Write(to, ((flip ? h - 1 - y : y) * w + x) * 4, Area(logo, (x - x0) * step, (y - y0) * step, step));
            return to;
        }

        /// <summary>The mean of the step×step square from (x, y): a logo made four times smaller keeps its thin lines.</summary>
        internal static (int Rgb, float A) Area(Picture p, float x, float y, float step)
        {
            if (step < 1f) { x += step / 2f - .5f; y += step / 2f - .5f; step = 1f; }
            double r = 0, g = 0, b = 0, a = 0;
            for (int v = Math.Max(0, (int)MathF.Floor(y)); v < p.H && v < y + step; v++)
            {
                float tall = Math.Min(v + 1, y + step) - Math.Max(v, y); if (tall <= 0f) continue;
                for (int u = Math.Max(0, (int)MathF.Floor(x)); u < p.W && u < x + step; u++)
                {
                    float part = (Math.Min(u + 1, x + step) - Math.Max(u, x)) * tall; if (part <= 0f) continue;
                    int i = (v * p.W + u) * 4; double q = p.Rgba[i + 3] * part; r += p.Rgba[i] * q; g += p.Rgba[i + 1] * q; b += p.Rgba[i + 2] * q; a += q;
                }
            }
            return a <= 0 ? (0, 0f) : ((int)(r / a + .5) << 16 | (int)(g / a + .5) << 8 | (int)(b / a + .5), (float)Math.Min(1, a / (255 * step * step)));
        }

        private static void Write(byte[] to, int at, (int Rgb, float A) one) { to[at] = (byte)(one.Rgb >> 16); to[at + 1] = (byte)(one.Rgb >> 8); to[at + 2] = (byte)one.Rgb; to[at + 3] = (byte)(one.A * 255f + .5f); }

        // White round a logo with dark parts, dark round one that is all light; the logo's own colours are not touched.
        internal static Picture Rimmed(Picture p)
        {
            int left = p.W, top = p.H, right = -1, foot = -1, solid = 0, dark = 0;
            for (int y = 0; y < p.H; y++) for (int x = 0; x < p.W; x++)
            {
                int i = (y * p.W + x) * 4; if (p.Rgba[i + 3] < 24) continue;
                left = Math.Min(left, x); right = Math.Max(right, x); top = Math.Min(top, y); foot = Math.Max(foot, y);
                if (p.Rgba[i + 3] < 128) continue;
                solid++; if (p.Rgba[i] * .299f + p.Rgba[i + 1] * .587f + p.Rgba[i + 2] * .114f < 150f) dark++;
            }
            if (solid < 40) return default;   // an empty file is no logo
            int w = right - left + 1, h = foot - top + 1, rim = Math.Max(2, (int)MathF.Round(Math.Max(w, h) * .035f)), W = w + rim * 2, H = h + rim * 2, ink = dark * 12 > solid ? 0xffffff : 0x14141c;
            var to = new byte[W * H * 4]; var cover = new float[W * H]; var disc = new List<(int X, int Y, float K)>();
            for (int y = -rim; y <= rim; y++) for (int x = -rim; x <= rim; x++) { float k = rim + .5f - MathF.Sqrt(x * x + y * y); if (k > 0f) disc.Add((x, y, Math.Min(1f, k))); }
            for (int y = 0; y < h; y++) for (int x = 0; x < w; x++)
            {
                byte a = p.Rgba[((y + top) * p.W + x + left) * 4 + 3]; if (a == 0) continue;
                bool inside = a == 255 && x > 0 && y > 0 && x < w - 1 && y < h - 1 && Solid(x - 1, y) && Solid(x + 1, y) && Solid(x, y - 1) && Solid(x, y + 1);
                if (inside) { cover[(y + rim) * W + x + rim] = 1f; continue; }
                foreach (var (dx, dy, k) in disc) { int at = (y + rim + dy) * W + x + rim + dx; cover[at] = Math.Max(cover[at], k * a / 255f); }
            }
            for (int y = 0; y < H; y++) for (int x = 0; x < W; x++)
            {
                float under = cover[y * W + x], over = 0f; int rgb = 0, u = x - rim, v = y - rim;
                if (u >= 0 && v >= 0 && u < w && v < h) { int i = ((v + top) * p.W + u + left) * 4; over = p.Rgba[i + 3] / 255f; rgb = p.Rgba[i] << 16 | p.Rgba[i + 1] << 8 | p.Rgba[i + 2]; }
                float all = over + under * (1f - over); if (all <= 0f) continue;
                int Mix(int s) => (int)((((rgb >> s) & 255) * over + ((ink >> s) & 255) * under * (1f - over)) / all + .5f);
                Write(to, (y * W + x) * 4, (Mix(16) << 16 | Mix(8) << 8 | Mix(0), all));
            }
            return new Picture { W = W, H = H, Rgba = to };
            bool Solid(int x, int y) => p.Rgba[((y + top) * p.W + x + left) * 4 + 3] == 255;
        }
    }
}
