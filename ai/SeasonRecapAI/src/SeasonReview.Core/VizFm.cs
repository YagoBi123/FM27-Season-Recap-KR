using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace SeasonReview
{
    /// <summary>
    /// viz-fm-v1 (jacob 12-07 "평균 위치 · 패스 연결 · 공격 시 / 수비 시"): FM's own post-match analysis for our last match
    /// (평균 위치 전체 · 공 소유 시 · 공 미소유 시, 패스 연결, 구역별 패스), read after a played match through the normal
    /// reader on FM's main thread (PC probe round 3: all of it answers with no analysis screen open). Read only.
    /// The page gets it as "vizFm" (app.js vizFmTick → mod-viz putFm):
    ///   { id, date, home, away, weHome, hs, as, hShots?, aShots?, gcRun?, form, raw: { len, wid, us: { all, att, def: [[shirt, name, X, Y]], pass: [[shirt, name, X, Y, total, pct, [[partner, colour, size?]]]],
    ///     thirds: [D, M, F] }, op: { same }, shots?: { us: [[zone, n, xg?]], op: [...], usRejected?: sum, opRejected?: sum } } }   X/Y are FM's metres as given.
    /// Never reflects FM's UI objects (the 12-07 probe that walked FMPassMapPanel crashed FM).
    /// </summary>
    internal static class VizFm
    {
        private static readonly object Gate = new();
        // The same fixture can be played again after a reload, including on the same day.
        private sealed record Fixture(string Career, string Save, string Start, string Club, string Day, string Home, string Away, int Hs, int As, string Run);
        private sealed record Zones(string Json, int Rows, long Total);
        private static Fixture _played, _reading;
        private static string _json, _maps;
        // At most three immutable snapshots per side of this play. A late total
        // may validate an earlier answer rather than the most recent or largest.
        private static readonly List<Zones> HomeReads = new(3), AwayReads = new(3);
        private static Zones _home, _away;
        private static long? _homeRejected, _awayRejected;
        private static int? _hShots, _aShots;
        // A partial response may contain only opponents, or only the shot grid.
        // Keep the strongest usable snapshot until all three report parts arrive.
        private const int Positions = 1, BothPhases = 2, PassLinks = 4, Ready = Positions | BothPhases | PassLinks;
        private static int _mapParts = -1; // -1 = no positions, 0 = incomplete
        private static bool _complete, _positionsQueued;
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

        private static bool Current(Fixture f) => f != null && f.Run == LiveMatch.GcRun(f.Day, f.Home, f.Away);
        public static string Json { get { lock (Gate) return _json != null && Current(_played) ? _json : null; } }

        private static int? Count(string s) => Num(s, out var n) && n >= 0 && n <= int.MaxValue && n == Math.Truncate(n) ? (int)n : null;
        private static bool Conflict(int? a, int? b) => a.HasValue && b.HasValue && a != b;
        private static string Day(DateTime? day) => day?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

        // SeasonData.Matches is in date order and includes completed fixtures with both scores.
        // Only take totals from a separately read LastFixture if all identifying values agree.
        public static void SawPlayed(SeasonData data)
        {
            var m = data.Matches?.LastOrDefault(x => x?.Date != null);
            Fixture next = null;
            int? homeShots = null, awayShots = null;
            if (m != null && data.Club != null && m.Opponent != null && data.Club != m.Opponent)
            {
                string day = Day(m.Date), home = m.Home ? data.Club : m.Opponent, away = m.Home ? m.Opponent : data.Club;
                next = new Fixture(data.Career, data.SaveName, data.CareerStart, data.Club, day, home, away, m.Home ? m.GoalsFor : m.GoalsAgainst,
                    m.Home ? m.GoalsAgainst : m.GoalsFor, LiveMatch.GcRun(day, home, away));
                var last = data.LastMatchRaw;
                if (last != null && SeasonDataBuilder.Bool(last.Get("HasResult")) && !SeasonDataBuilder.Bool(last.Get("IsLiveMatch"))
                    && Day(SeasonDataBuilder.Date(last.Get("FixtureDate"))) == day
                    && Name(last.Get("HomeTeam.Name")) == home && Name(last.Get("AwayTeam.Name")) == away
                    && Count(last.Get("HomeScore")) == next.Hs && Count(last.Get("AwayScore")) == next.As)
                {
                    homeShots = Count(last.Get("Stats.TotalShots")) ?? Count(last.Get("HomeShots"));
                    awayShots = Count(last.Get("StatsAway.TotalShots")) ?? Count(last.Get("AwayShots"));
                }
            }
            lock (Gate)
            {
                if (next == _played && !Conflict(homeShots, _hShots) && !Conflict(awayShots, _aShots))
                {
                    if ((homeShots == null || _hShots.HasValue) && (awayShots == null || _aShots.HasValue)) return;
                    // A previously unknown total is not a new fixture. Revalidate any
                    // partial grid without resetting the retry budget or dropping the maps.
                    _hShots ??= homeShots;
                    _aShots ??= awayShots;
                    Refresh(next);
                    return;
                }
                _played = next;
                _hShots = homeShots; _aShots = awayShots;
                _json = _maps = null;
                _mapParts = -1;
                HomeReads.Clear();
                AwayReads.Clear();
                _home = _away = null;
                _homeRejected = _awayRejected = null;
                _complete = _positionsQueued = false;
                _tries = 0;
                _next = DateTime.MinValue;
            }
        }

        /// <summary>Only after the match. Keep the existing three-attempt ceiling and one-minute spacing.</summary>
        public static bool Due
        {
            get { lock (Gate) return !_complete && _tries < 3 && DateTime.UtcNow >= _next && Current(_played); }
        }

        public static void Started()
        {
            lock (Gate)
            {
                if (!ReferenceEquals(_played, _reading)) return;
                _tries++;
                _next = DateTime.UtcNow.AddSeconds(60);
            }
        }

        public static Spec Build()
        {
            bool zonesOnly;
            lock (Gate) { _reading = _played; zonesOnly = _mapParts == Ready; }
            var us = new Spec().Context("team", Spec.Self).Context("human", Spec.Human).Context("TeamRequestingReport", Spec.Self)
                .Value("Name", "LastFixture.FixtureDate", "LastFixture.HomeTeam.Name", "LastFixture.AwayTeam.Name",
                    "LastFixture.HasResult", "LastFixture.IsLiveMatch", "LastFixture.HomeScore", "LastFixture.AwayScore",
                    "LastFixture.HomeShots", "LastFixture.AwayShots");
            if (!zonesOnly)
            {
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
                }
                us.Value("LastFixture.HomePassMap.TeamMatchVisualisationData.PitchLength", "LastFixture.HomePassMap.TeamMatchVisualisationData.PitchWidth");
            }
            foreach (var s in Sides)
            {
                // Only in the post-match LastFixture read, never BuildHt or the live reader.
                foreach (var zone in ShotZones)
                {
                    string path = ShotPath(s, zone);
                    us.Value(path + "SubjectStatValue", path + "XgValue");
                }
            }

            var spec = new Spec().Value("CurrentGameDate", "IsDuringMatch");
            // The "human" context wants the manager (a person): read him first so the lists below find him.
            spec.Lists.Add(new ListSpec { Path = "GameCurrentManager", Key = "Human", Item = new Spec { CaptureHuman = true }.Value("Name"), MaxItems = 1 });
            spec.Object(SeasonSpec.Team, us, "Us");
            return spec;
        }

        // An empty or stale answer is not completion. A later attempt can supply the other
        // team, but never combine individual zones from two snapshots of the same side.
        public static void Take(GameRecord raw, Action<string> log)
        {
            try
            {
                Fixture f;
                lock (Gate) f = _reading;
                if (!Current(f) || SeasonDataBuilder.Bool(raw?.Get("IsDuringMatch"))) return;
                var us = raw?.Items("Us").FirstOrDefault();
                if (us == null || Name(us.Get("Name")) != f.Club || Name(us.Get("LastFixture.HomeTeam.Name")) != f.Home
                    || Name(us.Get("LastFixture.AwayTeam.Name")) != f.Away || Day(SeasonDataBuilder.Date(us.Get("LastFixture.FixtureDate"))) != f.Day
                    || SeasonDataBuilder.Bool(us.Get("LastFixture.IsLiveMatch")) || string.Equals(us.Get("LastFixture.HasResult")?.Trim(), "False", StringComparison.OrdinalIgnoreCase)
                    || Count(us.Get("LastFixture.HomeScore")) != f.Hs || Count(us.Get("LastFixture.AwayScore")) != f.As)
                {
                    log?.Invoke("Yagobi viz: LastFixture is not the expected result for " + f.Day);
                    return;
                }
                bool weHome = f.Home == f.Club;
                int? h = Count(us.Get("LastFixture.HomeShots")), a = Count(us.Get("LastFixture.AwayShots"));
                var home = ShotRows(us, "Home");
                var away = ShotRows(us, "Away");
                var sb = new StringBuilder();
                sb.Append("\"len\":").Append(N(us.Get("LastFixture.HomePassMap.TeamMatchVisualisationData.PitchLength"), 105))
                  .Append(",\"wid\":").Append(N(us.Get("LastFixture.HomePassMap.TeamMatchVisualisationData.PitchWidth"), 68));
                sb.Append(",\"us\":");
                int n = Side(sb, us, weHome ? "Home" : "Away");
                sb.Append(",\"op\":");
                n += Side(sb, us, weHome ? "Away" : "Home");
                int parts = n == 0 ? -1 : MapParts(us, weHome ? "Home" : "Away");
                bool changed = false;
                string note, positions = null;
                SeasonData source = null;
                lock (Gate)
                {
                    if (!ReferenceEquals(f, _played) || !Current(f)) return;
                    if (Conflict(h, _hShots) || Conflict(a, _aShots)) note = "LastFixture shot totals changed";
                    else
                    {
                        _hShots ??= h;
                        _aShots ??= a;
                        if (home != null) HomeReads.Add(home);
                        if (away != null) AwayReads.Add(away);
                        // A zones-only retry has no position rows. Never erase a better
                        // map, or combine incompatible partial snapshots.
                        if (_maps == null || parts >= 0 && (_mapParts <= 0 || (parts & _mapParts) == _mapParts))
                        {
                            _maps = sb.ToString();
                            _mapParts = parts;
                        }
                        string previous = _json;
                        Refresh(f);
                        changed = _json != previous;
                        // A zones-only retry has no new positions. Wait for both phases or the last existing retry.
                        if (!_positionsQueued && _mapParts >= Positions && ((_mapParts & BothPhases) != 0 || _tries >= 3))
                        {
                            source = LiveHub.LastSeasonData;
                            if (source?.LastMatchRaw != null && source.Career == f.Career && source.Club == f.Club &&
                                source.SaveName == f.Save && source.CareerStart == f.Start)
                            {
                                positions = _json;
                                _positionsQueued = true;
                            }
                        }
                        note = "LastFixture positions " + n + ", ShotMap home/away rows:sum/total " + Summary(home, _hShots) + " " + Summary(away, _aShots)
                            + ", accepted rows " + (_home?.Rows ?? 0) + "/" + (_away?.Rows ?? 0)
                            + (_homeRejected.HasValue ? ", rejected home sum " + _homeRejected.Value : "")
                            + (_awayRejected.HasValue ? ", rejected away sum " + _awayRejected.Value : "") + ", attempt " + _tries;
                    }
                }
                // LiveHub publishes under its own lock and reads VizFm.Json. Never invert that order.
                if (positions != null) PositionReports.Record(source, positions);
                if (changed) LiveHub.VizChanged();
                log?.Invoke("Yagobi viz: " + f.Day + " " + f.Home + "–" + f.Away + " " + f.Hs + "-" + f.As + ", " + note);
            }
            catch (Exception e) { log?.Invoke("Yagobi viz read failed: " + e.Message); }
        }

        // Use the same seven-player minimum as mod-viz.fromFm / repAvg.
        private static int MapParts(GameRecord us, string side)
        {
            bool Enough(int view) => us.Items(side + ":" + Views[view]).Count(p =>
                Num(p.Get("SquadNumber"), out _) && Num(p.Get("AveragePosition.XaxisData"), out _)
                && Num(p.Get("AveragePosition.YaxisData"), out _)) >= 7;
            if (!Enough(0)) return 0;
            int parts = Positions;
            if (Enough(1) && Enough(2)) parts |= BothPhases;
            var pass = us.Items(side + ":pass");
            if (pass.Count > 1)
            {
                var names = new HashSet<string>(pass.Where(p => Num(p.Get("PlayerMatchData.SquadNumber"), out _))
                    .Select(p => Name(p.Get("PlayerMatchData.Player.Name"))).Where(s => s != null), StringComparer.Ordinal);
                if (pass.Any(p => names.Contains(Name(p.Get("PlayerMatchData.Player.Name"))) &&
                    p.Items("PassCombinations").Any(c => names.Contains(Name(c.Get("Player.Name")))))) parts |= PassLinks;
            }
            return parts;
        }

        // Gate is held. SawPlayed runs during a full publication, while Take signals
        // a changed partial response after releasing the lock.
        private static void Refresh(Fixture f)
        {
            _home = Choose(HomeReads, _hShots, out _homeRejected);
            _away = Choose(AwayReads, _aShots, out _awayRejected);
            _complete = _mapParts == Ready && Complete(_home, _hShots) && Complete(_away, _aShots);
            // Publish a verified fixture even when both analysis maps are absent.
            // A dashboard following this play can still have candidate shots.
            _json = _maps != null && (_mapParts >= 0 || _home != null || _away != null || _homeRejected.HasValue || _awayRejected.HasValue
                || f.Run != null && (_hShots > 0 || _aShots > 0 || LiveMatch.ShotResult(f.Run, f.Hs, f.As) != null))
                ? Pack(f, f.Home == f.Club, _maps) : null;
        }

        private static string Summary(Zones z, int? total) => (z == null ? "-:-" : z.Rows + ":" + z.Total) + "/" + (total?.ToString() ?? "-");
        private static bool Complete(Zones z, int? total) => z != null && (z.Rows == ShotZones.Length || z.Total == total.GetValueOrDefault(-1));
        private static bool Valid(Zones z, int? total) => z != null && (z.Total > 0 || total == 0)
            && (!total.HasValue || (z.Total <= total.Value && (z.Rows < ShotZones.Length || z.Total == total.Value
                // zone-gap-v1 (PC 36bfab88: opp 구역 15 vs 슈팅 16): FM leaves a shot or two out of its 13 zones (e.g. a penalty).
                // A full read that is only a little short is kept; the page shows '구역 15/16'.
                || total.Value - z.Total <= Math.Max(2, total.Value / 7))));
        private static Zones Choose(List<Zones> reads, int? total, out long? rejected)
        {
            Zones best = null;
            rejected = null;
            foreach (var z in reads)
            {
                if (!Valid(z, total))
                {
                    // An empty answer or a few zero rows do not prove a mismatch.
                    if (total is int n && (z.Total > n || (z.Rows == ShotZones.Length && z.Total < n)))
                        rejected = z.Total;
                    continue;
                }
                if (best == null || z.Rows == ShotZones.Length ||
                    (best.Rows < ShotZones.Length && (z.Total > best.Total || (z.Total == best.Total && z.Rows >= best.Rows))))
                    best = z;
            }
            if (best != null) rejected = null;
            return best;
        }

        // One compact, flat identity shared by the live and archived dashboards. Counts
        // stay in home/away order. Only the user-facing map arrays are in us/op order.
        private static string Pack(Fixture f, bool weHome, string maps)
        {
            static string I(int? n) => n?.ToString(CultureInfo.InvariantCulture) ?? "null";
            var sb = new StringBuilder();
            sb.Append("{\"id\":").Append(Q(f.Day + "|" + f.Home + "|" + f.Away))
              .Append(",\"date\":").Append(Q(f.Day)).Append(",\"home\":").Append(Q(f.Home)).Append(",\"away\":").Append(Q(f.Away))
              .Append(",\"weHome\":").Append(weHome ? "true" : "false").Append(",\"hs\":").Append(I(f.Hs)).Append(",\"as\":").Append(I(f.As))
              .Append(",\"hShots\":").Append(I(_hShots)).Append(",\"aShots\":").Append(I(_aShots));
            if (f.Run != null) sb.Append(",\"gcRun\":").Append(Q(f.Run));
            sb.Append(",\"form\":\"\",\"raw\":{").Append(maps);
            // Compact, transient input for reconciliation. The browser's archived
            // roster may lack the woodwork field, or arrive after this publication.
            var result = LiveMatch.ShotResult(f.Run, f.Hs, f.As);
            if (result != null)
            {
                string Rows(List<LiveMatch.Man> team) => "[" + string.Join(",", (team ?? new List<LiveMatch.Man>())
                    .Where(p => p?.no > 0 && p.shots > 0)
                    .Select(p => "[" + I(p.no) + "," + I(p.shots) + "," + I(p.onTarget) + "," + I(p.woodwork) + "," + I(p.goals) + "]")) + "]";
                sb.Append(",\"shotMen\":{\"h\":").Append(Rows(result.hMen)).Append(",\"a\":").Append(Rows(result.aMen)).Append('}');
            }
            if (_home != null || _away != null || _homeRejected.HasValue || _awayRejected.HasValue)
            {
                sb.Append(",\"shots\":{\"us\":").Append((weHome ? _home : _away)?.Json ?? "[]")
                  .Append(",\"op\":").Append((weHome ? _away : _home)?.Json ?? "[]");
                if ((weHome ? _homeRejected : _awayRejected) is long us)
                    sb.Append(",\"usRejected\":").Append(us.ToString(CultureInfo.InvariantCulture));
                if ((weHome ? _awayRejected : _homeRejected) is long op)
                    sb.Append(",\"opRejected\":").Append(op.ToString(CultureInfo.InvariantCulture));
                sb.Append('}');
            }
            return sb.Append("}}").ToString();
        }

        // No missing count becomes a zero. A known count can still have unknown xG.
        private static Zones ShotRows(GameRecord us, string side)
        {
            int rows = 0;
            long sum = 0;
            var sb = new StringBuilder("[");
            for (int i = 0; i < ShotZones.Length; i++)
            {
                string path = ShotPath(side, ShotZones[i]);
                if (Count(us.Get(path + "SubjectStatValue")) is not int count) continue;
                if (rows++ > 0) sb.Append(',');
                sum += count;
                sb.Append('[').Append((i + 1).ToString(CultureInfo.InvariantCulture)).Append(',')
                  .Append(count.ToString(CultureInfo.InvariantCulture)).Append(',');
                sb.Append(Num(us.Get(path + "XgValue"), out var xg) && xg >= 0 && xg <= count ? F(xg, 3) : "null").Append(']');
            }
            return rows == 0 ? null : new Zones(sb.Append(']').ToString(), rows, sum);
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
        private static string _htJson, _htFor, _htNext, _htRun;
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
            // BreakKey is public and stays unchanged. Scope the cache to the play
            // as well, including a replay of the same fixture after reloading.
            var play = LiveMatch.ClipNow;
            string run = play.HasValue && play.Value.Key == matchKey ? play.Value.Run : null;
            matchKey = BreakKey(matchKey, period);
            lock (Gate)
            {
                if (matchKey != _htNext || _htRun != run)
                {
                    if (_htRun != run) _htFor = null;
                    _htRun = run; _htNext = matchKey; _htTries = 0; _htJson = null;
                }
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

        /// <summary>Half-time read → "vizHt" { key, gcRun?, min, home, away, weHome, raw: same shape as vizFm's raw (+ heat: raw text for the PC check) }. Never throws.</summary>
        public static void TakeHt(GameRecord raw, string matchKey, bool weHome, Action<string> log)
        {
            try
            {
                var m = raw?.Items("Us").FirstOrDefault();
                if (m == null) { log?.Invoke("Yagobi viz-ht: no match in the read"); return; }
                string home = Name(m.Get("HomeTeam.Name")), away = Name(m.Get("AwayTeam.Name"));
                var play = LiveMatch.ClipNow;
                bool ft = matchKey != null && matchKey.EndsWith("|ft", StringComparison.Ordinal);
                var day = Day(SeasonDataBuilder.Date(m.Get("FixtureDate")));
                if (day != null && home != null && away != null &&
                    home + "|" + away + "|" + day + (ft ? "|ft" : "") != matchKey) return;
                string run;
                lock (Gate) { if (_htNext != matchKey) return; run = _htRun; }
                if (run != null && (!play.HasValue || play.Value.Run != run || play.Value.Key + (ft ? "|ft" : "") != matchKey)) return;
                string usSide = weHome ? "Home" : "Away", opSide = weHome ? "Away" : "Home";
                var sb = new StringBuilder();
                sb.Append('{');
                if (run != null) sb.Append("\"gcRun\":").Append(Q(run)).Append(',');
                sb.Append("\"key\":").Append(Q(matchKey)).Append(",\"min\":").Append(Q(m.Get("MatchTime"))).Append(",\"home\":").Append(Q(home)).Append(",\"away\":").Append(Q(away))
                  .Append(",\"weHome\":").Append(weHome ? "true" : "false").Append(",\"ft\":").Append(ft ? "true" : "false").Append(",\"raw\":{");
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
