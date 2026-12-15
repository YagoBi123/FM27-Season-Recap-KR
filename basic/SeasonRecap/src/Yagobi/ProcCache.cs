using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;

namespace Yagobi
{
    /// <summary>proc-cache-v1 (12-15, "야고비 더 부드럽게"): stall-diag-v2 named what the window's thread was busy with during the
    /// bursts of 0.3–2 s hitches (289 in ten minutes on 12-15): the 40 ms overlay timers and the 1 s cover timer asked Windows
    /// "which program owns this window?" and "where is FM's window?" through System.Diagnostics.Process, and every such question
    /// lists EVERY process on the PC (EnumProcesses / NtQuerySystemInformation), on the window's own thread, for each of the five
    /// overlay windows. While FM had no window to find, the 5 s memory was never filled, so each tick listed everything three times.
    /// Here: a program's name comes from its id alone (no listing) and is remembered for 3 s; FM's window is remembered for 5 s when
    /// found and for 2 s when not found.</summary>
    internal static class ProcCache
    {
        [DllImport("kernel32.dll", SetLastError = true)] private static extern IntPtr OpenProcess(uint access, bool inherit, uint pid);
        [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)] private static extern bool QueryFullProcessImageName(IntPtr process, uint flags, StringBuilder name, ref uint size);
        [DllImport("kernel32.dll")] private static extern bool CloseHandle(IntPtr handle);
        [DllImport("user32.dll")] private static extern bool IsWindow(IntPtr window);

        private struct Entry { public string Name; public long At; }
        private static readonly Dictionary<uint, Entry> _names = new Dictionary<uint, Entry>();
        private static readonly object _gate = new object();

        /// <summary>The program's name without ".exe" (what Process.ProcessName gives), or null when Windows will not say.</summary>
        internal static string Name(uint pid)
        {
            if (pid == 0) return null;
            long now = Stopwatch.GetTimestamp();
            lock (_gate)
            {
                Entry e;
                if (_names.TryGetValue(pid, out e) && (now - e.At) < 3 * Stopwatch.Frequency) return e.Name;
            }
            string n = Cheap(pid);
            if (n == null)
            {
                // a protected program: the old way (lists every process), at most once per 3 s per program
                try { using (var p = Process.GetProcessById((int)pid)) n = p.ProcessName; } catch (Exception) { n = null; }
            }
            lock (_gate)
            {
                if (_names.Count > 200) _names.Clear();
                _names[pid] = new Entry { Name = n, At = Stopwatch.GetTimestamp() };
            }
            return n;
        }

        private static string Cheap(uint pid)
        {
            IntPtr h = IntPtr.Zero;
            try
            {
                h = OpenProcess(0x1000 /* PROCESS_QUERY_LIMITED_INFORMATION */, false, pid);
                if (h == IntPtr.Zero) return null;
                var sb = new StringBuilder(1024); uint size = (uint)sb.Capacity;
                if (!QueryFullProcessImageName(h, 0, sb, ref size) || size == 0) return null;
                string file = Path.GetFileName(sb.ToString(0, (int)size));
                if (string.IsNullOrEmpty(file)) return null;
                return file.EndsWith(".exe", StringComparison.OrdinalIgnoreCase) ? file.Substring(0, file.Length - 4) : file;
            }
            catch (Exception) { return null; }
            finally { if (h != IntPtr.Zero) CloseHandle(h); }
        }

        internal static bool IsFmName(string n)
        {
            return n != null && (n.Equals("fm", StringComparison.OrdinalIgnoreCase) || n.StartsWith("FM27", StringComparison.OrdinalIgnoreCase) || n.StartsWith("Football Manager", StringComparison.OrdinalIgnoreCase));
        }

        private static IntPtr _fm; private static long _fmAt; private static bool _fmAsked;
        /// <summary>FM's main window (zero when FM is not running or has no window yet). One listing of the PC's programs per
        /// 5 s while found (sooner when the window is gone), per 2 s while not found.</summary>
        internal static IntPtr FmWindow()
        {
            long now = Stopwatch.GetTimestamp();
            lock (_gate)
            {
                if (_fmAsked)
                {
                    double age = (now - _fmAt) / (double)Stopwatch.Frequency;
                    if (_fm != IntPtr.Zero ? (age < 5 && IsWindow(_fm)) : age < 2) return _fm;
                }
            }
            IntPtr w = IntPtr.Zero;
            try
            {
                // same order as before ("fm", then "FM27", then "Football Manager 27"), but ONE listing instead of three
                var names = new[] { "fm", "FM27", "Football Manager 27" }; int best = names.Length;
                foreach (var p in Process.GetProcesses()) using (p)
                {
                    try
                    {
                        if (best == 0) continue;
                        int rank = Array.FindIndex(names, x => x.Equals(p.ProcessName, StringComparison.OrdinalIgnoreCase));
                        if (rank < 0 || rank >= best) continue;
                        IntPtr h = p.MainWindowHandle; if (h != IntPtr.Zero) { w = h; best = rank; }
                    }
                    catch (Exception) { }
                }
            }
            catch (Exception) { }
            lock (_gate) { _fm = w; _fmAt = Stopwatch.GetTimestamp(); _fmAsked = true; }   // stamped after the listing, so a slow listing is not asked again at once
            return w;
        }
    }
}
