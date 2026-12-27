using System;

namespace SeasonReview
{
    /// <summary>bar-plates-v1 (jacob 12-28 01:14 to 01:28 KST, mockups ov-next-1228/): everything else a match tells in the look of the goal bars. check, stands and
    /// cancel = a video check of a goal; against = a goal against; kickoff; half and full time; hat = the third goal; pens = the shoot-out; title.
    /// Each starts from the goal scene of the competition, so colours, pattern, logo and the way it opens are the competition's own, and tells its story
    /// on its own clock (_age, seconds since the start). Crests, the trophy, faces and names are the game's own pictures and words: CrestAt and LineAt say where.</summary>
    internal sealed partial class GoalBar
    {
        /// <summary>A word the letter packs cannot hold, to be shown over the bar. X, Y: its anchor (Side -1 left end, 0 middle, 1 right end), middle of the line; Wide: how much room it has.</summary>
        internal readonly struct Line { internal readonly float X, Y, Size, Wide, Shown; internal readonly int Side, Rgb; internal Line(float x, float y, float size, float wide, float shown, int side, int rgb) { X = x; Y = y; Size = size; Wide = wide; Shown = shown; Side = side; Rgb = rgb; } }

        internal bool Fresh;                                 // stands, cancel: nothing was up before, so the bar opens first
        internal int Doubt;                                  // check, stands: the side whose figure waits for the call
        internal int HomeColour = 0xc8142b, AwayColour = 0x7d1128;   // kickoff: the clubs' colours, dark enough for white letters
        internal string More = "";                           // check: "VAR"; pens: the line under the word at the end
        internal readonly int[][] Kicks = { new int[5], new int[5] };   // pens: 1 in, 2 not in, 0 still to come
        internal int KickSide = -1; internal float KickAt = -9f, WonAt = 1e6f;   // pens: the side that shoots now, when the last call came, when it was decided (_age)
        internal bool OwnTrophy;                             // title: a picture of the trophy stands at the left, so the logo stays away
        private float _age;

        /// <summary>How long a plate wants to stay, its close included.</summary>
        internal float Span => Plate switch { "check" => 3600f, "stands" => 3.3f, "cancel" => 3.7f, "against" => 5f, "kickoff" => 6.2f, "title" => 9.1f, "hat" => 6.8f, "pens" => 3600f, "half" or "full" => 6.7f, "sub" => 6.9f, _ => Slender ? 6.3f : 5.8f };
        internal int Loud => Last;
        /// <summary>The largest a crest gets on this plate; its box is laid out for that size and only made smaller.</summary>
        internal (float X, float Y, float D, float O) CrestSeat(int side)
        {
            if (Plate == null || _s.Crests == null) return CrestAt(side, 3.5f);
            float span = Math.Min(Span, 10f); var best = CrestAt(side, 3.5f);
            for (float a = .25f; a < span - .6f; a += .25f) { float at = Clock(a, span); var c = CrestAt(side, at); if (c.D > best.D) best = c; }
            Clock(0f, span); return best;
        }
        /// <summary>Seconds between two pictures while a plate that stays up has nothing new to tell.</summary>
        internal float Calm(float age) => Plate == "pens" && age > 1.2f && age - KickAt > 1.2f && age < WonAt ? .1f : 0f;
        internal int Lines => Plate switch { "kickoff" or "title" or "pens" => 2, "sub" => 6, "red" => 4, _ => Several > 0 ? 1 + Several * 2 : 0 };
        internal Line LineAt(int i) => _s.Lines != null ? _s.Lines(i) : default;

        // ---- colours: what stands out on the competition's bar, and two flat tones of it ----

        private (int Acc, int Low, int Mid) Tones => Id switch
        {
            "roar" => (0xff8a2b, 0x3a2412, 0xa8480a), "road" => (0x1edc3c, 0x0f3a1b, 0x17702a), "isle" => (0x00ff85, 0x5a1163, 0x8b2c97), "facup" => (0xffffff, 0x8f0a16, 0xb10d1c), "lcup" => (0xffffff, 0x00572f, 0x0a6d40),
            "shield" => (0xf3d27a, 0x7d0710, 0x970c16), "liga" => (0xffffff, 0x1b1b1f, 0xb01c1f), "copa" => (0xffffff, 0x1a1033, 0xa50022), "sce" => (0xffc64a, 0x3a2352, 0xb8360f), "seri" => (0x5fe0ff, 0x12297d, 0x1a55d8),
            "coppa" => (0x007a3b, 0x14235c, 0x007a3b), "sci" => (0x9ad8ff, 0x061a7d, 0x0f45ff), "bund" => (0xffffff, 0x1a1a1c, 0x8f0008), "pokal" => (0xffce00, 0x3a2c08, 0x7a5c10), "dsc" => (0xffce00, 0x3a3f47, 0x59606b), _ => (0x59d3ff, 0x1a1fb0, 0x2a2fd0)
        };
        private static float Light(int rgb) { static float V(int v) { float q = (v & 255) / 255f; return q <= .03928f ? q / 12.92f : MathF.Pow((q + .055f) / 1.055f, 2.4f); } return .2126f * V(rgb >> 16) + .7152f * V(rgb >> 8) + .0722f * V(rgb); }
        internal static int InkOn(int rgb) => Light(rgb) > .32f ? 0x14142e : White;
        private int Last => Id switch { "facup" or "liga" or "copa" or "bund" or "lcup" => White, "coppa" => 0xce2b37, _ => Tones.Acc };   // the third, loudest tile

