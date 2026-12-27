using System;
using System.Collections.Generic;

namespace SeasonReview
{
    // mid-cast-v1 (jacob 12-27 "다 조합을 잘 만들어바"): 중간 결산 and 겨울 이적시장 as one screen each: the broadcast bar on top, the
    // eleven standing on a pitch in the middle, big numbers at the sides, the games along the bottom. System only (a worker
    // and a console); what the page says comes from ReportPanel.A3MidArt.cs.
    internal sealed partial class BoardArt
    {
        // Tone: 0 plain, 1 sky (ours), 2 good, 3 bad, 4 gold, 5 soft
        internal sealed class MidPage
        {
            internal int Kind;   // 0 first half, 1 second half, 2 winter window
            internal string Title, Right;
            // the pitch (0 and 2)
            internal MidSpot[] Spots = Array.Empty<MidSpot>();
            // first half
            internal string PlaceHead, Place, PlaceNote; internal MidMan Mvp; internal string MvpHead;
            internal (string Value, string Label, string Other, int Tone)[] Rows = Array.Empty<(string, string, string, int)>();
            internal int[] Goals = Array.Empty<int>(), Way = Array.Empty<int>();
            internal (int At, int Count, string Text, bool Best)[] Months = Array.Empty<(int, int, string, bool)>();
            internal string NeedHead, Need, NeedNote; internal int[] Tiers = Array.Empty<int>();
            // second half
            internal int[] Points = Array.Empty<int>(); internal int Left; internal string Now;
            internal (int Total, string Head, string Note, int Tone)[] Paces = Array.Empty<(int, string, string, int)>();
            internal (int Rank, int Tier, bool Again)[] Cells = Array.Empty<(int, int, bool)>(); internal string CellNote, Foot;
            internal string AgainHead, AgainSide; internal (string Team, string Score, string When)[] Again = Array.Empty<(string, string, string)>();
            internal MidMan[] People = Array.Empty<MidMan>();
            // winter
            internal MidTask[] Tasks = Array.Empty<MidTask>(); internal int Pick; internal string TaskHead;
            internal string RoadHead; internal MidRoad[] Roads = Array.Empty<MidRoad>();
            internal (string Label, string Value, string Note, int Tone)[] Money = Array.Empty<(string, string, string, int)>();
            internal MidCore Core;   // mid-look-v1: what the picked look shows in the middle; null = the pitch
            internal string GamesHead; internal (string When, int Rank, string Team, int Tier)[] Games = Array.Empty<(string, int, string, int)>();
        }
        internal sealed class MidMan { internal string Name, Face, Letter, Big, Note; internal int Tone; }
        internal sealed class MidSpot { internal string Name, Face, Letter, Value; internal float X, Y; internal int Tone; internal bool Dim; }
        internal sealed class MidTask { internal string Tag, Title, Note, Face, Letter; internal int Tone; }
        internal sealed class MidRoad { internal string Name, Note, Big, Side, Face, Letter; internal int Tone; }

        private const float MTop = 91f, MMain = 542f, MLow = MTop + MMain + 16f, MFoot = 248f, MLeft = 400f, MRight = 418f;
        private const int MidInk = 0x0b1733;   // the letters on a man's white card
        internal const float MidHeight = MLow + MFoot + CM;

        private void DrawMid(Canvas c, GPage p, List<Slot> slots)
        {
            MidColours(p.Look); var d = p.Mid; float w = p.Width, x = CM, r = w - CM;
            c.Fill(MidGround);
            GradPlate(c, x, CM, r - x, 66f, 12f, MidBarA, MidBarB, true);
            slots.Add(new Slot { Kind = "crest", Id = p.Club, X = x + 26f, Y = CM + 11f, W = 44f, H = 44f });
            float rw = Math.Min(w * .4f, Measure(d.Right ?? "", 700, 21));
            Say(c, d.Title ?? "", 800, 30, x + 88f, CM, 66f, MidBarText, 0, r - x - rw - 150f);
            Say(c, d.Right ?? "", 700, 21, r - 30f, CM, 66f, MidBarText, 2, w * .4f);
            if (d.Kind == 0) MidFirst(c, d, x, r, slots); else if (d.Kind == 1) MidSecond(c, d, x, r, slots); else MidWinter(c, d, x, r, slots);
        }

