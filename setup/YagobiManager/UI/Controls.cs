using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.Windows.Forms;
using YagobiManager.Engine;

namespace YagobiManager.UI
{
    /// <summary>The colours of 야고비's own screens (fm-design tokens), dark.</summary>
    internal static class Theme
    {
        public static readonly Color Bg = Color.FromArgb(0x0c, 0x0e, 0x11);
        public static readonly Color Surface = Color.FromArgb(0x12, 0x15, 0x1a);
        public static readonly Color Surface2 = Color.FromArgb(0x18, 0x1c, 0x22);
        public static readonly Color Surface3 = Color.FromArgb(0x1f, 0x24, 0x2b);
        public static readonly Color Border = Color.FromArgb(0x22, 0x28, 0x31);
        public static readonly Color Border2 = Color.FromArgb(0x2e, 0x35, 0x40);
        public static readonly Color Text = Color.FromArgb(0xe7, 0xea, 0xee);
        public static readonly Color Text2 = Color.FromArgb(0xa1, 0xa9, 0xb3);
        public static readonly Color Text3 = Color.FromArgb(0x6c, 0x74, 0x7e);
        public static readonly Color Accent = Color.FromArgb(0x34, 0xc3, 0x8f);
        public static readonly Color AccentDark = Color.FromArgb(0x06, 0x12, 0x0d);
        public static readonly Color Warn = Color.FromArgb(0xd9, 0xa4, 0x41);
        public static readonly Color Bad = Color.FromArgb(0xe5, 0x53, 0x4b);
        public static readonly Color Info = Color.FromArgb(0x5b, 0x9b, 0xd5);

        public static Color Soft(Color c, int alpha = 32) { return Mix(Bg, c, alpha / 255f); }
        public static Color SoftOn(Color under, Color c, int alpha) { return Mix(under, c, alpha / 255f); }

        public static Color Mix(Color a, Color b, float t)
        {
            return Color.FromArgb((int)(a.R + (b.R - a.R) * t), (int)(a.G + (b.G - a.G) * t), (int)(a.B + (b.B - a.B) * t));
        }

        private static readonly Dictionary<string, Font> Fonts = new Dictionary<string, Font>();
        private static string _family;

        private static string Family
        {
            get
            {
                if (_family != null) return _family;
                using (var installed = new InstalledFontCollection())
                {
                    foreach (var want in new[] { "Pretendard", "Pretendard Variable", "맑은 고딕", "Malgun Gothic", "Segoe UI" })
                        foreach (var f in installed.Families)
                            if (string.Equals(f.Name, want, StringComparison.OrdinalIgnoreCase)) return _family = f.Name;
                }
                return _family = SystemFonts.MessageBoxFont.FontFamily.Name;
            }
        }

        /// <summary>A font in points (Windows scales points with the screen's DPI by itself).</summary>
        public static Font F(float pt, bool bold = false)
        {
            string key = pt + (bold ? "b" : "");
            Font f;
            if (!Fonts.TryGetValue(key, out f)) Fonts[key] = f = new Font(Family, pt, bold ? FontStyle.Bold : FontStyle.Regular, GraphicsUnit.Point);
            return f;
        }

        public static Font Mono(float pt)
        {
            string key = "mono" + pt;
            Font f;
            if (!Fonts.TryGetValue(key, out f)) Fonts[key] = f = new Font("Consolas", pt, FontStyle.Regular, GraphicsUnit.Point);
            return f;
        }

        public static GraphicsPath Round(RectangleF r, float radius)
        {
            var p = new GraphicsPath();
            float d = Math.Max(1, Math.Min(radius * 2, Math.Min(r.Width, r.Height)));
            p.AddArc(r.X, r.Y, d, d, 180, 90);
            p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
            p.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            p.CloseFigure();
            return p;
        }

        public static void Smooth(Graphics g)
        {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
        }
    }

    /// <summary>A rounded box with a fill and a border; children get its fill as background.</summary>
    internal class Card : Panel
    {
        public Color Fill = Theme.Surface;
        public Color Edge = Theme.Border;
        public float Radius = 8;
        public float EdgeWidth = 1;

        public Card()
        {
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint | ControlStyles.ResizeRedraw, true);
            BackColor = Theme.Bg;
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Theme.Smooth(e.Graphics);
            float s = DeviceDpi / 96f;
            var r = new RectangleF(EdgeWidth / 2, EdgeWidth / 2, Width - 1 - EdgeWidth, Height - 1 - EdgeWidth);
            using (var path = Theme.Round(r, Radius * s))
            using (var b = new SolidBrush(Fill))
            using (var p = new Pen(Edge, EdgeWidth * s))
            {
                e.Graphics.FillPath(b, path);
                e.Graphics.DrawPath(p, path);
            }
        }

