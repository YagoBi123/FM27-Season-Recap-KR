using System;

namespace SeasonReview
{
    /// <summary>fm-board-v1 (jacob 12-23: the information boards people call pretty, inside FM and without the Yagobi app): the drawing
    /// kit for boards that must match the web cards (live/mod-chatboard.js, lab look): letters, plate, slanted panel, simple shapes.
    /// One card = one class derived from Card (BoardArt.Cards.cs, BoardArt.Flow.cs) that paints its still layer and names its moving parts; crests, photos and
    /// the moving parts are elements of the panel. System only: runs on a worker and in a console.</summary>
    internal sealed partial class BoardArt
    {
        internal const float Width = 600f, Height = 104f, PanelW = 150f;

        /// <summary>The same picture with its rows already as Unity wants them: the worker turns it, not the game's frame.</summary>
        internal static Picture Lay(Picture p) { if (p.Rgba != null && !p.Low) { Turn(p); p.Low = true; } return p; }

        /// <summary>A picture in progress. Top row first, straight alpha, four bytes a pixel; X/Y in board units (the web card's px).</summary>
        internal struct Picture { internal int W, H; internal byte[] Rgba; internal bool Low; }

        /// <summary>Swaps the rows of a picture in place: top row first to lowest row first, or back.</summary>
        internal static void Turn(Picture p)
        {
            int row = p.W * 4; var keep = new byte[row];
            for (int a = 0, b = p.H - 1; a < b; a++, b--)
            {
                Buffer.BlockCopy(p.Rgba, a * row, keep, 0, row); Buffer.BlockCopy(p.Rgba, b * row, p.Rgba, a * row, row); Buffer.BlockCopy(keep, 0, p.Rgba, b * row, row);
            }
        }

        /// <summary>The colours of a card. The stock look is the web card's; a worn look brings its own.</summary>
        internal sealed partial class Tone
        {
            internal int Bg = 0x160824, Bg2 = 0x241038, Lit = 0xff6fa3, Tag = 0xe3cdf4, Ink = 0xf4f6f9, Soft = 0xd5c3e4, Axis = 0x7c5a99,
                Side = 0x6a1fa8, Side2 = 0xc23291, Side3 = 0xff4a86, Ours = 0xff4a86, Ours2 = 0xa02a9c, Theirs = 0x8b5cc4,
                Track = 0x3a1f55, Quiet = 0xdccbec, Row = 0x501c4c, Mid = -1, Chip = -1, Rail = 0x2f1846,
                Head = -1, Num = -1, Mark = 0xffc84a, End = -1;   // End: the panel's last colour where it is not Side3; Head: a band behind the name of the card; Num: large figures (-1 = Ink); Mark: the colour of "here". Mid: a third plate colour at 58%; Chip: field under the minute
            internal float Round = 8f, Slant = 36f;
            internal string Wear = ""; internal bool Light, Fine;   // the overlay theme (BoardArt.Dress.cs); a pale plate; thin bars and the accent for the word that counts
            internal int Big => Num < 0 ? Ink : Num;
            /// <summary>A colour that was chosen for a dark plate, dark enough to read on a pale one; on a coloured shirt lighter until it reads (4 to 1).</summary>
            internal int Say(int ink)
            {
                double ground = Shine(Plate(.2f)) + .05; int said = ink;
                if (Light)
                {
                    for (float part = .42f; part < 1f; part += .06f) if (ground / (Shine(said = Mix(ink, 0x000000, part)) + .05) >= 4.5) break;
                    return said;
                }
                for (float part = .1f; part < 1f && (Shine(said) + .05) / ground < 4; part += .1f) said = Mix(ink, 0xffffff, part);
                return said;
            }
            private static double Shine(int ink)
            {
                static double One(int v) { double s = (v & 255) / 255.0; return s <= .04045 ? s / 12.92 : Math.Pow((s + .055) / 1.055, 2.4); }
                return .2126 * One(ink >> 16) + .7152 * One(ink >> 8) + .0722 * One(ink);
            }
            internal string Id = "lab";
            /// <summary>singles-v1: the single piece from the coin shop these colours belong to; it brings its own drawing and has no title band.</summary>
            internal Single One;
            internal Tone Alike(Single one) { One = one; if (one != null) { Head = -1; Tag = Lit = one.Look.Soft; Lit = one.Look.Hot; } return this; }
            /// <summary>The same look without its title band.</summary>
            internal Tone Bare() { if (Head < 0) return this; var t = (Tone)MemberwiseClone(); t.Head = -1; return t; }

