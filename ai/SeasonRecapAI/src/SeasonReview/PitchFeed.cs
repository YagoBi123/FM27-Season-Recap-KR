using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace SeasonReview
{
    /// <summary>
    /// v5.18: the live 2D pitch. While a match plays, FM keeps its own 2D picture of the match
    /// (FM.Match.Simulation.Match2DSimulation: every player's shirt number, kit colours and place, and the ball).
    /// This reads that picture a few times a second, only while a Yagobi page has asked for it in the last
    /// seconds, and keeps the last frames for /api/pitch. Read only: nothing in the game is changed.
    /// </summary>
    internal static class PitchFeed
    {
        // v5.19.7: 5 / 12 / 30 frames a second by Yagobi's 경기 중 성능 setting (was always ~30); the page draws the steps in between.
        private const int Keep = 40;

        private static readonly object Gate = new object();
        private static readonly string[] Frames = new string[Keep];
        private static readonly long[] Seqs = new long[Keep];
        private static long _seq;
        private static DateTime _wantedUntil = DateTime.MinValue, _nextSample = DateTime.MinValue, _nextFind = DateTime.MinValue, _quietUntil = DateTime.MinValue;
        private static FM.Match.Simulation.Match2DSimulation _sim;
        private static FM.Match.MatchPlaybackController _ctl;
        private static string _note = "아직 안 읽음";
        private static int _fails, _samples, _misses;
        private static double _lastSig = double.NaN;
        // v5.19.7: fewer strings per sample (each 2D frame used to make ~250 small strings on the game's frame).
        private static readonly StringBuilder Buf = new StringBuilder(1600);
        private static readonly System.Collections.Generic.Dictionary<int, string> HexCache = new System.Collections.Generic.Dictionary<int, string>();
        private static int _lastN = -1;
        private static int _still;
        private static readonly System.Diagnostics.Stopwatch Clock = System.Diagnostics.Stopwatch.StartNew();

        /// <summary>The page asks; reading goes on for a few seconds after the last ask.</summary>
        public static void Want() { _wantedUntil = DateTime.UtcNow.AddSeconds(4); }

        /// <summary>Frames after <paramref name="since"/> as one JSON answer (called on the server thread).</summary>
        public static string Json(long since)
        {
            Want();
            var sb = new StringBuilder(4096);
            lock (Gate)
            {
                sb.Append("{\"seq\":").Append(_seq.ToString(CultureInfo.InvariantCulture))
                  .Append(",\"now\":").Append(Clock.ElapsedMilliseconds.ToString(CultureInfo.InvariantCulture))
                  .Append(",\"still\":").Append(_still.ToString(CultureInfo.InvariantCulture))
                  .Append(",\"note\":\"").Append(Esc(_note)).Append("\",\"f\":[");
                bool first = true;
                long from = Math.Max(since, _seq - Keep);
                for (long s = from + 1; s <= _seq; s++)
                {
                    int i = (int)(s % Keep);
                    if (Seqs[i] != s || Frames[i] == null) continue;
                    if (!first) sb.Append(',');
                    sb.Append(Frames[i]);
                    first = false;
                }
                sb.Append("]}");
            }
            return sb.ToString();
        }

        /// <summary>Called every frame from the behaviour. Never throws; costs nothing unless a page is watching.</summary>
        public static void Tick()
        {
            try
            {
                var now = DateTime.UtcNow;
                if (!MatchPerf.Pitch) { _note = "꺼짐 (설정 → 경기 중 성능)"; _sim = null; _ctl = null; return; }
                if (now > _wantedUntil || now < _nextSample || now < _quietUntil) return;
                _nextSample = now.AddSeconds(MatchPerf.PitchSeconds);
                if (_sim == null || _sim.WasCollected || now >= _nextFind && !Alive())
                {
                    if (now < _nextFind) return;
                    // v5.19.7: searching every object of the scene is the most expensive step: after misses, wait longer (2 → 15 s).
                    _nextFind = now.AddSeconds(Math.Min(15, 2 << Math.Min(3, _misses)));
                    Find();
                    if (_sim == null) { _misses++; _note = "경기 2D 데이터 없음 (경기 화면 아님)"; return; }
                    _misses = 0;
                }
                Sample();
                _fails = 0;
            }
            catch (Exception e)
            {
                _sim = null; _ctl = null;
                _note = "읽기 실패: " + e.GetType().Name + " " + e.Message;
                if (++_fails >= 5) { _quietUntil = DateTime.UtcNow.AddSeconds(15); _fails = 0; }
                if (_fails == 1) Plugin.L.LogWarning("Yagobi pitch read failed: " + e);
            }
        }

        private static bool Alive()
        {
            try { return _sim != null && !_sim.WasCollected && _sim.isActiveAndEnabled; } catch (Exception) { return false; }
        }

        private static void Find()
        {
            _sim = null; _ctl = null;
            var sim = UnityEngine.Object.FindObjectOfType<FM.Match.Simulation.Match2DSimulation>();
            if (sim == null) return;
            _sim = sim;
            try { _ctl = UnityEngine.Object.FindObjectOfType<FM.Match.MatchPlaybackController>(); } catch (Exception) { _ctl = null; }
            Plugin.L.LogInfo("Yagobi pitch: found the game's 2D match picture" + (_ctl != null ? " and the playback controller" : ""));
        }

        private static void Sample()
        {
            var data = _sim.m_data;
            Il2CppSystem.Collections.Generic.List<FM.UI.MatchSimulation.PlayerEntityData> players = null;
            FM.UI.MatchSimulation.MatchEntityData ball = null;
            string src = "data";
            if (data != null) { players = data.Players; ball = data.Ball; }
            if (players == null || players.Count == 0)
            {
                var v = _sim.m_match2DEngineData;
                var d2 = v != null ? v.Value : null;
                if (d2 != null) { players = d2.Players; ball = d2.Ball; src = "notify"; }
            }
            var sb = Buf.Clear();
            sb.Append("{\"t\":").Append(Clock.ElapsedMilliseconds.ToString(CultureInfo.InvariantCulture));
            bool rev = false;
            try { rev = _sim.IsReverse(); } catch (Exception) { }
            sb.Append(",\"rev\":").Append(rev ? "1" : "0");
            try { var ku = _sim.TeamKickingUpfield.Value.ToString(CultureInfo.InvariantCulture); if (!string.IsNullOrEmpty(ku)) sb.Append(",\"ku\":").Append(ku); } catch (Exception) { } // a throw after the key left "ku":, (bad JSON, 2D showed not connected)
            if (ball != null)
            {
                var bp = ball.Position;
                sb.Append(",\"b\":[").Append(F(bp.x)).Append(',').Append(F(bp.y)).Append(',').Append(F(ball.Height)).Append(']');
            }
            double sig = 17;
            sb.Append(",\"p\":[");
            int n = 0;
            if (players != null)
            {
                for (int i = 0; i < players.Count; i++)
                {
                    var p = players[i];
                    if (p == null) continue;
                    var pos = p.Position;
                    if (n++ > 0) sb.Append(',');
                    // [entity, player index, shirt, x, y, rotation, sub, kit, text colour]
                    sb.Append('[').Append(p.EntityIndex.ToString(CultureInfo.InvariantCulture))
                      .Append(',').Append(p.PlayerIndex.ToString(CultureInfo.InvariantCulture))
                      .Append(',').Append(p.ShirtNumber.ToString(CultureInfo.InvariantCulture))
                      .Append(',').Append(F(pos.x)).Append(',').Append(F(pos.y))
                      .Append(',').Append(F(p.Rotation))
                      .Append(',').Append(p.IsSubstitute ? '1' : '0')
                      .Append(",\"").Append(Hex(p.PrimaryColour)).Append("\",\"").Append(Hex(p.TextColour)).Append("\"]");
                    sig = sig * 31 + Math.Round(pos.x, 3); sig = sig * 31 + Math.Round(pos.y, 3);
                }
            }
            sb.Append(']');
            // For the first frames, the 3D engine's own places too, so the two can be compared on the PC.
            if (_samples < 3 && _ctl != null)
            {
                try
                {
                    int count = _ctl.EntityCount;
                    sb.Append(",\"raw\":[");
                    for (int e = 0; e < Math.Min(count, 40); e++)
                    {
                        var tr = _ctl.GetEntityWorldTransform(e);
                        if (e > 0) sb.Append(',');
                        sb.Append('[').Append(F(tr.pos.x)).Append(',').Append(F(tr.pos.y)).Append(',').Append(F(tr.pos.z)).Append(']');
                    }
                    var bt = _ctl.GetBallWorldTransform(1f);
                    sb.Append("],\"rawb\":[").Append(F(bt.pos.x)).Append(',').Append(F(bt.pos.y)).Append(',').Append(F(bt.pos.z)).Append(']');
                }
                catch (Exception e) { sb.Append("],\"rawerr\":\"").Append(Esc(e.Message)).Append('"'); }
            }
            sb.Append(",\"src\":\"").Append(src).Append("\"}");
            if (ball != null) { var bq = ball.Position; sig = sig * 31 + Math.Round(bq.x, 3); sig = sig * 31 + Math.Round(bq.y, 3); }
            _still = sig.Equals(_lastSig) ? _still + 1 : 0;
            _lastSig = sig;
            if (n != _lastN || !_note.StartsWith(n == 0 ? "선수" : "ok", StringComparison.Ordinal)) { _lastN = n; _note = n == 0 ? "선수 데이터 비어 있음" : "ok " + n + "명"; }
            if (++_samples == 1 || _samples % 3000 == 0) Plugin.L.LogInfo("Yagobi pitch sample #" + _samples + ": " + sb.ToString().Substring(0, Math.Min(900, sb.Length)));
            lock (Gate)
            {
                _seq++;
                int k = (int)(_seq % Keep);
                Seqs[k] = _seq;
                Frames[k] = sb.ToString();
            }
        }

        private static string F(float v) => float.IsNaN(v) || float.IsInfinity(v) ? "0" : Math.Round(v, 3).ToString("0.###", CultureInfo.InvariantCulture);

        private static string Hex(UnityEngine.Color c)
        {
            int r = (int)Math.Round(Math.Max(0, Math.Min(1, c.r)) * 255), g = (int)Math.Round(Math.Max(0, Math.Min(1, c.g)) * 255), b = (int)Math.Round(Math.Max(0, Math.Min(1, c.b)) * 255);
            int key = (r << 16) | (g << 8) | b;
            if (HexCache.TryGetValue(key, out var hit)) return hit;
            if (HexCache.Count > 64) HexCache.Clear();
            return HexCache[key] = "#" + r.ToString("x2", CultureInfo.InvariantCulture) + g.ToString("x2", CultureInfo.InvariantCulture) + b.ToString("x2", CultureInfo.InvariantCulture);
        }

        private static string Esc(string s) => (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\n", " ").Replace("\r", " ");
    }
}
