using System;
using System.Collections.Generic;

namespace SeasonReview
{
    internal sealed partial class GoalBar
    {
        // Keep the league's measurements. Only a goal of ours takes the new route.
        private Scene MotionOf(string id)
        {
            var s = SceneOf(id);
            s.Bare = id switch
            {
                "roar" => MotionRoar, "road" => MotionRoad, "isle" => MotionIsle, "facup" => MotionFacup,
                "lcup" => MotionLcup, "shield" => MotionShield, "liga" => MotionLiga, "copa" => MotionCopa,
                "sce" => MotionSce, "seri" => MotionSeri, "coppa" => MotionCoppa, "sci" => MotionSci,
                "bund" => MotionBund, "pokal" => MotionPokal, "dsc" => MotionDsc, _ => MotionNova
            };
            return s;
        }

        // Ease into the first instant of the close, even in the shorter preview.
        private static float Hold(float age, float total)
        {
            float stop = total - Closing;
            if (stop <= 3.3f) return stop > 0f ? age * 3.95f / stop : 3.95f;
            if (age <= 3.3f) return age;
            float length = Math.Min(1.95f, stop - 3.3f);
            if (age >= 3.3f + length) return 3.95f;
            float p = (age - 3.3f) / length;
            return 3.3f + p * (.65f * p * (3f - 2f * p) + length * (1f - p) * (1f - p));
        }

        private void PrepareMotion()
        {
            bool still = Id is "nova" or "road" or "dsc", pieces = Id is "sci" or "dsc" or "liga" or "pokal";
            int masks = Id switch { "sci" or "dsc" or "lcup" or "pokal" or "nova" => 0, "facup" => 2, _ => 1 };
            g.Motion(still, pieces, masks);
            if (_measured != Word) MeasureMotion();
            if (Id == "nova" && HasParts) _ = Stars;
        }

        private float ScoreStart => Plate != null ? 2.12f : Id == "nova" ? 2.05f : Id == "facup" ? 2.18f : 2.12f;
        private static float Wob(float u, float freq, float decay) => u > 0f ? Sin(u * freq) * MathF.Exp(-u * decay) : 0f;
        private static float Bump(float u, float duration = .3f) => u > 0f && u < duration ? Sin(u / duration * PI) : 0f;

        internal bool HasParts
        {
            get { foreach (var name in _s.Needs) if (Part(name) == null) return false; return true; }
        }
        private void Fallback(float progress) { m = progress; AsItIs(); }

        // Measure once. The four fixed positions belong to GOAL alone.
        private string _measured;
        private readonly string[] _minutes = new string[3];
        private string MinuteText(int slot, string mark)
        {
            string shown = _minutes[slot];
            if (shown == null || !shown.AsSpan(0, shown.Length - 1).SequenceEqual(mark.AsSpan().TrimEnd('′').TrimEnd('\'')))
                _minutes[slot] = shown = mark.TrimEnd('′', '\'') + "'";
            return shown;
        }
        private Letter[] _run;
        private void MeasureMotion()
        {
            string word = _measured = Word; int n = word.Length; _run = new Letter[n]; if (n == 0) return;
            var font = _s.Font; bool own = word == "GOAL";
            float size = own ? 1f : Math.Min(Hangul(word[^1]) || Hangul(word[0]) ? .9f : 1f, W * .5f / Math.Max(1f, Wide(font, word)));
            font = new Type(font.Face, font.Size * size); float cap = Cap(font), x = W * .63f - Wide(font, word) / 2f;
            for (int i = 0; i < n; i++)
            {
                char ch = word[i]; float adv = (Of(font.Face, ch)?.Adv ?? .28f) * font.Size;
                float at = own ? W * (_s.X ?? Usual)[i] : x + adv / 2f; x += adv;
                if (ch == ' ') continue;
                _run[i] = new Letter { On = this, X = at, Y = H * _s.WordY, I = i, N = n, Font = font,
                    M = Hangul(ch) ? cap * 1.02f : cap, Zoom = own ? 1f : Math.Min(1f, adv / (W * .13f)) };
            }
        }
        private Letter MotionLetter(int i)
        {
            var l = _run[i];
            if (l != null) { l.C = Word[i]; l.Col = _s.Ink; }
            return l;
        }
        private char Spin(Letter l, string alphabet, int index)
        {
            char ch = alphabet[index % alphabet.Length];
            if (Of(l.Font.Face, ch) != null) return ch;
            for (int i = 0; i < l.N; i++)
            {
                ch = Word[(index + i) % l.N];
                if (ch != ' ' && Of(l.Font.Face, ch) != null) return ch;
            }
            return Word[l.I];
        }

        // Connected stars of the user's ball. The weak key goes away with the logo.
        private sealed class Star
        {
            internal GoalBarInk.Shape Shape;
            internal float X, Y, H, R, A;
        }
        private static readonly System.Runtime.CompilerServices.ConditionalWeakTable<GoalBarInk.Shape, Lazy<Star[]>> Balls = new();
        private Star[] _stars;
        private Star[] Stars => _stars ??= Balls.GetValue(Part("ucl"), logo => new Lazy<Star[]>(() => CutStars(logo))).Value;

        private static Star[] CutStars(GoalBarInk.Shape logo)
        {
            var (w, h, alpha, _) = logo.Steps[0];
            int x0 = (int)MathF.Round(w * .265f), width = (int)(w * .47f), height = (int)(h * .482f);
            if (width < 5 || height < 5) return Array.Empty<Star>();
            int n = width * height, pad = Math.Max(1, width / 100);
            var labels = new int[n]; var queue = new int[n]; var stars = new List<Star>();
            for (int y = 0; y < height; y++) for (int x = 0; x < width; x++)
                if (alpha[y * w + x0 + x] > 110) labels[y * width + x] = -1;
            int tag = 0;
            for (int i = 0; i < n; i++)
            {
                if (labels[i] != -1) continue;
                int count = 0, left = width, right = 0, top = height, bottom = 0; float ax = 0, ay = 0;
                void Visit(int k) { if (labels[k] == -1) { labels[k] = tag; queue[count++] = k; } }
                tag++; Visit(i);
                for (int j = 0; j < count; j++)
                {
                    int k = queue[j], x = k % width, y = k / width;
                    ax += x; ay += y; left = Math.Min(left, x); right = Math.Max(right, x); top = Math.Min(top, y); bottom = Math.Max(bottom, y);
                    if (x > 0) Visit(k - 1); if (x + 1 < width) Visit(k + 1);
                    if (y > 0) Visit(k - width); if (y + 1 < height) Visit(k + width);
                }
                if (count <= 60f * n / (260 * 260)) continue;
                int sw = right - left + 1 + 2 * pad, sh = bottom - top + 1 + 2 * pad;
                var a = new byte[sw * sh];
                for (int y = Math.Max(0, top - pad); y <= Math.Min(height - 1, bottom + pad); y++)
                for (int x = Math.Max(0, left - pad); x <= Math.Min(width - 1, right + pad); x++)
                {
                    byte v = alpha[y * w + x0 + x]; if (v == 0) continue;
                    int id = labels[y * width + x];
                    // Keep the soft rim without taking a point from a neighbouring star.
                    if (id == 0)
                        for (int yy = Math.Max(0, y - pad); yy <= Math.Min(height - 1, y + pad) && id == 0; yy++)
                        for (int xx = Math.Max(0, x - pad); xx <= Math.Min(width - 1, x + pad); xx++)
                            if (labels[yy * width + xx] == tag) { id = tag; break; }
                    if (id == tag) a[(y - top + pad) * sw + x - left + pad] = v;
                }
                ax = ax / count / width - .5f; ay = ay / count / height - .5f;
                stars.Add(new Star { Shape = new GoalBarInk.Shape(sw, sh, a), X = (left + right + 1) * .5f / width - .5f,
                    Y = (top + bottom + 1) * .5f / height - .5f, H = (float)sh / height, R = MathF.Sqrt(ax * ax + ay * ay), A = MathF.Atan2(ay, ax) });
            }
            stars.Sort((a, b) =>
            {
                bool outer = a.R > .12f;
                if (outer != (b.R > .12f)) return outer ? -1 : 1;
                return outer ? a.A.CompareTo(b.A) : b.R.CompareTo(a.R);
            });
            return stars.ToArray();
        }

