using System;

namespace SeasonReview
{
    /// <summary>wall-sheet-v1 (jacob 12-27 "위한장 + 아래한줄", "좀더 디자인적으로는 다듬어", "오버레이 테마맞추면 거기따라가게", picked "왼쪽 벽에"): the dressing room
    /// after a match is one tall sheet on the left wall, the man of the day and the result, and one line under FM's talk. Painted once in the
    /// worn set's own colours, figures and field, then two still pictures. System only: made on a worker.</summary>
    internal sealed partial class BoardArt
    {
        internal sealed class WallWords
        {
            internal int Us, Them, Club;             // Club: the managed club's colour, already dark enough for white
            internal string Line = "", Comp = "";    // what the result was; the cup it was in
            internal string Label = "", Man = "", Rate = "", Stats = "";
            internal string[][] Cells;               // label, name, reason, figure
            internal bool HasMan => Man.Length > 0;
        }

        internal const float SheetW = 440f, WallLineH = 96f;
        private const float PhotoH = 380f, ManH = 156f, BandH = 168f, Pad = 24f;
        /// <summary>How high the sheet is, in its own units: with his photo, with his name only, with the result only.</summary>
        internal static float SheetHeight(WallWords w, bool photo) => !w.HasMan ? BandH + 40f : photo ? 640f : ManH + 14f + BandH;

        private sealed class WallInk { internal int Bg, Ink, Soft, Gold, Side, On, Line; internal float Round; internal Kit Kit; }

        private static WallInk Walls(Tone t, int cloth, int club)
        {
            if (t == null) return new() { Bg = 0x0f1115, Ink = 0xf5f4f1, Soft = 0xb3b5ba, Gold = 0xe9b949, Side = club, On = MatchInk(0xffffff, club), Line = 0x33363e, Round = 10f };
            var kit = KitFor(t.Wear, cloth); int side = CompArt.Of(t.Wear) != null ? kit.FootBg : kit.Side;
            int on = MatchInk(CompArt.Of(t.Wear) != null ? kit.FootInk : kit.Band >= 0 ? kit.Band : t.Tag, side);
            int gold = t.Wear == "nova" ? kit.Mint : kit.Gold;
            for (int i = 0; i < 40 && Contrast(gold, t.Bg) < 4.5; i++) gold = Mix(gold, t.Light ? 0x000000 : 0xffffff, .06f);
            return new() { Bg = t.Bg, Ink = t.Ink, Soft = MatchInk(t.Soft, t.Bg), Gold = gold, Side = side, On = on, Line = Mix(t.Bg, t.Ink, .22f), Round = Math.Min(14f, t.Round * 1.3f), Kit = kit };
        }

        /// <summary>The sheet for the left wall. t = the worn set, null = none.</summary>
        internal Picture WallSheet(WallWords w, Tone t, int cloth, Picture face, Picture crest, float scale)
        {
            var k = Walls(t, cloth, w.Club); var art = t == null ? this : Faced(t.Wear); bool photo = w.HasMan && face.Rgba != null; float high = SheetHeight(w, photo), band = high - (w.HasMan ? BandH : high);
            var c = Canvas.Empty(SheetW, high, scale); c.Fill(k.Bg);
            if (photo)
            {   // the set's own field behind him; he and it sink into the sheet, where his name stands
                var back = Canvas.Empty(SheetW, PhotoH, scale); back.Fill(k.Side); if (k.Kit != null) KitField(back, k.Kit); else back.Box(0f, 0f, SheetW, PhotoH, Mix(k.Side, 0x000000, .12f), Mix(k.Side, 0x000000, .55f));
                float fit = Math.Max(SheetW / face.W, PhotoH / face.H), ox = (SheetW - face.W * fit) / 2f, oy = (PhotoH - face.H * fit) * .2f;
                for (int y = 0; y < back.H && y < c.H; y++)
                {
                    float v = (y + .5f) / scale, sink = Clamp((v / PhotoH - .56f) / .4f); sink = sink * sink * (3f - 2f * sink);
                    for (int x = 0; x < c.W; x++)
                    {
                        int at = (y * back.W + x) * 4, ink = back.Px[at] << 16 | back.Px[at + 1] << 8 | back.Px[at + 2];
                        var (rgb, a) = Pixel(face, ((x + .5f) / scale - ox) / fit - .5f, (v - oy) / fit - .5f);
                        c.Put(x, y, Mix(Mix(ink, rgb, a), k.Bg, sink), 1f);
                    }
                }
            }
            if (w.HasMan)
            {
                float y = band - ManH + 12f, figure = w.Rate.Length > 0 ? art.Measure(w.Rate, 900, 50f) : 0f, room = SheetW - 2f * Pad;
                art.BoardWords(c, w.Label, Pad, y + 14f, room, 22f, 600, k.Soft);
                art.BoardWords(c, Known(w.Man), Pad, y + 58f, room - figure - 12f, 46f, 800, k.Ink, 0, 58f);
                if (figure > 0f) art.Say(c, w.Rate, 900, 50f, SheetW - Pad, y + 28f, 60f, k.Gold, 2);
                if (w.Stats.Length > 0) art.BoardWords(c, Known(w.Stats), Pad, y + 106f, room, 22f, 600, k.Soft);
            }
            Result(c, w, k, art, crest, band, high - band);
            if (t != null && t.Wear != "") Edge(c, 0f, t, high, SheetW);
            Trim(c, k.Round);
            return c.Done();
        }

