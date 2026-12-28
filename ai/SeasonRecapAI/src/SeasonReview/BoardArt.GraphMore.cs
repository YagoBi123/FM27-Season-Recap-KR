using System;
using System.Collections.Generic;

namespace SeasonReview
{
    // recap-draw-v10 (coordinator 12-23: chapters 3 to 7 in the app's layout too): the charts those chapters need. Rows of people,
    // clubs or money (hbars, stack, names, notes), a few big numbers with bars (meters), words (text), clubs on a 1..N lane (lanes),
    // faces grouped by year (groups), a dot chart with faces (xy), one value per player on a line (dotrow) and the face-off of two
    // clubs (versus). Same rules as BoardArt.Graph.cs: no box, a sentence for a title, only what FM has. System only.
    internal sealed partial class BoardArt
    {
        private const float GRow = 44f, GName = 62f, GLane = 64f, GFace = 88f;

        private static float GMoreHeight(GChart g, float w)
        {
            switch (g.Kind)
            {
                case "hbars": case "stack": return Math.Max(60f, g.Items.Length * GRow + (GGroupGaps(g) == 1 ? 14f : 0f));
                case "names": return Math.Max(60f, g.Items.Length * GName);
                case "notes":
                {
                    float h = 0f;
                    foreach (var it in g.Items) h += 26f + WrapGuess(it.Text, 15f, w, 3).Length * 22f + 12f;
                    return Math.Max(60f, h);
                }
                case "awards": return AwardsHigh;
                case "fun": return FunHigh(g.Fun);
                case "meters": return 96f;
                case "lanes": return Math.Max(60f, g.Items.Length * GLane + 26f);
                case "dotrow": return 150f;
                case "xy": return 300f;
                case "groups":
                {
                    float most = 0f; float col = (w - 16f * Math.Max(0, g.Groups.Length - 1)) / Math.Max(1, g.Groups.Length);
                    int per = Math.Max(1, (int)(col / 68f));
                    foreach (var gr in g.Groups) most = Math.Max(most, (float)Math.Ceiling(gr.Names.Length / (double)per));
                    return 52f + Math.Max(1f, most) * GFace;
                }
                case "text":
                {
                    float h = 0f; foreach (var q in g.Quotes) h += WrapGuess(q, 22f, w - 22f, 2).Length * 34f + 22f;
                    if (!string.IsNullOrEmpty(g.PaperHead))
                    {
                        h += WrapGuess(g.PaperHead, 20f, w, 2).Length * 30f + 30f;
                        foreach (var line in g.PaperBody) h += WrapGuess(line, 15f, w, 5).Length * 24f + 10f;
                    }
                    return Math.Max(60f, h);
                }
                default: return 180f;
            }
        }

        private static int GGroupGaps(GChart g) { int n = 0; for (int i = 1; i < g.Items.Length; i++) if (g.Items[i].Ink != g.Items[i - 1].Ink) n++; return n; }

        private int GInkOf(int ink, Ink k) => ink switch { 0 => GHot, 1 => GBar, 2 => GGold, 3 => GVio, 4 => Mix(k.Page, GHot, .45f), _ => GDim };

        // The big chart's own kinds; false when the kind is one of BoardArt.Graph.cs's.
        private bool GBigMore(Canvas c, Ink k, GChart g, float x, float y, float w, float h, List<Slot> slots)
        {
            switch (g.Kind)
            {
                case "versus": GVersus(c, k, g, x, y, w, h, slots); return true;
                case "xy": GXy(c, k, g, x, y, w, h, slots); return true;
                case "cols": GColumns(c, k, g, x, y, w, h); return true;
                case "groups": GGroups(c, k, g, x, y, w, slots); return true;
                case "hbars": case "stack": GBars(c, k, g, x, y, w, h, slots, Math.Min(90f, h / Math.Max(1, g.Items.Length))); return true;
                default: return false;
            }
        }

        private void GSmallMore(Canvas c, Ink k, GChart g, float x, float y, float w, float h, List<Slot> slots)
        {
            switch (g.Kind)
            {
                case "hbars": case "stack": GBars(c, k, g, x, y, w, h, slots, GRow); break;
                case "names": GNames(c, k, g, x, y, w, slots); break;
                case "notes": GNotes(c, k, g, x, y, w); break;
                case "fun": PageFun(c, k, g.Fun, x, y, w, GraphLook, slots); break;
                case "awards": PageAwards(c, k, g.Awards, x, y, w, GraphLook, slots); break;
                case "meters": GMeters(c, k, g, x, y, w); break;
                case "lanes": GLanes(c, k, g, x, y, w, slots); break;
                case "dotrow": GDotRow(c, k, g, x, y, w, h, slots); break;
                case "xy": GXy(c, k, g, x, y, w, h, slots); break;
                case "groups": GGroups(c, k, g, x, y, w, slots); break;
                case "text": GText(c, k, g, x, y, w); break;
                case "cols": GColumns(c, k, g, x, y, w, h); break;
            }
        }

