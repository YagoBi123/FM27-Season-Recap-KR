using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // recap-draw-v9 (coordinator 12-23: the 데이터 그래픽 look must look like the app's page, not boxes in its colours): chapters 1
    // and 2 in that look are laid out as the web page is (real2 v2 graph.css): a big two-tone headline with four big numbers on
    // the left, one big chart on the right, then rows of borderless small charts, each with a sentence for a title. Only what
    // FM has is drawn; a chart whose numbers are not there says so instead of guessing. System only (a worker and a console).
    internal sealed partial class BoardArt
    {
        internal sealed class GPage
        {
            internal string Club, League, Head1, Head2; internal string[] Sub = Array.Empty<string>();
            internal (string Label, string Value, string Unit, float Bar, string Note)[] Kpis = Array.Empty<(string, string, string, float, string)>();
            internal GChart Big; internal readonly List<GChart[]> Rows = new();
            internal PageLook Look = PageLook.Graph;   // v10: the app's layout in all three looks, each in its own colours
            internal string Face;                       // v10: a player's face in place of the crest (chapter 3)
            internal MidPage Mid;                        // mid-cast-v1: a page of the half-season recap
            internal AirPage Air;                       // cast-look-v1: chapter 1 of 중계 그래픽 has its own plates
            internal string Crest, Right; internal int Ground = 0x7a1230;   // cast-look-v1: our crest when Club holds a player, the photo's ground
            internal float Width = 1600f;               // v15: a wider page for a wide window; the small charts then share rows
        }

        internal sealed class GChart
        {
            internal string Kind, Title, Sub, Empty; internal float Weight = 1f;
            internal (string Text, int Ink)[] Legend = Array.Empty<(string, int)>();   // ink 0 ours, 1 near, 2 zone
            // bump / gap: per club, a value per round (position 1..Teams, or points behind the leader ≤ 0)
            internal int[][] Pos = Array.Empty<int[]>(); internal int Ours = -1; internal int[] Near = Array.Empty<int>(); internal int Teams, Up, Down;
            internal (int Pos, string Team, string Value, bool Ours, bool Near)[] List = Array.Empty<(int, string, string, bool, bool)>();
            internal float[] V = Array.Empty<float>(), V2 = Array.Empty<float>(); internal string[] Labels = Array.Empty<string>(); internal int Lit = -1;
            internal bool[] Faint = Array.Empty<bool>();   // v20: columns drawn pale (a month with fewer than 3 games)
            internal (float X, float Y, string Team, bool Ours)[] Dots = Array.Empty<(float, float, string, bool)>();
            internal (string Label, float[] All, float Mine, string Right)[] Strips = Array.Empty<(string, float[], float, string)>();
            internal (string Big, string Unit, string Note)[] Numbers = Array.Empty<(string, string, string)>();
            internal (string Team, int Pos, string Home, string Away, int HInk, int AInk)[] Grid = Array.Empty<(string, int, string, string, int, int)>();   // ink 0 won, 1 drawn, 2 lost, -1 not played
            internal (string Label, string Note, float A, float B)[] Bells = Array.Empty<(string, string, float, float)>(); internal float Max;
            internal int[,] Heat;
            internal (float At, string Label)[] Guides = Array.Empty<(float, string)>();
            internal (int At, string Label, bool Low)[] Marks = Array.Empty<(int, string, bool)>();
            internal string AxisLeft, AxisRight;
            // v10 (chapters 3-7): rows of people, clubs or money, pairs for a face-off, groups of faces, words
            internal Award[] Awards = Array.Empty<Award>();
            internal FunBox Fun;
            internal GItem[] Items = Array.Empty<GItem>();
            internal (string Label, string A, float AV, string B, float BV, int Better)[] Pairs = Array.Empty<(string, string, float, string, float, int)>();
            internal (string Head, string Count, string[] Names, bool Lit)[] Groups = Array.Empty<(string, string, string[], bool)>();
            internal string[] Quotes = Array.Empty<string>(), Texts = Array.Empty<string>(), Notes = Array.Empty<string>(), Inside = Array.Empty<string>();
            internal string PaperHead, PaperBy; internal string[] PaperBody = Array.Empty<string>();
            internal string XLabel, YLabel, XLow, XHigh, YLow, YHigh; internal bool Trend; internal (float From, float To, string Label)? Band;
        }

        /// <summary>v10: one row of a list or one point of a chart. Face = a player's name (face slot), Crest = a club.</summary>
        internal sealed class GItem
        {
            internal string Label, Note, Text, Face, Crest; internal float A, B; internal int Ink;
        }

        // v10: the chart colours of the look (were the 데이터 그래픽 constants). One painter at a time, so fields are safe.
        private int GHot = 0xff4f64, GGold = 0xffb81c, GVio = 0xa48df0, GDim = 0x4a3d5e, GBar = 0x6b5a87, GPale = 0xc9b8f5, GLow = 0x3b2f4e, GOnPale = 0x150d1f, GOnHot = 0xffffff, GZone = 0x6b5627;

        private PageLook GraphLook;

        private void GraphColours(PageLook look)
        {
            GraphLook = look;
            if (look == PageLook.App) (GHot, GGold, GVio, GDim, GBar, GPale, GLow, GOnPale, GOnHot, GZone) = (0xe2bc6e, 0x90e1bf, 0x8fb8d8, 0x2f4a46, 0x4f6b66, 0xcfe3dc, 0x22392f, 0x0c1413, 0x0c1413, 0x4d5a36);
            else if (look == PageLook.Clean) (GHot, GGold, GVio, GDim, GBar, GPale, GLow, GOnPale, GOnHot, GZone) = (0x0a6fd6, 0xf0973a, 0x8e7cc3, 0xd8d8de, 0xc3c3ca, 0xbcd6f2, 0xeeeef2, 0x1d1d1f, 0xffffff, 0xf7e3bf);
            else if (look == PageLook.Cast) (GHot, GGold, GVio, GDim, GBar, GPale, GLow, GOnPale, GOnHot, GZone) = (0xff6a9a, 0xffc857, 0xb58cff, 0x553a72, 0x7d60a0, 0xdccbf5, 0x3a2153, 0x200f33, 0x200f33, 0x6a4a52);
            else (GHot, GGold, GVio, GDim, GBar, GPale, GLow, GOnPale, GOnHot, GZone) = (0xff4f64, 0xffb81c, 0xa48df0, 0x4a3d5e, 0x6b5a87, 0xc9b8f5, 0x3b2f4e, 0x150d1f, 0xffffff, 0x6b5627);
        }
        private const float GHero = 660f, GGap = 40f;
        // v15: on a page 2000+ wide the four big numbers sit in one row under a wider headline, so the top is 120 shorter
        private static bool GWide(GPage p) => p.Width >= 1999f;
        private static float GHeroOf(GPage p) => GWide(p) ? 540f : GHero;
        private static float GLeftOf(GPage p) => GWide(p) ? 1010f : 490f;

        private static float GPlotHeight(GChart g, float w) => !string.IsNullOrEmpty(g.Empty) ? 60f : g.Kind switch
        {
            "margins" => 170f, "scatter" => 190f, "months" => 190f, "rolling" => 220f, "strips" => Math.Max(120f, g.Strips.Length * 44f),
            "numbers" => 110f, "grid" => 150f, "hist" => 190f, "bells" => 190f, "heat" => 200f, _ => GMoreHeight(g, w)
        };

        private static float[] GWidths(GChart[] row)
        {
            float sum = 0f; foreach (var g in row) sum += g.Weight;
            float room = 1552f - 44f * (row.Length - 1); var w = new float[row.Length];
            for (int i = 0; i < row.Length; i++) w[i] = room * row[i].Weight / sum;
            return w;
        }

        private static float GRowHeight(GChart[] row, float[] w) { float h = 0f; for (int i = 0; i < row.Length; i++) h = Math.Max(h, 64f + GPlotHeight(row[i], w[i])); return h + 20f; }

        // v15 (PC 6d6d881c, jacob liked '한 화면' but the sides were empty and the letters small): on a page wider than 1600 the small
        // charts keep their own width and flow into fewer, fuller rows, so the page is shorter and every letter can be drawn bigger.
        private static List<(GChart[] Row, float[] W)> GRows(GPage p)
        {
            var rows = new List<(GChart[], float[])>();
            if (p.Width <= 1601f) { foreach (var row in p.Rows) rows.Add((row, GWidths(row))); return rows; }
            float room = p.Width - 48f;
            // award-wide-v1 (PC 12-27: the chapter of the awards stood small in the middle): the ceremony and the manager's card read well at less than a full row, so they stand side by side
            bool show = p.Rows.Any(r => r.Any(g => g.Kind == "awards"));
            float Want(GChart g, float w) => !show ? w : g.Kind switch { "awards" => Math.Min(w, 1300f), "fun" => Math.Min(w, 1000f), "numbers" => Math.Min(w, 1100f), _ => w };
            var cur = new List<GChart>(); var nat = new List<float>(); float sum = 0f;
            void Flush()
            {
                if (cur.Count == 0) return;
                float free = room - 44f * (cur.Count - 1), total = 0f; foreach (var v in nat) total += v; var w = new float[cur.Count];
                for (int i = 0; i < w.Length; i++) w[i] = free * nat[i] / total;
                rows.Add((cur.ToArray(), w)); cur.Clear(); nat.Clear(); sum = 0f;
            }
            foreach (var row in p.Rows)
            {
                var natural = GWidths(row); for (int i = 0; i < row.Length; i++) natural[i] = Want(row[i], natural[i]);
                for (int i = 0; i < row.Length; i++)
                {
                    float add = natural[i] + (cur.Count > 0 ? 44f : 0f);
                    if (cur.Count > 0 && sum + add > room * 1.06f) { Flush(); add = natural[i]; }
                    cur.Add(row[i]); nat.Add(natural[i]); sum += add;
                }
            }
            Flush();
            return rows;
        }

        internal static float GraphHeight(GPage p) { if (p.Mid != null) return MidHeight; if (p.Look == PageLook.Cast) return AirHeight(p); float y = GHeroOf(p); foreach (var (row, w) in GRows(p)) y += GGap + GRowHeight(row, w); return y + 30f; }

        internal Picture DrawGraph(GPage p, float scale, List<Slot> slots)
        {
            GraphColours(p.Look);
            var c = Canvas.Empty(p.Width, GraphHeight(p), scale); var k = InkOf(p.Look);
            if (p.Mid != null) { DrawMid(c, p, slots); return c.Done(); }
            if (p.Look == PageLook.Cast) { DrawAir(c, k, p, slots); return c.Done(); }
            c.Fill(k.Page);
            GraphHero(c, k, p, slots);
            if (p.Big != null) GraphBig(c, k, p.Big, GLeftOf(p) + 50f, 28f, p.Width - GLeftOf(p) - 74f, GHeroOf(p) - 60f, slots);
            float y = GHeroOf(p);
            foreach (var (row, widths) in GRows(p))
            {
                HLine(c, 24, y + GGap / 2, p.Width - 48f, k.Line);
                y += GGap;
                float x = 24f;
                for (int i = 0; i < row.Length; i++)
                {
                    GraphSmall(c, k, row[i], x, y, widths[i], slots);
                    x += widths[i] + 44f;
                }
                y += GRowHeight(row, widths);
            }
            return c.Done();
        }

        // ---------- the left of the page: crest, the two-tone headline, the sentences, four big numbers ----------
        private void GraphHero(Canvas c, Ink k, GPage p, List<Slot> slots)
        {
            if (!string.IsNullOrEmpty(p.Face)) { c.Disc(50, 52, 27, GDim); slots.Add(new Slot { Kind = "face", Id = p.Face, X = 24, Y = 26, W = 52, H = 52 }); }
            else slots.Add(new Slot { Kind = "crest", Id = p.Club, X = 24, Y = 26, W = 52, H = 52 });
            Say(c, p.Club ?? "", 600, 15, 88, 26, 24, k.Soft, 0, 400);
            Say(c, p.League ?? "", 800, 15, 88, 50, 24, k.Text, 0, 400);
            bool wide = GWide(p); float left = GLeftOf(p);
            float room = left - 10f, size = 74f;
            foreach (var h in new[] { p.Head1, p.Head2 }) if (!string.IsNullOrEmpty(h)) size = Math.Min(size, 74f * room / Math.Max(room, Measure(h, 800, 74)));
            Say(c, p.Head1 ?? "", 800, size, 22, 104, size * 1.15f, k.Text, 0, room + 10);
            Say(c, p.Head2 ?? "", 800, size, 22, 104 + size * 1.12f, size * 1.15f, GHot, 0, room + 10);
            float y = 104 + size * 2.3f + 8;
            int lines = 0;
            foreach (var line in p.Sub) foreach (var part in WrapGuess(line, 17f, left, 2)) { if (wide && ++lines > 3) break; Say(c, part, 600, 17, 24, y, 26, k.Soft, 0, left); y += 26; }
            y = wide ? Math.Min(Math.Max(y + 22, 340f), 380f) : Math.Max(y + 22, 380f);
            for (int i = 0; i < Math.Min(4, p.Kpis.Length); i++)
            {
                var (label, value, unit, bar, note) = p.Kpis[i];
                float x = wide ? 24 + i * 250f : 24 + (i % 2) * 250f, ty = wide ? y : y + (i / 2) * 140f, w = 216f;
                Say(c, label, 600, 15, x, ty, 22, k.Soft, 0, w);
                float uw = string.IsNullOrEmpty(unit) ? 0f : Measure(unit, 800, 24) + 6f, vs = Math.Min(60f, 60f * (w - uw) / Math.Max(1f, Measure(value, 800, 60)));   // v10: a long number shrinks, never cut
                Say(c, value, 800, vs, x - 2, ty + 22 + (60 - vs) * .8f, 72, k.Text, 0, w);
                float vw = Math.Min(w, Measure(value, 800, vs));
                if (!string.IsNullOrEmpty(unit)) Say(c, unit, 800, 24, x + vw + 4, ty + 52, 36, k.Text, 0, w - vw);
                if (bar >= 0f) { Plate(c, x, ty + 98, w, 5, 2, k.Track); Plate(c, x, ty + 98, Math.Max(4f, w * Clamp(bar)), 5, 2, GHot); }
                Say(c, note ?? "", 600, 14, x, ty + (bar >= 0f ? 106 : 92), 22, k.Soft, 0, w);
            }
        }

        // ---------- the big chart on the right ----------
        private void GraphBig(Canvas c, Ink k, GChart g, float x, float y, float w, float h, List<Slot> slots)
        {
            Say(c, g.Title ?? "", 800, 27, x, y, 40, k.Text, 0, w);
            Say(c, g.Sub ?? "", 600, 15, x, y + 40, 22, k.Soft, 0, w);
            float ly = y + 66, lx = x;
            foreach (var (text, ink) in g.Legend)
            {
                int col = ink == 0 ? GHot : ink == 1 ? GVio : ink == 3 ? GGold : GZone;
                c.Disc(lx + 5, ly + 11, 5, col); Say(c, text, 600, 14, lx + 15, ly, 22, k.Soft, 0, 360);
                lx += 15 + Math.Min(360f, Measure(text, 600, 14)) + 20;
            }
            float top = y + 100, ph = h - 130, listW = g.List.Length > 0 ? (w > 1300f ? 540f : 250f) : 0f, pw = w - listW - (listW > 0 ? 14f : 0f);
            if (!string.IsNullOrEmpty(g.Empty) && g.Pos.Length == 0 && g.V.Length == 0 && g.Items.Length == 0 && g.Pairs.Length == 0) { Say(c, g.Empty, 600, 16, x, top + 20, 26, k.Faint, 0, pw); }
            else if (GBigMore(c, k, g, x, top, pw, ph, slots)) { }
            else if (g.Kind == "bump" || g.Kind == "gap") GraphLines(c, k, g, x, top, pw, ph);
            else if (g.Kind == "climb") GraphClimb(c, k, g, x, top, pw, ph);
            else if (g.Kind == "tablebars") GraphTableBars(c, k, g, x, top, pw, ph);
            if (listW > 0) GraphList(c, k, g, x + w - listW, top, listW, ph, slots);
        }

        private void GraphLines(Canvas c, Ink k, GChart g, float x, float y, float w, float h)
        {
            int rounds = 0; foreach (var t in g.Pos) rounds = Math.Max(rounds, t.Length);
            if (rounds < 2) return;
            bool gap = g.Kind == "gap";
            int lo = 0; if (gap) foreach (var t in g.Pos) foreach (var v in t) lo = Math.Min(lo, v);
            float X(int i) => x + w * i / (rounds - 1);
            float Y(float v) => gap ? y + h * (-v) / Math.Max(1, -lo) : y + h * (v - .5f) / Math.Max(1, g.Teams);
            if (!gap)
            {
                if (g.Up > 0) c.Box(x, y, w, h * g.Up / g.Teams, Mix(k.Page, GZone, .35f), Mix(k.Page, GZone, .35f));
                if (g.Down > 0) c.Box(x, Y(g.Down - .5f), w, h * (g.Teams - g.Down + 1) / g.Teams, Mix(k.Page, GHot, .10f), Mix(k.Page, GHot, .10f));
            }
            else
            {
                for (int v = 0; v >= lo; v -= Math.Max(1, (-lo) / 4 + 1))
                {
                    HLine(c, x, Y(v), w, k.Line);
                    if (v < 0) Say(c, "−" + (-v) + "점", 600, 13, x + 2, Y(v) - 20, 18, k.Faint);
                }
            }
            void Line(int[] t, float thick, int ink)
            {
                for (int i = 0; i + 1 < t.Length; i++) c.Stroke(X(i), Y(t[i]), X(i + 1), Y(t[i + 1]), thick, ink);
            }
            var near = new HashSet<int>(g.Near);
            for (int t = 0; t < g.Pos.Length; t++) if (t != g.Ours && !near.Contains(t)) Line(g.Pos[t], 1.2f, Mix(k.Page, GVio, .28f));
            foreach (int t in g.Near) if (t >= 0 && t < g.Pos.Length) Line(g.Pos[t], 2.6f, GVio);
            if (g.Ours >= 0 && g.Ours < g.Pos.Length) Line(g.Pos[g.Ours], 4.5f, GHot);
            foreach (var (at, label, low) in g.Marks)
            {
                if (g.Ours < 0 || at < 0 || at >= g.Pos[g.Ours].Length) continue;
                float mx = X(at), my = Y(g.Pos[g.Ours][at]);
                c.Disc(mx, my, 6.5f, k.Text); c.Disc(mx, my, 4f, low ? k.Page : k.Text);
                // v18 (PC fa38835a: '가장 낮았던 20위' sat on the lines): the label keeps inside the chart, on a plate of page colour
                float tw = Math.Min(220f, Measure(label, 700, 14)), lx = Math.Max(x + 2, Math.Min(mx + 10, x + w - tw - 6));
                bool below = low ? my + 36 <= y + h : my - 34 < y;
                float ly = below ? my + 10 : my - 30;
                c.Wash(lx - 6, ly - 2, tw + 12, 26, k.Page, 1f);   // v19: opaque, other clubs' lines passed through the letters
                Say(c, label, 700, 14, lx, ly, 22, k.Text);
            }
            Say(c, "1R", 600, 13, x, y + h + 6, 20, k.Soft);
            Say(c, rounds + "R", 600, 13, x + w, y + h + 6, 20, k.Soft, 2);
        }

        private void GraphClimb(Canvas c, Ink k, GChart g, float x, float y, float w, float h)
        {
            int n = g.V.Length; if (n < 2) return;
            float max = 1f; foreach (var v in g.V) max = Math.Max(max, v); foreach (var (at, _) in g.Guides) max = Math.Max(max, at);
            max *= 1.06f;
            float X(int i) => x + w * i / (n - 1); float Y(float v) => y + h - h * v / max;
            for (float px = x; px < x + w; px += 1f / c.S)
            {
                float at = (px - x) / w * (n - 1); int i = Math.Min(n - 2, (int)at); float v = g.V[i] + (g.V[i + 1] - g.V[i]) * (at - i);
                float yy = Y(v); c.Box(px, yy, 1f / c.S, y + h - yy, Mix(k.Page, GHot, .30f), Mix(k.Page, GHot, .06f));
            }
            foreach (var (at, label) in g.Guides)
            {
                for (float dx = 0; dx < w; dx += 10) HLine(c, x + dx, Y(at), 5, Mix(k.Page, k.Soft, .55f));
                Say(c, label, 600, 13, x + 4, Y(at) - 20, 18, k.Soft, 0, w * .6f);
            }
            for (int i = 0; i + 1 < n; i++) c.Stroke(X(i), Y(g.V[i]), X(i + 1), Y(g.V[i + 1]), 4f, GHot);
            c.Disc(X(n - 1), Y(g.V[n - 1]), 6, k.Text);
            HLine(c, x, y + h, w, k.Line);
            Say(c, g.AxisLeft ?? "1R", 600, 13, x, y + h + 6, 20, k.Soft);
            Say(c, g.AxisRight ?? n + "R", 600, 13, x + w, y + h + 6, 20, k.Soft, 2);
        }

        private void GraphTableBars(Canvas c, Ink k, GChart g, float x, float y, float w, float h)
        {
            int n = g.V.Length; if (n == 0) return;
            float max = 1f; foreach (var v in g.V) max = Math.Max(max, v);
            float lane = w / n;
            for (int i = 0; i < n; i++)
            {
                float bh = Math.Max(3f, (h - 48) * g.V[i] / max), bx = x + i * lane + lane * .18f, bw = lane * .64f;
                bool ours = i == g.Lit, up = g.Up > 0 && i < g.Up, down = g.Down > 0 && i >= g.Down - 1;
                Plate(c, bx, y + h - 30 - bh, bw, bh, 2, ours ? GHot : up ? Mix(k.Page, GGold, .55f) : down ? Mix(k.Page, GHot, .35f) : GBar);
                Say(c, g.V[i].ToString("0"), ours ? 800 : 600, ours ? 16 : 12, bx + bw / 2, y + h - 30 - bh - (ours ? 24 : 19), ours ? 22 : 18, ours ? GHot : k.Soft, 1);
                if (i < g.Labels.Length && (ours || i == 0 || i == n - 1 || (i + 1) % 4 == 0)) Say(c, g.Labels[i], ours ? 800 : 600, 13, bx + bw / 2, y + h - 24, 20, ours ? GHot : k.Soft, 1);
            }
            foreach (var (at, label) in g.Guides)
            {
                float gy = y + h - 30 - (h - 48) * at / max;
                for (float dx = 0; dx < w; dx += 10) HLine(c, x + dx, gy, 5, Mix(k.Page, k.Soft, .55f));
                Say(c, label, 600, 13, x + w, gy - 20, 18, k.Soft, 2, w * .5f);
            }
        }

        private void GraphList(Canvas c, Ink k, GChart g, float x, float y, float w, float h, List<Slot> slots)
        {
            int n = g.List.Length, cols = w >= 500f && n > 8 ? 2 : 1, per = (n + cols - 1) / cols;   // v15: two columns on a wide page
            float row = Math.Min(cols > 1 ? 34f : 26f, h / Math.Max(1, per)), colW = cols > 1 ? (w - 20f) / 2f : w, x0 = x;
            for (int i = 0; i < n; i++)
            {
                var (pos, team, value, ours, near) = g.List[i];
                x = x0 + (i / per) * (colW + 20f); w = colW;
                float ry = y + (i % per) * row, size = ours ? (cols > 1 ? 18f : 17f) : Math.Min(cols > 1 ? 16f : 15.5f, row * .64f); int ink = ours ? GHot : near ? GVio : k.Soft;
                Say(c, pos.ToString(), ours ? 800 : 600, size, x + 22, ry, row, ink, 2);
                float r = Math.Min(cols > 1 ? 10f : 8f, row * .34f);
                if (!ours) c.Disc(x + 32 + r, ry + row / 2, r, near ? GVio : GDim);   // v15: every club gets a logo slot over its dot
                slots.Add(new Slot { Kind = "crest", Id = team, X = x + 30, Y = ry + row / 2 - r - 2, W = 2 * r + 4, H = 2 * r + 4 });
                Say(c, team, ours ? 800 : 600, size, x + 40 + 2 * r, ry, row, ours ? k.Text : ink, 0, w - 100);
                Say(c, value ?? "", ours ? 800 : 600, size, x + w, ry, row, ours ? k.Text : ink, 2, 56);
            }
        }

        // ---------- the small charts: no box, a sentence for a title ----------
        private void GraphSmall(Canvas c, Ink k, GChart g, float x, float y, float w, List<Slot> slots, float drop = 0f)
        {
            Say(c, g.Title ?? "", 800, 22, x, y, 32, k.Text, 0, w);
            Say(c, g.Sub ?? "", 600, 14, x, y + 32, 22, k.Soft, 0, w);
            float lx = x + w;   // v10: the colour key on the title line, right side (each look has its own colours, so subtitles name none)
            for (int i = g.Legend.Length - 1; i >= 0; i--)
            {
                var (text, ink) = g.Legend[i]; int col = ink == 0 ? GHot : ink == 1 ? GVio : ink == 3 ? GGold : GZone;
                float tw = Math.Min(200f, Measure(text, 600, 14));
                Say(c, text, 600, 14, lx, y + 6, 22, k.Soft, 2, 200); c.Disc(lx - tw - 10, y + 17, 5, col);
                lx -= tw + 30;
            }
            float top = y + 64 + drop, h = GPlotHeight(g, w);   // drop: a short chart sits in the middle of its plate (cast-look-v1)
            if (!string.IsNullOrEmpty(g.Empty)) { Say(c, g.Empty, 600, 15, x, top + 10, 24, k.Faint, 0, w); return; }
            switch (g.Kind)
            {
                case "margins": GMargins(c, k, g, x, top, w, h); break;
                case "scatter": GScatter(c, k, g, x, top, w, h, slots); break;
                case "months": case "hist": GColumns(c, k, g, x, top, w, h); break;
                case "rolling": GRolling(c, k, g, x, top, w, h); break;
                case "strips": GStrips(c, k, g, x, top, w); break;
                case "numbers": GNumbers(c, k, g, x, top, w); break;
                case "grid": GGrid(c, k, g, x, top, w, h, slots); break;
                case "bells": GBells(c, k, g, x, top, w, h); break;
                case "heat": GHeat(c, k, g, x, top, w, h); break;
                default: GSmallMore(c, k, g, x, top, w, h, slots); break;
            }
        }

        private void GMargins(Canvas c, Ink k, GChart g, float x, float y, float w, float h)
        {
            int n = g.V.Length; if (n == 0) return;
            float max = 1f; foreach (var v in g.V) max = Math.Max(max, Math.Abs(v));
            float mid = y + h / 2 + 4, lane = w / n, half = h / 2 - 22;
            Say(c, "이긴 경기", 700, 13, x, y, 20, k.Text);
            for (int i = 0; i < n; i++)
            {
                float v = g.V[i], bw = Math.Max(2f, lane * .62f), bx = x + i * lane + (lane - bw) / 2;
                if (v > 0) c.Box(bx, mid - half * v / max, bw, half * v / max, GHot, GHot);
                else if (v < 0) c.Box(bx, mid, bw, half * -v / max, GBar, GBar);
                else c.Box(bx, mid - 1.5f, bw, 3, k.Text, k.Text);
            }
            HLine(c, x, mid, w, k.Line);
            Say(c, "진 경기", 600, 13, x, y + h - 18, 20, k.Soft);
            Say(c, g.AxisRight ?? n + "R", 600, 13, x + w, y + h - 18, 20, k.Soft, 2);
        }

        private void GScatter(Canvas c, Ink k, GChart g, float x, float y, float w, float h, List<Slot> slots)
        {
            if (g.Dots.Length == 0) return;
            float x0 = 1e9f, x1 = -1e9f, y0 = 1e9f, y1 = -1e9f, ax = 0f, ay = 0f;
            foreach (var d in g.Dots) { x0 = Math.Min(x0, d.X); x1 = Math.Max(x1, d.X); y0 = Math.Min(y0, d.Y); y1 = Math.Max(y1, d.Y); ax += d.X; ay += d.Y; }
            ax /= g.Dots.Length; ay /= g.Dots.Length;
            float px = x + 14, pw = w - 28, py = y + 22, ph = h - 50;
            float X(float v) => px + pw * (v - x0) / Math.Max(.01f, x1 - x0);
            float Y(float v) => py + ph * (v - y0) / Math.Max(.01f, y1 - y0);   // conceding little is at the top
            for (float d = 0; d < pw; d += 9) HLine(c, px + d, Y(ay), 4, k.Line);
            for (float d = 0; d < ph; d += 9) VLine(c, X(ax), py + d, 4, k.Line);
            Say(c, "적게 내줌", 600, 13, x, y, 20, k.Soft);
            Say(c, "많이 내줌", 600, 13, x, y + h - 44, 20, k.Soft);
            Say(c, "← 적게 넣음", 600, 13, x, y + h - 22, 20, k.Soft);
            Say(c, "많이 넣음 →", 600, 13, x + w, y + h - 22, 20, k.Soft, 2);
            foreach (var d in g.Dots) if (!d.Ours) c.Disc(X(d.X), Y(d.Y), 8f, Mix(k.Page, GVio, .55f));
            foreach (var d in g.Dots)
                if (d.Ours)
                {
                    c.Disc(X(d.X), Y(d.Y), 13f, GHot);
                    slots.Add(new Slot { Kind = "crest", Id = d.Team, X = X(d.X) - 12, Y = Y(d.Y) - 12, W = 24, H = 24 });
                }
        }

        private void GColumns(Canvas c, Ink k, GChart g, float x, float y, float w, float h)
        {
            int n = g.V.Length; if (n == 0) return;
            bool big = h > 300f, notes = g.Notes.Length > 0;   // v10: the big chart of chapter 5 (seasons) uses the same columns
            float max = 1f; foreach (var v in g.V) max = Math.Max(max, v); foreach (var v in g.V2) max = Math.Max(max, v);
            float vs = big ? 40f : 20f, gapTop = big ? 50f : 26f, lane = w / n, bh0 = h - 28 - gapTop - (notes ? 20 : 0), base0 = y + gapTop + bh0;
            int litInk = g.Kind == "months" ? GGold : GHot;
            for (int i = 0; i < n; i++)
            {
                float bw = lane * (big ? .86f : .82f), bx = x + i * lane + (lane - bw) / 2;
                if (i < g.V2.Length) { float b2 = bh0 * g.V2[i] / max; c.Box(bx, base0 - b2, bw, b2, k.Track, k.Track); }
                bool lit = i == g.Lit, faint = !lit && i < g.Faint.Length && g.Faint[i]; float bh = Math.Max(3f, bh0 * g.V[i] / max);
                int bar = lit ? litInk : faint ? Mix(k.Page, GBar, .38f) : GBar;
                c.Box(bx, base0 - bh, bw, bh, bar, bar);
                float topV = i < g.V2.Length ? Math.Max(bh, bh0 * g.V2[i] / max) : bh;
                string value = i < g.Texts.Length ? g.Texts[i] : g.V[i].ToString("0");
                Say(c, value, 800, vs, bx + bw / 2, base0 - topV - vs * 1.35f, vs * 1.3f, lit ? litInk : faint ? k.Soft : k.Text, 1, lane);
                if (i < g.Inside.Length && !string.IsNullOrEmpty(g.Inside[i]) && bh > 40) Say(c, g.Inside[i], 800, big ? 22f : 14f, bx + bw / 2, base0 - bh + 8, big ? 30f : 20f, lit ? GOnHot : k.Text, 1, bw);
                if (i < g.Labels.Length) Say(c, g.Labels[i], 700, big ? 16f : 13f, bx + bw / 2, base0 + 4, 22, k.Text, 1, lane);
                if (notes && i < g.Notes.Length) Say(c, g.Notes[i], 600, 13, bx + bw / 2, base0 + 24, 20, k.Soft, 1, lane);
            }
        }

        private void GRolling(Canvas c, Ink k, GChart g, float x, float y, float w, float h)
        {
            int n = g.V.Length; if (n < 2) return;
            float pw = w - 120, max = .5f, ph = h - 28;
            foreach (var v in g.V) max = Math.Max(max, v); foreach (var (at, _) in g.Guides) max = Math.Max(max, at);
            max *= 1.12f;
            float X(int i) => x + pw * i / (n - 1); float Y(float v) => y + 10 + ph - ph * v / max;
            for (float px = x; px < x + pw; px += 1f / c.S)
            {
                float at = (px - x) / pw * (n - 1); int i = Math.Min(n - 2, (int)at); float v = g.V[i] + (g.V[i + 1] - g.V[i]) * (at - i);
                float yy = Y(v); c.Box(px, yy, 1f / c.S, y + 10 + ph - yy, Mix(k.Page, GHot, .22f), Mix(k.Page, GHot, .10f));
            }
            foreach (var (at, label) in g.Guides)
            {
                for (float d = 0; d < pw; d += 9) HLine(c, x + d, Y(at), 4, Mix(k.Page, k.Soft, .5f));
                Say(c, label, 600, 13, x + pw + 8, Y(at) - 10, 20, k.Soft, 0, 112);
            }
            for (int i = 0; i + 1 < n; i++) c.Stroke(X(i), Y(g.V[i]), X(i + 1), Y(g.V[i + 1]), 3f, GHot);
            foreach (var (at, label, low) in g.Marks)
            {
                if (at < 0 || at >= n) continue;
                float mx = X(at), my = Y(g.V[at]);
                c.Disc(mx, my, 7, low ? k.Text : GGold); if (low) c.Disc(mx, my, 4, GBar);
                Say(c, label, 700, 14, mx, low ? my + 10 : my - 30, 22, k.Text, mx < x + 120 ? 0 : mx > x + pw - 120 ? 2 : 1);
            }
            Say(c, g.AxisLeft ?? "", 600, 13, x, y + h - 14, 20, k.Soft);
            Say(c, g.AxisRight ?? "", 600, 13, x + pw, y + h - 14, 20, k.Soft, 2);
        }

        private void GStrips(Canvas c, Ink k, GChart g, float x, float y, float w)
        {
            float lx = x + 130, lw = w - 130 - 70;
            for (int r = 0; r < g.Strips.Length; r++)
            {
                var (label, all, mine, right) = g.Strips[r];
                float ry = y + 8 + r * 44, cy = ry + 11;
                Say(c, label, 700, 14, x, ry, 22, k.Text, 0, 124);
                float lo = 1e9f, hi = -1e9f; foreach (var v in all) { lo = Math.Min(lo, v); hi = Math.Max(hi, v); }
                float X(float v) => lx + lw * (v - lo) / Math.Max(.001f, hi - lo);
                HLine(c, lx, cy, lw, k.Track);
                foreach (var v in all) c.Disc(X(v), cy, 4.5f, Mix(k.Page, k.Soft, .55f));
                c.Disc(X(mine), cy, 7.5f, GHot);
                Say(c, right, 800, 16, x + w, ry - 2, 26, GHot, 2, 66);
            }
        }

        private void GNumbers(Canvas c, Ink k, GChart g, float x, float y, float w)
        {
            int n = g.Numbers.Length; if (n == 0) return;
            float col = w / n;
            for (int i = 0; i < n; i++)
            {
                var (big, unit, note) = g.Numbers[i];
                float cx = x + i * col; int ink = i % 2 == 0 ? GHot : GGold;
                Say(c, big, 800, 62, cx, y - 4, 74, ink, 0, col - 20);
                float bw = Math.Min(col - 20, Measure(big, 800, 62));
                if (!string.IsNullOrEmpty(unit)) Say(c, unit, 700, 20, cx + bw + 6, y + 34, 30, k.Text, 0, col - bw - 30);
                Say(c, note ?? "", 600, 14, cx, y + 74, 22, k.Soft, 0, col - 20);
            }
        }

        private void GGrid(Canvas c, Ink k, GChart g, float x, float y, float w, float h, List<Slot> slots)
        {
            int n = g.Grid.Length; if (n == 0) return;
            float lead = 56, lane = (w - lead) / n, cell = Math.Min(48f, (h - 40) / 2);
            for (int i = 0; i < n; i++)
            {
                var (team, pos, home, away, hi, ai) = g.Grid[i];
                float cx = x + lead + i * lane;
                c.Disc(cx + lane / 2, y + 10, Math.Min(10f, lane * .3f), GDim); { float side = Math.Min(24f, lane * .7f); slots.Add(new Slot { Kind = "crest", Id = team, X = cx + (lane - side) / 2, Y = y + 10 - side / 2, W = side, H = side }); }   // the club's logo over its initial
                Say(c, team.Length > 0 ? team.Substring(0, 1) : "", 700, 11, cx + lane / 2, y, 20, k.Text, 1);
                Say(c, pos.ToString(), 600, 11, cx + lane / 2, y + 22, 16, k.Faint, 1);
                for (int r = 0; r < 2; r++)
                {
                    int ink = r == 0 ? hi : ai; string s = r == 0 ? home : away;
                    float cy = y + 40 + r * (cell + 4);
                    int bg = ink == 0 ? GHot : ink == 1 ? GPale : ink == 2 ? GLow : Mix(k.Page, k.Line, .45f);
                    c.Box(cx + 1, cy, lane - 2, cell, bg, bg);
                    if (!string.IsNullOrEmpty(s)) Say(c, s, 800, Math.Min(15f, lane * .36f), cx + lane / 2, cy, cell, ink == 1 ? GOnPale : ink == 0 ? GOnHot : k.Text, 1);
                }
            }
            Say(c, "홈", 700, 14, x, y + 40, cell, k.Text);
            Say(c, "원정", 700, 14, x, y + 44 + cell, cell, k.Text);
        }

        private void GBells(Canvas c, Ink k, GChart g, float x, float y, float w, float h)
        {
            int n = g.Bells.Length; if (n == 0) return;
            float lx = x + 150, lw = w - 170, row = (h - 30) / n, max = g.Max > 0 ? g.Max : 3f;
            float X(float v) => lx + lw * Clamp(v / max);
            for (int i = 0; i <= (int)max; i++) { VLine(c, X(i), y, h - 26, k.Line); Say(c, i + "점", 600, 12, X(i), y + h - 22, 18, k.Faint, 1); }
            for (int i = 0; i < n; i++)
            {
                var (label, note, a, b) = g.Bells[i];
                float cy = y + row * i + row / 2;
                Say(c, label, 700, 15, x, cy - 22, 22, k.Text, 0, 145);
                Say(c, note ?? "", 600, 13, x, cy, 20, k.Soft, 0, 145);
                if (b >= 0) c.Stroke(X(a), cy, X(b), cy, 4, Mix(k.Page, k.Soft, .4f));
                c.Disc(X(a), cy, 7.5f, GHot); float push = b >= 0 ? Math.Max(0f, 17f - Math.Abs(X(a) - X(b)) / 2f) * (a >= b ? 1f : -1f) : 0f;   // two close numbers move apart
                Say(c, a.ToString("0.00"), 700, 13, X(a) + push, cy - 30, 20, k.Text, 1);
                if (b >= 0) { c.Disc(X(b), cy, 7.5f, GVio); Say(c, b.ToString("0.00"), 700, 13, X(b) - push, cy - 30, 20, k.Text, 1); }
            }
        }

        private void GHeat(Canvas c, Ink k, GChart g, float x, float y, float w, float h)
        {
            var m = g.Heat; if (m == null) return;
            int rows = m.GetLength(0), cols = m.GetLength(1), max = 1;
            for (int r = 0; r < rows; r++) for (int q = 0; q < cols; q++) max = Math.Max(max, m[r, q]);
            float lead = 26, cw = (w - lead) / cols, ch = (h - 40) / rows;
            Say(c, "↓ 내준 골", 600, 12, x, y - 2, 18, k.Soft);
            Say(c, "넣은 골 →", 600, 12, x + w, y - 2, 18, k.Soft, 2);
            for (int r = 0; r < rows; r++)
            {
                Say(c, r + (r == rows - 1 ? "+" : ""), 700, 13, x + 6, y + 18 + r * ch, ch, k.Text);
                for (int q = 0; q < cols; q++)
                {
                    int v = m[r, q]; float cx = x + lead + q * cw, cy = y + 18 + r * ch;
                    int bg = v == 0 ? Mix(k.Page, k.Line, .35f) : Mix(GLow, q > r ? GHot : q == r ? GPale : GBar, .25f + .75f * v / max);
                    c.Box(cx + 1, cy + 1, cw - 2, ch - 2, bg, bg);
                    if (v > 0) Say(c, v.ToString(), 800, 15, cx + cw / 2, cy, ch, q == r && v * 2 > max ? GOnPale : q > r && v * 2 > max ? GOnHot : k.Text, 1);
                }
            }
            for (int q = 0; q < cols; q++) Say(c, q + (q == cols - 1 ? "+" : ""), 700, 13, x + lead + q * cw + cw / 2, y + 20 + rows * ch, 18, k.Text, 1);
        }
    }
}
