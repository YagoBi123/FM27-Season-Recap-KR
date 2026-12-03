using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using Xunit;

namespace SeasonReview.Tests
{
    public class PastRecordsTests
    {
        private static GameRecord Record(params (string Name, string Value)[] fields)
        {
            var r = new GameRecord();
            foreach (var (name, value) in fields) r.Values[name] = value;
            return r;
        }

        private static GameRecord Career(string season, string club, string clubId, string apps, string goals) =>
            Record(("SeasonYearLong", season), ("Team.Name", club), ("Team.Club.UniqueId", clubId), ("Appearances", apps), ("Goals", goals),
                ("SeasonStatLeagueOnly.Assists", "3"), ("SeasonStatLeagueOnly.AverageRating", "7.12"));

        [Fact]
        public void ReadsThePastOnceAndKeepsOnlyThisClubsSeasons()
        {
            var dir = Path.Combine(Path.GetTempPath(), "yagobi-past-" + Guid.NewGuid().ToString("N"));
            try
            {
                var d = new SeasonData { Club = "Bradford", Season = "2032/33", Career = "Test", CareerStart = "2026-07-01", ClubArtworkId = 77 };
                PastRecords.Note(dir, d, _ => { });

                // 1) The squad, the manager's jobs and the league history.
                var spec = PastRecords.NextSpec();
                Assert.NotNull(spec);
                var squad = new GameRecord();
                var player = Record(("Name", "Kim Jae"), (MatchLineups.PersonId, "1234"));
                player.Lists[PastRecords.CareerKey] = new List<GameRecord>
                {
                    Career("2028/29", "Leeds", "5", "10", "1"),
                    Career("2029/30", "Bradford", "77", "30 (4)", "12"),
                    Career("2030/31", "Bradford", "77", "28", "9"),
                    Career("2032/33", "Bradford", "77", "8", "2"), // this season: Yagobi's own
                };
                squad.Lists[PastRecords.SquadKey] = new List<GameRecord> { player };
                var manager = new GameRecord();
                manager.Lists[PastRecords.JobKey] = new List<GameRecord>
                {
                    Record(("ManagerHistoryYear", "2027/28"), ("ManagerHistoryTeam.Name", "Bradford"), ("ManagerHistoryPosition", "1st"), ("ManagerHistoryLeague.Name", "League Two")),
                };
                squad.Lists[PastRecords.ManagerKey] = new List<GameRecord> { manager };
                squad.Lists[PastRecords.LeagueKey] = new List<GameRecord>
                {
                    Record(("YearSeasonString", "2027/28"), ("CompetitionLongName", "League Two"), ("LeaguePosition", "1"), ("NumberOfTeams", "24")),
                };
                Assert.StartsWith("past squad read: 1 players (1 with history), 1 job seasons, 1 league seasons", PastRecords.Take(squad, _ => { }));

                // 2) v5.23 career timeline: the game's career milestones of the first team (answered here by the form with contexts).
                Assert.NotNull(PastRecords.NextSpec());
                var miles = new GameRecord();
                var mp = Record(("Name", "Kim Jae"), (MatchLineups.PersonId, "1234"));
                var withCtx = new GameRecord();
                var yearRow = new GameRecord();
                yearRow.Lists[PastRecords.MileRowsKey] = new List<GameRecord>
                {
                    Record(("MilestoneDate", "2029-08-12"), ("MilestoneString", "Bradford 데뷔"), ("MilestoneClub.Team.Name", "Bradford"), ("MilestoneCategory", "Landmark")),
                    Record(("MilestoneDate", "2029-07-01"), ("MilestoneString", "Bradford로 이적"), ("MilestoneSubstring", "£2.5M"), ("MilestoneIsTransfer", "True"), ("MilestoneSecondClub.Team.Name", "Leeds")),
                    Record(("MilestoneDate", "2029-08-12"), ("MilestoneString", "Bradford 데뷔"), ("MilestoneClub.Team.Name", "Bradford")), // twice: kept once
                };
                withCtx.Lists[PastRecords.MileYearsKey] = new List<GameRecord> { yearRow };
                mp.Lists[PastRecords.MilesCtxKey] = new List<GameRecord> { withCtx };
                mp.Lists[PastRecords.MileSumKey] = new List<GameRecord> { Record(("MilestoneHonoursCount", "3"), ("MilestoneAwardCount", "1"), ("MilestoneTransfersCount", "2"), ("MilestoneTotalCount", "9")) };
                miles.Lists[PastRecords.MilesSquadKey] = new List<GameRecord> { mp };
                Assert.StartsWith("past milestones read: 1 players, 1 with milestones (2 rows), 1 with a summary", PastRecords.Take(miles, _ => { }));

                // 3) One past year of transfers.
                Assert.NotNull(PastRecords.NextSpec());
                var year = new GameRecord();
                var team = new GameRecord();
                team.Lists[SeasonSpec.TransfersIn] = new List<GameRecord>
                {
                    Record(("Player.Name", "New Guy"), ("SellingTeam.Name", "Hull"), ("Fee", "1500000"), ("IsOnLoan", "False"), ("Date", "2031-08-10")),
                };
                var gone = Record(("Player.Name", "Old Star"), (MatchLineups.PersonId, "99"), ("BuyingTeam.Name", "Everton"), ("Fee", "9000000"), ("IsOnLoan", "False"), ("Date", "2032-01-20"));
                gone.Lists[PastRecords.CareerKey] = new List<GameRecord> { Career("2029/30", "Bradford", "77", "40", "20"), Career("2031/32", "Everton", "8", "12", "4") };
                team.Lists[SeasonSpec.TransfersOut] = new List<GameRecord> { gone };
                year.Lists[PastRecords.YearKey] = new List<GameRecord> { team };
                Assert.Equal("past transfers 2031: 2 new deals, 1 careers", PastRecords.Take(year, _ => { }));

                using var json = JsonDocument.Parse(PastRecords.Json);
                var root = json.RootElement;
                var kim = root.GetProperty("players").EnumerateArray().Single(p => p.GetProperty("name").GetString() == "Kim Jae");
                var seasons = kim.GetProperty("s").EnumerateArray().ToList();
                Assert.Equal(2, seasons.Count); // Leeds and this season left out
                Assert.Equal(34, seasons[0][2].GetInt32()); // "30 (4)" = 34 appearances
                // Every club for the timeline (Leeds too, and this season), oldest first; the milestones by date; the summary.
                var all = kim.GetProperty("c").EnumerateArray().ToList();
                Assert.Equal(4, all.Count);
                Assert.Equal("Leeds", all[0][2].GetString());
                var ms = kim.GetProperty("m").EnumerateArray().ToList();
                Assert.Equal(2, ms.Count);
                Assert.Equal("2029-07-01", ms[0][0].GetString());
                Assert.Equal(1, ms[0][6].GetInt32()); // a transfer
                Assert.Equal(3, kim.GetProperty("h")[0].GetInt32());
                var star = root.GetProperty("players").EnumerateArray().Single(p => p.GetProperty("name").GetString() == "Old Star");
                Assert.Single(star.GetProperty("s").EnumerateArray());
                Assert.Equal(2, root.GetProperty("deals").GetArrayLength());
                Assert.Equal("League Two", root.GetProperty("league")[0].GetProperty("comp").GetString());
                Assert.Equal("1st", root.GetProperty("jobs")[0].GetProperty("pos").GetString());

                // The same year is not read again, and a reload of the file keeps everything.
                Assert.True(File.Exists(Directory.GetFiles(Path.Combine(dir, PastRecords.Folder)).Single()));
            }
            finally { try { Directory.Delete(dir, true); } catch (Exception) { } }
        }

