using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>award-stage-v1 (jacob 12-27, card "E 큰 무대만"): the player awards as in 야고비. The season MVP on a stage in the club's colour with his season
    /// under the name, the other winners in rows beside him. One painter for every look of the in-FM recap, dark in all of them. The trophies and
    /// the photos are slots laid on top. System only (runs on a worker).</summary>
    internal sealed partial class BoardArt
    {
        internal sealed class Award
        {
            internal string Key, Title, Name, Value, Unit, Note, Face, Club;   // Key: mvp, goal, assist, iron, young, sign (the trophy picture)
            internal int Ink = 0xb01e2d, Number;                               // the club's colour, the shirt number (0: none)
            internal bool Film;                                                // mvp-clip-v1: the film lies over the stage
            internal (string Value, string Unit, string Note)[] Season;        // the MVP's games, goals, assists and rating with his place in the squad
        }

        internal const float AwardsHigh = 600f;
        private const int StageNight = 0x0b0a0a, StageGold = 0xf3d27a;

        // Width over height of each trophy picture (infm/award-*.png).
        private static float AwardShape(string key) => key switch { "goal" => .80f, "assist" => .53f, "iron" => .625f, "young" => .55f, "sign" => .58f, _ => .667f };
        private static (int, int, int) AwardRim(string key) => key switch
        {
            "assist" or "sign" => (0xffffff, 0x7d848e, 0xe9edf2), "iron" => (0xc3c8ce, 0x3d4248, 0xa3a9b0), "young" => (0xffd9bb, 0x6b3a1b, 0xe0a273), _ => (0xfff0b8, 0x8a5d15, 0xf3d27a)
        };
        private static string AwardLast(string name) { name = (name ?? "").Trim(); int cut = name.LastIndexOf(' '); return cut < 0 ? name : name.Substring(cut + 1); }

        // The club's colour, darkened until white letters read on it.
        private static int StageInk(int ink)
        {
            static double Lin(int v) { double x = v / 255.0; return x <= .03928 ? x / 12.92 : Math.Pow((x + .055) / 1.055, 2.4); }
            for (int i = 0; i < 30 && .2126 * Lin(ink >> 16 & 255) + .7152 * Lin(ink >> 8 & 255) + .0722 * Lin(ink & 255) > .13; i++) ink = Mix(ink, 0, .08f);
            return ink;
        }

        private void PageAwards(Canvas c, Ink k, Award[] list, float x, float y, float w, PageLook look, List<Slot> slots)
        {
            if (list == null || list.Length == 0) return;
            const float pad = 18f, gap = 10f; float h = AwardsHigh, r = Math.Min(k.Round + 4f, 14f);
            float side = list.Length > 1 ? Math.Min(540f, Math.Max(400f, w * .355f)) : 0f, stage = w - (side > 0f ? side + pad : 0f);
            Plate(c, x, y, w, h, r, StageNight);
            StageGround(c, x, y, stage, h, r, StageInk(list[0].Ink), list[0].Number);
            Star(c, list[0], x, y, stage, h, slots);
            void Film() { if (list[0].Film) slots.Add(new Slot { Kind = "film", Id = stage.ToString(System.Globalization.CultureInfo.InvariantCulture), X = x, Y = y, W = w, H = h }); }   // last, over the photos
            if (side <= 0f) { Film(); return; }
            float high = Math.Min(128f, (h - 2 * pad - gap * (list.Length - 2)) / (list.Length - 1)), at = y + (h - high * (list.Length - 1) - gap * (list.Length - 2)) / 2f;
            for (int i = 1; i < list.Length; i++, at += high + gap) Winner(c, list[i], x + stage, at, side, high, slots);
            Film();
        }

        // Light and rays in the club's colour, the shirt number large behind him, gold paper; it all sinks into the night at the foot and on the right.
        private void StageGround(Canvas c, float x, float y, float w, float h, float round, int ink, int number)
        {
            int l = (int)(x * c.S), t = (int)(y * c.S), W = (int)(w * c.S), H = (int)(h * c.S); float R = round * c.S;
            int lit = Mix(ink, 0xff8a9a, .16f), deep = Mix(StageNight, ink, .38f); Canvas no = null; int nx = 0, ny = 0;
            if (number > 0)
            {
                string s = number.ToString(); float size = Math.Min(h * .52f, w * .40f / Math.Max(1f, s.Length * .62f)), wide = Measure(s, 800, size);
                no = Canvas.Empty(wide + size * .1f, size * 1.2f, c.S); no.Clear = true; Text(no, s, 800, size, 0f, Line(0f, size * 1.2f, size), 0xffffff);
                nx = (int)((w * .95f - wide) * c.S); ny = (int)(h * .06f * c.S);
            }
            for (int j = 0; j < H; j++) for (int i = 0; i < W; i++)
            {
                int X = l + i, Y = t + j; if (X < 0 || Y < 0 || X >= c.W || Y >= c.H) continue;
                float edge = i < R + 1f && R > 0f ? Corner(i, j, W * 2, H, R) : 1f; if (edge <= 0f) continue;
                float px = (i + .5f) / W, py = (j + .5f) / H, dx = (px - .58f) / .62f, dy = (py - .40f) / .58f, far = (float)Math.Sqrt(dx * dx + dy * dy);
                int now = far < .45f ? Mix(lit, ink, far / .45f) : Mix(ink, deep, Clamp((far - .45f) / .55f));
                float ax = (px - .56f) * w, ay = (py - .45f) * h, reach = (float)Math.Sqrt(ax * ax + ay * ay) / (w * .62f);
                if (reach < 1f)
                {
                    double turn = (Math.Atan2(ay, ax) * 180.0 / Math.PI + 360.0) % 14.0;
                    float ray = Clamp((float)Math.Min(turn, 5.0 - turn) * reach * w * .011f + .5f); now = Mix(now, 0xffffff, ray * .07f * Clamp((1f - reach) / .75f));
                }
                int qx = i - nx, qy = j - ny; if (no != null && qx >= 0 && qy >= 0 && qx < no.W && qy < no.H) now = Mix(now, 0xffffff, no.Px[(qy * no.W + qx) * 4 + 3] / 255f * .15f);
                float dark = Clamp(1f - py / .12f) * .4f; dark = Math.Max(dark, Clamp((py - .42f) / .22f)); dark = 1f - (1f - dark) * (1f - Clamp((px - .80f) / .20f));
                c.Blend(X, Y, Mix(now, StageNight, dark), edge);
            }
            static float Any(int i, double n) => (float)(Math.Abs(Math.Sin(i * n) * 43758.5453) % 1.0);
            int[] gold = { 0xf3d27a, 0xfff0b8, 0xf0a91c, 0xd9a63c };
            for (int i = 1; i < 46; i++)
            {
                float px = Any(i, 12.9), py = Any(i, 78.2) * .62f; if (px > .20f && px < .72f || py > .5f) continue;
                Fleck(c, x + 8f + px * (w - 16f), y + 10f + py * h, 4f + Any(i, 3.7) * 5f, 7f + Any(i, 9.1) * 7f, Any(i, 5.3) * (float)Math.PI, gold[i % 4], .4f + Any(i, 1.9) * .5f);
            }
        }

        private static void Fleck(Canvas c, float x, float y, float w, float h, float turn, int ink, float a)
        {
            x *= c.S; y *= c.S; w *= c.S / 2f; h *= c.S / 2f; float s = (float)Math.Sin(turn), q = (float)Math.Cos(turn), far = w + h;
            for (int j = Math.Max(0, (int)(y - far)); j < Math.Min(c.H, y + far); j++) for (int i = Math.Max(0, (int)(x - far)); i < Math.Min(c.W, x + far); i++)
            {
                float dx = i + .5f - x, dy = j + .5f - y, on = Clamp(w - Math.Abs(dx * q + dy * s) + .5f) * Clamp(h - Math.Abs(dy * q - dx * s) + .5f);
                if (on > 0f) c.Blend(i, j, ink, on * a);
            }
        }

        private void Star(Canvas c, Award a, float x, float y, float w, float h, List<Slot> slots)
        {
            const int White = 0xffffff; float foot = y + h - 34f, cup = Math.Min(h * .53f, w * .36f), cw = cup * AwardShape(a.Key), left = x + 30f + cw + 24f, room = x + w - 24f - left;
            float tag = Measure(a.Title, 800, 20) + 30f, name = y + 384f, photo = Math.Min(368f, room - tag - 24f);
            if (!string.IsNullOrEmpty(a.Face))
            {
                float px = left + tag + 14f, py = name - photo;
                slots.Add(new Slot { Kind = "card", Id = a.Face, X = px, Y = py, W = photo, H = photo });
                slots.Add(new Slot { Kind = "award", Id = "fade", X = px, Y = name - photo / 4f, W = photo, H = photo / 4f });
            }
            slots.Add(new Slot { Kind = "award", Id = a.Key, X = x + 30f, Y = foot - cup, W = cw, H = cup });
            GradPlate(c, left, name - 38f, tag, 34f, 5f, 0xfff0b8, 0xc8922e, true); Say(c, a.Title, 800, 20, left + tag / 2f, name - 38f, 34, 0x2a1a02, 1);
            string who = AwardLast(a.Name); float size = Math.Max(30f, Math.Min(86f, 86f * room / Math.Max(1f, Measure(who, 800, 86))));
            SayGrad(c, Cut(who, 800, size, room), 800, size, left, name + (96f - size * 1.12f) * .7f, size * 1.12f, White, 0xf0d9a0);
            float line = name + 98f; HLine(c, left, line, room, 0xd9a63c, 2f);
            if (a.Season == null || a.Season.Length == 0) { Say(c, a.Value + a.Unit, 800, 44, left, line + 10f, 54, White); return; }
            float cell = room / a.Season.Length, fig = Math.Min(48f, cell * .36f);
            for (int i = 0; i < a.Season.Length; i++)
            {
                var q = a.Season[i]; float at = left + cell * i + (i > 0 ? 16f : 0f); if (i > 0) VLine(c, left + cell * i, line + 12f, 70f, 0x38342f);
                Say(c, q.Value, 800, fig, at, line + 8f, 52, White); if (!string.IsNullOrEmpty(q.Unit)) Say(c, q.Unit, 700, 18, at + Measure(q.Value, 800, fig) + 5f, line + 30f, 24, 0xdcd6cb);
                if (!string.IsNullOrEmpty(q.Note)) Say(c, q.Note, 700, 16, at, line + 60f, 24, StageGold, 0, cell - 18f);
            }
        }

        private void Winner(Canvas c, Award a, float x, float y, float w, float h, List<Slot> slots)
        {
            const float shelf = 108f; float cup = Math.Min(h - 24f, 100f), cw = cup * AwardShape(a.Key), z = Math.Min(84f, h - 18f), at = x + shelf + 12f, top = y + (h - z) / 2f;
            GradPlate(c, x, y, w, h, 10f, 0x2a2521, 0x151413, true);
            for (int j = 0; j < 3; j++) c.Wash(x + 6f, y + h - 15f + j * 4f, shelf - 6f, 4f, j == 0 ? 0x8a5527 : 0x3a2210, 1f);
            slots.Add(new Slot { Kind = "award", Id = a.Key, X = x + (shelf - cw) / 2f + 3f, Y = y + h - 12f - cup, W = cw, H = cup });
            var (m1, m2, m3) = AwardRim(a.Key); GradPlate(c, at, top, z, z, 9f, m1, m2, true); GradPlate(c, at + 1f, top + z * .55f, z - 2f, z * .45f - 1f, 8f, m2, m3, true); Plate(c, at + 4f, top + 4f, z - 8f, z - 8f, 6f, 0x2f2924);
            if (!string.IsNullOrEmpty(a.Face)) slots.Add(new Slot { Kind = "card", Id = a.Face, X = at + 4f, Y = top + 4f, W = z - 8f, H = z - 8f });
            bool word = string.IsNullOrEmpty(a.Unit) && a.Value?.Length > 0 && !char.IsDigit(a.Value[0]); float big = word ? 30f : 36f, vw = Measure(a.Value, 800, big), uw = string.IsNullOrEmpty(a.Unit) ? 0f : Measure(a.Unit, 700, 18) + 4f, right = x + w - 16f, mid = y + h / 2f;
            Say(c, a.Value, 800, big, right - uw - vw, mid - 24f, 48, StageGold); if (uw > 0f) Say(c, a.Unit, 700, 18, right - uw + 4f, mid - 6f, 24, StageGold);
            at += z + 14f; float room = right - uw - vw - 12f - at; string who = AwardLast(a.Name); float size = Math.Max(17f, Math.Min(28f, 28f * room / Math.Max(1f, Measure(who, 800, 28))));
            Say(c, a.Title, 700, 16, at, mid - 41f, 24, 0xc6beb1, 0, room); Say(c, who, 800, size, at, mid - 18f, 36, 0xffffff, 0, room);
            if (!string.IsNullOrEmpty(a.Note)) Say(c, a.Note, 600, 14.5f, at, mid + 18f, 22, 0xa89f92, 0, room);
        }
    }
}
