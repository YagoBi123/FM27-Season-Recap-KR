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

        // need-spot-v1 (jacob 12-12 업그레이드 찾기 ⑧): one table at the top of 다음 시즌 — per line (골키퍼 · 수비 · 미드필드 · 공격) the
        // signals of the lists below, counted among the men who really play there (주전급 = a third of the matches or more): fewer
        // players than the line needs, contracts ending within a year, and a line that is half 31+. Red when the line is thin or two
        // signals meet, yellow on one, green otherwise; red first. Recap-only users get it without 야고비's scouting. Visible values only.
        private void AddNeedSpots(ReportSection section, List<PlayerSeason> squad, DateTime today)
        {
            if (!squad.Any(p => p.PositionLine >= 0)) return;
            var lines = new (string Key, int From, int To, int Needed)[]
            {
                ("squad.line.gk", 0, 0, 2), ("squad.line.def", 1, 1, 5), ("squad.line.mid", 2, 3, 5), ("squad.line.att", 4, 5, 4),
            };
            int regular = Math.Max(3, _d.CompetitiveMatches / 3);
            string Names(List<PlayerSeason> l) => string.Join(", ", l.Take(3).Select(p => p.Name)) + (l.Count > 3 ? " …" : "");
            var rows = new List<(int Rank, string[] Cells, string Tone)>();
            foreach (var line in lines)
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

        private ReportSection Outlook()
        {
            var section = Section("outlook");
            if (Unavailable(section, "players")) return section;

            DateTime reference = SeasonEnd.FinalReviewDate(_d.Season) ?? _d.Date?.Date ?? DateTime.Today;

            var loanIns = _d.Arrivals.Where(t => t.Loan).ToList();
            bool SameDealPlayer(TransferDeal deal, PlayerSeason player) =>
                (deal.PersonId != null && player.PersonId != null && deal.PersonId == player.PersonId)
                || string.Equals(deal.Player, player.Name, StringComparison.OrdinalIgnoreCase);
            var squad = _d.Squad.Where(p => !loanIns.Any(deal => SameDealPlayer(deal, p))).ToList();
            // Short dates (2029.06.30) keep the checklist tables on one line.
            string Expiry(PlayerSeason p) => p.ContractEnd is DateTime end
                ? end.ToString("yyyy.MM.dd", CultureInfo.InvariantCulture) : "-";

            AddNeedSpots(section, squad, _d.Date?.Date ?? reference);   // need-spot-v1: the summary first, the lists below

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
