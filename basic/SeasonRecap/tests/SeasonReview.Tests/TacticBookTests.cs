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

        [Fact]
        public void SeasonBookIsFoundBySeasonYearAndClub()
        {
            string file = Path.Combine(Path.GetTempPath(), "tsc-book-" + Guid.NewGuid().ToString("N") + ".json");
            TacticBook.File = file; TacticBook.Reset();
            try
            {
                Assert.Contains("true", TacticBook.Save("{\"Club\":\"브래드포드 시티\",\"Season\":\"2026/27\",\"Name\":\"Yagobi_Central_9\",\"Games\":5,\"Ppg\":2.6,\"Score\":82,\"Best\":\"Yagobi_Central_9\",\"Count\":3}"));
                Assert.Contains("false", TacticBook.Save("{\"Club\":\"\",\"Season\":\"x\",\"Name\":\"a\"}"));
                TacticBook.Reset();
                var e = TacticBook.Find("브래드포드 시티 ", "2026-27 시즌");
                Assert.NotNull(e);
                Assert.Equal("Yagobi_Central_9", e.Name);
                Assert.Equal(82, e.Score);
                Assert.Null(TacticBook.Find("브래드포드 시티", "2027/28"));
            }
            finally { TacticBook.File = null; TacticBook.Reset(); if (File.Exists(file)) File.Delete(file); }
        }
    }
}
