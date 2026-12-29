using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>laliga-cast-v1: what one frame of a broadcast graphic consists of: shapes, then pictures, then words. System only, so a scene can be drawn
    /// and looked at without FM; ReportPanel.InFmCast puts it on the screen. Units: 1456 × 818 is a whole 16:9 screen. The lists are used again every frame.</summary>
    internal sealed class CastInk
    {
        internal struct Shape { internal int From, Count, Rgb, CutFrom, Cuts; internal float A, Wide; internal bool Closed; }   // Wide 0 = filled; Cuts: how many more outlines it has (grass-cast-v1: holes, a letter in parts), CutFrom = where Breaks says at which corner they begin
        internal struct Word { internal string Text; internal float X, Y, W, Size, A; internal int Rgb, Align; }  // Y = the middle of the line; Align −1 left, 0 centre, 1 right
        internal struct Picture { internal string Key; internal float X, Y, W, H, Round, A; }

        internal readonly List<float> Points = new(4096);
        internal readonly List<Shape> Shapes = new(256);
        internal readonly List<int> Breaks = new(64);
        internal readonly List<Word> Words = new(64);
        internal readonly List<Picture> Pictures = new(16);
        internal float A = 1f, W = 1456f, H = 818f, Z = 1f, Dx, Dy;   // everything drawn from now on is Z times as large and then lies Dx, Dy further right and down
        internal CastGrip.Area Body;   // the card of this frame before it is moved; W 0 = none that could be pulled
        private int _from, _cut;

        internal void Begin(float w, float h) { Points.Clear(); Shapes.Clear(); Breaks.Clear(); Words.Clear(); Pictures.Clear(); A = 1f; W = w; H = h; Lay(1f, 0f, 0f); Body = default; }
        internal void Lay(float z, float dx, float dy) { Z = z; Dx = dx; Dy = dy; }
        internal void Card(float x, float y, float w, float h) => Body = new CastGrip.Area { X = x, Y = y, W = w, H = h };

        // ---- shapes ----
        internal void Start() { _from = Points.Count; _cut = Breaks.Count; }
        internal void Cut() => Breaks.Add((Points.Count - _from) / 2);
        internal void To(float x, float y) { Points.Add(x * Z + Dx); Points.Add(y * Z + Dy); }
        internal void Fill(int rgb, float a) => End(rgb, a, 0f, true);
        internal void Stroke(int rgb, float a, float wide, bool closed = false) => End(rgb, a, wide, closed);
        private void End(int rgb, float a, float wide, bool closed)
        {
            int n = (Points.Count - _from) / 2; a *= A;
            if (n < 2 || wide <= 0f && n < 3 || !(a > .004f)) { Points.RemoveRange(_from, Points.Count - _from); Breaks.RemoveRange(_cut, Breaks.Count - _cut); return; }
            Shapes.Add(new Shape { From = _from, Count = n, Rgb = rgb, A = Math.Min(1f, a), Wide = wide * Z, Closed = closed, CutFrom = _cut, Cuts = Breaks.Count - _cut });
        }

        internal void Line(float x0, float y0, float x1, float y1, int rgb, float a, float wide) { Start(); To(x0, y0); To(x1, y1); Stroke(rgb, a, wide); }

        internal void Box(float x, float y, float w, float h, float round, int rgb, float a = 1f) => Box(x, y, w, h, round, round, round, round, rgb, a);
        internal void Box(float x, float y, float w, float h, float tl, float tr, float br, float bl, int rgb, float a)
        {
            if (w <= .5f || h <= .5f) return;
            Start();
            Corner(x + tl, y + tl, tl, 2); Corner(x + w - tr, y + tr, tr, 3); Corner(x + w - br, y + h - br, br, 0); Corner(x + bl, y + h - bl, bl, 1);
            Fill(rgb, a);
        }
        private void Corner(float x, float y, float r, int quarter)
        {
            if (r <= 0f) { To(x, y); return; }
            for (int i = 0; i <= 5; i++) { double t = (quarter + i / 5.0) * Math.PI / 2; To(x + r * (float)Math.Cos(t), y + r * (float)Math.Sin(t)); }
        }

        /// <summary>A field with round corners: the head of a card (foot = the lower two are round as well).</summary>
        internal void Band(float x, float y, float w, float h, float round, bool foot, int from, int to, float a = 1f)
        {
            if (w <= 2 * round) return;
            float low = foot ? round : 0f;
            Box(x, y, round + 1f, h, round, 0, 0, low, from, a); Box(x + w - round - 1f, y, round + 1f, h, 0, round, low, 0, to, a); Field(x + round, y, w - 2 * round, h, 0, 0, from, to, a);
        }

        /// <summary>The bright field of the plates: one colour running into the other, its ends slanted by lean units (0 = straight).</summary>
        internal void Field(float x, float y, float w, float h, float leanL, float leanR, int from, int to, float a = 1f)
        {
            if (w <= 1f || h <= 1f) return;
            int far = Math.Max(Math.Abs((from >> 16 & 255) - (to >> 16 & 255)), Math.Max(Math.Abs((from >> 8 & 255) - (to >> 8 & 255)), Math.Abs((from & 255) - (to & 255))));
            int steps = Math.Clamp(Math.Min(far / 2, (int)(w / 2f)), 2, 72);   // two shades a step: the eye sees no stripes
            for (int i = 0; i < steps; i++)   // each piece reaches under the next one, so no seam shows between two
            {
                float q = i / (float)steps, r = Math.Min(1f, (i + 2) / (float)steps), l = x + w * q, slant = leanL + (leanR - leanL) * q;
                Start(); To(l + slant, y); To(x + w * r + leanL + (leanR - leanL) * r, y); To(x + w * r, y + h); To(l, y + h);
                Fill(Mix(from, to, i / (steps - 1f)), a);
            }
        }

        internal void Dot(float x, float y, float r, int rgb, float a) { int n = r > 18 ? 40 : 20; Start(); for (int i = 0; i < n; i++) { double t = i * 2 * Math.PI / n; To(x + r * (float)Math.Cos(t), y + r * (float)Math.Sin(t)); } Fill(rgb, a); }

        // ---- words and pictures ----
        internal void Say(string text, float x, float y, float w, float size, int rgb, float a = 1f, int align = -1)
        {
            a *= A;
            if (string.IsNullOrEmpty(text) || !(a > .004f)) return;
            float wide = Em(text) * size;
            if (wide > w && w > 0) size *= w / wide;   // smaller, never cut
            Words.Add(new Word { Text = text, X = x * Z + Dx, Y = y * Z + Dy, W = w * Z, Size = size * Z, Rgb = rgb, A = Math.Min(1f, a), Align = align });
        }
        internal void Show(string key, float x, float y, float w, float h, float round, float a = 1f)
        {
            a *= A;
            if (key != null && a > .004f) Pictures.Add(new Picture { Key = key, X = x * Z + Dx, Y = y * Z + Dy, W = w * Z, H = h * Z, Round = round * Z, A = Math.Min(1f, a) });
        }

        /// <summary>How wide a bold line is, in letter heights: a little more than FM's font needs. Measured on jacob's screen 12-26: a Korean letter 1.08, the space between two words .52.</summary>
        internal static float Em(string text)
        {
            float w = 0f;   // the same widths as BandEm: FM's own letters are wider than a browser's, and a label that is too narrow is cut; the hyphen measured on jacob's screen (5-1-2-2 ended in dots)
            foreach (char c in text ?? "")
                w += c >= 0x2e80 ? 1.09f : c is ' ' ? .53f : c is '.' or ',' or ':' or '\'' or '′' or 'i' or 'l' or 'I' or 'j' or 't' or 'f' or '/' ? .39f : c is '-' ? .54f : c is 'M' or 'W' or 'm' or 'w' or '%' ? .97f : c is >= 'A' and <= 'Z' ? .76f : .63f;
            return w;
        }

        // ---- time and colour ----
        internal static float Seg(float t, float from, float takes) => t <= from ? 0f : t >= from + takes ? 1f : (t - from) / takes;
        /// <summary>From 0 to 1, quick at first.</summary>
        internal static float Ease(float t, float from, float takes) { float q = 1f - Seg(t, from, takes); return 1f - q * q * q; }
        internal static int Mix(int a, int b, float t)
        {
            int One(int s) { int p = a >> s & 255, q = b >> s & 255; return (int)(p + (q - p) * t + .5f) & 255; }
            return One(16) << 16 | One(8) << 8 | One(0);
        }
        /// <summary>How light a colour is for the eye, 0 to 1, and how clearly two of them stand apart (1 = not at all, 21 = black on white).</summary>
        internal static double Light(int rgb)
        {
            static double One(int v) { double x = v / 255.0; return x <= .04045 ? x / 12.92 : Math.Pow((x + .055) / 1.055, 2.4); }
            return .2126 * One(rgb >> 16 & 255) + .7152 * One(rgb >> 8 & 255) + .0722 * One(rgb & 255);
        }
        internal static double Contrast(int a, int b) { double x = Light(a), y = Light(b); return (Math.Max(x, y) + .05) / (Math.Min(x, y) + .05); }
        /// <summary>Words on a field of any colour: white as long as it can be read, else nearly black.</summary>
        internal static int On(int ground) => Contrast(0xffffff, ground) >= 3 ? 0xffffff : 0x14161c;

        /// <summary>A club colour that can be seen on the dark plates: black and navy are lifted, white is brought down a little.</summary>
        internal static int Seen(int rgb, int none)
        {
            if (rgb < 0) return none;
            float light = (.299f * (rgb >> 16 & 255) + .587f * (rgb >> 8 & 255) + .114f * (rgb & 255)) / 255f;
            return light < .32f ? Mix(rgb, 0xffffff, (.32f - light) / (1f - light) * .9f) : light > .92f ? Mix(rgb, 0x808890, .15f) : rgb;
        }
        /// <summary>The same colour as clear as a shirt (jacob 12-26: Leyton came out as brick, Leeds as mustard). Greys stay grey.</summary>
        internal static int Vivid(int rgb)
        {
            float r = (rgb >> 16 & 255) / 255f, g = (rgb >> 8 & 255) / 255f, b = (rgb & 255) / 255f, most = Math.Max(r, Math.Max(g, b)), least = Math.Min(r, Math.Min(g, b));
            if (most - least < .16f * most || most < .02f) return rgb;
            float s = (most - least) / most, full = Math.Min(1f, s * 1.45f), v = Math.Clamp(most * 1.25f, .62f, .92f);
            int One(float c) => (int)(v * (1f - full * (most - c) / (most - least)) * 255f + .5f);
            return One(r) << 16 | One(g) << 8 | One(b);
        }
    }

    /// <summary>The colours of the look the user wears.</summary>
    internal sealed class CastTone { internal int Deep = 0x1c0b2e, Main = 0x26103c, Text = 0xffffff, Accent = 0xff7fa6, Dim = 0xdccfe8, From = 0x8a2ba6, To = 0xff4d82, On = 0xffffff, Us = 0x3f86ff, Them = 0xc0506a;
        // A snapshot of the scorer kit, taken once when the scene opens.
        internal bool Bound;
        internal float Radius = 9;
        internal int Stroke = -1, Row, RowInk;
        internal static int Readable(int ink, int paper)
        {
            if (CastInk.Contrast(ink, paper) >= 4.5) return ink;
            if (CastInk.Contrast(0x14101c, paper) >= 4.5) return 0x14101c;
            return CastInk.Contrast(0xffffff, paper) >= 4.5 ? 0xffffff : 0;
        }
        internal void Broadcast(int paper, int cell, int ink, int dim, int accent, int band, float radius, int outline)
        {
            Bound = true; Radius = Math.Clamp(radius, 0f, 14f); Stroke = outline;
            Deep = Main = paper; Text = Readable(ink, paper); Dim = Readable(dim, paper);
            Accent = Readable(accent, paper); From = To = band; On = Readable(ink, band);
            Row = CastInk.Contrast(paper, cell) > 1.18 ? cell : CastInk.Mix(paper, Accent, .17f);
            RowInk = Readable(ink, Row);
        }
        // pale-card-v1 (jacob 12-29 "글씨너무안보여"): yellow, light blue and white words were made for dark cards; on the paper of the league looks they take a colour of that look.
        internal bool Pale => CastInk.Light(CastInk.Mix(Deep, Main, .5f)) > .35;
        internal int Warm => Pale ? Accent : 0xffc94d;
        internal int Cool => Pale ? 0x0b5f9e : 0x7fe0ff;
        internal int Away => Pale ? 0xa8401a : 0xff9a76;
        /// <summary>The accent over FM's dark picture (the film after a goal), where there is no card.</summary>
        internal int Lit => Pale ? 0xffc94d : Accent;
    }

    /// <summary>Where a place of the pitch is on the screen (units of CastInk), and where the men are now.</summary>
    internal interface ICastEye
    {
        /// <summary>FM's camera is followed.</summary>
        bool Ready { get; }
        bool Spot(double x, double y, double high, out float sx, out float sy);
        bool Man(int side, int no, out double x, out double y);
        /// <summary>Where everybody stands now, so that a figure on the grass finds free room.</summary>
        void Crowd(List<(double X, double Y)> into) { }
    }
}
