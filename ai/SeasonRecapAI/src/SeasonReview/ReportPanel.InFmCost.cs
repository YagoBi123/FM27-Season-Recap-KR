using System;
using System.Diagnostics;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // One optional main-thread probe per loaded core. The loader calls only Update.
    // Flush the preceding interval at the next Update, after deferred Toolkit callbacks.
    internal static class InFmCost
    {
        private static ReportPanel _owner;
        private static InFmCostWindow _minute;
        private static int _epoch, _thread;
        private static long _since, _update, _panel, _external;
        private static bool _insideUpdate, _insideCallback, _complete;
        internal static bool AllOff { get; private set; }
        internal static bool Enabled => _owner != null;

        internal static void Configure(ReportPanel owner, bool enabled, bool allOff)
        {
            if (!enabled) owner = null;
            if (_owner == owner && AllOff == allOff) return;
            ++_epoch;
            _owner?.ResetCostCensus();
            _owner = owner;
            AllOff = allOff;
            _insideUpdate = _insideCallback = _complete = false;
            _update = _panel = _external = 0;
            _thread = Environment.CurrentManagedThreadId;
            _since = Environment.TickCount64;
            if (enabled) (_minute ??= new InFmCostWindow()).Reset();
        }

        internal static void MadePanel() { if (_owner != null) ++_minute.PanelsCreated; }
        internal static void MadeDocument() { if (_owner != null) ++_minute.DocumentsCreated; }

        internal static Scope BeginFrame()
        {
            if (_owner == null) return default;
            if (_complete)
            {
                // Never let a probe failure prevent the real hook from running.
                try
                {
                    double frame = 0;
                    try { frame = Time.unscaledDeltaTime * 1000d; } catch (Exception) { }
                    _minute.Record(_update, _panel, _external, frame);
                    long now = Environment.TickCount64;
                    long age = now - _since;
                    if (age >= 58000) _owner.SampleCostCensus();
                    if (age >= 60000)
                    {
                        try { _owner.PublishCost(_minute, age); }
                        finally
                        {
                            _since = now;
                            _owner.ResetCostCensus();
                            _minute.Reset();
                        }
                    }
                }
                catch (Exception) { }
            }
            _complete = false;
            _update = _panel = _external = 0;
            _insideUpdate = true;
            return new Scope(1);
        }

        internal static Scope Panel() => _insideUpdate ? new Scope(2) : default;

        private static Scope Callback()
        {
            if (_owner == null || _thread != Environment.CurrentManagedThreadId ||
                _insideUpdate || _insideCallback || !_complete) return default;
            _insideCallback = true;
            return new Scope(3);
        }

        // Wrap at registration, never at delivery. This also covers events on a tree
        // constructed before the lab word was added. Keep the existing IL2CPP delegates.
        internal static Action Bind(Action action) => () => { using var cost = Callback(); action(); };
        internal static Action<T> Bind<T>(Action<T> action) => e => { using var cost = Callback(); action(e); };

        internal readonly struct Scope : IDisposable
        {
            private readonly int _kind, _generation;
            private readonly long _start;
            internal Scope(int kind)
            {
                _kind = kind;
                _generation = _epoch;
                _start = Stopwatch.GetTimestamp();
            }
            public void Dispose()
            {
                if (_kind == 0 || _generation != _epoch) return;
                long ticks = Stopwatch.GetTimestamp() - _start;
                if (_kind == 1) { _update = ticks; _insideUpdate = false; _complete = true; }
                else if (_kind == 2) _panel += ticks;
                else { _external += ticks; _insideCallback = false; }
            }
        }
    }

    internal sealed partial class ReportPanel
    {
        // Only registered, published roots. Even a shared or game-themed panel never
        // authorizes a walk above our document. Include hidden and parked descendants.
        private sealed class CostCensus
        {
            internal readonly (GameObject Host, VisualElement Root)[] Roots = new (GameObject, VisualElement)[64];
            internal readonly VisualElement[] Path = new VisualElement[128];
            internal readonly int[] Next = new int[128];
            internal int Count, Index, Depth, Elements, Documents;
            internal bool Partial, Started, Done;
            internal long Ticks;
        }
        private CostCensus _census;

        internal void ResetCostCensus()
        {
            if (_census is not { } c) return;
            Array.Clear(c.Roots);
            Array.Clear(c.Path);
            c.Count = c.Index = c.Depth = c.Elements = c.Documents = 0;
            c.Partial = c.Started = c.Done = false;
            c.Ticks = 0;
        }

        internal void SampleCostCensus()
        {
            var c = _census ??= new CostCensus();
            if (c.Done) return;
            long start = Stopwatch.GetTimestamp();
            try
            {
                if (!c.Started)
                {
                    c.Started = true;
                    foreach (var entry in _docRoots.Values)
                    {
                        try { if (entry.Host == null || entry.Root == null) continue; }
                        catch (Exception) { c.Partial = true; continue; }
                        if (c.Count == c.Roots.Length) { c.Partial = true; break; }
                        c.Roots[c.Count++] = entry;
                    }
                    c.Documents = c.Count;
                }
                // Bound both native calls and wall time. Never enqueue document work
                // or take a build permit for telemetry. Continue on the next turn.
                for (int n = 0; n < 192 && Stopwatch.GetTimestamp() - start < Stopwatch.Frequency / 4000; ++n)
                {
                    if (c.Depth == 0)
                    {
                        if (c.Index == c.Count) { c.Done = true; break; }
                        var entry = c.Roots[c.Index++];
                        if (entry.Host == null) { c.Partial = true; continue; }
                        c.Path[0] = entry.Root;
                        c.Next[0] = 0;
                        ++c.Elements;
                        c.Depth = 1;
                    }
                    int at = c.Depth - 1;
                    var children = c.Path[at].hierarchy;
                    if (c.Next[at] >= children.childCount) { c.Path[--c.Depth] = null; continue; }
                    var child = children.ElementAt(c.Next[at]++);
                    if (child == null || c.Depth >= c.Path.Length) { c.Partial = true; continue; }
                    ++c.Elements;
                    c.Path[c.Depth] = child;
                    c.Next[c.Depth++] = 0;
                }
            }
            catch (Exception) { c.Partial = true; c.Depth = 0; }
            finally { c.Ticks += Stopwatch.GetTimestamp() - start; }
        }

        internal void PublishCost(InFmCostWindow w, long age)
        {
            var c = _census;
            long sum = w.UpdateTicks + w.CallbackTicks;
            long ui = w.PanelTicks + w.CallbackTicks;
            string mode = InFmCost.AllOff ? "off" : "on";
            Plugin.L.LogInfo(FormattableString.Invariant(
                $"[infm-cost] mode={mode} ms={age} frames={w.Frames} sumMs={InFmCostWindow.Ms(sum):0.000} p95Ms={w.P95:0.000} maxMs={InFmCostWindow.Ms(w.MaxTicks):0.000} updateMs={InFmCostWindow.Ms(w.UpdateTicks):0.000} uiMs={InFmCostWindow.Ms(ui):0.000} callbackMs={InFmCostWindow.Ms(w.CallbackTicks):0.000} docs={c.Documents} elements={c.Elements} panelsCreated={w.PanelsCreated} docsCreated={w.DocumentsCreated} frameP50Ms={w.FrameP50:0.00} frameP95Ms={w.FrameP95:0.00} censusMs={InFmCostWindow.Ms(c.Ticks):0.000} partial={(c.Partial || !c.Done ? 1 : 0)}"));
        }

        private bool _costStopped, _costSweep;
        private bool CostSuspended()
        {
            // FM may be on a tactics or team-talk screen across half-time. Do not
            // depend on TickInFm being reached there to notice a change of half.
            if (InFmCost.Enabled && !InFmCost.AllOff && _ifAside && DateTime.UtcNow >= _ifNextSwitch)
            {
                _ifNextSwitch = DateTime.UtcNow.AddSeconds(3);
                try { SyncInFmSwitches(); } catch (Exception) { }
            }
            if (!InFmCost.AllOff) return false;
            if (!_costStopped)
            {
                _costStopped = _costSweep = true;
                _buildQueue?.Clear();
                try { CancelFontProbe(); } catch (Exception) { }
                try { EndKickFixture(); } catch (Exception) { }
                try { Shutdown(); } catch (Exception) { }
                try { HideInFmLineup("off"); } catch (Exception) { }
                try { HideInFmPk("off"); } catch (Exception) { }
                _asideHidden.Clear();
                _asideRestoring = _ifAside = _ifAsideChanged = false;
                _openWhenIdle = false;
                _hovSets.Clear();
                InFmFtWanted = InFmBoardWanted = false;
                try { InFmPushStore.SetState(false, "[]"); } catch (Exception) { }
                _ifNextSwitch = DateTime.UtcNow.AddSeconds(3);
            }
            else if (_docRoots.Count != 0 && (_costSweep || DateTime.UtcNow >= _ifNextSwitch))
            {
                // Destroy is deferred by Unity. On the following frame let go of stale
                // managed roots too, and recover if one of the ordinary disposal paths
                // failed. Only GameObjects allocated by CreateDocumentSteps are here.
                _costSweep = false;
                bool pending = false;
                foreach (var doc in _docRoots.Values)
                {
                    try
                    {
                        if (doc.Host == null) continue;
                        pending = true;
                        UnityEngine.Object.Destroy(doc.Host);
                    }
                    catch (Exception) { pending = true; }
                }
                if (!pending) _docRoots.Clear();
            }
            // Bypass ALL normal ticks, including warm builds, native reads, recap and
            // toasts. Keep the reader, HTTP server, profiler and switch listener alive.
            try { MatchPerf.LightFrame(); } catch (Exception) { }
            var now = DateTime.UtcNow;
            if (now >= _ifNextSwitch || InFmPushStore.PollAsked)
            {
                _ifNextSwitch = now.AddSeconds(3);
                InFmPushStore.PollAsked = false;
                try { SyncInFmSwitches(); } catch (Exception) { }
                if (!InFmCost.AllOff) _costStopped = false;
            }
            return true;
        }
    }
}
