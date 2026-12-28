using System;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // pause-keep-v1 (jacob 12-26 '오버레이 떴을 때 스페이스바 누르면 계속 떠있게 못해?', then '사이즈 조절이랑 위치 조절하고 싶은데 시간 지나면 없어져'):
        // while the user has stopped a running match, what is on the screen stays there and the board and the 비서 do not turn to the next thing.
        // When FM goes on, every piece has the time it had left. Nothing is sent to FM: its own flags are read. A break, the whistle and FM's
        // tactics or report screens end the hold, so nothing is left standing over a screen that waits for 계속.
        // _pauseHold is declared in ReportPanel.InFmHold.cs, which keeps GOAL, the scorer card, the notices and the scenes; the board and the 비서 are kept here.
        private bool _deskHold;
        private DateTime _pauseAt, _pageHeldFor;
        private TimeSpan _deskCapHeld;
        private double _pageHeld;
        private int _pauseLogs;

        // Every frame. In a running match this is one string comparison and three flags.
        private void TickPauseHold(DateTime now)
        {
            bool may = LiveMatch.LiveNow && !_open && !PanelWatch.TeamReport, on = may && LiveMatch.PausedNow(now);
            Calm(now, 0);
            // They wait as well while they are being arranged or pulled, also when the match runs.
            bool desk = on || may && (_arOn || _mvBoard.Placing || _mvCap.Placing);
            // A long gap (an FM screen stood in front) is not our time to give back.
            double gone = _pauseAt == default ? 0 : Math.Clamp((now - _pauseAt).TotalSeconds, 0, .5);
            _pauseAt = now;
            if (desk && _deskHold) HoldDeskClocks(TimeSpan.FromSeconds(gone));
            _deskHold = desk;
            if (on == _pauseHold) return;
            _pauseHold = on;
            if (_pauseLogs++ < 20) try { Plugin.L.LogInfo(on ? "[pause] FM stopped: the pieces on screen stay." : "[pause] FM goes on."); } catch (Exception) { }
        }

        // The turn of a board card is also its identity (_infoPageAt), so that time is counted beside it, never moved.
        private double PageHeld => _pageHeldFor == _infoPageAt ? _pageHeld : 0;

        private void HoldDeskClocks(TimeSpan by)
        {
            if (by <= TimeSpan.Zero) return;
            static DateTime Later(DateTime t, TimeSpan by) => t == default || t == DateTime.MaxValue ? t : t + by;
            if (_pageHeldFor != _infoPageAt) { _pageHeldFor = _infoPageAt; _pageHeld = 0; }
            _pageHeld += by.TotalSeconds;
            // The voice compares its own copy of this stamp to notice a new line: the two move together.
            var v = _voice; bool same = v != null && v.At != default && v.At == _deskCapAt;
            _deskCapAt = Later(_deskCapAt, by); _deskCapUntil = Later(_deskCapUntil, by); _deskCapNextAt = Later(_deskCapNextAt, by);
            _deskCapHeld += by; _capHold = Later(_capHold, by);
            if (same) v.At = _deskCapAt;
            if (v != null) v.TurnAt = Later(v.TurnAt, by);
            _deskStripUntil = Later(_deskStripUntil, by); _deskStoryUntil = Later(_deskStoryUntil, by); _boardHold = Later(_boardHold, by);
        }
    }
}
