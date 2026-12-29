using System;

namespace SeasonReview
{
    internal sealed partial class GoalBar
    {
        // The corners of the Europa gates and the Shield.
        private static void Octagon(Span<float> points, float x, float y, float r, float turn = TAU / 16f)
        {
            for (int i = 0; i < 8; i++)
            {
                float a = turn + i * TAU / 8f;
                points[2 * i] = x + r * Cos(a); points[2 * i + 1] = y + r * Sin(a);
            }
        }

        private void OctFill(float x, float y, float r, int colour, float alpha = 1f, float turn = TAU / 16f)
        {
            if (alpha <= 0f || r <= 0f) return;
            Span<float> p = stackalloc float[16]; Octagon(p, x, y, r, turn); g.Poly(colour, alpha, p);
        }

        // Paint the sides of a gate without walking the empty middle.
        private void Gate(float x, float y, float r, float w, int colour, float alpha, float turn = TAU / 16f)
        {
            if (alpha < .002f || w <= 0f) return;
            float d = w * .5f / Cos(TAU / 16f), outer = r + d, inner = Math.Max(0f, r - d);
            float mx = Math.Max(x, W - x), my = Math.Max(y, H - y), inside = inner * Cos(TAU / 16f);
            if (inside * inside > mx * mx + my * my) return;
            float a = Cos(turn), b = Sin(turn);
            for (int i = 1; i <= 8; i++)
            {
                float q = turn + i * TAU / 8f, c = Cos(q), d1 = Sin(q);
                if (!(x + Math.Max(a, c) * inner < 0f || x + Math.Min(a, c) * inner > W || y + Math.Max(b, d1) * inner < 0f || y + Math.Min(b, d1) * inner > H))
                    Quad(x + outer * a, y + outer * b, x + outer * c, y + outer * d1, x + inner * c, y + inner * d1, x + inner * a, y + inner * b, colour, alpha);
                a = c; b = d1;
            }
        }

        private void StrokeBar(float x, float y, float dx, float dy, float width, int col, float alpha = 1f)
        {
            float k = width * .5f / MathF.Sqrt(dx * dx + dy * dy), sx = -dy * k, sy = dx * k;
            Quad(x + sx, y + sy, x + dx + sx, y + dy + sy, x + dx - sx, y + dy - sy, x - sx, y - sy, col, alpha);
        }

        private void MotionEdge(float start, int first, int second = -1)
        {
            float p = OC(P(t, start, .36f)); if (p <= 0f) return;
            Sl(W * .283f, 11f, H * p, 24f * p, first, p);
            if (second >= 0) Sl(W * .283f + 17f, 5f, H * p, 24f * p, second, p);
        }

        // Europa League. Through the gates to the badge, then through the word.
        private void MotionRoar()
        {
            const int Orange = 0xff6a00, Pale = 0xffb27a;
            float open = OQ(P(t, 0f, .36f)), z = IC(P(t, 4.08f, .32f)); if (open <= 0f || z >= 1f) return;
            if (open < .88f || z > 0f)
            {
                // A clockwise octagon alone opens the bar. Wind the box the other way to open a hole in it.
                Span<float> path = stackalloc float[28]; Octagon(path, W / 2f, H / 2f, (z > 0f ? z : open) * W * .62f);
                if (z > 0f)
                {
                    path[16] = path[0]; path[17] = path[1];
                    path[18] = path[19] = path[20] = path[25] = path[26] = path[27] = 0f;
                    path[21] = path[23] = H; path[22] = path[24] = W;
                }
                g.ClipPoly(path[..(z > 0f ? 28 : 16)]);
            }
            g.Rect(0f, 0f, W, H, _s.Back);
            float aside = IO(P(t, 1.36f, .44f)), cx = L(W / 2f, W * .63f, aside), cy = L(H / 2f, H * .42f, aside);
            float go = t * .55f + OC(P(t, .05f, 1f)) * 2.4f + IO(P(t, 2.94f, .5f)) * .9f + z * 2f;
            for (int i = 0; i < 9; i++)
            {
                float d = Mod(i / 9f + go / 3f, 1f), r = 16f * MathF.Pow(52f, d), a = Cl(d * 3f) * (1f - aside * .66f) * (i % 3 == 0 ? 1f : .75f);
                Gate(cx, cy, r, 2f + r * .075f, i % 3 == 0 ? Orange : i % 3 == 1 ? 0x6b2d06 : 0x3a2414, a, TAU / 16f + (1f - d) * .7f + Sin(go * .6f) * .2f);
            }
            for (int i = 0; i < 14; i++)
            {
                float a = i * TAU / 14f + .2f, d = Mod(i * .37f + go * .9f, 1f), r = 30f + d * W * .6f, length = 20f + d * 60f;
                float x = cx + Cos(a) * r, y = cy + Sin(a) * r;
                if (x < -3f || x > W + 3f || y < -3f || y > H + 3f) continue;
                StrokeBar(x, y, Cos(a) * length, Sin(a) * length, 2f + d * 3f, i % 2 == 1 ? Orange : Pale, d * (1f - aside * .8f) * .9f);
            }
            float hit = P(t, .76f, .45f);
            if (hit > 0f && hit < 1f) for (int i = 0; i < 3; i++)
                Gate(W / 2f, H / 2f, H * .55f + OC(hit) * (W * .5f - i * 70f), 26f * (1f - hit), i == 0 ? Orange : Pale, 1f - hit);
            if (!HasParts) Fallback(aside);
            else if (t > .26f)
            {
                float e = P(t, .26f, .5f), h0 = H * L(.06f, 1.3f, IC(e)) * (1f + Wob(t - .76f, 15f, 5f) * .1f) + P(t, .76f, .6f) * 30f;
                float h = L(h0, H * .43f, aside), x = L(W / 2f, W * .15f, aside), y = L(H * .52f, H * .285f, aside), change = Cl((aside - .86f) * 8f);
                OctFill(x, y, h * .5f, _s.Back, 1f - aside);
                Pic("uel_s", x, y, h, 1f - change, (1f - OC(e)) * TAU / 8f * 3f);
                Pic("uel_f", W * .15f, H * .5f, H * .86f, change);
            }
            MotionEdge(1.6f, Orange);
            for (int i = 0; i < Word.Length; i++)
            {
                var l = MotionLetter(i); if (l == null) continue;
                float age = t - 1.6f - l.Index * .1f; if (age <= 0f) continue;
                float p = Cl(age / .32f), s = L(.05f, 1f, IC(p)), x = L(cx, l.X, IC(p)), y = L(cy, l.Y, IC(p)), k = P(age, .3f, .36f), b = Bump(t - 2.98f - l.Index * .06f);
                if (k < 1f) Gate(x, y, (62f * s + OC(k) * 46f) * l.Zoom, 7f * (1f - k) * Math.Max(.3f, s) * l.Zoom, Orange, p < 1f ? 1f : 1f - k);
                s *= 1f + b * .14f + Wob(age - .32f, 18f, 8f) * .16f;
                if (b > .5f) l.Col = Pale;
                l.Put(x - l.X, y - l.Y, 0f, s, s);
            }
            Score();
        }

        private static float DialTick(float time, float step)
        {
            float k = MathF.Floor(time / step);
            return k + BK(Cl((time / step - k) * 1.9f), 2f);
        }

        // Only the left and right arcs of the larger dials are visible.
        private void DialRing(float cx, float r, int colour, float alpha)
        {
            if (alpha < .002f) return;
            if (r <= H / 2f + 16f) { g.Ring(cx, H / 2f, r, 30f, colour, alpha); return; }
            float a = MathF.Asin((H / 2f + 1f) / (r - 15f));
            if (cx + Cos(a) * (r - 15f) < W) g.Ring(cx, H / 2f, r, 30f, colour, alpha, -a, a);
            g.Ring(cx, H / 2f, r, 30f, colour, alpha, PI - a, PI + a);
        }

