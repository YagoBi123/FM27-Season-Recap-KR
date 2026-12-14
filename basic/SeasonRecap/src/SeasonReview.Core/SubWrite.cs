using System;
using System.Collections.Generic;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>
    /// v5.18 Quick Sub: substitutions asked for on the dashboard, sent to the running match the way FM's own match
    /// tactics screen does it (making changes → swap → confirm). Only our own team, only while a match is live.
    /// </summary>
    internal static class SubWrite
    {
        public sealed class Pair { public string Out, In; public bool Swap; }
        public sealed class Order { public List<Pair> Pairs = new(); public bool DryRun, Watch; public string How; public DateTime At = DateTime.UtcNow; }

        /// <summary>v5.18.4: what the quiet look at our match tactic saw last: subs and substitution windows left, and the
        /// names in the bench slots (team-selection 11+), in the game's order.</summary>
        public sealed class Seen { public int? Subs, Stops; public List<string> Bench = new(); public DateTime At = DateTime.UtcNow; }
        private static Seen _seen;
        public static Seen Last { get { lock (Gate) return _seen; } set { lock (Gate) _seen = value; } }

        private static readonly object Gate = new();
        private static Order _pending;
        private static string _last = "{\"state\":\"idle\"}";

        public static bool HasPending { get { lock (Gate) return _pending != null; } }

        /// <summary>Body: {"subs":[{"out":"Miles Leaburn","in":"Jay Stansfield"}], "dry":false} (at most 10 pairs). v5.19 전술판: {"out":"A","in":"B","swap":true} swaps two men on the pitch (their places).</summary>
        public static string Queue(string body)
        {
            var order = new Order();
            try
            {
                using var doc = JsonDocument.Parse(body ?? "{}");
                var root = doc.RootElement;
                order.DryRun = root.TryGetProperty("dry", out var d) && d.ValueKind == JsonValueKind.True;
                // sub-how-v2 (PC 621): the default is now "nomake" (no "making changes" first: FM's tactics screen never opens,
                // the sub still goes in at the next stoppage). Probe values: "full" = 6.0.20 order · "noclose"; anything else = default.
                if (root.TryGetProperty("how", out var h) && h.ValueKind == JsonValueKind.String) { var hv = h.GetString(); order.How = hv == "full" || hv == "noclose" ? hv : null; }
                if (root.TryGetProperty("subs", out var subs) && subs.ValueKind == JsonValueKind.Array)
                    foreach (var e in subs.EnumerateArray())
                    {
                        string o = e.TryGetProperty("out", out var a) ? a.GetString() : null;
                        string i = e.TryGetProperty("in", out var b) ? b.GetString() : null;
                        bool sw = e.TryGetProperty("swap", out var w) && w.ValueKind == JsonValueKind.True;
                        if (!string.IsNullOrWhiteSpace(o) && !string.IsNullOrWhiteSpace(i) && order.Pairs.Count < 10)
                            order.Pairs.Add(new Pair { Out = o.Trim(), In = i.Trim(), Swap = sw });
                    }
            }
            catch (Exception) { return "{\"ok\":false,\"error\":\"bad body\"}"; }
            if (order.Pairs.Count == 0 && !order.DryRun) return "{\"ok\":false,\"error\":\"nothing to do\"}";
            lock (Gate)
            {
                _pending = order; _last = "{\"state\":\"queued\",\"count\":" + order.Pairs.Count + "}";
                if (!order.DryRun) foreach (var pr in order.Pairs) if (!pr.Swap) { _sent.RemoveAll(x => x.Out == pr.Out); _sent.Add((pr.Out, pr.In, DateTime.UtcNow)); if (_sent.Count > 20) _sent.RemoveAt(0); }
            }
            return "{\"ok\":true,\"queued\":" + order.Pairs.Count + "}";
        }

        // sub-pair-v1 (PC kf53: two subs in the same minute showed as Gray → Vázquez / Stansfield → Roberts while we sent
        // Stansfield → Vázquez and Gray → Roberts): remember what we sent so boards pair by our order, not by guess.
        private static readonly List<(string Out, string In, DateTime At)> _sent = new();
        /// <summary>The man we sent on for <paramref name="outName"/> in the last 3 hours, or null.</summary>
        public static string SentIn(string outName)
        {
            if (string.IsNullOrEmpty(outName)) return null;
            lock (Gate)
                for (int i = _sent.Count - 1; i >= 0; i--)
                    if (_sent[i].Out == outName && (DateTime.UtcNow - _sent[i].At).TotalHours < 3) return _sent[i].In;
            return null;
        }

        public static Order Take() { lock (Gate) { var p = _pending; _pending = null; return p; } }

        public static void Done(string json) { lock (Gate) _last = json; }

        public static string Status { get { lock (Gate) return _last; } }

        public static string Json(string state, int ok, IEnumerable<string> lines, string extra = null)
        {
            var sb = new System.Text.StringBuilder("{\"state\":\"" + state + "\",\"ok\":" + ok + (extra ?? "") + ",\"lines\":[");
            bool first = true;
            foreach (var l in lines) { sb.Append(first ? "" : ",").Append('"').Append((l ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"")).Append('"'); first = false; }
            return sb.Append("]}").ToString();
        }
    }
}
