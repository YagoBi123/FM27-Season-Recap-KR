using Xunit;

namespace SeasonReview.Tests
{
    public class ShootoutWordsTests
    {
        // Every sentence must hold: play the rest of the shootout out in all ways and see that the named kick decides it.
        [Fact]
        public void EverySentenceIsTrue()
        {
            int said = 0;
            for (int ours = 0; ours <= 8; ours++) for (int theirs = System.Math.Max(0, ours - 1); theirs <= ours + 1; theirs++)
                for (int us = 0; us <= ours; us++) for (int them = 0; them <= theirs; them++)
                {
                    string say = ShootoutWords.Say(us, ours, them, theirs); if (say == "") continue;
                    said++; Assert.False(Over(us, ours, them, theirs, out _));
                    bool both = say.StartsWith("넣고"), our = say is "넣으면 이겨요" or "못 넣으면 져요" || both, goal = say is "넣으면 이겨요" or "먹히면 져요" || both, win = say.EndsWith("이겨요");
                    int a = us + (our && goal ? 1 : 0), an = ours + (our ? 1 : 0), b = them + (!our && goal ? 1 : 0), bn = theirs + (!our || both ? 1 : 0);
                    // A kick that comes first may change the count only if it is the other side's, and then the worst of it must still leave the sentence true.
                    Assert.True(Over(a, an, b, bn, out bool ourWin), $"{us}/{ours} {them}/{theirs} {say}"); Assert.Equal(win, ourWin);
                }
            Assert.True(said > 40);
        }

        private static bool Over(int us, int ours, int them, int theirs, out bool win)
        {
            win = us > them;
            if (ours >= 5 && theirs >= 5) return ours == theirs && us != them;
            return us > them + System.Math.Max(0, 5 - theirs) || them > us + System.Math.Max(0, 5 - ours);
        }

        [Theory]
        [InlineData(3, 3, 2, 3, "넣고 막으면 이겨요")]
        [InlineData(4, 4, 2, 3, "막으면 이겨요")]
        [InlineData(4, 4, 3, 4, "넣으면 이겨요")]
        [InlineData(5, 5, 5, 5, "넣고 막으면 이겨요")]
        [InlineData(6, 6, 5, 5, "막으면 이겨요")]
        [InlineData(5, 6, 5, 5, "먹히면 져요")]
        [InlineData(2, 3, 2, 3, "")]
        [InlineData(2, 4, 4, 4, "")]
        public void Examples(int us, int ours, int them, int theirs, string want) => Assert.Equal(want, ShootoutWords.Say(us, ours, them, theirs));
    }
}