        // Conference League. Seven dials click into place, then dial in the letters.
        private void MotionRoad()
        {
            const int Green = 0x1edc3c, Light = 0xb9ffc4;
            float open = IO(P(t, 0f, .42f)), z = IO(P(t, 4.08f, .34f)); if (open <= 0f || z >= 1f) return;
            bool sweep = open < 1f || z > 0f;
            g.Save(); if (sweep) g.ClipPie(W / 2f, H / 2f, W, -PI / 2f + z * TAU, -PI / 2f + open * TAU);
            float aside = IO(P(t, 1.38f, .42f)), cx = L(W / 2f, W * .63f, aside), turn = DialTick(Math.Max(0f, 1f - t), .166f);
            float late = DialTick(Cl(t - 2.94f, 0f, .76f), .15f), radius = L(118f, 150f, aside);
            bool fixedRings = aside == 1f && !sweep;
            if (!fixedRings || !g.LoadField())
            {
                g.Rect(0f, 0f, W, H, _s.Back);
                for (int i = 0; i < 7; i++)
                    DialRing(cx, radius + i * 46f, i % 2 == 1 ? 0x0f2417 : 0x102c1a, Cl((t - .1f - i * .03f) * 6f) * (1f - aside * .45f));
                if (fixedRings) g.KeepField();
            }
            for (int i = 0; i < 7; i++)
            {
                float alpha = Cl((t - .1f - i * .03f) * 6f) * (1f - aside * .45f); if (alpha < .002f) continue;
                float r = radius + i * 46f, dir = i % 2 == 1 ? 1f : -1f, ang = -PI / 2f + dir * (turn * (.42f + i * .07f) + late * .26f + aside * .5f);
                int n = 20 + i * 6;
                for (int j = 0; j < n; j++)
                {
                    float a = ang + j * TAU / n, x = cx + Cos(a) * r, y = H / 2f + Sin(a) * r;
                    if (x < -16f || x > W + 16f || y < -16f || y > H + 16f) continue;
                    float w = j == 0 ? 30f : 12f, h = j == 0 ? 10f : 3f;
                    if (MathF.Abs(Sin(a)) > .7071f) (w, h) = (h, w);
                    g.Dot(x - w / 2f, y - h / 2f, w, h, j == 0 ? Green : 0x135c25, alpha);
                }
            }
            if (t > 1f && t < 1.5f) for (int i = 0; i < 7; i++)
            {
                float p = Cl(P(t, 1f, .5f) * 2.4f - i * .22f);
                if (p > 0f && p < 1f) DialRing(W / 2f, 118f + i * 46f, i % 2 == 1 ? Light : Green, Sin(p * PI) * .95f);
            }
            if (!HasParts) Fallback(aside);
            else
            {
                float h = L(H * 1.02f * OC(P(t, .12f, .34f)) * (1f + Wob(t - 1f, 15f, 5f) * .14f) + P(t, 1f, .4f) * 34f, H * .4f, aside);
                float x = L(W / 2f, W * .15f, aside), y = L(H * .5f, H * .305f, aside), change = Cl((aside - .86f) * 8f);
                g.Disc(x, y, h * .54f, _s.Back, 1f - aside);
                Pic("uecl_s", x, y, h, Cl((t - .1f) * 9f) * (1f - change), turn * -.78f);
                Pic("uecl_f", W * .15f, H * .5f, H * .8f, change);
            }
            MotionEdge(1.6f, Green);
            for (int i = 0; i < Word.Length; i++)
            {
                var l = MotionLetter(i); if (l == null) continue;
                float age = t - 1.56f - l.Index * .085f; if (age <= 0f) continue;
                if (age >= .5f) l.Put();
                else
                {
                    float k = DialTick(.5f - age, .125f); int n = (int)k;
                    g.Save(); g.ClipBox(l.X - 60f * l.Zoom, H * .06f, 120f * l.Zoom, H * .6f);
                    char original = l.C;
                    for (int s = 0; s < 2; s++)
                    {
                        int id = n + s; float offset = k - id, scale = Math.Max(.2f, 1f - Math.Abs(offset) * .55f);
                        if (Math.Abs(offset) > .8f) continue;
                        l.C = id == 0 ? original : Spin(l, "RKTGNSOEVABDL", i * 5 + id * 3); l.Col = id == 0 ? White : Green;
                        float sx = Math.Min(1f, 112f * l.Zoom / Math.Max(1f, (Of(l.Font.Face, l.C)?.W ?? 1f) * l.Font.Size));
                        l.Put(0f, offset * H * .62f + (1f - scale) * l.M / 2f, 0f, sx, scale, id == 0 ? 1f : .8f);
                        l.C = original;
                    }
                    g.Restore();
                }
                float b = t - 3f - l.Index * .12f;
                if (b > 0f && b < .3f) g.Ring(l.X, l.Y, (48f + b * 70f) * l.Zoom, 5f * (1f - b / .3f), Green, 1f - b / .3f);
            }
            Score(); g.Restore();
            if (sweep)
            {
                float angle = -PI / 2f + (open < 1f ? open : z) * TAU, dx = Cos(angle) * W, dy = Sin(angle) * W;
                StrokeBar(W / 2f, H / 2f, dx, dy, 14f, Green); StrokeBar(W / 2f, H / 2f, dx, dy, 4f, White);
            }
        }

        // League Cup. The bull knocks the gates apart and tosses the letters.
        private void MotionLcup()
        {
            const int Red = 0xe3131b, Dust = 0xd9f5e6;
            float age = t - .5f, aside = IO(P(t, 1.3f, .42f)), z = P(t, 4.04f, .4f), zx = L(-H, W + H * .9f, IO(z)); if (z >= 1f) return;
            bool parts = HasParts;
            if (zx < W)
            {
                float shake = Wob(age, 55f, 7f) * 10f + Wob(t - .27f, 55f, 12f) * 4f;
                g.Save(); if (zx > 0f) g.ClipBox(zx, 0f, W, H); g.Move(shake, shake * .4f);
                g.Rect(-20f, -20f, W + 40f, H + 40f, _s.Back);
                if (age > 0f)
                {
                    float run = t * 160f + OC(P(t, .4f, 1f)) * 260f;
                    for (int i = 0; i < 9; i++)
                    {
                        float x = Mod(i * 130f - run, 1170f) - 150f;
                        if (x > W + 50f || x < -116f) continue;
                        Sl(x, i % 2 == 1 ? 66f : 30f, H, 30f, i % 2 == 1 ? 0x00713e : 0x00a45c, (1f - aside * .35f) * .85f);
                    }
                }
                float broken = OC(P(t, .5f, .5f));
                if (broken < 1f)
                {
                    float w = W / 2f * OQ(P(t, 0f, .26f)) + (age < 0f ? Wob(t - .27f, 30f, 9f) * 10f : 0f), skew = broken * 34f;
                    for (int side = 0; side < 2; side++)
                    {
                        g.Save(); g.Move(side * W, 0f); g.Size((1f - side * 2f) * Math.Max(.02f, 1f - broken * 1.05f), 1f);
                        for (int i = 0; i < 5; i++)
                        {
                            float y = i * H / 5f, end = (i + 1) * H / 5f - 3f;
                            Quad(0f, y, w, y - skew * (1f - i / 2.5f), w, end - skew * (1f - (i + 1) / 2.5f), 0f, end, i % 2 == 1 ? 0xe8f4ec : White, 1f);
                        }
                        StrokeBar(8f, H - 8f, w - 18f, 16f - skew - H, 20f, Red);
                        g.Rect(w - 18f, -skew, 18f, H + skew * 2f, Red); g.Restore();
                    }
                }
                if (age > 0f && age < .95f) for (int i = 0; i < 26; i++)
                {
                    float a = i * 2.4f, v = (170f + i % 6 * 85f) * OC(Cl(age / .9f)), x = W / 2f + Cos(a) * v * 1.7f, y = H * .55f + Sin(a) * v * .55f + age * age * 110f;
                    if (x < -32f || x > W + 32f || y < -24f || y > H + 24f) continue;
                    g.Save(); g.Move(x, y); g.Turn(a + age * 7f); g.Rect(-15f, -4f, 30f, 8f, i % 4 == 0 ? Red : White, 1f - age / .95f); g.Restore();
                }
                if (age > 0f && age < .8f) for (int i = 0; i < 14; i++)
                {
                    float q = i * TAU / 14f, k = OC(age / .8f);
                    g.Disc(W / 2f + Cos(q) * (80f + k * 330f), H * .72f + Sin(q) * (30f + k * 70f), 26f * (1f - k) + 4f, Dust, (1f - age / .8f) * .85f);
                }
                if (!parts) Fallback(aside);
                else if (t > .45f)
                {
                    float swing = age > 0f ? Sin(age * 7.5f) * .13f * (1f - aside) * MathF.Exp(-age * .4f) : 0f;
                    float h = L(L(H * .6f, H * 1.24f, IC(P(t, .34f, .18f))) + P(t, .5f, .7f) * 30f, H * .42f, aside);
                    float x = L(W / 2f, W * .15f, aside), y = L(H * .54f, H * .34f, aside) - Sin(aside * PI) * 18f, change = Cl((aside - .84f) * 7f);
                    Pic("lcup_h", x, y, h, 1f - change, swing - Bump(t - 1.4f, .36f) * .55f);
                    Pic("lcup_f", W * .15f, H * .5f, H * .9f, change);
                }
                MotionEdge(1.6f, White, Red);
                float right = 0f;
                for (int i = 0; i < Word.Length; i++)
                {
                    var l = MotionLetter(i); if (l == null) continue;
                    float dt = t - 1.4f - l.Index * .1f; if (dt <= .00001f) continue;
                    float p = Cl(dt / .44f), x = L(W * .2f, l.X, p), y = l.Y + l.M / 2f - Sin(p * PI) * H * (.5f - .06f * l.Index) + (1f - p) * 30f;
                    float land = dt - .44f, squash = Wob(land, 22f, 8f) * .35f, b = Bump(t - 3f - l.Index * .07f, .32f);
                    float turn = (p - 1f) * TAU + Wob(land, 16f, 5f) * .14f + b * (i % 2 == 1 ? .12f : -.12f), scale = 1f;
                    // A longer word has more letters in the air at once. Leave room for the preceding turn.
                    if (l.N > 4) squash *= .45f;
                    if (l.N > 4 && t < 2.15f)
                    {
                        scale = L(.46f, 1f, p * IC(p));
                        float a = Cos(turn), d = Sin(turn), half = (Of(l.Font.Face, l.C)?.W ?? .7f) * l.Font.Size * (1f + squash) * scale / 2f;
                        float rise = l.M * (1f - squash) * scale / 2f, radius = Math.Abs(a) * half + Math.Abs(d) * rise;
                        if (p < 1f)
                        {
                            x = Math.Min(l.X, Math.Max(x, right + radius + 2f)) - d * rise;
                            y = Math.Max(y, a * rise + Math.Abs(d) * half + Math.Abs(a) * rise + 4f);
                        }
                        right = x + d * rise + radius;
                    }
                    g.Save(); g.Move(x, y - b * 16f); g.Turn(turn);
                    g.Size((1f + squash) * scale, (1f - squash) * scale); l.Put(-l.X, -l.Y - l.M / 2f); g.Restore();
                    if (land > 0f && land < .3f) for (int s = -1; s <= 1; s += 2)
                    {
                        float v = l.Y + l.M / 2f, step = s * l.Zoom;
                        Tri(x + step * (40f + land * 140f), v, x + step * (62f + land * 160f), v, x + step * (54f + land * 150f), v - 14f * (1f - land / .3f), Dust, 1f - land / .3f);
                    }
                }
                Score(); g.Restore();
            }
            if (z > 0f)
            {
                var head = parts ? Part("lcup_h") : Whole;
                for (int i = 1; i < 4; i++) g.Draw(head, zx - i * 36f, H * .52f, H * 1.1f, .4f - i * .1f, .05f, Dust);
                g.Draw(head, zx, H * .52f + Sin(t * 40f) * 4f, H * 1.15f, 1f, .08f);
            }
        }

