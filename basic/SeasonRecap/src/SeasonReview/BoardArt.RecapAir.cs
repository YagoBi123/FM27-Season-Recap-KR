using System;
using System.Collections.Generic;

namespace SeasonReview
{
    // cast-look-v1 (jacob 12-27 "시즌결산은 1,4만들고"): the fifth pick of 결산 모양, 중계 그래픽: the graphics a broadcaster lays over a
    // match. A purple-to-pink title bar, dark plates, our numbers pink and the number beside them pale. Chapter 1 is four plates
    // (player, table, cup, the way of our place); chapters 2 to 7 are the same charts as the other looks, each on its own plate.
    // System only (a worker and a console).
    internal sealed partial class BoardArt
    {
        /// <summary>Chapter 1 of 중계 그래픽. Everything is a figure FM gave or a count of its results.</summary>
        internal sealed class AirPage
        {
            internal string Title, Right;
            internal AirCard Left, Side;
            internal (string Label, string Ours, string Other)[] Rows = Array.Empty<(string, string, string)>();
            internal string OursHead = "우리", OtherHead = "견줄 숫자";
            internal float[] Way = Array.Empty<float>(); internal bool Places;   // Places: 1 is the top; else points, more is higher
            internal string WayTitle, WayNote; internal int Expected;            // the press's place, 0 when unknown
            internal (int At, string Text)[] Months = Array.Empty<(int, string)>();
        }

        /// <summary>A picture plate. Kind = the slot that lies over it: card (player), cup, clublogo.</summary>
        internal sealed class AirCard { internal string Kind, Id, Name, Note, Big; internal int GroundA, GroundB; }

        private const float CM = 9f, CGap = 14f, CHead = 62f, CTop = CM + CHead + CGap, COne = 508f, CWay = 236f, CHero = 490f;
        private const int AirGround = 0x140a22, AirBarA = 0x8a2fb0, AirBarB = 0xff4f86, AirPale = 0xcbbcdc;

        // Page is the plate's colour: every chart mixes its pale tints from it. The ground between the plates is AirGround.
        private static Ink AirInk() => new()
        {
            Page = 0x200f33, Card = 0x200f33, Head = 0x2c1745, Line = 0x47305f, Text = 0xffffff, Soft = 0xcbbcdc, Faint = 0x9a88b0, Accent = 0xff8db1,
            Good = 0xff8db1, Bad = 0xa58fc0, Draw = 0x5a4175, Frame = 0x47305f, Chart = 0xff8db1, Fill = 0x3a2153, Pill = 0xff4f86, PillText = 0xffffff,
            GradA = 0x8a2fb0, GradB = 0xff4f86, Band = 0x2c1745, BandText = 0xffffff, BandSoft = 0xcbbcdc,
            Chip = 0x3a2153, Track = 0x3a2153, Ring = 0x3a2153, Box2 = 0x2c1745, Mine = 0x45193f, WinBar = 0xff8db1, DrawBar = 0x6b5088, OnChip = 0xffffff, OnDraw = 0xffffff,
            Btn = 0x2c1745, TileHi = 0x45193f, Shade = 0x2c1745, DrawChip = 0x5a4175, LossChip = 0x2c1745, Plot = 0x200f33, LabelBg = 0x200f33, Muted = 0x9a88b0, OnGold = 0x200f33, Round = 10f,
            GradeS = 0xffc857, GradeA2 = 0xe2dcf0, GradeB2 = 0xff9a7a
        };

        // no big chart and no photo: the four figures stand side by side in a low plate
        private static bool AirFlat(GPage p) => p.Big == null && string.IsNullOrEmpty(p.Face);
        private static float AirHero(GPage p) => AirFlat(p) ? 176f : CHero;

        private static float AirHeight(GPage p)
        {
            if (p.Air != null) return CTop + COne + (p.Air.Way.Length >= 3 ? CGap + CWay : 0f) + CM;
            float y = CTop + AirHero(p);
            foreach (var (row, w) in GRows(p)) y += CGap + GRowHeight(row, w) + 24f;
            return y + CM;
        }

