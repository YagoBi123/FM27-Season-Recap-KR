using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // Ctrl+F6 has no archive. Project only the current report, including on an AI panel
    // rebuild. Don't modify the source document used for export or borrow a desktop pick.
    internal static class StandSeasonPaper
    {
        internal static IEnumerable<Block> Project(IEnumerable<Block> blocks, ReportDocument doc, Strings s)
        {
            var d = doc.Data;
            var t = d?.Total;
            if (t == null || t.Played <= 0 || d.Club != doc.Club || d.Season != doc.Season ||
                string.IsNullOrWhiteSpace(d.Club) || d.Unavailable.Contains("league") ||
                t.Won < 0 || t.Drawn < 0 || t.Lost < 0 || t.Won + t.Drawn + t.Lost != t.Played ||
                t.GoalsFor < 0 || t.GoalsAgainst < 0)
                return blocks;
            return Insert();

            IEnumerable<Block> Insert()
            {
                bool shown = false;
                foreach (var block in blocks)
                {
                    if (block is Newspaper && !shown)
                    {
                        shown = true;
                        foreach (var page in Pages(d, s)) yield return page;
                    }
                    else if (shown && block is Subheading { Key: "front.title" } front)
                        yield return new Subheading { Key = front.Key, Text = front.Text +
                            (s.Code == "ko" ? " · 경기 기록으로 선정" : " · Selected from results") };
                    else yield return block;
                }
                // Partial recaps may contain a story without a prebuilt front page.
                if (!shown)
                    foreach (var page in Pages(d, s)) yield return page;
            }
        }

        private static IEnumerable<Block> Pages(SeasonData d, Strings s)
        {
            var t = d.Total;
            bool ko = s.Code == "ko";
            Subheading Page(int n, string title) => new Subheading
                { Key = "stand2." + n, Text = (ko ? n + "면" : "P." + n) + " · " + title };
            string issue = d.SeasonComplete ? (ko ? "결산 특집" : "Season review") :
                (ko ? $"리그 {t.Played}경기 시점 중간 결산" : $"Review after {t.Played} league games");
            yield return Page(1, issue);
            var front = new Newspaper
            {
                Masthead = s.Get("paper.masthead"), Edition = string.IsNullOrWhiteSpace(d.Season) ? issue : d.Season,
                Kicker = d.Division ?? (ko ? "리그" : "League"),
                Headline = d.Club + (!d.LeagueFromFixtures && d.LeaguePosition is int pos && pos > 0
                    ? " · " + s.Ordinal(pos) : ""),
                Subhead = ko ? $"{t.Won}승 {t.Drawn}무 {t.Lost}패" : $"W {t.Won}  D {t.Drawn}  L {t.Lost}",
                Lead = d.LeagueFromFixtures ? (ko ? "리그 경기 결과 기준" : "From league results")
                    : (ko ? "리그 순위표 기준" : "From the league table")
            };
            front.Stats.Add((ko ? "리그 경기" : "League games", t.Played.ToString()));
            if (!d.LeagueFromFixtures && d.PointsFromTable is int points)
                front.Stats.Add((s.Get("tile.points"), points.ToString()));
            yield return front;

            yield return Page(2, ko ? "시즌 칼럼" : "Season column");
            var season = new Facts();
            season.Items.Add((ko ? "리그 득점" : "Goals for", t.GoalsFor.ToString()));
            season.Items.Add((ko ? "리그 실점" : "Goals against", t.GoalsAgainst.ToString()));
            yield return season;
            int diff = t.GoalsFor - t.GoalsAgainst;
            yield return new Note { Text = ko ? $"리그 {t.Played}경기에서 {t.Won + t.Drawn}경기를 무패로 마쳤다. 골득실은 {diff}."
                : $"Unbeaten in {t.Won + t.Drawn} of {t.Played} league matches. Goal difference: {diff}." };

            yield return Page(3, ko ? "스튜디오" : "Studio");
            var studio = new Facts();
            if (!d.Unavailable.Contains("matches") && d.Home is { Played: > 0 } h && d.Away is { Played: > 0 } a &&
                h.Played + a.Played == t.Played && h.Won + a.Won == t.Won)
            {
                studio.Items.Add((ko ? "홈 승률" : "Home win rate", s.Decimal(100d * h.Won / h.Played) + "%"));
                studio.Items.Add((ko ? "원정 승률" : "Away win rate", s.Decimal(100d * a.Won / a.Played) + "%"));
                yield return studio;
                yield return new Note { Text = ko ? "리그에서 승리를 더 자주 거둔 쪽은 홈일까, 원정일까?" : "Where did the team win more often?" };
            }
            else
            {
                studio.Items.Add((ko ? "경기당 득점" : "Goals per game", s.Decimal((double)t.GoalsFor / t.Played)));
                studio.Items.Add((ko ? "경기당 실점" : "Conceded per game", s.Decimal((double)t.GoalsAgainst / t.Played)));
                yield return studio;
                yield return new Note { Text = ko ? "리그에서 한 경기 평균 몇 골을 넣고 몇 골을 내줬을까?" : "How did scoring compare to conceding per league game?" };
            }

            var moves = new Facts();
            if (!d.Unavailable.Contains("transfers"))
            {
                bool Recorded(TransferDeal x) => x.Date == null || d.Date == null || x.Date.Value.Date <= d.Date.Value.Date;
                int arrivals = d.Arrivals.Count(Recorded), departures = d.Departures.Count(Recorded);
                if (arrivals > 0) moves.Items.Add((ko ? "합류" : "Arrivals", arrivals.ToString()));
                if (departures > 0) moves.Items.Add((ko ? "이탈" : "Departures", departures.ToString()));
            }
            bool players = !d.Unavailable.Contains("players");
            var ends = players && d.Date is DateTime date ? d.Squad.Where(p => p.LoanIn != true &&
                !string.IsNullOrWhiteSpace(p.Name) && p.ContractEnd is DateTime end &&
                end.Date >= date.Date && (end.Date - date.Date).TotalDays <= 365).OrderBy(p => p.ContractEnd).ToList() : null;
            if (ends?.Count > 0) moves.Items.Add((ko ? "365일 내 만료" : "Due in 365 days", ends.Count.ToString()));
            if (moves.Items.Count > 0)
            {
                yield return Page(4, ko ? "이적·계약" : "Transfers & contracts");
                yield return moves;
                if (ends != null)
                    foreach (var p in ends) yield return new Note { Text = p.Name + " · " + s.Date(p.ContractEnd) };
            }

            var mvp = d.PlayerOfTheSeason;
            if (players && mvp != null && !mvp.JoinedMidSeason && !mvp.LoanedOut && mvp.Appearances > 0 &&
                mvp.AverageRating > 0 && mvp.AverageRating <= 10 && !string.IsNullOrWhiteSpace(mvp.Name))
            {
                yield return Page(5, ko ? "평점 · 시즌 MVP" : "Ratings · Season MVP");
                var rating = new Facts();
                rating.Items.Add((ko ? "시즌 평균 평점" : "Season rating", s.Decimal(mvp.AverageRating)));
                rating.Items.Add((ko ? "시즌 출전" : "Appearances", mvp.Appearances.ToString()));
                yield return rating;
                yield return new Note { Text = mvp.Name };
            }
        }
    }
}
