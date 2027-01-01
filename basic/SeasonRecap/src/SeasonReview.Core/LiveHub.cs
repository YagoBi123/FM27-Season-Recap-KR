using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.Unicode;
using System.Threading.Tasks;

namespace SeasonReview
{
    /// <summary>
    /// Yagobi: the latest season read, kept for the dashboard. Every read the mod already does
    /// (the panel, the report hotkey, the achievement check, the season-end review) and the live
    /// refresh publish here; the local server only hands out what was published. Nothing here
    /// touches the game or Unity, and nothing throws to the caller.
    /// </summary>
    internal static partial class LiveHub
    {
        private static readonly object Gate = new();
        // Guarded by Gate, like _json. No reference to a live game object.
        // A compact read of a new file precedes its real history and analysis.
        internal static bool _awaitFileDetail;
        internal static SeasonData _meritSnapshot;
        internal static MeritWire _meritWire;
        private static bool MeritBlocked() =>
            _json == null || _meritSnapshot == null ||
            (_matchJson != null && DateTime.UtcNow - _matchAt < TimeSpan.FromMinutes(2));

        internal static string MeritJson()
        {
            MeritWire wire;
            lock (Gate)
            {
                if (MeritBlocked()) return "{}";
                if (_meritWire == null || !ReferenceEquals(_meritWire.Stats, _statsJson))
                    _meritWire = new MeritWire(_meritSnapshot, _statsJson);
                wire = _meritWire;
            }
            // Parsing and assignment can take time. Never hold the publication
            // lock across them or return an old career if the snapshot changed.
            string json = wire.Body.Value;
            lock (Gate)
                return !MeritBlocked() && ReferenceEquals(wire, _meritWire) &&
                    ReferenceEquals(wire.Stats, _statsJson) ? json : "{}";
        }
        private static string _json, _html;
        private static DateTime? _peekDay;   // fm-day-v1: FM's day from the main-thread peek in TryLiveRefresh
        private static long _version, _htmlVersion;
        // live-part-v1: moves with everything but a match tick; starts from the clock so a new FM never repeats the last one's numbers
        // (the Yagobi window outlives FM and keeps the old full answer under its fv)
        private static long _fullVersion = DateTimeOffset.UtcNow.ToUnixTimeSeconds() * 1000;
        private static ReportArtwork _art;
        private static Dictionary<string, ArtworkImage> _facesByName;
        private static Dictionary<string, (int Goals, int Assists)> _seasonByName;
        private static Dictionary<string, string> _posByName;
        private static List<(string Date, int Month, string Opp, int Us, int Them)> _h2hResults;
        private static Dictionary<string, (string Name, int Goals)> _oppTopScorers;   // jacob 12-14 '등번호보다 포지션': the in-FM player board's first column   // Fable FIX-2: the scorer card's 시즌 골/도움 tile
        private static Dictionary<string, ScorerBoards> _scorerBoards;
        private static string _scorerDivision, _scorerClubLong;
        private static string _division;
        private static DateTime? _gameDate;
        private static DateTime _published = DateTime.MinValue, _clientSeen = DateTime.MinValue, _refreshStarted = DateTime.MinValue;
        private static volatile bool _refreshRequested;
        private static readonly ConcurrentDictionary<string, byte[]> Pictures = new(StringComparer.Ordinal);

        /// <summary>The mod's version, shown in the dashboard (set by the plugin).</summary>
        internal static string ModVersion;

        /// <summary>v5.17.4: why the dashboard may never get data on this PC, for the waiting screen:
        /// "dup" (another copy of the mod took its place), "oldloader" (an old BepInEx), "paths" (the game ignored
        /// the names asked for). Code, a '|' and a detail. Null when nothing is known to be wrong.</summary>
        public static volatile string Problem;

        /// <summary>Problem as a JSON field for /api/version (",\"problem\":\"…\"", or empty).</summary>
        public static string ProblemField()
        {
            var p = Problem;
            if (string.IsNullOrEmpty(p)) return "";
            var sb = new System.Text.StringBuilder(",\"problem\":\"");
            foreach (char c in p)
            {
                if (c == '"' || c == '\\') sb.Append('\\').Append(c);
                else if (c < ' ') sb.Append(' ');
                else if (c > 126) sb.Append("\\u").Append(((int)c).ToString("x4"));
                else sb.Append(c);
            }
            return sb.Append('"').ToString();
        }

        /// <summary>Loads the picture decoder before pictures are made small (set by the plugin).</summary>
        internal static Action BeforePictures;
        // lab-face-v1
        internal static bool MatchOn { get { lock (Gate) return _matchJson != null && DateTime.UtcNow - _matchAt < TimeSpan.FromMinutes(2); } }
        internal static void PictureDecoder() => BeforePictures?.Invoke();

        /// <summary>feed-v1: an overlay edition reads for itself; there is no dashboard to ask.</summary>
        internal static bool AlwaysRead;
        /// <summary>A dashboard has asked for something within the last 90 seconds.</summary>
        public static bool ClientActive
        {
            get { if (AlwaysRead) return true; lock (Gate) return DateTime.UtcNow - _clientSeen < TimeSpan.FromSeconds(90); }
        }