        // a round picture: the face or crest slot over a disc with the initial (the disc stays when FM has no picture)
        private void GBadge(Canvas c, Ink k, float cx, float cy, float r, string face, string crest, string name, int ring, List<Slot> slots)
        {
            if (ring >= 0) c.Disc(cx, cy, r + 2.5f, ring);
            c.Disc(cx, cy, r, GDim);
            string initial = !string.IsNullOrEmpty(name) ? name.Trim().Substring(0, 1).ToUpperInvariant() : "";
            Say(c, initial, 700, r * .9f, cx, cy - r, 2 * r, k.Text, 1);
            if (!string.IsNullOrEmpty(face)) slots.Add(new Slot { Kind = "face", Id = face, X = cx - r, Y = cy - r, W = 2 * r, H = 2 * r });
            else if (!string.IsNullOrEmpty(crest)) slots.Add(new Slot { Kind = "crest", Id = crest, X = cx - r, Y = cy - r, W = 2 * r, H = 2 * r });
        }

        // rows: picture + name (+ a small line) on the left, one bar (hbars) or two bars end to end (stack), the number at the end
        private void GBars(Canvas c, Ink k, GChart g, float x, float y, float w, float h, List<Slot> slots, float row)
        {
            int n = g.Items.Length; if (n == 0) return;
            bool pics = false; float max = 0f;
            foreach (var it in g.Items) { pics |= it.Face != null || it.Crest != null; max = Math.Max(max, g.Kind == "stack" ? it.A + it.B : it.A); }
            if (max <= 0f) max = 1f;
            bool split = GGroupGaps(g) == 1;
            float lw = Math.Min(260f, w * .34f), bx = x + lw + 10, bw = w - lw - 10 - 84, ry = y, size = Math.Min(17f, row * .42f);
            for (int i = 0; i < n; i++)
            {
                var it = g.Items[i];
                if (i > 0 && it.Ink != g.Items[i - 1].Ink && g.Kind == "hbars" && split) ry += 14f;   // two groups (in / out) get a gap
                float cy = ry + row / 2, tx = x;
                if (pics) { float r = Math.Min(17f, row * .4f); GBadge(c, k, x + r + 2, cy, r, it.Face, it.Crest, it.Label, it.Ink == 0 ? GHot : -1, slots); tx = x + 2 * r + 12; }
                bool two = !string.IsNullOrEmpty(it.Note);
                Say(c, it.Label ?? "", 700, size, tx, two ? cy - size * 1.25f : cy - size * .75f, size * 1.4f, k.Text, 0, bx - tx - 8);
                if (two) Say(c, it.Note, 600, size * .78f, tx, cy, size * 1.2f, k.Soft, 0, bx - tx - 8);
                float bh = Math.Min(row * .55f, 30f), top = cy - bh / 2;
                if (g.Kind == "stack")
                {
                    float a = bw * it.A / max, b = bw * it.B / max;
                    if (a > 0) { c.Box(bx, top, a, bh, GHot, GHot); if (a > 22) Say(c, it.A.ToString("0"), 800, 13, bx + 6, top, bh, GOnHot); }
                    if (b > 0) { c.Box(bx + a, top, b, bh, GGold, GGold); if (b > 22) Say(c, it.B.ToString("0"), 800, 13, bx + a + 6, top, bh, GOnPale); }
                    Say(c, it.Text ?? (it.A + it.B).ToString("0"), 800, size + 2, bx + a + b + 8, cy - (size + 2) * .75f, (size + 2) * 1.4f, k.Text, 0, 80);
                }
                else
                {
                    float a = Math.Max(3f, bw * it.A / max); int ink = GInkOf(it.Ink, k);
                    c.Box(bx, top, a, bh, ink, ink);
                    Say(c, it.Text ?? "", 800, size + 1, bx + a + 8, cy - (size + 1) * .75f, (size + 1) * 1.4f, k.Text, 0, 140);
                }
                ry += row;
            }
        }

