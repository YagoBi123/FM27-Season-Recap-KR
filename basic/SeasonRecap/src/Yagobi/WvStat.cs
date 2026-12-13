using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Linq;
using Microsoft.Web.WebView2.Core;

namespace Yagobi
{
    /// <summary>
    /// wv-stat-v1 (오버레이 업그레이드 12-13): the [상태] line only had Yagobi.exe's own memory; the screen engine's processes (WebView2:
    /// the main window and every window over FM) were never measured on the PC. Every 2 minutes one '[엔진]' line: how many engine
    /// processes, their private memory together and their CPU over the last 2 minutes (share of the whole PC, all cores).
    /// The process list is asked on the window's thread (the engine wants that); the numbers are read on the watchdog thread.
    /// </summary>
    internal static class WvStat
    {
        internal static CoreWebView2Environment Env;
        private static volatile int[] _pids = new int[0];
        private static volatile string _kinds = "";
        private static readonly Dictionary<int, TimeSpan> Cpu0 = new();
        private static DateTime _at0 = DateTime.MinValue;

        /// <summary>On the window's thread: the engine's current processes.</summary>
        internal static void Refresh()
        {
            try
            {
                var env = Env; if (env == null) return;
                var list = env.GetProcessInfos();
                var pids = new List<int>(); int rend = 0, other = 0;
                foreach (var p in list) { pids.Add(p.ProcessId); if (p.Kind == CoreWebView2ProcessKind.Renderer) rend++; else other++; }
                _pids = pids.ToArray(); _kinds = "화면 " + rend + " · 기타 " + other;
            }
            catch (Exception) { }
        }

        /// <summary>On the watchdog thread: one log line, or null before the first list.</summary>
        internal static string Line()
        {
            try
            {
                var pids = _pids; if (pids.Length == 0) return null;
                long mem = 0; var cpu = new Dictionary<int, TimeSpan>(); int alive = 0;
                foreach (var id in pids)
                {
                    try { using (var p = Process.GetProcessById(id)) { mem += p.PrivateMemorySize64; cpu[id] = p.TotalProcessorTime; alive++; } }
                    catch (Exception) { }
                }
                var now = DateTime.UtcNow; string pct = "";
                lock (Cpu0)
                {
                    if (_at0 != DateTime.MinValue)
                    {
                        double used = 0; foreach (var kv in cpu) if (Cpu0.TryGetValue(kv.Key, out var t0)) used += (kv.Value - t0).TotalMilliseconds;
                        double wall = (now - _at0).TotalMilliseconds * Environment.ProcessorCount;
                        if (wall > 0) pct = " · CPU " + (100 * used / wall).ToString("0.00", CultureInfo.InvariantCulture) + "% (" + (used / Math.Max(1, (now - _at0).TotalSeconds)).ToString("0", CultureInfo.InvariantCulture) + " ms/s)";
                    }
                    Cpu0.Clear(); foreach (var kv in cpu) Cpu0[kv.Key] = kv.Value; _at0 = now;
                }
                return "[엔진] 프로세스 " + alive + " (" + _kinds + ") · 메모리 " + (mem >> 20) + "MB" + pct;
            }
            catch (Exception) { return null; }
        }
    }
}
