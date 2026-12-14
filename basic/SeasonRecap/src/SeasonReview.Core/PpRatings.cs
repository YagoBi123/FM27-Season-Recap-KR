// main-thread-note (Fable c15): no lock on purpose — written only from LiveMatch.Build / Tick / Forget (reader callbacks on the main thread), readers get fresh arrays. Keep it that way.
using System;
using System.Collections.Generic;

namespace SeasonReview
{
    // Only the existing full/tick match-read callbacks write here. No timer or extra FM read.
    // Each published array is immutable. A full read replaces Man instances, not their sparks.
    internal static class PpRatings
    {
        private const int Limit = 20;
        private static readonly Dictionary<(bool Home, string Name, int No), (int Bucket, float[] Points)> Series = new();
        private static string _home, _away, _date;
        private static int _last = -1;

        internal static int Minute(string clock, string fallback)
        {
            int seconds = LiveMatch.ClockSeconds(clock);
            if (seconds < 0) { clock = fallback; seconds = LiveMatch.ClockSeconds(clock); }
            if (seconds < 0) return -1;
            // A first-half 45+6 must not consume the 50' sample of the second half.
            int i = clock.IndexOf('+');
            if (i > 0 && int.TryParse(clock.AsSpan(0, i), out int boundary))
                return boundary is >= 0 and <= 135 ? boundary : -1;
            return seconds < 136 * 60 ? seconds / 60 : -1;
        }

        internal static void Reset()
        {
            _home = _away = _date = null;
            _last = -1;
            Series.Clear();
        }

        internal static void Observe(LiveMatch.Detail m, bool full)
        {
            int minute = m.live && !m.done && m.replay != "True" ? m.PpMinute : -1;
            bool reset = _home != m.home || _away != m.away || (_date != null && m.date != null && _date != m.date)
                || (minute >= 0 && minute + 5 < _last);
            if (reset)
            {
                Reset();
                _home = m.home;
                _away = m.away;
            }
            _date ??= m.date;
            if (minute >= 0) PpMomentum.Observe(m, minute);
            if (minute < _last) minute = -1;
            else _last = minute;
            Side(m.hMen, true, full, reset, minute);
            Side(m.aMen, false, full, reset, minute);
        }

        private static void Side(List<LiveMatch.Man> men, bool home, bool full, bool reset, int minute)
        {
            if (men == null) return;
            foreach (var p in men)
            {
                if (p == null || string.IsNullOrWhiteSpace(p.name)) continue;
                bool fresh = full || p.RatingUpdated;
                if (!fresh && !reset) continue;
                p.RatingUpdated = false;
                var key = (home, p.name, p.no ?? 0);
                bool known = Series.TryGetValue(key, out var s);
                // First actual rating in each five-minute window. Never invent missing
                // points when a highlight jumps the clock, or resample a player who left.
                if (fresh && minute >= 0 && (!known || minute / 5 > s.Bucket) && (known || Series.Count < 64)
                    && p.off == null && p.gone != true && !p.red && (p.on ?? 0) <= minute
                    && p.rating is double r && r > 0 && r <= 10)
                {
                    int n = s.Points?.Length ?? 0;
                    int keep = Math.Min(n, Limit - 1);
                    var points = new float[keep + 1];
                    if (keep > 0) Array.Copy(s.Points, n - keep, points, 0, keep);
                    points[keep] = (float)Math.Round(r, 1);
                    Series[key] = s = (minute / 5, points);
                }
                p.ratingHistory = s.Points;
            }
        }
    }
}
