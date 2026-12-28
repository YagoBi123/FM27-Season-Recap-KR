using System;
using System.Collections.Generic;
using static SeasonReview.CastInk;

namespace SeasonReview
{
    /// <summary>cast-enter-v1 (jacob 12-27, card "45번과 47번"): how a card at the lower left comes in on a day of each competition. Only its first half second changes; what it says,
    /// how long it stays and where it lies do not. Learned from the shapes of the real broadcasts, drawn by us (cast-learn-1227). Any other competition: from the left edge, as before.
    /// It works on what a scene has just drawn: what lies beyond the edge is cut off, so no scene knows of it.</summary>
    internal static class CastEnter
    {
        internal const float Takes = .49f, Ahead = .42f, Late = Takes - Ahead;   // the scene waits, its own way in behind it, until the card is open; then it goes on: a figure that counts is read first
        internal enum Way { None, Bolt, Blocks, Roll, Slant, Bend, Rise }
        internal readonly record struct Look(Way Way, int From, int To, float Lean = 0f);

        /// <summary>The ids are those of live/mod-compday.js.</summary>
        internal static Look Of(string id) => id switch
        {
            "epl" => new(Way.Bolt, 0x00f0a0, 0x00d5ff), "liga" => new(Way.Blocks, 0xed4835, 0xed4835), "bund" => new(Way.Roll, 0, 0), "seri" => new(Way.Slant, 0x24faff, 0x24faff, .3f),
            "ucl" => new(Way.Bend, 0x5fd0ff, 0xb48cff), "uel" => new(Way.Bend, 0xff7a1a, 0xffa04d), "ecl" => new(Way.Bend, 0x2fdc6e, 0x9df5bd),
            "fa" => new(Way.Rise, 0xe1261c, 0xe1261c), "shield" => new(Way.Rise, 0xd9b45a, 0xd9b45a), "lc" => new(Way.Slant, 0x18b45b, 0x18b45b, -.3f),
            "cdr" => new(Way.Blocks, 0xc8102e, 0xf0c14b), "sce" => new(Way.Blocks, 0xf0c14b, 0xc8102e), "dfb" => new(Way.Slant, 0xd2a94e, 0x9ff0cf, .55f), "dsc" => new(Way.Roll, 0, 0),
            "cit" => new(Way.Slant, 0x1fa35a, 0x1fa35a, -.3f), "sci" => new(Way.Slant, 0xd2a94e, 0xd2a94e, .3f), _ => default,
        };

        // where the edge lies more to the right (+) or left (−) at a height of the card (0 = its top, 1 = its foot), in units; piece after piece
        private static readonly (float V0, float V1, float X0, float X1)[] Bolt = { (0f, .47f, 13f, -2f), (.47f, 1f, 15f, -12f) }, Bend = { (0f, .5f, -13f, 13f), (.5f, 1f, 13f, -13f) }, Straight = { (0f, 1f, 0f, 0f) };

        /// <summary>x, y, w, h: the card as it lies on the screen; z how large it is drawn.</summary>
        internal static void Apply(CastInk k, Look look, float t, float x, float y, float w, float h, float z)
        {
            if (look.Way == Way.None || t >= Takes || w <= 1f || h <= 1f) return;
            if (look.Way == Way.Roll) { Roll(k, t, x, w); return; }
            float go = look.Way == Way.Blocks ? Steps(t) : Ease(t, 0f, Takes - .06f), bar = 7f * z, fade = 1f - Seg(t, Takes - .16f, .16f);
            if (look.Way == Way.Rise)
            {
                float line = y + h - (h + bar) * go; CutFoot(k, line);
                Rect(k, x, Math.Max(y, line - bar), w, Math.Min(bar, Math.Max(0f, line - y)), look.From, fade); return;
            }
            var pieces = look.Way == Way.Bolt ? Bolt : look.Way == Way.Bend ? Bend : Straight; float lean = look.Lean * h * .5f, most = (look.Way == Way.Slant ? Math.Abs(lean) : look.Way == Way.Blocks ? 0f : 15f * z) + bar, edge = x - most + (w + 2f * most) * go;
            CutTo(k, pieces, z, lean, edge, y, h);
            for (int i = 0; i < pieces.Length; i++)   // the bright line that opens the card, never beyond it
            {
                var (v0, v1, a, b) = pieces[i]; float top = edge + a * z + lean, foot = edge + b * z - lean, right = x + w; if (Math.Min(top, foot) >= right || Math.Max(top, foot) + bar <= x) continue;
                Load(k, top, y + h * v0, top + bar, y + h * v0, foot + bar, y + h * v1, foot, y + h * v1); Half(-1f, 0f, right); Half(1f, 0f, -x); if (_in.Count < 3) continue;
                k.Lay(1f, 0f, 0f); k.Start(); foreach (var (px, py) in _in) k.To(px, py); k.Fill(Mix(look.From, look.To, i / (float)Math.Max(1, pieces.Length - 1)), fade);
            }
        }

