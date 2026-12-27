using System;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // calm-v1 (jacob 12-26 15:39 KST '너무정신없는거 잘 고치고'): every piece had a clock of its own, so a save band, a broadcast card, a new page of the
        // 정보판 and a new line of the 비서 could come within the same few seconds. One order for all of them:
        //   1. what the match itself brings comes at once, as before: GOAL, the film picture, the way of the goal, the scorer card, the line-up, a win.
        //   2. a graphic nobody is waiting for (tactics, direction of attack, ball tail, marks) needs a minute without any piece over the pitch;
        //      the place in the table, the points line, the swing of the match and the save band need 25 seconds.
        //   3. while a piece is up the 정보판 keeps its page, and it does not turn while the 비서 is still turning hers.
        // Nothing is switched off by this, and a piece on show is never cut short.
        private const double CalmGap = 60, CalmShort = 25, CalmBoard = 3, CalmMost = 20;
        private DateTime _calmBusy;

        private bool PieceUp => IsInFmGoalShowing || IsInFmScorerShowing || _cast != null || IsInFmMomentShowing || _pkVisible || BarUp;

        /// <summary>No piece has been up for so many seconds. Called every frame of a match by TickPauseHold.</summary>
        private bool Calm(DateTime now, double seconds)
        {
            if (PieceUp) _calmBusy = now;
            return (now - _calmBusy).TotalSeconds >= seconds;
        }

        // Never longer than CalmMost past its time: a piece left standing by the user must not stop the 정보판 for good.
        private bool BoardMayWait(DateTime now) => (now - _infoPageAt).TotalSeconds - PageHeld < _deskPeriod + CalmMost;

        /// <summary>The 비서 has just begun a page, or has more pages of this line to come.</summary>
        private bool VoiceTurning(DateTime now) =>
            _voice is { On: true, Voice: { Idle: false } said } v && (said.Turn < said.Turns - 1 || (now - v.TurnAt).TotalSeconds < CalmBoard);
    }
}