        public static long Version { get { lock (Gate) return _version; } }
        /// <summary>live-part-v1 (lightness pass 12-11): moves on every change except a match tick. While it stays, a page that has the
        /// full answer asks only <see cref="MatchPart"/> (a few KB) instead of the whole ~0.7 MB payload every second, for every window.</summary>
        public static long FullVersion { get { lock (Gate) return _fullVersion; } }
        /// <summary>live-part-v1: the parts of <see cref="Json"/> that change without <see cref="FullVersion"/> moving.</summary>
        public static string MatchPart
        {
            get
            {
                lock (Gate)
                {
                    bool match = _matchJson != null && DateTime.UtcNow - _matchAt < TimeSpan.FromMinutes(2);
                    string viz = null;
                    try { if (!_awaitFileDetail) viz = VizFm.Json; } catch (Exception) { }
                    string vht = null; try { if (!_awaitFileDetail && match && VizFm.IsBreak(LiveMatch.PeriodNow)) vht = VizFm.HtJson; } catch (Exception) { }   // only during a break (the page keeps it as state.vizHt) · rep-viz-v2 (PC 228b: the HT/FT reads ran, but the page reads ?m=1 in a match, which had no vizHt)
                    string fmDay = _peekDay is DateTime pd && (_gameDate == null || pd.Date > _gameDate.Value.Date) ? pd.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) : null;
                    return "{\"version\":" + _version.ToString(CultureInfo.InvariantCulture) + ",\"fv\":" + _fullVersion.ToString(CultureInfo.InvariantCulture)
                        + ",\"liveMatch\":" + (match ? _matchJson : "null") + ",\"vizFm\":" + (viz ?? "null") + ",\"vizHt\":" + (vht ?? "null") + ",\"fmDay\":" + (fmDay != null ? "\"" + fmDay + "\"" : "null") + "}";
                }
            }
        }
        /// <summary>The game date of the last published read (hold-v1 compares FM's screen date with it).</summary>
        public static DateTime? GameDate { get { lock (Gate) return _gameDate; } }
        /// <summary>v5.18.6: the match screen's flags as a JSON object (MatchFlagsJson), sent with /api/version so the
        /// window switch hears of a 3D clip within a fifth of a second. Null outside a match.</summary>
        public static volatile string Flags;
        private static long _flagsSeq;
        /// <summary>laliga-cast-v1: 1 = FM shows the pitch, 0 = its board of figures between two clips, -1 = not known. GrassAt: when it was read (TickCount64).</summary>
        public static volatile int Grass = -1;
        public static long GrassAt;
        internal static int OnGrass(string overview, string highlight) => overview == "True" || highlight == "False" ? 0 : overview == "False" || highlight == "True" ? 1 : -1;
        public static void PublishFlags(string time, string ovw, string hl, string rep, string play, string com, string ban, string cs, string ms)
        {
            static string B(string v) => v == "True" ? "1" : v == "False" ? "0" : "null";
            static string N(string v) => long.TryParse(v, System.Globalization.NumberStyles.Integer, System.Globalization.CultureInfo.InvariantCulture, out var n) ? n.ToString(System.Globalization.CultureInfo.InvariantCulture) : "null";
            string t = time == null ? "null" : "\"" + time.Replace("\\", "").Replace("\"", "") + "\"";
            long seq = System.Threading.Interlocked.Increment(ref _flagsSeq);
            Grass = OnGrass(ovw, hl); System.Threading.Volatile.Write(ref GrassAt, Environment.TickCount64);
            Slice = long.TryParse(cs, System.Globalization.NumberStyles.Integer, System.Globalization.CultureInfo.InvariantCulture, out var sl) ? (int)sl : -1;
            LiveMatch.ObserveFlags(time, play, rep, ovw);
            Flags = "{\"n\":" + seq + ",\"t\":" + t + ",\"o\":" + B(ovw) + ",\"h\":" + B(hl) + ",\"r\":" + B(rep) + ",\"p\":" + B(play)
                + ",\"c\":" + B(com) + ",\"b\":" + B(ban) + ",\"cs\":" + N(cs) + ",\"ms\":" + N(ms) + (Lead != null ? ",\"ld\":" + Lead : "") + "}";
        }
        /// <summary>v5.18.8: the next 3D clip's time slices from FM's match (HighlightLead), as a small JSON object, or null.</summary>
        public static volatile string Lead;
        /// <summary>v5.19.0 (spoiler gate): FM's match screen time slice (MatchCurrentTimeSlice), -1 when unknown.</summary>
        public static volatile int Slice = -1;
        /// <summary>v5.19.0 (spoiler gate): FM's match engine playback slice (HighlightLead), -1 when unknown.</summary>
        public static volatile int LeadCur = -1;
        private static string _memo, _mJson, _mStats, _mPast, _mMatch, _mViz, _mVht, _mDay;   // json-memo-v1
        /// <summary>The dashboard's data with the latest stats read added as "stats".</summary>
        public static string Json
        {
            get
            {
                lock (Gate)
                {
                    if (_json == null) return null;
                    bool match = _matchJson != null && DateTime.UtcNow - _matchAt < TimeSpan.FromMinutes(2);
                    // v5.20: the seasons before Yagobi (shown marked "야고비 연결 이전"; never counted for achievements).
                    string past = null;
                    try { if (!_awaitFileDetail && PastRecords.Enabled) past = PastRecords.Json; } catch (Exception) { }
                    string viz = null;
                    try { if (!_awaitFileDetail) viz = VizFm.Json; } catch (Exception) { }   // viz-fm-v1
                    string vht = null; try { if (!_awaitFileDetail) vht = VizFm.HtJson; } catch (Exception) { }   // viz-ht-v1
                    // fm-day-v1 (PC 12-09 렉섬전 날 'D-1': gameDate stayed on the last match's day while the full read did not come):
                    // FM's own day from the cheap main-thread peek, when it is past the last full read's day
                    string fmDay = _peekDay is DateTime pd && (_gameDate == null || pd.Date > _gameDate.Value.Date) ? pd.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) : null;
                    if (_statsJson == null && !match && past == null && viz == null && vht == null && fmDay == null) return _json;
                    int end = _json.LastIndexOf('}');
                    if (end <= 0) return _json;
                    // json-memo-v1 (GPT 2차 ② 렉): the main window and every overlay ask for the same answer after each match tick; the whole
                    // payload (~0.7 MB on a real save) was glued together again for each of them inside FM's process. Same parts → same string.
                    string m = match ? _matchJson : null;
                    if (_memo != null && ReferenceEquals(_mJson, _json) && ReferenceEquals(_mStats, _statsJson) && ReferenceEquals(_mPast, past) && ReferenceEquals(_mMatch, m) && ReferenceEquals(_mViz, viz) && ReferenceEquals(_mVht, vht) && _mDay == fmDay) return _memo;
                    _memo = _json.Substring(0, end) + (_statsJson != null ? ",\"stats\":" + _statsJson : "") + (past != null ? ",\"past\":" + past : "")
                        + (match ? ",\"liveMatch\":" + _matchJson : "") + (viz != null ? ",\"vizFm\":" + viz : "") + (vht != null ? ",\"vizHt\":" + vht : "") + (fmDay != null ? ",\"fmDay\":\"" + fmDay + "\"" : "") + "}";
                    _mJson = _json; _mStats = _statsJson; _mPast = past; _mMatch = m; _mViz = viz; _mVht = vht; _mDay = fmDay;
                    return _memo;
                }
            }
        }

        // dlg-cards-v1. One detached fixture table, replaced as a unit. Never part of
        // LiveSnapshot/MatchPart. Workers only project these values, never GameRecord.
        // Opp is the zero-based row in this detached LabTable only. Unknown is -1.
        internal sealed record LabTeam(string Name, long? ClubId, int Mine, (int Day, int Home, int Gf, int Ga, int Opp)[] Games);
        internal sealed record LabTable(string Career, DateTime Day, string Division, string Season, int Played, LabTeam[] Teams)
        {
            // Detached, unique home/away pairs. Never serialized to the lab or live endpoints.
            internal (DateTime Day, string Home, string Away)[] RunIn { get; init; }
        }
        internal static volatile LabTable LabResults;

        private static LabTable LabFor(string career, DateTime? day, string division, string season)
        {
            var table = LabResults;
            if (table == null || table.Career != career || table.Division != division || table.Season != season ||
                !day.HasValue || table.Day > day.Value.Date) return null;
            lock (Gate) if (_matchJson != null && DateTime.UtcNow - _matchAt < TimeSpan.FromMinutes(2)) return null;
            return table;
        }

        // Only the explicit GET pays for conversion to JSON arrays. Day = YYYYMMDD.
        internal static string LabTeamsJson(string career, DateTime? day, string division, string season)
        {
            var table = LabFor(career, day, division, season);
            if (table == null) return "{}";
            string json = JsonSerializer.Serialize(new
            {
                c = career, date = table.Day.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), div = division, season,
                teams = table.Teams.Select(t => new object[] { t.Name, t.ClubId, t.Mine,
                    t.Games.Select(g => new[] { g.Day, g.Home, g.Gf, g.Ga, g.Opp }).ToArray() }).ToArray()
            });
            return ReferenceEquals(LabResults, table) ? json : "{}";
        }

        // Save worker: do not pair a stale round with a newer player walk.
        internal static object[][] LabTeamRuns(string career, string date, string div, string season, int played)
        {
            if (!DateTime.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var day)) return null;
            var table = LabFor(career, day, div, season);
            if (table == null || table.Played != played) return null;
            return table.Teams.Where(t => t.Games.Length > 0).Select(t =>
            {
                int w = 0, u = 0, cs = 0, wins = 0, unbeaten = 0, shutouts = 0;
                foreach (var g in t.Games)
                {
                    w = g.Gf > g.Ga ? w + 1 : 0;
                    u = g.Gf >= g.Ga ? u + 1 : 0;
                    cs = g.Ga == 0 ? cs + 1 : 0;
                    wins = Math.Max(wins, w);
                    unbeaten = Math.Max(unbeaten, u);
                    shutouts = Math.Max(shutouts, cs);
                }
                return new object[] { t.Name, t.ClubId, t.Mine, wins, unbeaten, shutouts };
            }).ToArray();
        }

        // ── Stats read (player stats and league leaders): a separate, occasional read ──
        private static string _statsJson, _statsClub;
        private static DateTime? _statsDate;
        private static DateTime _statsStarted = DateTime.MinValue;
        private static volatile bool _statsRequested;

        /// <summary>A stats read is due: someone is watching, the season read is in, and the last
        /// stats are a week of game time old (or missing, or "refresh now" was pressed).</summary>
        public static bool WantsStats(DateTime? gameDate)
        {
            lock (Gate)
            {
                if (DateTime.UtcNow - _clientSeen > TimeSpan.FromSeconds(90) || _json == null) return false;
                if (gameDate is DateTime changed && _gameDate is DateTime oldDay && changed.Date != oldDay.Date &&
                    DateTime.UtcNow - _refreshStarted >= TimeSpan.FromSeconds(1)) return true;
                // stats-first-v1 (jacob 12-22 레이턴–웨스트햄: no scorer race boards in the first match, 6 min after the FM start): the first
                // stats read of a session waited 20 s after the full read and then its turn; he was in the match 34 s after the load and
                // nothing is read there. With no stats yet it may start 5 s after the full read.
                if (DateTime.UtcNow - _refreshStarted < TimeSpan.FromSeconds(_statsJson == null ? 5 : 20)) return false;
                if (DateTime.UtcNow - _statsStarted < TimeSpan.FromSeconds(60)) return false;
                if (_statsRequested || _statsJson == null || LeagueForm.WantsFixtures) return true;
                if (LiveStats.RetryNextDay && gameDate is DateTime rd && _statsDate is DateTime sd && rd.Date > sd.Date) return true;   // stat-keep-v1c
                return gameDate is DateTime day && (_statsDate == null || (day.Date - _statsDate.Value.Date).TotalDays >= 7 || day.Date < _statsDate.Value.Date);
            }
        }

        public static void StatsStarted()
        {
            lock (Gate) _statsStarted = DateTime.UtcNow;
            _statsRequested = false;
        }

        /// <summary>The game gave no stats at all: try again in about ten minutes, not every minute.</summary>
        public static void StatsEmpty()
        {
            lock (Gate) _statsStarted = DateTime.UtcNow.AddMinutes(9);
        }

        // ── Live match read (live table and other scores): only while a match is on ──
        private static string _matchJson;
        private static DateTime _matchAt = DateTime.MinValue;

        /// <summary>The match is over: stop handing out the last live answer.</summary>
        public static void ClearMatch()
        {
            lock (Gate) { if (_matchJson == null) return; _matchJson = null; _matchAt = DateTime.MinValue; _version++; _fullVersion++; }
        }

        public static void PublishMatch(string json)
        {
            lock (Gate)
            {
                _matchJson = json;
                _matchAt = DateTime.UtcNow;
                _version++;
            }
        }

        /// <summary>v5.20: new past records were read: the dashboard should fetch again.</summary>
        public static void PastChanged() { lock (Gate) { _version++; _fullVersion++; } }
        // The existing compact match response includes vizFm. Wake clients when its late read completes.
        internal static void VizChanged() { lock (Gate) _version++; }

        public static void PublishStats(string json, DateTime? gameDate)
        {
            if (string.IsNullOrEmpty(json)) return;
            json = SeasonClose.Stats(json, LastSeasonData);   // close-v1
            lock (Gate)
            {
                _statsJson = json;
                _statsDate = gameDate;
                _oppTopScorers = ParseScorerBoards(json, out _scorerBoards, out _scorerDivision);
                _version++; _fullVersion++;
            }
        }
        /// <summary>rt-one-v1 (C#): the last season-stats read, only when it is this club's and at most 10 game days from <paramref name="date"/>.</summary>
        // v14: the app's /api/season-merit inputs (latest full read + latest stats), so the in-FM recap can score with the same ones
        internal static (SeasonData Data, string Stats) MeritInputs() { lock (Gate) return (_meritSnapshot, _statsJson); }

        internal static string StatsFor(DateTime? date)
        {
            lock (Gate)
            {
                if (_statsJson == null || date is not DateTime day || _statsDate is not DateTime at) return null;
                return Math.Abs((day.Date - at.Date).TotalDays) <= 10 ? _statsJson : null;
            }
        }
        public static string Html { get { lock (Gate) return _html; } }

        /// <summary>hot-v1: this core is being swapped out; the big pages it kept go, so the old copy holds little memory.</summary>
        public static void Release()
        {
            lock (Gate) { ClearScorerBoards(); _json = null; _html = null; _facesByName = null; _seasonByName = null; _posByName = null; _meritSnapshot = null; _meritWire = null; }
            Pictures.Clear();
        }
        public static long HtmlVersion { get { lock (Gate) return _htmlVersion; } }

        public static void Touch() { lock (Gate) _clientSeen = DateTime.UtcNow; }
        /// <summary>v5.19 (GitHub #25): the dashboard has had no data yet (it shows "세이브를 기다리고 있어요").</summary>
        public static bool NoDataYet { get { lock (Gate) return _json == null; } }

        /// <summary>The dashboard's "refresh now" button.</summary>
        /// <summary>v5.18.5: the league's fixture lists were read: build the table again (not the stats read again).</summary>
        public static void RequestTableRefresh() { _refreshRequested = true; }
        public static void RequestRefresh() { _refreshRequested = true; _statsRequested = true; MyTactic.Again(); Touch(); }

        /// <summary>
        /// Something happened in the game that the dashboard should show without waiting for the next day:
        /// a match just ended (soon, with the player stats too), or the game finished processing (at the
        /// usual pace of one automatic read every 20 seconds).
        /// </summary>
        public static void GameEvent(bool matchEnded)
        {
            // A whistle requests the compact calendar, not every league's player board.
            _eventRequested = true;
        }
        private static volatile bool _eventRequested;
        /// <summary>A read the person asked for is still waiting.</summary>
        public static bool RefreshPending => _refreshRequested;
        private static long _nextMatchDayTicks;
        // no-club-v1: the game gave no league season for the manager's team (sacked and without a club, a national team only, a save loading)
        private static string _noClubJson = "{\"noClub\":false}";
        public static string NoClubJson => _noClubJson;
        private static int _noClubRun, _noClubRetryLogs;
        private static int _noClubSeq;   // nc-played-v1: one number per answer from the game, so the page does not count the same miss twice
        public static void NoClub(string team, DateTime? day, bool on = true)
        {
            // nc-retry-v1 (jacob 12-28 Leyton 3-2 Hull): one header read came back with no season and no team while FM was saving, and was taken for a
            // sacking for the whole match (faces and scorers cleared, '무직'). Once a club has been read, an empty answer is asked again after a
            // few seconds; only the fourth in a row counts.
            if (on) lock (Gate)
            {
                if (string.IsNullOrWhiteSpace(team) && _statsClub != null && ++_noClubRun < 4)
                {
                    _refreshRequested = true;
                    if (_noClubRetryLogs < 12) { _noClubRetryLogs++; Trace?.Invoke("[noclub] empty answer #" + _noClubRun.ToString(System.Globalization.CultureInfo.InvariantCulture) + ": asked again, club kept"); }
                    return;
                }
            }
            else _noClubRun = 0;
            // noclub-same-v1 (jacob 12-19 Leyton–Luton: every in-FM photo gone for the whole match): FM can miss the league season for
            // one read on match day ('club 레이턴 오리엔트' = the same club as the last full read). Such a blip keeps this club's faces,
            // season numbers, positions and scorer boards; only no club, another club or no full read yet clears them.
            if (on) lock (Gate)
            {
                bool same = !string.IsNullOrWhiteSpace(team) && team != "-" && _statsClub != null && string.Equals(team.Trim(), _statsClub.Trim(), StringComparison.Ordinal);
                if (same) { if (_noClubKeepLogs < 6) { _noClubKeepLogs++; Trace?.Invoke("[noclub] same club '" + team + "': faces and boards kept"); } }
                else { LabResults = null; ClearScorerBoards(); _facesByName = null; _seasonByName = null; _posByName = null; _statsClub = null; }
            }
            string j = on ? "{\"noClub\":true,\"team\":" + (team == null ? "null" : "\"" + team.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\"") + ",\"date\":" + (day is DateTime d0 ? "\"" + d0.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture) + "\"" : "null") + ",\"n\":" + (++_noClubSeq).ToString(System.Globalization.CultureInfo.InvariantCulture) + "}" : "{\"noClub\":false}";
            if (on) PiProbe.Owner(null, null);
            _noClubJson = j;
        }
        /// <summary>mid-day-v1 (버밍엄 1/1: the mid-season review opened on the team screen a minute before kick-off): whether the game day is our next match day.</summary>
        public static bool IsMatchDay(DateTime day) { long t = System.Threading.Interlocked.Read(ref _nextMatchDayTicks); return t > DateTime.MinValue.Ticks && new DateTime(t).Date == day.Date; }
        internal static void SetNextMatchDay(DateTime nd) { System.Threading.Interlocked.Exchange(ref _nextMatchDayTicks, nd.Ticks); }   // mid-day-v1: LiveSnapshot sets it (the field is LiveHub's own)

        /// <summary>AI edition: the AI's writing for the dashboard (interview, column, match pieces), from a report. Null in the basic edition.</summary>
        public static Func<ReportDocument, object> AiPart;
        /// <summary>Writes one line to the mod's log (set by the plugin); used for one-time notes.</summary>
        public static Action<string> Trace;

        /// <summary>
        /// Whether a new read is worth starting: someone is watching, and either asked for it or the
        /// game moved on to another day since the last read (at most one read every 20 seconds).
        /// </summary>
        public static bool WantsRefresh(DateTime? gameDate)
        {
            lock (Gate)
            {
                if (gameDate is DateTime pk) { if (_peekDay == null || _peekDay.Value.Date != pk.Date) { _peekDay = pk; if (_gameDate != null && pk.Date > _gameDate.Value.Date) { _version++; _fullVersion++; /* fm-day-v3: the page fetches on a new version, so fmDay reaches it now */ } if (_gameDate != null && pk.Date > _gameDate.Value.Date) Trace?.Invoke("Yagobi: FM day " + pk.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) + " is past the last full read (" + _gameDate.Value.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) + ")"); } }   // fm-day-v1
                if (DateTime.UtcNow - _clientSeen > TimeSpan.FromSeconds(90)) return false;
                // A refresh asked for by the person waits only a moment; an automatic one at most every 20 seconds.
                if (_refreshRequested && DateTime.UtcNow - _refreshStarted >= TimeSpan.FromSeconds(4)) return true;
                if (DateTime.UtcNow - _refreshStarted < TimeSpan.FromSeconds(20)) return false;
                if (_refreshRequested || _eventRequested || _json == null) return true;
                // Also every 90 seconds on the same game day (news, injuries, a deal done while the date stays).
                if (DateTime.UtcNow - _refreshStarted >= TimeSpan.FromSeconds(90)) return true;
                return gameDate is DateTime day && (_gameDate == null || _gameDate.Value.Date != day.Date);
            }
        }

        public static void RefreshStarted()
        {
            lock (Gate) _refreshStarted = DateTime.UtcNow;
            _refreshRequested = false;
            _eventRequested = false;
        }

        internal static volatile SeasonData LastSeasonData;
        private static string _lastWho;
        // speed1-ft. A detached, confirmed result is valid only for this save and play.
        private static string _whistleWho;
        private static LiveMatch.Detail _whistleResult;
        private static long _whistleAt;
        internal static LiveMatch.Detail WhistleResult
        {
            get
            {
                lock (Gate)
                {
                    var m = _whistleResult;
                    return m != null && _lastWho == _whistleWho && Environment.TickCount64 - _whistleAt < 30000 &&
                        m.gcRun == LiveMatch.GcRun(m.date, m.home, m.away) ? m : null;
                }
            }
            set { lock (Gate) { _whistleWho = _lastWho; _whistleAt = Environment.TickCount64; _whistleResult = value; } }
        }
        private static int _lastPlayed, _shortReads;

        /// <summary>Takes a finished read. The full report page is rendered in the background.</summary>
        public static void Publish(SeasonData data, ReportDocument document, string source, Func<double, string> money = null)
        {
            if (data == null || document == null) return;
            // no-club-read-v1 (jacob 12-22 Leyton: '무직', Y코인 0 for a minute after the load): the panel's quiet pre-read ran while the
            // save was still loading and came back without a club; shown on the dashboard it looked like an empty career of its own.
            if (string.IsNullOrWhiteSpace(data.Club)) { if (_noClubReadLogs < 6) { _noClubReadLogs++; Trace?.Invoke("Yagobi: a read without a club name is not shown (" + source + ")"); } return; }
            // A read that came back short (fewer played matches than the last one for the same career,
            // club and season, on the same day or later) is a partial read: kept out, so the dashboard does
            // not lose matches and then show them again as new.
            int played = data.Matches?.Count ?? 0;
            string who = (data.Career ?? "") + "|" + (data.Club ?? "") + "|" + (data.Season ?? "");
            MyTactic.Owner(data.Career, data.Club);
            PiProbe.Owner(data.Career, data.Club);
            CompScorers.Owner(data.Career, data.Club);   // comp-scorers-v1
            CupBracket.Owner(data.Career, data.Club);   // cup-bracket-v1
            SeasonPreview.Owner(data.Career, data.Club);   // prv-fm-v1   // my-tac-v1: another save → the old club's tactic goes
            lock (Gate)
            {
                // table-keep-v1 (PC 01-02, while every player was being read: FM named no stage of the league, and for five minutes there was no table and the league record was gone).
                bool noTable = who == _lastWho && data.Standings.Count == 0 && LastSeasonData is { Standings.Count: > 0 };
                if (who == _lastWho && (played < _lastPlayed || noTable) && (data.Date == null || _gameDate == null || data.Date.Value >= _gameDate.Value))
                {
                    // empty-read-v1: right after a load FM can hand out an empty fixture list for a minute or two (7.11.1 on the PC: four in a row, 21:04 to 21:05).
                    // On the same day a season with played matches cannot lose all of them, so that is waited out for longer.
                    if (++_shortReads <= ((played == 0 || noTable) && data.Date != null && _gameDate != null && data.Date.Value.Date == _gameDate.Value.Date ? 20 : 3))
                    {
                        Trace?.Invoke(played < _lastPlayed ? "Yagobi: a read came back with " + played + " matches instead of " + _lastPlayed + "; kept the last one." : "Yagobi: a read came back without the league table; kept the last one.");
                        RequestTableRefresh();   // FM was still turning the page (the season's last match): ask again soon, not at the next long read
                        return;
                    }
                    // Three short reads in a row: the game really has fewer now (a match removed, a reload).
                }
                _shortReads = 0;
                if (_lastWho != null && _lastWho != who) { LiveMatch.ResetTimeline(); ClearScorerBoards(); }
                _lastWho = who;
                LastSeasonData = data;
                try { VizFm.SawPlayed(data); } catch (Exception) { }   // viz-fm-v1
                _lastPlayed = played;
            }
            try
            {
                long version;
                lock (Gate) version = _version + 1;
                string json = LiveSnapshot.Build(data, document, version, source, money);
                lock (Gate)
                {
                    _dayFile = data.SaveName ?? data.Career;
                    _awaitFileDetail = false;
                    _json = json;
                    _meritSnapshot = data;
                    _meritWire = null;
                    _version = version; _fullVersion++;
                    if (data.Date != null && (_gameDate == null || data.Date.Value.Date != _gameDate.Value.Date)) Trace?.Invoke("Yagobi: full read day " + data.Date.Value.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) + " (was " + (_gameDate?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) ?? "-") + ", FM peek " + (_peekDay?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) ?? "-") + ")");   // fm-day-v2: when each day lands, for the stale-day hunt
                    _gameDate = data.Date;
                    _division = data.Division;
                    // Another save (another club): the last stats belong to it no more.
                    if (_statsClub != null && !string.Equals(_statsClub, data.Club, StringComparison.Ordinal))
                    { _statsJson = null; _statsDate = null; _statsRequested = true; _facesByName = null; _seasonByName = null; _posByName = null; }
                    _statsClub = data.Club;
                    _scorerClubLong = data.ClubLongName;
                    // The numbers may have come before the first full read of a save: they are this finished season's too (close-v1).
                    if (_statsJson != null && _statsDate?.Date == data.Date?.Date && SeasonClose.NumbersOf(data) == null) SeasonClose.Stats(_statsJson, data);
                    _published = DateTime.UtcNow;
                    if (!ReferenceEquals(_art, data.Artwork))
                    {
                        _art = data.Artwork;
                        Pictures.Clear();
                    }
                    if (data.Artwork != null)
                    {
                        var faces = new Dictionary<string, ArtworkImage>(StringComparer.OrdinalIgnoreCase);
                        var season = new Dictionary<string, (int, int)>(StringComparer.OrdinalIgnoreCase);
                        var posMap = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                        foreach (var list in new[] { data.Players, data.YouthPlayers })
                        {
                            if (list == null) continue;
                            for (int i = 0; i < list.Count; i++)
                            {
                                var pl = list[i];
                                if (!string.IsNullOrWhiteSpace(pl?.Name) && !pl.LoanedOut) season[pl.Name.Trim()] = (pl.Goals, pl.Assists);
                                if (!string.IsNullOrWhiteSpace(pl?.Name) && (pl.Position ?? pl.BestPosition) is string ps && ps.Length > 0) posMap[pl.Name.Trim()] = ps.Trim();
                                if (string.IsNullOrWhiteSpace(pl?.Name) || pl.PersonId is not uint pid) continue;
                                var img = data.Artwork.Face(pid);
                                if (img != null && !ReferenceEquals(img, data.Artwork.Kit)) faces[pl.Name.Trim()] = img;
                            }
                        }
                        // face-keep-v1 (jacob 12-19 89′ '갑자기 사진들이 다 안나옴'): a full read that brings a squad player without his face
                        // (face pack not read this time) keeps that player's last face for this club instead of dropping every in-FM photo.
                        // A club switch already cleared the old map above.
                        var old = _facesByName;
                        int kept = 0;
                        if (old != null)
                            foreach (var kv in old)
                                if (!faces.ContainsKey(kv.Key) && posMap.ContainsKey(kv.Key)) { faces[kv.Key] = kv.Value; kept++; }
                        if (kept > 0 && _faceKeepLogs < 8) { _faceKeepLogs++; Trace?.Invoke($"[face-keep] read had {faces.Count - kept} faces, kept {kept} from the last read"); }
                        _facesByName = faces;
                        _seasonByName = season;
                        _posByName = posMap;
                        NoteNames(posMap.Keys);   // name-full-v2
                    }
                    var h2h = new List<(string, int, string, int, int)>();
                    if (data.Matches != null)
                        for (int i = 0; i < data.Matches.Count; i++)
                            if (data.Matches[i] is { Friendly: false } mr && !string.IsNullOrWhiteSpace(mr.Opponent))
                                h2h.Add((mr.Date?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) ?? "", mr.Date?.Month ?? 0, mr.Opponent.Trim(), mr.GoalsFor, mr.GoalsAgainst));
                    _h2hResults = h2h;
                }
                Task.Run(() =>
                {
                    try
                    {
                        try { BeforePictures?.Invoke(); } catch (Exception) { }
                        string page = HtmlRenderer.Render(document, interactive: true);
                        lock (Gate)
                        {
                            if (version < _htmlVersion) return; // a newer read already rendered
                            _html = page;
                            _htmlVersion = version;
                        }
                    }
                    catch (Exception) { /* the dashboard keeps the last page */ }
                });
                if (Problem != null && Problem.StartsWith("snap|", StringComparison.Ordinal)) Problem = null;
            }
            catch (Exception e)
            {
                // v5.21.1 (무한로딩): this used to be silent, so a save whose data could not be written kept the dashboard
                // on "세이브를 기다리고 있어요" for ever. Now the log says why, and so does the dashboard while it has nothing.
                string why = e.GetType().Name + ": " + e.Message;
                if (why != _buildError) { _buildError = why; Trace?.Invoke("Yagobi: could not build the dashboard data: " + e); }
                bool none; lock (Gate) none = _json == null;
                if (none && (Problem == null || Problem.StartsWith("snap|", StringComparison.Ordinal))) Problem = "snap|" + (why.Length > 300 ? why.Substring(0, 300) : why);
            }
        }
        private static string _buildError;
        private static int _faceKeepLogs;
        private static int _noClubKeepLogs;
        private static int _noClubReadLogs;

        /// <summary>infm-scorer-v1 (lab): read-only lookup of a squad player's face pack image by name (null when missing; never returns the kit).</summary>
        public static ArtworkImage FaceByName(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return null;
            Dictionary<string, ArtworkImage> map;
            lock (Gate) map = _facesByName;
            return map != null && map.TryGetValue(name.Trim(), out var img) ? img : null;
        }

        /// <summary>Fable FIX-2: a squad player's season goals / assists as the last full report read them (before this match); null when unknown.</summary>
        public static (int Goals, int Assists)? SeasonByName(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return null;
            Dictionary<string, (int Goals, int Assists)> map;
            lock (Gate) map = _seasonByName;
            return map != null && map.TryGetValue(name.Trim(), out var v) ? v : null;
        }

        /// <summary>jacob 12-14: a squad player's position as 야고비 shows it (most used starting position, else FM's best position); null when unknown.</summary>
        /// <summary>name-full-v1 (PC 1e52a461: 'Dael F...' on the web board, the FT card and the subq list): FM's match lists can hand a
        /// display-cut name. When it ends in dots and exactly one squad name starts with the rest, that full name is used.</summary>
        public static string FullName(string name)
        {
            if (string.IsNullOrEmpty(name)) return name;
            string t = name.TrimEnd();
            if (!(t.EndsWith("...", StringComparison.Ordinal) || t.EndsWith("…", StringComparison.Ordinal))) return name;
            string pre = t.TrimEnd('.', '…').TrimEnd();
            if (pre.Length < 3) return name;
            // name-full-v2 (PC kf53: still 'Dael F...' in-FM): _posByName is cleared when a match starts, so a name list that
            // lives through the match is kept (filled from season data and FM's own tactic roster).
            HashSet<string> set;
            lock (Gate) set = _knownNames;
            if (set == null) { if (_nameMissLogs < 6) { _nameMissLogs++; try { Trace?.Invoke($"[name] no name list yet for '{name}'"); } catch (Exception) { } } return name; }
            string hit = null;
            foreach (var k in set) if (k.StartsWith(pre, StringComparison.Ordinal) && k.Length > pre.Length) { if (hit != null && hit != k) return name; hit = k; }
            if (hit == null && _nameMissLogs < 6) { _nameMissLogs++; try { Trace?.Invoke($"[name] no full name for '{name}' (known {set.Count})"); } catch (Exception) { } }
            return hit ?? name;
        }
        private static int _nameMissLogs;

        private static HashSet<string> _knownNames;
        /// <summary>name-full-v2: full squad names (never ending in dots) for <see cref="FullName"/>; kept across match start.</summary>
        public static void NoteNames(IEnumerable<string> names)
        {
            if (names == null) return;
            var next = new HashSet<string>(StringComparer.Ordinal);
            lock (Gate) if (_knownNames != null) next.UnionWith(_knownNames);
            foreach (var n in names)
            {
                string t = n?.Trim();
                if (string.IsNullOrEmpty(t) || t.EndsWith("...", StringComparison.Ordinal) || t.EndsWith("…", StringComparison.Ordinal)) continue;
                next.Add(t);
            }
            if (next.Count > 400) return;
            lock (Gate) _knownNames = next;
        }

        public static string PosByName(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return null;
            Dictionary<string, string> map;
            lock (Gate) map = _posByName;
            return map != null && map.TryGetValue(name.Trim(), out var v) ? v : null;
        }

        /// <summary>infm-v1 (lab): our club's crest colour once the crest bytes are already in memory (never triggers a main-thread disk read).</summary>
        public static (byte R, byte G, byte B)? ClubColorNow
        {
            get
            {
                ReportArtwork art;
                lock (Gate) art = _art;
                if (art?.Crest == null || !art.Crest.Contents.IsValueCreated) return null;
                try { return art.ClubColor; } catch (Exception) { return null; }
            }
        }

        // R7 indexes full player lists by competition. Weekly stats are parsed once, never on a goal.
        private sealed record ScorerEntry(string Name, string Team, int Value, bool Mine, string Rank, string Code = null);

        private sealed class ScorerBoards
        {
            internal List<ScorerEntry> Goals, Assists;
            internal DateTime? Kept;   // stat-keep-v1d: the oldest game day a board in this group was kept from (null = all from this read)
        }

        private static void ClearScorerBoards()
        {
            _scorerBoards = null;
            _scorerDivision = _scorerClubLong = null;
            _oppTopScorers = null;
        }

        private static string BoardText(JsonElement e, string key) =>
            e.ValueKind == JsonValueKind.Object && e.TryGetProperty(key, out var v) && v.ValueKind == JsonValueKind.String
                ? v.GetString()?.Trim() : null;

        // stats.league is the existing unscoped league feed. A cup must be explicitly
        // identified on a board or enclosing group. A conflicting child is unusable.
        private static IEnumerable<(JsonElement Board, string Key)> ScopedBoards(JsonElement root)
        {
            static string Scope(JsonElement e) => BoardText(e, "comp") ?? BoardText(e, "competition");
            static bool Fresh(JsonElement e) => string.IsNullOrEmpty(LastSeasonData?.Season) ||
                string.IsNullOrEmpty(BoardText(e, "season")) || LastSeasonData?.Season == BoardText(e, "season");
            if (!Fresh(root)) yield break;
            static IEnumerable<(JsonElement, string)> Read(JsonElement group, string parent, bool league = false)
            {
                string key = FjRank.CompetitionKey(parent);
                if (group.ValueKind == JsonValueKind.Object)
                {
                    string own = FjRank.CompetitionKey(Scope(group) ?? BoardText(group, "name"));
                    if (!Fresh(group) || own.Length != 0 && own != key) yield break;
                    if (group.TryGetProperty("rows", out _) && key.Length > 0)
                    {
                        yield return (group, key);
                        yield break;
                    }
                    if (!group.TryGetProperty("boards", out group)) yield break;
                }
                if (group.ValueKind != JsonValueKind.Array) yield break;
                foreach (var board in group.EnumerateArray())
                {
                    if (board.ValueKind != JsonValueKind.Object || !Fresh(board)) continue;
                    string scope = FjRank.CompetitionKey(Scope(board));
                    if (key.Length > 0 && scope.Length > 0 && scope != key) continue;
                    if (scope.Length == 0) scope = key;
                    if (scope.Length > 0 || league) yield return (board, scope);
                }
            }
            foreach (string field in new[] { "league", "boards", "competitions", "cups", "comps", "byCompetition", "byComp", "cup" })
            {
                if (!root.TryGetProperty(field, out var items)) continue;
                if (field == "league")
                {
                    foreach (var pair in Read(items, null, true)) yield return pair;
                }
                else if (items.ValueKind == JsonValueKind.Array)
                {
                    foreach (var group in items.EnumerateArray())
                        foreach (var pair in Read(group, Scope(group) ?? BoardText(group, "name"))) yield return pair;
                }
                else if (items.ValueKind == JsonValueKind.Object)
                {
                    if ((Scope(items) ?? BoardText(items, "name")) is string name)
                    {
                        foreach (var pair in Read(items, name)) yield return pair;
                    }
                    else foreach (var group in items.EnumerateObject())
                        foreach (var pair in Read(group.Value, group.Name)) yield return pair;
                }
            }
        }

        /// <summary>race-face-v1: the men at the top of the league's scorers' board, whose photos the 득점왕 레이스 shows. Most are at clubs
        /// the artwork load never looks at, so <see cref="LiveMatch"/> asks for them together with the opponents.</summary>
        internal static volatile uint[] RaceIds = Array.Empty<uint>();

        private static Dictionary<string, (string Name, int Goals)> ParseScorerBoards(
            string json, out Dictionary<string, ScorerBoards> byComp, out string division)
        {
            static string Text(JsonElement e, string key) => BoardText(e, key);
            var map = new Dictionary<string, (string Name, int Goals)>(StringComparer.OrdinalIgnoreCase);
            byComp = new(StringComparer.Ordinal);
            division = null;
            static string Code(JsonElement row)
            {
                string code = Text(row, "clubCode") ?? Text(row, "teamCode") ?? Text(row, "abbr") ?? Text(row, "code");
                if (code?.Length != 3) return null;
                foreach (char c in code) if (!(c is >= 'a' and <= 'z' or >= 'A' and <= 'Z')) return null;
                return code.ToUpperInvariant();
            }
            try
            {
                using var doc = JsonDocument.Parse(json);
                if (doc.RootElement.ValueKind != JsonValueKind.Object) return map;
                var root = doc.RootElement;
                division = Text(root, "leagueName") ?? Text(root, "division");
                string ourCode = null;
                var codes = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                if (root.TryGetProperty("table", out var table) && table.ValueKind == JsonValueKind.Array)
                    foreach (var r in table.EnumerateArray())
                    {
                        if (r.ValueKind != JsonValueKind.Object) continue;
                        string team = Text(r, "team") ?? Text(r, "club");
                        if (string.IsNullOrEmpty(team) || Code(r) is not string id) continue;
                        codes[team] = id;
                        if ((r.TryGetProperty("mine", out var own) && own.ValueKind == JsonValueKind.True) ||
                            string.Equals(team, _statsClub, StringComparison.OrdinalIgnoreCase) ||
                            string.Equals(team, _scorerClubLong, StringComparison.OrdinalIgnoreCase)) ourCode = id;
                    }
                foreach (var (b, key) in ScopedBoards(root))
                {
                    if (b.ValueKind != JsonValueKind.Object || !b.TryGetProperty("rows", out var rows) ||
                        rows.ValueKind != JsonValueKind.Array) continue;
                    string k = (Text(b, "key") + " " + Text(b, "type") + " " + Text(b, "title") + " " + Text(b, "titleLong")).ToLowerInvariant();
                    if (k.Contains("팀") || k.Contains("team") || k.Contains("실점")) continue;   // rank-team-v1: FM's '팀득점' board = players carrying their team's goals
                    if (k.Contains("expected") || k.Contains("기대") || k.Contains("평균") || k.Contains("당") ||
                        k.Contains("90") || k.Contains('%') || k.Contains("xg") || k.Contains("xa") ||
                        k.Contains('+') || k.Contains('&') || k.Contains('/') || k.Contains("공격포인트") ||
                        k.Contains("conceded") || k.Contains("own goal") || k.Contains("owngoal") || k.Contains("자책")) continue;
                    bool g = k.Contains("goal") || k.Contains("득점") || k.Contains("골");
                    bool a = k.Contains("assist") || k.Contains("도움") || k.Contains("어시스트");
                    if (a && g)
                    {
                        if (k.Contains("and")) continue;
                        g = false; // e.g. GoalAssists
                    }
                    if (!g && !a) continue;
                    if (!byComp.TryGetValue(key, out var group)) byComp[key] = group = new();
                    if ((g ? group.Goals : group.Assists) != null) continue;

                    var list = new List<ScorerEntry>();
                    var race = g && key.Length == 0 ? new List<(uint Id, int Goals)>() : null;
                    foreach (var r in rows.EnumerateArray())
                    {
                        if (r.ValueKind != JsonValueKind.Object) continue;
                        string name = Text(r, "name"), team = Text(r, "club");
                        if (string.IsNullOrEmpty(team)) team = Text(r, "team");
                        if (string.IsNullOrEmpty(name)) continue;
                        // race-int-v1 (PC kit9 '[scorer] race off: r4'): FM's StatValueFloat can carry a fraction (16.92 for '16'),
                        // which failed the parse and dropped every row; the shown whole count wins, the value is the fallback
                        string raw = Text(r, "text");
                        if (!int.TryParse(raw, NumberStyles.Integer, CultureInfo.InvariantCulture, out int v))
                        {
                            raw = r.TryGetProperty("value", out var value) && value.ValueKind != JsonValueKind.Null ? value.ToString() : null;
                            if (!int.TryParse(raw, NumberStyles.Integer | NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out v)) continue;
                        }
                        if (v < 0) continue;
                        if (race != null && r.TryGetProperty("id", out var who) && who.ValueKind == JsonValueKind.Number && who.TryGetUInt32(out uint person) && person != 0) race.Add((person, v));
                        bool mine = r.TryGetProperty("mine", out var m) && m.ValueKind == JsonValueKind.True;
                        string code = Code(r);
                        if (code == null && !string.IsNullOrEmpty(team)) codes.TryGetValue(team, out code);
                        code ??= FjRank.ClubCode(team);
                        list.Add(new ScorerEntry(name, team, v, mine || (!string.IsNullOrEmpty(ourCode) && code == ourCode), null, code));
                        if (key.Length == 0 && g && !string.IsNullOrEmpty(team) && v > 0 && (!map.TryGetValue(team, out var cur) || v > cur.Goals))
                            map[team] = (name, v);
                    }
                    // Preserve the opponent map above, but never rank a truncated or oversized board.
                    if (list.Count == 0 || rows.GetArrayLength() > 30 || list.Count != rows.GetArrayLength()) continue;
                    if (key.Length == 0 && (g || group.Goals == null))
                        division = Text(b, "leagueName") ?? Text(b, "division") ?? division;
                    if (race != null) RaceIds = race.OrderByDescending(row => row.Goals).Take(8).Select(row => row.Id).ToArray();
                    // Rank the complete valid board once, before selecting the visible rows.
                    list = list.OrderByDescending(row => row.Value).ToList();
                    for (int i = 0; i < list.Count;)
                    {
                        int end = i + 1;
                        while (end < list.Count && list[end].Value == list[i].Value) end++;
                        string rank = (end > i + 1 ? "=" : "") + (i + 1).ToString(CultureInfo.InvariantCulture);
                        for (; i < end; i++) list[i] = list[i] with { Rank = rank };
                    }
                    if (g) group.Goals = list; else group.Assists = list;
                    if (DateTime.TryParseExact(Text(b, "kept"), "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var keptDay) && (group.Kept == null || keptDay < group.Kept)) group.Kept = keptDay;   // stat-keep-v1d
                }
            }
            catch (Exception) { }
            return map;
        }

        // Only queried while binding a native fallback, never on the match tick. The current
        // snapshot supplies competition identity only. Scores come from the released goal.
        private static (string Comp, string Key, string Division, bool Cup, string Day) ScorerMatch(string home, string away)
        {
            string json, division;
            lock (Gate)
            {
                if (_matchJson == null || DateTime.UtcNow - _matchAt >= TimeSpan.FromMinutes(2)) return default;
                json = _matchJson; division = _division ?? _scorerDivision;
            }
            try
            {
                using var doc = JsonDocument.Parse(json);
                var root = doc.RootElement;
                if (root.ValueKind != JsonValueKind.Object || !root.TryGetProperty("match", out var m) ||
                    m.ValueKind != JsonValueKind.Object || string.IsNullOrWhiteSpace(home) || string.IsNullOrWhiteSpace(away) ||
                    !string.Equals(home.Trim(), BoardText(m, "home"), StringComparison.OrdinalIgnoreCase) ||
                    !string.Equals(away.Trim(), BoardText(m, "away"), StringComparison.OrdinalIgnoreCase)) return default;
                string comp = BoardText(m, "comp"), key = FjRank.CompetitionKey(comp);
                if (key.Length == 0 || comp.IndexOfAny(new[] { '<', '>', '\r', '\n' }) >= 0) return default;
                division = BoardText(root, "division") ?? division;
                string lg = FjRank.CompetitionKey(division);
                string flag = m.TryGetProperty("league", out var value) ? value.ToString() : "";
                bool isLeague = !FjRank.IsCupKey(key) && flag != "0" && !flag.Equals("false", StringComparison.OrdinalIgnoreCase) &&
                    (lg.Length > 0 ? key == lg : flag.Equals("true", StringComparison.OrdinalIgnoreCase));
                return (comp, key, division, !isLeague, BoardText(m, "date"));
            }
            catch (Exception) { return default; }
        }

        // LiveSnapshot.BuildCups uses these same competitive season results. Do not count
        // the current fixture twice, combine duplicate days or use an unverified match.
        private static FjCupFact ScorerCupTotal(string key, string date, string home, string away, int ours)
        {
            var data = LastSeasonData;
            if (data?.Matches == null || string.IsNullOrWhiteSpace(data.Club) || (data.Club != home && data.Club != away) ||
                !DateTime.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var today)) return null;
            var days = new HashSet<DateTime>();
            int total = ours;
            foreach (var m in data.Matches)
            {
                if (m.Friendly || m.League || m.PlayOff || FjRank.CompetitionKey(m.Competition) != key) continue;
                if (m.Date is not DateTime day) return null;
                if (day.Date >= today) continue;
                if (m.GoalsFor is < 0 or > 200 || !days.Add(day.Date)) return null;
                total += m.GoalsFor;
            }
            return days.Count == 0 ? null : new FjCupFact {
                Label = "팀 누적 득점", Value = FormattableString.Invariant($"{days.Count + 1}경기 {total}골")
            };
        }

        internal static bool ScorerLeagueMatch(string home, string away) =>
            ScorerMatch(home, away) is { Comp: not null, Cup: false };

        // race1: bind once from the immutable lists published by ParseScorerBoards.
        // Never widen ScorerRanks.Pick or alter the original R7/card payload.
        // race-off-v1 (jacob 12-18 '리그 득점왕순위랑 어시순위랑 안나오나?': the race board beside the scorer card stayed away, no log):
        //   name the first check that turned it off, once per change (r1 no rank/cup, r2 not a league match, r3 stats club/division
        //   mismatch, r4 no board for this league, r5 not our scorer's side, r6 stats newer than the match day, r7 ≤2 games played,
        //   r8 board size, r9 board sample does not match)
        private static string _raceOff;
        private static FjLeagueRace RaceOff(string why)
        {
            if (why != _raceOff) { _raceOff = why; try { Trace?.Invoke("[scorer] race off: " + why); } catch (Exception) { } }
            return null;
        }

        internal static FjLeagueRace ScorerLeagueRace(FjCard card, bool native) =>
            ScorerLeagueBoards(card, native, false, out _);

        // One immutable snapshot for both the rank cells and the side table. An
        // opponent has no squad totals or R7 model to use as fallback.
        internal static FjLeagueRace OpponentLeagueRace(FjCard card, out FjRank rank) =>
            ScorerLeagueBoards(card, true, true, out rank);

        private static FjLeagueRace ScorerLeagueBoards(FjCard card, bool native, bool theirs, out FjRank opponentRank)
        {
            opponentRank = null;
            var score = card?.Score;
            var rank = card?.Rank;
            // A missing R7 rank on our card is an explicit opt-out.
            if (score == null || card.Who == null || (!theirs && rank == null) || rank?.Cup == true) return RaceOff("r1");
            var match = ScorerMatch(score.Home, score.Away);
            if (match.Comp == null || match.Cup ||
                (theirs ? FjRank.CompetitionKey(score.Comp) != match.Key :
                    !FjLeagueRace.IsLeague(rank, score.Comp, match.Comp))) return RaceOff("r2");

            SeasonData data;
            ScorerBoards boards;
            DateTime? snapshot;
            lock (Gate)
            {
                data = LastSeasonData;
                if (data?.Matches == null || _scorerBoards == null || string.IsNullOrWhiteSpace(data.Club) ||
                    !string.Equals(data.Club, _statsClub, StringComparison.OrdinalIgnoreCase) ||
                    FjRank.CompetitionKey(data.Division) != match.Key ||
                    !string.IsNullOrWhiteSpace(_scorerDivision) && FjRank.CompetitionKey(_scorerDivision) != match.Key)
                    return RaceOff("r3");
                if (!_scorerBoards.TryGetValue(match.Key, out boards) && !_scorerBoards.TryGetValue("", out boards))
                    return RaceOff("r4");
                snapshot = _statsDate;
            }
            string club = data.Club.Trim(), longClub = data.ClubLongName?.Trim();
            bool OwnTeam(string value) => !string.IsNullOrWhiteSpace(value) &&
                (string.Equals(value.Trim(), club, StringComparison.OrdinalIgnoreCase) ||
                 string.Equals(value.Trim(), longClub, StringComparison.OrdinalIgnoreCase));
            string code = FjRank.ClubCode(club);
            if (code.Length == 0) code = FjRank.ClubCode(longClub);
            string manager = (score.Side == "a") != theirs ? score.Away : score.Home;
            if (!OwnTeam(manager) && (code.Length == 0 || code != FjRank.ClubCode(manager))) return RaceOff("r5");
            string opponent = score.Side == "a" ? score.Away : score.Home;
            string opponentCode = theirs ? FjRank.ClubCode(opponent) : null;

            // Matches contains played results, not future fixtures. Exclude
            // today as well if a refresh already included this same match.
            bool dated = DateTime.TryParseExact(match.Day, "yyyy-MM-dd", CultureInfo.InvariantCulture,
                DateTimeStyles.None, out var day);
            if (dated && snapshot.HasValue && snapshot.Value.Date > day.Date) return RaceOff("r6");
            int played = 0;
            foreach (var result in data.Matches)
            {
                if (!result.League || result.Friendly || result.PlayOff || result.GoalsFor < 0 || result.GoalsAgainst < 0 ||
                    dated && (result.Date is not DateTime whenPlayed || whenPlayed.Date >= day.Date)) continue;
                if (++played > 2) break;
            }
            if (played <= 2) return RaceOff("r7");
            // stat-keep-v1d (Fable on v1c): a board kept from an older read is not raced once our league played after that day (as mod-fjcard)
            if (boards.Kept is DateTime kept)
                foreach (var result in data.Matches)
                    if (result.League && !result.Friendly && result.Date is DateTime when && when.Date > kept.Date && (!dated || when.Date < day.Date)) return RaceOff("r10");

            string scorer = (card.Who.First + " " + card.Who.Last).Trim();
            string helper = card.Ast?.Name?.Trim();
            if (helper is "?" or "？" or "–" or "—" or "-" || RaceNameMatch(scorer, helper) > 0) helper = null;

            FjRankRow[] Full(List<ScorerEntry> board, List<FjRankRow> sample, string player, bool assist)
            {
                if (theirs && (board == null || string.IsNullOrWhiteSpace(player))) return null;
                if (board == null || board.Count < (theirs ? 1 : 2) || board.Count > 30) { RaceOff("r8"); return null; }
                // A web excerpt can be newer than the cache. Verify actual
                // ranked rows for this category; never mix two different totals.
                if (!native && !RaceSampleMatches(board, sample)) { RaceOff("r9"); return null; }
                int best = 0, chosen = -1;
                if (!string.IsNullOrWhiteSpace(player))
                    for (int i = 0; i < board.Count; ++i)
                    {
                        var r = board[i];
                        bool ours = r.Mine || OwnTeam(r.Team) || (code.Length > 0 && code == r.Code);
                        if (theirs == ours) continue;
                        if (theirs && !string.Equals(r.Team, opponent, StringComparison.OrdinalIgnoreCase) &&
                            (opponentCode.Length == 0 || r.Code != opponentCode)) continue;
                        int quality = RaceNameMatch(r.Name, player);
                        if (quality == 0 || quality < best) continue;
                        chosen = quality > best ? i : -1; // a same-team ambiguity has no focus
                        best = quality;
                    }
                if (theirs && (chosen < 0 || board[chosen].Value <= 0)) return null;
                var rows = new FjRankRow[board.Count];
                for (int i = 0; i < board.Count; ++i)
                {
                    var r = board[i];
                    rows[i] = new FjRankRow { Rk = r.Rank, N = r.Name, Team = r.Code, V = r.Value,
                        Me = !assist && i == chosen, As = assist && i == chosen };
                }
                return rows;
            }

            // A weekly board cannot prove an individual incident or a prior
            // position. Never add today's goal to V or trust an isolated Up.
            _raceOff = null;   // Fable S-5: a later failure for the same reason logs again
            var goals = Full(boards.Goals, rank?.G, scorer, false);
            var assists = Full(boards.Assists, rank?.A, helper, true);
            if (theirs && (goals != null || assists != null))
                opponentRank = new FjRank { N = 4, Competition = match.Comp, League = match.Comp,
                    G = goals?.ToList(), A = assists?.ToList() };
            return FjLeagueRace.Pick(goals, assists, !match.Cup, played);
        }

        private static bool RaceSampleMatches(List<ScorerEntry> board, List<FjRankRow> sample)
        {
            if (sample == null || sample.Count is < 1 or > 30) return false;
            bool ranked = false;
            foreach (var item in sample)
            {
                if (item == null) return false;
                if (item.Lb == 1 || item.Rk is "–" or "—" or "-" || item.V == 0) continue;
                if (FjRank.PositionOf(item) == 0 || item.V < 0) return false;
                var team = FjRank.ClubCode(item.Team);
                int matches = 0;
                foreach (var r in board)
                {
                    if (r.Rank != item.Rk || r.Value != item.V || RaceNameMatch(r.Name, item.N) == 0) continue;
                    if (!string.IsNullOrEmpty(r.Code) && team.Length > 0 && team != r.Code) continue;
                    ++matches;
                }
                if (matches != 1) return false;
                ranked = true;
            }
            return ranked;
        }

        private static int RaceNameMatch(string a, string b)
        {
            if (string.IsNullOrWhiteSpace(a) || string.IsNullOrWhiteSpace(b)) return 0;
            static int Cut(string s) => s.Length > 2 && s[1] == '.' && s[2] != ' ' ? 1 : s.LastIndexOf(' ');
            int i = Cut(a), j = Cut(b);
            // Abbreviated exact strings cannot break a same-club ambiguity.
            if (string.Equals(a, b, StringComparison.OrdinalIgnoreCase))
                return i < 0 ? 1 : a[..i].TrimEnd('.').Length == 1 ? 2 : 3;
            if (!string.Equals(a[(i + 1)..], b[(j + 1)..], StringComparison.OrdinalIgnoreCase)) return 0;
            if (i < 0 || j < 0) return 1;
            return (a[..i].TrimEnd('.').Length == 1 || b[..j].TrimEnd('.').Length == 1) &&
                char.ToUpperInvariant(a[0]) == char.ToUpperInvariant(b[0]) ? 2 : 0;
        }

        // Native-only fallback when there was no web model. A null rank on a received R7
        // card means the user disabled the panel and must not trigger a second lookup.
        internal static FjRank ScorerRanks(string scorer, string assister, int? seasonGoals, int? seasonAssists,
            string home, string away, int? today, int ours, string cupOnly = null)
        {
            // The web snapshot may predate PublishStats. If there is no scoped scorer
            // board, leave its fact strip alone and skip parsing the live match entirely.
            if (cupOnly != null)
            {
                lock (Gate)
                    if (_scorerBoards == null || !_scorerBoards.Any(b => b.Key.Length > 0 && b.Value.Goals != null))
                        return null;
            }
            var match = ScorerMatch(home, away);
            if (match.Comp == null || (cupOnly != null && (!match.Cup ||
                FjRank.CompetitionKey(FjRank.ShortCompetition(match.Comp)) != FjRank.CompetitionKey(cupOnly)))) return null;
            ScorerBoards group = null;
            string club, clubLong, league;
            lock (Gate)
            {
                if (!match.Cup || match.Key != FjRank.CompetitionKey(match.Division))
                    _scorerBoards?.TryGetValue(match.Key, out group);
                if (!match.Cup && group == null) _scorerBoards?.TryGetValue("", out group);
                club = _statsClub?.Trim(); clubLong = _scorerClubLong?.Trim(); league = _scorerDivision ?? match.Division;
            }
            string label = FjRank.ShortCompetition(match.Comp);
            if (cupOnly != null && group?.Goals == null) return null;
            if (match.Cup && group?.Goals == null)
            {
                var facts = new List<FjCupFact>(3);
                if (ours > 0 && ScorerCupTotal(match.Key, match.Day, home, away, ours) is { } total) facts.Add(total);
                void Fact(string title, int count) => facts.Add(new FjCupFact {
                    Label = title, Value = count.ToString(CultureInfo.InvariantCulture) + "골"
                });
                if (today > 0 && today <= ours) Fact("오늘 개인 득점", today.Value);
                if (ours > 0) Fact("오늘 팀 득점", ours);
                return facts.Count == 0 ? null : new FjRank {
                    N = 4, Competition = label, Cup = true, G = new(), A = new(), Facts = facts
                };
            }
            if (group?.Goals == null && group?.Assists == null) return null;
            string code = FjRank.ClubCode(club);
            if (code.Length == 0) code = FjRank.ClubCode(clubLong);
            return new FjRank { N = 4, League = match.Cup ? null : FjRank.ShortCompetition(league),
                Competition = label, Cup = match.Cup,
                G = Pick(group.Goals, scorer, match.Cup ? null : seasonGoals, true),
                A = Pick(group.Assists, assister, match.Cup ? null : seasonAssists, false) };

            static bool Same(string x, string y) => string.Equals(x, y, StringComparison.OrdinalIgnoreCase);
            static int Match(string candidate, string player)
            {
                if (string.IsNullOrEmpty(player)) return 0;
                if (Same(candidate, player)) return 3;
                if (candidate.Length > 2 && candidate[1] == '.' && candidate[2] != ' ') candidate = candidate.Insert(2, " ");
                if (player.Length > 2 && player[1] == '.' && player[2] != ' ') player = player.Insert(2, " ");
                int i = candidate.LastIndexOf(' '), j = player.LastIndexOf(' ');
                if (!Same(candidate[(i + 1)..], player[(j + 1)..])) return 0;
                if (i < 0 || j < 0) return 1;
                // Initials may expand in one feed. Two different full names cannot be inferred.
                string a = candidate[..i].TrimEnd('.'), b = player[..j].TrimEnd('.');
                return (a.Length == 1 || b.Length == 1) &&
                    char.ToUpperInvariant(candidate[0]) == char.ToUpperInvariant(player[0]) ? 2 : 0;
            }

            List<FjRankRow> Pick(List<ScorerEntry> board, string player, int? total, bool goal)
            {
                var result = new List<FjRankRow>(goal ? 4 : 2);
                if (board == null) return result;
                string name = player?.Trim();
                ScorerEntry picked = null;
                int quality = 0;
                foreach (var r in board)
                {
                    int q = Match(r.Name, name);
                    if (q == 0) continue;
                    bool ours = r.Mine || (!string.IsNullOrEmpty(r.Team) && (Same(r.Team, club) || Same(r.Team, clubLong))) ||
                        (code.Length > 0 && Same(r.Code, code));
                    if (ours) q += 3;
                    else if (!string.IsNullOrEmpty(club) && !string.IsNullOrEmpty(r.Team)) continue;
                    if (q < quality) continue;
                    picked = q > quality ? r : null; // unresolved same-club names cannot claim a rank
                    quality = q;
                }
                void Add(ScorerEntry r, bool highlight) => result.Add(new FjRankRow {
                    Rk = r.Rank, N = r.Name, Team = r.Code ?? code, V = r.Value,
                    Me = goal && highlight, As = !goal && highlight
                });
                int n = Math.Min(board.Count, goal ? 3 : 1);
                bool shown = false;
                for (int i = 0; i < n; i++)
                {
                    bool hit = ReferenceEquals(board[i], picked);
                    Add(board[i], hit);
                    shown |= hit;
                }
                if (picked != null && !shown) Add(picked, true);
                else if (quality == 0 && !string.IsNullOrEmpty(name) && total >= 0)
                    Add(new ScorerEntry(name, club, total.Value, true, "–"), true);
                return result;
            }
        }

        internal static string LastH2hLine(string opp, string todayDate)
        {
            if (string.IsNullOrWhiteSpace(opp)) return "";
            List<(string Date, int Month, string Opp, int Us, int Them)> list;
            lock (Gate) list = _h2hResults;
            if (list == null || list.Count == 0) return "";
            string d0 = (todayDate ?? "").Length >= 10 ? todayDate.Substring(0, 10) : "9999-99-99";
            for (int i = list.Count - 1; i >= 0; i--)
            {
                var r = list[i];
                if (!string.Equals(r.Opp, opp.Trim(), StringComparison.OrdinalIgnoreCase)) continue;
                if (r.Date.Length == 10 && d0.Length == 10 && string.CompareOrdinal(r.Date, d0) >= 0) continue;
                string res = r.Us > r.Them ? "승" : r.Us < r.Them ? "패" : "무";
                return "지난 맞대결 " + r.Us + "-" + r.Them + " " + res + (r.Month > 0 ? " (" + r.Month + "월)" : "");
            }
            return "";
        }

        internal static (string Name, string Line) OpponentWatchPlayer(string opp, List<LiveMatch.Man> oppMen)
        {
            Dictionary<string, (string Name, int Goals)> map;
            lock (Gate) map = _oppTopScorers;
            if (map != null && !string.IsNullOrWhiteSpace(opp) && map.TryGetValue(opp.Trim(), out var top))
                return (top.Name, "상대 득점 1위 · 리그 " + top.Goals + "골");
            if (oppMen != null && oppMen.Count > 0)
            {
                for (int i = oppMen.Count - 1; i >= 0; i--)
                    if (oppMen[i] != null && !string.IsNullOrWhiteSpace(oppMen[i].name) && !(oppMen[i].on > 0))
                        return (oppMen[i].name, "상대 공격 경계 1순위");
            }
            return (string.IsNullOrWhiteSpace(opp) ? "상대 키맨" : opp.Trim(), "상대 주요 선수");
        }

        /// <summary>The club crest, a face (or the kit) or another club's crest as a small PNG; null when there is none.</summary>
        public static byte[] Picture(string kind, uint? id, string name = null)
        {
            ReportArtwork art;
            lock (Gate) art = _art;
            if (art == null) return null;
            string key = kind + ":" + (id?.ToString(CultureInfo.InvariantCulture) ?? "") + ":" + (name ?? "");
            if (Pictures.TryGetValue(key, out var cached)) return cached;
            byte[] png = null;
            try
            {
                var image = kind switch
                {
                    "crest" => art.Crest,
                    "face" => art.OwnFace(id) ?? FmFaces.Image(id) ?? (id is uint man && (FmFaces.IsNewgen(man) || FmFaces.Wants(man)) ? null : art.Kit),   // fm-face-v2: FM's own face counts at once. face-more-v1: no kit for a newgen, it was kept as his picture and his face never got in
                    "club" => art.ClubLogo(id),
                    "league" => art.Trophy(_division),
                    "comp" => art.Trophy(name),
                    "trophy" => art.TrophyOrDrawn(name),   // drawn-trophy-v1: cabinets and trophy rows (a drawn trophy when no pack has one)
                    "complogo" => art.CompLogo(name),
                    _ => null,
                };
                var bytes = image?.Contents?.Value;
                if (bytes != null && bytes.Length > 0)
                {
                    try { BeforePictures?.Invoke(); } catch (Exception) { }
                    png = ArtworkPixels.SmallPng(bytes, kind == "face" ? 200 : kind == "comp" || kind == "trophy" ? 240 : kind == "complogo" ? 360 : kind == "crest" || kind == "club" ? 256 : 128); // trophies stand tall in the cabinet; club crests up to 256 px so the scoreboard stays sharp on 125–150 % screens
                }
            }
            catch (Exception) { png = null; }
            if (Pictures.Count < 400 && (png != null || kind is not ("face" or "club"))) Pictures[key] = png;   // a missing face or crest may still come (fm-face-v2, fm-photo-v1)
            if (png == null && kind == "face" && id is uint shown) FmFaces.First(shown);
            return png;
        }
    }

    /// <summary>
    /// Recent results of every team in the league. The game's table gives only totals, so each
    /// read is compared with the last one: a team whose played count went up won, drew or lost by
    /// the change in its totals. Kept in a small file so it survives restarts; it fills as the
    /// season is played with the dashboard in use.
    /// </summary>
    internal static class LeagueForm
    {
        internal static string File; // set by the plugin
        private static readonly object Gate = new();
        private static Book _book;

        internal sealed class Book
        {
            public string Key;
            public Dictionary<string, Team> Teams = new(StringComparer.Ordinal);
        }

        internal sealed class Team
        {
            public int Played, Won, Drawn, Lost;
            public string Results = "";
        }

        private static readonly JsonSerializerOptions Options = new() { IncludeFields = true };

        // v5.18.5: exact league results of every team, from each team's own fixture list (oldest first), with the
        // played count they were read at. "Sig" = division + the table's total of games played: when the table
        // moves on (a round was played) the fixture lists are read again, once per change.
        private static Dictionary<string, (int Played, string Results)> _exact = new(StringComparer.Ordinal);
        private static string _exactSig, _tableSig, _triedSig, _fixtureCareer;

        private static string Sig(string division, int playedSum) => (division ?? "") + "|" + playedSum.ToString(CultureInfo.InvariantCulture);

        /// <summary>True when the table moved on since the teams' fixture lists were last read (and not tried yet for it).</summary>
        public static bool WantsFixtures { get { lock (Gate) return _tableSig != null && _exactSig != _tableSig && _triedSig != _tableSig; } }

        // yb-pre-v1 (jacob 12-12 card A "라운드 시작 전"): the same fixture lists also carry the league's games still to come and the ones
        // just played. Kept: every league game from 10 days before to 21 days after the game date (one row per game), so YagoBet can open a
        // slip on the next round before it starts and settle it when the table moves on again. Memory only; the app keeps its own copy.
        private static List<LiveSnapshot.RoundFx> _round; private static DateTime _roundDay;
        public static List<LiveSnapshot.RoundFx> Round { get { lock (Gate) return _round; } }

        // form5-v1 (jacob 12-22 "여기 마우스올려놓으면 그경기 결과나오게해줘 · 팀이랑 스코어"): the games behind every team's last-5 column,
        // from the same fixture lists (no extra read). One row per game, oldest first; a team's five = the last five rows naming it.
        private static List<LiveSnapshot.RoundFx> _last5;
        public static List<LiveSnapshot.RoundFx> Last5 { get { lock (Gate) return _last5; } }

        public static void FixturesStarted() { lock (Gate) _triedSig = _tableSig; }

        /// <summary>Reads every league team's results from the stats read's fixture lists. Returns how many teams got results.</summary>
        public static int ReadFixtures(GameRecord raw)
        {
            try
            {
                string division = SeasonDataBuilder.Text(raw.Get(SeasonSpec.Division + ".Name"));
                var rows = raw.Items(SeasonSpec.LeagueFixStages).Select(st => st.Items(SeasonSpec.LeagueFixRows))
                    .OrderByDescending(l => l.Count).FirstOrDefault();
                if (division == null || rows == null || rows.Count < 4) return 0;
                var found = new Dictionary<string, (int, string)>(StringComparer.Ordinal);
                int sum = 0;
                DateTime? today = SeasonDataBuilder.Date(raw.Get("CurrentGameDate"));
                // Reuse the existing year-0 fixture pass. Bind the data to this read's own
                // save, not the linked-career alias. Keep no game objects in the side cache.
                var live = LiveHub.LastSeasonData;
                string career = LeagueSnapshot.Career(raw.Get("GameName"), raw.Get("GameStartDate"));
                string season = SeasonDataBuilder.Text(raw.Get(SeasonSpec.Division + ".SeasonName"));
                string club = SeasonDataBuilder.Text(raw.Get(SeasonSpec.Team + ".Name"));
                var lab = today.HasValue && career != null && career == _fixtureCareer && live != null &&
                    live.Division == division && season != null && live.Season == season && club != null &&
                    (club == live.Club || club == live.ClubLongName) && raw.Get("IsDuringMatch") == "False" &&
                    raw.Get("IsViewingMatch") == "False" ? new List<LiveHub.LabTeam>(rows.Count) : null;
                var round = new Dictionary<string, LiveSnapshot.RoundFx>(StringComparer.Ordinal);
                var last5 = new Dictionary<string, LiveSnapshot.RoundFx>(StringComparer.Ordinal);
                var runIn = lab == null ? null : new HashSet<(DateTime Day, string Home, string Away)>();
                // Resolve the opponent only once all team names are known. Reuse the strings
                // already read in this pass. No additional GameRecord fields or fixture visits.
                var labOpponents = lab == null ? null : new List<string[]>(rows.Count);
                foreach (var row in rows)
                {
                    string team = SeasonDataBuilder.Text(row.Get("Team.Name"));
                    int played = SeasonDataBuilder.Int(row.Get("LeagueGamesPlayed")) ?? -1;
                    if (played >= 0) sum += played;
                    if (team == null || played < 0) continue;
                    var games = new List<(DateTime When, int Home, int Gf, int Ga, string Opp)>();
                    foreach (var f in row.Items(SeasonSpec.LeagueFixTeam).SelectMany(t => t.Items(SeasonSpec.LeagueFixList)))
                    {
                        try { AddRound(round, f, division, today, runIn); } catch (Exception) { }
                        if (!SeasonDataBuilder.Bool(f.Get("HasResult")) || SeasonDataBuilder.Bool(f.Get("IsLiveMatch"))) continue;
                        if (SeasonDataBuilder.Bool(f.Get("Competition.IsFriendly")) || SeasonDataBuilder.Bool(f.Get("IsPlayOffs"))) continue;
                        if (SeasonDataBuilder.Text(f.Get("Competition.Name")) != division) continue;
                        string home = SeasonDataBuilder.Text(f.Get("HomeTeam.Name")), away = SeasonDataBuilder.Text(f.Get("AwayTeam.Name"));
                        int? hs = SeasonDataBuilder.Int(f.Get("HomeScore")), aw = SeasonDataBuilder.Int(f.Get("AwayScore"));
                        if (hs == null || aw == null || (home != team && away != team)) continue;
                        int us = home == team ? hs.Value : aw.Value, them = home == team ? aw.Value : hs.Value;
                        games.Add((SeasonDataBuilder.Date(f.Get("FixtureDate")) ?? DateTime.MaxValue, home == team ? 1 : 0, us, them, home == team ? away : home));
                    }
                    var ordered = games.OrderBy(g => g.When).ToArray();
                    if (lab != null)
                    {
                        // A partial list would shorten streaks and bias both PPG rankings.
                        if (ordered.Length != played || ordered.Any(g => g.When.Date > today.Value.Date || g.Gf < 0 || g.Ga < 0))
                            lab = null;
                        else
                        {
                            long? id = live.TeamIds != null && live.TeamIds.TryGetValue(team, out var teamId) ? (long?)teamId : null;
                            lab.Add(new LiveHub.LabTeam(team, id, team == live.Club || team == live.ClubLongName ? 1 : 0,
                                ordered.Select(g => (g.When.Year * 10000 + g.When.Month * 100 + g.When.Day, g.Home, g.Gf, g.Ga, -1)).ToArray()));
                            labOpponents.Add(ordered.Select(g => g.Opp).ToArray());
                        }
                    }
                    if (ordered.Length == 0) continue;
                    foreach (var g in ordered.Skip(Math.Max(0, ordered.Length - 5)))
                    {
                        if (g.Opp == null || g.When == DateTime.MaxValue) continue;
                        string gd = g.When.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), gh = g.Home == 1 ? team : g.Opp, ga = g.Home == 1 ? g.Opp : team;
                        last5[gd + "|" + gh + "|" + ga] = new LiveSnapshot.RoundFx { d = gd, h = gh, a = ga, hs = g.Home == 1 ? g.Gf : g.Ga, @as = g.Home == 1 ? g.Ga : g.Gf, r = true };
                    }
                    found[team] = (played, new string(ordered.Select(g => g.Gf > g.Ga ? 'W' : g.Gf < g.Ga ? 'L' : 'D').ToArray()));
                }
                if (lab != null && lab.Count == rows.Count)
                {
                    var index = new Dictionary<string, int>(StringComparer.Ordinal);
                    for (int i = 0; i < lab.Count; i++) index[lab[i].Name] = i;
                    for (int i = 0; i < lab.Count; i++)
                    {
                        var fixtures = lab[i].Games;
                        for (int j = 0; j < fixtures.Length; j++)
                            if (labOpponents[i][j] is string opponent && index.TryGetValue(opponent, out int other) && other != i)
                                fixtures[j].Opp = other;
                    }
                }
                lock (Gate) { if (round.Count > 0) _round = round.Values.OrderBy(x => x.d).ThenBy(x => x.h).Take(120).ToList(); }
                lock (Gate)
                {
                    string sig = Sig(division, sum);
                    // Early in a round fewer than half the clubs may have played; zero
                    // appearances are legitimate when the table itself also says zero.
                    LiveHub.LabResults = lab != null && lab.Count == rows.Count && lab.Count == live.Standings.Count &&
                        lab.Count(t => t.Mine == 1) == 1 && lab.Select(t => t.Name).Distinct(StringComparer.Ordinal).Count() == lab.Count &&
                        sum > 0 && sum % 2 == 0 && sig == _tableSig && _fixtureCareer == career
                        ? new LiveHub.LabTable(career, today.Value.Date, division, season, sum / 2, lab.ToArray())
                            { RunIn = runIn?.ToArray() } : null;
                    if (found.Count * 2 < rows.Count) { LiveHub.Trace?.Invoke($"Yagobi table form: fixture lists gave results for {found.Count} of {rows.Count} teams"); return found.Count; }
                    _exact = found;
                    _exactSig = sig;
                    _last5 = last5.Count > 0 ? last5.Values.OrderBy(x => x.d, StringComparer.Ordinal).ThenBy(x => x.h, StringComparer.Ordinal).Take(160).ToList() : null;
                }
                LiveHub.Trace?.Invoke($"Yagobi table form: read {found.Count} of {rows.Count} teams' fixture lists");
                return found.Count;
            }
            catch (Exception) { return 0; }
        }

        private static void AddRound(Dictionary<string, LiveSnapshot.RoundFx> round, GameRecord f, string division, DateTime? today,
            HashSet<(DateTime Day, string Home, string Away)> runIn)
        {
            if (today == null || SeasonDataBuilder.Bool(f.Get("Competition.IsFriendly")) || SeasonDataBuilder.Bool(f.Get("IsPlayOffs"))) return;
            if (SeasonDataBuilder.Text(f.Get("Competition.Name")) != division) return;
            DateTime? when = SeasonDataBuilder.Date(f.Get("FixtureDate"));
            string home = SeasonDataBuilder.Text(f.Get("HomeTeam.Name")), away = SeasonDataBuilder.Text(f.Get("AwayTeam.Name"));
            if (when == null || home == null || away == null) return;
            double days = (when.Value.Date - today.Value.Date).TotalDays;
            if (runIn != null && days >= 0 && f.Get("HasResult") == "False" && f.Get("IsLiveMatch") == "False")
                runIn.Add((when.Value.Date, home, away));
            if (days < -10 || days > 21) return;
            string day = when.Value.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), key = day + "|" + home + "|" + away;
            bool live = SeasonDataBuilder.Bool(f.Get("IsLiveMatch")), done = SeasonDataBuilder.Bool(f.Get("HasResult")) && !live;
            var x = new LiveSnapshot.RoundFx { d = day, h = home, a = away, lv = live };
            if (done) { x.hs = SeasonDataBuilder.Int(f.Get("HomeScore")); x.@as = SeasonDataBuilder.Int(f.Get("AwayScore")); x.r = x.hs != null && x.@as != null; }
            if (!round.TryGetValue(key, out var had) || (x.r && !had.r)) round[key] = x;
        }

        /// <summary>Updates the book from this read and returns each team's last results (oldest first).</summary>
        public static Dictionary<string, string> Update(SeasonData d)
        {
            var result = new Dictionary<string, string>(StringComparer.Ordinal);
            try
            {
                lock (Gate)
                {
                    string key = (d.Career ?? "") + "|" + (d.Club ?? "") + "|" + (d.Season ?? "") + "|" + (d.Division ?? "");
                    string career = (d.SaveName ?? d.Career) + "|" + (d.CareerStart ?? "");
                    bool newBook = _book == null || _book.Key != key;
                    if (newBook) { _book = Load(key); _round = null; _last5 = null; }
                    // Identical table totals are possible in different saves or after a rewind.
                    // round-own-v1: the day went back (an older save), so the round of before has not been played yet either.
                    bool back = d.Date is DateTime gameDay && gameDay.Date < _roundDay; if (d.Date != null) _roundDay = d.Date.Value.Date;
                    if (newBook || back || _fixtureCareer != career || (LiveHub.LabResults is { } prior && d.Date is DateTime day && day.Date < prior.Day))
                    {
                        if (_fixtureCareer != null && _fixtureCareer != career) { InboxRead.Forget(); RecapFun.Forget(); }   // another save: its mail and its recap are its own
                        _fixtureCareer = career;
                        _round = null;
                        _exact.Clear();
                        _last5 = null;
                        _triedSig = _exactSig = null;
                        LiveHub.LabResults = null;
                    }
                    bool changed = false;
                    _tableSig = d.Standings.Count >= 4 ? Sig(d.Division, d.Standings.Sum(x => x.Record?.Played ?? 0)) : null;
                    if (LiveHub.LabResults is { } held && _tableSig != Sig(held.Division, 2 * held.Played)) LiveHub.LabResults = null;
                    foreach (var row in d.Standings)
                    {
                        if (row.Team == null || row.Record == null) continue;
                        var r = row.Record;
                        if (!_book.Teams.TryGetValue(row.Team, out var team))
                        {
                            _book.Teams[row.Team] = team = new Team { Played = r.Played, Won = r.Won, Drawn = r.Drawn, Lost = r.Lost };
                            changed = true;
                        }
                        else if (r.Played < team.Played || r.Won < team.Won || r.Drawn < team.Drawn || r.Lost < team.Lost)
                        {
                            // An older save was loaded: start this team's run again.
                            team.Played = r.Played; team.Won = r.Won; team.Drawn = r.Drawn; team.Lost = r.Lost; team.Results = "";
                            changed = true;
                        }
                        else if (r.Played > team.Played)
                        {
                            int won = r.Won - team.Won, drawn = r.Drawn - team.Drawn, lost = r.Lost - team.Lost;
                            if (won + drawn + lost == r.Played - team.Played)
                                team.Results = (team.Results + new string('L', lost) + new string('D', drawn) + new string('W', won));
                            else team.Results = "";
                            if (team.Results.Length > 10) team.Results = team.Results.Substring(team.Results.Length - 10);
                            team.Played = r.Played; team.Won = r.Won; team.Drawn = r.Drawn; team.Lost = r.Lost;
                            changed = true;
                        }
                        // The teams' own fixture lists, when read at this very played count, are exact: they win, and seed the book.
                        if (_exact.TryGetValue(row.Team, out var exact) && exact.Played == r.Played && exact.Results.Length >= Math.Min(5, r.Played))
                        {
                            string last = exact.Results.Length > 10 ? exact.Results.Substring(exact.Results.Length - 10) : exact.Results;
                            if (team.Results != last) { team.Results = last; changed = true; }
                        }
                        // form-gap-v1: a team with a game in hand played since the last full fixture read (13 vs 12)
                        // and a fresh book (new club) had no form at all. A complete earlier read plus the table's
                        // W/D/L difference still gives the run; the order inside a gap of 2–3 games is a guess.
                        else if (exact.Results != null && exact.Played < r.Played && exact.Results.Length == exact.Played &&
                            (team.Results ?? "").Length < Math.Min(5, r.Played))
                        {
                            int w = r.Won - exact.Results.Count(c => c == 'W'), dr = r.Drawn - exact.Results.Count(c => c == 'D'),
                                l = r.Lost - exact.Results.Count(c => c == 'L');
                            if (w >= 0 && dr >= 0 && l >= 0 && w + dr + l == r.Played - exact.Played && w + dr + l <= 3)
                            {
                                string run = exact.Results + new string('L', l) + new string('D', dr) + new string('W', w);
                                if (run.Length > 10) run = run.Substring(run.Length - 10);
                                if (team.Results != run) { team.Results = run; changed = true; }
                            }
                        }
                        result[row.Team] = team.Results;
                    }
                    if (changed) Save();
                }
            }
            catch (Exception) { /* form is a nicety */ }
            return result;
        }

        private static string _held;   // whose notes the file holds (save-shelf-v1)
        private static Book Load(string key)
        {
            _held = null;
            if (File == null) return new Book { Key = key };
            var book = Read(File); _held = book?.Key;
            if (book?.Key != key) book = Read(SaveShelf.Side(File, key));
            return book?.Key == key ? book : new Book { Key = key };
        }

        private static Book Read(string path)
        {
            try
            {
                if (!System.IO.File.Exists(path)) return null;
                var book = JsonSerializer.Deserialize<Book>(System.IO.File.ReadAllText(path), Options);
                if (book?.Teams == null) return null;
                book.Teams = new Dictionary<string, Team>(book.Teams, StringComparer.Ordinal);
                return book;
            }
            catch (Exception) { return null; }
        }

        private static void Save()
        {
            try
            {
                if (File == null) return;
                string temp = File + ".tmp";
                System.IO.File.WriteAllText(temp, JsonSerializer.Serialize(_book, Options));
                SaveShelf.MakeRoom(File, _held, _book.Key); _held = _book.Key;
                System.IO.File.Copy(temp, File, true);
                System.IO.File.Delete(temp);
            }
            catch (Exception) { }
        }
    }

    /// <summary>
    /// Month by month numbers for the squad: the first read of each month keeps every player's
    /// season totals, so a month's goals, assists, minutes and average rating are the difference to
    /// the next month's first read (or to now). Kept in a small file beside the league form.
    /// </summary>
    internal static class MonthBook
    {
        internal static string File; // set by the plugin
        internal static bool RecapOnly;
        private static bool _dirty;
        private static string _loadedPath;
        private static readonly object Gate = new();
        private static Book _book;
        private static readonly JsonSerializerOptions Options = new() { IncludeFields = true };

        internal sealed class Book
        {
            public string Key;
            // One current season per owner in the same file. Keep the original
            // top-level Key and Months for compatibility with the dashboard.
            [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] public string Owner;
            [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] public Dictionary<string, Book> Others;
            public Dictionary<string, Start> Months = new(StringComparer.Ordinal);
        }

        internal sealed class Start
        {
            public string Date;
            [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)] public bool Partial;
            public Dictionary<string, Totals> Players = new(StringComparer.Ordinal);
        }

        internal sealed class Totals { public int Apps, Goals, Assists, Minutes; public double RatingSum; public long? Id; public string Name; }

        internal sealed class Month
        {
            public string month, from, to;
            public bool current;
            public List<Line> players = new();
        }

        internal sealed class Line { public string name; public long? id; public int apps, goals, assists, minutes; public double? rating; }

        private static string KeyOf(PlayerSeason p) => p.PersonId?.ToString(CultureInfo.InvariantCulture) ?? p.Name ?? "";

        private static Totals TotalsOf(PlayerSeason p) => new()
        {
            Apps = p.Appearances, Goals = p.Goals, Assists = p.Assists, Minutes = p.Minutes,
            RatingSum = p.AverageRating * p.Appearances, Id = p.PersonId, Name = p.Name,
        };

        /// <summary>Notes this read and returns up to the last four months (newest first).</summary>
        public static List<Month> Update(SeasonData d) => Read(d, capture: true);

        /// <summary>All dependable months for this panel, including more than the live JSON's
        /// four. Never record, rewind or persist anything while navigating a stale panel.</summary>
        internal static IReadOnlyList<Month> ForPanel(SeasonData d) => Read(d, capture: false);

        private static List<Month> Read(SeasonData d, bool capture)
        {
            var result = new List<Month>();
            try
            {
                if (d.Date is not DateTime today) return result;
                lock (Gate)
                {
                    string key = (d.Career ?? "") + "|" + (d.Club ?? "") + "|" + (d.Season ?? "");
                    var owner = MonthReadPlan.SaveOf(d);
                    if (RecapOnly && (owner == null || string.IsNullOrEmpty(d.Club) || string.IsNullOrEmpty(d.Season))) return result;
                    if (!RecapOnly) owner = "live:" + owner + "|" + d.Club;
                    string month = today.ToString("yyyy-MM", CultureInfo.InvariantCulture);
                    string stamp = today.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
                    var now = d.Squad.Where(p => p.Name != null).GroupBy(KeyOf)
                        .ToDictionary(g => g.Key, g => TotalsOf(g.First()), StringComparer.Ordinal);
                    if (capture)
                    {
                        if (RecapOnly && now.Count == 0) return result;
                        SelectBook(key, owner);
                        // An older save loaded: drop later snapshots, including a later day in this month.
                        foreach (var later in _book.Months.Where(p => string.CompareOrdinal(p.Key, month) > 0 ||
                            (RecapOnly && p.Key == month && string.CompareOrdinal(p.Value?.Date, stamp) > 0))
                            .Select(p => p.Key).ToList()) { _book.Months.Remove(later); _dirty = true; }
                        if (!_book.Months.ContainsKey(month))
                        {
                            bool partial = RecapOnly && ((today.Day > 1 && _book.Months.Count == 0) ||
                                PlayedAlready(d, today));
                            _book.Months[month] = FromLast(d, today, key + "|" + owner, now) ?? new Start { Date = stamp, Players = now, Partial = partial };
                            _dirty = true;
                        }
                        Remember(d, today, key + "|" + owner, now);
                        Flush();
                    }
                    if (_book == null || _book.Key != key || _book.Owner != owner || _loadedPath != File) return result;

                    bool strict = RecapOnly || !capture;
                    var months = _book.Months.Keys.Where(m => string.CompareOrdinal(m, month) <= 0)
                        .OrderBy(m => m, StringComparer.Ordinal).ToList();
                    for (int i = months.Count - 1; i >= 0 && (!capture || result.Count < 4); i--)
                    {
                        var start = _book.Months[months[i]];
                        bool current = months[i] == month;
                        var next = i + 1 < months.Count ? _book.Months[months[i + 1]] : null;
                        if (start?.Players == null || (!current && next?.Players == null)) continue;
                        if (strict && (!CompleteStart(start, d, stamp) ||
                            (!current && (!CompleteStart(next, d, stamp) || !Consecutive(months[i], months[i + 1]))))) continue;
                        var end = current ? now : next.Players;
                        var m = new Month
                        {
                            month = months[i], from = start.Date, current = current,
                            to = current ? stamp : next.Date,
                        };
                        foreach (var pair in end)
                        {
                            start.Players.TryGetValue(pair.Key, out var before);
                            var after = pair.Value;
                            // No baseline for a new signing (or a loan return): his previous club's
                            // season totals are not this club's goals for the month.
                            if (after == null || (strict && (before == null || after.Goals < before.Goals ||
                                after.Assists < before.Assists || after.Minutes < before.Minutes))) continue;
                            int apps = after.Apps - (before?.Apps ?? 0);
                            if (apps <= 0) continue;
                            double sum = after.RatingSum - (before?.RatingSum ?? 0);
                            double? monthRating = sum > 0 ? Math.Round(sum / apps, 2) : (double?)null;
                            // The earlier total can be missing (an appearance that had no rating yet). Then the
                            // month would look far too good (9.90 for two quiet games): such a value cannot fit
                            // the season average. Keep the legacy dashboard fallback only there.
                            // A recap never presents the season rating as a monthly result.
                            int others = after.Apps - apps;
                            if (monthRating != null && (monthRating > 10 || sum > after.RatingSum - 3.0 * others + 0.05))
                                monthRating = !strict && after.Apps > 0 && after.RatingSum > 0
                                    ? Math.Round(after.RatingSum / after.Apps, 2) : null;
                            if (strict && (before.Apps > 0 && before.RatingSum <= 0 || sum > apps * 10 || !double.IsFinite(sum)))
                                monthRating = null;
                            m.players.Add(new Line
                            {
                                name = after.Name, id = after.Id, apps = apps,
                                goals = Math.Max(0, after.Goals - (before?.Goals ?? 0)), assists = Math.Max(0, after.Assists - (before?.Assists ?? 0)),
                                minutes = Math.Max(0, after.Minutes - (before?.Minutes ?? 0)),
                                rating = monthRating,
                            });
                        }
                        // Preserve a completed quiet month in the panel navigator even if no
                        // player appeared. Keep the original live JSON contract unchanged.
                        if (m.players.Count > 0 || (!capture && !current)) result.Add(m);
                    }
                }
            }
            catch (Exception) { /* a nicety */ }
            return result;
        }

        // month-last-v1 (PC 12-24: 1 May's match counted in April, because May was first read on 3 May).
        // The last read before a new month is that month's true start, when no match was missed in between.
        private static Start _last;
        private static string _lastKey, _lastMonth;
        private static DateTime _lastMatch;

        private static DateTime LatestMatch(SeasonData d, DateTime before)
        {
            var latest = DateTime.MinValue;
            foreach (var m in d.Matches)
                if (m.Date is DateTime at && at.Date < before && at.Date > latest) latest = at.Date;
            return latest;
        }

        private static Start FromLast(SeasonData d, DateTime today, string key, Dictionary<string, Totals> now)
        {
            var first = new DateTime(today.Year, today.Month, 1);
            if (_last == null || _lastKey != key || _lastMonth != first.AddMonths(-1).ToString("yyyy-MM", CultureInfo.InvariantCulture)) return null;
            if (_lastMatch != LatestMatch(d, first)) return null;
            // Only when this month already has a match, and nobody played more than those matches since the last read.
            int games = d.Matches.Count(m => !m.Friendly && m.Date is DateTime at && at.Date >= first && at.Date <= today.Date);
            if (games == 0 || now.Any(p => p.Value.Apps - (_last.Players.TryGetValue(p.Key, out var was) ? was.Apps : p.Value.Apps) > games)) return null;
            return new Start { Date = first.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), Players = _last.Players };
        }

        private static void Remember(SeasonData d, DateTime today, string key, Dictionary<string, Totals> now)
        {
            _last = new Start { Players = now };
            _lastKey = key;
            _lastMonth = today.ToString("yyyy-MM", CultureInfo.InvariantCulture);
            _lastMatch = LatestMatch(d, today.Date.AddDays(1));
        }

        private static bool PlayedAlready(SeasonData d, DateTime boundary) =>
            d.Matches.Any(m => !m.Friendly && m.Date is DateTime date &&
                date.Year == boundary.Year && date.Month == boundary.Month && date.Date <= boundary.Date);

        private static bool CompleteStart(Start start, SeasonData d, string stamp) =>
            !start.Partial && string.CompareOrdinal(start.Date, stamp) <= 0 &&
            DateTime.TryParseExact(start.Date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var day)
            && (day.Day == 1 || !PlayedAlready(d, day));

        private static bool Consecutive(string first, string second) =>
            DateTime.TryParseExact(first + "-01", "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var day)
            && day.AddMonths(1).ToString("yyyy-MM", CultureInfo.InvariantCulture) == second;

        private static void SelectBook(string key, string owner)
        {
            if (_book == null || _loadedPath != File)
            {
                _loadedPath = File;
                _dirty = false;
                _book = null;
                try
                {
                    if (File != null && System.IO.File.Exists(File))
                        _book = JsonSerializer.Deserialize<Book>(System.IO.File.ReadAllText(File), Options);
                }
                catch (Exception) { }
            }
            if (_book != null && _book.Key == key && _book.Owner == owner && _book.Months != null) return;
            // Keep an old dashboard entry until its exact career, club and season return.
            // It has no save start, so never use it as a recap-only baseline.
            const string dashboard = "live";
            var others = _book?.Others;
            if (_book != null && _book.Owner != owner)
            {
                others ??= new Dictionary<string, Book>(StringComparer.Ordinal);
                _book.Others = null;
                others[_book.Owner ?? dashboard] = _book;
            }
            if (others != null && others.Remove(owner ?? dashboard, out var saved) &&
                saved?.Key == key && saved.Owner == owner && saved.Months != null)
                _book = saved;
            else if (!RecapOnly && others != null && others.TryGetValue(dashboard, out var legacy) &&
                legacy?.Key == key && legacy.Owner == null && legacy.Months != null)
            {
                others.Remove(dashboard);
                legacy.Owner = owner;
                _book = legacy;
            }
            else
                _book = new Book { Key = key, Owner = owner };
            _book.Others = others?.Count > 0 ? others : null;
            _dirty = true;
        }

        // PanelRead.Show runs under DiskWrites.Forbid. Only the controller, back outside the
        // panel callback, flushes the changed month to the plugin's own config file.
        internal static void Flush()
        {
            lock (Gate)
            {
                if (!_dirty || File == null || DiskWrites.Forbidden || _loadedPath != File) return;
                try
                {
                    DiskWrites.Demand("the monthly player snapshots");
                    string temp = File + ".tmp";
                    System.IO.File.WriteAllText(temp, JsonSerializer.Serialize(_book, Options));
                    System.IO.File.Move(temp, File, overwrite: true);
                    _dirty = false;
                }
                catch (Exception) { /* a read-only config directory still permits session snapshots */ }
            }
        }
    }

    /// <summary>The dashboard's data, as JSON. Field names are short and stable: the page reads them.</summary>
    internal static partial class LiveSnapshot
    {
        private static readonly JsonSerializerOptions Options = new()
        {
            IncludeFields = true,
            DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
            Encoder = JavaScriptEncoder.Create(UnicodeRanges.All),
            Converters = { new FiniteDouble(), new FiniteFloat() },
        };

        /// <summary>v5.21.1 (무한로딩): one NaN or ∞ (an average over zero matches) made System.Text.Json throw, and the whole
        /// dashboard data was lost. Such a number is written as null (the page already treats null as "no value").</summary>
        internal sealed class FiniteDouble : JsonConverter<double>
        {
            public override double Read(ref Utf8JsonReader reader, Type type, JsonSerializerOptions options) => reader.TokenType == JsonTokenType.Null ? double.NaN : reader.GetDouble();
            public override void Write(Utf8JsonWriter writer, double value, JsonSerializerOptions options) { if (double.IsNaN(value) || double.IsInfinity(value)) writer.WriteNullValue(); else writer.WriteNumberValue(value); }
        }
        internal sealed class FiniteFloat : JsonConverter<float>
        {
            public override float Read(ref Utf8JsonReader reader, Type type, JsonSerializerOptions options) => reader.TokenType == JsonTokenType.Null ? float.NaN : reader.GetSingle();
            public override void Write(Utf8JsonWriter writer, float value, JsonSerializerOptions options) { if (float.IsNaN(value) || float.IsInfinity(value)) writer.WriteNullValue(); else writer.WriteNumberValue(value); }
        }

        internal sealed class Snap
        {
            public long version;
            public string source, updated, gameDate, phase, club, season, division, color, mod, nation;
            public bool recapDigital;
            /// <summary>Which save this is (career name and start), so Yagobi keeps each save's own notes.</summary>
            public string career;
            public bool seasonComplete, readyForFinalReview, hasCrest, hasLeagueLogo;
            public int seasonMvpMin;   // the fewest games that count for it
            public string seasonMvp;   // the recap's one 시즌 MVP, so the page never names a second
            public ReportBuilder.ReviewChapter[] reviewChapters;
            public Dictionary<string, string> recapHeadlines;
            public Status status;
            public List<Row> table = new();
            /// <summary>The table's form column shows all competitions (the league form was not available).</summary>
            public bool formAllComps;
            public List<Game> recent = new(), next = new();
            public Game nextFriendly;   // fri-next-v1: the next friendly (not in next)
            public List<Game> friendlies;   // pre-sea-v1: this season's friendlies, played (with score) and still to come, by date
            public List<RoundFx> formFx;    // form5-v1: the league games behind every team's last five (hover: teams + score)
            public List<RoundFx> roundFx;   // yb-pre-v1: league games from 10 days ago to 3 weeks ahead (YagoBet 미리 걸기)
            public List<Fx> fixtures;   // qol-cal-v1: the whole season in one compact list (시즌 달력 · 경기 전 점검표)
            public List<Cup> cups = new();
            public List<Side> sides = new();
            public List<Player> squad = new();
            public List<Injury> injuries = new();
            public Ach achievements;
            public Chart chart;
            public Market market;
            /// <summary>coffer-v1 (6.2 구단 금고): the club's money as the finances screen shows it (raw pounds; the page formats).</summary>
            public Fin finance;
            /// <summary>med-v1 (6.2 부상·복귀 관리): this season's injuries, healed ones too (newest first), and the game's counts by kind.</summary>
            public Med medical;
            public int? media;
            public Records records;
            public string formation;
            public List<Slot> lineup;
            public List<MonthBook.Month> months;
            public List<CupRun> cupRuns;
            public string leagueObjective;
            public List<Award> awards = new(), clubAwards = new();
            /// <summary>v5.17.5: the game's own Team of the Week and award line-ups (Team of the Year...).</summary>
            public GameTeam gameTotw;
            /// <summary>v5.17.5: the CA/PA opt-in (0 off, 1 CA, 2 CA+PA) and the ability field names met (names only), for checking.</summary>
            public int capaMode;
            public List<string> capaNames, capaProbe;
            public string capaProbeState, capaUse;
            public List<GameTeam> gameTeams;
            public LevelInfo level;
            public List<Mission> missions;
            public Paper paper;
            public List<News> news;
            public Fans fans;
            public Mood board, supporters;
            public List<Shelf> trophies;
            /// <summary>The trophy room: the whole career and, after a change of club, one room per club.</summary>
            public List<Room> trophyRooms;
            /// <summary>v5.0: young players' growth plans and the youth intakes, promises, the dressing room, the crowd, past seasons.</summary>
            public Youth youth;
            /// <summary>v5.12: the manager's shortlist with what the scouting desk ranks (visible values only).</summary>
            public List<ScoutFull> scouting;
            /// <summary>sl-all-v1: every 영입 명단 [name, count text, default 1/0].</summary>
            public List<object[]> shortlists;
            /// <summary>v5.19: the scouting pool beyond the shortlist: the game's player search list and the scouting centre's players.</summary>
            public List<ScoutFull> scoutSearch, scouted;
            /// <summary>v5.13: the match we played last with its numbers (match report; kept per match by the dashboard).</summary>
            public LiveMatch.Detail lastMatch;
            /// <summary>v5.15: training ratings, schedule, sharpness, workload and home-grown progress (visible values only).</summary>
            public TrainingRead.Info training;
            public List<PromiseRow> promises;
            /// <summary>v5.14.2: rival clubs by name (fierce ones first list), null when the game gave none.</summary>
            public List<string> rivals, rivalsFierce;
            /// <summary>crest-first-v1: club ids by name for clubs outside our table (cup and European opponents, friendlies, rivals).
            /// The quick day read keeps this list, so a foreign opponent never waits for the full read to get a crest.</summary>
            public SortedDictionary<string, uint> crests;
            public List<IssueRow> issues;
            public int? issuePlayers;
            public Crowd crowd;
            public List<SeasonLine> seasonLines;
            /// <summary>Every season of the career so far (the current one last).</summary>
            public List<CareerRow> careerSeasons;
            /// <summary>v5.16: the club's players over every recorded season (legends hall), most games first.</summary>
            public List<Legend> legends;
            /// <summary>v5.16: players who left the club (this season and the seasons before) and where they are now.</summary>
            public List<Gone> gone;
            public int? trophyTotal;
            /// <summary>trophy-engrave-v1: the manager's name, engraved on a trophy plate only when the user turns that on.</summary>
            public string manager;
            /// <summary>v5.20: an older save of this career (archive visit): record only, no achievements or Y코인.</summary>
            public bool archive;
            internal sealed class CareerLinkInfo { public string save, linked, mode; public int imported; public List<CareerLinks.Candidate> candidates; public List<string> members; }
            /// <summary>v5.20 (#34): {save, linked, candidates} for the "same career under another save name" card.</summary>
            public CareerLinkInfo careerLink;
            /// <summary>cr-gen-wait-v1: the restart generation this read was filed under ("" = the first), so 야고비 can tell a read made before it named the generation.</summary>
            public string careerGen;
            /// <summary>v5.20: 설정 › 지난 기록 › "야고비 연결 이전 기록 불러오기" is off.</summary>
            public bool pastOff;
            /// <summary>v5.20: ask before reading the seasons before 야고비 (the dashboard's confirm card).</summary>
            public bool pastAsk;
            public string latestSeason;
            public Extras extras;
            /// <summary>AI edition only: what the person's AI wrote (see LiveHub.AiPart).</summary>
            public object ai;
        }

        /// <summary>v5.16: one player's whole time at the club (recorded seasons plus this one).</summary>
        internal sealed class Legend
        {
            public long? id;
            public string name, first, last;
            public int apps, goals, assists, seasons;
            public double? rating;
            public bool current;
            public List<LegendSeason> list = new();
        }

        internal sealed class LegendSeason { public string s; public int a, g, x; public double? r; }

        /// <summary>v5.16: a player who left (sold, released or loaned out) and how he is doing now.</summary>
        internal sealed class Gone
        {
            public long? id, toId, nowClubId;
            public string name, date, fee, to, nowClub, nowDiv, nowPos, nowVmin, nowVmax;
            public double amount;
            public bool loan, free;
            public int? nowAge, nowApps, nowGoals, nowAssists;
            public double? nowRating;
        }

        /// <summary>One cup this season: the board's objective, where we stand, and every game of the run.</summary>
        internal sealed class CupRun
        {
            public string name, objective, outcome, status, outBy, outStage, outScore;
            public long? outLogo;
            public bool hasLogo;
            public List<Game> games = new();
            public Game next;
        }

        internal sealed class Slot { public string name, pos; public long? id; public int line, index; }

        internal sealed class Award { public string name, winner, detail, icon, category, date; }
        internal sealed class GameTeam { public string name, period; public List<GameTeamPlayer> players = new(); }
        internal sealed class GameTeamPlayer { public string n, pos, team; public double? r; public int? g, apps; }
        internal sealed class LevelInfo
        {
            public int level;
            public string levelText, title, specialty, xp, next, gained, levelUp;
            public double progress;
            public List<string> parts = new();
            public List<string> ladder = new();
            public int reached;
        }
        internal sealed class Mission { public string name, category, goal, status, how; public int state; }
        internal sealed class Paper { public string masthead, edition, kicker, headline, subhead, lead, quote, quoteBy; public List<string> body = new(); }
        internal sealed class News { public string kicker, title, text; }
        internal sealed class Fans { public string label, text; public int mood, level; public List<string> trends = new(); public List<string> posts = new(); }
        internal sealed class Mood { public string overall, matches, squad, transfers, vision; }
        internal sealed class Shelf { public string name; public List<string> seasons = new(); }
        internal sealed class Room { public string label, heading; public int total; public List<RoomShelf> shelves = new(); public List<Medal> medals = new(); }
        internal sealed class RoomShelf { public string name; public List<Win> wins = new(); }
        internal sealed class Win { public string season, club; public long? logo; }
        internal sealed class Medal { public string name, season; }
        internal sealed class CareerRow { public string season, club, division, position, outcome, tone, mvp, trophies, score; public bool current; public long? logo; }
        /// <summary>Fun pieces of the season report, shown in Yagobi's "스토리" view.</summary>
        internal sealed class Extras
        {
            public string mvpTitle;
            public List<Cand> mvp;
            public Rival rival;
            public List<Stock> stocks;
            public Persona style, manager;
            public string weatherHeadline;
            public List<Weather> weather;
            public List<string> jinx;
            public List<Big> big;
        }
        internal sealed class Cand { public string name, pos; public int share; public bool winner; }
        internal sealed class Youth
        {
            public int? intakeDays, candidates;
            public bool previewValid;
            public string previewTitle, previewText, previewStatus, team1, team2;
            public int debuts;
            public List<YouthRow> players = new();
            public List<CohortRow> cohorts = new();
            public List<StarterRow> starters = new();
            public List<ScoutRow> scouts = new();
            public List<Track> alumni = new();
            public string captain, vice;
            public List<YouthGame> matches = new();
            public List<YouthGame> next;   // u21-day-v1: youth fixtures still to play
        }
        internal sealed class YouthGame { public string team, comp, opp, stage, date, res; public bool home; public int gf, ga; }
        internal sealed class ScoutRow { public string name, club, nation, group, arch, pos; public long? id, clubId; public int age; public int? ovr; public Dictionary<string, int> attrs; }
        /// <summary>v5.12: a shortlisted player for the scouting desk: everything the game shows of him, hidden values never.</summary>
        internal sealed class ScoutFull
        {
            public string name, club, nation, division, pos, role, height, contract, wageText, valueMin, valueMax, scoutBest, scoutWorst, homeGrown, group;
            /// <summary>v5.19: the scout's one-line verdict as the game words it (shown only), and whether a scout is on him now.</summary>
            public string rec;
            public bool? onIt;
            /// <summary>next major ★ 팔로우: injured now, the injury in the game's words, and the days until he is back (visible values).</summary>
            public bool? inj;
            public string injText;
            public int? injDays;
            /// <summary>v5.19.2: one of the scouts' recruitment-focus recommendations.</summary>
            public bool? focus;
            /// <summary>sc-stars-v1: FM's scout report values for a focus-pool man (raw strings, visible on FM's report screen).</summary>
            public Dictionary<string, string> stars;
            public int? ovr;
            public long? id, clubId;
            public int age, apps, goals, assists, minutes;
            public int? starts, wage;
            public bool? wageShown;   // wage-week-v1
            public double rating;
            public Dictionary<string, int> attrs;
            /// <summary>attr-range-v1: attributes FM shows as a range → [low, high] (masking on); attrs then hold the midpoint.</summary>
            public Dictionary<string, int[]> arng;
            /// <summary>sl-all-v1 / stats-probe-v1 (🌍 rows): on one of our 영입 명단 · visible season numbers.</summary>
            public bool? sl;
            public Dictionary<string, double> st;
            /// <summary>world-v1 🌍 전체 선수 훑기: his league (name) and its level next to ours (1 = same reputation), and that he came from the walk.</summary>
            public double? lvl;
            public string lg;
            public bool? world;
            /// <summary>world-v1: FM's value sort number, for the walk's own score only (cleared before the page gets the row).</summary>
            public double? vsort;
            /// <summary>capa-scout-v1: CA / PA only while the person's 🔍 CA/PA 보기 is on (display only, never in any score).</summary>
            public int? ca, pa;
        }
        internal sealed class StarterRow { public string group, name; public long? id; public int ovr; public Dictionary<string, int> attrs; }
        /// <summary>What the youth book followed for a player (v5.0.1): first things, team moves, monthly attributes, the loan.</summary>
        internal sealed class Track
        {
            public string joined, firstApp, firstStart, firstGoal, firstAssist, firstTeam, cohort, debut, team, group, name;
            public long? id;
            public int? firstOvr, ovr;
            // v5.2: club totals, the last match, and the big moments.
            public int apps, goals, assists, minutes;
            public int? debutAge, bestScore, hattricks, returns, loanClubs, seasons;
            public string hattrick, captain, intDebut, caps, left, leftTo, leftFee, returned;
            public double? leftFeeRaw;
            public YouthBook.MatchLine last;
            public List<YouthBook.Mark> teams;
            public List<YouthBook.Snapshot> history;
            public List<YouthBook.LoanMark> loans;
        }
        internal sealed class YouthRow
        {
            public string name, team, group, arch, role, pos, grade, path, reason, cohort, loanClub, height, scoutBest, scoutWorst, homeGrown, blocker;
            public long? id;
            public int age, ovr, apps, mins, goals, assists, gap, score;
            public int? prev, first, loanApps, share;
            public double rating;
            public double? loanRating;
            public bool firstTeam, onLoan;
            public List<string> comps = new(), focus = new();
            public List<Attr> strengths = new(), weaknesses = new();
            public Dictionary<string, int> attrs;
            /// <summary>v5.12: every visible attribute (1-20), for the style match.</summary>
            public Dictionary<string, int> all;
            public int? starts;
            public string contract, value;
            public Track track;
        }
        internal sealed class Attr { public string name; public int value; }
        internal sealed class CohortRow { public string season, best; public int count, inFirstTeam, debuts, bestOvr, growth; public bool guess; public List<Track> members = new(); }
        internal sealed class PromiseRow { public string title, text, status, target, end; public int? daysLeft, pct; public bool ongoing; }
        internal sealed class IssueRow { public string text, player, severity; public int? level, agree, disagree; }
        internal sealed class Crowd { public double? average, expected; public int? best, last, homeGames, capacity, full, tickets; public string bestOpp, bestDate, stadium, since; }
        internal sealed class SeasonLine { public string season, club, division; public int? pos, teams, points, won, drawn, lost, gf, ga, played, crowd; public double? bal, wages; public bool current; }
        internal sealed class Rival { public string title, team, subtitle, verdict; public int played, won, drawn, lost, gf, ga; public List<string> games = new(); }
        internal sealed class Stock { public string name, buy, now, grade; public double change; }
        internal sealed class Persona { public string kicker, code, name, text; public List<Axis> axes = new(); }
        internal sealed class Axis { public string left, right, detail; public double value; public bool rightWins; }
        internal sealed class Weather { public string month, icon, label, temp, record; public int level; }
        internal sealed class Big { public bool win; public string label, opp, score, meta; }

        internal sealed class Records
        {
            public Game biggestWin, heaviestDefeat;
            public int longestWin, longestUnbeaten, cleanSheets, failedToScore;
            public CompRec home, away;
            public List<CompRec> comps = new();
        }

        internal sealed class CompRec { public string name; public int played, won, drawn, lost, gf, ga, cleanSheets; public bool league; }

        internal sealed class Market
        {
            public string paid, received, net, wages, wageBudget, arrivalsTotal, departuresTotal;
            public string transferBudget, transferBudgetStart, transferBudgetNext, wageLeft, wageBudgetNext, spend, policy;
            public double? transferBudgetRaw, transferBudgetStartRaw, wageLeftRaw;
            public int? loansOut;
            public List<string> loanedOut;   // loan-flag-v2: names of our players away on loan (the squad leaves them out)
            public double? netRaw, ledgerNetRaw, wagesRaw, budgetRaw;
            public List<Deal> arrivals = new(), departures = new();
        }

        internal sealed class Deal
        {
            public string player, club, fee, date;
            public long? id, clubId;
            public double amount;
            public double? maxFee;   // xbook-v1: fee with every clause met, once the reader knows FM's field
            public bool loan, free;
            // v5.16: how a signing is doing now (value range as the profile shows it, still with us, season numbers).
            public string vmin, vmax, nowClub;
            public long? nowClubId;
            public int? age, apps, goals, assists;
            public double? rating;
        }

        internal sealed class Meet { public string date, res; public int gf, ga; public bool home; }

        internal sealed class Status
        {
            public int? position, size, remaining, pace;
            public int played, won, drawn, lost, goalsFor, goalsAgainst, points;
            public double ppg;
            public string leader;
            public int? gap;
            public string form;
            public int winRun, unbeatenRun;
        }

        internal sealed class Row
        {
            public int? pos, points, logo;
            public int? oppRankSum; // N3, only when the entire remaining schedule verifies.
            public string team, zone;
            public int played, won, drawn, lost, gd, gf, ga;
            public bool mine;
            public string form;
        }

        internal sealed class Game
        {
            public string date, comp, opp, stage, res;
            public bool home, league, friendly;
            public int? gf, ga;
            public bool penWin, penLoss;
            /// <summary>agg-v1: second leg of a two-legged tie with the aggregate from our side (when the game gives it).</summary>
            public int? aggF, aggA;
            /// <summary>cup-agg-v1: a fixture still to play that is the second leg of a two-legged tie (null otherwise).</summary>
            public bool? leg2;
            public List<Meet> meetings;
            public long? logo;
        }

        // qol-cal-v1: d = day, c = competition, s = stage, o = opponent, h = home, l = league, r = W/D/L (played only)
        internal sealed class Fx { public string d, c, s, o, r; public bool h, l; public int? gf, ga; }

        /// <summary>yb-pre-v1: one league game near the game date (d = yyyy-MM-dd; r = it has a result).</summary>
        internal sealed class RoundFx { public string d, h, a; public int? hs, @as; public bool r, lv; }   // lv = being played right now

        internal sealed class Cup { public string name, outcome; public bool winner; }

        internal sealed class Side
        {
            public string kind, title, grade, detail, icon, next;
            public int level;
            public bool locked;
            public List<string> levels = new();
        }

        internal sealed class Player
        {
            public string name, pos, contract;
            public long? id;
            public int age, apps, starts, goals, assists, minutes;
            public int? card, wage, number;
            public double rating;
            public bool injured, joinedMid, keeper;
            /// <summary>v5.17.1: the day he joined the club (yyyy-MM-dd), when the game gives it.</summary>
            public string joined;
            /// <summary>v5.17.5: here on loan (game flag, also loans from last season), and the parent club.</summary>
            public bool? loanedIn;
            /// <summary>v5.17.5: CA / PA, only with the person's opt-in.</summary>
            public int? ca, pa;
            public string loanFrom;
            public int line = -1;
            public int[] stats;
            public string wageText;
            /// <summary>wage-week-v1: the wage came from FM's display text (already in real units, never 10,000×).</summary>
            public bool? wageShown;
            /// <summary>v5.0: morale as the game words it, and the best position text.</summary>
            public string morale, bestPos;
            /// <summary>v5.23: natural / secondary positions and feet as FM words them (라인업 북 profile).</summary>
            public string poss, poss2, foot, footL, footR;
            /// <summary>v5.14: condition and match sharpness in percent (the squad screen's two columns).</summary>
            public int? cond, sharp;
            /// <summary>v5.1: the value range the game shows for the player (its own formatted text), for the transfer report.</summary>
            public string valueMin, valueMax;
            /// <summary>v5.1: nationality as the game names it.</summary>
            public string nation;
            /// <summary>v5.12: visible attributes (1-20) and the position group, for the scouting desk's comparison with our starters.</summary>
            public Dictionary<string, int> attrs;
            public string group;
        }

        internal sealed class Injury { public string player, what, duration; public int? days; }
        internal sealed class Fin
        {
            public string status, start;
            public double? balStart, bal, inc, exp, proj, prevInc, prevExp, wages, wageBudget, nextTr, nextWage;
            /// <summary>[yyyy-MM-dd, balance] one a month, oldest first.</summary>
            public List<object[]> hist;
            /// <summary>[name, amount] as the finances screen lists them.</summary>
            public List<object[]> incs, exps;
        }
        internal sealed class Med
        {
            public int? major, moderate, minor, slight, total;
            public bool partial;
            public List<MedRow> log = new();
        }
        internal sealed class MedRow { public long? id; public string player, what, duration, date; public int? days; public bool active; }

        internal sealed class Ach
        {
            public string score, rank;
            public int codexEarned, codexTotal;
            public List<Earned> earned = new();
            public List<Near> near = new();
            public List<Cat> categories = new();
        }

        internal sealed class Earned { public string name, detail, tier, category, next; public double? progress; public bool first; }
        internal sealed class Near { public string name, detail; public double progress; }
        internal sealed class Cat { public string label; public int earned, total; }

        internal sealed class Chart
        {
            public int length, teams;
            public List<Point> rounds = new();
        }

        internal sealed class Point { public int round, points; public int? pos; public string res; }

        private static string Day(DateTime? d) => d?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        private static string Res(MatchResult m) => m.Outcome.ToString();

        // wage-scale-v2: a wage read from FM's display text ("1.2억 원") goes back to pounds with the game's own rate, the
        // way the game writes £1,000,000 (1 when the game shows pounds). Unknown rate: no number rather than a wrong one.
        [ThreadStatic] private static Func<double, string> _rateFor; [ThreadStatic] private static double _rate;
        internal static double? PoundWage(PlayerSeason p, Func<double, string> money)
        {
            if (p?.WeeklyWage is not double w) return null;
            if (!p.WageShown) return w;
            if (money == null) return null;
            if (!ReferenceEquals(_rateFor, money)) { _rateFor = money; _rate = 0; try { _rate = (SeasonDataBuilder.ShownMoney(money(1_000_000)) ?? 0) / 1_000_000; } catch (Exception) { _rate = 0; } }
            return _rate > 0 ? w / _rate : null;
        }

        internal static string Build(SeasonData d, ReportDocument doc, long version, string source, Func<double, string> money = null)
        {
            var snap = new Snap
            {
                version = version,
                source = source,
                mod = LiveHub.ModVersion,
                updated = DateTime.UtcNow.ToString("o", CultureInfo.InvariantCulture),
                recapDigital = !RecapStage.Automatic,
                gameDate = Day(d.Date),
                club = d.Club,
                season = d.Season,
                division = d.Division,
                nation = d.Nation,
                // v5.20 (#34): the save's own name, so a linked save keeps its own notes, fan club and Y코인 on the page.
                career = string.IsNullOrWhiteSpace(d.SaveName ?? d.Career) ? null : (d.SaveName ?? d.Career) + "|" + (d.CareerStart ?? ""),
                seasonComplete = d.SeasonComplete, seasonMvp = d.PlayerOfTheSeason?.Name, seasonMvpMin = d.PlayerOfTheSeasonMinimum,
                readyForFinalReview = d.ReadyForFinalReview,
                reviewChapters = ReportBuilder.ReviewChapters(d.ReadyForFinalReview),
            };
            var competitive = d.Matches.Where(m => !m.Friendly).ToList();
            var blocks = doc.Sections.SelectMany(s => s.Blocks).ToList();
            snap.phase = d.SeasonComplete ? "review" : competitive.Count == 0 ? "preseason" : "season";
            try
            {
                if (d.Artwork != null)
                {
                    var (r, g, b) = d.Artwork.ClubColor;
                    snap.color = "#" + r.ToString("x2") + g.ToString("x2") + b.ToString("x2");
                    snap.hasCrest = d.Artwork.Crest != null;
                    snap.hasLeagueLogo = d.Artwork.Trophy(d.Division) != null;
                }
            }
            catch (Exception) { }

            Try(() => snap.recapHeadlines = ReferenceEquals(doc.Data, d) ? doc.RecapHeadlines : ReportBuilder.BuildRecapHeadlines(d));
            Try(() => snap.status = BuildStatus(d));
            snap.capaMode = HiddenValues.AbilityMode;
            if (HiddenValues.AbilityMode >= 1)
            {
                snap.capaNames = HiddenValues.AbilityNamesSeen.Keys.OrderBy(x => x, StringComparer.Ordinal).ToList();
                // capa-probe-v1: what the name probe found (Type::Name, names only), its state, and the names in use now
                snap.capaProbe = HiddenValues.AbilityProbeFound.Keys.OrderBy(x => x, StringComparer.Ordinal).ToList();
                snap.capaProbeState = HiddenValues.ProbeState;
                snap.capaUse = string.Join(",", HiddenValues.CaNames) + " / " + string.Join(",", HiddenValues.PaNames);
            }
            Try(() =>
            {
                static GameTeam Team(string name, string period, List<SeasonData.BestPick> picks) => new GameTeam
                {
                    name = name, period = period,
                    players = picks.Take(11).Select(p => new GameTeamPlayer { n = p.Name, pos = p.Position, team = p.Team, r = p.Rating is double x ? Math.Round(x, 2) : null, g = p.Goals, apps = p.Apps }).ToList(),
                };
                if (d.GameTeamOfWeek.Count >= 5) snap.gameTotw = Team("이주의 팀", d.GameTeamOfWeekTitle, d.GameTeamOfWeek);
                if (d.GameAwardTeams.Count > 0) snap.gameTeams = d.GameAwardTeams.Take(6).Select(t => Team(t.Name, t.Period, t.Players)).ToList();
            });
            Try(() => BuildTable(d, snap));
            BuildCalendar(d, snap, competitive, true);
            snap.media = d.MediaPrediction = MediaPlace(d);
            Try(() =>
            {
                var lineup = d.MatchLineup;
                if (lineup?.Players == null || lineup.Players.Count != 11) return;
                snap.formation = lineup.ShownFormation;   // form-one-v1: the web gets the one name too
                snap.lineup = lineup.Players.Where(p => p != null).Select(p => new Slot
                {
                    name = p.Name, pos = p.Position, id = p.PersonId, line = p.Line ?? -1, index = p.IndexAcrossPitch,
                }).ToList();
            });
            Try(() => snap.records = BuildRecords(d, competitive));
            // Recap-only reads are recorded by the controller even if Publish rejects a short read.
            if (!MonthBook.RecapOnly) Try(() => snap.months = MonthBook.Update(d));
            // recap-major-1219: 결산만 has no snap.months (the controller records), so the half sheet reads the book as-is.
            d.RecapMonths = snap.months;
            if (MonthBook.RecapOnly && d.RecapMonths == null) Try(() => d.RecapMonths = MonthBook.ForPanel(d)?.ToList());
            d.RecapMonth = (d.RecapMonths ?? snap.months)?.FirstOrDefault(m => m.current);
            Try(() => BuildCups(d, snap, competitive, blocks));
            Try(() =>
            {
                // The game's own awards for the club's people this season.
                foreach (var a in SeasonDetails.Rows(d.Details?.Awards).Concat(d.Awards ?? new List<SeasonAward>()))
                {
                    if (string.IsNullOrWhiteSpace(a.Name)) continue;
                    if (snap.awards.Any(x => x.name == a.Name && x.winner == a.Recipient && x.date == Day(a.Date))) continue;
                    snap.awards.Add(new Award { name = a.Name, winner = a.Recipient, detail = a.Detail, category = a.Category, date = Day(a.Date) });
                    if (snap.awards.Count >= 60) break;
                }
            });
            Try(() =>
            {
                foreach (var ceremony in blocks.OfType<AwardsCeremony>())
                    foreach (var a in ceremony.Awards)
                        if (snap.clubAwards.All(x => x.name != a.Award))
                            snap.clubAwards.Add(new Award { name = a.Award, icon = a.Icon, winner = a.Winner, detail = a.Detail });
            });
            Try(() => snap.market = BuildMarket(d, money));
            Try(() => snap.gone = BuildGone(d, money));
            Try(() =>
            {
                foreach (var card in blocks.OfType<CompetitionCard>())
                    if (card.Name != null && card.Name != d.Division && snap.cups.All(c => c.name != card.Name))
                        snap.cups.Add(new Cup { name = card.Name, outcome = card.Outcome, winner = card.Winner });
            });
            Try(() =>
            {
                foreach (var grade in blocks.OfType<GradeCard>())
                {
                    if (snap.sides.Any(s => s.kind == grade.Kind)) continue;
                    var side = new Side
                    {
                        kind = grade.Kind, title = grade.Title, grade = grade.Grade, detail = grade.Detail, icon = grade.Icon,
                        level = grade.Level, locked = grade.Locked, next = grade.NextText,
                    };
                    side.levels.AddRange(grade.Levels);
                    snap.sides.Add(side);
                }
            });
            Try(() => BuildSquad(d, snap, money));
            Try(() =>
            {
                foreach (var hurt in d.Injuries.Where(i => i.Active == true).Take(30))
                    snap.injuries.Add(new Injury { player = hurt.Player, what = hurt.Description, duration = hurt.Duration, days = hurt.Days });
            });
            Try(() => snap.finance = BuildFinance(d));
            Try(() => snap.medical = BuildMedical(d));
            Try(() => snap.achievements = BuildAchievements(blocks));
            Try(() => BuildStory(d, snap, blocks));
            Try(() => BuildYouth(d, snap, money));
            Try(() => BuildScouting(d, snap, money));
            Try(() => { var m = LiveMatch.DetailOf(d.LastMatchRaw, d.Club); if (m != null && m.done) { m.tacTl = LiveMatch.FinishedTimeline(m); snap.lastMatch = m; } });
            Try(() => BuildRoom(d, snap));
            Try(() => snap.training = TrainingRead.Build(d.TrainingRaw, d.TrainingYouthRaw));
            Try(() => snap.ai = LiveHub.AiPart?.Invoke(doc));
            Try(() =>
            {
                var chart = blocks.OfType<SeasonChart>().FirstOrDefault();
                if (chart == null) return;
                snap.chart = new Chart { length = chart.Length, teams = chart.Teams };
                foreach (var round in chart.Rounds)
                    snap.chart.rounds.Add(new Point { round = round.Round, points = round.Points, pos = round.Position, res = round.Outcome.ToString() });
            });
            return JsonSerializer.Serialize(snap, Options);
        }

        private static void Try(Action part)
        {
            try { part(); } catch (Exception) { /* one part missing never loses the rest */ }
        }

        private static void BuildCalendar(SeasonData d, Snap snap, List<MatchResult> competitive, bool publishNext)
        {
            Try(() =>
            {
                foreach (var m in competitive.Where(m => m.Date != null).OrderByDescending(m => m.Date).Take(8)) snap.recent.Add(GameOf(m, true));
                foreach (var m in d.Upcoming.Where(m => m.Date != null).OrderBy(m => m.Date).Take(8))
                {
                    var game = GameOf(m, false);
                    // This season's earlier meetings with the same opponent (head to head).
                    var met = competitive.Where(x => x.Opponent == m.Opponent && x.Date != null).OrderBy(x => x.Date).ToList();
                    if (met.Count > 0)
                        game.meetings = met.Select(x => new Meet { date = Day(x.Date), res = Res(x), gf = x.GoalsFor, ga = x.GoalsAgainst, home = x.Home }).ToList();
                    snap.next.Add(game);
                }
                // mid-day-v1: our next match day (competitive or friendly), for the in-game panel not to open on it
                if (publishNext) try { var nd = d.Upcoming.Where(m => m.Date != null).Select(m => m.Date.Value.Date).Concat(d.NextFriendly?.Date is DateTime fd ? new[] { fd.Date } : new DateTime[0]).DefaultIfEmpty(DateTime.MinValue).Min(); LiveHub.SetNextMatchDay(nd); } catch (Exception) { }
                if (d.NextFriendly?.Date != null) { var fg = GameOf(d.NextFriendly, false); fg.friendly = true; snap.nextFriendly = fg; }
                var fr = d.Matches.Where(m => m.Friendly && m.Date != null).OrderByDescending(m => m.Date).Take(8).Select(m => GameOf(m, true))
                    .Concat(d.UpcomingFriendlies.Where(m => m.Date != null).Select(m => GameOf(m, false))).OrderBy(g => g.date).ToList();
                if (fr.Count > 0) { fr.ForEach(g => g.friendly = true); snap.friendlies = fr; }
            });
            Try(() =>
            {
                // qol-cal-v1: every competitive match of the season, played and still to come (one small row each)
                var fx = competitive.Where(m => m.Date != null).Select(m => new Fx { d = Day(m.Date), c = m.Competition, s = m.Stage, o = m.Opponent, h = m.Home, l = m.League, r = Res(m), gf = m.GoalsFor, ga = m.GoalsAgainst })
                    .Concat(d.Upcoming.Where(m => m.Date != null).Select(m => new Fx { d = Day(m.Date), c = m.Competition, s = m.Stage, o = m.Opponent, h = m.Home, l = m.League }))
                    .OrderBy(x => x.d, StringComparer.Ordinal).Take(90).ToList();
                if (fx.Count > 0) snap.fixtures = fx;
            });
            Try(() =>
            {
                foreach (var g in snap.recent.Concat(snap.next).Concat(snap.friendlies ?? new List<Game>()).Append(snap.nextFriendly))
                    if (g?.opp != null && d.TeamIds.TryGetValue(g.opp, out var oppId)) g.logo = oppId;
            });
        }

        /// <summary>This season's opponents first (they can be drawn next), then the rest of the names we know; a small list, never more than 160.</summary>
        internal static SortedDictionary<string, uint> CrestIds(SeasonData d, IEnumerable<string> table)
        {
            var skip = new HashSet<string>(table.Where(t => t != null), StringComparer.Ordinal);
            if (d.Club != null) skip.Add(d.Club);
            var names = d.Upcoming.Concat(d.UpcomingFriendlies).Concat(d.Matches).Select(m => m.Opponent).Concat(d.RivalsFierce).Concat(d.RivalsOther).Concat(d.TeamIds.Keys);
            var list = new SortedDictionary<string, uint>(StringComparer.Ordinal);
            foreach (var name in names)
            {
                if (list.Count >= 160) break;
                if (name != null && !skip.Contains(name) && d.TeamIds.TryGetValue(name, out var id)) list[name] = id;
            }
            return list.Count > 0 ? list : null;
        }

        private static Game GameOf(MatchResult m, bool played) => new()
        {
            date = Day(m.Date), comp = m.Competition, opp = m.Opponent, stage = m.Stage, home = m.Home, league = m.League,
            res = played ? Res(m) : null, gf = played ? m.GoalsFor : null, ga = played ? m.GoalsAgainst : null,
            penWin = m.PenaltyWin, penLoss = m.PenaltyLoss,
            aggF = played && m.SecondLeg ? m.AggregateFor : null, aggA = played && m.SecondLeg ? m.AggregateAgainst : null,
            leg2 = !played && m.SecondLeg ? true : null,
        };

        private static Status BuildStatus(SeasonData d)
        {
            var league = d.Matches.Where(m => m.League && !m.Friendly).OrderBy(m => m.Date ?? DateTime.MaxValue).ToList();
            var s = new Status
            {
                position = d.LeaguePosition, size = d.LeagueSize, remaining = d.LeagueFixturesRemaining,
                played = league.Count,
                won = league.Count(m => m.Outcome == 'W'), drawn = league.Count(m => m.Outcome == 'D'), lost = league.Count(m => m.Outcome == 'L'),
                goalsFor = league.Sum(m => m.GoalsFor), goalsAgainst = league.Sum(m => m.GoalsAgainst),
            };
            s.points = s.won * 3 + s.drawn;
            s.ppg = league.Count == 0 ? 0 : Math.Round(s.points / (double)league.Count, 2);
            if (league.Count > 0) s.pace = (int)Math.Round(s.ppg * (league.Count + d.LeagueFixturesRemaining));
            s.form = new string(league.Skip(Math.Max(0, league.Count - 6)).Select(m => m.Outcome).ToArray());
            for (int i = league.Count - 1; i >= 0 && league[i].Outcome == 'W'; i--) s.winRun++;
            for (int i = league.Count - 1; i >= 0 && league[i].Outcome != 'L'; i--) s.unbeatenRun++;
            if (d.Standings.Count >= 2 && d.LeaguePosition is int at)
            {
                int? Pts((string Team, int? Position, LeagueRecord Record, int? Points) row) => row.Points ?? row.Record?.Points;
                var top = d.Standings.FirstOrDefault(r => r.Position == 1);
                var mine = d.Standings.FirstOrDefault(r => r.Position == at);
                s.leader = top.Team;
                if (at > 1 && Pts(top) is int topPoints && Pts(mine) is int myPoints) s.gap = myPoints - topPoints;
                else if (at == 1 && d.Standings.FirstOrDefault(r => r.Position == 2) is var second && Pts(second) is int secondPoints && Pts(mine) is int leadPoints)
                {
                    s.gap = leadPoints - secondPoints;
                    s.leader = second.Team;
                }
            }
            return s;
        }

        private static void BuildTable(SeasonData d, Snap snap, List<Row> cached = null)
        {
            var forms = cached == null ? LeagueForm.Update(d) : new Dictionary<string, string>(StringComparer.Ordinal);
            if (cached != null)
            {
                foreach (var row in cached)
                    if (row.team != null && row.form != null && d.Standings.Any(x => x.Team == row.team && x.Record?.Played == row.played))
                        forms[row.team] = row.form;
            }
            if (cached == null) try { var rf = LeagueForm.Round; if (rf != null && rf.Count > 0) snap.roundFx = rf; } catch (Exception) { }
            if (cached == null) try { var f5 = LeagueForm.Last5; if (f5 != null && f5.Count > 0) snap.formFx = f5; } catch (Exception) { }
            // Our own results come from our fixtures: exact and in order.
            string ours = new string(d.Matches.Where(m => m.League && !m.Friendly && !m.PlayOff).OrderBy(m => m.Date ?? DateTime.MaxValue)
                .Select(m => m.Outcome).ToArray());
            // v5.18.5: the table is the league's, so its last-5 is league results only, for every team. Each team's own
            // fixture list (read when the table moves on) seeds the book exactly; the game's league form value fills a
            // team the book does not know well enough yet. The all-competitions form is no longer mixed in: it was
            // only answered for a few teams, and it counted cup games beside league ones.
            var gameForms = cached == null ? GameForms(d, d.TeamFormRaw, ours, "league") : null;
            if (gameForms != null)
                foreach (var g in gameForms)
                    if (!forms.TryGetValue(g.Key, out var have) || (have ?? "").Length < Math.Min(5, g.Value.Length)) forms[g.Key] = g.Value;
            // zone-fate-v1 (jacob 12-22 KST '이런케이스들도있으니까'): once FM hands out qualification itself (a European or promotion
            // place, cups moving them down the table) or the season is over, a team without a fate has none; rank rules only guess before that.
            int teams = d.Standings.Count;
            bool over = teams > 1 && d.Standings.All(r => (r.Record?.Played ?? 0) >= 2 * (teams - 1));
            bool fatesOnly = d.TeamZones.Count > 0 && (over || d.TeamZones.Values.Any(z => z != null && (z.StartsWith("europe", StringComparison.Ordinal) || z == "up" || z == "playoff")));
            foreach (var row in d.Standings.OrderBy(r => r.Position ?? int.MaxValue))
            {
                string zone = null;
                bool fated = row.Team != null && d.TeamZones.TryGetValue(row.Team, out zone);
                if (!fated && !fatesOnly && row.Position is int place)
                    zone = LeagueRules.Zone(d.Division, d.Standings.Count, place);
                // zone-po-v1 (PC check 36bfab88, Championship 44/46: FM marked 1–8 all '플레이오프', legend '플레이오프 1–8'): before the
                // season ends FM's play-off mark also covers the automatic places; where the league's rules say 우승/승격, those win.
                // zone-down-v1 (PC 12-23, Championship 45/46: FM marks 22-24 red, the table only 24): the first 강등 fate is one club that is
                // already down. Cups never move the relegation places, so until the season ends the league's rule still marks the others.
                // zone-open-v1 (PC 12-24, Championship 44/46: FM's own table marks 3-8, ours only 3-7): the seven clubs sure of a play-off had the
                // fate, 8th had none yet. Cups do not move the promotion and play-off places either.
                else if (!fated && !over && row.Position is int low && LeagueRules.Zone(d.Division, teams, low) is string open && (open is "down" or "playoff" or "up"))
                    zone = open;
                else if (fated && zone == "playoff" && !over && row.Position is int top
                         && LeagueRules.Zone(d.Division, teams, top) is string rule && (rule == "champion" || rule == "up"))
                    zone = rule;
                int? logo = row.Team != null && d.TeamIds.TryGetValue(row.Team, out var id) ? (int?)id : null;
                snap.table.Add(new Row
                {
                    pos = row.Position, team = row.Team, zone = zone, points = row.Points ?? row.Record?.Points, logo = logo,
                    played = row.Record?.Played ?? 0, won = row.Record?.Won ?? 0, drawn = row.Record?.Drawn ?? 0, lost = row.Record?.Lost ?? 0,
                    gd = (row.Record?.GoalsFor ?? 0) - (row.Record?.GoalsAgainst ?? 0),
                    gf = row.Record?.GoalsFor ?? 0, ga = row.Record?.GoalsAgainst ?? 0,
                    mine = row.Team != null && (row.Team == d.Club || row.Team == d.ClubLongName),
                });
                var added = snap.table[snap.table.Count - 1];
                string form = added.mine ? ours : row.Team != null && forms.TryGetValue(row.Team, out var known) ? known : null;
                if (!string.IsNullOrEmpty(form)) added.form = form.Length > 5 ? form.Substring(form.Length - 5) : form;
            }
            if (cached == null) RunInRanks(d, snap.table);
        }

        // N3. The fixture walk already required for form is the only source of other teams' schedules.
        // An incomplete division, a changed table or a stale date invalidates the whole comparison.
        private static void RunInRanks(SeasonData d, List<Row> rows)
        {
            var source = LiveHub.LabResults;
            if (source?.RunIn == null || source.RunIn.Length == 0 || d.Date is not DateTime date || date.Date < source.Day ||
                source.Career != (d.SaveName ?? d.Career) + "|" + (d.CareerStart ?? "") ||
                source.Division != d.Division || source.Season != d.Season || rows.Count != source.Teams.Length ||
                d.LeagueFixturesRemaining <= 0 || rows.Count < 2) return;
            var indexes = new Dictionary<string, int>(StringComparer.Ordinal);
            int length = 0;
            for (int i = 0; i < rows.Count; i++)
            {
                var row = rows[i];
                if (row.team == null || row.pos != i + 1 || !indexes.TryAdd(row.team, i)) return;
                if (row.mine) length = row.played + d.LeagueFixturesRemaining;
            }
            if (length == 0) return;
            // A rearranged fixture on our own calendar can precede the next league-wide refresh.
            var mine = rows.First(row => row.mine).team;
            var upcoming = d.Upcoming.Where(m => m.League && !m.PlayOff && !m.Friendly && m.Date.HasValue)
                .Select(m => (m.Date.Value.Date, m.Home ? mine : m.Opponent, m.Home ? m.Opponent : mine)).ToHashSet();
            if (upcoming.Count != d.LeagueFixturesRemaining ||
                !upcoming.SetEquals(source.RunIn.Where(g => g.Home == mine || g.Away == mine))) return;
            var counts = new int[rows.Count];
            var sums = new int[rows.Count];
            foreach (var team in source.Teams)
            {
                if (!indexes.TryGetValue(team.Name, out int i) || rows[i].mine != (team.Mine == 1) ||
                    rows[i].played != team.Games.Length) return;
            }
            foreach (var game in source.RunIn)
            {
                if (game.Day < date.Date || !indexes.TryGetValue(game.Home, out int home) ||
                    !indexes.TryGetValue(game.Away, out int away) || home == away) return;
                counts[home]++;
                counts[away]++;
                sums[home] += away + 1;
                sums[away] += home + 1;
            }
            for (int i = 0; i < rows.Count; i++)
                if (counts[i] + rows[i].played != length) return;
            if (!ReferenceEquals(LiveHub.LabResults, source)) return;
            for (int i = 0; i < rows.Count; i++)
                if (counts[i] > 0) rows[i].oppRankSum = sums[i];
        }

        private static string _formNote;

        /// <summary>
        /// The game's recent form of every team, decoded the way that matches our own known results
        /// (letters or numbers, either order); null when it is missing or does not match, so the
        /// dashboard keeps collecting results itself. Never throws.
        /// </summary>
        private static Dictionary<string, string> GameForms(SeasonData d, Dictionary<string, string> raw, string ours, string kind)
        {
            try
            {
                if (raw.Count == 0 || string.IsNullOrEmpty(ours)) { FormNote("none:" + kind, kind + ": the game gave no form values"); return null; }
                string mine = d.Club != null && raw.TryGetValue(d.Club, out var a) ? a
                    : d.ClubLongName != null && raw.TryGetValue(d.ClubLongName, out var b) ? b : null;
                if (mine == null) { FormNote("nomine:" + kind, kind + ": no form value for our club"); return null; }
                var maps = new Func<char, char?>[]
                {
                    c => c switch { 'W' or 'w' or '승' => 'W', 'D' or 'd' or '무' => 'D', 'L' or 'l' or '패' => 'L', _ => (char?)null },
                    c => c switch { '3' => 'W', '1' => 'D', '0' => 'L', _ => (char?)null },
                    c => c switch { '0' => 'W', '1' => 'D', '2' => 'L', _ => (char?)null },
                    c => c switch { '1' => 'W', '0' => 'D', '2' => 'L', _ => (char?)null },
                    c => c switch { '2' => 'W', '1' => 'D', '0' => 'L', _ => (char?)null },
                };
                foreach (var map in maps)
                    foreach (bool reverse in new[] { false, true })
                    {
                        string decoded = DecodeForm(mine, map, reverse);
                        if (decoded == null || decoded.Length < 3 || !ours.EndsWith(decoded, StringComparison.Ordinal)) continue;
                        var result = new Dictionary<string, string>(StringComparer.Ordinal);
                        foreach (var entry in raw)
                            if (DecodeForm(entry.Value, map, reverse) is string form && form.Length > 0) result[entry.Key] = form;
                        FormNote("ok:" + kind, kind + ": using the game's form values");
                        return result;
                    }
                FormNote("nomatch:" + kind + mine, $"{kind}: form values did not match our results (game '{mine}', ours '{ours}')");
            }
            catch (Exception) { }
            return null;
        }

        private static string DecodeForm(string raw, Func<char, char?> map, bool reverse)
        {
            var text = new System.Text.StringBuilder();
            foreach (char c in raw)
            {
                if (char.IsWhiteSpace(c) || c == ',' || c == ';' || c == '|' || c == '/' || c == '-' || c == '·' || c == '[' || c == ']') continue;
                if (map(c) is char result) text.Append(result);
                else return null;
            }
            string s = text.ToString();
            if (reverse) { var chars = s.ToCharArray(); Array.Reverse(chars); s = new string(chars); }
            return s;
        }

        private static void FormNote(string key, string text)
        {
            if (_formNote == key) return;
            _formNote = key;
            try { LiveHub.Trace?.Invoke("Yagobi table form: " + text); } catch (Exception) { }
        }

        private static void BuildSquad(SeasonData d, Snap snap, Func<double, string> money)
        {
            var hurt = new HashSet<string>(d.Injuries.Where(i => i.Active == true)
                .Select(i => i.PersonId?.ToString(CultureInfo.InvariantCulture) ?? i.Player ?? ""), StringComparer.OrdinalIgnoreCase);
            foreach (var p in d.Squad.OrderByDescending(p => p.Appearances).ThenBy(p => p.Name, StringComparer.Ordinal))
            {
                bool keeper = p.Position == "GK" || p.PositionLine == 0;
                int[] stats = null;
                try { if (p.Attributes != null && p.Attributes.Count >= PlayerAttributes.Needed) stats = PlayerAttributes.FaceStats(p.Attributes, keeper); }
                catch (Exception) { stats = null; }
                snap.squad.Add(new Player
                {
                    keeper = keeper, stats = stats, number = p.SquadNumber, line = p.PositionLine,
                    name = p.Name, id = p.PersonId, pos = p.Position, age = p.Age, apps = p.Appearances, starts = Math.Min(Math.Max(0, p.Appearances), p.Starts ?? p.LineupStarts), // v5.22.1 (GitHub #144): FM's own count when it gives one (the lineups we read can count more), never more than the appearances
                    goals = p.Goals, assists = p.Assists, minutes = p.Minutes, rating = Math.Round(p.AverageRating, 2), card = p.CardOverall,
                    contract = Day(p.ContractEnd), wage = PoundWage(p, money) is double w ? (int?)Math.Round(w) : null,
                    injured = hurt.Contains(p.PersonId?.ToString(CultureInfo.InvariantCulture) ?? "") || p.Name != null && hurt.Contains(p.Name),
                    joinedMid = p.JoinedMidSeason, joined = Day(p.ClubJoined), ca = HiddenValues.AbilityMode >= 1 ? p.Ca : null, pa = HiddenValues.AbilityMode >= 2 ? p.Pa : null, loanedIn = p.LoanIn, loanFrom = p.LoanIn == true ? p.LoanFrom : null,
                    wageText = PoundWage(p, money) is double ww && money != null ? Safe(money, ww) : null,
                    wageShown = p.WageShown ? true : (bool?)null,
                    morale = p.Morale, bestPos = p.BestPosition, cond = p.Condition, sharp = p.Sharpness,
                    poss = p.Positions, poss2 = p.Positions2, foot = p.Foot, footL = p.FootL, footR = p.FootR,
                    valueMin = p.ValueMin, valueMax = p.ValueMax, nation = p.NationName,
                    attrs = AttrsOf(p.Attributes), group = GroupSafe(p),
                });
            }
        }

        /// <summary>An amount through the game's currency formatter; null when it fails.</summary>
        private static string Safe(Func<double, string> money, double amount)
        {
            try { return money(amount); } catch (Exception) { return null; }
        }

        /// <summary>v5.16: totals at this club from the saved season histories plus the season so far.</summary>
        private static List<Legend> BuildLegends(SeasonData d)
        {
            var all = new Dictionary<string, Legend>(StringComparer.Ordinal);
            void Add(string season, uint? id, string name, int apps, int goals, int assists, double rating, bool now)
            {
                if (string.IsNullOrWhiteSpace(name) || apps <= 0) return;
                string key = id?.ToString(CultureInfo.InvariantCulture) ?? "n:" + name;
                if (!all.TryGetValue(key, out var l)) all[key] = l = new Legend { id = id, name = name };
                if (l.list.Any(x => x.s == season)) return;
                l.list.Add(new LegendSeason { s = season, a = apps, g = goals, x = assists, r = rating > 0 && rating <= 10 ? Math.Round(rating, 2) : null });
                if (now) l.current = true;
            }
            foreach (var p in d.Squad) Add(d.Season ?? "", p.PersonId, p.Name, p.Appearances, p.Goals, p.Assists, p.AverageRating, true);
            foreach (var (season, players) in d.PastPlayers)
                foreach (var p in players) Add(season, p.PersonId, p.Name, p.Appearances, p.Goals, p.Assists, p.AverageRating, false);
            // Players still in the squad without a game this season are still ours.
            var squadIds = new HashSet<string>(d.Players.Select(p => p.PersonId?.ToString(CultureInfo.InvariantCulture) ?? "n:" + p.Name), StringComparer.Ordinal);
            foreach (var (key, l) in all)
            {
                if (squadIds.Contains(key) && !d.Players.Any(p => p.LoanedOut && (p.PersonId?.ToString(CultureInfo.InvariantCulture) ?? "n:" + p.Name) == key)) l.current = true;
                l.list = l.list.OrderBy(x => x.s, StringComparer.Ordinal).ToList();
                l.apps = l.list.Sum(x => x.a); l.goals = l.list.Sum(x => x.g); l.assists = l.list.Sum(x => x.x); l.seasons = l.list.Count;
                var rated = l.list.Where(x => x.r != null).ToList();
                int ra = rated.Sum(x => x.a);
                l.rating = ra > 0 ? Math.Round(rated.Sum(x => x.r.Value * x.a) / ra, 2) : null;
                l.first = l.list.First().s; l.last = l.list.Last().s;
            }
            var list = all.Values.OrderByDescending(l => l.apps + l.goals * 2 + l.assists).ThenByDescending(l => l.seasons).Take(60).ToList();
            return list.Count == 0 ? null : list;
        }

        private static List<Gone> BuildGone(SeasonData d, Func<double, string> money)
        {
            string M(double v) => v > 0 && money != null ? Safe(money, v) : null;
            var seen = new HashSet<string>(StringComparer.Ordinal);
            var list = new List<Gone>();
            foreach (var t in d.Departures.Concat(d.PastDepartures).OrderByDescending(t => t.Date ?? DateTime.MinValue))
            {
                if (string.IsNullOrWhiteSpace(t.Player)) continue;
                string key = t.PersonId?.ToString(CultureInfo.InvariantCulture) ?? "n:" + t.Player;
                if (!seen.Add(key)) continue; // the newest move only
                list.Add(new Gone
                {
                    id = t.PersonId, name = t.Player, date = Day(t.Date), to = t.OtherClub, toId = t.OtherClubId,
                    amount = t.Fee, fee = M(t.Fee), loan = t.Loan, free = !t.Loan && t.Fee <= 0,
                    nowClub = t.NowClub, nowClubId = t.NowClubId, nowVmin = t.NowValueMin, nowVmax = t.NowValueMax, nowDiv = t.NowDivision, nowPos = t.NowPosition, nowAge = t.NowAge,
                    nowApps = t.NowApps, nowGoals = t.NowGoals, nowAssists = t.NowAssists, nowRating = t.NowRating,
                });
                if (list.Count >= 80) break;
            }
            return list.Count == 0 ? null : list;
        }

        // coffer-v1: only values the finances read already holds (no extra game reads). Raw pounds, as BuildMarket's *Raw.
        private static Fin BuildFinance(SeasonData d)
        {
            if (d.BalanceEnd == null && d.Income == null) return null;
            static double? N(double? v) => v is double x && double.IsFinite(x) ? x : null;
            var f = new Fin
            {
                status = d.FinancialStatus, start = Day(d.BalanceStartDate),
                balStart = N(d.BalanceStart), bal = N(d.BalanceEnd), inc = N(d.Income), exp = N(d.Expenditure), proj = N(d.ProjectedProfit),
                prevInc = N(d.PreviousIncome), prevExp = N(d.PreviousExpenditure), wages = N(d.WeeklyWages), wageBudget = N(d.WeeklyWageBudget),
                nextTr = N(d.TransferBudgetNext), nextWage = N(d.WageBudgetNext),
            };
            if (d.BalanceHistory.Count > 0)
                f.hist = d.BalanceHistory.Where(p => double.IsFinite(p.Value)).OrderBy(p => p.Date).GroupBy(p => p.Date.Date).Select(g => g.Last())
                    .TakeLast(36).Select(p => new object[] { Day(p.Date), Math.Round(p.Value) }).ToList();
            List<object[]> Cats(List<(string Name, double? Amount, string Display)> rows) =>
                rows.Count == 0 ? null : rows.Where(r => r.Name != null && r.Amount is double a && double.IsFinite(a)).Take(24).Select(r => new object[] { r.Name, Math.Round(r.Amount.Value) }).ToList();
            f.incs = Cats(d.IncomeBreakdown); f.exps = Cats(d.ExpenditureBreakdown);
            return f;
        }

        // med-v1: the injuries read (current and healed this season). No hidden values: what the medical screen lists.
        private static Med BuildMedical(SeasonData d)
        {
            if (d.Injuries.Count == 0 && d.Major == null && d.SeasonInjuryCount == null) return null;
            var m = new Med { major = d.Major, moderate = d.Moderate, minor = d.Minor, slight = d.Slight, total = d.SeasonInjuryCount, partial = d.InjuryHistoryPartial };
            foreach (var i in d.Injuries.Where(i => (i.ThisSeason || i.Active == true) && i.Player != null).OrderByDescending(i => i.Date ?? DateTime.MinValue).Take(80))
                m.log.Add(new MedRow { id = i.PersonId, player = i.Player, what = i.Description, duration = i.Duration, days = i.Days, date = Day(i.Date), active = i.Active == true });
            return m;
        }

        private static Market BuildMarket(SeasonData d, Func<double, string> money)
        {
            if (d.Arrivals.Count == 0 && d.Departures.Count == 0 && d.WeeklyWages == null && d.TransferBudget == null) return null;
            string M(double? v) => v is double x && money != null ? Safe(money, x) : null;
            var market = new Market
            {
                paid = M(d.FeesPaid), received = M(d.FeesReceived),
                net = d.NetSpend is double n ? (n < 0 ? "-" + M(-n) : M(n)) : null, netRaw = d.NetSpend,
                wages = M(d.WeeklyWages), wageBudget = M(d.WeeklyWageBudget), wagesRaw = d.WeeklyWages, budgetRaw = d.WeeklyWageBudget,
            };
            Deal Of(TransferDeal t) => new()
            {
                player = t.Player, club = t.OtherClub, id = t.PersonId, clubId = t.OtherClubId, date = Day(t.Date),
                amount = t.Fee, maxFee = t.MaxFee, loan = t.Loan, free = !t.Loan && t.Fee <= 0, fee = t.Fee > 0 ? M(t.Fee) : null,
                vmin = t.NowValueMin, vmax = t.NowValueMax, nowClub = t.NowClub, nowClubId = t.NowClubId, age = t.NowAge,
                apps = t.NowApps, goals = t.NowGoals, assists = t.NowAssists, rating = t.NowRating,
            };
            // The lists' own totals (the game's season figures can also count instalments and add-ons).
            double inTotal = d.Arrivals.Sum(t => Math.Max(0, t.Fee)), outTotal = d.Departures.Sum(t => Math.Max(0, t.Fee));   // rcx-kit9-v1: loan fees count, as in 수입·지출 이적료
            market.ledgerNetRaw = inTotal - outTotal;   // before the 40-row cap, including loan fees
            market.arrivalsTotal = inTotal > 0 ? M(inTotal) : null;
            market.departuresTotal = outTotal > 0 ? M(outTotal) : null;
            foreach (var t in d.Arrivals.OrderByDescending(t => t.Fee).Take(40)) market.arrivals.Add(Of(t));
            foreach (var t in d.Departures.OrderByDescending(t => t.Fee).Take(40)) market.departures.Add(Of(t));
            market.transferBudget = M(d.TransferBudget); market.transferBudgetRaw = d.TransferBudget;
            market.transferBudgetStart = M(d.TransferBudgetStart); market.transferBudgetStartRaw = d.TransferBudgetStart;
            market.transferBudgetNext = M(d.TransferBudgetNext);
            market.wageLeft = d.WageBudgetRemaining is double left ? (left < 0 ? "-" + M(-left) : M(left)) : null;
            market.wageLeftRaw = d.WageBudgetRemaining;
            market.wageBudgetNext = M(d.WageBudgetNext);
            market.spend = M(d.TransferSpend);
            market.policy = d.TransferPolicy;
            market.loansOut = d.LoanedOutCount;
            market.loanedOut = d.Players.Where(p => p.LoanedOut && p.Name != null).Select(p => p.Name).ToList();
            return market;
        }

        // goal-keep-v1 (PC 01-02: four whole reads in a row came without the board's objectives while all players were being walked, and
        // the league goal went from 홈): an empty list keeps this season's last goal of the same save and league.
        private static (string key, string goal) _leagueGoal;
        internal static string LeagueGoal(SeasonData d)
        {
            string goal = d.Objectives.FirstOrDefault(o => o.Competition != null && o.Competition == d.Division)?.Name;
            string key = string.Join("|", d.SaveName ?? d.Career, d.CareerStart, d.Club, d.Season, d.Division);
            lock (GoalGate)
            {
                if (goal != null) _leagueGoal = (key, goal);
                else if (d.Objectives.Count == 0 && _leagueGoal.key == key) goal = _leagueGoal.goal;
            }
            return goal;
        }
        private static readonly object GoalGate = new object();

        // the same for the media's place (PC 01-02: '예상 2위' went from the season recap minutes after it was drawn). FM moves it in mid-season.
        private static (string key, int place) _mediaPlace;
        internal static int? MediaPlace(SeasonData d)
        {
            string key = string.Join("|", d.SaveName ?? d.Career, d.CareerStart, d.Club, d.Season, d.Division);
            lock (GoalGate)
            {
                if (d.MediaPrediction is int place && place > 0) _mediaPlace = (key, place);
                else if (_mediaPlace.key == key) return _mediaPlace.place;
            }
            return d.MediaPrediction;
        }

        private static void BuildCups(SeasonData d, Snap snap, List<MatchResult> competitive, List<Block> blocks)
        {
            snap.leagueObjective = LeagueGoal(d);
            var names = competitive.Where(m => !m.League && !m.PlayOff && m.Competition != null).Select(m => m.Competition)
                .Concat(d.Upcoming.Where(m => !m.League && !m.PlayOff && m.Competition != null).Select(m => m.Competition))
                .Distinct(StringComparer.Ordinal).ToList();
            if (names.Count == 0) return;
            snap.cupRuns = new List<CupRun>();
            foreach (var name in names)
            {
                var games = competitive.Where(m => m.Competition == name && m.Date != null).OrderBy(m => m.Date).ToList();
                var upcoming = d.Upcoming.Where(m => m.Competition == name && m.Date != null).OrderBy(m => m.Date).FirstOrDefault();
                var card = blocks.OfType<CompetitionCard>().FirstOrDefault(c => c.Name == name);
                var run = new CupRun
                {
                    name = name,
                    objective = d.Objectives.FirstOrDefault(o => o.Competition == name)?.Name,
                    outcome = card?.Outcome,
                    next = upcoming == null ? null : GameOf(upcoming, false),
                };
                try { run.hasLogo = d.Artwork?.Trophy(name) != null; } catch (Exception) { }
                foreach (var m in games)
                {
                    var g = GameOf(m, true);
                    if (m.SecondLeg && m.AggregateFor is int af && m.AggregateAgainst is int aa) g.stage = (g.stage ?? "") + " · 합계 " + af + "-" + aa;
                    if (m.Opponent != null && d.TeamIds.TryGetValue(m.Opponent, out var oid)) g.logo = oid;
                    run.games.Add(g);
                }
                if (run.next != null && run.next.opp != null && d.TeamIds.TryGetValue(run.next.opp, out var nid)) run.next.logo = nid;
                var last = games.LastOrDefault();
                bool lostTie = last != null && (last.SecondLeg && last.AggregateFor is int f && last.AggregateAgainst is int a
                    ? f < a || f == a && last.PenaltyLoss
                    : last.Outcome == 'L' || last.PenaltyLoss);
                if (card?.Winner == true) run.status = "winner";
                else if (upcoming != null) run.status = "alive";
                else if (lostTie)
                {
                    run.status = "out";
                    run.outBy = last.Opponent;
                    run.outStage = last.Stage;
                    run.outScore = last.SecondLeg && last.AggregateFor is int f2 && last.AggregateAgainst is int a2
                        ? "합계 " + f2 + "-" + a2 : last.GoalsFor + "-" + last.GoalsAgainst;
                    if (last.PenaltyLoss) run.outScore += " (승부차기 패)";
                    if (last.Opponent != null && d.TeamIds.TryGetValue(last.Opponent, out var lid)) run.outLogo = lid;
                }
                else run.status = games.Count > 0 ? "waiting" : "alive";
                snap.cupRuns.Add(run);
            }
        }

        private static Records BuildRecords(SeasonData d, List<MatchResult> competitive)
        {
            if (competitive.Count == 0) return null;
            var ordered = competitive.OrderBy(m => m.Date ?? DateTime.MaxValue).ToList();
            CompRec Sum(string name, IEnumerable<MatchResult> games)
            {
                var list = games.ToList();
                return new CompRec
                {
                    name = name, played = list.Count, won = list.Count(m => m.Outcome == 'W'), drawn = list.Count(m => m.Outcome == 'D'),
                    lost = list.Count(m => m.Outcome == 'L'), gf = list.Sum(m => m.GoalsFor), ga = list.Sum(m => m.GoalsAgainst),
                    cleanSheets = list.Count(m => m.GoalsAgainst == 0), league = list.Count > 0 && list.All(m => m.League),
                };
            }
            var records = new Records
            {
                longestWin = SeasonDataBuilder.LongestRun(ordered, m => m.Outcome == 'W'),
                longestUnbeaten = SeasonDataBuilder.LongestRun(ordered, m => m.Outcome != 'L'),
                cleanSheets = ordered.Count(m => m.GoalsAgainst == 0),
                failedToScore = ordered.Count(m => m.GoalsFor == 0),
                home = Sum("home", ordered.Where(m => m.Home)),
                away = Sum("away", ordered.Where(m => !m.Home)),
            };
            if (d.BiggestWin != null) records.biggestWin = GameOf(d.BiggestWin, true);
            if (d.HeaviestDefeat != null) records.heaviestDefeat = GameOf(d.HeaviestDefeat, true);
            foreach (var group in ordered.Where(m => !string.IsNullOrWhiteSpace(m.Competition)).GroupBy(m => m.Competition))
                records.comps.Add(Sum(group.Key, group));
            records.comps = records.comps.OrderByDescending(c => c.league).ThenByDescending(c => c.played).ToList();
            return records;
        }

        /// <summary>The report's own story pieces for Yagobi: manager level, season missions, the front page,
        /// headlines, the fans' mood, the board's and supporters' view, and the trophy room. Each part is optional.</summary>
        private static void BuildStory(SeasonData d, Snap snap, List<Block> blocks)
        {
            Try(() =>
            {
                var card = blocks.OfType<ManagerLevelCard>().FirstOrDefault(c => !c.Compact) ?? blocks.OfType<ManagerLevelCard>().FirstOrDefault();
                if (card == null) return;
                var level = new LevelInfo
                {
                    level = card.Level, levelText = card.LevelText, title = card.Title, specialty = card.Specialty, xp = card.XpText,
                    next = card.NextText, gained = card.Gained, levelUp = card.LevelUp, progress = card.Progress,
                };
                foreach (var part in card.Parts) level.parts.Add(part.Label + " " + part.Value);
                foreach (var step in card.Ladder)
                {
                    level.ladder.Add(step.Text);
                    if (step.Reached) level.reached++;
                }
                snap.level = level;
            });
            Try(() =>
            {
                var board = blocks.OfType<ChallengeBoard>().FirstOrDefault();
                if (board == null || board.Items.Count == 0) return;
                snap.missions = board.Items.Take(12).Select(i => new Mission
                {
                    name = i.Name, category = i.Category, goal = i.GoalLabel, status = i.Status, how = i.How, state = i.State,
                }).ToList();
            });
            Try(() =>
            {
                var paper = blocks.OfType<Newspaper>().FirstOrDefault();
                if (paper == null || string.IsNullOrWhiteSpace(paper.Headline)) return;
                snap.paper = new Paper
                {
                    masthead = paper.Masthead, edition = paper.Edition, kicker = paper.Kicker, headline = paper.Headline,
                    subhead = paper.Subhead, lead = paper.Lead, quote = paper.Quote, quoteBy = paper.QuoteBy,
                };
                snap.paper.body.AddRange(paper.Body.Take(4));
            });
            Try(() =>
            {
                var stories = blocks.OfType<Headlines>().SelectMany(h => h.Stories).Where(h => h != null && h.Title != null).Take(6).ToList();
                if (stories.Count > 0) snap.news = stories.Select(h => new News { kicker = h.Kicker, title = h.Title, text = h.Text }).ToList();
            });
            Try(() =>
            {
                var feed = blocks.OfType<FanFeed>().FirstOrDefault();
                if (feed == null) return;
                var fans = new Fans { label = feed.MoodLabel, text = feed.MoodText, mood = feed.Mood, level = feed.MoodLevel };
                fans.trends.AddRange(feed.Trends.Take(6));
                foreach (var post in feed.Posts.Where(p => !string.IsNullOrWhiteSpace(p.Text)).Take(3)) fans.posts.Add(post.Text);
                snap.fans = fans;
            });
            Try(() =>
            {
                Mood Of(Confidence c) => c == null || c.Overall == null && c.Matches == null && c.Squad == null && c.Transfers == null ? null
                    : new Mood { overall = c.Overall, matches = c.Matches, squad = c.Squad, transfers = c.Transfers, vision = c.Vision };
                snap.board = Of(d.Board);
                snap.supporters = Of(d.Supporters);
            });
            Try(() => snap.extras = BuildExtras(blocks));
            Try(() => snap.legends = BuildLegends(d));
            Try(() => { var mn = d.Details?.Manager?.Name; if (!string.IsNullOrWhiteSpace(mn)) snap.manager = mn; });   // trophy-engrave-v1
            Try(() => { if (d.Career != null) { var bn = CareerLinks.BaseName(d.Career); snap.careerGen = d.Career.Length > bn.Length ? d.Career.Substring(bn.Length) : ""; } });   // cr-gen-wait-v1
            snap.archive = d.ArchiveMode; snap.latestSeason = d.ArchiveMode ? d.LatestSeason : null;
            Try(() => { snap.pastOff = !PastRecords.Enabled; snap.pastAsk = d.PastAsk; });
            Try(() =>
            {
                // cr-tie-v1: a restart generation of this save ('<save>#r<day>', cid-gen-v1) is not a linked save (no 예전 세이브 bar)
                string linkedTo = d.Career != null && CareerLinks.BaseName(d.Career) != d.SaveName ? d.Career : null;
                if (d.SaveName != null && ((d.LinkCandidates?.Count ?? 0) > 0 || linkedTo != null || d.LinkMode != null))
                    snap.careerLink = new Snap.CareerLinkInfo
                    {
                        save = d.SaveName, linked = linkedTo, candidates = d.LinkCandidates,
                        mode = d.LinkMode, imported = d.ImportedSeasons?.Count ?? 0, members = d.LinkMembers,
                    };
            });
            Try(() =>
            {
                var timeline = blocks.OfType<CareerTimeline>().FirstOrDefault();
                if (timeline == null || timeline.Seasons.Count == 0) return;
                var ids = CareerClubIds(d);
                snap.careerSeasons = timeline.Seasons.Take(40).Select(c => new CareerRow
                {
                    season = c.Season, club = c.Club, division = c.Division, position = c.Position, outcome = c.Outcome, tone = c.Tone,
                    mvp = c.Mvp, trophies = c.Trophies, score = c.Score, current = c.Current,
                    logo = c.Club != null && ids.TryGetValue(c.Club, out var id) ? id : null,
                }).ToList();
            });
            Try(() =>
            {
                var room = blocks.OfType<TrophyRoom>().FirstOrDefault();
                var view = room?.Rooms.FirstOrDefault();
                if (view == null) return;
                snap.trophyTotal = view.Total;
                var ids = CareerClubIds(d);
                snap.trophyRooms = room.Rooms.Take(8).Select(r =>
                {
                    var x = new Room { label = r.Label, heading = r.Heading, total = r.Total };
                    foreach (var sh in r.Shelves.Take(30))
                    {
                        var shelf = new RoomShelf { name = sh.Competition };
                        foreach (var w in sh.Wins.Take(40)) shelf.wins.Add(new Win { season = w.Season, club = w.Club, logo = w.Club != null && ids.TryGetValue(w.Club, out var id) ? id : null });
                        x.shelves.Add(shelf);
                    }
                    foreach (var (name, season) in r.Medals.Take(40)) x.medals.Add(new Medal { name = name, season = season });
                    return x;
                }).ToList();
                snap.trophies = view.Shelves.Take(20).Select(sh => new Shelf
                {
                    name = sh.Competition, seasons = sh.Wins.Select(w => w.Season).Where(x => x != null).Take(30).ToList(),
                }).ToList();
            });
        }

        /// <summary>v5.0: young players' growth plans (YouthAdvisor) and the youth intakes.</summary>
        private static Func<double, string> _youthMoney;
        private static void BuildYouth(SeasonData d, Snap snap, Func<double, string> money)
        {
            _youthMoney = money;
            var report = YouthAdvisor.Build(d);
            bool any = report.Plans.Count > 0 || d.YouthIntakeDays != null || d.YouthPreviewTitle != null || report.Alumni.Count > 0 || d.YouthMatches.Count > 0;
            if (!any) return;
            var youth = new Youth
            {
                intakeDays = d.YouthIntakeDays, candidates = d.YouthCandidates, previewValid = d.YouthPreviewValid,
                previewTitle = d.YouthPreviewTitle, previewText = d.YouthPreviewText, previewStatus = d.YouthPreviewStatus,
                team1 = d.YouthTeamName, team2 = d.YouthTeamName2, debuts = report.Debuts,
            };
            foreach (var p in report.Plans)
                youth.players.Add(new YouthRow
                {
                    name = p.Name, id = p.PersonId, team = p.Team, group = p.Group, arch = p.Archetype, role = p.Role, pos = p.Position,
                    grade = p.Grade, path = p.Path, reason = p.Reason, cohort = p.Cohort, loanClub = p.LoanClub, height = p.Height,
                    scoutBest = p.ScoutBest, scoutWorst = p.ScoutWorst, homeGrown = p.HomeGrown, blocker = p.Blocker,
                    age = p.Age, ovr = p.Overall, apps = p.Apps, mins = p.Minutes, goals = p.Goals, assists = p.Assists, gap = p.Gap, score = p.Score,
                    prev = p.Previous, first = p.First, loanApps = p.LoanApps, share = p.MinutesShare, rating = p.Rating, loanRating = p.LoanRating,
                    firstTeam = p.FirstTeam, onLoan = p.OnLoan, comps = p.Comps, focus = p.Focus,
                    strengths = p.Strengths.Select(x => new Attr { name = x.Attribute, value = x.Value }).ToList(),
                    weaknesses = p.Weaknesses.Select(x => new Attr { name = x.Attribute, value = x.Value }).ToList(),
                    attrs = p.Attributes, all = AttrsOf(p.All), starts = p.Starts, contract = Day(p.Contract), value = p.ValueText, track = TrackOf(p.Book, true),
                });
            foreach (var c in report.Cohorts)
                youth.cohorts.Add(new CohortRow
                {
                    season = c.Season, count = c.Count, inFirstTeam = c.InFirstTeam, debuts = c.Debuts, best = c.Best, bestOvr = c.BestOverall, growth = c.Growth, guess = c.Guess,
                    members = c.Members.Select(e => TrackOf(e, false)).Where(t => t != null).ToList(),
                });
            foreach (var x in report.Starters)
                youth.starters.Add(new StarterRow { group = x.Group, name = x.Name, id = x.PersonId, ovr = x.Overall, attrs = x.Attributes });
            youth.captain = d.Captain; youth.vice = d.ViceCaptain;
            if (d.YouthUpcoming.Count > 0)
                youth.next = d.YouthUpcoming.Where(m => m.Date != null).OrderBy(m => m.Date).Take(12).Select(m => new YouthGame { team = m.Team, comp = m.Competition, opp = m.Opponent, date = Day(m.Date), home = m.Home }).ToList();
            foreach (var m in d.YouthMatches.OrderByDescending(m => m.Date ?? DateTime.MinValue).Take(60))
                youth.matches.Add(new YouthGame
                {
                    team = m.Team, comp = m.Competition, opp = m.Opponent, stage = m.Stage, date = Day(m.Date), home = m.Home, gf = m.GoalsFor, ga = m.GoalsAgainst,
                    res = m.GoalsFor > m.GoalsAgainst ? "W" : m.GoalsFor < m.GoalsAgainst ? "L" : "D",
                });
            foreach (var x in report.Scouts)
                youth.scouts.Add(new ScoutRow { name = x.Name, id = x.PersonId, club = x.Club, clubId = x.ClubId, nation = x.Nation, group = x.Group, arch = x.Archetype, pos = x.Position, age = x.Age, ovr = x.Overall, attrs = x.Attributes });
            youth.alumni = report.Alumni.Select(e => TrackOf(e, false)).Where(t => t != null).ToList();
            snap.youth = youth;
        }

        /// <summary>v5.12: the shortlist for the scouting desk (ranked and judged in the dashboard).</summary>
        private static void BuildScouting(SeasonData d, Snap snap, Func<double, string> money)
        {
            if (d.Shortlist.Count > 0) snap.scouting = d.Shortlist.Select(p => ScoutOf(p, money)).ToList();
            if (d.Shortlists.Count > 0) snap.shortlists = d.Shortlists.Select(x => new object[] { x.Name, x.Count, x.Default ? 1 : 0 }).ToList();
            if (d.SearchList.Count > 0) snap.scoutSearch = d.SearchList.Select(p => ScoutOf(p, money)).ToList();
            if (d.ScoutedList.Count > 0) snap.scouted = d.ScoutedList.Select(p => ScoutOf(p, money)).ToList();
        }

        internal static ScoutFull ScoutOf(PlayerSeason p, Func<double, string> money)
        {
            return new ScoutFull
            {
                name = p.Name, id = p.PersonId, club = p.ClubName, clubId = p.ClubId, nation = p.NationName, division = p.DivisionName,
                pos = p.BestPosition, role = p.BestRole, height = p.Height, age = p.Age,
                apps = p.Appearances, starts = p.Starts, goals = p.Goals, assists = p.Assists, minutes = p.Minutes, rating = Math.Round(p.AverageRating, 2),
                contract = Day(p.ContractEnd), wage = PoundWage(p, money) is double w ? (int?)Math.Round(w) : null,
                wageText = PoundWage(p, money) is double ww && money != null ? Safe(money, ww) : null,
                wageShown = p.WageShown ? true : (bool?)null,
                valueMin = p.ValueMin, valueMax = p.ValueMax, scoutBest = p.ScoutBest, scoutWorst = p.ScoutWorst, homeGrown = p.HomeGrown,
                attrs = AttrsOf(p.Attributes), arng = p.AttrRange != null && p.AttrRange.Count > 0 ? p.AttrRange : null, group = GroupSafe(p), ovr = OverallSafe(p),
                rec = p.ScoutLine, onIt = p.BeingScouted, focus = p.Focus ? true : (bool?)null, stars = p.ScoutStars,
                inj = p.Injured, injText = p.InjuryText, injDays = p.InjuryDays, vsort = p.ValueSort, sl = p.Shortlisted == true ? true : (bool?)null, st = p.WorldStats,
                ca = HiddenValues.AbilityMode >= 1 ? p.Ca : null, pa = HiddenValues.AbilityMode >= 2 ? p.Pa : null,
            };
        }

        private static string GroupSafe(PlayerSeason p) { try { return YouthAdvisor.GroupOf(p); } catch (Exception) { return null; } }
        private static int? OverallSafe(PlayerSeason p) { try { return YouthAdvisor.OverallOf(p, YouthAdvisor.GroupOf(p)); } catch (Exception) { return null; } }

        /// <summary>Attributes (1-20) rounded for the dashboard; null when too few are known.</summary>
        private static Dictionary<string, int> AttrsOf(Dictionary<string, double> a)
        {
            if (a == null || a.Count < 8) return null;
            return a.ToDictionary(x => x.Key, x => (int)Math.Round(x.Value), StringComparer.Ordinal);
        }

        /// <summary>The youth book's record of a player for the dashboard (history and loans only when asked: they are larger).</summary>
        private static Track TrackOf(YouthBook.Entry e, bool full)
        {
            if (e == null) return null;
            return new Track
            {
                name = e.Name, id = e.PersonId, joined = e.Joined ?? (e.FirstSeason != null ? "~" + e.FirstSeason : null),
                firstApp = e.FirstApp, firstStart = e.FirstStart, firstGoal = e.FirstGoal, firstAssist = e.FirstAssist, firstTeam = e.FirstTeamSince,
                cohort = e.Cohort, debut = e.DebutSeason, team = e.Team, group = e.Group, firstOvr = e.FirstOverall, ovr = e.LastOverall,
                teams = e.Teams?.ToList(),
                apps = e.Seasons?.Values.Sum(c => c.Apps) ?? 0, goals = e.Seasons?.Values.Sum(c => c.Goals) ?? 0,
                assists = e.Seasons?.Values.Sum(c => c.Assists) ?? 0, minutes = e.Seasons?.Values.Sum(c => c.Minutes) ?? 0,
                debutAge = e.DebutAge, bestScore = e.BestScore, hattricks = e.HattrickCount, returns = e.Returns,
                loanClubs = e.Loans?.Select(l => l.Club).Distinct().Count(),
                seasons = e.Seasons?.Values.Count(c => c.Apps > 0),
                hattrick = e.Hattrick, captain = e.Captain, intDebut = e.IntDebut, caps = e.Caps,
                left = e.Left, leftTo = e.LeftTo, returned = e.Returned, leftFeeRaw = e.LeftFee,
                leftFee = e.LeftFee is double fee ? (_youthMoney != null ? _youthMoney(fee) : fee.ToString("N0", CultureInfo.InvariantCulture)) : null,
                last = e.Last,
                history = full ? e.History?.ToList() : null,
                loans = full ? e.Loans?.ToList() : null,
            };
        }

        /// <summary>v5.0: promises, the dressing room, the crowd and past seasons side by side.</summary>
        private static void BuildRoom(SeasonData d, Snap snap)
        {
            Try(() => snap.crests = CrestIds(d, snap.table.Select(t => t.team)));
            Try(() => { if (d.RivalsFierce.Count > 0) snap.rivalsFierce = d.RivalsFierce.ToList(); if (d.RivalsOther.Count > 0) snap.rivals = d.RivalsOther.ToList(); });
            Try(() =>
            {
                if (d.Promises.Count == 0) return;
                snap.promises = d.Promises.Take(20).Select(p => new PromiseRow
                {
                    title = p.Title, text = p.Description, status = p.Status, target = p.Target, end = Day(p.End),
                    daysLeft = p.DaysLeft, pct = p.Percent, ongoing = p.Ongoing,
                }).ToList();
            });
            Try(() =>
            {
                snap.issuePlayers = d.HappinessIssueCount;
                if (d.Issues.Count == 0) return;
                snap.issues = d.Issues.Take(12).Select(i => new IssueRow
                {
                    text = i.Description, player = i.Player, severity = i.Severity, level = i.SeverityLevel, agree = i.Agreeing, disagree = i.Disagreeing,
                }).ToList();
            });
            Try(() =>
            {
                var home = d.Matches.Where(m => m.Home && !m.Friendly && m.Attendance != null).ToList();
                if (home.Count == 0 && d.AverageAttendance == null && d.StadiumName == null) return;
                var best = home.OrderByDescending(m => m.Attendance).FirstOrDefault();
                snap.crowd = new Crowd
                {
                    average = d.HomeCrowd ?? (home.Count > 0 ? Math.Round(home.Average(m => m.Attendance.Value)) : (double?)null),
                    expected = d.ExpectedAttendance, homeGames = home.Count,
                    best = best?.Attendance, bestOpp = best?.Opponent, bestDate = Day(best?.Date),
                    last = home.OrderByDescending(m => m.Date ?? DateTime.MinValue).FirstOrDefault()?.Attendance,
                    // home-ground-v1
                    stadium = d.StadiumName, capacity = d.StadiumCapacity, tickets = d.SeasonTicketHolders,
                    since = d.StadiumYear != null && System.Text.RegularExpressions.Regex.IsMatch(d.StadiumYear.Trim(), "^(1[89]|20)\\d\\d$") ? d.StadiumYear.Trim() : null,
                    full = d.StadiumCapacity is int cap && home.Count >= 3 ? home.Count(m => m.Attendance.Value >= cap * 0.95) : (int?)null,
                };
            });
            Try(() =>
            {
                var lines = d.CareerJournal.Where(j => j?.Season != null).Select(j => new SeasonLine
                {
                    season = j.Season, club = j.Club, division = j.Division, pos = j.Position, teams = j.Teams, points = j.Points,
                    won = j.Won, drawn = j.Drawn, lost = j.Lost, gf = j.GoalsFor, ga = j.GoalsAgainst, played = j.Played,
                    crowd = j.Crowd, bal = j.BalanceEnd, wages = j.WeeklyWages,   // club-ledger-v1
                }).ToList();
                if (d.Total != null && d.Season != null && lines.All(l => l.season != d.Season || l.club != d.Club))
                    lines.Add(new SeasonLine
                    {
                        season = d.Season, club = d.Club, division = d.Division, pos = d.LeaguePosition, teams = d.LeagueSize,
                        points = d.PointsFromTable ?? d.Total.Points, won = d.Total.Won, drawn = d.Total.Drawn, lost = d.Total.Lost,
                        gf = d.Total.GoalsFor, ga = d.Total.GoalsAgainst, played = d.Total.Played, current = true,
                        crowd = ReportBuilder.SeasonCrowd(d), bal = d.BalanceEnd, wages = d.WeeklyWages,
                    });
                if (lines.Count >= 2) snap.seasonLines = lines.TakeLast(15).ToList();
            });
        }

        /// <summary>Club name → logo id for every club of the career (the journal, the league table, known clubs).</summary>
        private static Dictionary<string, long?> CareerClubIds(SeasonData d)
        {
            var map = new Dictionary<string, long?>(StringComparer.Ordinal);
            foreach (var j in d.CareerJournal)
            {
                if (j?.Club == null) continue;
                uint? id = j.ClubId ?? TrophyPack.KnownClubId(j.Club) ?? (d.TeamIds.TryGetValue(j.Club, out var team) ? team : (uint?)null);
                if (id != null || !map.ContainsKey(j.Club)) map[j.Club] = id;
            }
            if (d.Club != null) map[d.Club] = d.ClubArtworkId ?? TrophyPack.KnownClubId(d.ClubLongName) ?? TrophyPack.KnownClubId(d.Club);
            return map;
        }

        private static Extras BuildExtras(List<Block> blocks)
        {
            var x = new Extras();
            bool any = false;
            Try(() =>
            {
                var vote = blocks.OfType<MvpVote>().FirstOrDefault();
                if (vote == null || vote.Candidates.Count == 0) return;
                x.mvpTitle = vote.Title;
                x.mvp = vote.Candidates.Take(6).Select(c => new Cand { name = c.Name, pos = c.Position, share = c.Share, winner = c.Winner }).ToList();
                any = true;
            });
            Try(() =>
            {
                var derby = blocks.OfType<DerbyCard>().FirstOrDefault();
                if (derby == null || derby.Team == null) return;
                x.rival = new Rival
                {
                    title = derby.Title, team = derby.Team, subtitle = derby.Subtitle, verdict = derby.Verdict,
                    played = derby.Played, won = derby.Won, drawn = derby.Drawn, lost = derby.Lost, gf = derby.For, ga = derby.Against,
                };
                foreach (var m in derby.Matches.Take(8))
                    x.rival.games.Add(string.Join(" · ", new[] { m.Date, m.Venue, m.Score, m.Competition }.Where(t => !string.IsNullOrWhiteSpace(t))) + "|" + m.Outcome);
                any = true;
            });
            Try(() =>
            {
                var board = blocks.OfType<StockBoard>().FirstOrDefault();
                if (board == null || board.Rows.Count == 0) return;
                x.stocks = board.Rows.Take(10).Select(r => new Stock { name = r.Name, buy = r.Buy, now = r.Now, grade = r.Grade, change = r.Change }).ToList();
                any = true;
            });
            Try(() =>
            {
                var style = blocks.OfType<TeamStyleCard>().FirstOrDefault();
                if (style == null || style.Name == null) return;
                x.style = new Persona { code = style.Code, name = style.Name, text = style.Summary };
                foreach (var a in style.Axes) x.style.axes.Add(new Axis { left = a.Left, right = a.Right, value = a.Value, rightWins = a.RightWins, detail = a.Detail });
                any = true;
            });
            Try(() =>
            {
                var type = blocks.OfType<ManagerTypeCard>().FirstOrDefault();
                if (type == null || type.Name == null) return;
                x.manager = new Persona { kicker = type.Kicker, code = type.Code, name = type.Name, text = type.Text };
                foreach (var a in type.Axes) x.manager.axes.Add(new Axis { left = a.LeftLabel, right = a.RightLabel, value = a.Share, rightWins = !a.Left, detail = a.Why });
                any = true;
            });
            Try(() =>
            {
                var weather = blocks.OfType<SeasonWeather>().FirstOrDefault();
                if (weather == null || weather.Months.Count == 0) return;
                x.weatherHeadline = weather.Headline;
                x.weather = weather.Months.Take(14).Select(m => new Weather { month = m.Month, icon = m.Icon, label = m.Label, temp = m.Temperature, record = m.Record, level = m.Level }).ToList();
                any = true;
            });
            Try(() =>
            {
                var jinx = blocks.OfType<JinxReport>().FirstOrDefault();
                if (jinx == null || jinx.Findings.Count == 0) return;
                x.jinx = jinx.Findings.Take(6).ToList();
                any = true;
            });
            Try(() =>
            {
                var big = blocks.OfType<BigMatches>().FirstOrDefault();
                if (big == null || big.Matches.Count == 0) return;
                x.big = big.Matches.Take(4).Select(m => new Big { win = m.Win, label = m.Label, opp = m.Opponent, score = m.Score, meta = m.Meta }).ToList();
                any = true;
            });
            return any ? x : null;
        }

        private static Ach BuildAchievements(List<Block> blocks)
        {
            var shelf = blocks.OfType<AchievementShelf>().FirstOrDefault();
            var codex = blocks.OfType<AchievementCodex>().FirstOrDefault();
            if (shelf == null && codex == null) return null;
            var ach = new Ach();
            if (shelf != null)
            {
                ach.score = shelf.Score;
                ach.rank = shelf.Rank;
                foreach (var badge in shelf.Badges)
                    ach.earned.Add(new Earned
                    {
                        name = badge.Name, detail = badge.Detail, tier = badge.Tier.ToString().ToLowerInvariant(),
                        category = shelf.CategoryLabel(badge.Category), next = badge.Next, progress = badge.Progress, first = badge.First,
                    });
                foreach (var miss in shelf.NearMisses) ach.near.Add(new Near { name = miss.Name, detail = miss.Detail, progress = miss.Progress });
            }
            if (codex != null)
            {
                ach.codexTotal = codex.Entries.Count;
                ach.codexEarned = codex.Entries.Count(e => e.Best != null);
                foreach (var (id, label) in codex.Categories)
                {
                    var entries = codex.In(id).ToList();
                    if (entries.Count > 0) ach.categories.Add(new Cat { label = label, earned = entries.Count(e => e.Best != null), total = entries.Count });
                }
            }
            return ach;
        }
    }
}
