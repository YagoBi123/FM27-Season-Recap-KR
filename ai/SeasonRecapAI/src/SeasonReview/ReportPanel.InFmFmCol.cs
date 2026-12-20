using System;
using System.Collections.Generic;
using System.Globalization;
using UnityEngine;
using UnityEngine.UIElements;
namespace SeasonReview {
    /// <summary>
    /// cond-fm-v1 + rt-fm-v1 (jacob 12-15 01:55 KST '체력 80인데 벌써 빨간색 · 게임에서는 연한 초록 · 게임세팅 따라가게'): the pp board's 체력 ring
    /// and 평점 chip take FM's own colours. FM's player-card bar (BindingExpect_SquadOverview, found by fm-bottom) is read every 60 s (300 s once no 체력 texts show) on the
    /// main thread (≤ 1200 nodes): every 'NN%' text gives a condition sample (its text colour), every 'N.N' text a rating sample (its chip
    /// colour). A value takes FM's colour when FM showed that value, or when the FM samples just below and above it share one colour.
    /// Else FM's default scale. Read only; the fmcolprobe lab word enables the trace.
    /// </summary>
    internal sealed partial class ReportPanel {
        // FM's default condition scale (fallback): ≥ 90 dark green, 75–89 light green, 60–74 yellow, 45–59 orange, < 45 red
        private static readonly Color[] PpCondDefault = {
            new Color(0.184f, 0.682f, 0.353f, 1f),   // #2fae5a
            new Color(0.561f, 0.820f, 0.310f, 1f),   // #8fd14f
            new Color(0.949f, 0.753f, 0.216f, 1f),   // #f2c037
            new Color(0.941f, 0.541f, 0.141f, 1f),   // #f08a24
            new Color(0.878f, 0.271f, 0.227f, 1f) }; // #e0453a
        private static Color PpCondDefaultFor(int cond) { return cond >= 90 ? PpCondDefault[0] : cond >= 75 ? PpCondDefault[1] : cond >= 60 ? PpCondDefault[2] : cond >= 45 ? PpCondDefault[3] : PpCondDefault[4]; }

        private struct FmColSample { public int V; public Color A, B; }
        private readonly SortedList<int, FmColSample> _fmCondS = new SortedList<int, FmColSample>(), _fmRtS = new SortedList<int, FmColSample>();
        private DateTime _fmColNext = DateTime.MinValue; private int _fmColRuns; private int _fmColCond => _fmCondS.Count; private int _fmColLogs; private string _fmColMatch;

        private int PpCondPalIdx(Color c)
        {
            for (int i = 0; i < _ppCondPal.Count; i++) if (ColNear(_ppCondPal[i], c)) return i;
            if (_ppCondPal.Count < 8) { _ppCondPal.Add(c); return _ppCondPal.Count - 1; }
            int best = 0; float bd = float.MaxValue;
            for (int i = 0; i < _ppCondPal.Count; i++) { var p = _ppCondPal[i]; float d = (p.r - c.r) * (p.r - c.r) + (p.g - c.g) * (p.g - c.g) + (p.b - c.b) * (p.b - c.b); if (d < bd) { bd = d; best = i; } }
            return best;
        }
        private static bool ColNear(Color a, Color b) { return Math.Abs(a.r - b.r) < 0.02f && Math.Abs(a.g - b.g) < 0.02f && Math.Abs(a.b - b.b) < 0.02f; }

        private Color PpCondColour(int cond)
        {
            if (cond > 0 && FmColLookup(_fmCondS, cond, out var c, out _)) return c;
            return PpCondDefaultFor(cond);
        }

        /// <summary>rt-fm-v1: FM's chip colour for this rating (×10) when FM's bar has shown it (or both neighbours agree).</summary>
        private bool FmRatingLearned(float rating, out Color bg, out Color fg)
        {
            return FmColLookup(_fmRtS, (int)Math.Round(rating * 10f), out bg, out fg);
        }

        private static bool FmColLookup(SortedList<int, FmColSample> s, int v, out Color a, out Color b)
        {
            a = b = default;
            if (s.Count == 0) return false;
            if (s.TryGetValue(v, out var x)) { a = x.A; b = x.B; return true; }
            FmColSample lo = default, hi = default; bool hasLo = false, hasHi = false;
            var keys = s.Keys;
            for (int i = 0; i < keys.Count; i++) { int k = keys[i]; if (k < v) { lo = s.Values[i]; hasLo = true; } else if (k > v) { hi = s.Values[i]; hasHi = true; break; } }
            if (hasLo && hasHi && ColNear(lo.A, hi.A) && ColNear(lo.B, hi.B)) { a = lo.A; b = lo.B; return true; }
            return false;
        }

