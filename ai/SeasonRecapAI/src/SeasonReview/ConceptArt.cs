using System;

namespace SeasonReview
{
    // ovt-v1 (jacob 12-22 picked all five concept themes, 12-23 four more): the drawn parts of the in-FM player board.
    // Plain bytes only (System), so it can be drawn and looked at without FM. Rows run top to bottom, RGBA.
    internal static class ConceptArt
    {
        internal const int HeadW = 840, HeadH = 84, BodyW = 420, BodyH = 256;

        // Above this a shirt is pale (white, yellow, sky): dark lettering and dark thread.
        internal const double PaleClub = .32;

        internal static bool Known(string id) => id is "manga" or "arcade" or "depart" or "najeon" or "jersey" or "alley" or "snack" or "bill" or "groovy"
            or "crst" or "hanji" or "pure" or "dlab" or "metro"
            or "isle" or "nova" or "fcut" || CompArt.Of(id) != null;
        // The looks that are cut from the shirt: 유니폼, 엠블럼 and 잉글랜드 중계.
        internal static bool OfClub(string id) => id is "jersey" or "crst" or "isle";

        // 엠블럼: the club colour, taken down until white letters read on it at 6 to 1; a pale one stays and takes dark letters.
        internal static bool Pale(int club) => Lum(club) > .35;
        internal static int Badge(int club)
        {
            if (Pale(club)) return club;
            int c = club;
            for (int i = 1; i <= 20 && Contrast(c, 0xffffff) < 6; i++) c = Mix(club, 0, i * .05);
            return c;
        }

