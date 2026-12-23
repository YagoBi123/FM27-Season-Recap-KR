using System;
using System.Collections.Generic;
using System.Diagnostics;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;
namespace SeasonReview {
    /// <summary>
    /// fm-bottom-v1 (LAB, default OFF; jacob 12-14 16:32 '그거 실험해보자' = bottom-bar option A + 16:33 '자막은 그냥 중간에 떠있어?'):
    /// FM's player-card bar (BindingExpect_SquadOverview) is hidden (visibility hidden = no clicks, opacity 0) and FM's commentary line
    /// (CommentaryBar) slides down into its place (translate only, no relayout). Mouse at the bottom edge (~40 real px) or over the bar
    /// brings FM's own bar back exactly as it was; it hides again 1.2 s after the mouse leaves. FM tactics screen / dialogs / off / no match
    /// → everything restored. Read-only: only inline style values on FM's elements change and the saved values are put back.
    /// Switch: txt word 'hidebottom', json ui.bottom = true.
    /// </summary>
    internal sealed partial class ReportPanel {
        internal bool _fmBottomOn;
        private bool _fbBroken, _fbRecheckLogged;   // Fable FIX-2: an error keeps it off for the session (the 3 s switch read can't turn it back on)
        private VisualElement _fbSquad, _fbCom;
        private float _fbToPx = 1f;
        private bool _fbHidden;
        private DateTime _fbCheckAlive;
        private StyleEnum<Visibility> _fbOldVis; private StyleFloat _fbOldOp; private StyleTranslate _fbOldTr;
        private DateTime _fbNextFind = DateTime.MinValue, _fbRecheck = DateTime.MinValue, _fbLastIn = DateTime.MinValue, _fbCheck = DateTime.MinValue;
        private const string KickKey = "\0kick";
        private int _fbAfterAside; private string _fbNoWhy;   // fb-why-v1 (PC kc43: bar never re-hid after the 2nd tactics screen, no log)
        private int _fbTries, _fbAt, _fbLogs, _fbPreMiss, _fbZeroLooks, _fbKickLooks, _fbKickSeen; private bool _fbWasPre, _fbWasZero; private string _fbMatch;

        // One owner per queue. Only the main-thread job retains a walk between turns.
        // Always release the snapshot on completion, cancellation, timeout or failed interop.
        private readonly Queue<VisualElement> _fbSearch = new(128);
        private readonly Stack<VisualElement> _fbLabels = new(40);
        private string _fbHomeKey, _fbAwayKey, _fbMatchKey;

        private string FbMatchKey(string home, string away)
        {
            if (_fbMatchKey == null || home != _fbHomeKey || away != _fbAwayKey)
            {
                _fbHomeKey = home;
                _fbAwayKey = away;
                _fbMatchKey = home + "|" + away;
            }
            return _fbMatchKey;
        }

        private void TickFmBottom(bool aside)
        {
            using var bottomTime = InFmPerf.Enabled && _fmBottomOn ? new InFmPerf.Timer(PerfPart.FmBottom) : default;
            TickFmBottomState(aside);
            if (_fbJob != null)
            {
                using (TimeHitch("fmbottom", _fbTask switch
                {
                    FbWork.Find => "find", FbWork.Recheck => "recheck", FbWork.Lift => "lift", _ => "colours"
                })) AdvanceBottomWalk();
            }
        }

