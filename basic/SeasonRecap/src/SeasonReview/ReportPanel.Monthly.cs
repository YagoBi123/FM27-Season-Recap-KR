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
            Pad(card, 9f, 5f);
            card.style.marginLeft = new StyleLength(first ? 0f : 7f);
            card.style.marginBottom = new StyleLength(0f);
            card.style.flexBasis = new StyleLength(0f);
            card.style.flexGrow = new StyleFloat(weight);
            card.style.flexShrink = new StyleFloat(1f);
            return card;
        }

        private VisualElement BriefTitle(string title, string hint = null)
        {
            var row = BriefRow(25f, true);
            row.Add(BriefLabel(title, 13f, TextColor, true, true));
            if (!string.IsNullOrEmpty(hint)) row.Add(BriefLabel(hint, 12f, DimColor));
            return row;
        }

        // These are normal panel units. Do not reuse the separately transformed Rcx stage.
        private VisualElement BriefColumn(VisualElement host, float weight, bool first = false)
        {
            var col = new VisualElement();
            col.style.minWidth = new StyleLength(0f);
            col.style.flexGrow = new StyleFloat(weight);
            if (_rows) col.style.flexBasis = new StyleLength(0f);
            if (!first && _rows) col.style.marginLeft = new StyleLength(7f);
            host.Add(col);
            return col;
        }

        private VisualElement BriefBlock(VisualElement col, string title = null, string hint = null)
        {
            var card = Card();
            Pad(card, 9f, 5f);
            card.style.marginBottom = new StyleLength(7f);
            card.style.minWidth = new StyleLength(0f);
            card.style.flexShrink = new StyleFloat(0f);
            if (title != null) card.Add(BriefTitle(title, hint));
            col.Add(card);
            return card;
        }

        private Label BriefValue(VisualElement row, string text, float width, Color ink, bool bold = false)
        {
            var label = BriefLabel(text, 12f, ink, bold);
            label.style.width = new StyleLength(width);
            label.style.flexShrink = new StyleFloat(0f);
            if (_right) label.style.unityTextAlign = _alignRight;
            row.Add(label);
            return label;
        }

        private VisualElement BriefBand(VisualElement host, int index, bool marked = false)
        {
            var row = BriefRow(23f);
            if (marked || index % 2 == 0) row.style.backgroundColor = new StyleColor(marked ? HighlightBg : TileBg);
            Pad(row, 4f, 0f);
            host.Add(row);
            return row;
        }

        private void BriefMeter(VisualElement row, float width, double ratio, Color ink)
        {
            var rail = new VisualElement();
            rail.style.width = new StyleLength(width);
            rail.style.height = new StyleLength(5f);
            rail.style.marginLeft = new StyleLength(7f);
            rail.style.backgroundColor = new StyleColor(CardBorder);
            var fill = new VisualElement();
            fill.style.width = new StyleLength(Length.Percent((float)(100 * Math.Max(0, Math.Min(1, ratio)))));
            fill.style.height = new StyleLength(5f);
            fill.style.backgroundColor = new StyleColor(ink);
            Round(rail, 2f);
            Round(fill, 2f);
            rail.Add(fill);
            row.Add(rail);
        }

        private static bool BriefRated(MonthBook.Line p) => p?.rating is > 0 and <= 10 && p.apps > 0;
        private static bool BriefEligible(MonthBook.Line p) => BriefRated(p) && p.apps >= 3;
        private static string BriefKey(MonthBook.Line p) => (p.id?.ToString(CultureInfo.InvariantCulture) ?? "") + "|" + p.name;
        private static string BriefMonthKey(DateTime stamp) => stamp.ToString("yyyy-MM", CultureInfo.InvariantCulture);
        private static List<MonthBook.Line> BriefLines(MonthBook.Month m) =>
            m?.players?.Where(p => p != null && p.apps > 0 && !string.IsNullOrWhiteSpace(p.name))
                .GroupBy(BriefKey).Where(g => g.Count() == 1).Select(g => g.First()).ToList() ?? new List<MonthBook.Line>();

        // Build additional controls once per panel. Repeated folds must not retain new button callbacks.
        private void BriefMore(VisualElement host, string title, Action<VisualElement> populate)
        {
            var body = new VisualElement();
            bool open = false;
            Button toggle = null;
            toggle = MakeButton("＋  " + title, CloseBg, () =>
            {
                open = !open;
                if (open && body.childCount == 0) populate(body);
                body.style.display = new StyleEnum<DisplayStyle>(open ? DisplayStyle.Flex : DisplayStyle.None);
                toggle.text = NoEmoji((open ? "−  " : "＋  ") + title);
            });
            SmallButton(toggle);
            host.Add(toggle);
            host.Add(body);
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
            var lines = BriefLines(months?.FirstOrDefault(m => m?.month == BriefMonthKey(view.Month)));
            var prev = BriefLines(months?.FirstOrDefault(m => m?.month == BriefMonthKey(view.Month.AddMonths(-1))));
            var prior = prev.Where(BriefEligible).ToDictionary(BriefKey);
            var ordered = lines.OrderByDescending(BriefEligible).ThenByDescending(BriefRated)
                .ThenByDescending(p => p.rating).ThenByDescending(p => p.apps).ThenBy(p => p.name).ToList();
            var star = ordered.FirstOrDefault(BriefEligible);
            var header = BriefRow(31f);
            header.Add(BriefLabel(BriefMonthKey(view.Month) + "   월간 브리핑    ·    " + d.Club, 18f, TextColor, true, true));
            void Nav(string key, DateTime target)
            {
                var button = MakeButton(s.Get(key), CloseBg, () => { if (target != default) select(target); });
                SmallButton(button);
                if (target == default) { button.style.color = new StyleColor(DimColor); Try(() => button.SetEnabled(false)); }
                header.Add(button);
            }
            Nav("rcu.m.previous", available.LastOrDefault(m => m < view.Month));
            Nav("rcu.m.next", available.FirstOrDefault(m => m > view.Month));
            parent.Add(header);
            parent.Add(BriefLabel(view.Summary, 12f, DimColor));
            var cols = new VisualElement();
            if (_rows) cols.style.flexDirection = _rowDirection;
            cols.style.marginTop = new StyleLength(6f);
            cols.style.minWidth = new StyleLength(0f);
            var left = BriefColumn(cols, lines.Count > 0 ? 28f : 49f, true);
            if (star != null)
            {
                var hero = BriefBlock(left, "이달의 선수", "월 3경기 이상 · 평점순");
                var row = BriefRow(58f);
                var who = d.Squad.FirstOrDefault(p => p.Name == star.name && star.id.HasValue && p.PersonId == star.id);
                if (who != null)
                {
                    var face = PlayerPicture(_model?.Artwork?.Face(who.PersonId), 40f, 40f);
                    face.style.marginRight = new StyleLength(6f);
                    row.Add(face);
                }
                row.Add(BriefLabel(star.name, 14f, TextColor, true, true));
                row.Add(BriefLabel(s.Decimal(star.rating.Value), 40f, AccentColor, true));
                hero.Add(row);
                hero.Add(BriefLabel(s.Format("rcu.m.line", ("apps", star.apps), ("goals", star.goals), ("assists", star.assists)), 13f, TextColor));
            }
            var rises = ordered.Where(p => BriefEligible(p) && prior.ContainsKey(BriefKey(p)) && p.rating > prior[BriefKey(p)].rating)
                .OrderByDescending(p => p.rating - prior[BriefKey(p)].rating).Take(3).ToList();
            if (rises.Count > 0)
            {
                var card = BriefBlock(left, "평점 상승폭", "전월 → 이달");
                int i = 0;
                foreach (var p in rises)
                {
                    double was = prior[BriefKey(p)].rating.Value, now = p.rating.Value;
                    var row = BriefBand(card, i++, p == star);
                    row.Add(BriefLabel(p.name, 12f, p == star ? AccentColor : TextColor, true, true));
                    BriefValue(row, s.Decimal(was), 38f, DimColor);
                    BriefValue(row, s.Decimal(now), 38f, TextColor);
                    BriefValue(row, "▲" + s.Decimal(now - was), 52f, BriefGood, true);
                }
            }
            if (view.This.Games.Count > 0)
            {
                var games = view.This.Games;
                var block = BriefBlock(left);
                var title = BriefTitle("경기 결과", s.Count(games.Count, "match"));
                block.Add(title);
                var body = new VisualElement();
                block.Add(body);
                MonthlyList(title, body, s, games.Count, star != null ? 6 : 10, (start, end) =>
                {
                    for (int i = start; i < end; i++)
                    {
                        var g = games[i];
                        var row = BriefBand(body, i);
                        row.Add(BriefLabel(s.Get(g.Home ? "now.home" : "now.away") + "   ", 12f, DimColor));
                        row.Add(BriefLabel(g.Opponent, 12f, TextColor, true, true));
                        BriefValue(row, g.GoalsFor + " – " + g.GoalsAgainst, 54f, TextColor, true);
                        BriefValue(row, s.Get("rcu.m." + g.Outcome), 24f, g.Outcome == 'W' ? BriefGood : g.Outcome == 'L' ? BriefBad : DimColor, true);
                    }
                });
            }
            bool showTeam = left.childCount == 0;
            if (showTeam) MonthlyTeam(BriefBlock(left), s, view);
            if (ordered.Count > 0)
            {
                var mid = BriefColumn(cols, 43f);
                var ledger = BriefBlock(mid);
                var title = BriefTitle("선수 평점", "출전 " + lines.Count + "명 · 월 3경기부터 순위");
                ledger.Add(title);
                var head = BriefRow(23f);
                head.Add(BriefLabel("순위    선수", 12f, DimColor, true, true));
                foreach (var col in new[] { "출전", "골", "도움" }) BriefValue(head, col, 31f, DimColor);
                BriefValue(head, "평점 막대", 54f, DimColor);
                BriefValue(head, "전월", 31f, DimColor);
                BriefValue(head, "평점", 58f, DimColor);
                ledger.Add(head);
                var table = new VisualElement();
                ledger.Add(table);
                MonthlyList(title, table, s, ordered.Count, 15, (first, end) =>
                {
                    for (int i = first; i < end; i++)
                    {
                        var p = ordered[i];
                        var row = BriefBand(table, i, p == star);
                        int rank = BriefEligible(p) ? ordered.FindIndex(q => q.rating == p.rating) : -1;
                        Color ink = p == star ? AccentColor : BriefEligible(p) ? TextColor : DimColor;
                        var n = BriefLabel(BriefEligible(p) ? (rank + 1).ToString() : "—", 12f, ink);
                        n.style.width = new StyleLength(28f);
                        row.Add(n);
                        row.Add(BriefLabel(p.name, 13f, ink, true, true));
                        foreach (int v in new[] { p.apps, p.goals, p.assists }) BriefValue(row, v.ToString(), 31f, TextColor);
                        BriefMeter(row, 47f, BriefRated(p) ? p.rating.Value / 10 : 0, p == star ? AccentColor : BriefGood);
                        double? delta = BriefEligible(p) && prior.TryGetValue(BriefKey(p), out var was) ? p.rating - was.rating : null;
                        BriefValue(row, delta > 0 ? "▲" : delta < 0 ? "▼" : delta == 0 ? "=" : "—", 31f, delta > 0 ? BriefGood : delta < 0 ? BriefBad : DimColor);
                        BriefValue(row, BriefRated(p) ? s.Decimal(p.rating.Value) : "평점 없음", 58f, ink, true);
                    }
                });
                ledger.Add(BriefLabel("▲▼ 전월 대비 · 두 달 모두 3경기 이상 출전", 12f, DimColor));
            }
            var right = BriefColumn(cols, ordered.Count > 0 ? 29f : 51f);
            if (lines.Count > 0)
            {
                var hist = BriefBlock(right, "선수별 득점 분포", lines.Count + "명");
                var bins = lines.GroupBy(p => p.goals).OrderByDescending(g => g.Key).ToList();
                var peak = bins.Max(g => g.Count());
                int k = 0;
                foreach (var bin in bins)
                {
                    var row = BriefBand(hist, k++);
                    row.Add(BriefLabel(bin.Key + "골", 12f, TextColor, true, true));
                    BriefMeter(row, 116f, (double)bin.Count() / peak, k == 1 ? AccentColor : BriefGood);
                    BriefValue(row, bin.Count() + "명", 42f, TextColor);
                }
                var attack = lines.Where(p => p.goals + p.assists > 0).OrderByDescending(p => p.goals + p.assists).ThenByDescending(p => p.goals).ToList();
                if (attack.Count > 0)
                {
                    var scores = BriefBlock(right);
                    var title = BriefTitle("공격 포인트", "골  +  도움");
                    scores.Add(title);
                    var list = new VisualElement();
                    scores.Add(list);
                    int max = attack[0].goals + attack[0].assists;
                    MonthlyList(title, list, s, attack.Count, 9, (first, end) =>
                    {
                        for (int i = first; i < end; i++)
                        {
                            var p = attack[i];
                            var row = BriefBand(list, i, p == star);
                            row.Add(BriefLabel(p.name, 12f, p == star ? AccentColor : TextColor, true, true));
                            BriefMeter(row, 48f, (double)(p.goals + p.assists) / max, p == star ? AccentColor : BriefGood);
                            BriefValue(row, p.goals + " + " + p.assists, 58f, TextColor, true);
                        }
                    });
                }
            }
            var near = ordered.Count > 0 ? MonthlyRecap.Near(_model?.Document).Take(3).ToList() : new List<string[]>();
            void Fixtures(VisualElement col)
            {
                var card = BriefBlock(col);
                MonthlyFixtures(card, view, s, near);
                MonthlyConcerns(card, view, s);
                if (lines.Count == 0) card.Add(BriefLabel(s.Get("rcu.month.wait"), 12f, DimColor));
            }
            bool showFixtures = right.childCount == 0;
            if (showFixtures) Fixtures(right);
            parent.Add(cols);
            if (!showTeam || !showFixtures) BriefMore(parent, showFixtures ? "팀 기록" : "팀 기록 · 다음 일정 · 점검 항목", panel =>
            {
                var detail = new VisualElement();
                if (_rows) detail.style.flexDirection = _rowDirection;
                if (!showTeam) MonthlyTeam(BriefBlock(BriefColumn(detail, 1f, true)), s, view);
                if (!showFixtures) Fixtures(BriefColumn(detail, 1f, showTeam));
                panel.Add(detail);
            });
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
                tile.Add(BriefLabel(s.Get(key), 12f, DimColor));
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
                    var row = BriefRow(23f, true);
                    var when = BriefLabel(g.Date.Value.ToString("MM-dd", CultureInfo.InvariantCulture), 12f, DimColor);
                    when.style.minWidth = new StyleLength(44f); when.style.marginRight = new StyleLength(6f); when.style.flexShrink = new StyleFloat(0f);   // rcu-r1f: '12-05찰턴' ran together
                    row.Add(when);
                    row.Add(BriefLabel(g.Opponent ?? "-", 12f, TextColor, true, true));
                    var side = BriefLabel(s.Get(g.Home ? "now.home" : "now.away"), 12f, DimColor); side.style.marginRight = new StyleLength(6f); row.Add(side);
                    if (rank is int place)
                    {
                        var tag = BriefLabel(s.Ordinal(place), 12f, place <= 3 ? BriefBad : TextColor, true);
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