        private void DrawAir(Canvas c, Ink k, GPage p, List<Slot> slots)
        {
            c.Fill(AirGround);
            if (p.Air != null) { AirOne(c, k, p, slots); return; }
            AirBar(c, p, (p.Head1 + " " + p.Head2).Trim().TrimEnd('.'), p.Right ?? p.League, slots);
            float x = CM;
            if (!string.IsNullOrEmpty(p.Face))
            {
                AirPhoto(c, k, new AirCard { Kind = "card", Id = p.Face, Name = p.Club, Note = p.League, GroundA = p.Ground, GroundB = Mix(p.Ground, 0x000000, .45f) }, x, CTop, 330f, CHero, slots);
                x += 330f + CGap;
            }
            float tw = p.Big == null ? p.Width - CM - x : 440f;
            if (AirFlat(p))
            {
                Plate(c, x, CTop, tw, AirHero(p), k.Round, k.Page);
                int n = Math.Max(1, Math.Min(4, p.Kpis.Length)); float col = (tw - 48f + 40f) / n;
                Say(c, string.Join(" ", p.Sub), 600, 17, x + 24f, CTop + 14f, 26f, k.Soft, 0, tw - 48f);
                for (int i = 0; i < n && i < p.Kpis.Length; i++) AirFigure(c, k, p.Kpis[i], x + 24f + i * col, CTop + 48f, col - 40f, 116f);
                AirRows(c, k, p, CTop + AirHero(p) + CGap, slots);
                return;
            }
            Plate(c, x, CTop, tw, CHero, k.Round, k.Page);
            AirFigures(c, k, p, x + 24f, CTop + 20f, tw - 48f, CHero - 36f);
            x += tw + CGap;
            float bw = p.Width - CM - x;
            if (p.Big != null)
            {
                Plate(c, x, CTop, bw, CHero, k.Round, k.Page);
                GraphBig(c, k, p.Big, x + 24f, CTop + 18f, bw - 48f, CHero - 26f, slots);
            }
            AirRows(c, k, p, CTop + CHero + CGap, slots);
        }

        private void AirRows(Canvas c, Ink k, GPage p, float y, List<Slot> slots)
        {
            foreach (var (row, widths) in GRows(p))
            {
                float h = GRowHeight(row, widths) + 24f, at = 24f;
                for (int i = 0; i < row.Length; i++)
                {
                    Plate(c, at - 15f, y, widths[i] + 30f, h, k.Round, k.Page);
                    GraphSmall(c, k, row[i], at + 6f, y + 16f, widths[i] - 12f, slots, Math.Max(0f, Math.Min(110f, (h - 108f - GPlotHeight(row[i], widths[i])) / 2f)));
                    at += widths[i] + 44f;
                }
                y += h + CGap;
            }
        }

        private void AirBar(Canvas c, GPage p, string title, string right, List<Slot> slots)
        {
            float w = p.Width - 2f * CM;
            GradPlate(c, CM, CM, w, CHead, 10f, AirBarA, AirBarB, true);
            slots.Add(new Slot { Kind = "crest", Id = p.Crest ?? p.Club, X = CM + 24f, Y = CM + 10f, W = 42f, H = 42f });
            float rw = Math.Min(w * .4f, Measure(right ?? "", 700, 20));
            Say(c, title, 800, 29, CM + 84f, CM, CHead, 0xffffff, 0, w - rw - 150f);
            Say(c, right ?? "", 700, 20, CM + w - 28f, CM, CHead, 0xffffff, 2, w * .4f);
        }

        private static void GradPlate(Canvas c, float x, float y, float w, float h, float r, int a, int b, bool across, float square = 0f)
        {
            int l = (int)(x * c.S), t = (int)(y * c.S), W = (int)Math.Round(w * c.S), H = (int)Math.Round(h * c.S); float R = r * c.S;
            int flat = (int)(square * c.S);   // this much of the bottom keeps its corners
            for (int j = 0; j < H; j++) for (int i = 0; i < W; i++)
            {
                int X = l + i, Y = t + j; if (X < 0 || Y < 0 || X >= c.W || Y >= c.H) continue;
                float cover = j >= H - flat ? 1f : Corner(i, j, W, H, R);
                if (cover > 0f) c.Blend(X, Y, Mix(a, b, across ? (i + .5f) / W : Clamp((.35f * i / W + (j + .5f) / H) / 1.35f)), cover);
            }
        }

