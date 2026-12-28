using Xunit;

namespace SeasonReview.Tests
{
    public class FlowBookTests
    {
        private static FlowBook Played(int to, int from = 0)
        {
            var book = new FlowBook(); for (int m = from; m <= to; m++) book.Add("a", m, m * .01, m * .02, m / 10, m / 5, m / 20, m / 10); return book;
        }

        [Fact]
        public void TheLastFifteenMinutes()
        {
            Assert.True(Played(60).Since(45, out var part));
            Assert.Equal(.15, part.Xu, 6); Assert.Equal(.30, part.Xt, 6); Assert.Equal(2, part.Su); Assert.Equal(3, part.St); Assert.Equal(1, part.Ou); Assert.Equal(2, part.Ot); Assert.Equal(-1, part.Lean);
        }

        [Fact]
        public void AMinuteNobodySawSaysNothing()
        {
            Assert.False(Played(60, 50).Since(45, out _)); Assert.False(Played(60).Since(60, out _)); Assert.False(new FlowBook().Since(5, out _)); Assert.Equal(50, Played(60, 50).First);
        }

        [Fact]
        public void TheSecondHalfGoesOnAfterStoppageTime()
        {
            var book = Played(51); book.Add("a", 46, .60, 1.2, 6, 11, 3, 6); Assert.Equal(0, book.First); Assert.True(book.Since(31, out var part)); Assert.Equal(3, part.Su);
            book = Played(51); book.Add("a", 3, 0, 0, 0, 0); Assert.Equal(3, book.First);   // the match loaded again
        }

        [Fact]
        public void TheRatingOfFifteenMinutesAgo()
        {
            var form = new FormBook();
            for (int m = 40; m <= 60; m++) { Assert.True(form.Turn("a", m)); form.Add("Lee", 7f - (m - 40) * .05f); if (m >= 55) form.Add("New", 6.8f); }
            Assert.False(form.Turn("a", 60)); Assert.Equal(-.8f, form.Moved("Lee", 6f)!.Value, 3); Assert.Null(form.Moved("New", 6.8f)); Assert.Null(form.Moved("Kim", 7f));
            Assert.True(form.Turn("a", 46)); form.Add("Lee", 6f); Assert.Null(form.Moved("Lee", 6f)); Assert.True(form.Turn("b", 1)); Assert.Null(form.Moved("Lee", 6f));
        }
    }
}
