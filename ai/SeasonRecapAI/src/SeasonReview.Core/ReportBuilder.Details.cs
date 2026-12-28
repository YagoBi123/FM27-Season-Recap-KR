using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    internal sealed partial class ReportBuilder
    {
        private void AddTrophies(ReportSection section)
        {
            var trophies = new TrophyShelf
            {
                Title = _s.Get("details.trophies"),
                EmptyMessage = _s.Get("details.notrophies"),
                WinnerLabel = _s.Get("details.winner"),
            };
            var supplemental = SeasonDetails.Rows(_d.Details?.Competitions).Where(c => c.WonTitle).Select(c => c.Name);
            trophies.Competitions.AddRange(_d.ConfirmedTitles.Concat(supplemental)
                .Where(name => !string.IsNullOrWhiteSpace(name)).Distinct(StringComparer.OrdinalIgnoreCase)
                .OrderByDescending(name => string.Equals(name, _d.Division, StringComparison.OrdinalIgnoreCase)));
            // motta-cover-v1: what was played for and not (yet) won sits beside the won ones as a grey trophy.
            try
            {
                bool Won(string name) => trophies.Competitions.Contains(name, StringComparer.OrdinalIgnoreCase);
                string open = _d.SeasonComplete ? null : _s.Get("cover.trophy.open");
                if (!string.IsNullOrWhiteSpace(_d.Division) && !Won(_d.Division))
                {
                    string note = _d.LeaguePosition is int at ? _s.Ordinal(at) : null;
                    if (open != null) note = note == null ? open : note + " · " + open;
                    trophies.Entered.Add((_d.Division, note ?? ""));
                }
                foreach (var cup in _d.Cups.Where(c => !c.PlayOff && !string.IsNullOrWhiteSpace(c.Competition) && !Won(c.Competition)))
                {
                    if (trophies.Entered.Any(e => string.Equals(e.Name, cup.Competition, StringComparison.OrdinalIgnoreCase))) continue;
                    string note = null;
                    try { note = CupOutcome(cup); } catch (Exception) { /* the stage is an extra */ }
                    trophies.Entered.Add((cup.Competition, note ?? open ?? ""));
                }
                if (trophies.Entered.Count > 0) trophies.EnteredTitle = _s.Get(_d.SeasonComplete ? "cover.trophy.missed" : "cover.trophy.chasing");
            }
            catch (Exception) { trophies.Entered.Clear(); }
            section.Add(trophies);
        }

        private void AddCompetitionDetails(ReportSection section)
        {
            var details = SeasonDetails.Rows(_d.Details?.Competitions).Where(c => !string.IsNullOrWhiteSpace(c.Name)).ToArray();
            var usedNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (var competition in details)
            {
                if (!usedNames.Add(competition.Name)) continue;
                bool winner = competition.WonTitle || _d.ConfirmedTitles.Contains(competition.Name);
                var card = new CompetitionCard
                {
                    Name = competition.Name,
                    Winner = winner,
                    Outcome = competition.Outcome ?? (winner ? _s.Get("details.winner") : null),
                };
                var facts = card.Facts;
                AddFact(facts, "details.expectation", competition.Expectation);
                AddFact(facts, "details.enddate", competition.EndDate == null ? null : _s.Date(competition.EndDate));
                AddFact(facts, "details.final", competition.FinalResult);
                AddFact(facts, "details.goals", competition.TopScorer);
                AddFact(facts, "details.assists", competition.TopAssist);
                AddFact(facts, "details.rating", competition.TopRating);
                AddFact(facts, "details.teamstats", competition.TeamStats);
                AddFact(facts, "details.playerratings", competition.PlayerRatings);
                AddFact(facts, "details.rules", competition.Rules);
                section.Add(card);
            }
            if (_d.Division != null && _d.LeaguePosition is int position && usedNames.Add(_d.Division))
            {
                var card = GameCard(_d.Division);
                card.Outcome ??= _s.Ordinal(position);
                section.Add(card);
            }
            foreach (var cup in _d.Cups.Where(c => !c.PlayOff && usedNames.Add(c.Competition)))
            {
                var card = GameCard(cup.Competition);
                try { card.Outcome ??= CupOutcome(cup); } catch (Exception) { /* the stage is an extra */ }
                if (cup.LastMatch != null) AddFact(card.Facts, "cups.last", MatchLine(cup.LastMatch));
                if (cup.NextMatch != null) AddFact(card.Facts, "cups.next", MatchPreview(cup.NextMatch));
                section.Add(card);
            }
            foreach (var title in _d.ConfirmedTitles.Where(usedNames.Add)) section.Add(GameCard(title));

            CompetitionCard GameCard(string name)
            {
                bool winner = _d.ConfirmedTitles.Contains(name);
                return new CompetitionCard { Name = name, Winner = winner, Outcome = winner ? _s.Get("details.winner") : null };
            }
        }

        // ── Cup runs: where it ended (or where it stands) ───────────────────

        private static bool StageHas(string stage, params string[] words) =>
            stage != null && words.Any(w => stage.IndexOf(w, StringComparison.OrdinalIgnoreCase) >= 0);

        /// <summary>A final, but not a semi- or quarter-final.</summary>
        internal static bool IsFinalStage(string stage) =>
            stage != null && !StageHas(stage, "준결승", "semi", "quarter", "yarı", "çeyrek", "8강", "4강", "16강")
            && (stage.Trim() == "결승" || StageHas(stage, "결승전", "final"));

        /// <summary>A group or league phase: losing its last game does not mean going out.</summary>
        internal static bool IsGroupStage(string stage) =>
            StageHas(stage, "조별", "그룹", "리그 페이즈", "리그 스테이지", "group", "grup", "league phase", "league stage", "lig aşaması");

        /// <summary>
        /// "8강 진출", "4강 탈락", "준우승", "조별리그 탈락"… from the game's stage names; null when
        /// it cannot be told (no stage names, or a pause between rounds that could go either way).
        /// </summary>
        private string CupOutcome(CupRun cup)
        {
            var last = cup.LastMatch;
            if (cup.NextMatch != null)
                return cup.NextMatch.Stage != null ? _s.Format("cup.stage.next", ("stage", cup.NextMatch.Stage)) : _s.Get("cup.alive");
            if (last == null) return null;
            string stage = last.Stage;
            bool lostTie = last.SecondLeg
                ? last.AggregateFor is int forTotal && last.AggregateAgainst is int againstTotal
                    && (forTotal < againstTotal || forTotal == againstTotal && last.PenaltyLoss)
                : last.Outcome == 'L' || last.PenaltyLoss;
            bool decided = _d.SeasonComplete || lostTie && !IsGroupStage(stage);
            if (stage == null) return _d.SeasonComplete ? _s.Get("cup.out") : null;
            if (decided) return IsFinalStage(stage) ? _s.Get("cup.runnerup") : _s.Format("cup.stage.out", ("stage", stage));
            return _s.Format("cup.stage.reached", ("stage", stage));
        }

        private string MatchPreview(MatchResult m) =>
            (m.Date is DateTime day ? _s.Date(day) + " · " : "") + _s.Get(m.Home ? "common.home" : "common.away") + " · " + (m.Opponent ?? "?")
            + (m.Stage != null ? " (" + m.Stage + ")" : "");

        private void AddStandings(ReportSection section)
        {
            var form = _d.Matches.Where(m => m.League).OrderBy(m => m.Date).TakeLast(5)
                .Select(m => _s.Get("details.result." + m.Outcome)).ToArray();
            var history = SeasonDetails.Rows(_d.Details?.LeaguePositionHistory).Where(s => !string.IsNullOrWhiteSpace(s)).ToArray();
            var facts = new Facts();
            if (form.Length > 0) AddFact(facts, "details.recentform", string.Join(" · ", form));
            if (history.Length > 0) AddFact(facts, "details.positionhistory", string.Join(" → ", history));
            if (facts.Items.Count > 0) section.Add(facts);
            AddStandingsTable(section);
            AddRecords(section, "details.adjustments", _d.Details?.LeagueAdjustments);
        }

        /// <summary>The full league table with crests, zones and the club highlighted.</summary>
        private void AddStandingsTable(ReportSection section, string headingKey = null)
        {
            if (_d.Standings.Count > 0)
            {
                section.Add(new Subheading { Text = _s.Get("details.standings"), Key = headingKey });
                var table = NewTable(new[] { "tile.position", "details.team", "league.played", "league.won",
                    "league.drawn", "league.lost", "details.goaldifference", "league.points" },
                    false, false, true, true, true, true, true, true);
                bool guessedZones = false;
                var ordered = _d.Standings.OrderBy(row => row.Position ?? int.MaxValue).ToList();
                table.PanelLeague = PanelStandings.From(_d, _s, ordered);
                table.HighlightRow = table.PanelLeague?.Club;
                foreach (var row in ordered)
                {
                    var rec = row.Record;
                    bool us = table.HighlightRow == table.Rows.Count;
                    table.Rows.Add(new[] { row.Position is int pos ? _s.Ordinal(pos) : "-", row.Team, DisplayCount(rec?.Played),
                        DisplayCount(rec?.Won), DisplayCount(rec?.Drawn), DisplayCount(rec?.Lost),
                        DisplayCount(rec?.GoalsFor - rec?.GoalsAgainst),
                        DisplayCount(row.Points ?? (us ? _d.PointsFromTable : null)) });
                    uint? teamId = row.Team != null && _d.TeamIds.TryGetValue(row.Team, out var known) ? (uint?)known : null;
                    table.IllustrateLastRow(1, _d.Artwork?.ClubLogo(teamId));
                    // The game's fate first; otherwise the usual places of the league (marked as expected in the note).
                    if (row.Team != null && _d.TeamZones.TryGetValue(row.Team, out var zone)) table.RowZones[table.Rows.Count - 1] = zone;
                    else if (row.Position is int place && LeagueRules.Zone(_d.Division, _d.Standings.Count, place) is string expected)
                    {
                        table.RowZones[table.Rows.Count - 1] = expected;
                        guessedZones = true;
                    }
                }
                section.Add(table);
                var zones = table.RowZones.Values.Distinct().ToList();
                if (zones.Count > 0)
                {
                    string legend = string.Join("  ·  ", new[] { "champion", "europe", "europe2", "europe3", "up", "playoff", "down" }
                        .Where(zones.Contains).Select(z => _s.Get("zone." + z)));
                    if (guessedZones) legend += "  " + _s.Get("zone.expected");
                    section.Add(new Note { Text = legend });
                }
            }
            else section.Add(new Note { Text = _s.Code == "ko" ? "리그 순위표 기록이 없습니다." : "League standings unavailable." });
        }

        private bool AddTacticalLineup(ReportSection section)
        {
            var lineup = _d.MatchLineup ?? _d.Details?.Lineup;
            var players = SeasonDetails.Rows(lineup?.Players).Where(p => !string.IsNullOrWhiteSpace(p.Name)).Take(11).ToArray();
            if (players.Length == 0) return false;

            var facts = new Facts();
            AddFact(facts, "details.formation", lineup.ShownFormation);
            // rc-shape-v1: what the shape became with and without the ball (FM's count of minutes), e.g. 4-2-3-1 → 3-2-5 / 4-4-2
            foreach (var (key, sh) in new[] { ("details.shapeip", _d.ShapeInPossession), ("details.shapeoop", _d.ShapeOutOfPossession) })
                if (sh is { } v && !string.IsNullOrWhiteSpace(v.Shape))
                    AddFact(facts, key, v.Share is double p ? _s.Format("details.shapeshare", ("shape", v.Shape), ("pct", N((int)p))) : v.Shape);
            // tsc-v1: the 야고비 window's ranking of the saved tactics (by the name saved in FM), when it sent one for this season
            if (TacticBook.Find(_d.Club, _d.Season) is { } tb)
            {
                string line = _s.Format("details.tacticbookline", ("name", tb.Name), ("games", N(tb.Games)), ("ppg", (tb.Ppg ?? 0).ToString("0.00", System.Globalization.CultureInfo.InvariantCulture)));
                if (tb.Score is int sc) line += " · " + _s.Format("details.tacticbookscore", ("score", N(sc)));
                AddFact(facts, "details.tacticbook", line);
                if (!string.IsNullOrWhiteSpace(tb.Best) && tb.Count > 1)
                    AddFact(facts, "details.tacticbest", _s.Format("details.tacticbestline", ("name", tb.Best), ("count", N(tb.Count))));
            }
            if (lineup.MatchesWithLineup > 0)
                AddFact(facts, "lineup.formationusage", _s.Format("lineup.formationcount",
                    ("count", N(lineup.MatchesInFormation)), ("sample", N(lineup.MatchesWithLineup))));
            AddFact(facts, "details.tactic", lineup.Tactic);
            if (facts.Items.Count > 0) section.Add(facts);
            // best11-only-v1 (jacob 12-12 "그냥 시즌 베스트11만나오게하는게좋을듯 그래야 더 크고"): one big pitch — the season's
            // best XI when there is one, the most-started XI only as the fallback.
            if (lineup.HasCompletePitch && BestEleven(lineup) is Pitch best) section.Add(best);
            else if (lineup.HasCompletePitch)
            {
                var pitch = new Pitch { Caption = _s.Get("details.pitch") };
                foreach (var line in players.GroupBy(p => p.Line).OrderByDescending(g => g.Key))
                {
                    var ordered = line.ToArray();
                    bool sidesKnown = lineup.MatchesWithLineup > 0 &&
                        ordered.Select(p => p.IndexAcrossPitch).Distinct().Count() == ordered.Length;
                    pitch.Lines.Add(ordered.Select((p, i) => new PitchPlayer(p.Name, LineupRating(p),
                        sidesKnown ? 50 + p.IndexAcrossPitch * 19 : 100f * (i + 0.5f) / ordered.Length,
                        Portrait(p.Name, p.PersonId), ShirtNumber(p.PersonId, p.Name), p.Goals ?? 0, p.Assists ?? 0, p.Position)).ToArray());
                }
                section.Add(pitch);
            }
            // The substitute column only when the game gave it for someone.
            bool subs = players.Any(p => p.SubstituteAppearances != null);
            var table = subs
                ? NewTable(new[] { "players.name", "details.position", "lineup.startcount", "details.subapps",
                    "players.goals", "players.assistsshort", "players.rating" }, false, false, true, true, true, true, true)
                : NewTable(new[] { "players.name", "details.position", "lineup.startcount",
                    "players.goals", "players.assistsshort", "players.rating" }, false, false, true, true, true, true);
            foreach (var p in players)
            {
                table.Rows.Add(subs
                    ? new[] { p.Name, p.Position ?? "-", DisplayCount(p.Starts), DisplayCount(p.SubstituteAppearances),
                        DisplayCount(p.Goals), DisplayCount(p.Assists), LineupRating(p) ?? "-" }
                    : new[] { p.Name, p.Position ?? "-", DisplayCount(p.Starts),
                        DisplayCount(p.Goals), DisplayCount(p.Assists), LineupRating(p) ?? "-" });
                table.IllustrateLastRow(0, Portrait(p.Name, p.PersonId));
            }
            section.Add(table);
            return true;
        }

        /// <summary>The player's shirt number as text, or null when the game does not give it.</summary>
        private string ShirtNumber(uint? id, string name)
        {
            var player = id != null ? _d.Players.FirstOrDefault(p => p.PersonId == id) : null;
            player ??= _d.Players.FirstOrDefault(p => p.Name == name);
            return player?.SquadNumber is int number ? N(number) : null;
        }

        private string LineupRating(LineupPlayer player) =>
            player.Rating is double rating && rating > 0 ? _s.Decimal(rating) : null;

        private ArtworkImage Portrait(string name, uint? id)
            => _d.Artwork?.Face(id ?? _d.PlayerId(name));

        // coffer-v1 (6.2 💷 구단 금고, recap too): the balance at each month's end (FM's own balance graph) and how much it moved,
        // the ordinary month (median, months without a transfer fee) and wages against income without transfer money.
        private void AddMonthlyBalance(ReportSection section)
        {
            var start = _d.BalanceStartDate;
            var pts = _d.BalanceHistory.Where(p => double.IsFinite(p.Value)).OrderBy(p => p.Date).ToList();
            if (pts.Count < 2) return;
            var months = pts.GroupBy(p => (p.Date.Year, p.Date.Month)).Select(g => (g.Key.Year, g.Key.Month, Value: g.Last().Value)).ToList();
            double? prev = null; var rows = new List<(int Year, int Month, double Value, double Change)>();
            foreach (var m in months)
            {
                bool inSeason = start == null || new DateTime(m.Year, m.Month, 1) >= new DateTime(start.Value.Year, start.Value.Month, 1);
                double? basis = prev ?? (inSeason && _d.BalanceStart is double bs ? bs : (double?)null);
                if (inSeason && basis is double b) rows.Add((m.Year, m.Month, m.Value, m.Value - b));
                prev = m.Value;
            }
            if (rows.Count < 2) return;
            section.Add(new Subheading { Text = _s.Get("finances.monthly.title") });
            var table = NewTable(new[] { "chart.month", "finances.monthly.balance", "finances.monthly.change" }, false, true, true);
            foreach (var r in rows.TakeLast(12))
            {
                table.Rows.Add(new[] { _s.Month(r.Month), Money(r.Value), PlusMinus(r.Change) });
                table.Effects.Add(r.Change);
            }
            section.Add(table);
            var deals = new HashSet<(int, int)>(_d.Arrivals.Concat(_d.Departures).Where(t => !t.Loan && t.Fee > 0 && t.Date.HasValue).Select(t => (t.Date.Value.Year, t.Date.Value.Month)));
            var plain = rows.Where(r => !deals.Contains((r.Year, r.Month))).Select(r => r.Change).OrderBy(v => v).ToList();
            if (plain.Count < 2) plain = rows.Select(r => r.Change).OrderBy(v => v).ToList();
            double typical = plain.Count % 2 == 1 ? plain[plain.Count / 2] : (plain[plain.Count / 2 - 1] + plain[plain.Count / 2]) / 2;
            string ratio = "";
            if (_d.WeeklyWages is double w && w > 0 && _d.Income is double inc && start != null && (_d.Date ?? pts[pts.Count - 1].Date) is DateTime endDay)
            {
                double ordinary = _d.IncomeBreakdown.Count > 0
                    ? _d.IncomeBreakdown.Where(r => r.Amount is double a && double.IsFinite(a) && a > 0 && !IsTransferMoney(r.Name)).Sum(r => r.Amount.Value)
                    : inc;
                double days = (endDay - start.Value).TotalDays;
                if (ordinary > 0 && days >= 90) ratio = _s.Format("finances.monthly.ratio", ("pct", N((int)Math.Round(w * 52 / (ordinary / days * 365) * 100))));
            }
            section.Add(new Note { Text = _s.Format("finances.monthly.note", ("typical", PlusMinus(typical)), ("ratio", ratio)) });
        }

        private static bool IsTransferMoney(string name) =>
            name != null && System.Text.RegularExpressions.Regex.IsMatch(name, "transfer|player sale|sell[- ]?on|loan fee|이적|선수 판매|셀온|임대료", System.Text.RegularExpressions.RegexOptions.IgnoreCase);

        private void AddFinancialDrivers(ReportSection section)
        {
            var finance = _d.Details?.Finances;
            var previousIncome = finance?.PreviousIncomeByCategory ?? _d.PreviousIncomeByCategory;
            var previousExpenditure = finance?.PreviousExpenditureByCategory ?? _d.PreviousExpenditureByCategory;
            var drivers = ComparableCategories(_d.IncomeBreakdown, previousIncome, 1)
                .Concat(ComparableCategories(_d.ExpenditureBreakdown, previousExpenditure, -1))
                .OrderByDescending(c => c.Effect).ToArray();
            section.Add(new Subheading { Text = _s.Get("details.drivers") });
            if (drivers.Length == 0)
            {
                section.Add(new Note { Text = _s.Get("details.nodrivers") });
                return;
            }
            var table = NewTable(new[] { "details.item", "details.previous", "details.current", "details.effect" }, false, true, true, true);
            foreach (var row in drivers)
            {
                table.Rows.Add(new[] { row.Name, Money(row.Previous), Money(row.Current), PlusMinus(row.Effect) });
                table.Effects.Add(row.Effect);
            }
            section.Add(table);
            section.Add(new Note { Text = _s.Get("details.driversnote") });
        }

        private static IEnumerable<(string Name, double Previous, double Current, double Effect)> ComparableCategories(
            List<(string Name, double? Amount, string Display)> current, Dictionary<string, double> previous, int direction)
        {
            if (previous == null) yield break;
            foreach (var row in current)
            {
                if (row.Name == null || row.Amount is not double amount || !previous.TryGetValue(row.Name, out var old)) continue;
                amount = Math.Abs(amount);
                old = Math.Abs(old);
                if (amount != old) yield return (row.Name, old, amount, direction * (amount - old));
            }
        }

        private void AddFinanceDetails(ReportSection section, FinancialDetails finance)
        {
            var reputation = new Facts();
            AddFact(reputation, "details.reputationprevious", finance?.PreviousReputation);
            AddFact(reputation, "details.reputationcurrent", finance?.Reputation);
            if (reputation.Items.Count > 0)
            {
                section.Add(new Subheading { Text = _s.Get("details.reputation") });
                section.Add(reputation);
            }
            AddRecords(section, "details.sponsorship", finance?.Sponsors);
            if (finance?.Merchandise is not { } merchandise) return;
            var facts = new Facts();
            if (merchandise.Revenue != null) AddFact(facts, "details.merchrevenue", Money(merchandise.Revenue));
            if (merchandise.OverseasRevenue != null) AddFact(facts, "details.merchforeign", Money(merchandise.OverseasRevenue));
            if (merchandise.ShirtsSold is int count) AddFact(facts, "details.shirts", N(count));
            if (facts.Items.Count > 0)
            {
                section.Add(new Subheading { Text = _s.Get("details.merchandise"), Key = "details.merchandise" });
                section.Add(facts);
            }
            AddRecords(section, "details.shirtleaders", merchandise.BestSellingShirts);
        }

        private ReportSection AwardsAndRecords()
        {
            var section = Section("awards");
            AddMvp(section);
            if (_d.Details?.Manager is { } manager)
            {
                var facts = new Facts();
                AddFact(facts, "details.managername", manager.Name);
                AddFact(facts, "details.nationality", manager.Nationality);
                AddFact(facts, "details.birthdate", manager.BirthDate == null ? null : _s.Date(manager.BirthDate));
                if (manager.BirthDate is DateTime birth && _d.Date is DateTime reportDate && birth <= reportDate)
                {
                    int age = reportDate.Year - birth.Year;
                    if (birth.AddYears(age) > reportDate) age--;
                    AddFact(facts, "details.age", _s.Format("details.agevalue", ("age", N(age))));
                }
                AddFact(facts, "details.playingcareer", manager.PlayingCareer);
                if (facts.Items.Count > 0)
                {
                    section.Add(new Subheading { Text = _s.Get("details.manager") });
                    section.Add(facts);
                }
            }
            var awards = SeasonDetails.Rows(_d.Details?.Awards).Concat(_d.Awards)
                .Where(a => !string.IsNullOrWhiteSpace(a.Name))
                .GroupBy(a => (a.Name, a.Recipient, a.Date)).Select(group => group.First()).ToArray();
            if (awards.Length > 0)
            {
                foreach (var group in awards.GroupBy(a => a.Category ?? "").OrderBy(g => g.Key))
                {
                    var title = group.Key.StartsWith("details.awards.", StringComparison.Ordinal) ? _s.Get(group.Key) : group.Key;
                    section.Add(new Subheading { Text = string.IsNullOrWhiteSpace(title) ? _s.Get("details.awards") : title });
                    var table = NewTable(new[] { "details.award", "details.recipient", "transfers.date", "details.notes" });
                    foreach (var a in group.OrderBy(a => a.Date))
                        table.Rows.Add(new[] { a.Name, a.Recipient ?? "-", a.Date == null ? "-" : _s.Date(a.Date), a.Detail ?? "-" });
                    section.Add(table);
                }
            }
            else section.Add(new Note { Text = _s.Get("details.noawards") });

            var leaders = SeasonDetails.Rows(_d.Details?.SeasonLeaders).Where(r => !string.IsNullOrWhiteSpace(r.Name)).ToList();
            if (leaders.Count == 0)
            {
                var played = _d.Squad.Where(p => p.Appearances > 0).ToArray();
                AddLeader("details.goals", played.OrderByDescending(p => p.Goals).ThenBy(p => p.Appearances)
                    .FirstOrDefault(p => p.Goals > 0), p => _s.Count(p.Goals, "goal"));
                AddLeader("details.assists", played.OrderByDescending(p => p.Assists).ThenBy(p => p.Appearances)
                    .FirstOrDefault(p => p.Assists > 0), p => _s.Count(p.Assists, "assist"));
            }
            AddRecords(section, "details.seasonleaders", leaders);
            AddRecords(section, "details.clubrecords", _d.Details?.Records);
            Safe(() => AddMomCollection(section));   // fj-mom-recap-v1
            Safe(() => AddMilestones(section));
            return section;

            void AddLeader(string key, PlayerSeason player, Func<PlayerSeason, string> value)
            {
                if (player == null) return;
                leaders.Add(new NamedRecord { Name = _s.Get(key), Holder = Marked(player), Value = value(player) });
            }
        }

        /// <summary>fj-mom-recap-v1 (FMJH 득점 패널·MOM 대신, jacob 12-12): how often each of our players was the game's player of
        /// the match this season (competitive matches), top five, from the fixture list the recap already reads.</summary>
        private void AddMomCollection(ReportSection section)
        {
            // fj-mom-recap-v2 (PC 221 Venezia: the block didn't show): FM's MOM name may differ from the squad's spelling (accents, case,
            // 'G. Simeone'), so match on a folded name, then on a surname that only one of our players has
            var squad = _d.Squad.Where(p => !string.IsNullOrWhiteSpace(p.Name)).ToList();
            var byName = squad.GroupBy(p => MomFold(p.Name)).ToDictionary(g => g.Key, g => g.First());
            var bySur = squad.GroupBy(p => MomSur(p.Name)).Where(g => g.Count() == 1).ToDictionary(g => g.Key, g => g.First());
            // Fable 614 M1: Potm has no team and can be an opponent ('Harry Wilson' vs our only Wilson), so the surname fallback only
            // takes short forms: one word ('Simeone') or an initial ('G. Simeone') whose letter matches our player's first name
            PlayerSeason Find(string n)
            {
                var f = MomFold(n); if (byName.TryGetValue(f, out var a)) return a;
                if (!bySur.TryGetValue(MomSur(n), out var b)) return null;
                var w = f.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
                if (w.Length == 1) return b;
                var ini = w[0].TrimEnd('.');
                if (w.Length == 2 && ini.Length == 1) { var pf = MomFold(b.Name); return pf.Length > 0 && pf[0] == ini[0] ? b : null; }
                return null;
            }
            var counts = _d.Matches.Where(m => !m.Friendly && !string.IsNullOrWhiteSpace(m.Potm)).Select(m => Find(m.Potm)).Where(p => p != null)
                .GroupBy(p => p.Name).Select(g => (Name: g.Key, N: g.Count())).OrderByDescending(x => x.N).ThenBy(x => x.Name).Take(5).ToList();
            var byKey = squad.GroupBy(p => p.Name).ToDictionary(g => g.Key, g => g.First());
            if (counts.Count == 0) return;
            var facts = new Facts();
            foreach (var c in counts) facts.Items.Add((Marked(byKey[c.Name]), _s.Format("details.mom.count", ("count", N(c.N)))));
            section.Add(new Subheading { Text = _s.Get("details.momcollection"), Key = "details.momcollection" });
            section.Add(facts);
        }

        private static string MomFold(string n)
        {
            var d = (n ?? "").Trim().Normalize(System.Text.NormalizationForm.FormD);
            var b = new System.Text.StringBuilder(d.Length);
            foreach (var ch in d) if (System.Globalization.CharUnicodeInfo.GetUnicodeCategory(ch) != System.Globalization.UnicodeCategory.NonSpacingMark) b.Append(char.ToLowerInvariant(ch));
            return b.ToString();
        }
        private static string MomSur(string n) { var f = MomFold(n); var i = f.LastIndexOf(' '); return i >= 0 ? f.Substring(i + 1) : f.TrimStart('.'); }

        private void AddRecords(ReportSection section, string heading, List<NamedRecord> records)
        {
            var rows = SeasonDetails.Rows(records).Where(r => !string.IsNullOrWhiteSpace(r.Name)).ToArray();
            if (rows.Length == 0) return;
            section.Add(new Subheading { Text = _s.Get(heading), Key = heading });
            var table = NewTable(new[] { "details.item", "details.subject", "details.notes" });
            foreach (var r in rows) table.Rows.Add(new[] { r.Name, r.Holder ?? "-", r.Value ?? "-" });
            section.Add(table);
        }

        private void AddFact(Facts facts, string key, string value)
        {
            if (!string.IsNullOrWhiteSpace(value)) facts.Items.Add((_s.Get(key), value));
        }

        private Table NewTable(string[] keys, params bool[] numeric) =>
            new() { Headers = keys.Select(_s.Get).ToArray(), Numeric = numeric };

        private static string DisplayCount(int? value) => value is int count ? N(count) : "-";
    }
}
