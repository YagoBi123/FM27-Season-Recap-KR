using System;
using ImagePart = SeasonReview.BoardArt.MotionSource;

namespace SeasonReview
{
    internal sealed partial class BoardArt
    {
        // All coordinates are local to the changing rectangle. A figure can be a single digit.
        // Moving the clip together with its image keeps each strip registered with the still.
        internal static int Wipe(MotionLayer[] dst, string id, MotionKind kind, float t, float w, float h, bool reduced)
        {
            if (dst == null || dst.Length == 0 || !(w > 0f && h > 0f)) return 0;
            if (!(t >= 0f)) t = 0f;
            var plan = new WipePlan(dst, w, h, kind);
            plan.Play(id, kind, t, reduced);
            return plan.Count;
        }

        // A value type with a caller-owned buffer. No iterators, callbacks, paths or temporary arrays.
        private struct WipePlan
        {
            private readonly MotionLayer[] _layers;
            private readonly float _w, _h, _unit;
            private readonly bool _small, _digit, _opening;
            private ImagePart _a, _b;
            internal int Count;

            internal WipePlan(MotionLayer[] layers, float w, float h, MotionKind kind)
            {
                _layers = layers;
                _w = w;
                _h = h;
                _unit = Math.Min(1f, Math.Min(h / 80f, w / 130f));
                _opening = kind == MotionKind.Open;
                _digit = kind == MotionKind.Figure;
                _small = _digit || kind == MotionKind.Voice;
                _a = ImagePart.Old;
                _b = ImagePart.New;
                Count = 0;
            }

            private static float Cube(float x) => x * x * x;
            private static float Smooth(float x) => x < .5f ? 4f * Cube(x) : 1f - 4f * Cube(1f - x);
            private static float Quick(float x)
            {
                float v = 1f - x;
                return 1f - Cube(v) * v * v;
            }

            private void Put(ImagePart src, float x, float y, float w, float h,
                float dx = 0f, float dy = 0f, float sx = 1f, float sy = 1f, float alpha = 1f, float angle = 0f, int ink = 0xffffff)
            {
                if (Count >= _layers.Length || w <= .001f || h <= .001f || alpha <= .001f ||
                    (_opening && src == ImagePart.Old)) return;
                _layers[Count++] = new MotionLayer(src, x, y, w, h, dx, dy, sx, sy, Clamp(alpha), angle, ink);
            }

            private void Full(ImagePart src, float alpha = 1f) => Put(src, 0f, 0f, _w, _h, alpha: alpha);

            private void Paint(float x, float y, float w, float h, int ink, float alpha = 1f, float angle = 0f)
            {
                if (angle == 0f)
                {
                    float right = Math.Min(x + w, _w), bottom = Math.Min(y + h, _h);
                    x = Math.Max(x, 0f);
                    y = Math.Max(y, 0f);
                    w = right - x;
                    h = bottom - y;
                }
                Put(ImagePart.Fill, x, y, w, h, alpha: alpha, ink: ink, angle: angle);
            }

            // A sloping stroke, still only one transformed rectangle. The parent clips its ends.
            private void Stroke(float x0, float y0, float x1, float y1, float width, int ink, float alpha)
            {
                float dx = x1 - x0, dy = y1 - y0;
                if (Math.Max(x0, x1) < -width || Math.Min(x0, x1) > _w + width ||
                    Math.Max(y0, y1) < -width || Math.Min(y0, y1) > _h + width) return;
                float length = MathF.Sqrt(dx * dx + dy * dy) + .6f;
                float angle = MathF.Atan2(dy, dx) * (180f / MathF.PI);
                Paint((x0 + x1 - length) * .5f, (y0 + y1 - width) * .5f, length, width, ink, alpha, angle);
            }

            private void SplitX(float x, float y, float height)
            {
                x = Math.Clamp(x, 0f, _w);
                Put(_a, x, y, _w - x, height);
                Put(_b, 0f, y, x, height);
            }

            private void Fade(float p)
            {
                Full(_a, 1f - p);
                Full(_b, p);
            }

