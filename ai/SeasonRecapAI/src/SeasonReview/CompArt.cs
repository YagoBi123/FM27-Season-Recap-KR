using System;

namespace SeasonReview
{
    /// <summary>comp-sets-v1 (jacob 12-25 '큰 세트로 하나', 12-26 '이대로 만들기'): the overlays of a match day in 14 competitions. One line of colours per competition and one
    /// fine symbol on its deep ground (comp-lux-v1, 12-26 '전부 이대로 만들기'; the same symbols as dev/comp/lib8.js); every painter (the boards, the scorer card, the player board, the settings) reads them here. The Premier League and the Champions League
    /// are the sets isle and nova. No official badge, ball or typeface. System only: the pictures are made on a worker.</summary>
    internal sealed class CompArt
    {
        // Bg/Bg2 plate; Head the title band with Tag on it; Cell a box on the plate, Line its outline; Ink, Soft, Dim words; Hot the accent as a word, Mark a second one, Bad a warning;
        // Fill the accent as a field with FillInk on it; Track an empty bar; Row our own line; Theirs the other team; Low the darkest ground; Side the field before its pattern; Rule the line under the band.
        internal string Id, Face = ""; internal bool Light = true; internal float Round;
        internal int Bg, Bg2, Head, Tag, Cell, Line, Ink, Soft, Dim, Hot, Mark, Bad, Fill, FillInk, Track, Row, Theirs, Low, Side; internal int[] Rule;