        // Premier League. The first bolt tears the bar in two, the second brings the letters.
        private static int Strike(int i) => (i % 3) switch { 0 => 0x04f5ff, 1 => 0x00ff85, _ => 0xff2882 };

        private void Bolt(float x, float width, int col, float k = 1f, float alpha = 1f, float height = 1f)
        {
            float y = x + width, h = H * height;
            if (width == 0f || Math.Min(x, y) - 34f * k > W + 10f || Math.Max(x, y) + 44f * k < -10f) return;
            g.Poly(col, alpha, stackalloc float[] { x + 44*k, 0, x + 4*k, h*.56f, x + 34*k, h*.44f, x - 34*k, h,
                y - 34*k, h, y + 34*k, h*.44f, y + 4*k, h*.56f, y + 44*k, 0 });
        }

        private void ClipBolt(float x, float end) => g.ClipPoly(stackalloc float[] { x+44, 0, x+4, H*.56f, x+34, H*.44f, x-34, H, end, H, end, 0 });

        private void MotionIsle()
        {
            float mid = W * .5f, o = P(t, .06f, .36f), z = P(t, 4.08f, .32f);
            if (t < .46f)
            {
                float d = OQ(o) * (mid + 60f), x = mid - d, y = mid + d, w = 18f * OC(P(t, 0, .09f)) * (1f - P(t, .3f, .16f));
                if (o > 0f)
                {
                    g.Save();
                    if (x > -44f) g.ClipPoly(stackalloc float[] { x+44, 0, x+4, H*.56f, x+34, H*.44f, x-34, H, y-34, H, y+34, H*.44f, y+4, H*.56f, y+44, 0 });
                    IsleField(); g.Restore();
                }
                for (int q = -1; q <= 1; q += 2) for (int i = 0; i < 3; i++)
                    Bolt(mid + q * (d - i * 13f * Cl(o * 4f)) - w / 2f, w, i == 0 ? White : Strike(i), height: P(t, 0, .06f));
            }
            else if (z <= 0f) IsleField();
            else if (z < 1f)
            {
                for (int q = -1; q <= 1; q += 2)
                {
                    float dx = q * IC(z) * W * .62f, x = mid + dx, end = q < 0 ? -200 : W + 200;
                    g.Save(); ClipBolt(x, end);
                    g.Move(dx, 0); IsleField(); g.Restore();
                    for (int i = 0; i < 3; i++) Bolt(x - q * i * 16f * Cl(z * 3f) - 7f, 14f, Strike(i));
                }
            }
        }

        private void IsleField()
        {
            const int Mint = 0x00ff85;
            m = IO(P(t, 1.28f, .36f));
            g.Rect(0, 0, W, H, 0x37003c);
            float shake = Wob(t - .62f, 60, 7) * 7 + Wob(t - 1.34f, 60, 8) * 6, run = OC(P(t, .2f, 1.4f));
            g.Move(shake, -shake * .5f);
            for (int d = 0; d < 3; d++)
            {
                var (w, gap, speed, col) = d == 0 ? (26, 150, 60, 0x4d0a55) : d == 1 ? (44, 210, 130, 0x5d1166) : (16, 120, 240, 0x7a2a85);
                for (int i = -1; i < 9; i++) Bolt(Mod(i * gap - (t + run * 1.2f) * speed, gap * 9) - 120f, w, col, 1.3f, d == 2 ? .55f * (1f - m * .6f) : 1f);
            }
            Pic("lion", L(W * .76f, W * .66f, P(t, .4f, 3.6f)), H * .62f, H * 1.9f, .55f * P(t, .5f, .3f) * (1f - m * .35f), .06f, 0x6a1b72);
            float s = OC(P(t, .62f, .55f));
            if (s > 0f && s < 1f)
            {
                g.Rect(0, 0, W, H, Mint, (1f - P(t, .62f, .34f)) * .95f);
                for (int q = -1; q <= 1; q += 2) for (int i = 0; i < 3; i++) Bolt(W * .5f + q * (60 + s * W * .62f - i * 26 * s), q * 20, Strike(i));
            }
            if (HasParts)
            {
                float e = OQ(P(t, .3f, .4f)), leap = Sin(m * PI), h = L(L(H * 1.15f, H * 1.42f, IC(P(t, .42f, .2f))) + P(t, .62f, .7f) * 34f, H * .9f, m);
                float x = L(L(-H * .9f, W * .5f, e), W * .145f, m), y = L(H * .56f, H * .5f, m) - leap * H * .3f;
                float r = (1f - e) * -.25f + Wob(t - .62f, 11, 3.5f) * .1f - leap * .2f, mv = 1f - e + leap * .8f;
                if (mv > .03f) for (int i = 3; i > 0; i--) Pic("lion", x + (m > 0f && m < 1f ? 1 : -1) * i * 34 * mv, y, h, .85f * Cl(mv * 2), r, Strike(i - 1));
                Pic("lion", x, y, h, Cl((t - .28f) * 20f), r);
            }
            else Fallback(m);

            if (t > 1.44f) for (int i = 0; i < Word.Length; i++)
            {
                var l = MotionLetter(i); if (l == null) continue;
                float age = t - 1.44f - .6f * (.12f + .15f * l.Index - .01f * Cl(l.Index - 2f)); if (age <= 0f) continue;
                float d = 1f - OQ(Cl(age / .34f)), hop = Bump(t - 3.02f - l.Index * .07f), r = -.6f * d;
                float x = -d * 150f + Sin(r) * l.M / 2f, y = -d * 30f * (i % 2 == 1 ? 1 : -1) + (1f - Cos(r)) * l.M / 2f;
                if (d > 0f) for (int k = 2; k > 0; k--) { l.Col = Strike(i + k); l.Put(x - k * 16f * d * l.Zoom, y, r); }
                l.Col = hop > .35f || age * 4.5f < .5f ? Strike(i + 1) : White; l.Put(x, y - hop * 9f, r, 1f + d * .5f);
            }
            if (t > 1.42f && t < 2.08f)
            {
                float p = P(t, 1.44f, .6f), x = L(W * .26f, W * 1.15f, OQ(p) * .35f + p * .65f);
                for (int i = 0; i < 3; i++) Bolt(x - i * 20, -22, Strike(i), 1.2f);
                Bolt(x, 26, White, 1.2f);
            }
            float edge = OC(P(t, 1.6f, .35f));
            if (edge > 0f)
            {
                float x = W * .287f + Sin(t * 3) * 2;
                g.Save(); g.ClipBox(0, 0, W, H * edge); Bolt(x, 12, Mint, .7f); Bolt(x + 18, 5, 0xff2882, .7f); g.Restore();
            }
            Score();
            float second = P(t, 2.96f, .42f);
            if (second > 0f && second < 1f)
            {
                g.Save(); g.ClipBox(W * .32f, 0, W, H);
                for (int i = 0; i < 3; i++) Bolt(L(W * .3f, W * 1.1f, second) - i * 22, -12, Strike(i), 1f, .8f);
                g.Restore();
            }
        }