        private void TickFmBottomState(bool aside)
        {
            var cn = LiveMatch.CardNow;
            string mk = cn == null ? null : FbMatchKey(cn.Value.Home, cn.Value.Away);
            // fb-zero-v1 (PC c28h: FM shows the live pitch + bar at 00:00 for 1–2 s before our KO): a shown 00:00 clock
            // counts as play for the bar; only a blank clock is pre-kick. Looks at 00:00 retry every 0.5 s, uncounted.
            bool kickWin = KickWatch.Last != 0 && unchecked((uint)(Environment.TickCount - KickWatch.Last)) < 10000u;
            bool blankClock = mk != null && string.IsNullOrWhiteSpace(cn.Value.Min) && !kickWin;   // Fable c30 S-1: blank clock right after kick-off = play
            bool zeroClock = mk != null && !blankClock && IsPreKick(cn.Value.Min);
            bool want = _fmBottomOn && !_fbBroken && !aside && !_open && mk != null && !blankClock
                && !IsHalfTimePeriod(cn.Value.Period) && !IsFullTimePeriod(cn.Value.Period)   // R-1: FM's own bar at HT/FT
                && !IsShootoutOrBreak(cn.Value.Period, cn.Value.Min);   // fb-pk-v1 (jacob 12-15 '승부차기화면 밑에…에펨기본기능'): FM's own shoot-out display keeps its place
            // fb-kick-v1 (PC c29: our match read lands 2–5 s after FM's kick-off event, so the bar stayed up to ~7 s): in the
            // 10 s after FM's own kick-off event with no match card yet, find and hide the bar under a placeholder key.
            if (mk == null && _fmBottomOn && !_fbBroken && !aside && !_open && kickWin)
            {
                var en = DateTime.UtcNow;
                if (_fbKickSeen != KickWatch.Last) { CancelBottomWalk(); _fbKickSeen = KickWatch.Last; _fbKickLooks = 0; }   // Fable c30 N-1: fresh looks per kick-off event
                if (_fbMatch != KickKey)
                {
                    CancelBottomWalk();
                    // Fable c30 FIX-1: keep a live hidden pick (2nd half / ET read gap); only a fresh start resets (S-2: per-match fields too)
                    if (_fbSquad == null) { _fbLiftOff = false; _fbLiftSlow = 0; _fbRecheckLogged = false; _fbZeroLooks = 0; _fbPreMiss = 0; _fbTries = 0; _fbNextFind = en.AddSeconds(0.3); _fbKickLooks = 0; }
                    _fbMatch = KickKey;
                }
                if (_fbPickReady)
                {
                    if (!AcceptBottomPick(en, true)) return;
                }
                if (_fbSquad == null && _fbJob == null && en >= _fbNextFind && _fbKickLooks < 8)
                {
                    _fbKickLooks++;
                    _fbNextFind = en.AddSeconds(_fbKickLooks < 3 ? 0.5 : 1.5);
                    StartBottomWalk(FbWork.Find, FindFmBottomSteps(null));
                }
                if (_fbSquad != null && !_fbHidden) { try { HideFmBottom(); } catch (Exception) { } }
                return;
            }
            // fb-prekick-v1 (PC c28f: FM's bar showed ~4 s after KO while we waited to look for it): look for the bar
            // in the pre-kick window (find only, nothing hidden; tries not counted), so the hide is instant at KO.
            if (!want && _fmBottomOn && !_fbBroken && !aside && !_open && blankClock)
            {
                ShowFmBottom("pre-kick");   // Fable S-1: never keep FM's bar hidden while the clock reads pre-kick
                if (_fbMatch != mk) { _fbMatch = mk; _fbLiftOff = false; _fbLiftSlow = 0; _fbRecheckLogged = false; _fbTries = 0; _fbPreMiss = 0; _fbZeroLooks = 0; _fbSquad = _fbCom = null; _fbHidden = false; _fbNextFind = DateTime.UtcNow.AddSeconds(2); }
                var pnow = DateTime.UtcNow;
                _fbWasPre = true;
                if (_fmColNext < pnow.AddSeconds(4)) _fmColNext = pnow.AddSeconds(4);   // FM colour read ~4 s after KO, not on the KO frame
                // Fable S-1 (c28h): FM builds the bar only at KO → no pre-kick walks, just the restore/reset above
                return;
            }
            if (!want)
            {
                if (aside) { _fbAfterAside = 6; _fbNoWhy = null; }   // Fable c56 N-3: fresh reasons per spell
                if (_fbAfterAside > 0 && !aside && _fmBottomOn && !_fbBroken) { string nw = _open ? "report open" : mk == null ? "no match card" : blankClock ? "blank clock" : "period " + cn.Value.Period; if (nw != _fbNoWhy) { _fbNoWhy = nw; try { Plugin.L.LogInfo("[fmbottom] after FM screen, not hiding: " + nw); } catch (Exception) { } } }
                ShowFmBottom(!_fmBottomOn || _fbBroken ? "off" : aside ? "FM screen/dialog" : "no match");
                // fm-bottom-v3 (PC a3a7b253 17f: after HT FM's new bar stayed up while we kept hiding the old one): every break, FM screen
                // or match end drops the pick, so the bar is found fresh when play goes on
                if (_fbSquad != null || mk == null || _fbTries != 0) { _fbSquad = _fbCom = null; _fbTries = 0; _fbNextFind = DateTime.MinValue; _fbHidden = false; }
                return;
            }
            int t = Environment.TickCount; if (!_fbPickReady && unchecked(t - _fbAt) < 80) return; _fbAt = t;
            var now = DateTime.UtcNow;
            // fb-ko-fast-v1 (PC c28g: FM builds the bar only at KO, so pre-kick never finds it): leaving pre-kick, look
            // ~0.3 s after KO (out of the KO frame, bar visible well under 1 s) instead of 2 s
            // Fable FIX-1 (c28i): a long shown 00:00 pre-match can spend the looks; when the clock first leaves zero, start fresh
            if (zeroClock) _fbWasZero = true;
            else if (_fbWasZero) { _fbWasZero = false; if (_fbSquad == null) { _fbTries = 0; _fbNextFind = now.AddSeconds(0.3); } }
            if (_fbWasPre) { _fbWasPre = false; _fbPreMiss = 0; if (_fbSquad == null) _fbNextFind = now.AddSeconds(0.3); }
            try
            {
                if (_fbMatch == KickKey) _fbMatch = mk; else if (_fbMatch != mk) { CancelBottomWalk(); _fbMatch = mk; _fbLiftOff = false; _fbLiftSlow = 0; _fbRecheckLogged = false; _fbTries = 0; _fbZeroLooks = 0; _fbNextFind = now.AddSeconds(2); }   // fb-kick-v1: keep the kick-off pick   // ko-stagger-v1 (PC c28c: KO frame 21.8 ms = fmbottom find+recheck + fmcol + coin + pp): first find 2 s after KO
                if (_fbSquad != null && (!_fbHidden || now >= _fbCheckAlive))
                {
                    _fbCheckAlive = now.AddMilliseconds(400);
                    bool alive = false;
                    try { alive = _fbSquad.parent != null && _fbSquad.worldBound.height > 1f; } catch (Exception) { }
                    if (!alive) { ShowFmBottom("lost"); _fbSquad = _fbCom = null; }
                }
                // Consume a finished search in a different turn. Mouse and commentary
                // polling against an existing bar continue even while a recheck waits.
                if (_fbPickReady && !AcceptBottomPick(now, false) && _fbSquad == null) return;
                if (_fbSquad == null)
                {
                    if (_fbJob != null || now < _fbNextFind) return;
                    bool zl = zeroClock && ++_fbZeroLooks <= 20;   // ≤ 10 s of uncounted 00:00 looks per match
                    if (zl) _fbNextFind = now.AddSeconds(0.5); else _fbTries++; if (!zl) _fbNextFind = now.AddSeconds(_fbTries switch { 1 => 0.3, 2 => 0.6, 3 => 1.2, < 7 => 3, _ => 60 });   // Fable S-2: short ladder right after KO
                    StartBottomWalk(FbWork.Find, FindFmBottomSteps(null));
                    return;
                }
                // mouse at the bottom edge, or over FM's bar while it is shown → FM's own bar
                bool inZone = false;
                if (GameHasFocus() && GetCursorPos(out var pt))
                {
                    var o = new TbPoint();
                    if (ClientToScreen(GetForegroundWindow(), ref o))
                    {
                        float cx = pt.X - o.X, cy = pt.Y - o.Y;
                        if (cy >= Screen.height - 40f && cy <= Screen.height + 2f && cx >= 0f && cx <= Screen.width) inZone = true;
                        else if (!_fbHidden) { var r = _fbSquad.worldBound; float k = _fbToPx; if (cx >= r.xMin * k - 10f && cx <= r.xMax * k + 10f && cy >= r.yMin * k - 10f && cy <= r.yMax * k + 10f) inZone = true; }
                    }
                }
                if (inZone) { _fbLastIn = now; ShowFmBottom(null); return; }
                if ((now - _fbLastIn).TotalSeconds < 1.2) return;
                if (_fbHidden && BottomRecheckDue(now) && _fbJob == null && !_fbPickReady)
                {
                    _fbRecheck = now.AddSeconds(30);
                    StartBottomWalk(FbWork.Recheck, FindFmBottomSteps(_fbSquad));
                }
                if (!_fbHidden || now >= _fbCheck)
                {
                    _fbCheck = now.AddSeconds(1);
                    if (!_fbHidden) _inFmBudget.Hold(); // a fresh hide is a separate turn
                    _fbLastStyleFrame = _inFmBudget.Frame;
                    using (TimeHitch("fmbottom", "Hide")) HideFmBottom();
                }
                if (_fbCom != null && now >= _fbComAt && (_scorerPendingGoal || _fbComN < 120)) { _fbComAt = now.AddMilliseconds(500);   /* Fable c33 R-1: after the 120 logged lines, walk only while a goal waits for its name */ try { ProbeCommentary(cn.Value, mk); } catch (Exception) { } }   // com-probe-v1
                if (_fbHidden && _fbJob == null && !_fbPickReady)
                {
                    if (now >= _fbLiftAt)
                    {
                        _fbLiftAt = now.AddSeconds(1);
                        try { LiftFmPopsCheap(); } catch (Exception) { }
                    }
                    if (_fbJob == null && now >= _fmColNext)
                        StartBottomWalk(FbWork.Colours, ProbeFmCols(_fbSquad, mk));
                }
            }
            catch (Exception e)
            {
                ShowFmBottom("error"); _fbBroken = true;
                try { Plugin.L.LogWarning("[fmbottom] switched off for this session after an error: " + e.Message); } catch (Exception) { }
            }
        }

