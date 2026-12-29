using System;
using System.Collections.Concurrent;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Runtime.Loader;
using System.Text;
using System.Text.Json;

namespace SeasonReview
{
    // Producer and readers share one lock and the original publication counters.
    // No request calls into LiveHub, the plugin or an FM/Unity object.
    internal static class LivePublished
    {
        internal static readonly object Gate = new();
        // Guarded by Gate, like _json. No reference to a live game object.
        internal static SeasonData _meritSnapshot;
        internal static MeritWire _meritWire;
        private static bool MeritBlocked() => GameGone ||
            _json == null || _meritSnapshot == null ||
            (HasMatchPayload && DateTime.UtcNow - _matchAt < TimeSpan.FromMinutes(2));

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
        // A compact read of a new file precedes its real history and analysis.
        internal static bool _awaitFileDetail;
        internal static string _json, _html;
        internal static DateTime? _peekDay;   // fm-day-v1: FM's day from the main-thread peek in TryLiveRefresh
        internal static long _version, _htmlVersion;
        // live-part-v1: moves with everything but a match tick; starts from the clock so a new FM never repeats the last one's numbers
        // (the Yagobi window outlives FM and keeps the old full answer under its fv)
        internal static long _fullVersion = DateTimeOffset.UtcNow.ToUnixTimeSeconds() * 1000;
        internal static ReportArtwork _art;
        internal static string _division;
        internal static DateTime? _gameDate;
        internal static DateTime _clientSeen = DateTime.MinValue;
        internal static volatile bool _refreshRequested;
        // Replace the epoch together with the artwork under Gate. A late decoder
        // may finish writing only to its original dictionary, never a new save.
        private static ConcurrentDictionary<string, byte[]> _pictures = new(StringComparer.Ordinal);
        internal static void ResetPictures() => _pictures = new(StringComparer.Ordinal);
        internal static volatile string PerfJson = "{\"enabled\":true,\"frames\":0,\"rows\":[]}";
        internal static string ModVersion;
        public static volatile string Problem;
        public static volatile string Flags;
        internal static volatile int ReadOtherAt, TacAt, PanelAt;
        internal static volatile bool ReportOpen;   // cup-day-v1: FM's half-time or full-time report (its team talk) is on screen
        internal static string Folder;
        internal static string _statsJson;
        internal static volatile bool _statsRequested;
        internal static string _matchJson;
        internal static byte[] _matchUtf8; // immutable, never returned to a pool
        internal static bool HasMatchPayload => _matchJson != null || _matchUtf8 != null;
        internal static DateTime _matchAt = DateTime.MinValue;
        internal static string _noClubJson = "{\"noClub\":false}";
        public static string NoClubJson => _noClubJson;
        public static DateTime? GameDate { get { lock (Gate) return _gameDate; } }
        public static string Html { get { lock (Gate) return _html; } }
        public static void Touch() { lock (Gate) _clientSeen = DateTime.UtcNow; }
        public static void RequestRefresh() { _refreshRequested = true; _statsRequested = true; Touch(); }

        private static LiveWire _full = new(), _partial = new();
        private static readonly LivePacket Waiting = new(Encoding.UTF8.GetBytes("{\"version\":0,\"connection\":\"noCareer\"}"));
        private static readonly byte[] GoneVersion = Encoding.UTF8.GetBytes("{\"version\":0,\"connection\":\"gone\"}");
        private static readonly LivePacket Gone = new(GoneVersion);
        internal static volatile bool GameGone; // quit/stop may precede process exit by many seconds
        private static VersionKey _stamp;
        private static byte[] _versionBody;

        internal static void ForgetPackets() // under Gate; existing responses remain immutable
        {
            _full = new LiveWire();
            _partial = new LiveWire();
            _versionBody = null;
            _stamp = default;
        }

        internal static LivePacket Payload(bool partial, bool http)
        {
            LiveParts parts;
            LiveWire wire;
            lock (Gate)
            {
                var now = DateTime.UtcNow;
                if (http && GameGone) return Gone;
                if (http) _clientSeen = now;
                if (_json == null && (http || !partial)) return http ? Waiting : null;
                bool match = HasMatchPayload && now - _matchAt < TimeSpan.FromMinutes(2);
                string past = null, viz = null, ht = null;
                try { if (!_awaitFileDetail && !partial && PastRecords.Enabled) past = PastRecords.Json; } catch (Exception) { }
                try { if (!_awaitFileDetail) viz = VizFm.Json; } catch (Exception) { }
                try { if (!_awaitFileDetail && (!partial || (match && VizFm.IsBreak(LiveMatch.PeriodNow)))) ht = VizFm.HtJson; } catch (Exception) { }
                DateTime? day = _peekDay is DateTime pd && (_gameDate == null || pd.Date > _gameDate.Value.Date) ? pd.Date : null;
                parts = new LiveParts(partial, _version, _fullVersion, partial ? null : _json,
                    partial ? null : _statsJson, past, match ? _matchJson : null, viz, ht, day, match ? _matchUtf8 : null);
                wire = partial ? _partial : _full;
            }
            return wire.Get(parts);
        }

        private readonly record struct VersionKey(long Version, bool Report, long Html, long Full, string Problem,
            string Compat, string Mod, bool Match, string Flags, bool Busy, bool Tactics, bool Panel, bool TeamReport, string Fm);

