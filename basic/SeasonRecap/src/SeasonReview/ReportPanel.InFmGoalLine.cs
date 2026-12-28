using System;
using System.Collections.Generic;
using System.Text;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // goal-pair-v1: the values for the scorer line under our GOAL scene. The scene's own files draw it and set _goalPairShown while it is up.
        private GoalPair _goalPair;
        private int _goalPairSerial;
        private bool _goalPairShown;
        private long _goalPairNext;

        private void SetGoalPair(GoalPair next)
        {
            if (Equals(next, _goalPair)) return;
            _goalPair = next; _goalPairSerial++;
        }

        private void RefreshGoalPair()
        {
            if (_gtUp) return;   // goal-place-v1: the sample brings its own two names
            if (!_igHasIncident || _igMode is not (IgMode.Band or IgMode.Moment or IgMode.Check) || string.IsNullOrWhiteSpace(_igRawName)) { SetGoalPair(null); return; }
            var verdict = _goalVerdict;
            if (verdict != null && (verdict.Serial != GoalEffectSerial || verdict.Hs != _igHs || verdict.As != _igAs)) verdict = null;
            var card = verdict?.Feed?.Card;
            bool own = _igBandOwnGoal;
            string who = _igRawName.Trim();
            if (own)
            {
                // The band's words are "자책골" or "name (자책)"; the line wants the name alone.
                who = (_igTheirs ? verdict?.Name.Who : verdict?.Name.OwnBy)?.Trim();
                if (string.IsNullOrEmpty(who)) { SetGoalPair(null); return; }
                SetGoalPair(new GoalPair(new GoalPair.Person(who, ShirtNumber(who, !_igTheirs), null, null, null), null, GoalPair.GoalKind.Own, _igTheirs, _igRawMin));
                return;
            }
            // The card's season figures only for the very player it was made for; the opponents have none.
            bool mine = card != null && !_igTheirs && SameScorer(verdict.Feed.Who, who);
            var man = GoalMan(who, _igTheirs);
            var scorer = new GoalPair.Person(who, ShirtNumber(who, _igTheirs), man?.goals, mine && card.Wm is > 0 ? card.Wm : null, null);
            GoalPair.Person assist = null;
            string helper = _igRawAssist?.Trim();
            if (!string.IsNullOrEmpty(helper) && !SameScorer(helper, who))
                assist = new GoalPair.Person(helper, ShirtNumber(helper, _igTheirs), GoalMan(helper, _igTheirs)?.assists, null,
                    mine && card.Ast is { Season: > 0 } set && SameScorer(set.Name, helper) ? set.Season : null);
            bool pen = verdict?.Feed?.Kind == "PK" || !_scorerPreviewMode && _scorerGoalPen && _scorerHs == _igHs && _scorerAs == _igAs;
            SetGoalPair(new GoalPair(scorer, assist, pen ? GoalPair.GoalKind.Penalty : GoalPair.GoalKind.Goal, _igTheirs, _igRawMin));
        }

        private int? ShirtNumber(string who, bool theirs) => int.TryParse(ScorerShirt(who, theirs), out int no) && no > 0 ? no : null;

        private static LiveMatch.Man GoalMan(string who, bool theirs)
        {
            var m = LiveMatch.MatchNow;
            var men = m == null ? null : m.mineHome != theirs ? m.hMen : m.aMen;
            LiveMatch.Man one = null;
            if (men != null)
                foreach (var p in men)
                {
                    if (p == null || !string.Equals(p.name, who, StringComparison.OrdinalIgnoreCase)) continue;
                    if (one != null) return null;   // two of that name: no figure
                    one = p;
                }
            return one;
        }

        // ---- FM's own goal line ------------------------------------------------------------------------------------------------
        // fm-line-v1 (jacob 12-23 '저기꺼는 없애고', '대신 그건 goal 오버레이 켰을 때만'): FM's lower third (crest, "17 Liam Millar", face) is
        // kept out of sight while our GOAL scene shows the same players. Only two inline style values of FM's element change, and the saved ones go
        // back the moment the line closes, the overlay is switched off, the scene fails or anything goes wrong. No command to FM.
        private readonly FmLineGate _flGate = new();
        private VisualElement _flEl;
        private bool _flAway, _flBroken, _flWas, _flSeen;
        private StyleFloat _flOldOp;
        private StyleEnum<Visibility> _flOldVis;
        private long _flNext, _flFindAt;
        private int _flLooks, _flLogs, _flUp;
        private string _flMatch;
        private IEnumerator<bool> _flFind;

        private void TickFmGoalLine()
        {
            long now = Environment.TickCount64;
            if (now >= _goalPairNext && (_goalPair != null || _igMode is IgMode.Band or IgMode.Moment or IgMode.Check))
            {
                _goalPairNext = now + 100;
                try { RefreshGoalPair(); } catch (Exception) { SetGoalPair(null); }
            }
            TickPairFaces(now);
            if (_flBroken) return;
            try { FmGoalLineFrame(); }
            catch (Exception ex)
            {
                _flBroken = true;   // off for this run; FM's line is FM's again
                StopFmLineFind(); ShowFmGoalLine();
                try { Plugin.L.LogWarning("[goal-line] left to FM: " + ex.GetType().Name + " " + ex.Message); } catch (Exception) { }
            }
        }

        private void FmGoalLineFrame()
        {
            bool on = _igOn && !_igBroken && !_open && _ngRunning && _ngUi != null;
            if (!on)
            {
                if (_flAway) ShowFmGoalLine();
                if (_flFind != null) StopFmLineFind();
                _flWas = false; _flGate.Clear();
                return;
            }
            string match = _ngDate + "|" + _ngA + "|" + _ngB;
            if (match != _flMatch) { ShowFmGoalLine(); StopFmLineFind(); _flMatch = match; _flEl = null; _flLooks = 0; _flFindAt = 0; _flGate.Clear(); }
            StepFmLineFind();
            long ms = Environment.TickCount64;
            if (ms < _flNext) return;
            _flNext = ms + 50;
            if (_flEl != null && _flEl.panel == null) { ShowFmGoalLine(); _flEl = null; _flLooks = 0; _flFindAt = 0; }   // FM built its screen again
            var state = _ngUi.m_matchUIState;
            int shown = state != null && state.m_lowerThirdVisible?.Value == true ? (int)(state.m_lowerThirdType?.Value ?? 0) : 0; bool line = shown == 2;
            bool other = FmLineForBar(ms, shown, state?.m_lowerThirdIsHomeTeam?.Value == _ngHome);   // bar-moments-v1: its lines for a change and a red card
            // Theirs with that switch off never gets a scene of ours: then only a goal already known to be ours may wait for one.
            bool ours = line && state.m_lowerThirdIsHomeTeam?.Value == _ngHome;   // FM says which side its line is about
            bool may = !_goalOurs ? _goalTheirs && line && !ours || _igMode is IgMode.Band or IgMode.Moment : _goalTheirs || ours || _ngWindow.Rise >= 0 && !_ngWindow.ScoredAgainst || _igMode is IgMode.Band or IgMode.Moment;
            bool away = _flGate.Away(ms, line, may, _igPlateUp && _igMode is IgMode.Band or IgMode.Moment or IgMode.Check, _goalPairShown) || other;
            if (line && !_flWas) { _flUp++; _flSeen = false; }
            _flWas = line;
            if (_flEl == null)
            {
                // Once before the first goal, and while a line is up (then it certainly exists). Six looks per match at the most.
                if (_flFind == null && _flLooks < 6 && ms >= _flFindAt && (_flLooks == 0 || line || other)) { _flLooks++; _flFindAt = ms + 1500; _flFind = FindFmGoalLine(line).GetEnumerator(); }
                return;
            }
            if (away == _flAway) return;
            if (away)
            {
                _flOldOp = _flEl.style.opacity; _flOldVis = _flEl.style.visibility;
                _flAway = true;
                _flEl.style.opacity = new StyleFloat(0f);
                _flEl.style.visibility = new StyleEnum<Visibility>(Visibility.Hidden);
            }
            else ShowFmGoalLine();
            if (_flLogs++ < 24) Plugin.L.LogInfo("[goal-line] FM's goal line " + (away ? "out of the way" : "back") + " line=" + line + " scene=" + _igMode + " names=" + _goalPairShown);
        }

        private void ShowFmGoalLine()
        {
            if (!_flAway) return;
            _flAway = false;
            var el = _flEl;
            if (el == null) return;
            try { el.style.opacity = _flOldOp; } catch (Exception) { }
            try { el.style.visibility = _flOldVis; } catch (Exception) { }
        }

        private void StopFmLineFind() { try { _flFind?.Dispose(); } catch (Exception) { } _flFind = null; }

        private void StepFmLineFind()
        {
            if (_flFind == null) return;
            try { for (int i = 0; i < 60; i++) if (!_flFind.MoveNext()) { StopFmLineFind(); return; } }
            catch (Exception) { StopFmLineFind(); }   // FM replaced the screen half way: looked for again
        }

        private static bool FmLineName(string name)
        {
            if (string.IsNullOrEmpty(name)) return false;
            return name.Replace("-", "").Replace("_", "").Replace(" ", "").IndexOf("lowerthird", StringComparison.OrdinalIgnoreCase) >= 0;
        }

        private static VisualElement GuessFmGoalLine(VisualElement text, Rect screen)
        {
            var at = text.worldBound;
            if (at.height < 1f || Mathf.Abs(at.center.x - screen.center.x) > screen.width * .2f) return null;
            float y = (at.center.y - screen.yMin) / screen.height;
            if (y < .5f || y > .95f) return null;
            var line = text;
            for (var up = text.hierarchy.parent; up != null; up = up.hierarchy.parent)
            {
                var box = up.worldBound;
                if (box.width > screen.width * .8f || box.height > screen.height * .25f) break;
                line = up;
            }
            return ReferenceEquals(line, text) ? null : line;
        }

        // 60 elements a frame, the way the save scene looks for the commentary line. The outermost element with that name is taken, and only
        // if it is no bigger than a caption may be when it is up: a name on a whole-screen layer must never blank the match.
        private IEnumerable<bool> FindFmGoalLine(bool up)
        {
            var all = PanelWatch.RecentPanelDocuments() ?? UnityEngine.Object.FindObjectsOfType(Il2CppInterop.Runtime.Il2CppType.Of<UIDocument>());
            if (all == null) yield break;
            yield return false;
            string who = up ? _ngFirst.Name ?? _ngName : null;
            var queue = new Queue<VisualElement>(128);
            int visited = 0;
            VisualElement guess = null;
            foreach (var one in all)
            {
                var doc = one?.TryCast<UIDocument>();
                if (doc == null || !doc.isActiveAndEnabled || (doc.gameObject?.name ?? "").StartsWith(OwnName, StringComparison.Ordinal)) continue;
                var root = doc.rootVisualElement;
                if (root == null || root.worldBound.width < 100f) continue;
                float w = root.worldBound.width, h = root.worldBound.height;
                queue.Clear(); queue.Enqueue(root);
                while (queue.Count > 0 && visited < 8000)
                {
                    var el = queue.Dequeue(); visited++;
                    string name = el.name;
                    if (FmLineName(name))
                    {
                        var box = el.worldBound;
                        if (box.height <= h * .4f && (box.width <= w * .8f || box.height <= h * .25f))
                        {
                            _flEl = el;
                            Plugin.L.LogInfo("[goal-line] found '" + name + "' " + box + " of " + w + "x" + h + " after " + visited);
                            yield break;
                        }
                        if (_flLogs++ < 24) Plugin.L.LogInfo("[goal-line] '" + name + "' is a whole layer (" + box + "), looking inside");
                    }
                    if (name == "BindingExpect_SquadOverview" || name == "CommentaryBar") continue;
                    if (!string.IsNullOrEmpty(who) && !_flSeen && el.TryCast<TextElement>() is { } text && (text.text ?? "").IndexOf(who, StringComparison.OrdinalIgnoreCase) >= 0)
                    {
                        // No element of that name: the scorer's full name in the lower middle of the screen, while FM says its goal line is up, is
                        // that line. The path goes to the log. Anything as big as a layer is left alone.
                        _flSeen = true;
                        var path = new StringBuilder("[goal-line] the scorer's name is in: ");
                        var step = el;
                        for (int i = 0; i < 14 && step != null; i++, step = step.hierarchy.parent) path.Append(i == 0 ? "" : " < ").Append(string.IsNullOrEmpty(step.name) ? "?" : step.name).Append(' ').Append((int)step.worldBound.width).Append('x').Append((int)step.worldBound.height);
                        Plugin.L.LogInfo(path.ToString());
                        guess = GuessFmGoalLine(el, root.worldBound);
                        _flSeen = guess != null;
                    }
                    var children = el.hierarchy;
                    for (int i = 0, n = Math.Min(120, children.childCount); i < n; i++) queue.Enqueue(children.ElementAt(i));
                    yield return false;
                }
            }
            if (guess != null && guess.panel != null)
            {
                _flEl = guess;
                Plugin.L.LogInfo("[goal-line] taken by the scorer's name: '" + guess.name + "' " + guess.worldBound);
                yield break;
            }
            if (_flLogs++ < 24) Plugin.L.LogInfo("[goal-line] no element of that name (" + visited + " looked at, line up " + up + ")");
        }
    }
}
