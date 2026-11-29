using System;
using System.Collections.Generic;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public class InjuryHistoryTests
    {
        [Fact]
        public void HistoryFallbackUsesTheCareerDatesAndMergesTheCurrentInjuryList()
        {
            var raw = TestData.Season();
            SetCounts(raw, major: 2);
            raw.Lists.Remove(SeasonSpec.PastInjuries);
            var player = raw.Items(SeasonSpec.Players)[0];
            var name = SeasonDataBuilder.Text(player.Get("Name"));
            player.Values[InjuryHistory.PlayerSeasonCount] = "2";
            player.Lists[SeasonSpec.PlayerInjuryHistory] = new List<GameRecord>
            {
                Injury(null, "Old injury", new DateTime(2026, 6, 1), "30", false),
                Injury(null, "Broken toe", new DateTime(2026, 9, 1), "21", false),
                Injury(null, "Hamstring strain", new DateTime(2027, 5, 1), null, true),
            };
            raw.Lists[SeasonSpec.CurrentInjuries] = new List<GameRecord>
            {
                Record(("Player.Name", name), ("Date", TestData.GameDate(2027, 5, 1)),
                    ("DisplayString", "Out with a hamstring strain"), ("InjuryDurationShort", "2–3 weeks")),
                Record(("Player.Name", "Older Injury Player"), ("Date", TestData.GameDate(2026, 6, 10)),
                    ("DisplayString", "Still out with a broken leg")),
            };

            Assert.True(InjuryHistory.NeedsPlayerHistory(raw));
            var data = SeasonDataBuilder.Build(raw, _ => { });
            Assert.Equal(2, data.SeasonInjuryCount);
            Assert.False(data.InjuryHistoryPartial);
            Assert.Equal(3, data.Injuries.Count);
            Assert.DoesNotContain(data.Injuries, i => i.Description == "Old injury");
            Assert.False(data.Injuries.Single(i => i.Player == "Older Injury Player").ThisSeason);
            var active = data.Injuries.Single(i => i.Description == "Hamstring strain");
            Assert.True(active.Active);
            Assert.Equal("2–3 weeks", active.Duration);
            Assert.Null(active.Days);

            var strings = TestData.English();
            var section = ReportBuilder.Build(data, strings, TestData.Money, "test").Sections.Single(s => s.Id == "injuries");
            Assert.Equal("2 injuries this season.", Assert.Single(section.Blocks.OfType<Paragraph>()).Text);
            Assert.Contains(Assert.Single(section.Blocks.OfType<Table>()).Rows, row =>
                row[0] == name && row[3] == "2–3 weeks" && row[4] == "Still out");
        }

        [Fact]
        public void FullTeamHistoryDoesNotUseThePlayerFallbackAndRendersEveryRecord()
        {
            var raw = TestData.Season();
            SetCounts(raw, major: 7);
            raw.Lists[SeasonSpec.PastInjuries] = Enumerable.Range(1, 7).Select(day =>
                Injury("Player " + day, "A broken toe", new DateTime(2026, 9, day), "21", false)).ToList();
            Assert.False(InjuryHistory.NeedsPlayerHistory(raw));

            var data = SeasonDataBuilder.Build(raw, _ => { });
            var section = ReportBuilder.Build(data, TestData.English(), TestData.Money, "test").Sections.Single(s => s.Id == "injuries");
            Assert.Equal(7, Assert.Single(section.Blocks.OfType<Table>()).Rows.Count);
            Assert.Contains(section.Blocks.OfType<Paragraph>(), p => p.Text == "7 injuries this season, 147 days lost in total.");
        }

        [Fact]
        public void KnownCountsAreNotReportedAsAnInjuryFreeSeasonWhenRowsAreUnavailable()
        {
            var raw = TestData.Season();
            SetCounts(raw, major: 3);
            raw.Lists[SeasonSpec.PastInjuries].Clear();
            Assert.True(InjuryHistory.NeedsPlayerHistory(raw));
            var data = SeasonDataBuilder.Build(raw, _ => { });
            var strings = TestData.English();
            var section = ReportBuilder.Build(data, strings, TestData.Money, "test").Sections.Single(s => s.Id == "injuries");
            Assert.Equal(3, data.SeasonInjuryCount);
            Assert.True(data.InjuryHistoryPartial);
            Assert.Equal("3 injuries this season.", Assert.Single(section.Blocks.OfType<Paragraph>()).Text);
            Assert.Equal(strings.Get("injuries.partial"), Assert.Single(section.Blocks.OfType<Note>()).Text);
        }

        private static void SetCounts(GameRecord raw, int major)
        {
            raw.Values[SeasonSpec.InjurySummary + ".MajorInjuryCount"] = major.ToString();
            foreach (var type in new[] { "Moderate", "Minor", "Slight" })
                raw.Values[SeasonSpec.InjurySummary + "." + type + "InjuryCount"] = "0";
        }

        private static GameRecord Injury(string player, string description, DateTime date, string days, bool active) =>
            Record(("Player.Name", player), ("InjuryDescription", description),
                ("InjuryDate", TestData.GameDate(date.Year, date.Month, date.Day)), ("InjuryDurationDays", days), ("IsActive", active.ToString()));

        private static GameRecord Record(params (string Name, string Value)[] fields)
        {
            var row = new GameRecord();
            foreach (var (name, value) in fields) row.Values[name] = value;
            return row;
        }
    }
}
