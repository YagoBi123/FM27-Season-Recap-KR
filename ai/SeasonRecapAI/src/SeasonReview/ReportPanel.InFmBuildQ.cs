using System;
using System.Collections.Generic;
using System.Diagnostics;

namespace SeasonReview
{
    // One permit covers an indivisible UI operation or one bounded iterator turn.
    // Only the main thread calls this. No timers, delegates or lists per request.
    internal enum InFmWork { Goal, Scorer, Pp, Push, Info, Kick, Build, Restore, Bottom, Count }

    internal sealed class InFmFrameBudget
    {
        private readonly long _limit = Math.Max(1L, Stopwatch.Frequency / 250); // 4 ms
        private long _start;
        private int _cursor, _denied, _reserved;
        // budget-starve-v1: frames in a row where something was refused and nothing ran.
        private int _starve, _starveLogs;
        private bool _started, _used;
        internal int Frame { get; private set; }

        internal void Begin(int frame, long now)
        {
            if (_started && Frame == frame) return;
            _started = true;
            Frame = frame;
            _start = now;
            bool usedPrev = _used;
            _used = false;
            // Demand is renewed by the caller, never by retaining an old action or a model.
            // A piece that went away can leave at most one unused reservation.
            _starve = (_denied != 0 && !usedPrev) ? _starve + 1 : 0;
            _reserved = 0;
            if (_denied != 0)
                for (int n = 0; n < (int)InFmWork.Count; ++n)
                {
                    int bit = 1 << ((_cursor + n) % (int)InFmWork.Count);
                    if ((_denied & bit) != 0) { _reserved = bit; break; }
                }
            _denied = 0;
        }

        internal bool HasTime(long now) => _started && now - _start < _limit;
        internal void Hold() => _used = true;

        // Speculative startup work runs last. Never request a reservation or
        // change the fairness cursor, even if no spare frame ever becomes available.
        internal bool TryTakeIdle(long now)
        {
            if (!_started || _used || _reserved != 0 || _denied != 0 ||
                now - _start >= _limit - _limit / 4) return false;
            _used = true;
            return true;
        }

        internal bool TryTake(InFmWork part, long now)
        {
            int bit = 1 << (int)part;
            // Leave one millisecond for the start of a cooperative slice. Elapsed
            // includes polling, layout requests and other work before the queue.
            if (!_started || _used || (_reserved != 0 && _reserved != bit) ||
                now - _start >= _limit - _limit / 4)
            {
                // budget-starve-v1: a slow frame start (polling over 3 ms) must not starve
                // every piece forever. After ~30 empty frames grant one permit.
                if (_started && !_used && _starve >= 30)
                {
                    _starve = 0;
                    _used = true;
                    _cursor = ((int)part + 1) % (int)InFmWork.Count;
                    if (_starveLogs < 20)
                    {
                        _starveLogs++;
                        try { Plugin.L.LogInfo("[infm-budget] starved " + part); } catch { }
                    }
                    return true;
                }
                _denied |= bit;
                return false;
            }
            _used = true;
            _cursor = ((int)part + 1) % (int)InFmWork.Count;
            return true;
        }
    }

    // Main thread only. The list normally holds 0–5 items. Repeated requests replace
    // stale arguments in place without moving that piece to the back of the queue.
    internal sealed class InFmBuildQueue
    {
        private readonly List<(string Id, Action Build, int? Needed)> _pending = new(8);
        private int? _ran;
        private bool _deferRefresh;
        private bool _running;
        internal int Count => _pending.Count;
        internal double LastMs { get; private set; }
        internal string LastId { get; private set; }
        internal bool OverBudget => LastMs > 8d;

        internal void EnqueueBuild(string id, Action build, int? needed = null)
        {
            if (string.IsNullOrEmpty(id) || build == null) return;
            for (int i = 0; i < _pending.Count; ++i)
                if (_pending[i].Id == id) { _pending[i] = (id, build, needed); return; }
            _pending.Add((id, build, needed));
        }

