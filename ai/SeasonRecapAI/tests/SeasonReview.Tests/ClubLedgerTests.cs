using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public class ClubLedgerTests
    {
        [Fact]
        public void LedgerStacksPastSeasonsAndMarksGrowth()
        {
            var strings = TestData.Load("ko");
            var data = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            data.AverageAttendance = 19620;
            data.CareerJournal.Add(new JournalEntry { Season = "2025/26", Club = data.Club, Division = "League Two", Position = 1, Crowd = 17840, BalanceEnd = 3_100_000, WeeklyWages = 48_000 });
            data.CareerJournal.Add(new JournalEntry { Season = "2024/25", Club = "Other FC", Crowd = 9000 });   // another club: left out
            var doc = ReportBuilder.Build(data, strings, TestData.Money, "test");
            var board = doc.Sections.First(s => s.Id == "board");
            int at = board.Blocks.FindIndex(b => b is Subheading h && h.Key == "ledger.title");
            Assert.True(at >= 0);
            var table = Assert.IsType<Table>(board.Blocks[at + 1]);
            Assert.Equal(2, table.Rows.Count);
            Assert.Equal("2025/26", table.Rows[0][0]);
            Assert.Equal(data.Season, table.Rows[1][0]);
            Assert.EndsWith("▲", table.Rows[1][2]);
            Assert.Equal(1, table.HighlightRow);
        }

        [Fact]
        public void MoneyFlowAddsUpFromStartToEnd()
        {
            var strings = TestData.Load("ko");
            var data = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            data.BalanceStart = 1000; data.Income = 900; data.Expenditure = 400; data.BalanceEnd = 1300;   // 200 elsewhere
            var doc = ReportBuilder.Build(data, strings, TestData.Money, "test");
            var fin = doc.Sections.First(s => s.Id == "finances");
            int at = fin.Blocks.FindIndex(b => b is Subheading h && h.Key == "mflow.title");
            Assert.True(at >= 0);
            var table = Assert.IsType<Table>(fin.Blocks[at + 1]);
            Assert.Equal(5, table.Rows.Count);                 // start, in, out, other, end
            Assert.Equal(new double[] { 1000, 900, -400, -200, 1300 }, table.Effects.ToArray());
            Assert.Equal(3, table.Headers.Length);                // 항목 · 내용 · 금액 (amount last for the HTML bar)
            Assert.Contains("▲", table.Rows[4][1]);               // change since the start beside the end balance
        }

        [Fact]
        public void HomeGroundShowsSeatsFillAndNearSellOuts()
        {
            var strings = TestData.Load("ko");
            var data = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            data.StadiumName = "밸리 퍼레이드"; data.StadiumYear = "1886"; data.StadiumCapacity = 25000; data.SeasonTicketHolders = 18000;
            data.AverageAttendance = 20000;
            var doc = ReportBuilder.Build(data, strings, TestData.Money, "test");
            var board = doc.Sections.First(s => s.Id == "board");
            int at = board.Blocks.FindIndex(b => b is Subheading h && h.Key == "ground.title");
            Assert.True(at >= 0);
            var t = Assert.IsType<Table>(board.Blocks[at + 1]);      // panel-width-v1: 항목 · 기록 · 참고
            Assert.Equal(3, t.Headers.Length);
            Assert.Contains(t.Rows, r => r[1] == "밸리 퍼레이드" && r[2].Contains("1886"));
            Assert.Contains(t.Rows, r => r[2].Contains("80%"));
            Assert.Contains(t.Rows, r => r[1].Contains("25,000") && r[2].Contains("18,000"));   // 시즌권 beside the seats, no own row
            Assert.Equal(3, t.Rows.Count);
            int ledger = board.Blocks.FindIndex(b => b is Subheading h && h.Key == "ledger.title");
            Assert.True(ledger > at);                                       // 홈 구장 then 연표
        }

        [Fact]
        public void NoGroundWithoutNameOrSeats()
        {
            var strings = TestData.Load("ko");
            var data = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            var doc = ReportBuilder.Build(data, strings, TestData.Money, "test");
            Assert.DoesNotContain(doc.Sections.SelectMany(s => s.Blocks), b => b is Subheading h && h.Key == "ground.title");
        }

        [Fact]
        public void JournalKeepsTheClubSize()
        {
            var data = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            data.AverageAttendance = 12345.4;
            Assert.Equal(12345, ReportBuilder.SeasonCrowd(data));
        }
    }
}