        // ---- small tools ----

        private float Out => f * (t < Rest + .02f ? 1f : 1f - P(t, 4f, .25f));
        private void Middle(string s, float x, float y, Type type, int col, float a = 1f, float room = 0f)
        {
            float w = Wide(type, s), k = room > 0f ? Math.Min(1f, room / Math.Max(1f, w)) : 1f;
            g.Save(); g.Move(x, y); g.Size(k, k); Text(s, 0f, Cap(type) / 2f, type, col, a); g.Restore();
        }
        private void From(string s, float x, float y, Type type, int col, float a = 1f, float room = 0f) { float w = Wide(type, s); if (room > 0f) w = Math.Min(w, room); Middle(s, x + w / 2f, y, type, col, a, room); }
        private Type Tall(string face, float cap) => new(face, cap / (Cap(new Type(face, 100f)) / 100f));   // a face by the height of its letters, whatever its own proportions

        // A word whose letters draw together from the middle.
        private void Gather(string word, float x0, float x1, float y, float cap, float since, int col, float a = 1f, float step = .07f)
        {
            if (since <= 0f || word.Length == 0) return;
            string face = Hangul(word[0]) ? "p" : _s.Font.Face; float gap = 4f; var type = Tall(face, cap); float w = Wide(type, word, gap), k = Math.Min(1f, (x1 - x0) / w), x = -w / 2f, mid = (word.Length - 1) / 2f;
            g.Save(); g.Move((x0 + x1) / 2f, y); g.Size(k, k);
            for (int i = 0; i < word.Length; i++)
            {
                float adv = (Of(type.Face, word[i])?.Adv ?? .28f) * type.Size, p = OC(P(since, i * step, .32f)); x += adv + gap; if (word[i] == ' ' || p <= 0f) continue;
                g.Save(); g.Move(x - gap - adv / 2f + (i - mid) * (1f - p) * cap * .9f, 0f); g.Size(.9f + .1f * p, 1f); Text(_one[word[i]], 0f, cap / 2f, type, col, p * a); g.Restore();
            }
            g.Restore();
        }
        private static readonly Letters1 _one = new();
        private sealed class Letters1 { private readonly System.Collections.Concurrent.ConcurrentDictionary<char, string> _all = new(); internal string this[char c] => _all.GetOrAdd(c, v => v.ToString()); }   // no new string for every letter of every frame
        private static readonly string[] Numbers = Array.ConvertAll(new int[121], _ => (string)null);
        private static string Num(int v) => v < 0 || v > 120 ? v.ToString(System.Globalization.CultureInfo.InvariantCulture) : Numbers[v] ??= v.ToString(System.Globalization.CultureInfo.InvariantCulture);

        // "2 - 0" with one figure turning from what it was to what it is. "?" stands in while nobody knows.
        private void Tally(float cx, float cy, float h, string home, string homeNew, string away, string awayNew, float r, float a, int col)
        {
            if (a <= 0f) return;
            g.Save(); g.Alpha *= a; bool wide = home.Length > 1 || homeNew.Length > 1 || away.Length > 1 || awayNew.Length > 1;
            for (int side = 0; side < 2; side++)
            {
                string old = side == 0 ? home : away, now = side == 0 ? homeNew : awayNew; float x = cx + (side == 0 ? -1f : 1f) * (wide ? .92f : .82f) * h;
                if (old == now) { Figure(now, x, cy, h, col); continue; }
                g.Save(); g.ClipBox(cx - h * 1.5f, cy - h * .62f, h * 3f, h * 1.24f); if (r < 1f) Figure(old, x, cy - r * h * 1.3f, h, col); if (r > 0f) Figure(now, x, cy + (1f - r) * h * 1.3f, h, col); g.Restore();
            }
            g.Rect(cx - h * .24f, cy - h * .065f, h * .48f, h * .13f, col);
            g.Restore();
        }
        private void Figure(string s, float x, float y, float h, int col) => Middle(s, x, y, Tall(s == "?" ? "p" : _s.Figures.Face, h * .76f), col, 1f, h * 1.06f);

