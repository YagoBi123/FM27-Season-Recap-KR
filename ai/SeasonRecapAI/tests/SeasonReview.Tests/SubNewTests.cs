using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>sub-new-v1 (GitHub #307): a man who just came on (no rating yet) is on the side, and the man he replaced is gone.</summary>
    public class SubNewTests
    {
        private static GameRecord Man(string name, string rating)
        {
            var r = new GameRecord(); r.Values["Player.Name"] = name; if (rating != null) r.Values["TotalRating"] = rating; return r;
        }

        private static List<GameRecord> Side(GameRecord f, string key) =>
            (List<GameRecord>)typeof(LiveMatch).GetMethod("Side", BindingFlags.NonPublic | BindingFlags.Static).Invoke(null, new object[] { f, key });

        [Fact]
        public void NewcomerWithoutRatingCountsAndReplacedManIsGone()
        {
            var f = new GameRecord(); string key = SeasonSpec.MatchPlayersHome;
            var all = Enumerable.Range(0, 11).Select(i => Man("S" + i, "6.8")).ToList();
            all.Add(Man("B1", null));   // the newcomer, not rated yet
            all.Add(Man("B2", null));   // an unused sub
            var pitch = Enumerable.Range(0, 11).Where(i => i != 7).Select(i => Man("S" + i, "6.8")).ToList();
            pitch.Add(Man("B1", null));
            f.Lists[key] = pitch; f.Lists[key + SeasonSpec.MatchPlayersFull] = all;
            var side = Side(f, key);
            var names = side.Select(p => p.Get("Player.Name")).ToList();
            Assert.Contains("B1", names);
            Assert.DoesNotContain("B2", names);
            Assert.Equal("True", side.First(p => p.Get("Player.Name") == "S7").Get("~gone"));
            Assert.Null(side.First(p => p.Get("Player.Name") == "S3").Get("~gone"));
        }

        [Fact]
        public void NoSubKeepsElevenAndNoneGone()
        {
            var f = new GameRecord(); string key = SeasonSpec.MatchPlayersHome;
            f.Lists[key] = Enumerable.Range(0, 11).Select(i => Man("S" + i, i < 9 ? "6.5" : null)).ToList();
            f.Lists[key + SeasonSpec.MatchPlayersFull] = Enumerable.Range(0, 11).Select(i => Man("S" + i, i < 9 ? "6.5" : null)).ToList();
            var side = Side(f, key);
            Assert.Equal(11, side.Count);
            Assert.All(side, p => Assert.Null(p.Get("~gone")));
        }
    }
}
