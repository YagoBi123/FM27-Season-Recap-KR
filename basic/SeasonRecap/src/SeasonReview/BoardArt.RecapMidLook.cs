using System;
using System.Collections.Generic;

namespace SeasonReview
{
    // mid-look-v1 (jacob 12-27 "전부 만들기"): the half-season and winter pages follow the picked look. The sides, the run along the bottom and
    // the need box say the same in every look; the middle goes deeper into one thing by the look, and the eleven stays one press away.
    // 데이터 그래픽: every minute, and starter against backup. 깔끔 화이트: one match, and one place. 야고비 앱: the tables. System only.
    internal sealed partial class BoardArt
    {
        internal sealed class MidCore
        {
            internal int Kind;   // 1 minutes, 2 one match, 3 match table, 4 places, 5 one place, 6 wages
            internal string Tab;   // its name on the switch next to '선발 11명'
            internal bool Pitch;   // the eleven is up now
            internal int Act = -1; // the page's action that turns the switch
            internal string Head, Note, Side;
            internal MidStripe[] Stripes = Array.Empty<MidStripe>(); internal int[] Sums = Array.Empty<int>();
            internal string Photo, Score, Line; internal (int Min, string At, string Who, bool Us)[] Goals = Array.Empty<(int, string, string, bool)>(); internal MidMan Face;
            internal string[] Cols = Array.Empty<string>(); internal MidRow[] Lines = Array.Empty<MidRow>();
            internal MidPair[] Pairs = Array.Empty<MidPair>();
            internal MidMan[] Two = Array.Empty<MidMan>(); internal string[] Facts = Array.Empty<string>();
        }
        internal sealed class MidStripe { internal sbyte[] State; internal (int Min, bool Us)[] Goals = Array.Empty<(int, bool)>(); internal char Result; internal string Team; }
        internal sealed class MidRow { internal string[] Cells; internal int Tone; internal bool On; internal float Bar; internal int LastTone; }
        internal sealed class MidPair { internal string Spot, First, Second; internal double A, B; internal int Tone; }

        // ---------- colours, set at the start of every page ----------
        private int MidGround, MidPlate, MidTile, MidLine, MidSoft, MidText, MidBarA, MidBarB, MidBarText, MidPlaceA, MidPlaceB, MidPlaceText;
        private int MidNeed, MidNeedText, MidNeedSoft, MidUp, MidDown, MidFaceBack, MidPick, MidPickText, MidOnTone, MidRoadA, MidRoadB, MidRoadText, MidFieldA, MidFieldB;
        private bool MidRoadOwn;   // the first road's plate is coloured, so its side note takes the plate's text colour
        private int[] _midTones = Array.Empty<int>(), _midTiers = Array.Empty<int>();
        private int MidTone(int tone) => tone is >= 1 and <= 5 ? _midTones[tone] : MidText;
        private int MidTier(int tier) => tier is >= 0 and <= 2 ? _midTiers[tier] : _midTiers[3];

