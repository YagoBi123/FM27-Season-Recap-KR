using System;
using System.Collections.Generic;
using System.Globalization;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;
namespace SeasonReview {
    /// <summary>
    /// pp-overlap-why-v1 (jacob 12-16 shot: the 선수 기록 판 sat over FM's own left-side match panels): LAB, read only.
    /// Once per match, ~75 s after the board is up, FM's visible UI elements that overlap the board are listed in the log
    /// ('[pp-over] …', name · class · screen rect, ≤ 12 biggest), so the board can learn which FM panels to keep clear of.
    /// One bounded walk (≤ 6000 nodes) on the main thread under the frame budget's Hold.
    /// </summary>
    internal sealed partial class ReportPanel {
        private string _ppWhyMatch; private DateTime _ppWhyAt = DateTime.MaxValue; private int _ppWhyRuns;

        private void TickPpOverlapWhy(string key, DateTime now)
        {
            if (key == null || _ppBoard == null || !_ppVisible || _ppWhyRuns >= 6) return;
            if (_ppWhyMatch != key) { _ppWhyMatch = key; _ppWhyAt = now.AddSeconds(75); return; }
            if (now < _ppWhyAt) return;
            _ppWhyAt = DateTime.MaxValue; _ppWhyRuns++;
            _inFmBudget.Hold();
            try { LogPpOverlap(); } catch (Exception e) { Plugin.L.LogInfo("[pp-over] failed: " + e.GetType().Name); }
        }

        private void LogPpOverlap()
        {
            Rect ours;
            {
                var ob = _ppBoard.worldBound; var orb = _ppBoard.panel?.visualTree?.worldBound ?? default;
                if (orb.width < 100f || ob.width < 10f) return;
                float s = Screen.width / orb.width;
                ours = new Rect(ob.x * s, ob.y * s, ob.width * s, ob.height * s);
            }
            var hits = new List<(float Area, string Text)>(16);
            var all = UnityEngine.Object.FindObjectsOfType(Il2CppType.Of<UIDocument>());
            if (all == null) return;
            var queue = new Queue<VisualElement>(); int visited = 0;
            for (int d = 0; d < all.Length && visited < 6000; d++)
            {
                var doc = all[d]?.TryCast<UIDocument>();
                if (doc == null || !doc.isActiveAndEnabled) continue;
                string gname = ""; try { gname = doc.gameObject?.name ?? ""; } catch (Exception) { }
                if (gname.StartsWith(OwnName, StringComparison.Ordinal) || gname.IndexOf("SeasonRecap", StringComparison.OrdinalIgnoreCase) >= 0) continue;
                VisualElement root = null; try { root = doc.rootVisualElement; } catch (Exception) { }
                if (root == null) continue;
                var rb = root.worldBound; if (rb.width < 100f) continue;
                float px = Screen.width / rb.width;
                queue.Clear(); queue.Enqueue(root);
                while (queue.Count > 0 && visited < 6000)
                {
                    var el = queue.Dequeue(); visited++;
                    bool shown = true;
                    try { var rs = el.resolvedStyle; shown = rs.display == DisplayStyle.Flex && rs.visibility == Visibility.Visible && rs.opacity > 0.01f; } catch (Exception) { }
                    if (!shown) continue;
                    var w = el.worldBound; var r = new Rect(w.x * px, w.y * px, w.width * px, w.height * px);
                    if (r.width >= 120f && r.height >= 60f && r.width < Screen.width * 0.6f && r.Overlaps(ours))
                    {
                        string nm = ""; try { nm = el.name ?? ""; } catch (Exception) { }
                        string cl = ""; try { cl = el.parent?.name ?? ""; } catch (Exception) { }   // parent name (IL2CPP class lists do not enumerate here)
                        hits.Add((r.width * r.height, string.Format(CultureInfo.InvariantCulture, "{0} '{1}' [{2}] {3:0},{4:0} {5:0}x{6:0}", gname, nm, cl, r.x, r.y, r.width, r.height)));
                    }
                    int n = 0; try { n = el.hierarchy.childCount; } catch (Exception) { }
                    for (int i = 0; i < n && i < 120; i++) { VisualElement c = null; try { c = el.hierarchy.ElementAt(i); } catch (Exception) { } if (c != null) queue.Enqueue(c); }
                }
            }
            hits.Sort((a, b) => a.Area.CompareTo(b.Area));
            Plugin.L.LogInfo(string.Format(CultureInfo.InvariantCulture, "[pp-over] board {0:0},{1:0} {2:0}x{3:0} · screen {4}x{5} · nodes {6} · overlaps {7}",
                ours.x, ours.y, ours.width, ours.height, Screen.width, Screen.height, visited, hits.Count));
            for (int i = 0; i < hits.Count && i < 12; i++) Plugin.L.LogInfo("[pp-over]   " + hits[i].Text);
        }
    }
}
