using System;
using System.Collections.Generic;
using System.Text.Json;
using Xunit;

namespace SeasonReview.Tests
{
    // elo-cs-v1: every league game in /api/lab/teams carries the opponent's row in the list as its fifth number.
    public class LabFoeTests
    {
        private static GameRecord Rec(params (string, string)[] v) { var r = new GameRecord(); foreach (var (k, x) in v) r.Values[k] = x; return r; }

        private static GameRecord Game(string day, string home, string away, int hs, int aws) => Rec(("FixtureDate", day), ("HasResult", "True"),
            ("IsLiveMatch", "False"), ("Competition.Name", "L"), ("HomeTeam.Name", home), ("AwayTeam.Name", away), ("HomeScore", hs.ToString()), ("AwayScore", aws.ToString()));

        [Fact]
        public void EveryGameNamesItsOpponentRow()
        {
            var ab = Game("2029-03-01", "A", "B", 2, 0); var cd = Game("2029-03-01", "C", "D", 1, 1);
            var games = new[] { ("A", ab), ("B", ab), ("C", cd), ("D", cd) };
            var raw = Rec((SeasonSpec.Division + ".Name", "L"), (SeasonSpec.Division + ".SeasonName", "2028/29"), (SeasonSpec.Team + ".Name", "A"),
                ("CurrentGameDate", "2029-03-10"), ("GameName", "s"), ("GameStartDate", "2026-07-01"), ("IsDuringMatch", "False"), ("IsViewingMatch", "False"));
            var stage = new GameRecord(); var rows = new List<GameRecord>();
            var d = new SeasonData { Club = "A", Division = "L", Season = "2028/29", SaveName = "s", Career = "s", CareerStart = "2026-07-01", Date = new DateTime(2029, 3, 10) };
            foreach (var (team, game) in games)
            {
                var fx = new GameRecord(); fx.Lists[SeasonSpec.LeagueFixList] = new List<GameRecord> { game };
                var row = Rec(("Team.Name", team), ("LeagueGamesPlayed", "1")); row.Lists[SeasonSpec.LeagueFixTeam] = new List<GameRecord> { fx };
                rows.Add(row);
                d.Standings.Add((team, null, new LeagueRecord { Played = 1 }, null));
            }
            stage.Lists[SeasonSpec.LeagueFixRows] = rows; raw.Lists[SeasonSpec.LeagueFixStages] = new List<GameRecord> { stage };
            var (oldData, oldLab) = (LiveHub.LastSeasonData, LivePublished.LabResults);
            try
            {
                LiveHub.LastSeasonData = d; LeagueForm.Update(d);
                Assert.Equal(4, LeagueForm.ReadFixtures(raw));
                Assert.NotNull(LivePublished.LabResults);
                Assert.Equal(new[] { 1, 0, 3, 2 }, Array.ConvertAll(LivePublished.LabResults.Teams, t => t.Games[0].Opp));
                using var json = JsonDocument.Parse(LiveHub.LabTeamsJson(LivePublished.LabResults.Career, d.Date, "L", "2028/29"));
                Assert.Equal("[20290301,1,2,0,1]", json.RootElement.GetProperty("teams")[0][3][0].GetRawText());
            }
            finally { LiveHub.LastSeasonData = oldData; LivePublished.LabResults = oldLab; }
        }
    }
}
