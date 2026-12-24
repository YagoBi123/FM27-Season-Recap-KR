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

                // With the game's attributes the card is FIFA-like: six face stats from the attributes,
                // an overall weighted for the position, and this season's form on top (-3 to +6).
                string formTag = null;
                bool fromAttributes = p.Attributes != null && p.Attributes.Count >= PlayerAttributes.Needed;
                if (fromAttributes)
                {
                    var face = PlayerAttributes.FaceStats(p.Attributes, keeper);
                    int baseOverall = PlayerAttributes.Overall(p.Attributes, face, position);
                    int form = p.Appearances >= 3 && p.AverageRating > 0
                        ? (int)Math.Round(Math.Max(-3, Math.Min(6, (ShrunkRating(p.AverageRating, p.Appearances) - 6.8) * 6))) : 0;
                    overall = Math.Max(40, Math.Min(99, baseOverall + form));
                    string[] keys = keeper ? new[] { "div", "han", "kic", "ref", "spd", "pos" } : new[] { "pac", "sho", "pas", "dri", "def", "phy" };
                    stats = keys.Select((key, i) => new FutStat(_s.Get("fut.stat." + key), face[i])).ToList();
                    formTag = _s.Format("fut.formtag", ("base", N(baseOverall)), ("value", (form >= 0 ? "+" : "") + N(form)));
                    _futFromAttributes = true;
                }
                p.CardOverall = fromAttributes ? overall : null;

                int? delta = null;
                var before = previous.FirstOrDefault(s => p.PersonId != null && s.PersonId == p.PersonId)
                    ?? previous.FirstOrDefault(s => string.Equals(s.Name, p.Name, StringComparison.OrdinalIgnoreCase));
                if (before != null && before.Appearances >= 3 && before.AverageRating > 0)
                {
                    // Cards from attributes compare only with cards from attributes.
                    int? old = fromAttributes ? before.CardOverall : before.CardOverall == null ? PastOverall(before, previousTop, group) : null;
                    if (old is int was) delta = overall - was;
                }

                string kind = "normal";
                bool isMvp = mvp != null && (mvp.PersonId != null && mvp.PersonId == p.PersonId || string.Equals(mvp.Name, p.Name, StringComparison.OrdinalIgnoreCase));
                if (isMvp) kind = "mvp";
                else if (boot == p) kind = "boot";
                else if (p.Age > 0 && p.Age <= 21 && overall >= 68) kind = "future";
                string line1 = _s.Format("fut.line1", ("apps", N(p.Appearances)), ("goals", N(p.Goals)), ("assists", N(p.Assists)));
                string line2 = _s.Format("fut.line2", ("rating", Rating(p)), ("age", N(p.Age))) + (formTag == null ? "" : " · " + formTag);
                built.Add((p, new FutCard(p.Name, position, overall, FutTier(overall), kind, null, stats, _d.Artwork?.Face(p.PersonId), group, delta, line1, line2)));
            }

            // Team of the season in the shape the manager used most, then 4-3-3, 4-2-3-1 and 4-4-2.
            // The first shape that can be filled decides who is TOTS; the others are other views of it.
            var cardsOnly = built.Select(b => b.Card).ToList();
            var shapes = new List<(string Formation, bool Mine, List<List<FutCard>> Lines, int[][] Sides)>();
            foreach (var (formation, mine, rows, sides) in TotsShapes())
                if (PickTots(cardsOnly, rows) is { } lines) shapes.Add((formation, mine, lines, sides));
            bool hasTots = shapes.Count > 0;
            var tots = new HashSet<string>(StringComparer.Ordinal);
            if (hasTots) foreach (var c in shapes[0].Lines.SelectMany(l => l)) tots.Add(c.Name);
            var ordered = built.OrderByDescending(b => b.Card.Overall).ThenByDescending(b => b.Player.Appearances).ToList();

            string Label(FutCard c) => c.Kind == "normal" ? _s.Get("fut.tier." + c.Tier) : _s.Get("fut.kind." + c.Kind);
            foreach (var (player, card) in ordered)
            {
                var final = card;
                if (hasTots && card.Kind is "normal" or "future" && tots.Contains(card.Name)) final = card with { Kind = "tots" };
                _futCards.Add(final with { KindLabel = Label(final) });
            }
            _d.Tots.Clear();
            if (hasTots)
                foreach (var tc in shapes[0].Lines.SelectMany(l => l))
                {
                    var source = built.First(b => b.Card.Name == tc.Name).Player;
                    var shown = _futCards.First(f => f.Name == tc.Name);
                    _d.Tots.Add(new TotsEntry { Name = tc.Name, PersonId = source.PersonId, Position = tc.Position, Overall = tc.Overall, Kind = shown.Kind });
                }
            // Cards as shown: a player picked only in another shape still gets the TOTS look there.
            FutCard Shown(FutCard c)
            {
                var card = _futCards.First(f => f.Name == c.Name);
                if (card.Kind is "normal" or "future") card = card with { Kind = "tots", KindLabel = _s.Get("fut.kind.tots") };
                return card;
            }
            _futShapes = shapes.Select(shape => (shape.Formation, shape.Mine, shape.Lines.Select(line => line.Select(Shown).ToList()).ToList(), shape.Sides)).ToList();
            _futTots = hasTots ? _futShapes[0].Lines : null;
            return _futCards;
        }

        private List<List<FutCard>> _futTots;
        private bool _futFromAttributes;

        /// <summary>How the card numbers are made, in three small tables: stats, overall, form.</summary>
        private void AddFutGuide(ReportSection section)
        {
            if (!_futFromAttributes) return;
            section.Add(new Subheading { Text = _s.Get("fut.guide.title"), Key = "fut.guide.title" });
            section.Add(new Paragraph { Text = _s.Get("fut.guide.scale") });
            string Recipe((string Name, double Weight)[] parts) =>
                string.Join(" · ", parts.Select(part => _s.Get("fut.attr." + part.Name) + " " + N((int)Math.Round(part.Weight * 100)) + "%"));
            var stats = new Table { Headers = new[] { _s.Get("fut.guide.h.stat"), _s.Get("fut.guide.h.from") } };
            foreach (var (key, parts) in PlayerAttributes.FieldRecipes) stats.Rows.Add(new[] { _s.Get("fut.stat." + key), Recipe(parts) });
            foreach (var (key, parts) in PlayerAttributes.KeeperRecipes) stats.Rows.Add(new[] { "GK " + _s.Get("fut.stat." + key), Recipe(parts) });
            section.Add(stats);
            var fieldKeys = PlayerAttributes.FieldRecipes.Select(r => r.Key).ToArray();
            var keeperKeys = PlayerAttributes.KeeperRecipes.Select(r => r.Key).ToArray();
            var overall = new Table { Headers = new[] { _s.Get("fut.guide.h.pos"), _s.Get("fut.guide.h.weights") } };
            foreach (var (positions, weights) in PlayerAttributes.OverallWeights)
            {
                var keys = positions == "GK" ? keeperKeys : fieldKeys;
                var parts = weights.Select((w, i) => (Key: keys[i], W: w)).Where(x => x.W > 0).OrderByDescending(x => x.W)
                    .Select(x => _s.Get("fut.stat." + x.Key) + " " + N((int)Math.Round(x.W * 100)) + "%");
                overall.Rows.Add(new[] { positions, string.Join(" · ", parts) });
            }
            section.Add(overall);
            section.Add(new Bullets { Items = { _s.Get("fut.guide.mind"), _s.Get("fut.guide.form"), _s.Get("fut.guide.tiers"), _s.Get("fut.guide.fallback") } });
        }
        private List<(string Formation, bool Mine, List<List<FutCard>> Lines, int[][] Sides)> _futShapes = new();

        private static readonly string[] StandardShapes = { "4-3-3", "4-2-3-1", "4-4-2" };

        /// <summary>The shapes the team of the season can be shown in: the manager's own first
        /// (from the most used starting eleven), then the usual three. Rows are goalkeeper first,
        /// each row's places from left to right.</summary>
        private List<(string Formation, bool Mine, string[][] Rows, int[][] Sides)> TotsShapes()
        {
            var list = new List<(string, bool, string[][], int[][])>();
            // The manager's own eleven, place by place: each slot of the most used starting
            // eleven keeps its position and its side of the pitch (left-centre DM, right-centre CM...).
            if (OwnSlots() is { } own)
                list.Add((own.Label, true, own.Rows, own.Sides));
            else if (OwnShape() is { } mine)
                list.Add((string.Join("-", mine), true, ShapeRows(mine), null));
            foreach (var standard in StandardShapes)
            {
                if (list.Count > 0 && list[0].Item1 == standard && list[0].Item4 == null) continue;
                list.Add((standard, false, ShapeRows(standard.Split('-').Select(int.Parse).ToArray()), null));
            }
            return list;
        }

        /// <summary>The slots of the most used starting eleven, goalkeeper first, each line from left
        /// to right with its side (-2 left ... 2 right); null when the eleven is not fully known.</summary>
        private (string Label, string[][] Rows, int[][] Sides)? OwnSlots()
        {
            var lineup = _d.MatchLineup ?? _d.Details?.Lineup;
            if (lineup?.HasCompletePitch != true || lineup.MatchesWithLineup <= 0) return null;
            var lines = lineup.Players.GroupBy(p => p.Line ?? 0).OrderBy(g => g.Key)
                .Select(g => g.OrderBy(p => p.IndexAcrossPitch).ToArray()).ToArray();
            if (lines.Length < 3 || lines[0].Length != 1) return null;
            var rows = lines.Select(line => line.Select(p => FutPosition(p.Position, p.Line ?? 0)).Select(code => code == "SUB" ? "CM" : code).ToArray()).ToArray();
            var sides = lines.Select(line => line.Select(p => Math.Max(-2, Math.Min(2, p.IndexAcrossPitch))).ToArray()).ToArray();
            rows[0] = new[] { "GK" };
            string numeric = string.Join("-", lines.Skip(1).Select(line => line.Length));
            string declared = lineup.ShownFormation;
            string label = !string.IsNullOrWhiteSpace(declared) && declared.Any(char.IsDigit) ? declared.Trim() : numeric;
            return (label, rows, sides);
        }

        /// <summary>Outfield lines of the most used starting eleven, back to front (e.g. 4,2,3,1), or null.</summary>
        private int[] OwnShape()
        {
            var lineup = _d.MatchLineup ?? _d.Details?.Lineup;
            int[] counts = null;
            if (lineup?.HasCompletePitch == true)
                counts = lineup.Players.Where(p => p.Line > 0).GroupBy(p => p.Line).OrderBy(g => g.Key).Select(g => g.Count()).ToArray();
            if ((counts == null || counts.Sum() != 10) && lineup?.Formation is string text)
            {
                var token = System.Text.RegularExpressions.Regex.Match(text, @"\d(?:\s*[-–]\s*\d){1,4}").Value;
                counts = token.Length == 0 ? null : System.Text.RegularExpressions.Regex.Matches(token, @"\d").Select(m => int.Parse(m.Value)).ToArray();
            }
            if (counts == null || counts.Length < 2 || counts.Length > 5 || counts.Sum() != 10 || counts.Any(c => c < 1 || c > 5)) return null;
            return counts;
        }

        private static string[][] ShapeRows(int[] outfield)
        {
            var rows = new List<string[]> { new[] { "GK" } };
            int last = outfield.Length - 1;
            for (int i = 0; i < outfield.Length; i++)
            {
                int n = outfield[i];
                string[] row;
                if (i == 0) row = n switch { 2 => new[] { "CB", "CB" }, 3 => new[] { "CB", "CB", "CB" }, 4 => new[] { "LB", "CB", "CB", "RB" }, _ => new[] { "LB", "CB", "CB", "CB", "RB" } };
                else if (i == last) row = n switch { 1 => new[] { "ST" }, 2 => new[] { "ST", "ST" }, 3 => new[] { "LW", "ST", "RW" }, 4 => new[] { "LW", "ST", "ST", "RW" }, _ => new[] { "LW", "CAM", "ST", "CAM", "RW" } };
                else
                {
                    bool deep = i == 1 && last > 2, high = i == last - 1 && last > 2;
                    string centre = deep ? "CDM" : high ? "CAM" : "CM";
                    row = n switch
                    {
                        1 => new[] { centre },
                        2 => new[] { centre, centre },
                        3 => high ? new[] { "LW", "CAM", "RW" } : new[] { "CM", deep ? "CDM" : "CM", "CM" },
                        4 => new[] { "LM", centre, centre, "RM" },
                        _ => new[] { "LM", "CM", centre, "CM", "RM" },
                    };
                }
                rows.Add(row);
            }
            return rows.ToArray();
        }

        private static readonly Dictionary<string, string[]> NearPositions = new()
        {
            ["LB"] = new[] { "LM" }, ["RB"] = new[] { "RM" }, ["CB"] = new[] { "CDM" },
            ["CDM"] = new[] { "CM", "CB" }, ["CM"] = new[] { "CDM", "CAM" }, ["CAM"] = new[] { "CM", "LW", "RW", "ST" },
            ["LM"] = new[] { "LW", "LB" }, ["RM"] = new[] { "RW", "RB" },
            ["LW"] = new[] { "LM", "RW", "ST", "CAM" }, ["RW"] = new[] { "RM", "LW", "ST", "CAM" }, ["ST"] = new[] { "CAM", "LW", "RW" },
        };

        /// <summary>The best eleven for the given places: each place takes the strongest card,
        /// with a bonus for a player of that very position (or a near one). Null without eleven players.</summary>
        private static List<List<FutCard>> PickTots(List<FutCard> cards, string[][] rows)
        {
            int Fit(string place, FutCard card)
            {
                if (card.Position == place) return 12;
                if (NearPositions.TryGetValue(place, out var near) && near.Contains(card.Position)) return 6;
                return FutGroup(place) == card.Line ? 2 : 0;
            }
            var places = rows.SelectMany((row, r) => row.Select((place, i) => (Row: r, Index: i, Place: place))).ToList();
            // Scarce places first, so a lone left-back is not spent in midfield.
            places = places.OrderBy(slot => slot.Place == "GK" ? 0 : 1)
                .ThenBy(slot => cards.Count(c => c.Position == slot.Place)).ToList();
            var chosen = rows.Select(row => new FutCard[row.Length]).ToArray();
            var used = new HashSet<FutCard>();
            foreach (var slot in places)
            {
                bool keeper = slot.Place == "GK";
                var best = cards.Where(c => !used.Contains(c) && (c.Position == "GK") == keeper)
                    .OrderByDescending(c => c.Overall + Fit(slot.Place, c)).ThenByDescending(c => c.Overall).FirstOrDefault();
                if (best == null) return null;
                used.Add(best);
                chosen[slot.Row][slot.Index] = best;
            }
            return chosen.Select(row => row.ToList()).ToList();
        }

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
                MvpTitle = _s.Get("fut.mvp"), TotsTitle = _s.Get("fut.tots"), Formation = _futShapes.Count > 0 ? _futShapes[0].Formation : "4-3-3", SeasonLabel = seasonLabel,
                MineLabel = _s.Get("fut.shape.mine"),
                Mvp = cards.FirstOrDefault(c => c.Kind == "mvp") ?? cards[0],
                SaveMvpLabel = _s.Get("fut.save.mvp"), SaveTotsLabel = _s.Get("fut.save.tots"), ClubName = _d.Club ?? "",
            };
            if (BuildFutPack(squad.Mvp) is { } pack) section.Add(pack);
            if (_futTots != null) squad.Lines.AddRange(_futTots);
            foreach (var (formation, mine, lines, sides) in _futShapes) squad.Shapes.Add(new FutShape { Formation = formation, Mine = mine, Lines = lines, Sides = sides });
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
            Safe(() => AddFutGuide(section));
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
