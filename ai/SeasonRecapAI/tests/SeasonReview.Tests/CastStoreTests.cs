using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    [Collection("CastStore")]
    public class CastStoreTests
    {
        private static string Rows(int n) => "[" + string.Join(",", Enumerable.Range(0, n).Select(i => "{\"a\":\"" + i + "\",\"b\":\"나폴리\",\"v\":" + i + ",\"on\":1,\"ink\":\"#aa2211\"}")) + "]";
        private static bool Post(string key, string kind, int rows, string more = "") => CastStore.Receive("{\"show\":{\"key\":\"" + key + "\",\"kind\":\"" + kind + "\",\"title\":\"제목\",\"rows\":" + Rows(rows) + more + "}}");

        [Fact]
        public void A_graphic_is_taken_once_and_waits_for_its_moment()
        {
            CastStore.Clear();
            Assert.True(Post("t1", "tower", 6)); Assert.True(Post("t1", "tower", 6)); Assert.Equal(1, CastStore.Count);
            Assert.True(Post("s1", "race", 9)); Assert.Equal(2, CastStore.Count);
            Assert.Null(CastStore.Take(s => s.Kind == "duel")); Assert.Equal("race", CastStore.Take(s => s.Kind == "race").Kind);
            var tower = CastStore.Take(); Assert.Equal(6, tower.Rows.Count); Assert.Equal(0xaa2211, tower.Rows[1].Ink); Assert.Equal(0, CastStore.Count); Assert.Null(CastStore.Take());
        }

        [Fact]
        public void What_was_sent_before_the_pitch_is_looked_at_stays_for_its_match()
        {
            CastStore.Clear();
            Assert.True(Post("race|1|A|B|r1", "race", 9)); Assert.True(Post("duel|2|C|D|r1", "duel", 3));
            CastStore.Keep("2|C|D"); Assert.True(CastStore.Has("duel")); Assert.False(CastStore.Has("race")); Assert.Equal(1, CastStore.Count);
            Assert.Equal("duel", CastStore.Take().Kind); Assert.False(CastStore.Has("duel"));
            Assert.True(Post("duel|2|C|D|r1", "duel", 3)); Assert.Equal(0, CastStore.Count);   // once in a match
            Assert.True(Post("duel|2|C|D|r2", "duel", 3)); Assert.Equal(1, CastStore.Count);   // the same match played again
            CastStore.Clear();
        }

        [Fact]
        public void Too_little_or_unknown_is_refused()
        {
            CastStore.Clear();
            Assert.False(Post("a", "tower", 2)); Assert.False(Post("b", "film", 6)); Assert.False(Post("s", "sky", 9)); Assert.False(Post("", "tower", 6)); Assert.False(CastStore.Receive("[1]")); Assert.False(CastStore.Receive("{"));
            Assert.Equal(0, CastStore.Count);
            Assert.True(Post("c", "duel", 3, ",\"sub\":\"<b>x\"")); Assert.Equal("", CastStore.Take().Sub);   // no markup reaches a label
        }

        [Fact]
        public void The_answer_names_what_is_on_and_what_was_shown()
        {
            string before = CastStore.Status(true); Assert.Contains("\"on\":\"" + CastStore.On().Replace(",v2", "").Replace(",v3", "").Replace(",v4", "") + "\"", before); Assert.Contains("\"ok\":true", before);
            CastStore.Told("path", "a", "9", "4"); Assert.Contains("\"kind\":\"path\",\"w\":[\"a\",\"9\",\"4\"]", CastStore.Status(false));
            Assert.All(CastStore.First.Split(','), k => Assert.Contains(k, CastStore.Kinds.Split(','))); Assert.False(CastStore.IsOn("board")); Assert.False(CastStore.IsOn("flow")); Assert.False(CastStore.IsOn("ring")); Assert.False(CastStore.IsOn("tag")); Assert.True(CastStore.IsOn("path"));   // the ring and the tags may miss the man, so they wait for a choice
        }

        [Fact]
        public void The_league_and_its_pictures_come_with_a_tower()
        {
            string pic = System.Convert.ToBase64String(new byte[90]), all = string.Join(",", new[] { "0", "1", "2", "l", "x", "u", "p" }.Select(k => "\"" + k + "\":\"" + pic + "\""));
            Assert.True(Post("lg", "tower", 3, ",\"lg\":\"epl\",\"img\":{" + all + "}")); var s = CastStore.Take();
            Assert.Equal("epl", s.League); Assert.Equal(new[] { "0", "1", "2", "l", "u", "p" }, s.Pictures.Keys.ToArray());
        }

        // cast-lead-v1
        [Fact]
        public void The_scorers_come_with_what_they_had_before_and_go_with_another_goal()
        {
            CastStore.Clear(); string pic = System.Convert.ToBase64String(new byte[90]), all = string.Join(",", "0123456789abpoul".Select(k => "\"" + k + "\":\"" + pic + "\""));
            Assert.True(CastStore.Receive("{\"show\":{\"key\":\"lead|1\",\"kind\":\"lead\",\"goal\":1,\"rows\":[{\"a\":\"1\",\"c\":\"2\",\"b\":\"가\",\"w\":9,\"x\":8,\"v\":1,\"on\":1},{\"a\":\"2\",\"b\":\"나\",\"w\":8,\"v\":0},{\"a\":\"3\",\"b\":\"다\",\"w\":7,\"v\":2}],\"img\":{" + all + "}}}"));
            Assert.True(Post("t9", "tower", 3)); CastStore.DropGoal(); Assert.False(CastStore.Has("lead")); Assert.True(CastStore.Has("tower")); CastStore.Clear();
            Assert.True(CastStore.Receive("{\"show\":{\"key\":\"lead|2\",\"kind\":\"lead\",\"goal\":1,\"rows\":[{\"a\":\"1\",\"w\":9,\"x\":8},{\"a\":\"2\"},{\"a\":\"3\"}],\"img\":{" + all + "}}}"));
            var s = CastStore.Take(); Assert.True(s.Goal); Assert.Equal(8, s.Rows[0].X); Assert.True(double.IsNaN(s.Rows[1].X)); Assert.Equal(16, s.Pictures.Count);
        }

        // lead-why-v1
        [Fact]
        public void A_graphic_of_a_goal_that_never_came_says_what_it_waited_for()
        {
            CastStore.Clear(); CastStore.TakeLost(); string rows = ",\"rows\":[{\"a\":\"1\"},{\"a\":\"2\"},{\"a\":\"3\"}]}}";
            Assert.True(CastStore.Receive("{\"show\":{\"key\":\"lead|m|why1\",\"kind\":\"lead\",\"goal\":1" + rows)); Assert.Null(CastStore.Take(s => { s.Held = "the scorer card to go"; return false; })); Assert.Null(CastStore.TakeLost());
            CastStore.DropGoal(); string lost = CastStore.TakeLost(); Assert.Contains("no lead", lost); Assert.Contains("another goal", lost); Assert.Contains("the scorer card to go", lost); Assert.Null(CastStore.TakeLost());
            Assert.True(CastStore.Receive("{\"show\":{\"key\":\"tower|m|why2\",\"kind\":\"tower\"" + rows)); CastStore.Keep("another match"); Assert.Null(CastStore.TakeLost()); Assert.False(CastStore.Has("tower"));   // not of a goal: nothing to tell
            Assert.True(CastStore.Receive("{\"show\":{\"key\":\"lead|m|why3\",\"kind\":\"lead\",\"goal\":1" + rows)); Assert.NotNull(CastStore.Take()); Assert.Null(CastStore.TakeLost());
        }

        [Theory]
        [InlineData("path,film,v2", true)] [InlineData("long,path,v2", false)] [InlineData("path,film,v2,v3", false)] [InlineData("none", false)] [InlineData("path", true)] [InlineData("", true)]
        public void The_ranking_after_a_goal_comes_on_once_for_who_has_the_film(string saved, bool on) { string full = CastStore.Full(saved); Assert.Equal(on, full.Split(',').Contains("lead")); Assert.Equal(full, CastStore.Full(full)); }

        [Theory]
        [InlineData("race,film,v2,v3", true)] [InlineData("race,v2", true)] [InlineData("path,film,v2,v3", false)] [InlineData("race,v2,v3,v4", false)] [InlineData("none", false)] [InlineData("path", true)] [InlineData("", true)]
        public void The_lines_of_the_places_come_on_once_for_who_has_the_points(string saved, bool on) { string full = CastStore.Full(saved); Assert.Equal(on, full.Split(',').Contains("climb")); Assert.Equal(full, CastStore.Full(full)); }

        [Fact]
        public void Ratings_out_of_range_are_left_out()
        {
            Assert.True(CastStore.Receive("{\"rat\":{\"가\":7.2,\"나\":0,\"다\":11}}")); Assert.Equal(new[] { "가" }, CastStore.Ratings.Keys.ToArray());
        }

        [Theory]
        [InlineData("True", "True", 0)] [InlineData("False", "True", 1)] [InlineData("False", "False", 0)] [InlineData("False", null, 1)] [InlineData(null, null, -1)]
        public void The_pitch_is_told_from_the_board_of_figures(string overview, string highlight, int on) => Assert.Equal(on, LiveHub.OnGrass(overview, highlight));
    }
}
