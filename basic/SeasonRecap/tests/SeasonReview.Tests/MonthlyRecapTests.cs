using System;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public class MonthlyRecapTests
    {
        private static readonly DateTime November = new(2027, 11, 1);
        private static MatchResult Match(int day, int scored, int against, bool league = true) =>
            new() { Date = November.AddDays(day - 1), Opponent = "Team " + day,
                League = league, GoalsFor = scored, GoalsAgainst = against };

        [Fact]
        public void OfficialFixturesGroupByCalendarMonthAndOnlyLeagueFixturesEarnPoints()
        {
            var d = new SeasonData { Date = November.AddMonths(1) };
            d.Matches.AddRange(new[]
            {
                Match(0, 1, 2), Match(20, 3, 1), Match(3, 1, 1), Match(12, 4, 0, false), Match(33, 8, 0),
                new MatchResult { Date = November, Friendly = true, GoalsAgainst = 4 },
                new MatchResult { GoalsFor = 6 }
            });
            var view = MonthlyRecap.Build(d, TestData.Load("ko"), November.AddDays(20), null);
            Assert.Equal(new[] { November.AddMonths(-1), November }, MonthlyRecap.Available(d, null).ToArray());
            Assert.Equal(new[] { 3, 12, 20 }, view.This.Games.Select(g => g.Date.Value.Day).ToArray());
            Assert.Equal(2, view.This.Wins);
            Assert.Equal(1, view.This.Draws);
            Assert.Equal(0, view.This.Losses);
            Assert.Equal(8, view.This.Goals);
            Assert.Equal(2, view.This.Against);
            Assert.Equal(1, view.This.Clean);
            Assert.Equal(4, view.This.Points);
            Assert.Equal(2, view.This.LeagueGames);
            Assert.Equal(2.0, view.This.Ppg.Value);
            Assert.Single(view.Previous.Games);
            Assert.Equal("Team 12", view.This.Best.Opponent);
            Assert.Null(view.Star);
            Assert.Empty(view.Scorers);
            Assert.Contains("무패", view.Title);
            Assert.DoesNotContain("순위", view.Summary);
        }

        [Theory]
        [InlineData("ko")]
        [InlineData("en")]
        [InlineData("tr")]
        public void ToastHeadlineMatchesUnbeatenPageWithRankAndScorer(string language)
        {
            var d = new SeasonData { Date = November.AddMonths(1), LeaguePosition = 2 };
            d.Matches.AddRange(new[] { Match(1, 2, 1), Match(4, 1, 1), Match(10, 4, 0), Match(14, 3, 0) });
            d.PositionHistory.Add(new PositionPoint { Date = November.AddDays(-1), Position = 5 });
            var month = new MonthBook.Month { month = "2027-11" };
            month.players.Add(new MonthBook.Line { name = "Swan", apps = 4, goals = 7, assists = 1, rating = 8.02 });
            month.players.Add(new MonthBook.Line { name = "Sub", apps = 1, goals = 1, rating = 9.9 });
            var months = new[] { month };
            var s = TestData.Load(language);
            var view = MonthlyRecap.Build(d, s, November, months);
            Assert.Equal(view.Title, MonthlyRecap.Headline(d, s, November, months));
            Assert.Contains(s.Ordinal(2), view.Title);
            Assert.Contains("Swan", view.Title);
            Assert.Contains("7", view.Title);
            Assert.DoesNotContain("{", view.Title);
            Assert.DoesNotContain("[", view.Title);
            Assert.Equal(5, view.RankFrom.Value);
            Assert.True(view.ByRating);
            Assert.Equal("Swan", view.Star.name);
            Assert.Equal("Sub", view.Ratings[0].name);
        }

        [Fact]
        public void WinlessRunIsContiguousAndStarFallsBackToMonthlyGoalContributions()
        {
            var d = new SeasonData { Date = November.AddMonths(1) };
            d.Matches.AddRange(new[] { Match(2, 0, 0), Match(8, 2, 1), Match(11, 1, 2), Match(18, 1, 1), Match(20, 0, 2) });
            var month = new MonthBook.Month { month = "2027-11" };
            month.players.Add(new MonthBook.Line { name = "Kim", apps = 3, goals = 1, rating = 8.4 });
            month.players.Add(new MonthBook.Line { name = "Park", apps = 2, assists = 2, rating = 7.4 });
            var view = MonthlyRecap.Build(d, TestData.Load("ko"), November, new[] { month });
            Assert.False(view.ByRating);
            Assert.Equal("Park", view.Star.name);
            Assert.Equal("Kim", Assert.Single(view.Scorers).name);
            Assert.Contains("3경기 연속 무승", view.Title);
            Assert.Equal(2, view.Concerns.Count);
        }

        [Fact]
        public void DecemberLooksAheadToJanuaryAndNeverBorrowsAnotherMonthsPlayersOrLaterRank()
        {
            var december = November.AddMonths(1);
            var january = december.AddMonths(1);
            var d = new SeasonData { Date = january.AddDays(7), LeaguePosition = 1 };
            d.Matches.AddRange(new[] { Match(33, 0, 2, false), Match(65, 4, 1) });
            d.Upcoming.Add(new MatchResult { Date = january.AddDays(12), Opponent = "Leeds" });
            d.Upcoming.Add(new MatchResult { Date = january.AddDays(15), Opponent = "Other" });
            d.Upcoming.Add(new MatchResult { Date = january.AddDays(18), Friendly = true });
            d.Upcoming.Add(new MatchResult { Date = january.AddMonths(1) });
            d.Standings.Add(("Leeds", 3, null, null));
            var month = new MonthBook.Month { month = "2027-11" };
            month.players.Add(new MonthBook.Line { name = "October", goals = 10, apps = 5 });
            var view = MonthlyRecap.Build(d, TestData.English(), december, new[] { month });
            Assert.Null(view.Star);
            Assert.Null(view.This.Ppg);
            Assert.Null(view.RankTo);
            Assert.Equal(2, view.Fixtures.Count);
            Assert.Equal(3, view.Fixtures[0].Rank.Value);
            Assert.Null(view.Fixtures[1].Rank);
        }

        [Fact]
        public void AHistoricalPageDoesNotSubstituteTodaysRankEvenBeforeOurNextGame()
        {
            var d = new SeasonData { Date = November.AddMonths(1).AddDays(12), LeaguePosition = 9 };
            d.Matches.AddRange(new[] { Match(2, 3, 1), Match(16, 0, 1) });
            d.PositionHistory.Add(new PositionPoint { Date = November.AddDays(-1), Position = 4 });
            d.PositionHistory.Add(new PositionPoint { Date = November.AddDays(29), Position = 2 });
            var view = MonthlyRecap.Build(d, TestData.Load("ko"), November, null);
            Assert.Equal(2, view.RankTo.Value);
            Assert.Contains("2위", view.Title);
            Assert.DoesNotContain("9위", view.Summary);
        }

        [Fact]
        public void MilestonesReuseOnlyTheExistingNearRows()
        {
            var table = new Table();
            table.Rows.Add(new[] { "Done", "50 goals", "Achieved" });
            table.Rows.Add(new[] { "Near", "100 games", "2 to go" });
            table.CellTones[(1, 2)] = "soon";
            var document = new ReportDocument();
            document.Sections.Add(new ReportSection().Add(new Subheading { Key = "mile.title" }).Add(new Note()).Add(table));
            Assert.Equal("Near", Assert.Single(MonthlyRecap.Near(document))[0]);
            Assert.Empty(MonthlyRecap.Near(null));
        }
    }
}
