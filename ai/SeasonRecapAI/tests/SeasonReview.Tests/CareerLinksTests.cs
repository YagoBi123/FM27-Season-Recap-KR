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
