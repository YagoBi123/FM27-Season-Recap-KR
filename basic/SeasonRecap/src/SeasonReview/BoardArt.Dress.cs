using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;

namespace SeasonReview
{
    /// <summary>board-dress-v1 (jacob 12-23 13:59 KST '다 인게임으로 옮기자'): the overlay themes on the cards drawn inside FM. The web looks are in dev/ovt/*.css; here a
    /// theme is its colours, its own figures (dev/boardart/figures.py), and what lies on the plate and on the field at the right: rays, brick, stitches, a bar code.
    /// Painted once with the still picture, so a worn theme moves exactly what the plain look moves.</summary>
    internal sealed partial class BoardArt
    {
        // ---- figures ----
        private Dictionary<string, BoardArt> _faces; private BoardArt _own; private string _face = "";
        internal void AddFigures(Stream packed)
        {
            using var z = new DeflateStream(packed, CompressionMode.Decompress); using var all = new MemoryStream(); z.CopyTo(all); var b = all.ToArray();
            if (b.Length < 5 || b[0] != 'B' || b[1] != 'L' || b[2] != 'F' || b[3] != '1') throw new InvalidDataException("board figures");
            var faces = new Dictionary<string, BoardArt> { [""] = this }; int at = 5;
            for (int n = b[4]; n > 0; n--)
            {
                string id = System.Text.Encoding.ASCII.GetString(b, at + 1, b[at]); at += 1 + b[at];
                int size = BitConverter.ToInt32(b, at); at += 4; var one = new byte[size]; Array.Copy(b, at, one, 0, size); at += size;
                var face = (BoardArt)MemberwiseClone(); face._own = Read(one); face._face = id; faces[id] = face;
            }
            foreach (var face in faces.Values) face._faces = faces;
        }
        /// <summary>The same letters with the figures of a theme; itself when the theme has none of its own.</summary>
        internal BoardArt Faced(string id) => (id = CompArt.FaceOf(id)) == _face || _faces == null ? this : _faces.TryGetValue(id ?? "", out var face) ? face : _faces[""];
        private Shape Letter(char ch, int weight) => weight == 900 && _own != null && _own._where.ContainsKey(ch) ? _own.Letter(ch) : Letter(ch);

