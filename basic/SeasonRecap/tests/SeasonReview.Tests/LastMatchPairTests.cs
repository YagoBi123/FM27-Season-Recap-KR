using System.Collections.Generic;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>v5.23.1: the last fixture is handed on only as a whole pair of the same fixture (idle QA 12-04).</summary>
    public class LastMatchPairTests
    {
        private static GameRecord Half(string date, string home, string away, bool homeSide, params string[] players)
        {
            var x = new GameRecord();
            x.Values["FixtureDate"] = date; x.Values["HomeTeam.Name"] = home; x.Values["AwayTeam.Name"] = away; x.Values["HasResult"] = "True";
            x.Values["Stats.TotalShots"] = homeSide ? "9" : "4";
            var key = homeSide ? SeasonSpec.MatchPlayersHome : SeasonSpec.MatchPlayersAway;
            var list = new List<GameRecord>();
            foreach (var p in players) { var r = new GameRecord(); r.Values["Player.Name"] = p; r.Values["TotalRating"] = "7.1"; list.Add(r); }
            x.Lists[key] = list;
            return x;
        }

        private static GameRecord Read(GameRecord home, GameRecord away)
        {
            var r = new GameRecord();
            if (home != null) r.Lists[SeasonSpec.MatchLast] = new List<GameRecord> { home };
            if (away != null) r.Lists[SeasonSpec.MatchLast + SeasonSpec.MatchAwayKey] = new List<GameRecord> { away };
            return LiveMatch.Fixture(r, SeasonSpec.MatchLast);
        }

        [Fact]
        public void HalvesOfOneFixtureFromTwoReadsMakeOnePairAndAHalfAloneIsNotHandedOn()
        {
            Assert.NotNull(Read(Half("d1", "Wolves", "Birmingham", true, "W1"), Half("d1", "Wolves", "Birmingham", false, "B1")));
            // the next match: only the away half comes back first
            Assert.Null(Read(null, Half("d2", "Norwich", "Birmingham", false, "Bird")));
            Assert.True(LiveMatch.LastWanted);
            // then only the home half of the same fixture: now a pair, with both sides' numbers and players
            var f = Read(Half("d2", "Norwich", "Birmingham", true, "McConville"), null);
            Assert.NotNull(f);
            Assert.False(LiveMatch.LastWanted);
            Assert.Equal("9", f.Get("Stats.TotalShots"));
            Assert.Equal("4", f.Get("StatsAway.TotalShots"));
            Assert.Single(f.Items(SeasonSpec.MatchPlayersAway));
            // a later half read of the same fixture keeps the pair
            Assert.NotNull(Read(Half("d2", "Norwich", "Birmingham", true, "McConville"), null));
            // a half of ANOTHER fixture never takes the old pair's place, and a read naming nothing hands on nothing
            Assert.Null(Read(Half("d3", "Birmingham", "Derby", true, "Klarer"), Half("d2", "Norwich", "Birmingham", false, "Bird")));
            Assert.Null(Read(null, null));
        }

        [Fact]
        public void APlayerNoLongerInTheOnPitchListIsMarkedGone()
        {
            var f = new GameRecord();
            f.Values["HomeTeam.Name"] = "Birmingham"; f.Values["AwayTeam.Name"] = "Norwich"; f.Values["HasResult"] = "False";
            var pitch = new List<GameRecord>(); var all = new List<GameRecord>();
            for (int i = 0; i < 12; i++)
            {
                var p = new GameRecord(); p.Values["Player.Name"] = "P" + i; p.Values["TotalRating"] = "6.8";
                all.Add(p);
                if (i != 3) { var q = new GameRecord(); q.Values["Player.Name"] = "P" + i; q.Values["TotalRating"] = "6.8"; pitch.Add(q); }
            }
            f.Lists[SeasonSpec.MatchPlayersHome] = pitch;
            f.Lists[SeasonSpec.MatchPlayersHome + SeasonSpec.MatchPlayersFull] = all;
            var d = LiveMatch.DetailOf(f, "Birmingham");
            Assert.Equal(12, d.hMen.Count);
            Assert.True(d.hMen.Find(m => m.name == "P3").gone);
            Assert.Null(d.hMen.Find(m => m.name == "P11").gone);
        }
    }
}
