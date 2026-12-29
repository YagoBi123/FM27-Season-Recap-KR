using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>goal-bar-v1 (jacob 12-28 '오 이런식이야', '대회마다 다 만들자', '대회 화면만'): the goal screen of a league or cup as one flat bar in which everything
    /// happens: colours sweep in, the competition's logo fills the bar and steps aside, the word comes letter by letter, the score turns, the colours close it.
    /// This half is the skeleton and the clock; GoalBar.Scenes.cs holds the pattern and the moves of each of the 16 competitions, GoalBarInk paints,
    /// GoalBarLogo turns the user's own logo into the flat shapes the scenes move. live/mod-goalbar.js plays the same scenes in the coin shop: a change here
    /// belongs there too. System only: runs on a worker. Nothing of a competition's real logo is shipped.</summary>
    internal sealed partial class GoalBar
    {
        internal static readonly string[] Ids = { "nova", "roar", "road", "isle", "facup", "lcup", "shield", "liga", "copa", "sce", "seri", "coppa", "sci", "bund", "pokal", "dsc" };
        internal static bool Has(string id) => id != null && Array.IndexOf(Ids, id) >= 0;

        internal readonly struct Glyph { internal readonly GoalBarInk.Shape Shape; internal readonly float Adv, Ox, Top, W, H; internal Glyph(GoalBarInk.Shape s, float adv, float ox, float top, float w, float h) { Shape = s; Adv = adv; Ox = ox; Top = top; W = w; H = h; } }   // in parts of an em

        internal readonly string Id, Plate;
        internal float Width => _s.W;
        internal float Height => _s.H;
        internal int ClubNumber;
        internal int Home, Away, OldHome, OldAway; internal string Word = "GOAL"; internal string[] Marks = Array.Empty<string>();
        internal Func<string, char, Glyph?> Letters;
        internal Dictionary<string, GoalBarInk.Shape> Logo;   // the user's logo in flat parts, or null
        internal GoalBarInk.Shape Whole;                       // the logo as it is, or our own mark: stands in when there are no parts

        private readonly Scene _s; private readonly GoalBarInk g = new();
        private float W, H, t, c, m, u, tt, f;   // t: clock of what happens, c: clock of the opening, m: logo on its way aside, u: its drift, tt: the faster clock of the patterns, f: fade before the close

        /// <summary>plate: null for a goal of ours. Every other plate of a competition starts from its goal scene (PlateOf) and changes what it needs.</summary>
        internal GoalBar(string id, string plate = null) { Id = id; Plate = plate; _s = plate == null ? MotionOf(id) : PlateOf(plate, SceneOf(id)); W = _s.W; H = _s.H; }

        // ---- the clock ----

        private const float Rest = 3.92f, Closing = .55f, Quiet = 1.3f;
        /// <summary>When the picture is complete, in seconds after the start: from here on it only has to stay.</summary>
        internal float Settle => _s.Done - _s.From;
        /// <summary>Seconds since the start into the scene's own time. The moves run out softly and rest; the last half second closes the bar.</summary>
        internal float Clock(float age, float total)
        {
            if (age < 0 && ClubNumber > 0) return age;
            _age = age; _total = total; float left = total - age; if (left < Closing) return Rest + .03f + (4.5f - Rest - .03f) * Math.Clamp(1f - left / Closing, 0f, 1f);
            if (Plate == null) return Hold(age, total);
            float a = age + _s.From; return a <= 3.3f ? a : 3.3f + .62f * (1f - MathF.Exp(-(a - 3.3f) / .62f));
        }
        internal bool Resting(float age, float total) => !_s.Lives && total - age >= Closing && age + _s.From > 6.4f && age > Settle;
        /// <summary>Where a club's crest stands at this time: its middle and its side in units of the bar, and how much of it is to be seen. The crests are the game's own pictures and lie over the bar.</summary>
        internal (float X, float Y, float D, float O) CrestAt(int side, float at)
        {
            if (at < 0 && ClubNumber > 0) return (0, 0, 0, 0);
            if (_s.Crests != null) { _t = at; return _s.Crests(side, at); }
            float p = OC(P(at, ScoreStart, .35f)), h = _s.ScoreH; return (W * .63f + (side == 0 ? -1 : 1) * h * ((Two(side) ? 2.37f : 2.05f) + (1f - p) * .6f), H * _s.ScoreY, h * 1.08f, p * (1f - (Plate == null ? P(at, 3.95f, Id == "facup" ? .029f : .049f) : P(at, 3.98f, .2f))));
        }

        private bool Two(int side) => side == 0 ? Home > 9 || OldHome > 9 : Away > 9 || OldAway > 9;   // two figures need more room

        // ---- moving ----

        private static float Cl(float v, float a = 0f, float b = 1f) => Math.Max(a, Math.Min(b, v));
        private static float P(float t, float a, float d) => Cl((t - a) / d);
        private static float OC(float p) => 1f - (1f - p) * (1f - p) * (1f - p);
        private static float OQ(float p) { float q = 1f - p; return 1f - q * q * q * q * q; }
        private static float IC(float p) => p * p * p;
        private static float IO(float p) => p < .5f ? 4f * p * p * p : 1f - MathF.Pow(-2f * p + 2f, 3f) / 2f;
        private static float BK(float p, float s = 1.5f) => 1f + (s + 1f) * (p - 1f) * (p - 1f) * (p - 1f) + s * (p - 1f) * (p - 1f);
        private static float L(float a, float b, float p) => a + (b - a) * p;
        private static float Sin(float v) => MathF.Sin(v);
        private static float Cos(float v) => MathF.Cos(v);
        private static float Mod(float v, float n) { v %= n; return v < 0f ? v + n : v; }
        private const float TAU = MathF.Tau, PI = MathF.PI;

        // ---- drawing ----

        private GoalBarInk.Shape Part(string name) => Logo != null && Logo.TryGetValue(name, out var s) ? s : null;
        private void Pic(string name, float x, float y, float h, float a = 1f, float r = 0f, int col = -1) => g.Draw(Part(name), x, y, h, a, r, col);
        private void Sl(float x, float w, float h, float k, int col, float a = 1f) { if (a > 0f && w > 0f) g.Poly(col, a, stackalloc float[] { x + k, 0, x + w + k, 0, x + w - k, h, x - k, h }); }
        private void Beam(float x, float w, float k, int col, float a) { g.Save(); g.ClipBox(W * .31f, 0, W, H); Sl(x, w, H, k, col, a); g.Restore(); }

        private readonly struct Type { internal readonly string Face; internal readonly float Size; internal Type(string face, float size) { Face = face; Size = size; } }
        private static bool Hangul(char ch) => ch > 0x1100;
        private Glyph? Of(string face, char ch) => Letters(Hangul(ch) ? "p" : face, ch);
        private float Cap(Type f) => (Of(f.Face, 'H')?.Top ?? .7f) * f.Size;
        private float Wide(Type f, string s, float gap = 0f) { float x = 0f; foreach (char ch in s) x += (Of(f.Face, ch)?.Adv ?? .28f) * f.Size + gap; return x - gap; }
        /// <summary>Words round x on the line y.</summary>
        private void Text(string s, float x, float y, Type f, int col, float a = 1f, float gap = 0f, bool ink = false)
        {
            if (a <= 0f) return;
            if (ink && s.Length == 1 && Of(f.Face, s[0]) is { } one) x -= (one.Ox + one.W / 2f - one.Adv / 2f) * f.Size;   // round what is drawn, not round the step of the letter
            x -= Wide(f, s, gap) / 2f;
            foreach (char ch in s)
            {
                if (Of(f.Face, ch) is not { } l) { x += .28f * f.Size + gap; continue; }
                g.Lay(l.Shape, x + l.Ox * f.Size, y - l.Top * f.Size, l.W * f.Size, l.H * f.Size, a, col);
                x += l.Adv * f.Size + gap;
            }
        }

        // ---- the skeleton ----

        private sealed class Scene
        {
            internal float W, H, Push = 1.9f, Rush = 2f, Late = 1.76f, Step = .11f, WordY = .36f, ScoreY = .785f, ScoreH = 47f;
            internal int Back, Ink = 0xffffff; internal int[] Sweep = Array.Empty<int>(); internal char Open; internal Type Font, Figures; internal float[] X; internal bool Inward, Outward;
            internal float From, Done = 2.9f, Grey;   // From: the scene's time at the start; Done: when it is complete; Grey: how much colour is taken out
            internal Action Bare;    // in place of the whole bar
            internal Action Words;   // in place of the word and the score
            internal Func<int, float, (float X, float Y, float D, float O)> Crests;
            internal bool Lives; internal Func<int, Line> Lines;   // Lives: never at rest, something on it always moves
            internal string[] Needs = Array.Empty<string>();
            internal char Shut; internal Func<float> Cover; internal Action Behind, Front;   // where a competition opens in its own way
            internal Action Under, Hero, Side; internal Action<float> Beat; internal Action<Letter> Move;
        }

        /// <summary>One letter of the word on its way in. U: seconds since it started.</summary>
        private sealed class Letter
        {
            internal GoalBar On; internal char C; internal float X, Y, U, M, P; internal int I, N; internal Type Font; internal int Col;
            internal float Index => N > 4 ? I * 3f / (N - 1) : I;
            internal bool Left => I * 2 < N;
            internal float Zoom = 1f;   // letters of a long word are smaller, and so are their boxes
            internal void Put(float dx = 0f, float dy = 0f, float r = 0f, float sx = 1f, float sy = 1f, float a = 1f)
            {
                var g = On.g; if (a <= 0f || sx == 0f || sy == 0f) return;
                g.Save(); g.Move(X + dx, Y + dy); g.Turn(r); g.Size(sx, sy); On.Text(_one[C], 0f, M / 2f, Font, Col, a, 0f, true); g.Restore();
            }
        }
        private readonly Letter _letter = new();

        internal void Paint(byte[] into, int w, int h, float at, bool flip)
        {
            t = at; c = at < Rest ? at - _s.From : at;
            g.Begin(w, h, w / W, into);
            if (at < 0 && ClubNumber > 0)
            {
                // Keep the competition's own colours, backdrop and logo at the resting pose.
                t = c = 3.8f; m = f = 1f; u = 1.3f * _s.Push; tt = t + 1.25f * _s.Rush;
                g.Rect(0, 0, W, H, _s.Back);
                _s.Under?.Invoke();
                if (HasParts && _s.Hero != null) _s.Hero(); else AsItIs();
                _s.Side?.Invoke();
                float progress = IO(P(at, -1.4f, .4f));
                var face = Tall(_s.Figures.Face ?? "p", H * .51f);
                if (progress < 1f) Middle((ClubNumber - 1).ToString(), W * .63f, H * (.5f - progress), face, _s.Ink, 1f - progress, W * .54f);
                if (progress > 0f) Middle(ClubNumber.ToString(), W * .63f, H * (1.5f - progress), face, _s.Ink, progress, W * .54f);
                g.Finish(flip, _s.Grey);
                return;
            }
            if (Plate == null)
            {
                if (at >= 4.5f) return;
                PrepareMotion();
            }
            f = 1f - P(t, 3.98f, .2f); m = IO(P(t, 1.45f, .48f)); u = Cl(t - .3f, 0f, 1.3f) * _s.Push; tt = t + Cl(t - .3f, 0f, 1.25f) * _s.Rush;
            float Open(float d, float l) => t < Rest + .02f ? OC(P(c, d, l)) : 1f - IC(P(t, 4.26f - d * 1.5f, .24f));
            if (_s.Bare != null) { _s.Bare(); g.Finish(flip, 0f); return; }
            _s.Behind?.Invoke();
            for (int i = 0; i < _s.Sweep.Length; i++) { float q = Open(i * .075f, .3f); if (q > 0f) Shutter(q, _s.Sweep[i]); }
            float p = _s.Cover?.Invoke() ?? Open(_s.Sweep.Length * .075f, .32f);
            if (p > 0f)
            {
                g.Save(); if (p < 1f) Shutter(p, -1);
                g.Rect(0, 0, W, H, _s.Back); g.Alpha = f;
                _s.Under();
                if (Array.TrueForAll(_s.Needs, n => Part(n) != null)) _s.Hero(); else AsItIs();
                _s.Side?.Invoke();
                float z = P(t, 2.95f, .75f); if (z > 0f && z < 1f) _s.Beat?.Invoke(IO(z));
                if (_s.Words != null) _s.Words(); else { Say(); Score(); }
                g.Restore();
            }
            _s.Front?.Invoke();
            g.Finish(flip, _s.Grey);
        }

        // The logo that could not be taken apart, or our own mark: the same road through the bar.
        private void AsItIs()
        {
            float e = BK(P(t, .3f, .46f), 1.3f), h = L(H * 1.22f * e + u * 40f, H * .84f, m);
            g.Draw(Whole, L(W / 2f, W * .147f, m), L(H * .51f, H * .5f, m), h, Cl((t - .3f) * 8f), (1f - OC(P(t, .3f, .7f))) * -.45f);
        }

        private void Say()
        {
            string word = Word; int n = word.Length; if (n == 0) return;
            var font = _s.Font; bool own = word == "GOAL"; float size = own ? 1f : Math.Min(Hangul(word[^1]) || Hangul(word[0]) ? .9f : 1f, W * .5f / Math.Max(1f, Wide(font, word))), step = n > 4 ? _s.Step * 3f / (n - 1) : _s.Step;
            font = new Type(font.Face, font.Size * size); float cap = Cap(font), x = W * .63f - Wide(font, word) / 2f;
            for (int i = 0; i < n; i++)
            {
                float adv = (Of(font.Face, word[i])?.Adv ?? .28f) * font.Size, at = own ? W * (_s.X ?? Usual)[i] : x + adv / 2f; x += adv;
                if (word[i] == ' ') continue;
                float since = t - _s.Late - (_s.Inward ? Math.Min(i, n - 1 - i) : _s.Outward ? Math.Abs(i * 2 - n + 1) * .5f : i) * step; if (since <= 0f) continue;
                var l = _letter; l.On = this; l.C = word[i]; l.X = at; l.Y = H * _s.WordY; l.U = since; l.I = i; l.N = n; l.P = OC(Cl(since / .34f)); l.M = Hangul(word[i]) ? cap * 1.02f : cap; l.Font = font; l.Col = _s.Ink; l.Zoom = Math.Min(1f, own ? 1f : adv / (W * .13f));
                g.Save(); _s.Move(l); g.Restore();
            }
        }
        private static readonly float[] Usual = { .43f, .565f, .7f, .822f };

        // crest 2 - 0 crest: the crests are the game's own pictures and lie over the bar; the figure that changes rolls.
        private void Score()
        {
            float h = _s.ScoreH, cx = W * .63f, cy = H * _s.ScoreY, p = OC(P(t, ScoreStart, .35f)), r = IO(P(t, Plate == null ? ScoreStart + .42f : 2.54f, .34f)); if (p <= 0f) return;
            var font = _s.Figures; float cap = Cap(font); int col = _s.Ink;
            g.Save(); g.Alpha *= p;
            for (int side = 0; side < 2; side++)
            {
                int now = side == 0 ? Home : Away, old = side == 0 ? OldHome : OldAway; float x = cx + (side == 0 ? -1f : 1f) * (Two(side) ? .92f : .82f) * h;
                void Figure(int v, float y)
                {
                    string s = Num(v); float k = Math.Min(1f, h * 1.06f / Wide(font, s));
                    g.Save(); g.Move(x, cy + y); g.Size(k, 1f); Text(s, 0f, cap / 2f, font, col); g.Restore();
                }
                if (now == old) { Figure(now, 0f); continue; }
                g.Save(); g.ClipBox(cx - h * 1.5f, cy - h * .62f, h * 3f, h * 1.24f); if (r < 1f) Figure(old, -r * h * 1.3f); if (r > 0f) Figure(now, (1f - r) * h * 1.3f); g.Restore();
            }
            g.Rect(cx - h * .24f * p, cy - h * .065f, h * .48f * p, h * .13f, col);
            // the minutes of a hat-trick, at the free end of the line
            int skip = Math.Max(0, Marks.Length - 3), count = Marks.Length - skip; float wide = 50f, left = Math.Max(cx + h * (Two(1) ? 3.04f : 2.72f), W - 22f - count * (wide + 5f));
            // Leave the last minute inside even the narrower FA Cup bar.
            if (Plate == null && count > 0) wide = Math.Min(wide, (W - left - 8f) / count - 5f);
            for (int i = 0; i < count; i++)
            {
                float q = OC(P(t, 2.6f + i * .09f, .26f)), x = left + i * (wide + 5f); if (q <= 0f) continue;
                string s = MinuteText(i, Marks[i + skip]); var type = new Type("p", 21f); float k = Math.Min(1f, (wide - 6f) / Wide(type, s));
                g.Pill(x, cy - 14f + (1f - q) * 10f, wide, 28f, 4f, col, .16f * q); g.Save(); g.Move(x + wide / 2f, cy + (1f - q) * 10f); g.Size(k, 1f); Text(s, 0f, Cap(type) / 2f, type, col, q); g.Restore();
            }
            g.Restore();
        }

        // The way a competition opens and closes: colour >= 0 fills, below 0 cuts what follows.
        private void Shutter(float p, int colour)
        {
            bool cut = colour < 0; if (cut) g.BeginClip();
            void Add(ReadOnlySpan<float> q) { if (cut) g.AddClip(q); else g.Poly(colour, 1f, q); }
            void Box(float x, float y, float w, float h) => Add(stackalloc float[] { x, y, x + w, y, x + w, y + h, x, y + h });
            float x = L(-70f, W + 70f, p), k; Span<float> pts = stackalloc float[80]; int n = 0;
            if (p >= 1f) Box(0, 0, W, H);
            else switch (_s.Shut != 0 && t > Rest + .02f ? _s.Shut : _s.Open)
            {
                case 'L': Add(stackalloc float[] { -90, 0, x + 32, 0, x - 32, H, -90, H }); break;
                case 'R': Add(stackalloc float[] { W + 90, 0, W - x - 32, 0, W - x + 32, H, W + 90, H }); break;
                case 'M': k = W / 2f * p; Box(W / 2f - k, 0, k * 2f, H); break;
                case 'D': Add(stackalloc float[] { -200, 0, x + H * .55f, 0, x - H * .55f, H, -200, H }); break;
                case 'V': Box(0, 0, W, H / 2f * p + 1f); Box(0, H - H / 2f * p, W, H / 2f * p); break;
                case 'S': for (int i = 0; i < 4; i++) { k = W * Cl(p * 1.45f - i * .15f); Box(i % 2 == 1 ? W - k : 0, i * H / 4f - .5f, k, H / 4f + 1f); } break;
                case 'K': for (int i = 0; i < 10; i++) { k = H * Cl(p * 1.6f - MathF.Abs(i - 4.5f) * .12f); Box(i * W / 10f - .5f, i % 2 == 1 ? 0 : H - k, W / 10f + 1f, k); } break;
                case 'O': for (int i = 0; i < 8; i++) { k = (i + .5f) * TAU / 8f; pts[n++] = W / 2f + Cos(k) * p * W * .56f; pts[n++] = H / 2f + Sin(k) * p * W * .56f; } Add(pts[..n]); break;
                case 'C': for (int i = 0; i < 40; i++) { k = i * TAU / 40f; pts[n++] = W / 2f + Cos(k) * p * W * .54f; pts[n++] = H / 2f + Sin(k) * p * W * .54f; } Add(pts[..n]); break;
                case 'Z': pts[n++] = -90; pts[n++] = 0; for (int i = 0; i <= 8; i++) { pts[n++] = x + (i % 2 == 1 ? 38 : -38); pts[n++] = i * H / 8f; } pts[n++] = -90; pts[n++] = H; Add(pts[..n]); break;
                case 'W': pts[n++] = -90; pts[n++] = 0; for (int i = 0; i <= 16; i++) { pts[n++] = x + Sin(i * .5f + p * 5f) * 34f; pts[n++] = i * H / 16f; } pts[n++] = -90; pts[n++] = H; Add(pts[..n]); break;
                case 'T':
                    for (int i = 0; i < 9; i++) for (int d = 0; d < 2; d++)
                    {
                        float q = Cl(p * 1.9f - i * .1f), mid = (i + .5f) * W / 8f - W / 16f, h = W / 8f, y = d == 1 ? H : 0, s = d == 1 ? -1 : 1; if (q <= 0f) continue;
                        Add(stackalloc float[] { mid - h * q, y, mid + h * q, y, mid, y + s * H * 1.35f * q });
                    }
                    break;
            }
            if (cut) g.EndClip();
        }
    }
}
