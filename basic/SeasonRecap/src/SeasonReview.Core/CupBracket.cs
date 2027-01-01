using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>cup-bracket-v1 (jacob 01-02 card "이대로 만들기"): the bracket of a cup we play in, every club's ties from the last 16 on, for 매치센터 › 참가 대회 › 대진표 (live/mod-cupbr.js).
    /// READ ONLY. Read only while that tab is open (POST /api/cup-bracket?c=name asks, a want nobody repeats runs out), never during a match, once per cup and game day, in three small
    /// reads: where the cup is in our fixture list, which stages it has, and the ties of its last stages.</summary>
    internal static class CupBracket
    {
        internal const string StageList = "CbStages:", Ties = "CbTies", Pick = "CbPick:", Child = "CbChild", Info = "CbInfo";
        internal const int MaxStages = 24, MaxPicks = 8, MaxTies = 32, Most = 16;
        /// <summary>FM offers the stages in three places. Which of them answers depends on the time of the season.</summary>
        internal static readonly string[] Sources = { "CurrentStages", "CreatedStages", "AllStages" };

        internal sealed class Stage { public int src, i, j = -1; public string name; public int count; }
        internal sealed class Entry { public string round, h, a; public long? hl, al; public int? hs, @as, ah, aa; public bool played, second; public bool? hw, aw; public string date; public int count; }
        internal sealed class Tie { public string h, a, date; public long? hl, al; public List<int[]> legs = new(); public int[] sum; public int? win; public bool pen, two, away; public string next; }
        internal sealed class Round { public string name; public int size; public bool two; public List<Tie> ties = new(); internal string Last; }
        internal sealed class Result { public string state, comp, at, why, how; public List<Round> rounds = new(); }

        private static readonly JsonSerializerOptions Options = new() { IncludeFields = true, DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull, Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping };
        private static readonly object Gate = new();
        private static readonly Dictionary<string, Result> Kept = new();
        private static string _who, _want;
        private static DateTime _asked = DateTime.MinValue, _next = DateTime.MinValue, _day = DateTime.MinValue;
        private static int _step, _tries, _index, _year;
        private static List<Stage> _stages;

        internal static void Owner(string career, string club)
        {
            string who = (career ?? "") + "|" + (club ?? "");
            lock (Gate) { if (_who != null && _who != who) { Kept.Clear(); _want = null; _step = _tries = 0; } _who = who; }
        }

        private static string Name(string query)
        {
            foreach (var part in (query ?? "").Split('&'))
                if (part.StartsWith("c=", StringComparison.Ordinal)) { var s = Uri.UnescapeDataString(part.Substring(2).Replace('+', ' ')).Trim(); return s.Length is > 0 and <= 120 ? s : null; }
            return null;
        }

        /// <summary>The page asks for a cup, again every few seconds while it waits. The answer is what is known now.</summary>
        internal static string Ask(string query, bool ask)
        {
            string c = Name(query); if (c == null) return "{\"state\":\"none\",\"why\":\"no name\"}";
            lock (Gate)
            {
                Kept.TryGetValue(c, out var r); bool fresh = r != null && (_day == DateTime.MinValue || r.at == Day(_day));
                if (ask && !fresh) { if (_want != c) { _want = c; _step = _tries = 0; _next = DateTime.MinValue; } _asked = DateTime.UtcNow; }
                if (r == null) return JsonSerializer.Serialize(new Result { state = _want == c && _tries < 6 ? "reading" : "none", comp = c }, Options);
                string json = JsonSerializer.Serialize(r, Options);
                return _want == c && _tries < 6 ? json.Substring(0, json.Length - 1) + ",\"busy\":true}" : json;   // an older day's bracket while today's is read
            }
        }

        internal static bool Wants(DateTime? day, bool clientActive)
        {
            lock (Gate)
            {
                if (day is DateTime d && d.Date != _day) { _day = d.Date; _step = _tries = 0; }
                return clientActive && day != null && _want != null && _tries < 6 && DateTime.UtcNow >= _next && DateTime.UtcNow - _asked < TimeSpan.FromSeconds(30);
            }
        }

        internal static Spec Next()
        {
            lock (Gate) { _tries++; _next = DateTime.UtcNow.AddSeconds(20); return _step == 0 ? CompScorers.FixtureSpec() : _step == 1 ? StageSpec(_index, _year) : TieSpec(_index, _year, _stages); }
        }

        private static Spec Cup(int index, Spec comp) => new Spec().Value("CurrentGameDate").Object(SeasonSpec.Team, SeasonSpec.FixtureContexts(new Spec()).Context("team", Spec.Self)
            .Chunk("FixtureList", new Spec().Value("Competition.Name").Object("Competition", comp, Info), index, 1, CompScorers.Games), CompScorers.Holder);
        private static Spec Season(int year) => new Spec().Context("Year", year).Context("NextSeason", false);

        internal static Spec StageSpec(int index, int year)
        {
            Spec At(string p) => new Spec().Value(p + "StageName", p + "Name", p + "IsCupStage", p + "CupTieCount");
            return Cup(index, Season(year).List(Sources[0], At(""), MaxStages, StageList + 0).List(Sources[1], At("Stage."), MaxStages, StageList + 1)
                .List(Sources[2], At("RowData.Stage.").List("ChildList", At("RowData.Stage."), MaxStages, Child), MaxStages, StageList + 2));
        }

        internal static Spec TieSpec(int index, int year, List<Stage> stages)
        {
            var tie = new Spec().Value("HomeTeam.Name", "AwayTeam.Name", "HomeTeam.Club.UniqueId", "AwayTeam.Club.UniqueId", "HomeScore", "AwayScore", "AggregateHomeScore", "AggregateAwayScore",
                "Fixture.FixtureDate", "Fixture.HasResult", "Fixture.IsSecondLeg", "Fixture.HomeTeamWon", "Fixture.AwayTeamWon", "Fixture.StageName");
            Spec List(string p) => new Spec().List(p + "CupTies", tie, MaxTies, Ties);
            var comp = Season(year);
            for (int k = 0; k < stages.Count; k++)
            {
                var s = stages[k]; string p = s.src == 0 ? "" : s.src == 1 ? "Stage." : "RowData.Stage.";
                comp.Chunk(Sources[s.src], s.j < 0 ? List(p) : new Spec().Chunk("ChildList", List(p), s.j, 1, Child), s.i, 1, Pick + k);
            }
            return Cup(index, comp);
        }

        /// <summary>Takes a read in. Returns the line for the log when the cup is done, otherwise null.</summary>
        internal static string Take(GameRecord raw)
        {
            lock (Gate)
            {
                string c = _want; if (c == null) return null;
                string why = null; Result r = null;
                try
                {
                    if (_step == 0) { why = Find(raw, c, out _index, out _year); _step = 1; }
                    else
                    {
                        var g = raw.Items(CompScorers.Holder).FirstOrDefault()?.Items(CompScorers.Games).FirstOrDefault();
                        if (g == null || SeasonDataBuilder.Text(g.Get("Competition.Name")) != c) { _step = 0; _next = DateTime.UtcNow.AddSeconds(1); if (_tries < 6) return null; why = "the fixture list moved"; }   // the list moved: from the start
                        else if (_step == 1) { _stages = Stages(g.Items(Info).FirstOrDefault()); _step = 2; if (_stages.Count == 0) why = "FM names no cup stage"; }
                        else
                        {
                            r = new Result { state = "ok", comp = c, rounds = Rounds(Entries(g.Items(Info).FirstOrDefault(), _stages)), how = Sources[_stages[0].src] + " " + string.Join(", ", _stages.Select(s => s.name + " " + s.count)) };
                            if (r.rounds.Count == 0) { r.state = "early"; r.why = "no round of the last 16 yet"; }
                        }
                    }
                }
                catch (Exception e) { why = "error in step " + _step + ": " + e.GetType().Name; }
                _next = DateTime.UtcNow.AddSeconds(1);
                if (why == null && r == null) return null;
                r ??= new Result { state = "none", comp = c, why = why };
                r.at = Day(_day); _want = null; _step = _tries = 0;
                // a read that brings nothing never takes a bracket away that was there
                if (r.state != "ok" && Kept.TryGetValue(c, out var old) && old.state == "ok") old.at = r.at; else Kept[c] = r;
                return "[cup-bracket] " + c + " · " + r.state + (r.why == null ? "" : " · " + r.why) + (r.how == null ? "" : " · " + r.how) + string.Concat(r.rounds.Select(x => " · " + x.name + " " + x.ties.Count + "/" + x.size + " won " + x.ties.Count(t => t.win != null)));
            }
        }

        internal static string Find(GameRecord raw, string comp, out int index, out int year)
        {
            index = -1; year = 0; var games = raw.Items(CompScorers.Holder).FirstOrDefault()?.Items(CompScorers.Games);
            if (games == null || games.Count == 0) return "FM gave no fixtures";
            for (int i = 0; i < games.Count; i++)
            {
                if (SeasonDataBuilder.Text(games[i].Get("Competition.Name")) == comp) index = i;
                if (SeasonDataBuilder.Date(games[i].Get("FixtureDate")) is DateTime d && (year == 0 || d.Year < year)) year = d.Year;
            }
            return index < 0 ? "the cup is not in our fixtures" : null;
        }

        internal static List<Stage> Stages(GameRecord comp)
        {
            var best = new List<Stage>(); if (comp == null) return best;
            for (int src = 0; src < Sources.Length; src++)
            {
                string p = src == 0 ? "" : src == 1 ? "Stage." : "RowData.Stage."; var all = new List<Stage>();
                void Add(GameRecord s, int i, int j)
                {
                    int count = Whole(s.Get(p + "CupTieCount")) ?? 0; string cup = s.Get(p + "IsCupStage");
                    if (cup == "False" || (cup == null && count == 0) || count > Most) return;
                    all.Add(new Stage { src = src, i = i, j = j, count = count, name = SeasonDataBuilder.Text(s.Get(p + "StageName")) ?? SeasonDataBuilder.Text(s.Get(p + "Name")) });
                }
                var items = comp.Items(StageList + src);
                for (int i = 0; i < items.Count; i++) { Add(items[i], i, -1); var kids = items[i].Items(Child); for (int j = 0; j < kids.Count; j++) Add(kids[j], i, j); }
                if (all.Count > best.Count) best = all;
            }
            return best.Skip(Math.Max(0, best.Count - MaxPicks)).ToList();
        }

        internal static List<Entry> Entries(GameRecord comp, List<Stage> stages)
        {
            var all = new List<Entry>(); if (comp == null) return all;
            for (int k = 0; k < stages.Count; k++)
            {
                var at = comp.Items(Pick + k).FirstOrDefault(); if (at != null && stages[k].j >= 0) at = at.Items(Child).FirstOrDefault();
                foreach (var t in at?.Items(Ties) ?? new List<GameRecord>())
                {
                    string h = SeasonDataBuilder.Text(t.Get("HomeTeam.Name"))?.Trim(), a = SeasonDataBuilder.Text(t.Get("AwayTeam.Name"))?.Trim();
                    if (string.IsNullOrEmpty(h) || string.IsNullOrEmpty(a)) continue;   // not drawn yet
                    int? hs = Goals(t.Get("HomeScore")), @as = Goals(t.Get("AwayScore")); string done = t.Get("Fixture.HasResult");
                    string round = SeasonDataBuilder.Text(t.Get("Fixture.StageName"));
                    all.Add(new Entry
                    {
                        round = round ?? stages[k].name ?? "", count = round == null || round == stages[k].name ? stages[k].count : 0, h = h, a = a, hs = hs, @as = @as,
                        hl = TrophyPack.DatabaseId(t.Get("HomeTeam.Club.UniqueId")), al = TrophyPack.DatabaseId(t.Get("AwayTeam.Club.UniqueId")), ah = Goals(t.Get("AggregateHomeScore")), aa = Goals(t.Get("AggregateAwayScore")),
                        played = hs != null && @as != null && done != "False", second = t.Get("Fixture.IsSecondLeg") == "True", hw = Bool(t.Get("Fixture.HomeTeamWon")), aw = Bool(t.Get("Fixture.AwayTeamWon")),
                        date = SeasonDataBuilder.Date(t.Get("Fixture.FixtureDate")) is DateTime d ? Day(d) : null,
                    });
                }
            }
            return all;
        }

        /// <summary>The rounds from the last 16 to the final. Two legs of a tie may come as two entries or as one with the score of both together.</summary>
        internal static List<Round> Rounds(List<Entry> entries)
        {
            var all = new List<Round>();
            foreach (var g in entries.GroupBy(e => e.round))
            {
                var r = new Round { name = g.Key };
                foreach (var pair in g.GroupBy(e => string.CompareOrdinal(e.h, e.a) < 0 ? e.h + "\n" + e.a : e.a + "\n" + e.h))
                {
                    var legs = pair.GroupBy(e => (e.date, e.h)).Select(x => x.First()).OrderBy(e => e.date ?? "9999").ToList(); var f = legs[0]; var last = legs[^1];
                    bool whole = legs.Count == 1 && (f.second || (f.played && f.ah is int q && f.aa is int w && (q > f.hs || w > f.@as)));   // the second leg alone: the first one is what is left of the sum
                    var t = whole ? new Tie { h = f.a, a = f.h, hl = f.al, al = f.hl, two = true } : new Tie { h = f.h, a = f.a, hl = f.hl, al = f.al, two = legs.Count > 1 };
                    if (whole && f.ah is int sh && f.aa is int sa)
                    {
                        int fh = sh - (f.played ? f.hs.Value : 0), fa = sa - (f.played ? f.@as.Value : 0);
                        if (fh >= 0 && fa >= 0) t.legs.Add(new[] { fa, fh });
                    }
                    foreach (var e in legs.Where(e => e.played)) t.legs.Add(e.h == t.h ? new[] { e.hs.Value, e.@as.Value } : new[] { e.@as.Value, e.hs.Value });
                    if (t.legs.Count > 0) t.sum = new[] { t.legs.Sum(x => x[0]), t.legs.Sum(x => x[1]) };
                    var open = legs.FirstOrDefault(e => !e.played); if (open != null) { t.next = open.date; t.away = open.h != t.h; }   // away: the next leg is at the second club's ground
                    t.date = last.date; r.ties.Add(t);
                    if (open == null && t.sum != null && t.sum[0] == t.sum[1] && last.hw != last.aw && (last.hw == true || last.aw == true)) { bool home = last.hw == true; if (legs.Count == 1 && !whole || last.hs == last.@as) t.win = (last.h == t.h) == home ? 0 : 1; }
                }
                r.two = r.ties.Any(t => t.two); r.Last = r.ties.Max(t => t.date); int need = Math.Max(r.ties.Count, g.Max(e => e.count)); r.size = 1; while (r.size < need) r.size *= 2;
                // a stage may count its legs, not its ties
                if (r.two && r.size > r.ties.Count && r.size / 2 >= r.ties.Count && g.Count() > r.ties.Count) r.size /= 2;
                if (r.size <= 8) all.Add(r);
            }
            // two rounds of one size (play-offs before the last 16, a match for third place before the final): the later one
            var rounds = all.GroupBy(r => r.size).Select(g => g.OrderBy(r => r.Last ?? "9999", StringComparer.Ordinal).Last()).OrderByDescending(r => r.size).ToList();
            for (int i = 0; i < rounds.Count; i++)
            {
                var later = rounds.Skip(i + 1).SelectMany(r => r.ties).SelectMany(t => new[] { t.h, t.a }).ToHashSet();
                foreach (var t in rounds[i].ties)
                {
                    bool h = later.Contains(t.h), a = later.Contains(t.a);
                    if (h != a) t.win = h ? 0 : 1;
                    else if (t.win == null && t.next == null && t.sum != null && t.sum[0] != t.sum[1] && (!rounds[i].two || t.legs.Count > 1)) t.win = t.sum[0] > t.sum[1] ? 0 : 1;
                    t.pen = t.win != null && t.sum != null && t.sum[0] == t.sum[1];
                }
            }
            return rounds;
        }

        private static bool? Bool(string s) => s == "True" ? true : s == "False" ? false : null;
        private static int? Whole(string raw) => SeasonDataBuilder.Number(raw) is double d && d >= 0 && d < 10000 ? (int?)Math.Round(d) : null;
        private static int? Goals(string raw) => Whole(raw) is int n && n < 60 ? n : null;
        private static string Day(DateTime d) => d.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
    }
}
