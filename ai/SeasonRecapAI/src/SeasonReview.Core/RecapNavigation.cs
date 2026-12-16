using System;
using System.Linq;

namespace SeasonReview
{
    // A presentation-only projection. Keep the document, browser, export and cached model unchanged.
    internal static class RecapNavigation
    {
        private static readonly string[] Destinations =
            { "overview", "league", "players", "lineup", "transfers", "finances", "fans", "story", "career", "outlook" };

        internal static int Destination(string section) => section switch
        {
            "now" or "league" or "timeline" or "lab" => 1,
            "players" or "awards" or "injuries" or "youth" or "fut" => 2,
            "lineup" => 3,
            "transfers" => 4,
            "finances" => 5,
            "fans" or "board" => 6,
            "career" or "achievements" => 8,
            "outlook" => 9,
            _ => 7, // full cover, wrapped, story, future sections
        };

        internal static PanelModel Project(PanelModel source, Strings strings, Func<double, string> money = null)
        {
            if (source.Document == null || source.Message != null || source.Tabs.FirstOrDefault()?.Id == "overview")
                return source;

            var result = new PanelModel
            {
                Title = source.Title, Subtitle = source.Subtitle, Club = source.Club, CoverTitle = source.CoverTitle,
                Banner = source.Banner, Document = source.Document, Artwork = source.Artwork, Close = source.Close,
                Notice = source.Notice, PreviousPage = source.PreviousPage, NextPage = source.NextPage
            };
            result.Tiles.AddRange(source.Tiles);
            result.TileNotes.AddRange(source.TileNotes);

            var pages = new PanelTab[Destinations.Length];
            PanelTab Page(int group)
            {
                var id = Destinations[group];
                string label = strings.Get("rcfm.nav." + id);
                return pages[group] ??= new PanelTab { Group = group, Id = id, Title = label, Label = label };
            }
            Page(0);
            result.Board = RecapBoard.Build(source.Document, strings, money);
            result.Source = source.Source ?? source;
            result.Key = source.Key ?? result.Source.Key ?? result.Source;
            foreach (var old in source.Tabs)
            {
                // Walk block ranges directly. A tab can contain parts which belong to different
                // destinations (e.g. lineup before players and finances after transfers).
                for (int i = 0; i < Math.Max(1, old.Parts.Count); ++i)
                {
                    var (id, first) = old.Parts.Count == 0 ? (old.Id, 0) : old.Parts[i];
                    int end = i + 1 == old.Parts.Count || old.Parts.Count == 0 ? old.Blocks.Count : old.Parts[i + 1].FirstBlock;
                    bool hasData = false;
                    for (int j = first; j < end; j++)
                        if (old.Blocks[j].Source is not (Subheading or Note)) { hasData = true; break; }
                    if (end <= first && id != "summary") continue;
                    // Preserve JoinPages' note-only sections on the detailed cover, without reviving empty tabs.
                    var target = Page(hasData ? Destination(id) : 7);
                    target.Parts.Add((id, target.Blocks.Count));
                    for (int j = first; j < end; ++j)
                    {
                        var b = old.Blocks[j];
                        target.Blocks.Add(b with { Start = target.Rows.Count });
                        for (int k = 0; k < b.Count; ++k) target.Rows.Add(old.Rows[b.Start + k]);
                    }
                }
            }
            // Some early/partial reports have a valid summary and no corresponding detail
            // section. Give that arrow a real destination containing just the available facts.
            foreach (var group in result.Board.Boxes.GroupBy(b => b.Page))
            {
                if (pages[group.Key] != null) continue;
                var page = Page(group.Key);
                page.Parts.Add((page.Id, 0));
                foreach (var box in group)
                {
                    page.Blocks.Add(new PanelBlock(new Subheading { Text = box.Title }, page.Rows.Count, 1));
                    page.Rows.Add(new PanelRow { Kind = PanelRowKind.Heading, Cells = new[] { box.Title } });
                    var facts = new Facts();
                    foreach (var row in box.Rows)
                        facts.Items.Add((string.Join(" · ", row.Cells.Take(row.Cells.Length - 1).Where(t => !string.IsNullOrEmpty(t))),
                            row.Cells[^1]));
                    if (box.Id == "trend")
                        foreach (var point in result.Board.Trend)
                            facts.Items.Add((strings.Format("rcfm.b.round", ("n", point.Round)), strings.Ordinal(point.Position)));
                    page.Blocks.Add(new PanelBlock(facts, page.Rows.Count, facts.Items.Count));
                    foreach (var item in facts.Items)
                        page.Rows.Add(new PanelRow { Kind = PanelRowKind.KeyValue, Cells = new[] { item.Label, item.Value },
                            Widths = new[] { 58f, 42f }, Numeric = new[] { false, true },
                            Alternate = page.Rows.Count % 2 == 0 });
                }
            }
            foreach (var page in pages)
                if (page != null) result.Tabs.Add(page);
            return result;
        }
    }
}
