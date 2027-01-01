using System;
using System.Collections.Generic;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>Alone: the live reports other tests build name another club, and the kept brackets go with the club.</summary>
    [CollectionDefinition("CupBracket", DisableParallelization = true)] public class CupBracketAlone { }

    [Collection("CupBracket")]
    public class CupBracketTests
    {
        private static CupBracket.Entry E(string round, string h, string a, string date, int? hs = null, int? @as = null, int count = 0, bool second = false, int? ah = null, int? aa = null, bool? hw = null, bool? aw = null) =>
            new() { round = round, h = h, a = a, date = date, hs = hs, @as = @as, played = hs != null, count = count, second = second, ah = ah, aa = aa, hw = hw, aw = aw };
        private static string Told(CupBracket.Tie t) => t.h + "-" + t.a + " " + string.Join(",", t.legs.Select(l => l[0] + ":" + l[1])) + " =" + (t.sum == null ? "" : t.sum[0] + ":" + t.sum[1]) + " w" + t.win + (t.pen ? "p" : "") + (t.next == null ? "" : " next " + t.next + (t.away ? " away" : ""));

        [Fact]
        public void TwoLegsComeTogetherAndTheNextRoundNamesTheWinner()
        {
            var r = CupBracket.Rounds(new()
            {
                E("8강", "A", "B", "2028-04-04", 2, 1), E("8강", "B", "A", "2028-04-11", 1, 0), E("8강", "C", "D", "2028-04-04", 1, 1), E("8강", "D", "C", "2028-04-12", 0, 2),
                E("8강", "E", "F", "2028-04-05", 0, 1), E("8강", "F", "E", "2028-04-12", 1, 1), E("8강", "G", "H", "2028-04-05", 3, 0), E("8강", "H", "G", "2028-04-11", 1, 0),
                E("준결승", "B", "C", "2028-04-25", 1, 0), E("준결승", "C", "B", "2028-05-02"), E("준결승", "F", "G", "2028-04-26"),
            });
            Assert.Equal(new[] { 4, 2 }, r.Select(x => x.size)); Assert.True(r[0].two);
            Assert.Equal(new[] { "A-B 2:1,0:1 =2:2 w1p", "C-D 1:1,2:0 =3:1 w0", "E-F 0:1,1:1 =1:2 w1", "G-H 3:0,0:1 =3:1 w0" }, r[0].ties.Select(Told));
            Assert.Equal(new[] { "B-C 1:0 =1:0 w next 2028-05-02 away", "F-G  = w next 2028-04-26" }, r[1].ties.Select(Told));   // one leg won is no tie won
        }

        [Fact]
        public void ASecondLegAloneTellsTheFirstFromTheSum()
        {
            var r = CupBracket.Rounds(new() { E("준결승", "B", "A", "2028-05-02", 1, 0, second: true, ah: 2, aa: 3), E("준결승", "D", "C", "2028-05-03", second: true, ah: 1, aa: 1) }).Single();
            Assert.Equal(new[] { "A-B 3:1,0:1 =3:2 w0", "C-D 1:1 =1:1 w next 2028-05-03 away" }, r.ties.Select(Told));
        }

        [Fact]
        public void OneMatchRoundsCupsDrawnEveryRoundAndPenalties()
        {
            var last = Enumerable.Range(0, 8).Select(i => E("5라운드", "h" + i, "a" + i, "2028-02-1" + i, 2, i == 3 ? 2 : 1, hw: i == 3 ? false : true, aw: i == 3)).ToList();
            var r = CupBracket.Rounds(last.Concat(new[] { E("8강", "h0", "a3", "2028-03-15", count: 4) }).Append(E("4라운드", "x", "y", "2028-01-15", 1, 0, count: 16)).ToList());
            Assert.Equal(new[] { 8, 4 }, r.Select(x => x.size)); Assert.Single(r[1].ties); Assert.Equal("h3-a3 2:2 =2:2 w1p", Told(r[0].ties[3])); Assert.Equal("h1-a1 2:1 =2:1 w0", Told(r[0].ties[1]));
        }

        [Fact]
        public void TheLaterOfTwoRoundsOfOneSizeStays()
        {
            var r = CupBracket.Rounds(new() { E("3위 결정전", "C", "D", "2028-05-20", 1, 0), E("결승", "A", "B", "2028-05-21", 1, 0), E("준결승", "A", "C", "2028-05-10", 1, 0), E("준결승", "B", "D", "2028-05-10", 1, 0) });
            Assert.Equal(new[] { "준결승", "결승" }, r.Select(x => x.name));
        }

        private static GameRecord Rec(params (string Key, string Value)[] values) { var r = new GameRecord(); foreach (var (k, v) in values) r.Values[k] = v; return r; }
        private static GameRecord Root(params GameRecord[] games) { var r = Rec(("CurrentGameDate", "2028-04-20")); var h = new GameRecord(); h.Lists[CompScorers.Games] = games.ToList(); r.Lists[CompScorers.Holder] = new() { h }; return r; }
        private static GameRecord Game(string comp, string date, GameRecord info = null) { var g = Rec(("Competition.Name", comp), ("FixtureDate", date)); if (info != null) g.Lists[CupBracket.Info] = new() { info }; return g; }

        [Fact]
        public void ThreeReadsOnlyWhileThePageAsks()
        {
            var day = new DateTime(2028, 4, 20); CupBracket.Owner("a" + Guid.NewGuid(), "A"); CupBracket.Owner("b" + Guid.NewGuid(), "A");
            Assert.False(CupBracket.Wants(day, true)); Assert.Contains("\"none\"", CupBracket.Ask("c=CL", false)); Assert.False(CupBracket.Wants(day, true));
            Assert.Contains("\"reading\"", CupBracket.Ask("c=CL", true)); Assert.False(CupBracket.Wants(day, false)); Assert.True(CupBracket.Wants(day, true));
            Assert.NotNull(CupBracket.Next()); Assert.False(CupBracket.Wants(day, true));
            Assert.Null(CupBracket.Take(Root(Game("League", "2027-08-10"), Game("CL", "2027-09-15"), Game("CL", "2028-04-25"))));

            var stages = new GameRecord();
            stages.Lists[CupBracket.StageList + 0] = new() { Rec(("StageName", "리그 페이즈"), ("IsCupStage", "False")) };
            var tree = Rec(("RowData.Stage.Name", "토너먼트")); tree.Lists[CupBracket.Child] = new() { Rec(("RowData.Stage.Name", "준결승"), ("RowData.Stage.IsCupStage", "True"), ("RowData.Stage.CupTieCount", "2")) };
            stages.Lists[CupBracket.StageList + 2] = new() { tree };
            var found = CupBracket.Stages(stages).Single(); Assert.Equal((2, 0, 0, 2, "준결승"), (found.src, found.i, found.j, found.count, found.name));
            Assert.Null(CupBracket.Take(Root(Game("CL", "2028-04-25", stages))));

            var asked = CupBracket.TieSpec(2, 2027, new() { found }).Lists.Single().Item.Lists.Single(); Assert.Equal(2, asked.Skip);
            var comp = asked.Item.Lists.Single().Item; Assert.Equal(2027, comp.Contexts["Year"]); Assert.Equal("AllStages", comp.Lists.Single().Path); Assert.Equal("RowData.Stage.CupTies", comp.Lists.Single().Item.Lists.Single().Item.Lists.Single().Path);

            var leaf = new GameRecord(); leaf.Lists[CupBracket.Ties] = new() { Rec(("HomeTeam.Name", "A"), ("AwayTeam.Name", "B"), ("HomeScore", "1"), ("AwayScore", "0"), ("Fixture.FixtureDate", "2028-04-18"), ("Fixture.HasResult", "True")), Rec(("HomeTeam.Name", null), ("AwayTeam.Name", null)) };
            var pick = new GameRecord(); pick.Lists[CupBracket.Child] = new() { leaf }; var info = new GameRecord(); info.Lists[CupBracket.Pick + 0] = new() { pick };
            string line = CupBracket.Take(Root(Game("CL", "2028-04-25", info))); Assert.Contains("CL · ok", line); Assert.Contains("준결승 1/2 won 1", line);
            var json = CupBracket.Ask("c=CL", true); Assert.Contains("\"state\":\"ok\"", json); Assert.Contains("\"at\":\"2028-04-20\"", json); Assert.Contains("\"legs\":[[1,0]]", json);
            Assert.False(CupBracket.Wants(day, true));   // read for this day
            Assert.False(CupBracket.Wants(day.AddDays(1), true)); Assert.Contains("\"busy\":true", CupBracket.Ask("c=CL", true)); Assert.True(CupBracket.Wants(day.AddDays(1), true));   // another day, asked again
            CupBracket.Take(Root()); Assert.Contains("\"state\":\"ok\"", CupBracket.Ask("c=CL", false));   // a read that brings nothing leaves the bracket
            Assert.Contains("FM gave no fixtures", Nothing(day));
        }
        private static string Nothing(DateTime day) { CupBracket.Ask("c=%ED%95%9C%20%EC%BB%B5", true); CupBracket.Wants(day, true); CupBracket.Ask("c=%ED%95%9C%20%EC%BB%B5", true); string l = CupBracket.Take(Root()); Assert.Contains("한 컵", l); return l; }
    }
}
