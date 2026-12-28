using System;
using System.Collections.Generic;
using System.Runtime.CompilerServices;

namespace SeasonReview
{
    /// <summary>goal-bar-v1: a small canvas for the goal bars of the leagues and cups (GoalBar.Scenes.cs). One picture is painted again and again
    /// into the same memory; nothing is allocated once every mask has been used. Flat colours, filled shapes, clips and one-colour or coloured
    /// pictures under any turn and scale. System only, one worker at a time.</summary>
    internal sealed class GoalBarInk
    {
        /// <summary>A picture with its halves, quarters and so on, so that a small drawing stays clean. Rgb null = a shape that takes any colour.</summary>
        internal sealed class Shape
        {
            internal (float X, float Y) Place; internal float Tall;   // where the piece lay in its logo, in thousandths, when several pieces make one
            internal readonly int W, H; internal readonly List<(int W, int H, byte[] A, byte[] Rgb)> Steps = new();
            internal Shape(int w, int h, byte[] a, byte[] rgb = null)
            {
                W = w; H = h; Steps.Add((w, h, a, rgb));
                while (w > 24 && h > 24)
                {
                    int nw = (w + 1) / 2, nh = (h + 1) / 2; var na = new byte[nw * nh]; var nc = rgb == null ? null : new byte[nw * nh * 3];
                    for (int y = 0; y < nh; y++) for (int x = 0; x < nw; x++)
                    {
                        int sum = 0, r = 0, g = 0, b = 0;
                        for (int k = 0; k < 4; k++)
                        {
                            int sx = Math.Min(w - 1, x * 2 + (k & 1)), sy = Math.Min(h - 1, y * 2 + (k >> 1)), i = sy * w + sx, v = a[i]; sum += v;
                            if (nc != null) { r += rgb[i * 3] * v; g += rgb[i * 3 + 1] * v; b += rgb[i * 3 + 2] * v; }
                        }
                        int o = y * nw + x; na[o] = (byte)((sum + 2) / 4);
                        if (nc != null && sum > 0) { nc[o * 3] = (byte)(r / sum); nc[o * 3 + 1] = (byte)(g / sum); nc[o * 3 + 2] = (byte)(b / sum); }
                    }
                    Steps.Add((w = nw, h = nh, a = na, rgb = nc));
                }
            }
        }

        private struct State { internal float A, B, C, D, E, F, Alpha; internal int X0, Y0, X1, Y1, Mask; }

        internal int W { get; private set; }
        internal int H { get; private set; }
        internal byte[] Px { get; private set; }   // red green blue alpha, colours already multiplied by alpha while a picture is being painted
        private float[] _sum; private byte[] _cover;
        private readonly List<byte[]> _masks = new(); private int _masksUsed;
        private readonly State[] _kept = new State[24]; private int _depth;
        private State _s;
        private int _bx0, _by0, _bx1, _by1;   // what the path being built touches
        private readonly float[] _pts = new float[2048];

        internal void Begin(int w, int h, float scale, byte[] into)
        {
            if (W != w || H != h || _sum == null) { W = w; H = h; _sum = new float[(w + 2) * h]; _cover = new byte[w * h]; _masks.Clear(); _spare = _field = null; _first = _end = null; _ready = false; }
            Px = into; Array.Clear(into, 0, w * h * 4);
            _depth = _masksUsed = 0; _s = new State { A = scale, D = scale, Alpha = 1f, X1 = w, Y1 = h, Mask = -1 };
            Clear();
        }

        // Only the goal scenes use the fast boxes and the two extra surfaces.
        private byte[] _field, _spare, _target;
        private bool _motion, _ready;
        private float _scale;
        internal void Motion(bool field, bool pieces, int masks)
        {
            if (_motion && _first != null) return;
            _motion = true; _scale = _s.A;
            _first = new int[H]; _end = new int[H]; Array.Fill(_first, W);
            if (field) _field ??= new byte[W * H * 4];
            if (pieces) _spare ??= new byte[W * H * 4];
            while (_masks.Count < masks) _masks.Add(new byte[W * H]);
        }

        internal void KeepField() { Px.AsSpan(0, W * H * 4).CopyTo(_field); _ready = true; }
        internal bool LoadField() { if (_ready) _field.AsSpan().CopyTo(Px); return _ready; }

