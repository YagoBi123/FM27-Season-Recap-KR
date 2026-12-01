using System;
using System.Collections.Generic;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>
    /// v5.15: individual-training changes Yagobi asks the game for. The dashboard posts the orders; the next read sends
    /// each one the way the game's own focus dropdown does, then the read after that shows whether the game took it.
    /// </summary>
    internal static class TrainingWrite
    {
        public sealed class Order { public string Player; public string Focus; public bool Ask; } // Ask: also for a coach-run player (FM asks the manager itself)

        private static readonly object Gate = new();
        private static List<Order> _pending;
        private static string _last = "{\"state\":\"idle\"}";

        public static bool HasPending { get { lock (Gate) return _pending != null && _pending.Count > 0; } }

        /// <summary>Body: [{"player":"Brad Mayo","focus":"신속함"}, …] (at most 40).</summary>
        public static string Queue(string body)
        {
            var list = new List<Order>();
            try
            {
                using var doc = JsonDocument.Parse(body ?? "[]");
                foreach (var e in doc.RootElement.EnumerateArray())
                {
                    string p = e.TryGetProperty("player", out var a) ? a.GetString() : null;
                    string f = e.TryGetProperty("focus", out var b) ? b.GetString() : null;
                    if (!string.IsNullOrWhiteSpace(p) && !string.IsNullOrWhiteSpace(f) && list.Count < 40) list.Add(new Order { Player = p.Trim(), Focus = f.Trim(), Ask = e.TryGetProperty("ask", out var c) && c.ValueKind == System.Text.Json.JsonValueKind.True });
                }
            }
            catch (Exception) { return "{\"ok\":false,\"error\":\"bad body\"}"; }
            if (list.Count == 0) return "{\"ok\":false,\"error\":\"nothing to do\"}";
            lock (Gate) { _pending = list; _last = "{\"state\":\"queued\",\"count\":" + list.Count + "}"; }
            return "{\"ok\":true,\"queued\":" + list.Count + "}";
        }

        public static List<Order> Take() { lock (Gate) { var p = _pending; _pending = null; return p; } }

        public static void Done(string json) { lock (Gate) _last = json; }

        public static string Status { get { lock (Gate) return _last; } }

        /// <summary>Only once a club has been read (the orders name players of the manager's own squads).</summary>
        public static bool Allowed(string club) => !string.IsNullOrWhiteSpace(club);
    }
}