            internal void Play(string id, MotionKind kind, float t, bool reduced)
            {
                float wait = kind == MotionKind.Voice ? .1f : 0f;
                float end = kind switch
                {
                    MotionKind.Open => 1.07f, MotionKind.Goal => .92f,
                    MotionKind.Figure => .55f, MotionKind.Voice => .50f, _ => .42f
                };
                if (t >= end) { Full(ImagePart.New); return; }
                if (t <= wait) { Full(ImagePart.Old); return; }

                float p = (t - wait) / (end - wait);
                if (reduced || id is not ("isle" or "nova" or "liga" or "bund" or "seri" or "facup" or "roar" or "road" or
                    "lcup" or "shield" or "copa" or "sce" or "coppa" or "sci" or "pokal" or "dsc"))
                {
                    Fade(p);
                    return;
                }

                // Open: a blank plate becomes the cover, then the first page. A goal starts with
                // the page already showing. Only these two events borrow the cover and its flyer.
                bool goal = kind == MotionKind.Goal;
                if (_opening || goal)
                {
                    float reveal = _opening ? .52f : .50f;
                    if (t < reveal)
                    {
                        _b = ImagePart.Cover;
                        p = _opening ? Clamp((t - .12f) / .42f) : Clamp(t / .30f);
                    }
                    else
                    {
                        _a = ImagePart.Cover;
                        p = (t - reveal) / (end - reveal);
                    }
                }

                if (p <= 0f) Full(_a);
                else if (p >= 1f) Full(_b);
                else switch (id)
                {
                    case "isle": Lightning(p); break;
                    case "nova": Orbit(p, false); break;
                    case "liga": Alternating(p); break;
                    case "bund": Sprint(p); break;
                    case "seri": Tiles(p, false); break;
                    case "facup": Fabric(p); break;
                    case "roar": Octagon(p); break;
                    case "road": Combination(p); break;
                    case "lcup": Gates(p); break;
                    case "shield": Silver(p); break;
                    case "copa": Tide(p); break;
                    case "sce": Meeting(p); break;
                    case "coppa": Tricolour(p); break;
                    case "sci": Tiles(p, true); break;
                    case "pokal": Orbit(p, true); break;
                    case "dsc": Flaps(p); break;
                }

                if (_opening || goal)
                {
                    float flight = _opening ? (t - .10f) / .74f : (t - .04f) / .80f;
                    if (flight > 0f && flight < 1f) Flyer(id, flight);
                }
            }

            // A stepped clip under three connected chevrons. At most 3 × (two pictures + three strokes).
            private void Lightning(float p)
            {
                int n = _small ? 1 : 3;
                float k = _unit, x = -_h * .35f + (_w + _h * .7f) * Out(p);
                float a = Clamp(p * 10f) * Clamp((1f - p) * 8f);
                for (int j = 0; j < n; j++)
                {
                    float y0 = _h * j / n, y1 = _h * (j + 1) / n, zig = ((j & 1) == 0 ? 1f : -1f) * 10f * k;
                    float x0 = x + (_h * .5f - y0) * .45f + zig;
                    float x1 = x + (_h * .5f - y1) * .45f - zig;
                    SplitX((x0 + x1) * .5f, y0, y1 - y0);
                    Stroke(x0 - 7f * k, y0, x1 - 7f * k, y1, 5f * k, 0xe90052, a);
                    Stroke(x0 + 7f * k, y0, x1 + 7f * k, y1, 6f * k, 0x04f5ff, a);
                    Stroke(x0, y0, x1, y1, 4.5f * k, 0xffffff, a);
                }
            }

