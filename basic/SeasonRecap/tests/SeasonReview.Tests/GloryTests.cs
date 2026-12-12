using System;
using System.Collections.Generic;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>recap-glory-v1: stamps, the league game that decided the title, the season's rank in the career.</summary>
    public class GloryTests
    {
        private static List<MatchResult> Games(string results)
        {
            var start = new DateTime(2026, 8, 1);
            return results.Select((c, i) => new MatchResult
            {
                Date = start.AddDays(7 * i), Opponent = "T" + i, League = true, Home = i % 2 == 0,
                GoalsFor = c == 'W' ? 2 : c == 'D' ? 1 : 0, GoalsAgainst = c == 'L' ? 1 : c == 'D' ? 1 : 0,
            }).ToList();
        }

        private static List<(string Team, int? Position, LeagueRecord Record, int? Points)> Table(string club, int mine, int played, params int[] others)
        {
            var t = new List<(string, int?, LeagueRecord, int?)> { (club, 1, new LeagueRecord { Played = played }, mine) };
            t.AddRange(others.Select((p, i) => ("R" + i, (int?)(i + 2), new LeagueRecord { Played = played }, (int?)p)));
            return t;
        }

        [Fact]
        public void FinalTableFindsTheGameThatPutUsOutOfReach()
        {
            // 10 wins = 30 points after game 10; the best other team ended on 28 → decided in game 10, with 2 games left.
            var games = Games("WWWWWWWWWWLL");
            var table = Table("Us", 30, 12, 28, 20, 10);
            var d = ReportBuilder.LeagueDecider(games, table, "Us", complete: true);
            Assert.NotNull(d);
            Assert.Same(games[9], d.Value.Game);
            Assert.Equal(2, d.Value.Left);
        }

        [Fact]
        public void TitleNotOutOfReachGivesNoDecider()
        {
            var games = Games("WWWWWD");
            Assert.Null(ReportBuilder.LeagueDecider(games, Table("Us", 16, 6, 18, 3), "Us", complete: true));
            // Mid-season with 4 teams (6 rounds): rivals can still reach us.
            Assert.Null(ReportBuilder.LeagueDecider(games, Table("Us", 16, 6, 12, 3), "Us", complete: false));
        }

        [Fact]
        public void DeciderNeedsEveryGameAndTheSeasonOver()
        {
            // Mid-season there are no rival timelines → never a deciding game.
            var games = Games("WWWWW");
            var table = new List<(string Team, int? Position, LeagueRecord Record, int? Points)>
            {
                ("Us", 1, new LeagueRecord { Played = 5 }, 15), ("A", 2, new LeagueRecord { Played = 5 }, 3),
                ("B", 3, new LeagueRecord { Played = 5 }, 2), ("C", 4, new LeagueRecord { Played = 5 }, 1),
            };
            Assert.Null(ReportBuilder.LeagueDecider(games, table, "Us", complete: false));
            // A league game we never saw (table says 13 played) → no claim.
            Assert.Null(ReportBuilder.LeagueDecider(Games("WWWWWWWWWWLL"), Table("Us", 33, 13, 28, 20), "Us", complete: true));
            // Points deduction (games add up to 30, table says 27) → no claim.
            Assert.Null(ReportBuilder.LeagueDecider(Games("WWWWWWWWWWLL"), Table("Us", 27, 12, 26, 20), "Us", complete: true));
        }

        [Fact]
        public void EngravedYearsStackOldestFirstAndFold()
        {
            Assert.Equal(new[] { "2025/26", "2026/27" }, ReportBuilder.EngravedYears(new[] { "2026/27", "2025/26", "2026/27" }));
            var many = ReportBuilder.EngravedYears(Enumerable.Range(0, 8).Select(i => $"20{20 + i}/{21 + i}"), 6);
            Assert.Equal(6, many.Count);
            Assert.Equal("+3", many[0]);
            Assert.Equal("2027/28", many[^1]);
        }

        [Fact]
        public void StampsKeepTheStrongestThree()
        {
            var s = ReportBuilder.StampsFor(titles: 4, leagueTitle: true, complete: true, played: 46, lost: 0, points: 102,
                promoted: true, firstTrophy: true, records: 5);
            Assert.Equal(3, s.Count);
            Assert.Equal(new[] { "titles", "unbeaten", "promotion" }, s.Select(x => x.Id).ToArray());
            Assert.Equal("stamp.titles.many", s[0].Key);
            Assert.Equal("stamp.invincible", s[1].Key);
        }

        [Fact]
        public void OneDefeatMidSeasonReadsAsSoFar()
        {
            var s = ReportBuilder.StampsFor(0, false, complete: false, played: 34, lost: 1, points: 79, promoted: false, firstTrophy: false, records: 0);
            Assert.Single(s);
            Assert.Equal("stamp.onelost.now", s[0].Key);
            Assert.Equal(34, s[0].Count);
            Assert.Empty(ReportBuilder.StampsFor(0, false, false, 8, 0, 20, false, false, 2));
        }

        [Fact]
        public void SeasonRankUsesPointsPerGame()
        {
            Assert.Equal(1, ReportBuilder.SeasonRank(2.1, new[] { 1.8, 2.0 }));
            Assert.Equal(2, ReportBuilder.SeasonRank(1.9, new[] { 1.8, 2.0 }));
            Assert.Equal(1, ReportBuilder.SeasonRank(2.0, new[] { 2.0 }));   // a tie is not beaten
        }

        [Fact]
        public void CoverShowsGloryBlocksAndDropsRepeatedHashtags()
        {
            var strings = TestData.Load("ko");
            var data = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            data.SeasonComplete = true;
            data.ConfirmedTitles.Add(data.Division);
            data.CareerJournal.Add(new JournalEntry { Season = "2025/26", Club = data.Club, Titles = new List<string> { "Kupa" } });
            var doc = ReportBuilder.Build(data, strings, TestData.Money, "test");
            var cover = doc.Sections[0].Blocks;
            var stamps = cover.OfType<Keywords>().FirstOrDefault(k => k.Style == "stamp");
            Assert.NotNull(stamps);
            Assert.Contains(strings.Get("stamp.titles.league"), stamps.Items);
            var tags = cover.OfType<Keywords>().Where(k => k.Style == null).SelectMany(k => k.Items);
            Assert.DoesNotContain(strings.Get("keyword.champion"), tags);
            var teasers = doc.Sections.SelectMany(sec => sec.Blocks).OfType<CoverTeasers>().FirstOrDefault(t => t.Room != null);
            if (teasers != null) Assert.Equal(data.Season, teasers.RoomSeason);   // ④ this season's trophies marked NEW
        }

        [Fact]
        public void CareerShowsEngravedPlates()
        {
            var strings = TestData.Load("ko");
            var data = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            data.SeasonComplete = true;
            data.ConfirmedTitles.Add(data.Division);
            data.CareerJournal.Add(new JournalEntry { Season = "2024/25", Club = data.Club, Titles = new List<string> { data.Division } });
            data.CareerJournal.Add(new JournalEntry { Season = "2025/26", Club = data.Club, Titles = new List<string> { "Kupa" } });
            var doc = ReportBuilder.Build(data, strings, TestData.Money, "test");
            var blocks = doc.Sections.SelectMany(sec => sec.Blocks).ToList();
            int at = blocks.FindIndex(b => b is Subheading h && h.Key == "engrave.title");
            Assert.True(at >= 0);
            var facts = Assert.IsType<Facts>(blocks[at + 1]);
            var league = facts.Items.First();
            Assert.Equal(data.Division, league.Label);
            Assert.Contains(data.Season, league.Value);
            Assert.Contains(strings.Format("engrave.count", ("count", "2")), league.Value);   // repeat win → years stack
        }
    }
}
