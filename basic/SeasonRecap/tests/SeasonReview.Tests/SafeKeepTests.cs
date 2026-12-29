using System;
using System.IO;
using System.Linq;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>safe-keep-v1: the record books are not written over when they cannot be read, and a save that failed says so.</summary>
    public sealed class SafeKeepTests : IDisposable
    {
        private readonly string _dir = Path.Combine(Path.GetTempPath(), "safe-keep-" + Guid.NewGuid().ToString("N"));
        public void Dispose() { try { Directory.Delete(_dir, true); } catch (Exception) { } }

        private static SeasonData Season(string season)
        {
            var d = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            d.Season = season; d.Career = "Safe"; d.CareerStart = "2026-07-01"; d.Club ??= "Example FC"; d.SeasonComplete = true;
            Assert.NotNull(d.Total);
            return d;
        }
        private string Journal => SeasonHistory.FilePath(_dir, SeasonHistory.JournalFolder, "Safe", "2026-07-01", "*", "*");
        private string SeasonFile(SeasonData d) => SeasonHistory.FilePath(_dir, SeasonHistory.SeasonFolder, d.Career, d.CareerStart, d.Club, d.Season);
        private string[] Lines() => SeasonHistory.ReadJournalLines(Journal, _ => { }).Select(l => l.Season).ToArray();

        [Fact]
        public void ALockedJournalIsLeftAloneAndTheSaveIsNotDone()
        {
            Assert.True(SeasonHistory.SaveSeason(Season("2026/27"), _dir, _ => { }));
            var before = File.ReadAllBytes(Journal);
            var next = Season("2027/28");
            using (new FileStream(Journal, FileMode.Open, FileAccess.ReadWrite, FileShare.None))
                Assert.False(SeasonHistory.SaveSeason(next, _dir, _ => { }));
            Assert.Equal(before, File.ReadAllBytes(Journal));
            Assert.False(File.Exists(SeasonFile(next)));

            Assert.True(SeasonHistory.SaveSeason(next, _dir, _ => { }));   // the next try
            Assert.Equal(new[] { "2026/27", "2027/28" }, Lines());
            Assert.Single(Directory.GetFiles(Path.GetDirectoryName(Journal)));
        }

        [Fact]
        public void ABrokenJournalIsKeptNextToTheNewOne()
        {
            Assert.True(SeasonHistory.SaveSeason(Season("2026/27"), _dir, _ => { }));
            File.WriteAllText(Journal, "{\"Seasons\":[{\"Season\":\"2025/26\"");
            Assert.True(SeasonHistory.SaveSeason(Season("2027/28"), _dir, _ => { }));
            Assert.Equal(new[] { "2027/28" }, Lines());
            var aside = Assert.Single(Directory.GetFiles(Path.GetDirectoryName(Journal), "*.broken-*"));
            Assert.Contains("2025/26", File.ReadAllText(aside));
        }

        [Fact]
        public void LockedLeaguePositionsAreLeftAlone()
        {
            bool Put(int day, int place) => SeasonHistory.RecordPosition(_dir, "Safe", "2026-07-01", "Club", "2026/27", new DateTime(2026, 9, day), place, _ => { });
            Assert.True(Put(1, 5));
            string file = SeasonHistory.FilePath(_dir, SeasonHistory.PositionFolder, "Safe", "2026-07-01", "Club", "2026/27");
            var before = File.ReadAllBytes(file);
            using (new FileStream(file, FileMode.Open, FileAccess.ReadWrite, FileShare.None)) Assert.False(Put(2, 4));
            Assert.Equal(before, File.ReadAllBytes(file));
            Assert.True(Put(2, 4));
        }

        [Fact]
        public void AFolderThatCannotBeWrittenIsTold()
        {
            File.WriteAllText(_dir, "a file where the folder should be");
            try
            {
                var d = Season("2026/27");
                d.Unavailable.Clear();
                d.Income = 1;
                Assert.False(SeasonHistory.SaveSeason(d, _dir, _ => { }));
                Assert.False(SeasonHistory.SavePlayers(d, _dir, _ => { }));
                Assert.False(FinanceHistory.SaveCompleted(d, _dir, _ => { }));
            }
            finally { File.Delete(_dir); }
        }
    }
}
