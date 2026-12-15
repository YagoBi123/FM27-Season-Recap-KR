using System;
using System.Diagnostics;
using System.Globalization;
using System.Text;

namespace SeasonReview
{
    // One owner on the main thread. Input is the actual game frame counter, never the
    // number of callbacks to a reader or to the optional panel profiler.
    internal sealed class MatchLightGuard
    {
        internal const int SpikeLimit = 30;
        private readonly long[] _recent = new long[SpikeLimit];
        private int _head, _count, _frames;
        private long _sample, _good = -1;
        private double _base, _fps;
        private bool _low;
        internal int Key { get; private set; }
        internal bool Active { get; private set; }
        internal string Reason { get; private set; } = "idle";

        internal void Spike(long now)
        {
            if (Key == 0) return;
            _recent[_head] = now;
            _head = (_head + 1) % SpikeLimit;
            if (_count < SpikeLimit) ++_count;
            if (_count == SpikeLimit && now - _recent[_head] < 60000) _good = -1;
        }

        // Return only an edge, so normal ticks do not format text or touch log files.
        internal string Step(int key, int frame, long now, bool enabled)
        {
            if (!enabled || Key != key || frame < _frames || now < _sample)
            {
                bool was = Active;
                Key = enabled ? key : 0;
                Active = _low = false;
                _base = _fps = 0;
                _head = _count = 0;
                _frames = frame;
                _sample = now;
                _good = -1;
                Reason = !enabled ? "disabled" : key == 0 ? "ended" : "fixture";
                return was ? "off " + Reason : null;
            }
            if (key == 0) return null;
            long dt = now - _sample;
            if (dt >= 10000)
            {
                if (dt > 25000 || frame == _frames)
                {
                    // A suspended game or a missing reading cannot prove recovery.
                    _good = -1;
                    _fps = 0;
                }
                else
                {
                    _fps = (frame - _frames) * 1000d / dt;
                    if (_base == 0) _base = _fps;
                    _low = false;   // Fable c16 FIX-1: the first-10-s baseline can be a tactics/loading high → light mode stuck all match; only the spike rule turns it on
                }
                _sample = now;
                _frames = frame;
            }
            bool longFrames = _count == SpikeLimit && now - _recent[_head] < 60000;
            if (longFrames || _low)
            {
                _good = -1;
                if (Active) return null;
                Active = true;
                Reason = longFrames ? "spikes" : "fps";
                return longFrames ? "on spikes >100ms >= " + SpikeLimit + "/60s"
                    : FormattableString.Invariant($"on fps {_fps:0.0} baseline {_base:0.0}");
            }
            if (!Active || _fps == 0) return null;
            if (_good < 0) _good = now;
            if (now - _good < 120000) return null;
            Active = false;
            Reason = "recovered";
            return "off recovered 120s";
        }
    }

    /// <summary>
    /// v5.19.7 (FM코리아 report: "경기 중 프레임 드랍"): how much Yagobi reads from the game during a match.
    /// The person picks 가벼움 / 보통 / 풍부 in Yagobi's settings and can switch single reads off; every read the
    /// behaviour starts during a match asks here how often it may run. Also measures what each read costs on the
    /// game's own frame (logged once a minute while a match is on), so the worst one can be found on a real PC.
    /// </summary>
    internal static class MatchPerf
    {
        /// <summary>light / normal / rich.</summary>
        public static string Preset = "normal";
        /// <summary>The 2D pitch (the game's 2D match picture, many times a second). The heaviest read: off unless the
        /// person switches it on (jacob: "아니면 2d도 없애던가"); picking 풍부 switches it on.</summary>
        public static bool Pitch;
        /// <summary>The full match read: ratings, player stats, benches (every 10-30 s).</summary>
        public static bool Stats = true;
        /// <summary>The live league table and the other scores (part of the full read).</summary>
        public static bool Table = true;
        /// <summary>The page's FM ↔ Yagobi window switch is on (needs the fast scene flags and the next-clip times).</summary>
        public static bool Switch;
        private static DateTime _switchSeen = DateTime.MinValue;

        public static void Load()
        {
            try
            {
                Preset = Norm(Plugin.MatchPerfPreset?.Value);
                Pitch = Plugin.MatchPerfPitch?.Value == true;
                Stats = Plugin.MatchPerfStats?.Value != false;
                Table = Plugin.MatchPerfTable?.Value != false;
            }
            catch (Exception) { }
        }

        private static string Norm(string p) => p == "light" || p == "rich" ? p : "normal";