        // The header band. club = 0xRRGGBB, the shirt itself (jersey only).
        internal static byte[] Header(string id, int club)
        {
            var px = new Canvas(HeadW, HeadH);
            if (CompArt.Of(id) is { } comp)                    // a flat band, its pattern at the right end under the clock's side, the line of its colours below
            {
                px.Rect(0, 0, HeadW, HeadH, comp.Head, 1);
                for (int y = 0; y < HeadH - 6; y++) for (int x = 0; x < 330; x++) px.Rect(HeadW - 330 + x, y, 1, 1, comp.At(x, y, 1, 330, HeadH - 6), .55 * Math.Min(1, x / 150.0));
                for (int x = 0; x < HeadW; x++) px.Rect(x, HeadH - 6, 1, 6, comp.RuleAt(x, HeadW), 1);
                return px.Data;
            }
            switch (id)
            {
                case "manga":
                    for (int y = 0; y < HeadH; y++)
                        for (int x = 0; x < HeadW; x++)
                        {
                            double turn = Math.Atan2(y - 46, x - 252) * 180 / Math.PI + 360;
                            px.Set(x, y, Mix(0xe6202e, 0xc90f22, Wave(turn, 9)));
                        }
                    for (int row = 0; row < 8; row++)          // halftone, growing towards the right edge
                        for (int col = 0; col < 30; col++)
                        {
                            double x = 500 + col * 12 + (row & 1) * 6, y = 6 + row * 11;
                            px.Disc(x, y, 4.6 * (x - 480) / 360, 0xff6a5e, .75);
                        }
                    break;
                case "arcade":
                    for (int y = 0; y < HeadH; y++)
                        for (int x = 0; x < HeadW; x++) px.Set(x, y, (y / 4 & 1) == 0 ? 0x1f1e86 : 0x191872);
                    for (int i = 0; i < 34; i++)               // square stars, always the same places
                    {
                        int x = 380 + (i * 137) % 440 / 4 * 4, y = (i * 53) % 72 / 4 * 4;
                        px.Rect(x, y, 4, 4, i % 3 == 0 ? 0x2ee6ff : 0x4b49d8, 1);
                    }
                    break;
                case "depart":
                    px.Rect(0, 0, HeadW, HeadH, 0xffc61a, 1);
                    for (int x = 560; x < 720; x += 22)        // chevrons pointing at the clock
                        for (int k = 0; k < 26; k++)
                        {
                            px.Rect(x + k / 2, 16 + k, 7, 1, 0xe5a800, (x - 540) / 200.0);
                            px.Rect(x + k / 2, 67 - k, 7, 1, 0xe5a800, (x - 540) / 200.0);
                        }
                    break;
                case "najeon":
                    for (int y = 0; y < HeadH; y++)
                        for (int x = 0; x < HeadW; x++)
                        {
                            double near = Math.Sqrt(Math.Pow((x - 170) / 760.0, 2) + Math.Pow(y / 134.0, 2));
                            px.Set(x, y, Mix(0x5a1f18, 0x240d0c, Math.Min(1, near)));
                        }
                    px.Branch(470, 96, 560, 30, 690, 22);
                    px.Flower(548, 38, 13, .2); px.Flower(606, 24, 15, .9); px.Flower(664, 30, 12, .5);
                    px.Leaf(580, 48, .7); px.Leaf(632, 44, .9);
                    break;
                case "jersey":
                    for (int y = 0; y < HeadH; y++)
                        for (int x = 0; x < HeadW; x++)
                            px.Set(x, y, Mix(club, 0x000000, ((x + y) % 6 < 3 ? .0 : .10) + (x % 70 < 34 ? 0 : .10)));
                    int thread = Lum(club) > PaleClub ? 0x3a2a22 : 0xfff1d2;
                    for (int x = 4; x < HeadW; x += 22)
                    {
                        px.Rect(x, 7, 13, 3, thread, .85);
                        px.Rect(x, HeadH - 11, 13, 3, thread, .85);
                    }
                    break;
                case "alley":
                    Bricks(px, HeadW, HeadH, 78, 21);
                    for (int x = 0; x < HeadW; x++)            // one pink tube along the foot, its light on the wall
                        for (int y = 40; y < HeadH; y++)
                        {
                            double off = Math.Abs(y - 73);
                            px.Rect(x, y, 1, 1, 0xff2d8c, .42 * Math.Max(0, 1 - off / 30));
                            if (off < 4) px.Rect(x, y, 1, 1, off < 1.5 ? 0xffffff : 0xff5fab, 1);
                        }
                    break;
                case "snack":
                    px.Rect(0, 0, HeadW, HeadH, 0xc3170f, 1);
                    for (int i = 0; i < 5; i++)                // plates stacked up, counted from the clock side
                    {
                        double x = 660 - i * 44;
                        px.Disc(x, 42, 19, 0xffe75e, 1 - i * .17); px.Disc(x, 42, 14, 0xc3170f, 1); px.Disc(x, 42, 11, 0xffe75e, .85 - i * .15);
                    }
                    break;
                case "bill":
                    px.Rect(0, 0, HeadW, HeadH, 0xf4f1e8, 1);
                    for (int x = 500, i = 0; x < 660; i++)     // the barcode
                    {
                        int w = 2 + i * 7 % 5;
                        px.Rect(x, 20, w, 44, 0x161616, 1);
                        x += w + 2 + i * 5 % 4;
                    }
                    break;
                case "groovy":
                    px.Rect(0, 0, HeadW, HeadH, 0x4a1d0c, 1);
                    foreach (var (r, c) in new[] { (104, 0xf0a51f), (88, 0x4a1d0c), (83, 0xd9501e), (67, 0x4a1d0c), (62, 0xfff1cf), (46, 0x4a1d0c), (41, 0x1f6f6b) })
                        px.Disc(570, HeadH + 14, r, c, 1);
                    break;
                case "crst":                                   // one large badge behind the title, only its lines
                {
                    int ground = Badge(club), line = Pale(club) ? Mix(ground, 0, .1) : Mix(ground, 0xffffff, .15);
                    px.Rect(0, 0, HeadW, HeadH, Pale(club) ? Mix(ground, 0, .1) : Mix(ground, 0, .28), 1);
                    px.Shield(560, 40, 150, 9, line); px.Shield(560, 40, 112, 5, line); px.Shield(560, 40, 66, 5, line);
                    break;
                }
                case "hanji":                                  // one stroke of the brush under the title, and the red seal
                    Paper(px, HeadW, HeadH);
                    px.Stroke(20, 73, 690, 9, 0x17130f);
                    break;
                case "pure": px.Rect(0, 0, HeadW, HeadH, 0xffffff, 1); break;
                case "dlab":                                   // a heat map that runs out towards the clock
                    px.Rect(0, 0, HeadW, HeadH, 0x1c0e2f, 1);
                    for (int row = 0; row < 3; row++)
                        for (int col = 0; col < 12; col++)
                            px.Rect(410 + col * 28, row * 28 + 1, 26, 26, Mix(0x1c0e2f, 0xf7478f, .05 + ((col * 7 + row * 11 + col * row) % 10) * .055), 1);
                    break;
                case "metro":
                    px.Rect(0, 0, HeadW, HeadH, 0x1f4fd8, 1);
                    px.Rect(400, 38, 290, 8, 0xffffff, 1);
                    for (int i = 0; i < 4; i++) { px.Disc(420 + i * 78, 42, 14, 0xffffff, 1); px.Disc(420 + i * 78, 42, 8, 0x1f4fd8, 1); }
                    break;
                case "isle":                                   // the club's strip with its slanted pieces
                {
                    int strip = Badge(club), lit = Mix(strip, Pale(club) ? 0 : 0xffffff, Pale(club) ? .12 : .16);
                    px.Rect(0, 0, HeadW, HeadH, strip, 1); px.Bolt(-60, -10, 1.1, lit, 1); px.Bolt(260, -46, 1.35, lit, .8); px.Bolt(470, 8, 1.1, lit, .7);
                    px.Rect(0, HeadH - 5, HeadW, 5, 0x37003c, 1);
                    break;
                }
                case "nova":                                   // deep blue, star-shaped lines of light at the end, a rainbow along the top
                    for (int x = 0; x < HeadW; x++) px.Rect(x, 0, 1, HeadH, Mix(0x0b0aa8, 0x07077c, Math.Abs(x - HeadW * .7) / HeadW), 1);
                    for (int i = 0; i < Light.Length; i++) px.Star(HeadW - 20, HeadH + 40, 190 - i * 9, 6, i is >= 4 and <= 9 ? 3 : 2, Light[i]);
                    for (int x = 0; x < HeadW; x++) { double u = x / (double)HeadW * 3.999; px.Rect(x, 0, 1, 5, Mix(Bow[(int)u], Bow[(int)u + 1], u - (int)u), 1); }
                    break;
                case "fcut":                                   // black bar, purple light at the end, green line below
                    px.Rect(0, 0, HeadW, HeadH, 0x12141c, 1);
                    for (int x = 0; x < 330; x++) px.Rect(HeadW - 330 + x, 0, 1, HeadH, Mix(0x12141c, 0x5a2fb0, x / 330.0 * .8), 1);
                    for (int i = 0; i < 22; i++) { double at = HeadW - 20 - i * 53 % 300, y = 8 + i * 29 % 66; for (int k = 0; k < 12 + i % 5 * 5; k++) px.Disc(at + k, y - k * .35, 1.1, i % 4 == 0 ? 0xffffff : 0xb79dff, .8 * (at - HeadW + 330) / 330); }
                    px.Rect(0, HeadH - 5, HeadW, 5, 0x1fe06c, 1);
                    break;
            }
            return px.Data;
        }

