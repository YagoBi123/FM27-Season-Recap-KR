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
    /// Runs on the watchdog thread (Beat alone runs on the UI thread: four counter updates); changes no behaviour.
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

        /// <summary>Called on the UI thread with how long a posted beat waited there (max is a best-effort number).</summary>
        internal static void Beat(double secs)
        {
            if (secs >= 0.3) Interlocked.Increment(ref _h03);
            if (secs >= 1) Interlocked.Increment(ref _h1);
            if (secs >= 2.5) Interlocked.Increment(ref _h25);
            if (secs > _max) _max = secs;
        }

        private static int _wakes, _wakeOk;
        /// <summary>stall-wake-v1: one sent WM_NULL to the window whose beat is late; waits 150 ms at most.
        /// v1b (Fable): no SMTO_ABORTIFHUNG — after ~5 s Windows marks the window hung and that flag would then skip the send, exactly when it is needed.</summary>
        internal static void Wake(IntPtr form)
        {
            try { IntPtr r; Interlocked.Increment(ref _wakes); if (SendMessageTimeout(form, 0, IntPtr.Zero, IntPtr.Zero, 0x0000 /* SMTO_NORMAL */, 150, out r) != IntPtr.Zero) Interlocked.Increment(ref _wakeOk); }
            catch (Exception) { }
        }

        /// <summary>" · 끊김 0.3초+ N · 1초+ N · 2.5초+ N · 최장 X초" since the last call, then reset.</summary>
        internal static string TakeHitches()
        {
            int a = Interlocked.Exchange(ref _h03, 0), b = Interlocked.Exchange(ref _h1, 0), c = Interlocked.Exchange(ref _h25, 0);
            double m = _max; _max = 0;
            return " · 끊김 0.3초+ " + a + " · 1초+ " + b + " · 2.5초+ " + c + " · 최장 " + m.ToString("0.0", CultureInfo.InvariantCulture) + "초"
                + " · 깨움 " + Interlocked.Exchange(ref _wakes, 0) + "(응답 " + Interlocked.Exchange(ref _wakeOk, 0) + ")";
        }

        [StructLayout(LayoutKind.Sequential)] private struct RECT { public int L, T, R, B; }
        [StructLayout(LayoutKind.Sequential)]
        private struct GUITHREADINFO { public int cbSize; public uint flags; public IntPtr hwndActive, hwndFocus, hwndCapture, hwndMenuOwner, hwndMoveSize, hwndCaret; public RECT rcCaret; }
        [DllImport("user32.dll")] private static extern bool GetGUIThreadInfo(uint tid, ref GUITHREADINFO gi);
        [DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetClassName(IntPtr w, StringBuilder s, int n);
        [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr w, out uint pid);
        private delegate bool EnumProc(IntPtr w, IntPtr l);
        [DllImport("user32.dll")] private static extern bool EnumThreadWindows(uint tid, EnumProc f, IntPtr l);
        [DllImport("user32.dll")] private static extern bool EnumChildWindows(IntPtr parent, EnumProc f, IntPtr l);
        [DllImport("user32.dll")] private static extern bool EnumWindows(EnumProc f, IntPtr l);
        [DllImport("user32.dll")] private static extern bool IsWindowVisible(IntPtr w);

        [DllImport("user32.dll", SetLastError = true)] private static extern IntPtr SendMessageTimeout(IntPtr w, uint msg, IntPtr wp, IntPtr lp, uint flags, uint ms, out IntPtr result);
        [DllImport("user32.dll")] private static extern IntPtr GetAncestor(IntPtr w, uint flags);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetWindowText(IntPtr w, StringBuilder s, int n);
        [DllImport("user32.dll")] private static extern bool IsHungAppWindow(IntPtr w);
        private static readonly uint MyPid = (uint)Process.GetCurrentProcess().Id;

        private static string Name(IntPtr h)
        {
            if (h == IntPtr.Zero) return "-";
            var sb = new StringBuilder(64); GetClassName(h, sb, 64); uint pid; GetWindowThreadProcessId(h, out pid);
            return sb + "@" + (pid == MyPid ? "야고비" : ProcName(pid));
        }

        private static string ProcName(uint pid) { try { using (var p = Process.GetProcessById((int)pid)) return p.ProcessName + "#" + pid; } catch (Exception) { return "#" + pid; } }

        // The top form a window sits in (class is the same for all of ours, so the title tells them apart).
        private static string Root(IntPtr w)
        {
            try { var r = GetAncestor(w, 2 /* GA_ROOT */); if (r == IntPtr.Zero || r == w) return ""; var sb = new StringBuilder(48); GetWindowText(r, sb, 48); return " (" + (sb.Length > 0 ? sb.ToString() : "제목 없음") + ")"; }
            catch (Exception) { return ""; }
        }

        private static string Gui(uint tid)
        {
            var gi = new GUITHREADINFO { cbSize = Marshal.SizeOf(typeof(GUITHREADINFO)) };
            if (tid == 0 || !GetGUIThreadInfo(tid, ref gi)) return "?";
            return "활성 " + Name(gi.hwndActive) + " · 포커스 " + Name(gi.hwndFocus) + " · 잡힘 " + Name(gi.hwndCapture) + (gi.flags != 0 ? " · flags 0x" + gi.flags.ToString("X") : "");
        }

        /// <summary>One line: focus state of the UI thread and of the browser's UI thread, the foreground window, and one
        /// 200 ms no-hang ping per window THREAD (a ping measures a thread, not a window; Fable review). Bounded: at most
        /// 8 threads. A ping that our own stalled UI thread answers means it sits in a wait that still takes sent messages.</summary>
        internal static string Probe(int browserPid, IntPtr mainForm)
        {
            var parts = new List<string>();
            try
            {
                parts.Add("창 스레드: " + Gui(UiTid) + (mainForm != IntPtr.Zero && IsHungAppWindow(mainForm) ? " · 윈도우가 '응답 없음'으로 봄" : ""));
                parts.Add("맨 앞 " + Name(GetForegroundWindow()));
                var byThread = new Dictionary<uint, IntPtr>(); uint browserUi = 0;
                EnumProc child = (w, l) => { var sb = new StringBuilder(32); GetClassName(w, sb, 32); if (sb.ToString().StartsWith("Chrome_WidgetWin", StringComparison.Ordinal)) { uint p; uint t = GetWindowThreadProcessId(w, out p); if (t != 0 && !byThread.ContainsKey(t) && byThread.Count < 8) byThread[t] = w; if (browserUi == 0 && p == (uint)browserPid) browserUi = t; } return true; };
                if (UiTid != 0) EnumThreadWindows(UiTid, (w, l) => { if (!byThread.ContainsKey(UiTid)) byThread[UiTid] = w; EnumChildWindows(w, child, IntPtr.Zero); return true; }, IntPtr.Zero);
                if (browserPid > 0) EnumWindows((w, l) => { uint p; GetWindowThreadProcessId(w, out p); if (p == (uint)browserPid) child(w, l); return true; }, IntPtr.Zero);
                if (browserUi != 0) parts.Add("화면 엔진 스레드: " + Gui(browserUi));
                var res = new List<string>();
                foreach (var kv in byThread)
                {
                    var t = Stopwatch.StartNew(); IntPtr r;
                    bool answered = SendMessageTimeout(kv.Value, 0, IntPtr.Zero, IntPtr.Zero, 0x0002 /* SMTO_ABORTIFHUNG */, 200, out r) != IntPtr.Zero;
                    int err = answered ? 0 : Marshal.GetLastWin32Error();
                    res.Add((kv.Key == UiTid ? "창" : kv.Key == browserUi ? "엔진" : Name(kv.Value)) + "#" + kv.Key + Root(kv.Value) + " " + (answered ? t.ElapsedMilliseconds + "ms" : err == 1460 || err == 0 ? "응답 없음" : "창 없어짐(" + err + ")"));
                }
                parts.Add("스레드별 응답: " + string.Join(", ", res));
            }
            catch (Exception e) { parts.Add("확인 실패 " + e.GetType().Name); }
            return string.Join(" · ", parts);
        }
    }

    /// <summary>stall-ab-v1: test switches for the stall hunt, one word per line in %LOCALAPPDATA%\Yagobi\stall-ab.txt.
    /// No file (every user) = nothing changes. Read once at start; the active ones are written to the log.
    ///   nofocus    the main window does not push focus into the page when it comes to the front
    ///   occl       the engine's own window-cover tracking stays on (CalculateNativeWinOcclusion not disabled)
    ///   bg         the three "keep running in the background" engine flags are left out
    ///   nomem      the hidden-window memory saver is off
    ///   keepnote   the player note window is hidden and kept, not closed and made again
    ///   nowake     the watchdog does not send its wake-up message (stall-wake-v1 off)
    ///   loop2      the window thread waits at most 0.1 s per pass (MsgWaitForMultipleObjectsEx + DoEvents) instead of WaitMessage (loop2-v1)
    ///   sizegate   an overlay window changes size at most once per 250 ms</summary>
    internal static class StallLab
    {
        private static HashSet<string> _on;
        internal static bool Has(string key)
        {
            if (_on == null)
            {
                var set = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                try
                {
                    string f = System.IO.Path.Combine(Settings.Folder, "stall-ab.txt");
                    if (System.IO.File.Exists(f)) foreach (var line in System.IO.File.ReadAllLines(f)) { string k = line.Trim(); if (k.Length > 0 && k.Length < 20 && !k.StartsWith("#", StringComparison.Ordinal)) set.Add(k); }
                    if (set.Count > 0) YLog.Write("[시험] 멈춤 시험 스위치: " + string.Join(", ", set));
                }
                catch (Exception) { }
                _on = set;
            }
            return _on.Contains(key);
        }
    }
}