        // ---- colours ----
        internal static Tone Wear(string id, int cloth)
        {
            switch (id)
            {
                case "manga": return new Tone { Wear = id, Light = true, Round = 0f, Slant = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = 0xffd400, Lit = 0x111111, Tag = 0x111111, Ink = 0x111111, Soft = 0x444444, Num = 0xe6202e, Axis = 0x111111,
                    Side = 0xe6202e, Side2 = 0xe6202e, Side3 = 0xe6202e, Ours = 0xe6202e, Ours2 = 0xe6202e, Theirs = 0x2b2b2b, Track = 0xd9dce2, Quiet = 0x444444, Row = 0xffe677, Rail = 0xe3e5ea, Mark = 0x1257b8 };
                case "arcade": return new Tone { Wear = id, Round = 0f, Slant = 0f, Bg = 0x0c0b2e, Bg2 = 0x0c0b2e, Chip = 0xffe24a, Lit = 0x000000, Tag = 0x2ee6ff, Ink = 0xffffff, Soft = 0xc9cbff, Num = 0xffe24a, Axis = 0x5a59d8,
                    Side = 0x2a2890, Side2 = 0x2a2890, Side3 = 0xffe24a, Ours = 0xffe24a, Ours2 = 0xff9d1e, Theirs = 0xff3d8b, Track = 0x2a2890, Quiet = 0xc9cbff, Row = 0x3a2f8f, Rail = 0x2b2a55, Mark = 0x6dff8a };
                case "depart": return new Tone { Wear = id, Round = 6f, Slant = 0f, Bg = 0x15171a, Bg2 = 0x1d2024, Head = 0xffc61a, Lit = 0x15171a, Tag = 0x15171a, Ink = 0xffffff, Soft = 0xc9ced6, Num = 0xffffff, Axis = 0x5a616b,
                    Side = 0x25292e, Side2 = 0x25292e, Side3 = 0xffc61a, Ours = 0xffc61a, Ours2 = 0xffc61a, Theirs = 0x8b929c, Track = 0x34383f, Quiet = 0xc9ced6, Row = 0x4a3c10, Rail = 0x2c3036, Mark = 0x9ad4ff };
                case "najeon": return new Tone { Wear = id, Round = 4f, Slant = 0f, Bg = 0x1b0e0d, Bg2 = 0x2b1512, Lit = 0x8fe8d4, Tag = 0xe9cf8c, Ink = 0xf8efdc, Soft = 0xdcc9a3, Num = 0x8fe8d4, Axis = 0x8a6a38,
                    Side = 0x0a2420, Side2 = 0x0f302b, Side3 = 0x58c9c6, Ours = 0xbff5e6, Ours2 = 0x58c9c6, Theirs = 0xb88f45, Track = 0x3a241a, Quiet = 0xdcc9a3, Row = 0x173b36, Rail = 0x3a241a, Mark = 0xf3c9d8 };
                case "alley": return new Tone { Wear = id, Round = 8f, Slant = 0f, Bg = 0x1d1526, Bg2 = 0x1d1526, Lit = 0xffd95e, Tag = 0x8be8ff, Ink = 0xf6f0ff, Soft = 0xcfc3df, Num = 0xffd95e, Axis = 0x5b4a70,
                    Side = 0x120c1a, Side2 = 0x120c1a, Side3 = 0xff5fab, Ours = 0xff8cc4, Ours2 = 0xff2d8c, Theirs = 0x4fdcff, Track = 0x33263f, Quiet = 0xcfc3df, Row = 0x4a1f3a, Rail = 0x33263f, Mark = 0xffd95e };
                case "snack": return new Tone { Wear = id, Light = true, Round = 4f, Slant = 0f, Bg = 0xfbfaf4, Bg2 = 0xfbfaf4, Head = 0xc3170f, Lit = 0xffe75e, Tag = 0xffffff, Ink = 0x1b1b1b, Soft = 0x4c4a43, Num = 0xc3170f, Axis = 0x8c8778,
                    Side = 0xffe75e, Side2 = 0xffe75e, Side3 = 0xc3170f, Ours = 0xc3170f, Ours2 = 0xc3170f, Theirs = 0x1d4fa8, Track = 0xe0dccd, Quiet = 0x4c4a43, Row = 0xffe75e, Rail = 0xe0dccd, Mark = 0x1f8a4c };
                case "bill": return new Tone { Wear = id, Light = true, Round = 0f, Slant = 0f, Bg = 0xf4f1e8, Bg2 = 0xf4f1e8, Lit = 0x161616, Tag = 0x161616, Ink = 0x161616, Soft = 0x4a473f, Num = 0x161616, Axis = 0x77736a,
                    Side = 0xe6e1d5, Side2 = 0xe6e1d5, Side3 = 0x161616, Ours = 0x161616, Ours2 = 0x161616, Theirs = 0x8a857a, Track = 0xd2ccbe, Quiet = 0x4a473f, Row = 0xdcd7ca, Rail = 0xdcd7ca, Mark = 0xc4161c };
                case "groovy": return new Tone { Wear = id, Light = true, Round = 14f, Slant = 0f, Bg = 0xfff1cf, Bg2 = 0xfff1cf, Head = 0x4a1d0c, Lit = 0xf0a51f, Tag = 0xffe2a0, Ink = 0x4a1d0c, Soft = 0x6e3d26, Num = 0xc2410f, Axis = 0xb98a4a,
                    Side = 0xf7dc9f, Side2 = 0xf7dc9f, Side3 = 0xd9501e, Ours = 0xd9501e, Ours2 = 0xd9501e, Theirs = 0x1f6f6b, Track = 0xecd7a4, Quiet = 0x6e3d26, Row = 0xf7d37c, Rail = 0xecd7a4, Mark = 0x4a1d0c };
                case "jersey":
                {
                    bool pale = Light(cloth) > .55f; int ink = pale ? 0x2a1a16 : 0xffffff, thread = pale ? 0x2a1a16 : 0xfff6e4;
                    return new Tone { Wear = id, Light = pale, Round = 10f, Slant = 0f, Bg = cloth, Bg2 = cloth, Lit = ink, Tag = ink, Ink = ink, Soft = Mix(cloth, ink, .86f), Num = thread, Axis = Mix(cloth, thread, .55f),
                        Side = 0xfff6e4, Side2 = 0xfff6e4, Side3 = thread, Ours = thread, Ours2 = thread, Theirs = Mix(cloth, pale ? 0xffffff : 0x000000, .62f), Track = Mix(cloth, 0x000000, .3f), Quiet = Mix(cloth, ink, .86f),
                        Row = Mix(cloth, pale ? 0xffffff : 0x000000, .3f), Rail = Mix(cloth, pale ? 0xffffff : 0x000000, .24f), Mark = pale ? 0xa11b22 : 0xffd98a };
                }
                case "crst":
                {
                    bool pale = ConceptArt.Pale(cloth); int bg = ConceptArt.Badge(cloth), ink = pale ? 0x15171c : 0xffffff, gold = pale ? 0x15171c : 0xffe08a;
                    return new Tone { Wear = id, Light = pale, Round = 4f, Slant = 0f, Bg = bg, Bg2 = bg, Lit = gold, Tag = gold, Ink = ink, Soft = Mix(bg, ink, .86f), Num = ink, Axis = Mix(bg, ink, .45f),
                        Side = bg, Side2 = bg, Side3 = gold, Ours = ink, Ours2 = ink, Theirs = Mix(bg, ink, pale ? .42f : .46f), Track = pale ? Mix(bg, 0x000000, .16f) : Mix(bg, 0x000000, .4f), Quiet = Mix(bg, ink, .86f),
                        Row = pale ? Mix(bg, 0x000000, .14f) : Mix(bg, 0x000000, .32f), Rail = pale ? Mix(bg, 0x000000, .14f) : Mix(bg, 0x000000, .32f), Mark = pale ? 0xa11b22 : 0xffe08a };
                }
                case "hanji": return new Tone { Wear = id, Light = true, Round = 2f, Slant = 0f, Bg = 0xefe6d2, Bg2 = 0xefe6d2, Lit = 0xa3201a, Tag = 0x17130f, Ink = 0x17130f, Soft = 0x554b3e, Num = 0x17130f, Axis = 0x8f826d,
                    Side = 0xefe6d2, Side2 = 0xefe6d2, Side3 = 0xb3261e, Ours = 0x17130f, Ours2 = 0x17130f, Theirs = 0x94866f, Track = 0xd8ccb2, Quiet = 0x554b3e, Row = 0xdccfb3, Rail = 0xdccfb3, Mark = 0xb3261e };
                case "pure": return new Tone { Wear = id, Light = true, Round = 22f, Slant = 0f, Bg = 0xf5f5f7, Bg2 = 0xf5f5f7, Lit = 0x0060cc, Tag = 0x0060cc, Ink = 0x1d1d1f, Soft = 0x5c5c61, Num = 0x1d1d1f, Axis = 0xaeb2ba,
                    Side = 0xf5f5f7, Side2 = 0xf5f5f7, Side3 = 0x0a6fe0, Ours = 0x0a6fe0, Ours2 = 0x0a6fe0, Theirs = 0x8e8e93, Track = 0xdcdfe6, Quiet = 0x5c5c61, Row = 0xdde9f8, Rail = 0xdcdfe6, Mark = 0x0060cc };
                case "dlab": return new Tone { Wear = id, Round = 0f, Slant = 0f, Bg = 0x1c0e2f, Bg2 = 0x1c0e2f, Lit = 0xff6fa8, Tag = 0xffffff, Ink = 0xffffff, Soft = 0xd6c8ea, Num = 0xffffff, Axis = 0x6a4a92,
                    Side = 0x2a163f, Side2 = 0x2a163f, Side3 = 0xf7478f, Ours = 0xf7478f, Ours2 = 0xf7478f, Theirs = 0x9d86c4, Track = 0x341d52, Quiet = 0xd6c8ea, Row = 0x5c1f4c, Rail = 0x341d52, Mark = 0xffd21f };
                case "metro": return new Tone { Wear = id, Light = true, Round = 4f, Slant = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Lit = 0x1f4fd8, Tag = 0x14161a, Ink = 0x14161a, Soft = 0x4b515a, Num = 0x14161a, Axis = 0x9aa2ae,
                    Side = 0x1f4fd8, Side2 = 0x1f4fd8, Side3 = 0xffffff, Ours = 0x1f4fd8, Ours2 = 0x1f4fd8, Theirs = 0x8a1f3f, Track = 0xdde1e8, Quiet = 0x4b515a, Row = 0xdbe5ff, Rail = 0xdde1e8, Mark = 0x00794a };
                case "isle":   // 잉글랜드 중계: white sheet, purple ink, the club's colour on the title band
                {
                    bool pale = ConceptArt.Pale(cloth); int club = ConceptArt.Badge(cloth), on = pale ? 0x37003c : 0xffffff, ours = pale ? 0x37003c : club;
                    return new Tone { Wear = id, Light = true, Round = 10f, Slant = 0f, Bg = 0xffffff, Bg2 = 0xffffff, Head = club, Lit = on, Tag = on, Ink = 0x37003c, Soft = 0x5c3a62, Num = 0x37003c, Axis = 0xb3a0b7,
                        Side = club, Side2 = club, Side3 = 0xff4f6d, Ours = ours, Ours2 = ours, Theirs = 0xa58fab, Track = 0xe6dde8, Quiet = 0x5c3a62, Row = 0xe4ff1a, Rail = 0xe6dde8, Mark = 0xb3135f };
                }
                case "nova": return new Tone { Wear = id, Round = 0f, Slant = 0f, Bg = 0x0d0fb4, Bg2 = 0x07077c, Lit = 0x4fe0e8, Tag = 0x4fe0e8, Ink = 0xffffff, Soft = 0xdfe4ff, Num = 0xffffff, Axis = 0x4a63ff,
                    Side = 0x05024a, Side2 = 0x05024a, Side3 = 0x4fe0e8, Ours = 0x38d6ff, Ours2 = 0x4b6bff, Theirs = 0xb79dff, Track = 0x05055c, Quiet = 0xdfe4ff, Row = 0x1a35ff, Rail = 0x05055c, Mark = 0xffce54 };
                case "fcut": return new Tone { Wear = id, Round = 0f, Slant = 0f, Bg = 0x12141c, Bg2 = 0x12141c, Lit = 0x1fe06c, Tag = 0x1fe06c, Ink = 0xffffff, Soft = 0xd6dbe6, Num = 0xffffff, Axis = 0x4a5168,
                    Side = 0x1b1046, Side2 = 0x1b1046, Side3 = 0x1fe06c, Ours = 0x1fe06c, Ours2 = 0x1fe06c, Theirs = 0x9aa3b8, Track = 0x31364a, Quiet = 0xd6dbe6, Row = 0x15502f, Rail = 0x31364a, Mark = 0x35d5ff };
                default: return CompArt.Of(id) is { } k ? new Tone { Wear = id, Light = k.Light, Round = k.Round, Slant = 0f, Bg = k.Bg, Bg2 = k.Bg2, Head = k.Head, Lit = k.Tag, Tag = k.Tag, Ink = k.Ink, Soft = k.Soft, Num = k.Light ? k.Ink : k.Hot, Axis = Mix(k.Line, k.Theirs, .5f),
                    Side = k.Side, Side2 = k.Side, Side3 = k.Fill, Ours = k.Hot, Ours2 = k.Hot, Theirs = k.Theirs, Track = k.Track, Quiet = k.Soft, Row = k.Row, Rail = k.Track, Mark = k.Mark } : null;
            }
        }