        /* com-probe-v1 (12-15 night, jacob 'GOAL·득점 카드 궁극적으로 인게임'): FM's commentary line may name the scorer at the goal moment, before
           FM's goal record (5–19 s late). Log every change of its text (≤40 labels, every 0.5 s, ≤120 lines a match) with the score, to compare
           against '[goal-diag]' times on the PC. Read only. */
        private DateTime _fbComAt = DateTime.MinValue; private string _fbComLast, _fbComMatch; private int _fbComN;
        // com-name-v1 (jacob 12-16 'JH는 문제없는데 우리는 왜'): scorer from FM's commentary line. Korean '<이름>의 골' / English '<Name> scores'.
        private static readonly System.Text.RegularExpressions.Regex ComGoalRx = new(@"(?:(?<n>[\p{L}][\p{L}'\-\.]{1,30})(?:\s*선수)?의\s*골(?!키|문|대|망|라인|킥|에어리어|득실))|(?:(?<e>[\p{Lu}][\p{L}'\-]{1,30})\s+scores)", System.Text.RegularExpressions.RegexOptions.CultureInvariant);
        private string _comGoalName; private DateTime _comGoalAt = DateTime.MinValue;
        /// <summary>The commentary scorer seen within [goalAt − 2 s, goalAt + 20 s], or null.</summary>
        private string ComScorerNear(DateTime goalAt) => _comGoalName != null && _comGoalAt >= goalAt.AddSeconds(-2) && _comGoalAt <= goalAt.AddSeconds(20) ? _comGoalName : null;
        private void ProbeCommentary((string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) cn, string mk)
        {
            if (_fbComMatch != mk) { _fbComMatch = mk; _fbComN = 0; _fbComLast = null; _comGoalName = null; }
            // Preserve the first 160 UTF-16 units of the joined text. Read
            // each IL2CPP label once and only materialize changes.
            Span<char> buf = stackalloc char[160];
            int len = 0, seen = 0;
            var stack = _fbLabels;
            try
            {
                stack.Push(_fbCom);
                while (stack.Count > 0 && seen < 40)
                {
                    var el = stack.Pop(); seen++;
                    TextElement te = null; try { te = el.TryCast<TextElement>(); } catch (Exception) { }
                    if (te != null && len < buf.Length)
                    {
                        var label = te.text.AsSpan().Trim();
                        if (!label.IsEmpty)
                        {
                            if (len > 0)
                            {
                                int sep = Math.Min(3, buf.Length - len);
                                " | ".AsSpan(0, sep).CopyTo(buf.Slice(len));
                                len += sep;
                            }
                            int take = Math.Min(label.Length, buf.Length - len);
                            label.Slice(0, take).CopyTo(buf.Slice(len));
                            len += take;
                        }
                    }
                    for (int i = el.childCount - 1; i >= 0; i--) stack.Push(el[i]);
                }
            }
            finally { stack.Clear(); }
            if (_fbComLast != null && buf.Slice(0, len).SequenceEqual(_fbComLast.AsSpan())) return;
            string t = _fbComLast = new string(buf.Slice(0, len));
            var gm = ComGoalRx.Match(t);   // com-name-v1: FM's own line names the scorer ~3 s after the goal ('들어갑니다!!! Stansfield의 골!!!')
            if (gm.Success) { _comGoalName = gm.Groups["n"].Success && gm.Groups["n"].Length > 0 ? gm.Groups["n"].Value : gm.Groups["e"].Value; _comGoalAt = DateTime.UtcNow; Plugin.L.LogInfo("[com-name] " + _comGoalName + " at " + cn.Min); }
            // Keep the sample count and the scorer lookup above independent of diagnostic output.
            if (++_fbComN > 120 || !_comProbe) return;
            Plugin.L.LogInfo("[com-probe] " + DateTime.Now.ToString("HH:mm:ss.f") + " " + cn.Hs + "-" + cn.As + " " + cn.Min + " · " + t);
        }

