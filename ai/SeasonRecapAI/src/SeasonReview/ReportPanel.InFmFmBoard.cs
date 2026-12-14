using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Text;
using System.Text.RegularExpressions;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// one-board-v1 (LAB, jacob 12-14 15:16 '둘중 하나만 쓸수있게'): while one of our scoreboard skins is on, only one board shows.
    /// 'hide' (default) = FM's own match scoreboard gets visibility:hidden (an inline style on that one FM element, put back the moment
    /// the skin goes off, the match ends or our board is closed); 'cover' = FM's board stays and ours sits on its exact spot;
    /// 'both' = old behaviour. FM's board is found by its match clock label (mm:ss near the top of the screen) and the small box around it.
    /// Nothing else in FM is touched; no game data is written. Logs '[fmboard]' lines so the PC check can see what was found.
    /// </summary>
    internal partial class ReportPanel
    {
        private static readonly Regex FmClockRx = new(@"^\d{1,3}:\d{2}$", RegexOptions.Compiled);
        private string _fmBoard = "cover";
        private VisualElement _fmSbEl, _fmSbClock;
        private StyleEnum<Visibility> _fmSbOldVis; private StyleFloat _fmSbOldOp;   // Fable R-3: FM's own inline value, put back as it was
        private Rect _fmSbRect;          // screen pixels
        private float _fmSbToPx = 1f;    // fable-r3: kept so the 1 s check can re-measure the box (window resize)
        private bool _fmSbHidden;
        private int _fmSbTries, _fmSbLogs;
        private DateTime _fmSbNext = DateTime.MinValue, _fmSbCheck = DateTime.MinValue;
        private long _fmSbTicks; private int _fmSbFinds;
        private DateTime _fmSbLostAt = DateTime.MinValue, _fmSbTryAt = DateTime.MinValue;   // board-hold-v1
        private bool _fmSbSawBug;
        private string _fmSbPer;

        private void TickFmBoard(DateTime now, string barMk)
        {
            var cn = LiveMatch.CardNow;
            bool want = _barOn && !ShouldSkipBarForFmDefault && _fmBoard != "both" && barMk != null && !_open && cn != null && !IsPreKick(cn.Value.Min)   // prematch-v1: only after kick-off
                && _barObject != null && !(!_moveBroken && _mvBar.IsClosed(barMk));
            if (!want) { RestoreFmBoard(barMk == null ? "no match" : "off"); if (barMk == null) { _fmSbTries = 0; _fmSbNext = DateTime.MinValue; _fmSbSawBug = false; _fmSbLostAt = DateTime.MinValue; } return; }
            // board-half-v1 (PC be322ae9: 7 walks at HT ≈ 7 ms each, then FM's board never picked again in the 2nd half): no walks on the
            // HT / FT screens; when play starts again the walk count and log budget start over
            string per = cn.Value.Period ?? "";
            if (IsHalfTimePeriod(per) || IsFullTimePeriod(per)) { if (_fmSbEl != null) { RestoreFmBoard("break"); _fmSbEl = _fmSbClock = null; _fmSbHidden = false; } _fmSbPer = per; return; }
            if (per != _fmSbPer) { _fmSbPer = per; _fmSbTries = 0; _fmSbNext = DateTime.MinValue; _fmSbLostAt = DateTime.MinValue; if (_fmSbLogs > 8) _fmSbLogs = 8; }
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                if (_fmSbEl != null)
                {
                    bool alive = false; try { alive = _fmSbEl.parent != null && !float.IsNaN(_fmSbEl.worldBound.width) && _fmSbEl.worldBound.width > 1f;   /* Fable re-check: no .panel (empty through the game wrapper) */ /* Fable R-1: a detached branch is not alive */ } catch (Exception) { }
                    if (!alive) { if (_fmSbLostAt == DateTime.MinValue) _fmSbLostAt = now; if ((now - _fmSbLostAt).TotalSeconds < 4) return; RestoreFmBoard("pick lost"); _fmSbEl = null; _fmSbHidden = false; _fmSbLostAt = DateTime.MinValue; }   // board-hold-v1 (PC 38a916db): a goal replay hides it for a moment; give up only after 4 s   // Fable re-check: give FM's value back before dropping the pick
                }
                if (_fmSbEl == null)
                {
                    if (_fmSbTries >= 12 && (now - _fmSbTryAt).TotalSeconds >= 60) _fmSbTries = 11;   // board-hold-v1 + Fable FIX-2: one more walk per minute, not six
                    if (now < _fmSbNext || _fmSbTries >= 12) return;
                    _fmSbTryAt = now;   // Fable R-4: a miss stops after 12 walks per match
                    _fmSbNext = now.AddSeconds(_fmSbTries < 6 ? 2 : 15); _fmSbTries++;
                    long f0 = Stopwatch.GetTimestamp();
                    _fmSbEl = FindFmBoard(out _fmSbRect, out _fmSbClock, out string why); _fmSbFinds++;
                    string ms = ((Stopwatch.GetTimestamp() - f0) * 1000.0 / Stopwatch.Frequency).ToString("0.0");
                    if (_fmSbEl == null) { if (_fmSbLogs++ < 16) Plugin.L.LogInfo("[fmboard] FM scoreboard not found (" + why + ", try " + _fmSbTries + ", " + ms + " ms)."); return; }
                    if (_fmSbLogs++ < 16) Plugin.L.LogInfo("[fmboard] FM scoreboard found (" + ms + " ms): " + why);
                    _fmSbTries = 0; _fmSbLostAt = DateTime.MinValue;
                }
                if (_fmBoard == "hide" || _fmBoard == "cover")   // one-board-v2: 'cover' = FM's hidden AND ours on its spot (PC 005b63fc: ours drew under FM's)
                {
                    if (!_fmSbHidden || now >= _fmSbCheck)
                    {
                        _fmSbCheck = now.AddSeconds(1);
                        try { var wb = _fmSbEl.worldBound; if (wb.width > 1f) _fmSbRect = new Rect(wb.xMin * _fmSbToPx, wb.yMin * _fmSbToPx, wb.width * _fmSbToPx, wb.height * _fmSbToPx); } catch (Exception) { }   // Fable R-3
                        // Fable R-1: the pick holds only while its label still reads like a match clock
                        string ct = null; try { ct = _fmSbClock?.TryCast<TextElement>()?.text?.Trim(); } catch (Exception) { }
                        if (ct == null || !FmClockRx.IsMatch(ct)) { if (_fmSbLostAt == DateTime.MinValue) _fmSbLostAt = now; if ((now - _fmSbLostAt).TotalSeconds < 4) { if (_fmBoard == "cover" && _fmSbHidden) CoverFmBoard(); return; } RestoreFmBoard("clock label gone"); _fmSbEl = _fmSbClock = null; _fmSbHidden = false; _fmSbLostAt = DateTime.MinValue; return; }   // board-hold-v1: replay/banner blips keep the pick
                        _fmSbLostAt = DateTime.MinValue;
                        bool shown = true; try { shown = _fmSbEl.resolvedStyle.opacity > 0.01f; } catch (Exception) { }
                        if (shown || !_fmSbHidden)
                        {
                            if (!_fmSbHidden) { _fmSbOldVis = _fmSbEl.style.visibility; _fmSbOldOp = _fmSbEl.style.opacity; if (_fmSbOldOp.keyword == StyleKeyword.Undefined && _fmSbOldOp.value <= 0.01f) _fmSbOldOp = new StyleFloat(StyleKeyword.Null); }   // Fable R-2: a saved 0 is not FM's own value
                            // one-board-v2 (PC 005b63fc: visibility on the SIVisible_* child is re-set by FM's binding): opacity 0 on the ScoreBug itself
                            _fmSbEl.style.opacity = new StyleFloat(0f);
                            if (!_fmSbHidden && _fmSbLogs++ < 12) Plugin.L.LogInfo("[fmboard] FM scoreboard hidden while our '" + ActiveBarSkin + "' board is on.");
                            _fmSbHidden = true;
                        }
                    }
                }
                if (_fmBoard == "cover" && _fmSbHidden) CoverFmBoard();   // board-hold-v1: never park ours under a visible FM board
            }
            catch (Exception e)
            {
                try { Plugin.L.LogWarning("[fmboard] switched to 'both' for this session after an error: " + e.Message); } catch (Exception) { }
                RestoreFmBoard("error"); _fmBoard = "both";
            }
            finally
            {
                long elapsed = Stopwatch.GetTimestamp() - t0;
                if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.FmBoard, elapsed);
                _fmSbTicks += elapsed;
            }
        }

        private void RestoreFmBoard(string why)
        {
            if (!_fmSbHidden) return;
            _fmSbHidden = false;
            try { if (_fmSbEl != null) { _fmSbEl.style.opacity = _fmSbOldOp; _fmSbEl.style.visibility = _fmSbOldVis; } } catch (Exception) { }
            if (_fmSbLogs++ < 16) try { Plugin.L.LogInfo("[fmboard] FM scoreboard back (" + why + ")."); } catch (Exception) { }
        }

        /// <summary>'cover': our board's top-left lands on FM's board (only while the user has not dragged ours somewhere).</summary>
        private void CoverFmBoard()
        {
            if (_barHolder == null || _fmSbRect.width < 4f || (!_moveBroken && _mvBar.HasCustomPos)) return;
            float k = PpPanelScale(), x = _fmSbRect.xMin / k, y = _fmSbRect.yMin / k;
            var st = _barHolder.style;
            st.position = new StyleEnum<Position>(Position.Absolute); st.right = new StyleLength(StyleKeyword.Auto); st.bottom = new StyleLength(StyleKeyword.Auto);
            st.left = new StyleLength(x); st.top = new StyleLength(y); st.alignItems = new StyleEnum<Align>(Align.FlexStart);
        }

        // bottom-probe-v1 (jacob 12-14 15:43–15:45 '밑에있는거 없애고 자막만' + '그것도 다 가능하게해야 없애는걸로'): READ-ONLY look at FM's bottom
        // match bar once per match after kick-off (lab + 'flow' or bar skin on): element names, boxes, texts, child counts, whether rows hold
        // pointer handlers. Nothing is hidden or clicked; the PC log decides if a hide-bar mode with our board can ever match it.
        private string _fmBottomMatch; private int _fmBottomTries;
        private void ProbeFmBottom(string matchKey)
        {
            if (matchKey == null || _fmBottomMatch == matchKey || _fmBottomTries > 3) return;
            _fmBottomTries++;
            long t0 = Stopwatch.GetTimestamp();
            var sb = new StringBuilder("[fmbottom] ");
            int shown = 0, visited = 0;
            try
            {
                var all = UnityEngine.Object.FindObjectsOfType(Il2CppType.Of<UIDocument>());
                for (int d = 0; all != null && d < all.Length && shown < 40; d++)
                {
                    var doc = all[d]?.TryCast<UIDocument>(); if (doc == null || !doc.isActiveAndEnabled) continue;
                    string gname = ""; try { gname = doc.gameObject?.name ?? ""; } catch (Exception) { }
                    if (gname.StartsWith(OwnName, StringComparison.Ordinal) || gname.IndexOf("SeasonRecap", StringComparison.OrdinalIgnoreCase) >= 0) continue;
                    VisualElement root = null; try { root = doc.rootVisualElement; } catch (Exception) { }
                    if (root == null) continue;
                    var rb = root.worldBound; if (rb.height < 100f) continue;
                    var q = new Queue<(VisualElement El, int Depth, string Path)>(); q.Enqueue((root, 0, ""));
                    while (q.Count > 0 && visited < 8000 && shown < 40)
                    {
                        var (el, dep, path) = q.Dequeue(); visited++;
                        if (!FmLabelShown(el)) continue;
                        Rect r; try { r = el.worldBound; } catch (Exception) { continue; }
                        string nm = el.name ?? ""; string here = path.Length > 0 ? path + "/" + (nm.Length > 0 ? nm : "·") : (nm.Length > 0 ? nm : "·");
                        bool bottom = r.yMin >= rb.yMin + rb.height * 0.72f && r.height < rb.height * 0.3f && r.width > 40f;
                        if (bottom && dep <= 14 && (nm.Length > 0 || dep <= 9))
                        {
                            string t = null; try { t = el.TryCast<TextElement>()?.text; } catch (Exception) { }
                            int kids = 0; try { kids = el.hierarchy.childCount; } catch (Exception) { }
                            sb.Append(gname).Append(':').Append(here.Length > 90 ? "…" + here.Substring(here.Length - 90) : here)
                              .Append(' ').Append((r.xMin / rb.width).ToString("0.00")).Append(',').Append((r.yMin / rb.height).ToString("0.00"))
                              .Append(' ').Append(r.width.ToString("0")).Append('x').Append(r.height.ToString("0")).Append(" k").Append(kids)
                              .Append(t != null ? " '" + (t.Length > 24 ? t.Substring(0, 24) : t) + "'" : "").Append(" | ");
                            shown++;
                        }
                        int n = 0; try { n = el.hierarchy.childCount; } catch (Exception) { }
                        for (int i = 0; i < n && i < 60; i++) { VisualElement c = null; try { c = el.hierarchy.ElementAt(i); } catch (Exception) { } if (c != null) q.Enqueue((c, dep + 1, here)); }
                    }
                }
            }
            catch (Exception e) { sb.Append("error ").Append(e.Message); }
            if (shown == 0) { if (_fmBottomTries <= 3) Plugin.L.LogInfo("[fmbottom] nothing in the bottom band yet (" + visited + " nodes)."); return; }
            _fmBottomMatch = matchKey;
            sb.Append(visited).Append(" nodes, ").Append(((Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency).ToString("0.0")).Append(" ms");
            Plugin.L.LogInfo(sb.ToString());
        }

        private static bool FmLabelShown(VisualElement el)
        {
            try { return el.visible && el.resolvedStyle.display != DisplayStyle.None && el.resolvedStyle.visibility == Visibility.Visible && el.resolvedStyle.opacity > 0.02f; }
            catch (Exception) { return false; }
        }

        /// <summary>Walks FM's own UI documents (bounded) for the match clock label near the top and returns the small box around it.</summary>
        private VisualElement FindFmBoard(out Rect screenRect, out VisualElement clock, out string why)
        {
            screenRect = default; clock = null; why = "no FM document";
            var all = UnityEngine.Object.FindObjectsOfType(Il2CppType.Of<UIDocument>());
            if (all == null) return null;
            var queue = new Queue<VisualElement>();
            int visited = 0;
            for (int d = 0; d < all.Length; d++)
            {
                var doc = all[d]?.TryCast<UIDocument>();
                if (doc == null || !doc.isActiveAndEnabled) continue;
                string gname = ""; try { gname = doc.gameObject?.name ?? ""; } catch (Exception) { }
                if (gname.StartsWith(OwnName, StringComparison.Ordinal) || gname.IndexOf("SeasonRecap", StringComparison.OrdinalIgnoreCase) >= 0) continue;
                VisualElement root = null; try { root = doc.rootVisualElement; } catch (Exception) { }
                if (root == null) continue;
                var rb = root.worldBound;
                if (rb.width < 100f || rb.height < 100f) continue;
                float toPx = Screen.width / rb.width;
                queue.Clear(); queue.Enqueue(root);
                while (queue.Count > 0 && visited < 6000)
                {
                    var el = queue.Dequeue(); visited++;
                    int n = 0; try { n = el.hierarchy.childCount; } catch (Exception) { }
                    if (n > 0 && FmLabelShown(el)) for (int i = 0; i < n && i < 80; i++) { VisualElement c = null; try { c = el.hierarchy.ElementAt(i); } catch (Exception) { } if (c != null) queue.Enqueue(c); }
                    var te = el.TryCast<TextElement>();
                    if (te == null) continue;
                    string t = null; try { t = te.text?.Trim(); } catch (Exception) { }
                    if (string.IsNullOrEmpty(t) || t.Length > 7 || !FmClockRx.IsMatch(t) || IsPreKick(t) || !FmLabelShown(el)) continue;   // prematch-v1: a 00:00 label is never the running clock
                    var lr = el.worldBound;
                    if (lr.yMin > rb.yMin + rb.height * 0.2f) continue;   // the match clock sits near the top
                    // climb to the biggest ancestor that is still a small box
                    VisualElement cand = el, a = null; try { a = el.parent; } catch (Exception) { }
                    while (a != null && a != root)
                    {
                        Rect r; try { r = a.worldBound; } catch (Exception) { break; }
                        if (r.width > rb.width * 0.45f || r.height > rb.height * 0.14f) break;
                        cand = a; try { a = a.parent; } catch (Exception) { a = null; }
                    }
                    // one-board-v2 (PC 005b63fc): FM names it 'ScoreBug'; take that box when the clock sits in one, never the 계속/clock ContinuePanel
                    { VisualElement sbx = el; int up = 0; while (sbx != null && up++ < 12) { string nmx = null; try { nmx = sbx.name; } catch (Exception) { } if (nmx != null && nmx.IndexOf("ScoreBug", StringComparison.OrdinalIgnoreCase) >= 0) { cand = sbx; break; } if (nmx != null && nmx.IndexOf("ContinuePanel", StringComparison.OrdinalIgnoreCase) >= 0) { cand = null; break; } try { sbx = sbx.parent; } catch (Exception) { sbx = null; } } }
                    if (cand == null) { why = "clock '" + t + "' sits in FM's continue panel"; continue; }
                    { bool bug = false, cont = false; VisualElement q = cand; int up2 = 0; while (q != null && up2++ < 24) { string nq = null; try { nq = q.name; } catch (Exception) { } if (nq != null) { if (nq.IndexOf("ScoreBug", StringComparison.OrdinalIgnoreCase) >= 0) bug = true; if (nq.IndexOf("ContinuePanel", StringComparison.OrdinalIgnoreCase) >= 0) cont = true; } try { q = q.parent; } catch (Exception) { q = null; } }
                      if (cont) { why = "clock '" + t + "' sits under FM's continue panel"; continue; }   // board-hold-v1 (PC 38a916db 45:00): the whole path is checked
                      if (!bug && _fmSbSawBug) { why = "clock '" + t + "' is not in FM's ScoreBug"; continue; }
                      if (bug) _fmSbSawBug = true; }
                    var cr = cand.worldBound;
                    if (cr.yMax > rb.yMin + rb.height * 0.2f) { why = "box around '" + t + "' reaches below the top band"; continue; }   // prematch-v1: the whole board sits at the top
                    if (cand == el || cr.width < lr.width * 2.5f) { why = "clock '" + t + "' had no small box around it"; continue; }
                    _fmSbToPx = toPx; screenRect = new Rect(cr.xMin * toPx, cr.yMin * toPx, cr.width * toPx, cr.height * toPx);
                    var sb = new StringBuilder();
                    sb.Append(gname).Append(" clock '").Append(t).Append("' box '").Append(cand.name ?? "").Append("' ")
                      .Append(screenRect.xMin.ToString("0")).Append(',').Append(screenRect.yMin.ToString("0")).Append(' ')
                      .Append(screenRect.width.ToString("0")).Append('x').Append(screenRect.height.ToString("0")).Append(" px, path ");
                    var path = new List<string>(); VisualElement p = cand; int depth = 0;
                    while (p != null && depth++ < 8) { path.Add(string.IsNullOrEmpty(p.name) ? "·" : p.name); try { p = p.parent; } catch (Exception) { p = null; } }
                    path.Reverse(); sb.Append(string.Join("/", path)).Append(", ").Append(visited).Append(" nodes");
                    why = sb.ToString(); clock = el;
                    return cand;
                }
            }
            why = "no top clock label in " + visited + " nodes";
            return null;
        }
    }
}