            internal int Plate(float at) => Mid < 0 ? Mix(Bg, Bg2, at) : at < .58f ? Mix(Bg, Mid, at / .58f) : Mix(Mid, Bg2, (at - .58f) / .42f);
        }

        /// <summary>One thing that lies on the plate and may move. X/Y/W/H in board units; At = seconds after the card appeared.</summary>
        internal enum Look : byte { Ours, Theirs, Ball, Face, OurCrest, TheirCrest, Bar, Plain, Man, Club, Booking, Dot, Reel, Dial, Back, Badge, Glint, Fade, Tip, Rise }
        internal enum Move : byte { Up, Down, Pop, None, Right, Left, Glide, Uncover }
        /// <summary>Face = the player (Face, Man) or the club (Club); Ink = colour of a Plain box, of the ring of a photo, of a club without a badge.</summary>
        internal struct Part { internal string Id, Face; internal Look Look; internal Move Move; internal int Ink; internal float X, Y, W, H, At, For, Edge, Dx, Dy; internal int From, Fill; internal string Shirt; }
        /* Back: the bar the other way round, for one that grows to the left. Fill: colour inside a Dot plus one, 0 = white. Reel: one digit of a large figure behind a window, H = the window, Face = the digit, From = the digit it rolls
           from. Dial: a ring that fills to Edge percent, in Ink over Fill. Both show one cell of a strip of pictures (Sheet).
           Badge: a count (Face) on a white round; Glint: a light; Fade: a bar from Fill to Ink; Tip: the point of an arrow; Rise: by how much a figure went up (Face). Glide: comes from Dx/Dy to its place. Shirt: number a Man without a photo wears, on Fill. */


        internal static float Pose(in Part p, float t) => p.Move == Move.None ? 1f : p.Move == Move.Pop ? Back((t - p.At) / p.For) : p.Move == Move.Uncover ? 1f - Out((t - p.At) / p.For) : Out((t - p.At) / p.For);

        internal static Picture Blank(float scale, Tone tone) => Plate(scale, tone).Done();
        /// <summary>The plate every card starts from, with rounded corners.</summary>
        private static Canvas Plate(float scale, Tone tone)
        {
            var c = Canvas.Empty(Width, Height, scale); float radius = tone.Round * scale;
            for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++)
            {
                float round = tone.Joined && (x < c.W / 2 && !tone.Alone || y > c.H / 2) ? 1f : Corner(x, y, c.W, c.H, radius);
                if (round > 0f) c.Put(x, y, tone.Plate((x + .5f) / c.W), round);
            }
            if (tone.Wear != "") { Cloth(c, tone); if (!tone.Joined) Edge(c, 0f, tone); }
            if (tone.Tall) Hem(c, tone, 0f);
            return c;
        }

