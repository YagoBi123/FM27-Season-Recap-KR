using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text.Json;

namespace SeasonReview
{
    // laliga-cast-v1: the broadcast graphics whose content the page decides (live/mod-bcast.js): the swing of the match, the live table tower, the
    // season line, today's duel, the promotion point and the shot skyline; also the season ratings for the line-up on the grass.
    // Any thread, System only. Nothing posted = Count 0 and nothing runs.
    internal static class CastStore
    {
        internal const int MaxBodyBytes = 1_200_000;
        private const int MaxWaiting = 3, KeepKeys = 40, MaxRows = 60;

        /// <summary>All graphics, in the order of the settings. "board" is the goal on the scoreboard: a look to choose instead of the big GOAL, so it is off at first.</summary>
        internal const string Kinds = "long,dir,ring,path,film,xi,board,flow,tower,race,duel,point,tag,tail,over,more,count,turn,after";
        internal const string First = "long,dir,path,film,xi,tower,race,duel,point,tail,over,more,count,turn,after";

        internal sealed class Row { internal string A = "", B = "", C = ""; internal double V, W; internal int On, Ink = -1; }

        internal sealed class Show
        {
            internal string Key, Kind, Title = "", Sub = "", Note = "", Tag = ""; internal int Us = -1, Them = -1, At = -1; internal double Mark = double.NaN;
            internal readonly List<Row> Rows = new(); internal long Until; internal bool Twice;
            internal readonly Dictionary<string, byte[]> Pictures = new();
        }

        private static readonly object Gate = new();
        private static readonly List<Show> Waiting = new();
        private static readonly Queue<string> Seen = new();
        private static volatile int _count;
        private static volatile Dictionary<string, double> _ratings, _games;

        internal static int Count => _count;
        /// <summary>Season average by the name FM's match row has. Null = the page sent none.</summary>
        internal static Dictionary<string, double> Ratings => _ratings;
        /// <summary>Matches this season of our men who have no average (0 = today is the first).</summary>
        internal static Dictionary<string, double> Games => _games;

        internal static bool Receive(string body)
        {
            try
            {
                using var doc = JsonDocument.Parse(body, new JsonDocumentOptions { MaxDepth = 6 });
                var root = doc.RootElement;
                if (root.ValueKind != JsonValueKind.Object) return false;
                if (root.TryGetProperty("rat", out var rat) && rat.ValueKind == JsonValueKind.Object)
                {
                    Dictionary<string, double> Read(JsonElement from, double least, double most)
                    {
                        var all = new Dictionary<string, double>(StringComparer.Ordinal);
                        foreach (var one in from.EnumerateObject()) if (all.Count < 90 && one.Name.Length <= 60 && one.Value.ValueKind == JsonValueKind.Number && one.Value.TryGetDouble(out double r) && r >= least && r <= most) all[one.Name] = r;
                        return all;
                    }
                    _games = root.TryGetProperty("app", out var app) && app.ValueKind == JsonValueKind.Object ? Read(app, 0, 99) : null;
                    _ratings = Read(rat, .1, 10);
                }
                return !root.TryGetProperty("show", out var show) || Add(Read(show));
            }
            catch (Exception) { return false; }
        }

        // What was shown last, for the 비서 and the chat to go on with (live/mod-bcast.js asks every few seconds).
        private static int _told; private static string _kind = ""; private static string[] _words = Array.Empty<string>();
        internal static void Told(string kind, params string[] words) { lock (Gate) { _told++; _kind = kind; _words = words; } }

        /// <summary>The answer to every post: taken or not, the graphics that are switched on, and the one shown last.</summary>
        internal static string Status(bool ok) { lock (Gate) return JsonSerializer.Serialize(new { ok, on = InFmCfg.GetStr("ui", "cast", First), n = _told, kind = _kind, w = _words }); }
        internal static bool IsOn(string kind) => Array.IndexOf(InFmCfg.GetStr("ui", "cast", First).Split(','), kind) >= 0;

        /// <summary>Another match: what waits for an older one goes. What the page sent for this one stays, also when it came before FM's pitch was looked at.</summary>
        internal static void Keep(string match) { lock (Gate) { Waiting.RemoveAll(s => s.Key.IndexOf(match, StringComparison.Ordinal) < 0); _count = Waiting.Count; } }
        internal static bool Has(string kind) { if (_count == 0) return false; lock (Gate) return Waiting.Exists(s => s.Kind == kind); }

        internal static void Clear() { lock (Gate) { Waiting.Clear(); _count = 0; } }