        /// <summary>/api/perf?preset=…&amp;pitch=0|1&amp;stats=0|1&amp;table=0|1&amp;sw=0|1 (any part may be left out).</summary>
        public static void Apply(string query)
        {
            if (string.IsNullOrEmpty(query)) return;
            foreach (var part in query.Split('&'))
            {
                int eq = part.IndexOf('='); if (eq <= 0) continue;
                string k = part.Substring(0, eq), v = part.Substring(eq + 1);
                bool on = v == "1" || v == "true";
                switch (k)
                {
                    case "preset":
                        Preset = Norm(v); try { Plugin.MatchPerfPreset.Value = Preset; } catch (Exception) { }
                        if (Rich) { Pitch = true; try { Plugin.MatchPerfPitch.Value = true; } catch (Exception) { } }
                        break;
                    case "pitch": Pitch = on; try { Plugin.MatchPerfPitch.Value = on; } catch (Exception) { } break;
                    case "stats": Stats = on; try { Plugin.MatchPerfStats.Value = on; } catch (Exception) { } break;
                    case "table": Table = on; try { Plugin.MatchPerfTable.Value = on; } catch (Exception) { } break;
                    case "lightguard": _lightAllowed = on; if (!on) Lease(0); break;
                    case "lightmatch": if (int.TryParse(v, out int key) && key >= 0) Lease(key); break;
                    case "sw": Switch = on; _switchSeen = DateTime.UtcNow; break;
                    // live-off-v1 (GitHub #145): one switch for every read during a match (the same as Live.MatchTable=false).
                    case "live": try { Plugin.LiveMatchTable.Value = on; } catch (Exception) { } break;
                }
            }
        }

        /// <summary>The window switch only counts while a page has said so in the last 2 minutes.</summary>
        public static bool SwitchOn => Switch && DateTime.UtcNow - _switchSeen < TimeSpan.FromMinutes(2);

        public static bool Light => Preset == "light";
        public static bool Rich => Preset == "rich";

        /// <summary>2D pitch frames: 5 / 12 / 30 a second.</summary>
        public static double PitchSeconds => Light ? 0.2 : Rich ? 0.033 : 0.083;
        /// <summary>Scene flags (3D on screen, replay, overview): fast only when the window switch needs them.</summary>
        public static int FlagsMs => SwitchOn ? (Light ? 300 : 200) : (Light ? 1000 : Rich ? 300 : 500);
        /// <summary>Next-clip times: only for the window switch.</summary>
        public static bool LeadOn => SwitchOn;
        public static int LeadMs => Light ? 200 : 100;
        /// <summary>Clock, score and team stats.</summary>
        public static int TickSeconds => Light ? 2 : 1;
        /// <summary>The full read (ratings, players, benches, table).</summary>
        public static int FullSeconds => Light ? 30 : Rich ? 10 : 15;


        // The web host publishes a short, fixture-scoped lease via the existing
        // performance setting route. No Unity reads in Apply, Json or a worker.
        private static volatile int _lightWanted;
        private static long _lightUntil;
        private static volatile bool _lightAllowed = true;
        private static volatile string _lightSnapshot = ",\"lightKey\":0,\"light\":false";
        private static MatchLightGuard _guard;
        private static long _lightNext;
        internal static bool LightActive => _lightAllowed && _guard != null && _guard.Active &&
            _guard.Key == _lightWanted && Environment.TickCount64 < System.Threading.Interlocked.Read(ref _lightUntil);

        private static void Lease(int key)
        {
            System.Threading.Interlocked.Exchange(ref _lightUntil, Environment.TickCount64 + 35000);
            _lightWanted = key;
        }

        // Called ONLY by ReportPanel's main-thread queue driver, including empty-queue frames.
        internal static void LightFrame()
        {
            int key = _lightWanted;
            if (key == 0 && (_guard == null || _guard.Key == 0)) return;
            long now = Environment.TickCount64;
            if (!_lightAllowed || now >= System.Threading.Interlocked.Read(ref _lightUntil)) key = 0;
            if (key == 0 && (_guard == null || _guard.Key == 0)) return;
            var g = _guard ??= new MatchLightGuard();
            if (g.Key == key && now < _lightNext) return;
            _lightNext = now + 250;
            int old = g.Key;
            string edge = g.Step(key, UnityEngine.Time.frameCount, now, _lightAllowed);
            if (old == g.Key && edge == null) return;
            _lightSnapshot = ",\"lightKey\":" + g.Key + ",\"light\":" + B(g.Active) +
                ",\"lightReason\":\"" + g.Reason + "\"";
            if (edge == null) return;
            try { Plugin.L.LogInfo("[light] " + edge); } catch (Exception) { }
        }

