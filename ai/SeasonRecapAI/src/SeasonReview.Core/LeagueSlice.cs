using System.Diagnostics;

namespace SeasonReview
{
    // Per read, on the game thread. Leave 2 ms for the last indivisible
    // native call, bookkeeping and the caller. No work saved up between ticks.
    internal sealed class LeagueSlice
    {
        internal const int Teams = 1, ListItems = 3, Polls = 48, Cleanup = 12, Binds = 24;
        internal const int LimitMs = 6, Rows = 8;
        internal static readonly long WorkTicks = Stopwatch.Frequency * (LimitMs - 2) / 1000;
        internal static readonly long RowTicks = Stopwatch.Frequency / 1000;
        private long _start, _worst;
        private int _bound, _path;
        internal int Frames { get; private set; }
        internal int Overruns { get; private set; }
        internal double WorstMs => _worst * 1000.0 / Stopwatch.Frequency;
        internal bool Room => CanStart(Stopwatch.GetTimestamp());
        internal bool CanStart(long now) => now - _start < WorkTicks;

        internal void Begin(long now)
        {
            _start = now;
            _bound = 0; // the path cursor belongs to the scope, not the frame
        }

        // One implicit last slot covers the person id, if present. Advancing
        // only on admission means a yield never repeats or omits a property.
        internal bool TakePath(int paths, long now, out int path)
        {
            path = _path;
            if (_bound >= Binds || !CanStart(now)) return false;
            _bound++;
            _path = path == paths ? 0 : path + 1;
            return true;
        }

        internal static bool CanReadRow(int count, long elapsed) =>
            count < Rows && elapsed < RowTicks;

        internal void End(long now)
        {
            Frames++;
            long elapsed = now - _start;
            if (elapsed > _worst) _worst = elapsed;
            if (elapsed * 1000 > Stopwatch.Frequency * LimitMs) Overruns++;
        }
    }
}
