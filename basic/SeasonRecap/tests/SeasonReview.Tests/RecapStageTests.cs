using Xunit;

namespace SeasonReview.Tests
{
    public sealed class RecapStageTests
    {
        [Theory]
        [InlineData("4부", "scrap")]
        [InlineData("잉글랜드 12부 리그", "scrap")]
        [InlineData("Sky Bet League Two", "scrap")]
        [InlineData("EFL 리그 투", "scrap")]
        [InlineData("National League South", "scrap")]
        [InlineData("2. Bundesliga", "office")]
        [InlineData("스카이 벳 리그 원", "office")]
        [InlineData("K리그 2", "office")]
        [InlineData("K3리그", "office")]
        [InlineData("프리미어 리그", "digital")]
        [InlineData("1부", "digital")]
        [InlineData("Premier League 2", null)]
        [InlineData(null, null)]
        public void RecognisesDivisionsWithoutGuessing(string division, string expected) =>
            Assert.Equal(expected, RecapStage.FromDivision(division));

        [Fact]
        public void PromotionStartsNextSeasonAndRelegationRemainsInTheTrail()
        {
            var d = new SeasonData { Club = "스완", Season = "2026/27", Division = "League Two" };
            d.TeamZones[d.Club] = "up";
            Assert.Equal("스크랩", RecapStage.Trail(d));
            d.CareerJournal.Add(new JournalEntry { Season = d.Season, Division = d.Division, Zone = "up" });
            d.Season = "2027/28";
            d.Division = "League One";
            Assert.Equal("스크랩 → 사무실", RecapStage.Trail(d));
            d.CareerJournal.Add(new JournalEntry { Season = d.Season, Division = d.Division });
            d.CareerJournal.Add(new JournalEntry { Season = "2028/29", Division = "Championship" });
            d.CareerJournal.Add(new JournalEntry { Season = "2029/30", Division = "Premier League" });
            d.CareerJournal.Add(new JournalEntry { Season = "2031/32", Division = "4부" });
            d.Season = "2030/31";
            d.Division = "Championship";
            Assert.Equal("스크랩 → 사무실 → 디지털 → 사무실", RecapStage.Trail(d));
        }

        [Fact]
        public void InvalidOrAbsentTiersKeepTheDefaultWithoutInventingAFootprint()
        {
            Assert.Null(RecapStage.ForLevel(0));
            Assert.Null(RecapStage.Trail(new SeasonData { Division = "Friendly" }));
            using (DiskWrites.Forbid("review")) Assert.False(RecapStage.SetAutomatic(false));
        }
    }
}
