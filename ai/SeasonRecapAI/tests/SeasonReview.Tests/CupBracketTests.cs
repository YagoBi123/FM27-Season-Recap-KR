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
        private static CupBracket.Entry E(string round, string h, string a, string date, int? hs = null, int? @as = null, int count = 0, bool second = false, int? ah = null, int? aa = null, int? win = null, bool pen = false, bool et = false) =>
            new() { round = round, h = h, a = a, date = date, hs = hs, @as = @as, played = hs != null, count = count, second = second, ah = ah, aa = aa, win = win, pen = pen, et = et };
        private static string Told(CupBracket.Tie t) => t.h + "-" + t.a + " " + string.Join(",", t.legs.Select(l => l[0] + ":" + l[1])) + " =" + (t.sum == null ? "" : t.sum[0] + ":" + t.sum[1]) + " w" + t.win + (t.pen ? "p" : "") + (t.et ? "e" : "") + (t.next == null ? "" : " next " + t.next + (t.away ? " away" : ""));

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
            var last = Enumerable.Range(0, 8).Select(i => E("5라운드", "h" + i, "a" + i, "2028-02-1" + i, 2, i == 3 ? 2 : 1, win: i == 3 ? 1 : 0, pen: i == 3, et: i == 5)).ToList();
            var r = CupBracket.Rounds(last.Concat(new[] { E("8강", "h0", "a3", "2028-03-15", count: 4) }).Append(E("4라운드", "x", "y", "2028-01-15", 1, 0, count: 16)).ToList());
            Assert.Equal(new[] { 8, 4 }, r.Select(x => x.size)); Assert.Single(r[1].ties); Assert.Equal("h3-a3 2:2 =2:2 w1p", Told(r[0].ties[3])); Assert.Equal("h1-a1 2:1 =2:1 w0", Told(r[0].ties[1])); Assert.Equal("h5-a5 2:1 =2:1 w0e", Told(r[0].ties[5]));
        }

        [Fact]
        public void TheLaterOfTwoRoundsOfOneSizeStays()
        {
            var r = CupBracket.Rounds(new() { E("3위 결정전", "C", "D", "2028-05-20", 1, 0), E("결승", "A", "B", "2028-05-21", 1, 0), E("준결승", "A", "C", "2028-05-10", 1, 0), E("준결승", "B", "D", "2028-05-10", 1, 0) });
            Assert.Equal(new[] { "준결승", "결승" }, r.Select(x => x.name));
        }

        private static GameRecord Rec(params (string Key, string Value)[] values) { var r = new GameRecord(); foreach (var (k, v) in values) r.Values[k] = v; return r; }
        // The cups of the PC test save as FM gave them (01-02), with other names: a semi-final over two legs is one entry, and its match has the clubs the other way round.
        private static GameRecord Semi(bool tieNames, bool matchNames, bool matchScore) => Rec(("HomeScore", "0"), ("AwayScore", "4"), ("AggregateHomeScore", "7"), ("AggregateAwayScore", "8"), ("HomeResultTypeRaw", "10"), ("AwayResultTypeRaw", "7"),
            ("HomeTeam.Team.Name", tieNames ? "First" : null), ("AwayTeam.Team.Name", tieNames ? "Second" : null), ("Fixture.HomeTeam.Name", matchNames ? "Second" : null), ("Fixture.AwayTeam.Name", matchNames ? "First" : null),
            ("Fixture.HomeScore", matchScore ? "4" : null), ("Fixture.AwayScore", matchScore ? "0" : null), ("Fixture.HasResult", "True"), ("Fixture.IsSecondLeg", "True"), ("Fixture.FixtureDate", "2027-02-10"));
        private static List<CupBracket.Entry> Read(string stage, int count, out int nameless, params GameRecord[] ties)
        {
            var at = new GameRecord(); at.Lists[CupBracket.Ties] = ties.ToList(); var info = new GameRecord(); info.Lists[CupBracket.Pick + 0] = new() { at };
            return CupBracket.Entries(info, new() { new CupBracket.Stage { name = stage, count = count } }, out nameless);
        }

        [Fact]
        public void ATieOverTwoLegsReadsTheSameWhicheverSideNamesTheClubs()
        {
            foreach (var (t, m, s) in new[] { (true, true, true), (true, true, false), (true, false, true), (true, false, false), (false, true, true), (false, true, false) })
                Assert.Equal("First-Second 7:4,0:4 =7:8 w1", Told(CupBracket.Rounds(Read("준결승전", 2, out _, Semi(t, m, s)), 2).Single().ties.Single()));
        }

        [Fact]
        public void PlayedTiesWithoutNamesAreCountedAndPenaltiesAndExtraTimeAreToldApart()
        {
            GameRecord One(string h, string a, string hs, string @as, string hr, string ar) => Rec(("HomeTeam.Team.Name", h), ("AwayTeam.Team.Name", a), ("HomeScore", hs), ("AwayScore", @as), ("HomeResultTypeRaw", hr), ("AwayResultTypeRaw", ar), ("AggregateHomeScore", ""), ("Fixture.HasResult", "True"), ("Fixture.IsSecondLeg", "False"), ("Fixture.FixtureDate", "2027-03-01"));
            Assert.Empty(Read("결승전", 1, out int none, One(null, null, "0", "3", "10", "1"))); Assert.Equal(1, none);
            Assert.Equal(new[] { "W-M 0:0 =0:0 w0p", "Q-B 2:1 =2:1 w0e", "E-C 2:1 =2:1 w0", "N-H 2:3 =2:3 w1" }, CupBracket.Rounds(Read("8강전", 4, out none, One("W", "M", "0", "0", "3", "10"), One("Q", "B", "2", "1", "2", "10"), One("E", "C", "2", "1", "1", "10"), One("N", "H", "2", "3", "10", "1"))).Single().ties.Select(Told)); Assert.Equal(0, none);
        }

        [Fact]
        public void OneLegPlayedOfTwoPutsNobodyThrough()
        {
            Assert.Equal((8, 2, 0, 0), (CupBracket.TwoLegs("UEFA 챔피언스리그"), CupBracket.TwoLegs("EFL 컵"), CupBracket.TwoLegs("FA 컵"), CupBracket.TwoLegs("EFL 트로피")));
            var r = CupBracket.Rounds(new() { E("준결승전", "A", "B", "2027-01-20", 3, 0, count: 2, win: 0) }, 2).Single(); Assert.True(r.two); Assert.Equal("A-B 3:0 =3:0 w", Told(r.ties[0]));
            Assert.Equal("A-B 3:0 =3:0 w0", Told(CupBracket.Rounds(new() { E("준결승전", "A", "B", "2027-01-20", 3, 0, count: 2, win: 0) }).Single().ties[0]));
        }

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
            stages.Lists[CupBracket.StageList + 1] = new() { Rec(("StageName", "리그 페이즈"), ("IsCupStage", "False")) };
            var tree = Rec(("RowData.Stage.Name", "토너먼트")); tree.Lists[CupBracket.Child] = new() { Rec(("RowData.Stage.Name", "준결승"), ("RowData.Stage.IsCupStage", "True"), ("RowData.Stage.CupTieCount", "2")) };
            stages.Lists[CupBracket.StageList + 0] = new() { tree };
            var found = CupBracket.Stages(stages).Single(); Assert.Equal((0, 0, 0, 2, "준결승"), (found.src, found.i, found.j, found.count, found.name));
            Assert.Null(CupBracket.Take(Root(Game("CL", "2028-04-25", stages))));

            var asked = CupBracket.TieSpec(2, 2027, new() { found }).Lists.Single().Item.Lists.Single(); Assert.Equal(2, asked.Skip);
            var comp = asked.Item.Lists.Single().Item; Assert.Equal(2027, comp.Contexts["Year"]); Assert.Equal("AllStages", comp.Lists.Single().Path); Assert.Equal("RowData.Stage.CupTies", comp.Lists.Single().Item.Lists.Single().Item.Lists.Single().Path);

            var leaf = new GameRecord(); leaf.Lists[CupBracket.Ties] = new() { Rec(("HomeTeam.Team.Name", "A"), ("AwayTeam.Team.Name", "B"), ("HomeScore", "1"), ("AwayScore", "0"), ("HomeResultTypeRaw", "1"), ("AwayResultTypeRaw", "10"), ("Fixture.FixtureDate", "2028-04-18"), ("Fixture.HasResult", "True")), Rec(("HomeTeam.Team.Name", null)) };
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
