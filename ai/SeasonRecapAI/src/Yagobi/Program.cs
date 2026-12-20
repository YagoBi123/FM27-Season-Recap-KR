using System;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Yagobi
{
    internal static class Program
    {
        [STAThread]
        private static void Main(string[] args)
        {
            // rpt-v1: "--make-report <answer file>" makes the 오류 신고 zip and ends, without a window (the installer CI checks
            // what goes in and that the user name, e-mails and keys are hidden).
            if (args.Length >= 2 && args[0] == "--make-report") { BugReport.Cli(args[1]); return; }
            // Started by the game (older mod versions did that, and Steam passes SteamAppId to everything the
            // game starts): Steam would count this window as part of FM27 and keep the game "running" after
            // it closed. Yagobi starts itself again through Explorer, outside the game, and this copy ends.
            if (StartedByGame() && RestartOutside()) return;
            // auto-update-v1: CI check of the update check and the background download (no window).
            if (args.Length > 0 && args[0] == "--autoupdate-selftest") { Environment.Exit(AutoUpdate.SelfTest(args.Length > 1 ? args[1] : null)); return; }
            WaitForOld(args);   // hang-escape-v1: a restart after a stuck window waits for the old copy to end
            // One window only: a second start brings the first one to the front.
            using (var signal = new EventWaitHandle(false, EventResetMode.AutoReset, "Yagobi.Show.8d3f", out bool first))
            {
                if (!first)
                {
                    signal.Set();
                    return;
                }
                YLog.Write("==== Yagobi 시작 · " + Environment.OSVersion + " · .NET " + Environment.Version + " ====");
                AppDomain.CurrentDomain.UnhandledException += (s, e) => YLog.Write("[치명적 오류] " + e.ExceptionObject);
                Application.ThreadException += (s, e) => YLog.Write("[오류] " + e.Exception);
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                int port = Settings.Port(args);
                YLog.Write("포트 " + port + (args.Length > 0 ? " (실행 인자)" : " (Yagobi.ini 또는 기본값)"));
                var form = new MainForm(port);
                var listener = new Thread(() =>
                {
                    while (signal.WaitOne())
                    {
                        try { if (form.IsHandleCreated) form.BeginInvoke((Action)form.BringToFront2); } catch (Exception) { /* closing */ }
                    }
                }) { IsBackground = true, Name = "Yagobi show" };
                listener.Start();
                Application.AddMessageFilter(new LastMessage());
                StartUiWatchdog(form);
                Application.Run(form);
            }
        }

        /// <summary>v5.18.8: notes in Yagobi.log when the window's thread stops answering for more than 2 seconds (with the
        /// last thing it logged before, so the cause can be found), and a short "alive" line every 10 minutes, so a quiet log
        /// can be told apart from a stuck program.</summary>
        private static void StartUiWatchdog(Form form)
        {
            long beat = DateTime.UtcNow.Ticks; int waiting = 0;
            var ui = Thread.CurrentThread; // v5.19.2: the window's thread, so a stall can name the call it is stuck in
            StallDiag.MarkUi();   // stall-diag-v1
            var dog = new Thread(() =>
            {
                DateTime stallFrom = DateTime.MinValue, lastAlive = DateTime.UtcNow, lastWv = DateTime.UtcNow.AddMinutes(-1.9); string before = ""; int noted = 0; bool stacked = false; int dumps = 0; bool dumped = false; System.Collections.Generic.Dictionary<string, double> cpu0 = null; bool intrLogged = false; bool escaped = false; DateTime escapeAt = DateTime.MinValue; bool probed = false; DateTime lastProbe = DateTime.MinValue;   // stall-diag-v1
                while (true)
                {
                    long slept0 = DateTime.UtcNow.Ticks; Thread.Sleep(500);
                    try
                    {
                        // stall-wake-v1: this thread overslept too → the whole program (or PC) stood still, not the window alone
                        double over = (DateTime.UtcNow.Ticks - slept0) / 1e7; if (over > 2.5) YLog.Write("[멈춤 아님] 야고비 전체(또는 PC)가 " + over.ToString("0.0", CultureInfo.InvariantCulture) + "초 서 있었음 (창만 멈춘 게 아님)");
                        // stall-wake-v1b (Fable): after such a pause the old beat time is stale; without this the same pass logged a false stall (and past 60 s could run the escape)
                        if (over > 2.5) { Interlocked.Exchange(ref beat, DateTime.UtcNow.Ticks); continue; }
                        if (form.IsDisposed) return;
                        if (!form.IsHandleCreated) continue;
                        if (Interlocked.CompareExchange(ref waiting, 1, 0) == 0)
                        {
                            long posted = DateTime.UtcNow.Ticks;
                            try
                            {
                                form.BeginInvoke((Action)(() =>
                                {
                                    long done = DateTime.UtcNow.Ticks;
                                    StallDiag.Beat((done - posted) / 1e7);
                                    Interlocked.Exchange(ref beat, done);
                                    Interlocked.Exchange(ref waiting, 0);
                                }));
                            }
                            catch (Exception)
                            {
                                // A failed post has no pending UI beat. Retry on the next pass.
                                Interlocked.Exchange(ref beat, DateTime.UtcNow.Ticks);
                                Interlocked.Exchange(ref waiting, 0);
                                continue;
                            }
                        }
                        else
                        {
                            try { PostMessage(form.Handle, 0, IntPtr.Zero, IntPtr.Zero); } catch (Exception) { } // v5.19.3: a fresh WM_NULL wakes a WaitMessage that missed the pending work
                            // stall-wake-v1 (12-13): a POSTED message does not end the wait the window sits in during a stall, a SENT one does
                            // (both stalls the 6.0.12 probe caught ended during its ping). So a beat unanswered for half a second gets one sent WM_NULL.
                            if (!StallLab.Has("nowake")) StallDiag.Wake(form.Handle);
                        }
                        var now = DateTime.UtcNow;
                        double lag = (now - new DateTime(Interlocked.Read(ref beat), DateTimeKind.Utc)).TotalSeconds;
                        // stall-diag-v1: at a lag over 1 s, once per hitch and at most every 30 s, what the window's thread waits for
                        //   (a stall already over 2.5 s waits only 10 s, so the second one of a cluster is kept). The probe's own pings can wake the thread,
                        //   so the line says how long the probe took and whether the window answered during it; now and lag are read again after it.
                        if (lag > 1 && !probed && (now - lastProbe).TotalSeconds > (lag > 2.5 ? 10 : 30))
                        {
                            probed = true; lastProbe = now; long beat0 = Interlocked.Read(ref beat); string msg0 = LastMessage.Describe();
                            // stall-diag-v2 (12-15): what the window's thread is running, read BEFORE the probe (its pings can wake a waiting thread).
                            //   The 12-15 log had 289 hitches in 10 min sitting in a timer (0x0113) with nothing to name which one.
                            string at0 = StallLab.Has("nostack") ? "" : UiStackSafe(ui);
                            var pw = Stopwatch.StartNew();
                            string pr = StallDiag.Probe(BrowserPid, form.Handle); pw.Stop();
                            YLog.Write("[끊김] 응답 없이 " + (lag - 0.5).ToString("0.0", CultureInfo.InvariantCulture) + "초 이상 · " + pr + " · 확인 전 " + msg0 + " · 확인 후 " + LastMessage.Describe() + " · 확인에 " + pw.ElapsedMilliseconds + "ms" + (Interlocked.Read(ref beat) != beat0 ? " · 확인하는 사이 창이 돌아옴" : "") + (at0.Length > 0 ? " · 자리 " + at0 : ""));
                            now = DateTime.UtcNow; lag = (now - new DateTime(Interlocked.Read(ref beat), DateTimeKind.Utc)).TotalSeconds;
                        }
                        else if (lag < 0.6) probed = false;
                        if (lag > 2.5)
                        {
                            if (stallFrom == DateTime.MinValue) { stallFrom = now.AddSeconds(-lag); before = YLog.Last ?? ""; int cut = before.IndexOf(" (직전 기록:", StringComparison.Ordinal); if (cut > 0) before = before.Substring(0, cut); noted = 0; stacked = false; dumped = false; }
                            if (lag > 10 && noted == 0) { noted = 1; YLog.Write("[멈춤] 창이 " + lag.ToString("0") + "초째 응답 없음 (직전 기록: " + before + ")"); }
                            if (lag > 4 && !stacked) { stacked = true; cpu0 = CpuNow(); YLog.Write("[멈춤] 멈춘 자리: " + LastMessage.Describe() + " · " + UiOp.Describe() + " · 창 " + MainForm.WinNote + " · " + (StallLab.Has("nostack") ? "" : UiStack(ui))); SysProbe.Start(); }
                            if (lag > 7 && !dumped && dumps < 3) { dumped = true; dumps++; StallDump.Write(); }
                            // hang-escape-v1: a minute without an answer. The screen engine is ended (the window's wait on it ends), then a fresh start.
                            if (lag > 60 && !escaped) { escaped = true; YLog.Write("[멈춤] 60초째 응답 없음 → 화면 엔진을 끝내고 다시 시작"); try { int bp = BrowserPid; if (bp > 0) using (var bpr = Process.GetProcessById(bp)) bpr.Kill(); } catch (Exception) { } escapeAt = now; }
                            if (escaped && escapeAt != DateTime.MinValue && (now - escapeAt).TotalSeconds > 8) { escapeAt = DateTime.MinValue; RestartSelf("창이 화면 엔진을 끝낸 뒤에도 응답 없음"); }
                        }
                        else if (stallFrom != DateTime.MinValue)
                        {
                            YLog.Write("[멈춤] 창이 " + (now - stallFrom).TotalSeconds.ToString("0.0", CultureInfo.InvariantCulture) + "초 멈췄다가 돌아옴 (직전 기록: " + before + ")" + (cpu0 != null ? " · CPU " + CpuDelta(cpu0, CpuNow()) : "") + " · 돌아온 직후 " + LastMessage.Describe());   // stall-diag-v1
                            try
                            {
                                double secs = (now - stallFrom).TotalSeconds; var kn = Intruders.KnownNow();
                                if (!intrLogged) { intrLogged = true; YLog.Write("[멈춤] 야고비 안에 들어온 다른 프로그램: " + (Intruders.Scan().Length > 0 ? string.Join(", ", Intruders.Scan()) : "없음")); }
                                if (secs >= 5 && kn.Length > 0 && form is MainForm mf) form.BeginInvoke((Action)(() => mf.StallHint(secs, kn)));
                            }
                            catch (Exception) { }
                            cpu0 = null;
                            stallFrom = DateTime.MinValue;
                        }
                        if ((now - lastWv).TotalMinutes >= 2)   // wv-stat-v1: the screen engine's processes, memory and CPU
                        {
                            lastWv = now;
                            var wl = WvStat.Line(); if (wl != null) YLog.Write(wl);
                            try { form.BeginInvoke((Action)WvStat.Refresh); } catch (Exception) { }
                        }
                        if ((now - lastAlive).TotalMinutes >= 10)
                        {
                            lastAlive = now;
                            using (var me = Process.GetCurrentProcess()) YLog.Write("[상태] 정상 · 메모리 " + (me.PrivateMemorySize64 >> 20) + "MB · 핸들 " + me.HandleCount + StallDiag.TakeHitches());   // stall-diag-v1
                        }
                    }
                    catch (Exception) { /* closing */ }
                }
            }) { IsBackground = true, Name = "Yagobi watchdog", Priority = ThreadPriority.BelowNormal };
            dog.Start();
        }

        // v5.19.2: Yagobi's window froze for 17-90 s while FM was busy (saving, a day of continue). The stack of the window's
        // thread at that moment shows which call waits on FM, so the next stall names its cause in the log.
        // stall-diag-v2: UiStack for a thread that may be BUSY (not parked in a wait). Suspending a running thread and walking it can,
        // rarely, block on a lock that thread holds, and then the window would stay suspended. So the walk runs on a helper thread;
        // if it is not back in 300 ms the window's thread is resumed from here and the line says so.
        private static string UiStackSafe(Thread ui)
        {
            try
            {
                string res = null; var th = new Thread(() => { res = UiStack(ui); }) { IsBackground = true, Name = "ui-stack" };
                th.Start();
                if (th.Join(300)) return res ?? "?";
#pragma warning disable 618
                try { ui.Resume(); } catch (Exception) { }
#pragma warning restore 618
                return "?못 읽음(300ms)";
            }
            catch (Exception e) { return "?" + e.GetType().Name; }
        }

        private static string UiStack(Thread ui)
        {
            try
            {
#pragma warning disable 618
                StackTrace st;
                ui.Suspend();
                // stall-diag-v2: a thread busy in managed code is only suspended once it reaches a safe point; walking it before that throws
                try { for (int i = 0; i < 100 && (ui.ThreadState & System.Threading.ThreadState.Suspended) == 0; i++) Thread.Sleep(1); st = new StackTrace(ui, false); } finally { ui.Resume(); }
#pragma warning restore 618
                var sb = new System.Text.StringBuilder();
                int n = 0;
                foreach (var f in st.GetFrames() ?? new StackFrame[0])
                {
                    var m = f.GetMethod(); if (m == null) continue;
                    if (sb.Length > 0) sb.Append(" < ");
                    // stall-diag-v2: full type name (a lambda is 'Yagobi.MainForm+<>c.<.ctor>b__1_2', the owner was lost before), the IL offset in
                    // our own code (finds the spot without symbols), and up to 40 frames, ending at the message loop
                    string tn = m.DeclaringType != null ? (m.DeclaringType.FullName ?? m.DeclaringType.Name) : "";
                    sb.Append(tn.StartsWith("System.Windows.Forms.", StringComparison.Ordinal) ? tn.Substring(21) : tn).Append(tn.Length > 0 ? "." : "").Append(m.Name);
                    if (tn.StartsWith("Yagobi", StringComparison.Ordinal)) sb.Append("+").Append(f.GetILOffset());
                    if (++n >= 40 || tn == "System.Windows.Forms.Application") break;
                }
                return sb.ToString();
            }
            catch (Exception e) { return "?" + e.GetType().Name; }
        }

        [DllImport("user32.dll")] private static extern bool PostMessage(IntPtr hwnd, uint msg, IntPtr w, IntPtr l);

        // v5.19.2: CPU seconds of Yagobi, its WebView2 processes and FM, so a stall line says who was busy meanwhile.
        private static System.Collections.Generic.Dictionary<string, double> CpuNow()
        {
            var d = new System.Collections.Generic.Dictionary<string, double>();
            foreach (var name in new[] { "Yagobi", "msedgewebview2", "fm", "FM27" })
            {
                try
                {
                    foreach (var p in Process.GetProcessesByName(name))
                        using (p) { try { string k = name + "#" + p.Id; d[k] = p.TotalProcessorTime.TotalSeconds; } catch (Exception) { } }
                }
                catch (Exception) { }
            }
            return d;
        }
        private static string CpuDelta(System.Collections.Generic.Dictionary<string, double> a, System.Collections.Generic.Dictionary<string, double> b)
        {
            var list = new System.Collections.Generic.List<System.Collections.Generic.KeyValuePair<string, double>>();
            foreach (var kv in b) { a.TryGetValue(kv.Key, out double was); double dlt = kv.Value - was; if (dlt > 0.05) list.Add(new System.Collections.Generic.KeyValuePair<string, double>(kv.Key, dlt)); }
            list.Sort((x, y) => y.Value.CompareTo(x.Value));
            var sb = new System.Text.StringBuilder();
            for (int i = 0; i < list.Count && i < 5; i++) sb.Append(i > 0 ? ", " : "").Append(list[i].Key).Append(' ').Append(list[i].Value.ToString("0.0", CultureInfo.InvariantCulture)).Append('s');
            return sb.Length > 0 ? sb.ToString() : "거의 없음";
        }

        /// <summary>hang-escape-v1: "--after PID" (a copy started by a stuck Yagobi): wait up to 15 s for that copy to end.</summary>
        private static void WaitForOld(string[] args)
        {
            try
            {
                for (int i = 0; i + 1 < args.Length; i++)
                    if (args[i] == "--after" && int.TryParse(args[i + 1], NumberStyles.None, CultureInfo.InvariantCulture, out int pid) && pid != Process.GetCurrentProcess().Id)
                        using (var old = Process.GetProcessById(pid)) old.WaitForExit(15000);
            }
            catch (Exception) { /* already gone */ }
        }

        /// <summary>hang-escape-v1 (idle QA 12-05 13:48: the window waited on the screen engine for minutes, every button and F5
        /// dead): a new copy of Yagobi is started, and this one ends. Once per run. Records are in the engine's storage on disk.</summary>
        internal static void RestartSelf(string why)
        {
            try { using (var me = Process.GetCurrentProcess()) if ((DateTime.Now - me.StartTime).TotalSeconds < 45) { YLog.Write("[멈춤] 방금 시작해서 다시 시작은 안 해요: " + why); return; } } catch (Exception) { }   // never a restart loop
            if (Interlocked.Exchange(ref _restarting, 1) != 0) return;
            try
            {
                YLog.Write("[멈춤] 야고비를 새로 시작해요: " + why);
                var keep = new System.Collections.Generic.List<string>(); var a = Environment.GetCommandLineArgs();
                for (int i = 1; i < a.Length; i++) { if (a[i] == "--after") { i++; continue; } keep.Add(a[i].IndexOf(' ') >= 0 ? "\"" + a[i] + "\"" : a[i]); }
                keep.Add("--after"); keep.Add(Process.GetCurrentProcess().Id.ToString(CultureInfo.InvariantCulture));
                Process.Start(new ProcessStartInfo(Application.ExecutablePath, string.Join(" ", keep)) { UseShellExecute = false, WorkingDirectory = Path.GetDirectoryName(Application.ExecutablePath) });
            }
            catch (Exception e) { YLog.Write("[오류] 새로 시작 실패: " + e.Message); }
            Environment.Exit(0);
        }
        private static int _restarting;
        internal static volatile int BrowserPid;

        private static bool StartedByGame() =>
            !string.IsNullOrEmpty(Environment.GetEnvironmentVariable("SteamAppId")) || !string.IsNullOrEmpty(Environment.GetEnvironmentVariable("SteamGameId"));

        /// <summary>Starts this program again through Explorer (once: a restart within 15 seconds is not repeated).</summary>
        private static bool RestartOutside()
        {
            try
            {
                Directory.CreateDirectory(Settings.Folder);
                string mark = Path.Combine(Settings.Folder, "restart.txt");
                if (File.Exists(mark) && DateTime.UtcNow - File.GetLastWriteTimeUtc(mark) < TimeSpan.FromSeconds(15)) return false;
                File.WriteAllText(mark, DateTime.UtcNow.ToString("o", CultureInfo.InvariantCulture));
                string explorer = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows), "explorer.exe");
                int self = Process.GetCurrentProcess().Id;
                Process.Start(new ProcessStartInfo(File.Exists(explorer) ? explorer : "explorer.exe", "\"" + Application.ExecutablePath + "\"") { UseShellExecute = false });
                // Only hands over once the new copy is really there (up to 4 seconds); otherwise this one stays.
                for (int i = 0; i < 20; i++)
                {
                    Thread.Sleep(200);
                    foreach (var other in Process.GetProcessesByName(Process.GetCurrentProcess().ProcessName))
                        if (other.Id != self)
                        {
                            YLog.Write("게임이 연 창이라 Explorer로 다시 시작 (Steam이 FM27 실행 중으로 잡지 않게)");
                            return true;
                        }
                }
                YLog.Write("[경고] Explorer로 다시 시작하지 못해 이 창을 그대로 씀");
                return false;
            }
            catch (Exception e)
            {
                YLog.Write("[경고] 다시 시작 못 함: " + e.Message);
                return false;
            }
        }
    }

    /// <summary>
    /// Yagobi's own log (%LOCALAPPDATA%\Yagobi\Yagobi.log): start, connection, screen engine problems.
    /// The mod puts it in the "문제 보고" zip. Kept small: over 256 KB it becomes Yagobi.1.log.
    /// </summary>
    /// <summary>v5.19.3 test: when the window has been stuck for 7 s, small minidumps (thread stacks only, no page memory)
    /// of Yagobi and its WebView2 processes go to %LOCALAPPDATA%\Yagobi\dumps, so the native call it waits in can be
    /// read. At most 3 per run, and the folder keeps only the newest 12 files.</summary>
    /// <summary>legends QA 12-03 (jacob: "다른 사람들도 어떤 어플이랑 문제 생길 수 있잖아"): programs that put their own DLLs into
    /// Yagobi (document DRM, bank keyboard security, screen recorders, game overlays). The stall of 12-03 was Fasoo DRM's
    /// f_sps.dll holding the WebView2 browser's drawing; Yagobi now names such a program when the window stalls.</summary>
    internal static class Intruders
    {
        private static readonly string[][] Known =
        {
            new[] { "\\fasoo", "Fasoo DRM (문서 보안)" }, new[] { "f_sps.dll", "Fasoo DRM (문서 보안)" }, new[] { "\\markany", "MarkAny DRM (문서 보안)" },
            new[] { "\\softcamp", "SoftCamp DRM (문서 보안)" }, new[] { "\\documentsafer", "Document SAFER (문서 보안)" }, new[] { "\\somansa", "Somansa (정보 유출 방지)" },
            new[] { "\\ahnlab\\safe transaction", "AhnLab Safe Transaction (금융 보안)" }, new[] { "\\nprotect", "nProtect (금융 보안)" }, new[] { "\\touchen", "TouchEn nxKey (키보드 보안)" },
            new[] { "\\raonsecure", "RaonSecure (키보드 보안)" }, new[] { "\\ipinside", "IPinside (금융 보안)" }, new[] { "\\wizvera", "Wizvera (금융 보안)" },
            new[] { "rtsshooks", "RivaTuner / MSI Afterburner (FPS 표시)" }, new[] { "graphics-hook", "OBS 게임 캡처" }, new[] { "\\overwolf", "Overwolf" },
            new[] { "discordhook", "Discord 오버레이" }, new[] { "\\razer", "Razer 오버레이" }, new[] { "fpsrunner", "FPS 측정 프로그램" }, new[] { "bandicam", "Bandicam 녹화" },
        };
        private static string[] _cache;
        /// <summary>Third-party DLLs inside this process (not Windows, .NET, WebView2 or Yagobi), known ones by name.</summary>
        public static string[] Scan()
        {
            if (_cache != null) return _cache;
            var found = new System.Collections.Generic.List<string>();
            try
            {
                string win = (Environment.GetFolderPath(Environment.SpecialFolder.Windows) ?? "C:\\Windows").ToLowerInvariant(), mine = AppDomain.CurrentDomain.BaseDirectory.ToLowerInvariant();
                using (var me = Process.GetCurrentProcess())
                    foreach (ProcessModule m in me.Modules)
                    {
                        string p = (m.FileName ?? "").ToLowerInvariant();
                        if (p.Length == 0 || p.StartsWith(win, StringComparison.Ordinal) || p.StartsWith(mine, StringComparison.Ordinal) || p.Contains("\\microsoft") || p.Contains("\\dotnet\\") || p.Contains("webview2")) continue;
                        string name = null;
                        foreach (var k in Known) if (p.Contains(k[0])) { name = k[1]; break; }
                        if (name == null) { try { var v = m.FileVersionInfo; name = !string.IsNullOrWhiteSpace(v.ProductName) ? v.ProductName.Trim() : !string.IsNullOrWhiteSpace(v.CompanyName) ? v.CompanyName.Trim() : null; } catch (Exception) { } name = (name ?? Path.GetFileNameWithoutExtension(p)) + " ?"; }
                        string item = name + " · " + Path.GetFileName(p);
                        if (!found.Contains(item)) found.Add(item);
                    }
            }
            catch (Exception) { }
            _cache = found.ToArray();
            return _cache;
        }
        /// <summary>Only the known troublemakers (the "?" ones are just listed in the log).</summary>
        public static string[] KnownNow() { var r = new System.Collections.Generic.List<string>(); foreach (var x in Scan()) { string n = x.Substring(0, x.IndexOf(" · ", StringComparison.Ordinal)); if (!n.EndsWith(" ?", StringComparison.Ordinal) && !r.Contains(n)) r.Add(n); } return r.ToArray(); }
    }
    /// <summary>legends QA 12-03 (after Fasoo was removed the window still stopped for 8-11 s while FM advanced, and screen
    /// captures of the whole PC came back black meanwhile): while Yagobi's window is stuck, checks whether the rest of the PC
    /// is stuck too. The taskbar (Explorer), FM's window and Windows' screen composition (DwmFlush) are each timed on their
    /// own thread, so the log says whether Yagobi alone waits or the whole screen of the PC stood still.</summary>
    internal static class SysProbe
    {
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern IntPtr FindWindow(string cls, string title);
        [DllImport("user32.dll")] private static extern IntPtr SendMessageTimeout(IntPtr w, uint msg, IntPtr wp, IntPtr lp, uint flags, uint ms, out IntPtr result);
        [DllImport("user32.dll")] private static extern bool IsHungAppWindow(IntPtr w);
        [DllImport("user32.dll")] private static extern IntPtr GetDC(IntPtr w);
        [DllImport("user32.dll")] private static extern int ReleaseDC(IntPtr w, IntPtr dc);
        [DllImport("gdi32.dll")] private static extern uint GetPixel(IntPtr dc, int x, int y);
        [DllImport("dwmapi.dll")] private static extern int DwmFlush();
        private static int _busy;
        private static string Timed(Func<string> f, int limitMs)
        {
            string r = null; var sw = Stopwatch.StartNew();
            var t = new Thread(() => { try { r = f(); } catch (Exception e) { r = "오류 " + e.GetType().Name; } }) { IsBackground = true };
            t.Start();
            if (!t.Join(limitMs)) return limitMs / 1000 + "초 넘게 멈춤";
            return (r ?? "") + " " + sw.ElapsedMilliseconds + "ms";
        }
        public static void Start()
        {
            if (Interlocked.Exchange(ref _busy, 1) == 1) return;
            new Thread(() =>
            {
                try
                {
                    var parts = new System.Collections.Generic.List<string>();
                    IntPtr tray = FindWindow("Shell_TrayWnd", null);
                    parts.Add("작업표시줄 " + Timed(() => tray == IntPtr.Zero ? "없음" : SendMessageTimeout(tray, 0, IntPtr.Zero, IntPtr.Zero, 0, 6000, out _) != IntPtr.Zero ? "응답" : "응답 없음", 6500));
                    IntPtr fm = IntPtr.Zero;
                    try { foreach (var n in new[] { "fm", "FM27" }) foreach (var p in Process.GetProcessesByName(n)) using (p) if (fm == IntPtr.Zero) fm = p.MainWindowHandle; } catch (Exception) { }
                    parts.Add("FM 창 " + (fm == IntPtr.Zero ? "없음" : Timed(() => (IsHungAppWindow(fm) ? "멈춤표시 " : "") + (SendMessageTimeout(fm, 0, IntPtr.Zero, IntPtr.Zero, 0, 6000, out _) != IntPtr.Zero ? "응답" : "응답 없음"), 6500)));
                    parts.Add("화면 합성 " + Timed(() => DwmFlush() == 0 ? "정상" : "오류", 6500));
                    parts.Add("화면 읽기 " + Timed(() => { IntPtr dc = GetDC(IntPtr.Zero); try { GetPixel(dc, 1, 1); } finally { ReleaseDC(IntPtr.Zero, dc); } return "정상"; }, 6500));
                    YLog.Write("[멈춤] PC 전체 확인: " + string.Join(" · ", parts));
                }
                catch (Exception e) { YLog.Write("[멈춤] PC 전체 확인 실패: " + e.Message); }
                finally { Interlocked.Exchange(ref _busy, 0); }
            }) { IsBackground = true, Name = "Yagobi sysprobe" }.Start();
        }
    }
    internal static class StallDump
    {
        [DllImport("dbghelp.dll", SetLastError = true)] private static extern bool MiniDumpWriteDump(IntPtr process, uint pid, Microsoft.Win32.SafeHandles.SafeFileHandle file, uint type, IntPtr exc, IntPtr user, IntPtr cb);
        [DllImport("kernel32.dll", SetLastError = true)] private static extern IntPtr CreateToolhelp32Snapshot(uint flags, uint pid);
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] private static extern bool Process32FirstW(IntPtr snap, ref PE32 e);
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] private static extern bool Process32NextW(IntPtr snap, ref PE32 e);
        [DllImport("kernel32.dll")] private static extern bool CloseHandle(IntPtr h);
        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        private struct PE32 { public uint dwSize, cntUsage, th32ProcessID; public IntPtr th32DefaultHeapID; public uint th32ModuleID, cntThreads, th32ParentProcessID; public int pcPriClassBase; public uint dwFlags; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string szExeFile; }

        public static void Write()
        {
            try
            {
                string dir = Path.Combine(Settings.Folder, "dumps");
                Directory.CreateDirectory(dir);
                string stamp = DateTime.Now.ToString("HHmmss");
                var me = Process.GetCurrentProcess();
                var pids = new System.Collections.Generic.List<int> { me.Id };
                // WebView2 processes are children (browser) and grandchildren (renderer, gpu...) of Yagobi.
                var parent = new System.Collections.Generic.Dictionary<int, int>(); var exe = new System.Collections.Generic.Dictionary<int, string>();
                IntPtr snap = CreateToolhelp32Snapshot(2, 0);
                if (snap != IntPtr.Zero && snap != (IntPtr)(-1))
                {
                    try
                    {
                        var e = new PE32 { dwSize = (uint)Marshal.SizeOf(typeof(PE32)) };
                        if (Process32FirstW(snap, ref e)) do { parent[(int)e.th32ProcessID] = (int)e.th32ParentProcessID; exe[(int)e.th32ProcessID] = e.szExeFile; } while (Process32NextW(snap, ref e));
                    }
                    finally { CloseHandle(snap); }
                }
                foreach (var kv in parent)
                {
                    if (!exe.TryGetValue(kv.Key, out string n) || !n.StartsWith("msedgewebview2", StringComparison.OrdinalIgnoreCase)) continue;
                    int up = kv.Value, hops = 0;
                    while (up != 0 && up != me.Id && hops++ < 3 && parent.TryGetValue(up, out int next)) up = next;
                    if (up == me.Id) pids.Add(kv.Key);
                }
                try { foreach (var n in new[] { "fm", "FM27" }) foreach (var p in Process.GetProcessesByName(n)) using (p) pids.Add(p.Id); } catch (Exception) { } // legends 12-03: FM's threads too, to see whether the game waits on the same thing
                var sb = new System.Text.StringBuilder();
                foreach (int pid in pids)
                {
                    try
                    {
                        using (var p = Process.GetProcessById(pid))
                        {
                            string file = Path.Combine(dir, stamp + "-" + p.ProcessName + "-" + pid + ".dmp");
                            using (var fs = new FileStream(file, FileMode.Create, FileAccess.Write))
                            {
                                // Normal | HandleData | UnloadedModules | ThreadInfo
                                bool ok = MiniDumpWriteDump(p.Handle, (uint)pid, fs.SafeFileHandle, 0x0 | 0x4 | 0x20 | 0x1000, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero);
                                sb.Append(ok ? "" : "!").Append(p.ProcessName).Append('#').Append(pid).Append(' ');
                            }
                        }
                    }
                    catch (Exception e) { sb.Append("!" + pid + ":" + e.GetType().Name + " "); }
                }
                try
                {
                    var files = new DirectoryInfo(dir).GetFiles("*.dmp");
                    Array.Sort(files, (a, b) => b.LastWriteTimeUtc.CompareTo(a.LastWriteTimeUtc));
                    for (int i = 12; i < files.Length; i++) try { files[i].Delete(); } catch (Exception) { }
                }
                catch (Exception) { }
                YLog.Write("[멈춤] 덤프 저장 " + stamp + ": " + sb.ToString().Trim());
            }
            catch (Exception e) { YLog.Write("[멈춤] 덤프 실패: " + e.Message); }
        }
    }

    internal static class YLog
    {
        private static readonly object Gate = new object();
        /// <summary>The last line written: the UI watchdog names it when the window stalls.</summary>
        public static volatile string Last = "";

        public static void Write(string line)
        {
            try
            {
                lock (Gate)
                {
                    Directory.CreateDirectory(Settings.Folder);
                    string file = Path.Combine(Settings.Folder, "Yagobi.log");
                    // v5.18.8: a failed roll-over (another program has the old log open) no longer stops all logging.
                    try
                    {
                        if (File.Exists(file) && new FileInfo(file).Length > 256 * 1024)
                        {
                            string old = Path.Combine(Settings.Folder, "Yagobi.1.log");
                            if (File.Exists(old)) File.Delete(old);
                            File.Move(file, old);
                        }
                    }
                    catch (Exception) { }
                    var bytes = new System.Text.UTF8Encoding(false).GetBytes(DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss.fff", CultureInfo.InvariantCulture) + " " + line + "\r\n");
                    using (var fs = new FileStream(file, FileMode.Append, FileAccess.Write, FileShare.ReadWrite | FileShare.Delete)) fs.Write(bytes, 0, bytes.Length);
                    Last = line;
                }
            }
            catch (Exception) { /* a diagnostic only */ }
        }
    }

    /// <summary>Window place and the dashboard port, kept in %LOCALAPPDATA%\Yagobi.</summary>
    internal static class Settings
    {
        public static readonly string Folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Yagobi");

        /// <summary>--port N, else Yagobi.ini beside the program (the installer writes it), else 27027.</summary>
        public static int Port(string[] args)
        {
            for (int i = 0; i + 1 < args.Length; i++)
                if (args[i] == "--port" && int.TryParse(args[i + 1], NumberStyles.None, CultureInfo.InvariantCulture, out var p) && p >= 1024 && p <= 65535)
                    return p;
            try
            {
                string ini = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Yagobi.ini");
                if (File.Exists(ini))
                    foreach (var line in File.ReadAllLines(ini))
                    {
                        var parts = line.Split('=');
                        if (parts.Length == 2 && parts[0].Trim().Equals("Port", StringComparison.OrdinalIgnoreCase)
                            && int.TryParse(parts[1].Trim(), NumberStyles.None, CultureInfo.InvariantCulture, out var p) && p >= 1024 && p <= 65535)
                            return p;
                    }
            }
            catch (Exception) { }
            return 27027;
        }

        private static string PlaceFile => Path.Combine(Folder, "window.txt");
        private static string FrameFile => Path.Combine(Folder, "titlebar.txt");

        /// <summary>Yagobi's own top bar in place of the Windows title bar (on unless switched off in the tray menu).</summary>
        public static bool OwnTitleBar
        {
            get { try { return !File.Exists(FrameFile) || File.ReadAllText(FrameFile).Trim() != "0"; } catch (Exception) { return true; } }
            set { try { Directory.CreateDirectory(Folder); File.WriteAllText(FrameFile, value ? "1" : "0"); } catch (Exception) { } }
        }

        private static string TrayFile => Path.Combine(Folder, "tray.txt");
        private static string FmStartFile => Path.Combine(Folder, "fm-start.txt");

        /// <summary>v5.18.1: the mod opens Yagobi when FM27 starts (off unless switched on in Yagobi's settings).</summary>
        public static bool FmStart
        {
            get { try { return File.Exists(FmStartFile) && File.ReadAllText(FmStartFile).Trim() == "1"; } catch (Exception) { return false; } }
            set { try { Directory.CreateDirectory(Folder); File.WriteAllText(FmStartFile, value ? "1" : "0"); } catch (Exception) { } }
        }
        private static string HotKeysFile => Path.Combine(Folder, "hotkeys.txt");

        /// <summary>v5.19: the two keys that work everywhere (also inside the game), as "Ctrl+Shift+Y"; changed in Yagobi's shortcut window.</summary>
        public static string HotKey(string name, string fallback)
        {
            try
            {
                if (File.Exists(HotKeysFile))
                    foreach (var line in File.ReadAllLines(HotKeysFile))
                    {
                        int eq = line.IndexOf('=');
                        if (eq > 0 && line.Substring(0, eq).Trim() == name) return line.Substring(eq + 1).Trim();
                    }
            }
            catch (Exception) { }
            return fallback;
        }

        public static void SetHotKeys(string move, string hide)
        {
            try { Directory.CreateDirectory(Folder); File.WriteAllLines(HotKeysFile, new[] { "move=" + move, "hide=" + hide }); } catch (Exception) { }
        }

        /// <summary>"Ctrl+Shift+Y" as RegisterHotKey's modifiers and key: at least Ctrl or Alt, and one letter, digit or F1-F12.</summary>
        public static bool ParseHotKey(string text, out uint modifiers, out uint key)
        {
            modifiers = 0; key = 0;
            if (string.IsNullOrWhiteSpace(text)) return false;
            foreach (var raw in text.Split('+'))
            {
                string part = raw.Trim().ToUpperInvariant();
                if (part == "CTRL") modifiers |= 0x0002;
                else if (part == "ALT") modifiers |= 0x0001;
                else if (part == "SHIFT") modifiers |= 0x0004;
                else if (part.Length == 1 && ((part[0] >= 'A' && part[0] <= 'Z') || (part[0] >= '0' && part[0] <= '9'))) key = part[0];
                else if (part.Length >= 2 && part[0] == 'F' && int.TryParse(part.Substring(1), NumberStyles.None, CultureInfo.InvariantCulture, out int f) && f >= 1 && f <= 12) key = (uint)(0x70 + f - 1);
                else return false;
            }
            return key != 0 && (modifiers & 0x0003) != 0;
        }
        private static string TrayTipFile => Path.Combine(Folder, "tray-tip.txt");

        /// <summary>Closing the window keeps Yagobi in the notification area (on unless switched off there).</summary>
        public static bool Tray
        {
            get { try { return !File.Exists(TrayFile) || File.ReadAllText(TrayFile).Trim() != "0"; } catch (Exception) { return true; } }
            set { try { Directory.CreateDirectory(Folder); File.WriteAllText(TrayFile, value ? "1" : "0"); } catch (Exception) { } }
        }

        /// <summary>The "still running" note is shown once.</summary>
        public static bool TrayTipSeen
        {
            get { try { return File.Exists(TrayTipFile); } catch (Exception) { return true; } }
            set { try { Directory.CreateDirectory(Folder); File.WriteAllText(TrayTipFile, "1"); } catch (Exception) { } }
        }

        public static Rectangle? LoadPlace(out bool maximized)
        {
            maximized = false;
            try
            {
                if (!File.Exists(PlaceFile)) return null;
                var v = File.ReadAllText(PlaceFile).Trim().Split(',');
                if (v.Length < 5) return null;
                int x = int.Parse(v[0], CultureInfo.InvariantCulture), y = int.Parse(v[1], CultureInfo.InvariantCulture);
                int w = int.Parse(v[2], CultureInfo.InvariantCulture), h = int.Parse(v[3], CultureInfo.InvariantCulture);
                maximized = v[4] == "1";
                var place = new Rectangle(x, y, w, h);
                // Only if it is still on a screen (a monitor may have been unplugged).
                foreach (var screen in Screen.AllScreens)
                    if (screen.WorkingArea.IntersectsWith(place) && w >= 600 && h >= 400) return place;
            }
            catch (Exception) { }
            return null;
        }

        public static void SavePlace(Rectangle place, bool maximized)
        {
            try
            {
                Directory.CreateDirectory(Folder);
                File.WriteAllText(PlaceFile, string.Join(",", place.X, place.Y, place.Width, place.Height, maximized ? 1 : 0));
            }
            catch (Exception) { }
        }
    }

    internal sealed partial class MainForm : Form
    {
        private readonly int _port;
        private readonly string _home;
        private readonly WebView2 _web;
        private readonly System.Windows.Forms.Timer _retry = new System.Windows.Forms.Timer { Interval = 2000 };
        private bool _ready, _onDashboard, _checking, _mini;
        private bool _deskMini;
        private Size _deskRestore;
        [DllImport("user32.dll", EntryPoint = "ReleaseCapture")] private static extern bool DeskReleaseCapture();
        [DllImport("user32.dll", EntryPoint = "PostMessageW", ExactSpelling = true)] private static extern bool DeskPost(IntPtr h, uint m, IntPtr w, IntPtr l);
        private Point? _deskSaved;
        private int _deskSaveId;
        private async void DeskSave(bool flush = false)
        {
            if (!_mini || !_deskMini || WindowState != FormWindowState.Normal) return;
            int id = ++_deskSaveId;
            try
            {
                // One trailing sample, even when a DPI change produces several ResizeEnds.
                // The explicit mini exit must still write before the dashboard navigates.
                if (!flush && !StallLab.Has("mininodelay")) await Task.Delay(120);
                if (id != _deskSaveId || IsDisposed || Disposing || !_mini || !_deskMini ||
                    WindowState != FormWindowState.Normal || _deskSaved == Location) return;
                var place = Location;
                await _web.CoreWebView2.ExecuteScriptAsync("window.__y7Windows&&window.__y7Windows.miniPlace(" +
                    place.X.ToString(CultureInfo.InvariantCulture) + "," + place.Y.ToString(CultureInfo.InvariantCulture) + ")");
                if (id == _deskSaveId) _deskSaved = place;
            }
            catch (Exception) { }
        }
        private void DeskMini(string message)
        {
            if (!_mini) return;
            if (message == "mini:y7bar") { ++_deskSaveId; _deskSaved = null; _deskMini = true; return; }
            if (!_deskMini) return;
            if (message == "mini:y7grab")
            {
                // The native move loop belongs to our form only. No game input or FM handle.
                // Never nest a synchronous modal move loop inside message dispatch.
                // Pack signed screen coordinates for monitors left of or above primary.
                if (GetAsyncKeyState(0x01) >= 0 || WindowState != FormWindowState.Normal) return;
                var pt = Cursor.Position;
                DeskReleaseCapture();
                DeskPost(Handle, 0x00A1, new IntPtr(2), new IntPtr((pt.X & 0xffff) | (pt.Y << 16)));
                return; // WM_EXITSIZEMOVE raises ResizeEnd, the single save point.
            }
            if (message.StartsWith("mini:y7place:", StringComparison.Ordinal))
            {
                var xy = message.Split(':');
                if (xy.Length == 4 && int.TryParse(xy[2], out int x) && int.TryParse(xy[3], out int y) &&
                    x >= -100000 && x <= 100000 && y >= -100000 && y <= 100000)
                {
                    Rectangle work = Screen.FromPoint(new Point(x, y)).WorkingArea;
                    Location = new Point(Math.Max(work.Left, Math.Min(x, work.Right - Width)), Math.Max(work.Top, Math.Min(y, work.Bottom - Height)));
                }
                return;
            }
            if (message == "mini:y7fold" && _deskRestore.IsEmpty)
            {
                _deskRestore = Size; MinimumSize = Size.Empty;
                Size = new Size((int)Math.Ceiling(216 * DeviceDpi / 96f), (int)Math.Ceiling(32 * DeviceDpi / 96f));
            }
            else if (message == "mini:y7open" || message == "mini:y7off")
            {
                if (!_deskRestore.IsEmpty)
                {
                    MinimumSize = _tiny ? new Size(240, 120) : new Size(300, 360);
                    var work = Screen.FromControl(this).WorkingArea;
                    Bounds = new Rectangle(Math.Max(work.Left,Math.Min(Left,work.Right-_deskRestore.Width)),
                        Math.Max(work.Top,Math.Min(Top,work.Bottom-_deskRestore.Height)),_deskRestore.Width,_deskRestore.Height);
                    _deskRestore = Size.Empty;
                }
                if (message == "mini:y7off") _deskMini = false;
            }
        }
        private void DeskSettings()
        {
            if (IsDisposed || Disposing || !IsHandleCreated) return;
            try { BeginInvoke((Action)(() => {
                try
                {
                    if (!Visible) Show();
                    if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
                    Activate();
                    if (_web != null && _web.CoreWebView2 != null) _web.CoreWebView2.ExecuteScriptAsync("window.YG&&window.YG.openSettings&&window.YG.openSettings('match')");
                }
                catch (Exception) { }
            })); } catch (Exception) { }
        }
        /// <summary>off-view-v1: the dashboard page is up, from FM or from a kept snapshot (FM off).</summary>
        private bool OnPage { get { return _onDashboard || _offline; } }
        // Mini window see-through level (the page asks for it; 1 = solid). Only the mini window uses it.
        private double _miniOpacity = 1.0;
        private Rectangle _normalPlace;
        private FormWindowState _normalState;
        // The icon beside the clock: closing the window leaves Yagobi running there, like a messenger.
        private NotifyIcon _tray;
        private bool _quit;
        // No Windows title bar: the page's own top bar is the place to drag the window by (the page marks it
        // with "app-region: drag", which also gives the double-click to maximise and the snap to screen edges).
        // The left, right and bottom edges keep their ordinary resize borders. Read once at start.
        private readonly bool _frameless = Settings.OwnTitleBar;

        [StructLayout(LayoutKind.Sequential)]
        private struct RECT { public int Left, Top, Right, Bottom; }
        [DllImport("user32.dll")] private static extern int GetSystemMetrics(int index);
        [DllImport("user32.dll")] private static extern bool SetWindowPos(IntPtr window, IntPtr after, int x, int y, int cx, int cy, uint flags);
        [DllImport("user32.dll")] private static extern bool IsZoomed(IntPtr window);
        [DllImport("user32.dll")] private static extern bool ShowWindow(IntPtr window, int command);
        [DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] private static extern bool GetWindowRect(IntPtr window, out RECT rect);
        [DllImport("user32.dll")] private static extern bool IsWindowVisible(IntPtr window);

        // win-v2: the FM ↔ 야고비 window pairing (layer above FM, FM to the front, 진행) lives in WinDirector.cs; its rules
        // are in WinRules.cs.
        private static string ProcName(IntPtr w)
        {
            try { GetWindowThreadProcessId(w, out uint pid); return ProcCache.Name(pid) ?? "?"; } catch (Exception) { return "?"; }   // proc-cache-v1
        }
        private volatile bool _kbdWant;
        // v5.19 📌 (jacob: "야고비 맨 위로 고정할 수 있는 버튼"): the page sends pin:1 / pin:0 once when the button is pressed
        // (and once when the page loads with it on). Windows keeps a topmost window on top by itself, so nothing re-applies it
        // on a timer. While pinned, the window switching (layer / FM front / glue) leaves the z-order alone.
        private bool _pin;
        private void SetPin(bool on)
        {
            if (_pin == on) return;
            _pin = on;
            if (on && Layered) { WinEndLayer(); FadeStop(); WinTell("", true); }
            if (!_mini) TopMost = on;
            YLog.Write(on ? "📌 야고비 창을 맨 위에 고정" : "📌 맨 위 고정 풀기");
        }

        // v5.18.5: a 3D clip starts. Drop the pop, and when the user was in Yagobi between clips, hand the focus back to FM
        // (allowed: Yagobi is the window in front then), so the clip and FM's keys (space) work without a click.
        [DllImport("user32.dll")] private static extern bool SetForegroundWindow(IntPtr window);
        [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr window, out uint processId);
        private static bool IsFm(IntPtr w)
        {
            try
            {
                if (w == IntPtr.Zero) return false;
                GetWindowThreadProcessId(w, out uint pid);
                return ProcCache.IsFmName(ProcCache.Name(pid));   // proc-cache-v1
            }
            catch (Exception) { return false; }
        }
        [DllImport("user32.dll")] private static extern bool IsIconic(IntPtr window);
        [DllImport("user32.dll")] private static extern bool IsHungAppWindow(IntPtr window);
        [DllImport("user32.dll")] private static extern bool IsWindow(IntPtr window);
        // v5.18.8: the game's window, remembered for 5 seconds. Looking it up lists every process on the PC, and the
        // 1-second timers did that on the window's own thread all the time.
        private static IntPtr FmWindow()
        {
            return ProcCache.FmWindow();   // proc-cache-v1: one shared memory with the overlay windows, "not found" remembered for 2 s
        }
        // Game overlays (Xbox Game Bar, NVIDIA, Razer, Logitech, FPS counters) take the front window without being an app the
        // user went to: they never count as "another app in front".
        internal static bool IsOverlayApp(IntPtr w)
        {
            string n = ProcName(w).ToLowerInvariant();
            if (n.StartsWith("gamebar") || n == "nvidia overlay" || n.Contains("ingameoverlay") || n == "logioverlay" || n == "fpsrunner" || n == "shellexperiencehost" || n == "startmenuexperiencehost" || n == "searchhost" || n == "gameoverlayui" || n == "remoting_desktop" || n == "hncupdatetray"
                || n == "screenclippinghost" || n == "snippingtool" || n == "sharex" || n == "lightshot" || n == "greenshot" || n == "screensketch" || n == "picpick" || n == "alcapture") return true; // v5.19.2: a screen-capture tool's full-screen layer hid the panels in jacob's captures // remoting_desktop: Chrome Remote Desktop (watching from a phone) took the front at half time; hncupdatetray: Hancom updater's invisible window took the input focus
            // v5.18.7: Steam's toasts and its in-game overlay run in steamwebhelper. Took the front at half time and stopped the swap
            // for the whole second half (jacob, 웨스트햄 match). A small Steam window counts as an overlay; the full Steam client does not.
            if (n == "steamwebhelper") { try { if (!IsWindowVisible(w) || !GetWindowRect(w, out RECT r)) return true; return (r.Right - r.Left) < GetSystemMetrics(0) * 0.6 || (r.Bottom - r.Top) < GetSystemMetrics(1) * 0.6; } catch (Exception) { return true; } }
            return false;
        }
        private static bool IsMine(IntPtr w)
        {
            try { GetWindowThreadProcessId(w, out uint pid); return pid == (uint)System.Diagnostics.Process.GetCurrentProcess().Id; } catch (Exception) { return false; }
        }
        // v5.19.1 (jacob: "다른 프로그램들이랑 문제가 … 다른사람들도 문제생기면 어케"): on other people's PCs any program can
        // take the front window without being an app the user went to. Besides the known names (IsOverlayApp), a front window
        // that is invisible, tiny, a tool window, click-through or never-activate is a focus stealer: FM still counts as the
        // window in front, and the switch takes the focus back. A normal window of another app is still the user's choice.
        internal static string StealerKind(IntPtr w)
        {
            if (w == IntPtr.Zero) return null;
            // v5.19.2 (jacob: "어느 순간 두 개 말고 다른 걸 못 켜"): Alt+Tab's switcher, Task View and the taskbar belong to
            // explorer and are the user choosing a window; counting them as a focus stealer made the 3D switch force FM back
            // (with an Alt tap that ended Alt+Tab), so only FM and Yagobi could be picked.
            if (ProcName(w).Equals("explorer", StringComparison.OrdinalIgnoreCase)) return null;
            if (IsOverlayApp(w)) return "overlay";
            try
            {
                if (!IsWindowVisible(w)) return "invisible";
                if (GetWindowRect(w, out RECT r) && ((r.Right - r.Left) <= 40 || (r.Bottom - r.Top) <= 40)) return "tiny";
                int ex = GetWindowLong(w, -20); // GWL_EXSTYLE
                if ((ex & 0x80) != 0) return "tool";                                   // WS_EX_TOOLWINDOW
                if ((ex & 0x80000) != 0 && (ex & 0x20) != 0) return "clickthrough";    // WS_EX_LAYERED + WS_EX_TRANSPARENT
                if ((ex & 0x08000000) != 0) return "noactivate";                       // WS_EX_NOACTIVATE
            }
            catch (Exception) { }
            return null;
        }
        internal static bool IsStealer(IntPtr w) => w != IntPtr.Zero && !IsFm(w) && !IsMine(w) && StealerKind(w) != null;
        internal static string ProcOf(IntPtr w) => ProcName(w);

        [DllImport("user32.dll")] private static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
        [DllImport("user32.dll")] private static extern bool AttachThreadInput(uint from, uint to, bool attach);
        [DllImport("user32.dll")] private static extern bool BringWindowToTop(IntPtr window);
        [DllImport("kernel32.dll")] private static extern uint GetCurrentThreadId();
        // Brings target to the front and checks it got there. Windows only lets the front app hand the focus over, so when
        // another window holds it the tries step up: plain, then an Alt tap (Windows then allows the next call), then joining
        // the input of the window in front. Tries at 0, 150, 400 and 900 ms; the result goes to SwitchStats and the log.
        [DllImport("user32.dll")] private static extern short GetAsyncKeyState(int key);
        private static bool UserSwitching() => GetAsyncKeyState(0x12) < 0 || GetAsyncKeyState(0x5B) < 0 || GetAsyncKeyState(0x5C) < 0 || GetAsyncKeyState(0x09) < 0;
        private System.Windows.Forms.Timer _ffTimer;
        private void ForceFront(IntPtr target, string what, Action<bool> done = null)
        {
            try { _ffTimer?.Stop(); } catch (Exception) { }
            if (target == IntPtr.Zero) { done?.Invoke(false); return; }
            int[] at = { 0, 150, 400, 900 }; int i = 0; var t0 = DateTime.UtcNow; IntPtr blocker = IntPtr.Zero;
            Func<bool> attempt = () =>
            {
                var fg = GetForegroundWindow();
                if (fg == target) return true;
                if (UserSwitching()) return false; // Alt/Win held (Alt+Tab, Win+Tab): never tap Alt or pull focus under the user's hands
                if (fg != IntPtr.Zero && fg != Handle && !IsFm(fg)) blocker = fg;
                try
                {
                    if (i >= 1 && !IsFm(target) && !IsFm(fg)) { keybd_event(0x12, 0, 0, UIntPtr.Zero); keybd_event(0x12, 0, 2, UIntPtr.Zero); } // VK_MENU down, up · alt-tap-fm-v1: never when FM is the target or in front (a synthetic Alt reaching FM can open its quit dialog mid-match)
                    if (i >= 2 && fg != IntPtr.Zero)
                    {
                        uint ft = GetWindowThreadProcessId(fg, out _), me = GetCurrentThreadId();
                        if (ft != 0 && ft != me && !IsHungAppWindow(target) && !IsHungAppWindow(fg) && AttachThreadInput(me, ft, true)) { try { SetWindowPos(target, IntPtr.Zero, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x4000); SetForegroundWindow(target); } finally { AttachThreadInput(me, ft, false); } }
                    }
                    SetForegroundWindow(target);
                }
                catch (Exception) { }
                return GetForegroundWindow() == target;
            };
            if (attempt()) { SwitchStats.Ok(what, 0, IntPtr.Zero); done?.Invoke(true); return; }
            _ffTimer = new System.Windows.Forms.Timer { Interval = at[1] };
            _ffTimer.Tick += (s, e) =>
            {
                i++;
                bool ok = attempt();
                if (ok) { _ffTimer.Stop(); SwitchStats.Ok(what, i, blocker); done?.Invoke(true); return; }
                if (i >= at.Length - 1)
                {
                    _ffTimer.Stop();
                    int streak = SwitchStats.Fail(what, blocker != IntPtr.Zero ? blocker : GetForegroundWindow());
                    if (streak >= 2) SwitchNotice(blocker != IntPtr.Zero ? blocker : GetForegroundWindow());
                    done?.Invoke(false);
                    return;
                }
                _ffTimer.Interval = Math.Max(50, at[i + 1] - at[i]);
            };
            _ffTimer.Start();
        }
        // Two switches in a row failed: a small notice in Yagobi names the program that took the focus, with a tip.
        private void SwitchNotice(IntPtr w)
        {
            try
            {
                string n = ProcName(w), k = StealerKind(w) ?? "app";
                if (_web != null && _web.CoreWebView2 != null) _web.CoreWebView2.ExecuteScriptAsync("if(window.ySwitchFail)ySwitchFail('" + Js(n) + "','" + Js(k) + "');");
            }
            catch (Exception) { }
        }
        /// <summary>After a stall of 5 s or more: tells the page which known program sits inside Yagobi, so it can say so.</summary>
        internal void StallHint(double secs, string[] names)
        {
            try { if (_web != null && _web.CoreWebView2 != null) _web.CoreWebView2.ExecuteScriptAsync("if(window.yStallHint)yStallHint(" + ((int)secs).ToString(CultureInfo.InvariantCulture) + ",['" + string.Join("','", Array.ConvertAll(names, Js)) + "']);"); } catch (Exception) { }
        }
        // 설정 > 문제 진단: overlay and focus-stealing programs running now, the ones seen taking the focus, and how the switch went.
        /// <summary>zip-del-btn-v1 (12-05 FM코리아 "누르는 버튼없고 수작업"): a ZIP install has no 설치·관리 program, so the
        /// delete button runs uninstall.ps1 (the one install.ps1 put next to Yagobi.exe, else the copy built into Yagobi.exe)
        /// in a window that shows the choice and asks once more (y). Same targets as 설치·관리's 제거.</summary>
        private static bool StartZipUninstall(bool all)
        {
            try
            {
                string script = System.IO.Path.Combine(AppContext.BaseDirectory, "uninstall.ps1");
                string temp = System.IO.Path.Combine(System.IO.Path.GetTempPath(), "yagobi-uninstall.ps1");
                using (var res = typeof(Program).Assembly.GetManifestResourceStream("uninstall.ps1"))
                {
                    if (res != null) { using (var file = System.IO.File.Create(temp)) res.CopyTo(file); script = temp; }
                    else if (System.IO.File.Exists(script)) { System.IO.File.Copy(script, temp, true); script = temp; }
                    else return false;
                }
                string args = "-NoProfile -ExecutionPolicy Bypass -File \"" + script + "\" " + (all ? "-All" : "-Keep");
                System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo("powershell.exe", args) { UseShellExecute = true, WorkingDirectory = System.IO.Path.GetTempPath() });
                YLog.Write("야고비 삭제 (zip 설치): 삭제 창을 열고 야고비를 닫음" + (all ? " (싹 다)" : " (기록 남기고)"));
                return true;
            }
            catch (Exception error) { YLog.Write("[오류] zip 삭제 창 열기 실패: " + error.Message); return false; }
        }
        /// <summary>v5.20.1 (jacob "프로그램으로도 쉽게 삭제"): 설정 → 🗑️ 야고비 삭제 opens the 설치·관리 program's 제거 screen
        /// (it removes Yagobi, the mod and the shortcuts; saves and BepInEx stay), then Yagobi closes so its files are free.</summary>
        private void StartUninstall(bool all)
        {
            string reply = "nomanager";
            YStat.RestoreForUninstall();   // 🧪 Yagobi Stat: never leave a changed simatch.fmf behind
            try
            {
                string manager = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Yagobi", "Yagobi-Setup.exe");
                if (System.IO.File.Exists(manager))
                {
                    System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(manager, all ? "--uninstall --all" : "--uninstall") { UseShellExecute = true, WorkingDirectory = System.IO.Path.GetTempPath() });
                    reply = "ok";
                    YLog.Write("야고비 삭제: 설치·관리 제거 화면을 열고 야고비를 닫음" + (all ? " (기록까지 모두)" : " (프로그램만)"));
                }
                else if (StartZipUninstall(all)) reply = "ok";
                else YLog.Write("야고비 삭제: 설치·관리 프로그램이 없어 직접 지우는 방법을 안내");
            }
            catch (Exception error) { reply = "fail"; YLog.Write("[오류] 야고비 삭제 화면 열기 실패: " + error.Message); }
            try { if (_web != null && _web.CoreWebView2 != null) _web.CoreWebView2.ExecuteScriptAsync("if(window.yUninstall)yUninstall('" + reply + "');"); } catch (Exception) { }
            if (reply == "ok")
            {
                var t = new System.Windows.Forms.Timer { Interval = 1500 };
                t.Tick += (s, e) => { t.Stop(); t.Dispose(); _autoOff = true; _quit = true; Close(); };
                t.Start();
            }
        }

        /// <summary>fb-v1 🐞 피드백: a PNG of Yagobi's own page (never the rest of the screen) for the report zip. The game mod
        /// moves it from %LOCALAPPDATA%\Yagobi\feedback into the zip; the page learns through yFbShot when it is written.</summary>
        private async void FeedbackShot(string id)
        {
            if (id == null || !System.Text.RegularExpressions.Regex.IsMatch(id, "^fb[0-9a-z]{4,16}$")) return;
            bool ok = false;
            try
            {
                if (_web == null || _web.CoreWebView2 == null) return;
                string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Yagobi", "feedback");
                Directory.CreateDirectory(dir);
                using (var fs = new FileStream(Path.Combine(dir, id + ".png"), FileMode.Create, FileAccess.Write))
                    await _web.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, fs);
                ok = true;
            }
            catch (Exception e) { YLog.Write("[알림] 피드백 화면 캡처 실패: " + e.Message); }
            try { if (_web != null && _web.CoreWebView2 != null) await _web.CoreWebView2.ExecuteScriptAsync("if(window.yFbShot)yFbShot('" + Js(id) + "','" + (ok ? "ok" : "no") + "');"); } catch (Exception) { }
        }

        /// <summary>rpt-v1 🐞 오류 신고: "kind␟from␟shot␟view␟note␟page" from the page (or the waiting page, or the tray).
        /// Captures Yagobi's own page first when asked (the page hides its popup for that moment and shows it again on
        /// yFbShot('mk')), makes the zip off the window's thread, shows it in Explorer and opens the filled-in GitHub form.
        /// The page learns the result through yFbMade({...}).</summary>
        private string _reportFile, _reportIssue;
        private bool _reportBusy;
        private async void ReportMake(string rest)
        {
            if (_reportBusy) return;
            _reportBusy = true;
            try
            {
                var p = (rest ?? "").Split(new[] { '\u001f' }, 6);
                string kind = p[0], from = p.Length > 1 ? p[1] : "app", view = p.Length > 3 ? p[3] : "", note = p.Length > 4 ? p[4] : "", page = p.Length > 5 ? p[5] : "";
                if (note.Length > 4000) note = note.Substring(0, 4000);
                if (view.Length > 80) view = view.Substring(0, 80);
                byte[] png = null;
                if (p.Length > 2 && p[2] == "1" && _web != null && _web.CoreWebView2 != null)
                {
                    try { using (var ms = new MemoryStream()) { await _web.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, ms); png = ms.ToArray(); } }
                    catch (Exception e) { YLog.Write("[알림] 오류 신고 화면 캡처 실패: " + e.Message); }
                }
                Script("if(window.yFbShot)yFbShot('mk','" + (png != null ? "ok" : "no") + "');");
                var r = await Task.Run(() => BugReport.Make(kind, note, page, view, png, from));
                _reportFile = r.Ok ? r.File : null;
                _reportIssue = r.Issue;
                if (r.Ok) BugReport.Reveal(r.File);
                BugReport.Open(r.Issue);
                Script("if(window.yFbMade)yFbMade({ok:" + (r.Ok ? "true" : "false") + ",name:'" + Js(r.Name) + "',shown:'" + Js(r.Shown) + "',shot:" + (r.Shot ? "true" : "false")
                    + ",dump:" + (r.Dump ? "true" : "false") + ",count:" + r.Count + ",why:'" + Js(r.Why) + "'});");
            }
            catch (Exception e) { YLog.Write("[오류] 오류 신고: " + e.Message); Script("if(window.yFbMade)yFbMade({ok:false,why:'파일을 만들다 문제가 생겼어요'});"); }
            finally { _reportBusy = false; }
        }

        private void Script(string js)
        {
            try { if (_web != null && _web.CoreWebView2 != null) _web.CoreWebView2.ExecuteScriptAsync(js); } catch (Exception) { }
        }

        /// <summary>bk-auto-v1: the page's per-save snapshot ("folder\nname\njson") as a .json.gz next to the FM saves
        /// (문서\Sports Interactive\Football Manager 27\야고비 백업\&lt;세이브&gt;), so it survives a wiped Yagobi folder.
        /// Written off the window's thread; the newest 6 files of each save are kept.</summary>
        private void BackupFile(string rest)
        {
            int a = rest.IndexOf('\n'), b = a < 0 ? -1 : rest.IndexOf('\n', a + 1);
            if (b < 0) return;
            string folder = SafeName(rest.Substring(0, a)), name = SafeName(rest.Substring(a + 1, b - a - 1)), json = rest.Substring(b + 1);
            Task.Run(() =>
            {
                try
                {
                    string dir = Path.Combine(BackupRoot(), folder);
                    Directory.CreateDirectory(dir);
                    string file = Path.Combine(dir, name + ".json.gz"), tmp = file + ".tmp";
                    using (var fs = new FileStream(tmp, FileMode.Create, FileAccess.Write))
                    using (var gz = new System.IO.Compression.GZipStream(fs, System.IO.Compression.CompressionLevel.Optimal))
                    using (var w = new StreamWriter(gz, new System.Text.UTF8Encoding(false)))
                        w.Write(json);
                    json = null;   // bk-mem-v1: let the store copy go now, not whenever the next big GC comes
                    if (File.Exists(file)) File.Delete(file);
                    File.Move(tmp, file);
                    var all = new DirectoryInfo(dir).GetFiles("*.json.gz");
                    Array.Sort(all, (x, y) => y.LastWriteTimeUtc.CompareTo(x.LastWriteTimeUtc));
                    for (int i = 6; i < all.Length; i++) { try { all[i].Delete(); } catch (Exception) { } }
                    YLog.Write("자동 백업 파일: " + folder + "\\" + name + " (" + (new FileInfo(file).Length / 1024) + " KB)");
                }
                catch (Exception e) { YLog.Write("[알림] 백업 파일 저장 실패: " + e.Message); }
                finally
                {
                    // bk-mem-v1 (PC check 12-04: Yagobi.exe 36 -> 40 MB after the first backup): the JSON (several MB, large-object heap)
                    // and the GZip buffers stay in the working set until a full GC. A backup is rare (start + season), so compact once here.
                    json = null;
                    try { System.Runtime.GCSettings.LargeObjectHeapCompactionMode = System.Runtime.GCLargeObjectHeapCompactionMode.CompactOnce; GC.Collect(2, GCCollectionMode.Forced, true, true); } catch (Exception) { }
                }
            });
        }
        /// <summary>tl-lib-v1 원터치: "name\nbase64" = a tactic file that FM itself made (shipped in mod-taclib.js) → 문서\Sports Interactive\
        /// Football Manager 27\tactics\name.fmf, for the user to load with FM's own 불러오기. Only files that start with FM's tactic header
        /// ("\x02\x01afe.") and are small; only names that start with "야고비 "; written as .tmp then moved. Nothing is sent to FM.</summary>
        private void TacticFile(string rest)
        {
            int a = rest.IndexOf('\n');
            string raw = a < 0 ? "" : rest.Substring(0, a), b64 = a < 0 ? "" : rest.Substring(a + 1);
            Task.Run(() =>
            {
                bool ok = false; string msg = "";
                try
                {
                    string name = SafeName(raw);
                    byte[] bytes = null; try { bytes = Convert.FromBase64String(b64); } catch (FormatException) { bytes = null; }
                    if (!name.StartsWith("야고비 ", StringComparison.Ordinal)) msg = "야고비 파일이 아니에요";
                    else if (bytes == null || bytes.Length < 200 || bytes.Length > 16384 || bytes[0] != 2 || bytes[1] != 1 || bytes[2] != (byte)'a' || bytes[3] != (byte)'f' || bytes[4] != (byte)'e' || bytes[5] != (byte)'.') msg = "전술 파일 모양이 아니에요";
                    else
                    {
                        string docs = Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments);
                        string fm = string.IsNullOrEmpty(docs) ? null : Path.Combine(docs, "Sports Interactive", "Football Manager 27");
                        if (fm == null || !Directory.Exists(fm)) msg = "FM27 문서 폴더를 못 찾았어요";
                        else
                        {
                            string dir = Path.Combine(fm, "tactics"); Directory.CreateDirectory(dir);
                            string file = Path.Combine(dir, name + ".fmf"), tmp = file + ".tmp";
                            File.WriteAllBytes(tmp, bytes);
                            if (File.Exists(file)) File.Delete(file);
                            File.Move(tmp, file);
                            ok = true; msg = file;
                            YLog.Write("원터치 전술 파일: " + name + ".fmf (" + bytes.Length + " B)");
                        }
                    }
                }
                catch (Exception e) { msg = "파일 저장 실패: " + e.Message; YLog.Write("[알림] 원터치 전술 파일 실패: " + e.Message); }
                string js = "if(window.yTacFmf)yTacFmf(" + (ok ? "true" : "false") + ",'" + Js(raw) + "','" + Js(msg) + "');";
                try { BeginInvoke((Action)(() => { try { if (_web != null && _web.CoreWebView2 != null) _web.CoreWebView2.ExecuteScriptAsync(js); } catch (Exception) { } })); } catch (Exception) { }
            });
        }
        private static string SafeName(string s)
        {
            foreach (char c in Path.GetInvalidFileNameChars()) s = s.Replace(c, ' ');
            s = s.Trim().Trim('.').Trim();
            if (s.Length > 60) s = s.Substring(0, 60).Trim();
            return s.Length == 0 ? "save" : s;
        }
        private static string BackupRoot()
        {
            string docs = Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments);
            string fm = string.IsNullOrEmpty(docs) ? null : Path.Combine(docs, "Sports Interactive", "Football Manager 27");
            return Path.Combine(fm != null && Directory.Exists(fm) ? fm : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Yagobi"), "야고비 백업");
        }
        // recappost-v1: the folder the last recap pictures went into (only a folder this window made under the downloads folder).
        private string _rcLastDir;
        private void RecapFolderOpen()
        {
            try { string dir = _rcLastDir; if (string.IsNullOrEmpty(dir) || !Directory.Exists(dir)) return; Process.Start(new ProcessStartInfo("explorer.exe", "\"" + dir + "\"") { UseShellExecute = false }); }
            catch (Exception e) { YLog.Write("[알림] 리캡 폴더 열기 실패: " + e.Message); }
        }
        private void BackupOpen()
        {
            try { string root = BackupRoot(); Directory.CreateDirectory(root); Process.Start(new ProcessStartInfo("explorer.exe", "\"" + root + "\"") { UseShellExecute = false }); }
            catch (Exception e) { YLog.Write("[알림] 백업 폴더 열기 실패: " + e.Message); }
        }

        private void ReportDiag()
        {
            try
            {
                var run = new System.Collections.Generic.SortedSet<string>(StringComparer.OrdinalIgnoreCase);
                foreach (var pr in System.Diagnostics.Process.GetProcesses())
                    using (pr) { try { string n = pr.ProcessName ?? ""; if (SwitchStats.Known(n) != null) run.Add(n); } catch (Exception) { } }
                var fm = FmWindow();
                string json = SwitchStats.Json(run, fm != IntPtr.Zero, Settings.Folder);
                if (_web != null && _web.CoreWebView2 != null) _web.CoreWebView2.ExecuteScriptAsync("if(window.yDiag)yDiag(" + json + ");");
            }
            catch (Exception e) { YLog.Write("[알림] 문제 진단 실패: " + e.Message); }
        }
        // v5.18.6: a short fade for the FM/Yagobi swap. Fade(to, ms, done) runs on the UI thread; a newer fade cancels the
        // older one (its done is skipped). After a fade out, done moves the window and the opacity goes back to full,
        // so the window is never left see-through. Mini mode keeps its own opacity and never fades.
        private System.Windows.Forms.Timer _fadeTimer;
        private Action _fadeDone;
        private double _fadeFrom, _fadeTo;
        private DateTime _fadeAt;
        private int _fadeMs;
        private void FadeStart() { if (_mini) return; FadeStop(); try { Opacity = 0.0; } catch (Exception) { } }
        private void FadeStop() { try { _fadeTimer?.Stop(); } catch (Exception) { } _fadeDone = null; if (!_mini) try { if (Opacity < 1.0) Opacity = 1.0; } catch (Exception) { } }
        private void Fade(double to, int ms, Action done)
        {
            try { _fadeTimer?.Stop(); } catch (Exception) { }
            if (_mini) { _fadeDone = null; done?.Invoke(); return; }
            _fadeDone = done; _fadeFrom = Opacity; _fadeTo = to; _fadeAt = DateTime.UtcNow; _fadeMs = Math.Max(1, ms);
            if (_fadeTimer == null)
            {
                _fadeTimer = new System.Windows.Forms.Timer { Interval = 15 };
                _fadeTimer.Tick += (s, e) =>
                {
                    double k = Math.Min(1.0, (DateTime.UtcNow - _fadeAt).TotalMilliseconds / _fadeMs);
                    k = 1 - (1 - k) * (1 - k); // ease out
                    try { Opacity = _fadeFrom + (_fadeTo - _fadeFrom) * k; } catch (Exception) { k = 1; }
                    if (k < 1) return;
                    _fadeTimer.Stop();
                    var d = _fadeDone; _fadeDone = null;
                    try { d?.Invoke(); } catch (Exception ex) { YLog.Write("[알림] 창 전환 마무리 실패: " + ex.Message); }
                    try { if (Opacity < 1.0) Opacity = 1.0; } catch (Exception) { }
                };
            }
            _fadeTimer.Start();
        }

        // v5.19.2 (jacob: "최대화도 이상하다 · 누르면 렉"): a maximise was first drawn at the work-area size and only a second
        // later stretched over the taskbar by CoverTick, so the page laid out twice and the window visibly jumped. Cover
        // right away instead, before the first paint at the maximised size.
        private bool _coverQueued;
        protected override void OnSizeChanged(EventArgs e)
        {
            base.OnSizeChanged(e);
            try
            {
                if (_covered || _mini || _coverQueued || WindowState != FormWindowState.Maximized || !IsHandleCreated) return;
                _coverQueued = true;
                BeginInvoke((Action)(() => { _coverQueued = false; if (_coverTries >= 99 && !_wasNormal) { _wasNormal = true; } CoverTick(); }));
            }
            catch (Exception) { _coverQueued = false; }
        }

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            // Ask Windows to work the frame out again, now without the title bar.
            if (_frameless) { try { SetWindowPos(Handle, IntPtr.Zero, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0004 | 0x0010 | 0x0020); } catch (Exception) { } }
            // Ctrl+Shift+Y anywhere (also inside the game): move the panel over the match. Taken by another program = no shortcut.
            try { _coverTimer = new System.Windows.Forms.Timer { Interval = 1000 }; _coverTimer.Tick += (s2, e2) => { if (_addonKey != null) AddonWatch(); CoverTick(); }; _coverTimer.Start(); } catch (Exception) { }
            // 🧪 Yagobi Stat: a pick made while FM runs goes in once FM is closed (checked every 5 s, off the window's thread).
            try { _ysTimer = new System.Windows.Forms.Timer { Interval = 5000 }; _ysTimer.Tick += (s2, e2) => { if (YStat.Want != null) YStatSoon(true); }; _ysTimer.Start(); } catch (Exception) { }
            // v5.17.3: Ctrl+Shift+H hides or shows the panel over the match (for the tactics screen, team talks, menus).
            // v5.19: both can be changed in Yagobi's shortcut window (kept in hotkeys.txt).
            RegisterHotKeys();
        }

        private string _moveKey = "Ctrl+Shift+Y", _hideKey = "Ctrl+Shift+H", _hotKeyTaken = "";

        private void RegisterHotKeys()
        {
            try { UnregisterHotKey(Handle, MoveHotKey); UnregisterHotKey(Handle, HideHotKey); } catch (Exception) { }
            _moveKey = Settings.HotKey("move", "Ctrl+Shift+Y");
            _hideKey = Settings.HotKey("hide", "Ctrl+Shift+H");
            var taken = new System.Collections.Generic.List<string>();
            foreach (var (id, name, text, fallback) in new[] { (MoveHotKey, "move", _moveKey, "Ctrl+Shift+Y"), (HideHotKey, "hide", _hideKey, "Ctrl+Shift+H") })
            {
                try
                {
                    if (!Settings.ParseHotKey(text, out uint mods, out uint key)) Settings.ParseHotKey(fallback, out mods, out key);
                    if (!RegisterHotKey(Handle, id, mods | 0x4000, key)) { taken.Add(name); YLog.Write("[알림] 단축키 " + text + "를 다른 프로그램이 쓰고 있어요"); }
                }
                catch (Exception) { }
            }
            _hotKeyTaken = string.Join(",", taken);
        }

        private System.Windows.Forms.Timer _ysTimer;
        private int _ysBusy;
        private string _ysLast;
        /// <summary>Applies a waiting Yagobi Stat pick (when FM is closed) on a worker thread, then tells the page.</summary>
        private void YStatSoon(bool tick)
        {
            if (Interlocked.CompareExchange(ref _ysBusy, 1, 0) != 0) return;
            Task.Run(() =>
            {
                string json = null;
                try { if (tick) { if (!YStat.Pending) return; YStat.Tick(); } json = YStat.Json(); } catch (Exception error) { YLog.Write("[Yagobi Stat] 확인 실패: " + error.Message); }   // nothing waiting = no process list, no report
                finally { Interlocked.Exchange(ref _ysBusy, 0); }
                if (json == null || (tick && json == _ysLast)) return;
                _ysLast = json;
                try { BeginInvoke((Action)(() => { try { if (_web != null && _web.CoreWebView2 != null) _web.CoreWebView2.ExecuteScriptAsync("if(window.yYStat)yYStat(" + json + ");"); } catch (Exception) { } })); } catch (Exception) { }
            });
        }

        private void ReportHotKeys()
        {
            try { if (_web != null && _web.CoreWebView2 != null) _web.CoreWebView2.ExecuteScriptAsync("if(window.yHotkeys)yHotkeys('" + Js(_moveKey) + "','" + Js(_hideKey) + "','" + Js(_hotKeyTaken) + "');"); } catch (Exception) { }
        }

        // v5.18.7 (jacob: "전체화면인데 밑에 남는거"): maximised, Yagobi fills the work area, which leaves out the taskbar. With FM
        // full screen behind it the taskbar is hidden, so a strip of FM showed under Yagobi. v5.18.8: maximised Yagobi always
        // covers the whole monitor like FM's borderless full screen (same frame overhang as Windows uses). Restore down or a
        // move makes it an ordinary window; maximising again covers again.
        private System.Windows.Forms.Timer _coverTimer;
        private bool _covered, _wasNormal;
        private int _coverTries;
        private Rectangle _preCover;
        private RECT _coverRect;
        [DllImport("user32.dll", EntryPoint = "ClientToScreen")] private static extern bool ClientToScreen(IntPtr window, ref Point point);
        /// <summary>max-fit-v2: the size to go back to from the cover. The cover rect (or a monitor-sized one) is no place to
        /// restore to (the □ button then did nothing), so that falls back to the last good one, else 80% of the work area.</summary>
        private static Rectangle SanePlace(Rectangle want, Rectangle fallback, Rectangle wa)
        {
            bool ok(Rectangle r) => r.Width > 200 && r.Height > 150 && (r.Width < wa.Width || r.Height < wa.Height) && wa.IntersectsWith(r);
            if (ok(want)) return want;
            if (ok(fallback)) return fallback;
            int w = wa.Width * 4 / 5, h = wa.Height * 4 / 5;
            return new Rectangle(wa.Left + (wa.Width - w) / 2, wa.Top + (wa.Height - h) / 2, w, h);
        }
        private void CoverTick()
        {
            // A maximised window is kept inside the work area by Windows (SetWindowPos on it is undone), so the maximised
            // Yagobi becomes a normal window the size of the whole monitor.
            try
            {
                if (_mini || !Visible) return;
                var scr = Screen.FromHandle(Handle); var b = scr.Bounds; var wa = scr.WorkingArea;
                bool fmFull = false;
                var fm = FmWindow();
                // max-fit-v2 (#244, PC: FM 창 모드 still covered): a windowed FM sized to the monitor has a window rect (title bar
                // and frame included) that reaches past the monitor. Full screen = no title bar and FM's picture (client area)
                // covers the whole monitor.
                if (fm != IntPtr.Zero && IsWindowVisible(fm) && !IsIconic(fm) && GetClientRect(fm, out RECT fc))
                {
                    var tl = new Point(fc.Left, fc.Top); ClientToScreen(fm, ref tl);
                    bool caption = (GetWindowLong(fm, -16) & 0x00C00000) == 0x00C00000;   // GWL_STYLE, WS_CAPTION
                    fmFull = !caption && new Rectangle(tl.X, tl.Y, fc.Right - fc.Left, fc.Bottom - fc.Top).Contains(b);
                }
                if (!_covered)
                {
                    if (WindowState != FormWindowState.Maximized) { if (_coverTries >= 99 && WindowState == FormWindowState.Normal) _wasNormal = true; return; }
                    if (_wasNormal) { _wasNormal = false; _coverTries = 0; } // maximised again by the user: cover again
                    if (b == wa) { _coverTries = 0; return; } // the taskbar is hidden anyway: maximised already fills the monitor
                    // max-fit-v1 (#244): cover the taskbar only over a full-screen FM on this monitor. Otherwise (FM windowed, FM on
                    // another monitor, no FM) maximised stays inside the work area, so the taskbar no longer hides the bottom menu.
                    if (!fmFull) { _coverTries = 0; return; }
                    if (++_coverTries > 3) return; // tried and Windows would not have it: leave it
                    _covered = true; _preCover = SanePlace(RestoreBounds, _preCover, wa);   // max-fit-v2: never the cover rect itself
                    WindowState = FormWindowState.Normal;
                    int fx = _frameless ? GetSystemMetrics(32) + GetSystemMetrics(92) : 0; // the invisible resize border (left, right, bottom)
                    _coverRect = new RECT { Left = b.Left - fx, Top = b.Top, Right = b.Right + fx, Bottom = b.Bottom + fx };
                    SetWindowPos(Handle, IntPtr.Zero, _coverRect.Left, _coverRect.Top, _coverRect.Right - _coverRect.Left, _coverRect.Bottom - _coverRect.Top, 0x0004 | 0x0010);
                    GetWindowRect(Handle, out RECT nr);
                    YLog.Write("전체화면: 야고비를 모니터 전체로 (작업 표시줄 자리까지). 모니터 " + b + ", 작업 영역 " + wa + ", 창 " + nr.Left + "," + nr.Top + "," + nr.Right + "," + nr.Bottom + ", FM 전체화면 " + fmFull + ", 배율 " + DeviceDpi);
                }
                else if (WindowState == FormWindowState.Minimized) { } // restored, it comes back at the cover rect
                else if (WindowState == FormWindowState.Normal && !fmFull && (fm == IntPtr.Zero || (IsWindowVisible(fm) && !IsIconic(fm))))
                {
                    // max-fit-v1: FM closed or left full screen: back to an ordinary maximise inside the work area
                    _covered = false; _coverTries = 0;
                    Bounds = SanePlace(_preCover, Rectangle.Empty, wa);
                    WindowState = FormWindowState.Maximized;
                    YLog.Write("전체화면: FM이 전체화면이 아니라 작업 표시줄 위까지만 최대화");
                }
                else if (WindowState == FormWindowState.Maximized)
                {
                    // max-fit-v2: title double-click / Win+Up on the cover = the user wants it smaller (it covered again before)
                    _covered = false; _coverTries = 99; _wasNormal = true;
                    WindowState = FormWindowState.Normal;
                    Bounds = SanePlace(_preCover, Rectangle.Empty, wa);
                }
                else if (GetWindowRect(Handle, out RECT r) && (r.Left != _coverRect.Left || r.Top != _coverRect.Top || r.Right != _coverRect.Right || r.Bottom != _coverRect.Bottom))
                {
                    // the user moved or resized it: it is an ordinary window now
                    _covered = false; _coverTries = 99;
                }
            }
            catch (Exception) { }
        }

        protected override void OnHandleDestroyed(EventArgs e)
        {
            try { UnregisterHotKey(Handle, MoveHotKey); UnregisterHotKey(Handle, HideHotKey); UnregisterHotKey(Handle, RunSpaceKey); } catch (Exception) { }
            base.OnHandleDestroyed(e);
        }

        private const int MoveHotKey = 0x5947, HideHotKey = 0x5948;
        private string _overlayPlace = "tr";
        [DllImport("user32.dll")] private static extern bool RegisterHotKey(IntPtr window, int id, uint modifiers, uint key);
        [DllImport("user32.dll")] private static extern bool UnregisterHotKey(IntPtr window, int id);

        protected override void WndProc(ref Message m)
        {
            // v5.18.6 (the grey FM screen): while Yagobi is up over the match between clips, a click in it does not take
            // the activation away from FM. FM goes grey for several seconds whenever it gets the activation back, so it keeps
            // it; Yagobi still gets the click. Typing in a text box asks for the activation first ("kbd:on").
            if (m.Msg == 0x0021 && Layered && !_kbdWant) { m.Result = (IntPtr)3; return; } // WM_MOUSEACTIVATE -> MA_NOACTIVATE
            if (m.Msg == 0x0312 && m.WParam.ToInt32() == RunSpaceKey) { SpaceKeyHit(); return; }   // win-v2: Space in the 진행 layer
            if (m.Msg == 0x0312 && m.WParam.ToInt32() == MoveHotKey)
            {
                try { if (OnPage || AnyMoving()) MoveAllAsk(); } catch (Exception) { }   // layout-v1: every pop-up at once; again = save
                return;
            }
            if (m.Msg == 0x0312 && m.WParam.ToInt32() == HideHotKey)
            {
                try { if (_overlay != null) _overlay.ToggleUserHidden(); } catch (Exception) { }
                return;
            }
            if (m.Msg == 0x001A || m.Msg == 0x031A || m.Msg == 0x0015 || m.Msg == 0x0320 || m.Msg == 0x007E || m.Msg == 0x0219 || m.Msg == 0x0218 || m.Msg == 0x02B1) NoteBroadcast(ref m);
            const int WM_NCCALCSIZE = 0x0083;
            if (_frameless && m.Msg == WM_NCCALCSIZE && m.WParam != IntPtr.Zero)
            {
                try
                {
                    int top = Marshal.PtrToStructure<RECT>(m.LParam).Top;
                    base.WndProc(ref m); // the usual frame: borders at the sides and bottom, a title bar on top
                    var area = Marshal.PtrToStructure<RECT>(m.LParam);
                    // ...then the top is given back to the page. Maximised, Windows hangs the frame off the
                    // screen, so that much is kept or the top of the page would be cut off.
                    area.Top = top + (IsZoomed(Handle) ? GetSystemMetrics(33) + GetSystemMetrics(92) : 0);
                    Marshal.StructureToPtr(area, m.LParam, false);
                    m.Result = IntPtr.Zero;
                    return;
                }
                catch (Exception) { /* fall through to the ordinary frame */ }
            }
            base.WndProc(ref m);
        }

        // legends 12-03: Windows-wide notices (settings, theme, colours, display, power, devices) reach every window; the 진행
        // stalls showed both Yagobi and its WebView2 engine redrawing frames through the theme code at once. Logged (at most
        // one line per kind every 5 s) to see whether FM's day processing sends such a notice.
        private readonly System.Collections.Generic.Dictionary<int, DateTime> _bcAt = new System.Collections.Generic.Dictionary<int, DateTime>();
        private void NoteBroadcast(ref Message m)
        {
            try
            {
                var now = DateTime.UtcNow;
                if (_bcAt.TryGetValue(m.Msg, out var at) && (now - at).TotalSeconds < 5) return;
                _bcAt[m.Msg] = now;
                string what = null;
                if (m.Msg == 0x001A && m.LParam != IntPtr.Zero) { try { what = Marshal.PtrToStringUni(m.LParam); } catch (Exception) { } }
                YLog.Write("[알림] 윈도우 알림 0x" + m.Msg.ToString("X4") + " w=" + m.WParam.ToInt64() + (what != null ? " \"" + what + "\"" : ""));
            }
            catch (Exception) { }
        }
        private readonly System.Windows.Forms.Timer _nudge;
        public MainForm(int port)
        {
            OverlayForm.Main = this;
            // v5.19.3 (jacob: 야고비 창 멈춤, 진행도 멈춤): the stall dumps showed the window's thread idle in WaitMessage while
            // WebView2's own "have work" message (0x0401 to Chrome_MessageWindow) sat in the queue already peeked, so nothing
            // woke the thread until the mouse moved over a Yagobi-owned window (5-48 s, no CPU anywhere). A tiny timer makes a
            // fresh message every 200 ms, so the loop always wakes and runs whatever is waiting.
            _nudge = new System.Windows.Forms.Timer { Interval = 200 };
            _nudge.Tick += (s, e) => { };
            _nudge.Start();
            _port = port;
            _home = "http://127.0.0.1:" + port.ToString(CultureInfo.InvariantCulture) + "/";
            Text = "Yagobi";
            BackColor = Color.FromArgb(11, 16, 24);
            MinimumSize = new Size((int)(900 * DeviceDpi / 96f), (int)(600 * DeviceDpi / 96f));   // 12-03: 배율 150% 에서도 화면 기준 900×600 아래로는 안 줄어들게 (점검한 가장 작은 창)
            try
            {
                using (var stream = typeof(MainForm).Assembly.GetManifestResourceStream("Yagobi.ico"))
                    if (stream != null) Icon = new Icon(stream);
            }
            catch (Exception) { }

            StartPosition = FormStartPosition.Manual;
            var area = Screen.PrimaryScreen.WorkingArea;
            float scale = DeviceDpi / 96f;
            int width = Math.Min((int)(1440 * scale), (int)(area.Width * 0.94));
            int height = Math.Min((int)(920 * scale), (int)(area.Height * 0.94));
            Bounds = new Rectangle(area.X + (area.Width - width) / 2, area.Y + (area.Height - height) / 2, width, height);
            var saved = Settings.LoadPlace(out bool maximized);
            if (saved != null) Bounds = saved.Value;
            if (maximized) WindowState = FormWindowState.Maximized;

            _web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = BackColor };
            Controls.Add(_web);
            // Sample a continuous resize at most twice a second. ResizeEnd below
            // records the final dimensions even when the last sample was skipped.
            int sizeLogAt = Environment.TickCount - 500;
            _web.SizeChanged += (s, e) =>
            {
                int now = Environment.TickCount;
                if (unchecked((uint)(now - sizeLogAt)) < 500) return;
                sizeLogAt = now;
                YLog.Write("[창] 화면 크기 " + _web.Width + "x" + _web.Height);
            };
            _web.VisibleChanged += (s, e) => YLog.Write("[창] 화면 보임 " + _web.Visible);
            // log-calm-v1 (stability 12-16: a drag wrote ~2,100 '[창] 위치' lines a day): at most one line per 2 s while moving, plus the
            // final place when a drag ends, so a stall can still be matched to a window move.
            int locLogAt = Environment.TickCount - 5000;
            LocationChanged += (s, e) => { int now = Environment.TickCount; if (unchecked(now - locLogAt) < 2000) return; locLogAt = now; YLog.Write("[창] 위치 " + Left + "," + Top); };
            ResizeEnd += (s, e) => DeskSave();
            ResizeEnd += (s, e) => YLog.Write("[창] 위치 끝 " + Left + "," + Top + " " + Width + "x" + Height);
            // focus-1click-v1 (PC 12-05: the first click on an inactive Yagobi only brought the window up, a second click was needed):
            // the activation hands the keyboard focus straight to the page, so the click that activated it lands as well.
            Activated += (s, e) => { YLog.Write("[창] 활성"); UiOp.Note("main activate"); try { if (!StallLab.Has("nofocus") && _web != null && _web.CoreWebView2 != null && !_web.ContainsFocus) _web.Focus(); }   /* stall-ab-v1 */ catch (Exception) { } };
            Deactivate += (s, e) => YLog.Write("[창] 비활성");
            _retry.Tick += (s, e) => CheckServer();
            Load += async (s, e) => await StartAsync();
            try
            {
                _tray = new NotifyIcon { Icon = Icon ?? SystemIcons.Application, Text = "Yagobi", Visible = true };
                var menu = new ContextMenuStrip();
                menu.Items.Add("Yagobi 열기", null, (s, e) => BringToFront2());
                var keep = new ToolStripMenuItem("닫기(X)를 눌러도 여기에 남기") { Checked = Settings.Tray, CheckOnClick = true };
                keep.CheckedChanged += (s, e) => Settings.Tray = keep.Checked;
                menu.Items.Add(keep);
                var bar = new ToolStripMenuItem("Yagobi 자체 제목줄 쓰기 (다시 켜면 적용)") { Checked = Settings.OwnTitleBar, CheckOnClick = true };
                bar.CheckedChanged += (s, e) => Settings.OwnTitleBar = bar.Checked;
                menu.Items.Add(bar);
                menu.Items.Add(new ToolStripSeparator());
                menu.Items.Add("🐞 오류 신고 (기록 파일 만들고 GitHub 열기)", null, (s, e) => ReportMake("bug\u001ftray\u001f0"));   // rpt-v1: works even when the page is stuck
                menu.Items.Add("Yagobi 끝내기", null, (s, e) => { _quit = true; Close(); });
                _tray.ContextMenuStrip = menu;
                _tray.MouseClick += (s, e) => { if (e.Button == MouseButtons.Left) BringToFront2(); };
            }
            catch (Exception e) { YLog.Write("[알림] 트레이 아이콘을 만들지 못했어요: " + e.Message); _tray = null; }
            FormClosing += (s, e) =>
            {
                if (_mini) Settings.SavePlace(_normalPlace, _normalState == FormWindowState.Maximized);
                else
                {
                    var place = _covered ? _preCover : WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
                    Settings.SavePlace(place, _covered || WindowState == FormWindowState.Maximized);
                }
                // The X button: stay in the notification area and keep collecting the season's records.
                // Shutting down Windows, an update, or "끝내기" in the icon's menu really closes.
                if (!_quit && _tray != null && e.CloseReason == CloseReason.UserClosing && Settings.Tray)
                {
                    e.Cancel = true;
                    Hide();
                    if (!Settings.TrayTipSeen)
                    {
                        Settings.TrayTipSeen = true;
                        try { _tray.ShowBalloonTip(5000, "Yagobi는 계속 켜져 있어요", "시계 옆 아이콘을 누르면 다시 열려요. 완전히 끄려면 아이콘을 오른쪽 클릭 → Yagobi 끝내기.", ToolTipIcon.Info); }
                        catch (Exception) { }
                    }
                }
            };
            FormClosed += (s, e) =>
            {
                try { if (_overlay != null) { _overlay.Close(); _overlay = null; } } catch (Exception) { }
                try { if (_caption != null) { _caption.Close(); _caption = null; } } catch (Exception) { }
                try { if (_goal != null) { _goal.Close(); _goal = null; } } catch (Exception) { }
                try { if (_note != null) { _note.Close(); _note = null; } } catch (Exception) { }   // pnote-v1
                try { if (_pp != null) { _pp.Close(); _pp = null; } } catch (Exception) { }   // pp-ov-v1
                try { if (_fj != null) { _fj.Close(); _fj = null; } } catch (Exception) { }   // fj-win-v1
                try { if (_ck != null) { _ck.Close(); _ck = null; } } catch (Exception) { }   // ov-ck-v1
                try { if (_tray != null) { _tray.Visible = false; _tray.Dispose(); } } catch (Exception) { }
                // auto-update-v1: Yagobi really closing (끝내기 / FM 꺼짐 → 끄기) with FM27 closed is the quietest moment to update.
                try
                {
                    if (_quit && !_autoOff && !_autoBusy && e.CloseReason != CloseReason.WindowsShutDown && e.CloseReason != CloseReason.TaskManagerClosing
                        && AutoUpdate.Enabled && _update != null && _update.Newer && !_update.TestBuild && !AutoUpdate.GaveUp(_update.Latest) && !AutoUpdate.GameRunning())
                    {
                        string exe = AutoUpdate.Ready(_update);
                        if (exe != null) { YLog.Write("자동 업데이트: 야고비를 끄면서 v" + _update.Latest + " 설치 (창 없음)"); AutoUpdate.Start(exe, _update, false); }
                    }
                }
                catch (Exception error) { YLog.Write("[경고] 자동 업데이트 시작 실패: " + error.Message); }
            };
        }

        public void BringToFront2()
        {
            if (!Visible) Show();
            if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
            Activate();
            TopMost = true;
            TopMost = _pin;
        }

        // ovmem A1. --process-per-site alone would run the dashboard and live overlays on ONE
        // renderer thread. Opt in only for a paired server and an engine with COEP credentialless.
        // This dedicated path (including mini) is never the ordinary overlay entry on an old server.
        private const string IsolatedEntry = "_ovmain.html";
        private bool _ovShare;
        private string MainAddress => _ovShare ? _home + IsolatedEntry : _home;

        // ovshare-wait-v1: FM's plugin server answers slowly while FM is still loading (PC 6.0.32: one start got no
        // sharing, 7 overlay screens and 0.7 s hitches all match). A timeout retries; a refused/404 answer does not.
        private static bool HasIsolatedEntry(string url) => HasIsolatedEntryOnce(url, 350, out _);

        // Startup only. Fable 18 FIX-1: a closed local port is not refused at once on Windows, so look at the
        // port first (600 ms, as CheckServer does); only a listening but slow server gets the HTTP retries.
        private static bool HasIsolatedEntryPatient(string url, int port)
        {
            try
            {
                using (var client = new TcpClient())
                {
                    var connect = client.BeginConnect("127.0.0.1", port, null, null);
                    if (!connect.AsyncWaitHandle.WaitOne(600)) return false;
                    client.EndConnect(connect);
                }
            }
            catch (Exception) { return false; }
            for (int i = 0; i < 4; i++)
            {
                bool slow;
                bool ok = HasIsolatedEntryOnce(url, i == 0 ? 600 : 1500, out slow);
                if (ok || !slow) return ok;
            }
            return false;
        }

        private static bool HasIsolatedEntryOnce(string url, int ms, out bool slow)
        {
            slow = false;
            try
            {
                var req = (HttpWebRequest)WebRequest.Create(url);
                req.Proxy = null;
                req.AllowAutoRedirect = false;
                req.Timeout = req.ReadWriteTimeout = ms;
                req.CachePolicy = new System.Net.Cache.RequestCachePolicy(System.Net.Cache.RequestCacheLevel.BypassCache);
                using (var response = (HttpWebResponse)req.GetResponse())
                {
                    return response.StatusCode == HttpStatusCode.OK
                        && response.Headers["Cross-Origin-Opener-Policy"] == "same-origin"
                        && response.Headers["Cross-Origin-Embedder-Policy"] == "credentialless";
                }
            }
            catch (WebException ex) { slow = ex.Status == WebExceptionStatus.Timeout; ex.Response?.Close(); return false; }
            catch (Exception) { return false; }
        }

        private async Task<bool> CanShareOverlaysAsync()
        {
            try
            {
                if (StallLab.Has("noovshare")) return false;
                var version = CoreWebView2Environment.GetAvailableBrowserVersionString();
                if (!int.TryParse(version.Split('.')[0], out int major) || major < 106) return false;
                string url = _home + IsolatedEntry;
                int port = _port;
                return await Task.Run(() => HasIsolatedEntryPatient(url, port));
            }
            catch (Exception) { return false; }
        }

        private async Task StartAsync()
        {
            try
            {
                Directory.CreateDirectory(Settings.Folder);
                _ovShare = await CanShareOverlaysAsync();
                if (IsDisposed || Disposing) return;
                YLog.Write("[ovmem] paired main / process-per-site = " + _ovShare);
                // ov-retry-v1 (Fable so1 FIX-1): --process-per-site makes the engine arguments differ from launch to launch, and WebView2
                // refuses the same user data folder with other arguments while the last browser process is still closing. Wait and retry,
                // and as the last step start with the other sharing mode (then the page side follows _ovShare).
                CoreWebView2Environment environment = null;
                for (int attempt = 0; ; attempt++)
                {
                    bool share = attempt < 3 ? _ovShare : !_ovShare;
                    try
                    {
                        environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Settings.Folder, "WebView2"), new CoreWebView2EnvironmentOptions(((share ? "--process-per-site " : "") + (StallLab.Has("bg") ? "" : "--disable-background-timer-throttling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding ") + (StallLab.Has("occl") ? "" : "--disable-features=CalculateNativeWinOcclusion")).Trim() /* stall-ab-v1 */)); // v5.18.2: live polling and the fan chat keep going while the window is hidden. legends 12-03: the engine's own tracking of which windows cover which (it reacts to every window change on the PC, FM's too) is off; it is not needed with backgrounding off, and it is the suspect for the 진행 stalls
                        await _web.EnsureCoreWebView2Async(environment);
                        if (share != _ovShare) { _ovShare = share; YLog.Write("[ovmem] engine started only with process-per-site = " + share); }
                        break;
                    }
                    catch (WebView2RuntimeNotFoundException) { throw; }
                    catch (Exception x) when (attempt < 3 && !IsDisposed && !Disposing)
                    {
                        YLog.Write("[ovmem] engine start try " + (attempt + 1) + " failed (" + x.GetType().Name + " " + x.Message + "), retry");
                        await Task.Delay(1500);
                        if (IsDisposed || Disposing) return;
                    }
                }
                _environment = environment;
                WvStat.Env = environment;   // wv-stat-v1
                try { Program.BrowserPid = (int)_web.CoreWebView2.BrowserProcessId; } catch (Exception) { }   // hang-escape-v1
                YLog.Write("화면 엔진(WebView2) 준비됨 · " + environment.BrowserVersionString);
            }
            catch (WebView2RuntimeNotFoundException)
            {
                YLog.Write("[오류] WebView2 런타임이 없음");
                NoEngine();
                return;
            }
            catch (Exception e)
            {
                YLog.Write("[오류] 화면 엔진 시작 실패: " + e);
                MessageBox.Show(this, "화면 엔진을 시작하지 못했어요.\n\n" + e.Message + "\n\n브라우저로 대신 열게요.", "Yagobi", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                OpenOutside(_home);
                _quit = true;
                Close();
                return;
            }

            var core = _web.CoreWebView2;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.IsZoomControlEnabled = true;
            // 12-03 해상도 · 배율: 야고비 설정의 글자 크기(90~130%)를 CSS zoom 대신 WebView2 자체 배율로 적용한다. CSS zoom 은 화면 폭 기준
            // 레이아웃(미디어 쿼리)과 100vh 팝업 높이를 그대로 둔 채 키워서, 120% 에서 맨 위 줄과 팝업이 화면 밖으로 나갔다.
            // 이 표시가 있으면 페이지는 "zoom:N" 을 보내고, 없으면(예전 Yagobi.exe) 예전처럼 CSS zoom 을 쓴다.
            try { await core.AddScriptToExecuteOnDocumentCreatedAsync("window.__yagobiZoom = true;"); } catch (Exception) { }
            // pt-drag-v2: app-region:drag works with or without our own title bar (픽셀 타운 top band moves the window).
            try { core.Settings.IsNonClientRegionSupportEnabled = true; } catch (Exception e) { YLog.Write("[알림] 창 끌기 설정 실패: " + e.Message); }
            if (_frameless)
            {
                // The page learns that it has to draw the window buttons.
                try { await core.AddScriptToExecuteOnDocumentCreatedAsync("window.__yagobiFrameless = true;"); } catch (Exception) { }
            }
            try { await core.AddScriptToExecuteOnDocumentCreatedAsync("window.__yagobiShell = true; window.__yagobiReport = 1;"); } catch (Exception) { }
            try { await core.AddScriptToExecuteOnDocumentCreatedAsync("window.__ovAll = 1; window.__addonHost = 1;"); } catch (Exception) { }
            try { await core.AddScriptToExecuteOnDocumentCreatedAsync("window.__yagobiRcOpen = 1;"); } catch (Exception) { }   // recappost-v1: this exe opens the last recap folder on "rc:open"   // layout-v1: this exe knows overlay:moveall
            // Recap pages saved as PNG go into one folder of their own (club and season) inside the downloads folder.
            core.DownloadStarting += (s, e) =>
            {
                try
                {
                    string full = e.ResultFilePath, name = Path.GetFileNameWithoutExtension(full);
                    const string prefix = "Yagobi_리캡_";
                    if (name == null || !name.StartsWith(prefix, StringComparison.Ordinal) || !full.EndsWith(".png", StringComparison.OrdinalIgnoreCase)) return;
                    string rest = name.Substring(prefix.Length);
                    int paren = rest.LastIndexOf(" (", StringComparison.Ordinal);
                    if (paren > 0 && rest.EndsWith(")", StringComparison.Ordinal)) rest = rest.Substring(0, paren);
                    int cut = rest.LastIndexOf('_');
                    if (cut <= 0 || cut >= rest.Length - 1) return;
                    string folder = rest.Substring(0, cut).Replace('_', ' ').Trim() + " 리캡", page = rest.Substring(cut + 1);
                    foreach (char c in Path.GetInvalidFileNameChars()) { folder = folder.Replace(c, ' '); page = page.Replace(c, ' '); }
                    string dir = Path.Combine(Path.GetDirectoryName(full), folder);
                    Directory.CreateDirectory(dir);
                    _rcLastDir = dir;
                    e.ResultFilePath = Path.Combine(dir, page + ".png");
                    e.Handled = true;
                }
                catch (Exception error) { YLog.Write("[알림] 리캡 저장 폴더 만들기 실패: " + error.Message); }
            };
            // legends QA 12-03 (jacob: Yagobi froze for 7-17 s whenever 진행 ran): the title changed every day of 진행, and setting
            // the window's title inside this WebView2 event redrew Yagobi's frame while the WebView2 engine waited for the event
            // to return; both sides waited on each other until Windows gave up. The title is now set later, outside the event,
            // at most once every 3 seconds and only when it really changed.
            core.DocumentTitleChanged += (s, e) => { try { _titleWant = TitleOf(core.DocumentTitle); TitleSoon(); } catch (Exception) { } };
            // The page asks for the small always-on-top window (and back).
            core.WebMessageReceived += (s, e) =>
            {
                string message = null;
                try { message = e.TryGetWebMessageAsString(); } catch (Exception) { }
                // Only the currently displayed local dashboard may supply an add-on layout.
                if (message != null && message.StartsWith("addon:", StringComparison.Ordinal))
                {
                    try
                    {
                        if (!AddonSource(e.Source) || message.Length > 1024) return;
                        BeginInvoke((Action)(() => { try { AddonMessage(message); } catch (Exception) { YLog.Write("오버레이 배치 확인 실패"); } }));
                    }
                    catch (Exception) { }
                    return;
                }
                // legends 12-03: handled after the WebView2 event returns, so a window change (mini, max, overlays) never runs
                // while the engine waits on this event (that wait froze Yagobi for seconds).
                try { BeginInvoke((Action)(() => { try { OnPageMessage(message); } catch (Exception error) { YLog.Write("[오류] 화면 메시지 처리 실패: " + error.Message); } })); } catch (Exception) { }
            };
            void OnPageMessage(string message)
            {
                if (message != null && message != "pop:keep" && message != "win:keep" && message != "glue:on" && !message.StartsWith("overlay:place", StringComparison.Ordinal) && !SameOnAgain(message)) YLog.Write("[화면] " + (message.Length > 60 ? message.Substring(0, 60) : message));
                if (message != null && message.StartsWith("mini:y7", StringComparison.Ordinal)) { DeskMini(message); return; }
                if (message == "mini:on") SetMini(true, false);
                else if (message == "mini:tiny") SetMini(true, true);
                else if (message == "mini:off") SetMini(false, false);
                else if (message != null && message.StartsWith("overlay:on", StringComparison.Ordinal)) SetOverlay(true, message.Length > 11 ? message.Substring(11) : "tr");
                else if (message == "overlay:off") SetOverlay(false, null);
                else if (message != null && message.StartsWith("caption:on", StringComparison.Ordinal)) SetCaption(true, message.Length > 11 ? message.Substring(11) : "tl");
                else if (message == "caption:off") SetCaption(false, null);
                else if (message != null && message.StartsWith("goalfx:on", StringComparison.Ordinal)) SetGoal(true, message.Length > 10 ? message.Substring(10) : "mid");
                else if (message == "goalfx:off") SetGoal(false, null);
                else if (message != null && message.StartsWith("pnote:on", StringComparison.Ordinal)) SetNote(true, message.Length > 9 ? message.Substring(9) : "tc0");   // pnote-v1
                else if (message == "pnote:off") SetNote(false, null);
                else if (message != null && message.StartsWith("ppov:on", StringComparison.Ordinal)) SetPp(true, message.Length > 8 ? message.Substring(8) : "bl");   // pp-ov-v1
                else if (message == "ppov:off") SetPp(false, null);
                else if (message != null && message.StartsWith("fjwin:on", StringComparison.Ordinal)) SetFj(true, message.Length > 9 ? message.Substring(9) : "tl");   // fj-win-v1
                else if (message == "fjwin:off") SetFj(false, null);
                else if (message != null && message.StartsWith("ovck:on", StringComparison.Ordinal)) SetCk(true, message.Length > 8 ? message.Substring(8) : "free:0.2050:0.0120");   // ov-ck-v1
                else if (message == "ovck:off") SetCk(false, null);
                else if (message != null && message.StartsWith("pnote:move", StringComparison.Ordinal)) MoveNote(message.Length > 11 ? message.Substring(11) : "tc0");
                else if (message == "overlay:moveall") MoveAllAsk();   // layout-v1
                else if (message != null && message.StartsWith("goalfx:move", StringComparison.Ordinal)) MoveGoal(message.Length > 12 ? message.Substring(12) : "mid");
                else if (message != null && message.StartsWith("caption:move", StringComparison.Ordinal)) MoveCaption(message.Length > 13 ? message.Substring(13) : "tl");
                else if (message != null && message.StartsWith("overlay:place:", StringComparison.Ordinal)) _overlayPlace = message.Substring(14);
                else if (message != null && message.StartsWith("overlay:move", StringComparison.Ordinal)) MoveOverlay(message.Length > 13 ? message.Substring(13) : "tr");
                else if (WinMessage(message)) { }
                else if (message == "kbd:on") { _kbdWant = true; WinNoAct(false); if (Layered && GetForegroundWindow() != Handle) { try { SetForegroundWindow(Handle); YLog.Write("전환: 글 쓰기라 야고비가 키보드를 받음"); } catch (Exception) { } } }
                else if (message == "kbd:off") { _kbdWant = false; if (Layered && GetForegroundWindow() != Handle) WinNoAct(true); }
                else if (message != null && message.StartsWith("log:", StringComparison.Ordinal)) YLog.Write("[화면] " + message.Substring(4, Math.Min(240, message.Length - 4)));   // v5.18.5: the page notes what it saw (window switching checks)
                else if (message == "mini:hide") SetGhost(true);
                else if (message == "mini:show") SetGhost(false);
                else if (message != null && message.StartsWith("zoom:", StringComparison.Ordinal)) { int zoom; if (int.TryParse(message.Substring(5), NumberStyles.Integer, CultureInfo.InvariantCulture, out zoom) && zoom >= 90 && zoom <= 130 && _web != null && Math.Abs(_web.ZoomFactor - zoom / 100.0) > 0.001) _web.ZoomFactor = zoom / 100.0; }
                else if (message == "win:min") WindowState = FormWindowState.Minimized;
                else if (message == "win:max") { if (_mini) { } else if (_covered) { _covered = false; _coverTries = 99; try { Bounds = SanePlace(_preCover, Rectangle.Empty, Screen.FromHandle(Handle).WorkingArea); } catch (Exception) { } } else WindowState = WindowState == FormWindowState.Maximized ? FormWindowState.Normal : FormWindowState.Maximized; }
                else if (message == "win:close") Close();
                else if (message == "pin:1" || message == "pin:0") SetPin(message == "pin:1");
                else if (message == "app:uninstall" || message == "app:uninstall:all") StartUninstall(message == "app:uninstall:all");   // :all = 싹 다 지우기 (picked on the 제거 screen, which asks again)
                else if (message == "app:quit") { _quit = true; Close(); }   // v5.18.1: FM closed and the user chose to close Yagobi too
                else if (message == "set:fmstart:1" || message == "set:fmstart:0") Settings.FmStart = message.EndsWith("1", StringComparison.Ordinal);
                else if (message == "set:hot:1" || message == "set:hot:0")
                {
                    AutoUpdate.HotEnabled = message.EndsWith("1", StringComparison.Ordinal);
                    YLog.Write("FM 켠 채로 바로 적용 " + (AutoUpdate.HotEnabled ? "켬" : "끔"));
                    PushAuto();
                }
                else if (message == "set:autoupd:1" || message == "set:autoupd:0")
                {
                    AutoUpdate.Enabled = message.EndsWith("1", StringComparison.Ordinal);
                    YLog.Write("자동 업데이트 " + (AutoUpdate.Enabled ? "켬" : "끔"));
                    PushAuto();
                    if (AutoUpdate.Enabled && _update != null) AutoPrefetch(_update);
                }
                else if (message == "hotkeys:get") ReportHotKeys();
                else if (message == "ystat:get") YStatSoon(false);   // 🧪 Yagobi Stat (실험 기능)
                else if (message != null && message.StartsWith("ystat:set:", StringComparison.Ordinal)) { YStat.SetWant(message.Substring(10)); YStatSoon(true); }
                else if (message == "diag:get") ReportDiag();
                else if (message != null && message.StartsWith("fb:shot:", StringComparison.Ordinal)) FeedbackShot(message.Substring(8));   // fb-v1
                else if (message != null && message.StartsWith("fb:make:", StringComparison.Ordinal)) ReportMake(message.Substring(8));   // rpt-v1
                else if (message == "fb:reveal") BugReport.Reveal(_reportFile);
                else if (message == "fb:issue") BugReport.Open(_reportIssue);
                else if (message != null && message.StartsWith("bk:file:", StringComparison.Ordinal)) BackupFile(message.Substring(8));   // bk-auto-v1
                else if (message != null && message.StartsWith("off:live:", StringComparison.Ordinal)) OfflineSave(message.Substring(9));   // off-view-v1
                else if (message != null && message.StartsWith("off:serve", StringComparison.Ordinal)) { if (!OfflineStart(null, false)) YLog.Write("[알림] FM 없이 보기 못 켬"); else if (message.Length > 10) _offClub = message.Substring(10); }
                else if (message != null && message.StartsWith("off:open:", StringComparison.Ordinal)) { if (!OfflineStart(message.Substring(9), true)) Script("if(window.yOffFail)yOffFail()"); }
                else if (message != null && message.StartsWith("tac:fmf:", StringComparison.Ordinal)) TacticFile(message.Substring(8));   // tl-lib-v1
                else if (message == "bk:open") BackupOpen();
                else if (message == "face:get" || message == "face:pick" || message == "face:clear") FaceMessage(message);   // face-dir-v1
                else if (message == "rc:open") RecapFolderOpen();   // recappost-v1
                else if (message != null && message.StartsWith("hotkeys:set:", StringComparison.Ordinal))
                {
                    // "hotkeys:set:Ctrl+Shift+Y|Ctrl+Shift+H" (move | hide); a key that does not parse keeps the old one.
                    var keys = message.Substring(12).Split('|');
                    if (keys.Length == 2)
                    {
                        string move = Settings.ParseHotKey(keys[0], out _, out _) ? keys[0].Trim() : _moveKey, hide = Settings.ParseHotKey(keys[1], out _, out _) ? keys[1].Trim() : _hideKey;
                        Settings.SetHotKeys(move, hide);
                        RegisterHotKeys();
                        YLog.Write("단축키 바꿈: 패널 옮기기 " + move + " · 숨기기 " + hide + (_hotKeyTaken.Length > 0 ? " (다른 프로그램이 쓰는 키: " + _hotKeyTaken + ")" : ""));
                    }
                    ReportHotKeys();
                }
                else if (message == "update:check") CheckUpdate(true);
                else if (message == "update:install") StartUpdate(false);
                else if (message == "update:reinstall") StartUpdate(true);
                else if (message != null && message.StartsWith("opacity:", StringComparison.Ordinal)
                    && int.TryParse(message.Substring(8), NumberStyles.None, CultureInfo.InvariantCulture, out int percent))
                {
                    _miniOpacity = Math.Max(30, Math.Min(100, percent)) / 100.0;
                    try { if (_mini && !_ghost) Opacity = _miniOpacity; } catch (Exception) { }
                }
            };
            // Links out of the dashboard (the download page, for one) open in the usual browser.
            core.NewWindowRequested += (s, e) =>
            {
                e.Handled = true;
                OpenOutside(e.Uri);
            };
            core.NavigationStarting += (s, e) =>
            {
                if (IsLocal(e.Uri)) return;
                e.Cancel = true;
                OpenOutside(e.Uri);
            };
            // The page's renderer can stop (low memory, a driver reset): noted, and the page comes back.
            core.ProcessFailed += (s, e) =>
            {
                YLog.Write("[오류] 화면 프로세스 문제: " + e.ProcessFailedKind + " · " + e.Reason);
                if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited) { Program.RestartSelf("화면 엔진이 끝남"); return; }   // hang-escape-v1: the engine is gone, the window can't come back by itself
                if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited || e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessUnresponsive)
                    try { BeginInvoke((Action)(() => { try { _web.CoreWebView2.Reload(); } catch (Exception) { } })); } catch (Exception) { }
            };
            core.NavigationCompleted += (s, e) =>
            {
                // The waiting screen is up: show what is known about updates, and look once.
                if (_offline) { if (e.IsSuccess) PushAuto(); return; }   // off-view-v1: the page is answered here (no FM), nothing of the waiting screen; settings › 자동 업데이트 switch still gets its state
                if (!_onDashboard) { PushUpdate(); PushNews(); PushOffline(); CheckUpdate(false); return; }
                if (_ovShare && e.HttpStatusCode == 404)
                {
                    // A mixed-version hot downgrade requires a fresh browser environment. Never
                    // redirect to the old, unisolated home in a process-per-site environment.
                    YLog.Write("[ovmem] 메인 분리 경로 없음. 이전 모드로 바꿨다면 야고비를 다시 열어 주세요.");
                    _onDashboard = false;
                    try { BeginInvoke((Action)ShowWaiting); } catch (Exception) { }
                    return;
                }
                if (e.IsSuccess) { PushAuto(); FsHintOnce(); }   // fs-hint-v1
                if (!e.IsSuccess)
                {
                    YLog.Write("대시보드 연결 끊김 (" + e.WebErrorStatus + "): 다시 기다림");
                    // The game closed before the page came: wait again.
                    _onDashboard = false;
                    ShowWaiting();
                }
            };
            _ready = true;
            MemSaverStart();   // mem-low-v1
            StartColdOverlayCheck();
            ShowWaiting();
            CheckServer();
            // auto-update-v1: Yagobi opened together with FM27 never sees its waiting screen; look now and then anyway
            // (download only: installing waits for FM27 to be closed).
            // hot-v1: every hour (a fix can now go in with FM27 running; checking is one small GitHub request).
            var autoTimer = new System.Windows.Forms.Timer { Interval = 60 * 60 * 1000 };
            autoTimer.Tick += (s, e) => { try { if (AutoUpdate.Enabled) CheckUpdate(true); } catch (Exception) { } };
            autoTimer.Start();
        }

        /// <summary>Mini mode: a small window kept above the game with the table position, form
        /// and the next match. Its place is remembered separately from the big window's.</summary>
        private bool _tiny;
        private bool _ghost;
        private CoreWebView2Environment _environment;
        // v5.18.2: the 비서's own caption over the match (top-left), apart from the panel with the numbers and the fan chat.
        private OverlayForm _caption;
        private bool _captionWanted, _captionStarting;
        private string _captionPlace;

        private bool _captionLive;
        // ovmem A3. Normally an explicit :off already closes the form immediately. The safety
        // net below is for keepnote and abandoned hidden forms, not quiet stretches of a match.
        private void StartColdOverlayCheck()
        {
            var timer = new System.Windows.Forms.Timer { Interval = 15000 };
            timer.Tick += async (s, e) =>
            {
                if (IsDisposed || Disposing || _allMoving || _overlayForMove) return;
                if (_overlay?.Cold != true && _caption?.Cold != true && _goal?.Cold != true &&
                    _note?.Cold != true && _pp?.Cold != true && _fj?.Cold != true && _ck?.Cold != true) return;
                timer.Stop();
                try
                {
                    // Finish the HTTP probe on the UI context. Any fresh :on, show, resize,
                    // move or replacement during the await invalidates that slot's eligibility.
                    if (await MatchOrNoAnswer(requireIdle: true)) return;
                    if (IsDisposed || Disposing || _allMoving || _overlayForMove || AnyMoving()) return;
                    if (_overlay?.Cold == true) SetOverlay(false, null);
                    if (_caption?.Cold == true) SetCaption(false, null);
                    if (_goal?.Cold == true) SetGoal(false, null);
                    if (_note?.Cold == true) { _noteLive = false; await NoteAsync(false, null, retire: true); }
                    if (_pp?.Cold == true) SetPp(false, null);
                    if (_fj?.Cold == true) SetFj(false, null);
                    if (_ck?.Cold == true) SetCk(false, null);
                }
                catch (Exception ex) { if (StallLab.Has("ovmem")) YLog.Write("[ovmem] " + ex.Message); }
                finally { if (!IsDisposed && !Disposing) timer.Start(); }
            };
            FormClosed += (s, e) => { timer.Stop(); timer.Dispose(); };
            timer.Start();
        }

        // A failed StartAsync must not leave an untracked, already shown Form + timer behind.
        private static void DiscardStart(OverlayForm form)
        {
            if (form == null) return;
            try { form.Close(); } catch (Exception) { }
            try { form.Dispose(); } catch (Exception) { }
        }

        private async void SetCaption(bool on, string place) { _captionLive = on; try { await CaptionAsync(on, place); } catch (Exception) { } }

        /// <summary>"비서 자막 옮기기": shows the caption (also when no match is on) and lets the user drag it on its own.</summary>
        private async void MoveCaption(string place)
        {
            if (OpenLockedLayout("cap")) return;
            try { await CaptionAsync(true, place); if (_caption != null) { MoveAside(); _caption.BeginMove(); } }   // goal-move-v1
            catch (Exception e) { YLog.Write("비서 자막 옮기기 실패: " + e.Message); }
        }

        // v5.19.2: the goal pop-up over FM's 3D match (scoreboard thread's page: ?overlay=1&cap=1&goal=1). The page sends
        // goalfx:on:<place> every 15 s while our match is live, goalfx:off otherwise, goalfx:move:<place> from settings.
        // The window shows only while a banner plays (ov:show / ov:hide), keyed and click-through like the caption.
        private OverlayForm _goal;
        private bool _goalWanted, _goalStarting, _goalLive;
        // goal-move-v1 (jacob: the sample sat over Yagobi's settings): while the goal pop-up or the caption is being moved, the
        // main window steps aside so the sample sits on the real FM screen; it comes back as it was when the move ends.
        private bool _movedAside; private FormWindowState _asideState;
        private void MoveAside() { try { if (_mini || _movedAside || !Visible || WindowState == FormWindowState.Minimized) return; _asideState = WindowState; _movedAside = true; WindowState = FormWindowState.Minimized; } catch (Exception) { } }
        private void MoveBack() { try { if (!_movedAside) return; _movedAside = false; WindowState = _asideState; Activate(); } catch (Exception) { } }
        // layout-v1 (jacob: "경기화면에서 멈춰놓고 특정 단축기 누르면 모든 팝업이 떠서 이동가능하게"): the panel, the caption and the
        // goal pop-up go into their move samples together; 모두 완료 / the hotkey again saves all, 되돌리기 puts all back.
        private bool _allMoving, _allHooked; private string[] _allPrev;
        private bool AnyMoving() { return (_overlay != null && _overlay.Moving) || (_caption != null && _caption.Moving) || (_goal != null && _goal.Moving) || (_note != null && _note.Moving) || (_pp != null && _pp.Moving) || (_fj != null && _fj.Moving); }   // fj-win-v1: + 선수 기록 판, 득점 카드
        private async void MoveAllAsk()
        {
            try
            {
                if (!_allHooked)
                {
                    _allHooked = true;
                    OverlayForm.AllDoneAsked += () => { try { BeginInvoke((Action)FinishAll); } catch (Exception) { } };
                    OverlayForm.UndoAsked += () => { try { BeginInvoke((Action)UndoAll); } catch (Exception) { } };
                }
                if (_allMoving || AnyMoving()) { FinishAll(); return; }
                if (OpenLockedLayout(null)) return;
                _allMoving = true;
                string ov = _overlayPlace, cap = _captionPlace, goal = _goalPlace, note = null, fjp = null, ppp = null;
                bool noCap = false;   // mv-pin-v1: with 채팅창 고정 the 비서 is drawn in the fan chat, so no caption sample (one box, one 모두 완료)
                try
                {
                    if (_web != null && _web.CoreWebView2 != null)
                    {
                        var js = await _web.CoreWebView2.ExecuteScriptAsync("window.__ovPlaces?window.__ovPlaces():''");
                        var p = (js ?? "").Trim('"').Split('|');
                        if (p.Length >= 3) { if (p[0].Length > 0) ov = p[0]; if (p[1].Length > 0) cap = p[1]; if (p[2].Length > 0) goal = p[2]; }
                        if (p.Length >= 4 && p[3].Length > 0) note = p[3];
                        if (p.Length >= 5 && p[4] == "pin") noCap = true;   // pnote-v1: only while its lab switch is on
                        if (p.Length >= 6 && p[5].Length > 0) fjp = p[5];   // fj-win-v1 (jacob 12-13 '스페이스바로 멈추고 모든 오버레이 옮기기'): the 득점 카드 and the 선수 기록 판 join the move
                        if (p.Length >= 7 && p[6].Length > 0) ppp = p[6];
                    }
                }
                catch (Exception) { }
                _overlayForMove = true;
                try { if (_overlay == null) await StartOverlay(ov ?? "tr"); } finally { _overlayForMove = false; }
                if (!noCap) await CaptionAsync(true, cap ?? "tl");
                await GoalAsync(true, goal ?? "mid");
                if (note != null) await NoteAsync(true, note);
                if (fjp != null) await FjAsync(true, fjp);
                if (ppp != null) await PpAsync(true, ppp);
                if (!_allMoving) return;
                _allPrev = new[] { _overlay != null ? _overlay.PlaceNow : null, _caption != null ? _caption.PlaceNow : null, _goal != null ? _goal.PlaceNow : null, _note != null ? _note.PlaceNow : null, _fj != null ? _fj.PlaceNow : null, _pp != null ? _pp.PlaceNow : null };
                MoveAside();
                if (_overlay != null) _overlay.BeginMove();
                if (_caption != null && !noCap) _caption.BeginMove();
                if (_goal != null) _goal.BeginMove();
                if (_note != null && !_note.Muted) _note.BeginMove();   // stall-ab-v1: a kept (hidden) note window is not part of a move
                if (_fj != null && fjp != null) _fj.BeginMove();
                if (_pp != null && ppp != null) _pp.BeginMove();
                YLog.Write("위치 조정: 팝업 전부 옮기기 시작" + (noCap ? " (자막은 채팅창 고정)" : ""));
            }
            catch (Exception e) { _allMoving = false; YLog.Write("위치 조정 시작 실패: " + e.Message); }
        }
        private void FinishAll()
        {
            _allMoving = false;
            foreach (var f in new[] { _overlay, _caption, _goal, _note, _fj, _pp }) { try { if (f != null && !f.IsDisposed && f.Moving) f.FinishMove(); } catch (Exception) { } }
            MoveBack();
        }
        private void UndoAll()
        {
            var p = _allPrev; _allMoving = false;
            var fs = new[] { _overlay, _caption, _goal, _note, _fj, _pp };
            for (int i = 0; i < fs.Length; i++) { try { if (fs[i] != null && !fs[i].IsDisposed && fs[i].Moving) fs[i].CancelMove(p != null ? p[i] : null); } catch (Exception) { } }
            MoveBack(); YLog.Write("위치 조정: 되돌림");
        }
        // log-once-v1 (PC check 12-09: three '[화면] …:on:…' lines every 15 s of a match): the page re-sends its on-messages as a keep-alive;
        // the same one again is not written to the log (a change, or an off in between, is).
        private readonly System.Collections.Generic.Dictionary<string, string> _onSeen = new System.Collections.Generic.Dictionary<string, string>();
        private bool SameOnAgain(string m)
        {
            try { int i = m.IndexOf(':'); if (i <= 0) return false; string k = m.Substring(0, i); bool on = m.StartsWith(k + ":on", StringComparison.Ordinal); string last; bool same = on && _onSeen.TryGetValue(k, out last) && last == m; _onSeen[k] = m; return same; }
            catch (Exception) { return false; }
        }
        private string _goalPlace;
        private async void SetGoal(bool on, string place) { _goalLive = on; try { await GoalAsync(on, place); } catch (Exception) { } }
        private async void MoveGoal(string place)
        {
            if (OpenLockedLayout("goal")) return;
            try { await GoalAsync(true, place); if (_goal != null) { MoveAside(); _goal.BeginMove(); } }   // goal-move-v1
            catch (Exception e) { YLog.Write("골 연출 옮기기 실패: " + e.Message); }
        }
        private async System.Threading.Tasks.Task GoalAsync(bool on, string place)
        {
            _goalWanted = on;
            if (on) _goal?.KeepWarm();
            if (_goalStarting) { if (on) _goalPlace = place; return; }
            OverlayForm form = null;
            try
            {
                if (!on) { if (_goal != null && !_goal.Moving) { var old = _goal; _goal = null; old.Close(); old.Dispose(); YLog.Write("골 연출 창 끔"); } return; }
                if (_goal != null && _goal.IsDisposed) _goal = null;
                if (_goal != null) { if (place != _goalPlace) { _goalPlace = place; _goal.SetPlace(place); } return; }
                if (_environment == null) return;
                _goalStarting = true;
                form = OvNew(_home + "?overlay=1&cap=1&goal=1");
                _goalPlace = place;
                form.SetPlace(place);
                form.MoveDone += () => { try { BeginInvoke((Action)(() => { MoveBack(); if (!_goalLive) SetGoal(false, null); })); } catch (Exception) { } };
                form.Show();
                await form.StartAsync(_environment);
                if (!_goalWanted || IsDisposed || Disposing) return;
                if (_goalPlace != place) form.SetPlace(_goalPlace);
                _goal = form;
                YLog.Write("골 연출 창 켬 (" + place + ")");
            }
            catch (Exception e) { YLog.Write("골 연출 창 실패: " + e.Message); }
            finally { _goalStarting = false; if (form != _goal) DiscardStart(form); }
        }

        // pnote-v1: the 🧪 player note window (card or ticker at the top of FM), made like the goal pop-up's window
        private OverlayForm _note; private bool _noteWanted, _noteStarting, _noteLive; private string _notePlace;
        private async void SetNote(bool on, string place) { _noteLive = on; try { await NoteAsync(on, place); } catch (Exception) { } }
        private async void MoveNote(string place)
        {
            if (OpenLockedLayout("note")) return;
            try { await NoteAsync(true, place); if (_note != null) { MoveAside(); _note.BeginMove(); } }
            catch (Exception e) { YLog.Write("선수 노트 옮기기 실패: " + e.Message); }
        }
        private async System.Threading.Tasks.Task NoteAsync(bool on, string place, bool retire = false)
        {
            _noteWanted = on;
            if (on) _note?.KeepWarm();
            if (_noteStarting) { if (on) _notePlace = place; return; }
            OverlayForm form = null;
            try
            {
                if (!on && !retire && _note != null && !_note.IsDisposed && !_note.Moving && StallLab.Has("keepnote")) { UiOp.Note("note mute"); _note.SetMuted(true); YLog.Write("선수 노트 창 숨김 (보관)"); return; }   // stall-ab-v1
                if (!on) { if (_note != null && !_note.Moving) { UiOp.Note("note close"); var old = _note; _note = null; old.Close(); old.Dispose(); YLog.Write("선수 노트 창 끔"); } return; }
                if (_note != null && _note.IsDisposed) _note = null;
                if (_note != null) { if (place != _notePlace) { _notePlace = place; _note.SetPlace(place); } if (_note.Muted) { UiOp.Note("note unmute"); _note.SetMuted(false); YLog.Write("선수 노트 창 다시 켬 (보관했던 창)"); }   /* stall-ab-v1 */ return; }
                if (_environment == null) return;
                _noteStarting = true;
                form = OvNew(_home + "?overlay=1&note=1&blu=1");   // ov-lay-v2: this exe knows the blu:N place
                _notePlace = place;
                form.SetPlace(place);
                form.MoveDone += () => { try { BeginInvoke((Action)(() => { MoveBack(); if (!_noteLive) SetNote(false, null); })); } catch (Exception) { } };
                form.MoveAllWanted += () => { try { BeginInvoke((Action)(() => { YLog.Write("위치 조정: 선수 노트 ✥ 버튼"); MoveAllAsk(); })); } catch (Exception) { } };
                form.Show();
                await form.StartAsync(_environment);
                if (!_noteWanted || IsDisposed || Disposing) return;
                if (_notePlace != place) form.SetPlace(_notePlace);
                _note = form;
                YLog.Write("선수 노트 창 켬 (" + place + ")");
            }
            catch (Exception e) { YLog.Write("선수 노트 창 실패: " + e.Message); }
            finally { _noteStarting = false; if (form != _note) DiscardStart(form); }
        }

        // pp-ov-v1 (jacob 12-12 13:29 KST, card 'A + B 둘 다'): the 선수 기록 판 over FM's 3D match (view only; moved by its title strip,
        // resized by its corner like every other window). Made only while the user turned it on and a match is on.
        private OverlayForm _pp; private bool _ppWanted, _ppStarting, _ppLive; private string _ppPlace;
        private async void SetPp(bool on, string place) { _ppLive = on; try { await PpAsync(on, place); } catch (Exception) { } }
        private async System.Threading.Tasks.Task PpAsync(bool on, string place)
        {
            _ppWanted = on;
            if (on) _pp?.KeepWarm();
            if (_ppStarting) { if (on) _ppPlace = place; return; }
            OverlayForm form = null;
            try
            {
                if (!on) { if (_pp != null && !_pp.Moving) { var old = _pp; _pp = null; old.Close(); old.Dispose(); YLog.Write("선수 기록 판 끔"); } return; }
                if (_pp != null && _pp.IsDisposed) _pp = null;
                if (_pp != null) { if (place != _ppPlace) { _ppPlace = place; _pp.SetPlace(place); } return; }
                if (_environment == null) return;
                _ppStarting = true;
                form = OvNew(_home + "?overlay=1&pp=1");
                _ppPlace = place;
                form.SetPlace(place);
                form.MoveDone += () => { try { BeginInvoke((Action)(() => { if (!_ppLive) SetPp(false, null); })); } catch (Exception) { } };
                form.Show();
                await form.StartAsync(_environment);
                if (!_ppWanted || IsDisposed || Disposing) return;
                if (_ppPlace != place) form.SetPlace(_ppPlace);
                _pp = form;
                YLog.Write("선수 기록 판 켬 (" + place + ")");
            }
            catch (Exception e) { YLog.Write("선수 기록 판 실패: " + e.Message); }
            finally { _ppStarting = false; if (form != _pp) DiscardStart(form); }
        }

        // fj-win-v1 (jacob 12-13 17:16 KST '정보창이랑 골넣었을때 선수나오는거 따로움직이게'): the 득점 카드 has its own window and its own
        // saved place (default top left under FM's score box), apart from the info window. Made like the note window (same hover / 진하기 rules:
        // 'note=1' in its address), only while a match is on and the card can come; the page draws nothing in it until a goal of ours.
        private OverlayForm _fj; private bool _fjWanted, _fjStarting, _fjLive; private string _fjPlace;
        private async void SetFj(bool on, string place) { _fjLive = on; try { await FjAsync(on, place); } catch (Exception) { } }
        private async System.Threading.Tasks.Task FjAsync(bool on, string place)
        {
            _fjWanted = on;
            if (on) _fj?.KeepWarm();
            if (_fjStarting) { if (on) _fjPlace = place; return; }
            OverlayForm form = null;
            try
            {
                if (!on) { if (_fj != null && !_fj.Moving) { var old = _fj; _fj = null; old.Close(); old.Dispose(); YLog.Write("득점 카드 창 끔"); } return; }
                if (_fj != null && _fj.IsDisposed) _fj = null;
                if (_fj != null) { if (place != _fjPlace) { _fjPlace = place; _fj.SetPlace(place); } return; }
                if (_environment == null) return;
                _fjStarting = true;
                form = OvNew(_home + "?overlay=1&note=1&fj=1");
                _fjPlace = place;
                form.SetPlace(place);
                form.MoveDone += () => { try { BeginInvoke((Action)(() => { MoveBack(); if (!_fjLive) SetFj(false, null); })); } catch (Exception) { } };
                form.MoveAllWanted += () => { try { BeginInvoke((Action)(() => { YLog.Write("위치 조정: 득점 카드 ✥ 버튼"); MoveAllAsk(); })); } catch (Exception) { } };
                form.Show();
                await form.StartAsync(_environment);
                if (!_fjWanted || IsDisposed || Disposing) return;
                if (_fjPlace != place) form.SetPlace(_fjPlace);
                _fj = form;
                YLog.Write("득점 카드 창 켬 (" + place + ")");
            }
            catch (Exception e) { YLog.Write("득점 카드 창 실패: " + e.Message); }
            finally { _fjStarting = false; if (form != _fj) DiscardStart(form); }
        }

        // ov-ck-v1 (jacob 12-13 13:53 KST, card 'A + B 둘 다'): a small '👁 오버레이' button next to FM's score box; pressed, it opens the same
        // on/off checklist as 매치센터 (one list, same saved switches as 설정 › 경기 중). Only while a match is on and the button is wanted.
        private OverlayForm _ck; private bool _ckWanted, _ckStarting, _ckLive; private string _ckPlace;
        private async void SetCk(bool on, string place) { _ckLive = on; try { await CkAsync(on, place); } catch (Exception) { } }
        private async System.Threading.Tasks.Task CkAsync(bool on, string place)
        {
            _ckWanted = on;
            if (on) _ck?.KeepWarm();
            if (_ckStarting) { if (on) _ckPlace = place; return; }
            OverlayForm form = null;
            try
            {
                if (!on) { if (_ck != null && !_ck.Moving) { var old = _ck; _ck = null; old.Close(); old.Dispose(); YLog.Write("오버레이 켜고 끄기 버튼 끔"); } return; }
                if (_ck != null && _ck.IsDisposed) _ck = null;
                if (_ck != null) { if (place != _ckPlace) { _ckPlace = place; _ck.SetPlace(place); } return; }
                if (_environment == null) return;
                _ckStarting = true;
                form = OvNew(_home + "?overlay=1&ck=1");
                _ckPlace = place;
                form.SetPlace(place);
                form.MoveDone += () => { try { BeginInvoke((Action)(() => { if (!_ckLive) SetCk(false, null); })); } catch (Exception) { } };
                form.MoveAllWanted += () => { try { BeginInvoke((Action)(() => { YLog.Write("위치 조정: 👁 오버레이 목록"); MoveAllAsk(); })); } catch (Exception) { } };   // ov-ck-v2
                form.Show();
                await form.StartAsync(_environment);
                if (!_ckWanted || IsDisposed || Disposing) return;
                if (_ckPlace != place) form.SetPlace(_ckPlace);
                _ck = form;
                YLog.Write("오버레이 켜고 끄기 버튼 켬 (" + place + ")");
            }
            catch (Exception e) { YLog.Write("오버레이 켜고 끄기 버튼 실패: " + e.Message); }
            finally { _ckStarting = false; if (form != _ck) DiscardStart(form); }
        }

        private async System.Threading.Tasks.Task CaptionAsync(bool on, string place)
        {
            _captionWanted = on;
            if (on) _caption?.KeepWarm();
            if (_captionStarting) { if (on) _captionPlace = place; return; }
            OverlayForm form = null;
            try
            {
                if (!on) { if (_caption != null && !_caption.Moving) { var old = _caption; _caption = null; old.Close(); old.Dispose(); YLog.Write("비서 자막 끔"); } return; }
                if (_caption != null && _caption.IsDisposed) _caption = null;
                if (_caption != null) { if (place != _captionPlace) { _captionPlace = place; _caption.SetPlace(place); } return; }
                if (_environment == null) return;
                _captionStarting = true;
                form = OvNew(_home + "?overlay=1&cap=1");
                _captionPlace = place;
                form.SetPlace(place);
                form.MoveDone += () => { try { BeginInvoke((Action)(() => { MoveBack(); if (!_captionLive) SetCaption(false, null); })); } catch (Exception) { } };
                form.Show();
                await form.StartAsync(_environment);
                if (!_captionWanted || IsDisposed || Disposing) return;
                if (_captionPlace != place) form.SetPlace(_captionPlace);
                _caption = form;
                YLog.Write("비서 자막 켬 (" + place + ")");
            }
            catch (Exception e) { YLog.Write("비서 자막 실패: " + e.Message); }
            finally { _captionStarting = false; if (form != _caption) DiscardStart(form); }
        }

        private OverlayForm _overlay;
        private bool _overlayStarting;
        private DateTime _overlayStartAt;
        private string _overlayAsked;
        private bool _envWaitLogged;
        private OverlayForm _overlayStartForm;

        /// <summary>The panel over the 3D match (the page asks for it while our match is on and the user turned it on).</summary>
        private bool _overlayWanted;

        /// <summary>"끌어서 옮기기": shows the panel (also when no match is on) and lets the user drag it.</summary>
        private async void MoveOverlay(string place)
        {
            if (OpenLockedLayout("chat")) return;
            try
            {
                _overlayForMove = true;
                try { if (_overlay == null) await StartOverlay(place); if (_overlay != null) _overlay.BeginMove(); }
                finally { _overlayForMove = false; }
            }
            catch (Exception e) { YLog.Write("오버레이 옮기기 실패: " + e.Message); }
        }

        private bool _overlayForMove;

        private async void SetOverlay(bool on, string place)
        {
            // v5.17.7: the page repeats "on" every 15 s; with the panel up and the same place nothing is done.
            if (on) _overlay?.KeepWarm();
            if (on && _overlay != null && !_overlay.IsDisposed && _overlayWanted && place == _overlayAsked) return;
            _overlayAsked = on ? place : null;
            _overlayWanted = on;
            if (on && place != null) _overlayPlace = place;
            if (!on && _overlay != null && _overlay.Moving) return;
            await StartOverlay(on ? place : null);
        }

        private async System.Threading.Tasks.Task StartOverlay(string place)
        {
            bool on = place != null;
            OverlayForm form = null;
            try
            {
                if (!on)
                {
                    if (_overlay != null) { var old = _overlay; _overlay = null; old.Close(); old.Dispose(); YLog.Write("경기 화면 오버레이 끔"); }
                    return;
                }
                if (_overlay != null && _overlay.IsDisposed) { _overlay = null; YLog.Write("경기 화면 오버레이: 창이 닫혀 있어서 다시 만듦"); }
                if (_overlay != null) { _overlay.KeepWarm(); _overlay.SetPlace(place); return; }
                if (_environment == null) { if (!_envWaitLogged) { _envWaitLogged = true; YLog.Write("경기 화면 오버레이 대기: 화면 엔진이 아직 준비 안 됨"); } return; }
                // v5.17.7: a start that never finished (seen on a PC: no panel for a whole match) is dropped after
                // 20 seconds and made again; the page asks again every 15 seconds while it wants the panel.
                if (_overlayStarting)
                {
                    if ((DateTime.UtcNow - _overlayStartAt).TotalSeconds < 20) return;
                    YLog.Write("경기 화면 오버레이: 켜기가 20초 넘게 안 끝나서 다시 만듦");
                    try { var stuck = _overlayStartForm; _overlayStartForm = null; if (stuck != null) { stuck.Close(); stuck.Dispose(); } } catch (Exception) { }
                }
                _overlayStarting = true; _overlayStartAt = DateTime.UtcNow;
                form = OvNew(_home + "?overlay=1");
                _overlayStartForm = form;
                form.SetPlace(place);
                form.SettingsWanted += () => { try { BeginInvoke((Action)(() => { try { if (!Visible) Show(); if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal; Activate(); if (_web != null && _web.CoreWebView2 != null) _web.CoreWebView2.ExecuteScriptAsync("window.__coachSettings&&window.__coachSettings()"); } catch (Exception) { } })); } catch (Exception) { } };
                form.GripWanted += () => { try { BeginInvoke((Action)(() => { YLog.Write("위치 조정: 채팅 창 ✥ 버튼"); MoveAllAsk(); })); } catch (Exception) { } };   // grip-v1
                form.MoveDone += () => { try { if (!_overlayWanted) BeginInvoke((Action)(() => { if (!_overlayWanted) SetOverlay(false, null); })); } catch (Exception) { } };
                form.Show();
                await form.StartAsync(_environment);
                if (_overlayStartForm != form) { try { form.Close(); form.Dispose(); } catch (Exception) { } return; }   // replaced by a newer start
                _overlay = form;
                YLog.Write("경기 화면 오버레이 켬 (" + place + ")");
                // v5.17.2: "off" (or a new place) that came while the window was starting is not lost.
                if (!_overlayWanted && !_overlayForMove && !form.Moving) { _overlay = null; form.Close(); form.Dispose(); YLog.Write("경기 화면 오버레이 끔 (켜는 도중 끄기)"); return; }
                if (_overlayPlace != null && _overlayPlace != place) form.SetPlace(_overlayPlace);
            }
            catch (Exception e)
            {
                YLog.Write("경기 화면 오버레이 실패: " + e.Message);
                try { if (form != null && form != _overlay) { form.Close(); form.Dispose(); } } catch (Exception) { }
                try { if (_overlay != null && (_overlayStartForm == form || _overlayStartForm == null)) { _overlay.Close(); _overlay = null; } } catch (Exception) { }
            }
            finally { if (_overlayStartForm == form || _overlayStartForm == null) { _overlayStarting = false; _overlayStartForm = null; } }
        }
        [DllImport("user32.dll")] private static extern int GetWindowLong(IntPtr window, int index);
        [DllImport("user32.dll")] private static extern int SetWindowLong(IntPtr window, int index, int value);

        /// <summary>Mini mode "only on the 3D match": while hidden the small window is fully see-through and
        /// clicks go to the game underneath. Only ever on in mini mode; any error leaves the window visible.</summary>
        private void SetGhost(bool on)
        {
            if (!_mini) on = false;
            if (on == _ghost) return;
            _ghost = on;
            try
            {
                const int ExStyle = -20, Transparent = 0x20;
                int style = GetWindowLong(Handle, ExStyle);
                Opacity = on ? 0.0 : (_mini ? _miniOpacity : 1.0);
                SetWindowLong(Handle, ExStyle, on ? style | Transparent : style & ~Transparent);
            }
            catch (Exception e)
            {
                _ghost = false;
                try { Opacity = _mini ? _miniOpacity : 1.0; } catch (Exception) { }
                YLog.Write("미니 모드 자동 숨김 실패: " + e.Message);
            }
        }

        private void SetMini(bool on, bool tiny)
        {
            if (!_ready) return;
            if (!on && _deskMini) { DeskSave(true); DeskMini("mini:y7off"); }
            if (!on) SetGhost(false);
            float scale = DeviceDpi / 96f;
            if (on && _mini)
            {
                // Already small: only the size changes (the very small strip or the bigger mini card).
                if (tiny == _tiny) return;
                _tiny = tiny;
                MinimumSize = tiny ? new Size(240, 120) : new Size(300, 360);
                var now = Bounds;
                int w = (int)((tiny ? 320 : 380) * scale), h = (int)((tiny ? 190 : 600) * scale);
                Bounds = new Rectangle(now.Right - w, now.Top, w, h);
                return;
            }
            if (on == _mini) return;
            YLog.Write(on ? "미니 모드 켬" + (tiny ? " (아주 작게)" : "") : "미니 모드 끔");
            _mini = on;
            _tiny = on && tiny;
            if (on)
            {
                _normalState = _covered ? FormWindowState.Maximized : WindowState;
                _normalPlace = _covered ? _preCover : WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
                _covered = false; _coverTries = 0;
                WindowState = FormWindowState.Normal;
                MinimumSize = tiny ? new Size(240, 120) : new Size(300, 360);
                var area = Screen.FromControl(this).WorkingArea;
                int width = (int)((tiny ? 320 : 380) * scale), height = (int)((tiny ? 190 : 600) * scale);
                Bounds = new Rectangle(area.Right - width - 16, area.Top + 16, width, height);
                TopMost = true;
                try { Opacity = _miniOpacity; } catch (Exception) { }
                if (OnPage) _web.CoreWebView2.Navigate(MainAddress + "?mini=1");
            }
            else
            {
                TopMost = _pin;
                try { Opacity = 1.0; } catch (Exception) { }
                MinimumSize = new Size((int)(900 * DeviceDpi / 96f), (int)(600 * DeviceDpi / 96f));   // 12-03: 배율 150% 에서도 화면 기준 900×600 아래로는 안 줄어들게 (점검한 가장 작은 창)
                if (_normalPlace.Width > 0) Bounds = _normalPlace;
                WindowState = _normalState == FormWindowState.Maximized ? FormWindowState.Maximized : FormWindowState.Normal;
                if (OnPage) _web.CoreWebView2.Navigate(MainAddress);
            }
        }

        private string _titleWant; private DateTime _titleAt = DateTime.MinValue; private System.Windows.Forms.Timer _titleTimer;
        private void TitleSoon()
        {
            if (_titleTimer == null) { _titleTimer = new System.Windows.Forms.Timer(); _titleTimer.Tick += (s, e) => { _titleTimer.Stop(); TitleNow(); }; }
            if (_titleTimer.Enabled) return;
            double wait = 3000 - (DateTime.UtcNow - _titleAt).TotalMilliseconds;
            _titleTimer.Interval = (int)Math.Max(50, Math.Min(3000, wait));
            _titleTimer.Start();
        }
        private void TitleNow()
        {
            try { string t = _titleWant; if (t != null && Text != t) { Text = t; _titleAt = DateTime.UtcNow; } } catch (Exception) { }
        }
        private static string TitleOf(string page) =>
            string.IsNullOrWhiteSpace(page) || page == "Yagobi" || page.StartsWith("http", StringComparison.OrdinalIgnoreCase) ? "Yagobi" : page + " · Yagobi";

        private bool IsLocal(string uri) =>
            uri == null || uri.StartsWith("about:", StringComparison.OrdinalIgnoreCase) || uri.StartsWith("data:", StringComparison.OrdinalIgnoreCase)
            || uri.StartsWith(_home, StringComparison.OrdinalIgnoreCase)
            || uri.StartsWith("http://localhost:" + _port.ToString(CultureInfo.InvariantCulture) + "/", StringComparison.OrdinalIgnoreCase);

        private static void OpenOutside(string uri)
        {
            if (uri == null || !(uri.StartsWith("https://", StringComparison.OrdinalIgnoreCase) || uri.StartsWith("http://", StringComparison.OrdinalIgnoreCase))) return;
            try { Process.Start(new ProcessStartInfo(uri) { UseShellExecute = true }); } catch (Exception) { }
        }

        /// <summary>Waits for the mod's dashboard (FM27 running with a career loaded).</summary>
        private void ShowWaiting()
        {
            if (!_ready) return;
            _web.CoreWebView2.NavigateToString(WaitingPage);
            _retry.Start();
        }

        // ── Updating from the waiting screen (FM27 closed) ──
        private UpdateInfo _update;
        private bool _updateChecking, _updateBusy;
        private string _updateState = "", _updateText = "";
        private int _updatePercent;
        private DateTime _updateAt = DateTime.MinValue;

        private static string Js(string text)
        {
            return (text ?? "").Replace("\\", "\\\\").Replace("'", "\\'").Replace("\r", " ").Replace("\n", " ");
        }

        private void SetUpdate(string state, string text, int percent)
        {
            _updateState = state ?? "";
            _updateText = text ?? "";
            _updatePercent = percent;
            PushUpdate();
        }

        /// <summary>Hands the update state to the waiting page (it does nothing on the dashboard).</summary>
        private void PushUpdate()
        {
            if (!_ready || _onDashboard || IsDisposed) return;
            try
            {
                _web.CoreWebView2.ExecuteScriptAsync("if(window.yUpd)yUpd('" + Js(_updateState) + "','" + Js(_updateText) + "'," + _updatePercent.ToString(CultureInfo.InvariantCulture) + ");");
            }
            catch (Exception) { }
        }

        private async void CheckUpdate(bool force)
        {
            if (_updateChecking || _updateBusy) return;
            if (!force && _updateAt != DateTime.MinValue && DateTime.UtcNow - _updateAt < TimeSpan.FromMinutes(30)) return;
            _updateChecking = true;
            SetUpdate("checking", "업데이트를 확인하고 있어요…", 0);
            UpdateInfo info = null;
            try { info = await Updater.CheckAsync(); }
            catch (Exception e) { YLog.Write("[경고] 업데이트 확인 실패: " + e.Message); }
            _updateChecking = false;
            if (IsDisposed) return;
            _update = info;
            _updateAt = DateTime.UtcNow;
            PushHot();   // hot-only-v1
            if (info == null) { SetUpdate("error", "업데이트를 확인하지 못했어요.", 0); return; }
            if (info.Error == "nogame" || info.Error == "nomod")
            {
                YLog.Write("업데이트 확인 건너뜀: 설치된 모드를 찾지 못함 (" + info.Error + ")");
                SetUpdate("none", "", 0);
                return;
            }
            if (info.Error != null)
            {
                YLog.Write("[경고] 업데이트 확인 실패: " + info.Error);
                SetUpdate("error", info.Error == "noasset" ? "새 버전 파일을 찾지 못했어요." : "업데이트를 확인하지 못했어요. 인터넷 연결을 확인해 주세요.", 0);
                return;
            }
            string have = info.Installed == null ? "" : "v" + info.Installed + " · ";
            YLog.Write("업데이트 확인: 설치 " + (info.Installed ?? "?") + " · 최신 " + info.Latest + " · " + info.Edition);
            if (info.TestBuild) SetUpdate("latest", "시험 빌드예요 · 업데이트 알림 끔 (" + have + info.EditionKo + ")", 0);
            else if (info.Newer && AutoUpdate.Enabled && info.SetupUrl != null && !AutoUpdate.GaveUp(info.Latest))
            {
                SetUpdate("available", "새 버전 v" + info.Latest + " 나왔어요 · 자동 업데이트로 FM27이 꺼져 있을 때 설치돼요 (지금 " + have + info.EditionKo + ")", 0);
                AutoPrefetch(info);
            }
            else if (info.Newer) SetUpdate("available", "새 버전 v" + info.Latest + " 나왔어요 (지금 " + have + info.EditionKo + ")", 0);
            else SetUpdate("latest", "최신 버전이에요 (" + have + info.EditionKo + ")", 0);
        }

        private async void StartUpdate(bool again)
        {
            if (_updateBusy || _update == null || _update.ZipUrl == null || (!again && !_update.Newer)) return;
            // auto-update-v1: a newer version with its setup program goes in the hidden way, with the copy kept for going back.
            if (!again && _update.SetupUrl != null && !_autoBusy)
            {
                if (AutoUpdate.GameRunning()) { SetUpdate("available", "FM27을 끄면 바로 업데이트할 수 있어요 (FM27이 켜져 있는 동안에는 파일을 바꾸지 않아요)", 0); return; }
                AutoPrefetch(_update, true);
                return;
            }
            _updateBusy = true;
            YLog.Write("업데이트 받기 시작: " + _update.Latest);
            SetUpdate("downloading", "v" + _update.Latest + " 받는 중…", 0);
            try
            {
                string label = "v" + _update.Latest + " 받는 중…";
                string launcher = await Updater.DownloadAsync(_update, percent =>
                {
                    try { BeginInvoke((Action)(() => { if (_updateState == "downloading") SetUpdate("downloading", label, Math.Max(0, Math.Min(100, percent))); })); } catch (Exception) { }
                });
                Updater.Launch(launcher);
                YLog.Write("업데이트 설치 창을 엶");
                SetUpdate("installing", "설치 창이 열렸어요. 설치가 끝나면 Yagobi가 저절로 다시 켜져요.", 100);
            }
            catch (Exception e)
            {
                YLog.Write("[오류] 업데이트 받기 실패: " + e);
                _updateBusy = false;
                SetUpdate("error", "업데이트를 받지 못했어요. 다운로드 페이지에서 직접 받아 주세요.", 0);
            }
        }

        // ── auto-update-v1 ──
        private bool _autoBusy, _autoOff;

        /// <summary>Downloads the setup program in the background; applies it right away when FM27 is closed and the
        /// waiting screen is up (Yagobi just started), else it waits for Yagobi's next start or its closing.</summary>
        private async void AutoPrefetch(UpdateInfo info, bool now = false)
        {
            if (_autoBusy || info == null || info.SetupUrl == null || !info.Newer || info.TestBuild) return;
            if (!now && (!AutoUpdate.Enabled || AutoUpdate.GaveUp(info.Latest))) return;
            _autoBusy = true;
            string exe = null;
            try
            {
                exe = AutoUpdate.Ready(info);
                if (exe == null)
                {
                    YLog.Write("자동 업데이트: v" + info.Latest + " 미리 받기");
                    if (now) SetUpdate("downloading", "v" + info.Latest + " 받는 중…", 0);
                    exe = await AutoUpdate.PrefetchAsync(info);
                    YLog.Write("자동 업데이트: 받음 · 확인 끝 (" + info.SetupName + ")");
                }
            }
            catch (Exception error)
            {
                YLog.Write("[경고] 자동 업데이트 받기 실패: " + error.Message);
                _autoBusy = false;
                if (now) SetUpdate("error", "업데이트를 받지 못했어요. 다운로드 페이지에서 직접 받아 주세요.", 0);
                return;
            }
            _autoBusy = false;
            if (exe == null || IsDisposed) return;
            if (OnPage && !now)   // off-view-v1 (Fable): never install + restart under someone reading records with FM off
            {
                if (HotPossible(info)) { AutoApplyHot(exe, info); return; }
                YLog.Write("자동 업데이트: 준비됨 · FM27이 꺼진 다음 야고비를 켜거나 끌 때 설치");
                return;
            }
            AutoApply(exe, info);
        }

        private async void AutoApply(string exe, UpdateInfo info)
        {
            if (_autoBusy) return;
            if (AutoUpdate.GameRunning())
            {
                if (HotPossible(info)) { AutoApplyHot(exe, info); return; }
                YLog.Write("자동 업데이트: FM27이 켜져 있어 다음에");
                return;
            }
            _autoBusy = true;
            YLog.Write("자동 업데이트 시작: v" + (info.Installed ?? "?") + " → v" + info.Latest);
            SetUpdate("applying", "자동 업데이트 중: v" + info.Latest + " · 1분쯤 걸려요. 끝나면 야고비가 저절로 다시 켜져요. FM27은 끝난 뒤에 켜 주세요.", 100);
            Process process = null;
            try { process = AutoUpdate.Start(exe, info); }
            catch (Exception error) { YLog.Write("[경고] 자동 업데이트 시작 실패: " + error.Message); }
            if (process == null) { _autoBusy = false; SetUpdate("available", "자동 업데이트를 시작하지 못했어요 · '지금 업데이트'를 눌러 주세요", 0); return; }
            int code = -1;
            try { await Task.Run(() => { process.WaitForExit(); code = process.ExitCode; }); } catch (Exception) { }
            try { process.Dispose(); } catch (Exception) { }
            _autoBusy = false;
            if (IsDisposed) return;
            // Still here: the update did not close this window (it ends by replacing and reopening it).
            YLog.Write("자동 업데이트 끝 (코드 " + code + ")");
            if (code == 2) SetUpdate("available", "FM27이 켜져 있어서 업데이트는 FM27을 끈 뒤에 할게요", 0);
            else if (code == 4 || code == 5) AutoFailed(code);
            else if (code == 0) { _updateAt = DateTime.MinValue; CheckUpdate(true); }
            else SetUpdate("available", "새 버전 v" + info.Latest + "이 있어요", 0);
        }

        // ── hot-v1: FM 켠 채로 바로 적용 ──
        private System.Windows.Forms.Timer _hotRetry;

        /// <summary>FM27 is running, the switch is on and the game folder has the FM-켠-채 loader.</summary>
        private static bool HotPossible(UpdateInfo info) => info != null && AutoUpdate.Enabled && AutoUpdate.HotEnabled && AutoUpdate.GameRunning() && AutoUpdate.HotLoader(info);

        /// <summary>The game says a match is on (or it does not answer): no update work now (fps first).</summary>
        private async Task<bool> MatchOrNoAnswer(bool requireIdle = false)
        {
            try
            {
                var request = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + _port.ToString(CultureInfo.InvariantCulture) + "/api/version");
                request.Timeout = 3000;
                request.Proxy = null;
                using (var response = (HttpWebResponse)await request.GetResponseAsync())
                using (var reader = new StreamReader(response.GetResponseStream(), Encoding.UTF8))
                {
                    string body = await reader.ReadToEndAsync();
                    // The bundled /api/version omits "match" altogether outside a match.
                    // Unknown or incomplete responses are not permission to retire a window.
                    if (requireIdle) return response.StatusCode != HttpStatusCode.OK
                        || !body.StartsWith("{\"version\":", StringComparison.Ordinal)
                        || !body.Contains(",\"fv\":") || !body.Contains(",\"mv\":\"")
                        || !body.EndsWith("\"}", StringComparison.Ordinal) || body.Contains("\"match\"");
                    return body.Contains("\"match\":1");
                }
            }
            catch (Exception) { return true; }
        }

        /// <summary>
        /// FM27 running: the setup program prepares the new core in the background (low priority), and the game switches
        /// to it at a quiet moment (never in a match). Nothing is shown now; Yagobi says one line once it has switched.
        /// In a match (or no answer from the game) it tries again in 10 minutes.
        /// </summary>
        private async void AutoApplyHot(string exe, UpdateInfo info)
        {
            if (_autoBusy || IsDisposed) return;
            _autoBusy = true;
            try
            {
                if (await MatchOrNoAnswer())
                {
                    YLog.Write("FM 켠 채 업데이트: 경기 중이라 10분 뒤에 (v" + info.Latest + ")");
                    if (_hotRetry == null)
                    {
                        _hotRetry = new System.Windows.Forms.Timer { Interval = 10 * 60 * 1000 };
                        _hotRetry.Tick += (s, e) => { _hotRetry.Stop(); try { if (_update != null && _update.Newer) AutoPrefetch(_update); } catch (Exception) { } };
                    }
                    _hotRetry.Stop(); _hotRetry.Start();
                    return;
                }
                YLog.Write("FM 켠 채 업데이트: v" + (info.Installed ?? "?") + " → v" + info.Latest + " 준비 (창 없음, 낮은 우선순위)");
                Process process = null;
                try { process = AutoUpdate.Start(exe, info, true, true); }
                catch (Exception error) { YLog.Write("[경고] FM 켠 채 업데이트 시작 실패: " + error.Message); }
                if (process == null) return;
                int code = -1;
                try { await Task.Run(() => { process.WaitForExit(); code = process.ExitCode; }); } catch (Exception) { }
                try { process.Dispose(); } catch (Exception) { }
                if (IsDisposed) return;
                YLog.Write("FM 켠 채 업데이트 준비 끝 (코드 " + code + ")");
                if (code == 0) { _updateAt = DateTime.MinValue; }
                else if (code == 4 || code == 5) AutoFailed(code);
            }
            finally { _autoBusy = false; }
        }

        /// <summary>The waiting page's 자동 업데이트 switch, and on the dashboard window.__yagobiAuto for 설정 and 패치 노트.</summary>
        private bool HotHere() { try { return _update != null && AutoUpdate.HotLoader(_update); } catch (Exception) { return false; } }

        /// <summary>hot-only-v1: once the first update check knows the install, add the FM-켠-채 keys to the page (no news re-send).</summary>
        private void PushHot()
        {
            if (!_ready || IsDisposed || !_onDashboard || !HotHere()) return;
            try
            {
                _web.CoreWebView2.ExecuteScriptAsync("if(window.__yagobiAuto){window.__yagobiAuto.hot=" + (AutoUpdate.HotEnabled ? "true" : "false") + ";window.__yagobiAuto.hotChosen=" + (AutoUpdate.HotChosen ? "true" : "false")
                    + ";try{window.dispatchEvent(new Event('yagobi-auto'))}catch(e){}}");
            }
            catch (Exception) { }
        }

        private void AutoFailed(int code)
        {
            var r = AutoUpdate.Unshown();
            bool recorded = r != null && r[0] == (code == 5 ? "broken" : "rolledback");
            if (OnPage && recorded) return;   // PushNews will display this result on the waiting screen.
            SetUpdate("error", AutoUpdate.Line(r, code), 0);
            if (recorded) AutoUpdate.MarkShown();
        }

        private void PushAuto()
        {
            if (!_ready || IsDisposed) return;
            try
            {
                if (!OnPage) { _web.CoreWebView2.ExecuteScriptAsync("if(window.yAuto)yAuto(" + (AutoUpdate.Enabled ? "true" : "false") + ");"); return; }
                var r = AutoUpdate.Unshown();
                string news = r == null ? "null" : "{result:'" + Js(r[0]) + "',from:'" + Js(r[1]) + "',to:'" + Js(r[2]) + "',hot:" + (r.Length > 4 && r[4] == "1" ? "true" : "false") + "}";
                // hot-only-v1 (Fable 6.0.0 final): the FM-켠-채 keys only when this install has the loader (AI edition, core\current.txt);
                // the basic edition and one-piece installs never show the 'FM 켠 채로 바로 적용' switch.
                string hot = HotHere() ? ",hot:" + (AutoUpdate.HotEnabled ? "true" : "false") + ",hotChosen:" + (AutoUpdate.HotChosen ? "true" : "false") : "";
                _web.CoreWebView2.ExecuteScriptAsync("window.__yagobiAuto={on:" + (AutoUpdate.Enabled ? "true" : "false") + ",chosen:" + (AutoUpdate.Chosen ? "true" : "false")
                    + hot + ",news:" + news
                    + "};try{window.dispatchEvent(new Event('yagobi-auto'))}catch(e){}");
                if (r != null && r[0] == "ok") AutoUpdate.MarkShown();   // Failures belong to the waiting screen.
            }
            catch (Exception) { }
        }

        /// <summary>The waiting screen: one line about the last automatic update (once), and the switch.</summary>
        private void PushNews()
        {
            if (!_ready || _onDashboard || IsDisposed) return;
            try
            {
                var r = AutoUpdate.Unshown();
                string line = AutoUpdate.Line(r);
                _web.CoreWebView2.ExecuteScriptAsync("if(window.yAuto)yAuto(" + (AutoUpdate.Enabled ? "true" : "false") + ");" + (line != null ? "if(window.yNews)yNews('" + Js(line) + "'," + (r[0] == "ok" ? "true" : "false") + ");" : ""));
                // Shown on the waiting screen; a successful one stays news for the dashboard's 패치 노트 until FM27 connects.
                if (r != null && r[0] != "ok") AutoUpdate.MarkShown();
            }
            catch (Exception) { }
        }

        private async void CheckServer()
        {
            if (!_ready || _onDashboard || _checking) return;
            _checking = true;
            string paired = _ovShare ? MainAddress : null;
            bool up = await Task.Run(() =>
            {
                if (paired != null) return HasIsolatedEntry(paired);
                try
                {
                    using (var client = new TcpClient())
                    {
                        var connect = client.BeginConnect("127.0.0.1", _port, null, null);
                        bool done = connect.AsyncWaitHandle.WaitOne(600);
                        if (!done) return false;
                        client.EndConnect(connect);
                        return true;
                    }
                }
                catch (Exception) { return false; }
            });
            _checking = false;
            if (!up || _onDashboard || IsDisposed) return;
            _retry.Stop();
            OfflineStop();   // off-view-v1
            _onDashboard = true;
            YLog.Write("게임에 연결됨");
            _web.CoreWebView2.Navigate(MainAddress);
        }

        private void NoEngine()
        {
            var answer = MessageBox.Show(this,
                "Yagobi 화면에 필요한 Microsoft Edge WebView2가 이 PC에 없어요.\n\n" +
                "[예] 설치 페이지 열기 (무료, 1분)\n[아니요] 이번엔 브라우저로 열기",
                "Yagobi", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Information);
            if (answer == DialogResult.Yes) OpenOutside("https://developer.microsoft.com/microsoft-edge/webview2/");
            else if (answer == DialogResult.No) OpenOutside(_home);
            _quit = true;
            Close();
        }

        private const string WaitingPage = @"<!doctype html><html lang=ko><meta charset=utf-8><title>Yagobi</title>
