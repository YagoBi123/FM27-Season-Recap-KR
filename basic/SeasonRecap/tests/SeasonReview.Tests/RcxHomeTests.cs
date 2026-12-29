using System;
using System.Linq;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    public sealed class RcxHomeTests
    {
        private static readonly DateTime Today = new DateTime(2029, 5, 25);

        private static MatchResult Game(int day, int gf, int ga, bool home = true, bool league = true) =>
            new MatchResult { Date = Today.AddDays(day), GoalsFor = gf, GoalsAgainst = ga,
                Opponent = "상대", Home = home, League = league };

        private static RecapRcx.HomeView Project(SeasonData data, SeasonChart chart = null)
        {
            var doc = new ReportDocument { Data = data };
            if (chart != null) doc.Sections.Add(new ReportSection { Id = "league" }.Add(chart));
            var model = new PanelModel { Document = doc };
            var page = RecapRcx.For(model, null).Home;
            Assert.Same(page, RecapRcx.For(model, null).Home);
            return page;
        }

        [Theory]
        [InlineData("강등 피하기", 24, 21)]
        [InlineData("하위권", 10, 8)]
        [InlineData("중위권", 10, 6)]
        [InlineData("잔류", 20, 11)]
        [InlineData("플레이오프 진출", 24, 6)]
        [InlineData("리그 우승", 24, 1)]
        [InlineData("경쟁력 유지", 24, null)]
        [InlineData("우승", 4, null)]
        public void GoalUsesDivisionAndLrTarget(string label, int size, int? expected)
        {
            var d = new SeasonData { Division = "리그", LeagueSize = size, LeaguePosition = 3 };
            d.Objectives.Add(new Objective { Competition = "컵", Name = "우승" });
            d.Objectives.Add(new Objective { Competition = "리그", Name = label });
            var v = Project(d);
            Assert.Equal(label, v.Goal);
            Assert.Equal(expected, v.Target);
            Assert.Empty(v.Rail);
            d.LeagueFromFixtures = true;
            Assert.Null(Project(d).Target);
        }

        private static SeasonData Table()
        {
            var d = new SeasonData { Club = "팀5", Division = "리그", LeaguePosition = 5, LeagueSize = 24,
                PointsFromTable = 3, Date = Today };
            d.Matches.Add(Game(-5, 1, 0));
            for (int i = 24; i >= 1; i--)
                d.Standings.Add(("팀" + i, i, new LeagueRecord { Played = 1, Won = 1 }, 3));
            d.TeamZones["팀2"] = "up";
            d.TeamZones["팀24"] = "down";
            return d;
        }

        [Fact]
        public void GoalUsesFirstMarkedDownPosition()
        {
            var d = Table(); // input in descending rank order, only 24th marked
            d.Objectives.Add(new Objective { Competition = d.Division, Name = "강등 피하기" });
            Assert.Equal(23, Project(d).Target);
            d.TeamZones["팀23"] = "down";
            Assert.Equal(22, Project(d).Target);
            d.TeamZones["팀22"] = "down";
            d.TeamZones["팀21"] = "down";
            Assert.Equal(20, Project(d).Target);
            d.TeamZones.Clear();
            Assert.Equal(21, Project(d).Target);

            d = Table();
            d.Division = "Championship";
            d.Objectives.Add(new Objective { Competition = d.Division, Name = "강등 피하기" });
            Assert.Equal(21, Project(d).Target); // only 24th confirmed, others still in play
            foreach (var row in d.Standings) row.Record.Played = 46;
            for (int i = 0; i < 45; i++) d.Matches.Add(Game(-6 - i, 0, 1));
            Assert.Equal(23, Project(d).Target); // completed table has only 24th marked
        }

        [Fact]
        public void RailRequiresCompleteUniquePositionsAndOneConsistentClub()
        {
            var d = Table();
            var v = Project(d);
            Assert.Equal(24, v.Rail.Length);
            Assert.Equal("up", v.Rail[1]);
            Assert.Equal("down", v.Rail[23]);
            Assert.Equal(5, v.Position);
            d.Standings.RemoveAt(0);
            Assert.Empty(Project(d).Rail);
            d.Standings.Add(("팀24", 23, new LeagueRecord(), 0));
            Assert.Empty(Project(d).Rail);
            d.Standings[^1] = (" 팀23 ", 24, new LeagueRecord(), 0);
            Assert.Empty(Project(d).Rail);
            d = Table();
            d.LeaguePosition = 4;
            Assert.Empty(Project(d).Rail);
            d = Table();
            d.Standings[19].Record.Played++;
            Assert.Empty(Project(d).Rail);
            d = Table();
            d.PointsFromTable = 1;
            v = Project(d);
            Assert.Empty(v.Rail);
            Assert.Equal(1, v.Points);
            Assert.Equal(3, v.RecentPoints);
        }

        [Fact]
        public void VenueAndRunKeepDifferentCompetitionScopesAndChronology()
        {
            var d = new SeasonData { Date = Today };
            for (int i = 0; i < 5; i++) d.Matches.Add(Game(-14 + i, 2, 0));
            d.Matches.Add(Game(-9, 0, 1, false));
            d.Matches.Add(Game(-8, 1, 1, false));
            d.Matches.Add(Game(-7, 1, 2, true, false)); // cup
            var playoff = Game(-6, 2, 0, false);
            playoff.PlayOff = true;
            d.Matches.Add(playoff);
            var friendly = Game(-5, 0, 5);
            friendly.Friendly = true;
            d.Matches.Add(friendly);
            d.Matches.Add(Game(1, 4, 1));
            var v = Project(d);
            Assert.Equal(6, v.Home.Played);
            Assert.Equal(83, v.Home.WinPercent);
            Assert.Equal(2.5, v.Home.Ppg);
            Assert.Equal(5, v.Home.LeaguePlayed);
            Assert.Equal(4, v.Home.Level);
            Assert.Equal("강철 요새", v.Home.Grade);
            Assert.Equal(5, v.Home.Recent.Length);
            Assert.Equal('L', v.Home.Recent[^1].Outcome);
            Assert.Equal(3, v.Away.Played);
            Assert.Equal(2, v.Away.LeaguePlayed);
            Assert.Null(v.Away.Level);
            Assert.Equal("WWWWLD", new string(v.Recent.Select(m => m.Outcome).ToArray()));
            Assert.Equal(13, v.RecentPoints);
            Assert.Equal(2.29, v.SeasonPpg);
            d.Matches[0].Date = null;
            Assert.Empty(Project(d).Recent);
            Assert.Contains("불완전", Project(d).RecentReason);
        }

        [Fact]
        public void WeatherIncludesCupsButOnlyRanksAlignedLeagueRounds()
        {
            var d = new SeasonData { Date = Today, LeaguePosition = 5, LeagueSize = 24 };
            d.Matches.Add(Game(-70, 2, 0)); // March
            d.Matches.Add(Game(-68, 3, 0, false, false));
            d.Matches.Add(Game(-42, 0, 1)); // April
            d.Matches.Add(Game(-39, 1, 1, false, false));
            d.Matches.Add(Game(-1, 1, 0)); // May
            var chart = new SeasonChart { Teams = 24 };
            chart.Rounds.Add(new ChartRound(1, 3, 4, 'W', ""));
            chart.Rounds.Add(new ChartRound(2, 3, 7, 'L', ""));
            chart.Rounds.Add(new ChartRound(3, 6, 6, 'W', ""));
            var v = Project(d, chart);
            Assert.Equal(new[] { "전승", "무승", "맑음" }, v.Months.Select(m => m.Weather));
            Assert.Equal(new int?[] { 4, 7, 5 }, v.Months.Select(m => m.Position));
            Assert.Equal(3, v.BestMonth);
            Assert.True(v.Months[^1].Current);
            chart.Rounds[1] = chart.Rounds[1] with { Outcome = 'W' };
            v = Project(d, chart);
            Assert.Null(v.Months[0].Position);
            Assert.Null(v.Months[1].Position);
            Assert.Equal(5, v.Months[2].Position);
            d.Date = Today.AddMonths(1);
            Assert.Equal(2, Project(d, chart).Months.Length);
        }

        [Fact]
        public void SharedSurnamesAreWarningsNotIdentifiers()
        {
            var d = new SeasonData();
            d.Players.Add(new PlayerSeason { PersonId = 1, Name = "Joe Smith" });
            d.Players.Add(new PlayerSeason { PersonId = 2, Name = "Adam Smith", SquadNumber = 10 });
            d.Players.Add(new PlayerSeason { PersonId = 3, Name = "Adam Smith", Position = "GK" });
            d.Players.Add(new PlayerSeason { PersonId = 4, Name = "Tom Smith", LoanedOut = true });
            d.Players.Add(new PlayerSeason { PersonId = 5, Name = "Smithson" });
            Assert.Equal("Joe Smith · Adam Smith #10 · Adam Smith (GK)", Assert.Single(Project(d).SharedNames));
        }

        [Fact]
        public void ContractCutoffsIncludeLoanMinutesButExcludeInboundAndOutboundLoans()
        {
            var d = new SeasonData { Date = Today };
            d.Players.Add(new PlayerSeason { Name = "In", Minutes = 1000, ContractEnd = Today, LoanIn = true });
            d.Players.Add(new PlayerSeason { Name = "Out", Minutes = 5000, ContractEnd = Today, LoanedOut = true });
            d.Players.Add(new PlayerSeason { Name = "A", Minutes = 299, ContractEnd = Today });
            d.Players.Add(new PlayerSeason { Name = "B", Minutes = 300, ContractEnd = Today });
            d.Players.Add(new PlayerSeason { Name = "C", Minutes = 301, ContractEnd = Today.AddDays(182) });
            d.Players.Add(new PlayerSeason { Name = "D", Minutes = 302, ContractEnd = Today.AddDays(183) });
            d.Players.Add(new PlayerSeason { Name = "E", Minutes = 303, ContractEnd = Today.AddDays(-1) });
            d.Players.Add(new PlayerSeason { Name = "F", Minutes = 304 });
            var v = Project(d);
            Assert.Equal(2, v.Contracts);
            Assert.Equal(1, v.UnknownContracts);
            d.Date = null;
            Assert.Null(Project(d).Contracts);
            Assert.Contains("날짜", Project(d).ContractReason);
            d.Date = Today;
            d.Players.ForEach(p => p.ContractEnd = null);
            Assert.Null(Project(d).Contracts);
            Assert.Contains("만료일", Project(d).ContractReason);
        }

        [Fact]
        public void MonthlyRatingAndActualAwardAreIndependentAndReportScoped()
        {
            var d = new SeasonData { Date = Today };
            d.Players.Add(new PlayerSeason { Name = "A", PersonId = 1, AverageRating = 8.9 });
            d.Players.Add(new PlayerSeason { Name = "B", PersonId = 2 });
            d.Players.Add(new PlayerSeason { Name = "C", PersonId = 3 });
            d.RecapMonth = new MonthBook.Month { month = "2029-05", current = true, from = "2029-05-04", to = "2029-05-25" };
            d.RecapMonth.players.Add(new MonthBook.Line { name = "A", id = 1, apps = 1, rating = 9.3 });
            d.RecapMonth.players.Add(new MonthBook.Line { name = "B", id = 2, apps = 2, rating = 7.8 });
            d.RecapMonth.players.Add(new MonthBook.Line { name = "C", id = 3, apps = 3, rating = 7.8, assists = 1 });
            d.Awards.Add(new SeasonAward { Recipient = "A", Name = "이달의 선수", Date = Today.AddDays(-1) });
            d.Awards.Add(new SeasonAward { Recipient = "B", Name = "이달의 선수", Date = Today.AddDays(1) });
            d.Awards.Add(new SeasonAward { Recipient = "C", Name = "이달의 감독", Date = Today });
            var v = Project(d);
            Assert.Equal("C · 7.80 · 3경기 · 4일부터", v.Rating);
            Assert.Equal("A · 이달의 선수", v.Award);
            d.RecapMonth.from = "not-a-date";
            Assert.Contains("기록이 없어요.", Project(d).Rating);
            d.RecapMonth.from = "2029-05-04";
            d.RecapMonth.current = false;
            Assert.Contains("기록이 없어요.", Project(d).Rating);
            d.RecapMonth.current = true;
            d.Date = Today.AddDays(1);
            Assert.Contains("기록이 없어요.", Project(d).Rating);
            d.Date = Today.AddMonths(1);
            Assert.Contains("기록이 없어요.", Project(d).Award);
            Assert.Contains("기록이 없어요.", Project(d).Rating);
            Assert.Equal("A · 이달의 선수", v.Award);
        }

        [Fact]
        public void SupplementalWinnerIsLabelledAndNeverOverridesTheGame()
        {
            var d = new SeasonData { Date = Today, Details = new SeasonDetails() };
            d.Details.Awards = new() { new SeasonAward { Date = Today, Name = "이달의 선수", Recipient = "추가" } };
            var local = Project(d);
            Assert.True(local.SupplementaryAward);
            Assert.Equal("추가 · 이달의 선수", local.Award);
            d.Awards.Add(new SeasonAward { Date = Today.AddDays(-1), Name = "Player of the Month", Recipient = "공식" });
            var game = Project(d);
            Assert.False(game.SupplementaryAward);
            Assert.Equal("공식 · Player of the Month", game.Award);
        }

        [Fact]
        public void MissingSectionsCannotProduceFakeZeroesOrLeakedResults()
        {
            var d = Table();
            d.Players.Add(new PlayerSeason { Name = "A", Minutes = 75, ContractEnd = Today });
            d.Unavailable.AddRange(new[] { "matches", "players" });
            var v = Project(d);
            Assert.Empty(v.Rail);
            Assert.Empty(v.Months);
            Assert.Empty(v.Recent);
            Assert.False(v.HasSquad);
            Assert.Null(v.Contracts);
            Assert.NotEmpty(v.ContractReason);
            Assert.NotEmpty(v.Rating);
            Assert.NotEmpty(v.Award);
            Assert.Null(Project(new SeasonData()).Points);
        }

        [Fact]
        public void GoalFallsBackToLatestLiveReadOfSameSeason()
        {
            var keep = LiveHub.LastSeasonData;
            try
            {
                var d = new SeasonData { Club = "버밍엄", Division = "리그", Season = "2026/27", LeagueSize = 24, LeaguePosition = 3 };
                d.Unavailable.Add("objectives");
                var live = new SeasonData { Club = "버밍엄", Division = "리그", Season = "2026/27" };
                live.Objectives.Add(new Objective { Competition = "리그", Name = "플레이오프 진출" });
                LiveHub.LastSeasonData = live;
                var v = Project(d);
                Assert.Equal("플레이오프 진출", v.Goal);
                Assert.Equal(6, v.Target);
                live.Club = "레이턴";
                Assert.Null(Project(d).Goal);
                live.Club = "버밍엄"; live.Season = "2027/28";
                Assert.Null(Project(d).Goal);
            }
            finally { LiveHub.LastSeasonData = keep; }
        }

        [Fact]
        public void RailFallsBackToSameDayLiveTable()
        {
            var keep = LiveHub.LastSeasonData;
            try
            {
                var live = Table();
                live.Objectives.Add(new Objective { Competition = "리그", Name = "플레이오프 진출" });
                var d = Table();
                d.Standings.Clear();
                d.LeagueSize = null;
                d.Unavailable.Add("objectives");
                LiveHub.LastSeasonData = live;
                var v = Project(d);
                Assert.Equal(24, v.Rail.Length);
                Assert.Equal(6, v.Target);
                live.Date = Today.AddDays(1);
                Assert.Empty(Project(d).Rail);
                Assert.Null(Project(d).Target);
            }
            finally { LiveHub.LastSeasonData = keep; }
        }
    }
}