        // Include time-based flag expiry and compatibility changes, not just the match counter.
        internal static byte[] VersionBody(string compatibility)
        {
            lock (Gate)
            {
                if (GameGone) return GoneVersion;
                _clientSeen = DateTime.UtcNow;
                bool live = LiveMatch.LiveNow;
                string fl = live ? Flags : null;
                int now = Environment.TickCount;
                bool Active(int at, uint span) => fl != null && at != 0 && unchecked((uint)(now - at)) < span;
                // A stats, past or match publication can advance the counter before a season exists.
                // Keep the counter intact for the producer. Never advertise an unavailable /api/live.
                var key = new VersionKey(_json == null ? 0 : _version, _html != null, _htmlVersion, _fullVersion, Problem,
                    compatibility, ModVersion, live, fl, Active(ReadOtherAt, 800), Active(TacAt, 180000), Active(PanelAt, 180000), ReportOpen, live ? null : FmLinkState.View);
                if (_versionBody != null && _stamp == key) return _versionBody;

                var b = new StringBuilder(256);
                b.Append("{\"version\":").Append(key.Version.ToString(CultureInfo.InvariantCulture))
                    .Append(",\"report\":").Append(key.Report ? "true" : "false")
                    .Append(",\"html\":").Append(key.Html.ToString(CultureInfo.InvariantCulture))
                    .Append(ProblemField(key.Problem)).Append(key.Compat)
                    .Append(",\"fv\":").Append(key.Full.ToString(CultureInfo.InvariantCulture))
                    .Append(",\"mv\":\"").Append(key.Mod).Append('"');
                if (key.Version == 0) b.Append(",\"connection\":\"noCareer\"");
                if (key.Match) b.Append(",\"match\":1");
                if (fl != null) b.Append(",\"flags\":").Append(fl);
                if (key.Fm != null) b.Append(",\"fm\":").Append(key.Fm); // fm-link-v1: what FM shows now
                if (key.Busy) b.Append(",\"rb\":1");
                if (key.Tactics) b.Append(",\"tc\":1");
                if (key.Panel) b.Append(",\"fp\":1");
                if (fl != null) b.Append(",\"tr\":").Append(key.TeamReport ? '1' : '0');   // cup-day-v1: 0 also tells the page that this plugin knows
                _versionBody = Encoding.UTF8.GetBytes(b.Append('}').ToString());
                _stamp = key;
                return _versionBody;
            }
        }

        /// <summary>Problem as a JSON field for /api/version (",\"problem\":\"…\"", or empty).</summary>
        internal static string ProblemField(string p)
        {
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

        internal static LabTable LabFor(string career, DateTime? day, string division, string season)
        {
            var table = LabResults;
            if (table == null || table.Career != career || table.Division != division || table.Season != season ||
                !day.HasValue || table.Day > day.Value.Date) return null;
            lock (Gate) if (HasMatchPayload && DateTime.UtcNow - _matchAt < TimeSpan.FromMinutes(2)) return null;
            return table;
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

        // The path was captured during Start. Same lazy decoder and load context;
        // neither the HTML worker nor an HTTP client invokes Plugin to resolve it.
        private static readonly object DecoderGate = new();
        private static bool _decoderLoaded;
        internal static void EnsureDecoder()
        {
            lock (DecoderGate)
            {
                if (_decoderLoaded || Folder == null) return;
                var context = AssemblyLoadContext.GetLoadContext(typeof(LivePublished).Assembly) ?? AssemblyLoadContext.Default;
                if (!context.Assemblies.Any(a => a.GetName().Name == "StbImageSharp"))
                    context.LoadFromAssemblyPath(Path.Combine(Folder, "StbImageSharp.dll"));
                _decoderLoaded = true;
            }
        }

        /// <summary>The club crest, a face (or the kit) or another club's crest as a small PNG; null when there is none.</summary>
        public static byte[] Picture(string kind, uint? id, string name = null)
        {
            ReportArtwork art;
            string division;
            ConcurrentDictionary<string, byte[]> pictures;
            lock (Gate) { art = _art; division = _division; pictures = _pictures; }
            if (art == null) return null;
            string key = kind + ":" + (id?.ToString(CultureInfo.InvariantCulture) ?? "") + ":" + (name ?? "");
            if (pictures.TryGetValue(key, out var cached)) return cached;
            byte[] png = null;
            try
            {
                var image = kind switch
                {
                    "crest" => art.Crest,
                    "face" => art.OwnFace(id) ?? FmFaces.Image(id) ?? (id is uint man && (FmFaces.IsNewgen(man) || FmFaces.Wants(man)) ? null : art.Kit),   // fm-face-v2: FM's own face counts at once. face-more-v1: no kit for a newgen, it was kept as his picture and his face never got in
                    "club" => art.ClubLogo(id),
                    "league" => art.Trophy(division),
                    "comp" => art.Trophy(name),
                    "trophy" => art.TrophyOrDrawn(name),   // drawn-trophy-v1: cabinets and trophy rows (a drawn trophy when no pack has one)
                    "complogo" => art.CompLogo(name),
                    _ => null,
                };
                var bytes = image?.Contents?.Value;
                if (bytes != null && bytes.Length > 0)
                {
                    try { EnsureDecoder(); } catch (Exception) { }
                    png = ArtworkPixels.SmallPng(bytes, kind == "face" ? 200 : kind == "comp" || kind == "trophy" ? 240 : kind == "complogo" ? 360 : kind == "crest" || kind == "club" ? 256 : 128); // trophies stand tall in the cabinet; club crests up to 256 px so the scoreboard stays sharp on 125–150 % screens
                }
            }
            catch (Exception) { png = null; }
            if (pictures.Count < 400 && (png != null || kind is not ("face" or "club"))) pictures[key] = png;   // a missing face or crest may still come (fm-face-v2, fm-photo-v1)
            if (png == null && kind == "face" && id is uint shown) FmFaces.First(shown);
            return png;
        }
    }
}
