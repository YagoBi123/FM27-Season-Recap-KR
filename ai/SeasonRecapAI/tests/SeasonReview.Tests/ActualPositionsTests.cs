using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using Xunit;
using static SeasonReview.ActualPositions;

namespace SeasonReview.Tests
{
    public class ActualPositionsTests
    {
        private static readonly Scope Save = new(null, "Test", "2026-07-01", "우리", "2026/27", "2026-12-31");
        private static readonly int[] Four = { 1, 8, 0x100010, 0x200010, 4, 0x100080, 0x200080, 4096, 8192, 2048, 16384 };
        private static readonly int[] Three = { 1, 64, 0x100010, 16, 0x200010, 32, 0x100080, 0x200080, 4096, 2048, 16384 };
        private static readonly int[] Five = { 1, 8, 0x100010, 16, 0x200010, 4, 0x100400, 1024, 0x200400, 0x104000, 0x204000 };

        private static LiveMatch.Detail Match(int[] masks = null)
        {
            var team = (masks ?? Four).Select((mask, i) => new LiveMatch.Man
            {
                name = "선수" + i, no = i + 1, x = new Dictionary<string, double> { ["Position"] = mask }
            }).ToList();
            return new LiveMatch.Detail
            {
                home = "상대", away = "우리", date = "2026-09-01", hs = "2", @as = "1",
                done = true, mineHome = false, aMen = team, gcRun = "run1"
            };
        }

        // All, attack and defence are deliberately different. Our side is the away team.
        private static string Map(double x = -25.84, double y = -25.5, bool ft = false, int count = 11)
        {
            object[][] Rows(double forward) => Enumerable.Range(0, count).Reverse().Select(i => new object[]
            {
                i + 1, "선수" + i, i == 1 ? x : i, i == 1 ? forward : i
            }).ToArray();
            return JsonSerializer.Serialize(new
            {
                date = "2026-09-01", home = "상대", away = "우리", weHome = false, hs = 2, @as = 1, gcRun = "run1",
                ft, key = ft ? "상대|우리|2026-09-01|ft" : null,
                raw = new { len = 105, wid = 68, us = new { all = Rows(-31.5), att = Rows(y), def = Rows(-38.5) } }
            });
        }

        private static Game Sample(int[] masks = null) => Capture(Save, Match(masks), Map());

        [Fact]
        public void UsesOurMetresAndSelectedPhaseWithAnInclusiveSixMetreBoundary()
        {
            var games = new[] { Sample() };
            var lb = Summarize(games).rows.Single(r => r.pos == "LB");
            Assert.Equal(6d, lb.forward, 7);
            Assert.Equal(0d, lb.right, 7);
            Assert.Equal(.12, lb.bx, 7);
            Assert.Equal(.20, lb.by, 7);
            Assert.True(lb.hot);
            Assert.Contains("6m 앞", lb.line);
            var back = Summarize(games, phase: "def").rows.Single(r => r.pos == "LB");
            Assert.Equal(-7d, back.forward, 7);
            Assert.Contains("뒤", back.line);
            var close = Summarize(games, phase: "all").rows.Single(r => r.pos == "LB");
            Assert.False(close.hot);
            Assert.Contains("기준 자리와 일치", close.line);
            var justBelow = Capture(Save, Match(), Map(y: -25.51));
            var near = Summarize(new[] { justBelow }).rows.Single(r => r.pos == "LB");
            Assert.False(near.hot);
            Assert.Contains("5.9m", near.line);
        }

        [Fact]
        public void AveragesEachPlayersCoordinatesInTheSameSlotBeforeMeasuringDistance()
        {
            var a = Capture(Save, Match(), Map(x: -23.84, y: -29.5));
            var b = Capture(Save, Match(), Map(x: -21.84, y: -27.5)) with { Date = "2026-09-03" };
            var c = Sample() with { Date = "2026-08-30" };
            c.Players[1] = c.Players[1] with { Name = "다른 선수" };
            var board = Summarize(new[] { b, a, c });
            var lb = board.rows.Single(r => r.pos == "LB");
            Assert.Equal(3, board.n);
            Assert.Equal(2, lb.n);
            Assert.Equal(3d, lb.forward, 7);
            Assert.Equal(3d, lb.right, 7);
            Assert.Equal(Math.Sqrt(18), lb.dist, 7);
            Assert.Contains("안쪽", lb.line);
            Assert.Equal(11, board.rows.Length);
            Assert.True(board.rows[0].dist >= board.rows[1].dist);
        }

        [Fact]
        public void SeparatesThreeFiveAndDifferentFourBackLayoutsAndFiltersAfterWindowing()
        {
            var three = Sample(Three);
            var five = Sample(Five);
            var four = Sample();
            var variant = Sample(Four.Select(x => x == 0x100080 ? 0x100400 : x == 0x200080 ? 0x200400 : x).ToArray());
            Assert.NotEqual(four.Form, variant.Form);
            var history = new[] { five, five, five, five, four, variant, three, three, three }
                .Select((g, i) => g with { Date = $"2026-09-{i + 1:00}" }).ToArray();
            var recent = Summarize(history);
            Assert.Equal(three.Form, recent.form);
            Assert.Equal("5-2-3", recent.forms[0].label);   // form-one-v1: FM counts wing-backs with the defence
            Assert.Equal(3, recent.n);
            Assert.Equal(3, recent.forms.Length);
            Assert.Empty(Summarize(history, form: five.Form).rows);
            Assert.Equal(1, Summarize(history, form: variant.Form).n);
            var season = Summarize(history, season: true);
            Assert.Equal("5-3-2", season.forms[0].label);
            Assert.Equal(five.Form, season.form);
            Assert.Equal(4, season.n);
        }