            // The Champions League bow travels across the plate. Pokal rings expand from its left.
            private void Orbit(float p, bool gold)
            {
                float k = _unit, mid = _h * .5f;
                float r = gold ? MathF.Sqrt(_w * _w + _h * _h) * 1.12f * Smooth(p) : _h * 2.2f;
                if (gold && _digit)
                {
                    RevealCentre(r, 2f * k, 0xe9c468, 1f - p);
                    return;
                }
                float cx = gold ? 0f : -r - _h * .7f + (_w + 1.5f * _h) * (.75f * Quick(p) + .25f * Smooth(p));
                int n = _small ? 1 : 3;
                for (int j = 0; j < n; j++)
                {
                    float y0 = _h * j / n, y1 = _h * (j + 1) / n;
                    float side0 = y0 - mid, side1 = y1 - mid, centre = (side0 + side1) / 2f;
                    float x = cx + MathF.Sqrt(Math.Max(0f, r * r - centre * centre));
                    SplitX(x, y0, y1 - y0);
                    if (Math.Abs(centre) >= r) continue;
                    float x0 = cx + MathF.Sqrt(Math.Max(0f, r * r - side0 * side0));
                    float x1 = cx + MathF.Sqrt(Math.Max(0f, r * r - side1 * side1));
                    float a = gold ? Clamp(8f * (1f - p)) : 1f - p;
                    float d = k * (gold ? 25f : 10f);
                    Stroke(x0, y0, x1, y1, (gold ? 10f : 3.4f) * k, gold ? 0xe9c468 : 0xffffff, a);
                    Stroke(x0 - d, y0, x1 - d, y1, (gold ? 6f : 2.4f) * k, gold ? 0xfff0b8 : 0x7ff0ff, 1f - p);
                    Stroke(x0 - 2f * d, y0, x1 - 2f * d, y1, (gold ? 4f : 2f) * k, gold ? 0xb58a31 : 0xff5fd2, 1f - p);
                }
            }

            // La Liga panels enter from opposite ends. Both clips share one translation boundary.
            private void Alternating(float p)
            {
                int n = _small ? 2 : 5;
                for (int i = 0; i < n; i++)
                {
                    float x = _w * i / n, width = _w * (i + 1) / n - x;
                    float q = Clamp((p - (i + 1) * .38f / (n + 2)) / .62f);
                    float e = Quick(q), d = (i & 1) == 0 ? _h : -_h;
                    if (e < 1f) Put(_a, x, 0f, width, _h, dy: d * e);
                    if (e > 0f) Put(_b, x, 0f, width, _h, dy: d * (e - 1f));
                    if (i > 0 && q > 0f && q < 1f)
                    {
                        int ink = i % 3 == 1 ? 0xff4b44 : i % 3 == 2 ? 0xffb000 : 0x0f0e1c;
                        Stroke(x + .14f * _h, 0, x - .14f * _h, _h, 5f * _unit, ink, MathF.Sin(q * MathF.PI));
                    }
                }
            }

            private void Sprint(float p)
            {
                if (_digit)
                {
                    float y = _h * Quick(p);
                    Put(_a, 0f, 0f, _w, _h, dy: -y);
                    Put(_b, 0f, 0f, _w, _h, dy: _h - y);
                    return;
                }
                int n = _small ? 2 : 4;
                for (int i = 0; i < n; i++)
                {
                    float y = _h * i / n, h = _h * (i + 1) / n - y;
                    float q = Clamp((p - i * .05f) / (1f - n * .05f)), e = Quick(q);
                    float front = _w * 1.04f * (1f - e), length = _w * .8f * (1f - q);
                    Put(_a, 0f, y, _w, h, dx: -_w * .52f * e, alpha: 1f - Clamp(2.2f * q));
                    if (q > 0f) Put(_b, 0f, y, _w, h, dx: front);
                    if (q <= 0f || q >= 1f || (_small && i != 0)) continue;
                    Paint(front - length, y + h * .2f, length, h * .17f, 0xd3010c);
                    if (!_small) Paint(front - length * .68f, y + h * .6f, length * .68f, h * .1f, (i & 1) == 0 ? 0xffffff : 0x3a3b3e);
                }
            }

