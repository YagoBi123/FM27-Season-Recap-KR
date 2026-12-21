using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private const int SeasonPreviewRows = 6;

        // Detail pages share this projection. Keep block offsets and the browser's model intact.
        private sealed class DenseGroup
        {
            internal PanelTab Part;
            internal readonly List<PanelBlock> Blocks = new();
            internal int Priority = 3;
            internal float Width = 304f;
        }

        private static bool DenseSpecial(Block source) => source is Leaderboard or TeamProfile or Headlines
            or AchievementShelf or WrappedDeck or FutSquad or FutBinder or FutMovers or ChallengeBoard
            or AchievementCodex or MonthlyHeatmap or PlayerHonours or Pitch;

        private static bool DenseAiStory(Block source) => source is AiCorner or RivalFanFeed or AiDocumentary;

        private void AddDensePage(VisualElement host, PanelTab tab)
        {
            var title = DenseLabel(tab.Title, 20f, TextColor, true);
            host.Add(PageBand(tab, title, _panelSize == PanelSize.Full) ?? Spaced(title, 2f, 8f));
            bool wideCareer = tab.Shows("career") && WidePage;
            bool cover = tab.Shows("summary");
            if (cover) DenseIdentity(host);

            float room = Math.Max(220f, SeasonPageWidth - 16f - PanelLayout.ScrollBarRoom);
            _denseTitled.Clear();
            var groups = new List<DenseGroup>();
            for (int p = 0; p < Math.Max(1, tab.Parts.Count); ++p)
            {
                var part = tab.Part(p);
                DenseGroup group = null;
                bool separate = false;
                foreach (var b in part.Blocks)
                {
                    bool atom = DenseSpecial(b.Source) || DenseAiStory(b.Source)
                        || b.Source is CompetitionCard or SeasonChart or SeasonMvp
                        or Newspaper or SeasonFlow or GradeCard or TrophyShelf or ManagerLevelCard;
                    // Attach a pending title to its following block. Stand-alone interactive grids
                    // retain their original behaviours, including the pitch and player card binder.
                    // A season in progress inserts a note between the badge title and its grid.
                    bool joinIntro = wideCareer && b.Source is AchievementShelf shelf && shelf.Badges.Count > 0
                        && group != null && group.Blocks[0].Source is Subheading { Key: "badge.title" }
                        && group.Blocks.Skip(1).All(x => x.Source is Note);
                    if (group == null || (!joinIntro && (separate || atom || b.Source is Subheading)
                        && group.Blocks.Any(x => x.Source is not Subheading)))
                    {
                        group = new DenseGroup { Part = part };
                        groups.Add(group);
                    }
                    separate = atom;
                    group.Blocks.Add(b);
                    // Lead with the timeline so it neither shares a tall row nor splits the other cards.
                    if (wideCareer && part.Id == "career" && b.Source is CareerTimeline)
                    {
                        group.Priority = 0;
                        group.Width = room;
                    }
                    else if (b.Source is Pitch) { group.Priority = 0; group.Width = WidePage ? Math.Max(460f, Math.Min(room * .55f, 900f)) : 460f; }   // m10-fix: names were cut on a 460 px board at 2560
                    else if (DenseSpecial(b.Source) || b.Source is SeasonFlow or SeasonMvp)
                    {
                        group.Priority = Math.Min(2, group.Priority);
                        group.Width = b.Source is TeamProfile ? 470f : room;
                    }
                    else if (b.Source is SeasonChart || DenseAiStory(b.Source)) group.Width = Math.Max(group.Width, 460f);
                    for (int r = b.Start; r < b.Start + b.Count; ++r)
                    {
                        var row = part.Rows[r];
                        if (row.Kind is PanelRowKind.KeyValue or PanelRowKind.TableHeader or PanelRowKind.TableRow)
                        {
                            group.Priority = Math.Min(1, group.Priority);
                            if (row.Kind == PanelRowKind.TableHeader)
                                group.Width = Math.Max(group.Width, row.PreferredWidth * .84f + 28f);
                        }
                        else if (row.Kind is PanelRowKind.Squares or PanelRowKind.Highlight or PanelRowKind.Trophy)
                            group.Priority = Math.Min(2, group.Priority);
                    }
                }
            }

            // Stable ordering keeps a team's tables and the corresponding headers together.
            groups = groups.OrderBy(g => g.Priority).ToList();
            for (int i = 0; i < groups.Count;)
            {
                int count = 1;
                float widest = groups[i].Width;
                while (_rows && count < 3 && i + count < groups.Count)
                {
                    float candidate = Math.Max(widest, groups[i + count].Width);
                    if (candidate * (count + 1) + count * 8f > room) break;
                    widest = candidate;
                    ++count;
                }
                var line = new VisualElement();
                line.style.flexShrink = new StyleFloat(0f);
                line.style.minWidth = new StyleLength(0f);
                if (_rows)
                {
                    line.style.flexDirection = _rowDirection;
                    line.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
                }
                for (int c = 0; c < count; ++c)
                {
                    var card = DenseCard(groups[i + c]);
                    card.style.marginBottom = new StyleLength(8f);
                    if (_rows)
                    {
                        card.style.flexGrow = new StyleFloat(1f);
                        card.style.flexShrink = new StyleFloat(1f);
                        card.style.flexBasis = new StyleLength(0f);
                        if (c > 0) card.style.marginLeft = new StyleLength(8f);
                        // rcx-kit9-v1 (2560: right third empty): two or three short cards share the line; only a
                        // lone short card keeps a cap, half the page, so its label and value stay close.
                        if (widest <= 360f && count == 1) card.style.maxWidth = new StyleLength(Math.Max(510f, room * .5f));
                    }
                    line.Add(card);
                }
                host.Add(line);
                i += count;
            }
            if (cover)
            {
                AddPotmLine(host);
                AddCapsuleLine(host);
                if (_model.Document is { } doc && doc.Spotlight.Count > 0)
                    Try(() => host.Add(SpotlightButtons(doc, compact: true)));
                AddInFmRecapSection(host);
            }
        }

        private void DenseIdentity(VisualElement host)
        {
            var card = Card();
            CoverArt(card);
            var row = new VisualElement();
            row.style.minWidth = new StyleLength(0f);
            if (_rows)
            {
                row.style.flexDirection = _rowDirection;
                row.style.flexShrink = row.style.flexGrow = new StyleFloat(1f);
                if (SeasonPageWidth > 850f)
                {
                    card.style.flexDirection = _rowDirection;
                    card.style.alignItems = new StyleEnum<Align>(Align.Center);
                }
            }
            if (Picture(_model.Artwork?.Crest, 40f, 40f) is { } crest) row.Add(crest);
            var copy = new VisualElement();
            copy.style.minWidth = new StyleLength(0f);
            copy.style.flexShrink = new StyleFloat(1f);
            Pad(copy, 8f, 1f);
            copy.Add(DenseLabel(_model.Club + "  ·  " + _model.CoverTitle, 12f, TextColor, true));
            copy.Add(DenseLabel(_model.Banner + "  ·  " + _model.Subtitle, 11f, DimColor));
            row.Add(copy);
            if (_model.Document?.Seal is { } key && Picture(ReportArtwork.Seal(key), 32f, 32f) is { } seal)
                row.Add(seal);
            card.Add(row);
            if (_model.Tiles.Count == 0) { host.Add(card); return; }
            var totals = new VisualElement();
            totals.style.minWidth = new StyleLength(0f);
            if (_rows && SeasonPageWidth > 850f) totals.style.width = new StyleLength(Length.Percent(49f));
            card.Add(totals);
            for (int i = 0; i < _model.Tiles.Count; ++i)
            {
                var item = _model.Tiles[i];
                string note = i < _model.TileNotes.Count ? _model.TileNotes[i] : null;
                totals.Add(DenseCells(new PanelRow { Kind = PanelRowKind.KeyValue, Alternate = i % 2 == 1,
                    Cells = new[] { item.Label, string.IsNullOrEmpty(note) ? item.Value : item.Value + "  ·  " + note } }));
            }
            host.Add(card);
        }

        private Label DenseLabel(string text, float size, Color ink, bool bold = false)
        {
            var label = Text(bold ? PanelText.Bold(text) : text, size, ink, rich: bold);
            label.style.fontSize = new StyleLength(Math.Max(11f, size * TextScale));
            label.style.minWidth = new StyleLength(0f);
            return label;
        }

        private readonly HashSet<string> _denseTitled = new();

        private VisualElement DenseCard(DenseGroup group)
        {
            var part = group.Part;
            var rows = part.Rows;
            var card = Card();
            Pad(card, 6f, 4f);
            var prose = new List<PanelRow>();
            bool titled = false;
            void Heading(string caption)
            {
                if (string.IsNullOrWhiteSpace(caption)) return;
                var heading = DenseLabel(caption, 12f, TextColor, true);
                Pad(heading, 4f, 4f);
                card.Add(heading);
                _headingSink?.Add((caption, heading));
                titled = true;
            }
            // rcx-kit9-v1 (PC kit9: '대회 성적' ×3, '주요 출전 명단' ×3): the section title heads only the first card
            // of its part that has no title of its own; a cup card is headed by the cup.
            bool loneFacts = group.Blocks.Count == 1 && group.Blocks[0].Source is Facts && group.Blocks[0].Count <= 2;
            if (!loneFacts && !group.Blocks.Any(b => b.Source is Subheading or CompetitionCard) && _denseTitled.Add(part.Id ?? "") &&
                _model.Document?.Sections.FirstOrDefault(s => s.Id == part.Id) is { } section)
                Heading(section.Title);
            foreach (var b in group.Blocks.OrderBy(b => b.Source is Subheading ? 0 :
                b.Source is Facts or Table ? 1 : 2))
            {
                if (b.Source is Subheading heading)
                {
                    Heading(rows[b.Start].Text);
                    if (!string.IsNullOrEmpty(heading.Conclusion))
                    {
                        var lead = DenseLabel(heading.Conclusion, 18f, TextColor, true);
                        Pad(lead, 4f, 4f);
                        card.Add(lead);
                    }
                    continue;
                }
                if (b.Source is Table t && AddLeagueOrExpiry(card, t, rows, b)) continue;
                // Keep questions and answers together, and episodes/posts in source order.
                // Only the title or documentary highlight is outside the fold.
                if (DenseAiStory(b.Source))
                {
                    var lead = rows[b.Start];
                    if (lead.Kind == PanelRowKind.Heading) Heading(lead.Text);
                    else card.Add(Row(lead));
                    if (b.Count > 1)
                        DenseFold(card, _recapStrings.Get("rcfm.detail.read"), _recapStrings.Get("rcfm.detail.close"),
                            body =>
                            {
                                for (int n = b.Start + 1; n < b.Start + b.Count; ++n)
                                    body.Add(Row(rows[n]));
                            });
                    continue;
                }
                if (_rows && DenseSpecial(b.Source))
                {
                    var special = RenderBlocks(part, new[] { b });
                    Pad(special, 0f, 0f);
                    special.style.marginBottom = new StyleLength(0f);
                    card.Add(special);
                    continue;
                }
                int end = b.Start + b.Count;
                int i = b.Start;
                if (b.Source is CompetitionCard)
                {
                    var competition = rows[i++];
                    if (TrophyDisplay(competition.Image, 30f, 34f) is { } cup) card.Add(cup);
                    Heading(competition.Cells[1]);
                    if (competition.Cells[2].Length > 0)
                        card.Add(DenseLabel(competition.Cells[2], 12f, NoticeColor));
                }
                if (b.Source is TrophyShelf)
                {
                    card.Add(CoverTrophies(rows.GetRange(i, b.Count), standalone: true));
                    continue;
                }
                while (i < end)
                {
                    var entry = rows[i];
                    if (entry.Kind == PanelRowKind.TableHeader)
                    {
                        card.Add(DenseCells(entry));
                        ++i;
                    }
                    else if (entry.Kind is PanelRowKind.TableRow or PanelRowKind.KeyValue)
                    {
                        int start = i;
                        while (i < end && rows[i].Kind == entry.Kind) ++i;
                        if (entry.Kind == PanelRowKind.KeyValue)
                            card.Add(DenseCells(new PanelRow { Kind = PanelRowKind.TableHeader,
                                Cells = new[] { _recapStrings.Get("rcfm.detail.key"), _recapStrings.Get("rcfm.detail.value") } }));
                        DenseRange(card, rows, start, i, b.Source as Table);
                    }
                    else
                    {
                        ++i;
                        if (entry.Kind == PanelRowKind.Heading) Heading(entry.Text);
                        // A fan's reply belongs directly under its post, and each TOTS list
                        // under its own season. Keep those relationships when moving copy down.
                        else if (b.Source is FanFeed && entry.Kind == PanelRowKind.Note ||
                                 b.Source is TotsHall && entry.Kind == PanelRowKind.Text)
                            card.Add(Spaced(DenseLabel(entry.Text, 12f, DimColor), 2f, 3f));
                        else if (entry.Kind is PanelRowKind.Text or PanelRowKind.Note ||
                                 entry.Kind == PanelRowKind.Bullet && (b.Source is Newspaper ||
                                 b.Source is not FanFeed && entry.Text.Length > 76)) prose.Add(entry);
                        else
                        {
                            var element = Row(entry);
                            if (entry.Kind == PanelRowKind.Keywords && _rows)
                                element.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
                            card.Add(element);
                        }
                    }
                }
                if (_rows && b.Source is SeasonChart chart && chart.Rounds.Count > 0)
                    card.Add(SeasonBars(chart));
                if (part.Id == "finances" && b.Source is Facts && b == part.Blocks.FirstOrDefault(x => x.Source is Facts) &&
                    Picture(_model.Artwork?.Kit, 58f, 64f) is { } shirt) card.Add(shirt);
            }

            void Write(VisualElement body)
            {
                foreach (var row in prose)
                    body.Add(Spaced(DenseLabel(row.Kind == PanelRowKind.Bullet ? "•  " + row.Text : row.Text,
                        12f, row.Kind == PanelRowKind.Note ? DimColor : TextColor), 2f, 3f));
            }
            if (prose.Count != 0)
            {
                if (!titled && group.Priority == 3 && _denseTitled.Add("p:" + part.Id)) Heading(part.Title);
                if (prose.Count > 2 || prose.Sum(r => r.Text.Length) > 76 ||
                    group.Blocks.Any(b => b.Source is Newspaper || part.Id == "story" && b.Source is Paragraph))
                    DenseFold(card, _recapStrings.Get("rcfm.detail.read"), _recapStrings.Get("rcfm.detail.close"), Write);
                else Write(card);
            }
            return card;
        }

        // Shared by the side-rail pages and the small/classic view. The panel projection never
        // deletes source rows. Only the compact preview builds gap labels instead of team rows.
        private bool AddLeagueOrExpiry(VisualElement card, Table table, List<PanelRow> rows, PanelBlock block)
        {
            if (table.PanelExpiryCounts is { Length: 3 } counts) AddExpiryStrip(card, counts);
            var league = table.PanelLeague;
            int n = block.Count - 1;
            if (league == null || league.Club < 0 || league.Club >= n || league.Gaps.Length != n) return false;
            bool ko = _recapStrings?.Code == "ko";
            card.Add(DenseCells(rows[block.Start]));
            var preview = new VisualElement();
            preview.style.flexShrink = new StyleFloat(0f);
            preview.style.minWidth = new StyleLength(0f);
            int left = Math.Max(0, league.Club - PanelStandings.Radius);
            int right = Math.Min(n - 1, league.Club + PanelStandings.Radius);
            void Team(VisualElement parent, int i) => parent.Add(DenseCells(rows[block.Start + 1 + i]));
            void Skip(int count)
            {
                if (count <= 0) return;
                var line = DenseLabel(ko ? $"중간 {count}팀 생략" :
                    count == 1 ? "1 team omitted" : $"{count} teams omitted", 11f, DimColor);
                Pad(line, 8f, 3f);
                line.style.borderTopColor = line.style.borderBottomColor = new StyleColor(CardBorder);
                line.style.borderTopWidth = line.style.borderBottomWidth = new StyleFloat(1f);
                if (_right) line.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                preview.Add(line);
            }
            if (left > 0) { Team(preview, 0); Skip(left - 1); }
            for (int i = left; i <= right; ++i) Team(preview, i);
            if (right < n - 1) { Skip(n - 2 - right); Team(preview, n - 1); }
            card.Add(preview);
            if (left > 1 || right < n - 2)
                DenseFold(card, ko ? "전체 순위표 보기" : "Full table", ko ? "우리 팀 주변만 보기" : "Around our club",
                    body => { for (int i = 0; i < n; ++i) Team(body, i); }, preview);
            return true;
        }

        private void AddExpiryStrip(VisualElement card, int[] counts)
        {
            bool ko = _recapStrings?.Code == "ko";
            var heading = DenseLabel(ko ? "계약 만료 · 3년 미만" : "Expiring within three years", 12f, AccentColor, true);
            heading.style.borderLeftColor = new StyleColor(AccentColor);
            heading.style.borderLeftWidth = new StyleFloat(3f);
            Pad(heading, 6f, 2f);
            card.Add(Spaced(heading, 2f, 4f));
            var strip = new VisualElement();
            strip.style.flexShrink = new StyleFloat(0f);
            strip.style.minWidth = new StyleLength(0f);
            strip.style.backgroundColor = new StyleColor(HeadRowBg);
            if (_rows) strip.style.flexDirection = _rowDirection;
            var bands = ko ? new[] { "1년 미만", "1년 이상 2년 미만", "2년 이상 3년 미만" } :
                new[] { "Under 1 year", "1 to <2 years", "2 to <3 years" };
            var legend = ko ? new[] { "긴급", "임박", "이후" } : new[] { "Urgent", "Soon", "Later" };
            for (int i = 0; i < counts.Length; ++i)
            {
                var cell = new VisualElement();
                if (_rows) SeasonShare(cell, 1f);
                if (i != 0 && _rows)
                {
                    cell.style.borderLeftColor = new StyleColor(CardBorder);
                    cell.style.borderLeftWidth = new StyleFloat(1f);
                }
                Pad(cell, 8f, 4f);
                cell.Add(DenseLabel(bands[i], 11f, DimColor));
                Color ink = i == 0 ? SeasonInk("bad") : i == 1 ? (_palette.Light ? SeasonGold : SoonColor) : TextColor;
                var value = DenseLabel(counts[i] + (ko ? "명" : ""), 16f, ink, true);
                if (_right) value.style.unityTextAlign = _alignRight;
                cell.Add(value);
                cell.Add(DenseLabel(legend[i], 11f, DimColor));
                strip.Add(cell);
            }
            card.Add(Spaced(strip, 0f, 8f));
        }

        // Keep the highlighted club visible, and avoid ending a squad preview with a lone group name.
        private void DenseRange(VisualElement card, List<PanelRow> rows, int from, int end, Table table)
        {
            int stop = Math.Min(end, from + SeasonPreviewRows);
            if (stop < end && table != null && table.GroupRows.Contains(stop - from - 1)) ++stop;
            for (int i = from; i < stop; ++i) card.Add(DenseCells(rows[i]));
            if (stop >= end) return;
            VisualElement pinned = null;
            if (table?.HighlightRow is int club && club >= stop - from && club < end - from)
            {
                pinned = DenseCells(rows[from + club]);
                card.Add(pinned);
                if (stop + 1 == end) return;
            }
            int remaining = end - stop - (pinned == null ? 0 : 1);
            DenseFold(card, _recapStrings.Format("rcfm.detail.more", ("count", remaining)), _recapStrings.Get("rcfm.detail.less"),
                body => { for (int i = stop; i < end; ++i) body.Add(DenseCells(rows[i])); }, pinned);
        }

        private void DenseFold(VisualElement card, string more, string less, Action<VisualElement> write,
            VisualElement pinned = null)
        {
            var body = new VisualElement();
            body.style.flexShrink = new StyleFloat(0f);
            body.style.minWidth = new StyleLength(0f);
            body.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            bool open = false, built = false;
            Button toggle = null;
            toggle = MakeButton(more, TabBg, () =>
            {
                if (!built) { write(body); built = true; }
                open = !open;
                body.style.display = new StyleEnum<DisplayStyle>(open ? DisplayStyle.Flex : DisplayStyle.None);
                if (pinned != null) pinned.style.display = new StyleEnum<DisplayStyle>(open ? DisplayStyle.None : DisplayStyle.Flex);
                toggle.text = NoEmoji(open ? less : more);
            });
            toggle.style.fontSize = new StyleLength(12f);
            toggle.style.alignSelf = new StyleEnum<Align>(Align.FlexStart);
            Pad(toggle, 8f, 3f);
            card.Add(Spaced(toggle, 3f, 2f));
            card.Add(body);
        }

        // The header and every data row share column bases. 22 px is a minimum so long names,
        // localized currency and wrapped comparisons remain readable without losing a digit.
        private VisualElement DenseCells(PanelRow row)
        {
            bool head = row.Kind == PanelRowKind.TableHeader;
            bool pair = row.ColumnPixels == null;
            var line = new VisualElement();
            line.style.flexShrink = new StyleFloat(0f);
            line.style.minHeight = new StyleLength(22f);
            line.style.minWidth = new StyleLength(0f);
            if (pair) line.style.maxWidth = new StyleLength(Math.Max(520f, (SeasonPageWidth - 16f - PanelLayout.ScrollBarRoom) * .5f));   // rcx-kit9-v1: follows the wider short cards
            if (head || row.Alternate || row.Highlight)
                line.style.backgroundColor = new StyleColor(head ? HeadRowBg : row.Highlight ? HighlightBg : AltRowBg);
            if (!_rows)
            {
                line.Add(DenseLabel(string.Join("  ·  ", row.Cells), head ? 11f : 12f, head ? DimColor : TextColor));
                return line;
            }
            line.style.flexDirection = _rowDirection;
            line.style.alignItems = new StyleEnum<Align>(Align.Center);
            if (!pair)
            {
                line.style.borderLeftWidth = new StyleFloat(3f);
                line.style.borderLeftColor = new StyleColor(row.Highlight ? MarkGold :
                    row.Zone != null ? ZoneColor(row.Zone) : Color.clear);
            }
            for (int c = 0; c < row.Cells.Length; ++c)
            {
                bool number = pair ? c == 1 : row.Numeric != null && c < row.Numeric.Length && row.Numeric[c];
                string tone = row.CellTones != null && c < row.CellTones.Length ? row.CellTones[c] : null;
                var ink = head || pair && c == 0 ? DimColor : tone switch
                {
                    "urgent" or "bad" => LossBar,
                    "good" => WinBar,
                    "soon" => SoonColor,
                    _ => TextColor
                };
                if (c == row.Cells.Length - 1 && row.ValueSign != AmountSign.None)
                    ink = row.ValueSign == AmountSign.Positive ? WinBar : LossBar;
                var label = DenseLabel(row.Cells[c], head ? 11f : 12f, ink);
                if (number && _right) label.style.unityTextAlign = _alignRight;
                VisualElement cell = label;
                if (!head && row.PicturedColumns != null && c < row.PicturedColumns.Length && row.PicturedColumns[c])
                {
                    cell = new VisualElement();
                    cell.style.flexDirection = _rowDirection;
                    cell.style.alignItems = new StyleEnum<Align>(Align.Center);
                    var image = row.CellArtwork != null && c < row.CellArtwork.Length ? Picture(row.CellArtwork[c], 16f, 18f) : null;
                    VisualElement slot = image ?? new VisualElement();
                    slot.style.width = new StyleLength(16f);
                    slot.style.marginRight = new StyleLength(4f);
                    slot.style.flexShrink = new StyleFloat(0f);
                    label.style.flexShrink = label.style.flexGrow = new StyleFloat(1f);
                    cell.Add(slot);
                    cell.Add(label);
                }
                Pad(cell, 4f, 1f);
                cell.style.minWidth = new StyleLength(0f);
                if (pair)
                {
                    cell.style.width = new StyleLength(Length.Percent(c == 0 ? 42f : 58f));
                    cell.style.flexShrink = new StyleFloat(1f);
                }
                else if (row.ColumnPixels != null && c < row.ColumnPixels.Length)
                {
                    cell.style.width = new StyleLength(row.ColumnPixels[c] * .84f);
                    cell.style.flexGrow = new StyleFloat(row.GrowColumn >= 0 ? (row.GrowColumn == c ? 1f : 0f) : number ? .35f : 1f);
                    cell.style.flexShrink = new StyleFloat(number ? .3f : 1f);
                }
                line.Add(cell);
            }
            return line;
        }
    }
}
