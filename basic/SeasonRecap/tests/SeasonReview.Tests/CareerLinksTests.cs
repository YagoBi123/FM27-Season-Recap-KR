using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using Xunit;

namespace SeasonReview.Tests
{
    public class CareerLinksTests
    {
        [Fact]
        public void RelinkingAndUnlinkingOnlyChangeTheSelectedStart()
        {
            var dir = Path.Combine(Path.GetTempPath(), "yagobi-links-" + Guid.NewGuid().ToString("N"));
            try
            {
                Directory.CreateDirectory(dir);
                const string start = "2026-07-01", other = "2025-07-01";
                var path = Path.Combine(dir, CareerLinks.FileName);
                var seed = new CareerLinks.LinkFile();
                foreach (string day in new[] { start, other })
                {
                    seed.map["X\n" + day] = "A";
                    seed.modes["A\n" + day] = CareerLinks.Achievements;
                    seed.imported["A\n" + day] = new List<string> { "Cloud FC|" + day.Substring(0, 4) };
                }
                File.WriteAllText(path, JsonSerializer.Serialize(seed));
                SeasonData Load(string name, string day)
                {
                    var d = new SeasonData { Career = name, CareerStart = day, Club = "Cloud FC", Season = "2029/30" };
                    CareerLinks.Apply(dir, Path.Combine(dir, "reported.txt"), d, _ => { });
                    return d;
                }
                void Act(string body)
                {
                    using var reply = JsonDocument.Parse(CareerLinks.Act(body, _ => { }));
                    Assert.True(reply.RootElement.GetProperty("ok").GetBoolean());
                }

                Load("B", start);
                Act("{\"action\":\"link\",\"names\":[\"A\"],\"mode\":\"records\"}");
                Assert.Equal("A", CareerLinks.GroupOf(dir, "X", other));
                var moved = Load("X", start);
                Assert.Equal("B", moved.Career);
                Assert.Equal(CareerLinks.Records, moved.LinkMode);
                Assert.Equal("Cloud FC|2026", Assert.Single(moved.ImportedSeasons));
                Act("{\"action\":\"mode\",\"mode\":\"trophies\"}");
                Assert.Equal(CareerLinks.Trophies, Load("X", start).LinkMode);
                Act("{\"action\":\"unlink\"}");
                Assert.Equal("X", CareerLinks.GroupOf(dir, "X", start));
                Assert.Equal("B", CareerLinks.GroupOf(dir, "A", start));

                var untouched = Load("X", other);
                Assert.Equal("A", untouched.Career);
                Assert.Equal(CareerLinks.Achievements, untouched.LinkMode);
                Assert.Equal("Cloud FC|2025", Assert.Single(untouched.ImportedSeasons));
                var saved = JsonSerializer.Deserialize<CareerLinks.LinkFile>(File.ReadAllText(path));
                Assert.False(saved.imported.ContainsKey("A\n" + start));
                Assert.False(saved.modes.ContainsKey("A\n" + start));
                Assert.Equal("X\n" + start + "\nB", Assert.Single(saved.declined));
            }
            finally { try { Directory.Delete(dir, true); } catch (Exception) { } }
        }

