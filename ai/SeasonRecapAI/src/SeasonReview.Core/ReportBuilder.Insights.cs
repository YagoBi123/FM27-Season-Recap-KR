using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // The season story (newspaper front page, awards, team style, "what if" tables), the home
    // fortress, the club timeline, player cards, growth lines, the generation map and the
    // transfer report. Everything comes from data the report already reads and from the history
    // files of earlier reviews; nothing new is read from the game.
    internal sealed partial class ReportBuilder
    {
        private static bool SamePlayer(uint? idA, string nameA, uint? idB, string nameB) =>
            idA != null && idB != null ? idA == idB : !string.IsNullOrEmpty(nameA) && nameA == nameB;

        // ── Team style ─────────────────────────────────────────────────────

        private sealed record StyleInfo(string Code, double Scored, double Conceded, double HomePpg, double AwayPpg, double Age, int Regulars, int Threshold);

        private StyleInfo _style;
        private bool _styleDone;

        /// <summary>Four letters: A attack / D defence, H home / W away, Y young / V veteran, R rotation / F fixed eleven.</summary>
        private StyleInfo TeamStyle()
        {
            if (_styleDone) return _style;
            _styleDone = true;
            var league = LeagueMatches();
            if (league.Count < 8) return null;
            double scored = league.Average(m => (double)m.GoalsFor), conceded = league.Average(m => (double)m.GoalsAgainst);
            var home = league.Where(m => m.Home).ToList();
            var away = league.Where(m => !m.Home).ToList();
            double homePpg = home.Count > 0 ? home.Average(m => (double)Points(m)) : 0;
            double awayPpg = away.Count > 0 ? away.Average(m => (double)Points(m)) : 0;
            var aged = _d.Squad.Where(p => p.Age > 0 && p.Minutes > 0).ToList();
            double minutes = aged.Sum(p => (double)p.Minutes);
            double age = minutes > 0 ? aged.Sum(p => (double)p.Age * p.Minutes) / minutes : 26;
            int games = Math.Max(1, _d.Matches.Count(m => !m.Friendly));
            int threshold = Math.Max(3, (int)Math.Round(games * 0.25));
            int regulars = _d.Squad.Count(p => p.Appearances >= threshold);
            string code = (scored - 1.4 >= 1.2 - conceded ? "A" : "D") + (homePpg >= awayPpg ? "H" : "W") + (age < 26 ? "Y" : "V") + (regulars >= 18 ? "R" : "F");
            _d.StyleCode = code;
            _style = new StyleInfo(code, scored, conceded, homePpg, awayPpg, age, regulars, threshold);
            return _style;
        }

        private string StyleName(string code) =>
            code == null || code.Length != 4 ? "-" : _s.Get("style.adj." + code.Substring(0, 2)) + " " + _s.Get("style.noun." + code.Substring(2, 2));

        private static double Clamp01(double value) => Math.Max(0, Math.Min(1, value));

        private void AddTeamStyle(ReportSection section)
        {
            var style = TeamStyle();
            if (style == null) return;
            var card = new TeamStyleCard
            {
                Code = style.Code,
                Name = StyleName(style.Code),
                Summary = _s.Get("style.summary." + style.Code.Substring(0, 1)) + " " + _s.Get("style.summary." + style.Code.Substring(3, 1)),
                HistoryTitle = _s.Get("style.history"),
            };
            card.Axes.Add(new StyleAxis(_s.Get("style.axis.A"), _s.Get("style.axis.D"),
                Clamp01(0.5 + ((1.2 - style.Conceded) - (style.Scored - 1.4)) / 2), style.Code[0] == 'D',
                _s.Format("style.detail.attack", ("for", _s.Decimal(style.Scored)), ("against", _s.Decimal(style.Conceded)))));
            card.Axes.Add(new StyleAxis(_s.Get("style.axis.H"), _s.Get("style.axis.W"),
                Clamp01(0.5 + (style.AwayPpg - style.HomePpg) / 3), style.Code[1] == 'W',
                _s.Format("style.detail.home", ("home", _s.Decimal(style.HomePpg)), ("away", _s.Decimal(style.AwayPpg)))));
            card.Axes.Add(new StyleAxis(_s.Get("style.axis.Y"), _s.Get("style.axis.V"),
                Clamp01((style.Age - 22) / 8), style.Code[2] == 'V',
                _s.Format("style.detail.age", ("age", Decimal1(style.Age)))));
            card.Axes.Add(new StyleAxis(_s.Get("style.axis.R"), _s.Get("style.axis.F"),
                Clamp01(1 - (style.Regulars - 11) / 14.0), style.Code[3] == 'F',
                _s.Format("style.detail.rotation", ("count", N(style.Regulars)), ("games", N(style.Threshold)))));
            foreach (var past in _d.PastSeasons.Where(p => !string.IsNullOrEmpty(p.Style)).Take(6))
                card.History.Add((past.Season ?? "?", past.Style, StyleName(past.Style)));
            var previousStyle = _d.PastSeasons.FirstOrDefault(p => p.Style != null && p.Style.Length == 4);
            if (previousStyle != null && style.Code.Length == 4)
            {
                int same = Enumerable.Range(0, 4).Count(i => style.Code[i] == previousStyle.Style[i]);
                card.CompatPercent = new[] { 12, 34, 58, 81, 97 }[same];
                card.CompatTitle = _s.Format("style.compat.title", ("season", previousStyle.Season ?? "?"), ("code", previousStyle.Style));
                card.CompatText = _s.Get("style.compat." + same);
            }
            section.Add(new Subheading { Text = _s.Get("style.title") });
            section.Add(card);
        }

        // ── Season awards ──────────────────────────────────────────────────

        private List<AwardEntry> _awards;

        private List<AwardEntry> SeasonAwards()
        {
            if (_awards != null) return _awards;
            var list = new List<AwardEntry>();
            var squad = _d.Squad.Where(p => p.Appearances > 0).ToList();
            void Give(string key, string icon, PlayerSeason p, string detail)
            {
                if (p != null) list.Add(new AwardEntry(_s.Get("award." + key), icon, p.Name, detail, Portrait(p.Name, p.PersonId)));
            }
            if (_d.PlayerOfTheSeason is { } mvp)
                Give("mvp", "🏆", mvp, _s.Format("award.mvp.detail", ("rating", Rating(mvp)), ("apps", Apps(mvp))));
            var scorer = squad.Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).ThenBy(p => p.Appearances).ThenBy(p => p.Name, StringComparer.Ordinal).FirstOrDefault();
            Give("scorer", "⚽", scorer, scorer == null ? null : _s.Format("award.goals.detail", ("goals", N(scorer.Goals)), ("apps", Apps(scorer))));
            var creator = squad.Where(p => p.Assists > 0).OrderByDescending(p => p.Assists).ThenBy(p => p.Appearances).ThenBy(p => p.Name, StringComparer.Ordinal).FirstOrDefault();
            Give("creator", "🎯", creator, creator == null ? null : _s.Format("award.assists.detail", ("assists", N(creator.Assists)), ("apps", Apps(creator))));
            int regularApps = Math.Max(5, _d.PlayerOfTheSeasonMinimum / 2);
            var rookie = squad.Where(p => p.Age > 0 && p.Age <= 21 && p.Appearances >= regularApps && p.AverageRating > 0)
                .OrderByDescending(p => p.AverageRating).FirstOrDefault();
            Give("rookie", "🌱", rookie, rookie == null ? null : _s.Format("award.rating.detail", ("rating", Rating(rookie)), ("age", N(rookie.Age))));
            var previous = _d.PastPlayers.Count > 0 ? _d.PastPlayers[0].Players : _d.PreviousPlayers;
            if (previous != null)
            {
                var improved = squad.Where(p => p.Appearances >= 10 && p.AverageRating > 0)
                    .Select(p => (Player: p, Before: previous.FirstOrDefault(o => SamePlayer(o.PersonId, o.Name, p.PersonId, p.Name))))
                    .Where(x => x.Before != null && x.Before.Appearances >= 10 && x.Before.AverageRating > 0)
                    .OrderByDescending(x => x.Player.AverageRating - x.Before.AverageRating).FirstOrDefault();
                if (improved.Player != null && improved.Player.AverageRating - improved.Before.AverageRating >= 0.15)
                    Give("improved", "📈", improved.Player, _s.Format("award.improved.detail", ("before", _s.Decimal(improved.Before.AverageRating)),
                        ("after", Rating(improved.Player)), ("change", "+" + _s.Decimal(improved.Player.AverageRating - improved.Before.AverageRating))));
            }
            if (!_d.Unavailable.Contains("transfers"))
            {
                var verdicts = TransferVerdicts();
                var best = BestSigning.Of(_d);
                if (best.Player != null) Give("signing", "✍️", best.Player, _s.Format("award.signing.detail", ("rating", Rating(best.Player)), ("apps", Apps(best.Player)),
                    ("fee", best.Deal.Loan ? _s.Get("common.loan") : best.Deal.Fee > 0 ? Cash(best.Deal.Fee) : _s.Get("common.free"))));
                var worst = verdicts.Where(v => v.Player != null && v.Grade == 1 && !v.Deal.Loan && v.Deal.Fee > 0).OrderByDescending(v => v.Deal.Fee).FirstOrDefault();
                if (worst != null) Give("flop", "💸", worst.Player, _s.Format("award.flop.detail", ("fee", Cash(worst.Deal.Fee)), ("apps", Apps(worst.Player)),
                    ("rating", Rating(worst.Player))));
            }
            var iron = squad.Where(p => p.Minutes > 0).OrderByDescending(p => p.Minutes).FirstOrDefault();
            Give("iron", "🛡️", iron, iron == null ? null : _s.Format("award.iron.detail", ("minutes", N(iron.Minutes)), ("apps", Apps(iron))));
            var keeper = squad.Where(p => p.PositionLine == 0 && p.Appearances >= 10 && p.AverageRating > 0).OrderByDescending(p => p.AverageRating).FirstOrDefault();
            Give("keeper", "🧤", keeper, keeper == null ? null : _s.Format("award.rating.detail", ("rating", Rating(keeper)), ("age", N(keeper.Age))));
            var defender = squad.Where(p => p.PositionLine == 1 && p.Appearances >= 10 && p.AverageRating > 0).OrderByDescending(p => p.AverageRating).FirstOrDefault();
            Give("defender", "🧱", defender, defender == null ? null : _s.Format("award.rating.detail", ("rating", Rating(defender)), ("age", N(defender.Age))));
            var veteran = squad.Where(p => p.Age >= 32 && p.Appearances >= 10 && p.AverageRating > 0).OrderByDescending(p => p.AverageRating).FirstOrDefault();
            Give("veteran", "🍷", veteran, veteran == null ? null : _s.Format("award.rating.detail", ("rating", Rating(veteran)), ("age", N(veteran.Age))));
            _awards = list;
            return _awards;
        }

        private void AddAwardsCeremony(ReportSection section)
        {
            var awards = SeasonAwards();
            if (awards.Count == 0) return;
            var ceremony = new AwardsCeremony { Open = _s.Get("award.open"), Hint = _s.Get("award.hint") };
            ceremony.Awards.AddRange(awards);
            section.Add(new Subheading { Text = _s.Get("award.title") });
            section.Add(ceremony);
        }

        // ── Newspaper ──────────────────────────────────────────────────────

        private void AddNewspaper(ReportSection section)
        {
            if (_d.Total == null) return;
            var total = _d.Total;
            if (!_d.SeasonComplete && total.Played == 0) return;   // paper-pre-v1: before the first match there is no place to print ("현재 5위, 승점 0")
            bool champion = IsChampion;
            string zone = SeasonHistory.OwnZone(_d);
            int? place = _d.LeaguePosition;
            string club = _d.Club ?? "?";
            string kind = champion ? "champion" : zone == "up" ? "promotion" : zone == "down" ? "relegation"
                : zone != null && zone.StartsWith("europe", StringComparison.Ordinal) ? "europe"
                : place is int p1 && _d.MediaPrediction is int predicted && predicted - p1 >= 4 ? "over"
                : place is int p2 && _d.MediaPrediction is int expected && p2 - expected >= 4 ? "under" : "normal";
            if (!_d.SeasonComplete) kind = "current";
            var paper = new Newspaper
            {
                Masthead = _s.Get("paper.masthead"),
                Edition = _s.Format("paper.edition", ("date", _s.Date(_d.Date)), ("season", _d.Season ?? "?")),
                Kicker = _d.Division ?? "",
                Headline = _s.Format("paper.head." + kind, ("club", club), ("position", place is int at ? _s.Ordinal(at) : "?"), ("division", _d.Division ?? "?")),
                Subhead = _s.Format("paper.sub", ("won", N(total.Won)), ("drawn", N(total.Drawn)), ("lost", N(total.Lost)),
                    ("points", N(_d.PointsFromTable ?? total.Points)), ("for", N(total.GoalsFor)), ("against", N(total.GoalsAgainst))),
                Quote = _s.Get("paper.quote." + kind),
                QuoteBy = _s.Format("paper.quoteby", ("manager", _d.Details?.Manager?.Name ?? _s.Get("paper.manager"))),
                SideTitle = _s.Get("paper.side"),
                StatsTitle = _s.Get("paper.stats"),
            };
            var mvp = _d.PlayerOfTheSeason;
            paper.Photo = mvp != null ? Portrait(mvp.Name, mvp.PersonId) ?? _d.Artwork?.Crest : _d.Artwork?.Crest;
            paper.PhotoCaption = mvp != null ? _s.Format("paper.caption.mvp", ("player", mvp.Name), ("rating", Rating(mvp))) : club;
            paper.Lead = _s.Format("paper.lead." + (place.HasValue ? "place" : "noplace") + (_d.SeasonComplete ? "" : ".now"), ("club", club), ("division", _d.Division ?? "?"),
                ("position", place is int pos ? _s.Ordinal(pos) : "?"), ("points", N(_d.PointsFromTable ?? total.Points)),
                ("prediction", _d.MediaPrediction is int media && media > 0 ? _s.Ordinal(media) : "-"));
            var squad = _d.Squad.Where(p => p.Appearances > 0).ToList();
            var scorer = squad.Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).FirstOrDefault();
            if (scorer != null) paper.Body.Add(_s.Format("paper.body.scorer", ("player", scorer.Name), ("goals", N(scorer.Goals)), ("apps", N(scorer.Appearances))));
            if (mvp != null) paper.Body.Add(_s.Format("paper.body.mvp", ("player", mvp.Name), ("rating", Rating(mvp)), ("apps", N(mvp.Appearances))));
            var keywords = SeasonKeywords();
            if (keywords.Count > 0) paper.Body.Add(_s.Format("paper.body.keywords", ("keywords", string.Join(" ", keywords))));
            var (badges, _) = SeasonAchievements();
            var top = badges.OrderByDescending(b => (int)b.Tier).ThenByDescending(b => b.Points).FirstOrDefault();
            if (top != null) paper.Body.Add(_s.Format("paper.body.badge", ("badge", top.Name), ("count", N(badges.Count))));
            if (_d.BiggestWin is { } win) paper.Side.Add(_s.Format("paper.side.bigwin", ("score", $"{win.GoalsFor}-{win.GoalsAgainst}"), ("opponent", win.Opponent ?? "?")));
            if (_d.HeaviestDefeat is { } defeat) paper.Side.Add(_s.Format("paper.side.defeat", ("score", $"{defeat.GoalsFor}-{defeat.GoalsAgainst}"), ("opponent", defeat.Opponent ?? "?")));
            if (_d.LongestWinningRun >= 3) paper.Side.Add(_s.Format("paper.side.winrun", ("count", N(_d.LongestWinningRun))));
            if (_d.LongestUnbeatenRun >= 5) paper.Side.Add(_s.Format("paper.side.unbeaten", ("count", N(_d.LongestUnbeatenRun))));
            paper.Stats.Add((_s.Get("tile.points"), N(_d.PointsFromTable ?? total.Points)));
            paper.Stats.Add((_s.Get("tile.goals"), $"{total.GoalsFor}-{total.GoalsAgainst}"));
            GxRecentPoints(paper.Stats);   // GX07: one record on the existing front page.
            paper.Stats.Add((_s.Get("paper.stat.cleansheets"), N(LeagueMatches().Count(m => m.GoalsAgainst == 0))));
            paper.Stats.Add((_s.Get("paper.stat.badges"), _s.Format("mgr.badges.value", ("count", N(_d.BadgeScore ?? 0)))));
            DateTime today = _d.Date?.Date ?? DateTime.Today;
            int expiring = _d.Squad.Count(p => p.ContractEnd is DateTime end && end.Date >= today && end.Date < today.AddYears(1));
            paper.Footer = _s.Format("paper.footer", ("count", N(expiring)));
            section.Add(paper);
        }

        // recap-front-v1 (가판대 '올해의 1면', for the panel and 결산만 too): one match of the season as its front page, picked from
        // the season data alone: the day we first went top, a rival win, the biggest win, the start of the longest winning run.
        private void AddYearFront(ReportSection section)
        {
            var league = LeagueMatches().Where(m => m.Date != null).OrderBy(m => m.Date).ToList();
            var all = _d.Matches.Where(m => !m.Friendly && m.Date != null).OrderBy(m => m.Date).ToList();
            if (all.Count < 3) return;
            MatchResult pick = null; string reason = null, head = null;
            string club = _d.Club ?? "?";
            var top = (_d.PositionHistory ?? new List<PositionPoint>()).Where(p => p.Position == 1).OrderBy(p => p.Date).FirstOrDefault();
            if (top != null && league.LastOrDefault(m => m.Date.Value.Date <= top.Date.Date) is { } first && first.Outcome != 'L' && league.IndexOf(first) >= 2)
            { pick = first; reason = "top"; }
            if (pick == null)
            {
                var rivals = new HashSet<string>(_d.RivalsFierce.Concat(_d.RivalsOther), StringComparer.Ordinal);
                pick = all.Where(m => m.Outcome == 'W' && m.Opponent != null && rivals.Contains(m.Opponent))
                    .OrderByDescending(m => m.GoalsFor - m.GoalsAgainst).ThenByDescending(m => m.GoalsFor).FirstOrDefault();
                if (pick != null) reason = "derby";
            }
            if (pick == null && _d.BiggestWin is { } big && big.GoalsFor - big.GoalsAgainst >= 2) { pick = big; reason = "bigwin"; }
            if (pick == null && _d.LongestWinningRun >= 3)
            {
                int run = 0;
                for (int i = 0; i < league.Count; i++)
                {
                    run = league[i].Outcome == 'W' ? run + 1 : 0;
                    if (run == _d.LongestWinningRun) { pick = league[i - run + 1]; reason = "run"; break; }
                }
            }
            if (pick == null) return;
            string opp = pick.Opponent ?? "?";
            head = _s.Format("front.head." + reason, ("club", club), ("opponent", opp), ("for", N(pick.GoalsFor)), ("against", N(pick.GoalsAgainst)),
                ("count", N(_d.LongestWinningRun)));
            string score = pick.Home ? $"{pick.GoalsFor}-{pick.GoalsAgainst}" : $"{pick.GoalsAgainst}-{pick.GoalsFor}";
            var facts = new Facts();
            facts.Items.Add((_s.Get("front.match"), _s.Format("front.matchvalue", ("date", _s.Date(pick.Date)),
                ("side", _s.Get(pick.Home ? "front.home" : "front.away")), ("opponent", opp), ("score", score))));
            facts.Items.Add((_s.Get("front.headline"), head));
            facts.Items.Add((_s.Get("front.reason"), _s.Format("front.why." + reason, ("count", N(_d.LongestWinningRun)))));
            section.Add(new Subheading { Text = _s.Get(_d.SeasonComplete ? "front.title" : "front.title.now"), Key = "front.title" });
            section.Add(facts);
        }

        // ── What if ────────────────────────────────────────────────────────

        private void AddWhatIf(ReportSection section)
        {
            var league = LeagueMatches();
            if (league.Count < 10 || _d.Standings.Count < 4) return;
            var others = _d.Standings.Where(r => r.Team != _d.Club && r.Team != _d.ClubLongName && r.Points.HasValue).Select(r => r.Points.Value).ToList();
            if (others.Count < 3) return;
            int games = league.Count;
            int actual = league.Sum(m => Points(m));
            int Place(int points) => 1 + others.Count(o => o > points);
            int actualPlace = Place(actual);
            var table = NewTable(new[] { "whatif.scenario", "whatif.points", "whatif.position", "whatif.change" }, false, true, true, true);
            void Row(string key, double points, params (string Name, object Value)[] args)
            {
                int whole = (int)Math.Round(points);
                int at = Place(whole);
                int diff = actualPlace - at;
                string change = diff == 0 ? _s.Get("versus.same") : (diff > 0 ? "▲ " : "▼ ") + N(Math.Abs(diff));
                table.Rows.Add(new[] { _s.Format("whatif." + key, args), N(whole), _s.Ordinal(at), change });
            }
            table.Rows.Add(new[] { _s.Get("whatif.actual"), N(actual), _s.Ordinal(actualPlace), "-" });
            table.HighlightRow = 0;
            double Ppg(IEnumerable<MatchResult> matches)
            {
                var list = matches.ToList();
                return list.Count == 0 ? 0 : list.Sum(m => Points(m)) / (double)list.Count;
            }
            Row("home", Ppg(league.Where(m => m.Home)) * games);
            Row("away", Ppg(league.Where(m => !m.Home)) * games);
            int half = games / 2;
            Row("first", Ppg(league.Take(half)) * games);
            Row("second", Ppg(league.Skip(half)) * games);
            Row("last10", Ppg(league.Skip(Math.Max(0, games - 10))) * games);
            Row("drawswon", actual + 2 * league.Count(m => m.Outcome == 'D'));
            Row("narrowlosses", actual + league.Count(m => m.Outcome == 'L' && m.GoalsAgainst - m.GoalsFor == 1));
            Row("narrowwins", actual - 2 * league.Count(m => m.Outcome == 'W' && m.GoalsFor - m.GoalsAgainst == 1));
            Row("nobigwins", actual - 3 * league.Count(m => m.Outcome == 'W' && m.GoalsFor - m.GoalsAgainst >= 3));
            section.Add(new Subheading { Text = _s.Get("whatif.title") });
            section.Add(table);
            section.Add(new Note { Text = _s.Get(_d.SeasonComplete ? "whatif.note" : "whatif.note.current") });
        }

        // ── Home fortress ──────────────────────────────────────────────────

        internal static int FortressLevel(double ppg) => ppg >= 2.3 ? 4 : ppg >= 1.9 ? 3 : ppg >= 1.5 ? 2 : ppg >= 1.0 ? 1 : 0;

        private int? _fortress;

        /// <summary>This season's home grade (0 sandcastle … 4 steel fortress), or null with fewer than five home league games.</summary>
        private int? FortressNow()
        {
            if (_fortress.HasValue) return _fortress;
            var home = LeagueMatches().Where(m => m.Home).ToList();
            if (home.Count < 5) return null;
            _fortress = FortressLevel(home.Average(m => (double)Points(m)));
            return _fortress;
        }

        private static readonly double[] FortressSteps = { 1.0, 1.5, 1.9, 2.3 };

        private void AddFortress(ReportSection section)
        {
            var league = LeagueMatches();
            var home = league.Where(m => m.Home).OrderBy(m => m.Date ?? DateTime.MaxValue).ToList();
            var away = league.Where(m => !m.Home).ToList();
            if (home.Count < MinSideGames)
            {
                AddLockedSide(section, home, true);
                return;
            }
            double ppg = home.Average(m => (double)Points(m));
            int level = FortressLevel(ppg);
            int won = home.Count(m => m.Outcome == 'W'), drawn = home.Count(m => m.Outcome == 'D'), lost = home.Count(m => m.Outcome == 'L');
            var card = new GradeCard
            {
                Title = _s.Get("fortress.title"),
                Level = level,
                Grade = _s.Get("fortress.level." + level),
                Icon = level >= 4 ? "🏰" : level == 3 ? "🛡️" : level == 2 ? "🧱" : level == 1 ? "🪵" : "🏖️",
                Detail = _s.Format("fortress.detail", ("won", N(won)), ("drawn", N(drawn)),
                    ("lost", N(lost)), ("ppg", _s.Decimal(ppg)), ("run", N(LongestRun(home, m => m.Outcome != 'L')))),
            };
            for (int i = 0; i <= 4; i++) card.Levels.Add(_s.Get("fortress.level." + i));
            AddSideStats(card, home, league, true);

            // The way to the next grade.
            if (level >= 4)
            {
                card.NextText = _s.Get("fortress.top");
                card.Progress = 1;
            }
            else
            {
                double low = level == 0 ? 0 : FortressSteps[level - 1], high = FortressSteps[level];
                card.Progress = Math.Max(0, Math.Min(1, (ppg - low) / (high - low)));
                card.NextText = _s.Format("fortress.next", ("grade", _s.Get("fortress.level." + (level + 1))), ("gap", _s.Decimal(Math.Max(0.01, high - ppg))));
            }

            // Every home game as a coloured square, the longest unbeaten stretch outlined.
            string Score(MatchResult m) => m.GoalsFor + "-" + m.GoalsAgainst;
            string Day(MatchResult m) => m.Date is DateTime day ? _s.Date(day) : "";
            card.StripTitle = _s.Get("fortress.strip");
            int runStart = -1, runLength = 0, start = 0, length = 0;
            for (int i = 0; i < home.Count; i++)
            {
                var m = home[i];
                card.Strip.Add((m.Outcome, _s.Format("fortress.strip.tip", ("date", Day(m)), ("opponent", m.Opponent ?? "?"), ("score", Score(m)))));
                if (m.Outcome == 'L') { length = 0; continue; }
                if (length == 0) start = i;
                length++;
                if (length > runLength) { runLength = length; runStart = start; }
            }
            if (runLength >= 2)
            {
                card.RunStart = runStart;
                card.RunLength = runLength;
                card.StripNote = _s.Format("fortress.run", ("count", N(runLength)));
            }

            // Home against away.
            if (away.Count >= 3)
            {
                card.CompareTitle = _s.Get("fortress.compare");
                card.HomeLabel = _s.Get("fortress.home");
                card.AwayLabel = _s.Get("fortress.away");
                double Avg(List<MatchResult> list, Func<MatchResult, double> f) => list.Count == 0 ? 0 : list.Average(f);
                void Pair(string key, double h, double a, string hs, string aws)
                {
                    double total = h + a;
                    card.Compare.Add((_s.Get("fortress.cmp." + key), hs, aws, total <= 0 ? 0.5 : h / total));
                }
                double hp = ppg, ap = Avg(away, m => Points(m));
                Pair("ppg", hp, ap, _s.Decimal(hp), _s.Decimal(ap));
                double hw = Avg(home, m => m.Outcome == 'W' ? 100 : 0), aw = Avg(away, m => m.Outcome == 'W' ? 100 : 0);
                Pair("winrate", hw, aw, N((int)Math.Round(hw)) + "%", N((int)Math.Round(aw)) + "%");
                double hf = Avg(home, m => m.GoalsFor), af = Avg(away, m => m.GoalsFor);
                Pair("for", hf, af, _s.Decimal(hf), _s.Decimal(af));
                double ha = Avg(home, m => m.GoalsAgainst), aa = Avg(away, m => m.GoalsAgainst);
                Pair("against", ha, aa, _s.Decimal(ha), _s.Decimal(aa));
                int hc = home.Count(m => m.GoalsAgainst == 0), ac = away.Count(m => m.GoalsAgainst == 0);
                Pair("clean", hc, ac, N(hc), N(ac));
                double gap = hp - ap;
                card.Verdict = gap >= 0.6 ? _s.Format("fortress.verdict.homecat", ("gap", _s.Decimal(gap)))
                    : gap <= -0.2 ? _s.Get("fortress.verdict.road") : _s.Get("fortress.verdict.even");
            }

            // Who got in, and the best days at home.
            card.InvadersTitle = _s.Get("fortress.invaders");
            card.InvadersEmpty = _s.Get("fortress.noinvaders");
            foreach (var m in home.Where(m => m.Outcome == 'L').Take(6))
                card.Invaders.Add(_s.Format("fortress.invader", ("opponent", m.Opponent ?? "?"), ("score", Score(m)), ("date", Day(m))));
            card.HighlightsTitle = _s.Get("fortress.highlights");
            var bigWin = home.Where(m => m.Outcome == 'W').OrderByDescending(m => m.GoalsFor - m.GoalsAgainst).ThenByDescending(m => m.GoalsFor).FirstOrDefault();
            if (bigWin != null) card.Highlights.Add(_s.Format("fortress.bigwin", ("opponent", bigWin.Opponent ?? "?"), ("score", Score(bigWin))));
            var goalFest = home.OrderByDescending(m => m.GoalsFor).ThenByDescending(m => m.GoalsFor - m.GoalsAgainst).FirstOrDefault();
            if (goalFest != null && goalFest != bigWin && goalFest.GoalsFor >= 3)
                card.Highlights.Add(_s.Format("fortress.goalfest", ("opponent", goalFest.Opponent ?? "?"), ("score", Score(goalFest))));
            int cleans = home.Count(m => m.GoalsAgainst == 0);
            if (cleans > 0) card.Highlights.Add(_s.Format("fortress.cleans", ("count", N(cleans))));

            // Season by season, oldest first.
            var past = _d.PastSeasons.Where(ps => ps.HomePlayed is int played && played > 0).Take(9).Reverse().ToList();
            if (past.Count > 0)
            {
                card.HistoryTitle = _s.Get("fortress.history");
                foreach (var ps in past)
                {
                    double pastPpg = ((ps.HomeWon ?? 0) * 3 + (ps.HomeDrawn ?? 0)) / (double)ps.HomePlayed.Value;
                    int pastLevel = FortressLevel(pastPpg);
                    card.History.Add((ps.Season ?? "?", pastLevel, _s.Get("fortress.level." + pastLevel),
                        $"{ps.HomeWon ?? 0}-{ps.HomeDrawn ?? 0}-{ps.HomeLost ?? 0} · {_s.Decimal(pastPpg)}"));
                }
                card.History.Add((_d.Season ?? "?", level, card.Grade, $"{won}-{drawn}-{lost} · {_s.Decimal(ppg)}"));
            }

            section.Add(new Subheading { Text = _s.Get("fortress.title"), Key = "fortress.title" });
            section.Add(card);
        }

        private const int MinSideGames = 5;

        /// <summary>Before five home (or away) league games: the card is there, locked, with the games so far.</summary>
        private void AddLockedSide(ReportSection section, List<MatchResult> games, bool home)
        {
            string side = home ? "fortress" : "army";
            var card = new GradeCard
            {
                Title = _s.Get(side + ".title"),
                Kind = home ? "home" : "away",
                Locked = true,
                Level = 0,
                Grade = _s.Get("side.locked"),
                Icon = "🔒",
                Detail = _s.Format(home ? "side.locked.home" : "side.locked.away", ("count", N(games.Count)), ("need", N(MinSideGames))),
                Progress = games.Count / (double)MinSideGames,
                NextText = _s.Format("side.locked.next", ("left", N(MinSideGames - games.Count))),
            };
            for (int i = 0; i <= 4; i++) card.Levels.Add(_s.Get(side + ".level." + i));
            if (games.Count > 0)
            {
                card.StripTitle = _s.Get(home ? "fortress.strip" : "army.strip");
                foreach (var m in games)
                    card.Strip.Add((m.Outcome, _s.Format("fortress.strip.tip", ("date", m.Date is DateTime day ? _s.Date(day) : ""),
                        ("opponent", m.Opponent ?? "?"), ("score", m.GoalsFor + "-" + m.GoalsAgainst))));
            }
            section.Add(new Subheading { Text = card.Title, Key = side + ".title" });
            section.Add(card);
        }

        private static readonly double[] ArmySteps = { 0.8, 1.2, 1.6, 2.0 };
        internal static int ArmyLevel(double ppg) => ppg >= ArmySteps[3] ? 4 : ppg >= ArmySteps[2] ? 3 : ppg >= ArmySteps[1] ? 2 : ppg >= ArmySteps[0] ? 1 : 0;
        private static readonly string[] ArmyIcons = { "🛋️", "🧳", "🚩", "⚔️", "👑" };

        /// <summary>
        /// Score 0-100 for one side (home or away): points per game counts most, then clean sheets,
        /// few goals against and the longest unbeaten run. Easier to compare than points alone.
        /// </summary>
        private static int SideScore(List<MatchResult> games)
        {
            if (games.Count == 0) return 0;
            double ppg = games.Average(m => (double)Points(m));
            double clean = games.Count(m => m.GoalsAgainst == 0) / (double)games.Count;
            double against = games.Average(m => (double)m.GoalsAgainst);
            int run = LongestRun(games, m => m.Outcome != 'L');
            double score = 55 * Math.Min(1, ppg / 2.6) + 20 * clean + 15 * (1 - Math.Min(1, against / 2.5)) + 10 * Math.Min(1, run / 8.0);
            return (int)Math.Round(Math.Max(0, Math.Min(100, score)));
        }

        /// <summary>Small figures under a home or away grade: score, current run, recent form, share of points.</summary>
        private void AddSideStats(GradeCard card, List<MatchResult> games, List<MatchResult> league, bool home)
        {
            string side = home ? "fortress" : "army";
            card.Kind = home ? "home" : "away";
            card.StatsTitle = _s.Get(side + ".stats");
            card.Stats.Add((_s.Get("side.score"), N(SideScore(games)) + " / 100", _s.Get("side.score.sub")));
            // The run still going at the latest game.
            int current = 0;
            for (int i = games.Count - 1; i >= 0 && games[i].Outcome != 'L'; i--) current++;
            card.Stats.Add((_s.Get(side + ".current"), current > 0 ? _s.Format("side.current.value", ("count", N(current))) : _s.Get("side.current.none"),
                current > 0 ? _s.Get("side.current.sub") : ""));
            var recent = games.Skip(Math.Max(0, games.Count - 5)).Select(m => _s.Get("side.form." + m.Outcome)).ToList();
            card.Stats.Add((_s.Get("side.recent"), string.Join(" ", recent), _s.Format("side.recent.sub", ("count", N(recent.Count)))));
            int total = league.Sum(m => Points(m)), mine = games.Sum(m => Points(m));
            card.Stats.Add((_s.Get(side + ".share"), total > 0 ? N((int)Math.Round(100.0 * mine / total)) + "%" : "-", _s.Format("side.share.sub", ("points", N(mine)), ("total", N(total)))));
            card.Stats.Add((_s.Get("side.goals"), _s.Decimal(games.Average(m => (double)m.GoalsFor)) + " : " + _s.Decimal(games.Average(m => (double)m.GoalsAgainst)), _s.Get("side.goals.sub")));
            if (!home)
            {
                int grounds = games.Where(m => m.Outcome == 'W').Select(m => m.Opponent).Where(o => !string.IsNullOrEmpty(o)).Distinct(StringComparer.OrdinalIgnoreCase).Count();
                card.Stats.Add((_s.Get("army.grounds"), N(grounds), _s.Get("army.grounds.sub")));
            }
            else card.Stats.Add((_s.Get("fortress.cleansheets"), N(games.Count(m => m.GoalsAgainst == 0)), _s.Format("side.of", ("count", N(games.Count)))));
        }

        /// <summary>The away twin of the home fortress: how feared the club is on the road.</summary>
        private void AddAwayArmy(ReportSection section)
        {
            var league = LeagueMatches();
            var away = league.Where(m => !m.Home).OrderBy(m => m.Date ?? DateTime.MaxValue).ToList();
            if (away.Count < MinSideGames)
            {
                AddLockedSide(section, away, false);
                return;
            }
            double ppg = away.Average(m => (double)Points(m));
            int level = ArmyLevel(ppg);
            int won = away.Count(m => m.Outcome == 'W'), drawn = away.Count(m => m.Outcome == 'D'), lost = away.Count(m => m.Outcome == 'L');
            var card = new GradeCard
            {
                Title = _s.Get("army.title"),
                Level = level,
                Grade = _s.Get("army.level." + level),
                Icon = ArmyIcons[level],
                Detail = _s.Format("army.detail", ("won", N(won)), ("drawn", N(drawn)), ("lost", N(lost)),
                    ("ppg", _s.Decimal(ppg)), ("run", N(LongestRun(away, m => m.Outcome != 'L')))),
            };
            for (int i = 0; i <= 4; i++) card.Levels.Add(_s.Get("army.level." + i));
            AddSideStats(card, away, league, false);
            if (level >= 4)
            {
                card.NextText = _s.Get("army.top");
                card.Progress = 1;
            }
            else
            {
                double low = level == 0 ? 0 : ArmySteps[level - 1], high = ArmySteps[level];
                card.Progress = Math.Max(0, Math.Min(1, (ppg - low) / (high - low)));
                card.NextText = _s.Format("army.next", ("grade", _s.Get("army.level." + (level + 1))), ("gap", _s.Decimal(Math.Max(0.01, high - ppg))));
            }

            string Score(MatchResult m) => m.GoalsFor + "-" + m.GoalsAgainst;
            string Day(MatchResult m) => m.Date is DateTime day ? _s.Date(day) : "";
            card.StripTitle = _s.Get("army.strip");
            int runStart = -1, runLength = 0, start = 0, length = 0;
            for (int i = 0; i < away.Count; i++)
            {
                var m = away[i];
                card.Strip.Add((m.Outcome, _s.Format("fortress.strip.tip", ("date", Day(m)), ("opponent", m.Opponent ?? "?"), ("score", Score(m)))));
                if (m.Outcome == 'L') { length = 0; continue; }
                if (length == 0) start = i;
                length++;
                if (length > runLength) { runLength = length; runStart = start; }
            }
            if (runLength >= 2)
            {
                card.RunStart = runStart;
                card.RunLength = runLength;
                card.StripNote = _s.Format("army.run", ("count", N(runLength)));
            }

            // Where the flag went up, and where the march ended.
            card.HighlightsTitle = _s.Get("army.flags");
            foreach (var m in away.Where(m => m.Outcome == 'W').OrderByDescending(m => m.GoalsFor - m.GoalsAgainst).ThenByDescending(m => m.GoalsFor).Take(6))
                card.Highlights.Add(_s.Format("army.flag", ("opponent", m.Opponent ?? "?"), ("score", Score(m)), ("date", Day(m))));
            int cleans = away.Count(m => m.GoalsAgainst == 0);
            if (cleans > 0) card.Highlights.Add(_s.Format("army.cleans", ("count", N(cleans))));
            card.InvadersTitle = _s.Get("army.defeats");
            card.InvadersEmpty = _s.Get("army.nodefeats");
            foreach (var m in away.Where(m => m.Outcome == 'L').OrderByDescending(m => m.GoalsAgainst - m.GoalsFor).Take(6))
                card.Invaders.Add(_s.Format("army.defeat", ("opponent", m.Opponent ?? "?"), ("score", Score(m)), ("date", Day(m))));

            // Home against away, from the road's side.
            var home = league.Where(m => m.Home).ToList();
            if (home.Count >= 3)
            {
                double gap = ppg - home.Average(m => (double)Points(m));
                card.Verdict = gap >= 0.2 ? _s.Get("army.verdict.road") : gap <= -0.6 ? _s.Get("army.verdict.homebody") : _s.Get("army.verdict.even");
            }

            // Season by season, oldest first (older saves kept only the away points).
            var past = _d.PastSeasons.Where(ps => ps.AwayPlayed is int ap && ap > 0 || ps.AwayPoints != null && ps.HomePlayed is int hp && hp > 0).Take(9).Reverse().ToList();
            if (past.Count > 0)
            {
                card.HistoryTitle = _s.Get("army.history");
                foreach (var ps in past)
                {
                    int played = ps.AwayPlayed ?? ps.HomePlayed ?? 1;
                    int points = ps.AwayWon is int aw ? aw * 3 + (ps.AwayDrawn ?? 0) : ps.AwayPoints ?? 0;
                    double pastPpg = points / (double)Math.Max(1, played);
                    int pastLevel = ArmyLevel(pastPpg);
                    string record = ps.AwayWon is int w2 ? $"{w2}-{ps.AwayDrawn ?? 0}-{ps.AwayLost ?? 0} · " : "";
                    card.History.Add((ps.Season ?? "?", pastLevel, _s.Get("army.level." + pastLevel), record + _s.Decimal(pastPpg)));
                }
                card.History.Add((_d.Season ?? "?", level, card.Grade, $"{won}-{drawn}-{lost} · {_s.Decimal(ppg)}"));
            }

            section.Add(new Subheading { Text = _s.Get("army.title"), Key = "army.title" });
            section.Add(card);
        }

        // ── Club timeline ──────────────────────────────────────────────────

        private void AddClubTimeline(ReportSection section)
        {
            var seasons = _d.PastSeasons.AsEnumerable().Reverse().ToList(); // oldest first
            if (_d.Total == null) return;
            var now = SeasonHistory.Snapshot(_d);
            seasons.Add(now);
            if (seasons.Count < 2) return;
            var timeline = new Timeline
            {
                DateHeader = _s.Get("clubline.season"),
                EventHeader = _s.Get("clubline.event"),
                DetailHeader = _s.Get("clubline.detail"),
            };
            void AddEvent(SeasonSnapshot s, string key, string tone, params (string Name, object Value)[] args) =>
                timeline.Entries.Add(new TimelineEntry(s.Season ?? "?", s.Season ?? "?", _s.Format("clubline." + key, args),
                    _s.Format("clubline." + key + ".detail", args), tone));
            AddEvent(seasons[0], "start", "league", ("division", seasons[0].Division ?? "?"), ("club", _d.Club ?? "?"));
            int bestPoints = -1, bestGoals = -1;
            bool firstTitle = true;
            for (int i = 0; i < seasons.Count; i++)
            {
                var s = seasons[i];
                var prev = i > 0 ? seasons[i - 1] : null;
                if (prev != null && prev.Division != null && s.Division != null && prev.Division != s.Division)
                {
                    bool up = prev.Position is int was && was <= 3;
                    bool down = prev.Position is int fell && prev.Teams is int teams && fell > teams - 4;
                    if (up) AddEvent(s, "up", "win", ("division", s.Division));
                    else if (down) AddEvent(s, "down", "loss", ("division", s.Division));
                    else AddEvent(s, "moved", "league", ("division", s.Division));
                }
                foreach (var title in s.Titles ?? new List<string>())
                {
                    AddEvent(s, firstTitle ? "firsttitle" : "trophy", "trophy", ("trophy", title));
                    firstTitle = false;
                }
                if (i > 0 && s.Played > 0 && s.Points > bestPoints && bestPoints >= 0)
                    AddEvent(s, "points", "award", ("points", N(s.Points)), ("before", N(bestPoints)));
                if (i > 0 && s.Played > 0 && s.GoalsFor > bestGoals && bestGoals >= 0)
                    AddEvent(s, "goals", "award", ("goals", N(s.GoalsFor)), ("before", N(bestGoals)));
                if (s.Played > 0)
                {
                    bestPoints = Math.Max(bestPoints, s.Points);
                    bestGoals = Math.Max(bestGoals, s.GoalsFor);
                }
                if (s.BadgeTiers != null && s.BadgeTiers.Values.Count(t => t >= 3) >= 2)
                    AddEvent(s, "legends", "award", ("count", N(s.BadgeTiers.Values.Count(t => t >= 3))));
            }
            section.Add(new Subheading { Text = _s.Format("clubline.title", ("club", _d.Club ?? "?")) });
            section.Add(timeline);
        }

        // ── Player cards and growth ────────────────────────────────────────

        private static int CardTier(double rating) => rating >= 7.5 ? 3 : rating >= 7.2 ? 2 : rating >= 6.9 ? 1 : 0;

        private void AddPlayerCards(ReportSection section)
        {
            var players = _d.Squad.Where(p => p.Appearances >= 5 && p.AverageRating > 0)
                .OrderByDescending(p => p.AverageRating).ThenByDescending(p => p.Appearances).Take(18).ToList();
            if (players.Count == 0) return;
            var cards = new PlayerCards
            {
                NameHeader = _s.Get("players.name"), PositionHeader = _s.Get("cards.position"), RatingHeader = _s.Get("players.rating"),
                TierHeader = _s.Get("cards.tier"), AppsHeader = _s.Get("players.apps"), GoalsHeader = _s.Get("cards.goals"),
                AssistsHeader = _s.Get("cards.assists"), GoalsLabel = _s.Get("cards.goals"), AssistsLabel = _s.Get("cards.assists"), AppsLabel = _s.Get("players.apps"),
            };
            for (int i = 0; i <= 3; i++) cards.TierNames.Add(_s.Get("cards.tier." + i));

            // yu5-player-pro. No match history is available here. Use the dashboard's three
            // season-only fallbacks, comparing actual squad objects, never display names.
            bool ko = _s.Code == "ko";
            cards.RankTitle = ko ? "팀 안 순위" : "Squad rank";
            cards.AverageLabel = ko ? "평균" : "Avg";
            bool Keeper(PlayerSeason p) => p.Position == "GK" || p.PositionLine == 0;
            var pool = _d.Squad.Where(q => q.Minutes >= 90 && !string.IsNullOrWhiteSpace(q.Name)).ToLookup(Keeper);
            foreach (var p in players)
            {
                string note = p == _d.PlayerOfTheSeason ? _s.Get("cards.mvp") : p.Age > 0 && p.Age <= 21 ? _s.Get("cards.young") : null;
                var card = new PlayerCardEntry(p.Name, p.Position, p.Age, Rating(p), CardTier(p.AverageRating), Apps(p), p.Goals, p.Assists,
                    Portrait(p.Name, p.PersonId), p.SquadNumber, note);
                cards.Cards.Add(card);
                if (p.Minutes < 90 || string.IsNullOrWhiteSpace(p.Name)) continue;
                void Rank(string label, Func<PlayerSeason, double?> read, bool rating = false)
                {
                    if (read(p) is not double mine) return;
                    var values = pool[Keeper(p)].Select(read).Where(v => v.HasValue).Select(v => v.Value).ToArray();
                    if (values.Length < 2 || values.Max() <= 0) return;
                    double mean = values.Average(), scale = rating ? 10 : values.Max();
                    int Percent(double v) => (int)Math.Round(v * 100 / scale);
                    card.TeamRanks.Add(new CardRank(label, 1 + values.Count(v => v > mine), values.Length,
                        rating ? _s.Decimal(mine) : N((int)mine), _s.Decimal(mean), Percent(mine), Percent(mean)));
                }
                Rank(ko ? "평점" : "Rtg", q => q.AverageRating > 0 && q.AverageRating <= 10 ? q.AverageRating : (double?)null, true);
                Rank(ko ? "출전 분" : "Min", q => q.Minutes);
                Rank(ko ? "선발" : "Starts", q => KnownStarts(q));
            }
            section.Add(new Subheading { Text = _s.Get("cards.title") });
            section.Add(cards);
            string rankNote = cards.Cards.Any(c => c.TeamRanks.Count > 0)
                ? (ko ? " · 팀 안 순위는 90분 이상 뛴 필드 선수와 골키퍼를 따로 비교합니다."
                      : " · Ranks among outfield players or goalkeepers with 90+ minutes.") : "";
            section.Add(new Note { Text = _s.Get("cards.note") + rankNote });
        }

        private void AddGrowthChart(ReportSection section)
        {
            if (_d.PastPlayers.Count == 0) return;
            var history = _d.PastPlayers.AsEnumerable().Reverse().ToList(); // oldest first
            var chart = new GrowthChart
            {
                NameHeader = _s.Get("players.name"), SeasonsHeader = _s.Get("growthline.seasons"), TrendHeader = _s.Get("growthline.trend"),
                Caption = _s.Get("growthline.caption"),
            };
            var lines = new List<(GrowthLine Line, int Apps)>();
            foreach (var p in _d.Squad.Where(q => q.Appearances > 0))
            {
                var seasons = new List<(string Season, double Rating, int Apps, int Goals)>();
                foreach (var (season, players) in history)
                {
                    var old = players.FirstOrDefault(o => SamePlayer(o.PersonId, o.Name, p.PersonId, p.Name));
                    if (old != null && old.Appearances > 0) seasons.Add((season, old.AverageRating, old.Appearances, old.Goals));
                }
                if (seasons.Count == 0) continue;
                seasons.Add((_d.Season ?? "?", p.AverageRating, p.Appearances, p.Goals));
                var rated = seasons.Where(s => s.Rating > 0).ToList();
                string trend = "-";
                if (rated.Count >= 2)
                {
                    double change = rated[rated.Count - 1].Rating - rated[0].Rating;
                    trend = Math.Abs(change) < 0.1 ? _s.Get("growthline.flat")
                        : _s.Format(change > 0 ? "growthline.up" : "growthline.down", ("change", _s.Decimal(Math.Abs(change))));
                }
                lines.Add((new GrowthLine(p.Name, Portrait(p.Name, p.PersonId), seasons.TakeLast(6).ToList(), trend), seasons.Sum(s => s.Apps)));
            }
            if (lines.Count == 0) return;
            foreach (var line in lines.OrderByDescending(l => l.Apps).Take(8)) chart.Players.Add(line.Line);
            section.Add(new Subheading { Text = _s.Get("growthline.title") });
            section.Add(chart);
        }

        // ── Generation map ─────────────────────────────────────────────────

        private void AddGenerationMap(ReportSection section)
        {
            var squad = _d.Squad.Where(p => p.PositionLine >= 0 && p.Age > 0).ToList();
            if (squad.Count < 8) return;
            var lines = new (string Key, int From, int To)[] { ("squad.line.gk", 0, 0), ("squad.line.def", 1, 1), ("squad.line.mid", 2, 3), ("squad.line.att", 4, 5) };
            var bands = new (string Key, int From, int To)[] { ("squad.age.u21", 0, 21), ("squad.age.22", 22, 25), ("squad.age.26", 26, 29), ("generation.age.30", 30, 99) };
            var table = new Table
            {
                Headers = new[] { _s.Get("squad.line") }.Concat(bands.Select(b => _s.Get(b.Key))).ToArray(),
                Numeric = new[] { false, false, false, false, false },
                WrapText = true,
            };
            var warnings = new Bullets { Feedback = FeedbackTone.Negative };
            var good = new Bullets { Feedback = FeedbackTone.Positive };
            DateTime today = _d.Date?.Date ?? DateTime.Today;
            int games = Math.Max(1, _d.Matches.Count(m => !m.Friendly));
            foreach (var line in lines)
            {
                var group = squad.Where(p => p.PositionLine >= line.From && p.PositionLine <= line.To).ToList();
                var row = new List<string> { _s.Get(line.Key) };
                foreach (var band in bands)
                {
                    var names = group.Where(p => p.Age >= band.From && p.Age <= band.To).OrderByDescending(p => p.Minutes)
                        .Select(p => _s.Format("generation.name", ("player", p.Name), ("age", N(p.Age)))).ToList();
                    row.Add(names.Count == 0 ? "-" : string.Join(", ", names));
                }
                table.Rows.Add(row.ToArray());
                string lineName = _s.Get(line.Key);
                var core = group.Where(p => p.Appearances >= games * 0.3).ToList();
                if (core.Count > 0 && core.All(p => p.Age >= 30))
                    warnings.Items.Add(_s.Format("generation.warn.old", ("line", lineName), ("age", N(core.Min(p => p.Age) + 3))));
                if (core.Count > 0 && core.Count(p => p.ContractEnd is DateTime end && end.Date < today.AddYears(1)) * 2 >= core.Count)
                    warnings.Items.Add(_s.Format("generation.warn.contracts", ("line", lineName)));
                if (group.Count > 0 && !group.Any(p => p.Age <= 23))
                    warnings.Items.Add(_s.Format("generation.warn.noyouth", ("line", lineName)));
                var prospect = group.Where(p => p.Age <= 21 && p.Appearances >= games * 0.2).OrderByDescending(p => p.AverageRating).FirstOrDefault();
                if (prospect != null)
                    good.Items.Add(_s.Format("generation.good", ("line", lineName), ("player", prospect.Name), ("age", N(prospect.Age))));
            }
            section.Add(new Subheading { Text = _s.Get("generation.title") });
            section.Add(table);
            if (warnings.Items.Count > 0) section.Add(warnings);
            if (good.Items.Count > 0) section.Add(good);
            if (warnings.Items.Count == 0 && good.Items.Count == 0) section.Add(new Note { Text = _s.Get("generation.none") });
        }

        // ── Transfer report ────────────────────────────────────────────────

        private void AddTransferReport(ReportSection section)
        {
            var signings = new List<(string Season, SigningEntry Deal)>();
            foreach (var past in _d.PastSeasons.Where(s => s.Signings != null))
                foreach (var deal in past.Signings) signings.Add((past.Season ?? "?", deal));
            section.Add(new Subheading { Text = _s.Get("report.title") });
            if (signings.Count == 0)
            {
                section.Add(new Note { Text = _s.Get("report.none") });
                return;
            }
            var table = NewTable(new[] { "report.season", "transfers.player", "transfers.fee", "report.status", "players.apps", "players.rating" },
                false, false, true, false, true, true);
            foreach (var (season, deal) in signings.Take(15))
            {
                var now = _d.Players.FirstOrDefault(p => SamePlayer(p.PersonId, p.Name, deal.PersonId, deal.Name));
                var sold = _d.Departures.FirstOrDefault(t => SamePlayer(t.PersonId, t.Player, deal.PersonId, deal.Name));
                string status;
                if (sold != null)
                    status = sold.Loan ? _s.Get("report.status.loaned")
                        : _s.Format("report.status.sold", ("fee", sold.Fee > 0 ? Cash(sold.Fee) : _s.Get("common.free")),
                            ("result", sold.Fee > deal.Fee && deal.Fee > 0 ? _s.Get("report.profit") : ""));
                else if (now == null) status = _s.Get("report.status.gone");
                else if (now.LoanedOut) status = _s.Get("report.status.loaned");
                else if (now.Appearances >= 20 && now.AverageRating >= 7.0) status = _s.Get("report.status.star");
                else if (now.Appearances >= 10) status = _s.Get("report.status.regular");
                else status = _s.Get("report.status.bench");
                table.Rows.Add(new[] { season, deal.Name, deal.Fee > 0 ? Cash(deal.Fee) : _s.Get("common.free"), status,
                    now == null ? "-" : Apps(now), now == null ? "-" : Rating(now) });
                table.IllustrateLastRow(1, Portrait(deal.Name, deal.PersonId));
            }
            section.Add(table);
            section.Add(new Note { Text = _s.Get("report.note") });
        }

        // ── The story section ──────────────────────────────────────────────

        private ReportSection StorySection()
        {
            var section = Section("story");
            if (!_d.Unavailable.Contains("transfers")) _d.BigHits = TransferVerdicts().Count(v => v.Grade == 4);
            TeamStyle();
            AddNewspaper(section);
            try { AddYearFront(section); } catch (Exception) { /* optional extra */ }
            AddAwardsCeremony(section);
            try { AddBigMatches(section); } catch (Exception) { /* optional extra */ }
            try { AddSeasonFlow(section); } catch (Exception) { /* optional extra */ }   // motta-flow-v1
            AddTeamStyle(section);
            AddWhatIf(section);
            if (section.Blocks.Count == 0) section.Add(new Note { Text = _s.Get("common.unavailable") });
            return section;
        }
    }
}
