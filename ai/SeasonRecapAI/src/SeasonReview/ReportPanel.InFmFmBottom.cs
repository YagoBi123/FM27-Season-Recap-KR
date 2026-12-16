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
        private StyleEnum<Visibility> _fbOldVis; private StyleFloat _fbOldOp; private StyleTranslate _fbOldTr;
        private DateTime _fbNextFind = DateTime.MinValue, _fbRecheck = DateTime.MinValue, _fbLastIn = DateTime.MinValue, _fbCheck = DateTime.MinValue;
        private const string KickKey = "\0kick";
        private int _fbAfterAside; private string _fbNoWhy;   // fb-why-v1 (PC kc43: bar never re-hid after the 2nd tactics screen, no log)
        private int _fbTries, _fbAt, _fbLogs, _fbPreMiss, _fbZeroLooks, _fbKickLooks, _fbKickSeen; private bool _fbWasPre, _fbWasZero; private string _fbMatch;

        // Main-thread scratch only. Clear on early exits too: FM elements must
        // never be kept alive by a partial search or a failed interop call.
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
                if (_fbKickSeen != KickWatch.Last) { _fbKickSeen = KickWatch.Last; _fbKickLooks = 0; }   // Fable c30 N-1: fresh looks per kick-off event
                if (_fbMatch != KickKey)
                {
                    // Fable c30 FIX-1: keep a live hidden pick (2nd half / ET read gap); only a fresh start resets (S-2: per-match fields too)
                    if (_fbSquad == null) { _fbLiftOff = false; _fbLiftSlow = 0; _fbRecheckLogged = false; _fbZeroLooks = 0; _fbPreMiss = 0; _fbTries = 0; _fbNextFind = en.AddSeconds(0.3); _fbKickLooks = 0; }
                    _fbMatch = KickKey;
                }
                if (_fbSquad == null && en >= _fbNextFind && _fbKickLooks < 8)   // Fable c30 R-1: ≤8 looks in the window
                {
                    _fbKickLooks++;
                    _fbNextFind = en.AddSeconds(_fbKickLooks < 3 ? 0.5 : 1.5);
                    _inFmBudget.Hold();
                    try { FindFmBottom(); } catch (Exception) { _fbSquad = _fbCom = null; }
                    if (_fbSquad != null)
                    {
                        _fbRecheck = en.AddSeconds(30);
                        if (_fmColNext < en.AddSeconds(2)) _fmColNext = en.AddSeconds(2);
                        if (_fbLogs++ < 8) Plugin.L.LogInfo("[fmbottom] card bar found at FM's kick-off event.");
                    }
                }
                if (_fbSquad != null && !_fbHidden) { try { HideFmBottom(); } catch (Exception) { } }
                return;
            }
            // fb-prekick-v1 (PC c28f: FM's bar showed ~4 s after KO while we waited to look for it): look for the bar
            // in the pre-kick window (find only, nothing hidden; tries not counted), so the hide is instant at KO.
            if (!want && _fmBottomOn && !_fbBroken && !aside && !_open && blankClock)
            {
                if (_fbHidden) ShowFmBottom("pre-kick");   // Fable S-1: never keep FM's bar hidden while the clock reads pre-kick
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
                if (_fbSquad != null || mk == null) { _fbSquad = _fbCom = null; _fbTries = 0; _fbNextFind = DateTime.MinValue; _fbHidden = false; }
                return;
            }
            int t = Environment.TickCount; if (unchecked(t - _fbAt) < 80) return; _fbAt = t;
            var now = DateTime.UtcNow;
            // fb-ko-fast-v1 (PC c28g: FM builds the bar only at KO, so pre-kick never finds it): leaving pre-kick, look
            // ~0.3 s after KO (out of the KO frame, bar visible well under 1 s) instead of 2 s
            // Fable FIX-1 (c28i): a long shown 00:00 pre-match can spend the looks; when the clock first leaves zero, start fresh
            if (zeroClock) _fbWasZero = true;
            else if (_fbWasZero) { _fbWasZero = false; if (_fbSquad == null) { _fbTries = 0; _fbNextFind = now.AddSeconds(0.3); } }
            if (_fbWasPre) { _fbWasPre = false; _fbPreMiss = 0; if (_fbSquad == null) _fbNextFind = now.AddSeconds(0.3); }
            try
            {
                if (_fbMatch == KickKey) _fbMatch = mk; else if (_fbMatch != mk) { _fbMatch = mk; _fbLiftOff = false; _fbLiftSlow = 0; _fbRecheckLogged = false; _fbTries = 0; _fbZeroLooks = 0; _fbNextFind = now.AddSeconds(2); }   // fb-kick-v1: keep the kick-off pick   // ko-stagger-v1 (PC c28c: KO frame 21.8 ms = fmbottom find+recheck + fmcol + coin + pp): first find 2 s after KO
                if (_fbSquad != null) { bool alive = false; try { alive = _fbSquad.parent != null && _fbSquad.worldBound.height > 1f; } catch (Exception) { } if (!alive) { ShowFmBottom("lost"); _fbSquad = _fbCom = null; } }
                if (_fbSquad == null)
                {
                    if (now < _fbNextFind) return;
                    bool zl = zeroClock && ++_fbZeroLooks <= 20;   // ≤ 10 s of uncounted 00:00 looks per match
                    if (zl) _fbNextFind = now.AddSeconds(0.5); else _fbTries++; if (!zl) _fbNextFind = now.AddSeconds(_fbTries switch { 1 => 0.3, 2 => 0.6, 3 => 1.2, < 7 => 3, _ => 60 });   // Fable S-2: short ladder right after KO
                    _inFmBudget.Hold(); var fsw = System.Diagnostics.Stopwatch.StartNew(); FindFmBottom(); fsw.Stop();   // R-2
                    if (_fbAfterAside > 0) { _fbAfterAside--; try { Plugin.L.LogInfo("[fmbottom] after FM screen: look " + _fbTries + (zl ? " (00:00)" : "") + " → " + (_fbSquad != null ? "found" : "none") + " " + fsw.Elapsed.TotalMilliseconds.ToString("0.0") + " ms, next in " + (_fbNextFind - now).TotalSeconds.ToString("0.0") + " s."); } catch (Exception) { } }
                    if (_fbSquad == null) { if (!zl && _fbLogs++ < 8) Plugin.L.LogInfo("[fmbottom] card bar not found (try " + _fbTries + ", " + fsw.Elapsed.TotalMilliseconds.ToString("0.0") + " ms)."); return; }
                    _fbRecheck = now.AddSeconds(30);                                   // ko-stagger-v1: no recheck walk right after a find
                    if (_fmColNext < now.AddSeconds(1)) _fmColNext = now.AddSeconds(1); // ko-stagger-v1: FM colour read 1 s later, not same frame
                    if (_fbLogs++ < 8) Plugin.L.LogInfo("[fmbottom] card bar found" + (_fbCom != null ? " + commentary line" : "") + " (" + fsw.Elapsed.TotalMilliseconds.ToString("0.0") + " ms).");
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
                if (_fbHidden && now >= _fbRecheck)   // fm-bottom-v3: FM may build a new bar without removing the old one → look again every 10 s
                {
                    _fbRecheck = now.AddSeconds(30);   // Fable R-1: every 30 s (a walk can visit up to 8,000 nodes)
                    var oldSq = _fbSquad; var oldCom = _fbCom;
                    _inFmBudget.Hold(); var rsw = System.Diagnostics.Stopwatch.StartNew(); bool got = FindFmBottomFresh(oldSq, out var nSq, out var nCom, out float nPx); rsw.Stop();
                    if (!_fbRecheckLogged) { _fbRecheckLogged = true; Plugin.L.LogInfo("[fmbottom] recheck walk " + rsw.Elapsed.TotalMilliseconds.ToString("0.0") + " ms."); }
                    if (got && nSq != oldSq)
                    {
                        ShowFmBottom("FM made a new card bar");
                        _fbSquad = nSq; _fbCom = nCom; _fbToPx = nPx;
                    }
                }
                if (!_fbHidden || now >= _fbCheck) { _fbCheck = now.AddSeconds(1); HideFmBottom();  try { ProbeFmCols(_fbSquad, mk); } catch (Exception) { } }
                if (_fbCom != null && now >= _fbComAt && (_scorerPendingGoal || _fbComN < 120)) { _fbComAt = now.AddMilliseconds(500);   /* Fable c33 R-1: after the 120 logged lines, walk only while a goal waits for its name */ try { ProbeCommentary(cn.Value, mk); } catch (Exception) { } }   // com-probe-v1
                if (_fbHidden && now >= _fbLiftAt) { _fbLiftAt = now.AddMilliseconds(1000); try { LiftFmPopsCheap(); } catch (Exception) { } }   // FM's binding may set values back → re-apply once a second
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

        private void HideFmBottom()
        {
            if (_fbSquad == null) return;
            if (!_fbHidden)
            {
                _fbOldVis = _fbSquad.style.visibility; _fbOldOp = _fbSquad.style.opacity;
                if (_fbOldOp.keyword == StyleKeyword.Undefined && _fbOldOp.value <= 0.01f) _fbOldOp = new StyleFloat(StyleKeyword.Null);
                if (_fbCom != null) _fbOldTr = _fbCom.style.translate;
            }
            _fbSquad.style.visibility = new StyleEnum<Visibility>(Visibility.Hidden);   // hidden = not picked: no clicks reach the cards
            _fbSquad.style.opacity = new StyleFloat(0f);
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
        private readonly Queue<KeyValuePair<VisualElement, int>> _fbLiftQ = new Queue<KeyValuePair<VisualElement, int>>();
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
            long started = Stopwatch.GetTimestamp();
            try { LiftFmPops(); }
            finally { _fbLiftQ.Clear(); }
            double ms = (Stopwatch.GetTimestamp() - started) * 1000.0 / Stopwatch.Frequency;
            if (ms > 1.5 && ++_fbLiftSlow >= 3) { _fbLiftOff = true; Plugin.L.LogInfo("[fmbottom] pop-up lift off for this match (" + ms.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture) + " ms scans)."); }
        }
        private bool AlreadyLifted(VisualElement el)
        {
            foreach (var pair in _fbLifted) if (pair.Key == el) return true;
            return false;
        }

        private void LiftFmPops()
        {
            if (_fbSquad == null || _fbCom == null || _fbDy < 2f) return;
            for (int i = _fbLifted.Count - 1; i >= 0; i--) { var e = _fbLifted[i].Key; bool gone = true; try { gone = e.parent == null; } catch (Exception) { } if (gone) _fbLifted.RemoveAt(i); }
            VisualElement top = _fbCom.parent; var sq = _fbSquad.worldBound;
            for (int up = 0; top != null && up < 8; up++) { Rect tb; try { tb = top.worldBound; } catch (Exception) { break; } if (tb.yMin <= sq.yMin && tb.yMax >= sq.yMax - 1f && tb.xMin <= sq.xMin + 1f) break; try { top = top.parent; } catch (Exception) { top = null; } }
            if (top == null) return;
            Rect rc = _fbCom.worldBound, root = top.worldBound; float comTop0 = rc.yMin - _fbDy, sqTop = sq.yMin;
            _fbLiftQ.Clear(); _fbLiftQ.Enqueue(new KeyValuePair<VisualElement, int>(top, 0)); int visited = 0, added = 0;
            while (_fbLiftQ.Count > 0 && visited < 600)
            {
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
                        if (vis && !AlreadyLifted(el))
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
            if (!_fbHidden) return;
            _fbHidden = false;
            try { if (_fbSquad != null) { _fbSquad.style.visibility = _fbOldVis; _fbSquad.style.opacity = _fbOldOp; } } catch (Exception) { }
            try { if (_fbCom != null) _fbCom.style.translate = _fbOldTr; } catch (Exception) { }
            UnliftFmPops();
            if (why != null && _fbLogs++ < 16) try { Plugin.L.LogInfo("[fmbottom] card bar back (" + why + ")."); } catch (Exception) { }
        }

        /// <summary>Bounded walk of FM's documents for the card bar and the commentary line (names from the PC 38a916db probe).</summary>
        private void FindFmBottom()
        {
            _fbSquad = _fbCom = null;
            if (FindFmBottomFresh(null, out var sq, out var com, out float px)) { _fbSquad = sq; _fbCom = com; _fbToPx = px; }
        }

        /// <summary>fm-bottom-v3: all card bars in FM's documents; a shown one wins over a hidden one (FM keeps an old one after HT),
        /// the one we hid ourselves ('mine') counts as shown only when nothing else is.</summary>
        private bool FindFmBottomFresh(VisualElement mine, out VisualElement squadOut, out VisualElement comOut, out float toPx)
        {
            squadOut = comOut = null; toPx = 1f; int bestRank = -1;
            var all = UnityEngine.Object.FindObjectsOfType(Il2CppType.Of<UIDocument>());
            if (all == null) return false;
            var queue = _fbSearch;
            int visited = 0;
            const int limit = 8000;
            try
            {
                for (int d = 0; d < all.Length && visited < limit; d++)
                {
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
                                bestRank = rank; squadOut = el; comOut = com; toPx = Screen.width / rb.width;
                            }
                            // Strictly greater wins. The first shown bar cannot be
                            // replaced, but its own document's first commentary matters.
                            if (bestRank == 2 && com != null) return true;
                            continue;
                        }
                        if (com == null && nm == "CommentaryBar")
                        {
                            com = el;
                            if (pickedHere) comOut = com;
                            if (bestRank == 2) return true;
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
                    if (bestRank == 2) return true;
                }
                return squadOut != null;
            }
            finally { queue.Clear(); }
        }
    }
}