        private static readonly CompArt[] All =
        {
            new() { Id = "seri", Face = "fcut", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x0a3f8c, Tag = 0xffffff, Cell = 0xf4f5f6, Line = 0xd8dae0, Ink = 0x0a1a3c, Soft = 0x566684, Dim = 0x566684, Hot = 0x0560b4, Mark = 0x00753c, Bad = 0xc4202b,
                Fill = 0x0560b4, FillInk = 0xffffff, Track = 0xe2e4e8, Row = 0xdeeaf5, Theirs = 0x8e96a5, Low = 0x0a3f8c, Side = 0x0a3f8c, Rule = new[] { 0x0a62bd } },
            new() { Id = "liga", Face = "liga", Round = 10f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0xe5463e, Tag = 0x1b1210, Cell = 0xf5f4f4, Line = 0xdbd9d9, Ink = 0x1b1210, Soft = 0x75605a, Dim = 0x75605a, Hot = 0xc02018, Mark = 0x1f57d6, Bad = 0x9a1f1a,
                Fill = 0xc02018, FillInk = 0xffffff, Track = 0xe4e3e2, Row = 0xf7e2e1, Theirs = 0x969291, Low = 0x1b1210, Side = 0xe5463e, Rule = new[] { 0x1b1210 } },
            new() { Id = "bund", Face = "dlab", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0xb90914, Tag = 0xffffff, Cell = 0xf4f4f4, Line = 0xd9d9d9, Ink = 0x141414, Soft = 0x66635f, Dim = 0x66635f, Hot = 0xb90914, Mark = 0x1f5f9e, Bad = 0xa8000c,
                Fill = 0xb90914, FillInk = 0xffffff, Track = 0xe3e3e3, Row = 0xf6dfe0, Theirs = 0x939393, Low = 0xb90914, Side = 0xb90914, Rule = new[] { 0x141414 } },
            new() { Id = "roar", Face = "nova", Light = false, Round = 0f, Bg = 0x17100c, Bg2 = 0x17100c, Head = 0x120c09, Tag = 0xfff4ea, Cell = 0x251e19, Line = 0x453e38, Ink = 0xfff4ea, Soft = 0xc0aa9c, Dim = 0xc0aa9c, Hot = 0xff9a55, Mark = 0xffd0a0, Bad = 0xff9a8a,
                Fill = 0xff9a55, FillInk = 0x17100c, Track = 0x3c3430, Row = 0x4f311e, Theirs = 0x978d86, Low = 0x120c09, Side = 0x120c09, Rule = new[] { 0xff5a00 } },
            new() { Id = "road", Face = "road", Round = 14f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x06281a, Tag = 0xffffff, Cell = 0xf4f5f4, Line = 0xd7dbda, Ink = 0x062015, Soft = 0x516c5b, Dim = 0x516c5b, Hot = 0x007636, Mark = 0x0a5fa8, Bad = 0xb3261e,
                Fill = 0x007a38, FillInk = 0xffffff, Track = 0xe1e4e3, Row = 0xdeeee5, Theirs = 0x8c9893, Low = 0x06281a, Side = 0x06281a, Rule = new[] { 0x00a848 } },
            new() { Id = "facup", Face = "facup", Round = 0f, Bg = 0xfbf7f1, Bg2 = 0xfbf7f1, Head = 0x850f16, Tag = 0xfbf4ea, Cell = 0xf2ede7, Line = 0xdad2cd, Ink = 0x2b0f10, Soft = 0x725753, Dim = 0x725753, Hot = 0x8e1118, Mark = 0x1c4f8f, Bad = 0x8a0a10,
                Fill = 0x8e1118, FillInk = 0xffffff, Track = 0xe2dbd6, Row = 0xedd9d5, Theirs = 0x9b8c8a, Low = 0x850f16, Side = 0x850f16, Rule = new[] { 0xfbf4ea } },
            new() { Id = "lcup", Face = "facup", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x064a34, Tag = 0xffffff, Cell = 0xf4f5f4, Line = 0xd8dad9, Ink = 0x0b1a12, Soft = 0x53675c, Dim = 0x53675c, Hot = 0xc11a12, Mark = 0x26694e, Bad = 0x855549,
                Fill = 0xc11a12, FillInk = 0xffffff, Track = 0xe2e4e3, Row = 0xf7e1e0, Theirs = 0x8f9692, Low = 0x064a34, Side = 0x064a34, Rule = new[] { 0xe2231a } },
            new() { Id = "copa", Face = "copa", Round = 8f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x221c35, Tag = 0xffffff, Cell = 0xf5f5f6, Line = 0xdcdbdf, Ink = 0x221c35, Soft = 0x676078, Dim = 0x676078, Hot = 0xb0122f, Mark = 0x805d14, Bad = 0x8e1230,
                Fill = 0xb0122f, FillInk = 0xffffff, Track = 0xe4e4e7, Row = 0xf5e0e4, Theirs = 0x9997a2, Low = 0x221c35, Side = 0x221c35, Rule = new[] { 0xd9ab4a } },
            new() { Id = "pokal", Face = "nova", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x07351f, Tag = 0xf4f1e8, Cell = 0xf4f5f5, Line = 0xd8dbda, Ink = 0x0a1f16, Soft = 0x55655a, Dim = 0x55655a, Hot = 0x5a14cc, Mark = 0x06703e, Bad = 0xb3121f,
                Fill = 0x5a14cc, FillInk = 0xffffff, Track = 0xe2e4e3, Row = 0xeae0f8, Theirs = 0x8e9894, Low = 0x07351f, Side = 0x07351f, Rule = new[] { 0x8f55ff } },
            new() { Id = "coppa", Face = "dlab", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x16233f, Tag = 0xffffff, Cell = 0xf5f5f6, Line = 0xdadce0, Ink = 0x16233f, Soft = 0x5d6880, Dim = 0x5d6880, Hot = 0x0e6b3a, Mark = 0x137637, Bad = 0xa81f18,
                Fill = 0x0e6b3a, FillInk = 0xffffff, Track = 0xe3e5e8, Row = 0xe0ece5, Theirs = 0x949aa7, Low = 0x16233f, Side = 0x16233f, Rule = new[] { 0x2aa263 } },
            new() { Id = "shield", Face = "isle", Round = 6f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x0c1a40, Tag = 0xffffff, Cell = 0xf4f5f7, Line = 0xd8dbe1, Ink = 0x0b1b45, Soft = 0x5a6788, Dim = 0x5a6788, Hot = 0xaf4803, Mark = 0x0a6ba3, Bad = 0xb3261e,
                Fill = 0xb84a00, FillInk = 0xffffff, Track = 0xe2e4e9, Row = 0xf6e7de, Theirs = 0x8f96a9, Low = 0x0c1a40, Side = 0x0c1a40, Rule = new[] { 0xff7a1a } },
            new() { Id = "sce", Face = "sce", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x0f0d0d, Tag = 0xffffff, Cell = 0xf4f4f4, Line = 0xdad9d9, Ink = 0x15110f, Soft = 0x6d625c, Dim = 0x6d625c, Hot = 0xbb2206, Mark = 0x846001, Bad = 0xa01000,
                Fill = 0xbb2206, FillInk = 0xffffff, Track = 0xe3e2e2, Row = 0xf6e2df, Theirs = 0x939291, Low = 0x0f0d0d, Side = 0x0f0d0d, Rule = new[] { 0xd92a0c } },
            new() { Id = "dsc", Face = "dsc", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x0e0e10, Tag = 0xf7efdc, Cell = 0xf4f4f4, Line = 0xd9d9d8, Ink = 0x14110a, Soft = 0x6d6450, Dim = 0x6d6450, Hot = 0x846017, Mark = 0xa3121d, Bad = 0xa3121d,
                Fill = 0x8a6418, FillInk = 0xffffff, Track = 0xe3e2e2, Row = 0xf0ebe1, Theirs = 0x93928e, Low = 0x0e0e10, Side = 0x0e0e10, Rule = new[] { 0xc9a45c } },
            new() { Id = "sci", Face = "fcut", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0xdcc38a, Tag = 0x0a1a3c, Cell = 0xf4f5f6, Line = 0xd8dae0, Ink = 0x0a1a3c, Soft = 0x5f6476, Dim = 0x5f6476, Hot = 0x7d6225, Mark = 0x1a4fc0, Bad = 0xa5161f,
                Fill = 0x8a6a22, FillInk = 0xffffff, Track = 0xe2e4e8, Row = 0xf0ece2, Theirs = 0x8e96a5, Low = 0x0a1a3c, Side = 0xdcc38a, Rule = new[] { 0x0a1a3c } },
            // term-set-v1 (jacob 12-26): no competition, the shop set that goes with the theme claude-term
            new() { Id = "term", Face = "facup", Light = false, Round = 0f, Bg = 0x0a0a0a, Bg2 = 0x0a0a0a, Head = 0x241a09, Tag = 0xffa726, Cell = 0x1d170c, Line = 0x4a391b, Ink = 0xf1e6d3, Soft = 0xd9c7a4, Dim = 0xb7a98f, Hot = 0xffa726, Mark = 0x4ddb8a, Bad = 0xff6a5c,
                Fill = 0xffa726, FillInk = 0x0a0a0a, Track = 0x33240a, Row = 0x33240a, Theirs = 0xcfc3ab, Low = 0x0a0a0a, Side = 0x0a0a0a, Rule = new[] { 0xffa726 } },
            // the sets that go with the app themes without a competition (comp-lux-v1): 화이트, 축구 게임 카드, 감독 수첩, 픽셀 타운; flat grounds, no symbol
            new() { Id = "pure", Face = "pure", Round = 8f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0xf2f2f4, Tag = 0x1d1d1f, Cell = 0xf6f6f7, Line = 0xdcdce0, Ink = 0x1d1d1f, Soft = 0x5f5f65, Dim = 0x5f5f65, Hot = 0x0066cc, Mark = 0x0066cc, Bad = 0xc4261c,
                Fill = 0x1d1d1f, FillInk = 0xffffff, Track = 0xe4e4e8, Row = 0xe3eefa, Theirs = 0x939399, Low = 0x1d1d1f, Side = 0xf2f2f4, Rule = new[] { 0xd0d0d6 } },
            new() { Id = "fcut", Face = "fcut", Light = false, Round = 4f, Bg = 0x14181b, Bg2 = 0x14181b, Head = 0x0d1113, Tag = 0xffffff, Cell = 0x1d2327, Line = 0x323b42, Ink = 0xffffff, Soft = 0xb6c0c7, Dim = 0xb6c0c7, Hot = 0x0fe06a, Mark = 0x0fe06a, Bad = 0xff7a7a,
                Fill = 0x0fe06a, FillInk = 0x07150c, Track = 0x2c353b, Row = 0x14432b, Theirs = 0x8b979f, Low = 0x0d1113, Side = 0x0d1113, Rule = new[] { 0x0fe06a } },
            new() { Id = "note", Face = "note", Round = 3f, Bg = 0xfffcf0, Bg2 = 0xfffcf0, Head = 0x33271f, Tag = 0xfbf3dc, Cell = 0xf7f1df, Line = 0xddd3b8, Ink = 0x23252b, Soft = 0x5f5948, Dim = 0x5f5948, Hot = 0xa3272b, Mark = 0x1f5f8a, Bad = 0xa3272b,
                Fill = 0xa3272b, FillInk = 0xffffff, Track = 0xe6dec8, Row = 0xf3dfd2, Theirs = 0x958d79, Low = 0x33271f, Side = 0x33271f, Rule = new[] { 0xa3272b } },
            new() { Id = "pixel", Face = "pixel", Light = false, Round = 0f, Bg = 0x14253a, Bg2 = 0x14253a, Head = 0x101d2c, Tag = 0xf3ead6, Cell = 0x1b2f48, Line = 0x3a4d62, Ink = 0xf3ead6, Soft = 0xc6c0a9, Dim = 0xc6c0a9, Hot = 0xffc94d, Mark = 0x8fd6a0, Bad = 0xff9a86,
                Fill = 0xffc94d, FillInk = 0x101d2c, Track = 0x2a3d54, Row = 0x3a3d3a, Theirs = 0x8e9aa6, Low = 0x101d2c, Side = 0x101d2c, Rule = new[] { 0xb79a5e } },
            // occasion-sets-v1 (jacob 12-26): 라이벌전 and 겨울 경기, no competition either; mod-compday.js puts them on by itself on their days
            new() { Id = "duel", Face = "nova", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x6f1020, Tag = 0xffffff, Cell = 0xf4f5f5, Line = 0xdadadb, Ink = 0x15161b, Soft = 0x5f6169, Dim = 0x5f6169, Hot = 0xa3142a, Mark = 0x1f4fa0, Bad = 0x9c0c20,
                Fill = 0xa3142a, FillInk = 0xffffff, Track = 0xe3e3e4, Row = 0xf3e0e3, Theirs = 0x939496, Low = 0x6f1020, Side = 0x6f1020, Rule = new[] { 0xc4122b } },
            new() { Id = "frost", Face = "road", Round = 10f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x0c2444, Tag = 0xffffff, Cell = 0xf4f5f6, Line = 0xd8dcdf, Ink = 0x0d2238, Soft = 0x52667c, Dim = 0x52667c, Hot = 0x0a5fa8, Mark = 0x0a6a4e, Bad = 0xb3261e,
                Fill = 0x0a5fa8, FillInk = 0xffffff, Track = 0xe2e4e7, Row = 0xdfeaf4, Theirs = 0x9099a3, Low = 0x0c2444, Side = 0x0c2444, Rule = new[] { 0x5fa6d8 } },
            // occasion-sets-v2 (jacob 12-26): 결승 무대 and 개막전
            new() { Id = "medal", Face = "facup", Light = false, Round = 0f, Bg = 0x0d1f17, Bg2 = 0x0d1f17, Head = 0x0a2419, Tag = 0xfff3cf, Cell = 0x1c2c22, Line = 0x3d493c, Ink = 0xfff3cf, Soft = 0xc8c0a0, Dim = 0xc8c0a0, Hot = 0xe2b85a, Mark = 0x8fe0b4, Bad = 0xff947f,
                Fill = 0xe2b85a, FillInk = 0x0d1f17, Track = 0x344134, Row = 0x404427, Theirs = 0x92947c, Low = 0x0a2419, Side = 0x0a2419, Rule = new[] { 0xe2b85a } },
            new() { Id = "debut", Face = "liga", Round = 8f, Bg = 0xfffaf0, Bg2 = 0xfffaf0, Head = 0xf2bf55, Tag = 0x16233f, Cell = 0xf5f0e8, Line = 0xdad8d4, Ink = 0x16233f, Soft = 0x5e636d, Dim = 0x5e636d, Hot = 0xb93515, Mark = 0x1c5fb4, Bad = 0xa3240f,
                Fill = 0xb93515, FillInk = 0xffffff, Track = 0xe3e0db, Row = 0xf6e0d4, Theirs = 0x94979f, Low = 0x16233f, Side = 0xf2bf55, Rule = new[] { 0xe8562f } },
            // docu-set-v1 (jacob 12-27 '이대로 만들기'): 구단 다큐, goes with the app theme of that name; its field is the ground at night
            new() { Id = "docu", Face = "facup", Light = false, Round = 8f, Bg = 0x0d0c0f, Bg2 = 0x0d0c0f, Head = 0x0d0c0f, Tag = 0xf5f2ee, Cell = 0x1f1b21, Line = 0x322d35, Ink = 0xf5f2ee, Soft = 0xc6c0bb, Dim = 0xb9b3ae, Hot = 0xff8d84, Mark = 0x7ee2a4, Bad = 0xff9b92,
                Fill = 0xff8d84, FillInk = 0x121014, Track = 0x4a454c, Row = 0x332d34, Theirs = 0x8b8388, Low = 0x0d0c0f, Side = 0x141217, Rule = new[] { 0x3a363c } }
        };

