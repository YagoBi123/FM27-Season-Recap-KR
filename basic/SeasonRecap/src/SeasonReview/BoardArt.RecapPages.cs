using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>recap-draw-v2 (coordinator 12-23: draw the other chapters too, one page in memory at a time): one page engine for
    /// chapters 2–7. ReportPanel records what a chapter would build (A3PaintPages) into a Page: the hero band with its tiles,
    /// then rows of boxes side by side, a box being a table, a line chart, a ladder, a run of results, a few label/value lines
    /// or a stack of boxes in one column. Both looks paint the same Page. Crests, faces and clicks are slots laid on top.
    /// System only (runs on a worker).</summary>
    internal sealed partial class BoardArt
    {
        internal enum BoxKind { Table, Line, Ladder, Results, Pairs, Stack, Notes, Bars, Paper, Turns, Streak, Shelf, Meters, Lines, Scatter, Side, Days, Cards, Awards, Fun }

        internal sealed class PageBox
        {
            internal BoxKind Kind; internal string Title, Hint; internal float Weight = 1f;
            internal int Detail = -1;                                   // action index for the box's 전체 보기 (a click slot)
            // Table
            internal string[] Heads; internal float[] Rel; internal string[][] Rows = Array.Empty<string[]>(); internal int Mine = -1, Left = 1;
            internal string[] Badges;                                   // a club badge before the row (club name), or null
            internal int[] BadgeInk;                                    // the badge's disc colour (our club colour, others plain)
            internal float[] Bars; internal int[] BarInk;               // a small bar after the row (0..1; ink 0 ours, 1 plain)
            internal int[] Edge;                                        // left stripe: 1 promotion, 2 play-off, 3 relegation
            internal int[] Picks;                                       // action index per row (a click slot), or null
            internal string Foot;
            // Line: points 0 (top) .. 1 (bottom), < 0 = no point; guides at heights with ink 0 gold, 1 soft gold, 2 plain
            internal float[] Points = Array.Empty<float>(); internal (float At, int Ink)[] Guides = Array.Empty<(float, int)>();
            internal (float From, float To, float Height, string Label)[] Months = Array.Empty<(float, float, float, string)>();
            // Ladder: clubs left to right at heights 0..1 (top = most points); our club ringed
            internal (string Team, float At, bool Ours)[] Clubs = Array.Empty<(string, float, bool)>(); internal string FootRight;
            // Results: W/D/L with score, then the totals line and goals for/against
            internal (char Outcome, int For, int Against)[] Games = Array.Empty<(char, int, int)>(); internal string Total, TotalPoints; internal float Share;
            // Pairs: label, value, ours (gold)
            internal (string Label, string Value, bool Hot)[] Pairs = Array.Empty<(string, string, bool)>();
            internal PageBox[] Kids = Array.Empty<PageBox>();
            // Notes (recap-draw-v3, chapter 6): head + right word on one line, the text wrapped under it, a bar under that (< 0 none)
            internal (string Head, string Text, string Right, float Bar)[] Notes = Array.Empty<(string, string, string, float)>();
            // Bars: one bar per game 0..1; Paper: a headline over a few wrapped lines
            internal float[] Heights = Array.Empty<float>();   // 1 = the season's top crowd, lit (ties too)
            internal string Headline; internal string[] Body = Array.Empty<string>();
            // Table rows may start with a player's face instead of a club badge: a disc with the shirt number or first letter
            internal string[] Faces; internal string[] FaceTags;
            // Cards (recap-draw-v8): the best-XI notes; rows of card indexes, each row with its number of places
            internal Award[] Awards = Array.Empty<Award>();             // award-show-v1: the trophy cabinet
            internal FunBox Fun;                                        // season-fun-v1: the squad board, the tiers, the manager's card
            internal XiCard[] Cards = Array.Empty<XiCard>(); internal (int[] Cards, int Places)[] CardRows = Array.Empty<(int[], int)>();
            // Turns (chapter 5): the games that turned the season, side by side
            internal (string Team, string Note, string Score, char Outcome, string Where)[] Turns = Array.Empty<(string, string, string, char, string)>();
            // Streak: label/value lines, a row of W/D/L chips, a share bar (< 0 none), more lines, run ranges over Total games
            internal (string Label, string Value, bool Hot)[] PairsBelow = Array.Empty<(string, string, bool)>();
            internal char[] Chips = Array.Empty<char>();
            internal (string Label, int First, int Last, int Count)[] Ranges = Array.Empty<(string, int, int, int)>(); internal int Count;
            // Shelf: trophies (a picture slot each) with their caption
            internal (string Id, string Label)[] Trophies = Array.Empty<(string, string)>();
            // Meters: a face, a name, a bar (< 0 none) or gold dots, and a word on the right
            internal (string Face, string Tag, string Name, float Bar, int Dots, string Right, bool Hot)[] Meters = Array.Empty<(string, string, string, float, int, string, bool)>();
            internal string[] MeterTail; internal int[] MeterTailInk;    // a last short word per meter row (a grade), in its own colour
            // recap-draw-v5 (chapter 4)
            internal int BadgeCol = -1;                                 // table: the badge sits in this (empty, narrow) column instead of the row start
            internal string PagerText; internal int PagerPrev = -1, PagerNext = -1;   // table pages: "1~22 / 30" with 이전/다음 click slots
            // Lines: p = label/value, b = bar (F, Hot gold), f = face (A name, B tag) with a bold title C... (A/B), t = a line of text, m = label/bar/value
            internal (char T, string A, string B, float F, bool Hot)[] Items = Array.Empty<(char, string, string, float, bool)>();
            // recap-draw-v6 (chapter 7) more Lines items: h = a big line (Hot gold, else green), w = wrapped text (Hot gold),
            // c = a club row (badge of ItemClub[i], A left, B right, bar F > 0, Hot ours), H = a big club head (badge, A small over B big)
            internal string[] ItemClub;
            // Days: the games ahead as small cells (date, badge, venue, place); Tone 0 gold top line, 1 plain, 2 faint
            internal (string Date, string Team, string Venue, string Place, int Tone)[] Days = Array.Empty<(string, string, string, string, int)>();
            // Scatter: dots at X 0..1 (right = more), Y 0..1 (top = more); ink -1 = chart colour; a label beside named dots
            internal (float X, float Y, int Ink, string Label)[] Dots = Array.Empty<(float, float, int, string)>();
            // Bars with a value over each bar and a label under it; Lit = the one bar lit (-2 = every bar at the top height)
            internal string[] BarTop, BarLabel; internal int Lit = -2; internal string Note;
        }

        // recap-draw-v8 (chapter 3): one best-XI note card, as ReportPanel.A3XiCard builds it
        internal sealed class XiCard
        {
            internal string Face, Tag, Name, Chip, Info, Grade, Score, Text; internal string[] Why = Array.Empty<string>(); internal bool Long;
        }

        internal sealed class Page
        {
            internal string Tag, Headline, Sub, Club, Face;             // Face: a player's name for the hero photo, else our crest
            // recap-draw-v8: a part of a chapter (chapter 3 keeps its sorting and picking as boxes; only the still parts are
            // pictures): no page margins above or below, and the grade counts as one more hero tile
            internal bool Part; internal int[] Grades; internal string GradeNote;
            internal (string Label, string Value, string Hint)[] Tiles = Array.Empty<(string, string, string)>();
            internal readonly List<PageBox[]> Rows = new();
        }

        private const float PageRow = 32f, PageGap = 10f, PageWide = 1548f;

        private static bool NoHero(Page p) => p.Part && p.Tiles.Length == 0 && p.Grades == null && p.Headline == null;

        private static float HeroHeight(PageLook look, Page p) => NoHero(p) ? 0f : look == PageLook.App ? (p.Tiles.Length > 0 || p.Grades != null ? 250f : 140f) :
            look == PageLook.Graph ? (p.Tiles.Length > 0 || p.Grades != null ? 370f : 240f) + (GraphHeadLines(p).Length > 1 ? 58f : 0f) : (p.Tiles.Length > 0 || p.Grades != null ? 470f : 330f);

        private static float BoxHeight(PageBox b, float w)
        {
            float inner = w - 24f;
            switch (b.Kind)
            {
                case BoxKind.Table: return 54f + (b.Heads != null ? 26f : 0f) + b.Rows.Length * PageRow + (string.IsNullOrEmpty(b.Foot) ? 8f : 34f);
                case BoxKind.Line: return 54f + 150f + (b.Months.Length > 0 || !string.IsNullOrEmpty(b.Foot) ? 30f : 0f) + 8f;
                case BoxKind.Ladder: return 54f + 230f + 34f;
                case BoxKind.Results: return 54f + 62f + 30f + 14f + 68f + 30f;
                case BoxKind.Pairs: return 54f + b.Pairs.Length * PageRow + 8f;
                case BoxKind.Bars:
                    return b.BarLabel != null ? 54f + 20f + 84f + 26f + WrapGuess(b.Note, 14f, inner, 2).Length * 21f + 8f : 54f + 112f + 30f + 8f;
                case BoxKind.Lines: { float h = b.Title == null ? 12f : 54f; foreach (var it in b.Items) h += ItemHeight(it, inner); return h + 8f; }
                case BoxKind.Days: { int across = 7, rows = (b.Days.Length + across - 1) / across; return 54f + rows * 112f + 8f; }
                case BoxKind.Scatter: return 54f + 210f + 30f + 8f;
                case BoxKind.Cards:
                {
                    float h = 54f;
                    foreach (var (row, places) in b.CardRows)
                    {
                        float cw = CardWidth(inner, places), most = 0f;
                        foreach (int i in row) most = Math.Max(most, CardHeight(b.Cards[i], cw));
                        h += most + PageGap;
                    }
                    return h - PageGap + 12f;
                }
                case BoxKind.Side:
                {
                    var ws = RowWidths(b.Kids, w); float h = 0f;
                    for (int i = 0; i < b.Kids.Length; i++) h = Math.Max(h, BoxHeight(b.Kids[i], ws[i]));
                    return h;
                }
                case BoxKind.Notes:
                {
                    float h = 54f;
                    for (int i = 0; i < b.Notes.Length; i++) h += NoteHeight(b.Notes[i], inner) + (i < b.Notes.Length - 1 ? 9f : 0f);
                    return h + 10f;
                }
                case BoxKind.Paper:
                {
                    float h = 54f + 8f + WrapGuess(b.Headline, 18f, inner, 3).Length * 26f + 6f;
                    foreach (var line in b.Body) h += WrapGuess(line, 15f, inner, 4).Length * 22f + 6f;
                    return h + 8f;
                }
                case BoxKind.Turns: return 54f + 104f + 8f;
                case BoxKind.Streak:
                    return 54f + (b.Pairs.Length + b.PairsBelow.Length) * PageRow + (b.Chips.Length > 0 ? 36f : 0f) + (b.Share >= 0f ? 22f : 0f) +
                        b.Ranges.Length * 30f + 8f;
                case BoxKind.Awards: return AwardsHigh;
                case BoxKind.Fun: return 54f + FunHigh(b.Fun) + 12f;
                case BoxKind.Shelf: return 54f + 76f + 30f + 8f;
                case BoxKind.Meters: return 54f + b.Meters.Length * 32f + 8f;
                default: { float h = 0f; foreach (var k in b.Kids) h += BoxHeight(k, w) + PageGap; return Math.Max(0f, h - PageGap); }
            }
        }

        private static float ItemHeight((char T, string A, string B, float F, bool Hot) it, float inner) => it.T switch
        {
            'p' => PageRow, 'b' => 16f, 'f' => 52f, 't' => 28f, 'm' => 30f, 'h' => 36f, 'c' => 32f, 'H' => 70f,
            'w' => WrapGuess(it.A, 15f, inner, 4).Length * 21f + 4f, _ => 0f
        };

        private static float NoteHeight((string Head, string Text, string Right, float Bar) n, float inner) =>
            (!string.IsNullOrEmpty(n.Head) || !string.IsNullOrEmpty(n.Right) ? 24f : 0f) +
            WrapGuess(n.Text, 15f, inner, 4).Length * 21f + (n.Bar >= 0f ? 12f : 0f);

        /// <summary>Line breaks for wrapped text, decided without the letters (the page height is known before they load), so
        /// the guess is on the wide side: a little wider than Pretendard measures (Hangul .86 em, Latin .52–.68). Breaks at a space where it can,
        /// else between letters (Korean wraps anywhere); the last allowed line ends with "…" when text is left over.</summary>
        internal static string[] WrapGuess(string text, float size, float room, int most)
        {
            if (string.IsNullOrEmpty(text)) return Array.Empty<string>();
            static float Wide(char ch) => ch >= 0x1100 && (ch <= 0x11ff || (ch >= 0x2e80 && ch <= 0xd7a3) || ch >= 0xf900) ? .9f :
                ch == ' ' ? .26f : ch == '—' ? 1f : char.IsDigit(ch) ? .64f : char.IsUpper(ch) ? .7f : char.IsLetter(ch) ? .57f : .46f;
            var lines = new List<string>(); string rest = text.Trim();
            while (rest.Length > 0 && lines.Count < most)
            {
                float sum = 0f; int end = 0, space = -1;
                while (end < rest.Length && sum + Wide(rest[end]) * size <= room) { if (rest[end] == ' ') space = end; sum += Wide(rest[end]) * size; end++; }
                if (end >= rest.Length) { lines.Add(rest); rest = ""; break; }
                int cut = space > end / 2 ? space : Math.Max(1, end);
                lines.Add(rest.Substring(0, cut).TrimEnd()); rest = rest.Substring(cut).TrimStart();
            }
            if (rest.Length > 0 && lines.Count > 0)
            {
                string last = lines[^1];
                lines[^1] = (last.Length > 2 ? last.Substring(0, last.Length - 2) : last).TrimEnd() + "…";
            }
            return lines.ToArray();
        }

        /// <summary>Width of each box in a row, as DrawPage lays them out.</summary>
        private static float[] RowWidths(PageBox[] row, float wide = PageWide)
        {
            float sum = 0f; foreach (var b in row) sum += Math.Max(.1f, b.Weight);
            float room = wide - PageGap * (row.Length - 1); var w = new float[row.Length];
            for (int i = 0; i < row.Length; i++) w[i] = room * Math.Max(.1f, row[i].Weight) / sum;
            return w;
        }

        /// <summary>Tidy pass on a recorded page: where one column of a row is much taller than the others, its last boxes move
        /// under the shortest column, as long as that makes the row shorter. Nothing is dropped; the order inside a column stays.</summary>
        internal static void Balance(Page p)
        {
            for (int r = 0; r < p.Rows.Count; r++)
            {
                var row = p.Rows[r];
                if (row.Length < 2) continue;
                var widths = RowWidths(row);
                var cols = new List<PageBox>[row.Length];
                for (int i = 0; i < row.Length; i++) cols[i] = row[i].Kind == BoxKind.Stack ? new List<PageBox>(row[i].Kids) : new List<PageBox> { row[i] };
                float H(int i) { float h = 0f; foreach (var b in cols[i]) h += BoxHeight(b, widths[i]) + PageGap; return Math.Max(0f, h - PageGap); }
                for (int guard = 0; guard < 12; guard++)
                {
                    int tall = 0, low = 0;
                    for (int i = 1; i < cols.Length; i++) { if (H(i) > H(tall)) tall = i; if (H(i) < H(low)) low = i; }
                    if (tall == low || cols[tall].Count < 2) break;
                    var last = cols[tall][cols[tall].Count - 1];
                    float before = H(tall), after = Math.Max(before - BoxHeight(last, widths[tall]) - PageGap, H(low) + PageGap + BoxHeight(last, widths[low]));
                    if (after >= before - 1f) break;
                    cols[tall].RemoveAt(cols[tall].Count - 1); cols[low].Add(last);
                }
                var fixedRow = new PageBox[row.Length];
                for (int i = 0; i < row.Length; i++)
                    fixedRow[i] = cols[i].Count == 1 ? Weighted(cols[i][0], row[i].Weight) : new PageBox { Kind = BoxKind.Stack, Weight = row[i].Weight, Kids = cols[i].ToArray() };
                p.Rows[r] = fixedRow;
            }
            static PageBox Weighted(PageBox b, float w) { b.Weight = w; return b; }
        }

        /// <summary>Height of the page in design units (1600 wide).</summary>
        internal static float PageHeightOf(Page p, PageLook look)
        {
            float y = HeroHeight(look, p);
            foreach (var row in p.Rows) { var w = RowWidths(row); float h = 0f; for (int i = 0; i < row.Length; i++) h = Math.Max(h, BoxHeight(row[i], w[i])); y += h + PageGap; }
            return p.Part ? Math.Max(1f, y - (p.Rows.Count > 0 ? PageGap : 0f)) : y + 16f;
        }

        internal Picture DrawPage(Page p, PageLook look, float scale, List<Slot> slots)
        {
            float height = PageHeightOf(p, look);
            var c = Canvas.Empty(1600f, height, scale); var k = InkOf(look);
            c.Fill(k.Page);
            float y = NoHero(p) ? 0f : look == PageLook.App ? PageHeroApp(c, k, p, slots) : look == PageLook.Graph ? PageHeroGraph(c, k, p, slots) : PageHeroClean(c, k, p, slots);
            foreach (var row in p.Rows)
            {
                var widths = RowWidths(row);
                float h = 0f, x = 26f; for (int i = 0; i < row.Length; i++) h = Math.Max(h, BoxHeight(row[i], widths[i]));
                for (int i = 0; i < row.Length; i++)
                {
                    PageBoxAt(c, k, row[i], x, y, widths[i], h, look, slots);
                    x += widths[i] + PageGap;
                }
                y += h + PageGap;
            }
            return c.Done();
        }

        // ---------- hero band ----------
        private float PageHeroApp(Canvas c, Ink k, Page p, List<Slot> slots)
        {
            Plate(c, 24, 16, 1552, 118, 8, k.Head);
            c.Box(24, 16, 1552, 3, k.Accent, k.Accent);
            slots.Add(new Slot { Kind = p.Face != null ? "face" : "crest", Id = p.Face ?? p.Club, X = 44, Y = 33, W = 84, H = 84 });
            float tagW = Measure(p.Tag ?? "", 700, 14) + 20;
            Plate(c, 148, 34, tagW, 24, 3, k.Accent);
            Say(c, p.Tag ?? "", 700, 14, 158, 34, 24, k.PillText);
            Say(c, p.Headline ?? "", 800, 28, 148, 62, 40, k.Text, 0, 1400);
            if (!string.IsNullOrEmpty(p.Sub)) Say(c, p.Sub, 600, 15, 148, 102, 24, k.Soft, 0, 1400);
            if (p.Tiles.Length == 0 && p.Grades == null) return 144f;
            int n = p.Tiles.Length + (p.Grades != null ? 1 : 0); float tw = (1552f - (n - 1) * PageGap) / n;
            for (int i = 0; i < n; i++)
            {
                float x = 24 + i * (tw + PageGap), ty = 144;
                Plate(c, x, ty, tw, 96, 6, i == 0 ? k.TileHi : k.Card);
                if (i == p.Tiles.Length) { GradeTile(c, k, p, x + 16, ty + 12, tw - 28, false); continue; }
                if (i == 0) c.Box(x, ty, 4, 96, k.Accent, k.Accent);
                Say(c, p.Tiles[i].Label, 600, 15, x + 16, ty + 12, 24, k.Soft, 0, tw - 28);
                Say(c, p.Tiles[i].Value, 800, 30, x + 16, ty + 36, 40, i == 0 ? k.Chart : k.Text, 0, tw - 28);
                Say(c, p.Tiles[i].Hint ?? "", 600, 13, x + 16, ty + 74, 20, k.Faint, 0, tw - 28);
            }
            return 250f;
        }

        private float PageHeroClean(Canvas c, Ink k, Page p, List<Slot> slots)
        {
            slots.Add(new Slot { Kind = p.Face != null ? "face" : "crest", Id = p.Face ?? p.Club, X = 764, Y = 36, W = 72, H = 72 });
            Say(c, p.Tag ?? "", 600, 16, 800, 122, 26, k.Soft, 1);
            SayGrad(c, p.Headline ?? "", 800, Measure(p.Headline ?? "", 800, 44) > 1400 ? 34 : 44, 800, 160, 70, k.GradA, k.GradB, 1);
            if (!string.IsNullOrEmpty(p.Sub)) Say(c, p.Sub, 600, 20, 800, 240, 32, k.Soft, 1, 1400);
            if (p.Tiles.Length == 0 && p.Grades == null) return 330f;
            int n = p.Tiles.Length + (p.Grades != null ? 1 : 0); float colW = 1400f / n, y = 310;
            for (int i = 0; i < n; i++)
            {
                float cx = 100 + colW * (i + .5f);
                if (i > 0) VLine(c, 100 + colW * i, y + 4, 82, k.Line);
                if (i == p.Tiles.Length) { GradeTile(c, k, p, cx - colW / 2 + 6, y, colW - 12, true); continue; }
                Say(c, p.Tiles[i].Label, 600, 14, cx, y, 22, k.Soft, 1, colW - 12);
                Say(c, p.Tiles[i].Value, 800, 32, cx, y + 22, 44, i == 0 ? k.GradA : k.Text, 1, colW - 12);
                Say(c, p.Tiles[i].Hint ?? "", 600, 13, cx, y + 66, 20, k.Soft, 1, colW - 12);
            }
            c.Box(0, y + 124, 1600, 1, k.Line, k.Line);
            return 470f;
        }

        // ---------- 데이터 그래픽 hero (recap-draw-v7) ----------
        private static string[] GraphHeadLines(Page p) => WrapGuess(p.Headline, 52f, 1500f, 2);

        private float PageHeroGraph(Canvas c, Ink k, Page p, List<Slot> slots)
        {
            slots.Add(new Slot { Kind = p.Face != null ? "face" : "crest", Id = p.Face ?? p.Club, X = 26, Y = 28, W = 56, H = 56 });
            Say(c, p.Tag ?? "", 600, 15, 98, 30, 24, k.Soft, 0, 1200);
            Say(c, p.Club ?? "", 800, 16, 98, 54, 26, k.Text, 0, 1200);
            var lines = GraphHeadLines(p); float y = 104;
            for (int i = 0; i < lines.Length; i++)
            {
                // the web's two-tone headline: the first line white, the second coral; a one-line headline stays white
                Say(c, lines[i], 800, 52, 24, y, 62, i == 1 ? k.Accent : k.Text, 0, 1550);
                y += 58;
            }
            y += 10;
            if (!string.IsNullOrEmpty(p.Sub)) Say(c, p.Sub, 600, 19, 26, y, 30, k.Soft, 0, 1500);
            y += 52;
            if (p.Tiles.Length > 0 || p.Grades != null)
            {
                int n = p.Tiles.Length + (p.Grades != null ? 1 : 0); float tw = (1552f - (n - 1) * 22f) / n;
                for (int i = 0; i < n; i++)
                {
                    float x = 24 + i * (tw + 22f);
                    if (i == p.Tiles.Length) { GradeTile(c, k, p, x + 2, y, tw - 4, false); Plate(c, x, y + 78, tw, 4, 2, k.Track); continue; }
                    Say(c, p.Tiles[i].Label, 700, 14, x + 2, y, 22, k.Soft, 0, tw - 4);
                    Say(c, p.Tiles[i].Value, 800, 36, x, y + 24, 48, i == 0 ? k.Accent : k.Text, 0, tw);
                    Plate(c, x, y + 78, tw, 4, 2, k.Track);
                    if (i == 0) Plate(c, x, y + 78, tw, 4, 2, k.Accent);
                    Say(c, p.Tiles[i].Hint ?? "", 600, 13, x + 2, y + 86, 22, k.Soft, 0, tw - 4);
                }
            }
            return HeroHeight(PageLook.Graph, p);
        }

        // ---------- boxes ----------
        /// <summary>Room for a box's title: what the hint, the pages and 전체 보기 leave (the hint gives way first, down to a third).</summary>
        private float TitleRoom(PageBox b, float w)
        {
            float right = 0f;
            if (b.Detail >= 0) right += Measure("전체 보기", 700, 14) + 30;
            if (b.PagerText != null) right += Measure("이전", 700, 14) + Measure("다음", 700, 14) + 60;
            string hint = b.Hint ?? b.PagerText;
            if (!string.IsNullOrEmpty(hint)) right += Math.Min(Measure(hint, 600, 14) + 16, w * .33f);
            return Math.Max(w * .4f, w - 30 - right);
        }

        // ---------- boxes ----------
        private void PageBoxAt(Canvas c, Ink k, PageBox b, float x, float y, float w, float h, PageLook look, List<Slot> slots)
        {
            if (b.Kind == BoxKind.Awards) { PageAwards(c, k, b.Awards, x, y, w, look, slots); return; }
            if (b.Kind == BoxKind.Stack)
            {
                for (int i = 0; i < b.Kids.Length; i++)
                {
                    float kh = i == b.Kids.Length - 1 ? Math.Max(BoxHeight(b.Kids[i], w), h) : BoxHeight(b.Kids[i], w);   // the last box takes what is left
                    PageBoxAt(c, k, b.Kids[i], x, y, w, kh, look, slots);
                    y += kh + PageGap; h -= kh + PageGap;
                }
                return;
            }
            if (b.Kind == BoxKind.Side)
            {
                var ws = RowWidths(b.Kids, w);
                for (int i = 0; i < b.Kids.Length; i++) { PageBoxAt(c, k, b.Kids[i], x, y, ws[i], h, look, slots); x += ws[i] + PageGap; }
                return;
            }
            if (b.Title == null && b.Kind == BoxKind.Lines)   // a card without a heading (the next games, the season notes)
            {
                if (look == PageLook.Graph) HLine(c, x, y, w, k.Line); else Plate(c, x, y, w, h, k.Round, k.Card);
                PageLines(c, k, b, x + 12, y + 12, w - 24, slots);
                return;
            }
            if (look == PageLook.Graph)
            {
                // 데이터 그래픽: no card, a rule above each box and a plain bold title, like the web page's sections
                HLine(c, x, y, w, k.Line);
                Say(c, b.Title ?? "", 800, 21, x + 2, y + 8, 36, k.Text, 0, TitleRoom(b, w) - 4);
            }
            else if (look == PageLook.App)
            {
                Plate(c, x, y, w, h, 4, k.Card); HLine(c, x, y + 44, w, k.Line);
                c.Box(x + 14, y + 14, 4, 18, k.Accent, k.Accent);
                Say(c, b.Title ?? "", 800, 19, x + 26, y + 6, 34, k.Text, 0, TitleRoom(b, w) - 14);
            }
            else
            {
                Plate(c, x, y, w, h, 14, k.Card);
                Say(c, b.Title ?? "", 800, 19, x + 18, y + 8, 34, k.Text, 0, TitleRoom(b, w) - 6);
            }
            float hintW = 0f;
            if (b.Detail >= 0)
            {
                hintW = Measure("전체 보기", 700, 14) + 20;
                Plate(c, x + w - 14 - hintW, y + 10, hintW, 26, 4, k.Btn);
                Say(c, "전체 보기", 700, 14, x + w - 14 - hintW / 2, y + 10, 26, k.Text, 1);
                slots.Add(new Slot { Kind = "act", Id = b.Detail.ToString(), X = x + w - 14 - hintW, Y = y + 10, W = hintW, H = 26 });
                hintW += 10;
            }
            if (b.PagerText != null)
            {
                float px = x + w - 14 - hintW;
                foreach (var (word, act) in new[] { ("다음", b.PagerNext), ("이전", b.PagerPrev) })
                {
                    if (act < 0) continue;
                    float bw = Measure(word, 700, 14) + 18; px -= bw;
                    Plate(c, px, y + 10, bw, 26, 4, k.Btn);
                    Say(c, word, 700, 14, px + bw / 2, y + 10, 26, k.Text, 1);
                    slots.Add(new Slot { Kind = "act", Id = act.ToString(), X = px, Y = y + 10, W = bw, H = 26 });
                    px -= 8;
                }
                hintW = x + w - 14 - px + 6;
                if (string.IsNullOrEmpty(b.Hint)) b.Hint = b.PagerText;
            }
            if (!string.IsNullOrEmpty(b.Hint)) Say(c, b.Hint, 600, 14, x + w - 16 - hintW, y + 9, 30, k.Soft, 2, w * .38f - hintW);
            float top = y + 52, inner = w - 24;
            switch (b.Kind)
            {
                case BoxKind.Table: PageTable(c, k, b, x + 12, top, inner, slots); break;
                case BoxKind.Line: PageLine(c, k, b, x + 12, top, inner, look); break;
                case BoxKind.Ladder: PageLadder(c, k, b, x + 12, top, inner, slots); break;
                case BoxKind.Results: PageResults(c, k, b, x + 12, top, inner, look); break;
                case BoxKind.Notes: PageNotes(c, k, b, x + 12, top, inner); break;
                case BoxKind.Bars: PageBars(c, k, b, x + 12, top, inner); break;
                case BoxKind.Paper: PagePaper(c, k, b, x + 12, top, inner); break;
                case BoxKind.Turns: PageTurns(c, k, b, x + 12, top, inner, look, slots); break;
                case BoxKind.Streak: PageStreak(c, k, b, x + 12, top, inner, look); break;
                case BoxKind.Shelf: PageShelf(c, k, b, x + 12, top, inner, slots); break;
                case BoxKind.Meters: PageMeters(c, k, b, x + 12, top, inner, slots); break;
                case BoxKind.Lines: PageLines(c, k, b, x + 12, top, inner, slots); break;
                case BoxKind.Scatter: PageScatter(c, k, b, x + 12, top, inner, look); break;
                case BoxKind.Days: PageDays(c, k, b, x + 12, top, inner, slots); break;
                case BoxKind.Fun: PageFun(c, k, b.Fun, x + 12, top, inner, look, slots); break;
                case BoxKind.Cards: PageCards(c, k, b, x + 12, top, inner, look, slots); break;
                case BoxKind.Pairs:
                    for (int i = 0; i < b.Pairs.Length; i++)
                    {
                        float ry = top + i * PageRow;
                        if (i > 0) HLine(c, x + 12, ry, inner, k.Line);
                        Say(c, b.Pairs[i].Label, 600, 15, x + 14, ry, PageRow, k.Soft, 0, inner * .45f);
                        Say(c, b.Pairs[i].Value, 800, 17, x + 12 + inner, ry, PageRow, b.Pairs[i].Hot ? k.Chart : k.Text, 2, inner * .55f);
                    }
                    break;
            }
        }

        private void PageTable(Canvas c, Ink k, PageBox b, float x, float y, float w, List<Slot> slots)
        {
            if (b.Rows.Length == 0) { Empty(c, k, x + 2, y); return; }
            int cols = b.Heads?.Length ?? b.Rows[0].Length;
            var rel = b.Rel ?? new float[cols];
            if (b.Rel == null) for (int i = 0; i < cols; i++) rel[i] = i < b.Left ? 2.25f : 1f;
            var align = new int[cols]; for (int i = b.Left; i < cols; i++) align[i] = 2;
            float lead = (b.Badges != null && b.BadgeCol < 0) || b.Faces != null ? 30f : 0f, tail = b.Bars != null ? 70f : 0f;
            float body = y + (b.Heads != null ? 26f : 0f);
            rel = FitColumns(b, rel, cols, w - lead - tail);
            RecapTable(c, k, x + lead, y, w - lead - tail, b.Heads, rel, align, b.Rows, PageRow, b.Mine);
            if (b.Heads != null && lead > 0) Plate(c, x, y, lead, 26, 0, k.Head);
            for (int r = 0; r < b.Rows.Length; r++)
            {
                float ry = body + r * PageRow;
                if (b.Edge != null && r < b.Edge.Length && b.Edge[r] > 0)
                {
                    int ink = b.Edge[r] == 1 ? k.Chart : b.Edge[r] == 2 ? Mix(k.Chart, k.Card, .5f) : k.Bad;
                    c.Box(x, ry + 4, 4, PageRow - 8, ink, ink);
                }
                if (b.Badges != null && r < b.Badges.Length && !string.IsNullOrEmpty(b.Badges[r]))
                {
                    float bx = x + 18;
                    if (b.BadgeCol >= 0)
                    {
                        float all = 0f, before = 0f; for (int i = 0; i < cols; i++) { all += rel[i]; if (i < b.BadgeCol) before += rel[i]; }
                        bx = x + lead + (w - lead - tail) * (before + rel[b.BadgeCol] / 2f) / all;
                    }
                    Badge(c, k, b.Badges[r], b.BadgeInk != null && r < b.BadgeInk.Length ? b.BadgeInk[r] : -1, bx, ry + PageRow / 2, 11f);
                    slots.Add(new Slot { Kind = "crest", Id = b.Badges[r], X = bx - 11, Y = ry + 5, W = 22, H = 22 });   // our crest goes on top
                }
                if (b.Faces != null && r < b.Faces.Length && !string.IsNullOrEmpty(b.Faces[r]))
                {
                    FaceDisc(c, k, b.FaceTags?[r], x + 18, ry + PageRow / 2, 12f);
                    slots.Add(new Slot { Kind = "face", Id = b.Faces[r], X = x + 6, Y = ry + 4, W = 24, H = 24 });
                }
                if (tail > 0 && r < b.Bars.Length)
                {
                    float bx = x + w - tail + 10, bw = tail - 14;
                    Plate(c, bx, ry + 12, bw, 8, 4, k.Track);
                    int ink = b.BarInk != null && r < b.BarInk.Length && b.BarInk[r] == 0 ? k.Chart : k.DrawBar;
                    Plate(c, bx, ry + 12, Math.Max(4f, bw * Clamp(b.Bars[r])), 8, 4, ink);
                }
                if (b.Picks != null && r < b.Picks.Length && b.Picks[r] >= 0)
                    slots.Add(new Slot { Kind = "act", Id = b.Picks[r].ToString(), X = x, Y = ry, W = w, H = PageRow });
            }
            if (!string.IsNullOrEmpty(b.Foot)) Say(c, b.Foot, 600, 14, x + 2, body + b.Rows.Length * PageRow + 4, 28, k.Soft, 0, w);
        }

        /// <summary>recap-draw-v5 tidy pass: column widths start from the ordinary page's weights, then a column whose words
        /// would be cut takes room from columns that have more than they need, so a date or a fee is not cut to "…".</summary>
        private float[] FitColumns(PageBox b, float[] rel, int cols, float room)
        {
            float sum = 0f; foreach (var r in rel) sum += r;
            var need = new float[cols]; var width = new float[cols];
            for (int i = 0; i < cols; i++)
            {
                need[i] = i == b.BadgeCol ? 26f : 0f;
                if (b.Heads != null && i < b.Heads.Length && !string.IsNullOrEmpty(b.Heads[i])) need[i] = Math.Max(need[i], Measure(b.Heads[i], 600, 13) + 22f);
                foreach (var row in b.Rows) if (i < row.Length && !string.IsNullOrEmpty(row[i])) need[i] = Math.Max(need[i], Measure(row[i], 700, 15) + 22f);
                width[i] = room * rel[i] / sum;
            }
            float short_ = 0f, spare = 0f;
            for (int i = 0; i < cols; i++) { if (width[i] < need[i]) short_ += need[i] - width[i]; else spare += width[i] - need[i]; }
            if (short_ <= 0f || spare <= 0f) return rel;
            float give = Math.Min(1f, short_ / spare), take = Math.Min(1f, spare / short_);
            for (int i = 0; i < cols; i++)
                width[i] = width[i] < need[i] ? width[i] + (need[i] - width[i]) * take : width[i] - (width[i] - need[i]) * give;
            return width;
        }

        private void PageLine(Canvas c, Ink k, PageBox b, float x, float y, float w, PageLook look)
        {
            float top = y + 6, h = 140f;
            for (int i = 0; i <= 3; i++) HLine(c, x, top + i * h / 3, w, k.Line);
            foreach (var m in b.Months)
            {
                float bx = x + w * m.From + 2, bw = Math.Max(2f, w * (m.To - m.From) - 4), bh = h * Clamp(m.Height);
                Plate(c, bx, top + h - bh, bw, bh, 2, k.Shade);
            }
            foreach (var g in b.Guides)
            {
                int ink = g.Ink == 0 ? k.Chart : g.Ink == 1 ? Mix(k.Chart, k.Card, .5f) : k.Bad;
                c.Box(x, top + h * Clamp(g.At), w, 1.4f, ink, ink);
            }
            int n = b.Points.Length;
            if (n < 2) { Empty(c, k, x + 2, y); return; }
            float X(int i) => x + (i + .5f) * w / n; float Y(float v) => top + h * v;
            for (int i = 1; i < n; i++)
                if (b.Points[i] >= 0 && b.Points[i - 1] >= 0) c.Stroke(X(i - 1), Y(b.Points[i - 1]), X(i), Y(b.Points[i]), 2.5f, k.Chart);
            if (n <= 60) for (int i = 0; i < n; i++) if (b.Points[i] >= 0) c.Disc(X(i), Y(b.Points[i]), 2.8f, k.Chart);
            float fy = top + h + 6;
            if (b.Months.Length > 0)
                foreach (var m in b.Months) Say(c, m.Label, 600, 13, x + w * (m.From + m.To) / 2, fy, 24, k.Text, 1, w * (m.To - m.From));
            else if (!string.IsNullOrEmpty(b.Foot)) Say(c, b.Foot, 600, 14, x, fy, 24, k.Soft, 0, w);
        }

        private void PageLadder(Canvas c, Ink k, PageBox b, float x, float y, float w, List<Slot> slots)
        {
            float top = y + 8, h = 210f;
            foreach (var g in b.Guides)
            {
                int ink = g.Ink == 0 ? k.Chart : g.Ink == 1 ? Mix(k.Chart, k.Card, .5f) : k.Bad;
                c.Box(x, top + 12 + (h - 24) * Clamp(g.At), w, 1.4f, ink, ink);
            }
            int n = b.Clubs.Length;
            for (int i = 0; i < n; i++)
            {
                var t = b.Clubs[i];
                float cx = x + 14 + (w - 28) * i / Math.Max(1, n - 1), cy = top + 12 + (h - 24) * Clamp(t.At), r = t.Ours ? 14f : 10f;
                if (t.Ours) c.Disc(cx, cy, r + 3, k.Chart);
                Badge(c, k, t.Team, -1, cx, cy, r);
                slots.Add(new Slot { Kind = "crest", Id = t.Team, X = cx - r, Y = cy - r, W = 2 * r, H = 2 * r });
            }
            float fy = top + h + 4;
            if (!string.IsNullOrEmpty(b.Foot)) Say(c, b.Foot, 700, 14, x, fy, 26, k.Chart, 0, w * .6f);
            if (!string.IsNullOrEmpty(b.FootRight)) Say(c, b.FootRight, 600, 14, x + w, fy, 26, k.Soft, 2, w * .4f);
        }

        /// <summary>A club's badge as the ordinary page draws it for other clubs: a disc with the name's first letter.</summary>
        private void Badge(Canvas c, Ink k, string team, int ink, float cx, float cy, float r)
        {
            int bg = ink >= 0 ? ink : k.Ring;
            c.Disc(cx, cy, r, bg);
            int lum = ((bg >> 16) & 255) * 299 + ((bg >> 8) & 255) * 587 + (bg & 255) * 114;
            string first = System.Globalization.StringInfo.GetNextTextElement((team ?? "").Trim());
            Say(c, first, 800, r * 1.1f, cx, cy - r, 2 * r, lum > 135000 ? 0x111111 : 0xffffff, 1);
        }

        private void PageResults(Canvas c, Ink k, PageBox b, float x, float y, float w, PageLook look)
        {
            int n = b.Games.Length; if (n == 0) { Empty(c, k, x + 2, y); return; }
            float cw = (w - (n - 1) * 3f) / n;
            int most = 1; foreach (var g in b.Games) most = Math.Max(most, Math.Max(g.For, g.Against)); most = Math.Min(most, 5);
            for (int i = 0; i < n; i++)
            {
                var g = b.Games[i]; float cx = x + i * (cw + 3);
                bool win = g.Outcome == 'W', draw = g.Outcome == 'D';
                int fill = win ? k.Chart : draw ? k.DrawChip : k.LossChip;
                Plate(c, cx, y, cw, 30, 4, fill);
                Say(c, win ? "승" : draw ? "무" : "패", 800, 14, cx + cw / 2, y, 30, win ? k.PillText : k.Text, 1);
                Say(c, g.For + "-" + g.Against, 600, 14, cx + cw / 2, y + 32, 26, k.Text, 1);
                float mid = y + 62 + 30 + 14 + 34, unit = 30f / most;
                Plate(c, cx + cw * .2f, mid - Math.Min(g.For, 5) * unit, cw * .6f, Math.Min(g.For, 5) * unit, 2, k.Good);
                Plate(c, cx + cw * .2f, mid + 1, cw * .6f, Math.Min(g.Against, 5) * unit, 2, k.Bad);
            }
            float ty = y + 62;
            Say(c, b.Total ?? "", 700, 16, x, ty, 28, k.Text, 0, w * .7f);
            Say(c, b.TotalPoints ?? "", 800, 16, x + w, ty, 28, k.Chart, 2, w * .3f);
            Plate(c, x, ty + 30, w, 6, 3, k.Track); Plate(c, x, ty + 30, Math.Max(3f, w * Clamp(b.Share)), 6, 3, k.Chart);
            HLine(c, x, y + 62 + 30 + 14 + 34, w, k.Line);
            if (!string.IsNullOrEmpty(b.Foot)) Say(c, b.Foot, 600, 14, x, y + 62 + 30 + 14 + 70, 26, k.Soft, 0, w);
        }
    
        // ---------- recap-draw-v3 (chapter 6): notes, bars per game, a newspaper front page ----------
        private void PageNotes(Canvas c, Ink k, PageBox b, float x, float y, float w)
        {
            for (int i = 0; i < b.Notes.Length; i++)
            {
                var n = b.Notes[i];
                if (i > 0) { HLine(c, x, y - 5, w, k.Line); }
                if (!string.IsNullOrEmpty(n.Head) || !string.IsNullOrEmpty(n.Right))
                {
                    float rw = string.IsNullOrEmpty(n.Right) ? 0f : Math.Min(w * .45f, Measure(n.Right, 700, 14) + 4);
                    Say(c, n.Head ?? "", 700, 14, x, y, 24, k.Soft, 0, w - rw - 8);
                    if (rw > 0) Say(c, n.Right, 700, 14, x + w, y, 24, k.Chart, 2, rw);
                    y += 24f;
                }
                foreach (var line in WrapGuess(n.Text, 15f, w, 4)) { Say(c, line, 500, 15, x, y, 21, k.Text, 0, w); y += 21f; }
                if (n.Bar >= 0f) { Plate(c, x, y + 3, w, 6, 3, k.Track); Plate(c, x, y + 3, Math.Max(3f, w * Clamp(n.Bar)), 6, 3, k.Chart); y += 12f; }
                y += 9f;
            }
        }

        private void PageBars(Canvas c, Ink k, PageBox b, float x, float y, float w)
        {
            int n = b.Heights.Length; if (n == 0) { Empty(c, k, x + 2, y); return; }
            if (b.BarLabel != null)
            {
                float ln = w / n, bh0 = 84f, base0 = y + 20f + bh0;
                for (int i = 0; i < n; i++)
                {
                    bool lit = b.Lit == -2 ? b.Heights[i] >= .9995f : i == b.Lit;
                    float bh = Math.Max(4f, bh0 * Clamp(b.Heights[i])), bx = x + i * ln + 4;
                    Plate(c, bx, base0 - bh, ln - 8, bh, 2, lit ? k.Chart : k.DrawBar);
                    if (b.BarTop != null && i < b.BarTop.Length) Say(c, b.BarTop[i], 700, 14, bx + (ln - 8) / 2, base0 - bh - 22, 20, lit ? k.Chart : k.Text, 1);
                    if (i < b.BarLabel.Length) Say(c, b.BarLabel[i], 600, 14, bx + (ln - 8) / 2, base0 + 2, 22, k.Soft, 1, ln);
                }
                float ny = base0 + 26f;
                foreach (var line in WrapGuess(b.Note, 14f, w, 2)) { Say(c, line, 600, 14, x, ny, 21, k.Text, 0, w); ny += 21f; }
                return;
            }
            float lane = w / n, top = y + 4, h = 104f;
            HLine(c, x, top + h, w, k.Line);
            for (int i = 0; i < n; i++)
            {
                float bh = Math.Max(1f, h * Clamp(b.Heights[i]));
                Plate(c, x + i * lane + 1.5f, top + h - bh, Math.Max(2f, lane - 3f), bh, 2, (b.Lit == -2 ? b.Heights[i] >= .9995f : i == b.Lit) ? k.Chart : k.DrawBar);
            }
            float fy = top + h + 6;
            if (!string.IsNullOrEmpty(b.Foot)) Say(c, b.Foot, 600, 14, x, fy, 26, k.Soft, 0, w * .5f);
            if (!string.IsNullOrEmpty(b.FootRight)) Say(c, b.FootRight, 700, 14, x + w, fy, 26, k.Chart, 2, w * .5f);
        }

        private void PagePaper(Canvas c, Ink k, PageBox b, float x, float y, float w)
        {
            c.Box(x, y, w, 2, k.Chart, k.Chart);
            y += 8f;
            foreach (var line in WrapGuess(b.Headline, 18f, w, 3)) { Say(c, line, 800, 18, x, y, 26, k.Text, 0, w); y += 26f; }
            y += 6f;
            foreach (var part in b.Body)
            {
                foreach (var line in WrapGuess(part, 15f, w, 4)) { Say(c, line, 500, 15, x, y, 22, k.Soft, 0, w); y += 22f; }
                y += 6f;
            }
        }
    
        // ---------- recap-draw-v4 (chapter 5): turning games, runs, trophies, meters ----------
        private void FaceDisc(Canvas c, Ink k, string tag, float cx, float cy, float r)
        {
            c.Disc(cx, cy, r, k.Head);
            if (!string.IsNullOrEmpty(tag)) Say(c, tag, 800, r * (tag.Length > 1 ? .85f : 1.05f), cx, cy - r, 2 * r, k.Text, 1);
        }

        private static int OutcomeInk(Ink k, char o) => o == 'W' ? k.Good : o == 'L' ? k.Bad : k.Text;

        private void PageTurns(Canvas c, Ink k, PageBox b, float x, float y, float w, PageLook look, List<Slot> slots)
        {
            int n = b.Turns.Length; if (n == 0) { Empty(c, k, x + 2, y); return; }
            float cw = (w - (n - 1) * PageGap) / n;
            for (int i = 0; i < n; i++)
            {
                var t = b.Turns[i]; float cx = x + i * (cw + PageGap);
                Plate(c, cx, y, cw, 100, 4, k.Plot);
                int ink = OutcomeInk(k, t.Outcome);
                c.Box(cx, y, 4, 100, ink, ink);
                Badge(c, k, t.Team, -1, cx + 38, y + 50, 22f);
                slots.Add(new Slot { Kind = "crest", Id = t.Team, X = cx + 16, Y = y + 28, W = 44, H = 44 });
                float tx = cx + 72, tw = cw - 84;
                Say(c, t.Note ?? "", 700, 16, tx, y + 8, 24, k.Text, 0, tw);
                Say(c, t.Score ?? "", 800, 24, tx, y + 34, 34, ink, 0, tw);
                Say(c, t.Where ?? "", 600, 14, tx, y + 70, 22, k.Soft, 0, tw);
            }
        }

        private void Chips(Canvas c, Ink k, char[] chips, float x, float y, float w, PageLook look)
        {
            int n = chips.Length; if (n == 0) return;
            float cw = Math.Min(64f, (w - (n - 1) * 2f) / n);
            for (int i = 0; i < n; i++)
            {
                char o = chips[i]; bool win = o == 'W';
                int fill = win ? k.Chart : o == 'D' ? k.DrawChip : Mix(k.Bad, k.Card, .8f);   // a loss reads apart from the card
                Plate(c, x + i * (cw + 2), y, cw, 26, 3, fill);
                Say(c, win ? "승" : o == 'L' ? "패" : "무", 800, 13, x + i * (cw + 2) + cw / 2, y, 26, win ? k.PillText : k.Text, 1);
            }
        }

        private void PageStreak(Canvas c, Ink k, PageBox b, float x, float y, float w, PageLook look)
        {
            void Pairs((string Label, string Value, bool Hot)[] list)
            {
                foreach (var p in list)
                {
                    Say(c, p.Label, 600, 15, x + 2, y, PageRow, k.Soft, 0, w * .5f);
                    Say(c, p.Value, 800, 17, x + w, y, PageRow, p.Hot ? k.Chart : k.Text, 2, w * .5f);
                    y += PageRow;
                }
            }
            Pairs(b.Pairs);
            if (b.Chips.Length > 0) { Chips(c, k, b.Chips, x, y + 4, w, look); y += 36f; }
            if (b.Share >= 0f) { Plate(c, x, y + 6, w, 8, 4, k.Track); Plate(c, x, y + 6, Math.Max(4f, w * Clamp(b.Share)), 8, 4, k.Chart); y += 22f; }
            Pairs(b.PairsBelow);
            int total = Math.Max(1, b.Count);
            foreach (var r in b.Ranges)
            {
                Say(c, r.Label, 600, 14, x, y, 30, k.Soft, 0, 88);
                float tx = x + 96, tw = w - 96 - 136;
                Plate(c, tx, y + 10, tw, 10, 5, k.Track);
                Plate(c, tx + tw * (r.First - 1) / total, y + 10, Math.Max(4f, tw * r.Count / total), 10, 5, k.Chart);
                Say(c, r.First + "~" + r.Last + "  ·  " + r.Count + "경기", 700, 14, x + w, y, 30, k.Text, 2, 130);
                y += 30f;
            }
        }

        private void PageShelf(Canvas c, Ink k, PageBox b, float x, float y, float w, List<Slot> slots)
        {
            int n = b.Trophies.Length; if (n == 0) { Empty(c, k, x + 2, y); return; }
            float cw = w / n;
            for (int i = 0; i < n; i++)
            {
                float cx = x + i * cw + cw / 2;
                c.Disc(cx, y + 40, 30, k.Head);
                slots.Add(new Slot { Kind = "trophy", Id = b.Trophies[i].Id, X = cx - 29, Y = y + 4, W = 58, H = 70 });
                Say(c, b.Trophies[i].Label ?? "", 700, 15, cx, y + 78, 28, k.Chart, 1, cw - 8);
            }
        }

        private void PageMeters(Canvas c, Ink k, PageBox b, float x, float y, float w, List<Slot> slots)
        {
            for (int i = 0; i < b.Meters.Length; i++)
            {
                var m = b.Meters[i]; float ry = y + i * 32f, nx = x;
                if (i > 0) HLine(c, x, ry, w, k.Line);
                if (m.Face != null || m.Tag != null)
                {
                    FaceDisc(c, k, m.Tag, x + 12, ry + 16, 11f);
                    if (m.Face != null) slots.Add(new Slot { Kind = "face", Id = m.Face, X = x + 1, Y = ry + 5, W = 22, H = 22 });
                    nx += 30;
                }
                string tail = b.MeterTail != null && i < b.MeterTail.Length ? b.MeterTail[i] : null;
                float tw = b.MeterTail != null ? 30f : 0f;
                if (!string.IsNullOrEmpty(tail)) Say(c, tail, 800, 14, x + w, ry, 32, b.MeterTailInk != null && i < b.MeterTailInk.Length && b.MeterTailInk[i] >= 0 ? b.MeterTailInk[i] : k.Text, 2, tw);
                float rw = string.IsNullOrEmpty(m.Right) ? 0f : Math.Min(w * .3f, Measure(m.Right, 700, 14) + 6) + tw;
                float mid = (w - (nx - x) - rw) * (m.Bar >= 0f || m.Dots > 0 ? .5f : 1f);
                Say(c, m.Name ?? "", 700, 15, nx, ry, 32, k.Text, 0, mid - 8);
                float gx = nx + mid, gw = w - (nx - x) - rw - mid - 10;
                if (m.Bar >= 0f) { Plate(c, gx, ry + 12, gw, 8, 4, k.Track); Plate(c, gx, ry + 12, Math.Max(4f, gw * Clamp(m.Bar)), 8, 4, k.Chart); }
                for (int d = 0; d < Math.Min(m.Dots, 8); d++) if (gx + d * 18 + 14 <= gx + gw) c.Disc(gx + d * 18 + 7, ry + 16, 7f, k.Chart);
                if (rw > tw) Say(c, m.Right, 700, 14, x + w - tw, ry, 32, m.Hot ? k.Chart : k.Text, 2, rw - tw);
            }
        }
    
        // ---------- recap-draw-v5 (chapter 4): money lines, scatter ----------
        private void PageLines(Canvas c, Ink k, PageBox b, float x, float y, float w, List<Slot> slots)
        {
            for (int n = 0; n < b.Items.Length; n++)
            {
                var it = b.Items[n];
                string club = b.ItemClub != null && n < b.ItemClub.Length ? b.ItemClub[n] : null;
                switch (it.T)
                {
                    case 'h': Say(c, it.A ?? "", 800, 18, x + 2, y, 36, it.Hot ? k.Chart : k.Good, 0, w - 4); break;
                    case 'w':
                    {
                        float yy = y;
                        foreach (var line in WrapGuess(it.A, 15f, w, 4)) { Say(c, line, 700, 15, x + 2, yy, 21, it.Hot ? k.Chart : k.Text, 0, w - 4); yy += 21f; }
                        break;
                    }
                    case 'c':
                    {
                        Badge(c, k, club, -1, x + 12, y + 16, 10f);
                        if (club != null) slots.Add(new Slot { Kind = "crest", Id = club, X = x + 2, Y = y + 6, W = 20, H = 20 });
                        float rw = Math.Min(w * .42f, Measure(it.B ?? "", 700, 15) + 8);
                        float bw = it.F > 0f ? Math.Min(90f, w * .2f) : 0f;
                        Say(c, it.A ?? "", it.Hot ? 800 : 600, 15, x + 30, y, 32, it.Hot ? k.Chart : k.Text, 0, w - 30 - rw - bw - 10);
                        if (bw > 0) { Plate(c, x + w - rw - bw - 6, y + 12, bw, 8, 4, k.Track); Plate(c, x + w - rw - bw - 6, y + 12, Math.Max(4f, bw * Clamp(it.F)), 8, 4, it.Hot ? k.Chart : k.DrawBar); }
                        Say(c, it.B ?? "", 700, 15, x + w, y, 32, it.Hot ? k.Chart : k.Text, 2, rw);
                        break;
                    }
                    case 'H':
                        Badge(c, k, club, -1, x + 30, y + 32, 28f);
                        if (club != null) slots.Add(new Slot { Kind = "crest", Id = club, X = x + 2, Y = y + 4, W = 56, H = 56 });
                        Say(c, it.A ?? "", 600, 14, x + 72, y + 6, 22, k.Soft, 0, w - 76);
                        Say(c, it.B ?? "", 800, 22, x + 72, y + 28, 34, k.Text, 0, w - 76);
                        break;
                    case 'p':
                    {
                        float lw = Math.Min(w * .6f, Measure(it.A ?? "", 600, 15) + 14);
                        Say(c, it.A ?? "", 600, 15, x + 2, y, PageRow, k.Soft, 0, lw);
                        Say(c, it.B ?? "", 800, 17, x + w, y, PageRow, it.Hot ? k.Chart : k.Text, 2, w - lw - 4);
                        break;
                    }
                    case 'b':
                        Plate(c, x, y + 4, w, 8, 4, k.Track);
                        Plate(c, x, y + 4, Math.Max(4f, w * Clamp(it.F)), 8, 4, it.Hot ? k.Chart : k.DrawBar);
                        break;
                    case 'f':
                        FaceDisc(c, k, it.B, x + 23, y + 26, 22f);
                        if (it.A != null) slots.Add(new Slot { Kind = "face", Id = it.A, X = x + 1, Y = y + 4, W = 44, H = 44 });
                        Say(c, it.A ?? "", 800, 17, x + 56, y + 4, 44, k.Text, 0, w - 60);
                        break;
                    case 't': Say(c, it.A ?? "", it.Hot ? 700 : 600, 15, x + 2, y, 28, it.Hot ? k.Chart : k.Text, 0, w - 4); break;
                    case 'm':
                    {
                        float lw = w * .26f, vw = Math.Min(w * .46f, Measure(it.B ?? "", 700, 14) + 8), bw = w - lw - vw - 16;
                        Say(c, it.A ?? "", 600, 14, x, y, 30, k.Soft, 0, lw);
                        Plate(c, x + lw + 8, y + 11, bw, 8, 4, k.Track);
                        Plate(c, x + lw + 8, y + 11, Math.Max(4f, bw * Clamp(it.F)), 8, 4, it.Hot ? k.Chart : k.DrawBar);
                        Say(c, it.B ?? "", 700, 14, x + w, y, 30, it.Hot ? k.Chart : k.Text, 2, vw);
                        break;
                    }
                }
                y += ItemHeight(it, w);
            }
        }

        private void PageScatter(Canvas c, Ink k, PageBox b, float x, float y, float w, PageLook look)
        {
            float top = y + 8, h = 196f, left = x + 4, pw = w - 8;
            Plate(c, x, top - 4, w, h + 8, 3, k.Plot);
            for (int i = 1; i <= 3; i++) HLine(c, x, top + h * i / 4f, w, k.Line);
            float PX(float v) => left + 6 + (pw - 12) * Clamp(v); float PY(float v) => top + 6 + (h - 12) * (1f - Clamp(v));
            foreach (var d in b.Dots) if (d.Label == null) c.Disc(PX(d.X), PY(d.Y), 5f, d.Ink >= 0 ? d.Ink : k.Chart);
            var taken = new List<(float X, float Y, float W)>();
            foreach (var d in b.Dots) if (d.Label != null) c.Disc(PX(d.X), PY(d.Y), 7.5f, d.Ink >= 0 ? d.Ink : k.Chart);
            foreach (var d in b.Dots)
            {
                if (d.Label == null) continue;
                float cx = PX(d.X), cy = PY(d.Y);
                float lw = Math.Min(pw * .6f, Measure(d.Label, 700, 14) + 10);
                // a name goes beside its dot on the open side; if another name is there, the other side, then a row lower
                float lx = 0f, ly = cy - 11; bool placed = false;
                foreach (float dy in new[] { 0f, 24f, -24f, 48f })
                {
                    foreach (bool toLeft in d.X > .55f ? new[] { true, false } : new[] { false, true })
                    {
                        lx = toLeft ? cx - 12 - lw : cx + 12; ly = cy - 11 + dy;
                        if (lx < x || lx + lw > x + w || ly < top - 4 || ly + 22 > top + h + 4) continue;
                        float tx = lx, ty = ly;
                        if (!taken.Exists(t => tx < t.X + t.W + 4 && t.X < tx + lw + 4 && Math.Abs(t.Y - ty) < 23)) { placed = true; break; }
                    }
                    if (placed) break;
                }
                if (!placed) continue;   // the name is in the tables; a crowded dot stays a dot
                taken.Add((lx, ly, lw));
                Plate(c, lx, ly, lw, 22, 3, k.LabelBg);
                Say(c, d.Label, 700, 14, lx + 5, ly, 22, k.Text, 0, lw - 6);
            }
            float fy = top + h + 8;
            if (!string.IsNullOrEmpty(b.Foot)) Say(c, b.Foot, 600, 14, x, fy, 26, k.Soft, 0, w * .62f);
            if (!string.IsNullOrEmpty(b.FootRight)) Say(c, b.FootRight, 600, 14, x + w, fy, 26, k.Soft, 2, w * .38f);
        }
    
        // ---------- recap-draw-v6 (chapter 7): the games ahead ----------
        private void PageDays(Canvas c, Ink k, PageBox b, float x, float y, float w, List<Slot> slots)
        {
            const int across = 7; float cw = (w - (across - 1) * 6f) / across;
            for (int i = 0; i < b.Days.Length; i++)
            {
                var d = b.Days[i]; float cx = x + (i % across) * (cw + 6f), cy = y + (i / across) * 112f, mid = cx + cw / 2;
                int tone = d.Tone == 0 ? k.Chart : d.Tone == 1 ? k.Text : k.Line;
                c.Box(cx, cy, cw, 4, tone, tone);
                Say(c, d.Date ?? "", 600, 14, mid, cy + 6, 21, k.Soft, 1, cw);
                Badge(c, k, d.Team, -1, mid, cy + 44, 14f);
                slots.Add(new Slot { Kind = "crest", Id = d.Team, X = mid - 14, Y = cy + 30, W = 28, H = 28 });
                Say(c, d.Venue ?? "", 600, 14, mid, cy + 60, 21, k.Text, 1, cw);
                if (!string.IsNullOrEmpty(d.Place)) Say(c, d.Place, 800, 14, mid, cy + 81, 21, d.Tone == 0 ? k.Chart : k.Text, 1, cw);
            }
        }
    
        // ---------- recap-draw-v8 (chapter 3): grade counts, best-XI note cards, a part cut to the boxes' width ----------
        private static int GradeInk(Ink k, string grade) => string.IsNullOrEmpty(grade) ? k.Soft : grade[0] switch
        {
            'S' => k.GradeS, 'A' => k.GradeA2, 'B' => k.GradeB2, 'C' => Mix(k.Text, k.Soft, .4f), _ => k.Soft
        };

        /// <summary>등급 분포 as a hero tile: S A B over C D F, each letter with its count in the grade's colour.</summary>
        private void GradeTile(Canvas c, Ink k, Page p, float x, float y, float w, bool centre)
        {
            Say(c, "등급 분포", 600, 14, centre ? x + w / 2 : x, y, 22, k.Soft, centre ? 1 : 0, w);
            if (!string.IsNullOrEmpty(p.GradeNote)) Say(c, p.GradeNote, 700, 13, x + w, y, 22, k.GradeS, 2, w * .4f);
            float colW = w / 3f;
            for (int i = 0; i < 6; i++)
            {
                string g = "SABCDF"[i].ToString();
                float cx = x + colW * (i % 3), cy = y + 26 + (i / 3) * 30;
                Say(c, g + " " + (i < p.Grades.Length ? p.Grades[i] : 0), 800, 19, centre ? cx + colW / 2 : cx, cy, 28, GradeInk(k, g), centre ? 1 : 0, colW - 4);
            }
        }

        private static float CardWidth(float inner, int places) => (inner - PageGap * (Math.Max(1, places) - 1)) / Math.Max(1, places);

        private static float CardHeight(XiCard card, float cw)
        {
            float inner = cw - 24f, h = 10f + (card.Long ? 60f : 50f);
            h += 6f + WrapGuess(card.Text, card.Long ? 16f : 15f, inner, 6).Length * (card.Long ? 23f : 21f);
            if (card.Why.Length > 0)
            {
                h += 6f + 20f;
                foreach (var line in card.Why) h += 2f + WrapGuess(line, 14f, inner, 3).Length * 20f;
            }
            return h + 12f;
        }

        private void PageCards(Canvas c, Ink k, PageBox b, float x, float y, float w, PageLook look, List<Slot> slots)
        {
            foreach (var (row, places) in b.CardRows)
            {
                float cw = CardWidth(w, places), most = 0f;
                foreach (int i in row) most = Math.Max(most, CardHeight(b.Cards[i], cw));
                for (int j = 0; j < row.Length; j++) XiCardAt(c, k, b.Cards[row[j]], x + j * (cw + PageGap), y, cw, most, look, slots);
                y += most + PageGap;
            }
        }

        private void XiCardAt(Canvas c, Ink k, XiCard card, float x, float y, float w, float h, PageLook look, List<Slot> slots)
        {
            int tile = look == PageLook.Clean ? k.Box2 : look == PageLook.Graph ? k.Head : k.TileHi;
            if (card.Long) tile = Mix(tile, k.GradeS, .10f);
            Plate(c, x, y, w, h, Math.Min(k.Round, 10f), tile);
            if (card.Long) c.Box(x, y, 3, h, k.GradeS, k.GradeS);
            float head = card.Long ? 60f : 50f, side = card.Long ? 52f : 42f, cy = y + 10 + head / 2, inner = w - 24f;
            FaceDisc(c, k, card.Tag, x + 12 + side / 2, cy, side / 2);
            if (!string.IsNullOrEmpty(card.Face)) slots.Add(new Slot { Kind = "face", Id = card.Face, X = x + 12, Y = cy - side / 2, W = side, H = side });
            float size = card.Long ? 18f : 16f, tx = x + 12 + side + 8;
            float scoreW = string.IsNullOrEmpty(card.Score) ? 0f : Measure(card.Score, 800, size) + 6;
            float room = x + w - 12 - scoreW - tx;
            float chipW = string.IsNullOrEmpty(card.Chip) ? 0f : Measure(card.Chip, 700, 14) + 14;
            float nameW = Math.Min(Measure(card.Name ?? "", 800, size), Math.Max(40f, room - chipW - 8));
            Say(c, card.Name ?? "", 800, size, tx, cy - 25, 26, k.Text, 0, nameW + 1);
            if (chipW > 0 && tx + nameW + 6 + chipW <= x + w - 12 - scoreW)
            {
                Plate(c, tx + nameW + 6, cy - 23, chipW, 22, 3, k.GradeS);
                Say(c, card.Chip, 700, 14, tx + nameW + 6 + chipW / 2, cy - 23, 22, k.OnGold, 1);
            }
            Say(c, card.Info ?? "", 600, 14, tx, cy + 2, 22, k.Soft, 0, room);
            if (scoreW > 0) Say(c, card.Score, 800, size, x + w - 12, cy - 14, 28, GradeInk(k, card.Grade), 2);
            float ty = y + 10 + head + 6, lh = card.Long ? 23f : 21f;
            foreach (var line in WrapGuess(card.Text, card.Long ? 16f : 15f, inner, 6)) { Say(c, line, 500, card.Long ? 16 : 15, x + 12, ty, lh, k.Text, 0, inner); ty += lh; }
            if (card.Why.Length == 0) return;
            ty += 6;
            Say(c, "왜 " + card.Grade + "?", 700, 14, x + 12, ty, 20, k.Text, 0, inner); ty += 20;
            foreach (var why in card.Why)
            {
                ty += 2;
                int ink = why.StartsWith("−", StringComparison.Ordinal) || why.StartsWith("－", StringComparison.Ordinal) ? k.Bad : k.Soft;
                foreach (var line in WrapGuess(why, 14f, inner, 3)) { Say(c, line, 600, 14, x + 12, ty, 20, ink, 0, inner); ty += 20; }
            }
        }

        /// <summary>A part keeps only the boxes' width (the page's side margins go), so it lines up with the ordinary boxes around it.</summary>
        internal static Picture CropSides(Picture p, int from, int width)
        {
            width = Math.Max(1, Math.Min(width, p.W - from));
            var px = new byte[width * p.H * 4];
            for (int y = 0; y < p.H; y++) Buffer.BlockCopy(p.Rgba, (y * p.W + from) * 4, px, y * width * 4, width * 4);
            return new Picture { W = width, H = p.H, Rgba = px, Low = p.Low };
        }
    }
}