        [Fact]
        public void TwoSaveNamesOfOneCareerBecomeOneArchiveOnlyWhenLinked()
        {
            var dir = Path.Combine(Path.GetTempPath(), "yagobi-links-" + Guid.NewGuid().ToString("N"));
            try
            {
                Directory.CreateDirectory(dir);
                const string start = "잉글랜드 - 2026년/7월/13일";
                var state = Path.Combine(dir, "reported.txt");
                File.WriteAllLines(state, new[]
                {
                    "\"Kim - Bradford\"|" + start + "|Bradford|League Two|2027/28",
                    "\"Kim - Bradford\"|" + start + "|Bradford|League One|2028/29",
                    "\"Kim - Bradford (old)\"|" + start + "|Bradford|League Two|2026/27",
                    "\"Other - Leeds\"|" + start + "|Leeds|Championship|2026/27",
                });
                // The old save's season file and report page.
                var oldSeason = SeasonHistory.FilePath(dir, SeasonHistory.SeasonFolder, "\"Kim - Bradford (old)\"", start, "Bradford", "2026/27");
                Directory.CreateDirectory(Path.GetDirectoryName(oldSeason));
                File.WriteAllText(oldSeason, "{}");
                var oldPages = Path.Combine(dir, ReportFiles.CareerFolder("\"Kim - Bradford (old)\"", start));
                Directory.CreateDirectory(oldPages);
                File.WriteAllText(Path.Combine(oldPages, "2026-27.html"), "<html></html>");

                // Playing the newest save: the old one is offered, the other club's career is not.
                var d = new SeasonData { Career = "\"Kim - Bradford\"", CareerStart = start, Club = "Bradford", Season = "2029/30" };
                CareerLinks.Apply(dir, state, d, _ => { });
                Assert.Equal("\"Kim - Bradford\"", d.SaveName);
                Assert.Equal("\"Kim - Bradford (old)\"", Assert.Single(d.LinkCandidates).name);

                // Linked: the newest save keeps its name, the old archive is copied in (never over a file).
                using (var reply = JsonDocument.Parse(CareerLinks.Act("{\"action\":\"link\",\"names\":[\"\\\"Kim - Bradford (old)\\\"\"]}", _ => { })))
                {
                    Assert.True(reply.RootElement.GetProperty("ok").GetBoolean());
                    Assert.Equal("\"Kim - Bradford\"", reply.RootElement.GetProperty("primary").GetString());
                }
                Assert.True(File.Exists(SeasonHistory.FilePath(dir, SeasonHistory.SeasonFolder, "\"Kim - Bradford\"", start, "Bradford", "2026/27")));
                Assert.True(File.Exists(Path.Combine(dir, ReportFiles.CareerFolder("\"Kim - Bradford\"", start), "2026-27.html")));

                // Offered no more; loading the old save now uses the group's archive.
                var again = new SeasonData { Career = "\"Kim - Bradford\"", CareerStart = start, Club = "Bradford", Season = "2029/30" };
                CareerLinks.Apply(dir, state, again, _ => { });
                Assert.Empty(again.LinkCandidates);
                var old = new SeasonData { Career = "\"Kim - Bradford (old)\"", CareerStart = start, Club = "Bradford", Season = "2026/27" };
                CareerLinks.Apply(dir, state, old, _ => { });
                Assert.Equal("\"Kim - Bradford\"", old.Career);
                Assert.Equal("\"Kim - Bradford (old)\"", old.SaveName);
                Assert.Equal("\"Kim - Bradford\"", CareerLinks.GroupOf(dir, "\"Kim - Bradford (old)\"", start));

                // Unlinked from the old save: it goes back to its own name.
                CareerLinks.Act("{\"action\":\"unlink\"}", _ => { });
                var back = new SeasonData { Career = "\"Kim - Bradford (old)\"", CareerStart = start, Club = "Bradford", Season = "2026/27" };
                CareerLinks.Apply(dir, state, back, _ => { });
                Assert.Equal("\"Kim - Bradford (old)\"", back.Career);

                // Declined: not offered again.
                CareerLinks.Act("{\"action\":\"decline\",\"names\":[\"\\\"Kim - Bradford\\\"\"]}", _ => { });
                var declined = new SeasonData { Career = "\"Kim - Bradford (old)\"", CareerStart = start, Club = "Bradford", Season = "2026/27" };
                CareerLinks.Apply(dir, state, declined, _ => { });
                Assert.Empty(declined.LinkCandidates);
            }
            finally { try { Directory.Delete(dir, true); } catch (Exception) { } }
        }

