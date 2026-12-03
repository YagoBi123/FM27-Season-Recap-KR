using System;
using System.Collections.Generic;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>
    /// Match tactics tweaks (FM27 "전술 조정": 수비를 잠가라, 압박을 줄여라 …) asked for on the dashboard. Sent on the game's main
    /// thread as the same toggle event FM's own tweak buttons send. Only our team, only while our match is live.
    /// </summary>
    internal static class TweakWrite
    {
        public sealed class Item { public string Tweak; public bool Off; public string Player; }
        private static readonly object Gate = new();
        private static List<Item> _pending;
        private static string _last = "{\"state\":\"idle\"}";

        /// <summary>Body: {"tweaks":[{"tweak":"LockItDown"},{"tweak":"EaseOff","player":"Tyler Bindon"},{"tweak":"LockItDown","off":true}]}</summary>
        public static string Queue(string body)
        {
            try
            {
                var list = new List<Item>();
                using var doc = JsonDocument.Parse(body ?? "{}");
                if (doc.RootElement.TryGetProperty("tweaks", out var arr) && arr.ValueKind == JsonValueKind.Array)
                    foreach (var t in arr.EnumerateArray())
                    {
                        string id = t.TryGetProperty("tweak", out var a) ? a.GetString() : null;
                        if (string.IsNullOrEmpty(id) || id.Length > 40) continue;
                        list.Add(new Item { Tweak = id, Off = t.TryGetProperty("off", out var o) && o.ValueKind == JsonValueKind.True, Player = t.TryGetProperty("player", out var p) ? p.GetString() : null });
                        if (list.Count >= 8) break;
                    }
                if (list.Count == 0) return "{\"ok\":false,\"error\":\"no tweaks\"}";
                lock (Gate) { _pending = list; _last = "{\"state\":\"queued\"}"; }
                return "{\"ok\":true,\"queued\":" + list.Count + "}";
            }
            catch (Exception) { return "{\"ok\":false,\"error\":\"bad body\"}"; }
        }
        public static List<Item> Take() { lock (Gate) { var p = _pending; _pending = null; return p; } }
        public static void Done(string json) { lock (Gate) _last = json; }
        public static string Status { get { lock (Gate) return _last; } }
    }
}
