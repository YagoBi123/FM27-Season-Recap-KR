namespace SeasonReview
{
    // Use one instance per goal view. The main thread supplies monotonic milliseconds.
    internal sealed class OverlayPanelRetry
    {
        private int _failures;
        private long _retryAt;
        internal bool Stopped => _failures >= 2;
        internal bool NeedsBaseline { get; private set; }
        internal bool CanRun(long now) => !Stopped && now >= _retryAt;

        internal void Reset()
        {
            _failures = 0;
            _retryAt = 0;
            NeedsBaseline = false;
        }

        internal void Fail(long now)
        {
            if (Stopped) return;
            ++_failures;
            _retryAt = now + 1000;
            NeedsBaseline = !Stopped;
        }

        // Do not consume a stale pre-goal screen as the baseline during a spoiler hold.
        // The first complete, released score is sampled silently. A successful retry does
        // not restore the per-fixture retry allowance.
        internal bool TakeBaseline(int home, int away, int liveHome, int liveAway)
        {
            if (!NeedsBaseline || home < 0 || away < 0 || home != liveHome || away != liveAway) return false;
            NeedsBaseline = false;
            return true;
        }
    }
}
