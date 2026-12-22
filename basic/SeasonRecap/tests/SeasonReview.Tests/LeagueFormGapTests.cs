using System;
using System.Collections.Generic;
using System.Reflection;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // LeagueForm is static: run alone, after the parallel tests that build live tables.
    [CollectionDefinition("LeagueForm serial", DisableParallelization = true)]
    public class LeagueFormSerial { }

    // form-gap-v1 (jacob 12-22 KST: 아스날·리버풀 13경기, others 12 → 최근 5 '—')
    [Collection("LeagueForm serial")]
    public class LeagueFormGapTests
    {
        [Fact]
        public void GameInHandKeepsTheRunFromTheLastFullRead()
        {
            LeagueForm.File = null;
            var d = new SeasonData { Club = "팀3", Division = "gap-league", Season = "2028/29", Career = "gap-" + Guid.NewGuid().ToString("N") };
            d.Standings.Add(("팀1", 1, new LeagueRecord { Played = 13, Won = 10, Drawn = 2, Lost = 1 }, 32));
            d.Standings.Add(("팀2", 2, new LeagueRecord { Played = 12, Won = 8, Drawn = 2, Lost = 2 }, 26));
            d.Standings.Add(("팀3", 3, new LeagueRecord { Played = 12, Won = 3, Drawn = 3, Lost = 6 }, 12));
            d.Standings.Add(("팀4", 4, new LeagueRecord { Played = 13, Won = 7, Drawn = 4, Lost = 2 }, 25));
            LeagueForm.Update(d); // new book: every team starts with no run
            var field = typeof(LeagueForm).GetField("_exact", BindingFlags.NonPublic | BindingFlags.Static);
            var exact = (Dictionary<string, (int Played, string Results)>)field.GetValue(null);
            exact.Clear();
            exact["팀1"] = (12, "WWDWWWLWWDWW");      // 9W 2D 1L at 12 → one more win at 13
            exact["팀2"] = (12, "WWLDWWLWWDWW");      // read at this very count
            exact["팀4"] = (12, "WWDW");              // partial list: no guess
            var form = LeagueForm.Update(d);
            exact.Clear();
            Assert.Equal("WWWLWWDWWW", form["팀1"]);
            Assert.Equal("LDWWLWWDWW", form["팀2"]);
            Assert.Equal("", form["팀4"]);
            Assert.Equal("", form["팀3"]);
        }
    }
}