        /// <summary>The plate of an urgent line in a theme's own strong colour, and what is written on it.</summary>
        internal static (int Plate, int Ink) Alarm(Tone t) => t.Wear switch
        {
            "manga" => (0xd0142a, 0xffffff), "arcade" => (0xc41f63, 0xffffff), "depart" => (0xffc61a, 0x15171a), "najeon" => (0x8e1f3a, 0xffffff), "alley" => (0xc01868, 0xffffff),
            "snack" => (0xc3170f, 0xffffff), "bill" => (0x161616, 0xffffff), "groovy" => (0xb43a0e, 0xffffff), "jersey" or "crst" => t.Light ? (0xa11b22, 0xffffff) : (0xfff6e4, 0x7a0f18),
            "hanji" => (0xa3201a, 0xffffff), "pure" => (0xc4261c, 0xffffff), "dlab" => (0xd12a72, 0xffffff), "metro" => (0xb5300f, 0xffffff), "isle" => (0xc2134f, 0xffffff), "nova" => (0xffffff, 0x0a0a7a), "fcut" => (0x1fe06c, 0x07150c), _ when CompArt.Of(t.Wear) is { } k => (k.Fill, k.FillInk), _ => (0xd4206f, 0xffffff)
        };

        // ---- what lies on the plate; x0 = where this picture starts on the board (0 the plate, 450 the field at the right) ----
        private static void Cloth(Canvas c, Tone t, float band = 26f)
        {
            float Width = c.W / c.S, Height = c.H / c.S;   // this plate
            switch (t.Wear)
            {
                case "arcade": for (float y = 0; y < Height; y += 4f) c.Wash(0, y, Width, 2f, 0xffffff, .045f); break;
                case "depart": for (float y = 44f; y < Height; y += 19f) c.Wash(0, y, Width, 1f, 0x000000, .35f); break;
                case "jersey": Weave(c, 0f, t.Light); for (float x = 46f; x < Width; x += 50f) c.Wash(x, 0, 4f, Height, 0x000000, .12f); break;
                case "alley": Brick(c, 0f); break;
                case "bill": c.Wash(0, 0, 10f, Height, 0x000000, .05f); for (float x = 16f; x < Math.Min(436f, Width); x += 8f) c.Box(x, band + 1f, 4f, 1f, t.Ink, t.Ink); break;
                case "groovy": c.Hoop(16f, Height + 24f, 60f, 9f, 0xfbe2ac); c.Hoop(16f, Height + 24f, 46f, 9f, 0xf9d896); break;
                case "najeon": break;
                case "crst": { int line = Mix(t.Bg, t.Light ? 0x000000 : 0xffffff, .09f); float r = Height > 100f ? 112f : 64f; Badge(c, 392f, 46f, r, 4f, line); Badge(c, 392f, 46f, r * .7f, 2.5f, line); break; }
                case "hanji": Fibres(c); break;
                case "nova": Star(c, 404f, 40f, Height > 100f ? 210f : 150f, 14f, 1.2f, 0x2f55ff, .5f); break;
            }
            if (t.Head >= 0)
            {
                c.Box(0, 0, Width, band, t.Head, t.Head);
                if (t.Wear == "manga") c.Box(0, band, Width, 2.5f, 0x111111, 0x111111);
                if (t.Wear == "snack") for (float x = 9f; x < Width; x += 12f) c.Disc(x, band, 2f, 0xffe75e);
                if (t.Wear == "groovy") { c.Box(0, band, Width, 2f, 0xd9501e, 0xd9501e); c.Box(0, band + 2f, Width, 2f, 0xf0a51f, 0xf0a51f); }
                if (t.Wear == "isle") Zigs(c, 0f, 0f, Width, band, Zig(t), 1.5f);
                if (CompArt.Of(t.Wear) is { } k) for (int n = k.Rule.Length, i = 0; i < n; i++) c.Box(Width * i / n, band - 2.5f, Width / n, 2.5f, k.Rule[i], k.Rule[i]);
            }
        }

