using System;
using System.Globalization;

namespace SeasonReview
{
    /// <summary>
    /// v5.18.8 (jacob: "FM - 야고비 전환 ... 하나의 프로그램처럼"): the FM/Yagobi swap waited for FM's own "highlight on" flag,
    /// which comes after the 3D clip has already started. FM's match (FM.Match.Match) knows the next clip before it plays:
    /// the chosen highlight's start and end time slices, and the slice the between-clips pacer is heading for. This reads
    /// those three numbers and the current slice ten times a second while a match is live, for /api/version's flags ("ld"),
    /// so the page can see a clip coming. Read only: nothing in the game is changed.
    /// </summary>
    internal static class HighlightLead
    {
        private static FM.Match.Match _match;
        private static DateTime _next = DateTime.MinValue, _nextFind = DateTime.MinValue, _quietUntil = DateTime.MinValue;
        private static int _fails, _misses;

        /// <summary>v5.19.7: the window switch is off: nothing read, the lead cleared, the found match let go.</summary>
        public static void Off()
        {
            if (_match == null && LiveHub.Lead == null) return;
            _match = null; LiveHub.Lead = null; LiveHub.LeadCur = -1;
        }
        private static bool _told;

        /// <summary>Called every frame while a match is live. Never throws.</summary>
        public static void Tick()
        {
            try
            {
                var now = DateTime.UtcNow;
                if (now < _next || now < _quietUntil) return;
                _next = now.AddMilliseconds(MatchPerf.LeadMs);
                if (_match == null || _match.WasCollected)
                {
                    _match = null;
                    if (now < _nextFind) return;
                    // v5.19.7: the scene search is expensive: after misses, wait longer (2 → 15 s).
                    _nextFind = now.AddSeconds(Math.Min(15, 2 << Math.Min(3, _misses)));
                    _match = UnityEngine.Object.FindObjectOfType<FM.Match.Match>();
                    if (_match == null) { _misses++; LiveHub.Lead = null; LiveHub.LeadCur = -1; return; }
                    _misses = 0;
                    if (!_told) { _told = true; Plugin.L.LogInfo("Yagobi highlight lead: found the game's match (next clip times)"); }
                }
                int cur = _match.CurrentTimeSlice;
                LiveHub.LeadCur = cur;
                var ht = _match.m_highlightTimes;
                int hs = ht.ChosenHighlightStartTimeSlice, he = ht.ChosenHighlightEndTimeSlice;
                int nx = -1;
                try { var p = _match.m_betweenHighlightsGapPacer; if (p != null) nx = p.m_nextStartTimeSlice; } catch (Exception) { }
                LiveHub.Lead = "{\"cur\":" + I(cur) + ",\"hs\":" + I(hs) + ",\"he\":" + I(he) + ",\"nx\":" + I(nx) + "}";
                _fails = 0;
            }
            catch (Exception e)
            {
                _match = null; LiveHub.Lead = null; LiveHub.LeadCur = -1;
                if (++_fails == 1) Plugin.L.LogWarning("Yagobi highlight lead read failed: " + e.GetType().Name + " " + e.Message);
                if (_fails >= 5) { _quietUntil = DateTime.UtcNow.AddSeconds(20); _fails = 0; }
            }
        }

        private static string I(int v) => v.ToString(CultureInfo.InvariantCulture);
    }
}
