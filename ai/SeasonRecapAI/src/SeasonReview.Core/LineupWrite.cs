using System;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    /// <summary>
    /// 패치 ③ C1 (lu-auto-v1, 실험 기능 · 기본 꺼짐): the page asks to load one of FM's own saved line-ups
    /// (전술 → 빠른 선발 ▼ → 팀 라인업 관리, the n-th entry). Only the queue and the state live here (any thread);
    /// LineupLoader does the work on the game's main thread. Nothing happens unless the page armed it.
    /// </summary>
    internal static class LineupWrite
    {
        private static readonly object Gate = new();
        private static bool _armed;
        private static int _pending = -1;
        private static string _why = "";
        private static DateTime _askedAt = DateTime.MinValue;
        private static string _last = "{\"state\":\"idle\"}";

        /// <summary>Learned from FM itself: the person loaded a line-up by hand this session.</summary>
        public static bool Learned;
        public static int LearnedIndex = -1;
        public static DateTime LearnedAt = DateTime.MinValue;

        public static bool Armed { get { lock (Gate) return _armed; } }

        public static string Arm(string body)
        {
            bool on = body != null && Regex.IsMatch(body, "\"on\"\\s*:\\s*true");
            lock (Gate) { _armed = on; if (!on) _pending = -1; }
            return Status;
        }

        public static string Queue(string body)
        {
            var m = Regex.Match(body ?? "", "\"index\"\\s*:\\s*(\\d{1,2})");
            if (!m.Success) return "{\"state\":\"bad\"}";
            int idx = int.Parse(m.Groups[1].Value);
            var w = Regex.Match(body ?? "", "\"why\"\\s*:\\s*\"([^\"]{0,60})\"");
            lock (Gate)
            {
                if (!_armed) return "{\"state\":\"off\"}";
                // one load at a time, and not twice in a row by a double click
                if ((DateTime.UtcNow - _askedAt).TotalSeconds < 4) return "{\"state\":\"ignored\"}";
                _askedAt = DateTime.UtcNow; _pending = idx; _why = w.Success ? w.Groups[1].Value : "";
                return "{\"state\":\"queued\"}";
            }
        }

        public static bool Take(out int index, out string why)
        {
            lock (Gate) { index = _pending; why = _why; _pending = -1; return index >= 0; }
        }

        public static void Done(string json) { lock (Gate) _last = json; }

        public static string Status
        {
            get
            {
                lock (Gate)
                    return "{\"armed\":" + (_armed ? "true" : "false") + ",\"learned\":" + (Learned ? "true" : "false") + ",\"lastIndex\":" + LearnedIndex
                        + ",\"learnedAt\":\"" + (Learned ? LearnedAt.ToString("o") : "") + "\",\"last\":" + _last + "}";
            }
        }
    }
}
