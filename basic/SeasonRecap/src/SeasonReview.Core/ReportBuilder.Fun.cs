using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    // v2.8: the season "wrapped" deck, the jinx report, the manager type, the FUT-style player
    // cards and eleven new achievements. Everything comes from results, dates, the squad's
    // season statistics and transfers that the report already reads.
    internal sealed partial class ReportBuilder
    {
        /// <summary>Competitive matches with a date, oldest first.</summary>
        private List<MatchResult> DatedGames() =>
            _d.Matches.Where(m => !m.Friendly && m.Date.HasValue).OrderBy(m => m.Date.Value).ToList();

        private static int PointsOf(MatchResult m) => m.Outcome == 'W' ? 3 : m.Outcome == 'D' ? 1 : 0;

        private static double Ppg(IReadOnlyCollection<MatchResult> games) => games.Count == 0 ? 0 : games.Sum(g => PointsOf(g)) / (double)games.Count;

        private string DayName(DayOfWeek day) => _s.Get("wrap.day." + (int)day);

        private string Pct(double share) => N((int)Math.Round(share * 100));

        // ── Season wrapped ─────────────────────────────────────────────────

        private ReportSection WrappedSection()
        {
            var section = Section("wrapped");
            var games = DatedGames();
            if (games.Count < 3)
            {
                section.Add(new Note { Text = _s.Get("wrap.empty") });
                return section;
            }
            var deck = new WrappedDeck
            {
                Title = _s.Format("wrap.title", ("season", _d.Season ?? "")),
                Hint = _s.Get("wrap.hint"),
                PrevLabel = _s.Get("wrap.prev"),
                NextLabel = _s.Get("wrap.next"),
                SummaryTitle = _s.Format("wrap.summary", ("club", _d.Club ?? "?"), ("season", _d.Season ?? "")),
                Footer = _s.Get("wrap.footer"),
            };
            int won = games.Count(m => m.Outcome == 'W'), drawn = games.Count(m => m.Outcome == 'D'), lost = games.Count(m => m.Outcome == 'L');
            int goalsFor = games.Sum(m => m.GoalsFor), goalsAgainst = games.Sum(m => m.GoalsAgainst);
            void Slide(string key, string big, string theme, ArtworkImage image, params (string, object)[] args) =>
                deck.Slides.Add(new WrapSlide(_s.Get("wrap." + key + ".kicker"), big, _s.Format("wrap." + key + ".title", args),
                    _s.Format("wrap." + key + ".sub", args), theme, image));
            string Score(MatchResult m) => m.GoalsFor + "-" + m.GoalsAgainst;

            Slide("intro", _d.Season ?? "", "navy", _d.Artwork?.Crest, ("club", _d.Club ?? "?"));
            Slide("games", _s.Format("wrap.games.big", ("count", N(games.Count))), "blue", null,
                ("count", N(games.Count)), ("won", N(won)), ("drawn", N(drawn)), ("lost", N(lost)), ("rate", Pct(won / (double)games.Count)));

            var bestAttack = games.OrderByDescending(m => m.GoalsFor).ThenBy(m => m.GoalsAgainst).First();
            Slide("goals", _s.Format("wrap.goals.big", ("goals", N(goalsFor))), "green", null,
                ("goals", N(goalsFor)), ("avg", _s.Decimal(Math.Round(goalsFor / (double)games.Count, 1))),
                ("opponent", bestAttack.Opponent ?? "?"), ("score", Score(bestAttack)));

            var ace = _d.Squad.Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).ThenByDescending(p => p.Assists).FirstOrDefault();
            if (ace != null)
                Slide("ace", ace.Name, "gold", _d.Artwork?.Face(ace.PersonId),
                    ("player", ace.Name), ("goals", N(ace.Goals)), ("assists", N(ace.Assists)), ("rating", Rating(ace)));

            var days = games.GroupBy(m => m.Date.Value.DayOfWeek)
                .Select(g => (Day: g.Key, Won: g.Count(m => m.Outcome == 'W'), Drawn: g.Count(m => m.Outcome == 'D'), Lost: g.Count(m => m.Outcome == 'L'), Ppg: Ppg(g.ToList())))
                .OrderByDescending(d => d.Won).ThenByDescending(d => d.Ppg).ToList();
            if (days.Count > 0 && days[0].Won >= 2)
                Slide("day", DayName(days[0].Day), "teal", null,
                    ("day", DayName(days[0].Day)), ("won", N(days[0].Won)), ("drawn", N(days[0].Drawn)), ("lost", N(days[0].Lost)));

            var months = games.GroupBy(m => (m.Date.Value.Year, m.Date.Value.Month)).Where(g => g.Count() >= 3)
                .Select(g => (g.Key.Month, Games: g.ToList())).OrderByDescending(g => Ppg(g.Games)).ThenByDescending(g => g.Games.Sum(m => m.GoalsFor)).ToList();
            if (months.Count >= 2)
            {
                var best = months[0];
                Slide("month", _s.Format("month.label", ("month", N(best.Month))), "purple", null,
                    ("month", N(best.Month)), ("won", N(best.Games.Count(m => m.Outcome == 'W'))), ("drawn", N(best.Games.Count(m => m.Outcome == 'D'))),
                    ("lost", N(best.Games.Count(m => m.Outcome == 'L'))), ("goals", N(best.Games.Sum(m => m.GoalsFor))));
            }

            var bigWin = games.Where(m => m.Outcome == 'W').OrderByDescending(m => m.GoalsFor - m.GoalsAgainst).ThenByDescending(m => m.GoalsFor).FirstOrDefault();
            if (bigWin != null)
                Slide("bigwin", Score(bigWin), "green", null, ("opponent", bigWin.Opponent ?? "?"), ("date", _s.Date(bigWin.Date)), ("competition", bigWin.Competition ?? ""));
            var worst = games.Where(m => m.Outcome == 'L').OrderByDescending(m => m.GoalsAgainst - m.GoalsFor).ThenByDescending(m => m.GoalsAgainst).FirstOrDefault();
            if (worst != null)
                Slide("worst", Score(worst), "red", null, ("opponent", worst.Opponent ?? "?"), ("date", _s.Date(worst.Date)), ("competition", worst.Competition ?? ""));

            var rival = games.Where(m => !string.IsNullOrEmpty(m.Opponent)).GroupBy(m => m.Opponent, StringComparer.OrdinalIgnoreCase)
                .OrderByDescending(g => g.Count()).FirstOrDefault();
            if (rival != null && rival.Count() >= 3)
                Slide("rival", rival.Key, "pink", null, ("opponent", rival.Key), ("count", N(rival.Count())),
                    ("won", N(rival.Count(m => m.Outcome == 'W'))), ("drawn", N(rival.Count(m => m.Outcome == 'D'))), ("lost", N(rival.Count(m => m.Outcome == 'L'))));

            int cleanSheets = games.Count(m => m.GoalsAgainst == 0);
            if (cleanSheets >= 3)
                Slide("clean", _s.Format("wrap.clean.big", ("count", N(cleanSheets))), "blue", null,
                    ("count", N(cleanSheets)), ("rate", Pct(cleanSheets / (double)games.Count)));

            int run = 0, bestRun = 0, runEnd = -1;
            for (int i = 0; i < games.Count; i++)
            {
                run = games[i].Outcome == 'W' ? run + 1 : 0;
                if (run > bestRun) { bestRun = run; runEnd = i; }
            }
            if (bestRun >= 3)
                Slide("run", _s.Format("wrap.run.big", ("count", N(bestRun))), "red", null, ("count", N(bestRun)),
                    ("from", _s.Date(games[runEnd - bestRun + 1].Date)), ("to", _s.Date(games[runEnd].Date)));

            if (ManagerTypeOf() is { } type)
                Slide("type", type.Code, "purple", null, ("name", _s.Get("mtype.name." + type.Code)), ("code", type.Code));

            var (badges, _) = SeasonAchievements();
            if (badges.Count > 0)
            {
                var top = badges.OrderByDescending(b => (int)b.Tier).ThenByDescending(b => b.Points).First();
                Slide("badges", _s.Format("wrap.badges.big", ("count", N(badges.Count))), "gold", ReportArtwork.BadgeIcon(top.Id, top.Category),
                    ("count", N(badges.Count)), ("best", top.Name), ("points", N(badges.Sum(b => b.Points))));
            }

            if (_d.LeaguePosition is int position && position > 0)
                Slide(_d.SeasonComplete ? "final" : "now", _s.Ordinal(position), "navy", _d.Artwork?.Crest,
                    ("division", _d.Division ?? ""), ("points", N(_d.PointsFromTable ?? _d.Total?.Points ?? 0)));

            deck.Summary.Add((_s.Get("wrap.sum.record"), won + "-" + drawn + "-" + lost));
            deck.Summary.Add((_s.Get("wrap.sum.goals"), goalsFor + " : " + goalsAgainst));
            if (_d.LeaguePosition is int place && place > 0) deck.Summary.Add((_s.Get("wrap.sum.position"), _s.Ordinal(place)));
            if (ace != null) deck.Summary.Add((_s.Get("wrap.sum.ace"), ace.Name + " " + N(ace.Goals)));
            if (bestRun >= 2) deck.Summary.Add((_s.Get("wrap.sum.run"), _s.Format("wrap.run.big", ("count", N(bestRun)))));
            if (ManagerTypeOf() is { } summaryType) deck.Summary.Add((_s.Get("wrap.sum.type"), summaryType.Code + " " + _s.Get("mtype.name." + summaryType.Code)));
            if (badges.Count > 0) deck.Summary.Add((_s.Get("wrap.sum.badges"), N(badges.Count)));
            try { deck.Tags.AddRange(SeasonKeywords().Take(5)); }
            catch (Exception) { /* the tags are optional */ }
            section.Add(deck);
            return section;
        }

        // ── Jinx report ────────────────────────────────────────────────────

        private void AddJinx(ReportSection section)
        {
            var games = DatedGames();
            if (games.Count < 8) return;
            double average = Ppg(games);
            var report = new JinxReport
            {
                DaysTitle = _s.Get("jinx.days"), SituationsTitle = _s.Get("jinx.situations"), FindingsTitle = _s.Get("jinx.findings"),
                Note = _s.Get("jinx.note"), AverageLabel = _s.Format("jinx.average", ("ppg", _s.Decimal(Math.Round(average, 2)))), Average = average,
            };
            var candidates = new List<(JinxRow Row, double Diff, string Id)>();
            JinxRow Row(string id, string label, List<MatchResult> list, bool finding)
            {
                double ppg = Ppg(list);
                double diff = ppg - average;
                int tone = list.Count >= 3 ? (diff >= 0.45 ? 1 : diff <= -0.45 ? -1 : 0) : 0;
                string verdict = tone == 0 ? "" : _s.Get("jinx.tone." + (tone > 0 ? "good" : "bad"));
                var row = new JinxRow(label, list.Count, list.Count(m => m.Outcome == 'W'), list.Count(m => m.Outcome == 'D'), list.Count(m => m.Outcome == 'L'),
                    Math.Round(ppg, 2), tone, verdict);
                if (finding && tone != 0) candidates.Add((row, diff, id));
                return row;
            }

            foreach (var day in games.GroupBy(m => m.Date.Value.DayOfWeek).OrderBy(g => ((int)g.Key + 6) % 7))
                report.Days.Add(Row("day", DayName(day.Key), day.ToList(), true));

            var midweek = games.Where(m => m.Date.Value.DayOfWeek is DayOfWeek.Tuesday or DayOfWeek.Wednesday or DayOfWeek.Thursday).ToList();
            var weekend = games.Where(m => m.Date.Value.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday).ToList();
            var afterCup = new List<MatchResult>();
            var afterBreak = new List<MatchResult>();
            var tight = new List<MatchResult>();
            var afterLoss = new List<MatchResult>();
            var afterWin = new List<MatchResult>();
            for (int i = 1; i < games.Count; i++)
            {
                var before = games[i - 1];
                var game = games[i];
                double gap = (game.Date.Value.Date - before.Date.Value.Date).TotalDays;
                if (game.League && !before.League) afterCup.Add(game);
                if (gap >= 10) afterBreak.Add(game);
                if (gap <= 3) tight.Add(game);
                if (before.Outcome == 'L') afterLoss.Add(game);
                if (before.Outcome == 'W') afterWin.Add(game);
            }
            foreach (var (id, list) in new[] { ("midweek", midweek), ("weekend", weekend), ("aftercup", afterCup), ("afterbreak", afterBreak),
                         ("tight", tight), ("afterloss", afterLoss), ("afterwin", afterWin) })
                if (list.Count >= 2) report.Situations.Add(Row(id, _s.Get("jinx.sit." + id), list, true));

            var worstDays = games.GroupBy(m => m.Date.Value.DayOfWeek).Where(g => g.Count() >= 3)
                .Select(g => (Day: g.Key, Ppg: Ppg(g.ToList()))).Where(x => x.Ppg < average).OrderBy(x => x.Ppg).ToList();
            _d.JinxDay = worstDays.Count > 0 ? (int)worstDays[0].Day : (int?)null;
            foreach (var (row, diff, id) in candidates.OrderByDescending(c => Math.Abs(c.Diff)).Take(3))
            {
                string key = id == "day" ? "jinx.find.day." : "jinx.find." + id + ".";
                key += row.Tone > 0 ? "good" : "bad";
                report.Findings.Add(_s.Format(key, ("label", row.Label), ("ppg", _s.Decimal(row.PointsPerGame)),
                    ("record", row.Won + "-" + row.Drawn + "-" + row.Lost)));
            }
            if (report.Findings.Count == 0) report.Findings.Add(_s.Get("jinx.find.none"));
            section.Add(new Subheading { Text = _s.Get("jinx.title"), Key = "jinx.title" });
            section.Add(report);
        }

        // ── Manager type ───────────────────────────────────────────────────

        private (string Code, List<TypeAxis> Axes)? _managerType;
        private bool _managerTypeDone;

        /// <summary>Four letters: Y/V (youth or ready-made), R/S (rotation or settled eleven),
        /// B/T (big spender or thrifty), A/D (attack or defence). Null with too few games.</summary>
        private (string Code, List<TypeAxis> Axes)? ManagerTypeOf()
        {
            if (_managerTypeDone) return _managerType;
            _managerTypeDone = true;
            var games = _d.Matches.Where(m => !m.Friendly).ToList();
            var squad = _d.Squad.Where(p => p.Appearances > 0).ToList();
            int totalApps = squad.Sum(p => p.Appearances);
            if (games.Count < 5 || totalApps == 0 || squad.Count < 11) return null;
            double Clamp(double v) => Math.Max(0, Math.Min(1, v));
            var axes = new List<TypeAxis>();

            double youth = squad.Where(p => p.Age > 0 && p.Age <= 21).Sum(p => p.Appearances) / (double)totalApps;
            axes.Add(new TypeAxis(_s.Get("mtype.pole.Y"), _s.Get("mtype.pole.V"), Clamp(youth / 0.24), youth >= 0.12,
                _s.Format("mtype.why.youth", ("pct", Pct(youth)))));

            double top11 = squad.OrderByDescending(p => p.Appearances).Take(11).Sum(p => p.Appearances) / (double)totalApps;
            axes.Add(new TypeAxis(_s.Get("mtype.pole.R"), _s.Get("mtype.pole.S"), Clamp((0.85 - top11) / 0.30), top11 < 0.70,
                _s.Format("mtype.why.rotation", ("pct", Pct(top11)))));

            double paid = _d.FeesPaid ?? _d.Arrivals.Where(t => !t.Loan).Sum(t => t.Fee);
            double received = _d.FeesReceived ?? _d.Departures.Where(t => !t.Loan).Sum(t => t.Fee);
            double spendShare = paid + received > 0 ? paid / (paid + received) : 0.3;
            axes.Add(new TypeAxis(_s.Get("mtype.pole.B"), _s.Get("mtype.pole.T"), Clamp(spendShare), paid > 0 && paid >= received * 1.2,
                _s.Format("mtype.why.spend", ("paid", _money(paid)), ("received", _money(received)))));

            double gf = games.Sum(m => m.GoalsFor) / (double)games.Count, ga = games.Sum(m => m.GoalsAgainst) / (double)games.Count;
            double attack = gf / 1.5, defence = 1.0 / Math.Max(ga, 0.4);
            double attackShare = attack / (attack + defence);
            axes.Add(new TypeAxis(_s.Get("mtype.pole.A"), _s.Get("mtype.pole.D"), Clamp(attackShare), attackShare >= 0.5,
                _s.Format("mtype.why.play", ("for", _s.Decimal(Math.Round(gf, 1))), ("against", _s.Decimal(Math.Round(ga, 1))))));

            string code = (axes[0].Left ? "Y" : "V") + (axes[1].Left ? "R" : "S") + (axes[2].Left ? "B" : "T") + (axes[3].Left ? "A" : "D");
            _managerType = (code, axes);
            _d.ManagerType = code;
            return _managerType;
        }

        private void AddManagerType(ReportSection section)
        {
            if (ManagerTypeOf() is not { } type) return;
            var card = new ManagerTypeCard
            {
                Kicker = _s.Get("mtype.kicker"),
                Code = type.Code,
                Name = _s.Get("mtype.name." + type.Code),
                Text = _s.Get("mtype.text." + type.Code),
                HistoryTitle = _s.Get("mtype.history"),
                Note = _s.Get("mtype.note"),
            };
            card.Axes.AddRange(type.Axes);
            foreach (var past in _d.PastSeasons.Where(p => !string.IsNullOrEmpty(p.ManagerType)).Take(8).Reverse())
                card.History.Add((past.Season ?? "?", past.ManagerType, _s.Has("mtype.name." + past.ManagerType) ? _s.Get("mtype.name." + past.ManagerType) : ""));
            if (card.History.Count > 0) card.History.Add((_d.Season ?? "?", type.Code, card.Name));
            section.Add(new Subheading { Text = _s.Get("mtype.title"), Key = "mtype.title" });
            section.Add(card);
        }

        // ── FUT-style player cards ─────────────────────────────────────────

        private static string FutPosition(string position, int line)
        {
            string p = (position ?? "").ToUpperInvariant();
            if (p == "GK" || line == 0) return "GK";
            if (p.StartsWith("WBL") || p == "DL") return "LB";
            if (p.StartsWith("WBR") || p == "DR") return "RB";
            if (p.StartsWith("DM")) return "CDM";
            if (p.StartsWith("D")) return "CB";
            if (p == "AML") return "LW";
            if (p == "AMR") return "RW";
            if (p.StartsWith("AM")) return "CAM";
            if (p == "ML") return "LM";
            if (p == "MR") return "RM";
            if (p.StartsWith("M")) return "CM";
            if (p.StartsWith("ST")) return "ST";
            return line switch { 1 => "CB", 2 => "CDM", 3 => "CM", 4 => "CAM", 5 => "ST", _ => "SUB" };
        }

        /// <summary>0 goalkeeper, 1 defence, 2 midfield, 3 attack (the team-of-the-season lines).</summary>
        private static int FutGroup(string pos) => pos switch
        {
            "GK" => 0,
            "CB" or "LB" or "RB" => 1,
            "LW" or "RW" or "ST" => 3,
            _ => 2,
        };

        // Card scores weigh the season by how much of it there is: a few good games early on are pulled
        // towards an ordinary rating (6.75) and towards ordinary output, so 99s only come from long,
        // outstanding seasons.
        private const double PriorRating = 6.75;

        private static double ShrunkRating(double rating, int apps) => (rating * apps + PriorRating * 6) / (apps + 6.0);

        /// <param name="group">0 goalkeeper, 1 defence, 2 midfield, 3 attack.</param>
        /// <param name="share">Share of the team's competitive games played, already damped early in the season.</param>
        /// <param name="cleanRate">The team's clean-sheet rate, already pulled towards 25% for few games.</param>
        private static int FutOverall(double rating, int apps, int goals, int assists, double nineties, double share, int group, double cleanRate)
        {
            if (rating <= 0 || apps <= 0) return 0;
            double form = (ShrunkRating(rating, apps) - 6.0) * 30;
            double expected = group switch { 3 => 0.5, 2 => 0.3, 1 => 0.1, _ => 0.02 };
            double per90 = (goals + 0.7 * assists) / (Math.Max(0.5, nineties) + 5.0);
            double output = group == 0 ? 0 : Math.Max(-1.0, Math.Min(1.5, per90 / expected - 1.0)) * 3.0;
            double trust = Math.Max(0, Math.Min(1.0, share)) * 3.0;
            double defence = group <= 1 ? Math.Max(-1.5, Math.Min(3.0, (cleanRate - 0.25) * 10.0)) : 0.0;
            return (int)Math.Max(45, Math.Min(97, Math.Round(40 + form + output + trust + defence)));
        }

        private static int FutTier(int overall) => overall >= 85 ? 4 : overall >= 80 ? 3 : overall >= 75 ? 2 : overall >= 65 ? 1 : 0;

        private List<FutCard> _futCards;

        private List<FutCard> FutCards()
        {
            if (_futCards != null) return _futCards;
            _futCards = new List<FutCard>();
            var games = _d.Matches.Where(m => !m.Friendly).ToList();
            int competitive = Math.Max(1, _d.CompetitiveMatches > 0 ? _d.CompetitiveMatches : games.Count);
            if (games.Count == 0) return _futCards;
            // Team numbers pulled towards ordinary values while there are few games.
            double againstPerGame = (games.Sum(m => m.GoalsAgainst) + 1.3 * 4) / (games.Count + 4.0);
            double cleanRate = (games.Count(m => m.GoalsAgainst == 0) + 0.25 * 4) / (games.Count + 4.0);
            double seasonWeight = Math.Min(1.0, games.Count / 8.0);
            int minimum = Math.Max(3, competitive / 6);
            var players = _d.Squad.Where(p => !p.LoanedOut && !string.IsNullOrWhiteSpace(p.Name) && p.AverageRating > 0 && p.Appearances >= minimum).ToList();
            if (players.Count == 0) return _futCards;

            var mvp = _d.PlayerOfTheSeason;
            var boot = players.Where(p => p.Goals >= 5).OrderByDescending(p => p.Goals).ThenByDescending(p => p.AverageRating).FirstOrDefault();
            var previous = _d.PreviousPlayers ?? new List<PlayerSnapshot>();
            int previousTop = previous.Count > 0 ? Math.Max(1, previous.Max(p => p.Appearances)) : 1;
            int Clamp(double v) => (int)Math.Max(20, Math.Min(97, Math.Round(v)));
            double Part(double value, double full) => Math.Max(0, Math.Min(1.0, value / full));

            var built = new List<(PlayerSeason Player, FutCard Card)>();
            foreach (var p in players)
            {
                string position = FutPosition(p.Position, p.PositionLine);
                if (position == "SUB")
                    position = p.Goals >= p.Appearances * 0.3 ? "ST" : p.Assists >= p.Appearances * 0.25 ? "CAM" : "CM";
                int group = FutGroup(position);
                bool keeper = group == 0;
                double nineties = p.Minutes > 0 ? Math.Max(0.5, p.Minutes / 90.0) : Math.Max(0.5, p.Appearances * 0.85);
                double share = Math.Min(1.0, p.Appearances / (double)competitive) * seasonWeight;
                int overall = FutOverall(p.AverageRating, p.Appearances, p.Goals, p.Assists, nineties, share, group, cleanRate);
                int starts = p.Starts ?? p.LineupStarts;
                double startShare = (Math.Min(starts, p.Appearances) + 0.5 * 2) / (p.Appearances + 2.0);
                var stats = new List<FutStat>();
                if (keeper)
                {
                    stats.Add(new FutStat(_s.Get("fut.stat.clean"), Clamp(30 + 65 * Part(cleanRate, 0.5))));
                    stats.Add(new FutStat(_s.Get("fut.stat.wall"), Clamp(95 - 30 * againstPerGame)));
                }
                else
                {
                    stats.Add(new FutStat(_s.Get("fut.stat.goals"), Clamp(35 + 60 * Part(p.Goals / (nineties + 4.0), 0.7))));
                    stats.Add(new FutStat(_s.Get("fut.stat.assists"), Clamp(35 + 60 * Part(p.Assists / (nineties + 4.0), 0.45))));
                }
                stats.Add(new FutStat(_s.Get("fut.stat.form"), Clamp(40 + (ShrunkRating(p.AverageRating, p.Appearances) - 6.0) * 30)));
                stats.Add(new FutStat(_s.Get("fut.stat.apps"), Clamp(30 + 65 * share)));
                stats.Add(new FutStat(_s.Get("fut.stat.starts"), Clamp(30 + 65 * startShare)));
                stats.Add(new FutStat(_s.Get("fut.stat.exp"), Clamp(p.Age > 0 ? 30 + (p.Age - 16) * 3.5 : 50)));

                int? delta = null;
                var before = previous.FirstOrDefault(s => p.PersonId != null && s.PersonId == p.PersonId)
                    ?? previous.FirstOrDefault(s => string.Equals(s.Name, p.Name, StringComparison.OrdinalIgnoreCase));
                if (before != null && before.Appearances >= 3 && before.AverageRating > 0)
                {
                    int old = PastOverall(before, previousTop, group) ?? overall;
                    delta = overall - old;
                }

                string kind = "normal";
                bool isMvp = mvp != null && (mvp.PersonId != null && mvp.PersonId == p.PersonId || string.Equals(mvp.Name, p.Name, StringComparison.OrdinalIgnoreCase));
                if (isMvp) kind = "mvp";
                else if (boot == p) kind = "boot";
                else if (p.Age > 0 && p.Age <= 21 && overall >= 68) kind = "future";
                string line1 = _s.Format("fut.line1", ("apps", N(p.Appearances)), ("goals", N(p.Goals)), ("assists", N(p.Assists)));
                string line2 = _s.Format("fut.line2", ("rating", Rating(p)), ("age", N(p.Age)));
                built.Add((p, new FutCard(p.Name, position, overall, FutTier(overall), kind, null, stats, _d.Artwork?.Face(p.PersonId), group, delta, line1, line2)));
            }

            // Team of the season: 1-4-3-3 by the best cards of each line; missing places from the rest.
            var tots = new HashSet<string>(StringComparer.Ordinal);
            int[] wanted = { 1, 4, 3, 3 };
            var ordered = built.OrderByDescending(b => b.Card.Overall).ThenByDescending(b => b.Player.Appearances).ToList();
            var picked = new List<FutCard>[4] { new(), new(), new(), new() };
            for (int g = 0; g < 4; g++)
                foreach (var b in ordered.Where(o => o.Card.Line == g && !tots.Contains(o.Card.Name)).Take(wanted[g]))
                {
                    tots.Add(b.Card.Name);
                    picked[g].Add(b.Card);
                }
            for (int g = 1; g < 4; g++)
                foreach (var b in ordered.Where(o => o.Card.Line != 0 && !tots.Contains(o.Card.Name)).Take(wanted[g] - picked[g].Count))
                {
                    tots.Add(b.Card.Name);
                    picked[g].Add(b.Card);
                }
            bool hasTots = picked.Sum(l => l.Count) >= 11;

            string Label(FutCard c) => c.Kind == "normal" ? _s.Get("fut.tier." + c.Tier) : _s.Get("fut.kind." + c.Kind);
            foreach (var (player, card) in ordered)
            {
                var final = card;
                if (hasTots && card.Kind is "normal" or "future" && tots.Contains(card.Name)) final = card with { Kind = "tots" };
                _futCards.Add(final with { KindLabel = Label(final) });
            }
            _d.Tots.Clear();
            if (hasTots)
                foreach (var tc in picked.SelectMany(l => l))
                {
                    var source = built.First(b => b.Card.Name == tc.Name).Player;
                    var shown = _futCards.First(f => f.Name == tc.Name);
                    _d.Tots.Add(new TotsEntry { Name = tc.Name, PersonId = source.PersonId, Position = tc.Position, Overall = tc.Overall, Kind = shown.Kind });
                }
            _futTots = hasTots ? picked.Select(line => line.Select(c => _futCards.First(f => f.Name == c.Name)).ToList()).ToList() : null;
            return _futCards;
        }

        private List<List<FutCard>> _futTots;

        private ReportSection FutSection()
        {
            var section = Section("fut");
            var cards = FutCards();
            if (cards.Count < 3)
            {
                section.Add(new Note { Text = _s.Get("fut.empty") });
                return section;
            }
            string seasonLabel = _d.Season ?? "";
            var squad = new FutSquad
            {
                MvpTitle = _s.Get("fut.mvp"), TotsTitle = _s.Get("fut.tots"), Formation = "4-3-3", SeasonLabel = seasonLabel,
                Mvp = cards.FirstOrDefault(c => c.Kind == "mvp") ?? cards[0],
                SaveMvpLabel = _s.Get("fut.save.mvp"), SaveTotsLabel = _s.Get("fut.save.tots"), ClubName = _d.Club ?? "",
            };
            if (BuildFutPack(squad.Mvp) is { } pack) section.Add(pack);
            if (_futTots != null) squad.Lines.AddRange(_futTots);
            section.Add(new Subheading { Text = _s.Get("fut.squad.title"), Key = "fut.squad.title" });
            section.Add(squad);

            var binder = new FutBinder { SeasonLabel = seasonLabel, Note = _s.Get("fut.note") };
            for (int t = 0; t <= 4; t++) binder.TierNames.Add(_s.Get("fut.tier." + t));
            binder.Cards.AddRange(cards);
            var counts = new List<string>();
            int special = cards.Count(c => c.Kind != "normal");
            if (special > 0) counts.Add(_s.Format("fut.count.special", ("count", N(special))));
            for (int t = 4; t >= 0; t--)
            {
                int n = cards.Count(c => c.Kind == "normal" && c.Tier == t);
                if (n > 0) counts.Add(_s.Get("fut.tier." + t) + " " + N(n));
            }
            binder.Summary = _s.Format("fut.summary", ("count", N(cards.Count)), ("detail", string.Join(" · ", counts)));
            section.Add(new Subheading { Text = _s.Format("fut.binder.title", ("count", N(cards.Count))), Key = "fut.binder.title" });
            section.Add(binder);

            var movers = new FutMovers { UpTitle = _s.Get("fut.up"), DownTitle = _s.Get("fut.down") };
            foreach (var c in cards.Where(x => x.Delta is int d && d >= 2).OrderByDescending(x => x.Delta).Take(4)) movers.Up.Add((c, c.Overall - c.Delta.Value));
            foreach (var c in cards.Where(x => x.Delta is int d && d <= -2).OrderBy(x => x.Delta).Take(3)) movers.Down.Add((c, c.Overall - c.Delta.Value));
            if (movers.Up.Count + movers.Down.Count > 0)
            {
                section.Add(new Subheading { Text = _s.Get("fut.movers.title"), Key = "fut.movers.title" });
                section.Add(movers);
            }
            Safe(() => AddFutTrend(section));
            Safe(() => AddTotsHall(section));
            section.Add(new Note { Text = _s.Get("fut.note") });
            return section;
        }

        // ── New achievements ───────────────────────────────────────────────

        private void FunBadges(Func<string, BadgeTier, (string Name, object Value)[], Badge> add,
            Action<string, double, double[], (string Name, object Value)[]> tiers)
        {
            var games = DatedGames();
            if (games.Count == 0) return;

            // 777: the league record passes exactly 7 wins, 7 draws and 7 defeats.
            int w = 0, dr = 0, l = 0;
            foreach (var m in games.Where(g => g.League))
            {
                if (m.Outcome == 'W') w++; else if (m.Outcome == 'D') dr++; else l++;
                if (w == 7 && dr == 7 && l == 7) { add("triple7", BadgeTier.Gold, Array.Empty<(string, object)>()); break; }
            }

            // Points equal to goals scored in the league.
            if (_d.Total is { Played: >= 20 } total && total.Points == total.GoalsFor)
                add("numbergod", BadgeTier.Gold, new (string, object)[] { ("count", N(total.Points)) });

            // Three blanks in a row, then four or more.
            for (int i = 3; i < games.Count; i++)
                if (games[i].GoalsFor >= 4 && games[i - 1].GoalsFor == 0 && games[i - 2].GoalsFor == 0 && games[i - 3].GoalsFor == 0)
                {
                    add("rainfall", BadgeTier.Bronze, new (string, object)[] { ("opponent", games[i].Opponent ?? "?"), ("score", games[i].GoalsFor + "-" + games[i].GoalsAgainst) });
                    break;
                }

            int midweekWins = games.Count(m => m.Outcome == 'W' && m.Date.Value.DayOfWeek is DayOfWeek.Tuesday or DayOfWeek.Wednesday or DayOfWeek.Thursday);
            if (midweekWins > 0) tiers("midweekwins", midweekWins, new double[] { 5, 8, 12 }, new (string, object)[] { ("count", N(midweekWins)) });

            void Unbeaten(string id, params int[] monthsOfYear)
            {
                var spell = games.Where(m => monthsOfYear.Contains(m.Date.Value.Month)).ToList();
                if (spell.Count >= 6 && spell.All(m => m.Outcome != 'L'))
                    add(id, BadgeTier.Silver, new (string, object)[] { ("count", N(spell.Count)), ("won", N(spell.Count(m => m.Outcome == 'W'))) });
            }
            Unbeaten("autumn", 9, 10, 11);
            Unbeaten("spring", 3, 4, 5);

            var months = games.GroupBy(m => (m.Date.Value.Year, m.Date.Value.Month)).Select(g => (g.Key.Year, g.Key.Month, Games: g.ToList())).ToList();
            var full = months.Where(m => m.Games.Count >= 3).ToList();
            if (full.Count >= 3)
            {
                var december = full.FirstOrDefault(m => m.Month == 12);
                if (december.Games != null && full.All(m => m.Month == 12 || Ppg(m.Games) < Ppg(december.Games)))
                    add("yearend", BadgeTier.Bronze, new (string, object)[] { ("points", N(december.Games.Sum(g => PointsOf(g)))) });
            }
            if (months.Count >= 6 && months.All(m => m.Games[0].Outcome == 'W'))
                add("firstofmonth", BadgeTier.Gold, new (string, object)[] { ("count", N(months.Count)) });

            int narrowWins = games.Count(m => m.GoalsFor - m.GoalsAgainst == 1);
            if (narrowWins >= 10 && games.All(m => m.GoalsAgainst - m.GoalsFor != 1))
                add("coldblood", BadgeTier.Silver, new (string, object)[] { ("count", N(narrowWins)) });

            for (int i = 2; i < games.Count; i++)
                if (games[i].Outcome == 'W' && games[i - 1].Outcome == 'W' && games[i - 2].Outcome == 'W' &&
                    (games[i].Date.Value.Date - games[i - 2].Date.Value.Date).TotalDays <= 6)
                {
                    add("weekthree", BadgeTier.Bronze, new (string, object)[] { ("date", _s.Date(games[i].Date)) });
                    break;
                }

            Safe(() => MoreFunBadges(add));
            Safe(() => FunBadges3(add, tiers));
            for (int i = 1; i < months.Count; i++)
            {
                var (_, _, before) = months[i - 1];
                var (_, month, after) = months[i];
                if (before.Count >= 3 && after.Count >= 3 && Ppg(before) < 1.0 && Ppg(after) >= 2.5)
                {
                    add("revival", BadgeTier.Silver, new (string, object)[] { ("month", N(month)) });
                    break;
                }
            }
        }
    }
}
