using System;
using UnityEngine;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // One reusable plate, portrait background and word per design. The two
        // documents may be torn down in either order and share F's digit lamps.
        private const int R3LampStart = 18, R3SlotCount = R3LampStart + 11;
        private static Texture2D[] _r3Textures;
        private static int _r3Failed;
        private static bool _r3BandOwner, _r3PortraitOwner;

        private static int R3Slot(string style) => style switch
        {
            "b" => 3, "c" => 6, "d" => 9, "e" => 12, "f" => 15, _ => 0
        };
        // 0..9 and the centre dash (10). Never bake while binding a score.
        private static Texture2D R3LampDigit(int digit) =>
            (uint)digit <= 10u ? _r3Textures?[R3LampStart + digit] : null;

        private static void ReleaseBandArtR3() { _r3BandOwner = false; ReleaseUnusedR3Art(); }
        private static void ReleasePortraitArtR3() { _r3PortraitOwner = false; ReleaseUnusedR3Art(); }
        private static void ReleaseUnusedR3Art()
        {
            if (_r3BandOwner || _r3PortraitOwner || _r3Textures == null) return;
            for (int i = 0; i < _r3Textures.Length; i++) DropBandTexture(ref _r3Textures[i]);
            _r3Textures = null;
            _r3Failed = 0;
        }

        private static Texture2D R3Art(string style, bool portrait) =>
            string.IsNullOrEmpty(style) || style == "g" ? null : _r3Textures?[R3Slot(style) + (portrait ? 1 : 0)];
        private static Texture2D R3Word(string style) =>
            string.IsNullOrEmpty(style) || style == "g" ? null : _r3Textures?[R3Slot(style) + 2];

        // UI thread only, from the existing build/re-skin queue. A deferred call
        // leaves the slot untouched. The two lookup helpers above never bake.
        private static void R3Prime(string style, bool portrait)
        {
            // G is solid UI geometry. Never borrow A's cache slot on a live switch.
            if (string.IsNullOrEmpty(style) || style == "g" || R3KickHold()) return;
            if (portrait) _r3PortraitOwner = true;
            else _r3BandOwner = true;
            _r3Textures ??= new Texture2D[R3SlotCount];
            int slot = R3Slot(style);
            if (portrait || style != "d") R3Upload(slot + (portrait ? 1 : 0));
            if (!portrait) R3Upload(slot + 2);
            if (style == "f")
                for (int i = R3LampStart; i < R3SlotCount; i++) R3Upload(i);
        }

        private static void R3Upload(int slot)
        {
            if ((_r3Failed & (1 << slot)) != 0 || _r3Textures[slot] != null) return;
            Texture2D tex = null;
            try
            {
                int look = slot / 3, kind = slot % 3;
                var raster = slot >= R3LampStart ? R3Raster.Lamp(slot - R3LampStart) :
                    kind == 2 ? R3Raster.Word(look) : R3Raster.Plate(look, kind == 1);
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
                if (look >= 3) return SetPlate(look, portrait);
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

            private void Oval(Color32 ink, float cx, float cy, float rx, float ry)
            {
                for (int y = Math.Max(0, (int)(cy - ry)); y < cy + ry && y < Height; y++)
                {
                    float t = (y + .5f - cy) / ry;
                    float half = rx * (float)Math.Sqrt(Math.Max(0, 1f - t * t));
                    SpanRow(y, cx - half, cx + half, ink);
                }
            }

            private static R3Raster SetPlate(int look, bool portrait)
            {
                if (portrait)
                {
                    var art = new R3Raster(150, 132, Ink(look == 3 ? 0x063831 : look == 4 ? 0xe9ceaa : 0x101514));
                    if (look == 3)
                    {
                        art.Polygon(Ink(0x0e594d), 0,0, 150,0, 150,30, 0,120);
                        art.Polygon(Ink(0x83f4cf), 0,0, 52,0, 0,31);
                    }
                    else if (look == 4)
                    {
                        art.Polygon(Ink(0xa22a1b), 0,0, 8,0, 8,132, 0,132);
                        art.Polygon(Ink(0x7c251b), 11,0, 13,0, 13,132, 11,132);
                    }
                    else
                    {
                        var bulb = Ink(0xffbb48);
                        for (int i = 6; i < 150; i += 10)
                        {
                            art.Oval(bulb, i, 6, 2, 2);
                            art.Oval(bulb, i, 126, 2, 2);
                        }
                    }
                    return art;
                }
                if (look == 4)
                {
                    // Muted paper and a red minute stamp. Rules stay crisp in
                    // UI Toolkit and leave the natural score width adjustable.
                    var paper = Ink(0xebd4b3);
                    var edition = new R3Raster(592, 126, paper);
                    edition.Polygon(Ink(0xa52b1b), 0,0, 126,0, 126,126, 0,126);
                    for (int x = 12; x < 126; x += 101)
                        edition.Polygon(paper, x,91, x+2,95, x+6,97, x+2,99,
                            x,103, x-2,99, x-6,97, x-2,95);
                    return edition;
                }
                // F's fixed metalwork and unlit panel, never a row of UI nodes.
                var board = new R3Raster(446, 122, Ink(0x1e2424));
                board.Polygon(Ink(0x485049), 10,7, 279,7, 279,67, 10,67);
                board.Polygon(Ink(0x0c0e0d), 11,8, 278,8, 278,66, 11,66);
                board.Polygon(Ink(0x485049), 284,73, 285,73, 285,114, 284,114);
                var bolt = Ink(0x85877e);
                for (int x = 5; x < 446; x += 436)
                {
                    board.Oval(bolt, x, 5, 2, 2);
                    board.Oval(bolt, x, 117, 2, 2);
                }
                return board;
            }

            // Green touchline tab and ball in one pre-baked wordmark.
            private static R3Raster Touchline()
            {
                var mint = Ink(0x83f4cf);
                var ink = Ink(0x052e29);
                var a = new R3Raster(352, 136, Ink(0x83f4cf, 0));
                a.Oval(mint, 68, 68, 68, 68);
                a.Oval(mint, 284, 68, 68, 68);
                a.Polygon(mint, 68,0, 284,0, 284,136, 68,136);
                a.Oval(ink, 64, 68, 36, 36);
                a.Oval(mint, 64, 68, 31, 31);
                a.Polygon(ink, 64,53, 79,64, 73,81, 55,81, 49,64);
                a.Polygon(ink, 48,35, 64,41, 80,35, 67,46, 66,55, 62,55, 61,46);
                a.Polygon(ink, 28,61, 38,55, 53,62, 51,66, 39,60, 33,65);
                a.Polygon(ink, 100,61, 90,55, 75,62, 77,66, 89,60, 95,65);
                a.Polygon(ink, 44,96, 54,78, 58,81, 53,91, 62,100);
                a.Polygon(ink, 84,96, 74,78, 70,81, 75,91, 66,100);
                for (int x = 142; x <= 197; x += 55)
                {
                    a.Oval(ink, x, 68, 26, 28);
                    a.Oval(mint, x, 68, 10, 15);
                }
                a.Polygon(mint, 147,55, 169,55, 169,66, 147,66);
                a.Polygon(ink, 143,65, 168,65, 168,85, 154,85, 154,76, 143,76);
                a.Polygon(ink, 240,41, 259,41, 279,95, 261,95, 258,85, 240,85, 237,95, 220,95);
                a.Polygon(mint, 249,55, 254,74, 244,74);
                a.Polygon(ink, 282,41, 298,41, 298,81, 322,81, 322,95, 282,95);
                return a;
            }

            // Draw only the four display letters. The match data keeps the
            // existing panel font, independent of any installed serif fonts.
            private static R3Raster ExtraEdition()
            {
                var ink = Ink(0x271e18);
                var clear = Ink(0x271e18, 0);
                var a = new R3Raster(360, 100, clear);
                for (int x = 49; x <= 144; x += 95)
                {
                    a.Oval(ink, x, 50, 47, 48);
                    a.Oval(clear, x, 50, 25, 44);
                }
                a.Polygon(clear, 56,1, 96,1, 96,59, 72,59, 72,16);
                a.Polygon(ink, 59,7, 78,11, 85,3, 88,3, 88,35, 85,35, 78,22, 69,14);
                a.Polygon(ink, 52,53, 99,53, 99,56, 91,58, 91,88, 73,93, 73,58, 52,56);
                a.Polygon(ink, 180,96, 180,93, 190,90, 227,2, 233,2, 271,91, 280,93, 280,96,
                    234,96, 234,93, 247,91, 238,68, 205,68, 196,90, 210,93, 210,96);
                a.Polygon(clear, 221,27, 236,63, 207,63);
                a.Polygon(ink, 272,4, 324,4, 324,7, 307,9, 307,91, 332,91, 345,83, 356,64,
                    359,64, 354,96, 272,96, 272,93, 285,91, 285,9, 272,7);
                return a;
            }

            // Nine row masks per glyph. 0..9, dash, G, O, A, L.
            private static readonly byte[] LampRows =
            {
                30,51,51,51,51,51,51,51,30,  12,28,44,12,12,12,12,12,63,
                30,51, 3, 3, 6,12,24,48,63,  30,51, 3, 3,14, 3, 3,51,30,
                 6,14,30,54,54,63, 6, 6, 6,  63,48,48,48,62, 3, 3,51,30,
                14,24,48,48,62,51,51,51,30,  63, 3, 3, 6, 6,12,12,24,24,
                30,51,51,51,30,51,51,51,30,  30,51,51,51,31, 3, 3, 6,28,
                 0, 0, 0, 0,15, 0, 0, 0, 0,
                62,99,96,96,111,99,99,99,62, 62,99,99,99,99,99,99,99,62,
                28,54,99,99,99,127,99,99,99, 96,96,96,96,96,96,96,96,127
            };

            internal static R3Raster Lamp(int digit)
            {
                bool word = digit < 0;
                int cols = word ? 7 : digit == 10 ? 4 : 6;
                var a = new R3Raster((word ? 34 : cols) * 8, 72, Ink(0x0c0e0d));
                var lit = Ink(word ? 0xffbb48 : 0xffe7b4);
                var off = Ink(0x302b1d);
                for (int k = 0; k < (word ? 4 : 1); k++)
                for (int y = 0; y < 9; y++)
                {
                    int row = LampRows[(word ? 11 + k : digit) * 9 + y];
                    for (int x = 0; x < cols; x++)
                        a.Oval((row & (1 << (cols - x - 1))) != 0 ? lit : off,
                            k * 72 + x * 8 + 4, y * 8 + 4, 3.2f, 3.2f);
                }
                return a;
            }

            internal static R3Raster Word(int look)
            {
                if (look == 3) return Touchline();
                if (look == 4) return ExtraEdition();
                if (look == 5) return Lamp(-1);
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
