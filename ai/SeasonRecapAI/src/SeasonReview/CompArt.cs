using System;

namespace SeasonReview
{
    /// <summary>comp-sets-v1 (jacob 12-25 '큰 세트로 하나', 12-26 '이대로 만들기'): the overlays of a match day in 14 competitions. One line of colours per competition and one
    /// pattern for its field; every painter (the boards, the scorer card, the player board, the settings) reads them here. The Premier League and the Champions League
    /// are the sets isle and nova. No official badge, ball or typeface. System only: the pictures are made on a worker.</summary>
    internal sealed class CompArt
    {
        // Bg/Bg2 plate; Head the title band with Tag on it; Cell a box on the plate, Line its outline; Ink, Soft, Dim words; Hot the accent as a word, Mark a second one, Bad a warning;
        // Fill the accent as a field with FillInk on it; Track an empty bar; Row our own line; Theirs the other team; Low the darkest ground; Side the field before its pattern; Rule the line under the band.
        internal string Id, Face = ""; internal bool Light = true; internal float Round;
        internal int Bg, Bg2, Head, Tag, Cell, Line, Ink, Soft, Dim, Hot, Mark, Bad, Fill, FillInk, Track, Row, Theirs, Low, Side; internal int[] Rule;

        private static readonly CompArt[] All =
        {
            new() { Id = "seri", Face = "fcut", Round = 3f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x0a6fcb, Tag = 0xffffff, Cell = 0xeaf2fb, Line = 0xc2d6ea, Ink = 0x0a1a3c, Soft = 0x43536f, Dim = 0x52617c, Hot = 0x0a6fcb, Mark = 0x007a3c, Bad = 0xc4202b,
                Fill = 0x0a6fcb, FillInk = 0xffffff, Track = 0xd8e4f0, Row = 0xd6e9fb, Theirs = 0x8a97ab, Low = 0x0a1a3c, Side = 0x0878d8, Rule = new[] { 0x009246, 0xffffff, 0xce2b37 } },
            new() { Id = "liga", Face = "liga", Round = 12f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0xff4b44, Tag = 0x1b1210, Cell = 0xfaf1ee, Line = 0xe6d2cc, Ink = 0x1b1210, Soft = 0x55453f, Dim = 0x655550, Hot = 0xd02a24, Mark = 0x1f57d6, Bad = 0x9a1f1a,
                Fill = 0xff4b44, FillInk = 0x1b1210, Track = 0xeadfda, Row = 0xffe0dc, Theirs = 0x8f827c, Low = 0x1b1210, Side = 0xff4b44, Rule = new[] { 0xffc52e, 0x1f57d6, 0x7a2bff, 0x00b8a9 } },
            new() { Id = "bund", Face = "dlab", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0xd20515, Tag = 0xffffff, Cell = 0xf1f1f1, Line = 0xcfcfcf, Ink = 0x111111, Soft = 0x474747, Dim = 0x575757, Hot = 0xc00413, Mark = 0x1f5f9e, Bad = 0xa8000c,
                Fill = 0xd20515, FillInk = 0xffffff, Track = 0xdedede, Row = 0xfbdcdf, Theirs = 0x8a8a8a, Low = 0x111111, Side = 0xd20515, Rule = new[] { 0x111111 } },
            new() { Id = "roar", Face = "nova", Light = false, Round = 0f, Bg = 0x1a100c, Bg2 = 0x2b1c16, Head = 0xff5a00, Tag = 0x1a0a02, Cell = 0x33211a, Line = 0x5a3a2a, Ink = 0xfff4ea, Soft = 0xe6cdbd, Dim = 0xc7a995, Hot = 0xff8a3c, Mark = 0xffd0a0, Bad = 0xff9a8a,
                Fill = 0xff5a00, FillInk = 0x1a0a02, Track = 0x44291d, Row = 0x5c2810, Theirs = 0xa08a7c, Low = 0x0b0807, Side = 0x0b0807, Rule = new[] { 0x7a2700 } },
            new() { Id = "road", Face = "road", Round = 18f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x00d65b, Tag = 0x04120a, Cell = 0xecf6f0, Line = 0xc4dccd, Ink = 0x04120a, Soft = 0x3a4c41, Dim = 0x4a5c51, Hot = 0x04803a, Mark = 0x0a5fa8, Bad = 0xb3261e,
                Fill = 0x00d65b, FillInk = 0x04120a, Track = 0xdbe8e0, Row = 0xc9f5da, Theirs = 0x82918a, Low = 0x04120a, Side = 0x00d65b, Rule = new[] { 0x04120a } },
            new() { Id = "facup", Face = "facup", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0xd71921, Tag = 0xffffff, Cell = 0xf8eeee, Line = 0xe6cccc, Ink = 0x2a0508, Soft = 0x5e3c3f, Dim = 0x6b494c, Hot = 0xc4121a, Mark = 0x1c4f8f, Bad = 0x8a0a10,
                Fill = 0xd71921, FillInk = 0xffffff, Track = 0xeddcdc, Row = 0xfbdcdd, Theirs = 0x96807f, Low = 0x7e0a10, Side = 0xd71921, Rule = new[] { 0x7e0a10 } },
            new() { Id = "lcup", Face = "facup", Light = false, Round = 2f, Bg = 0x100c08, Bg2 = 0x1c1610, Head = 0x007a50, Tag = 0xffffff, Cell = 0x241d16, Line = 0x4a3f33, Ink = 0xffffff, Soft = 0xdcd4c8, Dim = 0xb9afa1, Hot = 0xffd21f, Mark = 0x4fe0a8, Bad = 0xff9080,
                Fill = 0xe2231a, FillInk = 0xffffff, Track = 0x3a3026, Row = 0x5a1a12, Theirs = 0x9a9084, Low = 0x100c08, Side = 0x008f5e, Rule = new[] { 0xffd21f } },
            new() { Id = "copa", Face = "copa", Round = 14f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x221c35, Tag = 0xffffff, Cell = 0xf1eff5, Line = 0xd0cbdc, Ink = 0x221c35, Soft = 0x524b66, Dim = 0x5f5874, Hot = 0xd9002a, Mark = 0x8a6410, Bad = 0x8e1230,
                Fill = 0xd9002a, FillInk = 0xffffff, Track = 0xe2deea, Row = 0xfbd9e0, Theirs = 0x8f89a0, Low = 0x221c35, Side = 0x221c35, Rule = new[] { 0xe9b949 } },
            new() { Id = "pokal", Face = "nova", Round = 0f, Bg = 0xf4f1e8, Bg2 = 0xf4f1e8, Head = 0x06482e, Tag = 0xffffff, Cell = 0xe8e5d8, Line = 0xc9c6b4, Ink = 0x0a1f16, Soft = 0x3e5047, Dim = 0x4c5d54, Hot = 0x6516e8, Mark = 0x06703e, Bad = 0xb3121f,
                Fill = 0x6d20f0, FillInk = 0xffffff, Track = 0xdbd8c9, Row = 0xe2d5fb, Theirs = 0x87907f, Low = 0x0a1f16, Side = 0x0b7a45, Rule = new[] { 0x111111, 0xd21020, 0xd9a02b } },
            new() { Id = "coppa", Face = "dlab", Round = 6f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x16233f, Tag = 0xffffff, Cell = 0xeef1f6, Line = 0xcbd2df, Ink = 0x16233f, Soft = 0x46516a, Dim = 0x535e77, Hot = 0xd32f27, Mark = 0x137a37, Bad = 0xa81f18,
                Fill = 0xd32f27, FillInk = 0xffffff, Track = 0xdde2ea, Row = 0xfde9c2, Theirs = 0x8a93a5, Low = 0x16233f, Side = 0xffffff, Rule = new[] { 0x1fa04a, 0xfab80a, 0xe53a33 } },
            new() { Id = "shield", Face = "isle", Round = 6f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x0b1b45, Tag = 0xffffff, Cell = 0xeaeef6, Line = 0xc6cfdf, Ink = 0x0b1b45, Soft = 0x445070, Dim = 0x525e7e, Hot = 0xc74b00, Mark = 0x0a6fa8, Bad = 0xb3261e,
                Fill = 0xff7a1a, FillInk = 0x0b1b45, Track = 0xdbe1ed, Row = 0xffe6cf, Theirs = 0x8791a8, Low = 0x0b1b45, Side = 0xe6ebf4, Rule = new[] { 0x6cc5f2, 0xffd21f, 0xff7a1a } },
            new() { Id = "sce", Face = "sce", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x0d0b0c, Tag = 0xffffff, Cell = 0xf2f0f0, Line = 0xd0cccc, Ink = 0x0d0b0c, Soft = 0x4a4546, Dim = 0x585354, Hot = 0xcf2000, Mark = 0x8a6400, Bad = 0xa01000,
                Fill = 0xe02200, FillInk = 0xffffff, Track = 0xe0dddd, Row = 0xffdcd4, Theirs = 0x8c8787, Low = 0x0d0b0c, Side = 0x0d0b0c, Rule = new[] { 0xff2b07, 0xffc400, 0xff2b07 } },
            new() { Id = "dsc", Face = "dsc", Round = 2f, Bg = 0xf7f2e6, Bg2 = 0xf7f2e6, Head = 0x0e0e10, Tag = 0xe8cb86, Cell = 0xece5d3, Line = 0xcfc3a4, Ink = 0x14110a, Soft = 0x524a38, Dim = 0x5f5743, Hot = 0x8a6418, Mark = 0xa3121d, Bad = 0xa3121d,
                Fill = 0xd8b56a, FillInk = 0x14110a, Track = 0xddd5c0, Row = 0xefdcae, Theirs = 0x8b8472, Low = 0x0e0e10, Side = 0x0e0e10, Rule = new[] { 0xd8b56a } },
            new() { Id = "sci", Face = "fcut", Round = 3f, Bg = 0xfff8e3, Bg2 = 0xfff8e3, Head = 0x0a1a3c, Tag = 0xffe9ae, Cell = 0xf7ecca, Line = 0xdccb98, Ink = 0x0a1a3c, Soft = 0x47506a, Dim = 0x555d73, Hot = 0xc4202b, Mark = 0x1a4fc0, Bad = 0xa5161f,
                Fill = 0xe9c467, FillInk = 0x0a1a3c, Track = 0xeadfbe, Row = 0xf6dd9c, Theirs = 0x8b8a80, Low = 0x0a1a3c, Side = 0xe9c467, Rule = new[] { 0x009246, 0xffffff, 0xce2b37 } }
        };