        // ---------- 전반기 ----------
        private void MidFirst(Canvas c, MidPage d, float x, float r, List<Slot> slots)
        {
            GradPlate(c, x, MTop, MLeft, 330f, 14f, MidPlaceA, MidPlaceB, false);
            Say(c, d.PlaceHead ?? "", 700, 21, x + 32f, MTop + 24f, 30f, MidPlaceText, 0, MLeft - 60f);
            string digits = (d.Place ?? "").TrimEnd('위'); float size = digits.Length > 1 ? 170f : 200f;
            float dw = Measure(digits, 800, size);
            Say(c, digits, 800, size, x + 26f, MTop + 56f, 206f, MidPlaceText);
            if (digits.Length > 0) Say(c, "위", 800, 76, x + 34f + dw, MTop + 146f, 100f, MidPlaceText);
            Say(c, d.PlaceNote ?? "", 600, 20, x + 32f, MTop + 278f, 30f, MidPlaceText, 0, MLeft - 60f);
            float my = MTop + 346f;
            Plate(c, x, my, MLeft, 196f, 14f, MidPlate);
            if (d.Mvp is { } m)
            {
                MidFace(c, m.Face, m.Letter, x + 32f, my + 24f, 84f, slots);
                Say(c, d.MvpHead ?? "", 600, 20, x + MLeft - 32f, my + 20f, 28f, MidSoft, 2);
                Say(c, m.Big ?? "", 800, 58, x + MLeft - 32f, my + 44f, 72f, MidTone(4), 2);
                float nw = Math.Min(180f, Measure(m.Note ?? "", 700, 20));
                Say(c, m.Name ?? "", 800, 29, x + 32f, my + 128f, 44f, MidText, 0, MLeft - 80f - nw);
                Say(c, m.Note ?? "", 700, 20, x + MLeft - 32f, my + 134f, 32f, MidText, 2, 180f);
            }
            MidCentre(c, d, x + MLeft + 16f, MTop, r - MRight - 16f - (x + MLeft + 16f), slots);

            float tx = r - MRight; int n = Math.Max(1, d.Rows.Length); float rh = (MMain - 56f) / n;
            Plate(c, tx, MTop, MRight, MMain, 14f, MidPlate);
            Say(c, "지금", 700, 19, tx + 28f, MTop, 56f, MidText); Say(c, "견줄 숫자", 700, 19, r - 28f, MTop, 56f, MidSoft, 2);
            for (int i = 0; i < d.Rows.Length; i++)
            {
                var (value, label, other, tone) = d.Rows[i]; float y = MTop + 56f + rh * i;
                HLine(c, tx + 28f, y, MRight - 56f, MidLine);
                Say(c, value, 800, Math.Min(39f, 39f * 116f / Math.Max(1f, Measure(value, 800, 39))), tx + 28f, y, rh, MidTone(tone));
                Say(c, label, 700, 20, tx + 154f, y, rh, MidText, 0, 116f); Say(c, other, 600, 20, r - 28f, y, rh, MidSoft, 2, 122f);
            }
            float needX = tx, gx = r - x - MRight - 16f;
            Plate(c, x, MLow, gx, MFoot, 14f, MidPlate);
            MidRun(c, d, x, gx);
            Plate(c, needX, MLow, MRight, MFoot, 14f, MidNeed);
            Say(c, d.NeedHead ?? "", 700, 21, needX + 28f, MLow + 22f, 30f, MidNeedText, 0, MRight - 56f);
            Say(c, d.Need ?? "", 800, 78, needX + 25f, MLow + 52f, 96f, MidNeedText);
            Say(c, d.NeedNote ?? "", 600, 19, needX + 28f, MLow + 152f, 28f, MidNeedSoft, 0, MRight - 56f);
            float cell = (MRight - 56f + 4f) / Math.Max(1, d.Tiers.Length);
            for (int i = 0; i < d.Tiers.Length; i++) Plate(c, needX + 28f + i * cell, MLow + 194f, Math.Max(2f, cell - 4f), 28f, Math.Min(5f, cell * .25f), MidTier(d.Tiers[i]));
        }