<style>
html,body{margin:0;height:100%;background:#0b1018;color:#eef2f8;font:15px/1.6 'Pretendard','Malgun Gothic',system-ui,sans-serif}
body{display:grid;place-items:center;background:radial-gradient(900px 420px at 70% -160px,rgba(242,140,40,.16),transparent 70%),#0b1018}
.c{width:min(460px,88vw);padding:34px 30px;border-radius:18px;background:#121a26;border:1px solid #233046;text-align:center}
.logo{width:64px;height:64px;margin:0 auto 14px;border-radius:16px;display:grid;place-items:center;font:900 38px/1 system-ui;color:#fff;
background:linear-gradient(135deg,#111a28 30%,#f28c28)}
h1{margin:0 0 6px;font-size:21px}p{margin:0;color:#9aa8bc}
.dot{display:inline-flex;align-items:center;gap:8px;margin-top:18px;padding:6px 14px;border-radius:999px;background:rgba(139,149,165,.12);border:1px solid rgba(139,149,165,.35);color:#c9d1dd;font-weight:800;font-size:13px}
.dot i{width:9px;height:9px;border-radius:50%;background:#8b95a5;animation:p 1.4s ease-in-out infinite}@keyframes p{50%{opacity:.3}}
ol{margin:18px 0 0;padding:14px 18px 14px 34px;border-radius:12px;background:#182232;text-align:left;color:#c9d1dd;font-size:13.5px}
.u{display:none;margin-top:14px;padding:12px 14px;border-radius:12px;background:#182232;border:1px solid #233046;text-align:left;font-size:13.5px;color:#c9d1dd}
.u b{display:block;color:#eef2f8}.u.available{border-color:#f28c28}.u.error b{color:#fca5a5}
.u small{display:block;margin-top:6px;color:#8b95a5;font-size:12px}
.u.applying{border-color:#3fbf7f}.au{display:grid;grid-template-columns:auto 1fr;column-gap:8px;align-items:center;margin-top:8px;padding-top:8px;border-top:1px solid #233046;font-weight:800;font-size:13px;color:#eef2f8;cursor:pointer}
.au input{grid-row:1/3;width:16px;height:16px;margin:0;accent-color:#f28c28}.au span{font-weight:400;color:#8b95a5;font-size:12px;line-height:1.45}
.n{display:none;margin-top:14px;padding:10px 14px;border-radius:12px;background:rgba(63,191,127,.12);border:1px solid rgba(63,191,127,.45);text-align:left;font-size:13.5px;font-weight:700;color:#d6f5e4}.n.bad{background:rgba(229,72,77,.10);border-color:rgba(229,72,77,.45);color:#fcd3d3}
.tb{display:none;position:fixed;top:0;left:0;right:0;height:38px;align-items:center;padding-left:14px;font-weight:800;font-size:13px;color:#9aa8bc;app-region:drag;-webkit-app-region:drag;background:rgba(11,16,24,.6);border-bottom:1px solid #1a2433}
.tb span{flex:1}.tb button{app-region:no-drag;-webkit-app-region:no-drag;width:46px;height:38px;border:0;background:transparent;color:#c9d1dd;font-size:15px;cursor:pointer}
.tb button:hover{background:#1c2636}.tb button.x:hover{background:#e5484d;color:#fff}
.bar{display:none;height:8px;margin-top:8px;border-radius:4px;background:#0b1018;overflow:hidden}.bar i{display:block;height:100%;width:0;background:#f28c28}
.ua{margin-top:8px}.ua button,.ua a{display:none;margin-right:6px;padding:7px 14px;border-radius:9px;border:1px solid #33435c;background:#121a26;color:#eef2f8;font-weight:800;font-size:13px;font-family:inherit;cursor:pointer;text-decoration:none}
.ua #ubtn{background:#f28c28;border-color:#f28c28;color:#1a1206}
.dls{margin-top:16px;display:flex;justify-content:center;gap:18px;flex-wrap:wrap}.dl{border:0;background:none;color:#8b95a5;font:inherit;font-size:12.5px;text-decoration:underline;cursor:pointer}
.d{display:none;margin-top:10px;padding:12px 14px;border-radius:12px;background:#182232;border:1px solid #233046;text-align:left;font-size:13.5px;color:#c9d1dd}
.of{display:none;margin-top:16px;padding:12px 14px;border-radius:12px;background:#182232;border:1px solid #233046;text-align:left}.of>b{display:block;font-size:14px}.of>small{display:block;color:#8b95a5;font-size:12px;margin-bottom:4px}
.ofr{display:flex;align-items:center;gap:10px;width:100%;margin-top:8px;padding:9px 10px;border-radius:10px;border:1px solid #2b3a52;background:#121a26;color:#eef2f8;font:inherit;text-align:left;cursor:pointer}.ofr:hover{border-color:#f28c28}
.ofr i{flex:none;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:900;background:#3a4a66;color:#fff}.ofr span{flex:1;min-width:0}.ofr span b{display:block;font-size:14px}.ofr span em{display:block;font-style:normal;color:#9aa8bc;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ofr u{flex:none;text-decoration:none;padding:6px 11px;border-radius:8px;border:1px solid #33435c;font-weight:800;font-size:12.5px}.ofr.on u{background:#f28c28;border-color:#f28c28;color:#1a1206}.ofx{display:block;margin-top:6px;color:#fca5a5;font-size:12px}
.rn{display:none;margin-top:10px;padding:12px 14px;border-radius:12px;background:#182232;border:1px solid #233046;text-align:left;font-size:13.5px;color:#c9d1dd}.rn b{color:#eef2f8}
.d .ua button{display:inline-block;margin-top:4px}.d #d2{border-color:#e5484d;color:#fca5a5}.d small{display:block;margin-top:8px;color:#8b95a5;font-size:12px}
</style>
<div class=tb id=tb><span>Yagobi</span><button onclick=""yPost('win:min')"" title='최소화'>&#8211;</button><button onclick=""yPost('win:max')"" title='크게 / 원래대로'>&#9633;</button><button class=x onclick=""yPost('win:close')"" title='닫기'>&#10005;</button></div>
<div class=c><div class=logo>Y</div><h1>FM27을 기다리고 있어요</h1><p>게임이 켜지면 자동으로 연결돼요.</p>
<span class=dot><i></i>연결 대기 중</span>
<ol><li>FM27을 실행하고 커리어를 불러오세요.</li><li>잠시 뒤 이 창에 실시간 대시보드가 나와요.</li><li>창은 켜 둔 채로 게임을 해도 돼요.</li></ol>
<div class=n id=un></div>
<div class=of id=of><b>그동안 기록 보기</b><small>FM 없이도 마지막으로 본 기록을 그대로 열어요</small><div id=ofl></div></div>
<div class=u id=u><b id=ut></b><div class=bar id=ub><i id=ui></i></div><div class=ua><button id=ubtn>지금 업데이트</button><button id=uchk>업데이트 확인</button><button id=ure>다시 설치</button><a id=ulnk href='https://github.com/YagoBi123/FM27-Season-Recap-KR/releases/latest'>다운로드 페이지</a></div><small id=us>FM27을 켜지 않아도 여기서 바로 업데이트할 수 있어요.</small><label class=au><input type=checkbox id=uauto checked><b>자동 업데이트</b><span>FM27이 꺼져 있을 때 알아서 설치 · 문제가 생기면 이전 버전으로 복구를 시도해요</span></label></div>
<div class=dls><button class=dl id=rpt title='FM이 튕기거나 안 켜질 때: 기록 파일을 만들고 GitHub 신고 양식을 열어요'>🐞 오류 신고</button><button class=dl id=dlt>🗑️ 야고비 삭제</button></div>
<div class=rn id=rn></div>
<div class=d id=d><b>야고비를 지울까요?</b> FM27 게임과 세이브는 그대로예요.
<div class=ua><button id=d1>📦 기록 남기고 지우기</button><button id=d2>🧹 싹 다 지우기</button></div>
<small id=dn>기록 남기고: 기록 · Y코인 · 카드만 남기고 나머지는 모두 지워요. 다시 설치하면 이어져요.<br>싹 다: 야고비가 만든 파일을 하나도 남김없이 지워요. 되돌릴 수 없어요.<br>누르면 야고비 설치·관리의 제거 화면이 열리고 거기서 한 번 더 확인해요.</small></div></div>
<script>
function yPost(m){try{window.chrome.webview.postMessage(m)}catch(e){}}
function yOff(a){var o=document.getElementById('of'),l=document.getElementById('ofl');if(!a||!a.length){o.style.display='none';return}l.innerHTML='';a.forEach(function(x,i){var m={};try{m=typeof x.m==='string'?JSON.parse(x.m):(x.m||{})}catch(e){}var b=document.createElement('button');b.type='button';b.className='ofr'+(i?'':' on');var d=document.createElement('i');d.textContent=(m.club||'?').slice(0,1);if(/^#[0-9a-f]{6}$/i.test(m.color||''))d.style.background=m.color;var t=document.createElement('span');var n=document.createElement('b');n.textContent=m.club||x.key;var s=document.createElement('em');s.textContent=[m.date,m.div,m.pos,m.seasons?m.seasons+'시즌째':''].filter(Boolean).join(' · ')||x.at;t.appendChild(n);t.appendChild(s);var g=document.createElement('u');g.textContent=i?'보기':'기록 보기';b.appendChild(d);b.appendChild(t);b.appendChild(g);b.onclick=function(){g.textContent='여는 중…';yPost('off:open:'+x.key)};l.appendChild(b)});o.style.display='block'}
window.yOffFail=function(){var l=document.getElementById('ofl');l.insertAdjacentHTML('beforeend','<small class=ofx>기록 파일을 못 열었어요. FM을 켜면 바로 이어져요.</small>')};
if(window.__yagobiFrameless)document.getElementById('tb').style.display='flex';
function ySet(id,on){document.getElementById(id).style.display=on?'inline-block':'none'}
function yUpd(s,t,p){var u=document.getElementById('u');if(!s||s=='none'){u.style.display='none';return}
u.style.display='block';u.className='u '+s;document.getElementById('ut').textContent=t||'';
document.getElementById('ub').style.display=s=='downloading'?'block':'none';document.getElementById('ui').style.width=(p||0)+'%';
ySet('ubtn',s=='available');document.querySelector('.au').style.display=(s=='applying'||s=='downloading'||s=='checking')?'none':'grid';ySet('ure',s=='latest');ySet('uchk',s=='latest'||s=='error'||s=='available');ySet('ulnk',s=='error');
document.getElementById('us').style.display=(s=='available'||s=='latest')?'block':'none'}
document.getElementById('ubtn').onclick=function(){yPost('update:install')};
function yAuto(on){document.getElementById('uauto').checked=!!on}
function yNews(t,ok){var n=document.getElementById('un');n.textContent=t;n.className='n'+(ok?'':' bad');n.style.display='block'}
document.getElementById('uauto').onchange=function(){yPost('set:autoupd:'+(this.checked?1:0))};
document.getElementById('uchk').onclick=function(){yPost('update:check')};
document.getElementById('ure').onclick=function(){yPost('update:reinstall')};
document.getElementById('rpt').onclick=function(){var b=this;b.disabled=true;b.textContent='⏳ 신고 파일 만드는 중…';yPost('fb:make:bug\u001fwaiting\u001f0')};
window.yFbMade=function(r){var b=document.getElementById('rpt'),n=document.getElementById('rn');b.disabled=false;b.textContent='🐞 오류 신고';n.style.display='block';n.innerHTML=r.ok?'✅ <b>'+r.name+'</b> 파일을 만들었어요 (문서 › 야고비 오류 신고 폴더, 방금 열렸어요).<br>열린 GitHub 양식에 무슨 일이 있었는지 적고, 맨 아래 칸에 이 파일을 끌어다 놓은 뒤 <b>Create</b>를 누르면 끝이에요.':'⚠️ '+(r.why||'파일을 만들지 못했어요')+'. 열린 GitHub 양식에 무슨 일이 있었는지만 적어 주세요.'};
document.getElementById('dlt').onclick=function(){var d=document.getElementById('d');d.style.display=d.style.display=='block'?'none':'block'};
function yDel(all){document.getElementById('d1').disabled=document.getElementById('d2').disabled=true;document.getElementById('dn').textContent='삭제 화면을 여는 중…';yPost(all?'app:uninstall:all':'app:uninstall')}
document.getElementById('d1').onclick=function(){yDel(false)};document.getElementById('d2').onclick=function(){yDel(true)};
window.yUninstall=function(r){document.getElementById('dn').innerHTML=r=='ok'?'✅ 삭제 화면을 열었어요. 야고비는 곧 닫혀요.':'설치·관리 프로그램이 없어요 (zip 설치). FM27 폴더의 <b>BepInEx\\plugins\\SeasonRecapKR</b> · <b>SeasonRecapAI</b> 폴더와 <b>%LOCALAPPDATA%\\Programs\\Yagobi</b> 폴더를 지우면 돼요. 기록까지 지우려면 <b>%LOCALAPPDATA%\\Yagobi</b> · <b>SeasonRecapKR</b>, 문서의 <b>SeasonReviews-KO</b> 폴더도 지우세요.'};
</script></html>";
    }
    // v5.19.1: how the FM <-> Yagobi switch went in this run of Yagobi, and which programs took the focus. Read by
    // 설정 > 문제 진단; every failure is also in Yagobi.log with the program in front, so bug reports carry it.
    internal static class SwitchStats
    {
        private static readonly object Gate = new object();
        private static int _ok, _retried, _fail, _streak;
        private static readonly System.Collections.Generic.Dictionary<string, int> _seen = new System.Collections.Generic.Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        private static readonly System.Collections.Generic.Dictionary<string, string> _kind = new System.Collections.Generic.Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        private static readonly System.Collections.Generic.Dictionary<string, DateTime> _logged = new System.Collections.Generic.Dictionary<string, DateTime>(StringComparer.OrdinalIgnoreCase);

        // Programs known to put overlays, toasts or hidden windows in front of games: name prefix -> (label, tip).
        private static readonly (string pre, string label, string tip)[] KnownList =
        {
            ("gamebar", "Xbox Game Bar", "Windows 설정 > 게임 > Xbox Game Bar를 끄면 돼요"),
            ("steamwebhelper", "Steam 오버레이·알림", "Steam 설정 > 게임 중 > 'Steam 오버레이 사용'과 게임 중 알림을 끄면 돼요"),
            ("gameoverlayui", "Steam 오버레이", "Steam 설정 > 게임 중 > 'Steam 오버레이 사용'을 끄면 돼요"),
            ("discord", "디스코드 오버레이", "디스코드 설정 > 게임 오버레이 > 끄기 (또는 FM만 끄기)"),
            ("nvidia overlay", "NVIDIA 오버레이", "NVIDIA 앱에서 Alt+Z > 설정 > 게임 내 오버레이 끄기"),
            ("nvcontainer", "NVIDIA 오버레이", "NVIDIA 앱에서 Alt+Z > 설정 > 게임 내 오버레이 끄기"),
            ("razer", "Razer 오버레이", "Razer Cortex/Synapse에서 게임 오버레이·FPS 표시를 끄면 돼요"),
            ("logioverlay", "Logitech 오버레이", "Logitech G HUB 설정에서 게임 내 알림을 끄면 돼요"),
            ("rtss", "RivaTuner 화면 표시", "RivaTuner(RTSS)에서 FM을 제외하거나 OSD를 끄면 돼요"),
            ("msiafterburner", "MSI Afterburner", "Afterburner의 화면 표시(OSD)를 끄면 돼요"),
            ("fpsrunner", "FPS 표시 프로그램", "FPS 표시를 끄면 돼요"),
            ("hncupdatetray", "한컴 자동 업데이트", "작업 표시줄 트레이의 한컴 업데이트를 종료하거나 자동 업데이트를 끄면 돼요"),
            ("fmax", "fmax", "FM과 같이 쓰는 도구라면 경기 중에는 창을 최소화해 두면 돼요"),
            ("obs", "OBS", "방송 중이면 OBS 미리보기 창을 FM 뒤로 두면 돼요"),
            ("medal", "Medal 녹화 오버레이", "Medal 설정에서 게임 내 오버레이를 끄면 돼요"),
            ("overwolf", "Overwolf", "Overwolf 설정에서 게임 내 오버레이를 끄면 돼요"),
            ("remoting_desktop", "Chrome 원격 데스크톱", "원격으로 볼 때만 생겨요. 그대로 둬도 돼요"),
        };
        internal static string Known(string proc)
        {
            if (string.IsNullOrEmpty(proc)) return null;
            foreach (var k in KnownList) if (proc.StartsWith(k.pre, StringComparison.OrdinalIgnoreCase)) return k.label + "|" + k.tip;
            return null;
        }
        // A focus stealer was in front when a switch started (the switch goes on and takes the focus back).
        internal static void Stolen(IntPtr w)
        {
            string n = MainForm.ProcOf(w), k = MainForm.StealerKind(w) ?? "?";
            lock (Gate)
            {
                _seen[n] = (_seen.TryGetValue(n, out int c) ? c : 0) + 1; _kind[n] = k;
                if (_logged.TryGetValue(n, out var at) && (DateTime.UtcNow - at).TotalMinutes < 10) return;
                _logged[n] = DateTime.UtcNow;
            }
            YLog.Write("[전환] 앞 창이 " + n + " (" + k + ") · 포커스 뺏는 창으로 보고 FM 기준으로 전환");
        }
        internal static void Ok(string what, int tries, IntPtr blocker)
        {
            lock (Gate) { _ok++; _streak = 0; if (tries > 0) _retried++; }
            if (tries > 0) YLog.Write("[전환] " + what + ": " + tries + "번 다시 시도해서 성공" + (blocker != IntPtr.Zero ? " · 막던 창 " + MainForm.ProcOf(blocker) + " (" + (MainForm.StealerKind(blocker) ?? "app") + ")" : ""));
        }
        internal static int Fail(string what, IntPtr front)
        {
            string n = MainForm.ProcOf(front), k = MainForm.StealerKind(front) ?? "app";
            int st;
            lock (Gate) { _fail++; st = ++_streak; _seen[n] = (_seen.TryGetValue(n, out int c) ? c : 0) + 1; _kind[n] = k; }
            YLog.Write("[전환 실패] " + what + ": FM을 앞으로 못 가져옴 · 앞 창 " + n + " (" + k + ") · 연속 " + st + "번");
            return st;
        }
        private static string J(string v) => "\"" + (v ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\n", " ").Replace("\r", " ") + "\"";
        internal static string Json(System.Collections.Generic.IEnumerable<string> running, bool fmFound, string folder)
        {
            var sb = new System.Text.StringBuilder();
            lock (Gate)
            {
                int total = _ok + _fail;
                sb.Append("{\"ok\":").Append(_ok).Append(",\"retried\":").Append(_retried).Append(",\"fail\":").Append(_fail)
                  .Append(",\"rate\":").Append(total == 0 ? "null" : ((int)Math.Round(100.0 * _ok / total)).ToString(CultureInfo.InvariantCulture))
                  .Append(",\"fm\":").Append(fmFound ? "true" : "false").Append(",\"log\":").Append(J(Path.Combine(folder, "Yagobi.log")));
                sb.Append(",\"seen\":[");
                bool first = true;
                foreach (var kv in _seen)
                {
                    var kn = Known(kv.Key); if (!first) sb.Append(','); first = false;
                    sb.Append("{\"name\":").Append(J(kv.Key)).Append(",\"n\":").Append(kv.Value).Append(",\"kind\":").Append(J(_kind.TryGetValue(kv.Key, out var kd) ? kd : ""))
                      .Append(",\"label\":").Append(J(kn == null ? "" : kn.Split('|')[0])).Append(",\"tip\":").Append(J(kn == null ? "" : kn.Split('|')[1])).Append('}');
                }
                sb.Append("],\"running\":[");
                first = true;
                foreach (var r in running)
                {
                    var kn = Known(r); if (kn == null) continue; if (!first) sb.Append(','); first = false;
                    sb.Append("{\"name\":").Append(J(r)).Append(",\"label\":").Append(J(kn.Split('|')[0])).Append(",\"tip\":").Append(J(kn.Split('|')[1])).Append('}');
                }
                sb.Append("]}");
            }
            return sb.ToString();
        }
    }

    /// <summary>v5.19.2: the message the window's thread is dispatching now. A stall's stack ends in DispatchMessageW
    /// (a native window procedure, e.g. WebView2's), so the window class and message say which one waits.</summary>
    // stall-op-v1 (12-08: the window stood still 3–16 s some 50 times in one afternoon, always inside the screen engine's own work on
    // the window thread, FM untouched): the last few things this program asked of its windows (overlay show/hide/size/shape, a
    // window made or closed, the main window activated) are kept in memory and written only into the [멈춤] line, so the next
    // stall names what was asked just before it. Nothing is logged otherwise.
    internal static class UiOp
    {
        private static readonly string[] _what = new string[6]; private static readonly long[] _at = new long[6]; private static int _n;
        public static void Note(string what) { try { int i = (System.Threading.Interlocked.Increment(ref _n) & 0x7fffffff) % 6; _what[i] = what; System.Threading.Interlocked.Exchange(ref _at[i], DateTime.UtcNow.Ticks); } catch (Exception) { } }
        public static string Describe()
        {
            try
            {
                var now = DateTime.UtcNow; var list = new System.Collections.Generic.List<System.Collections.Generic.KeyValuePair<double, string>>();
                for (int i = 0; i < 6; i++) { long t = System.Threading.Interlocked.Read(ref _at[i]); string w = _what[i]; if (t == 0 || w == null) continue; list.Add(new System.Collections.Generic.KeyValuePair<double, string>((now - new DateTime(t, DateTimeKind.Utc)).TotalSeconds, w)); }
                if (list.Count == 0) return "창 작업 없음";
                list.Sort((x, y) => x.Key.CompareTo(y.Key));
                var sb = new System.Text.StringBuilder("창 작업");
                foreach (var p in list) sb.Append(" [" + p.Value + " " + p.Key.ToString("0.0", CultureInfo.InvariantCulture) + "초 전]");
                return sb.ToString();
            }
            catch (Exception) { return "창 작업 ?"; }
        }
    }

    internal sealed class LastMessage : IMessageFilter
    {
        private static IntPtr _hwnd; private static int _msg; private static long _at;
        public bool PreFilterMessage(ref Message m) { _hwnd = m.HWnd; _msg = m.Msg; _at = DateTime.UtcNow.Ticks; return false; }
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetClassName(IntPtr w, System.Text.StringBuilder s, int n);
        [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr w, out uint pid);
        public static string Describe()
        {
            try
            {
                var h = _hwnd; var sb = new System.Text.StringBuilder(128);
                if (h != IntPtr.Zero) GetClassName(h, sb, 128);
                uint pid = 0; if (h != IntPtr.Zero) GetWindowThreadProcessId(h, out pid);
                double ago = (DateTime.UtcNow - new DateTime(System.Threading.Interlocked.Read(ref _at), DateTimeKind.Utc)).TotalSeconds;
                return "메시지 0x" + _msg.ToString("X4") + " → " + (sb.Length > 0 ? sb.ToString() : "창 없음") + (pid != 0 && pid != (uint)Process.GetCurrentProcess().Id ? " (다른 프로세스 " + pid + ")" : "") + ", " + ago.ToString("0.0", CultureInfo.InvariantCulture) + "초 전";
            }
            catch (Exception e) { return "?" + e.GetType().Name; }
        }
    }
}
