using System;
using System.Globalization;
using System.Runtime.CompilerServices;
using System.Threading;

namespace SeasonReview
{
    // Synchronous regions only. A scope must begin and end on the same managed thread.
    // Counts allocations, not live memory, native resources or unrelated frames.
    internal static class LiveAlloc
    {
        internal const int Flags = 0, Tick = 1, Full = 2, Reader = 3, Http = 4,
            Pp = 5, Shape = 6, Queue = 7, Scorer = 8, Native = 9, Push = 10, Coin = 11,
            Bottom = 12, Move = 13, Pitch = 14, Bar = 15, Inbox = 16, Goal = 17;
        private static readonly string[] Labels = { "flags", "tick", "full", "reader", "http",
            "pp", "ppShape", "queue", "scorer", "native", "push", "coin",
            "fmbottom", "move", "pitch", "bar", "inbox", "goal" };
        private static readonly long[] Totals = new long[Labels.Length];
        private static volatile int _epoch; // odd while perf is enabled
        private static volatile bool _unavailable;

        internal static void Enable(bool enabled)
        {
            if (((_epoch & 1) != 0) == enabled) return;
            if (enabled)
            {
                for (int i = 0; i < Totals.Length; ++i) Interlocked.Exchange(ref Totals[i], 0);
                _unavailable = false;
            }
            _epoch = unchecked(_epoch + 1);
        }

        [MethodImpl(MethodImplOptions.AggressiveInlining)]
        internal static Scope Measure(int site)
        {
            int epoch = _epoch;
            return (epoch & 1) == 0 || _unavailable ? default : new Scope(site, epoch);
        }

        private static long Sample()
        {
            try { return GC.GetAllocatedBytesForCurrentThread(); }
            catch (Exception) { _unavailable = true; return 0; }
        }

        internal readonly struct Scope : IDisposable
        {
            private readonly int _site, _started;
            private readonly long _before;

            internal Scope(int site, int epoch)
            {
                _site = site;
                _started = epoch;
                _before = Sample();
            }

            [MethodImpl(MethodImplOptions.AggressiveInlining)]
            public void Dispose()
            {
                if (_started == 0 || _started != _epoch || _unavailable) return;
                long delta = Sample() - _before;
                if (delta > 0) Interlocked.Add(ref Totals[_site], delta);
            }
        }

        // Consume each completed interval once. Late worker completions belong to the next interval.
        internal static string TakeTop()
        {
            if (_unavailable) return "n/a";
            long a = 0, b = 0, c = 0;
            int ia = 0, ib = 0, ic = 0;
            for (int i = 0; i < Totals.Length; ++i)
            {
                long n = Interlocked.Exchange(ref Totals[i], 0);
                if (n > a) { c = b; ic = ib; b = a; ib = ia; a = n; ia = i; }
                else if (n > b) { c = b; ic = ib; b = n; ib = i; }
                else if (n > c) { c = n; ic = i; }
            }
            static string Item(int id, long n) => Labels[id] + ":" + n.ToString(CultureInfo.InvariantCulture);
            return a == 0 ? "none" : Item(ia, a) + (b > 0 ? "," + Item(ib, b) : "") + (c > 0 ? "," + Item(ic, c) : "");
        }
    }
}
