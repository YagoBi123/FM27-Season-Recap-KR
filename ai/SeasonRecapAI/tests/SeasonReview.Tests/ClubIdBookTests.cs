using System.Collections.Generic;
using Xunit;

namespace SeasonReview.Tests
{
    public class ClubIdBookTests
    {
        [Fact]
        public void PastOpponentsGetTheirSavedIdsWithoutReplacingThisSeasons()
        {
            ClubIdBook.Reset();
            var data = new SeasonData();
            data.TeamIds["Blackpool"] = 7;
            data.PastSeasons.Add(new SeasonSnapshot
            {
                Season = "2026/27",
                Opponents = new Dictionary<string, int[]> { ["Notts County"] = new[] { 2, 1, 0, 1, 3, 2 }, ["Blackpool"] = new[] { 2, 0, 1, 1, 1, 2 }, ["MK Dons"] = new[] { 2, 2, 0, 0, 4, 1 } },
                TeamIds = new Dictionary<string, uint> { ["Notts County"] = 101, ["Blackpool"] = 999 },
            });
            int added = ClubIdBook.AddPastOpponents(data);
            Assert.Equal(1, added);
            Assert.Equal(101u, data.TeamIds["Notts County"]);
            Assert.Equal(7u, data.TeamIds["Blackpool"]);          // this season's id stays
            Assert.False(data.TeamIds.ContainsKey("MK Dons"));      // no id anywhere: left out, never guessed
        }
    }
}