        // The sheet behind the rows. Null = a flat colour is right for this concept.
        internal static byte[] Body(string id)
        {
            var px = new Canvas(BodyW, BodyH);
            switch (id)
            {
                case "arcade":
                    for (int y = 0; y < BodyH; y++) px.Rect(0, y, BodyW, 1, (y & 1) == 0 ? 0x100f45 : 0x0c0b38, 1);
                    return px.Data;
                case "najeon":
                    for (int y = 0; y < BodyH; y++)
                        for (int x = 0; x < BodyW; x++)
                        {
                            double near = Math.Sqrt(Math.Pow((x - 330) / 420.0, 2) + Math.Pow((y - 20) / 300.0, 2));
                            px.Set(x, y, Mix(0x2b1210, 0x140a0a, Math.Min(1, near)));
                        }
                    return px.Data;
                case "jersey":
                    for (int y = 0; y < BodyH; y++)
                        for (int x = 0; x < BodyW; x++) px.Set(x, y, x % 42 < 2 ? 0xeadfc6 : (x + y) % 4 < 2 ? 0xfdf7ea : 0xf8f0df);
                    return px.Data;
                case "alley":
                    Bricks(px, BodyW, BodyH, 60, 16);
                    return px.Data;
                case "bill":                                   // thermal paper, a little darker where it curls
                    for (int x = 0; x < BodyW; x++) px.Rect(x, 0, 1, BodyH, Mix(0xf4f1e8, 0xdfdacd, Math.Max(0, Math.Abs(x - BodyW / 2.0) - 190) / 20), 1);
                    return px.Data;
                case "hanji": Paper(px, BodyW, BodyH); return px.Data;
                default: return null;
            }
        }

