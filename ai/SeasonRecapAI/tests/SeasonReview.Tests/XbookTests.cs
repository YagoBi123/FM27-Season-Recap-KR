using System;
using System.Linq;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // xbook-v1: the transfer ledger (date first, by window, a signing's season, a sale's profit) in the panel and the HTML.
    public class XbookTests
    {
        [Fact]
        public void LedgerGroupsByWindowAndShowsProfit()
        {
            var strings = TestData.Load("ko");
            var data = SeasonDataBuilder.Build(TestData.Season(0, new DateTime(2027, 6, 1)), _ => { });
            data.Arrivals.Clear(); data.Departures.Clear();
            data.Players.Add(new PlayerSeason { Name = "Luka Buskovic", PersonId = 2007, Age = 24, Appearances = 19, Goals = 2, AverageRating = 7.38 });
            data.Arrivals.Add(new TransferDeal { Player = "Harvey Morton", PersonId = 2001, OtherClub = "Burnley", Fee = 12e6, MaxFee = 15e6, Date = new DateTime(2026, 7, 12) });
            data.Arrivals.Add(new TransferDeal { Player = "Luka Buskovic", PersonId = 2007, OtherClub = "Hajduk", Fee = 9e6, Date = new DateTime(2027, 1, 14) });
            data.Departures.Add(new TransferDeal { Player = "Old Boy", PersonId = 77, OtherClub = "Leeds", Fee = 3e6, Date = new DateTime(2027, 1, 9) });
            data.Departures.Add(new TransferDeal { Player = "Unknown", PersonId = 78, OtherClub = "Leeds", Fee = 1e6, Date = new DateTime(2026, 8, 9) });
            data.PastSeasons.Add(new SeasonSnapshot { Season = "2025/26", Signings = new() { new SigningEntry { Name = "Old Boy", PersonId = 77, Fee = 1e6 } } });
            var doc = ReportBuilder.Build(data, strings, TestData.Money, "test");
            var tables = doc.Sections.First(s => s.Id == "transfers").Blocks.OfType<Table>().Where(t => t.GroupRows.Count > 0).ToList();
            Assert.Equal(2, tables.Count);
            var ins = tables[0];
            Assert.Equal(2, ins.GroupRows.Count);                       // 여름 + 겨울
            Assert.Contains(ins.Rows, r => r[1] == "Harvey Morton" && r[3].Contains("*"));   // max fee in brackets
            Assert.Contains(ins.Rows, r => r[1] == "Luka Buskovic" && r[4] == "19");
            var outs = tables[1];
            Assert.Contains(outs.Rows, r => r[1] == "Old Boy" && r[4].StartsWith("+"));     // sold for 3, paid 1
            Assert.Contains(outs.Rows, r => r[1] == "Unknown" && r[4] == "?");            // no deal kept
            Assert.Contains("class=\"group\"", HtmlRenderer.Render(doc, interactive: true).Replace("mine group", "group").Replace("\" group\"", "\"group\""));
            var model = PanelModelBuilder.Build(doc, strings);
            Assert.NotNull(model);
        }

        [Fact]
        public void OneYearSeasonsOpenWithTheWinterWindow()
        {
            var strings = TestData.Load("ko");
            var data = SeasonDataBuilder.Build(TestData.Season(0, new DateTime(2027, 6, 1)), _ => { });
            data.Season = "2027";
            data.Arrivals.Clear(); data.Departures.Clear();
            data.Arrivals.Add(new TransferDeal { Player = "July Man", OtherClub = "A", Fee = 1e6, Date = new DateTime(2027, 7, 10) });
            data.Arrivals.Add(new TransferDeal { Player = "February Man", OtherClub = "B", Fee = 1e6, Date = new DateTime(2027, 2, 10) });
            var doc = ReportBuilder.Build(data, strings, TestData.Money, "test");
            var ins = doc.Sections.First(s => s.Id == "transfers").Blocks.OfType<Table>().First(t => t.GroupRows.Count > 0);
            int feb = ins.Rows.FindIndex(r => r[1] == "February Man"), jul = ins.Rows.FindIndex(r => r[1] == "July Man");
            Assert.True(feb >= 0 && feb < jul);
            Assert.Contains(ins.Rows, r => r[0] == "겨울·봄 이적시장");
            Assert.DoesNotContain(ins.Rows, r => r[3].Contains("*"));   // no max fee known → no brackets
        }
    }
}