        // Champions League. The wave crosses the seats twice, from the ball's two positions.
        private static readonly int[] Spectrum = { 0xff3fa4, 0xffb13d, 0x4dffc3, 0x59d3ff, 0x7f7bff };

        private static int Shade(int a, int b, float p)
        {
            int Channel(int shift) => (int)(L(a >> shift & 255, b >> shift & 255, p) + .5f);
            return Channel(16) << 16 | Channel(8) << 8 | Channel(0);
        }

        private static int Prism(float p)
        {
            float u = Cl(p) * 4; int i = Math.Min(3, (int)u);
            return Shade(Spectrum[i], Spectrum[i + 1], u - i);
        }

        private void NovaLine(int colour, float a, float b, float d, float w) =>
            g.Poly(colour, a, stackalloc float[] { b-w, -10, b+w, -10, d+w, H/2, b+w, H+10, b-w, H+10, d-w, H/2 });

        private void MotionNova()
        {
            const float hit = 1.02f;
            float o = OQ(P(t, 0, .26f)), v = OC(P(t, .16f, .32f)), z = IO(P(t, 4.12f, .22f)), end = IC(P(t, 4.3f, .14f)); if (o <= 0f || end >= 1f) return;
            float hw = W / 2 * o * (1f - end), hh = Math.Max(2.5f, H / 2 * v * (1f - z)), px = W / g.W;
            g.Save();
            bool full = hw >= W / 2 && hh >= H / 2;
            if (!full) g.ClipBox(W / 2 - hw, H / 2 - hh, hw * 2, hh * 2);
            if (!full || !g.LoadField())
            {
                for (int y = 0; y < g.H; y++) g.Dot(0, y * px, W, px, Shade(0x070645, 0x1512a0, (y + .5f) / g.H));
                if (full) g.KeepField();
            }
            m = IO(P(t, 1.4f, .5f));
            float bx = L(W / 2, W * .155f, m), by = L(H * .5f, H * .08f + H * .84f * .241f, m);
            float age = t - hit, wave = age * 900, wave2 = (t - 2.96f) * 820, on = f * Cl((t - .25f) * 5);
            if (on > .003f) for (int r = 0; r < 7; r++) for (int i = 0; i < 46; i++)
            {
                float a = (i + .5f * (r % 2)) / 46f, x = a * W * 1.06f - W * .03f, y = H * (.50f + r * .085f) + Sin(a * PI) * (16 + r * 3) - 18;
                float pulse = Math.Max(age > 0 ? Cl(1f - MathF.Abs(MathF.Abs(x - W * .5f) - wave) / 90) : 0f,
                    t > 2.96f ? Cl(1f - MathF.Abs(MathF.Abs(x - W * .155f) - wave2) / 80) : 0f);
                float b = .3f + .5f * Math.Max(0, Sin(t * 4 + i * 7.3f + r * 4.1f)), size = 3.6f + pulse * 5;
                g.Dot(x - size / 2, y - size / 2 - pulse * 8, size, size, pulse > .12f ? Spectrum[(i + r) % 5] : 0x8fa0ff, on * Cl(b * (1f - m * .6f) + pulse));
            }
            for (int i = 0; i < 5; i++)
            {
                float p = OC(P(t, hit + i * .05f, 1f)); if (p <= 0f) continue;
                for (int s = -1; s <= 1; s += 2)
                {
                    float x = L(W / 2, W * .6f, m) + s * (H * .55f + p * (150 + i * 34) + age * 10);
                    float a = f * (.75f - i * .13f) * (s < 0 ? 1f - m : 1f), b = x - s * 64, d = x + s * 24, w = i % 2 == 1 ? 1.25f : 3.12f;
                    if (a > .002f) NovaLine(Spectrum[(i + 3) % 5], a, b, d, w);
                }
            }

            g.Alpha = f;
            float bh = L(H * 1.16f * (1f + Wob(age, 14, 5) * .12f) + Cl(age, 0f, .45f) * 40, H * .84f * .482f, m);
            if (age > 0f)
            {
                g.Disc(bx, by, bh * .53f * BK(Cl(age / .3f), 2), 0x2023c8, 1f - m);
                for (int i = 0; i < 3; i++)
                {
                    float p = Cl(age / .6f - i * .12f);
                    if (p > 0f && p < 1f) g.Ring(W / 2, H / 2, H * .5f + OC(p) * W * .5f, 12 * (1f - p), Spectrum[i + 2], 1f - p);
                }
            }
            if (m > 0f && m < 1f) for (int i = 4; i > 0; i--)
            {
                float at = IO(P(t - i * .035f, 1.4f, .5f));
                g.Ring(L(W / 2, W * .155f, at), L(H * .5f, by, at), bh * .5f, 3, Spectrum[i], .6f * (1f - MathF.Abs(m * 2 - 1)));
            }
            if (HasParts)
            {
                var logo = Part("ucl"); var stars = Stars;
                if (stars.Length < 5) g.Draw(logo, bx, by, bh, OC(P(t, .26f, .4f)), -m * TAU, -1, .24f, 0, .74f, .482f);
                else
                {
                    g.Alpha = 1f;
                    for (int i = 0; i < stars.Length; i++) NovaStar(stars[i], i, stars.Length, bx, by, bh);
                    g.Alpha = f;
                }
                float ty = OC(P(t, 1.86f, .35f));
                g.Draw(logo, W * .155f, H * .08f + H * .84f * .741f + (1f - ty) * 14, H * .84f * .518f, ty, 0, -1, 0, .482f, 1f, 1f);
            }
            else Fallback(m);
            float edge = OC(P(t, 1.72f, .4f));
            if (edge > 0f)
            {
                g.Save(); g.ClipBox(0, H * (.5f - .32f * edge), W, H * .64f * edge);
                for (int y = 0; y < g.H; y++) g.Dot(W * .305f, y * px, 3f, px, Prism(((y + .5f) / g.H - .18f) / .64f));
                g.Restore();
            }
            if (t > 1.62f) for (int i = 0; i < Word.Length; i++)
            {
                var l = MotionLetter(i); if (l == null) continue;
                float p = OQ(P(t, 1.62f + l.Index * .1f, .55f)); if (p <= 0f) continue;
                float up = Bump(t - 2.96f - (l.X - W * .155f) / 820f, .36f), y = (1f - p) * H * .42f - up * 10;
                if (p < .98f || up > .05f) for (int j = 3; j > 0; j--)
                {
                    l.Col = Spectrum[j]; l.Put(p < .98f ? j * 13 * (1f - p) * l.Zoom : 0f, y + (up > 0f ? j * 3 * up : j * 9 * (1f - p)), a: p < .98f ? .75f * Cl(p * 4) * (1f - p) : .8f * up);
                }
                l.Col = White; l.Put(0, y, a: Cl(p * 3));
            }
            Score(); g.Restore();
            float line = Cl(1f - P(t, .3f, .25f) + P(t, 4.14f, .1f) * (1f - end));
            if (line > 0f) for (float x = W / 2 - hw; x < W / 2 + hw; x += px)
            {
                int col = Prism((x + px / 2 - W / 2 + hw) / (hw * 2));
                g.Dot(x, H / 2 - hh - 1, px, 4, col, line); g.Dot(x, H / 2 + hh - 3, px, 4, col, line);
            }
        }