        [Fact]
        public void ANameThatOnlyGrewCopyMarksStaysInTheCareerItCameFrom()
        {
            // cid-chain-v1 (PC 12-23: "… (v02) (v02) (v02)" each opened an empty archive)
            var dir = Path.Combine(Path.GetTempPath(), "yagobi-chain-" + Guid.NewGuid().ToString("N"));
            const string start = "잉글랜드 - 2026년/7월/1일";
            string N(string marks) => "\"Kim - Bradford" + marks + "\"";
            try
            {
                Directory.CreateDirectory(dir);
                var state = Path.Combine(dir, "reported.txt");
                File.WriteAllLines(state, new[] { N("") + "|" + start + "|Bradford|League Two|2026/27", N(" (v05)") + "|" + start + "|Bradford|League Two|2026/27" });
                SeasonData Load(string marks, string st = start, string club = "Bradford")
                {
                    var d = new SeasonData { Career = N(marks), CareerStart = st, Club = club, Season = "2027/28" };
                    CareerLinks.Apply(dir, state, d, _ => { });
                    return d;
                }
                // no records of its own: it reads and writes the career's archive, however many marks were added
                Assert.Equal(N(""), Load(" (v02)").Career);
                Assert.Equal(N(""), Load(" (v02) (v02) (v02)").Career);
                Assert.Equal(N(" (v02) (v02) (v02)"), Load(" (v02) (v02) (v02)").SaveName);
                Assert.Equal(N(""), CareerLinks.GroupOf(dir, N(" (v02)"), start));
                // the nearest name with records wins, and a name with records of its own keeps them
                Assert.Equal(N(" (v05)"), Load(" (v05)").Career);
                Assert.Equal(N(" (v05)"), Load(" (v05) (v02)").Career);
                SeasonHistory.RecordPosition(dir, N(" (v07)"), start, "Bradford", "2027/28", new DateTime(2027, 8, 8), 3, _ => { });
                Assert.Equal(N(" (v07)"), Load(" (v07)").Career);
                // another start date or an unread club decides nothing
                Assert.Equal(N(" (v03)"), Load(" (v03)", "잉글랜드 - 2025년/7월/1일").Career);
                Assert.Equal(N(" (v04)"), Load(" (v04)", club: null).Career);
                Assert.Equal(N(""), Load(" (v04)").Career);
                // taken out by the person: stays out
                CareerLinks.Act("{\"action\":\"unlink\"}", _ => { });
                Assert.Equal(N(" (v04)"), Load(" (v04)").Career);
                Assert.Null(CareerLinks.WithoutCopyMark(N("")));
                // the career's restart generation goes along
                Load("");
                CareerLinks.Act("{\"action\":\"gen\",\"gen\":\"#r2026-07-13\"}", _ => { });
                Assert.Equal(N("") + "#r2026-07-13", Load(" (v09)").Career);
            }
            finally { try { Directory.Delete(dir, true); } catch (Exception) { } }
        }

        [Fact]
        public void EverySeasonOfALongCareerIsReadBack()
        {
            // season-vault-v1: only the newest 12 were read before.
            var dir = Path.Combine(Path.GetTempPath(), "yagobi-long-" + Guid.NewGuid().ToString("N"));
            try
            {
                const string start = "2026-07-01";
                for (int y = 2026; y < 2066; y++)
                {
                    string season = y + "/" + ((y + 1) % 100).ToString("00");
                    foreach (var (folder, json) in new[] { (SeasonHistory.SeasonFolder, "{\"Season\":\"" + season + "\",\"Points\":" + (y - 2000) + "}"),
                        (SeasonHistory.PlayerFolder, "{\"Players\":[{\"Name\":\"Kim\",\"Goals\":1}]}") })
                    {
                        var path = SeasonHistory.FilePath(dir, folder, "Long", start, "Bradford", season);
                        Directory.CreateDirectory(Path.GetDirectoryName(path));
                        File.WriteAllText(path, json);
                    }
                }
                var d = new SeasonData { Career = "Long", CareerStart = start, Club = "Bradford", Season = "2066/67" };
                SeasonHistory.ReadPastSeasons(d, dir, _ => { });
                SeasonHistory.ReadPlayerHistory(d, dir, _ => { });
                Assert.Equal(40, d.PastSeasons.Count);
                Assert.Equal("2026/27", d.PastSeasons[^1].Season);
                Assert.Equal(40, d.PastPlayers.Count);
            }
            finally { try { Directory.Delete(dir, true); } catch (Exception) { } }
        }

