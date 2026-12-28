using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>comp-scorers-v1 (jacob 12-28 "챔스는 그 챔스 순위 안나오나?", "ㅇㅇ 리그마다도 다 나오게하자"): the scorers of the competition our next match belongs to, cups
    /// and European cups too, for the ranking after a goal of ours (live/mod-bcast.js). FM keeps a statistics screen for every competition, split into its stages.
    /// READ ONLY, on the day before a match and on the match day only, never during a match, in three small reads: where the match is in our fixture list, which stages of its
    /// competition have statistics, and the scorers of each. The page fetches the answer once a match (GET /api/comp-scorers).</summary>
    internal static class CompScorers
    {
        internal const string Holder = "CsTeam", Games = "CsGames", Info = "CsInfo", StageList = "CsStages", Board = "CsBoard:", Rows = "CsRows";
        internal const int Goals = 2, MaxStages = 8, OneStage = 60, ManyStages = 200;

        internal sealed class Stage { public int i; public string name, title; public int rows, goals; }
        internal sealed class Row { public string name, team; public long? id, logo; public int v; public bool mine, unsure; }
        internal sealed class Result
        {
            public bool ok;
            public string at, date, comp, last, how, why;   // at = the day it was read, date = the day of the match, last = our last result in this competition before it
            public int ours;                                // goals our team has in it
            public List<Stage> stages = new();
            public List<Row> rows = new();
        }
        /// <summary>One stage as FM gives it.</summary>
        internal sealed class Part { public Stage Stage; public List<Row> Rows = new(); public bool Cut; public int Least => Rows.Count == 0 ? 0 : Rows.Min(r => r.v); }

        private static readonly JsonSerializerOptions Options = new() { IncludeFields = true, DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingDefault, Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping };
        private static readonly object Gate = new();
        private static string _json, _who;
        private static DateTime _next = DateTime.MinValue, _day = DateTime.MinValue;
        private static int _step, _tries, _index;   // step 0 = our fixtures, 1 = the stages, 2 = the scorers, 3 = done for this day
        private static Result _now;

        internal static bool Wants(DateTime? day, bool clientActive)
        {
            if (!clientActive || day is not DateTime d || !(LiveHub.IsMatchDay(d) || LiveHub.IsMatchDay(d.AddDays(1)))) return false;
            lock (Gate)
            {
                if (_day != d.Date) { _day = d.Date; _step = 0; _tries = 0; _next = DateTime.MinValue; }
                return _step < 3 && _tries < 6 && DateTime.UtcNow >= _next;
            }
        }

        /// <summary>The next of the three reads. A read that is cut short is asked again after a minute, six reads a day at most.</summary>
        internal static Spec Next()
        {
            lock (Gate)
            {
                _tries++; _next = DateTime.UtcNow.AddSeconds(60);
                return _step == 0 ? FixtureSpec() : _step == 1 ? StageSpec(_index) : ScorerSpec(_index, _now.stages);
            }
        }

        internal static void Owner(string career, string club)
        {
            string who = (career ?? "") + "|" + (club ?? "");
            lock (Gate) { if (_who != null && _who != who) { _json = null; _day = DateTime.MinValue; _step = 0; _now = null; } _who = who; }
        }

        internal static string Json { get { lock (Gate) return _json ?? "{\"why\":\"not read yet\"}"; } }

        private static Spec Ours(Action<Spec> list) { var t = SeasonSpec.FixtureContexts(new Spec()).Context("team", Spec.Self); list(t); return new Spec().Value("CurrentGameDate", SeasonSpec.Team + ".Name").Object(SeasonSpec.Team, t, Holder); }

        internal static Spec FixtureSpec() => Ours(t => t.List("FixtureList", new Spec().Value("FixtureDate", "Competition.Name", "Competition.IsFriendly", "HomeTeam.Name", "AwayTeam.Name", "HomeScore", "AwayScore", "HasResult"), 120, Games));

        internal static Spec StageSpec(int index) => Ours(t => t.Chunk("FixtureList", new Spec().Value("FixtureDate", "Competition.Name")
            .Object("Competition", new Spec().Value("Name").List("CreatedStagesWithStats", new Spec().Value("Name", "StageIndex"), MaxStages, StageList), Info), index, 1, Games));

        internal static Spec ScorerSpec(int index, List<Stage> stages) => Ours(t =>
        {
            var row = new Spec { PlayerPath = "Player" }.Value("Player.Name", "Team.Name", "Team.Club.UniqueId", "StatValue", "StatValueFloat");
            var game = new Spec().Value("FixtureDate", "Competition.Name");
            foreach (var s in stages)   // only stages FM names itself
                game.Object("Competition", new Spec().Context("Type", Goals).Context("Stage", s.i).Value("PlayerStats.StatValueHeader")
                    .List("PlayerStats.Players", row, stages.Count > 1 ? ManyStages : OneStage, Rows), Board + s.i);
            t.Chunk("FixtureList", game, index, 1, Games);
        });

        /// <summary>Takes a read in. Returns the line for the log when the work for the day is done, otherwise null.</summary>
        internal static string Take(GameRecord raw)
        {
            lock (Gate)
            {
                int was = _step;
                try
                {
                    if (_step == 0) { _now = Match(raw, out _index); _step = _now.why == null ? 1 : 3; }
                    else if (_step == 1) { _now.why = Stages(raw, _now); _step = _now.why == null ? 2 : 3; }
                    else if (_step == 2) { Scorers(raw, _now); _step = 3; }
                }
                catch (Exception e) { _now ??= new Result(); _now.ok = false; _now.why = "error in step " + was + ": " + e.GetType().Name; _step = 3; }
                _next = DateTime.UtcNow.AddSeconds(1);
                if (_step < 3) return null;
                _json = JsonSerializer.Serialize(_now, Options);
                return Line(_now);
            }
        }

        internal static string Line(Result r) => "[comp-scorers] " + (r.comp ?? "-") + " · match " + (r.date ?? "-") + ", read " + (r.at ?? "-") + (r.why == null ? "" : " · " + r.why)
            + (r.stages.Count == 0 ? "" : " · stages " + string.Join(", ", r.stages.Select(s => s.i + " '" + s.name + "' '" + s.title + "' " + s.rows + " men " + s.goals + " goals")))
            + (r.how == null ? "" : " · " + r.how + " · " + string.Join(", ", r.rows.Take(3).Select(x => x.name + " " + x.v)) + " · our men " + r.rows.Where(x => x.mine).Sum(x => x.v) + " of our " + r.ours);

        /// <summary>Our next match, today or tomorrow, and where it is in the list.</summary>
        internal static Result Match(GameRecord raw, out int index)
        {
            index = -1; var r = new Result(); string club = SeasonDataBuilder.Text(raw.Get(SeasonSpec.Team + ".Name"));
            var games = raw.Items(Holder).FirstOrDefault()?.Items(Games); var day = SeasonDataBuilder.Date(raw.Get("CurrentGameDate"));
            if (day is not DateTime now || club == null || games == null || games.Count == 0) { r.why = "FM gave no fixtures"; return r; }
            r.at = Day(now); DateTime when = DateTime.MaxValue;
            for (int i = 0; i < games.Count; i++)
                if (games[i].Get("HasResult") != "True" && SeasonDataBuilder.Date(games[i].Get("FixtureDate")) is DateTime d && d.Date >= now.Date && d.Date < when) { when = d.Date; index = i; }
            if (index < 0 || (when - now.Date).TotalDays > 1) { r.why = "no match today or tomorrow"; return r; }
            r.date = Day(when); r.comp = SeasonDataBuilder.Text(games[index].Get("Competition.Name"));
            if (games[index].Get("Competition.IsFriendly") == "True") { r.why = "a friendly"; return r; }
            if (r.comp == null) { r.why = "the match has no competition"; return r; }
            foreach (var g in games)
            {
                if (g.Get("HasResult") != "True" || SeasonDataBuilder.Text(g.Get("Competition.Name")) != r.comp || SeasonDataBuilder.Date(g.Get("FixtureDate")) is not DateTime d) continue;
                if (r.last == null || string.CompareOrdinal(Day(d), r.last) > 0) r.last = Day(d);
                bool home = SeasonDataBuilder.Text(g.Get("HomeTeam.Name")) == club; if (home || SeasonDataBuilder.Text(g.Get("AwayTeam.Name")) == club) r.ours += Whole(g.Get(home ? "HomeScore" : "AwayScore")) ?? 0;
            }
            return r;
        }

        // The list may have moved since the read before: the same match has to be in the same place.
        private static GameRecord Same(GameRecord raw, Result r)
        {
            var g = raw.Items(Holder).FirstOrDefault()?.Items(Games).FirstOrDefault();
            return g != null && SeasonDataBuilder.Text(g.Get("Competition.Name")) == r.comp && SeasonDataBuilder.Date(g.Get("FixtureDate")) is DateTime d && Day(d) == r.date ? g : null;
        }

        /// <summary>The stages with statistics. FM names none: the first one is asked, as the league's own boards do.</summary>
        internal static string Stages(GameRecord raw, Result r)
        {
            var g = Same(raw, r); if (g == null) return "the fixture list moved";
            foreach (var s in g.Items(Info).FirstOrDefault()?.Items(StageList) ?? new List<GameRecord>())
                if (Whole(s.Get("StageIndex")) is int i && i >= 0 && r.stages.All(x => x.i != i)) r.stages.Add(new Stage { i = i, name = SeasonDataBuilder.Text(s.Get("Name")) });
            if (r.stages.Count == 0) r.stages.Add(new Stage { name = "none named" });
            return null;
        }

        internal static void Scorers(GameRecord raw, Result r)
        {
            string club = SeasonDataBuilder.Text(raw.Get(SeasonSpec.Team + ".Name")); var g = Same(raw, r); if (g == null) { r.why = "the fixture list moved"; return; }
            var parts = new List<Part>(); int most = r.stages.Count > 1 ? ManyStages : OneStage;
            foreach (var s in r.stages)
            {
                var h = g.Items(Board + s.i).FirstOrDefault(); if (h == null) continue;
                s.title = SeasonDataBuilder.Text(h.Get("PlayerStats.StatValueHeader"));
                if (StatTypeProbe.Kind(s.title) == 2) { r.why = "FM gave assists for goals"; return; }
                var all = h.Items(Rows); var p = new Part { Stage = s, Cut = all.Count >= most };
                foreach (var x in all)
                {
                    string name = SeasonDataBuilder.Text(x.Get("Player.Name")); int? v = Whole(x.Get("StatValueFloat")) ?? Whole(x.Get("StatValue"));
                    if (string.IsNullOrWhiteSpace(name) || v is not int n || n <= 0) continue;
                    string team = SeasonDataBuilder.Text(x.Get("Team.Name"))?.Trim();
                    p.Rows.Add(new Row { name = name.Trim(), team = team, id = MatchLineups.ReadPersonId(x.Get(MatchLineups.PersonId)), logo = TrophyPack.DatabaseId(x.Get("Team.Club.UniqueId")), v = n, mine = team != null && team == club });
                }
                s.rows = p.Rows.Count; s.goals = p.Rows.Sum(x => x.v); if (p.Rows.Count > 0) parts.Add(p);
            }
            if (parts.Count == 0) { r.why = "nobody has scored in it yet, or FM has no list"; return; }
            r.rows = Together(parts, r.ours, out r.how); r.ok = true;
        }

        private static string Key(Row r) => r.id is long id ? "#" + id : r.name + "|" + r.team;

        /// <summary>One list out of the stages. FM's own list of the whole competition is taken when it is among them (it holds what the others hold together); otherwise the goals of the stages are added.</summary>
        internal static List<Row> Together(List<Part> parts, int ours, out string how)
        {
            List<Row> Sorted(IEnumerable<Row> all) => all.OrderByDescending(x => x.v).ToList();
            how = "one stage"; if (parts.Count == 1) return Sorted(parts[0].Rows);
            var by = parts.Select(p => p.Rows.GroupBy(Key).ToDictionary(x => x.Key, x => x.First().v)).ToList();
            int Of(int part, string key) => by[part].TryGetValue(key, out int v) ? v : 0;
            var keys = by.SelectMany(b => b.Keys).Distinct().ToList(); int big = Enumerable.Range(0, parts.Count).OrderByDescending(i => parts[i].Stage.goals).ThenBy(i => parts[i].Stage.i).First();
            // a man who is missing where the list was cut off may have as many as its last line
            bool Fits(string key, int whole) { int rest = Enumerable.Range(0, parts.Count).Where(i => i != big).Sum(i => Of(i, key)), slack = Enumerable.Range(0, parts.Count).Where(i => i != big && parts[i].Cut && !by[i].ContainsKey(key)).Sum(i => parts[i].Least); return by[big].ContainsKey(key) ? whole >= rest && whole <= rest + slack : parts[big].Cut && rest <= parts[big].Least; }
            if (keys.All(k => Fits(k, Of(big, k)))) { how = "FM's list of the whole competition: '" + parts[big].Stage.name + "'"; return Sorted(parts[big].Rows); }
            var sum = keys.Select(k =>
            {
                var at = Enumerable.Range(0, parts.Count).Where(i => by[i].ContainsKey(k)).ToList(); var x = parts[at[^1]].Rows.First(q => Key(q) == k);   // the club of his latest stage
                return new Row { name = x.name, team = x.team, id = x.id, logo = x.logo, mine = x.mine, v = at.Sum(i => Of(i, k)), unsure = Enumerable.Range(0, parts.Count).Any(i => parts[i].Cut && !by[i].ContainsKey(k)) };
            }).ToList();
            // more goals than our team has scored, and one list is nowhere behind another: that one counts on through the stages
            if (sum.Where(x => x.mine).Sum(x => x.v) > ours && keys.All(k => Enumerable.Range(0, parts.Count).All(i => Of(big, k) >= Of(i, k)))) { how = "the list that counts on: '" + parts[big].Stage.name + "'"; return Sorted(parts[big].Rows); }
            how = "the stages together"; return Sorted(sum);
        }

        private static int? Whole(string raw) => SeasonDataBuilder.Number(raw) is double d && d >= -1 && d < 10000 ? (int?)Math.Round(d) : null;
        private static string Day(DateTime d) => d.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
    }
}