        // Paint one face of a blind or tile just once, then take all its pieces.
        internal void StartLayer()
        {
            Save(); _target = Px; Px = _spare; Array.Clear(Px, 0, Px.Length);
            _s = new State { A = _scale, D = _scale, Alpha = 1f, X1 = W, Y1 = H, Mask = -1 };
        }
        internal void EndLayer() { Px = _target; _target = null; Restore(); }

        private static Span<uint> Pixels(byte[] data) => System.Runtime.InteropServices.MemoryMarshal.Cast<byte, uint>(data.AsSpan());
        private static uint Colour(int rgb) => 0xff000000u | (uint)((rgb & 255) << 16 | (rgb & 0xff00) | (rgb >> 16 & 255));

        [MethodImpl(MethodImplOptions.AggressiveInlining)]
        private static uint Mix(uint from, uint to, int amount)
        {
            const uint lanes = 0x00ff00ff;
            uint k = (uint)amount, j = 256 - k;
            uint rb = (from & lanes) * j + (to & lanes) * k + 0x800080;
            uint ga = (from >> 8 & lanes) * j + (to >> 8 & lanes) * k + 0x800080;
            return (rb >> 8 & lanes) | (ga & 0xff00ff00);
        }

        // Lights, teeth and upright boxes do not need the path or area tables.
        [MethodImpl(MethodImplOptions.AggressiveOptimization)]
        internal void Dot(float x, float y, float w, float h, int rgb, float alpha = 1f)
        {
            int k = (int)(Math.Clamp(alpha * _s.Alpha, 0f, 1f) * 256f + .5f); if (k <= 0) return;
            float ax = _s.A * x + _s.E, ay = _s.D * y + _s.F, bx = ax + _s.A * w, by = ay + _s.D * h;
            int l = Math.Max(_s.X0, (int)MathF.Round(Math.Min(ax, bx))), r = Math.Min(_s.X1, (int)MathF.Round(Math.Max(ax, bx)));
            int top = Math.Max(_s.Y0, (int)MathF.Round(Math.Min(ay, by))), bottom = Math.Min(_s.Y1, (int)MathF.Round(Math.Max(ay, by)));
            if (l >= r || top >= bottom) return;
            uint col = Colour(rgb); var px = Pixels(Px); var mask = _s.Mask < 0 ? null : _masks[_s.Mask];
            for (int j = top; j < bottom; j++)
            {
                int i = j * W + l, end = j * W + r;
                if (mask != null)
                {
                    for (; i < end; i++) if (mask[i] != 0) px[i] = Mix(px[i], col, k * mask[i] / 255);
                }
                else if (k == 256) px.Slice(i, end - i).Fill(col);
                else for (; i < end; i++) px[i] = Mix(px[i], col, k);
            }
        }

        // The box is in bar units. Scale about its centre, then shift.
        [MethodImpl(MethodImplOptions.AggressiveOptimization)]
        internal void Piece(float x, float y, float w, float h, float dx = 0f, float dy = 0f, float sx = 1f, float sy = 1f)
        {
            if (sx <= 0f || sy <= 0f) return;
            float x0 = (x + dx + w * (1f - sx) * .5f) * _scale, y0 = (y + dy + h * (1f - sy) * .5f) * _scale;
            int l = Math.Max(_s.X0, (int)MathF.Round(x0)), r = Math.Min(_s.X1, (int)MathF.Round(x0 + w * sx * _scale));
            int top = Math.Max(_s.Y0, (int)MathF.Round(y0)), bottom = Math.Min(_s.Y1, (int)MathF.Round(y0 + h * sy * _scale));
            if (l >= r || top >= bottom) return;
            var src = Pixels(_spare); var dst = Pixels(Px);
            int x1 = l - (int)MathF.Round(dx * _scale);
            for (int row = top; row < bottom; row++)
            {
                int at = Math.Clamp((int)(y * _scale + (row + .5f - y0) / sy), 0, H - 1) * W;
                if (sx == 1f && x1 >= 0 && x1 + r - l <= W) src.Slice(at + x1, r - l).CopyTo(dst.Slice(row * W + l));
                else
                {
                    float u = x * _scale + (l + .5f - x0) / sx, step = 1f / sx;
                    for (int j = l; j < r; j++, u += step) dst[row * W + j] = src[at + Math.Clamp((int)u, 0, W - 1)];
                }
            }
        }

