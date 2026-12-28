using System;
using System.IO;
using Xunit;

namespace SeasonReview.Tests
{
    // LiveHub also touches the shared cache in the panel tests.
    [CollectionDefinition("MonthBook serial", DisableParallelization = true)]
    public sealed class MonthBookCollection { }

    [Collection("MonthBook serial")]
    public sealed class MonthBookTests : IDisposable
    {
        private readonly string _file = Path.Combine(Path.GetTempPath(), "monthly-" + Guid.NewGuid().ToString("N") + ".json");
        private readonly string _oldFile = MonthBook.File;
        private readonly bool _oldMode = MonthBook.RecapOnly;

        public MonthBookTests()
        {
            MonthBook.File = _file;
            MonthBook.RecapOnly = true;
        }

        public void Dispose()
        {
            MonthBook.File = _oldFile;
            MonthBook.RecapOnly = _oldMode;
            if (File.Exists(_file)) File.Delete(_file);
        }

        private static SeasonData Read(DateTime date, int apps, int goals, double rating = 7, string save = "Bradford")
        {
            var data = new SeasonData
            {
                Career = save, CareerStart = "2026-07-01", Club = "City", Season = "2026/27", Date = date,
            };
            data.Players.Add(new PlayerSeason
            {
                Name = "Sam", PersonId = 19, Appearances = apps, Minutes = apps * 80,
                Goals = goals, Assists = apps / 2, AverageRating = rating,
            });
            return data;
        }

        [Fact]
        public void FirstReadMidMonthIsTeamOnlyThenNextFullMonthUsesDifferences()
        {
            var august = new DateTime(2026, 8, 19);
            Assert.Empty(MonthBook.Update(Read(august, 3, 2)));
            Assert.Empty(MonthBook.Update(Read(august.AddDays(7), 4, 3)));
            Assert.Empty(MonthBook.Update(Read(new DateTime(2026, 9, 1), 4, 3)));
            MonthBook.Update(Read(new DateTime(2026, 9, 20), 6, 4));
            var month = Assert.Single(MonthBook.Update(Read(new DateTime(2026, 10, 1), 8, 5, 7.25)));
            Assert.Equal("2026-09", month.month);
            Assert.False(month.current);
            var line = Assert.Single(month.players);
            Assert.Equal(4, line.apps);
            Assert.Equal(2, line.goals);
            Assert.Equal(2, line.assists);
            Assert.Equal(320, line.minutes);
            Assert.Equal(7.5, line.rating.Value, 2);
        }

        [Fact]
        public void MonthFirstReadAfterItsMatchStartsFromTheLastReadBeforeIt()
        {
            SeasonData With(DateTime date, int apps, int goals, params DateTime[] matches)
            {
                var d = Read(date, apps, goals);
                foreach (var at in matches) d.Matches.Add(new MatchResult { Date = at });
                return d;
            }
            DateTime a28 = new(2027, 4, 28), m1 = new(2027, 5, 1);
            MonthBook.Update(With(new DateTime(2027, 4, 1), 40, 20));
            MonthBook.Update(With(new DateTime(2027, 4, 30), 42, 21, a28));
            var got = MonthBook.Update(With(new DateTime(2027, 5, 3), 43, 23, a28, m1));
            Assert.Equal(1, Assert.Single(got.Find(m => m.month == "2027-05").players).apps);
            var april = Assert.Single(got.Find(m => m.month == "2027-04").players);
            Assert.Equal(2, april.apps);
            Assert.Equal(1, april.goals);
        }

        [Fact]
        public void LastReadBeforeAMissedMatchIsNotTheNewMonthsStart()
        {
            var d1 = Read(new DateTime(2027, 4, 1), 40, 20); MonthBook.Update(d1);
            MonthBook.Update(Read(new DateTime(2027, 4, 20), 41, 20));
            var d = Read(new DateTime(2027, 5, 3), 43, 23);
            d.Matches.Add(new MatchResult { Date = new DateTime(2027, 4, 28) });
            d.Matches.Add(new MatchResult { Date = new DateTime(2027, 5, 1) });
            Assert.DoesNotContain(MonthBook.Update(d), m => m.month == "2027-05");
        }