        private void NovaStar(Star s, int i, int n, float bx, float by, float bh)
        {
            bool last = i == n - 1; int side = i % 2 == 1 ? 1 : -1;
            float start = last ? .72f : .13f + i * (.53f / (n - 1)), p = IO(P(t, start, .34f)), e = IC(P(t, 4f + i * .012f, .26f));
            if (p <= 0f || e >= 1f) return;
            float rot = -m * TAU, cr = Cos(rot), sr = Sin(rot), hx = bx + (s.X * cr - s.Y * sr) * bh, hy = by + (s.X * sr + s.Y * cr) * bh;
            float sx = last ? W * .5f : W * .5f + side * W * (.46f + .1f * (i % 3)), sy = last ? -H * .9f : H * (i % 4 < 2 ? -.35f : 1.3f);
            (float, float) At(float q)
            {
                float r = 1f - q;
                return (r * r * sx + 2 * r * q * W * (.5f - side * .12f) + q * q * hx, r * r * sy + 2 * r * q * H * (i % 4 < 2 ? 1.05f : -.05f) + q * q * hy);
            }
            if (p < 1f) for (int j = 9; j > 0; j--)
            {
                var (ax, ay) = At(Math.Max(0f, p - j * .03f)); var (cx, cy) = At(Math.Max(0f, p - (j - 1) * .03f));
                float len = MathF.Sqrt((cx - ax) * (cx - ax) + (cy - ay) * (cy - ay)); if (len < .01f) continue;
                float a = 1f - j * .1f, r = 1f + a * 6f;
                g.Save(); g.Move(ax, ay); g.Turn(MathF.Atan2(cy - ay, cx - ax)); g.Pill(-r, -r, len + r * 2, r * 2, r, Spectrum[(i + (j >> 1)) % 5], a); g.Restore();
            }
            var (x, y) = At(p);
            g.Draw(s.Shape, x + Cos(s.A) * e * W * .7f, y + Sin(s.A) * e * H * 1.3f,
                s.H * bh * (p < 1f ? L(last ? 2.2f : .7f, 1f, p) : 1f + Wob(t - start - .34f, 18, 8) * .4f), 1f - e, rot + (1f - p) * 3 * side + e * 2);
        }

        // La Liga. Both the field and the name come apart on the same slope.
        private const float LigaSlope = .62f;
        private static readonly int[] LigaOrder = { 3, 0, 6, 2, 8, 4, 1, 7, 5 }, LigaCuts = { 3, 0, 5, 1, 6, 2, 4 };

        private void CutFour(float ax, float ay, float bx, float by, float cx, float cy, float dx, float dy) =>
            g.ClipPoly(stackalloc float[] { ax, ay, bx, by, cx, cy, dx, dy });

