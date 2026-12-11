using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // recap-glory-v1 (jacob 12-12 "다 잘쓰니까 더 업글할방법찾아바", picked 1~4): what makes the season worth sharing, on the cover
    // right under the trophy row, so the panel, 결산만 and the HTML report all show it:
    //   ① 우승 순간 — the match each trophy was decided in (cup final, the league game that put us out of reach),
    //   ② 시즌 도장 — up to three rare feats as stamps (the matching #hashtags are then left out of the keywords),
    //   ③ 커리어 속 이 시즌 — this season's rank among all my seasons + club records broken,
    //   ④ 커리어 진열장 — the cover's trophy-room teaser marks this season's trophies NEW and shows them first.
    // Only data the report already has (matches, standings, journal, past seasons); nothing new is read from the game.
    internal sealed partial class ReportBuilder
    {
        /// <summary>Keyword ids that a stamp already says (so the cover keywords don't repeat it).</summary>
        private readonly HashSet<string> _stampedKeywords = new(StringComparer.Ordinal);
        /// <summary>'우승 순간' was shown (the cover headlines then leave out the cup final).</summary>
        private bool _titleMoments;

        private void AddGlory(ReportSection section)
        {
            try { AddSeasonStamps(section); } catch (Exception) { _stampedKeywords.Clear(); }
            try { AddTitleMoments(section); } catch (Exception) { /* optional extra */ }
            try { AddCareerPlace(section); } catch (Exception) { /* optional extra */ }
        }

        private List<string> SeasonTitles()
        {
            var supplemental = SeasonDetails.Rows(_d.Details?.Competitions).Where(c => c.WonTitle).Select(c => c.Name);
            return _d.ConfirmedTitles.Concat(supplemental).Where(n => !string.IsNullOrWhiteSpace(n))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .OrderByDescending(n => string.Equals(n, _d.Division, StringComparison.OrdinalIgnoreCase)).ToList();
        }

        // ── ② stamps ──────────────────────────────────────────────────────

        internal static List<(string Id, string Key, int Count)> StampsFor(int titles, bool leagueTitle, bool complete, int played, int lost,
            int points, bool promoted, bool firstTrophy, int records)
        {
            var list = new List<(string Id, string Key, int Count)>();
            if (titles >= 4) list.Add(("titles", "stamp.titles.many", titles));
            else if (titles == 3) list.Add(("titles", "stamp.titles.treble", 3));
            else if (titles == 2) list.Add(("titles", "stamp.titles.double", 2));
            else if (titles == 1) list.Add(("titles", leagueTitle ? "stamp.titles.league" : "stamp.titles.cup", 1));
            if (played >= 10 && lost == 0) list.Add(("unbeaten", complete ? (leagueTitle ? "stamp.invincible" : "stamp.unbeaten") : "stamp.unbeaten.now", played));
            else if (played >= 15 && lost == 1) list.Add(("onelost", complete ? "stamp.onelost" : "stamp.onelost.now", played));
            if (promoted && complete) list.Add(("promotion", "stamp.promotion", 0));
            if (firstTrophy) list.Add(("first", "stamp.first", 0));
            if (points >= 100) list.Add(("hundred", "stamp.hundred", points));
            if (records >= 3) list.Add(("records", "stamp.records", records));
            // The title stamp leads; a first trophy means more than the 4th stamp.
            return list.Take(3).ToList();
        }

        private void AddSeasonStamps(ReportSection section)
        {
            var titles = SeasonTitles();
            bool leagueTitle = _d.Division != null && titles.Contains(_d.Division, StringComparer.OrdinalIgnoreCase);
            var journal = _d.CareerJournal ?? new List<JournalEntry>();
            bool first = titles.Count > 0 && journal.Count > 0 && journal.All(j => (j.Titles?.Count ?? 0) == 0);
            var total = _d.Total;
            int played = total?.Played ?? 0, lost = total?.Lost ?? 0, points = _d.PointsFromTable ?? total?.Points ?? 0;
            bool promoted = SeasonHistory.OwnZone(_d) == "up";
            int records = 0;
            try { records = ClubRecords().Count; } catch (Exception) { /* records are an extra */ }
            var stamps = StampsFor(titles.Count, leagueTitle, _d.SeasonComplete, played, lost, points, promoted, first, records);
            if (stamps.Count == 0) return;
            var block = new Keywords { Title = _s.Get("stamp.title"), Style = "stamp" };
            foreach (var st in stamps)
            {
                block.Items.Add(_s.Format(st.Key, ("count", N(st.Count)), ("cup", titles.FirstOrDefault() ?? "")));
                switch (st.Id)
                {
                    case "titles": foreach (var k in new[] { "treble", "double", "champion", "cupwinner" }) _stampedKeywords.Add(k); break;
                    case "unbeaten": _stampedKeywords.Add("invincible"); _stampedKeywords.Add("unbeaten"); break;
                    case "promotion": _stampedKeywords.Add("promotion"); break;
                }
            }
            section.Add(block);
        }

        // ── ① title moments ──────────────────────────────────────────────

        /// <summary>
        /// The league game after which nobody could catch us any more. With the final table: the first game after which our
        /// points beat every other team's final points. Before the season ends (title already confirmed): the latest league game,
        /// with the games still to play when the table makes it sure. Returns the game and the league games left after it.
        /// </summary>
        internal static (MatchResult Game, int Left)? LeagueDecider(IReadOnlyList<MatchResult> league,
            IReadOnlyList<(string Team, int? Position, LeagueRecord Record, int? Points)> table, string club, bool complete)
        {
            var games = league.Where(m => m.Date != null).OrderBy(m => m.Date).ToList();
            var others = table.Where(r => !string.Equals(r.Team, club, StringComparison.Ordinal) && r.Points != null).ToList();
            if (games.Count < 5 || others.Count < 2) return null;
            int teams = table.Count, rounds = 2 * (teams - 1);
            if (complete)
            {
                int best = others.Max(r => r.Points.Value), pts = 0;
                for (int i = 0; i < games.Count; i++)
                {
                    var g = games[i];
                    pts += g.Outcome == 'W' ? 3 : g.Outcome == 'D' ? 1 : 0;
                    if (pts > best) return (g, games.Count - 1 - i);
                }
                return null;
            }
            // Not over yet: everyone's best possible finish (each team plays 'rounds' league games).
            if (others.Any(r => r.Record == null || r.Record.Played > rounds)) return null;
            var me = table.FirstOrDefault(r => string.Equals(r.Team, club, StringComparison.Ordinal));
            if (me.Points == null) return null;
            int ceiling = others.Max(r => r.Points.Value + 3 * (rounds - r.Record.Played));
            if (me.Points.Value <= ceiling) return null;
            return (games[^1], Math.Max(0, rounds - games.Count));
        }

        private void AddTitleMoments(ReportSection section)
        {
            var titles = SeasonTitles();
            if (titles.Count == 0) return;
            var facts = new Facts();
            string Line(MatchResult m)
            {
                string score = $"{m.GoalsFor}-{m.GoalsAgainst}" + (m.PenaltyWin ? " " + _s.Get("glory.pens") : "");
                return _s.Format("glory.match", ("date", _s.Date(m.Date)), ("side", _s.Get(m.Home ? "front.home" : "front.away")),
                    ("opponent", m.Opponent ?? "?"), ("score", score));
            }
            foreach (var name in titles.Take(6))
            {
                string value = null;
                if (string.Equals(name, _d.Division, StringComparison.OrdinalIgnoreCase))
                {
                    var decider = LeagueDecider(LeagueMatches(), _d.Standings, _d.Club, _d.SeasonComplete);
                    if (decider is { } d)
                        value = _s.Format(d.Left > 0 ? "glory.league.left" : "glory.league.last", ("left", N(d.Left))) + " · " + Line(d.Game);
                }
                else
                {
                    var cup = _d.Cups.FirstOrDefault(c => string.Equals(c.Competition, name, StringComparison.OrdinalIgnoreCase));
                    var final = cup?.LastMatch;
                    if (final != null && (final.Outcome == 'W' || final.PenaltyWin || (final.SecondLeg && final.AggregateFor > final.AggregateAgainst)))
                        value = (string.IsNullOrWhiteSpace(final.Stage) ? _s.Get("glory.final") : final.Stage) + " · " + Line(final);
                }
                facts.Items.Add((name, value ?? _s.Get("glory.won")));
            }
            if (facts.Items.All(i => i.Value == _s.Get("glory.won"))) return;   // nothing more than the trophy row already says
            section.Add(new Subheading { Text = _s.Get("glory.title"), Key = "glory.title" });
            section.Add(facts);
            _titleMoments = true;
        }

        // ── ③ + ④ this season inside the career ─────────────────────────

        internal static int? SeasonRank(double nowPpg, IEnumerable<double> pastPpg) =>
            pastPpg == null ? null : 1 + pastPpg.Count(p => p > nowPpg + 1e-9);

        private void AddCareerPlace(ReportSection section)
        {
            var facts = new Facts();
            // ④ the career shelf is the cover's trophy-room teaser (AddCoverTeasers): its NEW marks are added there.
            // ③ the season among all my seasons (points per league game, so a 46- and a 38-game league compare).
            var past = _d.PastSeasons.Where(p => p.Played >= 10).ToList();
            var total = _d.Total;
            if (past.Count > 0 && total != null && total.Played >= 10)
            {
                double ppg = (_d.PointsFromTable ?? total.Points) / (double)total.Played;
                int rank = SeasonRank(ppg, past.Select(p => p.Points / (double)p.Played)) ?? 1;
                facts.Items.Add((_s.Get("glory.rank"), _s.Format(rank == 1 ? "glory.rank.best" : "glory.rank.value",
                    ("seasons", N(past.Count + 1)), ("rank", N(rank)), ("ppg", Decimal2(ppg)))));
                var records = ClubRecords();
                if (records.Count > 0)
                    facts.Items.Add((_s.Get("glory.records"), _s.Format("glory.records.value", ("count", N(records.Count)),
                        ("list", string.Join(", ", records.Take(3).Select(r => _s.Get(r.Key) + " " + r.Now))))));
            }
            if (facts.Items.Count == 0) return;
            section.Add(new Subheading { Text = _s.Get("glory.career"), Key = "glory.career" });
            section.Add(facts);
        }

        private string Decimal2(double value) =>
            value.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture).Replace(".", _s.Get("format.decimal"));
    }
}
