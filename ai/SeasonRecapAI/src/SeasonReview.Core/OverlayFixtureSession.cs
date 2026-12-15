using System;
using System.Globalization;

namespace SeasonReview
{
    // Overlay-only identity. The web feed and artwork stores keep their existing wire keys.
    // Read on the panel thread. Allocate the string just once, never for a transient gap.
    internal sealed class OverlayFixtureSession
    {
        private string _date, _home, _away;
        private bool _mineHome;
        internal int Serial { get; private set; }
        internal string Key { get; private set; }
        internal bool Ended { get; private set; }

        private bool Same(string date, string home, string away, bool mineHome) =>
            Key != null && _home == home && _away == away && _mineHome == mineHome &&
            (string.IsNullOrEmpty(date) || string.IsNullOrEmpty(_date) || date == _date);

        internal void Finish(string date, string home, string away, bool mineHome)
        {
            if (Same(date, home, away, mineHome)) Ended = true;
        }

        // A null read, replay or late date is not a boundary. A different complete fixture
        // may be our first sample after a missed FT. For identical fixtures require FT + KO.
        internal bool Observe(string date, string home, string away, bool mineHome,
            bool replay, bool finished, bool opening)
        {
            if (replay || string.IsNullOrEmpty(home) || string.IsNullOrEmpty(away)) return false;
            if (finished)
            {
                Finish(date, home, away, mineHome);
                return false;
            }
            if (Same(date, home, away, mineHome) && !(Ended && opening))
            {
                if (string.IsNullOrEmpty(_date)) _date = date;
                return false;
            }
            _date = date;
            _home = home;
            _away = away;
            _mineHome = mineHome;
            Ended = false;
            ++Serial;
            Key = (date ?? "") + "|" + home + "|" + away + (mineHome ? "|H|" : "|A|") +
                Serial.ToString(CultureInfo.InvariantCulture);
            return true;
        }
    }
}
