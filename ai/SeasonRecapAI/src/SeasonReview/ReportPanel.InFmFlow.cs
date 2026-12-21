using System;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // Same ten-minute window and pressure threshold as gsLive. The first
        // three observed minutes suffice if the board joined a game in progress.
        private readonly record struct DeskObservation(int Minute, LiveMatch.StatSnap Xg,
            LiveMatch.StatSnap Shots, LiveMatch.StatSnap Target);
        private readonly DeskObservation[] _deskHistory = new DeskObservation[16];
        private readonly LiveMatch.StatSnap[] _deskFlowStats = new LiveMatch.StatSnap[4];
        private int _deskSpan, _deskObservations;
        private string _deskFlowText;

        private void ResetDeskFlow() => _deskSpan = _deskObservations = 0;

        private static LiveMatch.StatSnap DeskDelta(LiveMatch.StatSnap now, LiveMatch.StatSnap then)
        {
            now.HasHome &= then.HasHome && now.Home >= then.Home;
            now.HasAway &= then.HasAway && now.Away >= then.Away;
            now.Home -= then.Home;
            now.Away -= then.Away;
            return now;
        }

        private void SampleDeskFlow(int minute, bool mineHome)
        {
            _deskSpan = 0;
            if (minute < 0 || !_infoStatBuf[0].Both) return;
            int previous = _deskObservations - 1;
            if (previous >= 0 && minute < _deskHistory[previous & 15].Minute)
            {
                ResetDeskFlow();
                previous = -1;
            }
            if (previous < 0 || _deskHistory[previous & 15].Minute < minute) _deskObservations++;
            var current = new DeskObservation(minute, _infoStatBuf[0], _infoStatBuf[2], _infoStatBuf[3]);
            _deskHistory[(_deskObservations - 1) & 15] = current;
            var first = current;
            for (int i = 1; i < Math.Min(_deskObservations, _deskHistory.Length); i++)
            {
                first = _deskHistory[(_deskObservations - 1 - i) & 15];
                if (minute - first.Minute >= 10) break;
            }
            if (minute - first.Minute < 3) return;
            var xg = DeskDelta(current.Xg, first.Xg);
            if (!xg.Both) return; // withdrawal or a missing side invalidates the whole comparison
            var shots = DeskDelta(current.Shots, first.Shots);
            _deskFlowStats[0] = xg;
            _deskFlowStats[1] = _infoStatBuf[1]; // current possession is a percentage, never a delta
            _deskFlowStats[2] = shots;
            _deskFlowStats[3] = DeskDelta(current.Target, first.Target);
            _deskSpan = minute - first.Minute;
            double pressure = (xg.Home - xg.Away + (shots.Both ? .08 * (shots.Home - shots.Away) : 0)) * (mineHome ? 1 : -1);
            _deskFlowText = pressure > .12 ? "우리가 밀고 있어요" : pressure < -.12 ? "상대가 밀고 있어요" : "팽팽해요";
        }
    }
}