        // Every league game: the bar is its goal difference, the line our place after it.
        private void MidRun(Canvas c, MidPage d, float x, float w)
        {
            Say(c, d.Goals.Length + "경기", 800, 29, x + 32f, MLow + 22f, 40f, MidText);
            Say(c, "막대는 골 차", 600, 19, x + 32f, MLow + 68f, 28f, MidSoft); if (d.Way.Length > 2) Say(c, "선은 순위", 600, 19, x + 32f, MLow + 96f, 28f, MidSoft);
            int n = d.Goals.Length; if (n == 0) return;
            float left = x + 200f, step = (w - 236f) / n, zero = MLow + 152f; float X(int i) => left + step * i + step / 2f; int most = 1;
            foreach (var g in d.Goals) most = Math.Max(most, Math.Abs(g));
            float unit = Math.Min(18f, 54f / most), bw = Math.Min(30f, step * .64f);
            for (int i = 0; i < n; i++)
            {
                int g = d.Goals[i];
                if (g == 0) Plate(c, X(i) - bw / 2f, zero - 4f, bw, 8f, 4f, Mix(MidPlate, MidSoft, .8f));
                else Plate(c, X(i) - bw / 2f, g > 0 ? zero - g * unit : zero, bw, Math.Abs(g) * unit, 4f, g > 0 ? MidUp : MidDown);
            }
            foreach (var (at, count, text, best) in d.Months) if (count * step > 44f) Say(c, text, 700, 18, X(at) + (count - 1) * step / 2f, MLow + MFoot - 34f, 26f, best ? MidText : MidSoft, 1, count * step + 20f);
            if (d.Way.Length < 3) return;
            int lo = int.MaxValue, hi = 0; foreach (var v in d.Way) { lo = Math.Min(lo, v); hi = Math.Max(hi, v); }
            float top = MLow + 46f, tall = Math.Min(58f, (hi - lo) * 7f); float W(float i) => left + step / 2f + (step * (n - 1)) * i / (d.Way.Length - 1);
            var ys = new float[d.Way.Length]; for (int i = 0; i < ys.Length; i++) ys[i] = top + (hi == lo ? 0f : tall * (d.Way[i] - lo) / (hi - lo));
            MidCurve(c, W, ys, 5f, MidTone(1));
            int e = ys.Length - 1; c.Disc(W(e), ys[e], 8.5f, MidText);
            Say(c, d.Way[e] + "위", 800, 20, Math.Min(W(e), x + w - 34f), ys[e] - 40f, 28f, MidText, 1);
            Say(c, d.Way[0] + "위", 700, 19, left - 8f, ys[0] - 14f, 28f, MidText, 2);
        }

