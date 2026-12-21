using System;
using System.Collections.Generic;
using System.Drawing;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace Yagobi
{
    // The main WebView owns storage and career selection. This UI-thread cache only
    // describes locked windows. It never creates an overlay or writes the old settings.
    internal sealed partial class MainForm
    {
        private string _addonKey;
        private Rectangle _addonArea;
        private bool _addonEditing;
        private DateTime _addonReopenUntil;
        private Dictionary<string, Dictionary<string, OverlayForm.Placement>> _addonScreens;
        internal bool AddonActive => _addonKey != null && (_addonEditing || (_addonScreens != null && _addonScreens.Count > 0));
        internal float AddonScale { get; private set; }

        // Do not use IsLocal here: it also allows the waiting page and data URLs.
        private bool AddonSource(string source)
        {
            return string.Equals(source, MainAddress, StringComparison.Ordinal) ||
                   (source != null && source.StartsWith(MainAddress + "#", StringComparison.Ordinal));
        }

        private bool AddonDashboard()
        {
            return !Disposing && !IsDisposed && _web?.CoreWebView2 != null && AddonSource(_web.CoreWebView2.Source);
        }

        internal OverlayForm.Placement AddonFor(string id)
        {
            if (_addonKey != null && _addonScreens != null &&
                _addonScreens.TryGetValue(_addonKey, out var active) && active.TryGetValue(id, out var slot))
                return slot;
            return null;
        }

        private bool OpenLockedLayout(string id)
        {
            if (!AddonActive || _addonScreens == null || !_addonScreens.TryGetValue(_addonKey, out var active) ||
                (id == null ? active.Count == 0 : !active.ContainsKey(id))) return false;
            try
            {
                if (_mini)
                {
                    // The lean mini document has no layout editor. Reopen once the main
                    // page has selected the career and requested its first snapshot.
                    _addonReopenUntil = DateTime.UtcNow.AddSeconds(10);
                    SetMini(false, false);
                    BringToFront2();
                    return true;
                }
                if (AddonDashboard())
                {
                    BringToFront2();
                    _web.CoreWebView2.ExecuteScriptAsync("window.__addonEdit&&window.__addonEdit()");
                }
            }
            catch (Exception) { }
            return true;
        }

        private OverlayForm[] AddonForms() => new[] { _overlay, _caption, _goal, _note, _pp, _ck, _fj };

        private void RefreshAddon()
        {
            foreach (var f in AddonForms())
                if (OvOpen(f)) try { f.SyncAddon(this, true); } catch (Exception) { YLog.Write("창 배치 반영 실패"); }
        }

        private void AddonMessage(string message)
        {
            if (!AddonDashboard()) return;
            if (message == "addon:clear")
            {
                _addonEditing = false;
                _addonScreens = null;
                _addonKey = null;
                RefreshAddon();
                return;
            }
            if (message == "addon:idle")
            {
                _addonEditing = false;
                if (!AddonActive) _addonKey = null;
                return;
            }
            if (message == "addon:probe" || message == "addon:edit")
            {
                if (message == "addon:edit") _addonEditing = true;
                ReadAddonScreen(true);
                if (_addonReopenUntil != default(DateTime) && !_mini)
                {
                    bool reopen = DateTime.UtcNow < _addonReopenUntil && !_addonEditing;
                    _addonReopenUntil = default(DateTime);
                    if (reopen) _web.CoreWebView2.ExecuteScriptAsync("window.__addonEdit&&window.__addonEdit()");
                }
                return;
            }
            bool cache = message.StartsWith("addon:cache:", StringComparison.Ordinal);
            const string prefix = "addon:layout:";
            if (!cache && !message.StartsWith(prefix, StringComparison.Ordinal)) return;
            string[] parts = message.Substring(cache ? "addon:cache:".Length : prefix.Length).Split('|');
            if (parts.Length > 9 || !System.Text.RegularExpressions.Regex.IsMatch(parts[0], @"\A[1-9][0-9]{2,4}x[1-9][0-9]{2,4}@[1-9][0-9]{1,3}\z")) return;
            var next = new Dictionary<string, OverlayForm.Placement>(StringComparer.Ordinal);
            for (int i = 1; i < parts.Length; ++i)
            {
                string[] v = parts[i].Split(',');
                var slot = OverlayForm.Placement.Parse(v);
                if (slot == null || next.ContainsKey(v[0])) return; // reject the entire transaction
                next.Add(v[0], slot);
            }
            if (!cache)
            {
                // The monitor can change between the editor's snapshot and pressing Save.
                ReadAddonScreen(false);
                if (_addonKey != parts[0]) return;
            }
            if (_addonScreens == null)
                _addonScreens = new Dictionary<string, Dictionary<string, OverlayForm.Placement>>(StringComparer.Ordinal);
            if (next.Count == 0) _addonScreens.Remove(parts[0]);
            else
            {
                if (_addonScreens.Count >= 64 && !_addonScreens.ContainsKey(parts[0]))
                {
                    if (cache) return;
                    string drop = null;
                    foreach (var key in _addonScreens.Keys) { if (key != _addonKey) { drop = key; break; } }
                    if (drop != null) _addonScreens.Remove(drop);
                }
                _addonScreens[parts[0]] = next;
            }
            if (!cache) RefreshAddon();
        }

        // Piggyback on the existing one-second UI tick. No new timer, display polling
        // or WebView traffic before activation or with the editor and overlays closed.
        internal void AddonWatch(bool opening = false)
        {
            try
            {
                if (!AddonActive) return;
                if (!opening && !_addonEditing && !OverlaysOpen()) return;
                ReadAddonScreen(false);
            }
            catch (Exception) { }
        }

        private void ReadAddonScreen(bool force)
        {
            var area = OverlayForm.ScreenInfo(out string key, out float scale, DeviceDpi);
            bool changed = key != _addonKey || area != _addonArea || Math.Abs(AddonScale - scale) > 0.001;
            if (!changed && !force) return;
            _addonArea = area;
            _addonKey = key;
            AddonScale = scale;
            if (changed) RefreshAddon();
            if (!AddonDashboard()) return; // mini uses the cache without instantiating a dashboard
            var windows = new List<string>();
            foreach (var f in AddonForms())
            {
                if (!OvOpen(f)) continue;
                string entry = f.AddonSnapshot(area, scale);
                if (entry != null) windows.Add(entry);
            }
            // The key, names and all numbers below originate in trusted geometry. No
            // input strings, placement data or identifiers are interpolated from IPC.
            string body = FormattableString.Invariant($"{{key:'{key}',w:{area.Width},h:{area.Height},scale:{scale:0.####},windows:{{") +
                          string.Join(",", windows) + "}}";
            _web.CoreWebView2.ExecuteScriptAsync("window.__addonScreen&&window.__addonScreen(" + body + ")");
        }
    }

    internal sealed partial class OverlayForm
    {
        internal sealed class Placement
        {
            internal readonly double X, Y, Zoom;
            private Placement(double x, double y, double zoom) { X = x; Y = y; Zoom = zoom; }

            private static bool Read(string field, double min, double max, out double value)
            {
                return double.TryParse(field, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out value) &&
                       value >= min && value <= max;
            }

            internal static Placement Parse(string[] v)
            {
                if (v.Length != 4) return null;
                switch (v[0])
                {
                    case "chat": case "cap": case "goal": case "note":
                    case "pp": case "ck": case "fj": case "rep": break;
                    default: return null;
                }
                if (!Read(v[1], 0, 1, out double x) || !Read(v[2], 0, 1, out double y) ||
                    !Read(v[3], 0.6, 2.0, out double zoom)) return null;
                return new Placement(x, y, zoom);
            }
        }

        [DllImport("user32.dll")] private static extern IntPtr MonitorFromPoint(Point point, uint flags);
        [DllImport("shcore.dll")] private static extern int GetDpiForMonitor(IntPtr monitor, int type, out uint x, out uint y);

        internal static Rectangle ScreenInfo(out string key, out float scale, int fallbackDpi)
        {
            var bounds = GameScreen().Bounds;
            int dpi = fallbackDpi;
            try
            {
                var center = new Point(bounds.Left + bounds.Width / 2, bounds.Top + bounds.Height / 2);
                var monitor = MonitorFromPoint(center, 2);
                if (GetDpiForMonitor(monitor, 0, out uint dx, out uint dy) == 0 && dx >= 48 && dx <= 960)
                    dpi = (int)dx;
            }
            catch (Exception) { } // older Windows without Shcore: fall back to the dashboard DPI
            scale = dpi / 96f;
            key = FormattableString.Invariant($"{bounds.Width}x{bounds.Height}@{Math.Round(dpi * 100.0 / 96)}");
            return GameArea(); // separate physical monitor key from the safe placement area
        }

        private Placement _addon;
        private float _addonScale;
        private double _addonOldZoom;
        private Size _addonCss;
        private string AddonId => _url != null && _url.Contains("&rep=1") ? "rep" : Kind;

        private Size AddonSize(Rectangle area, float scale, double zoom, bool forPlacement = false)
        {
            int cap = _capWin ? 700 : Math.Max(300, Math.Min(760, (int)(area.Height * 0.75 / scale)));
            int w = Math.Max(120, Math.Min(900, _addonCss.Width));
            int cssHeight = forPlacement ? Math.Max(_noteHeight, _addonCss.Height) : _addonCss.Height;
            int h = Math.Max(24, Math.Min((int)(cap / zoom), cssHeight));
            return new Size(Math.Min(area.Width, (int)(w * scale * zoom)),
                            Math.Min(area.Height, (int)(h * scale * zoom)));
        }

        private Rectangle AddonBounds(Rectangle area)
        {
            int w = Math.Min(area.Width, _size.Width), h = Math.Min(area.Height, _size.Height);
            int shownHeight = h;
            if (_noteHeight > 0) h = Math.Max(h, AddonSize(area, _addonScale, _zoom, true).Height);
            int left = area.Left + (int)Math.Round(_addon.X * (area.Width - w));
            int top = area.Top + (int)Math.Round(_addon.Y * (area.Height - h));
            return new Rectangle(left, top, w, shownHeight);
        }

        // Keep JS-only size decisions (e.g. compact scorer artwork) in sync.
        // __ovZoomed is intentionally not called: it writes the legacy zoom key.
        private void PushAddonView()
        {
            try
            {
                var core = _web.CoreWebView2;
                if (core == null || !string.Equals(core.Source, _url, StringComparison.Ordinal)) return;
                float scale = _addon == null ? DeviceDpi / 96f : _addonScale;
                int cap = Math.Max(300, Math.Min(760, (int)(GameArea().Height * 0.75 / scale)));
                core.ExecuteScriptAsync(FormattableString.Invariant($"window.__ovZ={_zoom:0.####};window.__ovMax={cap};"));
            }
            catch (Exception) { }
        }

        internal void SyncAddon(MainForm owner, bool redraw)
        {
            var slot = owner.AddonFor(AddonId);
            if (_addon == null && slot == null) return;
            bool changed = _addon != slot || _addonScale != owner.AddonScale;
            if (changed)
            {
                if (_addon == null) _addonOldZoom = _zoom;
                _addon = slot;
                _addonScale = owner.AddonScale;
                if (_moving) CancelMove(null);
                _drag = _rsz = _rszFlushR = false;
                _reR = _reB = _rszMode = 0;
                if (_rszHot) { _rszHot = false; _rszHotMode = 0; CornerHint(false); }
                if (_hideHeld) { _hideHeld = false; MarkHidden(); ApplyOpacity(); GoalPark(); }
                double z = slot?.Zoom ?? _addonOldZoom;
                if (Math.Abs(z - _zoom) > 0.00001)
                {
                    _zoom = z;
                    _web.ZoomFactor = z; // visual scale as well as native bounds
                }
            }
            if (changed || redraw) PushAddonView();
            if (redraw && _shown)
            {
                _size = AddonSize(GameArea(), slot == null ? DeviceDpi / 96f : _addonScale, _zoom);
                Place();
                Round();
            }
        }

        private static double Fraction(int delta, int room)
        {
            return room <= 0 ? 0 : Math.Max(0, Math.Min(1, delta / (double)room));
        }

        internal string AddonSnapshot(Rectangle area, float scale)
        {
            if (_addonCss.IsEmpty) return null; // unmeasured ghosts use the editor's examples
            double oldZoom = _addon == null ? _zoom : _addonOldZoom;
            // The editor maps a fraction of the remaining space. Use the same
            // footprint as AddonBounds so the saved anchor survives a fold.
            Size dim = AddonSize(area, scale, oldZoom, true);
            Rectangle before = LegacyBounds(area, dim, scale * (float)oldZoom);
            double bx = Fraction(before.Left - area.Left, area.Width - before.Width);
            double by = Fraction(before.Top - area.Top, area.Height - before.Height);
            double x = _addon?.X ?? bx, y = _addon?.Y ?? by;
            int w = (int)Math.Round(dim.Width / oldZoom), h = (int)Math.Round(dim.Height / oldZoom);
            bool active = _shown && !_muted && !_userHidden;
            return FormattableString.Invariant($"{AddonId}:{{x:{x:0.######},y:{y:0.######},w:{w},h:{h},zoom:{_zoom:0.####},baseX:{bx:0.######},baseY:{by:0.######},baseZoom:{oldZoom:0.####},visible:") +
                   (active ? "true}" : "false}");
        }
    }
}
