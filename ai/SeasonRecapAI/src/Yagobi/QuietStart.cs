using System;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace Yagobi
{
    /// <summary>
    /// quiet-start-v1 (PC 12-27: after an update with FM on, the window jumped in front of the match although it had been in the tray).
    /// The setup program closes and opens Yagobi again; the window comes back the way it was (tray, minimised, behind the other window),
    /// and only one the person was looking at comes to the front.
    ///   window-state.txt   what the window is now (hidden / min / shown), written when it changes; the setup program reads it before it closes us
    ///   reopen.txt   "UTC ticks|state", written by the setup program just before it opens us
    /// </summary>
    internal sealed partial class MainForm
    {
        private static readonly string WindowNote = Path.Combine(Settings.Folder, "window-state.txt"), ReopenNote = Path.Combine(Settings.Folder, "reopen.txt");
        private readonly string _quiet = TakeReopen();   // null = an ordinary start, in front
        private bool _quietMax;
        private string _windowNoted;

        protected override bool ShowWithoutActivation => _quiet != null;

        private static string TakeReopen()
        {
            try
            {
                if (!File.Exists(ReopenNote)) return null;
                var p = File.ReadAllText(ReopenNote).Trim().Split('|');
                File.Delete(ReopenNote);
                if (p.Length < 2 || !long.TryParse(p[0], NumberStyles.None, CultureInfo.InvariantCulture, out long at)) return null;
                double age = (DateTime.UtcNow.Ticks - at) / 1e7;
                return age < -5 || age > 60 || p[1] == "front" ? null : p[1];
            }
            catch (Exception) { return null; }
        }

        /// <summary>From the constructor, once the place is known. A maximised window takes the focus when Windows shows it, so that waits.</summary>
        private void QuietPlace(bool maximized)
        {
            VisibleChanged += (s, e) => NoteWindow();
            Resize += (s, e) => NoteWindow();
            if (_quiet == null) { if (maximized) WindowState = FormWindowState.Maximized; return; }
            _quietMax = maximized;
            Opacity = 0;
            Shown += (s, e) => QuietShown();
        }

        private void QuietShown()
        {
            try
            {
                var front = GetForegroundWindow();
                bool other = front != IntPtr.Zero && front != Handle;
                if (_quiet == "hidden" && _tray != null)
                {
                    Hide();
                    if (_quietMax) WindowState = FormWindowState.Maximized;   // kept until it is opened from the tray
                }
                else if (_quiet == "min" || _quiet == "hidden" || _quietMax && other && Screen.FromHandle(front).DeviceName == Screen.FromRectangle(Bounds).DeviceName)
                {
                    // Maximised on the monitor of the window in front: it was behind that one. The taskbar button brings it back at full size.
                    var place = new WINDOWPLACEMENT { length = Marshal.SizeOf(typeof(WINDOWPLACEMENT)) };
                    if (GetWindowPlacement(Handle, ref place)) { place.showCmd = 7 /* SW_SHOWMINNOACTIVE */; place.flags = _quietMax ? 2 /* WPF_RESTORETOMAXIMIZED */ : 0; SetWindowPlacement(Handle, ref place); }
                }
                else
                {
                    if (_quietMax) { WindowState = FormWindowState.Maximized; if (other) SetForegroundWindow(front); }
                    if (other) SetWindowPos(Handle, front, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010);   // just behind it
                }
                YLog.Write("[창] 업데이트 뒤 조용히 열림 (" + _quiet + (_quietMax ? " · 최대화" : "") + ")");
            }
            catch (Exception e) { YLog.Write("[알림] 조용히 열기 실패: " + e.Message); }
            finally { Opacity = 1; NoteWindow(); }
        }

        private void NoteWindow()
        {
            try
            {
                if (_quit || Disposing || IsDisposed || Opacity == 0) return;
                string now = !Visible ? "hidden" : WindowState == FormWindowState.Minimized ? "min" : "shown";
                if (now == _windowNoted) return;
                _windowNoted = now;
                Directory.CreateDirectory(Settings.Folder);
                File.WriteAllText(WindowNote, now);
            }
            catch (Exception) { }
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct WINDOWPLACEMENT { public int length, flags, showCmd; public Point min, max; public RECT normal; }
        [DllImport("user32.dll")] private static extern bool GetWindowPlacement(IntPtr window, ref WINDOWPLACEMENT place);
        [DllImport("user32.dll")] private static extern bool SetWindowPlacement(IntPtr window, ref WINDOWPLACEMENT place);
    }
}
