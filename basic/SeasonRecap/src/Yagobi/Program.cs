using System;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Net.Sockets;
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
            // Started by the game (older mod versions did that, and Steam passes SteamAppId to everything the
            // game starts): Steam would count this window as part of FM27 and keep the game "running" after
            // it closed. Yagobi starts itself again through Explorer, outside the game, and this copy ends.
            if (StartedByGame() && RestartOutside()) return;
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
                Application.Run(form);
            }
        }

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
    internal static class YLog
    {
        private static readonly object Gate = new object();

        public static void Write(string line)
        {
            try
            {
                lock (Gate)
                {
                    Directory.CreateDirectory(Settings.Folder);
                    string file = Path.Combine(Settings.Folder, "Yagobi.log");
                    if (File.Exists(file) && new FileInfo(file).Length > 256 * 1024)
                    {
                        string old = Path.Combine(Settings.Folder, "Yagobi.1.log");
                        if (File.Exists(old)) File.Delete(old);
                        File.Move(file, old);
                    }
                    File.AppendAllText(file, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture) + " " + line + "\r\n", new System.Text.UTF8Encoding(false));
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

    internal sealed class MainForm : Form
    {
        private readonly int _port;
        private readonly string _home;
        private readonly WebView2 _web;
        private readonly System.Windows.Forms.Timer _retry = new System.Windows.Forms.Timer { Interval = 2000 };
        private bool _ready, _onDashboard, _checking, _mini;
        // Mini window see-through level (the page asks for it; 1 = solid). Only the mini window uses it.
        private double _miniOpacity = 1.0;
        private Rectangle _normalPlace;
        private FormWindowState _normalState;

        public MainForm(int port)
        {
            _port = port;
            _home = "http://127.0.0.1:" + port.ToString(CultureInfo.InvariantCulture) + "/";
            Text = "Yagobi";
            BackColor = Color.FromArgb(11, 16, 24);
            MinimumSize = new Size(900, 600);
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
            _retry.Tick += (s, e) => CheckServer();
            Load += async (s, e) => await StartAsync();
            FormClosing += (s, e) =>
            {
                if (_mini) { Settings.SavePlace(_normalPlace, _normalState == FormWindowState.Maximized); return; }
                var place = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
                Settings.SavePlace(place, WindowState == FormWindowState.Maximized);
            };
        }

        public void BringToFront2()
        {
            if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
            Activate();
            TopMost = true;
            TopMost = false;
        }

        private async Task StartAsync()
        {
            try
            {
                Directory.CreateDirectory(Settings.Folder);
                var environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Settings.Folder, "WebView2"));
                await _web.EnsureCoreWebView2Async(environment);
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
                Close();
                return;
            }

            var core = _web.CoreWebView2;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.IsZoomControlEnabled = true;
            core.DocumentTitleChanged += (s, e) => Text = TitleOf(core.DocumentTitle);
            // The page asks for the small always-on-top window (and back).
            core.WebMessageReceived += (s, e) =>
            {
                string message = null;
                try { message = e.TryGetWebMessageAsString(); } catch (Exception) { }
                if (message == "mini:on") SetMini(true, false);
                else if (message == "mini:tiny") SetMini(true, true);
                else if (message == "mini:off") SetMini(false, false);
                else if (message != null && message.StartsWith("opacity:", StringComparison.Ordinal)
                    && int.TryParse(message.Substring(8), NumberStyles.None, CultureInfo.InvariantCulture, out int percent))
                {
                    _miniOpacity = Math.Max(30, Math.Min(100, percent)) / 100.0;
                    try { if (_mini) Opacity = _miniOpacity; } catch (Exception) { }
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
                if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited || e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessUnresponsive)
                    try { BeginInvoke((Action)(() => { try { _web.CoreWebView2.Reload(); } catch (Exception) { } })); } catch (Exception) { }
            };
            core.NavigationCompleted += (s, e) =>
            {
                if (!_onDashboard) return;
                if (!e.IsSuccess)
                {
                    YLog.Write("대시보드 연결 끊김 (" + e.WebErrorStatus + "): 다시 기다림");
                    // The game closed before the page came: wait again.
                    _onDashboard = false;
                    ShowWaiting();
                }
            };
            _ready = true;
            ShowWaiting();
            CheckServer();
        }

        /// <summary>Mini mode: a small window kept above the game with the table position, form
        /// and the next match. Its place is remembered separately from the big window's.</summary>
        private bool _tiny;
        private void SetMini(bool on, bool tiny)
        {
            if (!_ready) return;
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
                _normalState = WindowState;
                _normalPlace = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
                WindowState = FormWindowState.Normal;
                MinimumSize = tiny ? new Size(240, 120) : new Size(300, 360);
                var area = Screen.FromControl(this).WorkingArea;
                int width = (int)((tiny ? 320 : 380) * scale), height = (int)((tiny ? 190 : 600) * scale);
                Bounds = new Rectangle(area.Right - width - 16, area.Top + 16, width, height);
                TopMost = true;
                try { Opacity = _miniOpacity; } catch (Exception) { }
                if (_onDashboard) _web.CoreWebView2.Navigate(_home + "?mini=1");
            }
            else
            {
                TopMost = false;
                try { Opacity = 1.0; } catch (Exception) { }
                MinimumSize = new Size(900, 600);
                if (_normalPlace.Width > 0) Bounds = _normalPlace;
                WindowState = _normalState == FormWindowState.Maximized ? FormWindowState.Maximized : FormWindowState.Normal;
                if (_onDashboard) _web.CoreWebView2.Navigate(_home);
            }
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

        private async void CheckServer()
        {
            if (!_ready || _onDashboard || _checking) return;
            _checking = true;
            bool up = await Task.Run(() =>
            {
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
            _onDashboard = true;
            YLog.Write("게임에 연결됨");
            _web.CoreWebView2.Navigate(_home);
        }

        private void NoEngine()
        {
            var answer = MessageBox.Show(this,
                "Yagobi 화면에 필요한 Microsoft Edge WebView2가 이 PC에 없어요.\n\n" +
                "[예] 설치 페이지 열기 (무료, 1분)\n[아니요] 이번엔 브라우저로 열기",
                "Yagobi", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Information);
            if (answer == DialogResult.Yes) OpenOutside("https://developer.microsoft.com/microsoft-edge/webview2/");
            else if (answer == DialogResult.No) OpenOutside(_home);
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
</style>
<div class=c><div class=logo>Y</div><h1>FM27을 기다리고 있어요</h1><p>게임이 켜지면 자동으로 연결돼요.</p>
<span class=dot><i></i>연결 대기 중</span>
<ol><li>FM27을 실행하고 커리어를 불러오세요.</li><li>잠시 뒤 이 창에 실시간 대시보드가 나와요.</li><li>창은 켜 둔 채로 게임을 해도 돼요.</li></ol></div></html>";
    }
}
