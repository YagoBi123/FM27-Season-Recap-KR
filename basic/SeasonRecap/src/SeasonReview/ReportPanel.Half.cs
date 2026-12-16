using System;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // rcu-3. Built only on entry to the half-season page. Navigation stays inside our own panel.
        private void DrawHalfRecap(VisualElement host, SeasonData data, Strings s, Action showSeason)
        {
            var page = HalfRecap.Build(data, s, SeasonController.Money);
            host.Add(BriefLabel(page.Kicker, 12f, AccentColor, true));
            host.Add(BriefLabel(page.Headline, 23f, TextColor, true));
            if (page.Subline.Length != 0) host.Add(BriefLabel(page.Subline, 12f, DimColor));

            var columns = new VisualElement();
            if (_rows) columns.style.flexDirection = _rowDirection;
            columns.style.minWidth = new StyleLength(0f);
            columns.style.marginTop = new StyleLength(10f);
            int count = 0;
            VisualElement Column(bool sparse)
            {
                var card = BriefCard(1f, count++ == 0);
                // Let a single fact end at its own height when an adjacent column is full.
                if (_rows && sparse) card.style.alignSelf = new StyleEnum<Align>(Align.FlexStart);
                columns.Add(card);
                return card;
            }

            if (page.Tiles.Count > 0 || page.Mvp != null)
                HalfResults(Column(page.Tiles.Count <= 2 && page.Mvp == null), page, data, s);
            if (page.Arrivals.Count > 0 || page.Schedule.Count > 0)
                HalfWindow(Column(page.Arrivals.Count + page.Schedule.Count < 4), page, s);
            if (page.Checklist.Count > 0)
                HalfChecklist(Column(page.Checklist.Count < 3), page, s);
            if (count == 0) columns.Add(BriefLabel(s.Get("rcu.h.none"), 12f, DimColor));
            host.Add(columns);

            var footer = BriefRow(34f);
            footer.Add(BriefLabel(s.Get("rcu.h.note"), 12f, DimColor, grow: true));
            var all = MakeButton(s.Get("rcu.h.all"), PagingActionBg, showSeason);
            SmallButton(all);
            all.style.color = new StyleColor(OnAccent(PagingActionBg));
            footer.Add(all);
            host.Add(Spaced(footer, 8f, 0f));
        }

        private void HalfPair(VisualElement parent, string label, string value)
        {
            var row = BriefRow(26f, true);
            row.Add(BriefLabel(label, 12f, TextColor, grow: true));
            row.Add(BriefLabel(value, 12f, TextColor, true));
            parent.Add(row);
        }

        private void HalfResults(VisualElement card, HalfRecap page, SeasonData data, Strings s)
        {
            card.Add(BriefTitle(s.Get(page.Midpoint ? "rcu.h.card" : "rcu.h.card.now")));
            if (page.Grade != null)
            {
                var grade = BriefRow(46f);
                // rcu-r1d (PC 12-16): the letter kept its text width only and ran into the rate line.
                var letter = BriefLabel(page.Grade, 22f, AccentColor, true);
                letter.style.minWidth = new StyleLength(40f);
                letter.style.flexShrink = new StyleFloat(0f);
                letter.style.marginRight = new StyleLength(10f);
                grade.Add(letter);
                var explanation = new VisualElement();
                explanation.style.minWidth = new StyleLength(0f);
                explanation.Add(BriefLabel(page.Rate, 12f, TextColor, true));
                explanation.Add(BriefLabel(page.Note, 11f, DimColor));
                grade.Add(explanation);
                card.Add(grade);
            }
            for (int i = 0; i < page.Tiles.Count; i += 2)
            {
                var row = BriefRow(58f);
                for (int j = i; j < Math.Min(i + 2, page.Tiles.Count); j++)
                {
                    var (key, number) = page.Tiles[j];
                    var tile = BriefCard(1f, j == i);
                    tile.style.backgroundColor = new StyleColor(TileBg);
                    tile.style.height = new StyleLength(54f);
                    Pad(tile, 8f, 1f);
                    tile.Add(BriefLabel(key, 11f, DimColor));
                    tile.Add(BriefLabel(number, 20f, TextColor, true));
                    row.Add(tile);
                }
                card.Add(row);
            }

            if (page.Results.Count > 0)
            {
                card.Add(Spaced(BriefTitle(s.Get("rcu.h.homeaway")), 6f, 0f));
                foreach (var (label, value) in page.Results) HalfPair(card, label, value);
            }
            if (page.Mvp is not { } mvp) return;
            var star = BriefRow(70f);
            star.style.backgroundColor = new StyleColor(HighlightBg);
            Round(star, 6f);
            Pad(star, 8f, 4f);
            var portrait = PlayerPicture(data.Artwork?.Face(mvp.PersonId), 44f, 44f);
            portrait.style.marginRight = new StyleLength(8f);
            star.Add(portrait);
            var copy = new VisualElement();
            copy.style.minWidth = new StyleLength(0f);
            copy.style.flexGrow = new StyleFloat(1f);
            copy.style.flexBasis = new StyleLength(0f);
            copy.Add(BriefLabel(s.Get(page.Midpoint ? "rcu.h.mvp" : "rcu.h.mvp.now"), 12f, TextColor, true));
            copy.Add(BriefLabel(mvp.Name, 13f, TextColor, true));
            copy.Add(BriefLabel(s.Format("rcu.h.stats", ("games", mvp.Appearances), ("goals", mvp.Goals),
                ("assists", mvp.Assists)), 12f, DimColor));
            star.Add(copy);
            star.Add(BriefLabel(s.Decimal(mvp.AverageRating), 20f, TextColor, true));
            card.Add(Spaced(star, 10f, 0f));
        }

        private void HalfWindow(VisualElement card, HalfRecap page, Strings s)
        {
            if (page.Arrivals.Count > 0)
            {
                var title = BriefTitle(s.Get("rcu.h.arrivals"), s.Format("rcu.h.arrival.count", ("n", page.Arrivals.Count)));
                card.Add(title);
                var list = new VisualElement();
                MonthlyList(title, list, s, page.Arrivals.Count, 6, (first, end) =>
                {
                    for (int i = first; i < end; i++)
                    {
                        var p = page.Arrivals[i];
                        var row = BriefRow(27f, true);
                        row.Add(BriefLabel((p.Late ? "* " : "") + p.Name, 12f, TextColor, true, true));
                        if (!string.IsNullOrWhiteSpace(p.Position))
                        {
                            var position = BriefLabel(p.Position, 11f, DimColor);
                            position.style.maxWidth = new StyleLength(48f);
                            position.style.marginRight = new StyleLength(5f);
                            row.Add(position);
                        }
                        if (p.Apps is int apps)
                        {
                            string role = p.Starter == null ? "" : s.Get(p.Starter.Value ? "rcu.h.starter" : "rcu.h.rotation") + " ";
                            var tag = BriefLabel(role + s.Count(apps, "match"), 11f, p.Starter == true ? BriefGood : TextColor, true);
                            tag.style.backgroundColor = new StyleColor(TileBg);
                            Pad(tag, 5f, 1f);
                            Round(tag, 4f);
                            row.Add(tag);
                        }
                        var rating = BriefLabel(p.Rating is double score ? s.Decimal(score) : "", 12f, TextColor, true);
                        rating.style.width = new StyleLength(42f);
                        if (_right) rating.style.unityTextAlign = _alignRight;
                        row.Add(rating);
                        list.Add(row);
                    }
                });
                card.Add(list);
                card.Add(Spaced(BriefLabel(s.Get("rcu.h.order"), 11f, DimColor), 6f, 0f));
                if (page.Arrivals.Any(a => a.Late)) card.Add(BriefLabel(s.Get("rcu.h.late"), 11f, DimColor));
            }
            if (page.Schedule.Count == 0) return;
            card.Add(Spaced(BriefTitle(s.Get(page.Midpoint ? "rcu.h.run" : "rcu.h.run.now")), page.Arrivals.Count > 0 ? 12f : 0f, 0f));
            foreach (var (label, value) in page.Schedule) HalfPair(card, label, value);
        }

        private void HalfChecklist(VisualElement card, HalfRecap page, Strings s)
        {
            card.Add(BriefTitle(s.Get("rcu.h.market"), s.Get("rcu.h.readonly")));
            foreach (var item in page.Checklist)
            {
                var block = new VisualElement();
                block.style.backgroundColor = new StyleColor(TileBg);
                block.style.minWidth = new StyleLength(0f);
                Round(block, 6f);
                Pad(block, 9f, 4f);
                block.style.borderLeftWidth = new StyleFloat(3f);
                block.style.borderLeftColor = new StyleColor(item.Key switch
                {
                    "contracts" => BriefBad, "thin" => AccentColor, "budget" => BriefGood, _ => DimColor
                });
                var title = BriefTitle(item.Title);
                block.Add(title);
                var lines = new VisualElement();
                MonthlyList(title, lines, s, item.Lines.Length, item.Key == "thin" ? 4 : 2, (first, end) =>
                {
                    for (int i = first; i < end; i++)
                    {
                        var row = BriefRow(19f);
                        string text = item.Lines[i];
                        int split = text.LastIndexOf(" / ", StringComparison.Ordinal);
                        if (split > 0)
                        {
                            row.Add(BriefLabel(text.Substring(0, split), 12f, DimColor, grow: true));
                            row.Add(BriefLabel(text.Substring(split + 3), 12f, TextColor));
                        }
                        else row.Add(BriefLabel(text, 12f, DimColor, grow: true));
                        lines.Add(row);
                    }
                });
                block.Add(lines);
                card.Add(Spaced(block, 6f, 0f));
            }
        }
    }
}