        private void MidColours(PageLook look)
        {
            MidRoadOwn = false; MidOnTone = MidInk;
            if (look == PageLook.Graph)
            {
                (MidGround, MidPlate, MidTile, MidLine, MidSoft, MidText) = (0x150d1f, 0x241430, 0x33203f, 0x443155, 0xc3b8d3, 0xffffff);
                (MidBarA, MidBarB, MidBarText, MidPlaceA, MidPlaceB, MidPlaceText) = (0x4a1430, 0xa8243a, 0xffffff, 0x9a2036, 0x3d1230, 0xffffff);
                (MidNeed, MidNeedText, MidNeedSoft, MidUp, MidDown, MidFaceBack) = (0xffeef0, 0x2a0f1c, 0x6b4654, 0xff4f64, 0x8d7ca3, 0x443155);
                (MidPick, MidPickText, MidRoadA, MidRoadB, MidRoadText, MidRoadOwn) = (0xffeef0, 0x2a0f1c, 0x9a2036, 0x5a1734, 0xffffff, true);
                (MidFieldA, MidFieldB) = (0x33203f, 0x1c1329); MidOnTone = 0x1d0d18;
                _midTones = new[] { 0xffffff, 0xff7888, 0xff7888, 0xb9aecb, 0xffb81c, 0xc3b8d3 }; _midTiers = new[] { 0xff4f64, 0xe0a92e, 0x8d7ca3, 0x5a4b72 };
            }
            else if (look == PageLook.Clean)
            {
                (MidGround, MidPlate, MidTile, MidLine, MidSoft, MidText) = (0xefeff2, 0xffffff, 0xf2f2f5, 0xe1e1e6, 0x62626a, 0x1d1d1f);
                (MidBarA, MidBarB, MidBarText, MidPlaceA, MidPlaceB, MidPlaceText) = (0xffffff, 0xffffff, 0x1d1d1f, 0xffffff, 0xffffff, 0x1d1d1f);
                (MidNeed, MidNeedText, MidNeedSoft, MidUp, MidDown, MidFaceBack) = (0x1d1d1f, 0xffffff, 0xc9c9cf, 0x2fa35a, 0xd8453b, 0xdfe2ea);
                (MidPick, MidPickText, MidRoadA, MidRoadB, MidRoadText) = (0x1d1d1f, 0xffffff, 0xe3eefb, 0xe3eefb, 0x1d1d1f);
                (MidFieldA, MidFieldB) = (0xdfe3ea, 0xf4f5f8); MidOnTone = 0xffffff;
                _midTones = new[] { 0x1d1d1f, 0x0a62bd, 0x1f8747, 0xc4382f, 0xa86400, 0x62626a }; _midTiers = new[] { 0xd8453b, 0xe0962a, 0x3a9d61, 0xa9a9b0 };
            }
            else if (look == PageLook.App)
            {
                (MidGround, MidPlate, MidTile, MidLine, MidSoft, MidText) = (0x0c1413, 0x1a302e, 0x253e39, 0x345149, 0xb9c2b8, 0xf1ead8);
                (MidBarA, MidBarB, MidBarText, MidPlaceA, MidPlaceB, MidPlaceText) = (0x253e39, 0x1a302e, 0xf1ead8, 0x4a4128, 0x23302a, 0xf7e3b4);
                (MidNeed, MidNeedText, MidNeedSoft, MidUp, MidDown, MidFaceBack) = (0xc5a46b, 0x1a1a1a, 0x40351f, 0x6fcfa5, 0xe0806c, 0x39504a);
                (MidPick, MidPickText, MidRoadA, MidRoadB, MidRoadText, MidRoadOwn) = (0xc5a46b, 0x1a1a1a, 0x5a4d2c, 0x3b3a2b, 0xf7e3b4, true);
                (MidFieldA, MidFieldB) = (0x253e39, 0x14201e); MidOnTone = 0x14201e;
                _midTones = new[] { 0xf1ead8, 0xe2bc6e, 0x90e1bf, 0xf0907c, 0xe2bc6e, 0xb9c2b8 }; _midTiers = new[] { 0xe0705c, 0xe2bc6e, 0x4f9e7f, 0x5d6d68 };
            }
            else
            {
                (MidGround, MidPlate, MidTile, MidLine, MidSoft, MidText) = (0x081024, 0x0e1c40, 0x17295a, 0x2b4374, 0xb9c8e6, 0xffffff);
                (MidBarA, MidBarB, MidBarText, MidPlaceA, MidPlaceB, MidPlaceText) = (0x1c46c9, 0x19a5dc, 0xffffff, 0x1f56d8, 0x0f2f86, 0xffffff);
                (MidNeed, MidNeedText, MidNeedSoft, MidUp, MidDown, MidFaceBack) = (0xf3f5fa, MidInk, 0x2c3a5c, 0x2f9e70, 0xd1564e, 0x2a3a66);
                (MidPick, MidPickText, MidRoadA, MidRoadB, MidRoadText) = (0xffffff, MidInk, 0x1f56d8, 0x0f2f86, 0xffffff);
                (MidFieldA, MidFieldB) = (0x143078, 0x0e1c46);
                _midTones = new[] { 0xffffff, 0x58d3ff, 0x8fe3ba, 0xff9a90, 0xffd05a, 0xb9c8e6 }; _midTiers = new[] { 0xe2564c, 0xe0a92e, 0x2ea36c, 0x5a6b8f };
            }
        }