        // A photo ground with the name under it: a player, the cup we won, or the next opponent.
        private void AirPhoto(Canvas c, Ink k, AirCard d, float x, float y, float w, float h, List<Slot> slots)
        {
            const float foot = 126f; float ph = h - foot;
            Plate(c, x, y, w, h, k.Round, k.Page);
            GradPlate(c, x, y, w, ph, k.Round, d.GroundA, d.GroundB, false, k.Round);
            float side = d.Kind == "card" ? Math.Min(w, ph - 12f) : Math.Min(w, ph) * .72f;
            slots.Add(new Slot { Kind = d.Kind, Id = d.Id, X = x + (w - side) / 2f, Y = d.Kind == "card" ? y + ph - side : y + (ph - side) / 2f, W = side, H = side });
            float big = string.IsNullOrEmpty(d.Big) ? 0f : Measure(d.Big, 800, 54), room = w - 48f - (big > 0f ? big + 14f : 0f);
            float size = Math.Max(20f, Math.Min(30f, 30f * room / Math.Max(1f, Measure(d.Name ?? "", 800, 30))));
            Say(c, d.Name ?? "", 800, size, x + 24f, y + ph + 24f, 42f, k.Text, 0, room);
            Say(c, d.Note ?? "", 600, 16, x + 24f, y + ph + 68f, 26f, k.Soft, 0, room);
            if (big > 0f) Say(c, d.Big, 800, 54, x + w - 24f, y + ph + 22f, 78f, k.Accent, 2);
        }

        private void AirOne(Canvas c, Ink k, GPage p, List<Slot> slots)
        {
            var d = p.Air;
            AirBar(c, p, d.Title, d.Right, slots);
            float side = 404f, x = CM, end = p.Width - CM;
            if (d.Left != null) { AirPhoto(c, k, d.Left, x, CTop, side, COne, slots); x += side + CGap; }
            if (d.Side != null) { end -= side; AirPhoto(c, k, d.Side, end, CTop, side, COne, slots); end -= CGap; }
            float w = end - x;
            Plate(c, x, CTop, w, COne, k.Round, k.Page);
            float ours = x + w * .17f, mid = x + w * .5f, other = x + w * .83f, head = 58f;
            Say(c, d.OursHead, 700, 19, ours, CTop, head, k.Text, 1); Say(c, d.OtherHead, 700, 19, other, CTop, head, AirPale, 1);
            int n = d.Rows.Length; float rh = (COne - head - 6f) / Math.Max(1, n), y = CTop + head;
            foreach (var (label, a, b) in d.Rows)
            {
                HLine(c, x, y, w, k.Line);
                Say(c, a, 800, Math.Min(44f, 44f * w * .32f / Math.Max(1f, Measure(a, 800, 44))), ours, y, rh, k.Accent, 1);
                Say(c, label, 700, 21, mid, y, rh, k.Text, 1, w * .28f);
                Say(c, b, 700, Math.Min(27f, 27f * w * .32f / Math.Max(1f, Measure(b, 700, 27))), other, y, rh, AirPale, 1);
                y += rh;
            }
            if (d.Way.Length >= 3) AirWay(c, k, d, CM, CTop + COne + CGap, p.Width - 2f * CM);
        }

