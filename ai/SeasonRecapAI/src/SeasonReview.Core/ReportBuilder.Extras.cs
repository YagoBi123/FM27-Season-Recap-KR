using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // Last season against this one, the career graph, the club's hall of fame, head-to-head
    // records and the shareable season card. All from figures the report already has and the
    // history files of earlier reviews; nothing new is read from the game.
    internal sealed partial class ReportBuilder
    {
        /// <summary>This season next to the last recorded one, with the change and whether it is better.</summary>
        // tile-vs-v1 (jacob 12-12 업그레이드 찾기 ⑫, Fable pick 3): the cover numbers carry one small '작년 대비' line each, from the
        // same last-season snapshot as the 작년 vs 올해 table below. Same division only (a promoted side's points don't compare). Mid-season
        // only the points tile speaks, against last season after the same number of league games (PointsByMatch).
        private void TileNotes(ReportDocument doc)
        {
            doc.TileNotes.Clear();
            if (_d.PastSeasons.Count == 0 || doc.Tiles.Count != 4) return;
            var last = _d.PastSeasons[0];
            if (last.Season != FinanceHistory.PreviousSeason(_d.Season)) return;   // Fable FIX-4: a missing season file must not make an older one '작년'
            if (last.Division == null || _d.Division == null || last.Division != _d.Division) return;
            string Diff(int diff, bool lowerIsBetter = false, bool plainNumber = false)
            {
                if (diff == 0) return _s.Get("tile.vs.same");
                bool better = lowerIsBetter ? diff < 0 : diff > 0;
                return (better ? "▲ " : "▼ ") + (plainNumber ? N(Math.Abs(diff)) : (diff > 0 ? "+" : "−") + N(Math.Abs(diff)));
            }
            var notes = new[] { "", "", "", "" };
            if (_d.SeasonComplete)
            {
                var now = SeasonHistory.Snapshot(_d);
                if (last.Position is int lp && now.Position is int np) notes[0] = _s.Format("tile.vs.last", ("change", Diff(np - lp, lowerIsBetter: true, plainNumber: true)));
                notes[1] = _s.Format("tile.vs.last", ("change", Diff(now.Points - last.Points)));
                notes[2] = _s.Format("tile.vs.wins", ("change", Diff(now.Won - last.Won)));
                notes[3] = _s.Format("tile.vs.gd", ("change", Diff((now.GoalsFor - now.GoalsAgainst) - (last.GoalsFor - last.GoalsAgainst))));
            }
            else
            {
                int played = 0, points = 0;
                foreach (var m in _d.Matches)
                {
                    if (!m.League || m.Friendly || (m.Outcome != 'W' && m.Outcome != 'D' && m.Outcome != 'L')) continue;
                    played++; points += m.Outcome == 'W' ? 3 : m.Outcome == 'D' ? 1 : 0;
                }
                var before = last.PointsByMatch;
                if (played < 3 || before == null || before.Count < played) return;
                notes[1] = _s.Format("tile.vs.sametime", ("change", Diff(points - before[played - 1])));
            }
            if (notes.All(string.IsNullOrEmpty)) return;
            doc.TileNotes.AddRange(notes);
        }

        private void AddSeasonVersus(ReportSection section)
        {
            if (_d.Total == null || _d.PastSeasons.Count == 0) return;
            SeasonAchievements(); // fills the achievement score of the snapshot
            var last = _d.PastSeasons[0];
            var now = SeasonHistory.Snapshot(_d);
            string lastLabel = last.Season ?? "?", nowLabel = _d.Season ?? "?";
            section.Add(new Subheading { Text = _s.Format("versus.title", ("last", lastLabel), ("now", nowLabel)) });
            var table = new Table
            {
                Headers = new[] { _s.Get("versus.item"), lastLabel, nowLabel, _s.Get("versus.change") },
                Numeric = new[] { false, true, true, true },
            };
            void Row(string key, int? before, int? after, bool lowerIsBetter = false, Func<int, string> show = null)
            {
                if (before == null || after == null) return;
                show ??= value => N(value);
                int diff = after.Value - before.Value;
                string change;
                if (diff == 0) change = _s.Get("versus.same");
                else
                {
                    bool better = lowerIsBetter ? diff < 0 : diff > 0;
                    change = (better ? "▲ " : "▼ ") + (lowerIsBetter && key == "versus.position" ? N(Math.Abs(diff)) : (diff > 0 ? "+" : "−") + N(Math.Abs(diff)));
                }
                table.Rows.Add(new[] { _s.Get(key), show(before.Value), show(after.Value), change });
            }
            Row("versus.position", last.Position, now.Position, true, p => _s.Ordinal(p));
            Row("versus.points", last.Points, now.Points);
            Row("versus.won", last.Won, now.Won);
            Row("versus.lost", last.Lost, now.Lost, true);
            Row("versus.for", last.GoalsFor, now.GoalsFor);
            Row("versus.against", last.GoalsAgainst, now.GoalsAgainst, true);
            Row("versus.difference", last.GoalsFor - last.GoalsAgainst, now.GoalsFor - now.GoalsAgainst, false, v => (v > 0 ? "+" : "") + N(v));
            Row("versus.rating", last.ManagerScore, now.ManagerScore);
            Row("versus.badges", last.BadgeScore, now.BadgeScore);
            Row("versus.trophies", last.Titles?.Count, now.Titles?.Count ?? 0);
            Row("versus.topscorer", last.TopScorerGoals, now.TopScorerGoals);
            Row("versus.crowd", last.Attendance, now.Attendance);
            if (table.Rows.Count == 0) return;
            section.Add(table);
            if (last.Division != null && _d.Division != null && last.Division != _d.Division)
                section.Add(new Note { Text = _s.Format("versus.otherdivision", ("division", last.Division)) });
            if (!_d.SeasonComplete) section.Add(new Note { Text = _s.Get("versus.inprogress") });
        }

        /// <summary>Every recorded season of the manager's career on one line, club changes included.</summary>
        private void AddCareerGraph(ReportSection section)
        {
            if (_d.CareerJournal.Count == 0) return;
            bool champion = _d.Division != null && _d.ConfirmedTitles.Contains(_d.Division);
            var graph = new CareerGraph
            {
                Caption = _s.Get("careergraph.caption"),
                SeasonHeader = _s.Get("careergraph.season"),
                ClubHeader = _s.Get("careergraph.club"),
                DivisionHeader = _s.Get("careergraph.division"),
                PositionHeader = _s.Get("careergraph.position"),
                OutcomeHeader = _s.Get("careergraph.outcome"),
                NowLabel = _s.Get("careergraph.now"),
            };
            string Outcome(string zone, bool won, int titles)
            {
                var parts = new List<string>();
                if (won) parts.Add(_s.Get("careergraph.champion"));
                else if (zone == "up") parts.Add(_s.Get("careergraph.up"));
                else if (zone == "down") parts.Add(_s.Get("careergraph.down"));
                else if (zone == "playoff") parts.Add(_s.Get("careergraph.playoff"));
                else if (zone != null && zone.StartsWith("europe", StringComparison.Ordinal)) parts.Add(_s.Get("careergraph.europe"));
                int cups = titles - (won ? 1 : 0);
                if (cups > 0) parts.Add(_s.Format("careergraph.cups", ("count", N(cups))));
                return string.Join(" · ", parts);
            }
            foreach (var j in _d.CareerJournal.TakeLast(12))
                graph.Steps.Add(new CareerStep(j.Season, j.Club, j.Division, j.Position, j.Teams,
                    j.Position is int p && p > 0 ? _s.Ordinal(p) : "-", Outcome(j.Zone, j.Champion, j.Titles?.Count ?? 0), j.Zone, j.Champion, false));
            string ownZone = SeasonHistory.OwnZone(_d);
            graph.Steps.Add(new CareerStep(_d.Season ?? "?", _d.Club, _d.Division, _d.LeaguePosition, _d.LeagueSize,
                _d.LeaguePosition is int place && place > 0 ? _s.Ordinal(place) : "-", Outcome(ownZone, champion, _d.ConfirmedTitles.Count),
                ownZone, champion, true));
            section.Add(new Subheading { Text = _s.Get("careergraph.title") });
            section.Add(graph);
        }

        /// <summary>The club's legend-tier achievements of every recorded season, newest first.</summary>
        private void AddHallOfFame(ReportSection section)
        {
            var (badges, _) = SeasonAchievements();
            var entries = new List<(string Season, string Id, bool Now)>();
            foreach (var b in badges.Where(b => b.Tier == BadgeTier.Legend)) entries.Add((_d.Season ?? "?", b.Id, true));
            int gold = badges.Count(b => b.Tier == BadgeTier.Gold), seasons = 1;
            foreach (var past in _d.PastSeasons)
            {
                if (past.BadgeTiers == null) continue;
                seasons++;
                foreach (var (id, tier) in past.BadgeTiers.OrderBy(t => t.Key, StringComparer.Ordinal))
                {
                    if (tier >= 3) entries.Add((past.Season ?? "?", id, false));
                    else if (tier == 2) gold++;
                }
            }
            section.Add(new Subheading { Text = _s.Get("hall.title") });
            section.Add(new Paragraph { Text = _s.Format("hall.summary", ("legend", N(entries.Count)), ("gold", N(gold)), ("seasons", N(seasons))) });
            if (entries.Count == 0)
            {
                section.Add(new Note { Text = _s.Get("hall.none") });
                return;
            }
            var table = new Table
            {
                Headers = new[] { _s.Get("hall.season"), _s.Get("hall.badge"), _s.Get("hall.category"), _s.Get("hall.how") },
                Numeric = new[] { false, false, false, false },
                WrapText = true,
            };
            foreach (var entry in entries.Take(30))
            {
                table.Rows.Add(new[]
                {
                    entry.Now ? _s.Format("history.current", ("season", entry.Season)) : entry.Season,
                    _s.Get("badge." + entry.Id), _s.Get("badge.cat." + CategoryOf(entry.Id)), _s.Get("badge." + entry.Id + ".how"),
                });
                if (entry.Now) table.HighlightRow = table.Rows.Count - 1;
            }
            section.Add(table);
        }

        /// <summary>Head-to-head records over every recorded season: the most played opponents, the nemesis and the favourite victim.</summary>
        private void AddRivals(ReportSection section)
        {
            var records = new Dictionary<string, int[]>(StringComparer.Ordinal);
            void Merge(Dictionary<string, int[]> source)
            {
                if (source == null) return;
                foreach (var (team, row) in source)
                {
                    if (string.IsNullOrWhiteSpace(team) || row == null || row.Length < 6) continue;
                    if (!records.TryGetValue(team, out var sum)) records[team] = sum = new int[6];
                    for (int i = 0; i < 6; i++) sum[i] += row[i];
                }
            }
            Merge(SeasonHistory.OpponentRecords(_d.Matches));
            int seasons = 1;
            foreach (var past in _d.PastSeasons.Where(p => p.Opponents != null))
            {
                Merge(past.Opponents);
                seasons++;
            }
            if (records.Count == 0) return;
            section.Add(new Subheading { Text = _s.Get("rivals.title") });
            int minimum = seasons > 1 ? 3 : 2;
            double Ppg(int[] r) => (r[1] * 3 + r[2]) / (double)Math.Max(1, r[0]);
            string Line(KeyValuePair<string, int[]> pair) => _s.Format("rivals.line", ("team", pair.Key), ("played", N(pair.Value[0])),
                ("won", N(pair.Value[1])), ("drawn", N(pair.Value[2])), ("lost", N(pair.Value[3])),
                ("for", N(pair.Value[4])), ("against", N(pair.Value[5])));
            var regular = records.Where(x => x.Value[0] >= minimum).ToList();
            var facts = new Facts();
            var nemesis = regular.Where(x => x.Value[3] > 0).OrderBy(x => Ppg(x.Value)).ThenByDescending(x => x.Value[3]).FirstOrDefault();
            if (nemesis.Key != null) facts.Items.Add((_s.Get("rivals.nemesis"), Line(nemesis)));
            var victim = regular.Where(x => x.Value[1] > 0 && x.Key != nemesis.Key).OrderByDescending(x => Ppg(x.Value)).ThenByDescending(x => x.Value[1]).FirstOrDefault();
            if (victim.Key != null) facts.Items.Add((_s.Get("rivals.victim"), Line(victim)));
            var goals = records.OrderByDescending(x => x.Value[4]).FirstOrDefault();
            if (goals.Key != null && goals.Value[4] > 0)
                facts.Items.Add((_s.Get("rivals.goals"), _s.Format("rivals.goals.value", ("team", goals.Key), ("goals", N(goals.Value[4])), ("played", N(goals.Value[0])))));
            if (facts.Items.Count > 0) section.Add(facts);

            var table = new Table
            {
                Headers = new[] { _s.Get("rivals.team"), _s.Get("rivals.played"), _s.Get("rivals.record"), _s.Get("rivals.score"), _s.Get("rivals.winrate") },
                Numeric = new[] { false, true, true, true, true },
            };
            var shown = records.OrderByDescending(x => x.Value[0]).ThenByDescending(x => Ppg(x.Value)).ThenBy(x => x.Key, StringComparer.Ordinal).Take(10).ToList();
            foreach (var pair in shown)
            {
                var rec = pair.Value;
                table.Rows.Add(new[] { pair.Key, N(rec[0]), $"{rec[1]}-{rec[2]}-{rec[3]}", $"{rec[4]}-{rec[5]}", N((int)Math.Round(rec[1] * 100.0 / Math.Max(1, rec[0]))) + "%" });
                uint? teamId = _d.TeamIds.TryGetValue(pair.Key, out var known) ? (uint?)known : null;
                if (teamId != null) table.IllustrateLastRow(0, _d.Artwork?.ClubLogo(teamId));
            }
            section.Add(table);
            section.Add(new Note { Text = _s.Format("rivals.note", ("seasons", N(seasons))) });
        }

        /// <summary>The figures of the shareable card of the browser page.</summary>
        private ShareCard BuildShareCard()
        {
            if (_d.Total == null) return null;
            var (badges, _) = SeasonAchievements();
            bool champion = _d.Division != null && _d.ConfirmedTitles.Contains(_d.Division);
            string zone = SeasonHistory.OwnZone(_d);
            string finish = _d.LeaguePosition is int place && place > 0 ? _s.Ordinal(place) : null;
            var card = new ShareCard
            {
                Button = _s.Get("share.button"),
                Heading = _s.Format("share.heading", ("season", _d.Season ?? "?")),
                Save = _s.Get("share.save"),
                Close = _s.Get("share.close"),
                Hint = _s.Get("share.hint"),
                FileName = ReportFiles.BaseName(_d.Club, _d.Season, null) + "_card.png",
                Footer = _s.Format("share.footer", ("date", _s.Date(_d.Date))),
                Club = _d.Club ?? "?",
                Season = _d.Season,
                Division = _d.Division,
                Position = finish,
                OutcomeKey = champion ? "champion" : zone,
                BadgeTitle = _s.Get("share.badges"),
                ChartTitle = _s.Get("share.chart"),
                TrophyTitle = _s.Get("share.trophies"),
                Teams = _d.LeagueSize ?? 0,
            };
            card.Outcome = champion ? _s.Get("share.zone.champion")
                : zone != null && _s.Has("share.zone." + zone) ? _s.Get("share.zone." + zone) : null;
            card.Figures.Add((_s.Get("tile.points"), N(_d.PointsFromTable ?? _d.Total.Points)));
            card.Figures.Add((_s.Get("tile.record"), $"{_d.Total.Won}-{_d.Total.Drawn}-{_d.Total.Lost}"));
            card.Figures.Add((_s.Get("tile.goals"), $"{_d.Total.GoalsFor}-{_d.Total.GoalsAgainst}"));
            card.Figures.Add((_s.Get("share.grade"), _s.Format("share.grade.value", ("grade", Score.Grade), ("score", N(Score.Total)))));
            card.Keywords.AddRange(SeasonKeywords());
            card.Trophies.AddRange(_d.ConfirmedTitles);

            var squad = _d.Squad.Where(p => p.Appearances > 0).ToList();
            if (_d.PlayerOfTheSeason is { } mvp)
                card.Players.Add((_s.Get("share.mvp"), mvp.Name, _s.Format("share.mvp.value", ("rating", Rating(mvp)), ("apps", N(mvp.Appearances)))));
            var scorer = squad.Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).ThenBy(p => p.Appearances).ThenBy(p => p.Name, StringComparer.Ordinal).FirstOrDefault();
            if (scorer != null) card.Players.Add((_s.Get("share.scorer"), scorer.Name, _s.Format("share.scorer.value", ("goals", N(scorer.Goals)), ("apps", N(scorer.Appearances)))));
            var creator = squad.Where(p => p.Assists > 0).OrderByDescending(p => p.Assists).ThenBy(p => p.Appearances).ThenBy(p => p.Name, StringComparer.Ordinal).FirstOrDefault();
            if (creator != null) card.Players.Add((_s.Get("share.creator"), creator.Name, _s.Format("share.creator.value", ("assists", N(creator.Assists)), ("apps", N(creator.Appearances)))));
            var regular = squad.OrderByDescending(p => p.Appearances).FirstOrDefault();
            if (regular != null) card.Players.Add((_s.Get("share.apps"), regular.Name, _s.Format("share.apps.value", ("apps", N(regular.Appearances)))));

            if (_d.LongestWinningRun > 0) card.Moments.Add((_s.Get("share.winrun"), _s.Count(_d.LongestWinningRun, "match")));
            if (_d.LongestUnbeatenRun > 0) card.Moments.Add((_s.Get("share.unbeaten"), _s.Count(_d.LongestUnbeatenRun, "match")));
            if (_d.BiggestWin is { } win)
                card.Moments.Add((_s.Get("share.bigwin"), $"{win.GoalsFor}-{win.GoalsAgainst} {win.Opponent}".Trim()));
            int cleanSheets = LeagueMatches().Count(m => m.GoalsAgainst == 0);
            card.Moments.Add((_s.Get("share.cleansheets"), N(cleanSheets)));

            int points = badges.Sum(b => b.Points);
            card.BadgeScore = _s.Format("share.badges.score", ("points", N(points)));
            card.BadgeRank = _s.Format("share.badges.rank", ("count", N(badges.Count)), ("rank", _s.Get("badge.rank." + RankLevelOf(points))));
            foreach (var b in badges) card.TierCounts[Math.Max(0, Math.Min(3, (int)b.Tier))]++;
            foreach (var b in badges.OrderByDescending(b => (int)b.Tier).ThenByDescending(b => b.Points).Take(3))
                card.TopBadges.Add((b.Name + " · " + b.Detail, (int)b.Tier));
            if (_d.Matches.Count > 0) card.Positions.AddRange(PositionsByRound(LeagueMatches()));
            return card;
        }
    }
}