        // ---------- the middle ----------
        private void MidCentre(Canvas c, MidPage d, float x, float y, float w, List<Slot> slots)
        {
            var k = d.Core;
            if (k == null || k.Pitch) MidPitch(c, d, x, y, w, slots);
            else
            {
                Plate(c, x, y, w, MMain, 14f, MidPlate);
                switch (k.Kind)
                {
                    case 1: MidMinutes(c, k, x, y, w); break;
                    case 2: MidOneMatch(c, k, x, y, w, slots); break;
                    case 3: MidTable(c, k, x, y, w, false); break;
                    case 4: MidPlaces(c, k, x, y, w); break;
                    case 5: MidOnePlace(c, k, x, y, w, slots); break;
                    default: MidTable(c, k, x, y, w, true); break;
                }
            }
            if (k is not { Act: >= 0 }) return;
            // the switch: this look's page, or the eleven that every look has
            string[] names = { k.Tab ?? "", "선발 11명" }; float bw = MidSwitch(k), bx = x + w - 20f - bw, by = y + 16f;
            Plate(c, bx, by, bw, 34f, 9f, k.Pitch ? MidPlate : MidTile);
            for (int i = 0; i < 2; i++)
            {
                float tw = Measure(names[i], 700, 16) + 26f; bool on = i == (k.Pitch ? 1 : 0);
                if (on) Plate(c, bx + 3f, by + 3f, tw - 6f, 28f, 7f, MidPick);
                else slots.Add(new Slot { Kind = "act", Id = k.Act.ToString(), X = bx, Y = by - 4f, W = tw, H = 42f });
                Say(c, names[i], 700, 16, bx + tw / 2f, by, 34f, on ? MidPickText : MidSoft, 1); bx += tw;
            }
        }
        private float MidSwitch(MidCore k) => k.Act < 0 ? 0f : Measure(k.Tab ?? "", 700, 16) + Measure("선발 11명", 700, 16) + 52f;

        private void MidHead(Canvas c, MidCore k, float x, float y, float w)
        {
            float room = w - 48f - MidSwitch(k) - 16f;
            Say(c, k.Head ?? "", 800, Math.Max(20f, Math.Min(26f, 26f * room / Math.Max(1f, Measure(k.Head ?? "", 800, 26)))), x + 24f, y + 14f, 38f, MidText, 0, room);
            Say(c, k.Note ?? "", 600, 17, x + 24f, y + 52f, 26f, MidSoft, 0, k.Side == null ? w - 48f : w - 60f - Measure(k.Side, 600, 17));
            if (k.Side != null) Say(c, k.Side, 600, 17, x + w - 24f, y + 52f, 26f, MidSoft, 2);
        }

        // 데이터 그래픽: a stripe for every match, from kick-off at the bottom to the ninetieth minute on top.
        private void MidMinutes(Canvas c, MidCore k, float x, float y, float w)
        {
            MidHead(c, k, x, y, w);
            int[] inks = { MidUp, Mix(MidPlate, MidDown, .42f), MidDown }; string[] names = { "앞선 시간", "같은 점수", "뒤진 시간" };
            float lx = x + 24f;
            for (int i = 0; i < 3 && i < k.Sums.Length; i++)
            {
                Plate(c, lx, y + 93f, 16f, 16f, 4f, inks[i]); string sum = k.Sums[i].ToString("#,0") + "분";
                Say(c, names[i], 600, 17, lx + 24f, y + 88f, 26f, MidSoft); lx += 24f + Measure(names[i], 600, 17) + 8f;
                Say(c, sum, 800, 19, lx, y + 88f, 26f, MidText); lx += Measure(sum, 800, 19) + 26f;
            }
            float left = x + 76f, right = x + w - 24f, top = y + 134f, low = y + MMain - 64f; int n = Math.Max(1, k.Stripes.Length);
            float step = Math.Min(64f, (right - left) / n), bw = Math.Max(4f, step - (step > 24f ? 6f : 3f)); float Y(float t) => low - (low - top) * t / 90f;
            foreach (int t in new[] { 0, 45, 90 }) { Say(c, t == 0 ? "시작" : t + "분", 600, 16, left - 12f, Y(t) - 12f, 24f, MidSoft, 2); HLine(c, left, Y(t), step * n - (step - bw), MidLine); }
            for (int i = 0; i < k.Stripes.Length; i++)
            {
                var s = k.Stripes[i]; float bx = left + step * i;
                if (s.State == null) { Plate(c, bx, top, bw, low - top, 4f, MidLine); Plate(c, bx + 1.5f, top + 1.5f, bw - 3f, low - top - 3f, 3f, MidPlate); }
                else
                {
                    int from = 0;
                    for (int t = 1; t <= 90; t++) if (t == 90 || s.State[t] != s.State[from]) { c.Box(bx, Y(t), bw, Y(from) - Y(t), inks[1 - s.State[from]], inks[1 - s.State[from]]); from = t; }
                    float dot = Math.Clamp(bw * .24f, 3.4f, 7f);
                    foreach (var (min, us) in s.Goals) { float gy = Math.Clamp(Y(Math.Min(90, min)), top + dot, low - dot); c.Disc(bx + bw / 2f, gy, dot, us ? 0xffffff : 0x120a1a); if (!us) MidRing(c, bx + bw / 2f, gy, dot, 0xffffff); }
                }
                Say(c, s.Result == 'W' ? "승" : s.Result == 'L' ? "패" : "무", 700, Math.Clamp(step * .6f, 11f, 17f), bx + bw / 2f, low + 8f, 24f, s.Result == 'W' ? MidTone(1) : MidSoft, 1);
            }
            Say(c, "흰 점은 우리 골, 검은 점은 내준 골", 600, 16, right, y + MMain - 28f, 22f, MidSoft, 2);
        }
        private static void MidRing(Canvas c, float x, float y, float r, int ink)
        {
            for (int i = 0; i < 18; i++) { double a = i * Math.PI / 9, b = (i + 1) * Math.PI / 9; c.Stroke(x + r * (float)Math.Cos(a), y + r * (float)Math.Sin(a), x + r * (float)Math.Cos(b), y + r * (float)Math.Sin(b), 1.6f, ink); }
        }

