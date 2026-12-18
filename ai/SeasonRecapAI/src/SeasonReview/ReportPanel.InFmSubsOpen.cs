using System;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;
using ToolkitButton = UnityEngine.UIElements.Button;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // 1911. A read-only, bounded snapshot on the main thread. Retain no FM objects.
        // This is intentionally independent of whether the PP tab button is enabled.
        private long _subsProbeSerial = long.MinValue;
        private SubsOpenHit _subsProbe;
        private readonly record struct SubsOpenHit(IntPtr Document, IntPtr Node, string Path,
            string Name, string Caption, bool Named, bool Visible, bool Enabled, Rect Area);

        private bool SubsInPlay()
        {
            var card = LiveMatch.CardNow;
            if (!LiveMatch.LiveNow || !card.HasValue || _open || _ifAside || _ifAsideChanged ||
                TacWatch.On || PanelWatch.On || FmDialogOpen) return false;
            var c = card.Value;
            return !IsHalfTimePeriod(c.Period) && !IsFullTimePeriod(c.Period) &&
                !IsShootoutOrBreak(c.Period, c.Min);
        }

        private void ProbeSubsOpen()
        {
            try
            {
                long serial = OverlayMatchSerial;
                if (serial == _subsProbeSerial || !(SubsTabEnabled() || InFmCfg.GetBool("pp", "subprobe", false)) || !SubsInPlay()) return;   // Fable c78 FIX-1: only for users who turned 교체 ↗ on, or the PC proof switch pp.subprobe
                _subsProbeSerial = serial;
                _subsProbe = default;
                string reason = FindSubsOpener(out var hit, out _);
                if (reason == null)
                {
                    _subsProbe = hit;
                    Plugin.L.LogInfo($"[subs-open] found {hit.Path} name={hit.Name} visible={hit.Visible} enabled={hit.Enabled} named={hit.Named}");
                }
                else { Plugin.L.LogInfo("[subs-open] not found " + reason); if (InFmCfg.GetBool("pp", "subprobe", false)) SubsDump(); }   // subs-dump-v1: PC proof only
            }
            catch (Exception ex)
            {
                _subsProbeSerial = OverlayMatchSerial;
                _subsProbe = default;
                try { Plugin.L.LogInfo("[subs-open] not found " + ex.GetType().Name); } catch (Exception) { }
            }
        }

        /// <summary>subs-dump-v1 (PC kit5: 'not found no-match-button'): with pp.subprobe on, one bounded read-only list of FM's
        /// buttons and of anything named or labelled like 전술/교체/sub/tactic, so the real names can be put in the match tables. No clicks.</summary>
        private void SubsDump()
        {
            int lines = 0, nodes = 0;
            try
            {
#pragma warning disable CS0618
                var docs = UnityEngine.Object.FindObjectsOfType(Il2CppType.Of<UIDocument>());
#pragma warning restore CS0618
                if (docs == null) return;
                var names = new System.Text.StringBuilder();
                for (int i = 0; i < docs.Length && i < 96; i++)
                {
                    var doc = docs[i]?.TryCast<UIDocument>();
                    if (doc == null || !doc.isActiveAndEnabled) continue;
                    string dn = doc.name ?? "";
                    if (!string.IsNullOrEmpty(OwnName) && dn.StartsWith(OwnName, StringComparison.OrdinalIgnoreCase)) continue;
                    if (names.Length < 600) names.Append(dn).Append(" | ");
                    var root = doc.rootVisualElement;
                    if (root != null) Dump(root, dn, 0);
                }
                Plugin.L.LogInfo("[subs-dump] docs " + names);
            }
            catch (Exception ex) { try { Plugin.L.LogInfo("[subs-dump] stop " + ex.GetType().Name); } catch (Exception) { } }

            void Dump(VisualElement e, string dn, int depth)
            {
                if (e == null || depth > 64 || ++nodes > 12000 || lines >= 80) return;
                string en = e.name ?? "", tx = "";
                var te = e.TryCast<TextElement>(); if (te != null) tx = te.text ?? "";
                bool btn = e.TryCast<ToolkitButton>() != null;
                string key = (en + " " + tx + " " + (e.tooltip ?? "")).ToLowerInvariant();
                bool word = key.Contains("교체") || key.Contains("전술") || key.Contains("sub") || key.Contains("tactic");
                if ((btn || word) && e.resolvedStyle.display != DisplayStyle.None)
                {
                    var r = e.worldBound; string path = "";
                    var q = e; for (int k = 0; k < 4 && q != null; k++, q = q.parent) path = "/" + (q.name ?? "_") + path;
                    if (tx.Length > 30) tx = tx.Substring(0, 30);
                    Plugin.L.LogInfo(FormattableString.Invariant($"[subs-dump] {dn} {path} type={e.GetType().Name} btn={btn} text='{tx.Replace('\n', ' ')}' tip='{e.tooltip}' at={r.xMin:0},{r.yMin:0} {r.width:0}x{r.height:0} vis={e.resolvedStyle.visibility}"));
                    lines++;
                }
                int n = e.childCount;
                for (int i = 0; i < n && lines < 80; i++) Dump(e.ElementAt(i), dn, depth + 1);
            }
        }

        // Exact action names only. Translated text alone can locate an outline, never an action.
        // Unknown versions should leave a diagnostic path for the PC proof.
        private static int SubsOpenerName(string id) => id switch
        {
            "matchtacticsbutton" or "buttonmatchtactics" or "openmatchtactics" or
            "openmatchtacticsbutton" or "matchtactics" or "tacticsbutton" or
            "buttontactics" or "opentactics" or "btntactics" or "btnmatchtactics" => 1,
            "matchsubstitutionsbutton" or "opensubstitutions" or "openmatchsubstitutions" or
            "substitutionsbutton" or "buttonsubstitutions" or "btnsubstitutions" or
            "matchsubsbutton" or "subsbutton" or "opensubs" or "btnsubs" => 2,
            _ => 0
        };

        private static int SubsOpenerText(string s) => s switch
        {
            "전술" or "경기전술" or "tactics" or "matchtactics" => 1,
            "교체" or "선수교체" or "substitutions" or "subs" or "makesubstitutions" => 2,
            _ => 0
        };

        private static string SubsToken(string s) => string.IsNullOrEmpty(s) ? "" :
            s.Trim().Replace(" ", "").Replace("-", "").Replace("_", "").ToLowerInvariant();

        private static bool SubsMatchArea(string id) => id is "match" or "matchday" or
            "matchscreen" or "matchview" or "matchdayview" or "matchpanel" or "matchoverlay" or
            "matchheader" or "matchfooter" or "matchtoolbar" or "matchtopbar" or "matchbottombar" or
            "matchui" or "matchcontrols" or "matchactions" or "matchhud" or "matchdayheader" or "matchdayfooter" or
            "matchdaytoolbar" or "matchdaycontrols" or "matchdaypanel" or "matchdayscreen";

        // Only a dedicated match bar can authorize a later open. A bare match
        // document or a translated word is useful for diagnostics and outlines only.
        private static bool SubsActionBar(string id) => id is
            "matchtoolbar" or "matchheader" or "matchfooter" or "matchtopbar" or "matchbottombar" or
            "matchactions" or "matchcontrols" or "matchdayheader" or "matchdayfooter" or
            "matchdaytoolbar" or "matchdaycontrols";

        private static bool SubsUnsafeContext(string id) =>
            id.Contains("yagobi") || id.Contains("seasonreview") || id.Contains("confirm") ||
            id.Contains("swap") || id.Contains("dialog") || id.Contains("modal") ||
            id.Contains("apply") || id.Contains("teamtalk") || id.Contains("dropdown") ||
            id.Contains("quickchange") || id.Contains("quicksub") || id.Contains("select") ||
            id.Contains("player") || id.Contains("row") || id.Contains("bench") ||
            id.Contains("lineup") || id.Contains("submit") || id.Contains("reserve") ||
            id.Contains("changes") || id.Contains("picker") || id.Contains("drag") ||
            id.Contains("교체확정") || id.Contains("선수행") || id.Contains("선택");

        private static string SubsPathPart(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return "_";
            if (name.Length > 80) name = name.Substring(0, 80);
            return name.Replace('\r', ' ').Replace('\n', ' ').Replace('/', '_');
        }

        private static bool InspectSubsOpener(ToolkitButton b, VisualElement root, string document,
            IntPtr docId, out SubsOpenHit hit)
        {
            hit = default;
            if (SubsFm272(b, root, document, docId, out hit)) return true;   // subs-fm272-v1
            string caption = SubsToken(b.text);
            if (caption.Length == 0) caption = SubsToken(b.tooltip);
            int kind = SubsOpenerText(caption);
            if (kind == 0) return false;
            string name = b.name;
            int action = SubsOpenerName(SubsToken(name));
            if (action != 0 && action != kind) return false;
            string docToken = SubsToken(document);
            if (SubsUnsafeContext(docToken)) return false;
            bool match = SubsMatchArea(docToken), bar = SubsActionBar(docToken);
            bool visible = true, attached = false;
            string path = "";
            VisualElement top = root;
            int depth = 0;
            for (VisualElement e = b; e != null; e = e.parent)
            {
                if (++depth > 64) return false;
                top = e;
                string token = SubsToken(e.name);
                if (SubsUnsafeContext(token)) return false;
                match |= SubsMatchArea(token);
                if (depth > 1) bar |= SubsActionBar(token);
                if (e.Pointer == root.Pointer) attached = true;
                var style = e.resolvedStyle;
                visible &= style.display != DisplayStyle.None && style.visibility == Visibility.Visible && style.opacity > .01f;
                path = "/" + SubsPathPart(e.name) + path;
            }
            if (!attached || !match) return false;
            var r = b.worldBound;
            var host = top.worldBound;
            if (!(host.width > 0 && host.height > 0)) return false;
            var area = new Rect((r.xMin - host.xMin) / host.width, (r.yMin - host.yMin) / host.height,
                r.width / host.width, r.height / host.height);
            visible &= r.width > 1f && r.height > 1f && area.xMin >= 0f && area.xMax <= 1f &&
                area.yMin >= 0f && area.yMax <= 1f;
            // Only the top/bottom action bars can supply an opener. Never a player-row button.
            bool edge = area.yMax <= .22f || area.yMin >= .78f;
            if (visible && !edge) return false;
            hit = new SubsOpenHit(docId, b.Pointer, SubsPathPart(document) + path,
                SubsPathPart(name), caption, bar && action == kind, visible, b.enabledInHierarchy, area);
            return true;
        }

        /// <summary>subs-fm272-v1 (PC kit6 dump, FM 27.2.1): the match screen has no 교체 button; subs live in FM's own 전술 screen,
        /// opened by MainUIDocument …/PendingChangesSwitch/NoPendingChanges/CanModifyTacticsEnabled/…/IsTacticsOpened/…/Left-part/tactic
        /// (a Button whose label child reads '전술', top bar right). Only that exact chain is accepted: CanModifyTacticsEnabled means FM
        /// itself allows changes now, NoPendingChanges means nothing is waiting. Anything else falls back to the generic rules.</summary>
        private static bool SubsFm272(ToolkitButton b, VisualElement root, string document, IntPtr docId, out SubsOpenHit hit)
        {
            hit = default;
            if (document != "MainUIDocument" || SubsToken(b.name) != "tactic") return false;
            var p = b.parent; if (p == null || SubsToken(p.name) != "leftpart") return false;
            bool opened = false, can = false, none = false, attached = false, visible = true; int depth = 0; VisualElement top = b;
            for (VisualElement e = b; e != null; e = e.parent)
            {
                if (++depth > 64) return false;
                top = e;
                string t = SubsToken(e.name);
                opened |= t == "istacticsopened"; can |= t == "canmodifytacticsenabled"; none |= t == "nopendingchanges";
                if (e.Pointer == root.Pointer) attached = true;
                var st = e.resolvedStyle; visible &= st.display != DisplayStyle.None && st.visibility == Visibility.Visible && st.opacity > .01f;
            }
            if (!(opened && can && none && attached)) return false;
            // Fable c79 S-1: no label test, the exact chain decides (FM's label is translated)
            var r = b.worldBound; var host = top.worldBound;
            if (!(host.width > 0 && host.height > 0)) return false;
            var area = new Rect((r.xMin - host.xMin) / host.width, (r.yMin - host.yMin) / host.height, r.width / host.width, r.height / host.height);
            visible &= r.width > 1f && r.height > 1f && area.yMax <= .22f;
            hit = new SubsOpenHit(docId, b.Pointer, "MainUIDocument/…/IsTacticsOpened/…/Left-part/tactic", "tactic", "전술", true, visible, b.enabledInHierarchy, area);
            return true;
        }

        private sealed class SubsOpenScan
        {
            public int Remaining = 6144;
            public string Failure;
            public ToolkitButton Button;
            public SubsOpenHit Hit;

            internal void Walk(VisualElement e, VisualElement root, string document, IntPtr docId, int depth)
            {
                if (--Remaining < 0 || depth > 64) { Failure = "scan-limit"; return; }
                var b = e.TryCast<ToolkitButton>();
                if (b != null && InspectSubsOpener(b, root, document, docId, out var hit))
                {
                    if (Button != null && Button.Pointer != b.Pointer)
                    {
                        // Fable c78 N-1: FM shows both 전술 and 교체 → the 교체 button wins; two of the same kind stay ambiguous
                        int had = SubsOpenerText(Hit.Caption), now = SubsOpenerText(hit.Caption);
                        if (had == 2 && now == 1) { /* keep the 교체 button */ }
                        else if (had == 1 && now == 2) { Button = b; Hit = hit; }
                        else { Failure = "ambiguous"; return; }
                    }
                    else { Button = b; Hit = hit; }
                }
                int n = e.childCount;
                for (int i = 0; i < n && Failure == null; i++)
                {
                    var child = e.ElementAt(i);
                    if (child != null) Walk(child, root, document, docId, depth + 1);
                }
            }
        }

        // Discovery and explicit user presses only. A partial walk cannot establish uniqueness.
        private string FindSubsOpener(out SubsOpenHit hit, out ToolkitButton button)
        {
            button = null;
            hit = default;
            var scan = new SubsOpenScan();
#pragma warning disable CS0618
            var docs = UnityEngine.Object.FindObjectsOfType(Il2CppType.Of<UIDocument>());
#pragma warning restore CS0618
            if (docs == null || docs.Length > 96) return "documents";
            for (int i = 0; i < docs.Length; i++)
            {
                var doc = docs[i]?.TryCast<UIDocument>();
                if (doc == null || !doc.isActiveAndEnabled) continue;
                string name = doc.name ?? "";
                if (!string.IsNullOrEmpty(OwnName) && name.StartsWith(OwnName, StringComparison.OrdinalIgnoreCase)) continue;
                var root = doc.rootVisualElement;
                if (root == null) continue;
                scan.Walk(root, root, name, doc.Pointer, 0);
                if (scan.Failure != null) return scan.Failure;
            }
            if (scan.Button == null) return "no-match-button";
            hit = scan.Hit;
            button = scan.Button;
            return null;
        }
    }
}