        // Prefer the next diagnostic snapshot during the last five seconds.
        // Never delay a due search if the probe stopped or the snapshot expired.
        private bool BottomRecheckDue(DateTime now) =>
            now >= _fbRecheck || ((_fbRecheck - now).TotalSeconds <= 5 &&
                PanelWatch.RecentPanelDocuments() != null);

        private void HideFmBottom()
        {
            if (_fbSquad == null) return;
            if (!_fbHidden)
            {
                _fbOldVis = _fbSquad.style.visibility; _fbOldOp = _fbSquad.style.opacity;
                if (_fbOldOp.keyword == StyleKeyword.Undefined && _fbOldOp.value <= 0.01f) _fbOldOp = new StyleFloat(StyleKeyword.Null);
                if (_fbCom != null) _fbOldTr = _fbCom.style.translate;
            }
            // Avoid invalidating the same hidden tree every second. Reassert
            // either property if FM restored it under us.
            var style = _fbSquad.style;
            if (!_fbHidden || style.visibility.keyword != StyleKeyword.Undefined || style.visibility.value != Visibility.Hidden)
                style.visibility = new StyleEnum<Visibility>(Visibility.Hidden);
            if (!_fbHidden || style.opacity.keyword != StyleKeyword.Undefined || style.opacity.value != 0f)
                style.opacity = new StyleFloat(0f);
            if (_fbCom != null)
            {
                // the commentary line sits right above the card bar; slide it down by the bar's height (visual only)
                float dy = 0f; try { var rs = _fbSquad.worldBound; var rc = _fbCom.worldBound; dy = Mathf.Max(0f, rs.yMax - rc.yMax - 4f); } catch (Exception) { }
                if (dy > 1f) { _fbDy = dy; _fbCom.style.translate = new StyleTranslate(new Translate(new Length(0f), new Length(dy), 0f)); }
            }
            if (!_fbHidden && _fbLogs++ < 12) Plugin.L.LogInfo("[fmbottom] card bar hidden, commentary at the bottom.");
            _fbHidden = true;
        }