        // The colours cross the bar once.
        private void Across(float at, float d, int first, int second, float a = 1f)
        {
            float z = P(_age, at, d); if (z <= 0f || z >= 1f) return; z = IO(z);
            Sl(L(-170f, W + 80f, z), 90f, H, 30f, first, a); Sl(L(-290f, W + 80f, z), 44f, H, 30f, second, a);
        }
        private int Snow => Light(_s.Back) > .5f && Id != "facup" ? Tones.Mid : White;   // the second band, seen on a white bar too
        private void Halves(float at)   // two bands from the middle to both ends
        {
            float z = P(_age, at, .5f); if (z <= 0f || z >= 1f) return; var tone = Tones;
            for (int q = -1; q <= 1; q += 2) { Sl(W / 2f - 60f + q * L(-40f, W * .64f, OC(z)), 120f, H, q * 34f, Last == White ? tone.Low : Last); Sl(W / 2f - 30f + q * L(-120f, W * .64f, IO(z)), 60f, H, q * 34f, Snow); }
        }

        private (float, float, float, float) Crest(float x, float y, float d, float a) => (x, y, d, Math.Clamp(a * Closed, 0f, 1f));
        private float Closed => 1f - P(_t, 3.98f, .2f);
        private float _t;   // the time CrestAt was asked for

        // ---- the plates ----

        private Scene PlateOf(string plate, Scene s)
        {
            s.Beat = null; s.From = 1.95f; float done;
            switch (plate)
            {
                case "check": Check(s); done = 1.2f; break;
                case "stands": Stands(s); done = 1.1f; break;
                case "cancel": Cancel(s); done = 1.9f; break;
                case "against": Against(s); done = 2f; break;
                case "kickoff": Kickoff(s); done = 4.6f; break;
                case "half": case "full": Whistle(s); done = 1.8f; break;
                case "hat": Hat(s); done = 5f; break;
                case "pens": Pens(s); done = 1f; break;
                case "title": Title(s); done = 6.3f; break;
                case "sub": SlimOf(s); done = 3.2f; break;
                case "red": SlimOf(s); done = 3.2f; break;
                case "tri2": case "tri3": case "tri4": case "tri5": SlimOf(s); done = 2.9f; break;
                default: s.From = Quiet; s.Grey = .72f; return s;
            }
            s.Done = s.From + done;
            return s;
        }

        // The bar is already up: it is there from the first frame and only closes in the competition's own way.
        private void Up(Scene s)
        {
            var cover = s.Cover; var front = s.Front;
            s.From = 2.6f; s.Cover = () => t < Rest + .02f ? Fresh ? .02f + .98f * OC(P(_age, 0f, .28f)) : 1f : cover?.Invoke() ?? 1f - IC(P(t, 4.26f - s.Sweep.Length * .1125f, .24f));
            s.Front = () => { if (t >= Rest + .02f) front?.Invoke(); };
        }

        /// <summary>The check: a screen is drawn round VAR, a line runs across it again and again, the seconds count, and the figure in question is a "?".</summary>
        private void Check(Scene s)
        {
            s.Lives = true; s.Words = () =>
            {
                float a = P(_age, .3f, .25f) * f, d = OC(P(_age, .3f, .6f)), x = W * .43f, y = H * .115f, w = 250f, h = 88f, thick = 5f; int ink = _s.Ink, acc = Tones.Acc;
                g.Save(); g.Alpha *= a;
                float way = d * 2f * (w + h);   // the frame draws itself, clockwise
                g.Rect(x, y, Math.Min(w, way), thick, ink); g.Rect(x + w - thick, y, thick, Cl(way - w, 0f, h), ink); float back = Cl(way - w - h, 0f, w); g.Rect(x + w - back, y + h - thick, back, thick, ink); float up = Cl(way - 2f * w - h, 0f, h); g.Rect(x, y + h - up, thick, up, ink);
                string word = More.Length > 0 ? More : "VAR"; var type = Tall(_s.Font.Face, 52f); float gap = 12f, wide = Wide(type, word, gap), k = Math.Min(1f, (w - 40f) / wide), at = x + w / 2f - wide * k / 2f;
                for (int i = 0; i < word.Length; i++) { float adv = (Of(type.Face, word[i])?.Adv ?? .28f) * type.Size * k, p = OC(P(_age, .42f + i * .1f, .3f)); g.Save(); g.Move(at + adv / 2f, y + h / 2f + (1f - p) * 22f); g.Size(k, 1f); Text(_one[word[i]], 0f, 26f, type, ink, p); g.Restore(); at += adv + gap * k; }
                if (_age > .65f)
                {
                    float z = L(-60f, w + 30f, IO((_age - .65f) % 1.5f / 1.5f)); g.Save(); g.ClipBox(x + thick, y + thick, w - 2f * thick, h - 2f * thick);
                    g.Rect(x + z - 54f, y, 54f, h, acc, .3f); g.Rect(x + z, y, 4f, h, acc); g.Restore();
                }
                float rx = x + w + 26f, room = W - rx - 18f; From(Word, rx, y + 24f, Tall("p", 23f), acc, 1f, room);
                int sec = Math.Clamp((int)(_age - .35f), 0, 5999); var clock = Tall("p", 25f); string min = Num(sec / 60); From(min, rx, y + h - 20f, clock, ink); float cx = rx + Wide(clock, min) + 3f; From(":", cx, y + h - 20f, clock, ink); cx += Wide(clock, ":") + 3f; From(Num(sec % 60 / 10), cx, y + h - 20f, clock, ink); From(Num(sec % 10), cx + Wide(clock, "0"), y + h - 20f, clock, ink);
                g.Restore();
                string hs = Num(Home), aw = Num(Away); Tally(W * .63f, H * _s.ScoreY, _s.ScoreH, hs, Doubt == 0 ? "?" : hs, aw, Doubt == 1 ? "?" : aw, IO(P(_age, .35f, .4f)), P(_age, .12f, .2f) * f, ink);
            };
            s.Crests = (side, at) => ScoreCrest(side, P(_age, .12f, .2f));
        }
        private float Roomy => Home > 9 || Away > 9 || Plate is "stands" or "cancel" or "hat" && (OldHome > 9 || OldAway > 9) ? .32f : 0f;   // two figures on a side push the crests out
        private (float, float, float, float) ScoreCrest(int side, float a) => Crest(W * .63f + (side == 0 ? -1f : 1f) * _s.ScoreH * (2.05f + Roomy), H * _s.ScoreY, _s.ScoreH * 1.08f, a);

