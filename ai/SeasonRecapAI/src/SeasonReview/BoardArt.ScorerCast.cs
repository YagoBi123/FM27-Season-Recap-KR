using System;
using System.Collections.Generic;

namespace SeasonReview
{
    // Draw the static competition card once on the worker. The previous and current counts are
    // two small transparent windows. UI transforms change them without rerasterising text.
    internal sealed partial class BoardArt
    {
        private static int Against(int ground) => OnPaper(0xffffff, ground);
        private static int OnPaper(int ink, int ground)
        {
            if (Contrast(ink, ground) >= 4.5) return ink;
            if (Contrast(0x14101c, ground) >= 4.5) return 0x14101c;
            return Contrast(0xffffff, ground) >= 4.5 ? 0xffffff : 0;
        }
        private static int CastClub(int colour) => Light(colour) > .56f ? Mix(colour, 0, .48f) : colour;
        private static void ScorerDress(Kit k, int cloth)
        {
            const int white = 0xffffff;
            string id = k.Wear.Wear;
            k.Side = ConceptArt.Badge(cloth);
            int club = CastClub(k.Side);
            k.Badge = 54f; k.BadgeW = 84f; k.Shift = 220f;
            k.Round = 0f;
            // Main field, cell, text, label, graph, accent, foot, number tile and today's match.
            void Set(int bg, int cell, int ink, int quiet, int graph, int accent, int foot, int tile, int figure, int today)
            {
                k.Bg = bg; k.Cell = cell; k.Ink = ink; k.Quiet = k.Text = quiet; k.Gold = graph; k.Accent = accent;
                k.Old = Mix(cell, ink, .26f); k.Pink = graph; k.Mint = graph;
                k.FootBg = foot; k.FootInk = Against(foot); k.Tile = tile; k.TileInk = figure; k.Today = today; k.TodayInk = Against(today);
            }
            switch (id)
            {
                case "isle": Set(white, 0xefe5f4, 0x340434, 0x73527f, 0xce1266, 0xff2a86, 0x340434, white, 0xff2a86, 0x340434); break;
                case "liga": Set(white, 0xf5f5f7, 0x0a0a0a, 0x5e5e70, 0xce3323, 0xed4835, 0x05051c, white, 0xed4835, 0xdc3827); break;
                case "bund": Set(white, 0xebebed, 0x1d1d1d, 0x5c5c62, club, club, 0x1d1d1d, club, white, club); break;
                case "seri": Set(white, 0xeaf1fc, 0x022b61, 0x506387, 0x135acc, 0x24c8ff, 0x0a3f8c, white, 0x1669e8, 0x145dd2); break;
                case "nova": Set(0x010d93, 0x010d93, white, 0xc3ccff, 0x18e4ff, 0x18e4ff, white, 0x010d93, white, 0x1626ff); k.FootInk = 0x010d93; break;
                case "facup": Set(0xf6f6f4, white, 0x26282b, 0x606468, club, 0xc4121f, 0x3a3d40, 0x3a3d40, white, 0x3a3d40); break;
                case "roar": Set(0x0a0a0a, 0x242427, white, 0xc9c9cf, 0xff9847, 0xff6a00, 0xff6a00, white, 0x0a0a0a, 0xff6a00); k.FootInk = k.TodayInk = 0x0a0a0a; break;
                case "road": Set(0x0a0a0a, 0x242427, white, 0xc9c9cf, 0x69ef85, 0x1edc3c, 0x1edc3c, white, 0x0a0a0a, 0x1edc3c); break;
                case "lcup": Set(white, 0xe4f1ea, 0x0d2b1c, 0x3d5a4c, 0x006e3a, 0x00864a, 0x007a43, white, 0x0b1a5a, club); break;
                case "shield": Set(0xb30d18, 0x7a0a12, white, 0xffe0e3, 0xf3d27a, 0xf3d27a, white, 0xf3d27a, 0x7a0a12, 0xf3d27a); k.FootInk = 0x7a0a12; break;
                case "pokal": Set(0x034c43, 0x07302f, white, 0xb6f0dc, 0xd9b56a, 0xd9b56a, 0xb6f0dc, 0xd9b56a, 0x012023, 0xd9b56a); break;
                case "copa": Set(0xd6002a, 0x1a1033, white, 0xffd4dd, 0xff899c, 0xff3a5e, white, white, 0x1a1033, 0xd6002a); k.FootInk = 0x1a1033; break;
                case "coppa": Set(0xfbfaf6, 0xfbfaf6, 0x12235c, 0x4e5a85, 0x08753a, 0xc4231f, 0x12235c, 0x12235c, white, 0x12235c); break;
                case "sce": Set(0x23103c, 0x3d1f61, white, 0xe2d6f2, 0xffb347, 0xff5a1f, 0xff5a1f, 0xff5a1f, 0x23103c, 0xff5a1f); k.FootInk = k.TodayInk = 0x23103c; break;
                case "sci": Set(0x0a35e8, 0x071a78, white, 0xdbe6ff, 0x54dcff, 0x54dcff, white, 0x0a35e8, white, 0x54dcff); k.FootInk = 0x071a78; break;
                case "dsc": Set(white, white, 0x15171b, 0x50545c, 0xc50000, 0xdd0000, 0xffce00, 0xdd0000, white, 0xdd0000); break;
            }
        }

