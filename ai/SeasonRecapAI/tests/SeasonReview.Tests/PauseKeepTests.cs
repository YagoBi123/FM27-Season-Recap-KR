using System;
using System.Reflection;
using Xunit;

namespace SeasonReview.Tests
{
    // pause-keep-v1: the overlays stand still only while the user has stopped a running match.
    [Collection("live match")]
    public class PauseKeepTests
    {
        private static readonly BindingFlags Any = BindingFlags.NonPublic | BindingFlags.Public | BindingFlags.Static | BindingFlags.Instance;
        private static void Set(string name, object value) => typeof(LiveMatch).GetField(name, Any).SetValue(null, value);

        private static bool Paused(string play = "False", string replay = "False", string over = "False", string time = "52:10", string period = "SecondHalf",
            double flagAge = 0, double clockStill = 5, bool done = false, string flagHome = "North")
        {
            var last = typeof(LiveMatch).GetField("_last", Any); object kept = last.GetValue(null);
            try
            {
                object result = Activator.CreateInstance(last.FieldType, true);
                last.FieldType.GetField("match", Any).SetValue(result, new LiveMatch.Detail { home = "North", away = "South", date = "2027-10-20", live = true, done = done, period = period });
                last.SetValue(null, result);
                var now = DateTime.UtcNow;
                Set("_flagPlay", play); Set("_flagReplay", replay); Set("_flagOver", over); Set("_flagTime", time);
                Set("_flagHome", flagHome); Set("_flagAway", "South"); Set("_flagDate", "2027-10-20");
                Set("_flagAt", now.AddSeconds(-flagAge)); Set("_clockMovedAt", now.AddSeconds(-clockStill));
                return LiveMatch.PausedNow(now);
            }
            finally
            {
                last.SetValue(null, kept);
                foreach (var f in new[] { "_flagPlay", "_flagReplay", "_flagOver", "_flagTime", "_flagHome", "_flagAway", "_flagDate" }) Set(f, null);
                Set("_flagAt", default(DateTime)); Set("_clockMovedAt", default(DateTime));
            }
        }

        [Theory]
        [InlineData("FirstHalf")] [InlineData("SecondHalf")] [InlineData("ExtraTimeFirstHalf")] [InlineData("후반")]
        public void A_stopped_match_holds(string period) => Assert.True(Paused(period: period));

        [Theory]
        [InlineData("HalfTime")] [InlineData("ExtraTimeHalfTime")] [InlineData("FullTime")] [InlineData("AfterExtraTime")] [InlineData("PenaltyShootout")]
        [InlineData("HT")] [InlineData("하프타임")] [InlineData("경기 종료")]
        public void A_break_or_the_end_does_not(string period) => Assert.False(Paused(period: period));

        [Theory]
        [InlineData("0:00")] [InlineData("45:00")] [InlineData("90:00")] [InlineData("105:00")]
        public void The_whistle_of_a_half_does_not(string time) => Assert.False(Paused(time: time));

        [Fact]
        public void Only_a_fresh_plain_stop_of_this_match_counts()
        {
            Assert.False(Paused(play: "True")); Assert.False(Paused(play: null)); Assert.False(Paused(replay: "True"));
            Assert.False(Paused(done: true)); Assert.False(Paused(flagHome: "East")); Assert.False(Paused(flagAge: 9));
            Assert.True(Paused(flagAge: 6)); Assert.True(Paused(time: "45:20"));
        }

        [Fact]
        public void On_the_overview_the_clock_must_stand_still_too()
        {
            Assert.False(Paused(over: "True", clockStill: .4)); Assert.True(Paused(over: "True", clockStill: 2));
        }
    }
}
