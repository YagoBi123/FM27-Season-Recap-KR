using System;
using UnityEngine;

namespace SeasonReview
{
    // goal-beside-v1 (jacob 12-26 "안겹치면 상관없자나 나와도"): the 정보판 used to go for the whole GOAL scene. Now it goes only while the plate or the names
    // under it really lie over it, wherever the two were moved and however large they are. It must not tell the goal first: until the plate has landed
    // the board stands exactly as it was, and in a replay it keeps its card.
    internal sealed partial class ReportPanel
    {
        private int _overFrame = -1;
        private bool _overBoard;
        private bool GoalOverBoard()
        {
            if (!IsInFmGoalShowing || _igCard == null || !(_igPlateUp || _gtUp)) return false;
            if (_overFrame == Time.frameCount) return _overBoard;
            _overFrame = Time.frameCount;
            return _overBoard = GoalLiesOver(_mvBoard.StripBounds);
        }

        private bool GoalLiesOver(Rect it)
        {
            var v = _igBand; var card = _igCard.worldBound;
            if (v == null || it.width < 1f || !(card.width > 1f && card.height > 1f) || !_mvGoal.SeenRect(out var plate)) return false;
            float gap = 6f * DeskUnit;
            // long-goal-v1: a word with more O's makes the plate wider than its own box.
            if (GoalLabOn && GoalFxId == null && v.Lab.More > 0f) { float more = v.Lab.More * .5f * v.Lab.U * card.width / v.Width; plate.xMin -= more; plate.xMax += more; }
            // A special goal and the VAR scenes have a small tag above the plate.
            if (_igMode != IgMode.Band) plate.yMin = card.yMin;
            if (Meet(plate, it, gap)) return true;
            return GoalNamed(v) && Meet(GoalNamesRect(v, card), it, gap);
        }

        private bool GoalNamed(GoalBandView v) => !v.Folded && !v.Styled && _pair?.Broken != true &&
            (_igMode is not (IgMode.Var or IgMode.Check) || _igMode == IgMode.Check && _fx?.EventRun == true && _goalPair?.Scorer != null);

        /// <summary>The plate and the names under it (or over it, at the bottom of the screen) together.</summary>
        private Rect GoalWithNames(Rect plate)
        {
            var v = _igBand; if (v == null || _igCard == null || v.Width < 1f || !GoalNamed(v)) return plate;
            var n = GoalNamesRect(v, _igCard.worldBound);
            float x = Mathf.Min(plate.xMin, n.xMin), y = Mathf.Min(plate.yMin, n.yMin);
            return new Rect(x, y, Mathf.Max(plate.xMax, n.xMax) - x, Mathf.Max(plate.yMax, n.yMax) - y);
        }

        private static bool Meet(Rect a, Rect b, float gap) =>
            a.xMin - gap < b.xMax && a.xMax + gap > b.xMin && a.yMin - gap < b.yMax && a.yMax + gap > b.yMin;

        // Where the names stand or will stand: kept free from the start, so the board does not go in the middle of a scene. Same numbers as LayoutGoalPair.
        private Rect GoalNamesRect(GoalBandView v, Rect card)
        {
            var r = _pair; float k = card.width / v.Width, x, y, w, h, u;
            if (GoalLabOn && (r?.Pill ?? GoalFxId == null))
            {
                u = v.Lab.U; x = SheetLeft - v.Lab.More * .5f; w = SheetWide + v.Lab.More; h = RowHigh; y = r?.Over == true ? LabTop - RowHigh : LabTop + LabHigh;
            }
            else
            {
                var spec = r?.Art?.Row; bool flat = spec == null && !GoalLabOn;
                u = flat ? v.Width / PairWide : v.Lab.U; h = PairCell * PairSize; w = PairWide * PairSize;
                x = (flat ? -PairLeft : -FxLeft) + 640f * (1f - PairSize) + PairLeft * PairSize;
                y = flat ? v.Height / u + 10f : (spec?.Y ?? 466f) - FxTop;
                if (r?.Over == true) y = flat ? -h - 10f : 358f - y - h;
            }
            return new Rect(card.x + x * u * k, card.y + y * u * k, w * u * k, h * u * k);
        }

        // ---- the board never tells a goal before the plate does ----

        private bool _goalAhead;
        private DateTime _aheadSince, _aheadEnd;
        private BoardModel _boardHeld;   // the card on show, for a replay and while a goal waits for its plate

        private void SampleGoalAhead(DateTime now, int hs, int away)
        {
            bool ahead = false;
            if (_igOn && !_igBroken && _igObject != null && !_open && !InFmStatsHeld)
            {
                if (IsInFmGoalShowing && !_gtUp && _igMode != IgMode.BandPullback)
                    ahead = !_igPlateUp || (now - _igShownAt).TotalSeconds < (GoalFxActive ? GoalFxIn : PlateIn);
                if (!ahead && !_deskBreak && _igHs >= 0 && _igAs >= 0 && hs >= 0 && away >= 0)
                    ahead = GoalReplay ? hs > _igHs || away > _igAs : hs != _igHs || away != _igAs;   // FM has it, the scene has not looked yet
            }
            if (!ahead) _aheadSince = default;
            else
            {
                if (_aheadSince == default) { _aheadSince = now; _aheadEnd = now.AddSeconds(8); }
                if (GoalReplay && (now - _aheadSince).TotalSeconds < 60) _aheadEnd = now.AddSeconds(8);   // the scene waits for the end of the replay
                if (now > _aheadEnd) ahead = false;   // no scene came of it
            }
            if (_goalAhead && !ahead) _infoNextData = _deskNextPaint = default;
            _goalAhead = ahead;
        }

        private BoardModel StepBoardPage(DateTime now)
        {
            if (!_goalAhead && OldStartingPage(_boardHeld?.Key)) _boardHeld = null;
            if ((!_goalAhead && !GoalReplay) || !_boardOn || InFmStatsHeld || _deskBreak) return _boardHeld = StepInFmInfoRotation(now);
            if (!_goalAhead && _boardHeld != null && ReferenceEquals(_boardHeld, _boardFlash) && _deskStripUntil <= now) _boardHeld = null;
            return _boardHeld;
        }
    }
}
