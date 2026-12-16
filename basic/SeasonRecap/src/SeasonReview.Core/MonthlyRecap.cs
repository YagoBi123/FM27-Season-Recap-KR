using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    // A single calendar month. Official results, including cups, follow AddMonthReport.
    // Only league fixtures have points at stake. Ranks come from recorded game dates.
    internal sealed class MonthlyRecap
    {
        internal sealed class Form
        {
            public readonly List<MatchResult> Games;
            public readonly int Wins, Draws, Losses, Goals, Against, Clean, LeagueGames, Points;
            public readonly int Winless;
            public readonly MatchResult Best;
            public double? Ppg => LeagueGames == 0 ? null : (double)Points / LeagueGames;
            public double? Gpg => Games.Count == 0 ? null : (double)Goals / Games.Count;
            public double? GaPg => Games.Count == 0 ? null : (double)Against / Games.Count;

            public Form(SeasonData d, DateTime start)
            {
                Games = d.Matches.Where(m => !m.Friendly && m.Date is DateTime day && First(day) == start
                    && (!d.Date.HasValue || day.Date <= d.Date.Value.Date)).OrderBy(m => m.Date).ToList();
                int run = 0;
                foreach (var g in Games)
                {
                    if (g.Outcome == 'W') Wins++;
                    else if (g.Outcome == 'D') Draws++;
                    else Losses++;
                    Goals += g.GoalsFor;
                    Against += g.GoalsAgainst;
                    if (g.GoalsAgainst == 0) Clean++;
                    if (g.League && !g.PlayOff)
                    {
                        LeagueGames++;
                        Points += g.Outcome == 'W' ? 3 : g.Outcome == 'D' ? 1 : 0;
                    }
                    run = g.Outcome == 'W' ? 0 : run + 1;
                    Winless = Math.Max(Winless, run);
                }
                Best = Games.OrderByDescending(g => g.GoalsFor - g.GoalsAgainst)
                    .ThenByDescending(g => g.GoalsFor).FirstOrDefault();
            }
        }

        public DateTime Month;
        public Form This, Previous;
        public int? RankFrom, RankTo;
        public string Title, Summary;
        public MonthBook.Line Star;
        public bool ByRating;
        public List<MonthBook.Line> Ratings, Scorers;
        public List<(MatchResult Game, int? Rank)> Fixtures;
        public bool FixturesNow; // rcu-r1b: the list is "from today", not the following month
        public List<string> Concerns;

        private static DateTime First(DateTime date) => new(date.Year, date.Month, 1);
        private static string Key(DateTime month) => month.ToString("yyyy-MM", CultureInfo.InvariantCulture);

        public static List<DateTime> Available(SeasonData d, IReadOnlyList<MonthBook.Month> months)
        {
            var all = new SortedSet<DateTime>();
            foreach (var match in d.Matches)
                if (!match.Friendly && match.Date is DateTime day && (!d.Date.HasValue || day.Date <= d.Date.Value.Date))
                    all.Add(First(day));
            if (months != null)
                foreach (var entry in months)
                    if (DateTime.TryParseExact(entry.month + "-01", "yyyy-MM-dd", CultureInfo.InvariantCulture,
                        DateTimeStyles.None, out var day) && (!d.Date.HasValue || day <= d.Date.Value))
                        all.Add(day);
            if (all.Count == 0 && d.Date is DateTime today) all.Add(First(today));
            return all.ToList();
        }

        // Only matching snapshots. Never fall back to season totals or to a nearby month's lines.
        private static IEnumerable<MonthBook.Line> Lines(DateTime month, IReadOnlyList<MonthBook.Month> months)
        {
            string key = Key(month);
            var entry = months?.FirstOrDefault(m => m.month == key);
            return entry == null ? Enumerable.Empty<MonthBook.Line>() :
                entry.players.Where(p => p.apps > 0 && !string.IsNullOrWhiteSpace(p.name));
        }

        private static (int? From, int? To) Places(SeasonData d, DateTime start, Form form)
        {
            var next = start.AddMonths(1);
            var history = d.PositionHistory.Where(p => p.Position > 0 && p.Date >= start.AddMonths(-1)
                && p.Date < next && (!d.Date.HasValue || p.Date.Date <= d.Date.Value.Date)).OrderBy(p => p.Date).ToList();
            int? from = history.LastOrDefault(p => p.Date < start)?.Position;
            var first = history.FirstOrDefault(p => p.Date >= start);
            var last = history.LastOrDefault(p => p.Date >= start);
            if (first != last) from ??= first?.Position;
            int? to = last?.Position;
            if (last != null && form.Games.Any(g => g.League && !g.PlayOff && g.Date.Value.Date > last.Date.Date))
                to = null; // never claim an older rank survived an unobserved result
            // Prefer a recorded month-end rank to a later table. At rollover only accept a
            // first-day fallback before the next league game, not a rank from weeks later.
            if (d.Date is DateTime read && d.LeaguePosition > 0 && (First(read) == start ||
                (to == null && read.Date == next &&
                 !d.Matches.Any(m => !m.Friendly && m.League && !m.PlayOff && m.Date >= next))))
                to = d.LeaguePosition;
            return (from, to);
        }

        // Also used by the once-a-month toast. No page, document, art or upcoming fixture work here.
        public static string Headline(SeasonData d, Strings s, DateTime month, IReadOnlyList<MonthBook.Month> months)
        {
            var start = First(month);
            var form = new Form(d, start);
            var ranks = Places(d, start, form);
            return Head(s, start, form, ranks.From, ranks.To, TopScorers(Lines(start, months)).FirstOrDefault());
        }

        private static IOrderedEnumerable<MonthBook.Line> TopScorers(IEnumerable<MonthBook.Line> players) =>
            players.Where(p => p.goals > 0).OrderByDescending(p => p.goals).ThenBy(p => p.apps)
                .ThenBy(p => p.name, StringComparer.Ordinal);

        private static string Head(Strings s, DateTime month, Form f, int? from, int? to, MonthBook.Line scorer)
        {
            // Names always stand alone. Korean particles follow fixed nouns (e.g. 골, 위), never a name.
            string key;
            if (f.Games.Count == 0) key = "empty";
            else if (f.Losses == 0 && from > to && scorer != null) key = "sweep";
            else if (f.Losses == 0 && from > to) key = "climb";
            else if (f.Losses == 0 && scorer != null) key = "unbeaten.goals";
            else if (f.Losses == 0) key = "unbeaten";
            else if (from > to) key = "rise";
            else if (f.Winless >= 3) key = "run";
            else if (to > from) key = "fall";
            else if (scorer != null) key = "scorer";
            else key = "results";
            return s.Format("rcu.m.head." + key, ("month", s.Month(month.Month)), ("name", scorer?.name),
                ("goals", s.Count(scorer?.goals ?? 0, "goal")), ("games", s.Count(f.Games.Count, "match")),
                ("run", s.Count(f.Winless, "match")), ("rank", to.HasValue ? s.Ordinal(to.Value) : ""),
                ("delta", Math.Abs(from.GetValueOrDefault() - to.GetValueOrDefault())),
                ("w", f.Wins), ("d", f.Draws), ("l", f.Losses));
        }

        public static MonthlyRecap Build(SeasonData d, Strings s, DateTime month, IReadOnlyList<MonthBook.Month> months)
        {
            var start = First(month);
            var m = new MonthlyRecap { Month = start, This = new Form(d, start), Previous = new Form(d, start.AddMonths(-1)) };
            var f = m.This;
            (m.RankFrom, m.RankTo) = Places(d, start, f);
            var players = Lines(start, months).ToList();
            m.Scorers = TopScorers(players).ToList();
            var rated = players.Where(p => p.rating is > 0 and <= 10).OrderByDescending(p => p.rating)
                .ThenByDescending(p => p.apps).ThenBy(p => p.name, StringComparer.Ordinal).ToList();
            m.Ratings = rated.Take(5).ToList();
            m.Star = rated.FirstOrDefault(p => p.apps >= 4);
            m.ByRating = m.Star != null;
            m.Star ??= players.Where(p => p.goals + p.assists > 0).OrderByDescending(p => p.goals + p.assists).ThenByDescending(p => p.goals)
                .ThenByDescending(p => p.rating).ThenByDescending(p => p.apps).ThenBy(p => p.name, StringComparer.Ordinal).FirstOrDefault();
            m.Title = Head(s, start, f, m.RankFrom, m.RankTo, m.Scorers.FirstOrDefault());
            m.Summary = s.Format("rcu.m.record", ("games", s.Count(f.Games.Count, "match")),
                ("w", f.Wins), ("d", f.Draws), ("l", f.Losses));
            if (m.RankTo is int rank)
                m.Summary += " · " + (m.RankFrom is int before
                    ? s.Format("rcu.m.movement", ("from", s.Ordinal(before)), ("to", s.Ordinal(rank))) : s.Ordinal(rank));
            var next = start.AddMonths(1);
            // rcu-r1b (PC 12-16): a past or running month showed "확인된 다음 일정이 없어요" although games were
            // coming. Show the next month's games still to play; when there are none, the next games from today.
            var today = d.Date?.Date;
            var ahead = d.Upcoming.Where(g => !g.Friendly && g.Date is DateTime day && (today == null || day.Date >= today.Value))
                .OrderBy(g => g.Date).ToList();
            var inNext = ahead.Where(g => First(g.Date.Value) == next).ToList();
            // Fable S: the running month lists its own games still to come (from today), not next month's.
            m.FixturesNow = inNext.Count == 0 || (today.HasValue && First(today.Value) == start);
            m.Fixtures = (m.FixturesNow ? ahead.Take(7) : inNext)
                .Select(g => (g, OpponentRank(d, g.Opponent))).ToList();
            m.Concerns = ConcernsFor(f, s);
            return m;
        }

        private static int? OpponentRank(SeasonData d, string team)
        {
            if (string.IsNullOrWhiteSpace(team)) return null;
            int? rank = d.Standings.FirstOrDefault(r => string.Equals(team, r.Team, StringComparison.OrdinalIgnoreCase)).Position;
            return rank > 0 ? rank : null;
        }

        public static string Result(MatchResult game, Strings s) =>
            s.Format("rcu.m.score", ("team", game.Opponent ?? "-"), ("side", s.Get(game.Home ? "now.home" : "now.away")),
                ("score", game.GoalsFor + "-" + game.GoalsAgainst));

        // Never infer shots, goal times or who scored in an individual match from season totals.
        private static List<string> ConcernsFor(Form f, Strings s)
        {
            var lines = new List<string>();
            var worst = f.Games.OrderBy(g => g.GoalsFor - g.GoalsAgainst).ThenByDescending(g => g.GoalsAgainst).FirstOrDefault();
            if (worst == null) return lines;
            if (worst.Outcome != 'W') lines.Add(Result(worst, s));
            int blank = f.Games.Count(g => g.GoalsFor == 0);
            if (f.Winless >= 2) lines.Add(s.Format("rcu.m.winless", ("games", s.Count(f.Winless, "match"))));
            if (blank > 0) lines.Add(s.Format("rcu.m.blanks", ("games", s.Count(blank, "match"))));
            if (f.Against > 0) lines.Add(s.Format("rcu.m.conceded", ("games", s.Count(f.Games.Count - f.Clean, "match")), ("goals", f.Against)));
            int close = f.Games.Count(g => g.GoalsFor == g.GoalsAgainst + 1);
            if (close > 0) lines.Add(s.Format("rcu.m.close", ("games", s.Count(close, "match"))));
            if (lines.Count == 1 && f.Losses + f.Draws == 0)
                lines.Add(Result(worst, s));
            return lines.Take(2).ToList();
        }

        // recap-mile-v1 already computes career gaps. 'soon' distinguishes near marks from achieved ones.
        public static IEnumerable<string[]> Near(ReportDocument document)
        {
            if (document == null) yield break;
            foreach (var section in document.Sections)
            {
                bool milestone = false;
                foreach (var block in section.Blocks)
                {
                    if (block is Subheading heading) milestone = heading.Key == "mile.title";
                    if (!milestone || block is not Table table) continue;
                    for (int i = 0; i < table.Rows.Count; i++)
                        if (table.Rows[i].Length >= 3 && table.CellTones.TryGetValue((i, 2), out var tone) && tone == "soon")
                            yield return table.Rows[i];
                    yield break;
                }
            }
        }
    }
}
