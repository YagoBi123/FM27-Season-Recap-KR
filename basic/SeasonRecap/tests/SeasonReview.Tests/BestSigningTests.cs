using Xunit;

namespace SeasonReview.Tests
{
    public class BestSigningTests
    {
        private static PlayerSeason Man(string name, uint id, double rating, int games = 30, int goals = 0) => new() { Name = name, PersonId = id, Position = "MC", PositionLine = 3, Appearances = games, Starts = games, Goals = goals, AverageRating = rating };
        private static TransferDeal Buy(PlayerSeason p, double fee) => new() { Player = p.Name, PersonId = p.PersonId, Fee = fee };

        [Fact]
        public void Equal_grades_go_to_the_one_who_did_more_whatever_the_order_of_the_deals()
        {
            PlayerSeason lund = Man("Lund", 1, 7.10), bird = Man("Bird", 2, 7.12);
            foreach (var deals in new[] { new[] { Buy(lund, 100), Buy(bird, 100) }, new[] { Buy(bird, 100), Buy(lund, 100) } })
            {
                var d = new SeasonData(); d.Players.AddRange(new[] { lund, bird }); d.Arrivals.AddRange(deals);
                Assert.Equal("Bird", BestSigning.Of(d).Player.Name);
            }
        }

        [Fact]
        public void The_dearer_of_two_equal_men_comes_first_and_ratings_count_as_shown()
        {
            PlayerSeason a = Man("A", 1, 7.2949), b = Man("B", 2, 7.2851);   // both 7.29 on the page
            var d = new SeasonData(); d.Players.AddRange(new[] { a, b, Man("Star", 3, 7.0) }); d.Arrivals.AddRange(new[] { Buy(a, 40), Buy(b, 50), Buy(d.Players[2], 100) });
            Assert.Equal("B", BestSigning.Of(d).Player.Name);
        }

        [Fact]
        public void Nobody_without_four_games_and_nothing_without_deals()
        {
            var p = Man("A", 1, 8, games: 3); var d = new SeasonData(); d.Players.Add(p); Assert.Null(BestSigning.Of(d).Player);
            d.Arrivals.Add(Buy(p, 5)); Assert.Null(BestSigning.Of(d).Player);
        }
    }
}
