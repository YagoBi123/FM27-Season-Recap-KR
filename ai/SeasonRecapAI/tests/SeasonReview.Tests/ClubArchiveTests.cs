using System;
using System.Collections.Generic;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public class ClubArchiveTests
    {
        private static SeasonData Long(int from, int to)
        {
            var d = new SeasonData { Career = "Kim", CareerStart = "2026-07-01", Club = "Bradford", Season = to + "/" + ((to + 1) % 100).ToString("00"), Division = "Championship" };
            for (int y = from; y < to; y++)
            {
                string season = y + "/" + ((y + 1) % 100).ToString("00");
                bool here = y > from;
                d.CareerJournal.Add(new JournalEntry { Season = season, Club = here ? "Bradford" : "Leeds", Division = "League One", Position = 1 + y % 20, Teams = 24,
                    Won = 20, Drawn = 10, Lost = 16, GoalsFor = 60 + y % 7, GoalsAgainst = 50, Points = 70 + y % 5, Titles = y % 10 == 0 ? new List<string> { "FA컵" } : null });
                if (!here) continue;
                d.PastSeasons.Insert(0, new SeasonSnapshot { Season = season, Played = 46, Won = 20, Drawn = 10, Lost = 16, Points = 70 + y % 5, TopScorer = "Lee", TopScorerGoals = y % 9 + 10, WinRun = y % 6,
                    Opponents = new Dictionary<string, int[]> { ["Leeds"] = new[] { 2, 1, 0, 1, 3, 2 } } });
                d.PastPlayers.Insert(0, (season, new List<PlayerSnapshot> { new() { PersonId = 7, Name = "Lee", Appearances = 40, Goals = 10, Assists = 2 },
                    new() { Name = "Old", Appearances = 5 } }));
            }
            return d;
        }

        [Fact]
        public void EverySeasonOfTheCareerIsInTheRoomOnce()
        {
            var d = Long(2026, 2060);
            d.Players.Add(new PlayerSeason { PersonId = 7, Name = "Lee Kang", Appearances = 3, Goals = 1 });
            var room = ClubArchive.Build(d);
            Assert.Equal(35, room.Seasons.Count);
            Assert.Equal("2060/61", room.Seasons[0].Season);
            Assert.True(room.Seasons[0].Open);
            Assert.Equal("Leeds", room.Seasons[^1].Club);
            Assert.Equal(35, room.Seasons.Select(s => s.Key).Distinct().Count());
            Assert.Equal(34 * 20, room.Won);
            Assert.Equal(3, room.Titles);
            var lee = room.Players.Single(p => p.Name.StartsWith("Lee", StringComparison.Ordinal));
            Assert.Equal((34, 33 * 40 + 3, 33 * 10 + 1, true), (lee.Seasons, lee.Apps, lee.Goals, lee.Here));
            var leeds = Assert.Single(room.Opponents);
            Assert.Equal((66, 33, 0, 33, 99, 66), (leeds.Played, leeds.Won, leeds.Drawn, leeds.Lost, leeds.For, leeds.Against));
            // the season at the other club and the running one do not make this club's records
            Assert.Contains(room.Records, r => r.Name == "최다 승점" && r.Value == "74점");
            Assert.DoesNotContain(room.Records, r => r.Season == "2026/27" || r.Season == "2060/61");
        }

        [Fact]
        public void ASeasonIsComparedWithTheOneBeforeOnlyWhenThatIsFair()
        {
            var d = new SeasonData { Club = "Bradford", Season = "2030/31" };
            void Add(string season, string division, int place, int won, int points, int goals, int conceded, string club = "Bradford") => d.CareerJournal.Add(new JournalEntry
                { Season = season, Club = club, Division = division, Position = place, Teams = 24, Won = won, Drawn = 10, Lost = 36 - won, GoalsFor = goals, GoalsAgainst = conceded, Points = points });
            Add("2025/26", "League One", 2, 20, 70, 70, 40, "Leeds");
            Add("2026/27", "League One", 2, 24, 82, 77, 40);
            Add("2027/28", "Championship", 13, 16, 58, 55, 59);
            Add("2028/29", "Championship", 7, 20, 71, 66, 54);
            var room = ClubArchive.Build(d);
            (string, string) Said(string season) => room.AgainstLast(room.Seasons.Single(s => s.Season == season));
            Assert.Equal(("6계단 상승", "승점 +13 · 득실차 +16"), Said("2028/29"));
            Assert.Equal(("리그가 바뀌었어요", "승점 -24 · 득실차 -41"), Said("2027/28"));
            Assert.Equal((null, null), Said("2026/27")); // the season before was at another club
            Assert.Equal((null, null), Said("2030/31")); // still running, and 2029/30 is not known
            room.Seasons.Single(s => s.Season == "2028/29").Won--; // another number of matches: the place only
            Assert.Equal(("6계단 상승", null), Said("2028/29"));
        }

        [Fact]
        public void ABrandNewCareerAndHalfFilledFilesDoNotBreakIt()
        {
            Assert.Empty(ClubArchive.Build(new SeasonData()).Seasons);
            var d = new SeasonData { Club = "Bradford", Season = "2026/27" };
            d.CareerJournal.Add(new JournalEntry { Season = "2025/26", Club = null });
            d.PastSeasons.Add(null);
            d.PastPlayers.Add(("2025/26", null));
            var room = ClubArchive.Build(d);
            Assert.Equal(2, room.Seasons.Count);
            Assert.Null(room.Seasons[1].Record);
            Assert.Empty(room.Records.Where(r => r.Season == "2026/27"));
        }
    }
}