        private void MotionLiga()
        {
            const int ink = 0x1b1b1f, shade = 0xe8332f;
            if (t <= 0f || t >= 4.484f) return;
            m = IO(P(t, 1.36f, .42f));
            float w = (W + H * LigaSlope) / 9f;
            bool slices = t < .568f || t > 4.1f;
            if (slices) g.StartLayer();
            if (t > .16f)
            {
                float drift = t + OC(P(t, .2f, 1.5f)) * 3;
                if (t >= 1.16f && t <= 1.34f) g.Rect(0, 0, W, H, White);
                else
                {
                    g.Rect(0, 0, W, H, 0xff4b44);
                    for (int i = -3; i < 12; i++)
                    {
                        bool odd = i % 2 != 0; float x = i * 100 + (drift * 46 * (odd ? 1 : -1) % 200);
                        Sl(x - H * LigaSlope / 2, odd ? 52 : 30, H, H * LigaSlope / 2, odd ? shade : 0xff6a60, 1f - m * .5f);
                    }
                    for (int i = 0; i < 9; i++)
                    {
                        float p = OC(P(t, .8f + Math.Abs(i - 4) * .03f, .24f)), r = IC(P(t, 1.34f + i * .018f, .26f));
                        if (p <= 0f || r >= 1f) continue;
                        float y0 = i % 2 == 0 ? 0f : H * (r > 0f ? r : 1f - p), y1 = i % 2 == 1 ? H : H * (r > 0f ? 1f - r : p);
                        float a = i * w - y0 * LigaSlope, b = i * w - y1 * LigaSlope;
                        Quad(a, y0, a + w + 2.5f, y0, b + w + 2.5f, y1, b, y1, White, 1f);
                    }
                }
                if (HasParts)
                {
                    float fade = Cl((m - .88f) * 9), tint = t < 1.42f ? P(t, .82f, .14f) : 1f - P(t, 1.42f, .2f);
                    if (fade < 1f || tint > 0f)
                    {
                        var logo = Part("liga_s");
                        float h = L(H * 1.16f * (1f + Wob(t - .72f, 16, 6) * .08f) + P(t, .72f, .7f) * 26, H * .92f * .475f, m);
                        float x = L(W / 2, W * .146f, m), y = L(H * .5f, H * .325f, m), span = h * logo.W / logo.H + h * LigaSlope;
                        bool together = t >= .89f && m == 0f;
                        for (int i = 0; i < (together ? 1 : 7); i++)
                        {
                            float p = OQ(P(t, .26f + LigaCuts[i] * .045f, .36f)); if (p <= 0f) continue;
                            g.Save();
                            if (!together)
                            {
                                float d = ((1f - p) * 1.7f + Sin(m * PI) * .2f) * (i % 2 == 1 ? H : -H);
                                float a = x - span / 2 + i * span / 7, b = a + span / 7 + 2, top = y - h / 2, bot = y + h / 2;
                                g.Move(-d * LigaSlope, d); CutFour(a + h * LigaSlope, top, b + h * LigaSlope, top, b, bot, a, bot);
                            }
                            if (tint < 1f) g.Draw(logo, x, y, h, 1f - fade);
                            if (tint > 0f) g.Draw(logo, x, y, h, tint, 0, shade);
                            g.Restore();
                        }
                    }
                    Pic("liga_f", W * .146f, H * .5f, H * .86f * .74f, fade);
                }
                else Fallback(m);
                float edge = OC(P(t, 1.6f, .36f));
                if (edge > 0f)
                {
                    float x = W * .362f, y = H * edge, b = x - H * .4f;
                    Sl(x - y * .2f, 13, y, y * .2f, ink);
                    Quad(b + 20, H, b + 25, H, b + 25 + y * .4f, H - y, b + 20 + y * .4f, H - y, White, 1);
                }
                if (t > 1.68f) for (int i = 0; i < Word.Length; i++)
                {
                    var l = MotionLetter(i); if (l == null) continue;
                    int order = i / 2 + (i % 2 == 0 ? Word.Length / 2 : 0);
                    float step = Math.Min(1f, 3f / Math.Max(1, Word.Length - 1)), age = t - 1.68f - order * .085f * step; if (age <= 0) continue;
                    float p = OQ(Cl(age / .36f)), jump = Bump(t - 2.98f - (Word.Length - 1 - order) * .06f * step, .34f);
                    float move = (1f - p) * H * 1.1f + jump * 16 * l.Zoom;
                    if (move < .01f) { l.Put(); continue; }
                    l.Col = p < .55f ? ink : White;
                    for (int s = -1; s <= 1; s += 2)
                    {
                        g.Save(); g.Move(-s * move * LigaSlope, s * move);
                        float x = l.X + (s < 0 ? 2 : 0), y = l.Y;
                        CutFour(x + 120 * LigaSlope, y - 120, x + s * 130, y - 120, x + s * 130, y + 120, x - 120 * LigaSlope, y + 120);
                        l.Put(); g.Restore();
                    }
                }
                Score();
            }
            if (!slices) return;
            g.EndLayer();
            for (int i = 0; i < 9; i++)
            {
                float start = LigaOrder[i] * .026f, a = OQ(P(t, start, .34f)), b = IC(P(t, 4.1f + LigaOrder[i] * .018f, .24f));
                if (a <= 0f || b >= 1f) continue;
                float d = (1f - a - b) * (i % 2 == 1 ? H : -H) * 1.15f;
                g.Slice(i * w, w + 2.5f, -LigaSlope, -d * LigaSlope, d, _s.Back, i % 3 == 0 ? ink : i % 3 == 1 ? White : shade, 1f - P(t, start + .16f, .2f));
            }
        }

        // Bundesliga. The ball dents the net, then stamps the word from right to left.
        private static readonly float[] RunIn = { .06f, 0, .1f, .03f, .12f, .05f, .09f }, RunOut = { .03f, .06f, 0, .05f, .02f, .07f, .04f };
        private static readonly int[] RunTips = { White, 0x1a1a1c, White, 0xf0434b, White, 0x1a1a1c, 0xf0434b };

        private void AddBand(float a, float b, float y, float end) => g.AddClip(stackalloc float[] { a, y, b, y, b, end, a, end });

        private void MotionBund()
        {
            if (t <= 0f || t >= 4.47f) return;
            bool bands = t < .42f || t > 4.2f;
            float z = IC(P(t, 4.02f, .2f)), home = W * .135f + H * .336f, radius = H * .083f + z * W;
            if (bands)
            {
                g.Save(); g.BeginClip();
                for (int i = 0; i < 7; i++)
                {
                    float a = IC(P(t, 4.2f + RunOut[i], .2f)) * W, b = OC(P(t, RunIn[i], .3f)) * W, y = i * H / 7 - .5f, end = y + H / 7 + 1;
                    if (b > a) AddBand(a, b, y, end);
                }
                g.EndClip();
            }
            if (radius > W - home + 20f) g.Rect(0, 0, W, H, White);
            else
            {
                g.Rect(0, 0, W, H, 0xd3010c);
                m = IO(P(t, 1.12f, .42f));
                float cam = IO(P(t, .66f, .3f)) * (1f - m), speed = t < .72f ? t * 900 : .72f * 900 + (t - .72f) * 140;
                g.Save(); g.Move(-cam * W * .16f, 0);
                for (int i = 0; i < 12; i++)
                {
                    float x = W + 260 - (speed * (.5f + i % 4 * .17f) + i * 173) % (W + 520);
                    g.Rect(x, i * .618f % 1f * H, 90 + i % 5 * 50, i % 3 != 0 ? 8 : 4, i % 3 != 0 ? 0xa80009 : 0xf0434b, 1f - m * .45f);
                }
                float nx = L(W * .8f, W * .9f, m) + cam * W * .05f, ny = H * .42f;
                BundNet(nx, ny, cam);
                float run = OC(P(t, .16f, .46f)), h = L(H * 1.08f + P(t, .72f, .4f) * 14, H * .6f, m);
                float px = L(L(-W * .3f, W * .36f, run), W * .135f, m), py = L(H * .54f, H * .39f, m) - MathF.Abs(Sin(run * PI * 3)) * 14 * (1f - run);
                float pr = (1f - m) * (t < .72f ? -.2f * Sin(P(t, .5f, .22f) * PI * .5f) : L(-.2f, .07f, BK(P(t, .72f, .16f), 2)));
                if (HasParts)
                {
                    float v = 1f - run + (m > 0f && m < 1f ? .5f : 0f);
                    if (v > .02f) for (int i = 3; i > 0; i--) Pic("bund_p", px - i * 40 * v * (m > 0f ? -1 : 1), py, h, .55f, pr, i % 2 == 1 ? 0x8f0008 : 0xff7a80);
                    Pic("bund_p", px, py, h, 1, pr);
                }
                else Fallback(m);
                BundBall(px + h * .62f, nx + W * .09f, ny, home);
                g.Restore();
                float name = OC(P(t, 1.86f, .34f));
                if (HasParts) Text("BUNDESLIGA", W * .142f, H * .89f + (1f - name) * 12, new Type("fg", 23f), White, name, .5f);
                float q = OC(P(t, 1.6f, .4f));
                if (q > 0f) { Sl(W * .283f, 11, H * q, 24 * q, White, q); Sl(W * .283f + 17, 5, H * q, 24 * q, 0x1a1a1c, q); }
                Score();
                if (z > 0f) g.Disc(home, H * .385f, radius, White);
            }
            if (bands) g.Restore();
            if (t < .42f) for (int i = 0; i < 7; i++)
            {
                float p = OC(P(t, RunIn[i], .3f));
                if (p > 0f && p < 1f) g.Rect(W * p - 110, i * H / 7 - .5f, 110, H / 7 + 1, RunTips[i]);
            }
        }