        // Community Shield. The plate rolls out the field, the letters flip like medals.
        private void MotionShield()
        {
            const int Gold = 0xe0b64a, Pale = 0xf3d27a, Bright = 0xd8222d;
            float roll = IO(P(t, 0f, .48f)), z = IO(P(t, 4.04f, .4f)), ph = H * .94f; if (z >= 1f) return;
            float edge = z > 0f ? L(W + ph * .6f, -ph * .6f, z) : L(-ph * .6f, W + ph * .6f, roll);
            bool parts = HasParts;
            if (edge > 0f)
            {
                g.Save(); if (edge < W) g.ClipBox(0f, 0f, edge, H);
                g.Rect(0f, 0f, W, H, _s.Back);
                float aside = IO(P(t, 1.44f, .42f)), w = W / 14f, h = H / 4f;
                for (int b = 0; b < 4; b++) for (int i = b % 2; i < 14; i += 2)
                {
                    float a = t - .64f - Math.Abs(i + .5f - 7f) * .045f - b * .03f, u = t - 1.5f - (14 - i) * .03f, v = t - 2.96f - (i + b * 1.4f) * .04f;
                    float p = (v > 0f && v < .44f ? v : u > 0f && u < .44f ? u : a > 0f && a < .44f ? a : 0f) / .44f, s = Math.Abs(Cos(p * PI));
                    int col = p > .15f && p < .85f ? aside > .5f ? Bright : Gold : p > 0f ? Bright : (i * 3 + b) % 4 == 0 ? 0xa00a14 : 0x8d0811;
                    g.Rect(i * w + w / 2f * (1f - s), b * h, w * s + .5f, h + .5f, col, 1f - aside * .35f);
                }
                if (!parts) Fallback(aside);
                else if (t > .28f)
                {
                    float spin = (1f - OC(P(t, .28f, 1f))) * TAU * 2.5f, s = Cos(spin + aside * TAU);
                    float size = L(H * 1.16f * (1f + Wob(t - .64f, 16f, 6f) * .05f) + P(t, .66f, .6f) * 22f, H * .72f, aside);
                    float x = L(W / 2f, W * .15f, aside), y = L(L(-H * .7f, H * .5f, IC(P(t, .28f, .36f))) - Math.Abs(Wob(t - .64f, 13f, 5f)) * 16f, H * .4f, aside);
                    g.Save(); g.Move(x, y); g.Size(Math.Max(.06f, Math.Abs(s)), 1f);
                    OctFill(0f, 0f, size * .555f + 5f, s < 0f ? Gold : Pale);
                    Pic("shield_s", 0f, 0f, size, 1f, 0f, s > 0f ? -1 : 0xc9ced6);
                    if (s <= 0f) g.Ring(0f, 0f, size * .36f, 5f, 0x9aa1ab, 1f, TAU / 16f, TAU, 8);
                    float glint = -size + Mod(spin + t * 1.4f, 2f) * size;
                    if (glint > -size * .57f && glint < size * .76f)
                    {
                        Span<float> oct = stackalloc float[16]; Octagon(oct, 0f, 0f, size * .5f); g.ClipPoly(oct);
                        Quad(glint, -size, glint + size * .16f, -size, glint - size * .2f, size, glint - size * .36f, size, White, .5f);
                    }
                    g.Restore();
                }
                float hit = P(t, .64f, .4f);
                if (hit > 0f && hit < 1f) for (int i = 0; i < 2; i++)
                    Gate(W / 2f, H * .5f, H * .58f + OC(hit) * (W * .42f - i * 70f), 18f * (1f - hit), i == 0 ? Pale : White, 1f - hit);
                float label = OC(P(t, 1.9f, .34f));
                if (parts) Text("COMMUNITY SHIELD", W * .15f, H * .9f + (1f - label) * 12f, new Type("mo", 14.5f), White, label, .5f);
                MotionEdge(1.66f, Pale, White);
                for (int i = 0; i < Word.Length; i++)
                {
                    var l = MotionLetter(i); if (l == null) continue;
                    float age = t - 1.62f - l.Index * .1f; if (age <= 0f) continue;
                    float q = Cl(age / .46f), p = OC(q), s = Cos((1f - p) * PI * 2.5f), dy = -Sin(q * PI) * H * .12f, b = t - 2.98f - l.Index * .08f;
                    float beat = b > 0f && b < .4f ? Cos(b / .4f * TAU) : 1f;
                    bool blank = s < 0f || p < .5f;
                    if (blank || p < .917f)
                    {
                        g.Save(); g.Move(l.X, l.Y + dy); g.Size(blank ? Math.Max(.05f, Math.Abs(s)) : s, 1f);
                        OctFill(0f, 0f, 52f * l.Zoom, s < 0f ? Gold : Pale, blank ? 1f : 1f - Cl((p - .5f) * 2.4f)); g.Restore();
                    }
                    if (blank) continue;
                    if (beat < 0f) l.Col = Pale;
                    l.Put(0f, dy, 0f, Math.Max(.05f, Math.Abs(s * beat)));
                }
                Score(); g.Restore();
            }
            if (roll < 1f || z > 0f)
            {
                float turn = edge / (ph * .5f);
                OctFill(edge, H / 2f, ph * .55f, Pale, 1f, TAU / 16f + turn);
                g.Draw(parts ? Part("shield_s") : Whole, edge, H / 2f, ph, 1f, turn);
            }
        }