        // rows of people: picture, a small line above the name, a value on the right, a hairline between
        private void GNames(Canvas c, Ink k, GChart g, float x, float y, float w, List<Slot> slots)
        {
            for (int i = 0; i < g.Items.Length; i++)
            {
                var it = g.Items[i]; float ry = y + i * GName, cy = ry + GName / 2;
                GBadge(c, k, x + 22, cy, 20, it.Face, it.Crest, it.Label, -1, slots);
                Say(c, it.Note ?? "", 600, 13, x + 54, cy - 21, 20, k.Soft, 0, w * .6f);
                Say(c, it.Label ?? "", 800, 17, x + 54, cy - 2, 24, k.Text, 0, w * .62f);
                Say(c, it.Text ?? "", 600, 15, x + w, cy - 12, 24, k.Text, 2, w * .36f);
                if (i + 1 < g.Items.Length) HLine(c, x, ry + GName, w, k.Line);
            }
        }

        // labelled sentences (fans and board), wrapped
        private void GNotes(Canvas c, Ink k, GChart g, float x, float y, float w)
        {
            float ry = y;
            foreach (var it in g.Items)
            {
                Say(c, it.Label ?? "", 800, 15, x, ry, 24, it.Ink == 0 ? GHot : k.Text, 0, w);
                ry += 26f;
                foreach (var line in WrapGuess(it.Text, 15f, w, 3)) { Say(c, line, 600, 15, x, ry, 22, k.Soft, 0, w); ry += 22f; }
                ry += 12f;
            }
        }

        // a few big numbers, each with its own bar (the app's 주급 예산 row)
        private void GMeters(Canvas c, Ink k, GChart g, float x, float y, float w)
        {
            int n = g.Items.Length; if (n == 0) return;
            float gap = 40f, col = (w - gap * (n - 1)) / n;
            for (int i = 0; i < n; i++)
            {
                var it = g.Items[i]; float cx = x + i * (col + gap); int ink = GInkOf(it.Ink, k);
                Say(c, it.Label ?? "", 700, 16, cx, y + 12, 24, k.Text, 0, col * .55f);
                Say(c, it.Text ?? "", 800, 28, cx + col, y, 38, k.Text, 2, col * .45f);
                Plate(c, cx, y + 44, col, 12, 2, k.Track);
                if (it.A > 0f) Plate(c, cx, y + 44, Math.Max(6f, col * Clamp(it.A)), 12, 2, ink);
                Say(c, it.Note ?? "", 600, 14, cx, y + 64, 22, k.Soft, 0, col);
            }
        }

        // clubs on a lane from 1st to last: where each next opponent stands today
        private void GLanes(Canvas c, Ink k, GChart g, float x, float y, float w, List<Slot> slots)
        {
            int teams = Math.Max(2, g.Teams);
            float lx = x + Math.Min(230f, w * .3f), rw = Math.Min(170f, w * .22f), lw = w - (lx - x) - rw - 20;
            float X(float pos) => lx + lw * (pos - 1) / (teams - 1);
            for (int i = 0; i < g.Items.Length; i++)
            {
                var it = g.Items[i]; float cy = y + i * GLane + GLane / 2;
                GBadge(c, k, x + 16, cy, 15, null, it.Crest, it.Label, -1, slots);
                Say(c, it.Label ?? "", 800, 17, x + 40, cy - 24, 24, k.Text, 0, lx - x - 50);
                Say(c, it.Note ?? "", 600, 13, x + 40, cy, 20, k.Soft, 0, lx - x - 50);
                HLine(c, lx, cy, lw, k.Line, 1.5f);
                if (g.Up > 0) c.Box(lx, cy - 1.5f, X(g.Up) - lx, 3, Mix(k.Page, GZone, .8f), Mix(k.Page, GZone, .8f));
                if (it.A >= 1f)
                {
                    float dx = X(it.A); int ink = it.Ink == 0 ? GHot : GInkOf(it.Ink, k);
                    c.Disc(dx, cy, 16, ink);
                    Say(c, it.A.ToString("0"), 800, 15, dx, cy - 16, 32, it.Ink == 0 ? GOnHot : k.Text, 1);
                }
                Say(c, it.Text ?? "", 700, 15, x + w, cy - 12, 24, k.Text, 2, rw);
            }
            float by = y + g.Items.Length * GLane + 2;
            Say(c, "1위", 600, 13, X(1), by, 20, k.Soft, 1);
            Say(c, teams + "위", 600, 13, X(teams), by, 20, k.Soft, 1);
        }