        /// <summary>The goal stands: colours burst to both ends, the letters draw together, the figure turns back.</summary>
        private void Stands(Scene s)
        {
            Up(s); s.Words = () =>
            {
                float z = P(_age, .3f, .6f); if (z > 0f && z < 1f) Beam(L(W * .28f, W * 1.05f, IO(z)), 80f, 26f, Tones.Mid, .55f);
                Gather(Word, W * .37f, W * .89f, H * .37f, 66f, _age - .2f, _s.Ink, f);
                string hs = Num(Home), aw = Num(Away); Tally(W * .63f, H * _s.ScoreY, _s.ScoreH, Doubt == 0 ? "?" : hs, hs, Doubt == 1 ? "?" : aw, aw, IO(P(_age, .25f, .4f)), f, _s.Ink);
                Halves(0f);
            };
            s.Crests = (side, at) => ScoreCrest(side, 1f);
        }

        /// <summary>It does not stand: the colour runs out from right to left, GOAL is struck through and the score goes back.</summary>
        private void Cancel(Scene s)
        {
            Up(s); s.Words = () =>
            {
                const int Ash = 0x3a3d4d, Pale = 0xe6e7ee; float x = L(W + 60f, W * .315f, IO(P(_age, .02f, .45f)));
                string hs = Num(Home), aw = Num(Away), was = Num(Doubt == 0 ? OldHome : OldAway); if (was == (Doubt == 0 ? hs : aw)) was = "?";
                void Row(int col) => Tally(W * .63f, H * _s.ScoreY, _s.ScoreH, Doubt == 0 ? was : hs, hs, Doubt == 1 ? was : aw, aw, IO(P(_age, .95f, .4f)), f, col);
                if (_age < .5f) Row(_s.Ink);
                g.Save(); g.ClipPoly(stackalloc float[] { x + 24f, 0, W + 90f, 0, W + 90f, H, x - 24f, H }); g.Alpha = 1f; g.Rect(0, 0, W, H, Ash); g.Alpha = f;
                float gone = 1f - IC(P(_age, 1.05f, .22f)); Middle("GOAL", W * .63f, H * .37f, Tall(_s.Font.Face, 72f), 0x8b8fa3, gone, W * .5f);
                g.Rect(W * .63f - 215f, H * .37f - 5f, 430f * OC(P(_age, .55f, .28f)), 9f, White, gone);
                Gather(Word, W * .38f, W * .88f, H * .37f, 66f, _age - 1.22f, White); Row(Pale);
                g.Restore(); if (_age < .5f) Sl(x - 5f, 9f, H, 24f, Pale);
            };
            s.Crests = (side, at) => ScoreCrest(side, 1f);
        }

