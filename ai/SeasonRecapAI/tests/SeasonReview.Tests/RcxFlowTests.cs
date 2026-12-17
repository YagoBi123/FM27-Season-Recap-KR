using System;
using System.Linq;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    public sealed class RcxFlowTests
    {
        private static MatchResult League(int goals, int against, DateTime? date = null) =>
            new MatchResult { League = true, Opponent = "상대", GoalsFor = goals, GoalsAgainst = against, Date = date };

        private static ReportDocument Report(SeasonData season, SeasonChart chart = null)
        {
            var report = new ReportDocument { Data = season };
            if (chart != null) report.Sections.Add(new ReportSection { Id = "league" }.Add(chart));
            return report;
        }

        [Fact]
        public void TurningPointUsesLastUnbrokenRunAndReusesLeagueChart()
        {
            var d = new SeasonData { LeagueSize = 24, SeasonComplete = true };
            var chart = new SeasonChart { Teams = 24 };
            for (int i = 1; i <= 46; i++)
            {
                d.Matches.Add(League(2, 1));
                chart.Rounds.Add(new ChartRound(i, i * 3, i == 31 || i >= 44 ? 2 : 3, 'W', ""));
            }
            var doc = Report(d, chart);
            var flow = new RecapRcx.FlowView(doc);
            Assert.True(flow.HasPositions);
            Assert.Same(chart.Rounds[43], flow.Rounds[43]);
            Assert.Equal(44, flow.TurningRound);
            Assert.Equal(44, flow.KeyRounds[0]);
            Assert.Contains(46, flow.KeyRounds);
            Assert.Equal(flow.KeyRounds.Length, flow.KeyRounds.Distinct().Count());
            chart.Rounds[44] = chart.Rounds[44] with { Position = null };
            Assert.Equal(0, new RecapRcx.FlowView(doc).TurningRound);
        }

        [Fact]
        public void WindowIncludesOurClubAndKeepsOfficialPoints()
        {
            var d = new SeasonData { Club = "팀18", LeagueSize = 20, SeasonComplete = true };
            d.Matches.Add(League(1, 0));
            for (int i = 20; i >= 1; --i)
                d.Standings.Add(("팀" + i, i, new LeagueRecord { Won = 1, Played = 1 }, i == 18 ? 2 : 3));
            var flow = new RecapRcx.FlowView(Report(d));
            Assert.Equal(new[] { 16, 17, 18, 19, 20 }, flow.Window(5).Select(t => t.Position).ToArray());
            Assert.Equal(2, flow.Window(1).Single(t => t.IsOurs).Points);
            Assert.Equal(3, flow.Rounds.Single().Points);
            Assert.True(flow.Adjusted);
            Assert.Empty(flow.Window(0));
            Assert.Equal(20, flow.Window(50).Length);
            d.Club = "팀4";
            Assert.Equal(1, new RecapRcx.FlowView(Report(d)).Window(5)[0].Position);
        }

        [Fact]
        public void MonthlyPpgOnlyUsesDatedRegularLeagueGames()
        {
            var d = new SeasonData();
            var april = new DateTime(2029, 4, 1);
            d.Matches.Add(League(3, 1, april));
            d.Matches.Add(new MatchResult { Date = april, GoalsFor = 6 }); // cup
            d.Matches.Add(new MatchResult { Date = april, League = true, PlayOff = true, GoalsFor = 6 });
            d.Matches.Add(new MatchResult { Date = april, League = true, Friendly = true, GoalsFor = 6 });
            d.Matches.Add(League(1, 1, april.AddDays(7)));
            d.Matches.Add(League(0, 1, april.AddMonths(1)));
            d.Matches.Add(League(1, 0));
            var flow = new RecapRcx.FlowView(Report(d));
            Assert.Equal(4, flow.Rounds.Length);
            Assert.Equal(7, flow.Rounds.Last().Points);
            Assert.Equal(2, flow.Months.Length);
            var month = flow.MonthFor(2);
            Assert.Equal(2, month.Count);
            Assert.Equal(4, month.Points);
            Assert.Equal(2d, month.Ppg);
            Assert.Equal(3, month.Level);
            Assert.Equal(4, month.For);
            Assert.Equal(2, month.Against);
            Assert.Equal(1, month.FirstRound);
            Assert.Equal(2, month.LastRound);
            Assert.Equal(0d, flow.MonthFor(3).Ppg);
            Assert.Null(flow.MonthFor(4));
            Assert.False(flow.HasPositions);
            Assert.Equal(0, flow.TurningRound);
        }

        [Theory]
        [InlineData(0, 0, 0)]
        [InlineData(1, 2, 0)]
        [InlineData(2, 2, 1)]
        [InlineData(3, 2, 2)]
        [InlineData(4, 2, 3)]
        [InlineData(5, 2, 4)]
        public void HeatUsesTheReportThresholds(int points, int games, int expected) =>
            Assert.Equal(expected, ReportBuilder.MonthlyPace(points, games).Level);

        [Fact]
        public void SameMonthInTwoYearsRemainsSeparateInTheReportAndPanel()
        {
            var data = new SeasonData();
            data.Matches.Add(League(1, 0, new DateTime(2028, 6, 30)));
            data.Matches.Add(League(0, 1, new DateTime(2029, 6, 1)));
            var flow = new RecapRcx.FlowView(Report(data));
            Assert.Equal(ReportBuilder.SeasonMonths(flow.Matches).Count, flow.Months.Length);
            Assert.Equal(2, flow.Months.Length);
            Assert.Equal(3d, flow.MonthFor(1).Ppg);
            Assert.Equal(0d, flow.MonthFor(2).Ppg);
        }

        [Fact]
        public void UnmatchedChartCannotInjectAnUnrelatedPositionOrPoints()
        {
            var d = new SeasonData();
            d.Matches.Add(League(0, 1));
            var chart = new SeasonChart();
            chart.Rounds.Add(new ChartRound(1, 3, 1, 'W', ""));
            var doc = Report(d, chart);
            var round = Assert.Single(new RecapRcx.FlowView(doc).Rounds);
            Assert.Null(round.Position);
            Assert.Equal(0, round.Points);
            d.Unavailable.Add("matches");
            var missing = new RecapRcx.FlowView(doc);
            Assert.Empty(missing.Matches);
            Assert.Empty(missing.Rounds);
            Assert.Empty(missing.Months);
            Assert.Empty(missing.KeyRounds);
        }
    }
}
