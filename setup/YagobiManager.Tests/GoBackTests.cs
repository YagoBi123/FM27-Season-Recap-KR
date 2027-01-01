using System;
using System.IO;
using System.Linq;
using Xunit;

namespace Yagobi
{
    /// <summary>Stands in for Yagobi.exe's own Settings: a folder of this run.</summary>
    internal static class Settings { public static readonly string Folder = Path.Combine(Path.GetTempPath(), "yback-" + Guid.NewGuid().ToString("N")); }

    public class GoBackTests
    {
        private static string L(string version, string edition, string action, string setup) => "2027-01-01 10:00\t" + version + "\t" + edition + "\t" + action + "\t" + setup;
        private static string To(string[] lines, string now, string edition = "AI", Func<string, bool> has = null) => GoBack.Find(lines, now, edition, has ?? (f => true))?.Version;

        [Fact] public void TheVersionBefore() => Assert.Equal("7.11.1", To(new[] { L("7.10.1", "ai", "설치", "a"), L("7.11.1", "ai", "자동 업데이트", "b"), L("7.12.0", "ai", "자동 업데이트", "c") }, "7.12.0"));
        [Fact] public void OnlyWithItsSetupProgram() => Assert.Equal("7.10.1", To(new[] { L("7.10.1", "ai", "설치", "a"), L("7.11.1", "ai", "설치", "b"), L("7.11.1", "ai", "설치", ""), L("7.12.0", "ai", "설치", "c") }, "7.12.0", has: f => f != "b"));
        [Fact] public void SameEditionOnly() => Assert.Null(To(new[] { L("7.11.1", "basic", "설치", "a"), L("7.12.0", "ai", "판 바꾸기", "b") }, "7.12.0"));
        [Fact] public void NeverForward() => Assert.Null(To(new[] { L("7.11.1", "ai", "설치", "a"), L("7.12.0", "ai", "설치", "b"), L("7.11.1", "ai", "되돌리기", "a") }, "7.11.1"));
        [Fact] public void NumbersNotLetters() => Assert.Equal("7.9.1", To(new[] { L("7.9.1", "basic", "설치", "a"), L("7.10.0", "basic", "설치", "b") }, "7.10.0", "Basic"));
        [Fact] public void BrokenLines() => Assert.Null(To(new[] { "", "x\ty", L("?", "ai", "실패", "a") }, "7.12.0"));

        /// <summary>The rule older versions already have (AutoUpdate.GaveUp) holds back the version left, and nothing else.</summary>
        [Fact]
        public void TheVersionLeftStaysOut()
        {
            string dir = Path.Combine(Settings.Folder, "update"), file = Path.Combine(dir, "last.txt");
            Directory.CreateDirectory(dir);
            File.WriteAllLines(file, GoBack.SkipLines("7.12.0", DateTime.Now));
            try
            {
                Assert.True(AutoUpdate.GaveUp("7.12.0"));
                Assert.False(AutoUpdate.GaveUp("7.12.1"));
                Assert.Null(AutoUpdate.Unshown());
            }
            finally { Directory.Delete(Settings.Folder, true); }
        }
    }
}