        // 깔끔 화이트: one match of the half-season, its goal picture when there is one, and its ninety minutes.
        private void MidOneMatch(Canvas c, MidCore k, float x, float y, float w, List<Slot> slots)
        {
            float px = x + 24f, pw = w - 48f, ty; bool wide = w >= 1040f;
            Say(c, k.Note ?? "", 600, 18, px, y + 20f, 28f, MidSoft, 0, pw - MidSwitch(k) - 16f);
            void Words(float tx, float at, float room)
            {
                float size = Math.Min(48f, 48f * room / Math.Max(1f, Measure(k.Head ?? "", 800, 48)));
                Say(c, k.Head ?? "", 800, size, tx, at, 60f, MidText, 0, room); Say(c, k.Line ?? "", 600, 19, tx, at + 62f, 28f, MidSoft, 0, room);
            }
            if (k.Photo != null)
            {
                float ph = wide ? 336f : 262f, fw = wide ? Math.Min(ph * 16f / 9f, pw * .58f) : pw;
                Plate(c, px, y + 64f, fw, ph, 14f, MidTile);
                slots.Add(new Slot { Kind = "shot", Id = k.Photo, X = px, Y = y + 64f, W = fw, H = ph });
                if (wide) { Words(px + fw + 34f, y + 150f, pw - fw - 34f); Say(c, k.Score ?? "", 800, 96, px + fw + 32f, y + 256f, 120f, MidTone(1)); }
                else { Words(px, y + 336f, pw - 150f); Say(c, k.Score ?? "", 800, 52, px + pw, y + 336f, 60f, MidTone(1), 2); }
            }
            else
            {
                float side = 170f; bool face = k.Face != null;
                if (face) { MidFace(c, k.Face.Face, k.Face.Letter, px + pw - side - 16f, y + 104f, side, slots); Say(c, k.Face.Name ?? "", 700, 20, px + pw - side / 2f - 16f, y + 284f, 30f, MidText, 1, side + 40f); Say(c, k.Face.Note ?? "", 600, 17, px + pw - side / 2f - 16f, y + 314f, 26f, MidSoft, 1, side + 40f); }
                Say(c, k.Score ?? "", 800, 150, px - 6f, y + 78f, 180f, MidTone(1));
                Words(px, y + 268f, pw - (face ? side + 60f : 0f));
            }
            // the ninety minutes, our goals above the line and theirs below
            ty = y + MMain - 74f; float l = px + 6f, r = px + pw - 6f; float X(float t) => l + (r - l) * Math.Clamp(t, 0f, 90f) / 90f;
            Plate(c, l, ty - 2f, r - l, 4f, 2f, MidLine);
            foreach (int t in new[] { 0, 45, 90 }) { VLine(c, X(t), ty - 8f, 16f, MidSoft); }
            var held = new float[] { -1000f, -1000f };
            foreach (var (min, at, who, us) in k.Goals)
            {
                float gx = X(min); int row = us ? 0 : 1, ink = us ? MidTone(1) : MidSoft; c.Disc(gx, ty, 8f, ink);
                string text = at + "분 " + who; float tw = Measure(text, 700, 16);
                if (tw > 190f) { text = at + "분"; tw = Measure(text, 700, 16); }
                float tx = Math.Clamp(gx - tw / 2f, px, px + pw - tw); if (tx < held[row]) { text = at + "분"; tw = Measure(text, 700, 16); tx = Math.Clamp(gx - tw / 2f, px, px + pw - tw); if (tx < held[row]) continue; }
                held[row] = tx + tw + 12f; Say(c, text, 700, 16, tx, us ? ty - 38f : ty + 13f, 24f, us ? MidText : MidSoft);
            }
        }

