using System;
using System.Collections.Generic;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public class CompScorersTests
    {
        private static CompScorers.Part Part(int i, bool cut, params (string Name, int V)[] men)
        {
            var p = new CompScorers.Part { Cut = cut, Stage = new CompScorers.Stage { i = i, name = "s" + i, goals = men.Sum(m => m.V) } };
            foreach (var m in men) p.Rows.Add(new CompScorers.Row { name = m.Name, team = m.Name[0] == 'U' ? "us" : "x", mine = m.Name[0] == 'U', v = m.V });
            return p;
        }
        private static string Told(List<CompScorers.Row> rows) => string.Join(" ", rows.OrderByDescending(r => r.v).ThenBy(r => r.name).Select(r => r.name + r.v + (r.unsure ? "?" : "")));

        [Fact]
        public void TheListOfTheWholeCompetitionIsNotAddedToItsStages()
        {
            var rows = CompScorers.Together(new() { Part(0, false, ("Ua", 7), ("b", 5), ("c", 1)), Part(1, false, ("Ua", 4), ("b", 5)), Part(2, false, ("Ua", 3), ("c", 1)) }, 20, out string how);
            Assert.Equal("Ua7 b5 c1", Told(rows)); Assert.StartsWith("FM's list", how);
            rows = CompScorers.Together(new() { Part(0, false, ("Ua", 4), ("b", 5)), Part(1, false, ("Ua", 4), ("b", 5)) }, 20, out _);   // only one stage played: both lists are the same
            Assert.Equal("b5 Ua4", Told(rows));
        }

        [Fact]
        public void StagesAloneAreAdded()
        {
            var rows = CompScorers.Together(new() { Part(1, false, ("Ua", 4), ("b", 5)), Part(2, false, ("Ua", 3), ("c", 1)) }, 20, out string how);
            Assert.Equal("Ua7 b5 c1", Told(rows)); Assert.Equal("the stages together", how);
        }

        [Fact]
        public void AListThatCountsOnIsNotAddedToTheOneBefore()
        {
            var parts = new List<CompScorers.Part> { Part(1, false, ("Ua", 4), ("b", 5)), Part(2, false, ("Ua", 6), ("b", 5), ("c", 1)) };
            Assert.Equal("Ua6 b5 c1", Told(CompScorers.Together(parts, 8, out string how))); Assert.StartsWith("the list that counts on", how);   // ten goals of a team that has eight cannot be
        }

        [Fact]
        public void AManMissingFromACutListIsMarked()
        {
            var rows = CompScorers.Together(new() { Part(1, true, ("Ua", 4), ("b", 5), ("d", 1)), Part(2, false, ("Ua", 3), ("c", 2)) }, 20, out _);
            Assert.Equal("Ua7 b5 c2? d1", Told(rows));
        }

        private static GameRecord Rec(params (string Key, string Value)[] values) { var r = new GameRecord(); foreach (var (k, v) in values) r.Values[k] = v; return r; }
        private static GameRecord Game(string date, string comp, string home, string away, string hs = null, string @as = null, bool friendly = false) =>
            Rec(("FixtureDate", date), ("Competition.Name", comp), ("Competition.IsFriendly", friendly ? "True" : "False"), ("HomeTeam.Name", home), ("AwayTeam.Name", away), ("HomeScore", hs), ("AwayScore", @as), ("HasResult", hs == null ? "False" : "True"));
        private static GameRecord Root(string day, params GameRecord[] games) { var r = Rec(("CurrentGameDate", day), (SeasonSpec.Team + ".Name", "us")); var h = new GameRecord(); h.Lists[CompScorers.Games] = games.ToList(); r.Lists[CompScorers.Holder] = new() { h }; return r; }
        private static readonly GameRecord[] Season =
        {
            Game("2033-02-20", "CL", "us", "r", "3", "1"), Game("2033-03-01", "League", "us", "q", "5", "0"), Game("2033-03-10", "CL", "t", "us", "0", "2"),
            Game("2033-04-05", "CL", "r", "us"), Game("2033-04-10", "League", "us", "z"),
        };

        [Fact]
        public void TheNextMatchTellsTheCompetition()
        {
            var r = CompScorers.Match(Root("2033-04-05", Season), out int at);
            Assert.Null(r.why); Assert.Equal((3, "CL", "2033-04-05", "2033-03-10", 5), (at, r.comp, r.date, r.last, r.ours));
            Assert.Equal("CL", CompScorers.Match(Root("2033-04-04", Season), out _).comp);
            Assert.Equal("no match today or tomorrow", CompScorers.Match(Root("2033-04-03", Season), out _).why);
            Assert.Equal("a friendly", CompScorers.Match(Root("2033-07-01", Game("2033-07-01", "F", "us", "a", friendly: true)), out _).why);
        }

        [Fact]
        public void OnlyTheStagesFmNamesAreAskedAndTheirScorersComeOut()
        {
            var r = CompScorers.Match(Root("2033-04-05", Season), out int at);
            var info = new GameRecord(); info.Lists[CompScorers.StageList] = new() { Rec(("Name", "Knockout"), ("StageIndex", "3")), Rec(("Name", "League Phase"), ("StageIndex", "1")) };
            var game = Game("2033-04-05", "CL", "r", "us"); game.Lists[CompScorers.Info] = new() { info };
            Assert.Null(CompScorers.Stages(Root("2033-04-05", game), r)); Assert.Equal(new[] { 3, 1 }, r.stages.Select(s => s.i));
            var asked = CompScorers.ScorerSpec(at, r.stages).Lists.Single().Item.Lists.Single(); Assert.Equal(3, asked.Skip); Assert.Equal(1, asked.MaxItems);
            Assert.Equal(new[] { CompScorers.Board + 3, CompScorers.Board + 1 }, asked.Item.Lists.Select(l => l.Key));

            GameRecord Board(string title, params (string N, string T, string V)[] men) { var b = Rec(("PlayerStats.StatValueHeader", title)); b.Lists[CompScorers.Rows] = men.Select(m => Rec(("Player.Name", m.N), ("Team.Name", m.T), ("StatValue", m.V))).ToList(); return b; }
            game.Lists[CompScorers.Board + 1] = new() { Board("골", ("A", "us", "4"), ("B", "r", "5"), ("Nobody", "r", "0")) }; game.Lists[CompScorers.Board + 3] = new() { Board("골", ("A", "us", "1"), ("C", "t", "2")) };
            CompScorers.Scorers(Root("2033-04-05", game), r); Assert.True(r.ok); Assert.Equal("A5 B5 C2", Told(r.rows)); Assert.True(r.rows.Single(x => x.name == "A").mine);
            Assert.Contains("1 'League Phase' '골' 2 men 9 goals", CompScorers.Line(r)); Assert.Contains("our men 5 of our 5", CompScorers.Line(r));

            var moved = CompScorers.Match(Root("2033-04-05", Season), out _); Assert.Equal("the fixture list moved", CompScorers.Stages(Root("2033-04-05", Season[4]), moved));
            var wrong = CompScorers.Match(Root("2033-04-05", Season), out _); wrong.stages.Add(new CompScorers.Stage { i = 1 }); game.Lists[CompScorers.Board + 1] = new() { Board("도움", ("A", "us", "4")) };
            CompScorers.Scorers(Root("2033-04-05", game), wrong); Assert.False(wrong.ok);
        }

        [Fact]
        public void ThreeReadsOnAMatchDayThenQuiet()
        {
            var day = new DateTime(2033, 4, 5); LiveHub.SetNextMatchDay(day); CompScorers.Owner("other" + Guid.NewGuid(), "us"); CompScorers.Owner("mine" + Guid.NewGuid(), "us");
            Assert.False(CompScorers.Wants(day.AddDays(-2), true)); Assert.False(CompScorers.Wants(day, false)); Assert.True(CompScorers.Wants(day, true));
            Assert.NotNull(CompScorers.Next()); Assert.False(CompScorers.Wants(day, true));   // under way: not asked twice
            Assert.NotNull(CompScorers.Take(Root("2033-04-03", Season))); Assert.False(CompScorers.Wants(day, true)); Assert.Contains("no match today", CompScorers.Json);
            Assert.True(CompScorers.Wants(day.AddDays(-1), true));   // another day: read again
            LiveHub.SetNextMatchDay(DateTime.MinValue);
        }

        [Fact]
        public void TheRankingBesideTheGoalKeepsClearAndIsOfThisGoal()
        {
            var grip = new CastGrip(); var at = grip.Corner(CastList.Wide, CastLead.Tallest); Assert.Equal((14f, 620f, 356f), (at.X, at.Y + at.H, at.W));
            Assert.False(at.Meets(new CastGrip.Area { X = 0, Y = 38, W = 338, H = 282 }));   // the scorer card and the plate as jacob had them, 12-28
            Assert.False(at.Meets(new CastGrip.Area { X = 485, Y = 303, W = 557, H = 67 * 1.9f })); Assert.True(at.Meets(new CastGrip.Area { X = 14, Y = 340, W = 338, H = 282 }));
            grip.Read("corner 900 300 1.5"); at = grip.Corner(100, 100); Assert.Equal((900f, 150f, 150f), (at.X, at.Y, at.W));

            CastStore.Clear(); string key = "g" + Guid.NewGuid();
            Assert.True(CastStore.Receive("{\"show\":{\"key\":\"" + key + "\",\"kind\":\"lead\",\"goal\":1,\"rows\":[{\"a\":\"1\",\"w\":9,\"x\":8},{\"a\":\"2\"},{\"a\":\"3\"}]}}"));
            CastStore.DropGoal(4000); Assert.True(CastStore.Has("lead")); CastStore.DropGoal(); Assert.False(CastStore.Has("lead")); CastStore.Clear();
        }
    }
}