        private static readonly int[] Light = { 0x5a49c8, 0xc9b8ff, 0x6a35d8, 0xb79dff, 0xff3f8e, 0xffce54, 0x8dff7a, 0x45ffd2, 0x35d5ff, 0x2f8dff, 0x1e55f0, 0x1536b8 };
        private static readonly int[] Bow = { 0xff7a4a, 0xffd84a, 0x37e6a4, 0x27d8ff, 0x4b6bff };

        // Korean paper: a warm ground with a few long fibres, always in the same places.
        private static void Paper(Canvas px, int w, int h)
        {
            px.Rect(0, 0, w, h, 0xefe6d2, 1);
            for (int i = 0; i < w * h / 1100; i++)
            {
                double x = i * 7919 % w, y = i * 104729 % h, turn = i * 2.4;
                for (int k = 0; k < 16; k++) { px.Disc(x, y, .55, (i & 1) == 0 ? 0xcdbf9f : 0xfbf5e6, .5); x += Math.Cos(turn); y += Math.Sin(turn); turn += .07; }
            }
        }

        private static void Bricks(Canvas px, int w, int h, int bw, int bh)
        {
            px.Rect(0, 0, w, h, 0x120d19, 1);
            for (int row = 0; row * bh < h; row++)
                for (int col = -1; col * bw < w; col++)
                    px.Rect(col * bw + (row & 1) * bw / 2 + 1, row * bh + 1, bw - 2, bh - 2, new[] { 0x1b1424, 0x1e1628, 0x191221, 0x20182b }[(row * 7 + col * 5 + 5) & 3], 1);
        }

        private static double Wave(double value, double step) => value / step % 2 < 1 ? 0 : 1;

        internal static int Mix(int a, int b, double t)
        {
            t = Math.Clamp(t, 0, 1);
            int Part(int shift) => (int)Math.Round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t);
            return Part(16) << 16 | Part(8) << 8 | Part(0);
        }

        internal static double Lum(int rgb)
        {
            double Part(int shift)
            {
                double c = ((rgb >> shift) & 255) / 255.0;
                return c <= .03928 ? c / 12.92 : Math.Pow((c + .055) / 1.055, 2.4);
            }
            return .2126 * Part(16) + .7152 * Part(8) + .0722 * Part(0);
        }

        internal static double Contrast(int a, int b)
        {
            double x = Lum(a), y = Lum(b);
            return (Math.Max(x, y) + .05) / (Math.Min(x, y) + .05);
        }

        // A kit colour that can carry cream lettering and stand on cream cloth: darken until both read.
        internal static int Cloth(int club)
        {
            int c = club;
            for (int i = 1; i <= 20 && Contrast(c, 0xf6ecd8) < 4.8; i++) c = Mix(club, 0x14100e, i * .05);
            return c;
        }