        // one value per player on a line; the best gets the face and the name
        private void GDotRow(Canvas c, Ink k, GChart g, float x, float y, float w, float h, List<Slot> slots)
        {
            int n = g.Items.Length; if (n == 0) return;
            float lo = 1e9f, hi = -1e9f; int best = 0;
            for (int i = 0; i < n; i++) { lo = Math.Min(lo, g.Items[i].A); hi = Math.Max(hi, g.Items[i].A); if (g.Items[i].A > g.Items[best].A) best = i; }
            float px = x + 14, pw = w - 60, cy = y + 76;
            float X(float v) => px + pw * (v - lo) / Math.Max(.01f, hi - lo);
            HLine(c, px, cy, pw, k.Line);
            var used = new List<(float X, int Level)>();
            for (int i = 0; i < n; i++)
            {
                if (i == best) continue;
                float dx = X(g.Items[i].A); int level = 0;
                foreach (var u in used) if (Math.Abs(u.X - dx) < 15f && u.Level >= level) level = u.Level + 1;
                used.Add((dx, level));
                float dy = cy + (level % 2 == 0 ? 1 : -1) * ((level + 1) / 2) * 15f;
                c.Disc(dx, dy, 7.5f, GBar);
            }
            var top = g.Items[best];
            GBadge(c, k, X(top.A), cy, 22, top.Face, null, top.Label, GHot, slots);
            Say(c, top.Text ?? top.Label ?? "", 800, 15, x + w, y + 14, 22, k.Text, 2, w * .7f);
            Say(c, g.XLow ?? lo.ToString("0.00"), 600, 13, px, cy + 34, 20, k.Soft);
            Say(c, g.XHigh ?? hi.ToString("0.00"), 600, 13, px + pw, cy + 34, 20, k.Soft, 2);
        }