        internal void Slice(float x, float w, float skew, float dx, float dy, int back, int colour, float tint)
        {
            int mx = (int)MathF.Round(dx * _scale), my = (int)MathF.Round(dy * _scale);
            int k = (int)(tint * 256f + .5f); uint col = Colour(colour);
            var src = Pixels(_spare); var dst = Pixels(Px);
            for (int y = Math.Max(0, my); y < Math.Min(H, H + my); y++)
            {
                float start = x * _scale + (y - my + .5f) * skew + mx;
                int l = Math.Max(0, (int)MathF.Round(start)), r = Math.Min(W, (int)MathF.Round(start + w * _scale));
                if (r <= l) continue;
                var row = dst.Slice(y * W + l, r - l);
                if (k == 256) { row.Fill(col); continue; }
                int left = Math.Clamp(l - mx, 0, W), right = Math.Clamp(r - mx, 0, W);
                if (right - left < row.Length) row.Fill(Colour(back));
                if (right > left) src.Slice((y - my) * W + left, right - left).CopyTo(row.Slice(left + mx - l));
                if (k > 0) for (int j = 0; j < row.Length; j++) row[j] = Mix(row[j], col, k);
            }
        }

        internal void Save() => _kept[_depth++] = _s;
        internal void Restore() { _s = _kept[--_depth]; _masksUsed = _s.Mask + 1; }
        internal float Alpha { get => _s.Alpha; set => _s.Alpha = value; }
        internal void Move(float x, float y) { _s.E += _s.A * x + _s.C * y; _s.F += _s.B * x + _s.D * y; }
        internal void Turn(float r)
        {
            if (r == 0f) return;
            float c = MathF.Cos(r), s = MathF.Sin(r), a = _s.A, b = _s.B;
            _s.A = a * c + _s.C * s; _s.B = b * c + _s.D * s; _s.C = _s.C * c - a * s; _s.D = _s.D * c - b * s;
        }
        internal void Size(float x, float y) { _s.A *= x; _s.B *= x; _s.C *= y; _s.D *= y; }

        // ---- shapes ----

        private void Clear() { _bx0 = W; _by0 = H; _bx1 = _by1 = 0; }

        // One edge into the table of signed areas; whatever lies left of the picture still counts, whatever lies right of it does not.
        [MethodImpl(MethodImplOptions.AggressiveOptimization)]
        private void Edge(float ux0, float uy0, float ux1, float uy1)
        {
            float x0 = _s.A * ux0 + _s.C * uy0 + _s.E, y0 = _s.B * ux0 + _s.D * uy0 + _s.F, x1 = _s.A * ux1 + _s.C * uy1 + _s.E, y1 = _s.B * ux1 + _s.D * uy1 + _s.F;
            if (y0 == y1) return;
            float way = 1f;
            if (y0 > y1) { (x0, x1) = (x1, x0); (y0, y1) = (y1, y0); way = -1f; }
            if (y1 <= 0f || y0 >= H) return;
            float slope = (x1 - x0) / (y1 - y0), x = x0;
            if (y0 < 0f) { x -= y0 * slope; y0 = 0f; }
            if (y1 > H) y1 = H;
            int first = (int)y0, last = Math.Min(H, (int)MathF.Ceiling(y1)), wide = W + 2; float right = W;
            if (first < _by0) _by0 = first;
            if (last > _by1) _by1 = last;
            var sum = _sum;
            for (int y = first; y < last; y++)
            {
                float dy = Math.Min(y + 1f, y1) - Math.Max(y, y0), next = x + slope * dy, d = dy * way, l = Math.Min(x, next), r = Math.Max(x, next); x = next;
                l = l < 0f ? 0f : l > right ? right : l; r = r < 0f ? 0f : r > right ? right : r;
                int li = (int)l, row = y * wide, ri = (int)MathF.Ceiling(r);
                if (_motion)
                {
                    if (li < _first[y]) _first[y] = li;
                    if (ri + 2 > _end[y]) _end[y] = ri + 2;
                }
                if (li < _bx0) _bx0 = li;
                if (ri + 1 > _bx1) _bx1 = ri + 1;
                if (ri <= li + 1) { float mid = (l + r) * .5f - li; sum[row + li] += d - d * mid; sum[row + li + 1] += d * mid; continue; }
                float s = 1f / (r - l), lf = l - li, a0 = .5f * s * (1f - lf) * (1f - lf), rf = r - ri + 1f, am = .5f * s * rf * rf;
                sum[row + li] += d * a0;
                if (ri == li + 2) sum[row + li + 1] += d * (1f - a0 - am);
                else
                {
                    float a1 = s * (1.5f - lf); sum[row + li + 1] += d * (a1 - a0);
                    for (int xi = li + 2; xi < ri - 1; xi++) sum[row + xi] += d * s;
                    float a2 = a1 + (ri - li - 3) * s; sum[row + ri - 1] += d * (1f - a2 - am);
                }
                sum[row + ri] += d * am;
            }
        }

