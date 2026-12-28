using Xunit;

namespace SeasonReview.Tests
{
    // late-goal-v1: LEY 2-0 MUN, 12-24. FM's result flag was up from kick-off, and from 80 minutes our goals were taken for a finished match.
    public class MatchEndTests
    {
        [Theory]
        [InlineData("FirstHalf")] [InlineData("SecondHalf")] [InlineData("Second Half")] [InlineData("2nd half")]
        [InlineData("ExtraTimeFirstHalf")] [InlineData("ExtraTimeSecondHalf")] [InlineData("후반")] [InlineData("연장 전반")]
        public void A_half_being_played_is_running(string period) => Assert.True(MatchEnd.Running(period));

        [Theory]
        [InlineData(null)] [InlineData("")] [InlineData("KickOff")] [InlineData("HalfTime")] [InlineData("ExtraTimeHalfTime")]
        [InlineData("FullTime")] [InlineData("AfterExtraTime")] [InlineData("AfterPenalties")] [InlineData("PenaltyShootout")] [InlineData("하프타임")]
        [InlineData("경기 종료")]
        public void A_break_or_the_end_is_not(string period) => Assert.False(MatchEnd.Running(period));
    }
}
