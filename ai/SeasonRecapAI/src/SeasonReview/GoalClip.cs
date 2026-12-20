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
        private static readonly List<string> Pal = new List<string>();
        private static FM.Match.Simulation.Match2DSimulation _sim;
        private static DateTime _lastAsk = DateTime.MinValue;
        private static DateTime _next = DateTime.MinValue, _nextFind = DateTime.MinValue, _quietUntil = DateTime.MinValue, _cutAt = DateTime.MaxValue;
        private static int _misses, _fails, _hs = -1, _as = -1;
        private static string _match, _run, _runJson, _note = "아직 안 읽음";
        private static double _lastSig = double.NaN;
        private static bool _inMouth;
        private static bool _rev;
        private struct Pending { public DateTime At; public char Side; public string Hs, As, Min; }
        private static readonly List<Pending> Waiting = new List<Pending>();
        private static Pending _cut;
        private static int _mouthFrame = -1;
        private static readonly StringBuilder Buf = new StringBuilder(256);
        private static readonly System.Diagnostics.Stopwatch Clock = System.Diagnostics.Stopwatch.StartNew();
        private const string B36 = "0123456789abcdefghijklmnopqrstuvwxyz";

        /// <summary>Called every frame while our match is live (the behaviour's match block).</summary>
        public static void Tick()
        {
            try
            {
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
                lock (Gate)
                {
                    _match = key; _run = run;
                    _runJson = ",\"gcRun\":\"" + run + "\",\"gcStart\":" + start.ToString(CultureInfo.InvariantCulture)
                        + ",\"gcFirst\":" + (_clipId + 1).ToString(CultureInfo.InvariantCulture);
                    Clips.Clear(); ClipIds.Clear(); _n = 0; Pal.Clear(); PalKeys.Clear();
                }
                return;
            }
            if (h > _hs && _hs >= 0) Waiting.Add(new Pending { At = now, Side = 'h', Hs = hs, As = @as, Min = min });
            if (a > _as && _as >= 0) Waiting.Add(new Pending { At = now, Side = 'a', Hs = hs, As = @as, Min = min });
            if (h >= 0) _hs = h; if (a >= 0) _as = a;
            Waiting.RemoveAll(p => (now - p.At).TotalSeconds > 120);   // not shown in the highlights: no clip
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
            lock (Gate) { int k = _n++ % Ring; Frames[k] = sb.ToString(); Times[k] = Clock.ElapsedMilliseconds; }
            // A goal: the ball in a goal mouth (2D places run 0..1, x along the pitch). Cut 1.5 s later so the net shows.
            bool mouth = (bp.x <= 0.012 || bp.x >= 0.988) && bp.y >= 0.40 && bp.y <= 0.60;
            if (mouth && !_inMouth && Waiting.Count > 0 && _cutAt == DateTime.MaxValue)
            {
                _cut = Waiting[0]; Waiting.RemoveAt(0);
                _mouthFrame = _n - 1;
                _cutAt = now.AddMilliseconds(1500);
            }
            _inMouth = mouth;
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
                if (goalFrame >= 0 && goalFrame < count)
                    sb.Append(",\"goalFrame\":").Append(goalFrame.ToString(CultureInfo.InvariantCulture));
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
                Clips.Add(sb.ToString()); ClipIds.Add(id);
                while (Clips.Count > KeepClips) { Clips.RemoveAt(0); ClipIds.RemoveAt(0); }
            }
            Plugin.L.LogInfo("Yagobi goal clip #" + _clipId + " kept (" + sb.Length + " chars).");
        }

        /// <summary>/api/pitch/clips?since=N&amp;on=0|1 — the clips after id N of the match on now.</summary>
        public static string Json(string query)
        {
            _lastAsk = DateTime.UtcNow;
            long since = 0;
            if (!string.IsNullOrEmpty(query))
                foreach (var part in query.Split('&'))
                {
                    if (part.StartsWith("since=", StringComparison.Ordinal)) long.TryParse(part.Substring(6), NumberStyles.None, CultureInfo.InvariantCulture, out since);
                    else if (part == "on=0") On = false; else if (part == "on=1") On = true;
                }
            var sb = new StringBuilder(1024);
            sb.Append("{\"on\":").Append(On ? "true" : "false").Append(",\"note\":\"").Append(Esc(_note)).Append("\",\"wait\":").Append(Waiting.Count.ToString(CultureInfo.InvariantCulture));
            lock (Gate)
            {
                if (_runJson != null) sb.Append(_runJson).Append(",\"m\":\"").Append(Esc(_match)).Append('"');
                sb.Append(",\"max\":").Append(_clipId.ToString(CultureInfo.InvariantCulture)).Append(",\"clips\":[");
                bool first = true;
                for (int i = 0; i < Clips.Count; i++)
                {
                    if (ClipIds[i] <= since) continue;
                    if (!first) sb.Append(',');
                    sb.Append(Clips[i]); first = false;
                }
            }
            return sb.Append("]}").ToString();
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