        private void BundNet(float nx, float ny, float cam)
        {
            float a = OC(P(t, .34f, .3f)) * (1f - m * .55f); if (a <= 0f) return;
            float hit = t - .98f, dent = (hit > 0 ? MathF.Exp(-hit * 3.2f) * Cos(hit * 11) * 90 : 0f) + Wob(t - 3, 14, 4) * 26;
            float X(float at, float v)
            {
                float dy = (-10 + v * (H + 20) - ny) / 70, dx = (at - .35f) / .32f;
                return nx + at * W * .36f + dent * MathF.Exp(-dy * dy - dx * dx) + Sin(t * 2 + v * 5 + at * 3) * 2;
            }
            Span<float> strand = stackalloc float[44];
            for (int i = 0; i <= 9; i++)
            {
                if (nx + i * W * .04f - MathF.Abs(dent) > W + cam * W * .16f + 4) break;
                for (int j = 0; j <= 10; j++)
                {
                    float x = X(i / 9f, j * .1f), y = -10 + j * .1f * (H + 20);
                    strand[2*j] = x - 1; strand[2*j+1] = y; strand[42-2*j] = x + 1; strand[43-2*j] = y;
                }
                g.Poly(0xffb3b7, a, strand);
            }
            for (int i = 1; i < 7; i++)
            {
                float v = i / 7f, x = X(0, v); g.Rect(x, -11 + v * (H + 20), X(1, v) - x, 2, 0xffb3b7, a);
            }
            g.Rect(nx - 9, -5, 9, H + 10, White, a);
        }

        private void BundBall(float foot, float net, float ny, float home)
        {
            void Ball(float x, float y, float h, float alpha, float angle = 0f)
            {
                if (Part("bund_b") is { } b) g.Draw(b, x, y, h, alpha, angle); else g.Disc(x, y, h / 2, White, alpha);
            }
            float bx, by, bh = H * .35f;
            if (t < .72f) { bx = L(W * .62f, foot, OC(P(t, .2f, .4f))); by = H * .52f; }
            else if (t < .98f)
            {
                float p = (t - .72f) / .26f;
                bx = L(W * .36f + H * .67f, net, p); by = L(H * .52f, ny, p) - Sin(p * PI) * 20;
                for (int i = 1; i < 8; i++) Ball(bx - i * 30 * p, by, bh * (1f - i * .09f), .5f - i * .06f);
            }
            else if (t < 1.08f) { bx = net + Sin((t - .98f) * 10 * PI) * 30; by = ny; }
            else
            {
                float from = 1.08f, to = 1.92f, ax = net, ay = ny, cx = home, cy = H * .385f;
                int n = Word.Length;
                for (int i = n - 1; i >= 0; i--)
                {
                    var l = MotionLetter(i); if (l == null) continue;
                    float index = (n - 1 - i) * 3f / Math.Max(1, n - 1), at = 1.26f + index * .14f, age = t - at;
                    if (age <= 0f) { to = at; cx = l.X; cy = l.Y; break; }
                    from = at; ax = l.X; ay = l.Y;
                }
                bool last = to == 1.92f; float p = P(t, from, to - from);
                bx = L(ax, cx, p); by = L(ay, cy, p) - Sin(p * PI) * (last ? 60 : 46);
                bh = L(H * .3f, H * .166f, last ? p : 0f);
                if (t < 1.92f) for (int j = 1; j < 4; j++) Ball(bx + j * 20, by + j * 3, bh * (1f - j * .12f), .35f - j * .08f);
                else by = cy - MathF.Abs(Wob(t - 1.92f, 12, 5)) * 14;
                for (int i = 0; i < n; i++)
                {
                    var l = MotionLetter(i); if (l == null) continue;
                    float index = (n - 1 - i) * 3f / Math.Max(1, n - 1), age = t - 1.26f - index * .14f; if (age <= 0f) continue;
                    float s = 1f + Wob(age, 20, 7) * .9f, jump = Bump(t - 3f - index * .06f), scale = Cl(age / .09f), ring = Cl(age / .3f);
                    if (ring < 1f) g.Ring(l.X, l.Y, (30 + OC(ring) * 56) * l.Zoom, 10 * (1 - ring) * l.Zoom, White, 1 - ring);
                    l.Put(jump * 10 * l.Zoom, (1f - scale * s) * l.M / 2, sx: scale * (2f - s), sy: scale * s);
                }
            }
            Ball(bx, by, bh, HasParts ? 1f : 1f - P(t, 1.76f, .16f), t * 10);
        }

        // Serie A. The stones turn over in waves, first from the middle, then from the sides.
        private static readonly int[] Stones = { 0x0a1a5c, 0x0f2a86, 0x1a55d8, 0x1fb6ff, 0x5fe0ff };