        private static void Field(Canvas c, Tone t)
        {
            const float X = Width - PanelW;
            switch (t.Wear)
            {
                case "manga": Rays(c, 92f, 62f, 0xffd400, 0xffe97a); Dots(c, 0f, 0f, 0xe6202e, 2.6f, 7f, 46f); c.Box(0, 0, 3f, Height, 0x111111, 0x111111); break;
                case "arcade": for (float x = 8f; x < PanelW; x += 16f) c.Box(x, 0, 8f, Height, 0x232178, 0x232178); for (float y = 0; y < Height; y += 4f) c.Wash(0, y, PanelW, 2f, 0xffffff, .045f); c.Box(0, 0, 4f, Height, 0x2ee6ff, 0x2ee6ff); break;
                case "depart": c.Box(0, 0, PanelW, Height * .48f, 0x34383f, 0x34383f); c.Box(0, Height * .48f, PanelW, 3f, 0x08090a, 0x08090a); c.Box(0, 0, 4f, Height, t.Head, t.Head); break;
                case "najeon": Shards(c, 0f, 0f, 14f, Height, 7f); Blossom(c, 128f, 82f, 13f); Blossom(c, 34f, 22f, 9f); c.Box(14f, 0, 1.5f, Height, 0xb88f45, 0xb88f45); break;
                case "jersey": Weave(c, X, true); for (float x = 30f; x < PanelW; x += 33f) c.Box(x, 0, 3f, Height, 0xecdfc4, 0xecdfc4); c.Box(0, 0, 3f, Height, Mix(t.Bg, 0, .25f), Mix(t.Bg, 0, .25f)); Stitch(c, 8f, 6f, 8f, Height - 6f, t.Bg); break;
                case "alley": Brick(c, X); Neon(c, 6f, 14f, 6f, Height - 14f, 0x4fdcff); break;
                case "snack": c.Box(0, 0, 3f, Height, 0x1b1b1b, 0x1b1b1b); for (float x = 13f; x < PanelW; x += 14f) for (float y = 8f; y < Height; y += 14f) c.Disc(x, y, 1.6f, 0xf5d233); break;
                case "crst": { int line = Mix(t.Bg, t.Light ? 0x000000 : 0xffffff, .14f); for (int i = 0; i < 4; i++) Badge(c, 92f, 50f, 126f - 25f * i, 3f, line); break; }
                case "hanji": Fibres(c); Brush(c, 6f, 80f, 160f, 30f, Mix(t.Bg, t.Ink, .3f)); break;
                case "pure": c.Disc(92f, 52f, 41f, 0xe1e5ed); break;
                case "dlab": Heat(c, 0f, 0f, PanelW, Height, 25f, 26f); break;
                case "metro": c.Box(0, 49f, PanelW, 6f, 0xffffff, 0xffffff); foreach (float x in new[] { 16f, 138f }) { c.Disc(x, 52f, 10f, 0xffffff); c.Disc(x, 52f, 5.5f, 0x1f4fd8); } c.Disc(92f, 52f, 40f, 0xffffff); break;
                case "bill": for (float y = 6f; y < Height; y += 8f) c.Box(0, y, 1.5f, 4f, t.Ink, t.Ink); Code(c, 16f, 88f, 118f, 9f, t.Ink); break;
                case "groovy": { int[] ring = { 0x4a1d0c, 0xd9501e, 0xf0a51f, 0xfff1cf, 0x1f6f6b }; for (int i = 0; i < ring.Length; i++) c.Disc(92f, 52f, 78f - 9f * i, ring[i]); c.Disc(92f, 52f, 36f, 0xfff1cf); break; }
                case "isle": Zigs(c, 0f, 0f, PanelW, Height, Zig(t), 1.1f); break;
                case "nova": Waves(c, 158f, 112f, 128f, -8f, 5.4f, 1.5f); break;
                case "fcut": Stage(c, 0f, 0f, PanelW, Height, 78f); break;
                default: Pattern(c, t.Wear); break;
            }
        }

        /// <summary>The edge that runs around plate and field.</summary>
        private static void Edge(Canvas c, float x0, Tone t, float tall = Height, float wide = Width)
        {
            void Rect(float inset, float thick, int ink)
            {
                float l = inset - x0, r = wide - inset - x0;
                c.Box(l, inset, r - l, thick, ink, ink); c.Box(l, tall - inset - thick, r - l, thick, ink, ink); c.Box(l, inset, thick, tall - 2 * inset, ink, ink); c.Box(r - thick, inset, thick, tall - 2 * inset, ink, ink);
            }
            switch (t.Wear)
            {
                case "manga": Rect(0f, 3f, 0x111111); break;
                case "arcade": Rect(0f, 2f, 0xffffff); Rect(2f, 1.5f, 0x000000); Rect(3.5f, 1.5f, 0x5a59d8); break;
                case "najeon":
                    Rect(2.5f, 1f, 0xb88f45); Rect(5f, .7f, 0x6f5227);
                    foreach (float x in new[] { 2.5f - x0, wide - 2.5f - x0 }) foreach (float y in new[] { 2.5f, tall - 2.5f }) { float h = x < wide / 2 - x0 ? 1f : -1f, v = y < tall / 2 ? 1f : -1f; c.Box(h > 0 ? x : x - 14f, v > 0 ? y : y - 2f, 14f, 2f, 0xe9cf8c, 0xe9cf8c); c.Box(h > 0 ? x : x - 2f, v > 0 ? y : y - 14f, 2f, 14f, 0xe9cf8c, 0xe9cf8c); }
                    break;
                case "jersey":
                    int thread = x0 > 0f ? t.Bg : t.Num; Stitch(c, 10f - x0, 4f, wide - 10f - x0, 4f, thread); Stitch(c, 10f - x0, tall - 4f, wide - 10f - x0, tall - 4f, thread);
                    Stitch(c, 4f - x0, 10f, 4f - x0, tall - 10f, thread); Stitch(c, wide - 4f - x0, 10f, wide - 4f - x0, tall - 10f, thread); break;
                case "alley":
                    Neon(c, 9f - x0, 3f, wide - 9f - x0, 3f, 0xff5fab); Neon(c, 9f - x0, tall - 3f, wide - 9f - x0, tall - 3f, 0xff5fab); Neon(c, 3f - x0, 9f, 3f - x0, tall - 9f, 0xff5fab); Neon(c, wide - 3f - x0, 9f, wide - 3f - x0, tall - 9f, 0xff5fab); break;
                case "snack": Rect(0f, 1.5f, 0x1b1b1b); break;
                case "groovy": break;
                case "pure" or "isle": break;   // the sets of a competition have none either
                case "nova": Rainbow(c, x0, wide, 0f, 3f); break;
                case "fcut": Rect(0f, 1.6f, 0x2c7c72); break;
                case "bill":   // the paper is torn off at both ends
                    for (int x = 0; x < c.W; x++)
                    {
                        float at = (x + .5f) / c.S + x0, tooth = 3.5f * Math.Abs((at % 8f) / 4f - 1f); int deep = (int)Math.Ceiling(tooth * c.S);
                        for (int y = 0; y < deep; y++) { float a = Clamp(y + 1f - tooth * c.S); c.Px[(y * c.W + x) * 4 + 3] = (byte)(c.Px[(y * c.W + x) * 4 + 3] * a); int low = c.H - 1 - y; c.Px[(low * c.W + x) * 4 + 3] = (byte)(c.Px[(low * c.W + x) * 4 + 3] * a); }
                    }
                    break;
            }
        }