        [Theory]
        [InlineData("#r2026-07-13")]
        [InlineData("#c1a2b3c")]   // cid-club-v2: a new game of another club under the last save's name
        public void ARestartOfTheSameClubAndNameFilesUnderItsOwnGeneration(string gen)
        {
            // cid-gen-v1 (jacob 12-08: a new 브래드퍼드 career with the same manager name got the same save name and start, and the
            // mod wrote its league positions into the old career's files). Old files stay as they are.
            var dir = Path.Combine(Path.GetTempPath(), "yagobi-gen-" + Guid.NewGuid().ToString("N"));
            const string save = "\"Gen Test - Bradford\"", start = "잉글랜드 - 2026년/7월/1일";
            try
            {
                Directory.CreateDirectory(dir);
                var state = Path.Combine(dir, "reported.txt");
                File.WriteAllLines(state, new[] { save + "|" + start + "|Bradford|League One|2026/27" });
                SeasonHistory.RecordPosition(dir, save, start, "Bradford", "2026/27", new DateTime(2026, 8, 8), 3, _ => { });
                var oldFile = SeasonHistory.FilePath(dir, SeasonHistory.PositionFolder, save, start, "Bradford", "2026/27");
                var oldBytes = File.ReadAllText(oldFile);

                var d = new SeasonData { Career = save, CareerStart = start, Club = "Bradford", Season = "2026/27" };
                CareerLinks.Apply(dir, state, d, _ => { });
                Assert.Equal(save, d.Career);
                Assert.Equal("", CareerLinks.GenOf(save, start));

                // 야고비 says the new game is loaded: archive name, report key and position file follow the generation.
                using (var reply = JsonDocument.Parse(CareerLinks.Act("{\"action\":\"gen\",\"gen\":\"" + gen + "\"}", _ => { })))
                    Assert.True(reply.RootElement.GetProperty("ok").GetBoolean());
                Assert.Equal(gen, CareerLinks.GenOf(save, start));
                Assert.Equal(save + gen, CareerLinks.GroupOf(dir, save, start));
                var n = new SeasonData { Career = save, CareerStart = start, Club = "Bradford", Season = "2026/27" };
                CareerLinks.Apply(dir, state, n, _ => { });
                Assert.Equal(save + gen, n.Career);
                Assert.Equal(save, n.SaveName);
                Assert.Empty(n.LinkCandidates);   // the old career is never offered as a link
                SeasonHistory.RecordPosition(dir, CareerLinks.GroupOf(dir, save, start), start, "Bradford", "2026/27", new DateTime(2026, 8, 8), 11, _ => { });
                Assert.Equal(oldBytes, File.ReadAllText(oldFile));
                Assert.True(File.Exists(SeasonHistory.FilePath(dir, SeasonHistory.PositionFolder, save + gen, start, "Bradford", "2026/27")));
                // the report-once key keeps the generation through normalising (quoted names drop what follows the quote)
                Assert.Equal(save + gen + "|" + start + "|Bradford|League One|2026/27", SeasonEnd.NormaliseKey(save + gen + "|" + start + "|Bradford|League One|2026/27"));
                Assert.Equal(save + gen, SeasonEnd.CareerName(save + gen));
                Assert.Equal(save, SeasonEnd.CareerName(save + " (saved 38 times)"));

                // a bad value is refused; the old save loaded again goes back to the first generation
                using (var bad = JsonDocument.Parse(CareerLinks.Act("{\"action\":\"gen\",\"gen\":\"../x\"}", _ => { })))
                    Assert.False(bad.RootElement.GetProperty("ok").GetBoolean());
                CareerLinks.Act("{\"action\":\"gen\",\"gen\":\"\"}", _ => { });
                Assert.Equal("", CareerLinks.GenOf(save, start));
                var back = new SeasonData { Career = save, CareerStart = start, Club = "Bradford", Season = "2026/27" };
                CareerLinks.Apply(dir, state, back, _ => { });
                Assert.Equal(save, back.Career);
            }
            finally { try { Directory.Delete(dir, true); } catch (Exception) { } }
        }

