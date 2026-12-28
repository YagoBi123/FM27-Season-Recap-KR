using System.Reflection;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // nc-retry-v1 (12-28 Leyton 3-2 Hull): one empty header is asked again; only the fourth in a row says "no club".
    public class NoClubTests
    {
        [Fact]
        public void OneEmptyAnswerIsNotASacking()
        {
            var club = typeof(LiveHub).GetField("_statsClub", BindingFlags.NonPublic | BindingFlags.Static);
            object before = club.GetValue(null);
            try
            {
                LiveHub.NoClub(null, null, false);
                club.SetValue(null, "레이턴 오리엔트");
                for (int i = 0; i < 3; i++) LiveHub.NoClub(null, null);
                Assert.Contains("\"noClub\":false", LiveHub.NoClubJson);
                Assert.Equal("레이턴 오리엔트", club.GetValue(null));
                LiveHub.NoClub(null, null, false);   // a good read in between starts the count again
                for (int i = 0; i < 3; i++) LiveHub.NoClub(null, null);
                Assert.Contains("\"noClub\":false", LiveHub.NoClubJson);
                LiveHub.NoClub(null, null);
                string first = LiveHub.NoClubJson;
                Assert.Contains("\"noClub\":true", first);
                Assert.Null(club.GetValue(null));
                LiveHub.NoClub(null, null);
                Assert.NotEqual(first, LiveHub.NoClubJson);   // a new answer carries a new number
            }
            finally { LiveHub.NoClub(null, null, false); club.SetValue(null, before); }
        }
    }
}
