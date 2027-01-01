using System;
using System.Globalization;
using static SeasonReview.CastInk;

namespace SeasonReview
{
    /// <summary>rank-line-v1 (jacob 12-31, card "A + B 둘 다"): the places of the last rounds as lines, as the TV broadcasts draw their big six: only ours and the clubs right beside us, once at half-time.
    /// Rows, in the order of the table: A = place now, B = name, C = the places after each round ("7,7,6,4"), On 1 = ours. Title = what it comes to, Sub = how many rounds, Tag = the league.
    /// The page decides (live/mod-bcast.js), from the same figures as the big graph (live/mod-rankline.js).</summary>
    internal sealed class CastClimb : CastTable
    {
        internal const float Wide = 372, Top = 34, Foot = 32; private const float Gap = 25, Left = 40, Names = 166;
        internal CastClimb() { Kind = "climb"; Length = 8.5f; }
        internal override bool Break => true; internal override float Still => 3.3f; internal override string Rests => "rank";
        private int[][] _at; private float[][] _y, _m; private int _lo, _hi, _near, _far;

        /// <summary>The places of a row; null = not a list of them.</summary>
        internal static int[] Places(string text)
        {
            var p = (text ?? "").Split(','); if (p.Length is < 4 or > 8) return null; var all = new int[p.Length];
            for (int i = 0; i < p.Length; i++) if (!int.TryParse(p[i], NumberStyles.None, CultureInfo.InvariantCulture, out all[i]) || all[i] is < 1 or > 40) return null;
            return all;
        }
        /// <summary>Every row has as many rounds as the first one, and one of them is ours.</summary>
        internal static bool Whole(CastStore.Show s)
        {
            int n = 0, ours = 0; foreach (var r in s.Rows) { if (r.B.Length == 0 || Places(r.C) is not { } p || n > 0 && p.Length != n) return false; n = p.Length; if (r.On == 1) ours++; }
            return ours == 1 && s.Rows.Count <= 4;
        }

        // The places the names stand at keep a full line each; the others share what is left.
        private float Row(float place)
        {
            float each = Math.Min(Gap, 46f / Math.Max(1, _hi - _lo - (_far - _near))), above = _near - _lo;
            return place <= _near ? (place - _lo) * each : place <= _far ? above * each + (place - _near) * Gap : above * each + (_far - _near) * Gap + (place - _far) * each;
        }

        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var l = CastLeague.Of(S.League, c); int n = S.Rows.Count;
            if (_at == null)
            {
                _at = new int[n][]; _lo = _near = 99; for (int i = 0; i < n; i++) { _at[i] = Places(S.Rows[i].C); foreach (int p in _at[i]) { _lo = Math.Min(_lo, p); _hi = Math.Max(_hi, p); } _near = Math.Min(_near, _at[i][^1]); _far = Math.Max(_far, _at[i][^1]); }
                // rank-line-v2: one smooth line, as live/mod-rankline.js. A climb over several rounds is one slope, not a stair, and never swings past a place.
                _y = new float[n][]; _m = new float[n][];
                for (int i = 0; i < n; i++)
                {
                    int len = _at[i].Length; var v = _y[i] = new float[len]; var m = _m[i] = new float[len]; for (int q = 0; q < len; q++) v[q] = Row(_at[i][q]);
                    for (int q = 1; q < len - 1; q++) { float a = v[q] - v[q - 1], b = v[q + 1] - v[q]; if (a * b > 0) m[q] = 2 * a * b / (a + b); }
                }
            }
            int last = _at[0].Length - 1; float h = Top + 18 + Row(_hi) + 16 + Foot, e = Ease(t, 0, .35f), x = 14 - 40 * (1 - e), y = 620 - h, y0 = y + Top + 18, x0 = x + Left, step = (Wide - Left - Names - 16) / last;
            k.Card(14, y, Wide, h); k.Box(x, y, Wide, h, l.Round, l.Back, e); if (l.Head == l.HeadTo) k.Box(x, y, Wide, Top, l.Round, l.Round, 0, 0, l.Head, e); else k.Band(x, y, Wide, Top, l.Round, false, l.Head, l.HeadTo, e);
            float at = x + 12; if (Has.Contains("#l")) { k.Show("#l", x + 7, y + 3, 28, 28, 0, e); at = x + 42; }
            float side = Em(S.Sub) * 16 + 4; k.Say(S.Tag.Length > 0 ? S.Tag : "리그", at, y + Top / 2, x + Wide - side - 20 - at, 18, l.Tag, e); k.Say(S.Sub, x + Wide - side - 12, y + Top / 2, side, 16, l.Tag, e, 1);
            int grid = Mix(l.Back, l.Ink, .14f); float seen = -99; int ours = 0; for (int i = 0; i < n; i++) if (S.Rows[i].On == 1) ours = _at[i][last];
            for (int p = _lo; p <= _hi; p++)
            {
                float py = y0 + Row(p); bool name = p >= _near && p <= _far; if (!name && (py - seen < 15 || p < _near && y0 + Row(_near) - py < 15)) continue;
                seen = py; k.Line(x0, py, x0 + last * step, py, grid, e, 1); k.Say(p.ToString(CultureInfo.InvariantCulture), x + 6, py, 24, p == ours ? 17 : 14.5f, p == ours ? l.Hot : l.Dim, e, 0);
            }
            float run = last * Glide(Seg(t, .45f, 2.3f)); int[] hue = l.Light ? new[] { 0x0b7a5a, 0x9a3f9a, 0xc06a00 } : new[] { 0x42acd2, 0x8a7bff, 0xd9609f };
            for (int pass = 0; pass < 2; pass++)
                for (int i = 0, other = 0; i < n; i++)
                {
                    bool us = S.Rows[i].On == 1; int rgb = us ? l.Hot : hue[other++ % 3]; if (us != (pass == 1)) continue;   // ours on top
                    if (run > .01f) { k.Start(); for (float q = 0; q < run; q += .125f) k.To(x0 + q * step, y0 + Of(i, q)); k.To(x0 + run * step, y0 + Of(i, run)); k.Stroke(rgb, e, us ? 5.5f : 3); }
                    float px = x0 + run * step, py = y0 + Of(i, run), size = us ? 26 : 21; var r = S.Rows[i];
                    k.Dot(px, py, us ? 5.5f : 4, rgb, e); Crest(k, us && Has.Contains("#u") ? "#u" : "#" + CastList.Key(i), r.B, rgb, px + 21, py, size, e, t);
                    k.Say(r.B, px + 37, py, x + Wide - 8 - px - 37, us ? 17.5f : 15.5f, us ? l.Hot : l.Ink, Ease(t, 2.55f, .35f));   // when nothing passes there any more
                }
            k.Say(S.Title, x + 12, y + h - Foot / 2 - 1, Wide - 24, 16.5f, l.Ink, Ease(t, 2.7f, .4f));
            float Of(int i, float at) { int a = Math.Min(last, (int)at), b = Math.Min(last, a + 1); float q = at - a, u = 1 - q; return (_y[i][a] * (1 + 2 * q) + _m[i][a] * q) * u * u + (_y[i][b] * (3 - 2 * q) - _m[i][b] * u) * q * q; }
        }
        private static float Glide(float q) => q * q * (3 - 2 * q);
    }
}