        protected override void OnControlAdded(ControlEventArgs e)
        {
            base.OnControlAdded(e);
            if (!(e.Control is Card) && !(e.Control is Btn) && !(e.Control is TextBox)) e.Control.BackColor = Fill;
        }
    }

    internal enum BtnKind { Primary, Secondary, Danger, Link, Tile }

    /// <summary>A flat rounded button drawn in 야고비's colours.</summary>
    internal class Btn : Control
    {
        public BtnKind Kind = BtnKind.Secondary;
        public string Sub;            // second line (tiles)
        public bool Selected;
        private bool _hover, _down;

        public Btn()
        {
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint | ControlStyles.ResizeRedraw | ControlStyles.SupportsTransparentBackColor, true);
            Cursor = Cursors.Hand;
            Font = Theme.F(9.5f, true);
            TabStop = true;
        }

        protected override void OnMouseEnter(EventArgs e) { _hover = true; Invalidate(); base.OnMouseEnter(e); }
        protected override void OnMouseLeave(EventArgs e) { _hover = false; _down = false; Invalidate(); base.OnMouseLeave(e); }
        protected override void OnMouseDown(MouseEventArgs e) { _down = true; Invalidate(); base.OnMouseDown(e); }
        protected override void OnMouseUp(MouseEventArgs e) { _down = false; Invalidate(); base.OnMouseUp(e); }
        protected override void OnEnabledChanged(EventArgs e) { Cursor = Enabled ? Cursors.Hand : Cursors.Default; Invalidate(); base.OnEnabledChanged(e); }
        protected override void OnTextChanged(EventArgs e) { Invalidate(); base.OnTextChanged(e); }

        protected override void OnKeyDown(KeyEventArgs e)
        {
            if (e.KeyCode == Keys.Enter || e.KeyCode == Keys.Space) OnClick(EventArgs.Empty);
            base.OnKeyDown(e);
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            Theme.Smooth(g);
            float s = DeviceDpi / 96f;
            Color under = Parent is Card c ? c.Fill : Parent != null ? Parent.BackColor : Theme.Bg;
            g.Clear(under);
            Color fill, edge, text;
            switch (Kind)
            {
                case BtnKind.Primary: fill = Theme.Accent; edge = Theme.Accent; text = Theme.AccentDark; break;
                case BtnKind.Danger: fill = Theme.SoftOn(under, Theme.Bad, 40); edge = Theme.SoftOn(under, Theme.Bad, 120); text = Theme.Bad; break;
                case BtnKind.Link: fill = under; edge = under; text = Theme.Info; break;
                case BtnKind.Tile: fill = Selected ? Theme.SoftOn(under, Theme.Accent, 26) : Theme.Surface; edge = Selected ? Theme.Accent : Theme.Border; text = Theme.Text; break;
                default: fill = Theme.Surface2; edge = Theme.Border2; text = Theme.Text; break;
            }
            if (!Enabled) { fill = Theme.Mix(under, fill, 0.45f); edge = Theme.Mix(under, edge, 0.45f); text = Theme.Mix(under, text, 0.45f); }
            else if (_down) fill = Theme.Mix(fill, Color.Black, 0.15f);
            else if (_hover && Kind != BtnKind.Link) fill = Kind == BtnKind.Primary ? Theme.Mix(fill, Color.White, 0.12f) : Theme.Mix(fill, Color.White, 0.05f);
            var r = new RectangleF(0.5f, 0.5f, Width - 1.5f, Height - 1.5f);
            using (var path = Theme.Round(r, 6 * s))
            {
                using (var b = new SolidBrush(fill)) g.FillPath(b, path);
                using (var p = new Pen(edge, Kind == BtnKind.Tile && Selected ? 1.6f * s : 1f)) g.DrawPath(p, path);
            }
            if (Kind == BtnKind.Tile)
            {
                int pad = (int)(12 * s);
                TextRenderer.DrawText(g, Text, Theme.F(9.5f, true), new Rectangle(pad, (int)(9 * s), Width - pad * 2, (int)(20 * s)), text, TextFormatFlags.Left | TextFormatFlags.EndEllipsis | TextFormatFlags.NoPrefix);
                if (!string.IsNullOrEmpty(Sub))
                    TextRenderer.DrawText(g, Sub, Theme.F(8.5f), new Rectangle(pad, (int)(30 * s), Width - pad * 2, Height - (int)(34 * s)), Enabled ? Theme.Text3 : Theme.Mix(under, Theme.Text3, .5f),
                        TextFormatFlags.Left | TextFormatFlags.WordBreak | TextFormatFlags.NoPrefix);
                return;
            }
            var flags = TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine | TextFormatFlags.NoPrefix | TextFormatFlags.EndEllipsis;
            if (Kind == BtnKind.Link) flags = TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine | TextFormatFlags.NoPrefix;
            TextRenderer.DrawText(g, Text, Font, ClientRectangle, text, flags);
            if (Focused && ShowFocusCues && Kind != BtnKind.Link)
                using (var p = new Pen(Theme.Mix(edge, Color.White, .4f), 1) { DashStyle = DashStyle.Dot })
                    g.DrawRectangle(p, 3, 3, Width - 7, Height - 7);
        }
    }

    internal enum Tone { Good, Warn, Bad, Info, Muted }

    /// <summary>A small rounded label ("✓ Steam에서 찾음").</summary>
    internal class Chip : Control
    {
        public Tone Tone = Tone.Good;

        public Chip()
        {
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint, true);
            Font = Theme.F(8.5f, true);
        }

        public static Color ColorOf(Tone t)
        {
            switch (t)
            {
                case Tone.Good: return Theme.Accent;
                case Tone.Warn: return Theme.Warn;
                case Tone.Bad: return Theme.Bad;
                case Tone.Info: return Theme.Info;
                default: return Theme.Text3;
            }
        }

        public void Fit()
        {
            float s = DeviceDpi / 96f;
            var size = TextRenderer.MeasureText(Text ?? "", Font, Size.Empty, TextFormatFlags.NoPrefix | TextFormatFlags.SingleLine);
            Size = new Size(size.Width + (int)(12 * s), (int)(22 * s));
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            Theme.Smooth(g);
            Color under = Parent is Card c ? c.Fill : Parent != null ? Parent.BackColor : Theme.Bg;
            g.Clear(under);
            Color col = ColorOf(Tone);
            using (var path = Theme.Round(new RectangleF(0, 0, Width - 1, Height - 1), Height / 2f))
            using (var b = new SolidBrush(Theme.SoftOn(under, col, 34)))
                g.FillPath(b, path);
            TextRenderer.DrawText(g, Text, Font, ClientRectangle, col, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine | TextFormatFlags.NoPrefix);
        }
    }

    /// <summary>A thin progress bar. Value &lt; 0 shows a moving stripe (busy without a number).</summary>
    internal class Bar : Control
    {
        private double _value;
        private int _tick;
        private readonly Timer _timer = new Timer { Interval = 40 };

        public Bar()
        {
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint, true);
            _timer.Tick += (s, e) => { _tick++; Invalidate(); };
        }

        public double Value
        {
            get { return _value; }
            set { _value = value; _timer.Enabled = value < 0 && !Program.Shots; Invalidate(); }
        }

        protected override void Dispose(bool disposing) { if (disposing) _timer.Dispose(); base.Dispose(disposing); }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            Theme.Smooth(g);
            g.Clear(Parent != null ? Parent.BackColor : Theme.Bg);
            var r = new RectangleF(0, 0, Width - 1, Height - 1);
            using (var path = Theme.Round(r, Height / 2f)) using (var b = new SolidBrush(Theme.Surface3)) g.FillPath(b, path);
            RectangleF fill;
            if (_value < 0)
            {
                float w = Width * 0.28f;
                float x = (_tick * 6) % (Width + w) - w;
                fill = new RectangleF(Math.Max(0, x), 0, Math.Min(w, Width - Math.Max(0, x)) - 1, Height - 1);
            }
            else fill = new RectangleF(0, 0, (float)Math.Max(Height, (Width - 1) * Math.Min(1, _value)), Height - 1);
            if (fill.Width <= 1) return;
            using (var path = Theme.Round(fill, Height / 2f)) using (var b = new SolidBrush(Theme.Accent)) g.FillPath(b, path);
        }
    }

    /// <summary>The install steps with ✓ / spinner / ○, a detail on the right.</summary>
    internal class StepList : Control
    {
        public List<StepInfo> Steps = new List<StepInfo>();
        private int _tick;
        private readonly Timer _timer = new Timer { Interval = 80 };

        public StepList()
        {
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint | ControlStyles.ResizeRedraw, true);
            _timer.Tick += (s, e) => { _tick++; Invalidate(); };
            if (!Program.Shots) _timer.Start();
        }

        protected override void Dispose(bool disposing) { if (disposing) _timer.Dispose(); base.Dispose(disposing); }

        public int RowHeight { get { return (int)(36 * DeviceDpi / 96f); } }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            Theme.Smooth(g);
            g.Clear(Parent != null ? Parent.BackColor : Theme.Bg);
            float s = DeviceDpi / 96f;
            int y = 0, h = RowHeight;
            List<StepInfo> steps;
            lock (Steps) steps = new List<StepInfo>(Steps);
            foreach (var step in steps)
            {
                var row = new Rectangle(0, y, Width - 1, h - (int)(2 * s));
                if (step.State == StepState.Active || step.State == StepState.Failed)
                    using (var path = Theme.Round(row, 6 * s))
                    using (var b = new SolidBrush(step.State == StepState.Failed ? Theme.Soft(Theme.Bad, 30) : Theme.Surface2))
                        g.FillPath(b, path);
                var icon = new RectangleF(12 * s, y + (h - 18 * s) / 2 - s, 18 * s, 18 * s);
                Color text = Theme.Text;
                switch (step.State)
                {
                    case StepState.Done:
                        using (var p = new Pen(Theme.Accent, 2f * s) { StartCap = LineCap.Round, EndCap = LineCap.Round })
                            g.DrawLines(p, new[] { new PointF(icon.X + 3 * s, icon.Y + 9.5f * s), new PointF(icon.X + 7.5f * s, icon.Y + 14 * s), new PointF(icon.X + 15 * s, icon.Y + 5 * s) });
                        text = Theme.Text2;
                        break;
                    case StepState.Skipped:
                        using (var p = new Pen(Theme.Text3, 1.6f * s) { StartCap = LineCap.Round, EndCap = LineCap.Round })
                            g.DrawLine(p, icon.X + 4 * s, icon.Y + 9 * s, icon.X + 14 * s, icon.Y + 9 * s);
                        text = Theme.Text3;
                        break;
                    case StepState.Active:
                        using (var bg = new Pen(Theme.Surface3, 2.2f * s)) g.DrawEllipse(bg, icon.X + 2 * s, icon.Y + 2 * s, 14 * s, 14 * s);
                        using (var p = new Pen(Theme.Warn, 2.2f * s) { StartCap = LineCap.Round, EndCap = LineCap.Round })
                            g.DrawArc(p, icon.X + 2 * s, icon.Y + 2 * s, 14 * s, 14 * s, (_tick * 30) % 360, 100);
                        break;
                    case StepState.Failed:
                        using (var p = new Pen(Theme.Bad, 2f * s) { StartCap = LineCap.Round, EndCap = LineCap.Round })
                        {
                            g.DrawLine(p, icon.X + 4 * s, icon.Y + 4 * s, icon.X + 14 * s, icon.Y + 14 * s);
                            g.DrawLine(p, icon.X + 14 * s, icon.Y + 4 * s, icon.X + 4 * s, icon.Y + 14 * s);
                        }
                        break;
                    default:
                        using (var p = new Pen(Theme.Border2, 1.5f * s)) g.DrawEllipse(p, icon.X + 3 * s, icon.Y + 3 * s, 12 * s, 12 * s);
                        text = Theme.Text3;
                        break;
                }
                int left = (int)(42 * s);
                var titleFont = Theme.F(10f, step.State == StepState.Active);
                int titleW = TextRenderer.MeasureText(g, step.Title, titleFont, Size.Empty, TextFormatFlags.NoPrefix | TextFormatFlags.SingleLine).Width;
                TextRenderer.DrawText(g, step.Title, titleFont, new Rectangle(left, y, Width - left, h - (int)(2 * s)), text,
                    TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine | TextFormatFlags.NoPrefix);
                int detailLeft = left + titleW + (int)(16 * s);
                if (!string.IsNullOrEmpty(step.Detail) && Width - detailLeft - (int)(12 * s) > 30 * s)
                    TextRenderer.DrawText(g, step.Detail, Theme.F(8.5f), new Rectangle(detailLeft, y, Width - detailLeft - (int)(12 * s), h - (int)(2 * s)), Theme.Text3,
                        TextFormatFlags.Right | TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine | TextFormatFlags.NoPrefix | TextFormatFlags.EndEllipsis);
                y += h;
            }
        }
    }
}
