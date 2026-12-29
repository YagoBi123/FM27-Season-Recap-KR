using System;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private readonly OverlayFixtureSession _overlaySession = new();
        private string OverlayMatchKey => _overlaySession.Key;
        private int OverlayMatchSerial => _overlaySession.Serial;
        private LiveMatch.Detail _overlayLastFinish;

        private void ObserveOverlaySession()
        {
            // FullTimeNow may linger for 75 seconds into the next fixture. Consume its edge
            // once, even if the old and new fixture have identical names and no date.
            var ft = LiveMatch.FullTimeNow;
            if (!ReferenceEquals(ft, _overlayLastFinish))
            {
                _overlayLastFinish = ft;
                if (ft != null && IsMatchFinished(ft.done, ft.period, ft.time))
                    _overlaySession.Finish(ft.date, ft.home, ft.away, ft.mineHome);
            }

            var m = LiveMatch.MatchNow;
            if (m == null) return;
            bool replay = string.Equals(m.replay, "True", StringComparison.OrdinalIgnoreCase);
            bool opening = _overlaySession.Ended && !m.done && FirstMinuteNumber(m.time) is >= 0 and <= 5 &&
                Whole(m.hs) == 0 && Whole(m.@as) == 0 && OpeningPeriod(m.period);
            if (!_overlaySession.Observe(m.date, m.home, m.away, m.mineHome, replay,
                LiveMatchOver(m.done, m.period, m.time), opening)) return;

            // A reloaded save can play precisely the same fixture again. Only a new web hint counts.
            if (opening) LiveServer.ClearClubGoal();
            // Old document data belongs to the previous fixture. Invalidate cheap state
            // here; each piece performs its own normal cleanup in its guarded tick.
            _igSpoilHome = _igSpoilAway = null;
            _igSpoilH = _igSpoilA = -1;
            _igHomeRaw = _igAwayRaw = null;
            _igHs = _igAs = -1;
            _igNextLook = _scorerNextLook = _infoNextData = _ppNextData = default;
            _scorerHomeRaw = _scorerAwayRaw = _scorerMatchKey = null;
            _scorerHs = _scorerAs = -1;
            _scorerPendingGoal = false;
            _infoHomeRaw = _infoAwayRaw = _ppHomeRaw = _ppAwayRaw = null;
            _infoHasStats = _infoHasTable = false;

            // These existing retries otherwise use just two names. Reset once at this
            // boundary, even if a piece is switched off. Do not touch board/placement state.
            _ppBroken = _infoBroken = _pkBroken = false;
            _ppErrCount = _infoErrCount = _pkErrCount = 0;
            _ppRetryAt = _infoRetryAt = _pkRetryAt = default;
            ResetGoalRecovery();
        }

        partial void ResetGoalRecovery();

        private static bool OpeningPeriod(string p) =>
            string.IsNullOrEmpty(p) || p.Equals("1st", StringComparison.OrdinalIgnoreCase) ||
            p.Equals("1H", StringComparison.OrdinalIgnoreCase) || p.Equals("전반", StringComparison.Ordinal) ||
            p.Equals("전반전", StringComparison.Ordinal) || p.Equals("1", StringComparison.Ordinal) ||
            p.IndexOf("First", StringComparison.OrdinalIgnoreCase) >= 0 &&
            p.IndexOf("Extra", StringComparison.OrdinalIgnoreCase) < 0;
    }
}
