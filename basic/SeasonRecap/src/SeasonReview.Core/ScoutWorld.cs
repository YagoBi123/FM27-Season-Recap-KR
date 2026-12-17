using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace SeasonReview
{
    /// <summary>
    /// world-v1 "🌍 전체 선수 훑기" (영입 AI, jacob 12-09): on request only, Yagobi walks the leagues FM has loaded, a few teams at a
    /// time, and keeps at most <see cref="Keep"/> candidates for the scouting desk. Our own country's leagues first (our league
    /// first of all), then the top leagues of the other countries of our continent (by reputation).
    ///
    /// Rules (roadmap ②): read-only towards FM; only values every FM screen shows anybody (name, age, position, club, season
    /// apps/goals/assists/rating/minutes, contract end, FM's value range) - attributes are never read here, scouted players keep
    /// theirs from the scouting pool; never during a match or while FM is processing (a chunk in flight is dropped and asked
    /// again later); small chunks with a pause between them; each chunk's worst game frame is measured, the chunks get smaller
    /// when FM stutters and the walk stops by itself when it keeps stuttering (the freeze guard).
    /// </summary>
    internal static class ScoutWorld
    {
        public const int Keep = 1000;
        /// <summary>Teams per chunk at the start (smaller after a slow chunk, never below 1).</summary>
        public const int TeamsPerChunk = 4;
        /// <summary>Pause between two chunks so FM's own frames come first.</summary>
        public const int GapMs = 1200;
        /// <summary>A chunk whose worst game frame is over this is "slow" (ms).</summary>
        public const int SlowFrameMs = 120;
        /// <summary>Slow chunks in a row that stop the walk (the freeze guard).</summary>
        public const int SlowStop = 3;
        /// <summary>One game frame this long stops the walk at once (ms).</summary>
        public const int StopFrameMs = 500;
        /// <summary>Seconds one chunk may take before it is dropped (and counted as slow).</summary>
        public const int ChunkTimeoutSeconds = 40;
        /// <summary>Leagues of other countries at most (top leagues of the continent, by reputation).</summary>
        public const int MaxAbroad = 24;

        internal sealed class Comp
        {
            public string kind;   // mine | own | cont
            public int a, b;      // own: index in DivisionList; cont: nation index, league index
            public int g;         // 1 = read with the Gender context, 0 = without (whichever answered in the listing)
            public string name, nation;
            public int rep;
            public int teams = -1; // known after the first chunk
            public int done;       // teams read
            public int players;    // players seen
            public bool table;     // TeamList empty: the league table's teams are used instead
            public bool over;
            public bool retried;   // a chunk with no teams in the middle of a league is asked once more
        }

        internal sealed class Row
        {
            public LiveSnapshot.ScoutFull p;
            public double score;
            public string bucket;
        }

        private static readonly object Gate = new();
        private static string _state = "idle";   // idle | list | scan | pause | done | stop | fail
        private static string _why;
        private static bool _wantList, _wantChunk;
        private static string _scope = "nation"; // nation | cont
        private static int _maxAge = 34;
        private static List<Comp> _comps = new();
        private static int _ci, _take = TeamsPerChunk, _slowRun, _chunks, _slowChunks, _gapMul = 1, _maxTake = TeamsPerChunk, _ver;
        private static double _worstMs, _sumMs, _sumChunkMs;
        private static long _seen;
        private static DateTime _nextAt, _startedAt, _chunkAt, _doneAt;
        private static string _gameDate, _career;
        private static int _ownRep;
        private static long? _ownClubId;
        private static readonly Dictionary<long, Row> Kept = new();
        private static readonly Dictionary<string, Row> KeptByName = new(StringComparer.Ordinal);
        private static string _json;
        private static int _jsonVer = -1;
        /// <summary>world-attr-v1: 0 = still finding out, 1 = this save shows attributes (masking off / well known), -1 = it shows almost
        /// none (masking on): the rest of the walk stays light. Decided on the first <see cref="AttrProbe"/> players.</summary>
        private static int _attrs, _attrSeen, _attrHit;
        public const int AttrProbe = 150;
        public static bool AttrsWanted { get { lock (Gate) return _attrs >= 0; } }

        private static readonly JsonSerializerOptions Options = new() { IncludeFields = true, DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull, Encoder = System.Text.Encodings.Web.JavaScriptEncoder.Create(System.Text.Unicode.UnicodeRanges.All) };

        /// <summary>The page starts (or restarts) the walk. scope: "nation" (our country) or "cont" (+ the continent's top leagues).</summary>
        public static void Start(string scope, int maxAge, string career)
        {
            lock (Gate)
            {
                bool same = career != null && career == _career && scope == _scope && _comps.Count > 0 && _state is "pause" or "stop" or "fail";
                bool wasSlow = same && _why == "slow";
                _scope = scope == "cont" ? "cont" : "nation";
                _maxAge = maxAge >= 16 && maxAge <= 45 ? maxAge : 34;
                _why = null; _slowRun = 0; _json = null; _ver++;
                // after the freeze guard stopped it, "천천히 이어서" really is slower: one team at a time, three times the pause, for the rest of the walk
                if (wasSlow) { _take = 1; _maxTake = 1; _gapMul = 3; } else { _take = TeamsPerChunk; _maxTake = TeamsPerChunk; _gapMul = 1; }
                if (same) { _state = "scan"; _wantChunk = true; _nextAt = DateTime.UtcNow; return; } // carry on where it stopped
                _career = career;
                _comps = new List<Comp>(); _ci = 0; _chunks = 0; _slowChunks = 0; _worstMs = 0; _sumMs = 0; _sumChunkMs = 0; _seen = 0;
                Kept.Clear(); KeptByName.Clear(); _ver++; _attrs = 0; _attrSeen = 0; _attrHit = 0;
                _state = "list"; _wantList = true; _wantChunk = false; _startedAt = DateTime.UtcNow; _doneAt = default; _nextAt = DateTime.UtcNow;
            }
        }

        public static void Stop(string why = "user")
        {
            lock (Gate)
            {
                if (_state is "list" or "scan" or "pause") { _state = "stop"; _why = why; _wantList = _wantChunk = false; _doneAt = DateTime.UtcNow; _json = null; _ver++; Trim(true); }
            }
        }

        /// <summary>The page names the career it shows (GET ?c=): another career than the walk's drops the walk and what it found,
        /// so one save's candidates never reach another save.</summary>
        public static void CareerIs(string career)
        {
            lock (Gate)
            {
                if (string.IsNullOrEmpty(career) || _career == null || career == _career) return;
                _career = null; _comps = new List<Comp>(); Kept.Clear(); KeptByName.Clear(); _state = "idle"; _why = null; _wantList = _wantChunk = false; _json = null; _ver++;
            }
        }

        public static string Scope { get { lock (Gate) return _scope; } }

        // Also true between chunks and on pause. The automatic league sample always yields to scouting.
        public static bool Walking { get { lock (Gate) return _state is "list" or "scan" or "pause"; } }

        public static bool WantsList { get { lock (Gate) return _wantList && DateTime.UtcNow >= _nextAt; } }

        /// <summary>The next chunk to read (null when none is due).</summary>
        public static Comp NextChunk(out int skip, out int take)
        {
            lock (Gate)
            {
                skip = take = 0;
                if (!_wantChunk || DateTime.UtcNow < _nextAt) return null;
                while (_ci < _comps.Count && _comps[_ci].over) _ci++;
                if (_ci >= _comps.Count) { Finish(); return null; }
                var c = _comps[_ci];
                skip = c.done; take = _take;
                return c;
            }
        }

        /// <summary>The game got busy (a match, FM processing): the chunk in flight is dropped and asked again later.</summary>
        public static void Paused(string why)
        {
            lock (Gate)
            {
                if (_state is not ("list" or "scan" or "pause")) return;
                _state = "pause"; _why = why; _nextAt = DateTime.UtcNow.AddSeconds(5); _json = null;
            }
        }

        public static void ChunkStarted() { lock (Gate) { _chunkAt = DateTime.UtcNow; if (_state == "pause") { _state = _comps.Count > 0 ? "scan" : "list"; _why = null; } _json = null; } }

        public static bool ChunkOverdue { get { lock (Gate) return (_state is "scan" or "list") && _chunkAt != default && DateTime.UtcNow - _chunkAt > TimeSpan.FromSeconds(ChunkTimeoutSeconds); } }

        /// <summary>The listing read: our league, our country's leagues, the continent's top leagues.</summary>
        public static void Listed(List<Comp> comps, int ownRep, long? ownClubId, string gameDate)
        {
            lock (Gate)
            {
                _chunkAt = default;
                if (_state is not ("list" or "pause")) return;
                _wantList = false;
                _ownRep = ownRep > 0 ? ownRep : comps.Where(c => c.rep > 0).Select(c => c.rep).DefaultIfEmpty(0).Max();
                _ownClubId = ownClubId; _gameDate = gameDate;
                var list = comps.Where(c => c.kind != "cont" || _scope == "cont").ToList();
                _comps = list; _ci = 0;
                if (_comps.Count == 0) { _state = "fail"; _why = "noleague"; _doneAt = DateTime.UtcNow; _json = null; return; }
                _state = "scan"; _why = null; _wantChunk = true; _nextAt = DateTime.UtcNow.AddMilliseconds(GapMs); _json = null;
            }
        }

        /// <summary>One chunk came back: its players (already in the dashboard's shape), the league's team count, the chunk's frames.</summary>
        public static void ChunkDone(Comp c, List<LiveSnapshot.ScoutFull> players, int teamsInLeague, int teamsRead, bool usedTable, double worstFrameMs, double avgFrameMs, double chunkMs)
        {
            lock (Gate)
            {
                _chunkAt = default;
                if (_state is not ("scan" or "pause")) return;
                _chunks++; _sumMs += avgFrameMs; _sumChunkMs += chunkMs; if (worstFrameMs > _worstMs) _worstMs = worstFrameMs;
                if (teamsInLeague >= 0) c.teams = teamsInLeague;
                if (usedTable) c.table = true;
                c.done += Math.Max(teamsRead, 0);
                // the league is done when the game's count is reached, or fewer teams came back than asked (count unknown);
                // a chunk with no teams in the middle of a known league is asked once more before the league is left
                if (c.teams >= 0 && c.done >= c.teams) c.over = true;
                else if (teamsRead <= 0) { if (c.teams > 0 && c.done > 0 && !c.retried) c.retried = true; else c.over = true; }
                else if (c.teams < 0 && teamsRead < _take) c.over = true;
                foreach (var p in players ?? new List<LiveSnapshot.ScoutFull>())
                {
                    if (_attrs == 0) { _attrSeen++; if (p != null && p.attrs != null) _attrHit++; }
                    if (_attrs < 0 && p != null) p.attrs = null;
                    _seen++; c.players++;
                    Consider(p, c);
                }
                if (_attrs == 0 && _attrSeen >= AttrProbe) _attrs = _attrHit * 5 >= _attrSeen ? 1 : -1;   // under one in five shown → masking on
                // freeze guard: slower chunk → fewer teams per chunk and a longer pause; slow again and again → stop
                bool slow = worstFrameMs > SlowFrameMs;
                if (slow) { _slowChunks++; _slowRun++; _take = Math.Max(1, _take / 2); }
                else { _slowRun = 0; if (_take < _maxTake && worstFrameMs < SlowFrameMs / 2) _take++; }
                _ver++; _json = null;
                if (_slowRun >= SlowStop || worstFrameMs >= StopFrameMs) { _state = "stop"; _why = "slow"; _wantChunk = false; _doneAt = DateTime.UtcNow; Trim(true); return; }
                _state = "scan"; _why = null;
                _nextAt = DateTime.UtcNow.AddMilliseconds(GapMs * _gapMul * (slow ? 3 : 1));
            }
        }

        /// <summary>A chunk failed or ran out of time: count it as slow, skip that league when it keeps failing.</summary>
        public static void ChunkFailed(Comp c, string why)
        {
            lock (Gate)
            {
                _chunkAt = default;
                if (_state is not ("scan" or "list" or "pause")) return;
                if (_state == "list" || c == null) { _state = "fail"; _why = why; _wantList = false; _doneAt = DateTime.UtcNow; _json = null; return; }
                _slowChunks++; _slowRun++; _take = Math.Max(1, _take / 2);
                if (why == "timeout" && _take == 1 && c.done == 0) c.over = true;
                _ver++; _json = null;
                if (_slowRun >= SlowStop) { _state = "stop"; _why = why == "timeout" ? "slow" : why; _wantChunk = false; _doneAt = DateTime.UtcNow; Trim(true); return; }
                _nextAt = DateTime.UtcNow.AddMilliseconds(GapMs * _gapMul * 3);
            }
        }

        private static void Finish()
        {
            _state = "done"; _why = null; _wantChunk = false; _doneAt = DateTime.UtcNow; _json = null; _ver++;
            Trim(true);
        }

        /// <summary>Game frames right after a chunk (the reader's clean-up, our own sorting) count for the freeze guard too.</summary>
        public static void TailFrame(double ms)
        {
            lock (Gate)
            {
                if (_state != "scan" || ms <= SlowFrameMs) return;
                _slowChunks++; _slowRun++; _take = Math.Max(1, _take / 2); _ver++; _json = null;
                if (ms > _worstMs) _worstMs = ms;
                if (_slowRun >= SlowStop || ms >= StopFrameMs) { _state = "stop"; _why = "slow"; _wantChunk = false; _doneAt = DateTime.UtcNow; Trim(true); }
                else _nextAt = DateTime.UtcNow.AddMilliseconds(GapMs * _gapMul * 3);
            }
        }

        /// <summary>The age cap, our own club, then at most <see cref="Keep"/> by a light score, shared fairly between positions.</summary>
        private static void Consider(LiveSnapshot.ScoutFull p, Comp c)
        {
            if (p == null || string.IsNullOrEmpty(p.name)) return;
            if (p.age > 0 && p.age > (p.sl == true ? 34 : _maxAge)) return;   // sl-all-v1: a man on our 영입 명단 is kept up to 34
            if (_ownClubId != null && p.clubId == _ownClubId) return;
            double lvl = _ownRep > 0 && c.rep > 0 ? Math.Max(0.3, Math.Min(2.0, (double)c.rep / _ownRep)) : 1.0;
            p.lvl = Math.Round(lvl, 2); p.lg = c.name; p.world = true;
            var row = new Row { p = p, score = Score(p, lvl) + (p.sl == true ? 1000 : 0), bucket = Bucket(p.pos) };   // sl-all-v1: never trimmed
            p.vsort = null;   // used for the score only, not sent to the page
            if (p.id is long id)
            {
                if (Kept.TryGetValue(id, out var old) && old.score >= row.score) return;
                Kept[id] = row;
            }
            else
            {
                string k = p.name + "|" + (p.club ?? "");
                if (KeptByName.TryGetValue(k, out var old) && old.score >= row.score) return;
                KeptByName[k] = row;
            }
            if (Kept.Count + KeptByName.Count > Keep + 200) Trim(false);
        }

        /// <summary>Light score from public numbers only: rating weighted by minutes and league level, FM's value (what its
        /// player search sorts by: the nearest public number to ability, and the only one before the season's first games;
        /// it counts double under 450 minutes), plus a little for youth.</summary>
        internal static double Score(LiveSnapshot.ScoutFull p, double lvl)
        {
            int mins = p.minutes > 0 ? p.minutes : p.apps * 70;
            double rel = Math.Min(1.0, mins / 1200.0);
            double perf = p.rating > 0 ? (p.rating - 6.0) * 25 : 0;
            double val = p.vsort is double v && v > 0 ? Math.Max(0, Math.Min(20, (Math.Log10(v) - 5) * 6)) : 0;
            double s = perf * rel * lvl + rel * 5 + (p.age > 0 && p.age <= 21 ? 8 : p.age > 0 && p.age <= 23 ? 4 : 0) + Math.Log(1 + lvl) * 6
                + val * (mins < 450 ? 1.0 : 0.5);
            return Math.Round(s, 2);
        }

        /// <summary>FM's position text up to the first side or comma ("D (C)" → "D", "AM (RL), ST (C)" → "AM"), in any language.</summary>
        internal static string Bucket(string pos)
        {
            if (string.IsNullOrWhiteSpace(pos)) return "?";
            var t = pos.Trim();
            int cut = t.IndexOfAny(new[] { '(', ',', ' ', '/' });
            return (cut > 0 ? t.Substring(0, cut) : t).ToUpperInvariant();
        }

        /// <summary>Back to <see cref="Keep"/>: each position bucket keeps its share first, the best of the rest fill up.</summary>
        private static void Trim(bool always)
        {
            var all = Kept.Values.Concat(KeptByName.Values).ToList();
            if (all.Count <= Keep) return;
            _ = always;
            var buckets = all.GroupBy(r => r.bucket).ToList();
            int share = Keep / Math.Max(6, buckets.Count);
            var keep = new HashSet<Row>();
            foreach (var b in buckets) foreach (var r in b.OrderByDescending(r => r.score).Take(share)) keep.Add(r);
            foreach (var r in all.Where(r => !keep.Contains(r)).OrderByDescending(r => r.score)) { if (keep.Count >= Keep) break; keep.Add(r); }
            foreach (var k in Kept.Where(x => !keep.Contains(x.Value)).Select(x => x.Key).ToList()) Kept.Remove(k);
            foreach (var k in KeptByName.Where(x => !keep.Contains(x.Value)).Select(x => x.Key).ToList()) KeptByName.Remove(k);
        }

        /// <summary>For GET /api/scout/world: progress, the freeze-guard numbers, and (with players=1) the kept candidates.</summary>
        public static string Json(bool players)
        {
            string head; List<LiveSnapshot.ScoutFull> rows = null; int ver;
            lock (Gate)
            {
                int teams = _comps.Sum(c => c.teams > 0 ? c.teams : 20), done = _comps.Sum(c => c.over ? (c.teams > 0 ? c.teams : 20) : Math.Min(c.done, c.teams > 0 ? c.teams : 20));
                double pct = _state == "done" ? 100 : teams > 0 ? Math.Min(99.9, done * 100.0 / teams) : 0;
                var cur = _ci < _comps.Count ? _comps[_ci] : null;
                head = "{\"state\":\"" + _state + "\",\"why\":" + (_why == null ? "null" : "\"" + _why + "\"")
                    + ",\"scope\":\"" + _scope + "\",\"maxAge\":" + _maxAge
                    + ",\"pct\":" + Math.Round(pct, 1).ToString(System.Globalization.CultureInfo.InvariantCulture)
                    + ",\"leagues\":" + _comps.Count + ",\"leaguesDone\":" + _comps.Count(c => c.over)
                    + ",\"cur\":" + JsonSerializer.Serialize(cur?.name, Options)
                    + ",\"seen\":" + _seen + ",\"kept\":" + Math.Min(Keep, Kept.Count + KeptByName.Count)
                    + ",\"chunks\":" + _chunks + ",\"slow\":" + _slowChunks + ",\"take\":" + _take
                    + ",\"worstMs\":" + Math.Round(_worstMs).ToString(System.Globalization.CultureInfo.InvariantCulture)
                    + ",\"avgMs\":" + (_chunks > 0 ? Math.Round(_sumMs / _chunks, 1) : 0).ToString(System.Globalization.CultureInfo.InvariantCulture)
                    + ",\"chunkMs\":" + (_chunks > 0 ? Math.Round(_sumChunkMs / _chunks) : 0).ToString(System.Globalization.CultureInfo.InvariantCulture)
                    + ",\"at\":" + (_doneAt == default ? 0 : (long)(_doneAt - DateTime.UnixEpoch).TotalMilliseconds)
                    + ",\"attrs\":" + _attrs + ",\"started\":" + (_startedAt == default ? 0 : (long)(_startedAt - DateTime.UnixEpoch).TotalMilliseconds)
                    + ",\"date\":" + JsonSerializer.Serialize(_gameDate, Options) + ",\"c\":" + JsonSerializer.Serialize(_career, Options)
                    + ",\"list\":" + JsonSerializer.Serialize(_comps.Select(c => new object[] { c.name, c.nation, c.rep, c.teams, c.done, c.players, c.over ? 1 : 0 }).ToList(), Options);
                if (!players) return head + "}";
                ver = _ver;
                if (_json != null && _jsonVer == ver) return head + ",\"players\":" + _json + "}";
                // only the list is copied under the lock (FM's frame takes the same lock); it is written out after
                Trim(true);
                rows = Kept.Values.Concat(KeptByName.Values).OrderByDescending(r => r.score).Take(Keep).Select(r => r.p).ToList();
            }
            string json = JsonSerializer.Serialize(rows, Options);
            lock (Gate) { if (_ver == ver) { _json = json; _jsonVer = ver; } }
            return head + ",\"players\":" + json + "}";
        }
    }
}
