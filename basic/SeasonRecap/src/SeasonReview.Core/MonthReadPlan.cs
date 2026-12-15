using System;
using System.Collections.Generic;
using System.Globalization;

namespace SeasonReview
{
    /// <summary>Driven by the existing date observations, never by a timer. Loading a save is
    /// not itself a month change. One high-water mark per save also covers a rewind/revisit.</summary>
    internal sealed class MonthReadPlan
    {
        private readonly Dictionary<string, DateTime> _latest = new(StringComparer.Ordinal);
        private string _save;
        private DateTime _month;
        private bool _pending, _started;

        internal static string SaveOf(string career, string start) =>
            string.IsNullOrWhiteSpace(career) ? null : career + CareerLinks.GenOf(career, start) + "|" + (start ?? "-");

        internal static string SaveOf(SeasonData data) => SaveOf(data.SaveName ?? data.Career, data.CareerStart);

        internal bool Pending => _pending && !_started;
        internal string Ticket => _save + "|recap-month|" + _month.ToString("yyyy-MM", CultureInfo.InvariantCulture);
        internal DateTime Month => _month;
        internal string Save => _save;

        internal void Leave()
        {
            _save = null;
            _month = default;
            _pending = _started = false;
        }

        // A screen may expose GameName but not GameStartDate. A bound read can complete
        // that same provisional identity. Never combine two distinct known start dates.
        internal bool Matches(string save) => !string.IsNullOrEmpty(save) && (save == _save ||
            _save != null && _save.EndsWith("|-", StringComparison.Ordinal) &&
            save.StartsWith(_save.Substring(0, _save.Length - 1), StringComparison.Ordinal));

        internal void Observe(string save, DateTime day)
        {
            if (string.IsNullOrEmpty(save)) return;
            if (save != _save && Matches(save))
            {
                if (!_latest.ContainsKey(save)) _latest[save] = _month;
                _save = save;
            }
            var month = new DateTime(day.Year, day.Month, 1);
            if (_save == save && month == _month) return;
            bool seen = _latest.TryGetValue(save, out var last);
            _pending = seen && month > last;
            _started = false;
            _save = save;
            _month = month;
            if (!seen || month > last) _latest[save] = month;
        }

        /// <summary>Claim before handing the request to the shared reader, even if it fails or is cancelled.</summary>
        internal bool TryBegin(bool idle, bool alreadyTried)
        {
            if (!idle || !Pending) return false;
            _started = true;
            if (alreadyTried) _pending = false;
            return _pending;
        }

        /// <summary>A manual panel, pre-read or automatic report can also win the race.
        /// Only the first completed read of the observed month is eligible for a notice.</summary>
        internal bool Complete(string save, DateTime day)
        {
            if (string.IsNullOrEmpty(save)) return false;
            Observe(save, day);
            if (!_pending) return false;
            _pending = false;
            return true;
        }
    }
}