        // ---- the scorer card in a theme (jacob 12-23 '테마마다 맞춰서'): places and letter sizes stay, the colours, the title band, the edge and the field change ----
        private static readonly Dictionary<string, Kit> Kits = new();
        internal static Kit KitFor(string id, int cloth)
        {
            var t = Wear(id, cloth); if (t == null) return null;
            string key = id + (ConceptArt.OfClub(id) ? cloth.ToString("x6") : "");
            lock (Kits)
            {
                if (Kits.TryGetValue(key, out var made)) return made;
                var k = new Kit { Id = key, Wear = t, Bg = t.Bg, Old = t.Track, Quiet = t.Soft, Gold = t.Num, Pink = t.Soft, Mint = t.Mark, Pill = t.Side3, Ink = t.Ink, Text = t.Soft, Side = t.Side, Side2 = t.Side2, Round = t.Round, Digits = id };
                switch (id)
                {
                    case "manga": k.Cell = 0xf1f2f4; k.Old = 0xc4c8d0; k.Gold = 0xd0142a; k.Pink = 0x111111; k.Pill = 0x111111; k.PillInk = 0xffffff; k.Band = 0x111111; k.Mint = 0x1257b8; k.Low = 0x111111; break;
                    case "arcade": k.Cell = 0x1b1962; k.Old = 0x4a48b0; k.Pink = 0x2ee6ff; k.Pill = 0xffe24a; k.PillInk = 0x000000; k.Low = 0x0c0b2e; break;
                    case "depart": k.Cell = 0x25292e; k.Old = 0x4a4f57; k.Gold = 0xffc61a; k.Pill = 0x15171a; k.PillInk = 0xffc61a; k.Band = 0x15171a; k.Low = 0x15171a; break;
                    case "najeon": k.Cell = 0x2f1a16; k.Old = 0x6b4a34; k.Pink = 0xe9cf8c; k.Pill = 0xe9cf8c; k.PillInk = 0x1b0e0d; k.Low = 0x1b0e0d; break;
                    case "alley": k.Cell = 0x120c1a; k.Old = 0x5b4a70; k.Pink = 0x8be8ff; k.Pill = 0xffd95e; k.PillInk = 0x1a1206; k.Low = 0x120c1a; break;
                    case "snack": k.Cell = 0xf0ede0; k.Old = 0xbcb7a6; k.Pink = 0x1b1b1b; k.Pill = 0xffe75e; k.PillInk = 0x8a0d07; k.Band = 0xffffff; k.Mint = 0x1a7540; k.Low = 0xc3170f; break;
                    case "bill": k.Cell = 0xe9e4d8; k.Old = 0xb0aa9a; k.Pink = 0x161616; k.Pill = 0xb8121a; k.PillInk = 0xffffff; k.Mint = 0xb01218; k.Low = 0x161616; break;
                    case "groovy": k.Cell = 0xf7dc9f; k.Old = 0xd6b06a; k.Gold = 0xb43a0e; k.Pink = 0x4a1d0c; k.Pill = 0xf0a51f; k.PillInk = 0x4a1d0c; k.Band = 0xffe2a0; k.Mint = 0x17605c; k.Low = 0x4a1d0c; break;
                    case "crst": k.Cell = t.Light ? Mix(t.Bg, 0xffffff, .3f) : Mix(t.Bg, 0x000000, .28f); k.Old = Mix(t.Bg, t.Ink, .34f); k.Pink = t.Lit; k.Pill = t.Lit; k.PillInk = t.Light ? 0xffffff : 0x10224f; k.Gold = t.Lit; k.Low = Mix(t.Bg, 0, .4f); break;
                    case "hanji": k.Cell = 0xe4d9c0; k.Old = 0xb3a68b; k.Gold = 0xa3201a; k.Pink = 0x17130f; k.Pill = 0xb3261e; k.PillInk = 0xfff4e2; k.Mint = 0xa3201a; k.Low = 0x17130f; break;
                    case "pure": k.Cell = 0xffffff; k.Old = 0xc3c8d1; k.Gold = 0x0060cc; k.Pink = 0x0060cc; k.Pill = 0x0a6fe0; k.PillInk = 0xffffff; k.Mint = 0x0060cc; k.Low = 0x1d1d1f; break;
                    case "dlab": k.Cell = 0x341d52; k.Old = 0x6a4a92; k.Gold = 0xff6fa8; k.Pink = 0xff6fa8; k.Pill = 0xf7478f; k.PillInk = 0x1c0e2f; k.Mint = 0xffd21f; k.Low = 0x1c0e2f; break;
                    case "metro": k.Cell = 0xeef1f6; k.Old = 0xaab2bf; k.Gold = 0x1f4fd8; k.Pink = 0x14161a; k.Pill = 0x1f4fd8; k.PillInk = 0xffffff; k.Mint = 0x00794a; k.Low = 0xffffff; break;
                    case "isle": k.Cell = 0xf3eef4; k.Old = 0xc3b2c7; k.Gold = 0x37003c; k.Pink = 0x5c3a62; k.Pill = 0x37003c; k.PillInk = 0xffffff; k.Band = t.Tag; k.Mint = 0xb3135f; k.Low = 0x37003c; k.Side = k.Side2 = 0xe4ff1a; k.Own = k.Clear = true; k.Band = -1; k.Shift = 212f; k.Strip = 0x37003c; k.Lamp = 0xe4ff1a; k.Badge = 40f; k.BadgeW = 126f; break;
                    case "nova": k.Cell = 0x0a0a96; k.Old = 0x3a4bd8; k.Gold = 0x4fe0e8; k.Pink = 0x4fe0e8; k.Pill = 0xffffff; k.PillInk = 0x0a0a50; k.Mint = 0xffce54; k.Low = 0x05024a; k.Own = k.Far = true; k.Badge = Scorer.SideX + 78f; k.BadgeW = 126f; break;
                    case "fcut": k.Cell = 0x1e2230; k.Old = 0x4a5168; k.Gold = 0x1fe06c; k.Pink = 0x1fe06c; k.Pill = 0xffcf12; k.PillInk = 0x17130a; k.Mint = 0x35d5ff; k.Low = 0x0b0a24; k.Own = true; k.Shift = 216f; k.Badge = 82f; k.BadgeW = 78f; break;
                    case var _ when CompArt.Of(id) is { } o: k.Cell = o.Cell; k.Old = Mix(o.Track, o.Theirs, .5f); k.Gold = o.Hot; k.Pink = o.Hot; k.Pill = o.Fill; k.PillInk = o.FillInk; k.Band = o.Tag; k.Mint = o.Mark; k.Low = o.Low; break;
                    case "jersey": k.Cell = Mix(cloth, t.Light ? 0xffffff : 0x000000, t.Light ? .35f : .28f); k.Old = Mix(cloth, t.Light ? 0x000000 : 0xffffff, .32f); k.Pill = t.Num; k.PillInk = t.Light ? 0xffffff : Mix(cloth, 0, .35f); k.Gold = t.Light ? t.Mark : 0xffe08a; k.Low = Mix(cloth, 0, .35f); break;
                }
                return Kits[key] = k;
            }
        }
        internal const float KitBand = 47f;

