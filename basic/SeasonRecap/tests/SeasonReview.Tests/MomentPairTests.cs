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

        // moment-boards-v1: the words for the dressing-room wall. One odd row and that board stays away, the others hang.
        [Fact]
        public void Boards_for_the_wall()
        {
            Assert.True(InFmMomentStore.Receive("{\"wall\":{\"key\":\"b|1\",\"club\":\"#1f4fc0\",\"talk\":[[\"칭찬\",\"Iwata\",\"1골\",\"8.4\"],[\"걱정\",\"Laird\",\"퇴장\",\"\"]],\"rows\":[[\"1\",\"A\",\"3점\"]],\"next\":[\"3일 뒤\"]}}"));
            var wall = InFmMomentStore.Wall;
            Assert.Equal(2, wall.Talk.Count); Assert.Null(wall.Rows); Assert.Null(wall.Paper); Assert.Single(wall.Next); Assert.Equal(0x1f4fc0, wall.Club);
            InFmMomentStore.TakeDown(); Assert.Null(InFmMomentStore.Wall);
            Assert.True(InFmMomentStore.Receive("{\"wall\":{\"key\":\"b|1\",\"next\":[\"3일 뒤\"]}}")); Assert.Null(InFmMomentStore.Wall);   // the same match again
            Assert.False(InFmMomentStore.Receive("{\"wall\":{\"key\":\"b|2\",\"next\":[\"<b>\"]}}")); Assert.Null(InFmMomentStore.Wall);
        }
    }
}
