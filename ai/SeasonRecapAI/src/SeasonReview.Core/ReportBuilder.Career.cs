using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // The career museum: the manager level, career totals, a card per season, the trophy cabinet,
    // best and worst seasons; the season replay and the shareable career card. Everything comes
    // from the career journal and the season histories of earlier reviews plus this season.
    internal sealed partial class ReportBuilder
    {
        private bool IsChampion => _d.Division != null && _d.ConfirmedTitles.Contains(_d.Division);

        /// <summary>This season's experience and its sources.</summary>
        private List<XpPart> SeasonXpParts()
        {
            SeasonAchievements();
            return ManagerLevel.Season(_d.BadgeScore, IsChampion, _d.ConfirmedTitles.Count, SeasonHistory.OwnZone(_d), _d.SeasonComplete);
        }

        private static int JournalXp(JournalEntry j) =>
            ManagerLevel.Sum(ManagerLevel.Season(j.BadgeScore, j.Champion, j.Titles?.Count ?? 0, j.Zone, true));

        /// <summary>The level before this season and with it.</summary>
        private (LevelState Before, LevelState Now, int Gained) Levels()
        {
            int before = _d.CareerJournal.Sum(j => JournalXp(j));
            int gained = ManagerLevel.Sum(SeasonXpParts());
            return (ManagerLevel.For(before), ManagerLevel.For(before + gained), gained);
        }

        private string LevelTitle(int level) => _s.Get("level.title." + Math.Min(10, level / 5));

        /// <summary>The badge category the manager earns most often: a second title such as "Youth developer".</summary>
        private string Specialty()
        {
            var (badges, _) = SeasonAchievements();
            var ids = badges.Select(b => b.Id).ToList();
            foreach (var past in _d.PastSeasons) if (past.Badges != null) ids.AddRange(past.Badges);
            foreach (var j in _d.CareerJournal) if (j.BestBadge != null) ids.Add(j.BestBadge);
            var top = ids.GroupBy(id => CategoryOf(id)).OrderByDescending(g => g.Count()).ThenBy(g => g.Key, StringComparer.Ordinal).FirstOrDefault();
            return top == null ? null : _s.Get("level.specialty." + top.Key);
        }

        private ManagerLevelCard LevelCard()
        {
            var (before, now, gained) = Levels();
            var card = new ManagerLevelCard
            {
                Level = now.Level,
                LevelText = _s.Format("level.short", ("level", N(now.Level))),
                Title = LevelTitle(now.Level),
                Specialty = Specialty(),
                XpText = _s.Format("level.xp", ("xp", N(now.Xp))),
                NextText = now.Max ? _s.Get("level.max") : _s.Format("level.next", ("left", N(now.NextLevel - now.Xp)), ("level", N(now.Level + 1))),
                Progress = now.Progress,
                Gained = _s.Format("level.gained", ("xp", N(gained))),
                LevelUp = now.Level > before.Level
                    ? _s.Format(now.TitleIndex > before.TitleIndex ? "level.up.title" : "level.up", ("from", N(before.Level)), ("to", N(now.Level)), ("title", LevelTitle(now.Level)))
                    : null,
                Caption = _s.Get("level.caption"),
            };
            foreach (var part in SeasonXpParts())
                card.Parts.Add((_s.Format("level.part." + part.Key, ("count", N(part.Count))), "+" + N(part.Amount)));
            for (int i = 0; i <= 10; i++)
            {
                int level = i == 0 ? 1 : i * 5;
                card.Ladder.Add((_s.Format("level.ladder.item", ("level", N(level)), ("title", _s.Get("level.title." + i))), now.Level >= level));
            }
            return card;
        }

        // ── The career museum ──────────────────────────────────────────────

        private ReportSection CareerSection()
        {
            var section = Section("career");
            section.Add(LevelCard());
            if (_d.Total != null) AddCareerTotals(section);
            AddCareerTimeline(section);
            Safe(() => AddAllTimeTop(section));   // rec-car-v1 (기록실 ⑧)
            AddTrophyRoom(section);
            Safe(() => AddEngravings(section));   // trophy-engrave-v1
            Safe(() => AddCareerRoad(section));
            Safe(() => AddManagerType(section));
            Safe(() => AddConquest(section));
            AddClubTimeline(section);
            AddBestSeasons(section);
            AddCareerGraph(section);
            AddManagerProfile(section);
            AddChronicle(section);
            return section;
        }

        /// <summary>rec-car-v1 (기록실 업그레이드 ⑧, jacob 12-12): the club's all-time scorers TOP 5 on the 커리어 page, with the
        /// 추격 line (the best player still here chasing the one above) — the same idea as 야고비's 기록실 › 통산 · 비교, so the
        /// recap (and 결산만 mode) is complete on its own. Text only (FM font), from the seasons this mod recorded.</summary>
        private void AddAllTimeTop(ReportSection section)
        {
            if (_d.PastPlayers.Count == 0) return;
            var list = ClubCareers().Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).ThenBy(p => p.Appearances).ToList();
            if (list.Count < 2) return;
            bool Here(ClubCareer p) => _d.Squad.Any(s => (p.PersonId != null && s.PersonId == p.PersonId) || s.Name == p.Name);
            var table = new Table
            {
                Headers = new[] { "#", _s.Get("rc.player"), _s.Get("rc.seasons"), _s.Get("rc.apps"), _s.Get("rc.goals") },
                Numeric = new[] { true, false, true, true, true },
            };
            for (int i = 0; i < Math.Min(5, list.Count); i++)
            {
                var p = list[i];
                table.Rows.Add(new[] { N(i + 1), Here(p) ? p.Name : p.Name + " " + _s.Get("rc.gone"), N(p.Seasons), N(p.Appearances), N(p.Goals) });
                if (Here(p)) table.HighlightRow ??= table.Rows.Count - 1;
            }
            section.Add(new Subheading { Text = _s.Format("rc.top", ("club", _d.Club ?? ""), ("seasons", N(_d.PastPlayers.Count + 1))), Key = "rc.top" });
            section.Add(table);
            for (int i = 1; i < Math.Min(25, list.Count); i++)
            {
                var p = list[i]; if (!Here(p)) continue;
                var above = list[i - 1]; int gap = above.Goals - p.Goals + 1; if (gap <= 0) continue;
                double per = p.Seasons > 0 ? (double)p.Goals / p.Seasons : 0;
                string when = per <= 0 ? "" : gap <= per * 0.6 ? _s.Get("rc.chase.soon") : _s.Format("rc.chase.seasons", ("count", N((int)Math.Max(1, Math.Ceiling(gap / per)))));
                section.Add(new Note { Text = _s.Format("rc.chase", ("who", p.Name), ("rank", N(i + 1)), ("target", above.Name), ("gap", N(gap))) + (when.Length > 0 ? " · " + when : "") });
                break;
            }
        }

        private void AddCareerTotals(ReportSection section)
        {
            var journal = _d.CareerJournal;
            var total = _d.Total;
            var facts = new Facts();
            facts.Items.Add((_s.Get("career.seasons"), _s.Format("mgr.seasons.value", ("count", N(journal.Count + 1)))));
            var clubs = journal.Select(j => j.Club).Append(_d.Club).Where(c => !string.IsNullOrWhiteSpace(c)).Distinct().ToList();
            facts.Items.Add((_s.Get("career.clubs"), _s.Format("mgr.clubs.value", ("count", N(clubs.Count)))));
            var known = journal.Where(j => j.Played.HasValue && j.Won.HasValue && j.Drawn.HasValue && j.Lost.HasValue).ToList();
            int played = known.Sum(j => j.Played.Value) + total.Played;
            int won = known.Sum(j => j.Won.Value) + total.Won;
            int drawn = known.Sum(j => j.Drawn.Value) + total.Drawn;
            int lost = known.Sum(j => j.Lost.Value) + total.Lost;
            facts.Items.Add((_s.Get("career.record"), _s.Format("career.record.value", ("played", N(played)), ("won", N(won)), ("drawn", N(drawn)), ("lost", N(lost)))));
            if (played > 0) facts.Items.Add((_s.Get("career.winrate"), N((int)Math.Round(won * 100.0 / played)) + "%"));
            var goalsKnown = journal.Where(j => j.GoalsFor.HasValue && j.GoalsAgainst.HasValue).ToList();
            facts.Items.Add((_s.Get("career.goals"), _s.Format("career.goals.value",
                ("for", N(goalsKnown.Sum(j => j.GoalsFor.Value) + total.GoalsFor)), ("against", N(goalsKnown.Sum(j => j.GoalsAgainst.Value) + total.GoalsAgainst)))));
            int leagueTitles = journal.Count(j => j.Champion) + (IsChampion ? 1 : 0);
            int trophies = journal.Sum(j => j.Titles?.Count ?? 0) + _d.ConfirmedTitles.Count;
            facts.Items.Add((_s.Get("career.trophies"), _s.Format("mgr.trophies.value", ("count", N(trophies)), ("league", N(leagueTitles)))));
            string ownZone = SeasonHistory.OwnZone(_d);
            int promotions = journal.Count(j => j.Zone == "up" && !j.Champion) + (ownZone == "up" && !IsChampion ? 1 : 0);
            int relegations = journal.Count(j => j.Zone == "down") + (ownZone == "down" ? 1 : 0);
            facts.Items.Add((_s.Get("career.updown"), _s.Format("career.updown.value", ("up", N(promotions)), ("down", N(relegations)))));
            int legends = journal.Sum(j => j.Legends ?? 0) + _d.EarnedBadges.Values.Count(t => t >= 3);
            int golds = journal.Sum(j => j.Golds ?? 0) + _d.EarnedBadges.Values.Count(t => t == 2);
            facts.Items.Add((_s.Get("career.medals"), _s.Format("career.medals.value", ("legend", N(legends)), ("gold", N(golds)))));
            int score = journal.Sum(j => j.BadgeScore ?? 0) + (_d.BadgeScore ?? 0);
            facts.Items.Add((_s.Get("mgr.badges"), _s.Format("mgr.badges.value", ("count", N(score)))));
            section.Add(new Subheading { Text = _s.Get("career.totals") });
            section.Add(facts);
            if (known.Count < journal.Count) section.Add(new Note { Text = _s.Get("career.totals.note") });
        }

        private static string Tone(string zone, bool champion) =>
            champion ? "champ" : zone == "up" ? "up" : zone == "down" ? "down"
            : zone != null && zone.StartsWith("europe", StringComparison.Ordinal) ? "europe" : "plain";

        private string ZoneOutcome(string zone, bool champion) =>
            champion ? _s.Get("careergraph.champion") : zone == "up" ? _s.Get("careergraph.up") : zone == "down" ? _s.Get("careergraph.down")
            : zone == "playoff" ? _s.Get("careergraph.playoff")
            : zone != null && zone.StartsWith("europe", StringComparison.Ordinal) ? _s.Get("careergraph.europe") : null;

        private void AddCareerTimeline(ReportSection section)
        {
            var timeline = new CareerTimeline
            {
                SeasonHeader = _s.Get("careergraph.season"), ClubHeader = _s.Get("careergraph.club"), PositionHeader = _s.Get("careergraph.position"),
                OutcomeHeader = _s.Get("careergraph.outcome"), MvpHeader = _s.Get("career.mvp"), KeywordsHeader = _s.Get("keyword.title"),
                NowLabel = _s.Get("careergraph.now"), MvpLabel = _s.Get("career.mvp"), ScoreLabel = _s.Get("career.score"), BestLabel = _s.Get("career.best"),
            };
            string Join(IEnumerable<string> items) => items == null ? null : string.Join(" ", items.Where(i => !string.IsNullOrWhiteSpace(i)));
            string BadgeName(string id) => id == null ? null : _s.Get("badge." + id);
            foreach (var j in _d.CareerJournal.TakeLast(20))
                timeline.Seasons.Add(new CareerSeasonCard(j.Season, j.Club, j.Division, j.Position is int p && p > 0 ? _s.Ordinal(p) : "-",
                    ZoneOutcome(j.Zone, j.Champion), Tone(j.Zone, j.Champion), j.Mvp,
                    j.Titles != null && j.Titles.Count > 0 ? string.Join(", ", j.Titles) : null, Join(j.Keywords),
                    j.BadgeScore is int score ? _s.Format("mgr.badges.value", ("count", N(score))) : null, BadgeName(j.BestBadge), false));
            SeasonAchievements();
            string zone = SeasonHistory.OwnZone(_d);
            timeline.Seasons.Add(new CareerSeasonCard(_d.Season ?? "?", _d.Club, _d.Division, _d.LeaguePosition is int place && place > 0 ? _s.Ordinal(place) : "-",
                ZoneOutcome(zone, IsChampion), Tone(zone, IsChampion), _d.PlayerOfTheSeason?.Name,
                _d.ConfirmedTitles.Count > 0 ? string.Join(", ", _d.ConfirmedTitles) : null, Join(SeasonKeywords()),
                _s.Format("mgr.badges.value", ("count", N(_d.BadgeScore ?? 0))), BadgeName(_d.BestBadge), true));
            section.Add(new Subheading { Text = _s.Get("career.timeline") });
            section.Add(timeline);
        }

        private void AddTrophyCabinet(ReportSection section)
        {
            var won = new List<(string Name, string Season)>();
            foreach (var j in _d.CareerJournal)
                foreach (var title in j.Titles ?? new List<string>()) won.Add((title, j.Season));
            foreach (var title in _d.ConfirmedTitles) won.Add((title, _d.Season ?? "?"));
            var shelf = new TrophyShelf
            {
                Title = _s.Format("career.cabinet", ("count", N(won.Count))),
                EmptyMessage = _s.Get("career.cabinet.none"),
                WinnerLabel = _s.Get("details.winner"),
            };
            foreach (var group in won.GroupBy(w => w.Name).OrderByDescending(g => g.Count()).ThenBy(g => g.Key, StringComparer.Ordinal))
            {
                shelf.Competitions.Add(group.Key);
                shelf.Notes[group.Key] = _s.Format("career.cabinet.note", ("count", N(group.Count())), ("seasons", string.Join(", ", group.Select(g => g.Season).Distinct())));
            }
            section.Add(shelf);
        }

        /// <summary>Every trophy of the career, one shelf per competition with a copy per win, and legend medals:
        /// a room for the whole career and, after a change of club, one room per club.</summary>
        private void AddTrophyRoom(ReportSection section)
        {
            var won = new List<(string Name, TrophyWin Win)>();
            foreach (var j in _d.CareerJournal)
                foreach (var title in j.Titles ?? new List<string>()) won.Add((title, new TrophyWin(j.Season ?? "?", j.Club)));
            foreach (var title in _d.ConfirmedTitles) won.Add((title, new TrophyWin(_d.Season ?? "?", _d.Club)));
            var medals = new List<(string Name, string Season)>();
            var (badges, _) = SeasonAchievements();
            foreach (var b in badges.Where(x => x.Tier == BadgeTier.Legend)) medals.Add((b.Name, _d.Season ?? "?"));
            foreach (var past in _d.PastSeasons.Where(p => p.BadgeTiers != null))
                foreach (var pair in past.BadgeTiers.Where(t => t.Value >= 3).OrderBy(t => t.Key, StringComparer.Ordinal))
                    medals.Add((_s.Get("badge." + pair.Key), past.Season ?? "?"));

            List<TrophyRoomShelf> Shelves(IEnumerable<(string Name, TrophyWin Win)> wins) =>
                wins.GroupBy(w => w.Name).OrderByDescending(g => g.Count()).ThenBy(g => g.Key, StringComparer.Ordinal)
                    .Select(g => new TrophyRoomShelf(g.Key, _d.Artwork?.TrophyOrDrawn(g.Key), g.Select(x => x.Win).ToList())).ToList();

            var room = new TrophyRoom
            {
                Title = _s.Get("room.title"),
                CountLabel = _s.Get("room.count"),
                EmptyMessage = _s.Get("room.empty"),
                MedalTitle = _s.Get("room.medals"),
                WinsLabel = _s.Get("room.wins"),
            };
            var clubs = _d.CareerJournal.Select(j => j.Club).Append(_d.Club).Where(c => !string.IsNullOrWhiteSpace(c)).Distinct().ToList();
            room.Rooms.Add(new TrophyRoomView(_s.Get("room.all"), clubs.Count > 1 ? _s.Get("room.career") : _d.Club ?? "",
                clubs.Count > 1 ? null : _d.Artwork?.Crest, won.Count, Shelves(won), medals));
            if (clubs.Count > 1)
                foreach (var club in clubs)
                {
                    var clubWins = won.Where(w => w.Win.Club == club).ToList();
                    bool current = club == _d.Club;
                    room.Rooms.Add(new TrophyRoomView(club, club, current ? _d.Artwork?.Crest : null, clubWins.Count, Shelves(clubWins),
                        current ? medals : new List<(string Name, string Season)>()));
                }
            section.Add(room);
        }

        private void AddBestSeasons(ReportSection section)
        {
            var seasons = _d.CareerJournal.Select(j => (j.Season, j.Club, Score: j.ManagerScore, Badges: j.BadgeScore)).ToList();
            if (_d.Total != null) seasons.Add((_d.Season ?? "?", _d.Club, (int?)Score.Total, _d.BadgeScore));
            var rated = seasons.Where(s => s.Score.HasValue).ToList();
            if (rated.Count < 2) return;
            var facts = new Facts();
            var best = rated.OrderByDescending(s => s.Score.Value).First();
            var worst = rated.OrderBy(s => s.Score.Value).First();
            string Line((string Season, string Club, int? Score, int? Badges) s) =>
                _s.Format("career.season.line", ("season", s.Season ?? "?"), ("club", s.Club ?? "?"),
                    ("grade", ManagerRating.Grade(s.Score ?? 0)), ("score", N(s.Score ?? 0)));
            facts.Items.Add((_s.Get("career.bestseason"), Line(best)));
            facts.Items.Add((_s.Get("career.worstseason"), Line(worst)));
            var richest = seasons.Where(s => s.Badges.HasValue).OrderByDescending(s => s.Badges.Value).FirstOrDefault();
            if (richest.Badges.HasValue)
                facts.Items.Add((_s.Get("career.mostbadges"), _s.Format("career.mostbadges.value", ("season", richest.Season ?? "?"),
                    ("club", richest.Club ?? "?"), ("count", N(richest.Badges.Value)))));
            section.Add(new Subheading { Text = _s.Get("career.highs") });
            section.Add(facts);
        }

        // ── Season replay ──────────────────────────────────────────────────

        private void AddSeasonReplay(ReportSection section)
        {
            var league = LeagueMatches();
            if (league.Count < 3) return;
            var positions = PositionsByRound(league);
            var replay = new SeasonReplay
            {
                Title = _s.Get("replay.title"), Play = _s.Get("replay.play"), Pause = _s.Get("replay.pause"), Restart = _s.Get("replay.restart"),
                Speed = _s.Get("replay.speed"), Round = _s.Get("replay.round"), Position = _s.Get("replay.position"), Points = _s.Get("replay.points"),
                Record = _s.Get("replay.record"), Home = _s.Get("replay.home"), Away = _s.Get("replay.away"), Intro = _s.Get("replay.intro"),
                Teams = _d.LeagueSize ?? 0,
            };
            int points = 0, winRun = 0, unbeaten = 0, bestMargin = league.Max(m => m.GoalsFor - m.GoalsAgainst);
            bool wasTop = false, wasBottom = false, bigWinShown = false;
            for (int i = 0; i < league.Count; i++)
            {
                var match = league[i];
                points += Points(match);
                winRun = match.Outcome == 'W' ? winRun + 1 : 0;
                unbeaten = match.Outcome == 'L' ? 0 : unbeaten + 1;
                var events = new List<string>();
                int? place = positions[i];
                if (place == 1 && !wasTop) { events.Add(_s.Get("replay.event.top")); wasTop = true; }
                if (place is int p && replay.Teams > 0 && p == replay.Teams && !wasBottom) { events.Add(_s.Get("replay.event.bottom")); wasBottom = true; }
                if (winRun is 5 or 7 or 10 or 15 or 20) events.Add(_s.Format("replay.event.winrun", ("count", N(winRun))));
                if (unbeaten is 10 or 15 or 20 or 30) events.Add(_s.Format("replay.event.unbeaten", ("count", N(unbeaten))));
                if (!bigWinShown && bestMargin >= 3 && match.GoalsFor - match.GoalsAgainst == bestMargin) { events.Add(_s.Get("replay.event.bigwin")); bigWinShown = true; }
                if (i == league.Count - 1 && _d.SeasonComplete) events.Add(_s.Get("replay.event.final"));
                replay.Matches.Add(new ReplayMatch(match.Date is DateTime day ? _s.Date(day) : "", match.Opponent ?? "?", match.Home,
                    $"{match.GoalsFor}-{match.GoalsAgainst}", match.Outcome, place, points, events));
            }
            section.Add(replay);
        }

        // ── Career card ────────────────────────────────────────────────────

        private CareerCard BuildCareerCard()
        {
            if (_d.Total == null) return null;
            var journal = _d.CareerJournal;
            var (_, now, _) = Levels();
            string zone = SeasonHistory.OwnZone(_d);
            var clubs = journal.Select(j => j.Club).Append(_d.Club).Where(c => !string.IsNullOrWhiteSpace(c)).Distinct().ToList();
            string first = journal.Count > 0 ? journal[0].Season : _d.Season;
            var card = new CareerCard
            {
                Button = _s.Get("career.share.button"),
                Heading = _s.Get("career.share.heading"),
                FileName = ReportFiles.BaseName(_d.Club, _d.Season, null) + "_career.png",
                Footer = _s.Format("share.footer", ("date", _s.Date(_d.Date))),
                Manager = _d.Details?.Manager?.Name ?? _s.Get("career.share.manager"),
                Subtitle = _s.Format("career.share.subtitle", ("seasons", N(journal.Count + 1)), ("clubs", N(clubs.Count)), ("from", first ?? "?"), ("to", _d.Season ?? "?")),
                Level = now.Level,
                LevelText = _s.Format("level.short", ("level", N(now.Level))),
                LevelTitle = LevelTitle(now.Level),
                Specialty = Specialty(),
                XpText = now.Max ? _s.Format("level.xp", ("xp", N(now.Xp))) : _s.Format("career.share.xp", ("xp", N(now.Xp)), ("next", N(now.NextLevel))),
                Progress = now.Progress,
                TrophyTitle = _s.Get("career.share.trophies"),
                PathTitle = _s.Get("career.share.path"),
                GraphTitle = _s.Get("career.share.graph"),
            };
            int leagueTitles = journal.Count(j => j.Champion) + (IsChampion ? 1 : 0);
            int trophies = journal.Sum(j => j.Titles?.Count ?? 0) + _d.ConfirmedTitles.Count;
            int promotions = journal.Count(j => j.Zone == "up" && !j.Champion) + (zone == "up" && !IsChampion ? 1 : 0);
            int wins = journal.Where(j => j.Won.HasValue).Sum(j => j.Won.Value) + _d.Total.Won;
            card.Figures.Add((_s.Get("career.share.trophycount"), N(trophies)));
            card.Figures.Add((_s.Get("career.share.titles"), N(leagueTitles)));
            card.Figures.Add((_s.Get("career.share.promotions"), N(promotions)));
            card.Figures.Add((_s.Get("career.share.wins"), N(wins)));
            foreach (var j in journal.TakeLast(15))
                card.Steps.Add((j.Season, j.Club, j.Position, j.Teams, Tone(j.Zone, j.Champion), j.Position is int p && p > 0 ? _s.Ordinal(p) : "-"));
            card.Steps.Add((_d.Season ?? "?", _d.Club, _d.LeaguePosition, _d.LeagueSize, Tone(zone, IsChampion),
                _d.LeaguePosition is int place && place > 0 ? _s.Ordinal(place) : "-"));
            card.Clubs.AddRange(clubs);
            var won = journal.SelectMany(j => j.Titles ?? new List<string>()).Concat(_d.ConfirmedTitles).ToList();
            foreach (var group in won.GroupBy(t => t).OrderByDescending(g => g.Count()).ThenBy(g => g.Key, StringComparer.Ordinal).Take(6))
                card.Trophies.Add(group.Count() > 1 ? $"{group.Key} ×{group.Count()}" : group.Key);
            int legends = journal.Sum(j => j.Legends ?? 0) + _d.EarnedBadges.Values.Count(t => t >= 3);
            int score = journal.Sum(j => j.BadgeScore ?? 0) + (_d.BadgeScore ?? 0);
            card.Highlights.Add((_s.Get("career.share.legends"), N(legends)));
            card.Highlights.Add((_s.Get("mgr.badges"), _s.Format("mgr.badges.value", ("count", N(score)))));
            var rated = journal.Where(j => j.ManagerScore.HasValue).Select(j => (j.Season, j.Club, Score: j.ManagerScore.Value)).ToList();
            rated.Add((_d.Season ?? "?", _d.Club, Score.Total));
            var best = rated.OrderByDescending(r => r.Score).First();
            card.Highlights.Add((_s.Get("career.bestseason"), _s.Format("career.season.line", ("season", best.Season ?? "?"), ("club", best.Club ?? "?"),
                ("grade", ManagerRating.Grade(best.Score)), ("score", N(best.Score)))));
            return card;
        }
    }
}
