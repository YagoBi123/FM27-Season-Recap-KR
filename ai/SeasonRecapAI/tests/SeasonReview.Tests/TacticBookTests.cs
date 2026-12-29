using System;
using System.IO;
using Xunit;

namespace SeasonReview.Tests
{
    public class TacticBookTests
    {
        [Fact]
        public void SavedTacticNamesComeNewestFirstWithoutOpeningTheFiles()
        {
            string fm = Path.Combine(Path.GetTempPath(), "tsc-" + Guid.NewGuid().ToString("N"));
            string dir = Path.Combine(fm, "tactics");
            Directory.CreateDirectory(dir);
            try
            {
                File.WriteAllText(Path.Combine(dir, "Yagobi_V2_Central_9.fmf"), "x");
                File.WriteAllText(Path.Combine(dir, "Yagobi_Central_9.fmf"), "x");
                File.WriteAllText(Path.Combine(dir, "config.xml"), "x");
                File.SetLastWriteTime(Path.Combine(dir, "Yagobi_V2_Central_9.fmf"), new DateTime(2026, 12, 10, 21, 18, 0));
                File.SetLastWriteTime(Path.Combine(dir, "Yagobi_Central_9.fmf"), new DateTime(2026, 12, 11, 0, 42, 0));
                string json = TacticBook.FilesJson(fm);
                Assert.StartsWith("{\"ok\":true", json);
                Assert.True(json.IndexOf("Yagobi_Central_9\"", StringComparison.Ordinal) < json.IndexOf("Yagobi_V2_Central_9", StringComparison.Ordinal));
                Assert.DoesNotContain("config", json);
                Assert.Contains("2026-12-11T00:42:00", json);
                Assert.Contains("\"ok\":false", TacticBook.FilesJson(Path.Combine(fm, "nope")));
            }
            finally { Directory.Delete(fm, true); }
        }

        private static TacticBook.Entry Find(string save, string club = "City", string season = "2026/27",
            string start = "2026-07-01", string linked = null)
        {
            var d = new SeasonData { SaveName = save, Career = linked ?? save, CareerStart = start, Club = club, Season = season };
            return TacticBook.Find(d);
        }

        private static void WithBook(Action<string> test)
        {
            string path = Path.Combine(Path.GetTempPath(), "tsc-book-" + Guid.NewGuid().ToString("N"));
            string previous = TacticBook.File;
            TacticBook.Reset();
            TacticBook.File = path + ".tactic-book.json";
            try { test(path + ".reported.txt"); }
            finally
            {
                File.Delete(TacticBook.File);
                File.Delete(path + ".reported.txt");
                TacticBook.File = previous;
                TacticBook.Reset();
            }
        }

        private static string Post(string career, string name) => TacticBook.Save(System.Text.Json.JsonSerializer.Serialize(
            new { Career = career, Club = "City", Season = "2026/27", Name = name }));

        [Fact]
        public void SameClubAndYearStaySeparateAcrossSavesStartsAndRestarts()
        {
            WithBook(_ =>
            {
                Assert.Contains("true", Post("A|2026-07-01", "Press"));
                Assert.Contains("true", Post("B|2026-07-01", "Block"));
                Assert.Contains("true", Post("A|2026-07-02", "Wide"));
                Assert.Contains("true", Post("A#r2026-07-13|2026-07-01", "Restart"));
                TacticBook.Reset();
                Assert.Equal("Press", Find("A", " CITY ", "2026-27", linked: "Group")?.Name);
                Assert.Equal("Block", Find("B", linked: "Group")?.Name);
                Assert.Equal("Wide", Find("A", start: "2026-07-02")?.Name);
                Assert.Equal("Restart", Find("A", linked: "Group#r2026-07-13")?.Name);
                Assert.Null(Find("C"));
                Assert.Null(Find("A", "Other"));
            });
        }

        [Fact]
        public void MissingSaveCannotOverwriteAnExistingSummary()
        {
            WithBook(_ =>
            {
                Assert.Contains("true", Post("A|2026-07-01", "Press"));
                Assert.Contains("false", Post(null, "No name"));
                Assert.Contains("false", Post("A|", "No start"));
                Assert.Contains("false", Post("-|2026-07-01", "Unknown"));
                Assert.Null(Find(null));
                Assert.Null(Find("A", start: null));
                Assert.Equal("Press", Find("A")?.Name);
            });
        }

        private const string Old = "{\"city|2026\":{\"Club\":\"City\",\"Season\":\"2026/27\",\"Name\":\"Old\"}}";
        private const string A = "A|2026-07-01|City|D1|2026/27\n";

        [Fact]
        public void LegacyRowRequiresOneConfirmedSaveAndIsNeverClaimedByReading()
        {
            WithBook(reports =>
            {
                File.WriteAllText(TacticBook.File, Old);
                Assert.Null(Find("A"));
                File.WriteAllText(reports, "# header\nB|2026-07-01|Other|D1|2026/27\nB|2026-07-01|City|D1|2027/28\n");
                Assert.Null(Find("A"));
                File.AppendAllText(reports, A + "A|2026-07-01| CITY |D2|2026-27\n");
                Assert.Equal("Old", Find("A")?.Name);
                Assert.Null(Find("B"));
                File.AppendAllText(reports, "B|2026-07-01|City|D2|2026/27\n");
                Assert.Null(Find("A"));
                Assert.Null(Find("B"));
                File.WriteAllText(reports, A + "unreadable\n");
                Assert.Null(Find("A"));
                Assert.Equal(Old, File.ReadAllText(TacticBook.File));
            });
        }

        [Fact]
        public void ConflictingNewSummaryBlocksLegacyButExactSaveStillWins()
        {
            WithBook(reports =>
            {
                File.WriteAllText(TacticBook.File, Old);
                File.WriteAllText(reports, A);
                Assert.Equal("Old", Find("A")?.Name);
                Assert.Contains("true", Post("B|2026-07-01", "Block"));
                TacticBook.Reset();
                Assert.Null(Find("A"));
                Assert.Equal("Block", Find("B")?.Name);
            });
        }

        [Fact]
        public void SeasonBookIsFoundBySeasonYearAndClub()
        {
            string file = Path.Combine(Path.GetTempPath(), "tsc-book-" + Guid.NewGuid().ToString("N") + ".json");
            TacticBook.File = file; TacticBook.Reset();
            try
            {
                Assert.Contains("true", TacticBook.Save("{\"Career\":\"A|2026-07-01\",\"Club\":\"브래드포드 시티\",\"Season\":\"2026/27\",\"Name\":\"Yagobi_Central_9\",\"Games\":5,\"Ppg\":2.6,\"Score\":82,\"Best\":\"Yagobi_Central_9\",\"Count\":3}"));
                Assert.Contains("false", TacticBook.Save("{\"Club\":\"\",\"Season\":\"x\",\"Name\":\"a\"}"));
                TacticBook.Reset();
                var e = Find("A", "브래드포드 시티 ", "2026-27 시즌");
                Assert.NotNull(e);
                Assert.Equal("Yagobi_Central_9", e.Name);
                Assert.Equal(82, e.Score);
                Assert.Null(Find("A", "브래드포드 시티", "2027/28"));
            }
            finally { TacticBook.File = null; TacticBook.Reset(); if (File.Exists(file)) File.Delete(file); }
        }
    }
}