        /* fm-pop-lift-v1 (jacob 12-15 02:26 KST '골넣으면 에펨기본카드 붕떠 · 자막위로맞춰줘'): FM's own pop-ups (goal card etc.) sit on top of
           the card bar; with the bar hidden and the commentary slid down they float. Anything FM shows whose bottom edge sits on the commentary's
           old top (or the bar's top) slides down by the same amount, so it sits right above the commentary. Visual only; put back with the bar. */
        private float _fbDy; private DateTime _fbLiftAt = DateTime.MinValue;
        private readonly List<KeyValuePair<VisualElement, StyleTranslate>> _fbLifted = new List<KeyValuePair<VisualElement, StyleTranslate>>();
        private readonly Queue<KeyValuePair<VisualElement, int>> _fbLiftQ = new(128);
        /* lift-cheap-v1 (Bradford c12: fmbottom spikes 10–17 ms): the scan runs at most once a second, re-applies known lifts
           in between scans (5 s), caps at 600 nodes, and switches itself off for the match after 3 scans over 1.5 ms. */
        private int _fbLiftSlow; private bool _fbLiftOff; private DateTime _fbLiftScanAt = DateTime.MinValue;
        private void LiftFmPopsCheap()
        {
            if (_fbLiftOff) return;
            var now = DateTime.UtcNow;
            if (now < _fbLiftScanAt)
            {
                if (_fbLifted.Count == 0) return;   // Fable R-1: nothing lifted → no scan until the next slot
                foreach (var kv in _fbLifted) { try { var t = kv.Key.resolvedStyle.translate; if (Math.Abs(t.y - _fbDy) > 0.5f) kv.Key.style.translate = new StyleTranslate(new Translate(new Length(0f), new Length(_fbDy), 0f)); } catch (Exception) { } }
                return;
            }
            _fbLiftScanAt = now.AddSeconds(_fbLifted.Count > 0 ? 5 : 2);
            StartBottomWalk(FbWork.Lift, LiftFmPops());
        }
        private bool AlreadyLifted(VisualElement el)
        {
            foreach (var pair in _fbLifted) if (pair.Key == el) return true;
            return false;
        }