        // a dot chart with faces: wage and rating, age and minutes
        private void GXy(Canvas c, Ink k, GChart g, float x, float y, float w, float h, List<Slot> slots)
        {
            int n = g.Items.Length; if (n == 0) return;
            float x0 = 1e9f, x1 = -1e9f, y0 = 1e9f, y1 = -1e9f;
            foreach (var it in g.Items) { x0 = Math.Min(x0, it.A); x1 = Math.Max(x1, it.A); y0 = Math.Min(y0, it.B); y1 = Math.Max(y1, it.B); }
            if (g.Band is { } band) { x0 = Math.Min(x0, band.From); x1 = Math.Max(x1, band.To); }
            float padX = (x1 - x0) * .04f + .01f, padY = (y1 - y0) * .08f + .01f; x0 -= padX; x1 += padX; y0 -= padY; y1 += padY;
            float px = x + 56, pw = w - 76, py = y + 26, ph = h - 70;
            float X(float v) => px + pw * (v - x0) / (x1 - x0);
            float Y(float v) => py + ph - ph * (v - y0) / (y1 - y0);
            if (g.Band is { } b)
            {
                int fill = Mix(k.Page, GGold, .10f);
                c.Box(X(b.From), py, X(b.To) - X(b.From), ph, fill, fill);
                Say(c, b.Label ?? "", 600, 13, (X(b.From) + X(b.To)) / 2, y + 3, 20, GGold, 1);   // above the plot: faces near zero minutes hid it at the foot (PC 12-27)
            }
            for (int i = 0; i <= 2; i++)
            {
                float v = (y0 + padY) + (y1 - y0 - 2 * padY) * i / 2f, gy = Y(v);
                HLine(c, px, gy, pw, k.Line);
                Say(c, i == 0 ? g.YLow ?? "" : i == 2 ? g.YHigh ?? "" : "", 600, 13, px - 8, gy - 10, 20, k.Soft, 2, 52);
            }
            Say(c, g.YLabel ?? "", 600, 13, x, y, 20, k.Soft, 0, w * .5f);
            Say(c, g.XLow ?? "", 600, 13, px, py + ph + 8, 20, k.Soft);
            Say(c, g.XHigh ?? "", 600, 13, px + pw, py + ph + 8, 20, k.Soft, 2);
            Say(c, g.XLabel ?? "", 600, 13, px + pw, py + ph + 28, 20, k.Soft, 2, w * .6f);
            if (g.Trend && n >= 3)
            {
                double sx = 0, sy = 0, sxx = 0, sxy = 0;
                foreach (var it in g.Items) { sx += it.A; sy += it.B; sxx += it.A * it.A; sxy += it.A * it.B; }
                double den = n * sxx - sx * sx;
                if (Math.Abs(den) > 1e-9)
                {
                    double slope = (n * sxy - sx * sy) / den, cut = (sy - slope * sx) / n;
                    float a0 = x0 + padX, a1 = x1 - padX;
                    float yy0 = (float)(cut + slope * a0), yy1 = (float)(cut + slope * a1);
                    int steps = 40;
                    for (int s = 0; s < steps; s += 2)
                    {
                        float t0 = s / (float)steps, t1 = (s + 1) / (float)steps;
                        c.Stroke(X(a0 + (a1 - a0) * t0), Y(yy0 + (yy1 - yy0) * t0), X(a0 + (a1 - a0) * t1), Y(yy0 + (yy1 - yy0) * t1), 1.6f, Mix(k.Page, k.Soft, .7f));
                    }
                }
            }
            bool faces = h > 250f;
            float r = faces ? 15f : 7f;
            foreach (var it in g.Items)
            {
                float dx = X(it.A), dy = Y(it.B); int ring = it.Ink == 0 ? GHot : it.Ink == 2 ? GGold : -1;
                if (faces && it.Face != null) GBadge(c, k, dx, dy, it.Ink == 0 ? 20f : r, it.Face, null, it.Label, ring, slots);
                else { if (ring >= 0) c.Disc(dx, dy, r + 2.5f, ring); c.Disc(dx, dy, r, it.Face != null ? GBar : GDim); }
            }
            // names after the dots, so no dot covers a name; a name that would sit on another one moves to the other side or stays out
            var taken = new List<(float X0, float Y0, float X1, float Y1)>();
            foreach (var it in g.Items)
            {
                if (string.IsNullOrEmpty(it.Text)) continue;
                float dx = X(it.A), dy = Y(it.B), rr = faces && it.Face != null ? (it.Ink == 0 ? 20f : r) : r, tw = Math.Min(150f, Measure(it.Text, 700, 14));
                foreach (bool left in new[] { dx > px + pw - 120, dx <= px + pw - 120 })
                {
                    float lx0 = left ? dx - rr - 6 - tw : dx + rr + 6, box0 = lx0 - 2, box1 = lx0 + tw + 2;
                    bool clash = lx0 < x || lx0 + tw > x + w;
                    foreach (var t in taken) if (box0 < t.X1 && box1 > t.X0 && dy - 10 < t.Y1 && dy + 10 > t.Y0) { clash = true; break; }
                    foreach (var o in g.Items)
                    {
                        if (o == it) continue;
                        float ox = X(o.A), oy = Y(o.B);
                        if (ox > box0 - 8 && ox < box1 + 8 && Math.Abs(oy - dy) < 18) { clash = true; break; }
                    }
                    if (clash) continue;
                    Say(c, it.Text, 700, 14, lx0, dy - 11, 22, k.Text, 0, 150);
                    taken.Add((box0, dy - 11, box1, dy + 11));
                    break;
                }
            }
        }

        /// <summary>The surname as it is read: van Dijk, Mac Allister, St. Juste. For show only, never for matching.</summary>
        internal static string Surname(string name)
        {
            var w = (name ?? "").Trim().Split(' '); int i = w.Length - 1;
            while (i > 1 && Array.IndexOf(Particles, w[i - 1].ToLowerInvariant()) >= 0) i--;
            return string.Join(" ", w, i, w.Length - i);
        }
        private static readonly string[] Particles = { "van", "von", "de", "der", "den", "del", "della", "di", "da", "do", "dos", "das", "du", "la", "le", "el", "al", "ter", "ten", "bin", "ben", "abu", "san", "mac", "mc", "st", "st." };