        /// <summary>A goal against: the same bar, but low, slow and without a flash.</summary>
        private void Against(Scene s)
        {
            if (Id is "shield" or "dsc" or "bund") { var hero = s.Hero; s.Hero = () => { g.Save(); g.Move(W * .14f, H * .47f); g.Size(.82f, .82f); g.Move(-W * .148f, -H * .5f); hero(); g.Restore(); }; }   // the name in these logos is wider than this low bar
            s.W = 700f; s.H = 118f; s.From = 2.1f; s.Grey = .42f; s.Sweep = Array.Empty<int>(); s.Behind = s.Front = null; s.Open = s.Shut = 'M'; s.Cover = () => t < Rest + .02f ? OC(P(_age, 0f, .45f)) : 1f - IO(P(t, 4.02f, .42f));
            s.Words = () =>
            {
                Middle(Word, W * (Id == "facup" ? .43f : .4f), H / 2f, Tall(Word.Length > 0 && Hangul(Word[0]) ? "p" : _s.Font.Face, 35f), _s.Ink, .86f * P(_age, .3f, .4f) * f, W * (Id == "facup" ? .15f : .19f));
                float cx = W * .735f, h = 62f, r = IO(P(_age, .9f, .55f)); Tally(cx, H / 2f, h, Num(OldHome), Num(Home), Num(OldAway), Num(Away), r, P(_age, .25f, .3f) * f, _s.Ink);
                float u = OC(P(_age, 1.45f, .5f)); int side = Away != OldAway ? 1 : -1; if (Away != OldAway || Home != OldHome) g.Rect(cx + side * h * .82f - 24f * u, H / 2f + 42f, 48f * u, 4f, _s.Ink, .55f * f);
            };
            s.Crests = (side, at) => Crest(W * .735f + (side == 0 ? -1f : 1f) * (Roomy > 0f ? 138f : 134f), H / 2f, Roomy > 0f ? 58f : 68f, P(_age, .25f, .3f));
        }

        /// <summary>Kick-off: the logo alone and large, then the two clubs close in on it with their own colours.</summary>
        private void HalfClip(bool left, float x, float inner) { if (left) g.ClipPoly(stackalloc float[] { x - 60f, 0, inner + 24f, 0, inner - 24f, H, x - 60f, H }); else g.ClipPoly(stackalloc float[] { inner + 24f, 0, W + 90f, 0, W + 90f, H, inner - 24f, H }); }
        private void Kickoff(Scene s)
        {
            var hero = s.Hero; var needs = s.Needs; var side = s.Side; s.Side = null; s.Needs = Array.Empty<string>(); s.From = .05f; var tone = 0;
            float In() => IO(P(_age, 1.45f, .55f));
            void Logo(float at, float x, float y, float size, float a)   // the hero of the goal scene as it stands at one moment, moved and scaled
            {
                if (a <= 0f) return; var (t0, m0, u0, tt0) = (t, m, u, tt);
                t = at; m = IO(P(t, 1.45f, .48f)); u = Cl(t - .3f, 0f, 1.3f) * _s.Push; tt = t + Cl(t - .3f, 0f, 1.25f) * _s.Rush;
                g.Save(); g.Alpha *= a; g.Move(W / 2f, H / 2f); g.Size(size, size); g.Move(-x, -y); if (Array.TrueForAll(needs, n => Part(n) != null)) hero(); else AsItIs(); g.Restore();
                (t, m, u, tt) = (t0, m0, u0, tt0);
            }
            s.Hero = () => { float q = In(); if (q < 1f) Logo(Math.Min(_age + .05f, 1.44f), W / 2f, H / 2f, 1f, 1f - P(q, .1f, .5f)); };
            s.Words = () =>
            {
                float q = In(); if (q <= 0f) return; float w = W * .37f; tone = Last;
                for (int k = -1; k <= 1; k += 2)
                {
                    int col = k < 0 ? HomeColour : AwayColour; float x = k < 0 ? L(-w - 60f, 0f, q) : L(W + 60f, W - w, q), inner = k < 0 ? x + w : x;
                    g.Save(); HalfClip(k < 0, x, inner);
                    g.Alpha = 1f; g.Rect(x - 70f, 0, w + 140f, H, col); g.Alpha = f;
                    int stripe = InkOn(col); for (int i = 0; i < 4; i++) Sl(x + w / 2f + k * (40f + i * 46f) + Sin(_age * .9f) * 8f - 10f, 20f, H, 24f, stripe, .1f);
                    g.Restore(); Sl(inner - 4f, 8f, H, 24f, tone, q * f);
                }
                g.Save(); g.ClipPoly(stackalloc float[] { w + 26f, 0, W - w + 22f, 0, W - w - 26f, H, w - 22f, H }); Logo(2.4f, W * (Id == "facup" ? .17f : .152f), H * .5f, .86f, P(q, .45f, .5f) * f); g.Restore();
                Across(3.9f, .6f, White, White, .14f);
            };
            s.Crests = (sd, at) => { float w = W * .37f, a = P(_age, 1.85f, .12f), z = BK(P(_age, 1.85f, .4f), 1.3f); return Crest(sd == 0 ? w / 2f : W - w / 2f, H * .4f, H * .56f * Math.Max(.01f, z), a); };
            s.Lines = i => { float w = W * .37f; return new Line(i == 0 ? w / 2f - 4f : W - w / 2f + 4f, H * .845f, 30f, w - 58f, P(_age, 2.1f, .3f) * Closed, 0, InkOn(i == 0 ? HomeColour : AwayColour)); };
        }