        [Fact]
        public void NoBaselineNoPlayerAndNoBridgingMissingMonths()
        {
            var first = new DateTime(2026, 8, 1);
            MonthBook.Update(Read(first, 1, 0));
            var next = Read(first.AddMonths(1), 2, 1);
            next.Players.Add(new PlayerSeason { Name = "Transfer", Appearances = 18, Goals = 10 });
            Assert.Equal("Sam", Assert.Single(Assert.Single(MonthBook.Update(next)).players).name);
            var result = MonthBook.Update(Read(first.AddMonths(3), 12, 9));
            Assert.DoesNotContain(result, m => m.month == "2026-09");
        }

        [Fact]
        public void AFirstReadAfterAnOfficialMatchCannotCloseThePreviousMonth()
        {
            var first = new DateTime(2026, 8, 1);
            MonthBook.Update(Read(first, 1, 0));
            var next = Read(first.AddMonths(1).AddDays(2), 6, 4);
            next.Matches.Add(new MatchResult { Date = first.AddMonths(1), GoalsFor = 2 });
            Assert.Empty(MonthBook.Update(next));
        }

        [Fact]
        public void SaveSwitchAndRestartKeepIndependentStartsAndRespectDiskGuard()
        {
            var first = new DateTime(2026, 12, 1);
            using (DiskWrites.Forbid("panel"))
            {
                MonthBook.Update(Read(first, 10, 2));
                Assert.False(File.Exists(_file));
            }
            MonthBook.Flush();
            Assert.True(File.Exists(_file));
            MonthBook.Update(Read(first, 4, 3, save: "B"));
            MonthBook.File = null; // force a reload from the original file
            MonthBook.Update(Read(first, 5, 0, save: "C"));
            MonthBook.File = _file;
            var a = MonthBook.Update(Read(first.AddMonths(1), 14, 4));
            var b = MonthBook.Update(Read(first.AddMonths(1), 5, 4, save: "B"));
            Assert.Equal(2, Assert.Single(Assert.Single(a).players).goals);
            Assert.Equal(1, Assert.Single(Assert.Single(b).players).goals);
        }

        [Fact]
        public void DashboardSwitchAndReloadKeepIndependentMonthStarts()
        {
            MonthBook.RecapOnly = false;
            var first = new DateTime(2026, 12, 1);
            MonthBook.Update(Read(first, 10, 2));
            MonthBook.Update(Read(first, 4, 3, save: "B"));
            var a = MonthBook.Update(Read(first.AddDays(7), 12, 4));
            Assert.Equal(2, Assert.Single(Assert.Single(a).players).goals);

            var copy = Read(first, 8, 7);
            copy.CareerStart = "2026-07-02";
            MonthBook.Update(copy);
            MonthBook.File = null;
            MonthBook.Update(Read(first, 1, 0, save: "C"));
            MonthBook.File = _file;
            var b = MonthBook.Update(Read(first.AddMonths(1), 5, 4, save: "B"));
            a = MonthBook.Update(Read(first.AddMonths(1), 14, 5));
            Assert.Equal(1, Assert.Single(Assert.Single(b).players).goals);
            Assert.Equal(3, Assert.Single(Assert.Single(a).players).goals);
        }

        [Fact]
        public void DashboardReadsLegacyMonthAfterOpeningAnotherSaveFirst()
        {
            MonthBook.RecapOnly = false;
            File.WriteAllText(_file, "{\"Key\":\"Bradford|City|2026/27\",\"Months\":{\"2026-08\":{\"Date\":\"2026-08-01\"," +
                "\"Players\":{\"19\":{\"Name\":\"Sam\",\"Apps\":3,\"Goals\":1,\"RatingSum\":21}}}}}");
            var first = new DateTime(2026, 8, 1);
            MonthBook.Update(Read(first, 4, 2, save: "B"));
            var live = MonthBook.Update(Read(first.AddMonths(1), 6, 4));
            Assert.Equal(3, Assert.Single(Assert.Single(live).players).goals);
        }

        [Fact]
        public void PanelIncludesEarlierMonthsAndNeverRewindsTheCache()
        {
            var first = new DateTime(2026, 7, 1);
            for (int i = 0; i < 6; i++) MonthBook.Update(Read(first.AddMonths(i), i * 4, i));
            var today = Read(first.AddMonths(6), 24, 6);
            Assert.Equal(4, MonthBook.Update(today).Count);
            Assert.Equal(6, MonthBook.ForPanel(today).Count);
            var saved = File.ReadAllText(_file);
            MonthBook.ForPanel(Read(first, 0, 0));
            Assert.Equal(saved, File.ReadAllText(_file));
            Assert.Equal(6, MonthBook.ForPanel(today).Count);
        }

