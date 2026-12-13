using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>prv-fm-v1 (jacob 12-14 "시즌 프리뷰 · 작년 우승팀 이야기부터 강등 승급 · 여러가지 경우의수"): what the season preview
    /// needs that the season read does not keep: ① our league's FINAL table of the season before (FM's own league table with the
    /// "Year" context one year back: champion, top places, who went down; teams new to the league = promoted or relegated in)
    /// and ② FM's media prediction for EVERY team (League Table › Media Prediction; the season read keeps only ours).
    /// READ ONLY, its own small read, only when the 야고비 window asks (POST /api/preview?y=YYYY), at most once a minute,
    /// never during a match. Nothing is sent to the game.</summary>
    internal static class SeasonPreview
    {
        public const string Div = "PvDiv", Stages = "PvStages", Table = "PvTable", Child = "PvChild", Media = "PvMedia", HistDiv = "PvHistDiv", Hist = "PvHist", Lead = "PvLead:", LeadRows = "PvLeadRows";

        private static readonly string[] Row =
        {
            "Team.Name", "TablePosition", "LeagueGamesPlayed", "LeagueGamesWon", "LeagueGamesDrawn", "LeagueGamesLost",
            "LeagueGoalsFor", "LeagueGoalsAgainst", "LeaguePoints", "LeagueFate", "LeagueFate.Name", "LeagueFate.Description", "Team.DatabaseId",
        };

        /// <summary>The read. <paramref name="year"/> = the calendar year the CURRENT season started in.</summary>
        public static Spec Build(int year)
        {
            var row = new Spec().Value(Row);
            var sub = new Spec().Context("LeagueTableType", 0).List("RowData.Stage.LeagueTable", row, 40, Table);
            var stage = new Spec().Context("LeagueTableType", 0).Value("RowData.Stage.Name", "RowData.Stage.IsLeagueStage")
                .List("RowData.Stage.LeagueTable", row, 40, Table)
                .List("ChildList", sub, 12, Child);
            var spec = new Spec().Value("CurrentGameDate", SeasonSpec.Division + ".Name");
            spec.Object(SeasonSpec.Division, new Spec().Context("Year", year - 1).Context("NextSeason", false)
                .List("AllStages", stage, 12, Stages), Div);
            // the prediction screen: team + FM's expected place (+ odds, when the game has a value under one of these names)
            spec.List(SeasonSpec.Division + ".OddsLeagueTableList", new Spec().Value("Team.Name", "MediaExpectedPosition", "Odds", "OddsString", "TitleOdds"), 40, Media);
            // prv-hist-v1 (jacob "몇년만의 승격 몇년만의 강등 등등"): the league's roll of honour (FM's competition history: every
            // edition's winner and runner-up, also the years before the save) → "N년 만의 우승", "2연패", first-ever title
            spec.Object(SeasonSpec.Division, new Spec().Context("Competition", Spec.Self)
                .List("History", new Spec().Value("Year", "FirstPlaced.Name", "FirstPlaced.Team.Name", "SecondPlaced.Name", "SecondPlaced.Team.Name"), 120, Hist), HistDiv);
            // prv-lead-v1 (jacob "득점왕, 도움왕 … 이런것도"): last season's league player boards (FM's league stats screen with the
            // "Year" context one year back), top 5 of each category; the 야고비 window picks goals / assists / rating by the game's titles
            var lead = new Spec { PlayerPath = "Player" }.Value("Player.Name", "Team.Name", "Team.Club.UniqueId", "StatValue", "StatValueFloat", "Position");
            foreach (int type in SeasonSpec.LeagueStatTypes)
                spec.Object(SeasonSpec.Division, new Spec().Context("Year", year - 1).Context("Type", type).Context("Stage", 0)
                    .Value("PlayerStats.StatValueHeader", "PlayerStats.StatValueHeaderLong")
                    .List("PlayerStats.Players", lead, 5, LeadRows), Lead + type);
            return spec;
        }

        private static readonly object Gate = new();
        private static string _json;
        private static int _year;
        private static DateTime _started = DateTime.MinValue;
        private static volatile int _want;      // the year the window asked for (0 = none)
        private static int _tries;
        private static bool _ok;
        private static string _who;

        public static bool Wants(bool clientActive)
        {
            lock (Gate) return clientActive && _want > 1900 && _tries < 3 && DateTime.UtcNow - _started >= TimeSpan.FromSeconds(60);
        }
        public static int WantYear => _want;
        public static void Started() { lock (Gate) { _started = DateTime.UtcNow; _tries++; } }   // R-6: at most 3 tries a season (a read that never answers stops)
        /// <summary>POST: read for this season once (again only for another year or another save).</summary>
        public static string Request(string query)
        {
            int y = 0;
            foreach (var part in (query ?? "").Split('&'))
                if (part.StartsWith("y=", StringComparison.Ordinal)) int.TryParse(part.Substring(2), NumberStyles.Integer, CultureInfo.InvariantCulture, out y);
            if (y < 1900 || y > 2200) return "{\"ok\":false,\"why\":\"year\"}";
            lock (Gate) { if (_json == null || _year != y || !_ok) { if (_year != y && _want != y) _tries = 0; _want = y; } }
            return "{\"ok\":true}";
        }
        public static void Owner(string career, string club)
        {
            string who = (career ?? "") + "|" + (club ?? "");
            lock (Gate) { if (_who != null && _who != who) { _json = null; _year = 0; _started = DateTime.MinValue; _tries = 0; } _who = who; }
        }
        public static string Json { get { lock (Gate) return _json ?? "{\"ok\":false,\"why\":\"notyet\"}"; } }

        public static void Publish(GameRecord raw, int year)
        {
            string json = BuildJson(raw, year);
            lock (Gate) { _json = json; _year = year; _ok = json.StartsWith("{\"ok\":true", StringComparison.Ordinal); if (_want == year) _want = 0; }
        }

        internal sealed class Team { public string team, fate, zone; public int pos, p, w, d, l, gf, ga, pts; }
        internal sealed class Pred { public string team, odds; public int pos; }
        internal sealed class Win { public int y; public string win, second; }
        internal sealed class LeadRow { public string name, team, pos, text; public double? value; public uint? id, logo; }
        internal sealed class LeadBoard { public int type; public string title, titleLong; public List<LeadRow> rows = new(); }
        internal sealed class Result
        {
            public bool ok;
            public int y;
            public string at, div, why;
            public List<Team> last = new();
            public List<Pred> media = new();
            public List<Win> hist = new();
            public List<LeadBoard> lead = new();
        }
        private static readonly JsonSerializerOptions Options = new() { IncludeFields = true, DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull, Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping };

        internal static string BuildJson(GameRecord raw, int year)
        {
            var r = new Result { y = year };
            try
            {
                r.at = SeasonDataBuilder.Date(raw.Get("CurrentGameDate"))?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
                r.div = SeasonDataBuilder.Text(raw.Get(SeasonSpec.Division + ".Name"));
                // the league stage = the table with the most rows that played games (a split league: its biggest part)
                var tables = new List<List<GameRecord>>();
                foreach (var div in raw.Items(Div))
                    foreach (var st in div.Items(Stages))
                    {
                        tables.Add(st.Items(Table));
                        foreach (var ch in st.Items(Child)) tables.Add(ch.Items(Table));
                    }
                var best = tables.Where(t => t.Count >= 4).OrderByDescending(t => t.Count(x => (Int(x, "LeagueGamesPlayed") ?? 0) > 0)).ThenByDescending(t => t.Count).FirstOrDefault();
                if (best != null)
                    foreach (var x in best)
                    {
                        string name = SeasonDataBuilder.Text(x.Get("Team.Name"));
                        if (string.IsNullOrWhiteSpace(name)) continue;
                        string fate = SeasonDataBuilder.Text(x.Get("LeagueFate.Name")) ?? SeasonDataBuilder.Text(x.Get("LeagueFate.Description")) ?? SeasonDataBuilder.Text(x.Get("LeagueFate"));
                        r.last.Add(new Team
                        {
                            team = name.Trim(), pos = Int(x, "TablePosition") ?? 0, p = Int(x, "LeagueGamesPlayed") ?? 0, w = Int(x, "LeagueGamesWon") ?? 0,
                            d = Int(x, "LeagueGamesDrawn") ?? 0, l = Int(x, "LeagueGamesLost") ?? 0, gf = Int(x, "LeagueGoalsFor") ?? 0,
                            ga = Int(x, "LeagueGoalsAgainst") ?? 0, pts = Int(x, "LeaguePoints") ?? 0, fate = fate,
                            zone = SeasonDataBuilder.LeagueZone(SeasonDataBuilder.Text(x.Get("LeagueFate.Name")), SeasonDataBuilder.Text(x.Get("LeagueFate.Description")), SeasonDataBuilder.Text(x.Get("LeagueFate"))),
                        });
                    }
                // a table nobody has played in is not last season's final table
                if (r.last.Count > 0 && r.last.All(t => t.p == 0)) r.last.Clear();
                r.last = r.last.OrderBy(t => t.pos <= 0 ? 999 : t.pos).ThenByDescending(t => t.pts).ToList();
                foreach (var x in raw.Items(Media))
                {
                    string name = SeasonDataBuilder.Text(x.Get("Team.Name"));
                    int? pos = Int(x, "MediaExpectedPosition");
                    if (string.IsNullOrWhiteSpace(name) || pos is not int p || p <= 0) continue;
                    string odds = SeasonDataBuilder.Text(x.Get("OddsString")) ?? SeasonDataBuilder.Text(x.Get("TitleOdds")) ?? SeasonDataBuilder.Text(x.Get("Odds"));
                    r.media.Add(new Pred { team = name.Trim(), pos = p, odds = string.IsNullOrWhiteSpace(odds) || odds.Length > 16 ? null : odds.Trim() });
                }
                r.media = r.media.OrderBy(m => m.pos).ToList();
                foreach (var div in raw.Items(HistDiv))
                    foreach (var x in div.Items(Hist))
                    {
                        int y = StartYear(SeasonDataBuilder.Text(x.Get("Year")));
                        string win = SeasonDataBuilder.Text(x.Get("FirstPlaced.Team.Name")) ?? SeasonDataBuilder.Text(x.Get("FirstPlaced.Name"));
                        if (y < 1850 || y >= year || string.IsNullOrWhiteSpace(win) || r.hist.Any(h => h.y == y)) continue;
                        string second = SeasonDataBuilder.Text(x.Get("SecondPlaced.Team.Name")) ?? SeasonDataBuilder.Text(x.Get("SecondPlaced.Name"));
                        r.hist.Add(new Win { y = y, win = win.Trim(), second = string.IsNullOrWhiteSpace(second) ? null : second.Trim() });
                    }
                r.hist = r.hist.OrderByDescending(h => h.y).Take(100).ToList();
                try { ReadLead(raw, r); } catch (Exception) { r.lead.Clear(); /* optional */ }
                r.ok = r.last.Count > 0 || r.media.Count > 0 || r.hist.Count > 0;
                if (!r.ok) r.why = "empty";
            }
            catch (Exception e) { r.ok = false; r.why = "error:" + e.GetType().Name; }
            return JsonSerializer.Serialize(r, Options);
        }

        private static void ReadLead(GameRecord raw, Result r)
        {
            foreach (int type in SeasonSpec.LeagueStatTypes)
            {
                var holder = raw.Items(Lead + type).FirstOrDefault();
                if (holder == null) continue;
                var b = new LeadBoard { type = type, title = SeasonDataBuilder.Text(holder.Get("PlayerStats.StatValueHeader")), titleLong = SeasonDataBuilder.Text(holder.Get("PlayerStats.StatValueHeaderLong")) };
                foreach (var x in holder.Items(LeadRows))
                {
                    string name = SeasonDataBuilder.Text(x.Get("Player.Name"));
                    if (string.IsNullOrWhiteSpace(name)) continue;
                    string text = SeasonDataBuilder.Text(x.Get("StatValue"));
                    b.rows.Add(new LeadRow
                    {
                        name = name.Trim(), team = SeasonDataBuilder.Text(x.Get("Team.Name"))?.Trim(), pos = SeasonDataBuilder.Text(x.Get("Position")), text = text,
                        value = SeasonDataBuilder.Number(x.Get("StatValueFloat")) ?? SeasonDataBuilder.Number(text),
                        id = MatchLineups.ReadPersonId(x.Get(MatchLineups.PersonId)), logo = TrophyPack.DatabaseId(x.Get("Team.Club.UniqueId")),
                    });
                }
                if (b.rows.Count > 0 && !string.IsNullOrWhiteSpace(b.title)) r.lead.Add(b);
            }
        }

        /// <summary>"2027/28", "2027-28", "2028" → the year the season started in (0 when there is none).</summary>
        internal static int StartYear(string text)
        {
            if (text == null) return 0;
            for (int i = 0; i + 4 <= text.Length; i++)
                if (char.IsDigit(text[i]) && char.IsDigit(text[i + 1]) && char.IsDigit(text[i + 2]) && char.IsDigit(text[i + 3]) &&
                    (i + 4 == text.Length || !char.IsDigit(text[i + 4])) && (i == 0 || !char.IsDigit(text[i - 1])))
                    return int.Parse(text.Substring(i, 4), CultureInfo.InvariantCulture);
            return 0;
        }

        private static int? Int(GameRecord r, string path) =>
            SeasonDataBuilder.Number(r?.Get(path + ".PropertyValue") ?? r?.Get(path)) is double d && d >= -1000 && d <= 100000 ? (int?)Math.Round(d) : null;
    }
}