        private IEnumerable<int> LiftFmPops()
        {
            if (_fbSquad == null || _fbCom == null || _fbDy < 2f) yield break;
            for (int i = _fbLifted.Count - 1; i >= 0; i--) { var e = _fbLifted[i].Key; bool gone = true; try { gone = e.parent == null; } catch (Exception) { } if (gone) _fbLifted.RemoveAt(i); }
            VisualElement top = _fbCom.parent; var sq = _fbSquad.worldBound;
            for (int up = 0; top != null && up < 8; up++) { Rect tb; try { tb = top.worldBound; } catch (Exception) { break; } if (tb.yMin <= sq.yMin && tb.yMax >= sq.yMax - 1f && tb.xMin <= sq.xMin + 1f) break; try { top = top.parent; } catch (Exception) { top = null; } }
            if (top == null) yield break;
            Rect rc = _fbCom.worldBound, root = top.worldBound; float comTop0 = rc.yMin - _fbDy, sqTop = sq.yMin;
            _fbLiftQ.Clear(); _fbLiftQ.Enqueue(new KeyValuePair<VisualElement, int>(top, 0)); int visited = 0, added = 0;
            while (_fbLiftQ.Count > 0 && visited < 600)
            {
                if ((visited & 7) == 0) yield return 0;
                var kv = _fbLiftQ.Dequeue(); var el = kv.Key; visited++;
                if (el == _fbSquad || el == _fbCom) continue;
                if (kv.Value > 0)
                {
                    Rect b; try { b = el.worldBound; } catch (Exception) { continue; }
                    bool contains = (b.yMin <= sq.yMin && b.yMax >= sq.yMax) || (b.yMin <= rc.yMin && b.yMax >= rc.yMax && b.height > rc.height + 30f);
                    if (!contains && b.width >= 80f && b.width <= root.width * 0.7f && b.height >= 20f && b.height <= root.height * 0.45f
                        && (Math.Abs(b.yMax - comTop0) < 14f || Math.Abs(b.yMax - sqTop) < 14f))
                    {
                        bool vis = false; try { var rs = el.resolvedStyle; vis = rs.display == DisplayStyle.Flex && rs.visibility == Visibility.Visible && rs.opacity > 0.05f; } catch (Exception) { }
                        if (vis && !AlreadyLifted(el) && FbAttached(el, top))
                        {
                            _fbLifted.Add(new KeyValuePair<VisualElement, StyleTranslate>(el, el.style.translate));
                            el.style.translate = new StyleTranslate(new Translate(new Length(0f), new Length(_fbDy), 0f)); added++;
                            string nm = null; try { nm = el.name; } catch (Exception) { }
                            if (_fbLogs++ < 30) Plugin.L.LogInfo("[fmbottom] FM pop-up '" + (nm ?? "?") + "' " + b + " slid down " + _fbDy.ToString("0") + " px (above the commentary).");
                        }
                        continue;
                    }
                    if (contains == false && b.yMax < comTop0 - 300f) continue;   // far above: not ours to look at
                }
                if (kv.Value >= 7) continue;
                try
                {
                    var children = el.hierarchy;
                    int n = Math.Min(80, children.childCount);
                    for (int i = 0; i < n && visited + _fbLiftQ.Count < 600; i++)
                    {
                        VisualElement c = null; try { c = children.ElementAt(i); } catch (Exception) { }
                        if (c != null) _fbLiftQ.Enqueue(new KeyValuePair<VisualElement, int>(c, kv.Value + 1));
                    }
                }
                catch (Exception) { }
            }
        }
        private void UnliftFmPops()
        {
            foreach (var kv in _fbLifted) { try { kv.Key.style.translate = kv.Value; } catch (Exception) { } }
            _fbLifted.Clear();
        }

        private void ShowFmBottom(string why)
        {
            CancelBottomWalk();
            if (!_fbHidden) return;
            _fbHidden = false;
            try { if (_fbSquad != null) { _fbSquad.style.visibility = _fbOldVis; _fbSquad.style.opacity = _fbOldOp; } } catch (Exception) { }
            try { if (_fbCom != null) _fbCom.style.translate = _fbOldTr; } catch (Exception) { }
            UnliftFmPops();
            if (why != null && _fbLogs++ < 16) try { Plugin.L.LogInfo("[fmbottom] card bar back (" + why + ")."); } catch (Exception) { }
        }

        private enum FbWork { None, Find, Recheck, Colours, Lift }
        private FbWork _fbTask;
        private IEnumerator<int> _fbJob;
        private int _fbFirstTick, _fbTurns;
        private int _fbLastStyleFrame = -1;
        private long _fbElapsed, _fbWorst;
        private bool _fbPickReady;
        private UIDocument _fbFoundDoc;
        private VisualElement _fbFoundRoot, _fbFoundSq, _fbFoundCom;
        private float _fbFoundPx;

        private void StartBottomWalk(FbWork kind, IEnumerable<int> steps)
        {
            _fbJob = steps.GetEnumerator();
            _fbTask = kind;
            _fbFirstTick = Environment.TickCount;
            _fbElapsed = _fbWorst = _fbTurns = 0;
        }

        private void ClearBottomWalk()
        {
            try { _fbJob?.Dispose(); } catch (Exception) { }
            _fbJob = null;
            _fbSearch.Clear();
            _fbLiftQ.Clear();
            _fmColQueue.Clear();
        }

