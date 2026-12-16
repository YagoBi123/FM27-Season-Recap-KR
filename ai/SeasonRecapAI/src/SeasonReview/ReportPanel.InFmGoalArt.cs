using System;
using UnityEngine;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // Owned by the plug-in, never by a goal document. Nine immutable slots at
        // most (one plate, portrait background and word per design). No player data.
        private static Texture2D[] _r3Textures;
        private static int _r3Failed;

        private static int R3Slot(string style) => style == "b" ? 3 : style == "c" ? 6 : 0;
        private static Texture2D R3Art(string style, bool portrait) =>
            string.IsNullOrEmpty(style) ? null : _r3Textures?[R3Slot(style) + (portrait ? 1 : 0)];
        private static Texture2D R3Word(string style) =>
            string.IsNullOrEmpty(style) ? null : _r3Textures?[R3Slot(style) + 2];

        // UI thread only, from the existing build/re-skin queue. A deferred call
        // leaves the slot untouched. The two lookup helpers above never bake.
        private static void R3Prime(string style, bool portrait)
        {
            if (string.IsNullOrEmpty(style) || R3KickHold()) return;
            _r3Textures ??= new Texture2D[9];
            int slot = R3Slot(style);
            R3Upload(slot + (portrait ? 1 : 0));
            if (!portrait) R3Upload(slot + 2);
        }

        private static void R3Upload(int slot)
        {
            if ((_r3Failed & (1 << slot)) != 0 || _r3Textures[slot] != null) return;
            Texture2D tex = null;
            try
            {
                int look = slot / 3, kind = slot % 3;
                var raster = kind == 2 ? R3Raster.Word(look) : R3Raster.Plate(look, kind == 1);
                tex = new Texture2D(raster.Width, raster.Height, TextureFormat.RGBA32, false);
                tex.hideFlags = HideFlags.HideAndDontSave;
                tex.wrapMode = TextureWrapMode.Clamp;
                tex.filterMode = FilterMode.Bilinear;
                tex.SetPixels32(raster.Pixels);
                tex.Apply(false, true);
                _r3Textures[slot] = tex;
            }
            catch (Exception)
            {
                // Leave the existing text/solid colour fallback. Do not retry a
                // failing allocation on each goal or on every deferred UI update.
                _r3Failed |= 1 << slot;
                try { if (tex != null) UnityEngine.Object.Destroy(tex); } catch (Exception) { }
            }
        }

        // Scan-convert the original artwork once. Coordinates are top-left design
        // units. Only the horizontal edge pixels and small halftone dots need blending.
        private sealed class R3Raster
        {
            internal readonly int Width, Height;
            internal readonly Color32[] Pixels;
            private readonly float _sx, _sy, _dx;

            private R3Raster(int w, int h, Color32 paper, float sx = 1, float sy = 1, float dx = 0)
            {
                Width = w;
                Height = h;
                _sx = sx;
                _sy = sy;
                _dx = dx;
                Pixels = new Color32[w * h];
                Array.Fill(Pixels, paper);
            }

            private static Color32 Ink(int rgb, byte a = 255) =>
                new Color32((byte)((rgb >> 16) & 255), (byte)((rgb >> 8) & 255), (byte)(rgb & 255), a);

            private static Color32 Mix(Color32 p, Color32 q, float t) =>
                new Color32((byte)(p.r + (q.r - p.r) * t + .5f), (byte)(p.g + (q.g - p.g) * t + .5f),
                    (byte)(p.b + (q.b - p.b) * t + .5f), (byte)(p.a + (q.a - p.a) * t + .5f));

            private void SpanRow(int y, float left, float right, Color32 ink, float opacity = 1)
            {
                left = Math.Max(0f, left);
                right = Math.Min(Width, right);
                if (left >= right) return;
                int row = (Height - 1 - y) * Width;
                int start = (int)left, end = (int)right;
                if (opacity == 1 && start < end)
                {
                    if (start < left)
                    {
                        Pixels[row + start] = Mix(Pixels[row + start], ink, start + 1 - left);
                        start++;
                    }
                    if (start < end) Array.Fill(Pixels, ink, row + start, end - start);
                    start = end;
                }
                for (int x = start; x < right; x++)
                {
                    float cover = Math.Min(right, x + 1f) - Math.Max(left, x);
                    Pixels[row + x] = Mix(Pixels[row + x], ink, opacity * cover);
                }
            }

            private void Polygon(Color32 ink, params int[] xy)
            {
                Span<float> edges = stackalloc float[16];
                for (int y = 0; y < Height; y++)
                {
                    float scan = (y + .5f) / _sy;
                    int count = 0;
                    for (int j = xy.Length - 2, i = 0; i < xy.Length; j = i, i += 2)
                    {
                        float y0 = xy[j + 1], y1 = xy[i + 1];
                        if ((scan < y0) == (scan < y1)) continue;
                        float x = _dx + _sx * (xy[j] + (xy[i] - xy[j]) * (scan - y0) / (y1 - y0));
                        int k = count++;
                        while (k > 0 && edges[k - 1] > x) { edges[k] = edges[k - 1]; k--; }
                        edges[k] = x;
                    }
                    for (int i = 1; i < count; i += 2) SpanRow(y, edges[i - 1], edges[i], ink);
                }
            }

            private void Dots(int look)
            {
                var ink = Ink(look == 1 ? 0x021e39 : 0xffffff);
                for (int j = 0; j < 11; j++)
                for (int i = 0; i < 22; i++)
                {
                    float size = (i + j * 2) % 4 == 0 ? 3f : 1.6f;
                    float x = _dx + _sx * (i * 12 + (look == 1 ? 530 : look == 2 ? 2 : 0));
                    float top = _sy * (j * 12 + 74), bottom = top + _sy * size;
                    for (int y = (int)top; y < bottom && y < Height; y++)
                        SpanRow(y, x, x + _sx * size, ink, .27f * (Math.Min(bottom, y + 1f) - Math.Max(top, y)));
                }
            }

            internal static R3Raster Plate(int look, bool portrait)
            {
                // Same 800 x 220 artwork as the preview, including the enlarged
                // left crop behind the scorer portrait. Both card modes share it.
                int bg = look switch
                {
                    1 => portrait ? 0xf9fbfc : 0xf5fbf7,
                    2 => portrait ? 0x1b1839 : 0x211e47,
                    _ => portrait ? 0x101e33 : 0x11263e
                };
                var paper = Ink(bg);
                var a = portrait
                    ? new R3Raster(150, 132, paper, 150f * (look == 1 ? 3.37f : 4f) / 800f, 132f / 220f,
                        -150f * (look == 1 ? .08f : look == 2 ? .17f : .21f))
                    : new R3Raster(640, 176, paper, .8f, .8f);
                if (look == 1)
                {
                    a.Polygon(Ink(0xc6eae3), 360,220, 580,0, 790,0, 580,220);
                    a.Polygon(Ink(0x0aa48e), 491,220, 711,0, 800,0, 800,220);
                    a.Polygon(Ink(0x0b5a62), 624,220, 800,44, 800,220);
                    a.Polygon(Ink(0x102a45), 0,0, 184,0, 126,220, 0,220);
                    a.Polygon(Ink(0x84edce), 0,0, 150,0, 92,220, 0,220);
                    a.Polygon(Ink(0xf8fdfb), 557,220, 777,0, 792,0, 572,220);
                }
                else if (look == 2)
                {
                    a.Polygon(Ink(0x413784), 0,0, 341,0, 124,220, 0,220);
                    a.Polygon(Ink(0x6550cf), 0,0, 256,0, 42,220, 0,220);
                    a.Polygon(Ink(0xbcaaff), 0,0, 197,0, 0,191);
                    a.Polygon(Ink(0xc9fb65), 0,0, 118,0, 0,114);
                    a.Polygon(Ink(0xc9fb65), 656,220, 800,76, 800,220);
                    var stripe = Mix(paper, Ink(0x7756dc), .26f);
                    a.Polygon(stripe, 283,220, 503,0, 605,0, 385,220);
                    a.Polygon(stripe, 452,220, 672,0, 747,0, 527,220);
                }
                else
                {
                    a.Polygon(Ink(0x690e2e), 0,0, 281,0, 182,220, 0,220);
                    a.Polygon(Ink(0x9d173b), 0,0, 209,0, 109,220, 0,220);
                    a.Polygon(Ink(0xbe2746), 0,0, 100,0, 0,220);
                    a.Polygon(Ink(0xffc33f), 224,0, 252,0, 152,220, 124,220);
                    a.Polygon(Ink(0xffc33f), 758,0, 780,0, 680,220, 658,220);
                    a.Polygon(Ink(0xac1a3f), 259,0, 268,0, 168,220, 159,220);
                    a.Polygon(Ink(0xac1a3f), 780,0, 800,0, 800,220, 680,220);
                    a.Polygon(Mix(paper, Ink(0xfac251), .45f), 738,0, 742,0, 642,220, 638,220);
                    var stripe = Mix(paper, Ink(0x34516d), .36f);
                    a.Polygon(stripe, 688,0, 726,0, 626,220, 588,220);
                    a.Polygon(stripe, 568,0, 674,0, 574,220, 468,220);
                }
                a.Dots(look);
                return a;
            }

            internal static R3Raster Word(int look)
            {
                int rgb = look == 1 ? 0x0d2940 : look == 2 ? 0xccfc65 : 0xffffff;
                var ink = Ink(rgb);
                var clear = Ink(rgb, 0); // Keep the same RGB at the anti-aliased edges.
                var a = new R3Raster(411, 94, clear);
                a.Polygon(ink, 31,2, 108,2, 103,24, 44,24, 34,70, 67,70, 70,57, 51,57, 55,39,
                    99,39, 90,80, 75,92, 3,92, 20,15);
                a.Polygon(ink, 129,2, 204,2, 187,80, 173,92, 98,92, 115,14);
                a.Polygon(clear, 139,24, 129,70, 162,70, 172,24);
                a.Polygon(ink, 241,2, 280,2, 286,92, 258,92, 257,77, 224,77, 216,92, 190,92);
                a.Polygon(clear, 251,25, 234,57, 256,57, 255,25);
                a.Polygon(ink, 313,2, 342,2, 327,69, 361,69, 356,92, 293,92);
                a.Polygon(ink, 382,2, 410,2, 392,63, 372,63);
                a.Polygon(ink, 370,71, 393,71, 388,92, 365,92);
                return a;
            }
        }
    }
}
