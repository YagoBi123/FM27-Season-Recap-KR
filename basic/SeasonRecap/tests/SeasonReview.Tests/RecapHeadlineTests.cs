using System;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public sealed class RecapHeadlineTests
    {
        private static SeasonData Season()
        {
            var d = new SeasonData
            {
                Club = "한강", Season = "2028/29", Date = new DateTime(2029, 6, 1), SeasonComplete = true,
                Total = new LeagueRecord { Played = 5, Won = 4, Drawn = 1, GoalsFor = 12, GoalsAgainst = 2 },
                LeaguePosition = 6, LeagueSize = 20, MediaPrediction = 9, PointsFromTable = 10,
                LongestUnbeatenRun = 5, CompetitiveMatches = 6,
                StadiumCapacity = 10000, AverageAttendance = 8500, FeesPaid = 100
            };
            foreach (var (gf, ga) in new[] { (3, 0), (1, 1), (2, 1), (4, 0), (2, 0), (3, 2) })
                d.Matches.Add(new MatchResult { Date = new DateTime(2029, 5, 1).AddDays(4 * d.Matches.Count),
                    Opponent = "남산", League = d.Matches.Count < 5, GoalsFor = gf, GoalsAgainst = ga });
            d.BiggestWin = d.Matches[3];
            d.Players.Add(new PlayerSeason { Name = "한별", Appearances = 6, Goals = 5 });
            d.Players.Add(new PlayerSeason { Name = "정민", Appearances = 5, Goals = 4 });
            d.Arrivals.Add(new TransferDeal { Player = "정민", Fee = 80 });
            d.Arrivals.Add(new TransferDeal { Player = "다온", Fee = 20 });
            return d;
        }

        [Fact]
        public void UsesLeagueResultsAndAllCompetitionGoalsWithoutMixingThem()
        {
            var d = Season();
            d.Matches.Add(new MatchResult { Friendly = true, GoalsFor = 8 });
            Assert.Equal("리그 마지막 5경기에서 4승 1무로 승점 13점을 챙겼다.", ReportBuilder.RecapHeadline("home", d));
            Assert.Contains("15골 중 60%", ReportBuilder.RecapHeadline("players", d));
            Assert.Contains("예상보다 3계단 높다", ReportBuilder.RecapHeadline("table", d));
            Assert.Contains("80%", ReportBuilder.RecapHeadline("market", d));
            Assert.Contains("85%", ReportBuilder.RecapHeadline("club", d));
            Assert.Contains("남산전", ReportBuilder.RecapHeadline("story", d));
            d.Date = new DateTime(2029, 5, 31);
            Assert.StartsWith("리그 최근", ReportBuilder.RecapHeadline("home", d));
        }

        [Fact]
        public void NoPlaceholderOrInventedClaimsFromPartialRecords()
        {
            Assert.Empty(ReportBuilder.BuildRecapHeadlines(new SeasonData()));
            Assert.Null(ReportBuilder.RecapHeadline("unknown", Season()));
            Assert.Null(ReportBuilder.RecapHeadline("home", null));
            var d = Season();
            d.Matches[1].Date = null;
            Assert.Null(ReportBuilder.RecapHeadline("home", d));
            d = Season();
            d.Total.GoalsFor++;
            Assert.Null(ReportBuilder.RecapHeadline("home", d));
            d.Unavailable.Add("matches");
            Assert.Null(ReportBuilder.RecapHeadline("story", d));
            d.AverageAttendance = double.NaN;
            Assert.Null(ReportBuilder.RecapHeadline("club", d));
            d.MediaPrediction = 21;
            Assert.Null(ReportBuilder.RecapHeadline("table", d));
            d.Arrivals[0].Player = "미확인";
            Assert.Null(ReportBuilder.RecapHeadline("market", d));
        }

        [Fact]
        public void ScorersNeedTwoDistinctEligiblePlayersAndConsistentTotals()
        {
            var d = Season();
            d.Players[1].JoinedMidSeason = true;
            Assert.Null(ReportBuilder.RecapHeadline("players", d));
            d.Players[1].JoinedMidSeason = false;
            d.Players[0].PersonId = d.Players[1].PersonId = 7;
            Assert.Null(ReportBuilder.RecapHeadline("players", d));
            d.Players[0].PersonId = 8;
            d.Players[0].Goals = 12;
            Assert.Null(ReportBuilder.RecapHeadline("players", d));
            d.Players[0].Goals = 5;
            d.Players.Add(new PlayerSeason { Name = "민재", Appearances = 6, Goals = 4 });
            Assert.Null(ReportBuilder.RecapHeadline("players", d));
        }

        [Fact]
        public void SameReadSharesUniqueLinesButARefreshDoesNot()
        {
            var d = Season();
            d.Total.Played++; d.Total.Lost++; d.Total.GoalsAgainst++;
            d.Matches.Insert(0, new MatchResult { League = true, GoalsAgainst = 1, Date = new DateTime(2029, 4, 28) });
            d.CompetitiveMatches++;
            d.SeasonComplete = false;
            for (int i = 0; i < 3; i++) d.Upcoming.Add(new MatchResult { Date = d.Date.Value.AddDays(i * 3 + 1) });
            var doc = new ReportDocument { Data = d };
            var lines = doc.RecapHeadlines;
            Assert.Same(lines, doc.RecapHeadlines);
            Assert.Contains("7일", lines["next"]);
            Assert.Contains("무패", lines["honours"]);
            Assert.Equal(8, lines.Values.Distinct().Count());
            Assert.Empty(new ReportDocument { Data = new SeasonData() }.RecapHeadlines);
        }
    }
}
