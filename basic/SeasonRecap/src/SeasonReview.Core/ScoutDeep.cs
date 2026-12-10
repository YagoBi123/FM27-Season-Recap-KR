using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace SeasonReview
{
    /// <summary>
    /// v5.20 "AI 영입 추천" (path ②): on request only, a deeper read of FM's own player-search result (the 선수 데이터베이스
    /// screen's list, in FM's order): up to <see cref="Max"/> players with the same visible values as the scouting pool.
    /// FM does the searching over its whole database; Yagobi only reads the rows FM already found. Never during a match
    /// (the read waits like every other one), with its own time limit. Hidden values are never read (same spec as the pool).
    /// </summary>
    internal static class ScoutDeep
    {
        public const int Max = 300, Default = 250;
        /// <summary>Seconds a deep read may take before it is dropped (the dashboard then shows "시간 초과").</summary>
        public const int TimeoutSeconds = 45;

        private static readonly object Gate = new();
        private static int _want;            // > 0: a read is asked for, with this many rows
        private static string _state = "idle"; // idle | wait | reading | done | fail
        private static string _why;          // fail reason (timeout, empty, error)
        private static DateTime _askedAt, _startedAt, _doneAt;
        private static string _players = "[]";
        private static int _total, _read, _size;
        private static string _gameDate;

        private static readonly JsonSerializerOptions Options = new() { IncludeFields = true, DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull, Encoder = System.Text.Encodings.Web.JavaScriptEncoder.Create(System.Text.Unicode.UnicodeRanges.All) };

        /// <summary>The dashboard asks for a read of the first n rows (clamped 20..Max).</summary>
        public static void Request(int n)
        {
            lock (Gate)
            {
                _want = Math.Max(20, Math.Min(Max, n <= 0 ? Default : n));
                _state = "wait"; _why = null; _askedAt = DateTime.UtcNow;
            }
        }

        /// <summary>Rows wanted by a pending request, or 0. Requests older than 10 minutes lapse.</summary>
        public static int Wanted
        {
            get
            {
                lock (Gate)
                {
                    if (_want > 0 && DateTime.UtcNow - _askedAt > TimeSpan.FromMinutes(10)) { _want = 0; _state = "fail"; _why = "stale"; }
                    return _want;
                }
            }
        }

        public static void Started(int n) { lock (Gate) { _size = n; _want = 0; _state = "reading"; _startedAt = DateTime.UtcNow; } }

        /// <summary>True when a running deep read is over its time limit.</summary>
        public static bool Overdue { get { lock (Gate) return _state == "reading" && DateTime.UtcNow - _startedAt > TimeSpan.FromSeconds(TimeoutSeconds); } }

        public static void Fail(string why) { lock (Gate) { _want = 0; _state = "fail"; _why = why; _doneAt = DateTime.UtcNow; } }

        public static void Publish(List<LiveSnapshot.ScoutFull> players, int total, string gameDate)
        {
            string json = JsonSerializer.Serialize(players ?? new List<LiveSnapshot.ScoutFull>(), Options);
            lock (Gate)
            {
                _players = json; _read = players?.Count ?? 0; _total = total; _gameDate = gameDate;
                _state = _read > 0 ? "done" : "fail"; _why = _read > 0 ? null : "empty"; _doneAt = DateTime.UtcNow;
            }
        }

        /// <summary>The state and the last good list, for GET /api/scout/deep.</summary>
        public static string Json => Status(true);

        /// <summary>rc-poll-v1: the state only (no "players"), for the page's status polls (GET ?lite=1) while a read runs;
        /// the page then fetches the list once when "at" is new. Same fields otherwise, so an older page is unaffected.</summary>
        public static string Status(bool withList)
        {
            lock (Gate)
            {
                long at = _doneAt == default ? 0 : (long)(_doneAt - DateTime.UnixEpoch).TotalMilliseconds;
                double secs = _state == "reading" ? (DateTime.UtcNow - _startedAt).TotalSeconds : 0;
                return "{\"state\":\"" + _state + "\",\"why\":" + (_why == null ? "null" : "\"" + _why + "\"")
                    + ",\"at\":" + at + ",\"size\":" + _size + ",\"read\":" + _read + ",\"total\":" + _total
                    + ",\"secs\":" + Math.Round(secs, 1).ToString(System.Globalization.CultureInfo.InvariantCulture)
                    + ",\"limit\":" + TimeoutSeconds + ",\"date\":" + JsonSerializer.Serialize(_gameDate)
                    + (withList ? ",\"players\":" + _players : "") + "}";
            }
        }
    }
}
