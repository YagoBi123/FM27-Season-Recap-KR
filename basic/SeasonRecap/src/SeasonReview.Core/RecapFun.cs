using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    /// <summary>mvp-line-v1 (jacob 12-27 "포지션마다 보여주는걸 다르게"): the four numbers under the season MVP's name, by his position. The twin of mvpLine in
    /// live/app.js, keep the two in step: a number that is 0 or not known gives its place to the next one above 0.</summary>
    internal static class MvpLine
    {
        /// <summary>The short place of the cards (ST, CAM, CB …) from FM's slot name ("DCL", "AML") or its list of places ("D (C), DM").</summary>
        internal static string Spot(PlayerSeason p)
        {
            foreach (string s in new[] { p?.Position, p?.BestPosition })
            {
                var m = Regex.Match((s ?? "").Trim(), @"^(GK|DM|AM|WB|ST|D|M)\s*\(?([LRC])?");
                if (!m.Success) continue;
                string side = m.Groups[2].Value;
                return m.Groups[1].Value switch
                {
                    "GK" => "GK", "ST" => "ST", "DM" => "CDM", "D" or "WB" => side == "L" ? "LB" : side == "R" ? "RB" : "CB",
                    "M" => side == "L" ? "LM" : side == "R" ? "RM" : "CM", _ => side == "L" ? "LW" : side == "R" ? "RW" : "CAM"
                };
            }
            return p?.PositionLine switch { 0 => "GK", 1 => "CB", 2 => "CDM", 3 => "CM", 4 => "CAM", 5 => "ST", _ => "" };
        }
        internal static string Kind(PlayerSeason p) { string s = Spot(p); return s == "GK" ? "gk" : s.EndsWith("B", StringComparison.Ordinal) ? "df" : s.EndsWith("M", StringComparison.Ordinal) ? "mf" : "fw"; }

        /// <summary>FM's own season figures of our squad (LiveHub.StatsFor), by player. Empty when there are none, or they are another club's.</summary>
        internal static Dictionary<PlayerSeason, Dictionary<string, double>> Stats(string json, string club, IEnumerable<PlayerSeason> squad)
        {
            var all = new Dictionary<PlayerSeason, Dictionary<string, double>>();
            if (json == null) return all;
            try
            {
                using var doc = JsonDocument.Parse(json); var root = doc.RootElement; var men = squad.Where(p => p?.Name != null).ToArray();
                if (root.ValueKind != JsonValueKind.Object || root.TryGetProperty("club", out var c) && c.ValueKind == JsonValueKind.String && !string.Equals(c.GetString(), club, StringComparison.OrdinalIgnoreCase)) return all;
                if (!root.TryGetProperty("players", out var list) || list.ValueKind != JsonValueKind.Array) return all;
                foreach (var row in list.EnumerateArray())
                {
                    if (row.ValueKind != JsonValueKind.Object || !row.TryGetProperty("s", out var s) || s.ValueKind != JsonValueKind.Object) continue;
                    string name = row.TryGetProperty("name", out var n) && n.ValueKind == JsonValueKind.String ? n.GetString() : null;
                    long? id = row.TryGetProperty("id", out var i) && i.ValueKind == JsonValueKind.Number && i.TryGetInt64(out long l) ? l : null;
                    var hits = men.Where(p => id.HasValue && p.PersonId.HasValue ? p.PersonId.Value == id.Value : p.Name == name).Take(2).ToArray();
                    if (hits.Length != 1 || all.ContainsKey(hits[0])) continue;
                    var values = new Dictionary<string, double>(StringComparer.Ordinal);
                    foreach (var f in s.EnumerateObject()) if (f.Value.ValueKind == JsonValueKind.Number && f.Value.TryGetDouble(out double v) && double.IsFinite(v)) values[f.Name] = v;
                    all[hits[0]] = values;
                }
            }
            catch (Exception e) when (e is JsonException or InvalidOperationException) { all.Clear(); }
            return all;
        }

        internal static double Of(PlayerSeason p, IReadOnlyDictionary<string, double> stats, string key) => p == null ? 0 : key switch
        {
            "apps" => p.Appearances, "goals" => p.Goals, "assists" => p.Assists, "rating" => p.AverageRating is > 0 and <= 10 ? p.AverageRating : 0,
            _ => stats != null && stats.TryGetValue(key, out double v) ? v : 0
        };
        internal static string Label(string key) => key switch
        {
            "apps" => "경기", "goals" => "골", "assists" => "도움", "rating" => "평점", "sv" => "선방", "cs" => "무실점", "tkc" => "태클", "int" => "가로채기", "cc" => "기회 창출", "kp" => "키패스", _ => ""
        };

        internal static List<(string Value, string Label, string Key)> Of(PlayerSeason p, IReadOnlyDictionary<string, double> stats)
        {
            var keys = Kind(p) switch
            {
                "gk" => new[] { "apps", "sv", "cs", "rating" }, "df" => new[] { "apps", "tkc", "int", "rating" },
                "mf" => new[] { "apps", "assists", "cc", "rating" }, _ => new[] { "apps", "goals", "assists", "rating" }
            };
            for (int i = 0; i < keys.Length; i++)
                if (Of(p, stats, keys[i]) <= 0)
                    keys[i] = (keys[i] == "cc" ? new[] { "kp" } : Array.Empty<string>()).Concat(new[] { "goals", "assists", "kp", "tkc", "int" }).FirstOrDefault(k => Of(p, stats, k) > 0 && Array.IndexOf(keys, k) < 0);
            return keys.Where(k => k != null).Select(k => (Of(p, stats, k).ToString(k == "rating" ? "0.00" : "N0", CultureInfo.InvariantCulture), Label(k), k)).ToList();
        }
    }

    /// <summary>season-fun-v1 (jacob 12-27 "네 가지 다 만들기"): what only the page knows of the four playful things of the finished season, sent in short
    /// (POST /api/recap/fun, app.js funTick): the film of the MVP with its 2D goals, the goals two men made together, cards moved in the tier table, the
    /// manager's earlier scores. Any thread, System only; the newest post replaces the last. Nothing posted = each part with what FM itself knows.</summary>
    internal static class RecapFun
    {
        internal const int MaxBodyBytes = 64 * 1024;
        internal sealed class Pair { internal string A = "", B = ""; internal int N, ByA, ByB; }
        internal sealed class Past { internal string Season = "", Place = ""; internal int Score; }
        internal sealed class Book
        {
            internal string Club, Season, Manager; internal bool Seen; internal RecapFilm Film; internal RecapStory Story;
            internal Pair[] Pairs = Array.Empty<Pair>(); internal Past[] Seasons = Array.Empty<Past>(); internal Dictionary<string, char> Moved = new(StringComparer.Ordinal);
        }

        private static volatile Book _book;
        internal static Book For(string club, string season) => _book is { } b && string.Equals(b.Club, club, StringComparison.OrdinalIgnoreCase) && (b.Season ?? "") == (season ?? "") ? b : null;

        private static long _shownAt;
        /// <summary>FM's own recap window has just opened by itself, so the page keeps its season's-end window to itself.</summary>
        public static void Shown() => System.Threading.Interlocked.Exchange(ref _shownAt, System.DateTime.UtcNow.Ticks);
        /// <summary>What the page asks before its window: does FM open the recap by itself, and how many seconds ago did it (-1 = not yet)?</summary>
        public static string WindowJson(bool auto)
        {
            long at = System.Threading.Interlocked.Read(ref _shownAt);
            long ago = at == 0 ? -1 : System.Math.Max(0, (System.DateTime.UtcNow.Ticks - at) / System.TimeSpan.TicksPerSecond);
            return "{\"auto\":" + (auto ? "true" : "false") + ",\"shown\":" + ago.ToString(System.Globalization.CultureInfo.InvariantCulture) + "}";
        }

        /// <summary>Another save was opened: two managers can have the same club and season.</summary>
        internal static void Forget() { _book = null; System.Threading.Interlocked.Exchange(ref _shownAt, 0); }

        internal static bool Receive(string body)
        {
            try
            {
                using var doc = JsonDocument.Parse(body, new JsonDocumentOptions { MaxDepth = 10 }); var root = doc.RootElement;
                if (root.ValueKind != JsonValueKind.Object || Text(root, "club", 80) is not { Length: > 0 } club) return false;
                var book = new Book { Club = club, Season = Text(root, "season", 20) ?? "", Manager = Text(root, "mgr", 60), Seen = Number(root, "seen") == 1 };
                if (root.TryGetProperty("pairs", out var pairs) && pairs.ValueKind == JsonValueKind.Array)
                    book.Pairs = pairs.EnumerateArray().Where(q => q.ValueKind == JsonValueKind.Object).Take(12).Select(q => new Pair { A = Text(q, "a", 80) ?? "", B = Text(q, "b", 80) ?? "",
                        N = Whole(q, "n", 200), ByA = Whole(q, "x", 200), ByB = Whole(q, "y", 200) }).Where(q => q.N > 0 && q.A.Length > 0 && q.B.Length > 0).ToArray();
                if (root.TryGetProperty("past", out var past) && past.ValueKind == JsonValueKind.Array)
                    book.Seasons = past.EnumerateArray().Where(q => q.ValueKind == JsonValueKind.Object).Take(12).Select(q => new Past { Season = Text(q, "s", 12) ?? "", Place = Text(q, "p", 8) ?? "", Score = Whole(q, "t", 100) }).ToArray();
                if (root.TryGetProperty("moved", out var moved) && moved.ValueKind == JsonValueKind.Object)
                    foreach (var q in moved.EnumerateObject().Take(80)) if (q.Value.ValueKind == JsonValueKind.String && q.Value.GetString() is { Length: 1 } to && "SABC".Contains(to[0]) && q.Name.Length <= 80) book.Moved[q.Name] = to[0];
                if (root.TryGetProperty("film", out var film) && film.ValueKind == JsonValueKind.Object) book.Film = RecapFilm.Read(film);
                if (root.TryGetProperty("story", out var story) && story.ValueKind == JsonValueKind.Object) book.Story = RecapStory.Read(story);   // season-story-v1
                _book = book; return true;
            }
            catch (Exception e) when (e is JsonException or InvalidOperationException or FormatException or OverflowException) { return false; }
        }

        internal static string Text(JsonElement at, string name, int most) => at.ValueKind == JsonValueKind.Object && at.TryGetProperty(name, out var v) ? Text(v, most) : null;
        internal static string Text(JsonElement v, int most) => v.ValueKind == JsonValueKind.String && v.GetString() is { } s ? s.Length > most ? s.Substring(0, most) : s : null;
        internal static double? Number(JsonElement at, string name) => at.TryGetProperty(name, out var v) ? Number(v) : null;
        internal static double? Number(JsonElement v) => v.ValueKind == JsonValueKind.Number && v.TryGetDouble(out double n) && double.IsFinite(n) ? n : null;
        private static int Whole(JsonElement at, string name, int most) => (int)Math.Clamp(Number(at, name) ?? 0, 0, most);
    }
}
