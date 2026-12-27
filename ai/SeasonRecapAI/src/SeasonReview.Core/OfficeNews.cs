using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>
    /// office-v1: which kinds of news arrived between two steps of 조건부 진행, from the inbox JSON InboxRead publishes.
    /// Only messages that were not there before count. A list that could not be read is null, never "nothing new".
    /// </summary>
    internal static class OfficeNews
    {
        internal static HashSet<string> Ids(string json) => Items(json, out _) is List<JsonElement> l ? new HashSet<string>(l.Select(i => S(i, "id")).Where(i => i != null), StringComparer.Ordinal) : null;

        internal static long At(string json) { try { using var d = JsonDocument.Parse(json); return d.RootElement.TryGetProperty("at", out var v) && v.TryGetInt64(out long n) ? n : 0; } catch (Exception) { return 0; } }

        internal static Dictionary<string, bool> Kinds(string json, HashSet<string> known, out string text)
        {
            text = null; if (known == null) return null;
            var items = Items(json, out _); if (items == null) return null;
            var r = FmControl.StopKinds.ToDictionary(k => k, _ => false, StringComparer.Ordinal);
            foreach (var i in items)
            {
                string id = S(i, "id"); if (id == null || known.Contains(id)) continue;
                string title = S(i, "title") ?? "", all = (title + " " + S(i, "tag") + " " + S(i, "task")).ToLowerInvariant(), why = S(i, "why");
                var hit = new List<string>();
                if (why == "부상" || Has(all, "부상", "injur")) hit.Add("injury");
                if (Has(all, "관심 선수", "관심 목록", "최종 후보", "영입 후보", "shortlist", "transfer target")) hit.Add("target");
                if (Has(all, "스카우트", "스카우팅", "scout")) hit.Add("scout");
                if (why == "이적 제안" || Has(all, "이적 제안", "임대 제안", "입찰", "offer", " bid")) hit.Add("offer");
                // Anything FM or the inbox rules say needs the manager is an agenda item, whatever its subject.
                if (T(i, "respond") && !T(i, "responded") || T(i, "stop")) hit.Add("ask");
                foreach (var k in hit) r[k] = true;
                if (hit.Count > 0 && text == null && title.Length > 0) text = title.Length > 60 ? title.Substring(0, 60) + "…" : title;
            }
            return r;
        }

        private static List<JsonElement> Items(string json, out string state)
        {
            state = null;
            try
            {
                using var d = JsonDocument.Parse(json); state = S(d.RootElement, "state");
                return state == "ok" && d.RootElement.TryGetProperty("items", out var l) && l.ValueKind == JsonValueKind.Array ? l.EnumerateArray().Select(x => x.Clone()).ToList() : null;
            }
            catch (Exception) { return null; }
        }
        private static bool Has(string s, params string[] words) => words.Any(s.Contains);
        private static string S(JsonElement e, string k) => e.TryGetProperty(k, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;
        private static bool T(JsonElement e, string k) => e.TryGetProperty(k, out var v) && v.ValueKind == JsonValueKind.True;
    }
}