            // Serie A fans across two rows. Supercoppa fans from the centre out in gold and navy.
            private void Tiles(float p, bool centre)
            {
                int rows = _small || centre ? 1 : 2, n = _small ? 2 : 8 / rows;
                for (int j = 0; j < rows; j++) for (int i = 0; i < n; i++)
                {
                    float x = _w * i / n, w = _w * (i + 1) / n - x;
                    float y = _h * j / rows, h = _h * (j + 1) / rows - y;
                    float delay = centre ? Math.Abs(i - (n - 1) * .5f) * .7f / n : (i + j * .7f) * .5f / (n + rows);
                    float q = Smooth(Clamp((p - delay) / (centre ? .62f : .50f)));
                    float s = Math.Max(.018f, Math.Abs(MathF.Cos(q * MathF.PI)));
                    Put(q < .5f ? _a : _b, x, y, w, h, sx: s);
                    int ink = centre ? ((i & 1) == 0 ? 0x0a1a3c : 0xcba75c) : ((i & 1) == 0 ? 0x0a3fae : 0x1a4fd0);
                    Paint(x + w * (1f - s) * .5f, y, w * s, h, ink, .9f * (1f - s));
                }
            }

            private void Fabric(float p)
            {
                float x = -8f * _unit + (_w + 24f * _unit) * Out(p);
                float edge = Math.Clamp(x, 0f, _w);
                Put(_a, edge, 0f, _w - edge, _h);
                int n = _small ? 2 : 12;
                for (int i = 0; i < n; i++)
                {
                    float left = _w * i / n, right = Math.Min(edge, _w * (i + 1) / n);
                    if (left >= right) break;
                    float u = (x - left) / Math.Max(1f, _w * .10f);
                    float y = MathF.Sin(u * 2.2f - p * 3f) * 7f * _unit * (1f - p) * Clamp(1.6f - u * .3f);
                    Put(_b, left, 0f, right - left, _h, dy: y);
                }
                float r = 13f * _unit * (1f - p * .5f);
                Paint(x - r, 0, 2f * r, _h, 0x7d0418);
                Paint(x - .75f * r, 0, 1.3f * r, _h, 0xd8152f);
                if (!_small) Paint(x - .36f * r, 0, .33f * r, _h, 0xff8393);
            }

            private void RevealCentre(float radius, float stroke, int ink, float alpha)
            {
                float left = Math.Max(_w * .5f - radius, 0f), right = _w - left;
                Put(_a, 0f, 0f, left, _h);
                Put(_a, right, 0f, left, _h);
                Put(_b, left, 0f, right - left, _h);
                if (left > 0f)
                {
                    Paint(left - stroke * .5f, 0, stroke, _h, ink, alpha);
                    Paint(right - stroke * .5f, 0, stroke, _h, ink, alpha);
                }
            }

            // Europa's frame is an octagon, never a disc. Its four bevels straighten as it opens.
            private void Octagon(float p)
            {
                float r = .56f * MathF.Sqrt(_w * _w + _h * _h) * Smooth(Clamp(p * 1.05f));
                if (_small) { RevealCentre(r, 4f * _unit, 0xff7a1a, 1f - p); return; }
                float half = _w * .5f, mid = _h * .5f;
                Full(_a, 1f - Clamp(p * 1.4f));
                float tall = Math.Min(mid, r);
                for (int j = 0; j < 3; j++)
                {
                    float y0 = mid - tall + 2f * tall * j / 3f;
                    float y1 = mid - tall + 2f * tall * (j + 1) / 3f;
                    float r0 = Math.Min(r, r * 1.414214f - Math.Abs(y0 - mid));
                    float r1 = Math.Min(r, r * 1.414214f - Math.Abs(y1 - mid));
                    float span = Math.Min(half, (r0 + r1) * .5f);
                    Put(_b, half - span, y0, span * 2f, y1 - y0);
                    for (int dir = -1; dir <= 1; dir += 2)
                    {
                        Stroke(half + dir * r0, y0, half + dir * r1, y1, 5f, 0xff7a1a, 1f);
                        Stroke(half + dir * r0 * .86f, y0, half + dir * r1 * .86f, y1, 1.6f, 0xffffff, 1f - p);
                    }
                }
            }

            // Conference League combination lock: each column advances three detents.
            private static float Click(float q)
            {
                float v = q * 3f, step = MathF.Floor(v);
                return Clamp((step + Back((v - step) * 1.5f)) / 3f);
            }

