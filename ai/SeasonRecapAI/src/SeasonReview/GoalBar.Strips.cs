using System;

namespace SeasonReview
{
    /// <summary>bar-strips-v1 (jacob 12-28 01:46 KST, mockup 5-교체와-퇴장-2차): a substitution (sub), several at once (tri2 to tri5) and a sending-off (red) as one slim
    /// bar with a slanted end and a thin strip under it, in the competition's colours. Quieter than a goal: no logo, no letters flying in.
    /// Names are the game's own words (LineAt); the photos are painted, so that they melt into the bar.</summary>
    internal sealed partial class GoalBar
    {
        internal const float Slim = 92f; private const float Under = 40f, Slant = 16f, Swap = 1.9f;
        internal GoalBarInk.Shape OffFace, OnFace;   // sub: the photos, already faded to the right (Melted), or null
        internal string Minute = "";
        internal float Reach = 200f;                  // red: how wide the name is, the card stands behind it
        internal int Men = 11;                        // red: how many were on the pitch before
        private float _total;

        internal bool Slender => Plate is "sub" or "red" || Several > 0;
        private int Several => Plate != null && Plate.Length == 4 && Plate.StartsWith("tri", StringComparison.Ordinal) ? Plate[3] - '0' : 0;
        private float Shuts => _total - .55f;
        private float Shown => OQ(P(_age, 0f, .5f)) * (1f - IC(P(_age, Shuts, .3f)));
        private float Hanging(float at) => OQ(P(_age, at, .5f)) * (1f - IC(P(_age, Shuts - .25f, .25f)));

        private bool Bright => Light(_s.Back) > .5f;
        private int StripBack => Bright ? Tones.Low : White;
        private int StripInk => Bright ? White : 0x14135e;
        private int StripSoft => Bright ? 0xc9d3f2 : 0x555a96;
        private static float Apart(int a, int b) { float x = Light(a), y = Light(b); return (Math.Max(x, y) + .05f) / (Math.Min(x, y) + .05f); }
        private int Seen(int col) => Apart(col, _s.Back) >= 3f ? col : _s.Ink;   // a green or red sign only where the bar lets it be seen
        private int In => Seen(Bright ? 0x0a8a48 : 0x4df29a);
        private int Off => Seen(Bright ? 0xd3122c : 0xff8a98);
        private int Soft => Bright ? 0x3c4a86 : 0xe4e8ff;

        /// <summary>A photo with its right side melted away. x to y: how much of its height the bar shows is up to Portrait.</summary>
        internal static GoalBarInk.Shape Melted(byte[] rgba, int w, int h)
        {
            var a = new byte[w * h]; var c = new byte[w * h * 3]; float from = w * .56f, to = w * .93f;
            for (int y = 0, i = 0; y < h; y++) for (int x = 0; x < w; x++, i++)
            {
                float k = Cl((to - x) / (to - from)); k = k * k * (3f - 2f * k); a[i] = (byte)(rgba[i * 4 + 3] * k + .5f);
                c[i * 3] = rgba[i * 4]; c[i * 3 + 1] = rgba[i * 4 + 1]; c[i * 3 + 2] = rgba[i * 4 + 2];
            }
            return new GoalBarInk.Shape(w, h, a, c);
        }

        private void SlimOf(Scene s)
        {
            s.W = Several switch { 3 => 760f, 4 => 900f, 5 => 1040f, _ => 600f }; s.H = Slim + Under + 4f; s.Back = Id == "facup" ? 0xb10d1c : s.Back; var pattern = s.Under;
            s.Crests = (side, at) => side != 0 || Plate == "sub" ? default : Crest0(Plate == "red" ? 58f : 48f, Slim / 2f, Plate == "red" ? 62f : 58f, P(_age, .25f, .3f) * (1f - P(_age, Shuts - .05f, .2f)));
            s.Bare = () =>
            {
                float tall = H, open = Shown, e = W * open + (open > .99f ? 40f : 0f); if (open <= 0f) return;
                if (Plate == "sub") Tail(Hanging(Swap + .25f), () => { if (More.Length == 0) return; Arrow(28f, false, Bright ? 0xff8a98 : 0xd3122c, 1f); });
                else if (Plate == "red") Tail(Hanging(1.5f), Dots); else Tail(Hanging(1.6f), () => Arrow(92f, false, Bright ? 0xff8a98 : 0xd3122c, 1f));
                g.Save(); g.ClipPoly(stackalloc float[] { 0, 0, W, 0, W - Slant, Slim, 0, Slim });
                if (open < .999f) g.ClipPoly(stackalloc float[] { -40, 0, e + Slant / 2f, 0, e - Slant / 2f, Slim, -40, Slim });
                g.Rect(0, 0, W, Slim, _s.Back); for (float x = W * .3f; x < W; x += 8f) g.Rect(x, 0, 8f, Slim, Tones.Mid, (Bright ? .1f : .6f) * (x / W - .3f)); H = Slim;   // a little lighter to the right
                 g.Save(); g.Alpha *= Bright ? .25f : Plate == "red" ? .4f : .55f; pattern?.Invoke(); g.Restore(); H = tall;
                if (Plate == "sub") Change(); else if (Plate == "red") Sent(); else for (int i = 0; i < 1; i++) { g.Save(); g.Move(0f, 59f); Arrow(92f, true, In, P(_age, .5f, .3f), 0f); g.Restore(); }
                if (Minute.Length > 0) { var type = Tall("p", 21f); float w = Math.Min(Wide(type, Minute), 86f); Middle(Minute, W - 34f - w / 2f, Slim / 2f, type, _s.Ink, P(_age, .45f, .3f), 86f); }
                Hair(.05f, .65f, Last); if (Plate == "sub") Hair(Swap, .6f, In);
                g.Rect(0, 0, W, 1.5f, White, .22f); g.Restore();
            };
            s.Lines = i => Plate == "sub" ? SubLine(i) : Plate == "red" ? RedLine(i) : TriLine(i);
        }
        private static (float, float, float, float) Crest0(float x, float y, float d, float a) => (x, y, d, Cl(a));