        private static void Rect(CastInk k, float x, float y, float w, float h, int rgb, float a) { if (h <= .5f) return; k.Lay(1f, 0f, 0f); k.Box(x, y, w, h, 0f, rgb, a); }

        /// <summary>Three blocks, one after the other.</summary>
        internal static float Steps(float t) { const float one = (Takes - .06f) / 3f; int n = Math.Clamp((int)(t / one), 0, 2); return (n + Ease(t, n * one, one)) / 3f; }

        // An old number board: the ground is there at once, what is written on it turns up from below, from left to right.
        private static void Roll(CastInk k, float t, float x, float w)
        {
            float ground = Seg(t, 0f, .1f);
            for (int i = 0; i < k.Shapes.Count; i++) { var s = k.Shapes[i]; s.A *= ground; k.Shapes[i] = s; }
            float When(float at) => Ease(t, .02f + .07f * Math.Clamp((at - x) / w, 0f, 1f), .4f);
            for (int i = 0; i < k.Words.Count; i++) { var one = k.Words[i]; float q = When(Left(one)); one.Y += (1f - q) * one.Size * 1.05f; one.A *= q; k.Words[i] = one; }
            for (int i = 0; i < k.Pictures.Count; i++) { var one = k.Pictures[i]; one.A *= When(one.X); k.Pictures[i] = one; }
        }

        private static float Wide(in Word one) => Math.Min(one.W, Em(one.Text) * one.Size);
        private static float Left(in Word one) => one.Align < 0 ? one.X : one.Align == 0 ? one.X + (one.W - Wide(one)) / 2f : one.X + one.W - Wide(one);

        private static void CutTo(CastInk k, (float V0, float V1, float X0, float X1)[] pieces, float z, float lean, float edge, float y, float h)
        {
            var from = new List<Shape>(k.Shapes); k.Shapes.Clear();
            float least = float.MaxValue, most = float.MinValue; foreach (var p in pieces) { least = Math.Min(least, Math.Min(p.X0 * z + lean, p.X1 * z - lean)); most = Math.Max(most, Math.Max(p.X0 * z + lean, p.X1 * z - lean)); }
            foreach (var s in from)
            {
                float x0 = float.MaxValue, x1 = float.MinValue; for (int i = 0; i < s.Count; i++) { float px = k.Points[s.From + 2 * i]; x0 = Math.Min(x0, px); x1 = Math.Max(x1, px); }
                if (x1 <= edge + least) { k.Shapes.Add(s); continue; }
                if (x0 >= edge + most || s.Wide > 0f) continue;   // a line comes once the edge has passed all of it
                foreach (var (v0, v1, a, b) in pieces)
                {
                    float top = y + h * v0, foot = y + h * v1, ax = edge + a * z + lean, bx = edge + b * z - lean;
                    Load(k, s); if (pieces.Length > 1) { if (v0 > 0f) Half(0f, 1f, -top); if (v1 < 1f) Half(0f, -1f, foot); }
                    float dy = foot - top; Half(-dy, bx - ax, dy * ax - (bx - ax) * top);   // left of the line from (ax, top) to (bx, foot)
                    Keep(k, s);
                }
            }
            for (int i = 0; i < k.Words.Count; i++) { var one = k.Words[i]; float at = Along(pieces, z, lean, (one.Y - y) / h); one.A *= Math.Clamp((edge + at - Left(one) - Wide(one)) / (22f * z), 0f, 1f); k.Words[i] = one; }
            for (int i = 0; i < k.Pictures.Count; i++) { var one = k.Pictures[i]; one.A *= Math.Clamp((edge + Along(pieces, z, lean, (one.Y + one.H / 2f - y) / h) - one.X - one.W) / (22f * z), 0f, 1f); k.Pictures[i] = one; }
        }
        private static float Along((float V0, float V1, float X0, float X1)[] pieces, float z, float lean, float v)
        {
            foreach (var (v0, v1, a, b) in pieces) if (v <= v1 || v1 >= 1f) return (a + (b - a) * Math.Clamp((v - v0) / (v1 - v0), 0f, 1f)) * z + lean * (1f - 2f * v0) + (-lean * 2f) * Math.Clamp(v - v0, 0f, v1 - v0);
            return 0f;
        }