        /// <summary>The slanted purple-to-pink field at the right end (150 x 104), a layer of its own so it can slide.</summary>
        internal static Picture Panel(float scale, Tone tone)
        {
            var c = Canvas.Empty(PanelW, Height, scale); float radius = tone.Round * scale, slant = tone.Slant * scale;
            double turn = 115 * Math.PI / 180, sx = Math.Sin(turn), sy = -Math.Cos(turn), run = Math.Abs(PanelW * sx) + Math.Abs(Height * sy);   // CSS linear-gradient(115deg)
            for (int y = 0; y < c.H; y++)
            {
                float edge = slant * (1f - (y + .5f) / c.H);
                for (int x = 0; x < c.W; x++)
                {
                    float cover = Clamp(x + 1f - edge) * (x > c.W / 2 && !(tone.Joined && y > c.H / 2) ? Corner(x, y, c.W, c.H, radius) : 1f); if (cover <= 0f) continue;
                    float t = Clamp((float)((((x + .5) / scale - PanelW / 2) * sx + ((y + .5) / scale - Height / 2) * sy) / run + .5));
                    c.Put(x, y, tone.Wear != "" ? tone.Side : t < .55f ? Mix(tone.Side, tone.Side2, t / .55f) : Mix(tone.Side2, tone.End < 0 ? tone.Side3 : tone.End, (t - .55f) / .45f), cover);
                }
            }
            if (tone.Wear != "") { Field(c, tone); if (!tone.Joined) Edge(c, Width - PanelW, tone); }
            if (tone.Tall) Hem(c, tone, Width - PanelW);
            return c.Done();
        }

        /// <summary>panel-photo-v1: a player on that field. His photo keeps the lean of the field and leaves a stripe of it standing; the head is what stays when it is cut.</summary>
        internal static Picture PanelPhoto(Picture photo, float scale, Tone tone)
        {
            const float stripe = 12f; var c = Canvas.Empty(PanelW, Height, scale); c.Clear = true; float room = PanelW - stripe, fit = Math.Max(room / photo.W, Height / photo.H), ox = stripe + (room - photo.W * fit) / 2f;
            for (int y = 0; y < c.H; y++)
            {
                float edge = (stripe + tone.Slant * (1f - (y + .5f) / c.H)) * scale;
                for (int x = Math.Max(0, (int)edge - 1); x < c.W; x++)
                {
                    float cover = Clamp(x + 1f - edge) * (x > c.W / 2 && !(tone.Joined && y > c.H / 2) ? Corner(x, y, c.W, c.H, tone.Round * scale) : 1f); if (cover <= 0f) continue;
                    var (rgb, a) = Pixel(photo, ((x + .5f) / scale - ox) / fit - .5f, (y + .5f) / scale / fit - .5f); if (a > 0f) c.Blend(x, y, rgb, a * cover);
                }
            }
            if (tone.Wear != "" && !tone.Joined) Edge(c, Width - PanelW, tone);
            if (tone.Tall) Hem(c, tone, Width - PanelW);
            return c.Done();
        }