        // Behind his photo, and what is seen when there is none.
        private static void KitField(Canvas c, Kit k)
        {
            float w = c.W / c.S, h = c.H / c.S; var t = k.Wear;
            switch (t.Wear)
            {
                case "manga": Rays(c, w * .56f, h * .46f, 0xffd400, 0xffe97a); Dots(c, 0f, 0f, 0xe6202e, 3.4f, 9f, w * .7f); break;
                case "arcade": for (float x = 0f; x < w; x += 24f) c.Box(x, 0, 12f, h, 0x232178, 0x232178); for (float y = 0; y < h; y += 4f) c.Wash(0, y, w, 2f, 0xffffff, .045f); break;
                case "depart": c.Box(0, 0, w, h * .5f, 0x3a3f47, 0x34383f); c.Box(0, h * .5f, w, 3f, 0x08090a, 0x08090a); break;
                case "najeon": Shards(c, w - 26f, 0f, 26f, h - 64f, 7f); Blossom(c, 118f, 52f, 20f); Blossom(c, 70f, h - 58f, 15f); Blossom(c, 176f, 34f, 12f); break;
                case "jersey": Weave(c, 0f, true); for (float x = 18f; x < w; x += 40f) c.Box(x, 0, 4f, h, 0xecdfc4, 0xecdfc4); break;
                case "alley": Brick(c, 0f); break;
                case "snack": for (float x = 11f; x < w; x += 18f) for (float y = 11f; y < h; y += 18f) c.Disc(x, y, 2.4f, 0xf0c81e); break;
                case "crst": { int line = Mix(t.Bg, t.Light ? 0x000000 : 0xffffff, .13f); for (int i = 0; i < 5; i++) Badge(c, w * .56f, h * .46f, 210f - 38f * i, 4f, line); break; }
                case "hanji": Fibres(c); Brush(c, 22f, h * .55f, w + 10f, 92f, Mix(t.Bg, t.Ink, .26f)); break;
                case "pure": c.Disc(w * .54f, h * .46f, 92f, 0xe1e5ed); break;
                case "dlab": Heat(c, 0f, 0f, w, h, 35f, 34f); break;
                case "metro": c.Box(0, h * .5f - 5f, w, 10f, 0xffffff, 0xffffff); foreach (float x in new[] { 34f, w - 34f }) { c.Disc(x, h * .5f, 16f, 0xffffff); c.Disc(x, h * .5f, 9f, 0x1f4fd8); } break;
                case "bill": Code(c, 96f, 22f, 124f, 26f, t.Ink); Code(c, 40f, h - 92f, 90f, 22f, t.Ink); break;
                case "groovy": { int[] ring = { 0x4a1d0c, 0xd9501e, 0xf0a51f, 0xfff1cf, 0x1f6f6b }; for (int i = 0; i < ring.Length; i++) c.Disc(w * .58f, h * .43f, 112f - 9f * i, ring[i]); c.Disc(w * .58f, h * .43f, 70f, 0xfff1cf); break; }
                case "isle": Zigs(c, 0f, 0f, w, h, 0xc9e80a, 1f); break;
                case "nova": Waves(c, w - 6f, h * .62f, 190f, 14f, 8f, 2.1f); break;
                case "fcut": Stage(c, 0f, 0f, w, h, h * .84f); break;
                default: Pattern(c, t.Wear); break;
            }
        }

        /// <summary>The field of a competition's set (CompArt.cs) over the whole picture.</summary>
        private static void Pattern(Canvas c, string wear)
        {
            if (CompArt.Of(wear) is not { } k) return;
            double step = 1 / (double)c.S, w = c.W * step, h = c.H * step;
            for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++) c.Blend(x, y, k.At(x * step, y * step, step, w, h), 1f);
        }