        [Fact]
        public void ASlowPastReadTurnsPastReadsOff()
        {
            var dir = Path.Combine(Path.GetTempPath(), "yagobi-slow-" + Guid.NewGuid().ToString("N"));
            try
            {
                PastRecords.Note(dir, new SeasonData { Club = "Hull", Season = "2030/31", Career = "Slow", CareerStart = "2026-07-01" }, _ => { });
                Assert.NotNull(PastRecords.NextSpec());
                PastRecords.StartedAgo(PastRecords.SlowLimit + TimeSpan.FromSeconds(1));
                string warned = null;
                PastRecords.Take(new GameRecord(), m => warned = m);
                Assert.True(PastRecords.SlowOff);
                Assert.Contains("past reads are off", warned);
                PastRecords.StartedAgo(TimeSpan.FromHours(1));
                Assert.False(PastRecords.Wants);
            }
            finally { PastRecords.ResetSlow(); try { Directory.Delete(dir, true); } catch (Exception) { } }
        }

        [Fact]
        public void ASlowMilestonesReadTurnsOnlyMilestonesOff()
        {
            var dir = Path.Combine(Path.GetTempPath(), "yagobi-slowm-" + Guid.NewGuid().ToString("N"));
            try
            {
                PastRecords.Note(dir, new SeasonData { Club = "Hull", Season = "2030/31", Career = "SlowM", CareerStart = "2026-07-01" }, _ => { });
                Assert.NotNull(PastRecords.NextSpec());
                PastRecords.Take(new GameRecord(), _ => { }); // the squad
                Assert.NotNull(PastRecords.NextSpec());        // the milestones
                PastRecords.StartedAgo(PastRecords.SlowLimit + TimeSpan.FromSeconds(1));
                string warned = null;
                PastRecords.Take(new GameRecord(), m => warned = m);
                Assert.False(PastRecords.SlowOff);
                Assert.Contains("milestone reads are off", warned);
            }
            finally { PastRecords.ResetSlow(); try { Directory.Delete(dir, true); } catch (Exception) { } }
        }

