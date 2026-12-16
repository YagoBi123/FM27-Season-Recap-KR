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
                    Assert.InRange(RecapLayout.Font(body, scale), 11.25f, 12.75f);
                Assert.InRange(RecapLayout.Font(9f, scale), 10.5f, 11.5f);
                Assert.InRange(RecapLayout.Font(20f, scale), 16f, 20f);
                Assert.InRange(RecapLayout.Font(23f, scale), 19.5f, 22.5f);
            }
        }

        [Theory]
        [InlineData(1280, 720, 1.0)]
        [InlineData(1600, 900, 1.0)]
        [InlineData(1920, 1080, 1.0)]
        [InlineData(2560, 1440, 1.333)]
        [InlineData(3840, 2160, 2.0)]
        public void RecapFollowsFmZoomWhenFmIsScaledToScreen(int w, int h, double zoom)
        {
            // rcu-fmscale-v1: FM's panel = ScaleWithScreenSize 1920x1080, match 0.5. Below 1080p it keeps 1:1 (canvas ≥ 1280x720).
            float fm = RecapLayout.PanelZoom(2, 1f, 1920, 1080, 0, 0.5f, 96, 96, 96, w, h);
            Assert.Equal(zoom, RecapLayout.Zoom(fm, w, h), 3);
        }

        [Fact]
        public void FmInterfaceZoomMovesTheRecapToo()
        {
            float big = RecapLayout.PanelZoom(0, 1.25f, 0, 0, 0, 0, 0, 0, 0, 2560, 1440);
            Assert.Equal(1.25f, RecapLayout.Zoom(big, 2560, 1440), 3);
            float tooBig = RecapLayout.PanelZoom(0, 2f, 0, 0, 0, 0, 0, 0, 0, 1920, 1080);
            Assert.Equal(1.5f, RecapLayout.Zoom(tooBig, 1920, 1080), 3);   // canvas would be 960 wide → held at 1280
            Assert.Equal(1f, RecapLayout.Zoom(float.NaN, 1920, 1080), 3);
            Assert.Equal(1f, RecapLayout.Zoom(float.NaN, 1600, 900), 3);
            var (rw, rh) = RecapLayout.ReferenceFor(1.333f, 2560, 1440);
            Assert.InRange(rw, 1919, 1921); Assert.InRange(rh, 1079, 1081);
            Assert.Equal(192f, RecapLayout.SideGap(1920f, 14f), 3);   // 10 % each side
            Assert.Equal(160f, RecapLayout.SideGap(1600f, 14f), 3);
            Assert.Equal(40f, RecapLayout.SideGap(1280f, 14f), 3);    // body stays 1200
            Assert.Equal(490f, RecapLayout.SideGap(2580f, 14f), 3);   // ultrawide: body capped 1600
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
            double factor = RecapLayout.Zoom(RecapLayout.PanelZoom(2, 1f, 1920, 1080, 0, 0.5f, 96, 96, 96, width, height), width, height);
            double w = width / factor, h = height / factor;
            double innerX = RecapLayout.PaddingX * 2 + 2;
            double innerY = RecapLayout.PaddingY * 2 + 2 + 48 + 24 + 8;
            foreach (var size in new[] { PanelSize.Full, PanelSize.Large, PanelSize.Small })
            {
                double outerWidth = size switch
                {
                    PanelSize.Full => w - RecapLayout.SideGap((float)w, PanelLayout.FullScreenEdge) * 2,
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