        private void MotionSeri()
        {
            const int ground = 0x06103f;
            if (t <= 0f || t >= 4.478f) return;
            m = IO(P(t, 1.38f, .42f));
            float h = H / 3, w = h * 1.16f;
            bool solid = t >= .55f && t <= 4.04f;
            if (solid) g.Rect(0, 0, W, H, ground);
            for (int r = 0; r < 3; r++) for (int i = -1; i * w / 2 < W; i++)
            {
                float x = i * w / 2, y = r * h, cx = x + w / 2, dx = cx - W / 2, dy = y + h / 2 - H / 2;
                float d = MathF.Sqrt(dx * dx + dy * dy * 1.44f) / W, p = P(t, d * .42f, .3f), z = P(t, 4.06f + (.55f - d) * .36f, .22f);
                if (p <= 0f || z >= 1f) continue;
                float s = Math.Min(OC(p), 1f - IC(z)); if (s <= .01f) continue;
                float flash = .72f * Bump(t - .86f - MathF.Sqrt(dx * dx + dy * dy) / W * .75f, .42f);
                flash = Math.Max(flash, .42f * Math.Max(Bump(t - 2.94f - x / W * .45f, .42f), Bump(t - 1.42f - (1f - x / W) * .35f, .42f)));
                int col = p < 1f ? Stones[4 - Math.Min(3, (int)(p * 4))] : flash > .12f ? Stones[Math.Min(4, 1 + (int)(flash * 3.6f))]
                    : Sin(t * 1.7f - i * .5f - r * 1.4f) > .44f ? 0x0d2272 : (i + r) % 3 != 0 ? ground : 0x09164f;
                if (solid && col == ground) continue;
                bool up = (i + r) % 2 == 0;
                float k = w / 2 * s + .6f, bottom = up ? y + h + .5f : y - .5f;
                Tri(cx - k, bottom, cx + k, bottom, cx, up ? y - .5f : y + h + .5f, col, 1f);
            }
            g.Alpha = 1f - P(t, 4f, .14f); if (g.Alpha <= 0f) return;
            if (HasParts) SeriGem(); else Fallback(m);
            for (int i = 0; i < 3; i++)
            {
                float p = P(t, .86f + i * .06f, .5f); if (p <= 0f || p >= 1f) continue;
                float rad = H * .55f + OC(p) * W * .5f, mid = W / 2, top = H / 2 - rad, low = H / 2 + rad * .7f;
                float edge = 6f * (1f - p), offset = edge * 1.16f;
                for (int q = -1; q <= 1; q += 2)
                    Quad(mid - offset, top, mid + offset, top, mid + q * rad + offset, low, mid + q * rad - offset, low, Stones[4 - i], 1f - p);
                if (low - edge < H) g.Rect(mid - rad, low - edge, rad * 2, edge * 2, Stones[4 - i], 1f - p);
            }
            if (HasParts) Name("seri_t", .83f, .2f);
            _s.Side();
            if (t > 1.72f) for (int i = 0; i < Word.Length; i++)
            {
                var l = MotionLetter(i); if (l == null) continue;
                float age = t - 1.72f - l.Index * .1f; if (age <= 0f) continue;
                float p = Cl(age / .46f), turn = Cos((1f - OC(p)) * PI * 1.5f) * Cos(P(t, 2.94f + l.X / W * .45f, .4f) * TAU);
                l.Col = turn < 0f ? 0x1fb6ff : p < .6f ? 0x5fe0ff : White; l.Put(sx: Math.Max(.05f, MathF.Abs(turn)));
            }
            Score();
        }

        private void SeriGem()
        {
            var logo = Part("seri_s");
            float h = L(H * 1.22f * (1f + Wob(t - .86f, 16, 6) * .1f) + P(t, .86f, .6f) * 24, H * .62f, m);
            float w = h * logo.W / logo.H, x = L(W / 2, W * .148f, m), y = L(H * .5f, H * .37f, m), turn = Cos(IO(P(t, 1.34f, .5f)) * TAU);
            if (t >= .9f)
            {
                g.Save(); g.Move(x, y); g.Size(Math.Max(.04f, MathF.Abs(turn)), 1f);
                g.Draw(logo, 0, 0, h); if (turn < 0) g.Draw(logo, 0, 0, h, .8f, 0, 0x5fe0ff);
                g.Restore(); return;
            }
            for (int pass = 1; pass >= 0; pass--) for (int i = 0; i < 4; i++)
            {
                float delay = i == 0 ? 0 : i == 1 ? .1f : i == 2 ? .18f : .06f;
                float e = OQ(P(t - pass * .04f, .3f + delay, .42f)), d = 1f - e;
                if (t < .3f + i * .03f || pass == 1 && e > .995f) continue;
                int side = i % 2 == 0 ? -1 : 1;
                g.Save(); g.Move(x + side * d * W * .55f, y + (i < 2 ? -.6f : .7f) * d * H * .9f); g.Turn(d * side * 2.4f); g.Size(Math.Max(.1f, MathF.Abs(Cos(d * 5))), 1f);
                float edge = side * w * .612f, top = (i < 2 ? -.612f : .612f) * h;
                CutFour(edge, top, 0, top, 0, -.102f * h, edge, .204f * h);
                g.Draw(logo, 0, 0, h, 1, 0, pass == 1 ? 0x1fb6ff : -1); g.Restore();
            }
        }

        // Where only the cup survived, spread its ink to keep the ribbons out of the fine lines.
        private static readonly System.Runtime.CompilerServices.ConditionalWeakTable<GoalBarInk.Shape, GoalBarInk.Shape> Linings = new();
        private GoalBarInk.Shape _lining;
        private static GoalBarInk.Shape CupLining(GoalBarInk.Shape cup)
        {
            int level = 0;
            while (level + 1 < cup.Steps.Count && cup.Steps[level].H > 600) level++;
            var (w, h, ink, _) = cup.Steps[level];
            var white = new byte[w * h];
            for (int i = 0; i < 16; i++)
            {
                int dx = (int)MathF.Round(Cos(i * TAU / 16) * w * .01f), dy = (int)MathF.Round(Sin(i * TAU / 16) * h * .01f);
                for (int y = Math.Max(0, dy); y < Math.Min(h, h + dy); y++)
                {
                    bool top = y < h * .6f;
                    int left = Math.Max(dx, (int)(w * (top ? .335f : .2f))), right = Math.Min(w + dx, (int)(w * (top ? .66f : .8f)));
                    for (int x = left; x < right; x++)
                    {
                        int at = y * w + x;
                        white[at] = Math.Max(white[at], ink[at - dy * w - dx]);
                    }
                }
            }
            return new GoalBarInk.Shape(w, h, white);
        }

