using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace SeasonReview
{
    /// <summary>
    /// gclip-v1 (6.2 골 2D 다시 보기, jacob 12-11): the last seconds before each goal, as FM's own 2D match picture had them.
    /// While our match is live and FM plays it (the picture moves), the players' and ball's places are kept four times a
    /// second for the last 12 seconds (a small ring of short strings; nothing while the picture stands still). When the
    /// score went up (the match tick sees it first) and then the ball is in a goal mouth on the 2D picture, the ring is
    /// copied as one clip (~9 KB). The page fetches clips from /api/pitch/clips and keeps them; this only holds the
    /// current match's clips in memory. Read only: nothing in the game is changed. Never throws.
    /// </summary>
    internal static class GoalClip
    {
        /// <summary>The page's switch (설정 › 경기 중 › 골 2D 다시 보기): off = nothing read at all. Starts off: the page turns it
        /// on (on=1) while it follows our live match, so nothing is sampled when 야고비 is closed or the switch is off.</summary>
        public static volatile bool On;
        private const int Ring = 48, StepMs = 250, KeepClips = 24;
        private static readonly object Gate = new object();
        private static readonly string[] Frames = new string[Ring];
        private static readonly long[] Times = new long[Ring];
        private static int _n;
        private static long _clipId;
        private static readonly List<string> Clips = new List<string>();
        private static readonly List<long> ClipIds = new List<long>();
        private static readonly List<(char Side, int Goals)> ClipGoals = new List<(char, int)>();   // beside Clips: whose goal and their goals after it
        private static readonly List<string> Pal = new List<string>();
        private static FM.Match.Simulation.Match2DSimulation _sim;
        private static DateTime _lastAsk = DateTime.MinValue;
        private static DateTime _next = DateTime.MinValue, _nextFind = DateTime.MinValue, _quietUntil = DateTime.MinValue, _cutAt = DateTime.MaxValue;
        private static int _misses, _fails, _hs = -1, _as = -1;
        private static string _match, _run, _runJson, _note = "아직 안 읽음";
        private static double _lastSig = double.NaN;
        private static bool _inMouth;
        // The ball can be in the net before the score has risen here (PC 12-27: Bird, 33'; the picture came 19 s later, from the replay).
        private const double Late = 1.2;
        private static DateTime _missedAt = DateTime.MinValue; private static int _missedFrame; private static string _missedSeen; private static bool _missedRight;
        private static bool _rev;
        private struct Pending { public DateTime At; public char Side; public string Hs, As, Min; }
        private static readonly List<Pending> Waiting = new List<Pending>();
        private static Pending _cut;
        private static string _photo;   // goal-photo-v1: the picture of the goal being cut
        private static int _mouthFrame = -1;
        private static readonly StringBuilder Buf = new StringBuilder(256);
        private static readonly System.Diagnostics.Stopwatch Clock = System.Diagnostics.Stopwatch.StartNew();
        private const string B36 = "0123456789abcdefghijklmnopqrstuvwxyz";

        /// <summary>Called every frame while our match is live (the behaviour's match block).</summary>
        public static void Tick()
        {
            try
            {
                GoalShot.Tick();
                GoalFilm.Tick();
                MatchEye.Tick();
                if (!On) { if (_sim != null) _sim = null; return; }
                var now = DateTime.UtcNow;
                // Watchdog (Fable 12-11): the page asks every 8 s while it follows our match. 야고비 closed or frozen → stop reading after 30 s.
                if ((now - _lastAsk).TotalSeconds > 30) { On = false; _sim = null; _note = "야고비가 안 물어봐서 멈춤"; return; }
                Score(now);
                if (_cutAt <= now) Cut();
                if (now < _next || now < _quietUntil) return;
                _next = now.AddMilliseconds(StepMs);
                if (_sim == null || _sim.WasCollected || !Alive())
                {
                    _sim = null;
                    if (now < _nextFind) return;
                    // The scene search is the costly step: after misses wait longer (2 → 16 s), as PitchFeed does.
                    _nextFind = now.AddSeconds(Math.Min(16, 2 << Math.Min(3, _misses)));
                    _sim = UnityEngine.Object.FindObjectOfType<FM.Match.Simulation.Match2DSimulation>();
                    if (_sim == null) { _misses++; _note = "경기 2D 데이터 없음"; return; }
                    _misses = 0;
                }
                Sample(now);
                _fails = 0;
            }
            catch (Exception e)
            {
                _sim = null;
                _note = "읽기 실패: " + e.GetType().Name;
                if (++_fails >= 5) { _quietUntil = DateTime.UtcNow.AddSeconds(20); _fails = 0; }
                if (_fails == 1) Plugin.L.LogWarning("Yagobi goal clip read failed: " + e.Message);
            }
        }

        private static bool Alive() { try { return _sim != null && !_sim.WasCollected && _sim.isActiveAndEnabled; } catch (Exception) { return false; } }

        private static int Goals(string v) => int.TryParse(v, NumberStyles.Integer, CultureInfo.InvariantCulture, out var n) ? n : -1;

        // The score as the match tick last saw it: a rise is a goal FM will show soon (the tick runs ahead of the playback).
        private static void Score(DateTime now)
        {
            var s = LiveMatch.ClipNow;
            if (s == null) return;
            var (key, run, start, hs, @as, min) = s.Value;
            int h = Goals(hs), a = Goals(@as);
            if (key != _match || run != _run)
            {
                _hs = h; _as = a; Waiting.Clear(); _cutAt = DateTime.MaxValue;
                _lastSig = double.NaN; _inMouth = false; _mouthFrame = -1;
                _sim = null; _nextFind = DateTime.MinValue; _misses = 0;
                _downAt[0] = _downAt[1] = DateTime.MaxValue; GoneIds.Clear(); _missedAt = DateTime.MinValue;
                GoalPhotos.NewMatch();
                lock (Gate)
                {
                    _match = key; _run = run;
                    _runJson = ",\"gcRun\":\"" + run + "\",\"gcStart\":" + start.ToString(CultureInfo.InvariantCulture)
                        + ",\"gcFirst\":" + (_clipId + 1).ToString(CultureInfo.InvariantCulture);
                    Clips.Clear(); ClipIds.Clear(); ClipGoals.Clear(); _n = 0; Pal.Clear(); PalKeys.Clear();
                    ShotTrack.Reset();
                    ShotTrack.Space.Reset();
                }
                return;
            }
            if (h > _hs && _hs >= 0) QueueGoal(new Pending { At = now, Side = 'h', Hs = hs, As = @as, Min = min });
            if (a > _as && _as >= 0) QueueGoal(new Pending { At = now, Side = 'a', Hs = hs, As = @as, Min = min });
            Fall(0, _hs, h, now); Fall(1, _as, a, now);
            if (h >= 0) _hs = h; if (a >= 0) _as = a;
            if (_downAt[0] <= now) CallOff('h', _hs);
            if (_downAt[1] <= now) CallOff('a', _as);
            Waiting.RemoveAll(p => (now - p.At).TotalSeconds > 120);   // not shown in the highlights: no clip
        }

        // goal-photo-v2 (PC 12-27, 80': our goal was called off, its place in the queue stayed, and the opponents' next goal was photographed as
        // ours for the front page). FM takes the point back within seconds. Three seconds at the lower score = called off, not one odd reading.
        private static readonly DateTime[] _downAt = { DateTime.MaxValue, DateTime.MaxValue };
        private static readonly List<long> GoneIds = new List<long>();
        private static void Fall(int side, int before, int after, DateTime now)
        {
            if (after < 0 || after == before) return;
            _downAt[side] = after < before ? now.AddSeconds(3) : DateTime.MaxValue;
        }
        private static int Ours(Pending p) => Goals(p.Side == 'h' ? p.Hs : p.As);
        private static void CallOff(char side, int left)
        {
            _downAt[side == 'h' ? 0 : 1] = DateTime.MaxValue;
            Waiting.RemoveAll(p => p.Side == side && Ours(p) > left);
            if (_cutAt != DateTime.MaxValue && _cut.Side == side && Ours(_cut) > left) { _cutAt = DateTime.MaxValue; _photo = null; }
            lock (Gate)
                for (int i = Clips.Count - 1; i >= 0; i--)
                    if (ClipGoals[i].Side == side && ClipGoals[i].Goals > left) { GoneIds.Add(ClipIds[i]); Clips.RemoveAt(i); ClipIds.RemoveAt(i); ClipGoals.RemoveAt(i); }
            ShotTrack.CallOff(side, left);
            if (LiveMatch.MatchNow is { } on && on.mineHome == (side == 'h')) GoalPhotos.CallOff(left);
        }

        private static void QueueGoal(Pending goal)
        {
            Waiting.RemoveAll(p => p.Side == goal.Side && Ours(p) >= Ours(goal));   // an odd reading went down and up again: one goal, one place
            Waiting.Add(goal);
            ShotTrack.Rise(goal);
        }

        private static void Sample(DateTime now)
        {
            var data = _sim.m_data;
            var players = data?.Players; var ball = data?.Ball;
            if (players == null || players.Count == 0 || ball == null) { _note = "선수 데이터 비어 있음"; return; }
            try { _rev = _sim.IsReverse(); } catch (Exception) { }
            var bp = ball.Position;
            double sig = Math.Round(bp.x, 3) * 7 + Math.Round(bp.y, 3) * 13;
            var sb = Buf.Clear();
            Q(sb, bp.x); Q(sb, bp.y);
            for (int i = 0; i < players.Count; i++)
            {
                var p = players[i];
                if (p == null || p.IsSubstitute) continue;
                var pos = p.Position;
                sb.Append(B36[Kit(p.PrimaryColour, p.TextColour) % 36]);
                int sh = Math.Max(0, Math.Min(1295, p.ShirtNumber));
                sb.Append(B36[sh / 36]).Append(B36[sh % 36]);
                Q(sb, pos.x); Q(sb, pos.y);
                sig = sig * 31 + Math.Round(pos.x, 3);
            }
            if (sig.Equals(_lastSig)) return;   // the picture stands still (paused, between highlights): keep the ring as it is
            _lastSig = sig;
            _note = "ok";
            string frame = sb.ToString();
            GoalShot.Look();
            if (GoalFilm.On) GoalFilm.Near(OurEnd(frame, bp.x > 0.5f, bp.x < 0.33f || bp.x > 0.67f));
            lock (Gate) { int k = _n++ % Ring; Frames[k] = frame; Times[k] = Clock.ElapsedMilliseconds; }
            try { ShotTrack.Sample(frame, now, _rev, LiveMatch.MatchNow); }
            catch (Exception) { ShotTrack.Break(); }
            // A goal: the ball in a goal mouth (2D places run 0..1, x along the pitch). Cut 1.5 s later so the net shows.
            bool mouth = (bp.x <= 0.012 || bp.x >= 0.988) && bp.y >= 0.40 && bp.y <= 0.60;
            int next = mouth && !_inMouth && _cutAt == DateTime.MaxValue ? Next(frame, bp.x > 0.5f) : -1;
            int into = _n - 1;
            if (next >= 0) _missedAt = DateTime.MinValue;
            else if (mouth && !_inMouth && _cutAt == DateTime.MaxValue) { _missedAt = now; _missedFrame = into; _missedSeen = frame; _missedRight = bp.x > 0.5f; }
            else if (_cutAt == DateTime.MaxValue && Waiting.Count > 0 && (now - _missedAt).TotalSeconds <= Late)
            {
                next = Next(_missedSeen, _missedRight);
                if (next >= 0 && Waiting[next].At < _missedAt) next = -1;   // that goal was waiting already and was not this one
                if (next >= 0) { into = _missedFrame; _missedAt = DateTime.MinValue; }
            }
            if (next >= 0)
            {
                _cut = Waiting[next]; Waiting.RemoveAt(next);
                _mouthFrame = into;
                _photo = LiveMatch.MatchNow is { } on && on.mineHome == (_cut.Side == 'h') ? GoalShot.Take(_match, _run, _cut.Side, _cut.Hs, _cut.As, _cut.Min) : null;
                GoalFilm.Goal(_photo);
                _cutAt = now.AddMilliseconds(1500);
            }
            _inMouth = mouth;
        }

        // goal-film-v1: is this the end we attack? Not known = only near a goal (PC 12-28: a whole half was filmed).
        private static bool OurEnd(string frame, bool right, bool near)
        {
            if (LiveMatch.MatchNow is not { } on) return near;
            char side = '\0';
            try { side = ShotTrack.Attacks(frame, on, right); } catch (Exception) { }
            return side == '\0' ? near : side == (on.mineHome ? 'h' : 'a');
        }

        // The first goal waiting whose point still stands and whose side attacks the end the ball is in now; the end is asked of the players' places.
        private static int Next(string frame, bool right)
        {
            if (Waiting.Count == 0) return -1;
            char side = '\0';
            try { side = ShotTrack.Attacks(frame, LiveMatch.MatchNow, right); } catch (Exception) { }   // not known = as before
            return Waiting.FindIndex(p => Ours(p) <= (p.Side == 'h' ? _hs : _as) && (side == '\0' || side == p.Side));
        }

        private static void Cut()
        {
            _cutAt = DateTime.MaxValue;
            var sb = new StringBuilder(10000);
            lock (Gate)
            {
                int count = Math.Min(_n, Ring);
                if (count < 12) return;
                long id = ++_clipId;
                sb.Append("{\"id\":").Append(id.ToString(CultureInfo.InvariantCulture)).Append(_runJson);
                int goalFrame = _mouthFrame - (_n - count);
                // one-play-v1: before the clip FM may have run the match fast, without a pause in the picture. What lies before the last jump of the ball is another moment.
                for (int j = Math.Min(goalFrame, count - 12); j > 0; j--)
                    if (Jump(Frames[(_n - count + j - 1) % Ring], Frames[(_n - count + j) % Ring])) { count -= j; goalFrame -= j; break; }
                if (goalFrame >= 0 && goalFrame < count)
                    sb.Append(",\"goalFrame\":").Append(goalFrame.ToString(CultureInfo.InvariantCulture));
                if (_photo != null) sb.Append(",\"pho\":\"").Append(_photo).Append('"');
                sb.Append(",\"m\":\"").Append(Esc(_match)).Append("\",\"side\":\"").Append(_cut.Side)
                  .Append("\",\"hs\":\"").Append(Esc(_cut.Hs)).Append("\",\"as\":\"").Append(Esc(_cut.As))
                  .Append("\",\"min\":\"").Append(Esc(_cut.Min)).Append("\",\"rev\":").Append(_rev ? '1' : '0')
                  .Append(",\"step\":").Append(StepMs).Append(",\"pal\":[");
                for (int i = 0; i < Pal.Count; i++) { if (i > 0) sb.Append(','); sb.Append('"').Append(Pal[i]).Append('"'); }
                sb.Append("],\"f\":[");
                long t0 = Times[(_n - count) % Ring];
                for (int j = 0; j < count; j++)
                {
                    int k = (_n - count + j) % Ring;
                    if (j > 0) sb.Append(',');
                    sb.Append("[").Append((Times[k] - t0).ToString(CultureInfo.InvariantCulture)).Append(",\"").Append(Frames[k]).Append("\"]");
                }
                sb.Append("]}");
                Clips.Add(sb.ToString()); ClipIds.Add(id); ClipGoals.Add((_cut.Side, Ours(_cut)));
                while (Clips.Count > KeepClips) { Clips.RemoveAt(0); ClipIds.RemoveAt(0); ClipGoals.RemoveAt(0); }
            }
            Plugin.L.LogInfo("Yagobi goal clip #" + _clipId + " kept (" + sb.Length + " chars).");
        }

        // More than 16 m between two frames, as ShotTrack has it: no ball goes that far in a quarter of a second.
        private static bool Jump(string a, string b)
        {
            static int At(string f, int i) => 36 * B36.IndexOf(f[i]) + B36.IndexOf(f[i + 1]);
            double x = (At(b, 0) - At(a, 0)) * .105, y = (At(b, 2) - At(a, 2)) * .068;
            return x * x + y * y > 256;
        }

        /// <summary>/api/pitch/clips?since=N&amp;on=0|1 — the clips after id N of the match on now.</summary>
        public static string Json(string query)
        {
            _lastAsk = DateTime.UtcNow;
            long since = 0;
            int spSince = 0;
            bool wantSpace = false, setSpace = false;
            (int max, ShotTrack.Space.Scene[] rows) space = default;
            if (!string.IsNullOrEmpty(query))
                foreach (var part in query.Split('&'))
                {
                    if (part.StartsWith("since=", StringComparison.Ordinal)) long.TryParse(part.Substring(6), NumberStyles.None, CultureInfo.InvariantCulture, out since);
                    else if (part == "on=0") On = false; else if (part == "on=1") On = true;
                    else if (part == "pho=1") GoalShot.On = true; else if (part == "pho=0") GoalShot.On = false;
                    else if (part.StartsWith("film=")) GoalFilm.On = GoalFilm.Offered && part == "film=1";
                    else if (part == "sp=1") setSpace = wantSpace = true;
                    else if (part == "sp=0") setSpace = true;
                    else if (part.StartsWith("spsince=", StringComparison.Ordinal))
                        int.TryParse(part.AsSpan(8), NumberStyles.None, CultureInfo.InvariantCulture, out spSince);
                }
            // A status read by an older client does not change the explicit setting.
            if (setSpace || !On) ShotTrack.Space.Switch(wantSpace && On);
            var sb = new StringBuilder(1024);
            sb.Append("{\"on\":").Append(On ? "true" : "false").Append(",\"note\":\"").Append(Esc(_note)).Append("\",\"wait\":").Append(Waiting.Count.ToString(CultureInfo.InvariantCulture));
            lock (Gate)
            {
                if (_runJson != null) sb.Append(_runJson).Append(",\"m\":\"").Append(Esc(_match)).Append('"');
                if (GoneIds.Count > 0) sb.Append(",\"gone\":[").Append(string.Join(",", GoneIds)).Append(']');
                if (wantSpace) space = ShotTrack.Space.Snapshot(spSince, _lastAsk);
                sb.Append(",\"max\":").Append(_clipId.ToString(CultureInfo.InvariantCulture)).Append(",\"clips\":[");
                bool first = true;
                for (int i = 0; i < Clips.Count; i++)
                {
                    if (ClipIds[i] <= since) continue;
                    if (!first) sb.Append(',');
                    sb.Append(Clips[i]); first = false;
                }
            }
            if (wantSpace) ShotTrack.Space.Append(sb, space);
            return sb.Append("]}").ToString();
        }

        // This endpoint cannot start sampling or prolong the clip watchdog. Take only an
        // immutable snapshot of the managed candidates and their play id on the HTTP thread.
        internal static string ShotsJson()
        {
            try { return ShotTrack.Json(); }
            catch (Exception) { return "{\"shotList\":[],\"confidence\":[]}"; }
        }

        /// <summary>cast-tale-v1: the shots of one man that were seen today, oldest first, as his side attacks to the right. no 0 = whoever of that side had the newest one. The newest has to be
        /// from least to most ms ago. Null = none, or nobody asks for the clips (the page's switch is off).</summary>
        internal static CastPlay.Tries Tried(bool home, int no, int least, int most) { try { return ShotTrack.Of(home ? 'h' : 'a', no, least, most); } catch (Exception) { return null; } }

        // shotmap-v1. Read the same packed string as the clip player. No new simulation
        // fields or per-frame collections. Work in metres; undo a leftward attack on output.
        private static class ShotTrack
        {
            private const double Length = 105, Width = 68, Post = 3.66;
            // space-v1. This collector has no simulation reference. Its only inputs are the
            // packed pictures already in the ring and the match detail already on the tick.
            public static class Space
            {
                private const int Limit = 96;
                private static readonly object Sync = new object();
                private static Scene[] Saved;
                private static Scene _best;
                private static Lanes _lanes;
                private static string _before;
                private static DateTime _at;
                private static int _count, _stopped;
                private static bool _rev, _failed, _dead, _seenRev;
                private static double _seenX, _seenY;
                private static DateTime _seen;
                public static volatile bool Enabled;

                public struct Lanes
                {
                    public int A, B, C, D, E;
                    public void Count(double y)
                    {
                        switch ((int)(y * 5 / Width))
                        {
                            case 0: ++A; break;
                            case 1: ++B; break;
                            case 2: ++C; break;
                            case 3: ++D; break;
                            default: ++E; break;
                        }
                    }
                }

                public struct Scene
                {
                    public int Id, H, A, Sec, Min, Kit, Def, G, Dg, No, Dt;
                    public bool Right;
                    public char Side;
                    public double Distance2;
                    public string Frame, Previous;
                    public Lanes Counts;
                }

                public static void Reset()
                {
                    lock (Sync)
                    {
                        if (_count != 0) Array.Clear(Saved, 0, _count);
                        _count = 0;
                        _failed = false;
                        Clear();
                    }
                }

                private static void Clear()
                {
                    _best = default;
                    _lanes = default;
                    _before = null;
                    _stopped = 0;
                }

                public static void Switch(bool enable)
                {
                    lock (Sync)
                    {
                        if (enable) Saved ??= new Scene[Limit]; // allocate once on the HTTP thread
                        Enabled = enable;
                        if (!enable) Clear();
                    }
                }

                // A replay flag may arrive late. Compare identities, even if the picture
                // was turned around or the order of the shirts changed in the replay.
                private static bool Repeat(in Scene s, in Scene old)
                {
                    if (s.Side != old.Side) return false;
                    int late = Math.Abs(s.Sec - old.Sec);
                    // The score rises between a goal and its replay, so another score alone
                    // does not make it another scene. After our goal the others kick off:
                    // what the same side "attacks" with in the next half minute is the replay.
                    int mine = s.Side == 'h' ? s.H - old.H : s.A - old.A, theirs = s.Side == 'h' ? s.A - old.A : s.H - old.H;
                    if (theirs != 0 || mine < 0 || mine > 1 || late > 30) return false;
                    if (mine == 1) return true;
                    if (late > 6) return false;
                    string f = s.Frame, p = old.Frame;
                    bool flip = s.Right != old.Right;
                    double Delta(int i, int j) =>
                        Sq(X(f, i) - (flip ? Length - X(p, j) : X(p, j))) +
                        Sq(Y(f, i + 2) - (flip ? Width - Y(p, j + 2) : Y(p, j + 2)));
                    if (Delta(0, 0) > 36) return false; // the replay is sampled at other moments: a fast ball moves 5 m between two pictures
                    int same = 0;
                    for (int i = 4; i + 7 <= f.Length; i += 7)
                        for (int j = 4; j + 7 <= p.Length; j += 7)
                            if (f[i] == p[j] && f[i + 1] == p[j + 1] && f[i + 2] == p[j + 2] && Delta(i + 3, j + 3) <= 9)
                            { ++same; break; }
                    return same * 4 >= (f.Length - 4) / 7 * 3;
                }

                private static void Finish()
                {
                    if (_best.Frame != null && _count < Limit)
                    {
                        int i = 0;
                        while (i < _count && !Repeat(_best, Saved[i])) ++i;
                        if (i == _count)
                        {
                            _best.Id = _count + 1;
                            _best.Counts = _lanes;
                            Saved[_count++] = _best;
                        }
                    }
                    Clear();
                }

                public static void Sample(string f, DateTime now, bool reverse, LiveMatch.Detail m)
                {
                    if (!Enabled || _failed || _count >= Limit) return;
                    lock (Sync)
                    {
                        try
                        {
                            if (Enabled) Observe(f, now, reverse, m);
                        }
                        catch (Exception) { _failed = true; Clear(); }
                    }
                }

                private static void Observe(string f, DateTime now, bool reverse, LiveMatch.Detail m)
                {
                    if (m == null || m.gcRun == null || m.gcRun != _run || m.done || m.replay == "True" ||
                        m.playing == "False" || m.commentary == "True" || m.highlight == "False" || m.overview == "True" ||
                        m.period == "HalfTime" || m.period == "FullTime" ||
                        m.period?.IndexOf("Shoot", StringComparison.OrdinalIgnoreCase) >= 0 ||
                        m.period?.IndexOf("Penalties", StringComparison.OrdinalIgnoreCase) >= 0 ||
                        f.Length < 4 + 7 * 14 || f.Length > 4 + 7 * 22 || (f.Length - 4) % 7 != 0)
                    { Finish(); return; }
                    double x = X(f, 0), y = Y(f, 2);
                    // After a goal the scorers run to a corner and stand deeper than the men who
                    // let it in, which reads as an attack the other way. Nothing counts until the
                    // picture is cut, or the ball is back on the centre spot.
                    if (reverse != _seenRev || (now - _seen).TotalMilliseconds > 700 || now < _seen ||
                        Sq(x - _seenX) + Sq(y - _seenY) > 256 || Sq(x - Length / 2) + Sq(y - Width / 2) < 1) _dead = false;
                    _seen = now; _seenX = x; _seenY = y; _seenRev = reverse;
                    if ((x <= 0 || x >= Length) && y > Width / 2 - 3.9 && y < Width / 2 + 3.9 || Huddle(f, x, y)) _dead = true;
                    if (_dead || x <= 0 || x >= Length || y < 0 || y > Width)
                    { Finish(); return; }
                    int sec = LiveMatch.ClockSeconds(m.matchClock);
                    if (sec < 0 || _hs < 0 || _as < 0) { Finish(); return; }
                    bool right = x >= Length / 2;
                    if (_before != null)
                    {
                        double step = Sq(X(_before, 0) - x) + Sq(Y(_before, 2) - y);
                        if (reverse != _rev || now <= _at || (now - _at).TotalMilliseconds > 700 || step > 256)
                            Finish();
                        else if (step < Sq(.20))
                        {
                            if (++_stopped >= 3)
                            {
                                Finish();
                                _stopped = 3;
                                _before = f; _at = now;
                                return;
                            }
                        }
                        else _stopped = 0;
                    }
                    // A short pass back across the boundary does not start a new attack.
                    if (_count >= Limit || _before == null && x > Length / 3 && x < 2 * Length / 3) return;
                    char side = Attacks(f, m, right);
                    if (side == '\0') { Finish(); return; }
                    if (_best.Frame != null && _best.Side != side) Finish();
                    var s = new Scene { Frame = f, Side = side, Right = right, Sec = sec, Min = Minute(m.matchClock),
                        H = _hs, A = _as, Previous = _before, Dt = _before == null ? 0 : (int)(now - _at).TotalMilliseconds };
                    _before = f; _at = now; _rev = reverse;
                    int control = Find(ref s, m, x, y);
                    if (control < 0) { Finish(); return; }
                    // Count the ball in flight between touches as well. An unclaimed
                    // picture cannot become the representative of an attack.
                    _lanes.Count(right ? y : Width - y);
                    if (control > 0 && s.No > 0 && s.Distance2 > _best.Distance2) _best = s;
                }

                // Four men of one side together by a corner flag with the ball elsewhere: a celebration.
                private static bool Huddle(string f, double bx, double by)
                {
                    Span<int> n = stackalloc int[144];
                    n.Clear();
                    for (int i = 4; i + 7 <= f.Length; i += 7)
                    {
                        double x = X(f, i + 3), y = Y(f, i + 5);
                        bool far = x > Length - 9, high = y > Width - 13;
                        if ((far || x < 9) && (high || y < 13) && Sq(bx - (far ? Length : 0)) + Sq(by - (high ? Width : 0)) > 400 && ++n[Digit(f[i]) * 4 + (far ? 2 : 0) + (high ? 1 : 0)] >= 4) return true;
                    }
                    return false;
                }

                private static int Keeper(List<LiveMatch.Man> men)
                {
                    int no = 0;
                    if (men != null)
                        foreach (var p in men)
                            if (p.no > 0 && p.off == null && p.gone != true && !p.red &&
                                p.x != null && p.x.TryGetValue("Position", out var mask) && ((int)mask & 1) != 0)
                            {
                                if (no != 0) return -1;
                                no = p.no.Value;
                            }
                    return no;
                }

                // Same two main strips and same depth ordering as Attacks. When a
                // keeper shares a strip we require his actual match position. A
                // shirt number such as 1, or just being deepest, is not a position.
                private static bool Strips(ref Scene s, LiveMatch.Detail m)
                {
                    string f = s.Frame;
                    Span<int> n = stackalloc int[36];
                    Span<double> sum = stackalloc double[36];
                    n.Clear(); sum.Clear();
                    for (int i = 4; i + 7 <= f.Length; i += 7)
                    {
                        int k = Digit(f[i]);
                        ++n[k]; sum[k] += X(f, i + 3);
                    }
                    int a = -1, b = -1;
                    for (int k = 0; k < n.Length; ++k)
                        if (n[k] >= 5)
                        {
                            if (n[k] > 11 || b >= 0) return false;
                            if (a < 0) a = k; else b = k;
                        }
                    if (b < 0) return false;
                    if (sum[a] / n[a] > sum[b] / n[b] == s.Right) (a, b) = (b, a);
                    s.Kit = a; s.Def = b;
                    int ag = Keeper(s.Side == 'h' ? m.hMen : m.aMen);
                    int dg = Keeper(s.Side == 'h' ? m.aMen : m.hMen);
                    if (ag < 0 || dg < 0) return false;
                    for (int i = 4; i + 7 <= f.Length; i += 7)
                    {
                        int k = Digit(f[i]), no = Pair(f, i + 1);
                        if (k == a || k == b)
                        {
                            if (k == a && ag != 0 && no == ag) s.G = i;
                            if (k == b && dg != 0 && no == dg) s.Dg = i;
                            continue;
                        }
                        bool attack = X(f, i + 3) < Length / 2 == s.Right;
                        if (ag != 0 && dg != 0 && ag != dg)
                        {
                            if (no != ag && no != dg) return false;
                            attack = no == ag;
                        }
                        if (attack)
                        {
                            if (s.G != 0 || ag != 0 && no != ag) return false;
                            s.G = i;
                        }
                        else
                        {
                            if (s.Dg != 0 || dg != 0 && no != dg) return false;
                            s.Dg = i;
                        }
                    }
                    return s.G > 0 && s.Dg > 0 &&
                        (n[a] <= 10 || Digit(f[s.G]) == a) && (n[b] <= 10 || Digit(f[s.Dg]) == b);
                }

                // -1: attack ended or unknowable. 0: ball in flight or contested.
                // 1: a player of the attacking team has the nearest clear touch.
                private static int Find(ref Scene s, LiveMatch.Detail m, double x, double y)
                {
                    if (!Strips(ref s, m)) return -1;
                    string f = s.Frame;
                    Span<(double x, double y)> defenders = stackalloc (double, double)[11];
                    int n = 0;
                    double first = -1, second = -1, nearest = double.MaxValue, other = double.MaxValue;
                    for (int i = 4; i + 7 <= f.Length; i += 7)
                    {
                        double px = X(f, i + 3), py = Y(f, i + 5);
                        if (px < 0 || py < 0 || px > Length || py > Width) return -1;
                        double d = Sq(px - x) + Sq(py - y);
                        if (i == s.G || Digit(f[i]) == s.Kit) { nearest = Math.Min(nearest, d); continue; }
                        other = Math.Min(other, d);
                        defenders[n++] = (px, py);
                        double z = s.Right ? px : Length - px;
                        if (z > first) { second = first; first = z; }
                        else if (z > second) second = z;
                    }
                    if (other < Sq(1.5) && other + .25 < nearest) return -1;
                    if (nearest > Sq(2.5) || other <= nearest + .25) return 0;
                    // The keeper counts for the second-last opponent, even when he
                    // is not last. Being level with the ball or opponent is onside.
                    double line = Math.Max(Length / 2, Math.Max(s.Right ? x : Length - x, second));
                    for (int i = 4; i + 7 <= f.Length; i += 7)
                    {
                        if (Digit(f[i]) != s.Kit || i == s.G) continue;
                        int no = Pair(f, i + 1);
                        double px = X(f, i + 3), py = Y(f, i + 5);
                        double up = s.Right ? px : Length - px;
                        if (no == 0 || up > line) continue;
                        // A free man is one the ball could have gone to: in their half, not far
                        // behind the ball, and not the man on it. Else our own centre back always wins.
                        if (up < Math.Max(Length / 2, (s.Right ? x : Length - x) - 15) || Sq(px - x) + Sq(py - y) < Sq(2.5)) continue;
                        double d = double.MaxValue;
                        for (int j = 0; j < n && d > s.Distance2; ++j)
                            d = Math.Min(d, Sq(px - defenders[j].x) + Sq(py - defenders[j].y));
                        if (d > s.Distance2) { s.No = no; s.Distance2 = d; }
                    }
                    return 1;
                }

                // The HTTP thread can close the last play even after the final tick.
                // Only copy immutable completed rows while locked. Encode after release.
                public static (int max, Scene[] rows) Snapshot(int since, DateTime now)
                {
                    lock (Sync)
                    {
                        if (!Enabled || _failed) return default;
                        try
                        {
                            if (_before != null && (now - _at).TotalMilliseconds > 700) Finish();
                            if (since >= _count) return (_count, null);
                            since = Math.Max(0, since);
                            var rows = new Scene[_count - since];
                            Array.Copy(Saved, since, rows, 0, rows.Length);
                            return (_count, rows);
                        }
                        catch (Exception) { _failed = true; Clear(); return default; }
                    }
                }

                // Give the two keepers distinct unused colour indices on the wire
                // even when the picture uses team colours. Never change the ring.
                private static string Label(string f, in Scene s, int gk, int dg)
                {
                    if (f == null) return "";
                    int g = s.G, d = s.Dg;
                    if (f != s.Frame)
                    {
                        if (f.Length != s.Frame.Length) return "";
                        for (int i = 4; i + 7 <= f.Length; i += 7)
                            if (f[i] != s.Frame[i] || f[i + 1] != s.Frame[i + 1] || f[i + 2] != s.Frame[i + 2]) return "";
                    }
                    if (f[g] == B36[gk] && f[d] == B36[dg]) return f;
                    var chars = f.ToCharArray();
                    chars[g] = B36[gk]; chars[d] = B36[dg];
                    return new string(chars);
                }

                public static void Append(StringBuilder sb, (int max, Scene[] rows) snapshot)
                {
                    int mark = sb.Length;
                    try
                    {
                        sb.Append("],\"spMax\":").Append(snapshot.max).Append(",\"sp\":[");
                        if (snapshot.rows == null) return;
                        bool first = true;
                        foreach (var s in snapshot.rows)
                        {
                            int gk = 0, dg = 0;
                            while (gk == s.Kit || gk == s.Def) ++gk;
                            while (dg == s.Kit || dg == s.Def || dg == gk) ++dg;
                            string f = Label(s.Frame, s, gk, dg), p = Label(s.Previous, s, gk, dg);
                            if (!first) sb.Append(',');
                            first = false;
                            sb.Append("{\"id\":").Append(s.Id).Append(",\"side\":\"").Append(s.Side)
                              .Append("\",\"min\":").Append(s.Min).Append(",\"right\":").Append(s.Right ? 1 : 0)
                              .Append(",\"kit\":").Append(s.Kit).Append(",\"def\":").Append(s.Def)
                              .Append(",\"gk\":").Append(gk).Append(",\"dg\":").Append(dg)
                              .Append(",\"no\":").Append(s.No).Append(",\"dist\":")
                              .Append(Math.Sqrt(s.Distance2).ToString("0.0", CultureInfo.InvariantCulture))
                              .Append(",\"lanes\":[").Append(s.Counts.A).Append(',').Append(s.Counts.B)
                              .Append(',').Append(s.Counts.C).Append(',').Append(s.Counts.D).Append(',').Append(s.Counts.E)
                              .Append("],\"f\":\"").Append(f).Append("\",\"prev\":\"").Append(p)
                              .Append("\",\"dt\":").Append(p.Length == 0 ? 0 : s.Dt).Append('}');
                        }
                    }
                    catch (Exception)
                    {
                        sb.Length = mark;
                        lock (Sync) { _failed = true; Clear(); }
                    }
                }
            }

            private struct Shot
            {
                public char Side, Result;
                public int No, Kit, Defence, Min, Rank, Goal;   // Goal: our or their how manieth it was, 0 = none
                public double X, Y, EndX, EndY;
                public DateTime At;
                public bool Right, Mouth;
            }
            // Gate protects just the completed rows; all other tracking state is Tick-only.
            private static readonly Shot[] Rows = new Shot[128];
            private static int _count;
            private static Shot _flight;
            private static Pending _home, _away;
            private static string _homeRaw, _awayRaw, _homeHex, _awayHex;
            private static string _prev;
            private static DateTime _last;
            private static double _x, _y, _dx, _dy;
            private static bool _reverse;

            public static void Break() { _prev = null; _flight = default; _dx = _dy = 0; }
            public static void Reset() { Break(); _count = 0; _home = _away = default; }

            // void-shot-v1: a goal that was called off is no goal among his shots either.
            public static void CallOff(char side, int left)
            {
                if (side == 'h') _home = default; else _away = default;
                lock (Gate)
                {
                    int kept = 0;
                    for (int i = 0; i < _count; i++) if (Rows[i].Side != side || Rows[i].Goal <= left) Rows[kept++] = Rows[i];
                    _count = kept;
                }
            }

            /// <summary>Whose attack a ball in this goal is: of the two kits with most men the one standing further from it. 0 = not clear.</summary>
            public static char Attacks(string frame, LiveMatch.Detail m, bool right)
            {
                if (m == null) return '\0';
                Span<int> men = stackalloc int[36], votes = stackalloc int[36]; Span<double> deep = stackalloc double[36];
                men.Clear(); votes.Clear(); deep.Clear();
                for (int i = 4; i + 7 <= frame.Length; i += 7)
                {
                    int k = Digit(frame[i]), n = Pair(frame, i + 1); double x = X(frame, i + 3);
                    men[k]++; deep[k] += right ? Length - x : x;
                    bool h = Wears(m.hMen, n), a = Wears(m.aMen, n);
                    if (h != a) votes[k] += h ? 1 : -1;
                }
                int one = 0, two = -1;
                for (int k = 1; k < 36; k++) if (men[k] > men[one]) one = k;
                for (int k = 0; k < 36; k++) if (k != one && (two < 0 || men[k] > men[two])) two = k;
                if (men[one] < 5 || men[two] < 5) return '\0';
                double gap = deep[one] / men[one] - deep[two] / men[two]; int vote = votes[one] - votes[two];
                if (Math.Abs(gap) < 2 || Math.Abs(vote) < 2) return '\0';
                return gap > 0 == vote > 0 ? 'h' : 'a';
            }

            private static int Minute(string clock)
            {
                int n = 0, i = 0;
                while (clock != null && i < clock.Length && i < 3 && clock[i] >= '0' && clock[i] <= '9')
                    n = n * 10 + clock[i++] - '0';
                if (i == 0 || n > 180) return 0;
                if (i < clock.Length && clock[i] == ':') return n + 1;
                if (i < clock.Length && clock[i] == '+')
                {
                    int extra = 0;
                    for (i++; i < clock.Length && extra < 10 && clock[i] >= '0' && clock[i] <= '9'; i++)
                        extra = extra * 10 + clock[i] - '0';
                    n += extra;
                }
                return n <= 180 ? n : 0;
            }

            // Score ticks normally lead the pictures. A goal-line crossing can instead
            // precede the tick; upgrade that one provisional miss, never a save or block.
            public static void Rise(Pending goal)
            {
                lock (Gate)
                {
                    for (int i = _count - 1; i >= 0; --i)
                    {
                        ref Shot row = ref Rows[i];
                        if (row.Side != goal.Side || !row.Mouth || row.Result != 'm' || (goal.At - row.At).TotalSeconds > 2.5) continue;
                        row.Result = 'g'; row.Rank = 100; row.Goal = Ours(goal);
                        int min = Minute(goal.Min);
                        if (min > 0) row.Min = min;
                        return;
                    }
                }
                if (goal.Side == 'h') _home = goal; else _away = goal;
            }

            private static int Digit(char c) => c <= '9' ? c - '0' : c - 'a' + 10;
            private static int Pair(string f, int i) => 36 * Digit(f[i]) + Digit(f[i + 1]);
            private static double X(string f, int i) => (Pair(f, i) - 100) * (Length / 1000);
            private static double Y(string f, int i) => (Pair(f, i) - 100) * (Width / 1000);
            private static double Sq(double x) => x * x;
            private static bool Wears(List<LiveMatch.Man> men, int n)
            {
                if (men != null) foreach (var p in men) if (p.no == n) return true;
                return false;
            }

            // Kits and rosters are from LiveMatch's already published detail. Vote
            // across both outfield kits, since most shirt numbers occur on both sides.
            private static Shot Launch(LiveMatch.Detail m, bool right, double speed, double aim)
            {
                int kit = -1, no = 0, defence = -1;
                Span<int> counts = stackalloc int[36];
                counts.Clear();
                double best = Sq(1.5);
                for (int i = 4; i + 7 <= _prev.Length; i += 7)
                {
                    int k = Digit(_prev[i]);
                    counts[k]++;
                    double d = Sq(X(_prev, i + 3) - _x) + Sq(Y(_prev, i + 5) - _y);
                    if (d <= best) { best = d; kit = k; no = Pair(_prev, i + 1); }
                }
                if (kit < 0 || no == 0) return default;
                for (int k = 0; k < counts.Length; k++)
                    if (k != kit && counts[k] > 0 && (defence < 0 || counts[k] > counts[defence])) defence = k;

                int vote = 0;
                double attackX = 0, defenceX = 0;
                for (int i = 4; i + 7 <= _prev.Length; i += 7)
                {
                    int k = Digit(_prev[i]);
                    if (k != kit && k != defence) continue;
                    if (k == kit) attackX += X(_prev, i + 3); else defenceX += X(_prev, i + 3);
                    int n = Pair(_prev, i + 1);
                    bool h = Wears(m.hMen, n), a = Wears(m.aMen, n);
                    if (h != a) vote += h == (k == kit) ? 1 : -1;
                }
                // An outfield kit much deeper at the target end is probably clearing
                // or passing back to its keeper, not attacking that goal.
                if (defence >= 0 && counts[kit] >= 5 && counts[defence] >= 5 &&
                    (attackX / counts[kit] - defenceX / counts[defence]) * (right ? 1 : -1) > 5) return default;
                if (vote == 0 && kit < Pal.Count)
                {
                    if (_homeRaw != m.HomeKit) _homeHex = LiveMatch.HexColour(_homeRaw = m.HomeKit);
                    if (_awayRaw != m.AwayKit) _awayHex = LiveMatch.HexColour(_awayRaw = m.AwayKit);
                    if (_homeHex != null && string.CompareOrdinal(Pal[kit], 0, _homeHex, 1, 6) == 0) vote++;
                    if (_awayHex != null && string.CompareOrdinal(Pal[kit], 0, _awayHex, 1, 6) == 0) vote--;
                }
                bool home = vote == 0 ? right != _reverse : vote > 0;
                return new Shot { Side = home ? 'h' : 'a', No = no, Kit = kit, Defence = defence,
                    X = _x, Y = _y, Right = right, At = _last, Min = Minute(m.matchClock),
                    Rank = (vote == 0 ? 0 : 12) + (int)Math.Min(speed, 12) + (aim <= Post ? 10 : 0) + (best < 1 ? 6 : 0) };
            }

            private static char Contact(string frame, double x, double y, out double best)
            {
                int nearest = -1;
                best = Sq(1);
                for (int i = 4; i + 7 <= frame.Length; i += 7)
                {
                    int kit = Digit(frame[i]);
                    if (kit == _flight.Kit) continue;
                    double d = Sq(X(frame, i + 3) - x) + Sq(Y(frame, i + 5) - y);
                    if (d <= best) { best = d; nearest = kit; }
                }
                if (nearest < 0) return '\0';
                // The other outfield kit is a defender. A distinct kit at that
                // end of the pitch is the keeper; a shirt number alone isn't a role.
                return nearest != _flight.Defence && Math.Abs(x - (_flight.Right ? Length : 0)) <= 16.5 ? 's' : 'b';
            }

            private static void End(char result, double x, double y, DateTime now, bool mouth = false)
            {
                Shot s = _flight;
                _flight = default;
                s.EndX = x; s.EndY = y; s.At = now; s.Mouth = mouth;
                s.Result = result;
                // GoalClip has no height sample. An in-mouth crossing without a
                // matching rise stays a low-confidence miss (possibly over the bar).
                s.Rank += mouth ? 5 : result == 'p' ? 55 : result == 'm' ? 45 : 35;
                if (mouth)
                {
                    ref Pending goal = ref (s.Side == 'h' ? ref _home : ref _away);
                    if (goal.Side == s.Side && (now - goal.At).TotalSeconds <= 45)
                    {
                        s.Result = 'g'; s.Rank = 100; s.Goal = Ours(goal);
                        int min = Minute(goal.Min);
                        if (min > 0) s.Min = min;
                        goal = default;
                    }
                }
                lock (Gate)
                {
                    if (_count < Rows.Length) Rows[_count++] = s;
                    else
                    {
                        int worst = 0;
                        for (int i = 1; i < _count; ++i) if (Rows[i].Rank < Rows[worst].Rank) worst = i;
                        if (s.Rank > Rows[worst].Rank) Rows[worst] = s;
                    }
                }
            }

            private static double PostDistanceSq(double x, double y, double line) =>
                Sq(x - line) + Sq(Math.Abs(y - Width / 2) - Post);

            private static void Follow(string f, double x, double y, bool turn, bool slow, DateTime now)
            {
                double line = _flight.Right ? Length : 0;
                bool crossed = _flight.Right ? x >= line || _x >= line : x <= line || _x <= line;
                // A deflection can carry the ball over the line. Test the point
                // where it turned first, using the nearer of keeper and post.
                if (turn || slow && !crossed)
                {
                    char hit = Contact(_prev, _x, _y, out double player);
                    double post = PostDistanceSq(_x, _y, line);
                    if (turn && post < Sq(.85) && post <= player) { End('p', _x, _y, now); return; }
                    if (hit != '\0') { End(hit, _x, _y, now); return; }
                }
                if (crossed)
                {
                    // At a post, wait one more sample to see if the ball bounces back.
                    if (PostDistanceSq(x, y, line) < Sq(.85) && Math.Abs(_x - line) > .85) return;
                    double t = x == _x ? 0 : Math.Clamp((line - _x) / (x - _x), 0, 1);
                    double by = _y + (y - _y) * t;
                    // A post can round to .446 or .554 on the clip's 0.001 grid.
                    End('m', line, by, now, Math.Abs(by - Width / 2) <= Post + Width / 2000);
                    return;
                }
                if (!turn && !slow) return;
                char contact = Contact(f, x, y, out _);
                if (contact != '\0') End(contact, x, y, now);
                else _flight = default;
            }

            public static void Sample(string f, DateTime now, bool rev, LiveMatch.Detail m)
            {
                if (Space.Enabled) Space.Sample(f, now, rev, m);
                if (m == null || m.gcRun == null || m.gcRun != _run || m.replay == "True" ||
                    m.period?.IndexOf("Shoot", StringComparison.OrdinalIgnoreCase) >= 0 ||
                    m.period?.IndexOf("Penalties", StringComparison.OrdinalIgnoreCase) >= 0)
                { Break(); return; }
                double x = X(f, 0), y = Y(f, 2), dx = x - _x, dy = y - _y;
                double move = Math.Sqrt(Sq(dx) + Sq(dy)), before = Math.Sqrt(Sq(_dx) + Sq(_dy));
                // Exclude cuts between highlights and pauses. Never bridge a change of ends.
                if (_prev == null || rev != _reverse || now - _last > TimeSpan.FromMilliseconds(700) || move > 16)
                {
                    Break(); dx = dy = 0;
                }
                else
                {
                    bool turn = before > 0 && move > .3 && dx * _dx + dy * _dy < .76 * move * before;
                    if (_flight.No != 0 && (now - _flight.At).TotalSeconds > 2.5) _flight = default;
                    if (_flight.No != 0) Follow(f, x, y, turn, move < .35 * before, now);
                    else if (move >= 2.5 && (turn || move > before * 1.35) && Math.Abs(dx) > .6 &&
                        _x > 0 && _x < Length && _y >= 0 && _y <= Width && (dx > 0 ? _x >= Length / 2 : _x <= Length / 2))
                    {
                        double aim = Math.Abs(_y + dy * ((dx > 0 ? Length : 0) - _x) / dx - Width / 2);
                        if (aim <= 12)
                        {
                            _flight = Launch(m, dx > 0, move, aim);
                            if (_flight.No != 0) Follow(f, x, y, false, false, now);
                        }
                    }
                }
                _prev = f; _last = now; _reverse = rev; _x = x; _y = y; _dx = dx; _dy = dy;
            }

            private static int Q(double p, double size, bool right) =>
                (int)Math.Round(Math.Clamp(right ? p / size : 1 - p / size, 0, 1) * 1000);

            public static CastPlay.Tries Of(char side, int no, int least, int most)
            {
                lock (Gate)
                {
                    int last = -1; for (int i = 0; i < _count; i++) if (Rows[i].Side == side && (no == 0 || Rows[i].No == no) && (last < 0 || Rows[i].At > Rows[last].At)) last = i;
                    if (last < 0) return null; double ago = (DateTime.UtcNow - Rows[last].At).TotalMilliseconds; if (ago < least || ago > most) return null;
                    var found = new CastPlay.Tries { No = Rows[last].No, Ms = Rows[last].At.Ticks }; var rows = new List<Shot>(); for (int i = 0; i < _count; i++) if (Rows[i].Side == side && Rows[i].No == found.No) rows.Add(Rows[i]);
                    rows.Sort((a, b) => a.At.CompareTo(b.At));   // a full list is no longer in order
                    foreach (var s in rows) found.All.Add(new CastPlay.Try { X = s.Right ? s.X : Length - s.X, Y = s.Right ? s.Y : Width - s.Y, EndX = s.Right ? s.EndX : Length - s.EndX, EndY = s.Right ? s.EndY : Width - s.EndY, Result = s.Result, Min = s.Min });
                    return found;
                }
            }

            public static string Json()
            {
                Shot[] rows; string key, run;
                lock (Gate)
                {
                    key = _match; run = _run;
                    rows = new Shot[_count]; Array.Copy(Rows, rows, _count);
                }
                var shotList = new object[rows.Length][];
                var confidence = new int[rows.Length];
                for (int i = 0; i < rows.Length; ++i)
                {
                    var s = rows[i];
                    shotList[i] = new object[] { s.Side, s.No, Q(s.X, Length, s.Right), Q(s.Y, Width, s.Right),
                        Q(s.EndX, Length, s.Right), Q(s.EndY, Width, s.Right), s.Result, s.Min };
                    confidence[i] = s.Rank;
                }
                return System.Text.Json.JsonSerializer.Serialize(new { m = key, gcRun = run, shotList, confidence });
            }
        }

        // 0..1 → 0..1295 in two base-36 letters (0.1 % steps; outside the pitch is clamped).
        private static void Q(StringBuilder sb, float v)
        {
            int q = float.IsNaN(v) || float.IsInfinity(v) ? 0 : (int)Math.Round(Math.Max(-0.1, Math.Min(1.1, v)) * 1000) + 100;
            q = Math.Max(0, Math.Min(1295, q));
            sb.Append(B36[q / 36]).Append(B36[q % 36]);
        }

        // Kit colours seen this match (shirt + number colour), by first appearance: each player carries its kit's index.
        private static readonly List<long> PalKeys = new List<long>();
        private static int Kit(UnityEngine.Color c, UnityEngine.Color t)
        {
            long key = ((long)C(c) << 24) | (uint)C(t);
            lock (Gate)
            {
                int i = PalKeys.IndexOf(key);
                if (i >= 0) return i;
                if (PalKeys.Count >= 35) return 35;
                PalKeys.Add(key); Pal.Add(Hex(c) + Hex(t)); return Pal.Count - 1;
            }
        }
        private static int C(UnityEngine.Color c) => ((int)Math.Round(Math.Max(0, Math.Min(1, c.r)) * 255) << 16) | ((int)Math.Round(Math.Max(0, Math.Min(1, c.g)) * 255) << 8) | (int)Math.Round(Math.Max(0, Math.Min(1, c.b)) * 255);

        private static string Hex(UnityEngine.Color c)
        {
            int r = (int)Math.Round(Math.Max(0, Math.Min(1, c.r)) * 255), g = (int)Math.Round(Math.Max(0, Math.Min(1, c.g)) * 255), b = (int)Math.Round(Math.Max(0, Math.Min(1, c.b)) * 255);
            return r.ToString("x2", CultureInfo.InvariantCulture) + g.ToString("x2", CultureInfo.InvariantCulture) + b.ToString("x2", CultureInfo.InvariantCulture);
        }

        private static string Esc(string s) => (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\n", " ").Replace("\r", " ");
    }
}
