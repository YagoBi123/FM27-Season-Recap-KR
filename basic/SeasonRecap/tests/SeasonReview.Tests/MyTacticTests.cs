using System.Collections.Generic;
using System.Text.Json;
using Xunit;

namespace SeasonReview.Tests
{
    public class MyTacticTests
    {
        private static GameRecord R(params (string k, string v)[] values)
        {
            var r = new GameRecord();
            foreach (var (k, v) in values) r.Values[k] = v;
            return r;
        }

        [Fact]
        public void TheTacticInUseComesFromTheFirstHolderThatAnswers()
        {
            var tac = R(("Name", "4-2-3-1 빠른 역습"), ("CurrentTacticSlot", "1"), ("TacticSlot1Name", "4-3-3 압박 점유"), ("TacticSlot2Name", "4-2-3-1 빠른 역습"),
                ("FormationNameNoWords", "3-2-5"), ("MentalityString", "균형"), ("Tempo", "4"), ("DefensiveLine", "2"),
                ("TacticalEffectiveness.OverallEffectiveness.MaxValue", "78"), ("TacticalEffectiveness.TacticalUnderstanding.PressingTrap.OverallEffectiveness.MaxValue", "52"));
            tac.Lists[MyTactic.Men] = new List<GameRecord> { R(("TeamSelectionIndex", "0"), ("Person.Name", "Sam Walker"), ("IPRole", "노넌센스 키퍼"), ("Person.UniqueId", "1000")) };
            var teamA = new GameRecord();
            teamA.Lists[MyTactic.Holders[0]] = new List<GameRecord> { new GameRecord() };   // A (no context) answers nothing
            var team = new GameRecord();                                                      // B: the team read with Boolean=true
            team.Lists[MyTactic.Holders[1]] = new List<GameRecord> { tac };
            team.Lists[MyTactic.Oop] = new List<GameRecord> { R(("FormationName", "4-4-1-1")) };
            team.Lists[MyTactic.Slot + 1] = new List<GameRecord> { R(("PlayerFromTeamSelectionIndex.Name", "Brad Halliday"), ("IPRole", "윙백"), ("OOPRole", "풀백")) };
            var root = R(("CurrentGameDate", "2028-10-27"));
            root.Lists[MyTactic.Teams[0]] = new List<GameRecord> { teamA };
            root.Lists[MyTactic.Teams[1]] = new List<GameRecord> { team };

            var j = JsonDocument.Parse(MyTactic.BuildJson(root, out var day)).RootElement;
            Assert.True(j.GetProperty("ok").GetBoolean());
            Assert.Equal("TacB", j.GetProperty("via").GetString());
            Assert.Equal("4-2-3-1 빠른 역습", j.GetProperty("name").GetString());
            Assert.Equal("3-2-5", j.GetProperty("ip").GetString());
            Assert.Equal("4-4-1-1", j.GetProperty("oop").GetString());
            Assert.Equal("4", j.GetProperty("ti").GetProperty("Tempo").GetString());
            Assert.Equal(2, j.GetProperty("men").GetArrayLength());
            Assert.Equal("Sam Walker", j.GetProperty("men")[0].GetProperty("name").GetString());
            Assert.Equal("풀백", j.GetProperty("men")[1].GetProperty("oopRole").GetString());
            Assert.Equal(78, j.GetProperty("fam").GetProperty("overall").GetInt32());
            Assert.Equal(52, j.GetProperty("fam").GetProperty("areas").GetProperty("PressingTrap").GetInt32());
            Assert.NotNull(day);
        }

        [Fact]
        public void NoTacticSaysWhy()
        {
            var root = new GameRecord();
            Assert.Contains("noteam", MyTactic.BuildJson(root, out _));
            root.Lists[MyTactic.Ip] = new List<GameRecord> { new GameRecord() };
            Assert.Contains("notactic", MyTactic.BuildJson(root, out _));
        }

        [Fact]
        public void ReadsOncePerGameDayOrWhenAsked()
        {
            MyTactic.Reset();
            var d = new System.DateTime(2028, 10, 27);
            Assert.False(MyTactic.Wants(d, true));          // nobody opened 내 전술 yet → no daily read
            MyTactic.Request();
            Assert.False(MyTactic.Wants(d, false));
            Assert.True(MyTactic.Wants(d, true));
            MyTactic.Started(d);
            Assert.False(MyTactic.Wants(d, true));          // started: not again within a minute, and the day is taken
            MyTactic.Publish(R(("CurrentGameDate", "2028-10-27")));
            Assert.False(MyTactic.Wants(d, true));
            MyTactic.Reset();
        }

        [Fact]
        public void AnotherSaveDropsTheOldTactic()
        {
            MyTactic.Reset();
            MyTactic.Owner("c1", "Bradford");
            MyTactic.Publish(R(("CurrentGameDate", "2028-10-27")));
            MyTactic.Owner("c1", "Bradford");
            Assert.DoesNotContain("notyet", MyTactic.Json);
            MyTactic.Owner("c2", "Leeds");
            Assert.Contains("notyet", MyTactic.Json);
            MyTactic.Reset();
        }
    }
}
