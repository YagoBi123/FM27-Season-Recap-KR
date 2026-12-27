using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    // momentfx-v1: win, title/promotion, MOM and save scenes bought in the coin shop. The page decides when a win, a title or a MOM is
    // certain (live/mod-moment.js) and posts one scene with its words and pictures; saves are only armed here (FM's own commentary
    // decides, ReportPanel.InFmMoment). Any thread, System only. Nothing worn = nothing is ever posted and nothing runs.
    internal static class InFmMomentStore
    {
        internal const int MaxBodyBytes = 2_200_000;   // eight pictures of up to 256 px in base64
        private const int MaxWaiting = 3, KeepKeys = 24;
        private const long ArmedMs = 150_000, WaitMs = 60_000;

        internal sealed class Play
        {
            internal string Key, Id; internal int Club, Order;
            internal long Until, Born;
            internal double Age => (Environment.TickCount64 - Born) / 1000d;   // seconds since the page asked
            internal bool Hero => Marks.Contains("hero");   // wall-title-v1: the poster of a title; the ceremony comes before its wall
            internal Play With;   // moment-pair-v1: the MOM beside a win, on screen for exactly as long
            internal readonly HashSet<string> Marks = new();
            internal readonly Dictionary<string, string> Text = new(), Numbers = new();
            internal readonly Dictionary<string, byte[]> Pictures = new();
        }

        internal sealed class Armed { internal string Id; internal string[] Keeper; internal int Club; internal long Until; internal byte[] Face; }

        private static readonly object Gate = new();
        private static readonly List<Play> Waiting = new();
        private static readonly Queue<string> Seen = new();
        private static volatile Armed _armed;
        private static volatile int _count;

        internal static int Count => _count;
        /// <summary>bar-moments-v1: a competition's bar look is worn in FM, so a title without a bought scene (id "bar") is told there.</summary>
        internal static volatile bool Bars;
        private static readonly Regex Name = new("^[a-z]{2,10}$", RegexOptions.CultureInvariant);

        internal static Armed Save
        {
            get
            {
                var a = _armed;
                if (a != null && Environment.TickCount64 > a.Until) { _armed = null; return null; }
                return a;
            }
        }

        // {"save":{"id","club","gk":[names]}|null} and/or {"play":{"key","id","order","club","on":[],"text":{},"num":{},"img":{}}}
        internal static bool Receive(string body)
        {
            try
            {
                using var doc = JsonDocument.Parse(body, new JsonDocumentOptions { MaxDepth = 6 });
                var root = doc.RootElement;
                if (root.ValueKind != JsonValueKind.Object) return false;
                if (root.TryGetProperty("worn", out var worn) && worn.ValueKind == JsonValueKind.String) _worn = Line(worn, 40) ?? "";
                if (root.TryGetProperty("save", out var save)) _armed = ReadSave(save);
                if (root.TryGetProperty("wall", out var wall)) return Hang(ReadWall(wall));
                return !root.TryGetProperty("play", out var play) || Add(ReadPlay(play));
            }
            catch (Exception) { return false; }
        }

        // arrange-more-v1: the kinds whose scenes are worn ("save live cup"), so '배치 바꾸기' knows which have a place to show.
        private static volatile string _worn = "";
        internal static bool Wears(string kind) => Array.IndexOf(_worn.Split(' '), kind) >= 0;

        internal static void Clear() { lock (Gate) { Waiting.Clear(); _count = 0; } _armed = null; _wall = null; }

        // wall-sheet-v1 (jacob 12-27 "위한장 + 아래한줄"): the dressing room after a match: one sheet (result, man of the day) and one line under FM's
        // talk (Cells: label, name, reason, figure). It waits for FM's team talk of that match and no longer.
        internal sealed class Boards
        {
            internal string Key, Line, Comp; internal int Club, Us, Them; internal long Until; internal bool Title;   // Title: the day of a title or a promotion
            internal string[] Man; internal List<string[]> Cells; internal byte[] Face, Crest;                        // Man: label, name, rating, figures
            internal double Age => (Environment.TickCount64 - Until + (Title ? CeremonyMs : WallMs)) / 1000d;
        }
        private const long WallMs = 240_000;
        internal const long CeremonyMs = 600_000;   // the day of a title: the trophy is handed over before the talk
        private static volatile Boards _wall;
        internal static Boards Wall
        {
            get { var w = _wall; if (w != null && Environment.TickCount64 > w.Until) { _wall = null; return null; } return w; }
        }
        internal static void TakeDown() => _wall = null;

        private static bool Hang(Boards wall)
        {
            if (wall == null || InFmCfg.MomentIsOff("wall")) return false;
            lock (Gate)
            {
                if (Seen.Contains(wall.Key)) return true;
                Seen.Enqueue(wall.Key);
                if (Seen.Count > KeepKeys) Seen.Dequeue();
            }
            wall.Until = Environment.TickCount64 + (wall.Title ? CeremonyMs : WallMs);
            _wall = wall;
            return true;
        }

        private static Boards ReadWall(JsonElement e)
        {
            if (e.ValueKind != JsonValueKind.Object) return null;
            string key = e.TryGetProperty("key", out var k) ? Line(k, 160) : null;
            if (string.IsNullOrEmpty(key)) return null;
            var wall = new Boards { Key = key, Club = Colour(e), Line = One(e, "line", 60), Comp = One(e, "comp", 40), Title = One(e, "title", 12).Length > 0, Cells = Table(e, "cells", 3, 4), Man = Words(e, "man", 4) };
            if (wall.Man is not { Length: 4 } || wall.Man[1].Length == 0) wall.Man = null;
            if (Words(e, "score", 2) is not { Length: 2 } score || !Goals(score[0], out wall.Us) || !Goals(score[1], out wall.Them)) return null;
            if (e.TryGetProperty("img", out var img) && img.ValueKind == JsonValueKind.Object) { wall.Face = Picture(img, "p"); wall.Crest = Picture(img, "u"); }
            return wall;
        }
        private static bool Goals(string text, out int goals) => int.TryParse(text, NumberStyles.None, CultureInfo.InvariantCulture, out goals) && goals < 100;
        private static string One(JsonElement e, string name, int max) => e.TryGetProperty(name, out var v) ? Line(v, max) ?? "" : "";
        private static byte[] Picture(JsonElement e, string name) =>
            e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String && v.TryGetBytesFromBase64(out var bytes) && bytes.Length is > 60 and < 600_000 ? bytes : null;

        // Rows of exactly `wide` short texts; one row that is not so and the whole board stays away.
        private static List<string[]> Table(JsonElement e, string name, int most, int wide)
        {
            if (!e.TryGetProperty(name, out var list) || list.ValueKind != JsonValueKind.Array) return null;
            var rows = new List<string[]>();
            foreach (var one in list.EnumerateArray()) { if (rows.Count == most) break; if (Cells(one, wide) is not { } row || row.Length != wide) return null; rows.Add(row); }
            return rows.Count == 0 ? null : rows;
        }
        private static string[] Words(JsonElement e, string name, int most) => e.TryGetProperty(name, out var list) && Cells(list, most) is { Length: > 0 } words ? words : null;
        private static string[] Cells(JsonElement list, int most)
        {
            if (list.ValueKind != JsonValueKind.Array) return null;
            var cells = new List<string>();
            foreach (var one in list.EnumerateArray()) { if (cells.Count == most) break; if (Line(one, 80) is not { } text) return null; cells.Add(text); }
            return cells.ToArray();
        }

        internal static void ClearPlays() { lock (Gate) { Waiting.Clear(); _count = 0; } }

        /// <summary>moment-here-v1: everything of the match that was left. A title settled on another day (no score) stays.</summary>
        internal static void ClearMatch() { if (_count == 0) return; lock (Gate) { Waiting.RemoveAll(p => !p.Hero && (KindOf(p.Key) != "cup" || p.Text.ContainsKey("score"))); _count = Waiting.Count; } }

        /// <summary>moment-band-v1: win, cup or mom, from the page's key. moment-more-v1: big = a special win, safe or first place; live = while the match is on.</summary>
        internal static string KindOf(string key) => string.IsNullOrEmpty(key) ? "win" : key[0] switch { 't' => "cup", 'p' => "mom", 'x' or 's' => "big", 'k' or 'r' or 'l' => "live", _ => "win" };

        /// <summary>wall-title-v1: the switch a scene belongs to. The title's poster on the wall goes with the title. pause-all-v1: of what comes while the match is on,
        /// kick-off and a red card belong to '교체 · 퇴장 · 부상' (kick), a new place in the league is a piece of its own (rank).</summary>
        internal static string SwitchOf(string key) => key?.StartsWith("c|", StringComparison.Ordinal) == true ? "cup" : KindOf(key) is var kind && kind != "live" ? kind : key[0] == 'l' ? "rank" : "kick";

        /// <summary>A scene that waits for the wall steps back for one that plays now.</summary>
        internal static void Back(Play play) { lock (Gate) { play.Until = Environment.TickCount64 + CeremonyMs; Waiting.Add(play); _count = Waiting.Count; } }

        // The scene that comes first of those waiting: a win or a title before a MOM.
        internal static Play Take()
        {
            if (_count == 0) return null;
            lock (Gate)
            {
                long now = Environment.TickCount64;
                Waiting.RemoveAll(p => now > p.Until);
                Play first = null;
                foreach (var p in Waiting) if (first == null || p.Order < first.Order) first = p;
                if (first != null) Waiting.Remove(first);
                _count = Waiting.Count;
                return first;
            }
        }

        private static bool Add(Play play)
        {
            if (play == null || play.Id == "bar" && !Bars || InFmCfg.MomentIsOff(SwitchOf(play.Key))) return false;   // the page hears no scene comes, so nothing waits for it
            if (play.With != null && InFmCfg.MomentIsOff("mom")) play.With = null;
            // He has his own half then: a win that also names him would say it twice.
            if (play.With != null) foreach (var twice in new[] { "mom", "rate", "stats" }) { play.Text.Remove(twice); play.Marks.Remove(twice); }
            lock (Gate)
            {
                if (Seen.Contains(play.Key)) return true;   // two pages of ours may both decide: played once
                Seen.Enqueue(play.Key);
                if (Seen.Count > KeepKeys) Seen.Dequeue();
                if (Waiting.Count >= MaxWaiting) return false;
                play.Born = Environment.TickCount64; play.Until = play.Born + (play.Hero ? CeremonyMs : WaitMs);
                Waiting.Add(play);
                _count = Waiting.Count;
            }
            return true;
        }

        private static Armed ReadSave(JsonElement e)
        {
            if (e.ValueKind != JsonValueKind.Object || Scene(e) is not { } id) return null;
            var names = new List<string>();
            if (e.TryGetProperty("gk", out var gk) && gk.ValueKind == JsonValueKind.Array)
                foreach (var one in gk.EnumerateArray())
                    if (names.Count < 4 && Line(one, 60) is { Length: >= 2 } name) names.Add(name);
            if (names.Count == 0) return null;
            var was = _armed;   // his photo is sent once: a refresh of the same keeper keeps it
            byte[] face = e.TryGetProperty("img", out var img) && img.ValueKind == JsonValueKind.String && img.TryGetBytesFromBase64(out var bytes) && bytes.Length is > 60 and < 600_000 ? bytes
                : was != null && was.Id == id && was.Keeper[^1] == names[^1] ? was.Face : null;
            return new Armed { Id = id, Keeper = names.ToArray(), Club = Colour(e), Until = Environment.TickCount64 + ArmedMs, Face = face };
        }

        private static Play ReadPlay(JsonElement e, bool part = false)
        {
            if (e.ValueKind != JsonValueKind.Object || Scene(e) is not { } id) return null;
            string key = e.TryGetProperty("key", out var k) ? Line(k, 160) : null;
            if (string.IsNullOrEmpty(key)) return null;
            var play = new Play { Key = key, Id = id, Club = Colour(e), Order = e.TryGetProperty("order", out var o) && o.TryGetInt32(out int order) ? order : 0 };
            if (e.TryGetProperty("on", out var on) && on.ValueKind == JsonValueKind.Array)
                foreach (var one in on.EnumerateArray()) if (Line(one, 12) is { Length: > 0 } mark) play.Marks.Add(mark);
            Lines(e, "text", 80, play.Text); Lines(e, "num", 3, play.Numbers);
            foreach (var number in play.Numbers.Values) foreach (char c in number) if (c is < '0' or > '9') return null;
            foreach (var name in play.Text.Keys) play.Marks.Add(name);
            if (e.TryGetProperty("img", out var img) && img.ValueKind == JsonValueKind.Object)
                foreach (var one in img.EnumerateObject())
                    if (play.Pictures.Count < 6 && one.Name.Length <= 2 && one.Value.ValueKind == JsonValueKind.String &&
                        one.Value.TryGetBytesFromBase64(out var bytes) && bytes.Length is > 60 and < 600_000) play.Pictures[one.Name] = bytes;
            if (play.Pictures.ContainsKey("p")) play.Marks.Add("face");
            if (play.Pictures.ContainsKey("l")) play.Marks.Add("logo");
            if (play.Pictures.ContainsKey("t")) play.Marks.Add("tro");
            if (!part && e.TryGetProperty("with", out var with) && ReadPlay(with, true) is { } mate && KindOf(mate.Key) == "mom" && KindOf(key) is "win" or "big") play.With = mate;
            return play;
        }

        private static void Lines(JsonElement e, string name, int max, Dictionary<string, string> into)
        {
            if (!e.TryGetProperty(name, out var list) || list.ValueKind != JsonValueKind.Object) return;
            foreach (var one in list.EnumerateObject())
                if (into.Count < 24 && one.Name.Length <= 8 && Line(one.Value, max) is { Length: > 0 } text) into[one.Name] = text;
        }

        private static string Scene(JsonElement e) =>
            e.TryGetProperty("id", out var v) && v.ValueKind == JsonValueKind.String && v.GetString() is { } id && Name.IsMatch(id) ? id : null;

        // Plain words only: no markup and no control characters ever reach an FM label.
        private static string Line(JsonElement e, int max)
        {
            string s = e.ValueKind == JsonValueKind.String ? e.GetString()?.Trim() : e.ValueKind == JsonValueKind.Number ? e.GetRawText() : null;
            if (s == null || s.Length > max) return null;
            foreach (char c in s) if (char.IsControl(c) || c is '<' or '>') return null;
            return s;
        }

        private static int Colour(JsonElement e) =>
            e.TryGetProperty("club", out var v) && v.ValueKind == JsonValueKind.String &&
            int.TryParse(v.GetString()?.TrimStart('#'), NumberStyles.HexNumber, CultureInfo.InvariantCulture, out int rgb) ? rgb & 0xffffff : -1;
    }

    // Does FM's commentary line say that OUR keeper has just saved a shot? The keeper's own name must stand in the same sentence, because
    // "막아냅니다" is also said of a block by an outfield man.
    // save-count-v1 (PC 12-23 m3: 'Beadle, 펀칭합니다' and 'Beadle, 손쉽게 공을 잡습니다' were saves, the same words for a cross were not): FM's own
    // count decides. Shots on target against us that were no goal went up, and our keeper was busy at that time = a save. One thread, no FM objects.
    internal sealed class SaveCount
    {
        private const double LineFirst = 3, CountFirst = 6, GoalMayFollow = 1, LineAge = 4, Settle = 15, Owed = 15, GoalQuiet = 8, None = double.MinValue;
        private string _match; private int _best, _goals;
        private double _rise = None, _line = None, _down = None, _owed = None, _goalAt = None;

        // Every read: their shots on target and their goals. A goal lifts both, one read apart at times, so it never counts. True = the count went up.
        internal bool Read(string match, int onTarget, int goals, double now)
        {
            int saved = onTarget - goals;
            if (match != _match) { _match = match; _best = saved; _goals = goals; _rise = _line = _down = _owed = _goalAt = None; return false; }
            if (goals != _goals)
            {
                // A goal against us ends whatever was waiting; one taken back only moves the count, it is no save.
                if (goals > _goals) _goalAt = now; else { _best = saved; _down = None; }
                _goals = goals; _rise = _line = None;
            }
            if (saved < _best)
            {
                _rise = None;
                if (_down == None) _down = now; else if (now - _down > Settle) { _best = saved; _down = None; }   // an own goal, or a shot taken off the count
                return false;
            }
            _down = None;
            if (saved == _best) return false;
            _best = saved;
            // FM counts a shot up to some eight seconds late (PC m6): the first step after a scene its words started belongs to that scene.
            if (_owed != None && now - _owed <= Owed) { _owed = None; return true; }
            _owed = None;
            if (!GoalNear(now)) _rise = now;
            return true;
        }

        internal void Line(double now) => _line = now;
        internal bool GoalNear(double now) => _goalAt != None && now - _goalAt < GoalQuiet;
        internal void Shown(double now, bool counted) { _owed = counted ? None : now; _rise = _line = None; }

        internal bool Due(double now)
        {
            if (_rise == None || now - _rise < GoalMayFollow) return false;
            if (now - _rise > CountFirst + GoalMayFollow) { _rise = None; return false; }
            return !GoalNear(now) && _line != None && now - _line <= LineAge && _rise - _line <= LineFirst && _line - _rise <= CountFirst;
        }
    }

    // save-pen-v1 (jacob 12-27 13:17 KST "ㅇㅇㅇㅇㅇ 페널트킥만남기자"): the save scene is for a penalty only. A penalty against us is on from FM's line about it,
    // or from the ball on the spot with their man behind it, until it is saved, scored, missed or simply long gone. One thread, no FM objects.
    internal sealed class PenaltyWatch
    {
        private const double Stay = 30, Quiet = 40, None = double.MinValue;
        private double _until = None, _quiet = None;
        internal void Line(string line, double now)
        {
            if (SaveLine.Missed(line)) { if (Open(now) || SaveLine.Penalty(line)) Over(now); }   // an ordinary shot wide says nothing
            else if (now >= _quiet && SaveLine.Penalty(line)) _until = now + Stay;
        }
        internal void Foe(double now) { _until = now + Stay; _quiet = None; }
        /// <summary>Ours, a goal, or the scene has been shown: FM goes on talking about the penalty, and none of that opens it again.</summary>
        internal void Over(double now) { _until = None; _quiet = now + Quiet; }
        internal bool Open(double now) => now < _until;
    }

    internal static class SaveLine
    {
        private static readonly Regex Saved = new(@"선방|세이브|막았|막아\s*[냈내낸냅]|쳐\s*[냈내낸냅]|튕겨\s*[냈내낸냅]|\bsaves?\b|\bsaved\b|\bkeeps? it out\b|\btips? it\b", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
        private static readonly Regex Not = new(@"필요|기대|아쉽|아쉬|못\s*막|지\s*못|태클|놓칩|놓쳤|실점|수\s*있을까|해야|경기\s*(?:최다|기록)|지금까지|번째\s*(?:선방|세이브)", RegexOptions.CultureInvariant);
        private static readonly Regex Spot = new(@"페널티(?!\s*(?:에어리어|박스|지역|구역|아크|라인))|승부차기|\bpenalt(?:y|ies)\b(?!\s*(?:area|box|arc))|\bspot[- ]kick\b", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

        // save-words-v1 (PC 12-23: 1 of 9): FM says a held shot with the words of any catch ('Beadle, 공을 잡습니다'), so a catch is a save only
        // right after a shot line; a corner or a cross in between makes it an ordinary catch again.
        private static readonly Regex Catch = new(@"잡습니다|잡았|잡아\s*[냈내냅낸]|잡는\s|품으로|손에.*안깁니다|쉽게\s*잡을", RegexOptions.CultureInvariant);
        private static readonly Regex Shot = new(@"슛|슈팅|때리|때립|때려|감아\s*[찹차]|휘어\s*[찹차]|[^킥]\s*(?:찹니다|차는데요)|헤더(?:입니다|로군요|!)|(?:골|득점)을\s*노립|발리|바이시클|\bshoots?\b|\bshot\b", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
        private static readonly Regex Cross = new(@"코너킥|크로스|스로인|골킥|벗어나|벗어납|빗나|크로스바|골대|차단|굴절|프리킥을\s*차기\s*전|넣습니다|들어갔|들어갑|\b(?:corner|cross|wide|over the bar|blocked)\b|골!", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

        // 1 = a shot is on its way, -1 = it is over or something else happened, 0 = says nothing about it.
        internal static int ShotNews(string line) => string.IsNullOrEmpty(line) ? 0 : Cross.IsMatch(line) ? -1 : Shot.IsMatch(line) ? 1 : 0;
        internal static bool Mentions(string line, string[] keeper)
        {
            if (!string.IsNullOrEmpty(line) && keeper != null) foreach (string name in keeper) if (Names(line, name)) return true;
            return false;
        }
        // Anything a keeper does with his hands (a clearance follows every catch, so it is left out); on its own it proves nothing (SaveCount does).
        private static readonly Regex Hands = new(@"펀칭|주먹|잡|품으로|안깁|막|쳐|튕|선방|세이브|\b(?:punch|claim|gather|hold|catch|palm|push|parr)", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
        internal static bool Busy(string line, string[] keeper) => Mentions(line, keeper) && Hands.IsMatch(line) && !Not.IsMatch(line);
        internal static bool Holds(string line, string[] keeper) => Mentions(line, keeper) && Catch.IsMatch(line) && !Not.IsMatch(line);

        internal static bool Penalty(string line) => line != null && Spot.IsMatch(line);
        private static readonly Regex Off = new(@"실축|빗나|벗어나|벗어납|놓칩|놓쳤|놓치|크로스바|골대를|골대에|\b(?:miss(?:es|ed)?|wide|over the bar|hits? the (?:post|bar))\b", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
        internal static bool Missed(string line) => line != null && Off.IsMatch(line) && !Saved.IsMatch(line);

        internal static bool By(string line, string[] keeper)
        {
            if (string.IsNullOrEmpty(line) || keeper == null) return false;
            foreach (string part in Regex.Split(line, @"(?<=[!?])\s+|(?<=\.)\s+(?=\S)|\s\|\s"))
            {
                if (!Saved.IsMatch(part) || Not.IsMatch(part)) continue;
                foreach (string name in keeper)
                    if (Names(part, name)) return true;
            }
            return false;
        }

        // The whole name, not a piece of a longer one ("Ram" in "Ramsdale").
        private static bool Names(string part, string name)
        {
            for (int at = 0; (at = part.IndexOf(name, at, StringComparison.OrdinalIgnoreCase)) >= 0; at++)
            {
                char before = at == 0 ? ' ' : part[at - 1], after = at + name.Length >= part.Length ? ' ' : part[at + name.Length];
                bool korean = name[^1] >= 0xac00;
                if (!char.IsLetter(before) && (korean || !char.IsLetter(after) || after >= 0xac00)) return true;
            }
            return false;
        }
    }
}
