using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    // Manager rating, achievements, season comparison, transfer verdicts,
    // wage value and the squad's age and depth.
    internal sealed partial class ReportBuilder
    {
        private ManagerScore _managerScore;
        private ManagerScore Score => _managerScore ??= ManagerRating.Compute(_d);

        private List<MatchResult> LeagueMatches() => _d.Matches.Where(m => m.League && !m.Friendly).ToList();

        private string Decimal1(double value) =>
            value.ToString("0.0", CultureInfo.InvariantCulture).Replace(".", _s.Get("format.decimal"));

        private string Signed1(double value) => (value > 0 ? "+" : "") + Decimal1(value);

        // ── Manager rating ─────────────────────────────────────────────────

        private void AddManagerRating(ReportSection section)
        {
            if (_d.Total == null) return;
            // mgrcard-v1: the six-subject 감독 성적표 takes this place once it can be scored (the same card as 야고비's 기록실);
            // the five-part rating stays for the early weeks and keeps feeding the career pages' season scores.
            if (Subjects().Total != null) { AddSubjectCard(section); return; }
            var score = Score;
            section.Add(new Subheading { Text = _s.Get("rating.title"), Key = "rating.title" });
            var facts = new Facts();
            facts.Items.Add((_s.Get("rating.total"), _s.Format("rating.total.value", ("grade", score.Grade), ("score", N(score.Total)))));
            foreach (var part in score.Parts)
                facts.Items.Add((_s.Get(part.Key), _s.Format("rating.part.value", ("score", N(part.Score)), ("max", N(part.Max)))));
            section.Add(facts);
            section.Add(new Note { Text = _s.Get("rating.note") });
        }

        // ── Achievements ───────────────────────────────────────────────────

        /// <summary>
        /// Achievements that, once reached during the season, cannot be lost again by the end of
        /// it (counts and runs only grow). Only these are announced before the season ends.
        /// </summary>
        internal static readonly HashSet<string> InSeasonBadges = new(StringComparer.Ordinal)
        {
            "champion", "treble", "double", "cupwinner", "points", "goals", "winrun", "unbeatenrun", "thrashing",
            "cleansheets", "cleanrun", "scoringrun", "bigwins", "goalfest", "narrowwins", "doubles", "thriller", "flyingstart",
            "leader", "penalties", "cupfighter", "cupgoals", "marathon", "goalmachine", "playmaker", "allrounder", "duo",
            "assistspread", "strikeforce", "spreadgoals", "freshblood", "squadgame", "teenregular", "ageless", "babyface",
            "scoringdefender", "keeperpoints", "bigsigning", "bigsale", "bigspender", "loannetwork", "newboys", "revolvingdoor",
            "wintershopping", "deadlineday", "recordbreaker", "cabinet", "dynasty", "loyalty", "collector", "seventh",
            "perfectmonth", "christmas", "revenge", "beateveryone", "favouritescore", "wilddraw", "nilnil", "rollercoaster",
            "yoyo", "penaltycurse", "cruelmonth", "nightmare", "drawmasters", "veteran",
            "clubwins", "clubgoals", "clubpoints", "clubtitles", "clubcleansheets", "clubbadges",
            "legendgoals", "legendassists", "legendapps", "legendseasons",
            "freeagents", "loanarmy", "regularpartner", "onenil", "goalcarnival", "journeyman", "careerseasons",
            "careertrophies", "titlesacross", "homecoming", "divisions", "grassroots", "newjob", "instantimpact",
            "cleanwins", "busymonth", "rivalbeaten", "debutgoals", "goldenboot", "careerwins", "toptier", "banana", "formerclub", "allscores", "christmaslast", "oneclubman", "homegrown",
            "heavenhell", "drawtrain", "youngguns", "workhorse", "firsttrophy", "sameleague", "newyearwin", "boxingday", "aprilfool", "friday13",
            "copycat", "scorelose", "slowstart", "oldmaster", "titlefactory", "trophyrun", "keywordcollector", "nemesisbeaten", "regularvictim",
            "newyearbig", "weekendhangover", "monthoff", "cleanset", "rocketstart", "fatherson", "loanhero", "nosanta", "nemesisnew", "drought", "goalrain", "sameopp", "cleanmonth", "scorelessmonth", "zigzag", "pelescore", "fourfour", "mondayman", "spicyaway", "leapday", "pepero", "coldhot", "soclose", "firstclubtitle", "goldenera", "heartattack", "drawcollector", "rollercoasterticket", "dayoff", "dejavu", "valentine", "halloween", "awayrun", "awaywall", "sejong", "runnerups", "academy", "bosman", "loanlord", "merchant", "deadlinemadness", "nomad",
            "birthday", "topandbottom", "elevator", "everyonescores", "oldandsea", "profitsale", "prodigalson",
            "triple7", "rainfall", "midweekwins", "weekthree", "conquest", "droughtend",
        };

        /// <summary>Tier thresholds (bronze, silver, gold, legend) of every stepped achievement, for the condition text.</summary>
        private static readonly Dictionary<string, double[]> BadgeStepTable = new(StringComparer.Ordinal)
        {
            ["underdog"] = new double[] { 5, 8, 12, 16 },
            ["points"] = new double[] { 80, 90, 100, 105 },
            ["goals"] = new double[] { 70, 85, 100, 120 },
            ["goaldiff"] = new double[] { 30, 45, 60, 80 },
            ["winrun"] = new double[] { 5, 7, 10, 15 },
            ["unbeatenrun"] = new double[] { 10, 15, 20, 30 },
            ["cleansheets"] = new double[] { 10, 15, 20, 25 },
            ["leader"] = new double[] { 5, 10, 20, 30 },
            ["goalmachine"] = new double[] { 20, 25, 30, 40 },
            ["playmaker"] = new double[] { 12, 15, 20, 25 },
            ["journeyman"] = new double[] { 2, 3, 5, 8 },
            ["careerseasons"] = new double[] { 5, 10, 15, 20 },
            ["careertrophies"] = new double[] { 5, 10, 20, 30 },
            ["ladder"] = new double[] { 2, 3, 4, 5 },
            ["careerwins"] = new double[] { 100, 300, 500, 1000 },
            ["clubwins"] = new double[] { 50, 100, 200, 400 },
            ["clubgoals"] = new double[] { 150, 300, 600, 1000 },
            ["clubpoints"] = new double[] { 200, 400, 800, 1500 },
            ["clubbadges"] = new double[] { 50, 100, 200, 400 },
            ["legendgoals"] = new double[] { 50, 100, 150, 200 },
            ["legendassists"] = new double[] { 30, 60, 100, 150 },
            ["legendapps"] = new double[] { 100, 200, 300, 400 },
            ["legendseasons"] = new double[] { 5, 8, 10, 12 },
            ["oneclubman"] = new double[] { 5, 8, 10, 12 },
            ["cleanrun"] = new double[] { 4, 6, 8 },
            ["scoringrun"] = new double[] { 15, 25, 35 },
            ["bigwins"] = new double[] { 6, 10, 14 },
            ["doubles"] = new double[] { 3, 5, 8 },
            ["cupfighter"] = new double[] { 6, 10, 15 },
            ["marathon"] = new double[] { 55, 60, 65 },
            ["youthfaith"] = new double[] { 10, 15, 25 },
            ["freshblood"] = new double[] { 3, 5, 7 },
            ["spreadgoals"] = new double[] { 5, 7, 9 },
            ["strikeforce"] = new double[] { 3, 4, 5 },
            ["squadgame"] = new double[] { 20, 23, 26 },
            ["transferwin"] = new double[] { 2, 3, 5 },
            ["cabinet"] = new double[] { 3, 6, 10 },
            ["loyalty"] = new double[] { 3, 5, 10 },
            ["goalfest"] = new double[] { 3, 5, 8 },
            ["narrowwins"] = new double[] { 10, 13, 16 },
            ["giantkiller"] = new double[] { 2, 4, 6 },
            ["cupgoals"] = new double[] { 20, 30, 40 },
            ["assistspread"] = new double[] { 5, 7, 9 },
            ["steadyhands"] = new double[] { 5, 7, 9 },
            ["newboys"] = new double[] { 3, 5, 7 },
            ["loannetwork"] = new double[] { 8, 12, 16 },
            ["recordbreaker"] = new double[] { 1, 3, 5 },
            ["collector"] = new double[] { 25, 50, 75 },
            ["perfectmonth"] = new double[] { 1, 2, 3 },
            ["revenge"] = new double[] { 2, 4, 6 },
            ["drawtrain"] = new double[] { 3, 4, 5 },
            ["workhorse"] = new double[] { 50, 55, 60 },
            ["legendhall"] = new double[] { 3, 5, 10, 20 },
            ["titlefactory"] = new double[] { 3, 5, 8, 12 },
            ["trophyrun"] = new double[] { 3, 5, 8, 12 },
            ["topthreerun"] = new double[] { 3, 5, 8, 12 },
            ["europeregular"] = new double[] { 3, 5, 8, 12 },
            ["neverrelegated"] = new double[] { 10, 15, 20, 30 },
            ["keywordcollector"] = new double[] { 10, 20, 35, 50 },
            ["regularvictim"] = new double[] { 10, 15, 20, 30 },
            ["fortresscareer"] = new double[] { 2, 3, 5 },
            ["revolvingdoor"] = new double[] { 16, 22, 30 },
            ["freeagents"] = new double[] { 3, 5, 8 },
            ["loanarmy"] = new double[] { 4, 6, 8 },
            ["onenil"] = new double[] { 6, 9, 12 },
            ["pelescore"] = new double[] { 2, 3, 5 },
            ["spicyaway"] = new double[] { 1, 2, 4 },
            ["awayrun"] = new double[] { 3, 5, 8 },
            ["awaywall"] = new double[] { 4, 7, 10 },
            ["awaygiant"] = new double[] { 1, 2, 3 },
            ["armycareer"] = new double[] { 2, 3, 5 },
            ["divisions"] = new double[] { 3, 4, 6 },
            ["cleanwins"] = new double[] { 3, 5, 7 },
            ["clubtitles"] = new double[] { 2, 3, 5 },
            ["clubcleansheets"] = new double[] { 30, 60, 100 },
            ["mvpcollector"] = new double[] { 2, 3, 5 },
            ["midweekwins"] = new double[] { 5, 8, 12 },
            ["conquest"] = new double[] { 10, 20, 40, 60 },
        };

        /// <summary>"Bronze 5 places · Silver 8 places …" for a stepped achievement, or null.</summary>
        private string StepText(string id)
        {
            if (!BadgeStepTable.TryGetValue(id, out var steps)) return null;
            string unit = _s.Has("badge." + id + ".unit") ? _s.Get("badge." + id + ".unit") : "";
            return string.Join(" · ", steps.Select((step, index) =>
                _s.Get("badge.tier." + ((BadgeTier)index).ToString().ToLowerInvariant()) + " "
                + step.ToString(CultureInfo.InvariantCulture) + (unit.Length == 0 ? "" : (unit == "%" ? "" : " ") + unit)));
        }

        private static readonly string[] BadgeCategories = { "league", "cup", "players", "club", "transfers", "career", "journey", "history", "legends", "fun" };

        /// <summary>Tier thresholds of each stepped achievement, as display text (filled while the achievements are worked out).</summary>
        private readonly Dictionary<string, string> _badgeSteps = new(StringComparer.Ordinal);
        private (List<Badge> Badges, List<NearMiss> Misses)? _achievements;

        /// <summary>The season's achievements, worked out once per report.</summary>
        private (List<Badge> Badges, List<NearMiss> Misses) SeasonAchievements()
        {
            if (_achievements is { } done) return done;
            var result = Achievements();
            if (!_d.SeasonComplete)
            {
                // Before the season ends only achievements that can no longer be lost count; before the
                // first competitive match (pre-season) only the career ones, since the table is all zeros.
                bool started = _d.Matches.Any(m => !m.Friendly);
                result.Badges.RemoveAll(b => !InSeasonBadges.Contains(b.Id) || !started && !IsCareerCategory(b.Category));
                result.Misses.RemoveAll(m => !started || m.Id == null || !InSeasonBadges.Contains(m.Id));
            }
            _achievements = result;
            _d.EarnedBadges.Clear();
            foreach (var earned in result.Badges) _d.EarnedBadges[earned.Id] = (int)earned.Tier;
            _d.BadgeScore = result.Badges.Sum(b => b.Points);
            _d.BestBadge = result.Badges.OrderByDescending(b => (int)b.Tier).ThenByDescending(b => b.Points).FirstOrDefault()?.Id;
            return result;
        }

        private static bool IsCareerCategory(string category) => category is "career" or "journey" or "history" or "legends";

        private static int RankLevelOf(int points) => points >= 350 ? 4 : points >= 220 ? 3 : points >= 120 ? 2 : points >= 50 ? 1 : 0;

        /// <summary>One line on the cover: how many achievements, the score and the verdict. The details have their own page.</summary>
        private void AddAchievementTeaser(ReportSection section)
        {
            var (badges, _) = SeasonAchievements();
            int points = badges.Sum(b => b.Points);
            var facts = new Facts();
            facts.Items.Add((_s.Get("badge.teaser"), badges.Count == 0 ? _s.Get("badge.none")
                : _s.Format("badge.teaser.value", ("count", N(badges.Count)), ("points", N(points)),
                    ("rank", _s.Get("badge.rank." + RankLevelOf(points))))));
            section.Add(new Subheading { Text = _s.Get("section.achievements"), Key = "badge.teaser" });
            section.Add(facts);
            section.Add(new Note { Text = _s.Get("badge.teaser.note") });
        }

        private ReportSection AchievementsSection()
        {
            var section = Section("achievements");
            AddAchievements(section);
            return section;
        }

        private void AddAchievements(ReportSection section)
        {
            var (badges, misses) = SeasonAchievements();
            section.Add(new Subheading { Text = _s.Format("badge.title", ("count", N(badges.Count))), Key = "badge.title" });
            if (!_d.SeasonComplete)
                section.Add(new Note { Text = _s.Get(_d.Matches.Any(m => !m.Friendly) ? "badge.inseason" : "badge.preseason") });
            if (badges.Count == 0)
            {
                section.Add(new Note { Text = _s.Get("badge.none") });
                AddChallenges(section, badges, misses);
                AddCodex(section, badges);
                return;
            }
            var shelf = new AchievementShelf
            {
                HowLabel = _s.Get("badge.how"),
                StepsLabel = _s.Get("badge.steps"),
                SeasonLabel = _s.Get("badge.thisseason"),
                Hint = _s.Get("badge.hint"),
                ListTitle = _s.Get("badge.list"),
                AllLabel = _s.Get("badge.filter.all"),
                LegendLabel = _s.Get("badge.tier.legend"),
                GoldLabel = _s.Get("badge.tier.gold"),
                SilverLabel = _s.Get("badge.tier.silver"),
                BronzeLabel = _s.Get("badge.tier.bronze"),
                NewLabel = _s.Get("badge.first"),
                TimesFormat = _s.Get("badge.times"),
                NearTitle = _s.Get("badge.near.title"),
                ScoreLabel = _s.Get("badge.score"),
                RankLabel = _s.Get("badge.rank"),
                CareerLabel = _s.Get("badge.career"),
            };
            foreach (var id in BadgeCategories) shelf.Categories.Add((id, _s.Get("badge.cat." + id)));
            shelf.Badges.AddRange(badges
                .OrderByDescending(b => b.Tier)
                .ThenBy(b => Array.IndexOf(BadgeCategories, b.Category)));

            int points = badges.Sum(b => b.Points);
            shelf.RankLevel = RankLevelOf(points);
            var tiers = new[] { BadgeTier.Legend, BadgeTier.Gold, BadgeTier.Silver, BadgeTier.Bronze }
                .Where(t => shelf.Count(t) > 0)
                .Select(t => shelf.TierLabel(t) + " " + N(shelf.Count(t)));
            shelf.Score = _s.Format("badge.score.value", ("points", N(points)), ("tiers", string.Join(" · ", tiers)));
            shelf.Rank = _s.Format("badge.rank.value", ("rank", _s.Get("badge.rank." + shelf.RankLevel)), ("best", shelf.Badges[0].Name));

            var remembered = _d.PastSeasons.Where(s => s.Badges != null).ToList();
            if (remembered.Count > 0)
            {
                int firsts = badges.Count(b => b.First);
                int career = remembered.SelectMany(s => s.Badges).Concat(badges.Select(b => b.Id)).Distinct().Count();
                shelf.Career = _s.Format("badge.career.value", ("seasons", N(remembered.Count + 1)), ("kinds", N(career)), ("first", N(firsts)));
            }
            shelf.NearMisses.AddRange(misses.OrderByDescending(m => m.Progress).Take(4));
            section.Add(shelf);
            AddChallenges(section, badges, misses);
            AddClubCareerBoard(section);
            AddHallOfFame(section);
            AddCodex(section, badges);
        }

        private (List<Badge> Badges, List<NearMiss> Misses) Achievements()
        {
            var badges = new List<Badge>();
            var misses = new List<NearMiss>();
            var remembered = _d.PastSeasons.Where(s => s.Badges != null).ToList();
            Badge Add(string id, BadgeTier tier, params (string Name, object Value)[] args)
            {
                var badge = new Badge
                {
                    Id = id,
                    Name = _s.Get("badge." + id),
                    Detail = _s.Format("badge." + id + ".text", args),
                    Tier = tier,
                    Category = CategoryOf(id),
                    Times = remembered.Count == 0 ? -1 : remembered.Count(s => s.Badges.Contains(id)),
                    How = _s.Get("badge." + id + ".how"),
                    Steps = StepText(id),
                };
                badges.Add(badge);
                return badge;
            }
            string Left(double left) => left == Math.Floor(left) ? N((int)left) : _s.Decimal(left);
            // Highest tier only: a 100-point season is not also listed as a 90-point season.
            // Under the next tier the badge says how much was missing; just under bronze it
            // becomes a near miss.
            void Tiered(string id, double value, double bronze, double silver, double gold, params (string Name, object Value)[] args) =>
                Tiers(id, value, new[] { bronze, silver, gold }, args);
            void Tiers(string id, double value, double[] steps, params (string Name, object Value)[] args)
            {
                _badgeSteps[id] = StepText(id);
                int reached = -1;
                for (int i = 0; i < steps.Length; i++) if (value >= steps[i]) reached = i;
                if (reached < 0)
                {
                    if (steps[0] > 0 && value > 0 && value >= steps[0] * 0.75)
                        misses.Add(new NearMiss(_s.Get("badge." + id),
                            _s.Format("badge.near.text", ("tier", _s.Get("badge.tier.bronze")), ("left", Left(Math.Ceiling(steps[0] - value)))),
                            value / steps[0], CategoryOf(id), _s.Get("badge." + id + ".how"), StepText(id), id));
                    return;
                }
                var badge = Add(id, (BadgeTier)reached, args);
                if (reached + 1 < steps.Length)
                {
                    double low = steps[reached], high = steps[reached + 1];
                    badge.Next = _s.Format("badge.next", ("tier", _s.Get("badge.tier." + ((BadgeTier)(reached + 1)).ToString().ToLowerInvariant())),
                        ("left", Left(Math.Ceiling(high - value))));
                    badge.Progress = Math.Max(0, Math.Min(1, (value - low) / (high - low)));
                }
            }

            var league = LeagueMatches();
            var competitiveMatches = _d.Matches.Where(m => !m.Friendly).ToList();
            var total = _d.Total;
            bool champion = _d.Division != null && _d.ConfirmedTitles.Contains(_d.Division);
            var cupTitles = _d.Cups.Where(c => !c.PlayOff && c.Competition != null && _d.ConfirmedTitles.Contains(c.Competition))
                .Select(c => c.Competition).Distinct().ToList();
            int size = _d.LeagueSize ?? 0;
            int? position = _d.LeaguePosition;
            string zone = null;
            if (_d.Club != null) _d.TeamZones.TryGetValue(_d.Club, out zone);
            if (zone == null && _d.ClubLongName != null) _d.TeamZones.TryGetValue(_d.ClubLongName, out zone);

            // Read the first relegation place shown in the report, not the number of marked teams.
            bool finalZones = _d.SeasonComplete && LeagueRules.FinalZones(_d), markedDown = false;
            int? firstDown = null;
            if (_d.SeasonComplete && size > 0 && !_d.LeagueFromFixtures)
            {
                foreach (var row in _d.Standings)
                {
                    if (row.Team == null || row.Position is not int at || at < 1 || at > size) continue;
                    if (LeagueRules.TableZone(_d, row.Team, at, finalZones, out bool guessed) != "down") continue;
                    if (guessed && _d.Standings.Count != size) continue;
                    markedDown |= !guessed;
                    if (!firstDown.HasValue || at < firstDown.Value) firstDown = at;
                }
            }
            int lastSafe = firstDown - 1 ?? size - 3;
            bool StayedUp(int rank) => zone != "down" && rank > 0 && rank <= lastSafe;

            // League
            if (champion) Add("champion", BadgeTier.Gold, ("division", _d.Division));
            if (champion && total != null && total.Lost == 0 && total.Played >= 10) Add("invincible", BadgeTier.Legend);
            else if (total != null && total.Lost == 0 && total.Played >= 10) Add("unbeaten", BadgeTier.Gold, ("played", N(total.Played)));
            if (champion && cupTitles.Count >= 2) Add("treble", BadgeTier.Legend, ("cups", string.Join(", ", cupTitles)));
            else if (champion && cupTitles.Count == 1) Add("double", BadgeTier.Gold, ("cups", cupTitles[0]));
            if (!champion && zone == "up") Add("promotion", BadgeTier.Gold, ("division", _d.Division ?? "?"));
            if (zone != null && zone.StartsWith("europe", StringComparison.Ordinal)) Add("continental", BadgeTier.Silver);
            if (position is int finish && !champion && finish <= 4 && size >= 8) Add("topfour", BadgeTier.Bronze, ("position", _s.Ordinal(finish)));
            if (position is int place && _d.MediaPrediction is int predicted && predicted > 0)
            {
                Tiers("underdog", predicted - place, new double[] { 5, 8, 12, 16 }, ("prediction", _s.Ordinal(predicted)), ("position", _s.Ordinal(place)));
                if (size >= 10 && predicted >= size - 2 && StayedUp(place))
                    Add("survivor", BadgeTier.Silver, ("prediction", _s.Ordinal(predicted)), ("position", _s.Ordinal(place)));
            }
            if (total != null && total.Played > 0)
            {
                int points = _d.PointsFromTable ?? total.Points;
                Tiers("points", points, new double[] { 80, 90, 100, 105 }, ("points", N(points)));
                Tiers("goals", total.GoalsFor, new double[] { 70, 85, 100, 120 }, ("goals", N(total.GoalsFor)));
                if (total.Played >= 10 && total.GoalsAgainst <= total.Played * 0.75)
                    Add("wall", total.GoalsAgainst <= total.Played * 0.4 ? BadgeTier.Legend : total.GoalsAgainst <= total.Played * 0.55 ? BadgeTier.Gold : BadgeTier.Silver,
                        ("against", N(total.GoalsAgainst)), ("played", N(total.Played)));
                Tiers("goaldiff", total.GoalsFor - total.GoalsAgainst, new double[] { 30, 45, 60, 80 }, ("difference", "+" + N(total.GoalsFor - total.GoalsAgainst)));
                if (total.Played >= 20 && total.Drawn <= 2) Add("decisive", BadgeTier.Bronze, ("draws", N(total.Drawn)));
            }
            if (_d.Home != null && _d.Home.Played >= 5 && _d.Home.Won == _d.Home.Played) Add("perfecthome", BadgeTier.Legend, ("played", N(_d.Home.Played)));
            else if (_d.Home != null && _d.Home.Played >= 5 && _d.Home.Lost == 0) Add("fortress", BadgeTier.Silver, ("played", N(_d.Home.Played)));
            if (_d.Away != null && _d.Away.Played >= 5 && _d.Away.Lost == 0) Add("awayunbeaten", BadgeTier.Gold, ("played", N(_d.Away.Played)));
            else if (_d.Away != null && _d.Away.Played >= 5 && _d.Away.Won * 2 >= _d.Away.Played)
                Add("roadwarriors", BadgeTier.Silver, ("won", N(_d.Away.Won)), ("played", N(_d.Away.Played)));
            Tiers("winrun", _d.LongestWinningRun, new double[] { 5, 7, 10, 15 }, ("count", _s.Count(_d.LongestWinningRun, "match")));
            Tiers("unbeatenrun", _d.LongestUnbeatenRun, new double[] { 10, 15, 20, 30 }, ("count", _s.Count(_d.LongestUnbeatenRun, "match")));
            if (_d.BiggestWin is { } thrashing && thrashing.GoalsFor - thrashing.GoalsAgainst >= 5)
                Add("thrashing", thrashing.GoalsFor - thrashing.GoalsAgainst >= 7 ? BadgeTier.Silver : BadgeTier.Bronze,
                    ("score", $"{thrashing.GoalsFor}-{thrashing.GoalsAgainst}"), ("opponent", thrashing.Opponent ?? "?"));
            int cleanSheets = league.Count(m => m.GoalsAgainst == 0);
            Tiers("cleansheets", cleanSheets, new double[] { 10, 15, 20, 25 }, ("count", N(cleanSheets)));
            Tiered("cleanrun", LongestRun(league, m => m.GoalsAgainst == 0), 4, 6, 8, ("count", _s.Count(LongestRun(league, m => m.GoalsAgainst == 0), "match")));
            int goalless = league.Count(m => m.GoalsFor == 0);
            if (league.Count >= 20 && goalless <= 2) Add("alwaysscoring", goalless == 0 ? BadgeTier.Gold : BadgeTier.Silver, ("count", N(league.Count - goalless)), ("played", N(league.Count)));
            int scoringRun = LongestRun(competitiveMatches, m => m.GoalsFor > 0);
            Tiered("scoringrun", scoringRun, 15, 25, 35, ("count", _s.Count(scoringRun, "match")));
            int bigWins = league.Count(m => m.GoalsFor - m.GoalsAgainst >= 3);
            Tiered("bigwins", bigWins, 6, 10, 14, ("count", N(bigWins)));
            int doubles = league.Where(m => m.Opponent != null).GroupBy(m => m.Opponent)
                .Count(g => g.Any(m => m.Home && m.Outcome == 'W') && g.Any(m => !m.Home && m.Outcome == 'W'));
            Tiered("doubles", doubles, 3, 5, 8, ("count", N(doubles)));
            if (league.Any(m => m.Outcome == 'W' && m.GoalsFor >= 4 && m.GoalsAgainst >= 3))
            {
                var thriller = league.Where(m => m.Outcome == 'W' && m.GoalsFor >= 4 && m.GoalsAgainst >= 3)
                    .OrderByDescending(m => m.GoalsFor + m.GoalsAgainst).First();
                Add("thriller", BadgeTier.Bronze, ("score", $"{thriller.GoalsFor}-{thriller.GoalsAgainst}"), ("opponent", thriller.Opponent ?? "?"));
            }
            if (league.Count >= 20 && LongestRun(league, m => m.Outcome == 'L') <= 1 && league.Any(m => m.Outcome == 'L'))
                Add("resilient", BadgeTier.Silver);
            if (league.Count >= 10)
            {
                int half = league.Count / 2;
                double first = league.Take(half).Sum(m => Points(m)) / (double)half;
                double second = league.Skip(half).Sum(m => Points(m)) / (double)(league.Count - half);
                if (second - first >= 0.5)
                    Add("comeback", BadgeTier.Silver, ("first", _s.Decimal(first)), ("second", _s.Decimal(second)));
            }
            var positions = PositionsByRound(league);
            if (size > 0 && positions.Any(p => p == size) && position is int ended && ended <= size - 3)
                Add("rise", BadgeTier.Gold, ("position", _s.Ordinal(ended)));
            int weeksTop = positions.Count(p => p == 1);
            Tiers("leader", weeksTop, new double[] { 5, 10, 20, 30 }, ("count", N(weeksTop)));
            if (champion && positions.Length >= 10 && positions.All(p => p == 1)) Add("wiretowire", BadgeTier.Legend);

            // Cups
            if (cupTitles.Count > 0) Add("cupwinner", cupTitles.Count >= 2 ? BadgeTier.Gold : BadgeTier.Silver, ("cups", string.Join(", ", cupTitles)));
            int shootouts = _d.Matches.Count(m => !m.Friendly && m.PenaltyWin);
            if (shootouts >= 2) Add("penalties", shootouts >= 4 ? BadgeTier.Silver : BadgeTier.Bronze, ("count", N(shootouts)));
            int cupWins = _d.Cups.Where(c => !c.PlayOff).Sum(c => c.Won);
            Tiered("cupfighter", cupWins, 6, 10, 15, ("count", N(cupWins)));
            var unbeatenCup = _d.Cups.Where(c => !c.PlayOff && c.Played >= 5 && c.Lost == 0 && c.Competition != null)
                .OrderByDescending(c => c.Played).FirstOrDefault();
            if (unbeatenCup != null) Add("cupunbeaten", BadgeTier.Silver, ("cup", unbeatenCup.Competition), ("played", N(unbeatenCup.Played)));
            int competitive = _d.CompetitiveMatches;
            Tiered("marathon", competitive, 55, 60, 65, ("count", N(competitive)));

            // Players
            var squad = _d.Squad.ToList();
            var scorer = squad.OrderByDescending(p => p.Goals).ThenBy(p => p.Appearances).ThenBy(p => p.Name, StringComparer.Ordinal).FirstOrDefault();
            if (scorer != null) Tiers("goalmachine", scorer.Goals, new double[] { 20, 25, 30, 40 }, ("player", scorer.Name), ("goals", _s.Count(scorer.Goals, "goal")));
            var creator = squad.OrderByDescending(p => p.Assists).ThenBy(p => p.Appearances).ThenBy(p => p.Name, StringComparer.Ordinal).FirstOrDefault();
            if (creator != null) Tiers("playmaker", creator.Assists, new double[] { 12, 15, 20, 25 }, ("player", creator.Name), ("assists", _s.Count(creator.Assists, "assist")));
            var complete = squad.Where(p => p.Goals >= 10 && p.Assists >= 10).OrderByDescending(p => p.Goals + p.Assists).FirstOrDefault();
            if (complete != null) Add("allrounder", complete.Goals >= 20 && complete.Assists >= 15 ? BadgeTier.Legend : BadgeTier.Gold,
                ("player", complete.Name), ("goals", N(complete.Goals)), ("assists", N(complete.Assists)));
            if (_d.PlayerOfTheSeason is { } best && best.AverageRating >= 7.3)
                Add("worldclass", best.AverageRating >= 8.0 ? BadgeTier.Legend : best.AverageRating >= 7.6 ? BadgeTier.Gold : BadgeTier.Silver,
                    ("player", best.Name), ("rating", _s.Decimal(best.AverageRating)));
            var prodigy = squad.Where(p => p.Age > 0 && p.Age <= 19 && p.Appearances >= 15)
                .OrderByDescending(p => p.Goals + p.Assists).ThenByDescending(p => p.AverageRating).FirstOrDefault();
            if (prodigy != null && (prodigy.Goals + prodigy.Assists >= 10 || prodigy.AverageRating >= 7.1))
                Add("prodigy", BadgeTier.Silver, ("player", prodigy.Name), ("age", N(prodigy.Age)));
            double allMinutes = squad.Sum(p => (double)p.Minutes);
            double youthMinutes = squad.Where(p => p.Age > 0 && p.Age <= 21).Sum(p => (double)p.Minutes);
            if (allMinutes > 0)
                Tiered("youthfaith", youthMinutes / allMinutes * 100, 10, 15, 25, ("share", N((int)Math.Round(youthMinutes / allMinutes * 100))));
            int youngRegulars = squad.Count(p => p.Age > 0 && p.Age <= 21 && p.Appearances >= 15);
            Tiered("freshblood", youngRegulars, 3, 5, 7, ("count", N(youngRegulars)));
            var veteran = squad.Where(p => p.Age >= 34 && p.Appearances >= 25).OrderByDescending(p => p.Age).FirstOrDefault();
            if (veteran != null) Add("veteran", veteran.Age >= 38 ? BadgeTier.Silver : BadgeTier.Bronze, ("player", veteran.Name), ("age", N(veteran.Age)));
            if (competitive >= 20)
            {
                var ironman = squad.Where(p => p.Appearances >= competitive * 0.95).OrderByDescending(p => p.Appearances).FirstOrDefault();
                if (ironman != null) Add("ironman", BadgeTier.Bronze, ("player", ironman.Name), ("apps", _s.Count(ironman.Appearances, "appearance")));
            }
            int scorers = squad.Count(p => p.Goals >= 5);
            Tiered("spreadgoals", scorers, 5, 7, 9, ("count", N(scorers)));
            int hatful = squad.Count(p => p.Goals >= 10);
            Tiered("strikeforce", hatful, 3, 4, 5, ("count", N(hatful)));
            int regulars = squad.Count(p => p.Appearances >= 10);
            Tiered("squadgame", regulars, 20, 23, 26, ("count", N(regulars)));

            // Transfers and money
            if (!_d.Unavailable.Contains("transfers"))
            {
                if (_d.NetSpend < 0) Add("sellingclub", BadgeTier.Bronze, ("amount", Cash(-_d.NetSpend.Value)));
                if (_d.FeesPaid == 0 && _d.Arrivals.Count > 0) Add("zerospend", BadgeTier.Bronze, ("count", N(_d.Arrivals.Count)));
                var record = _d.Arrivals.Where(t => !t.Loan).OrderByDescending(t => t.Fee).FirstOrDefault();
                if (record != null && record.Fee >= 50_000_000)
                    Add("bigsigning", record.Fee >= 100_000_000 ? BadgeTier.Silver : BadgeTier.Bronze, ("player", record.Player), ("fee", Cash(record.Fee)));
                var sale = _d.Departures.Where(t => !t.Loan).OrderByDescending(t => t.Fee).FirstOrDefault();
                if (sale != null && sale.Fee >= 40_000_000)
                    Add("bigsale", sale.Fee >= 80_000_000 ? BadgeTier.Gold : BadgeTier.Silver, ("player", sale.Player), ("fee", Cash(sale.Fee)));
                int hits = TransferVerdicts().Count(v => v.Grade >= 3);
                Tiered("transferwin", hits, 2, 3, 5, ("count", N(hits)));
            }
            if (_d.BalanceEnd is double end && _d.BalanceStart is double start && end > start)
                Add("profit", end - start >= 50_000_000 ? BadgeTier.Legend : end - start >= 20_000_000 ? BadgeTier.Gold : BadgeTier.Silver, ("amount", Cash(end - start)));
            if (_d.WeeklyWages is double wages && _d.WeeklyWageBudget is double budget && budget > 0 && wages <= budget)
                Add("wagebudget", wages <= budget * 0.85 ? BadgeTier.Silver : BadgeTier.Bronze);
            if (_d.SeasonInjuryCount is int injuries && injuries <= 6) Add("healthy", injuries <= 3 ? BadgeTier.Silver : BadgeTier.Bronze, ("count", N(injuries)));
            if (_d.Major == 0 && _d.SeasonInjuryCount is int any && any > 0) Add("nomajor", BadgeTier.Bronze);

            // The manager's career
            if (total != null)
            {
                var score = Score;
                if (score.Total >= 75)
                    Add("managerclass", score.Total >= 95 ? BadgeTier.Legend : score.Total >= 85 ? BadgeTier.Gold : BadgeTier.Silver,
                        ("grade", score.Grade), ("score", N(score.Total)));
            }
            if (_d.PastSeasons.Count > 0 && total != null)
            {
                var last = _d.PastSeasons[0];
                int points = _d.PointsFromTable ?? total.Points;
                if (last.Played > 0 && total.Played > 0 && points - last.Points >= 10 && last.Division == _d.Division)
                    Add("progress", points - last.Points >= 20 ? BadgeTier.Gold : BadgeTier.Silver, ("before", N(last.Points)), ("after", N(points)));
                if (last.Position is int before && position is int now && last.Division == _d.Division && before - now >= 5)
                    Add("climber", BadgeTier.Silver, ("before", _s.Ordinal(before)), ("after", _s.Ordinal(now)));
                if (champion)
                {
                    // Consecutive league titles of this division, this season included.
                    int run = 1;
                    foreach (var past in _d.PastSeasons)
                    {
                        if (past.Titles == null || past.Division != _d.Division || !past.Titles.Contains(_d.Division)) break;
                        run++;
                    }
                    if (run >= 2) Add("dynasty", run >= 3 ? BadgeTier.Legend : BadgeTier.Gold, ("count", N(run)));
                }
                int trophies = _d.ConfirmedTitles.Count + _d.PastSeasons.Sum(s => s.Titles?.Count ?? 0);
                if (_d.ConfirmedTitles.Count > 0) Tiered("cabinet", trophies, 3, 6, 10, ("count", N(trophies)));
            }
            Tiered("loyalty", _d.PastSeasons.Count + 1, 3, 5, 10, ("count", N(_d.PastSeasons.Count + 1)));

            // ── More league feats ──
            if (total != null && total.Played >= 20 && total.Drawn >= 15) Add("drawmasters", BadgeTier.Bronze, ("draws", N(total.Drawn)));
            int fiveGoalGames = league.Count(m => m.GoalsFor >= 5);
            Tiered("goalfest", fiveGoalGames, 3, 5, 8, ("count", N(fiveGoalGames)));
            int narrowWins = league.Count(m => m.GoalsFor - m.GoalsAgainst == 1);
            Tiered("narrowwins", narrowWins, 10, 13, 16, ("count", N(narrowWins)));
            if (competitiveMatches.Count >= 20 && competitiveMatches.All(m => m.GoalsAgainst - m.GoalsFor < 3))
                Add("noheavy", BadgeTier.Silver, ("count", N(competitiveMatches.Count)));
            if (league.Count >= 10)
            {
                var opening = league.Take(10).ToList();
                if (opening.All(m => m.Outcome != 'L'))
                    Add("flyingstart", opening.Count(m => m.Outcome == 'W') >= 8 ? BadgeTier.Gold : BadgeTier.Silver,
                        ("won", N(opening.Count(m => m.Outcome == 'W'))));
                var closing = league.Skip(league.Count - 10).ToList();
                if (closing.All(m => m.Outcome != 'L'))
                    Add("strongfinish", closing.Count(m => m.Outcome == 'W') >= 8 ? BadgeTier.Gold : BadgeTier.Silver,
                        ("won", N(closing.Count(m => m.Outcome == 'W'))));
            }
            // Results against the final table: wins over the top four, no defeat against the bottom half.
            var finalPlaces = _d.Standings.Where(s => s.Position != null && s.Team != null && s.Team != _d.Club && s.Team != _d.ClubLongName)
                .GroupBy(s => s.Team).ToDictionary(g => g.Key, g => g.First().Position.Value);
            if (finalPlaces.Count >= 7 && size > 0)
            {
                int giantWins = league.Count(m => m.Outcome == 'W' && m.Opponent != null && finalPlaces.TryGetValue(m.Opponent, out var rank) && rank <= 4);
                Tiered("giantkiller", giantWins, 2, 4, 6, ("count", N(giantWins)));
                var lowerHalf = league.Where(m => m.Opponent != null && finalPlaces.TryGetValue(m.Opponent, out var rank) && rank > size / 2).ToList();
                if (lowerHalf.Count >= 8 && lowerHalf.All(m => m.Outcome != 'L'))
                    Add("bully", lowerHalf.All(m => m.Outcome == 'W') ? BadgeTier.Gold : BadgeTier.Silver, ("count", N(lowerHalf.Count)));
            }

            // ── More cup feats ──
            var cupMatches = competitiveMatches.Where(m => !m.League && !m.PlayOff).ToList();
            int cupGoals = cupMatches.Sum(m => m.GoalsFor);
            Tiered("cupgoals", cupGoals, 20, 30, 40, ("count", N(cupGoals)));
            if (cupMatches.Count >= 6 && cupMatches.Count(m => m.GoalsAgainst == 0) * 2 >= cupMatches.Count)
                Add("cupwall", BadgeTier.Bronze, ("count", N(cupMatches.Count(m => m.GoalsAgainst == 0))), ("played", N(cupMatches.Count)));

            // ── More player feats ──
            var duo = squad.Where(p => p.Goals >= 15).OrderByDescending(p => p.Goals).Take(2).ToList();
            if (duo.Count == 2)
                Add("duo", duo[1].Goals >= 20 ? BadgeTier.Legend : BadgeTier.Gold, ("first", duo[0].Name), ("second", duo[1].Name),
                    ("goals", N(duo[0].Goals + duo[1].Goals)));
            int helpers = squad.Count(p => p.Assists >= 5);
            Tiered("assistspread", helpers, 5, 7, 9, ("count", N(helpers)));
            var keeper = squad.Where(p => (p.PositionLine == 0 || p.Position == "GK") && p.Appearances >= 20 && p.AverageRating > 0)
                .OrderByDescending(p => p.AverageRating).FirstOrDefault();
            if (keeper != null && keeper.AverageRating >= 7.0)
                Add("safehands", keeper.AverageRating >= 7.3 ? BadgeTier.Gold : BadgeTier.Silver, ("player", keeper.Name), ("rating", _s.Decimal(keeper.AverageRating)));
            var teen = squad.Where(p => p.Age > 0 && p.Age <= 18 && p.Appearances >= 10).OrderBy(p => p.Age).ThenByDescending(p => p.Appearances).FirstOrDefault();
            if (teen != null) Add("teenregular", BadgeTier.Bronze, ("player", teen.Name), ("age", N(teen.Age)), ("apps", N(teen.Appearances)));
            int steady = squad.Count(p => p.Appearances >= 20 && p.AverageRating >= 7.0);
            Tiered("steadyhands", steady, 5, 7, 9, ("count", N(steady)));
            if (!_d.Unavailable.Contains("transfers"))
            {
                var signed = new HashSet<uint>(_d.Arrivals.Where(t => t.PersonId != null).Select(t => t.PersonId.Value));
                int settled = squad.Count(p => p.PersonId is uint pid && signed.Contains(pid) && p.Appearances >= 20);
                Tiered("newboys", settled, 3, 5, 7, ("count", N(settled)));
                if (_d.FeesPaid is double spent && spent >= 150_000_000) Add("bigspender", BadgeTier.Bronze, ("amount", Cash(spent)));
            }
            int lent = _d.Players.Count(p => p.LoanedOut);
            Tiered("loannetwork", lent, 8, 12, 16, ("count", N(lent)));

            // ── More career feats ──
            var recentPlaces = _d.PastSeasons.Take(2).ToList();
            if (position is int placeNow && placeNow <= 4 && recentPlaces.Count == 2 &&
                recentPlaces.All(s => s.Position is int earlier && earlier <= 4 && s.Division == _d.Division))
                Add("contender", BadgeTier.Gold, ("count", N(3)));
            int broken = ClubRecords().Count;
            Tiered("recordbreaker", broken, 1, 3, 5, ("count", N(broken)));
            if (remembered.Count > 0)
            {
                var collected = new HashSet<string>(remembered.SelectMany(s => s.Badges).Concat(badges.Select(b => b.Id)));
                double share = collected.Count * 100.0 / BadgeCatalog.Length;
                Tiered("collector", share, 25, 50, 75, ("share", N((int)Math.Floor(share))), ("count", N(collected.Count)));
            }

            // ── Curious and funny feats ──
            var funMatch = competitiveMatches.Where(m => m.GoalsFor - m.GoalsAgainst <= -5).OrderBy(m => m.GoalsFor - m.GoalsAgainst).FirstOrDefault();
            if (funMatch != null) Add("nightmare", BadgeTier.Bronze, ("score", $"{funMatch.GoalsFor}-{funMatch.GoalsAgainst}"), ("opponent", funMatch.Opponent ?? "?"));
            var funSeven = competitiveMatches.Where(m => m.GoalsFor >= 7).OrderByDescending(m => m.GoalsFor).FirstOrDefault();
            if (funSeven != null) Add("seventh", funSeven.GoalsFor >= 9 ? BadgeTier.Gold : BadgeTier.Silver,
                ("score", $"{funSeven.GoalsFor}-{funSeven.GoalsAgainst}"), ("opponent", funSeven.Opponent ?? "?"));
            int funNil = league.Count(m => m.GoalsFor == 0 && m.GoalsAgainst == 0);
            if (funNil >= 6) Add("nilnil", BadgeTier.Bronze, ("count", N(funNil)));
            var funWild = league.Where(m => m.Outcome == 'D' && m.GoalsFor >= 3).OrderByDescending(m => m.GoalsFor).FirstOrDefault();
            if (funWild != null) Add("wilddraw", BadgeTier.Bronze, ("score", $"{funWild.GoalsFor}-{funWild.GoalsAgainst}"), ("opponent", funWild.Opponent ?? "?"));
            var funScore = league.Where(m => m.Outcome == 'W').GroupBy(m => $"{m.GoalsFor}-{m.GoalsAgainst}")
                .OrderByDescending(g => g.Count()).FirstOrDefault();
            if (funScore != null && funScore.Count() >= 8) Add("favouritescore", BadgeTier.Bronze, ("score", funScore.Key), ("count", N(funScore.Count())));
            int funFlips = 0;
            for (int i = 1; i < league.Count; i++)
                if ((league[i - 1].Outcome == 'W' && league[i].Outcome == 'L') || (league[i - 1].Outcome == 'L' && league[i].Outcome == 'W')) funFlips++;
            if (funFlips >= 10) Add("rollercoaster", BadgeTier.Bronze, ("count", N(funFlips)));
            var funMonths = league.Where(m => m.Date != null).GroupBy(m => (m.Date.Value.Year, m.Date.Value.Month)).ToList();
            int perfectMonths = funMonths.Count(g => g.Count() >= 4 && g.All(m => m.Outcome == 'W'));
            Tiered("perfectmonth", perfectMonths, 1, 2, 3, ("count", N(perfectMonths)));
            var funCruel = funMonths.Where(g => g.Count() >= 3 && g.All(m => m.Outcome != 'W')).OrderByDescending(g => g.Count()).FirstOrDefault();
            if (funCruel != null) Add("cruelmonth", BadgeTier.Bronze, ("month", _s.Month(funCruel.Key.Month)), ("count", N(funCruel.Count())));
            if (positions.Length == league.Count && positions.Length > 0)
            {
                int? christmas = null;
                for (int i = 0; i < league.Count; i++)
                    if (league[i].Date is DateTime played && played.Month == 12 && played.Day <= 25 && positions[i] is int rankThen && rankThen > 0)
                        christmas = rankThen;
                if (christmas == 1) Add("christmas", BadgeTier.Silver);
                var known = positions.Where(p => p is > 0).Select(p => p.Value).ToList();
                if (known.Count >= 10 && known.Max() - known.Min() >= 10)
                    Add("yoyo", BadgeTier.Bronze, ("high", _s.Ordinal(known.Min())), ("low", _s.Ordinal(known.Max())));
            }
            int revenge = league.Where(m => m.Opponent != null && m.Date != null).GroupBy(m => m.Opponent)
                .Count(g => { var ordered = g.OrderBy(m => m.Date).ToList(); int loss = ordered.FindIndex(m => m.Outcome == 'L');
                    return loss >= 0 && ordered.Skip(loss + 1).Any(m => m.Outcome == 'W'); });
            Tiered("revenge", revenge, 2, 4, 6, ("count", N(revenge)));
            var funOpponents = league.Where(m => m.Opponent != null).GroupBy(m => m.Opponent).ToList();
            if (funOpponents.Count >= 9 && (size == 0 || funOpponents.Count >= size - 1) && funOpponents.All(g => g.Any(m => m.Outcome == 'W')))
                Add("beateveryone", BadgeTier.Gold, ("count", N(funOpponents.Count)));
            if (_d.Home != null && _d.Away != null && _d.Away.Played >= 5 && _d.Away.Won > _d.Home.Won)
                Add("homesick", BadgeTier.Bronze, ("away", N(_d.Away.Won)), ("home", N(_d.Home.Won)));
            int lostShootouts = _d.Matches.Count(m => !m.Friendly && m.PenaltyLoss);
            if (lostShootouts >= 2) Add("penaltycurse", BadgeTier.Bronze, ("count", N(lostShootouts)));
            var funOld = squad.Where(p => p.Age >= 35 && p.Goals >= 5).OrderByDescending(p => p.Age).FirstOrDefault();
            if (funOld != null) Add("ageless", BadgeTier.Silver, ("player", funOld.Name), ("age", N(funOld.Age)), ("goals", N(funOld.Goals)));
            var funKid = squad.Where(p => p.Age > 0 && p.Age <= 18 && p.Goals >= 5).OrderBy(p => p.Age).ThenByDescending(p => p.Goals).FirstOrDefault();
            if (funKid != null) Add("babyface", BadgeTier.Silver, ("player", funKid.Name), ("age", N(funKid.Age)), ("goals", N(funKid.Goals)));
            var funDefender = squad.Where(p => p.PositionLine == 1 && p.Goals >= 5).OrderByDescending(p => p.Goals).FirstOrDefault();
            if (funDefender != null) Add("scoringdefender", funDefender.Goals >= 10 ? BadgeTier.Gold : BadgeTier.Silver, ("player", funDefender.Name), ("goals", N(funDefender.Goals)));
            var funKeeper = squad.Where(p => (p.PositionLine == 0 || p.Position == "GK") && (p.Goals > 0 || p.Assists > 0)).FirstOrDefault();
            if (funKeeper != null) Add("keeperpoints", funKeeper.Goals > 0 ? BadgeTier.Gold : BadgeTier.Bronze, ("player", funKeeper.Name),
                ("goals", N(funKeeper.Goals)), ("assists", N(funKeeper.Assists)));
            int squadGoals = squad.Sum(p => p.Goals);
            var funTop = squad.OrderByDescending(p => p.Goals).FirstOrDefault();
            if (funTop != null && funTop.Goals >= 15 && squadGoals > 0 && funTop.Goals * 100 >= squadGoals * 40)
                Add("onemanteam", BadgeTier.Bronze, ("player", funTop.Name), ("share", N(funTop.Goals * 100 / squadGoals)));
            if (funTop != null && funTop.Goals < 10 && total != null && total.GoalsFor >= 60)
                Add("teamgoals", BadgeTier.Silver, ("goals", N(total.GoalsFor)), ("top", N(funTop.Goals)));
            if (!_d.Unavailable.Contains("transfers"))
            {
                int winterBuys = _d.Arrivals.Count(t => t.Date is DateTime d && d.Month == 1);
                if (winterBuys >= 4) Add("wintershopping", BadgeTier.Bronze, ("count", N(winterBuys)));
                var deadline = _d.Arrivals.Concat(_d.Departures).FirstOrDefault(t => t.Date is DateTime d &&
                    ((d.Month == 8 && d.Day >= 30) || (d.Month == 9 && d.Day <= 1) || (d.Month == 1 && d.Day >= 30) || (d.Month == 2 && d.Day <= 1)));
                if (deadline != null) Add("deadlineday", BadgeTier.Bronze, ("player", deadline.Player ?? "?"));
                int churn = _d.Arrivals.Count(t => !t.Loan) + _d.Departures.Count(t => !t.Loan);
                Tiered("revolvingdoor", churn, 16, 22, 30, ("count", N(churn)));
            }

            // ── More transfer feats ──
            if (!_d.Unavailable.Contains("transfers"))
            {
                int frees = _d.Arrivals.Count(t => !t.Loan && t.Fee <= 0);
                Tiered("freeagents", frees, 3, 5, 8, ("count", N(frees)));
                PlayerSeason Stats(TransferDeal deal) => deal.PersonId is uint dealId
                    ? squad.FirstOrDefault(p => p.PersonId == dealId) : squad.FirstOrDefault(p => p.Name == deal.Player);
                var bargain = _d.Arrivals.Where(t => !t.Loan && t.Fee < 1_000_000).Select(t => (Deal: t, Player: Stats(t)))
                    .Where(x => x.Player != null && x.Player.Appearances >= 20 && x.Player.AverageRating >= 7.0)
                    .OrderByDescending(x => x.Player.AverageRating).FirstOrDefault();
                if (bargain.Player != null)
                    Add("bargain", bargain.Deal.Fee <= 0 ? BadgeTier.Gold : BadgeTier.Silver, ("player", bargain.Player.Name),
                        ("fee", bargain.Deal.Fee <= 0 ? _s.Get("badge.free") : Cash(bargain.Deal.Fee)), ("rating", _s.Decimal(bargain.Player.AverageRating)));
                var loans = _d.Arrivals.Where(t => t.Loan).ToList();
                Tiered("loanarmy", loans.Count, 4, 6, 8, ("count", N(loans.Count)));
                var loanStar = loans.Select(t => Stats(t)).Where(p => p != null && p.Appearances >= 15 && p.AverageRating >= 7.2)
                    .OrderByDescending(p => p.AverageRating).FirstOrDefault();
                if (loanStar != null) Add("loanstar", BadgeTier.Silver, ("player", loanStar.Name), ("rating", _s.Decimal(loanStar.AverageRating)));
                var partner = _d.Arrivals.Concat(_d.Departures).Where(t => !string.IsNullOrWhiteSpace(t.OtherClub))
                    .GroupBy(t => t.OtherClub).OrderByDescending(g => g.Count()).FirstOrDefault();
                if (partner != null && partner.Count() >= 3) Add("regularpartner", BadgeTier.Bronze, ("club", partner.Key), ("count", N(partner.Count())));
                if (_d.FeesPaid is double paidOut && _d.FeesReceived is double takenIn && paidOut >= 20_000_000 && takenIn >= 20_000_000
                    && Math.Abs(paidOut - takenIn) <= Math.Max(paidOut, takenIn) * 0.05)
                    Add("balancedbooks", BadgeTier.Silver, ("paid", Cash(paidOut)), ("received", Cash(takenIn)));
                var flop = _d.Arrivals.Where(t => !t.Loan && t.Fee >= 20_000_000).Select(t => (Deal: t, Player: Stats(t)))
                    .Where(x => x.Player != null && x.Player.Appearances < 10 && _d.SeasonComplete)
                    .OrderByDescending(x => x.Deal.Fee).FirstOrDefault();
                if (flop.Player != null) Add("flop", BadgeTier.Bronze, ("player", flop.Player.Name), ("fee", Cash(flop.Deal.Fee)), ("apps", N(flop.Player.Appearances)));
            }

            // ── More curiosities ──
            int oneNil = league.Count(m => m.GoalsFor == 1 && m.GoalsAgainst == 0);
            Tiered("onenil", oneNil, 6, 9, 12, ("count", N(oneNil)));
            var carnival = competitiveMatches.Where(m => m.GoalsFor + m.GoalsAgainst >= 9).OrderByDescending(m => m.GoalsFor + m.GoalsAgainst).FirstOrDefault();
            if (carnival != null) Add("goalcarnival", BadgeTier.Silver, ("score", $"{carnival.GoalsFor}-{carnival.GoalsAgainst}"), ("opponent", carnival.Opponent ?? "?"));
            if (league.Count >= 20)
            {
                double goalsPerGame = league.Sum(m => m.GoalsFor + m.GoalsAgainst) / (double)league.Count;
                if (goalsPerGame >= 3.5) Add("entertainers", goalsPerGame >= 4.0 ? BadgeTier.Silver : BadgeTier.Bronze, ("value", _s.Decimal(goalsPerGame)));
                if (goalsPerGame <= 1.9) Add("parkthebus", BadgeTier.Bronze, ("value", _s.Decimal(goalsPerGame)));
                var lastTen = league.Skip(league.Count - 10).ToList();
                if (_d.SeasonComplete && lastTen.Count(m => m.Outcome == 'W') <= 1) Add("collapse", BadgeTier.Bronze, ("won", N(lastTen.Count(m => m.Outcome == 'W'))));
            }

            // ── The manager's journey: every club of this career ──
            var journey = _d.CareerJournal.Select(j => (j.Season, j.Club, j.Division, j.Position, j.Zone, j.Champion, Titles: j.Titles ?? new List<string>())).ToList();
            string ownZone = SeasonHistory.OwnZone(_d);
            journey.Add((_d.Season, _d.Club, _d.Division, _d.LeaguePosition, ownZone, champion, _d.ConfirmedTitles.ToList()));
            if (_d.CareerJournal.Count > 0)
            {
                int clubCount = journey.Select(j => j.Club).Distinct().Count();
                Tiers("journeyman", clubCount, new double[] { 2, 3, 5, 8 }, ("count", N(clubCount)));
                Tiers("careerseasons", journey.Count, new double[] { 5, 10, 15, 20 }, ("count", N(journey.Count)));
                int careerTrophies = journey.Sum(j => j.Titles.Count);
                Tiers("careertrophies", careerTrophies, new double[] { 5, 10, 20, 30 }, ("count", N(careerTrophies)));
                int titleClubs = journey.Where(j => j.Champion).Select(j => j.Club).Distinct().Count();
                if (titleClubs >= 2) Add("titlesacross", titleClubs >= 3 ? BadgeTier.Legend : BadgeTier.Gold, ("count", N(titleClubs)));
                int divisionsSeen = journey.Where(j => j.Division != null).Select(j => j.Division).Distinct().Count();
                Tiered("divisions", divisionsSeen, 3, 4, 6, ("count", N(divisionsSeen)));
                // A promotion: an "up" zone, or the same club in another league next season after finishing in the top three.
                var promoted = new List<int>();
                for (int i = 0; i < journey.Count; i++)
                {
                    bool up = journey[i].Zone == "up" || (i + 1 < journey.Count && journey[i + 1].Club == journey[i].Club
                        && journey[i + 1].Division != null && journey[i + 1].Division != journey[i].Division && journey[i].Position is int finished && finished <= 3);
                    if (up) promoted.Add(i);
                }
                Tiers("ladder", promoted.Count, new double[] { 2, 3, 4, 5 }, ("count", N(promoted.Count)));
                int promotedClubs = promoted.Select(i => journey[i].Club).Distinct().Count();
                if (promotedClubs >= 2) Add("promotionsacross", promotedClubs >= 3 ? BadgeTier.Gold : BadgeTier.Silver, ("count", N(promotedClubs)));
                int streak = 0, bestStreak = 0;
                for (int i = 0; i < journey.Count; i++)
                {
                    streak = promoted.Contains(i) && (streak == 0 || journey[i - 1].Club == journey[i].Club) ? streak + 1 : promoted.Contains(i) ? 1 : 0;
                    bestStreak = Math.Max(bestStreak, streak);
                }
                if (bestStreak >= 2) Add("backtoback", bestStreak >= 3 ? BadgeTier.Legend : BadgeTier.Silver, ("count", N(bestStreak)));
                bool newHere = !_d.CareerJournal.Any(j => j.Club == _d.Club);
                if (newHere)
                {
                    if (champion) Add("instantimpact", BadgeTier.Gold, ("club", _d.Club ?? "?"));
                    else Add("newjob", BadgeTier.Bronze, ("club", _d.Club ?? "?"), ("before", _d.CareerJournal[_d.CareerJournal.Count - 1].Club));
                }
                else if (_d.CareerJournal[_d.CareerJournal.Count - 1].Club != _d.Club)
                    Add("homecoming", BadgeTier.Silver, ("club", _d.Club ?? "?"));
            }
            if (IsGrassroots(_d.Division))
            {
                if (champion) Add("grassrootskings", BadgeTier.Silver, ("division", _d.Division));
                else Add("grassroots", BadgeTier.Bronze, ("division", _d.Division));
            }
            if (_d.WeeklyWages is double wageBill && wageBill > 0 && wageBill <= 20_000 && (champion || ownZone == "up"))
                Add("shoestring", BadgeTier.Gold, ("wages", Cash(wageBill)));


            // ── v0.9.9 additions ──
            int cleanWins = LongestRun(competitiveMatches, m => m.Outcome == 'W' && m.GoalsAgainst == 0);
            Tiered("cleanwins", cleanWins, 3, 5, 7, ("count", N(cleanWins)));
            var busyMonths = competitiveMatches.Where(m => m.Date != null).GroupBy(m => (m.Date.Value.Year, m.Date.Value.Month))
                .Where(g => g.Count() >= 7 && g.All(m => m.Outcome != 'L')).OrderByDescending(g => g.Count()).FirstOrDefault();
            if (busyMonths != null) Add("busymonth", BadgeTier.Silver, ("month", _s.Month(busyMonths.Key.Month)), ("count", N(busyMonths.Count())));
            if (_d.SeasonComplete && league.Count >= 10 && league[0].Outcome == 'W' && league[league.Count - 1].Outcome == 'W')
                Add("bookends", BadgeTier.Bronze);
            var tablePlaces = _d.Standings.Where(s => s.Position != null && s.Team != null && s.Team != _d.Club && s.Team != _d.ClubLongName)
                .GroupBy(s => s.Team).ToDictionary(g => g.Key, g => g.First().Position.Value);
            if (tablePlaces.Count >= 7 && position is int ownPlace)
            {
                string rival = tablePlaces.Where(t => t.Value == (ownPlace == 1 ? 2 : 1)).Select(t => t.Key).FirstOrDefault();
                var rivalGames = league.Where(m => m.Opponent == rival).ToList();
                if (rival != null && rivalGames.Count >= 2 && rivalGames.All(m => m.Outcome == 'W'))
                    Add("rivalbeaten", BadgeTier.Gold, ("club", rival));
                if (size > 0)
                {
                    var bottom = tablePlaces.Where(t => t.Value > size - 3).Select(t => t.Key).ToHashSet();
                    var slip = league.FirstOrDefault(m => m.Outcome == 'L' && m.Opponent != null && bottom.Contains(m.Opponent));
                    if (slip != null) Add("banana", BadgeTier.Bronze, ("club", slip.Opponent), ("score", $"{slip.GoalsFor}-{slip.GoalsAgainst}"));
                }
            }
            if (!_d.Unavailable.Contains("transfers"))
            {
                var signedIds = new HashSet<uint>(_d.Arrivals.Where(t => !t.Loan && t.PersonId != null).Select(t => t.PersonId.Value));
                var debut = squad.Where(p => p.PersonId is uint did && signedIds.Contains(did) && p.Goals >= 10).OrderByDescending(p => p.Goals).FirstOrDefault();
                if (debut != null) Add("debutgoals", debut.Goals >= 20 ? BadgeTier.Gold : BadgeTier.Silver, ("player", debut.Name), ("goals", N(debut.Goals)));
                if (_d.SeasonComplete && !_d.Arrivals.Any(t => !t.Loan)) Add("nosignings", BadgeTier.Bronze);
                var revengeSale = _d.Departures.Where(t => !t.Loan && t.OtherClub != null && t.Date != null)
                    .SelectMany(t => competitiveMatches.Where(m => m.Opponent == t.OtherClub && m.Date > t.Date && m.Outcome == 'L').Select(m => (Deal: t, Match: m)))
                    .FirstOrDefault();
                if (revengeSale.Deal != null) Add("formerclub", BadgeTier.Bronze, ("player", revengeSale.Deal.Player ?? "?"), ("club", revengeSale.Deal.OtherClub));
            }
            var scorerNow = squad.OrderByDescending(p => p.Goals).FirstOrDefault();
            // boot-end-v1 (블랙번 8/7 ㊺: '2시즌 연속 팀 득점왕' after one cup game, 2 goals): a season's top scorer is known only once it is over
            if (_d.SeasonComplete && scorerNow != null && scorerNow.Goals > 0)
            {
                int run = 1;
                foreach (var past in _d.PastSeasons)
                {
                    if (past.TopScorer != scorerNow.Name) break;
                    run++;
                }
                if (run >= 2) Add("goldenboot", run >= 3 ? BadgeTier.Gold : BadgeTier.Silver, ("player", scorerNow.Name), ("count", N(run)));
            }
            var bestRated = squad.Where(p => p.AverageRating > 0 && p.Appearances >= Math.Max(5, _d.PlayerOfTheSeasonMinimum)).OrderByDescending(p => p.AverageRating).FirstOrDefault();
            if (bestRated != null && bestRated.PositionLine == 1)
                Add("defenderking", BadgeTier.Silver, ("player", bestRated.Name), ("rating", _s.Decimal(bestRated.AverageRating)));
            var scorelines = new HashSet<string>(league.Select(m => $"{m.GoalsFor}-{m.GoalsAgainst}"));
            int collectedScores = new[] { "0-0", "1-0", "0-1", "1-1", "2-0", "0-2", "2-1", "1-2", "2-2", "3-3" }.Count(scorelines.Contains);
            if (collectedScores == 10) Add("allscores", BadgeTier.Silver);
            if (positions.Length == league.Count && positions.Length > 0 && size > 0)
            {
                int? xmas = null;
                for (int i = 0; i < league.Count; i++)
                    if (league[i].Date is DateTime xmasDay && xmasDay.Month == 12 && xmasDay.Day <= 25 && positions[i] is int xmasRank && xmasRank > 0)
                        xmas = xmasRank;
                if (xmas == size) Add("christmaslast", BadgeTier.Bronze);
            }
            if (_d.SeasonComplete && league.Count >= 10 && league.Take(5).All(m => m.Outcome == 'L') && position is int survived && size > 0 && StayedUp(survived))
                Add("badstart", BadgeTier.Gold, ("position", _s.Ordinal(survived)));
            if (total != null)
            {
                int careerWins = total.Won + _d.CareerJournal.Sum(j => j.Won ?? 0);
                if (_d.CareerJournal.Count > 0)
                    Tiers("careerwins", careerWins, new double[] { 100, 300, 500, 1000 }, ("count", N(careerWins)));
            }
            if (LeagueRules.IsTopFlight(_d.Division) && _d.CareerJournal.Any(j => LeagueRules.IsLowerLeague(j.Division) || IsGrassroots(j.Division)))
            {
                bool fromBottom = _d.CareerJournal.Any(j => IsGrassroots(j.Division));
                Add("toptier", fromBottom ? BadgeTier.Legend : BadgeTier.Gold, ("division", _d.Division));
            }
            if (_d.CareerJournal.Count > 0)
            {
                var lastYear = _d.CareerJournal[_d.CareerJournal.Count - 1];
                bool wentDown = lastYear.Club == _d.Club && (lastYear.Zone == "down"
                    || lastYear.Division != null && _d.Division != null && lastYear.Division != _d.Division
                       && lastYear.Position is int lastPlace && lastYear.Teams is int lastTeams && lastPlace > lastTeams - 4);
                string nowZone = SeasonHistory.OwnZone(_d);
                if (wentDown && (nowZone == "up" || champion)) Add("bounceback", BadgeTier.Silver, ("division", _d.Division ?? "?"));
            }

            // ── Club career totals over the recorded seasons ──
            if (_d.PastSeasons.Count > 0 && total != null && total.Played > 0)
            {
                var seasonsSoFar = _d.PastSeasons.Where(s => s.Played > 0).ToList();
                int clubWins = total.Won + seasonsSoFar.Sum(s => s.Won);
                int clubGoals = total.GoalsFor + seasonsSoFar.Sum(s => s.GoalsFor);
                int clubPoints = (_d.PointsFromTable ?? total.Points) + seasonsSoFar.Sum(s => s.Points);
                int recorded = seasonsSoFar.Count + 1;
                Tiers("clubwins", clubWins, new double[] { 50, 100, 200, 400 }, ("count", N(clubWins)), ("seasons", N(recorded)));
                Tiers("clubgoals", clubGoals, new double[] { 150, 300, 600, 1000 }, ("count", N(clubGoals)), ("seasons", N(recorded)));
                Tiers("clubpoints", clubPoints, new double[] { 200, 400, 800, 1500 }, ("count", N(clubPoints)), ("seasons", N(recorded)));
                int leagueTitles = (champion ? 1 : 0) + _d.PastSeasons.Count(s => s.Titles != null && s.Division != null && s.Titles.Contains(s.Division));
                Tiered("clubtitles", leagueTitles, 2, 3, 5, ("count", N(leagueTitles)));
                if (_d.PastSeasons.Any(s => s.CleanSheets != null))
                {
                    int clubCleanSheets = cleanSheets + _d.PastSeasons.Sum(s => s.CleanSheets ?? 0);
                    Tiered("clubcleansheets", clubCleanSheets, 30, 60, 100, ("count", N(clubCleanSheets)));
                }
                if (remembered.Count > 0)
                {
                    int clubBadges = badges.Count + remembered.Sum(s => s.Badges.Count);
                    Tiers("clubbadges", clubBadges, new double[] { 50, 100, 200, 400 }, ("count", N(clubBadges)));
                }
            }

            // ── Player careers at the club over the recorded seasons ──
            if (_d.PastPlayers.Count > 0)
            {
                var careers = ClubCareers();
                var topGoals = careers.OrderByDescending(p => p.Goals).FirstOrDefault();
                if (topGoals != null)
                    Tiers("legendgoals", topGoals.Goals, new double[] { 50, 100, 150, 200 }, ("player", topGoals.Name), ("goals", N(topGoals.Goals)), ("seasons", N(topGoals.Seasons)));
                var topAssists = careers.OrderByDescending(p => p.Assists).FirstOrDefault();
                if (topAssists != null)
                    Tiers("legendassists", topAssists.Assists, new double[] { 30, 60, 100, 150 }, ("player", topAssists.Name), ("assists", N(topAssists.Assists)), ("seasons", N(topAssists.Seasons)));
                var topApps = careers.OrderByDescending(p => p.Appearances).FirstOrDefault();
                if (topApps != null)
                    Tiers("legendapps", topApps.Appearances, new double[] { 100, 200, 300, 400 }, ("player", topApps.Name), ("apps", N(topApps.Appearances)), ("seasons", N(topApps.Seasons)));
                var longest = careers.OrderByDescending(p => p.Seasons).ThenByDescending(p => p.Appearances).FirstOrDefault();
                if (longest != null)
                    Tiers("legendseasons", longest.Seasons, new double[] { 5, 8, 10, 12 }, ("player", longest.Name), ("seasons", N(longest.Seasons)));
                bool Same(uint? idA, string nameA, uint? idB, string nameB) => idA != null && idB != null ? idA == idB : nameA == nameB;
                int recordedSeasons = _d.PastPlayers.Count + 1;
                // One-club man: in the squad in every recorded season, this one included.
                var loyal = careers.Where(p => p.Seasons == recordedSeasons && squad.Any(s => Same(s.PersonId, s.Name, p.PersonId, p.Name)))
                    .OrderByDescending(p => p.Appearances).FirstOrDefault();
                if (loyal != null && recordedSeasons >= 5)
                    Tiers("oneclubman", loyal.Seasons, new double[] { 5, 8, 10, 12 }, ("player", loyal.Name), ("seasons", N(loyal.Seasons)));
                // Farewell: a long-serving veteran of last season who is gone without a transfer (most likely retired).
                var lastSquad = _d.PastPlayers[0].Players;
                var farewell = lastSquad
                    .Where(old => old.Age >= 32
                        && !_d.Players.Any(now => Same(now.PersonId, now.Name, old.PersonId, old.Name))
                        && !_d.Departures.Any(d => Same(d.PersonId, d.Player, old.PersonId, old.Name)))
                    .Select(old => (Old: old, Career: careers.FirstOrDefault(p => Same(p.PersonId, p.Name, old.PersonId, old.Name))))
                    .Where(x => x.Career != null && x.Career.Seasons >= 5)
                    .OrderByDescending(x => x.Career.Appearances).FirstOrDefault();
                if (farewell.Career != null)
                    Add("farewell", farewell.Career.Seasons >= 10 ? BadgeTier.Legend : BadgeTier.Gold, ("player", farewell.Old.Name),
                        ("seasons", N(farewell.Career.Seasons)), ("apps", N(farewell.Career.Appearances)));
                // Homegrown: a player first recorded here at 18 or younger, still here at 24 or younger after three or more seasons.
                var homegrown = squad.Where(p => p.Age > 0 && p.Age <= 24)
                    .Select(p => (Player: p, Seen: _d.PastPlayers.Select(s => s.Players.FirstOrDefault(o => Same(o.PersonId, o.Name, p.PersonId, p.Name)))
                        .Where(o => o != null).ToList()))
                    .Where(x => x.Seen.Count >= 2 && x.Seen.Min(o => o.Age) is int firstAge && firstAge > 0 && firstAge <= 18)
                    .OrderByDescending(x => x.Seen.Count).ThenByDescending(x => x.Player.AverageRating).FirstOrDefault();
                if (homegrown.Player != null)
                    Add("homegrown", homegrown.Seen.Count + 1 >= 5 ? BadgeTier.Gold : BadgeTier.Silver, ("player", homegrown.Player.Name),
                        ("age", N(homegrown.Seen.Min(o => o.Age))), ("seasons", N(homegrown.Seen.Count + 1)));
            }
            // ── Extras: results, dates, the final table and the career journal only ──
            for (int i = 0; i + 1 < competitiveMatches.Count; i++)
            {
                var blowout = competitiveMatches[i];
                var hangover = competitiveMatches[i + 1];
                if (blowout.GoalsFor - blowout.GoalsAgainst >= 5 && hangover.GoalsAgainst - hangover.GoalsFor >= 3)
                {
                    Add("heavenhell", BadgeTier.Bronze, ("win", $"{blowout.GoalsFor}-{blowout.GoalsAgainst}"),
                        ("loss", $"{hangover.GoalsFor}-{hangover.GoalsAgainst}"));
                    break;
                }
            }
            int drawRun = LongestRun(league, m => m.Outcome == 'D');
            Tiered("drawtrain", drawRun, 3, 4, 5, ("count", _s.Count(drawRun, "match")));
            var knownRounds = positions.Where(p => p.HasValue).Select(p => p.Value).ToList();
            if (_d.SeasonComplete && size >= 14 && knownRounds.Count >= Math.Max(10, league.Count / 2))
            {
                int worst = knownRounds.Max();
                if (worst <= 10)
                    Add("steadytop", worst <= 3 ? BadgeTier.Gold : worst <= 6 ? BadgeTier.Silver : BadgeTier.Bronze, ("worst", _s.Ordinal(worst)));
            }
            if (_d.SeasonComplete && positions.Length >= 10 && positions[positions.Length - 2] is int beforeLast)
            {
                if (champion && beforeLast > 1) Add("lastdaytitle", BadgeTier.Gold, ("before", _s.Ordinal(beforeLast)));
                if (markedDown && beforeLast > lastSafe && beforeLast <= size && position is int escaped && StayedUp(escaped))
                    Add("lastdayescape", BadgeTier.Gold, ("before", _s.Ordinal(beforeLast)), ("position", _s.Ordinal(escaped)));
            }
            int? ownPoints = _d.Standings.Where(r => r.Team == _d.Club || (_d.ClubLongName != null && r.Team == _d.ClubLongName))
                .Select(r => r.Points).FirstOrDefault();
            if (_d.SeasonComplete && ownPoints is int pointsNow)
            {
                int? runnerUp = _d.Standings.Where(r => r.Position == 2).Select(r => r.Points).FirstOrDefault();
                if (champion && runnerUp is int secondPoints && pointsNow - secondPoints >= 0 && pointsNow - secondPoints <= 1)
                    Add("photofinish", BadgeTier.Gold, ("gap", N(pointsNow - secondPoints)));
                var relegatedPoints = _d.Standings.Where(r => r.Points.HasValue && _d.TeamZones.TryGetValue(r.Team, out var rowZone) && rowZone == "down")
                    .Select(r => r.Points.Value).ToList();
                if (zone != "down" && relegatedPoints.Count > 0 && pointsNow - relegatedPoints.Max() >= 0 && pointsNow - relegatedPoints.Max() <= 1)
                    Add("skinofteeth", BadgeTier.Silver, ("gap", N(pointsNow - relegatedPoints.Max())));
            }
            var youngScorers = _d.Squad.Where(p => p.Age > 0 && p.Age <= 21 && p.Goals >= 10).OrderByDescending(p => p.Goals).ToList();
            if (youngScorers.Count >= 2)
                Add("youngguns", youngScorers.Count >= 3 ? BadgeTier.Legend : BadgeTier.Gold,
                    ("players", string.Join(", ", youngScorers.Take(3).Select(p => $"{p.Name} {p.Goals}"))));
            var busiest = _d.Squad.OrderByDescending(p => p.Appearances).FirstOrDefault();
            if (busiest != null) Tiered("workhorse", busiest.Appearances, 50, 55, 60, ("player", busiest.Name), ("apps", N(busiest.Appearances)));
            if (_d.CareerJournal.Count > 0 && _d.ConfirmedTitles.Count > 0 && _d.CareerJournal.All(j => (j.Titles?.Count ?? 0) == 0))
                Add("firsttrophy", BadgeTier.Gold, ("trophy", _d.ConfirmedTitles.First()));
            var titleLeagues = journey.Where(j => j.Champion && j.Division != null && j.Club != null).GroupBy(j => j.Division)
                .FirstOrDefault(g => g.Select(j => j.Club).Distinct().Count() >= 2);
            if (titleLeagues != null)
                Add("sameleague", BadgeTier.Legend, ("division", titleLeagues.Key), ("clubs", string.Join(", ", titleLeagues.Select(j => j.Club).Distinct())));
            bool OnDay(MatchResult m, int month, int day) => m.Date is DateTime kickoff && kickoff.Month == month && kickoff.Day == day;
            var newYear = competitiveMatches.FirstOrDefault(m => OnDay(m, 1, 1) && m.Outcome == 'W');
            if (newYear != null) Add("newyearwin", BadgeTier.Bronze, ("score", $"{newYear.GoalsFor}-{newYear.GoalsAgainst}"), ("opponent", newYear.Opponent ?? "?"));
            var boxing = competitiveMatches.FirstOrDefault(m => OnDay(m, 12, 26) && m.Outcome == 'W');
            if (boxing != null) Add("boxingday", BadgeTier.Bronze, ("score", $"{boxing.GoalsFor}-{boxing.GoalsAgainst}"), ("opponent", boxing.Opponent ?? "?"));
            var fool = competitiveMatches.FirstOrDefault(m => OnDay(m, 4, 1) && m.GoalsAgainst - m.GoalsFor >= 3);
            if (fool != null) Add("aprilfool", BadgeTier.Bronze, ("score", $"{fool.GoalsFor}-{fool.GoalsAgainst}"), ("opponent", fool.Opponent ?? "?"));
            var friday = competitiveMatches.FirstOrDefault(m => m.Date is DateTime kickoff && kickoff.Day == 13 && kickoff.DayOfWeek == DayOfWeek.Friday && m.Outcome == 'W');
            if (friday != null) Add("friday13", BadgeTier.Bronze, ("score", $"{friday.GoalsFor}-{friday.GoalsAgainst}"), ("opponent", friday.Opponent ?? "?"));

            // ── Head-to-head, form and career curiosities ──
            if (_d.SeasonComplete && league.Count >= 20)
            {
                var homeGames = league.Where(m => m.Home).ToList();
                var awayGames = league.Where(m => !m.Home).ToList();
                if (homeGames.Count > 0 && homeGames.Count(m => m.Outcome == 'W') == awayGames.Count(m => m.Outcome == 'W')
                    && homeGames.Count(m => m.Outcome == 'D') == awayGames.Count(m => m.Outcome == 'D')
                    && homeGames.Count(m => m.Outcome == 'L') == awayGames.Count(m => m.Outcome == 'L'))
                    Add("mirror", BadgeTier.Silver, ("won", N(homeGames.Count(m => m.Outcome == 'W'))),
                        ("drawn", N(homeGames.Count(m => m.Outcome == 'D'))), ("lost", N(homeGames.Count(m => m.Outcome == 'L'))));
            }
            for (int i = 2; i < competitiveMatches.Count; i++)
            {
                var sameScore = competitiveMatches[i];
                if (competitiveMatches.Skip(i - 2).Take(3).All(m => m.GoalsFor == sameScore.GoalsFor && m.GoalsAgainst == sameScore.GoalsAgainst))
                {
                    Add("copycat", BadgeTier.Bronze, ("score", $"{sameScore.GoalsFor}-{sameScore.GoalsAgainst}"));
                    break;
                }
            }
            int highLosses = competitiveMatches.Count(m => m.Outcome == 'L' && m.GoalsFor >= 3);
            if (highLosses >= 2) Add("scorelose", BadgeTier.Bronze, ("count", N(highLosses)));
            if (_d.SeasonComplete && total != null && total.Played >= 20 && total.Lost == 1) Add("onlyonce", BadgeTier.Gold, ("played", N(total.Played)));
            if (league.Count >= 10)
            {
                var firstTen = league.Take(10).ToList();
                if (firstTen.All(m => m.Outcome != 'W'))
                    Add("slowstart", BadgeTier.Bronze, ("drawn", N(firstTen.Count(m => m.Outcome == 'D'))), ("lost", N(firstTen.Count(m => m.Outcome == 'L'))));
            }
            if (_d.SeasonComplete && size > 0)
            {
                string lastTeam = _d.Standings.Where(r => r.Position == size).Select(r => r.Team).FirstOrDefault();
                int lostToLast = lastTeam == null ? 0 : league.Count(m => m.Opponent == lastTeam && m.Outcome == 'L');
                if (lostToLast >= 2) Add("bottomdouble", BadgeTier.Bronze, ("team", lastTeam));
            }
            if (_d.CareerJournal.Count > 0 && _d.SeasonComplete && size > 0 && position is int finishedAt)
            {
                var prevJournal = _d.CareerJournal[_d.CareerJournal.Count - 1];
                if (prevJournal.Champion && prevJournal.Club == _d.Club && prevJournal.Division == _d.Division && finishedAt > size / 2)
                    Add("hangover", BadgeTier.Bronze, ("position", _s.Ordinal(finishedAt)));
            }
            if (_d.SeasonComplete && journey.Count >= 3)
            {
                int climb = 0;
                for (int i = journey.Count - 1; i > 0; i--)
                {
                    var previousStep = journey[i - 1];
                    if (previousStep.Club != journey[i].Club || previousStep.Division != journey[i].Division) break;
                    if (journey[i].Position is not int better || previousStep.Position is not int worse || better >= worse) break;
                    climb++;
                }
                if (climb >= 2)
                    Add("stairway", climb >= 4 ? BadgeTier.Legend : climb >= 3 ? BadgeTier.Gold : BadgeTier.Silver, ("count", N(climb + 1)));
            }
            if (_d.PlayerOfTheSeason?.Name is string mvpName)
            {
                int mvpRun = 1;
                foreach (var past in _d.PastSeasons)
                {
                    if (past.Mvp != mvpName) break;
                    mvpRun++;
                }
                if (mvpRun >= 3) Add("mvpstreak", mvpRun >= 5 ? BadgeTier.Legend : BadgeTier.Gold, ("player", mvpName), ("count", N(mvpRun)));
            }
            var selflessPlayer = _d.Squad.Where(p => p.Goals == 0 && p.Assists >= 10).OrderByDescending(p => p.Assists).FirstOrDefault();
            if (selflessPlayer != null) Add("selfless", BadgeTier.Silver, ("player", selflessPlayer.Name), ("assists", N(selflessPlayer.Assists)));
            var oldScorer = _d.Squad.Where(p => p.Age >= 33 && p.Goals >= 15).OrderByDescending(p => p.Goals).FirstOrDefault();
            if (oldScorer != null) Add("oldmaster", BadgeTier.Gold, ("player", oldScorer.Name), ("age", N(oldScorer.Age)), ("goals", N(oldScorer.Goals)));
            int legendCount = _d.PastSeasons.Where(p => p.BadgeTiers != null).Sum(p => p.BadgeTiers.Values.Count(t => t >= 3))
                + badges.Count(b => b.Tier == BadgeTier.Legend);
            Tiers("legendhall", legendCount, new double[] { 3, 5, 10, 20 }, ("count", N(legendCount)));

            // ── Career streaks and rivalries (career journal and earlier season files) ──
            int StreakFromEnd(Func<int, bool> holds)
            {
                int run = 0;
                for (int k = journey.Count - 1; k >= 0 && holds(k); k--) run++;
                return run;
            }
            int lgTitles = journey.Count(j => j.Champion);
            Tiers("titlefactory", lgTitles, new double[] { 3, 5, 8, 12 }, ("count", N(lgTitles)));
            int trophyStreak = StreakFromEnd(k => journey[k].Titles.Count > 0);
            Tiers("trophyrun", trophyStreak, new double[] { 3, 5, 8, 12 }, ("count", N(trophyStreak)));
            if (_d.SeasonComplete)
            {
                int topThreeStreak = StreakFromEnd(k => journey[k].Position is int topPlace && topPlace > 0 && topPlace <= 3);
                Tiers("topthreerun", topThreeStreak, new double[] { 3, 5, 8, 12 }, ("count", N(topThreeStreak)));
                int europeStreak = StreakFromEnd(k => journey[k].Zone != null && journey[k].Zone.StartsWith("europe", StringComparison.Ordinal));
                Tiers("europeregular", europeStreak, new double[] { 3, 5, 8, 12 }, ("count", N(europeStreak)));
                bool everDown = journey.Any(j => j.Zone == "down");
                if (!everDown) Tiers("neverrelegated", journey.Count, new double[] { 10, 15, 20, 30 }, ("count", N(journey.Count)));
            }
            var seenKeywords = _d.CareerJournal.Where(j => j.Keywords != null).SelectMany(j => j.Keywords).Distinct().Count();
            Tiers("keywordcollector", seenKeywords, new double[] { 10, 20, 35, 50 }, ("count", N(seenKeywords)));
            var foeRecords = new Dictionary<string, int[]>(StringComparer.Ordinal);
            foreach (var past in _d.PastSeasons.Where(p => p.Opponents != null))
                foreach (var pair in past.Opponents)
                {
                    if (pair.Key == null || pair.Value == null || pair.Value.Length < 6) continue;
                    if (!foeRecords.TryGetValue(pair.Key, out var sum)) foeRecords[pair.Key] = sum = new int[6];
                    for (int k = 0; k < 6; k++) sum[k] += pair.Value[k];
                }
            if (foeRecords.Count > 0)
            {
                double foePpg(int[] r) => (r[1] * 3 + r[2]) / (double)Math.Max(1, r[0]);
                var worstFoe = foeRecords.Where(f => f.Value[0] >= 3 && f.Value[3] > 0).OrderBy(f => foePpg(f.Value)).ThenByDescending(f => f.Value[3]).FirstOrDefault();
                if (worstFoe.Key != null)
                {
                    var beatenFoe = competitiveMatches.FirstOrDefault(x => x.Opponent == worstFoe.Key && x.Outcome == 'W');
                    if (beatenFoe != null)
                        Add("nemesisbeaten", BadgeTier.Gold, ("team", worstFoe.Key), ("score", $"{beatenFoe.GoalsFor}-{beatenFoe.GoalsAgainst}"),
                            ("record", $"{worstFoe.Value[1]}-{worstFoe.Value[2]}-{worstFoe.Value[3]}"));
                }
            }
            foreach (var pair in SeasonHistory.OpponentRecords(_d.Matches))
            {
                if (!foeRecords.TryGetValue(pair.Key, out var sum)) foeRecords[pair.Key] = sum = new int[6];
                for (int k = 0; k < 6; k++) sum[k] += pair.Value[k];
            }
            var victimBest = foeRecords.OrderByDescending(f => f.Value[1]).ThenBy(f => f.Key, StringComparer.Ordinal).FirstOrDefault();
            if (victimBest.Key != null)
                Tiers("regularvictim", victimBest.Value[1], new double[] { 10, 15, 20, 30 }, ("team", victimBest.Key), ("count", N(victimBest.Value[1])),
                    ("played", N(victimBest.Value[0])));

            // ── v2.1: home, club history, cards, transfers, style and plain silliness ──
            var homeLeague = league.Where(x => x.Home).ToList();
            var awayLeague = league.Where(x => !x.Home).ToList();
            bool homeUnbeatenNow = _d.SeasonComplete && homeLeague.Count >= 5 && homeLeague.All(x => x.Outcome != 'L');
            int unbeatenHomes = _d.PastSeasons.Count(ps => ps.HomePlayed is int hp && hp >= 5 && ps.HomeLost == 0) + (homeUnbeatenNow ? 1 : 0);
            Tiered("fortresscareer", unbeatenHomes, 2, 3, 5, ("count", N(unbeatenHomes)));
            if (_d.SeasonComplete && FortressNow() == 4) Add("fortressmax", BadgeTier.Gold);
            int homePointsNow = homeLeague.Sum(x => Points(x)), awayPointsNow = awayLeague.Sum(x => Points(x));
            int awayBetter = _d.PastSeasons.Count(ps => ps.HomePlayed is int hp2 && hp2 > 0 && ps.AwayPoints is int ap
                && ap > (ps.HomeWon ?? 0) * 3 + (ps.HomeDrawn ?? 0)) + (_d.SeasonComplete && league.Count >= 10 && awayPointsNow > homePointsNow ? 1 : 0);
            if (awayBetter >= 2) Add("awaycomfort", BadgeTier.Bronze, ("count", N(awayBetter)));
            if (_d.SeasonComplete && homeLeague.Count >= 5 && awayLeague.Count >= 5)
            {
                double homePpgNow = homePointsNow / (double)homeLeague.Count, awayPpgNow = awayPointsNow / (double)awayLeague.Count;
                if (FortressLevel(homePpgNow) >= 3 && awayPpgNow < 1.0)
                    Add("homecat", BadgeTier.Bronze, ("home", _s.Decimal(homePpgNow)), ("away", _s.Decimal(awayPpgNow)));
            }
            var fortPrev = _d.PastSeasons.FirstOrDefault();
            if (_d.SeasonComplete && FortressNow() is int fortNow && fortPrev != null && fortPrev.HomePlayed is int fortPlayed && fortPlayed >= 5)
            {
                int fortWas = FortressLevel(((fortPrev.HomeWon ?? 0) * 3 + (fortPrev.HomeDrawn ?? 0)) / (double)fortPlayed);
                if (fortNow - fortWas >= 2)
                    Add("fortressup", BadgeTier.Silver, ("from", _s.Get("fortress.level." + fortWas)), ("to", _s.Get("fortress.level." + fortNow)));
                if (fortWas >= 3 && fortNow <= 1)
                    Add("fortressfall", BadgeTier.Bronze, ("from", _s.Get("fortress.level." + fortWas)), ("to", _s.Get("fortress.level." + fortNow)));
            }

            // ── v4: the away army's own achievements, the twins of the fortress ones ──
            try
            {
                int? ArmyOf(SeasonSnapshot ps)
                {
                    if (ps.AwayPlayed is not int played || played < MinSideGames) return null;
                    int pts = ps.AwayWon is int won ? won * 3 + (ps.AwayDrawn ?? 0) : ps.AwayPoints ?? -1;
                    return pts < 0 ? (int?)null : ArmyLevel(pts / (double)played);
                }
                int? armyNow = awayLeague.Count >= MinSideGames ? ArmyLevel(awayPointsNow / (double)awayLeague.Count) : null;
                if (_d.SeasonComplete && armyNow == 4) Add("armymax", BadgeTier.Gold);
                var armyPrev = _d.PastSeasons.FirstOrDefault();
                if (_d.SeasonComplete && armyNow is int armyToday && armyPrev != null && ArmyOf(armyPrev) is int armyWas)
                {
                    if (armyToday - armyWas >= 2)
                        Add("armyup", BadgeTier.Silver, ("from", _s.Get("army.level." + armyWas)), ("to", _s.Get("army.level." + armyToday)));
                    if (armyWas >= 3 && armyToday <= 1)
                        Add("armyfall", BadgeTier.Bronze, ("from", _s.Get("army.level." + armyWas)), ("to", _s.Get("army.level." + armyToday)));
                }
                if (_d.SeasonComplete && armyNow >= 3 && _d.PastSeasons.Count >= 2 && _d.PastSeasons.Take(2).All(ps => ArmyOf(ps) >= 3))
                    Add("army3", BadgeTier.Gold);
                int strongArmies = _d.PastSeasons.Count(ps => ArmyOf(ps) >= 3) + (_d.SeasonComplete && armyNow >= 3 ? 1 : 0);
                Tiered("armycareer", strongArmies, 2, 3, 5, ("count", N(strongArmies)));

                // Runs and walls on the road: these only grow, so they count during the season too.
                int awayRun = 0, awayRunBest = 0;
                foreach (var game in awayLeague.OrderBy(x => x.Date ?? DateTime.MaxValue))
                {
                    awayRun = game.Outcome == 'W' ? awayRun + 1 : 0;
                    awayRunBest = Math.Max(awayRunBest, awayRun);
                }
                Tiered("awayrun", awayRunBest, 3, 5, 8, ("count", N(awayRunBest)));
                int awayWalls = awayLeague.Count(x => x.GoalsAgainst == 0);
                Tiered("awaywall", awayWalls, 4, 7, 10, ("count", N(awayWalls)));

                // Away wins at the grounds of the final top four (the table is only final at the end).
                if (_d.SeasonComplete && _d.Standings.Count >= 6)
                {
                    var giants = new HashSet<string>(_d.Standings.Where(row => row.Position is int p && p <= 4 && row.Team != null
                        && !string.Equals(row.Team, _d.Club, StringComparison.OrdinalIgnoreCase)).Select(row => row.Team), StringComparer.OrdinalIgnoreCase);
                    int felled = awayLeague.Count(x => x.Outcome == 'W' && x.Opponent != null && giants.Contains(x.Opponent));
                    Tiered("awaygiant", felled, 1, 2, 3, ("count", N(felled)));
                }
            }
            catch (Exception) { /* optional extras */ }

            // ── v4.5: the community's achievement ideas that the season's data can tell exactly ──
            try
            {
                // 한글날 (9 October): a competitive win with three goals or more.
                var qHangul = competitiveMatches.FirstOrDefault(x => x.Outcome == 'W' && x.GoalsFor >= 3 && x.Date is DateTime qHd && qHd.Month == 10 && qHd.Day == 9);
                if (qHangul != null) Add("sejong", BadgeTier.Silver, ("opponent", qHangul.Opponent ?? "?"), ("score", qHangul.GoalsFor + "-" + qHangul.GoalsAgainst));

                // Three shootouts or more, all won.
                int qShootWins = competitiveMatches.Count(x => x.PenaltyWin), qShootLosses = competitiveMatches.Count(x => x.PenaltyLoss);
                if (_d.SeasonComplete && qShootWins >= 3 && qShootLosses == 0) Add("coolshootout", BadgeTier.Gold, ("count", N(qShootWins)));

                // Two cup finals or more in different cups, all lost.
                var qLostFinals = _d.Cups.Where(qCup => !qCup.PlayOff && qCup.LastMatch != null && IsFinalStage(qCup.LastMatch.Stage)
                        && (qCup.LastMatch.Outcome == 'L' || qCup.LastMatch.PenaltyLoss) && !_d.ConfirmedTitles.Contains(qCup.Competition))
                    .Select(qCup => qCup.Competition).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
                if (qLostFinals.Count >= 2) Add("runnerups", BadgeTier.Bronze, ("count", N(qLostFinals.Count)), ("cups", string.Join(", ", qLostFinals)));

                // The last league game won against a side in the relegation places of the final table.
                if (_d.SeasonComplete && league.Count > 0 && league[league.Count - 1] is { Outcome: 'W' } qLastDay && qLastDay.Opponent != null)
                {
                    var qRow = _d.Standings.FirstOrDefault(qS => string.Equals(qS.Team, qLastDay.Opponent, StringComparison.OrdinalIgnoreCase));
                    string qFate = LeagueRules.TableZone(_d, qRow.Team, qRow.Position, finalZones, out _);
                    if (qFate == "down") Add("dropzonereaper", BadgeTier.Silver, ("opponent", qLastDay.Opponent));
                }

                // Every league meeting with the derby side won without conceding (two or more).
                if (_d.SeasonComplete && DerbyPick() is { } qDerby)
                {
                    var qMeetings = league.Where(x => string.Equals(x.Opponent, qDerby.Team, StringComparison.OrdinalIgnoreCase)).ToList();
                    if (qMeetings.Count >= 2 && qMeetings.All(x => x.Outcome == 'W' && x.GoalsAgainst == 0))
                        Add("derbyking", BadgeTier.Gold, ("team", qDerby.Team), ("count", N(qMeetings.Count)));
                }

                var qOwn = _d.Squad.Where(p => !p.LoanedOut && !p.JoinedMidSeason).ToList();
                // 19 or younger with 25 starts or more.
                var qCadet = qOwn.Where(p => p.Age > 0 && p.Age <= 19 && p.Starts is int qSt && qSt >= 25).OrderByDescending(p => p.Starts).FirstOrDefault();
                if (qCadet != null) Add("academy", BadgeTier.Gold, ("player", qCadet.Name), ("age", N(qCadet.Age)), ("starts", N(qCadet.Starts ?? 0)));

                // 35 or older and the club's top scorer or top assister (10 games or more).
                if (_d.SeasonComplete && qOwn.Count > 0)
                {
                    int qTopGoals = qOwn.Max(p => p.Goals), qTopAssists = qOwn.Max(p => p.Assists);
                    var qElder = qOwn.FirstOrDefault(p => p.Age >= 35 && p.Appearances >= 10
                        && (p.Goals > 0 && p.Goals == qTopGoals || p.Assists > 0 && p.Assists == qTopAssists));
                    if (qElder != null) Add("lastdance", BadgeTier.Gold, ("player", qElder.Name), ("age", N(qElder.Age)));
                }

                // Three injuries or more and still a goal or an assist a game (10 games or more).
                if (_d.SeasonComplete)
                {
                    var qHurt = _d.Injuries.Where(i => i.ThisSeason).GroupBy(i => i.PersonId?.ToString() ?? i.Player ?? "", StringComparer.OrdinalIgnoreCase)
                        .Where(g => g.Key.Length > 0 && g.Count() >= 3).Select(g => g.First()).ToList();
                    var qGlass = qOwn.Where(p => p.Appearances >= 10 && (p.Goals + p.Assists) >= p.Appearances
                            && qHurt.Any(i => i.PersonId != null && i.PersonId == p.PersonId || i.PersonId == null && string.Equals(i.Player, p.Name, StringComparison.OrdinalIgnoreCase)))
                        .OrderByDescending(p => p.Goals + p.Assists).FirstOrDefault();
                    if (qGlass != null) Add("glassace", BadgeTier.Silver, ("player", qGlass.Name), ("points", N(qGlass.Goals + qGlass.Assists)), ("apps", N(qGlass.Appearances)));
                }

                if (!_d.Unavailable.Contains("transfers"))
                {
                    // Three free signings or more who each played 20 games.
                    PlayerSeason qPlayed(TransferDeal qDeal) => _d.Squad.FirstOrDefault(p => qDeal.PersonId != null && p.PersonId == qDeal.PersonId
                        || qDeal.PersonId == null && string.Equals(p.Name, qDeal.Player, StringComparison.OrdinalIgnoreCase));
                    int qBosmans = _d.Arrivals.Count(t => !t.Loan && t.Fee <= 0 && qPlayed(t) is { Appearances: >= 20 });
                    if (qBosmans >= 3) Add("bosman", BadgeTier.Silver, ("count", N(qBosmans)));

                    // Fifteen players or more sent out on loan.
                    int qLoansOut = _d.Departures.Where(t => t.Loan).Select(t => t.PersonId?.ToString() ?? t.Player).Distinct(StringComparer.OrdinalIgnoreCase).Count();
                    if (qLoansOut >= 15) Add("loanlord", BadgeTier.Silver, ("count", N(qLoansOut)));

                    // Sold for three times the fee the club paid (recorded signings), or a free signing sold for £10M or more.
                    var qBought = _d.PastSeasons.Where(ps => ps.Signings != null).SelectMany(ps => ps.Signings).ToList();
                    foreach (var qSale in _d.Departures.Where(t => !t.Loan && t.Fee > 0).OrderByDescending(t => t.Fee))
                    {
                        var qBuy = qBought.FirstOrDefault(b => qSale.PersonId != null && b.PersonId == qSale.PersonId
                            || qSale.PersonId == null && string.Equals(b.Name, qSale.Player, StringComparison.OrdinalIgnoreCase));
                        if (qBuy == null) continue;
                        if (qBuy.Fee > 0 ? qSale.Fee >= qBuy.Fee * 3 : qSale.Fee >= 10_000_000)
                        {
                            Add("merchant", BadgeTier.Gold, ("player", qSale.Player ?? "?"), ("bought", Cash(qBuy.Fee)), ("sold", Cash(qSale.Fee)));
                            break;
                        }
                    }

                    // Three deals or more on one deadline day.
                    var qMadDay = _d.Arrivals.Concat(_d.Departures).Where(t => t.Date is DateTime qDd &&
                            ((qDd.Month == 8 && qDd.Day >= 30) || (qDd.Month == 9 && qDd.Day <= 1) || (qDd.Month == 1 && qDd.Day >= 30) || (qDd.Month == 2 && qDd.Day <= 1)))
                        .GroupBy(t => t.Date.Value.Date).OrderByDescending(g => g.Count()).FirstOrDefault();
                    if (qMadDay != null && qMadDay.Count() >= 3) Add("deadlinemadness", BadgeTier.Silver, ("count", N(qMadDay.Count())), ("date", _s.Date(qMadDay.Key)));
                }

                // Formations: one shape in 90% of the games with a lineup, or five qShapes or more.
                var qShapes = _d.MatchLineup;
                if (qShapes != null && qShapes.MatchesWithLineup > 0)
                {
                    if (_d.SeasonComplete && qShapes.MatchesWithLineup >= 15 && qShapes.MatchesInFormation * 10 >= qShapes.MatchesWithLineup * 9)
                        Add("onetactic", BadgeTier.Bronze, ("formation", qShapes.Formation ?? "?"), ("count", N(qShapes.MatchesInFormation)), ("played", N(qShapes.MatchesWithLineup)));
                    if (qShapes.DistinctFormations >= 5) Add("nomad", BadgeTier.Bronze, ("count", N(qShapes.DistinctFormations)));
                }
            }
            catch (Exception) { /* optional extras */ }

            // ── v2.4: more joke, calendar and opponent badges (scores, dates and the table only) ──
            var v24Dated = competitiveMatches.Where(x => x.Date.HasValue).OrderBy(x => x.Date.Value).ToList();
            int peleWins = competitiveMatches.Count(x => x.GoalsFor == 3 && x.GoalsAgainst == 2);
            Tiered("pelescore", peleWins, 2, 3, 5, ("count", N(peleWins)));
            var fourAll = competitiveMatches.FirstOrDefault(x => x.GoalsFor == 4 && x.GoalsAgainst == 4);
            if (fourAll != null) Add("fourfour", BadgeTier.Bronze, ("opponent", fourAll.Opponent ?? "?"));
            int monWins = v24Dated.Count(x => x.Outcome == 'W' && x.Date.Value.DayOfWeek == DayOfWeek.Monday);
            if (monWins >= 3) Add("mondayman", BadgeTier.Bronze, ("count", N(monWins)));
            var midweekGames = v24Dated.Where(x => x.Date.Value.DayOfWeek is DayOfWeek.Tuesday or DayOfWeek.Wednesday or DayOfWeek.Thursday).ToList();
            if (_d.SeasonComplete && midweekGames.Count >= 8 && midweekGames.All(x => x.Outcome != 'L'))
                Add("midweek", BadgeTier.Silver, ("count", N(midweekGames.Count)));
            int spicyWins = competitiveMatches.Count(x => !x.Home && x.GoalsFor - x.GoalsAgainst >= 4);
            Tiered("spicyaway", spicyWins, 1, 2, 4, ("count", N(spicyWins)));
            if (v24Dated.Any(x => x.Outcome == 'W' && x.Date.Value.Month == 2 && x.Date.Value.Day == 29)) Add("leapday", BadgeTier.Silver);
            if (v24Dated.Any(x => x.Outcome == 'W' && x.Date.Value.Month == 11 && x.Date.Value.Day == 11)) Add("pepero", BadgeTier.Bronze);
            for (int v24i = 0; v24i + 1 < v24Dated.Count; v24i++)
            {
                var calm = v24Dated[v24i];
                var storm = v24Dated[v24i + 1];
                if (calm.GoalsFor == 0 && calm.GoalsAgainst == 0 && storm.GoalsFor - storm.GoalsAgainst >= 4)
                {
                    Add("coldhot", BadgeTier.Bronze, ("score", $"{storm.GoalsFor}-{storm.GoalsAgainst}"));
                    break;
                }
            }
            int closeLosses = competitiveMatches.Count(x => x.GoalsAgainst - x.GoalsFor == 1);
            if (closeLosses >= 8) Add("soclose", BadgeTier.Bronze, ("count", N(closeLosses)));
            var winterGames = v24Dated.Where(x => x.Date.Value.Month == 12 || x.Date.Value.Month == 1).ToList();
            if (winterGames.Count >= 6 && winterGames.All(x => x.Outcome != 'L') && v24Dated.Any(x => x.Date.Value.Month == 2))
                Add("winterking", BadgeTier.Silver, ("count", N(winterGames.Count)));
            int springLosses = v24Dated.Count(x => (x.Date.Value.Month == 4 || x.Date.Value.Month == 5) && x.Outcome == 'L');
            if (_d.SeasonComplete && springLosses >= 5) Add("springfever", BadgeTier.Bronze, ("count", N(springLosses)));
            if (_d.SeasonComplete && _d.Standings.Count >= 8)
            {
                var tableTeams = _d.Standings.Where(row => row.Position is int && !string.Equals(row.Team, _d.Club, StringComparison.OrdinalIgnoreCase)).ToList();
                bool Beat(string team) => league.Any(x => x.Outcome == 'W' && string.Equals(x.Opponent, team, StringComparison.OrdinalIgnoreCase));
                bool Met(string team) => league.Count(x => string.Equals(x.Opponent, team, StringComparison.OrdinalIgnoreCase)) >= 2;
                var topSides = tableTeams.Where(row => row.Position <= 4).Select(row => row.Team).ToList();
                if (topSides.Count >= 3 && topSides.All(Beat)) Add("topslayer", BadgeTier.Gold, ("count", N(topSides.Count)));
                var lastSide = tableTeams.OrderByDescending(row => row.Position).Select(row => row.Team).FirstOrDefault();
                if (lastSide != null && Met(lastSide) && !Beat(lastSide)) Add("bottomfear", BadgeTier.Bronze, ("team", lastSide));
            }

            // ── v2.4.2: more of the same spirit ──
            var santaLoss = v24Dated.FirstOrDefault(x => x.Outcome == 'L' && x.Date.Value.Month == 12 && x.Date.Value.Day >= 24 && x.Date.Value.Day <= 26);
            if (santaLoss != null) Add("nosanta", BadgeTier.Bronze, ("opponent", santaLoss.Opponent ?? "?"));
            var nemesisNow = competitiveMatches.Where(x => x.Outcome == 'L' && !string.IsNullOrEmpty(x.Opponent))
                .GroupBy(x => x.Opponent, StringComparer.OrdinalIgnoreCase).OrderByDescending(g => g.Count()).FirstOrDefault();
            if (nemesisNow != null && nemesisNow.Count() >= 3) Add("nemesisnew", BadgeTier.Bronze, ("team", nemesisNow.Key), ("count", N(nemesisNow.Count())));
            int dryRun = 0, dryBest = 0;
            foreach (var dryGame in v24Dated)
            {
                dryRun = dryGame.GoalsFor == 0 ? dryRun + 1 : 0;
                dryBest = Math.Max(dryBest, dryRun);
            }
            if (dryBest >= 5) Add("drought", BadgeTier.Bronze, ("count", N(dryBest)));
            int rainRun = 0, rainBest = 0;
            foreach (var rainGame in v24Dated)
            {
                rainRun = rainGame.GoalsFor >= 4 ? rainRun + 1 : 0;
                rainBest = Math.Max(rainBest, rainRun);
            }
            if (rainBest >= 3) Add("goalrain", BadgeTier.Silver, ("count", N(rainBest)));
            for (int sameI = 0; sameI + 1 < v24Dated.Count; sameI++)
            {
                if (!string.IsNullOrEmpty(v24Dated[sameI].Opponent)
                    && string.Equals(v24Dated[sameI].Opponent, v24Dated[sameI + 1].Opponent, StringComparison.OrdinalIgnoreCase))
                {
                    Add("sameopp", BadgeTier.Bronze, ("team", v24Dated[sameI].Opponent));
                    break;
                }
            }
            var v24Months = v24Dated.GroupBy(x => (x.Date.Value.Year, x.Date.Value.Month)).ToList();
            var cleanMonth = v24Months.FirstOrDefault(g => g.Count() >= 4 && g.All(x => x.GoalsAgainst == 0));
            if (cleanMonth != null) Add("cleanmonth", BadgeTier.Silver, ("month", N(cleanMonth.Key.Month)), ("count", N(cleanMonth.Count())));
            var dryMonth = v24Months.FirstOrDefault(g => g.Count() >= 3 && g.All(x => x.GoalsFor == 0));
            if (dryMonth != null) Add("scorelessmonth", BadgeTier.Bronze, ("month", N(dryMonth.Key.Month)));
            for (int zigI = 0; zigI + 6 <= v24Dated.Count; zigI++)
            {
                bool zig = true;
                for (int zigK = 0; zigK < 6 && zig; zigK++)
                    zig = v24Dated[zigI + zigK].Outcome == (zigK % 2 == 0 ? v24Dated[zigI].Outcome : (v24Dated[zigI].Outcome == 'W' ? 'L' : 'W'))
                        && v24Dated[zigI].Outcome != 'D';
                if (zig)
                {
                    Add("zigzag", BadgeTier.Bronze);
                    break;
                }
            }
            if (_d.SeasonComplete && _d.CareerJournal.Count > 0)
            {
                var promotedYear = _d.CareerJournal[_d.CareerJournal.Count - 1];
                bool cameUp = promotedYear.Club == _d.Club && (promotedYear.Zone == "up"
                    || promotedYear.Division != null && _d.Division != null && promotedYear.Division != _d.Division
                       && promotedYear.Position is int upPlace && upPlace <= 3);
                if (cameUp && SeasonHistory.OwnZone(_d) != "down" && !LeagueRules.IsTopFlight(promotedYear.Division))
                    Add("survivalcheck", BadgeTier.Silver, ("division", _d.Division ?? "?"));
            }

            // ── v2.7: calendar, scorelines, squad and career ──
            var xmasGames = v24Dated.Where(x => x.Date.Value.Month == 12 && x.Date.Value.Day >= 25).ToList();
            if (xmasGames.Count >= 2 && xmasGames.All(x => x.Outcome == 'W')) Add("merryxmas", BadgeTier.Silver, ("count", N(xmasGames.Count)));
            var septGames = v24Dated.Where(x => x.Date.Value.Month == 9).ToList();
            if (septGames.Count >= 3 && septGames.All(x => x.Outcome != 'L')) Add("chuseok", BadgeTier.Bronze, ("count", N(septGames.Count)));
            var janFirst = v24Dated.FirstOrDefault(x => x.Date.Value.Month == 1);
            if (janFirst != null && janFirst.GoalsFor - janFirst.GoalsAgainst >= 3) Add("newyearbig", BadgeTier.Bronze, ("score", $"{janFirst.GoalsFor}-{janFirst.GoalsAgainst}"));
            int weekendRun = 0, weekendWorst = 0;
            foreach (var wk in v24Dated.Where(x => x.Date.Value.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday))
            {
                weekendRun = wk.Outcome == 'L' ? weekendRun + 1 : 0;
                weekendWorst = Math.Max(weekendWorst, weekendRun);
            }
            if (weekendWorst >= 3) Add("weekendhangover", BadgeTier.Bronze, ("count", N(weekendWorst)));
            var winlessMonth = v24Months.FirstOrDefault(g => g.Count() >= 3 && g.All(x => x.Outcome != 'W'));
            if (winlessMonth != null) Add("monthoff", BadgeTier.Bronze, ("month", N(winlessMonth.Key.Month)));
            if (_d.SeasonComplete && _d.Standings.Count >= 8)
            {
                var onlyWins = competitiveMatches.Where(x => x.Outcome == 'W').ToList();
                if (onlyWins.Count == 1)
                {
                    var luckyRow = _d.Standings.FirstOrDefault(row => string.Equals(row.Team, onlyWins[0].Opponent, StringComparison.OrdinalIgnoreCase));
                    if (luckyRow.Position is int luckyAt && luckyAt <= 4) Add("lottery", BadgeTier.Silver, ("team", onlyWins[0].Opponent));
                }
            }
            if (new[] { 1, 2, 3 }.All(goalsUp => competitiveMatches.Any(x => x.GoalsFor == goalsUp && x.GoalsAgainst == 0)))
                Add("cleanset", BadgeTier.Bronze);
            if (_d.SeasonComplete && _d.Total != null && _d.Total.Played >= 10 && _d.Total.GoalsFor == _d.Total.GoalsAgainst)
                Add("perfectbalance", BadgeTier.Bronze, ("goals", N(_d.Total.GoalsFor)));
            var leagueStart = league.Where(x => x.Date.HasValue).OrderBy(x => x.Date.Value).Take(5).ToList();
            if (leagueStart.Count == 5 && leagueStart.All(x => x.Outcome == 'W')) Add("rocketstart", BadgeTier.Silver);
            if (_d.SeasonComplete && leagueStart.Count == 5 && leagueStart.Count(x => x.Outcome == 'W') <= 1 && position is int slowAt && slowAt <= 4)
                Add("slowchamp", BadgeTier.Gold, ("position", _s.Ordinal(slowAt)));
            var elder = _d.Squad.Where(p => p.Age >= 35 && p.Goals >= 5).OrderByDescending(p => p.Goals).FirstOrDefault();
            var kid = _d.Squad.Where(p => p.Age > 0 && p.Age <= 19 && p.Goals >= 5).OrderByDescending(p => p.Goals).FirstOrDefault();
            if (elder != null && kid != null) Add("fatherson", BadgeTier.Gold, ("old", elder.Name), ("young", kid.Name));
            if (_d.SeasonComplete && league.Count >= 20)
            {
                var ironKeeper = _d.Squad.FirstOrDefault(p => (p.PositionLine == 0 || p.Position == "GK") && p.Appearances >= league.Count && !p.JoinedMidSeason);
                if (ironKeeper != null) Add("keeperiron", BadgeTier.Silver, ("player", ironKeeper.Name), ("count", N(ironKeeper.Appearances)));
            }
            var ratedRegulars = _d.Squad.Where(p => p.Appearances >= 10 && p.AverageRating > 0 && !p.LoanedOut).ToList();
            var topRated = ratedRegulars.OrderByDescending(p => p.AverageRating).FirstOrDefault();
            if (topRated != null && _d.Arrivals.Any(t => t.Loan && SamePlayer(t.PersonId, t.Player, topRated.PersonId, topRated.Name)))
                Add("loanhero", BadgeTier.Silver, ("player", topRated.Name));
            if (_d.SeasonComplete)
            {
                int unused = _d.Squad.Count(p => p.Appearances == 0 && !p.LoanedOut);
                if (unused >= 5) Add("graveyard", BadgeTier.Bronze, ("count", N(unused)));
            }
            if (_d.SeasonComplete && FortressNow() is int fortToday && fortToday >= 3 && _d.PastSeasons.Count >= 2
                && _d.PastSeasons.Take(2).All(ps => ps.HomePlayed is int hp3 && hp3 >= 5 && FortressLevel(((ps.HomeWon ?? 0) * 3 + (ps.HomeDrawn ?? 0)) / (double)hp3) >= 3))
                Add("fortress3", BadgeTier.Gold);
            if (_d.ConfirmedTitles.Count > 0 && _d.CareerJournal.Count >= 2)
            {
                int lastAway = _d.CareerJournal.FindLastIndex(j => j.Club != _d.Club);
                if (lastAway > 0 && _d.CareerJournal.Take(lastAway).Any(j => j.Club == _d.Club))
                    Add("homecomingtitle", BadgeTier.Legend, ("club", _d.Club ?? "?"), ("trophy", _d.ConfirmedTitles.First()));
            }
            if (_d.ConfirmedTitles.Count > 0 && _d.PastSeasons.Count >= 1 && _d.PastSeasons.All(ps => ps.Titles == null || ps.Titles.Count == 0))
                Add("firstclubtitle", BadgeTier.Gold, ("trophy", _d.ConfirmedTitles.First()));
            int eraTrophies = _d.ConfirmedTitles.Count + _d.PastSeasons.Take(4).Sum(ps => ps.Titles?.Count ?? 0);
            if (eraTrophies >= 3) Add("goldenera", eraTrophies >= 5 ? BadgeTier.Legend : BadgeTier.Gold, ("count", N(eraTrophies)), ("seasons", N(Math.Min(5, _d.PastSeasons.Count + 1))));
            if (_d.SeasonComplete && _d.PastSeasons.Count >= 2 && position is int escapeAt && escapeAt <= 4
                && _d.PastSeasons.Take(2).All(ps => ps.Position is int was && ps.Teams is int tm && tm > 0 && was > tm / 2))
                Add("darkescape", BadgeTier.Gold, ("position", _s.Ordinal(escapeAt)));
            var lastSquadStats = _d.PastPlayers.Count > 0 ? _d.PastPlayers[0].Players : _d.PreviousPlayers;
            if (lastSquadStats != null)
            {
                var jump = _d.Squad.Where(x => x.Appearances >= 10 && x.AverageRating > 0)
                    .Select(x => (Player: x, Before: lastSquadStats.FirstOrDefault(o => SamePlayer(o.PersonId, o.Name, x.PersonId, x.Name))))
                    .Where(x => x.Before != null && x.Before.Appearances >= 10 && x.Before.AverageRating > 0)
                    .OrderByDescending(x => x.Player.AverageRating - x.Before.AverageRating).FirstOrDefault();
                if (jump.Player != null && jump.Player.AverageRating - jump.Before.AverageRating >= 0.5)
                    Add("potential", BadgeTier.Silver, ("player", jump.Player.Name), ("before", _s.Decimal(jump.Before.AverageRating)), ("after", _s.Decimal(jump.Player.AverageRating)));
            }
            if (_d.PastPlayers.Count > 0)
            {
                var bloomer = _d.Squad.Where(x => x.Age >= 26 && x.Appearances >= 15 && x.AverageRating >= 7.0)
                    .Select(x => (Player: x, Past: _d.PastPlayers.Select(ps => ps.Players.FirstOrDefault(o => SamePlayer(o.PersonId, o.Name, x.PersonId, x.Name)))
                        .Where(o => o != null && o.Appearances >= 5 && o.AverageRating > 0).ToList()))
                    .Where(x => x.Past.Count > 0 && x.Past.All(o => o.AverageRating < 7.0))
                    .OrderByDescending(x => x.Player.Age).FirstOrDefault();
                if (bloomer.Player != null) Add("latebloomer", BadgeTier.Silver, ("player", bloomer.Player.Name), ("age", N(bloomer.Player.Age)), ("rating", _s.Decimal(bloomer.Player.AverageRating)));
            }
            int goldCards = _d.Squad.Count(x => x.Appearances >= 5 && x.AverageRating >= 7.2);
            if (goldCards >= 5) Add("goldsquad", goldCards >= 8 ? BadgeTier.Legend : BadgeTier.Gold, ("count", N(goldCards)));
            string topRatedNow = _d.Squad.Where(x => x.Appearances >= 10 && x.AverageRating > 0).OrderByDescending(x => x.AverageRating).FirstOrDefault()?.Name;
            if (topRatedNow != null && _d.PastSeasons.Count >= 2 && _d.PastSeasons[0].TopRated == topRatedNow && _d.PastSeasons[1].TopRated == topRatedNow)
                Add("acethree", BadgeTier.Gold, ("player", topRatedNow));
            var olderSignings = _d.PastSeasons.Skip(1).Where(ps => ps.Signings != null).SelectMany(ps => ps.Signings).ToList();
            var stroke = olderSignings.Select(sg => (Deal: sg, Now: _d.Squad.FirstOrDefault(x => SamePlayer(x.PersonId, x.Name, sg.PersonId, sg.Name))))
                .FirstOrDefault(x => x.Now != null && x.Now.Appearances >= 20 && x.Now.AverageRating >= 7.0);
            if (stroke.Now != null) Add("masterstroke", BadgeTier.Gold, ("player", stroke.Now.Name), ("rating", _s.Decimal(stroke.Now.AverageRating)));
            var allSignings = _d.PastSeasons.Where(ps => ps.Signings != null).SelectMany(ps => ps.Signings).ToList();
            var resale = _d.Departures.Where(t => !t.Loan && t.Fee > 0)
                .Select(t => (Sale: t, Bought: allSignings.FirstOrDefault(sg => SamePlayer(sg.PersonId, sg.Name, t.PersonId, t.Player))))
                .FirstOrDefault(x => x.Bought != null && x.Bought.Fee > 0 && x.Sale.Fee > x.Bought.Fee);
            if (resale.Sale != null) Add("profitsale", BadgeTier.Silver, ("player", resale.Sale.Player), ("bought", Cash(resale.Bought.Fee)), ("sold", Cash(resale.Sale.Fee)));
            if (_d.BigHits == null && !_d.Unavailable.Contains("transfers")) _d.BigHits = TransferVerdicts().Count(v => v.Grade == 4);
            if (_d.BigHits is int hitsNow && hitsNow > 0 && _d.PastSeasons.Count >= 2 && _d.PastSeasons[0].BigHits > 0 && _d.PastSeasons[1].BigHits > 0)
                Add("hitstreak", BadgeTier.Gold);
            if (_d.PlayerOfTheSeason is { } gemMvp && _d.Arrivals.Any(t => !t.Loan && t.Fee <= 0 && SamePlayer(t.PersonId, t.Player, gemMvp.PersonId, gemMvp.Name)))
                Add("freegem", BadgeTier.Silver, ("player", gemMvp.Name));
            var hog = SeasonAwards().GroupBy(aw => aw.Winner).OrderByDescending(g => g.Count()).FirstOrDefault();
            if (hog != null && hog.Count() >= 3) Add("awardhog", BadgeTier.Silver, ("player", hog.Key), ("count", N(hog.Count())));
            string styleNow = TeamStyle()?.Code;
            if (styleNow != null && _d.PastSeasons.Count >= 1 && _d.PastSeasons[0].Style is string styleBefore && styleBefore.Length == 4
                && Enumerable.Range(0, 4).All(k => styleBefore[k] != styleNow[k]))
                Add("stylechange", BadgeTier.Bronze, ("before", styleBefore), ("now", styleNow));
            if (styleNow != null && _d.PastSeasons.Count >= 2 && _d.PastSeasons[0].Style == styleNow && _d.PastSeasons[1].Style == styleNow)
                Add("philosophy", BadgeTier.Silver, ("code", styleNow), ("name", StyleName(styleNow)));
            var agedNow = _d.Squad.Where(x => x.Age > 0 && x.Minutes > 0).ToList();
            double minutesNow = agedNow.Sum(x => (double)x.Minutes);
            if (minutesNow > 0 && _d.PastSeasons.Count >= 1 && _d.PastSeasons[0].U23Share is double u23Before && _d.PastSeasons[0].Over30Share is double over30Before)
            {
                double u23Now = agedNow.Where(x => x.Age <= 23).Sum(x => (double)x.Minutes) / minutesNow;
                double over30Now = agedNow.Where(x => x.Age >= 30).Sum(x => (double)x.Minutes) / minutesNow;
                if (u23Now - u23Before >= 0.10 && over30Now < over30Before)
                    Add("generationshift", BadgeTier.Silver, ("before", N((int)Math.Round(u23Before * 100))), ("now", N((int)Math.Round(u23Now * 100))));
            }
            if (_d.SeasonComplete && minutesNow > 0 && size > 0 && position is int greyAt && greyAt <= size / 2
                && agedNow.Sum(x => (double)x.Age * x.Minutes) / minutesNow >= 30)
                Add("oldfolks", BadgeTier.Bronze, ("age", Decimal1(agedNow.Sum(x => (double)x.Age * x.Minutes) / minutesNow)), ("position", _s.Ordinal(greyAt)));

            int oneGoalGames = competitiveMatches.Count(x => Math.Abs(x.GoalsFor - x.GoalsAgainst) == 1);
            if (oneGoalGames >= 15) Add("heartattack", BadgeTier.Bronze, ("count", N(oneGoalGames)));
            if (total != null && total.Played >= 12 && total.Won == total.Drawn && total.Drawn == total.Lost)
                Add("fairman", BadgeTier.Silver, ("each", N(total.Won)));
            if (Enumerable.Range(0, 4).All(k => competitiveMatches.Any(x => x.GoalsFor == k && x.GoalsAgainst == k)))
                Add("drawcollector", BadgeTier.Bronze);
            var hugeWin = competitiveMatches.FirstOrDefault(x => x.GoalsFor - x.GoalsAgainst >= 5);
            var hugeLoss = competitiveMatches.FirstOrDefault(x => x.GoalsAgainst - x.GoalsFor >= 5);
            if (hugeWin != null && hugeLoss != null)
                Add("rollercoasterticket", BadgeTier.Bronze, ("win", $"{hugeWin.GoalsFor}-{hugeWin.GoalsAgainst}"), ("loss", $"{hugeLoss.GoalsFor}-{hugeLoss.GoalsAgainst}"));
            if (_d.SeasonComplete && total != null && total.Played >= 20 && total.GoalsFor % 2 == 0 && total.GoalsAgainst % 2 == 0)
                Add("evenstevens", BadgeTier.Bronze, ("for", N(total.GoalsFor)), ("against", N(total.GoalsAgainst)));
            int blankRun = LongestRun(competitiveMatches, x => x.GoalsFor == 0);
            if (blankRun >= 3) Add("dayoff", BadgeTier.Bronze, ("count", N(blankRun)));
            var echo = league.Where(x => x.Opponent != null).GroupBy(x => x.Opponent)
                .FirstOrDefault(g => g.Any(x => x.Home) && g.Any(x => !x.Home)
                    && g.Where(x => x.Home).Any(h => g.Where(x => !x.Home).Any(w => w.GoalsFor == h.GoalsFor && w.GoalsAgainst == h.GoalsAgainst)));
            if (echo != null)
            {
                var echoMatch = echo.First(x => x.Home);
                Add("dejavu", BadgeTier.Bronze, ("opponent", echo.Key), ("score", $"{echoMatch.GoalsFor}-{echoMatch.GoalsAgainst}"));
            }
            var placesKnown = positions.Where(x => x.HasValue).Select(x => x.Value).ToList();
            for (int k = 1; k + 1 < placesKnown.Count; k++)
            {
                int peak = placesKnown[k];
                if (placesKnown.Take(k).Max() - peak >= 10 && placesKnown.Skip(k + 1).Max() - peak >= 10)
                {
                    Add("elevator", BadgeTier.Bronze, ("best", _s.Ordinal(peak)));
                    break;
                }
            }
            if (_d.SeasonComplete && size >= 12 && placesKnown.Count >= 10)
            {
                int middle = (size + 1) / 2;
                if (placesKnown.All(x => Math.Abs(x - middle) <= 2)) Add("midtable", BadgeTier.Bronze, ("from", _s.Ordinal(placesKnown.Min())), ("to", _s.Ordinal(placesKnown.Max())));
            }
            if (_d.SeasonComplete && position == 2 && _d.CareerJournal.Count > 0 && _d.CareerJournal[_d.CareerJournal.Count - 1].Position == 2)
                Add("alwayssecond", BadgeTier.Silver);
            if (size > 0 && placesKnown.Contains(1) && placesKnown.Contains(size))
                Add("topandbottom", BadgeTier.Gold);
            if (_d.SeasonComplete && position is int curseAt && _d.CareerJournal.Count >= 2
                && _d.CareerJournal[_d.CareerJournal.Count - 1].Position == curseAt && _d.CareerJournal[_d.CareerJournal.Count - 2].Position == curseAt)
                Add("sameplace", BadgeTier.Bronze, ("position", _s.Ordinal(curseAt)));
            bool PlayedOn(MatchResult x, int month, int day) => x.Date is DateTime kickDay && kickDay.Month == month && kickDay.Day == day;
            if (_d.Details?.Manager?.BirthDate is DateTime born && competitiveMatches.Any(x => x.Outcome == 'W' && PlayedOn(x, born.Month, born.Day)))
                Add("birthday", BadgeTier.Bronze);
            if (competitiveMatches.Any(x => x.Outcome == 'W' && PlayedOn(x, 2, 14))) Add("valentine", BadgeTier.Bronze);
            var spooky = competitiveMatches.FirstOrDefault(x => PlayedOn(x, 10, 31) && x.GoalsAgainst - x.GoalsFor >= 3);
            if (spooky != null) Add("halloween", BadgeTier.Bronze, ("score", $"{spooky.GoalsFor}-{spooky.GoalsAgainst}"), ("opponent", spooky.Opponent ?? "?"));
            var months = competitiveMatches.Where(x => x.Date.HasValue).GroupBy(x => (x.Date.Value.Year, x.Date.Value.Month)).ToList();
            if (months.Count >= 5 && months.All(g => g.OrderBy(x => x.Date.Value).Last().Outcome == 'W'))
                Add("payday", BadgeTier.Silver, ("count", N(months.Count)));
            var weekend = competitiveMatches.Where(x => x.Date is DateTime d1 && (d1.DayOfWeek == DayOfWeek.Saturday || d1.DayOfWeek == DayOfWeek.Sunday)).ToList();
            var weekday = competitiveMatches.Where(x => x.Date is DateTime d2 && d2.DayOfWeek != DayOfWeek.Saturday && d2.DayOfWeek != DayOfWeek.Sunday).ToList();
            if (weekend.Count >= 5 && weekday.Count >= 5)
            {
                double weekendRate = weekend.Count(x => x.Outcome == 'W') / (double)weekend.Count;
                double weekdayRate = weekday.Count(x => x.Outcome == 'W') / (double)weekday.Count;
                if (weekendRate - weekdayRate >= 0.30)
                    Add("weekendwarrior", BadgeTier.Bronze, ("weekend", N((int)Math.Round(weekendRate * 100))), ("weekday", N((int)Math.Round(weekdayRate * 100))));
            }
            if (_d.PlayerOfTheSeason is { } keeperMvp && keeperMvp.PositionLine == 0) Add("keepermvp", BadgeTier.Silver, ("player", keeperMvp.Name));
            int goalGetters = _d.Squad.Count(x => x.Goals > 0);
            if (goalGetters >= 15) Add("everyonescores", BadgeTier.Silver, ("count", N(goalGetters)));
            var ratedNow = _d.Squad.Where(x => x.Appearances >= 3 && x.AverageRating > 0).OrderByDescending(x => x.AverageRating).ToList();
            if (ratedNow.Count >= 11 && ratedNow[0].Appearances <= 10)
                Add("unknownhero", BadgeTier.Bronze, ("player", ratedNow[0].Name), ("apps", N(ratedNow[0].Appearances)), ("rating", _s.Decimal(ratedNow[0].AverageRating)));
            int oldTimers = _d.Squad.Count(x => x.Age >= 34 && x.Appearances >= 20);
            if (oldTimers >= 3) Add("oldandsea", BadgeTier.Silver, ("count", N(oldTimers)));
            DateTime todayNow = _d.Date?.Date ?? DateTime.Today;
            if (_d.PlayerOfTheSeason is { } loyalMvp && loyalMvp.ContractEnd is DateTime mvpEnd && mvpEnd.Date >= todayNow && mvpEnd.Date < todayNow.AddYears(1))
                Add("loyalmvp", BadgeTier.Bronze, ("player", loyalMvp.Name));
            if (_d.SeasonComplete && _d.FeesPaid is double paidFees && paidFees <= 0 && position is int thriftAt && thriftAt <= 4)
                Add("scrooge", BadgeTier.Gold, ("position", _s.Ordinal(thriftAt)));
            if (_d.PastPlayers.Count >= 2)
            {
                var returnee = _d.Arrivals.Where(t => !t.Loan).FirstOrDefault(t =>
                    _d.PastPlayers.Skip(1).Any(ps => ps.Players.Any(o => SamePlayer(o.PersonId, o.Name, t.PersonId, t.Player)))
                    && !_d.PastPlayers[0].Players.Any(o => SamePlayer(o.PersonId, o.Name, t.PersonId, t.Player)));
                if (returnee != null) Add("prodigalson", BadgeTier.Bronze, ("player", returnee.Player));
            }

            var mvps = _d.PastSeasons.Where(s => s.Mvp != null).Select(s => s.Mvp).ToList();
            if (_d.PlayerOfTheSeason?.Name is string mvpNow) mvps.Add(mvpNow);
            var mostMvp = mvps.GroupBy(name => name).OrderByDescending(g => g.Count()).FirstOrDefault();
            if (mostMvp != null) Tiered("mvpcollector", mostMvp.Count(), 2, 3, 5, ("player", mostMvp.Key), ("count", N(mostMvp.Count())));
            try { FunBadges((id, tier, args) => Add(id, tier, args), (id, value, steps, args) => Tiers(id, value, steps, args)); }
            catch (Exception) { /* the newer achievements are extras */ }
            return (badges, misses);
        }

        private static readonly string[] GrassrootsWords =
        {
            "non-league", "non league", "national league north", "national league south", "northern premier", "southern league",
            "isthmian", "regional", "amateur", "oberliga", "serie d", "tercera federación", "tercera federacion", "segunda federación",
            "segunda federacion", "national 2", "national 3", "k3", "k4", "k5", "k6", "k7", "아마추어", "지역 리그", "조기축구",
        };

        /// <summary>True for semi-professional and amateur leagues, recognised by their names.</summary>
        private static bool IsGrassroots(string division)
        {
            if (string.IsNullOrWhiteSpace(division)) return false;
            var name = division.ToLowerInvariant();
            foreach (var word in GrassrootsWords)
            {
                // Short codes such as "k4" must stand alone ("K4 League"), not inside another word.
                bool found = word.Length <= 2
                    ? System.Text.RegularExpressions.Regex.IsMatch(name, "(^|[^a-z0-9])" + word + "([^a-z0-9]|$)")
                    : name.Contains(word);
                if (found) return true;
            }
            return false;
        }

        /// <summary>A player's totals at this club over the recorded seasons, this one included.</summary>
        private sealed record ClubCareer(string Name, uint? PersonId, int Appearances, int Goals, int Assists, int Seasons);

        private List<ClubCareer> _clubCareers;

        /// <summary>Squad totals per player over every recorded season at this club, this season included.</summary>
        private List<ClubCareer> ClubCareers()
        {
            if (_clubCareers != null) return _clubCareers;
            var totals = new Dictionary<string, (string Name, uint? Id, int Apps, int Goals, int Assists, int Seasons)>(StringComparer.Ordinal);
            void Tally(uint? id, string name, int apps, int goals, int assists)
            {
                if (string.IsNullOrWhiteSpace(name) || apps <= 0) return;
                string key = id?.ToString(CultureInfo.InvariantCulture) ?? "name:" + name;
                totals.TryGetValue(key, out var sum);
                totals[key] = (name, id ?? sum.Id, sum.Apps + apps, sum.Goals + goals, sum.Assists + assists, sum.Seasons + 1);
            }
            foreach (var p in _d.Squad) Tally(p.PersonId, p.Name, p.Appearances, p.Goals, p.Assists);
            foreach (var (_, players) in _d.PastPlayers)
                foreach (var p in players) Tally(p.PersonId, p.Name, p.Appearances, p.Goals, p.Assists);
            _clubCareers = totals.Values.Select(t => new ClubCareer(t.Name, t.Id, t.Apps, t.Goals, t.Assists, t.Seasons)).ToList();
            return _clubCareers;
        }

        /// <summary>Top three players at the club over the recorded seasons by goals, assists and appearances.</summary>
        private void AddClubCareerBoard(ReportSection section)
        {
            if (_d.PastPlayers.Count == 0) return;
            var careers = ClubCareers();
            if (careers.Count == 0) return;
            var board = new Leaderboard();
            void AddList(string titleKey, IEnumerable<ClubCareer> ordered, Func<ClubCareer, string> value)
            {
                var entries = ordered.Take(3).Select(p => new LeaderEntry(p.Name, value(p), _d.Artwork?.Face(p.PersonId))).ToList();
                if (entries.Count > 0) board.Lists.Add(new LeaderList(_s.Get(titleKey), entries));
            }
            AddList("legend.goals", careers.Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).ThenBy(p => p.Appearances),
                p => _s.Format("legend.goals.value", ("goals", N(p.Goals)), ("seasons", N(p.Seasons))));
            AddList("legend.assists", careers.Where(p => p.Assists > 0).OrderByDescending(p => p.Assists).ThenBy(p => p.Appearances),
                p => _s.Format("legend.assists.value", ("assists", N(p.Assists)), ("seasons", N(p.Seasons))));
            AddList("legend.apps", careers.OrderByDescending(p => p.Appearances).ThenByDescending(p => p.Goals),
                p => _s.Format("legend.apps.value", ("apps", N(p.Appearances)), ("seasons", N(p.Seasons))));
            if (board.Lists.Count == 0) return;
            section.Add(new Subheading { Text = _s.Format("legend.title", ("seasons", N(_d.PastPlayers.Count + 1))), Key = "legend.title" });
            section.Add(board);
            section.Add(new Note { Text = _s.Get("legend.note") });
        }

        // ── Season challenges ───────────────────────────────────────────────

        private string TierName(int tier) => _s.Get("badge.tier." + ((BadgeTier)Math.Max(0, Math.Min(3, tier))).ToString().ToLowerInvariant());

        /// <summary>
        /// Last season's challenges and how they went, then three to five new ones for next
        /// season: the achievements closest to their next tier, the near misses, and if needed
        /// stepped achievements not earned yet.
        /// </summary>
        private ChallengeBoard NewChallenges(string statusKey) => new()
        {
            ItemLabel = _s.Get("challenge.item"), GoalLabel = _s.Get("challenge.goal"), StatusLabel = _s.Get(statusKey),
            HowLabel = _s.Get("badge.how"), StepsLabel = _s.Get("badge.steps"), Hint = _s.Get("badge.hint"),
        };

        private void AddChallenges(ReportSection section, List<Badge> badges, List<NearMiss> misses)
        {
            var previous = _d.PastSeasons.FirstOrDefault()?.Challenges;
            if (previous != null && previous.Count > 0)
            {
                int done = previous.Count(c => _d.EarnedBadges.TryGetValue(c.Id ?? "", out var got) && got >= c.Tier);
                section.Add(new Subheading
                {
                    Text = _s.Format(_d.SeasonComplete ? "challenge.results" : "challenge.current", ("done", N(done)), ("count", N(previous.Count))),
                    Key = "challenge.results",
                });
                var results = NewChallenges("challenge.result");
                foreach (var c in previous.Where(c => c.Id != null))
                {
                    bool reached = _d.EarnedBadges.TryGetValue(c.Id, out var got) && got >= c.Tier;
                    results.Items.Add(new ChallengeItem(c.Id, CategoryOf(c.Id), _s.Get("badge." + c.Id), (BadgeTier)Math.Max(0, Math.Min(3, c.Tier)), TierName(c.Tier),
                        reached ? _s.Format("challenge.reached", ("tier", TierName(got)))
                            : _d.SeasonComplete ? _s.Get("challenge.missed") : _s.Get("challenge.going"),
                        reached ? 1 : _d.SeasonComplete ? -1 : 0, _s.Get("badge." + c.Id + ".how"), StepText(c.Id)));
                }
                section.Add(results);
            }

            var picks = new List<(string Id, int Tier, string Why, double Progress)>();
            foreach (var badge in badges.Where(b => b.Next != null && b.Progress is double p && p >= 0.25))
                picks.Add((badge.Id, (int)badge.Tier + 1, badge.Next, badge.Progress ?? 0));
            foreach (var miss in misses.Where(m => m.Id != null))
                picks.Add((miss.Id, 0, miss.Detail, miss.Progress));
            var chosen = new List<(string Id, int Tier, string Why, double Progress)>();
            // One per category first, then the closest of the rest.
            foreach (var pick in picks.OrderByDescending(p => p.Progress))
                if (chosen.Count < 5 && !chosen.Any(c => CategoryOf(c.Id) == CategoryOf(pick.Id))) chosen.Add(pick);
            foreach (var pick in picks.OrderByDescending(p => p.Progress))
                if (chosen.Count < 4 && !chosen.Any(c => c.Id == pick.Id)) chosen.Add(pick);
            foreach (var id in BadgeStepTable.Keys)
            {
                if (chosen.Count >= 3) break;
                if (_d.EarnedBadges.ContainsKey(id) || chosen.Any(c => c.Id == id) || CategoryOf(id) is "history" or "legends" or "journey") continue;
                chosen.Add((id, 0, _s.Get("challenge.new"), 0));
            }
            _d.NextChallenges.Clear();
            _d.NextChallenges.AddRange(chosen.Select(c => (c.Id, c.Tier)));
            // Next season's goals are only set when this season is over.
            if (chosen.Count == 0 || !_d.SeasonComplete) return;
            section.Add(new Subheading { Text = _s.Get("challenge.next"), Key = "challenge.next" });
            var table = NewChallenges("challenge.now");
            foreach (var c in chosen)
                table.Items.Add(new ChallengeItem(c.Id, CategoryOf(c.Id), _s.Get("badge." + c.Id), (BadgeTier)Math.Max(0, Math.Min(3, c.Tier)), TierName(c.Tier), c.Why ?? "", 0,
                    _s.Get("badge." + c.Id + ".how"), StepText(c.Id)));
            section.Add(table);
            section.Add(new Note { Text = _s.Get("challenge.note") });
        }

        // ── Catalog, codex and club records ────────────────────────────────

        /// <summary>Every achievement and its category, in codex order. Ids not listed fall back to "league".</summary>
        private static readonly (string Id, string Category)[] BadgeCatalog =
        {
            ("champion", "league"), ("invincible", "league"), ("unbeaten", "league"), ("treble", "league"), ("double", "league"),
            ("promotion", "league"), ("continental", "league"), ("topfour", "league"), ("underdog", "league"), ("survivor", "league"),
            ("points", "league"), ("goals", "league"), ("wall", "league"), ("goaldiff", "league"), ("decisive", "league"),
            ("drawmasters", "league"), ("perfecthome", "league"), ("fortress", "league"), ("awayunbeaten", "league"), ("roadwarriors", "league"),
            ("winrun", "league"), ("unbeatenrun", "league"), ("thrashing", "league"), ("cleansheets", "league"), ("cleanrun", "league"),
            ("alwaysscoring", "league"), ("scoringrun", "league"), ("bigwins", "league"), ("goalfest", "league"), ("narrowwins", "league"),
            ("doubles", "league"), ("thriller", "league"), ("resilient", "league"), ("noheavy", "league"), ("comeback", "league"),
            ("flyingstart", "league"), ("strongfinish", "league"), ("giantkiller", "league"), ("bully", "league"), ("rise", "league"),
            ("leader", "league"), ("wiretowire", "league"),
            ("cupwinner", "cup"), ("penalties", "cup"), ("cupfighter", "cup"), ("cupunbeaten", "cup"), ("cupgoals", "cup"),
            ("cupwall", "cup"), ("marathon", "cup"),
            ("goalmachine", "players"), ("playmaker", "players"), ("allrounder", "players"), ("duo", "players"), ("worldclass", "players"),
            ("safehands", "players"), ("prodigy", "players"), ("teenregular", "players"), ("youthfaith", "players"), ("freshblood", "players"),
            ("veteran", "players"), ("ironman", "players"), ("spreadgoals", "players"), ("assistspread", "players"), ("strikeforce", "players"),
            ("steadyhands", "players"), ("squadgame", "players"),
            ("sellingclub", "transfers"), ("zerospend", "transfers"), ("bigsigning", "transfers"), ("bigspender", "transfers"), ("bigsale", "transfers"),
            ("transferwin", "transfers"), ("newboys", "transfers"), ("loannetwork", "transfers"), ("profit", "club"), ("wagebudget", "club"),
            ("healthy", "club"), ("nomajor", "club"),
            ("managerclass", "career"), ("progress", "career"), ("climber", "career"), ("contender", "career"), ("dynasty", "career"),
            ("cabinet", "career"), ("recordbreaker", "career"), ("loyalty", "career"), ("collector", "career"),
            ("clubwins", "history"), ("clubgoals", "history"), ("clubpoints", "history"), ("clubtitles", "history"),
            ("clubcleansheets", "history"), ("clubbadges", "history"),
            ("legendgoals", "legends"), ("legendassists", "legends"), ("legendapps", "legends"), ("legendseasons", "legends"),
            ("mvpcollector", "legends"), ("oneclubman", "legends"), ("farewell", "legends"), ("homegrown", "legends"),
            ("freeagents", "transfers"), ("bargain", "transfers"), ("loanarmy", "transfers"), ("loanstar", "transfers"),
            ("regularpartner", "transfers"), ("balancedbooks", "transfers"), ("flop", "transfers"),
            ("journeyman", "journey"), ("careerseasons", "journey"), ("careertrophies", "journey"), ("titlesacross", "journey"),
            ("promotionsacross", "journey"), ("ladder", "journey"), ("backtoback", "journey"), ("divisions", "journey"),
            ("newjob", "journey"), ("instantimpact", "journey"), ("homecoming", "journey"), ("grassroots", "journey"),
            ("grassrootskings", "journey"), ("shoestring", "journey"),
            ("onenil", "fun"), ("goalcarnival", "fun"), ("entertainers", "fun"), ("parkthebus", "fun"), ("collapse", "fun"),
            ("seventh", "fun"), ("perfectmonth", "fun"), ("beateveryone", "fun"), ("christmas", "fun"), ("revenge", "fun"),
            ("scoringdefender", "fun"), ("keeperpoints", "fun"), ("babyface", "fun"), ("ageless", "fun"), ("teamgoals", "fun"),
            ("favouritescore", "fun"), ("wilddraw", "fun"), ("nilnil", "fun"), ("rollercoaster", "fun"), ("yoyo", "fun"),
            ("homesick", "fun"), ("onemanteam", "fun"), ("wintershopping", "transfers"), ("deadlineday", "transfers"), ("revolvingdoor", "transfers"),
            ("penaltycurse", "fun"), ("cruelmonth", "fun"), ("nightmare", "fun"),
            ("cleanwins", "league"), ("busymonth", "league"), ("bookends", "league"), ("rivalbeaten", "league"),
            ("debutgoals", "transfers"), ("nosignings", "transfers"), ("goldenboot", "players"), ("defenderking", "players"),
            ("careerwins", "journey"), ("toptier", "journey"), ("bounceback", "journey"),
            ("banana", "fun"), ("formerclub", "fun"), ("allscores", "fun"), ("christmaslast", "fun"), ("badstart", "fun"),
            ("steadytop", "league"), ("lastdaytitle", "league"), ("lastdayescape", "league"), ("photofinish", "league"), ("skinofteeth", "league"),
            ("youngguns", "players"), ("workhorse", "players"), ("firsttrophy", "journey"), ("sameleague", "journey"),
            ("heavenhell", "fun"), ("drawtrain", "fun"), ("newyearwin", "fun"), ("boxingday", "fun"), ("aprilfool", "fun"), ("friday13", "fun"),
            ("mirror", "fun"), ("copycat", "fun"), ("scorelose", "fun"), ("onlyonce", "league"), ("slowstart", "fun"), ("bottomdouble", "fun"),
            ("hangover", "fun"), ("stairway", "journey"), ("mvpstreak", "legends"), ("selfless", "players"), ("oldmaster", "players"), ("legendhall", "history"),
            ("titlefactory", "journey"), ("trophyrun", "journey"), ("topthreerun", "journey"), ("europeregular", "journey"), ("neverrelegated", "journey"),
            ("keywordcollector", "career"), ("nemesisbeaten", "league"), ("regularvictim", "history"),
            ("fortresscareer", "history"), ("fortressmax", "league"), ("awaycomfort", "fun"), ("homecat", "fun"), ("fortressup", "history"), ("fortressfall", "fun"),
            ("armymax", "league"), ("armyup", "history"), ("armyfall", "fun"), ("army3", "history"), ("armycareer", "history"),
            ("awayrun", "league"), ("awaywall", "league"), ("awaygiant", "league"),
            ("sejong", "fun"), ("coolshootout", "cup"), ("runnerups", "cup"), ("dropzonereaper", "league"), ("derbyking", "league"),
            ("academy", "players"), ("lastdance", "players"), ("glassace", "players"), ("bosman", "transfers"), ("loanlord", "transfers"),
            ("merchant", "transfers"), ("deadlinemadness", "transfers"), ("onetactic", "career"), ("nomad", "career"),
            ("pelescore", "fun"), ("fourfour", "fun"), ("mondayman", "fun"), ("midweek", "league"), ("spicyaway", "league"), ("leapday", "fun"),
            ("pepero", "fun"), ("coldhot", "fun"), ("soclose", "fun"), ("winterking", "league"), ("springfever", "fun"), ("topslayer", "league"), ("bottomfear", "fun"),
            ("nosanta", "fun"), ("nemesisnew", "fun"), ("drought", "fun"), ("goalrain", "league"), ("sameopp", "fun"), ("cleanmonth", "league"),
            ("scorelessmonth", "fun"), ("zigzag", "fun"), ("survivalcheck", "journey"),
            ("merryxmas", "fun"), ("chuseok", "fun"), ("newyearbig", "fun"), ("weekendhangover", "fun"), ("monthoff", "fun"), ("lottery", "fun"),
            ("cleanset", "league"), ("perfectbalance", "fun"), ("rocketstart", "league"), ("slowchamp", "league"), ("fatherson", "players"),
            ("keeperiron", "players"), ("loanhero", "transfers"), ("graveyard", "fun"), ("fortress3", "history"), ("homecomingtitle", "legends"), ("firstclubtitle", "history"), ("goldenera", "history"),
            ("darkescape", "league"), ("potential", "players"), ("latebloomer", "players"), ("goldsquad", "players"), ("acethree", "legends"),
            ("masterstroke", "transfers"), ("profitsale", "transfers"), ("hitstreak", "transfers"), ("freegem", "transfers"), ("awardhog", "players"),
            ("stylechange", "fun"), ("philosophy", "career"), ("generationshift", "club"), ("oldfolks", "fun"),
            ("heartattack", "fun"), ("fairman", "fun"), ("drawcollector", "fun"), ("rollercoasterticket", "fun"), ("evenstevens", "fun"),
            ("dayoff", "fun"), ("dejavu", "fun"), ("elevator", "fun"), ("midtable", "fun"), ("alwayssecond", "fun"), ("topandbottom", "league"),
            ("sameplace", "fun"), ("birthday", "fun"), ("valentine", "fun"), ("halloween", "fun"), ("payday", "fun"), ("weekendwarrior", "fun"),
            ("keepermvp", "fun"), ("everyonescores", "players"), ("unknownhero", "fun"), ("oldandsea", "fun"), ("loyalmvp", "fun"),
            ("scrooge", "transfers"), ("prodigalson", "transfers"),
            ("triple7", "fun"), ("numbergod", "fun"), ("rainfall", "fun"), ("midweekwins", "league"), ("autumn", "league"), ("spring", "league"),
            ("yearend", "fun"), ("firstofmonth", "fun"), ("coldblood", "league"), ("weekthree", "league"), ("revival", "fun"),
            ("cardcollector", "players"), ("bronzerebel", "players"), ("allgold", "players"), ("totsregular", "legends"),
            ("jinxbreaker", "fun"), ("shapeshifter", "career"), ("steadytype", "career"),
            ("conquest", "career"), ("nemesisforever", "fun"), ("sunnyseason", "league"), ("weatherflip", "fun"), ("droughtend", "fun"),
            ("godpack", "players"), ("limitededition", "players"), ("futurebright", "players"),
        };

        private static string CategoryOf(string id)
        {
            foreach (var entry in BadgeCatalog) if (entry.Id == id) return entry.Category;
            return "league";
        }

        /// <summary>
        /// Every achievement by category: earned this season, earned in an earlier recorded season
        /// (with its best tier when known), or not yet earned.
        /// </summary>
        private void AddCodex(ReportSection section, List<Badge> badges)
        {
            var remembered = _d.PastSeasons.Where(s => s.Badges != null).ToList();
            var codex = new AchievementCodex
            {
                Title = _s.Get("codex.title"),
                NowLabel = _s.Get("codex.now"),
                LockedLabel = _s.Get("codex.locked"),
                ProgressLabel = _s.Get("codex.progress"),
                SearchLabel = _s.Get("codex.search"),
                ShowAllLabel = _s.Get("codex.show.all"),
                ShowEarnedLabel = _s.Get("codex.show.earned"),
                ShowLockedLabel = _s.Get("codex.show.locked"),
                NoMatchLabel = _s.Get("codex.nomatch"),
                HowLabel = _s.Get("badge.how"),
                StepsLabel = _s.Get("badge.steps"),
                Hint = _s.Get("badge.hint"),
                LegendLabel = _s.Get("badge.tier.legend"),
                GoldLabel = _s.Get("badge.tier.gold"),
                SilverLabel = _s.Get("badge.tier.silver"),
                BronzeLabel = _s.Get("badge.tier.bronze"),
            };
            foreach (var id in BadgeCategories) codex.Categories.Add((id, _s.Get("badge.cat." + id)));
            foreach (var (id, category) in BadgeCatalog)
            {
                int? best = null;
                var now = badges.FirstOrDefault(b => b.Id == id);
                if (now != null) best = (int)now.Tier;
                foreach (var season in remembered)
                {
                    if (!season.Badges.Contains(id)) continue;
                    int tier = season.BadgeTiers != null && season.BadgeTiers.TryGetValue(id, out var saved) ? saved : 0;
                    if (best == null || tier > best) best = tier;
                }
                codex.Entries.Add(new CodexEntry(_s.Get("badge." + id), category, best is int tierValue ? (BadgeTier?)tierValue : null, now != null,
                    _s.Get("badge." + id + ".how"), StepText(id), id));
            }
            int earned = codex.Entries.Count(e => e.Best != null);
            section.Add(new Subheading
            {
                Text = _s.Format("codex.heading", ("earned", N(earned)), ("total", N(codex.Entries.Count))),
                Key = "codex.title",
            });
            section.Add(codex);
            section.Add(new Note { Text = _s.Get(remembered.Count > 0 ? "codex.note" : "codex.note.first") });
        }

        private sealed record ClubRecord(string Key, string Now, string Before, string Season);

        private List<ClubRecord> _clubRecords;

        /// <summary>
        /// Club records of the recorded seasons beaten this season (ties do not count). Empty
        /// when no earlier season is recorded.
        /// </summary>
        private List<ClubRecord> ClubRecords()
        {
            if (_clubRecords != null) return _clubRecords;
            var found = new List<ClubRecord>();
            _clubRecords = found;
            var total = _d.Total;
            if (_d.PastSeasons.Count == 0 || total == null || total.Played == 0) return found;
            var league = LeagueMatches();

            void Check(string key, double now, Func<SeasonSnapshot, double?> past, bool lower, Func<double, string> show,
                Func<SeasonSnapshot, bool> comparable = null)
            {
                SeasonSnapshot holder = null;
                double best = 0;
                foreach (var season in _d.PastSeasons)
                {
                    if (comparable != null && !comparable(season)) continue;
                    if (past(season) is not double value) continue;
                    if (holder == null || (lower ? value < best : value > best)) { holder = season; best = value; }
                }
                if (holder == null) return;
                if (lower ? now < best : now > best)
                    found.Add(new ClubRecord(key, show(now), show(best), holder.Season ?? "-"));
            }
            string Whole(double v) => N((int)v);
            int points = _d.PointsFromTable ?? total.Points;
            Check("record.points", points, s => s.Played > 0 ? s.Points : (double?)null, false, Whole);
            Check("record.wins", total.Won, s => s.Played > 0 ? s.Won : (double?)null, false, Whole);
            Check("record.goals", total.GoalsFor, s => s.Played > 0 ? s.GoalsFor : (double?)null, false, Whole);
            Check("record.conceded", total.GoalsAgainst, s => s.Played > 0 ? s.GoalsAgainst : (double?)null, true, Whole,
                s => s.Played == total.Played);
            if (_d.LeaguePosition is int finish)
                Check("record.position", finish, s => s.Position, true, v => _s.Ordinal((int)v), s => s.Division == _d.Division);
            Check("record.winrun", _d.LongestWinningRun, s => s.WinRun, false, Whole);
            Check("record.unbeatenrun", _d.LongestUnbeatenRun, s => s.UnbeatenRun, false, Whole);
            Check("record.cleansheets", league.Count(m => m.GoalsAgainst == 0), s => s.CleanSheets, false, Whole);
            Check("record.topscorer", _d.Squad.Select(p => p.Goals).DefaultIfEmpty(0).Max(), s => s.TopScorerGoals, false, Whole);
            if (_d.BiggestWin is { } win)
                Check("record.margin", win.GoalsFor - win.GoalsAgainst, s => s.BiggestWinMargin, false, Whole);
            if (_d.Total != null) Check("record.rating", Score.Total, s => s.ManagerScore, false, Whole);
            Check("record.trophies", _d.ConfirmedTitles.Count, s => s.Titles?.Count, false, Whole);
            return found;
        }

        private void AddClubRecords(ReportSection section)
        {
            if (_d.PastSeasons.Count == 0) return;
            var records = ClubRecords();
            section.Add(new Subheading { Text = _s.Format("record.title", ("count", N(records.Count))), Key = "record.title" });
            if (records.Count == 0)
            {
                section.Add(new Note { Text = _s.Format("record.none", ("seasons", N(_d.PastSeasons.Count))) });
                return;
            }
            var table = NewTable(new[] { "record.item", "record.now", "record.before", "record.season" }, false, true, true, false);
            foreach (var entry in records)
                table.Rows.Add(new[] { "★ " + _s.Get(entry.Key), entry.Now, entry.Before, entry.Season });
            section.Add(table);
            section.Add(new Note { Text = _s.Format("record.note", ("seasons", N(_d.PastSeasons.Count))) });
        }

        // ── Player honours and the best eleven ─────────────────────────────

        /// <summary>Individual titles for the season's standout players, one player per title at most twice.</summary>
        private void AddPlayerHonours(ReportSection section)
        {
            var squad = _d.Squad.Where(p => p.Appearances > 0).ToList();
            if (squad.Count == 0) return;
            var honours = new PlayerHonours();
            var used = new Dictionary<string, int>(StringComparer.Ordinal);
            int minimum = Math.Max(5, _d.PlayerOfTheSeasonMinimum / 2);
            void Give(string id, PlayerSeason player, params (string Name, object Value)[] args)
            {
                if (player == null) return;
                used.TryGetValue(player.Name, out int times);
                if (times >= 2) return;
                used[player.Name] = times + 1;
                var all = new List<(string Name, object Value)>(args) { ("player", player.Name) };
                honours.Titles.Add(new Headline(_s.Get("honour." + id), Marked(player), _s.Format("honour." + id + ".text", all.ToArray()),
                    _d.Artwork?.Face(player.PersonId)));
            }
            var rated = squad.Where(p => p.AverageRating > 0 && p.Appearances >= minimum).ToList();
            var topScorer = squad.Where(p => p.Goals >= 3).OrderByDescending(p => p.Goals).ThenBy(p => p.Appearances).ThenBy(p => p.Name, StringComparer.Ordinal).FirstOrDefault();
            Give("scorer", topScorer, ("goals", N(topScorer?.Goals ?? 0)));
            var topCreator = squad.Where(p => p.Assists >= 3).OrderByDescending(p => p.Assists).ThenBy(p => p.Appearances).ThenBy(p => p.Name, StringComparer.Ordinal).FirstOrDefault();
            Give("creator", topCreator, ("assists", N(topCreator?.Assists ?? 0)));
            var talisman = squad.Where(p => p.Goals + p.Assists >= 10).OrderByDescending(p => p.Goals + p.Assists).FirstOrDefault();
            if (talisman != null && talisman != topScorer && talisman != topCreator)
                Give("talisman", talisman, ("points", N(talisman.Goals + talisman.Assists)));
            var clinical = squad.Where(p => p.Goals >= 5 && p.Minutes > 0).OrderBy(p => p.Minutes / (double)p.Goals).FirstOrDefault();
            if (clinical != null && clinical != topScorer)
                Give("clinical", clinical, ("minutes", N((int)Math.Round(clinical.Minutes / (double)clinical.Goals))));
            var engine = squad.OrderByDescending(p => p.Minutes).FirstOrDefault();
            if (engine != null && engine.Minutes > 0) Give("engine", engine, ("apps", N(engine.Appearances)), ("minutes", N(engine.Minutes)));
            var rising = rated.Where(p => p.Age > 0 && p.Age <= 21).OrderByDescending(p => p.AverageRating).FirstOrDefault();
            Give("rising", rising, ("age", N(rising?.Age ?? 0)), ("rating", rising == null ? "-" : _s.Decimal(rising.AverageRating)));
            var elder = rated.Where(p => p.Age >= 32).OrderByDescending(p => p.AverageRating).FirstOrDefault();
            Give("elder", elder, ("age", N(elder?.Age ?? 0)), ("rating", elder == null ? "-" : _s.Decimal(elder.AverageRating)));
            var gloves = rated.Where(p => p.PositionLine == 0 || p.Position == "GK").OrderByDescending(p => p.AverageRating).FirstOrDefault();
            Give("gloves", gloves, ("rating", gloves == null ? "-" : _s.Decimal(gloves.AverageRating)));
            var rock = rated.Where(p => p.PositionLine == 1).OrderByDescending(p => p.AverageRating).FirstOrDefault();
            Give("rock", rock, ("rating", rock == null ? "-" : _s.Decimal(rock.AverageRating)));
            var joker = squad.Where(p => p.Starts is int starts && p.Appearances - starts >= 6 && p.Goals + p.Assists >= 3)
                .OrderByDescending(p => p.Goals + p.Assists).FirstOrDefault();
            Give("joker", joker, ("subs", N(joker == null ? 0 : joker.Appearances - (joker.Starts ?? 0))), ("points", N(joker == null ? 0 : joker.Goals + joker.Assists)));
            if (!_d.Unavailable.Contains("transfers"))
            {
                var signing = BestSigning.Of(_d).Player;
                Give("signing", signing, ("rating", signing == null ? "-" : _s.Decimal(signing.AverageRating)));
            }
            if (_d.PreviousPlayers != null && _d.PreviousPlayers.Count > 0)
            {
                PlayerSnapshot Before(PlayerSeason p) => _d.PreviousPlayers.FirstOrDefault(b =>
                    p.PersonId != null && b.PersonId == p.PersonId || p.PersonId == null && b.Name == p.Name);
                var improved = rated.Select(p => (Player: p, Before: Before(p)))
                    .Where(x => x.Before != null && x.Before.AverageRating > 0 && x.Before.Appearances >= 5)
                    .Select(x => (x.Player, x.Before, Gain: x.Player.AverageRating - x.Before.AverageRating))
                    .Where(x => x.Gain >= 0.2).OrderByDescending(x => x.Gain).FirstOrDefault();
                if (improved.Player != null)
                    Give("improved", improved.Player, ("before", _s.Decimal(improved.Before.AverageRating)), ("after", _s.Decimal(improved.Player.AverageRating)));
            }
            if (honours.Titles.Count == 0) return;
            section.Add(new Subheading { Text = _s.Get("honour.title"), Key = "honour.title" });
            section.Add(honours);
        }

        private sealed record XiPick(double Score, XiPick Previous, PlayerSeason Player, int Slot);

        /// <summary>How well a player fits one slot, on top of his rating: his most used slot 1.0, a slot he also started in 0.6 to 1.0
        /// by its share, a natural position 0.5, only the same line 0.2 (never the other flank), the next line -0.4. Null = not there.</summary>
        private static double? SlotFit(LineupPlayer slot, PlayerSeason p, HashSet<string> natural)
        {
            int line = slot.Line ?? -1;
            if (line == 0 != (p.PositionLine == 0)) return null;   // keepers only in goal
            string code = slot.Position == null ? null : new string(slot.Position.Where(char.IsLetter).ToArray()).ToUpperInvariant();
            // Every filled slot counts for more than any rating, so no slot stays empty to keep a better sum.
            const double filled = 20;
            if (code != null && p.Position == code) return filled + p.AverageRating + 1.0;
            int started = 0;
            if (code != null) p.SlotStarts?.TryGetValue(code, out started);
            if (started > 0) return filled + p.AverageRating + 0.6 + 0.4 * started / Math.Max(1, p.LineupStarts);
            string plain = code switch
            {
                null => null, "DCL" or "DCR" => "DC", "DMC" or "DMCL" or "DMCR" => "DM", "MCL" or "MCR" => "MC",
                "AMCL" or "AMCR" => "AMC", "STC" or "STCL" or "STCR" => "ST", _ => code
            };
            if (plain != null && natural.Contains(plain)) return filled + p.AverageRating + 0.5;
            bool flank = plain != null && (plain.EndsWith('L') || plain.EndsWith('R'));
            string mirror = !flank ? null : plain[..^1] + (plain.EndsWith('L') ? "R" : "L");
            if (p.PositionLine == line) return filled + p.AverageRating + (mirror != null && natural.Contains(mirror) ? -0.2 : 0.2);
            if (Math.Abs(p.PositionLine - line) == 1) return filled + p.AverageRating - 0.4;
            return null;
        }

        /// <summary>
        /// The best eleven by average rating in the shape of the most used formation: each slot
        /// takes the best-rated regular who played that position, or else that line, or else the
        /// next line. Null when fewer than nine slots can be filled.
        /// </summary>
        private Pitch BestEleven(TacticalLineup lineup)
        {
            if (lineup == null || !lineup.HasCompletePitch) return null;
            int regular = Math.Max(5, _d.CompetitiveMatches / 4);
            var pool = _d.Squad.Where(p => p.AverageRating > 0 && p.Appearances >= regular && p.PositionLine >= 0).ToList();
            if (pool.Count < 9) return null;
            var slots = lineup.Players.ToList();
            // form-pc-v1 (PC 12-23: Laird, a right back who also started on the left, took DL and pushed Lund to DR): the whole eleven
            // is chosen together. Taking the best single pair first left the last full-back on the wrong side.
            var chosen = new Dictionary<LineupPlayer, PlayerSeason>();
            var taken = new HashSet<PlayerSeason>();
            var states = new XiPick[1 << slots.Count];
            states[0] = new XiPick(0, null, null, -1);
            foreach (var p in pool)
            {
                var natural = new HashSet<string>();
                SeasonMerit.Positions(p, natural);
                var fit = slots.Select(s => SlotFit(s, p, natural)).ToArray();
                for (int mask = states.Length - 2; mask >= 0; mask--)
                {
                    if (states[mask] is not { } prior) continue;
                    for (int i = 0; i < slots.Count; i++)
                    {
                        int next = mask | 1 << i;
                        if (next == mask || fit[i] is not double worth) continue;
                        double score = prior.Score + worth;
                        if (states[next] == null || score > states[next].Score + 1e-9) states[next] = new XiPick(score, prior, p, i);
                    }
                }
            }
            for (var link = states.Where(s => s != null).OrderByDescending(s => s.Score).First(); link.Slot >= 0; link = link.Previous)
            {
                chosen[slots[link.Slot]] = link.Player;
                taken.Add(link.Player);
            }
            // xi-pitch-v2: no keeper reached the appearance bar (keepers shared the season) → the most-used rated keeper
            PlayerSeason stand = null;
            foreach (var slot in slots.Where(s => s.Line == 0 && !chosen.ContainsKey(s)).ToList())
            {
                var keeper = _d.Squad.Where(p => p.AverageRating > 0 && p.PositionLine == 0 && !taken.Contains(p))
                    .OrderByDescending(p => p.Appearances).ThenByDescending(p => p.AverageRating)
                    .ThenBy(p => p.Name, StringComparer.Ordinal).FirstOrDefault();   // Fable N-2: stable pick on ties
                if (keeper == null) break;
                chosen[slot] = keeper;
                taken.Add(keeper);
                stand = keeper;
            }
            if (chosen.Count < 9) return null;
            var pitch = new Pitch { Caption = _s.Format("bestxi.caption", ("min", _s.Count(regular, "appearance"))) };
            // Fable N-1: the caption names the bar, so say which keeper is below it
            if (stand != null) pitch.Caption += " · " + _s.Format("bestxi.keeper", ("name", stand.Name));
            foreach (var group in slots.GroupBy(s => s.Line).OrderByDescending(g => g.Key))
            {
                var ordered = group.ToArray();
                bool sidesKnown = lineup.MatchesWithLineup > 0 && ordered.Select(s => s.IndexAcrossPitch).Distinct().Count() == ordered.Length;
                pitch.Lines.Add(ordered.Select((slot, i) =>
                {
                    float x = sidesKnown ? 50 + slot.IndexAcrossPitch * 19 : 100f * (i + 0.5f) / ordered.Length;
                    return chosen.TryGetValue(slot, out var player)
                        ? new PitchPlayer(player.Name, _s.Decimal(player.AverageRating), x, _d.Artwork?.Face(player.PersonId),
                            player.SquadNumber is int number ? N(number) : null, player.Goals, player.Assists, slot.Position)
                        : new PitchPlayer("-", null, x, null);
                }).ToArray());
            }
            return pitch;
        }

        // ── Career chronicle ───────────────────────────────────────────────

        /// <summary>
        /// One row per recorded season of this career at this club, oldest first, this season
        /// last and highlighted: league, finish, record, points, trophies, MVP and achievement score.
        /// </summary>
        private void AddChronicle(ReportSection section)
        {
            if (_d.Total == null || _d.Total.Played == 0) return;
            section.Add(new Subheading { Text = _s.Format("chronicle.title", ("count", N(_d.PastSeasons.Count + 1))), Key = "chronicle.title" });
            var table = NewTable(new[] { "chronicle.season", "chronicle.division", "chronicle.position", "chart.wdl", "league.points",
                "chart.goals", "chronicle.trophies", "chronicle.mvp", "chronicle.score" }, false, false, true, true, true, true, true, false, true);
            string Trophies(IReadOnlyCollection<string> titles) => titles == null || titles.Count == 0 ? "-" : string.Join(", ", titles);
            string Mvp(string name, double? rating) => name == null ? "-" : rating is double r && r > 0 ? $"{name} ({_s.Decimal(r)})" : name;
            foreach (var past in _d.PastSeasons.AsEnumerable().Reverse())
                table.Rows.Add(new[]
                {
                    past.Season ?? "-", past.Division ?? "-", past.Position is int p ? _s.Ordinal(p) : "-",
                    past.Played > 0 ? $"{past.Won}-{past.Drawn}-{past.Lost}" : "-", past.Played > 0 ? N(past.Points) : "-",
                    past.Played > 0 ? $"{past.GoalsFor}-{past.GoalsAgainst}" : "-", Trophies(past.Titles), Mvp(past.Mvp, past.MvpRating),
                    past.BadgeScore is int score ? N(score) : "-",
                });
            var total = _d.Total;
            var pots = _d.PlayerOfTheSeason;
            table.Rows.Add(new[]
            {
                _d.Season ?? "-", _d.Division ?? "-", _d.LeaguePosition is int now ? _s.Ordinal(now) : "-",
                $"{total.Won}-{total.Drawn}-{total.Lost}", N(_d.PointsFromTable ?? total.Points), $"{total.GoalsFor}-{total.GoalsAgainst}",
                Trophies(_d.ConfirmedTitles.OrderBy(t => t, StringComparer.Ordinal).ToList()), Mvp(pots?.Name, pots?.AverageRating),
                _d.BadgeScore is int mine ? N(mine) : "-",
            });
            table.HighlightRow = table.Rows.Count - 1;
            section.Add(table);
            section.Add(new Note { Text = _s.Get(_d.PastSeasons.Count > 0 ? "chronicle.note" : "chronicle.first") });
        }

        /// <summary>The longest run of consecutive matches that pass the test.</summary>
        private static int LongestRun(List<MatchResult> matches, Func<MatchResult, bool> test)
        {
            int best = 0, run = 0;
            foreach (var m in matches)
            {
                run = test(m) ? run + 1 : 0;
                if (run > best) best = run;
            }
            return best;
        }

        private static int Points(MatchResult m) => m.Outcome == 'W' ? 3 : m.Outcome == 'D' ? 1 : 0;

        // ── Leaders and headlines ──────────────────────────────────────────

        /// <summary>Top three scorers, assisters and average ratings side by side.</summary>
        private void AddLeaderboard(ReportSection section)
        {
            var squad = _d.Squad.ToList();
            var board = new Leaderboard();
            void Add(string titleKey, IEnumerable<PlayerSeason> players, Func<PlayerSeason, string> value)
            {
                var entries = players.Take(3).Select(p => new LeaderEntry(Marked(p), value(p), _d.Artwork?.Face(p.PersonId))).ToList();
                if (entries.Count > 0) board.Lists.Add(new LeaderList(_s.Get(titleKey), entries));
            }
            Add("leaders.goals", squad.Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).ThenBy(p => p.Appearances), p => _s.Count(p.Goals, "goal"));
            Add("leaders.assists", squad.Where(p => p.Assists > 0).OrderByDescending(p => p.Assists).ThenBy(p => p.Appearances), p => _s.Count(p.Assists, "assist"));
            int minimum = Math.Max(1, _d.PlayerOfTheSeasonMinimum);
            Add("leaders.rating", squad.Where(p => p.AverageRating > 0 && p.Appearances >= minimum)
                .OrderByDescending(p => p.AverageRating).ThenByDescending(p => p.Goals + p.Assists), p => Rating(p));
            if (board.Lists.Count > 0) section.Add(board);
        }

        /// <summary>Up to three news-style stories for the cover: the league, a trophy or big win, the MVP.</summary>
        private void AddHeadlines(ReportSection section)
        {
            var news = new Headlines();
            if (_d.Total != null && _d.LeaguePosition is int finish)
            {
                bool champion = _d.Division != null && _d.ConfirmedTitles.Contains(_d.Division);
                news.Stories.Add(new Headline(_s.Get("news.kicker.league"),
                    _s.Format(champion ? "news.league.champion" : _d.SeasonComplete ? "news.league.finish" : "news.league.current",
                        ("club", _d.Club ?? "?"), ("division", _d.Division ?? "?"), ("position", _s.Ordinal(finish))),
                    _s.Format("news.league.text", ("won", N(_d.Total.Won)), ("drawn", N(_d.Total.Drawn)), ("lost", N(_d.Total.Lost)),
                        ("points", N(_d.PointsFromTable ?? _d.Total.Points))),
                    _d.Artwork?.Crest));
            }
            var cup = _d.Cups.FirstOrDefault(c => !c.PlayOff && c.Competition != null && _d.ConfirmedTitles.Contains(c.Competition));
            if (cup != null && !_titleMoments)   // recap-glory-v1: the cup final is already in '우승 순간' right above
                news.Stories.Add(new Headline(_s.Get("news.kicker.cup"), _s.Format("news.cup.title", ("competition", cup.Competition)),
                    cup.LastMatch == null ? "" : MatchLine(cup.LastMatch), _d.Artwork?.TrophyOrDrawn(cup.Competition)));
            else if (_d.BiggestWin != null)
                news.Stories.Add(new Headline(_s.Get("news.kicker.match"), _s.Format("news.bigwin.title",
                        ("opponent", _d.BiggestWin.Opponent ?? "?"), ("score", $"{_d.BiggestWin.GoalsFor}-{_d.BiggestWin.GoalsAgainst}")),
                    _s.Format("news.bigwin.text", ("date", _s.Date(_d.BiggestWin.Date)), ("competition", _d.BiggestWin.Competition ?? "?")), null));
            if (_d.PlayerOfTheSeason is { } mvp)
                news.Stories.Add(new Headline(_s.Get("news.kicker.mvp"), _s.Format("news.mvp.title", ("player", mvp.Name)),
                    _s.Format("news.mvp.text", ("rating", Rating(mvp)), ("goals", _s.Count(mvp.Goals, "goal")), ("assists", _s.Count(mvp.Assists, "assist"))),
                    _d.Artwork?.MvpPortrait));
            else
            {
                var signing = TransferVerdicts().Where(v => v.Grade >= 3).OrderByDescending(v => v.Deal.Fee).FirstOrDefault();
                if (signing != null)
                    news.Stories.Add(new Headline(_s.Get("news.kicker.transfer"), _s.Format("news.signing.title", ("player", signing.Player.Name)),
                        _s.Format("news.signing.text", ("apps", _s.Count(signing.Player.Appearances, "appearance")), ("rating", Rating(signing.Player))),
                        _d.Artwork?.Face(signing.Player.PersonId)));
            }
            if (news.Stories.Count > 0) section.Add(news);
        }

        // ── Team profile ───────────────────────────────────────────────────

        private sealed record ProfileMeasure(string Key, Func<LeagueRecord, int?, double> Value, bool HigherIsBetter, Func<double, string> Show);

        /// <summary>
        /// Where the club ranks in its league for goals, defence, results and points, from the
        /// league table: the top quarter is a strength, the bottom quarter a weakness.
        /// </summary>
        private void AddTeamProfile(ReportSection section)
        {
            var teams = _d.Standings.Where(s => s.Team != null && s.Record != null && s.Record.Played > 0).ToList();
            int own = teams.FindIndex(s => s.Team == _d.Club);
            if (teams.Count < 6 || own < 0) return;

            double PerGame(int value, LeagueRecord r) => value / (double)Math.Max(1, r.Played);
            var measures = new List<ProfileMeasure>
            {
                new("profile.goals", (r, p) => PerGame(r.GoalsFor, r), true, v => _s.Format("profile.pergame", ("value", _s.Decimal(v)))),
                new("profile.conceded", (r, p) => PerGame(r.GoalsAgainst, r), false, v => _s.Format("profile.pergame", ("value", _s.Decimal(v)))),
                new("profile.difference", (r, p) => r.GoalsFor - r.GoalsAgainst, true, v => (v > 0 ? "+" : "") + N((int)Math.Round(v))),
                new("profile.points", (r, p) => PerGame(p ?? r.Points, r), true, v => _s.Format("profile.pergame", ("value", _s.Decimal(v)))),
                new("profile.winrate", (r, p) => r.Won * 100.0 / Math.Max(1, r.Played), true, v => N((int)Math.Round(v)) + "%"),
                new("profile.defeats", (r, p) => r.Lost * 100.0 / Math.Max(1, r.Played), false, v => N((int)Math.Round(v)) + "%"),
            };

            int count = teams.Count;
            int quarter = Math.Max(1, (int)Math.Ceiling(count * 0.25));
            var profile = new TeamProfile
            {
                StrengthLabel = _s.Get("profile.strength"),
                NeutralLabel = _s.Get("profile.neutral"),
                WeaknessLabel = _s.Get("profile.weakness"),
            };
            foreach (var measure in measures)
            {
                double mine = measure.Value(teams[own].Record, teams[own].Points);
                int better = teams.Count(t =>
                {
                    double other = measure.Value(t.Record, t.Points);
                    return measure.HigherIsBetter ? other > mine + 1e-9 : other < mine - 1e-9;
                });
                int rank = better + 1;
                var tone = rank <= quarter ? ChipTone.Strength : rank > count - quarter ? ChipTone.Weakness : ChipTone.Neutral;
                int dots = Math.Max(1, Math.Min(5, 5 - (int)Math.Floor((rank - 1) * 5.0 / count)));
                string side = rank * 2 <= count
                    ? _s.Format("profile.top", ("percent", N((int)Math.Round(rank * 100.0 / count))))
                    : _s.Format("profile.bottom", ("percent", N((int)Math.Round((count - rank + 1) * 100.0 / count))));
                profile.Stats.Add(new ProfileStat(_s.Get(measure.Key), measure.Show(mine),
                    _s.Format("profile.rank", ("rank", N(rank)), ("teams", N(count)), ("side", side)), tone, dots));
            }
            string Names(ChipTone tone)
            {
                var names = profile.Stats.Where(s => s.Tone == tone).Select(s => s.Metric).ToList();
                return names.Count == 0 ? _s.Get("common.none") : string.Join(", ", names);
            }
            profile.Summary = _s.Format("profile.summary", ("strengths", Names(ChipTone.Strength)), ("weaknesses", Names(ChipTone.Weakness)));
            section.Add(new Subheading { Text = _s.Get("profile.title") });
            section.Add(profile);
        }

        // ── Injury calendar ────────────────────────────────────────────────

        /// <summary>Injuries of the season by the month they began, with days missed as a bar.</summary>
        private void AddInjuryCalendar(ReportSection section)
        {
            var dated = _d.Injuries.Where(i => i.ThisSeason && i.Date.HasValue).OrderBy(i => i.Date).ToList();
            if (dated.Count == 0) return;
            section.Add(new Subheading { Text = _s.Get("injurymonths.title") });
            var table = NewTable(new[] { "chart.month", "injurymonths.count", "injurymonths.major", "injurymonths.days" }, false, true, true, true);
            foreach (var month in dated.GroupBy(i => (i.Date.Value.Year, i.Date.Value.Month)))
            {
                var list = month.ToList();
                int days = list.Sum(i => i.Days ?? 0);
                int longOnes = list.Count(i => i.Days is int d && d >= 28);
                table.Rows.Add(new[] { _s.Month(month.Key.Month), N(list.Count), N(longOnes), days > 0 ? _s.Count(days, "day") : "-" });
                // Negative: drawn red, as a cost to the squad.
                table.Effects.Add(-Math.Max(0.5, days));
            }
            section.Add(table);
            var worst = dated.GroupBy(i => (i.Date.Value.Year, i.Date.Value.Month))
                .OrderByDescending(g => g.Count()).ThenByDescending(g => g.Sum(i => i.Days ?? 0)).First();
            section.Add(new Note { Text = _s.Format("injurymonths.note", ("month", _s.Month(worst.Key.Month)), ("count", _s.Count(worst.Count(), "injury"))) });
        }

        // ── Season comparison ──────────────────────────────────────────────

        private void AddPastSeasonLines(SeasonChart chart)
        {
            foreach (var past in _d.PastSeasons.Where(s => s.PointsByMatch != null && s.PointsByMatch.Count > 1).Take(3))
                chart.Previous.Add(new PastLine(past.Season ?? "?", past.PointsByMatch.ToArray()));
        }

        private void AddSeasonComparison(ReportSection section)
        {
            section.Add(new Subheading { Text = _s.Get("history.title") });
            if (_d.PastSeasons.Count == 0)
            {
                section.Add(new Note { Text = _s.Get("history.none") });
                return;
            }
            var table = NewTable(new[] { "history.season", "tile.position", "league.points", "tile.record", "tile.goals", "rating.short", "history.titles" },
                false, true, true, true, true, false, false);
            if (_d.Total != null)
            {
                var now = SeasonHistory.Snapshot(_d);
                table.Rows.Add(SeasonRow(now, _s.Format("history.current", ("season", _d.Season ?? "?"))));
            }
            foreach (var past in _d.PastSeasons) table.Rows.Add(SeasonRow(past, past.Season ?? "?"));
            section.Add(table);

            string[] SeasonRow(SeasonSnapshot s, string label) => new[]
            {
                label, s.Position is int p ? _s.Ordinal(p) : "-", N(s.Points), $"{s.Won}-{s.Drawn}-{s.Lost}",
                $"{s.GoalsFor}-{s.GoalsAgainst}", s.ManagerGrade ?? "-",
                s.Titles != null && s.Titles.Count > 0 ? string.Join(", ", s.Titles) : "-",
            };
        }

        // ── Transfers ──────────────────────────────────────────────────────

        private sealed record TransferVerdict(TransferDeal Deal, PlayerSeason Player, int Grade);

        private List<TransferVerdict> _transferVerdicts;

        /// <summary>
        /// Every signing judged by playing time and average rating: 4 = big success, 3 = success,
        /// 2 = fair, 1 = disappointing, 0 = too early to tell (joined late, few matches).
        /// </summary>
        private List<TransferVerdict> TransferVerdicts()
        {
            if (_transferVerdicts != null) return _transferVerdicts;
            var verdicts = new List<TransferVerdict>();
            int matches = Math.Max(1, _d.CompetitiveMatches);
            foreach (var deal in _d.Arrivals)
            {
                var player = _d.Players.FirstOrDefault(p =>
                    (deal.PersonId != null && p.PersonId != null && deal.PersonId == p.PersonId)
                    || string.Equals(p.Name, deal.Player, StringComparison.OrdinalIgnoreCase));
                if (player == null || player.LoanedOut) continue;
                int grade;
                if (player.Appearances < 5) grade = player.JoinedMidSeason ? 0 : 1;
                else
                {
                    double share = player.Appearances / (double)matches;
                    int points = (player.AverageRating >= 7.2 ? 3 : player.AverageRating >= 6.95 ? 2 : player.AverageRating >= 6.7 ? 1 : 0)
                        + (share >= 0.6 ? 3 : share >= 0.4 ? 2 : share >= 0.2 ? 1 : 0);
                    grade = points >= 5 ? 4 : points >= 4 ? 3 : points >= 2 ? 2 : 1;
                }
                verdicts.Add(new TransferVerdict(deal, player, grade));
            }
            return _transferVerdicts = verdicts;
        }

        private void AddTransferVerdicts(ReportSection section)
        {
            var verdicts = TransferVerdicts();
            if (verdicts.Count == 0) return;
            section.Add(new Subheading { Text = _s.Get("verdict.title"), Key = "verdict.title" });
            var table = NewTable(new[] { "transfers.player", "transfers.fee", "players.apps", "verdict.contrib", "players.rating", "verdict.costper", "verdict.grade" },
                false, true, true, true, true, true, false);
            foreach (var v in verdicts.OrderByDescending(x => x.Grade).ThenByDescending(x => x.Deal.Fee))
            {
                var p = v.Player;
                string fee = v.Deal.Loan ? _s.Get("common.loan") : v.Deal.Fee > 0 ? Cash(v.Deal.Fee) : _s.Get("common.free");
                string costPer = !v.Deal.Loan && v.Deal.Fee > 0 && p.Appearances > 0 ? Cash(v.Deal.Fee / p.Appearances) : "-";
                table.Rows.Add(new[] { Marked(p), fee, Apps(p), N(p.Goals + p.Assists), Rating(p), costPer, _s.Get("verdict.grade." + v.Grade) });
                table.IllustrateLastRow(0, _d.Artwork?.Face(p.PersonId));
            }
            section.Add(table);
            section.Add(new Note { Text = _s.Get("verdict.note") });
        }

        // ── Wages ──────────────────────────────────────────────────────────

        private void AddWageEfficiency(ReportSection section)
        {
            section.Add(new Subheading { Text = _s.Get("wage.title") });
            // rc-wage-v1: a wage read from FM's display text is in the save's currency, not pounds; Cash() expects pounds.
            var pw = new Dictionary<PlayerSeason, double>();
            foreach (var p in _d.Squad)
                if (LiveSnapshot.PoundWage(p, _money) is double w && w > 0) pw[p] = w;
            double Wk(PlayerSeason p) => pw[p];
            var paid = pw.Keys.ToList();
            if (paid.Count < 5)
            {
                section.Add(new Note { Text = _s.Get("wage.missing") });
                return;
            }
            var byWage = paid.OrderByDescending(p => Wk(p)).ToList();
            int Rank(PlayerSeason p) => byWage.IndexOf(p) + 1;
            double median = Wk(byWage[byWage.Count / 2]);
            double expensive = Wk(byWage[Math.Max(0, byWage.Count / 4 - 1)]);
            var rated = paid.Where(p => p.AverageRating > 0 && p.Appearances >= 5).ToList();
            double average = rated.Count > 0 ? rated.Average(p => p.AverageRating) : 6.9;
            int matches = Math.Max(1, _d.CompetitiveMatches);

            var bargains = rated.Where(p => Wk(p) <= median && p.AverageRating >= average && p.Appearances >= matches * 0.3)
                .OrderByDescending(p => p.AverageRating).ThenByDescending(p => p.Minutes).Take(5).ToList();
            var costly = paid.Where(p => Wk(p) >= expensive
                    && (p.Appearances < matches * 0.4 || (p.AverageRating > 0 && p.AverageRating < average - 0.1)))
                .OrderByDescending(p => Wk(p)).Take(5).ToList();

            AddWageTable("wage.bargains", bargains);
            AddWageTable("wage.costly", costly);
            var facts = new Facts();
            facts.Items.Add((_s.Get("wage.total"), _s.Format("finances.wages.value", ("amount", Cash(paid.Sum(p => Wk(p)) * 52)))));
            facts.Items.Add((_s.Get("wage.median"), _s.Format("wage.weekly", ("amount", Cash(median)))));
            section.Add(facts);
            section.Add(new Note { Text = _s.Get("wage.note") });

            void AddWageTable(string titleKey, List<PlayerSeason> players)
            {
                section.Add(new Subheading { Text = _s.Get(titleKey) });
                if (players.Count == 0)
                {
                    section.Add(new Paragraph { Text = _s.Get("common.none") });
                    return;
                }
                var table = NewTable(new[] { "players.name", "wage.weeklywage", "wage.rank", "players.apps", "players.rating" },
                    false, true, true, true, true);
                foreach (var p in players)
                    table.Rows.Add(new[] { Marked(p), Cash(Wk(p)), _s.Format("wage.rank.value", ("rank", N(Rank(p))), ("count", N(byWage.Count))),
                        Apps(p), Rating(p) });
                section.Add(table);
            }
        }

        // ── Squad age and depth ────────────────────────────────────────────

        private void AddSquadProfile(ReportSection section)
        {
            var squad = _d.Squad.Where(p => p.Appearances > 0 || p.PositionLine >= 0).ToList();
            if (squad.Count == 0) return;

            section.Add(new Subheading { Text = _s.Get("squad.ages") });
            var bands = new (string Key, int From, int To)[]
            {
                ("squad.age.u21", 0, 21), ("squad.age.22", 22, 25), ("squad.age.26", 26, 29), ("squad.age.30", 30, 33), ("squad.age.34", 34, 99),
            };
            double minutes = Math.Max(1, squad.Sum(p => (double)p.Minutes));
            var ages = NewTable(new[] { "squad.ageband", "squad.players", "squad.minutes" }, false, true, true);
            foreach (var band in bands)
            {
                var group = squad.Where(p => p.Age >= band.From && p.Age <= band.To && p.Age > 0).ToList();
                double share = group.Sum(p => (double)p.Minutes) / minutes * 100;
                ages.Rows.Add(new[] { _s.Get(band.Key), N(group.Count), N((int)Math.Round(share)) + "%" });
                ages.Effects.Add(Math.Max(0.1, share));
            }
            section.Add(ages);
            var aged = squad.Where(p => p.Age > 0).ToList();
            if (aged.Count > 0)
            {
                double weighted = aged.Sum(p => (double)p.Age * p.Minutes) / Math.Max(1, aged.Sum(p => (double)p.Minutes));
                var facts = new Facts();
                facts.Items.Add((_s.Get("squad.averageage"), _s.Format("squad.agevalue", ("age", Decimal1(aged.Average(p => p.Age))))));
                facts.Items.Add((_s.Get("squad.weightedage"), _s.Format("squad.agevalue", ("age", Decimal1(weighted)))));
                section.Add(facts);
            }

            section.Add(new Subheading { Text = _s.Get("squad.depth") });
            var lines = new (string Key, int From, int To, int Needed)[]
            {
                ("squad.line.gk", 0, 0, 2), ("squad.line.def", 1, 1, 5), ("squad.line.mid", 2, 3, 5), ("squad.line.att", 4, 5, 4),
            };
            var depth = NewTable(new[] { "squad.line", "squad.players", "squad.names", "squad.status" }, false, true, false, false);
            depth.WrapText = true; // the names column lists several players
            foreach (var line in lines)
            {
                var group = squad.Where(p => p.PositionLine >= line.From && p.PositionLine <= line.To)
                    .OrderByDescending(p => p.LineupStarts).ThenByDescending(p => p.Minutes).ToList();
                string names = group.Count == 0 ? "-" : string.Join(" · ", group.Take(6).Select(p =>
                    _s.Format("squad.namevalue", ("player", p.Name), ("position", p.Position ?? "-"), ("age", N(p.Age)))));
                bool aging = group.Count > 0 && group.Count(p => p.Age >= 31) * 2 > group.Count;
                string status = group.Count < line.Needed ? _s.Get("squad.status.thin") : aging ? _s.Get("squad.status.old") : _s.Get("squad.status.ok");
                depth.Rows.Add(new[] { _s.Get(line.Key), N(group.Count), names, status });
            }
            int unknown = squad.Count(p => p.PositionLine < 0);
            section.Add(depth);
            section.Add(new Note { Text = _s.Format("squad.note", ("count", N(unknown))) });
        }
    }
}
