using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    public class PositionGroupTests
    {
        [Theory]
        [InlineData("AM (RLC), ST (C)", "AM")]
        [InlineData("D (C), DM", "CB")]
        [InlineData("공격형 미드필더 (중앙), 스트라이커 (중앙)", "AM")]
        [InlineData("공미 (좌우)", "W")]
        [InlineData("수 (중), 수미", "CB")]
        [InlineData("윙백 (좌)", "FB")]
        [InlineData("수미", "DM")]
        [InlineData("골키퍼", "GK")]
        [InlineData("스트라이커 (중)", "ST")]
        [InlineData("미 (우)", "W")]
        public void ReadsEnglishAndKoreanPositions(string text, string group)
        {
            Assert.Equal(group, YouthAdvisor.GroupOf(new PlayerSeason { BestPosition = text }));
        }
    }
}
