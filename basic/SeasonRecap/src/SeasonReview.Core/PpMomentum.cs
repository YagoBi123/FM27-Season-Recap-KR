// main-thread-note (Fable c15): no lock on purpose — written only from LiveMatch.Build / Tick / Forget (reader callbacks on the main thread), readers get fresh arrays. Keep it that way.
using System;
using System.Collections.Generic;

namespace SeasonReview
{
    // Relative attacking pressure, not a probability. Publish an immutable, minute-indexed
    // snapshot to both displays. Missing intervals stay null, even when the clock skips ahead.
    internal static class PpMomentum
    {
        private const int Limit = 135;
        private static string _home, _away, _date;
        private static int _last = -1;
        private static float?[] _published;

        private readonly record struct Totals(double Shots, double Target, double Xg, double Corners)
        {
            public static Totals Read(Dictionary<string, double> d)
            {
                double ReadStat(string key, string alt = null) =>
                    d != null && (d.TryGetValue(key, out double v) || (alt != null && d.TryGetValue(alt, out v)))
                    && double.IsFinite(v) && v >= 0 ? v : double.NaN;
                return new(ReadStat("TotalShots", "Shots"), ReadStat("ShotsOnTarget"),
                    ReadStat("ExpectedGoals"), ReadStat("Corners"));
            }
        }

        private readonly record struct Pair(Totals H, Totals A)
        {
            public float? Change(Pair previous)
            {
                double net = 0;
                bool valid = false;
                void Add(double h, double a, double h0, double a0, double weight)
                {
                    if (!(h >= h0 && a >= a0)) return; // also excludes missing values
                    valid = true;
                    net += weight * ((h - h0) - (a - a0));
                }
                Add(H.Shots, A.Shots, previous.H.Shots, previous.A.Shots, .35);
                Add(H.Target, A.Target, previous.H.Target, previous.A.Target, .25);
                Add(H.Xg, A.Xg, previous.H.Xg, previous.A.Xg, 1.5);
                Add(H.Corners, A.Corners, previous.H.Corners, previous.A.Corners, .20);
                return valid ? (float)Math.Round(Math.Clamp(net, -1d, 1d), 3) : null;
            }
        }

        private static Pair _basePair, _latest;
        private static bool _hasBase;
        public static void Reset()
        {
            _home = _away = _date = null;
            _last = -1;
            _published = null;
            _hasBase = false;
            _basePair = _latest = default;
        }

        public static void Observe(LiveMatch.Detail m, int minute)
        {
            if (m?.home == null || m.away == null || m.replay == "True" || minute < 0 || minute > Limit) return;
            if (_home != m.home || _away != m.away || (_date != null && m.date != null && _date != m.date)
                || minute + 5 < _last)
            {
                Reset();
                _home = m.home;
                _away = m.away;
            }
            _date ??= m.date;
            m.ppMomentum = _published;
            if (minute < _last || m.hStats == null || m.aStats == null) return;
            if (_last != minute)
            {
                _hasBase = _last >= 0 && minute == _last + 1;
                _basePair = _latest;
                _last = minute;
            }
            _latest = new(Totals.Read(m.hStats), Totals.Read(m.aStats));
            if (!_hasBase) return;
            float? value = _latest.Change(_basePair);
            if (value == null || (_published?.Length > minute && _published[minute] == value)) return;
            var next = new float?[minute + 1];
            if (_published != null) Array.Copy(_published, next, _published.Length);
            next[minute] = value;
            m.ppMomentum = _published = next;
        }
    }
}
