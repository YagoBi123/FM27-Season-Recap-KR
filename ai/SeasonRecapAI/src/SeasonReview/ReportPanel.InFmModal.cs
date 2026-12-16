using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Text;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;
namespace SeasonReview {
    /// <summary>
    /// infm-fmmodal2-v1 (LAB, default OFF): read-only 0.5 s FM flow and UI Toolkit dialog detector.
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
        private string _fmModalOpenWhy;
        private (string Date, string Home, string Away) _fmModalMatch;
        private bool _fmModalUiBroken, _fmFlowBroken;
        private FM.UI.ContinueManagerModule _fmFlowModule;
        private FM.Match.MatchPlaybackController _fmScreenController;
        private DateTime _fmScreenNextFind = DateTime.MinValue;
        private bool _fmScreenBroken;
        private DateTime _fmFlowNextFind = DateTime.MinValue;
        private int _fmFlowMiss, _fmFlowFinds;   // fmmodal2-r1 (Fable R-1): find back-off + timing
        private long _fmFlowFindTicks, _fmFlowFindTicksMax;
        private string _fmFlowState, _fmFlowPrev;
        private int _fmFlowLogCount;
        private long _fmFlowTicks, _fmFlowReads;
        private int _fmModalDiagCount;
        private DateTime _fmModalNextScan = DateTime.MinValue, _fmModalNextDiag = DateTime.MinValue, _fmModalLogAt = DateTime.MinValue;
        private long _fmModalTicks, _fmModalTicksMax, _fmModalFrames, _fmModalScans, _fmModalOpenFrames;
        private bool FmDialogOpen {
            get {
                if (!_fmmodalOn && !_fmModalOpen && _fmModalDocs.Count == 0 && _fmScreenController is null) return false;
                var now = DateTime.UtcNow;
                // Keep reading switch updates every 3 s even while stepped aside so '0' or removing 'fmmodal' always takes effect.
                if (_fmmodalOn && _fmModalOpen && now >= _ifNextSwitch) {
                    _ifNextSwitch = now.AddSeconds(3);
                    try { SyncInFmSwitches(); } catch (Exception) { }
                }
                if (!_fmmodalOn) {
                    ClearFmModalDocs();
                    // Keep the lookup cooldown and revalidate the cached module only on re-enable.
                    _fmScreenController = null;
                    _fmModalOpen = false; _fmModalOpenWhy = null;
                    return false;
                }
                long t0 = _fmModalProbe ? Stopwatch.GetTimestamp() : 0;
                try {
                    if (_fmModalProbe) { _fmModalFrames++; if (_fmModalOpen) _fmModalOpenFrames++; }
                    if (now >= _fmModalNextScan) {
                        _fmModalNextScan = now.AddMilliseconds(500);
                        ScanInFmModals(now);
                    }
                } catch (Exception e) {
                    _fmModalOpen = false; _fmModalOpenWhy = null;
                    if (!_fmModalUiBroken) {
                        _fmModalUiBroken = true;
                        if (_fmModalProbe) try { Plugin.L.LogWarning("[fmmodal] UI disabled for this match: " + e.Message); } catch (Exception) { }
                    }
                } finally {
                    if (_fmModalProbe) try {
                        long spent = Stopwatch.GetTimestamp() - t0;
                        _fmModalTicks += spent; if (spent > _fmModalTicksMax) _fmModalTicksMax = spent;
                        LogInFmModalMinute(now);
                    } catch (Exception) { }
                }
                return _fmModalOpen;
            }
        }
        // Called only by the 500 ms scan. A missing module is normal during scene changes.
        private string ReadFmFlow(DateTime now) {
            if (_fmFlowBroken) return null;
            try {
                // Check the managed reference and pointer before invoking Unity's destroyed-object check.
                static bool Missing(FM.UI.ContinueManagerModule m) => m is null || m.Pointer == IntPtr.Zero || m == null;
                if (Missing(_fmFlowModule)) {
                    _fmFlowModule = null;
                    if (now < _fmFlowNextFind) return null;
                    // fmmodal2-r1 (Fable R-1): 5 s in a match; outside it 5 → 10 → 30 s while FM has no module
                    _fmFlowNextFind = now.AddSeconds(LiveMatch.LiveNow || _fmFlowMiss == 0 ? 5 : _fmFlowMiss == 1 ? 10 : 30);
                    long f0 = _fmModalProbe ? Stopwatch.GetTimestamp() : 0;
                    _fmFlowModule = UnityEngine.Object.FindObjectOfType<FM.UI.ContinueManagerModule>();
                    if (_fmModalProbe) { long fd = Stopwatch.GetTimestamp() - f0; _fmFlowFinds++; _fmFlowFindTicks += fd; if (fd > _fmFlowFindTicksMax) _fmFlowFindTicksMax = fd; }
                    if (Missing(_fmFlowModule)) { if (_fmFlowMiss < 2) _fmFlowMiss++; return null; }
                    _fmFlowMiss = 0;
                }
                long start = _fmModalProbe ? Stopwatch.GetTimestamp() : 0;
                string state = _fmFlowModule.m_continueState.Value.ToString();
                if (_fmModalProbe) { _fmFlowTicks += Stopwatch.GetTimestamp() - start; _fmFlowReads++; }
                if (state != _fmFlowState) {
                    string from = _fmFlowState;
                    _fmFlowPrev = from; _fmFlowState = state;
                    if (_fmModalProbe && _fmFlowLogCount < 30) {
                        _fmFlowLogCount++;
                        Plugin.L.LogInfo($"[fmmodal] flow {from ?? "?"} → {state}");
                    }
                }
                // flow-next-v1 (PC fef7fced/115f98e7): m_continueState names what 계속 leads to, not the screen on show.
                // 'TeamTalk'/'FullTimeTeamTalk' = the HT/FT overview (our HT/FT cards belong there); the talk screen itself is the
                // state that follows a talk state (SecondHalf, ExtraTime, Penalties, LeaveMatch). Press/interview kept as before.
                bool afterTalk = _fmFlowPrev == "TeamTalk" || _fmFlowPrev == "FullTimeTeamTalk";
                return _fmFlowState switch {
                    "SecondHalf" when afterTalk => "flow:talk>SecondHalf",
                    "ExtraTime" when afterTalk => "flow:talk>ExtraTime",
                    // Fallback only. A live playback state overrides these next-button hints below.
                    "PenaltyTakers" when LiveMatch.LiveNow => "pk-taker flow:PenaltyTakers",
                    "Penalties" when LiveMatch.LiveNow && _fmFlowPrev == "PenaltyTakers" => "pk-taker flow:PenaltyTakers>Penalties",
                    "Penalties" when afterTalk => "flow:talk>Penalties",
                    "LeaveMatch" when afterTalk => "flow:talk>LeaveMatch",
                    // prematch-v1 (jacob 12-14 15:40 photo: 선수 기록 판 over the pre-match team talk): the read often starts on this state
                    // ('? → StepOntoThePitch'), so the pre-match talk counts whatever came before
                    "StepOntoThePitch" => "flow:prematch-talk",
                    "PressConference" => "flow:PressConference",
                    "TunnelInterview" => "flow:TunnelInterview",
                    _ => null
                };
            } catch (Exception e) {
                _fmFlowBroken = true; _fmFlowModule = null;
                if (_fmModalProbe) try { Plugin.L.LogWarning("[fmmodal] flow disabled for this match: " + e.Message); } catch (Exception) { }
                return null;
            }
        }
        // FM27 uses a full match screen here, not necessarily a dialog in the UI document.
        // Inspect only the current state's scripts, never the controller's list of all possible states.
        private string ReadFmMatchScreen(DateTime now) {
            if (_fmScreenBroken) return null;
            try {
                var ctl = _fmScreenController;
                if (ctl is null || ctl.WasCollected || ctl == null || !ctl.isActiveAndEnabled) {
                    _fmScreenController = null;
                    if (now < _fmScreenNextFind) return null;
                    _fmScreenNextFind = now.AddSeconds(5);
                    ctl = _fmScreenController = UnityEngine.Object.FindObjectOfType<FM.Match.MatchPlaybackController>();
                    if (ctl == null || !ctl.isActiveAndEnabled) return null;
                }
                SI.Core.StateMachine.StateMachine machine = ctl.StateMachine;
                for (int depth = 0; machine != null && depth < 3; depth++) {
                    var state = machine.CurrentState;
                    if (state == null) break;
                    var child = state.TryCast<SI.Core.StateMachine.SubState>()?.m_stateMachine;
                    if (child != null && depth < 2) { machine = child; continue; }
                    var scripts = state.Scripts;
                    int n = Math.Min(8, scripts?.Count ?? 0);
                    for (int i = 0; i < n; i++) {
                        var script = scripts[i];
                        if (script != null && script.TryCast<FM.Match.MatchPlaybackFSMState>() != null)
                            return script.GetIl2CppType().Name;
                    }
                    break;
                }
            } catch (Exception e) {
                _fmScreenBroken = true; _fmScreenController = null;
                if (_fmModalProbe) try { Plugin.L.LogInfo("[fmmodal] screen unavailable, using flow/UI: " + e.GetType().Name); } catch (Exception) { }
            }
            return null;
        }
        private static bool PkTakerReason(string reason) => reason?.StartsWith("pk-taker ", StringComparison.Ordinal) == true;
        private static string MatchScreenReason(string screen, string flowReason) {
            switch (screen) {
                case "PenaltyTakers": return "pk-taker state:PenaltyTakers";
                case "TeamTalkState": return "state:TeamTalkState";
                case "TunnelInterviewState": return "state:TunnelInterviewState";
                case null: return flowReason; // No playback script yet. Keep the existing flow fallback.
                // A forthcoming choice or a stale continue flag must not cover the actual kicks or HT/FT overview.
                default: return PkTakerReason(flowReason) || flowReason == "flow:talk>Penalties" ? null : flowReason;
            }
        }
        private void ScanInFmModals(DateTime now) {
            if (_fmModalProbe) _fmModalScans++;
            // Keep the same budget and error guards across short gaps and the full-time handover.
            var m = LiveMatch.MatchNow ?? LiveMatch.FullTimeNow;
            if (m != null) {
                if (_fmModalMatch.Home != m.home || _fmModalMatch.Away != m.away ||
                    (m.date != null && _fmModalMatch.Date != null && m.date != _fmModalMatch.Date)) {
                    _fmModalMatch = (m.date, m.home, m.away);
                    _fmFlowBroken = _fmModalUiBroken = _fmScreenBroken = false;
                    _fmScreenController = null; _fmScreenNextFind = DateTime.MinValue; _fmModalOpenWhy = null;
                    _fmFlowState = _fmFlowPrev = null; _fmFlowLogCount = 0; _fmFlowMiss = 0; _fmFlowNextFind = DateTime.MinValue;
                    ClearFmModalDocs();
                } else _fmModalMatch.Date ??= m.date;
            }
            // Team talks and interviews can outlast LiveNow. Keep the UI tree walk in-match only.
            // fmmodal2-r2 (Fable R-2): outside a match, read FM's flow only while one of our pieces could be showing
            bool flowWanted = LiveMatch.LiveNow || CountInFmDocs() > 0 || (now - _ftShownAt).TotalMinutes <= 10;
            string hitWhy = flowWanted ? ReadFmFlow(now) : null;
            _kickScreen = LiveMatch.LiveNow ? ReadFmMatchScreen(now) : null;
            if (LiveMatch.LiveNow) hitWhy = MatchScreenReason(_kickScreen, hitWhy);
            else _fmScreenController = null;
            if (hitWhy != null || !LiveMatch.LiveNow) {
                // A new popup may have replaced the original documents while we were away.
                if (_fmModalCached || _fmModalDocs.Count != 0) ClearFmModalDocs();
            } else if (!_fmModalUiBroken) {
                hitWhy = ScanInFmModalUi(now);
            }
            // A team talk can go straight to the taker list without a dialog-closed edge.
            if (_fmModalProbe && PkTakerReason(hitWhy) && !PkTakerReason(_fmModalOpenWhy)) {
                try { Plugin.L.LogInfo("[fmmodal] " + hitWhy); } catch (Exception) { }
            }
            _fmModalOpenWhy = hitWhy; // Also update the reason when one dialog replaces another.
            bool open = hitWhy != null;
            if (open == _fmModalOpen) return;
            _fmModalOpen = open;
            if (_fmModalProbe) Plugin.L.LogInfo(open
                ? "In-FM fmmodal (lab): FM dialog open (" + _fmModalOpenWhy + "), stepping aside."
                : "In-FM fmmodal (lab): FM dialog closed, pieces back.");
        }
        private void ClearFmModalDocs() {
            _fmModalDocs.Clear(); _fmModalCached = false;
        }
        private void EnsureFmModalDocsCached() {
            if (_fmModalCached && _fmModalDocs.Count > 0) return;
            _fmModalDocs.Clear(); _fmModalCached = true;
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
        private string ScanInFmModalUi(DateTime now) {
            EnsureFmModalDocsCached();
            bool wantDiag = _fmModalProbe && _fmModalDiagCount < 30 && now >= _fmModalNextDiag;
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
                    string tag = InspectFmElement(el, rw, rh, depth: 0, out string matchReason, describe: wantDiag && logged < 8);
                    if (wantDiag && logged < 8 && tag.Length > 0) {
                        if (logged++ > 0) _fmModalSb.Append(" | ");
                        _fmModalSb.Append(tag);
                    }
                    if (hitWhy == null && matchReason != null) hitWhy = docName + "/" + matchReason;
                }
                if (wantDiag && logged > 0) Plugin.L.LogInfo(_fmModalSb.ToString());
            }
            return hitWhy;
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
        private string InspectFmElement(VisualElement el, float rw, float rh, int depth, out string reason, bool describe = false) {
            reason = null;
            string nm = "", tn = "";
            try { nm = el.name ?? ""; } catch (Exception) { }
            try { tn = el.GetIl2CppType().Name ?? ""; } catch (Exception) { }
            string cls = ReadFirstClasses(el);
            static string Tag(string typeName, string name, string classes) => (typeName.Length > 0 ? typeName : "VE") + (name.Length > 0 ? "#" + name : "") + classes;
            if (!ContainsAnyWord(nm, tn, cls, ModalIgnoreWords)) {
                if (ContainsAnyWord(nm, tn, cls, ModalPositiveWords)) {
                    reason = Tag(tn, nm, cls);
                    return reason;
                }
                // Full-screen interactive modal blocker / dimmed scrim holding a centered dialog box.
                if (rw > 400f && rh > 300f) {
                    try {
                        var r = el.layout;
                        if (el.pickingMode == PickingMode.Position && r.width >= rw * 0.80f && r.height >= rh * 0.80f && HasCenteredDialogChild(el, rw, rh)) {
                            string summary = Tag(tn, nm, cls);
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
            return describe ? Tag(tn, nm, cls) : string.Empty;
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
                double flowUs = _fmFlowReads == 0 ? 0 : _fmFlowTicks * 1e6 / f / _fmFlowReads;
                Plugin.L.LogInfo($"In-FM fmmodal (lab) last minute: frames {_fmModalFrames}, scans {_fmModalScans}, open {_fmModalOpenFrames}, flow {_fmFlowReads} reads, avg {flowUs:0.0} µs/read, finds {_fmFlowFinds} worst {_fmFlowFindTicksMax * 1000.0 / f:0.00} ms, our work avg {_fmModalTicks * 1e6 / f / _fmModalFrames:0.0} µs/frame, worst {_fmModalTicksMax * 1000.0 / f:0.00} ms.");
            }
            _fmFlowTicks = _fmFlowReads = 0; _fmFlowFinds = 0; _fmFlowFindTicks = _fmFlowFindTicksMax = 0;
            _fmModalLogAt = now; _fmModalTicks = _fmModalTicksMax = _fmModalFrames = _fmModalScans = _fmModalOpenFrames = 0;
        }
    }
}
