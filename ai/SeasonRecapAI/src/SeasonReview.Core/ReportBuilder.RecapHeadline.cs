using System;
using System.Collections.Generic;
using System.Globalization;

#nullable enable annotations

namespace SeasonReview
{
    internal sealed partial class ReportBuilder
    {
        // Both the seven-page deck (club includes story) and the eight-page HTML report use chapter IDs.
        // No global season cache: a same-day refresh or a different club always gets a fresh document.
        internal static Dictionary<string, string> BuildRecapHeadlines(SeasonData data)
        {
            var lines = new Dictionary<string, string>(TabGroups.Length, StringComparer.Ordinal);
            foreach (var group in TabGroups)
            {
                var line = RecapHeadline(group.Key, data);
                if (!string.IsNullOrEmpty(line) && !lines.ContainsValue(line)) lines.Add(group.Key, line);
            }
            return lines;
        }

        internal static string? RecapHeadline(string chapterId, SeasonData d)
        {
            if (d == null || d.Unavailable == null) return null;
            var t = d.Total;
            bool league = !d.Unavailable.Contains("league") && t != null && t.Played >= 5 &&
                t.Won >= 0 && t.Drawn >= 0 && t.Lost >= 0 && t.Won + t.Drawn + t.Lost == t.Played &&
                t.GoalsFor >= t.Won && t.GoalsAgainst >= t.Lost;
            bool matches = !d.Unavailable.Contains("matches");
            switch (chapterId)
            {
                case "home" when league && matches:
                    return RecapFinish(d, t);
                case "table" when league && !d.LeagueFromFixtures && d.LeaguePosition is int rank &&
                        rank > 0 && !(d.LeagueSize < rank):
                    if (d.MediaPrediction is int pick && pick > 0 && !(d.LeagueSize < pick) && Math.Abs(rank - pick) >= 2)
                        return $"리그 {rank}위로 개막 전 예상보다 {Math.Abs(rank - pick)}계단 {(rank < pick ? "높다" : "낮다")}.";
                    if (rank > 1 && d.PointsFromTable is int points)
                        foreach (var r in d.Standings)
                            if (r.Position == rank - 1 && r.Points is int above && above - points is >= 1 and <= 3)
                                return $"리그 {rank}위와 {rank - 1}위의 승점 차는 {above - points}점에 불과하다.";
                    break;
                case "players" when !d.Unavailable.Contains("players") && matches:
                    return RecapScorers(d);
                case "market" when !d.Unavailable.Contains("transfers") && d.Arrivals.Count >= 2:
                    TransferDeal largest = null;
                    int loans = 0, paid = 0;
                    double sum = 0;
                    foreach (var move in d.Arrivals)
                    {
                        if (move == null || !double.IsFinite(move.Fee) || move.Fee < 0) return null;
                        if (move.Loan) loans++;
                        if (move.Fee > 0) paid++;
                        sum += move.Fee;
                        if (largest == null || move.Fee > largest.Fee) largest = move;
                    }
                    if (paid >= 2 && double.IsFinite(sum) && sum == d.FeesPaid && largest.Fee / sum >= .4 && RecapName(largest.Player))
                        return $"이번 시즌 영입 비용의 {Math.Round(100 * largest.Fee / sum)}%를 {largest.Player} 영입에 썼다.";
                    if (loans >= 2 && loans * 2 >= d.Arrivals.Count)
                        return $"새로 합류한 {d.Arrivals.Count}명 중 {loans}명을 임대로 데려왔다.";
                    break;
                case "honours" when league && matches:
                    int run = d.LongestUnbeatenRun;
                    if (run >= 5 && run <= t.Played - t.Lost && t.Lost > 0)
                        return $"이번 시즌 리그에서 최장 {run}경기 연속 무패를 기록했다.";
                    if (t.Lost == 0 && t.Played >= 6)
                        return $"리그 {t.Played}경기에서 {t.Won}승 {t.Drawn}무로 한 번도 지지 않았다.";
                    if (d.LongestWinningRun >= 3 && d.LongestWinningRun <= t.Won)
                        return $"이번 시즌 리그에서 최장 {d.LongestWinningRun}연승을 달렸다.";
                    break;
                case "club" when d.StadiumCapacity is int seats && seats > 0 &&
                        d.AverageAttendance is double crowd && crowd > 0 && crowd <= seats:
                    int filled = (int)Math.Round(100 * crowd / seats, MidpointRounding.AwayFromZero);   // same as the app and the 좌석 점유율 box
                    if (filled >= 1)
                        return $"이번 시즌 홈 관중은 평균 {Math.Round(crowd).ToString("N0", CultureInfo.InvariantCulture)}명으로 관중석의 {filled}%를 채웠다.";
                    break;
                case "story" when matches && d.BiggestWin is MatchResult game && !game.Friendly &&
                        game.Date is DateTime date && !(date > d.Date) && game.GoalsAgainst >= 0 &&
                        game.GoalsFor - game.GoalsAgainst >= 3 && RecapName(game.Opponent):
                    return $"{date.Month}월 {date.Day}일 {game.Opponent}전에서 {game.GoalsFor}대{game.GoalsAgainst}로 시즌 최다 점수 차 승리를 거뒀다.";
                case "next" when d.Date is DateTime today:
                    return RecapOutlook(d, today.Date);
            }
            return null;
        }

