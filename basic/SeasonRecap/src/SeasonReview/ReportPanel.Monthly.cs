using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // Shared by the two compact briefings. Flexible cells give way to numeric labels;
        // long names keep their complete text on hover.
        private static Color BriefGood => _palette.Light ? new Color(.02f, .36f, .23f, 1f) : new Color(.37f, .87f, .63f, 1f);
        private static Color BriefBad => _palette.Light ? new Color(.64f, .08f, .12f, 1f) : new Color(1f, .57f, .55f, 1f);

        private Label BriefLabel(string value, float size, Color ink, bool bold = false, bool grow = false)
        {
            string plain = (value ?? "").Replace('\n', ' ').Replace('\r', ' ');
            var item = Text(bold ? PanelText.Bold(plain) : plain, size, ink, rich: bold, wrap: false);
            item.style.minWidth = new StyleLength(0f);
            item.style.marginLeft = item.style.marginRight = item.style.marginTop = item.style.marginBottom = new StyleLength(0f);
            Pad(item, 0f, 0f);
            if (grow)
            {
                item.style.flexBasis = new StyleLength(0f);
                item.style.flexGrow = new StyleFloat(1f);
            }
            if (_wrap) item.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            if (_clip) item.style.overflow = _hidden;
            Try(() => item.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));
            if (grow || plain.Length > 4) item.tooltip = NoEmoji(plain);
            return item;
        }

        private VisualElement BriefRow(float height, bool rule = false)
        {
            var row = new VisualElement();
            if (_rows) row.style.flexDirection = _rowDirection;
            row.style.alignItems = new StyleEnum<Align>(Align.Center);
            row.style.height = new StyleLength(height);
            row.style.minWidth = new StyleLength(0f);
            row.style.flexShrink = new StyleFloat(0f);
            if (rule)
            {
                row.style.borderBottomWidth = new StyleFloat(1f);
                row.style.borderBottomColor = new StyleColor(CardBorder);
            }
            return row;
        }

        private VisualElement BriefCard(float weight, bool first = false)
        {
            var card = Card();
            Pad(card, 10f, 8f);
            card.style.marginLeft = new StyleLength(first ? 0f : 8f);
            card.style.marginBottom = new StyleLength(0f);
            card.style.flexBasis = new StyleLength(0f);
            card.style.flexGrow = new StyleFloat(weight);
            card.style.flexShrink = new StyleFloat(1f);
            return card;
        }

        private VisualElement BriefTitle(string title, string hint = null)
        {
            var row = BriefRow(25f);
            row.Add(BriefLabel(title, 12f, TextColor, true, true));
            if (!string.IsNullOrEmpty(hint)) row.Add(BriefLabel(hint, 11f, DimColor));
            return row;
        }

        private void DrawMonthly(VisualElement parent, SeasonData d, Strings s, DateTime month,
            IReadOnlyList<MonthBook.Month> months, Action<DateTime> select)
        {
            var available = MonthlyRecap.Available(d, months);
            if (month == default) month = available.LastOrDefault();
            if (month == default)
            {
                parent.Add(BriefLabel(s.Get("rcu.m.no.date"), 22f, TextColor, true));
                return;
            }
            var view = MonthlyRecap.Build(d, s, month, months);
            string name = s.Month(view.Month.Month);
            string kicker = s.Format("rcu.m.kicker", ("month", name));
            parent.Add(BriefLabel(string.Join(" · ", new[] { kicker, d.Season, d.Division }
                .Where(t => !string.IsNullOrWhiteSpace(t))), 12f, AccentColor, true));
            parent.Add(BriefLabel(view.Title, 23f, TextColor, true));
            var sub = BriefRow(28f);
            sub.Add(BriefLabel(view.Summary, 12f, DimColor, grow: true));
            void Nav(string key, DateTime target)
            {
                var button = MakeButton(s.Get(key), CloseBg, () => { if (target != default) select(target); });
                SmallButton(button);
                if (target == default) { button.style.color = new StyleColor(DimColor); Try(() => button.SetEnabled(false)); }
                sub.Add(button);
            }
            Nav("rcu.m.previous", available.LastOrDefault(m => m < view.Month));
            Nav("rcu.m.next", available.FirstOrDefault(m => m > view.Month));
            parent.Add(sub);
            if (view.This.Games.Count > 0) MonthlyResults(parent, view, s);

            // Compact the page to two columns instead of reserving a blank player card
            // during the first month. No player milestones or names before a baseline.
            bool players = view.Star != null;
            var near = players ? MonthlyRecap.Near(_model?.Document).Take(3).ToList() : new List<string[]>();
            var cols = new VisualElement();
            if (_rows) cols.style.flexDirection = _rowDirection;
            cols.style.marginTop = new StyleLength(7f);
            cols.style.minWidth = new StyleLength(0f);
            var left = BriefCard(players ? 27f : 49f, first: true);
            cols.Add(left);
            MonthlyTeam(left, s, view);
            if (_rows && view.Scorers.Count == 0 && view.Previous.Games.Count == 0)
                left.style.alignSelf = new StyleEnum<Align>(Align.FlexStart);
            if (players)
            {
                var middle = BriefCard(44f);
                if (_rows && view.Ratings.Count < 2) middle.style.alignSelf = new StyleEnum<Align>(Align.FlexStart);
                cols.Add(middle);
                MonthlyPlayer(middle, d, s, view);
                MonthlyConcerns(middle, view, s);
            }
            var right = BriefCard(players ? 29f : 51f);
            if (_rows && view.Fixtures.Count + near.Count < (players ? 5 : 3))
                right.style.alignSelf = new StyleEnum<Align>(Align.FlexStart);
            cols.Add(right);
            MonthlyFixtures(right, view, s, near);
            if (!players)
            {
                MonthlyConcerns(right, view, s);
                right.Add(Spaced(BriefLabel(s.Get("rcu.month.wait"), 12f, DimColor), 10f, 0f));
            }
            parent.Add(cols);
        }

        // Repaint only an unusually long list, keeping one button and one handler.
        private void MonthlyList(VisualElement heading, VisualElement body, Strings s,
            int count, int limit, Action<int, int> draw)
        {
            int page = 0, pages = (count + limit - 1) / limit;
            draw(0, Math.Min(count, limit));
            if (pages <= 1) return;
            Button more = null;
            string Caption() => s.Format("rcu.m.more", ("page", page + 1), ("pages", pages));
            more = MakeButton(Caption(), CloseBg, () =>
            {
                page = (page + 1) % pages;
                body.Clear();
                draw(page * limit, Math.Min(count, (page + 1) * limit));
                more.text = NoEmoji(Caption());
            });
            SmallButton(more);
            Pad(more, 5f, 1f);
            heading.Add(more);
        }

        private void MonthlyResults(VisualElement parent, MonthlyRecap view, Strings s)
        {
            var games = view.This.Games;
            var strip = new VisualElement();
            if (_rows) strip.style.flexDirection = _rowDirection;
            var stack = new VisualElement();
            stack.style.flexGrow = new StyleFloat(1f);
            stack.style.flexBasis = new StyleLength(0f);
            stack.style.minWidth = new StyleLength(0f);
            strip.Add(stack);
            MonthlyList(strip, stack, s, games.Count, 12, (first, end) =>
            {
                // Balance two rows of 7-12 games instead of stranding one wide chip.
                int per = end - first > 6 ? (end - first + 1) / 2 : end - first;
                for (int offset = first; offset < end; offset += per)
                {
                    var line = BriefRow(34f);
                    for (int i = offset; i < Math.Min(offset + per, end); i++)
                    {
                        var game = games[i];
                        bool best = game == view.This.Best && game.Outcome == 'W';
                        var chip = BriefCard(1f, i == offset);
                        chip.style.height = new StyleLength(30f);
                        if (_rows) chip.style.flexDirection = _rowDirection;
                        chip.style.alignItems = new StyleEnum<Align>(Align.Center);
                        Pad(chip, 4f, 1f);
                        if (best)
                        {
                            chip.style.backgroundColor = new StyleColor(HighlightBg);
                            chip.style.borderTopColor = chip.style.borderBottomColor =
                                chip.style.borderLeftColor = chip.style.borderRightColor = new StyleColor(AccentColor);
                        }
                        Color tone = game.Outcome == 'W' ? BriefGood : game.Outcome == 'L' ? BriefBad : DimColor;
                        var mark = BriefLabel(s.Get("rcu.m." + game.Outcome), 11f, BoxBg, true);
                        mark.style.backgroundColor = new StyleColor(tone);
                        Pad(mark, 4f, 1f);
                        Round(mark, 4f);
                        mark.style.marginRight = new StyleLength(5f);
                        chip.Add(mark);
                        chip.Add(BriefLabel(game.Opponent ?? "-", 12f, TextColor, grow: true));
                        var where = BriefLabel(s.Get(game.Home ? "now.home" : "now.away"), 11f, DimColor); where.style.marginRight = new StyleLength(5f); chip.Add(where);
                        chip.Add(BriefLabel(game.GoalsFor + "-" + game.GoalsAgainst, 12f, TextColor, true));
                        line.Add(chip);
                    }
                    stack.Add(line);
                }
            });
            parent.Add(strip);
        }

        private void MonthlyTeam(VisualElement card, Strings s, MonthlyRecap view)
        {
            var f = view.This;
            card.Add(BriefTitle(s.Format("rcu.m.team", ("month", s.Month(view.Month.Month)))));
            void Tile(VisualElement line, bool first, string key, string number, string note = null, Color? color = null)
            {
                var tile = BriefCard(1f, first);
                tile.style.backgroundColor = new StyleColor(TileBg);
                tile.style.height = new StyleLength(54f);
                Pad(tile, 7f, 1f);
                tile.Add(BriefLabel(s.Get(key), 11f, DimColor));
                var value = BriefRow(32f);
                value.Add(BriefLabel(number, 19f, TextColor, true));
                if (note != null) value.Add(BriefLabel("  " + note, 12f, color ?? DimColor, true));
                tile.Add(value);
                line.Add(tile);
            }
            int? delta = view.RankFrom - view.RankTo;
            var top = BriefRow(56f);
            Tile(top, true, "rcu.m.league", f.LeagueGames > 0 ? f.Points.ToString() : "-",
                f.LeagueGames > 0 ? "/ " + f.LeagueGames * 3 : null, BriefGood);
            Tile(top, false, "rcu.m.place", view.RankTo is int at ? s.Ordinal(at) : "-",
                delta > 0 ? "+" + delta : delta < 0 ? delta.ToString() : null, delta > 0 ? BriefGood : BriefBad);
            card.Add(top);
            var bottom = BriefRow(56f);
            Tile(bottom, true, "rcu.m.goals", f.Games.Count > 0 ? f.Goals + " / " + f.Against : "-");
            Tile(bottom, false, "rcu.m.clean", f.Games.Count > 0 ? f.Clean.ToString() : "-");
            card.Add(bottom);

            if (f.Games.Count == 0) return;
            var prior = view.Previous;
            card.Add(Spaced(BriefTitle(s.Format("rcu.m.compare", ("month", s.Month(view.Month.AddMonths(-1).Month))),
                s.Get("rcu.m.per")), 6f, 0f));
            void Rate(string key, double? old, double? now, bool less = false)
            {
                if (old == null || now == null) return;
                string Decimal1(double x) => s.LocalizeDecimal(x.ToString("0.0", CultureInfo.InvariantCulture));
                var row = BriefRow(23f, true);
                row.Add(BriefLabel(s.Get(key), 12f, TextColor, grow: true));
                row.Add(BriefLabel(Decimal1(old.Value) + "  →  ", 12f, DimColor));
                row.Add(BriefLabel(Decimal1(now.Value), 12f,
                    old == now ? TextColor : (now > old) != less ? BriefGood : BriefBad, true));
                card.Add(row);
            }
            if (prior.Games.Count == 0) card.Add(BriefLabel(s.Get("rcu.m.no.compare"), 12f, DimColor));
            Rate("rcu.m.league", prior.Ppg, f.Ppg);
            Rate("rcu.m.for", prior.Gpg, f.Gpg);
            Rate("rcu.m.against", prior.GaPg, f.GaPg, true);

            if (view.Scorers.Count > 0)
            {
                var title = BriefTitle(s.Get("rcu.m.scorers"), s.Count(f.Goals, "goal"));
                card.Add(Spaced(title, 6f, 0f));
                var body = new VisualElement();
                MonthlyList(title, body, s, view.Scorers.Count, 3, (first, end) =>
                {
                    foreach (var p in view.Scorers.Skip(first).Take(end - first))
                    {
                        var row = BriefRow(22f, true);
                        row.Add(BriefLabel(p.name, 12f, TextColor, grow: true));
                        row.Add(BriefLabel(p.goals.ToString(), 12f, TextColor, true));
                        body.Add(row);
                    }
                });
                card.Add(body);
            }
            if (f.Best != null)
            {
                card.Add(Spaced(BriefTitle(s.Get("rcu.m.game")), 6f, 0f));
                card.Add(BriefLabel(MonthlyRecap.Result(f.Best, s), 12f, AccentColor, true));
            }
        }

        private void MonthlyPlayer(VisualElement card, SeasonData d, Strings s, MonthlyRecap view)
        {
            var star = view.Star;
            PlayerSeason Find(MonthBook.Line p) => d.Squad.FirstOrDefault(player => p.id.HasValue
                ? player.PersonId == p.id : player.Name == p.name);
            card.Add(BriefTitle(s.Get("rcu.m.star"), s.Get(view.ByRating ? "rcu.m.by.rating" : "rcu.m.by.ga")));
            var hero = BriefRow(80f);
            hero.style.backgroundColor = new StyleColor(HighlightBg);
            Pad(hero, 10f, 6f);
            Round(hero, 7f);
            var player = Find(star);
            uint? id = star.id is >= 0 and <= uint.MaxValue ? (uint)star.id.Value : player?.PersonId;
            var face = PlayerPicture(_model?.Artwork?.Face(id), 60f, 60f);
            face.style.marginRight = new StyleLength(10f);
            hero.Add(face);
            var info = new VisualElement();
            info.style.minWidth = new StyleLength(0f);
            info.style.flexBasis = new StyleLength(0f);
            info.style.flexGrow = new StyleFloat(1f);
            info.Add(BriefLabel(star.name, 19f, TextColor, true));
            var line = s.Format("rcu.m.line", ("apps", star.apps), ("goals", star.goals), ("assists", star.assists));
            info.Add(BriefLabel(string.IsNullOrWhiteSpace(player?.Position) ? line : player.Position + " · " + line, 12f, DimColor));
            hero.Add(info);
            if (star.rating is > 0 and <= 10) hero.Add(BriefLabel(s.Decimal(star.rating.Value), 22f, AccentColor, true));
            card.Add(hero);

            if (view.Ratings.Count == 0) return;
            card.Add(Spaced(BriefTitle(s.Get("rcu.m.top")), 8f, 0f));
            int rank = 0;
            foreach (var p in view.Ratings)
            {
                var row = BriefRow(28f, true);
                var no = BriefLabel((++rank).ToString(CultureInfo.InvariantCulture), 12f, DimColor, true); no.style.minWidth = new StyleLength(18f); no.style.marginRight = new StyleLength(6f); row.Add(no);
                var position = BriefLabel(Find(p)?.Position ?? "", 11f, DimColor);
                position.style.width = new StyleLength(39f);
                row.Add(position);
                row.Add(BriefLabel(p.name, 12f, TextColor, grow: true));
                var track = new VisualElement();
                track.style.width = new StyleLength(Length.Percent(30f));
                track.style.height = new StyleLength(6f);
                track.style.backgroundColor = new StyleColor(CardBorder);
                var bar = new VisualElement();
                bar.style.width = new StyleLength(Length.Percent((float)(10 * p.rating.Value)));
                bar.style.height = new StyleLength(6f);
                bar.style.backgroundColor = new StyleColor(AccentColor);
                Round(track, 3f);
                Round(bar, 3f);
                track.Add(bar);
                row.Add(track);
                row.Add(BriefLabel("   " + s.Decimal(p.rating.Value), 12f, TextColor, true));
                card.Add(row);
            }
        }

        private void MonthlyConcerns(VisualElement card, MonthlyRecap view, Strings s)
        {
            if (view.This.Games.Count == 0) return;
            bool perfect = view.Concerns.Count == 0;
            card.Add(Spaced(BriefTitle(s.Get(perfect ? "rcu.m.strength" : "rcu.m.concerns")), 8f, 0f));
            if (perfect)
            {
                card.Add(BriefLabel(s.Get("rcu.m.perfect"), 12f, BriefGood, true));
                return;
            }
            foreach (string line in view.Concerns) card.Add(Spaced(BriefLabel(line, 12f, DimColor), 3f, 1f));
        }

        private void MonthlyFixtures(VisualElement card, MonthlyRecap view, Strings s, List<string[]> near)
        {
            var fixtures = view.Fixtures;
            var heading = BriefTitle(view.FixturesNow ? s.Get("rcu.m.fixtures.now")
                    : s.Format("rcu.m.fixtures", ("month", s.Month(view.Month.AddMonths(1).Month))),
                fixtures.Count > 0 ? s.Count(fixtures.Count, "match") : null);
            card.Add(heading);
            var body = new VisualElement();
            MonthlyList(heading, body, s, fixtures.Count, 8, (first, end) =>
            {
                foreach (var (g, rank) in fixtures.Skip(first).Take(end - first))
                {
                    var row = BriefRow(27f, true);
                    var when = BriefLabel(g.Date.Value.ToString("MM-dd", CultureInfo.InvariantCulture), 12f, DimColor);
                    when.style.minWidth = new StyleLength(44f); when.style.marginRight = new StyleLength(6f); when.style.flexShrink = new StyleFloat(0f);   // rcu-r1f: '12-05찰턴' ran together
                    row.Add(when);
                    row.Add(BriefLabel(g.Opponent ?? "-", 12f, TextColor, true, true));
                    var side = BriefLabel(s.Get(g.Home ? "now.home" : "now.away"), 12f, DimColor); side.style.marginRight = new StyleLength(6f); row.Add(side);
                    if (rank is int place)
                    {
                        var tag = BriefLabel(s.Ordinal(place), 11f, place <= 3 ? BriefBad : TextColor, true);
                        tag.style.backgroundColor = new StyleColor(TileBg);
                        Pad(tag, 5f, 1f);
                        Round(tag, 4f);
                        row.Add(tag);
                    }
                    body.Add(row);
                }
            });
            if (fixtures.Count == 0) body.Add(BriefLabel(s.Get("rcu.m.none"), 12f, DimColor));
            card.Add(body);
            if (near.Count == 0) return;
            card.Add(Spaced(BriefTitle(s.Get("rcu.m.near"), s.Get("rcu.m.now")), 8f, 0f));
            foreach (var mark in near)
            {
                var row = BriefRow(23f);
                row.Add(BriefLabel(mark[0], 12f, TextColor, grow: true));
                row.Add(BriefLabel(mark[1] + "  ", 12f, DimColor));
                row.Add(BriefLabel(mark[2], 12f, AccentColor, true));
                card.Add(row);
            }
        }
    }
}