        public static string Json() =>
            "{\"preset\":\"" + Preset + "\",\"live\":" + B(Plugin.LiveMatchTable?.Value != false) + ",\"pitch\":" + B(Pitch) + ",\"stats\":" + B(Stats) + ",\"table\":" + B(Table) + ",\"sw\":" + B(SwitchOn)
            + ",\"lightguard\":" + B(_lightAllowed) + _lightSnapshot
            + ",\"cost\":\"" + (LastCost ?? "").Replace("\"", "'") + "\",\"spk\":[" + (LastSpikes ?? "") + "]}";
        private static string B(bool b) => b ? "true" : "false";

        // ── what each read costs on the game's frame ──
        private static readonly string[] Names = { "pitch2d", "lead", "reader", "flags", "tick", "full", "inbox", "other" };
        public const int PitchK = 0, LeadK = 1, ReaderK = 2, FlagsK = 3, TickK = 4, FullK = 5, InboxK = 6, OtherK = 7;
        private static readonly long[] Sum = new long[Names.Length], Max = new long[Names.Length];
        private static readonly int[] Count = new int[Names.Length];
        public static string LastCost;

        // ── v5.19.7 (FM코리아: FM's own error reporting stutters at in-play/out-play changes): each long game frame
        // (over 100 ms) is put down as Yagobi's (our own work that frame or the one before took half of it or more), at an
        // FM screen change (3D / overview / replay switched within 2 s), or other. Read only: nothing in FM is touched.
        private static readonly long[] SceneAt = new long[16], SpikeAt = new long[64];
        private static readonly bool[] SpikeOurs = new bool[64];
        private static int _scenes, _spikes;
        private static int _sceneKey = -1;
        public static string LastSpikes;
        /// <summary>The match screen's flags as read (overview, 3D highlight, replay); a change is noted with its time.</summary>
        public static void Scene(string ovw, string hl, string rep)
        {
            int k = (ovw == "True" ? 1 : 0) | (hl == "True" ? 2 : 0) | (rep == "True" ? 4 : 0);
            if (k == _sceneKey) return;
            if (_sceneKey >= 0) SceneAt[_scenes++ % SceneAt.Length] = Stopwatch.GetTimestamp();
            _sceneKey = k;
        }
        public static void Spike(bool ours)
        {
            int i = _spikes++ % SpikeAt.Length;
            SpikeAt[i] = Stopwatch.GetTimestamp(); SpikeOurs[i] = ours;
            _guard?.Spike(Environment.TickCount64);
        }
        private static string TakeSpikes()
        {
            int n = Math.Min(_spikes, SpikeAt.Length), ours = 0, fm = 0;
            long win = Stopwatch.Frequency * 2;
            for (int i = 0; i < n; i++)
            {
                if (SpikeOurs[i]) { ours++; continue; }
                for (int j = 0; j < Math.Min(_scenes, SceneAt.Length); j++)
                    if (Math.Abs(SpikeAt[i] - SceneAt[j]) <= win) { fm++; break; }
            }
            int total = _spikes;
            _spikes = 0; _scenes = 0;
            if (total == 0) { LastSpikes = "0,0,0"; return "no long frames"; }
            LastSpikes = total + "," + fm + "," + ours;
            return "long frames >100 ms: " + total + " (at FM screen change " + fm + ", Yagobi " + ours + ", other " + Math.Max(0, Math.Min(n, total) - fm - ours) + ")";
        }

        public static long Start() => Stopwatch.GetTimestamp();
        public static void Stop(int k, long t0)
        {
            long d = Stopwatch.GetTimestamp() - t0;
            Sum[k] += d; Count[k]++; if (d > Max[k]) Max[k] = d;
        }

        /// <summary>One line for the log ("pitch2d 0.41 ms/s, worst 3.2 ms; …"), biggest first; the counters start again.</summary>
        public static string TakeLine(double seconds)
        {
            var idx = new int[Names.Length];
            for (int i = 0; i < idx.Length; i++) idx[i] = i;
            Array.Sort(idx, (a, b) => Sum[b].CompareTo(Sum[a]));
            var sb = new StringBuilder();
            double f = 1000.0 / Stopwatch.Frequency;
            foreach (int i in idx)
            {
                if (Count[i] == 0) continue;
                if (sb.Length > 0) sb.Append("; ");
                sb.Append(Names[i]).Append(' ').Append((Sum[i] * f / Math.Max(1, seconds)).ToString("0.00", CultureInfo.InvariantCulture)).Append(" ms/s x")
                  .Append(Count[i]).Append(", worst ").Append((Max[i] * f).ToString("0.0", CultureInfo.InvariantCulture)).Append(" ms");
            }
            for (int i = 0; i < Names.Length; i++) { Sum[i] = 0; Max[i] = 0; Count[i] = 0; }
            LastCost = sb.ToString();
            return TakeSpikes() + "; " + LastCost;
        }
    }
}