        // knit-set-v1 (jacob 12-27 '머플러 한 벌만 먼저'): 응원 머플러, a scarf in the yarn of the managed club and in cream. Its one line of colours is dyed again when the club changes.
        internal const int Cream = 0xf3ead8;
        private static int _club = -1; private static CompArt _knit, _tifo, _tick;
        /// <summary>The sets that are dyed in the club's colour: 응원 머플러, 카드 섹션, 입장권.</summary>
        internal static bool Dyed(string id) => id is "knit" or "tifo" or "tick";
        /// <summary>The club's colour as yarn: cream letters always read on it. A white or grey club knits in charcoal, a yellow one in amber (the same rule as knitInk in live/mod-momentfx.js).</summary>
        internal static int Yarn(int club)
        {
            int r = club >> 16 & 255, g = club >> 8 & 255, b = club & 255, top = Math.Max(r, Math.Max(g, b));
            if (top - Math.Min(r, Math.Min(g, b)) < 31 && top > 89) return 0x2d3440;
            int c = r > 178 && g > r * .6 && b < g * .6 ? r << 16 | (int)(g * .72) << 8 | b : club;
            for (int i = 0; i < 30 && ConceptArt.Contrast(c, Cream) < 5; i++) c = Mix(c, 0, .06); return c;
        }
        internal static CompArt Dye(int club)
        {
            if (club == _club && _knit != null) return _knit;
            int yarn = Yarn(club), hot = yarn; for (int i = 0; i < 30 && ConceptArt.Contrast(hot, 0xf0e6d3) < 5; i++) hot = Mix(hot, 0, .05);
            var k = new CompArt { Id = "knit", Face = "manga", Round = 6f, Bg = 0xfbf6ec, Bg2 = 0xfbf6ec, Head = yarn, Tag = 0xffffff, Cell = 0xf0e6d3, Line = 0xdccfb6, Ink = 0x2a1a17, Soft = 0x5c4d46, Dim = 0x5c4d46, Hot = hot, Mark = 0x1f6a48, Bad = 0x9c1f18,
                Fill = hot, FillInk = 0xffffff, Track = 0xe4dac6, Row = Mix(0xfbf6ec, hot, .15), Theirs = 0x857c72, Low = Mix(yarn, 0, .45), Side = yarn, Rule = new[] { Cream } };
            // card-ticket-v1 (jacob 12-27 '카드 섹션과 입장권'): the cards a stand holds up, and a paper ticket with its stub in the club's colour
            _tifo = new CompArt { Id = "tifo", Face = "facup", Light = false, Round = 6f, Bg = 0x15171d, Bg2 = 0x15171d, Head = 0x15171d, Tag = 0xf4f2ec, Cell = 0x242830, Line = 0x3a3f4a, Ink = 0xf6f4ee, Soft = 0xc9ccd4, Dim = 0xb4b8c2, Hot = 0xf2c230, Mark = 0x8fd6a0, Bad = 0xff9a86,
                Fill = 0xf2c230, FillInk = 0x15171d, Track = 0x444957, Row = 0x343845, Theirs = 0x9298a6, Low = 0x0d0e12, Side = yarn, Rule = new[] { yarn } };
            _tick = new CompArt { Id = "tick", Face = "facup", Round = 4f, Bg = 0xf6f0e4, Bg2 = 0xf6f0e4, Head = 0xf6f0e4, Tag = 0x1a1917, Cell = 0xfffdf8, Line = 0xcfc5b0, Ink = 0x1a1917, Soft = 0x5b554c, Dim = 0x5b554c, Hot = hot, Mark = 0x1f6a48, Bad = 0x9c1f18,
                Fill = hot, FillInk = 0xffffff, Track = 0xd9cfbb, Row = Mix(0xf6f0e4, hot, .15), Theirs = 0x857c6c, Low = 0x1a1917, Side = yarn, Rule = new[] { 0xcfc5b0 } };
            _club = club; return _knit = k;
        }
        /// <summary>How dark a point of knitted cloth is: rows of V stitches, wide x tall each.</summary>
        internal static double Stitch(double x, double y, double wide, double tall)
        {
            double u = Math.Abs(x / wide - Math.Floor(x / wide) - .5), v = y / tall - (.5 - u) * 1.3; v -= Math.Floor(v);
            return v < .2 ? .3 : u < .06 || u > .45 ? .2 : v < .55 ? 0 : .07;
        }

