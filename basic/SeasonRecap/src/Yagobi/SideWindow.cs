using System;
using System.Drawing;
using System.Globalization;
using System.Windows.Forms;

namespace Yagobi
{
    /// <summary>side-v1 (jacob 12-26 "A에 B의 1면만 더하기"): the slim window beside FM. It is the mini window with another page and its
    /// own places: one window, one page, so nothing extra runs while it is open. The page tells its size (its content decides the
    /// height); here it is only put beside FM.</summary>
    internal sealed partial class MainForm
    {
        private bool _side;
        private string _sidePlace = "right";
        private Size _sideCss = new Size(372, 560);

        /// <summary>"side:on:right:372:560" opens it or changes its size; places: right, left, other (another monitor).</summary>
        private bool SideMessage(string message)
        {
            if (message == null || !message.StartsWith("side:on:", StringComparison.Ordinal)) return false;
            var p = message.Split(':');
            if (p.Length != 5 || !int.TryParse(p[3], NumberStyles.None, CultureInfo.InvariantCulture, out int w) || !int.TryParse(p[4], NumberStyles.None, CultureInfo.InvariantCulture, out int h)) return true;
            string place = p[2] == "left" || p[2] == "other" ? p[2] : "right";
            bool moved = place != _sidePlace;
            _sidePlace = place;
            _sideCss = new Size(Math.Max(48, Math.Min(1400, w)), Math.Max(48, Math.Min(2000, h)));
            if (!_mini) SetMini(true, false, true);
            else if (_side) SidePut(moved);
            return true;
        }

        // It stays above FM and Yagobi's own windows only: when the user goes to another program it steps behind that one, and comes
        // back with FM. One look at the front window every half second, only while the side window is open.
        private System.Windows.Forms.Timer _sideTimer;
        private bool _sideBack;
        private void SideWatch()
        {
            _sideBack = false; _chatSpot = Rectangle.Empty;
            if (_sideTimer == null)
            {
                _sideTimer = new System.Windows.Forms.Timer { Interval = 500 };
                _sideTimer.Tick += (s, e) => SideTick();
                VisibleChanged += (s, e) => SideVisibility();
                Resize += (s, e) => SideVisibility();
                FormClosed += (s, e) => { _sideTimer.Dispose(); _sideTimer = null; };
            }
            SideVisibility();
        }
        private void SideVisibility()
        {
            if (_sideTimer != null) _sideTimer.Enabled = WinRules.WatchSide(_side, Visible, WindowState == FormWindowState.Minimized);
        }
        // side-chat-v1 (PC 12-29: the chat over FM went away while the side window was open). The chat keeps its place and the side window
        // ends above it; its page scrolls. The chat comes and goes with the highlights, so the room is given back only after 20 s without it.
        private Rectangle _chatSpot; private DateTime _chatSeen;
        private void SideChat()
        {
            if ((MouseButtons & MouseButtons.Left) != 0) return;   // being dragged
            var at = OverlayForm.ChatAt; var now = DateTime.UtcNow;
            if (!at.IsEmpty) _chatSeen = now; else if (!_chatSpot.IsEmpty && (now - _chatSeen).TotalSeconds < 20) return;
            if (at == _chatSpot && Bounds == _sideAt) return;
            _chatSpot = at; SidePut(false);
        }
        private Rectangle _sideAt;
        private void SideTick()
        {
            if (_sideTimer == null || !_sideTimer.Enabled) return;
            try { SideChat(); } catch (Exception) { }
            try
            {
                IntPtr front = GetForegroundWindow();
                if (front == IntPtr.Zero) return;
                const uint Keep = 0x0001 | 0x0002 | 0x0010; // no size, no move, no activate
                if (IsFm(front) || IsMine(front)) { if (_sideBack) { _sideBack = false; SetWindowPos(Handle, new IntPtr(-1), 0, 0, 0, 0, Keep); } }
                else if (!_sideBack && _sidePlace != "other" && StealerKind(front) == null && !IsOverlayApp(front)) { _sideBack = true; SetWindowPos(Handle, new IntPtr(-2), 0, 0, 0, 0, Keep); SetWindowPos(Handle, front, 0, 0, 0, 0, Keep); }
            }
            catch (Exception) { }
        }