        // 야고비 앱: every match, or every wage, one line each.
        private void MidTable(Canvas c, MidCore k, float x, float y, float w, bool wages)
        {
            MidHead(c, k, x, y, w);
            float l = x + 24f, r = x + w - 24f, rw = r - l; int n = Math.Max(1, k.Lines.Length); float top = y + 116f, h = Math.Min(38f, (MMain - 116f - 16f) / n), size = Math.Clamp(h * .72f, 13f, 18f);
            bool wide = rw > 830f;
            // where a column starts, or ends when it is a number
            (float At, int Align, float Room)[] cols = wages
                ? new[] { (0f, 0, rw * .2f), (rw * .22f, 0, rw * .17f), (rw * .405f, 0, rw * .3f), (rw * .82f, 2, 80f), (rw, 2, rw * .16f) }
                : wide ? new[] { (0f, 0, 34f), (44f, 0, 60f), (112f, 0, rw * .23f), (rw * .42f, 1, 70f), (rw * .47f, 0, rw * .24f), (rw - 156f, 2, 100f), (rw - 66f, 2, 80f), (rw, 2, 50f) }
                : new[] { (0f, 0, 34f), (38f, 0, 56f), (98f, 0, rw * .28f), (rw * .485f, 1, 70f), (rw * .54f, 0, rw * .46f - 146f), (rw - 58f, 2, 76f), (-1f, 0, 0f), (rw, 2, 50f) };   // no room for the shots
            for (int i = 0; i < cols.Length && i < k.Cols.Length; i++) if (cols[i].At >= 0f) Say(c, k.Cols[i], 600, 15, l + cols[i].At, y + 86f, 24f, MidSoft, cols[i].Align);
            float widest = 0f; if (wages) foreach (var row in k.Lines) widest = Math.Max(widest, Measure(row.Cells[2] ?? "", 700, size));
            for (int j = 0; j < k.Lines.Length; j++)
            {
                var row = k.Lines[j]; float ry = top + j * h;
                if (row.On) Plate(c, x + 12f, ry, w - 24f, h, 7f, Mix(MidPlate, MidTone(4), .24f)); else HLine(c, l, ry, rw, MidLine);
                for (int i = 0; i < cols.Length && i < row.Cells.Length; i++)
                {
                    var (at, align, room) = cols[i]; if (at < 0f || row.Cells[i] == null) continue;
                    if (wages && i == 2)
                    {
                        float bar = Math.Max(4f, (rw * .415f - 66f - widest) * row.Bar); Plate(c, l + at, ry + h * .3f, bar, h * .4f, 3f, row.On ? MidTone(4) : Mix(MidPlate, MidSoft, .55f));
                        Say(c, row.Cells[i], 700, size, l + at + bar + 9f, ry, h, MidText); continue;
                    }
                    bool strong = wages ? i == 0 || i == 3 : i == 2 || i == 3; bool last = i == row.Cells.Length - 1;
                    int ink = !wages && i == 3 || wages && i == 3 ? row.Tone == 0 ? MidText : MidTone(row.Tone) : last && row.LastTone > 0 ? MidTone(row.LastTone) : strong || row.On ? MidText : MidSoft;
                    Say(c, row.Cells[i], strong ? 800 : 600, size, l + at, ry, h, ink, align, room);
                }
            }
        }

