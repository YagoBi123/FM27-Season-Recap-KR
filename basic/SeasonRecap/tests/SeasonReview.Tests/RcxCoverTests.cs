using System;
using Xunit;

namespace SeasonReview.Tests
{
    public sealed class RcxCoverTests
    {
        private static RecapRcx View(SeasonData data) => new RecapRcx(new PanelModel
        {
            Document = new ReportDocument { Data = data }
        }, null);

        private static SeasonData Season() => new SeasonData
        {
            Club = "시티", ClubLongName = "시티 FC", Division = "챔피언십", LeaguePosition = 2,
            Season = "2028/29", Date = new DateTime(2029, 6, 1), SeasonComplete = true
        };

        [Fact]
        public void HeroUsesVerifiedTitleOrPromotionOnlyAfterFinalReview()
        {
            var data = Season();
            Assert.Equal("리그 2위", View(data).Cover.Hero);
            data.TeamZones[data.ClubLongName] = "up";
            Assert.Equal("승격 확정", View(data).Cover.Hero);
            data.LeaguePosition = 1;
            data.ConfirmedTitles.Add(data.Division);
            Assert.Equal("리그 우승", View(data).Cover.Hero);
            data.Date = new DateTime(2029, 5, 31);
            var waiting = View(data).Cover;
            Assert.Equal("결산 대기", waiting.SeasonStatus);
            Assert.Equal("리그 1위", waiting.Hero);
            data.SeasonComplete = false;
            Assert.Equal("중간 결산", View(data).Cover.SeasonStatus);
        }

        private static SeasonData FourGames()
        {
            var data = Season();
            data.Total = new LeagueRecord { Played = 4, Won = 2, Drawn = 1, Lost = 1, GoalsFor = 4, GoalsAgainst = 2 };
            data.PointsFromTable = 5;
            foreach (var (gf, ga) in new[] { (2, 0), (0, 1), (1, 1), (1, 0) })
                data.Matches.Add(new MatchResult
                {
                    League = true, GoalsFor = gf, GoalsAgainst = ga,
                    Date = new DateTime(2029, 4, 1).AddDays(data.Matches.Count)
                });
            return data;
        }

        [Fact]
        public void OfficialPointsDoNotAlterOnFieldSplitsOrUnbeatenRun()
        {
            var data = FourGames();
            data.Matches.Add(new MatchResult { League = false, GoalsAgainst = 1, Date = data.Date });
            var view = View(data);
            var cover = view.Cover;
            Assert.Same(cover, view.Cover);
            Assert.Equal(5, cover.Points);
            Assert.Equal(3, cover.FirstHalf.Points);
            Assert.Equal(4, cover.SecondHalf.Points);
            Assert.Equal(3, cover.Ending.Start);
            Assert.Equal(2, cover.Ending.Count);
            Assert.Equal(new[] { 1, 4 }, cover.Ending.PointsLine);
            Assert.Equal("마지막 2경기 무패", cover.Kicker);
        }

        [Fact]
        public void IncompleteSequencesHideDerivedGraphicsButKeepOfficialPoints()
        {
            var data = FourGames();
            data.Matches[0].Date = null;
            var cover = View(data).Cover;
            Assert.Null(cover.Ending);
            Assert.Null(cover.FirstHalf);
            Assert.Equal(5, cover.Points);
            data = FourGames();
            data.Total.GoalsFor++;
            Assert.Null(View(data).Cover.Ending);
            data = FourGames();
            data.Unavailable.Add("matches");
            Assert.Null(View(data).Cover.SecondHalf);
        }

        [Fact]
        public void AwardUsesExistingSelectionAndCreatorsBreakTiesByAppearances()
        {
            var data = Season();
            var winner = new PlayerSeason { Name = "박", Appearances = 32, Assists = 6, AverageRating = 7.45 };
            var creator = new PlayerSeason { Name = "김", Appearances = 21, Assists = 6, AverageRating = 7.68 };
            data.Players.Add(winner);
            data.Players.Add(creator);
            data.Players.Add(new PlayerSeason { Name = "최", LoanedOut = true, Appearances = 22, Assists = 12 });
            data.PlayerOfTheSeason = winner;
            data.PlayerOfTheSeasonMinimum = 25;
            var view = View(data).Cover;
            Assert.Same(winner, view.Mvp);
            Assert.Equal(new[] { creator, winner }, view.Creators);
            data.Unavailable.Add("players");
            var hidden = View(data).Cover;
            Assert.Null(hidden.Mvp);
            Assert.Empty(hidden.Creators);
        }
    }
}
