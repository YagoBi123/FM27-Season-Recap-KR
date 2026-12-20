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
        private void MarkHidden() { if (_shown) KeepWarm(); _shown = false; _paint = null; _bootCheck = 0; }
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
        public event Action DeskSettingsWanted;
        private const int DeskHead = 32;
        // Hover controls for chat, match info and captions live inside the content.
        // They still need a full hit zone, but add no height to body measurements.
        private int DeskInset => AddonId == "chat" || AddonId == "note" || AddonId == "cap" ? 0 : DeskHead;
        private bool _deskBar, _deskRaw, _deskHeld, _deskBusy;
        private int _document;
        private enum DeskFold : byte { Open, AwaitSize, Folded }
        private DeskFold _deskFold;
        // A user-hidden or covered window must sleep. A window waiting for a goal is a different state:
        // its event renderer may still need a wake-up before it has a rectangle to show.
        private async void DeskVisibility(bool newPage = false)
        {
            if (newPage) _deskHeld = false;
            if (_deskBusy || _drag || _rsz || IsDisposed || Disposing) return;
            bool hold = _deskBar && !_moving && (_muted || _userHidden || !_fgOk);
            if (_deskHeld == hold) return;
            int document = _document;
            _deskBusy = true;
            try
            {
                var core = _web.CoreWebView2;
                if (core == null) return;
                await core.ExecuteScriptAsync("window.__y7Windows&&window.__y7Windows.visibility(" + (hold ? "true" : "false") + ")");
                if (document == _document) _deskHeld = hold;
            }
            catch (Exception) { }
            finally { if (document == _document) _deskBusy = false; }
        }
        /// <summary>grip-v1 (jacob 12-05 "처음 쓰는 사람도 알기 쉽게"): the ✥ button on the fan chat was clicked: move every pop-up.</summary>
        public event Action GripWanted;
        // grip-v1: where the page drew the ✥ button (CSS px inside the window); the mouse over it takes the click, nothing else does.
        private Rectangle _grip; private bool _gripHot;
        // ov-rsz-v1 (jacob 12-12 13:29 KST "모서리쪽 누르면서 움직이면 크기조정가능하게" · "그런건 모든 오버레이 다 적용"): every window over FM
        // grows or shrinks by dragging its bottom-right corner. The whole panel scales (WebView2 zoom), so no page has to re-flow and
        // the sizes the pages ask for (CSS px) stay as they are; the zoom is kept per window by the page (yagobi.ovzoom) and sent back as 'ov:zoom:NNN'.
        private double _zoom = 1; private bool _rsz, _rszHot; private Point _rszFrom; private double _rszZ0; private Size _rszS0; private Point _rszP0; private bool _rszFlushR, _rszMoved; private int _reR, _reB;   // ov-edge4-v1: a left/top drag keeps the right/bottom side where it was (screen px, 0 = none)   // ov-redge-v1b: the panel sat against the right edge when the resize began
        // ov-edge-v1 (jacob 12-12 22:41 KST "끝쪽 누르면서 드레그하면 크기 변경 · 가로세로 둘다" + "오버레이 다"): 1 = corner (zoom), 2 = right edge (width), 3 = bottom edge (height)
        private int _rszMode, _rszHotMode; private int _boxSentW, _boxSentH;
        private float Sc { get { return (_addon == null ? DeviceDpi / 96f : _addonScale) * (float)_zoom; } }
        private Rectangle[] _hots = new Rectangle[0];   // one-hot-v1: a part of the chat window that takes clicks itself (the info board's ‹ › and dots in the combined window)

        // Alt held over the panel: it takes the mouse so it can be dragged; otherwise clicks go to the game.
        private readonly Timer _altTimer = new Timer { Interval = 40 };
        private static int DeskSnap(int x, int span) =>
            x <= 12 ? 0 : x >= span - 12 ? span : Math.Abs(x - span / 2) <= 8 ? span / 2 : x;
        private bool _deskLocked, _altOn, _drag, _leftBefore, _rightBefore;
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
            // v5.18.5b: a colour key alone did not clear the box (WebView2 draws through DirectComposition, so the key never
            // reached its pixels). The web view is now see-through itself and the page paints nothing behind the bubbles;
            // the window's own background stays keyed so whatever the web view leaves clear shows the game.
            bool capWin = url != null && url.IndexOf("cap=1", StringComparison.Ordinal) >= 0;
            if (capWin) { BackColor = Color.FromArgb(1, 2, 3); TransparencyKey = BackColor; _capWin = true; }
            _goalWin = url != null && url.IndexOf("goal=1", StringComparison.Ordinal) >= 0; UiOp.Note("overlay window new " + (url != null && url.Length > 12 ? url.Substring(url.Length - 12) : url)); // v5.19.2: the goal pop-up over the 3D match
            _noteWin = url != null && url.IndexOf("note=1", StringComparison.Ordinal) >= 0; _ppWin = url != null && url.IndexOf("pp=1", StringComparison.Ordinal) >= 0; _ckWin = url != null && url.IndexOf("ck=1", StringComparison.Ordinal) >= 0; _fjWin = url != null && url.IndexOf("fj=1", StringComparison.Ordinal) >= 0;   /* fj-win-v1 R-4: own name in the logs */   /* ov-ck-v1: the 👁 오버레이 켜고 끄기 button + checklist */   // pp-ov-v1: the player stats panel // pnote-v1: the player note (see-through, mouse on hover)
            Bounds = new Rectangle(-32000, -32000, 10, 10);
            Opacity = 0;
            _web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = capWin ? Color.Transparent : BackColor };
            Controls.Add(_web);
            _altTimer.Tick += (s, e) => { try { AltTick(); } catch (Exception) { } };
            _altTimer.Start();
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing) { try { _sizeTimer?.Stop(); _sizeTimer?.Dispose(); _sizeTimer = null; _sizeHeld = null; } catch (Exception) { } }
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
            if (++_fgEvery >= 6) { _fgEvery = 0; bool ok = ForegroundOk(); if (ok != _fgOk) { _fgOk = ok; ApplyOpacity(); } }
            if (_fgEvery == 0) { if (_boxEnabled) PushChatBox(); VisPush(); if (_deskBar) DeskVisibility(); }   // cap-once-fm-v1
            if (_fgEvery == 0) GoalWatch();   // goal-park-v1
            if (_fgEvery == 0) WinWhy();   // ov-why-v1
            if (_noteWin && _noteHover && (!_shown || _moving)) { _noteHover = false; if (!_moving) ClickThrough(true); NoteHover(false); }   // pnote-v1
            if (!_shown || _moving) { if (_rsz || _rszHot) { _rsz = false; _rszFlushR = false; _rszHot = false; _rszHotMode = 0; _rszMode = 0; if (!_moving) CornerHint(false); } if (_gripHot) { _gripHot = false; GripHint(false); } if (_drag) { _drag = false; if (!_moving && Left > -30000) SavePlace(); } if (_altOn) { _altOn = false; AltHint(false); if (!_moving) ClickThrough(true); } else if (!_moving && !_clickThrough) ClickThrough(true); return; }
            if (RszTick()) return;   // ov-rsz-v1
            // note-alt-v1 (jacob 12-08 "상단 정보도 alt 누르면 옮길 수 있게"): with Alt held over it (or while it is being dragged) the top info
            // window moves like the fan chat (the code below); without Alt it keeps its own hover handling (✕ and hover-pause)
            if (_noteWin)
            {
                bool altN = _addon == null && Opacity > 0.05 && GetAsyncKeyState(0x12) < 0 && Bounds.Contains(Cursor.Position);
                if (!_drag && !altN)
                {
                    if (_altOn) { _altOn = false; AltHint(false); }
                    bool hv = Opacity > 0.05 && Bounds.Contains(Cursor.Position); if (hv != _noteHover) { _noteHover = hv; ClickThrough(!hv); NoteHover(hv); }   // pnote-v1: ✕ and hover-pause
                    _leftBefore = GetAsyncKeyState(0x01) < 0; _rightBefore = GetAsyncKeyState(0x02) < 0;
                    return;
                }
                if (_noteHover) { _noteHover = false; NoteHover(false); }
            }
            bool alt = GetAsyncKeyState(0x12) < 0, left = GetAsyncKeyState(0x01) < 0, right = GetAsyncKeyState(0x02) < 0;
            var cursor = Cursor.Position;
            if (_drag)
            {
                if (left)
                {
                    var area = ClampArea();   // ov-area-v2
                    int nx = Math.Max(area.Left, Math.Min(area.Right - Width, cursor.X - _dragOffset.X));
                    int ny = Math.Max(area.Top, Math.Min(area.Bottom - Height, cursor.Y - _dragOffset.Y));
                    if (_deskBar)
                    {
                        int dx = Math.Max(0, area.Width - Width), dy = Math.Max(0, area.Height - Height);
                        nx = area.Left + DeskSnap(nx - area.Left, dx);
                        ny = area.Top + DeskSnap(ny - area.Top, dy);
                    }
                    if (Left != nx || Top != ny) Location = new Point(nx, ny);
                }
                else { _drag = false; SavePlace(); if (_hideHeld) { _hideHeld = false; if (_shown) UiOp.Note(Kind + " hide (after drag)"); MarkHidden(); ApplyOpacity(); } }
            }
            else
            {
                bool want = _addon == null && alt && (!_deskBar || Opacity > 0.05) && Bounds.Contains(cursor);
                // grip-v1: over the ✥ button (and the panel really showing) the window takes the click; a press asks for 위치 조정.
                bool grip = !alt && Opacity > 0.05 && GripWanted != null && GripRect().Contains(cursor) && !DeskHeaderAt(cursor);
                if (grip != _gripHot) { _gripHot = grip; GripHint(grip); }
                if (want != _altOn) { _altOn = want; AltHint(want); }
                bool hot = !alt && !grip && Opacity > 0.05 && HotAt(cursor);   // one-hot-v1
                if ((want || grip || hot) == _clickThrough) ClickThrough(!(want || grip || hot));
                if (grip && left && !_leftBefore) { _gripHot = false; GripHint(false); try { GripWanted?.Invoke(); } catch (Exception) { } }
                if (want && !_deskLocked && left && !_leftBefore) { _drag = true; _dragOffset = new Point(cursor.X - Left, cursor.Y - Top); }
                else if (want && right && !_rightBefore) { try { SettingsWanted?.Invoke(); } catch (Exception) { } }
            }
            _leftBefore = left; _rightBefore = right;
        }

        // fit-75-v1 (Fable review 12-08: the taller chat window ran over FM's bottom rows at 1080p with 150 % scaling and on 1366x768): the
        // height limit is 760 CSS px or three quarters of FM's screen, whichever is smaller; the page reads it as __ovMax and fits its lines.
        private int HCap() { try { float sc = DeviceDpi / 96f; int h = (int)(GameArea().Height * 0.75f / sc); return Math.Max(300, Math.Min(760, h)); } catch (Exception) { return 560; } }

        private bool DeskHeaderAt(Point p) => _deskBar && Bounds.Contains(p) &&
            (_deskFold != DeskFold.Open || p.Y - Top < (int)Math.Ceiling(DeskHead * Sc));
        // Caption drag includes both top corners. Its side grips start below the controls.
        private bool DeskResizeAt(Point p) => !_deskBar || (_deskFold == DeskFold.Open &&
            (!DeskHeaderAt(p) || ((!_capWin || _goalWin) && p.Y - Top < Math.Max(1, (int)(2f * Sc)))));

        private bool HotAt(Point cursor)
        {
            // Keep the original four/eight content hit targets and all other FM clicks intact.
            if (DeskHeaderAt(cursor)) return true;
            if (_deskFold != DeskFold.Open) return false;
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
        private bool InEdge(Point p) { return DeskResizeAt(p) && (CornerRect().Contains(p) || HotSide(p) != 0); }
        private void EdgeDrag(Point cur)
        {
            try
            {
                int m = _rszMode; bool L = SideL(m), R = SideR(m), T = SideT(m), B = SideB(m); int dx = cur.X - _rszFrom.X, dy = cur.Y - _rszFrom.Y;
                if (!_rszMoved) { int d = Math.Max(L || R ? Math.Abs(dx) : 0, T || B ? Math.Abs(dy) : 0); if (d < (int)(4 * DeviceDpi / 96f)) return; _rszMoved = true; }   // ov-edge4-v1: a plain press (a click on ✕ near the edge) changes nothing
                var a = ClampArea(); float sc = Sc;
                int w = Width, h = Height, x = Left, y = Top, r0 = _rszP0.X + _rszS0.Width, b0 = _rszP0.Y + _rszS0.Height, minW = (int)((_ppWin ? 300 : 160) * sc), minH = (int)(60 * sc);
                if (R) w = Math.Max(minW, Math.Min(a.Right - Left, _rszS0.Width + dx));
                if (L) { w = Math.Max(minW, Math.Min(r0 - a.Left, _rszS0.Width - dx)); x = r0 - w; }   // the right side stays put
                if (B) h = Math.Max(minH, Math.Min(a.Bottom - Top, _rszS0.Height + dy));
                if (T) { h = Math.Max(minH, Math.Min(b0 - a.Top, _rszS0.Height - dy)); y = b0 - h; }   // the bottom stays put
                if (w != Width || h != Height || x != Left || y != Top) { _size = new Size(w, h); Bounds = new Rectangle(x, y, w, h); Round(); }
                int cw = L || R ? (int)Math.Round(w / sc) : 0, ch = T || B ? (int)Math.Round(h / sc) : 0;
                if (Math.Abs(cw - _boxSentW) >= 2 || Math.Abs(ch - _boxSentH) >= 2) { _boxSentW = cw; _boxSentH = ch; BoxToPage(cw, ch, false); }
            }
            catch (Exception) { }
        }
        private async void BoxToPage(int w, int h, bool fin)
        {
            if (_deskBar && h > 0) h = Math.Max(24, h - DeskInset);
            try { if (_web.CoreWebView2 != null) await _web.CoreWebView2.ExecuteScriptAsync("window.__ovBox&&window.__ovBox(" + w + "," + h + "," + (fin ? "true" : "false") + ")"); } catch (Exception) { }
        }
        /// <summary>ov-edge4-v2: which side or corner is under the mouse. The caption's height follows its line (sides only); the
        /// 선수 기록 판 has its own width (pp-fit-v1), so it takes the top and bottom only.</summary>
        private int HotSide(Point p)
        {
            int m = CornerTL().Contains(p) ? 6 : CornerTR().Contains(p) ? 7 : CornerBL().Contains(p) ? 8 : EdgeRight().Contains(p) ? 2 : EdgeLeft().Contains(p) ? 4 : EdgeBottom().Contains(p) ? 3 : EdgeTop().Contains(p) ? 5 : 0;
            if (_capWin) m = m == 6 || m == 8 ? 4 : m == 7 ? 2 : m == 3 || m == 5 ? 0 : m;
            if (_ppWin) m = m == 6 || m == 7 ? 5 : m == 8 ? 3 : m;   // pp-wide-v1 (jacob 12-18 '가로는 안됨'): the 선수 기록 판 takes its left/right edges again (the board fills the width, app.js pp-wide-v1)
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
            int hm = _addon == null && Opacity > 0.05 && !_drag && !_ckWin /* ov-ck-v1: fixed size (no corner/edge) */ && GetAsyncKeyState(0x12) >= 0 && DeskResizeAt(cur) ? (CornerRect().Contains(cur) ? 1 : _goalWin ? 0 : HotSide(cur)) : 0;
            bool hot = hm != 0;
            if (hm != _rszHotMode) { _rszHotMode = hm; _rszHot = hot; CornerHint(hm); ClickThrough(!hot && !(_noteWin && _noteHover)); if (_shape != null) Round(); }
            if (!hot) return false;
            if (left && !_leftBefore) { _rsz = true; _rszMode = hm; _rszFrom = cur; _rszZ0 = _zoom; _rszS0 = Size; _rszP0 = Location; _rszMoved = false; try { _rszFlushR = (_place == "free" && _fx >= 0.999) || (!_place.StartsWith("pin", StringComparison.Ordinal) && Right >= ClampArea().Right - (int)(24 * DeviceDpi / 96f)); } catch (Exception) { _rszFlushR = false; } _boxSentW = _boxSentH = -1; UiOp.Note(Kind + " resize start " + hm); }
            _leftBefore = left; _rightBefore = GetAsyncKeyState(0x02) < 0;
            return true;
        }
        private void ApplyZoom(double z)
        {
            double old = _zoom; _zoom = z;
            try { _web.ZoomFactor = z; } catch (Exception) { }
            if (!_shown || old <= 0) return;
            _size = new Size((int)Math.Round(_size.Width / old * z), (int)Math.Round(_size.Height / old * z));
            try { var a = ClampArea(); int x = Math.Max(a.Left, Math.Min(a.Right - _size.Width, Left)), y = Math.Max(a.Top, Math.Min(a.Bottom - _size.Height, Top)); var nb = new Rectangle(x, y, _size.Width, _size.Height); if (Bounds != nb) { Bounds = nb; Round(); } } catch (Exception) { }
        }
        private async void EndResize()
        {
            _rsz = false; int md = _rszMode; _rszMode = 0; UiOp.Note(Kind + " resize " + md + " " + _zoom.ToString("0.00", CultureInfo.InvariantCulture));
            if (md >= 2 && (!_rszMoved || (Size == _rszS0 && Location == _rszP0))) { _rszFlushR = false; return; }   /* ov-edge4-v1: a press on the band without dragging (a click on a button near the edge) saves no size */ if (md >= 2) { bool hz = SideL(md) || SideR(md), vt = SideT(md) || SideB(md); YLog.Write("오버레이 크기 바꿈(" + (hz && vt ? "가로·세로" : hz ? "가로" : "세로") + "): " + Kind + " " + Width + "x" + Height); SavePlace(); if (SideL(md)) _reR = _rszP0.X + _rszS0.Width; if (SideT(md)) _reB = _rszP0.Y + _rszS0.Height; BoxToPage(hz ? (int)Math.Round(Width / Sc) : 0, vt ? (int)Math.Round(Height / Sc) : 0, true); return; }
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
                YLog.Write("오버레이 위치 저장(Alt+끌기): " + _fx.ToString("0.000", CultureInfo.InvariantCulture) + ", " + _fy.ToString("0.000", CultureInfo.InvariantCulture));
                if (_web.CoreWebView2 != null)
                    await _web.CoreWebView2.ExecuteScriptAsync("window.__ovMoved&&window.__ovMoved(" + _fx.ToString("0.0000", CultureInfo.InvariantCulture) + "," + _fy.ToString("0.0000", CultureInfo.InvariantCulture) + ")");
            }
            catch (Exception e) { YLog.Write("오버레이 위치 저장 실패: " + e.Message); }
        }

        /// <summary>The window in front belongs to the game, to Yagobi itself, or the user wants the panel everywhere.</summary>
        /// <summary>v5.18.5: the main Yagobi window is up over the game (between 3D clips).</summary>
        public static volatile bool MainUp;
        private bool ForegroundOk()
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
                if (MainForm.IsStealer(fg)) return true; // v5.18.7: a Steam toast or game overlay in front of FM still counts as the game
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
                return !fr.IntersectsWith(Bounds);
            }
            catch (Exception) { return true; }
        }

        // The browser must never wait for this UI thread to answer a chat poll.
        // Reuse the normal foreground sample. Clip the *outer* form (bar and zoom
        // included) to the game's client area, then renew the lease in JS as before.
        private bool _boxEnabled, _boxSent, _loaded;
        private Rectangle _boxArea, _boxRect, _boxBounds;
        private long _boxAt;
        private void PushChatBox()
        {
            if (!_loaded) return;
            try
            {
                var area = Rectangle.Empty;
                var rect = Rectangle.Empty;
                if (_shown && !_moving && !_drag && !_rsz && _deskFold == DeskFold.Open &&
                    !_muted && !_userHidden && _fgOk && Visible && _web.Visible && Opacity > 0)
                {
                    long now = Stopwatch.GetTimestamp();
                    if (_boxSent && Bounds == _boxBounds && now - _boxAt < Stopwatch.Frequency) return;
                    area = MapArea();
                    rect = Rectangle.Intersect(Bounds, area);
                    _boxBounds = Bounds;
                    _boxAt = now;
                }
                else _boxBounds = Rectangle.Empty;
                if (_boxSent && rect == _boxRect && area == _boxArea) return;
                string box = rect.Width <= 0 || rect.Height <= 0 ? "0" :
                    FormattableString.Invariant($"{rect.X - area.X},{rect.Y - area.Y},{rect.Width},{rect.Height},{area.Width},{area.Height}");
                _web.CoreWebView2.PostWebMessageAsString("&box=" + box);
                _boxArea = area; _boxRect = rect; _boxSent = true;
            }
            catch (Exception) { _boxSent = false; }
        }

        // v5.18.5c: the 비서 caption is fully solid (at 0.95 the game showed through the bubbles and the name tag).
        private bool _capWin, _goalWin;
        // pnote-v1: the note window is see-through as a whole (jacob: 반투명) and takes the mouse only under the pointer
        private string Kind { get { return _goalWin ? "goal" : _fjWin ? "fj" : _noteWin ? "note" : _ppWin ? "pp" : _ckWin ? "ck" : _capWin ? "cap" : "chat"; } }   // stall-op-v1
        private bool _ppWin, _ckWin, _fjWin; private int _raise; private bool _noteWin, _noteHover; private double _noteOp = 0.86; private double _goalOp = 1.0;   // gw-op-v1 (jacob 12-11 '검정 배경 투명도 좀더 올려'): the GOAL pop-up's own 진하기, set by the page ('ov:gop:85')   // ov-uni-v1: _noteOp is now every window's 진하기 (chat, caption, note)
        /// <summary>pnote-v1: the ✥ on the player note was clicked (jacob: 위치 옮길 수 있지?): move every pop-up.</summary>
        public event Action MoveAllWanted;
        private async void NoteHover(bool on) { if (_glass) KeyOff(on);   /* glass-v1 */ try { if (_web.CoreWebView2 != null) await _web.CoreWebView2.ExecuteScriptAsync("window.__noteHover&&window.__noteHover(" + (on ? "true" : "false") + ")"); } catch (Exception) { } }
        // cap-once-fm-v1 (jacob 12-11 "경기화면에 자막나오면 야고비에서는 안나오게"): the page learns whether this panel is really on screen,
        // so the Yagobi window can leave out the 비서 line the panel already shows. Replay on navigation. A stable panel needs no script heartbeat.
        private int _visEvery, _visSent = -1, _paintId, _paintTries, _bootCheck;
        private string _paint;
        private bool _visBusy;
        private int _visRetry;
        private readonly bool _visPulse = StallLab.Has("vispulse");
        private readonly bool _noPaintProbe = StallLab.Has("nopaintprobe");
        private bool CanWake => !IsDisposed && !Disposing && !_muted && !_userHidden && _fgOk && !_moving && !_drag && !_rsz && _deskFold == DeskFold.Open;
        private async void VisPush()
        {
            if (!_loaded || _visBusy || _moving || _drag || _rsz) return;
            int v = _deskFold == DeskFold.Open && Opacity > 0.01 && _shown ? 1 : 0;
            bool changed = v != _visSent;
            bool boot = !_noPaintProbe && _bootCheck != 0 && !_shown && CanWake;
            if (changed) _visRetry = 0;
            if (!changed && !_visPulse && !boot && _paint == null && _visRetry == 0) return;
            if (!changed && ++_visEvery < 8) return;
            int document = _document;
            _visBusy = true;
            _visEvery = 0; _visSent = v;
            try
            {
                var core = _web.CoreWebView2; if (core == null) return;
                string js = "window.__ovVis&&window.__ovVis(" + (v == 1 ? "true" : "false") + ")";
                // A page born hidden can stop before its first show. Confirm twice, never unpark its form.
                if (boot)
                {
                    int id = ++_paintId;
                    string hidden = await core.ExecuteScriptAsync(js + ";!!(window.__ovVis && document.hidden && !window.__y7Source?.idle?.())");
                    if (document != _document || id != _paintId || _bootCheck == 0 || _shown || !CanWake) return;
                    if (hidden == "true" && _bootCheck == 1) { _bootCheck = 2; return; }
                    _bootCheck = 0;
                    if (hidden == "true") Wake(true);
                    return;
                }
                // First frame only, using the existing visibility pushes. Two misses, one wake, then check recovery.
                if (_noPaintProbe || v == 0 || !CanWake) _paint = null;
                else if (changed || _paint != null)
                {
                    if (changed) _paintTries = 0;
                    if (++_paintTries == 3) Wake();
                    if (_paintTries > 3) _paint = null;
                    else
                    {
                        _paint = "ov:paint:" + (++_paintId).ToString(CultureInfo.InvariantCulture);
                        js += ";requestAnimationFrame(()=>{if(!document.hidden)chrome.webview.postMessage('" + _paint + "')})";
                    }
                }
                // A lazily loaded lean script may finish just after navigation.
                // Retry on the existing cadence only until ready, at most twice.
                string ready = await core.ExecuteScriptAsync(js + ";!!window.__ovVis");
                if (document == _document)
                    _visRetry = ready != "true" && _visRetry < 2 ? _visRetry + 1 : 0;
            }
            catch (Exception)
            {
                if (document == _document)
                {
                    _bootCheck = 0;
                    _visRetry = _visRetry < 2 ? _visRetry + 1 : 0;
                }
            }
            finally { if (document == _document) _visBusy = false; }
        }
        /* goal-park-v1 (PC 12-13 20:57, cup test: after the 23′ GOAL a black frame with a see-through hole stayed in the middle of FM for minutes,
           through 3D and 2D, until 골 연출 was turned off; the main window had taken the focus right at the goal). The GOAL window is a colour-keyed
           window: whatever it last drew can stay on screen if the page stops drawing. So (1) a hidden GOAL window parks off screen (Place() puts it
           back on the next show), and (2) a GOAL window whose page has not said 'show' for 8 s (it repeats every 3 s while a goal shows) hides itself. */
        private DateTime _showSaidAt = DateTime.MinValue;
        private void GoalPark() { if (!_goalWin || _shown || _moving || _drag) return; try { if (Left > -30000) Location = new Point(-32000, -32000); } catch (Exception) { } }
        private void GoalWatch() { if (_deskFold != DeskFold.Open || !_goalWin || !_shown || _moving || _drag || _rsz) return; if ((DateTime.UtcNow - _showSaidAt).TotalSeconds < 8) return; UiOp.Note(Kind + " hide (no word from the page for 8 s)"); YLog.Write("골 연출 창: 8초 동안 신호가 없어 닫음"); MarkHidden(); ApplyOpacity(); GoalPark(); }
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
            bool quiet = sig == "hidden" || (sig == "ok" && _whySig == "hidden" && _noteWin);   // the note window shows many times a match: only trouble is written for it
            _whySig = sig;
            if (quiet || ++_whyN > 40) return;
            YLog.Write("[ovwin] " + Kind + " " + sig + more);
        }

        private void ApplyOpacity()
        {
            // ov-op99-v1 (PC 12-06 stage 4: fan chat invisible at 진하기 100): WinForms drops the layered attributes at Opacity 1.0 while
            // CreateParams keeps WS_EX_LAYERED, so a window without a colour key turns fully see-through. Such windows stop at 0.99.
            try { double op = _goalWin ? _goalOp : _glass ? 1.0 : _noteOp; if (op > 0.99 && TransparencyKey.IsEmpty) op = 0.99; Opacity = !_shown ? 0 : _moving ? 0.98 : _fgOk && !_userHidden ? op : 0; } catch (Exception) { }
            GlassSync();
            if (_deskBar) DeskVisibility();
        }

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
            // Like the main window, leave WebView2's event before moving, resizing
            // or focusing its owner. Discard posts from the previous document.
            bool inline = StallLab.Has("ovinline");
            core.NavigationStarting += (s, e) =>
            {
                ++_document;
                _loaded = _boxSent = _visBusy = _deskBusy = _deskHeld = false;
                _paint = null;
            };
            core.WebMessageReceived += (s, e) =>
            {
                try
                {
                    string message = e.TryGetWebMessageAsString();
                    if (message == null) return;
                    int document = _document;
                    void Dispatch()
                    {
                        if (IsDisposed || Disposing || document != _document) return;
                        try { OnPage(message); } catch (Exception error) { YLog.Write("오버레이 메시지 처리 실패: " + error.Message); }
                    }
                    if (inline) Dispatch(); else BeginInvoke((Action)Dispatch);
                }
                catch (Exception) { }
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
                if (e.IsSuccess) { _loaded = true; misses = 0; _visSent = -1; _bootCheck = _shown ? 0 : 1; _paint = null; return; }
                if (++misses > 5) { YLog.Write("오버레이 페이지를 열지 못했어요 (" + e.WebErrorStatus + ")"); return; }
                try { await Task.Delay(2000 * misses); if (!IsDisposed && _web.CoreWebView2 != null) _web.CoreWebView2.Navigate(_url); } catch (Exception) { }
            };
            // fan chat 12-03 (jacob: 3-4 more chat lines): the panel may be up to 560 px tall; the page reads this limit.
            try { await core.AddScriptToExecuteOnDocumentCreatedAsync("window.__ovMax=" + HCap().ToString(CultureInfo.InvariantCulture) + ";"); } catch (Exception) { }
            try { await core.AddScriptToExecuteOnDocumentCreatedAsync("window.__ovAll=1;"); } catch (Exception) { }
            try { await core.AddScriptToExecuteOnDocumentCreatedAsync("window.__ovGrip=1;window.__ovGlass=1;window.__ovHot=1;"); } catch (Exception) { }   // grip-v1: this exe knows ov:grip   // layout-v1: this exe knows ov:alldone / ov:undo
            if (AddonId == "chat" && !StallLab.Has("nochatbox")) try
            {
                await core.AddScriptToExecuteOnDocumentCreatedAsync(
                    "window.chrome.webview.addEventListener('message',e=>{if(typeof e.data==='string'&&e.data.startsWith('&box='))window.__ovChatBox=e.data;});");
                _boxEnabled = true;
            }
            catch (Exception) { } // Older runtimes still send the original heartbeat.
            core.Navigate(_url);
        }

        /// <summary>"ov:show:WIDTHxHEIGHT" (CSS pixels) or "ov:hide" from the page.</summary>
        private void OnPage(string message)
        {
            if (message == null) return;
            if (message == "ov:y7:bar" || message == "ov:y7:raw" || message == "ov:y7:off")
            {
                _deskRaw = message == "ov:y7:raw";
                _deskBar = message != "ov:y7:off"; _deskFold = DeskFold.Open;
                _sizeHeld = null;
                DeskVisibility(true); Round(); return;
            }
            if (_deskBar && message == "ov:y7:settings") { DeskSettingsWanted?.Invoke(); return; }
            if (_deskBar && message == "ov:y7:fold") { _deskFold = DeskFold.AwaitSize; _sizeHeld = null; _hideHeld = false; return; }
            if (_deskBar && message == "ov:y7:open") { _deskFold = DeskFold.Open; _showSaidAt = DateTime.UtcNow; return; }
            if (_deskFold != DeskFold.Open && message == "ov:hide") return;
            if (_deskFold == DeskFold.Folded && message.StartsWith("ov:show:", StringComparison.Ordinal)) return;
            if (message == "ov:alldone") { if (AllDoneAsked != null) AllDoneAsked(); else EndMove(); return; }   // layout-v1
            if (message == "ov:undo") { if (UndoAsked != null) UndoAsked(); else EndMove(); return; }
            if (message == "ov:movedone") { if (_moving && !_moveAck) return; /* goal-move-v2 */ EndMove(); return; }
            if (message == "ov:moving") { _moveAck = true; return; }
            if (message == _paint) { _paint = null; _wakeRow = -1; return; }
            if (message == "ov:wake") { if (_shown && CanWake && _paint == null) _visSent = -1; return; }
            if (message.StartsWith("ov:hot:", StringComparison.Ordinal))   // one-hot-v1: "ov:hot:x:y:w:h;x:y:w:h;…" (CSS px, up to 4 small spots), "ov:hot:" = none
            {
                var list = new System.Collections.Generic.List<Rectangle>();
                foreach (var part in message.Substring(7).Split(';'))
                {
                    var hq = part.Split(':'); if (hq.Length != 4 || list.Count >= (_ppWin || _ckWin ? 8 : 4)) continue; var hn = new int[4]; bool okq = true;
                    for (int i = 0; i < 4; i++) okq &= int.TryParse(hq[i], NumberStyles.None, CultureInfo.InvariantCulture, out hn[i]);
                    if (okq && hn[2] > 0 && hn[3] > 0) list.Add(new Rectangle(hn[0], hn[1], Math.Min(_ppWin || _ckWin ? 1400 : 160, hn[2]), Math.Min(_ppWin || _ckWin ? 900 : 60, hn[3])));   // pp-ov-v1: the player panel's header row and its 항목 list are wide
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
            if (message == "ov:fg:any" || message == "ov:fg:game") { _gameOnly = message == "ov:fg:game"; _fgOk = ForegroundOk(); ApplyOpacity(); return; }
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
            if (message.StartsWith("ov:gop:", StringComparison.Ordinal)) { if (_goalWin && int.TryParse(message.Substring(7), NumberStyles.None, CultureInfo.InvariantCulture, out int gop) && gop >= 50 && gop <= 100) { _goalOp = gop / 100.0; ApplyOpacity(); } return; }   // gw-op-v1
            if (message.StartsWith("ov:op:", StringComparison.Ordinal)) { if (!_goalWin && int.TryParse(message.Substring(6), NumberStyles.None, CultureInfo.InvariantCulture, out int op)) { _noteOp = Math.Max(0, Math.Min(100, op)) / 100.0; ApplyOpacity(); } return; }   // pnote-v1
            // pp-ov-v1: a press on the panel's title strip (a hot spot) starts the same drag as Alt + drag; the release saves the place.
            if (message == "ov:lock:1" || message == "ov:lock:0") { _deskLocked = message == "ov:lock:1"; return; }
            if (message == "ov:grab") { if (!_deskLocked && _addon == null && !_moving && !_rsz && !_rszHot && !(!_goalWin && !_ckWin && InEdge(Cursor.Position)) && GetAsyncKeyState(0x01) < 0) { var gc = Cursor.Position; _drag = true; _dragOffset = new Point(gc.X - Left, gc.Y - Top); } return; }
            if (message.StartsWith("ov:zoom:", StringComparison.Ordinal)) { if (int.TryParse(message.Substring(8), NumberStyles.None, CultureInfo.InvariantCulture, out int zm) && zm >= 60 && zm <= 200 && !_rsz) { if (_addon == null) ApplyZoom(zm / 100.0); else { _addonOldZoom = zm / 100.0; PushAddonView(); } } return; }   // ov-rsz-v1
            if (message == "ov:moveall") { if (_noteWin || _ckWin /* ov-ck-v2: ✥ 끌어서 옮기기 in the 👁 list */) try { MoveAllWanted?.Invoke(); } catch (Exception) { } return; }
            if (message.StartsWith("ov:glass:", StringComparison.Ordinal)) { if (int.TryParse(message.Substring(9), NumberStyles.None, CultureInfo.InvariantCulture, out int gl)) SetGlass(gl); return; }   // glass-v1
            if (message == "ov:hide") { if (_moving) return; _sizeHeld = null;   /* stall-ab-v1 */ if (_drag) { _hideHeld = true; return; }   /* drag-keep-v1 */ if (_shown) UiOp.Note(Kind + " hide"); MarkHidden(); ApplyOpacity(); GoalPark(); return; }
            if (!message.StartsWith("ov:show:", StringComparison.Ordinal)) return;
            if (_muted) return;
            if (_rsz && _rszMode >= 2) return;   // ov-edge-v1: the user's drag sets the size until the button comes up   // stall-ab-v1 keepnote: a kept window stays hidden until it is wanted again
            // stall-ab-v1 sizegate: a size change within 250 ms of the last one waits, and only the newest is applied
            if (_shown && _deskFold == DeskFold.Open && StallLab.Has("sizegate"))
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
            // The page posts the size immediately after the fold intent. ovFitMsg may apply
            // independent DPI correction (0.4 < k < 3.1) before native zoom is applied.
            if (_deskFold == DeskFold.AwaitSize)
            {
                if (w < 81 || w > 627 || h < 13 || h > 100) return;
                _deskFold = DeskFold.Folded;
            }
            // Older lean pages do not include the header in their measurements.
            if (_deskRaw && _deskFold == DeskFold.Open && w > 0 && h > 0 && h <= 4096) { h += DeskInset; w = Math.Max(202, w); }
            _addonCss = new Size(w, h);
            // A parked overlay can first appear after the dashboard saved its layout.
            if (Main is MainForm owner && owner.AddonActive) SyncAddon(owner, false);
            float scale = Sc;   // ov-rsz-v1: × the user's zoom
            _size = new Size((int)(Math.Max(120, Math.Min(900, w)) * scale), (int)(Math.Max(24, Math.Min((int)((_capWin ? 700 : HCap()) / _zoom), h)   /* lines-plus3b-v1: 560 → 760 (three more chat lines + the info board in one window) */) * scale));
            if (_addon != null) _size = AddonSize(GameArea(), _addonScale, _zoom);
            bool first = !_shown; if (first) { _bootCheck = 0; _visSent = -1; }
            if (first || Size != _size) UiOp.Note(Kind + (first ? " show " : " size ") + _size.Width + "x" + _size.Height + (Size != _size ? " (was " + Width + "x" + Height + ")" : ""));
            _shown = true; _hideHeld = false; _showSaidAt = DateTime.UtcNow;   // goal-park-v1
            // ov-ck-v1: the checklist opens down over the other windows on FM, so it comes to the top of the always-on-top band (no activation)
            if (_ckWin && (first || _size.Height > Height)) { try { SetWindowPos(Handle, new IntPtr(-1), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010); } catch (Exception) { } }
            if ((_moving || _drag) && !first) { if (Size != _size) { Size = _size; Round(); } }
            else { Place(); if (!_rsz && !_moving && (_reR != 0 || _reB != 0)) SavePlace();   /* ov-edge4-v1: one-shot — the page's new size is placed against the fixed side, then that spot is saved */ if (_moving && !_moveFromSet) { _moveFromSet = true; _moveFrom = Location; } }
            ApplyOpacity();
        }

        // stall-ab-v1
        private DateTime _wakeAt = DateTime.MinValue; private int _wakeRow, _wakeLogN;
        [DllImport("user32.dll", EntryPoint = "ShowWindow")] private static extern bool ShowWin(IntPtr window, int command);
        // A confirmed frame clears the retry streak. Keep the existing cooldown for repeated stalls.
        private void Wake(bool boot = false)
        {
            if (!CanWake || (!boot && (!_shown || Opacity <= 0.01))) return;
            var now = DateTime.UtcNow; double since = (now - _wakeAt).TotalSeconds;
            if (since < 4) return;
            _wakeRow = since < 40 ? _wakeRow + 1 : 0; _wakeAt = now;
            bool webVis = false, winVis = false, mainMin = false; double op = -1;
            try { webVis = _web.Visible; winVis = IsWindowVisible(Handle); op = Opacity; mainMin = Main is Form mf && mf.WindowState == FormWindowState.Minimized; } catch (Exception) { }
            bool deep = !boot && _wakeRow >= 1;
            try
            {
                _web.Visible = false; _web.Visible = true;
                if (deep) { ShowWin(Handle, 0); ShowWin(Handle, 4); /* SW_HIDE, SW_SHOWNOACTIVATE */ ApplyOpacity(); }
            }
            catch (Exception) { }
            UiOp.Note(Kind + (boot ? " wake (hidden at startup)" : " wake (missed frames)"));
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
            // A single caption rectangle fills the corrected WebView client size at any DPI.
            if (_capWin && !_goalWin && _deskBar && !_deskRaw && _shape.IndexOf(';') < 0 &&
                _shape.StartsWith("r,", StringComparison.Ordinal) && _shape.EndsWith(",0", StringComparison.Ordinal))
            {
                path.AddRectangle(ClientRectangle);
                return true;
            }
            float s = Sc; int n = 0;
            foreach (var item in _shape.Split(';'))
            {
                var f = item.Split(','); if (f.Length < 5) continue;
                if (!float.TryParse(f[1], NumberStyles.Float, CultureInfo.InvariantCulture, out float x) || !float.TryParse(f[2], NumberStyles.Float, CultureInfo.InvariantCulture, out float y)
                    || !float.TryParse(f[3], NumberStyles.Float, CultureInfo.InvariantCulture, out float w) || !float.TryParse(f[4], NumberStyles.Float, CultureInfo.InvariantCulture, out float h) || w < 1 || h < 1) continue;
                x *= s; y *= s; w *= s; h *= s;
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
            if (_deskBar) path.AddRectangle(new RectangleF(0, 0, Width, DeskHead * s));
            return true;
        }

        /// <summary>Rounded corners (the window itself is a plain rectangle).</summary>
        private void Round()
        {
            try
            {
                int r = (int)(12 * DeviceDpi / 96f) * 2;
                if (_shape != null && !_moving && !_rszHot && !_rsz && ShapePath(out var shaped)) { using (shaped) { var o = Region; Region = new Region(shaped); if (o != null) o.Dispose(); } GlassRegion(); return; }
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
        private void KeyOff(bool off) { if (!_capWin && !_glass) return; try { _keySolid = off; if (off) { TransparencyKey = Color.Empty; BackColor = _glass ? Color.FromArgb(22, 18, 31) : Color.FromArgb(13, 18, 28); } else { BackColor = Color.FromArgb(1, 2, 3); TransparencyKey = BackColor; } } catch (Exception) { } GlassSync(); }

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
            if (_capWin || _goalWin || IsDisposed) return;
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
            if (_moving) return;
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
            var next = _addon == null ? LegacyBounds(area, _size, Sc) : AddonBounds(area);
            if (Bounds != next) { Bounds = next; Round(); }
        }

        private Rectangle LegacyBounds(Rectangle area, Size size, float contentScale)
        {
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
            // v5.19.2 (jacob: "자리도 계속 특정 위치로 돌아갔다"): a place the user dragged to (free) is kept as it is; the safe
            // zone pulled a panel dragged low back up on every resize, so it kept jumping.
            if (!_goalWin && _place != "free" && y + size.Height > safeBottom) y = Math.Max(area.Top, safeBottom - size.Height);
            // legends QA 12-03 (fan chat thread, jacob's photo: the 비서 bubble dragged low covered FM's red commentary bar):
            // the caption alone keeps the safe zone even where it was dragged; it then grows upward from that line.
            else if (_capWin && _place == "free" && y + size.Height > safeBottom) y = Math.Max(area.Top, safeBottom - size.Height);
            if (_place == "blu") y = Math.Max(area.Top, Math.Min(area.Bottom - bottom, safeBottom) - _raise - size.Height);   // ov-lay-v1: on top of the panel's top edge
            return new Rectangle(x, y, size.Width, size.Height);
        }

        /// <summary>The main Yagobi window (set by MainForm); a panel hides only where it would sit on top of it.</summary>
        public static Form Main;
        private bool OverMain()
        {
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

        private static bool SelfFront()
        {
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
