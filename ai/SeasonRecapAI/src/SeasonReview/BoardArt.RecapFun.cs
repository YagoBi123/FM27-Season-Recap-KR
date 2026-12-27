using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    /// <summary>season-fun-v1 (jacob 12-27 "네 가지 다 만들기"): the squad board, the tier table and the manager's card in the in-FM recap, the twins of
    /// live/mod-seasonfun.js. One painter for the four looks; photos and crests are slots laid on top. System only (runs on a worker).</summary>
    internal sealed partial class BoardArt
    {
        internal sealed class FunMan { internal string Name, Face, Spot, Mark; internal int Line, At; }      // Line 0 = the keeper's column, At = his place in it from the top
        internal sealed class FunPair { internal string A, B, Say; internal int N; }
        internal sealed class FunRow { internal char Tier; internal FunMan[] Men = Array.Empty<FunMan>(); internal string Say, Fact; }
        internal sealed class FunBox
        {
            internal string Kind = "squad";                                      // squad, tier, boss
            internal FunMan[] Men = Array.Empty<FunMan>(); internal FunPair[] Pairs = Array.Empty<FunPair>(); internal FunRow[] Rows = Array.Empty<FunRow>();
            internal string Club, Name, Under, Foot; internal int Score;         // the manager's card
            internal (string Label, int Value, string Why)[] Scores = Array.Empty<(string, int, string)>();
            internal (int Score, string Place, string Season)[] Shelf = Array.Empty<(int, string, string)>();
        }

        internal static float FunHigh(FunBox f) => f.Kind == "squad" ? 620f : f.Kind == "tier" ? 4 * 138f + 3 * 8f : 500f;

        private static (int A, int B, int C, int D) FunMetal(char m) => m switch { 'g' => (0xfff0b8, 0xd9a63c, 0x8a5d15, 0xf3d27a), 's' => (0xffffff, 0xb9bec6, 0x666c76, 0xe9edf2), 'b' => (0xffd9bb, 0xb97545, 0x6b3a1b, 0xe8ab7f), _ => (0xc3c8ce, 0x7a8087, 0x3d4248, 0xb7bdc6) };
        internal static char FunMetalOf(int score) => score >= 78 ? 'g' : score >= 66 ? 's' : score >= 48 ? 'b' : 'i';

        // Cut corners at the top, a pointed foot. The ink of each point comes from the caller: a plain polygon has one colour only.
        private static void FunShape(Canvas c, float x, float y, float w, float h, Func<float, float, int> ink)
        {
            float[] at = { .10f, 0, .90f, 0, 1, .07f, 1, .90f, .5f, 1, 0, .90f, 0, .07f }; int n = at.Length / 2; var side = new (float X, float Y, float C)[n];
            for (int i = 0; i < n; i++)
            {
                float ax = (x + at[2 * i] * w) * c.S, ay = (y + at[2 * i + 1] * h) * c.S, bx = (x + at[(2 * i + 2) % (2 * n)] * w) * c.S, by = (y + at[(2 * i + 3) % (2 * n)] * h) * c.S, len = (float)Math.Sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay));
                float nx = -(by - ay) / len, ny = (bx - ax) / len; side[i] = (nx, ny, -(nx * ax + ny * ay));
            }
            for (int j = Math.Max(0, (int)(y * c.S)); j < Math.Min(c.H, (y + h) * c.S + 1); j++) for (int i = Math.Max(0, (int)(x * c.S)); i < Math.Min(c.W, (x + w) * c.S + 1); i++)
            {
                float px = i + .5f, py = j + .5f, on = 1f; for (int k = 0; k < n && on > 0f; k++) on = Math.Min(on, Clamp(side[k].X * px + side[k].Y * py + side[k].C + .5f));
                if (on > 0f) c.Blend(i, j, ink(Clamp((px / c.S - x) / w), Clamp((py / c.S - y) / h)), on);
            }
        }

        private static void FunCard(Canvas c, float x, float y, float w, float h, char metal, float rim)
        {
            var (a, b, d, e) = FunMetal(metal);
            FunShape(c, x, y, w, h, (u, v) => { float t = Clamp(.36f * u + .64f * v); return t < .22f ? Mix(a, b, t / .22f) : t < .46f ? Mix(b, d, (t - .22f) / .24f) : t < .64f ? Mix(d, e, (t - .46f) / .18f) : t < .80f ? Mix(e, b, (t - .64f) / .16f) : Mix(b, d, (t - .80f) / .20f); });
            FunShape(c, x + rim, y + rim, w - 2 * rim, h - 2 * rim, (u, v) => { float dx = (u - .66f) * .9f, dy = v - .26f, far = (float)Math.Sqrt(dx * dx + dy * dy) / .56f; return Mix(Mix(0x2b241a, 0x0d0b08, v), b, .5f * Clamp(1f - far)); });
        }

        private void FunFace(Canvas c, FunMan m, float x, float y, float w, char metal, List<Slot> slots)
        {
            float f = w / 172f; int light = FunMetal(metal).D; string last = AwardLast(m.Name); FunCard(c, x, y, w, 213f * f, metal, 7f * f);
            if (last.Length > 0) Say(c, last.Substring(0, 1), 800, 64 * f, x + 112 * f, y + 44 * f, 90 * f, 0x4a4238, 1);
            if (!string.IsNullOrEmpty(m.Face)) slots.Add(new Slot { Kind = "cut", Id = m.Face, X = x + 64 * f, Y = y + 34 * f, W = 100 * f, H = 112 * f });
            float size = Math.Min(44f, 44f * 54f / Math.Max(1f, Measure(m.Mark ?? "", 800, 44f))); if (!string.IsNullOrEmpty(m.Mark)) Say(c, m.Mark, 800, size * f, x + 40 * f, y + 20 * f, 50 * f, light, 1);
            if (!string.IsNullOrEmpty(m.Spot)) Say(c, m.Spot, 800, 23 * f, x + 40 * f, y + 68 * f, 28 * f, light, 1);
            float name = Math.Min(31f, 31f * 148f / Math.Max(1f, Measure(last, 800, 31f))); Say(c, last, 800, name * f, x + 86 * f, y + 150 * f, 38 * f, 0xffffff, 1);
        }

        private void PageFun(Canvas c, Ink k, FunBox f, float x, float y, float w, PageLook look, List<Slot> slots)
        {
            if (f.Kind == "squad") FunSquad(c, k, f, x, y, w, look, slots); else if (f.Kind == "tier") FunTiers(c, k, f, x, y, w, look, slots); else FunBoss(c, k, f, x, y, w, look, slots);
        }

        private void FunSquad(Canvas c, Ink k, FunBox f, float x, float y, float w, PageLook look, List<Slot> slots)
        {
            float h = FunHigh(f), side = f.Pairs.Length > 0 ? 350f : 0f, W = w - (side > 0f ? side + 12f : 0f); bool light = look == PageLook.Clean;
            int grass = light ? 0xdcebe0 : look == PageLook.App ? 0x1d4a3b : Mix(k.Card, k.Accent, .16f), chalk = Mix(grass, light ? 0x3d6b4c : 0xffffff, .22f), line = light ? k.Accent : look == PageLook.App ? 0xf3d27a : k.Accent;
            Plate(c, x, y, W, h, Math.Min(12f, k.Round + 4f), grass);
            void Chalk(float l, float t, float ww, float hh) { HLine(c, l, t, ww, chalk, 2f); HLine(c, l, t + hh - 2f, ww, chalk, 2f); VLine(c, l, t, hh, chalk, 2f); VLine(c, l + ww - 2f, t, hh, chalk, 2f); }
            Chalk(x + 12, y + 12, W - 24, h - 24); VLine(c, x + W / 2f - 1f, y + 12, h - 24, chalk, 2f); Chalk(x + 12, y + h * .24f, W * .13f, h * .52f); Chalk(x + W - 12 - W * .13f, y + h * .24f, W * .13f, h * .52f); c.Hoop(x + W / 2f, y + h / 2f, h * .13f, 2f, chalk);
            int cols = f.Men.Max(m => m.Line) + 1, most = Math.Max(1, f.Men.GroupBy(m => m.Line).Max(g => g.Count())); float cw = Math.Min(124f, Math.Min((h - 30f) / most / 1.27f, W / cols * .82f)), ch = cw * 1.24f; var at = new Dictionary<string, (float X, float Y)>(StringComparer.Ordinal);
            foreach (var g in f.Men.GroupBy(m => m.Line))
            {
                int n = g.Count(), i = 0; float step = n > 3 ? (h - 20f) / n : Math.Min((h - 20f) / n, h * .335f);
                foreach (var m in g.OrderBy(m => m.At)) { at[m.Name] = (x + (cols > 1 ? cw / 2f + 22f + g.Key / (cols - 1f) * (W - cw - 44f) : W / 2f), y + h / 2f + (i - (n - 1) / 2f) * step); i++; }
            }
            // the lines bend round a card that is not their own, as in the app; the number stands where it covers no card
            var chips = new List<(float X, float Y, int N)>(); int top = Math.Max(1, f.Pairs.Length > 0 ? f.Pairs.Max(q => q.N) : 1);
            foreach (var q in f.Pairs.Take(4))
            {
                if (!at.TryGetValue(q.A, out var a) || !at.TryGetValue(q.B, out var b)) continue;
                float len = Math.Max(1f, (float)Math.Sqrt((b.X - a.X) * (b.X - a.X) + (b.Y - a.Y) * (b.Y - a.Y))), nx = -(b.Y - a.Y) / len, ny = (b.X - a.X) / len;
                (float X, float Y) On(float u, float s) { float mx = (a.X + b.X) / 2f + nx * u * 2f, my = (a.Y + b.Y) / 2f + ny * u * 2f, r = 1f - s; return (r * r * a.X + 2 * s * r * mx + s * s * b.X, r * r * a.Y + 2 * s * r * my + s * s * b.Y); }
                float Over(float u) { float s = Math.Abs(u) / 60f; for (float t = .05f; t < 1f; t += .05f) { var p = On(u, t); if (p.Y < y + 8f || p.Y > y + h - 8f) s += 20f; foreach (var o in at) if (o.Key != q.A && o.Key != q.B && Math.Abs(p.X - o.Value.X) < cw / 2f + 6f && Math.Abs(p.Y - o.Value.Y) < ch / 2f + 6f) s += 4f; } return s; }
                float bend = new[] { 0f, 30f, -30f, 60f, -60f, 90f, -90f, 120f, -120f, 150f, -150f }.OrderBy(Over).First();
                float Hit(float t) { var p = On(bend, t); float s = Math.Abs(t - .5f) * 4f; foreach (var o in at.Values) { float dx = Math.Max(0f, Math.Abs(p.X - o.X) - cw / 2f), dy = Math.Max(0f, Math.Abs(p.Y - o.Y) - ch / 2f); s += Math.Max(0f, 24f - (float)Math.Sqrt(dx * dx + dy * dy)); } return s; }
                float spot = new[] { .5f, .45f, .55f, .4f, .6f, .35f, .65f, .3f, .7f }.OrderBy(Hit).First(), wide = 3f + 7f * q.N / top; var was = On(bend, 0f);
                for (int i = 1; i <= 22; i++) { var p = On(bend, i / 22f); c.Stroke(was.X, was.Y, p.X, p.Y, wide, line); was = p; }
                var chip = On(bend, spot); chips.Add((chip.X, chip.Y, q.N));
            }
            foreach (var m in f.Men) { var p = at[m.Name]; FunFace(c, m, p.X - cw / 2f, p.Y - ch / 2f, cw, 'g', slots); }
            foreach (var q in chips) { c.Disc(q.X, q.Y, 21f, line); c.Disc(q.X, q.Y, 18f, light ? 0xffffff : 0x14100c); Say(c, q.N.ToString(), 800, 22, q.X, q.Y - 17f, 34, light ? k.Text : 0xffffff, 1); }
            if (side <= 0f) return;
            float px = x + W + 12f, big = f.Pairs.Length > 1 ? h * .48f : h, z = 104f; int mark = light ? k.Accent : k.Chart == 0 ? k.Accent : k.Chart; var first = f.Pairs[0];
            string Face(string name) => f.Men.FirstOrDefault(m => m.Name == name)?.Face ?? name;
            Plate(c, px, y, side, big, Math.Min(12f, k.Round + 4f), k.TileHi); float mid = px + side / 2f, t0 = y + (big - 236f) / 2f;
            foreach (var (n, i) in new[] { (first.A, 0), (first.B, 1) }) { float fx = mid + (i == 0 ? -z - 5f : 5f); c.Disc(fx + z / 2f, t0 + z / 2f, z / 2f, k.Track); Say(c, AwardLast(n).Substring(0, 1), 800, 40, fx + z / 2f, t0, z, k.Soft, 1); slots.Add(new Slot { Kind = "face", Id = Face(n), X = fx, Y = t0, W = z, H = z }); }
            Say(c, first.N + "골", 800, 58, mid, t0 + z + 10f, 72, mark, 1); Say(c, first.Say, 600, 18, mid, t0 + z + 92f, 28, k.Text, 1, side - 30f);
            int rest = Math.Min(3, f.Pairs.Length - 1); if (rest == 0) return; float ly = y + big + 10f, lh = h - big - 10f, row = Math.Min(lh / rest, 104f);
            Plate(c, px, ly, side, lh, Math.Min(12f, k.Round + 4f), k.TileHi);
            for (int i = 0; i < rest; i++)
            {
                var q = f.Pairs[i + 1]; float ry = ly + i * row, cy = ry + row / 2f; if (i > 0) HLine(c, px + 18f, ry, side - 36f, k.Line);
                foreach (var (n, j) in new[] { (q.A, 0), (q.B, 1) }) { float fx = px + 18f + j * 42f; c.Disc(fx + 26f, cy, 26f, k.Track); slots.Add(new Slot { Kind = "face", Id = Face(n), X = fx, Y = cy - 26f, W = 52, H = 52 }); }
                Say(c, AwardLast(q.A), 700, 18, px + 128f, cy - 25f, 25, k.Text, 0, side - 220f); Say(c, AwardLast(q.B), 700, 18, px + 128f, cy, 25, k.Text, 0, side - 220f); Say(c, q.N + "골", 800, 28, px + side - 20f, cy - 20f, 40, mark, 2);
            }
        }

        private void FunTiers(Canvas c, Ink k, FunBox f, float x, float y, float w, PageLook look, List<Slot> slots)
        {
            const float high = 138f, gap = 8f, word = 300f;
            foreach (var r in f.Rows)
            {
                char m = r.Tier == 'S' ? 'g' : r.Tier == 'A' ? 's' : r.Tier == 'B' ? 'b' : 'i'; var (a, b, _, _) = r.Tier switch { 'S' => (0xf3d485, 0xb98a32, 0, 0), 'A' => (0xe8ebef, 0x8f98a3, 0, 0), 'B' => (0xd99a6c, 0x8a4d28, 0, 0), _ => (0x6d7480, 0x3b404a, 0, 0) };
                float round = Math.Min(10f, k.Round + 3f); Plate(c, x, y, w, high, round, r.Tier == 'S' ? Mix(k.TileHi, 0xd9a63c, .12f) : k.TileHi); GradPlate(c, x, y, 100f, high, round, a, b, false); Say(c, r.Tier.ToString(), 800, 78, x + 50f, y + 22f, 94, r.Tier == 'C' ? 0xffffff : r.Tier == 'A' ? 0x15181c : 0x241703, 1);
                int n = r.Men.Length; float room = w - 100f - 32f - word, cw = n == 0 ? 0f : Math.Max(58f, Math.Min((high - 18f) / 1.24f, (room - (n - 1) * 8f) / n)), step = n > 1 ? Math.Min(cw + 12f, (room - cw) / (n - 1)) : 0f, at = x + 116f;
                foreach (var man in r.Men) { FunFace(c, man, at, y + (high - cw * 1.24f) / 2f, cw, m, slots); at += step; }
                float right = x + w - word;
                if (n == 0) Say(c, "이 줄은 비어 있어요", 600, 18, right, y + high / 2f - 14f, 28, k.Soft, 0, word - 18f);
                else { Say(c, r.Say, 800, 23, right, y + high / 2f - 33f, 34, k.Text, 0, word - 18f); Say(c, r.Fact, 600, 17, right, y + high / 2f + 3f, 26, k.Soft, 0, word - 18f); }
                y += high + gap;
            }
        }

        private void FunBoss(Canvas c, Ink k, FunBox f, float x, float y, float w, PageLook look, List<Slot> slots)
        {
            float h = FunHigh(f), left = 380f, round = Math.Min(12f, k.Round + 4f), ch = h - 32f, cw = ch * .60f, cx = x + (left - cw) / 2f, cy = y + 16f, z = ch / 610f; char m = FunMetalOf(f.Score); int light = FunMetal(m).D, mark = look == PageLook.Clean ? k.Accent : k.Chart == 0 ? k.Accent : k.Chart;
            Plate(c, x, y, left, h, round, k.TileHi); FunCard(c, cx, cy, cw, ch, m, 9f * z);
            Say(c, f.Score.ToString(), 800, 104 * z, cx + 92 * z, cy + 34 * z, 116 * z, light, 1); Say(c, "감독", 800, 28 * z, cx + 92 * z, cy + 148 * z, 38 * z, light, 1);
            if (!string.IsNullOrEmpty(f.Club)) slots.Add(new Slot { Kind = "crest", Id = f.Club, X = cx + cw - 164 * z, Y = cy + 44 * z, W = 132 * z, H = 132 * z });
            float mid = cx + cw / 2f; HLine(c, cx + cw * .09f, cy + 204 * z, cw * .82f, FunMetal(m).B, 2f); HLine(c, cx + cw * .09f, cy + 296 * z, cw * .82f, FunMetal(m).B, 2f);
            Say(c, f.Name, 800, 34 * z, mid, cy + 210 * z, 46 * z, 0xffffff, 1, cw * .78f); Say(c, f.Under, 700, 20 * z, mid, cy + 256 * z, 30 * z, 0xefe6d6, 1, cw * .78f);
            int n = f.Scores.Length;
            for (int i = 0; i < n; i++)
            {
                int row = i / 3, inRow = Math.Min(3, n - row * 3); float at = mid + (i % 3 - (inRow - 1) / 2f) * cw * .28f, ry = cy + (312 + row * 86) * z;
                Say(c, f.Scores[i].Value.ToString(), 800, 44 * z, at, ry, 52 * z, 0xffffff, 1); Say(c, f.Scores[i].Label, 600, 20 * z, at, ry + 50 * z, 28 * z, 0xd8d0c2, 1);
            }
            if (!string.IsNullOrEmpty(f.Foot)) Say(c, f.Foot, 700, 20 * z, mid, cy + 502 * z, 30 * z, light, 1, cw * .7f);
            float rx = x + left + 12f, rw = w - left - 12f, shelf = f.Shelf.Length > 1 ? 168f : 0f, rh = h - (shelf > 0f ? shelf + 10f : 0f), step = Math.Min(80f, (rh - 16f) / Math.Max(1, n)), ry0 = y + (rh - step * n) / 2f; int best = n > 0 ? f.Scores.Max(s => s.Value) : 0;
            Plate(c, rx, y, rw, rh, round, k.TileHi);
            for (int i = 0; i < n; i++)
            {
                var s = f.Scores[i]; float ry = ry0 + i * step, cyy = ry + step / 2f; bool hot = s.Value == best; if (i > 0) HLine(c, rx + 24f, ry, rw - 48f, k.Line);
                Say(c, s.Label, 600, 19, rx + 24f, cyy - 15f, 30, k.Soft); Say(c, s.Value.ToString(), 800, 34, rx + 104f, cyy - 23f, 46, hot ? mark : k.Text);
                Plate(c, rx + 184f, cyy - 5f, 180f, 10f, 5f, k.Track); if (s.Value > 0) Plate(c, rx + 184f, cyy - 5f, Math.Max(10f, 180f * s.Value / 100f), 10f, 5f, hot ? mark : k.Soft); Say(c, s.Why, 600, 18.5f, rx + 392f, cyy - 15f, 30, k.Text, 0, rw - 416f);
            }
            if (shelf <= 0f) return;
            float sy = y + rh + 10f; Plate(c, rx, sy, rw, shelf, round, k.TileHi); c.Box(rx, sy + shelf - 26f, rw, 14f, Mix(FunMetal('b').B, 0, .1f), Mix(FunMetal('b').C, 0, .2f)); float sx = rx + 24f; const float sw = 98f, sh = 126f;
            var all = f.Shelf.Skip(Math.Max(0, f.Shelf.Length - Math.Max(1, (int)((rw - 330f) / (sw + 12f))))).ToArray();
            foreach (var s in all)
            {
                char mm = FunMetalOf(s.Score); FunCard(c, sx, sy + shelf - 22f - sh, sw, sh, mm, 5f); float ty = sy + shelf - 22f - sh; int ink = FunMetal(mm).D;
                Say(c, s.Score.ToString(), 800, 38, sx + sw / 2f, ty + 14f, 46, ink, 1); if (!string.IsNullOrEmpty(s.Place)) Say(c, s.Place, 700, 15, sx + sw / 2f, ty + 59f, 20, ink, 1); Say(c, s.Season, 700, 15, sx + sw / 2f, ty + 81f, 20, 0xffffff, 1); sx += sw + 12f;
            }
            Say(c, "지금까지 모은 감독 카드", 800, 21, sx + 16f, sy + shelf / 2f - 34f, 32, k.Text); Say(c, "시즌마다 한 장씩 늘어나요", 600, 16.5f, sx + 16f, sy + shelf / 2f, 26, k.Soft);
        }
    }
}