        internal static System.Collections.Generic.IEnumerable<string> Ids { get { foreach (var k in All) yield return k.Id; } }
        internal static CompArt Of(string id, int club) { if (club != 0 && Dyed(id)) Dye(club); return Of(id); }
        internal static CompArt Of(string id) { if (Dyed(id)) { if (_knit == null) Dye(0xd5122e); return id == "knit" ? _knit : id == "tifo" ? _tifo : _tick; } foreach (var k in All) if (k.Id == id) return k; return null; }
        /// <summary>The theme whose figures it shares in infm/board-figures.bin; any other name comes back as it is.</summary>
        internal static string FaceOf(string id) => Of(id)?.Face ?? id;
        /// <summary>The line under a title band at x of w.</summary>
        internal int RuleAt(float x, float w) => Rule[Math.Clamp((int)(x / w * Rule.Length), 0, Rule.Length - 1)];

        private static int Mix(int a, int b, double t) => ConceptArt.Mix(a, b, t);

        // 1600 x 420 units that cover any field, as in dev/comp/lib8.js; Lean = the part that stays in a narrow one, 0 its left and 1 its right end.
        private const double UnitsW = 1600, UnitsH = 420;
        private double Lean => Id switch { "roar" => .7, "liga" or "sce" or "dsc" => 1, "duel" => .82, "frost" or "debut" => .95, _ => .5 };

