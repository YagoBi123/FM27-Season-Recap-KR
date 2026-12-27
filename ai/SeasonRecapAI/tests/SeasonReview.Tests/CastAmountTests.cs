using System.Collections.Generic;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public class CastAmountTests
    {
        private static string[] Left(string on, string shown, string caps, string less, int minute)
        {
            var times = new Dictionary<string, int>(); foreach (string kind in shown.Split(',').Where(k => k != "")) times[kind] = times.GetValueOrDefault(kind) + 1;
            var left = new HashSet<string> { "old" }; CastAmount.Left(on.Split(','), left, times, caps, less, minute); return left.OrderBy(k => k).ToArray();
        }

        [Fact]
        public void Without_a_setting_all_may_come()
        {
            Assert.Equal(new[] { "over", "tail", "wall" }, Left("wall,tail,over", "wall,wall,wall,tail,tail,over,over", "", "", 88));
        }

        [Fact]
        public void A_full_group_waits_and_a_goal_is_never_held_back()
        {
            Assert.Equal(new[] { "film", "over" }, Left("wall,tail,over,film", "wall,tail,again,film,film", "shot:3,flow:1", "", 90));
            Assert.Equal(new[] { "film" }, Left("wall,over,film", "", "shot:0,flow:0", "", 50));
            Assert.Equal(new[] { "over", "wall" }, Left("wall,over", "wall", "shot:3,flow:1", "", 40));   // the second one from the half hour on
            Assert.Equal(new[] { "over" }, Left("wall,over", "wall", "shot:3,flow:1", "", 5));
        }

        [Theory]
        [InlineData(3, 0, 1)] [InlineData(3, 45, 2)] [InlineData(3, 90, 3)] [InlineData(12, 0, 2)] [InlineData(12, 80, 12)] [InlineData(0, 90, 0)] [InlineData(1, 0, 1)]
        public void The_cap_is_spread_over_the_match(int cap, int minute, int by) => Assert.Equal(by, CastAmount.By(cap, minute));

        [Fact]
        public void Seen_less_means_once_a_match()
        {
            Assert.Equal(new[] { "tail", "wall" }, Left("wall,tail", "", "", "wall", 10)); Assert.Equal(new[] { "tail" }, Left("wall,tail", "wall,tail", "", "wall", 60));
        }

        [Fact]
        public void The_lists_are_kept_as_they_are_saved()
        {
            Assert.Equal("a,b", CastAmount.With("a", "b")); Assert.Equal("a,b", CastAmount.With("a,b", "b")); Assert.Equal("b", CastAmount.With("", "b"));
            Assert.Equal("none", CastAmount.Without("a", "a", "none")); Assert.Equal("a,v2", CastAmount.Without("a,b,v2", "b", "none"));
            Assert.Equal(-1, CastAmount.Cap("shot:x,flow:-2", "flow")); Assert.Equal(-1, CastAmount.Cap("shot:x", "shot")); Assert.Equal(5, CastAmount.Cap("flow:2,shot:5", "shot"));
        }

        [Fact]
        public void The_strip_has_both_buttons_and_the_way_back()
        {
            var grip = new CastGrip { Less = 1 }; grip.Seat(new CastDir(), new CastGrip.Area { X = 14, Y = 330, W = 290, H = 200 }, default, 1456, 818);
            float mid = grip.Strip.Y + 15, right = grip.Strip.X + grip.Strip.W;
            Assert.Equal(CastGrip.Spot.Off, grip.At(right - 95, mid)); Assert.Equal(CastGrip.Spot.Less, grip.At(right - 170, mid)); Assert.Equal(CastGrip.Spot.Pull, grip.At(grip.Strip.X + 60, mid));
            grip.Less = 0; Assert.Equal(CastGrip.Spot.Pull, grip.At(right - 170, mid));
            Assert.Equal(CastGrip.Spot.Undo, grip.At(right - 40, mid, true)); Assert.Equal(CastGrip.Spot.None, grip.At(grip.Strip.X + 40, mid, true));
        }
    }
}