        /// <summary>The small white football (24 x 24).</summary>
        internal static Picture Ball(float scale)
        {
            var c = Canvas.Empty(24f, 24f, scale);
            for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++)
            {
                float dx = x + .5f - c.W / 2f, dy = y + .5f - c.H / 2f, a = Clamp(8f * scale - (float)Math.Sqrt(dx * dx + dy * dy) + .5f);
                if (a > 0f) c.Put(x, y, 0x160824, a);
            }
            c.Disc(12f, 12f, 7.2f, 0xffffff); c.Pentagon(12f, 12f, 3.4f, 0x160824);
            return c.Done();
        }

        /// <summary>Head and shoulders for a player without a photo (64 x 64 units, round field).</summary>
        internal static Picture Man(float scale, Tone tone)
        {
            var c = Canvas.Empty(64f, 64f, scale); c.Round(32f, 32f, 32f, tone.Track);
            int body = Mix(tone.Track, tone.Soft, .55f);
            c.Disc(32f, 25f, 11.5f, body); c.Oval(32f, 63.5f, 23f, 23f, body);
            return c.Done();
        }

        /// <summary>A yellow card, a little tilted (40 x 48).</summary>
        internal static Picture Booking(float scale)
        {
            var c = Canvas.Empty(40f, 48f, scale); double turn = -8 * Math.PI / 180, cos = Math.Cos(turn), sin = Math.Sin(turn);
            for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++)
            {
                double dx = (x + .5) / scale - 20, dy = (y + .5) / scale - 24; float u = (float)Math.Abs(dx * cos + dy * sin), v = (float)Math.Abs(-dx * sin + dy * cos);
                float qx = Math.Max(u - 9f, 0f), qy = Math.Max(v - 14f, 0f), a = Clamp((4f - (float)Math.Sqrt(qx * qx + qy * qy)) * scale + .5f);
                if (a > 0f) c.Put(x, y, Mix(0xffe066, 0xfacc15, (y + .5f) / c.H), a);
            }
            return c.Done();
        }

        /// <summary>Left-to-right gradient of a bar.</summary>
        internal static Picture Bar(int left, int right)
        {
            var c = Canvas.Empty(32f, 1f, 1f);
            for (int x = 0; x < c.W; x++) c.Put(x, 0, Mix(left, right, (x + .5f) / c.W), 1f);
            return c.Done();
        }

        /// <summary>Top-to-bottom gradient strip for a column; stretched by the panel.</summary>
        internal static Picture Column(int top, int bottom)
        {
            var c = Canvas.Empty(1f, 32f, 1f);
            for (int y = 0; y < c.H; y++) c.Put(0, y, Mix(top, bottom, (y + .5f) / c.H), 1f);
            return c.Done();
        }

        private static float Corner(int x, int y, int w, int h, float r)
        {
            float cx = Math.Max(Math.Max(r - x - .5f, x + .5f - (w - r)), 0f), cy = Math.Max(Math.Max(r - y - .5f, y + .5f - (h - r)), 0f);
            return cx > 0f && cy > 0f ? Clamp(r - (float)Math.Sqrt(cx * cx + cy * cy) + .5f) : 1f;
        }

        // ---- motion every card shares: seconds since it appeared. After Moves nothing changes, so nothing is written any more. ----
        internal const float Moves = 1.35f, Leaves = .25f;
        internal static float EnterY(float t) => -10f * (1f - Out(t / .3f));
        internal static float EnterFade(float t) => Out(t / .2f);
        internal static float PanelSlide(float t) => PanelW * (1f - Out((t - .05f) / .4f));
        internal static float CrestPop(float t) => Back((t - .3f) / .35f);
        internal static float LeaveFade(float t) => 1f - Clamp(t / Leaves);
        internal static float LeaveY(float t) => -8f * Clamp(t / Leaves) * Clamp(t / Leaves);
        private static float Out(float t) { t = 1f - Clamp(t); return 1f - t * t * t; }
        private static float Back(float t) { t = Clamp(t); if (t <= 0f) return 0f; t -= 1f; return 1f + 2.4f * t * t * t + 1.4f * t * t; }

        private static float Clamp(float v) => v < 0f ? 0f : v > 1f ? 1f : v;
        private static int Mix(int a, int b, float t)
        {
            int P(int s) => (int)(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t + .5f) << s;
            return P(16) | P(8) | P(0);
        }

        internal sealed class Canvas
        {
            internal byte[] Px; internal int W, H; internal float S, Lean;   // Lean: letters lean to the right by this much of their height
            internal bool Clear;                                             // a layer of its own: what is painted keeps its cover instead of needing a plate below
            internal static Canvas Empty(float w, float h, float scale)
            {
                int a = Math.Max(1, (int)Math.Round(w * scale)), b = Math.Max(1, (int)Math.Round(h * scale));
                return new Canvas { W = a, H = b, S = scale, Px = new byte[a * b * 4] };
            }
            internal Picture Done() => new() { W = W, H = H, Rgba = Px };
            internal void Put(int x, int y, int ink, float a)
            {
                int i = (y * W + x) * 4; Px[i] = (byte)(ink >> 16); Px[i + 1] = (byte)(ink >> 8); Px[i + 2] = (byte)ink; Px[i + 3] = (byte)(Clamp(a) * 255f + .5f);
            }
            internal void Blend(int x, int y, int ink, float a)
            {
                int i = (y * W + x) * 4; a = Clamp(a);
                if (Px[i + 3] < 255)
                {
                    if (!Clear) { if (Px[i + 3] == 0) return; }
                    else
                    {
                        float was = Px[i + 3] / 255f, all = a + was * (1f - a); if (all <= 0f) return;
                        int mixed = was <= 0f ? ink : Mix(Px[i] << 16 | Px[i + 1] << 8 | Px[i + 2], ink, a / all);
                        Put(x, y, mixed, all); return;
                    }
                }
                Px[i] = (byte)(Px[i] + (((ink >> 16) & 255) - Px[i]) * a + .5f);
                Px[i + 1] = (byte)(Px[i + 1] + (((ink >> 8) & 255) - Px[i + 1]) * a + .5f);
                Px[i + 2] = (byte)(Px[i + 2] + ((ink & 255) - Px[i + 2]) * a + .5f);
            }
            internal void Box(float x, float y, float w, float h, int top, int bottom)
            {
                float l = x * S, t = y * S, r = (x + w) * S, b = (y + h) * S;
                for (int j = Math.Max(0, (int)t); j < Math.Min(H, b); j++)
                {
                    float cy = Math.Min(b, j + 1) - Math.Max(t, j); int ink = Mix(top, bottom, Clamp((j + .5f - t) / (b - t)));
                    for (int i = Math.Max(0, (int)l); i < Math.Min(W, r); i++) Blend(i, j, ink, cy * (Math.Min(r, i + 1) - Math.Max(l, i)));
                }
            }
            internal void Wash(float x, float y, float w, float h, int ink, float a) { for (int j = Math.Max(0, (int)(y * S)); j < Math.Min(H, (int)((y + h) * S)); j++) for (int i = Math.Max(0, (int)(x * S)); i < Math.Min(W, (int)((x + w) * S)); i++) Blend(i, j, ink, a); }
            internal void Fill(int ink) { for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) Put(x, y, ink, 1f); }
            /// <summary>An empty ring.</summary>
            internal void Hoop(float x, float y, float radius, float thick, int ink) => Ring(x, y, radius, thick, 1f, ink, ink);
            internal void Disc(float x, float y, float radius, int ink)
            {
                x *= S; y *= S; radius *= S;
                for (int j = Math.Max(0, (int)(y - radius - 1)); j < Math.Min(H, y + radius + 1); j++)
                    for (int i = Math.Max(0, (int)(x - radius - 1)); i < Math.Min(W, x + radius + 1); i++)
                    {
                        float dx = i + .5f - x, dy = j + .5f - y, a = Clamp(radius - (float)Math.Sqrt(dx * dx + dy * dy) + .5f);
                        if (a > 0f) Blend(i, j, ink, a);
                    }
            }
            internal void Round(float x, float y, float radius, int ink)
            {
                x *= S; y *= S; radius *= S;
                for (int j = 0; j < H; j++) for (int i = 0; i < W; i++)
                {
                    float dx = i + .5f - x, dy = j + .5f - y, a = Clamp(radius - (float)Math.Sqrt(dx * dx + dy * dy) + .5f);
                    if (a > 0f) Put(i, j, ink, a);
                }
            }
            internal void Oval(float x, float y, float rx, float ry, int ink)
            {
                for (int j = 0; j < H; j++) for (int i = 0; i < W; i++)
                {
                    float dx = ((i + .5f) / S - x) / rx, dy = ((j + .5f) / S - y) / ry, far = (float)Math.Sqrt(dx * dx + dy * dy), a = Clamp((1f - far) * rx * S + .5f);
                    if (a > 0f) Blend(i, j, ink, a);
                }
            }
            /// <summary>A straight stroke with round ends.</summary>
            internal void Stroke(float x0, float y0, float x1, float y1, float thick, int ink)
            {
                x0 *= S; y0 *= S; x1 *= S; y1 *= S; float r = thick * S / 2f, dx = x1 - x0, dy = y1 - y0, len = dx * dx + dy * dy;
                for (int j = Math.Max(0, (int)(Math.Min(y0, y1) - r - 1)); j < Math.Min(H, Math.Max(y0, y1) + r + 1); j++)
                    for (int i = Math.Max(0, (int)(Math.Min(x0, x1) - r - 1)); i < Math.Min(W, Math.Max(x0, x1) + r + 1); i++)
                    {
                        float px = i + .5f - x0, py = j + .5f - y0, t = Clamp((px * dx + py * dy) / len), qx = px - t * dx, qy = py - t * dy, a = Clamp(r - (float)Math.Sqrt(qx * qx + qy * qy) + .5f);
                        if (a > 0f) Blend(i, j, ink, a);
                    }
            }
            /// <summary>A ring that fills clockwise from the top.</summary>
            internal void Ring(float x, float y, float radius, float thick, float part, int ink, int rest)
            {
                x *= S; y *= S; radius *= S; thick *= S;
                for (int j = Math.Max(0, (int)(y - radius - 1)); j < Math.Min(H, y + radius + 1); j++)
                    for (int i = Math.Max(0, (int)(x - radius - 1)); i < Math.Min(W, x + radius + 1); i++)
                    {
                        float dx = i + .5f - x, dy = j + .5f - y, far = (float)Math.Sqrt(dx * dx + dy * dy), a = Clamp(radius - far + .5f) * Clamp(far - radius + thick + .5f);
                        if (a <= 0f) continue;
                        double turn = Math.Atan2(dx, -dy) / (Math.PI * 2); if (turn < 0) turn += 1;
                        Blend(i, j, Mix(rest, ink, Clamp((float)((part - turn) * Math.PI * 2 * far) + .5f)), a);
                    }
            }
            /// <summary>A filled outline: x, y, x, y …; sixteen looks at each point of the picture keep its edge smooth.</summary>
            internal void Shape(float[] at, int ink)
            {
                float l = 1e9f, t = 1e9f, r = -1e9f, b = -1e9f; int n = at.Length / 2;
                for (int i = 0; i < n; i++) { l = Math.Min(l, at[2 * i] * S); r = Math.Max(r, at[2 * i] * S); t = Math.Min(t, at[2 * i + 1] * S); b = Math.Max(b, at[2 * i + 1] * S); }
                for (int y = Math.Max(0, (int)t); y < Math.Min(H, b); y++) for (int x = Math.Max(0, (int)l); x < Math.Min(W, r); x++)
                {
                    int hit = 0;
                    for (int q = 0; q < 16; q++)
                    {
                        float px = (x + (q % 4 + .5f) / 4f) / S, py = (y + (q / 4 + .5f) / 4f) / S; bool on = false;
                        for (int i = 0, j = n - 1; i < n; j = i++)
                        {
                            float ay = at[2 * i + 1], by = at[2 * j + 1];
                            if (ay > py != by > py && px < (at[2 * j] - at[2 * i]) * (py - ay) / (by - ay) + at[2 * i]) on = !on;
                        }
                        if (on) hit++;
                    }
                    if (hit > 0) Blend(x, y, ink, hit / 16f);
                }
            }
            internal void Pentagon(float x, float y, float radius, int ink)
            {
                x *= S; y *= S; radius *= S; float inner = radius * .809f;
                for (int j = Math.Max(0, (int)(y - radius - 1)); j < Math.Min(H, y + radius + 1); j++)
                    for (int i = Math.Max(0, (int)(x - radius - 1)); i < Math.Min(W, x + radius + 1); i++)
                    {
                        float a = 1f;
                        for (int k = 0; k < 5; k++)
                        {
                            double n = Math.PI / 2 + k * Math.PI * 2 / 5;   // sides face down and around, so one corner is up
                            a = Math.Min(a, Clamp(inner - (float)((i + .5 - x) * Math.Cos(n) + (j + .5 - y) * Math.Sin(n)) + .5f));
                        }
                        if (a > 0f) Blend(i, j, ink, a);
                    }
            }
        }
    }
}