        // Copa del Rey. Draw the rim, then let three waves fill and empty the bar.
        private void MotionCopa()
        {
            const int Navy = 0x1a1033, Pink = 0xff8a9f;
            float p = IO(P(t, .1f, .62f)), z = IC(P(t, 4.04f, .4f)), aside = IO(P(t, 1.4f, .42f)); if (z >= 1f) return;
            float level = L(L(H + 30f, -26f, p), H + 34f, z), amp = 16f * (1f - P(t, .7f, 1.2f)) + 4f + P(t, 4.04f, .2f) * 12f;
            bool surface = level + amp * 1.45f > 0f;
            if (p < 1f || z > 0f)
            {
                float line = 2f * (W + H) * (z > 0f ? 1f - z : OC(P(t, 0f, .34f)));
                if (line > 0f) g.Rect(2f, 0f, Math.Min(W - 2f, line), 7f, Navy);
                line -= W - 4f; if (line > 0f) g.Rect(W - 7f, 2f, 7f, Math.Min(H - 2f, line), Navy);
                line -= H - 4f; if (line > 0f) g.Rect(Math.Max(0f, W - 2f - line), H - 7f, Math.Min(W - 2f, line), 7f, Navy);
                line -= W - 4f; if (line > 0f) g.Rect(0f, Math.Max(0f, H - 2f - line), 7f, Math.Min(H, line + 2f), Navy);
            }
            if (p <= 0f) return;
            Span<float> path = stackalloc float[208];
            if (surface)
            {
                for (int i = 2; i >= 0; i--)
                {
                    float k = i * .8f, y = level - (i == 2 ? 20f : i * 9f); int n = 0;
                    if (y - amp * 1.45f >= H) { if (i == 0) return; continue; }
                    path[n++] = -10f; path[n++] = H + 60f;
                    for (int x = -10; x <= W + 20f; x += 14)
                    {
                        path[n++] = x; path[n++] = y + Sin(x * .013f + t * 7f + k) * amp + Sin(x * .027f - t * 5f + k * 2f) * amp * .45f;
                    }
                    path[n++] = W + 20f; path[n++] = H + 60f;
                    if (i == 0) g.ClipPoly(path[..n]); else g.Poly(i == 2 ? Pink : Navy, 1f, path[..n]);
                }
            }
            g.Rect(0f, -20f, W, H + 90f, _s.Back);
            for (int i = 0; i < 4; i++)
            {
                float y = H * (.2f + i * .25f) + level * .25f, phase = t * (1.8f + i * .3f) + i * 2f; int n = 0;
                for (int x = -10; x <= W + 20f; x += 18) { path[n++] = x; path[n++] = y + Sin(x * .009f + phase) * 22f; }
                for (float x = W + 20f; x >= -10f; x -= 18f) { path[n++] = x; path[n++] = y + 26f + Sin(x * .009f + phase + .5f) * 26f; }
                g.Poly(i % 2 == 1 ? 0xff3a5e : 0xb80026, (.9f - i * .12f) * (1f - aside * .4f), path[..n]);
            }
            for (int i = 0; i < 26; i++)
            {
                float y = H * 1.1f - Mod(t * (.35f + i % 5 * .12f) + i * .137f, 1.25f) * H, x = Mod(i * .618f, 1f) * W + Sin(t * 3f + i) * 8f;
                g.Ring(x, y, 4f + i % 4 * 3f, 2.5f, i % 3 == 0 ? White : Pink, (1f - aside * .55f) * .9f);
            }
            if (!HasParts) Fallback(aside);
            else
            {
                float rise = BK(P(t, .3f, .56f), 1.2f), h = L(H * 1.2f + P(t, .86f, .5f) * 30f, H * .9f, aside), x = L(W / 2f, W * .148f, aside);
                float y = L(L(H * 1.7f, H * .5f, rise) + Sin(t * 5f) * 6f * (1f - aside), H * .5f, aside), turn = Sin(t * 4.2f) * .07f * (1f - aside) + (1f - rise) * .3f;
                Pic("copa_s", x, y, h, 1f, turn, Navy);
                float label = BK(P(t, .84f, .34f), 1.8f); g.Save(); g.Move(x, y); g.Turn(turn);
                Pic("copa_t", h * .006f, -h * .17f, h * .25f * label, Cl(label * 2f)); g.Restore();
            }
            for (int i = 0; i < 3; i++)
            {
                float k = P(t, .84f + i * .08f, .6f); if (k <= 0f || k >= 1f) continue;
                g.Save(); g.Move(W / 2f, H * .5f); g.Size(1f, .5f);
                g.Ring(0f, 0f, H * .6f + OC(k) * W * .45f, 16f * (1f - k), i % 2 == 1 ? Navy : White, 1f - k);
                g.Restore();
            }
            MotionEdge(1.62f, Navy, White);
            for (int i = 0; i < Word.Length; i++)
            {
                var l = MotionLetter(i); if (l == null) continue;
                float age = t - 1.6f - l.Index * .1f; if (age <= 0f) continue;
                float e = BK(Cl(age / .46f), 1.7f), wave = Sin(t * 4f - l.Index * .8f) * (1f - P(t, 2.2f, .4f) * .8f), b = Wob(t - 2.94f - l.Index * .08f, 9f, 2.6f) * 16f;
                float y = l.Y + l.M / 2f + (1f - e) * H * .95f + wave * 4f - b, turn = wave * .035f + (1f - e) * .3f * (i % 2 == 1 ? 1f : -1f);
                for (int j = e < .98f ? 2 : 0; j >= 0; j--)
                {
                    g.Save(); g.Move(l.X, y + j * 13f * (1f - e)); g.Turn(turn); l.Col = j == 0 ? White : j == 1 ? Navy : Pink;
                    l.Put(-l.X, -l.Y - l.M / 2f); g.Restore();
                }
                float k = P(age, .16f, .4f); if (k <= 0f || k >= 1f) continue;
                g.Save(); g.Move(l.X, H * .62f); g.Size(1f, .3f); g.Ring(0f, 0f, (24f + k * 70f) * l.Zoom, 10f * (1f - k), White, 1f - k); g.Restore();
            }
            Score();
        }

