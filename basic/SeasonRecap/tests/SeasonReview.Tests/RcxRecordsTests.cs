using System.Collections.Generic;
using System.Linq;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    public sealed class RcxRecordsTests
    {
        private static MatchResult Match(int gf, int ga, string name = "브래드포드") =>
            new() { League = true, Home = true, GoalsFor = gf, GoalsAgainst = ga, Opponent = name };

        private static RecapRcx.RecordView View(ReportDocument doc) =>
            new RecapRcx(new PanelModel { Document = doc }, null).Records;

        [Fact]
        public void LeagueSeriesUsesLastEqualRunAndKeepsOriginalRoundNumbers()
        {
            var games = new[] { Match(1, 0), Match(3, 1), Match(0, 1), Match(2, 0), Match(1, 0) };
            var data = new SeasonData
            {
                BiggestWin = games[1], LongestWinningRun = 2, LongestUnbeatenRun = 2,
                SeasonComplete = true, Home = new LeagueRecord { Played = 5, GoalsFor = 7, GoalsAgainst = 2 }
            };
            data.Matches.AddRange(games);
            var v = View(new ReportDocument { Data = data });
            Assert.True(v.Any);
            Assert.Equal(3, v.CleanSheets);
            Assert.Equal((4, 5, 2), (v.WinsRun.First, v.WinsRun.Last, v.WinsRun.Ties));
            Assert.Equal(2, v.BiggestRound);
            Assert.Equal(new[] { 2, 4, 1, 5 }, v.Wins.Select(w => w.Round).ToArray());
            Assert.Equal(new[] { "홈", "전반기", "후반기" }, v.Goals.Select(g => g.Label).ToArray());
            Assert.Equal(4, v.Goals[1].Scored);
            Assert.Equal(3, v.Goals[2].Scored);
        }

        [Theory]
        [InlineData(false)]
        [InlineData(true)]
        public void KnockoutWinCannotSelectALeagueRoundEvenWithIdenticalOpponentAndScore(bool playOff)
        {
            var league = Match(4, 0);
            var cup = Match(4, 0);
            cup.League = false;
            cup.PlayOff = playOff;
            var doc = new ReportDocument { Data = new SeasonData { BiggestWin = cup } };
            doc.Data.Matches.AddRange(new[] { cup, league });
            var v = View(doc);
            Assert.Same(cup, v.Biggest);
            Assert.Equal(0, v.BiggestRound);
            Assert.Equal(1, Assert.Single(v.Wins).Round);
            Assert.Equal("홈", Assert.Single(v.Goals).Label);
            doc.Data.Matches.Remove(league);
            Assert.True(View(doc).Any);
        }

        [Fact]
        public void FriendlyOrUnavailableCannotCreateARecordAndMissingStatsStayHidden()
        {
            var game = Match(9, 0);
            game.Friendly = true;
            var doc = new ReportDocument { Data = new SeasonData { BiggestWin = game } };
            doc.Data.Matches.Add(game);
            Assert.False(View(doc).Any);
            game.Friendly = false;
            doc.Data.Unavailable.Add("matches");
            Assert.False(View(doc).Any);
            Assert.False(View(null).Any);
        }

        [Fact]
        public void MilestonesRespectExistingReportKeysSavedSeasonsAndTone()
        {
            var data = new SeasonData();
            var doc = new ReportDocument { Data = data };
            var table = new Table();
            table.Rows.Add(new[] { "윌 스완", "50골", "달성" });
            table.Rows.Add(new[] { "잭 셰퍼드", "100경기", "3경기 남음" });
            table.Rows.Add(new[] { "미확인", "-", "?" });
            table.CellTones[(1, 2)] = "soon";
            doc.Sections.Add(new ReportSection { Id = "awards", JoinedTo = "players" }
                .Add(new Subheading { Key = "mile.title" }).Add(new Note()).Add(table)
                .Add(new Table { Rows = { new[] { "무관", "2", "3" } } }));
            Assert.Empty(View(doc).Marks);
            data.PastPlayers.Add(("2027/28", new List<PlayerSnapshot>()));
            data.Unavailable.Add("matches");
            var v = View(doc);
            Assert.True(v.Any);
            Assert.Equal(2, v.Seasons);
            Assert.Equal(2, v.Marks.Count);
            Assert.False(v.Marks[0].Near);
            Assert.True(v.Marks[1].Near);
            Assert.Equal("3경기 남음", v.Marks[1].State);
            Assert.Equal("50골", v.Marks[0].Goal);
        }

        [Fact]
        public void ClubRecordsUseVerifiedTriplesOnly()
        {
            var doc = new ReportDocument { Data = new SeasonData() };
            var t = new Table();
            t.Rows.Add(new[] { "역대 최다 득점", "선수", "75골" });
            t.Rows.Add(new[] { "보유자 누락", "-", "20골" });
            t.Rows.Add(new[] { "값 누락", "선수" });
            doc.Sections.Add(new ReportSection { Id = "awards" }
                .Add(new Subheading { Key = "details.clubrecords" }).Add(t));
            var v = View(doc);
            Assert.True(v.Any);
            Assert.Equal("75골", Assert.Single(v.Club).Value);
            Assert.Empty(v.Marks);
        }
    }
}