            private void Combination(float p)
            {
                int n = _digit ? 1 : _small ? 2 : 5;
                for (int i = 0; i < n; i++)
                {
                    float x = _w * i / n, w = _w * (i + 1) / n - x;
                    float q = Clamp((p - i * .4f / n) / .6f), y = _h * Click(q);
                    if (y < _h) Put(_a, x, 0, w, _h, dy: y);
                    if (y > 0f) Put(_b, x, 0, w, _h, dy: y - _h);
                    if (i > 0 || n == 1)
                        Paint(x, 0, Math.Max(.7f, 1.8f * _unit), _h, 0x2bea5e, MathF.Sin(q * MathF.PI));
                }
            }

            private void Gates(float p)
            {
                float e = .08f * Cube(Clamp(p / .35f)) + .92f * Out((p - .25f) / .75f);
                float centre = _w / 2f, slide = centre * e;
                Put(_b, centre - slide, 0f, 2f * slide, _h);
                float a = Clamp(p * 6f) * Clamp((1f - p) * 4f);
                for (int dir = -1; dir <= 1; dir += 2)
                {
                    float x = dir < 0 ? 0f : centre, dx = dir * slide;
                    Put(_a, x, 0, centre, _h, dx: dx);
                    float width = 7f * _unit;
                    Paint(centre + dx - (dir < 0 ? width : 0), 0f, width, _h, 0x0b6b3a, a);
                    if (!_small) for (int j = 1; j < 5; j++)
                        Paint(x + dx, _h * j / 5f - 1f, centre, 2f, 0x2fd16b, a * .8f);
                }
            }

            private void Silver(float p)
            {
                float q = Smooth(p), s = Math.Max(.02f, Math.Abs(MathF.Cos(MathF.PI * q)));
                float h = _h * s, y = (_h - h) * .5f;
                if (!_small)
                {
                    Paint(0f, y, _w, h, 0x8390a5, (1f - s) * 1.7f);
                    Paint(0f, y, _w, h * .45f, 0xe6edf6, 1f - s);
                    Paint(0f, y + h * .78f, _w, h * .22f, 0xcdd6e4, 1f - s);
                }
                Put(q < .5f ? _a : _b, 0f, 0f, _w, _h, sy: s, alpha: _small ? 1f : .1f + 1.2f * s);
                if (!_small && p > .45f)
                {
                    float shine = -60f + (_w + 120f) * (p - .45f) / .55f;
                    Stroke(shine + 15f, y, shine - 15f, y + h, 30f, 0xffffff, .65f);
                }
            }

            private void Tide(float p)
            {
                float y = _h + 10f * _unit - (_h + 24f * _unit) * Smooth(p);
                float amplitude = 6f * _unit * MathF.Sin(MathF.PI * p);
                int n = _small ? 1 : 4;
                for (int i = 0; i < n; i++)
                {
                    float x0 = _w * i / n, x1 = _w * (i + 1) / n;
                    float y0 = y + amplitude * MathF.Sin(i * 2.3f + p * 9f);
                    float y1 = y + amplitude * MathF.Sin((i + 1) * 2.3f + p * 9f);
                    float split = Math.Clamp((y0 + y1) * .5f + 10f * _unit, 0f, _h);
                    Put(_a, x0, 0f, x1 - x0, split);
                    Put(_b, x0, split, x1 - x0, _h - split);
                    Stroke(x0, y0, x1, y1, 13f * _unit, 0xffc23a, 1f);
                    Stroke(x0, y0 + 7f * _unit, x1, y1 + 7f * _unit, 15f * _unit, 0xe4082f, 1f);
                }
            }

