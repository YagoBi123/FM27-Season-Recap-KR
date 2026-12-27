using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;

namespace SeasonReview
{
    /// <summary>fm-board-v2: Pretendard for the cards drawn inside FM, as outlines (dev/boardart/letters.py). One pack holds every weight
    /// (600 and 800 stored, the rest between or just past them), sharp at any size, with the Korean and European letters names need.</summary>
    internal sealed partial class BoardArt
    {
        private sealed class Shape { internal float Wide6, Wide8; internal int[] Ends; internal bool[] On; internal short[] X6, Y6, X8, Y8; }
        private readonly Dictionary<char, int> _where = new();          // letter -> its place in the pack; filled once, then only read
        private readonly Dictionary<char, Shape> _shapes = new();       // unpacked as they are used
        private byte[] _pack; private float _up;

        internal static BoardArt Load(Stream packed)
        {
            using var z = new DeflateStream(packed, CompressionMode.Decompress);
            using var all = new MemoryStream(); z.CopyTo(all); return Read(all.ToArray());
        }
        private static BoardArt Read(byte[] raw)
        {
            var art = new BoardArt { _pack = raw }; var b = art._pack;
            if (b.Length < 10 || b[0] != 'B' || b[1] != 'L' || b[2] != 'T' || b[3] != '1') throw new InvalidDataException("board letters");
            art._up = b[4] | b[5] << 8; int at = 10;
            for (int n = b[8] | b[9] << 8; n > 0; n--)
            {
                art._where[(char)(b[at] | b[at + 1] << 8)] = at;
                int contours = b[at + 6]; at += 7;
                for (; contours > 0; contours--) { int points = b[at]; at += 1 + (points + 3) / 4; for (int v = points * 4; v > 0; v--) while (b[at++] > 127) { } }
            }
            return art;
        }

        /// <summary>False when the pack cannot tell the text; the caller then keeps the plain board. rare-letter-v1: one rare letter in a name no longer turns a whole
        /// card plain: it is drawn as its nearest one (Near) or left out, as long as at least three in four letters are there.</summary>
        internal bool Can(string text) { int lost = 0; foreach (char ch in text ?? "") if (!_where.ContainsKey(ch) && Near(ch) == '\0') lost++; return lost == 0 || lost * 4 <= text.Length; }
        /// <summary>True only when every letter itself is in the pack.</summary>
        internal bool Whole(string text) { foreach (char ch in text ?? "") if (!_where.ContainsKey(ch)) return false; return true; }

        /// <summary>cap-look-stay-v1: the text in letters the pack has: a mark gets its nearest one ('›' → '→'), a rare accent its plain letter, the rest goes.</summary>
        internal string Known(string text)
        {
            if (string.IsNullOrEmpty(text) || Whole(text)) return text ?? "";
            var said = new System.Text.StringBuilder(text.Length);
            foreach (char ch in text)
            {
                if (_where.ContainsKey(ch)) { said.Append(ch); continue; }
                char near = Near(ch); if (near != '\0') said.Append(near);
            }
            return said.ToString();
        }

        /// <summary>The letter of the pack that comes nearest to one it lacks, '\0' = none. A rare syllable loses its last sound.</summary>
        private char Near(char ch)
        {
                char near = ch switch { '›' or '▸' or '▶' or '»' or '⇒' => '→', '‹' or '◀' => '←', '▴' => '▲', '▾' => '▼', '「' or '〈' or '『' => '‘', '」' or '〉' or '』' => '’',
                    '‐' or '‑' or '―' => '-', '″' or '〃' => '"', '⋯' => '…', '～' => '~', '≈' => '~', '\u00a0' or '\u2009' or '\u202f' or '\u3000' or '\t' or '\n' or '\r' => ' ', _ => '\0' };
                if (near == '\0' && ch >= 'À' && !char.IsSurrogate(ch) && (ch < '\u2000' || ch >= '\u1e00' && ch < '\u2000'))
                    try { near = ch.ToString().Normalize(System.Text.NormalizationForm.FormD)[0]; } catch (Exception) { }
                if (ch is >= '가' and <= '힣') near = (char)(ch - (ch - '가') % 28);
                return near != ch && _where.ContainsKey(near) ? near : '\0';
        }