        internal static System.Collections.Generic.IEnumerable<string> Ids { get { foreach (var k in All) yield return k.Id; } }
        internal static CompArt Of(string id) { foreach (var k in All) if (k.Id == id) return k; return null; }
        /// <summary>The theme whose figures it shares in infm/board-figures.bin; any other name comes back as it is.</summary>
        internal static string FaceOf(string id) => Of(id)?.Face ?? id;
        /// <summary>The line under a title band at x of w.</summary>
        internal int RuleAt(float x, float w) => Rule[Math.Clamp((int)(x / w * Rule.Length), 0, Rule.Length - 1)];

        private static int Mix(int a, int b, double t) => ConceptArt.Mix(a, b, t);
        private static readonly int[] Blue = { 0x0878d8, 0x0a8bf0, 0x2ba7ff, 0x094c9e, 0x0a8bf0, 0x58beff, 0x0878d8, 0x094c9e }, Gold = { 0xe9c467, 0xffe9ae, 0xd9ac45, 0xbf861e, 0xf3d684, 0xffe9ae, 0xe0b452, 0xbf861e };

        /// <summary>The colour of the field at a point; w and h are its size. Hard edges: At() takes four samples.</summary>
        private int Point(double x, double y, double w, double h)
        {
            double u = x - w / 2, v = y - h / 2, r = Math.Sqrt(u * u + v * v), at0 = w * .605;   // at0: where the crest sits on the wide panel (92 of 152)
            switch (Id)
            {
                case "seri": case "sci":        // cut stone: two fans of facets that meet on a slant
                {
                    var tone = Id == "seri" ? Blue : Gold; bool low = y > h * .62 - x * .16;
                    double turn = low ? Math.Atan2(y - h * 1.5, x - w * .3) : Math.Atan2(y + h * .55, x - w * .72); int i = (int)Math.Floor((turn + 7) * (low ? 3.1 : 3.6));
                    return tone[(i * 5 + (low ? 3 : 0)) & 7];
                }
                case "liga":                    // quarter circles that fit into each other
                {
                    double s = Math.Max(26, h / 4); int i = (int)Math.Floor(x / s), j = (int)Math.Floor(y / s), n = (i * 7 + j * 11 + i * j * 3) & 15; double a = x - i * s, b = y - j * s;
                    double cx = (n & 1) == 0 ? 0 : s, cy = (n & 2) == 0 ? 0 : s; bool inside = (a - cx) * (a - cx) + (b - cy) * (b - cy) < s * s;
                    return inside ? n switch { 3 => 0xffc52e, 7 => 0x1f57d6, 12 => 0xffd9d2, 14 => 0xffc52e, _ => (n & 4) == 0 ? 0xff6a5e : 0xff8f86 } : (n & 8) == 0 ? 0xff4b44 : 0xf23d36;
                }
                case "bund":                    // the boards of a stand
                {
                    double s = Math.Max(24, w / 7), a = x % s; return a < 2.2 ? 0xa30310 : y < 5 || y > h - 5 ? 0x8d0210 : a is > 2.2 and < 3.6 ? 0xe5263a : 0xd20515;
                }
                case "roar":                    // a lit facet, broken lines running over it
                {
                    double edge = w * .52 - (y - h / 2) * .35; bool lit = x > edge, deep = x > w * .84 + (y - h / 2) * .5; double p = x % 30, zig = Math.Abs(p - 15) * .6, l = (y + zig + 40) % 15;
                    if (l < 1.8) return lit ? 0xff8a3c : 0x7a2700; return deep ? 0x7a2700 : lit ? 0xc23f00 : 0x0b0807;
                }
                case "road":                    // a bundle of lines that bends across
                {
                    double at = y - h * .5 - Math.Sin(x / w * 4.4 + .4) * h * .24 - (x - w / 2) * .12, l = at / Math.Max(9, h * .085); int i = (int)Math.Floor(l);
                    return i is >= -3 and <= 2 && l - i < .56 ? 0x04120a : at > 0 ? 0x00d65b : 0x2be57c;
                }
                case "facup":                   // the lattice arch over the ground
                {
                    double cy = h * 1.18, a = h * 1.02, q = Math.Sqrt(u * u * .55 + (y - cy) * (y - cy)), t = q - a, band = Math.Max(10, h * .13);
                    if (Math.Abs(t) < 1.5 || Math.Abs(t + band) < 1.5) return 0xffffff;
                    if (t < 0 && t > -band) { double k = Math.Atan2(y - cy, u * .74) * a / band * 1.15 + 80, f = k - Math.Floor(k), g = -t / band; return Math.Abs(f - g) < .11 || Math.Abs(1 - f - g) < .11 ? 0xffc9cc : 0xc0141c; }
                    return t > 0 ? 0xd71921 : 0xa80f17;
                }
                case "lcup":                    // a slanted cut, yellow on its edge, dots on the green
                {
                    double cut = x - w * .66 + (y - h / 2) * .42; if (Math.Abs(cut) < 3.2) return 0xffd21f; if (cut > 0) return 0xe2231a;
                    double s = 11, a = x % s - s / 2, b = y % s - s / 2, size = 3.6 * Math.Clamp(y / h, .15, 1); return a * a + b * b < size * size ? 0x00a970 : 0x008f5e;
                }
                case "copa":                    // circles over each other
                {
                    double s = h * .62; bool a = Math.Sqrt((x - w * .12) * (x - w * .12) + (y - h * .9) * (y - h * .9)) < s, b = Math.Sqrt((x - w * .95) * (x - w * .95) + (y - h * .1) * (y - h * .1)) < s * .95;
                    double gx = w > h ? at0 : w * .55, g = Math.Sqrt((x - gx) * (x - gx) + (y - h * .55) * (y - h * .55)); if (Math.Abs(g - h * .56) < 1.6) return 0xe9b949;
                    return a && g < h * .56 ? 0xff0b32 : a ? 0xc80a2c : b ? 0x8e1230 : g < h * .56 ? 0x322a4d : 0x221c35;
                }
                case "pokal":                   // torn paper on scratched green, the three colours at the foot
                {
                    double foot = Math.Max(6, h * .07); if (y > h - foot) return x < w / 3 ? 0x111111 : x < w * 2 / 3 ? 0xd21020 : 0xd9a02b;
                    double rough = 5 * Math.Sin(y * .31) + 3 * Math.Sin(y * .83 + 1) + 2 * Math.Sin(y * 1.7), tear = x - w * .6 - rough + (y - h / 2) * .3; if (tear > 0) return tear < 3 ? 0xf4f1e8 : 0x7a2bff;
                    double l = (x * .5 + y + 3 * Math.Sin(x * .05)) % 23; return l < 1.4 ? 0x2f9a63 : l is > 9 and < 10 ? 0x06482e : 0x0b7a45;
                }
                case "coppa":                   // green and red come to a point at the foot
                {
                    double left = w * (.4 - .34 * y / h) - x, right = x - w * (.6 + .34 * y / h); if (left > 0) return left < 3 ? 0xfab80a : 0x1fa04a; if (right > 0) return right < 3 ? 0xfab80a : 0xe53a33; return 0xffffff;
                }
                case "shield":                  // chevrons, and the silver plate with its spokes
                {
                    double at = x + Math.Abs(v) * .72, s = Math.Max(9, w * .055), px = w > h ? at0 : w * .78, k = (at - w * (w > h ? .1 : .3)) / s; if (k < 0) return 0x0b1b45; if (k < 1) return 0x6cc5f2; if (k < 2) return 0xffd21f; if (k < 3) return 0xff7a1a;
                    double q = Math.Sqrt((x - px) * (x - px) + v * v), a = h * .4; if (q > a) return 0xe6ebf4; if (q > a - 3) return 0x9fabc4; double t = Math.Atan2(v, x - px) * 8 / Math.PI + 16; return q < a * .3 ? 0xffffff : (int)t % 2 == 0 ? 0xcfd8e8 : 0xf4f7fc;
                }
                case "sce":                     // one large disc, the two colours on its rim
                { double a = h * .44; if (w > h) r = Math.Sqrt((x - at0) * (x - at0) + v * v); return r < a ? 0xff2b07 : r < a + 4 ? 0x0d0b0c : r < a + 8 ? 0xffc400 : r < a + 12 ? 0xc6000b : 0x0d0b0c; }
                case "dsc":                     // fine gold lines, and the wave in three colours
                {
                    double wave = y - h * .74 - Math.Sin(x / w * 5) * h * .1; if (wave > 0) { double b = Math.Max(5, h * .07); if (wave < b) return 0x2a2a2e; if (wave < b * 2) return 0xb3121f; if (wave < b * 3) return 0xd8b56a; return 0x0e0e10; }
                    double l = (y + Math.Sin(x / w * 3.2 + 1) * h * .3 + x * .1 + h) % 9; return l < 1 ? Mix(0x0e0e10, 0xd8b56a, .25 + .6 * x / w) : 0x0e0e10;
                }
            }
            return Side;
        }

        /// <summary>A pixel of the field: x and y its upper left corner, step its size.</summary>
        internal int At(double x, double y, double step, double w, double h)
        {
            int r = 0, g = 0, b = 0;
            for (int i = 0; i < 4; i++) { int c = Point(x + step * ((i & 1) == 0 ? .25 : .75), y + step * (i < 2 ? .25 : .75), w, h); r += c >> 16 & 255; g += c >> 8 & 255; b += c & 255; }
            return (r + 2) / 4 << 16 | (g + 2) / 4 << 8 | (b + 2) / 4;
        }
    }
}
