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
            Assert.NotNull(doc.Data);
            Assert.Same(old, model.Source);
            Assert.Same(old, model.Key);
            Assert.Null(old.Source);
            Assert.Null(old.Board);

            // After AI writing the panel builds a new flat model; the controller key stays the first one
            // while Source points at the new rows, so Small shows the AI text and refresh still matches.
            var written = PanelModelBuilder.Build(doc, s);
            written.Key = old;
            var again = RecapNavigation.Project(written, s);
            Assert.Same(written, again.Source);
            Assert.Same(old, again.Key);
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
        public void AiAnswerSurvivesProjectionEvenWhenFansStartedOnTheCover()
        {
            var s = TestData.English();
            var doc = new ReportDocument { Data = new SeasonData() };
            doc.Sections.Add(new ReportSection { Id = "summary" });
            doc.Sections.Add(new ReportSection { Id = "fans" }.Add(new Note { Text = "pending" }));
            doc.Sections.Add(new ReportSection { Id = "story" }.Add(new Newspaper { Headline = "draft" }));
            ReportBuilder.JoinPages(doc);
            Assert.Equal("summary", doc.PageOf("fans"));

            // Apply a local fixture after joining, like the panel's refresh after an AI answer.
            AiEdition.Apply(doc, s, new AiResult
            {
                Engine = "manual",
                Fans = { new AiPost { Nick = "Fan", Text = "home post",
                    Replies = { new AiReply { Nick = "Reply", Text = "fan reply" } } } },
                RivalFans = { new AiRivalPost { Team = "Town", Nick = "Away", Text = "away post" } },
                Interview = { new AiQa { Q = "question", A = "answer" } },
                Column = { "column" },
                Newspaper = new AiPaper { Headline = "new headline" },
                Documentary = new AiDoc { Title = "Film", Episodes = { new AiQa { Q = "episode", A = "synopsis" } } }
            });
            var old = PanelModelBuilder.Build(doc, s);
            var model = RecapNavigation.Project(old, s);
            Assert.Same(old, model.Source);
            Assert.Equal(new[] { "overview", "fans", "story" }, model.Tabs.Select(p => p.Id));
            var fans = model.Section("fans");
            var story = model.Section("story");
            Assert.Equal(6, fans.Group);
            Assert.Equal(7, story.Group);
            Assert.Equal(old.Section("fans").Rows.ToArray(), fans.Rows.ToArray());
            Assert.Equal(old.Section("story").Rows.ToArray(), story.Rows.ToArray());
            foreach (string text in new[] { "home post", "fan reply", "away post", "question", "answer", "column" })
                Assert.Contains(fans.Rows, r => r.Cells.Any(c => c.Contains(text)));
            foreach (string text in new[] { "new headline", "Film", "episode", "synopsis" })
                Assert.Contains(story.Rows, r => r.Cells.Any(c => c.Contains(text)));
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
