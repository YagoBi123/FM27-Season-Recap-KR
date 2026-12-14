using System;
using System.Collections.Generic;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace SeasonReview
{
    // Missing numbers are unknown. A recorded zero (including zero xG) is meaningful.
    internal sealed class FjData
    {
        public string Mid { get; init; }
        public int T { get; init; } = -1;
        public string Who { get; init; }
        public string Ast { get; init; }
        public IReadOnlyList<string> Tags { get; init; }
        public League Lg { get; init; }
        public Season Sea { get; init; }
        public Career Car { get; init; }
        public string Race { get; init; }
        public Assist AstLine { get; init; }
        public string Ms { get; init; }
        public Today Tdy { get; init; }

        // scorer2: decode the six optional fields independently. A bad extra must not
        // discard an otherwise valid goal, and a real zero is not a missing value.
        [JsonIgnore] public int[] Form { get; private set; }
        [JsonIgnore] public string Kind { get; private set; }
        [JsonIgnore] public int? VsOpp { get; private set; }
        [JsonIgnore] public int? Streak { get; private set; }
        [JsonIgnore] public string NextMs { get; private set; }
        [JsonIgnore] public string FaceKey { get; private set; }

        internal static FjData Parse(JsonElement root, JsonSerializerOptions json)
        {
            if (root.ValueKind != JsonValueKind.Object) return null;
            var d = root.Deserialize<FjData>(json);
            if (d == null) return null;

            // The existing HTTP envelope reserves kind="fj". A stand-alone scorer
            // object can use kind directly. Never show the routing tag as a goal type.
            string kind = Text(root.TryGetProperty("goalKind", out _) ? "goalKind" : "kind", 8);
            d.Kind = kind is "헤더" or "PK" or "프리킥" or "중거리" or "왼발" or "오른발" or "리바운드" ? kind : null;
            d.Form = Goals();
            d.VsOpp = Count("vsOpp", 0);
            d.Streak = Count("streak", 2);
            d.NextMs = Text("nextMs", 16);
            d.FaceKey = Text("faceKey", 128);
            return d;

            int? Count(string name, int min) =>
                root.TryGetProperty(name, out var n) && n.ValueKind == JsonValueKind.Number &&
                n.TryGetInt32(out int v) && v >= min ? v : null;

            string Text(string name, int max)
            {
                if (!root.TryGetProperty(name, out var item) || item.ValueKind != JsonValueKind.String) return null;
                string s;
                try { s = item.GetString(); }
                catch (InvalidOperationException) { return null; } // unpaired escaped surrogate
                if (string.IsNullOrWhiteSpace(s)) return null;
                foreach (char c in s) if (char.IsControl(c) || c == '<' || c == '>') return null;
                s = s.Trim();
                return s.Length <= max ? s : null;
            }

            int[] Goals()
            {
                if (!root.TryGetProperty("form", out var a) || a.ValueKind != JsonValueKind.Array ||
                    a.GetArrayLength() is < 1 or > 5) return null;
                var v = new int[a.GetArrayLength()];
                int i = 0;
                foreach (var g in a.EnumerateArray())
                {
                    // Dropping a single invalid entry would shift every later match.
                    if (g.ValueKind != JsonValueKind.Number || !g.TryGetInt32(out int n) || n < 0) return null;
                    v[i++] = n;
                }
                return v;
            }
        }

        internal sealed class League
        {
            public int? N { get; init; }
            public int? Rk { get; init; }
            public bool? Tie { get; init; }
        }
        internal sealed class Season
        {
            public int? G { get; init; }
            public int? Apps { get; init; }
        }
        internal sealed class Career
        {
            public int? G { get; init; }
            public int? Rk { get; init; }
        }
        internal sealed class Assist
        {
            public int? Tdy { get; init; }
            public int? Lg { get; init; }
            public int? Rk { get; init; }
        }
        internal sealed class Today
        {
            public int? G { get; init; }
            public double? Xg { get; init; }
            public int? Sh { get; init; }
            public double? R { get; init; }
        }
    }

    /// <summary>Separate from the ordinary v1 push mailbox. The HTTP thread only sees JSON and managed data.</summary>
    internal static class InFmFjStore
    {
        private static readonly object Gate = new();
        private static readonly JsonSerializerOptions Json = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };
        private static readonly List<(DateTime At, FjData Data)> Recent = new(3);
        private static readonly TimeSpan Life = TimeSpan.FromMinutes(25);
        private static bool _enabled;
        private static string _fixture;

        // Called from SetState on the main thread. Keep the HTTP path independent of match/UI APIs.
        internal static void Configure(bool enabled, string fixture)
        {
            lock (Gate)
            {
                _enabled = enabled;
                _fixture = fixture;
                if (!enabled || (fixture != null && Recent.Count > 0 && Recent[0].Data.Mid != fixture)) Recent.Clear();
                else Expire(DateTime.UtcNow);
            }
        }

        private static void Expire(DateTime now)
        {
            while (Recent.Count > 0 && now - Recent[0].At >= Life) Recent.RemoveAt(0);
        }

        // Return true even for an invalid fj envelope so it never replaces an unrelated notification.
        internal static bool Consume(string body)
        {
            if (body == null || !body.Contains("\"fj\"", StringComparison.Ordinal)) return false;
            FjData d;
            try
            {
                using var doc = JsonDocument.Parse(body);
                var root = doc.RootElement;
                if (root.ValueKind != JsonValueKind.Object || !root.TryGetProperty("kind", out var kind) ||
                    kind.ValueKind != JsonValueKind.String || kind.GetString() != "fj") return false;
                d = FjData.Parse(root, Json);
            }
            catch (JsonException) { return true; }
            if (d == null || string.IsNullOrWhiteSpace(d.Mid) || d.Mid.Length > 512 ||
                string.IsNullOrWhiteSpace(d.Who) || d.Who.Length > 128 || d.T < 0 || d.T > 180) return true;
            foreach (char ch in d.Who) if (char.IsControl(ch)) return true;
            lock (Gate)
            {
                if (!_enabled || (_fixture != null && _fixture != d.Mid)) return true;
                var now = DateTime.UtcNow;
                Expire(now);
                if (Recent.Count > 0 && Recent[0].Data.Mid != d.Mid) Recent.Clear();
                foreach (var e in Recent)
                    if (e.Data.T == d.T && Equal(e.Data.Who, d.Who)) return true;
                if (Recent.Count == 3) Recent.RemoveAt(0);
                Recent.Add((now, d));
            }
            static string N(int? n) => n?.ToString() ?? "-";
            try { LiveHub.Trace?.Invoke($"[fjfeed] got {d.Who} {d.T}′ lg {N(d.Lg?.N)}/{N(d.Lg?.Rk)} sea {N(d.Sea?.G)}"); }
            catch (Exception) { } // a logging failure must not change the HTTP response
            return true;
        }

        // goal-fj-v2 (Fable FIX-1): only an item that arrived after the goal was first seen, so a later goal never borrows the
        // previous scorer's item.
        internal static FjData LatestFor(string mid, DateTime sinceUtc)
        {
            lock (Gate) {
                Expire(DateTime.UtcNow);
                if (Recent.Count == 0) return null;
                var last = Recent[Recent.Count - 1];
                return last.Data.Mid == mid && last.At >= sinceUtc ? last.Data : null;
            }
        }

        internal static FjData LatestFor(string mid)
        {
            lock (Gate) {
                Expire(DateTime.UtcNow);
                if (Recent.Count == 0) return null;
                var data = Recent[Recent.Count - 1].Data;
                return data.Mid == mid ? data : null;
            }
        }

        private static bool Equal(string a, string b) => string.Equals(a.Trim(), b.Trim(), StringComparison.OrdinalIgnoreCase);
        private static string Last(string s) { s = s.Trim(); return s.Substring(s.LastIndexOf(' ') + 1); }

        internal static bool TryGet(string who, int minute, out FjData d)
        {
            d = null;
            if (string.IsNullOrWhiteSpace(who) || minute < 0 || minute > 180) return false;
            string last = Last(who);
            lock (Gate)
            {
                Expire(DateTime.UtcNow);
                int best = int.MaxValue;
                // Prefer the full name, then the nearest minute, then the newest item.
                for (int i = Recent.Count - 1; i >= 0; i--)
                {
                    var candidate = Recent[i].Data;
                    int gap = Math.Abs(candidate.T - minute);
                    if (gap > 2 || !Equal(last, Last(candidate.Who))) continue;
                    int score = gap + (Equal(who, candidate.Who) ? 0 : 3);
                    if (score < best) { d = candidate; best = score; }
                }
                return d != null;
            }
        }
    }
}
