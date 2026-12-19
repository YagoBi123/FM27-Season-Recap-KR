using System;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace Yagobi
{
    /// <summary>mem-low-v1 (6.1): when the 야고비 window has been minimized or hidden in the tray for 30 s (as it is during
    /// most matches), its page asks WebView2 to keep less memory (MemoryUsageTargetLevel.Low). Unlike TrySuspendAsync this
    /// never stops the page's scripts, so records, Y코인 and the overlays keep working; back to Normal as soon as the window
    /// shows again. One check every 5 s on the UI thread (a few field reads). Turn off: %LOCALAPPDATA%\Yagobi\mem-low.txt = 0.</summary>
    internal sealed partial class MainForm
    {
        private System.Windows.Forms.Timer _memTimer;
        private DateTime _memHiddenAt = DateTime.MinValue;
        private bool _memLow, _memOff;

        private void MemSaverStart()
        {
            try
            {
                string flag = System.IO.Path.Combine(Settings.Folder, "mem-low.txt");
                _memOff = System.IO.File.Exists(flag) && System.IO.File.ReadAllText(flag).Trim() == "0";
            }
            catch (Exception) { }
            if (StallLab.Has("nomem")) _memOff = true;   // stall-ab-v1
            if (_memOff || _memTimer != null) return;
            _memTimer = new System.Windows.Forms.Timer { Interval = 5000 };
            _memTimer.Tick += (s, e) => MemTick();
            _memTimer.Start();
        }

        private static bool OvOpen(Form f) => f != null && !f.IsDisposed && !f.Disposing;
        private bool OverlaysOpen() => OvOpen(_overlay) || OvOpen(_note) || OvOpen(_pp) || OvOpen(_caption)
            || OvOpen(_ck) || OvOpen(_goal) || OvOpen(_fj);

        // mem-share-v1b (Fable c65 S-1): an overlay opened while Low is set goes back to Normal before its first paint,
        // not up to 5 s later on the tick (order 'minimized first, overlays later' as at 00:19 → 00:21).
        private OverlayForm OvNew(string url)
        {
            try
            {
                var core = _web?.CoreWebView2;
                if (_memLow && _ovShare && core != null)
                {
                    _memLow = false; _memHiddenAt = DateTime.MinValue;
                    core.MemoryUsageTargetLevel = CoreWebView2MemoryUsageTargetLevel.Normal;
                    YLog.Write("[메모리] 오버레이가 열려 보통으로");
                }
            }
            catch (Exception e) { YLog.Write("[메모리] " + e.Message); }
            // Bind once per new overlay. Reused/parked windows keep the same MainForm target.
            var form = new OverlayForm(url);
            form.DeskSettingsWanted += DeskSettings;
            return form;
        }

        private void MemTick()
        {
            try
            {
                var core = _web?.CoreWebView2;
                if (core == null || IsDisposed) return;
                bool hidden = !Visible || WindowState == System.Windows.Forms.FormWindowState.Minimized;
                // mem-share-v1 (jacob 12-18 02:19 KST, Leyton match: no overlay at all until Yagobi restart). With ovmem
                // the overlays share the dashboard's renderer (process-per-site); a Low target set before kick-off left the
                // overlay windows unpainted although their pages said 'show'. Keep Normal while any overlay window is open.
                if (hidden && _ovShare && OverlaysOpen()) hidden = false;
                if (!hidden) { _memHiddenAt = DateTime.MinValue; if (_memLow) { _memLow = false; core.MemoryUsageTargetLevel = CoreWebView2MemoryUsageTargetLevel.Normal; YLog.Write("[메모리] 창이 보여서 보통으로"); } return; }
                if (_memHiddenAt == DateTime.MinValue) { _memHiddenAt = DateTime.UtcNow; return; }
                if (!_memLow && DateTime.UtcNow - _memHiddenAt >= TimeSpan.FromSeconds(30))
                {
                    _memLow = true;
                    core.MemoryUsageTargetLevel = CoreWebView2MemoryUsageTargetLevel.Low;
                    YLog.Write("[메모리] 창이 30초 내려가 있어 적게 쓰기로");
                }
            }
            catch (Exception e) { YLog.Write("[메모리] " + e.Message); try { _memTimer?.Stop(); } catch (Exception) { } }
        }
    }
}
