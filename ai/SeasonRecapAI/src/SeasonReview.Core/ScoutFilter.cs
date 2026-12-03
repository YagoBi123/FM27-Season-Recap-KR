using System;

namespace SeasonReview
{
    /// <summary>
    /// v5.20 AI 영입 추천, path ① (실험 기능, 기본 꺼짐): put the 비서's conditions into FM's own 선수 검색 screen, the
    /// same as clicking the filters there, so FM searches its whole database and path ② reads the result.
    /// Not wired to the game yet: FM 27's search-filter events are learned on the PC first (UiSpy, uispy.flag),
    /// and nothing is sent until they are known. Every send will have its own time limit (<see cref="TimeoutSeconds"/>);
    /// when FM does not answer in time the request is dropped and the page falls back to the guide (path ②).
    /// </summary>
    internal static class ScoutFilter
    {
        public const int TimeoutSeconds = 8;
        /// <summary>True once the filter events are known for this FM version (set by the writer after the PC check).</summary>
        public static bool Ready;

        private static readonly object Gate = new();
        private static string _status = "{\"state\":\"idle\",\"ready\":false}";

        public static string Status { get { lock (Gate) return _status; } }

        /// <summary>The dashboard asks; the body says whether the experimental setting is on ({"experimental":true,...}).</summary>
        public static string Queue(string body)
        {
            bool on = body != null && body.Replace(" ", "").Contains("\"experimental\":true", StringComparison.Ordinal);
            string state = !on ? "off" : !Ready ? "notready" : "queued";
            lock (Gate)
                _status = "{\"state\":\"" + state + "\",\"ready\":" + (Ready ? "true" : "false") + ",\"limit\":" + TimeoutSeconds
                    + ",\"at\":" + DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() + "}";
            return Status;
        }
    }
}
