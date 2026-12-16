using System;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private readonly OverlayPanelRetry _goalRecovery = new(), _scorerRecovery = new();
        private bool _igBroken => _goalRecovery.Stopped;
        private bool _scorerBroken => _scorerRecovery.Stopped;

        partial void ResetGoalRecovery()
        {
            _goalRecovery.Reset();
            _scorerRecovery.Reset();
            PublishGoalStatus();
        }

        private void PublishGoalStatus()
        {
            string message = _igBroken && _scorerBroken ? "득점 띠와 득점자 카드" :
                _igBroken ? "득점 띠" : _scorerBroken ? "득점자 카드" : "";
            if (message.Length != 0) message += " · 오류가 두 번 발생해 이번 경기에서만 중지했습니다.";
            if (message == InFmCfg.PanelStatus) return;
            InFmCfg.PanelStatus = message;
            InFmPushStore.PollAsked = true; // refresh the published words and status together
        }

        private void GoalPanelFailed(bool scorer, Exception error)
        {
            var retry = scorer ? _scorerRecovery : _goalRecovery;
            retry.Fail(Environment.TickCount64);
            // Avoid touching the sibling view, shared documents, PP photos or placement.
            if (scorer)
            {
                _scorerPendingGoal = _scorerResume = _scorerShowing = false;
                _scorerHs = _scorerAs = -1;
                _scorerWaitWho = _scorerWaitAst = _scorerActiveName = _scorerActiveFaceKey = null;
                _scorerWaitFj = null;
                _scorerNextLook = default;
                try { DestroyScorerDocument("error"); } catch (Exception) { }
            }
            else
            {
                _igMode = IgMode.None;
                _igBind = GoalBind.None;
                _igHs = _igAs = -1;
                _igNextLook = default;
                try { HideInFmGoal("error"); } catch (Exception) { }
            }
            PublishGoalStatus();
            try
            {
                Plugin.L.LogWarning("In-FM " + (scorer ? "scorer" : "goal") +
                    (retry.Stopped ? " stopped for this match" : " will retry once after 1 s") +
                    " [" + OverlayMatchSerial + "]: " + error.Message);
            }
            catch (Exception) { }
        }
    }
}