        // Keep the span touched on each row. A sloping bolt or ribbon fills very
        // little of its bounding box. Read the area, blend and clear in one pass.
        private int[] _first, _end;
        [MethodImpl(MethodImplOptions.AggressiveOptimization)]
        private void PaintRows(int rgb, float alpha, bool clip)
        {
            int k = (int)(Math.Clamp(alpha * _s.Alpha, 0f, 1f) * 256f + .5f);
            var px = Pixels(Px); uint col = Colour(rgb); var sum = _sum;
            var mask = _s.Mask < 0 ? null : _masks[_s.Mask];
            for (int y = _by0; y < _by1; y++)
            {
                int left = _first[y], end = _end[y]; if (end == 0) continue;
                _first[y] = W; _end[y] = 0;
                int row = y * (W + 2), i = y * W, right = Math.Min(end, _s.X1);
                if (y >= _s.Y0 && y < _s.Y1 && right > _s.X0)
                {
                    float area = 0f;
                    for (int x = left; x < right; x++)
                    {
                        area += sum[row + x]; if (x < _s.X0) continue;
                        float a = MathF.Abs(area); if (a < .002f) continue;
                        int cov = a >= .998f ? 256 : (int)(a * 256f + .5f);
                        if (mask != null && mask[i + x] != 255) cov = cov * mask[i + x] / 255;
                        if (clip) _next[i + x] = (byte)Math.Min(255, _next[i + x] + cov);
                        else
                        {
                            int amount = k * cov >> 8;
                            px[i + x] = amount == 256 ? col : Mix(px[i + x], col, amount);
                        }
                    }
                }
                Array.Clear(sum, row + left, end - left);
            }
            if (clip)
            {
                _cx0 = Math.Min(_cx0, Math.Max(_bx0, _s.X0)); _cy0 = Math.Min(_cy0, Math.Max(_by0, _s.Y0));
                _cx1 = Math.Max(_cx1, Math.Min(_bx1, _s.X1)); _cy1 = Math.Max(_cy1, Math.Min(_by1, _s.Y1));
            }
            Clear();
        }

        private void Path(ReadOnlySpan<float> p)
        {
            int n = p.Length; if (n < 6) return;
            for (int i = 0; i < n; i += 2) { int j = i + 2 == n ? 0 : i + 2; Edge(p[i], p[i + 1], p[j], p[j + 1]); }
        }

        // The table becomes coverage 0..255 in _cover, inside the present clip; the table is empty again afterwards.
        [MethodImpl(MethodImplOptions.AggressiveOptimization)]
        private bool Cover(out int x0, out int y0, out int x1, out int y1)
        {
            x0 = Math.Max(_bx0, _s.X0); y0 = Math.Max(_by0, _s.Y0); x1 = Math.Min(_bx1, _s.X1); y1 = Math.Min(_by1, _s.Y1);
            int wide = W + 2, from = _bx0, to = Math.Min(_bx1 + 1, wide);
            var sum = _sum; var cover = _cover;
            for (int y = _by0; y < _by1; y++)
            {
                int row = y * wide;
                if (y >= y0 && y < y1 && x1 > x0)
                {
                    float at = 0f; int o = y * W;
                    for (int x = from; x < x1; x++)
                    {
                        at += sum[row + x]; if (x < x0) continue;
                        float v = at < 0f ? -at : at; cover[o + x] = v >= .998f ? (byte)255 : (byte)(v * 255f + .5f);
                    }
                }
                Array.Clear(sum, row + from, to - from);
            }
            Clear();
            return x1 > x0 && y1 > y0;
        }