        // The foot first: what lies above the line is not there yet.
        private static void CutFoot(CastInk k, float line)
        {
            var from = new List<Shape>(k.Shapes); k.Shapes.Clear();
            foreach (var s in from)
            {
                float y0 = float.MaxValue, y1 = float.MinValue; for (int i = 0; i < s.Count; i++) { float py = k.Points[s.From + 2 * i + 1]; y0 = Math.Min(y0, py); y1 = Math.Max(y1, py); }
                if (y0 >= line) { k.Shapes.Add(s); continue; }
                if (y1 <= line || s.Wide > 0f) continue;
                Load(k, s); Half(0f, 1f, -line); Keep(k, s);
            }
            for (int i = 0; i < k.Words.Count; i++) { var one = k.Words[i]; one.A *= Math.Clamp((one.Y - one.Size * .55f - line) / 8f, 0f, 1f); k.Words[i] = one; }
            for (int i = 0; i < k.Pictures.Count; i++) { var one = k.Pictures[i]; one.A *= Math.Clamp((one.Y - line) / 8f, 0f, 1f); k.Pictures[i] = one; }
        }

        // ---- a shape cut by a line: what fulfils a x + b y + c ≥ 0 stays ---- (FM's own thread only)
        [ThreadStatic] private static List<(float X, float Y)> _in, _out;
        private static void Load(CastInk k, params float[] at) { _in ??= new(32); _out ??= new(32); _in.Clear(); for (int i = 0; i < at.Length; i += 2) _in.Add((at[i], at[i + 1])); }
        private static void Load(CastInk k, in Shape s) { _in ??= new(32); _out ??= new(32); _in.Clear(); for (int i = 0; i < s.Count; i++) _in.Add((k.Points[s.From + 2 * i], k.Points[s.From + 2 * i + 1])); }
        private static void Half(float a, float b, float c)
        {
            _out.Clear();
            for (int i = 0; i < _in.Count; i++)
            {
                var p = _in[i]; var q = _in[(i + 1) % _in.Count]; float u = a * p.X + b * p.Y + c, v = a * q.X + b * q.Y + c;
                if (u >= 0f) _out.Add(p);
                if (u >= 0f != v >= 0f) { float m = u / (u - v); _out.Add((p.X + (q.X - p.X) * m, p.Y + (q.Y - p.Y) * m)); }
            }
            (_in, _out) = (_out, _in);
        }
        private static void Keep(CastInk k, Shape s)
        {
            if (_in.Count < 3) return;
            s.From = k.Points.Count; s.Count = _in.Count; foreach (var (px, py) in _in) { k.Points.Add(px); k.Points.Add(py); }
            k.Shapes.Add(s);
        }
    }
}