        [Fact]
        public void PreservesWideAndAsymmetricSlotsOfACompleteEleven()
        {
            var fourTwoFour = new[] { 1, 4, 0x200010, 0x100010, 8, 0x200400, 0x100400, 2048, 4096, 0x204000, 0x104000 };
            var wingBacks = new[] { 1, 32, 0x200010, 16, 0x100010, 64, 256, 0x200400, 0x100400, 512, 16384 };
            var diamond = new[] { 1, 4, 0x200010, 0x100010, 8, 128, 0x200400, 0x100400, 8192, 0x204000, 0x104000 };
            var asym = new[] { 1, 4, 0x200010, 0x100010, 8, 0x100080, 0x200400, 2048, 8192, 4096, 16384 };
            string Shape(int[] masks) => Summarize(new[] { Sample(masks) }).forms.Single().label;
            Assert.Equal("4-2-4", Shape(fourTwoFour));
            Assert.Equal("5-4-1", Shape(wingBacks));
            Assert.Equal("4-1-2-1-2", Shape(diamond));
            Assert.Equal("4-2-3-1", Shape(asym));
            var board = Summarize(new[] { Sample(asym) });
            Assert.True(board.rows.Single(p => p.pos == "CDM").bx < .5);
            Assert.True(board.rows.Single(p => p.pos == "CM").bx > .5);
        }

        [Fact]
        public void RejectsAmbiguousOrIncompleteStartingElevensAndMissingPositions()
        {
            Assert.Null(Sample(Four.Take(10).ToArray()));
            var unusual = (int[])Four.Clone();
            unusual[1] = 512;
            unusual[4] = 256;
            Assert.Null(Sample(unusual)); // two at the back
            Assert.Null(Sample(Four.Select(x => x == 0x200010 ? 0x100010 : x).ToArray()));
            Assert.Null(Sample(Four.Select(x => x == 8 ? 0x4100 : x).ToArray()));
            Assert.Null(Sample(Four.Select(x => x == 8 ? 0 : x).ToArray()));
            var match = Match();
            match.aMen[1].on = 63;
            Assert.Null(Capture(Save, match, Map()));
            match = Match();
            match.aMen[4].name = " ";
            Assert.Null(Capture(Save, match, Map()));
            Assert.Null(Capture(Save, Match(), Map(count: 10)));
            Assert.Empty(Summarize(Array.Empty<Game>()).rows);
        }

        [Fact]
        public void DoesNotBorrowCoordinatesFromAnotherPhaseOrFixture()
        {
            var game = Capture(Save, Match(), Map(y: 120));
            Assert.Empty(Summarize(new[] { game }, phase: "att").rows);
            Assert.Equal(11, Summarize(new[] { game }, phase: "def").rows.Length);
            var match = Match();
            match.date = "2026-09-02";
            Assert.Null(Capture(Save, match, Map()));
            match = Match();
            match.gcRun = "another run";
            Assert.Null(Capture(Save, match, Map()));
            match = Match();
            match.hs = "3";
            Assert.Null(Capture(Save, match, Map()));
            Assert.Null(Capture(Save, Match(), "{}"));
            Assert.Null(Capture(Save with { Club = "상대" }, Match(), Map()));
        }

        [Fact]
        public void FullTimePreviewCountsOnlyOnceAndNoUnfinishedFixtureIsArchived()
        {
            var match = Match();
            match.done = false;
            Assert.Null(Capture(Save, match, Map()));
            var preview = Capture(Save, match, Map(y: -21.5, ft: true));
            var board = Summarize(new[] { Sample() }, preview: preview);
            Assert.Equal(1, board.n);
            Assert.Equal(10d, board.rows.Single(r => r.pos == "LB").forward, 7);
        }

        [Fact]
        public void HistoryIsBoundedAtomicAndScopedToOneSaveClubAndSeason()
        {
            string folder = Path.Combine(Path.GetTempPath(), "actual-position-tests-" + Guid.NewGuid().ToString("N"));
            var scope = Save with { Directory = folder };
            var game = Sample();
            try
            {
                Assert.Empty(Read(scope));
                using (DiskWrites.Forbid("test"))
                    Assert.Throws<InvalidOperationException>(() => Append(scope, game));
                Assert.False(Directory.Exists(folder));
                var start = new DateTime(2026, 9, 1);
                for (int i = 0; i < 40; i++)
                {
                    game = game with { Date = start.AddDays(i).ToString("yyyy-MM-dd") };
                    Assert.True(Append(scope, game));
                }
                Assert.False(Append(scope, game));
                Assert.True(Append(scope, game with { Run = "replay" }));
                var history = Read(scope);
                Assert.Equal(38, history.Length);
                Assert.Equal("replay", history[0].Run);
                Assert.Equal("2026-09-03", history[^1].Date);
                Assert.Equal(1, Read(scope with { Day = "2026-09-03" }).Length);
                Assert.Empty(Read(scope with { Career = "다른 커리어" }));
                Assert.Empty(Read(scope with { Club = "다른 구단" }));
                Assert.Empty(Read(scope with { Season = "2027/28" }));
                Assert.Empty(Directory.GetFiles(folder, "*.tmp", SearchOption.AllDirectories));
            }
            finally
            {
                if (Directory.Exists(folder)) Directory.Delete(folder, true);
            }
        }
    }
}