        [Theory]
        [InlineData("trophies", true, false)]
        [InlineData("achievements", true, true)]
        [InlineData("records", false, false)]
        public void TheLinkModeDecidesWhatImportedSeasonsCountFor(string mode, bool trophies, bool badges)
        {
            var dir = Path.Combine(Path.GetTempPath(), "yagobi-linkmode-" + Guid.NewGuid().ToString("N"));
            try
            {
                Directory.CreateDirectory(dir);
                const string start = "2026-07-01";
                var state = Path.Combine(dir, "reported.txt");
                File.WriteAllLines(state, new[] { "\"New\"|" + start + "|Hull|Championship|2028/29", "\"Old\"|" + start + "|Hull|League One|2026/27" });
                var d = new SeasonData { Career = "\"New\"", CareerStart = start, Club = "Hull", Season = "2029/30" };
                CareerLinks.Apply(dir, state, d, _ => { });
                using (var reply = JsonDocument.Parse(CareerLinks.Act("{\"action\":\"link\",\"mode\":\"" + mode + "\",\"names\":[\"\\\"Old\\\"\"]}", _ => { })))
                    Assert.True(reply.RootElement.GetProperty("ok").GetBoolean());

                var again = new SeasonData { Career = "\"New\"", CareerStart = start, Club = "Hull", Season = "2029/30" };
                CareerLinks.Apply(dir, state, again, _ => { });
                Assert.Equal(mode, again.LinkMode);
                Assert.Contains("Hull|2026/27", again.ImportedSeasons);
                Assert.DoesNotContain("Hull|2028/29", again.ImportedSeasons); // the primary's own season
                Assert.Equal(new[] { "\"Old\"" }, again.LinkMembers);
                again.CareerJournal = new List<JournalEntry>
                {
                    new JournalEntry { Season = "2026/27", Club = "Hull", Titles = new List<string> { "League One" }, Champion = true, BadgeScore = 40, BestBadge = "x" },
                    new JournalEntry { Season = "2028/29", Club = "Hull", Titles = new List<string> { "Cup" }, BadgeScore = 30 },
                };
                CareerLinks.Shape(again);
                var old = again.CareerJournal[0];
                Assert.True(old.Imported);
                Assert.Equal(trophies, old.Titles.Count == 1 && old.Champion);
                Assert.Equal(badges, old.BadgeScore == 40);
                Assert.Equal(30, again.CareerJournal[1].BadgeScore); // own seasons are never touched
                Assert.Single(again.CareerJournal[1].Titles);

                // Changed later: the next read follows it.
                CareerLinks.Act("{\"action\":\"mode\",\"mode\":\"records\"}", _ => { });
                var later = new SeasonData { Career = "\"New\"", CareerStart = start, Club = "Hull", Season = "2029/30" };
                CareerLinks.Apply(dir, state, later, _ => { });
                Assert.Equal("records", later.LinkMode);
            }
            finally { try { Directory.Delete(dir, true); } catch (Exception) { } }
        }

        [Fact]
        public void ThePastIsReadOnlyAfterThePersonSaysYes()
        {
            var dir = Path.Combine(Path.GetTempPath(), "yagobi-pastask-" + Guid.NewGuid().ToString("N"));
            try
            {
                Directory.CreateDirectory(dir);
                var state = Path.Combine(dir, "reported.txt");
                File.WriteAllText(state, "");
                SeasonData Save(string season) => new SeasonData { Career = "\"Kim\"", CareerStart = "잉글랜드 - 2026년/7월/13일", Club = "Hull", Season = season };
                var first = Save("2026/27");
                CareerLinks.Apply(dir, state, first, _ => { });
                Assert.False(first.PastAsk); // a new save has no past
                var later = Save("2031/32");
                CareerLinks.Apply(dir, state, later, _ => { });
                Assert.True(later.PastAsk);
                Assert.False(PastRecords.Enabled); // nothing is read before a yes

                CareerLinks.Act("{\"action\":\"past\",\"on\":true}", _ => { });
                Assert.True(PastRecords.Enabled);
                var again = Save("2031/32");
                CareerLinks.Apply(dir, state, again, _ => { });
                Assert.False(again.PastAsk);

                CareerLinks.Act("{\"action\":\"past\",\"on\":false}", _ => { });
                CareerLinks.Apply(dir, state, Save("2031/32"), _ => { });
                Assert.False(PastRecords.Enabled);
            }
            finally { PastRecords.Enabled = false; try { Directory.Delete(dir, true); } catch (Exception) { } }
        }
    }
}