        private readonly Queue<VisualElement> _fmColQueue = new(128);
        /// <summary>Resumed by the shared FM bottom walk on the main thread.</summary>
        private IEnumerable<int> ProbeFmCols(VisualElement squad, string matchKey)
        {
            if (squad == null) yield break;
            var now = DateTime.UtcNow; if (now < _fmColNext) yield break; _fmColNext = now.AddSeconds(_fmColCond == 0 && _fmRtS.Count > 0 && _fmColRuns > 3 ? 300 : 60); _fmColRuns++;
            if (matchKey != _fmColMatch) { _fmColMatch = matchKey; _fmColLogs = 0; }
            int visited = 0, nc = 0, nr = 0;
            var q = _fmColQueue;
            q.Enqueue(squad);
            try
            {
                while (q.Count > 0 && visited < 1200)
                {
                    if ((visited & 7) == 0)
                    {
                        yield return 0;
                        if (squad != _fbSquad || !_fbHidden || squad.parent == null) yield break;
                    }
                    var el = q.Dequeue(); visited++;
                    TextElement te = null; try { te = el.TryCast<TextElement>(); } catch (Exception) { }
                    if (te != null)
                    {
                        string t = null; try { t = te.text?.Trim(); } catch (Exception) { }
                        if (!string.IsNullOrEmpty(t) && t.Length <= 5) { if (FmColTake(te, t) && _fmColProbe) { if (t.EndsWith("%")) nc++; else nr++; } }
                    }
                    int n = 0; try { n = el.hierarchy.childCount; } catch (Exception) { }
                    for (int i = 0; i < n && i < 120 && visited + q.Count < 1200; i++) { VisualElement c = null; try { c = el.hierarchy.ElementAt(i); } catch (Exception) { } if (c != null) q.Enqueue(c); }
                }
            }
            finally { q.Clear(); }
            if (_fmColProbe && _fmColLogs++ < 30)
                Plugin.L.LogInfo("[fmcol] read " + visited + " nodes, " + nc + " 체력 + " + nr +
                    " 평점 texts · known 체력 " + _fmCondS.Count + " · 평점 " + _fmRtS.Count);
        }

        private bool FmColTake(TextElement te, string t)
        {
            Color fg; try { fg = te.resolvedStyle.color; } catch (Exception) { return false; }
            if (t.EndsWith("%"))
            {
                if (!int.TryParse(t.TrimEnd('%', ' '), NumberStyles.None, CultureInfo.InvariantCulture, out int v) || v < 1 || v > 100) return false;
                if (Grayish(fg)) return true;   // FM writes this number in plain grey/white: no colour to learn
                FmColPut(_fmCondS, v, fg, fg, _fmColProbe && _fmColLogs < 30 ? "체력 " + v + "%" : null);
                return true;
            }
            if (t.Length >= 3 && char.IsDigit(t[0]) && (t[t.Length - 2] == '.' || t[t.Length - 2] == ',') && char.IsDigit(t[t.Length - 1]))
            {
                if (!float.TryParse(t.Replace(',', '.'), NumberStyles.Float, CultureInfo.InvariantCulture, out float r) || r < 1f || r > 10f) return false;
                Color bg = Color.clear; VisualElement e = te;
                for (int up = 0; up < 3 && e != null; up++) { try { var b = e.resolvedStyle.backgroundColor; if (b.a > 0.3f) { bg = b; break; } } catch (Exception) { } try { e = e.hierarchy.parent; } catch (Exception) { e = null; } }
                if (bg.a <= 0.3f) { if (Grayish(fg)) return true; bg = fg; fg = Color.white; }   // FM colours the number itself
                FmColPut(_fmRtS, (int)Math.Round(r * 10f), bg, fg, _fmColProbe && _fmColLogs < 30 ? "평점 " + t : null);
                return true;
            }
            return false;
        }

        private static bool Grayish(Color c) { float mx = Math.Max(c.r, Math.Max(c.g, c.b)), mn = Math.Min(c.r, Math.Min(c.g, c.b)); return mx - mn < 0.08f; }

        private void FmColPut(SortedList<int, FmColSample> s, int v, Color a, Color b, string what)
        {
            if (s.TryGetValue(v, out var old) && ColNear(old.A, a) && ColNear(old.B, b)) return;
            // Resolve each new rating sample once. Keep condition samples unchanged.
            if (ReferenceEquals(s, _fmRtS))
            {
                a.a = b.a = 1f;
                if (ContrastRatio(b, a) < 4.5f) b = P4Contrast(a);
            }
            s[v] = new FmColSample { V = v, A = a, B = b };
            if (_fmColProbe && _fmColLogs++ < 30) Plugin.L.LogInfo("[fmcol] " + what + " = #" + ColorUtility.ToHtmlStringRGB(a) + (ColNear(a, b) ? "" : " / #" + ColorUtility.ToHtmlStringRGB(b)));
        }
    }
}