        [MethodImpl(MethodImplOptions.AggressiveOptimization)]
        private void Fill(int rgb, float alpha)
        {
            if (_motion) { PaintRows(rgb, alpha, false); return; }
            if (!Cover(out int x0, out int y0, out int x1, out int y1)) return;
            int a = (int)(Math.Clamp(alpha * _s.Alpha, 0f, 1f) * 256f + .5f); if (a <= 0) return;
            var cover = _cover; var mask = _s.Mask < 0 ? null : _masks[_s.Mask]; var px = Px;
            int r = rgb >> 16 & 255, g = rgb >> 8 & 255, b = rgb & 255;
            for (int y = y0; y < y1; y++)
            {
                int i = y * W + x0;
                for (int x = x0; x < x1; x++, i++)
                {
                    int c = cover[i]; if (c == 0) continue;
                    if (mask != null) { int m = mask[i]; if (m == 0) continue; if (m != 255) c = c * m / 255; }
                    int k = c * a >> 8, o = i * 4;
                    if (k >= 255) { px[o] = (byte)r; px[o + 1] = (byte)g; px[o + 2] = (byte)b; px[o + 3] = 255; continue; }
                    int rest = 255 - k;
                    px[o] = (byte)((r * k + px[o] * rest + 127) / 255); px[o + 1] = (byte)((g * k + px[o + 1] * rest + 127) / 255);
                    px[o + 2] = (byte)((b * k + px[o + 2] * rest + 127) / 255); px[o + 3] = (byte)(k + (px[o + 3] * rest + 127) / 255);
                }
            }
        }

        internal void Poly(int rgb, float alpha, ReadOnlySpan<float> p) { if (alpha <= 0f || _s.Alpha <= 0f) return; Path(p); Fill(rgb, alpha); }
        internal void Rect(float x, float y, float w, float h, int rgb, float alpha = 1f)
        {
            if (_motion && _s.B == 0f && _s.C == 0f) Dot(x, y, w, h, rgb, alpha);
            else Poly(rgb, alpha, stackalloc float[] { x, y, x + w, y, x + w, y + h, x, y + h });
        }

        private int Arc(float x, float y, float r, float from, float to, int at, bool back = false)
        {
            int n = Math.Clamp((int)(MathF.Abs(to - from) * MathF.Sqrt(Math.Max(1f, r) * 1.6f) * 1.6f), 4, 160);
            for (int i = 0; i <= n; i++) { float q = back ? to + (from - to) * i / n : from + (to - from) * i / n; _pts[at++] = x + MathF.Cos(q) * r; _pts[at++] = y + MathF.Sin(q) * r; }
            return at;
        }
        internal void Disc(float x, float y, float r, int rgb, float alpha = 1f)
        {
            if (r <= 0f || alpha <= 0f) return;
            int n = Arc(x, y, r, 0f, MathF.Tau, 0); Path(_pts.AsSpan(0, n)); Fill(rgb, alpha);
        }

        /// <summary>A line of width w along a circle, or along a figure of `sides` corners (then all the way round).</summary>
        internal void Ring(float x, float y, float r, float w, int rgb, float alpha, float from = 0f, float to = MathF.Tau, int sides = 0)
        {
            if (alpha <= 0f || r <= 0f || w <= 0f || to <= from) return;
            float outer = r + w / 2f, inner = Math.Max(0f, r - w / 2f);
            if (sides > 0)
            {
                float k = 1f / MathF.Cos(MathF.PI / sides) * w / 2f; int n = 0;
                for (int i = 0; i < sides; i++) { float q = from + i * MathF.Tau / sides; _pts[n++] = x + MathF.Cos(q) * (r + k); _pts[n++] = y + MathF.Sin(q) * (r + k); }
                Path(_pts.AsSpan(0, n)); n = 0; float s = Math.Max(0f, r - k);
                for (int i = sides - 1; i >= 0; i--) { float q = from + i * MathF.Tau / sides; _pts[n++] = x + MathF.Cos(q) * s; _pts[n++] = y + MathF.Sin(q) * s; }
                Path(_pts.AsSpan(0, n));
            }
            else if (to - from >= MathF.Tau - .001f)
            {
                Path(_pts.AsSpan(0, Arc(x, y, outer, 0f, MathF.Tau, 0))); if (inner > 0f) Path(_pts.AsSpan(0, Arc(x, y, inner, 0f, MathF.Tau, 0, true)));
            }
            else { int n = Arc(x, y, outer, from, to, 0); n = Arc(x, y, inner, from, to, n, true); Path(_pts.AsSpan(0, n)); }
            Fill(rgb, alpha);
        }