        /// <summary>Half and full time: logo, the word, and the score that counts up to what it is.</summary>
        private void Whistle(Scene s)
        {
            s.H = 170f; s.Words = () =>
            {
                Gather(Word, W * (Id == "facup" ? .38f : .335f), W * (Id == "facup" ? .595f : .57f), H / 2f, 36f, _age - .45f, _s.Ink, f);
                float a = P(_age, .55f, .3f) * f, p = P(_age, .8f, .75f); string hs = Num((int)MathF.Floor(Home * p + .001f)), aw = Num((int)MathF.Floor(Away * p + .001f));
                Tally(W * (Id == "isle" ? .785f : .805f), H / 2f, 58f, hs, hs, aw, aw, 1f, a, _s.Ink);
            };
            s.Crests = (side, at) => Crest(W * (Id == "isle" ? .785f : .805f) + (side == 0 ? -1f : 1f) * (118f + 24f * Roomy), H / 2f, Roomy > 0f ? 54f : 62f, P(_age, .55f, .3f));
        }

        /// <summary>The hat-trick: three tiles fall in, one for each goal and each harder than the one before, then the logo, the word and the score.</summary>
        private void Hat(Scene s)
        {
            var under = s.Under; var hero = s.Hero; var side = s.Side; var needs = s.Needs; s.Needs = Array.Empty<string>();
            s.Under = () => { under(); }; s.Hero = () => { if (_age > 2.35f) { if (Array.TrueForAll(needs, n => Part(n) != null)) hero(); else AsItIs(); } };
            s.Side = () => { if (_age > 2.35f) side?.Invoke(); };
            s.Words = () =>
            {
                float leave = IO(P(_age, 2.45f, .45f)); var tone = Tones; int skip = Math.Max(0, Marks.Length - 3);
                if (_age > 2.4f)
                {
                    Gather(Word, W * .34f, W * .94f, H * .37f, 70f, _age - 2.75f, _s.Ink, f);
                    Tally(W * .63f, H * _s.ScoreY, _s.ScoreH, Num(OldHome), Num(Home), Num(OldAway), Num(Away), IO(P(_age, 3.4f, .4f)), P(_age, 3.1f, .25f) * f, _s.Ink);
                    float z = P(_age, 4.3f, .6f); if (z > 0f && z < 1f) Beam(L(W * .28f, W + 90f, IO(z)), 70f, 30f, White, .16f);
                }
                if (leave < 1f) for (int i = 0; i < 3; i++)
                {
                    float at = .35f + i * .6f, p = P(_age, at, .22f); if (p <= 0f) continue;
                    float w = W / 3f, k = IC(p), hit = P(_age, at + .2f, .25f), shake = hit > 0f && hit < 1f ? Sin(hit * 9f) * (1f - hit) * 6f : 0f; int col = i == 0 ? tone.Low : i == 1 ? tone.Mid : Last, ink = InkOn(col);
                    g.Save(); g.Alpha = 1f; g.Move(0f, -H * leave * (1f + i * .15f) + shake + L(-H, 0f, k));
                    float a0 = i == 0 ? -30f : i * w + 20f, b0 = i == 2 ? W + 60f : (i + 1) * w + 20f, a1 = i == 0 ? -30f : i * w - 20f, b1 = i == 2 ? W + 60f : (i + 1) * w - 20f;
                    Quad(a0, -9f, b0, -9f, b1, H + 9f, a1, H + 9f, col, 1f);
                    Middle(Num(i + 1), w * (i + .5f), H * .39f, Tall(_s.Figures.Face, 96f), ink);
                    string mark = i + skip < Marks.Length ? Marks[i + skip] : ""; if (mark.Length > 0) Middle(mark, w * (i + .5f), H * .8f, Tall("p", 25f), ink, P(_age, at + .18f, .15f), w - 70f);
                    g.Restore();
                }
            };
            s.Crests = (sd, at) => ScoreCrest(sd, P(_age, 3.1f, .25f));
        }

