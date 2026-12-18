using System;
using System.Linq;
using SeasonReview;
using Xunit;
using View = SeasonReview.RecapRcx.PlayerPage;

namespace SeasonReview.Tests
{
    public sealed class RcxPlayersTests
    {
        private static Strings Ko() => Strings.Parse("ko",
            "honour.scorer = 최다 득점\nhonour.creator = 최다 도움\nplayers.scorers = 득점 순위\nformat.decimal = .");

        [Fact]
        public void UsesExistingMvpDecisionReasonAndPublishedLeaders()
        {
            var d = new SeasonData { CompetitiveMatches = 51 };
            var winner = new PlayerSeason { Name = "윌", Appearances = 34, Goals = 8, Assists = 3, AverageRating = 7.48 };
            var regular = new PlayerSeason { Name = "샘", Appearances = 51, Goals = 7, Assists = 3, AverageRating = 7.48 };
            var reserve = new PlayerSeason { Name = "댄", Appearances = 33, AverageRating = 8.3 };
            d.Players.AddRange(new[] { regular, reserve, winner });
            d.PlayerOfTheSeason = SeasonDataBuilder.PickPlayerOfTheSeason(d.Squad.ToList(), d.CompetitiveMatches,
                out d.PlayerOfTheSeasonMinimum);
            const string reason = "최소 34경기 출전 · 평점 우선";
            var doc = new ReportDocument { Data = d };
            var honours = new PlayerHonours();
            honours.Titles.Add(new Headline("최다 득점", "윌", "8골", null));
            doc.Sections.Add(new ReportSection { Id = "awards" }
                .Add(new SeasonMvp { Name = winner.Name, Selection = reason }).Add(honours));
            doc.Sections.Add(new ReportSection { Id = "players" }
                .Add(new Subheading { Text = "득점 순위" })
                .Add(new Table { Headers = new string[7], Rows = { new[] { "윌", "", "", "", "8", "3", "7.48" } } }));
            var model = new RecapRcx(new PanelModel { Document = doc }, Ko());
            var view = model.Players;

            Assert.Same(view, model.Players);
            Assert.Equal(34, view.Minimum);
            Assert.Same(winner, view.Mvp);
            Assert.Equal(reason, view.AwardReason);
            Assert.Equal(new[] { "8골", "51경기" }, view.Leaders.Select(x => x.Value).ToArray());
            Assert.Same(winner, Assert.Single(Assert.Single(view.Top).Entries).Player);
            Assert.Same(reserve, view.Ordered(View.Metric.Rating, true, 0)[0]);
            Assert.Same(winner, view.Mvp);
        }

        [Fact]
        public void NeverInventsAnAwardOrAQuestionableAppearanceShare()
        {
            var d = new SeasonData { CompetitiveMatches = 30 };
            var signing = new PlayerSeason { Name = "윤", JoinedMidSeason = true, Appearances = 12, Goals = 3 };
            var rated = new PlayerSeason { Name = "이", Appearances = 10, AverageRating = 6.7 };
            d.Players.AddRange(new[] { signing, rated, new PlayerSeason { Name = "김", Appearances = 25, LoanedOut = true },
                new PlayerSeason { Name = "박" } });
            var view = new View(new ReportDocument { Data = d }, Ko());
            var sorted = view.Ordered(View.Metric.Rating, false, 0);
            Assert.Null(view.Mvp);
            Assert.Null(view.AwardReason);
            Assert.Equal(2, sorted.Count);
            Assert.Same(rated, sorted[0]);
            Assert.Same(sorted, view.Ordered(View.Metric.Rating, false, 0));
            Assert.Null(View.AppearanceShare(signing, 30));
            Assert.Null(View.AppearanceShare(rated, 9));
            Assert.Equal(33, View.AppearanceShare(rated, 30));
            Assert.Equal("0.25", View.PerGame(signing));
        }

        [Fact]
        public void OnlyLinksPublishedLeagueXgToOneEligiblePlayer()
        {
            var d = new SeasonData();
            var exact = new PlayerSeason { Name = "윌", Appearances = 6, Minutes = 450 };
            d.Players.AddRange(new[] { exact,
                new PlayerSeason { Name = "샘", Appearances = 6, Minutes = 449 },
                new PlayerSeason { Name = "이", Appearances = 8, Minutes = 600 },
                new PlayerSeason { Name = "이", Appearances = 9, Minutes = 700 } });
            var doc = new ReportDocument { Data = d };
            Assert.Empty(new View(doc, Ko()).Expected);
            var table = new Table();
            foreach (var name in new[] { "윌", "샘", "이" })
                table.Rows.Add(new[] { name, "xG", "0.58", "90 (FW 60명)" });
            doc.Sections.Add(new ReportSection { Id = "lab" }.Add(new Subheading { Key = "lab.league.title" })
                .Add(new Note { Text = "2029년 5월 기준 · 경기당" }).Add(table));
            var entry = Assert.Single(new View(doc, Ko()).Expected);
            Assert.Same(exact, entry.Key);
            Assert.Equal("0.58", entry.Value.Value);
            Assert.Equal("2029년 5월 기준", entry.Value.AsOf);
        }

        [Fact]
        public void AnUnavailableSquadKeepsDeduplicatedOfficialAwardsOnly()
        {
            var d = new SeasonData();
            d.Unavailable.Add("players");
            d.Players.Add(new PlayerSeason { Name = "샘", Appearances = 12 });
            for (int i = 0; i < 2; i++)
                d.Awards.Add(new SeasonAward { Name = "이달의 선수", Recipient = "샘", Date = new DateTime(2029, 4, 1) });
            var view = new View(new ReportDocument { Data = d }, Ko());
            Assert.Single(view.Official);
            Assert.Empty(view.Rows);
            Assert.Empty(view.Leaders);
        }
    }
}
