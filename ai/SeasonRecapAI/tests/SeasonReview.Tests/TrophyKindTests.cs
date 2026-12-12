using SeasonReview;
using Xunit;
namespace SeasonReview.Tests
{
    public class TrophyKindTests
    {
        [Theory]
        [InlineData("Chinese Super League", "league1")] [InlineData("중국 슈퍼리그", "league1")] [InlineData("Danish Superliga", "league1")]
        [InlineData("K리그2", "league2")] [InlineData("K League 2", "league2")] [InlineData("K League 1", "league1")] [InlineData("K리그1", "league1")]
        [InlineData("코파 델 레이", "cup")] [InlineData("코파 이탈리아", "cup")] [InlineData("트로페 데 샹피옹", "super")]
        [InlineData("UEFA Europa Conference League", "uecl")] [InlineData("OFC Champions League", "cont")] [InlineData("AFC 챔피언스리그", "cont")]
        [InlineData("UEFA Super Cup", "super")] [InlineData("DFB-Pokal", "cup")] [InlineData("Copa del Rey", "cup")]
        [InlineData("UEFA Champions League", "ucl")] [InlineData("UEFA 챔피언스리그", "ucl")]
        [InlineData("UEFA Europa League", "uel")] [InlineData("UEFA 유로파리그", "uel")]
        [InlineData("UEFA Conference League", "uecl")] [InlineData("UEFA 컨퍼런스리그", "uecl")]
        [InlineData("AFC Champions League Elite", "cont")] [InlineData("CONMEBOL Libertadores", "cont")] [InlineData("CAF Champions League", "cont")]
        [InlineData("FIFA Club World Cup", "world")] [InlineData("FIFA 클럽 월드컵", "world")]
        [InlineData("FA Community Shield", "super")] [InlineData("Supercopa de España", "super")]
        [InlineData("Premier League", "league1")] [InlineData("프리미어리그", "league1")] [InlineData("LALIGA EA SPORTS", "league1")] [InlineData("Serie A", "league1")] 
        [InlineData("Sky Bet Championship", "league2")] [InlineData("스카이벳 챔피언십", "league2")] [InlineData("Serie B", "league2")] [InlineData("2. Bundesliga", "league2")]
        [InlineData("Sky Bet League One", "league3")] [InlineData("Vanarama National League", "league3")] [InlineData("3. Liga", "league3")]
        [InlineData("Emirates FA Cup", "cup")] [InlineData("에미레이츠 FA컵", "cup")]  
        [InlineData("Carabao Cup", "lcup")] [InlineData("카라바오컵", "lcup")]
        [InlineData("EFL Trophy", "cup3")] [InlineData("Vertu Trophy", "cup3")]
        public void Kind(string name, string expected) => Assert.Equal(expected, ReportArtwork.TrophyKind(name, null));

        [Fact] public void SameAsDivisionIsLeague() => Assert.Equal("league1", ReportArtwork.TrophyKind("Eredivisie", "Eredivisie"));
        [Fact] public void DrawnLoadsForEveryKind()
        {
            foreach (var n in new[] { "UEFA Europa League", "Premier League", "Carabao Cup", "Some Odd Trophy Thing" })
                Assert.NotNull(ReportArtwork.DrawnTrophy(n, null)?.Bytes);
        }
    }
}