            private void Meeting(float p)
            {
                float q = Clamp(p / .62f);
                float e = Cube(q) * .35f + Out(q) * .65f;
                float mid = _w * .5f, gap = mid * (1f - e);
                Put(_a, mid - gap, 0f, 2f * gap, _h, alpha: 1f - 2f * p);
                float line = 22f * _unit * Clamp((1f - p) / .38f);
                for (int dir = -1; dir <= 1; dir += 2)
                {
                    float x = dir < 0 ? 0f : mid;
                    Put(_b, x, 0f, mid, _h, dx: dir * gap);
                    Paint(mid + dir * gap - (dir < 0 ? line : 0f), 0f, line, _h,
                        dir < 0 ? 0xc60b1e : 0xffc400, Clamp((1f - p) * 3f));
                }
                if (_small || p <= .6f) return;
                float hit = Clamp((p - .60f) / .40f);
                for (int i = 0; i < 6; i++)
                {
                    float angle = MathF.PI * (i + .25f) / 3f, d = Out(hit) * (33f + i * 4f);
                    Paint(mid + MathF.Cos(angle) * d * 1.5f - 3f, _h * .5f + MathF.Sin(angle) * d - 3f,
                        6f, 6f, (i & 1) == 0 ? 0xc60b1e : 0xffc400, 1f - hit, 45f + 90f * hit);
                }
            }

            private void Tricolour(float p)
            {
                float lean = _h * .55f, wave = 7f * _unit;
                float bar = 34f * _unit * (1f - p * .2f);
                float x = -lean - 10f + (_w + 2f * lean + 10f + 150f * _unit) * Out(p * 1.04f);
                int n = _small ? 1 : 3;
                for (int j = 0; j < n; j++)
                {
                    float y0 = _h * j / n, y1 = _h * (j + 1) / n;
                    float x0 = x + lean * (.5f - (float)j / n) + MathF.Sin(j * 2.4f + 8f * p) * wave;
                    float x1 = x + lean * (.5f - (float)(j + 1) / n) + MathF.Sin((j + 1) * 2.4f + 8f * p) * wave;
                    SplitX((x0 + x1) * .5f - 2.5f * bar, y0, y1 - y0);
                    for (int i = 0; i < 3; i++)
                    {
                        float at = (i + .5f) * bar;
                        Stroke(x0 - at, y0, x1 - at, y1, bar * 1.04f, i == 0 ? 0x009246 : i == 1 ? 0xf2f4f6 : 0xce2b37, 1f);
                    }
                }
            }

            // The old upper half folds onto the hinge. The new lower half unfolds from that same line.
            private void Flaps(float p)
            {
                int n = _small ? 1 : 4;
                float half = _h * .5f;
                for (int i = 0; i < n; i++)
                {
                    float x = _w * i / n, w = _w * (i + 1) / n - x;
                    float q = Clamp((p - .3f * i / n) / .5f);
                    if (q <= 0f || q >= 1f) { Put(q <= 0f ? _a : _b, x, 0f, w, _h); continue; }
                    Put(_b, x, 0f, w, half);
                    Put(_a, x, half, w, half);
                    bool upper = q < .5f;
                    float s = upper ? 1f - Cube(q * 2f) : Out(q * 2f - 1f);
                    if (s > .001f) Put(upper ? _a : _b, x, upper ? 0f : half, w, half,
                        dy: (upper ? 1f : -1f) * half * .5f * (1f - s), sy: s);
                    Paint(x, half - .5f, w, 1f, 0xd8b56a, MathF.Sin(q * MathF.PI));
                }
            }

