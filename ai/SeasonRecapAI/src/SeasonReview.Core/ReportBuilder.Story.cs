using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    // The season as a story: league chart, timeline, player growth and next season's checklist.
    internal sealed partial class ReportBuilder
    {
        /// <summary>Appearances needed in both seasons before a player's ratings are compared.</summary>
        private const int GrowthMinimum = 5;
        /// <summary>Smallest change in average rating shown as growth or decline.</summary>
        private const double GrowthThreshold = 0.05;

        // "8월 12위" style entries of season-details.json (month, then position).
        private static readonly Regex MonthPosition = new Regex(
            @"(?<month>[0-9]{1,2})\s*월\D*?(?<position>[0-9]{1,3})\s*위", RegexOptions.CultureInvariant);

        // papers-full 12. Build a separate set of ordinary report blocks once. The panel,
        // HTML and Markdown all use the same copy, including after an AI refresh.
        internal static List<Block> SeasonPaperSupplement(SeasonData d, Strings s)
        {
            var pages = new List<Block>();
            static bool Known(string text) => !string.IsNullOrWhiteSpace(text) && text.Trim() is not ("?" or "-" or "–");
            static bool Valid(LeagueRecord r) => r != null && r.Played > 0 && r.Won >= 0 && r.Drawn >= 0 && r.Lost >= 0 &&
                (long)r.Won + r.Drawn + r.Lost == r.Played && r.GoalsFor >= r.Won && r.GoalsAgainst >= r.Lost;
            if (d == null || s == null || !Known(d.Club) || !Valid(d.Total) || d.Unavailable.Contains("league") ||
                (d.LeagueFromFixtures && d.Unavailable.Contains("matches"))) return pages;

            bool ko = s.Code == "ko";
            void Page(int n, string title) => pages.Add(new Subheading
            {
                Key = "paper.full." + n, Text = (ko ? n + "면" : "P." + n) + " · " + title
            });
            void Write(string text) => pages.Add(new Paragraph { Text = text });
            void Caption(string text) => pages.Add(new Note { Text = text });

            var t = d.Total;
            string issue = d.SeasonComplete ? (ko ? "시즌 결산" : "Season review") : (ko ? "중간 결산" : "Interim review");
            Page(1, issue + (ko ? " 별책 · 리그 성적" : " supplement · League record"));
            var head = new List<string> { d.Club };
            if (Known(d.Season)) head.Add(d.Season);
            if (Known(d.Division)) head.Add(d.Division);
            if (!d.LeagueFromFixtures)
            {
                if (d.LeaguePosition is int rank && rank > 0 && (d.LeagueSize is not int size || rank <= size))
                    head.Add(s.Ordinal(rank));
                if (d.PointsFromTable is int points)
                    head.Add(ko ? $"승점 {points}점" : $"Points {points}");
            }
            Write(string.Join(" · ", head));
            int diff = t.GoalsFor - t.GoalsAgainst;
            Write(ko ? $"리그 {t.Played}경기에서 {t.Won}승 {t.Drawn}무 {t.Lost}패를 기록했다. {t.GoalsFor}골을 넣고 {t.GoalsAgainst}골을 내줬다. 골득실은 {diff:+0;-0;0}골이다."
                     : $"League record over {t.Played} games • W {t.Won} · D {t.Drawn} · L {t.Lost}. Goals for {t.GoalsFor}, against {t.GoalsAgainst}, difference {diff:+0;-0;0}.");
            Caption(d.LeagueFromFixtures ? (ko ? "리그 경기 결과 집계" : "Compiled from league fixtures")
                                         : (ko ? "리그 순위표 기준" : "Source · League table"));

            // Player-season totals can include cup games. Never divide them by league totals.
            bool players = !d.Unavailable.Contains("players");
            if (players)
            {
                var pair = d.Squad.Where(p => Known(p.Name) && !p.JoinedMidSeason && p.Appearances > 0 && p.Goals > 0)
                    .OrderByDescending(p => p.Goals).Take(3).ToList();
                if (pair.Count >= 2 && pair[0].Goals - pair[1].Goals == 1 &&
                    (pair.Count == 2 || pair[1].Goals > pair[2].Goals) &&
                    !string.Equals(pair[0].Name, pair[1].Name, StringComparison.OrdinalIgnoreCase) &&
                    (pair[0].PersonId == null || pair[0].PersonId != pair[1].PersonId))
                {
                    string Line(PlayerSeason player) => ko ? $"{player.Name} {player.Appearances}경기 {player.Goals}골"
                                                          : $"{player.Name} · {player.Goals} goals in {player.Appearances} games";
                    Write((ko ? "선수단 시즌 기록 · 한 골 차 | " : "Squad season totals · One goal apart | ") +
                        Line(pair[0]) + " / " + Line(pair[1]));
                }
            }
            var mvp = players ? d.PlayerOfTheSeason : null;
            if (mvp != null && Known(mvp.Name) && !mvp.JoinedMidSeason && !mvp.LoanedOut &&
                mvp.Appearances > 0 && mvp.AverageRating is > 0 and <= 10)
            {
                Page(2, ko ? "인물 연재 · 시즌 MVP" : "Player series · Season MVP");
                Write(ko ? $"{mvp.Name}의 평균 평점은 {s.Decimal(mvp.AverageRating)}점이다. 이번 시즌 {mvp.Appearances}경기에 출전했다."
                         : $"{mvp.Name} made {mvp.Appearances} appearances and averaged {s.Decimal(mvp.AverageRating)} across the season.");
                if (mvp.Starts is int starts && starts > 0 && starts < mvp.Appearances)
                    Write(ko ? $"그중 {starts}경기에 선발로 나섰다. 선발과 교체 출전 때의 평점도 비슷했을까?"
                             : $"Starts accounted for {starts} of those appearances. Were the ratings similar off the bench?");
                else
                    Write(ko ? "시즌 평균에 가장 가까운 평점을 받은 경기는 어느 경기였을까?"
                             : "Which match rating came closest to the season average?");
                if (mvp.PersonId is uint id && id > 0 && d.PreviousPlayers != null)
                {
                    var prior = d.PreviousPlayers.Where(p => p != null && p.PersonId == id).Take(2).ToList();
                    if (prior.Count == 1 && prior[0].Appearances > 0 && prior[0].AverageRating is > 0 and <= 10)
                        Caption(ko ? $"지난 시즌 같은 선수의 기록 · {prior[0].Appearances}경기 · 평균 평점 {s.Decimal(prior[0].AverageRating)}"
                                   : $"Same player last season · {prior[0].Appearances} appearances · Average rating {s.Decimal(prior[0].AverageRating)}");
                }
                Caption(ko ? "선수 시즌 기록 · 결산 보고서 선정" : "Player season totals · Report selection");
            }
            else
            {
                Page(2, ko ? "시즌 연재 · 패배를 피한 경기" : "Season series · Games without defeat");
                Write(ko ? $"리그 {t.Played}경기 중 패배를 피한 경기는 몇 번일까? 승리한 {t.Won}경기와 무승부로 끝난 {t.Drawn}경기를 합치면 {t.Won + t.Drawn}경기다."
                         : $"The team avoided defeat in {t.Won + t.Drawn} league games, with {t.Won} wins and {t.Drawn} draws.");
                Caption(ko ? "시즌 누계 · 연속 경기 수와 구분" : "Season totals, independent of streaks");
            }

            Page(3, ko ? "분석 · 경기당 득실과 승률" : "Analysis · Goals per game and win rates");
            var stats = new Facts();
            string Rate(int goals) => $"{goals} / {t.Played} = {s.Decimal((double)goals / t.Played)}";
            stats.Items.Add((ko ? "리그 경기당 득점" : "League goals per game", Rate(t.GoalsFor)));
            stats.Items.Add((ko ? "리그 경기당 실점" : "Conceded per league game", Rate(t.GoalsAgainst)));
            string Wins(LeagueRecord r) => $"{r.Won} / {r.Played}  ·  {s.Decimal(100d * r.Won / r.Played)}%";
            var h = d.Home;
            var a = d.Away;
            if (!d.Unavailable.Contains("matches") && Valid(h) && Valid(a) &&
                (long)h.Played + a.Played == t.Played && (long)h.Won + a.Won == t.Won &&
                (long)h.Drawn + a.Drawn == t.Drawn && (long)h.Lost + a.Lost == t.Lost &&
                (long)h.GoalsFor + a.GoalsFor == t.GoalsFor && (long)h.GoalsAgainst + a.GoalsAgainst == t.GoalsAgainst)
            {
                stats.Items.Add((ko ? "홈 승률" : "Home win rate", Wins(h)));
                stats.Items.Add((ko ? "원정 승률" : "Away win rate", Wins(a)));
                Write(ko ? "홈과 원정 중 어느 쪽에서 더 자주 이겼을까? 각 장소에서 이긴 횟수를 그곳에서 치른 리그 경기 수로 나눴다."
                         : "Where did the team win more often? Each rate uses only the league games at that venue.");
            }
            else
            {
                stats.Items.Add((ko ? "리그 승률" : "League win rate", Wins(t)));
                Write(ko ? "득점과 실점을 같은 경기 수로 나누면 한 경기 평균 몇 골 차이가 날까?"
                         : "How far apart are the scoring and conceding rates across the same league games?");
            }
            pages.Add(stats);
            Caption(ko ? "스튜디오 · 가상 해설  “경기당 평균만으로는 한 경기에 골이 몰렸는지 알 수 없습니다. 다음에는 경기별 점수도 함께 보죠.”"
                       : "Studio · Fictional commentary  “Averages can hide a single high-scoring match. Let’s check the individual scores, too.”");

            if (d.Date is DateTime date && date.Year > 1)
            {
                var ledger = new Table
                {
                    Headers = ko ? new[] { "구분", "날짜", "선수" } : new[] { "Record", "Date", "Player" },
                    Numeric = new[] { false, false, false }, WrapText = true, GrowColumn = 2
                };
                // Only confirmed, dated transactions from this report's season. Dates in the
                // contract column are forward-looking and do not assert a move or renewal.
                string season = d.Season?.Trim();
                if (!d.Unavailable.Contains("transfers") && SeasonEnd.FinalReviewDate(season).HasValue &&
                    SeasonDataBuilder.SeasonStart(season) is DateTime first && first.Year < 9999)
                {
                    DateTime next = first.AddYears(1);
                    void Latest(IEnumerable<TransferDeal> deals, string label)
                    {
                        var group = deals.Where(x => x != null && Known(x.Player) && x.Date is DateTime day &&
                                day.Date >= first && day.Date < next && day.Date <= date.Date)
                            .GroupBy(x => x.Date.Value.Date).OrderByDescending(g => g.Key).FirstOrDefault();
                        if (group == null) return;
                        foreach (var move in group.GroupBy(x => (x.PersonId, x.Player, x.Loan)).Select(g => g.First()))
                            ledger.Rows.Add(new[] { label + (move.Loan ? (ko ? " · 임대" : " · Loan") : ""), s.Date(group.Key), move.Player });
                    }
                    Latest(d.Arrivals, ko ? "최근 합류" : "Latest in");
                    Latest(d.Departures, ko ? "최근 이탈" : "Latest out");
                }
                int moves = ledger.Rows.Count;
                bool nearestOnly = false;
                if (players)
                {
                    bool Borrowed(PlayerSeason p) => p.LoanIn == true || (p.LoanIn == null &&
                        !d.Unavailable.Contains("transfers") && d.Arrivals.Any(x => x != null && x.Loan &&
                            (x.Date == null || x.Date.Value.Date <= date.Date) && (x.PersonId.HasValue && p.PersonId.HasValue
                            ? x.PersonId == p.PersonId : string.Equals(x.Player, p.Name, StringComparison.OrdinalIgnoreCase))));
                    var due = d.Squad.Where(p => Known(p.Name) && !Borrowed(p) &&
                            p.ContractEnd is DateTime end && end.Date >= date.Date && end.Year < 9999)
                        .OrderBy(p => p.ContractEnd).ThenBy(p => p.Name, StringComparer.Ordinal).ToList();
                    if (due.Count > 0)
                    {
                        var nearest = due[0].ContractEnd.Value.Date;
                        nearestOnly = (nearest - date.Date).Days > 365;
                        foreach (var p in due)
                        {
                            var end = p.ContractEnd.Value.Date;
                            if (end != nearest && (end - date.Date).Days > 365) break;
                            ledger.Rows.Add(new[] { ko ? "계약 만료일" : "Contract end", s.Date(end), p.Name });
                        }
                    }
                }
                if (ledger.Rows.Count > 0)
                {
                    Page(4, ko ? "취재 수첩 · 이적과 계약" : "Notebook · Transfers and contracts");
                    pages.Add(ledger);
                    if (nearestOnly)
                        Caption(ko ? $"{s.Date(date)} 기준 확인된 만료일 중 가장 가까운 날짜를 골랐다."
                                   : $"Players with the nearest recorded contract expiry as of {s.Date(date)}.");
                    else if (ledger.Rows.Count > moves)
                        Caption(ko ? $"{s.Date(date)} 기준 365일 이내의 계약 만료일이다. 재계약이나 이탈 여부는 별도로 확인해야 한다."
                                  : $"Contracts due within 365 days of {s.Date(date)}. Renewals and departures need separate confirmation.");
                }
            }

            // No desktop archive, claims about fan reactions, personal notes or prediction history.
            Page(5, ko ? "독자에게 보내는 편지 · 가상 편집부" : "Letter to the reader · Fictional editors");
            Write(ko ? $"독자님, {d.Club}의 이번 리그 {t.Played}경기 중 한 경기만 다시 펼친다면 어느 날을 고르시겠어요?"
                     : $"Dear reader, which of the {t.Played} league games would you revisit with {d.Club}?");
            if (t.Drawn > 0)
                Write(ko ? $"저는 무승부로 끝난 {t.Drawn}경기부터 들춰 보려 합니다. 같은 무승부라도 승리를 놓친 날과 패배를 피한 날의 기분은 다르니까요."
                         : $"I would start with the draws ({t.Drawn}). Missing out on a win and escaping defeat can feel so different.");
            else
                Write(ko ? "저는 점수부터 가리고 그날을 떠올려 보려 합니다. 결과를 잠시 접어 두면 가장 먼저 떠오르는 장면이 달라질까요?"
                         : "I would hide the score for a moment. Would that change which incident came to mind first?");
            Caption(ko ? "독자 토론 · 그 경기를 고른 이유를 한 문장으로 적는다면?" : "For discussion · Why that game, in one sentence?");
            return pages;
        }

        // ── League chart ───────────────────────────────────────────────────

        private void AddSeasonChart(ReportSection section, bool monthly = true)
        {
            var league = _d.Matches.Where(m => m.League && !m.Friendly).ToList();
            if (league.Count < 2) return;

            var positions = PositionsByRound(league);
            int highest = positions.Where(p => p.HasValue).Select(p => p.Value).DefaultIfEmpty(0).Max();
            var chart = new SeasonChart
            {
                Title = _s.Get("chart.title"),
                PositionTitle = _s.Get("chart.position"),
                PointsTitle = _s.Get("chart.points"),
                RoundLabel = _s.Get("chart.round"),
                WinLabel = _s.Get("details.result.W"),
                DrawLabel = _s.Get("details.result.D"),
                LossLabel = _s.Get("details.result.L"),
                CurrentLabel = _s.Format("history.current", ("season", _d.Season ?? "?")),
                Teams = Math.Max(_d.LeagueSize ?? 0, highest),
                Length = league.Count + Math.Max(0, _d.LeagueFixturesRemaining),
            };

            int points = 0;
            for (int i = 0; i < league.Count; i++)
            {
                var m = league[i];
                points += m.Outcome == 'W' ? 3 : m.Outcome == 'D' ? 1 : 0;
                string tooltip = _s.Format("chart.matchtip", ("round", N(i + 1)), ("date", _s.Date(m.Date)),
                    ("opponent", m.Opponent ?? "?"), ("venue", _s.Get(m.Home ? "common.home" : "common.away")),
                    ("score", $"{m.GoalsFor}-{m.GoalsAgainst}"), ("result", _s.Get("details.result." + m.Outcome)));
                if (positions[i] is int position) tooltip += " · " + _s.Ordinal(position);
                chart.Rounds.Add(new ChartRound(i + 1, points, positions[i], m.Outcome, tooltip));
            }

            var known = chart.Rounds.Where(r => r.Position.HasValue).ToList();
            if (known.Count > 0)
            {
                var best = known.OrderBy(r => r.Position.Value).ThenBy(r => r.Round).First();
                var worst = known.OrderByDescending(r => r.Position.Value).ThenBy(r => r.Round).First();
                AddFact(chart.Summary, "chart.best", _s.Format("chart.rank.value",
                    ("position", _s.Ordinal(best.Position.Value)), ("round", N(best.Round))));
                if (worst.Position != best.Position)
                    AddFact(chart.Summary, "chart.worst", _s.Format("chart.rank.value",
                        ("position", _s.Ordinal(worst.Position.Value)), ("round", N(worst.Round))));
            }
            else chart.Caption = _s.Get("chart.nopositions");

            int half = league.Count / 2;
            if (_d.SeasonComplete && half > 0)
            {
            int firstHalfPoints = chart.Rounds[half - 1].Points;
            int secondHalfPoints = chart.Rounds[league.Count - 1].Points - firstHalfPoints;
            AddFact(chart.Summary, "chart.halves", _s.Format("chart.halves.value",
                ("first", _s.Decimal(firstHalfPoints / (double)half)),
                ("second", _s.Decimal(secondHalfPoints / (double)(league.Count - half)))));
            }
            if (known.Count > 0 && known.Count < league.Count)
                chart.Caption = _s.Get("chart.partialpositions");

            AddPastSeasonLines(chart);
            section.Add(chart);
            if (monthly) AddMonthlyTable(section, league, positions);
        }

        /// <summary>
        /// The league position after each league match: the position recorded on the latest game
        /// day before the next league match; after the last match of a completed season, the
        /// final position. Month entries of season-details.json ("8월 12위") fill the last match of
        /// that month when nothing was recorded for it.
        /// </summary>
        private int?[] PositionsByRound(List<MatchResult> league)
        {
            var result = new int?[league.Count];
            var recorded = (_d.PositionHistory ?? new List<PositionPoint>())
                .Where(p => p != null && p.Position > 0).OrderBy(p => p.Date).ToList();
            for (int i = 0; i < league.Count; i++)
            {
                if (league[i].Date is not DateTime played) continue;
                DateTime? next = i + 1 < league.Count ? league[i + 1].Date : (DateTime?)null;
                DateTime until = next ?? played.AddDays(10);
                if (until.Date <= played.Date) until = played.AddDays(1);
                var point = recorded.LastOrDefault(p => p.Date.Date >= played.Date && p.Date.Date < until.Date);
                if (point != null) result[i] = point.Position;
            }

            if (_d.SeasonComplete && _d.LeaguePosition is int final && final > 0)
                result[league.Count - 1] = final;

            foreach (var entry in SeasonDetails.Rows(_d.Details?.LeaguePositionHistory))
            {
                var match = MonthPosition.Match(entry);
                if (!match.Success) continue;
                if (!int.TryParse(match.Groups["month"].Value, NumberStyles.None, CultureInfo.InvariantCulture, out int month)
                    || !int.TryParse(match.Groups["position"].Value, NumberStyles.None, CultureInfo.InvariantCulture, out int position)
                    || month < 1 || month > 12 || position < 1)
                    continue;
                int last = -1;
                for (int i = 0; i < league.Count; i++)
                    if (league[i].Date is DateTime day && day.Month == month) last = i;
                if (last >= 0 && result[last] == null) result[last] = position;
            }
            return result;
        }

        // Shared by the rendered report and the Ctrl+F6 projection.
        internal static (double PerGame, int Level) MonthlyPace(int points, int played)
        {
            double value = played > 0 ? points / (double)played : 0;
            return (value, value >= 2.5 ? 4 : value >= 2.0 ? 3 : value >= 1.5 ? 2 : value >= 1.0 ? 1 : 0);
        }

        internal static List<(int Year, int Month, List<int> Rounds)> SeasonMonths(IReadOnlyList<MatchResult> league)
        {
            var months = new List<(int Year, int Month, List<int> Rounds)>();
            for (int i = 0; i < league.Count; i++)
            {
                if (league[i].Date is not DateTime day) continue;
                if (months.Count == 0 || months[months.Count - 1].Year != day.Year || months[months.Count - 1].Month != day.Month)
                    months.Add((day.Year, day.Month, new List<int>()));
                months[months.Count - 1].Rounds.Add(i);
            }
            return months;
        }

        private void AddMonthlyTable(ReportSection section, List<MatchResult> league, int?[] positions)
        {
            var months = SeasonMonths(league);
            if (months.Count == 0) return;

            section.Add(new Subheading { Text = _s.Get("chart.monthly"), Key = "chart.monthly" });
            var heat = new MonthlyHeatmap
            {
                PointsLabel = _s.Get("league.points"),
                LevelLabels = Enumerable.Range(0, 5).Select(level => _s.Get("heat.level." + level)).ToArray(),
            };
            var table = NewTable(new[] { "chart.month", "league.played", "chart.wdl", "chart.goals", "league.points", "chart.monthend" },
                false, true, true, true, true, true);
            foreach (var month in months)
            {
                var matches = month.Rounds.Select(i => league[i]).ToList();
                int won = matches.Count(m => m.Outcome == 'W');
                int drawn = matches.Count(m => m.Outcome == 'D');
                int lost = matches.Count - won - drawn;
                int? end = month.Rounds.Select(i => positions[i]).LastOrDefault(p => p.HasValue);
                table.Rows.Add(new[]
                {
                    _s.Month(month.Month), N(matches.Count), $"{won}-{drawn}-{lost}",
                    $"{matches.Sum(m => m.GoalsFor)}-{matches.Sum(m => m.GoalsAgainst)}", N(won * 3 + drawn),
                    end is int position ? _s.Ordinal(position) : "-",
                });
                var (perGame, level) = MonthlyPace(won * 3 + drawn, matches.Count);
                heat.Cells.Add(new HeatCell(_s.Month(month.Month), N(matches.Count), N(won * 3 + drawn), $"{won}-{drawn}-{lost}",
                    $"{matches.Sum(m => m.GoalsFor)}-{matches.Sum(m => m.GoalsAgainst)}",
                    _s.Format("heat.pergame", ("value", _s.Decimal(perGame))),
                    end is int finish ? _s.Ordinal(finish) : null, level));
            }
            heat.Table = table;
            section.Add(heat);
            var bestMonth = heat.Cells.Select((cell, i) => (Cell: cell, Rate: (months[i].Rounds.Sum(r => Points(league[r]))) / (double)months[i].Rounds.Count, Count: months[i].Rounds.Count))
                .Where(x => x.Count >= 2).ToList();
            if (bestMonth.Count >= 2)
            {
                var top = bestMonth.OrderByDescending(x => x.Rate).First();
                var low = bestMonth.OrderBy(x => x.Rate).First();
                if (top.Cell != low.Cell)
                    section.Add(new Note { Text = _s.Format("heat.note", ("best", top.Cell.Month), ("bestpoints", top.Cell.Points),
                        ("worst", low.Cell.Month), ("worstpoints", low.Cell.Points)) });
            }
        }

        // ── Timeline ───────────────────────────────────────────────────────

        private ReportSection TimelineSection()
        {
            var section = Section("timeline");
            if (Unavailable(section, "matches")) return section;

            var events = new List<(DateTime Date, int Order, string Title, string Detail, string Tone)>();
            void AddEvent(DateTime? date, string title, string detail, string tone)
            {
                if (date is DateTime day && !string.IsNullOrWhiteSpace(title))
                    events.Add((day, events.Count, title, detail, tone));
            }

            var league = _d.Matches.Where(m => m.League && !m.Friendly).ToList();
            if (league.Count > 0)
            {
                AddEvent(league[0].Date, _s.Get("timeline.opener"), MatchLine(league[0]), "league");
                var last = league[league.Count - 1];
                if (_d.SeasonComplete && league.Count > 1)
                    AddEvent(last.Date, _s.Get("timeline.finale"), _d.LeaguePosition is int final && final > 0
                        ? _s.Format("timeline.finale.detail", ("match", MatchLine(last)), ("position", _s.Ordinal(final)))
                        : MatchLine(last), "league");

                var run = LongestWinningStretch(league);
                if (run.Count >= 3)
                    AddEvent(run[run.Count - 1].Date, _s.Format("timeline.winrun", ("count", _s.Count(run.Count, "match"))),
                        _s.Format("timeline.winrun.detail", ("from", _s.Date(run[0].Date)), ("to", _s.Date(run[run.Count - 1].Date))), "win");

                if (league[0].Date is DateTime opening)
                {
                    var peak = (_d.PositionHistory ?? new List<PositionPoint>())
                        .Where(p => p != null && p.Position > 0 && p.Date.Date >= opening.Date)
                        .OrderBy(p => p.Position).ThenBy(p => p.Date).FirstOrDefault();
                    if (peak != null)
                        AddEvent(peak.Date, _s.Format("timeline.peak", ("position", _s.Ordinal(peak.Position))), null, "league");
                }
            }
            if (_d.BiggestWin != null) AddEvent(_d.BiggestWin.Date, _s.Get("timeline.bigwin"), MatchLine(_d.BiggestWin), "win");
            if (_d.HeaviestDefeat != null) AddEvent(_d.HeaviestDefeat.Date, _s.Get("timeline.bigloss"), MatchLine(_d.HeaviestDefeat), "loss");

            foreach (var cup in _d.Cups.Where(c => c.LastMatch != null && c.Competition != null))
            {
                string name = cup.PlayOff ? _s.Format("cups.playoffs", ("competition", cup.Competition)) : cup.Competition;
                bool won = !cup.PlayOff && _d.ConfirmedTitles.Contains(cup.Competition);
                bool exited = !won && _d.SeasonComplete && (cup.LastMatch.Outcome == 'L' || cup.LastMatch.PenaltyLoss);
                if (won) AddEvent(cup.LastMatch.Date, _s.Format("timeline.title", ("competition", name)), MatchLine(cup.LastMatch), "trophy");
                else if (exited) AddEvent(cup.LastMatch.Date, cup.LastMatch.Stage != null
                        ? _s.Format("timeline.exit.stage", ("competition", name), ("stage", cup.LastMatch.Stage))
                        : _s.Format("timeline.exit", ("competition", name)), MatchLine(cup.LastMatch), "loss");
            }
            if (_d.Division != null && _d.ConfirmedTitles.Contains(_d.Division) && league.Count > 0)
                AddEvent(league[league.Count - 1].Date, _s.Format("timeline.title", ("competition", _d.Division)), null, "trophy");

            foreach (var deal in _d.Arrivals.Where(t => !t.Loan && t.Fee > 0).OrderByDescending(t => t.Fee).Take(3))
                AddEvent(deal.Date, _s.Format("timeline.signing", ("player", deal.Player)),
                    _s.Format("timeline.deal.detail", ("club", deal.OtherClub ?? "?"), ("fee", Cash(deal.Fee))), "transfer");
            foreach (var deal in _d.Departures.Where(t => !t.Loan && t.Fee > 0).OrderByDescending(t => t.Fee).Take(2))
                AddEvent(deal.Date, _s.Format("timeline.sale", ("player", deal.Player)),
                    _s.Format("timeline.deal.detail", ("club", deal.OtherClub ?? "?"), ("fee", Cash(deal.Fee))), "transfer");

            foreach (var injury in _d.Injuries.Where(i => i.ThisSeason && i.Days is int days && days >= 28)
                         .OrderByDescending(i => i.Days).Take(3))
                AddEvent(injury.Date, _s.Format("timeline.injury", ("player", injury.Player ?? "?")),
                    _s.Format("timeline.injury.detail",
                        ("injury", injury.Description == null ? "-" : _s.GameText("injury", injury.Description)),
                        ("days", _s.Count(injury.Days ?? 0, "day"))), "injury");

            var awards = SeasonDetails.Rows(_d.Details?.Awards).Concat(_d.Awards ?? new List<SeasonAward>())
                .Where(a => a != null && !string.IsNullOrWhiteSpace(a.Name) && a.Date.HasValue)
                .GroupBy(a => (a.Name, a.Recipient, a.Date)).Select(group => group.First())
                .OrderBy(a => a.Date).Take(8).ToList();
            foreach (var award in awards) AddEvent(award.Date, award.Name, award.Recipient, "award");

            if (events.Count == 0)
            {
                section.Add(new Paragraph { Text = _s.Get("timeline.none") });
                return section;
            }

            var timeline = new Timeline
            {
                DateHeader = _s.Get("transfers.date"),
                EventHeader = _s.Get("timeline.event"),
                DetailHeader = _s.Get("details.notes"),
            };
            foreach (var item in events.OrderBy(x => x.Date).ThenBy(x => x.Order).Take(30))
                timeline.Entries.Add(new TimelineEntry(
                    _s.Format("timeline.month", ("month", _s.Month(item.Date.Month)), ("year", N(item.Date.Year))),
                    _s.Date(item.Date), item.Title, item.Detail, item.Tone));
            section.Add(timeline);
            return section;
        }

        private static List<MatchResult> LongestWinningStretch(List<MatchResult> league)
        {
            var best = new List<MatchResult>();
            var current = new List<MatchResult>();
            foreach (var m in league)
            {
                if (m.Outcome == 'W')
                {
                    current.Add(m);
                    if (current.Count > best.Count) best = new List<MatchResult>(current);
                }
                else current.Clear();
            }
            return best;
        }

        // ── Player growth ──────────────────────────────────────────────────

        private void AddPlayerGrowth(ReportSection section)
        {
            section.Add(new Subheading { Text = _s.Get("growth.title") });
            if (_d.PreviousPlayers == null || _d.PreviousPlayers.Count == 0)
            {
                section.Add(new Note { Text = _s.Get("growth.nohistory") });
                return;
            }

            var previous = _d.PreviousPlayers.Where(p => p != null).ToList();
            var compared = new List<(PlayerSeason Now, PlayerSnapshot Before, double Change)>();
            foreach (var player in _d.Squad.Where(p => p.Appearances >= GrowthMinimum && p.AverageRating > 0))
            {
                PlayerSnapshot before = null;
                if (player.PersonId is uint id) before = previous.FirstOrDefault(s => s.PersonId == id);
                before ??= previous.FirstOrDefault(s => string.Equals(s.Name, player.Name, StringComparison.OrdinalIgnoreCase)
                    && (s.PersonId == null || player.PersonId == null || s.PersonId == player.PersonId));
                if (before == null || before.Appearances < GrowthMinimum || before.AverageRating <= 0) continue;
                compared.Add((player, before, Math.Round(player.AverageRating - before.AverageRating, 2)));
            }

            var rising = compared.Where(c => c.Change >= GrowthThreshold).OrderByDescending(c => c.Change).Take(4).ToList();
            var falling = compared.Where(c => c.Change <= -GrowthThreshold).OrderBy(c => c.Change).Take(3).ToList();
            if (rising.Count == 0 && falling.Count == 0)
            {
                section.Add(new Note { Text = _s.Format("growth.none", ("min", _s.Count(GrowthMinimum, "appearance"))) });
                return;
            }

            var growth = new PlayerGrowth
            {
                NameLabel = _s.Get("players.name"),
                TrendLabel = _s.Get("growth.trend"),
                AppsLabel = _s.Get("players.apps"),
                ContributionLabel = _s.Get("growth.contrib"),
                RatingLabel = _s.Get("players.rating"),
                ChangeLabel = _s.Get("growth.change"),
            };
            foreach (var c in rising.Concat(falling))
            {
                bool up = c.Change > 0;
                growth.Cards.Add(new GrowthCard(
                    Marked(c.Now),
                    c.Now.Age > 0 ? _s.Format("growth.age", ("age", N(c.Now.Age))) : null,
                    _s.Get(up ? "growth.rising" : "growth.falling"),
                    up,
                    Flow(_s.Decimal(c.Before.AverageRating), _s.Decimal(c.Now.AverageRating)),
                    (up ? "+" : "") + _s.Decimal(c.Change),
                    c.Change,
                    Flow(N(c.Before.Appearances), N(c.Now.Appearances)),
                    Flow(N(c.Before.Goals + c.Before.Assists), N(c.Now.Goals + c.Now.Assists)),
                    _d.Artwork?.Face(c.Now.PersonId)));
            }
            section.Add(growth);
            section.Add(new Note { Text = _s.Format("growth.note", ("min", _s.Count(GrowthMinimum, "appearance"))) });
        }

        private string Flow(string before, string after) => _s.Format("growth.flow", ("before", before), ("after", after));

        // ── Next season ────────────────────────────────────────────────────

        private static readonly (string Key, int From, int To, int Needed)[] NeedLines =
        {
            ("squad.line.gk", 0, 0, 2), ("squad.line.def", 1, 1, 5), ("squad.line.mid", 2, 3, 5), ("squad.line.att", 4, 5, 4),
        };

        // need-spot-v1 (jacob 12-12 업그레이드 찾기 ⑧): one table at the top of 다음 시즌 — per line (골키퍼 · 수비 · 미드필드 · 공격) the
        // signals of the lists below, counted among the men who really play there (주전급 = a third of the matches or more): fewer
        // players than the line needs, contracts ending within a year, and a line that is half 31+. Red when the line is thin or two
        // signals meet, yellow on one, green otherwise; red first. Recap-only users get it without 야고비's scouting. Visible values only.
        private void AddNeedSpots(ReportSection section, List<PlayerSeason> squad, DateTime today)
        {
            if (!squad.Any(p => p.PositionLine is >= 0 and <= 5)) return;
            int regular = Math.Max(3, _d.CompetitiveMatches / 3);
            string Names(List<PlayerSeason> l) => string.Join(", ", l.Take(3).Select(p => p.Name)) + (l.Count > 3 ? " …" : "");
            var rows = new List<(int Rank, string[] Cells, string Tone)>();
            foreach (var line in NeedLines)
            {
                var group = squad.Where(p => p.PositionLine >= line.From && p.PositionLine <= line.To).ToList();
                var core = group.Where(p => p.Appearances >= regular).OrderByDescending(p => p.Minutes).ToList();
                var ending = core.Where(p => p.ContractEnd is DateTime e && e.Date >= today && e.Date < today.AddYears(1)).ToList();
                var old = core.Where(p => p.Age >= 31).ToList();
                bool thin = group.Count < line.Needed;
                var reasons = new List<string>();
                if (thin) reasons.Add(_s.Format("outlook.need.thin", ("count", N(group.Count)), ("needed", N(line.Needed))));
                if (ending.Count > 0) reasons.Add(_s.Format("outlook.need.contract", ("count", N(ending.Count)), ("names", Names(ending))));
                if (core.Count > 0 && old.Count * 2 >= core.Count) reasons.Add(_s.Format("outlook.need.old", ("count", N(old.Count)), ("names", Names(old))));
                int rank = thin || reasons.Count >= 2 ? 0 : reasons.Count == 1 ? 1 : 2;
                rows.Add((rank, new[] { _s.Get(line.Key), _s.Get(rank == 0 ? "outlook.need.red" : rank == 1 ? "outlook.need.yellow" : "outlook.need.green"),
                    reasons.Count == 0 ? _s.Get("outlook.need.none") : string.Join(" · ", reasons) }, rank == 0 ? "urgent" : rank == 1 ? "soon" : "later"));
            }
            section.Add(new Subheading { Text = _s.Get("outlook.need") });
            var table = NewTable(new[] { "squad.line", "outlook.need.verdict", "outlook.need.why" }, false, false, false);
            table.WrapText = true;
            foreach (var r in rows.OrderBy(r => r.Rank))
            {
                table.Rows.Add(r.Cells);
                table.CellTones[(table.Rows.Count - 1, 1)] = r.Tone;
            }
            section.Add(table);
            section.Add(new Note { Text = _s.Format("outlook.need.note", ("min", _s.Count(regular, "match"))) });
        }

        // Paragraphs reach both the short review deck and the full HTML/panel.
        // Count everyone on our books, including reserves who never started.
        private void AddSummerSummary(ReportSection section, List<PlayerSeason> squad)
        {
            if (squad.Count == 0) return;
            bool ko = _s.Code == "ko";
            // Never project from the computer clock. Without a game date a valid
            // season still identifies its closing June, but no earlier cut-off.
            var today = _d.Date?.Date ?? SeasonEnd.FinalReviewDate(_d.Season);
            if (today is not DateTime date || date.Year <= 1 || date.Year == 9999)
            {
                section.Add(new Paragraph { Text = ko ? "7월 잔류 인원 모름 · 기준일 미확인" : "July squad unknown · date missing" });
                section.Add(new Paragraph { Text = ko ? "6월 만료 인원·주급 합계 모름" : "June expiries and weekly wages unknown" });
                return;
            }
            // sp-fix (Fable 12-19 ④): calendar-year leagues (season "2029") turn over on 1 January, not 1 July.
            bool cal = System.Text.RegularExpressions.Regex.IsMatch((_d.Season ?? "").Trim(), @"^\d{4}$");
            var july = cal ? new DateTime(date.Year + 1, 1, 1) : new DateTime(date.Year, 7, 1);
            if (!cal && date > july) july = july.AddYears(1);
            bool Known(PlayerSeason p) => p.ContractEnd is DateTime end && end.Year > 1 && end.Date >= date;
            string CountLine(string label, List<PlayerSeason> players)
            {
                int retained = players.Count(p => Known(p) && p.ContractEnd.Value.Date >= july);
                int uncertain = players.Count(p => !Known(p));
                string after = uncertain > 0 && uncertain == players.Count ? "?" : N(retained);
                return label + " " + N(players.Count) + "→" + after + (uncertain > 0 && uncertain != players.Count ? " (?" + N(uncertain) + ")" : "");
            }
            var counts = NeedLines.Select(line => CountLine(_s.Get(line.Key),
                squad.Where(p => p.PositionLine >= line.From && p.PositionLine <= line.To).ToList())).ToList();
            var other = squad.Where(p => p.PositionLine < 0 || p.PositionLine > 5).ToList();
            if (other.Count > 0) counts.Add(CountLine(ko ? "자리 미확인" : "Unassigned", other));
            var label = cal ? (ko ? $"지금 → {N(july.Year)}년 1월 1일 잔류" : $"Now → 1 January {N(july.Year)}") : ko ? $"지금 → {N(july.Year)}년 7월 1일 잔류" : $"Now → 1 July {N(july.Year)}";
            var unknown = squad.Any(p => !Known(p)) ? (ko ? " · ? 계약 확인 필요" : " · ? check contract") : "";
            section.Add(new Paragraph { Text = label + " · " + string.Join(" · ", counts) + unknown });

            var june = july.AddMonths(-1);
            var ending = squad.Where(p => Known(p) && p.ContractEnd.Value.Date >= june && p.ContractEnd.Value.Date < july).ToList();
            if (!squad.Any(Known))
            {
                section.Add(new Paragraph { Text = ko ? "6월 만료 인원·주급 합계 모름" : "June expiries and weekly wages unknown" });
                return;
            }
            var wages = JuneWeeklyWages(ending);
            var prefix = squad.Any(p => !Known(p)) ? (ko ? "확인된 " : "Confirmed ") : "";
            section.Add(new Paragraph { Text = prefix + (ko
                ? $"{(cal ? "12월" : "6월")} 만료 {N(ending.Count)}명 · 주급 합계 {wages}"
                : $"{(cal ? "December" : "June")} expiries {N(ending.Count)} · Weekly wages {wages}") });
        }

        private ReportSection Outlook()
        {
            var section = Section("outlook");
            if (Unavailable(section, "players")) return section;

            DateTime reference = SeasonEnd.FinalReviewDate(_d.Season) ?? _d.Date?.Date ?? DateTime.Today;

            var loanIns = _d.Arrivals.Where(t => t.Loan).ToList();
            bool SameDealPlayer(TransferDeal deal, PlayerSeason player)
            {
                if (deal.PersonId != null && player.PersonId != null)
                    return deal.PersonId == player.PersonId && (string.IsNullOrWhiteSpace(deal.Player)
                        || string.Equals(deal.Player, player.Name, StringComparison.OrdinalIgnoreCase));
                return !string.IsNullOrWhiteSpace(deal.Player)
                    && string.Equals(deal.Player, player.Name, StringComparison.OrdinalIgnoreCase)
                    && _d.Players.Count(p => string.Equals(deal.Player, p.Name, StringComparison.OrdinalIgnoreCase)) == 1;
            }
            var squad = _d.Squad.Where(p => p.LoanIn != true && !loanIns.Any(deal => SameDealPlayer(deal, p))).ToList();
            // Short dates (2029.06.30) keep the checklist tables on one line.
            string Expiry(PlayerSeason p) => p.ContractEnd is DateTime end
                ? end.ToString("yyyy.MM.dd", CultureInfo.InvariantCulture) : "-";

            AddNeedSpots(section, squad, _d.Date?.Date ?? reference);   // need-spot-v1: the summary first, the lists below
            AddSummerSummary(section, squad);

            // Contracts
            section.Add(new Subheading { Text = _s.Get("outlook.contracts") });
            if (!_d.Players.Any(p => p.ContractEnd.HasValue))
                section.Add(new Note { Text = _s.Get("outlook.nocontracts") });
            else
            {
                // GX05: same loan exclusions as the checklist. Keep unknown dates out of the bins.
                var gxYears = squad.Where(p => p.LoanIn != true && p.ContractEnd.HasValue &&
                        p.ContractEnd.Value.Year > 1 && (!_d.Date.HasValue || p.ContractEnd.Value.Date >= _d.Date.Value.Date))
                    .GroupBy(p => p.ContractEnd.Value.Year).OrderBy(g => g.Key).ToList();
                Table gxTable = null;
                if (gxYears.Count > 0)
                {
                    bool gxKo = _s.Code == "ko";
                    gxTable = new Table
                    {
                        Headers = new[] { gxKo ? "만료 연도" : "Expiry year", gxKo ? "인원" : "Players",
                            _s.Get("players.minutes"), gxKo ? "출전 비중" : "Minutes %" },
                        Numeric = new[] { false, true, true, true }
                    };
                    int gxMinutes = squad.Where(p => p.LoanIn != true).Sum(p => Math.Max(0, p.Minutes));
                    int gxPeak = gxYears.Max(g => g.Count());
                    foreach (var gxYear in gxYears)
                    {
                        int gxPart = gxYear.Sum(p => Math.Max(0, p.Minutes));
                        if (!gxTable.HighlightRow.HasValue && gxYear.Count() == gxPeak)
                            gxTable.HighlightRow = gxTable.Rows.Count;
                        gxTable.Rows.Add(new[] { gxYear.Key.ToString(CultureInfo.InvariantCulture), N(gxYear.Count()),
                            N(gxPart), gxMinutes > 0 ? (100.0 * gxPart / gxMinutes).ToString("0.0", CultureInfo.InvariantCulture) + "%" : "–" });
                    }
                    section.Add(gxTable);
                }
                // Every contract with less than three years left (shown as "2년, 77일" and less), counted
                // from today's game date: under a year red, under two years orange, the rest white.
                DateTime? asOf = _d.Date?.Date ?? SeasonEnd.FinalReviewDate(_d.Season);
                DateTime today = asOf ?? reference;
                var expiring = squad.Where(p => p.LoanIn != true && p.ContractEnd is DateTime end &&
                        end.Date >= today && end.Date < today.AddYears(3))
                    .OrderBy(p => p.ContractEnd).ThenByDescending(p => p.Minutes).ToList();
                if (expiring.Count == 0)
                {
                    // Zero is meaningful only if contracts and a game/season date are available.
                    if (gxTable != null && asOf.HasValue) gxTable.PanelExpiryCounts = new int[3];
                    section.Add(new Note { Text = _s.Get(gxTable == null ? "outlook.nocontracts" : "outlook.contracts.none") });
                }
                else
                {
                    var table = NewTable(new[] { "players.name", "players.age", "players.apps", "players.rating", "outlook.expires", "outlook.remaining" },
                        false, true, true, true, false, false);
                    foreach (var p in expiring)
                    {
                        DateTime endDate = p.ContractEnd.Value.Date;
                        int years = 0;
                        while (years < 10 && today.AddYears(years + 1) <= endDate) years++;
                        int days = (int)(endDate - today.AddYears(years)).TotalDays;
                        string left = years > 0
                            ? _s.Format("outlook.remaining.years", ("years", N(years)), ("days", N(days)))
                            : _s.Format("outlook.remaining.days", ("days", N(days)));
                        table.Rows.Add(new[] { Marked(p), N(p.Age), Apps(p), Rating(p), Expiry(p), left });
                        table.CellTones[(table.Rows.Count - 1, 5)] = years == 0 ? "urgent" : years == 1 ? "soon" : "later";
                    }
                    // Count the same remaining-time cells the checklist displays, before any panel fold.
                    if (asOf.HasValue)
                    {
                        var counts = new int[3];
                        for (int r = 0; r < table.Rows.Count; ++r)
                        {
                            switch (table.CellTones[(r, 5)])
                            {
                                case "urgent": ++counts[0]; break;
                                case "soon": ++counts[1]; break;
                                case "later": ++counts[2]; break;
                            }
                        }
                        (gxTable ?? table).PanelExpiryCounts = counts;
                    }
                    section.Add(table);
                    section.Add(new Note { Text = _s.Get("outlook.remaining.note") });
                }
            }

            // Players coming back from loan
            section.Add(new Subheading { Text = _s.Get("outlook.loanreturns") });
            var returning = _d.Players.Where(p => p.LoanedOut).OrderByDescending(p => p.Appearances)
                .ThenBy(p => p.Name, StringComparer.Ordinal).ToList();
            if (returning.Count == 0) section.Add(new Paragraph { Text = _s.Get("common.none") });
            else
            {
                var table = NewTable(new[] { "players.name", "players.loanclub", "players.age", "players.apps", "players.rating" },
                    false, false, true, true, true);
                foreach (var p in returning)
                    table.Rows.Add(new[] { p.Name, p.LoanClub ?? "-", N(p.Age), Apps(p), Rating(p) });
                section.Add(table);
            }

            // Loan players going back to their clubs
            section.Add(new Subheading { Text = _s.Get("outlook.loanends") });
            if (loanIns.Count == 0) section.Add(new Paragraph { Text = _s.Get("common.none") });
            else
            {
                var table = NewTable(new[] { "players.name", "outlook.parentclub", "players.apps", "players.rating" },
                    false, false, true, true);
                foreach (var deal in loanIns.OrderBy(t => t.Player, StringComparer.Ordinal))
                {
                    var player = _d.Players.FirstOrDefault(p => SameDealPlayer(deal, p));
                    table.Rows.Add(new[] { deal.Player ?? "?", deal.OtherClub ?? "-",
                        player == null ? "-" : Apps(player), player == null ? "-" : Rating(player) });
                }
                section.Add(table);
            }

            // Little playing time
            int fringeLimit = Math.Max(3, _d.CompetitiveMatches / 5);
            section.Add(new Subheading { Text = _s.Get("outlook.fringe") });
            var fringe = squad.Where(p => p.Age >= 22 && p.Appearances < fringeLimit)
                .OrderBy(p => p.Minutes).ThenBy(p => p.Name, StringComparer.Ordinal).Take(10).ToList();
            if (fringe.Count == 0) section.Add(new Paragraph { Text = _s.Get("common.none") });
            else
            {
                var table = NewTable(new[] { "players.name", "players.age", "players.apps", "players.minutes", "outlook.expires" },
                    false, true, true, true, false);
                foreach (var p in fringe)
                    table.Rows.Add(new[] { Marked(p), N(p.Age), Apps(p), N(p.Minutes), Expiry(p) });
                section.Add(table);
                section.Add(new Note { Text = _s.Format("outlook.fringe.note", ("min", _s.Count(fringeLimit, "match"))) });
            }

            // Veterans
            section.Add(new Subheading { Text = _s.Get("outlook.veterans") });
            var veterans = squad.Where(p => p.Age >= 32).OrderByDescending(p => p.Age).ThenByDescending(p => p.Minutes).ToList();
            if (veterans.Count == 0) section.Add(new Paragraph { Text = _s.Get("common.none") });
            else
            {
                var table = NewTable(new[] { "players.name", "players.age", "players.apps", "players.rating", "outlook.expires" },
                    false, true, true, true, false);
                foreach (var p in veterans)
                    table.Rows.Add(new[] { Marked(p), N(p.Age), Apps(p), Rating(p), Expiry(p) });
                section.Add(table);
            }

            AddSquadProfile(section);
            AddGenerationMap(section);
            section.Add(new Note { Text = _s.Get("outlook.note") });
            return section;
        }
    }
}
