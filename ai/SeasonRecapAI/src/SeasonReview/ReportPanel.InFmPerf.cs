using System;
using System.Diagnostics;
using System.Globalization;
using System.Runtime.CompilerServices;
using System.Text;

namespace SeasonReview
{
    internal enum PerfPart
    {
        Goal, Bar, Info, Scorer, Pp, Push, Ft, SubQ, Move, FmBoard, FmBottom,
        Subcard, OtherGoal, Lineup, PkTrack, Flow, Coin, Board, Ht, Quick, Month, Recap
    }

    // All counters have one owner, the game's main thread. HTTP sees only the last complete minute.
    internal static class InFmPerf
    {
        private struct Sample
        {
            internal int Frames;
            internal long Ticks, Peak;
            internal double? BuildMs;
            internal bool On;
        }

        private static readonly string[] Names = { "goal", "bar", "info", "scorer", "pp", "push", "ft", "subq",
            "move", "fmboard", "fmbottom", "subcard", "othergoal", "lineup", "pktrack", "flow", "coin", "board",
            "ht", "quick", "month", "recap" };
        private static readonly Sample[] Samples = new Sample[Names.Length];
        private const string Waiting = "{\"enabled\":true,\"frames\":0,\"rows\":[]}";
        private const string Off = "{\"enabled\":false,\"frames\":0,\"rows\":[]}";
        internal static string Json => LivePublished.PerfJson;
        internal static bool Enabled { get; private set; }   // Fable P-1: off until the lab switch says on
        private static int _frames;
        private static long _until;
        private static GcSample _gcStart;

        // The plugin's System.GC only. No native/Unity calls, forced collection or per-frame polling.
        private readonly record struct GcSample(int? Gen0, int? Gen1, int? Gen2, long? Bytes);

        private static int? ReadCollectionCount(int generation)
        {
            try { return generation <= System.GC.MaxGeneration ? System.GC.CollectionCount(generation) : null; }
            catch (Exception) { return null; }
        }

        private static GcSample ReadGc()
        {
            long? bytes = null;
            try { bytes = System.GC.GetTotalMemory(false); } catch (Exception) { }
            return new GcSample(ReadCollectionCount(0), ReadCollectionCount(1), ReadCollectionCount(2), bytes);
        }

        private static string Delta(long? value) => value?.ToString(CultureInfo.InvariantCulture) ?? "n/a";

        private static void PublishGc()
        {
            var previous = _gcStart;
            var current = _gcStart = ReadGc();
            try
            {
                Plugin.L.LogInfo($"[gc] gen0={Delta(current.Gen0 - previous.Gen0)} gen1={Delta(current.Gen1 - previous.Gen1)} gen2={Delta(current.Gen2 - previous.Gen2)} totalMemoryDeltaBytes={Delta(current.Bytes - previous.Bytes)} allocTopBytes={LiveAlloc.TakeTop()} httpRoutes={LiveAlloc.TakeHttp()}");
            }
            catch (Exception) { }
        }

        internal static void SetEnabled(bool enabled)
        {
            if (Enabled == enabled) return;
            Enabled = enabled;
            LiveAlloc.Enable(enabled);
            LivePublished.PerfJson = enabled ? Waiting : Off;
            _until = 0;
            _gcStart = default;
            _frames = 0;
            Array.Clear(Samples, 0, Samples.Length);
        }

        [MethodImpl(MethodImplOptions.AggressiveInlining)]
        internal static bool NextFrame(long now)
        {
            if (_until == 0)
            {
                _until = now + 60000L;
                if (Enabled) _gcStart = ReadGc();
            }
            if (now >= _until && _frames > 0) return true;
            ++_frames;
            return false;
        }

        [MethodImpl(MethodImplOptions.AggressiveInlining)]
        internal static void Record(PerfPart part, long ticks)
        {
            ref var row = ref Samples[(int)part];
            // Each id has one recorder per panel tick. Its build time is a separate value.
            row.Frames++;
            row.Ticks += ticks;
            if (ticks > row.Peak) row.Peak = ticks;
        }

        // A current-frame ppRows job runs after TickInFmPp. Charge the same frame
        // its UI time without incrementing the frame count or including worker latency.
        internal static void AddPpQueueTime(long spent, long tick)
        {
            ref var row = ref Samples[(int)PerfPart.Pp];
            row.Ticks += spent;
            if (tick + spent > row.Peak) row.Peak = tick + spent;
        }

        internal static long Ticks(PerfPart part) => Samples[(int)part].Ticks;

