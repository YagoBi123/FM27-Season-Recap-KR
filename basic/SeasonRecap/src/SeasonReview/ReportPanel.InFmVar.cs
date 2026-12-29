using System;
using System.Collections.Generic;
using System.Text;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // var-down-v1 (jacob 12-23 17:30 KST "var 직전에 신호받고 내릴수있나?", "겹쳐"): FM opens its VAR window in the middle of the screen, where our
        // GOAL scene stands. FM says "… VAR을 확인 중입니다" in its commentary line at that moment, so for 45 s after a goal that line is read six
        // times a second. While the check runs our scene and the scorer card are off the screen and the 비서 waits for the call. Read only.
        private const string VarSaying = "{\"g\":\"VAR\",\"p\":[[[\"VAR 확인 중이에요.\",1]],[[\"판정이 나올 때까지 기다려요.\",0]]]}";
        private readonly VarWatch _varWatch = new();
        private long _varNext; private string _varMatch, _varText = ""; private bool _varCardAway, _varBroken; private int _varLogs;
        private DateTime _varCardAt, _varSince;
        private readonly StringBuilder _varLine = new(220);
        private IEnumerator<bool> _varHunt; private int _varHunts;

        private bool VarOn => _varWatch.On;

        // After the GOAL scene and the scorer card have had their turn, so neither can show for even one frame of the check.
        private void TickVarCheck()
        {
            if (_varBroken) return;
            try { VarFrame(); }
            catch (Exception e)
            {
                _varBroken = true; _varWatch.Clear(); VarCardBack(DateTime.UtcNow); VarWindowBack();
                if (_igMode == IgMode.Check) DismissInFmGoal("VAR check stopped");
                try { Plugin.L.LogWarning("[var] off: " + e.GetType().Name + " " + e.Message); } catch (Exception) { }
            }
        }

        private void VarFrame()
        {
            var now = DateTime.UtcNow; long ms = Environment.TickCount64;
            var match = LiveMatch.MatchNow;
            if (match == null || _scorerPreviewMode || _gtUp) { if (_varWatch.On || _varMatch != null) { _varWatch.Clear(); _varMatch = null; VarCardBack(now); VarWindowBack(); } return; }
            string key = match.date + "|" + match.home + "|" + match.away;
            if (key != _varMatch) { _varWatch.Clear(); _varMatch = key; VarCardBack(now); VarWindowBack(); }
            if (ms >= _varNext)
            {
                _varNext = ms + 150;
                if (LiveMatch.CardNow is { } card) VarSaid(_varWatch.Score(ms, Whole(card.Hs), Whole(card.As)), now);   // FM's own score, before any spoiler hold
                TellVarCaption(ms);
                if (_varWatch.Listening(ms)) VarSaid(_varWatch.Line(ms, VarCall(VarText())), now);
            }
            if (_igMode is IgMode.Band or IgMode.Moment) { _varScene = LabGoalKey; _varTheirs = _igTheirs; }   // var-side-v1: whose goal it is goes with the scene, also when the plate is gone before the check starts
            StepGoalOff(now);
            StepVarHunt();
            KeepVarWindow(ms);
            if (!_varWatch.On) return;
            if (_igMode is IgMode.Band or IgMode.Moment) { _varTheirs = _igTheirs; DismissInFmGoal("VAR check"); }
            VarCardAway(now);
        }

        // var-fast-v1: the call is read without the word VAR only while a check runs, and never as "stands" under FM's own "goal off" caption.
        private bool _varBlind;   // var-plain-v1: FM's commentary line was not there to be read, so its silence says nothing
        private VarLine.Says VarCall(string line)
        {
            var says = _varWatch.On ? VarLine.ReadCall(line) : VarLine.Read(line);
            return says == VarLine.Says.Stands && _varOffSaid ? VarLine.Says.Nothing : says;
        }

        private void VarSaid(string why, DateTime now)
        {
            if (why == null) return;
            if (_varWatch.On)
            {
                _varSince = now; _varHunts++;
                if (_igMode is IgMode.Band or IgMode.Moment) _varTheirs = _igTheirs;
                _varHunt = HuntVarWindow().GetEnumerator();
            }
            else
            {
                VarCardBack(now); _varHunt = null;
                if (_igMode == IgMode.Check)
                {
                    if (why == "goal stands" || why == "FM moved on" && !_varBlind) ShowVarPlate(VarStep.Stands, now);
                    else _varPlateFor = (now - _igShownAt).TotalSeconds + 4;   // the score going down brings "골 취소" itself
                }
            }
            _deskNextPaint = default;   // the 비서 follows at once
            Plugin.L.LogInfo("[var] " + why + (_varWatch.On ? "" : FormattableString.Invariant($" after {(now - _varSince).TotalSeconds:0.0} s")) + ": " + _varText);
        }

        // var-cap-v1: FM's own caption under the picture has a kind for a video check (4) and for a goal that is off (6), whatever the language.
        // What its number for the call means is not written anywhere, so that part is only told to the log next to the commentary line.
        private int _varCap; private bool _varCapOff, _varOffSaid;

        private void TellVarCaption(long ms)
        {
            if (_varCapOff) return;
            try
            {
                var state = _ngRunning && _ngUi != null ? _ngUi.m_matchUIState : null;
                int kind = state != null && state.m_lowerThirdVisible?.Value == true ? state.m_lowerThirdType?.Value ?? 0 : 0;
                _varOffSaid = kind == 6; if (_varOffSaid) _offSaidAt = ms;
                int call = kind is 4 or 6 ? state.m_lowerThirdVARDescription?.Value ?? -1 : 0;
                int now = kind is 4 or 6 ? kind * 1000 + call + 1 : 0;
                if (now == _varCap) return;
                _varCap = now;
                // void-now-v1 (PC match 3, 12-23): kind 6 came 2 s before the score went down. The page needs it to believe a lower score at once.
                if (kind == 6)
                {
                    DropWaitingCaption();
                    InFmPushStore.SetGoalOff(_varMatch);
                }
                if (_varLogs++ < 60) Plugin.L.LogInfo(FormattableString.Invariant($"[var] caption: kind {kind} call {call} checking {_varWatch.On} listening {_varWatch.Listening(ms)}"));
            }
            catch (Exception e) { _varCapOff = true; Plugin.L.LogInfo("[var] caption not readable: " + e.GetType().Name); }
        }

        // off-now-v1 (PC 12-28, a goal in added time: FM wrote "not given" under our GOAL and our scorer for 3 s, until the score had gone down and a short
        // wait for a wrong read was over): FM's caption is the call. The plate turns at once, the scorer card goes, and the lower score brings no second one.
        private long _offSaidAt = -60000; private int _offHs = -1, _offAs = -1; private bool _offHome; private DateTime _offAt;
        private bool OffSaid => Environment.TickCount64 - _offSaidAt < 12000;
        private bool OffShown => _offHs >= 0 && _igHs == _offHs && _igAs == _offAs;   // told already, FM's score not lower yet

        private void StepGoalOff(DateTime now)
        {
            if (_offHs >= 0)
            {
                bool waits = OffShown || _scorerHs == _offHs && _scorerAs == _offAs;
                // FM's score is lower but our side of it waits for a replay to end: keep waiting, so no second plate comes.
                bool lower = LiveMatch.CardNow is { } raw && (Whole(raw.Hs) < _offHs || Whole(raw.As) < _offAs);
                if (waits && (now - _offAt).TotalSeconds < (lower ? 90 : 15)) { if (_scorerHs == _offHs && _scorerAs == _offAs) VarCardAway(now); return; }
                if (waits) Plugin.L.LogInfo("[var] FM said the goal is off, but the score stayed " + _offHs + "-" + _offAs);
                _offHs = _offAs = -1; if (!_varWatch.On) VarCardBack(now);
            }
            if (!_varOffSaid || _igMode is not (IgMode.Band or IgMode.Moment or IgMode.Check) || !_igOn || _igBroken || _open || _gtUp || _igSteps != null || _igBand?.Ready != true) return;
            if ((_igHomeScored ? _igHs : _igAs) < 1 || LiveMatch.CardNow is not { } card) return;
            _offHs = _igHs; _offAs = _igAs; _offHome = _igHomeScored; _offAt = now;
            ShowInFmVar(now, _igHs - (_offHome ? 1 : 0), _igAs - (_offHome ? 0 : 1), card.Min, card.Period, _igTheirs);
            VarCardAway(now);
            Plugin.L.LogInfo("[var] goal off told with FM's caption, before the score");
        }

        private string VarText()
        {
            var com = ComThere(_momentCom) ? _momentCom : ComThere(_fbCom) ? _fbCom : null;
            _varBlind = com == null;
            if (com == null)
            {
                _momentCom = null;
                if (_momentFind == null) _momentFind = FindMomentCom().GetEnumerator();
                for (int i = 0; i < 4 && _momentFind != null && _momentCom == null; i++) StepMomentFind();
                return "";
            }
            _varLine.Clear();
            int seen = 0;
            try
            {
                _momentLabels.Push(com);
                while (_momentLabels.Count > 0 && seen++ < 40)
                {
                    var el = _momentLabels.Pop();
                    var label = el.TryCast<TextElement>()?.text;
                    if (!string.IsNullOrWhiteSpace(label) && _varLine.Length + label.Length < 400) _varLine.Append(_varLine.Length > 0 ? " | " : "").Append(label);
                    for (int i = el.childCount - 1; i >= 0; i--) _momentLabels.Push(el[i]);
                }
            }
            finally { _momentLabels.Clear(); }
            if (_varLine.Equals(_varText.AsSpan())) return _varText;
            _varText = _varLine.ToString();
            // FM's wordings for the call itself are not all known yet: the first ones go to the log.
            if (_varLogs < 40 && (_varWatch.On || VarLine.Read(_varText) != VarLine.Says.Nothing)) { _varLogs++; Plugin.L.LogInfo("[var] line: " + _varText); }
            return _varText;
        }

        // ---- our plate during the check (jacob's pick A, 12-23 17:35 KST) ------------------------------------------------------------

        private enum VarStep { Checking, Stands }

        // The one place that turns the GOAL plate into the check: a word and a kind. Size, place and names stay the scene's own.
        private bool ShowVarPlate(VarStep step, DateTime now)
        {
            var v = _igBand; var g = v?.Lab;
            if (!_igOn || _igBroken || _open || _igSteps != null || g?.Ready != true || !v.Ready || v.Folded || _igHs < 0 || _igAs < 0 || _varScene != LabGoalKey) return false;
            var (kind, word) = step == VarStep.Checking ? (LabKind.Check, "VAR 확인 중") : (LabKind.Stands, "골 인정!");
            _igMode = IgMode.Check; _igBind = GoalBind.None; _igTheirs = _varTheirs; _igShownAt = now;
            _varPlateFor = step == VarStep.Checking ? 3600 : 3.2;
            g.OldHome = g.Home = GoalShownHs; g.OldAway = g.Away = GoalShownAs; g.Serial = LabGoalKey;   // nothing rolls
            StartGoalLab(kind, word, null);
            BindGoalLab();
            RestoreOrdinaryBand();
            _igCard.style.opacity = new StyleFloat(1f);
            SetScorerDisplay(_igCard, true);
            _goalPairSerial++;   // the lines under the names change with it
            GoalPlateShown();
            return true;
        }

        private double _varPlateFor; private bool _varTheirs; private long _varScene = -1;   // the goal our scene last played for
        private double VarPlateTotal => _varPlateFor + (_varPlateFor < 60 && GoalFxActive ? GoalFxIn : 0);

        // ---- FM's VAR window ---------------------------------------------------------------------------------------------------------
        // Out of sight (opacity only: it keeps its place, its clock and its clicks) while our plate tells the same. Never touched when our plate
        // cannot show, given back as soon as it is not needed, and at the latest eight seconds after the check. No command to FM.
        private VisualElement _varEl; private StyleFloat _varOldOp; private long _varBackAt;

        private void VarWindowAway(VisualElement el)
        {
            _varOldOp = el.style.opacity; _varEl = el; _varBackAt = 0;
            el.style.opacity = new StyleFloat(0f);
            Plugin.L.LogInfo("[var] FM's window out of sight: '" + el.name + "' " + el.worldBound);
        }

        private void VarWindowBack()
        {
            var el = _varEl; _varEl = null; _varHunt = null;
            if (el == null) return;
            try { el.style.opacity = _varOldOp; } catch (Exception) { }
            try { Plugin.L.LogInfo("[var] FM's window is FM's again"); } catch (Exception) { }
        }

        private void KeepVarWindow(long ms)
        {
            if (_varEl == null) return;
            if (_varEl.panel == null) { VarWindowBack(); return; }
            if (_varWatch.On) { if (_igMode is not (IgMode.Check or IgMode.Var)) VarWindowBack(); return; }   // our plate was closed: FM's window tells it
            if (_varBackAt == 0) _varBackAt = ms + 8000;
            else if (ms >= _varBackAt || _varEl.worldBound.height < 1f) VarWindowBack();
        }

        private void StepVarHunt()
        {
            if (_varHunt == null) return;
            try { for (int i = 0; i < 120; i++) if (!_varHunt.MoveNext()) { _varHunt = null; return; } }
            catch (Exception) { _varHunt = null; }   // FM replaced the screen half way
        }

        // The window that says the check runs: outside the commentary line, in the middle of the screen, no bigger than a window may be.
        // The path goes to the log. 120 elements a frame, for five seconds at the most.
        private IEnumerable<bool> HuntVarWindow()
        {
            int visited = 0, told = 0; long until = Environment.TickCount64 + 5000;
            while (_varWatch.On && Environment.TickCount64 < until)
            {
                var all = PanelWatch.RecentPanelDocuments() ?? UnityEngine.Object.FindObjectsOfType(Il2CppInterop.Runtime.Il2CppType.Of<UIDocument>());
                if (all == null) yield break;
                yield return false;
                var queue = new Queue<VisualElement>(128); int seen = 0;
                foreach (var one in all)
                {
                    var doc = one?.TryCast<UIDocument>();
                    if (doc == null || !doc.isActiveAndEnabled || (doc.gameObject?.name ?? "").StartsWith(OwnName, StringComparison.Ordinal)) continue;
                    var root = doc.rootVisualElement;
                    if (root == null || root.worldBound.width < 100f) continue;
                    queue.Clear(); queue.Enqueue(root);
                    while (queue.Count > 0 && seen < 8000)
                    {
                        var el = queue.Dequeue(); seen++; visited++;
                        string name = el.name ?? "";
                        if (name == "CommentaryBar" || name == "BindingExpect_SquadOverview") continue;
                        string words = el.TryCast<TextElement>()?.text ?? "";
                        if (words.Length is > 2 and < 60 && VarLine.Waits(words) && el.worldBound.height > 1f)
                        {
                            var window = VarWindowOf(el, root.worldBound);
                            if (told++ < 6 && _varHunts <= 3) TellVarPath(el, words);
                            if (window != null)
                            {
                                if (_varWatch.On && ShowVarPlate(VarStep.Checking, DateTime.UtcNow)) VarWindowAway(window);
                                yield break;
                            }
                        }
                        var children = el.hierarchy;
                        for (int i = 0, n = Math.Min(120, children.childCount); i < n; i++) queue.Enqueue(children.ElementAt(i));
                        yield return false;
                    }
                }
                for (int i = 0; i < 1200; i++) yield return false;   // about ten frames until the next look
            }
            Plugin.L.LogInfo("[var] no window of FM's found, " + visited + " looked at");
        }

        private static VisualElement VarWindowOf(VisualElement text, Rect screen)
        {
            VisualElement window = null;
            for (var up = text; up != null; up = up.hierarchy.parent)
            {
                var box = up.worldBound;
                if (box.width > screen.width * .75f || box.height > screen.height * .92f) break;
                if (box.width >= screen.width * .2f && box.height >= screen.height * .2f && Mathf.Abs(box.center.x - screen.center.x) <= screen.width * .12f) window = up;
            }
            return window;
        }

        private static void TellVarPath(VisualElement el, string words)
        {
            var path = new StringBuilder("[var] window: ").Append(words).Append(" · ");
            var step = el;
            for (int i = 0; i < 16 && step != null; i++, step = step.hierarchy.parent) path.Append(i == 0 ? "" : " < ").Append(string.IsNullOrEmpty(step.name) ? "?" : step.name).Append(' ').Append((int)step.worldBound.width).Append('x').Append((int)step.worldBound.height);
            Plugin.L.LogInfo(path.ToString());
        }

        // The card keeps what it holds and the time it had left. A goal that is taken back closes it the usual way.
        private void VarCardAway(DateTime now)
        {
            if (!_scorerShowing || _scorerCard == null) return;
            if (_varCardAway) _scorerShownAt = _scorerShownAt.Add(now - _varCardAt);
            _varCardAway = true; _varCardAt = now;
            if (_scorerCard.style.display != DisplayStyle.None) _scorerCard.style.display = DisplayStyle.None;
        }

        private void VarCardBack(DateTime now)
        {
            if (!_varCardAway) return;
            _varCardAway = false;
            if (_scorerShowing && _scorerCard != null) _scorerCard.style.display = DisplayStyle.Flex;
        }
    }
}
