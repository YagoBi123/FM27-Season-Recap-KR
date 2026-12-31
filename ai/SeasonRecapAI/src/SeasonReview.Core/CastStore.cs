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
        private const int MaxWaiting = 3, KeepKeys = 40, MaxRows = 60, MaxPictures = 16;
        private const string PictureKeys = "polu" + CastList.Keys;   // two faces, the league, our crest, the crest of each row

        /// <summary>All graphics, in the order of the settings. "board" is the goal on the scoreboard: a look to choose instead of the big GOAL, so it is off at first.</summary>
        internal const string Kinds = "long,dir,ring,path,film,xi,board,flow,tower,lead,run,race,climb,duel,point,tag,tail,over,more,count,turn,after,free,wall,sprint,again,combo,dribble,hard,score,back,open,ghost,chase,best,mouth,siege,keeper,one,offside,bat,miss,clutch,pull,cross,pen";
        /// <summary>What came later than the switches: whoever has saved a list before (no "v2" in it) gets the new ones on as well, once; all switched off stays off.</summary>
        internal const string Later = "lead,run,climb,free,wall,sprint,again,combo,dribble,hard,score,back,open,ghost,chase,best,mouth,siege,keeper,one,offside,bat,miss,clutch,pull,cross,pen";
        internal static string Full(string list)
        {
            if (string.IsNullOrEmpty(list)) list = First; var has = new List<string>(list.Split(',')); if (has.Contains("none") || has.Contains("v4")) return list;
            if (has.Contains("v2") && has.Contains("race") && !has.Contains("climb")) has.Add("climb");   // rank-line-v1: who has the points beside last year's gets the lines of the places as well
            if (has.Contains("v3")) { has.Add("v4"); return string.Join(",", has); }
            if (has.Contains("v2")) { if (has.Contains("film")) foreach (string late in new[] { "lead", "run" }) if (!has.Contains(late)) has.Add(late); has.Add("v3"); has.Add("v4"); return string.Join(",", has); }   // cast-lead-v1: who has the film after a goal gets the ranking after it as well, and the way through a cup (cast-run-v1); 적게 stays as short as it is
            foreach (string kind in Later.Split(',')) if (!has.Contains(kind)) has.Add(kind); has.Add("v2"); has.Add("v3"); has.Add("v4"); return string.Join(",", has);
        }
        internal static string On() => Full(InFmCfg.GetStr("ui", "cast", First));
        internal const string First = "long,dir,path,film,xi,tower,lead,run,race,climb,duel,point,tail,over,more,count,turn,after,free,wall,sprint,again,combo,dribble,hard,score,back,open,ghost,chase,best,mouth,siege,keeper,one,offside,bat,miss,clutch,pull,cross,pen";

        internal sealed class Row { internal string A = "", B = "", C = ""; internal double V, W, X = double.NaN; internal int On, Ink = -1; }

        internal sealed class Show
        {
            internal string Key, Kind, Title = "", Sub = "", Note = "", Tag = "", League = ""; internal int Us = -1, Them = -1, At = -1; internal double Mark = double.NaN; internal uint Man;   // Man: FM's number of their man in the duel, for his photo
            internal readonly List<Row> Rows = new(); internal long Until, Born = Environment.TickCount64; internal bool Twice, Goal;   // Goal: it belongs to the goal that has just been scored
            internal string Held = "another graphic was on";   // lead-why-v1: what kept it waiting when it was looked at last
            internal readonly Dictionary<string, byte[]> Pictures = new();
        }

        private static readonly object Gate = new();
        private static readonly List<Show> Waiting = new();
        private static readonly Queue<string> Seen = new();
        private static volatile int _count;
        private static volatile Dictionary<string, double> _ratings, _games, _pens, _penGoals;

        internal static int Count => _count;
        /// <summary>Season average by the name FM's match row has. Null = the page sent none.</summary>
        internal static Dictionary<string, double> Ratings => _ratings;
        /// <summary>Matches this season of our men who have no average (0 = today is the first).</summary>
        internal static Dictionary<string, double> Games => _games;

        /// <summary>penalty-card-v1: how well our men take penalties (1 to 20), and the ones they scored this season.</summary>
        internal static Dictionary<string, double> Pens => _pens;
        internal static Dictionary<string, double> PenGoals => _penGoals;

        /// <summary>Which competition the page takes this match for (the ids of live/mod-compday.js); "" = none of the sixteen, or not told yet.</summary>
        internal static string CompOf(string match) => _comp is { } c && match is { Length: > 0 } && c[0].StartsWith(match, StringComparison.Ordinal) ? c[1] : "";
        private static volatile string[] _comp;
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
                    _pens = root.TryGetProperty("pen", out var pen) && pen.ValueKind == JsonValueKind.Object ? Read(pen, 1, 20) : null;
                    _penGoals = root.TryGetProperty("peng", out var peng) && peng.ValueKind == JsonValueKind.Object ? Read(peng, 1, 60) : null;
                    _ratings = Read(rat, .1, 10);
                }
                if (root.TryGetProperty("want", out var want) && want.ValueKind == JsonValueKind.Object) Wish(Text(want, "k", 8), Text(want, "v", 24), Text(want, "n", 60), Text(want, "m", 200));
                if (root.TryGetProperty("comp", out var comp) && comp.ValueKind == JsonValueKind.Object) _comp = new[] { Text(comp, "m", 200), Text(comp, "id", 8) };   // cast-enter-v1
                return !root.TryGetProperty("show", out var show) || Add(Read(show));
            }
            catch (Exception) { return false; }
        }

        // cast-scenes-v1: what the 비서 or the 정보판 has just spoken of, so that the next graphic goes on with it. "more" L or R: the side he advised, for ten minutes of the clock;
        // "foe" a shirt number: the man of theirs we watch today; "mark" a record and whose goal makes it.
        private static volatile string _side = "", _mark = "", _marker = "", _wishFor = ""; private static long _sideTill; private static volatile int _foe;
        private static void Wish(string kind, string value, string name, string match)
        {
            if (match != _wishFor) { NoWants(); _wishFor = match; }
            if (kind == "more") { _side = value is "L" or "R" ? value : ""; System.Threading.Volatile.Write(ref _sideTill, Environment.TickCount64 + 600000); }
            else if (kind == "foe") _foe = int.TryParse(value, out int no) && no is > 0 and < 100 ? no : 0;
            else if (kind == "mark") { _marker = name; _mark = value; }
        }
        internal static string WantSide => _side.Length > 0 && Environment.TickCount64 < System.Threading.Volatile.Read(ref _sideTill) ? _side : "";
        internal static int WantFoe => _foe;
        internal static void SideDone() => _side = "";
        /// <summary>The record this goal has made; told once. "" = none.</summary>
        internal static string TakeMark(string scorer) { if (_mark.Length == 0 || _marker.Length == 0 || !string.Equals(_marker, scorer, StringComparison.OrdinalIgnoreCase)) return ""; string m = _mark; _mark = ""; return m; }
        internal static void NoWants() { _side = _mark = _marker = ""; _foe = 0; }

        // What was shown last, for the 비서 and the chat to go on with (live/mod-bcast.js asks every few seconds).
        private static int _told; private static string _kind = ""; private static string[] _words = Array.Empty<string>();
        internal static void Told(string kind, params string[] words) { lock (Gate) { _told++; _kind = kind; _words = words; } }

        /// <summary>The answer to every post: taken or not, the graphics that are switched on, and the one shown last.</summary>
        internal static string Status(bool ok) { lock (Gate) return JsonSerializer.Serialize(new { ok, on = On().Replace(",v2", "").Replace(",v3", "").Replace(",v4", ""), n = _told, kind = _kind, w = _words }); }
        internal static bool IsOn(string kind) => Array.IndexOf(On().Split(','), kind) >= 0;

        /// <summary>Another match: what waits for an older one goes. What the page sent for this one stays, also when it came before FM's pitch was looked at.</summary>
        internal static void Keep(string match) { if (_wishFor.IndexOf(match, StringComparison.Ordinal) < 0) NoWants(); lock (Gate) { Lose(s => s.Key.IndexOf(match, StringComparison.Ordinal) < 0, "the match was left"); _count = Waiting.Count; } }
        internal static bool Has(string kind) { if (_count == 0) return false; lock (Gate) return Waiting.Exists(s => s.Kind == kind); }

        internal static void Clear() { lock (Gate) { Waiting.Clear(); _count = 0; } }

        /// <summary>The first one that fits what is on now; the others wait until their moment has passed.</summary>
        internal static Show Take(Predicate<Show> fits = null)
        {
            if (_count == 0) return null;
            lock (Gate)
            {
                long now = Environment.TickCount64;
                Lose(s => now > s.Until, "its time ran out");
                int at = fits == null ? 0 : Waiting.FindIndex(fits);
                var first = at >= 0 && at < Waiting.Count ? Waiting[at] : null;
                if (first != null) Waiting.RemoveAt(at);
                _count = Waiting.Count;
                return first;
            }
        }

        /// <summary>Another goal, or this one was taken back: what still waits for it is old.
        /// young: what came in the last so many ms is of the new goal, the page was quicker than FM's plate.</summary>
        internal static void DropGoal(int young = 0) { if (_count == 0) return; long born = Environment.TickCount64 - young; lock (Gate) { Lose(s => s.Goal && (young == 0 || s.Born < born), "another goal, or this one was taken back"); _count = Waiting.Count; } }

        // lead-why-v1: a graphic of a goal that waited and never came is told once, for the log.
        private static volatile string _lost;
        internal static string TakeLost() { if (_lost == null) return null; lock (Gate) { string s = _lost; _lost = null; return s; } }
        private static void Lose(Predicate<Show> which, string why)
        {
            foreach (var s in Waiting) if (s.Goal && which(s)) _lost = (_lost == null ? "" : _lost + " / ") + "no " + s.Kind + " after our goal: " + why + " · it waited for: " + s.Held;
            Waiting.RemoveAll(which);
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
            if (show.Man > 0 && !show.Pictures.ContainsKey("o")) try { LabFaces.Find(new[] { show.Man }); } catch (Exception) { }   // duel-face-v1: looked for while the card waits its turn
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
            var s = new Show { Key = Text(e, "key", 160), Kind = Text(e, "kind", 8), Title = Text(e, "title", 60), Sub = Text(e, "sub", 80), Note = Text(e, "note", 80), Tag = Text(e, "tag", 40), League = Text(e, "lg", 8),
                Us = Colour(e, "us"), Them = Colour(e, "them") };
            if (s.Key.Length == 0 || s.Kind is not ("flow" or "tower" or "race" or "duel" or "point" or "lead" or "run" or "climb")) return null;
            s.Goal = Number(e, "goal", 0) == 1; s.At = (int)Math.Clamp(Number(e, "at", -1), -1, 1000); s.Mark = Number(e, "mark", double.NaN); s.Man = Number(e, "man", 0) is >= 1 and <= uint.MaxValue and var man ? (uint)man : 0;
            s.Until = Environment.TickCount64 + (long)(Math.Clamp(Number(e, "wait", 25), 1, 600) * 1000);
            if (e.TryGetProperty("rows", out var rows) && rows.ValueKind == JsonValueKind.Array)
                foreach (var r in rows.EnumerateArray())
                {
                    if (s.Rows.Count >= MaxRows || r.ValueKind != JsonValueKind.Object) break;
                    s.Rows.Add(new Row { A = Text(r, "a", 24), B = Text(r, "b", 24), C = Text(r, "c", 24), V = Number(r, "v", 0), W = Number(r, "w", 0), X = Number(r, "x", double.NaN), On = (int)Math.Clamp(Number(r, "on", 0), 0, 255), Ink = Colour(r, "ink") });
                }
            int least = s.Kind switch { "flow" => 6, "tower" or "lead" => 3, "race" => 2, "duel" => 3, "run" or "climb" => 2, _ => 0 };
            if (s.Rows.Count < least || s.Kind == "point" && s.Title.Length == 0 || s.Kind == "climb" && !CastClimb.Whole(s)) return null;
            if (e.TryGetProperty("img", out var img) && img.ValueKind == JsonValueKind.Object)
                foreach (var one in img.EnumerateObject())
                    if (s.Pictures.Count < MaxPictures && one.Name.Length == 1 && PictureKeys.Contains(one.Name[0]) && one.Value.ValueKind == JsonValueKind.String && one.Value.TryGetBytesFromBase64(out var bytes) && bytes.Length is > 60 and < 600_000) s.Pictures[one.Name] = bytes;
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
