using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>laliga-cast-v1: what one frame of a broadcast graphic consists of: shapes, then pictures, then words. System only, so a scene can be drawn
    /// and looked at without FM; ReportPanel.InFmCast puts it on the screen. Units: 1456 × 818 is a whole 16:9 screen. The lists are used again every frame.</summary>
    internal sealed class CastInk
    {
        internal struct Shape { internal int From, Count, Rgb; internal float A, Wide; internal bool Closed; }   // Wide 0 = filled
        internal struct Word { internal string Text; internal float X, Y, W, Size, A; internal int Rgb, Align; }  // Y = the middle of the line; Align −1 left, 0 centre, 1 right
        internal struct Picture { internal string Key; internal float X, Y, W, H, Round, A; }

        internal readonly List<float> Points = new(4096);
        internal readonly List<Shape> Shapes = new(256);
        internal readonly List<Word> Words = new(64);
        internal readonly List<Picture> Pictures = new(16);
        internal float A = 1f, W = 1456f, H = 818f;
        private int _from;

        internal void Begin(float w, float h) { Points.Clear(); Shapes.Clear(); Words.Clear(); Pictures.Clear(); A = 1f; W = w; H = h; }

        /// <summary>Puts another frame on top of this one.</summary>
        internal void Join(CastInk top)
        {
            int at = Points.Count;
            Points.AddRange(top.Points); Words.AddRange(top.Words); Pictures.AddRange(top.Pictures);
            foreach (var one in top.Shapes) { var shape = one; shape.From += at; Shapes.Add(shape); }
        }

        // ---- shapes ----
        internal void Start() => _from = Points.Count;
        internal void To(float x, float y) { Points.Add(x); Points.Add(y); }
        internal void Fill(int rgb, float a) => End(rgb, a, 0f, true);
        internal void Stroke(int rgb, float a, float wide, bool closed = false) => End(rgb, a, wide, closed);
        private void End(int rgb, float a, float wide, bool closed)
        {
            int n = (Points.Count - _from) / 2; a *= A;
            if (n < 2 || wide <= 0f && n < 3 || !(a > .004f)) { Points.RemoveRange(_from, Points.Count - _from); return; }
            Shapes.Add(new Shape { From = _from, Count = n, Rgb = rgb, A = Math.Min(1f, a), Wide = wide, Closed = closed });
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

        /// <summary>The bright field of the plates: one colour running into the other, its ends slanted by lean units (0 = straight).</summary>
        internal void Field(float x, float y, float w, float h, float leanL, float leanR, int from, int to, float a = 1f)
        {
            if (w <= 1f || h <= 1f) return;
            int steps = Math.Clamp((int)(w / 13f), 8, 44);
            for (int i = 0; i < steps; i++)   // each piece reaches to the right end, so no seam shows between two
            {
                float q = i / (float)steps, l = x + w * q, slant = leanL + (leanR - leanL) * q;
                Start(); To(l + slant, y); To(x + w + Math.Min(0, leanR) + Math.Max(0, leanR), y); To(x + w, y + h); To(l, y + h);
                Fill(Mix(from, to, i / (steps - 1f)), a);
            }
        }

        /// <summary>What lies between a small closed line and a big one with as many points: one outline with a cut, so it needs no fill rule.</summary>
        internal void Between(float[] inner, float[] outer, int n, int rgb, float a)
        {
            Start();
            for (int i = 0; i <= n; i++) To(outer[i % n * 2], outer[i % n * 2 + 1]);
            for (int i = n; i >= 0; i--) To(inner[i % n * 2], inner[i % n * 2 + 1]);
            Fill(rgb, a);
        }

        internal void Dot(float x, float y, float r, int rgb, float a) { Start(); for (int i = 0; i < 20; i++) { double t = i * Math.PI / 10; To(x + r * (float)Math.Cos(t), y + r * (float)Math.Sin(t)); } Fill(rgb, a); }

        // ---- words and pictures ----
        internal void Say(string text, float x, float y, float w, float size, int rgb, float a = 1f, int align = -1)
        {
            a *= A;
            if (string.IsNullOrEmpty(text) || !(a > .004f)) return;
            float wide = Em(text) * size;
            if (wide > w && w > 0) size *= w / wide;   // smaller, never cut
            Words.Add(new Word { Text = text, X = x, Y = y, W = w, Size = size, Rgb = rgb, A = Math.Min(1f, a), Align = align });
        }
        internal void Show(string key, float x, float y, float w, float h, float round, float a = 1f)
        {
            a *= A;
            if (key != null && a > .004f) Pictures.Add(new Picture { Key = key, X = x, Y = y, W = w, H = h, Round = round, A = Math.Min(1f, a) });
        }

        /// <summary>How wide a bold line is, in letter heights: a little more than FM's font needs.</summary>
        internal static float Em(string text)
        {
            float w = 0f;   // the same widths as BandEm: FM's own letters are wider than a browser's, and a label that is too narrow is cut
            foreach (char c in text ?? "")
                w += c >= 0x2e80 ? 1.03f : c is ' ' ? .34f : c is '.' or ',' or ':' or '\'' or '′' or 'i' or 'l' or 'I' or 'j' or 't' or 'f' or '-' or '/' ? .39f : c is 'M' or 'W' or 'm' or 'w' or '%' ? .97f : c is >= 'A' and <= 'Z' ? .76f : .63f;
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
        /// <summary>A club colour that can be seen on the dark plates: black and navy are lifted, white is brought down a little.</summary>
        internal static int Seen(int rgb, int none)
        {
            if (rgb < 0) return none;
            float light = (.299f * (rgb >> 16 & 255) + .587f * (rgb >> 8 & 255) + .114f * (rgb & 255)) / 255f;
            return light < .32f ? Mix(rgb, 0xffffff, (.32f - light) / (1f - light) * .9f) : light > .92f ? Mix(rgb, 0x808890, .15f) : rgb;
        }
    }

    /// <summary>The colours of the look the user wears.</summary>
    internal sealed class CastTone { internal int Deep = 0x1c0b2e, Main = 0x26103c, Text = 0xffffff, Accent = 0xff7fa6, Dim = 0xdccfe8, From = 0x8a2ba6, To = 0xff4d82, On = 0xffffff, Us = 0x3f86ff, Them = 0xc0506a; }

    /// <summary>Where a place of the pitch is on the screen (units of CastInk), and where the men are now.</summary>
    internal interface ICastEye
    {
        /// <summary>FM's camera is followed. False = the flat little pitch.</summary>
        bool Ready { get; }
        bool Spot(double x, double y, double high, out float sx, out float sy);
        bool Man(int side, int no, out double x, out double y);
    }

    /// <summary>The little pitch a graphic is drawn on when the camera is not known.</summary>
    internal sealed class CastFlat : ICastEye
    {
        internal float X, Y, W, H; internal ICastEye Real;
        public bool Ready => false;
        public bool Spot(double x, double y, double high, out float sx, out float sy) { sx = X + (float)(x / CastMath.Length) * W; sy = Y + (float)(y / CastMath.Width) * H - (float)high * .5f; return true; }
        public bool Man(int side, int no, out double x, out double y) { x = y = 0; return Real != null && Real.Man(side, no, out x, out y); }
    }
}
