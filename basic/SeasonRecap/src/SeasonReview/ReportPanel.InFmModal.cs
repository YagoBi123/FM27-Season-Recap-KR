using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Text;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;
namespace SeasonReview {
    /// <summary>
    /// infm-fmmodal-v1 (LAB, default OFF): read-only 0.5 s FM UI Toolkit modal/dialog/scrim detector.
    /// When FM opens an in-match dialog (e.g. injured player prompt, substitution confirm, pause popup),
    /// <see cref="InFmStepAside"/> removes our overlay pieces (preserving scorer faces) and restores them once closed.
    /// </summary>
    internal sealed partial class ReportPanel {
        private static readonly string[] ModalPositiveWords = {
            "modal", "dialog", "dialogue", "popup", "pop-up", "overlay-blocker", "blocker",
            "scrim", "backdrop", "confirm-dialog", "alert-box", "messagebox", "pause-menu"
        };
        private static readonly string[] ModalIgnoreWords = {
            "tooltip", "hud", "scoreboard", "match-bar", "pitch", "notification-toast", "hint"
        };
        private readonly List<UIDocument> _fmModalDocs = new(12);
        private readonly StringBuilder _fmModalSb = new(256);
        private bool _fmmodalOn, _fmModalOpen, _fmModalCached;
        private string _fmModalCacheMatch, _fmModalBrokenMatch, _fmModalOpenWhy;
        private int _fmModalDiagCount;
        private DateTime _fmModalNextScan = DateTime.MinValue, _fmModalNextDiag = DateTime.MinValue, _fmModalLogAt = DateTime.MinValue;
        private long _fmModalTicks, _fmModalTicksMax, _fmModalFrames, _fmModalScans, _fmModalOpenFrames;
        private bool FmDialogOpen {
            get {
                if (!LiveMatch.LiveNow) {
                    if (_fmModalCached || _fmModalOpen) ResetInFmModalCache();
                    return false;
                }
                var now = DateTime.UtcNow;
                // Keep reading switch updates every 3 s even while stepped aside so '0' or removing 'fmmodal' always takes effect.
                if (_fmModalOpen && now >= _ifNextSwitch) {
                    _ifNextSwitch = now.AddSeconds(3);
                    try { SyncInFmSwitches(); } catch (Exception) { }
                }
                if (!_fmmodalOn) {
                    if (_fmModalOpen) { _fmModalOpen = false; _fmModalOpenWhy = null; }
                    return false;
                }
                string mk = CurrentInFmMatchKey() ?? "";
                if (_fmModalBrokenMatch != null) {
                    if (mk.Length == 0 || mk == _fmModalBrokenMatch) return false;
                    _fmModalBrokenMatch = null;
                }
                long t0 = Stopwatch.GetTimestamp();
                try {
                    _fmModalFrames++;
                    if (_fmModalOpen) _fmModalOpenFrames++;
                    if (now >= _fmModalNextScan) {
                        _fmModalNextScan = now.AddMilliseconds(500);
                        ScanInFmModals(now, mk);
                    }
                } catch (Exception e) {
                    _fmModalBrokenMatch = mk.Length > 0 ? mk : "match";
                    _fmModalOpen = false; _fmModalOpenWhy = null;
                    try { Plugin.L.LogWarning("In-FM fmmodal (lab) disabled for this match after an error: " + e.Message); } catch (Exception) { }
                } finally {
                    try {
                        long spent = Stopwatch.GetTimestamp() - t0;
                        _fmModalTicks += spent; if (spent > _fmModalTicksMax) _fmModalTicksMax = spent;
                        LogInFmModalMinute(now);
                    } catch (Exception) { }
                }
                return _fmModalOpen;
            }
        }
        private void ResetInFmModalCache() {
            _fmModalDocs.Clear(); _fmModalCached = false; _fmModalCacheMatch = null;
            _fmModalOpen = false; _fmModalOpenWhy = null;
        }
        private void EnsureFmModalDocsCached(string matchKey) {
            if (_fmModalCached && _fmModalCacheMatch == matchKey && _fmModalDocs.Count > 0) return;
            _fmModalDocs.Clear(); _fmModalCached = true; _fmModalCacheMatch = matchKey;
            var all = UnityEngine.Object.FindObjectsOfType(Il2CppType.Of<UIDocument>());
            if (all == null) return;
            for (int i = 0; i < all.Length; i++) {
                var doc = all[i]?.TryCast<UIDocument>();
                if (doc == null || !doc.isActiveAndEnabled) continue;
                string gname = ""; try { gname = doc.gameObject?.name ?? ""; } catch (Exception) { }
                if (gname.StartsWith(OwnName, StringComparison.Ordinal) || gname.IndexOf("SeasonRecap", StringComparison.OrdinalIgnoreCase) >= 0) continue;
                _fmModalDocs.Add(doc);
            }
        }
        private void ScanInFmModals(DateTime now, string matchKey) {
            _fmModalScans++;
            EnsureFmModalDocsCached(matchKey);
            bool wantDiag = _fmModalDiagCount < 30 && now >= _fmModalNextDiag;
            if (wantDiag) { _fmModalNextDiag = now.AddSeconds(5); _fmModalDiagCount++; }
            string hitWhy = null;
            for (int d = 0; d < _fmModalDocs.Count; d++) {
                var doc = _fmModalDocs[d];
                if (doc == null || !doc.isActiveAndEnabled) { _fmModalCached = false; continue; }
                VisualElement root = null;
                try { root = doc.rootVisualElement; } catch (Exception) { }
                if (root == null) continue;
                string docName = ""; try { docName = doc.gameObject?.name ?? "panel"; } catch (Exception) { docName = "panel"; }
                float rw = 0f, rh = 0f;
                try { var rl = root.layout; rw = rl.width; rh = rl.height; } catch (Exception) { }
                if (wantDiag) { _fmModalSb.Clear(); _fmModalSb.Append("In-FM fmmodal (lab) diag [").Append(_fmModalDiagCount).Append("/30] ").Append(docName).Append(": "); }
                int topCount = 0;
                try { topCount = Math.Min(24, root.hierarchy.childCount); } catch (Exception) { }
                int logged = 0;
                for (int i = 0; i < topCount; i++) {
                    VisualElement el = null;
                    try { el = root.hierarchy.ElementAt(i); } catch (Exception) { }
                    if (!IsFmElementShown(el)) continue;
                    string tag = InspectFmElement(el, rw, rh, depth: 0, out string matchReason);
                    if (wantDiag && logged < 8 && tag.Length > 0) {
                        if (logged++ > 0) _fmModalSb.Append(" | ");
                        _fmModalSb.Append(tag);
                    }
                    if (hitWhy == null && matchReason != null) hitWhy = docName + "/" + matchReason;
                }
                if (wantDiag && logged > 0) Plugin.L.LogInfo(_fmModalSb.ToString());
            }
            bool open = hitWhy != null;
            if (open != _fmModalOpen) {
                _fmModalOpen = open;
                _fmModalOpenWhy = hitWhy;
                Plugin.L.LogInfo(open
                    ? "In-FM fmmodal (lab): FM dialog open (" + hitWhy + "), stepping aside."
                    : "In-FM fmmodal (lab): FM dialog closed, pieces back.");
            }
        }
        private static bool IsFmElementShown(VisualElement el) {
            if (el == null) return false;
            try {
                if (!el.visible || el.resolvedStyle.display == DisplayStyle.None || el.resolvedStyle.visibility != Visibility.Visible) return false;
                if (el.resolvedStyle.opacity <= 0.02f) return false;
                var r = el.layout;
                return !float.IsNaN(r.width) && !float.IsNaN(r.height) && r.width >= 80f && r.height >= 48f;
            } catch (Exception) { return false; }
        }
        private string InspectFmElement(VisualElement el, float rw, float rh, int depth, out string reason) {
            reason = null;
            string nm = "", tn = "";
            try { nm = el.name ?? ""; } catch (Exception) { }
            try { tn = el.GetIl2CppType().Name ?? ""; } catch (Exception) { }
            string cls = ReadFirstClasses(el);
            string summary = (tn.Length > 0 ? tn : "VE") + (nm.Length > 0 ? "#" + nm : "") + cls;
            if (!ContainsAnyWord(nm, tn, cls, ModalIgnoreWords)) {
                if (ContainsAnyWord(nm, tn, cls, ModalPositiveWords)) {
                    reason = summary;
                    return summary;
                }
                // Full-screen interactive modal blocker / dimmed scrim holding a centered dialog box.
                if (rw > 400f && rh > 300f) {
                    try {
                        var r = el.layout;
                        if (el.pickingMode == PickingMode.Position && r.width >= rw * 0.80f && r.height >= rh * 0.80f && HasCenteredDialogChild(el, rw, rh)) {
                            reason = summary + "(scrim)";
                            return summary;
                        }
                    } catch (Exception) { }
                }
            }
            if (depth < 2) {
                int cc = 0; try { cc = Math.Min(16, el.hierarchy.childCount); } catch (Exception) { }
                for (int i = 0; i < cc; i++) {
                    VisualElement ch = null;
                    try { ch = el.hierarchy.ElementAt(i); } catch (Exception) { }
                    if (!IsFmElementShown(ch)) continue;
                    InspectFmElement(ch, rw, rh, depth + 1, out string subReason);
                    if (subReason != null) { reason = subReason; break; }
                }
            }
            return summary;
        }
        private static bool HasCenteredDialogChild(VisualElement scrim, float rw, float rh) {
            int cc = 0; try { cc = Math.Min(12, scrim.hierarchy.childCount); } catch (Exception) { }
            for (int i = 0; i < cc; i++) {
                VisualElement ch = null;
                try { ch = scrim.hierarchy.ElementAt(i); } catch (Exception) { }
                if (!IsFmElementShown(ch)) continue;
                var r = ch.layout;
                if (r.width >= 200f && r.width <= rw * 0.82f && r.height >= 90f && r.height <= rh * 0.82f) {
                    float cx = r.x + r.width * 0.5f, cy = r.y + r.height * 0.5f;
                    if (Math.Abs(cx - rw * 0.5f) <= rw * 0.22f && Math.Abs(cy - rh * 0.5f) <= rh * 0.25f) return true;
                }
            }
            return false;
        }
        private static string ReadFirstClasses(VisualElement el) {
            try {
                var e = el.GetClasses().Cast<Il2CppSystem.Collections.IEnumerable>().GetEnumerator();
                string res = ""; int k = 0;
                while (e.MoveNext() && k++ < 4) {
                    string c = e.Current?.ToString();
                    if (!string.IsNullOrEmpty(c)) res += "." + c;
                }
                return res;
            } catch (Exception) { return ""; }
        }
        private static bool ContainsAnyWord(string a, string b, string c, string[] words) {
            for (int i = 0; i < words.Length; i++) {
                string w = words[i];
                if (a.IndexOf(w, StringComparison.OrdinalIgnoreCase) >= 0
                    || b.IndexOf(w, StringComparison.OrdinalIgnoreCase) >= 0
                    || c.IndexOf(w, StringComparison.OrdinalIgnoreCase) >= 0) return true;
            }
            return false;
        }
        private void LogInFmModalMinute(DateTime now) {
            if (_fmModalLogAt == DateTime.MinValue) { _fmModalLogAt = now; return; }
            if ((now - _fmModalLogAt).TotalSeconds < 60) return;
            if (_fmmodalOn && _fmModalFrames > 0) {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM fmmodal (lab) last minute: frames {_fmModalFrames}, scans {_fmModalScans}, open {_fmModalOpenFrames}, our work avg {_fmModalTicks * 1e6 / f / _fmModalFrames:0.0} µs/frame, worst {_fmModalTicksMax * 1000.0 / f:0.00} ms.");
            }
            _fmModalLogAt = now; _fmModalTicks = _fmModalTicksMax = _fmModalFrames = _fmModalScans = _fmModalOpenFrames = 0;
        }
    }
}
