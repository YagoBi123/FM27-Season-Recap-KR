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
    ///   { date, home, away, form, raw: { len, wid, us: { all, att, def: [[shirt, name, X, Y]], pass: [[shirt, name, X, Y, total, pct, [[partner, colour, size?]]]],
    ///     thirds: [D, M, F] }, op: { same }, shots?: { us: [[zone, n, xg?]], op: [...] } } }   X/Y are FM's metres as given.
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

        // Published zone ids are 1-based, in ShotLocationPitchReference order (probe-properties.txt 13119–13160).
        // Each reference supplies SubjectStatValue and XgValue. No UI walk or unverified enum values.
        private static readonly string[] ShotZones =
        {
            "LocationOutsideBoxFarFromGoal", "LocationOutsideBoxLeftCentral", "LocationOutsideBoxLeftCornerFlag",
            "LocationOutsideBoxRightCentral", "LocationOutsideBoxRightCornerFlag", "LocationOutsideBoxWideLeft",
            "LocationOutsideBoxWideRight", "LocationPenaltyBoxLeftClose", "LocationPenaltyBoxLeftCorner",
            "LocationPenaltyBoxNearSpot", "LocationPenaltyBoxRightClose", "LocationPenaltyBoxRightCorner", "LocationSixYardBox"
        };

        private static string ShotPath(string side, string zone) => "LastFixture." + side + "ShotMap.ShotLocationPitch." + zone + ".";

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
            var combo = new Spec().Value("PassMapColourScale", "Player.Name", "PassMapSize");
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
                // Only in the post-match LastFixture read, never BuildHt or the live reader.
                foreach (var zone in ShotZones)
                {
                    string path = ShotPath(s, zone);
                    us.Value(path + "SubjectStatValue", path + "XgValue");
                }
            }
            us.Value("LastFixture.HomePassMap.TeamMatchVisualisationData.PitchLength", "LastFixture.HomePassMap.TeamMatchVisualisationData.PitchWidth");

            var spec = new Spec().Value("CurrentGameDate", "IsDuringMatch");
            // The "human" context wants the manager (a person): read him first so the lists below find him.
            spec.Lists.Add(new ListSpec { Path = "GameCurrentManager", Key = "Human", Item = new Spec { CaptureHuman = true }.Value("Name"), MaxItems = 1 });
            spec.Object(SeasonSpec.Team, us, "Us");
            return spec;
        }

        /// <summary>Turns the read into the page's record. A read with neither positions nor shot zones keeps the last good one. Never throws.</summary>
        public static void Take(GameRecord raw, Action<string> log)
        {
            try
            {
                if (string.Equals(raw?.Get("IsDuringMatch"), "True", StringComparison.OrdinalIgnoreCase)) return;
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
                int own = 0, opp = 0;
                if (club == home || club == away)
                {
                    int start = sb.Length;
                    sb.Append(",\"shots\":{\"us\":");
                    own = ShotRows(sb, us, usSide);
                    sb.Append(",\"op\":");
                    opp = ShotRows(sb, us, opSide);
                    sb.Append('}');
                    if (own + opp == 0) sb.Length = start;   // no binding answers: omit, never invent a zero
                }
                sb.Append("}}");
                bool keep = n > 0 || own + opp > 0;
                lock (Gate)
                {
                    _readFor = _played ?? date;
                    if (keep) _json = sb.ToString();
                }
                log?.Invoke("Yagobi viz: " + date + " " + home + "–" + away + ", " + n + " positions, ShotMap zones us/op "
                    + own + "/" + opp + (own + opp == 0 ? " (unavailable)" : "") + (keep ? "" : " (kept the last one)"));
            }
            catch (Exception e) { log?.Invoke("Yagobi viz read failed: " + e.Message); }
        }

        // At most 26 ASCII rows. A row with its delimiter takes at most 31 bytes
        // (2 digit zone, 10 digit count, at most 10 + 4 for xG), so the shots field fits in 1 KiB.
        private static int ShotRows(StringBuilder sb, GameRecord us, string side)
        {
            int rows = 0;
            sb.Append('[');
            for (int i = 0; i < ShotZones.Length; i++)
            {
                string path = ShotPath(side, ShotZones[i]);
                if (!Num(us.Get(path + "SubjectStatValue"), out var count) || count < 0 || count > int.MaxValue || count != Math.Truncate(count)) continue;
                if (rows++ > 0) sb.Append(',');
                sb.Append('[').Append((i + 1).ToString(CultureInfo.InvariantCulture)).Append(',')
                  .Append(((int)count).ToString(CultureInfo.InvariantCulture)).Append(',');
                sb.Append(Num(us.Get(path + "XgValue"), out var xg) && xg >= 0 && xg <= count ? F(xg, 3) : "null").Append(']');
            }
            sb.Append(']');
            return rows;
        }

        private static int Side(StringBuilder sb, GameRecord us, string side, string pre = "LastFixture.")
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
                    sb.Append('[').Append(Q(nm)).Append(',').Append(F(cs, 3));
                    if (Num(c.Get("PassMapSize"), out var size) && size >= 0 && size <= 1) sb.Append(',').Append(F(size, 3));
                    sb.Append(']');
                }
                sb.Append("]]");
            }
            string pm = pre + side + "PassMap.PassCompletionData.";
            sb.Append("],\"thirds\":[").Append(Int(us.Get(pm + "DefensiveThirdPassesCompleted"))).Append(',').Append(Int(us.Get(pm + "MiddleThirdPassesCompleted")))
              .Append(',').Append(Int(us.Get(pm + "FinalThirdPassesCompleted"))).Append("]}");
            return n;
        }

        // ── viz-ht-v1 (jacob 12-12 "히트맵이랑 패스맵은 하프타임 리포트에도"): the same maps for the RUNNING match, read once at
        // half-time (FM stopped, on FM's main thread like every read), from the root "Match" object (probe-properties: Match has
        // Home/AwayAveragePositionMap · PassMap · HeatMap). Served as "vizHt". rep-viz-v1: on for everyone, at half-time and on the
        // full-time result screen (key '|ft'); BepInEx/SeasonReview/viz-ht-off.flag turns it off. The heat-map values are unknown yet: their raw text goes to the log for the PC check.
        private static string _htJson, _htFor, _htNext;
        private static int _htTries;
        private static DateTime _htAt = DateTime.MinValue, _flagAt = DateTime.MinValue;
        private static bool _flag;
        /// <summary>Set by the plugin: BepInEx/SeasonReview/viz-ht-off.flag (Core has no BepInEx reference). rep-viz-v1 (PC 228): the read is ON
        /// for everyone now (the half-time / full-time reports draw its pass links + average places); this file turns it off.</summary>
        public static string FlagPath;

        public static string HtJson { get { lock (Gate) return _htJson; } }

        private static bool FlagOn()
        {
            var now = DateTime.UtcNow;
            if (now >= _flagAt)
            {
                _flagAt = now.AddSeconds(20);
                try { _flag = FlagPath == null || !System.IO.File.Exists(FlagPath); } catch (Exception) { _flag = true; }
            }
            return _flag;
        }

        /// <summary>A break of our live match (half-time, or the full-time result screen), not read yet for this break, at most 2 tries 30 s apart.</summary>
        public static bool HtDue(string matchKey, string period)
        {
            if (matchKey == null || !IsBreak(period)) return false;
            if (!FlagOn()) return false;
            matchKey = BreakKey(matchKey, period);
            lock (Gate)
            {
                if (matchKey != _htNext) { _htNext = matchKey; _htTries = 0; _htJson = null; }
                return _htFor != matchKey && _htTries < 2 && DateTime.UtcNow >= _htAt;
            }
        }
        /// <summary>FM's period text for the break itself ("HalfTime"), never FirstHalf / SecondHalf / ExtraTimeHalf (Fable 빌드 검수 1).</summary>
        public static bool IsHalfTime(string period) => period != null && System.Text.RegularExpressions.Regex.IsMatch(period, @"^\s*half\s*-?\s*time\s*$", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        /// <summary>rep-viz-v1: FM's full-time result screen (period "FullTime", the match still open) gets the same read once, for the 경기 끝 리포트
        /// (the after-match vizFm read only comes once FM has processed the day, after that screen).</summary>
        public static bool IsFullTime(string period) => period != null && System.Text.RegularExpressions.Regex.IsMatch(period, @"^\s*full\s*-?\s*time\s*$", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        public static bool IsBreak(string period) => IsHalfTime(period) || IsFullTime(period);
        /// <summary>The key a break's read is kept under: the match key, plus "|ft" at full time (so the half-time read does not block it).</summary>
        public static string BreakKey(string matchKey, string period) => matchKey == null ? null : IsFullTime(period) ? matchKey + "|ft" : matchKey;
        /// <summary>rep-viz-v1 (Fable): a cup tie that says FullTime at 90′ and then plays extra time / penalties reads again at its real end.</summary>
        public static void PlayOn(string period)
        {
            if (period == null || !System.Text.RegularExpressions.Regex.IsMatch(period, "extra|pen|shoot", System.Text.RegularExpressions.RegexOptions.IgnoreCase)) return;
            lock (Gate) { if (_htFor != null && _htFor.EndsWith("|ft", StringComparison.Ordinal)) _htFor = null; if (_htNext != null && _htNext.EndsWith("|ft", StringComparison.Ordinal)) _htNext = null; }   // Fable S-1: a 90′ read cut short by extra time (tries used, nothing kept) is re-armed too
        }
        public static void HtStarted() { lock (Gate) { _htTries++; _htAt = DateTime.UtcNow.AddSeconds(30); } }

        public static Spec BuildHt()
        {
            var ms = new Spec().Context("human", Spec.Human).Context("team", Spec.Self).Context("TeamRequestingReport", Spec.Self).Context("PossessionMode", 0)
                .Value("FixtureDate", "HomeTeam.Name", "AwayTeam.Name", "MatchTime");
            var pos = new Spec().Value("SquadNumber", "Player.Name", "AveragePosition.XaxisData", "AveragePosition.YaxisData");
            var combo = new Spec().Value("PassMapColourScale", "Player.Name");
            var pass = new Spec().Value("TotalPassCombinations", "PassCompletionPercentage", "PlayerMatchData.SquadNumber", "PlayerMatchData.Player.Name",
                    "PlayerMatchData.AveragePosition.XaxisData", "PlayerMatchData.AveragePosition.YaxisData")
                .List("PassCombinations", combo, 14, "PassCombinations");
            var hp = new Spec().Value("SquadNumber", "PlayerIndex", "IsSub", "Player.Name");
            foreach (var s in Sides)
            {
                string am = s + "AveragePositionMap", pm = s + "PassMap", hm = s + "HeatMap";
                foreach (var v in Views) ms.List(am + "." + v, pos, 14, s + ":" + v);
                ms.List(pm + ".SubjectTeamPlayerData", pass, 14, s + ":pass");
                ms.Value(pm + ".PassCompletionData.DefensiveThirdPassesCompleted", pm + ".PassCompletionData.MiddleThirdPassesCompleted", pm + ".PassCompletionData.FinalThirdPassesCompleted");
                ms.Value(hm + ".HeatMapXResolution", hm + ".HeatMapYResolution", hm + ".GraphType", hm + ".SubjectTeamPlayerData");
                ms.List("HeatMap" + s + "TeamPlayerList", hp, 16, s + ":heatlist");
            }
            ms.Value("HomePassMap.TeamMatchVisualisationData.PitchLength", "HomePassMap.TeamMatchVisualisationData.PitchWidth");
            var spec = new Spec().Value("CurrentGameDate");
            spec.Lists.Add(new ListSpec { Path = "GameCurrentManager", Key = "Human", Item = new Spec { CaptureHuman = true }.Value("Name"), MaxItems = 1 });
            spec.Global("Match", ms, "Us");
            return spec;
        }

        /// <summary>Half-time read → "vizHt" { key, min, home, away, weHome, raw: same shape as vizFm's raw (+ heat: raw text for the PC check) }. Never throws.</summary>
        public static void TakeHt(GameRecord raw, string matchKey, bool weHome, Action<string> log)
        {
            try
            {
                var m = raw?.Items("Us").FirstOrDefault();
                if (m == null) { log?.Invoke("Yagobi viz-ht: no match in the read"); return; }
                string home = Name(m.Get("HomeTeam.Name")), away = Name(m.Get("AwayTeam.Name"));
                string usSide = weHome ? "Home" : "Away", opSide = weHome ? "Away" : "Home";
                var sb = new StringBuilder();
                sb.Append("{\"key\":").Append(Q(matchKey)).Append(",\"min\":").Append(Q(m.Get("MatchTime"))).Append(",\"home\":").Append(Q(home)).Append(",\"away\":").Append(Q(away))
                  .Append(",\"weHome\":").Append(weHome ? "true" : "false").Append(",\"ft\":").Append(matchKey != null && matchKey.EndsWith("|ft", StringComparison.Ordinal) ? "true" : "false").Append(",\"raw\":{");
                sb.Append("\"len\":").Append(N(m.Get("HomePassMap.TeamMatchVisualisationData.PitchLength"), 105))
                  .Append(",\"wid\":").Append(N(m.Get("HomePassMap.TeamMatchVisualisationData.PitchWidth"), 68));
                int n = 0;
                sb.Append(",\"us\":"); n += Side(sb, m, usSide, "");
                sb.Append(",\"op\":"); Side(sb, m, opSide, "");
                // heat (PC check): sizes only here; FM's raw text goes to the log
                sb.Append(",\"heat\":{");
                for (int i = 0; i < 2; i++)
                {
                    string s = i == 0 ? usSide : opSide, hm = s + "HeatMap.";
                    if (i > 0) sb.Append(',');
                    sb.Append('"').Append(i == 0 ? "us" : "op").Append("\":{\"x\":").Append(Int(m.Get(hm + "HeatMapXResolution"))).Append(",\"y\":").Append(Int(m.Get(hm + "HeatMapYResolution")))
                      .Append(",\"players\":").Append(m.Items(s + ":heatlist").Count()).Append('}');
                    log?.Invoke("Yagobi viz-ht heat " + s + ": x=" + m.Get(hm + "HeatMapXResolution") + " y=" + m.Get(hm + "HeatMapYResolution") + " type=" + Cut(m.Get(hm + "GraphType"), 80)
                        + " players=" + m.Items(s + ":heatlist").Count() + " data=" + Cut(m.Get(hm + "SubjectTeamPlayerData"), 600));
                }
                sb.Append("}}}");
                lock (Gate) { if (n > 0) { _htFor = matchKey; _htJson = sb.ToString(); } }   // no positions: the second try may still get them
                log?.Invoke("Yagobi viz-ht: " + home + "–" + away + " at " + m.Get("MatchTime") + ", " + n + " positions");
            }
            catch (Exception e) { log?.Invoke("Yagobi viz-ht read failed: " + e.Message); }
        }
        private static string Cut(string s, int n) => s == null ? null : s.Length <= n ? s : s.Substring(0, n);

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