        // Spanish Super Cup. Two fields meet, then the violet field opens from their lock.
        private void MotionSce()
        {
            const int Orange = 0xff4a14, Gold = 0xffc64a;
            float z = IC(P(t, 4.06f, .34f)); if (t < 0f || z >= 1f) return;
            m = IO(P(t, 1.42f, .42f));
            float push = t < .26f ? 0f : Sin((t - .26f) * 9f) * W * .13f * MathF.Exp(-1.3f * (t - .26f)) * (1f - P(t, 1.05f, .3f));
            float sx = W / 2f + push, win = OQ(P(t, 1.06f, .4f)), tooth = 17f * (1f + Wob(t - .26f, 30f, 6f));
            void Teeth(Span<float> p, float x, bool back = false)
            {
                for (int i = 0; i <= 8; i++) { int k = (back ? 8 - i : i) * 2; p[k] = x + (i % 2 == 1 ? tooth : -tooth); p[k + 1] = i * H / 8f; }
            }
            void Seam(float a, float b, int col)
            {
                Span<float> p = stackalloc float[36]; Teeth(p, a); Teeth(p[18..], b, true); g.Poly(col, 1f, p);
            }
            void Arrow(float x, float w, float k, int col, float a)
            {
                if (x + Math.Max(0f, w + k) + 34f < 0f || x + Math.Min(0f, w + k) > W) return;
                g.Poly(col, a, stackalloc float[] { x, 0, x + w, 0, x + w + k, H / 2f, x + w, H, x, H, x + k, H / 2f });
            }
            void Field(int d, int back, int col)
            {
                float e = IC(P(t, 0f, .26f)), edge = d > 0 ? 0f : W;
                g.Save();
                if (e < 1f || d < 0)
                {
                    Span<float> p = stackalloc float[22]; p[0] = p[20] = edge - d * 20f; p[1] = 0; p[21] = H;
                    Teeth(p[2..], L(edge, sx, e)); g.ClipPoly(p);
                }
                g.Rect(0, 0, W, H, back);
                for (int i = 0; i < 12; i++) Arrow(d * ((t * 120f + i * 100f) % 1200f) + (d < 0 ? W + 100f : -150f), 34f, d * 46f, col, .85f);
                g.Restore();
            }

            if (win < 1f) { Field(1, Orange, 0xe23a08); Field(-1, _s.Back, 0x2b2163); }
            float dz = z * W / 2f;
            for (int q = -1; q <= 1; q += 2)
            {
                g.Save();
                if (z > 0f) { g.ClipBox(q < 0 ? 0f : W / 2f + dz, 0f, W / 2f - dz, H); g.Move(q * dz, 0f); }
                if (win > 0f)
                {
                    float w = win * W * .52f, run = t * 46f + IO(P(t, 2.94f, .6f)) * 120f;
                    g.Save(); if (win < 1f) g.ClipBox(W / 2f - w, 0, w * 2f, H);
                    g.Rect(0, 0, W, H, _s.Back);
                    for (int s = -1; s <= 1; s += 2) for (int i = 0; i < 8; i++)
                        Arrow(W / 2f + s * ((i * 78f + run) % 624f + 20f), s * 26f, s * 46f, i % 4 == 0 ? 0xb5381a : 0x2b2163, 1f - m * .4f);
                    g.Restore();
                    if (win < 1f) for (int s = -1; s <= 1; s += 2) Seam(W / 2f + s * w, W / 2f + s * (w - 26f), s < 0 ? Gold : Orange);
                }
                if (t < 1.2f && t > .24f) Seam(sx - 6f, sx + 7f, Gold);
                for (int k = 0; k < 3; k++)
                {
                    float hit = k == 0 ? .26f : k == 1 ? .6f : .95f, v = (t - hit) / .36f; if (v <= 0f || v >= 1f) continue;
                    for (int i = 0; i < 12; i++)
                    {
                        float a = i * TAU / 12f + hit * 9f; g.Save(); g.Move(sx + Cos(a) * (20f + OC(v) * 150f), H / 2f + Sin(a) * (20f + OC(v) * 110f)); g.Turn(a);
                        g.Rect(-14f * (1f - v), -3, 28f * (1f - v), 6, i % 2 == 1 ? Gold : White); g.Restore();
                    }
                }
                if (!HasParts) Fallback(m);
                else
                {
                    float gap = t < 1.06f ? (1f - OC(P(t, .12f, .3f))) * W * .4f + 30f + Math.Abs(push) * .35f : 30f * (1f - OQ(P(t, 1.02f, .16f)));
                    float h = L(H * 1.12f * (1f + Wob(t - 1.1f, 16f, 6f) * .12f) + P(t, 1.1f, .4f) * 26f, H * .64f, m), x = L(sx, W * .148f, m), y = L(H * .5f, H * .38f, m);
                    var a = Part("sce_s");
                    if (gap <= 0f) g.Draw(a, x, y, h);
                    else for (int s = -1; s <= 1; s += 2)
                    {
                        g.Save(); g.Move(x + s * gap, y); g.Turn(s * gap / W * .9f);
                        g.Draw(a, s * h * a.W / (4f * a.H), 0, h, Cl((t - .12f) * 9f), 0f, -1, s < 0 ? 0f : .5f, 0f, s < 0 ? .5f : 1f); g.Restore();
                    }
                    float p = OC(P(t, 1.88f, .34f)); Pic("sce_t", W * .148f, H * .86f + (1f - p) * 12f, H * .135f, p);
                }
                float edge = OC(P(t, 1.64f, .36f)); Sl(W * .283f, 11f, H * edge, 24f * edge, Orange, edge); Sl(W * .283f + 17f, 5f, H * edge, 24f * edge, Gold, edge);

                g.Save(); g.ClipBox(W * .3f, 0, W, H);
                if (t > 1.6f) for (int i = 0; i < Word.Length; i++)
                {
                    var l = MotionLetter(i); if (l == null) continue;
                    int s = l.Left ? -1 : 1, pair = (l.N - 1) / 2 - Math.Min(i, l.N - 1 - i);
                    float v = t - 1.6f - .09f * pair / Math.Max(1, (l.N - 1) / 2); if (v <= 0f) continue;
                    float hit = v - .22f, mid = W * .632f + (Word == "GOAL" ? s * (pair == 0 ? 46f : 142f) : (l.X - W * .63f) * .90f);
                    float x = hit < 0f ? L(W * (s < 0 ? .2f : 1.1f), mid, IC(Cl(v / .22f))) : L(mid, l.X, BK(Cl(hit / .3f), 2.4f)), sq = Wob(hit, 20f, 8f) * .35f;
                    if (hit < 0f)
                    {
                        l.Col = s < 0 ? Orange : 0x4a38a8;
                        for (int j = 3; j > 0; j--) l.Put(x - l.X + s * j * 26f * l.Zoom, a: .9f - j * .2f);
                        l.Col = White;
                    }
                    l.Put(x - l.X + s * Wob(t - 2.98f, 11f, 3f) * 16f, sx: 1f - sq, sy: 1f + sq);
                }
                g.Restore();
                float burst = P(t, 1.82f, .3f);
                if (burst > 0f && burst < 1f) for (int i = 0; i < 10; i++)
                {
                    float a = i * TAU / 10f; g.Rect(W * .632f + Cos(a) * (20f + burst * 130f) - 5f, H * .36f + Sin(a) * (10f + burst * 70f) - 5f, 10, 10, i % 2 == 1 ? Gold : Orange, 1f - burst);
                }
                Score(); g.Restore(); if (z <= 0f) break;
            }
        }

