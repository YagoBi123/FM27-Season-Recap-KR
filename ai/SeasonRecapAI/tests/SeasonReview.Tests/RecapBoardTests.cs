using System;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public class RecapBoardTests
    {
        private static RecapBoard Page(SeasonData d, string language = "ko") =>
            RecapBoard.Build(new ReportDocument { Data = d }, TestData.Load(language));

        private static BoardBox Box(RecapBoard board, string id) => Assert.Single(board.Boxes, x => x.Id == id);

        [Fact]
        public void BlankAndOpeningWeekNeverInventAnObjectiveOrTrend()
        {
            Assert.Empty(Page(null).Tiles);
            Assert.Empty(Page(new SeasonData()).Boxes);
            var d = new SeasonData { LeaguePosition = 4, Club = "City" };
            d.Matches.Add(new MatchResult { League = true, Date = new DateTime(2027, 8, 1), Opponent = "Town", GoalsFor = 1 });
            var b = Page(d);
            Assert.Equal("W", Assert.Single(b.Tiles, t => t.Form != null).Form);
            Assert.DoesNotContain(b.Tiles, t => t.Page == 6);
            Assert.DoesNotContain(b.Boxes, x => x.Id == "trend" || x.Id == "transfers" || x.Id == "next");
            Assert.Equal("City", Assert.Single(Box(b, "leaders").Rows).Cells[1]);
        }

        [Theory]
        [InlineData("en")]
        [InlineData("ko")]
        [InlineData("tr")]
        public void OfficialPointsAndRoundOneDriveTheSummary(string language)
        {
            var d = new SeasonData
            {
                Club = "City", Division = "Championship", LeagueSize = 24, LeaguePosition = 5, PointsFromTable = 9,
                Total = new LeagueRecord { Played = 6, Won = 4, Drawn = 1, Lost = 1, GoalsFor = 12, GoalsAgainst = 5 }
            };
            for (int i = 24; i > 0; i--)
                d.Standings.Add((i == 5 ? "City" : "Team " + i, i, i == 5 ? d.Total : new LeagueRecord(), 14 - i));
            var day = new DateTime(2027, 8, 1);
            for (int i = 5; i >= 0; i--)
                d.Matches.Add(new MatchResult { League = true, Opponent = "Team " + (i + 6), Date = day.AddDays(i * 7),
                    GoalsFor = i == 1 ? 0 : 1, GoalsAgainst = i == 1 || i == 2 ? 1 : 0 });
            d.Matches.Add(new MatchResult { Date = day.AddDays(37), Friendly = true, GoalsAgainst = 4 });
            d.Objectives.Add(new Objective { Name = "Cup target", Competition = "Cup", BoardView = "B" });
            d.Objectives.Add(new Objective { Name = "League target", Competition = d.Division, BoardView = "On track" });
            d.Players.Add(new PlayerSeason { Name = "Loan", LoanedOut = true, Appearances = 6, Goals = 10 });
            d.Players.Add(new PlayerSeason { Name = "Swan", Appearances = 6, Goals = 4 });
            d.PositionHistory.Add(new PositionPoint { Date = day, Position = 8 });
            d.PositionHistory.Add(new PositionPoint { Date = day.AddDays(14), Position = 7 });
            var b = Page(d, language);
            Assert.Equal(6, b.Tiles.Count);
            Assert.Equal("▲ 3", b.Tiles[0].Hint);
            Assert.Equal("9", b.Tiles[1].Value);
            Assert.Equal("LDWWW", b.Tiles[4].Form);
            Assert.Equal("good", b.Tiles[5].Tone);
            Assert.Contains("League target", b.Tiles[5].Label);
            Assert.Equal("Swan", Box(b, "leaders").Rows.First().Cells[1]);
            Assert.Equal(7, Box(b, "league").Rows.Count);
            Assert.Equal("9", Assert.Single(Box(b, "league").Rows, r => r.Tone == "us").Cells.Last());
            Assert.Equal(3, Box(b, "recent").Rows.Count);
            Assert.Equal(new[] { (1, 8), (3, 7), (6, 5) }, b.Trend.ToArray());
            Assert.True(b.BandStart > 0 && b.BandEnd > b.BandStart);
            Assert.All(b.Boxes, box => Assert.DoesNotContain("[", box.Title));
            d.PositionHistory.RemoveAt(0);
            Assert.Empty(Page(d, language).Tiles[0].Hint);
        }

        [Fact]
        public void TruncatedScheduleHasNoRunInTotalAndKnockoutUsesAggregate()
        {
            var d = new SeasonData { LeagueFixturesRemaining = 5, LeagueSize = 12 };
            for (int i = 1; i <= 4; i++)
            {
                d.Standings.Add(("Team " + i, i, null, 10 - i));
                d.Upcoming.Add(new MatchResult { Opponent = "Team " + i, League = true, Date = new DateTime(2027, 1, i) });
            }
            d.Cups.Add(new CupRun { Competition = "Cup", LastMatch = new MatchResult
            {
                Stage = "Semi-final", SecondLeg = true, GoalsFor = 1, GoalsAgainst = 0, AggregateFor = 1, AggregateAgainst = 2
            } });
            var b = Page(d);
            Assert.Equal(3, Box(b, "next").Rows.Count);
            Assert.Null(Box(b, "next").Hint);
            Assert.Equal("bad", Assert.Single(Box(b, "comps").Rows).Tone);
            d.LeagueFixturesRemaining = 4;
            Assert.Contains("4경기", Box(Page(d), "next").Hint);
            d.SeasonComplete = true;
            Assert.DoesNotContain(Page(d).Boxes, box => box.Id == "next");
        }

        [Fact]
        public void NeverCallAWinningPlayoffFinalARunnerUpOrAGroupLossAnElimination()
        {
            var d = new SeasonData { SeasonComplete = true };
            d.Cups.Add(new CupRun { Competition = "League", PlayOff = true,
                LastMatch = new MatchResult { Stage = "Final", GoalsFor = 2, GoalsAgainst = 1 } });
            Assert.Null(Assert.Single(Box(Page(d), "comps").Rows).Tone);
            d.SeasonComplete = false;
            d.Cups.Clear();
            d.Cups.Add(new CupRun { Competition = "Cup",
                LastMatch = new MatchResult { Stage = "Group stage", GoalsAgainst = 1 } });
            Assert.Null(Assert.Single(Box(Page(d), "comps").Rows).Tone);
        }

        [Fact]
        public void OfficialZonesDoNotExtendIntoAnEstimatedSeventhPlace()
        {
            var d = new SeasonData { Division = "Championship", LeagueSize = 24 };
            for (int i = 1; i <= 8; i++)
            {
                d.Standings.Add(("Team " + i, i, null, 30 - i));
                if (i <= 6) d.TeamZones["Team " + i] = i == 1 ? "champion" : i == 2 ? "up" : "playoff";
            }
            Assert.Equal(6, Page(d).BandEnd);
        }

        [Theory]
        [InlineData("en")]
        [InlineData("ko")]
        [InlineData("tr")]
        public void ScheduleUsesAiLanguageFilesAndProjectionUsesDisplayCurrency(string language)
        {
            var s = TestData.Load(language);
            var d = new SeasonData { BalanceEnd = -25 };
            d.Upcoming.Add(new MatchResult { Opponent = "City", League = true, Date = new DateTime(2027, 1, 1) });
            var source = new PanelModel { Document = new ReportDocument { Data = d } };
            var projected = RecapNavigation.Project(source, s, amount => amount == 25 ? "USD 25" : "unexpected");
            Assert.Equal("-USD 25", Assert.Single(Box(projected.Board, "finance").Rows).Cells[1]);
            Assert.True(s.Has("rcfm.b.next"));
            Assert.True(s.Has("rcfm.b.fixtures"));
            Assert.Equal(s.Get("rcfm.b.next"), Box(projected.Board, "next").Title);
            Assert.Contains(projected.Board.Focus, line => line.Contains(s.Get("rcfm.b.fixtures")));
        }

        [Fact]
        public void MostValuableMovesShareThreeSlotsAndZeroBudgetSurvives()
        {
            var d = new SeasonData { TransferBudget = 0, WeeklyWages = 110, WeeklyWageBudget = 100 };
            d.Players.Add(new PlayerSeason { PersonId = 3, Name = "Smith", Appearances = 4, Goals = 2 });
            d.Players.Add(new PlayerSeason { PersonId = 4, Name = "Smith", Appearances = 1 });
            d.Arrivals.Add(new TransferDeal { PersonId = 3, Player = "Smith", Fee = 50000 });
            d.Arrivals.Add(new TransferDeal { Player = "Free" });
            d.Departures.Add(new TransferDeal { Player = "Jones", Fee = 75000, NowApps = 6, NowGoals = 3 });
            d.Departures.Add(new TransferDeal { Player = "Taylor", Fee = 1000 });
            var b = Page(d);
            var rows = Box(b, "transfers").Rows;
            Assert.Equal(new[] { "Jones", "Smith", "Taylor" }, rows.Select(r => r.Cells[0]).ToArray());
            Assert.Contains("3골", rows[0].Cells[3]);
            Assert.Contains("2골", rows[1].Cells[3]);
            var cash = Box(b, "finance").Rows;
            Assert.Equal("£0", cash[0].Cells[1]);
            Assert.Equal("bad", cash[1].Tone);
        }
    }
}