        private static bool RecapName(string name) => !string.IsNullOrWhiteSpace(name) &&
            name.Length <= 30 && name.Trim() is not ("?" or "-" or "–" or "—" or "기록 없음" or "N/A") &&
            !name.Contains("미확인") && !name.Contains("추정") && !name.Contains('<') && !name.Contains('>');

        private static string? RecapFinish(SeasonData d, LeagueRecord t)
        {
            int n = 0, wins = 0, draws = 0, gf = 0, ga = 0, w = 0, dr = 0;
            DateTime? previous = null;
            foreach (var game in d.Matches)
            {
                if (game == null) return null;
                if (!game.League || game.Friendly || game.PlayOff) continue;
                if (game.Date == null || game.Date <= previous || game.Date > d.Date ||
                    game.GoalsFor < 0 || game.GoalsAgainst < 0) return null;
                previous = game.Date;
                n++;
                gf += game.GoalsFor;
                ga += game.GoalsAgainst;
                if (game.Outcome == 'W') { wins++; if (n > t.Played - 5) w++; }
                if (game.Outcome == 'D') { draws++; if (n > t.Played - 5) dr++; }
            }
            if (n != t.Played || gf != t.GoalsFor || ga != t.GoalsAgainst || wins != t.Won || draws != t.Drawn)
                return null;
            // Match points only. A deduction on the table cannot be assigned to any particular match.
            string when = d.ReadyForFinalReview ? "마지막" : "최근";
            if (w == 5) return $"리그 {when} 5경기를 모두 이겨 승점 15점을 챙겼다.";
            if (dr == 5) return $"리그 {when} 5경기에서 모두 비겨 승점 5점을 쌓았다.";
            if (w + dr == 5) return $"리그 {when} 5경기에서 {w}승 {dr}무로 승점 {3 * w + dr}점을 챙겼다.";
            if (w == 0) return $"리그 {when} 5경기에서 승리 없이 승점 {dr}점에 그쳤다.";
            if (w >= 3) return $"리그 {when} 5경기에서 {w}승을 거두며 승점 {3 * w + dr}점을 챙겼다.";
            return null;
        }

        private static string? RecapScorers(SeasonData d)
        {
            // Player totals include cups. Exclude loaned-out and mid-season arrivals and
            // compare with all competitive goals, never the league-only goals-for field.
            if (d.CompetitiveMatches < 5) return null;
            int count = 0, goals = 0;
            foreach (var game in d.Matches)
            {
                if (game == null || game.GoalsFor < 0) return null;
                if (!game.Friendly) { goals += game.GoalsFor; count++; }
            }
            if (count != d.CompetitiveMatches || goals < 10) return null;
            PlayerSeason a = null, b = null;
            int sum = 0, third = 0;
            foreach (var p in d.Players)
            {
                if (p == null || p.LoanedOut || p.JoinedMidSeason || p.Goals <= 0 || p.Appearances <= 0) continue;
                if (p.Appearances > count) return null;
                sum += p.Goals;
                if (a == null || p.Goals > a.Goals) { third = b?.Goals ?? 0; b = a; a = p; }
                else if (b == null || p.Goals > b.Goals) { third = b?.Goals ?? 0; b = p; }
                else if (p.Goals > third) third = p.Goals;
            }
            if (sum > goals || b == null || b.Goals == third || !RecapName(a.Name) || !RecapName(b.Name) ||
                a.PersonId.HasValue && a.PersonId == b.PersonId || a.Name.Equals(b.Name, StringComparison.OrdinalIgnoreCase)) return null;
            double share = 100d * (a.Goals + b.Goals) / goals;
            if (share < 30) return null;
            string who = a.Name.Length + b.Name.Length <= 22 ? $"{a.Name}·{b.Name} 두 선수" : "두 선수";
            return $"공식전 {goals}골 중 {Math.Round(share)}%를 {who}가 넣었다.";
        }

        private static string? RecapOutlook(SeasonData d, DateTime today)
        {
            if (!d.SeasonComplete && !d.Unavailable.Contains("matches") && d.Upcoming.Count >= 3)
            {
                var a = d.Upcoming[0]; var b = d.Upcoming[1]; var c = d.Upcoming[2];
                if (a != null && b != null && c != null && !a.Friendly && !b.Friendly && !c.Friendly &&
                    a.Date >= today && a.Date < b.Date && b.Date < c.Date)
                {
                    int days = (c.Date.Value.Date - a.Date.Value.Date).Days + 1;
                    if (days <= 8) return $"다음 공식전 세 경기가 {days}일 안에 몰려 있다.";
                    if (!a.Home && !b.Home && !c.Home) return $"다음 공식전부터 {days}일 동안 원정 세 경기가 이어진다.";
                }
            }
            if (d.Unavailable.Contains("players") || today > DateTime.MaxValue.AddMonths(-6)) return null;
            var limit = today.AddMonths(6);
            int due = 0, regulars = 0;
            foreach (var p in d.Players)
                if (p != null && RecapName(p.Name) && !p.LoanedOut && p.LoanIn != true && string.IsNullOrWhiteSpace(p.YouthTeam) &&
                    p.ContractEnd is DateTime end && end.Date >= today && end.Date <= limit)
                {
                    due++;
                    if (p.Appearances >= 10) regulars++;
                }
            return regulars > 0 ? $"6개월 안에 계약이 끝나는 {due}명 중 {regulars}명이 이번 시즌 10경기 이상 뛰었다." : null;
        }
    }
}
