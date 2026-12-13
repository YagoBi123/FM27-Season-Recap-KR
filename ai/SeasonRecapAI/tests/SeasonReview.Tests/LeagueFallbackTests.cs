using System.Collections.Generic;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    // lg-fallback-v1 (일레븐폼 bug check: promoted season, league games read as cup games)
    public class LeagueFallbackTests
    {
        static List<(string, bool, string, string, string)> Season(string league, int n, string club = "Bradford")
        {
            var L = new List<(string, bool, string, string, string)>();
            for (int i = 0; i < n; i++) { string opp = "Team" + (i % 23); L.Add((league, false, null, i % 2 == 0 ? club : opp, i % 2 == 0 ? opp : club)); }
            L.Add(("FA Cup", false, "3라운드", club, "Cup A")); L.Add(("FA Cup", false, "4라운드", "Cup B", club));
            L.Add(("Carabao Cup", false, "1라운드", club, "Cup C"));
            L.Add(("Friendly", true, null, club, "Friend")); L.Add(("Friendly", true, null, club, "Friend"));
            return L;
        }

        [Fact]
        public void KnownDivisionIsKept() => Assert.Null(SeasonDataBuilder.LeagueFromFixtures(Season("Sky Bet League One", 30), "Bradford", "Sky Bet League One"));

        [Fact]
        public void PromotedSeasonFindsTheNewLeague() => Assert.Equal("Sky Bet Championship", SeasonDataBuilder.LeagueFromFixtures(Season("Sky Bet Championship", 30), "Bradford", "Sky Bet League One"));

        [Fact]
        public void TooFewGamesOrCupsAreNotGuessed()
        {
            Assert.Null(SeasonDataBuilder.LeagueFromFixtures(Season("Sky Bet Championship", 6), "Bradford", "Sky Bet League One"));
            var cupsOnly = Season("x", 0).Where(x => x.Item1 != "x").ToList();
            Assert.Null(SeasonDataBuilder.LeagueFromFixtures(cupsOnly, "Bradford", "Sky Bet League One"));
        }
    }
}