        private static void MidCurve(Canvas c, Func<float, float> at, float[] ys, float thick, int ink)
        {
            int n = ys.Length; var m = new float[n];
            for (int i = 1; i + 1 < n; i++) { float a = ys[i] - ys[i - 1], b = ys[i + 1] - ys[i]; m[i] = a * b <= 0f ? 0f : 2f * a * b / (a + b); }
            float px = at(0), py = ys[0];
            for (int i = 0; i + 1 < n; i++) for (int s = 1; s <= 8; s++)
            {
                float u = s / 8f, u2 = u * u, u3 = u2 * u;
                float qx = at(i + u), qy = (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * m[i] + (3 * u2 - 2 * u3) * ys[i + 1] + (u3 - u2) * m[i + 1];
                c.Stroke(px, py, qx, qy, thick, ink); px = qx; py = qy;
            }
        }

        // ---------- the pitch ----------
        private static void Trapeze(Canvas c, float x0, float x1, float y0, float x2, float x3, float y1, int a, int b, float alpha = 1f)
        {
            float t = y0 * c.S, e = y1 * c.S;   // from (x0..x1) at y0 down to (x2..x3) at y1
            for (int j = Math.Max(0, (int)t); j < Math.Min(c.H, e); j++)
            {
                float u = Clamp((j + .5f - t) / Math.Max(.01f, e - t)), l = (x0 + (x2 - x0) * u) * c.S, r = (x1 + (x3 - x1) * u) * c.S, cy = Math.Min(e, j + 1) - Math.Max(t, j);
                int ink = Mix(a, b, u);
                for (int i = Math.Max(0, (int)l); i < Math.Min(c.W, r); i++) c.Blend(i, j, ink, alpha * cy * (Math.Min(r, i + 1) - Math.Max(l, i)));
            }
        }

        private static void Pool(Canvas c, float x, float y, float rx, float ry, int ink, float alpha)
        {
            for (int j = Math.Max(0, (int)((y - ry) * c.S)); j < Math.Min(c.H, (y + ry) * c.S); j++)
                for (int i = Math.Max(0, (int)((x - rx) * c.S)); i < Math.Min(c.W, (x + rx) * c.S); i++)
                {
                    float dx = ((i + .5f) / c.S - x) / rx, dy = ((j + .5f) / c.S - y) / ry, far = (float)Math.Sqrt(dx * dx + dy * dy), a = Clamp((1f - far) * ry * c.S + .5f);
                    if (a > 0f) c.Blend(i, j, ink, a * alpha);
                }
        }

        private void MidPitch(Canvas c, MidPage d, float x, float y, float w, List<Slot> slots)
        {
            GradPlate(c, x, y, w, MMain, 14f, MidFieldA, MidFieldB, false);
            float cx = x + w / 2f, near = y + MMain - 28f, wide = Math.Min(980f, w - 42f), tall = 416f;
            (float X, float Y, float S) At(float px, float t) { float s = 1f / (1f + .85f * t), k = (1f - s) / (1f - 1f / 1.85f); return (cx + (px - .5f) * wide * s, near - tall * k, s); }
            var a = At(0f, 0f); var b = At(1f, 0f);
            Trapeze(c, a.X, b.X, near, a.X, b.X, near + 13f, 0x0c3a24, 0x0c3a24);
            for (int i = 0; i < 10; i++)
            {
                var l0 = At(0f, (i + 1) / 10f); var l1 = At(0f, i / 10f); float half0 = cx - l0.X, half1 = cx - l1.X;
                int ink = i % 2 == 0 ? 0x1b7547 : 0x17683f, dark = Mix(ink, 0x071326, .42f * i / 10f);
                if (d.Kind == 2) { ink = Mix(ink, 0x071326, .28f); dark = Mix(dark, 0x071326, .28f); }
                Trapeze(c, cx - half0, cx + half0, l0.Y, cx - half1, cx + half1, l1.Y, dark, dark);
            }
            int chalk = d.Kind == 2 ? 0x7f9f95 : 0x9fc4b0;
            void Line(float x0, float t0, float x1, float t1) { var u = At(x0, t0); var v = At(x1, t1); c.Stroke(u.X, u.Y, v.X, v.Y, 2.4f, chalk); }
            void Frame(float l, float t0, float r, float t1) { Line(l, t0, r, t0); Line(r, t0, r, t1); Line(r, t1, l, t1); Line(l, t1, l, t0); }
            Frame(.03f, .02f, .97f, .98f); Line(.03f, .5f, .97f, .5f); Frame(.24f, .02f, .76f, .16f); Frame(.24f, .84f, .76f, .98f);
            for (int i = 0; i < 40; i++) { double u = i * Math.PI / 20, v = (i + 1) * Math.PI / 20; Line(.5f + .13f * (float)Math.Cos(u), .5f + .09f * (float)Math.Sin(u), .5f + .13f * (float)Math.Cos(v), .5f + .09f * (float)Math.Sin(v)); }

            var men = new List<MidSpot>(d.Spots); men.Sort((u, v) => v.Y.CompareTo(u.Y));
            // A card is a whole square photo with the name and number beside it, so a face is never cut. Cards keep a gap to the
            // next man of their row, and all of them get smaller together until no card hides another.
            var wides = new float[men.Count]; float squeeze = 1f;
            (float X, float Y, float S) Stand(MidSpot m)   // four or five across stand a little wider than the grass lines
            {
                int row = 0; foreach (var o in men) if (Math.Abs(o.Y - m.Y) < .1f) row++;
                return At(.5f + (m.X - .5f) * (row >= 5 ? (m.Y < .5f ? 1.08f : 1.24f) : row == 4 ? 1.1f : 1f), m.Y);
            }
            for (int i = 0; i < men.Count; i++)
            {
                var (ix, _, si) = Stand(men[i]); wides[i] = 186f * Math.Max(.78f, si);
                foreach (var o in men) if (o != men[i] && Math.Abs(o.Y - men[i].Y) < .1f) { float gap = Math.Abs(Stand(o).X - ix) - 6f; if (gap > 0f) wides[i] = Math.Min(wides[i], Math.Max(96f, gap)); }
            }
            (float L, float T, float P) Box(int i) { var (bx, by, bs) = Stand(men[i]); float p = Math.Min(84f * Math.Max(.78f, bs), wides[i] * (wides[i] < 118f ? .4f : .45f)) * squeeze; return (bx - wides[i] / 2f, Math.Max(y + 8f, by - p - 5f), p); }
            bool Hidden()
            {
                for (int i = 0; i < men.Count; i++) for (int j = i + 1; j < men.Count; j++)
                {
                    var far = Box(i); var close = Box(j);
                    if (far.L < close.L + wides[j] && close.L < far.L + wides[i] && close.T < far.T + far.P + 2f && far.T < close.T + close.P) return true;
                }
                return false;
            }
            while (squeeze > .7f && Hidden()) squeeze -= .05f;
            for (int at = 0; at < men.Count; at++)
            {
                var m = men[at];
                var (px, py, s) = Stand(m); float k = Math.Max(.78f, s);
                var (l, t, ph) = Box(at); float cw = wides[at];
                bool hot = m.Tone > 0; int band = hot ? MidTone(m.Tone) : 0xffffff; float dim = m.Dim ? .55f : 1f; int grass = 0x123f30;
                if (hot && d.Kind == 2) { Pool(c, px, py, 92f * s + 10f, 24f * s + 4f, band, .9f); Pool(c, px, py, 88f * s + 9f, 21f * s + 3f, 0x1d4a3a, 1f); Pool(c, px, py, 88f * s + 9f, 21f * s + 3f, band, .3f); }
                else Pool(c, px, py, 56f * k, 11f * k, 0x000000, .35f);
                if (hot && d.Kind == 2) Plate(c, l - 3f, t - 3f, cw + 6f, ph + 6f, 11f, band);
                Plate(c, l, t, cw, ph, 9f, Mix(grass, band, dim));
                GradPlate(c, l, t, ph, ph, 9f, Mix(grass, 0x2a4c86, dim), Mix(grass, 0x122a54, dim), false);
                Say(c, m.Letter ?? "", 800, ph * .56f, l + ph / 2f, t, ph, Mix(grass, 0xa9c1ec, dim), 1);
                if (m.Face != null) slots.Add(new Slot { Kind = m.Dim ? "cutdim" : "cut", Id = m.Face, X = l, Y = t, W = ph, H = ph });
                float tx = l + ph + 7f, room = cw - ph - 11f, fs = Math.Max(13f, 17.5f * k), ns = Math.Max(11f, Math.Min(fs, fs * room / Math.Max(1f, Measure(m.Name ?? "", 700, fs))));
                float vs = Math.Max(17f, 25f * k), high = ph * .46f; vs = Math.Min(vs, vs * room / Math.Max(1f, Measure(m.Value ?? "", 800, vs)));
                int word = hot ? MidOnTone : MidInk;   // the light look has dark tones
                Say(c, m.Name ?? "", 700, ns, tx, t + ph * .07f, high - 2f, word, 0, room); Say(c, m.Value ?? "", 800, vs, tx, t + ph * .47f, high, word, 0);
            }
            if (d.Spots.Length == 0) Say(c, "선발 기록을 아직 읽지 못했어요", 700, 20, cx, y + 40f, 30f, MidText, 1);
        }

        private void MidFace(Canvas c, string face, string letter, float x, float y, float side, List<Slot> slots)
        {
            c.Disc(x + side / 2f, y + side / 2f, side / 2f, MidFaceBack);
            Say(c, letter ?? "", 800, side * .42f, x + side / 2f, y, side, MidSoft, 1);
            if (face != null) slots.Add(new Slot { Kind = "face", Id = face, X = x, Y = y, W = side, H = side });
        }

        // ---------- 후반기 ----------
        private void MidSecond(Canvas c, MidPage d, float x, float r, List<Slot> slots)
        {
            float w = r - x;
            Plate(c, x, MTop, w, MMain, 14f, MidPlate);
            Say(c, d.NeedHead ?? "모은 승점", 800, 30, x + 30f, MTop + 20f, 44f, MidText, 0, w * .62f);
            Say(c, d.NeedNote ?? "", 600, 19, x + 30f, MTop + 66f, 28f, MidSoft, 0, w * .55f);
            int n = d.Points.Length; float l = x + 78f, right = r - 250f, top = MTop + 128f, low = MTop + MMain - 118f;
            int total = n + d.Left, max = 1; foreach (var p in d.Paces) max = Math.Max(max, p.Total); foreach (var p in d.Points) max = Math.Max(max, p);
            float X(float i) => l + (right - l) * i / Math.Max(1, total); float Y(float v) => low - (low - top) * v / (max * 1.04f);
            float now = X(n); c.Box(now, MTop + 100f, r - now - 14f, low - MTop - 100f, MidTile, MidTile);
            int grid = max > 60 ? 20 : max > 25 ? 10 : 5;
            for (int v = grid; v <= max; v += grid) { HLine(c, l, Y(v), right - l, MidLine); Say(c, v.ToString(), 600, 17, l - 14f, Y(v) - 13f, 26f, MidSoft, 2); }
            if (n > 0 && d.Paces.Length > 0)
            {
                int hi = int.MinValue, lo = int.MaxValue; foreach (var p in d.Paces) { hi = Math.Max(hi, p.Total); lo = Math.Min(lo, p.Total); }
                for (float px = now; px < right; px += 1f / c.S) { float u = (px - now) / (right - now), y0 = Y(d.Points[n - 1] + (hi - d.Points[n - 1]) * u), y1 = Y(d.Points[n - 1] + (lo - d.Points[n - 1]) * u); if (y1 > y0) c.Box(px, y0, 1f / c.S, y1 - y0, Mix(MidTile, MidSoft, .16f), Mix(MidTile, MidSoft, .16f)); }
                float held = -100f;
                foreach (var p in d.Paces)   // highest first
                {
                    float ey = Y(p.Total), len = right - now; int ink = MidTone(p.Tone);
                    for (float u = 14f; u < len - 6f; u += 13f) c.Disc(now + u, Y(d.Points[n - 1]) + (ey - Y(d.Points[n - 1])) * u / len, p.Tone == 4 ? 3.2f : 2.4f, ink);
                    c.Disc(right, ey, 8f, ink);
                    float ty = Math.Max(held + 58f, ey - 28f); held = ty;
                    Say(c, p.Head, 800, 23, right + 20f, ty, 32f, ink, 0, r - right - 34f); Say(c, p.Note, 600, 17, right + 20f, ty + 30f, 24f, MidSoft, 0, r - right - 34f);
                }
            }
            float ox = X(0), oy = Y(0); for (int i = 0; i < n; i++) { c.Stroke(ox, oy, X(i + 1), Y(d.Points[i]), 6f, MidText); ox = X(i + 1); oy = Y(d.Points[i]); }
            if (n > 0) { c.Disc(ox, oy, 10f, MidTone(4)); Say(c, d.Now ?? "", 800, 22, ox - 18f, oy - 50f, 32f, MidText, 2); }
            float cy = low + 22f, cell = (r - 30f - now) / Math.Max(1, d.Cells.Length); cell = Math.Min(cell, 48f); float ch = 38f;
            if (d.Cells.Length > 0) Say(c, "남은 상대의 순위", 600, 18, now - 16f, cy, ch, MidSoft, 2);
            for (int i = 0; i < d.Cells.Length; i++)
            {
                var (rank, tier, again) = d.Cells[i]; float bx = now + i * cell, side = cell - 4f;
                if (again) Plate(c, bx, cy, side, ch, 7f, MidText);
                float g = again ? 2.5f : 0f; Plate(c, bx + g, cy + g, side - 2f * g, ch - 2f * g, 6f, Mix(MidTier(tier), 0x0e1c40, .2f));
                if (rank > 0) Say(c, rank.ToString(), 800, Math.Min(18f, cell * .5f), bx + side / 2f, cy, ch, 0xffffff, 1);
            }
            Say(c, d.CellNote ?? "", 600, 17, r - 30f, cy + 46f, 26f, MidSoft, 2); Say(c, d.Foot ?? "", 600, 17, x + 30f, cy + 46f, 26f, MidSoft, 0, now + 200f);

            float pw = d.People.Length > 0 ? 560f : 0f, aw = w - (pw > 0f ? pw + 16f : 0f);
            Plate(c, x, MLow, aw, MFoot, 14f, MidPlate);
            Say(c, d.AgainHead ?? "", 800, 25, x + 28f, MLow + 20f, 38f, MidText, 0, aw - 260f); Say(c, d.AgainSide ?? "", 600, 18, x + aw - 28f, MLow + 22f, 34f, MidSoft, 2);
            int k = d.Again.Length; float gap = 12f, tw = k > 0 ? Math.Min(260f, (aw - 56f + gap) / k - gap) : 0f;
            for (int i = 0; i < k; i++)
            {
                float bx = x + 28f + i * (tw + gap); var (team, score, when) = d.Again[i];
                Plate(c, bx, MLow + 76f, tw, 144f, 12f, MidTile);
                Say(c, team, 700, Math.Max(13f, Math.Min(20f, 20f * (tw - 28f) / Math.Max(1f, Measure(team, 700, 20)))), bx + 14f, MLow + 86f, 32f, MidText, 0, tw - 24f);
                Say(c, score, 800, 38, bx + 14f, MLow + 118f, 54f, MidTone(3)); Say(c, when, 600, 17, bx + 14f, MLow + 178f, 28f, MidSoft, 0, tw - 24f);
            }
            if (pw <= 0f) return;
            float hx = r - pw; Plate(c, hx, MLow, pw, MFoot, 14f, MidPlate);
            Say(c, "후반기에 달라지는 사람", 800, 25, hx + 28f, MLow + 20f, 38f, MidText);
            float ph2 = Math.Min(76f, 162f / d.People.Length);
            for (int i = 0; i < d.People.Length; i++)
            {
                var m = d.People[i]; float y = MLow + 72f + i * ph2, side = Math.Min(54f, ph2 - 8f);
                if (i > 0) HLine(c, hx + 28f, y, pw - 56f, MidLine);
                MidFace(c, m.Face, m.Letter, hx + 28f, y + (ph2 - side) / 2f, side, slots);
                Say(c, m.Name, 700, 21, hx + 44f + side, y, ph2, MidText, 0, 170f); Say(c, m.Note, 700, 19, r - 28f, y, ph2, MidTone(m.Tone), 2, pw - 270f - side);
            }
        }

        // ---------- 겨울 이적시장 ----------
        private void MidWinter(Canvas c, MidPage d, float x, float r, List<Slot> slots)
        {
            Plate(c, x, MTop, MLeft, MMain, 14f, MidPlate);
            Say(c, d.TaskHead ?? "", 800, 26, x + 24f, MTop + 16f, 42f, MidText, 0, MLeft - 48f);
            for (int i = 0; i < d.Tasks.Length; i++)
            {
                var t = d.Tasks[i]; float y = MTop + 70f + i * 154f, w = MLeft - 48f; bool on = i == d.Pick; int ink = on ? MidPickText : MidText;
                Plate(c, x + 24f, y, w, 140f, 12f, on ? MidPick : MidTile);
                MidFace(c, t.Face, t.Letter, x + 42f, y + 36f, 68f, slots);
                float tw = Measure(t.Tag, 800, 17) + 20f, room = w - 118f;
                Plate(c, x + 126f, y + 18f, Math.Min(tw, room), 27f, 7f, MidTone(t.Tone)); Say(c, t.Tag, 800, 17, x + 136f, y + 18f, 27f, MidOnTone, 0, room - 20f);
                Say(c, t.Title, 800, Math.Min(26f, 26f * room / Math.Max(1f, Measure(t.Title, 800, 26))), x + 126f, y + 50f, 40f, ink, 0, room);
                Say(c, t.Note, 600, 18, x + 126f, y + 92f, 28f, on ? Mix(MidPickText, MidPick, .3f) : MidSoft, 0, room);
                slots.Add(new Slot { Kind = "act", Id = i.ToString(), X = x + 24f, Y = y, W = w, H = 140f });
            }
            if (d.Tasks.Length == 0) Say(c, "급하게 할 일은 없어요", 600, 20, x + 24f, MTop + 70f, 30f, MidSoft);
            MidCentre(c, d, x + MLeft + 16f, MTop, r - MRight - 16f - (x + MLeft + 16f), slots);
            float tx = r - MRight, rw = MRight - 48f;
            Plate(c, tx, MTop, MRight, MMain, 14f, MidPlate);
            Say(c, d.RoadHead ?? "", 800, 26, tx + 24f, MTop + 16f, 42f, MidText, 0, rw);
            for (int i = 0; i < d.Roads.Length; i++)
            {
                var o = d.Roads[i]; float y = MTop + 70f + i * 154f;
                if (i == 0) GradPlate(c, tx + 24f, y, rw, 140f, 12f, MidRoadA, MidRoadB, false); else Plate(c, tx + 24f, y, rw, 140f, 12f, MidTile);
                MidFace(c, o.Face, o.Letter, tx + 44f, y + 18f, 52f, slots);
                Say(c, o.Name, 800, 23, tx + 110f, y + 14f, 32f, i == 0 ? MidRoadText : MidText, 0, rw - 100f); Say(c, o.Note, 600, 18, tx + 110f, y + 46f, 26f, i == 0 ? Mix(MidRoadText, MidRoadB, .22f) : MidSoft, 0, rw - 100f);
                float sw = Math.Min(rw * .5f, Measure(o.Side ?? "", 700, 18)), room = rw - 52f - sw;
                Say(c, o.Big, 800, Math.Min(32f, 32f * room / Math.Max(1f, Measure(o.Big ?? "", 800, 32))), tx + 44f, y + 82f, 46f, i == 0 ? MidRoadText : MidText, 0, room);
                Say(c, o.Side ?? "", 700, 18, tx + 24f + rw - 20f, y + 90f, 34f, i == 0 && MidRoadOwn ? MidRoadText : MidTone(o.Tone), 2, rw * .5f);
            }
            float mw = d.Games.Length > 0 ? (r - x - 16f) * .5f : r - x;
            Plate(c, x, MLow, mw, MFoot, 14f, MidPlate);
            int n = Math.Max(1, d.Money.Length); float col = (mw - 64f) / n;
            for (int i = 0; i < d.Money.Length; i++)
            {
                var (label, value, note, tone) = d.Money[i]; float mx = x + 32f + i * col + (i > 0 ? 24f : 0f), room = col - (i > 0 ? 34f : 10f);
                if (i > 0) VLine(c, x + 32f + i * col, MLow + 68f, 112f, MidLine);
                Say(c, label, 600, 19, mx, MLow + 62f, 28f, MidSoft, 0, room);
                Say(c, value, 800, Math.Min(38f, 38f * room / Math.Max(1f, Measure(value, 800, 38))), mx, MLow + 94f, 54f, MidTone(tone), 0, room);
                Say(c, note, 600, 18, mx, MLow + 152f, 28f, MidSoft, 0, room);
            }
            if (d.Games.Length == 0) return;
            float gx = x + mw + 16f, gw = r - gx, cell = (gw - 64f + 12f) / Math.Max(4, d.Games.Length);
            Plate(c, gx, MLow, gw, MFoot, 14f, MidPlate);
            Say(c, d.GamesHead ?? "", 800, 25, gx + 32f, MLow + 20f, 38f, MidText, 0, gw - 220f); Say(c, "상대의 지금 순위", 600, 18, r - 32f, MLow + 22f, 34f, MidSoft, 2);
            for (int i = 0; i < d.Games.Length; i++)
            {
                var (when, rank, team, tier) = d.Games[i]; float bx = gx + 32f + i * cell, bw = cell - 12f, mid = bx + bw / 2f;
                Plate(c, bx, MLow + 74f, bw, 146f, 12f, MidTile);
                Say(c, when, 600, 18, mid, MLow + 86f, 28f, MidSoft, 1, bw - 10f);
                Say(c, rank > 0 ? rank + "위" : "", 800, 34, mid, MLow + 116f, 50f, tier == 0 ? MidTone(3) : tier == 1 ? MidTone(4) : MidTone(2), 1);
                Say(c, team, 700, Math.Max(14f, Math.Min(19f, 19f * (bw - 14f) / Math.Max(1f, Measure(team, 700, 19)))), mid, MLow + 172f, 32f, MidText, 1, bw - 10f);
            }
        }
    }
}
