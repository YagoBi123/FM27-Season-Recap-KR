using System;
using System.Drawing;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace Yagobi
{
    /// <summary>ways-v1 (jacob 12-07 "넷 다 실제 게임 상황이라도 하고 만들어봐"): three ways of living with FM's 3D clips that
    /// never swap the windows. All of them keep the win-v2 layer up for the whole match and only change 야고비's OWN window:
    ///  - shape ("win:shape:strip:24" · "win:shape:full"): the window is clipped to a strip on its right edge (B 옆 띠, during
    ///    clips) or to a wider column for the whole match (C 항상 나란히). Nothing is moved or resized, so the page does not
    ///    reflow and FM is never touched; clicks outside the strip fall through to FM.
    ///  - pip ("win:pip:x,y,w,h" in device pixels of the page · "win:pip:off"): a small no-activate window over the page's
    ///    "장면 창" box shows Windows' own live preview of FM's window (DWM thumbnail: composed by the desktop, no capture).
    /// Both end with the layer. The page learns what this program can do from yWin's cap field.</summary>
    internal sealed partial class MainForm
    {
        internal const string WinCaps = "shape,pip";
        private int _wShapePct;            // 0 = whole window
        private Size _wShapeSize;
        private PipForm _wPip;
        private Rectangle _wPipRect;       // in the page's device pixels, relative to the web view
        private IntPtr _wPipThumb, _wPipSrc;
        private Rectangle _wPipPlaced;
        private Size _wPipSrcSize;

        [StructLayout(LayoutKind.Sequential)] private struct DWMTP { public int dwFlags; public RECT rcDestination; public RECT rcSource; public byte opacity; [MarshalAs(UnmanagedType.Bool)] public bool fVisible; [MarshalAs(UnmanagedType.Bool)] public bool fSourceClientAreaOnly; }
        [DllImport("dwmapi.dll")] private static extern int DwmRegisterThumbnail(IntPtr dest, IntPtr src, out IntPtr thumb);
        [DllImport("dwmapi.dll")] private static extern int DwmUnregisterThumbnail(IntPtr thumb);
        [DllImport("dwmapi.dll")] private static extern int DwmUpdateThumbnailProperties(IntPtr thumb, ref DWMTP props);
        [DllImport("user32.dll")] private static extern bool GetClientRect(IntPtr w, out RECT r);

        /// <summary>A plain window that never takes the activation; DWM draws FM's live picture into it.</summary>
        private sealed class PipForm : Form
        {
            internal Action Clicked;
            internal PipForm() { FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; BackColor = Color.Black; TopMost = true; }
            protected override bool ShowWithoutActivation => true;
            protected override CreateParams CreateParams { get { var cp = base.CreateParams; cp.ExStyle |= 0x08000000 | 0x00000080; return cp; } } // WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW
            protected override void WndProc(ref Message m)
            {
                if (m.Msg == 0x0021) { m.Result = new IntPtr(3); return; }   // WM_MOUSEACTIVATE → MA_NOACTIVATE
                if (m.Msg == 0x0202) { try { Clicked?.Invoke(); } catch (Exception) { } } // WM_LBUTTONUP
                base.WndProc(ref m);
            }
        }

        private void WinShape(int pct)
        {
            try
            {
                if (pct <= 0 || pct >= 100 || !Layered || _mini) { if (_wShapePct != 0 || Region != null) { Region = null; _wShapePct = 0; YLog.Write("전환: 야고비 모양을 원래대로"); } return; }
                if (pct < 12) pct = 12;
                var sz = Size;
                if (pct == _wShapePct && sz == _wShapeSize) return;
                int w = Math.Max(120, sz.Width * pct / 100);
                Region = new Region(new Rectangle(sz.Width - w, 0, w, sz.Height));
                if (pct != _wShapePct) YLog.Write("전환: 야고비를 오른쪽 띠로 (" + pct + "% · 창은 그대로, 모양만)");
                _wShapePct = pct; _wShapeSize = sz;
            }
            catch (Exception e) { YLog.Write("[알림] 야고비 모양 바꾸기 실패: " + e.Message); }
        }

        private void PipTell(string what) { try { if (_web != null && _web.CoreWebView2 != null) _web.CoreWebView2.ExecuteScriptAsync("window.yPip&&yPip('" + what + "')"); } catch (Exception) { } }

        private void PipOff(bool quiet = false)
        {
            try
            {
                if (_wPipThumb != IntPtr.Zero) { DwmUnregisterThumbnail(_wPipThumb); _wPipThumb = IntPtr.Zero; }
                _wPipSrc = IntPtr.Zero; _wPipRect = Rectangle.Empty; _wPipPlaced = Rectangle.Empty;
                if (_wPip != null && _wPip.Visible) { _wPip.Hide(); if (!quiet) YLog.Write("전환: 장면 창 닫음"); }
            }
            catch (Exception) { }
        }

        private void PipOn(Rectangle r)
        {
            try
            {
                if (!Layered || _mini || r.Width < 80 || r.Height < 45) { PipOff(); return; }
                IntPtr fm = FmWindow();
                if (fm == IntPtr.Zero || IsIconic(fm) || IsHungAppWindow(fm)) { PipOff(); PipTell("fail"); return; }
                if (_wPip == null) { _wPip = new PipForm(); _wPip.Clicked = () => PipTell("click"); }
                bool first = !_wPip.Visible;
                _wPipRect = r;
                if (_wPipThumb == IntPtr.Zero || _wPipSrc != fm)
                {
                    if (_wPipThumb != IntPtr.Zero) { DwmUnregisterThumbnail(_wPipThumb); _wPipThumb = IntPtr.Zero; }
                    var h = _wPip.Handle;
                    int hr = DwmRegisterThumbnail(h, fm, out _wPipThumb);
                    if (hr != 0 || _wPipThumb == IntPtr.Zero) { YLog.Write("전환: 장면 창을 못 만듦 (FM 화면 미리보기 실패 0x" + hr.ToString("X", CultureInfo.InvariantCulture) + ")"); PipOff(true); PipTell("fail"); return; }
                    _wPipSrc = fm; _wPipSrcSize = Size.Empty;
                }
                PipPlace();
                if (first) { ShowWindow(_wPip.Handle, 4); YLog.Write("전환: 장면 창 엶 (FM 화면을 야고비 안에 · " + r.Width + "×" + r.Height + ")"); } // SW_SHOWNOACTIVATE
            }
            catch (Exception e) { YLog.Write("[알림] 장면 창 실패: " + e.Message); PipOff(true); PipTell("fail"); }
        }

        /// <summary>Keeps the preview over the page's box (the user may drag 야고비) and FM's picture in its own proportions.</summary>
        private void PipPlace()
        {
            if (_wPip == null || _wPipThumb == IntPtr.Zero || _wPipRect.IsEmpty) return;
            if (!IsWindow(_wPipSrc) || IsIconic(_wPipSrc)) { PipOff(); PipTell("fail"); return; }
            var at = new Rectangle(_web.PointToScreen(_wPipRect.Location), _wPipRect.Size);
            Size src = Size.Empty;
            if (GetClientRect(_wPipSrc, out RECT c)) src = new Size(c.Right - c.Left, c.Bottom - c.Top);
            if (at == _wPipPlaced && src == _wPipSrcSize) return;
            _wPipPlaced = at; _wPipSrcSize = src;
            SetWindowPos(_wPip.Handle, new IntPtr(-1), at.X, at.Y, at.Width, at.Height, 0x0010); // topmost, SWP_NOACTIVATE
            int dw = at.Width, dh = at.Height, x = 0, y = 0;
            if (src.Width > 0 && src.Height > 0)
            {
                if ((long)at.Width * src.Height > (long)at.Height * src.Width) { dw = at.Height * src.Width / src.Height; x = (at.Width - dw) / 2; }
                else { dh = at.Width * src.Height / src.Width; y = (at.Height - dh) / 2; }
            }
            var p = new DWMTP { dwFlags = 0x1 | 0x4 | 0x8 | 0x10, rcDestination = new RECT { Left = x, Top = y, Right = x + dw, Bottom = y + dh }, opacity = 255, fVisible = true, fSourceClientAreaOnly = true };
            DwmUpdateThumbnailProperties(_wPipThumb, ref p);
        }

        /// <summary>Every 200 ms while the layer is up (WinTick): the strip follows a resized window, the preview a moved one.</summary>
        private void WaysTick()
        {
            if (_wShapePct != 0 && Size != _wShapeSize) WinShape(_wShapePct);
            if (_wPipThumb != IntPtr.Zero) { if (!Visible || WindowState == FormWindowState.Minimized) PipOff(); else PipPlace(); }
        }

        /// <summary>The layer ended (any reason): 야고비 is a whole, ordinary window again.</summary>
        private void WaysEnd()
        {
            if (_wShapePct != 0 || Region != null) { try { Region = null; } catch (Exception) { } _wShapePct = 0; }
            PipOff();
        }

        /// <summary>way-hand-v1 (PC 12-07): a clip starts in 장면 창 / 옆 띠 while a click had made 야고비 the active window.
        /// FM gets the keyboard back for the clip (the same hand-over as 창 바꾸기), 야고비 stays up as the layer.</summary>
        private void WaysHandFm()
        {
            try
            {
                if (!Layered || _wWhy == WinRules.Why.Run || _kbdWant || GetForegroundWindow() != Handle) return;
                IntPtr fm = FmWindow();
                if (fm == IntPtr.Zero || IsIconic(fm) || IsHungAppWindow(fm)) return;
                _wHandAt = DateTime.UtcNow;
                YLog.Write("전환: 장면이 시작돼 FM에게 키보드를 넘김 (야고비는 얹힌 채)");
                ForceFront(fm, "장면", ok => WinTell("", ok));
            }
            catch (Exception) { }
        }

        /// <summary>"win:shape:…" and "win:pip:…". True when it was one of them.</summary>
        private bool WaysMessage(string[] p)
        {
            string verb = p.Length > 1 ? p[1] : "";
            if (verb == "shape")
            {
                int pct = 0;
                if (p.Length > 3 && p[2] == "strip") int.TryParse(p[3], NumberStyles.Integer, CultureInfo.InvariantCulture, out pct);
                WinShape(pct);
                if (pct > 0) WaysHandFm();
                return true;
            }
            if (verb == "pip")
            {
                string a = p.Length > 2 ? p[2] : "off";
                if (a == "off") { PipOff(); return true; }
                var n = a.Split(',');
                if (n.Length == 4 && int.TryParse(n[0], out int x) && int.TryParse(n[1], out int y) && int.TryParse(n[2], out int w) && int.TryParse(n[3], out int h)) { PipOn(new Rectangle(x, y, w, h)); WaysHandFm(); }
                return true;
            }
            return false;
        }
    }
}
