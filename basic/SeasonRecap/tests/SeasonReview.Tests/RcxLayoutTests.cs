using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    public sealed class RcxLayoutTests
    {
        [Theory]
        [InlineData(0, -1)]
        [InlineData(1280, 0)]
        [InlineData(1366, 0)]
        [InlineData(1367, 1)]
        [InlineData(2199, 1)]
        [InlineData(2200, 2)]
        [InlineData(2560, 2)]
        public void BreaksOnUsableWidth(int width, int tier) =>
            Assert.Equal(tier, RecapRcx.Tier(width));

        [Fact]
        public void SameAspectDoesNotCollapseToOneTier()
        {
            Assert.Equal(0, RecapRcx.Tier(RecapRcx.AvailableWidth(1892, 1920, 1280, true)));
            Assert.Equal(1, RecapRcx.Tier(RecapRcx.AvailableWidth(1892, 1920, 1920, true)));
            Assert.Equal(2, RecapRcx.Tier(RecapRcx.AvailableWidth(1892, 1920, 2560, true)));
            Assert.Equal(1, RecapRcx.Tier(RecapRcx.AvailableWidth(2048, 2048, 2560, false)));
            Assert.Equal(-1, RecapRcx.Tier(RecapRcx.AvailableWidth(1892, float.NaN, 2560, true)));
            Assert.Equal(-1, RecapRcx.Tier(float.NaN));
        }

        [Fact]
        public void DetailUsesIdentityAndNeverFallsBackToAnUnrelatedTab()
        {
            var model = new PanelModel();
            var combined = new PanelTab { Id = "story" };
            combined.Parts.Add(("lineup", 0));
            model.Tabs.Add(combined);
            Assert.Equal(0, RecapRcx.FindDetail(model, "lineup"));
            Assert.Equal(-1, RecapRcx.FindDetail(model, "career"));
            model.Tabs.Add(new PanelTab { Id = "lineup" });
            Assert.Equal(1, RecapRcx.FindDetail(model, "lineup"));
            Assert.Null(RecapRcx.For(model, null));
        }

        [Fact]
        public void ProjectionCacheUsesTheFinishedSourceNotTheDisplayLabel()
        {
            var doc = new ReportDocument { Data = new SeasonData(), Season = "2028/29" };
            var owner = new PanelModel { Document = doc };
            var a = new PanelModel { Document = doc, Source = owner };
            var b = new PanelModel { Document = doc, Source = owner };
            Assert.Same(RecapRcx.For(a, null), RecapRcx.For(b, null));
            Assert.NotSame(RecapRcx.For(a, null), RecapRcx.For(new PanelModel { Document = doc }, null));
            b.Message = "읽는 중";
            Assert.Null(RecapRcx.For(b, null));
        }
    }
}