        // Coppa Italia. A white wave follows the streams, the badge forms where they cross.
        private void MotionCoppa()
        {
            const int Navy = 0x14235c;
            float o = (OC(P(t, 0f, .42f)) + P(t, 0f, .36f)) * .5f, z = IO(P(t, 4.04f, .4f));
            if (o <= 0f || z >= 1f) return;
            m = IO(P(t, 1.4f, .44f));
            float start = L(-140f, W + 30f, o), end = L(-140f, W + 40f, z);
            static int Colour(int i) => i == 0 ? 0x009246 : i == 1 ? 0xffc62e : 0xce2b37;
            void Wave(float x, float left, int col)
            {
                Span<float> a = stackalloc float[44];
                for (int i = 0; i <= 10; i++)
                {
                    float d = Sin(i * PI / 10f) * 60f; int k = i * 2;
                    a[k] = x + d; a[42 - k] = left + d; a[k + 1] = a[43 - k] = i * H / 10f;
                }
                if (col < 0) g.ClipPoly(a); else g.Poly(col, 1f, a);
            }
            void Loop(int i, float head, float alpha)
            {
                // Trace both edges of the stroke in one path, with short joins at the bends.
                Span<float> a = stackalloc float[244];
                float tail = Math.Max(-.7f, head - 1.5f), r = H * (.70f - i * .12f), px = 0, py = 0, nx = 0, ny = 0;
                for (int k = 0; k <= 60; k++)
                {
                    float v = L(tail, head - i * .03f, k / 60f), angle = PI * .5f - v * TAU;
                    float x = W / 2f + (v < 0f ? v * W * .75f : v > 1f ? (v - 1f) * W * .75f : Cos(angle) * r * 1.5f * Sin(v * PI));
                    float y = H * .5f + (v < 0f || v > 1f ? H * (.32f - i * .1f) + Sin(v * 7f) * 8f : Sin(angle) * r * (.32f / .7f));
                    if (k > 0)
                    {
                        float dx = x - px, dy = y - py, d = MathF.Sqrt(dx * dx + dy * dy), ax = d > .001f ? -dy / d : nx, ay = d > .001f ? dx / d : ny;
                        float len = 10f / Math.Max(.95f, 1f + nx * ax + ny * ay), ex = (nx + ax) * len, ey = (ny + ay) * len;
                        int j = (k - 1) * 2; a[j] = px + ex; a[j + 1] = py + ey; a[242 - j] = px - ex; a[243 - j] = py - ey;
                        nx = ax; ny = ay;
                    }
                    px = x; py = y;
                }
                a[120] = px + nx * 10f; a[121] = py + ny * 10f; a[122] = px - nx * 10f; a[123] = py - ny * 10f;
                g.Poly(Colour(i), alpha, a); g.Disc(px, py, 11f, Navy, alpha);
            }
            void Ribbon(int i, float p)
            {
                float gust = Wob(t - 2.94f, 7f, 1.6f) * 7f, y = H * (.915f + i * .045f), far = (W + 30f) * p;
                float HeightAt(float x) => y + Sin(x * .0105f + t * 3.2f + i * .25f) * (9f + Math.Abs(gust)) * (.4f + x / W * .8f) - gust * (x / W);
                Span<float> pts = stackalloc float[224]; int n = 0;
                for (float x = 0; x <= far; x += 16f) { pts[n++] = x; pts[n++] = HeightAt(x); }
                for (float x = far; x >= 0; x -= 16f) { pts[n++] = x; pts[n++] = HeightAt(x) + H * .05f; }
                g.Poly(Colour(i), 1f, pts[..n]);
            }

            g.Save(); if (start < W || end > -60f) Wave(start, end, -1);
            g.Rect(0, 0, W, H, _s.Back);
            for (int i = 0; i < 3; i++)
            {
                if (m < 1f) Loop(i, L(-.7f, 1.9f, IO(P(t, .2f, 1f))), 1f - m);
                float p = OC(P(t, 1.5f + i * .06f, .7f)); if (p > 0f) Ribbon(i, p);
            }
            float wh = OC(P(t, .62f, .34f)) * (1f - Cl(m * 3f));
            if (wh > 0f) { g.Disc(W / 2f, H / 2f, H * .66f * wh, _s.Back); g.Ring(W / 2f, H / 2f, H * .66f * wh, 4f, Navy, 1f - m); }
            if (!HasParts) Fallback(m);
            else
            {
                var logo = Part("coppa_s");
                float h = L(H * (1f + Wob(t - 1f, 15f, 6f) * .1f) + P(t, 1f, .4f) * 22f, H * .62f, m), x = L(W / 2f, W * .146f, m), y = L(H * .5f, H * .36f, m);
                float w = h * logo.W / logo.H, dy = Sin(t * 3.6f) * 3f * (1f - m);
                if (t >= 1.18f) g.Draw(logo, x, y + dy, h);
                else for (int i = 0; i < 3; i++)
                {
                    float p = BK(P(t, .62f + i * .09f, .38f), 1.4f); if (p <= 0f) continue;
                    float a = i == 0 ? -.55f : i == 1 ? -.11f : .11f, b = i == 0 ? -.11f : i == 1 ? .11f : .55f;
                    g.Save(); g.ClipBox(x + a * w, y - h * .6f, (b - a) * w + .6f, h * 1.2f);
                    g.Draw(logo, x, y + (1f - p) * H * 1.1f * (i == 1 ? -1 : 1) + dy, h); g.Restore();
                }
                float name = OC(P(t, 1.9f, .34f)); Pic("coppa_t", W * .146f, H * .79f + (1f - name) * 12f, H * .08f, name, 0f, Navy);
            }
            float q = OC(P(t, 1.62f, .36f)); Sl(W * .283f, 11, H * q, 24f * q, Navy, q);
            if (t > 1.58f) for (int i = 0; i < Word.Length; i++)
            {
                var l = MotionLetter(i); if (l == null) continue;
                float v = t - 1.58f - l.Index * .07f; if (v <= 0f) continue;
                float p = OQ(Cl(v / .62f)), d = 1f - p, x = W * .55f * d, y = Sin(p * PI * 1.5f) * -46f * d * 1.6f, r = Cos(p * PI * 1.5f) * -.5f * d * 1.4f;
                if (y < 0f && Hangul(l.C) && Of(l.Font.Face, l.C) is { } glyph)
                    y = Math.Max(y, Cos(r) * (glyph.Top * l.Font.Size - l.M / 2f) + Math.Abs(Sin(r)) * glyph.W * l.Font.Size / 2f - l.Y + 1f);
                float b = t - 2.96f - l.Index * .08f;
                if (p < .985f) for (int k = 0; k < 3; k++) { l.Col = Colour(k); l.Put(x + (k + 1) * 17f * d * 1.4f * l.Zoom, y + (k + 1) * 5f * d, r); }
                l.Col = Navy; l.Put(x, y - Bump(b, .36f) * 12f, r + Wob(b, 10f, 3.4f) * .12f);
            }
            Score(); g.Restore();
            for (int i = 0; i < 3; i++)
            {
                if (o < 1f) Wave(start - i * 24f + 20f, start - i * 24f - 4f, Colour(i));
                if (z > 0f) Wave(end - i * 24f + 20f, end - i * 24f - 4f, Colour(i));
            }
        }

        // Italian Super Cup. Paint each face once, then turn the seventeen blinds.
        private void MotionSci()
        {
            if (t < 0f || t >= 4.492f) return;
            const int Sky = 0x19b5ff, Light = 0x4fd0ff, n = 17; float w = W / n;
            void LogoAt(float x, float y, float h, float d, bool dark)
            {
                var a = Part("sci_a"); var b = Part("sci_b"); float k = h / 384f;
                // Parts without placement use the original crop in thousandths.
                var (ax, ay) = a.Tall > 0f ? a.Place : (341f + a.W / 2f, 195f + a.H / 2f);
                var (bx, by) = b.Tall > 0f ? b.Place : (507f + b.W / 2f, 215f + b.H / 2f);
                g.Draw(a, x + (ax - 488f) * k - d, y + (ay - 387f) * k - d * .5f, (a.Tall > 0f ? a.Tall : a.H) * k, 1f, 0f, dark ? _s.Back : -1);
                g.Draw(b, x + (bx - 488f) * k + d, y + (by - 387f) * k + d * .5f, (b.Tall > 0f ? b.Tall : b.H) * k, 1f, 0f, dark ? Sky : Light);
            }
            void Face(int stage)
            {
                if (stage < 4)
                {
                    g.Rect(0, 0, W, H, stage == 1 ? 0x0f45ff : stage == 2 ? White : 0x0722a0);
                    float h = H * 1.3f + P(t, .5f, 1f) * 40f;
                    if (!HasParts) Fallback(0f);
                    else if (stage == 1) for (int s = -1; s <= 1; s += 2) LogoAt(W / 2f + s * (230f + t * 20f), H / 2f, h * .95f, 0f, true);
                    else if (stage == 2) LogoAt(W / 2f, H / 2f, h * 1.04f, 0f, true);
                    else LogoAt(W / 2f, H / 2f, h * 1.08f, (1f - OQ(P(t, .9f, .4f))) * 60f, false);
                    return;
                }
                for (int i = 0; i < n; i++)
                {
                    float v = (Sin(t * 1.6f - i * .6f) + 1f) / 2f;
                    g.Rect(i * w, 0, w + .6f, H, v > .6f ? 0x0d38e6 : v < .25f ? 0x0929b8 : _s.Back);
                }
                if (!HasParts) Fallback(1f);
                else
                {
                    LogoAt(W * .148f, H * .38f, H * .66f, Wob(t - 1.62f, 14f, 5f) * 5f, false);
                    float name = OC(P(t, 1.88f, .34f)); Pic("sci_t", W * .148f, H * .86f + (1f - name) * 12f, H * .125f, name);
                }
                float q = OC(P(t, 1.6f, .36f)); Sl(W * .283f, 11, H * q, 24f * q, White, q); Sl(W * .283f + 17f, 5, H * q, 24f * q, Sky, q);
                if (t > 1.62f) for (int i = 0; i < Word.Length; i++)
                {
                    var l = MotionLetter(i); if (l == null) continue;
                    float v = t - 1.62f - l.Index * .08f, b = t - 2.96f - l.Index * .09f;
                    if (v <= 0f) continue;
                    if (v >= .51f && (b <= 0f || b >= .44f)) { l.Put(); continue; }
                    float strip = Math.Max(28f * l.Zoom, ((Of(l.Font.Face, l.C)?.W ?? 0f) * l.Font.Size + 2f) / 4f);
                    for (int k = 0; k < 4; k++)
                    {
                        float a = v - k * .03f; if (a <= 0f) continue;
                        float p = OQ(Cl(a / .42f)), dy = (k % 2 == 1 ? 1 : -1) * ((1f - p) * H * .9f + Bump(b, .44f) * 20f);
                        g.Save(); g.ClipBox(l.X + (k - 2) * strip, 0, strip + .4f, H * .66f); l.Col = p < .7f ? Light : White; l.Put(0, dy); g.Restore();
                    }
                }
                Score();
            }

            Span<(int Face, float Scale, bool Back)> blinds = stackalloc (int, float, bool)[n];
            int mask = 0; bool turning = false;
            for (int i = 0; i < n; i++)
            {
                int k; float v;
                if (t > 4.08f + i * .012f) { k = 4; v = P(t, 4.08f + i * .012f, .22f); }
                else if (t > 1.34f + Math.Abs(i - 8) * .016f) { k = 3; v = P(t, 1.34f + Math.Abs(i - 8) * .016f, .26f); }
                else if (t > .78f + (16 - i) * .011f) { k = 2; v = P(t, .78f + (16 - i) * .011f, .2f); }
                else if (t > .42f + i * .011f) { k = 1; v = P(t, .42f + i * .011f, .2f); }
                else { k = 0; v = P(t, Math.Abs(i - 8) * .018f, .24f); }
                int face = v < .5f ? k : k + 1;
                blinds[i] = (face, Math.Abs(Cos(IO(v) * PI)), v >= .5f);
                mask |= 1 << face; turning |= v > 0f && v < 1f;
            }
            for (int stage = 1; stage <= 4; stage++)
            {
                if ((mask & (1 << stage)) == 0) continue;
                if (!turning && mask == 1 << stage) { Face(stage); return; }
                g.StartLayer(); Face(stage); g.EndLayer();
                for (int i = 0; i < n; i++)
                {
                    var (face, s, back) = blinds[i]; if (face != stage) continue;
                    float scale = Math.Max(.03f, s); g.Piece(i * w - .4f, 0, w + .8f, H, sx: scale);
                    if (s < .98f) g.Rect((i + .5f - scale * .5f) * w, 0, w * scale, H, back ? 0x9fdcff : 0x061a7d, (1f - s) * .55f);
                }
            }
        }

