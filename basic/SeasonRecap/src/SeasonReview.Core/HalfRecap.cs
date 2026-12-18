using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    internal sealed partial class ReportBuilder
    {
        // rcu-3: keep the existing monthly grade boundaries in one place.
        internal static string HalfGrade(double pointsPerGame) => MonthGrade(pointsPerGame);
    }

    /// <summary>The half-time page is a view of this read, not a projection of the rest of the season.</summary>
    internal sealed class HalfRecap
    {
        internal sealed record Signing(string Name, string Position, int? Apps, bool? Starter, double? Rating, bool Late);
        internal sealed record Check(string Key, string Title, string[] Lines);
        internal readonly List<(string Label, string Value)> Tiles = new(), Results = new(), Schedule = new();
        internal readonly List<Signing> Arrivals = new();
        internal readonly List<Check> Checklist = new();
        internal string Kicker, Headline, Subline, Grade, Rate, Note;
        internal bool Midpoint;
        internal PlayerSeason Mvp;

        private static readonly CultureInfo Inv = CultureInfo.InvariantCulture;
        private static string Signed(int value) => value.ToString("+0;-0;0", Inv);
        private static string Day(DateTime date) => date.ToString("M'/'d", Inv);
        private static bool League(MatchResult m) => m.League && !m.Friendly && !m.PlayOff;
        private static bool Named(string name) => !string.IsNullOrWhiteSpace(name) && name != "?";

        internal static HalfRecap Build(SeasonData d, Strings s, Func<double, string> money = null)
        {
            var page = new HalfRecap();
            DateTime? start = d.Season?.Length >= 4 && int.TryParse(d.Season.Substring(0, 4), out int year) && year > 0
                ? SeasonDataBuilder.SeasonStart(d.Season) : null;
            if (start is DateTime first && first.Year < 9999 && d.Date is DateTime date)
            {
                var half = first.AddMonths(6);
                page.Midpoint = date.Date >= half && date.Date < half.AddDays(RecapCalendar.MidDays);
            }

            // Competition totals belong on the report card. Player statistics span all competitions.
            var league = d.Matches.Where(League).ToList();
            var now = d.Total is { Played: > 0 } ? d.Total : Tally(league);
            if (now != null && league.Count == now.Played && now.Won + now.Drawn + now.Lost != now.Played)
                now = Tally(league);
            int played = now?.Played ?? 0;
            int? place = d.LeaguePosition > 0 ? d.LeaguePosition : null;
            string where = place is int rank ? s.Ordinal(rank) : null;
            string label = s.Get(page.Midpoint ? "rcu.h.kicker" : "rcu.h.now");
            page.Kicker = played > 0 ? label + " / " + s.Count(played, "leaguematch") : label;
            if (d.Date is DateTime day) page.Kicker += " / " + s.Date(day);

            var sub = new List<string>();
            if (where != null) page.Tiles.Add((s.Get("tile.position"), where));
            if (now != null && now.Won + now.Drawn + now.Lost == played)
            {
                // Compare like for like. PointsByMatch is W/D/L, with no round-by-round deductions.
                var before = d.PastSeasons.FirstOrDefault();
                if (FinanceHistory.PreviousSeason(d.Season) is string prior && before?.Season == prior &&
                    Named(d.Division) && d.Division == before.Division && before.PointsByMatch is { } series &&
                    series.Count >= played && (before.Played == 0 || before.Played == series.Count))
                    sub.Add(s.Format("rcu.h.compare", ("delta", Signed(now.Points - series[played - 1]))));

                double rate = now.Points / (double)played;
                page.Grade = ReportBuilder.HalfGrade(rate);
                page.Rate = s.Format("rcu.h.rate", ("rate", s.Decimal(rate)));
                int points = d.PointsFromTable ?? now.Points;
                page.Tiles.Add((s.Get("tile.points"), points.ToString(Inv)));
                page.Tiles.Add((s.Get("rcu.h.record"), $"{now.Won}-{now.Drawn}-{now.Lost}"));
                page.Tiles.Add((s.Get("rcu.h.gd"), Signed(now.GoalsFor - now.GoalsAgainst)));
                page.Note = s.Get(points == now.Points ? "rcu.h.basis" : "rcu.h.deduction");
                // A truncated fixture list must not masquerade as the full home/away split.
                if (league.Count == played || d.Home?.Played + d.Away?.Played == played)
                {
                    Split("common.home", league.Count == played ? Tally(league.Where(m => m.Home)) : d.Home);
                    Split("common.away", league.Count == played ? Tally(league.Where(m => !m.Home)) : d.Away);
                }
            }
            var left = d.Upcoming.Where(League).ToList();
            int remaining = Math.Max(d.LeagueFixturesRemaining, left.Count);
            if (remaining > 0) sub.Add(s.Format("rcu.h.remaining", ("games", s.Count(remaining, "leaguematch"))));
            else if (d.SeasonComplete) sub.Add(s.Get("rcu.h.complete"));
            page.Subline = string.Join(" / ", sub);
            page.AddSchedule(d, s, left, remaining);
            var squad = d.Squad.Where(p => Named(p.Name) && string.IsNullOrEmpty(p.YouthTeam)).ToList();
            int games = Math.Max(d.CompetitiveMatches, d.Matches.Count(m => !m.Friendly));
            page.Mvp = SeasonDataBuilder.PickPlayerOfTheSeason(
                squad.Where(p => !p.JoinedMidSeason && p.AverageRating <= 10).ToList(), games, out _);
            page.AddSignings(d, start, squad, games);
            page.AddChecks(d, s, squad, money, games > 0 || played > 0);
            page.Headline = where != null ? s.Format("rcu.h.ranked", ("place", where)) :
                page.Rate ?? s.Get("rcu.h.empty");
            var focus = page.Checklist.FirstOrDefault(c => c.Key != "budget");
            if (focus != null) page.Headline += " / " + s.Format("rcu.h.focus." + focus.Key, ("n", focus.Lines.Length));
            else if (where != null && page.Rate != null) page.Headline += " / " + page.Rate;
            return page;

            void Split(string key, LeagueRecord record)
            {
                if (record?.Played > 0) page.Results.Add((s.Get(key), s.Format("rcu.h.split",
                    ("w", record.Won), ("d", record.Drawn), ("l", record.Lost))));
            }
        }

        private static LeagueRecord Tally(IEnumerable<MatchResult> source)
        {
            var record = new LeagueRecord();
            foreach (var m in source)
            {
                record.Played++;
                if (m.Outcome == 'W') record.Won++;
                else if (m.Outcome == 'D') record.Drawn++;
                else record.Lost++;
                record.GoalsFor += m.GoalsFor;
                record.GoalsAgainst += m.GoalsAgainst;
            }
            return record.Played > 0 ? record : null;
        }

        private void AddSchedule(SeasonData d, Strings s, List<MatchResult> left, int remaining)
        {
            // The underlying Upcoming list has a cap. Show totals only for a complete league slate.
            if (left.Count > 0 && left.Count == remaining)
            {
                var table = d.Standings.Where(t => Named(t.Team) && t.Position > 0)
                    .GroupBy(t => t.Team, StringComparer.OrdinalIgnoreCase).Where(g => g.Count() == 1)
                    .ToDictionary(g => g.Key, g => g.First().Position.Value, StringComparer.OrdinalIgnoreCase);
                if (left.All(m => Named(m.Opponent) && table.ContainsKey(m.Opponent)))
                    Schedule.Add((s.Get("rcu.h.top"), s.Count(left.Count(m => table[m.Opponent] <= 6), "match")));
                int home = left.Count(m => m.Home);
                Schedule.Add((s.Get("rcu.h.homeaway"), home + " / " + (left.Count - home)));
            }

            // Densest stretch in nine inclusive days, including known cup dates. Shortest then earliest wins a tie.
            var dates = d.Upcoming.Where(m => !m.Friendly && m.Date.HasValue).Select(m => m.Date.Value.Date)
                .OrderBy(x => x).ToList();
            int best = 1, span = 9, begin = 0;
            for (int i = 0, j = 0; j < dates.Count; j++)
            {
                while ((dates[j] - dates[i]).Days >= 9) i++;
                int count = j - i + 1, length = (dates[j] - dates[i]).Days + 1;
                if (count > best || (count == best && length < span))
                    (best, span, begin) = (count, length, i);
            }
            if (best > 1)
                Schedule.Add((s.Get("rcu.h.busy"), s.Format("rcu.h.range", ("from", Day(dates[begin])),
                    ("to", Day(dates[begin + best - 1])), ("games", s.Count(best, "match")))));
        }

        private static PlayerSeason Identify(List<PlayerSeason> players, uint? id, string name)
        {
            if (id.HasValue)
            {
                var exact = players.Where(p => p.PersonId == id).Take(2).ToList();
                if (exact.Count != 0) return exact.Count == 1 ? exact[0] : null;
            }
            var candidates = players.Where(p => string.Equals(p.Name, name, StringComparison.OrdinalIgnoreCase)).Take(2).ToList();
            if (candidates.Count != 1 || (id.HasValue && candidates[0].PersonId.HasValue)) return null;
            return candidates[0];
        }

        private void AddSignings(SeasonData d, DateTime? start, List<PlayerSeason> squad, int games)
        {
            foreach (var a in d.Arrivals)
            {
                if (a.Date < start || a.Date?.Date > d.Date?.Date) continue;
                var p = Identify(squad, a.PersonId, a.Player);
                string name = p?.Name ?? a.Player;
                if (!Named(name)) continue;
                bool current = p != null || (Named(a.NowClub) && (a.NowClub == d.Club || a.NowClub == d.ClubLongName));
                int? apps = p != null && (p.Appearances > 0 || p.AppearancesReported) ? p.Appearances :
                    current && a.NowApps >= 0 ? a.NowApps : null;
                double? rating = p?.AverageRating > 0 ? p.AverageRating : current ? a.NowRating : null;
                if (!(rating > 0 && rating <= 10) || apps == 0) rating = null;
                bool? starter = null;
                if (p != null && apps > 0 && games > 0)
                {
                    int eligible = games;
                    if (p.JoinedMidSeason && a.Date is DateTime join)
                        eligible = d.Matches.Count(m => !m.Friendly && m.Date?.Date >= join.Date);
                    // At least half the games started. Without starts use two-thirds of appearances as a proxy.
                    if (eligible > 0)
                    {
                        int? starts = p.JoinedMidSeason ? null : p.Starts;
                        if (starts == null && d.MatchLineup?.MatchesWithLineup >= games) starts = p.LineupStarts;
                        if (starts.HasValue) starter = starts.Value * 2 >= eligible;
                        else if (!p.JoinedMidSeason) starter = apps.Value * 3 >= games * 2;
                    }
                }
                Arrivals.Add(new Signing(name, p?.Position ?? p?.BestPosition ?? a.NowPosition, apps, starter, rating,
                    p?.JoinedMidSeason == true));
            }
            Arrivals.Sort((a, b) =>
            {
                int order = Nullable.Compare(b.Apps, a.Apps);
                return order != 0 ? order : string.CompareOrdinal(a.Name, b.Name);
            });
        }

        private void AddChecks(SeasonData d, Strings s, List<PlayerSeason> squad, Func<double, string> money, bool played)
        {
            if (d.Date is DateTime date && date.Year < 9999)
            {
                var end = date.Date.AddMonths(6);
                var soon = squad.Where(p => p.LoanIn != true && p.ContractEnd?.Date >= date.Date && p.ContractEnd?.Date <= end)
                    .OrderBy(p => p.ContractEnd).Select(p => WithPosition(p) + " / " + Day(p.ContractEnd.Value)).ToArray();
                if (soon.Length > 0) Checklist.Add(new Check("contracts",
                    s.Format("rcu.h.contracts", ("n", soon.Length)), soon));
            }

            var hurt = new HashSet<PlayerSeason>(squad.Where(p => p.Injured == true));
            foreach (var injury in d.Injuries.Where(i => i.Active == true))
                if (Identify(squad, injury.PersonId, injury.Player) is { } player) hurt.Add(player);
            // Same bands and thresholds as the season depth chart. Unknown lines are never counted as empty.
            var thin = new List<string>();
            foreach (var (key, from, to, needed) in new[] { ("gk", 0, 0, 2), ("def", 1, 1, 5), ("mid", 2, 3, 5), ("att", 4, 5, 4) })
            {
                var group = squad.Where(p => p.PositionLine >= from && p.PositionLine <= to).ToList();
                int injured = group.Count(hurt.Contains);
                if (group.Count == 0 || group.Count - injured >= needed) continue;
                thin.Add(s.Format(injured > 0 ? "rcu.h.injured" : "rcu.h.depth",
                    ("line", s.Get("squad.line." + key)), ("total", group.Count), ("hurt", injured), ("need", needed)));
            }
            if (thin.Count > 0) Checklist.Add(new Check("thin", s.Get("rcu.h.thin"), thin.ToArray()));

            var little = squad.Where(p => p.Minutes >= 0 && p.Minutes < 200 && (p.Minutes > 0 || (played && p.MinutesReported)))
                .OrderBy(p => p.Minutes).Select(p => WithPosition(p) + " / " + s.Format("rcu.h.minutes", ("min", p.Minutes))).ToArray();
            if (little.Length > 0) Checklist.Add(new Check("minutes", s.Format("rcu.h.little", ("n", little.Length)), little));

            var budgets = new List<string>();
            Money("rcu.h.transfer", d.TransferBudget);
            Money("rcu.h.wages", d.WageBudgetRemaining);
            if (budgets.Count > 0) Checklist.Add(new Check("budget", s.Get("rcu.h.budget"), budgets.ToArray()));

            void Money(string key, double? value)
            {
                if (value is not double amount || !double.IsFinite(amount)) return;
                string amountText = money?.Invoke(amount) ?? s.Format("rcu.h.gbp", ("amount", amount.ToString("N0", Inv)));
                if (!string.IsNullOrWhiteSpace(amountText)) budgets.Add(s.Get(key) + " / " + amountText);
            }

            static string WithPosition(PlayerSeason p) => Named(p.Position) ? p.Name + " (" + p.Position + ")" : p.Name;
        }
    }
}
