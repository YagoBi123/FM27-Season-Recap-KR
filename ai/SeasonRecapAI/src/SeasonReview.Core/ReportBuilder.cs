using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    /// <summary>Writes the season's story from <see cref="SeasonData"/> in one language.</summary>
    internal sealed partial class ReportBuilder
    {
        private readonly SeasonData _d;
        private readonly Strings _s;
        private readonly Func<double, string> _money;

        private ReportBuilder(SeasonData data, Strings strings, Func<double, string> money)
        {
            _d = data;
            _s = strings;
            _money = money;
        }

        /// <param name="money">Formats a raw amount (pounds) in the player's display currency.</param>
        public static ReportDocument Build(SeasonData data, Strings strings, Func<double, string> money, string version) =>
            new ReportBuilder(data, strings, money).Build(version);

        private ReportDocument Build(string version)
        {
            var doc = new ReportDocument
            {
                Data = _d,
                Language = _s.Code,
                Club = _d.Club,
                Season = _d.Season,
                CoverTitle = _s.Format("book.cover", ("season", _d.Season ?? "?")),
                StartReview = _s.Get("book.start"),
                PreviousPage = _s.Get("book.previous"),
                NextPage = _s.Get("book.next"),
                SectionMenu = _s.Get("book.menu"),
                RailTitle = _s.Get("html.rail"),
                PastTitle = _s.Get("html.past"),
                GoalsLabel = _s.Get("players.goals"),
                AssistsLabel = _s.Get("players.assistsshort"),
                KeysHint = _s.Get("html.keys"),
                Artwork = _d.Artwork ?? new ReportArtwork(),
                Title = _s.Format("title", ("club", _d.Club ?? "?"), ("season", _d.Season ?? "?")),
                Subtitle = _s.Format("subtitle", ("division", _d.Division ?? "?"), ("date", _s.Date(_d.Date))),
                Banner = _s.Get("banner.interim"),
            };
            // yic-v2 (jacob 12-11 추가본 전각 도장): one seal by the cover title — 명장 (a trophy won), 절정 (3+ places above the
            //   media's guess), else the season's lean by points a game (승 ≥1.8 · 패 ≤1.0 · 무); nothing before 5 league games.
            try
            {
                var rec = _d.Total;
                if (_d.ConfirmedTitles.Count > 0) doc.Seal = "master";
                else if (_d.LeaguePosition is int sealPlace && _d.MediaPrediction is int sealGuess && sealGuess - sealPlace >= 3) doc.Seal = "peak";
                else if (rec != null && rec.Played >= 5) { double ppg = (double)rec.Points / rec.Played; doc.Seal = ppg >= 1.8 ? "win" : ppg <= 1.0 ? "loss" : "draw"; }
            }
            catch (Exception) { doc.Seal = null; }
            if (_d.ReadyForFinalReview)
                doc.Banner = _s.Get("banner.final");
            else if (_d.SeasonComplete)
            {
                doc.Banner = _s.Get("banner.pending");
                doc.Notice = SeasonEnd.FinalReviewDate(_d.Season) is DateTime reviewDate
                    ? _s.Format("interim.scheduled", ("date", _s.Date(reviewDate)))
                    : _s.Get("interim.dateunavailable");
            }
            else
                doc.Notice = _d.FixturesUnread ? _s.Get("interim.unread")
                    : _d.LeagueFixturesRemaining == 0 && _d.PlayOffFixturesRemaining > 0
                    ? _s.Get("interim.playoffs")
                    : _d.LeagueFixturesRemaining == 0 && _d.CupFixturesRemaining > 0
                    ? _s.Format("interim.cups", ("remaining", _s.Count(_d.CupFixturesRemaining, "match")))
                    : _s.Format("interim", ("remaining", _s.Count(_d.LeagueFixturesRemaining, "leaguematch")));

            if (_d.Total != null)
            {
                var position = _d.LeaguePosition;
                doc.Tiles.Add((_s.Get("tile.position"), position != null ? _s.Ordinal(position.Value) : "-"));
                doc.Tiles.Add((_s.Get("tile.points"), N(_d.PointsFromTable ?? _d.Total.Points)));
                doc.Tiles.Add((_s.Get("tile.record"), $"{_d.Total.Won}-{_d.Total.Drawn}-{_d.Total.Lost}"));
                doc.Tiles.Add((_s.Get("tile.goals"), $"{_d.Total.GoalsFor}-{_d.Total.GoalsAgainst}"));
                Safe(() => TileNotes(doc));
            }

            doc.Sections.Add(Summary());
            doc.Sections.Add(AchievementsSection());
            var storyPage = StorySection();
            Safe(() => AddBlackMuseum(storyPage));
            doc.Sections.Add(storyPage);
            doc.Sections.Add(FansSection());
            var leaguePage = League();
            Safe(() => AddResultLine(leaguePage)); // yu5-results-pro
            doc.Sections.Add(leaguePage);
            var timelinePage = TimelineSection();
            Safe(() => AddMonthReport(timelinePage));
            Safe(() => AddWeather(timelinePage));
            Safe(() => AddJinx(timelinePage));
            doc.Sections.Add(timelinePage);
            ReportSection labPage = null;
            Safe(() => labPage = LabSection());
            if (labPage != null) doc.Sections.Add(labPage);
            doc.Sections.Add(Lineup());
            doc.Sections.Add(Transfers());
            doc.Sections.Add(Finances());
            doc.Sections.Add(AwardsAndRecords());
            doc.Sections.Add(CareerSection());
            doc.Sections.Add(Players());
            ReportSection futPage = null;
            Safe(() => futPage = FutSection());
            if (futPage != null) doc.Sections.Add(futPage);
            doc.Sections.Add(Injuries());
            ReportSection youthPage = null;
            Safe(() => youthPage = YouthSection());
            if (youthPage != null) doc.Sections.Add(youthPage);
            doc.Sections.Add(BoardAndSupporters());
            doc.Sections.Add(Outlook());
            // Built in the old order (later sections read state the earlier ones leave behind),
            // then the career page moves up to sit right after the cover.
            int careerAt = doc.Sections.FindIndex(sec => sec.Id == "career");
            if (careerAt > 1)
            {
                var careerPage = doc.Sections[careerAt];
                doc.Sections.RemoveAt(careerAt);
                doc.Sections.Insert(1, careerPage);
            }
            // The player cards follow the achievements; the season "wrapped" deck opens the book.
            int futAt = doc.Sections.FindIndex(sec => sec.Id == "fut");
            int badgesAt = doc.Sections.FindIndex(sec => sec.Id == "achievements");
            if (futAt > 0 && badgesAt > 0 && futAt > badgesAt + 1)
            {
                var futSection = doc.Sections[futAt];
                doc.Sections.RemoveAt(futAt);
                doc.Sections.Insert(badgesAt + 1, futSection);
            }
            ReportSection wrappedPage = null;
            Safe(() => wrappedPage = WrappedSection());
            if (wrappedPage != null) doc.Sections.Insert(Math.Min(1, doc.Sections.Count), wrappedPage);
            foreach (var key in new[] { "ai.box.title", "ai.box.intro", "ai.box.step1", "ai.box.copy", "ai.box.copied", "ai.box.step2", "ai.box.paste",
                         "ai.box.apply", "ai.box.clear", "ai.box.failed", "ai.box.done", "ai.box.auto", "ai.fans.note", "ai.corner.title",
                         "ai.corner.interview", "ai.corner.column", "ai.corner.byline", "ai.corner.note", "ai.corner.manager", "ai.rival.title", "ai.docu.kicker",
                         "fans.persona.hooligan", "fans.persona.casual", "fans.persona.onepick", "fans.persona.onepick.any", "fans.persona.analyst", "fans.persona.oldfan",
                         "fans.persona.transfer", "fans.persona.joker", "fans.persona.optimist", "fans.persona.pessimist", "fans.persona.youth" })
                doc.AiTexts[key] = _s.Get(key);
            AiEdition.ApplyCached(doc, _s); // a kept AI answer replaces the made-up texts (AI edition)
            ReportSection nowPage = null;
            Safe(() => nowPage = NowSection());
            if (nowPage != null) doc.Sections.Add(nowPage);
            Safe(() => ArrangeTabs(doc));
            Safe(() => AddSpotlight(doc));
            try { AddCoverTeasers(doc); }
            catch (Exception) { /* the cover is complete without its teasers */ }
            Safe(() => JoinPages(doc));
            Safe(() => TidyPages(doc));
            Safe(() => storyPage.Blocks.AddRange(SeasonPaperSupplement(_d, _s)));
            var pages = doc.Pages;
            foreach (var section in doc.Sections)
            {
                string key = "panel.tab." + section.Id;
                section.TabLabel = _s.Has(key) ? _s.Get(key) : section.Title;
                int index = pages.FindIndex(p => p.Id == doc.PageOf(section.Id));
                section.PagePosition = _s.Format("book.position", ("page", N(index + 1)), ("total", N(pages.Count)),
                    ("title", index >= 0 ? pages[index].TabLabel ?? pages[index].Title : section.TabLabel ?? section.Title));   // motta-ui-v1: "2 / 11 · 대회"
            }

            doc.CareerFolder = ReportFiles.CareerFolder(_d.Career, _d.CareerStart);
            doc.GameDateText = _d.Date is DateTime gameDay ? _s.Date(gameDay) : null;
            try { doc.Share = BuildShareCard(); }
            catch (Exception) { doc.Share = null; } // the card is an extra: never lose the report over it
            try { doc.CareerShare = BuildCareerCard(); }
            catch (Exception) { doc.CareerShare = null; }
            doc.Footer.Add(_s.Format("footer.generated", ("version", version), ("date", _s.Date(_d.Date))));
            doc.Footer.Add(_s.Get("footer.language"));
            doc.Footer.Add(_s.Get("footer.money"));
            doc.Footer.Add(_s.Get("footer.seealso"));
            if (_d.Details != null) doc.Footer.Add(_s.Get("details.source"));
            return doc;
        }

        // ── Sections ───────────────────────────────────────────────────────

        private ReportSection Summary()
        {
            var section = Section("summary");
            if (Unavailable(section, "summary")) return section;

            AddTrophies(section);
            AddGlory(section);   // recap-glory-v1: stamps, title moments, this season inside the career
            if (_d.Total != null)
            {
                var story = new List<string>();
                if (_d.LeaguePosition != null)
                    story.Add(_s.Format(_d.SeasonComplete ? "summary.finished" : "summary.current",
                        ("club", _d.Club), ("division", _d.Division), ("position", _s.Ordinal(_d.LeaguePosition.Value)),
                        ("teams", N(_d.LeagueSize ?? 0)), ("points", _s.Count(_d.PointsFromTable ?? _d.Total.Points, "point")),
                        ("played", _s.Count(_d.Total.Played, "match"))));
                story.Add(_s.Format("summary.record", ("won", N(_d.Total.Won)), ("drawn", N(_d.Total.Drawn)),
                        ("lost", N(_d.Total.Lost)), ("for", N(_d.Total.GoalsFor)), ("against", N(_d.Total.GoalsAgainst))));
                if (_d.LeaguePosition != null && _d.MediaPrediction is int predicted && predicted > 0)
                {
                    int actual = _d.LeaguePosition.Value;
                    string key = actual < predicted ? "summary.media.better" : actual > predicted ? "summary.media.worse" : "summary.media.same";
                    story.Add(_s.Format(_d.SeasonComplete ? key : key + ".now", ("prediction", _s.Ordinal(predicted))));
                }
                // prv-book-v1/v2: the 야고비 season preview's own call (its likeliest range of places, sent by the window before the first league
                // game; FM's media prediction already has its own sentence above) and its storylines. A season with no book (결산만 모드 only,
                // 야고비 never opened) simply has no such sentence.
                string pvCareer = string.IsNullOrWhiteSpace(_d.SaveName ?? _d.Career) ? null : (_d.SaveName ?? _d.Career) + "|" + (_d.CareerStart ?? "");
                if (_d.LeaguePosition != null && PreviewBook.Find(pvCareer, _d.Club, _d.Season) is { } pv)
                {
                    if (pv.Lo is int lo && pv.Hi is int hi)
                    {
                        int at = _d.LeaguePosition.Value;
                        string k = at < lo ? "summary.preview.better" : at > hi ? "summary.preview.worse" : "summary.preview.in";
                        story.Add(_s.Format(_d.SeasonComplete ? k : k + ".now", ("lo", N(lo)), ("hi", N(hi))));
                    }
                    if (pv.Total is int pvT && pvT > 0 && pv.Hit is int pvH && (pv.Done ?? 0) > 0)
                        story.Add(_s.Format(_d.SeasonComplete ? "summary.preview.hits" : "summary.preview.hits.now", ("hit", N(pvH)), ("done", N(pv.Done ?? 0)), ("total", N(pvT))));
                }
                section.Add(new Paragraph { Text = string.Join(" ", story) });
            }
            // motta-cover-v1 (jacob 12-11, from MOTTA's recap): the board's goals and the season's key moments come right
            // after the opening paragraph, above the level card, teasers and headlines.
            section.Add(new Subheading { Text = _s.Get("summary.expectations") });
            if (_d.Unavailable.Contains("objectives") || _d.Objectives.Count == 0)
                section.Add(new Note { Text = UnavailableText("objectives") });
            else
            {
                var table = new Table { Headers = new[] { _s.Get("summary.objective"), _s.Get("summary.verdict") } };
                foreach (var o in _d.Objectives)
                    table.Rows.Add(new[] { _s.GameText("objective", o.Name, ("competition", o.Competition)), o.BoardView ?? "-" });
                section.Add(table);
            }

            var moments = new Bullets();
            if (_d.BiggestWin != null) moments.Items.Add(Moment("summary.moment.win", _d.BiggestWin));
            if (_d.HeaviestDefeat != null) moments.Items.Add(Moment("summary.moment.defeat", _d.HeaviestDefeat));
            var signing = _d.Arrivals.Where(t => !t.Loan && t.Fee > 0).OrderByDescending(t => t.Fee).FirstOrDefault();
            if (signing != null)
                moments.Items.Add(_s.Format("summary.moment.signing", ("player", signing.Player),
                    ("club", signing.OtherClub ?? "?"), ("fee", Cash(signing.Fee))));
            var scorer = _d.Squad.Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).FirstOrDefault();
            if (scorer != null)
                moments.Items.Add(_s.Format("summary.moment.scorer", ("player", scorer.Name), ("goals", _s.Count(scorer.Goals, "goal"))));
            if (moments.Items.Count > 0)
            {
                section.Add(new Subheading { Text = _s.Get("summary.moments") });
                // motta-cover-v1: "label · what" lines read as a two-column list (label left, the moment right).
                var split = moments.Items.Select(item => item.Split(new[] { " · " }, 2, StringSplitOptions.None)).ToList();
                if (split.All(parts => parts.Length == 2))
                {
                    var facts = new Facts();
                    foreach (var parts in split) facts.Items.Add((parts[0], parts[1]));
                    section.Add(facts);
                }
                else section.Add(moments);
            }
            AddSeasonKeywords(section);
            var level = LevelCard();
            level.Compact = true;
            section.Add(level);
            AddHeadlines(section);

            AddManagerRating(section);
            AddAchievementTeaser(section);
            return section;
        }

        private void AddCupRuns(ReportSection section)
        {
            section.Add(new Subheading { Text = _s.Get("summary.cups") });
            if (_d.Unavailable.Contains("matches"))
                section.Add(new Note { Text = UnavailableText("matches") });
            else if (_d.Cups.Count == 0)
                section.Add(new Paragraph { Text = _s.Get("summary.cups.none") });
            else
            {
                var table = new Table
                {
                    Headers = new[] { _s.Get("cups.competition"), _s.Get("cups.record"), _s.Get("cups.last") },
                };
                foreach (var cup in _d.Cups)
                    table.Rows.Add(new[]
                    {
                        cup.PlayOff ? _s.Format("cups.playoffs", ("competition", cup.Competition)) : cup.Competition,
                        $"{cup.Played} / {cup.Won} / {cup.Drawn} / {cup.Lost}",
                        cup.LastMatch == null ? "-" : MatchLine(cup.LastMatch),
                    });
                section.Add(table);
            }
        }

        // yu5-results-pro. League points are meaningful only for an all-league sample.
        private void AddResultLine(ReportSection page)
        {
            if (_d.Unavailable.Contains("matches")) return;
            var games = _d.Matches.Where(m => !m.Friendly && m.Date.HasValue).TakeLast(6).ToList();
            bool ko = _s.Code == "ko";
            var line = new ResultLine { Label = ko ? $"최근 공식전 {games.Count}경기" : _s.Get("details.recentform") };
            if (games.Count < 3)
                line.Label = ko ? "결과 줄은 공식전 3경기부터 표시해요." : _s.Get("common.unavailable");
            else
            {
                int w = games.Count(m => m.Outcome == 'W'), d = games.Count(m => m.Outcome == 'D'), l = games.Count - w - d;
                int gf = games.Sum(m => m.GoalsFor), ga = games.Sum(m => m.GoalsAgainst);
                line.Summary = ko ? $"{w}승 {d}무 {l}패 · {gf}득점 {ga}실점" : $"W {w}  D {d}  L {l} · {gf}–{ga}";
                if (games.All(m => m.League && !m.PlayOff))
                    line.Summary += " · " + _s.Get("now.ppg") + " " + _s.Decimal(games.Average(m => (double)Points(m)));
                static string Code(string team)
                {
                    var name = new StringInfo((team ?? "").Trim());
                    if (name.LengthInTextElements == 0) return "–";
                    return name.SubstringByTextElements(0, Math.Min(3, name.LengthInTextElements)).ToUpperInvariant();
                }
                string club = Code(_d.Club);
                foreach (var m in games)
                {
                    string score = m.Home ? $"{m.GoalsFor}–{m.GoalsAgainst}" : $"{m.GoalsAgainst}–{m.GoalsFor}";
                    string tip = string.Join(" · ", new[] { _s.Date(m.Date), m.Competition, m.Opponent }.Where(s => !string.IsNullOrWhiteSpace(s)));
                    string opponent = Code(m.Opponent);
                    string pk = "";
                    if (m.PenaltyWin || m.PenaltyLoss)
                    {
                        pk = " PK" + _s.Get(m.PenaltyWin ? "details.result.W" : "details.result.L");
                        tip += " · " + _s.Get(m.PenaltyWin ? "match.penaltywin" : "match.penaltyloss");
                    }
                    string text = (m.Home ? "H " : "A ") + opponent + " " + score + " " + m.Outcome + pk;
                    line.Games.Add(new ResultCell(m.Outcome, m.Date.Value.ToString("MM.dd", CultureInfo.InvariantCulture),
                        m.Home ? club : opponent, m.Home ? opponent : club, m.Home, score, pk, text, tip));
                }
            }

            // Keep the line with the chart when the HTML and panel layouts move it.
            if (page.Blocks.OfType<SeasonChart>().FirstOrDefault() is { } chart) chart.Results = line;
            else page.Blocks.Insert(0, new Note { Text = line.Text });
        }

        private ReportSection League()
        {
            var section = Section("league");
            if (Unavailable(section, "league") || _d.Total == null)
            {
                AddCupRuns(section);
                AddCompetitionDetails(section);
                return section;
            }

            section.Add(new Subheading { Text = _d.Division ?? _s.Get("section.league") });
            var table = new Table
            {
                Headers = new[]
                {
                    _s.Get("league.split"), _s.Get("league.played"), _s.Get("league.won"), _s.Get("league.drawn"),
                    _s.Get("league.lost"), _s.Get("league.for"), _s.Get("league.against"), _s.Get("league.points"),
                },
                Numeric = new[] { false, true, true, true, true, true, true, true },
            };
            table.Rows.Add(LeagueRow(_s.Get("league.total"), _d.Total, _d.PointsFromTable));
            if (_d.LeagueFromFixtures) section.Add(new Note { Text = _s.Get("league.fromresults") });
            if (_d.Home != null && _d.Home.Played > 0) table.Rows.Add(LeagueRow(_s.Get("league.home"), _d.Home, null));
            if (_d.Away != null && _d.Away.Played > 0) table.Rows.Add(LeagueRow(_s.Get("league.away"), _d.Away, null));
            section.Add(table);

            if (!_d.Unavailable.Contains("matches"))
            {
                var runs = new Bullets();
                runs.Items.Add(_s.Format("summary.moment.winrun", ("count", _s.Count(_d.LongestWinningRun, "match"))));
                runs.Items.Add(_s.Format("summary.moment.unbeaten", ("count", _s.Count(_d.LongestUnbeatenRun, "match"))));
                section.Add(runs);
                AddSeasonChart(section);
                AddSeasonReplay(section);
                AddFortress(section);
                Safe(() => AddAwayArmy(section));
                try { AddAwayConquest(section); } catch (Exception) { /* optional extra */ }
            }
            AddTeamProfile(section);
            AddSeasonVersus(section);
            AddSeasonComparison(section);
            AddRivals(section);
            Safe(() => AddDerby(section));
            AddClubRecords(section);
            AddCupRuns(section);
            AddCompetitionDetails(section);
            AddStandings(section);
            return section;
        }

        private ReportSection Lineup()
        {
            var section = LineupBody();
            Safe(() => AddLeaders(section));   // rt-one-v1 (C#): 결산 3쪽 시즌 기록 왕
            return section;
        }

        private ReportSection LineupBody()
        {
            var section = Section("lineup");
            if (AddTacticalLineup(section)) return section;
            if (Unavailable(section, "players")) return section;

            var (useStarts, players) = SelectLineup(_d);
            if (players.Length == 0)
            {
                section.Add(new Note { Text = _s.Get("common.unavailable") });
                return section;
            }

            section.Add(new Note { Text = _s.Get("lineup.formationunavailable") });
            section.Add(new Note { Text = _s.Get(useStarts ? "lineup.starts" : "lineup.minutes") });
            var table = new Table
            {
                Headers = new[] {
                    _s.Get("players.name"), _s.Get(useStarts ? "lineup.startcount" : "players.apps"),
                    _s.Get("players.minutes"), _s.Get("players.goals"), _s.Get("players.assistsshort"), _s.Get("players.rating"),
                },
                Numeric = new[] { false, true, true, true, true, true },
            };
            foreach (var p in players)
            {
                table.Rows.Add(new[] { Marked(p), N(useStarts ? p.Starts.Value : p.Appearances),
                    p.Minutes > 0 ? N(p.Minutes) : "-", N(p.Goals), N(p.Assists), Rating(p) });
                table.IllustrateLastRow(0, _d.Artwork?.Face(p.PersonId));
            }
            section.Add(table);
            if (players.Any(p => p.JoinedMidSeason))
                section.Add(new Note { Text = _s.Get("players.midseason") });
            return section;
        }

        internal static (bool UseStarts, PlayerSeason[] Players) SelectLineup(SeasonData data)
        {
            var candidates = data.Squad.Where(p => p.Appearances > 0).ToArray();
            bool useStarts = candidates.Length > 0 && candidates.All(p => p.Starts is int starts && starts >= 0 && starts <= p.Appearances)
                && candidates.Any(p => p.Starts > 0);
            var selection = useStarts
                ? candidates.Where(p => p.Starts > 0).OrderByDescending(p => p.Starts).ThenByDescending(p => p.Minutes)
                : candidates.Where(p => p.Minutes > 0).OrderByDescending(p => p.Minutes).ThenByDescending(p => p.Appearances);
            return (useStarts, selection.ThenBy(p => p.Name, StringComparer.Ordinal).Take(11).ToArray());
        }

        private ReportSection Players()
        {
            var section = Section("players");
            if (Unavailable(section, "players")) return section;
            var pots = _d.PlayerOfTheSeason;
            Safe(() => AddReportCard(section)); // report-card-v1: the community-style 성적표 leads the players page
            AddMvp(section);
            try { AddMvpVote(section); } catch (Exception) { /* optional extra */ }
            AddLeaderboard(section);
            AddPlayerHonours(section);
            AddPlayerCards(section);
            AddGrowthChart(section);
            Safe(() => AddYouthAlbum(section));
            section.Add(new Note { Text = _s.Get("players.scope") });

            var squad = _d.Squad.ToList();
            Safe(() => AddSquadSnapshot(section, squad));
            bool flagged = false;
            flagged |= PlayerTable(section, "players.scorers",
                squad.Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).ThenBy(p => p.Appearances).Take(5));
            flagged |= PlayerTable(section, "players.assists",
                squad.Where(p => p.Assists > 0).OrderByDescending(p => p.Assists).ThenBy(p => p.Appearances).Take(5));
            // Same threshold as the player of the season: two thirds of the club's matches.
            int minimum = _d.PlayerOfTheSeasonMinimum;
            flagged |= PlayerTable(section, "players.ratings",
                squad.Where(p => p.AverageRating > 0 && p.Appearances >= Math.Max(1, minimum))
                    .OrderByDescending(p => p.AverageRating).ThenByDescending(p => p.Goals + p.Assists).Take(5),
                ("min", _s.Count(minimum, "appearance")));
            flagged |= PlayerTable(section, "players.young",
                squad.Where(p => p.Age > 0 && p.Age <= 21 && p.Appearances > 0).OrderByDescending(p => p.Minutes));
            if (flagged || (pots != null && pots.JoinedMidSeason))
                section.Add(new Note { Text = _s.Get("players.midseason") });

            var away = _d.Players.Where(p => p.LoanedOut).OrderByDescending(p => p.Appearances).ThenBy(p => p.Name, StringComparer.Ordinal).ToList();
            if (away.Count > 0)
            {
                section.Add(new Subheading { Text = _s.Get("players.onloan") });
                var table = new Table
                {
                    Headers = new[]
                    {
                        _s.Get("players.name"), _s.Get("players.loanclub"), _s.Get("players.apps"),
                        _s.Get("players.goals"), _s.Get("players.assistsshort"), _s.Get("players.rating"),
                    },
                    Numeric = new[] { false, false, true, true, true, true },
                };
                foreach (var p in away)
                    table.Rows.Add(new[] { p.Name, p.LoanClub ?? "-", Apps(p), N(p.Goals), N(p.Assists), Rating(p) });
                section.Add(table);
                section.Add(new Note { Text = _s.Get("players.onloan.note") });
            }
            AddPlayerGrowth(section);
            return section;
        }

        // ideas3: static player notes for the recap-only and Ctrl+F6 reports.
        // Use this season's squad excluding players loaned out, never link by name or infer roles from attributes.
        private void AddSquadSnapshot(ReportSection section, List<PlayerSeason> squad)
        {
            bool ko = _s.Code == "ko";
            var rows = squad.Where(p => p.PersonId is > 0).GroupBy(p => p.PersonId)
                .Where(g => g.Count() == 1).Select(g => g.Single()).ToList();
            if (rows.Count == 0) return;
            var lines = new List<Block>();

            // 03. Ask about just one pair. GroupFromText recognises both AML/AMR and LW/RW.
            var candidates = rows.Where(p => p.Minutes >= 450 && p.Appearances > 0 && p.Goals >= 0 && p.Assists >= 0
                    && !string.IsNullOrWhiteSpace(p.Name))
                .Select(p => (Player: p, Group: YouthAdvisor.GroupFromText(p.Position)))
                .Where(x => x.Group != null).ToList();
            var pair = (from x in candidates
                        from y in candidates
                        let a = x.Player
                        let b = y.Player
                        where x.Group == y.Group && a.PersonId < b.PersonId
                            && !string.Equals(a.Name, b.Name, StringComparison.OrdinalIgnoreCase)
                        let gap = Math.Abs(a.Minutes - b.Minutes)
                        where 10L * gap <= Math.Max(a.Minutes, b.Minutes)
                            && (gap != 0 || a.Goals != b.Goals || a.Assists != b.Assists)
                        orderby gap, a.Minutes descending, a.PersonId, b.PersonId
                        select new { A = a, B = b }).FirstOrDefault();
            if (pair != null)
            {
                string Record(PlayerSeason p) => ko
                    ? $"{N(p.Minutes)}분 {N(p.Goals)}골 {N(p.Assists)}도움"
                    : $"{N(p.Minutes)} min {N(p.Goals)} G {N(p.Assists)} A";
                string ask = ko ? "누구를 고를까?" : "Who would you pick?";
                string answer = ko ? "정답" : "Answer";
                lines.Add(new Paragraph { Text = $"{ask}   A  {Record(pair.A)}   /   B  {Record(pair.B)}" });
                lines.Add(new Note { Text = $"{answer}   A  {pair.A.Name}   /   B  {pair.B.Name}" });
            }

            // 05. KnownStarts also accepts partial line-ups. Require direct, plausible Starts
            // for every participant here, since a missed start could change group membership.
            var played = rows.Where(p => p.Appearances > 0).ToList();
            if (played.Count == squad.Count(p => p.Appearances > 0) && played.Any(p => p.Starts > 0)
                && played.All(p => p.Starts is int n && n >= 0 && n <= p.Appearances
                    && p.Minutes >= 0 && p.Goals >= 0 && p.Assists >= 0 && (n > 0 || p.LineupStarts == 0)))
            {
                var subs = played.Where(p => p.Appearances - p.Starts.Value > p.Starts.Value).ToList();
                if (subs.Count > 0 && subs.All(p => p.Minutes > 0))
                {
                    string count = N(subs.Count), minutes = N(subs.Sum(p => p.Minutes)), goals = N(subs.Sum(p => p.Goals));
                    lines.Add(new Paragraph { Text = ko
                        ? $"선발보다 교체 출전이 잦은 {count}명 · 시즌 전체 {minutes}분 {goals}골"
                        : $"More sub appearances than starts · {count} players · full season {minutes} min, {goals} G" });
                }
            }

            // 06. A missing nation is not an extra country. Count feet across the squad
            // independently, with a separate unknown count only when some feet are known.
            var nations = rows.Select(p => p.NationName?.Trim())
                .Where(n => !string.IsNullOrEmpty(n) && n.ToUpperInvariant() is not
                    ("-" or "–" or "—" or "?" or "N/A" or "UNKNOWN" or "NONE" or "미상" or "알 수 없음" or "불명" or "국적 미상" or "없음"))
                .Distinct(StringComparer.OrdinalIgnoreCase).Count();
            if (nations > 0)
            {
                string summary = ko ? $"국적 {N(nations)}개" : $"Nationalities {N(nations)}";
                int left = 0, right = 0, both = 0;
                foreach (var p in rows)
                    switch (p.Foot?.Trim().ToUpperInvariant())
                    {
                        case "왼발" or "왼발만" or "왼쪽" or "LEFT" or "LEFT FOOT" or "LEFT ONLY" or "LEFT FOOT ONLY": left++; break;
                        case "오른발" or "오른발만" or "오른쪽" or "RIGHT" or "RIGHT FOOT" or "RIGHT ONLY" or "RIGHT FOOT ONLY": right++; break;
                        case "양발" or "BOTH" or "EITHER" or "EITHER FOOT" or "BOTH FEET" or "TWO-FOOTED": both++; break;
                    }
                int missing = rows.Count - left - right - both;
                if (missing < rows.Count)
                {
                    summary += ko ? $" · 왼발 {N(left)}명 · 오른발 {N(right)}명 · 양발 {N(both)}명"
                        : $" · Left {N(left)} · Right {N(right)} · Both {N(both)}";
                    if (missing > 0) summary += ko ? $" · 주발 미상 {N(missing)}명" : $" · Foot unknown {N(missing)}";
                }
                lines.Add(new Paragraph { Text = summary });
            }

            if (lines.Count == 0) return;
            string title = ko ? "선수단 한눈에" : "Squad at a glance";
            if (rows.Count != squad.Count)
                title += ko ? $" · 확인된 {N(rows.Count)}명" : $" · {N(rows.Count)} verified players";
            section.Add(new Subheading { Text = title });
            section.Blocks.AddRange(lines);
        }

        /// <summary>
        /// report-card-v1 (recap 종합안 1단계): every player who played a real part, by line (goalkeepers, defence,
        /// midfield, attack), with starts (subs), goals, assists, average rating and the season grade. Players with
        /// fewer appearances than a fifth of the club's matches are counted in one line below.
        /// </summary>
        private void AddReportCard(ReportSection section)
        {
            var squad = _d.Squad.Where(p => p.Appearances > 0 && !p.LoanedOut).ToList();
            if (squad.Count < 5) return;
            int played = _d.Matches.Count(m => !m.Friendly);
            int need = Math.Max(3, (int)Math.Round(played * 0.2));
            int Line(PlayerSeason p) => p.PositionLine == 0 || p.Position == "GK" ? 0 : p.PositionLine is 1 or 2 ? 1 : p.PositionLine == 3 ? 2 : p.PositionLine >= 4 ? 3 : 4;
            var shown = squad.Where(p => p.Appearances >= need).OrderBy(Line).ThenByDescending(p => p.Minutes).ToList();
            if (shown.Count < 5) return;
            section.Add(new Subheading { Text = _s.Get("players.card.title") });
            var table = new Table
            {
                Headers = new[]
                {
                    _s.Get("players.card.line"), _s.Get("players.name"), _s.Get("players.card.apps"), _s.Get("players.goals"),
                    _s.Get("players.assistsshort"), _s.Get("players.rating"), _s.Get("players.card.grade"),
                },
                Numeric = new[] { false, false, true, true, true, true, false },
            };
            foreach (var p in shown)
            {
                string grade = SeasonGrade.Of(p.AverageRating);
                table.Rows.Add(new[] { _s.Get("players.card.line." + Line(p)), p.Name, Apps(p), N(p.Goals), N(p.Assists), Rating(p), grade });
                if (grade is "S" or "A") table.CellTones[(table.Rows.Count - 1, 6)] = "soon";
            }
            section.Add(table);
            int fewer = squad.Count - shown.Count;
            section.Add(new Note { Text = _s.Format("players.card.note", ("min", N(need)), ("more", N(fewer))) });
        }

        private ReportSection Transfers()
        {
            var section = Section("transfers");
            if (Unavailable(section, "transfers"))
            {
                AddRecords(section, "details.transfernotes", _d.Details?.TransferNotes);
                return section;
            }

            DealTable(section, "transfers.arrivals", "transfers.from", _d.Arrivals);
            DealTable(section, "transfers.departures", "transfers.to", _d.Departures);

            var facts = new Facts();
            facts.Items.Add((_s.Get("transfers.deals"), _s.Format("transfers.deals.value",
                ("count", N(_d.Arrivals.Count + _d.Departures.Count)), ("in", N(_d.Arrivals.Count)), ("out", N(_d.Departures.Count)))));
            facts.Items.Add((_s.Get("transfers.paid"), Money(_d.FeesPaid)));
            facts.Items.Add((_s.Get("transfers.received"), Money(_d.FeesReceived)));
            // Spending more than was received shows red, a profit green.
            if (_d.NetSpend < 0) facts.AddAmount(_s.Get("transfers.netgain"), Money(-_d.NetSpend), -_d.NetSpend); else facts.AddAmount(_s.Get("transfers.net"), Money(_d.NetSpend), -_d.NetSpend);   // net-gain-v1 (PC 220): sold more than bought = 순수익, not 순지출 -X
            facts.Items.Add((_s.Get("transfers.loans"), _s.Format("transfers.loans.text",
                ("in", N(_d.Arrivals.Count(t => t.Loan))), ("out", N(_d.Departures.Count(t => t.Loan))))));
            Safe(() => AddBestDeals(facts));   // xbook-v1
            section.Add(facts);
            Safe(() => AddTransferHeadlines(section));   // tf-post-v1
            AddTransferVerdicts(section);
            Safe(() => AddStockBoard(section));
            AddTransferReport(section);
            AddRecords(section, "details.transfernotes", _d.Details?.TransferNotes);
            return section;
        }

        private ReportSection Finances()
        {
            var section = Section("finances");
            if (Unavailable(section, "finances"))
            {
                AddFinanceDetails(section, _d.Details?.Finances);
                return section;
            }

            var facts = new Facts();
            facts.AddAmount(_s.Format("finances.balance.start", ("date", _s.Date(_d.BalanceStartDate))),
                Money(_d.BalanceStart), _d.BalanceStart < 0 ? _d.BalanceStart : null);
            facts.AddAmount(_s.Get("finances.balance.end"), Money(_d.BalanceEnd), _d.BalanceEnd < 0 ? _d.BalanceEnd : null);
            AddChange("finances.profit", _d.BalanceEnd - _d.BalanceStart);
            facts.Items.Add((_s.Get("finances.income"), Money(_d.Income)));
            facts.Items.Add((_s.Get("finances.expenditure"), Money(_d.Expenditure)));
            var previousIncome = _d.Details?.Finances?.PreviousIncome ?? _d.PreviousIncome;
            var previousExpenditure = _d.Details?.Finances?.PreviousExpenditure ?? _d.PreviousExpenditure;
            // rc-prev-v1: a first season reads the previous totals as 0 → the change would repeat this season's totals.
            if (_d.Income != null && previousIncome is double pi && pi != 0)
                AddChange("details.incomechange", _d.Income - previousIncome);
            if (_d.Expenditure != null && previousExpenditure is double pe && pe != 0)
                AddChange("details.expenditurechange", _d.Expenditure - previousExpenditure);
            if (_d.ProjectedProfit != null) AddChange("finances.projection", _d.ProjectedProfit);
            facts.Items.Add((_s.Get("finances.wages"), _d.WeeklyWages == null
                ? _s.Get("common.unavailable")
                : _s.Format("finances.wages.value", ("amount", Cash(_d.WeeklyWages.Value * 52)))));
            if (_d.FinancialStatus != null)
                facts.Items.Add((_s.Get("finances.status"), _s.GameValue("finances.status.value", _d.FinancialStatus)));
            section.Add(facts);
            AddMonthlyBalance(section);
            Safe(() => AddMoneyFlow(section));   // after the monthly chart: HTML keeps that chart beside the tiles, the flow goes full width below
            AddFinancialDrivers(section);
            AddFinanceBreakdown(section, "finances.income.breakdown", _d.IncomeBreakdown);
            AddFinanceBreakdown(section, "finances.expenditure.breakdown", _d.ExpenditureBreakdown);
            AddFinanceDetails(section, _d.Details?.Finances);
            AddWageEfficiency(section);
            section.Add(new Note { Text = _s.Get("finances.note") });
            return section;

            void AddChange(string key, double? change) => facts.AddAmount(_s.Get(key), PlusMinus(change), change);
        }

        private void AddFinanceBreakdown(ReportSection section, string title, List<(string Name, double? Amount, string Display)> rows)
        {
            if (rows.Count == 0) return;
            section.Add(new Subheading { Text = _s.Get(title) });
            var facts = new Facts();
            foreach (var row in rows) facts.Items.Add((row.Name, row.Display ?? Money(row.Amount)));
            section.Add(facts);
        }

        private ReportSection Injuries()
        {
            var section = Section("injuries");
            if (Unavailable(section, "injuries")) return section;
            if (_d.Injuries.Count == 0 && _d.SeasonInjuryCount == 0)
            {
                section.Add(new Paragraph { Text = _s.Get("injuries.none") });
                return section;
            }

            if (_d.SeasonInjuryCount is int count)
            {
                var records = _d.Injuries.Where(injury => injury.ThisSeason).ToArray();
                string summary = !_d.InjuryHistoryPartial && records.All(injury => injury.Active == false && injury.Days.HasValue)
                    ? _s.Format("injuries.summary", ("injuries", _s.Count(count, "injury")), ("days", _s.Count(records.Sum(i => i.Days.Value), "day")))
                    : _s.Format("injuries.count", ("injuries", _s.Count(count, "injury")));
                section.Add(new Paragraph { Text = summary });
            }
            if (_d.Major.HasValue || _d.Moderate.HasValue || _d.Minor.HasValue || _d.Slight.HasValue)
            {
                var severity = new Facts();
                AddFact(severity, "injuries.major", _d.Major is int major ? N(major) : null);
                AddFact(severity, "injuries.moderate", _d.Moderate is int moderate ? N(moderate) : null);
                AddFact(severity, "injuries.minor", _d.Minor is int minor ? N(minor) : null);
                AddFact(severity, "injuries.slight", _d.Slight is int slight ? N(slight) : null);
                section.Add(severity);
            }
            if (_d.InjuryHistoryPartial)
                section.Add(new Note { Text = _s.Get("injuries.partial") });
            if (_d.Injuries.Count == 0) return section;

            AddInjuryCalendar(section);
            section.Add(new Subheading { Text = _s.Get("injuries.records") });
            var table = NewTable(new[] { "injuries.player", "injuries.injury", "injuries.from", "injuries.duration", "injuries.status" },
                false, false, false, false, false);
            foreach (var i in _d.Injuries.OrderByDescending(i => i.Active == true).ThenByDescending(i => i.Date).ThenBy(i => i.Player))
                table.Rows.Add(new[]
                {
                    i.Player, i.Description == null ? "-" : _s.GameText("injury", i.Description), _s.Date(i.Date),
                    i.Days is int days ? _s.Count(days, "day") : i.Duration ?? "-",
                    i.Active.HasValue ? _s.Get(i.Active.Value ? "injuries.ongoing" : "injuries.recovered") : "-",
                });
            section.Add(table);
            return section;
        }

        private ReportSection BoardAndSupporters()
        {
            var section = Section("board");
            if (Unavailable(section, "confidence")) { Safe(() => AddHomeGround(section)); Safe(() => AddClubLedger(section)); return section; }
            Confidence(section, "board.board", _d.Board);
            Confidence(section, "board.supporters", _d.Supporters);
            Safe(() => AddHomeGround(section));
            Safe(() => AddClubLedger(section));
            return section;
        }

        // ── Helpers ────────────────────────────────────────────────────────

        private ReportSection Section(string id) => new ReportSection { Id = id, Title = _s.Get("section." + id) };

        private bool Unavailable(ReportSection section, string dataSection)
        {
            if (!_d.Unavailable.Contains(dataSection)) return false;
            section.Add(new Note { Text = UnavailableText(dataSection) });
            return true;
        }

        // na-why-v1 (jacob 12-10 "에러들도 많은거같은데?"): a page the game has not filled yet says when it fills, not "could not read".
        private string UnavailableText(string dataSection) =>
            _s.Has("common.unavailable." + dataSection) ? _s.Get("common.unavailable." + dataSection) : _s.Get("common.unavailable");

        private void Confidence(ReportSection section, string titleKey, Confidence c)
        {
            section.Add(new Subheading { Text = _s.Get(titleKey), Key = titleKey });
            var lines = new Bullets();
            foreach (var line in new[] { c.Overall, c.Matches, c.Squad, c.Transfers, c.Vision })
                if (line != null) lines.Items.Add(line);
            if (lines.Items.Count == 0) section.Add(new Note { Text = _s.Get("common.unavailable") });
            else section.Add(lines);

            if (c.Highlights.Count > 0)
            {
                var positives = new Bullets { Feedback = FeedbackTone.Positive };
                positives.Items.AddRange(c.Highlights);
                section.Add(new Subheading { Text = _s.Get(titleKey + ".positive"), Key = titleKey + ".positive" });
                section.Add(positives);
            }
            if (c.Criticism.Count > 0)
            {
                var concerns = new Bullets { Feedback = FeedbackTone.Negative };
                concerns.Items.AddRange(c.Criticism);
                section.Add(new Subheading { Text = _s.Get(titleKey + ".negative"), Key = titleKey + ".negative" });
                section.Add(concerns);
            }
        }

        /// <returns>True if a listed player joined during the season (marked with *).</returns>
        private bool PlayerTable(ReportSection section, string titleKey, IEnumerable<PlayerSeason> players,
            params (string Name, object Value)[] titleArgs)
        {
            section.Add(new Subheading { Text = _s.Format(titleKey, titleArgs) });
            var list = players.ToList();
            if (list.Count == 0) { section.Add(new Paragraph { Text = _s.Get("common.none") }); return false; }
            var table = new Table
            {
                Headers = new[]
                {
                    _s.Get("players.name"), _s.Get("players.age"), _s.Get("players.appstotal"), _s.Get("players.startsub"),
                    _s.Get("players.goals"), _s.Get("players.assistsshort"), _s.Get("players.rating"),
                },
                Numeric = new[] { false, true, true, true, true, true, true },
            };
            foreach (var p in list)
                table.Rows.Add(new[] { Marked(p), N(p.Age), N(p.Appearances), StartsAndSubs(p), N(p.Goals), N(p.Assists), Rating(p) });
            section.Add(table);
            return list.Any(p => p.JoinedMidSeason);
        }

        private void AddMvp(ReportSection section)
        {
            if (_d.PlayerOfTheSeason is not { } player) return;
            var mvp = new SeasonMvp
            {
                Title = _s.Get("players.pots"),
                Name = Marked(player),
                Portrait = _d.Artwork?.MvpPortrait,
                StatsSummary = _s.Format("players.pots.text", ("player", player.Name),
                    ("apps", _s.Count(player.Appearances, "appearance")), ("rating", Rating(player)),
                    ("goals", _s.Count(player.Goals, "goal")), ("assists", _s.Count(player.Assists, "assist"))),
                Selection = _s.Format("players.pots.how",
                    ("min", _s.Count(_d.PlayerOfTheSeasonMinimum, "appearance")),
                    ("matches", _s.Count(_d.CompetitiveMatches, "match"))),
            };
            AddFact(mvp.Stats, "players.rating", Rating(player));
            AddFact(mvp.Stats, "players.apps", Apps(player));
            AddFact(mvp.Stats, "players.goals", N(player.Goals));
            AddFact(mvp.Stats, "players.assistsshort", N(player.Assists));
            section.Add(mvp);
        }

        private static string Marked(PlayerSeason p) => p.JoinedMidSeason ? p.Name + " *" : p.Name;

        // tf-post-v1 (jacob 12-11): the same headline words the 야고비 poster uses, so the in-game recap (and 결산만 mode) tells the
        // window the same way: HERE WE GO (every arrival, loans too) · SEE YOU SOON (loaned out) · THANK YOU (sold) · FAREWELL (free / released).
        private void AddTransferHeadlines(ReportSection section)
        {
            if (_d.Arrivals.Count + _d.Departures.Count == 0) return;
            string Names(IEnumerable<TransferDeal> deals) => string.Join(", ", deals.OrderByDescending(t => t.Fee).Select(t => t.Player).Where(n => !string.IsNullOrWhiteSpace(n)));
            var groups = new List<(string Title, string Names)>
            {
                ("HERE WE GO", Names(_d.Arrivals)),
                ("THANK YOU", Names(_d.Departures.Where(t => !t.Loan && t.Fee > 0))),
                ("SEE YOU SOON", Names(_d.Departures.Where(t => t.Loan))),
                ("FAREWELL", Names(_d.Departures.Where(t => !t.Loan && t.Fee <= 0))),
            };
            var facts = new Facts();
            foreach (var g in groups) if (g.Names.Length > 0) facts.Items.Add((g.Title, g.Names));
            if (facts.Items.Count == 0) return;
            section.Add(new Subheading { Text = _s.Get("transfers.headlines") });
            section.Add(facts);
        }

        // xbook-v1 (12-12, an FM코리아 season post used FM's own transfer screens instead of ours): the deals as a ledger like FM's
        // transfer history: date first, grouped by window (여름 / 겨울), and what each deal came to — a signing's season for us
        // (apps, goals, rating), a sale's profit over what we paid (when 야고비 kept the signing) and his season at the new club.
        private void DealTable(ReportSection section, string titleKey, string clubKey, List<TransferDeal> deals)
        {
            bool arrivals = titleKey == "transfers.arrivals";
            double totalFee = deals.Sum(t => Math.Max(0, t.Fee));   // rcx-kit9-v1: loan fees count too, as in 수입·지출 이적료
            section.Add(new Subheading { Text = $"{_s.Get(titleKey)} ({deals.Count})" + (totalFee > 0 ? " · " + _s.Format("xbook.total", ("fee", Cash(totalFee))) : ""), Key = "xbook.ledger" });   // full width in the HTML
            if (deals.Count == 0) { section.Add(new Paragraph { Text = _s.Get("common.none") }); return; }
            var table = arrivals
                ? NewTable(new[] { "transfers.date", "transfers.player", clubKey, "transfers.fee", "players.apps", "players.goals", "players.rating" }, false, false, false, true, true, true, true)
                : NewTable(new[] { "transfers.date", "transfers.player", clubKey, "transfers.fee", "xbook.profit", "xbook.now" }, false, false, false, true, true, false);
            bool slash = (_d.Season ?? "").Contains('/');
            int Win(TransferDeal t) => t.Date is DateTime d && (d.Month <= 4 || d.Month == 12) ? 1 : 0;
            bool anyUnknown = false;
            foreach (int w in slash ? new[] { 0, 1 } : new[] { 1, 0 })   // one-year seasons (K리그) open with the winter/spring window
            {
                var list = deals.Where(t => Win(t) == w).OrderBy(t => t.Date ?? DateTime.MaxValue).ThenBy(t => t.Player, StringComparer.Ordinal).ToList();
                if (list.Count == 0) continue;
                double wf = list.Sum(t => Math.Max(0, t.Fee));
                var band = new string[table.Headers.Length];
                for (int i = 0; i < band.Length; i++) band[i] = "";
                band[0] = _s.Get(w == 0 ? "xbook.summer" : slash ? "xbook.winter" : "xbook.winter.spring");
                band[1] = _s.Format("xbook.window.count", ("count", N(list.Count))) + (wf > 0 ? " · " + Cash(wf) : "");
                table.Rows.Add(band);
                table.GroupRows.Add(table.Rows.Count - 1);
                foreach (var t in list)
                {
                    string fee = t.Loan ? _s.Get("common.loan") + (t.Fee > 0 ? " " + Cash(t.Fee) : "") : t.Fee > 0 ? Cash(t.Fee) : _s.Get("common.free");
                    if (!t.Loan && t.MaxFee is double mx && mx > t.Fee) fee += " (" + Cash(mx) + "*)";
                    if (arrivals)
                    {
                        var p = _d.Players.FirstOrDefault(x => SamePlayer(x.PersonId, x.Name, t.PersonId, t.Player));
                        bool here = p != null && p.Appearances > 0;
                        table.Rows.Add(new[] { DayMonth(t.Date), t.Player + (t.Loan ? " · " + _s.Get("common.loan") : ""), t.OtherClub ?? "-", fee,
                            here ? Apps(p) : "-", here ? N(p.Goals) : "-", here ? Rating(p) : "-" });
                    }
                    else
                    {
                        string profit = "-";
                        if (!t.Loan && t.Fee > 0)
                        {
                            double? paid = PaidFor(t);
                            if (paid == null) { profit = "?"; anyUnknown = true; }   // "?" not "†": the FM panel font may not draw U+2020
                            else profit = (t.Fee - paid.Value >= 0 ? "+" : "-") + Cash(Math.Abs(t.Fee - paid.Value));
                        }
                        string now = t.NowApps is int a && a > 0
                            ? _s.Format("xbook.now.value", ("apps", N(a)), ("goals", N(t.NowGoals ?? 0))) + (t.NowRating is double r && r > 0 ? " · " + _s.Decimal(r) : "")
                            : "-";
                        table.Rows.Add(new[] { DayMonth(t.Date), t.Player + (t.Loan ? " · " + _s.Get("common.loan") : ""), t.NowClub ?? t.OtherClub ?? "-", fee, profit, now });
                        if (profit.StartsWith("+", StringComparison.Ordinal)) table.CellTones[(table.Rows.Count - 1, 4)] = "later";
                    }
                    table.IllustrateLastRow(1, Portrait(t.Player, t.PersonId));
                    table.IllustrateLastRow(2, _d.Artwork?.ClubLogo(arrivals ? t.OtherClubId : t.NowClubId ?? t.OtherClubId));
                }
            }
            section.Add(table);
            var notes = new List<string>();
            if (deals.Any(t => !t.Loan && t.MaxFee is double m && m > t.Fee)) notes.Add(_s.Get("xbook.note.max"));
            if (!arrivals) { notes.Add(_s.Get("xbook.note.profit")); if (anyUnknown) notes.Add(_s.Get("xbook.note.unknown")); }
            if (notes.Count > 0) section.Add(new Note { Text = string.Join(" · ", notes) });
        }

        /// <summary>xbook-v1: 최고의 한 수 (the signing who gave most for his fee, 5+ games; same score as the 야고비 app) and the sale
        /// that left the most over what we paid.</summary>
        private void AddBestDeals(Facts facts)
        {
            double paidAll = Math.Max(1, _d.Arrivals.Where(t => !t.Loan).Sum(t => t.Fee));
            var best = _d.Arrivals.Select(t => (t, p: _d.Players.FirstOrDefault(x => SamePlayer(x.PersonId, x.Name, t.PersonId, t.Player))))
                .Where(x => x.p != null && x.p.Appearances >= 5 && x.p.AverageRating > 0)
                .Select(x => (x.t, x.p, score: (x.p.AverageRating - 6.8) * Math.Min(1, x.p.Appearances / 20.0) * 10 - (x.t.Loan ? 0 : x.t.Fee) / paidAll * 2))
                .OrderByDescending(x => x.score).FirstOrDefault();
            if (best.p != null && best.score > 0.5)
                facts.Items.Add((_s.Get("xbook.best"), _s.Format("xbook.best.value", ("player", best.t.Player), ("rating", Rating(best.p)))));
            var sale = _d.Departures.Where(t => !t.Loan && t.Fee > 0).Select(t => (t, paid: PaidFor(t))).Where(x => x.paid != null && x.t.Fee > x.paid)
                .OrderByDescending(x => x.t.Fee - x.paid.Value).FirstOrDefault();
            if (sale.t != null)
                facts.Items.Add((_s.Get("xbook.sale"), _s.Format("xbook.sale.value", ("player", sale.t.Player), ("profit", Cash(sale.t.Fee - sale.paid.Value)))));
        }

        private string DayMonth(DateTime? d) => d is DateTime x ? _s.Format("xbook.day", ("month", N(x.Month)), ("day", N(x.Day))) : "-";

        /// <summary>What the club paid for a player it sold: his last arrival before the sale, from this season's arrivals or the
        /// signings kept with past seasons. null = not known (he came before the reports kept his deal); 0 = came free.</summary>
        private double? PaidFor(TransferDeal sale)
        {
            var now = _d.Arrivals.Where(t => !t.Loan && SamePlayer(t.PersonId, t.Player, sale.PersonId, sale.Player)
                && (t.Date == null || sale.Date == null || t.Date < sale.Date)).OrderByDescending(t => t.Date).FirstOrDefault();
            if (now != null) return now.Fee > 0 ? now.Fee : 0;
            foreach (var past in _d.PastSeasons.OrderByDescending(s => s.Season, StringComparer.Ordinal))
            {
                var deal = past.Signings?.FirstOrDefault(x => SamePlayer(x.PersonId, x.Name, sale.PersonId, sale.Player));
                if (deal != null) return deal.Fee > 0 ? deal.Fee : 0;
            }
            return null;
        }

        private string Moment(string key, MatchResult m) => _s.Format(key,
            ("score", $"{m.GoalsFor}-{m.GoalsAgainst}"), ("opponent", m.Opponent),
            ("venue", _s.Get(m.Home ? "common.home" : "common.away")),
            ("competition", m.Competition ?? "?"), ("date", _s.Date(m.Date)));

        private string MatchLine(MatchResult m) =>
            $"{m.Opponent} ({_s.Get(m.Home ? "common.home" : "common.away")}) {m.GoalsFor}-{m.GoalsAgainst}"
            + (m.PenaltyWin ? $" ({_s.Get("match.penaltywin")})" : m.PenaltyLoss ? $" ({_s.Get("match.penaltyloss")})" : "")
            + $", {_s.Date(m.Date)}";

        private static string[] LeagueRow(string label, LeagueRecord r, int? points) => new[]
        {
            label, N(r.Played), N(r.Won), N(r.Drawn), N(r.Lost), N(r.GoalsFor), N(r.GoalsAgainst), N(points ?? r.Points),
        };

        /// <summary>Appearances as the game shows them: starts, then substitute appearances in brackets ("4 (34)").
        /// Only the total when the game gives no starts.</summary>
        private string Apps(PlayerSeason p)
        {
            if (p == null) return "-";
            if (KnownStarts(p) is int starts)
            {
                int bench = p.Appearances - starts;
                return bench > 0 ? $"{N(starts)} ({N(bench)})" : N(starts);
            }
            return N(p.Appearances);
        }

        /// <summary>Starts from the game; else the starts counted in the match line-ups, but only when
        /// nearly every competitive match had its line-up read (otherwise the count would be too low).</summary>
        private int? KnownStarts(PlayerSeason p)
        {
            if (p.Starts is int starts && starts >= 0 && starts <= p.Appearances) return starts;
            int matches = _d.Matches.Count(m => !m.Friendly);
            var lineup = _d.MatchLineup;
            if (lineup != null && matches > 0 && lineup.MatchesWithLineup >= matches * 0.9
                && p.LineupStarts >= 0 && p.LineupStarts <= p.Appearances)
                return p.LineupStarts;
            return null;
        }

        /// <summary>"30 (13)": starts and substitute appearances, or "-" when the starts are unknown.</summary>
        private string StartsAndSubs(PlayerSeason p) =>
            KnownStarts(p) is int starts ? $"{N(starts)} ({N(p.Appearances - starts)})" : "-";

        private string Rating(PlayerSeason p) => p.AverageRating > 0 ? _s.Decimal(p.AverageRating) : "-";

        private string Money(double? value) => value == null ? _s.Get("common.unavailable") : Signed(value);

        private string Signed(double? value) =>
            value == null ? _s.Get("common.unavailable")
            : value < 0 ? "-" + Cash(-value.Value)
            : Cash(value.Value);

        /// <summary>Profit/loss style: explicitly signed when nonzero.</summary>
        private string PlusMinus(double? value) =>
            value > 0 ? "+" + Cash(value.Value) : Money(value);

        /// <summary>An amount from the game's formatter, with this language's decimal separator.</summary>
        private string Cash(double pounds) => _s.LocalizeDecimal(_money(pounds));

        // The June checklist is weekly. Some reads carry display amounts, so use the
        // same conversion as the wage table before adding, then format just once.
        private string JuneWeeklyWages(List<PlayerSeason> expiring)
        {
            bool ko = _s.Code == "ko";
            double total = 0;
            int missing = 0;
            foreach (var player in expiring)
            {
                if (LiveSnapshot.PoundWage(player, _money) is double wage && wage > 0 && double.IsFinite(wage))
                    total += wage;
                else missing++;
            }
            if (missing > 0)
                return ko ? $"모름 ({N(missing)}명 미확인)" : $"unknown ({N(missing)} missing)";
            if (_money != null && double.IsFinite(total))
            {
                string amount = Cash(total);
                if (!string.IsNullOrWhiteSpace(amount)) return amount;
            }
            return ko ? "모름" : "unknown";
        }

        private static string N(int value) => value.ToString(CultureInfo.InvariantCulture);
    }
}