        // DFB-Pokal. Three falling bands carry the cup out in pieces.
        private void MotionPokal()
        {
            const int Red = 0xdd0000, Gold = 0xffce00;
            if (t < 0f || t >= 4.42f) return;
            float cov = IO(P(t, .32f, .3f)), band = H / 3f;
            if (cov < 1f) for (int i = 0; i < 3; i++)
            {
                float y = (IC(P(t, (2 - i) * .07f, .14f)) - 1f) * H * 1.3f + i * band;
                g.Rect(0, y, W, band + .6f, i == 0 ? _s.Back : i == 1 ? Red : Gold);
            }
            if (cov <= 0f) return;
            m = IO(P(t, 1.44f, .42f));
            ReadOnlySpan<float> hits = stackalloc float[] { .44f, .54f, .64f, .74f, .86f };
            float shake = 0;
            for (int i = 0; i < 3; i++) shake += Wob(t - i * .08f - .16f, 50f, 14f) * 4f;
            for (int i = 0; i < 5; i++) shake += Wob(t - hits[i], 55f, 13f) * (3f + i * 1.3f);
            for (int i = 0; i < 4; i++) shake += Wob(t - 1.78f - i * .12f, 60f, 15f) * 5f;

            bool falling = t > 4.08f; if (falling) g.StartLayer();
            g.Save(); if (cov < 1f) g.ClipBox(W * (1f - cov) / 2f, 0, W * cov, H);
            g.Rect(0, 0, W, H, _s.Back); g.Move(0, shake);
            for (int i = 0; i < 7; i++)
            {
                float phase = (t * 90f + OC(P(t, .4f, 1f)) * 160f) * (i % 2 == 1 ? 1 : -1), y0 = H * (i + .5f) / 7f;
                for (int j = -1; j < 6; j++)
                {
                    float x0 = Mod(j * 190f + phase + i * 60f, 1140f) - 150f; if (x0 + 130f < 0f || x0 >= W) continue;
                    g.Pill(x0, y0 - H * .045f, 130f, H * .09f, H * .045f, i % 3 == 0 ? 0x3a2c08 : i % 3 == 1 ? 0x3d0a0a : 0x241f14, 1f - m * .45f);
                }
            }
            float h = L(H * 1.22f + P(t, .9f, .5f) * 30f, H * .7f, m), x = L(W / 2f, W * .148f, m), y1 = L(H * .51f, H * .4f, m);
            bool pieces = HasParts; if (!pieces) Fallback(m);
            ReadOnlySpan<float> cuts = stackalloc float[] { 0, .17f, .42f, .53f, .66f, 1 };
            float lift = Bump(t - 1f, .4f) * 14f * (1f - m);
            if (t >= 1.86f) { if (pieces) Pic("pokal_s", x, y1, h); }
            else for (int i = 4; i >= 0; i--)
            {
                float hit = hits[4 - i], p = IC(P(t, hit - .16f, .16f)), a = cuts[i], b = cuts[i + 1]; if (p <= 0f) continue;
                float sq = Wob(t - hit, 24f, 9f) * .2f;
                if (pieces) g.Draw(Part("pokal_s"), x, y1 - lift + ((a + b) / 2f - .5f) * h - (1f - p) * H * 1.2f, h * (b - a) * (1f - sq), 1f, 0f, -1, 0f, a, 1f, b);
                float v = (t - hit) / .34f; if (v <= 0f || v >= 1f) continue;
                float yy = y1 + (b - .5f) * h;
                for (int s = -1; s <= 1; s += 2)
                {
                    float xx = x + s * (50f + OC(v) * 150f);
                    Tri(xx, yy - 5f * (1f - v), xx + s * 90f * (1f - v), yy, xx, yy + 5f * (1f - v), Gold, 1f - v);
                }
            }
            float age = t - .86f;
            if (age > 0f && m < 1f) for (int i = 0; i < 34; i++)
            {
                float a = i * 2.4f, v = OC(Cl(age / .9f)), xx = W / 2f + Cos(a) * (90f + i % 7 * 62f) * v * 1.1f;
                if (Math.Abs(xx - W / 2f) < h * .2f) continue;
                float yy = H * .35f + Sin(a) * 120f * v + age * age * 85f, s = Math.Abs(Cos(age * 8f + i));
                g.Save(); g.Move(xx, yy); g.Turn(a + age * 2f); g.Rect(-7f, -7f * s, 14f, 14f * s + 1f, i % 4 == 0 ? Red : i % 4 == 1 ? 0xfff3bd : Gold, 1f - m); g.Restore();
            }
            float name = OC(P(t, 1.92f, .34f)); if (pieces) Pic("pokal_t", W * .148f, H * .88f + (1f - name) * 12f, H * .125f, name);
            float q = P(t, 1.62f, .3f);
            for (int i = 0; i < 3; i++)
            {
                float k = IC(Cl(q * 1.5f - i * .2f)); if (k > 0f) Sl(W * .28f + i * 11f, 8, H * k, 22f * k, i == 0 ? White : i == 1 ? Red : Gold);
            }
            if (t > 1.61f) for (int i = 0; i < Word.Length; i++)
            {
                var l = MotionLetter(i); if (l == null) continue;
                float hit = t - 1.78f - l.Index * .12f, p = IC(Cl((hit + .17f) / .17f)); if (p <= 0f) continue;
                float sq = Wob(hit, 24f, 8f) * .22f, jump = Bump(t - 2.98f - l.Index * .07f, .26f), gy = l.Y + l.M / 2f;
                l.Col = jump > .2f ? Gold : White; l.Put(0, -(1f - p) * H * 1.1f - jump * 18f + sq * l.M / 2f, sx: 1f + sq, sy: 1f - sq);
                float v = hit / .34f; if (v <= 0f || v >= 1f) continue;
                if (Hangul(l.C) && Of(l.Font.Face, l.C) is { } glyph) gy += Math.Max(0f, glyph.H - glyph.Top) * l.Font.Size;
                for (int s = -1; s <= 1; s += 2) for (int k = 0; k < 3; k++)
                    g.Rect(l.X + s * (34f + OC(v) * (30f + k * 18f)) * l.Zoom - 4f, gy - 6f - Sin(v * PI) * (12f + k * 13f), 8, 8, k == 0 ? White : Gold, 1f - v);
                g.Rect(l.X - (40f + v * 20f) * l.Zoom, gy + 3f, (80f + v * 40f) * l.Zoom, 5f * (1f - v), Gold, 1f - v);
            }
            Score(); g.Restore();
            if (falling)
            {
                g.EndLayer();
                for (int i = 0; i < 3; i++) g.Piece(0, i * band, W, band, dy: IC(P(t, 4.08f + (2 - i) * .05f, .24f)) * H * 1.3f);
            }
        }

