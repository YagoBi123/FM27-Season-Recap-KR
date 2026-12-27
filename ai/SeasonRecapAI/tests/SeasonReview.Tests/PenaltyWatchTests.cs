using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // save-pen-v1: the save scene is for penalties only.
    public class PenaltyWatchTests
    {
        private static readonly string[] Butler = { "Jack Butler", "Butler" };

        [Fact]
        public void AnOrdinarySaveOpensNothing()
        {
            var w = new PenaltyWatch();
            foreach (var line in new[] { "Grant, 슛을 때립니다!", "Butler, 막아냅니다!", "페널티 에어리어 안에서 슛!", "Butler makes the save in the penalty area" }) w.Line(line, 10);
            Assert.True(SaveLine.By("Butler, 막아냅니다!", Butler)); Assert.False(w.Open(10.1));
        }

        [Theory]
        [InlineData("Grant, 페널티킥을 차러 나옵니다.")]
        [InlineData("Butler가 페널티킥을 막아냅니다!")]
        [InlineData("Grant steps up to take the penalty")]
        public void APenaltyIsOnForHalfAMinute(string line)
        {
            var w = new PenaltyWatch(); w.Line(line, 100);
            Assert.True(w.Open(100)); Assert.True(w.Open(129)); Assert.False(w.Open(131));
        }

        [Fact]
        public void ScoredMissedShownOrOursEndsIt()
        {
            var w = new PenaltyWatch(); w.Line("페널티킥입니다!", 0); w.Over(5); w.Line("페널티킥을 성공시킵니다!", 6); Assert.False(w.Open(7));
            w.Line("페널티킥입니다!", 60); Assert.True(w.Open(61)); w.Line("페널티킥이 빗나갑니다!", 62); Assert.False(w.Open(63));
            var o = new PenaltyWatch(); o.Line("슛이 빗나갑니다!", 0); o.Line("페널티킥입니다!", 5); Assert.True(o.Open(6));
            w.Foe(64); Assert.True(w.Open(65));   // seen on the pitch: certain, whatever was said before
        }

        [Fact]
        public void AMissThatWasSavedStaysASave()
        {
            Assert.False(SaveLine.Missed("Grant, 실축합니다! Butler가 막아냈습니다!")); Assert.True(SaveLine.Missed("Grant, 페널티킥을 실축합니다!"));
        }
    }
}
