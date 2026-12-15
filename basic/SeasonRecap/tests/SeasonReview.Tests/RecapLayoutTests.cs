using System;
using Xunit;

namespace SeasonReview.Tests
{
    public class RecapLayoutTests
    {
        [Fact]
        public void SeasonTypeSizesRespectRoleBoundsAtEveryPanelTextSetting()
        {
            foreach (float scale in new[] { 0.90f, 1f, 1.15f })
            {
                foreach (float body in new[] { 12f, 13f, 14f, 16f })
                    Assert.InRange(RecapLayout.Font(body, scale), 12f, 13f);
                Assert.InRange(RecapLayout.Font(9f, scale), 10.5f, 12f);
                Assert.InRange(RecapLayout.Font(20f, scale), 18f, 22f);
                Assert.InRange(RecapLayout.Font(23f, scale), 22f, 24f);
            }
        }

        [Theory]
        [InlineData(1280, 720)]
        [InlineData(1600, 900)]
        [InlineData(1920, 1080)]
        public void OwnPanelLeavesSpaceForDenseBriefing(int width, int height)
        {
            // Geometry budget, not a native font/render test. The panel's own zoom
            // depends on the screen, not the game skin. Reserve a 48 px toolbar,
            // an optional one-line stale indicator, and the inter-section spacing.
            double factor = (double)width / RecapLayout.Width;
            double w = width / factor, h = height / factor;
            double innerX = RecapLayout.PaddingX * 2 + 2;
            double innerY = RecapLayout.PaddingY * 2 + 2 + 48 + 24 + 8;
            foreach (var size in new[] { PanelSize.Full, PanelSize.Large, PanelSize.Small })
            {
                double outerWidth = size switch
                {
                    PanelSize.Full => w - PanelLayout.FullScreenEdge * 2,
                    PanelSize.Large => Math.Min(PanelLayout.LargeWidth, w * PanelLayout.LargeMaxWidthPercent / 100),
                    _ => Math.Min(RecapLayout.SmallWidth, w * RecapLayout.SmallMaxWidth / 100)
                };
                double outerHeight = size == PanelSize.Full ? h - PanelLayout.FullScreenEdge * 2 : h * RecapLayout.MaxHeight / 100;
                Assert.True(outerWidth - innerX >= RecapLayout.MinBodyWidth);
                Assert.True(outerHeight - innerY >= RecapLayout.MinBodyHeight);
            }
        }
    }
}