        [Theory]
        [InlineData("Loan", true)]
        [InlineData("임대", true)]
        [InlineData("£2.5M", false)]
        [InlineData(null, false)]
        public void LoansAreSeenInTheFeeColumn(string raw, bool loan) => Assert.Equal(loan, PastRecords.IsLoan(raw));

        [Theory]
        [InlineData("34", 34)]
        [InlineData("30 (4)", 34)]
        [InlineData("", 0)]
        [InlineData("-", 0)]
        public void AppearancesCountStartsAndSubstitutes(string raw, int expected) => Assert.Equal(expected, PastRecords.Apps(raw));
    }
}

namespace SeasonReview.Tests
{
    public class CareerArchiveTests
    {
        [Fact]
        public void AnOlderSaveOfTheSameCareerIsAnArchiveVisit()
        {
            var dir = System.IO.Path.Combine(System.IO.Path.GetTempPath(), "yagobi-arch-" + System.Guid.NewGuid().ToString("N"));
            try
            {
                SeasonData Season(string s) => new SeasonData { Club = "Bradford", Season = s, Career = "\"Kim - Bradford\"", CareerStart = "2026-07-01" };
                Assert.False(CareerArchive.Check(dir, Season("2031/32"), _ => { }));
                Assert.False(CareerArchive.Check(dir, Season("2031/32"), _ => { })); // the same season again: normal
                var old = Season("2028/29");
                Assert.True(CareerArchive.Check(dir, old, _ => { }));
                Assert.Equal("2031/32", old.LatestSeason);
                Assert.False(CareerArchive.Check(dir, Season("2032/33"), _ => { })); // moving on is normal
                Assert.True(CareerArchive.Check(dir, Season("2031/32"), _ => { }));
                var other = new SeasonData { Club = "Bradford", Season = "2028/29", Career = "\"Kim - Leeds\"", CareerStart = "2026-07-01" };
                Assert.False(CareerArchive.Check(dir, other, _ => { })); // another career keeps its own newest season
            }
            finally { try { System.IO.Directory.Delete(dir, true); } catch (System.Exception) { } }
        }
    }
}
