using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public class AwardArtworkTests
    {
        [Fact]
        public void DatedGameAwardsAreFilteredAndShownWithoutSupplementalDetails()
        {
            var raw = new GameRecord();
            var manager = new GameRecord();
            manager.Values["Name"] = "Manager Kim";
            raw.Lists[SeasonSpec.AwardManager] = new List<GameRecord> { manager };
            manager.Lists[AwardHistory.ListPrefix + "AwardHistory"] = new()
            {
                Entry("Month award", "2026-11-01"),
                Entry("Prior season", "2026-05-01"),
                Entry("Future award", "2027-06-15"),
                Entry("Second place", "2026-11-01", "2"),
            };
            manager.Lists[AwardHistory.ListPrefix + "PersonalAwards"] = new() { Entry("Month award", "2026-11-01") };
            var scheduledAward = new GameRecord { IsAwardDefinition = true };
            scheduledAward.Values["Name"] = "Scheduled award";
            scheduledAward.Values["AwardDate"] = "2027-05-01";
            manager.Lists[AwardHistory.ListPrefix + "Awards"] = new() { scheduledAward };
            var player = new GameRecord();
            player.Values["Name"] = "New Player";
            raw.Lists[SeasonSpec.Players] = new List<GameRecord> { player };
            player.Lists[AwardHistory.ListPrefix + "PersonAwards"] = new() { Entry("Previous team award", "2026-08-01") };
            var division = new GameRecord();
            var competitionAward = new GameRecord { IsAwardDefinition = true };
            competitionAward.Values["Name"] = "Coach of the Year";
            var winner = Entry(null, "2027-05-02");
            winner.Values["Winner.Name"] = "Manager Kim";
            competitionAward.Lists[AwardHistory.ListPrefix + "PastWinners"] = new() { winner };
            division.Lists[AwardHistory.ListPrefix + "Awards"] = new() { competitionAward };
            raw.Lists[SeasonSpec.AllStages] = new() { division };

            var data = new SeasonData { Club = "Example FC", Date = new DateTime(2027, 6, 1), Season = "2026/27" };
            data.Arrivals.Add(new TransferDeal { Player = "New Player", Date = new DateTime(2027, 1, 1) });
            data.Awards = AwardHistory.Read(raw, data);
            Assert.All(data.Awards, award => Assert.Equal("Manager Kim", award.Recipient));
            Assert.Equal(new[] { "Month award", "Coach of the Year" }, data.Awards.Select(award => award.Name));

            var strings = TestData.Load("ko");
            var report = ReportBuilder.Build(data, strings, _ => "", "test");
            var section = report.Sections.Single(s => s.Id == "awards");
            Assert.Contains(section.Blocks.OfType<Table>().SelectMany(t => t.Rows), r => r.Contains("Month award"));
            Assert.DoesNotContain(section.Blocks.OfType<Note>(), n => n.Text == strings.Get("details.noawards"));
        }

        [Fact]
        public void ATransparentPackTrophyIsUsedDirectlyOnTheCover()
        {
            var folder = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            try
            {
                var png = Convert.FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNgYAAAAAMAASsJTYQAAAAASUVORK5CYII=");
                var trophies = Directory.CreateDirectory(Path.Combine(folder, "graphics", "My Trophy Pack")).FullName;
                File.WriteAllBytes(Path.Combine(trophies, "league.png"), png);
                File.WriteAllText(Path.Combine(trophies, "config.xml"),
                    "<record from='league' to='graphics/pictures/comp/11/trophy'/>");
                var season = new SeasonData { Club = "Example FC", Division = "Premier League" };
                season.ConfirmedTitles.Add(season.Division);
                season.Artwork = ReportArtwork.Load(season, folder, message => throw new Exception(message),
                    new ArtworkFolders(new[] { folder }, null, null));
                var image = season.Artwork.Trophy(season.Division);
                Assert.Equal(png, image.Bytes);
                Assert.False(image.FeatherTrophyEdges);
                var doc = ReportBuilder.Build(season, TestData.English(), TestData.Money, "test");
                var html = HtmlRenderer.Render(doc);
                Assert.Contains("cup trophy-art\" aria-hidden=\"true\"", html);
                Assert.DoesNotContain("cup trophy-art trophy-photo\"", html);
            }
            finally { Directory.Delete(folder, true); }
        }

        [Fact]
        public void RatingBadgesFollowTheGamesPositiveAndNegativeFeedback()
        {
            var data = new SeasonData { Club = "Example FC", Season = "2026/27" };
            data.Board.Highlights.Add("Board highlight");
            data.Board.Criticism.Add("Board criticism");
            data.Supporters.Highlights.Add("Fans highlight");
            data.Supporters.Criticism.Add("Fans criticism");
            var strings = TestData.Load("ko");
            var report = ReportBuilder.Build(data, strings, _ => "", "test");
            var board = PanelModelBuilder.Build(report, strings).Tabs.Single(t => t.Id == "board");
            Assert.Equal(new[] { "Board highlight", "Fans highlight" },
                board.Rows.Where(r => r.Kind == PanelRowKind.PositiveBullet).Select(r => r.Text));
            Assert.Equal(new[] { "Board criticism", "Fans criticism" },
                board.Rows.Where(r => r.Kind == PanelRowKind.NegativeBullet).Select(r => r.Text));
            var html = HtmlRenderer.Render(report);
            Assert.Contains("positive-smile\" aria-hidden=\"true\">☺</span><span>Board highlight", html);
            Assert.Contains("negative-dot\" aria-hidden=\"true\"></span><span>Fans criticism", html);
        }

        [Fact]
        public void LocalTrophiesUseCompetitionMappingsAndSkipLogoMappings()
        {
            var folder = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            try
            {
                var logos = Directory.CreateDirectory(Path.Combine(folder, "graphics", "Logos")).FullName;
                var trophies = Directory.CreateDirectory(Path.Combine(folder, "graphics", "My Trophy Pack")).FullName;
                var custom = Directory.CreateDirectory(Path.Combine(folder, "graphics", "Other")).FullName;
                var season = new SeasonData { Club = "토트넘", Division = "Premier League" };
                season.CompetitionIds["Premier League"] = 99999; // pack can still find the known database ID
                season.CompetitionIds["FA Cup"] = 1301426;
                season.CompetitionIds["Carabao Cup"] = 1301427;
                season.CompetitionIds["Other cup"] = 472;
                var bundled = ReportArtwork.Load(season, folder, message => throw new Exception(message));
                var image1 = bundled.Trophy("FA Cup");
                var image2 = bundled.Trophy("Carabao Cup");
                File.WriteAllBytes(Path.Combine(logos, "11.jpg"), bundled.Trophy("Premier League").Bytes);
                File.WriteAllBytes(Path.Combine(logos, "large.jpg"), image2.Bytes);
                File.WriteAllBytes(Path.Combine(logos, "small.jpg"), image1.Bytes);
                File.WriteAllText(Path.Combine(logos, "config.xml"), """
                    <record>
                      <record from="11" to="graphics/pictures/comp/11/logo"/>
                      <record from="small" to="graphics/pictures/club/728/icon"/>
                      <record from="large" to="graphics/pictures/club/728/logo"/>
                    </record>
                    """);
                File.WriteAllBytes(Path.Combine(trophies, "trophy_11.jpg"), image1.Bytes);
                File.WriteAllText(Path.Combine(trophies, "config.xml"),
                    "<record from='trophy_11' to='graphics/pictures/comp/11'/>");
                File.WriteAllBytes(Path.Combine(custom, "named-cup.jpg"), image2.Bytes);
                File.WriteAllText(Path.Combine(custom, "config.xml"), """
                    <record><list id="maps">
                    <record from="../My Trophy Pack/trophy_11" to="graphics/pictures/trophy/472"/>
                    <record from="named-cup" to="graphics/pictures/trophy/1301426"/>
                    <record from="named-cup.jpg" to="graphics/pictures/comp/1301427/trophy"/>
                    </list></record>
                    """);

                Assert.Equal((uint)11, TrophyPack.KnownId("프리미어 리그", "프리미어 리그"));
                Assert.Equal((uint)1301426, TrophyPack.KnownId("FA 컵", "프리미어 리그"));
                Assert.Null(TrophyPack.KnownId("FA Cup", "Another league"));
                var pack = ReportArtwork.Load(season, folder, message => throw new Exception(message),
                    new ArtworkFolders(new[] { folder }, null, null));
                Assert.Equal(image1.Bytes, pack.Trophy("Premier League").Bytes);
                Assert.Equal(image2.Bytes, pack.Trophy("FA Cup").Bytes);
                Assert.Equal(image2.Bytes, pack.Trophy("Carabao Cup").Bytes);
                Assert.Equal(image2.Bytes, pack.Crest.Bytes);
                Assert.Null(pack.Trophy("Other cup"));
                Assert.Null(pack.Trophy("FA Cup").Credit);
            }
            finally { Directory.Delete(folder, true); }
        }

        [Fact]
        public void CoverShowsConfirmedTitlesWithoutTurningACupWinIntoATrophy()
        {
            var raw = TestData.Season(remaining: 1);
            var fixtures = raw.Items(SeasonSpec.Fixtures)[0].Items(SeasonSpec.Fixtures);
            var cup = TestData.Fixture("Confirmed Cup", TestData.Club, "Rival FC", 2, 0,
                new DateTime(2027, 5, 15), homeWon: true);
            cup.Values["IsCupFinal"] = "True";
            fixtures.Add(cup);
            var team = new GameRecord();
            var summary = new GameRecord();
            summary.Values["Competition.Name"] = "Honours Cup";
            summary.Values["DisplayString"] = "Winner";
            team.Lists[SeasonSpec.Honours] = new() { summary };
            raw.Lists[SeasonSpec.AwardTeam] = new() { team };

            var season = SeasonDataBuilder.Build(raw, _ => { });
            var strings = TestData.English();
            var report = ReportBuilder.Build(season, strings, TestData.Money, "test");
            var shelf = Assert.Single(report.Sections[0].Blocks.OfType<TrophyShelf>());
            Assert.Equal(new[] { "Confirmed Cup", "Honours Cup" }, shelf.Competitions.OrderBy(name => name));
            Assert.Contains(report.Sections.Single(s => s.Id == "league").Blocks.OfType<CompetitionCard>(), c => c.Winner && c.Name == "Confirmed Cup");
            Assert.DoesNotContain("hero-art", HtmlRenderer.Render(report));
        }

        [Fact]
        public void LeagueFateReferenceAndTheExactEditionOfCupHistoryPutTrophiesOnTheCover()
        {
            var raw = TestData.Season(remaining: 1);
            var leader = raw.Items(SeasonSpec.Stages).Single().Items(SeasonSpec.LeagueTable)
                .Single(row => SeasonDataBuilder.Text(row.Get("Team.Name")) == TestData.Club);
            leader.Values["TablePosition"] = "1";
            leader.Values["LeagueFate"] = "FM.UI.LeagueFateReference";
            leader.Values["LeagueFate.Name"] = "우승";
            var fixtures = raw.Items(SeasonSpec.Fixtures)[0].Items(SeasonSpec.Fixtures);
            var cup = fixtures.First(row => SeasonDataBuilder.Text(row.Get("Competition.Name")) == "Example Cup");
            var history = new GameRecord();
            history.Lists[SeasonSpec.CompetitionHistory] = new List<GameRecord>
            {
                Edition("2025/26", TestData.Club),
                Edition("2026/27", "Another Club"),
            };
            cup.Lists[SeasonSpec.CompetitionHistory] = new List<GameRecord> { history };
            var data = SeasonDataBuilder.Build(raw, _ => { });
            Assert.Contains(TestData.League, data.ConfirmedTitles);
            Assert.DoesNotContain("Example Cup", data.ConfirmedTitles);

            history.Items(SeasonSpec.CompetitionHistory)[1] = Edition("2027", TestData.Club);
            data = SeasonDataBuilder.Build(raw, _ => { });
            var strings = TestData.Load("ko");
            var document = ReportBuilder.Build(data, strings, TestData.Money, "test");
            var cover = Assert.Single(document.Sections[0].Blocks.OfType<TrophyShelf>());
            Assert.Contains("Example Cup", cover.Competitions);
            Assert.Equal("Example Cup · 우승", cover.Caption("Example Cup"));
            Assert.Contains(document.Sections.Single(s => s.Id == "league").Blocks.OfType<CompetitionCard>(),
                card => card.Name == "Example Cup" && card.Winner && card.Outcome == "우승");

            static GameRecord Edition(string year, string winner)
            {
                var edition = new GameRecord();
                edition.Values["Year"] = year;
                edition.Values["FirstPlaced.Team.Name"] = TestData.Link(winner);
                return edition;
            }
        }

        [Theory]
        [InlineData(0, true)]
        [InlineData(1, false)]
        public void FirstPlaceCountsWhenTheLeagueIsComplete(int remaining, bool won)
        {
            var raw = TestData.Season(remaining, new DateTime(2027, 6, 1));
            var table = raw.Items(SeasonSpec.Stages).Single().Items(SeasonSpec.LeagueTable);
            table[0].Values["TablePosition"] = "2";
            table[1].Values["TablePosition"] = "1";
            var season = SeasonDataBuilder.Build(raw, _ => { });
            Assert.Equal(won, season.ConfirmedTitles.Contains(TestData.League));
        }

        [Fact]
        public void PreparedFinalCoverCanShowCompletedLeagueTitleBeforeFreshRead()
        {
            var raw = TestData.Season(gameDate: new DateTime(2027, 5, 31));
            var table = raw.Items(SeasonSpec.Stages).Single().Items(SeasonSpec.LeagueTable);
            table[0].Values["TablePosition"] = "2";
            table[1].Values["TablePosition"] = "1";
            Assert.DoesNotContain(TestData.League, SeasonDataBuilder.Build(raw, _ => { }).ConfirmedTitles);

            var prepared = SeasonDataBuilder.Build(raw, _ => { }, preparingFinalReview: true);
            Assert.Contains(TestData.League, prepared.ConfirmedTitles);
            Assert.False(prepared.ReadyForFinalReview);
        }

        private static GameRecord Entry(string name, string date, string place = null)
        {
            var entry = new GameRecord();
            entry.Values["Award.Name"] = name;
            entry.Values["DateWon"] = date;
            entry.Values["Placement"] = place;
            return entry;
        }
    }
}