            // The small worker-painted image contains all the detail of a flyer. Move one quad
            // even for the pennant cord or the eight flaps. No new art is needed during a turn.
            private void Flyer(string id, float p)
            {
                float x = .5f * _w, y = .5f * _h, k = Math.Min(_w / 600f, _h / 104f);
                float size, sx = 1f, sy = 1f, angle = 0f, alpha = Clamp(p * 12f) * Clamp((1f - p) * 5f);
                switch (id)
                {
                    case "isle":
                        size = 156f * k;
                        x = .62f * _w;
                        y -= _h * (1f - Out(p * 2.2f));
                        alpha = Clamp((.75f - p) / .35f);
                        break;
                    case "nova":
                        size = 92f * k;
                        x = .55f * _w;
                        float grow = Clamp((p - .72f) / .28f);
                        sx = sy = Back((p - .14f) / .48f) * (1f + .8f * grow);
                        angle = p * 172f;
                        alpha = 1f - grow;
                        break;
                    case "liga":
                        size = 124f * k;
                        x = -size + (_w + 2f * size) * Smooth(p);
                        break;
                    case "bund":
                        size = 48f * k;
                        float shot = Clamp(p / .60f), caught = Clamp((p - .60f) / .40f);
                        x = -60f * k + (_w + 40f * k) * shot + 16f * k * MathF.Sin(caught * MathF.PI);
                        y += k * (36f * caught - 34f * MathF.Sin(shot * MathF.PI));
                        angle = p * 917f;
                        break;
                    case "seri":
                        size = 260f * k;
                        float drop = Out(p / .64f);
                        y -= _h * (1f - drop * drop);
                        angle = 22f * (drop - 1f);
                        alpha = Clamp((1f - p) / .4f);
                        break;
                    case "facup":
                        size = _w;
                        float fly = Back(p / .45f) * (1f - Cube(Clamp((p - .72f) / .28f)));
                        y = _h - size * .058f * fly;
                        sy = Math.Max(.01f, fly);
                        break;
                    case "roar":
                        size = 260f * k;
                        sx = .2f + 2.1f * Out(p);
                        sy = sx * .42f;
                        angle = p * 7f;
                        break;
                    case "road":
                        size = 140f * k;
                        x = _w * .55f;
                        sx = sy = Back(p * 4f);
                        float click = MathF.Floor(p * 8f);
                        angle = 28.65f * (click + Back((p * 8f - click) * 1.6f));
                        break;
                    case "lcup":
                        size = 120f * k;
                        x = -size + (_w * .5f + size) * Cube(Clamp(p / .45f));
                        angle = MathF.Sin(p * 22f) * 3.4f * (1f - p);
                        sx = sy = 1f + Math.Max(0f, p - .45f) * 1.4f;
                        alpha = Clamp((1f - p) / .38f);
                        break;
                    case "shield":
                        size = 114f * k;
                        x = -80f * k + (_w + 170f * k) * Smooth(p);
                        angle = p * 630f;
                        break;
                    case "copa":
                        size = 260f * k;
                        float splash = Clamp((p - .1f) / .8f);
                        x = .55f * _w;
                        y += _h * (.7f * splash - .48f * MathF.Sin(splash * MathF.PI));
                        sx = .3f + .9f * splash;
                        sy = .5f + .6f * splash;
                        alpha = MathF.Sin(splash * MathF.PI);
                        break;
                    case "sce":
                        size = 192f * k;
                        float hit = Cube(Clamp(p / .4f));
                        sx = 1f + 1.8f * (1f - hit);
                        sy = .45f + .55f * hit;
                        alpha = Clamp(p * 5f) * Clamp((1f - p) / .3f);
                        break;
                    case "coppa":
                        size = 252f * k;
                        x = (p * 1.6f - .3f) * _w;
                        y += MathF.Sin(p * 9f - 2f) * _h * .25f;
                        break;
                    case "sci":
                        size = 250f * k;
                        sy = MathF.Sin(p * MathF.PI);
                        sx = .8f + .2f * Math.Abs(MathF.Cos(p * 2f * MathF.PI));
                        break;
                    case "pokal":
                        size = 236f * k;
                        x = .55f * _w;
                        y -= 1.2f * _h * (1f - Cube(Clamp(p / .56f)));
                        sy = .75f + .25f * Out(p / .64f);
                        break;
                    case "dsc":
                        size = 352f * k;
                        x = .55f * _w;
                        sy = 1f - .85f * (1f - Clamp(p / .67f)) * Math.Abs(MathF.Cos(p * MathF.PI * 7f));
                        break;
                    default: return;
                }
                if (sx > .001f && sy > .001f)
                    Put(ImagePart.Mark, x - size * .5f, y - size * .5f, size, size, sx: sx, sy: sy, alpha: alpha, angle: angle);
            }
        }
    }
}