        internal void Clear() => _pending.Clear();

        private static bool CanWait(string id, int? needed) => needed.HasValue &&
            id is "info" or "push" or "pp" or "subcard";

        internal bool RunOne(int frame, InFmFrameBudget budget)
        {
            if (_running || _ran == frame) return false;
            // A recurring builder must still have been requested in this frame.
            // One-shot requests (Needed == null) survive until serviced or cleared.
            for (int i = _pending.Count - 1; i >= 0; --i)
                if (_pending[i].Needed is int f && f != frame) _pending.RemoveAt(i);
            if (_pending.Count == 0) return false;
            int index = 0;
            // Only requested-each-frame work can wait. Preserve one-shots, visibility and native UI.
            bool light = MatchPerf.LightActive;
            if (light && (_deferRefresh = !_deferRefresh))
            {
                while (index < _pending.Count && CanWait(_pending[index].Id, _pending[index].Needed)) ++index;
                if (index == _pending.Count) return false;
            }
            var job = _pending[index];
            // The FIFO preserves its head on refusal. Recurring jobs which ran
            // rejoin at the tail, including PP row painting and the four KO trees.
            if (!budget.TryTake(job.Id == "warm" ? InFmWork.Kick : InFmWork.Build, Stopwatch.GetTimestamp()))
            {
                if (light) _deferRefresh = !_deferRefresh; // retry even on alternate-frame mode
                return false;
            }
            _pending.RemoveAt(index);
            _ran = frame; _running = true; LastId = job.Id;
            long start = Stopwatch.GetTimestamp();
            try { job.Build(); }
            finally
            {
                LastMs = (Stopwatch.GetTimestamp() - start) * 1000d / Stopwatch.Frequency;
                _running = false;
            }
            // A synchronous Unity build cannot be preempted. Yield even if it took <8 ms.
            return true;
        }
    }

    internal sealed partial class ReportPanel
    {
        private readonly InFmFrameBudget _inFmBudget = new();
        private bool TryInFmWork(InFmWork part) => _inFmBudget.TryTake(part, Stopwatch.GetTimestamp());
        private bool InFmTimeLeft() => _inFmBudget.HasTime(Stopwatch.GetTimestamp());
        private InFmBuildQueue _buildQueue;
        private bool _hitchLab;
        private int _hitchGc0, _hitchGc2;   // hitch-gc-v1 (PC 01-02: 52 and 38 ms while a goal card was up, and nothing said why): the memory clean-ups before this frame
        private string _slicePiece, _sliceOp;
        private Dictionary<string, long> _hitchLast;

        private void LogHitch(string piece, string op, double ms)
        {
            if (!_hitchLab || ms <= 8d) return;
            long now = Stopwatch.GetTimestamp();
            _hitchLast ??= new Dictionary<string, long>();
            if (_hitchLast.TryGetValue(piece, out long last) && now - last < 5L * Stopwatch.Frequency) return;
            _hitchLast[piece] = now;
            try { Plugin.L.LogInfo(FormattableString.Invariant($"[hitch] {piece} {op} {ms:0.000} · gc0 +{GC.CollectionCount(0) - _hitchGc0}, gc2 +{GC.CollectionCount(2) - _hitchGc2}, op {_slicePiece ?? "-"} {_sliceOp ?? "-"}")); }
            catch (Exception) { }
        }

        private readonly struct HitchTimer : IDisposable
        {
            private readonly ReportPanel _owner;
            private readonly string _piece, _op;
            private readonly long _start;
            internal HitchTimer(ReportPanel owner, string piece, string op)
            {
                _owner = owner; _piece = piece; _op = op;
                _start = Stopwatch.GetTimestamp();
            }
            public void Dispose()
            {
                if (_owner != null)
                    _owner.LogHitch(_piece, _op, (Stopwatch.GetTimestamp() - _start) * 1000d / Stopwatch.Frequency);
            }
        }

        private HitchTimer TimeHitch(string piece, string op) => _hitchLab ? new HitchTimer(this, piece, op) : default;

