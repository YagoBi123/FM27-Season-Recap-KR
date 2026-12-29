using System;

namespace SeasonReview
{
    internal sealed partial class BoardArt
    {
        internal enum MotionKind { Open, Page, Goal, Voice, Figure }
        internal enum MotionSource { Old, New, Cover, Fill, Mark }

        // Logical board coordinates. Clip first, transform about the centre of the clip.
        internal struct MotionLayer
        {
            internal MotionSource Source;
            internal float X, Y, W, H, Dx, Dy, Sx, Sy, Alpha, Angle;
            internal int Ink;
            internal MotionLayer(MotionSource source, float x, float y, float w, float h,
                float dx = 0, float dy = 0, float sx = 1, float sy = 1, float alpha = 1, float angle = 0, int ink = 0xffffff)
            {
                Source = source; X = x; Y = y; W = w; H = h; Dx = dx; Dy = dy;
                Sx = sx; Sy = sy; Alpha = alpha; Angle = angle; Ink = ink;
            }
        }

        // Leave runtime crests, portraits and the independently updated minute in their existing slots.
        internal static Part[] MotionParts(Part[] parts) => Array.FindAll(parts, static p =>
            p.Look != Look.Reel && p.Move != Move.Uncover && !PageDot(p));
        private static bool PageDot(in Part p) => p.Look == Look.Dot &&
            (p.Id == "here" || p.Id.StartsWith("turn", StringComparison.Ordinal));

        internal Picture MotionStill(Card card, float scale, Tone tone, string minute, Part[] parts)
        {
            var plate = Still(card, scale, tone, minute);
            var g = new Canvas { W = plate.W, H = plate.H, S = scale, Px = plate.Rgba, Clear = true };
            float[] sheet = null;
            foreach (var p in parts)
            {
                if (p.Look == Look.Reel)
                {
                    float size = p.H / 1.16f;
                    var glyph = Letter(p.Face[0], 900);
                    if (glyph != null && glyph.On.Length != 0)
                        Fill(g, glyph, Heavy(900), size * g.S / _up, p.X * g.S,
                            (p.Y + p.H / 2f + .356f * size) * g.S, p.Ink, ref sheet);
                }
                else if (PageDot(p))
                {
                    float r = p.H * .5f;
                    g.Disc(p.X + r, p.Y + r, r, p.Ink);
                    if (p.W > p.H)
                    {
                        g.Box(p.X + r, p.Y, p.W - p.H, p.H, p.Ink, p.Ink);
                        g.Disc(p.X + p.W - r, p.Y + r, r, p.Ink);
                    }
                }
            }
            return plate;
        }

        // A plan is built once from the last accepted card of this kind, never from pending data.
        internal sealed class ChangeSet
        {
            internal enum Action { Clear, Rank, Pass, Score, Result, Bar, Digit }
            internal struct Change
            {
                internal Action How;
                internal float X, Y, W, H, FromX, FromY, FromW, FromH, Offset, Delay;
                internal int Ink;
                internal bool First;
            }

            private readonly BoardLook _look;
            private readonly float _wide;
            private Change[] _steps;
            private MotionLayer[] _scratch;
            private int _reserved = 1;  // final plate
            internal int Count { get; private set; }
            internal ChangeSet(BoardLook look, float wide) { _look = look; _wide = wide; }
            internal void Add(Change c)
            {
                if (!(c.W > 0 && c.H > 0)) return;
                _steps ??= new Change[20];
                if (Count == _steps.Length) return;
                if (c.How == Action.Digit)
                {
                    // Reserve a fixed number of slots. Shorten excess digit transitions to a single dissolve.
                    c.First = _reserved + 6 <= 18;
                    if (c.First) _scratch ??= new MotionLayer[5];
                }
                _reserved += c.How switch { Action.Digit when c.First => 6, Action.Score => 3,
                    Action.Result when c.First => 2, Action.Bar => 2, _ => 1 };
                _steps[Count++] = c;
            }

            // On first sight only the recent-form row has a landing sequence. Suppress its finished
            // tiles on the incoming pane, so they are not visible before they touch down.
            internal Picture WaitingForm(Picture target, float scale)
            {
                var g = new Canvas { W = target.W, H = target.H, S = scale, Px = (byte[])target.Rgba.Clone() };
                for (int i = 0; i < Count; ++i)
                {
                    ref var c = ref _steps[i];
                    if (c.How == Action.Clear) g.Box(c.X - .5f, c.Y - .5f, c.W + 1, c.H + 1, c.Ink, c.Ink);
                }
                return g.Done();
            }

            private static float Time(float t, float from, float length) => Math.Clamp((t - from) / length, 0, 1);
            private static float Ease(float p) => p * p * (3f - 2f * p);

            // Apply the same translation to runtime badges and player images as to their row.
            internal void Follow(float x, float y, float t, out float dx, out float dy)
            {
                dx = dy = 0;
                for (int i = 0; i < Count; ++i)
                {
                    ref var c = ref _steps[i];
                    if (c.How is not (Action.Rank or Action.Pass) || x < c.X || x > c.X + c.W || y < c.Y || y > c.Y + c.H) continue;
                    float shift = c.Offset * (1f - Ease(Time(t, .18f, .38f)));
                    if (c.How == Action.Rank) dy = shift; else dx = shift;
                    return;
                }
            }

