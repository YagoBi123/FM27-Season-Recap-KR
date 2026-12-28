using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>form-book-v1 (jacob 12-25 "B로 전부"): the rating of every man of ours minute by minute, so the 선수 기록 board can say what the last 15 minutes did.
    /// FM gives the rating of now only. One sample a match minute; no timer, no storage.</summary>
    internal sealed class FormBook
    {
        internal const int Span = 15;
        private const int Keep = Span + 8;
        private readonly Dictionary<string, List<(int Min, float Rating)>> _men = new(StringComparer.Ordinal);
        private string _match; private int _last = -1;

        /// <summary>True when this minute is to be written down (Add for every man follows).</summary>
        internal bool Turn(string match, int minute)
        {
            if (match != _match) { _match = match; _last = -1; _men.Clear(); }
            if (minute < 0 || minute == _last) return false;
            if (minute < _last)
            {
                // 45+6 is 51 and the second half starts at 46: the overlap goes. Further back is another run of the match.
                if (minute < 45 || _last - minute >= 20) _men.Clear(); else foreach (var past in _men.Values) past.RemoveAll(p => p.Min >= minute);
            }
            _last = minute; return true;
        }

        internal void Add(string name, float rating)
        {
            if (string.IsNullOrEmpty(name) || !(rating > 0f && rating <= 10f) || _last < 0) return;
            if (!_men.TryGetValue(name, out var past)) _men[name] = past = new(Keep);
            past.Add((_last, rating)); if (past.Count > Keep) past.RemoveAt(0);
        }

        /// <summary>How far his rating moved in the last 15 minutes, in tenths as they are shown; null when he was not seen back then.</summary>
        internal float? Moved(string name, float now)
        {
            if (string.IsNullOrEmpty(name) || !_men.TryGetValue(name, out var past)) return null;
            (int Min, float Rating)? then = null; foreach (var p in past) if (p.Min <= _last - Span) then = p;
            if (then is not { } old || _last - Span - old.Min > 2) return null;
            return (float)(Math.Round(Round(now) - Round(old.Rating), 1));
            static double Round(float v) => Math.Round((double)v, 1, MidpointRounding.AwayFromZero);
        }
    }
}