        // German Super Cup. Rows of flaps turn from the top down.
        private void MotionDsc()
        {
            const int Red = 0xdd0000, Gold = 0xffce00;
            if (t < 0f || t >= 4.5f) return;
            float w = W / 10f, h = H / 2f;
            void Mark(float x, float y, float height, float p)
            {
                float width = height * .92f, b = height * .27f, k = b * .5f;
                for (int i = 0; i < 3; i++)
                {
                    float e = Cl(p * 1.5f - i * .22f), at = x + (i == 1 ? 1 : -1) * (1f - OQ(e)) * height * 3f, top = y - height / 2f + i * (height - b) / 2f;
                    Quad(at - width / 2f + k, top, at + width / 2f + k * .4f, top, at + width / 2f - k, top + b, at - width / 2f - k * .4f, top + b, i == 0 ? White : i == 1 ? Red : Gold, Cl(e * 5f));
                }
                float q = Cl((p - .9f) * 10f); if (q <= 0f) return;
                Quad(x - width / 2f + b * .2f, y - height / 2f + b, x - width / 2f + b * 1.2f, y - height / 2f + b, x - width / 2f + b * 1.05f, y - b / 2f, x - width / 2f, y - b / 2f, White, q);
                Quad(x + width / 2f - b, y + b / 2f, x + width / 2f - b * .05f, y + b / 2f, x + width / 2f - b * .2f, y + height / 2f - b, x + width / 2f - b * 1.2f, y + height / 2f - b, Red, q);
            }
            void Running()
            {
                g.Rect(0, 0, W, H, _s.Back);
                for (int r = 0; r < 3; r++)
                {
                    g.Save(); g.Move(0, r * H / 3f);
                    for (int i = -1; i < 9; i++) Sl(Mod(i * 130f + t * 150f * (r == 1 ? 1 : -1), 1170f) - 130f, 72f, H / 3f - 8f, 16f, r == 0 ? 0x3a3f47 : r == 1 ? 0x6b1a1e : 0x5e521a);
                    g.Restore();
                }
                if (Whole != null) Fallback(0f);
                else Mark(W / 2f, H * .5f, H * .98f * (1f + Wob(t - 1.06f, 16f, 6f) * .08f) + P(t, .9f, .6f) * 30f, .25f + P(t, .5f, .56f) * .75f);
            }
            void Board()
            {
                if (t < 2.22f || !g.LoadField())
                {
                    g.Rect(0, 0, W, H, _s.Back);
                    for (int i = 3; i < 10; i++) g.Rect(i * w, (1 - i % 2) * h, w, h, 0x2c3037);
                    if (Whole != null) Fallback(1f);
                    else
                    {
                        Mark(W * .148f, H * .38f, H * .56f, 1f);
                        float p = OC(P(t, 1.88f, .34f));
                        Text("DEUTSCHER", W * .148f, H * .79f + (1f - p) * 12f, new Type("ub", 17f), 0xc9ced6, p, 1.5f);
                        Text("SUPERCUP", W * .148f, H * .905f + (1f - p) * 12f, new Type("ub", 24f), White, p);
                    }
                    float q = OC(P(t, 1.62f, .36f)); Sl(W * .283f, 11, H * q, 24f * q, Gold, q); Sl(W * .283f + 17f, 5, H * q, 24f * q, Red, q);
                    if (t >= 2.22f) g.KeepField();
                }
                if (t >= 1.6f) for (int i = 0; i < Word.Length; i++) { var l = MotionLetter(i); if (l != null) FlapLetter(l); }
                Score();
            }

            // The old top folds over the new one, the new bottom over the old one.
            void Half(int stage, float x, float y, bool top, float sy, float shade)
            {
                float half = h / 2f, height = sy * half, py = y + half - (top ? height : 0f);
                if (stage < 3) g.Rect(x, py, w, height, stage == 1 ? Gold : Red);
                else g.Piece(x, top ? y : y + half, w, half, dy: (top ? 1 : -1) * (half - height) / 2f, sy: sy);
                if (shade > 0f) g.Rect(x, py, w, height, 0, shade);
            }
            if (t >= .693f && t <= 1.34f) Running();
            else if (t >= 1.732f && t <= 4.08f) Board();
            else
            {
                Span<(int Stage, float Phase)> tiles = stackalloc (int, float)[20]; int mask = 0;
                for (int i = 0; i < 20; i++)
                {
                    int col = i % 10, row = i / 10;
                    float tile = t - col * .022f - row * .035f, turn = t - 1.34f - (9 - col) * .018f - row * .03f;
                    int k = tile > 4.08f ? 4 : turn > 0f ? 3 : tile > .26f ? 2 : tile > .13f ? 1 : 0;
                    float v = Cl((k == 4 ? tile - 4.08f : k == 3 ? turn : tile - k * .13f) / .2f);
                    tiles[i] = (k, v); if (v < 1f) mask |= 1 << k; if (v > 0f) mask |= 1 << (k + 1);
                }
                for (int stage = 1; stage <= 4; stage++)
                {
                    if ((mask & (1 << stage)) == 0) continue;
                    if (stage >= 3) { g.StartLayer(); if (stage == 3) Running(); else Board(); g.EndLayer(); }
                    for (int i = 0; i < 20; i++)
                    {
                        var (k, v) = tiles[i]; if (stage != k && stage != k + 1) continue;
                        float x = i % 10 * w, y = i / 10 * h;
                        if (stage == k)
                        {
                            if (v >= 1f) continue;
                            Half(stage, x, y, false, 1f, 0f);
                            if (v < .5f) Half(stage, x, y, true, Math.Max(.01f, 1f - v * 2f), v * .7f);
                        }
                        else if (v >= 1f)
                        {
                            if (stage < 3) g.Rect(x, y, w, h, stage == 1 ? Gold : Red); else g.Piece(x, y, w, h);
                        }
                        else if (v > 0f)
                        {
                            g.Save(); if (k > 0 && v < .5f) g.ClipBox(x, y, w, h * Math.Min(v, .495f));
                            Half(stage, x, y, true, 1f, 0f); g.Restore();
                            if (v >= .5f) Half(stage, x, y, false, Math.Max(.01f, v * 2f - 1f), (1f - v) * .7f);
                        }
                    }
                }
            }
            if (t > .2f && t < 4.1f)
            {
                for (int i = t < 1.4f ? 1 : 3; i < 10; i++) g.Rect(i * w - 1f, 0, 2, H, 0, .28f);
                if (t < 1.4f) g.Rect(0, H / 2f - 1f, W, 2, 0, .28f);
            }
        }

        private void FlapLetter(Letter l)
        {
            const int Cell = 0x1b1d21; const string alphabet = "TSRKNEBHUMDF";
            bool again = t > 2.96f; int n = again ? 3 : 4 + (int)MathF.Round(l.Index);
            float step = again ? (t - 2.96f - l.Index * .08f) / .09f : (t - 1.6f) / .085f;
            float width = 100f * l.Zoom, half = 54f, left = l.X - width / 2f, pin = 6f * l.Zoom;
            char final = l.C;
            char LetterAt(int j) => j >= n || (again && j == 0) ? final : Spin(l, alphabet, again ? l.I * 7 + j * 4 : l.I * 5 + j * 3);
            void Show(char c, bool top, float sy, float shade)
            {
                g.Save(); g.Move(l.X, l.Y); g.Size(1f, Math.Max(.01f, sy)); g.ClipBox(-width / 2f, top ? -half : 0, width, half);
                g.Rect(-width / 2f, -half, width, half * 2f, Cell);
                // Wide passing letters must fit even the cell of a punctuation mark.
                float fit = c == final ? 1f : Math.Min(1f, (width - 2f * pin) / Math.Max(1f, (Of(l.Font.Face, c)?.W ?? 0f) * l.Font.Size));
                l.C = c; l.Put(-l.X, -l.Y, sx: fit); l.C = final;
                if (shade > 0f) g.Rect(-width / 2f, -half, width, half * 2f, 0, shade);
                g.Restore();
            }
            if (step < 0f || step >= n) { g.Rect(left, l.Y - half, width, half * 2f, Cell); l.Put(); }
            else
            {
                int id = (int)step; float v = step - id;
                char a = LetterAt(id), b = LetterAt(id + 1);
                Show(b, true, 1f, 0f); Show(a, false, 1f, 0f);
                if (v < .5f) Show(a, true, 1f - v * 2f, v * .6f); else Show(b, false, v * 2f - 1f, (1f - v) * .6f);
            }
            g.Rect(left, l.Y - 1.5f, width, 3f, 0x0d0e10);
            // Hangul fills its cells: the yellow pins would strike through the word.
            if (Word[0] >= 0xac00) return;
            g.Rect(left, l.Y - 5f, pin, 10f, 0xffce00); g.Rect(left + width - pin, l.Y - 5f, pin, 10f, 0xffce00);
        }
    }
}