        private void CancelBottomWalk()
        {
            if (_fbTask == FbWork.None) return;
            if (_fbTask == FbWork.Colours && _fbJob != null) _fmColNext = DateTime.MinValue;
            ClearBottomWalk();
            _fbTask = FbWork.None;
            _fbPickReady = false;
            _fbFoundDoc = null;
            _fbFoundRoot = _fbFoundSq = _fbFoundCom = null;
        }

        // The queue and the 80 ms interaction poll are independent. A suspended
        // BFS resumes next frame, never on a worker, and never on a restore turn.
        private void AdvanceBottomWalk()
        {
            if (unchecked((uint)(Environment.TickCount - _fbFirstTick)) >= 2500u)
            {
                CancelBottomWalk();
                return;
            }
            if (_fbLastStyleFrame == _inFmBudget.Frame || _asideRestoring ||
                _scorerBind != null || _igBind != GoalBind.None || !TryInFmWork(InFmWork.Bottom)) return;
            long start = Stopwatch.GetTimestamp();
            bool more;
            try
            {
                int checkpoints = 0;
                do
                {
                    more = _fbJob.MoveNext();
                    if (!more || _fbJob.Current == 1) break;
                }
                while (++checkpoints < 64 && Stopwatch.GetTimestamp() - start < Stopwatch.Frequency / 1600 && InFmTimeLeft());
            }
            catch (Exception)
            {
                // Scene replacements can invalidate a previously queued child.
                // Leave any existing live pick intact and retry on the usual ladder.
                CancelBottomWalk();
                return;
            }
            long spent = Stopwatch.GetTimestamp() - start;
            _fbElapsed += spent;
            _fbWorst = Math.Max(_fbWorst, spent);
            ++_fbTurns;
            if (more) return;
            ClearBottomWalk();
            double ms = _fbElapsed * 1000d / Stopwatch.Frequency;
            if (_hitchLab && (_fbTask is FbWork.Find or FbWork.Recheck || _fbWorst > Stopwatch.Frequency / 125))
                try { Plugin.L.LogInfo(FormattableString.Invariant($"[fmbottom] {_fbTask} turns={_fbTurns} workMs={ms:0.000} peakMs={_fbWorst * 1000d / Stopwatch.Frequency:0.000}")); } catch (Exception) { }
            if (_fbTask is FbWork.Find or FbWork.Recheck)
            {
                _fbPickReady = true;
                return;
            }
            if (_fbTask == FbWork.Lift && ms > 1.5 && ++_fbLiftSlow >= 3)
            {
                _fbLiftOff = true;
                try { Plugin.L.LogInfo(FormattableString.Invariant($"[fmbottom] pop-up lift off for this match ({ms:0.0} ms scans).")); } catch (Exception) { }
            }
            CancelBottomWalk();
        }

        // An FM document or any container inside it may have been replaced
        // between turns. Check ancestry before committing, not just parent != null.
        private static bool FbAttached(VisualElement el, VisualElement root)
        {
            for (int i = 0; el != null && i < 128; ++i, el = el.hierarchy.parent)
                if (el == root) return true;
            return false;
        }

        private bool AcceptBottomPick(DateTime now, bool kick)
        {
            if (unchecked((uint)(Environment.TickCount - _fbFirstTick)) >= 2500u)
            {
                CancelBottomWalk();
                return false;
            }
            if (_asideRestoring || _scorerBind != null || _igBind != GoalBind.None ||
                !TryInFmWork(InFmWork.Bottom)) return false;
            var sq = _fbFoundSq;
            var com = _fbFoundCom;
            float px = _fbFoundPx;
            bool recheck = _fbTask == FbWork.Recheck;
            bool valid = false;
            try
            {
                if (sq != null && _fbFoundDoc != null && _fbFoundDoc.isActiveAndEnabled &&
                    _fbFoundDoc.rootVisualElement == _fbFoundRoot && FbAttached(sq, _fbFoundRoot) &&
                    (com == null || FbAttached(com, _fbFoundRoot)))
                {
                    Rect rb = _fbFoundRoot.worldBound, sr = sq.worldBound;
                    valid = rb.width >= 100f && sr.height >= 20f && sr.yMin >= rb.yMin + rb.height * 0.5f;
                    if (valid) px = Screen.width / rb.width;
                }
            }
            catch (Exception) { }
            finally { CancelBottomWalk(); }
            if (recheck && !_fbRecheckLogged)
            {
                _fbRecheckLogged = true;
                if (_hitchLab) Plugin.L.LogInfo("[fmbottom] recheck walk complete.");
            }
            if (!recheck && _fbAfterAside > 0)
            {
                --_fbAfterAside;
                if (_hitchLab) Plugin.L.LogInfo("[fmbottom] after FM screen: " + (valid ? "found" : "none"));
            }
            if (!valid)
            {
                if (sq != null && !recheck) _fbNextFind = now.AddSeconds(.3);
                if (!recheck && _fbLogs++ < 8) Plugin.L.LogInfo("[fmbottom] card bar not found (try " + _fbTries + ").");
                return true;
            }
            if (recheck && sq == _fbSquad) return true;
            if (recheck) ShowFmBottom("FM made a new card bar");
            _fbSquad = sq; _fbCom = com; _fbToPx = px;
            _fbRecheck = now.AddSeconds(30);
            DateTime colours = now.AddSeconds(kick ? 2 : 1);
            if (_fmColNext < colours) _fmColNext = colours;
            if (_fbLogs++ < 8) Plugin.L.LogInfo("[fmbottom] card bar found" + (com != null ? " + commentary line" : "") + ".");
            return true;
        }

