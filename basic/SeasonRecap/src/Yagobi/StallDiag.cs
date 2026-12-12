using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

namespace Yagobi
{
    /// <summary>stall-diag-v1 (12-12, Fable stage 0 of "야고비 더 부드럽게"): the 3–13 s window stalls end on a user
    /// focus/activation event and start without one, so the log must say what the window's thread is waiting for.
    /// Watchdog thread only; nothing here runs on the UI thread or changes behaviour.
    /// - Hitch counts (UI answer delay ≥0.3 / ≥1 / ≥2.5 s), written with the 10-minute [상태] line.
    /// - At a lag over 1 s (once per stall): the UI thread's focus/active/capture windows, the foreground window, and a
    ///   200 ms no-hang ping of every Chrome_WidgetWin window of ours and of the browser processes.
    /// - On recovery: the first message the thread handled afterwards.</summary>
    internal static class StallDiag
    {
        private static int _h03, _h1, _h25; private static double _max;
        internal static uint UiTid;
        [DllImport("kernel32.dll")] private static extern uint GetCurrentThreadId();
        /// <summary>Call on the UI thread.</summary>
        internal static void MarkUi() { UiTid = GetCurrentThreadId(); }

        /// <summary>Called by the watchdog with how long a posted beat waited on the UI thread.</summary>
        internal static void Beat(double secs)
        {
            if (secs >= 0.3) Interlocked.Increment(ref _h03);
            if (secs >= 1) Interlocked.Increment(ref _h1);
            if (secs >= 2.5) Interlocked.Increment(ref _h25);
            if (secs > _max) _max = secs;
        }

        /// <summary>" · 끊김 0.3초+ N · 1초+ N · 2.5초+ N · 최장 X초" since the last call, then reset.</summary>
        internal static string TakeHitches()
        {
            int a = Interlocked.Exchange(ref _h03, 0), b = Interlocked.Exchange(ref _h1, 0), c = Interlocked.Exchange(ref _h25, 0);
            double m = _max; _max = 0;
            return " · 끊김 0.3초+ " + a + " · 1초+ " + b + " · 2.5초+ " + c + " · 최장 " + m.ToString("0.0", CultureInfo.InvariantCulture) + "초";
        }

        [StructLayout(LayoutKind.Sequential)] private struct RECT { public int L, T, R, B; }
        [StructLayout(LayoutKind.Sequential)]
        private struct GUITHREADINFO { public int cbSize; public uint flags; public IntPtr hwndActive, hwndFocus, hwndCapture, hwndMenuOwner, hwndMoveSize, hwndCaret; public RECT rcCaret; }
        [DllImport("user32.dll")] private static extern bool GetGUIThreadInfo(uint tid, ref GUITHREADINFO gi);
        [DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetClassName(IntPtr w, StringBuilder s, int n);
        [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr w, out uint pid);
        [DllImport("user32.dll")] private static extern IntPtr SendMessageTimeout(IntPtr w, uint msg, IntPtr wp, IntPtr lp, uint flags, uint ms, out IntPtr result);
        private delegate bool EnumProc(IntPtr w, IntPtr l);
        [DllImport("user32.dll")] private static extern bool EnumThreadWindows(uint tid, EnumProc f, IntPtr l);
        [DllImport("user32.dll")] private static extern bool EnumChildWindows(IntPtr parent, EnumProc f, IntPtr l);
        [DllImport("user32.dll")] private static extern bool EnumWindows(EnumProc f, IntPtr l);
        [DllImport("user32.dll")] private static extern bool IsWindowVisible(IntPtr w);

        private static string Name(IntPtr h)
        {
            if (h == IntPtr.Zero) return "-";
            var sb = new StringBuilder(64); GetClassName(h, sb, 64); uint pid; GetWindowThreadProcessId(h, out pid);
            string who = pid == (uint)Process.GetCurrentProcess().Id ? "야고비" : ProcName(pid);
            return sb + "@" + who;
        }

        private static string ProcName(uint pid) { try { using (var p = Process.GetProcessById((int)pid)) return p.ProcessName + "#" + pid; } catch (Exception) { return "#" + pid; } }

        /// <summary>One line: focus state of the UI thread + foreground + ping of every Chrome_WidgetWin window we own or the
        /// browser owns (slow ones named). Bounded: at most 40 pings of 200 ms each.</summary>
        internal static string Probe(int browserPid)
        {
            var parts = new List<string>();
            try
            {
                var gi = new GUITHREADINFO { cbSize = Marshal.SizeOf(typeof(GUITHREADINFO)) };
                if (UiTid != 0 && GetGUIThreadInfo(UiTid, ref gi))
                    parts.Add("창 스레드: 활성 " + Name(gi.hwndActive) + " · 포커스 " + Name(gi.hwndFocus) + " · 잡힘 " + Name(gi.hwndCapture) + (gi.flags != 0 ? " · flags 0x" + gi.flags.ToString("X") : ""));
                parts.Add("맨 앞 " + Name(GetForegroundWindow()));
                var hw = new List<IntPtr>(); uint me = (uint)Process.GetCurrentProcess().Id;
                EnumProc child = (w, l) => { var sb = new StringBuilder(32); GetClassName(w, sb, 32); if (sb.ToString().StartsWith("Chrome_WidgetWin", StringComparison.Ordinal) && hw.Count < 40) hw.Add(w); return true; };
                if (UiTid != 0) EnumThreadWindows(UiTid, (w, l) => { EnumChildWindows(w, child, IntPtr.Zero); return true; }, IntPtr.Zero);
                if (browserPid > 0) EnumWindows((w, l) => { uint p; GetWindowThreadProcessId(w, out p); if (p == (uint)browserPid && IsWindowVisible(w)) child(w, l); return true; }, IntPtr.Zero);
                int ok = 0; var slow = new List<string>();
                foreach (var w in hw)
                {
                    var t = Stopwatch.StartNew(); IntPtr r;
                    bool answered = SendMessageTimeout(w, 0, IntPtr.Zero, IntPtr.Zero, 0x0002 /* SMTO_ABORTIFHUNG */, 200, out r) != IntPtr.Zero;
                    if (answered && t.ElapsedMilliseconds < 100) ok++; else slow.Add(Name(w) + (answered ? " " + t.ElapsedMilliseconds + "ms" : " 응답 없음"));
                }
                parts.Add("화면 엔진 창 " + hw.Count + "개 · 바로 응답 " + ok + (slow.Count > 0 ? " · 느림: " + string.Join(", ", slow) : ""));
            }
            catch (Exception e) { parts.Add("확인 실패 " + e.GetType().Name); }
            return string.Join(" · ", parts);
        }
    }
}