        // ---- 잉글랜드 중계, 유럽 대항전 중계, 축구 게임 카드 (ovt-v4) ----
        private static int Zig(Tone t) => Mix(t.Head, ConceptArt.Pale(t.Head) ? 0x000000 : 0xffffff, ConceptArt.Pale(t.Head) ? .12f : .16f);
        private static readonly float[] Bolt = { 0, 0, 36, 0, 86, 62, 68, 60, 122, 128, 78, 128, 22, 58, 42, 60 };
        // Slanted pieces like the hair of a mane, three across a strip.
        private static void Zigs(Canvas c, float left, float top, float wide, float tall, int ink, float k)
        {
            foreach (var (x, y, s, a) in new[] { (-.12f, -.1f, 110f, 1f), (.3f, -.35f, 92f, .8f), (.62f, .18f, 110f, .7f) })
            {
                float z = tall / s * k; var p = new float[Bolt.Length]; for (int i = 0; i < p.Length; i += 2) { p[i] = left + wide * x + Bolt[i] * z; p[i + 1] = top + tall * y + Bolt[i + 1] * z; }
                Poly(c, p, ink, a, left, top, left + wide, top + tall);
            }
        }
        // A filled outline inside a frame, soft at its edges.
        private static void Poly(Canvas c, float[] p, int ink, float a, float l, float t, float r, float b, Canvas from = null, float fx = 0f, float fy = 0f)   // from: a picture in place of the one colour
        {
            const int Sub = 4; float x0 = 1e9f, x1 = -1e9f, y0 = 1e9f, y1 = -1e9f; for (int i = 0; i < p.Length; i += 2) { x0 = Math.Min(x0, p[i]); x1 = Math.Max(x1, p[i]); y0 = Math.Min(y0, p[i + 1]); y1 = Math.Max(y1, p[i + 1]); }
            int left = Math.Max(0, (int)(Math.Max(x0, l) * c.S)), right = Math.Min(c.W, (int)Math.Ceiling(Math.Min(x1, r) * c.S)); if (right <= left) return; var row = new float[right - left]; var cut = new float[p.Length];
            for (int j = Math.Max(0, (int)(Math.Max(y0, t) * c.S)); j < Math.Min(c.H, Math.Min(y1, b) * c.S); j++)
            {
                Array.Clear(row, 0, row.Length);
                for (int s = 0; s < Sub; s++)
                {
                    float y = (j + (s + .5f) / Sub) / c.S; int n = 0;
                    for (int i = 0, q = p.Length - 2; i < p.Length; q = i, i += 2) if (p[i + 1] > y != p[q + 1] > y) cut[n++] = (p[i] + (y - p[i + 1]) / (p[q + 1] - p[i + 1]) * (p[q] - p[i])) * c.S;
                    Array.Sort(cut, 0, n);
                    for (int i = 0; i + 1 < n; i += 2) for (int x = Math.Max(left, (int)cut[i]); x < Math.Min(right, cut[i + 1]); x++) row[x - left] += Clamp(Math.Min(x + 1, cut[i + 1]) - Math.Max(x, cut[i])) / Sub;
                }
                for (int x = left; x < right; x++) if (row[x - left] > 0f)
                {
                    if (from != null) { int at = (Math.Clamp(j - (int)Math.Round(fy * c.S), 0, from.H - 1) * from.W + Math.Clamp(x - (int)Math.Round(fx * c.S), 0, from.W - 1)) * 4; ink = from.Px[at] << 16 | from.Px[at + 1] << 8 | from.Px[at + 2]; }
                    c.Blend(x, j, ink, row[x - left] * a);
                }
            }
        }
        // The outline of a five-pointed star with round corners.
        private static void Star(Canvas c, float cx, float cy, float r, float turn, float thick, int ink, float a)
        {
            const float K = .52f; var p = new (float X, float Y)[10]; for (int i = 0; i < 10; i++) { double g = (turn - 90 + i * 36) * Math.PI / 180, q = i % 2 == 1 ? r * K : r; p[i] = (cx + (float)(Math.Cos(g) * q), cy + (float)(Math.Sin(g) * q)); }
            int blend = a >= 1f ? ink : -1; float lx = 0f, ly = 0f; bool first = true; float fx = 0f, fy = 0f;
            void To(float x, float y) { if (first) { first = false; fx = x; fy = y; } else Line(lx, ly, x, y); lx = x; ly = y; }
            void Line(float x0, float y0, float x1, float y1)
            {   // only what can be seen
                float m = thick + 1f, w = c.W / c.S, h = c.H / c.S; if (Math.Max(x0, x1) < -m || Math.Min(x0, x1) > w + m || Math.Max(y0, y1) < -m || Math.Min(y0, y1) > h + m) return;
                int parts = Math.Max(1, (int)(Math.Max(Math.Abs(x1 - x0), Math.Abs(y1 - y0)) / 24f));
                for (int i = 0; i < parts; i++) { float u = i / (float)parts, v = (i + 1f) / parts, ax = x0 + (x1 - x0) * u, ay = y0 + (y1 - y0) * u, bx = x0 + (x1 - x0) * v, by = y0 + (y1 - y0) * v; if (blend >= 0) c.Stroke(ax, ay, bx, by, thick, ink); else Thin(c, ax, ay, bx, by, thick, ink, a); }
            }
            for (int i = 0; i < 10; i++)
            {
                var (o, b, e) = (p[i], p[(i + 9) % 10], p[(i + 1) % 10]); float f = i % 2 == 1 ? .22f : .16f, sx = o.X + (b.X - o.X) * f, sy = o.Y + (b.Y - o.Y) * f, ex = o.X + (e.X - o.X) * f, ey = o.Y + (e.Y - o.Y) * f;
                To(sx, sy); for (int k = 1; k <= 5; k++) { float t = k / 5f, s = 1f - t; To(s * s * sx + 2f * s * t * o.X + t * t * ex, s * s * sy + 2f * s * t * o.Y + t * t * ey); }
            }
            Line(lx, ly, fx, fy);
        }
        private static void Thin(Canvas c, float x0, float y0, float x1, float y1, float thick, int ink, float a)
        {
            x0 *= c.S; y0 *= c.S; x1 *= c.S; y1 *= c.S; float r = thick * c.S / 2f, dx = x1 - x0, dy = y1 - y0, len = dx * dx + dy * dy; if (len <= 0f) return;
            for (int j = Math.Max(0, (int)(Math.Min(y0, y1) - r - 1)); j < Math.Min(c.H, Math.Max(y0, y1) + r + 1); j++) for (int i = Math.Max(0, (int)(Math.Min(x0, x1) - r - 1)); i < Math.Min(c.W, Math.Max(x0, x1) + r + 1); i++)
            { float t = ((i + .5f - x0) * dx + (j + .5f - y0) * dy) / len; if (t < 0f || t >= 1f) continue; float u = i + .5f - x0 - dx * t, v = j + .5f - y0 - dy * t; c.Blend(i, j, ink, a * Clamp(r + .5f - (float)Math.Sqrt(u * u + v * v))); }
        }
        private static readonly int[] Beams = { 0x5a49c8, 0xc9b8ff, 0x6a35d8, 0xb79dff, 0xff3f8e, 0xffce54, 0x8dff7a, 0x45ffd2, 0x35d5ff, 0x2f8dff, 0x1e55f0, 0x1536b8 };
        // Lines of light in the shape of a star, one inside the other.
        private static void Waves(Canvas c, float cx, float cy, float r, float turn, float step, float thick) { for (int i = 0; i < Beams.Length; i++) Star(c, cx, cy, r - i * step, turn, thick * (i is >= 4 and <= 9 ? 1f : .7f), Beams[i], 1f); }
        private static readonly int[] Bow = { 0xff7a4a, 0xffd84a, 0x37e6a4, 0x27d8ff, 0x4b6bff };
        private static void Rainbow(Canvas c, float x0, float wide, float top, float thick)
        {
            for (float x = Math.Max(0f, -x0); x < Math.Min(c.W / c.S, wide - x0); x += 3f) { float u = Clamp((x + x0) / wide) * 3.999f; int i = (int)u, ink = Mix(Bow[i], Bow[i + 1], u - i); c.Box(x, top, 3f, thick, ink, ink); }
        }
        // The stage where a player card is turned over: purple light from behind, streaks flying out of it, grass in front.
        private static void Stage(Canvas c, float left, float top, float wide, float tall, float floor)
        {
            float cx = left + wide * .56f, cy = top + tall * .46f, far = Math.Max(wide, tall) * .62f;
            for (int j = 0; j < c.H; j++) for (int i = 0; i < c.W; i++) { float x = (i + .5f) / c.S - cx, y = (j + .5f) / c.S - cy; c.Blend(i, j, Mix(0x7a45d8, 0x150c3a, Clamp((float)Math.Sqrt(x * x + y * y) / far)), 1f); }
            for (int i = 0; i < 26; i++) { double g = i * 2.399; float q = far * (.45f + i * 37 % 23 / 23f * .8f), len = far * (.1f + i * 17 % 11 / 11f * .16f); float x = cx + (float)Math.Cos(g) * q, y = cy + (float)Math.Sin(g) * q; Thin(c, x, y, x + (float)Math.Cos(g) * len, y + (float)Math.Sin(g) * len, i % 3 == 0 ? 2f : 1.2f, i % 4 == 0 ? 0xffffff : 0xb79dff, .75f); }
            for (float y = floor; y < top + tall; y += 1f) c.Box(left, y, wide, 1f, 0x1c7a36, 0x1c7a36);
            for (int i = -4; i <= 4; i += 2) Poly(c, new[] { cx + i * wide * .1f, floor, cx + (i + 1) * wide * .1f, floor, cx + (i + 1) * wide * .22f, top + tall, cx + i * wide * .22f, top + tall }, 0x2f9a48, 1f, left, floor, left + wide, top + tall);
        }

        // The lines of a badge: flat top, straight sides, a point below. r = half its height.
        private static void Badge(Canvas c, float x, float y, float r, float thick, int ink)
        {
            float w = r * .82f, top = y - r, low = y + r * .2f; c.Stroke(x - w, top, x + w, top, thick, ink);
            foreach (float side in new[] { -w, w })
            {
                c.Stroke(x + side, top, x + side, low, thick, ink); float px = x + side, py = low;
                for (int i = 1; i <= 14; i++) { float t = i / 14f, s = 1f - t, qx = x + side * (s * s + 2f * s * t), qy = s * s * low + 2f * s * t * (y + r * .72f) + t * t * (y + r); c.Stroke(px, py, qx, qy, thick, ink); px = qx; py = qy; }
            }
        }
        // Korean paper: long fibres, a lighter and a darker one in turn, always in the same places.
        private static void Fibres(Canvas c)
        {
            float w = c.W / c.S, h = c.H / c.S; int n = (int)(w * h / 620f);
            for (int i = 0; i < n; i++)
            {
                float x = i * 7919 % 997 / 997f * w, y = i * 1543 % 991 / 991f * h; double turn = i * 2.4;
                for (int k = 0; k < 3; k++) { float x2 = x + 5f * (float)Math.Cos(turn), y2 = y + 5f * (float)Math.Sin(turn); c.Stroke(x, y, x2, y2, .6f, (i & 1) == 0 ? 0xdfd3b8 : 0xf8f1e1); x = x2; y = y2; turn += .5; }
            }
        }
        // One pull of a brush: full where it starts, dry and split where it ends.
        private static void Brush(Canvas c, float x, float y, float wide, float tall, int ink)
        {
            for (int j = Math.Max(0, (int)((y - tall) * c.S)); j < Math.Min(c.H, (y + tall) * c.S); j++) for (int i = Math.Max(0, (int)(x * c.S)); i < Math.Min(c.W, (x + wide) * c.S); i++)
            {
                float u = ((i + .5f) / c.S - x) / wide, v = (j + .5f) / c.S - y, half = tall * .5f * (1f - .22f * u) * Math.Min(1f, .55f + u * 6f) + tall * .04f * (float)Math.Sin(u * 9f), dry = Math.Max(0f, u - .45f) / .55f;
                float hair = .5f + .3f * (float)Math.Sin(v * 60f / tall + 1.3f) + .2f * (float)Math.Sin(v * 143f / tall + u * 3f); c.Blend(i, j, ink, Clamp((half - Math.Abs(v)) * c.S + .5f) * (1f - .9f * Clamp((dry - hair) * 6f + .5f)));
            }
        }
        // Squares of a heat map, warm in the middle of the right.
        private static void Heat(Canvas c, float left, float top, float wide, float tall, float step, float high)
        {
            int row = 0; for (float y = top; y < top + tall; y += high, row++) { int col = 0; for (float x = left; x < left + wide; x += step, col++) { int ink = Mix(0x2a1642, 0xf7478f, .04f + (col * 7 + row * 11 + col * row) % 10 * .05f); c.Box(x + 1f, y + 1f, step - 2f, high - 2f, ink, ink); } }
        }

