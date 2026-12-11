using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // Three fun pieces from figures the report already has: the season MVP vote (a score from
    // rating, goals, assists and games, not real votes), the sweetest win and the most painful
    // defeat, and the away "conquest" map of league grounds won at. Nothing new is read from the game.
    internal sealed partial class ReportBuilder
    {
        // ── MVP vote ───────────────────────────────────────────────────────

        private void AddMvpVote(ReportSection section)
        {
            int minimum = Math.Max(5, _d.PlayerOfTheSeasonMinimum);
            double Score(PlayerSeason p) => Math.Max(0.5, (p.AverageRating - 6.0) * 10 + p.Goals * 0.5 + p.Assists * 0.35 + p.Appearances * 0.05);
            var pool = _d.Squad.Where(p => !p.LoanedOut && p.AverageRating > 0 && p.Appearances >= minimum)
                .OrderByDescending(Score).ThenBy(p => p.Name, StringComparer.Ordinal).ToList();
            if (pool.Count < 3) return;
            var picked = pool.Take(3).ToList();
            // The game's own player of the season always stands, and wins.
            if (_d.PlayerOfTheSeason is { } pots)
            {
                var own = pool.FirstOrDefault(p => SamePlayer(p.PersonId, p.Name, pots.PersonId, pots.Name));
                if (own != null)
                {
                    picked.Remove(own);
                    picked.Insert(0, own);
                    if (picked.Count > 3) picked.RemoveAt(3);
                }
            }
            var weights = picked.Select(p => Math.Pow(Score(p), 2)).ToList();
            if (weights[0] < weights.Skip(1).Max()) weights[0] = weights.Skip(1).Max() * 1.08;
            double total = weights.Sum();
            var shares = weights.Select(w => (int)Math.Round(w / total * 100)).ToList();
            shares[0] += 100 - shares.Sum();

            var vote = new MvpVote
            {
                Title = _s.Get("mvpvote.title"),
                Reveal = _s.Get("mvpvote.reveal"),
                Note = _s.Get("mvpvote.note"),
                WinnerLabel = _s.Get("mvpvote.winner"),
            };
            for (int i = 0; i < picked.Count; i++)
            {
                var p = picked[i];
                string line = _s.Format("mvpvote.line", ("rating", Rating(p)), ("goals", N(p.Goals)), ("assists", N(p.Assists)), ("apps", N(p.Appearances)));
                vote.Candidates.Add(new MvpCandidate(p.Name, p.Position ?? "", line, shares[i], i == 0, _d.Artwork?.Face(p.PersonId)));
            }
            section.Add(new Subheading { Text = vote.Title, Key = "mvpvote.title" });
            section.Add(vote);
        }

        // ── Sweetest win, most painful defeat ──────────────────────────────

        private void AddBigMatches(ReportSection section)
        {
            var games = _d.Matches.Where(m => !m.Friendly).OrderBy(m => m.Date ?? DateTime.MaxValue).ToList();
            if (games.Count < 5) return;
            int teams = _d.LeagueSize ?? _d.Standings.Count;
            int? Place(string team) => team == null ? null
                : _d.Standings.FirstOrDefault(row => string.Equals(row.Team, team, StringComparison.OrdinalIgnoreCase)).Position;
            string Meta(MatchResult m) => string.Join(" · ", new[]
            {
                m.Date is DateTime day ? _s.Date(day) : null,
                m.Competition,
                _s.Get(m.Home ? "fortress.home" : "fortress.away"),
            }.Where(x => !string.IsNullOrEmpty(x)));
            bool LostBefore(MatchResult m) => games.TakeWhile(x => x != m)
                .Any(x => x.Outcome == 'L' && string.Equals(x.Opponent, m.Opponent, StringComparison.OrdinalIgnoreCase));

            var cards = new BigMatches();
            var best = games.Where(m => m.Outcome == 'W' || m.PenaltyWin)
                .Select(m =>
                {
                    int margin = m.GoalsFor - m.GoalsAgainst;
                    int? at = Place(m.Opponent);
                    bool strong = at is int sp && sp <= 4 && teams >= 8;
                    bool revenge = LostBefore(m);
                    double score = margin * 3 + m.GoalsFor + (strong ? 5 : 0) + (revenge ? 3 : 0) + (m.PenaltyWin ? 3 : 0) + (m.League ? 0 : 1);
                    return (Match: m, Score: score, Margin: margin, At: at, Strong: strong, Revenge: revenge);
                })
                .OrderByDescending(x => x.Score).FirstOrDefault();
            if (best.Match != null)
            {
                var reasons = new List<string>();
                if (best.Margin >= 3) reasons.Add(_s.Format("bigmatch.why.margin", ("count", N(best.Margin))));
                if (best.Match.GoalsFor >= 4) reasons.Add(_s.Format("bigmatch.why.goals", ("count", N(best.Match.GoalsFor))));
                if (best.Strong) reasons.Add(_s.Format("bigmatch.why.strong", ("position", _s.Ordinal(best.At.Value))));
                if (best.Revenge) reasons.Add(_s.Get("bigmatch.why.revenge"));
                if (best.Match.PenaltyWin) reasons.Add(_s.Get("bigmatch.why.penwin"));
                if (!best.Match.League && !string.IsNullOrEmpty(best.Match.Competition)) reasons.Add(best.Match.Competition);
                cards.Matches.Add(new BigMatch(true, _s.Get("bigmatch.best"), best.Match.Opponent ?? "?",
                    best.Match.GoalsFor + "-" + best.Match.GoalsAgainst, Meta(best.Match), reasons));
            }
            var worst = games.Where(m => m.Outcome == 'L' || m.PenaltyLoss)
                .Select(m =>
                {
                    int margin = m.GoalsAgainst - m.GoalsFor;
                    int? at = Place(m.Opponent);
                    bool weak = at is int wp && teams >= 8 && wp > teams - 4;
                    double score = margin * 3 + m.GoalsAgainst + (weak ? 5 : 0) + (m.PenaltyLoss ? 3 : 0) + (m.Home ? 1 : 0);
                    return (Match: m, Score: score, Margin: margin, At: at, Weak: weak);
                })
                .OrderByDescending(x => x.Score).FirstOrDefault();
            if (worst.Match != null)
            {
                var reasons = new List<string>();
                if (worst.Margin >= 3) reasons.Add(_s.Format("bigmatch.why.thrashed", ("count", N(worst.Margin))));
                if (worst.Weak) reasons.Add(_s.Format("bigmatch.why.weak", ("position", _s.Ordinal(worst.At.Value))));
                if (worst.Match.PenaltyLoss) reasons.Add(_s.Get("bigmatch.why.penloss"));
                if (worst.Match.Home) reasons.Add(_s.Get("bigmatch.why.athome"));
                if (!worst.Match.League && !string.IsNullOrEmpty(worst.Match.Competition)) reasons.Add(worst.Match.Competition);
                cards.Matches.Add(new BigMatch(false, _s.Get("bigmatch.worst"), worst.Match.Opponent ?? "?",
                    worst.Match.GoalsFor + "-" + worst.Match.GoalsAgainst, Meta(worst.Match), reasons));
            }
            // motta-flow-v1 (jacob 12-11, from MOTTA's recap): the game with the most goals, when it is not one of the two above.
            var fest = games.Where(m => m != best.Match && m != worst.Match && m.GoalsFor + m.GoalsAgainst >= 5)
                .OrderByDescending(m => m.GoalsFor + m.GoalsAgainst).ThenByDescending(m => m.GoalsFor).ThenBy(m => m.Date ?? DateTime.MaxValue)
                .FirstOrDefault();
            if (fest != null)
            {
                var reasons = new List<string> { _s.Format("bigmatch.why.total", ("count", N(fest.GoalsFor + fest.GoalsAgainst))) };
                if (fest.Outcome == 'D') reasons.Add(_s.Get("bigmatch.why.draw"));
                if (!fest.League && !string.IsNullOrEmpty(fest.Competition)) reasons.Add(fest.Competition);
                cards.Matches.Add(new BigMatch(fest.Outcome == 'W', _s.Get("bigmatch.fest"), fest.Opponent ?? "?",
                    fest.GoalsFor + "-" + fest.GoalsAgainst, Meta(fest), reasons, "goals"));
            }
            _bigPicks.Clear();
            foreach (var m in new[] { best.Match, worst.Match, fest }) if (m != null) _bigPicks.Add(m);
            if (cards.Matches.Count == 0) return;
            section.Add(new Subheading { Text = _s.Get("bigmatch.title"), Key = "bigmatch.title" });
            section.Add(cards);
        }

        /// <summary>The games the big-match cards picked: the season flow marks them.</summary>
        private readonly List<MatchResult> _bigPicks = new();

        // ── Season flow: every game as a W/D/L chip, month by month ───────

        /// <summary>
        /// motta-flow-v1 (jacob 12-11 "전부 넣기", from MOTTA's recap): the season game by game, one row a month, each chip a
        /// result (league and cups; cups carry a small mark). The browser lets the reader pick their own match of the season.
        /// </summary>
        private void AddSeasonFlow(ReportSection section)
        {
            var games = _d.Matches.Where(m => !m.Friendly && m.Date != null).OrderBy(m => m.Date.Value).ToList();
            if (games.Count < 3) return;
            var flow = new SeasonFlow
            {
                Legend = _s.Get("flow.legend"),
                PickTitle = _s.Get("flow.pick.title"),
                PickHint = _s.Get("flow.pick.hint"),
                PickClear = _s.Get("flow.pick.clear"),
                CupMark = _s.Get("flow.cup"),
                StoreKey = "seasonrecap.pick." + (_d.Club ?? "club") + "." + (_d.Season ?? "season"),
            };
            int index = 0;
            foreach (var month in games.GroupBy(m => new DateTime(m.Date.Value.Year, m.Date.Value.Month, 1)))
            {
                var list = new List<FlowGame>();
                int points = 0, league = 0;
                foreach (var m in month)
                {
                    index++;
                    if (m.League) { league++; points += m.Outcome == 'W' ? 3 : m.Outcome == 'D' ? 1 : 0; }
                    string meta = string.Join(" · ", new[]
                    {
                        _s.Date(m.Date.Value), m.Competition, _s.Get(m.Home ? "fortress.home" : "fortress.away"),
                    }.Where(x => !string.IsNullOrEmpty(x)));
                    list.Add(new FlowGame("g" + index, m.Outcome, m.GoalsFor + "-" + m.GoalsAgainst, m.Opponent ?? "?", meta, !m.League, _bigPicks.Contains(m)));
                }
                string summary = league > 0
                    ? _s.Format("flow.month", ("games", _s.Count(league, "leaguematch")), ("points", _s.Count(points, "point")))
                    : _s.Format("flow.month.cups", ("games", _s.Count(list.Count, "match")));
                flow.Months.Add(new FlowMonth(_s.Month(month.Key.Month), summary, list));
            }
            section.Add(new Subheading { Text = _s.Get("flow.title"), Key = "flow.title" });
            section.Add(flow);
        }

        // ── Away conquest ──────────────────────────────────────────────────

        private void AddAwayConquest(ReportSection section)
        {
            var away = LeagueMatches().Where(m => !m.Home).ToList();
            if (away.Count < 5) return;
            var opponents = _d.Standings.Count >= 4
                ? _d.Standings.Select(row => row.Team).Where(team => !string.IsNullOrEmpty(team) && !string.Equals(team, _d.Club, StringComparison.OrdinalIgnoreCase)).ToList()
                : LeagueMatches().Select(m => m.Opponent).Where(team => !string.IsNullOrEmpty(team)).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
            if (opponents.Count < 3) return;
            var conquest = new AwayConquest { Title = _s.Get("conquest.title"), Legend = _s.Get("conquest.legend"), Total = opponents.Count };
            foreach (var team in opponents)
            {
                var there = away.Where(m => string.Equals(m.Opponent, team, StringComparison.OrdinalIgnoreCase)).ToList();
                var shown = there.OrderBy(m => m.Outcome == 'W' ? 0 : m.Outcome == 'D' ? 1 : 2).FirstOrDefault();
                char state = shown == null ? '-' : shown.Outcome;
                conquest.Flags.Add(new ConquestFlag(team, state, shown == null ? "" : shown.GoalsFor + "-" + shown.GoalsAgainst));
            }
            conquest.Flags.Sort((a, b) => Rank(a.State).CompareTo(Rank(b.State)));
            static int Rank(char state) => state switch { 'W' => 0, 'D' => 1, 'L' => 2, _ => 3 };
            conquest.Conquered = conquest.Flags.Count(f => f.State == 'W');
            double ratio = conquest.Conquered / (double)conquest.Total;
            int grade = ratio >= 0.7 ? 4 : ratio >= 0.5 ? 3 : ratio >= 0.3 ? 2 : ratio > 0 ? 1 : 0;
            conquest.Grade = _s.Get("conquest.grade." + grade);
            conquest.Summary = _s.Format("conquest.summary", ("won", N(away.Count(m => m.Outcome == 'W'))), ("drawn", N(away.Count(m => m.Outcome == 'D'))),
                ("lost", N(away.Count(m => m.Outcome == 'L'))), ("conquered", N(conquest.Conquered)), ("total", N(conquest.Total)));
            section.Add(new Subheading { Text = conquest.Title, Key = "conquest.title" });
            section.Add(conquest);
        }
    }
}