        // Use a value type for paths which lack their own stopwatch. Builds are a
        // detail of a tick and must never be added to the frame total a second time.
        internal readonly struct Timer : IDisposable
        {
            private readonly long _start;
            private readonly PerfPart _part;
            private readonly bool _build;
            internal Timer(PerfPart part, bool build = false)
            {
                _part = part;
                _build = build;
                _start = Stopwatch.GetTimestamp();
            }
            [MethodImpl(MethodImplOptions.AggressiveInlining)]
            public void Dispose()
            {
                if (_start == 0) return;
                long elapsed = Stopwatch.GetTimestamp() - _start;
                if (_build) Samples[(int)_part].BuildMs = elapsed * 1000d / Stopwatch.Frequency;
                else Record(_part, elapsed);
            }
        }

        internal static void State(PerfPart part, bool on, double build = -1)
        {
            ref var row = ref Samples[(int)part];
            row.On = on;
            if (build >= 0 && double.IsFinite(build)) row.BuildMs = build;
        }

        private static string Number(double value) => value.ToString("0.###", CultureInfo.InvariantCulture);

        internal static void Publish(long now)
        {
            if (Enabled) PublishGc();
            var rows = new StringBuilder(2600);
            var details = new StringBuilder(260);
            var heavy = new StringBuilder();
            long total = 0, peak = 0;
            string worst = "-";
            for (int i = 0; i < Samples.Length; i++)
            {
                ref var row = ref Samples[i];
                string name = Names[i];
                total += row.Ticks;
                if (row.Peak > peak) { peak = row.Peak; worst = name; }
                double ms = row.Peak * 1000d / Stopwatch.Frequency;
                string us = Number(row.Ticks * 1e6 / Stopwatch.Frequency / _frames);
                bool slow = ms > 8;
                if (i != 0) rows.Append(',');
                rows.Append("{\"id\":\"").Append(name).Append("\",\"on\":").Append(row.On ? "true" : "false")
                    .Append(",\"frames\":").Append(row.Frames).Append(",\"avgUs\":").Append(us)
                    .Append(",\"worstMs\":").Append(Number(ms)).Append(",\"buildMs\":")
                    .Append(row.BuildMs.HasValue ? Number(row.BuildMs.Value) : "null")
                    .Append(",\"heavy\":").Append(slow ? "true" : "false").Append('}');
                if (row.On) details.Append(" · ").Append(name).Append(' ').Append(us);
                if (slow) heavy.Append(' ').Append(name).Append(' ').Append(Number(ms)).Append(" ms");
                row = new Sample { BuildMs = row.BuildMs };
            }
            double avg = total * 1e6 / Stopwatch.Frequency / _frames;
            string totalUs = Number(avg), worstMs = Number(peak * 1000d / Stopwatch.Frequency);
            LivePublished.PerfJson = "{\"enabled\":true,\"frames\":" + _frames + ",\"totalUs\":" + totalUs +
                ",\"worstMs\":" + worstMs + ",\"heavy\":" + (avg > 20 ? "true" : "false") + ",\"rows\":[" + rows + "]}";
            _frames = 1; // the current frame starts the next window
            _until = now + 60000L;
            try
            {
                Plugin.L.LogInfo($"[infm-perf] all {totalUs} µs{details} · worst {worst} {worstMs} ms");
                if (avg > 20 || heavy.Length > 0) Plugin.L.LogWarning($"[infm-perf] heavy all {totalUs} µs{heavy}");
            }
            catch (Exception) { }
        }
    }