        internal void Pill(float x, float y, float w, float h, float r, int rgb, float alpha = 1f)
        {
            r = Math.Min(r, Math.Min(w, h) / 2f); if (r <= 0f || alpha <= 0f) return;
            int n = Arc(x + w - r, y + r, r, -MathF.PI / 2f, 0f, 0); n = Arc(x + w - r, y + h - r, r, 0f, MathF.PI / 2f, n); n = Arc(x + r, y + h - r, r, MathF.PI / 2f, MathF.PI, n); n = Arc(x + r, y + r, r, MathF.PI, MathF.PI * 1.5f, n);
            Path(_pts.AsSpan(0, n)); Fill(rgb, alpha);
        }

        // ---- clips ----

        private byte[] NextMask() { if (_masks.Count == _masksUsed) _masks.Add(new byte[W * H]); return _masks[_masksUsed]; }

        /// <summary>From here to Restore only what lies in this upright box is painted.</summary>
        internal void ClipBox(float x, float y, float w, float h)
        {
            float ax = _s.A * x + _s.E, bx = _s.A * (x + w) + _s.E, ay = _s.D * y + _s.F, by = _s.D * (y + h) + _s.F;
            _s.X0 = Math.Max(_s.X0, (int)MathF.Round(Math.Max(0f, ax))); _s.X1 = Math.Min(_s.X1, (int)MathF.Round(Math.Clamp(bx, 0f, W)));
            _s.Y0 = Math.Max(_s.Y0, (int)MathF.Round(Math.Max(0f, ay))); _s.Y1 = Math.Min(_s.Y1, (int)MathF.Round(Math.Clamp(by, 0f, H)));
        }
        internal void ClipPoly(ReadOnlySpan<float> p) { BeginClip(); AddClip(p); EndClip(); }
        internal void ClipPie(float x, float y, float r, float from, float to)
        {
            BeginClip();
            if (to - from >= MathF.Tau - .002f) AddClip(_pts.AsSpan(0, Arc(x, y, r, 0f, MathF.Tau, 0)));
            else { _pts[0] = x; _pts[1] = y; AddClip(_pts.AsSpan(0, Arc(x, y, r, from, to, 2))); }
            EndClip();
        }

        // A clip of several figures: each is added to the ones before it, wherever they overlap.
        private byte[] _next; private int _cx0, _cy0, _cx1, _cy1;
        internal void BeginClip() { _next = NextMask(); Array.Clear(_next, 0, W * H); _cx0 = W; _cy0 = H; _cx1 = _cy1 = 0; }
        internal void AddClip(ReadOnlySpan<float> p)
        {
            Path(p); if (_motion) { PaintRows(0, 1f, true); return; }
            if (!Cover(out int x0, out int y0, out int x1, out int y1)) return;
            var old = _s.Mask < 0 ? null : _masks[_s.Mask];
            for (int y = y0; y < y1; y++) for (int i = y * W + x0, end = y * W + x1; i < end; i++)
            {
                int c = _cover[i]; if (c == 0) continue;
                if (old != null) c = c * old[i] / 255;
                int was = _next[i]; _next[i] = (byte)Math.Min(255, was + c);
            }
            _cx0 = Math.Min(_cx0, x0); _cy0 = Math.Min(_cy0, y0); _cx1 = Math.Max(_cx1, x1); _cy1 = Math.Max(_cy1, y1);
        }
        internal void EndClip() { _s.Mask = _masksUsed++; _s.X0 = Math.Max(_s.X0, _cx0); _s.Y0 = Math.Max(_s.Y0, _cy0); _s.X1 = Math.Min(_s.X1, _cx1); _s.Y1 = Math.Min(_s.Y1, _cy1); }

        // ---- pictures ----

        /// <summary>A picture `h` high round x, y. rgb below 0 = its own colours. v0..v1 = the part of its height, u0..u1 of its width that is shown.</summary>
        internal void Draw(Shape shape, float x, float y, float h, float alpha = 1f, float turn = 0f, int rgb = -1, float u0 = 0f, float v0 = 0f, float u1 = 1f, float v1 = 1f)
        {
            if (shape == null || alpha <= 0f || h <= 0f) return;
            float w = h * shape.W * (u1 - u0) / (shape.H * (v1 - v0));
            Save(); Move(x, y); Turn(turn); Lay(shape, -w / 2f, -h / 2f, w, h, alpha, rgb, u0, v0, u1, v1); Restore();
        }

