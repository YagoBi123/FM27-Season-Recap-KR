for root in ['/home/claude/src_ai/SeasonRecapAI','/home/claude/src/SeasonRecap']:
    f=root+'/src/Yagobi/Program.cs'; raw=open(f,'rb').read(); bom=raw.startswith(b'\xef\xbb\xbf'); s=raw.decode('utf-8-sig')
    def rep(a,b,n=1):
        global s
        assert s.count(a)==n,(s.count(a),a[:60]); s=s.replace(a,b)
    rep("using System.Net.Sockets;\n","using System.Net.Sockets;\nusing System.Runtime.InteropServices;\n")
    rep("        private static string TrayFile =>","""        private static string FrameFile => Path.Combine(Folder, "titlebar.txt");

        /// <summary>Yagobi's own top bar in place of the Windows title bar (on unless switched off in the tray menu).</summary>
        public static bool OwnTitleBar
        {
            get { try { return !File.Exists(FrameFile) || File.ReadAllText(FrameFile).Trim() != "0"; } catch (Exception) { return true; } }
            set { try { Directory.CreateDirectory(Folder); File.WriteAllText(FrameFile, value ? "1" : "0"); } catch (Exception) { } }
        }

        private static string TrayFile =>""")
    rep("""        private NotifyIcon _tray;
        private bool _quit;
""","""        private NotifyIcon _tray;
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

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            // Ask Windows to work the frame out again, now without the title bar.
            if (_frameless) { try { SetWindowPos(Handle, IntPtr.Zero, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0004 | 0x0010 | 0x0020); } catch (Exception) { } }
        }

        protected override void WndProc(ref Message m)
        {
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
""")
    rep("""                menu.Items.Add(keep);
""","""                menu.Items.Add(keep);
                var bar = new ToolStripMenuItem("Yagobi 자체 제목줄 쓰기 (다시 켜면 적용)") { Checked = Settings.OwnTitleBar, CheckOnClick = true };
                bar.CheckedChanged += (s, e) => Settings.OwnTitleBar = bar.Checked;
                menu.Items.Add(bar);
""")
    rep("""            core.Settings.IsZoomControlEnabled = true;
""","""            core.Settings.IsZoomControlEnabled = true;
            if (_frameless)
            {
                // Lets the page's top bar move the window; the page learns that it has to draw the window buttons.
                try { core.Settings.IsNonClientRegionSupportEnabled = true; } catch (Exception e) { YLog.Write("[알림] 창 끌기 설정 실패: " + e.Message); }
                try { await core.AddScriptToExecuteOnDocumentCreatedAsync("window.__yagobiFrameless = true;"); } catch (Exception) { }
            }
""")
    rep("""                else if (message == "update:check") CheckUpdate(true);""","""                else if (message == "win:min") WindowState = FormWindowState.Minimized;
                else if (message == "win:max") { if (!_mini) WindowState = WindowState == FormWindowState.Maximized ? FormWindowState.Normal : FormWindowState.Maximized; }
                else if (message == "win:close") Close();
                else if (message == "update:check") CheckUpdate(true);""")
    open(f,'w',encoding='utf-8-sig' if bom else 'utf-8',newline='').write(s); print('ok')
