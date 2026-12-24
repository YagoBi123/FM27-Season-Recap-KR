using Xunit;

namespace SeasonReview.Tests
{
    // moment-pair-v1: a win and our man of the match come in one post and play as one scene.
    public class MomentPairTests
    {
        private static InFmMomentStore.Play Sent(string key, string with)
        {
            InFmMomentStore.ClearPlays();
            Assert.True(InFmMomentStore.Receive("{\"play\":{\"key\":\"" + key + "\",\"id\":\"islew\",\"text\":{\"us\":\"A\",\"mom\":\"Swan\",\"rate\":\"8.4\"}" + with + "}}"));
            var play = InFmMomentStore.Take();
            Assert.NotNull(play); Assert.Null(InFmMomentStore.Take());
            return play;
        }

        [Fact]
        public void The_mom_comes_with_the_win_and_is_named_once()
        {
            foreach (var kind in new[] { "w", "x" })
            {
                var play = Sent(kind + "|pair", ",\"with\":{\"key\":\"p|1\",\"id\":\"card\",\"text\":{\"name\":\"Alex Swan\"}}");
                Assert.Equal("card", play.With.Id); Assert.Equal("Alex Swan", play.With.Text["name"]);
                Assert.False(play.Text.ContainsKey("mom")); Assert.DoesNotContain("mom", play.Marks); Assert.Equal("A", play.Text["us"]);
            }
        }

        [Fact]
        public void A_win_alone_keeps_its_own_words()
        {
            var play = Sent("w|alone", "");
            Assert.Null(play.With); Assert.Equal("Swan", play.Text["mom"]);
        }

        [Theory]
        [InlineData("t|cup", "p|1", "card")] [InlineData("p|mom", "p|1", "card")] [InlineData("w|odd", "w|1", "scarf")] [InlineData("w|bad", "p|1", "../x")]
        public void Nothing_else_makes_a_pair(string key, string withKey, string id) =>
            Assert.Null(Sent(key, ",\"with\":{\"key\":\"" + withKey + "\",\"id\":\"" + id + "\"}").With);
    }
}
