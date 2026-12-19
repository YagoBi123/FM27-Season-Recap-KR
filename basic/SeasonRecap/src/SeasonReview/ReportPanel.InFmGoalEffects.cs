using System;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private readonly GoalEffects _goalEffects = new();
        private long GoalEffectSerial => _goalEffects.Serial;
        private bool GoalReaward => _goalEffects.Reaward;
        private int _effectMinute = -1;
        private bool _effectClearCoins, _effectClearCaptions;
        private long _effectClearScorer;   // dip-guard-v1b (Fable N-1): tick of the first lower look; the card clears only if the dip still holds 1.5 s later
        private long _effectAt, _effectNext;
        private string _effectPeriod;
        private int _effectH = -1, _effectA = -1;
        private static bool GoalReplay => string.Equals(LiveMatch.MatchNow?.replay, "True", StringComparison.OrdinalIgnoreCase);
        private static bool GoalShootout(string period, string time) =>
            IsShootoutOrBreak(period, time) || period?.Contains("승부") == true;

        // The two surfaces can poll out of phase. If both scores advanced
        // between polls, prefer the last single edge observed by the frame tick.
        private bool LatestGoalAgainst(bool mineHome, int hs, int away, int previousOur, int previousOpp)
        {
            if ((mineHome ? away : hs) <= previousOpp) return false;
            if ((mineHome ? hs : away) == previousOur) return true;
            var last = _goalEffects.Last;
            return _goalTheirs && last.HasGoal && last.Hs == hs && last.Away == away && last.Home != mineHome;
        }

        // Score observation only. Do not run resolution, decode, build or spend a
        // queue turn here. The panel polls may be 250 ms apart or disabled.
        private void TickGoalEffects()
        {
            if (!_igOn && !_scorerOn && !_coinOn && !_capOn && !_noteOn) return;
            if (LiveMatch.CardNow is not { } c || GoalReplay) return;
            int hs = Whole(c.Hs), away = Whole(c.As);
            if (hs < 0 || away < 0) return;
            long session = OverlayMatchSerial;
            bool reset = _goalEffects.Session != session;
            // Unchanged frames only compare values. Avoid minute formatting,
            // regexes, Trim and release-gate polling on the animation path.
            if (!reset && hs == _goalEffects.Hs && away == _goalEffects.Away && c.Period == _effectPeriod &&
                _effectH == _igSpoilH && _effectA == _igSpoilA &&
                ((hs == _effectH && away == _effectA) || Environment.TickCount64 < _effectNext)) return;
            var score = HoldForSpoiler(DateTime.UtcNow, c);
            _effectNext = Environment.TickCount64 + 200;
            _effectH = Whole(score.Hs);
            _effectA = Whole(score.As);
            _effectPeriod = c.Period;
            int previousOpp = c.MineHome ? _goalEffects.Away : _goalEffects.Hs;
            int previous = c.MineHome ? _goalEffects.Hs : _goalEffects.Away;
            var last = _goalEffects.Last;
            bool quiet = GoalShootout(c.Period, c.Min) || IsHalfTimePeriod(c.Period) || IsFullTimePeriod(c.Period);
            bool rollback = _goalEffects.Observe(session, hs, away, _effectH, _effectA, false, quiet);
            if (last != _goalEffects.Last && _goalEffects.Last.HasGoal)
            {
                int t = LiveMatch.ClockSeconds(c.Min);
                _effectMinute = t < 0 ? -1 : t / 60;
                _effectAt = Environment.TickCount64;
            }
            if (!reset && !rollback) return;
            if (reset)
            {
                _effectMinute = -1;
                _effectAt = 0;
                InFmFjStore.BeginGoalSession();
                StopNativeGoal();
            }
            else
            {
                // Every effect below depends on a real score decrease. A timed-out
                // name search, replay rewind or repeated commentary cannot get here.
                int ours = c.MineHome ? hs : away;
                int opposing = c.MineHome ? away : hs;
                if (ours < previous)
                {
                    var m = LiveMatch.MatchNow;
                    if (m != null) InFmFjStore.RevokeGoals(m.date + "|" + c.Home + "|" + c.Away, ours, previous);
                }
                if (ours < previous || (_goalTheirs && opposing < previousOpp))
                {
                    // Invalidate even a hidden goal that rose and fell between polls.
                    if (_ngRunning)
                    {
                        _ngRefused = _ngSerial;
                        if (ours < previous) _ngWindow.BlockNext = true;
                        if (opposing < previousOpp) _ngWindow.TheirDownAt = Environment.TickCount64;
                        try { DropNativeResult(); } catch (Exception) { StopNativeGoal(); }
                    }
                    if (_scorerPendingGoal || _scorerShowing || _scorerResume || _scorerBind != null)
                    {
                        if (!_scorerPreviewMode && (_scorerHs > hs || _scorerAs > away) && _effectClearScorer == 0) _effectClearScorer = Environment.TickCount64;
                    }
                    // Force both ordinary observers through their rollback branch
                    // this frame. The band alone owns the single withdrawal message.
                    _igNextLook = _scorerNextLook = DateTime.MinValue;
                }
            }
            // Each consumer invalidates its own views inside its existing error
            // boundary, before its first bind or dequeue in this same frame.
            _effectClearCaptions = _effectClearCoins = true;
        }
    }
}
