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
    }
}
