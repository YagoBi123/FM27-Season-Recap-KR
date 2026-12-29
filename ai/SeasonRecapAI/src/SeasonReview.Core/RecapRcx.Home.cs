using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    internal sealed partial class RecapRcx
    {
        private HomeView _home;
        internal HomeView Home => _home ??= new HomeView(Doc, Flow);

        // A venue's win rate is for every competitive match. Only regular league
        // games at that venue count towards the five-game grade.
        internal sealed class HomeSide
        {
            internal readonly int Played, Won, Drawn, Lost, WinPercent, LeaguePlayed;
            internal readonly double Ppg;
            internal readonly int? Level;
            internal readonly string Grade;
            internal readonly MatchResult[] Recent;

            internal HomeSide(MatchResult[] all, bool home, GradeCard card)
            {
                var games = all.Where(g => g.Home == home).ToArray();
                Played = games.Length;
                Won = games.Count(m => m.Outcome == 'W');
                Drawn = games.Count(m => m.Outcome == 'D');
                Lost = Played - Won - Drawn;
                if (Played > 0)
                {
                    Ppg = (Won * 3 + Drawn) / (double)Played;
                    WinPercent = (int)Math.Round(100d * Won / Played, MidpointRounding.AwayFromZero);
                }
                Recent = games.Where(g => g.Date.HasValue).TakeLast(5).ToArray();
                var league = games.Where(g => g.League && !g.PlayOff).ToArray();
                LeaguePlayed = league.Length;
                if (LeaguePlayed < 5) return;
                var pace = league.Average(m => (double)HomeView.Earned(m));
                int level = home ? ReportBuilder.FortressLevel(pace) : ReportBuilder.ArmyLevel(pace);
                Level = level;
                Grade = card != null && !card.Locked && card.Level == level && CoverKnown(card.Grade)
                    ? card.Grade
                    : home ? new[] { "모래성", "나무 울타리", "돌담", "성채", "강철 요새" }[level]
                    : new[] { "방구석 원정대", "단체 관광객", "깃발 원정대", "약탈 군단", "정복 군단" }[level];
            }
        }

        internal sealed record HomeMonth(int Year, int Month, int Won, int Drawn, int Lost,
            double Ppg, int? Position, string Weather, bool Current);

        internal sealed class HomeView
        {
            internal readonly string Club, Goal, Rating, Award, ContractReason, RecentReason;
            internal readonly int? Position, Points, Target, BestMonth, Contracts;
            internal readonly int UnknownContracts, RecentPoints;
            internal readonly double SeasonPpg;
            internal readonly bool HasSquad, SupplementaryAward;
            internal readonly string[] Rail, SharedNames;
            internal readonly HomeSide Home, Away;
            internal readonly HomeMonth[] Months;
            internal readonly MatchResult[] Recent;

            internal HomeView(ReportDocument doc, FlowView flow)
            {
                var d = doc?.Data ?? new SeasonData();
                bool Missing(string section) => d.Unavailable?.Contains(section) == true;
                var all = Missing("matches") || d.Matches == null ? Array.Empty<MatchResult>() : d.Matches
                    .Where(m => m != null && !m.Friendly && m.GoalsFor >= 0 && m.GoalsAgainst >= 0 &&
                        !(m.Date?.Date > d.Date?.Date))
                    .OrderBy(m => m.Date ?? DateTime.MaxValue).ToArray();
                var league = all.Where(g => g.League && !g.PlayOff).ToArray();
                var grades = doc?.Sections.SelectMany(s => s.Blocks).OfType<GradeCard>().ToArray()
                    ?? Array.Empty<GradeCard>();
                Home = new HomeSide(all, true, grades.FirstOrDefault(g => g.Kind == "home"));
                Away = new HomeSide(all, false, grades.FirstOrDefault(g => g.Kind == "away"));

                Club = CoverKnown(d.Club) ? d.Club : CoverKnown(d.ClubLongName) ? d.ClubLongName : null;
                int earned = league.Sum(Earned);
                Points = d.PointsFromTable ?? d.Total?.Points ?? (league.Length > 0 ? earned : (int?)null);
                Rail = Missing("league") || Missing("matches") ? Array.Empty<string>() :
                    RankRail(d, league.Length, earned);
                // A partial or fixture-derived size can just be the opponents seen so far.
                int size = Rail.Length > 0 ? Rail.Length :
                    !d.LeagueFromFixtures && d.LeagueSize >= 10 ? d.LeagueSize.Value : 0;
                // rcx-home-table-v1 (PC k634 kit3 S1): the panel read can also come before FM has the full table.
                // The latest live read of the same club, season and FM day has it; the same row checks still apply.
                var live = SameCareerLive(d);
                int? livePlace = null;
                if (Rail.Length == 0 && !Missing("matches") && live != null && live.Date?.Date == d.Date?.Date)
                {
                    Rail = RankRail(live, league.Length, earned);
                    if (Rail.Length > 0) size = Rail.Length;
                    else if (size == 0 && !live.LeagueFromFixtures && live.LeagueSize >= 10) size = live.LeagueSize.Value;
                    if (Rail.Length > 0) livePlace = live.LeaguePosition;
                }
                if ((livePlace ?? d.LeaguePosition) is int place && place > 0 && (size == 0 || place <= size)) Position = place;
                if (CoverKnown(d.Division) && !Missing("objectives"))
                {
                    var name = d.Objectives?.FirstOrDefault(o => o?.Competition == d.Division)?.Name?.Trim();
                    if (CoverKnown(name)) Goal = name;
                }
                // rcx-home-goal-v1 (PC k634 Birmingham): the panel's read can come before FM fills the board's
                // objectives ('no competition objectives'), while the live read a little later has them and 홈 shows
                // the goal. Take it from the latest live read of the same club, division and season.
                if (Goal == null && live != null)
                {
                    var name = live.Objectives?.FirstOrDefault(o => o?.Competition == d.Division)?.Name?.Trim();
                    if (CoverKnown(name)) Goal = name;
                }
                if (Position.HasValue && Goal != null && size > 0) Target = GoalRank(Goal, size, Rail);

                // Do not turn a missing date, a partial history or a points deduction
                // into a fictitious recent result. The string of outcomes earns 3/1/0.
                bool aligned = league.All(m => m.Date.HasValue) &&
                    (d.Total == null || d.Total.Played == league.Length);
                Recent = aligned ? league.TakeLast(6).ToArray() : Array.Empty<MatchResult>();
                if (Recent.Length == 0)
                    RecentReason = aligned ? "정규 리그 경기 기록이 없어요." : "리그 경기 날짜나 전적이 불완전해요.";
                RecentPoints = Recent.Sum(Earned);
                if (league.Length > 0) SeasonPpg = Math.Round(earned / (double)league.Length, 2);
                (Months, BestMonth) = WeatherStrip(d, all, aligned ? flow : null, league, Position);

                var squad = Missing("players") || d.Players == null ? Array.Empty<PlayerSeason>() : d.Players
                    .Where(p => p != null && !p.LoanedOut && CoverKnown(p.Name)).ToArray();
                HasSquad = squad.Length > 0;
                SharedNames = NameWarnings(squad);
                (Contracts, UnknownContracts, ContractReason) = ContractCount(squad, d.Date);
                Rating = MonthRating(d.RecapMonth, d.Date, squad);
                (Award, SupplementaryAward) = MonthlyAward(d);
            }

            private static SeasonData SameCareerLive(SeasonData d)
            {
                var live = LiveHub.LastSeasonData;
                return live != null && live != d && CoverKnown(d.Division) && live.Division == d.Division &&
                    live.Season == d.Season &&
                    (live.Club == d.Club || (CoverKnown(d.ClubLongName) && live.ClubLongName == d.ClubLongName)) ? live : null;
            }

            internal static int Earned(MatchResult game) =>
                game.Outcome == 'W' ? 3 : game.Outcome == 'D' ? 1 : 0;

            // mod-gx7.js lrTarget. Math.round has half-up semantics for positive ranks.
            private static int? GoalRank(string goal, int teams, string[] rail)
            {
                // RankRail validated and ordered these rows. Its first zero-based down index is the last safe rank.
                int down = Array.IndexOf(rail, "down");
                int rank = goal.Contains("강등") ? (down >= 0 ? down : teams - 3) :
                    goal.Contains("하위") ? (int)Math.Round(teams * .75, MidpointRounding.AwayFromZero) :
                    goal.Contains("중위") || goal.Contains("잔류") ? (int)Math.Round(teams * .55, MidpointRounding.AwayFromZero) :
                    goal.Contains("상위") || goal.Contains("유럽") || goal.Contains("플레이오프") ? 6 :
                    goal.Contains("우승") || goal.Contains("선두") ? 1 : 0;
                return rank > 0 && rank <= teams ? rank : null;
            }

            private static string[] RankRail(SeasonData d, int played, int earned)
            {
                var none = Array.Empty<string>();
                int n = d.Standings?.Count ?? 0;
                if (n < 2 || d.LeagueFromFixtures || n != d.LeagueSize || d.LeaguePosition == null) return none;
                var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                var zones = new string[n];
                bool finalZones = LeagueRules.FinalZones(d);
                bool found = false;
                foreach (var row in d.Standings)
                {
                    if (!CoverKnown(row.Team) || !names.Add(row.Team.Trim()) ||
                        row.Position is not int rank || rank < 1 || rank > n || zones[rank - 1] != null ||
                        row.Record == null || row.Record.Played < 0) return none;
                    if (row.Team == d.Club || row.Team == d.ClubLongName)
                    {
                        int points = row.Points ?? row.Record.Points;
                        if (found || rank != d.LeaguePosition || row.Record.Played != played || points != earned ||
                            (d.PointsFromTable.HasValue && d.PointsFromTable != points) ||
                            (d.Total != null && d.Total.Played != played)) return none;
                        found = true;
                    }
                    zones[rank - 1] = LeagueRules.TableZone(d, row.Team, rank, finalZones, out _) ?? "";
                }
                return found ? zones : none;
            }

            private static (HomeMonth[], int?) WeatherStrip(SeasonData d, MatchResult[] games, FlowView flow,
                MatchResult[] league, int? position)
            {
                var ranks = new Dictionary<(int, int), int>();
                // The monthly sequence is all competitions; align league positions
                // to league fixtures only. Never shift gaps onto the next month.
                if (flow != null && flow.Matches.SequenceEqual(league) && flow.Rounds.Length == league.Length &&
                    flow.Rounds.All(r => r.Position > 0 && (!(d.LeagueSize > 0) || r.Position <= d.LeagueSize)))
                {
                    for (int i = 0; i < league.Length; i++)
                    {
                        var dt = league[i].Date.Value;
                        ranks[(dt.Year, dt.Month)] = flow.Rounds[i].Position.Value;
                    }
                }
                var months = new List<HomeMonth>();
                HomeMonth best = null;
                foreach (var group in games.Where(m => m.Date.HasValue)
                    .GroupBy(m => (m.Date.Value.Year, m.Date.Value.Month)))
                {
                    var (year, month) = group.Key;
                    bool current = d.Date is DateTime today && year == today.Year && month == today.Month;
                    int n = group.Count(), won = group.Count(m => m.Outcome == 'W'), lost = group.Count(m => m.Outcome == 'L');
                    int drawn = n - won - lost;
                    double ppg = (3d * won + drawn) / n;
                    string weather = n >= 2 && won == n ? "전승" : n >= 2 && lost == n ? "전패" :
                        n >= 2 && won == 0 ? "무승" : n >= 3 && lost == 0 ? "무패" :
                        ppg >= 2.2 ? "맑음" : ppg >= 1.7 ? "대체로 맑음" : ppg >= 1.3 ? "구름 조금" :
                        ppg >= 1 ? "흐림" : ppg >= 0.6 ? "비" : "폭풍우";
                    int? rank = current && position.HasValue ? position :
                        ranks.TryGetValue(group.Key, out int r) ? r : null;
                    var result = new HomeMonth(year, month, won, drawn, lost, ppg, rank, weather, current);
                    months.Add(result);
                    if (n >= 2 && (best == null || ppg > best.Ppg)) best = result;
                }
                return (months.TakeLast(months.LastOrDefault()?.Current == true ? 3 : 2).ToArray(), best?.Month);
            }

            private static string[] NameWarnings(PlayerSeason[] squad)
            {
                // As on the home screen the last displayed word is the short label,
                // not an identity. Do not merge two people who share a full name.
                var ids = new HashSet<uint>();
                return squad.Where(p => p.PersonId is not uint id || id == 0 || ids.Add(id))
                    .GroupBy(p => p.Name.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries)[^1],
                        StringComparer.OrdinalIgnoreCase)
                    .Where(group => group.Count() > 1)
                    .Select(group => string.Join(" · ", group.Select(p =>
                    {
                        string full = p.Name.Trim();
                        if (group.Count(q => string.Equals(q.Name.Trim(), full, StringComparison.OrdinalIgnoreCase)) == 1)
                            return full;
                        if (p.SquadNumber > 0) return full + " #" + p.SquadNumber;
                        return full + (CoverKnown(p.Position) ? " (" + p.Position + ")" : " (동명이인)");
                    }))).ToArray();
            }

            private static (int?, int, string) ContractCount(PlayerSeason[] squad, DateTime? date)
            {
                if (squad.Length == 0) return (null, 0, "선수단 기록이 없어요.");
                if (date is not DateTime today) return (null, 0, "경기 날짜가 없어요.");
                int max = squad.Max(p => p.Minutes);
                if (max <= 0) return (null, 0, "출전 시간 기록이 없어요.");
                int count = 0, unknown = 0, eligible = 0;
                foreach (var p in squad)
                {
                    // app.js expiringRegulars / dkMonths: six average months,
                    // not six calendar months. Loan minutes still set the maximum.
                    if (p.LoanIn == true || p.Minutes * 10L < max * 3L) continue;
                    eligible++;
                    if (p.ContractEnd is not DateTime end) { unknown++; continue; }
                    var days = (end.Date - today.Date).TotalDays;
                    if (days >= 0 && days <= 6 * 365.25 / 12) count++;
                }
                if (unknown != 0 && unknown == eligible) return (null, unknown, "계약 만료일이 없어요.");
                return (count, unknown, null);
            }

            private static string MonthRating(MonthBook.Month month, DateTime? date, PlayerSeason[] squad)
            {
                if (date is not DateTime today) return "경기 날짜가 없어요.";
                if (month?.players == null || !month.current || month.month != today.ToString("yyyy-MM", CultureInfo.InvariantCulture) ||
                    month.to != today.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) ||
                    !DateTime.TryParseExact(month.from, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var start) ||
                    start.Year != today.Year || start.Month != today.Month || start > today)
                    return "이번 달 평점 기록이 없어요.";

                // Same selection as monthMvp. Prefer two appearances, break a tie
                // by attacking contributions. A name alone must have a unique owner.
                var rated = month.players.Where(x => x != null && x.rating is > 0 and <= 10 &&
                    x.apps > 0 && CoverKnown(x.name) && squad.Count(p => x.id.HasValue ?
                        p.PersonId == x.id : string.Equals(p.Name, x.name, StringComparison.OrdinalIgnoreCase)) == 1).ToArray();
                int min = rated.Any(x => x.apps >= 2) ? 2 : 1;
                var winner = rated.Where(x => x.apps >= min).OrderByDescending(x => x.rating)
                    .ThenByDescending(x => x.goals + x.assists).FirstOrDefault();
                if (winner == null) return "확인된 월간 출전 평점이 없어요.";
                string note = start.Day > 3 ? $" · {start.Day}일부터" : "";
                return $"{winner.name} · {winner.rating.Value.ToString("0.00", CultureInfo.InvariantCulture)} · {winner.apps}경기{note}";
            }

            private static (string, bool) MonthlyAward(SeasonData d)
            {
                if (d.Date is not DateTime today) return ("경기 날짜가 없어요.", false);
                // An actual dated award, never inferred from the highest rating,
                // Player of the Match, or a season award without a month.
                SeasonAward Find(List<SeasonAward> rows) => SeasonDetails.Rows(rows)
                    .Where(a => a.Date is DateTime when && when.Date <= today.Date && when.Year == today.Year &&
                        when.Month == today.Month && CoverKnown(a.Recipient) && CoverKnown(a.Name) &&
                        (a.Name.Contains("이달의 선수") || a.Name.Contains("이 달의 선수") ||
                         a.Name.Contains("이달의 영플레이어") || a.Name.Contains("이달의 젊은 선수") ||
                         a.Name.Contains("Player of the Month", StringComparison.OrdinalIgnoreCase)))
                    .OrderByDescending(a => a.Date).FirstOrDefault();
                var official = d.Unavailable?.Contains("awards") == true ? null : Find(d.Awards);
                var award = official ?? Find(d.Details?.Awards);
                return award == null ? ("이번 달 선수상 기록이 없어요.", false)
                    : (award.Recipient + " · " + award.Name, official == null);
            }
        }
    }
}