        // Preserve the 8,000-element document-order BFS prefix and the ranking:
        // visible first, our currently hidden pick second, other hidden bars last.
        private IEnumerable<int> FindFmBottomSteps(VisualElement mine)
        {
            int bestRank = -1;
            // First search, re-entry, and lost bars always get a fresh snapshot.
            // A periodic recheck alone can borrow one no more than 200 ms old.
            var cached = mine == null ? null : PanelWatch.RecentPanelDocuments();
            var all = cached ?? UnityEngine.Object.FindObjectsOfType(Il2CppType.Of<UIDocument>());
            if (all == null) yield break;
            yield return 1; // isolate the native document snapshot from tree traversal
            var queue = _fbSearch;
            int visited = 0;
            const int limit = 8000;
            try
            {
                for (int d = 0; d < all.Length && visited < limit; d++)
                {
                    yield return 0;
                    var doc = all[d]?.TryCast<UIDocument>();
                    if (doc == null || !doc.isActiveAndEnabled) continue;
                    string gname = ""; try { gname = doc.gameObject?.name ?? ""; } catch (Exception) { }
                    if (gname.StartsWith(OwnName, StringComparison.Ordinal) || gname.IndexOf("SeasonRecap", StringComparison.OrdinalIgnoreCase) >= 0) continue;
                    VisualElement root = null; try { root = doc.rootVisualElement; } catch (Exception) { }
                    if (root == null) continue;
                    var rb = root.worldBound; if (rb.width < 100f) continue;
                    queue.Enqueue(root);
                    VisualElement com = null;
                    bool pickedHere = false;
                    while (queue.Count > 0 && visited < limit)
                    {
                        if ((visited & 7) == 0) yield return 0;
                        var el = queue.Dequeue(); visited++;
                        string nm = null; try { nm = el.name; } catch (Exception) { }
                        if (nm == "BindingExpect_SquadOverview")
                        {
                            var sr = el.worldBound;
                            if (sr.height < 20f || sr.yMin < rb.yMin + rb.height * 0.5f)
                            {
                                if (_fbLogs++ < 8) Plugin.L.LogInfo("[fmbottom] card bar box looks wrong (" + sr + "), left alone.");
                                continue;
                            }
                            bool shown = false;
                            try { var rs = el.resolvedStyle; shown = rs.display == DisplayStyle.Flex && rs.visibility == Visibility.Visible && rs.opacity > 0.01f; }
                            catch (Exception) { }
                            int rank = el == mine ? 1 : shown ? 2 : 0;
                            if (rank > bestRank)
                            {
                                pickedHere = true;
                                bestRank = rank; _fbFoundSq = el; _fbFoundCom = com; _fbFoundPx = Screen.width / rb.width;
                                _fbFoundDoc = doc; _fbFoundRoot = root;
                            }
                            // Strictly greater wins. The first shown bar cannot be
                            // replaced, but its own document's first commentary matters.
                            if (bestRank == 2 && com != null) yield break;
                            continue;
                        }
                        if (com == null && nm == "CommentaryBar")
                        {
                            com = el;
                            if (pickedHere) _fbFoundCom = com;
                            if (bestRank == 2) yield break;
                        }
                        // Same BFS prefix. Never marshal children past the visit limit.
                        if (visited + queue.Count >= limit) continue;
                        try
                        {
                            var children = el.hierarchy;
                            int n = Math.Min(120, children.childCount);
                            for (int i = 0; i < n && visited + queue.Count < limit; i++)
                            {
                                VisualElement c = null; try { c = children.ElementAt(i); } catch (Exception) { }
                                if (c != null) queue.Enqueue(c);
                            }
                        }
                        catch (Exception) { }
                    }
                    if (bestRank == 2) yield break;
                }
            }
            finally { queue.Clear(); }
        }
    }
}