        // Dots of a printed page, smaller towards the right; wide = where they end.
        private static void Dots(Canvas c, float left, float top, int ink, float radius, float step, float wide)
        {
            int row = 0; for (float y = top + step / 2f; y < c.H / c.S + radius; y += step * .8f, row++) for (float x = left + (row % 2 == 0 ? 0f : step / 2f); x < left + wide; x += step) { float r = radius * (1f - (x - left) / wide); if (r > .35f) c.Disc(x, y, r, ink); }
        }
        private static void Rays(Canvas c, float cx, float cy, int one, int two)
        {
            for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++)
            {
                double dx = (x + .5) / c.S - cx, dy = (y + .5) / c.S - cy, turn = (Math.Atan2(dy, dx) / Math.PI * 18 + 36) % 2, far = Math.Sqrt(dx * dx + dy * dy) * c.S * Math.PI / 18;
                float a = Clamp((float)((turn < 1 ? Math.Min(turn, 1 - turn) : -Math.Min(turn - 1, 2 - turn)) * far) + .5f); c.Blend(x, y, Mix(two, one, a), 1f);
            }
        }
        private static void Weave(Canvas c, float x0, bool light)
        {
            for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++)
            {
                float u = (x + .5f) / c.S + x0, v = (y + .5f) / c.S; if ((u + v) % 4f < 2f) c.Blend(x, y, 0xffffff, light ? .10f : .05f); if ((u - v + 4000f) % 4f < 2f) c.Blend(x, y, 0x000000, light ? .03f : .07f);
            }
        }
        private static void Brick(Canvas c, float x0)
        {
            float right = c.W / c.S; int row = 0;
            for (float y = -4f; y < c.H / c.S; y += 18f, row++) { c.Box(0, y, right, 1.5f, 0x0c0811, 0x0c0811); for (float x = (row % 2 == 0 ? 0f : 23f) - x0 % 46f - 46f; x < right; x += 46f) c.Box(x, y, 1.5f, 18f, 0x0c0811, 0x0c0811); }
        }
        private static void Neon(Canvas c, float x, float y, float x2, float y2, int ink)
        {
            // a tube: its light falls off around it
            for (int j = Math.Max(0, (int)((Math.Min(y, y2) - 7f) * c.S)); j < Math.Min(c.H, (Math.Max(y, y2) + 7f) * c.S); j++) for (int i = Math.Max(0, (int)((Math.Min(x, x2) - 7f) * c.S)); i < Math.Min(c.W, (Math.Max(x, x2) + 7f) * c.S); i++)
            {
                float px = (i + .5f) / c.S, py = (j + .5f) / c.S, dx = px - Math.Max(Math.Min(x, x2), Math.Min(Math.Max(x, x2), px)), dy = py - Math.Max(Math.Min(y, y2), Math.Min(Math.Max(y, y2), py)), far = (float)Math.Sqrt(dx * dx + dy * dy), glow = Clamp(1f - far / 7f);
                c.Blend(i, j, ink, .42f * glow * glow);
            }
            c.Stroke(x, y, x2, y2, 2f, ink); c.Stroke(x, y, x2, y2, .8f, Mix(ink, 0xffffff, .75f));
        }
        private static void Stitch(Canvas c, float x, float y, float x2, float y2, int ink)
        {
            float len = Math.Max(Math.Abs(x2 - x), Math.Abs(y2 - y)), dx = (x2 - x) / len, dy = (y2 - y) / len;
            for (float t = 0; t < len; t += 8f) { float e = Math.Min(len, t + 4.5f); if (x + dx * e < -2f || x + dx * t > c.W / c.S + 2f) continue; c.Stroke(x + dx * t, y + dy * t, x + dx * e, y + dy * e, 1.3f, ink); }
        }
        private static readonly int[] Pearl = { 0xbff5e6, 0x58c9c6, 0xd7c6f2, 0x6fc0de, 0xf3c9d8, 0x7fe0c0, 0xe9f3c9, 0xa8e6cf };
        // Mother-of-pearl: small three-cornered pieces with dark joints.
        private static void Shards(Canvas c, float left, float top, float wide, float tall, float seed)
        {
            int n = 0; for (float y = top; y < top + tall; y += 9f)
            {
                float skew = 3f * (float)Math.Sin((y + seed) * 1.7), mid = left + wide * .5f + skew, y2 = Math.Min(top + tall, y + 9f);
                Piece(new[] { left, y, mid, y, left, y2 }); Piece(new[] { mid, y, left + wide, y, left + wide, y2 }); Piece(new[] { mid, y, left + wide, y2, left, y2 });
            }
            void Piece(float[] at) { int ink = Pearl[(n++ * 5 + (int)seed) % Pearl.Length]; float cx = (at[0] + at[2] + at[4]) / 3f, cy = (at[1] + at[3] + at[5]) / 3f; for (int i = 0; i < 6; i += 2) { at[i] += (cx - at[i]) * .13f; at[i + 1] += (cy - at[i + 1]) * .13f; } c.Shape(at, ink); }
        }
        private static void Blossom(Canvas c, float x, float y, float r)
        {
            for (int i = 0; i < 5; i++) { double turn = i * Math.PI * 2 / 5 - Math.PI / 2; c.Disc(x + r * .55f * (float)Math.Cos(turn), y + r * .55f * (float)Math.Sin(turn), r * .42f, Pearl[(i * 3 + 1) % Pearl.Length]); }
            c.Disc(x, y, r * .2f, 0xe9cf8c);
        }
        private static void Code(Canvas c, float x, float y, float wide, float tall, int ink)
        {
            float[] run = { 2f, 2f, 3f, 1f, 1f, 3f, 1f, 2f, 3f, 2f, 1f, 1f }; int i = 0; for (float at = x; at < x + wide; at += run[i % run.Length], i++) if (i % 2 == 0) c.Box(at, y, run[i % run.Length], tall, ink, ink);
        }
    }
}
