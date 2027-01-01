using Xunit;

namespace SeasonReview.Tests
{
    public class LeagueGoalTests
    {
        private static SeasonData Read(string club, string goal)
        {
            var d = new SeasonData { SaveName = "goal-keep", Club = club, Season = "2026/27", Division = "리그" };
            d.Objectives.Add(new Objective { Competition = goal == null ? "컵" : "리그", Name = goal ?? "8강" });
            return d;
        }

        [Fact]
        public void AnEmptyReadKeepsTheMediaPlace()
        {
            var d = Read("media-가람", "x"); d.MediaPrediction = 2;
            Assert.Equal(2, LiveSnapshot.MediaPlace(d));
            d.MediaPrediction = null; Assert.Equal(2, LiveSnapshot.MediaPlace(d));
            d.Division = "다른 리그"; Assert.Null(LiveSnapshot.MediaPlace(d));
        }

        [Fact]
        public void AnEmptyReadKeepsThisSeasonsGoalOnly()
        {
            Assert.Equal("중상위권", LiveSnapshot.LeagueGoal(Read("가람", "중상위권")));
            var empty = Read("가람", "x"); empty.Objectives.Clear();
            Assert.Equal("중상위권", LiveSnapshot.LeagueGoal(empty));
            Assert.Null(LiveSnapshot.LeagueGoal(Read("가람", null)));   // FM gave the list and the league is not in it
            empty.Season = "2027/28";
            Assert.Null(LiveSnapshot.LeagueGoal(empty));
            var other = Read("나래", "x"); other.Objectives.Clear();
            Assert.Null(LiveSnapshot.LeagueGoal(other));
            Assert.Equal("승격", LiveSnapshot.LeagueGoal(Read("가람", "승격")));
        }
    }
}
