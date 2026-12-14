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
        private static string _key;
        private static int _tries;
        private static DateTime _waitLogAt;
        private static bool _ready, _done, _inFlight;
        private static DateTime _next, _keyAt;
        private static bool _stale;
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

        internal static bool Due(DateTime now)
        {
            // ft-passmap-v3 (PC ce9451ef: 'live True … tries 0' 70 s after 계속): FM keeps sending the finished match, so LiveNow stays
            // true on its FT screens. PassMapKey is null while any unfinished match is live, so it alone is the gate.
            if (!Enabled || _inFlight || LiveMatch.PassMapKey is not { } key) return false;
            // ft-passmap-v2 (PC be322ae9: no '[passmap]' line at all): FM keeps the match 'live' on its FT screen, often past the
            // 75 s FT window, so the read never started. Now: 20 min from the first moment the match is no longer live.
            if (_key != key) {
                _key = key; _tries = 0; _ready = _done = _stale = false; _data = null; _keyAt = now;
            }
            if (_done || now < _next) return false;
            if ((now - _keyAt).TotalMinutes > 20) { if (!_stale) { _stale = true; _done = true; } return false; } // no polling a stale fixture
            _next = now.AddSeconds(1); // avoid per-frame binding peeks while the game is busy
            return true;
        }

        internal static Spec Begin(DateTime now)
        {
            _inFlight = true;
            if (!_ready) { ++_tries; _next = now.AddSeconds(10); return SeasonSpec.BuildPassMapKey(); }
            _start = Stopwatch.GetTimestamp();
            return SeasonSpec.BuildPassMap();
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
                if (!Current) { Fail("fixture or switch changed", log); return; }
                var team = raw?.Items("Us").FirstOrDefault();
                string home = SeasonDataBuilder.Text(team?.Get("LastFixture.HomeTeam.Name"));
                string away = SeasonDataBuilder.Text(team?.Get("LastFixture.AwayTeam.Name"));
                string date = SeasonDataBuilder.Date(team?.Get("LastFixture.FixtureDate"))?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
                if (date == null || home == null || away == null || date + "|" + home + "|" + away != _key ||
                    SeasonDataBuilder.Bool(team.Get("LastFixture.IsLiveMatch")) ||
                    SeasonDataBuilder.Bool(raw.Get("IsDuringMatch")) || SeasonDataBuilder.Bool(raw.Get("IsViewingMatch")))
                {
                    // ft-passmap-v4 (Fable FIX-2): FM still on its match screens is a wait, not a try (the 20 min window ends it).
                    bool onMatch = SeasonDataBuilder.Bool(raw.Get("IsDuringMatch")) || SeasonDataBuilder.Bool(raw.Get("IsViewingMatch"));
                    if (onMatch && !_ready && _tries > 0) {
                        _tries--;
                        // Fable R-1: the wait on FM's match screens was silent
                        var nowW = DateTime.UtcNow;
                        if (nowW >= _waitLogAt) { _waitLogAt = nowW.AddSeconds(30); try { log?.Invoke("[passmap] wait: FM on match screens (during " + SeasonDataBuilder.Bool(raw.Get("IsDuringMatch")) + " viewing " + SeasonDataBuilder.Bool(raw.Get("IsViewingMatch")) + ")"); } catch (Exception) { } }
                        return;
                    }
                    if (_ready || _tries >= 6) Fail("LastFixture not ready or changed", log);
                    return;
                }
                if (!_ready) { _ready = true; _next = default; return; }

                string club = SeasonDataBuilder.Text(team.Get("Name"));
                if (club != home && club != away) { Fail("team mismatch", log); return; }
                var map = new PassMapData { Key = _key, MineHome = club == home, Home = Side(team, "Home"), Away = Side(team, "Away") };
                var us = map.Us;
                if (us.Players.Length != 11) { Fail("our pass map incomplete (" + us.Players.Length + "/11)", log); return; }
                int links = us.Players.Sum(p => p.Links.Length);
                double ms = (Stopwatch.GetTimestamp() - _start) * 1000d / Stopwatch.Frequency;
                var summary = FormattableString.Invariant($"[passmap] read home {map.Home.Players.Length} / away {map.Away.Players.Length}, inPoss {us.InPossession.Length}, outPoss {us.OutOfPossession.Length}, links {links}, x range {us.Players.Min(p => p.X):0.000}..{us.Players.Max(p => p.X):0.000}, y range {us.Players.Min(p => p.Y):0.000}..{us.Players.Max(p => p.Y):0.000}, ms {ms:0.0}");
                var sample = "[passmap] us " + string.Join(" | ", us.Players.Take(3).Select(p =>
                    FormattableString.Invariant($"#{p.No} x {p.X:0.000} y {p.Y:0.000} links {p.Links.Length}")));
                _data = map; _done = true;
                try { log?.Invoke(summary); log?.Invoke(sample); } catch (Exception) { }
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
