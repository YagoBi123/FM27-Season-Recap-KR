using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace SeasonReview
{
    /// <summary>
    /// viz-fm-v1 (jacob 12-07 "평균 위치 · 패스 연결 · 공격 시 / 수비 시"): FM's own post-match analysis for our last match
    /// (평균 위치 전체 · 공 소유 시 · 공 미소유 시, 패스 연결, 구역별 패스), read once per played match through the normal
    /// reader on FM's main thread (PC probe round 3: all of it answers with no analysis screen open). Read only.
    /// The page gets it as "vizFm" (app.js vizFmTick → mod-viz putFm):
    ///   { date, home, away, form, raw: { len, wid, us: { all, att, def: [[shirt, name, X, Y]], pass: [[shirt, name, X, Y, total, pct, [[partner, colour]]]],
    ///     thirds: [D, M, F] }, op: { same } } }   X/Y are FM's metres as given.
    /// Never reflects FM's UI objects (the 12-07 probe that walked FMPassMapPanel crashed FM).
    /// </summary>
    internal static class VizFm
    {
        private static readonly object Gate = new();
        private static string _json;          // last good record, served as "vizFm"
        private static string _played;        // date of our latest played match (from the season read)
        private static string _readFor;       // the match date the last read was for
        private static DateTime _next = DateTime.MinValue;
        private static int _tries;

        private static readonly string[] Sides = { "Home", "Away" };
        private static readonly string[] Views = { "CombinedPlayerData", "InPossessionPlayerData", "OutOfPossessionPlayerData" };
        private static readonly string[] Keys = { "all", "att", "def" };

        public static string Json { get { lock (Gate) return _json; } }

        /// <summary>From the season read: the newest played match date (yyyy-MM-dd).</summary>
        public static void SawPlayed(DateTime? day)
        {
            if (day == null) return;
            var k = day.Value.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            lock (Gate) { if (k != _played) { _played = k; _tries = 0; } }
        }

        /// <summary>A read is due: a played match we have not read yet; at most 3 tries per match, 60 s apart.</summary>
        public static bool Due
        {
            get
            {
                lock (Gate) return _played != null && _played != _readFor && _tries < 3 && DateTime.UtcNow >= _next;
            }
        }

        public static void Started() { lock (Gate) { _tries++; _next = DateTime.UtcNow.AddSeconds(60); } }

        public static Spec Build()
        {
            var us = new Spec().Context("team", Spec.Self).Context("human", Spec.Human).Context("TeamRequestingReport", Spec.Self)
                .Value("Name", "LastFixture.FixtureDate", "LastFixture.HomeTeam.Name", "LastFixture.AwayTeam.Name");
            var pos = new Spec().Value("SquadNumber", "Player.Name", "AveragePosition.XaxisData", "AveragePosition.YaxisData");
            var combo = new Spec().Value("PassMapColourScale", "Player.Name");
            var pass = new Spec().Value("TotalPassCombinations", "PassCompletionPercentage", "PlayerMatchData.SquadNumber", "PlayerMatchData.Player.Name",
                    "PlayerMatchData.AveragePosition.XaxisData", "PlayerMatchData.AveragePosition.YaxisData")
                .List("PassCombinations", combo, 14, "PassCombinations");
            foreach (var s in Sides)
            {
                string am = "LastFixture." + s + "AveragePositionMap", pm = "LastFixture." + s + "PassMap";
                foreach (var v in Views) us.List(am + "." + v, pos, 14, s + ":" + v);
                us.List(pm + ".SubjectTeamPlayerData", pass, 14, s + ":pass");
                us.Value(pm + ".PassCompletionData.DefensiveThirdPassesCompleted", pm + ".PassCompletionData.MiddleThirdPassesCompleted",
                    pm + ".PassCompletionData.FinalThirdPassesCompleted");
            }
            us.Value("LastFixture.HomePassMap.TeamMatchVisualisationData.PitchLength", "LastFixture.HomePassMap.TeamMatchVisualisationData.PitchWidth");

            var spec = new Spec().Value("CurrentGameDate", "IsDuringMatch");
            // The "human" context wants the manager (a person): read him first so the lists below find him.
            spec.Lists.Add(new ListSpec { Path = "GameCurrentManager", Key = "Human", Item = new Spec { CaptureHuman = true }.Value("Name"), MaxItems = 1 });
            spec.Object(SeasonSpec.Team, us, "Us");
            return spec;
        }

        /// <summary>Turns the read into the page's record. A read with no positions keeps the last good one. Never throws.</summary>
        public static void Take(GameRecord raw, Action<string> log)
        {
            try
            {
                var us = raw?.Items("Us").FirstOrDefault();
                if (us == null) { log?.Invoke("Yagobi viz: no team in the read"); return; }
                string club = Name(us.Get("Name")), home = Name(us.Get("LastFixture.HomeTeam.Name")), away = Name(us.Get("LastFixture.AwayTeam.Name"));
                string date = GameText.TryParseGameDate(us.Get("LastFixture.FixtureDate"), out var dd) ? dd.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) : null;
                if (date == null || home == null || away == null) { log?.Invoke("Yagobi viz: no last match"); return; }
                bool weHome = club != null ? club == home : true;
                string usSide = weHome ? "Home" : "Away", opSide = weHome ? "Away" : "Home";

                var sb = new StringBuilder();
                sb.Append("{\"date\":").Append(Q(date)).Append(",\"home\":").Append(Q(home)).Append(",\"away\":").Append(Q(away)).Append(",\"form\":\"\",\"raw\":{");
                sb.Append("\"len\":").Append(N(us.Get("LastFixture.HomePassMap.TeamMatchVisualisationData.PitchLength"), 105))
                  .Append(",\"wid\":").Append(N(us.Get("LastFixture.HomePassMap.TeamMatchVisualisationData.PitchWidth"), 68));
                int n = 0;
                sb.Append(",\"us\":"); n += Side(sb, us, usSide);
                sb.Append(",\"op\":"); Side(sb, us, opSide);
                sb.Append("}}");
                lock (Gate)
                {
                    _readFor = _played ?? date;
                    if (n > 0) _json = sb.ToString();
                }
                log?.Invoke("Yagobi viz: " + date + " " + home + "–" + away + ", " + n + " positions" + (n > 0 ? "" : " (kept the last one)"));
            }
            catch (Exception e) { log?.Invoke("Yagobi viz read failed: " + e.Message); }
        }

        private static int Side(StringBuilder sb, GameRecord us, string side)
        {
            int n = 0;
            sb.Append('{');
            for (int i = 0; i < Views.Length; i++)
            {
                if (i > 0) sb.Append(',');
                sb.Append('"').Append(Keys[i]).Append("\":[");
                bool first = true;
                foreach (var p in us.Items(side + ":" + Views[i]))
                {
                    string x = p.Get("AveragePosition.XaxisData"), y = p.Get("AveragePosition.YaxisData");
                    if (!Num(x, out var xv) || !Num(y, out var yv)) continue;
                    if (!first) sb.Append(','); first = false; n++;
                    sb.Append('[').Append(Int(p.Get("SquadNumber"))).Append(',').Append(Q(Name(p.Get("Player.Name")))).Append(',').Append(F(xv)).Append(',').Append(F(yv)).Append(']');
                }
                sb.Append(']');
            }
            sb.Append(",\"pass\":[");
            bool f2 = true;
            foreach (var p in us.Items(side + ":pass"))
            {
                if (!f2) sb.Append(','); f2 = false;
                Num(p.Get("PlayerMatchData.AveragePosition.XaxisData"), out var px); Num(p.Get("PlayerMatchData.AveragePosition.YaxisData"), out var py);
                sb.Append('[').Append(Int(p.Get("PlayerMatchData.SquadNumber"))).Append(',').Append(Q(Name(p.Get("PlayerMatchData.Player.Name")))).Append(',')
                  .Append(F(px)).Append(',').Append(F(py)).Append(',').Append(Int(p.Get("TotalPassCombinations"))).Append(',').Append(Int(p.Get("PassCompletionPercentage"))).Append(",[");
                bool f3 = true;
                foreach (var c in p.Items("PassCombinations"))
                {
                    var nm = Name(c.Get("Player.Name")); if (nm == null) continue;
                    if (!f3) sb.Append(','); f3 = false;
                    Num(c.Get("PassMapColourScale"), out var cs);
                    sb.Append('[').Append(Q(nm)).Append(',').Append(F(cs, 3)).Append(']');
                }
                sb.Append("]]");
            }
            string pm = "LastFixture." + side + "PassMap.PassCompletionData.";
            sb.Append("],\"thirds\":[").Append(Int(us.Get(pm + "DefensiveThirdPassesCompleted"))).Append(',').Append(Int(us.Get(pm + "MiddleThirdPassesCompleted")))
              .Append(',').Append(Int(us.Get(pm + "FinalThirdPassesCompleted"))).Append("]}");
            return n;
        }

        // same cleaner as LiveMatch/SeasonData so team and player names stay byte-identical across d.liveMatch and d.vizFm
        private static string Name(string raw) => string.IsNullOrWhiteSpace(raw) ? null : SeasonDataBuilder.Text(raw);
        private static bool Num(string s, out double v) { v = 0; return s != null && double.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out v) && !double.IsNaN(v) && !double.IsInfinity(v); }
        private static string F(double v, int dp = 2) => Math.Round(v, dp).ToString("0.###", CultureInfo.InvariantCulture);
        private static string N(string s, double dflt) => F(Num(s, out var v) && v > 0 ? v : dflt, 1);
        private static string Int(string s) => Num(s, out var v) ? ((long)Math.Round(v)).ToString(CultureInfo.InvariantCulture) : "null";
        private static string Q(string s)
        {
            if (s == null) return "null";
            var sb = new StringBuilder("\"");
            foreach (var ch in s)
            {
                if (ch == '"' || ch == '\\') sb.Append('\\').Append(ch);
                else if (ch < 0x20) sb.Append("\\u").Append(((int)ch).ToString("x4"));
                else if (ch == '<') sb.Append("\\u003c");
                else sb.Append(ch);
            }
            return sb.Append('"').ToString();
        }
    }
}
