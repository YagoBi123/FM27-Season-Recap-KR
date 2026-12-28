using System;
using Xunit;

namespace SeasonReview.Tests
{
    public class OwnGoalTests
    {
        private static readonly Func<string, string, bool> Same = (a, b) => string.Equals(a, b, StringComparison.OrdinalIgnoreCase);

        [Fact] public void Their_own_goal_keeps_his_name_but_not_as_our_scorer()
        {
            var d = new GoalNameDecision();
            d.Observe(true, true, null, null, null, null, null, null, Same, false, "Bashir Humphreys");
            Assert.True(d.OwnGoal); Assert.Null(d.Who); Assert.Equal("Bashir Humphreys", d.OwnBy);
        }

        [Fact] public void The_popup_names_him_until_the_record_comes()
        {
            var d = new GoalNameDecision();
            d.Observe(false, false, null, null, null, null, null, null, Same, true, "Bashir Humphreys");
            d.Observe(false, false, null, null, null, null, null, null, Same);   // the popup is gone again
            Assert.Null(d.Who); Assert.Equal("Bashir Humphreys", d.OwnBy);
            d.Observe(true, false, "Dilan Markanday", null, null, null, null, null, Same);
            Assert.False(d.OwnGoal); Assert.Null(d.OwnBy); Assert.Equal("Dilan Markanday", d.Who);
        }

        [Fact] public void A_record_that_does_not_know_him_names_nobody()
        {
            var d = new GoalNameDecision();
            d.Observe(true, true, null, null, "Dilan Markanday", null, null, null, Same);
            Assert.True(d.OwnGoal); Assert.Null(d.Who); Assert.Null(d.OwnBy);
        }

        [Fact] public void The_card_counts_our_goal_and_no_goal_of_his()
        {
            using var doc = System.Text.Json.JsonDocument.Parse(FjStoryKit.OwnGoal(new FjScore { Home = "레이턴 오리엔트", Away = "번리", Hs = 1, As = 1, Side = "h", Min = "90+3" }, "Bashir Humphreys", "5"));
            var r = doc.RootElement; string S(string key) => r.GetProperty(key).GetString();
            Assert.Equal("90+3′", S("m")); Assert.Equal("상대 자책골 · 동점골", S("h")); Assert.Equal("번리 선수", S("sub")); Assert.Equal("5", S("no"));
            Assert.Equal(1, r.GetProperty("n").GetInt32()); Assert.Equal(0, r.GetProperty("was").GetInt32()); Assert.Equal("우리 팀", S("pre"));
            Assert.Equal("1 - 1", r.GetProperty("b")[0][3].GetString());
        }

        [Fact] public void Away_the_club_named_is_the_home_side()
        {
            using var doc = System.Text.Json.JsonDocument.Parse(FjStoryKit.OwnGoal(new FjScore { Home = "번리", Away = "레이턴 오리엔트", Hs = 1, As = 3, Side = "a", Min = "" }, "X", null));
            Assert.Equal("번리 선수", doc.RootElement.GetProperty("sub").GetString()); Assert.Equal("", doc.RootElement.GetProperty("m").GetString()); Assert.Equal("상대 자책골 · 추가골", doc.RootElement.GetProperty("h").GetString());
        }
    }
}
