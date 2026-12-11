using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // recap-join-v1 (jacob 12-10 "전체적으로 모든 창 다 확인해서 업글시켜"): thin pages ride on the page they belong
    // with, and what one page already shows is not repeated on another. Nothing is dropped: a joined section keeps
    // its id (links to it open its page) and stays in doc.Sections.
    internal sealed partial class ReportBuilder
    {
        /// <summary>Section → (page it joins, shown above that page's content).</summary>
        private static readonly (string Id, string Page, bool First)[] Joins =
        {
            ("timeline", "league", false),
            ("lineup", "players", true),
            ("injuries", "players", false),
            ("finances", "transfers", false),
            ("board", "fans", false),
            // recap-tidy2-v1 (jacob 12-11 '페이지들봐봐'): the season wrap is one launcher card; it opens the story page.
            ("wrapped", "story", true),
        };

        internal static void JoinPages(ReportDocument doc)
        {
            ReportSection Get(string id) => doc.Sections.FirstOrDefault(s => s.Id == id);
            foreach (var (id, page, first) in Joins)
            {
                var part = Get(id);
                var host = Get(page);
                if (part == null || host == null || host.JoinedTo != null || part.Blocks.Count == 0) continue;
                part.JoinedTo = host.Id;
                part.JoinFirst = first;
                part.TabGroup = host.TabGroup;
            }
            // recap-skip-v1: a page with nothing but "not read yet" notes is not a page of its own; its note waits
            // at the end of the cover, so nobody turns to an empty page.
            if (Get("summary") is { } cover)
                foreach (var section in doc.Sections.Where(s => s.JoinedTo == null && s != cover && s.Id != "outlook").ToList())
                    if (doc.PageParts(section) is var parts && parts.Any(part => part.Blocks.Count > 0) &&
                        parts.All(part => part.Blocks.All(b => b is Note)))
                        foreach (var part in doc.PageParts(section))
                        {
                            part.JoinedTo = cover.Id;
                            part.JoinFirst = false;
                            part.TabGroup = cover.TabGroup;
                        }
            // The league page has the season chart, the months and the home/away grades: the "now" page keeps
            // where we stand, the next games, the leaders, the table and the recent games.
            if (Get("now") is { } now && Get("league") is { } league &&
                league.Blocks.Any(b => b is SeasonChart || b is MonthlyHeatmap || b is GradeCard))
                RemoveGroups(now, group => group.Any(b => b is SeasonChart || b is MonthlyHeatmap || b is GradeCard));
            // One place for the player of the season and the honours: the awards page.
            if (Get("players") is { } players && Get("awards") is { } awards)
            {
                if (awards.Blocks.OfType<SeasonMvp>().Any()) players.Blocks.RemoveAll(b => b is SeasonMvp);
                var honours = TakeGroups(players, group => group.Any(b => b is PlayerHonours));
                int at = awards.Blocks.FindIndex(b => b is Subheading);
                if (at < 0) awards.Blocks.AddRange(honours);
                else awards.Blocks.InsertRange(at, honours);
            }
        }

        /// <summary>
        /// recap-tidy2-v1 (jacob 12-11 '결산만 모드 페이지들봐봐'): no big boxes that only say "not yet". Grade cards still
        /// locked become one line each; headings whose whole content is a "not yet / none" note move into one short list at
        /// the end of their page; an empty trophy room is not drawn.
        /// </summary>
        private void TidyPages(ReportDocument doc)
        {
            string none = _s.Get("common.none");
            foreach (var page in doc.Pages)
            {
                if (page.Id == "summary") continue;
                var parts = doc.PageParts(page);
                var waiting = new List<string>();
                var locked = new List<string>();
                foreach (var section in parts)
                {
                    var keep = new List<List<Block>>();
                    bool changed = false;
                    foreach (var group in BlockGroups(section))
                    {
                        var heading = group[0] as Subheading;
                        var rest = heading == null ? group : group.Skip(1).ToList();
                        if (heading != null && rest.Count > 0 && rest.All(b => b is GradeCard { Locked: true }))
                        {
                            foreach (var card in rest.Cast<GradeCard>())
                                locked.Add(string.IsNullOrEmpty(card.NextText) ? card.Title : card.Title + " · " + card.NextText);
                            changed = true;
                            continue;
                        }
                        if (heading != null && rest.Count > 0 && rest.All(b => b is Note || b is Paragraph { Text: var t } && t == none))
                        {
                            var note = rest.OfType<Note>().FirstOrDefault()?.Text;
                            waiting.Add(heading.Text + " · " + (note ?? none));
                            changed = true;
                            continue;
                        }
                        keep.Add(group);
                    }
                    if (!changed) continue;
                    section.Blocks.Clear();
                    foreach (var group in keep) section.Blocks.AddRange(group);
                }
                var last = parts.LastOrDefault(p => p.Blocks.Count > 0) ?? page;
                void Add(string key, List<string> items)
                {
                    if (items.Count == 0) return;
                    last.Blocks.Add(new Subheading { Text = _s.Get(key), Key = key });
                    var list = new Bullets();
                    list.Items.AddRange(items);
                    last.Blocks.Add(list);
                }
                Add("recap.locked.title", locked);
                Add("recap.waiting.title", waiting);
            }
            foreach (var section in doc.Sections)
                section.Blocks.RemoveAll(b => b is TrophyRoom room && room.Rooms.All(r => r.Total == 0));
        }

        /// <summary>A section's blocks cut at each heading (the blocks before the first heading are one group).</summary>
        private static List<List<Block>> BlockGroups(ReportSection section)
        {
            var groups = new List<List<Block>>();
            foreach (var block in section.Blocks)
            {
                if (groups.Count == 0 || block is Subheading) groups.Add(new List<Block>());
                groups[^1].Add(block);
            }
            return groups;
        }

        private static void RemoveGroups(ReportSection section, Func<List<Block>, bool> drop) => TakeGroups(section, drop);

        /// <summary>Takes the heading groups that match out of a section and returns their blocks.</summary>
        private static List<Block> TakeGroups(ReportSection section, Func<List<Block>, bool> take)
        {
            var taken = new List<Block>();
            var kept = new List<Block>();
            foreach (var group in BlockGroups(section))
                (take(group) && group[0] is Subheading ? taken : kept).AddRange(group);
            section.Blocks.Clear();
            section.Blocks.AddRange(kept);
            return taken;
        }
    }
}
