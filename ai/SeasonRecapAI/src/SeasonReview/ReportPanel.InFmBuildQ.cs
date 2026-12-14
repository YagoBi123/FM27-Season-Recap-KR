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

        internal bool RunOne(int frame)
        {
            if (_running || _ran == frame) return false;
            // A recurring builder must still have been requested in this frame.
            // One-shot requests (Needed == null) survive until serviced or cleared.
            for (int i = _pending.Count - 1; i >= 0; --i)
                if (_pending[i].Needed is int f && f != frame) _pending.RemoveAt(i);
            if (_pending.Count == 0) return false;
            var job = _pending[0];
            _pending.RemoveAt(0);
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

        private void EnqueueBuild(string id, Action build, bool currentOnly = false) =>
            (_buildQueue ??= new InFmBuildQueue()).EnqueueBuild(id, build, currentOnly ? UnityEngine.Time.frameCount : null);

        private void TickBuildQueue()
        {
            var q = _buildQueue;
            if (q == null || q.Count == 0) return;
            if (_disabled || _open || _ifAside || !Plugin.PanelEnabled.Value) { q.Clear(); return; }
            try
            {
                if (q.RunOne(UnityEngine.Time.frameCount) && q.OverBudget && InFmPerf.Enabled)
                    Plugin.L.LogInfo(FormattableString.Invariant($"[infm-build] {q.LastId} {q.LastMs:0.00} ms, queued {q.Count}"));
            }
            catch (Exception ex)
            {
                try { Plugin.L.LogWarning("[infm-build] " + q.LastId + " failed: " + ex.Message); } catch (Exception) { }
            }
        }
    }
}
