using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    // In-process only. Nothing here is added to LiveMatch.Detail or the web result.
    internal sealed class PassMapData
    {
        internal string Key;
        internal bool MineHome;
        internal PassMapSide Home, Away;
        internal PassMapSide Us => MineHome ? Home : Away;
        internal PassMapSide Opponent => MineHome ? Away : Home;
    }

    internal sealed class PassMapSide
    {
        internal PassMapPlayer[] Players;
        internal PassMapPoint[] Combined, InPossession, OutOfPossession;
        internal int?[] Thirds; // defensive, middle, final. null means unanswered.
    }

    internal readonly record struct PassMapPoint(int No, string Name, float X, float Y);
    internal readonly record struct PassMapLink(int No, float Weight);
    internal sealed class PassMapPlayer
    {
        internal int No;
        internal string Name;
        internal float X, Y;
        internal int? Percent, TotalPassCombinations;
        internal PassMapLink[] Links;
    }

    // All scheduling and decoding runs on the existing main-thread reader. Publish only a complete snapshot.
    internal static class PassMap
    {
        internal static bool Enabled;
        private static volatile PassMapData _data;
        private static string _key, _readyClub;
        private static int _tries, _clearSamples;
        private const int MaxAttempts = 6;
        private static string _lastWait;
        private static long _sliceStart, _peakSlice;
        internal static void StartSlice() => _sliceStart = Stopwatch.GetTimestamp();
        internal static void EndSlice()
        {
            if (_sliceStart != 0) _peakSlice = Math.Max(_peakSlice, Stopwatch.GetTimestamp() - _sliceStart);
            _sliceStart = 0;
        }
        private static DateTime _waitLogAt;
        private static bool _ready, _done, _inFlight, _probeFixture;
        private static DateTime _next, _keyAt;
        internal static bool Ready => _ready;
        internal static bool Confirming => _clearSamples > 0;
        private const string LastLive = SeasonSpec.Team + ".LastFixture.IsLiveMatch";
        internal static string Diag => "passmap en " + Enabled + " key " + (LiveMatch.PassMapKey != null) + " live " + LiveMatch.LiveNow + " done " + _done + " tries " + _tries + " data " + (_data != null);
        private static long _start;

        internal static bool TryGet(out PassMapData data)
        {
            data = Enabled ? _data : null;
            if (data != null && data.Key == LiveMatch.PassMapKey) return true;   // ft-passmap-v4 (Fable FIX-2): FT-screen ticks keep LiveNow true; the key alone says 'finished'
            data = null;
            return false;
        }

        internal static bool Current => Enabled && _key != null && _key == LiveMatch.PassMapKey;   // ft-passmap-v3: PassMapKey is set only once the fixture is finished

        internal static bool Due(DateTime now, Action<string> log)
        {
            // PassMapKey is emitted only for a fixture seen live and then finished. LiveNow
            // can stay true on FT screens, so confirm the actual flags by binding them below.
            if (!Enabled || _inFlight || LiveMatch.PassMapKey is not { } key) return false;
            if (_key != key) {
                _key = key; _tries = _clearSamples = 0; _peakSlice = 0; _lastWait = null; _ready = _done = _probeFixture = false; _data = null; _keyAt = now;
                _next = _waitLogAt = default;
            }
            if (_done) return false;
            if ((now - _keyAt).TotalMinutes >= 20) { Fail("20 min timeout, last " + (_lastWait ?? "no safe slot"), log); return false; }
            if (now < _next) return false;
            // Never reuse an old pair after a report or a long screen transition.
            if (Confirming && (now - _next).TotalSeconds > 5) ResetSamples();
            _next = now.AddSeconds(1);
            return true;
        }

        internal static Spec Begin(DateTime now)
        {
            _inFlight = true;
            var spec = (_ready ? SeasonSpec.BuildPassMap() : SeasonSpec.BuildPassMapKey()).Value(LastLive);
            // k1e5: a dotted path can be unanswered even when the fixture itself has stats.
            // Only add the independent fixture scope after both scalar paths were silent.
            if (_probeFixture)
                spec.Object(SeasonSpec.Team + ".LastFixture", new Spec().Value("FixtureDate", "HomeTeam.Name",
                    "AwayTeam.Name", "IsLiveMatch"), "MapFixture");
            spec.RequestFrames = 60;
            if (_ready) { ++_tries; _start = Stopwatch.GetTimestamp(); _peakSlice = 0; }
            return spec;
        }

        private static void ResetSamples()
        {
            _clearSamples = 0; _ready = false; _readyClub = null;
        }

        // Small identity probes are free. A started full read counts even on interruption.
        internal static void Wait(string reason, Action<string> log, int seconds = 1)
        {
            _inFlight = false;
            ResetSamples();
            if (_done) return;
            _lastWait = reason;
            if (_tries >= MaxAttempts) { Fail("6 attempts, " + reason, log); return; }
            var now = DateTime.UtcNow;
            _next = now.AddSeconds(seconds);
            if (now < _waitLogAt) return;
            _waitLogAt = now.AddSeconds(30);
            try { log?.Invoke("[passmap] wait: " + reason + " (" + Diag + ")"); } catch (Exception) { }
        }

        internal static void Fail(string reason, Action<string> log)
        {
            if (_done) return;
            _inFlight = false; _done = true; _data = null;
            try { log?.Invoke("[passmap] skipped: " + reason); } catch (Exception) { }
        }

        internal static void Take(GameRecord raw, Action<string> log)
        {
            if (!_inFlight || _done) return;
            _inFlight = false;
            try
            {
                if ((DateTime.UtcNow - _keyAt).TotalMinutes >= 20) { Fail("20 min timeout", log); return; }
                if (!Current) { Fail("fixture or switch changed", log); return; }
                var team = raw?.Items("Us").FirstOrDefault();
                string home = SeasonDataBuilder.Text(team?.Get("LastFixture.HomeTeam.Name"));
                string away = SeasonDataBuilder.Text(team?.Get("LastFixture.AwayTeam.Name"));
                string date = SeasonDataBuilder.Date(team?.Get("LastFixture.FixtureDate"))?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
                string club = SeasonDataBuilder.Text(team?.Get("Name"));
                string during = raw?.Get("IsDuringMatch"), viewing = raw?.Get("IsViewingMatch");
                string live = team?.Get("LastFixture.IsLiveMatch"), direct = raw?.Get(LastLive);
                var fixture = raw?.Items("MapFixture").FirstOrDefault();
                string bound = fixture?.Get("IsLiveMatch");
                static bool Off(string value) => bool.TryParse(value, out bool on) && !on;
                // A blank IsLiveMatch is common after FT (kf53: -/-/-). It is not a
                // positive live flag. Explicit live or malformed values still veto the read.
                static bool Missing(string v) => string.IsNullOrWhiteSpace(v) || v.Trim() == "-";
                static bool Conflict(string v) => !Missing(v) && !Off(v);
                if (!Off(during) || !Off(viewing) || Conflict(live) || Conflict(direct) || Conflict(bound))
                {
                    Wait($"flags during {during ?? "-"} viewing {viewing ?? "-"} last {live ?? "-"}/{direct ?? "-"}/{bound ?? "-"}", log, 2);
                    return;
                }
                if (Missing(live) && Missing(direct)) _probeFixture = true;
                if (fixture != null)
                {
                    string fh = SeasonDataBuilder.Text(fixture.Get("HomeTeam.Name"));
                    string fa = SeasonDataBuilder.Text(fixture.Get("AwayTeam.Name"));
                    string fd = SeasonDataBuilder.Date(fixture.Get("FixtureDate"))?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
                    if ((fh != null && fh != home) || (fa != null && fa != away) || (fd != null && fd != date) ||
                        (Off(bound) && (fh == null || fa == null || fd == null)))
                    { Wait("bound fixture does not match", log, 5); return; }
                }
                if (date == null || home == null || away == null || date + "|" + home + "|" + away != _key ||
                    (club != home && club != away) || (Confirming && _readyClub != club))
                { Wait("LastFixture or club not ready", log, 5); return; }
                if (!_ready)
                {
                    _readyClub = club;
                    _ready = ++_clearSamples >= 2;
                    _next = DateTime.UtcNow.AddMilliseconds(_ready ? 0 : 250);
                    return;
                }

                long decodeStart = Stopwatch.GetTimestamp();
                var map = new PassMapData { Key = _key, MineHome = club == home, Home = Side(team, "Home"), Away = Side(team, "Away") };
                var us = map.Us;
                if (us.Players.Length != 11) {
                    Wait("our pass map incomplete (" + us.Players.Length + "/11)", log, 10);
                    return;
                }
                int links = us.Players.Sum(p => p.Links.Length);
                double ms = (Stopwatch.GetTimestamp() - _start) * 1000d / Stopwatch.Frequency;
                double decode = (Stopwatch.GetTimestamp() - decodeStart) * 1000d / Stopwatch.Frequency;
                EndSlice();
                double peak = _peakSlice * 1000d / Stopwatch.Frequency;
                _data = map; _done = true;
                try { log?.Invoke(FormattableString.Invariant($"[passmap] read home {map.Home.Players.Length} / away {map.Away.Players.Length}, links {links}, tries {_tries}, peak frame {peak:0.00} ms, decode {decode:0.00} ms, elapsed {ms:0.0} ms")); } catch (Exception) { }
            }
            catch (Exception e) { Fail(e.GetType().Name, log); }
        }

        // Horizontal pitch, as in the existing match analysis. FM +Y is forward, +X is the team's right.
        private static PassMapPoint? Point(GameRecord r, string prefix, double len, double wid)
        {
            int? no = SeasonDataBuilder.Int(r.Get(prefix + "SquadNumber"));
            string name = SeasonDataBuilder.Text(r.Get(prefix + "Player.Name"));
            if (!(no > 0) || name == null ||
                SeasonDataBuilder.Number(r.Get(prefix + "AveragePosition.XaxisData")) is not double x ||
                SeasonDataBuilder.Number(r.Get(prefix + "AveragePosition.YaxisData")) is not double y) return null;
            return new PassMapPoint(no.Value, name, (float)Math.Clamp(.5 + y / len, 0, 1), (float)Math.Clamp(.5 + x / wid, 0, 1));
        }

        private static PassMapSide Side(GameRecord team, string side)
        {
            string pm = "LastFixture." + side + "PassMap", am = "LastFixture." + side + "AveragePositionMap:";
            double Size(string key, double fallback) => SeasonDataBuilder.Number(team.Get(pm + ".TeamMatchVisualisationData." + key)) is double n && n > 0 ? n : fallback;
            double len = Size("PitchLength", 105), wid = Size("PitchWidth", 68);
            int? Count(string s) => SeasonDataBuilder.Int(s) is int n && n >= 0 ? n : null;
            int? Third(string part) => Count(team.Get(pm + ".PassCompletionData." + part + "ThirdPassesCompleted"));
            PassMapPoint[] View(string key)
            {
                var points = new List<PassMapPoint>(11);
                foreach (var r in team.Items(am + key).Take(11))
                    if (Point(r, "", len, wid) is { } pt) points.Add(pt);
                return points.ToArray();
            }

            const string prefix = "PlayerMatchData.";
            var names = new Dictionary<string, int>(StringComparer.Ordinal);
            var rows = new Dictionary<int, GameRecord>();
            var players = new List<PassMapPlayer>(11);
            void Index(string s, int no)
            {
                if (!string.IsNullOrEmpty(s)) names[s] = names.TryGetValue(s, out int old) && old != no ? 0 : no;
            }
            foreach (var r in team.Items(pm + ":Subject").Take(11))
            {
                if (Point(r, prefix, len, wid) is not { } pt || !rows.TryAdd(pt.No, r)) continue;
                Index(r.Get(prefix + "Player.Name"), pt.No); Index(pt.Name, pt.No);
                int? pct = Count(r.Get("PassCompletionPercentage")?.Trim().TrimEnd('%'));
                players.Add(new PassMapPlayer { No = pt.No, Name = pt.Name, X = pt.X, Y = pt.Y,
                    Percent = pct <= 100 ? pct : null, TotalPassCombinations = Count(r.Get("TotalPassCombinations")) });
            }
            // Resolve forward references after all shirts are known. Prefer the exact FM link,
            // then a unique visible name. Zero is a real weight, not a pass count.
            foreach (var p in players)
            {
                var links = new List<PassMapLink>();
                foreach (var c in rows[p.No].Items("PassCombinations").Take(11))
                {
                    string raw = c.Get("Player.Name");
                    if (raw == null || (!names.TryGetValue(raw, out int no) &&
                        !names.TryGetValue(SeasonDataBuilder.Text(raw) ?? "", out no))) continue;
                    if (no <= 0 || no == p.No || SeasonDataBuilder.Number(c.Get("PassMapSize")) is not double w || w < 0 || w > 1) continue;
                    links.Add(new PassMapLink(no, (float)w));
                }
                p.Links = links.ToArray();
            }
            return new PassMapSide { Players = players.ToArray(), Combined = View("CombinedPlayerData"),
                InPossession = View("InPossessionPlayerData"), OutOfPossession = View("OutOfPossessionPlayerData"),
                Thirds = new[] { Third("Defensive"), Third("Middle"), Third("Final") } };
        }
    }
}
