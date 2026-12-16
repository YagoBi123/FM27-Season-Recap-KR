using System;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public class RecapNavigationTests
    {
        [Theory]
        [InlineData(0)]
        [InlineData(8)]
        public void JoinedPagesSplitWithoutLosingRows(int remaining)
        {
            var s = TestData.English();
            var doc = ReportBuilder.Build(SeasonDataBuilder.Build(
                TestData.Season(remaining, new DateTime(2027, 6, 1)), _ => { }), s, TestData.Money, "test");
            var old = PanelModelBuilder.Build(doc, s);
            var model = RecapNavigation.Project(old, s);
            Assert.Same(model, RecapNavigation.Project(model, s));
            Assert.Same(doc, model.Document);
            Assert.Equal("summary", old.Tabs[0].Id);
            Assert.Equal("overview", model.Tabs[0].Id);
            Assert.InRange(model.Tabs.Count, 1, 10);
            var groups = model.Tabs.Select(p => p.Group).ToArray();
            Assert.Equal(groups.Distinct().OrderBy(i => i), groups);
            var visible = model.Tabs.SelectMany(p => p.Rows).ToList();
            foreach (var oldRow in old.Tabs.SelectMany(p => p.Rows))
                Assert.Single(visible, row => ReferenceEquals(oldRow, row));
            Assert.All(model.Board.Boxes, box => Assert.Single(model.Tabs, p => p.Group == box.Page));
            foreach (var page in old.Tabs)
            foreach (var (id, _) in page.Parts)
            {
                var part = old.Section(id);
                if (part.Blocks.Count == 0 && id != "summary") continue;
                var moved = model.Section(id);
                Assert.NotNull(moved);
                Assert.Equal(id, moved.Id);
                Assert.Equal(part.Rows.ToArray(), moved.Rows.ToArray());
                Assert.Equal(part.Blocks.Select(b => b.Source), moved.Blocks.Select(b => b.Source));
                Assert.All(moved.Blocks, b => Assert.InRange(b.Start + b.Count, 0, moved.Rows.Count));
            }
        }

        [Fact]
        public void ARealBalanceHasADestinationEvenWhenTheReportHasNoFinanceSection()
        {
            var source = new PanelModel { Document = new ReportDocument { Data = new SeasonData { BalanceEnd = 0 } } };
            var page = RecapNavigation.Project(source, TestData.English());
            Assert.Equal(new[] { 0, 5 }, page.Tabs.Select(t => t.Group));
            Assert.Contains(page.Section("finances").Rows, row => row.Cells.Contains("£0"));
        }

        [Fact]
        public void OrderAliasesEmptyPagesAndFutureContent()
        {
            var source = new PanelModel { Document = new ReportDocument() };
            foreach (string id in new[] { "outlook", "achievements", "future", "board", "finances", "transfers",
                "lineup", "awards", "league", "now", "lab", "injuries", "fut", "timeline", "wrapped", "youth" })
            {
                var tab = new PanelTab { Id = id };
                tab.Parts.Add((id, 0));
                tab.Blocks.Add(new PanelBlock(new Paragraph { Text = id }, 0, 1));
                tab.Rows.Add(new PanelRow { Kind = PanelRowKind.Text, Cells = new[] { id } });
                source.Tabs.Add(tab);
            }
            var model = RecapNavigation.Project(source, TestData.English());
            Assert.Equal(new[] { "overview", "league", "players", "lineup", "transfers", "finances",
                "fans", "story", "career", "outlook" }, model.Tabs.Select(t => t.Id));
            Assert.Equal("board", model.Section("board").Id);
            Assert.True(model.Tabs[7].Shows("future"));
            Assert.Equal(new[] { "league", "now", "lab", "timeline" }, model.Tabs[1].Parts.Select(p => p.Id));
            source.Tabs.Clear();
            source.Tabs.Add(new PanelTab { Id = "transfers" });
            var notes = new PanelTab { Id = "finances" };
            notes.Parts.Add(("finances", 0));
            notes.Blocks.Add(new PanelBlock(new Note { Text = "pending" }, 0, 1));
            notes.Rows.Add(new PanelRow { Kind = PanelRowKind.Note, Cells = new[] { "pending" } });
            source.Tabs.Add(notes);
            model = RecapNavigation.Project(source, TestData.English());
            Assert.Equal(new[] { 0, 7 }, model.Tabs.Select(t => t.Group));
            Assert.Equal("pending", model.Section("finances").Rows.Single().Text);
        }
    }
}
