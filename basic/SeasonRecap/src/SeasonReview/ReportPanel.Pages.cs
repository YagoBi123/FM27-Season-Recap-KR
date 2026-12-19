using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private bool WidePage => _rows && _panelSize != PanelSize.Small &&
            (float.IsNaN(_box.layout.width) || (Plugin.RecapOnly && _box.layout.width <= 0f) || _box.layout.width - SideNavWidth >= 1000f);
        private float SideNavWidth => !_sideNav ? 0f : CompactRail ? 52f : 176f;   // rcfm-1: the left list takes this much of the box

        private void AddPageContent(VisualElement page, PanelTab tab, bool cover)
        {
            if (cover)
            {
                Cover(page, tab);
                return;
            }

            if (Plugin.RecapOnly)
            {
                AddRecapPage(page, tab);
                return;
            }

            bool pitchFirst = tab.Blocks.Take(4).Any(b => b.Source is Pitch);
            // win-full-v2 (jacob 12-09 '너무 다 크니까 보기가 어려운데'): the whole-window review keeps its page title small, the content is the point
            bool fullWin = _panelSize == PanelSize.Full;
            var title = Spaced(Text(PanelText.Bold(tab.Title), fullWin ? 18f : pitchFirst ? 22f : 24f, TextColor, rich: true),
                4f, pitchFirst ? 6f : 10f);
            page.Add(PageBand(tab, title, fullWin) ?? title);
            // recap-join-v1: a page with joined sections draws each part with that section's usual layout.
            for (int part = 0; part < Math.Max(1, tab.Parts.Count); part++)
            {
                var partTab = tab.Part(part);
                if (part > 0 && partTab.Blocks.Count == 0) continue;
                AddPartContent(page, partTab);
            }
        }

        private void AddPartContent(VisualElement page, PanelTab tab)
        {
            var blocks = tab.Blocks;
            bool pitchPage = tab.Id == "lineup" && blocks.Any(b => b.Source is Pitch);
            if (blocks.FirstOrDefault() is { Source: SeasonMvp } mvp)
            {
                page.Add(Row(tab.Rows[mvp.Start]));
                blocks = blocks.Skip(1).ToList();
            }
            switch (tab.Id)
            {
                case "league":
                    var competitions = blocks.Where(b => b.Source is CompetitionCard).ToArray();
                    foreach (var cards in competitions.Chunk(WidePage ? 3 : 1))
                        page.Add(Columns(cards.Select(b => RenderBlocks(tab, new[] { b }))));
                    // Two columns: the league table and its team names need the room.
                    AddGrid(page, tab, blocks.Where(b => b.Source is not CompetitionCard).ToList(), 2);
                    break;
                case "lineup" when pitchPage:
                    var pitch = RenderBlocks(tab, blocks.Where(b => b.Source is Pitch));
                    Pad(pitch, 10f, 6f);
                    page.Add(Columns(new[]
                    {
                        pitch,
                        RenderBlocks(tab, blocks.Where(b => b.Source is not Pitch)),
                    }));
                    // rcx-fill-v2 (PC m8 2560: 상세 베스트 11 board one third wide, names cut 'J. Stans…'): the pitch takes
                    // the larger share of the row and never goes below a readable width.
                    if (WidePage)
                    {
                        pitch.style.flexGrow = new StyleFloat(1.6f);
                        pitch.style.minWidth = new StyleLength(560f);
                    }
                    break;
                case "transfers" when WidePage:
                    var lists = blocks.Select((b, i) => (Block: b.Source, Index: i))
                        .Where(b => b.Block is Subheading)
                        .Select(b => b.Index).Take(2).ToArray();
                    int totals = blocks.FindIndex(b => b.Source is Facts);
                    if (lists.Length == 2 && totals > lists[1])
                    {
                        if (blocks[totals].Source is Facts transferTotals)
                            page.Add(Spaced(Tiles(transferTotals.Items), 0f, 14f));
                        else page.Add(RenderBlocks(tab, blocks.Skip(totals).Take(1)));
                        page.Add(Columns(new[]
                        {
                            RenderBlocks(tab, blocks.Take(lists[1])),
                            RenderBlocks(tab, blocks.Skip(lists[1]).Take(totals - lists[1])),
                        }));
                        if (blocks.Count > totals + 1)
                            page.Add(RenderBlocks(tab, blocks.Skip(totals + 1)));
                        break;
                    }
                    page.Add(RenderBlocks(tab, blocks));
                    break;
                case "finances" when WidePage && blocks.FirstOrDefault()?.Source is Facts overall:
                    // Every headline figure at once as tiles, the club's kit beside them; the
                    // breakdowns below in three columns.
                    var figures = Card();
                    figures.style.flexDirection = _rowDirection;
                    figures.style.alignItems = new StyleEnum<Align>(Align.Center);
                    var figureTiles = Tiles(overall.Items, compact: true, signs: overall, tileWidth: 236f);
                    figureTiles.style.flexGrow = new StyleFloat(1f);
                    figureTiles.style.flexShrink = new StyleFloat(1f);
                    figureTiles.style.minWidth = new StyleLength(0f);
                    figures.Add(figureTiles);
                    var kit = Picture(_model.Artwork?.Kit, 150f, 160f);
                    if (kit != null)
                    {
                        kit.style.marginLeft = new StyleLength(16f);
                        figures.Add(kit);
                    }
                    page.Add(figures);
                    AddGrid(page, tab, blocks.Skip(1).ToList(), 3);
                    break;
                case "awards":
                    int records = blocks.FindIndex(b => b.Source is Subheading
                    {
                        Key: "details.seasonleaders" or "details.clubrecords"
                    });
                    // The career chronicle is a wide table: it gets the full width at the bottom.
                    int chronicle = blocks.FindIndex(b => b.Source is Subheading { Key: "chronicle.title" });
                    var chronicleBlocks = chronicle >= 0 ? blocks.Skip(chronicle).ToList() : new List<PanelBlock>();
                    if (chronicle >= 0) blocks = blocks.Take(chronicle).ToList();
                    if (records < 0 || records > blocks.Count) records = blocks.Count;
                    var honors = RenderBlocks(tab, blocks.Take(records));
                    if (records < blocks.Count)
                        page.Add(Columns(new[] { honors, RenderBlocks(tab, blocks.Skip(records)) }));
                    else page.Add(honors);
                    if (chronicleBlocks.Count > 0) page.Add(RenderBlocks(tab, chronicleBlocks));
                    break;
                case "board" when WidePage:
                    // The board on the left, the supporters on the right.
                    int supporters = blocks.FindIndex(b => b.Source is Subheading { Key: "board.supporters" });
                    if (supporters > 0)
                        page.Add(Columns(new[] { RenderBlocks(tab, blocks.Take(supporters)), RenderBlocks(tab, blocks.Skip(supporters)) }));
                    else page.Add(RenderBlocks(tab, blocks));
                    break;
                case "now" when WidePage:
                    // Where we stand, the next games and the leading players beside the league table;
                    // the season chart and the rest below.
                    int nowTable = blocks.FindIndex(b => b.Source is Subheading { Key: "now.table" });
                    if (nowTable > 0)
                    {
                        int nowEnd = blocks.FindIndex(nowTable + 1, b => b.Source is Subheading || b.Source is SeasonChart);
                        if (nowEnd < 0) nowEnd = blocks.Count;
                        page.Add(Columns(new[]
                        {
                            RenderBlocks(tab, blocks.Take(nowTable)),
                            RenderBlocks(tab, blocks.Skip(nowTable).Take(nowEnd - nowTable)),
                        }));
                        if (nowEnd < blocks.Count) AddNowRest(page, tab, blocks.Skip(nowEnd).ToList());
                        break;
                    }
                    page.Add(RenderBlocks(tab, blocks));
                    break;
                case "outlook" when WidePage:
                    AddGrid(page, tab, blocks, 2);
                    break;
                case "achievements":
                case "wrapped":
                case "fut":
                case "career":
                case "story":
                case "fans":
                    page.Add(RenderBlocks(tab, blocks));
                    break;
                case "players" when WidePage:
                    // The season titles get the full width, so the cards sit side by side.
                    int honourStart = blocks.FindIndex(b => b.Source is Subheading { Key: "honour.title" });
                    if (honourStart < 0)
                    {
                        AddGrid(page, tab, blocks, 3);
                        break;
                    }
                    int honourEnd = blocks.FindIndex(honourStart + 1, b => b.Source is Subheading);
                    if (honourEnd < 0) honourEnd = blocks.Count;
                    if (honourStart > 0) AddGrid(page, tab, blocks.Take(honourStart).ToList(), 3);
                    page.Add(RenderBlocks(tab, blocks.Skip(honourStart).Take(honourEnd - honourStart)));
                    if (honourEnd < blocks.Count) AddGrid(page, tab, blocks.Skip(honourEnd).ToList(), 3);
                    break;
                case "summary" when WidePage:
                    // The achievements and the codex get the full width below the overview cards.
                    int shelfStart = blocks.FindIndex(b => b.Source is Subheading { Key: "badge.title" });
                    if (shelfStart < 0) shelfStart = blocks.Count;
                    AddGrid(page, tab, blocks.Take(shelfStart).ToList(), 3);
                    if (shelfStart < blocks.Count) page.Add(RenderBlocks(tab, blocks.Skip(shelfStart)));
                    break;
                case "injuries" when WidePage:
                case "timeline" when WidePage:
                    AddWithSplitTables(page, tab, blocks);
                    break;
                default:
                    // Narrow columns side by side, like the game's own overview screens.
                    AddGrid(page, tab, blocks, 3);
                    break;
            }
        }

        /// <summary>
        /// Blocks split at their headings into small cards, laid out in columns of about equal
        /// height and in reading order, so a page shows most of its content without scrolling.
        /// Text before the first heading (an introduction) spans the full width. In a narrow
        /// window everything stays in one column.
        /// </summary>
        /// <summary>The lower part of the "now" page: the season chart beside the months, the fortress beside the army.</summary>
        private void AddNowRest(VisualElement page, PanelTab tab, List<PanelBlock> rest)
        {
            int chartAt = rest.FindIndex(b => b.Source is SeasonChart);
            int monthAt = rest.FindIndex(b => b.Source is Subheading { Key: "chart.monthly" });
            if (chartAt >= 0 && monthAt > chartAt)
            {
                int monthEnd = rest.FindIndex(monthAt + 1, b => b.Source is Subheading);
                if (monthEnd < 0) monthEnd = rest.Count;
                // The recent games fill the room under the months.
                if (monthEnd < rest.Count && rest[monthEnd].Source is Subheading { Key: "now.form" })
                {
                    int formEnd = rest.FindIndex(monthEnd + 1, b => b.Source is Subheading);
                    monthEnd = formEnd < 0 ? rest.Count : formEnd;
                }
                if (chartAt > 0) page.Add(RenderBlocks(tab, rest.Take(chartAt)));
                page.Add(Columns(new[]
                {
                    RenderBlocks(tab, rest.Skip(chartAt).Take(monthAt - chartAt)),
                    RenderBlocks(tab, rest.Skip(monthAt).Take(monthEnd - monthAt)),
                }));
                rest = rest.Skip(monthEnd).ToList();
            }
            int fort = rest.FindIndex(b => b.Source is Subheading { Key: "fortress.title" });
            int army = rest.FindIndex(b => b.Source is Subheading { Key: "army.title" });
            if (fort >= 0 && army > fort)
            {
                int armyEnd = rest.FindIndex(army + 1, b => b.Source is Subheading);
                if (armyEnd < 0) armyEnd = rest.Count;
                // A note at the very end (not a heading) belongs below both cards.
                int notes = armyEnd;
                while (notes - 1 > army + 1 && rest[notes - 1].Source is Note) notes--;
                if (fort > 0) page.Add(RenderBlocks(tab, rest.Take(fort)));
                page.Add(Columns(new[]
                {
                    RenderBlocks(tab, rest.Skip(fort).Take(army - fort)),
                    RenderBlocks(tab, rest.Skip(army).Take(notes - army)),
                }));
                rest = rest.Skip(notes).ToList();
            }
            if (rest.Count > 0) page.Add(RenderBlocks(tab, rest));
        }

        private void AddGrid(VisualElement page, PanelTab tab, List<PanelBlock> blocks, int columns)
        {
            if (Plugin.RecapOnly)
            {
                AddRecapGrid(page, tab, blocks, columns);
                return;
            }
            if (blocks.Count == 0) return;
            if (!WidePage || columns < 2)
            {
                page.Add(RenderBlocks(tab, blocks));
                return;
            }

            var groups = new List<List<PanelBlock>>();
            foreach (var block in blocks)
            {
                if (groups.Count == 0 || block.Source is Subheading) groups.Add(new List<PanelBlock>());
                groups[groups.Count - 1].Add(block);
            }
            if (groups[0][0].Source is not Subheading)
            {
                page.Add(RenderBlocks(tab, groups[0]));
                groups.RemoveAt(0);
            }
            if (groups.Count == 0) return;
            if (groups.Count == 1)
            {
                page.Add(RenderBlocks(tab, groups[0]));
                return;
            }

            columns = Math.Min(columns, groups.Count);
            float total = groups.Sum(group => GroupWeight(group));
            var stacks = new List<VisualElement>();
            var stack = NewColumn();
            stacks.Add(stack);
            var stackGroups = new List<(VisualElement Stack, List<PanelBlock> Group)>();
            float filled = 0f;
            foreach (var group in groups)
            {
                float weight = GroupWeight(group);
                // Start the next column once this card would end past the column's share.
                if (filled > 0f && stacks.Count < columns && filled + weight / 2f > total * stacks.Count / columns)
                {
                    stack = NewColumn();
                    stacks.Add(stack);
                }
                stack.Add(RenderBlocks(tab, group));
                filled += weight;
                stackGroups.Add((stack, group));
            }
            page.Add(Columns(stacks));
            // win-full-v2: a column that holds only tables is never wider than its widest table, so a table card has no empty
            // right half and the other columns take the room (the flex layout hands the rest to them)
            foreach (var column in stacks)
            {
                float widest = 0f; bool allTables = true;
                foreach (var (owner, group) in stackGroups)
                {
                    if (owner != column) continue;
                    float w = 0f;
                    foreach (var block in group)
                        for (int r = block.Start; r < block.Start + block.Count && r < tab.Rows.Count; r++)
                            if (tab.Rows[r].Kind == PanelRowKind.TableHeader && tab.Rows[r].PreferredWidth > w) w = tab.Rows[r].PreferredWidth;
                    if (w <= 0f) allTables = false; else widest = Math.Max(widest, w);
                }
                if (allTables && widest > 0f) column.style.maxWidth = new StyleLength(widest * s_sizeBoost + 56f + 44f);
            }

            static VisualElement NewColumn()
            {
                var column = new VisualElement();
                column.style.minWidth = new StyleLength(0f);
                column.style.flexShrink = new StyleFloat(1f);
                return column;
            }
        }

        // A card's height in rows, plus its heading and padding.
        private static float GroupWeight(List<PanelBlock> group) => group.Sum(block => block.Count) + 2f;

        /// <summary>Long tables (injury records, the timeline) as two half tables side by side.</summary>
        private void AddWithSplitTables(VisualElement page, PanelTab tab, List<PanelBlock> blocks)
        {
            const int splitFrom = 12; // rows below the column titles
            var pending = new List<PanelBlock>();
            foreach (var block in blocks)
            {
                bool longTable = block.Count > splitFrom + 1
                    && tab.Rows[block.Start].Kind == PanelRowKind.TableHeader
                    && tab.Rows[block.Start + block.Count - 1].Kind == PanelRowKind.TableRow;
                if (!longTable)
                {
                    pending.Add(block);
                    continue;
                }
                // A heading right before the table stays with it, above both halves.
                PanelBlock heading = null;
                if (pending.Count > 0 && pending[pending.Count - 1].Source is Subheading)
                {
                    heading = pending[pending.Count - 1];
                    pending.RemoveAt(pending.Count - 1);
                }
                if (pending.Count > 0) page.Add(RenderBlocks(tab, pending));
                pending.Clear();
                if (heading != null)
                    for (int i = heading.Start; i < heading.Start + heading.Count; i++) page.Add(Row(tab.Rows[i]));
                page.Add(SplitTable(tab, block));
            }
            if (pending.Count > 0) page.Add(RenderBlocks(tab, pending));
        }

        private VisualElement SplitTable(PanelTab tab, PanelBlock table)
        {
            int header = table.Start, end = table.Start + table.Count;
            int firstHalf = (table.Count - 1 + 1) / 2;
            VisualElement Half(int from, int to)
            {
                var card = Card();
                card.Add(Row(tab.Rows[header]));
                for (int i = from; i < to; i++) card.Add(Row(tab.Rows[i]));
                return card;
            }
            return Columns(new[] { Half(header + 1, header + 1 + firstHalf), Half(header + 1 + firstHalf, end) });
        }

        // The full edition keeps the original section layout and tables above.
        private void AddRecapPage(VisualElement page, PanelTab tab)
        {
            // One lead per *page*, regardless of the number of joined sections.
            page.Add(SeasonLead(tab, out var promoted));
            for (int part = 0; part < Math.Max(1, tab.Parts.Count); part++)
            {
                var partTab = tab.Part(part);
                var blocks = partTab.Blocks.ToList();
                if (blocks.Count == 0) continue;
                if (blocks[0].Source is Subheading start && start.Key == "join." + partTab.Id)
                {
                    page.Add(Row(partTab.Rows[blocks[0].Start]));
                    blocks.RemoveAt(0);
                }
                if (tab.Id == "awards" && partTab.Id == "awards" &&
                    blocks.FirstOrDefault()?.Source is SeasonMvp) blocks.RemoveAt(0); // portrait and stats in lead
                if (promoted != null)
                {
                    int at = blocks.FindIndex(b => ReferenceEquals(b.Source, promoted));
                    if (at >= 0)
                    {
                        var facts = blocks[at];
                        if (facts.Count > 4)
                            blocks[at] = facts with { Start = facts.Start + 4, Count = facts.Count - 4 };
                        else
                        {
                            blocks.RemoveAt(at);
                            if (at > 0 && blocks[at - 1].Source is Subheading { Key: "now.where" })
                                blocks.RemoveAt(at - 1);
                        }
                    }
                }
                if (blocks.Count > 0) AddRecapPart(page, partTab, blocks);
            }
        }

        private void AddRecapPart(VisualElement page, PanelTab tab, List<PanelBlock> blocks)
        {
            switch (tab.Id)
            {
                case "league":
                    // Similar-sized competition cards share a row. A single sparse cup
                    // result should not get a trophy and a whole blank column beneath it.
                    var competitions = blocks.Where(b => b.Source is CompetitionCard)
                        .GroupBy(b => b.Count <= 2 ? 0 : b.Count <= 5 ? 1 : 2);
                    foreach (var group in competitions)
                        foreach (var cards in group.Chunk(WidePage ? 3 : 1))
                        {
                            var cups = Columns(cards.Select(b => RenderBlocks(tab, new[] { b })));
                            cups.style.maxWidth = new StyleLength(cards.Length * (group.Key == 0 ? 360f : 560f));
                            page.Add(cups);
                        }
                    AddRecapGrid(page, tab, blocks.Where(b => b.Source is not CompetitionCard).ToList(), 2);
                    break;
                case "lineup" when blocks.Any(b => b.Source is Pitch):
                    var pitch = RenderBlocks(tab, blocks.Where(b => b.Source is Pitch));
                    Pad(pitch, 10f, 6f);
                    var details = blocks.Where(b => b.Source is not Pitch).ToList();
                    if (details.Count == 0) page.Add(pitch);
                    else
                    {
                        var side = new VisualElement();
                        side.style.minWidth = new StyleLength(0f);
                        AddRecapGrid(side, tab, details, 1);
                        // Wrapper keeps a long expanded list from extending the pitch backdrop.
                        var field = new VisualElement();
                        field.style.minWidth = new StyleLength(0f);
                        field.Add(pitch);
                        page.Add(Columns(new[] { field, side }));
                    }
                    break;
                case "transfers":
                    // The loan split and best deals used to trail the exit list.
                    // Keep them next to the four totals moved to the page lead.
                    int at = blocks.FindIndex(b => b.Source is Facts);
                    if (at > 0 && blocks.Take(at).Count(b => b.Source is Subheading) == 2)
                    {
                        var extra = blocks[at];
                        blocks.RemoveAt(at);
                        var deals = RenderBlocks(tab, new[] { extra });
                        deals.style.maxWidth = new StyleLength(660f);
                        page.Add(deals);
                    }
                    AddRecapGrid(page, tab, blocks, 2);
                    break;
                case "finances" when WidePage && blocks[0].Source is Facts:
                    // Keep signs, the kit and ALL amounts, without a second wall of tiles.
                    var figures = Card();
                    figures.style.flexDirection = _rowDirection;
                    figures.style.alignItems = new StyleEnum<Align>(Align.Center);
                    var totals = new VisualElement();
                    totals.style.flexGrow = new StyleFloat(1f);
                    totals.style.flexShrink = new StyleFloat(1f);
                    totals.style.minWidth = new StyleLength(0f);
                    SeasonRows(totals, tab, blocks[0].Start, blocks[0].Start + blocks[0].Count);
                    figures.Add(totals);
                    var kit = Picture(_model.Artwork?.Kit, 100f, 110f);
                    if (kit != null)
                    {
                        kit.style.marginLeft = new StyleLength(12f);
                        figures.Add(kit);
                    }
                    figures.style.maxWidth = new StyleLength(780f);
                    page.Add(figures);
                    AddRecapGrid(page, tab, blocks.Skip(1).ToList(), 3);
                    break;
                case "achievements":
                case "fut":
                case "wrapped":
                    // Interactive grids use the width of the panel, not a nested column.
                    page.Add(RenderBlocks(tab, blocks));
                    break;
                case "awards":
                case "now":
                case "outlook":
                case "lab":
                case "timeline":
                case "injuries":
                case "players":
                case "youth":
                case "board":
                case "career":
                case "story":
                case "fans":
                    AddRecapGrid(page, tab, blocks, 2);
                    break;
                default:
                    AddRecapGrid(page, tab, blocks, 3);
                    break;
            }
        }

        // Measure the collapsed run, not the entire table. Adjacent cards with comparable
        // height share a row. A narrative, a wide table or an interactive grid stands alone.
        private void AddRecapGrid(VisualElement page, PanelTab tab, List<PanelBlock> blocks, int columns)
        {
            if (blocks.Count == 0) return;
            var groups = new List<List<PanelBlock>>();
            foreach (var b in blocks)
            {
                if (groups.Count == 0 || b.Source is Subheading or SeasonChart or Leaderboard or
                    PlayerHonours or Headlines or Newspaper or CoverTeasers or ManagerLevelCard)
                    groups.Add(new List<PanelBlock>());
                groups[^1].Add(b);
            }
            float available = WidePage && _box.layout.width > 0f
                ? Math.Max(850f, _box.layout.width - SideNavWidth - 100f) : 1060f;
            int max = WidePage ? Math.Min(3, columns) : 1;
            for (int i = 0; i < groups.Count;)
            {
                var first = groups[i];
                if (first.Count == 1 && first[0].Source is Subheading)
                {
                    // A section title before a special grid is a heading, not an empty box.
                    page.Add(Row(tab.Rows[first[0].Start]));
                    i++;
                    continue;
                }
                var (width, height) = Estimate(first);
                int count = 1;
                float shortest = height, tallest = height, widest = width;
                while (count < max && i + count < groups.Count)
                {
                    var next = groups[i + count];
                    if (next.Count == 1 && next[0].Source is Subheading) break;
                    var (w, h) = Estimate(next);
                    widest = Math.Max(widest, w);
                    shortest = Math.Min(shortest, h);
                    tallest = Math.Max(tallest, h);
                    if (widest * (count + 1) + count * 10f > available || tallest > shortest * 2.2f) break;
                    count++;
                }
                if (count == 1)
                {
                    var card = RenderBlocks(tab, first);
                    // rcu-size-v1: a card alone on its row spans the row (no staircase of uneven widths).
                    page.Add(card);
                }
                else
                {
                    // On expansion let the other cards hold their natural height.
                    VisualElement row = null;
                    int expanded = 0;
                    void FoldChanged(bool open)
                    {
                        expanded += open ? 1 : -1;
                        row.style.alignItems = new StyleEnum<Align>(expanded > 0 ? Align.FlexStart : Align.Stretch);
                    }
                    row = Columns(groups.Skip(i).Take(count).Select(g => RenderBlocks(tab, g, FoldChanged)));
                    page.Add(row);
                }
                i += count;
            }

            (float Width, int Height) Estimate(List<PanelBlock> group)
            {
                float width = 315f;
                int lines = 2;
                foreach (var b in group)
                {
                    if (b.Source is Leaderboard or PlayerHonours or Headlines or MonthlyHeatmap or SeasonFlow or
                        CoverTeasers or AchievementShelf or AchievementCodex or ChallengeBoard) width = available;
                    if (b.Source is TeamProfile or SeasonChart or GradeCard) width = Math.Max(width, 480f);
                    int run = 0;
                    for (int n = b.Start; n < b.Start + b.Count; n++)
                    {
                        var entry = tab.Rows[n];
                        if (entry.Kind is PanelRowKind.KeyValue or PanelRowKind.TableRow)
                        {
                            if (++run > SeasonPreviewRows + 1) continue;
                        }
                        else run = 0;
                        if (entry.Kind == PanelRowKind.TableHeader)
                            width = Math.Max(width, entry.PreferredWidth + 42f);
                        else if (entry.Kind == PanelRowKind.KeyValue)
                            width = Math.Max(width, Math.Min(650f, entry.Cells.Sum(c => PanelModelBuilder.DisplayWidth(c)) + 104f));
                        else if (entry.Kind is PanelRowKind.Text or PanelRowKind.Note or PanelRowKind.Bullet or
                            PanelRowKind.PositiveBullet or PanelRowKind.NegativeBullet)
                            width = Math.Max(width, Math.Min(850f, PanelModelBuilder.DisplayWidth(entry.Text) + 70f));
                        else if (entry.Kind is PanelRowKind.Highlight or PanelRowKind.Keywords or PanelRowKind.Squares)
                            width = Math.Max(width, 530f);
                        lines += entry.Kind == PanelRowKind.Highlight ? 3 : 1;
                    }
                }
                return (width, lines);
            }
        }

        private static float MvpPortraitSize => Plugin.RecapOnly ? 96f : 158f;

        private VisualElement MvpCard(SeasonMvp mvp)
        {
            var card = Card();
            card.style.backgroundColor = new StyleColor(HighlightBg);
            card.style.borderLeftWidth = new StyleFloat(3f);
            card.style.borderLeftColor = new StyleColor(NoticeColor);
            if (_rows) card.style.flexDirection = _rowDirection;
            card.style.alignItems = new StyleEnum<Align>(Align.Center);
            var image = PlayerPicture(mvp.Portrait, MvpPortraitSize, MvpPortraitSize);
            if (image != null)
            {
                if (_rows) image.style.marginRight = new StyleLength(24f);
                else image.style.marginBottom = new StyleLength(12f);
                card.Add(image);
            }

            var copy = new VisualElement();
            copy.style.flexGrow = new StyleFloat(1f);
            copy.style.flexShrink = new StyleFloat(1f);
            copy.style.minWidth = new StyleLength(0f);
            if (Plugin.RecapOnly)
            {
                copy.Add(Text(PanelText.Bold(mvp.Title), 13f, NoticeColor, rich: true));
                copy.Add(Spaced(Text(PanelText.Bold(mvp.Name), 20f, TextColor, rich: true), 3f, 8f));
                copy.Add(Tiles(mvp.Stats.Items.Take(4), compact: true));
                foreach (var stat in mvp.Stats.Items.Skip(4))
                    copy.Add(Text(stat.Label + "  " + stat.Value, 12f, TextColor));
            }
            else
            {
                copy.Add(Text(PanelText.Bold(mvp.Title), 19f, NoticeColor, rich: true));
                copy.Add(Spaced(Text(PanelText.Bold(mvp.Name), 36f, TextColor, rich: true), 3f, 8f));
                copy.Add(Tiles(mvp.Stats.Items, compact: true));
            }
            copy.Add(Spaced(Text(mvp.Selection, 13f, DimColor), 8f, 0f));
            card.Add(copy);
            return card;
        }

        // mg-art-v1 (jacob 12-11 'Magnific 다 적용 · 결산만도 같이'): the cover card gets the dimmed stadium (the same picture as
        //   야고비's header) behind its words — dark looks only (the light paper looks keep the plain card), off with Panel.BackgroundArt.
        private void CoverArt(VisualElement cover)
        {
            if (!_absolute || Plugin.PanelArt?.Value == false) return;
            if (0.299f * TextColor.r + 0.587f * TextColor.g + 0.114f * TextColor.b < 0.5f) return;
            if (ReportArtwork.Scene is not { } scene || Picture(scene, 1024f, 328f, 1024, true) is not { } art) return;
            if (!Try(() => Anchor(art, 0f))) return;
            Try(() => { art.style.width = new StyleLength(Length.Percent(100f)); art.style.height = new StyleLength(Length.Percent(100f)); });
            Try(() => { if (art is Image img) img.tintColor = new Color(1f, 1f, 1f, (Plugin.RecapOnly ? 0.16f : 0.55f)); });
            Try(() => cover.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden));
            cover.Add(art);
        }

        // recap-art-v2 (jacob 12-11 '메그니픽 이용하면 더 업글'): each page's title sits on a dimmed Magnific picture band
        //   (assets/band-<page>.jpg, 640x160) — dark looks only, off with Panel.BackgroundArt, like the cover's stadium.
        private VisualElement PageBand(PanelTab tab, VisualElement title, bool fullWin)
        {
            if (!_absolute || Plugin.PanelArt?.Value == false) return null;
            if (0.299f * TextColor.r + 0.587f * TextColor.g + 0.114f * TextColor.b < 0.5f) return null;
            if (ReportArtwork.Band(tab.Id) is not { } picture || Picture(picture, 640f, 160f, 640, true) is not { } art) return null;
            if (!Try(() => Anchor(art, 0f))) return null;
            var band = Card();
            Try(() => band.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden));
            Try(() => band.style.minHeight = new StyleLength((Plugin.RecapOnly ? fullWin ? 42f : 44f : fullWin ? 60f : 82f)));
            Try(() => band.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd));
            Try(() => { art.style.width = new StyleLength(Length.Percent(100f)); art.style.height = new StyleLength(Length.Percent(100f)); });
            Try(() => { if (art is Image img) img.tintColor = new Color(1f, 1f, 1f, 0.38f); });
            band.Add(art);
            // Fable R-6: a flat veil of the card colour under the title (UI Toolkit has no gradient), so busy pictures stay quiet
            var veil = new VisualElement();
            if (Try(() => Anchor(veil, 0f)))
            {
                veil.style.backgroundColor = new StyleColor(new Color(TitleBg.r, TitleBg.g, TitleBg.b, (Plugin.RecapOnly ? 0.72f : 0.35f)));
                band.Add(veil);
            }
            band.Add(title);
            return band;
        }

        private void Cover(VisualElement page, PanelTab tab)
        {
            var identity = new VisualElement();
            identity.style.minWidth = new StyleLength(0f);
            if (WidePage)
            {
                identity.style.flexDirection = _rowDirection;
                identity.style.alignItems = new StyleEnum<Align>(Align.Center);
            }
            float crestSize = (Plugin.RecapOnly ? WidePage ? 90f : 64f : WidePage ? 174f : 112f);
            var crest = Picture(_model.Artwork?.Crest, crestSize, crestSize);
            if (crest != null)
            {
                if (WidePage) crest.style.marginRight = new StyleLength(25f);
                else crest.style.marginBottom = new StyleLength(12f);
                identity.Add(crest);
            }

            var copy = new VisualElement();
            copy.style.minWidth = new StyleLength(0f);
            copy.style.flexShrink = new StyleFloat(1f);
            Label coverTitle;
            if (Plugin.RecapOnly)
            {
                copy.Add(Spaced(Text(PanelText.Bold(_model.Club), 23f, TextColor, rich: true), 0f, 3f));
                copy.Add(Spaced(Text(_model.Banner, 13f, NoticeColor), 1f, 2f));
                coverTitle = Text(_model.CoverTitle, 13f, AccentColor);
                coverTitle.style.minWidth = new StyleLength(0f);
                coverTitle.style.flexShrink = new StyleFloat(1f);
            }
            else
            {
                copy.Add(Spaced(Text(_model.Banner, 15f, NoticeColor), 4f, 5f));
                copy.Add(Spaced(Text(PanelText.Bold(_model.Club), WidePage ? 56f : 32f,
                    TextColor, rich: true), 0f, 4f));
                coverTitle = Text(_model.CoverTitle, WidePage ? 37f : 23f, AccentColor);
            }
            // yic-v2 (jacob 12-11 추가본 전각 도장): the season's seal right of the title (결산만 mode shows the same panel)
            float sealSize = (Plugin.RecapOnly ? WidePage ? 32f : 28f : WidePage ? 58f : 42f);
            var sealPic = _model.Document?.Seal is { } sealKey ? Picture(ReportArtwork.Seal(sealKey), sealSize, sealSize) : null;
            if (sealPic != null)
            {
                var titleRow = new VisualElement();
                titleRow.style.flexDirection = _rowDirection;
                titleRow.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => sealPic.style.marginLeft = new StyleLength(12f));
                Try(() => sealPic.style.flexShrink = new StyleFloat(0f));
                titleRow.Add(coverTitle);
                titleRow.Add(sealPic);
                copy.Add(titleRow);
            }
            else copy.Add(coverTitle);
            copy.Add(Spaced(Text(_model.Subtitle, Plugin.RecapOnly ? 12f : 16f, DimColor), Plugin.RecapOnly ? 3f : 8f, Plugin.RecapOnly ? 3f : 8f));
            identity.Add(copy);

            var cover = Card();
            CoverArt(cover);
            if (WidePage)
            {
                cover.style.flexDirection = _rowDirection;
                cover.style.alignItems = new StyleEnum<Align>(Align.Center);
                identity.style.flexBasis = new StyleLength(0f);
                identity.style.flexGrow = new StyleFloat((Plugin.RecapOnly ? 0.72f : 1.35f));
            }
            cover.Add(identity);
            // motta-cover-v1 (jacob 12-11, from MOTTA's recap): the season's numbers always sit in the cover box; the trophies
            // (won, and the line of the ones still chased or missed) get their own card under it.
            var shelves = tab.Blocks.Where(block => block.Source is TrophyShelf).ToList();
            bool tilesInCover = _model.Tiles.Count > 0;
            if (tilesInCover)
            {
                var numbers = Plugin.RecapOnly
                    ? Tiles(_model.Tiles.Take(4), compact: !WidePage, notes: _model.TileNotes)
                    : Tiles(_model.Tiles, compact: true, notes: _model.TileNotes);
                if (WidePage)
                {
                    numbers.style.flexBasis = new StyleLength(0f);
                    numbers.style.flexGrow = new StyleFloat(1f);
                    numbers.style.marginLeft = new StyleLength(16f);
                }
                else numbers.style.marginTop = new StyleLength(12f);
                cover.Add(numbers);
            }
            else
                foreach (var shelf in shelves)
                    cover.Add(CoverTrophies(tab.Rows.Skip(shelf.Start).Take(shelf.Count).ToArray()));
            page.Add(cover);
            if (Plugin.RecapOnly)
            {
                for (int i = 4; i < _model.Tiles.Count; i++)
                {
                    var item = _model.Tiles[i];
                    string note = i < _model.TileNotes.Count ? _model.TileNotes[i] : null;
                    page.Add(Text(item.Label + "  " + item.Value + "  " + note, 12f, TextColor));
                }
            }
            if (tilesInCover)
                foreach (var shelf in shelves)
                {
                    var rows = tab.Rows.Skip(shelf.Start).Take(shelf.Count).ToArray();
                    var source = shelf.Source as TrophyShelf;
                    if (source == null || source.Competitions.Count == 0 && source.Entered.Count == 0) continue;
                    Try(() =>
                    {
                        var trophyCard = Card();
                        trophyCard.Add(CoverTrophies(rows, standalone: true));
                        page.Add(Spaced(trophyCard, 8f, 0f));
                    });
                }

            AddGrid(page, tab, tab.Blocks.Where(b => b.Source is not TrophyShelf).ToList(), 2);
            // motta-ui-v1: the season wrap / MVP pack shortcuts are one small row at the end, not two big buttons on top.
            if (_model.Document is { } spotDocument && spotDocument.Spotlight.Count > 0) Try(() => page.Add(SpotlightButtons(spotDocument, compact: true)));
            AddInFmRecapSection(page);
        }

        private VisualElement CoverTrophies(IReadOnlyList<PanelRow> rows, bool standalone = false)
        {
            var shelf = new VisualElement();
            shelf.style.minWidth = new StyleLength(0f);
            if (standalone) { }   // motta-cover-v1: a card of its own under the cover box
            else if (WidePage)
            {
                shelf.style.flexBasis = new StyleLength(0f);
                shelf.style.flexGrow = new StyleFloat(1f);
                shelf.style.marginLeft = new StyleLength(16f);
                shelf.style.paddingLeft = new StyleLength(16f);
                shelf.style.borderLeftWidth = new StyleFloat(1f);
                shelf.style.borderLeftColor = new StyleColor(TileBg);
            }
            else shelf.style.marginTop = new StyleLength(12f);
            var tiles = new VisualElement();
            var after = new List<PanelRow>();
            if (_rows)
            {
                tiles.style.flexDirection = _rowDirection;
                tiles.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
                if (Plugin.RecapOnly) tiles.style.maxWidth = new StyleLength(660f);
            }
            foreach (var row in rows)
            {
                if (row.Kind != PanelRowKind.Trophy)
                {
                    // motta-cover-v1: the "still chasing / missed" line goes under the trophies, the heading above them.
                    if (standalone && row.Kind == PanelRowKind.Note) after.Add(row);
                    else shelf.Add(Row(row));
                    continue;
                }
                var tile = new VisualElement();
                if (Plugin.RecapOnly)
                {
                    tile.style.width = new StyleLength(Length.Percent(WidePage ? 32f : 47f));
                    tile.style.maxWidth = new StyleLength(210f);
                    tile.style.marginRight = new StyleLength(Length.Percent(1f));
                }
                else
                {
                    tile.style.width = new StyleLength(150f);
                    tile.style.marginRight = new StyleLength(10f);
                }
                tile.style.marginTop = new StyleLength(8f);
                tile.style.alignItems = new StyleEnum<Align>(Align.Center);
                Pad(tile, 6f, 4f);
                var photo = TrophyDisplay(row.Image, Plugin.RecapOnly ? 62f : 106f, Plugin.RecapOnly ? 68f : 118f);
                if (photo != null) tile.Add(Spaced(photo, 0f, 7f));
                var caption = Text(row.Text, (Plugin.RecapOnly ? 13f : 15f), TextColor);
                if (_right) caption.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                tile.Add(caption);
                tiles.Add(tile);
            }
            shelf.Add(tiles);
            foreach (var row in after) shelf.Add(Row(row));
            return shelf;
        }

        private VisualElement RenderBlocks(PanelTab tab, IEnumerable<PanelBlock> blocks, Action<bool> foldChanged = null)
        {
            var card = Card();
            foreach (var block in blocks)
            {
                if (block.Source is Table t && AddLeagueOrExpiry(card, t, tab.Rows, block)) continue;
                if (block.Source is CompetitionCard)
                {
                    var heading = tab.Rows[block.Start];
                    var cup = TrophyDisplay(heading.Image, Plugin.RecapOnly ? 54f : 102f, Plugin.RecapOnly ? 60f : 114f);
                    if (cup != null) card.Add(Spaced(cup, 0f, 8f));
                    card.Add(Text(PanelText.Bold(heading.Cells[1]), (Plugin.RecapOnly ? 13f : 22f), TextColor, rich: true));
                    if (heading.Cells[2].Length > 0)
                        card.Add(Spaced(Text(heading.Cells[2], Plugin.RecapOnly ? 13f : 17f, NoticeColor), 3f, 5f));
                    if (Plugin.RecapOnly)
                    {
                        SeasonRows(card, tab, block.Start + 1, block.Start + block.Count, foldChanged: foldChanged);
                    }
                    else
                    {
                        for (int i = block.Start + 1; i < block.Start + block.Count; i++)
                            card.Add(Row(tab.Rows[i]));
                    }
                    continue;
                }
                if (_rows && block.Source is Leaderboard board && board.Lists.Count > 0)
                {
                    card.Add(LeaderCards(board));
                    continue;
                }
                if (_rows && block.Source is TeamProfile profile && profile.Stats.Count > 0)
                {
                    card.Add(ProfileRows(profile));
                    continue;
                }
                if (_rows && block.Source is Headlines news && news.Stories.Count > 0)
                {
                    card.Add(NewsCards(news));
                    continue;
                }
                if (_rows && block.Source is AchievementShelf shelf && shelf.Badges.Count > 0)
                {
                    card.Add(BadgeGrid(shelf));
                    continue;
                }
                if (_rows && block.Source is WrappedDeck deck && deck.Slides.Count > 0)
                {
                    if (Try(() => card.Add(WrappedTiles(deck)))) continue;
                }
                if (_rows && block.Source is FutSquad futSquad)
                {
                    if (Try(() => card.Add(FutSquadElement(futSquad)))) continue;
                }
                if (_rows && block.Source is FutBinder futBinder && futBinder.Cards.Count > 0)
                {
                    if (Try(() => card.Add(FutBinderElement(futBinder)))) continue;
                }
                if (_rows && block.Source is FutMovers futMovers)
                {
                    if (Try(() => card.Add(FutMoversElement(futMovers)))) continue;
                }
                if (_rows && block.Source is ChallengeBoard challenges && challenges.Items.Count > 0)
                {
                    if (Try(() => card.Add(ChallengeTiles(challenges)))) continue;
                }
                if (_rows && block.Source is AchievementCodex codex && codex.Entries.Count > 0)
                {
                    card.Add(CodexRows(codex));
                    continue;
                }
                if (_rows && block.Source is MonthlyHeatmap heat && heat.Cells.Count > 0)
                {
                    card.Add(HeatTiles(heat));
                    continue;
                }
                if (_rows && block.Source is PlayerHonours honours && honours.Titles.Count > 0)
                {
                    card.Add(HonourCards(honours));
                    continue;
                }
                if (_rows && block.Source is Pitch)
                {
                    card.Add(PitchField(tab, block));
                    continue;
                }
                if (_rows && block.Source is SeasonChart chart && chart.Rounds.Count > 0)
                {
                    if (Plugin.RecapOnly)
                    {
                        SeasonRows(card, tab, block.Start, block.Start + block.Count, foldChanged: foldChanged);
                    }
                    else
                    {
                        for (int i = block.Start; i < block.Start + block.Count; i++)
                            card.Add(Row(tab.Rows[i]));
                    }
                    card.Add(SeasonBars(chart));
                    continue;
                }
                if (Plugin.RecapOnly)
                {
                    SeasonRows(card, tab, block.Start, block.Start + block.Count, block.Source as Table, foldChanged);
                }
                else
                {
                    if (_rows && tab.Id == "injuries" && block.Source is Facts severity)
                    {
                        card.Add(Tiles(severity.Items, compact: true));
                        continue;
                    }
                    for (int i = block.Start; i < block.Start + block.Count; i++)
                        card.Add(Row(tab.Rows[i]));
                }
            }
            return card;
        }

        /// <summary>Top three of each category in small cards side by side: rank, face, name, value.</summary>
        private VisualElement LeaderCards(Leaderboard board)
        {
            var row = new VisualElement();
            row.style.flexDirection = _rowDirection;
            row.style.flexShrink = new StyleFloat(0f);
            bool first = true;
            foreach (var list in board.Lists)
            {
                var panel = new VisualElement();
                panel.style.flexGrow = new StyleFloat(1f);
                panel.style.flexBasis = new StyleLength(0f);
                panel.style.minWidth = new StyleLength(0f);
                if (!first) panel.style.marginLeft = new StyleLength(8f);
                first = false;
                panel.style.backgroundColor = new StyleColor(HighlightBg);
                panel.style.borderTopLeftRadius = panel.style.borderTopRightRadius =
                    panel.style.borderBottomLeftRadius = panel.style.borderBottomRightRadius = new StyleLength(6f);
                Pad(panel, 10f, 6f);
                panel.Add(Spaced(Text(PanelText.Bold(list.Title), 13f, AccentColor, rich: true), 0f, 4f));
                for (int i = 0; i < list.Entries.Count; i++)
                {
                    var entry = list.Entries[i];
                    var line = new VisualElement();
                    line.style.flexDirection = _rowDirection;
                    line.style.alignItems = new StyleEnum<Align>(Align.Center);
                    line.style.flexShrink = new StyleFloat(0f);
                    line.style.minHeight = new StyleLength(30f);
                    var rank = Text(PanelText.Bold((i + 1).ToString(System.Globalization.CultureInfo.InvariantCulture)), 13f,
                        i == 0 ? AccentColor : DimColor, rich: true, wrap: false);
                    rank.style.width = new StyleLength(16f);
                    rank.style.flexShrink = new StyleFloat(0f);
                    line.Add(rank);
                    var face = PlayerPicture(entry.Face, 26f, 28f);
                    if (face != null)
                    {
                        face.style.marginRight = new StyleLength(6f);
                        line.Add(face);
                    }
                    var name = Text(entry.Name, (Plugin.RecapOnly ? 13f : 13.5f), TextColor);
                    name.style.flexGrow = new StyleFloat(1f);
                    name.style.flexShrink = new StyleFloat(1f);
                    name.style.minWidth = new StyleLength(0f);
                    line.Add(name);
                    line.Add(Text(PanelText.Bold(entry.Value), (Plugin.RecapOnly ? 13f : 13.5f), i == 0 ? AccentColor : TextColor, rich: true, wrap: false));
                    panel.Add(line);
                }
                row.Add(panel);
            }
            return row;
        }

        private static readonly Color StrengthChip = new Color(0.20f, 0.62f, 0.36f, 1f);
        private static readonly Color WeaknessChip = new Color(0.80f, 0.29f, 0.27f, 1f);
        private static readonly Color NeutralChip = new Color(0.30f, 0.36f, 0.45f, 1f);

        /// <summary>Strength / weakness chips: tag, measure, five rank dots, value and league rank.</summary>
        private VisualElement ProfileRows(TeamProfile profile)
        {
            var list = new VisualElement();
            list.style.flexShrink = new StyleFloat(0f);
            list.style.maxWidth = new StyleLength(620f);
            if (!string.IsNullOrEmpty(profile.Summary)) list.Add(Spaced(Text(PanelText.Bold(profile.Summary), (Plugin.RecapOnly ? 13f : 14f), TextColor, rich: true), 2f, 6f));
            foreach (var stat in profile.Stats)
            {
                var color = stat.Tone == ChipTone.Strength ? StrengthChip : stat.Tone == ChipTone.Weakness ? WeaknessChip : NeutralChip;
                var line = new VisualElement();
                line.style.flexDirection = _rowDirection;
                line.style.alignItems = new StyleEnum<Align>(Align.Center);
                line.style.flexShrink = new StyleFloat(0f);
                line.style.minHeight = new StyleLength(36f);
                line.style.borderBottomWidth = new StyleFloat(1f);
                line.style.borderBottomColor = new StyleColor(CardBorder);

                var chip = Text(PanelText.Bold(profile.ToneLabel(stat.Tone)), Plugin.RecapOnly ? 12f : 11.5f, TextColor, rich: true, wrap: Plugin.RecapOnly);
                chip.style.width = new StyleLength(Plugin.RecapOnly ? 60f : 44f);
                chip.style.flexShrink = new StyleFloat(0f);
                chip.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                chip.style.backgroundColor = new StyleColor(new Color(color.r, color.g, color.b, 0.28f));
                chip.style.borderTopWidth = chip.style.borderBottomWidth = chip.style.borderLeftWidth = chip.style.borderRightWidth = new StyleFloat(1f);
                chip.style.borderTopColor = chip.style.borderBottomColor = chip.style.borderLeftColor = chip.style.borderRightColor = new StyleColor(color);
                chip.style.borderTopLeftRadius = chip.style.borderTopRightRadius =
                    chip.style.borderBottomLeftRadius = chip.style.borderBottomRightRadius = new StyleLength(4f);
                chip.style.marginRight = new StyleLength(10f);
                line.Add(chip);

                var metric = Text(stat.Metric, Plugin.RecapOnly ? 13f : 13.5f, TextColor, wrap: Plugin.RecapOnly);
                metric.style.flexGrow = new StyleFloat(1f);
                metric.style.flexShrink = new StyleFloat(1f);
                metric.style.minWidth = new StyleLength((Plugin.RecapOnly ? 0f : 96f));
                line.Add(metric);

                var dots = new VisualElement();
                dots.style.flexDirection = _rowDirection;
                dots.style.flexShrink = new StyleFloat(0f);
                dots.style.marginRight = new StyleLength(10f);
                for (int i = 0; i < 5; i++)
                {
                    var dot = new VisualElement();
                    dot.style.width = new StyleLength(9f);
                    dot.style.height = new StyleLength(9f);
                    dot.style.marginRight = new StyleLength(2f);
                    dot.style.borderTopLeftRadius = dot.style.borderTopRightRadius =
                        dot.style.borderBottomLeftRadius = dot.style.borderBottomRightRadius = new StyleLength(2f);
                    dot.style.backgroundColor = new StyleColor(i < stat.Dots ? color : new Color(1f, 1f, 1f, 0.12f));
                    dots.Add(dot);
                }
                line.Add(dots);
                // The value with its league rank under it, in one narrow column.
                var figures = new VisualElement();
                figures.style.width = new StyleLength(132f);
                figures.style.flexShrink = new StyleFloat(0f);
                var value = Text(PanelText.Bold(stat.Value), Plugin.RecapOnly ? 13f : 13.5f, TextColor, rich: true, wrap: Plugin.RecapOnly);
                if (_right) value.style.unityTextAlign = _alignRight;
                figures.Add(value);
                var rank = Text(stat.Rank, Plugin.RecapOnly ? 12f : 11f, DimColor, wrap: Plugin.RecapOnly);
                if (_right) rank.style.unityTextAlign = _alignRight;
                figures.Add(rank);
                line.Add(figures);
                list.Add(line);
            }
            return list;
        }

        /// <summary>The season's top stories as news cards: picture, kicker, headline, one line.</summary>
        private VisualElement NewsCards(Headlines news)
        {
            var row = new VisualElement();
            row.style.flexDirection = _rowDirection;
            row.style.flexShrink = new StyleFloat(0f);
            bool first = true;
            foreach (var story in news.Stories)
            {
                var item = new VisualElement();
                item.style.flexDirection = _rowDirection;
                item.style.alignItems = new StyleEnum<Align>(Align.Center);
                item.style.flexGrow = new StyleFloat(1f);
                item.style.flexBasis = new StyleLength(0f);
                item.style.minWidth = new StyleLength(0f);
                if (!first) item.style.marginLeft = new StyleLength(8f);
                first = false;
                item.style.backgroundColor = new StyleColor(HighlightBg);
                item.style.borderTopWidth = new StyleFloat(2f);
                item.style.borderTopColor = new StyleColor(AccentColor);
                item.style.borderTopLeftRadius = item.style.borderTopRightRadius =
                    item.style.borderBottomLeftRadius = item.style.borderBottomRightRadius = new StyleLength(6f);
                Pad(item, 10f, 8f);
                var picture = Picture(story.Image, 52f, 56f);
                if (picture != null)
                {
                    picture.style.marginRight = new StyleLength(10f);
                    item.Add(picture);
                }
                var copy = new VisualElement();
                copy.style.flexGrow = new StyleFloat(1f);
                copy.style.flexShrink = new StyleFloat(1f);
                copy.style.minWidth = new StyleLength(0f);
                copy.Add(Text(PanelText.Bold(story.Kicker), 11.5f, AccentColor, rich: true));
                copy.Add(Spaced(Text(PanelText.Bold(story.Title), (Plugin.RecapOnly ? 13f : 15f), TextColor, rich: true), 1f, 2f));
                if (!string.IsNullOrEmpty(story.Text)) copy.Add(Text(story.Text, 12.5f, DimColor));
                item.Add(copy);
                row.Add(item);
            }
            return row;
        }

        private static readonly Color GoldMedal = new Color(0.96f, 0.76f, 0.30f, 1f);
        private static readonly Color SilverMedal = new Color(0.78f, 0.82f, 0.88f, 1f);
        private static readonly Color BronzeMedal = new Color(0.84f, 0.56f, 0.36f, 1f);

        private static readonly Color LegendMedal = new Color(0.71f, 0.55f, 1f, 1f);
        private static readonly Color NewChip = new Color(1f, 0.83f, 0.30f, 1f);

        private static Color MedalColor(BadgeTier tier) => tier switch
        {
            BadgeTier.Legend => LegendMedal,
            BadgeTier.Gold => GoldMedal,
            BadgeTier.Silver => SilverMedal,
            _ => BronzeMedal,
        };

        private static void Round(VisualElement e, float radius) =>
            e.style.borderTopLeftRadius = e.style.borderTopRightRadius =
                e.style.borderBottomLeftRadius = e.style.borderBottomRightRadius = new StyleLength(radius);

        /// <summary>A thin progress bar, filled to <paramref name="share"/> (0..1).</summary>
        private static VisualElement Bar(double share, Color fill, float width)
        {
            var track = new VisualElement();
            track.style.width = new StyleLength(width);
            track.style.height = new StyleLength(5f);
            track.style.flexShrink = new StyleFloat(0f);
            track.style.backgroundColor = new StyleColor(new Color(1f, 1f, 1f, 0.10f));
            Round(track, 3f);
            var bar = new VisualElement();
            bar.style.width = new StyleLength(width * (float)Math.Max(0, Math.Min(1, share)));
            bar.style.height = new StyleLength(5f);
            bar.style.backgroundColor = new StyleColor(fill);
            Round(bar, 3f);
            track.Add(bar);
            return track;
        }

        private static readonly Color[] HeatColors =
        {
            new Color(0.85f, 0.34f, 0.29f, 1f), new Color(0.85f, 0.60f, 0.29f, 1f), new Color(0.55f, 0.61f, 0.69f, 1f),
            new Color(0.35f, 0.73f, 0.49f, 1f), new Color(0.18f, 0.82f, 0.54f, 1f),
        };

        /// <summary>League months as coloured tiles: points large, record, goals, points per game and position.</summary>
        private VisualElement HeatTiles(MonthlyHeatmap heat)
        {
            var root = new VisualElement();
            root.style.flexShrink = new StyleFloat(0f);
            var grid = new VisualElement();
            grid.style.flexDirection = _rowDirection;
            grid.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
            grid.style.marginTop = new StyleLength(4f);
            foreach (var cell in heat.Cells)
            {
                var color = HeatColors[Math.Max(0, Math.Min(HeatColors.Length - 1, cell.Level))];
                var tile = new VisualElement();
                if (Plugin.RecapOnly)
                {
                    tile.style.width = new StyleLength(Length.Percent(WidePage ? 32f : 48f));
                    tile.style.marginRight = new StyleLength(Length.Percent(1f));
                }
                else
                {
                    tile.style.width = new StyleLength(136f * Math.Max(1f, TextScale));   // rcx-kit9-v1: 96 cut '경기당 1.33점 · 1…'
                    tile.style.marginRight = new StyleLength(6f);
                }
                tile.style.marginBottom = new StyleLength(6f);
                tile.style.backgroundColor = new StyleColor(Color.Lerp(TileBg, color, (Plugin.RecapOnly ? 0.10f : 0.30f)));
                tile.style.borderTopWidth = new StyleFloat(3f);
                tile.style.borderTopColor = new StyleColor(color);
                Round(tile, 6f);
                Pad(tile, 8f, 6f);
                if (Plugin.RecapOnly)
                {
                    tile.Add(Text(PanelText.Bold(cell.Month), 12f, DimColor, rich: true));
                    tile.Add(Text(PanelText.Bold(cell.Points), 20f, TextColor, rich: true));
                    tile.Add(Text(cell.Record + " · " + cell.Goals, 12f, TextColor));
                    tile.Add(Text(cell.MonthEnd == null ? cell.PerGame : cell.PerGame + " · " + cell.MonthEnd, 12f, DimColor));
                }
                else
                {
                    tile.Add(Text(PanelText.Bold(cell.Month), 11.5f, DimColor, rich: true, wrap: false));
                    tile.Add(Text(PanelText.Bold(cell.Points), 20f, TextColor, rich: true, wrap: false));
                    tile.Add(Text(cell.Record + " · " + cell.Goals, 11f, TextColor, wrap: false));
                    tile.Add(Text(cell.MonthEnd == null ? cell.PerGame : cell.PerGame + " · " + cell.MonthEnd, 11.5f, DimColor, wrap: false));
                }
                grid.Add(tile);
            }
            root.Add(grid);
            if (heat.LevelLabels != null)
            {
                var legend = new VisualElement();
                legend.style.flexDirection = _rowDirection;
                legend.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
                for (int i = heat.LevelLabels.Length - 1; i >= 0; i--)
                {
                    var chip = Text(heat.LevelLabels[i], Plugin.RecapOnly ? 12f : 11.5f, DimColor, wrap: Plugin.RecapOnly);
                    chip.style.backgroundColor = new StyleColor(Color.Lerp(TileBg, HeatColors[Math.Min(i, HeatColors.Length - 1)], Plugin.RecapOnly ? 0.10f : 0.25f));
                    chip.style.marginRight = new StyleLength(4f);
                    Round(chip, 6f);
                    Pad(chip, 6f, 1f);
                    legend.Add(chip);
                }
                root.Add(legend);
            }
            return root;
        }

        /// <summary>Player titles as small cards: portrait, title, name and the reason.</summary>
        private VisualElement HonourCards(PlayerHonours honours)
        {
            var grid = new VisualElement();
            grid.style.flexDirection = _rowDirection;
            grid.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
            grid.style.flexShrink = new StyleFloat(0f);
            grid.style.marginTop = new StyleLength(4f);
            foreach (var title in honours.Titles)
            {
                // Recap-only: at most three equal cells, with names allowed to wrap.
                var cell = new VisualElement();
                cell.style.width = new StyleLength(Length.Percent((Plugin.RecapOnly ? WidePage ? 33.32f : 50f : 25f)));
                cell.style.flexShrink = new StyleFloat(0f);
                cell.style.paddingRight = new StyleLength(6f);
                cell.style.paddingBottom = new StyleLength(6f);
                var tile = new VisualElement();
                tile.style.flexDirection = _rowDirection;
                tile.style.alignItems = new StyleEnum<Align>(Align.Center);
                tile.style.flexGrow = new StyleFloat(1f);
                tile.style.backgroundColor = new StyleColor(HighlightBg);
                tile.style.borderLeftWidth = new StyleFloat(3f);
                tile.style.borderLeftColor = new StyleColor(AccentColor);
                Round(tile, 6f);
                Pad(tile, 8f, 6f);
                var picture = PlayerPicture(title.Image, 40f, 40f);
                if (picture != null)
                {
                    picture.style.marginRight = new StyleLength(8f);
                    tile.Add(picture);
                }
                var copy = new VisualElement();
                copy.style.flexGrow = new StyleFloat(1f);
                copy.style.flexShrink = new StyleFloat(1f);
                copy.style.minWidth = new StyleLength(0f);
                if (Plugin.RecapOnly)
                {
                    copy.Add(Text(PanelText.Bold(title.Kicker), 11f, AccentColor, rich: true));
                    copy.Add(Text(PanelText.Bold(title.Title), 13f, TextColor, rich: true));
                    copy.Add(Text(title.Text ?? "", 12f, DimColor));
                }
                else
                {
                    copy.Add(Text(PanelText.Bold(title.Kicker), 11f, AccentColor, rich: true, wrap: false));
                    copy.Add(Text(PanelText.Bold(title.Title), 13.5f, TextColor, rich: true, wrap: false));
                    copy.Add(Text(title.Text ?? "", 11.5f, DimColor));
                }
                tile.Add(copy);
                cell.Add(tile);
                grid.Add(cell);
            }
            return grid;
        }

        private static readonly Color PitchStripeA = new Color(0.165f, 0.345f, 0.204f, 1f);
        private static readonly Color PitchStripeB = new Color(0.141f, 0.306f, 0.180f, 1f);
        private static readonly Color PitchMarking = new Color(1f, 1f, 1f, 0.55f);

        /// <summary>
        /// The formation on a striped pitch with touchlines, a halfway line, a centre circle and
        /// both penalty areas. The markings are drawn behind the players and never take the pointer.
        /// </summary>
        private VisualElement PitchField(PanelTab tab, PanelBlock block)
        {
            var wrapper = new VisualElement();
            wrapper.style.flexShrink = new StyleFloat(0f);
            var field = new VisualElement();
            field.style.flexShrink = new StyleFloat(0f);
            field.style.borderTopWidth = field.style.borderBottomWidth =
                field.style.borderLeftWidth = field.style.borderRightWidth = new StyleFloat(2f);
            field.style.borderTopColor = field.style.borderBottomColor =
                field.style.borderLeftColor = field.style.borderRightColor = new StyleColor(PitchMarking);
            field.style.borderTopLeftRadius = field.style.borderTopRightRadius =
                field.style.borderBottomLeftRadius = field.style.borderBottomRightRadius = new StyleLength(6f);
            if (_clip) field.style.overflow = _hidden;

            var lines = new List<VisualElement>();
            for (int i = block.Start; i < block.Start + block.Count; i++)
            {
                var row = tab.Rows[i];
                if (row.Kind != PanelRowKind.PitchLine)
                {
                    wrapper.Add(Row(row));
                    continue;
                }
                var line = Row(row);
                line.style.backgroundColor = new StyleColor(lines.Count % 2 == 0 ? PitchStripeA : PitchStripeB);
                lines.Add(line);
                field.Add(line);
            }
            if (lines.Count >= 2)
            {
                var middle = lines[lines.Count / 2];
                middle.style.borderTopWidth = new StyleFloat(2f);
                middle.style.borderTopColor = new StyleColor(PitchMarking);
                if (_absolute)
                {
                    Try(() =>
                    {
                        lines[0].Insert(0, PitchMark(atTop: true, circle: false));
                        lines[lines.Count - 1].Insert(0, PitchMark(atTop: false, circle: false));
                        middle.Insert(0, PitchMark(atTop: true, circle: true));
                        // rcx-kit9-v1 (PC kit9: the circle ran over the name above the halfway line): the row
                        // above draws its own top half behind its players, and each row clips at its edge.
                        if (_clip)
                        {
                            var above = lines[lines.Count / 2 - 1];
                            above.Insert(0, PitchMark(atTop: false, circle: true));
                            above.style.overflow = middle.style.overflow = _hidden;
                        }
                    });
                }
            }
            wrapper.Add(field);
            return wrapper;
        }

        private static VisualElement PitchMark(bool atTop, bool circle)
        {
            var mark = new VisualElement();
            mark.pickingMode = PickingMode.Ignore;
            mark.style.position = new StyleEnum<Position>(Position.Absolute);
            if (circle)
            {
                const float size = 84f;
                mark.style.width = mark.style.height = new StyleLength(size);
                mark.style.left = new StyleLength(Length.Percent(50f));
                mark.style.marginLeft = new StyleLength(-size / 2f);
                if (atTop) mark.style.top = new StyleLength(-size / 2f);
                else mark.style.bottom = new StyleLength(-size / 2f);
                mark.style.borderTopLeftRadius = mark.style.borderTopRightRadius =
                    mark.style.borderBottomLeftRadius = mark.style.borderBottomRightRadius = new StyleLength(size / 2f);
                mark.style.borderTopWidth = mark.style.borderBottomWidth =
                    mark.style.borderLeftWidth = mark.style.borderRightWidth = new StyleFloat(2f);
                mark.style.borderTopColor = mark.style.borderBottomColor =
                    mark.style.borderLeftColor = mark.style.borderRightColor = new StyleColor(PitchMarking);
                return mark;
            }
            mark.style.left = new StyleLength(Length.Percent(28f));
            mark.style.width = new StyleLength(Length.Percent(44f));
            mark.style.height = new StyleLength(Length.Percent(60f));
            if (atTop) mark.style.top = new StyleLength(0f);
            else mark.style.bottom = new StyleLength(0f);
            mark.style.borderLeftWidth = mark.style.borderRightWidth = new StyleFloat(2f);
            if (atTop) mark.style.borderBottomWidth = new StyleFloat(2f);
            else mark.style.borderTopWidth = new StyleFloat(2f);
            mark.style.borderLeftColor = mark.style.borderRightColor =
                mark.style.borderTopColor = mark.style.borderBottomColor = new StyleColor(PitchMarking);
            return mark;
        }

        private static readonly Color WinBar = new Color(0.35f, 0.83f, 0.58f, 1f);
        private static readonly Color DrawBar = new Color(0.55f, 0.59f, 0.65f, 1f);
        private static readonly Color LossBar = new Color(1f, 0.52f, 0.45f, 1f);

        /// <summary>
        /// One bar per league match, coloured by its result. When positions were recorded, a bar's
        /// height is the league position after the match (taller = higher up the table); otherwise
        /// the bars form a flat strip of results.
        /// </summary>
        private VisualElement SeasonBars(SeasonChart chart)
        {
            // Positions recorded for only a few rounds (the mod was installed mid-season) would
            // draw a handful of tall bars beside short ones: then only the results are shown.
            bool positions = chart.HasPositions && chart.Rounds.Count(r => r.Position != null) * 2 >= chart.Rounds.Count;
            float height = positions ? 96f : 16f;
            int teams = Math.Max(2, Math.Max(chart.Teams, chart.Rounds.Max(r => r.Position ?? 0)));
            var bars = new VisualElement();
            bars.style.flexDirection = _rowDirection;
            bars.style.alignItems = new StyleEnum<Align>(Align.FlexEnd);
            bars.style.height = new StyleLength(height);
            bars.style.marginTop = new StyleLength(10f);
            bars.style.marginBottom = new StyleLength(6f);
            bars.style.flexShrink = new StyleFloat(0f);
            foreach (var round in chart.Rounds)
            {
                var bar = new VisualElement();
                bar.style.flexGrow = new StyleFloat(1f);
                bar.style.flexBasis = new StyleLength(0f);
                bar.style.marginRight = new StyleLength(2f);
                // A match without a recorded position still shows its result, as a short bar.
                float share = !positions ? 1f : round.Position is int position ? (teams - position + 1f) / teams : 0.15f;
                bar.style.height = new StyleLength(Math.Max(4f, height * share));
                bar.style.backgroundColor = new StyleColor(round.Outcome == 'W' ? WinBar : round.Outcome == 'D' ? DrawBar : LossBar);
                bars.Add(bar);
            }
            // Rounds still to play: thin grey slots, so a few games do not stretch across the page.
            int slots = Math.Min(80, Math.Max(chart.Rounds.Count, chart.Length));
            var waiting = DimColor;
            waiting.a = 0.3f;
            for (int i = chart.Rounds.Count; i < slots; i++)
            {
                var empty = new VisualElement();
                empty.style.flexGrow = new StyleFloat(1f);
                empty.style.flexBasis = new StyleLength(0f);
                empty.style.marginRight = new StyleLength(2f);
                empty.style.height = new StyleLength(4f);
                empty.style.backgroundColor = new StyleColor(waiting);
                bars.Add(empty);
            }
            return bars;
        }

        private VisualElement Columns(IEnumerable<VisualElement> cards)
        {
            var row = new VisualElement();
            row.style.flexShrink = new StyleFloat(0f);
            row.style.minWidth = new StyleLength(0f);
            if (WidePage)
            {
                row.style.flexDirection = _rowDirection;
                if (Plugin.RecapOnly) row.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            }
            bool separated = false;
            foreach (var card in cards)
            {
                if (WidePage)
                {
                    card.style.flexBasis = new StyleLength(0f);
                    card.style.flexGrow = new StyleFloat(1f);
                    card.style.flexShrink = new StyleFloat(1f);
                    if (separated) card.style.marginLeft = new StyleLength(10f);
                }
                row.Add(card);
                separated = true;
            }
            return row;
        }

        /// <summary>A dashboard card: navy, thin border, rounded corners, tight padding.</summary>
        private static VisualElement Card()
        {
            var card = new VisualElement();
            card.style.minWidth = new StyleLength(0f);
            card.style.backgroundColor = new StyleColor(TitleBg);
            card.style.marginBottom = new StyleLength((Plugin.RecapOnly ? 8f : 10f));
            card.style.flexShrink = new StyleFloat(0f);
            card.style.borderTopWidth = card.style.borderBottomWidth =
                card.style.borderLeftWidth = card.style.borderRightWidth = new StyleFloat(1f);
            card.style.borderTopColor = card.style.borderBottomColor =
                card.style.borderLeftColor = card.style.borderRightColor = new StyleColor(CardBorder);
            card.style.borderTopLeftRadius = card.style.borderTopRightRadius =
                card.style.borderBottomLeftRadius = card.style.borderBottomRightRadius = new StyleLength(8f);
            Pad(card, Plugin.RecapOnly ? 12f : 14f, Plugin.RecapOnly ? 6f : 8f);
            return card;
        }
    }
}