        private Shape Letter(char ch)
        {
            lock (_shapes)
            {
                if (_shapes.TryGetValue(ch, out var s)) return s;
                if (!_where.TryGetValue(ch, out int at) && !_where.TryGetValue(Near(ch), out at)) return null;
                var b = _pack; int U16() { int v = b[at] | b[at + 1] << 8; at += 2; return v; }
                int Var() { int v = 0, k = 0, c; do { c = b[at++]; v |= (c & 127) << k; k += 7; } while (c > 127); return (v & 1) == 0 ? v >> 1 : -((v + 1) >> 1); }
                U16(); s = new Shape { Wide6 = U16() / _up, Wide8 = U16() / _up }; int contours = b[at++];
                s.Ends = new int[contours]; var on = new List<bool>(); var x6 = new List<short>(); var y6 = new List<short>(); var x8 = new List<short>(); var y8 = new List<short>();
                for (int k = 0; k < contours; k++)
                {
                    int points = b[at++], bits = at, px = 0, py = 0; at += (points + 3) / 4;
                    for (int i = 0; i < points; i++)
                    {
                        on.Add((b[bits + (i >> 2)] >> ((i & 3) * 2) & 3) == 1);
                        px += Var(); py += Var(); x6.Add((short)px); y6.Add((short)py); x8.Add((short)(px + Var())); y8.Add((short)(py + Var()));
                    }
                    s.Ends[k] = on.Count;
                }
                s.On = on.ToArray(); s.X6 = x6.ToArray(); s.Y6 = y6.ToArray(); s.X8 = x8.ToArray(); s.Y8 = y8.ToArray();
                return _shapes[ch] = s;
            }
        }

        private static float Heavy(int weight) => (weight - 600) / 200f;

        internal float Measure(string text, int weight, float size, float gap = 0f)
        {
            float sum = 0f, t = Heavy(weight);
            foreach (char ch in text) { var s = Letter(ch, weight); if (s != null) sum += (s.Wide6 + (s.Wide8 - s.Wide6) * t) * size + gap; }
            return sum;
        }

        /// <summary>The words cut to the room they have, with "…" at the end.</summary>
        internal string Cut(string text, int weight, float size, float room, float gap = 0f)
        {
            if (Measure(text, weight, size, gap) <= room) return text;
            for (int n = text.Length - 1; n > 0; n--) { string s = text.Substring(0, n).TrimEnd() + "…"; if (Measure(s, weight, size, gap) <= room) return s; }
            return "";
        }

        /// <summary>board-fit-v1: words that are a little too long are set smaller (12 is the least), and only then cut.</summary>
        private string Fit(string text, int weight, ref float size, float room, float least = 12f)
        {
            while (size > least && Measure(text, weight, size) > room) size = Math.Max(least, size - .25f);
            return Cut(text, weight, size, room);
        }

        /// <summary>Baseline of a line of text in a web line box: top edge, line height, letter size.</summary>
        private static float Line(float top, float height, float size) => top + height / 2f + .356f * size;

        private float Text(Canvas c, string text, int weight, float size, float x, float baseline, int ink, float gap = 0f)
        {
            float t = Heavy(weight), k = size * c.S / _up; float[] sheet = null;
            foreach (char ch in text)
            {
                var s = Letter(ch, weight); if (s == null) continue;
                if (s.On.Length > 0) Fill(c, s, t, k, x * c.S, baseline * c.S, ink, ref sheet);
                x += (s.Wide6 + (s.Wide8 - s.Wide6) * t) * size + gap;
            }
            return x;
        }

