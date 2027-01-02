using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public class MatchLineupTests
    {
        private static readonly uint[] StoredPositions =
            { 0x1, 0x8, 0x100010, 0x200010, 0x4, 0x100080, 0x200080, 0x1000, 0x2000, 0x800, 0x4000 };

        // form-all-v1 (jacob 12-23): the name to show, while Formation keeps FM's own count of lines.
        [Theory]
        [InlineData("4-1-1-3-1", "DL DCL DCR DR DMCL MCR AML AMC AMR STC", "4-2-3-1")]
        [InlineData("4-1-2-2-1", "DL DCL DCR DR DMC MCL MCR AML AMR STC", "4-3-3")]
        [InlineData("4-1-4-1", "DL DCL DCR DR DMC ML MCL MCR MR STC", "4-1-4-1")]
        [InlineData("4-1-2-1-2", "DL DCL DCR DR DMC MCL MCR AMC STCL STCR", "4-1-2-1-2")]
        [InlineData("4-4-2", "DL DCL DCR DR ML MCL MCR MR STCL STCR", "4-4-2")]
        [InlineData("3-2-3-2", "DCL DC DCR WBL WBR MCL MC MCR STCL STCR", "5-3-2")]   // form-one-v1: as FM names it
        [InlineData("5-3-2", "DCL DC DCR WBL WBR MCL MC MCR STCL STCR", "5-3-2")]
        [InlineData("4-2-3-1 DM Wide", "DL DCL DCR DR DMCL DMCR AML AMC AMR STC", "4-2-3-1 DM Wide")]
        public void Shown_formation_uses_the_common_name(string raw, string codes, string expected)
        {
            static int Line(string c) => c.StartsWith("WB") || c.StartsWith("DM") ? 2 : c.StartsWith("AM") ? 4 : c.StartsWith("ST") ? 5 : c.StartsWith("M") ? 3 : 1;
            var lineup = new TacticalLineup { Formation = raw, Players = new List<LineupPlayer> { new() { Name = "K", Position = "GK", Line = 0 } } };
            lineup.Players.AddRange(codes.Split(' ').Select(c => new LineupPlayer { Name = c, Position = c, Line = Line(c) }));
            Assert.Equal(expected, lineup.ShownFormation);
            Assert.Equal(raw, lineup.Formation);
        }

        // form-pc-v1 (PC 12-23, Birmingham): Laird had more starts at left back than at right back and the best rating, so he took DL
        // and Lund, a left back only, stood at right back.
        [Theory]
        [InlineData(9, 8, "D/WB (R)")]
        [InlineData(9, 0, "D (RL), WB (R)")]
        [InlineData(0, 17, "D (R)")]
        public void BestElevenPutsAFullBackWhoPlaysBothSidesWhereTheOtherCannot(int left, int right, string natural)
        {
            string[] codes = { "GK", "DL", "DCL", "DCR", "DR", "DMCL", "DMCR", "AML", "AMC", "AMR", "STC" };
            int[] lines = { 0, 1, 1, 1, 1, 2, 2, 4, 4, 4, 5 };
            int[] sides = { 0, -2, -1, 1, 2, -1, 1, -2, 0, 2, 0 };
            var data = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            data.Players.Clear();
            for (int i = 0; i < 11; i++)
                data.Players.Add(new PlayerSeason { Name = "P" + codes[i], PersonId = (uint)(500 + i), Appearances = 33, Starts = 33, AverageRating = 6.98,
                    Position = codes[i], PositionLine = lines[i], LineupStarts = 33, SlotStarts = new Dictionary<string, int> { [codes[i]] = 33 } });
            var swing = data.Players[4];
            swing.AverageRating = 7.36;
            swing.Appearances = swing.Starts.Value - 15;
            swing.Position = left > right ? "DL" : "DR";
            swing.Positions = natural;
            swing.LineupStarts = left + right;
            swing.SlotStarts = new Dictionary<string, int> { ["DL"] = left, ["DR"] = right }.Where(x => x.Value > 0).ToDictionary(x => x.Key, x => x.Value);
            data.Players[1].Positions = "D/WB (L)";
            data.MatchLineup = new TacticalLineup { Formation = "4-2-3-1", MatchesWithLineup = 40, MatchesInFormation = 30,
                Players = codes.Select((c, i) => new LineupPlayer { Name = "P" + c, Position = c, Line = lines[i], IndexAcrossPitch = sides[i], Starts = 33 }).ToList() };
            var pitch = ReportBuilder.Build(data, TestData.English(), TestData.Money, "test").Sections.SelectMany(s => s.Blocks).OfType<Pitch>().First();
            var back = pitch.Lines.Single(l => l.Any(p => p.Position == "DCL")).OrderBy(p => p.X).ToArray();
            Assert.Equal(new[] { "PDL", "PDCL", "PDCR", "PDR" }, back.Select(p => p.Name));
            Assert.Equal(new[] { "DL", "DCL", "DCR", "DR" }, back.Select(p => p.Position));
        }

        [Fact]
        public void BestElevenUsesTheMostFrequentCompetitiveStartingShapeAndSelectsEachPlayerOnce()
        {
            var raw = TestData.Season();
            var fixtures = raw.Items(SeasonSpec.Fixtures)[0].Items(SeasonSpec.Fixtures);
            string[] shape = { "GK", "D(L)", "DCL", "DCR", "D(R)", "DMCL", "DMCR", "AML", "AMC", "AMR", "STC" };
            string[] other = { "GK", "DL", "DCL", "DCR", "DR", "MCL", "MCR", "ML", "MR", "STCL", "STCR" };
            Use(fixtures[1], shape);
            Use(fixtures[2], shape, switchMidfield: true);
            Use(fixtures[3], shape);
            Use(fixtures[4], other);
            Use(fixtures[0], other); // friendly
            var lineup = SeasonDataBuilder.Build(raw, _ => { }).MatchLineup;
            Assert.True(lineup.HasCompletePitch);
            Assert.Equal("4-2-3-1", lineup.Formation);
            Assert.Equal(3, lineup.MatchesInFormation);
            Assert.Equal(4, lineup.MatchesWithLineup);
            Assert.Equal(11, lineup.Players.Select(p => p.PersonId).Distinct().Count());
            Assert.Contains(lineup.Players, p => p.Name == "Starter 5" && p.Position == "DMCL");
            Assert.Contains(lineup.Players, p => p.Name == "Starter 6" && p.Position == "DMCR");
        }

        [Fact]
        public void ArchivedTacticsUsesKickoffSlotsAndExcludesSubstitutesDuringTheSeason()
        {
            var raw = TestData.Season(remaining: 1);
            var fixtures = raw.Items(SeasonSpec.Fixtures)[0].Items(SeasonSpec.Fixtures);
            foreach (var fixture in fixtures.Take(3))
            {
                var rows = ArchivedRows();
                rows.Insert(2, ArchivedPlayer(11, 0x4000, "9", replaced: true));
                rows.Insert(5, ArchivedPlayer(12, 0x800, "13"));
                rows.Reverse();
                fixture.Lists[MatchLineups.ArchivedTactics] = rows;
            }

            var data = SeasonDataBuilder.Build(raw, _ => { });
            var lineup = data.MatchLineup;
            Assert.True(lineup.HasCompletePitch);
            Assert.Equal("4-2-3-1", lineup.Formation);
            Assert.Equal(2, lineup.MatchesWithLineup);
            Assert.Equal(2, data.FixturesWithArchivedTactics);
            Assert.Equal(26, data.ArchivedPositionRows);
            Assert.DoesNotContain(lineup.Players, p => p.PersonId is 111 or 112);
            Assert.Contains(lineup.Players, p => p.Position == "DCR" && p.PersonId == 103);
            Assert.Contains(lineup.Players, p => p.Position == "DMCL" && p.PersonId == 105);
        }

        [Fact]
        public void FixtureLineupCanIdentifyStartersWhenTheArchivedRowsHaveNoIndices()
        {
            var raw = TestData.Season();
            var fixture = raw.Items(SeasonSpec.Fixtures)[0].Items(SeasonSpec.Fixtures)[1];
            var archived = ArchivedRows(withIndices: false);
            fixture.Lists[MatchLineups.FixtureLineup] = archived
                .Select((_, index) => ArchivedPlayer(index, null, null)).ToList();
            archived.Insert(2, ArchivedPlayer(11, 0x4000, null));
            fixture.Lists[MatchLineups.ArchivedTactics] = archived;
            var lineup = SeasonDataBuilder.Build(raw, _ => { }).MatchLineup;
            Assert.True(lineup.HasCompletePitch);
            Assert.Equal(1, lineup.MatchesWithLineup);
            Assert.DoesNotContain(lineup.Players, p => p.PersonId == 111);

            archived.Single(row => row.Get(MatchLineups.PersonId) == "110").Values["Position.Value"] = "0x4100";
            Assert.Null(SeasonDataBuilder.Build(raw, _ => { }).MatchLineup);
        }

        [Theory]
        [InlineData(84, true)]
        [InlineData(85, false)]
        public void PremierLeagueTrophyAppearsOnceEveryOpponentIsOutOfReach(int secondPoints, bool won)
        {
            var raw = TestData.Season(remaining: 1);
            raw.Values[SeasonSpec.Division + ".Name"] = "Premier League";
            var stage = raw.Items(SeasonSpec.Stages).Single();
            var table = stage.Items(SeasonSpec.LeagueTable);
            table.Clear();
            for (int i = 0; i < 20; i++)
            {
                var row = new GameRecord();
                row.Values["Team.Name"] = i == 0 ? TestData.Club : "Rival " + i;
                row.Values["LeagueGamesPlayed"] = "37";
                row.Values["TablePosition"] = (i + 1).ToString();
                row.Values["LeaguePoints"] = (i == 0 ? 88 : secondPoints - i + 1).ToString();
                table.Add(row);
            }
            foreach (var fixture in raw.Items(SeasonSpec.Fixtures)[0].Items(SeasonSpec.Fixtures))
                if (fixture.Get("Competition.Name") == TestData.Link(TestData.League))
                    fixture.Values["Competition.Name"] = "Premier League";
            var data = SeasonDataBuilder.Build(raw, _ => { });
            Assert.Equal(1, data.LeagueFixturesRemaining);
            Assert.Equal(won, data.ConfirmedTitles.Contains("Premier League"));
        }

        [Fact]
        public void FacepackPortraitsReachTheLineupTransfersAndMvpCards()
        {
            var folder = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
            try
            {
                var faces = Directory.CreateDirectory(Path.Combine(folder, "graphics", "Faces", "Portraits")).FullName;
                var logos = Directory.CreateDirectory(Path.Combine(folder, "graphics", "Logos")).FullName;
                var season = new SeasonData { Club = TestData.Club, Division = "Premier League" };
                var photo = ReportArtwork.DrawnTrophy("Premier League", null).Bytes;
                File.WriteAllBytes(Path.Combine(faces, "starter.jpg"), photo);
                File.WriteAllBytes(Path.Combine(faces, "arrival.jpg"), photo);
                File.WriteAllBytes(Path.Combine(faces, "mvp.jpg"), photo);
                File.WriteAllBytes(Path.Combine(logos, "rival.jpg"), photo);
                File.WriteAllText(Path.Combine(faces, "config.xml"), """
                    <record>
                      <record from="starter" to="graphics/pictures/person/101/portrait"/>
                      <record from="arrival" to="graphics/pictures/person/r-2002234567/portrait"/>
                      <record from="mvp" to="graphics/pictures/person/202/portrait"/>
                    </record>
                    """);
                File.WriteAllText(Path.Combine(logos, "config.xml"),
                    "<record from='rival' to='graphics/pictures/club/501/logo'/>");
                season.Players.Add(new PlayerSeason { Name = "Starter", PersonId = 101, Starts = 12, Appearances = 12, Minutes = 1080 });
                season.PlayerOfTheSeason = new PlayerSeason
                    { Name = "Cup Player", PersonId = 202, Appearances = 10, AverageRating = 7.8, Goals = 4, Assists = 3 };
                season.Arrivals.Add(new TransferDeal { Player = "Arrival", PersonId = 2002234567, OtherClub = "Rival", OtherClubId = 501 });
                season.Artwork = ReportArtwork.Load(season, folder, _ => { }, new ArtworkFolders(new[] { folder }, null, null));
                var strings = TestData.English();
                var report = ReportBuilder.Build(season, strings, TestData.Money, "test");
                var panel = PanelModelBuilder.Build(report, strings);
                var starter = panel.Section("lineup").Rows.Single(row => row.Kind == PanelRowKind.TableRow);
                var arrival = panel.Section("transfers").Rows.First(row => row.Kind == PanelRowKind.TableRow && !row.Highlight);   // xbook-v1: window band rows first; date | player | club
                Assert.NotNull(starter.CellArtwork[0]);
                Assert.NotNull(arrival.CellArtwork[1]);
                Assert.NotNull(arrival.CellArtwork[2]);
                foreach (var tab in panel.Tabs.Where(tab => tab.Id is "awards"))   // recap-join-v1: the MVP card is on the awards page only
                {
                    var mvp = tab.Rows[0].Mvp;
                    Assert.NotNull(mvp);
                    Assert.Equal("Cup Player", mvp.Name);
                    Assert.Same(season.Artwork.Face(202), mvp.Portrait);
                    Assert.Equal(new[] { "7.80", "10", "4", "3" }, mvp.Stats.Items.Select(stat => stat.Value));
                }
                var html = HtmlRenderer.Render(report);
                Assert.Contains("illustrated-cell", html);
                Assert.Equal(1, html.Substring(html.IndexOf("<main class=\"wrap\">", StringComparison.Ordinal)).Split(" mvp-portrait\"", StringSplitOptions.None).Length - 1);   // recap-join-v1: once in the full report (rc3: the 7-tab summary above it reuses the card)
            }
            finally { Directory.Delete(folder, true); }
        }

        private static void Use(GameRecord fixture, string[] shape, bool switchMidfield = false)
        {
            fixture.Lists[MatchLineups.Starting + "Match"] = shape.Select((position, index) =>
            {
                int player = switchMidfield && index is 5 or 6 ? 11 - index : index;
                var row = new GameRecord();
                row.Values["Person.Name"] = "Starter " + player;
                row.Values[MatchLineups.PersonId] = (100 + player).ToString();
                row.Values["Position"] = position;
                return row;
            }).ToList();
        }

        private static List<GameRecord> ArchivedRows(bool withIndices = true) => StoredPositions
            .Select((position, index) => ArchivedPlayer(index, position, withIndices ? index.ToString() : null)).ToList();

        private static GameRecord ArchivedPlayer(int index, uint? mask, string selectionIndex, bool replaced = false)
        {
            var row = new GameRecord();
            row.Values["Player.Name"] = "Starter " + index;
            row.Values[MatchLineups.PersonId] = (100 + index).ToString();
            row.Values["TeamSelectionIndex"] = selectionIndex;
            row.Values["MatchWasSubbedOn"] = replaced.ToString();
            if (mask is uint position)
            {
                if (index % 2 == 0) row.Values["Position.Value"] = "0x" + position.ToString("X");
                else row.Values["Position"] = position.ToString();
            }
            return row;
        }
    }
}