        [Fact]
        public void StoredMonthWithoutAppearancesCanStillBeSelected()
        {
            var first = new DateTime(2026, 7, 1);
            MonthBook.Update(Read(first, 0, 0));
            var next = Read(first.AddMonths(1), 0, 0);
            Assert.Empty(MonthBook.Update(next));
            var closed = Assert.Single(MonthBook.ForPanel(next));
            Assert.Equal("2026-07", closed.month);
            Assert.Empty(closed.players);
        }

        [Fact]
        public void ImplausibleRatingDifferenceIsNotReplacedByTheSeasonAverage()
        {
            var first = new DateTime(2026, 8, 1);
            MonthBook.Update(Read(first, 1, 0, 2));
            var next = Read(first.AddMonths(1), 2, 1, 5.5);
            MonthBook.Update(next);
            var player = Assert.Single(Assert.Single(MonthBook.ForPanel(next)).players);
            Assert.Equal(1, player.goals);
            Assert.Null(player.rating);
        }

        [Fact]
        public void BoundaryWaitsForIdleOnceAcrossRewindsAndIsIndependentPerSave()
        {
            var plan = new MonthReadPlan();
            var old = new DateTime(2026, 12, 30);
            var next = new DateTime(2027, 1, 2);
            plan.Observe("A", old);
            Assert.False(plan.Pending);
            plan.Observe("A", next);
            Assert.False(plan.TryBegin(idle: false, alreadyTried: false));
            Assert.True(plan.TryBegin(idle: true, alreadyTried: false));
            Assert.False(plan.TryBegin(idle: true, alreadyTried: false));
            Assert.True(plan.Complete("A", next));
            Assert.False(plan.Complete("A", next.AddDays(1)));
            plan.Leave();
            plan.Observe("A", old);
            plan.Observe("A", next);
            Assert.False(plan.Pending);
            plan.Observe("B", old);
            plan.Observe("B", next);
            Assert.True(plan.TryBegin(idle: true, alreadyTried: false));
            Assert.True(plan.Complete("B", next));
        }

        [Fact]
        public void AProvisionalIdentityCanBeCompletedButKnownStartsNeverMix()
        {
            var plan = new MonthReadPlan();
            var now = new DateTime(2026, 10, 1);
            plan.Observe("A|-", now.AddDays(-1));
            plan.Observe("A|-", now);
            Assert.True(plan.TryBegin(idle: true, alreadyTried: false));
            Assert.True(plan.Matches("A|2026-07-01"));
            Assert.False(plan.Matches("B|2026-07-01"));
            Assert.True(plan.Complete("A|2026-07-01", now));
            Assert.False(plan.Matches("A|2026-07-02"));
            Assert.False(plan.Pending);
        }

        [Fact]
        public void LegacyDashboardSlotIsPreservedWithoutGuessingItsSaveStart()
        {
            var first = new DateTime(2026, 8, 1);
            MonthBook.RecapOnly = false;
            MonthBook.Update(Read(first, 3, 1));
            MonthBook.RecapOnly = true;
            Assert.Empty(MonthBook.Update(Read(first.AddMonths(1), 4, 2)));
            MonthBook.RecapOnly = false;
            var live = MonthBook.Update(Read(first.AddMonths(1), 6, 4));
            Assert.Equal(3, Assert.Single(Assert.Single(live).players).goals);
            MonthBook.RecapOnly = true;
            var recap = MonthBook.Update(Read(first.AddMonths(2), 6, 3));
            Assert.Equal(1, Assert.Single(Assert.Single(recap).players).goals);
        }

        [Fact]
        public void ManualReadWinsAndPersistedTicketSuppressesAnotherAttempt()
        {
            var plan = new MonthReadPlan();
            var now = new DateTime(2026, 10, 1);
            plan.Observe("A", now.AddDays(-1));
            Assert.True(plan.Complete("A", now));
            Assert.False(plan.Pending);
            plan.Observe("A", now.AddMonths(1));
            Assert.False(plan.TryBegin(idle: true, alreadyTried: true));
            Assert.False(plan.Complete("A", now.AddMonths(1)));
        }
    }
}
