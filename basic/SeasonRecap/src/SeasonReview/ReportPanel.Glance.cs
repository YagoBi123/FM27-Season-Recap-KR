using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // rcu-4. This is a projection of the existing tab, built only on first visit.
        // Keep the row model intact for the browser, shared tabs, and the milestones lookup.
        private VisualElement SeasonLead(PanelTab tab, out Facts promoted)
        {
            var lead = new VisualElement();
            lead.style.flexShrink = new StyleFloat(0f);
            lead.style.minWidth = new StyleLength(0f);
            var tiles = new List<(string Label, string Value)>();
            var sources = tab.Blocks.Select(b => b.Source).ToList();
            T First<T>() where T : Block => sources.OfType<T>().FirstOrDefault();
            var strings = _recapStrings;
            string detail = null;
            promoted = null;
            SeasonMvp winner = null;
            switch (tab.Id)
            {
                case "league":
                    detail = First<TeamProfile>()?.Summary ?? First<SeasonWeather>()?.Headline;
                    tiles.AddRange(_model.Tiles);
                    // Cup-only seasons may not have league figures.
                    if (tiles.Count == 0)
                        tiles.AddRange(sources.OfType<CompetitionCard>().Where(c => !string.IsNullOrWhiteSpace(c.Outcome))
                            .Select(c => (c.Name, c.Outcome)));
                    break;
                case "players":
                    if (First<Leaderboard>() is { } leaders)
                        foreach (var list in leaders.Lists.Where(l => l.Entries.Count > 0))
                        {
                            var first = list.Entries[0];
                            tiles.Add((list.Title + " / " + first.Name, first.Value));
                        }
                    if (First<MvpVote>() is { } vote && vote.Candidates.FirstOrDefault(c => c.Winner) is { } pick)
                        detail = vote.WinnerLabel + " " + pick.Name;
                    break;
                case "awards":
                    winner = First<SeasonMvp>();
                    if (winner == null && First<PlayerHonours>() is { } honours)
                        tiles.AddRange(honours.Titles.Select(h => (h.Kicker, h.Title)));
                    break;
                case "story":
                    if (First<Newspaper>() is { } paper)
                    {
                        detail = paper.Headline;
                        tiles.AddRange(paper.Stats);
                    }
                    else if (First<WrappedDeck>() is { } deck) tiles.AddRange(deck.Summary);
                    break;
                case "fans":
                    if (First<FanFeed>() is { } fans)
                    {
                        detail = fans.MoodLabel;
                        tiles.Add((fans.MoodTitle, fans.Mood.ToString(CultureInfo.InvariantCulture) + " / 100"));
                    }
                    foreach (string key in new[] { "board.board", "board.supporters" })
                    {
                        int at = sources.FindIndex(b => b is Subheading h && h.Key == key);
                        if (at >= 0 && at + 1 < sources.Count && sources[at + 1] is Bullets lines &&
                            lines.Items.FirstOrDefault() is { } value && PanelModelBuilder.DisplayWidth(value) <= 230f)
                            tiles.Add((strings.Get(key), value));
                    }
                    break;
                case "fut":
                    if (First<FutSquad>() is { } squad)
                    {
                        if (squad.Mvp != null)
                        {
                            detail = squad.MvpTitle + " " + squad.Mvp.Name;
                            tiles.Add((squad.Mvp.Name, squad.Mvp.Overall.ToString(CultureInfo.InvariantCulture)));
                        }
                        if (!string.IsNullOrWhiteSpace(squad.Formation))
                            tiles.Add((squad.TotsTitle, squad.Formation));
                    }
                    break;
                case "achievements":
                    if (First<AchievementShelf>() is { } badges)
                    {
                        detail = badges.Rank;
                        foreach (var tier in new[] { BadgeTier.Legend, BadgeTier.Gold, BadgeTier.Silver, BadgeTier.Bronze })
                            tiles.Add((badges.TierLabel(tier), badges.Count(tier).ToString(CultureInfo.InvariantCulture)));
                    }
                    break;
                case "lab":
                    detail = First<Bullets>()?.Items.FirstOrDefault();
                    var opponents = sources.OfType<Table>().FirstOrDefault(t => t.Headers.Length == 5 &&
                        t.Headers[4] == strings.Get("lab.h.ppg") && t.Headers[0] == strings.Get("lab.opp.band"));
                    if (opponents != null)
                        foreach (var r in opponents.Rows.Where(r => r.Length >= 5 && r[4] != "-"))
                            tiles.Add((r[0] + " / " + opponents.Headers[4], r[4]));
                    else if (First<Facts>() is { } lab) tiles.AddRange(lab.Items.Take(3));
                    break;
                case "outlook":
                    var needs = sources.OfType<Table>().FirstOrDefault(t => t.Headers.Length == 3 &&
                        t.Headers[1] == strings.Get("outlook.need.verdict"));
                    if (needs != null)
                    {
                        tiles.AddRange(needs.Rows.Where(r => r.Length >= 2).Select(r => (r[0], r[1])));
                        var priority = needs.Rows.Where(r => r.Length >= 2 && r[1] == strings.Get("outlook.need.red"))
                            .Select(r => r[0]).ToList();
                        if (priority.Count > 0) detail = strings.Get("outlook.need.red") + "  " + string.Join(", ", priority);
                    }
                    break;
                case "career":
                case "now":
                case "transfers":
                case "youth":
                    // Only promote a known set of totals. Records about transfers can still
                    // be present when the totals aren't available, and belong in the body.
                    if (First<ManagerLevelCard>() is { } level) detail = level.LevelText + " " + level.Title;
                    string primary = tab.Id switch
                    {
                        "career" => "career.seasons", "transfers" => "transfers.deals",
                        "youth" => "youth.fact.players", _ => null,
                    };
                    if (primary != null)
                        promoted = sources.OfType<Facts>().FirstOrDefault(f => f.Items.Count > 0 && f.Items[0].Label == strings.Get(primary));
                    else
                    {
                        int at = sources.FindIndex(b => b is Subheading h && h.Key == "now.where");
                        if (at >= 0 && at + 1 < sources.Count) promoted = sources[at + 1] as Facts;
                    }
                    if (promoted != null)
                    {
                        tiles.AddRange(promoted.Items.Take(4));
                        string focus = tab.Id switch
                        {
                            "now" => "now.left", "youth" => "youth.fact.intake", "transfers" => "transfers.loans", _ => null,
                        };
                        if (focus != null)
                        {
                            string label = strings.Get(focus);
                            var extra = promoted.Items.Skip(4).FirstOrDefault(t => t.Label == label);
                            if (extra.Value != null) detail = label + "  " + extra.Value;
                        }
                    }
                    break;
            }

            // A long qualifier belongs in its original row. Never abbreviate the underlying
            // value or trim the title. The short headline is allowed to wrap in a small panel.
            string headline = tab.Title;
            if (!string.IsNullOrWhiteSpace(detail) && detail != headline &&
                !detail.Contains('\n') && PanelModelBuilder.DisplayWidth(headline + detail) < (WidePage ? 570f : 400f))
                headline += "  /  " + detail;
            var title = Spaced(Text(PanelText.Bold(headline), 23f, TextColor, rich: true), 2f, 4f);
            lead.Add(PageBand(tab, title, _panelSize == PanelSize.Full) ?? title);
            if (winner != null) lead.Add(MvpCard(winner));
            else if (tiles.Count > 0)
                lead.Add(Spaced(Tiles(tiles.Take(4), compact: !WidePage, signs: promoted), 2f, 8f));
            return lead;
        }

        // Table runs also occur in the middle of a block (growth, jinx, grades, stocks).
        // Each gets its own button. Keep an off-screen highlighted club in view, once.
        private const int SeasonPreviewRows = 6;
        private void SeasonRows(VisualElement card, PanelTab tab, int from, int end, Table table = null, Action<bool> foldChanged = null)
        {
            var rows = tab.Rows;
            for (int i = from; i < end;)
            {
                var kind = rows[i].Kind;
                if (kind != PanelRowKind.TableRow && kind != PanelRowKind.KeyValue)
                {
                    card.Add(Row(rows[i++]));
                    continue;
                }
                int first = i;
                while (i < end && rows[i].Kind == kind) i++;
                int cutoff = Math.Min(i, first + SeasonPreviewRows);
                // A line naming a position group belongs with its first player.
                if (cutoff < i && table != null && table.GroupRows.Contains(cutoff - first - 1)) cutoff++;
                for (int at = first; at < cutoff; at++) card.Add(Row(rows[at]));
                if (i == cutoff) continue;
                int club = kind == PanelRowKind.TableRow && table?.HighlightRow is int current &&
                    current >= cutoff - first && current < i - first ? first + current : -1;
                FoldSeasonRows(card, rows, cutoff, i, club, foldChanged);
            }
        }

        private void FoldSeasonRows(VisualElement card, List<PanelRow> rows, int from, int end, int club, Action<bool> foldChanged)
        {
            // The pinned row is a preview only. Group dividers in the squad report are
            // highlighted too, so pin only a row explicitly identified as current by Table.HighlightRow.
            VisualElement pin = club >= 0 ? Row(rows[club]) : null;
            if (pin != null)
            {
                card.Add(pin);
                if (end - from == 1) return;
            }

            var details = new VisualElement();
            details.style.minWidth = new StyleLength(0f);
            details.style.flexShrink = new StyleFloat(0f);
            details.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            var more = _recapStrings.Format("rcu.more", ("count", end - from - (pin == null ? 0 : 1)));
            var less = _recapStrings.Get("rcu.less");
            bool open = false, built = false;
            Button toggle = null;
            toggle = MakeButton(more, TabBg, () =>
            {
                if (!built)
                {
                    for (int i = from; i < end; i++) details.Add(Row(rows[i]));
                    built = true;
                }
                open = !open;
                if (pin != null) pin.style.display = new StyleEnum<DisplayStyle>(open ? DisplayStyle.None : DisplayStyle.Flex);
                details.style.display = new StyleEnum<DisplayStyle>(open ? DisplayStyle.Flex : DisplayStyle.None);
                toggle.text = NoEmoji(open ? less : more);
                foldChanged?.Invoke(open);
            });
            toggle.style.fontSize = new StyleLength(12f);
            toggle.style.alignSelf = new StyleEnum<Align>(Align.FlexStart);
            Pad(toggle, 10f, 3f);
            card.Add(Spaced(toggle, 4f, 2f));
            card.Add(details);
        }
    }
}
