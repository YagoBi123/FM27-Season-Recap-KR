using System;
using System.Text;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// fm-panel-v1 (PC 12-16 ovtime gate: FM's 경기 설정 window and the top-bar 전술 조정 dropdown send no event and freeze the
    /// match flags exactly like an FM frame stall, so the web could not tell them apart). fmmodal probe (Cardiff 12-16): while
    /// they are open FM's MainUIDocument root holds a shown 'CardBody' (settings window) / 'FloatingElement' (dropdown) child.
    /// Read only, main thread, every 500 ms in a match: /api/version then says "fp":1 and the windows over FM step aside like "tc".
    /// Also logs the root's child names when they change (≤40 a match) so other FM panels (선수 프로필) can be named later.
    /// </summary>
    internal static class PanelWatch
    {
        internal static int OpenAt { get => LivePublished.PanelAt; set => LivePublished.PanelAt = value; }
        internal static volatile string Why;
        /// <summary>report-gate-v1: FM's half-time or full-time report is on screen. The match period follows seconds later (up to about 12 s seen), so pieces over its score go by this. Main thread.</summary>
        internal static bool TeamReport { get => LivePublished.ReportOpen; private set => LivePublished.ReportOpen = value; }
        private static UIDocument _doc;
        private static int _next, _nextFind, _logged, _misses;
        private static string _sig;
        private static readonly StringBuilder Sb = new StringBuilder(256);
        private static bool _broken;
        private static readonly string[] Hits = { "CardBody", "ModalDialog" };   // fp-hide-v1: not FloatingElement — PC kc43 shows one from kick-off until the first FM screen (would hide everything for 3 min)
        private static UnityEngine.Object[] _docs; private static int _docsAt, _deepAt, _deepLogged; private static string _deepSig;   // fm-panel-probe2 (PC kc41: quick panel + settings window are not MainUIDocument root children)

        public static bool On => OpenAt != 0 && LiveMatch.LiveNow && unchecked((uint)(Environment.TickCount - OpenAt)) < 180000u;   // Fable c40 FIX-1: never longer than 3 minutes, like TacWatch

        /// <summary>Called every frame. Never throws.</summary>
        public static void Tick()
        {
            if (TeamReport && (_broken || !LiveMatch.LiveNow)) TeamReport = false;
            if (!LiveMatch.LiveNow) { if (OpenAt != 0 || _sig != null || _broken || _misses != 0) { OpenAt = 0; Why = null; _sig = null; _logged = 0; _broken = false; _misses = 0; _deepLogged = 0; _deepSig = null; _docs = null; } return; }
            if (_broken) return;
            int now = Environment.TickCount;
            if (unchecked(now - _next) < 0) return;
            _next = now + 500;
            try
            {
                if (_doc == null || _doc.WasCollected || !_doc.isActiveAndEnabled)
                {
                    _doc = null; TeamReport = false;
                    if (unchecked(now - _nextFind) < 0) return;
                    _nextFind = now + 5000;
                    var all = UnityEngine.Object.FindObjectsOfType(Il2CppType.Of<UIDocument>());
                    for (int i = 0; all != null && i < all.Length; i++)
                    {
                        var d = all[i]?.TryCast<UIDocument>();
                        string gn = null; try { gn = d?.gameObject?.name; } catch (Exception) { }
                        if (d != null && d.isActiveAndEnabled && gn == "MainUIDocument") { _doc = d; break; }
                    }
                    if (_doc == null)
                    {
                        if (OpenAt != 0) { OpenAt = 0; Why = null; }
                        // Fable c40 FIX-2: 5 → 10 → 30 s, then stop for this match (one line), never a silent 5 s search all match
                        _misses++; _nextFind = now + (_misses < 3 ? 5000 : _misses < 6 ? 10000 : 30000);
                        if (_misses == 8) { _broken = true; try { Plugin.L.LogInfo("[fmpanel] no MainUIDocument, off for this match"); } catch (Exception) { } }
                        return;
                    }
                    _misses = 0;
                }
                var root = _doc.rootVisualElement;
                if (root == null) { TeamReport = false; return; }
                int n = Math.Min(24, root.hierarchy.childCount);
                string hit = null;
                bool report = false;
                bool log = _logged < 40; if (log) Sb.Clear();
                for (int i = 0; i < n; i++)
                {
                    var el = root.hierarchy.ElementAt(i);
                    if (!Shown(el)) continue;
                    string nm = el.name ?? "";
                    if (nm == "MenuBody") report = HasTeamReport(el);
                    if (log) { if (Sb.Length > 0) Sb.Append(' '); Sb.Append(nm.Length > 0 ? nm : "?"); }
                    if (hit == null) for (int k = 0; k < Hits.Length; k++) if (nm == Hits[k] && (nm != "CardBody" || HasShownChild(el))) { hit = nm; break; }   // card-empty-v1 (PC 6.0.32 Birmingham 2560: FM keeps an EMPTY 'CardBody[]' shown all match → pieces stepped aside for the 3-min cap, first seen ~17′)
                }
                TeamReport = report;
                if (log)
                {
                    string sig = Sb.ToString();
                    if (sig != _sig) { _sig = sig; _logged++; Plugin.L.LogInfo("[fmpanel] root " + sig + (hit != null ? " → panel " + hit : "")); }
                }
                if (_deepLogged < 60 && unchecked(now - _deepAt) >= 0) { _deepAt = now + 1000; try { DeepProbe(root, now); } catch (Exception) { _deepLogged = 60; } }
                if (hit != null) { if (OpenAt == 0) OpenAt = now == 0 ? 1 : now; Why = hit; }
                else if (OpenAt != 0) { OpenAt = 0; Why = null; }
            }
            catch (Exception e)
            {
                _broken = true; OpenAt = 0; TeamReport = false;
                try { Plugin.L.LogWarning("[fmpanel] off: " + e.Message); } catch (Exception) { }
            }
        }


        // fm-panel-probe2: names only, ≤60 lines a match, 1 s apart; finds where FM's 경기 설정 window / 빠른 전술 panel / 선수 프로필 live
        private static readonly StringBuilder Db = new StringBuilder(512);
        // The diagnostic already enumerates active documents. Borrow only the
        // current live list. Callers still check the document, root and geometry.
        internal static UnityEngine.Object[] RecentPanelDocuments()
        {
            if (!LiveMatch.LiveNow || _broken || _docs == null || _docs.Length == 0 ||
                unchecked((uint)(Environment.TickCount - (_docsAt - 10000))) > 200u) return null;
            return _docs;
        }

        private static void DeepProbe(VisualElement root, int now)
        {
            Db.Clear();
            int n = Math.Min(24, root.hierarchy.childCount);
            for (int i = 0; i < n; i++)
            {
                var el = root.hierarchy.ElementAt(i);
                if (!Shown(el)) continue;
                string nm = el.name ?? "?";
                if (nm != "MenuBodyMatch" && nm != "MenuBody" && nm != "ReportBody" && nm != "CardBody") continue;
                Db.Append(nm).Append('[');
                int c = Math.Min(16, el.hierarchy.childCount), w = 0;
                for (int j = 0; j < c; j++) { var ch = el.hierarchy.ElementAt(j); if (!Shown(ch)) continue; if (w++ > 0) Db.Append(','); Db.Append(string.IsNullOrEmpty(ch.name) ? ch.GetIl2CppType().Name : ch.name); }
                Db.Append("] ");
            }
            if (_docs == null || unchecked(now - _docsAt) >= 0)
            {
                _docs = UnityEngine.Object.FindObjectsOfType(Il2CppType.Of<UIDocument>());
                _docsAt = now + 10000; // publish the timestamp only after a successful read
            }
            for (int i = 0; _docs != null && i < _docs.Length && i < 16; i++)
            {
                var d = _docs[i]?.TryCast<UIDocument>(); if (d == null || d == _doc || !d.isActiveAndEnabled) continue;
                string gn = "?"; try { gn = d.gameObject.name; } catch (Exception) { }
                if (gn.IndexOf("SeasonRecap", StringComparison.OrdinalIgnoreCase) >= 0 || gn.StartsWith("Yagobi", StringComparison.Ordinal)) continue;
                var r = d.rootVisualElement; if (r == null) continue;
                int c = Math.Min(12, r.hierarchy.childCount), w = 0; var mark = Db.Length;
                Db.Append(gn).Append('{');
                for (int j = 0; j < c; j++) { var ch = r.hierarchy.ElementAt(j); if (!Shown(ch)) continue; if (w++ > 0) Db.Append(','); Db.Append(string.IsNullOrEmpty(ch.name) ? ch.GetIl2CppType().Name : ch.name); }
                if (w == 0) Db.Length = mark; else Db.Append("} ");
            }
            string sig = Db.ToString();
            if (sig == _deepSig) return;
            _deepSig = sig; _deepLogged++;
            Plugin.L.LogInfo("[fmpanel] deep " + sig);
        }
        // card-empty-v1: FM's 경기 설정 window fills CardBody; an empty CardBody is only FM's frame, not a panel over the match
        private static bool HasShownChild(VisualElement el)
        {
            try { int c = Math.Min(16, el.hierarchy.childCount); for (int j = 0; j < c; j++) if (Shown(el.hierarchy.ElementAt(j))) return true; }
            catch (Exception) { }
            return false;
        }
        // moment-fit-v1 (jacob 12-24 "이 사이즈 맞춰서나오는건어때"): where FM's full-time report draws its match statistics, as shares of FM's screen.
        // Found by shape, not by name (skins differ): the topmost box in the middle column, between the two line-ups. Read only, and walked
        // only while a win scene asks for it, six times at most per report.
        private static VisualElement _reportEl, _reportBox; private static int _reportWalks;
        internal static bool ReportBox(out UnityEngine.Rect share)
        {
            share = default;
            try
            {
                var root = _doc == null ? null : _doc.rootVisualElement;
                if (!TeamReport || root == null || _reportEl == null || _reportEl.panel == null) return false;
                var full = root.worldBound;
                if (full.width < 200f || full.height < 200f) return false;
                if (_reportBox != null && _reportBox.panel != null && Middle(_reportBox, full, out share)) return true;
                _reportBox = null;
                if (_reportWalks++ >= 6) return false;
                var queue = new System.Collections.Generic.Queue<VisualElement>(128);
                queue.Enqueue(_reportEl);
                for (int seen = 0; queue.Count > 0 && seen < 1500; seen++)
                {
                    var el = queue.Dequeue();
                    if (!Shown(el)) continue;
                    if (Middle(el, full, out var at) && (_reportBox == null || at.y < share.y - .02f)) { _reportBox = el; share = at; }
                    for (int i = 0, n = Math.Min(60, el.hierarchy.childCount); i < n; i++) queue.Enqueue(el.hierarchy.ElementAt(i));
                }
                if (_reportBox == null) return false;
                Plugin.L.LogInfo("[moment] FM's statistics box: " + (_reportBox.name ?? "?") + " " + share.ToString());
                return true;
            }
            catch (Exception) { _reportBox = null; return false; }   // the scene keeps its usual size
        }
        private static bool Middle(VisualElement el, UnityEngine.Rect full, out UnityEngine.Rect at)
        {
            var b = el.worldBound;
            at = new UnityEngine.Rect((b.x - full.x) / full.width, (b.y - full.y) / full.height, b.width / full.width, b.height / full.height);
            return at.width is >= .4f and <= .72f && at.height is >= .2f and <= .48f && at.y >= .15f && at.yMax <= .8f && Math.Abs(at.center.x - .5f) < .03f;
        }
        private static bool HasTeamReport(VisualElement body)
        {
            int c = Math.Min(16, body.hierarchy.childCount);
            for (int j = 0; j < c; j++)
            {
                var ch = body.hierarchy.ElementAt(j);
                if ((ch?.name is "FullTimeTeamReport" or "HalfTimeTeamReport") && Shown(ch)) { if (!ReferenceEquals(ch, _reportEl) && ch.name == "FullTimeTeamReport") { _reportEl = ch; _reportBox = null; _reportWalks = 0; } return true; }
            }
            return false;
        }
        private static bool Shown(VisualElement el)
        {
            if (el == null) return false;
            try
            {
                if (!el.visible || el.resolvedStyle.display == DisplayStyle.None || el.resolvedStyle.visibility != Visibility.Visible || el.resolvedStyle.opacity <= 0.02f) return false;
                var r = el.layout; return !float.IsNaN(r.width) && r.width >= 80f && r.height >= 48f;
            }
            catch (Exception) { return false; }
        }
    }
}
