using System;
using System.Collections.Generic;
using System.Diagnostics;

namespace SeasonReview
{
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
            id is "info" or "push" or "pp" or "coin" or "flow" or "lineup" or "subcard" or "othergoal";

        internal bool RunOne(int frame)
        {
            if (_running || _ran == frame) return false;
            // A recurring builder must still have been requested in this frame.
            // One-shot requests (Needed == null) survive until serviced or cleared.
            for (int i = _pending.Count - 1; i >= 0; --i)
                if (_pending[i].Needed is int f && f != frame) _pending.RemoveAt(i);
            if (_pending.Count == 0) return false;
            int index = 0;
            // Only requested-each-frame work can wait. Preserve one-shots, visibility and native UI.
            if (MatchPerf.LightActive && (_deferRefresh = !_deferRefresh))
            {
                while (index < _pending.Count && CanWait(_pending[index].Id, _pending[index].Needed)) ++index;
                if (index == _pending.Count) return false;
            }
            var job = _pending[index];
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
        private InFmBuildQueue _buildQueue;
        private bool _hitchLab;
        private string _slicePiece, _sliceOp;
        private Dictionary<string, long> _hitchLast;

        private void LogHitch(string piece, string op, double ms)
        {
            if (!_hitchLab || ms <= 8d) return;
            long now = Stopwatch.GetTimestamp();
            _hitchLast ??= new Dictionary<string, long>();
            if (_hitchLast.TryGetValue(piece, out long last) && now - last < 5L * Stopwatch.Frequency) return;
            _hitchLast[piece] = now;
            try { Plugin.L.LogInfo(FormattableString.Invariant($"[hitch] {piece} {op} {ms:0.000}")); }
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
                do
                {
                    if (!steps.MoveNext())
                    {
                        steps.Dispose();
                        steps = null;
                        return true;
                    }
                    (piece, op) = steps.Current;
                    // Separate large iterator entry points and the first header mount, even on a cold join.
                    if (op is "PublishSlot" or "BuildMore" or "AttachBandHeader" ||
                        (piece == "goal" && op == "BuildBandNames") || (piece == "cap" && op == "BuildFrame") ||
                        (piece == "pp" && op == "BuildMvp") ||
                        (piece == "scorer" && op is "BuildHeroAndTiles" or "CompactDone") ||
                        (op == "CreateDocument" && piece is "goal" or "scorer" or "push" or "pp")) return false;
                }
                while (Stopwatch.GetTimestamp() - start < Stopwatch.Frequency / 500);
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
            if (q.LastId == "ft") LogHitch("ft", "BuildInFmFt", q.LastMs);
            else if (q.LastId is "push" or "coin" or "pp" or "goal" or "scorer" or "warm")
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
                if (!q.RunOne(UnityEngine.Time.frameCount)) return;
                CheckBuildTime(q);
                if (q.OverBudget && InFmPerf.Enabled)
                    Plugin.L.LogInfo(FormattableString.Invariant($"[infm-build] {q.LastId} {q.LastMs:0.00} ms, queued {q.Count}"));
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
