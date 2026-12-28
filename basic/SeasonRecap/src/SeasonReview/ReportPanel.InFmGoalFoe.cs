using System;
using UnityEngine;

namespace SeasonReview
{
    // goal-foe-v1 (jacob 12-24 22:42 KST "goal 우리가 넣었을떄랑 먹혔을떄 다르게할수있게", 22:51 "A. 얇은 한 줄"): a goal against has its own look, picked apart from ours.
    // goal.against in the settings: "line" (from the start: the thin line of BoardArt.Line), "grey" or "club" (the free sheet, grey or in the rival's colour), or
    // the id of a coin-shop scene. Off is the older goal.theirs. It rules only the plate that says 실점: a VAR check and a goal ruled out keep our own look.
    internal sealed partial class ReportPanel
    {
        private const float FoeLineSize = 1.645f;   // a pixel of the line in units of the sheet: 50 px high on a 1080 screen

        private bool FoeNow => _igTheirs && _igMode is IgMode.Band or IgMode.BandPullback;
        private string _foeWord = "line", _foeScene;   // read with the other switches
        private void SyncFoeLook()
        {
            string word = InFmCfg.GetStr("goal", "against", "line");
            if (word == _foeWord) return;
            if (FoeNow) DismissInFmGoal("another look");
            _foeWord = word; _foeScene = GoalFxArt.Known(word);
        }

        private LineView _foeView; private LabPart _foePart;
        private BoardArt.Line1 _foeWant; private int _foePair = -1;
        private bool _foeLine, _foeDirty, _foeSettled, _foeSeen; private DateTime _foeAsked, _foeNext;
        /// <summary>The thin line stands in for the plate. Folded away, the plate's own small bar shows the score.</summary>
        private bool FoeLineUp => _foeLine && FoeNow && _igBand?.Lab?.Folded == false;
        private bool FoeLineNamed => FoeLineUp && _foeSeen && _igHasIncident;

        // Called by StartGoalLab. False = a plate plays.
        private bool StartFoeLine(GoalLab g)
        {
            StopFoeLine();
            if (g.Kind != LabKind.Against || _foeWord is "grey" or "club" || _foeScene != null || _lineBroken != null) return false;
            if (_foeView == null) { _foeView = MakeLine(g.Root); _foePart = new LabPart(_foeView.Box); }
            _foeLine = _foeDirty = true; _foeWant = null; _foeAsked = DateTime.UtcNow; _foeNext = default;
            return true;
        }

        private void StopFoeLine()
        {
            _foeLine = _foeSeen = _foeSettled = false;
            if (_foeView != null) { _foePart.Hide(); DeskShow(_foeView.Box, false); }
        }

        private void ReleaseFoeLine() { _foeLine = _foeSeen = false; _foePart = null; FreeLine(ref _foeView); }

        // Nothing is invented: a name, a helper or a minute that is not known is simply left out.
        private BoardArt.Line1 FoeLineOf(BoardArt.Picture home, BoardArt.Picture away)
        {
            bool own = _igBandOwnGoal;
            string who = !_igHasIncident ? null : own ? _goalPair?.Scorer?.Name : _igRawName, note = "";
            if (own) note = SceneWords.Say("자책골");
            else if (_igHasIncident && _goalPair?.Kind == GoalPair.GoalKind.Penalty) note = SceneWords.Say("페널티");
            else if (_goalPair?.Assist?.Name is { Length: > 0 } helper) note = (SceneWords.English ? "Assist " : "도움 ") + LastPersonToken(NoEmoji(helper));
            if (string.IsNullOrWhiteSpace(who) && note.Length == 0) who = _igHomeScored ? _igHomeRaw : _igAwayRaw;   // until his name is known: the club
            var line = BoardArt.Line1.Big(SceneWords.Say("실점"), false, NoEmoji(who?.Trim() ?? ""), _igMinText ?? "", note,
                home, _igHomeRaw?.Trim() ?? "", ScoreText(_igHs) + ":" + ScoreText(_igAs), away, _igAwayRaw?.Trim() ?? "");
            line.Calm = true;
            return line;
        }

