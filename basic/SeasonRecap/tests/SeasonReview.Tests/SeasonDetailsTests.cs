using System;
using System.IO;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public class SeasonDetailsTests
    {
        [Fact]
        public void DrawnTrophiesDecodeToUnityPixels()
        {
            // drawn-trophy-v1: the bundled museum photos are gone; a competition without a pack picture gets a drawn trophy of its kind.
            var season = new SeasonData { Division = "프리미어 리그" };
            season.Cups.Add(new CupRun { Competition = "FA 컵" });
            season.Cups.Add(new CupRun { Competition = "카라바오 컵" });
            var artwork = ReportArtwork.Load(season, Path.GetTempPath(), _ => { });
            foreach (var name in new[] { "프리미어 리그", "FA 컵", "카라바오 컵", "UEFA 유로파리그" })
            {
                Assert.Null(artwork.Trophy(name));
                var image = artwork.TrophyOrDrawn(name);
                Assert.Equal("image/png", image.Mime);
                Assert.Null(image.Credit);
                Assert.False(image.FeatherTrophyEdges);
                var photo = ArtworkPixels.Decode(image);
                Assert.True(photo.Height > photo.Width);
                Assert.Equal(photo.Width * photo.Height * 4, photo.Rgba.Length);
                Assert.Equal(0, photo.Rgba[3]);
                int column = photo.Width / 2, solid = 0;
                for (int y = 0; y < photo.Height; y++) if (photo.Rgba[(y * photo.Width + column) * 4 + 3] >= 200) solid++;
                Assert.True(solid > photo.Height / 3);
                var resized = ArtworkPixels.Decode(image, 96);
                Assert.Equal(0, resized.Rgba[3]);
            }
            Assert.Null(artwork.Trophy("Cup without a matching photo"));
            Assert.NotNull(artwork.TrophyOrDrawn("Cup without a matching photo"));
        }

        [Fact]
        public void MomCollectionSurnameFallbackTakesOnlyShortForms()
        {
            // Fable 614 M1: the game's player of the match can be an opponent, so only a one-word name or an initial that matches our
            // player's first name falls back to the surname
            var data = new SeasonData();
            data.Players.Add(new PlayerSeason { Name = "Giovanni Simeone", Appearances = 10 });
            data.Players.Add(new PlayerSeason { Name = "Callum Wilson", Appearances = 10 });
            foreach (var p in new[] { "G. Simeone", "Simeone", "Harry Wilson", "H. Wilson", "Callum Wílson" })
                data.Matches.Add(new MatchResult { Opponent = "X", Potm = p });
            var md = MarkdownRenderer.Render(ReportBuilder.Build(data, TestData.English(), TestData.Money, "test"));
            Assert.Contains("Player of the Match collection", md);
            var lines = md.Split('\n');
            Assert.Contains(lines, l => l.Contains("Simeone") && l.Contains("2× Player of the Match"));
            Assert.Contains(lines, l => l.Contains("Wilson") && l.Contains("1× Player of the Match"));
        }

        [Fact]
        public void FinanceSignsReachThePanelAndHtmlFromNumericChanges()
        {
            var data = new SeasonData
            {
                BalanceStart = -2_000_000, BalanceEnd = 2_000_000,
                Income = 9_000_000, PreviousIncome = 6_000_000,
                Expenditure = 4_000_000, PreviousExpenditure = 5_000_000,
                ProjectedProfit = 0,
            };
            data.IncomeBreakdown.Add(("TV", 9_000_000, null));
            data.ExpenditureBreakdown.Add(("Travel", 4_000_000, null));
            data.PreviousIncomeByCategory = new() { ["TV"] = 6_000_000 };
            data.PreviousExpenditureByCategory = new() { ["Travel"] = 2_000_000 };
            var strings = TestData.English();
            var doc = ReportBuilder.Build(data, strings, TestData.Money, "test");
            var tab = PanelModelBuilder.Build(doc, strings).Section("finances");
            Assert.Contains(tab.Rows, row => row.Cells.Last() == "+£4M" && row.ValueSign == AmountSign.Positive);
            Assert.Contains(tab.Rows, row => row.Cells.Last() == "-£1M" && row.ValueSign == AmountSign.Negative);
            Assert.Contains(tab.Rows, row => row.Cells.Last() == "£0M" && row.ValueSign == AmountSign.None);
            Assert.Contains(tab.Rows, row => row.Text == "Travel" && row.Cells.Last() == "-£2M" && row.ValueSign == AmountSign.Negative);
            Assert.Contains(tab.Rows, row => row.Text == "TV" && row.Cells.Last() == "+£3M" && row.ValueSign == AmountSign.Positive);
            var html = HtmlRenderer.Render(doc);
            Assert.Contains("<dd class=\"gain\">+&#163;4M", html);
            Assert.Contains("<dd class=\"cost\">-&#163;1M", html);
            Assert.Contains("<dd>&#163;0M</dd>", html);
            Assert.Contains("<td class=\"num cost\"><div class=\"effect\">", html);
            Assert.Contains("<color=#FDA29B><b>-£1M</b></color>",
                PanelText.PositionedRow(new[] { "Change", "-£1M" }, new[] { 50f, 50f }, 80, valueSign: AmountSign.Negative));
        }

        [Fact]
        public void AwardsPageIncludesSeasonLeadersWithoutSupplementalAwards()
        {
            var data = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            var strings = TestData.English();
            var doc = ReportBuilder.Build(data, strings, TestData.Money, "test");
            var tab = PanelModelBuilder.Build(doc, strings).Section("awards");
            Assert.Contains(tab.Rows, r => r.Kind == PanelRowKind.Note && r.Text == strings.Get("details.noawards"));
            Assert.Contains(tab.Blocks, b => b.Source is Subheading { Key: "details.seasonleaders" });
            Assert.Contains(tab.Rows, r => r.Kind == PanelRowKind.TableRow && r.Text == strings.Get("details.goals"));
            Assert.Equal(PanelRowKind.Mvp, tab.Rows[0].Kind);
            Assert.Equal(strings.Get("players.pots"), tab.Rows[0].Mvp.Title);
            Assert.Equal(data.PlayerOfTheSeason.Name, tab.Rows[0].Mvp.Name);
        }

        [Fact]
        public void ArtworkUsesLocalImagesAndRejectsPathsOutsideTheArtworkFolder()
        {
            string folder = Path.Combine(Path.GetTempPath(), "season-art-" + Guid.NewGuid());
            Directory.CreateDirectory(Path.Combine(folder, "artwork"));
            try
            {
                var season = new SeasonData { Division = "Premier League" };
                var photo = ReportArtwork.DrawnTrophy("Premier League", null);
                File.WriteAllBytes(Path.Combine(folder, "artwork", "club.jpg"), photo.Bytes);
                season.Details = new SeasonDetails
                {
                    Artwork = new ArtworkSettings { Crest = "club.jpg", Kit = "../club.jpg" },
                };
                string warning = null;
                var artwork = ReportArtwork.Load(season, folder, message => warning = message);
                Assert.NotNull(warning);
                Assert.Equal("image/png", artwork.Crest.Mime);
                Assert.Null(artwork.Kit);
                Assert.Null(artwork.Trophy("Example Cup"));
            }
            finally { Directory.Delete(folder, recursive: true); }
        }

        [Fact]
        public void LocalDetailsUseTheMatchingCareerAndKeepThePanelReadOnly()
        {
            string folder = Path.Combine(Path.GetTempPath(), "season-details-" + Guid.NewGuid());
            Directory.CreateDirectory(folder);
            try
            {
                var data = SeasonDataBuilder.Build(TestData.Season(), _ => { });
                File.WriteAllText(Path.Combine(folder, SeasonDetailsFile.Name), """
                    [
                      { "Club": "Kartal SK", "Season": "2026/27", "Awards": [{ "Name": "General record" }] },
                      { "Club": "Kartal SK FC", "Season": "2026/27", "Career": "Test career (3 saves)",
                        "Competitions": [{ "Name": "Example Cup", "WonTitle": true }],
                        "Awards": [{ "Name": "Fans' award", "Recipient": "Striker One" }] },
                      { "Club": "Kartal SK", "Season": "2027/28", "Career": "Test career",
                        "Awards": [{ "Name": "Next season award" }] }
                    ]
                    """);
                using (DiskWrites.Forbid("test panel"))
                    SeasonDetailsFile.ReadInto(data, folder, message => throw new Exception(message));
                var strings = TestData.English();
                var doc = ReportBuilder.Build(data, strings, TestData.Money, "test");
                var html = HtmlRenderer.Render(doc);
                var panel = PanelModelBuilder.Build(doc, strings);
                Assert.Contains("Fans&#39; award", html);
                Assert.DoesNotContain("General record", html);
                Assert.DoesNotContain("Next season award", html);
                Assert.Contains(panel.Tabs[0].Rows, row => row.Kind == PanelRowKind.Trophy &&
                    row.Text == "Example Cup · " + strings.Get("details.winner"));
                Assert.Equal(3, data.Standings.Count);
                Assert.Single(Directory.GetFiles(folder));

                File.WriteAllText(Path.Combine(folder, SeasonDetailsFile.Name), "[{broken");
                data = SeasonDataBuilder.Build(TestData.Season(), _ => { });
                string warning = null;
                SeasonDetailsFile.ReadInto(data, folder, message => warning = message);
                Assert.NotNull(warning);
                Assert.Null(data.Details);
            }
            finally { Directory.Delete(folder, recursive: true); }
        }

        [Fact]
        public void CompletedFinanceSnapshotComparesSameCategoriesInNextSeason()
        {
            string folder = Path.Combine(Path.GetTempPath(), "season-finances-" + Guid.NewGuid());
            try
            {
                var data = SeasonDataBuilder.Build(TestData.Season(), _ => { });
                data.IncomeBreakdown.Add(("TV", 10_000_000, null));
                data.ExpenditureBreakdown.Add(("Wages", -12_000_000, null));
                FinanceHistory.SaveCompleted(data, folder, message => throw new Exception(message));
                var next = SeasonDataBuilder.Build(TestData.Season(), _ => { });
                next.Season = "2027/28";
                next.IncomeBreakdown.Add(("TV", 15_000_000, null));
                next.ExpenditureBreakdown.Add(("Wages", -11_000_000, null));
                next.ExpenditureBreakdown.Add(("Operations", -6_000_000, null)); // no comparable value
                FinanceHistory.ReadPrevious(next, folder, message => throw new Exception(message));
                var report = ReportBuilder.Build(next, TestData.English(), TestData.Money, "test");
                var changes = report.Sections.Single(s => s.Id == "finances").Blocks.OfType<Table>().Last();   // coffer-v1: the month table comes first; the drivers table is last
                Assert.Collection(changes.Rows,
                    row => Assert.Equal(new[] { "TV", "£10M", "£15M", "+£5M" }, row),
                    row => Assert.Equal(new[] { "Wages", "£12M", "£11M", "+£1M" }, row));

                next.Club = "Other club";
                next.PreviousIncomeByCategory = null;
                FinanceHistory.ReadPrevious(next, folder, message => throw new Exception(message));
                Assert.Null(next.PreviousIncomeByCategory);
            }
            finally { if (Directory.Exists(folder)) Directory.Delete(folder, recursive: true); }
        }

        [Fact]
        public void MainShapesWithAndWithoutTheBallComeFromFmsCount()
        {
            // rc-shape-v1: FM's 사용한 포메이션 rows → the most-used shape each way, with its share of the minutes
            var r = TestData.Season();
            GameRecord Row(string f, string pct, string min) { var g = new GameRecord(); g.Values["FormationType"] = f; g.Values["FormationUsedPercentage"] = pct; g.Values["FormationUsedMinutes"] = min; return g; }
            var holder = new GameRecord();
            holder.Lists[SeasonSpec.ShapeIp] = new System.Collections.Generic.List<GameRecord> { Row("4-2-3-1", "20%", "300"), Row("3-2-5", "62%", "930"), Row("junk", "18%", "999") };
            holder.Lists[SeasonSpec.ShapeOop] = new System.Collections.Generic.List<GameRecord> { Row("4-4-2", "71", "1060") };
            r.Lists[SeasonSpec.ShapeUse] = new System.Collections.Generic.List<GameRecord> { holder };
            var data = SeasonDataBuilder.Build(r, _ => { });
            Assert.Equal("3-2-5", data.ShapeInPossession?.Shape);
            Assert.Equal(62, data.ShapeInPossession?.Share);
            Assert.Equal("4-4-2", data.ShapeOutOfPossession?.Shape);
            data.Details = new SeasonDetails { Lineup = new TacticalLineup { Formation = "4-2-3-1", Players = Enumerable.Range(0, 11).Select(i => new LineupPlayer { Name = $"P{i}", Line = i == 0 ? 0 : 1 + i % 3 }).ToList() } };
            var md = MarkdownRenderer.Render(ReportBuilder.Build(data, TestData.English(), TestData.Money, "test"));
            Assert.Contains("Main shape in possession", md);
            Assert.Contains("3-2-5 (62% of minutes)", md);
            Assert.Contains("4-4-2 (71% of minutes)", md);
            // FM gives nothing → no line, and the season isn't marked as missing data
            var none = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            Assert.Null(none.ShapeInPossession);
            Assert.DoesNotContain("shapes", none.Unavailable);
        }

        [Fact]
        public void PitchRequiresElevenUniquePlayersAndOneGoalkeeper()
        {
            var data = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            var lineup = new TacticalLineup
            {
                Formation = "4-3-3",
                Players = Enumerable.Range(0, 11).Select(i => new LineupPlayer
                    { Name = $"Player {i}", Line = i == 0 ? 0 : 1 + i % 3, Rating = 6.5 + i / 20d }).ToList(),
            };
            data.Details = new SeasonDetails { Lineup = lineup };
            var strings = TestData.English();
            ReportDocument Report() => ReportBuilder.Build(data, strings, TestData.Money, "test");
            var html = HtmlRenderer.Render(Report());
            Assert.Contains("class=\"pitch-field\"", html);
            var tab = PanelModelBuilder.Build(Report(), strings).Section("lineup");
            var pitchPlayers = tab.Rows.Where(r => r.Kind == PanelRowKind.PitchLine).SelectMany(r => r.PitchPlayers).ToArray();
            Assert.Equal(11, pitchPlayers.Length);
            Assert.All(pitchPlayers, player => Assert.Contains($"<span class=\"pitch-rating\">{player.Rating}</span>", html));
            Assert.Equal(11, html.Split("<span class=\"pitch-rating\">", StringSplitOptions.None).Length - 1);
            lineup.Players[1].Rating = null;
            Assert.Contains("<span class=\"pitch-rating\">-</span>", HtmlRenderer.Render(Report()));
            lineup.Players[1].Line = 0;
            Assert.DoesNotContain("class=\"pitch-field\"", HtmlRenderer.Render(Report()));
            Assert.Contains("Player 1", MarkdownRenderer.Render(Report()));
        }
    }
}