        private void Hair(float at, float d, int col)
        {
            float z = P(_age, at, d); if (z <= 0f || z >= 1f) return; float x = L(-60f, W + 60f, IO(z));
            void One(float l, float w, int c, float a) => g.Poly(c, a, stackalloc float[] { l + 8f, 0, l + w + 8f, 0, l + w - 8f, Slim, l - 8f, Slim });
            One(x - 26f, 22f, col, .9f); One(x + 8f, 5f, Snow, 1f);
        }
        private void Tail(float p, Action inside)
        {
            if (p <= 0f) return; float w = W - 70f; g.Save(); g.ClipBox(0, Slim, W, Under + 4f); g.Move(0f, Slim - (Under + 4f) * (1f - p));
            g.Poly(StripBack, 1f, stackalloc float[] { 0, 0, w, 0, w - Slant, Under, 0, Under }); g.Rect(0, 0, w, 2f, 0x000020, .18f);
            g.Save(); g.Move(0f, Under / 2f); inside(); g.Restore(); g.Restore();
        }
        // Two small arrowheads, up for coming on and down for going off.
        private void Arrow(float x, bool up, int col, float a, float y = 0f)
        {
            if (a <= 0f) return; Head(x, y - 4f, up, col, a); Head(x, y + 3.5f, up, col, a);
        }
        private void Head(float x, float m0, bool up, int col, float a)
        {
            float s = 7f, v = up ? -3.4f : 3.4f, b = 1.6f;
            g.Poly(col, a, stackalloc float[] { x - s, m0 - v - b, x, m0 + v - b, x, m0 + v + b, x - s, m0 - v + b }); g.Poly(col, a, stackalloc float[] { x, m0 + v - b, x + s, m0 - v - b, x + s, m0 - v + b, x, m0 + v + b });
        }

        // ---- one change ----

        private float Turned => IO(P(_age, Swap, .55f));
        private void Portrait(GoalBarInk.Shape face, float dy, float a)
        {
            if (face == null || a <= 0f) return; float w = 142f, h = w * face.H / Math.Max(1f, face.W), top = Math.Min(0f, (Slim - h) * .22f);
            g.Lay(face, -6f, dy + top + 2f, w, h, a, -1);
        }
        private float NameAt(GoalBarInk.Shape face) => face == null && OffFace == null && OnFace == null ? 34f : 158f;
        private void Change()
        {
            float s = Turned;
            if (s < 1f) { float a = P(_age, .15f, .35f) * (1f - P(s, .6f, .4f)); Portrait(OffFace, s * Slim, a); Arrow(NameAt(OffFace) + 8f, false, Off, P(_age, .42f, .4f) * (1f - P(s, .1f, .4f)), 67f + s * 40f); }
            if (s > 0f) { Portrait(OnFace, -(1f - s) * Slim, P(s, .1f, .4f)); Arrow(NameAt(OnFace) + 8f, true, In, P(_age, Swap + .42f, .35f), 67f); }
        }
        // 0 who goes off, 1 "교체 아웃", 2 who comes on, 3 "교체 투입, …", 4 the strip: who went off, 5 how he did
        private Line SubLine(int i)
        {
            float s = Turned, gone = 1f - P(_age, Shuts - .1f, .2f), room = W - 158f - 130f; bool on = i is 2 or 3; float x = NameAt(on ? OnFace : OffFace), wide = room + 158f - x;
            if (i < 4)
            {
                float t0 = on ? Swap + .3f : .3f, p = OC(P(_age, i % 2 == 0 ? t0 : t0 + .12f, .4f)), dy = on ? -(1f - s) * 40f : s * 40f, a = p * (on ? P(s, .5f, .4f) : 1f - P(s, .05f, .4f)) * gone;
                return i % 2 == 0 ? new Line(x + (1f - p) * 22f, 33f + dy, 31f, wide, a, -1, _s.Ink) : new Line(x + 24f + (1f - p) * 22f, 67f + dy, 20f, wide - 24f, a, -1, Soft);
            }
            float h = Hanging(Swap + .25f), y = Slim + Under / 2f - (Under + 4f) * (1f - h), b = P(h, .55f, .4f);
            return i == 4 ? new Line(48f, y, 20f, 236f, b, -1, StripInk) : new Line(W - 70f - 30f, y, 18f, 196f, b, 1, StripSoft);
        }

