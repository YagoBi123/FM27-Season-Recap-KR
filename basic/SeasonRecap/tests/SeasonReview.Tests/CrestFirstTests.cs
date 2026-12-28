using System;
using System.Collections.Generic;
using System.Text.Json.Nodes;
using Xunit;

namespace SeasonReview.Tests
{
    // crest-first-v1: the quick read when the day moves on asks FM for no club ids, so a foreign opponent keeps the id of the last full read.
    public class CrestFirstTests
    {
        private static GameRecord Rec(params (string k, string v)[] values)
        {
            var r = new GameRecord();
            foreach (var (k, v) in values) r.Values[k] = v;
            return r;
        }

        private static GameRecord DayRaw()
        {
            var raw = Rec(("CurrentGameDate", "2032-04-25"), ("GameName", "Test"), ("GameStartDate", "2027-07-01"),
                (SeasonSpec.Team + ".Name", "Orient"), (SeasonSpec.Division + ".Name", "Premier League"), (SeasonSpec.Division + ".SeasonName", "2031/32"));
            raw.Lists[SeasonSpec.Players] = new List<GameRecord> { Rec(("Name", "A Keeper"), ("Age", "24")) };
            var box = new GameRecord();
            box.Lists[SeasonSpec.Fixtures] = new List<GameRecord>
            {
                Rec(("FixtureDate", "2032-04-24"), ("Competition.Name", "Premier League"), ("HomeTeam.Name", "Everton"), ("AwayTeam.Name", "Orient"),
                    ("HomeScore", "2"), ("AwayScore", "1"), ("HomeTeamWon", "True"), ("AwayTeamWon", "False"), ("HasResult", "True"), ("IsLiveMatch", "False")),
                Rec(("FixtureDate", "2032-04-27"), ("Competition.Name", "Champions League"), ("HomeTeam.Name", "Orient"), ("AwayTeam.Name", "Paris"), ("HasResult", "False"), ("IsLiveMatch", "False")),
            };
            raw.Lists[SeasonSpec.Fixtures] = new List<GameRecord> { box };
            return raw;
        }

        private static JsonObject Update(string crests)
        {
            string career = SeasonEnd.CareerName("Test") + "|2027-07-01";
            string before = "{\"career\":\"" + career + "\",\"season\":\"2031/32\",\"club\":\"Orient\",\"division\":\"Premier League\",\"capaMode\":0,\"table\":[{\"team\":\"Everton\",\"logo\":5}]" + crests + "}";
            var packet = LiveSnapshot.DayUpdate(DayRaw(), before, 0, null, false, 2, "t", 0);
            Assert.NotNull(packet);
            return JsonNode.Parse(packet.Json).AsObject();
        }

        [Fact]
        public void A_day_read_keeps_the_foreign_crest()
        {
            var j = Update(",\"crests\":{\"Paris\":868}");
            Assert.Equal(868, (int)j["next"][0]["logo"]);
            Assert.Equal(5, (int)j["recent"][0]["logo"]);
            Assert.Equal(868, (int)j["crests"]["Paris"]);
        }

        [Fact]
        public void Without_the_kept_list_nothing_is_made_up()
        {
            Assert.Null(Update("")["next"][0]["logo"]);
        }

        [Fact]
        public void The_list_holds_opponents_outside_the_table_only()
        {
            var d = new SeasonData { Club = "Orient" };
            d.TeamIds["Everton"] = 5; d.TeamIds["Paris"] = 868; d.TeamIds["Orient"] = 1;
            d.Upcoming.Add(new MatchResult { Opponent = "Paris" });
            var list = LiveSnapshot.CrestIds(d, new[] { "Everton" });
            Assert.Equal(868u, Assert.Single(list).Value);
        }
    }
}
