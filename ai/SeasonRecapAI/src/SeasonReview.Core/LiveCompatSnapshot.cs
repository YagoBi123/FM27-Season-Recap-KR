using System;

namespace SeasonReview
{
    // Immutable wire fragments. The date hold can mature or expire without another
    // compatibility check, so evaluate only that predicate at request time.
    internal sealed class LiveCompatSnapshot
    {
        private static volatile LiveCompatSnapshot _current;
        private readonly string _field, _normal, _held;
        private readonly bool _always;
        private readonly DateTime? _game;
        private readonly DateTime _since;

        internal LiveCompatSnapshot(string field, bool always, string normal, string held,
            DateTime? game, DateTime since)
        {
            _field = field;
            _always = always;
            _normal = normal;
            _held = held;
            _game = game;
            _since = since;
        }

        internal void Publish() => _current = this;
        internal bool DateHeld(DateTime utc, DateTime? game) =>
            _held != null && (utc - _since).TotalSeconds >= 90 && game?.Date == _game;

        private bool IsHeld => _held != null && DateHeld(DateTime.UtcNow, LivePublished.GameDate);

        internal static string VersionField()
        {
            var s = _current;
            return s != null && (s._always || s.IsHeld) ? s._field : "";
        }

        internal static string Json()
        {
            var s = _current;
            return s == null ? "{}" : s.IsHeld ? s._held : s._normal;
        }
    }
}