        // ---- sent off ----

        private void Sent()
        {
            bool red = _s.Back is var k && (k >> 16) > 140 && (k >> 8 & 255) < 60 && (k & 255) < 70; int glow = red ? 0x3d000c : 0xd7122e; float m0 = IO(P(_age, 1f, .6f)), far = W * L(.25f, .62f, m0);
            if (m0 > 0f) for (float x = 0f; x < far; x += 6f) { float q = 1f - x / far; g.Rect(x, 0, 6f, Slim, glow, (Bright ? .55f : .95f) * m0 * q); }
            float c0 = OC(P(_age, .55f, .5f)); if (c0 <= 0f) return; float turn = Cos((1f - IO(P(_age, .55f, .95f))) * TAU), w = MathF.Max(.05f, MathF.Abs(turn));
            g.Save(); g.Move(Math.Min(112f + Math.Min(Reach, W - 330f) + 38f, W - 160f), L(Slim + 50f, Slim / 2f, c0)); g.Turn(.12f); g.Size(w, 1f); g.Pill(-20f, -27f, 40f, 54f, 6f, White, red || Bright ? 1f : .9f); g.Pill(-17.5f, -24.5f, 35f, 49f, 4f, turn < 0f ? 0xa80f26 : 0xf0203c); g.Restore();
        }
        private void Dots()
        {
            for (int i = 0; i < Men; i++)
            {
                bool last = i == Men - 1; float x = W - 70f - 36f - (10 - i) * 21f, a = P(_age, 1.75f + i * .025f, .2f), l = last ? P(_age, 2.65f, .4f) : 0f; if (a <= 0f) continue;
                if (l > 0f) g.Ring(x, 0f, 5.6f, 1.8f, StripSoft, .7f * l); if (l < 1f) g.Disc(x, l * 9f, 6.2f, last && _age > 2.5f ? Bright ? 0xff8a98 : 0xe02840 : StripInk, a * (1f - l));
            }
        }
        // 0 who, 1 "퇴장", 2 the strip before, 3 the strip after
        private Line RedLine(int i)
        {
            float gone = 1f - P(_age, Shuts - .1f, .2f), p = OC(P(_age, i == 0 ? .35f : .5f, .4f)); int ink = Bright && _age > 1.4f ? _s.Ink : _s.Ink;
            if (i == 0) return new Line(112f + (1f - p) * 22f, 33f, 31f, W - 330f, p * gone, -1, ink); if (i == 1) return new Line(112f + (1f - p) * 22f, 67f, 20f, 200f, p * gone, -1, Soft);
            float h = Hanging(1.5f), r = IO(P(_age, 2.7f, .4f)), y = Slim + Under / 2f - (Under + 4f) * (1f - h), b = P(h, .55f, .4f);
            return new Line(26f, y + (i == 2 ? -r : 1f - r) * 12f, 20f, 224f, b * (i == 2 ? 1f - P(r, 0f, .5f) : P(r, .5f, .5f)), -1, i == 2 ? StripInk : Bright ? 0xffb3bd : 0xd3122c);
        }

        // ---- several at once: 0 "AS 로마 세 명 교체", then who comes on, then who goes off ----

        private Line TriLine(int i)
        {
            int n = Several; float gone = 1f - P(_age, Shuts - .1f, .2f), step = (W - 116f - 106f) / n; if (i == 0) return new Line(116f, 23f, 18f, W - 240f, P(_age, .35f, .3f) * gone, -1, Soft);
            int k = (i - 1) % n; float x = 116f + k * step, wide = step - 16f;
            if (i <= n) { float p = OC(P(_age, .5f + k * .14f, .4f)); return new Line(x + (1f - p) * 22f, 59f, 29f, wide, p * gone, -1, _s.Ink); }
            float h = Hanging(1.6f), q = OC(P(_age, 1.8f + k * .1f, .35f)), y = Slim + Under / 2f - (Under + 4f) * (1f - h); return new Line(x + (1f - q) * 16f, y, 20f, Math.Min(wide, W - 100f - x), q * P(h, .55f, .4f), -1, StripSoft);
        }
    }
}