        /// <summary>The shoot-out: a row of circles for each side, a tick or a cross as each kick is taken, and the word when it is decided.</summary>
        private void Pens(Scene s)
        {
            var under = s.Under; var hero = s.Hero; var needs = s.Needs; s.W = 760f; s.H = 230f; s.Needs = Array.Empty<string>(); s.Side = null; s.Lives = true; s.Hero = () => { };
            s.Under = () => { if (Id != "facup") { g.Save(); g.Alpha *= .5f; under(); g.Restore(); } else g.Rect(0, 0, W, H, 0xa50c18); };
            s.Words = () =>
            {
                const int Yes = 0x2fe08a, No = 0xff3b52; bool rim = Id is "facup" or "liga" or "copa" or "shield" or "bund" or "lcup" or "sci"; var tone = Tones; int ink = Id == "coppa" ? 0x14235c : White, head = tone.Low; float won = P(_age, WonAt, .4f);
                g.Rect(0, 0, W, 54f, head, f); From(Word, 24f, 27f, Tall("p", 20f), White, f, 170f);
                for (int r = 0; r < 2 && won < 1f; r++)
                {
                    var row = Kicks[r]; int n = Math.Max(5, row.Length), first = Math.Max(0, row.Length - 5), hit = 0; float y = r == 0 ? 100f : 177f; foreach (int v in row) if (v == 1) hit++;
                    int latest = -1; for (int i = 0; i < row.Length; i++) if (row[i] != 0) latest = i;
                    for (int i = first; i < first + 5; i++)
                    {
                        float x = 150f + (i - first) * 82f; int v = i < row.Length ? row[i] : 0; bool now = v == 0 && KickSide == r && i == latest + 1; float q = v != 0 && i == latest && KickSide != r ? BK(P(_age, KickAt, .3f), 1.8f) : 1f, p = OC(P(_age, .25f + (i - first) * .06f, .25f)) * f;
                        g.Ring(x, y, 22f, 3f, now ? tone.Acc : ink, now ? p : .45f * p); if (now) g.Ring(x, y, 22f + 6f * MathF.Abs(Sin(_age * 3f)), 3f, tone.Acc, .5f * p);
                        if (v == 0) continue;
                        g.Disc(x, y, 22f * q, v == 1 ? Yes : No, p); if (rim) g.Ring(x, y, 22f * q, 3f, White, p); g.Save(); g.Move(x, y); g.Size(q, q);
                        if (v == 1) { Quad(-12f, -1f, -8f, -4.5f, 0f, 3.5f, -2f, 10.5f, 0x0b2a18, p); Quad(-2f, 10.5f, -4f, 3.5f, 8f, -10f, 12f, -7f, 0x0b2a18, p); }
                        else { Quad(-10f, -6.5f, -6.5f, -10f, 10f, 6.5f, 6.5f, 10f, White, p); Quad(6.5f, -10f, 10f, -6.5f, -6.5f, 10f, -10f, 6.5f, White, p); }
                        g.Restore();
                    }
                    g.Rect(570f, y - 34f, 4f, 68f, ink, .3f * f); bool turn = KickSide != r && latest >= 0 && row[latest] == 1; float roll = turn ? IO(P(_age, KickAt + .25f, .4f)) : 1f; var big = Tall(_s.Figures.Face, 42f);
                    g.Save(); g.ClipBox(590f, y - 34f, 150f, 68f); if (roll < 1f) Middle(Num(hit - 1), 664f, y - roll * 76f, big, ink, f, 90f); if (roll > 0f) Middle(Num(hit), 664f, y + (1f - roll) * 76f, big, ink, f, 90f); g.Restore();
                }
                if (won <= 0f) return;
                float w = IO(won); g.Save(); g.ClipBox(0, 0, W * w + 40f, H); g.Alpha = 1f; g.Rect(0, 0, W, H, Id == "facup" ? 0xd5101f : _s.Back); g.Alpha = f; if (Id != "facup") under();
                float since = _age - WonAt; Gather(Winner, W * .33f, W * .95f, H * .42f, 70f, since - .25f, _s.Ink); Middle(More, W * .64f, H * .79f, Tall("p", 24f), Tones.Acc, P(since, .8f, .3f), W * .6f); g.Restore();
                if (w < 1f) { Sl(L(-60f, W + 110f, w), 70f, H, 30f, Last == White ? tone.Low : Last); Sl(L(-130f, W + 40f, w), 30f, H, 30f, White); }
            };
            s.Crests = (sd, at) =>
            {
                float won = P(_age, WonAt + .2f, .4f), a = P(_age, .2f, .3f); if (_age < WonAt) return Crest(62f, sd == 0 ? 100f : 177f, 56f, a);
                return sd == WonBy ? Crest(L(62f, W * .17f, IO(won)), L(sd == 0 ? 100f : 177f, H / 2f, IO(won)), L(56f, 146f, IO(won)), 1f) : Crest(62f, sd == 0 ? 100f : 177f, 56f, 1f - P(_age, WonAt, .15f));
            };
            s.Lines = i => { float a = (1f - P(_age, WonAt, .15f)) * P(_age, .3f, .3f) * Closed; return i == 0 ? new Line(W - 24f, 27f, 24f, 330f, a, 1, White) : new Line(W - 24f, 27f, 24f, 1f, 0f, 1, White); };
        }
        internal string Winner = ""; internal int WonBy;

