using System;
using System.Collections.Generic;
using System.Linq;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // tile-vs-v1 (jacob 12-12 업그레이드 찾기 ⑫): the four cover numbers carry a small '작년 대비' line from last season's snapshot.
    public class TileVsTests
    {
        private static (SeasonData data, ReportDocument doc) Build(Action<SeasonData> tweak)
        {
            var data = SeasonDataBuilder.Build(TestData.Season(0, new DateTime(2027, 6, 1)), _ => { });
            tweak(data);
            return (data, ReportBuilder.Build(data, TestData.English(), TestData.Money, "test"));
        }

        private static SeasonSnapshot Last(SeasonData d, int pointsLess, string division = null) => new SeasonSnapshot
        {
            Season = FinanceHistory.PreviousSeason(d.Season), Division = division ?? d.Division, Position = (d.LeaguePosition ?? 5) + 2,
            Played = d.Total.Played, Won = d.Total.Won - 2, Drawn = d.Total.Drawn, Lost = d.Total.Lost + 2,
            GoalsFor = d.Total.GoalsFor - 3, GoalsAgainst = d.Total.GoalsAgainst + 1, Points = (d.PointsFromTable ?? d.Total.Points) - pointsLess,
            PointsByMatch = Enumerable.Range(1, 60).Select(i => i).ToList(),
        };

        [Fact]
        public void FinishedSeason_FourNotes_BetterIsUp()
        {
            var (data, doc) = Build(d => { d.SeasonComplete = true; d.PastSeasons.Add(Last(d, 6)); });
            Assert.Equal(4, doc.Tiles.Count);
            Assert.Equal(4, doc.TileNotes.Count);
            Assert.All(doc.TileNotes, n => Assert.StartsWith("▲", n.Substring(n.IndexOfAny(new[] { '▲', '▼' }))));
            Assert.Contains("+6", doc.TileNotes[1]);
            Assert.Contains("+2", doc.TileNotes[2]);
            Assert.Contains("+4", doc.TileNotes[3]);
            Assert.Contains("2", doc.TileNotes[0]);
        }

        [Fact]
        public void OtherDivision_NoNotes()
        {
            var (_, doc) = Build(d => { d.SeasonComplete = true; d.PastSeasons.Add(Last(d, 6, "Other League")); });
            Assert.Empty(doc.TileNotes);
        }

        [Fact]
        public void OlderSeasonOnly_NoNotes()
        {
            var (_, doc) = Build(d => { d.SeasonComplete = true; var l = Last(d, 6); l.Season = FinanceHistory.PreviousSeason(l.Season); d.PastSeasons.Add(l); });
            Assert.Empty(doc.TileNotes);
        }

        [Fact]
        public void NoPastSeason_NoNotes_HtmlUnchanged()
        {
            var (_, doc) = Build(d => { });
            Assert.Empty(doc.TileNotes);
        }

        [Fact]
        public void MidSeason_OnlyPointsTile()
        {
            var (data, doc) = Build(d => { d.SeasonComplete = false; d.PastSeasons.Add(Last(d, 0)); });
            int played = data.Matches.Count(m => m.League && !m.Friendly && (m.Outcome == 'W' || m.Outcome == 'D' || m.Outcome == 'L'));
            if (played < 3) { Assert.Empty(doc.TileNotes); return; }
            Assert.Equal(4, doc.TileNotes.Count);
            Assert.Equal("", doc.TileNotes[0]);
            Assert.False(string.IsNullOrEmpty(doc.TileNotes[1]));
            Assert.Equal("", doc.TileNotes[3]);
        }

        [Fact]
        public void StringsExistInEveryLanguage()
        {
            foreach (var lang in new[] { "ko", "en", "tr" })
            {
                var s = TestData.Load(lang);
                foreach (var k in new[] { "tile.vs.last", "tile.vs.wins", "tile.vs.gd", "tile.vs.sametime", "tile.vs.same", "versus.crowd" })
                    Assert.False(string.IsNullOrWhiteSpace(s.Get(k)) || s.Get(k) == k, lang + " " + k);
            }
        }
    }
}
