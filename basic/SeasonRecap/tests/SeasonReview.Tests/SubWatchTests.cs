using System.Collections.Generic;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>sub-seen-v1 (PC 12-25): FM gives neither the minute on nor the minute off, and the card still has to name who came on for whom.</summary>
    public class SubWatchTests
    {
        private static LiveMatch.Man M(string n, bool gone = false, int? on = null, int? off = null, double pos = 0) =>
            new() { name = n, gone = gone ? true : null, on = on, off = off, x = pos > 0 ? new Dictionary<string, double> { ["Position"] = pos } : null };
        private static List<LiveMatch.Man> Eleven(params string[] gone) => Enumerable.Range(1, 11).Select(i => M("S" + i, gone.Contains("S" + i), pos: 1 << i)).ToList();
        private static string Said(List<SubBatch> q) => string.Join(" ", q.SelectMany(b => b.Pairs.Select(p => b.Minute + ":" + p.Out.name + ">" + p.In.name)));
        private static void Read(SubSide s, List<LiveMatch.Man> men, int clock, List<SubBatch> q, List<LiveMatch.Inc> ev = null, bool restart = false, bool enabled = true) => s.Read(new List<LiveMatch.Man>(men), true, enabled, restart, clock, ev, q);   // every match read brings a new list

        [Fact]
        public void NoMinutesFromFmStillMakesOnePair()
        {
            var s = new SubSide(); var q = new List<SubBatch>();
            Read(s, Eleven(), 10, q); Read(s, Eleven(), 54, q); Assert.Empty(q);
            var men = Eleven("S7"); men.Add(M("B1"));
            Read(s, men, 55, q); Assert.Empty(q);   // more men may still come
            Read(s, men, 56, q); Assert.Equal("55:S7>B1", Said(q));
            Read(s, men, 57, q); Read(s, men, 80, q); Assert.Equal("55:S7>B1", Said(q));   // once
        }

        [Fact]
        public void ThreeAtOnceFollowTheEventsThenThePlace()
        {
            var s = new SubSide(); var q = new List<SubBatch>(); Read(s, Eleven(), 10, q);
            var men = Eleven("S3", "S7", "S9"); men.AddRange(new[] { M("B1", pos: 1 << 9), M("B2", pos: 1 << 3), M("B3", pos: 1 << 3) });
            var ev = new List<LiveMatch.Inc> { new() { type = "41", p = "S7", p2 = "B3", time = "58'" }, new() { type = "1", p = "S3", p2 = "B1", time = "20'" } };
            Read(s, men, 59, q, ev); Assert.Equal("58:S7>B3", Said(q)); Read(s, men, 60, q, ev);
            Assert.Equal(new[] { "58:S7>B3", "59:S3>B2", "59:S9>B1" }, Said(q).Split(' ').OrderBy(x => x));
        }

        [Fact]
        public void ChangesAMinuteApartGoIntoOneBar()
        {
            SubBatch B(int minute, bool home, params string[] on) { var b = new SubBatch { Home = home, Minute = minute }; foreach (var n in on) b.Pairs.Add((M("x" + n), M(n))); return b; }
            var first = B(58, true, "A"); var q = new List<SubBatch> { first, B(59, true, "B", "C"), B(58, false, "D"), B(64, true, "E") };
            first.Join(q, new LiveMatch.Detail { time = "60" });
            Assert.Equal(new[] { "A", "B", "C" }, first.Pairs.Select(p => p.In.name)); Assert.Equal(3, q.Count);
            var full = B(70, true, "1", "2", "3"); q = new List<SubBatch> { full, B(70, true, "4", "5", "6") }; full.Join(q, new LiveMatch.Detail { time = "70" });
            Assert.Equal(3, full.Pairs.Count); Assert.Equal(2, q.Count);
        }

        [Fact]
        public void AShortListOrAReturningStarterIsNoSub()
        {
            var s = new SubSide(); var q = new List<SubBatch>();
            Read(s, Eleven().Take(9).ToList(), 1, q); Read(s, Eleven(), 2, q); Assert.Empty(q);
            Read(s, Eleven("S4"), 30, q); Read(s, Eleven(), 31, q); Assert.Empty(q);
            var men = Eleven("S5"); men.Add(M("B1")); Read(s, men, 60, q); Read(s, men, 61, q); Assert.Equal("60:S5>B1", Said(q));
        }

        [Fact]
        public void OpenedLateOrSentOffSaysNothing()
        {
            var s = new SubSide(); var q = new List<SubBatch>(); var men = Eleven("S5"); men.Add(M("B1"));
            Read(s, men, 70, q); Read(s, men, 71, q); Assert.Empty(q);
            men = Eleven("S5"); men.Add(M("B1")); men[1].red = true; Read(s, men, 72, q); Assert.Empty(q);
        }

        [Fact]
        public void MinutesFromFmWinAndHalfTimeIsForty6()
        {
            var s = new SubSide(); var q = new List<SubBatch>(); Read(s, Eleven(), 10, q);
            var men = Eleven(); men[6].off = 61; men.Add(M("B1", on: 61)); Read(s, men, 63, q); Read(s, men, 63, q); Assert.Equal("61:S7>B1", Said(q));
            q.Clear(); men = Eleven("S2"); men[6].off = 61; men.Add(M("B1", on: 61)); men.Add(M("B2"));
            Read(s, men, 45, q, restart: true); Read(s, men, 45, q, restart: true); Assert.Equal("46:S2>B2", Said(q)); Assert.True(q[0].Restart);
        }

        // PC 12-26, WHU 0-3 BIR 81': Lund (DL) > Buchanan, Vicente (AMR) > Roberts, Stansfield (ST) > Vázquez came out crossed.
        private static readonly int[] Bits = { 1, 4, 16, 16, 8, 128, 1024, 1024, 2048, 4096, 16384 };   // GK DR DC DC DL DM MC MC AMR AML ST
        private static List<LiveMatch.Man> Placed(bool lost, params int[] gone) => Enumerable.Range(0, 11).Select(i => M("S" + (i + 1), gone.Contains(i + 1), pos: lost && gone.Contains(i + 1) ? 0 : Bits[i])).ToList();
        private const string Right = "81:S11>Vázquez 81:S5>Buchanan 81:S9>Roberts";
        private static string Sorted(List<SubBatch> q) => string.Join(" ", Said(q).Split(' ').OrderBy(x => x, System.StringComparer.Ordinal));

        [Fact]
        public void ThreeAtOnceFollowThePlaceEvenWhenFmDropsItForTheMenWhoLeft()
        {
            var s = new SubSide(); var q = new List<SubBatch>(); Read(s, Placed(true), 10, q);
            var men = Placed(true, 5, 9, 11); men.AddRange(new[] { M("Buchanan", pos: 8), M("Roberts", pos: 2048), M("Vázquez", pos: 16384) });
            Read(s, men, 81, q); Read(s, men, 81, q); Assert.Equal(Right, Sorted(q));
        }

        [Fact]
        public void PlacesAndMenThatArriveLateAreWaitedFor()
        {
            var s = new SubSide(); var q = new List<SubBatch>(); Read(s, Placed(true), 10, q);
            var men = Placed(true, 11); men.Add(M("Buchanan")); Read(s, men, 81, q); Assert.Empty(q);
            men = Placed(true, 5, 9, 11); men.AddRange(new[] { M("Buchanan"), M("Roberts"), M("Vázquez") }); Read(s, men, 81, q); Read(s, men, 81, q); Assert.Empty(q);
            men = Placed(true, 5, 9, 11); men.AddRange(new[] { M("Buchanan", pos: 8), M("Roberts", pos: 2048), M("Vázquez", pos: 16384) }); Read(s, men, 82, q); Assert.Equal(Right, Sorted(q));
        }

        [Fact]
        public void AnotherShapeTakesTheNearestPlacesAndNoPlacesStillSaySomething()
        {
            var s = new SubSide(); var q = new List<SubBatch>(); Read(s, Placed(true), 10, q);
            var men = Placed(true, 5, 11); men.AddRange(new[] { M("Ten", pos: 8192), M("Wing", pos: 64) }); Read(s, men, 70, q); Read(s, men, 70, q);
            Assert.Equal("70:S11>Ten 70:S5>Wing", Sorted(q));
            s.Reset(); q.Clear(); Read(s, Placed(true), 10, q);
            men = Placed(true, 5, 11); men.AddRange(new[] { M("A"), M("B") }); for (int i = 0; i < 3; i++) Read(s, men, 70, q); Assert.Empty(q);
            Read(s, men, 70, q); Assert.Equal(2, q.Sum(b => b.Pairs.Count));
        }

        [Fact]
        public void FmPositionTextBecomesPlaceBits()
        {
            Assert.Equal(8 | 16 | 64, SubSide.Listed("D (LC), WB (L)"));
            Assert.Equal(4 | 32 | 128 | 1024, SubSide.Listed("D/WB (R), DM, M (C)"));
            Assert.Equal(1024 | 8192 | 16384, SubSide.Listed("M/AM (C), ST (C)"));
            Assert.Equal(1, SubSide.Listed("GK")); Assert.Equal(0, SubSide.Listed(null));
        }
    }
}
