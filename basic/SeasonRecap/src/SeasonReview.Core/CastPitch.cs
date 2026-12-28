using System;
using System.Collections.Generic;
using static SeasonReview.CastInk;

namespace SeasonReview
{
    /// <summary>cast-3d-v1 (jacob 12-26 "이거 원래 3d로 나와야하는거아냐?" + "ㄱㄱ"): a small pitch inside a card, seen from the stand: the far touchline is shorter, what
    /// stands on it has a shadow. Places in metres; ours always attack to the right, our left side is the far one. X0 … X1 = the part of the pitch that is shown.
    /// Colours on the grass are mixed, not see-through: FM blends in linear light.</summary>
    internal sealed class CastPitch
    {
        internal const int Night = 0x173f24, Shade = 0x123a1e, Ball = 0xffffff;
        private const float Far = .735f;   // the far touchline against the near one
        private readonly CastInk k; private readonly float _mid, _top, _tall, _wide, _x, _y, _w, _h, _a; private readonly double _x0, _x1;

        internal CastPitch(CastInk ink, float x, float y, float w, float h, float a = 1f, double x0 = 0, double x1 = CastMath.Length)
        {
            k = ink; _x = x; _y = y; _w = w; _h = h; _a = a; _x0 = x0; _x1 = x1; _mid = x + w / 2; _top = y + 9; _tall = h - 19; _wide = w - 18;
        }

        /// <summary>How large things are there: 1 at the near touchline.</summary>
        internal float Near(double y) => (float)(1 / (1 / Far + (1 - 1 / Far) * y / CastMath.Width));
        internal float U(double x, double y) => _mid + (float)((x - _x0) / (_x1 - _x0) - .5) * _wide * Near(y);
        internal float V(double y) => _top + (Near(y) - Far) / (1 - Far) * _tall;
        internal float Left => _x; internal float Right => _x + _w; internal float Foot => _y + _h;

        /// <summary>The grass with its stripes and lines. round: of the two lower corners.</summary>
        internal void Ground(float round)
        {
            k.Box(_x, _y, _w, _h, 0, 0, round, round, Night, _a);
            for (int i = 0; i < 12; i++)
            {
                double a = Math.Max(_x0, i * CastMath.Length / 12), b = Math.Min(_x1, (i + 1) * CastMath.Length / 12 + (i < 11 ? .3 : 0)); if (b <= a) continue;
                Quad(a, 0, b, 0, b, CastMath.Width, a, CastMath.Width, i % 2 == 0 ? 0x276f39 : 0x2f8443);
            }
            const double W = CastMath.Width, L = CastMath.Length; bool whole = _x0 <= 0;
            if (whole) Way(.7f, 1.6f, 0xffffff, true, (0, 0), (L, 0), (L, W), (0, W)); else Way(.7f, 1.6f, 0xffffff, false, (_x0, 0), (L, 0), (L, W), (_x0, W));
            if (_x0 < 52.5) Way(.5f, 1.4f, 0xffffff, false, (52.5, 0), (52.5, W));
            k.Start(); for (int i = 0; i <= 28; i++) { double q = (i / 28.0 * 2 - 1) * Math.PI, x = 52.5 + 9.15 * Math.Cos(q); if (x >= _x0) To(x, 34 + 9.15 * Math.Sin(q)); } k.Stroke(0xffffff, .5f * _a, 1.4f);
            for (int side = whole ? 0 : 1; side < 2; side++)
            {
                double D(double d) => side == 1 ? L - d : d;
                Way(.5f, 1.4f, 0xffffff, false, (D(0), 13.85), (D(16.5), 13.85), (D(16.5), 54.15), (D(0), 54.15)); Way(.5f, 1.4f, 0xffffff, false, (D(0), 24.85), (D(5.5), 24.85), (D(5.5), 43.15), (D(0), 43.15));
                float ax = U(D(0), 29.5), ay = V(29.5), bx = U(D(0), 38.5), by = V(38.5), up = 12;
                k.Start(); k.To(ax, ay); k.To(ax, ay - up * Near(29.5)); k.To(bx, by - up * Near(38.5)); k.To(bx, by); k.Fill(0xffffff, .16f * _a);
                k.Start(); k.To(ax, ay); k.To(ax, ay - up * Near(29.5)); k.To(bx, by - up * Near(38.5)); k.To(bx, by); k.Stroke(0xffffff, _a, 2.2f);
            }
        }

        private void To(double x, double y) => k.To(U(x, y), V(y));
        internal void Quad(double ax, double ay, double bx, double by, double cx, double cy, double dx, double dy, int rgb, float a = 1f) { k.Start(); To(ax, ay); To(bx, by); To(cx, cy); To(dx, dy); k.Fill(rgb, a * _a); }
        internal void Way(float a, float wide, int rgb, bool closed, params (double X, double Y)[] p) { k.Start(); foreach (var (x, y) in p) To(x, y); k.Stroke(rgb, a * _a, wide, closed); }