        /// <summary>dock = put it at its place beside FM; otherwise it stays where the user dragged it and only its size changes.</summary>
        private void SidePut(bool dock)
        {
            float scale = DeviceDpi / 96f;
            double zoom = 1; try { zoom = _web.ZoomFactor; } catch (Exception) { }
            MinimumSize = new Size(40, 40);
            int edgeW = Math.Max(0, Width - ClientSize.Width), edgeH = Math.Max(0, Height - ClientSize.Height);
            var size = new Size((int)Math.Ceiling(_sideCss.Width * scale * zoom) + edgeW, (int)Math.Ceiling(_sideCss.Height * scale * zoom) + edgeH);
            Rectangle fm = Rectangle.Empty, area, other = Rectangle.Empty;
            IntPtr w = FmWindow();
            if (w != IntPtr.Zero && !IsIconic(w) && GetWindowRect(w, out RECT r)) fm = Rectangle.FromLTRB(r.Left, r.Top, r.Right, r.Bottom);
            var screen = !dock ? Screen.FromControl(this) : fm.IsEmpty ? Screen.FromControl(this) : Screen.FromRectangle(fm);
            area = screen.WorkingArea;
            foreach (var s in Screen.AllScreens) if (!s.Equals(screen)) { other = s.WorkingArea; break; }
            var to = SideRules.Place(area, other, fm, _sidePlace, size, dock ? Rectangle.Empty : Bounds);
            to.Height = WinRules.SideHeight(to.Left, to.Top, to.Width, to.Height, _chatSpot.Left, _chatSpot.Top, _chatSpot.Width, _chatSpot.Height, (int)(8 * scale), (int)(200 * scale));
            if (to != Bounds) Bounds = to;
            _sideAt = Bounds;
        }
    }

    /// <summary>Where the side window goes. Numbers only, so it can be tested without a window.</summary>
    internal static class SideRules
    {
        /// <param name="fm">FM's window, empty = not found.</param>
        /// <param name="now">where the window is: its outer edge and top are kept. Empty = put it at its place.</param>
        internal static Rectangle Place(Rectangle area, Rectangle other, Rectangle fm, string place, Size size, Rectangle now)
        {
            bool left = place == "left";
            if (!now.IsEmpty) return Fit(area, new Rectangle(left ? now.Left : now.Right - size.Width, now.Top, size.Width, size.Height));
            if (place == "other" && !other.IsEmpty) return Fit(other, new Rectangle(other.Left + 16, other.Top + 16, size.Width, size.Height));
            if (fm.IsEmpty) fm = area;
            // FM's own top bar (the 진행 button sits in its right corner) stays free.
            int top = Math.Max(area.Top, fm.Top) + (int)(Math.Min(area.Height, fm.Height) * 0.11);
            // Beside a smaller FM window as far as the screen allows, over FM's edge for the rest.
            int x = left ? Math.Max(area.Left, fm.Left - size.Width) : Math.Min(area.Right, fm.Right + size.Width) - size.Width;
            return Fit(area, new Rectangle(x, top, size.Width, size.Height));
        }

        private static Rectangle Fit(Rectangle area, Rectangle r)
        {
            int w = Math.Min(r.Width, area.Width);
            int y = Math.Max(area.Top, Math.Min(r.Top, area.Bottom - Math.Min(r.Height, 120)));
            int h = Math.Min(r.Height, area.Bottom - y);
            return new Rectangle(Math.Max(area.Left, Math.Min(r.Left, area.Right - w)), y, w, h);
        }
    }
}