        // 데이터 그래픽 in winter: the starters' mean rating in a place against its best backup.
        private void MidPlaces(Canvas c, MidCore k, float x, float y, float w)
        {
            MidHead(c, k, x, y, w); if (k.Pairs.Length == 0) return;
            double lo = 10, hi = 0; foreach (var p in k.Pairs) foreach (double v in new[] { p.A, p.B }) if (v > 0) { lo = Math.Min(lo, v); hi = Math.Max(hi, v); }
            if (hi <= 0) { lo = 6; hi = 8; }
            lo = Math.Floor(lo * 5 - .3) / 5; hi = Math.Ceiling(hi * 5 + .3) / 5;
            float l = x + 168f, r = x + w - 232f, top = y + 92f, h = Math.Min(52f, (MMain - 92f - 44f) / k.Pairs.Length); float X(double v) => l + (r - l) * (float)((v - lo) / (hi - lo));
            for (double v = lo; v <= hi + .001; v += hi - lo > 1.3 ? .4 : .2) { VLine(c, X(v), top, h * k.Pairs.Length, MidLine); Say(c, v.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture), 600, 15, X(v), y + MMain - 38f, 22f, MidSoft, 1); }
            for (int i = 0; i < k.Pairs.Length; i++)
            {
                var p = k.Pairs[i]; float py = top + h * i, mid = py + h / 2f; bool hot = p.Tone > 0; int ink = hot ? MidUp : Mix(MidSoft, MidText, .3f);
                if (hot) Plate(c, x + 12f, py + 2f, w - 24f, h - 4f, 8f, Mix(MidPlate, MidUp, .2f));
                Say(c, p.Spot, 700, 18, x + 28f, py, h, MidText, 0, 136f);
                if (p.A > 0 && p.B > 0) c.Stroke(X(p.A), mid, X(p.B), mid, 5f, Mix(MidPlate, ink, .55f));
                if (p.B > 0) { c.Disc(X(p.B), mid, 8f, ink); c.Disc(X(p.B), mid, 4.6f, MidPlate); }
                if (p.A > 0) c.Disc(X(p.A), mid, 9f, ink);
                float tx = x + w - 28f, line = Math.Min(22f, h / 2f - 1f), fs = Math.Min(16f, line * .8f);
                Say(c, p.First ?? "", 700, fs, tx, mid - line, line, MidText, 2, 190f); Say(c, p.Second ?? "", 600, fs, tx, mid, line, MidSoft, 2, 190f);
            }
        }

        // 깔끔 화이트 in winter: only the place of the picked job.
        private void MidOnePlace(Canvas c, MidCore k, float x, float y, float w, List<Slot> slots)
        {
            float cx = x + w / 2f, room = w - 80f;
            Say(c, k.Note ?? "", 600, 19, cx, y + 62f, 30f, MidSoft, 1, room);
            Say(c, k.Head ?? "", 800, Math.Min(62f, 62f * room / Math.Max(1f, Measure(k.Head ?? "", 800, 62))), cx, y + 92f, 80f, MidText, 1, room);
            int n = k.Two.Length; float side = 156f, gap = Math.Min(300f, room / Math.Max(1, n)), at = cx - gap * (n - 1) / 2f;
            for (int i = 0; i < n; i++)
            {
                var m = k.Two[i]; float mx = at + gap * i;
                if (i == 0) c.Disc(mx, y + 194f + side / 2f, side / 2f + 5f, MidTone(1));
                MidFace(c, m.Face, m.Letter, mx - side / 2f, y + 194f, side, slots);
                Say(c, m.Name ?? "", 800, 23, mx, y + 358f, 34f, MidText, 1, gap - 16f); Say(c, m.Big ?? "", 800, 30, mx, y + 390f, 42f, i == 0 ? MidTone(1) : MidText, 1, gap - 16f); Say(c, m.Note ?? "", 600, 17, mx, y + 432f, 26f, MidSoft, 1, gap - 16f);
            }
            for (int i = 0; i < k.Facts.Length && i < 2; i++) Say(c, k.Facts[i], i == 0 ? 700 : 600, 18, cx, y + MMain - 68f + i * 27f, 27f, i == 0 ? MidText : MidSoft, 1, room);
        }
    }
}
