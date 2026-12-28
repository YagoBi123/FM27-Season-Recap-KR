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
        // comp-look-v1: Band the stops of a title band that runs from one colour to another; Num the large figures when they are not Ink or Hot; Edge how the photo of the scorer card ends (bolt slant disc bar, none = the shared card) and Trim its colours from top to bottom.
        internal int[] Band, Trim; internal int Num = -1; internal string Edge;

        private static readonly CompArt[] All =
        {
            // comp-look-v1 (jacob 12-27 '딱봐도 epl이야', '전부 이대로 만들기'): the leagues and cups in the colours and the build of their own television graphics
            new() { Id = "isle", Face = "isle", Round = 8f, Bg = 0xf5f1f8, Bg2 = 0xf5f1f8, Head = 0x5aa0ff, Tag = 0x37003c, Cell = 0xece4f1, Line = 0xd9cbe0, Ink = 0x2a0a33, Soft = 0x65506e, Dim = 0x65506e, Hot = 0x6a1fc0, Mark = 0x0b6f8f, Bad = 0xc2134f,
                Fill = 0x37003c, FillInk = 0xffffff, Track = 0xe2d8e8, Row = 0xa5f5f6, Theirs = 0x94819c, Low = 0x37003c, Side = 0x4a8bff, Band = new[] { 0x05e3ff, 0x5aa0ff, 0xa477ff }, Num = 0x37003c, Edge = "bolt", Trim = new[] { 0x05e3ff, 0x4a8bff, 0x8a3ff0 }, Rule = new[] { 0x8a3ff0 } },
            new() { Id = "nova", Face = "nova", Light = false, Round = 0f, Bg = 0x070c47, Bg2 = 0x070c47, Head = 0x0a17b0, Tag = 0xffffff, Cell = 0x111a78, Line = 0x3546b4, Ink = 0xffffff, Soft = 0xb4c0f5, Dim = 0xb4c0f5, Hot = 0x7ff0ff, Mark = 0xffd9f2, Bad = 0xff8fb4,
                Fill = 0xffffff, FillInk = 0x0a1172, Track = 0x1a2590, Row = 0x2433b8, Theirs = 0x7f8de0, Low = 0x04073a, Side = 0x0a12a8, Band = new[] { 0x0a17b0, 0x1326e6 }, Num = 0xffffff, Edge = "bar", Trim = new[] { 0x19e0ff, 0x2a5bff }, Rule = new[] { 0x19e0ff, 0xff1fb4, 0xffe14a, 0x19f0ff, 0x2a5bff } },
            new() { Id = "seri", Face = "fcut", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x1747c8, Tag = 0xffffff, Cell = 0xf1f5fb, Line = 0xd3deec, Ink = 0x0a1a3c, Soft = 0x53627f, Dim = 0x53627f, Hot = 0x1a4fd0, Mark = 0x00753c, Bad = 0xc4202b,
                Fill = 0x1a4fd0, FillInk = 0xffffff, Track = 0xdfe7f1, Row = 0xcfdfff, Theirs = 0x8a96ab, Low = 0x0b2a63, Side = 0x0a3fae, Band = new[] { 0x1747c8, 0x2f66ee }, Num = 0x1f5cff, Edge = "slant", Trim = new[] { 0x19d5f5 }, Rule = new[] { 0x19d5f5 } },
            new() { Id = "liga", Face = "liga", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x0b0a1a, Tag = 0xffffff, Cell = 0xf5f3f3, Line = 0xdedadb, Ink = 0x0f0e1c, Soft = 0x625e6b, Dim = 0x625e6b, Hot = 0xcf2a23, Mark = 0x1f57d6, Bad = 0x9a1f1a,
                Fill = 0xd8322b, FillInk = 0xffffff, Track = 0xe6e3e3, Row = 0xffd3d0, Theirs = 0x96929b, Low = 0x0b0a1a, Side = 0xff4b44, Num = 0xe5352d, Edge = "bar", Trim = new[] { 0x0b0a1a }, Rule = new[] { 0xff4b44 } },
            new() { Id = "bund", Face = "dlab", Round = 0f, Bg = 0xececee, Bg2 = 0xececee, Head = 0x2b2c2e, Tag = 0xffffff, Cell = 0xdfdfe2, Line = 0xc4c5c8, Ink = 0x141414, Soft = 0x58595c, Dim = 0x58595c, Hot = 0xbd0010, Mark = 0x1f5f9e, Bad = 0xa8000c,
                Fill = 0xd3010c, FillInk = 0xffffff, Track = 0xd2d3d6, Row = 0xcfd0d4, Theirs = 0x85868a, Low = 0x2b2c2e, Side = 0xd3010c, Num = 0x141414, Edge = "bar", Trim = new[] { 0xe3001b }, Rule = new[] { 0xe3001b } },
            new() { Id = "roar", Face = "nova", Light = false, Round = 0f, Bg = 0x1a1a1b, Bg2 = 0x1a1a1b, Head = 0x0b0b0b, Tag = 0xffffff, Cell = 0x262627, Line = 0x444446, Ink = 0xffffff, Soft = 0xc6c6c6, Dim = 0xc6c6c6, Hot = 0xff8a3c, Mark = 0xffd0a0, Bad = 0xff9a8a,
                Fill = 0xff7a1a, FillInk = 0x140800, Track = 0x3a3a3b, Row = 0x6b3410, Theirs = 0x97938f, Low = 0x0b0b0b, Side = 0x0f0f10, Num = 0xff8a3c, Edge = "bar", Trim = new[] { 0xff6a13 }, Rule = new[] { 0xff6a13 } },
            new() { Id = "road", Face = "road", Light = false, Round = 8f, Bg = 0x1a1d1b, Bg2 = 0x1a1d1b, Head = 0x0c1a15, Tag = 0xffffff, Cell = 0x252a27, Line = 0x424a45, Ink = 0xffffff, Soft = 0xc2ccc6, Dim = 0xc2ccc6, Hot = 0x2bea5e, Mark = 0xc8ff9a, Bad = 0xff9a8a,
                Fill = 0x2bea5e, FillInk = 0x04160b, Track = 0x363d39, Row = 0x12572a, Theirs = 0x8f9a93, Low = 0x0c1a15, Side = 0x0c1a15, Num = 0x2bea5e, Edge = "bar", Trim = new[] { 0x2bea5e }, Rule = new[] { 0x2bea5e } },
            new() { Id = "facup", Face = "facup", Round = 0f, Bg = 0xf6f7f8, Bg2 = 0xf6f7f8, Head = 0xc8102e, Tag = 0xffffff, Cell = 0xe9edef, Line = 0xcfd7db, Ink = 0x1a1416, Soft = 0x5d5558, Dim = 0x5d5558, Hot = 0xb00d27, Mark = 0x1c4f8f, Bad = 0x8a0a10,
                Fill = 0xc8102e, FillInk = 0xffffff, Track = 0xdbe1e4, Row = 0xf8ccd3, Theirs = 0x8f9599, Low = 0x7d0a1c, Side = 0xc8102e, Num = 0xc8102e, Edge = "bar", Trim = new[] { 0xc8102e }, Rule = new[] { 0xffffff } },
            new() { Id = "lcup", Face = "facup", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x0b4a35, Tag = 0xffffff, Cell = 0xf2f6f3, Line = 0xd2ddd6, Ink = 0x0a1a33, Soft = 0x53675c, Dim = 0x53675c, Hot = 0x0b6b3a, Mark = 0x0a1a6b, Bad = 0xa63a1e,
                Fill = 0x0f7a43, FillInk = 0xffffff, Track = 0xdfe8e1, Row = 0xa6efbf, Theirs = 0x8b9891, Low = 0x0b4a35, Side = 0x0b4a35, Num = 0x0b6b3a, Edge = "bar", Trim = new[] { 0x34d870 }, Rule = new[] { 0x34d870 } },
            new() { Id = "copa", Face = "copa", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x17163d, Tag = 0xffffff, Cell = 0xf5f3f5, Line = 0xdcd6de, Ink = 0x17163d, Soft = 0x625c74, Dim = 0x625c74, Hot = 0xc4001f, Mark = 0x805d14, Bad = 0x8e1230,
                Fill = 0xd5042a, FillInk = 0xffffff, Track = 0xe6e1e6, Row = 0xffc9d1, Theirs = 0x9692a2, Low = 0x17163d, Side = 0xe4082f, Num = 0xd5042a, Edge = "disc", Trim = new[] { 0x17163d }, Rule = new[] { 0xe4082f } },
            new() { Id = "pokal", Face = "nova", Round = 0f, Bg = 0xf4faf6, Bg2 = 0xf4faf6, Head = 0x012023, Tag = 0xc8f3df, Cell = 0xe6f2eb, Line = 0xc4d9ce, Ink = 0x00251e, Soft = 0x48655b, Dim = 0x48655b, Hot = 0x034c43, Mark = 0x7a6128, Bad = 0xb3121f,
                Fill = 0x034c43, FillInk = 0xc8f3df, Track = 0xd3e5db, Row = 0xb9ead3, Theirs = 0x84988f, Low = 0x012023, Side = 0x034c43, Num = 0x034c43, Edge = "bar", Trim = new[] { 0xa8926a }, Rule = new[] { 0xa8926a } },
            new() { Id = "coppa", Face = "dlab", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x0f2247, Tag = 0xffffff, Cell = 0xf3f5f7, Line = 0xd6dbe1, Ink = 0x16233f, Soft = 0x56627a, Dim = 0x56627a, Hot = 0x00713a, Mark = 0x137637, Bad = 0xa81f18,
                Fill = 0x00793c, FillInk = 0xffffff, Track = 0xe1e5ea, Row = 0xbfe6cf, Theirs = 0x8f97a5, Low = 0x0f2247, Side = 0x0f2247, Num = 0x00793c, Edge = "slant", Trim = new[] { 0x008c45 }, Rule = new[] { 0x008c45, 0xffffff, 0xcd212a } },
            new() { Id = "shield", Face = "isle", Round = 6f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x0c1a40, Tag = 0xffffff, Cell = 0xf2f4f9, Line = 0xd3dae7, Ink = 0x0b1b45, Soft = 0x546184, Dim = 0x546184, Hot = 0xaf4803, Mark = 0x0a6ba3, Bad = 0xb3261e,
                Fill = 0xb84a00, FillInk = 0xffffff, Track = 0xdfe4ee, Row = 0xffd2ae, Theirs = 0x8a93aa, Low = 0x0c1a40, Side = 0x0c1a40, Num = 0xb84a00, Edge = "bar", Trim = new[] { 0x0c1a40 }, Rule = new[] { 0xff7a1a } },
            new() { Id = "sce", Face = "sce", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x8f0716, Tag = 0xffffff, Cell = 0xf7f3ee, Line = 0xddd3ca, Ink = 0x15110f, Soft = 0x6a5f59, Dim = 0x6a5f59, Hot = 0xb00a1b, Mark = 0x7a5800, Bad = 0xa01000,
                Fill = 0xb00a1b, FillInk = 0xffffff, Track = 0xe9e1da, Row = 0xffe07a, Theirs = 0x98908a, Low = 0x2a0406, Side = 0xc60b1e, Num = 0xb00a1b, Edge = "bar", Trim = new[] { 0xffc400 }, Rule = new[] { 0xffc400 } },
            new() { Id = "dsc", Face = "dsc", Light = false, Round = 0f, Bg = 0x14110a, Bg2 = 0x14110a, Head = 0x0e0e10, Tag = 0xf7efdc, Cell = 0x221d12, Line = 0x4a4029, Ink = 0xf7efdc, Soft = 0xcfc2a4, Dim = 0xcfc2a4, Hot = 0xd8b56a, Mark = 0xf2dfae, Bad = 0xff9a86,
                Fill = 0xd8b56a, FillInk = 0x14110a, Track = 0x3a3220, Row = 0x4a3b19, Theirs = 0x9a9078, Low = 0x0e0e10, Side = 0x0e0e10, Num = 0xd8b56a, Edge = "bar", Trim = new[] { 0xd8b56a }, Rule = new[] { 0xd8b56a } },
            new() { Id = "sci", Face = "fcut", Round = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0x0a1a3c, Tag = 0xf3e3b8, Cell = 0xf7f4ea, Line = 0xddd4ba, Ink = 0x0a1a3c, Soft = 0x5a5f71, Dim = 0x5a5f71, Hot = 0x7d6225, Mark = 0x1a4fc0, Bad = 0xa5161f,
                Fill = 0x8a6a22, FillInk = 0xffffff, Track = 0xe9e3d0, Row = 0xefdba6, Theirs = 0x8e96a5, Low = 0x0a1a3c, Side = 0xdcc38a, Num = 0x8a6a22, Edge = "slant", Trim = new[] { 0xdcc38a }, Rule = new[] { 0xdcc38a } },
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
        internal static bool Dyed(string id) => id is "knit" or "tifo" or "tick" || Single.Of(id)?.Club == true;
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
            Single.Tint(club); if (club == _club && _knit != null) return _knit;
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
        internal static CompArt Of(string id) { if (Single.Of(id) is { } one) return one.Look; if (Dyed(id)) { if (_knit == null) Dye(0xd5122e); return id == "knit" ? _knit : id == "tifo" ? _tifo : _tick; } foreach (var k in All) if (k.Id == id) return k; return null; }
        /// <summary>The theme whose figures it shares in infm/board-figures.bin; any other name comes back as it is.</summary>
        internal static string FaceOf(string id) => Of(id)?.Face ?? id;
        /// <summary>The title band at x of w.</summary>
        internal int HeadAt(double x, double w) => Band == null ? Head : Run(Band, x / w);
        /// <summary>The edge of the photo at y of h.</summary>
        internal int TrimAt(double y, double h) => Run(Trim, y / h);
        private static int Run(int[] stops, double t) { if (stops.Length == 1) return stops[0]; t = Math.Clamp(t, 0, 1) * (stops.Length - 1); int i = Math.Min((int)t, stops.Length - 2); return Mix(stops[i], stops[i + 1], t - i); }
        /// <summary>The sets of a competition whose scorer card stands on the colour of his club (the photo at the left, like the set of the Premier League).</summary>
        internal static bool Cast(string id) => Of(id)?.Edge != null;
        /// <summary>The line under a title band at x of w.</summary>
        internal int RuleAt(float x, float w) => Rule[Math.Clamp((int)(x / w * Rule.Length), 0, Rule.Length - 1)];

        private static int Mix(int a, int b, double t) => ConceptArt.Mix(a, b, t);

        // 1600 x 420 units that cover any field, as in dev/comp/lib8.js; Lean = the part that stays in a narrow one, 0 its left and 1 its right end.
        private const double UnitsW = 1600, UnitsH = 420;
        private double Lean => Id switch { "roar" => .7, "liga" or "sce" or "dsc" or "nova" => 1, "duel" => .82, "frost" or "debut" => .95, _ => .5 };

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
                case "isle": return Run(Trim, y / h);   // sky blue to violet, from top to bottom
                case "nova":                    // the bent corner of a star, eight fine lines that change colour along it
                {
                    foreach (var (cx, cy, turn) in new[] { (1500.0, 90.0, 102.0), (1040.0, 400.0, -78.0) })
                    {
                        double q = turn * Math.PI / 180, p = (a - cx) * Math.Cos(q) - (b - cy) * Math.Sin(q), v = (a - cx) * Math.Sin(q) + (b - cy) * Math.Cos(q); if (Math.Abs(p) > 170) continue;
                        double off = (Math.Sqrt(p * p + 160) * .62 - 20 - v) / 19; int i = (int)Math.Round(off); if (i is < 0 or > 7 || Math.Abs(off - i) * 19 > fine * .62) continue;
                        return Mix(Side, Run(Rule, (p + 170) / 340), .95 - i * .09);
                    }
                    return Mix(Side, 0x1d3cff, Math.Clamp(1 - Far(1300, 210) / 520, 0, 1) * .55);
                }
                case "seri": case "sci":        // cut stone: three facets, a tone apart
                {
                    double one = 640 - (b + 10) * 150 / 440, two = 970 + (b + 10) * 160 / 440; bool blue = Id == "seri";
                    return a < one ? blue ? 0x0a45bb : 0xd3b678 : a < two ? blue ? 0x1a5fd8 : 0xe6d2a0 : blue ? 0x0b49c4 : 0xd3b678;
                }
                case "liga":                    // stacked squares, a tone deeper
                    return b < 140 ? a >= 1060 && a < 1240 || a >= 1420 ? 0xea3b34 : Side : b < 280 ? a >= 1240 && a < 1420 ? 0xea3b34 : Side : a >= 1060 && a < 1240 || a >= 1420 ? 0xea3b34 : Side;
                case "bund": return (a % 100 + 100) % 100 < fine * 1.2 ? 0xb4010b : Side;   // the boards of a stand
                case "roar":                    // two slanted plates of orange from the right
                {
                    double edge = 1080 - (b + 20) * 150 / 460; return a > 1420 - b * .5 ? 0xb84300 : a > edge ? 0xd2520a : Side;
                }
                case "road":                    // a bundle of lines that bends across
                {
                    double mid = 215 + 105 * Math.Sin(a / 1600 * 5.6 + 2.5), gap = 20 + 9 * Math.Sin(a / 1600 * 4 + .6), l = (b - mid) / gap; int i = (int)Math.Round(l); return Math.Abs(i) <= 5 && Math.Abs(l - i) * gap < fine / 2 ? 0x1fae55 : Side;
                }
                case "facup":                   // the lattice arch over the ground
                {
                    double q = Math.Sqrt((a - 800) * (a - 800) * .62 + (b - 640) * (b - 640)), t = q - 560, band = 46;
                    if (Math.Abs(t) < fine * .7 || Math.Abs(t + band) < fine * .7) return 0xe88d9b; if (t > 0 || t < -band) return Side;
                    double k = Math.Atan2(b - 640, (a - 800) * .787) * 560 / band * .72 + 80, f = k - Math.Floor(k), g = -t / band; return Math.Min(Math.Abs(f - g), Math.Abs(1 - f - g)) * band < fine * .5 ? 0xdb4f66 : Side;
                }
                case "lcup":                    // dots that grow towards the right
                {
                    int r = (int)Math.Floor((b + 8) / 56), c = (int)Math.Floor((a - (r & 1) * 28 + 28) / 56); return Far(c * 56 + (r & 1) * 28, r * 56 + 20) < Math.Max(2 + c * .3, fine) ? 0x14714f : Side;
                }
                case "copa": { double r = Far(800, 210); return r < 176 ? 0xffffff : r < 206 ? 0x17163d : Side; }   // the crest on a white disc with a navy rim
                case "pokal":                   // halftone dots that swell and shrink
                {
                    int r = (int)Math.Floor((b + 6) / 48), c = (int)Math.Floor((a - (r & 1) * 24 + 24) / 48); return Far(c * 48 + (r & 1) * 24, r * 48 + 18) < 3 + 14 * (Math.Sin(c * .33 + r * .5) * .5 + .5) ? 0x02302d : Side;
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
                case "sce": { double r = Far(1384, 210); return r < 188 ? 0xdc2a1a : Ring(r, 204) ? 0xffc400 : Side; }   // one large disc with a gold rim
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