        [MethodImpl(MethodImplOptions.AggressiveOptimization)]
        internal void Lay(Shape shape, float x, float y, float w, float h, float alpha, int rgb, float u0 = 0f, float v0 = 0f, float u1 = 1f, float v1 = 1f)
        {
            int part = (int)(Math.Clamp(alpha * _s.Alpha, 0f, 1f) * 256f + .5f); if (part <= 0 || w == 0f || h == 0f) return;
            float det = _s.A * _s.D - _s.B * _s.C; if (MathF.Abs(det) < 1e-6f) return;
            float size = MathF.Sqrt(MathF.Abs(det)), take = shape.H * (v1 - v0) / (h * size); int step = 0;
            while (take > 1.6f && step + 1 < shape.Steps.Count) { step++; take /= 2f; }
            var (tw, th, ta, tc) = shape.Steps[step];
            float fx0 = float.MaxValue, fy0 = float.MaxValue, fx1 = float.MinValue, fy1 = float.MinValue;
            for (int k = 0; k < 4; k++)
            {
                float ux = x + (k & 1) * w, uy = y + (k >> 1) * h, dx = _s.A * ux + _s.C * uy + _s.E, dy = _s.B * ux + _s.D * uy + _s.F;
                fx0 = Math.Min(fx0, dx); fx1 = Math.Max(fx1, dx); fy0 = Math.Min(fy0, dy); fy1 = Math.Max(fy1, dy);
            }
            int x0 = Math.Max(_s.X0, (int)Math.Max(0f, fx0 - 1f)), y0 = Math.Max(_s.Y0, (int)Math.Max(0f, fy0 - 1f)), x1 = Math.Min(_s.X1, (int)Math.Min(W, fx1 + 2f)), y1 = Math.Min(_s.Y1, (int)Math.Min(H, fy1 + 2f));
            if (x1 <= x0 || y1 <= y0) return;
            // from a pixel of the bar back into the picture, in 1/65536 of its pixels
            float ia = _s.D / det, ib = -_s.B / det, ic = -_s.C / det, id = _s.A / det, kx = tw * (u1 - u0) / w, ky = th * (v1 - v0) / h;
            float su = ia * kx, sv = ib * ky, eu = (-x) * kx + tw * u0 - .5f, ev = (-y) * ky + th * v0 - .5f;
            int du = (int)(su * 65536f), dv = (int)(sv * 65536f), lu = (int)MathF.Floor(tw * u0), hu = (int)MathF.Ceiling(tw * u1) - 1, lv = (int)MathF.Floor(th * v0), hv = (int)MathF.Ceiling(th * v1) - 1;
            var mask = _s.Mask < 0 ? null : _masks[_s.Mask]; var px = Px;
            bool own = rgb < 0 && tc != null; int r = rgb < 0 ? 255 : rgb >> 16 & 255, g = rgb < 0 ? 255 : rgb >> 8 & 255, b = rgb < 0 ? 255 : rgb & 255;
            for (int py = y0; py < y1; py++)
            {
                float cx = x0 + .5f - _s.E, cy = py + .5f - _s.F;
                long u = (long)(((ia * cx + ic * cy) * kx + eu) * 65536f), v = (long)(((ib * cx + id * cy) * ky + ev) * 65536f);
                int i = py * W + x0;
                for (int pxx = x0; pxx < x1; pxx++, i++, u += du, v += dv)
                {
                    int iu = (int)(u >> 16), iv = (int)(v >> 16);
                    if (iu < lu - 1 || iv < lv - 1 || iu > hu || iv > hv) continue;
                    int m = mask == null ? 255 : mask[i]; if (m == 0) continue;
                    int fu = (int)(u >> 8) & 255, fv = (int)(v >> 8) & 255;
                    bool l = iu >= lu, rr = iu < hu, t = iv >= lv, bb = iv < hv; int o0 = iv * tw + iu;
                    int a00 = l && t ? ta[o0] : 0, a10 = rr && t ? ta[o0 + 1] : 0, a01 = l && bb ? ta[o0 + tw] : 0, a11 = rr && bb ? ta[o0 + tw + 1] : 0;
                    if ((a00 | a10 | a01 | a11) == 0) continue;
                    int w00 = (256 - fu) * (256 - fv), w10 = fu * (256 - fv), w01 = (256 - fu) * fv, w11 = fu * fv, a = (a00 * w00 + a10 * w10 + a01 * w01 + a11 * w11) >> 16;
                    if (a == 0) continue;
                    // The four weighted colours fit in uint. Divide once per pixel.
                    if (own && _motion && l && rr && t && bb)
                    {
                        int q = o0 * 3, n = q + tw * 3;
                        uint p0 = (uint)(a00 * w00), p1 = (uint)(a10 * w10), p2 = (uint)(a01 * w01), p3 = (uint)(a11 * w11);
                        float inv = 1f / (p0 + p1 + p2 + p3);
                        r = (int)((tc[q] * p0 + tc[q + 3] * p1 + tc[n] * p2 + tc[n + 3] * p3) * inv + .5f);
                        g = (int)((tc[q + 1] * p0 + tc[q + 4] * p1 + tc[n + 1] * p2 + tc[n + 4] * p3) * inv + .5f);
                        b = (int)((tc[q + 2] * p0 + tc[q + 5] * p1 + tc[n + 2] * p2 + tc[n + 5] * p3) * inv + .5f);
                    }
                    else if (own)
                    {
                        long p00 = (long)a00 * w00, p10 = (long)a10 * w10, p01 = (long)a01 * w01, p11 = (long)a11 * w11, all = p00 + p10 + p01 + p11; int q = o0 * 3, n = q + tw * 3;
                        r = g = b = 0;
                        if (p00 > 0) { r = (int)(tc[q] * p00 / all); g = (int)(tc[q + 1] * p00 / all); b = (int)(tc[q + 2] * p00 / all); }
                        if (p10 > 0) { r += (int)(tc[q + 3] * p10 / all); g += (int)(tc[q + 4] * p10 / all); b += (int)(tc[q + 5] * p10 / all); }
                        if (p01 > 0) { r += (int)(tc[n] * p01 / all); g += (int)(tc[n + 1] * p01 / all); b += (int)(tc[n + 2] * p01 / all); }
                        if (p11 > 0) { r += (int)(tc[n + 3] * p11 / all); g += (int)(tc[n + 4] * p11 / all); b += (int)(tc[n + 5] * p11 / all); }
                    }
                    int k = a * part >> 8; if (m != 255) k = k * m / 255;
                    int o = i * 4;
                    if (k >= 254) { px[o] = (byte)r; px[o + 1] = (byte)g; px[o + 2] = (byte)b; px[o + 3] = 255; continue; }
                    int rest = 255 - k;
                    px[o] = (byte)((r * k + px[o] * rest + 127) / 255); px[o + 1] = (byte)((g * k + px[o + 1] * rest + 127) / 255);
                    px[o + 2] = (byte)((b * k + px[o + 2] * rest + 127) / 255); px[o + 3] = (byte)(k + (px[o + 3] * rest + 127) / 255);
                }
            }
        }

