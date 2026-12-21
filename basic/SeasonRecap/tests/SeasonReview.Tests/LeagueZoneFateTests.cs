using Xunit;

namespace SeasonReview.Tests
{
    // zone-fate-v1 (jacob 12-22 KST FM table: 1 C, 2–4 UCL, 5 UEL, 8 UECL, 11–12 UEL via cups, 18–20 R)
    public class LeagueZoneFateTests
    {
        [Theory]
        [InlineData("C", "champion")] [InlineData("UCL", "europe")] [InlineData("UEL", "europe2")] [InlineData("UECL", "europe3")]
        [InlineData("R", "down")] [InlineData(" uecl ", "europe3")] [InlineData("PO", "playoff")] [InlineData("P", "up")]
        [InlineData("우승", "champion")] [InlineData("UEFA 유로파 리그 진출", "europe2")] [InlineData("UEFA Conference League", "europe3")]
        [InlineData("Relegated", "down")]
        public void FmStatusMarksAndNames(string fate, string zone) => Assert.Equal(zone, SeasonDataBuilder.LeagueZone(fate));

        [Theory]
        [InlineData(null)] [InlineData("")] [InlineData("Chelsea")] [InlineData("Ross County")]
        public void NoMarkNoZone(string fate) => Assert.Null(SeasonDataBuilder.LeagueZone(fate));
    }
}
