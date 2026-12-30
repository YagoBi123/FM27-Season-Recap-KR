using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Yagobi
{
    /// <summary>
    /// The small panel shown over the game's 3D match: the coach's line and a thin row of match numbers.
    /// It never takes the keyboard or the mouse (clicks go to the game underneath), is always above other
    /// windows and is see-through while there is nothing to show. The page inside (the dashboard opened with
    /// "?overlay=1") decides what is shown and how big the panel is; this window only follows it.
    /// Any error closes the panel and leaves the rest of Yagobi alone.
    /// </summary>
    internal sealed partial class OverlayForm : Form
    {
        private readonly WebView2 _web;
        private readonly string _url;
        private string _place = "tr";
        private Size _size = new Size(10, 10);
        private bool _shown;
        // ovmem A3. Use logical visibility, not WinForms.Visible (the transparent forms
        // stay shown) or opacity (a foreground switch can temporarily take it to zero).
        private long _lastUsed = Stopwatch.GetTimestamp();
        internal void KeepWarm() => _lastUsed = Stopwatch.GetTimestamp();
        private void MarkHidden() { if (_shown) KeepWarm(); _shown = false; }
        internal bool Cold => !IsDisposed && !Disposing && !_shown && !_moving && !_drag && !_rsz
            && !_hideHeld && _sizeHeld == null && Stopwatch.GetTimestamp() - _lastUsed >= 120L * Stopwatch.Frequency;

        private bool _moving;
        private bool _clickThrough = true;
        private double _fx, _fy;
        // v5.18.0: CSS height of what sits above the stats bar (the coach's pop-up). The bar is the anchor: the panel grows
        // upward from it, so the bar never jumps when a line pops up (jacob: "막대기준으로 팝업이 위로올라와야").
        private int _above;
        // v5.17.2: shown only while the game (or Yagobi) is the window in front, unless the user keeps it on top always.
        private bool _gameOnly = true, _fgOk = true, _moveAck, _moveDragged, _userHidden;   // mv-anchor-v1: _moveDragged
        private int _fgEvery;
        private static readonly uint SelfId = (uint)Process.GetCurrentProcess().Id;
        [DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr window, out uint processId);

        /// <summary>The user finished moving the panel.</summary>
        public event Action MoveDone;
        /// <summary>Alt + right click on the panel: the user wants the coach settings.</summary>
        public event Action SettingsWanted;
        /// <summary>grip-v1 (jacob 12-05 "처음 쓰는 사람도 알기 쉽게"): the ✥ button on the fan chat was clicked: move every pop-up.</summary>
        public event Action GripWanted;
        // grip-v1: where the page drew the ✥ button (CSS px inside the window); the mouse over it takes the click, nothing else does.
        private Rectangle _grip; private bool _gripHot;
        // chat-drag-v1 (jacob 12-24 "채팅도 다른 인게임처럼 그냥 드레그로 이동가능하게"): the title row of the fan chat, held and dragged without Alt.
        // Only that row takes the mouse; the lines under it still pass every click to FM.
        private Rectangle _bar; private bool _barHot, _barPress; private Point _barFrom;
        // ov-rsz-v1 (jacob 12-12 13:29 KST "모서리쪽 누르면서 움직이면 크기조정가능하게" · "그런건 모든 오버레이 다 적용"): every window over FM
        // grows or shrinks by dragging its bottom-right corner. The whole panel scales (WebView2 zoom), so no page has to re-flow and
        // the sizes the pages ask for (CSS px) stay as they are; the zoom is kept per window by the page (yagobi.ovzoom) and sent back as 'ov:zoom:NNN'.
        private double _zoom = 1; private bool _rsz, _rszHot; private Point _rszFrom; private double _rszZ0; private Size _rszS0; private Point _rszP0; private bool _rszFlushR, _rszMoved; private int _reR, _reB;   // ov-edge4-v1: a left/top drag keeps the right/bottom side where it was (screen px, 0 = none)   // ov-redge-v1b: the panel sat against the right edge when the resize began
        // ov-edge-v1 (jacob 12-12 22:41 KST "끝쪽 누르면서 드레그하면 크기 변경 · 가로세로 둘다" + "오버레이 다"): 1 = corner (zoom), 2 = right edge (width), 3 = bottom edge (height)
        private int _rszMode, _rszHotMode; private int _boxSentW, _boxSentH;
        private float Sc { get { return (_addon == null ? Mon * (float)Fit : _addonScale) * (float)_zoom; } }
        // ov-mon-dpi-v1 (PC 12-23, Windows scale 125 %: the stage window's outline was cut at 80 % of the page — DeviceDpi said 96 while the
        // WebView drew at the monitor's 120): the page's CSS px are converted with the DPI of the monitor FM is on (as the addon layout
        // already does), not with what WinForms remembers for this form. Re-read about once a second with the fit.
        private float _mon = -1;
        private float Mon { get { return _mon > 0 ? _mon : DeviceDpi / 96f; } }
        private void RefreshMon() { try { ScreenInfo(out string k, out float sc, DeviceDpi); if (sc >= 0.5f && sc <= 8f) _mon = sc; } catch (Exception) { } }
        // ov-fit-small-v3 (FM코리아 12-23, 1920×1080 laptop: windows over FM too big · jacob 12-23 "비율도 맞추고"): the windows were sized in CSS px ×
        // Windows scale and never looked at FM's size, so the narrower FM the bigger their share of it (정보판 25 % of a 2560 screen, 35 % of 1536).
        // Fit = FM width / 2560 (the 2560-wide share at the user's own Windows scale), never under 0.8 real px per CSS px (text stays readable),
        // 60 %–100 %, 5 % steps; FM 2560 wide or more = 1 (nothing changes there). It multiplies the Windows scale, so the user's own zoom
        // (60–200 %) and the 작게 · 보통 · 크게 setting keep their meaning. Measured only while FM's window is found (not minimised) and again each time the page sends its size, so a resized FM is followed. The 배치 편집 (addon) layout has its own scale.
        private double _fit = -1;
        private double Fit { get { return _fit > 0 ? _fit : 1; } }
        private void RefreshFit()
        {
            try
            {
                if (_rsz || _moving || _drag) return;
                RefreshMon();
                var fm = FmMain();
                if (fm == IntPtr.Zero || IsIconic(fm)) return;
                int w = GameArea().Width; double s = Math.Max(0.5, Mon);
                if (w < 640) return;
                double f = Math.Max(0.6, Math.Min(1, Math.Round(Math.Max(w / 2560.0, 0.8 / s) * 20) / 20));
                if (Math.Abs(f - Fit) < 0.001) { _fit = f; return; }
                _fit = f;
                YLog.Write("오버레이 화면 맞춤: " + Kind + " FM 폭 " + w + ", 배율 " + Math.Round(s * 100) + "% → " + Math.Round(f * 100) + "%");
            }
            catch (Exception) { }
        }
        // ov-fit-small-v3c (PC 12-23: a window that was already up kept its old size and place after FM's window was resized or maximised —
        // nothing re-measured until the page happened to send a new size, and the stage window never does): about once a second a shown window
        // checks FM's picture. A new fit re-zooms the page and rescales the window; a moved or resized FM gets the window placed again.
        private int _followEvery; private Rectangle _followArea;
        private void FollowFm()
        {
            if (++_followEvery < 25) return;
            _followEvery = 0;
            try
            {
                if (!_shown || _moving || _drag || _rsz || _rszHot || _addon != null) return;
                if ((_reR != 0 || _reB != 0) && (DateTime.UtcNow - _reAt).TotalSeconds > 3) SavePlace();   // ov-ledge-keep-v1b: a page that never reached the dragged size does not keep the anchor
                var fm = FmMain();
                if (fm == IntPtr.Zero || IsIconic(fm)) return;
                double old = Fit * Mon;
                RefreshFit();
                double now = Fit * Mon;
                bool refit = Math.Abs(now - old) > 0.001;
                if (refit)
                {
                    try { _web.ZoomFactor = WebZoom(_zoom); } catch (Exception) { }
                    if (!_stWin) _size = new Size(Math.Max(1, (int)Math.Round(_size.Width * now / old)), Math.Max(1, (int)Math.Round(_size.Height * now / old)));
                }
                var area = GameArea();
                if (_stWin) _size = area.Size;
                if (refit || area != _followArea)
                {
                    bool first = _followArea.IsEmpty; _followArea = area;
                    if (refit || !first)
                    {
                        Place();
                        if (refit) Round();   // same bounds, new scale: the outline is cut again
                        // the page's height limit follows FM too (it was pushed once, when the page was made)
                        try { if (_web.CoreWebView2 != null) _web.CoreWebView2.ExecuteScriptAsync("window.__ovMax=" + HCap().ToString(CultureInfo.InvariantCulture) + ";"); } catch (Exception) { }
                    }
                }
            }
            catch (Exception) { }
        }
        private double WebZoom(double z) { return _addon == null ? z * Fit : z; }
        private Rectangle[] _hots = new Rectangle[0];   // one-hot-v1: a part of the chat window that takes clicks itself (the info board's ‹ › and dots in the combined window)

        // Alt held over the panel: it takes the mouse so it can be dragged; otherwise clicks go to the game.
        private readonly Timer _altTimer = new Timer { Interval = 40 };
        private bool _altOn, _drag, _leftBefore, _rightBefore;
        // drag-keep-v1 (jacob 12-09 "골 연출 옮기면 기억하게 해줘" · "모든 오버레이가"): a window that hid while it was being Alt-dragged
        // (the goal pop-up lasts 4.6 s, the chat and the top window hide when FM leaves the match picture) dropped the drag without
        // saving, so it came back at the old place. Now the hide waits for the drop, and a drag never ends unsaved.
        private bool _hideHeld;
        private Point _moveFrom; private bool _moveFromSet;   // drag-keep-v2: where the sample stood, so an untouched window does not count as dragged
        private Point _dragOffset;
        [DllImport("user32.dll")] private static extern short GetAsyncKeyState(int key);
        [DllImport("user32.dll")] private static extern bool IsIconic(IntPtr window);
        [DllImport("user32.dll")] private static extern bool GetWindowRect(IntPtr window, out RECT rect);
        [DllImport("user32.dll")] private static extern bool GetClientRect(IntPtr window, out RECT rect);   // ov-area-v1
        [DllImport("user32.dll")] private static extern bool ClientToScreen(IntPtr window, ref Point point);
        [StructLayout(LayoutKind.Sequential)] private struct RECT { public int Left, Top, Right, Bottom; }
        private static IntPtr FmMain()
        {
            return ProcCache.FmWindow();   // proc-cache-v1: "not found" is remembered too (was: every 40 ms tick listed every process, three times)
        }
        public bool Moving => _moving;

        [DllImport("user32.dll")] private static extern int GetWindowLong(IntPtr window, int index);
        [DllImport("user32.dll")] private static extern int SetWindowLong(IntPtr window, int index, int value);

        public OverlayForm(string url)
        {
            _url = url;
            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            TopMost = true;
            BackColor = Color.FromArgb(13, 18, 28);
            // v5.18.5 (jacob: "뒤에 저 검정 박스 같은 건 안 없애?"): the 비서 caption window has no box behind it. The page
            // paints its background in a key colour (rgb 1,2,3) and the window lets the game show through that colour,
            // so only the photo and the speech bubbles float over the match.
            _ckWin = url != null && url.IndexOf("ck=1", StringComparison.Ordinal) >= 0;
            _stWin = url != null && url.IndexOf("st=1", StringComparison.Ordinal) >= 0;   // ov-stage-v1
            if (!_ckWin && !_stWin) _chatForm = this;   // dodge-v1
            UiOp.Note("overlay window new " + Kind);
            Bounds = new Rectangle(-32000, -32000, 10, 10);
            Opacity = 0;
            _web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = BackColor };
            Controls.Add(_web);
            _altTimer.Tick += (s, e) => { try { AltTick(); } catch (Exception) { } };
            _altTimer.Start();
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing) { try { _sizeTimer?.Stop(); _sizeTimer?.Dispose(); _sizeTimer = null; _sizeHeld = null; } catch (Exception) { } }
            if (disposing && _typing) { _typing = TypeOn = false; }
            if (disposing) { try { _altTimer.Stop(); _altTimer.Dispose(); } catch (Exception) { } try { if (_back != null) { _back.Close(); _back.Dispose(); _back = null; } } catch (Exception) { } }
            base.Dispose(disposing);
        }

        private async void AltHint(bool on)
        {
            if (_glass) KeyOff(on);   // glass-v1
            try { if (_web.CoreWebView2 != null) await _web.CoreWebView2.ExecuteScriptAsync("window.__ovAlt&&window.__ovAlt(" + (on ? "true" : "false") + ")"); } catch (Exception) { }
        }

        private void AltTick()
        {
            if (IsDisposed || !IsHandleCreated) return;
            FollowFm();
            if (_typing && (!_shown || _moving || NowMs > _typeUntil || GetForegroundWindow() != Handle && NowMs > _typeFrom + 700)) TypeEnd(false);   // chat-type-v1: never keeps the keyboard
            if (++_fgEvery >= 6) { _fgEvery = 0; bool ok = ForegroundOk(); if (ok != _fgOk) { _fgOk = ok; ApplyOpacity(); } }
            if (_fgEvery == 0) VisPush();   // cap-once-fm-v1
            if (_fgEvery == 0) ChatSpot();   // dodge-v1
            if (_fgEvery == 0) WinWhy();   // ov-why-v1
            if (!_shown || _moving) { BarOff(); if (_rsz || _rszHot) { _rsz = false; _rszFlushR = false; _rszHot = false; _rszHotMode = 0; _rszMode = 0; if (!_moving) CornerHint(false); } if (_gripHot) { _gripHot = false; GripHint(false); } if (_drag) { _drag = false; if (!_moving && Left > -30000) SavePlace(); } if (_altOn) { _altOn = false; AltHint(false); if (!_moving) ClickThrough(true); } else if (!_moving && !_clickThrough) ClickThrough(true); return; }
            if (RszTick()) { _barPress = _barHot = false; return; }   // ov-rsz-v1
            bool alt = GetAsyncKeyState(0x12) < 0, left = GetAsyncKeyState(0x01) < 0, right = GetAsyncKeyState(0x02) < 0;
            var cursor = Cursor.Position;
            if (_drag)
            {
                if (left)
                {
                    var area = ClampArea();   // ov-area-v2
                    int nx = Math.Max(area.Left, Math.Min(area.Right - Width, cursor.X - _dragOffset.X));
                    int ny = Math.Max(area.Top, Math.Min(area.Bottom - Height, cursor.Y - _dragOffset.Y));
                    if (Left != nx || Top != ny) Location = new Point(nx, ny);
                }
                else { _drag = false; SavePlace(); if (_hideHeld) { _hideHeld = false; if (_shown) UiOp.Note(Kind + " hide (after drag)"); MarkHidden(); ApplyOpacity(); } }
            }
            else
            {
                bool want = _addon == null && alt && Bounds.Contains(cursor);   // the stage: only tells its page that Alt is held
                // grip-v1: over the ✥ button (and the panel really showing) the window takes the click; a press asks for 위치 조정.
                bool grip = !alt && Opacity > 0.05 && GripWanted != null && GripRect().Contains(cursor);
                if (grip != _gripHot) { _gripHot = grip; GripHint(grip); }
                if (want != _altOn) { _altOn = want; AltHint(want); }
                bool hot = (!alt || _stWin) && !grip && Opacity > 0.05 && HotAt(cursor);   // one-hot-v1
                // chat-drag-v1: a button of the row keeps its own click; a mouse button already held (a drag inside FM) is never taken over
                bool bar = !alt && !grip && !hot && !_stWin && !_ckWin && _addon == null && Opacity > 0.05 && (_barPress || ((!left || _barHot) && BarAt(cursor)));
                if (bar != _barHot) { _barHot = bar; if (!want && !grip) KeyOff(bar); }
                if (!bar || !left) _barPress = false;
                else if (!_leftBefore) { _barPress = true; _barFrom = cursor; }
                bool take = _stWin ? hot : want || grip || hot || bar;   // ov-stage-v1: Alt alone never makes the whole stage take the mouse
                if (take == _clickThrough) ClickThrough(!take);
                if (grip && left && !_leftBefore) { _gripHot = false; GripHint(false); try { GripWanted?.Invoke(); } catch (Exception) { } }
                if (_stWin) { }
                else if (want && left && !_leftBefore) { _drag = true; _dragOffset = new Point(cursor.X - Left, cursor.Y - Top); }
                else if (_barPress && Math.Max(Math.Abs(cursor.X - _barFrom.X), Math.Abs(cursor.Y - _barFrom.Y)) >= (int)(4 * DeviceDpi / 96f))
                {   // a plain press moves nothing; from 4 px on it is the same drag as Alt + drag (same area, same save on release)
                    _barPress = false; _drag = true; _dragOffset = new Point(_barFrom.X - Left, _barFrom.Y - Top); UiOp.Note(Kind + " bar drag");
                }
                else if (want && right && !_rightBefore) { try { SettingsWanted?.Invoke(); } catch (Exception) { } }
            }
            _leftBefore = left; _rightBefore = right;
        }

        // fit-75-v1 (Fable review 12-08: the taller chat window ran over FM's bottom rows at 1080p with 150 % scaling and on 1366x768): the
        // height limit is 760 CSS px or three quarters of FM's screen, whichever is smaller; the page reads it as __ovMax and fits its lines.
        private int HCap() { try { float sc = _addon == null ? Mon * (float)Fit : DeviceDpi / 96f; int h = (int)(GameArea().Height * 0.75f / sc); return Math.Max(300, Math.Min(760, h)); } catch (Exception) { return 560; } }

        private bool BarAt(Point cursor)
        {
            if (_bar.Width <= 0 || _bar.Height <= 0) return false;
            try { float sc = Sc; var o = new Point(0, 0); ClientToScreen(Handle, ref o); return new Rectangle(o.X + (int)(_bar.X * sc), o.Y + (int)(_bar.Y * sc), (int)(_bar.Width * sc), (int)(_bar.Height * sc)).Contains(cursor); }
            catch (Exception) { return false; }
        }
        private void BarOff() { _barPress = false; if (!_barHot) return; _barHot = false; if (!_moving) KeyOff(false); }

        private bool HotAt(Point cursor)
        {
            var hs = _hots; if (hs.Length == 0) return false;
            try { float sc = Sc; var o = new Point(0, 0); ClientToScreen(Handle, ref o); foreach (var h in hs) if (new Rectangle(o.X + (int)(h.X * sc), o.Y + (int)(h.Y * sc), (int)(h.Width * sc), (int)(h.Height * sc)).Contains(cursor)) return true; }
            catch (Exception) { }
            return false;
        }

        // ov-rsz-v1: the corner spot (18 px, not zoomed) the user grabs; while the pointer is on it the window takes the mouse.
        private Rectangle CornerRect() { int c = (int)(18 * DeviceDpi / 96f); return new Rectangle(Right - c, Bottom - c, c, c); }
        // ov-edge-v1: thin strips on the right and bottom edges (7 px; never the whole window, so FM keeps its clicks)
        // ov-edge4-v1 (jacob 12-16 "그쪽 면·선은 다 가능하게" · "손잡이같이말고"): all four sides take a drag like a normal window (left/top move that side),
        // on a 10 px band inside the edge with only the cursor changing (no marks)
        private int EdgeBand { get { return (int)(10 * DeviceDpi / 96f); } }
        private Rectangle EdgeRight() { int e = EdgeBand, c = (int)(18 * DeviceDpi / 96f); return new Rectangle(Right - e, Top + c, e, Math.Max(0, Height - 2 * c)); }
        private Rectangle EdgeBottom() { int e = EdgeBand, c = (int)(18 * DeviceDpi / 96f); return new Rectangle(Left + c, Bottom - e, Math.Max(0, Width - 2 * c), e); }
        private Rectangle EdgeLeft() { int e = EdgeBand, c = (int)(18 * DeviceDpi / 96f); return new Rectangle(Left, Top + c, e, Math.Max(0, Height - 2 * c)); }
        private Rectangle EdgeTop() { int e = EdgeBand, c = (int)(18 * DeviceDpi / 96f); return new Rectangle(Left + c, Top, Math.Max(0, Width - 2 * c), e); }
        private Rectangle CornerTL() { int c = (int)(18 * DeviceDpi / 96f); return new Rectangle(Left, Top, c, c); }
        private Rectangle CornerTR() { int c = (int)(18 * DeviceDpi / 96f); return new Rectangle(Right - c, Top, c, c); }
        private Rectangle CornerBL() { int c = (int)(18 * DeviceDpi / 96f); return new Rectangle(Left, Bottom - c, c, c); }
        // ov-edge4-v2 (PC check): modes 2 right · 3 bottom · 4 left · 5 top · 6 top-left · 7 top-right · 8 bottom-left (1 = bottom-right corner = zoom)
        private static bool SideL(int m) { return m == 4 || m == 6 || m == 8; }
        private static bool SideR(int m) { return m == 2 || m == 7; }
        private static bool SideT(int m) { return m == 5 || m == 6 || m == 7; }
        private static bool SideB(int m) { return m == 3 || m == 8; }
        private bool InEdge(Point p) { return CornerRect().Contains(p) || HotSide(p) != 0; }
        private void EdgeDrag(Point cur)
        {
            try
            {
                int m = _rszMode; bool L = SideL(m), R = SideR(m), T = SideT(m), B = SideB(m); int dx = cur.X - _rszFrom.X, dy = cur.Y - _rszFrom.Y;
                if (!_rszMoved) { int d = Math.Max(L || R ? Math.Abs(dx) : 0, T || B ? Math.Abs(dy) : 0); if (d < (int)(4 * DeviceDpi / 96f)) return; _rszMoved = true; }   // ov-edge4-v1: a plain press (a click on ✕ near the edge) changes nothing
                var a = ClampArea(); float sc = Sc;
                int w = Width, h = Height, x = Left, y = Top, r0 = _rszP0.X + _rszS0.Width, b0 = _rszP0.Y + _rszS0.Height, minW = (int)(160 * sc), minH = (int)(60 * sc);
                int maxW = Math.Max(minW, (int)(900 * sc));   // ov-box-900-v1: the size message is capped at 900 CSS px, so a wider box only cut the page
                if (R) w = Math.Max(minW, Math.Min(maxW, Math.Min(a.Right - Left, _rszS0.Width + dx)));
                if (L) { w = Math.Max(minW, Math.Min(maxW, Math.Min(r0 - a.Left, _rszS0.Width - dx))); x = r0 - w; }   // the right side stays put
                if (B) h = Math.Max(minH, Math.Min(a.Bottom - Top, _rszS0.Height + dy));
                if (T) { h = Math.Max(minH, Math.Min(b0 - a.Top, _rszS0.Height - dy)); y = b0 - h; }   // the bottom stays put
                if (w != Width || h != Height || x != Left || y != Top) { _size = new Size(w, h); Bounds = new Rectangle(x, y, w, h); Round(); }
                int cw = L || R ? (int)Math.Round(w / sc) : 0, ch = T || B ? (int)Math.Round(h / sc) : 0;
                if (Math.Abs(cw - _boxSentW) >= 2 || Math.Abs(ch - _boxSentH) >= 2) { _boxSentW = cw; _boxSentH = ch; BoxToPage(cw, ch, false); }
            }
            catch (Exception) { }
        }
        // ov-ledge-keep-v1 (PC 12-24: chat widened by its left edge slid right after release, 454x475 at 1444 → 548x475 at 1444): the first
        // size message after the drop can still carry the old width (the 250 ms held one, or the page before it applied the box). It was
        // placed against the kept right side, that spot (the old left) was saved and the anchor dropped, so the real new width then grew
        // to the right. The anchor now stays until the page's size is the dragged one, or 3 s have passed.
        private int _reW, _reH; private DateTime _reAt;
        private bool ReSettled()
        {
            int t = (int)(4 * Sc) + 2;
            bool ok = (_reW == 0 || Math.Abs(_size.Width - _reW) <= t) && (_reH == 0 || Math.Abs(_size.Height - _reH) <= t);
            return ok || (DateTime.UtcNow - _reAt).TotalSeconds > 3;
        }
        private async void BoxToPage(int w, int h, bool fin)
        {
            try { if (_web.CoreWebView2 != null) await _web.CoreWebView2.ExecuteScriptAsync("window.__ovBox&&window.__ovBox(" + w + "," + h + "," + (fin ? "true" : "false") + ")"); } catch (Exception) { }
        }
        private int HotSide(Point p)
        {
            int m = CornerTL().Contains(p) ? 6 : CornerTR().Contains(p) ? 7 : CornerBL().Contains(p) ? 8 : EdgeRight().Contains(p) ? 2 : EdgeLeft().Contains(p) ? 4 : EdgeBottom().Contains(p) ? 3 : EdgeTop().Contains(p) ? 5 : 0;
            return m;
        }
        private bool RszTick()
        {
            bool left = GetAsyncKeyState(0x01) < 0; var cur = Cursor.Position;
            if (_rsz)
            {
                if (left)
                {
                    if (_rszMode == 1)
                    {
                        double f = Math.Max((_rszS0.Width + cur.X - _rszFrom.X) / (double)Math.Max(1, _rszS0.Width), (_rszS0.Height + cur.Y - _rszFrom.Y) / (double)Math.Max(1, _rszS0.Height));
                        double z = Math.Round(Math.Max(0.6, Math.Min(2.0, _rszZ0 * f)) * 20) / 20;   // 5 % steps
                        if (Math.Abs(z - _zoom) > 0.001) ApplyZoom(z);
                    }
                    else EdgeDrag(cur);
                }
                else EndResize();
                _leftBefore = left; return true;
            }
            int hm = _addon == null && Opacity > 0.05 && !_drag && !_ckWin /* ov-ck-v1: fixed size (no corner/edge) */ && !_stWin && GetAsyncKeyState(0x12) >= 0 ? (CornerRect().Contains(cur) ? 1 : HotSide(cur)) : 0;
            bool hot = hm != 0;
            if (hm != _rszHotMode) { _rszHotMode = hm; _rszHot = hot; CornerHint(hm); ClickThrough(!hot); if (_shape != null) Round(); }
            if (!hot) return false;
            if (left && !_leftBefore) { _rsz = true; _rszMode = hm; _rszFrom = cur; _rszZ0 = _zoom; _rszS0 = Size; _rszP0 = Location; _rszMoved = false; try { _rszFlushR = (_place == "free" && _fx >= 0.999) || (!_place.StartsWith("pin", StringComparison.Ordinal) && Right >= ClampArea().Right - (int)(24 * DeviceDpi / 96f)); } catch (Exception) { _rszFlushR = false; } _boxSentW = _boxSentH = -1; UiOp.Note(Kind + " resize start " + hm); }
            _leftBefore = left; _rightBefore = GetAsyncKeyState(0x02) < 0;
            return true;
        }
        private void ApplyZoom(double z)
        {
            double old = _zoom; _zoom = z;
            try { _web.ZoomFactor = WebZoom(z); } catch (Exception) { }
            if (!_shown || old <= 0) return;
            _size = new Size((int)Math.Round(_size.Width / old * z), (int)Math.Round(_size.Height / old * z));
            try { var a = ClampArea(); int x = Math.Max(a.Left, Math.Min(a.Right - _size.Width, Left)), y = Math.Max(a.Top, Math.Min(a.Bottom - _size.Height, Top)); var nb = new Rectangle(x, y, _size.Width, _size.Height); if (Bounds != nb) { Bounds = nb; Round(); } } catch (Exception) { }
        }
        private async void EndResize()
        {
            _rsz = false; int md = _rszMode; _rszMode = 0; UiOp.Note(Kind + " resize " + md + " " + _zoom.ToString("0.00", CultureInfo.InvariantCulture));
            if (md >= 2 && (!_rszMoved || (Size == _rszS0 && Location == _rszP0))) { _rszFlushR = false; return; }   /* ov-edge4-v1: a press on the band without dragging (a click on a button near the edge) saves no size */ if (md >= 2) { bool hz = SideL(md) || SideR(md), vt = SideT(md) || SideB(md); YLog.Write("오버레이 크기 바꿈(" + (hz && vt ? "가로·세로" : hz ? "가로" : "세로") + "): " + Kind + " " + Width + "x" + Height); BoxToPage(hz ? (int)Math.Round(Width / Sc) : 0, vt ? (int)Math.Round(Height / Sc) : 0, true);   /* ov-ledge-keep-v1b: the box reaches the page before the place does, so the page's next size is already the new one */ SavePlace(); if (SideL(md)) _reR = _rszP0.X + _rszS0.Width; if (SideT(md)) _reB = _rszP0.Y + _rszS0.Height; _reW = hz ? Width : 0; _reH = vt ? Height : 0; _reAt = DateTime.UtcNow; return; }
            YLog.Write("오버레이 크기 바꿈(모서리): " + Kind + " " + Math.Round(_zoom * 100) + "%");
            SavePlace();   // the top-left stays where the user left it
            try { if (_web.CoreWebView2 != null) await _web.CoreWebView2.ExecuteScriptAsync("window.__ovZoomed&&window.__ovZoomed(" + _zoom.ToString("0.00", CultureInfo.InvariantCulture) + ")"); } catch (Exception) { }
        }
        private void CornerHint(bool on) { CornerHint(on ? 1 : 0); }
        private async void CornerHint(int mode)
        {
            KeyOff(mode != 0);   // a keyed window (caption, glass) passes every click through: solid while the corner/edge is held
            try { if (_web.CoreWebView2 != null) await _web.CoreWebView2.ExecuteScriptAsync("window.__ovCorner&&window.__ovCorner(" + (mode == 1 ? "'c'" : mode == 2 || mode == 4 ? "'r'" : mode == 3 || mode == 5 ? "'b'" : mode == 6 ? "'d1'" : mode == 7 || mode == 8 ? "'d2'" : "false") + ")"); } catch (Exception) { }
        }

        private Rectangle GripRect()
        {
            if (_grip.Width <= 0 || _grip.Height <= 0) return Rectangle.Empty;
            try { float sc = Sc; var o = new Point(0, 0); ClientToScreen(Handle, ref o); return new Rectangle(o.X + (int)(_grip.X * sc) - 2, o.Y + (int)(_grip.Y * sc) - 2, (int)(_grip.Width * sc) + 4, (int)(_grip.Height * sc) + 4); }
            catch (Exception) { return Rectangle.Empty; }
        }
        private async void GripHint(bool on)
        {
            if (_glass) KeyOff(on);   // glass-v1
            try { if (_web.CoreWebView2 != null) await _web.CoreWebView2.ExecuteScriptAsync("window.__ovGripHot&&window.__ovGripHot(" + (on ? "true" : "false") + ")"); } catch (Exception) { }
        }

        /// <summary>Remembers where the panel is now (as a share of the game's screen) and tells the page.</summary>
        private async void SavePlace()
        {
            if (_addon != null) return;
            _reR = _reB = 0;
            try
            {
                var area = MapArea();   // ov-area-v2
                _fx = Math.Max(0, Math.Min(1, (Left - area.Left) / (double)Math.Max(1, area.Width)));
                // ov-redge-v1 (#300): a panel dropped against the right edge of the game picture stays against it, so making it
                // narrower (right-edge drag or corner) no longer leaves it floating away from the edge. fx 1 = "as far right as fits".
                try { var ca = ClampArea(); if (_rszFlushR || Right >= ca.Right - (int)(24 * DeviceDpi / 96f)) _fx = 1; } catch (Exception) { } _rszFlushR = false;
                _fy = Math.Max(0, Math.Min(1, (Top + (int)(_above * Sc) - area.Top) / (double)Math.Max(1, area.Height)));
                _place = "free";
                if (_fx >= 1 && _shown && !_moving) Place();   /* ov-redge-v1b: a narrowed edge panel goes back against the edge */
                YLog.Write("오버레이 위치 저장(끌기): " + _fx.ToString("0.000", CultureInfo.InvariantCulture) + ", " + _fy.ToString("0.000", CultureInfo.InvariantCulture));
                if (_web.CoreWebView2 != null)
                    await _web.CoreWebView2.ExecuteScriptAsync("window.__ovMoved&&window.__ovMoved(" + _fx.ToString("0.0000", CultureInfo.InvariantCulture) + "," + _fy.ToString("0.0000", CultureInfo.InvariantCulture) + ")");
            }
            catch (Exception e) { YLog.Write("오버레이 위치 저장 실패: " + e.Message); }
        }

        /// <summary>The window in front belongs to the game, to Yagobi itself, or the user wants the panel everywhere.</summary>
        /// <summary>v5.18.5: the main Yagobi window is up over the game (between 3D clips).</summary>
        public static volatile bool MainUp;
        // st-front-v1 (jacob 12-22 "다른 거 켤 때 정보랑 비서 사라지는데 나오게 해줘 채팅처럼"): the stage window is as large as FM's picture, so
        // any other app in front "reached over the panel" and all of it hid. Each piece is now judged by its own box, like the chat:
        // a piece the front window covers is cut out of the outline, the others stay.
        private Rectangle _stCover = Rectangle.Empty;
        private bool ForegroundOk()
        {
            var cover = Rectangle.Empty; bool ok = ForegroundOkCore(ref cover);
            if (_stWin && cover != _stCover) { _stCover = cover; Round(); }
            return ok;
        }
        private bool ForegroundOkCore(ref Rectangle cover)
        {
            if (_moving) return true;
            // The panels on the game (비서 caption, scoreboard + fan chat) are for the game screen: Yagobi already shows all of
            // it, so they hide while the Yagobi window is in front or popped up between clips (jacob: 야고비 위에 겹침).
            if (!_altOn && !_drag && (MainUp || SelfFront() || MainPinned()) && OverMain()) return false;   // ov-pin-v1: a pinned Yagobi window sits above FM without the focus
            if (!_gameOnly) return true;
            try
            {
                var fg = GetForegroundWindow(); if (fg == IntPtr.Zero) return true;
                GetWindowThreadProcessId(fg, out uint pid);
                if (pid == SelfId) return true;
                // st-front-v2 (PC 12-23, Steam library open over the right half of FM: 정보판 · 비서 · 채팅 drew on top of it): a Steam window
                // under 60% of the screen counts as a toast for the 3D switch, so a half-screen Steam client was "still the game" here.
                // A Steam window of real size (480x360 and up) is an app the user opened: it goes through the cover rule below.
                bool steamApp = false;
                try { steamApp = string.Equals(ProcCache.Name(pid), "steamwebhelper", StringComparison.OrdinalIgnoreCase) && IsWindowVisible(fg) && GetWindowRect(fg, out RECT sr) && sr.Right - sr.Left >= 480 && sr.Bottom - sr.Top >= 360; } catch (Exception) { }
                if (!steamApp && MainForm.IsStealer(fg)) return true; // v5.18.7: a Steam toast or game overlay in front of FM still counts as the game
                // proc-cache-v1: the name by id, remembered 3 s (Process.GetProcessById listed every process on each 40 ms tick)
                string n = ProcCache.Name(pid); if (n == null) return true;   // as before: when Windows will not say, the panels stay
                if (ProcCache.IsFmName(n)) return true;
                // v5.19.2 (jacob: "fm 누르고 있을 때는 채팅이랑 비서 뜨는데 다른 거 누르면 안 떠"): another app in front no longer
                // hides the panels by itself. They stay while FM is on screen (not minimised) and that app's window does not
                // reach over the panel; a window over it (a maximised browser, say) still hides it.
                var fm = FmMain();
                if (fm == IntPtr.Zero || IsIconic(fm)) return false;
                if (!GetWindowRect(fg, out RECT r)) return false;
                var fr = new Rectangle(r.Left, r.Top, r.Right - r.Left, r.Bottom - r.Top);
                if (_stWin) { cover = fr; return true; }   // st-front-v1: ShapePath leaves out the pieces under that window
                return !fr.IntersectsWith(Bounds);
            }
            catch (Exception) { return true; }
        }

        // v5.18.5c: the 비서 caption is fully solid (at 0.95 the game showed through the bubbles and the name tag).
        private readonly bool _ckWin;
        // ov-stage-v1 (jacob 12-22 "다 따로보고싶은데"): the stage window lies over FM's whole picture and is cut down to the boxes its page
        // names (ov:shape), so several pieces (정보판 · 비서 · 득점 카드) share ONE web window, each in its own spot. It is never moved or
        // resized as a window; with no box named nothing of it shows. Its hot spots (the pieces, while Alt is held) take the mouse.
        private readonly bool _stWin;
        private int _raise;
        private double _panelOpacity = 0.86;
        private string Kind => _stWin ? "stage" : _ckWin ? "ck" : "chat";
        public event Action MoveAllWanted;
        // dodge-v1 (jacob 12-24 picked "옆 빈자리로 비키기"): the stage page moves a piece aside when it would lie on the fan chat window, so it is
        // told where that window stands, in shares of FM's picture ('' = not shown). Said again now and then, for a page that was reloaded.
        private static OverlayForm _chatForm;
        private string _chatSent; private int _chatEvery;
        private async void ChatSpot()
        {
            if (!_stWin || !_shown || _web.CoreWebView2 == null) return;
            string at = "";
            var c = _chatForm;
            if (c != null && !c.IsDisposed && c._shown && c._addon == null && c.Opacity > 0.05 && Width >= 200 && Height >= 120 && c.Bounds.IntersectsWith(Bounds))
                at = string.Format(CultureInfo.InvariantCulture, "{0:0.####},{1:0.####},{2:0.####},{3:0.####}", (c.Left - Left) / (double)Width, (c.Top - Top) / (double)Height, c.Width / (double)Width, c.Height / (double)Height);
            if (at == _chatSent && ++_chatEvery < 40) return;
            _chatEvery = 0; _chatSent = at;
            try { await _web.CoreWebView2.ExecuteScriptAsync("window.__ovChat&&window.__ovChat('" + at + "')"); } catch (Exception) { }
        }
        private int _visEvery; private int _visSent = -1;
        private async void VisPush()
        {
            int v = Opacity > 0.01 && _shown ? 1 : 0; if (v == _visSent && ++_visEvery < 8) return; _visEvery = 0; _visSent = v;
            try { if (_web.CoreWebView2 != null) await _web.CoreWebView2.ExecuteScriptAsync("window.__ovVis&&window.__ovVis(" + (v == 1 ? "true" : "false") + ")"); } catch (Exception) { }
        }
        /* ov-why-v1 (PC kit9 m6 12-19: chat, 비서 and note windows stayed blank most of the 2nd half while every page logged '[ovvis] show';
           the exe wrote nothing, same as kit10 ~12′ and Leyton 12-18 02:19). Every 3 s a window its page wants shown checks what the user really
           gets and writes '[ovwin]' to Yagobi.log when that changes (at most 40 lines per window per run): its opacity, the foreground check,
           Ctrl+Shift+H, the main window over FM, off screen, Windows hiding it, and whether FM's own window sits above it in the z-order.
           FM above a shown window is the one thing it fixes: the window is put back on top (at most once per 10 s, no focus taken). */
        private DateTime _whyAt = DateTime.MinValue, _raisedAt = DateTime.MinValue; private string _whySig = "hidden"; private int _whyN;
        [DllImport("user32.dll")] private static extern IntPtr GetWindow(IntPtr window, uint cmd);
        [DllImport("user32.dll")] private static extern bool IsWindowVisible(IntPtr window);
        private void WinWhy()
        {
            if (_addon != null || _moving || _drag || _rsz) return;
            var now = DateTime.UtcNow; if ((now - _whyAt).TotalSeconds < 3) return; _whyAt = now;
            string sig = "hidden", more = "";
            if (_shown)
            {
                bool above = false; var fm = FmMain();
                if (fm != IntPtr.Zero) { var h = Handle; for (int i = 0; i < 400; i++) { h = GetWindow(h, 3 /* GW_HWNDPREV: the window above */); if (h == IntPtr.Zero) break; if (h == fm) { above = true; break; } } }
                bool onScreen = false; foreach (var sc in Screen.AllScreens) if (sc.Bounds.IntersectsWith(Bounds)) { onScreen = true; break; }
                var bad = new System.Collections.Generic.List<string>();
                if (Opacity < 0.05) bad.Add("op0");
                if (!_fgOk) { string fg = "?"; try { GetWindowThreadProcessId(GetForegroundWindow(), out uint pid); fg = pid == SelfId ? "self" : (ProcCache.Name(pid) ?? "?"); } catch (Exception) { } bad.Add("fg=" + fg + (MainUp ? "+mainUp" : "")); }
                if (_userHidden) bad.Add("userHidden");
                if (!onScreen) bad.Add("offscreen");
                if (!IsWindowVisible(Handle)) bad.Add("winHidden");
                if (!_web.Visible) bad.Add("webHidden");
                if (above) bad.Add("fm-above");
                sig = bad.Count == 0 ? "ok" : string.Join(" ", bad.ToArray());
                more = " op=" + Opacity.ToString("0.00", CultureInfo.InvariantCulture) + " at " + Left + "," + Top + " " + Width + "x" + Height;
                if (above && (now - _raisedAt).TotalSeconds >= 10) { _raisedAt = now; try { SetWindowPos(Handle, new IntPtr(-1), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010); more += " → raised"; } catch (Exception) { } }
            }
            if (sig == _whySig) return;
            bool quiet = sig == "hidden";
            _whySig = sig;
            if (quiet || ++_whyN > 40) return;
            YLog.Write("[ovwin] " + Kind + " " + sig + more);
        }

        private void ApplyOpacity()
        {
            // ov-op99-v1 (PC 12-06 stage 4: fan chat invisible at 진하기 100): WinForms drops the layered attributes at Opacity 1.0 while
            // CreateParams keeps WS_EX_LAYERED, so a window without a colour key turns fully see-through. Such windows stop at 0.99.
            try { double op = _glass ? 1.0 : _panelOpacity; if (op > 0.99 && TransparencyKey.IsEmpty) op = 0.99; Opacity = !_shown ? 0 : _moving ? 0.98 : _fgOk && !_userHidden ? op : 0; } catch (Exception) { }
            GlassSync();
        }

        internal bool UserHidden { get { return _userHidden; } }   // why-v1
        /// <summary>Ctrl+Shift+H: the user hides the panel (or shows it again) until the next match.</summary>
        public void ToggleUserHidden()
        {
            _userHidden = !_userHidden; ApplyOpacity();
            YLog.Write(_userHidden ? "경기 화면 패널 숨김 (Ctrl+Shift+H)" : "경기 화면 패널 다시 보임 (Ctrl+Shift+H)");
        }

        [DllImport("dwmapi.dll")] private static extern int DwmSetWindowAttribute(IntPtr window, int attribute, ref int value, int size);
        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            // Windows 11 rounds window corners; the caption has no box, so nothing should be rounded or shaded around it.
            try { int none = 1; DwmSetWindowAttribute(Handle, 33, ref none, sizeof(int)); } catch (Exception) { }
        }

        protected override bool ShowWithoutActivation => true;

        protected override CreateParams CreateParams
        {
            get
            {
                // layered + click-through + never the active window + not in Alt-Tab
                const int Transparent = 0x20, Layered = 0x80000, NoActivate = 0x08000000, ToolWindow = 0x80;
                var p = base.CreateParams;
                p.ExStyle |= Layered | NoActivate | ToolWindow;
                if (_clickThrough) p.ExStyle |= Transparent;
                return p;
            }
        }

        public async Task StartAsync(CoreWebView2Environment environment)
        {
            await _web.EnsureCoreWebView2Async(environment);
            if (Main is MainForm owner && owner.AddonActive) owner.AddonWatch(true);
            var core = _web.CoreWebView2;
            try { core.Settings.AreDefaultContextMenusEnabled = false; core.Settings.IsStatusBarEnabled = false; core.Settings.AreDevToolsEnabled = false; } catch (Exception) { }
            // popwin-v1 (jacob 12-20 사진: 작업 보기에 빈 'Yagobi' 창 ~10개): an overlay page's window.open (the mini toggle in the
            // lean copy) made WebView2's own default popup, a normal top-level window, one more each time. Overlays open no windows.
            core.NewWindowRequested += (s, e) => { e.Handled = true; try { YLog.Write("[popwin] 오버레이 새 창 막음: " + e.Uri); } catch (Exception) { } };
            core.WebMessageReceived += (s, e) =>
            {
                string message = null;
                try { message = e.TryGetWebMessageAsString(); } catch (Exception) { }
                try { OnPage(message); } catch (Exception error) { YLog.Write("오버레이 메시지 처리 실패: " + error.Message); }
            };
            // Self-recovery: a renderer that stopped (low memory, a driver reset) comes back by itself, and a page that
            // did not load (the game was still starting) is asked for again a few times.
            core.ProcessFailed += (s, e) =>
            {
                YLog.Write("[오류] 오버레이 화면 프로세스 문제: " + e.ProcessFailedKind + " · " + e.Reason);
                if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited || e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessUnresponsive)
                    try { BeginInvoke((Action)(() => { try { _web.CoreWebView2.Reload(); } catch (Exception) { } })); } catch (Exception) { }
            };
            int misses = 0;
            core.NavigationCompleted += async (s, e) =>
            {
                if (e.IsSuccess) { misses = 0; return; }
                if (++misses > 5) { YLog.Write("오버레이 페이지를 열지 못했어요 (" + e.WebErrorStatus + ")"); return; }
                try { await Task.Delay(2000 * misses); if (!IsDisposed && _web.CoreWebView2 != null) _web.CoreWebView2.Navigate(_url); } catch (Exception) { }
            };
            // fan chat 12-03 (jacob: 3-4 more chat lines): the panel may be up to 560 px tall; the page reads this limit.
            RefreshFit();
            try { await core.AddScriptToExecuteOnDocumentCreatedAsync("window.__ovMax=" + HCap().ToString(CultureInfo.InvariantCulture) + ";"); } catch (Exception) { }
            try { await core.AddScriptToExecuteOnDocumentCreatedAsync("window.__ovAll=1;"); } catch (Exception) { }
            try { await core.AddScriptToExecuteOnDocumentCreatedAsync("window.__ovGrip=1;window.__ovGlass=1;window.__ovHot=3;window.__ovBar=1;window.__ovType=1;"); } catch (Exception) { }   // grip-v1: this exe knows ov:grip   // layout-v1: this exe knows ov:alldone / ov:undo
            try { if (WebZoom(_zoom) < 0.999) _web.ZoomFactor = WebZoom(_zoom); } catch (Exception) { }   // ov-fit-small-v3: small from the first paint
            core.Navigate(_url);
        }

        /// <summary>"ov:show:WIDTHxHEIGHT" (CSS pixels) or "ov:hide" from the page.</summary>
        private void OnPage(string message)
        {
            if (message == null) return;
            if (message == "ov:alldone") { if (AllDoneAsked != null) AllDoneAsked(); else EndMove(); return; }   // layout-v1
            if (message == "ov:undo") { if (UndoAsked != null) UndoAsked(); else EndMove(); return; }
            if (message == "ov:movedone") { if (_moving && !_moveAck) return; /* goal-move-v2 */ EndMove(); return; }
            if (message == "ov:moving") { _moveAck = true; return; }
            // ov-wake-v1 (jacob 12-19 BOL v LEY: 정보창·채팅 showed as empty light boxes; the page logged 'paint doc=hidden raf=0'):
            //   a shown window whose page says it is hidden gets its web view switched off and on, which makes WebView2 paint again.
            if (message == "ov:wake") { Wake(); return; }   // ov-wake-v2: logged, faster, and a window-level retry when the first switch did not help
            if (message == "ov:type:1") { TypeBegin(); return; }   // chat-type-v1
            if (message == "ov:type:0") { TypeEnd(true); return; }
            if (message.StartsWith("ov:hot:", StringComparison.Ordinal))   // one-hot-v1: "ov:hot:x:y:w:h;x:y:w:h;…" (CSS px, small spots), "ov:hot:" = none   // chat-play-v1: six spots (the manager's row under the chat); the page reads window.__ovHot: 2 = up to 480 x 60, 3 = up to 900 x 120
            {
                var list = new System.Collections.Generic.List<Rectangle>();
                foreach (var part in message.Substring(7).Split(';'))
                {
                    var hq = part.Split(':'); if (hq.Length != 4 || list.Count >= (_ckWin || _stWin ? 8 : 6)) continue; var hn = new int[4]; bool okq = true;
                    for (int i = 0; i < 4; i++) okq &= int.TryParse(hq[i], NumberStyles.None, CultureInfo.InvariantCulture, out hn[i]);
                    if (okq && hn[2] > 0 && hn[3] > 0) list.Add(new Rectangle(hn[0], hn[1], Math.Min(_ckWin || _stWin ? 1400 : 900, hn[2]), Math.Min(_ckWin || _stWin ? 900 : 120, hn[3])));   // pp-ov-v1: the player panel's header row and its 항목 list are wide
                }
                _hots = list.ToArray();
                return;
            }
            if (message.StartsWith("ov:grip:", StringComparison.Ordinal))   // grip-v1: "ov:grip:x:y:w:h" (CSS px), all 0 = no button
            {
                var g = message.Substring(8).Split(':'); var n = new int[4];
                if (g.Length == 4) { for (int i = 0; i < 4; i++) int.TryParse(g[i], NumberStyles.None, CultureInfo.InvariantCulture, out n[i]); _grip = new Rectangle(n[0], n[1], Math.Min(80, n[2]), Math.Min(80, n[3])); }
                return;
            }
            if (message.StartsWith("ov:bar:", StringComparison.Ordinal))   // chat-drag-v1: "ov:bar:x:y:w:h" (CSS px) = the row the chat is dragged by, all 0 = none
            {
                var b = message.Substring(7).Split(':'); var n = new int[4]; bool okb = b.Length == 4;
                for (int i = 0; okb && i < 4; i++) okb = int.TryParse(b[i], NumberStyles.None, CultureInfo.InvariantCulture, out n[i]);
                _bar = okb ? new Rectangle(n[0], n[1], Math.Min(900, n[2]), Math.Min(60, n[3])) : Rectangle.Empty;
                return;
            }
            if (message == "ov:fg:any" || message == "ov:fg:game") { _gameOnly = message == "ov:fg:game"; _fgOk = ForegroundOk(); ApplyOpacity(); return; }
            // ck-title-drag-v1 (#336): the 👁 list is moved by its title — the page reports the press, the window follows the mouse like an
            // Alt+drag (same tick, same save on release). Only that window, only while the left button is really down.
            if (message == "ov:hold") { try { if (_ckWin && _shown && !_drag && !_moving && !_rsz && _addon == null && GetAsyncKeyState(0x01) < 0) { var cp = Cursor.Position; if (Bounds.Contains(cp)) { _drag = true; _dragOffset = new Point(cp.X - Left, cp.Y - Top); UiOp.Note(Kind + " title drag"); } } } catch (Exception) { } return; }
            if (message.StartsWith("ov:pos:", StringComparison.Ordinal))
            {
                var d = message.Substring(7).Split(':');
                if (_moving && d.Length == 2 && int.TryParse(d[0], NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out int dx)
                    && int.TryParse(d[1], NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out int dy))
                {
                    float s = Sc;   // ov-rsz-v1: the page's drag steps are in its (zoomed) CSS px
                    var area = ClampArea();   // ov-area-v2
                    int nx = Math.Max(area.Left, Math.Min(area.Right - Width, Left + (int)Math.Round(Math.Max(-400, Math.Min(400, dx)) * s)));
                    int ny = Math.Max(area.Top, Math.Min(area.Bottom - Height, Top + (int)Math.Round(Math.Max(-400, Math.Min(400, dy)) * s)));
                    if (dx != 0 || dy != 0) _moveDragged = true;
                    Location = new Point(nx, ny);
                }
                return;
            }
            if (message.StartsWith("ov:above:", StringComparison.Ordinal))
            {
                if (int.TryParse(message.Substring(9), NumberStyles.None, CultureInfo.InvariantCulture, out int ab))
                {
                    // mv-anchor-v1 (FM코리아: the chat landed higher than its sample): the sample's header sits above the content, so
                    // while moving the window shifts up by it and the content stays where the real panel's content was.
                    ab = Math.Max(0, Math.Min(400, ab));
                    if (_moving && _shown && ab != _above) { try { var ar = ClampArea(); Top = Math.Max(ar.Top, Math.Min(ar.Bottom - Height, Top - (int)((ab - _above) * Sc))); } catch (Exception) { } }
                    _above = ab;
                }
                return;
            }
            if (message.StartsWith("ov:shape:", StringComparison.Ordinal))
            {
                // v5.18.5b: the 비서 caption's own outline (photo circle, name, bubbles), so only those show over the game.
                string sh = message.Substring(9); if (sh.Length > 4000) sh = sh.Substring(0, 4000);
                if (sh != _shape) { _shape = sh.Length == 0 ? null : sh; UiOp.Note(Kind + " shape"); Round(); }
                return;
            }
            if (message.StartsWith("ov:op:", StringComparison.Ordinal)) { if (int.TryParse(message.Substring(6), NumberStyles.None, CultureInfo.InvariantCulture, out int op)) { _panelOpacity = Math.Max(0, Math.Min(100, op)) / 100.0; ApplyOpacity(); } return; }   // pnote-v1
            // pp-ov-v1: a press on the panel's title strip (a hot spot) starts the same drag as Alt + drag; the release saves the place.
            if (message == "ov:grab") { if (_addon == null && !_stWin && !_moving && !_rsz && !_rszHot && !(!_ckWin && InEdge(Cursor.Position)) && GetAsyncKeyState(0x01) < 0) { var gc = Cursor.Position; _drag = true; _dragOffset = new Point(gc.X - Left, gc.Y - Top); } return; }
            if (message.StartsWith("ov:zoom:", StringComparison.Ordinal)) { if (int.TryParse(message.Substring(8), NumberStyles.None, CultureInfo.InvariantCulture, out int zm) && zm >= 60 && zm <= 200 && !_rsz) { if (_addon == null) ApplyZoom(zm / 100.0); else { _addonOldZoom = zm / 100.0; PushAddonView(); } } return; }   // ov-rsz-v1
            if (message == "ov:moveall") { if (_ckWin /* ov-ck-v2: ✥ 끌어서 옮기기 in the 👁 list */) try { MoveAllWanted?.Invoke(); } catch (Exception) { } return; }
            if (message.StartsWith("ov:glass:", StringComparison.Ordinal)) { if (int.TryParse(message.Substring(9), NumberStyles.None, CultureInfo.InvariantCulture, out int gl)) SetGlass(gl); return; }   // glass-v1
            if (message == "ov:hide") { if (_moving) return; _sizeHeld = null;   /* stall-ab-v1 */ if (_drag) { _hideHeld = true; return; }   /* drag-keep-v1 */ if (_shown) UiOp.Note(Kind + " hide"); MarkHidden(); ApplyOpacity(); return; }
            if (!message.StartsWith("ov:show:", StringComparison.Ordinal)) return;
            if (_muted) return;
            if (_rsz && _rszMode >= 2) return;   // ov-edge-v1: the user's drag sets the size until the button comes up   // stall-ab-v1 keepnote: a kept window stays hidden until it is wanted again
            // stall-ab-v1 sizegate: a size change within 250 ms of the last one waits, and only the newest is applied
            if (_shown && StallLab.Has("sizegate"))
            {
                double since = (DateTime.UtcNow - _sizeAt).TotalMilliseconds;
                if (since < 250)
                {
                    _sizeHeld = message;
                    if (_sizeTimer == null) { _sizeTimer = new System.Windows.Forms.Timer(); _sizeTimer.Tick += (s2, e2) => { _sizeTimer.Stop(); string m = _sizeHeld; _sizeHeld = null; if (m != null && !IsDisposed) OnPage(m); }; }
                    _sizeTimer.Stop(); _sizeTimer.Interval = Math.Max(15, (int)(250 - since)); _sizeTimer.Start();
                    return;
                }
            }
            _sizeAt = DateTime.UtcNow;
            var parts = message.Substring(8).Split('x');
            if (parts.Length != 2 || !int.TryParse(parts[0], NumberStyles.None, CultureInfo.InvariantCulture, out int w)
                || !int.TryParse(parts[1], NumberStyles.None, CultureInfo.InvariantCulture, out int h)) return;
            _addonCss = new Size(w, h);
            // A parked overlay can first appear after the dashboard saved its layout.
            if (Main is MainForm owner && owner.AddonActive) SyncAddon(owner, false);
            RefreshFit();
            try { double zf = WebZoom(_zoom); if (Math.Abs(_web.ZoomFactor - zf) > 0.001) _web.ZoomFactor = zf; } catch (Exception) { }   // ov-fit-small-v3: a navigation that dropped the zoom gets it back
            float scale = Sc;   // ov-rsz-v1: × the user's zoom
            _size = new Size((int)(Math.Max(120, Math.Min(_ckWin ? 1400 : 900, w)) * scale), (int)(Math.Max(24, Math.Min((int)(HCap() / _zoom), h)   /* lines-plus3b-v1: 560 → 760 (three more chat lines + the info board in one window) */) * scale));
            if (_addon != null) _size = AddonSize(GameArea(), _addonScale, _zoom);
            if (_stWin) _size = GameArea().Size;   // ov-stage-v1: always FM's whole picture
            bool first = !_shown;
            if (first || Size != _size) UiOp.Note(Kind + (first ? " show " : " size ") + _size.Width + "x" + _size.Height + (Size != _size ? " (was " + Width + "x" + Height + ")" : ""));
            _shown = true; _hideHeld = false;
            // ov-ck-v1: the checklist opens down over the other windows on FM, so it comes to the top of the always-on-top band (no activation)
            if (_ckWin && (first || _size.Height > Height)) { try { SetWindowPos(Handle, new IntPtr(-1), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010); } catch (Exception) { } }
            if ((_moving || _drag) && !first) { if (Size != _size) { Size = _size; Round(); } }
            else { Place(); if (!_rsz && !_moving && (_reR != 0 || _reB != 0) && ReSettled()) SavePlace();   /* ov-edge4-v1: one-shot — the page's new size is placed against the fixed side, then that spot is saved */ if (_moving && !_moveFromSet) { _moveFromSet = true; _moveFrom = Location; } }
            ApplyOpacity();
        }

        // stall-ab-v1
        private DateTime _wakeAt = DateTime.MinValue; private int _wakeRow, _wakeLogN;
        [DllImport("user32.dll", EntryPoint = "ShowWindow")] private static extern bool ShowWin(IntPtr window, int command);
        /// <summary>ov-wake-v2 (Fable S-1/S-2 on v1, jacob 12-19 "계속 이럴순없으니까 고쳐"): the page asks as soon as it turns hidden while it
        /// should show (and again every 15 s while it stays hidden). Each wake logs what the host believed (≤30 lines a run). A wake within
        /// 40 s of the last one means the last did not help: from the 2nd such wake in a row the whole window is hidden and shown again
        /// (no activation) as well.</summary>
        private void Wake()
        {
            if (!_shown || _muted || IsDisposed) return;
            var now = DateTime.UtcNow; double since = (now - _wakeAt).TotalSeconds;
            if (since < 4) return;
            _wakeRow = since < 40 ? _wakeRow + 1 : 0; _wakeAt = now;
            bool webVis = false, winVis = false, mainMin = false; double op = -1;
            try { webVis = _web.Visible; winVis = IsWindowVisible(Handle); op = Opacity; mainMin = Main is Form mf && mf.WindowState == FormWindowState.Minimized; } catch (Exception) { }
            bool deep = _wakeRow >= 1;
            try
            {
                _web.Visible = false; _web.Visible = true;
                if (deep) { ShowWin(Handle, 0); ShowWin(Handle, 4); /* SW_HIDE, SW_SHOWNOACTIVATE */ ApplyOpacity(); }
            }
            catch (Exception) { }
            UiOp.Note(Kind + " wake (page said hidden)");
            if (_wakeLogN++ < 30) YLog.Write("[ovwake] " + Kind + (deep ? " wake+window (again " + _wakeRow + ")" : " wake") + " · form " + (Visible ? "on" : "off") + " web " + (webVis ? "on" : "off") + " win " + (winVis ? "on" : "off") + " op " + op.ToString("0.00", CultureInfo.InvariantCulture) + " main " + (mainMin ? "min" : "up") + " fg " + (_fgOk ? "ok" : "no") + " at " + Left + "," + Top + " " + Width + "x" + Height);
        }
        private bool _muted; private DateTime _sizeAt = DateTime.MinValue; private string _sizeHeld; private System.Windows.Forms.Timer _sizeTimer;
        internal bool Muted => _muted;
        /// <summary>keepnote: hide and keep the window (true), or let it show again and have its page say its size anew (false).</summary>
        internal void SetMuted(bool on)
        {
            if (_muted == on) return; _muted = on;
            if (on) { _sizeHeld = null; if (_shown) UiOp.Note(Kind + " hide (muted)"); MarkHidden(); ApplyOpacity(); }
            else { try { if (_web.CoreWebView2 != null) _web.CoreWebView2.Reload(); } catch (Exception) { } }
        }

        private string _shape;
        /// <summary>"c,x,y,w,h" ellipses and "r,x,y,w,h,radius" rounded boxes in CSS pixels, separated by ';'.</summary>
        private bool ShapePath(out GraphicsPath path)
        {
            path = new GraphicsPath { FillMode = FillMode.Winding };
            float s = Sc; int n = 0;
            foreach (var item in _shape.Split(';'))
            {
                var f = item.Split(','); if (f.Length < 5) continue;
                if (!float.TryParse(f[1], NumberStyles.Float, CultureInfo.InvariantCulture, out float x) || !float.TryParse(f[2], NumberStyles.Float, CultureInfo.InvariantCulture, out float y)
                    || !float.TryParse(f[3], NumberStyles.Float, CultureInfo.InvariantCulture, out float w) || !float.TryParse(f[4], NumberStyles.Float, CultureInfo.InvariantCulture, out float h) || w < 1 || h < 1) continue;
                x *= s; y *= s; w *= s; h *= s;
                if (_stWin && !_stCover.IsEmpty && _stCover.IntersectsWith(new Rectangle(Left + (int)x, Top + (int)y, (int)Math.Ceiling(w), (int)Math.Ceiling(h)))) continue;   // st-front-v1
                if (f[0] == "c") { path.AddEllipse(x, y, w, h); n++; continue; }
                float rad = 0; if (f.Length > 5) float.TryParse(f[5], NumberStyles.Float, CultureInfo.InvariantCulture, out rad);
                float d = Math.Min(Math.Min(w, h), Math.Max(0, rad * s) * 2);
                if (d < 2) { path.AddRectangle(new RectangleF(x, y, w, h)); n++; continue; }
                path.StartFigure();
                path.AddArc(x, y, d, d, 180, 90); path.AddArc(x + w - d, y, d, d, 270, 90);
                path.AddArc(x + w - d, y + h - d, d, d, 0, 90); path.AddArc(x, y + h - d, d, d, 90, 90);
                path.CloseFigure(); n++;
            }
            if (n == 0) { path.Dispose(); path = null; return false; }
            return true;
        }

        /// <summary>Rounded corners (the window itself is a plain rectangle).</summary>
        private void Round()
        {
            try
            {
                int r = (int)(12 * DeviceDpi / 96f) * 2;
                if (_shape != null && !_moving && !_rszHot && !_rsz && ShapePath(out var shaped)) { using (shaped) { var o = Region; Region = new Region(shaped); if (o != null) o.Dispose(); } GlassRegion(); return; }
                if (_stWin) { var none = Region; Region = new Region(Rectangle.Empty); if (none != null) none.Dispose(); return; }   // ov-stage-v1: no box named = nothing shows (never one dark sheet over FM)
                using (var path = new GraphicsPath())
                {
                    path.AddArc(0, 0, r, r, 180, 90); path.AddArc(Width - r, 0, r, r, 270, 90);
                    path.AddArc(Width - r, Height - r, r, r, 0, 90); path.AddArc(0, Height - r, r, r, 90, 90);
                    path.CloseFigure();
                    var old = Region; Region = new Region(path); if (old != null) old.Dispose();
                }
                GlassRegion();
            }
            catch (Exception) { }
        }

        private void ClickThrough(bool on)
        {
            try
            {
                _clickThrough = on;
                const int ExStyle = -20, Transparent = 0x20;
                int style = GetWindowLong(Handle, ExStyle);
                SetWindowLong(Handle, ExStyle, on ? style | Transparent : style & ~Transparent);
            }
            catch (Exception) { }
        }

        /// <summary>Lets the user drag the panel: it takes the mouse and shows a sample until "완료".</summary>
        public async void BeginMove()
        {
            if (_addon != null) { try { MoveDone?.Invoke(); } catch (Exception) { } return; }
            try
            {
                _moving = true; _moveAck = false; _moveDragged = false; _hideHeld = false; _moveFromSet = _shown && Left > -30000; _moveFrom = Location;
                KeyOff(true); ClickThrough(false); ApplyOpacity();   // goal-move-v2: a keyed window takes no mouse
                // The page may still be loading: ask a few times (asking twice does no harm).
                foreach (int wait in new[] { 0, 1200, 2500, 4000 })
                {
                    if (wait > 0) await Task.Delay(wait);
                    if (!_moving || IsDisposed) return;
                    if (_moveAck) return;
                    try { if (_web.CoreWebView2 != null) await _web.CoreWebView2.ExecuteScriptAsync("window.__ovMove&&window.__ovMove(true)"); } catch (Exception) { }
                }
                await Task.Delay(3000);
                // The page never showed the sample: do not stay in a move nobody can finish (the panel would not go away).
                if (_moving && !_moveAck && !IsDisposed) { YLog.Write("오버레이 옮기기: 화면이 견본을 띄우지 못해 끝냄"); EndMove(); }
            }
            catch (Exception e) { YLog.Write("오버레이 옮기기 시작 실패: " + e.Message); EndMove(); }
        }

        public void FinishMove() { EndMove(); }
        // layout-v1: one 위치 조정 for all pop-ups (Program listens); where this window sits now, and a move that puts it back.
        public static event Action AllDoneAsked, UndoAsked;
        public string PlaceNow { get { var ci = CultureInfo.InvariantCulture; return _place == "free" || _place == "pinb" || _place == "pint" ? _place + ":" + _fx.ToString("0.0000", ci) + ":" + _fy.ToString("0.0000", ci) : _place; } }
        public async void CancelMove(string prev)
        {
            if (!_moving) return;
            _moving = false; _reR = _reB = 0;
            try
            {
                KeyOff(false); ClickThrough(true); _fgOk = ForegroundOk();
                if (prev != null) SetPlace(prev); else if (_shown) Place();
                Round(); ApplyOpacity();
                if (_web.CoreWebView2 != null) await _web.CoreWebView2.ExecuteScriptAsync("window.__ovMoveCancel&&window.__ovMoveCancel()");
            }
            catch (Exception e) { YLog.Write("오버레이 되돌리기 실패: " + e.Message); }
            try { MoveDone?.Invoke(); } catch (Exception) { }
        }
        // goal-move-v2: the caption / goal windows let the game show through a key colour, and Windows then passes every
        // click through as well; while moving they get a plain dark back so the sample can be grabbed.
        private void KeyOff(bool off) { if (!_glass) return; try { _keySolid = off; if (off) { TransparencyKey = Color.Empty; BackColor = _glass ? Color.FromArgb(22, 18, 31) : Color.FromArgb(13, 18, 28); } else { BackColor = Color.FromArgb(1, 2, 3); TransparencyKey = BackColor; } } catch (Exception) { } GlassSync(); }

        // glass-v1 (jacob 12-08 15:37 KST, beside the Match Portraits GOAL card: "왼쪽 뜨는 것처럼 불투명도 맞출 수 있어? 내 팝업들도"):
        // the window's own Opacity fades the text together with the panel. In glass mode the window is colour-keyed like the caption
        // window (the page paints no panel background, so the text stays solid) and a plain dark form of the same shape sits right
        // behind it at 72 %: the stadium shows through the panel, not through the letters. A keyed window lets every click fall
        // through, so while the mouse needs it (Alt, hover on the info board, the grip, moving) the key is taken off for a moment.
        private bool _glass, _keySolid; private double _glassOp = 0.72; private Form _back; private Rectangle _backAt; private bool _backUp;
        [DllImport("user32.dll")] private static extern bool SetWindowPos(IntPtr window, IntPtr after, int x, int y, int cx, int cy, uint flags);
        private sealed class BackForm : Form
        {
            public BackForm() { FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; TopMost = true; BackColor = Color.FromArgb(22, 18, 31); Opacity = 0; Bounds = new Rectangle(-32000, -32000, 10, 10); }
            protected override bool ShowWithoutActivation => true;
            protected override CreateParams CreateParams { get { var p = base.CreateParams; p.ExStyle |= 0x20 | 0x80000 | 0x08000000 | 0x80; return p; } }
        }
        private void SetGlass(int percent)
        {
            if (IsDisposed) return;
            bool on = percent > 0; if (on) _glassOp = Math.Max(0.4, Math.Min(0.9, percent / 100.0));
            if (on == _glass) { GlassSync(); return; }
            _glass = on; _keySolid = false;
            try
            {
                if (on) { if (_back == null || _back.IsDisposed) { _back = new BackForm(); _back.Show(); } _backUp = false; BackColor = Color.FromArgb(1, 2, 3); TransparencyKey = BackColor; _web.DefaultBackgroundColor = Color.Transparent; GlassRegion(); }
                else { TransparencyKey = Color.Empty; BackColor = Color.FromArgb(13, 18, 28); _web.DefaultBackgroundColor = BackColor; if (_back != null) { try { _back.Close(); _back.Dispose(); } catch (Exception) { } _back = null; } }
            }
            catch (Exception) { }
            ApplyOpacity();
        }
        private void GlassRegion() { try { var b = _back; if (!_glass || b == null || b.IsDisposed) return; var old = b.Region; b.Region = Region != null ? Region.Clone() : null; if (old != null) old.Dispose(); } catch (Exception) { } }
        private void GlassSync()
        {
            try
            {
                var b = _back; if (!_glass || b == null || b.IsDisposed) return;
                if (_backAt != Bounds) { _backAt = Bounds; b.Bounds = Bounds; }
                bool up = Opacity > 0.05 && !_keySolid; double op = up ? _glassOp : 0;
                if (Math.Abs(b.Opacity - op) > 0.005) b.Opacity = op;
                if (up && !_backUp) SetWindowPos(b.Handle, Handle, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010);   // right behind this window, no activation
                _backUp = up;
            }
            catch (Exception) { }
        }
        protected override void OnLocationChanged(EventArgs e) { base.OnLocationChanged(e); GlassSync(); }
        protected override void OnSizeChanged(EventArgs e) { base.OnSizeChanged(e); GlassSync(); }

        private async void EndMove()
        {
            if (!_moving) return;
            _moving = false; _reR = _reB = 0;
            try
            {
                KeyOff(false); ClickThrough(true); _fgOk = ForegroundOk(); ApplyOpacity();
                var area = MapArea();   // ov-area-v2
                if (!_moveAck || Left <= -30000) { YLog.Write("오버레이 옮기기: 견본이 뜨기 전에 끝나 자리는 그대로"); try { MoveDone?.Invoke(); } catch (Exception) { } return; }   // goal-move-v2: never save 0,0
                // mv-anchor-v1: 완료 without dragging keeps the place as it was (no creep from rounding or the edge clamp)
                if (!_moveDragged) { YLog.Write("오버레이 옮기기: 끌지 않아 자리는 그대로"); if (_web.CoreWebView2 != null) await _web.CoreWebView2.ExecuteScriptAsync("window.__ovMoveCancel&&window.__ovMoveCancel()"); if (_shown) Place(); try { MoveDone?.Invoke(); } catch (Exception) { } return; }
                _fx = Math.Max(0, Math.Min(1, (Left - area.Left) / (double)Math.Max(1, area.Width)));
                // ov-redge-v1 (#300): a panel dropped against the right edge of the game picture stays against it, so making it
                // narrower (right-edge drag or corner) no longer leaves it floating away from the edge. fx 1 = "as far right as fits".
                try { var ca = ClampArea(); if (_rszFlushR || Right >= ca.Right - (int)(24 * DeviceDpi / 96f)) _fx = 1; } catch (Exception) { } _rszFlushR = false;
                _fy = Math.Max(0, Math.Min(1, (Top + (int)(_above * Sc) - area.Top) / (double)Math.Max(1, area.Height)));
                _place = "free";
                YLog.Write("오버레이 위치 저장: " + _fx.ToString("0.000", CultureInfo.InvariantCulture) + ", " + _fy.ToString("0.000", CultureInfo.InvariantCulture));
                if (_web.CoreWebView2 != null)
                    await _web.CoreWebView2.ExecuteScriptAsync("window.__ovMoved&&window.__ovMoved(" + _fx.ToString("0.0000", CultureInfo.InvariantCulture) + "," + _fy.ToString("0.0000", CultureInfo.InvariantCulture) + (_moveFromSet && Location == _moveFrom ? ",0" : ",1") + ")");
            }
            catch (Exception e) { YLog.Write("오버레이 위치 저장 실패: " + e.Message); }
            try { MoveDone?.Invoke(); } catch (Exception) { }
        }

        public void SetPlace(string place)
        {
            if (_moving || _stWin) return;
            place = place ?? "tr";
            if (place != PlaceNow) _reR = _reB = 0;   // ov-edge4-v1: the page echoing the place just saved keeps the fixed side
            if (place.StartsWith("pinb:", StringComparison.Ordinal) || place.StartsWith("pint:", StringComparison.Ordinal))
            {
                // v5.18.8: a fixed corner (right edge at fx; bottom (pinb) or top (pint) at fy). The window grows away from it,
                // so a longer or shorter caption never moves the corner.
                var p = place.Split(':');
                if (p.Length == 3 && double.TryParse(p[1], NumberStyles.Float, CultureInfo.InvariantCulture, out double px)
                    && double.TryParse(p[2], NumberStyles.Float, CultureInfo.InvariantCulture, out double py) && px >= 0 && px <= 1 && py >= 0 && py <= 1)
                { _fx = px; _fy = py; _place = p[0]; }
                else _place = "tr";
            }
            else if (place.StartsWith("free:", StringComparison.Ordinal))
            {
                var p = place.Split(':');
                if (p.Length == 3 && double.TryParse(p[1], NumberStyles.Float, CultureInfo.InvariantCulture, out double fx)
                    && double.TryParse(p[2], NumberStyles.Float, CultureInfo.InvariantCulture, out double fy) && fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1)
                { _fx = fx; _fy = fy; _place = "free"; }
                else _place = "tr";
            }
            else if (place.StartsWith("blu:", StringComparison.Ordinal))
            {
                // ov-lay-v1 (jacob 12-13 17:32 KST 'C를 디폴트로'): bottom left like 'bl', its bottom edge raised by N screen pixels, so the info
                // window sits right on top of the 선수 기록 판 (the page sends the panel's height); the two read as one box
                int n; _raise = int.TryParse(place.Substring(4), NumberStyles.Integer, CultureInfo.InvariantCulture, out n) ? Math.Max(0, Math.Min(4000, n)) : 0; _place = "blu";
            }
            else _place = place;
            if (_shown) Place();
        }

        /// <summary>Puts the panel on the screen the game is on (else the main screen), at the chosen edge.</summary>
        private void Place()
        {
            var area = GameArea();
            var next = _stWin ? area : _addon == null ? LegacyBounds(area, _size, Sc) : AddonBounds(area);
            if (Bounds != next) { Bounds = next; Round(); }
        }

        private Rectangle LegacyBounds(Rectangle area, Size size, float contentScale)
        {
            // Work on the local Size copy so bottom anchors, stacked bars and
            // edge clamps all reserve the same space even when the line folds.
            int shownHeight = size.Height;
            float scale = DeviceDpi / 96f;
            int marginX = (int)(16 * scale), top = (int)(84 * scale), bottom = (int)(150 * scale);
            int x = _place.EndsWith("l", StringComparison.Ordinal) || _place == "blu" ? area.Left + marginX
                : _place.EndsWith("r", StringComparison.Ordinal) ? area.Right - size.Width - marginX
                : area.Left + (area.Width - size.Width) / 2;
            int y = _place.StartsWith("b", StringComparison.Ordinal) ? area.Bottom - size.Height - bottom : area.Top + top;
            bool pin = _place == "pinb" || _place == "pint";
            var mp = MapArea();   // ov-area-v2: saved shares are of FM's monitor, as before apply13
            if (_place == "free") { x = mp.Left + (int)(_fx * mp.Width); y = mp.Top + (int)(_fy * mp.Height); if (_reR != 0) x = _reR - size.Width; if (_reB != 0) y = _reB - size.Height + (int)(_above * contentScale); }   // ov-edge4-v1
            if (pin) { x = mp.Left + (int)(_fx * mp.Width) - size.Width; y = _place == "pinb" ? mp.Top + (int)(_fy * mp.Height) - size.Height : mp.Top + (int)(_fy * mp.Height); }
            if (_place == "free" || pin) area = ClampArea();
            if (_place == "mid") y = area.Top + (int)(area.Height * 0.42) - size.Height / 2; // goal pop-up: centred, its middle at 42% of the game screen
            if (_place == "tc0") y = area.Top;   // pnote-v1: centred, flush to the top edge of FM's picture (jacob: 맨위 가운데 끝선)
            if (!pin && _place != "mid" && !_place.StartsWith("b", StringComparison.Ordinal)) y -= (int)(_above * contentScale);   // the bar stays put; the pop-up grows upward
            x = Math.Max(area.Left, Math.Min(area.Right - size.Width, x));
            y = Math.Max(area.Top, Math.Min(area.Bottom - size.Height, y));
            // v5.18.8 safe zone: never reach into the bottom quarter of the game screen (FM's commentary bar and our player strip).
            int safeBottom = area.Bottom - (int)(area.Height * 0.25);
            // low-drag-v1 (jacob 12-22 "창 자체를 저 밑으로 못내려" + "채팅도"): only the default places stay above the
            // strip; a panel the user dragged (chat included) may sit anywhere down to the bottom edge.
            if (_place != "free" && y + size.Height > safeBottom)
                y = Math.Max(area.Top, safeBottom - size.Height);
            if (_place == "blu") y = Math.Max(area.Top, Math.Min(area.Bottom - bottom, safeBottom) - _raise - size.Height);   // ov-lay-v1: on top of the panel's top edge
            return new Rectangle(x, y, size.Width, shownHeight);
        }

        /// <summary>The main Yagobi window (set by MainForm); a panel hides only where it would sit on top of it.</summary>
        public static Form Main;
        /// <summary>side-chat-v1: the side and mini windows are made to stand beside FM's panels, so they never hide one.</summary>
        public static volatile bool MainIsSmall;
        /// <summary>Where the fan chat stands now; empty = not on show.</summary>
        internal static Rectangle ChatAt { get { try { var c = _chatForm; return c != null && !c.IsDisposed && c._shown && c._addon == null && c.Opacity > 0.05 ? c.Bounds : Rectangle.Empty; } catch (Exception) { return Rectangle.Empty; } } }
        private bool OverMain()
        {
            if (MainIsSmall) return false;
            // ov-area-v1: Yagobi's rect clipped to its own monitor (no invisible border / maximised spill onto FM's screen),
            // and only a real overlap hides a panel
            try { var m = Main; if (m == null || m.IsDisposed || !m.Visible || m.WindowState == FormWindowState.Minimized) return false; if (Screen.FromRectangle(m.Bounds).DeviceName != Screen.FromRectangle(Bounds).DeviceName) return false;   /* ov-mon-v1: Yagobi on another monitor never hides FM's panels */ var r = m.Bounds; r.Intersect(Screen.FromRectangle(r).Bounds); var o = Rectangle.Intersect(r, Bounds); return o.Width >= 24 && o.Height >= 24; }
            catch (Exception) { return true; }
        }

        private static bool MainPinned()
        {
            try { var m = Main; return m != null && !m.IsDisposed && m.Visible && m.TopMost && m.WindowState != FormWindowState.Minimized; }
            catch (Exception) { return false; }
        }

        // chat-type-v1 (jacob 12-30 card '시안 전부', 6: FM 위에서 직접 쓰기): the manager writes one line in the chat over the game. Only after a press on the
        // ✏ button of our own row: the chat window takes the keyboard for up to 30 s, and Enter, Esc, a click elsewhere or the time gives it back to FM.
        // Nothing is ever sent to FM; without the press the window stays the one that never takes the focus.
        private static long NowMs => DateTime.UtcNow.Ticks / 10000;
        private static bool TypeOn;
        private bool _typing; private long _typeUntil, _typeFrom; private IntPtr _typeBack = IntPtr.Zero;
        [DllImport("user32.dll")] private static extern bool SetForegroundWindow(IntPtr window);
        private void NoFocus(bool on)
        {
            const int ExStyle = -20, NoActivate = 0x08000000; int style = GetWindowLong(Handle, ExStyle);
            SetWindowLong(Handle, ExStyle, on ? style | NoActivate : style & ~NoActivate);
        }
        private void TypeBegin()
        {
            if (_typing) { _typeUntil = NowMs + 30000; return; }
            if (_addon != null || _ckWin || _stWin || _moving || !_shown || Opacity < 0.05) return;
            try
            {
                _typeBack = GetForegroundWindow(); _typing = TypeOn = true; _typeFrom = NowMs; _typeUntil = _typeFrom + 30000;
                NoFocus(false); SetForegroundWindow(Handle); _web.Focus(); UiOp.Note(Kind + " type on");
            }
            catch (Exception) { TypeEnd(false); }
        }
        private async void TypeEnd(bool back)
        {
            if (!_typing) return; _typing = TypeOn = false;
            try { bool mine = GetForegroundWindow() == Handle; NoFocus(true); var fm = FmMain(); if ((back || mine) && fm != IntPtr.Zero && _typeBack == fm) SetForegroundWindow(fm); UiOp.Note(Kind + " type off"); } catch (Exception) { }
            _typeBack = IntPtr.Zero;
            try { if (_web.CoreWebView2 != null) await _web.CoreWebView2.ExecuteScriptAsync("window.__ovTyped&&window.__ovTyped()"); } catch (Exception) { }
        }

        private static bool SelfFront()
        {
            if (TypeOn) return false;   // chat-type-v1: the chat has the keyboard for a line; the panels stay on the game
            try { var fg = GetForegroundWindow(); if (fg == IntPtr.Zero) return false; GetWindowThreadProcessId(fg, out uint pid); return pid == SelfId; }
            catch (Exception) { return false; }
        }

        /// <summary>ov-area-v1: where the panels may sit: FM's client area (the game picture, no title bar) kept off the
        /// taskbar; fullscreen FM = its whole monitor; no FM window = the work area of the screen the game is on.</summary>
        // ov-area-v2: the reference for saved shares (FM's whole monitor) and where a saved / dragged panel may go
        // ov-win-v1 (#244): with FM in a window, saved / dragged spots are shares of FM's picture and stay inside it (they
        // were shares of the whole monitor, so the fan chat sat at the monitor's edge outside FM's window). Full-screen FM
        // or no FM: the whole monitor, exactly as before.
        private static Rectangle MapArea()
        {
            var scr = GameScreen();
            try { var fm = FmMain(); if (fm != IntPtr.Zero && !IsIconic(fm) && GetClientRect(fm, out RECT c)) { var tl = new Point(c.Left, c.Top); ClientToScreen(fm, ref tl); var cr = new Rectangle(tl.X, tl.Y, c.Right - c.Left, c.Bottom - c.Top); if (!cr.Contains(scr.Bounds) && cr.Width >= 320 && cr.Height >= 240) return cr; } } catch (Exception) { }
            return scr.Bounds;
        }
        private static Rectangle ClampArea() { return GameArea(); }   // full screen = monitor, window = FM's picture (off the taskbar), no FM = work area
        private static Rectangle GameArea()
        {
            var scr = GameScreen();
            try
            {
                var fm = FmMain();
                if (fm != IntPtr.Zero && !IsIconic(fm) && GetClientRect(fm, out RECT c))
                {
                    var tl = new Point(c.Left, c.Top); ClientToScreen(fm, ref tl);
                    var cr = new Rectangle(tl.X, tl.Y, c.Right - c.Left, c.Bottom - c.Top);
                    if (cr.Contains(scr.Bounds)) return scr.Bounds;
                    cr.Intersect(scr.WorkingArea);
                    if (cr.Width >= 320 && cr.Height >= 240) return cr;
                }
            }
            catch (Exception) { }
            return scr.WorkingArea;
        }

        private static Screen GameScreen()
        {
            try
            {
                var window = ProcCache.FmWindow();   // proc-cache-v1
                if (window != IntPtr.Zero) return Screen.FromHandle(window);
            }
            catch (Exception) { }
            return Screen.PrimaryScreen;
        }
    }
}
