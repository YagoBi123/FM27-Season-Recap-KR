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
        // rcu-3. Built only on entry to the half-season page. Navigation stays inside our own panel.
        private void DrawHalfRecap(VisualElement host, SeasonData data, Strings s, Action showSeason)
        {
            using var units = new A3PeriodUnits(this);
            var page = HalfRecap.Build(data, s, SeasonController.Money);
            // Reuse the snapshots attached to this report. No calls to Update, the game or disk.
            var snapshots = data.RecapMonths ?? new List<MonthBook.Month>();
            if (snapshots.Count == 0 && data.RecapMonth != null)
                snapshots = new List<MonthBook.Month> { data.RecapMonth };
            var dates = new SortedDictionary<DateTime, List<MonthBook.Line>>();
            foreach (var snapshot in snapshots)
            {
                if (snapshot == null || !DateTime.TryParseExact(snapshot.month + "-01", "yyyy-MM-dd",
                    CultureInfo.InvariantCulture, DateTimeStyles.None, out var stamp) || stamp > data.Date) continue;
                var list = BriefLines(snapshot);
                if (list.Count > 0) dates[stamp] = list;
            }
            var anchor = dates.Count > 0 ? dates.Keys.Last() : data.Date;
            if (anchor is DateTime at && at.Year < 9999)
            {
                var start = new DateTime(at.Year, at.Month <= 6 ? 1 : 7, 1);
                var end = start.AddMonths(6);
                var months = dates.Keys.Where(x => x >= start && x < end && dates[x].Any(BriefRated)).Reverse().Take(4).Reverse().ToList();
                var moves = data.Arrivals.Select(x => (Deal: x, In: true))
                    .Concat(data.Departures.Select(x => (Deal: x, In: false)))
                    .Where(x => x.Deal?.Date is DateTime day && day >= start && day < end && (data.Date == null || day <= data.Date))
                    .OrderByDescending(x => x.In).ThenBy(x => x.Deal.Date).ToList();
                var games = data.Unavailable.Contains("matches") ? Array.Empty<MatchResult>() :
                    data.Matches.Where(g => g != null && !g.Friendly && g.Date is DateTime day &&
                        day >= start && day < end && (data.Date == null || day <= data.Date)).OrderBy(g => g.Date).ToArray();
                var cups = games.Where(g => !g.League && !g.PlayOff).ToList();
                bool market = moves.Count > 0, players = months.Count > 0;
                var heading = BriefRow(32f);
                heading.Add(BriefLabel(at.Year + (at.Month <= 6 ? "년 상반기 점검" : "년 하반기 점검"), 19f, TextColor, true, true));
                heading.Add(BriefLabel(BriefMonthKey(start) + " - " + BriefMonthKey(end.AddMonths(-1)) + "   ·   보관한 기록 기준", 12f, DimColor));
                host.Add(heading);
                A3HalfSummary(host, games);
                if (market || players || cups.Count > 0)
                {
                    var board = new VisualElement();
                    board.style.marginTop = new StyleLength(RxGap);
                    if (A3PeriodColumns) board.style.flexDirection = _rowDirection;
                    board.style.minWidth = new StyleLength(0f);
                    bool first = true;
                    if (market)
                    {
                        var col = BriefColumn(board, 29f, true);
                        first = false;
                        string Cash(double value) => SeasonController.Money(value);
                        // The reader also uses zero when a fee was unavailable.
                        if (moves.All(x => x.Deal.Fee > 0 && double.IsFinite(x.Deal.Fee)))
                        {
                            double paid = moves.Where(x => x.In).Sum(x => Math.Max(0, x.Deal.Fee));
                            double got = moves.Where(x => !x.In).Sum(x => Math.Max(0, x.Deal.Fee));
                            var totals = BriefBlock(col, "이적시장", "날짜가 확인된 거래");
                            string amount = Cash(paid);
                            var big = BriefRow(54f);
                            big.Add(BriefLabel(amount, (amount ?? "").Length > 10 ? 24f : 40f, AccentColor, true, true));
                            big.Add(BriefLabel("영입 지출", 12f, DimColor));
                            totals.Add(big);
                            void Total(string name, double value, Color color)
                            {
                                var row = BriefRow(23f);
                                row.Add(BriefLabel(name, 12f, TextColor, true, true));
                                BriefMeter(row, 82f, value / Math.Max(1, Math.Max(paid, got)), color);
                                BriefValue(row, Cash(value), 95f, TextColor);
                                totals.Add(row);
                            }
                            Total("지출", paid, AccentColor);
                            Total("수입", got, BriefGood);
                        }
                        var deals = BriefBlock(col);
                        var title = BriefTitle("이적 내역", "유형별 날짜순");
                        deals.Add(title);
                        var table = new VisualElement();
                        deals.Add(table);
                        MonthlyList(title, table, s, moves.Count, 9, (lo, hi) =>
                        {
                            for (int i = lo; i < hi; i++)
                            {
                                var move = moves[i];
                                var g = move.Deal;
                                var row = BriefBand(table, i);
                                row.Add(BriefLabel(g.Date.Value.ToString("MM.dd", CultureInfo.InvariantCulture) + "  ", 12f, DimColor));
                                row.Add(BriefLabel(move.In ? "영입  " : "방출  ", 12f, move.In ? BriefGood : AccentColor, true));
                                var player = BriefLabel(g.Player, 12f, TextColor, true, true);
                                player.tooltip = NoEmoji(g.Player + " · " + g.OtherClub);
                                row.Add(player);
                                if (g.Fee > 0 && double.IsFinite(g.Fee)) BriefValue(row, Cash(g.Fee), 80f, TextColor);
                                else if (g.Loan) BriefValue(row, "임대", 80f, TextColor);
                            }
                        });
                    }
                    if (players)
                    {
                        var mid = BriefColumn(board, 43f, first);
                        first = false;
                        var ledger = BriefBlock(mid);
                        var index = months.Select(m => dates[m].Where(BriefRated).ToDictionary(BriefKey)).ToArray();
                        var ids = index.SelectMany(m => m.Keys).Distinct()
                            .OrderByDescending(k => index.Last().TryGetValue(k, out var p) && BriefRated(p) ? p.rating.Value : 0)
                            .ThenBy(k => k).ToList();
                        var title = BriefTitle("월별 선수 평점", "최근 월 평점순 · " + ids.Count + "명");
                        ledger.Add(title);
                        var head = BriefRow(23f);
                        head.Add(BriefLabel("선수", 12f, DimColor, true, true));
                        foreach (var m in months) BriefValue(head, m.Month + "월", 58f, DimColor);
                        if (months.Count > 1) BriefValue(head, "추이", 61f, DimColor);
                        ledger.Add(head);
                        var rows = new VisualElement();
                        ledger.Add(rows);
                        var winner = dates[months.Last()].Where(BriefEligible).OrderByDescending(p => p.rating).FirstOrDefault();
                        MonthlyList(title, rows, s, ids.Count, 15, (lo, hi) =>
                        {
                            for (int i = lo; i < hi; i++)
                            {
                                string key = ids[i];
                                bool marked = winner != null && BriefKey(winner) == key;
                                var row = BriefBand(rows, i, marked);
                                var history = index.Select(m => m.TryGetValue(key, out var p) ? p : null).ToArray();
                                row.Add(BriefLabel(history.First(p => p != null).name, 12f, marked ? AccentColor : TextColor, true, true));
                                for (int j = 0; j < history.Length; j++)
                                {
                                    var p = history[j];
                                    BriefValue(row, BriefRated(p) ? s.Decimal(p.rating.Value) : "", 58f,
                                        j + 1 == history.Length ? TextColor : DimColor, j + 1 == history.Length);
                                }
                                if (months.Count > 1) HalfTrend(row, history, months);
                            }
                        });
                        if (months.Count > 1) ledger.Add(BriefLabel("▲▼ 직전 달 대비  ·  같은 달의 출전 기록 기준", 14f, DimColor));
                    }
                    var right = BriefColumn(board, 28f, first);
                    var leaders = months.SelectMany(m =>
                    {
                        var eligible = dates[m].Where(BriefEligible).ToList();
                        var best = eligible.Select(p => p.rating).Max();
                        return eligible.Where(p => p.rating == best).Select(p => (Stamp: m, Player: p));
                    }).ToList();
                    if (leaders.Count > 0)
                    {
                        var top = BriefBlock(right);
                        var title = BriefTitle("월별 최고 평점", "3경기 이상");
                        top.Add(title);
                        var rows = new VisualElement();
                        top.Add(rows);
                        MonthlyList(title, rows, s, leaders.Count, 5, (lo, hi) =>
                        {
                            for (int i = lo; i < hi; i++)
                            {
                                var pick = leaders[i];
                                var row = BriefBand(rows, i, pick.Stamp == months.Last());
                                row.Add(BriefLabel(pick.Stamp.Month + "월   ", 12f, DimColor));
                                row.Add(BriefLabel(pick.Player.name, 12f, TextColor, true, true));
                                BriefValue(row, pick.Player.apps + "경기", 45f, DimColor);
                                BriefValue(row, s.Decimal(pick.Player.rating.Value), 43f, AccentColor, true);
                            }
                        });
                    }
                    if (cups.Count > 0)
                    {
                        var cup = BriefBlock(right);
                        var header = BriefTitle("컵 경기", s.Count(cups.Count, "match"));
                        cup.Add(header);
                        var body = new VisualElement();
                        cup.Add(body);
                        MonthlyList(header, body, s, cups.Count, 4, (lo, hi) =>
                        {
                            for (int i = lo; i < hi; i++)
                            {
                                var g = cups[i];
                                var row = BriefBand(body, i);
                                row.Add(BriefLabel(g.Date.Value.ToString("MM.dd", CultureInfo.InvariantCulture) + "  ", 12f, DimColor));
                                row.Add(BriefLabel(g.Competition + " · " + g.Opponent, 12f, TextColor, true, true));
                                BriefValue(row, g.GoalsFor + " - " + g.GoalsAgainst, 42f,
                                    g.Outcome == 'W' ? BriefGood : g.Outcome == 'L' ? BriefBad : TextColor, true);
                            }
                        });
                    }
                    var scope = BriefBlock(right, "저장된 기간", "자료가 있는 달");
                    void Scope(string title, IEnumerable<DateTime> stamps)
                    {
                        var active = stamps.Select(m => m.Month).Distinct().ToList();
                        if (active.Count == 0) return;
                        var row = BriefRow(23f);
                        row.Add(BriefLabel(title, 12f, TextColor, true, true));
                        for (int i = 0; i < 6; i++)
                        {
                            int month = start.Month + i;
                            var chip = BriefValue(row, month + "월", 29f, active.Contains(month) ? BriefGood : DimColor, active.Contains(month));
                            if (active.Contains(month)) chip.style.backgroundColor = new StyleColor(HighlightBg);
                        }
                        scope.Add(row);
                    }
                    Scope("이적", moves.Select(m => m.Deal.Date.Value));
                    Scope("평점", months);
                    Scope("컵", cups.Select(g => g.Date.Value));
                    host.Add(board);
                    BriefMore(host, "시즌 점검표 · 영입 평가 · 남은 일정", panel => HalfDetail(panel, page, data, s));
                }
                else HalfDetail(host, page, data, s);
            }
            else HalfDetail(host, page, data, s);
            var footer = BriefRow(34f);
            footer.Add(BriefLabel(s.Get("rcu.h.note"), 12f, DimColor, grow: true));
            var all = MakeButton(s.Get("rcu.h.all"), PagingActionBg, showSeason);
            SmallButton(all);
            all.style.color = new StyleColor(OnAccent(PagingActionBg));
            footer.Add(all);
            host.Add(Spaced(footer, 8f, 0f));
        }

        // Static marks. Leave missing months open; do not interpolate across missing snapshots.
        private void HalfTrend(VisualElement row, MonthBook.Line[] samples, List<DateTime> stamps)
        {
            int last = samples.Length - 1;
            double? change = stamps[last - 1].AddMonths(1) == stamps[last] && BriefRated(samples[last]) && BriefRated(samples[last - 1])
                ? samples[last].rating - samples[last - 1].rating : null;
            Color color = change > 0 ? BriefGood : change < 0 ? BriefBad : DimColor;
            BriefValue(row, change > 0 ? "▲" : change < 0 ? "▼" : change == 0 ? "=" : "", 17f, color);
            var plot = new VisualElement();
            plot.style.width = new StyleLength(44f);
            plot.style.height = new StyleLength(16f);
            row.Add(plot);
            float X(int i) => 4f + 35f * i / last;
            float Y(int i) => (float)Math.Min(12, Math.Max(0, (9 - samples[i].rating.Value) * 3));
            for (int i = 0; i <= last; i++)
            {
                if (!BriefRated(samples[i])) continue;
                if (i > 0 && BriefRated(samples[i - 1]) && stamps[i - 1].AddMonths(1) == stamps[i])
                {
                    // Static line segments, no frame callbacks or custom paint handles.
                    float dx = X(i) - X(i - 1), dy = Y(i) - Y(i - 1);
                    float width = (float)Math.Sqrt(dx * dx + dy * dy);
                    Try(() =>
                    {
                        var link = new VisualElement { pickingMode = PickingMode.Ignore };
                        link.style.position = new StyleEnum<Position>(Position.Absolute);
                        link.style.width = new StyleLength(width);
                        link.style.height = new StyleLength(1f);
                        link.style.left = new StyleLength(X(i - 1) + 2f + (dx - width) / 2f);
                        link.style.top = new StyleLength(Y(i - 1) + 1.5f + dy / 2f);
                        link.style.rotate = new StyleRotate(new Rotate(new Angle((float)(Math.Atan2(dy, dx) * 180 / Math.PI), AngleUnit.Degree)));
                        link.style.backgroundColor = new StyleColor(color);
                        plot.Add(link);
                    });
                }
                var dot = new VisualElement { pickingMode = PickingMode.Ignore };
                dot.style.position = new StyleEnum<Position>(Position.Absolute);
                dot.style.left = new StyleLength(X(i));
                dot.style.top = new StyleLength(Y(i));
                dot.style.width = dot.style.height = new StyleLength(4f);
                dot.style.backgroundColor = new StyleColor(color);
                Round(dot, 2f);
                plot.Add(dot);
            }
        }

        private void HalfDetail(VisualElement host, HalfRecap page, SeasonData data, Strings s)
        {
            host.Add(BriefLabel(page.Kicker, 12f, AccentColor, true));
            host.Add(BriefLabel(page.Headline, 23f, TextColor, true));
            if (page.Subline.Length != 0) host.Add(BriefLabel(page.Subline, 12f, DimColor));

            var columns = new VisualElement();
            if (A3PeriodColumns) columns.style.flexDirection = _rowDirection;
            columns.style.minWidth = new StyleLength(0f);
            columns.style.marginTop = new StyleLength(10f);
            int count = 0;
            VisualElement Column(bool sparse)
            {
                var col = BriefColumn(columns, 1f, count++ == 0);
                var card = BriefBlock(col);
                if (A3PeriodColumns && sparse) col.style.alignSelf = new StyleEnum<Align>(Align.FlexStart);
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

        }
        private void HalfPair(VisualElement parent, string label, string value)
        {
            if (!A3Layout.Known(label) || !A3Layout.Known(value)) return;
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
                explanation.Add(BriefLabel(page.Note, 12f, DimColor));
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
                    tile.Add(BriefLabel(key, 12f, DimColor));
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
            if (mvp.AverageRating is > 0 and <= 10)
                star.Add(BriefLabel(s.Decimal(mvp.AverageRating), 14f, TextColor, true));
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
                        var row = BriefRow(23f, true);
                        row.Add(BriefLabel((p.Late ? "* " : "") + p.Name, 12f, TextColor, true, true));
                        if (!string.IsNullOrWhiteSpace(p.Position))
                        {
                            var position = BriefLabel(p.Position, 12f, DimColor);
                            position.style.maxWidth = new StyleLength(48f);
                            position.style.marginRight = new StyleLength(5f);
                            row.Add(position);
                        }
                        if (p.Apps is int apps)
                        {
                            string role = p.Starter == null ? "" : s.Get(p.Starter.Value ? "rcu.h.starter" : "rcu.h.rotation") + " ";
                            var tag = BriefLabel(role + s.Count(apps, "match"), 12f, p.Starter == true ? BriefGood : TextColor, true);
                            tag.style.backgroundColor = new StyleColor(TileBg);
                            Pad(tag, 5f, 1f);
                            Round(tag, 4f);
                            row.Add(tag);
                        }
                        if (p.Apps is > 0 && p.Rating is double score && score > 0 && score <= 10)
                            BriefValue(row, s.Decimal(score), 62f, TextColor, true);
                        list.Add(row);
                    }
                });
                card.Add(list);
                card.Add(Spaced(BriefLabel(s.Get("rcu.h.order"), 12f, DimColor), 6f, 0f));
                if (page.Arrivals.Any(a => a.Late)) card.Add(BriefLabel(s.Get("rcu.h.late"), 12f, DimColor));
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
                        var row = BriefRow(22f);
                        string text = item.Lines[i];
                        if (!A3Layout.Known(text)) continue;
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
