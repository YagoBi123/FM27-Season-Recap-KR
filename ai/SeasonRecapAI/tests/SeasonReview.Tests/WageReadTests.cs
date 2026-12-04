using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // 5.23.x hotfix (GitHub #147): wages arriving as text with separators must still read.
    public class WageReadTests
    {
        [Theory]
        [InlineData("12500", 12500)]
        [InlineData("1,234,567.5", 1234567.5)]
        [InlineData("1234,5", 1234.5)]
        [InlineData("€12,500", 12500)]
        [InlineData("12 500 £", 12500)]
        public void LooseNumber_ReadsCommonWageTexts(string raw, double expected)
        {
            var n = SeasonDataBuilder.Number(raw) ?? SeasonDataBuilder.LooseNumber(raw);
            Assert.Equal(expected, n);
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("-")]
        [InlineData("협상 중")]
        public void LooseNumber_LeavesNonNumbersEmpty(string raw) => Assert.Null(SeasonDataBuilder.LooseNumber(raw));
    }
}
