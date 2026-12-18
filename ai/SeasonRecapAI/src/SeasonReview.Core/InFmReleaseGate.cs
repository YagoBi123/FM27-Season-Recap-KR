using System;
using System.Text.Json;

namespace SeasonReview
{
    // One value-only decision per overlay frame. No FM object, worker or wall-clock timer.
    internal struct InFmReleaseGate
    {
        internal const int UntilFinal = 7200; // existing wire sentinel, never a timeout
        internal int Home, Away;
        internal DateTime SeenAt;
        internal bool StatsHeld { get; private set; }
        internal bool Reversed { get; private set; }
        private int _seenHome, _seenAway;
        private long _seenMs, _detailVersion;
        private bool _haveScore, _awaitCorrection;

        internal void Observe(int h, int a, long nowMs, DateTime utc, int delay, bool final, long fullRead, bool replay = false)
        {
            Reversed = false;
            if (replay && _haveScore)
            {
                // Neither release nor confirm a reduction on replay clock reversal.
                // replay-rise-v1 (Fable c36e R-1): with no spoiler delay, a plain RISE during a replay is released at once,
                //   so a goal that lands while FM is in replay can pair with its popup.
                if (delay <= 0 && h >= 0 && a >= 0 && h >= Home && a >= Away && (h > Home || a > Away))
                {
                    Home = h; Away = a;
                    if (h != _seenHome || a != _seenAway) { _seenHome = h; _seenAway = a; _seenMs = nowMs; SeenAt = utc; }
                }
                StatsHeld = delay > 0 && (StatsHeld || h != Home || a != Away);
                return;
            }
            if (h < 0 || a < 0)
            {
                // A missing field neither confirms VAR nor authorizes a pending score.
                StatsHeld = delay > 0 && !final;
                return;
            }
            if (!_haveScore)
            {
                _haveScore = true;
                Home = h; Away = a;
                if (delay == UntilFinal && !final && (h > 0 || a > 0))
                    Home = Away = -1; // joined mid-match, no released numbers
                _seenHome = h; _seenAway = a; _seenMs = nowMs; SeenAt = utc;
            }
            if (h != _seenHome || a != _seenAway)
            {
                // A score tick can roll back while the old player rows and table are
                // still in the same mutable detail. Require a new full read in that case.
                Reversed = h < _seenHome || a < _seenAway;
                if (delay > 0 && Reversed && fullRead == _detailVersion)
                    _awaitCorrection = true;
                _seenHome = h; _seenAway = a; _seenMs = nowMs; SeenAt = utc;
            }
            if (fullRead != _detailVersion || delay <= 0 || final) _awaitCorrection = false;
            _detailVersion = fullRead;
            // Accept reductions immediately without also releasing a rise on the opposite side.
            Home = Math.Min(Home, h); Away = Math.Min(Away, a);
            if (h == 0 && a == 0) Home = Away = 0;
            bool hold = delay > 0 && (h > Home || a > Away) &&
                (delay == UntilFinal ? !final : nowMs - _seenMs < delay * 1000L);
            if (!hold) { Home = h; Away = a; }
            StatsHeld = hold || _awaitCorrection;
        }

        // On the HTTP thread only. Read the setting before publishing that packet's
        // coin data. Malformed or absent settings must not disable an active hold.
        internal static int ReadDelay(string raw) => ReadDelay(raw, null);

        internal static int ReadDelay(string raw, JsonDocument borrowed)
        {
            if (raw == null || !raw.Contains("\"spoil\"", StringComparison.Ordinal)) return -1;
            try
            {
                using var owned = borrowed == null ? JsonDocument.Parse(raw) : null;
                var root = (borrowed ?? owned).RootElement;
                if (root.ValueKind != JsonValueKind.Object || !root.TryGetProperty("spoil", out var sp)) return -1;
                if (sp.ValueKind == JsonValueKind.String && string.Equals(sp.GetString(), "ft", StringComparison.OrdinalIgnoreCase))
                    return UntilFinal;
                if (sp.ValueKind == JsonValueKind.Number && sp.TryGetInt32(out int sec))
                    return Math.Clamp(sec, 0, 30);
                return sp.ValueKind == JsonValueKind.False ? 0 : -1;
            }
            catch (JsonException) { return -1; }
            catch (InvalidOperationException) { return -1; }
        }
    }
}
