using System;
using System.Linq;
using System.Reflection;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>first-read-v1: the background rehearsal must not leave anything behind for the real read.</summary>
    [CollectionDefinition("first use", DisableParallelization = true)]
    public class FirstUseCollection { }

    [Collection("first use")]
    public class FirstUseTests
    {
        private static object Static(Type type, string name) =>
            type.GetField(name, BindingFlags.Static | BindingFlags.NonPublic).GetValue(null);

        private static void Reset() =>
            typeof(FirstUse).GetField("_done", BindingFlags.Static | BindingFlags.NonPublic).SetValue(null, 0);

        [Fact]
        public void RehearsalLeavesTheMonthBookAndTheRealReviewAlone()
        {
            Reset();
            var before = (Static(typeof(MonthBook), "_last"), Static(typeof(MonthBook), "_lastKey"), Static(typeof(MonthBook), "_lastMatch"));
            var raw = TestData.Season(3);
            FirstUse.Rehearse(raw, TestData.English, "test");
            Assert.Equal(1, Static(typeof(FirstUse), "_done"));
            Assert.Equal(before, (Static(typeof(MonthBook), "_last"), Static(typeof(MonthBook), "_lastKey"), Static(typeof(MonthBook), "_lastMatch")));

            var after = ReportBuilder.Build(SeasonDataBuilder.Build(raw, _ => { }), TestData.English(), TestData.Money, "test");
            var plain = ReportBuilder.Build(SeasonDataBuilder.Build(TestData.Season(3), _ => { }), TestData.English(), TestData.Money, "test");
            Assert.Equal(HtmlRenderer.Render(plain, interactive: true), HtmlRenderer.Render(after, interactive: true));
        }

        [Fact]
        public void AReadWithoutAClubIsNotTheRehearsal()
        {
            Reset();
            FirstUse.Rehearse(new GameRecord(), TestData.English, "test");
            Assert.Equal(0, Static(typeof(FirstUse), "_done"));
        }

        [Fact]
        public void AFailingTextFileNeverReachesTheRead()
        {
            Reset();
            FirstUse.Rehearse(TestData.Season(), () => throw new InvalidOperationException("no text"), "test");
            Assert.False(DiskWrites.Forbidden);
        }
    }
}