        // Width is linear in type size. Keep complete names even at the extremes of the data.
        private static void CastText(BoardArt art, Canvas g, string text, int weight, float size, float x, float cy, float room, int colour, float align = 0f)
        {
            if (string.IsNullOrEmpty(text) || room <= 1f) return;
            float width = art.Measure(text, weight, size);
            if (width > room) { size *= room / width; width = room; }
            art.Text(g, text, weight, size, x + (room - width) * align, cy + .356f * size, colour);
        }

        // Use the height already reserved for the name before shrinking below body size.
        private static void CastName(BoardArt art, Canvas c, string name, int weight, float size, float x, float y, float room, int ink)
        {
            if (art.Measure(name, weight, 12) > room)
            {
                int split = -1;
                for (int i = 1; i < name.Length - 1; i++)
                    if (name[i] == ' ' && (split < 0 || Math.Abs(i * 2 - name.Length) < Math.Abs(split * 2 - name.Length))) split = i;
                if (split < 0 && name.Length > 1)
                {
                    split = name.Length / 2;
                    if (char.IsLowSurrogate(name[split])) split++;
                }
                if (split > 0 && split < name.Length)
                {
                    CastText(art, c, name.Substring(0, split), weight, 14, x, y - 7.5f, room, ink);
                    CastText(art, c, name.Substring(split).TrimStart(), weight, 14, x, y + 7.5f, room, ink);
                    return;
                }
            }
            CastText(art, c, name, weight, size, x, y, room, ink);
        }

        // Outlines are scan lines. Only the two edge pixels of each line are antialiased.
        private static void CastField(Canvas g, float x, float y, float w, float h, int colour, string id, float shape)
        {
            if (shape <= 0f) { g.Box(x, y, w, h, colour, colour); return; }
            float s = g.S;
            for (int j = Math.Max(0, (int)(y * s)); j < Math.Min(g.H, (int)MathF.Round((y + h) * s)); j++)
            {
                float t = Clamp(((j + .5f) / s - y) / h), e = Math.Max(0, shape - Math.Min(t, 1f - t) * h);
                float l = e, r = e;
                switch (id)
                {
                    case "seri": case "dsc": case "pokal": l = shape * (1f - t); r = shape * t; break;
                    case "sci": l = shape * (1f + MathF.Sin(t * MathF.PI * 2f)); r = shape * 2 - l; break;
                    case "lcup": l = r = t > .75f ? w * .5f * (1f - MathF.Sqrt((1f - t) * 4f)) : 0f; break;
                    case "roar": case "shield": break;
                    default: l = r = shape - MathF.Sqrt(Math.Max(0, shape * shape - e * e)); break;
                }
                float a = (x + l) * s, b = (x + w - r) * s;
                for (int i = Math.Max(0, (int)a); i < g.W && i < b; i++)
                    if (i >= a && i + 1 <= b) g.Put(i, j, colour, 1f);
                    else g.Blend(i, j, colour, Math.Min(i + 1 - a, b - i));
            }
        }