            internal int Frame(MotionLayer[] dst, float t)
            {
                int n = 0;
                dst[n++] = new MotionLayer(MotionSource.New, 0, 0, _wide, Height);
                if (t >= .58f) return n;
                for (int i = 0; i < Count; ++i)
                {
                    ref var c = ref _steps[i];
                    float x = c.X, y = c.Y, w = c.W, h = c.H;
                    switch (c.How)
                    {
                        case Action.Clear:
                            Put(new MotionLayer(MotionSource.Fill, x, y, w, h, ink: c.Ink));
                            break;
                        case Action.Rank:
                        case Action.Pass:
                        {
                            float p = Time(t, .18f, .38f), shift = c.Offset * (1f - Ease(p));
                            float lift = c.First ? MathF.Sin(p * MathF.PI) : 0;
                            bool row = c.How == Action.Rank;
                            Put(new MotionLayer(MotionSource.New, x, y, w, h, row ? 0 : shift, row ? shift : 0,
                                1 + .023f * lift, 1 + .03f * lift));
                            break;
                        }
                        case Action.Score:
                        {
                            float p = Time(t, .22f, .34f);
                            if (p >= 1f || n + 3 > dst.Length) break;
                            // Top of the old tile folds down, bottom of the new tile opens out.
                            float f = MathF.Abs(MathF.Cos(MathF.PI * p));
                            if (p < .5f)
                            {
                                Put(Old(c, 0f, 0f, w, h / 2, sy: f, dy: (1 - f) * h / 4));
                                Put(Old(c, 0f, h / 2, w, h / 2));
                            }
                            else
                            {
                                Put(Old(c, 0f, h / 2, w, h / 2));
                                Put(new MotionLayer(MotionSource.New, x, y + h / 2, w, h / 2, dy: -(1 - f) * h / 4, sy: f));
                            }
                            Put(new MotionLayer(MotionSource.Fill, x, y + h / 2 - .5f, w, 1, ink: 0, alpha: .36f * (1 - f)));
                            break;
                        }
                        case Action.Result:
                        {
                            float p = Time(t, .14f + c.Delay, .17f);
                            if (c.First && p > .28f)
                                Put(new MotionLayer(MotionSource.Fill, x - 1.3f, y - 1.3f, w + 2.6f, h + 2.6f,
                                    alpha: Ease(p) * (1 - Time(t, .53f, .05f)), ink: _look.Ink));
                            float size = .83f + .17f * Ease(p);
                            Put(new MotionLayer(MotionSource.New, x, y, w, h, dy: -7 * (1 - Ease(p)), sx: size, sy: size, alpha: p));
                            break;
                        }
                        case Action.Bar:
                        {
                            float p = Time(t, .16f, .32f), lit = Ease(p) * w, left = w - lit;
                            // Reveal precisely the interval traversed by the share boundary, in either direction.
                            if (left > .01f) Put(new MotionLayer(MotionSource.Old, x + (c.First ? lit : 0f), y, left, h));
                            if (lit > .01f && t < .56f)
                                Put(new MotionLayer(MotionSource.Fill, x + (c.First ? 0 : left), y + 3f, lit, h - 6f,
                                    alpha: .48f * MathF.Sin(MathF.PI * Time(t, .22f, .34f)), ink: _look.Ink));
                            break;
                        }
                        case Action.Digit:
                        {
                            float p = Time(t, .16f, .39f);
                            if (p >= 1f) break;
                            if (!c.First)
                            {
                                if (n < dst.Length && c.FromW > 0f) Put(Old(c, 0, 0, w, h, alpha: 1 - Ease(p)));
                                break;
                            }
                            int m = Wipe(_scratch, _look.Id, MotionKind.Figure, p * .55f, w, h, false);
                            Put(new MotionLayer(MotionSource.Fill, x, y, w, h, ink: c.Ink));
                            for (int j = 0; j < m; ++j)
                            {
                                var bit = _scratch[j];
                                if (bit.Angle == 0 && bit.Sx == 1 && bit.Sy == 1)
                                {
                                    // A panel that leaves a digit must not cross a nearby decimal or label.
                                    float left = Math.Max(0, -bit.X - bit.Dx), top = Math.Max(0, -bit.Y - bit.Dy);
                                    bit.X += left; bit.Y += top;
                                    bit.W = Math.Min(bit.W - left, w - bit.X - bit.Dx);
                                    bit.H = Math.Min(bit.H - top, h - bit.Y - bit.Dy);
                                    if (bit.W <= 0 || bit.H <= 0) continue;
                                }
                                if (bit.Source == MotionSource.Old)
                                {
                                    if (c.FromW > 0) Put(Old(c, bit.X, bit.Y, bit.W, bit.H, bit.Sx, bit.Sy, bit.Dx, bit.Dy, bit.Alpha, bit.Angle));
                                }
                                else { bit.X += x; bit.Y += y; Put(bit); }
                            }
                            break;
                        }
                    }
                }
                return n;

                void Put(MotionLayer layer)
                {
                    if (n < dst.Length && layer.Alpha > .001f && layer.Sx > .001f && layer.Sy > .001f) dst[n++] = layer;
                }
            }

            // Map a clip in the new tile to the corresponding tile on the previous plate.
            private static MotionLayer Old(in Change c, float x, float y, float w, float h, float sx = 1, float sy = 1,
                float dx = 0, float dy = 0, float alpha = 1, float angle = 0)
            {
                float rx = c.FromW / c.W, ry = c.FromH / c.H;
                float u = c.FromX + x * rx, v = c.FromY + y * ry;
                return new MotionLayer(MotionSource.Old, u, v, w * rx, h * ry,
                    c.X + x - u + (1 - rx) * w / 2 + dx, c.Y + y - v + (1 - ry) * h / 2 + dy,
                    sx / rx, sy / ry, alpha, angle);
            }
        }
    }
}