        /// <summary>The first one that fits what is on now; the others wait until their moment has passed.</summary>
        internal static Show Take(Predicate<Show> fits = null)
        {
            if (_count == 0) return null;
            lock (Gate)
            {
                long now = Environment.TickCount64;
                Waiting.RemoveAll(s => now > s.Until);
                int at = fits == null ? 0 : Waiting.FindIndex(fits);
                var first = at >= 0 && at < Waiting.Count ? Waiting[at] : null;
                if (first != null) Waiting.RemoveAt(at);
                _count = Waiting.Count;
                return first;
            }
        }

        /// <summary>A graphic that was pushed out right after it came waits for its moment once more.</summary>
        internal static void Again(Show show)
        {
            lock (Gate)
            {
                if (show.Twice || Waiting.Count >= MaxWaiting) return;
                show.Twice = true; show.Until = Math.Max(show.Until, Environment.TickCount64 + 30000);
                Waiting.Insert(0, show); _count = Waiting.Count;
            }
        }

        private static bool Add(Show show)
        {
            if (show == null || !IsOn(show.Kind)) return false;
            lock (Gate)
            {
                if (Seen.Contains(show.Key)) return true;   // two pages of ours may both decide: shown once
                if (Waiting.Count >= MaxWaiting) return false;
                Seen.Enqueue(show.Key); if (Seen.Count > KeepKeys) Seen.Dequeue();
                Waiting.Add(show); _count = Waiting.Count;
            }
            return true;
        }

        private static Show Read(JsonElement e)
        {
            if (e.ValueKind != JsonValueKind.Object) return null;
            var s = new Show { Key = Text(e, "key", 160), Kind = Text(e, "kind", 8), Title = Text(e, "title", 60), Sub = Text(e, "sub", 80), Note = Text(e, "note", 80), Tag = Text(e, "tag", 40),
                Us = Colour(e, "us"), Them = Colour(e, "them") };
            if (s.Key.Length == 0 || s.Kind is not ("flow" or "tower" or "race" or "duel" or "point")) return null;
            s.At = (int)Math.Clamp(Number(e, "at", -1), -1, 1000); s.Mark = Number(e, "mark", double.NaN);
            s.Until = Environment.TickCount64 + (long)(Math.Clamp(Number(e, "wait", 25), 1, 600) * 1000);
            if (e.TryGetProperty("rows", out var rows) && rows.ValueKind == JsonValueKind.Array)
                foreach (var r in rows.EnumerateArray())
                {
                    if (s.Rows.Count >= MaxRows || r.ValueKind != JsonValueKind.Object) break;
                    s.Rows.Add(new Row { A = Text(r, "a", 24), B = Text(r, "b", 24), C = Text(r, "c", 24), V = Number(r, "v", 0), W = Number(r, "w", 0), On = (int)Math.Clamp(Number(r, "on", 0), 0, 255), Ink = Colour(r, "ink") });
                }
            int least = s.Kind switch { "flow" => 6, "tower" => 3, "race" => 2, "duel" => 3, _ => 0 };
            if (s.Rows.Count < least || s.Kind == "point" && s.Title.Length == 0) return null;
            if (e.TryGetProperty("img", out var img) && img.ValueKind == JsonValueKind.Object)
                foreach (var one in img.EnumerateObject())
                    if (s.Pictures.Count < 2 && one.Name is "p" or "o" && one.Value.ValueKind == JsonValueKind.String && one.Value.TryGetBytesFromBase64(out var bytes) && bytes.Length is > 60 and < 600_000) s.Pictures[one.Name] = bytes;
            return s;
        }

        // Plain words only: no markup and no control characters ever reach an FM label.
        private static string Text(JsonElement e, string name, int max)
        {
            if (!e.TryGetProperty(name, out var v)) return "";
            string s = v.ValueKind == JsonValueKind.String ? v.GetString()?.Trim() : v.ValueKind == JsonValueKind.Number ? v.GetRawText() : null;
            if (s == null || s.Length > max) return "";
            foreach (char c in s) if (char.IsControl(c) || c is '<' or '>') return "";
            return s;
        }

        private static double Number(JsonElement e, string name, double none) =>
            e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.Number && v.TryGetDouble(out double d) && double.IsFinite(d) ? d : none;

        private static int Colour(JsonElement e, string name) =>
            e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String && int.TryParse(v.GetString()?.TrimStart('#'), NumberStyles.HexNumber, CultureInfo.InvariantCulture, out int rgb) ? rgb & 0xffffff : -1;
    }
}