        // Our place (or points) game by game as one soft line, purple at the start and pink at the end.
        private void AirWay(Canvas c, Ink k, AirPage d, float x, float y, float w)
        {
            Plate(c, x, y, w, CWay, k.Round, k.Page);
            Say(c, d.WayTitle ?? "", 800, 22, x + 28f, y + 22f, 32f, k.Text, 0, 210f);
            float ny = y + 60f;
            foreach (var line in WrapGuess(d.WayNote ?? "", 16f, 204f, 5)) { Say(c, line, 600, 16, x + 28f, ny, 24f, k.Soft, 0, 214f); ny += 24f; }
            int n = d.Way.Length; float l = x + 282f, r = x + w - 48f, t = y + 48f, b = y + CWay - 80f;
            float lo = float.MaxValue, hi = float.MinValue; int best = 0, worst = 0;
            for (int i = 0; i < n; i++)
            {
                float v = d.Places ? -d.Way[i] : d.Way[i]; lo = Math.Min(lo, v); hi = Math.Max(hi, v);
                if (v > (d.Places ? -d.Way[best] : d.Way[best])) best = i;
                if (v <= (d.Places ? -d.Way[worst] : d.Way[worst])) worst = i;
            }
            bool guess = d.Places && d.Expected > 0;
            if (guess) { lo = Math.Min(lo, -d.Expected); hi = Math.Max(hi, -d.Expected); }
            if (hi - lo < 1f) { hi += .5f; lo -= .5f; }
            float X(float i) => l + (r - l) * i / (n - 1); float Y(float v) => b - (b - t) * (v - lo) / (hi - lo);
            float V(int i) => Y(d.Places ? -d.Way[i] : d.Way[i]);
            float last = -100f;
            foreach (var (at, text) in d.Months)
            {
                float mx = X(at); if (mx - last < 46f) continue; last = mx;
                Say(c, text, 600, 15, mx, y + CWay - 32f, 22f, k.Soft, 1);
            }
            float gy = guess ? Y(-d.Expected) : 0f;
            if (guess) for (float dx = l; dx < r; dx += 11f) HLine(c, dx, gy, 5f, k.Faint, 1.5f);
            // monotone slopes, so the soft line never passes a place we did not hold
            var m = new float[n];
            for (int i = 1; i + 1 < n; i++) { float a = V(i) - V(i - 1), e = V(i + 1) - V(i); m[i] = a * e <= 0f ? 0f : 2f * a * e / (a + e); }
            float px = X(0), py = V(0); int steps = Math.Max(4, (int)((r - l) / (n - 1) / 4f));
            for (int i = 0; i + 1 < n; i++)
                for (int s = 1; s <= steps; s++)
                {
                    float u = s / (float)steps, u2 = u * u, u3 = u2 * u;
                    float qx = X(i + u), qy = (2 * u3 - 3 * u2 + 1) * V(i) + (u3 - 2 * u2 + u) * m[i] + (3 * u2 - 2 * u3) * V(i + 1) + (u3 - u2) * m[i + 1];
                    c.Stroke(px, py, qx, qy, 6f, Mix(0xa347dc, AirBarB, (qx - l) / (r - l))); px = qx; py = qy;
                }
            string Unit(int i) => (int)d.Way[i] + (d.Places ? "위" : "점");
            var held = new List<float>();
            void Mark(int i, bool above)
            {
                float mx = X(i), my = V(i); foreach (var h in held) if (Math.Abs(h - mx) < 60f) return;
                held.Add(mx); c.Disc(mx, my, 8f, 0xffffff);
                Say(c, Unit(i), 800, 20, Math.Min(mx, x + w - 34f), above ? my - 42f : my + 11f, 30f, k.Text, 1);
            }
            bool up = V(n - 1) > (t + b) / 2f;   // the last label goes to the emptier side
            Mark(n - 1, up);
            if (d.Places) { if (d.Way[best] != d.Way[n - 1]) Mark(best, true); Mark(worst, V(worst) < b - 14f); }
            if (guess)
            {
                // its label stands at the end of the dashed line that is further from ours, above or below as there is room
                float gap0 = Math.Abs(V(0) - gy), gap1 = Math.Abs(V(n - 1) - gy); bool right = gap1 > gap0 && Math.Abs(V(n - 2) - gy) > 26f;
                bool over = right ? V(n - 1) > gy || gy > b - 12f && gap1 > 40f : V(0) > gy;
                Say(c, "예상 " + d.Expected + "위", 600, 15, right ? r : l, over ? gy - 25f : gy + 5f, 20f, k.Soft, right ? 2 : 0);
            }
        }

        // The table left of the big chart: a label and what it means, our number, a thin bar.
        private void AirFigures(Canvas c, Ink k, GPage p, float x, float y, float w, float h)
        {
            float end = y + h; int lines = 0;
            foreach (var line in p.Sub) foreach (var part in WrapGuess(line, 17f, w, 2)) { if (++lines > 3) break; Say(c, part, 600, 17, x, y, 26f, k.Soft, 0, w); y += 26f; }
            if (lines > 0) y += 12f;
            int n = Math.Min(4, p.Kpis.Length); if (n == 0) return;
            float rh = Math.Min(130f, (end - y) / n);
            for (int i = 0; i < n; i++, y += rh) AirFigure(c, k, p.Kpis[i], x, y, w, rh);
        }

        private void AirFigure(Canvas c, Ink k, (string Label, string Value, string Unit, float Bar, string Note) figure, float x, float y, float w, float rh)
        {
            var (label, value, unit, bar, note) = figure;
            HLine(c, x, y, w, k.Line);
            float uw = string.IsNullOrEmpty(unit) ? 0f : Measure(unit, 800, 20) + 5f, room = w * .56f - uw;
            float size = Math.Min(46f, 46f * room / Math.Max(1f, Measure(value, 800, 46))), vw = Measure(value, 800, size), mid = rh - 8f;
            if (uw > 0f) Say(c, unit, 800, 20, x + w, y + 7f, mid, k.Accent, 2);
            Say(c, value, 800, size, x + w - uw, y, mid, k.Accent, 2);
            float left = w - vw - uw - 14f;
            Say(c, label, 700, 18, x, y + mid / 2f - 26f, 26f, k.Text, 0, left);
            Say(c, note ?? "", 600, 14, x, y + mid / 2f + 1f, 22f, k.Soft, 0, left);
            if (bar >= 0f) { Plate(c, x, y + rh - 11f, w, 4f, 2f, k.Track); Plate(c, x, y + rh - 11f, Math.Max(4f, w * Clamp(bar)), 4f, 2f, GHot); }
        }
    }
}