        /// <summary>A broad arrow lying on the grass, faint at its tail. half: half its width in metres.</summary>
        internal void Arrow(double from, double to, double y, double half, int rgb)
        {
            double head = Math.Min(7, (to - from) * .5), neck = to - head; if (to - from < 1) return;
            Head(1.7, Shade, 1); const int n = 14;
            double H(double x) => half * (.55 + .45 * (x - from) / (neck - from));
            Quad(from, y - H(from) + 1.7, neck + .3, y - half + 1.7, neck + .3, y + half + 1.7, from, y + H(from) + 1.7, Shade);
            for (int i = 0; i < n; i++)
            {
                double a = from + (neck - from) * i / n, b = Math.Min(neck + .4, from + (neck - from) * (i + 2) / n);   // each reaches under the next: no seams
                Quad(a, y - H(a), b, y - H(b), b, y + H(b), a, y + H(a), Mix(0x2b7a3e, rgb, .12f + .88f * Math.Min(1f, (i + 1) / (n * .7f))));
            }
            Head(0, rgb, 1);
            void Head(double down, int ink, float a) { k.Start(); To(neck, y - half * 1.9 + down); To(to, y + down); To(neck, y + half * 1.9 + down); k.Fill(ink, a * _a); }
        }

        /// <summary>A ring lying on the grass.</summary>
        internal void Disc(double x, double y, float r, int fill, float a, int edge)
        {
            float u = U(x, y), v = V(y), q = Near(y) * r;
            Oval(u, v, q * 1.15f, q * .58f); k.Fill(fill, a * _a); Oval(u, v, q * 1.15f, q * .58f); k.Stroke(edge, a > .9f ? 1 : Math.Min(1f, a + .5f) * _a, 1.6f, true);
        }
        private void Oval(float u, float v, float rx, float ry) { k.Start(); for (int i = 0; i < 20; i++) { double t = i * Math.PI / 10; k.To(u + rx * (float)Math.Cos(t), v + ry * (float)Math.Sin(t)); } }

        private float Within(float u, float half) => Math.Clamp(u, _x + half, Math.Max(_x + half, _x + _w - half));   // a man in the corner stays on the card

        /// <summary>A man: a ball on the grass with a white edge.</summary>
        internal void Pin(double x, double y, float r, int rgb, float a = 1f) => PinAt(U(x, y), V(y), Near(y) * r, rgb, a);
        internal void PinAt(float u, float v, float q, int rgb, float a = 1f, string text = null, int ink = 0xffffff)
        {
            u = Within(u, q + 2); Oval(u, v, q * .95f, q * .38f); k.Fill(Shade, .9f * a * _a); k.Dot(u, v - q * 1.05f, q + 1.4f, 0xffffff, a * _a); k.Dot(u, v - q * 1.05f, q, rgb, a * _a);
            if (text != null) k.Say(text, u - q, v - q * 1.05f, 2 * q, q * 1.15f, ink, a * _a, 0);
        }

        /// <summary>His picture standing on the grass, z units large; the middle of it.</summary>
        internal float FaceAt(string face, float u, float v, float z, int edge, float a)
        {
            u = Within(u, z / 2 + 3); float cy = v - z * .56f; Oval(u, v, z * .5f, z * .18f); k.Fill(Shade, .9f * a * _a);
            k.Dot(u, cy, z / 2 + 2.2f, edge, a * _a); k.Dot(u, cy, z / 2, 0x55606a, a * _a); k.Show(face, u - z / 2, cy - z / 2, z, z, z / 2, a * _a); return cy;
        }

        /// <summary>A ball in the air between two places of the card, up to its share q, with its shadow on the grass.</summary>
        internal void Fly(float u0, float v0, float u1, float v1, float high, float q, int rgb, float wide)
        {
            if (q <= 0f) return; const int n = 18; float x = u0 + (u1 - u0) * q, y = v0 + (v1 - v0) * q;
            k.Line(u0, v0, x, y, Shade, .85f * _a, wide);
            k.Start(); for (int i = 0; i <= n; i++) { float t = q * i / n; k.To(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t - 4 * high * t * (1 - t)); } k.Stroke(rgb, _a, wide);
            k.Dot(x, y - 4 * high * q * (1 - q), wide * .5f, rgb, _a);   // a round end
        }

        /// <summary>A word on the grass, on a small dark plate.</summary>
        internal void Tell(string text, float u, float v, float size, int ink = 0xffffff, float a = 1f, int align = 0, int plate = 0x0b2413)
        {
            float w = Em(text) * size + 12, x = align < 0 ? u : align > 0 ? u - w : u - w / 2, h = size * 1.32f; x = Math.Clamp(x, _x + 3, Math.Max(_x + 3, _x + _w - w - 3));
            k.Box(x, v - h / 2, w, h, 4, plate, a * _a); k.Say(text, x + 4, v, w - 8, size, ink, a * _a, 0);
        }
    }
}
