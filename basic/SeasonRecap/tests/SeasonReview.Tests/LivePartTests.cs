using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>live-part-v1: a match tick moves the version but not the full version, so a page that has the full answer asks
    /// only the small match part; anything else moves both.</summary>
    public class LivePartTests
    {
        [Fact]
        public void MatchTickKeepsFullVersionAndOtherChangesMoveIt()
        {
            long v0 = LiveHub.Version, f0 = LiveHub.FullVersion;
            LiveHub.PublishMatch("{\"live\":true,\"time\":\"12:00\"}");
            Assert.True(LiveHub.Version > v0);
            Assert.Equal(f0, LiveHub.FullVersion);
            string part = LiveHub.MatchPart;
            Assert.Contains("\"liveMatch\":{\"live\":true,\"time\":\"12:00\"}", part);
            Assert.Contains("\"fv\":" + f0, part);
            LiveHub.PastChanged();
            Assert.True(LiveHub.FullVersion > f0);
            long f1 = LiveHub.FullVersion;
            LiveHub.ClearMatch();
            Assert.True(LiveHub.FullVersion > f1);
            Assert.Contains("\"liveMatch\":null", LiveHub.MatchPart);
        }
        /// <summary>empty-read-v1: an empty read of the same day is waited out, a short one is taken after three.</summary>
        [Fact]
        public void AnEmptyReadOfTheSameDayDoesNotReplaceTheSeason()
        {
            SeasonData Read(int n)
            {
                var d = new SeasonData { Career = "empty-read-test", Club = "Test FC", Season = "2026/27", Date = new System.DateTime(2026, 9, 13) };
                for (int i = 0; i < n; i++) d.Matches.Add(new MatchResult { Date = new System.DateTime(2026, 8, 10).AddDays(i * 7) });
                return d;
            }
            var doc = new ReportDocument();
            var full = Read(5); LiveHub.Publish(full, doc, "test");
            Assert.Same(full, LiveHub.LastSeasonData);
            for (int i = 0; i < 20; i++) LiveHub.Publish(Read(0), doc, "test");
            Assert.Same(full, LiveHub.LastSeasonData);
            for (int i = 0; i < 4; i++) LiveHub.Publish(Read(5), doc, "test");
            for (int i = 0; i < 3; i++) LiveHub.Publish(Read(4), doc, "test");
            Assert.Equal(5, LiveHub.LastSeasonData.Matches.Count);
            LiveHub.Publish(Read(4), doc, "test");
            Assert.Equal(4, LiveHub.LastSeasonData.Matches.Count);
        }
    }
}
