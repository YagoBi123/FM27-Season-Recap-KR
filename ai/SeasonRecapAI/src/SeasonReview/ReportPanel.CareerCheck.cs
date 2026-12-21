using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private bool _checkOnly, _checkVisible, _checkGap;
        private int _checkRewind;
        private string _checkRaw, _checkCandidate, _checkedCareer;
        // chk-once-v1 (#332, 6.0.43: the check card kept coming back in FM): a reset (binding gap, rewind) used to
        // show it again for the same save, over and over if FM flickers. Once per save per FM run, at most 3 in all.
        private readonly Dictionary<string, int> _checkShown = new();
        private int _checkShows;
        private bool _checkCapLogged;
        private Task<string> _keyIssue;
        private string _keyMode;

        private void ResetCareerCheck()
        {
            _checkRewind = _controller.CareerRewind;
            _checkRaw = _checkCandidate = _checkedCareer = null;
            _checkGap = false;
            _keyIssue = null;
            if (_checkVisible) HideToast();
        }

        // Only called by the existing idle career sample, after TickToast. A binding tree
        // alone can be the startup menu. Save counters, clubs and match pointers all change
        // within a load, so require the same normalised career on two consecutive samples.
        private void ObserveCareerCheck(string game)
        {
            try
            {
                if (_checkRewind != _controller.CareerRewind) ResetCareerCheck();
                if (string.IsNullOrWhiteSpace(game))
                {
                    // FM may retain its binding tree at the main menu. chk-once-v1: a reset here no longer re-shows the same save.
                    if (_checkGap && _checkedCareer != null) ResetCareerCheck();
                    _checkGap = true;
                    _checkRaw = _checkCandidate = null;
                    return;
                }
                _checkGap = false;
                if (game != _checkRaw)
                {
                    _checkRaw = game;
                    string name = SeasonEnd.CareerName(SeasonDataBuilder.Text(game));
                    if (name != _checkCandidate)
                    {
                        _checkCandidate = name;
                        _keyIssue = null;
                        if (_checkVisible) HideToast();
                        return;
                    }
                }
                if (_checkCandidate == null || _checkCandidate == _checkedCareer) return;
                if (!Plugin.CareerCheckToast.Value) { _checkedCareer = _checkCandidate; return; }
                if (_open || _toastObject != null || !GameHasFocus() || Compat.HoldCode() == "check") return;
                if (!_checkOnly && (_openWhenIdle || _ifAside || _ifAsideChanged ||
                    _controller.HasAchievementToast || UpdateNotice.Checking)) return;

                string engine = Plugin.RecapOnly ? null : Plugin.AiEngine.Value?.Trim().ToLowerInvariant();
                if (engine is "api" or "auto")
                {
                    if (_keyIssue == null || _keyMode != engine)
                    {
                        _keyMode = engine;
                        bool automatic = engine == "auto";
                        _keyIssue = Task.Run(() => AiEngines.KeyIssue(automatic));
                    }
                    if (!_keyIssue.IsCompleted) return;
                }

                _checkedCareer = _checkCandidate;
                if (_checkShows >= 3 || _checkShown.TryGetValue(_checkCandidate, out int seenAt) && seenAt == _checkRewind)
                {
                    if (!_checkCapLogged) { _checkCapLogged = true; Plugin.L.LogInfo("Career check: not shown again (" + (_checkShows >= 3 ? "3 this run" : "same save, rewind " + _checkRewind) + ")."); }
                    return;
                }
                _checkShown[_checkCandidate] = _checkRewind;
                _checkShows++;
                Plugin.L.LogInfo("Career check: shown #" + _checkShows + " (rewind " + _checkRewind + ").");
                ShowCareerCheck(engine);
            }
            catch (Exception e)
            {
                _checkedCareer = _checkCandidate;
                if (_checkVisible) HideToast();
                Plugin.L.LogWarning("Career check skipped: " + e.GetType().Name);
            }
        }

        private void ShowCareerCheck(string engine)
        {
            var strings = Plugin.CheckStrings();
            int healthy = 0;
            var reasons = new List<string>(3);
            void Part(string issue)
            {
                if (issue == null) healthy++;
                else if (reasons.Count < 3) reasons.Add(strings.Get(issue));
            }

            string problem = LiveHub.Problem;
            bool badRead = !Compat.On("read") || problem?.StartsWith("paths|", StringComparison.Ordinal) == true ||
                problem?.StartsWith("snap|", StringComparison.Ordinal) == true;
            Part(badRead ? "check.data" : Compat.HoldCode() == "date" ? "check.date" : null);
            Part(_checkOnly ? "check.recap" : !Compat.On("panel") ? "check.panel" :
                _hotkey?.Disabled == true ? "check.hotkey" : null);
            if (!Plugin.RecapOnly)
            {
                Part(OverlayIssue());
                Part(!Plugin.LiveEnabled.Value ? "check.app.off" : !LiveServer.Running ? "check.server" :
                    !LiveHub.ClientActive ? "check.app" : null);
                // Off, manual and signed-in tools need no API key. Keep off on the single title line.
                Part(engine is "api" or "auto" ? _keyIssue.Result : null);
            }
            string title = strings.Format(engine == "off" ? "check.title.off" : "check.title", ("count", healthy));
            ShowToast(new AchievementToast(title, null, null, new List<ToastBadge>()), reasons, strings.Get("check.close"));
        }

        // Use resolved switches, including legacy text settings. No new reads of the overlay files.
        private string OverlayIssue()
        {
            if (_checkOnly) return "check.overlay";
            bool on = false, failed = false;
            void Piece(bool enabled, bool broken)
            {
                on |= enabled;
                failed |= enabled && broken;
            }
            Piece(_ifOn, _ifBroken); Piece(_igOn, _igBroken); Piece(_barOn, _barBroken);
            Piece(_coinOn, _coinBroken); Piece(_infoOn, _infoBroken); Piece(_scorerOn, _scorerBroken);
            Piece(_ppOn, _ppBroken); Piece(_htOn, _htBroken); Piece(_ftOn, _ftBroken);
            Piece(_recapOn, _recapBroken); Piece(_monthOn, _moBroken); Piece(_flowOn, _flowBroken);
            Piece(_subcardOn, _subBroken); Piece(_lineupOn, _luBroken); Piece(_pktrackOn, _pkBroken);
            Piece(_othergoalOn, _ogBroken);
            Piece(_pushOn || _capOn || _noticeOn || _mcardOn || _noteOn, _ipBroken);
            return failed ? "check.overlay.error" : on || _sqOn ? null : "check.overlay";
        }
    }
}