        internal sealed partial class Scorer
        {
            private const float CastLeft = 216f, CastRoom = 392f;
            private float CellGap(Kit k) => k.Wear.Wear is "liga" or "bund" or "facup" or "lcup" or "sce" or "nova" or "coppa" or "dsc" ? 0f : 5f;
            private float CellWidth(Kit k) => (CastRoom - (Boxes.Length - 1) * CellGap(k)) / Math.Max(1, Boxes.Length);
            private float CellX(Kit k, int i) => CastLeft + i * (CellWidth(k) + CellGap(k));
            private (float Fit, float Face, bool Split, bool Stack) HeadLayout(BoardArt art, Kit k)
            {
                string id = k.Wear.Wear;
                float left = CastLeft + (NumberFirst(id) ? 123f : 9f) + Math.Min(104f, art.Measure(PillText, 800, 17f) + 16f) + 4f;
                float face = Helper != "" && Help != "" ? 28f : 0f, room = W - (id == "nova" ? 47f : 17f) - left;
                float head = art.Measure(Head, 700, 15), help = art.Measure(Help, 700, 15);
                float fit = Math.Min(1f, (room - face - 8f) / Math.Max(1, head + help));
                // On a narrow heading, give the long assist its own line beside the minute.
                if (fit < .8f && help > 0)
                {
                    float two = Math.Min(.88f, (room - face) / Math.Max(head, help));
                    if (two < .8f)
                    {
                        // The minute and the goal description share line one. Give the whole second line to the assist.
                        float start = CastLeft + (NumberFirst(id) ? 123f : 9f);
                        return (.88f, start, true, true);
                    }
                    return (two, left, true, false);
                }
                return (fit, left + head * fit + 8f, false, false);
            }
            private static bool NumberFirst(string id) => id is "isle" or "facup" or "bund" or "sce" or "copa" or "sci";
            private static float TopInset(string id) => id is "isle" or "facup" ? 10f : 0f;