        private sealed class Canvas
        {
            internal readonly byte[] Data;
            private readonly int _w, _h;
            internal Canvas(int w, int h) { _w = w; _h = h; Data = new byte[w * h * 4]; }

            internal void Set(int x, int y, int rgb)
            {
                int o = (y * _w + x) * 4;
                Data[o] = (byte)(rgb >> 16); Data[o + 1] = (byte)(rgb >> 8); Data[o + 2] = (byte)rgb; Data[o + 3] = 255;
            }

            private void Blend(int x, int y, int rgb, double a)
            {
                if (x < 0 || y < 0 || x >= _w || y >= _h || a <= 0) return;
                int o = (y * _w + x) * 4;
                Set(x, y, Mix(Data[o] << 16 | Data[o + 1] << 8 | Data[o + 2], rgb, a));
            }

            internal void Rect(int x, int y, int w, int h, int rgb, double a)
            {
                for (int j = y; j < y + h; j++) for (int i = x; i < x + w; i++) Blend(i, j, rgb, a);
            }

            internal void Disc(double x, double y, double r, int rgb, double a)
            {
                for (int j = (int)(y - r - 1); j <= y + r + 1; j++)
                    for (int i = (int)(x - r - 1); i <= x + r + 1; i++)
                        Blend(i, j, rgb, a * Math.Clamp(r + .5 - Math.Sqrt((i - x) * (i - x) + (j - y) * (j - y)), 0, 1));
            }