        private void AnimateFoeLine(float age, float total)
        {
            var v = _foeView; var now = DateTime.UtcNow;
            if (!_foeSeen || now >= _foeNext)
            {
                _foeNext = now.AddMilliseconds(v.Job != null || _foeDirty ? 40 : 250);
                if (_foePair != _goalPairSerial) { _foePair = _goalPairSerial; _foeDirty = true; }   // the helper is often known last
                bool badges = LineBadges(out var home, out var away);
                if (_foeDirty && (badges || (now - _foeAsked).TotalSeconds > .8)) { _foeWant = FoeLineOf(home, away); _foeDirty = !badges; }
                var turn = _foeWant == null ? LineTurn.Wait : StepLine(v, _foeWant, FoeTone(), FoeLineUnit(v), now);
                if (!_foeSeen && (turn == LineTurn.Plain || (now - _foeAsked).TotalSeconds > 2.5) || _lineBroken != null) { FoeLineFails(); return; }
                if (turn == LineTurn.Show)
                {
                    if (!_foeSeen) { _foeSeen = true; _igShownAt = now; age = 0f; total = (float)GoalTotalNow(); }   // the clock starts with the first picture
                    LayFoeLine();
                }
            }
            if (!_foeSeen) return;
            float leave = _igMode == IgMode.BandPullback ? 1f - Mathf.Clamp01(age / (float)IgBandPullback) : Mathf.Clamp01((total - age) / .25f);
            if (_foeSettled && leave >= 1f) return;   // nothing left to move: no writes until the end
            float come = LabOut(LabSeg(age, 0f, .28f));
            _foePart.Pose(0, (1f - come) * 18f * _igBand.Lab.U, come * leave);
            _foeSettled = come >= 1f && leave >= 1f;
        }

        // It cannot be drawn: the grey sheet takes this goal, from its own beginning.
        private void FoeLineFails()
        {
            var g = _igBand.Lab;
            StopFoeLine();
            _igShownAt = DateTime.UtcNow;
            StartGoalLab(g.Kind, g.Text, g.Marks, plain: true);
            BindGoalLab();
        }

        private BoardArt.Tone FoeTone()
        {
            var look = PieceLook("goal");
            return LineTone(look.Id == "muk" ? FamilyLook("other") : look);
        }

        // It grows with the GOAL scene, never under the size at which its smallest words can be read, never wider than the scene.
        private float FoeLineUnit(LineView v)
        {
            float k = Mathf.Max(FoeLineSize * _igBand.Lab.U, 11.5f / (14f * PpPanelScale()));
            return v.W > 1f ? Mathf.Min(k, _igBand.Width / v.W) : k;
        }

        // Its middle is the middle of the free sheet and its row, where the eye already looks for GOAL.
        private void LayFoeLine()
        {
            var v = _foeView; if (v == null) return;
            DeskShow(v.Box, _foeSeen && FoeLineUp);
            if (!_foeSeen) return;
            float k = FoeLineUnit(v), u = _igBand.Lab.U, high = BoardArt.Line1.H * k;
            BandRect(v.Box, (_igBand.Width - v.W * k) / 2f, (LabTop + (LabHigh + RowHigh) / 2f) * u - high / 2f, v.W * k, high);
        }

        // The sheet in the rival's colour. A white, yellow or black club stays readable: the same rule as our own club's sheet.
        private LabTone FoeClubTone()
        {
            var d = LiveMatch.MatchNow; bool home = _igHomeScored;
            var c = BoardColor(home ? d?.HomePrimary : d?.AwayPrimary, _igTheirColor);
            return LabClubLook(BoardArt.OfClub(BandRgb(CastBand(c)))).Goal;
        }
    }
}