        /// <summary>Straight colours again, lowest row first when asked; grey takes the colour out (0 to 1) and brings it down a little.</summary>
        [MethodImpl(MethodImplOptions.AggressiveOptimization)]
        internal void Finish(bool flip, float grey)
        {
            var px = Px; int n = W * H * 4, k = (int)(grey * 256f), down = 256 - k / 6;
            for (int o = 0; o < n; o += 4)
            {
                int a = px[o + 3]; if (a == 0) continue;
                int r = px[o], g = px[o + 1], b = px[o + 2];
                if (a < 255) { r = Math.Min(255, r * 255 / a); g = Math.Min(255, g * 255 / a); b = Math.Min(255, b * 255 / a); }
                else if (k == 0) continue;
                if (k > 0) { int l = (r * 77 + g * 150 + b * 29) >> 8; r = (r * (256 - k) + l * k >> 8) * down >> 8; g = (g * (256 - k) + l * k >> 8) * down >> 8; b = (b * (256 - k) + l * k >> 8) * down >> 8; }
                px[o] = (byte)r; px[o + 1] = (byte)g; px[o + 2] = (byte)b;
            }
            if (!flip) return;
            int row = W * 4; Span<byte> keep = stackalloc byte[row];
            for (int p = 0, q = H - 1; p < q; p++, q--)
            {
                var top = px.AsSpan(p * row, row); var low = px.AsSpan(q * row, row); top.CopyTo(keep); low.CopyTo(top); keep.CopyTo(low);
            }
        }
    }
}
