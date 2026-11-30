for root in ['/home/claude/src_ai/SeasonRecapAI','/home/claude/src/SeasonRecap']:
    f=root+'/src/Yagobi/Program.cs'; raw=open(f,'rb').read(); bom=raw.startswith(b'\xef\xbb\xbf'); s=raw.decode('utf-8-sig')
    def rep(a,b,n=1):
        global s
        assert s.count(a)==n,(s.count(a),a[:60]); s=s.replace(a,b)
    rep("""        private static string PlaceFile => Path.Combine(Folder, "window.txt");
""","""        private static string PlaceFile => Path.Combine(Folder, "window.txt");
        private static string TrayFile => Path.Combine(Folder, "tray.txt");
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
""")
    rep("""        private Rectangle _normalPlace;
        private FormWindowState _normalState;
""","""        private Rectangle _normalPlace;
        private FormWindowState _normalState;
        // The icon beside the clock: closing the window leaves Yagobi running there, like a messenger.
        private NotifyIcon _tray;
        private bool _quit;
""")
    rep("""            FormClosing += (s, e) =>
            {
                if (_mini) { Settings.SavePlace(_normalPlace, _normalState == FormWindowState.Maximized); return; }
                var place = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
                Settings.SavePlace(place, WindowState == FormWindowState.Maximized);
            };
""","""            try
            {
                _tray = new NotifyIcon { Icon = Icon ?? SystemIcons.Application, Text = "Yagobi", Visible = true };
                var menu = new ContextMenuStrip();
                menu.Items.Add("Yagobi 열기", null, (s, e) => BringToFront2());
                var keep = new ToolStripMenuItem("닫기(X)를 눌러도 여기에 남기") { Checked = Settings.Tray, CheckOnClick = true };
                keep.CheckedChanged += (s, e) => Settings.Tray = keep.Checked;
                menu.Items.Add(keep);
                menu.Items.Add(new ToolStripSeparator());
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
                    var place = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
                    Settings.SavePlace(place, WindowState == FormWindowState.Maximized);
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
                try { if (_tray != null) { _tray.Visible = false; _tray.Dispose(); } } catch (Exception) { }
            };
""")
    rep("""        public void BringToFront2()
        {
            if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;""","""        public void BringToFront2()
        {
            if (!Visible) Show();
            if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;""")
    rep("""                OpenOutside(_home);
                Close();
                return;""","""                OpenOutside(_home);
                _quit = true;
                Close();
                return;""")
    rep("""            else if (answer == DialogResult.No) OpenOutside(_home);
            Close();""","""            else if (answer == DialogResult.No) OpenOutside(_home);
            _quit = true;
            Close();""")
    open(f,'w',encoding='utf-8-sig' if bom else 'utf-8',newline='').write(s); print('ok',root)
