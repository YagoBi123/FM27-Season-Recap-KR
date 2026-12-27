using System.Collections.Generic;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public class RecapFunTests
    {
        private static PlayerSeason Man(string position, int games = 30, int goals = 0, int assists = 0) => new() { Name = "A Man", Position = position, Appearances = games, Goals = goals, Assists = assists, AverageRating = 7.1 };
        private static string Line(PlayerSeason p, Dictionary<string, double> stats = null) => string.Join(" ", MvpLine.Of(p, stats).Select(q => q.Key));

        [Fact]
        public void Each_position_has_its_own_numbers()
        {
            Assert.Equal("apps sv cs rating", Line(Man("GK"), new() { ["sv"] = 90, ["cs"] = 11 }));
            Assert.Equal("apps tkc int rating", Line(Man("DCL"), new() { ["tkc"] = 60, ["int"] = 40 }));
            Assert.Equal("apps assists cc rating", Line(Man("AMC", assists: 9), new() { ["cc"] = 12 }));
            Assert.Equal("apps goals assists rating", Line(Man("STC", goals: 20, assists: 3)));
        }

        [Fact]
        public void A_number_of_nought_is_never_shown()
        {
            Assert.Equal("apps assists rating", Line(Man("STC", assists: 4)));
            Assert.All(MvpLine.Of(Man("GK"), null), q => Assert.NotEqual("0", q.Value));
        }

        [Fact]
        public void The_post_is_kept_for_its_own_club_and_season_only()
        {
            Assert.True(RecapFun.Receive("{\"club\":\"X\",\"season\":\"2026/27\",\"seen\":1,\"pairs\":[1,{\"a\":\"q\",\"b\":\"w\",\"n\":3}],\"moved\":{\"#1\":\"S\",\"2\":\"Z\"},\"film\":{\"sc\":[{\"k\":\"play\"}]}}"));
            var book = RecapFun.For("x", "2026/27");
            Assert.Single(book.Pairs); Assert.Equal('S', book.Moved["#1"]); Assert.Single(book.Moved); Assert.True(book.Seen); Assert.Null(book.Film);
            Assert.Null(RecapFun.For("x", "2025/26")); Assert.Null(RecapFun.For("y", "2026/27"));
            Assert.False(RecapFun.Receive("[")); Assert.False(RecapFun.Receive("{}"));
        }

        [Fact]
        public void A_film_can_always_be_made_from_the_games_of_the_season()
        {
            var film = RecapFilm.Of(Man("DCL"), null, 0x8b1e2d); Assert.NotNull(film);
            var ink = new CastInk(); for (float t = 0f; t <= film.End; t += .1f) { film.Draw(ink, t); Assert.NotEmpty(ink.Shapes); }
        }
    }
}
