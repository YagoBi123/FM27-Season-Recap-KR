using System;
using System.IO;
using System.Threading;
using Xunit;

namespace SeasonReview.Tests
{
    public class ReviewPerformanceTests
    {
        [Fact]
        public void PanelPreparationRunsOffTheGameThreadAndPresentsOnIt()
        {
            int gameThread = Environment.CurrentManagedThreadId;
            Action<GameRecord> continuation = null;
            int workerThread = gameThread;
            bool readOnly = false;
            PanelModel shown = null;
            using var began = new ManualResetEventSlim();
            var panel = new PanelRead((spec, done) => { continuation = done; return true; },
                TestData.English, TestData.Money, "test", model =>
                {
                    Assert.Equal(gameThread, Environment.CurrentManagedThreadId);
                    shown = model;
                }, _ => { }, prepareDetails: (_, _) =>
                {
                    workerThread = Environment.CurrentManagedThreadId;
                    readOnly = DiskWrites.Forbidden;
                    began.Set();
                });

            panel.Start();
            Assert.True(panel.ReadingGame);
            continuation(TestData.Season());
            continuation(TestData.Season());
            Assert.True(began.Wait(TimeSpan.FromSeconds(3)));
            Assert.False(panel.ReadingGame);
            Assert.NotEqual(gameThread, workerThread);
            Assert.True(readOnly);
            Assert.True(SpinWait.SpinUntil(() => { panel.Tick(); return shown != null; }, TimeSpan.FromSeconds(3)));
            Assert.NotEmpty(shown.Tabs);
        }

        // review-aside-v1
        [Fact]
        public void TheDocumentIsMadeOnAWorkerAndFmOnlyWritesNewAmounts()
        {
            int gameThread = Environment.CurrentManagedThreadId, asked = 0;
            var known = new System.Collections.Concurrent.ConcurrentDictionary<double, string>();
            string Fm(double pounds) { Assert.Equal(gameThread, Environment.CurrentManagedThreadId); asked++; return known[pounds] = "FM " + pounds; }
            for (int round = 0; round < 2; round++)
            {
                Action<GameRecord> continuation = null; PanelModel shown = null; asked = 0;
                var panel = new PanelRead((spec, done) => { continuation = done; return true; }, TestData.English, Fm, "test", model => shown = model, _ => { },
                    prepareDetails: (_, _) => { }, knownMoney: pounds => known.TryGetValue(pounds, out var text) ? text : null);
                panel.Start(); continuation(TestData.Season()); continuation(TestData.Season());
                Assert.True(SpinWait.SpinUntil(() => { panel.Tick(); return shown != null; }, TimeSpan.FromSeconds(5)));
                Assert.False(panel.InFlight);
                if (round == 0) Assert.True(asked > 0);
            }
            var data = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            var draft = new ReviewDraft(data, TestData.English(), _ => null, "test");
            Assert.NotEmpty(draft.Missing);
            Assert.False(draft.Ask(_ => null));   // FM keeps an amount to itself: made here as before, nothing waits
            draft.Finish(TestData.Money);
            Assert.Empty(draft.Missing);
            Func<ReportDocument, string> page = doc => HtmlRenderer.Render(doc, interactive: true);
            var direct = ReportBuilder.Build(SeasonDataBuilder.Build(TestData.Season(), _ => { }), TestData.English(), TestData.Money, "test");
            Assert.Equal(page(direct), page(draft.Document));   // made twice from the same data: the same review
        }

        [Fact]
        public void ClosingThePanelCancelsBackgroundPreparation()
        {
            Action<GameRecord> continuation = null;
            using var started = new ManualResetEventSlim();
            using var cancelled = new ManualResetEventSlim();
            int shows = 0;
            var panel = new PanelRead((spec, done) => { continuation = done; return true; },
                TestData.English, TestData.Money, "test", _ => shows++, _ => { },
                prepareDetails: (_, token) =>
                {
                    started.Set();
                    SpinWait.SpinUntil(() => token.IsCancellationRequested, TimeSpan.FromSeconds(3));
                    if (token.IsCancellationRequested) cancelled.Set();
                });
            panel.Start();
            continuation(TestData.Season());
            continuation(TestData.Season());
            Assert.True(started.Wait(TimeSpan.FromSeconds(3)));
            panel.Abandon();
            Assert.True(cancelled.Wait(TimeSpan.FromSeconds(3)));
            panel.Tick();
            Assert.False(panel.InFlight);
            Assert.Equal(0, shows);
        }

        [Fact]
        public void LocalImagesReadTheirFullContentsOnlyWhenUsed()
        {
            var folder = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            try
            {
                var path = Directory.CreateDirectory(Path.Combine(folder, "artwork")).FullName;
                var filename = Path.Combine(path, "crest.jpg");
                File.WriteAllBytes(filename, ReportArtwork.DrawnTrophy("Premier League", null).Bytes);
                var data = new SeasonData
                {
                    Details = new SeasonDetails { Artwork = new ArtworkSettings { Crest = "crest.jpg" } },
                };
                var art = ReportArtwork.Load(data, folder, _ => { });
                Assert.NotNull(art.Crest);
                Assert.False(art.Crest.Contents.IsValueCreated);
                var pixels = ArtworkPixels.Decode(art.Crest, 96);
                Assert.True(art.Crest.Contents.IsValueCreated);
                Assert.Equal(96, pixels.Height);
                Assert.True(pixels.Width < pixels.Height);
            }
            finally { Directory.Delete(folder, true); }
        }

        [Fact]
        public void HotkeysCanBeDisabledWithoutPollingWindows()
        {
            Assert.True(Hotkey.TryParse("off", out var key));
            Assert.True(key.Disabled);
            Assert.False(key.PressedThisFrame());
            Assert.Equal("Off", key.ToString());
        }
    }
}