        private static readonly int[] Ours = { 1, 0, 2, 1, 0, 1, 2, 0, 3, 1, 1, 2, 0, 3, 2 }, Yours = { 0, 1, 0, 2, 1, 0, 0, 1, 0, 0, 2, 0, 1, 0, 1 };

        /// <summary>The colour of the field at a point; w and h are its size. One symbol in fine lines or in a tone of the ground. Hard edges: At() takes four samples.</summary>
        private int Point(double x, double y, double w, double h)
        {
            double s = Math.Max(w / UnitsW, h / UnitsH), lean = Lean, a = (x - (w - UnitsW * s) * lean) / s, b = (y - (h - UnitsH * s) / 2) / s, fine = Math.Max(1.7, 1.1 / s);   // fine: a line is never thinner than a point of the screen
            if (w > h && lean == .5) a -= (w * .605 - w / 2) / s;   // the wide panel: round the crest, which sits at 92 of 152
            double Far(double cx, double cy) => Math.Sqrt((a - cx) * (a - cx) + (b - cy) * (b - cy));
            bool Ring(double r, double at) => Math.Abs(r - at) < fine / 2;
            switch (Id)
            {
                case "knit":                    // bars of both yarns
                {
                    double bar = Math.Min(42, w / 6); return Mix((int)Math.Floor(x / bar) % 2 == 0 ? Side : Cream, 0, Stitch(x, y, 7, 6) * .8);
                }
                case "tifo":                    // cards held up in the stand: two broad waves of cream through the club's colour
                {
                    const double card = 8; int i = (int)Math.Floor(x / card), j = (int)Math.Floor(y / card); if (x - i * card < 1 || y - j * card < 1) return 0x0d0e12;
                    double wave = (i * .8 + j + 1.6 * Math.Sin(j * .55)) / 5.4; int turn = (i * 73 + j * 151 + i * j * 17) % 11;
                    int ink = ((int)Math.Floor(wave) & 1) == 1 ? 0xf4f2ec : Side; return turn < 3 ? Mix(ink, 0, .07 + .07 * turn) : turn > 8 ? Mix(ink, 0xffffff, .1) : ink;
                }
                case "tick":                    // the stub, torn off along a row of holes
                {
                    double dx = x - 4, dy = y % 9 - 4.5; return dx * dx + dy * dy < 4.4 ? Bg : Side;
                }
                case "docu":                    // the ground at night: sky, one lit mast, the stand, the pitch
                {
                    double sky = h * .46, turf = h * .66, mx = w * (w > h ? .17 : .84), my = h * .13, far = Math.Sqrt((x - mx) * (x - mx) + (y - my) * (y - my) * 1.6) / (w * .62), glow = Math.Max(0, 1 - far); glow *= glow;
                    if (Math.Abs(x - mx) < 7 && Math.Abs(y - my) < 4 && (x + 100) % 3.5 < 2.5) return 0xeef2f4;
                    if (y < sky) return Math.Abs(x - mx) < .8 && y > my ? 0x2c2a31 : Mix(Mix(0x121016, 0x232129, y / sky), 0x8f9aa6, glow * .62);
                    if (y < turf) { double at = Math.Sin(Math.Floor(x / 2.4) * 12.9898 + Math.Floor(y / 2.4) * 78.233) * 43758.5453; int seat = (int)((at - Math.Floor(at)) * 13); return Mix(seat < 2 ? 0x3b3942 : seat < 5 ? 0x24222a : 0x1b1920, 0x8f9aa6, glow * .3); }
                    double lawn = (y - turf) / (h - turf); return Mix(((int)((x - w / 2) / (12 + 26 * lawn) + 50) & 1) == 0 ? 0x24402a : 0x203a26, 0x0d0c0f, lawn * .85);
                }
                case "seri": case "sci":        // cut stone: three facets, a tone apart
                {
                    double one = 640 - (b + 10) * 150 / 440, two = 970 + (b + 10) * 160 / 440; bool blue = Id == "seri";
                    return a < one ? blue ? 0x0c479b : 0xd3b678 : a < two ? blue ? 0x1259b8 : 0xe6d2a0 : blue ? 0x0e4da6 : 0xd3b678;
                }
                case "liga":                    // quarter circles, one small one in yellow
                    if (a > 1360 && b < 210 && Far(1360, 0) < 210) return 0xf5b32c;
                    return a >= 940 && a <= 1360 && Far(940, 420) < 420 || a > 1360 && Far(1780, 0) > 420 ? 0xd23a33 : Side;
                case "bund": return (a % 100 + 100) % 100 < fine * 1.2 ? 0x9d0711 : Side;   // the boards of a stand
                case "roar":                    // a slanted light from the right, one thin broken line
                {
                    double edge = 1080 - (b + 20) * 150 / 460, zig = 330 - Math.Abs((a + 40) % 180 - 90) * .5;
                    if (Math.Abs(b - zig) < fine * .6 && a > 620 && a < 1120) return 0xb9500f; return a > 1420 - b * .5 ? 0xa83700 : a > edge ? 0xc94400 : Side;
                }
                case "road":                    // a bundle of lines that bends across
                {
                    double mid = 215 + 105 * Math.Sin(a / 1600 * 5.6 + 2.5), gap = 20 + 9 * Math.Sin(a / 1600 * 4 + .6), l = (b - mid) / gap; int i = (int)Math.Round(l); return Math.Abs(i) <= 5 && Math.Abs(l - i) * gap < fine / 2 ? 0x059a49 : Side;
                }
                case "facup":                   // the lattice arch over the ground
                {
                    double q = Math.Sqrt((a - 800) * (a - 800) * .62 + (b - 640) * (b - 640)), t = q - 560, band = 46;
                    if (Math.Abs(t) < fine * .7 || Math.Abs(t + band) < fine * .7) return 0xc98c86; if (t > 0 || t < -band) return Side;
                    double k = Math.Atan2(b - 640, (a - 800) * .787) * 560 / band * .72 + 80, f = k - Math.Floor(k), g = -t / band; return Math.Min(Math.Abs(f - g), Math.Abs(1 - f - g)) * band < fine * .5 ? 0xb4686a : Side;
                }
                case "lcup":                    // dots that grow towards the right
                {
                    int r = (int)Math.Floor((b + 8) / 56), c = (int)Math.Floor((a - (r & 1) * 28 + 28) / 56); return Far(c * 56 + (r & 1) * 28, r * 56 + 20) < Math.Max(2 + c * .3, fine) ? 0x0c6a4a : Side;
                }
                case "copa":                    // a deep red disc above, gold rings round it
                {
                    double r = Far(800, -60); if (r < 224) return 0x8e0f2c; for (int i = 0; i < 4; i++) if (Ring(r, 250 + i * 34)) return Mix(Side, 0xd9ab4a, .8 - i * .16); return Side;
                }
                case "pokal":                   // brushed lines
                {
                    double l = (b - 40 - 22 * Math.Sin(a / 260 + b * .002)) / 44; return Math.Abs(l - Math.Round(l)) * 44 < fine / 2 ? 0x1f7a55 : Side;
                }
                case "coppa":                   // three green rings, three red ones
                {
                    double r = Far(800, 185); for (int i = 0; i < 3; i++) { if (Ring(r, 240 + i * 14)) return 0x259057; if (Ring(r, 292 + i * 14)) return 0xb74a54; } return Side;
                }
                case "shield":                  // the plate and its spokes
                {
                    double r = Far(800, 180); if (Ring(r, 205) || Ring(r, 330)) return 0x7480a0; if (r < 205 || r > 330) return Side;
                    double k = (Math.Atan2(b - 180, a - 800) - (r - 205) * .0008) * 12 / Math.PI; return Math.Abs(k - Math.Round(k)) * r * Math.PI / 12 < fine / 2 ? 0x56638a : Side;
                }
                case "sce": { double r = Far(1384, 210); return r < 188 ? 0xd92a0c : Ring(r, 204) ? 0xe8b321 : Side; }   // one large disc with a gold rim
                case "dsc":                     // fine gold lines that rise at the right
                {
                    double at = (a - 1250 - 330 * Math.Pow(Math.Clamp(1 - b / 440, 0, 1), 1.6)) / 26; int i = (int)Math.Round(at); return i is >= 0 and < 8 && Math.Abs(at - i) * 26 < fine / 2 ? 0x9a7f4a : Side;
                }
                case "term":                    // the shots of a match in a low tone: ours stand on the line, theirs hang under it
                {
                    double step = Math.Max(8, w / 15), p = x % step, line = Math.Floor(h * .6); int i = (int)(x / step), up = Ours[i % Ours.Length], down = Yours[i % Yours.Length];
                    if (y >= line && y < line + 1) return 0x4a391b; if (p > step * .7) return Side;
                    return y < line && y > line - h * .14 * up ? 0x3a2a10 : y > line && y < line + 1 + h * .1 * down ? 0x241f17 : Side;
                }
                case "duel":                    // two halves on one jagged seam
                {
                    double seam = b < 92 ? 1010 - (b + 20) * 70 / 112 : b < 126 ? 940 + (b - 92) * 70 / 34 : b < 230 ? 1010 - (b - 126) * 84 / 104 : b < 268 ? 926 + (b - 230) * 62 / 38 : 988 - (b - 268) * 92 / 172;
                    return Math.Abs(a - seam) < fine ? 0xe9e6e1 : a > seam ? 0x17294f : Side;
                }
                case "frost":                   // one large crystal, one small
                {
                    foreach (var (cx, cy, r) in new[] { (1330.0, 170.0, 205.0), (1060.0, 372.0, 64.0) })
                    {
                        double q = Far(cx, cy); if (q > r) continue; double turn = Math.Atan2(b - cy, a - cx) + Math.PI / 2 + (r < 100 ? -.244 : 0), part = Math.PI / 3, near = turn - Math.Round(turn / part) * part, along = Math.Cos(near) * q, off = Math.Abs(Math.Sin(near) * q);
                        if (off < fine / 2 || off < r * .2 && (Math.Abs(along - r * .42 - off * .7) < fine * .6 || Math.Abs(along - r * .68 - off * .75) < fine * .6)) return 0x5a86b0;
                    }
                    return Side;
                }
                case "medal":                   // floodlights, a tone above the ground
                    foreach (var (top, foot) in new[] { (180.0, 520.0), (620.0, 330.0), (1000.0, 1270.0), (1440.0, 1080.0) }) if (Math.Abs(a - top - (foot - top) * (b + 10) / 440) < 14 + 136 * (b + 10) / 440) return 0x133c2b; return Side;
                case "debut":                   // the summer sun, its rays a tone deeper
                {
                    double r = Far(1240, 470); if (r < 250) return 0xe8562f; double k = (Math.Atan2(b - 470, a - 1240) + Math.PI) * 9 / Math.PI - .25; return b < 470 && k - Math.Floor(k) < .5 ? 0xe9b03f : Side;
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
