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

        // wall-sheet-v1: the words for the dressing room. One odd row and the line under the talk stays away, the sheet hangs; without a score nothing does.
        [Fact]
        public void The_sheet_for_the_wall()
        {
            Assert.True(InFmMomentStore.Receive("{\"wall\":{\"key\":\"b|1\",\"club\":\"#1f4fc0\",\"score\":[\"2\",\"0\"],\"line\":\"무실점 승리 · 에버턴전\",\"man\":[\"오늘의 선수\",\"Fisher\",\"8.4\",\"\"],\"cells\":[[\"칭찬\",\"Iwata\",\"1골\",\"8.4\"],[\"다음 경기\",\"토트넘 원정\",\"7일 뒤\",\"\"]],\"img\":{\"p\":\"" + System.Convert.ToBase64String(new byte[80]) + "\",\"u\":\"?\"}}}"));
            var wall = InFmMomentStore.Wall;
            Assert.Equal((2, 0, 0x1f4fc0), (wall.Us, wall.Them, wall.Club)); Assert.Equal("Fisher", wall.Man[1]); Assert.Equal(2, wall.Cells.Count); Assert.Equal("", wall.Comp); Assert.False(wall.Title); Assert.Equal(80, wall.Face.Length); Assert.Null(wall.Crest);
            InFmMomentStore.TakeDown(); Assert.Null(InFmMomentStore.Wall);
            Assert.True(InFmMomentStore.Receive("{\"wall\":{\"key\":\"b|1\",\"score\":[\"2\",\"0\"]}}")); Assert.Null(InFmMomentStore.Wall);   // the same match again
            Assert.True(InFmMomentStore.Receive("{\"wall\":{\"key\":\"b|2\",\"title\":\"1\",\"score\":[\"1\",\"1\"],\"man\":[],\"cells\":[[\"칭찬\",\"A\",\"1골\"]]}}"));
            Assert.Null(InFmMomentStore.Wall.Man); Assert.Null(InFmMomentStore.Wall.Cells); Assert.True(InFmMomentStore.Wall.Title); InFmMomentStore.TakeDown();
            foreach (var odd in new[] { "[\"-1\",\"0\"]", "[\"2\"]", "[\"<b>\",\"0\"]", "2" }) Assert.False(InFmMomentStore.Receive("{\"wall\":{\"key\":\"b|3\",\"score\":" + odd + "}}"));
        }
    }
}
