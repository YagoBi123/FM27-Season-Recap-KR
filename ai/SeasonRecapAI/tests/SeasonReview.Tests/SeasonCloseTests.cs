using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    [CollectionDefinition("SeasonClose", DisableParallelization = true)]
    public class SeasonCloseAlone { }

    [Collection("SeasonClose")]
    public class SeasonCloseTests : IDisposable
    {
        private const string Money = SeasonSpec.Club + ".Total";
        private readonly string _root = Path.Combine(Path.GetTempPath(), "season-close-" + Guid.NewGuid().ToString("N"));
        public SeasonCloseTests() { SeasonClose.Root = _root; SeasonClose.Forget(); }
        public void Dispose() { SeasonClose.Root = null; SeasonClose.Forget(); try { Directory.Delete(_root, true); } catch (IOException) { } }

        private static SeasonData Build(GameRecord r) => SeasonDataBuilder.Build(r, _ => { });

        private static GameRecord Finished()
        {
            var r = TestData.Season();
            r.Values[Money + "IncomeLastSeason"] = "50000000";
            r.Values[Money + "ExpenditureLastSeason"] = "40000000";
            r.Lists[SeasonSpec.ExpenditureBreakdown] = new() { Item("Wages", 30000000) };
            return r;
        }

        private static GameRecord Item(string name, double amount)
        {
            var r = new GameRecord();
            r.Values["Name"] = name;
            r.Values["PropertyValue"] = amount.ToString(System.Globalization.CultureInfo.InvariantCulture);
            return r;
        }

        // FM has begun the next season, but still names the old one.
        private static GameRecord June(bool lastBooks = true)
        {
            var r = TestData.Season(gameDate: new DateTime(2027, 6, 4));
            r.Values[Money + "IncomeThisSeason"] = "2000000";
            r.Values[Money + "ExpenditureThisSeason"] = "700000";
            r.Values[Money + "IncomeLastSeason"] = "91000000";
            r.Values[Money + "ExpenditureLastSeason"] = "61000000";
            r.Lists[SeasonSpec.ExpenditureBreakdown] = new() { Item("Wages", 600000) };
            if (lastBooks) r.Lists[SeasonSpec.ExpenditureBreakdown + "LastSeason"] = new() { Item("Wages", 30500000) };
            r.Lists[SeasonSpec.Stages] = new();
            r.Lists[SeasonSpec.MediaPredictions].Reverse();
            foreach (var row in r.Lists[SeasonSpec.MediaPredictions]) row.Values["MediaExpectedPosition"] = "7";
            r.Lists[SeasonSpec.Players].RemoveAll(p => p.Get("Name").Contains("Keeper Two"));
            r.Lists[SeasonSpec.Transfers][0].Lists[SeasonSpec.TransfersIn].RemoveAll(t => t.Get("Player.Name").Contains("Loanee"));
            return r;
        }

        [Theory, InlineData(false), InlineData(true)]
        public void A_finished_season_stays_as_it_was(bool restarted)
        {
            var may = Build(Finished());
            if (restarted) SeasonClose.Forget();
            var june = Build(June());
            Assert.Equal(may.LeaguePosition, june.LeaguePosition);
            Assert.Equal(3, june.Standings.Count);
            Assert.Equal(3, june.MediaPrediction);
            Assert.Equal(may.Players.Select(p => p.Name).OrderBy(n => n), june.Players.Select(p => p.Name).OrderBy(n => n));
            Assert.Equal(may.Arrivals.Count, june.Arrivals.Count);
            Assert.Equal(91000000, june.Income);
            Assert.Equal(61000000, june.Expenditure);
            Assert.Equal(50000000, june.PreviousIncome);
            Assert.Equal(30500000, june.ExpenditureBreakdown.Single().Amount);
        }

        [Fact]
        public void The_money_is_right_without_anything_remembered()
        {
            var d = Build(June());
            Assert.Equal((91000000d, 61000000d), (d.Income, d.Expenditure));
            Assert.Null(d.PreviousIncome);
            Assert.Equal(30500000, d.ExpenditureBreakdown.Single().Amount);
        }

        [Fact]
        public void The_books_it_kept_are_used_when_FM_has_none_for_last_season()
        {
            Build(Finished());
            Assert.Equal(30000000, Build(June(false)).ExpenditureBreakdown.Single().Amount);
        }

        [Fact]
        public void A_read_that_may_not_write_is_written_by_the_next_one()
        {
            using (DiskWrites.Forbid("test")) Build(Finished());
            Assert.False(Directory.Exists(_root));
            Build(Finished());
            Assert.Single(Directory.GetFiles(Path.Combine(_root, "season-close")));
        }

        [Fact]
        public void A_running_season_and_the_read_itself_are_left_alone()
        {
            Build(TestData.Season(2));
            Assert.False(Directory.Exists(_root));
            Build(Finished());
            var raw = June();
            Build(raw);
            Assert.Empty(raw.Items(SeasonSpec.Stages));
            Assert.Equal("2000000", raw.Get(Money + "IncomeThisSeason"));
        }

        [Fact]
        public void An_older_save_loaded_again_is_not_mixed_with_it()
        {
            Build(June());
            Build(Finished());
            var earlier = TestData.Season(gameDate: new DateTime(2027, 5, 10));
            earlier.Lists[SeasonSpec.Players].RemoveAt(0);
            Assert.Equal(TestData.Season().Items(SeasonSpec.Players).Count - 1, Build(earlier).Players.Count);
        }

        [Fact]
        public void The_player_numbers_stay_with_the_finished_season()
        {
            var may = Build(Finished());
            Assert.Equal("may", SeasonClose.Stats("may", may));
            var june = Build(June());
            Assert.Equal("may", SeasonClose.Stats("june", june));
        }

        [Fact]
        public void The_grades_do_not_change_from_read_to_read()
        {
            var may = Build(Finished());
            string stats = "{\"date\":\"" + may.Date.Value.ToString("yyyy-MM-dd") + "\",\"club\":\"" + may.Club + "\",\"players\":[" +
                string.Join(",", may.Players.Select((p, i) => "{\"id\":null,\"name\":\"" + p.Name + "\",\"s\":{\"svp\":" + (80 - i * 9) + ",\"sv\":" + (90 - i * 20) + ",\"kp\":" + (i * 7) + ",\"tkc\":" + (50 - i * 5) + "}}")) + "]}";
            string Grades(SeasonData d, string json) => string.Join(" ", SeasonMerit.For(d, json).Players.Where(p => !p.Loan && p.Score != null)
                .OrderBy(p => p.Name).Select(p => p.Name + p.Score));
            foreach (var p in may.Players) p.Position = "ST";
            string plain = Grades(may, null);
            may.SaveName = may.Career; may.Career = "a linked save";   // CareerLinks.Apply, after the read
            SeasonClose.Stats(stats, may);
            string first = Grades(may, stats);
            Assert.NotEqual(plain, first);
            var june = Build(June());
            foreach (var p in june.Players) p.Position = "ST";
            foreach (var json in new[] { stats, null, "{\"date\":\"2027-06-04\",\"club\":\"" + may.Club + "\",\"players\":[]}" })
                Assert.Equal(first, Grades(june, json));
        }

        [Fact]
        public void The_first_numbers_count_when_FM_was_in_the_next_season_already()
        {
            var raw = June();
            raw.Values["CurrentGameDate"] = TestData.GameDate(2027, 5, 28);
            raw.Lists[SeasonSpec.Stages] = Finished().Lists[SeasonSpec.Stages];
            Build(raw);
            var d = Build(raw);
            Assert.Equal("first", SeasonClose.Stats("first", d));
            Assert.Equal("first", SeasonClose.Stats("second", d));
        }

        [Fact]
        public void Without_a_transfer_page_the_kept_deals_stay()
        {
            var may = Build(Finished());
            var raw = June();
            raw.Lists.Remove(SeasonSpec.Transfers);
            var june = Build(raw);
            Assert.DoesNotContain("transfers", june.Unavailable);
            Assert.Equal((may.Arrivals.Count, may.Departures.Count), (june.Arrivals.Count, june.Departures.Count));
        }

        [Fact]
        public void Who_was_out_on_loan_all_season_is_not_ours_when_he_is_back()
        {
            var r = Finished();
            r.Values[SeasonSpec.Club + ".PlayersOutOnLoanCount"] = "1";
            Assert.True(Build(r).Players.Single(p => p.Name == "Loaned Away").LoanedOut);
            var back = June();
            back.Values[SeasonSpec.Club + ".PlayersOutOnLoanCount"] = "0";
            Assert.True(Build(back).Players.Single(p => p.Name == "Loaned Away").LoanedOut);
        }

        [Fact]
        public void A_table_without_the_last_match_does_not_name_the_final_place()
        {
            var r = TestData.Season();
            r.Lists[SeasonSpec.Stages][0].Lists[SeasonSpec.LeagueTable][1].Values["LeagueGamesPlayed"] = "5";
            Assert.Null(Build(r).LeaguePosition);
        }
    }
}
