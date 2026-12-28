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
        private static string A3Day(DateTime? date) => date?.ToString("MM.dd", CultureInfo.InvariantCulture);

        private static string A3RecordScore(MatchResult game) =>
            game == null ? null : game.GoalsFor + " - " + game.GoalsAgainst;

        private MatchResult[] A3OfficialMatches()
        {
            if (Rx.Data.Unavailable.Contains("matches")) return Array.Empty<MatchResult>();
            return Rx.Data.Matches.Where(g => g != null && !g.Friendly &&
                (!g.Date.HasValue || !Rx.Data.Date.HasValue || g.Date.Value.Date <= Rx.Data.Date.Value.Date)).ToArray();
        }

        private void A3Records(VisualElement host)
        {
            // Use the same ordered league series as the rankings chapter. Never bridge a missing run.
            var record = Rx.Records;
            var months = Rx.Flow.Months;
            var games = A3OfficialMatches();
            var awards = Rx.Players.Official.Where(a => A3Layout.Known(a.Recipient) && A3Layout.Known(a.Name) &&
                (!a.Date.HasValue || !Rx.Data.Date.HasValue || a.Date.Value.Date <= Rx.Data.Date.Value.Date)).ToArray();
            var blocks = Rx.Doc.Sections.SelectMany(s => s.Blocks).ToArray();
            var trophies = blocks.OfType<TrophyShelf>().SelectMany(s => s.Competitions
                .Where(A3Layout.Known).Select(c => (Name: c, Label: s.Caption(c))))
                .GroupBy(t => t.Name).Select(g => g.First()).ToArray();
            var largestGate = games.Where(g => g.Attendance > 0).OrderByDescending(g => g.Attendance).FirstOrDefault();
            var high = months.OrderByDescending(m => m.Points).FirstOrDefault();
            var pace = A3BestMonth(months, m => m.Ppg);
            var rate = A3BestMonth(months, m => (double)m.Won / m.Count);
            var runGames = record.Unbeaten is { First: > 0 } runWindow
                ? Rx.Flow.Matches.Skip(runWindow.First - 1).Take(runWindow.Count).ToArray()
                : Array.Empty<MatchResult>();
            int runWins = runGames.Count(g => g.Outcome == 'W');
            int runPoints = 2 * runWins + runGames.Length;
            string Span(RecapRcx.RecordRun run) => run?.First > 0
                ? run.First + "~" + run.Last + "번째 경기" : "리그";
            A3Stats(host,
                ("최장 무패", record.Unbeaten?.Count.ToString(), Span(record.Unbeaten)),
                ("최장 연승", record.WinsRun?.Count.ToString(), Span(record.WinsRun)),
                ("무패 구간 승점", runGames.Length > 0 ? runPoints.ToString() : null, Span(record.Unbeaten)),
                ("월 최다 승점", high?.Points.ToString(), high == null ? null : high.Month + "월 · " + high.Count + "경기"),
                ("월 최고 승률", rate == null ? null : ((double)rate.Won * 100 / rate.Count).ToString("0.#") + "%",
                    rate == null ? null : rate.Month + "월 · " + rate.Won + "승"),
                ("월 최고 승점률", pace?.Ppg.ToString("0.00"), pace == null ? null : pace.Month + "월 · " + pace.Count + "경기"),
                ("무실점 경기", record.LeagueCount > 0 ? record.CleanSheets.ToString() : null, "리그"),
                ("최다 관중", largestGate?.Attendance?.ToString("N0"), largestGate?.Opponent),
                ("공식 수상", awards.Length > 0 ? awards.Length.ToString() : null, "선수와 감독"),
                ("업적 점수", Rx.Data.BadgeScore?.ToString(), "시즌 누적"),
                ("트로피", trophies.Length > 0 ? trophies.Length.ToString() : null, "수상 내역"));

            A3AwardShow(host);
            A3FunBoss(host);   // season-fun-v1
            A3EndTurns(host);
            A3Grid(host,
                (1.95f, p => A3RunChart(p, record)),
                (1f, p =>
                {
                    if (runGames.Length == 0) return;
                    if (_a3Rec != null)   // recap-draw-v4
                    {
                        A3RecAdd(p, new BoardArt.PageBox
                        {
                            Kind = BoardArt.BoxKind.Streak, Title = runGames.Length + "경기 무패", Hint = Span(record.Unbeaten),
                            Pairs = new[] { ("경기당 승점", ((double)runPoints / runGames.Length).ToString("0.00"), true) },
                            Chips = runGames.TakeLast(A3Columns < 3 ? 8 : 12).Select(g => g.Outcome).ToArray(),
                            Share = runPoints / (3f * runGames.Length),
                            PairsBelow = new[] { (runWins + "승 " + (runGames.Length - runWins) + "무", runGames.Length * 3 + "점 중 " + runPoints + "점", false) },
                        });
                        return;
                    }
                    var card = RxCard(p, runGames.Length + "경기 무패", 0f, Span(record.Unbeaten));
                    RxPair(card, "경기당 승점", ((double)runPoints / runGames.Length).ToString("0.00"), 0, SeasonGold);
                    A3RunStrip(card, runGames, A3Columns < 3 ? 8 : 12);
                    RxBar(RxLine(card, 18f), runPoints / (3f * runGames.Length), SeasonGold, 8f);
                    RxPair(card, runWins + "승 " + (runGames.Length - runWins) + "무",
                        runGames.Length * 3 + "점 중 " + runPoints + "점", 1);
                }),
                (1f, p =>
                {
                    if (trophies.Length == 0) return;
                    if (_a3Rec != null)   // recap-draw-v4: the trophy pictures go on as slots
                    {
                        A3RecAdd(p, new BoardArt.PageBox
                        {
                            Kind = BoardArt.BoxKind.Shelf, Title = "트로피 진열대", Hint = Rx.Doc.Season,
                            Trophies = trophies.Take(A3Columns >= 3 ? 3 : 2).Select(t => (t.Name, t.Label)).ToArray(),
                        });
                        return;
                    }
                    var card = RxCard(p, "트로피 진열대", 0f, Rx.Doc.Season);
                    A3StageCard(card, true);
                    var row = RxLine(card);
                    foreach (var t in trophies.Take(A3Columns >= 3 ? 3 : 2))
                    {
                        var item = RxStack(row);
                        item.style.alignItems = new StyleEnum<Align>(Align.Stretch);
                        if (Rx.Doc.Artwork?.Trophy(t.Name) is { } art &&
                            TrophyDisplay(art, RxUnit(58f), RxUnit(70f)) is { } image)
                        {
                            image.style.alignSelf = new StyleEnum<Align>(Align.Center);
                            item.Add(image);
                        }
                        RxLabel(RxLine(item, RxRow), t.Label, 16f, SeasonGold, true);
                    }
                }));
            var figures = new List<string[]>();
            void Fact(string name, MatchResult game, string value)
            {
                if (game != null && A3Layout.Known(value))
                    figures.Add(new[] { name, game.Opponent, A3Day(game.Date), value });
            }
            var peak = games.Where(g => g.GoalsFor > 0).OrderByDescending(g => g.GoalsFor).FirstOrDefault();
            Fact("최다 득점", peak, A3RecordScore(peak));
            Fact("최다 관중", largestGate, largestGate?.Attendance?.ToString("N0"));
            var win = games.Where(g => g.Outcome == 'W').OrderByDescending(g => g.GoalsFor - g.GoalsAgainst).FirstOrDefault();
            var loss = games.Where(g => g.Outcome == 'L').OrderByDescending(g => g.GoalsAgainst - g.GoalsFor).FirstOrDefault();
            Fact("최대 점수 차 승", win, A3RecordScore(win));
            Fact("최대 점수 차 패", loss, A3RecordScore(loss));
            void MonthFact(string name, RecapRcx.FlowMonth month, string value)
            {
                if (month != null) figures.Add(new[] { name, month.Month + "월", null, value });
            }
            if (months.Length > 0)
            {
                var mostWins = months.OrderByDescending(m => m.Won).First();
                var fewLosses = months.OrderBy(m => m.Lost).First();
                var mostDraws = months.OrderByDescending(m => m.Drawn).First();
                MonthFact("월 최다 승리", mostWins, mostWins.Won + "승");
                MonthFact("월 최소 패배", fewLosses, fewLosses.Lost + "패");
                MonthFact("월 최다 무승부", mostDraws, mostDraws.Drawn + "무");
            }
            bool cumulative = !Rx.Flow.Adjusted && months.Sum(m => m.Count) == record.LeagueCount;
            var monthly = months.TakeLast(A3Rows + 2).ToArray();
            var leaders = Rx.Players.Leaders.Where(l => A3Layout.Known(l.Name) && A3Layout.Known(l.Value)).ToArray();
            A3Grid(host,
                (1.12f, p => A3Table(p, "월별 리그 기록", new[] { "월", "경기", "승", "무", "패", "승점", "누적", "경기당" },
                    monthly.Select(m => new[] { m.Month + "월", m.Count.ToString(), m.Won.ToString(),
                        m.Drawn.ToString(), m.Lost.ToString(), m.Points.ToString(),
                        cumulative ? Rx.Flow.Rounds.ElementAtOrDefault(m.LastRound - 1)?.Points.ToString() : null,
                        m.Ppg.ToString("0.00") }),
                    A3Rows + 2, highlight: monthly.Length - 1, detail: "league",
                    weights: new[] { .95f, .88f, .7f, .7f, .7f, .92f, .92f, 1.2f })),
                (1.14f, p => A3Table(p, "시즌 최다와 최소", new[] { "부문", "상대 또는 기간", "날짜", "기록" },
                    figures, A3Rows + 2, 2, detail: "awards", weights: new[] { 1.55f, 1.6f, .85f, 1f })),
                (1f, p => A3Table(p, "선수별 최고 기록", new[] { "부문", "선수", "기록" },
                    leaders.Select(l => new[] { l.Title, l.Name, l.Value }), A3Rows + 2, 2,
                    detail: "players", weights: new[] { 1.2f, 1.6f, .87f },
                    prefix: (row, index) => A3PlayerFace(row, leaders[index].Player))));

            bool Monthly(SeasonAward item)
            {
                string label = item.Name + " " + item.Category;
                return label.Contains("이달의") || label.Contains("이 달의") || label.Contains("월간") ||
                    label.Contains("of the month", StringComparison.OrdinalIgnoreCase);
            }
            var team = Rx.Data.GameTeamOfWeek.Where(p => p != null && A3Layout.Known(p.Name)).ToArray();
            A3Grid(host,
                (1.1f, A3PotmBoard),
                (1.17f, p => A3Table(p, "이달의 선수와 감독", new[] { "날짜", "상 이름", "수상자" },
                    awards.Where(Monthly).Select(a => new[] { A3Day(a.Date), a.Name, a.Recipient }),
                    A3Rows, 3, detail: "awards", weights: new[] { .8f, 2.1f, 1.7f })),
                (1.2f, p => A3Table(p, "이주의 팀", new[] { "선수", "소속", "위치", "평점" },
                    team.Select(t => new[] { t.Name, t.Team, t.Position, t.Rating is > 0 and <= 10 ? t.Rating?.ToString("0.00") : null }),
                    A3Rows, 3, detail: "awards", weights: new[] { 1.65f, 1.5f, .75f, .75f })),
                (1.2f, p => A3RunTable(p, record)),
                (1f, p => A3Achievements(p, blocks.OfType<AchievementShelf>().ToArray())),
                (1f, p => A3Table(p, "공식 수상", new[] { "상 이름", "수상자" },
                    awards.Where(a => !Monthly(a)).Select(a => new[] { a.Name, a.Recipient }), A3Rows, 2, detail: "awards")));
        }

        private void A3RunStrip(VisualElement host, MatchResult[] series, int limit)
        {
            var row = RxLine(host, RxRow + 2f);
            foreach (var game in series.TakeLast(limit))
            {
                bool win = game.Outcome == 'W';
                var bg = win ? SeasonGold : game.Outcome == 'D' ? RxSurface.HeadRowBg : Color.Lerp(TitleBg, DimColor, .18f);
                var chip = RxLabel(row, win ? "승" : game.Outcome == 'L' ? "패" : "무", 14f,
                    win ? OnAccent(bg) : TextColor, true);
                chip.style.height = new StyleLength(RxUnit(26f));
                chip.style.backgroundColor = new StyleColor(bg);
                chip.style.marginRight = new StyleLength(RxUnit(2f));
                if (_right) chip.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                chip.tooltip = NoEmoji(A3Day(game.Date) + "  " + game.Opponent + "  " + A3RecordScore(game));
            }
        }

        private void A3RunTable(VisualElement host, RecapRcx.RecordView record)
        {
            if (record.LeagueCount < 2 || record.Unbeaten?.First is not > 0) return;
            var rows = new List<string[]>();
            int first = 0, wins = 0, mark = -1;
            var league = Rx.Flow.Matches;
            for (int i = 0; i <= league.Length; i++)
            {
                if (i < league.Length && league[i].Outcome != 'L')
                {
                    if (league[i].Outcome == 'W') wins++;
                    continue;
                }
                int count = i - first;
                if (count >= 2)
                {
                    int points = 2 * wins + count;
                    if (record.Unbeaten.First == first + 1) mark = rows.Count;
                    rows.Add(new[] { (first + 1) + "~" + i + "번째", count.ToString(), wins.ToString(),
                        (count - wins).ToString(), points.ToString(), ((double)points / count).ToString("0.00") });
                }
                first = i + 1;
                wins = 0;
            }
            int skip = Math.Max(0, rows.Count - A3Rows);
            A3Table(host, "리그 무패 구간", new[] { "경기 구간", "경기", "승", "무", "승점", "경기당" },
                rows.Skip(skip), A3Rows, highlight: mark - skip, detail: "league",
                weights: new[] { 1.9f, .8f, .7f, .7f, .85f, 1.28f });
        }

        private void A3RunChart(VisualElement host, RecapRcx.RecordView record)
        {
            if (record.LeagueCount < 2 || record.Runs.Count == 0) return;
            // recap-a3-fit4 (PC check e22490be R6): the strip shows only the latest games; the hint says so.
            int cells = A3Columns < 3 ? 12 : 22;
            int shownCells = Math.Min(cells, Rx.Flow.Matches.Length);
            if (_a3Rec != null)   // recap-draw-v4 (the chips' hover lines are not drawn)
            {
                A3RecAdd(host, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Streak, Title = "리그 최장 연속 기록", Share = -1f, Count = record.LeagueCount,
                    Hint = shownCells < record.LeagueCount ? $"칸 = 최근 {shownCells}경기  ·  막대 = 1~{record.LeagueCount}번째" : "첫 경기부터 " + record.LeagueCount + "번째까지",
                    Chips = Rx.Flow.Matches.TakeLast(cells).Select(g => g.Outcome).ToArray(),
                    Ranges = record.Runs.Select(r => (r.Label, r.First, r.Last, r.Count)).ToArray(),
                });
                return;
            }
            var card = RxCard(host, "리그 최장 연속 기록", 0f, shownCells < record.LeagueCount
                ? $"칸 = 최근 {shownCells}경기  ·  막대 = 1~{record.LeagueCount}번째" : "첫 경기부터 " + record.LeagueCount + "번째까지");
            A3RunStrip(card, Rx.Flow.Matches, cells);
            // At most three visual segments per row, independent of the number of league games.
            foreach (var range in record.Runs)
            {
                var row = RxLine(card, RxLedgerHeight);
                RxFixed(RxLabel(row, range.Label, 14f, DimColor), 92f);
                var track = RxLine(row, 10f);
                SeasonShare(track, 1f);
                track.style.backgroundColor = new StyleColor(CardBorder);
                if (range.First > 1) RxStack(track, range.First - 1f);
                var segment = RxStack(track, range.Count);
                segment.style.height = new StyleLength(RxUnit(10f));
                segment.style.backgroundColor = new StyleColor(SeasonGold);
                if (range.Last < record.LeagueCount) RxStack(track, record.LeagueCount - range.Last);
                RxFixed(RxLabel(row, $"{range.First}~{range.Last}  ·  {range.Count}경기", 14f, TextColor, true, 1f, true), 130f);
            }
        }

        private void A3Achievements(VisualElement host, AchievementShelf[] shelves)
        {
            var earned = shelves.SelectMany(s => s.Badges).Where(b => A3Layout.Known(b?.Name))
                .Select(b => (b.Name, b.Tier, b.Progress, b.Next)).ToArray();
            var near = shelves.SelectMany(s => s.NearMisses).Where(m => A3Layout.Known(m?.Name) && double.IsFinite(m.Progress))
                .OrderByDescending(m => m.Progress).ToArray();
            if (earned.Length + near.Length == 0) return;
            if (_a3Rec != null)   // recap-draw-v4
            {
                var meters = near.Take(3).Select(m => ((string)null, (string)null, m.Name, m.PercentOfGoal / 100f, 0, m.PercentOfGoal + "%", true))
                    .Concat(earned.Take(4 - Math.Min(3, near.Length)).Select(b => b.Progress is >= 0 and <= 1 && A3Layout.Known(b.Next)
                        ? ((string)null, (string)null, b.Name, (float)b.Progress.Value, 0, b.Next, false)
                        : ((string)null, (string)null, b.Name, -1f, 0, shelves[0].TierLabel(b.Tier) ?? "획득", true))).ToArray();
                A3RecAdd(host, new BoardArt.PageBox { Kind = BoardArt.BoxKind.Meters, Title = "업적 진행", Hint = earned.Length > 0 ? "획득 " + earned.Length + "개" : null, Meters = meters });
                return;
            }
            var card = RxCard(host, "업적 진행", 0f, earned.Length > 0 ? "획득 " + earned.Length + "개" : null);
            int count = 0;
            foreach (var miss in near.Take(3))
            {
                var row = RxLedgerLine(card, count++);
                RxLabel(row, miss.Name, 16f, TextColor, true, 2f);
                RxBar(row, miss.PercentOfGoal / 100f, SeasonGold, 7f);
                RxFixed(RxLabel(row, miss.PercentOfGoal + "%", 14f, SeasonGold, true, 1f, true), 55f);
            }
            foreach (var badge in earned.Take(4 - count))
            {
                var row = RxLedgerLine(card, count++);
                RxLabel(row, badge.Name, 16f, TextColor, true, 2f);
                if (badge.Progress is >= 0 and <= 1 && A3Layout.Known(badge.Next))
                {
                    RxBar(row, (float)badge.Progress.Value, SeasonGold, 7f);
                    RxLabel(row, badge.Next, 14f, DimColor, false, 1.2f, true);
                }
                else RxLabel(row, shelves[0].TierLabel(badge.Tier) ?? "획득", 14f, SeasonGold, true, 1f, true);
            }
        }

        // BoardView is a translated verdict, not a numeric progress field. A bar needs an
        // explicit percentage or a definitive completed status. Keep all other verdicts as text.
        private static float? A3BoardProgress(string status)
        {
            if (!A3Layout.Known(status)) return null;
            var value = status.Trim().ToLowerInvariant();
            if (value is "achieved" or "met" or "달성" or "달성함" or "완료" or "ulaşıldı") return 1f;
            if (!value.EndsWith("%", StringComparison.Ordinal)) return null;
            return float.TryParse(value[..^1].Trim(), NumberStyles.AllowDecimalPoint,
                CultureInfo.InvariantCulture, out float percent) && percent is >= 0f and <= 100f
                ? percent / 100f : null;
        }

        // recap-a3-fit3 (PC check faa9c578: ch6 fan reaction, board goals, news and fan posts cut with '…'):
        // sentences get their own wrapping line under a small heading instead of a narrow table cell.
        private void A3NoteList(VisualElement host, string title, string hint, string detail,
            IEnumerable<(string Head, string Text, string Right)> rows, int limit, Action<VisualElement, int> under = null)
        {
            var data = rows.Where(r => A3Layout.Known(r.Text) || A3Layout.Known(r.Head)).Take(limit).ToArray();
            if (data.Length == 0) return;
            if (_a3Rec != null) { A3RecNotes(host, title, hint, detail, data, under); return; }   // recap-draw-v3
            var card = RxCard(host, null, host.childCount > 0 ? RxGap : 0f);
            var top = RxLine(card, RxRow);
            RxLabel(top, title, 18f, TextColor, true);
            if (A3Layout.Known(hint)) RxLabel(top, hint, 14f, DimColor, false, 1f, true);
            if (detail != null && RxHasDetail(detail)) RxButton(top, "전체 보기", () => RxDetail(detail));
            for (int i = 0; i < data.Length; i++)
            {
                var (head, text, right) = data[i];
                var item = new VisualElement();
                item.style.marginTop = new StyleLength(RxUnit(i == 0 ? 2f : 6f));
                item.style.paddingBottom = new StyleLength(RxUnit(5f));
                if (i < data.Length - 1)
                {
                    item.style.borderBottomWidth = new StyleFloat(RxUnit(1f));
                    item.style.borderBottomColor = new StyleColor(CardBorder);
                }
                card.Add(item);
                if (A3Layout.Known(head) || A3Layout.Known(right))
                {
                    var line = RxLine(item, 22f);
                    RxLabel(line, head ?? "", 14f, DimColor, true, 2f);
                    if (A3Layout.Known(right)) RxLabel(line, right, 14f, SeasonGold, true, 1f, true);
                }
                under?.Invoke(item, i);
                if (!A3Layout.Known(text)) continue;
                string shown = text.Trim();
                if (shown.Length > 110) shown = shown.Substring(0, 108).TrimEnd() + "…";
                var body = RxLabel(RxLine(item, 0f), shown, 15f, TextColor, false);
                body.style.minHeight = new StyleLength(RxUnit(21f));
                if (_wrap) body.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
            }
        }

        private void A3Targets(VisualElement host)
        {
            if (Rx.Data.Unavailable.Contains("objectives")) return;
            var goals = Rx.Data.Objectives.Where(o => o != null && A3Layout.Known(o.Name) && A3Layout.Known(o.BoardView))
                .OrderByDescending(o => o.Competition == Rx.Data.Division).ToArray();
            if (goals.Length == 0) return;
            string Caption(Objective goal)
            {
                string caption = Rx.Strings?.GameText("objective", goal.Name, ("competition", goal.Competition));
                return A3Layout.Known(caption) ? caption : goal.Name;
            }
            string Verdict(string view) => view.Trim().ToLowerInvariant() switch
            {
                "achieved" or "met" or "ulaşıldı" => "달성",
                "on track" or "yolunda" => "순조로움",
                "off track" or "hedefin gerisinde" => "위험",
                "failed" => "미달",
                _ => view.Trim()
            };
            // The goal is the heading; a short verdict sits on its right, FM's board sentence wraps under it.
            A3NoteList(host, "이사회 목표", goals.Length + "개", null, goals.Select(g =>
            {
                string v = Verdict(g.BoardView);
                bool brief = v.Length <= 8;
                return (Caption(g), brief ? null : v, brief ? v : null);
            }), 5, (item, i) =>
            {
                var progress = A3BoardProgress(goals[i].BoardView);
                if (progress.HasValue) RxBar(RxLine(item, 10f), progress.Value, SeasonGold, 6f);
            });
        }

        private void A3CrowdChart(VisualElement host, MatchResult[] home)
        {
            if (home.Length < 2) return;
            var visible = home.TakeLast(A3Columns < 3 ? 10 : 16).ToArray();
            int peak = visible.Max(g => g.Attendance.Value);
            if (_a3Rec != null)   // recap-draw-v3 (the bars' hover lines are not drawn)
            {
                A3RecAdd(host, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Bars, Title = "홈 관중 추이", Hint = visible[0].Date?.ToString("MM.dd") + " ~ " + A3Day(visible[^1].Date),
                    Heights = visible.Select(g => g.Attendance.Value / (float)peak).ToArray(),
                    Foot = "관중 기록 " + visible.Length + "경기", FootRight = "구간 최고  " + peak.ToString("N0") + "명",
                });
                return;
            }
            var card = RxCard(host, "홈 관중 추이", 0f,
                visible[0].Date?.ToString("MM.dd") + " ~ " + A3Day(visible[^1].Date));
            var bars = RxLine(card, 108f);
            foreach (var game in visible)
            {
                int n = game.Attendance.Value;
                var lane = RxStack(bars, 1f, 3f);
                lane.style.height = new StyleLength(RxUnit(100f));
                lane.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd);
                lane.tooltip = NoEmoji(A3Day(game.Date) + "  " + game.Opponent + "  " + n.ToString("N0") + "명");
                var bar = RxLine(lane, Math.Max(1f, n * 100f / peak));
                bar.style.backgroundColor = new StyleColor(n == peak ? SeasonGold : DimColor);
            }
            var scale = RxLine(card, RxRow);
            RxLabel(scale, "관중 기록 " + visible.Length + "경기", 14f, DimColor);
            RxLabel(scale, "구간 최고  " + peak.ToString("N0") + "명", 14f, SeasonGold, true, 1.4f, true);
        }

        private void A3FrontPage(VisualElement host, Newspaper paper)
        {
            if (paper == null || !A3Layout.Known(paper.Headline)) return;
            var body = new[] { paper.Subhead, paper.Lead }.Concat(paper.Body)
                .Where(A3Layout.Known).Distinct().Take(2).ToArray();
            if (body.Length == 0 && !A3Layout.Known(paper.Edition) && !A3Layout.Known(paper.Masthead)) return;
            if (_a3Rec != null)   // recap-draw-v3
            {
                A3RecAdd(host, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Paper, Title = A3Layout.Known(paper.Masthead) ? paper.Masthead : "신문 1면", Hint = paper.Edition,
                    Headline = paper.Headline, Body = body.Select(l => l.Length > 160 ? l.Substring(0, 158).TrimEnd() + "…" : l).ToArray(),
                });
                return;
            }
            var card = RxCard(host, A3Layout.Known(paper.Masthead) ? paper.Masthead : "신문 1면", 0f, paper.Edition);
            RxLine(card, 2f).style.backgroundColor = new StyleColor(SeasonGold);
            // recap-a3-fit5 (PC check: the front page title and text were cut with '…'): both wrap.
            var headline = RxLabel(RxLine(card, 0f), paper.Headline, 18f, TextColor, true);
            headline.style.minHeight = new StyleLength(RxUnit(RxRow + 6f));
            if (_wrap) headline.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
            headline.tooltip = NoEmoji(paper.Headline);
            foreach (var line in body)
            {
                string shown = line.Length > 160 ? line.Substring(0, 158).TrimEnd() + "…" : line;
                var text = RxLabel(RxLine(card, 0f), shown, 15f, DimColor);
                text.style.minHeight = new StyleLength(RxUnit(22f));
                if (_wrap) text.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
                text.tooltip = NoEmoji(line);
            }
        }

        private void A3Club(VisualElement host)
        {
            var d = Rx.Data;
            var blocks = Rx.Doc.Sections.SelectMany(s => s.Blocks).ToArray();
            var supporters = blocks.OfType<FanFeed>().FirstOrDefault();
            string mood = A3Layout.Known(d.Supporters?.Overall) ? d.Supporters.Overall : supporters?.MoodLabel;
            var paper = blocks.OfType<Newspaper>().FirstOrDefault(p => A3Layout.Known(p.Headline));
            var gates = A3OfficialMatches().Where(g => g.Home && g.Attendance > 0).ToArray();
            var dated = gates.Where(g => g.Date.HasValue).OrderBy(g => g.Date).ToArray();
            string count = gates.Length > 0 ? gates.Length + "경기" : null;
            var high = gates.OrderByDescending(g => g.Attendance).FirstOrDefault();
            var low = gates.OrderBy(g => g.Attendance).FirstOrDefault();
            string average = gates.Length > 0 ? gates.Average(g => g.Attendance.Value).ToString("N0") :
                d.HomeCrowd > 0 ? d.HomeCrowd?.ToString("N0") : null;
            A3Stats(host,
                ("홈 평균 관중", average, count ?? "구단 기록"),
                ("최다 관중", high?.Attendance?.ToString("N0"), high?.Opponent),
                ("최소 관중", low?.Attendance?.ToString("N0"), low?.Opponent),
                ("총관중", gates.Length > 0 ? gates.Sum(g => (long)g.Attendance.Value).ToString("N0") : null, count),
                // recap-a3-fit3: FM's long sentences go to the 팬 반응 box, a tile keeps a short verdict only.
                ("팬 분위기", mood?.Length <= 14 ? mood : null, d.Club),
                ("이사회", d.Board?.Overall?.Length <= 14 ? d.Board.Overall : null, "종합 평가"),
                ("시즌권", d.SeasonTicketHolders > 0 ? d.SeasonTicketHolders.Value.ToString("N0") : null, "보유 인원"),
                ("수용 인원", d.StadiumCapacity > 0 ? d.StadiumCapacity.Value.ToString("N0") : null, d.StadiumName));

            // recap-a3-fit2 (2560 PC check: empty areas): related boxes stacked per column so the
            // columns end near each other; four columns on a wide panel, three otherwise.
            Action<VisualElement> reaction = p =>
            {
                var lines = new[] { ("팬 분위기", mood), ("경기", d.Supporters?.Matches), ("선수단", d.Supporters?.Squad),
                    ("이적", d.Supporters?.Transfers), ("구단 운영", d.Supporters?.Vision), ("이사회 종합 평가", d.Board?.Overall) };
                A3NoteList(p, "팬과 이사회 반응", null, "fans",
                    lines.Where(l => A3Layout.Known(l.Item2)).Select(l => (l.Item1, l.Item2, (string)null)), 6);
            };
            // These blocks do not generally carry publication dates. Never backfill one with the
            // report date. The newspaper's edition and the story's real kicker are the only bylines.
            var news = blocks.OfType<Newspaper>().Select(n => new[] { n.Edition, n.Headline, n.Subhead ?? n.Lead })
                .Concat(blocks.OfType<Headlines>().SelectMany(h => h.Stories)
                    .Where(h => h != null).Select(h => new[] { h.Kicker, h.Title, h.Text }))
                .Where(r => A3Layout.Known(r[1]) && (A3Layout.Known(r[0]) || A3Layout.Known(r[2])))
                .GroupBy(r => r[1]).Select(g => g.First()).Take(6).ToArray();
            var gateRows = gates.OrderByDescending(g => g.Date).Where(g => A3Layout.Known(g.Opponent)).Take(A3Rows + 2).ToArray();
            Action<VisualElement> gateTable = p => A3Table(p, "경기별 홈 관중", new[] { "날짜", "상대", "점수", "관중" },
                gateRows.Select(g => new[] { A3Day(g.Date), g.Opponent, A3RecordScore(g), g.Attendance?.ToString("N0") }),
                A3Rows + 2, 2, detail: "fans", weights: new[] { .85f, 1.88f, .8f, 1.16f },
                prefix: (row, i) => A3Badge(row, gateRows[i].Opponent));
            Action<VisualElement> newsTable = p => A3NoteList(p, "신문 기사", null, "story",
                news.Select(r => (r[0], A3Layout.Known(r[2]) && r[2] != r[1] ? r[1] + " — " + r[2] : r[1], (string)null)), 5);
            var posts = supporters?.Posts.Where(p => p != null && A3Layout.Known(p.Text) && A3Layout.Known(p.Nick))
                .Select(p => new[] { p.Nick, p.Text, p.Likes.ToString() });
            var home = Rx.Flow.Home;
            var away = Rx.Flow.Away;
            Action<VisualElement> venues = p => A3Table(p, "홈과 원정", new[] { "리그", "경기", "승", "무", "패", "득", "실", "승점" },
                new[] { (Name: "홈", Team: home), (Name: "원정", Team: away) }
                    .Where(v => v.Team?.Played > 0).Select(v => new[] { v.Name, v.Team.Played.ToString(), v.Team.Won.ToString(),
                        v.Team.Drawn.ToString(), v.Team.Lost.ToString(), v.Team.GoalsFor.ToString(),
                        v.Team.GoalsAgainst.ToString(), v.Team.Points.ToString() }), 2, detail: "league");
            Action<VisualElement> board = p =>
            {
                if (posts != null) A3NoteList(p, "팬 게시판", null, "fans",
                    posts.Select(r => (r[0], r[1], r[2] + " 추천")), Math.Min(5, FanFeed.Shown));
            };
            Action<VisualElement> upcoming = p => A3Table(p, "다가오는 홈 경기", new[] { "날짜", "상대", "대회" },
                d.Upcoming.Where(g => g != null && g.Home && !g.Friendly && A3Layout.Known(g.Opponent))
                    .Select(g => new[] { A3Day(g.Date), g.Opponent, g.Competition }),
                A3Rows, 3, detail: "outlook", weights: new[] { .75f, 1.6f, 1.3f });
            if (A3Columns >= 4)
                A3Grid(host,
                    (1.3f, p => { A3CrowdChart(p, dated); gateTable(p); }),
                    (1f, p => { reaction(p); A3Targets(p); }),
                    (1.15f, p => { A3FrontPage(p, paper); newsTable(p); }),
                    (1.1f, p => { venues(p); board(p); upcoming(p); }));
            else
                A3Grid(host,
                    (1.3f, p => { A3CrowdChart(p, dated); gateTable(p); venues(p); }),
                    (1f, p => { reaction(p); A3Targets(p); upcoming(p); }),
                    (1.15f, p => { A3FrontPage(p, paper); newsTable(p); board(p); }));
        }
    }
}
