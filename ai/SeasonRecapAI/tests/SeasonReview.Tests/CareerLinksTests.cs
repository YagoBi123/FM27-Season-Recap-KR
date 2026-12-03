using System;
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
    }
}