        /// <summary>The title: the trophy breaks out of the bar (the game's own picture, TrophyAt), the letters punch out of colour blocks, a beam crosses, the club's crest lands at the end.</summary>
        private void Title(Scene s)
        {
            var hero = s.Hero; var needs = s.Needs; s.W = 1040f; s.H = 180f; s.From = .05f; s.Side = null; s.Needs = Array.Empty<string>();
            s.Hero = () =>
            {
                float aside = IO(P(_age, 1.75f, .55f)); var tone = Tones; if (Id == "facup") g.Rect(0, 0, W, H, 0xd5101f);
                for (int i = 0; i < 5; i++)
                {
                    float d = OC(P(_age, .55f + i * .05f, 1.1f)) * (110f + i * 88f) + Math.Max(0f, _age - .6f) * 7f, a = P(_age, .55f, .12f) * (1f - aside); int col = i switch { 0 => Last, 1 => White, 2 => tone.Mid, 3 => tone.Low, _ => tone.Mid };
                    for (int q = -1; q <= 1; q += 2) Sl(L(W / 2f, W * .14f, aside) + q * d - (q < 0 ? 26f : 0f), 26f - i * 3f, H, q * 30f, col, a);
                }
                if (OwnTrophy) return;
                g.Save(); g.Move(L(W / 2f, W * .13f, aside), H / 2f); float z = BK(P(_age, .42f, .5f), 1.15f) * L(1.05f, .95f, aside); g.Size(z, z); g.Move(-W * .15f, -H / 2f);
                var (t0, m0, u0, tt0) = (t, m, u, tt); t = 2.4f; m = 1f; u = 1.3f * _s.Push; tt = 2.4f + 1.25f * _s.Rush; if (Array.TrueForAll(needs, n => Part(n) != null)) hero(); else AsItIs(); (t, m, u, tt) = (t0, m0, u0, tt0); g.Restore();
            };
            s.Words = () =>
            {
                float room = W * .3f, step = room / Math.Max(2, Word.Length); int block = Last, ink = _s.Ink; bool hangul = Word.Length > 0 && Hangul(Word[0]); var type = Tall(hangul ? "p" : _s.Font.Face, Math.Min(hangul ? 108f : 90f, step * (hangul ? .74f : 1f))); float most = 1f; foreach (char q in Word) most = Math.Max(most, Wide(type, _one[q])); if (most > step - 4f) type = new Type(type.Face, type.Size * (step - 4f) / most);   // all letters as small as the widest needs
                for (int i = 0; i < Word.Length; i++)
                {
                    float at = 2f + i * Math.Min(.2f, .6f / Word.Length), p = OC(P(_age, at, .18f)), z = IO(P(_age, at + .17f, .24f)), x = W * .262f + step * (i + .5f), up = BK(P(_age, at + .1f, .36f)); if (p <= 0f) continue;
                    g.Save(); g.ClipBox(x - step / 2f, 0, step, H); Middle(_one[Word[i]], x, H / 2f + (1f - up) * 120f, type, ink, P(_age, at + .1f, .08f) * f, step - 4f);
                    if (z < 1f) g.Rect(x - step / 2f, H * (1f - p), step, H * p * (1f - z), i % 2 == 0 ? block : Tones.Mid, f); g.Restore();
                }
                float b = P(_age, 4.4f, .8f); if (b > 0f && b < 1f) { float x = L(W * .24f, W + 80f, IO(b)); g.Save(); g.ClipBox(W * .24f, 0, W, H); Sl(x - 70f, 46f, H, 26f, Tones.Mid, .75f); Sl(x - 8f, 16f, H, 26f, White, .7f); Sl(x + 22f, 46f, H, 26f, block, .75f); g.Restore(); }
                if (_age < .5f) Across(0f, .45f, block == White ? Tones.Low : block, Snow);
            };
            s.Crests = (side, at) => { if (side != WonBy) return default; float p = P(_age, 3.05f, .26f), bump = _age > 3.31f ? 1f + Sin(P(_age, 3.31f, .3f) * PI) * .1f : 1f; return Crest(W * .94f, H / 2f, L(H * 1.9f, H * .56f, IC(p)) * bump, p); };
            s.Lines = i => { float q = OC(P(_age, 2.75f + i * .15f, .4f)); return new Line(W * .583f + (1f - q) * (40f + i * 20f), H * (i == 0 ? .39f : .65f), i == 0 ? 42f : 23f, W * .3f, q * Closed, -1, _s.Ink); };
        }
        /// <summary>title: middle, height and visibility of the trophy, which is taller than the bar. Below the bar's lower edge it is to be cut.</summary>
        internal (float X, float Y, float D, float O) TrophyAt(float at)
        {
            _t = at; float aside = IO(P(_age, 1.75f, .55f)), h = L(H * 2.35f + P(_age, 1f, 1f) * 16f, H * 1.62f, aside), foot = L(H * 1.3f, H, aside);
            return (L(W / 2f, W * .13f, aside), foot - h / 2f + (1f - BK(P(_age, .42f, .6f), 1.15f)) * H * 2.6f + IC(P(at, 3.98f, .4f)) * H * 2.6f, h, P(_age, .42f, .08f));
        }
    }
}