            // The outline of a badge: a flat top, straight sides, a point below. r = half its height.
            internal void Shield(double x, double y, double r, double thick, int rgb)
            {
                double w = r * .82, a = y - r, b = y + r * .2;
                void Run(double x0, double y0, double x1, double y1) { int n = (int)(Math.Sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)) * 1.5) + 1; for (int i = 0; i <= n; i++) Disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, thick / 2, rgb, 1); }
                Run(x - w, a, x + w, a);
                for (int side = -1; side <= 1; side += 2)
                {
                    Run(x + side * w, a, x + side * w, b);
                    double lx = x + side * w, ly = b;
                    for (int i = 1; i <= 24; i++) { double t = i / 24.0, s = 1 - t, qx = s * s * (x + side * w) + 2 * s * t * (x + side * w) + t * t * x, qy = s * s * b + 2 * s * t * (y + r * .72) + t * t * (y + r); Run(lx, ly, qx, qy); lx = qx; ly = qy; }
                }
            }

            // A slanted piece of a mane; s = its size.
            internal void Bolt(double x, double y, double s, int rgb, double a)
            {
                double[] p = { 0, 0, 36, 0, 86, 62, 68, 60, 122, 128, 78, 128, 22, 58, 42, 60 };
                for (int j = Math.Max(0, (int)y); j < Math.Min(_h, y + 128 * s); j++) for (int i = Math.Max(0, (int)x); i < Math.Min(_w, x + 123 * s); i++)
                {
                    int hit = 0;
                    for (int k = 0; k < 4; k++)
                    {
                        double u = (i + (k % 2 == 0 ? .25 : .75) - x) / s, v = (j + (k < 2 ? .25 : .75) - y) / s; bool on = false;
                        for (int n = 0, q = p.Length - 2; n < p.Length; q = n, n += 2) if (p[n + 1] > v != p[q + 1] > v && u < p[n] + (v - p[n + 1]) / (p[q + 1] - p[n + 1]) * (p[q] - p[n])) on = !on;
                        if (on) hit++;
                    }
                    if (hit > 0) Blend(i, j, rgb, a * hit / 4);
                }
            }

            // The outline of a star with round corners.
            internal void Star(double x, double y, double r, double turn, double thick, int rgb)
            {
                var p = new double[20]; for (int i = 0; i < 10; i++) { double g = (turn - 90 + i * 36) * Math.PI / 180, q = i % 2 == 1 ? r * .52 : r; p[i * 2] = x + Math.Cos(g) * q; p[i * 2 + 1] = y + Math.Sin(g) * q; }
                void Run(double x0, double y0, double x1, double y1) { int n = (int)(Math.Sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)) * 1.5) + 1; for (int i = 0; i <= n; i++) { double a = x0 + (x1 - x0) * i / n, b = y0 + (y1 - y0) * i / n; if (a > -4 && b > -4 && a < _w + 4 && b < _h + 4) Disc(a, b, thick / 2, rgb, 1); } }
                double lx = 0, ly = 0;
                for (int i = 0; i <= 10; i++)
                {
                    int o = i % 10 * 2, b = (i + 9) % 10 * 2, e = (i + 1) % 10 * 2; double f = i % 2 == 1 ? .22 : .16, sx = p[o] + (p[b] - p[o]) * f, sy = p[o + 1] + (p[b + 1] - p[o + 1]) * f, ex = p[o] + (p[e] - p[o]) * f, ey = p[o + 1] + (p[e + 1] - p[o + 1]) * f;
                    if (i > 0) Run(lx, ly, sx, sy); lx = sx; ly = sy; if (i == 10) break;
                    for (int k = 1; k <= 6; k++) { double t = k / 6.0, s = 1 - t, qx = s * s * sx + 2 * s * t * p[o] + t * t * ex, qy = s * s * sy + 2 * s * t * p[o + 1] + t * t * ey; Run(lx, ly, qx, qy); lx = qx; ly = qy; }
                }
            }

            // One pull of a brush: full where it starts, dry and split where it ends.
            internal void Stroke(int x, int y, int wide, double tall, int rgb)
            {
                for (int i = 0; i < wide; i++)
                    for (int j = -(int)tall; j <= tall; j++)
                    {
                        double t = i / (double)wide, half = tall * .5 * (1 - .35 * t) + Math.Sin(i * .021) * 1.1, dry = Math.Max(0, t - .35) / .65;
                        double hair = Math.Sin(j * 2.9 + 1.3) * .5 + .5 + Math.Sin(i * .013 + j * 1.7) * .25;
                        Blend(x + i, y + j, rgb, Math.Clamp(half - Math.Abs(j) + .5, 0, 1) * (hair < dry * .9 ? .08 : 1));
                    }
            }

            internal void Branch(double x0, double y0, double x1, double y1, double x2, double y2)
            {
                for (int i = 0; i <= 260; i++)
                {
                    double t = i / 260.0, s = 1 - t;
                    Disc(s * s * x0 + 2 * s * t * x1 + t * t * x2, s * s * y0 + 2 * s * t * y1 + t * t * y2, 2.6 - 1.4 * t, 0xd9b765, 1);
                }
            }

            // Mother-of-pearl: the tint turns with the angle, as the shell does.
            private static int Pearl(double turn)
            {
                turn -= Math.Floor(turn);
                int[] tints = { 0x9fe8dc, 0xc9b8f2, 0xf4c6d8, 0xa9d8f5, 0xbff0cf };
                int k = (int)(turn * 5);
                return Mix(tints[k % 5], tints[(k + 1) % 5], turn * 5 - k);
            }

            internal void Flower(double x, double y, double r, double seed)
            {
                for (int p = 0; p < 5; p++)
                {
                    double a = seed + p * Math.PI * 2 / 5, px = x + Math.Cos(a) * r * .62, py = y + Math.Sin(a) * r * .62;
                    Disc(px, py, r * .52, 0x1a0b0c, 1);
                    Disc(px, py, r * .44, Pearl(seed + p * .21), 1);
                }
                Disc(x, y, r * .22, 0xe9cf8c, 1);
            }

            internal void Leaf(double x, double y, double seed)
            {
                for (int i = -9; i <= 9; i++) Disc(x + i * .8, y + i * .35, 4.4 * (1 - i * i / 100.0), Pearl(seed + i * .02), 1);
            }
        }
    }
}
