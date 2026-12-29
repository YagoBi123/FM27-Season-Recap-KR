using System;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public sealed class RelegationBadgeTests
    {
        private static SeasonData Season(int finish, int before, string division, params int[] down)
        {
            var day = new DateTime(2029, 5, 25);
            var d = new SeasonData { Club = "Cloud " + finish, Division = division, LeagueSize = 24,
                LeaguePosition = finish, MediaPrediction = 24, Season = "2028/29", SeasonComplete = true,
                Date = day, Total = new LeagueRecord { Played = 46, Won = 10, Lost = 36 } };
            for (int p = 24; p > 0; p--)
            {
                string team = "Cloud " + p;
                var row = p == finish ? d.Total : new LeagueRecord { Played = 46 };
                d.Standings.Add((team, p, row, row.Points));
                if (down.Contains(p)) d.TeamZones[team] = "down";
            }
            var rivals = Enumerable.Range(1, 24).Where(p => p != finish).OrderBy(p => p == 22).ToArray();
            for (int i = 0; i < 46; i++)
            {
                bool won = i >= 36;
                d.Matches.Add(new MatchResult { League = true, Home = i < 23, Date = day.AddDays(i - 45),
                    Opponent = "Cloud " + rivals[i % 23], GoalsFor = won ? 1 : 0, GoalsAgainst = won ? 0 : 1 });
            }
            d.PositionHistory.Add(new PositionPoint { Date = day.AddDays(-1), Position = before });
            return d;
        }

        [Fact]
        public void TwoMarkedPlacesLeaveTwentySecondSafe()
        {
            var d = Season(22, 23, "Cloud League", 23, 24);
            ReportBuilder.Build(d, TestData.English(), TestData.Money, "test");
            Assert.True(d.EarnedBadges.ContainsKey("survivor"));
            Assert.True(d.EarnedBadges.ContainsKey("badstart"));
            Assert.True(d.EarnedBadges.ContainsKey("lastdayescape"));
        }

        [Fact]
        public void FourMarkedPlacesDoNotLeaveTwentyFirstSafe()
        {
            var d = Season(21, 23, "Cloud League", 21, 22, 23, 24);
            ReportBuilder.Build(d, TestData.English(), TestData.Money, "test");
            Assert.False(d.EarnedBadges.ContainsKey("survivor"));
            Assert.False(d.EarnedBadges.ContainsKey("badstart"));
            Assert.False(d.EarnedBadges.ContainsKey("lastdayescape"));
        }

        [Fact]
        public void LastDayUsesFirstMarkedRankAndRequiresAnActualMark()
        {
            var d = Season(21, 22, "Cloud League", 22, 24);
            ReportBuilder.Build(d, TestData.English(), TestData.Money, "test");
            Assert.True(d.EarnedBadges.ContainsKey("lastdayescape"));
            d.TeamZones.Clear();
            ReportBuilder.Build(d, TestData.English(), TestData.Money, "test");
            Assert.False(d.EarnedBadges.ContainsKey("lastdayescape"));
            Assert.True(d.EarnedBadges.ContainsKey("badstart"));
        }

        [Fact]
        public void FinalTableAndLastOpponentUseTheSameOfficialMark()
        {
            var d = Season(23, 24, "Championship", 24);
            var doc = ReportBuilder.Build(d, TestData.English(), TestData.Money, "test");
            var table = doc.Sections.SelectMany(s => s.Blocks).OfType<Table>()
                .First(t => t.RowZones.TryGetValue(23, out var zone) && zone == "down");
            Assert.False(table.RowZones.ContainsKey(21)); // 22nd, the last opponent
            Assert.False(d.EarnedBadges.ContainsKey("dropzonereaper"));
            Assert.True(d.EarnedBadges.ContainsKey("survivor"));
        }
    }
}