            private Layer[] CastLayers(BoardArt art, float scale, Kit k)
            {
                var list = new List<Layer>(8);
                string id = k.Wear.Wear;
                bool raised = NumberFirst(id);
                const int white = 0xffffff;
                float origin = id switch { "nova" => 203f, "copa" => 100f, "seri" or "dsc" or "lcup" => 155f, _ => 179f };
                float width = W - origin, left = CastLeft - origin, y = BoxY, foot = H - 36f;
                var c = Canvas.Empty(width, H, scale); c.Clear = true;
                float radius = id switch { "road" or "copa" => 28f, "roar" => 16f, "isle" => 24f, "shield" => 10f, _ => 0f };
                float top = TopInset(id);
                CastField(c, 0, top, width, foot - top - (id == "nova" ? 5f : 0f), k.Bg, id, radius);
                if (id == "nova") for (int i = 0; i < 6; i++)
                {
                    int line = Mix(k.Bg, i is 1 or 4 ? 0xff2fd0 : i == 2 ? 0xffd23a : k.Accent, .85f - .1f * i);
                    float edgeX = width - 3f - i * 5f;
                    c.Stroke(edgeX, 3, edgeX - 18, 55, 1.6f, line); c.Stroke(edgeX - 18, 55, edgeX, 109, 1.6f, line);
                }
                if (id == "shield") { c.Box(0, 0, width, 4, k.Accent, k.Accent); c.Box(width - 5, 0, 5, foot, k.Accent, k.Accent); }
                if (id == "facup") c.Box(width - 7, top, 7, H - top, k.Side, k.Side);
                if (id == "sci") CastField(c, left + 99, 0, width - left - 96, 116, k.Accent, id, 5);
                if (id == "lcup") c.Box(left + 108, 37, width - left - 108, 80, CastClub(k.Side), CastClub(k.Side));
                // Header space and player space are independent of the length of either name.
                bool band = id is "liga" or "seri" or "dsc" or "lcup" or "bund";
                int header = id switch { "seri" => 0x022b61, "dsc" => 0x15171b, "bund" => Mix(k.Tile, 0, .24f), _ => k.FootBg };
                float tx = left + (raised ? 123f : 9f), ty = top + 19f, end = width - (id == "nova" ? 47f : 17f);
                if (band) c.Box(raised ? left + 112f : 0, 0, raised ? width - left - 112f : width, 37, header, header);
                float portrait = Helper != "" && Help != "" ? 28f : 0f;
                var (fit, face, split, stack) = HeadLayout(art, k);
                float tagY = ty - (stack ? 8f : 0f), tagSize = stack ? 14f : 17f;
                if (stack) tx += portrait;
                float pill = Math.Min(104f, art.Measure(PillText, 800, tagSize) + 16f);
                int tag = id switch { "liga" or "facup" => k.Accent, "isle" => k.Gold, "seri" => 0x24c8ff, "dsc" => 0xffce00, "sci" => 0x071a78, "coppa" => k.Accent, "bund" or "lcup" => white, "copa" => white, _ => k.Gold };
                if (id is "liga" or "facup") { c.Box(tx - 5f, ty - 16f, pill, stack ? 16 : 32, k.Accent, k.Accent); tag = white; }
                CastText(art, c, PillText, 800, tagSize, tx - 5, tagY, pill, OnPaper(tag, id is "liga" or "facup" ? k.Accent : band ? header : k.Bg), .5f);
                float x = tx + pill + 4f;
                int ink = OnPaper(band ? white : id == "sci" ? 0x071a78 : k.Ink, band ? header : k.Bg);
                CastText(art, c, Head, 700, 15 * fit, x + (split && !stack ? portrait : 0), ty - (split ? 8 : 0), end - x - (split && !stack ? portrait : 0), ink);
                float assistX = face - origin + portrait;
                if (Help != "") CastText(art, c, Help, 700, 15 * fit, assistX, ty + (split ? 8 : 0), end - assistX, ink);

                float numberY = raised ? top + 2f : 39f, numberH = 116f - numberY;
                float numberW = 110f, nx = left, nameX = left + 123f;
                int shape = id switch { "roar" or "road" or "pokal" or "dsc" => 12, "copa" => 52, "shield" => 31, _ => 0 };
                if (k.Tile != k.Bg) CastField(c, nx, numberY, numberW, numberH, k.Tile, id, shape);
                if (id == "liga") c.Box(nx + numberW, 48, 2, 60, 0xd6d6db, 0xd6d6db);
                float labelY = numberY + numberH - 11;
                CastText(art, c, Pre + " " + (Under == "호 골" ? "골" : Under), 700, 14, nx + 8, labelY, numberW - 16,
                    k.Tile != k.Bg ? k.TileInk : id == "isle" ? k.Ink : k.Quiet, .5f);
                float nh = numberH - 21;
                if (Was != Now) FigureLayer("past", Was);
                FigureLayer("count", Now);
                void FigureLayer(string key, string number)
                {
                    var d = Canvas.Empty(numberW, nh, scale); d.Clear = true;
                    int weight = id == "nova" ? 600 : id is "roar" or "road" ? 800 : 900;
                    float size = id == "isle" ? 94f : Math.Min(86f, nh * 1.12f);
                    CastText(art, d, number, weight, size, 5, nh * .51f, numberW - 10, id == "isle" ? k.Gold : k.TileInk, .5f);
                    list.Add(new Layer { Id = key, Picture = d.Done(), X = origin + nx, Y = numberY, W = numberW, H = nh, At = .075f, For = Was == Now ? 0f : .42f });
                }
                int nameInk = id == "sci" ? 0x071a78 : id == "lcup" ? white : k.Ink;
                int subInk = id == "sci" ? 0x152e80 : id == "lcup" ? white : k.Quiet;
                CastName(art, c, Name, id == "nova" ? 600 : 800, 29, nameX, 65f + top * .5f, end - nameX, nameInk);
                CastText(art, c, Sub, 600, 17, nameX, 98f + top * .25f, end - nameX, subInk);
                if (Times.Length > 0)
                {
                    float w = CastRoom / Times.Length;
                    for (int i = 0; i < Times.Length; i++)
                    {
                        int ground = i == Times.Length - 1 ? k.Today : k.Cell;
                        c.Box(left + i * w, 121, w - 4, 28, ground, ground);
                        CastText(art, c, Times[i], 800, 16, left + i * w + 3, 135, w - 10, Against(ground), .5f);
                    }
                }
                float footX = id is "isle" or "shield" ? left : 0f, footEnd = width - (id == "isle" ? 16f : id == "facup" ? 7f : 0f);
                CastField(c, footX, foot, footEnd - footX, 36, k.FootBg, id, id is "isle" or "road" or "copa" ? 12f : 0f);
                float total = 0;
                foreach (var r in Foot) total += art.Measure(r.Text, r.Lit ? 800 : 600, 18);
                float fs = 18 * Math.Min(1f, (footEnd - left - 24) / Math.Max(1, total));
                float fx = left + 10;
                foreach (var r in Foot) fx = art.Text(c, r.Text, r.Lit ? 800 : 600, fs, fx, Line(foot, 36, fs), r.Lit ? k.FootInk : OnPaper(Mix(k.FootInk, k.FootBg, .12f), k.FootBg));
                list.Insert(0, new Layer { Id = "plate", Picture = c.Done(), X = origin, W = width, H = H });
                for (int i = 0; i < Boxes.Length; i++)
                {
                    float w = CellWidth(k); var cell = Canvas.Empty(w, 112, scale); cell.Clear = true;
                    int bg = i % 2 == 1 && id is "liga" or "bund" or "lcup" or "sce" or "seri" ? Mix(k.Cell, k.Ink, .055f) : k.Cell;
                    float cut = id switch { "isle" => 11, "seri" => 14, "roar" => 10, "road" => 17, "copa" => 23, _ => 0 };
                    CastField(cell, 0, 0, w, 112, bg, id, cut);
                    if (id == "shield") cell.Box(0, 0, w, 3, k.Accent, k.Accent);
                    if (i > 0 && id is "nova" or "facup" or "dsc" or "coppa") cell.Stroke(id == "dsc" ? 8 : 1, 8, 1, 103, 1.5f, k.Old);
                    PaintBox(art, cell, Boxes[i], k);
                    list.Add(new Layer { Id = "box" + i, Picture = cell.Done(), X = CellX(k, i), Y = y, W = w, H = 112 });
                }
                if (Wide != null)
                {
                    var b = Canvas.Empty(Room, 112, scale); b.Fill(k.Cell); PaintWide(art, b, k);
                    list.Add(new Layer { Id = "wide", Picture = b.Done(), X = Left + k.Shift, Y = y, W = Room, H = 112 });
                }
                return list.ToArray();
            }

            private Part[] CastParts(BoardArt art, Kit k)
            {
                var list = new List<Part>();
                if (Helper != "" && Help != "") list.Add(Portrait("help", Helper, HeadLayout(art, k).Face, TopInset(k.Wear.Wear) + 7f, 24, 0, k.Old, 0f));
                for (int i = 0; i < Boxes.Length; i++)
                {
                    var p = Boxes[i].Pic;
                    if (p.Kind is "ring" or "climb" or "heap" or "big" or "two") continue;
                    Graph(art, list, "b" + i, p, CellX(k, i) + 9, BoxY + 33, CellWidth(k) - 18, 0, k);
                }
                if (Wide != null) Story(art, list, k);
                for (int i = 0; i < list.Count; i++)
                {
                    var p = list[i]; p.At = 0f;
                    if (p.Move == Move.Pop) p.Move = Move.None;
                    list[i] = p;
                }
                if (Big) list.Add(Sweep(.25f, W, H));
                return list.ToArray();
            }
        }
    }
}
