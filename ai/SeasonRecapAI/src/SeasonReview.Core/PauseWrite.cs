using System;

namespace SeasonReview
{
    /// <summary>
    /// Space on the dashboard during a live match: one play/pause toggle, sent on the game's main thread as the same
    /// event FM's own pause button sends. Nothing else is touched.
    /// </summary>
    internal static class PauseWrite
    {
        private static readonly object Gate = new();
        private static DateTime _askedAt = DateTime.MinValue;
        private static bool _pending;
        private static string _last = "{\"state\":\"idle\"}";

        public static string Queue()
        {
            lock (Gate)
            {
                // A held key or a double tap must not toggle twice.
                if ((DateTime.UtcNow - _askedAt).TotalMilliseconds < 350) return "{\"state\":\"ignored\"}";
                _askedAt = DateTime.UtcNow; _pending = true; return "{\"state\":\"queued\"}";
            }
        }
        public static bool Take() { lock (Gate) { var p = _pending; _pending = false; return p; } }
        public static void Done(string json) { lock (Gate) _last = json; }
        public static string Status { get { lock (Gate) return _last; } }
    }
}