        private void Result(Canvas c, WallWords w, WallInk k, BoardArt art, Picture crest, float top, float high)
        {
            float mid = top + high / 2f;
            if (k.Kit == null) c.Box(0f, top, SheetW, high, k.Side, Mix(k.Side, 0x000000, .3f)); else c.Box(0f, top, SheetW, high, k.Side, k.Side);
            float x = Pad;
            if (crest.Rgba != null) { float fit = 92f / Math.Max(crest.W, crest.H); Paste(c, crest, x + 46f - crest.W * fit / 2f, mid - crest.H * fit / 2f, fit); x += 92f + 26f; }
            string us = w.Us.ToString(), them = w.Them.ToString(); float room = SheetW - x - 24f, one = art.Measure(us, 900, 76f), two = art.Measure(them, 900, 76f), score = Math.Min(76f, 76f * (room - 42f) / Math.Max(1f, one + two));
            one = art.Measure(us, 900, score);
            string line = Known(w.Line), comp = Known(w.Comp), more = "";
            if (Measure(line, 700, 19f) > room && line.IndexOf(" · ", StringComparison.Ordinal) is > 0 and var cut) { more = line[(cut + 3)..]; line = line[..cut]; if (comp.Length > 0) { more = comp + " · " + more; comp = ""; } }
            if (comp.Length > 0) more = comp;
            float y = mid - (more.Length > 0 ? 70f : 56f); int dim = MatchInk(Mix(k.Side, k.On, .68f), k.Side, 3);
            art.Say(c, us, 900, score, x, y, 78f, w.Us >= w.Them ? k.On : dim);
            float dot = x + one + 21f; foreach (float at in new[] { 30f, 52f }) c.Box(dot - 4.5f, y + at, 9f, 9f, dim, dim);
            art.Say(c, them, 900, score, x + one + 42f, y, 78f, w.Them >= w.Us ? k.On : dim);
            art.BoardWords(c, line, x, y + 96f, room, 23f, 700, k.On);
            art.BoardWords(c, more, x, y + 124f, room, 20f, 600, MatchInk(Mix(k.Side, k.On, .86f), k.Side));
        }

        /// <summary>The one line under FM's talk: whom to praise, whom to lift, what comes next.</summary>
        internal Picture WallLine(WallWords w, Tone t, int cloth, float wide, float scale)
        {
            var k = Walls(t, cloth, w.Club); var art = t == null ? this : Faced(t.Wear); var c = Canvas.Empty(wide, WallLineH, scale); c.Fill(k.Bg);
            int n = w.Cells.Length; float[] want = new float[n]; float sum = 0f, spare; const float Side = 24f;
            for (int i = 0; i < n; i++)
            {
                var r = w.Cells[i]; want[i] = 2f * Side + Measure(r[0], 600, 22f) + 12f + Math.Max(Measure(Known(r[1]), 700, 29f), Measure(Known(r[2]), 600, 20f)) + (r[3].Length > 0 ? 12f + art.Measure(r[3], 900, 34f) : 0f); sum += want[i];
            }
            spare = wide - sum; float x = 0f; c.Box(0f, 0f, 10f, WallLineH, k.Side, k.Side);   // the sheet's band goes on here
            for (int i = 0; i < n; i++)
            {
                var r = w.Cells[i]; float cell = spare >= 0f ? want[i] + spare / n : want[i] * wide / sum, side = spare >= 0f ? Side : Side * .7f;
                if (i > 0) c.Box(x, 22f, 1.5f, WallLineH - 44f, k.Line, k.Line);
                float at = x + side, end = x + cell - side, label = Measure(r[0], 600, 22f), figure = r[3].Length > 0 ? art.Measure(r[3], 900, 34f) : 0f;
                float space = end - at;
                label = Math.Min(label, space * .29f); figure = Math.Min(figure, space * .28f);
                art.BoardWords(c, r[0], at, WallLineH / 2f, label, 22f, 600, k.Soft);
                at += label + 12f;
                if (figure > 0f)
                {
                    art.BoardWords(c, r[3], end - figure, WallLineH / 2f, figure, 34f, 900, k.Gold, 2);
                    end -= figure + 12f;
                }
                art.BoardWords(c, Known(r[1]), at, 33f, end - at, 29f, 700, k.Ink);
                art.BoardWords(c, Known(r[2]), at, 66f, end - at, 20f, 600, k.Soft);
                x += cell;
            }
            if (t?.Wear is "manga" or "arcade" or "snack" or "pixel" or "najeon" or "jersey") Edge(c, 0f, t, WallLineH, wide);
            Trim(c, Math.Min(k.Round, 10f));
            return c.Done();
        }

        private static void Paste(Canvas c, Picture p, float x, float y, float fit)
        {
            for (int j = Math.Max(0, (int)(y * c.S)); j < Math.Min(c.H, (y + p.H * fit) * c.S); j++) for (int i = Math.Max(0, (int)(x * c.S)); i < Math.Min(c.W, (x + p.W * fit) * c.S); i++)
            {
                var (rgb, a) = Pixel(p, ((i + .5f) / c.S - x) / fit - .5f, ((j + .5f) / c.S - y) / fit - .5f); if (a > 0f) c.Blend(i, j, rgb, a);
            }
        }

        private static void Trim(Canvas c, float radius)
        {
            float r = radius * c.S; if (r < 1f) return; int reach = (int)Math.Ceiling(r);
            for (int y = 0; y < c.H; y++)
            {
                if (y == reach) y = Math.Max(reach, c.H - reach);
                for (int x = 0; x < c.W; x++) { if (x == reach) x = Math.Max(reach, c.W - reach); int i = (y * c.W + x) * 4 + 3; c.Px[i] = (byte)(c.Px[i] * Corner(x, y, c.W, c.H, r)); }
            }
        }
    }
}