        // Each queue turn advances ONE hidden tree. Yield at element/texture boundaries.
        // Leave most of the 8 ms for Unity, including layout. Never count intervening frames.
        private bool BuildSlice(ref IEnumerator<(string Piece, string Op)> steps,
            string piece, string op, ref double totalMs)
        {
            long start = Stopwatch.GetTimestamp();
            try
            {
                long now = start;
                while (now - start < Stopwatch.Frequency / 500 && _inFmBudget.HasTime(now))
                {
                    if (!steps.MoveNext())
                    {
                        steps.Dispose();
                        steps = null;
                        return true;
                    }
                    (piece, op) = steps.Current;
                    // Separate large iterator entry points and the first header mount, even on a cold join.
                    if ((_kickRunning && (piece is "scorer" or "goal") &&
                        (piece == "goal" ? _igObject == null : _scorerObject == null || op is "FjPalette" or "FjTab")) ||
                        op is "PublishSlot" or "BuildMore" or "AttachBandHeader" ||
                        (piece == "goal" && op == "BuildBandNames") ||
                        (piece == "pp" && op is "BuildMvp" or "PrepareFirstRow" or "FirstRowText" or "FirstRowBadges") ||
                        (piece == "scorer" && op is "BuildHeroAndTiles" or "CompactDone") ||
                        (op == "CreateDocument" && piece is "goal" or "scorer" or "push" or "pp" or "info")) return false;
                    now = Stopwatch.GetTimestamp();
                }
                return false;
            }
            finally
            {
                double ms = (Stopwatch.GetTimestamp() - start) * 1000d / Stopwatch.Frequency;
                totalMs += ms;
                _slicePiece = piece;
                _sliceOp = op;
                LogHitch(piece, op, ms);
            }
        }

        private void EnqueueBuild(string id, Action build, bool currentOnly = false)
        {
            if (currentOnly && HoldKickBuild(id)) return;
            (_buildQueue ??= new InFmBuildQueue()).EnqueueBuild(id, build, currentOnly ? UnityEngine.Time.frameCount : null);
        }

        private void CheckBuildTime(InFmBuildQueue q)
        {
            // Include JIT, preparation and the queue callback, even when split scopes were each under 8 ms.
            if (!_hitchLab || !q.OverBudget) return;
            if (q.LastId is "push" or "info" or "pp" or "goal" or "scorer" or "warm")
                LogHitch(_slicePiece ?? q.LastId, _sliceOp ?? "PrepareDocument", q.LastMs);
        }

        private void TickBuildQueue()
        {
            MatchPerf.LightFrame();
            var q = _buildQueue;
            if (q == null) return;
            if (q.Count == 0 || _disabled || _open || _ifAside || !Plugin.PanelEnabled.Value)
            {
                if (q.Count != 0) q.Clear();
                if (_hitchProbe != null) CancelFontProbe();
                return;
            }
            try
            {
                _slicePiece = _sliceOp = null;
                int gc2 = GC.CollectionCount(2), gc0 = GC.CollectionCount(0);
                if (!q.RunOne(_inFmBudget.Frame, _inFmBudget)) return;
                CheckBuildTime(q);
                // Count collections in this queue job as well as the elapsed time.
                if (q.OverBudget && InFmPerf.Enabled)
                    Plugin.L.LogInfo(FormattableString.Invariant($"[infm-build] {q.LastId} {q.LastMs:0.00} ms, queued {q.Count}, op {_sliceOp ?? "-"}, gc0 +{GC.CollectionCount(0) - gc0} gc2 +{GC.CollectionCount(2) - gc2}"));
            }
            catch (Exception ex)
            {
                CheckBuildTime(q);
                try { Plugin.L.LogWarning("[infm-build] " + q.LastId + " failed: " + ex.Message); } catch (Exception) { }
            }
            finally
            {
                // Never let another document consume a failed or abandoned builder's font selection.
                _hitchPreparedDocs = null;
            }
        }
    }
}
