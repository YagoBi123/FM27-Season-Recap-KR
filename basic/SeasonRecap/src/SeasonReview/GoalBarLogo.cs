using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>goal-bar-v1: the logo of the competition out of the user's own FM graphics folder, made flat for the goal bar: the art is lifted off its
    /// shiny button and cut into the pieces the scenes move (GoalBar.Scenes.cs asks for them by name). The recipes fit the round logo pack that is
    /// common in Korea; every piece is measured afterwards, and when one does not come out as expected the logo is shown whole, as the file has it.
    /// Nothing made here is kept on disk or sent anywhere. System only: runs once per logo on a worker.</summary>
    internal static class GoalBarLogo
    {
        private const int N = 250, All = N * N, Up = 2, U = N * Up;

        /// <summary>The pieces, or null. rgba: top row first, straight alpha.</summary>
        internal static Dictionary<string, GoalBarInk.Shape> Parts(string id, int w, int h, byte[] rgba, Action<string> tell = null)
        {
            if (rgba == null || w != h || w < 200) return null;
            var parts = new Dictionary<string, GoalBarInk.Shape>();
            try { new Maker(w, rgba, parts, tell).Make(id); } catch (NotThis) { return null; }
            return parts.Count > 0 ? parts : null;
        }

        private sealed class NotThis : Exception { }

        private sealed class Maker
        {
            private readonly float[] R = new float[All], G = new float[All], B = new float[All], Sat = new float[All], Lum = new float[All], Wide = new float[All], Far = new float[All];
            private readonly Dictionary<string, GoalBarInk.Shape> _to; private readonly Action<string> _tell;

            internal Maker(int w, byte[] px, Dictionary<string, GoalBarInk.Shape> to, Action<string> tell)
            {
                _to = to; _tell = tell;
                for (int y = 0; y < N; y++) for (int x = 0; x < N; x++)
                {
                    float r = 0, g = 0, b = 0, n = 0;   // another size: the mean of what one of our points covers
                    int x0 = x * w / N, x1 = Math.Max(x0 + 1, (x + 1) * w / N), y0 = y * w / N, y1 = Math.Max(y0 + 1, (y + 1) * w / N);
                    for (int v = y0; v < y1; v++) for (int q = x0; q < x1; q++) { int o = (v * w + q) * 4; r += px[o]; g += px[o + 1]; b += px[o + 2]; n++; }
                    int i = y * N + x; R[i] = r / n; G[i] = g / n; B[i] = b / n;
                    float top = Math.Max(R[i], Math.Max(G[i], B[i])), low = Math.Min(R[i], Math.Min(G[i], B[i]));
                    Wide[i] = top - low; Sat[i] = (top - low) / Math.Max(top, 1f); Lum[i] = (R[i] + G[i] + B[i]) / 3f; Far[i] = MathF.Sqrt((x - 124f) * (x - 124f) + (y - 124f) * (y - 124f));
                }
            }

            private static float C(float v) => v < 0f ? 0f : v > 1f ? 1f : v;
            private static float On(float v, float at, float k) => C((v - at) * k + .5f);
            /// <summary>A field worked out point by point; the edge of the art lies at one half.</summary>
            private float[] Field(int x0, int y0, int x1, int y1, Func<int, int, int, float> of)
            {
                var f = new float[All];
                for (int y = y0; y < y1; y++) for (int x = x0; x < x1; x++) { int i = y * N + x; if (Far[i] < 111f) f[i] = C(of(i, x, y)); }
                return f;
            }

            internal void Make(string id)
            {
                switch (id)
                {
                    case "nova":
                    {
                        var v = new float[All]; for (int i = 0; i < All; i++) if (Far[i] < 117f ) v[i] = C((150f - Lum[i]) / 110f);
                        var (at, size) = Pieces(v, .5f); int band = Largest(size, 0), hole = at[99 * N + 132], gap = at[136 * N + 126];
                        for (int i = 0; i < All; i++) { int k = at[i]; if (k == 0) k = Near(at, i); if (k == 0 || (k == band || k == hole || k == gap || size[k] < 32)) v[i] = 0f; }
                        Keep("ucl", v, .129f, 182, 173); break;
                    }
                    case "isle":
                    {
                        var s = new float[All]; for (int i = 0; i < All; i++) s[i] = Far[i] < 114f && Wide[i] > 55f ? 1f : 0f;
                        var (at, size) = Pieces(s, .5f); int a = Largest(size, 0), b = Largest(size, 1), c = Largest(size, 2), d = Largest(size, 3);
                        var yes = Grow(Pick(at, a, c), 3); var no = Grow(Pick(at, b, d), 1); var v = new float[All];
                        for (int i = 0; i < All; i++) if (yes[i] && !no[i] && Far[i] < 117f) v[i] = C((Wide[i] - 44f) * 9f / 255f + .5f);
                        Keep("lion", v, .482f, 139, 170); break;
                    }
                    case "facup":
                    {
                        var v = new float[All]; for (int i = 0; i < All; i++) v[i] = C((Sat[i] - .36f) * 3.5f + .5f);
                        var big = Large(v);
                        for (int y = 0; y < U; y++) for (int x = 0; x < U; x++)
                        {
                            float r = MathF.Sqrt((y - 248f) * (y - 248f) + (x - 248f) * (x - 248f)); int i = y * U + x;
                            if (y > 305 ? r >= 212f : x < 165 || x > 332 || y >= 300 && r >= 200f) big[i] = 0f; else if (y <= 305) big[i] *= C(200f - r);
                        }
                        Put("fa", big, null, .289f, 170, 180, whole: true);
                        // white only under the words and the cup, so that the ribbon keeps running behind them
                        var under = Spread(big, 5);
                        for (int y = 0; y < U; y++) for (int x = 0; x < U; x++) if (x < 100 || x >= 400 || y < 300 && (x < 168 || x >= 330)) under[y * U + x] = 0f;
                        Put("fab", under, null, .527f, 146, 187, whole: true); break;
                    }
                    case "liga":
                        Keep("liga_s", Field(40, 40, 190, 137, (i, _, _) => On(Sat[i], .25f, 8f)), .452f, 98, 81);
                        Keep("liga_f", Field(20, 40, 225, 205, (i, _, _) => On(Sat[i], .25f, 8f)), .275f, 181, 138); break;
                    case "bund": Keep("bund_p", Field(45, 45, 177, 169, (i, _, _) => 1f - On(Sat[i], .45f, 5f)), .229f, 124, 116); break;
                    case "seri":
                        Keep("seri_s", Field(75, 30, 178, 133, (i, _, _) => On(255f - Lum[i] + Sat[i] * 120f, 55f, .03f)), .599f, 78, 92, colours: true);
                        Keep("seri_t", Field(75, 133, 172, 157, (i, _, _) => On(200f - Lum[i], 0f, .02f)), .461f, 79, 25); break;
                    case "roar": Cup("uel", .336f, 94, 97, .194f, 166, 187); break;
                    case "road": Cup("uecl", .271f, 93, 95, .163f, 193, 185); break;
                    case "lcup":
                    {
                        var head = Large(Field(66, 42, 186, 112, (i, x, y) => (y < 98 || x > 106 && x < 134) && !(x > 160 && y < 58) && !(y >= 90 && (Sat[i] > .35f || Math.Abs(x - 121) > 12)) ? 1f - On(G[i] - Math.Max(R[i], B[i]), 18f, .05f) : 0f));
                        var rgb = Colours(); int x0 = U, y0 = U, x1 = 0, y1 = 0;
                        for (int y = 0; y < U; y++) for (int x = 0; x < U; x++) if (head[y * U + x] > .02f) { x0 = Math.Min(x0, x); x1 = Math.Max(x1, x); y0 = Math.Min(y0, y); y1 = Math.Max(y1, y); }
                        for (int y = 0; y < U; y++) for (int x = 0; x < U; x++)   // a red disc of our own behind the head
                        {
                            int i = y * U + x; float r = MathF.Sqrt((x - 239f) * (x - 239f) + (y - 166f) * (y - 166f)), a = C(71.5f - r); if (a <= 0f) continue;
                            float red = C(68.5f - r), k = head[i]; int[] ink = { (int)(255 - 29 * red), (int)(205 - 178 * red), (int)(40 - 10 * red) };
                            for (int c = 0; c < 3; c++) rgb[i * 3 + c] = (byte)(rgb[i * 3 + c] * k + ink[c] * (1f - k)); head[i] = Math.Max(k, a);
                        }
                        Put("lcup_h", head, rgb, .534f, 117, 76, foot: 237);
                        var arms = new float[U * U]; for (int y = 0; y < U; y++) for (int x = 123; x < 384; x++) { float dx = (x - 253.5f) / 130.5f, dy = (y - 282f) / 147f; if (y >= 61 && y < 280 || y >= 280 && dx * dx + dy * dy < 1f) arms[y * U + x] = 1f; }
                        Put("lcup_f", arms, Colours(), .915f, 131, 184); break;
                    }
                    case "shield":
                    {
                        if (Mean(Sat, 60, 100, 106, 150) > .12f || Mean(Sat, 135, 100, 200, 148) < .5f || Mean(Sat, 60, 180, 190, 220) > .12f) throw new NotThis();   // a silver plate on white, a red sign beside it
                        var plate = new float[U * U]; const float X = 165.75f, Y = 249.5f;   // eight straight sides
                        for (int y = 0; y < U; y++) for (int x = 0; x < U; x++) { float dx = Math.Abs(x - X), dy = Math.Abs(y - Y); plate[y * U + x] = C(Math.Min(75.75f - dx, Math.Min(76f - dy, 111f - dx - dy) * 1f)); }
                        Put("shield_s", plate, Colours(), .849f, 76, 76); break;
                    }
                    case "copa":
                        Keep("copa_s", Field(35, 20, 215, 225, (i, _, _) => Far[i] < 98f ? On(150f - R[i], 0f, .03f) : 0f), .225f, 167, 180);
                        Keep("copa_t", Field(100, 50, 152, 125, (i, _, _) => On(G[i], 120f, .03f)), .378f, 39, 52); break;
                    case "sce":
                        Keep("sce_s", Field(80, 30, 170, 160, (i, _, _) => On(110f - R[i], 0f, .03f)), .198f, 73, 98);
                        Keep("sce_t", Field(25, 172, 225, 222, (i, _, _) => On(110f - R[i], 0f, .03f)), .264f, 181, 32); break;
                    case "sci":
                    {
                        var v = Field(85, 40, 170, 145, (i, x, y) => Lum[i] < 229f && Sat[i] < .3f && x > 90 && x < (y < 70 ? 140 : 130) ? 1f : 0f); v = Grow(Shrink(v), 1, v);
                        for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) if (y > 80 && x > 126 || y > 132 && x < 100) v[y * N + x] = 0f;
                        var (at, size) = Pieces(v, .5f); for (int i = 0; i < All; i++) if (at[i] > 0 && size[at[i]] <= 60) v[i] = 0f;
                        Keep("sci_a", v, .464f, 41, 92); Keep("sci_b", Field(85, 40, 170, 145, (i, _, _) => On(Sat[i], .35f, 8f)), .492f, 32, 86);
                        Keep("sci_t", Field(75, 146, 178, 168, (i, _, _) => On(150f - R[i], 0f, .03f)), .408f, 75, 13); break;
                    }
                    case "coppa":
                        Keep("coppa_s", Field(72, 40, 176, 152, (i, _, _) => On(Sat[i], .22f, 8f)), .464f, 73, 97, colours: true);
                        Keep("coppa_t", Field(66, 152, 182, 178, (i, _, _) => On(150f - R[i], 0f, .03f)), .422f, 98, 13); break;
                    case "pokal":
                        Keep("pokal_s", Filled(Field(88, 24, 152, 166, (i, x, y) => x > 139 && y > 150 ? 0f : On(R[i] - B[i], 45f, .05f) * On(G[i] - R[i] * .5f, 0f, .05f))), .603f, 53, 137, colours: true);
                        Keep("pokal_t", Field(50, 200, 200, 232, (i, _, _) => On(120f - Lum[i], 0f, .02f)), .245f, 138, 30); break;
                }
            }

            private void Cup(string name, float f0, int w0, int h0, float f1, int w1, int h1)
            {
                float White(int i, int x, int y) => (y > 43 || x > 103 && x < 147 && y > 31) && (y > 160 || x > 77 && x < 173) && (y < 160 || Far[i] < 109f) ? On(Lum[i] * (1f - Sat[i]), 105f, .02f) : 0f;
                Keep(name + "_s", Field(70, 25, 180, 134, White), f0, w0, h0); Keep(name + "_f", Field(20, 25, 230, 225, White), f1, w1, h1);
            }

            private static float Mean(float[] f, int x0, int y0, int x1, int y1) { float v = 0f; for (int y = y0; y < y1; y++) for (int x = x0; x < x1; x++) v += f[y * N + x]; return v / ((x1 - x0) * (y1 - y0)); }

            // ---- pieces of a field ----

            private static (int[] At, List<int> Size) Pieces(float[] f, float over)
            {
                var at = new int[All]; var size = new List<int> { 0 }; var next = new Stack<int>();
                for (int s = 0; s < All; s++)
                {
                    if (at[s] != 0 || f[s] <= over) continue;
                    int id = size.Count, n = 0; at[s] = id; next.Push(s);
                    while (next.Count > 0)
                    {
                        int i = next.Pop(), x = i % N; n++;
                        void Go(int j) { if (at[j] == 0 && f[j] > over) { at[j] = id; next.Push(j); } }
                        if (x > 0) Go(i - 1); if (x < N - 1) Go(i + 1); if (i >= N) Go(i - N); if (i < All - N) Go(i + N);
                    }
                    size.Add(n);
                }
                return (at, size);
            }
            private static int Largest(List<int> size, int place)
            {
                var order = new List<int>(); for (int i = 1; i < size.Count; i++) order.Add(i);
                if (order.Count <= place) throw new NotThis();
                order.Sort((a, b) => size[b].CompareTo(size[a])); return order[place];
            }
            private static int Near(int[] at, int i) { int x = i % N, y = i / N; for (int d = 0; d < 9; d++) { int u = x + d % 3 - 1, v = y + d / 3 - 1; if (u >= 0 && v >= 0 && u < N && v < N && at[v * N + u] > 0) return at[v * N + u]; } return 0; }
            private static bool[] Pick(int[] at, int a, int b) { var v = new bool[All]; for (int i = 0; i < All; i++) v[i] = at[i] == a || at[i] == b; return v; }
            private static bool[] Grow(bool[] f, int times)
            {
                for (; times > 0; times--) { var n = (bool[])f.Clone(); for (int i = 0; i < All; i++) { if (f[i]) continue; int x = i % N; n[i] = x > 0 && f[i - 1] || x < N - 1 && f[i + 1] || i >= N && f[i - N] || i < All - N && f[i + N]; } f = n; }
                return f;
            }
            private static bool[] Shrink(float[] f)
            {
                var n = new bool[All]; for (int i = N; i < All - N; i++) { int x = i % N; n[i] = x > 0 && x < N - 1 && f[i] > .5f && f[i - 1] > .5f && f[i + 1] > .5f && f[i - N] > .5f && f[i + N] > .5f; }
                return n;
            }
            private static float[] Grow(bool[] f, int times, float[] within) { var g = Grow(f, times); var v = new float[All]; for (int i = 0; i < All; i++) if (g[i]) v[i] = within[i]; return v; }
            private static float[] Filled(float[] f)   // whatever the outside cannot reach belongs to it
            {
                var empty = new float[All]; for (int i = 0; i < All; i++) empty[i] = f[i] > .5f ? 0f : 1f;
                var (at, _) = Pieces(empty, .5f); int outside = at[0]; var v = new float[All]; for (int i = 0; i < All; i++) v[i] = at[i] == outside ? 0f : 1f; return v;
            }

            // ---- to twice the size, with clean edges ----

            private static float[] Smooth(float[] f, int n, float blur)
            {
                int r = (int)MathF.Ceiling(blur * 2.6f); var k = new float[r * 2 + 1]; float sum = 0f; for (int i = -r; i <= r; i++) sum += k[i + r] = MathF.Exp(-i * i / (2f * blur * blur)); for (int i = 0; i < k.Length; i++) k[i] /= sum;
                for (int way = 0; way < 2; way++)
                {
                    int step = way == 0 ? 1 : n, line = way == 0 ? n : 1; var o = new float[n * n];
                    for (int y = 0; y < n; y++) for (int x = 0; x < n; x++) { float v = 0f; for (int d = -r; d <= r; d++) v += k[d + r] * f[y * line + Math.Clamp(x + d, 0, n - 1) * step]; o[y * line + x * step] = v; }
                    f = o;
                }
                return f;
            }
            private static float Between(float[] f, float x, float y)
            {
                x = Math.Clamp(x, 0f, N - 1.001f); y = Math.Clamp(y, 0f, N - 1.001f); int ix = (int)x, iy = (int)y, i = iy * N + ix; float u = x - ix, v = y - iy;
                return (f[i] * (1f - u) + f[i + 1] * u) * (1f - v) + (f[i + N] * (1f - u) + f[i + N + 1] * u) * v;
            }
            private static float[] Large(float[] f)
            {
                var big = new float[U * U]; for (int y = 0; y < U; y++) for (int x = 0; x < U; x++) big[y * U + x] = Between(f, (x + .5f) / Up - .5f, (y + .5f) / Up - .5f);
                big = Smooth(big, U, 1f); for (int i = 0; i < big.Length; i++) big[i] = C((big[i] - .5f) * 2.6f + .5f); return big;
            }
            private byte[] Colours()
            {
                var rgb = new byte[U * U * 3]; for (int y = 0; y < U; y++) for (int x = 0; x < U; x++) { float u = (x + .5f) / Up - .5f, v = (y + .5f) / Up - .5f; int o = (y * U + x) * 3; rgb[o] = (byte)Between(R, u, v); rgb[o + 1] = (byte)Between(G, u, v); rgb[o + 2] = (byte)Between(B, u, v); }
                return rgb;
            }
            private static float[] Spread(float[] f, int r)
            {
                var o = new float[U * U];
                for (int d = 0; d < 16; d++) { int dx = (int)MathF.Round(MathF.Cos(d * .3927f) * r), dy = (int)MathF.Round(MathF.Sin(d * .3927f) * r); for (int y = 0; y < U; y++) for (int x = 0; x < U; x++) { int u = x - dx, v = y - dy; if (u >= 0 && v >= 0 && u < U && v < U) o[y * U + x] = Math.Max(o[y * U + x], f[v * U + u]); } }
                return Smooth(o, U, 1.4f);
            }

            private void Keep(string name, float[] f, float fill, int w, int h, bool colours = false) => Put(name, Large(f), colours ? Colours() : null, fill, w, h);

            // fill: the share of its own box the piece covers, w and h: that box in points of a 250 wide logo, all within a tenth or so.
            private void Put(string name, float[] big, byte[] rgb, float fill, int w, int h, bool whole = false, int foot = U)
            {
                int x0 = U, y0 = U, x1 = -1, y1 = -1; double sum = 0;
                for (int y = 0; y < foot; y++) for (int x = 0; x < U; x++) { float v = big[y * U + x]; if (v < .02f) continue; sum += v; x0 = Math.Min(x0, x); x1 = Math.Max(x1, x); y0 = Math.Min(y0, y); y1 = Math.Max(y1, y); }
                if (x1 < 0) throw new NotThis();
                int bw = x1 - x0 + 1, bh = y1 - y0 + 1; float share = (float)(sum / (bw * (double)bh));
                _tell?.Invoke(FormattableString.Invariant($"{name} fill {share:0.000} box {bw / 2f:0} {bh / 2f:0}"));
                if (Math.Abs(share - fill) > fill * .14f || Math.Abs(bw / 2f - w) > 3f + w * .05f || Math.Abs(bh / 2f - h) > 3f + h * .05f) throw new NotThis();
                if (whole) { x0 = y0 = 0; bw = bh = U; }
                var a = new byte[bw * bh]; var c = rgb == null ? null : new byte[bw * bh * 3];
                for (int y = 0; y < bh; y++) for (int x = 0; x < bw; x++) { int i = (y + y0) * U + x + x0, o = y * bw + x; a[o] = (byte)(big[i] * 255f + .5f); if (c != null) { c[o * 3] = rgb[i * 3]; c[o * 3 + 1] = rgb[i * 3 + 1]; c[o * 3 + 2] = rgb[i * 3 + 2]; } }
                _to[name] = new GoalBarInk.Shape(bw, bh, a, c) { Place = ((x0 + bw / 2f) * 1000f / U, (y0 + bh / 2f) * 1000f / U), Tall = bh * 1000f / U };
            }
        }
    }
}