        // Exact cover of each pixel: every edge leaves its signed area in the row it crosses, a running sum fills the shape.
        private static void Fill(Canvas c, Shape s, float t, float k, float ox, float oy, int ink, ref float[] sheet)
        {
            int n = s.On.Length; var px = new float[n]; var py = new float[n]; float l = 1e9f, r = -1e9f, u = 1e9f, d = -1e9f;
            for (int i = 0; i < n; i++)
            {
                float up = (s.Y6[i] + (s.Y8[i] - s.Y6[i]) * t) * k; px[i] = ox + (s.X6[i] + (s.X8[i] - s.X6[i]) * t) * k + up * c.Lean; py[i] = oy - up;
                l = Math.Min(l, px[i]); r = Math.Max(r, px[i]); u = Math.Min(u, py[i]); d = Math.Max(d, py[i]);
            }
            int x0 = (int)Math.Floor(l), y0 = (int)Math.Floor(u), w = (int)Math.Ceiling(r) - x0 + 2, h = (int)Math.Ceiling(d) - y0 + 1;
            if (sheet == null || sheet.Length < w * h) sheet = new float[w * h * 2]; else Array.Clear(sheet, 0, w * h);
            var a = sheet;
            for (int k0 = 0, from = 0; k0 < s.Ends.Length; from = s.Ends[k0++])
            {
                int m = s.Ends[k0] - from; if (m < 2) continue;
                int P(int i) => from + (i % m + m) % m;
                int first = 0; while (first < m && !s.On[from + first]) first++;
                if (first == m) continue;
                float ax = px[from + first], ay = py[from + first];
                for (int i = 1; i <= m; i++)
                {
                    int q = P(first + i);
                    if (s.On[q]) { Edge(ax, ay, px[q], py[q]); ax = px[q]; ay = py[q]; continue; }
                    int e = P(first + i + 1); float ex = px[e], ey = py[e];
                    if (!s.On[e]) { ex = (px[q] + ex) / 2f; ey = (py[q] + ey) / 2f; } else i++;
                    float bend = Math.Abs(ax - 2 * px[q] + ex) + Math.Abs(ay - 2 * py[q] + ey); int steps = Math.Min(12, 1 + (int)Math.Sqrt(bend * 2f));
                    float fx = ax, fy = ay;
                    for (int j = 1; j <= steps; j++)
                    {
                        float v = j / (float)steps, z = 1f - v, gx = z * z * fx + 2 * z * v * px[q] + v * v * ex, gy = z * z * fy + 2 * z * v * py[q] + v * v * ey;
                        Edge(ax, ay, gx, gy); ax = gx; ay = gy;
                    }
                }
            }
            for (int y = 0; y < h; y++)
            {
                float sum = 0f; int cy = y + y0;
                for (int x = 0; x < w; x++)
                {
                    sum += a[y * w + x]; float cover = Math.Min(1f, Math.Abs(sum));
                    if (cover > .003f && cy >= 0 && cy < c.H && x + x0 >= 0 && x + x0 < c.W) c.Blend(x + x0, cy, ink, cover);
                }
            }

            void Edge(float ax, float ay, float bx, float by)
            {
                if (ay == by) return;
                float way = 1f; if (ay > by) { (ax, bx) = (bx, ax); (ay, by) = (by, ay); way = -1f; }
                ax -= x0; bx -= x0; ay -= y0; by -= y0; float slope = (bx - ax) / (by - ay), x = ax;
                for (int y = (int)ay; y < by; y++)
                {
                    float dy = Math.Min(y + 1, by) - Math.Max(y, ay), next = x + slope * dy, area = way * dy, lo = Math.Min(x, next), hi = Math.Max(x, next); x = next;
                    int row = y * w, i = (int)lo, j = (int)Math.Ceiling(hi);
                    if (j <= i + 1) { float mid = (lo + hi) / 2f - i; a[row + i] += area * (1f - mid); a[row + i + 1] += area * mid; continue; }
                    float inv = 1f / (hi - lo), f = lo - i, first = .5f * inv * (1f - f) * (1f - f), g = hi - j + 1f, last = .5f * inv * g * g;
                    a[row + i] += area * first;
                    if (j == i + 2) a[row + i + 1] += area * (1f - first - last);
                    else
                    {
                        float second = inv * (1.5f - f); a[row + i + 1] += area * (second - first);
                        for (int q = i + 2; q < j - 1; q++) a[row + q] += area * inv;
                        a[row + j - 1] += area * (1f - (second + (j - i - 3) * inv) - last);
                    }
                    a[row + j] += area * last;
                }
            }
        }
    }
}
