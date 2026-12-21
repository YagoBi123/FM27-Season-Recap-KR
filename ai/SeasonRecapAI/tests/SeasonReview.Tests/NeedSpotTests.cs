using System;
using System.Linq;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // need-spot-v1 (jacob 12-12 업그레이드 찾기 ⑧): 다음 시즌 opens with '보강이 필요한 자리' — one row per line, red first, before the lists.
    public class NeedSpotTests
    {
        private static ReportSection Outlook(Strings s, bool lines = true)
        {
            var data = SeasonDataBuilder.Build(TestData.Season(0, new DateTime(2027, 6, 1)), _ => { });
            if (lines)
            {
                // lines as a real lineup read gives them: one keeper (thin), the defence old with two contracts ending soon
                int i = 0;
                foreach (var p in data.Players)
                {
                    p.PositionLine = i == 0 ? 0 : i <= 5 ? 1 : i <= 10 ? 2 : 4;
                    if (i >= 1 && i <= 5) { p.Age = i <= 3 ? 33 : 24; p.Appearances = Math.Max(p.Appearances, 30); }
                    if (i == 1 || i == 2) p.ContractEnd = new DateTime(2027, 12, 31);
                    i++;
                }
            }
            return ReportBuilder.Build(data, s, TestData.Money, "test").Sections.Single(x => x.Id == "outlook");
        }

        [Fact]
        public void NeedTableComesFirst_FourLines_RedFirst()
        {
            var s = TestData.English();
            var sec = Outlook(s);
            var heads = sec.Blocks.OfType<Subheading>().Select(h => h.Text).ToList();
            Assert.Equal(s.Get("outlook.need"), heads[0]);
            Assert.True(heads.IndexOf(s.Get("outlook.need")) < heads.IndexOf(s.Get("outlook.contracts")));
            int at = sec.Blocks.FindIndex(b => b is Subheading h && h.Text == s.Get("outlook.need"));
            var table = (Table)sec.Blocks[at + 1];
            Assert.Equal(4, table.Rows.Count);
            var order = new[] { s.Get("outlook.need.red"), s.Get("outlook.need.yellow"), s.Get("outlook.need.green") };
            var ranks = table.Rows.Select(r => Array.IndexOf(order, r[1])).ToList();
            Assert.All(ranks, r => Assert.True(r >= 0));
            Assert.Equal(ranks.OrderBy(r => r), ranks);
            for (int i = 0; i < table.Rows.Count; i++)
                Assert.Equal(ranks[i] == 0 ? "urgent" : ranks[i] == 1 ? "soon" : "later", table.CellTones[(i, 1)]);
            Assert.IsType<Note>(sec.Blocks[at + 2]);
            Assert.DoesNotContain("{", string.Join("|", table.Rows.SelectMany(r => r)));
            var def = table.Rows.Single(r => r[0] == s.Get("squad.line.def"));
            Assert.Equal(s.Get("outlook.need.red"), def[1]);   // two contracts + half 31+
            Assert.Contains("within a year", def[2]); Assert.Contains("31+", def[2]);
            Assert.Equal(s.Get("outlook.need.red"), table.Rows.Single(r => r[0] == s.Get("squad.line.gk"))[1]);   // one keeper = thin
        }

        [Fact]
        public void NoPositionsKnown_NoTable()
        {
            var s = TestData.English();
            Assert.DoesNotContain(Outlook(s, false).Blocks.OfType<Subheading>(), h => h.Text == s.Get("outlook.need"));
        }

        // Local test labels keep the projection tests independent of optional language packs.
        private static readonly Strings SummerKo = Strings.Parse("ko",
            "format.decimal=.\nsquad.line.gk=골키퍼\nsquad.line.def=수비\nsquad.line.mid=미드필드\nsquad.line.att=공격");

        private static SeasonData SummerData(params PlayerSeason[] players)
        {
            var data = SeasonDataBuilder.Build(TestData.Season(0, new DateTime(2027, 6, 1)), _ => { });
            data.Players.Clear();
            data.Players.AddRange(players);
            data.Arrivals.Clear();
            return data;
        }

        private static string Pounds(double n) => "£" + n.ToString("N0", System.Globalization.CultureInfo.InvariantCulture);

        private static string[] SummerLines(SeasonData data, Func<double, string> money = null) =>
            ReportBuilder.Build(data, SummerKo, money ?? Pounds, "test").Sections.Single(s => s.Id == "outlook")
                .Blocks.OfType<Paragraph>().Take(2).Select(p => p.Text).ToArray();

        [Fact]
        public void Summer_CountsAllPlayersOnce_ExcludesLoans_AlsoAppearsInPanelAndHtml()
        {
            var june = new DateTime(2027, 6, 30);
            var july = june.AddDays(1);
            var data = SummerData(
                new PlayerSeason { Name = "Platt", PersonId = 1019, PositionLine = 1, ContractEnd = june, WeeklyWage = 42000 },
                new PlayerSeason { Name = "Halliday", PositionLine = 1, ContractEnd = july },
                new PlayerSeason { Name = "Gillesphey", PositionLine = 2, ContractEnd = june, WeeklyWage = 12000 },
                new PlayerSeason { Name = "Pattison", PositionLine = 3, ContractEnd = july.AddYears(1) },
                new PlayerSeason { Name = "Cook", PositionLine = 4, ContractEnd = july },
                new PlayerSeason { Name = "Morgan", PositionLine = 5, ContractEnd = june, WeeklyWage = 42000 },
                new PlayerSeason { Name = "Reserve", ContractEnd = june, WeeklyWage = 4000 },
                new PlayerSeason { Name = "Out", PositionLine = 1, LoanedOut = true, ContractEnd = june },
                new PlayerSeason { Name = "In", PositionLine = 0, LoanIn = true, ContractEnd = june },
                new PlayerSeason { Name = "Loan", PositionLine = 1, ContractEnd = june });
            data.Arrivals.Add(new TransferDeal { Player = "Loan", Loan = true });
            data.Arrivals.Add(new TransferDeal { Player = "Different player", PersonId = 1019, Loan = true });
            var doc = ReportBuilder.Build(data, SummerKo, Pounds, "test");
            var panel = PanelModelBuilder.Build(doc, SummerKo).Tabs.Single(t => t.Id == "outlook");
            var text = string.Join(" ", panel.Rows.SelectMany(r => r.Cells));
            const string counts = "지금 → 2027년 7월 1일 잔류 · 골키퍼 0→0 · 수비 2→1 · 미드필드 2→1 · 공격 2→1 · 자리 미확인 1→0";
            const string wages = "6월 만료 4명 · 주급 합계 £100,000";
            Assert.Contains(counts, text);
            Assert.Contains(wages, text);
            foreach (bool interactive in new[] { false, true })
            {
                var html = System.Net.WebUtility.HtmlDecode(HtmlRenderer.Render(doc, interactive));
                int main = html.IndexOf("<main ", StringComparison.Ordinal);
                Assert.True(main > 0);
                foreach (var line in new[] { counts, wages })
                {
                    Assert.Contains(line, html.Substring(0, main));   // eight-page preview
                    Assert.Contains(line, html.Substring(main));      // full report
                }
            }
        }

        [Fact]
        public void Summer_PastAndMissingContractsStayUnconfirmed_MissingPayCannotBecomeZero()
        {
            var data = SummerData(
                new PlayerSeason { Name = "Ended", PositionLine = 1, ContractEnd = new DateTime(2027, 6, 10) },
                new PlayerSeason { Name = "Unknown", PositionLine = 1 },
                new PlayerSeason { Name = "Today", PositionLine = 1, ContractEnd = new DateTime(2027, 6, 15), WeeklyWage = 42000 },
                new PlayerSeason { Name = "No wage", PositionLine = 1, ContractEnd = new DateTime(2027, 6, 30) });
            data.Date = new DateTime(2027, 6, 15, 20, 30, 0);
            var lines = SummerLines(data);
            Assert.Contains("수비 4→0 (?2)", lines[0]);
            Assert.Equal("확인된 6월 만료 2명 · 주급 합계 모름 (1명 미확인)", lines[1]);
            data.Players.ForEach(p => p.ContractEnd = null);
            lines = SummerLines(data);
            Assert.Contains("수비 4→?", lines[0]);
            Assert.Equal("6월 만료 인원·주급 합계 모름", lines[1]);
        }

        [Fact]
        public void Summer_UpcomingJuly_UsesSeasonFallbackWithoutUsingTheComputerClock()
        {
            var data = SummerData(new PlayerSeason { Name = "Reserve", ContractEnd = new DateTime(2028, 6, 30), WeeklyWage = 6000 });
            data.Date = new DateTime(2027, 7, 1);
            Assert.Contains("2027년 7월 1일 잔류", SummerLines(data)[0]);
            data.Date = new DateTime(2027, 7, 2);
            var lines = SummerLines(data);
            Assert.Contains("2028년 7월 1일 잔류", lines[0]);
            Assert.Equal("6월 만료 1명 · 주급 합계 £6,000", lines[1]);
            data.Date = null;
            Assert.Contains("2027년 7월 1일 잔류", SummerLines(data)[0]);
            data.Season = null;
            Assert.Contains("기준일 미확인", SummerLines(data)[0]);
        }

        [Fact]
        public void Summer_DisplayMoneyAndPoundsAreAddedInTheSameCurrency()
        {
            var june = new DateTime(2027, 6, 30);
            var data = SummerData(
                new PlayerSeason { Name = "Raw", ContractEnd = june, WeeklyWage = 3000 },
                new PlayerSeason { Name = "Shown", ContractEnd = june, WeeklyWage = 8000, WageShown = true });
            string Euro(double n) => "€" + (n * 2).ToString("N0", System.Globalization.CultureInfo.InvariantCulture);
            Assert.Equal("6월 만료 2명 · 주급 합계 €14,000", SummerLines(data, Euro)[1]);
            Assert.Contains("주급 합계 모름", SummerLines(data, _ => "–")[1]);
        }

        [Fact]
        public void KoreanStringsExist()
        {
            var ko = TestData.Load("ko");
            foreach (var k in new[] { "outlook.need", "outlook.need.verdict", "outlook.need.why", "outlook.need.red", "outlook.need.yellow", "outlook.need.green", "outlook.need.none", "outlook.need.thin", "outlook.need.contract", "outlook.need.old", "outlook.need.note" })
                Assert.False(string.IsNullOrWhiteSpace(ko.Get(k)) || ko.Get(k) == k, k);
        }

        [Fact]
        public void MatchFoldStringsExist()
        {
            foreach (var lang in new[] { "ko", "en", "tr" })
            {
                var s = TestData.Load(lang);
                foreach (var k in new[] { "panel.queued.summary", "panel.queued.hint.summary" })
                    Assert.False(string.IsNullOrWhiteSpace(s.Get(k)) || s.Get(k) == k, lang + " " + k);
            }
        }
    }
}
