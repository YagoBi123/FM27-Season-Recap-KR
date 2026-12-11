using System.Linq;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // 5.23.x hotfix (GitHub #147): wages arriving as text with separators must still read.
    public class WageReadTests
    {
        [Theory]
        [InlineData("12500", 12500)]
        [InlineData("1,234,567.5", 1234567.5)]
        [InlineData("1234,5", 1234.5)]
        [InlineData("€12,500", 12500)]
        [InlineData("12 500 £", 12500)]
        public void LooseNumber_ReadsCommonWageTexts(string raw, double expected)
        {
            var n = SeasonDataBuilder.Number(raw) ?? SeasonDataBuilder.LooseNumber(raw);
            Assert.Equal(expected, n);
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("-")]
        [InlineData("협상 중")]
        public void LooseNumber_LeavesNonNumbersEmpty(string raw) => Assert.Null(SeasonDataBuilder.LooseNumber(raw));

        [Fact]
        public void Wage_ReadsTheAmountFieldOfARecordValue()
        {
            var p = new GameRecord();
            p.Values["FullContract.Wage"] = "SI.Bindable.DynamicReference";
            p.Values["FullContract.Wage.Currency"] = "3";
            p.Values["FullContract.Wage.Value"] = "8500";
            Assert.Equal(8500, SeasonDataBuilder.Wage(p));
            var q = new GameRecord(); q.Values["FullContract.Wage"] = "SI.Bindable.DynamicReference"; q.Values["FullContract.Wage.Currency"] = "3";
            Assert.Null(SeasonDataBuilder.Wage(q));
        }

        // wage-scale-v2 (PC check 5.25.15): FM's display text with Korean units or K/M keeps its size and is marked as display money.
        [Theory]
        [InlineData("1.2억 원", 120000000)]
        [InlineData("5,600만 원", 56000000)]
        [InlineData("124.05만 원", 1240500)]
        [InlineData("1억 2,000만 원", 120000000)]
        [InlineData("£1.9K", 1900)]
        [InlineData("€2.5M", 2500000)]
        [InlineData("€6,400 p/w", 6400)]
        public void ShownMoney_KeepsUnits(string raw, double expected) => Assert.Equal(expected, SeasonDataBuilder.ShownMoney(raw).Value, 3);

        [Fact]
        public void Wage_TextIsMarkedShown_NumberIsNot()
        {
            var p = new GameRecord(); p.Values["FullContract.Wage"] = "1.2억 원";
            Assert.Equal(120000000, SeasonDataBuilder.Wage(p, out var shown)); Assert.True(shown);
            var q = new GameRecord(); q.Values["FullContract.Wage"] = "5500";
            Assert.Equal(5500, SeasonDataBuilder.Wage(q, out var shown2)); Assert.False(shown2);
        }

        [Fact]
        public void PoundWage_UsesTheGamesRate()
        {
            System.Func<double, string> won = v => (v * 1838 / 1e8).ToString("0.##", System.Globalization.CultureInfo.InvariantCulture) + "억 원";
            var p = new PlayerSeason { WeeklyWage = 120000000, WageShown = true };
            Assert.Equal(120000000 / 1838.0, LiveSnapshot.PoundWage(p, won).Value, 1);
            System.Func<double, string> gbp = v => "£" + v.ToString("N0", System.Globalization.CultureInfo.InvariantCulture);
            var q = new PlayerSeason { WeeklyWage = 1900, WageShown = true };
            Assert.Equal(1900, LiveSnapshot.PoundWage(q, gbp).Value, 3);
            Assert.Equal(5500, LiveSnapshot.PoundWage(new PlayerSeason { WeeklyWage = 5500 }, won).Value);
        }

        // wage-week-v1 (GitHub #241): a yearly wage text becomes per week.
        [Theory]
        [InlineData("156억 원 p/a", 300000000)]
        [InlineData("연 156억 원", 300000000)]
        [InlineData("£520,000 per year", 10000)]
        [InlineData("3억 10만 원", 300100000)]
        [InlineData("£10,000 p/w", 10000)]
        public void Wage_YearlyTextIsPerWeek(string raw, double expected)
        {
            var p = new GameRecord(); p.Values["FullContract.Wage"] = raw;
            Assert.Equal(expected, SeasonDataBuilder.Wage(p, out var shown).Value, 0); Assert.True(shown);
        }

        // rc-wage-v1 (PC recap check 6.0.4): wages read from FM's text are in the save's currency; the recap's
        // 급여 효율 table must show them as FM does, not run them through the pound → 원 rate a second time.
        [Fact]
        public void WageTable_ShownWagesKeepTheirSize()
        {
            System.Func<double, string> won = v => (v * 1838 / 1e4).ToString("0", System.Globalization.CultureInfo.InvariantCulture) + "만 원";
            var data = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            int i = 0;
            foreach (var p in data.Players) { p.WeeklyWage = 6700_0000 - 100_0000 * i++; p.WageShown = true; }
            var doc = ReportBuilder.Build(data, TestData.English(), won, "test");
            var cells = doc.Sections.SelectMany(s => s.Blocks.OfType<Table>()).Where(t => t.Headers?.Length > 1 && t.Headers[1] == "Wage")
                .SelectMany(t => t.Rows).Select(r => r[1])
                .Concat(doc.Sections.SelectMany(s => s.Blocks.OfType<Facts>()).SelectMany(f => f.Items)
                    .Where(x => x.Label == "Median wage").Select(x => x.Value.Replace(" p/w", ""))).ToList();
            Assert.NotEmpty(cells);
            Assert.All(cells, c => Assert.True(double.Parse(c.Replace("만 원", "").Replace(",", ""), System.Globalization.CultureInfo.InvariantCulture) <= 6700));
        }
    }
}
