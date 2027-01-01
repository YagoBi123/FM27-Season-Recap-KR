using System;
using System.Collections.Generic;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public class MidRecapTests
    {
        private static MatchResult Game(int day, int us, int them, string club = "Rival", bool home = true) => new()
        {
            Date = new DateTime(2026, 8, 1).AddDays(day * 6), League = true, Home = home, Opponent = club, GoalsFor = us, GoalsAgainst = them
        };

        private static SeasonData Half(DateTime day, string season = "2026/27", int played = 20)
        {
            var d = new SeasonData { Season = season, Date = day, Club = "Us" };
            for (int i = 0; i < played; i++) d.Matches.Add(Game(i, 1, 0));
            return d;
        }

        [Theory]
        [InlineData(2026, 11, 30, false, false)]
        [InlineData(2026, 12, 2, true, false)]
        [InlineData(2026, 12, 25, true, true)]
        [InlineData(2027, 1, 1, true, true)]
        [InlineData(2027, 2, 1, true, true)]
        [InlineData(2027, 2, 2, false, false)]
        public void OpensAroundTheTurnOfTheSeasonOnly(int y, int m, int day, bool offered, bool opens)
        {
            var d = Half(new DateTime(y, m, day));
            Assert.Equal(offered, MidRecap.Offered(d));
            Assert.Equal(opens, MidRecap.OpensItself(d));
            d.SeasonComplete = true;
            Assert.False(MidRecap.Offered(d));
        }

        [Theory]
        // Birmingham-like: known leagues, table read, no fixtures yet
        [InlineData("프리미어 리그", "2026/27", 12, 27, 20, 17, true)]
        [InlineData("프리미어 리그", "2026/27", 12, 28, 20, 19, true)]   // half of the season exactly
        [InlineData("프리미어 리그", "2026/27", 5, 20, 20, 37, true)]
        [InlineData("프리미어 리그", "2026/27", 5, 27, 20, 38, false)]   // really over
        [InlineData("챔피언십", "2026/27", 5, 3, 24, 46, false)]
        [InlineData("챔피언십", "2026/27", 12, 27, 0, 24, true)]         // the table is not read either
        [InlineData("챔피언십", "2026/27", 5, 27, 0, 46, false)]
        [InlineData("Some League", "2026/27", 12, 27, 12, 15, true)]
        [InlineData("Some League", "2026/27", 12, 27, 12, 11, false)]   // one meeting with every club can be a whole season
        [InlineData("Some League", "2026/27", 5, 10, 12, 27, false)]
        [InlineData("Some League", "2026", 11, 30, 14, 27, false)]
        public void AMissingFixtureListDoesNotEndTheSeason(string division, string season, int month, int day, int teams, int played, bool unread)
        {
            int year = season.Length > 4 && month < 7 ? 2027 : 2026;
            var d = new SeasonData { Season = season, Division = division, Date = new DateTime(year, month, day), Club = "Us", Total = new LeagueRecord { Played = played } };
            if (teams > 0) d.LeagueSize = teams;
            Assert.Equal(unread, d.FixturesUnread);
            if (unread && month == 12) Assert.True(MidRecap.OpensItself(d));
            d.LeagueFixturesRemaining = 1;
            Assert.False(d.FixturesUnread);
        }

        [Fact]
        public void TooFewMatchesOrACalendarYearLeagueNeverInventsAWindow()
        {
            Assert.False(MidRecap.Offered(Half(new DateTime(2027, 1, 1), played: 7)));
            Assert.Equal(5, MidRecap.DaysToWindow(Half(new DateTime(2026, 12, 27))));
            Assert.Null(MidRecap.DaysToWindow(Half(new DateTime(2026, 6, 27), "2026")));
            Assert.Null(MidRecap.DaysToWindow(new SeasonData()));
        }

        [Theory]
        [InlineData("D/WB (R), M (C)", "RB,CM")]
        [InlineData("D (RC)", "CB,RB")]
        [InlineData("AM (RL)", "RW,LW")]
        [InlineData("M/AM (L)", "LW")]
        [InlineData("ST (C)", "ST")]
        [InlineData("수비형 미드필더, 미드필더 (중앙)", "CDM,CM")]
        [InlineData("수비수 (왼쪽)", "LB")]
        [InlineData(null, "")]
        public void ReadsPositionsAsFmWritesThem(string text, string places) =>
            Assert.Equal(places, string.Join(",", MidRecap.PlacesOf(text)));

        private static readonly string[] Eleven = { "GK", "DL", "DCL", "DCR", "DR", "DM", "MC", "AML", "AMC", "AMR", "STC" };

        private static SeasonData Squad(int cover = 1)
        {
            var d = Half(new DateTime(2026, 12, 27));
            d.MatchLineup = new TacticalLineup { Players = new List<LineupPlayer>() };
            foreach (string code in Eleven)
            {
                d.MatchLineup.Players.Add(new LineupPlayer { Name = "First " + code, Position = code });
                d.Players.Add(new PlayerSeason { Name = "First " + code, Position = code, Age = 25, Minutes = 1800, Appearances = 20, AverageRating = 7.2 });
                for (int i = 0; i < cover; i++)
                    d.Players.Add(new PlayerSeason { Name = "Second " + code, Position = code, Age = 23, Minutes = 500, Appearances = 8, AverageRating = 6.8 });
            }
            return d;
        }

        [Fact]
        public void AStrongCoveredSquadHasNoUrgentPlace()
        {
            var rows = MidRecap.Squad(Squad());
            Assert.Equal(10, rows.Length);
            Assert.Equal(2, rows.Single(r => r.Spot == "CB").Need);
            Assert.All(rows, r => Assert.Equal(2, r.Level));
        }

        [Fact]
        public void AWeakLonelyStrikerAndAnEndingContractAreNamedWithReasons()
        {
            var d = Squad();
            d.Players.RemoveAll(p => p.Name == "Second STC");
            d.Players.Single(p => p.Name == "First STC").AverageRating = 6.4;
            d.Players.Single(p => p.Name == "First DM").ContractEnd = new DateTime(2027, 6, 30);
            var rows = MidRecap.Squad(d);
            var striker = rows.Single(r => r.Spot == "ST");
            Assert.Equal(0, striker.Level);
            Assert.Contains(striker.Why, w => w.Contains("받칠"));
            Assert.Contains(striker.Why, w => w.Contains("6.40"));
            var holder = rows.Single(r => r.Spot == "CDM");
            Assert.Equal(1, holder.Level);
            Assert.Contains(holder.Why, w => w.Contains("6개월"));
            d.LeaguePosition = 8;
            Assert.Contains("스트라이커", MidRecap.NoticeLine(d, new DateTime(2026, 12, 28)));
            Assert.Null(MidRecap.NoticeLine(d, new DateTime(2027, 1, 28)));
        }

        [Fact]
        public void AnUnknownLineUpGivesNoVerdict()
        {
            var d = Squad();
            d.MatchLineup.Players.RemoveAt(0);
            Assert.Empty(MidRecap.Squad(d));
            d.MatchLineup = null;
            Assert.Empty(MidRecap.Squad(d));
        }

        [Fact]
        public void LeaguePlacesCountEveryClubAndNeedTheWholeTable()
        {
            var d = Half(new DateTime(2026, 12, 27));
            for (int i = 0; i < 8; i++)
                d.Standings.Add((i == 2 ? "Us" : "Club " + i, i + 1, new LeagueRecord { Played = 20, Won = 10 - i, Lost = i, GoalsFor = 30 - i, GoalsAgainst = 10 + i }, null));
            var rows = MidRecap.LeaguePlaces(d, null);
            Assert.All(rows, r => Assert.Equal(3, r.Rank));
            Assert.Equal(4, rows.Length);
            string xg = "{\"xg\":[" + string.Join(",", Enumerable.Range(0, 8).Select(i => $"{{\"mine\":{(i == 0 ? "true" : "false")},\"xgf\":{20 + i},\"xga\":{20 + i}}}")) + "]}";
            rows = MidRecap.LeaguePlaces(d, xg);
            Assert.Equal(8, rows.Single(r => r.Name.Contains("(xG)")).Rank);
            Assert.Equal(1, rows.Single(r => r.Name.Contains("xGA")).Rank);
            Assert.Equal(4, MidRecap.LeaguePlaces(d, "{broken").Length);
            d.LeagueSize = 24;
            Assert.Empty(MidRecap.LeaguePlaces(d, null));
        }

        [Fact]
        public void PacesAreSumsOfRealRates()
        {
            var rows = MidRecap.Paces(37, 22, new LeagueRecord { Played = 24, Won = 10, Drawn = 7, Lost = 7 },
                new LeagueRecord { Played = 12, Won = 8, Drawn = 2, Lost = 2 }, new LeagueRecord { Played = 12, Won = 2, Drawn = 5, Lost = 5 }, null);
            Assert.Equal(71, rows.Single(r => r.Name == "지금처럼").Total);
            Assert.Equal(85, rows.Single(r => r.Name == "모두 홈처럼").Total);
            Assert.Equal(57, rows.Single(r => r.Name == "모두 원정처럼").Total);
            Assert.Empty(MidRecap.Paces(37, 0, new LeagueRecord { Played = 24 }, null, null, null));
        }

        [Fact]
        public void RematchesBusyRunAndLastSeason()
        {
            var played = new[] { Game(1, 0, 1, "A"), Game(2, 0, 4, "B"), Game(3, 2, 0, "C") };
            var left = new[] { Game(40, 0, 0, "B"), Game(30, 0, 0, "A"), Game(31, 0, 0, "C") };
            Assert.Equal(new[] { "A", "B" }, MidRecap.Rematches(played, left).Select(x => x.Next.Opponent));
            Assert.Equal(2, MidRecap.Busiest(left).Count);
            Assert.Equal(0, MidRecap.Busiest(Array.Empty<MatchResult>()).Count);
            var d = Half(new DateTime(2026, 12, 27)); d.Division = "L";
            d.PastSeasons.Add(new SeasonSnapshot { Season = "2025/26", Division = "L", PointsByMatch = new List<int> { 1, 4, 4 } });
            Assert.Equal(2, MidRecap.AgainstLastSeason(d, 3, 6));
            Assert.Null(MidRecap.AgainstLastSeason(d, 4, 6));
        }

        [Fact]
        public void CandidatesComeOnlyFromTheClubsOwnListsInTheScoutsOrder()
        {
            var d = Squad();
            PlayerSeason Man(string name, string pos, string grade) => new()
            {
                Name = name, BestPosition = pos, Age = 22,
                ScoutStars = grade == null ? null : new Dictionary<string, string> { ["ScoutRecommendationGrade"] = grade }
            };
            d.Shortlist.Add(Man("Listed", "ST (C)", null));
            d.ScoutedList.Add(Man("Good", "ST (C)", "A-"));
            d.ScoutedList.Add(Man("Fair", "ST (C)", "B+"));
            d.ScoutedList.Add(Man("Wing", "AM (R)", "A+"));
            d.ScoutedList.Add(Man("First STC", "ST (C)", "A+"));
            var spots = MidRecap.Squad(d).Where(s => s.Spot == "ST");
            Assert.Equal(new[] { "Good", "Fair", "Listed" }, MidRecap.Candidates(d, spots, 5).Select(c => c.Player.Name));
        }

        [Fact]
        public void HardlyUsedSkipsTheInjuredTheKeepersAndUnknownMinutes()
        {
            var d = Squad(0);
            d.Players.Add(new PlayerSeason { Name = "Idle", Position = "MC", Minutes = 90, Appearances = 2, WeeklyWage = 5 });
            d.Players.Add(new PlayerSeason { Name = "Broken", Position = "MC", Minutes = 90, Injured = true, InjuryDays = 60 });
            d.Players.Add(new PlayerSeason { Name = "Keeper", Position = "GK", Minutes = 0 });
            d.Players.Add(new PlayerSeason { Name = "No minutes read", Position = "MC", Minutes = 0, Appearances = 12 });
            d.Players.Add(new PlayerSeason { Name = "Away", Position = "MC", Minutes = 0, LoanedOut = true });
            Assert.Equal("Idle", Assert.Single(MidRecap.Unused(d)).Name);
        }

        [Fact]
        public void FormComparesRecordedMonths()
        {
            var d = Squad(0);
            MonthBook.Month Month(string m, double rating) => new() { month = m, players = { new MonthBook.Line { name = "First STC", apps = 3, rating = rating } } };
            d.RecapMonths = new List<MonthBook.Month> { Month("2026-12", 6.2), Month("2026-11", 6.4), Month("2026-10", 6.9), Month("2026-09", 6.7) };
            var (rows, label) = MidRecap.Form(d);
            Assert.Equal(-0.5, Assert.Single(rows).Delta, 3);
            Assert.Equal("9~10월과 11~12월 평점", label);
            d.RecapMonths.RemoveRange(1, 3);
            Assert.Empty(MidRecap.Form(d).Rows);
        }

        private static MatchResult[] Games(string outcomes) => outcomes.Select((o, i) =>
            Game(i + 1, o == 'W' ? 2 : o == 'D' ? 1 : 0, o == 'W' ? 0 : 1, "T" + (i + 1))).ToArray();

        [Fact]
        public void HalvesAreCutByGamesPlayed()
        {
            var games = Games("LLDWLWWWWDW");
            var h = MidRecap.Halves(games, new int?[] { 9, 9, 9, 9, 8, 7, 7, 6, 5, 5, 5 }).Value;
            Assert.Equal((5, 6), (h.First.Played, h.Second.Played));
            Assert.Equal((4, 16), (h.First.Points, h.Second.Points));
            Assert.Equal(games.Length, h.First.Won + h.First.Drawn + h.First.Lost + h.Second.Won + h.Second.Drawn + h.Second.Lost);
            Assert.Equal("8위로 돌아서 5위로 끝냈어요", MidRecap.HalvesLine(h.First, h.Second));
            Assert.Equal("경기당 승점이 0.80에서 2.67로 올랐어요", MidRecap.HalvesPace(h.First, h.Second));
            Assert.Equal("경기당 승점이 2.67에서 0.80으로 내려갔어요", MidRecap.HalvesPace(h.Second, h.First));
            Assert.Equal("후반기에 승점을 더 빨리 모았어요",
                MidRecap.HalvesLine(MidRecap.Halves(games, null).Value.First, h.Second));
            Assert.Null(MidRecap.Halves(games.Take(3).ToArray(), null));
        }

        [Fact]
        public void TheSeasonsGamesAreARunAClimbAndTheHeaviestDefeat()
        {
            var games = Games("LLDWLWWWWDW");
            games[1].GoalsAgainst = 5;
            var places = new int?[] { 9, 9, 9, 9, 8, 7, 7, 6, 5, 5, 5 };
            var turns = MidRecap.SeasonTurns(games, places);
            Assert.Equal(new[] { 2, 6, 9 }, turns.Select(t => t.Round));
            Assert.Equal(new[] { "가장 크게 진 경기", "4경기 연속 승리의 시작", "처음 5위 안에 든 경기" }, turns.Select(t => t.Note));
            // As high before: nothing was climbed, so the biggest win takes the place.
            places[3] = 4;
            Assert.DoesNotContain(MidRecap.SeasonTurns(games, places.Select((p, i) => i == 1 ? 3 : p).ToArray()), t => t.Note.StartsWith("처음"));
            Assert.Empty(MidRecap.SeasonTurns(games.Take(3).ToArray(), null));
        }

        [Fact]
        public void TheFinalReportOpensWithTheTablesOwnPointsAndPlace()
        {
            var d = Half(new DateTime(2027, 5, 27));
            for (int i = 0; i < 8; i++)
                d.Standings.Add((i == 2 ? "Us" : "Club " + i, i + 1, new LeagueRecord { Played = 20, Won = 10 - i, Lost = i, GoalsFor = 30 - i, GoalsAgainst = 10 + i }, i == 2 ? 21 : null));
            var first = MidRecap.FinalPlaces(d, null)[0];
            Assert.Equal(("승점", "21점", 3, "B"), (first.Name, first.Value, first.Rank, first.Grade));
            Assert.DoesNotContain(MidRecap.FinalPlaces(d, null), r => r.Name == "승리");
        }

        [Fact]
        public void FormCanBeCutAtTheTurnOfTheSeason()
        {
            var d = Squad(0);
            Assert.Empty(MidRecap.Form(d, new DateTime(2027, 1, 1)).Rows);
        }

        private static RecapRcx.FlowStanding[] Table(int me, params int[] points) =>
            points.Select((p, i) => new RecapRcx.FlowStanding(i == me ? "Us" : "Club" + i, i + 1,
                new LeagueRecord { Played = 3 }, p, i == me)).ToArray();

        [Fact]
        public void CutoffUsesTheOtherClubsAndLeagueRules()
        {
            var pts = Enumerable.Range(1, 24).Select(i => 70 - 2 * i).ToArray();
            var t = Table(7, pts);
            Assert.Equal(new MidRecap.Boundary(8, "8위 싸움", 2, "Club8", 9), MidRecap.Nearest("Championship", t, (2, 8, 22)));
            Assert.Equal(-2, MidRecap.Nearest("Championship", Table(8, pts), (2, 8, 22)).Gap);
            Assert.Equal("잔류 싸움", MidRecap.Nearest("Championship", Table(21, pts), (2, 8, 22)).Title);
            Assert.Equal("우승 싸움", MidRecap.Nearest("Premier League", Table(0, pts.Take(20).ToArray()), default).Title);
            Assert.Equal(4, MidRecap.Nearest("Premier League", Table(3, pts.Take(20).ToArray()), default).Rank);
            Assert.Null(MidRecap.Nearest("Unknown", t, default));
        }

        [Fact]
        public void TheBoardsGoalPicksTheLineAndTheGapNamesItsClub()
        {
            // Man City on the PC, 2026-12-28: second with 32, the board wants the title
            var t = Table(1, 40, 32, 29, 29, 28, 28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17, 16, 15, 14);
            var line = MidRecap.Nearest("프리미어 리그", t, (0, 0, 18), "프리미어 리그 우승에 도전하라");
            Assert.Equal((1, "우승 싸움", -8, "1위 Club0보다 8점 뒤"), (line.Rank, line.Title, line.Gap, line.Versus));
            line = MidRecap.Nearest("프리미어 리그", t, (0, 0, 18), "챔피언스 리그 진출권을 획득하라");
            Assert.Equal((4, 4, "5위 Club4보다 4점 앞"), (line.Rank, line.Gap, line.Versus));
            Assert.Equal(1, MidRecap.Nearest("프리미어 리그", Table(0, t.Select(x => x.Points.Value).ToArray()), (0, 0, 18), "리그 우승").Rank);
            Assert.Equal("잔류 싸움", MidRecap.Nearest("프리미어 리그", t, (0, 0, 18), "강등을 피하라").Title);
            (int, int, int) second = (2, 8, 22);
            Assert.Equal(8, MidRecap.GoalPlace("플레이오프에 진출하라", "챔피언십", 24, second));
            Assert.Equal(2, MidRecap.GoalPlace("챔피언십에서 승격하라", "챔피언십", 24, second));
            Assert.Equal(1, MidRecap.GoalPlace("Win the Championship title", "Championship", 24, second));
            Assert.Equal(21, MidRecap.GoalPlace("Avoid relegation", "Championship", 24, second));
            Assert.Null(MidRecap.GoalPlace("중위권 순위를 기록하라", "챔피언십", 24, second));
            Assert.Null(MidRecap.GoalPlace(null, "챔피언십", 24, second));
        }

        [Fact]
        public void CandidatesAreAtTheSquadsLevelAndPayableFirst()
        {
            var d = Squad();
            double? Price(string text) => double.TryParse(text, out double n) ? n : null;
            foreach (var p in d.Players) { p.Minutes = Math.Max(p.Minutes, 500); p.ValueMin = "40"; p.ValueMax = "60"; }
            PlayerSeason Man(string name, int age, string worth, string grade) => new()
            {
                Name = name, BestPosition = "ST (C)", Age = age, ValueMin = worth, ValueMax = worth,
                ScoutStars = new Dictionary<string, string> { ["ScoutRecommendationGrade"] = grade }
            };
            d.ScoutedList.Add(Man("Small", 26, "5", "A"));
            d.ScoutedList.Add(Man("Dear", 24, "200", "A+"));
            d.ScoutedList.Add(Man("Fit", 25, "30", "B"));
            d.ScoutedList.Add(Man("Talent", 18, "5", "A-"));
            d.ScoutedList.Add(Man("Kid", 18, "5", "B+"));
            d.ScoutedList.Add(Man("NoPrice", 25, null, "C"));
            var spots = MidRecap.Squad(d).Where(s => s.Spot == "ST").ToArray();
            Assert.Equal(12d, MidRecap.PriceFloor(d, Price));
            Assert.Equal(new[] { "Talent", "Fit", "NoPrice", "Dear" }, MidRecap.Candidates(d, spots, 9, Price, 100).Select(c => c.Player.Name));
            Assert.Contains(MidRecap.Candidates(d, spots, 9), c => c.Player.Name == "Small");
            foreach (var p in d.Players) p.ValueMin = p.ValueMax = null;
            Assert.Null(MidRecap.PriceFloor(d, Price));
        }

        [Fact]
        public void RoundGapsFollowMatchDaysAndUseTheLastOfficialTable()
        {
            var t = Table(1, 7, 5, 3, 1);
            var d = new SeasonData { Club = "Us", Division = "L", Season = "2026" };
            var clubs = t.Select((r, i) => new LivePublished.LabTeam(r.Team, null, r.IsOurs ? 1 : 0,
                Enumerable.Range(0, 3).Select(k => (20260101 + k, k % 2, i == 0 || i == 1 && k > 0 ? 2 : 0, 1, -1)).ToArray())).ToArray();
            var lab = new LivePublished.LabTable("|", new DateTime(2026, 1, 4), "L", "2026", 6, clubs);
            var rounds = MidRecap.RoundTable(d, t, 3, lab, 2);
            Assert.Equal(new[] { 0, 3, 2 }, rounds.Gaps);
            Assert.Equal(new[] { -3, -3, -2 }, MidRecap.RoundTable(d, t, 3, lab, 1).Gaps);
            Assert.Null(MidRecap.RoundTable(d, t, 3, lab with { Season = "2025" }, 2));
            t[3].Record.Played++;
            Assert.Null(MidRecap.RoundTable(d, t, 3, lab, 2));
        }

        [Fact]
        public void PickedResultsReplaceBothClubsRates()
        {
            var table = Table(1, 6, 3, 3, 1);
            table[2].Record.GoalsFor = 2;
            var result = MidRecap.Project(3, 3, new[] { 1, 3, 0 }, new[] { 1, 3, 4 }, table, true, 2);
            Assert.Equal(7, result.Points);
            Assert.Equal(2, result.Picked);
            Assert.Equal(new[] { 10, 7, 8, 2 }, result.Totals);
            Assert.Equal(3, result.Rank);
            Assert.Equal(8, result.Line);
            var level = MidRecap.Project(3, 3, new[] { 2 }, new[] { 3 }, table, true, 2);
            Assert.Equal(4, level.Totals[2]);
            Assert.Equal(3, level.Rank);
            Assert.Null(MidRecap.Project(3, 3, new[] { 1 }, new[] { 1 }, table, false, 2).Rank);
            Assert.Null(MidRecap.Project(3, 3, new[] { 1 }, new[] { 0 }, table, true, 2).Rank);
        }

        [Fact]
        public void PresetsLeaveUnknownGamesOpenAndSplitsUnranked()
        {
            var played = new[] { Game(1, 1, 2, "A"), Game(2, 0, 0, "B") };
            var games = new[] { Game(5, 0, 0, "A"), Game(6, 0, 0, "B", false), Game(7, 0, 0, "C") };
            int[] Pick(int preset) => MidRecap.Choices(preset, games, played, 2, new[] { 1, 3, 4 });
            Assert.Equal(new[] { 3, 2, 0 }, Pick(0));
            Assert.Equal(new[] { 1, 0, 1 }, Pick(1));
            Assert.Equal(new[] { 0, 1, 1 }, Pick(2));
            Assert.Equal(new[] { 0, 0, 0 }, Pick(3));
            Assert.False(MidRecap.FullRun("K리그 1", 12, 30, games, true));
            Assert.False(MidRecap.FullRun("League", 4, 3, games, false));
            Assert.True(MidRecap.FullRun("League", 4, 3, games, true));
        }

        [Fact]
        public void ReportUsesSeparateDenominatorsAndTheSameLeagueLastYear()
        {
            var d = new SeasonData { Club = "Us", Season = "2026", Division = "L", LeagueSize = 4 };
            var table = Table(0, 6, 7, 3, 1);
            table[1].Record.Played = 5;
            var clubs = table.Select((r, i) => new LivePublished.LabTeam(r.Team, null, r.IsOurs ? 1 : 0,
                Enumerable.Range(0, r.Record.Played).Select(k => (20260401 + k, k % 2,
                    (i == 0) == (k % 2 == 1) ? 2 : 0, 1, -1)).ToArray())).ToArray();
            var lab = new LivePublished.LabTable("|", new DateTime(2026, 4, 6), "L", "2026", 7, clubs);
            string stats = System.Text.Json.JsonSerializer.Serialize(new { xg = table.Select((t, i) =>
                new { team = t.Team, mine = t.IsOurs, xgf = i == 1 ? 9 : 6, xga = i == 1 ? 7 : 6 }) });
            var rows = MidRecap.Report(d, table, stats, lab);
            Assert.Equal(7, rows.Length);
            Assert.Equal(new[] { 1, 1, 1, 2, 1, 1, 4 }, rows.Select(r => r.Place.Rank));
            Assert.Equal("D", rows.Last().Place.Grade);
            Assert.Equal(3, MidRecap.Report(d, table, "{}", null).Length);
            var old = System.Text.Json.JsonSerializer.Deserialize<SeasonSnapshot>(
                "{\"Season\":\"2025\",\"Division\":\"L\",\"PointsByMatch\":[1,4,4]}");
            Assert.Null(old.Mid);
            d.PastSeasons.Add(old);
            d.PastSeasons.Add(new SeasonSnapshot { Season = "2024", Division = "L", PointsByMatch = new List<int> { 3, 6, 9 } });
            Assert.Equal(2, MidRecap.AgainstLastSeason(d, 3, 6));
            d.Division = "New";
            Assert.Null(MidRecap.Previous(d));
        }

        [Fact]
        public void MidCardSurvivesPositionWritesAndTheEndOfSeason()
        {
            var folder = System.IO.Path.Combine(System.IO.Path.GetTempPath(), "mid-" + Guid.NewGuid().ToString("N"));
            var d = Half(new DateTime(2026, 12, 24), played: 8);
            d.Career = "test"; d.CareerStart = "2026"; d.Division = "L"; d.LeagueSize = 4;
            d.Total = new LeagueRecord { Played = 8, Won = 8 };
            var table = Table(0, 24, 12, 10, 8);
            foreach (var t in table) t.Record.Played = 8;
            var card = MidRecap.RecordCard(MidRecap.Report(d, table, null, null), 8, "L");
            void Warn(string s) => throw new InvalidOperationException(s);
            try
            {
                using (DiskWrites.Forbid("panel"))
                {
                    SeasonHistory.RememberCard(d, card);
                    SeasonHistory.FlushCard(folder, Warn);
                    Assert.False(System.IO.Directory.Exists(folder));
                }
                SeasonHistory.FlushCard(folder, Warn);
                SeasonHistory.RecordPosition(folder, d.Career, d.CareerStart, d.Club, d.Season, d.Date.Value, 1, Warn);
                d.SeasonComplete = true;
                Assert.True(SeasonHistory.SaveSeason(d, folder, Warn));
                d.Season = "2027/28";
                SeasonHistory.ReadPastSeasons(d, folder, Warn);
                var previous = MidRecap.Previous(d);
                Assert.Equal(1, previous.Mid.Ranks["p"]);
                Assert.Equal(3d, previous.Mid.Values["p"]);
            }
            finally { if (System.IO.Directory.Exists(folder)) System.IO.Directory.Delete(folder, true); }
        }
    }
}