    internal sealed partial class ReportPanel
    {
        private void BeginPerfFrame()
        {
            long now = Environment.TickCount64;
            if (!InFmPerf.NextFrame(now)) return;
            InFmPerf.State(PerfPart.Goal, _igOn && !_igBroken, _igCreateMs);
            InFmPerf.State(PerfPart.Bar, _barOn && !_barBroken && !ShouldSkipBarForFmDefault, _barCreateMs);
            InFmPerf.State(PerfPart.Info, _infoOn && !_infoBroken, _infoCreateMs);
            InFmPerf.State(PerfPart.Scorer, _scorerOn && !_scorerBroken, _scorerCreateMs);
            InFmPerf.State(PerfPart.Pp, _ppOn && !_ppBroken, _ppCreateMs);
            InFmPerf.State(PerfPart.Push, IsInFmPushChannelOn() && !_ipBroken, _ipCreateMs);
            InFmPerf.State(PerfPart.Ft, _ftOn && !_ftBroken, _ftCreateMs);
            InFmPerf.State(PerfPart.SubQ, _sqOn);
            InFmPerf.State(PerfPart.Move, _moveOn && !_moveBroken);
            InFmPerf.State(PerfPart.FmBoard, _barOn && _fmBoard != "both" && !ShouldSkipBarForFmDefault);
            InFmPerf.State(PerfPart.FmBottom, _fmBottomOn && !_fbBroken);
            InFmPerf.State(PerfPart.Subcard, _subcardOn && !_subBroken);
            InFmPerf.State(PerfPart.OtherGoal, _othergoalOn && !_ogBroken);
            InFmPerf.State(PerfPart.Lineup, _lineupOn && !_luBroken, _luCreateMs);
            InFmPerf.State(PerfPart.PkTrack, _pktrackOn && !_pkBroken, _pkCreateMs);
            InFmPerf.State(PerfPart.Flow, _flowOn && !_flowBroken);
            InFmPerf.State(PerfPart.Coin, _coinOn && !_coinBroken, _coinCreateMs);
            InFmPerf.State(PerfPart.Board, _sbskinOn && _barOn);
            InFmPerf.State(PerfPart.Ht, _htOn && !_htBroken, _htCreateMs);
            InFmPerf.State(PerfPart.Quick, _quickOn && !_quickBroken);
            InFmPerf.State(PerfPart.Month, _monthOn && !_moBroken, _moCreateMs);
            InFmPerf.State(PerfPart.Recap, _recapOn && !_recapBroken, _recapPanelMs);
            InFmPerf.Publish(now);
        }

        private DateTime _perfFrameUtc;

        // Both legacy counters are reset by their own minute log. Time the call
        // independently around that boundary, and use their existing ticks otherwise.
        private bool NearPerfReset(DateTime last) =>
            last != default && _perfFrameUtc.Ticks - last.Ticks >= 59L * TimeSpan.TicksPerSecond;

        private void MeasurePush()
        {
            using var allocation = LiveAlloc.Measure(LiveAlloc.Push);
            long ticks = _ipTicks;
            long start = NearPerfReset(_ipLogAt) ? Stopwatch.GetTimestamp() : 0;
            TickInFmPush();
            long elapsed = _ipTicks - ticks;
            if (start != 0 && _ipTicks == 0) elapsed = Stopwatch.GetTimestamp() - start;
            InFmPerf.Record(PerfPart.Push, Math.Max(0, elapsed));
        }

        private void MeasureCoin()
        {
            using var allocation = LiveAlloc.Measure(LiveAlloc.Coin);
            long ticks = _coinTicks;
            long start = NearPerfReset(_coinLogAt) ? Stopwatch.GetTimestamp() : 0;
            TickInFmCoin();
            long elapsed = _coinTicks - ticks;
            if (start != 0 && _coinTicks == 0) elapsed = Stopwatch.GetTimestamp() - start;
            InFmPerf.Record(PerfPart.Coin, Math.Max(0, elapsed));
        }

        // Keep the window implementation independent of this optional profiler.
        private void MeasureSubQ()
        {
            bool creating = _sq == null;
            long start = Stopwatch.GetTimestamp();
            TickSubQ();
            long elapsed = Stopwatch.GetTimestamp() - start;
            InFmPerf.Record(PerfPart.SubQ, elapsed);
            if (creating && _sq != null)
                InFmPerf.State(PerfPart.SubQ, true, elapsed * 1000d / Stopwatch.Frequency);
        }

        private void MeasureBar()
        {
            using var allocation = LiveAlloc.Measure(LiveAlloc.Bar);
            long bar = _barTicks, skin = _sbskinTicks, builds = _sbskinBuilds;
            long start = NearPerfReset(_barLogAt) ? Stopwatch.GetTimestamp() : 0;
            long native = InFmPerf.Ticks(PerfPart.FmBoard);
            TickInFmBar();
            long board = _sbskinTicks >= skin ? _sbskinTicks - skin : _sbskinTicks;
            if (_sbskinOn) InFmPerf.Record(PerfPart.Board, board);

            // The native-board walk and skin tick precede the bar stopwatch.
            // A skin rebuild, on the other hand, happens inside the bar build.
            long elapsed = _barTicks - bar;
            if (start != 0 && _barTicks == 0)
                elapsed = Stopwatch.GetTimestamp() - start - (InFmPerf.Ticks(PerfPart.FmBoard) - native) - board;
            else if (_sbskinBuilds > builds)
                elapsed -= board;
            if (_barOn || elapsed > 0) InFmPerf.Record(PerfPart.Bar, Math.Max(0, elapsed));
        }
    }
}