        // FA Cup. The outer folds form the window for the ribbons, badge and bunting.
        private void MotionFacup()
        {
            const int red = 0xd5101f, dark = 0xa50c18, pale = 0xff6b74;
            float start = OQ(P(t, 0, .5f)) * .6f + P(t, 0, .4f) * .4f, close = IC(P(t, 4.06f, .4f));
            float loose = 1f - P(t, .3f, .5f) + P(t, 3.98f, .3f), x0 = close * (W + 200) - 48, x1 = L(-40, W + 60, start);
            if (x1 <= x0 || x0 >= W) return;
            float Fold(float x, float k = 0) => loose * Sin(x * .0125f - t * 13 + k) * 30 * Cl(.35f + x / W);
            void Cloth(float top, float height, int col, bool clip)
            {
                Span<float> path = stackalloc float[256]; int n = 0;
                for (float x = x0; x <= x1 + 1; x += 16) { path[n++] = x; path[n++] = top + Fold(x) + loose * 18; }
                for (float x = x1; x >= x0 - 1; x -= 16) { path[n++] = x; path[n++] = top + height + Fold(x, .35f) - loose * 18; }
                g.Poly(col, 1f, path[..n]); if (clip) g.ClipPoly(path[..n]);
            }
            if (loose > 0f) { Cloth(10, H - 6, dark, false); Cloth(-1, H + 2, White, true); }
            else g.Rect(0, 0, W, H, White);
            m = IO(P(t, 1.4f, .48f));
            float drop = BK(P(t, .34f, .46f), 1.4f), sway = Wob(t - .5f, 6.4f, 1.1f) * .2f;
            float h = L(H * 1.24f + P(t, .7f, .9f) * 26, H * 1.13f, m), lx = L(W / 2, W * .17f, m), ly = L(L(-H * 1.1f, H * .475f, drop), H * .47f, m);
            float q = OC(P(t, 1.44f, .5f)), edge = L(W + 90, W * .345f, q);
            g.Save(); g.ClipBox(0, 0, edge + 60, H);
            for (int i = 0; i < 9; i++) Sl((i * 120 + t * 150) % (W + 240) - 120, 20 + Sin(t * 2 + i) * 8, H, 34, 0xf6dcde, (1f - m * .3f) * .9f);
            g.Move(lx, -H * .6f); g.Turn(sway * (1f - m)); g.Move(-lx, H * .6f);
            void Ribbon(float y0, float y1, float p, int direction, int col, float alpha)
            {
                if (p <= 0f || alpha <= 0f) return;
                g.Save(); g.Move(lx, ly); g.Turn(-.211f);
                Span<float> path = stackalloc float[124];
                for (int i = 0; i <= 30; i++)
                {
                    float x = W * 1.2f * (2 * p * i / 30 - 1f) * direction, wave = (9 * (1f - m) + 3) * Cl(MathF.Abs(x) / 160), a = x * .012f + t * 5;
                    path[i*2] = x; path[i*2+1] = y0 * h / 1000 + Sin(a) * wave;
                    path[122-i*2] = x; path[123-i*2] = y1 * h / 1000 + Sin(a + .4f) * wave;
                }
                g.Poly(col, alpha, path); g.Restore();
            }
            Ribbon(-128, 119, OC(P(t, .3f, .42f)), 1, red, 1);
            Ribbon(-222, -172, OC(P(t, .44f, .5f)), -1, pale, 1f - m);
            Ribbon(163, 213, OC(P(t, .52f, .5f)), -1, dark, 1f - m);
            if (m < 1f) for (int i = 0; i < 30; i++)
            {
                float age = t - .6f - (i % 4) * .02f; if (age <= 0) break;
                float angle = i * 2.4f, speed = 230 + i % 5 * 90, x = lx + Cos(angle) * speed * OC(Cl(age / 1.1f)) * 1.5f;
                if (MathF.Abs(x - lx) < h * .27f) continue;
                float y = ly - 20 + Sin(angle) * speed * .5f * OC(Cl(age / .8f)) + age * age * 70, s = MathF.Abs(Cos(age * 7 + i));
                g.Save(); g.Move(x, y); g.Turn(angle + age * 4); g.Rect(-13, -4 * s - 1, 26, 8 * s + 2, i % 3 == 0 ? red : i % 3 == 1 ? dark : pale, 1f - m); g.Restore();
            }
            if (HasParts)
            {
                var cup = Part("fa");
                _lining ??= Part("fab") ?? Linings.GetValue(cup, CupLining);
                g.Draw(_lining, lx, ly, h, 1f, 0f, White); g.Draw(cup, lx, ly, h, 1f, 0f, red);
            }
            else Fallback(m);
            g.Restore();
            if (q > 0f) CupCloth(edge);
        }

        private void CupCloth(float edge)
        {
            Span<float> path = stackalloc float[200]; int n = 0;
            for (int y = 0; y <= H; y += 12)
            {
                float x = edge + 30 - 60 * y / H + Sin(y * .03f + t * 9) * 22 * (1f - P(t, 1.7f, .7f)) + Sin(y * .025f + t * 2.4f) * 3;
                path[n++] = x; path[n++] = y;
            }
            for (int i = 0; i < n; i += 2) { path[n+i] = path[n-i-2] - 14; path[n+i+1] = path[n-i-1]; }
            g.Poly(White, 1f, path[..(2*n)]);
            path[n++] = W + 90; path[n++] = H; path[n++] = W + 90; path[n++] = 0;
            g.ClipPoly(path[..n]); g.Rect(0, 0, W, H, 0xd5101f);
            for (int i = 0; i < 6; i++)
            {
                float at = (i * 130 + t * 70) % (W * .8f) + W * .3f; n = 0;
                for (int y = -10; y <= H + 10; y += 14)
                {
                    path[n++] = at - y * .26f + Sin(y * .022f + t * 2 + i) * 10 - 8;
                    path[n++] = y;
                }
                for (int j = 0; j < n; j += 2) { path[n+j] = path[n-j-2] + 16; path[n+j+1] = path[n-j-1]; }
                g.Poly(0xa50c18, .55f, path[..(2*n)]);
            }
            float gust = P(t, 2.94f, .7f);
            if (gust > 0f && gust < 1f)
            {
                float at = L(W * .25f, W + 110, IO(gust)); n = 0;
                for (int y = -5; y <= H + 5; y += 12) { path[n++] = at - y * .26f + Sin(y * .03f + t * 8) * 8; path[n++] = y; }
                for (float y = H + 5; y >= -5; y -= 12) { path[n++] = at + 34 - y * .26f + Sin(y * .03f + t * 8) * 8; path[n++] = y; }
                g.Poly(0xff6b74, .75f, path[..n]);
            }
            if (t <= 1.6f) return;
            float pull = 1f - OQ(P(t, 1.62f, .62f));
            float Cord(float x) => H * .055f + Sin(Cl((x / W - .36f) / .62f) * PI) * 12 + pull * Sin(x * .02f - t * 10) * 16;
            n = 0;
            for (float x = W * .33f; x <= W + 10; x += 12) { path[n++] = x; path[n++] = Cord(x) - 1.5f; }
            for (int j = 0; j < n; j += 2) { path[n+j] = path[n-j-2]; path[n+j+1] = path[n-j-1] + 3; }
            g.Poly(0xffd9dc, 1f, path[..(2*n)]);
            if (t >= 1.62f) for (int i = 0; i < Word.Length; i++)
            {
                var l = MotionLetter(i); if (l == null) continue;
                float x = l.X + pull * W * .75f * (1f + l.Index * .12f), age = t - 1.62f - l.Index * .03f;
                float r = Sin(age * 7.5f - l.Index * .5f) * .42f * MathF.Exp(-age * 2.6f) + Wob(t - 2.98f - (l.X / W - .34f) * .75f, 9, 3) * .22f;
                float y = Cord(x), w = 17f * l.Zoom;
                g.Save(); g.Move(x, y); g.Turn(r);
                Quad(-w, -1, w, -1, 9 * l.Zoom, 11, -9 * l.Zoom, 11, White, 1f);
                l.Put(-l.X, 2 - y); g.Restore();
            }
            Score();
        }
    }
}