        // faces grouped by year (contracts): a head with a count, a line, then faces with names
        private void GGroups(Canvas c, Ink k, GChart g, float x, float y, float w, List<Slot> slots)
        {
            int n = g.Groups.Length; if (n == 0) return;
            float gap = 16f, col = (w - gap * (n - 1)) / n; int per = Math.Max(1, (int)(col / 68f));
            for (int i = 0; i < n; i++)
            {
                var (head, count, names, lit) = g.Groups[i]; float cx = x + i * (col + gap);
                Say(c, head, 800, 22, cx, y, 32, k.Text, 0, col * .7f);
                Say(c, count, 800, 16, cx + col, y + 6, 24, lit ? GHot : k.Soft, 2, col * .3f);
                c.Box(cx, y + 38, col, lit ? 3 : 1.5f, lit ? GHot : k.Line, lit ? GHot : k.Line);
                float cell = col / per;
                for (int j = 0; j < names.Length; j++)
                {
                    float fx = cx + (j % per) * cell + cell / 2, fy = y + 52 + (j / per) * GFace + 28;
                    GBadge(c, k, fx, fy, 26, names[j], null, names[j], lit ? GHot : GBar, slots);
                    string last = Surname(names[j]);
                    int cut = Measure(last, 600, 12) > cell - 4 ? last.LastIndexOfAny(new[] { '-', ' ' }) : -1;   // Oxlade- / Chamberlain
                    if (cut > 0) { Say(c, last.Substring(0, cut + 1).Trim(), 600, 11, fx, fy + 28, 14, k.Text, 1, cell - 2); Say(c, last.Substring(cut + 1), 600, 11, fx, fy + 40, 14, k.Text, 1, cell - 2); }
                    else Say(c, last, 600, 12, fx, fy + 30, 18, k.Text, 1, cell - 2);
                }
            }
        }

        // what fans said (big quotes with a bar) and a newspaper column
        private void GText(Canvas c, Ink k, GChart g, float x, float y, float w)
        {
            float ry = y;
            foreach (var q in g.Quotes)
            {
                var lines = WrapGuess(q, 22f, w - 22f, 2);
                c.Box(x, ry + 4, 5, lines.Length * 34f - 4, GHot, GHot);
                foreach (var line in lines) { Say(c, line, 800, 22, x + 22, ry, 34, k.Text, 0, w - 22); ry += 34f; }
                ry += 22f;
            }
            if (string.IsNullOrEmpty(g.PaperHead)) return;
            foreach (var line in WrapGuess(g.PaperHead, 20f, w, 2)) { Say(c, line, 800, 20, x, ry, 30, k.Text, 0, w); ry += 30f; }
            Say(c, g.PaperBy ?? "", 600, 13, x, ry + 2, 20, k.Soft, 0, w); ry += 30f;
            foreach (var para in g.PaperBody)
            {
                foreach (var line in WrapGuess(para, 15f, w, 5)) { Say(c, line, 600, 15, x, ry, 24, k.Soft, 0, w); ry += 24f; }
                ry += 10f;
            }
        }

        // two clubs face to face: our bars grow left from the middle, theirs right; the better side is bright
        private void GVersus(Canvas c, Ink k, GChart g, float x, float y, float w, float h, List<Slot> slots)
        {
            int n = g.Pairs.Length; if (n == 0) return;
            float mid = x + w / 2, label = 170f, side = w / 2 - label / 2 - 90, row = Math.Min(96f, (h - 70) / n);
            if (g.Items.Length >= 2)
            {
                var a = g.Items[0]; var b = g.Items[1];
                Say(c, a.Label ?? "", 800, 20, mid - label / 2 - 50, y + 4, 34, k.Text, 2, side);
                GBadge(c, k, mid - label / 2 - 22, y + 21, 20, null, a.Crest, a.Label, -1, slots);
                GBadge(c, k, mid + label / 2 + 22, y + 21, 20, null, b.Crest, b.Label, -1, slots);
                Say(c, b.Label ?? "", 800, 20, mid + label / 2 + 50, y + 4, 34, k.Text, 0, side);
            }
            for (int i = 0; i < n; i++)
            {
                var (name, av, af, bv, bf, better) = g.Pairs[i];
                float cy = y + 70 + i * row + row / 2, bh = Math.Min(48f, row * .52f);
                int ours = better == 1 ? Mix(k.Page, GHot, .38f) : GHot, theirs = better == 1 ? GVio : GDim;
                float al = Math.Max(4f, side * Clamp(af)), bl = Math.Max(4f, side * Clamp(bf));
                c.Box(mid - label / 2 - al, cy - bh / 2, al, bh, ours, ours);
                c.Box(mid + label / 2, cy - bh / 2, bl, bh, theirs, theirs);
                Say(c, name, 700, 16, mid, cy - 12, 24, k.Text, 1, label - 8);
                Say(c, av ?? "", 800, 26, mid - label / 2 - al - 10, cy - 19, 38, k.Text, 2, 120);
                Say(c, bv ?? "", 800, 26, mid + label / 2 + bl + 10, cy - 19, 38, k.Text, 0, 120);
            }
        }
    }
}
