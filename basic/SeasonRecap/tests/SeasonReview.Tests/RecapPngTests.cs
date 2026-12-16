using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Xunit;
using static SeasonReview.RecapPng;

namespace SeasonReview.Tests
{
    public sealed class RecapPngTests
    {
        [Theory]
        [InlineData(1280, 720)]
        [InlineData(1600, 900)]
        [InlineData(1920, 1080)]
        public void TopDownPanelBecomesBottomUpPixelsAtAnyUiScale(int w, int h)
        {
            foreach (double scale in new[] { 1.0, 1.25, 1.5 })
            {
                var screen = new Bounds(10, 20, w / scale, h / scale);
                var panel = new Bounds(10 + w / 8.0 / scale, 20 + h / 4.0 / scale, w / 2.0 / scale, h / 4.0 / scale);
                var crop = Crop(screen, panel, w, h);
                Assert.Equal(new Pixels(w / 8, h / 2, w / 2, h / 4), crop);
                Assert.Equal(new Pixels(0, 180, 1280, 360), Fit(crop));
            }
            Assert.Equal(new Pixels(280, 0, 720, 720), Fit(new Pixels(0, 0, 500, 500)));
        }

        [Fact]
        public void RoundsInwardForPanelAndOutwardForProgressAndRejectsInvalidBounds()
        {
            var screen = new Bounds(0, 0, 100, 100);
            var box = new Bounds(1.2, 2.9, 4.5, 6.8);
            Assert.Equal(new Pixels(2, 91, 3, 6), Crop(screen, box, 100, 100));
            Assert.Equal(new Pixels(1, 90, 5, 8), Crop(screen, box, 100, 100, cover: true));
            Assert.Throws<ArgumentOutOfRangeException>(() => Crop(default, box, 100, 100));
            Assert.Throws<ArgumentOutOfRangeException>(() => Crop(screen, new Bounds(-5, 1, 12, 12), 100, 100));
        }

        [Fact]
        public void CompositionKeepsTheFrameOpaqueAndOmitsOutsidePixelsAndProgress()
        {
            const uint outside = 0xff11aa00, bg = 0xff101010;
            var pixels = Enumerable.Repeat(outside, 16).ToArray();
            pixels[5] = 0x000000ff;
            pixels[6] = 0x000000ff;
            pixels[9] = 0x00ffffff;
            pixels[10] = outside; // the progress label is redacted
            var output = new uint[1280 * 720];
            Compose(pixels, 4, new Pixels(1, 1, 2, 2), output, bg, new Pixels(2, 2, 1, 1));
            Assert.Equal(bg, output[279]); // left letterbox
            Assert.Equal(0xff0000ffu, output[280]);
            Assert.Equal(0xffffffffu, output[719 * 1280 + 280]);
            Assert.Equal(bg, output[719 * 1280 + 999]);
            Assert.DoesNotContain(outside, output);
            Assert.True(output.All(p => (p >> 24) == 255));
        }

        [Fact]
        public async Task SameNameNeverReplacesExistingPngEvenWithConcurrentSaves()
        {
            string root = Path.Combine(Path.GetTempPath(), "RecapPng-" + Guid.NewGuid().ToString("N"));
            string folder = Folder(root, "야고비 결산", "브래드포드 시티", "2027/28");
            Assert.Equal(Path.Combine(root, "야고비 결산", "브래드포드 시티 2027-28"), folder);
            Assert.Equal("_CON", Clean("CON"));
            Assert.DoesNotContain("..", Clean("../"));
            Assert.True(Clean(new string('A', 250)).Length <= 64);
            using (DiskWrites.Forbid("test"))
                Assert.Throws<InvalidOperationException>(() => Write(folder, "11월-월간", new byte[] { 1 }));
            Assert.False(Directory.Exists(root));
            try
            {
                string first = Write(folder, "11월-월간", new byte[] { 1 });
                Assert.Equal("11월-월간.png", first);
                var results = await Task.WhenAll(WriteAsync(folder, "11월-월간", new byte[] { 2 }),
                                                 WriteAsync(folder, "11월-월간", new byte[] { 3 }));
                Assert.All(results, result => Assert.Null(result.Error));
                Assert.Equal(new[] { "11월-월간 (2).png", "11월-월간 (3).png" }, results.Select(r => r.File).OrderBy(s => s));
                Assert.Equal(new byte[] { 1 }, File.ReadAllBytes(Path.Combine(folder, first)));
            }
            finally { if (Directory.Exists(root)) Directory.Delete(root, true); }
        }
    }
}
