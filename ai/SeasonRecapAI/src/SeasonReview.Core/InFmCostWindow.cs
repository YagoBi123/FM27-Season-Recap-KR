using System;
using System.Diagnostics;

namespace SeasonReview
{
    // One owner. Fixed memory, nearest-rank upper edges. No sorting or sample loss at high FPS.
    internal sealed class InFmCostWindow
    {
        private sealed class Histogram
        {
            // 0.01 ms through 50 ms, then 0.1 ms through 250 ms, then 1 ms through 1 s.
            // An extreme percentile in the overflow bucket reports the observed maximum.
            private readonly int[] _bins = new int[7752];
            private int _count;
            private double _max;

            internal void Add(double ms)
            {
                if (!double.IsFinite(ms) || ms < 0) return;
                int index = ms <= 50 ? (int)Math.Ceiling(ms * 100)
                    : ms <= 250 ? 4500 + (int)Math.Ceiling(ms * 10)
                    : ms <= 1000 ? 6750 + (int)Math.Ceiling(ms) : 7751;
                ++_bins[index];
                ++_count;
                if (ms > _max) _max = ms;
            }

            internal double Rank(int percent)
            {
                if (_count == 0) return double.NaN;
                int remaining = (int)(((long)_count * percent + 99) / 100);
                for (int i = 0; i < _bins.Length; ++i)
                    if ((remaining -= _bins[i]) <= 0)
                        return i <= 5000 ? i / 100d : i <= 7000 ? (i - 4500) / 10d
                            : i <= 7750 ? i - 6750 : _max;
                return _max;
            }

            internal void Clear()
            {
                _count = 0;
                _max = 0;
                Array.Clear(_bins, 0, _bins.Length);
            }
        }

        private readonly Histogram _work = new(), _fm = new();
        internal int Frames, PanelsCreated, DocumentsCreated;
        internal long UpdateTicks, PanelTicks, CallbackTicks, MaxTicks;
        internal double P95 => _work.Rank(95);
        internal double FrameP50 => _fm.Rank(50);
        internal double FrameP95 => _fm.Rank(95);
        internal static double Ms(long ticks) => ticks * 1000d / Stopwatch.Frequency;

        // Panel.Tick is inside Update. Only outermost UI callbacks outside Update add time.
        internal void Record(long update, long panel, long externalUi, double frameMs)
        {
            ++Frames;
            UpdateTicks += update;
            PanelTicks += panel;
            CallbackTicks += externalUi;
            long sum = update + externalUi;
            if (sum > MaxTicks) MaxTicks = sum;
            _work.Add(Ms(sum));
            if (frameMs > 0) _fm.Add(frameMs);
        }

        internal void Reset()
        {
            Frames = PanelsCreated = DocumentsCreated = 0;
            UpdateTicks = PanelTicks = CallbackTicks = MaxTicks = 0;
            _work.Clear();
            _fm.Clear();
        }
    }
}
