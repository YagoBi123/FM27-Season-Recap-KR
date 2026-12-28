using System;
using System.IO;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>comp-find-v1: the 15 competitions with a confirmed id are found by their Korean and English names, and their
    /// logos in packs with other folder names, other mapped sizes or a DOCTYPE line.</summary>
    public class CompFindTests
    {
        [Theory]
        [InlineData(11, "프리미어리그", "잉글리시 프리미어리그", "Premier League")]
        [InlineData(67, "라리가", "LaLiga", "LALIGA EA SPORTS", "La Liga")]
        [InlineData(22, "분데스리가", "Bundesliga")]
        [InlineData(32, "세리에 A", "Serie A", "Italian Serie A")]
        [InlineData(1301394, "UEFA 챔피언스리그", "챔피언스 리그", "UEFA Champions League")]
        [InlineData(1301396, "UEFA 유로파리그", "UEFA Europa League")]
        [InlineData(31051584, "UEFA 컨퍼런스리그", "UEFA Conference League")]
        [InlineData(1301426, "에미레이츠 FA컵", "Emirates FA Cup", "FA컵", "FA Cup")]
        [InlineData(1301427, "카라바오컵", "Carabao Cup")]
        [InlineData(1301422, "코파 델 레이", "Copa del Rey")]
        [InlineData(1301410, "DFB-포칼", "DFB-Pokal")]
        [InlineData(1301412, "코파 이탈리아", "Coppa Italia")]
        [InlineData(1301428, "FA 커뮤니티 실드", "FA Community Shield")]
        [InlineData(1301423, "스페인 슈퍼컵", "Supercopa de España")]
        [InlineData(1301414, "이탈리아 슈퍼컵", "Supercoppa Italiana")]
        public void TheSetsCompetitionsHaveTheirIdInBothLanguages(int id, params string[] names)
        {
            foreach (var name in names) Assert.Equal((uint)id, TrophyPack.KnownId(name, "프리미어리그"));
            Assert.Contains((uint)id, TrophyPack.SetIds);
        }

        [Theory]
        [InlineData("세리에 B")]
        [InlineData("LaLiga 2")]
        [InlineData("2. Bundesliga")]
        [InlineData("AFC Champions League Elite")]
        public void OtherCompetitionsAreNotTakenForThem(string name) => Assert.Null(TrophyPack.KnownId(name, "프리미어리그"));

        [Theory]
        [InlineData("logos/Competitions/normal", "comp/11/logo")]
        [InlineData("Pack/logos", "comp/11/logo/normal")]
        [InlineData("Pack/리그 로고", "competition/11/logo/huge")]
        [InlineData("Pack", "comp/11/icon")]
        public void MappedLogosAreFound(string folder, string target) => InPack(folder, (root, dir) =>
        {
            File.WriteAllText(Path.Combine(dir, "config.xml"),
                "<!DOCTYPE record>\n<record>\n<list id=\"maps\">\n<record from=\"epl_logo\" to=\"graphics/pictures/" + target + "\"/>\n</list>\n</record>\n");
            File.WriteAllBytes(Path.Combine(dir, "epl_logo.png"), new byte[] { 1 });
            Assert.EndsWith("epl_logo.png", TrophyPack.LocateCompLogos(new uint[] { 11 }, new[] { root }, null)[11]);
        });

        [Theory]
        [InlineData("Comps", true)]
        [InlineData("대회 로고", true)]
        [InlineData("Leagues", true)]
        [InlineData("Leagues/England", false)]   // a club pack sorted by league: 11.png is a club there
        [InlineData("clubs", false)]
        [InlineData("Trophies/Comps", false)]
        public void LooseFilesCountOnlyInACompetitionFolder(string folder, bool expected) => InPack(folder, (root, dir) =>
        {
            File.WriteAllBytes(Path.Combine(dir, "11.png"), new byte[] { 1 });
            Assert.Equal(expected, TrophyPack.LocateCompLogos(new uint[] { 11 }, new[] { root }, null).ContainsKey(11));
        });

        [Fact]
        public void ACompetitionEnteredLaterIsNotedOnTheWay() => InPack("Competitions", (root, dir) =>
        {
            File.WriteAllBytes(Path.Combine(dir, "11.png"), new byte[] { 1 });
            File.WriteAllBytes(Path.Combine(dir, "1301394.png"), new byte[] { 1 });
            var found = TrophyPack.LocateCompLogos(new uint[] { 11 }, new[] { root }, null, default, TrophyPack.SetIds);
            Assert.Equal(new uint[] { 11, 1301394 }, found.Keys.OrderBy(id => id).ToArray());
        });

        private static void InPack(string folder, Action<string, string> check)
        {
            var root = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            var dir = Path.Combine(new[] { root, "graphics" }.Concat(folder.Split('/')).ToArray());
            try { Directory.CreateDirectory(dir); check(root, dir); }
            finally { try { Directory.Delete(root, true); } catch (IOException) { } }
        }
    }
}
