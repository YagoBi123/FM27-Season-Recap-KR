using System;
using System.Collections.Generic;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public class HalfRecapTests
    {
        private static HalfRecap Page(SeasonData d) => HalfRecap.Build(d, TestData.Load("ko"), TestData.Money);

        [Fact]
        public void MissingFieldsStayHiddenEvenWhenTheLeagueHasStarted()
        {
            var d = new SeasonData { Date = new DateTime(2027, 1, 1), Season = "2026/27", CompetitiveMatches = 24 };
            d.Players.Add(new PlayerSeason { Name = "Unknown" });
            d.Arrivals.Add(new TransferDeal { Player = "Unknown" });
            d.Injuries.Add(new InjuryRecord { Player = "Unknown", Active = true });
            var page = Page(d);
            Assert.Empty(page.Checklist);
            Assert.Empty(page.Schedule);
            Assert.Empty(page.Tiles);
            Assert.Null(Assert.Single(page.Arrivals).Apps);
            Assert.Null(page.Grade);
            Assert.Null(page.Mvp);
            Assert.DoesNotContain("0경기", page.Subline);
        }

        [Fact]
        public void RawMissingMinutesAreDifferentFromAnExplicitZero()
        {
            var raw = TestData.Season();
            var players = raw.Items(SeasonSpec.Players);
            players[0].Values.Remove("Minutes.PropertyValue");
            var d = SeasonDataBuilder.Build(raw, _ => { });
            var little = Assert.Single(Page(d).Checklist, c => c.Key == "minutes");
            Assert.DoesNotContain(little.Lines, x => x.Contains("Striker One"));
            Assert.Contains(little.Lines, x => x.Contains("Unused Five") && x.Contains("0분"));
            Assert.Contains(little.Lines, x => x.Contains("Sub Three") && x.Contains("120분"));
        }

        [Fact]
        public void ContractCutoffUsesTheGameDayAndBudgetsAreIndependent()
        {
            var day = new DateTime(2027, 1, 31);
            var d = new SeasonData { Date = day, WageBudgetRemaining = 0 };
            d.Players.Add(new PlayerSeason { Name = "Edge", ContractEnd = day.AddMonths(6), Minutes = 199 });
            d.Players.Add(new PlayerSeason { Name = "Later", ContractEnd = day.AddMonths(6).AddDays(1), Minutes = 200 });
            d.Players.Add(new PlayerSeason { Name = "Expired", ContractEnd = day.AddDays(-1) });
            d.Players.Add(new PlayerSeason { Name = "On loan", LoanedOut = true, ContractEnd = day, Minutes = 130 });
            var items = Page(d).Checklist;
            Assert.Contains("Edge", Assert.Single(Assert.Single(items, c => c.Key == "contracts").Lines));
            Assert.Contains("Edge", Assert.Single(Assert.Single(items, c => c.Key == "minutes").Lines));
            Assert.Contains("주급", Assert.Single(Assert.Single(items, c => c.Key == "budget").Lines));
            d.Date = null;
            Assert.DoesNotContain(Page(d).Checklist, c => c.Key == "contracts");
        }

        [Fact]
        public void DepthCountsOnlyKnownLinesAndDistinctActiveInjuries()
        {
            var d = new SeasonData();
            for (uint i = 1; i <= 5; i++) d.Players.Add(new PlayerSeason { PersonId = i, Name = "D" + i, PositionLine = 1 });
            d.Injuries.Add(new InjuryRecord { Player = "D2", Active = false });
            Assert.Empty(Page(d).Checklist);
            d.Injuries.Add(new InjuryRecord { PersonId = 1, Player = "D1", Active = true });
            d.Injuries.Add(new InjuryRecord { Player = "D1", Active = true });
            var line = Assert.Single(Assert.Single(Page(d).Checklist).Lines);
            Assert.Contains("수비 5명 중 1명 부상", line);
        }

        [Fact]
        public void ComparisonUsesTheSameLeagueAndRoundAndTheMonthlyGrade()
        {
            var d = new SeasonData
            {
                Season = "2026/27", Date = new DateTime(2027, 1, 1), Division = "A", LeaguePosition = 2,
                Total = new LeagueRecord { Played = 23, Won = 14, Drawn = 5, Lost = 4, GoalsFor = 47, GoalsAgainst = 26 },
                PointsFromTable = 46, LeagueFixturesRemaining = 23
            };
            d.PastSeasons.Add(new SeasonSnapshot
            {
                Season = "2025/26", Division = "A", Played = 46,
                PointsByMatch = Enumerable.Range(1, 46).Select(n => n + n / 2).ToList()
            });
            var page = Page(d);
            Assert.True(page.Midpoint);
            Assert.Equal("B+", page.Grade);
            Assert.Equal(4, page.Tiles.Count);
            Assert.Equal("46", page.Tiles[1].Value);
            Assert.Contains("+13", page.Subline);
            Assert.Contains("23경기", page.Subline);
            d.PastSeasons[0].Division = "B";
            Assert.DoesNotContain("+13", Page(d).Subline);
            d.PastSeasons[0].Division = "A";
            d.PastSeasons[0].PointsByMatch.RemoveAt(0);
            d.Date = d.Date.Value.AddDays(14);
            Assert.DoesNotContain("+13", Page(d).Subline);
            Assert.False(Page(d).Midpoint);
        }

        [Fact]
        public void CupGamesCountInTheBusiestSpellButNotTheLeagueSplit()
        {
            var day = new DateTime(2027, 1, 15);
            var d = new SeasonData { LeagueFixturesRemaining = 2 };
            d.Standings.Add(("A", 6, null, null));
            d.Standings.Add(("B", 7, null, null));
            d.Upcoming.Add(new MatchResult { League = true, Opponent = "B", Date = day.AddDays(8) });
            d.Upcoming.Add(new MatchResult { League = true, Opponent = "A", Date = day, Home = true });
            d.Upcoming.Add(new MatchResult { Opponent = "A", Date = day.AddDays(4) });
            d.Upcoming.Add(new MatchResult { Friendly = true, Date = day.AddDays(6) });
            var rows = Page(d).Schedule;
            Assert.Equal("1경기", rows[0].Value);
            Assert.Equal("1 / 1", rows[1].Value);
            Assert.Equal("1/15-1/23 / 3경기", rows[2].Value);
            d.Standings.Clear();
            Assert.DoesNotContain(Page(d).Schedule, row => row.Label.Contains("6위"));
        }

        [Fact]
        public void CalendarYearHalfUsesAJulyWindowAndOnlyOfficialLeagueResults()
        {
            var d = new SeasonData { Season = "2027", Date = new DateTime(2027, 7, 1) };
            d.Matches.Add(new MatchResult { League = true, Home = true, GoalsFor = 2 });
            d.Matches.Add(new MatchResult { League = true, GoalsFor = 1, GoalsAgainst = 1 });
            d.Matches.Add(new MatchResult { League = true, Friendly = true, GoalsAgainst = 8 });
            d.Matches.Add(new MatchResult { PlayOff = true, GoalsFor = 6 });
            d.Matches.Add(new MatchResult { GoalsAgainst = 2 });
            var page = Page(d);
            Assert.True(page.Midpoint);
            Assert.Equal("B+", page.Grade);
            Assert.Equal("1승 0무 0패", page.Results[0].Value);
            Assert.Equal("0승 1무 0패", page.Results[1].Value);
            Assert.Equal("+2", page.Tiles.Last().Value);
        }

        [Fact]
        public void SigningsMatchByIdentityAndExcludeFutureDeals()
        {
            var d = new SeasonData { Date = new DateTime(2027, 1, 2), Season = "2026/27", CompetitiveMatches = 20 };
            d.Players.Add(new PlayerSeason { Name = "Lee", PersonId = 1, Starts = 2, Appearances = 6, AverageRating = 6.7 });
            d.Players.Add(new PlayerSeason { Name = "Lee", PersonId = 2, Starts = 12, Appearances = 18, AverageRating = 7.3 });
            d.Arrivals.Add(new TransferDeal { Player = "Lee", PersonId = 1 });
            d.Arrivals.Add(new TransferDeal { Player = "Lee", PersonId = 2 });
            d.Arrivals.Add(new TransferDeal { Player = "Lee" });
            d.Arrivals.Add(new TransferDeal { Player = "Future", Date = d.Date.Value.AddDays(1) });
            var page = Page(d);
            Assert.Equal(3, page.Arrivals.Count);
            Assert.True(page.Arrivals[0].Starter);
            Assert.False(page.Arrivals[1].Starter);
            Assert.Null(page.Arrivals[2].Apps);
            Assert.Equal((uint?)2, page.Mvp.PersonId);
        }
    }
}
