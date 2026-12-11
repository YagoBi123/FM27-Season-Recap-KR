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
