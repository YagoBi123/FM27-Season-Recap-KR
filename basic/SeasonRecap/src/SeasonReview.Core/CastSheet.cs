using System;
using System.Collections.Generic;
using System.Globalization;
using static SeasonReview.CastInk;

namespace SeasonReview
{
    /// <summary>cast-lead-v1 (jacob 12-27 "득점 어시 리더", "디자인은 저거랑 최대한 똑같이 하지만 더 업글해서", "기본테마는 처음만든 그 보라색이고"): the look of a list of
    /// the league (scorers, assists, clubs) in each of the four leagues; any other wears the look of the user, at first the purple one. Drawn by us, no mark of a league.</summary>
    internal sealed class CastSheet
    {
        internal int Back, Alt = -1, Ink, Dim, Line, Row, RowTo, RowInk, Head = -1, HeadTo, HeadInk, Tab = -1, TabInk; internal int[] Side; internal float Round;

        internal static CastSheet Of(string id, CastTone c) => id switch
        {
            "epl" => new() { Back = 0xf5f1f8, Ink = 0x37003c, Dim = 0x6c4a74, Line = 0xd8cbdf, Row = 0xa5f5f6, RowTo = 0xc4fff1, RowInk = 0x37003c, HeadInk = 0x37003c, Side = new[] { 0x05e3ff, 0x4a8bff, 0x8a3ff0 }, Round = 9 },
            "liga" => new() { Back = 0xffffff, Alt = 0xf5f3f3, Ink = 0x0f0e1c, Dim = 0x625e6b, Line = 0xdedadb, Row = 0xff4b44, RowTo = 0xff4b44, RowInk = 0x0b0a1a, Head = 0x0b0a1a, HeadTo = 0x0b0a1a, HeadInk = 0xffffff, Tab = 0xff4b44, TabInk = 0x0b0a1a },
            "bund" => new() { Back = 0xececee, Ink = 0x141414, Dim = 0x58595c, Line = 0xc4c5c8, Row = 0xd3010c, RowTo = 0xd3010c, RowInk = 0xffffff, Head = 0x2b2c2e, HeadTo = 0x2b2c2e, HeadInk = 0xffffff },
            "seri" => new() { Back = 0xffffff, Ink = 0x0a1a3c, Dim = 0x53627f, Line = 0xd3deec, Row = 0x1747c8, RowTo = 0x2f66ee, RowInk = 0xffffff, Head = 0x1747c8, HeadTo = 0x2f66ee, HeadInk = 0xffffff },
            // comp-scorers-v1: the cups, in the colours of their own way to the final (CastRun.cs); the others wear the purple one
            "ucl" => new() { Back = 0x050a3a, Ink = 0xffffff, Dim = 0xb6c0f2, Line = 0x232b66, Row = 0x2342ff, RowTo = 0x1a2fd0, RowInk = 0xffffff, Head = 0x0014f1, HeadTo = 0x010d93, HeadInk = 0xffffff, Round = 6 },
            "uel" => new() { Back = 0x101012, Ink = 0xffffff, Dim = 0xb9b9c0, Line = 0x303035, Row = 0xff7a1a, RowTo = 0xff7a1a, RowInk = 0x101012, Head = 0x26262a, HeadTo = 0x26262a, HeadInk = 0xffffff },
            "ecl" => new() { Back = 0x101012, Ink = 0xffffff, Dim = 0xb9b9c0, Line = 0x303035, Row = 0x2fdc6e, RowTo = 0x2fdc6e, RowInk = 0x101012, Head = 0x26262a, HeadTo = 0x26262a, HeadInk = 0xffffff, Round = 8 },
            "fa" => new() { Back = 0xffffff, Ink = 0x14161c, Dim = 0x59606d, Line = 0xdfe1e6, Row = 0xd3221b, RowTo = 0xd3221b, RowInk = 0xffffff, Head = 0xd3221b, HeadTo = 0xd3221b, HeadInk = 0xffffff },
            "lc" => new() { Back = 0x0c1b16, Ink = 0xffffff, Dim = 0xb3c7bd, Line = 0x263a32, Row = 0x2fcf7c, RowTo = 0x2fcf7c, RowInk = 0x0c1b16, Head = 0x0e7a43, HeadTo = 0x0e7a43, HeadInk = 0xffffff, Round = 4 },
            "cdr" => new() { Back = 0x0d1430, Ink = 0xffffff, Dim = 0xb9c0d8, Line = 0x283052, Row = 0xb80f2a, RowTo = 0xb80f2a, RowInk = 0xffffff, Head = 0xb80f2a, HeadTo = 0xb80f2a, HeadInk = 0xffffff },
            "dfb" => new() { Back = 0x012023, Ink = 0xffffff, Dim = 0xa5cbbf, Line = 0x1c3c3d, Row = 0xd2a94e, RowTo = 0xd2a94e, RowInk = 0x012023, Head = 0x034c43, HeadTo = 0x034c43, HeadInk = 0xc3eedd },
            "cit" => new() { Back = 0xffffff, Ink = 0x10231a, Dim = 0x55655a, Line = 0xd8e2dc, Row = 0x0b7a41, RowTo = 0x0b7a41, RowInk = 0xffffff, Head = 0x0b7a41, HeadTo = 0x0b7a41, HeadInk = 0xffffff, Round = 4 },
            _ => new() { Back = CastInk.Mix(c.Deep, c.Main, .5f), Ink = c.Text, Dim = c.Dim, Line = CastInk.Mix(CastInk.Mix(c.Deep, c.Main, .5f), c.Text, .16f), Row = c.From, RowTo = c.To, RowInk = c.On, Head = c.From, HeadTo = c.To, HeadInk = c.On, Round = 9 },
        };
    }

    /// <summary>A card that is a list. It opens as the list was before; then the figure of our row counts, and when its place is another one the row slides past the others
    /// (jacob 12-27 "골수가 올라가면서 애니메이션으로 위로 올라가게").
    /// Rows, in the order they have now: A = place now, C = place before, B = name, W = figure now, X = figure before, V = row before (0 …), On 1 = ours, +2 = the second list, Ink = club colour.</summary>
    internal abstract class CastList : CastTable
    {
        internal const float Wide = 356, High = 26;
        protected const float Top = 38;
        internal string Face;   // our man

        /// <summary>The plate with its head. Returns where the lists begin and how wide they are.</summary>
        protected (float X, float W) Plate(CastInk k, CastSheet l, string what, float x, float y, float h, float e)
        {
            float side = l.Side != null ? 38 : 0, x0 = x + side, w = Wide - side; bool logo = Has.Contains("#l");
            k.Card(14, y, Wide, h); k.Box(x, y, Wide, h, l.Round, l.Back, e);
            if (l.Side != null)
            {
                const int n = 28; float one = h / n;
                for (int i = 0; i < n; i++) { float q = i / (n - 1f); k.Box(x, y + i * one, side, one + (i < n - 1 ? .7f : 0), i == 0 ? l.Round : 0, 0, 0, i == n - 1 ? l.Round : 0, q < .5f ? Mix(l.Side[0], l.Side[1], q * 2) : Mix(l.Side[1], l.Side[2], q * 2 - 1), e); }
                if (logo) k.Show("#l", x + 3, y + h / 2 - 16, 32, 32, 0, e);
            }
            if (l.Head >= 0) { if (l.Head == l.HeadTo) k.Box(x0, y, w, Top, l.Round, l.Round, 0, 0, l.Head, e); else k.Band(x0, y, w, Top, l.Round, false, l.Head, l.HeadTo, e); }
            float at = x0 + 12; if (logo && l.Side == null) { k.Show("#l", x0 + 7, y + 4, 30, 30, 0, e); at = x0 + 45; }
            float wide = Em(what) * 16, tail = l.Tab >= 0 ? wide + 34 : wide + 12;
            if (l.Tab >= 0) k.Box(x0 + w - tail, y, tail, Top, 0, l.Round, 0, 0, l.Tab, e);
            k.Say(what, l.Tab >= 0 ? x0 + w - tail + 17 : x0 + w - tail, y + Top / 2, wide, 16, l.Tab >= 0 ? l.TabInk : l.HeadInk, e, 1);
            k.Say(S.Tag.Length > 0 ? S.Tag : "리그", at, y + Top / 2, x0 + w - tail - at - 10, 18, l.HeadInk, e);
            return (x0, w);
        }

        /// <summary>The lines. from: when the figure of ours begins to count. Returns their foot.</summary>
        protected float Rows(CastInk k, CastSheet l, float x, float y, float w, float mine, string face, float t, float from, float e)
        {
            var all = S.Rows; int n = all.Count, us = all.FindIndex(r => r.On == 1);
            float m = Smooth(Seg(t, from + .75f, .8f)), more = us < 0 ? 0 : mine - High;
            float Now(int i) { float old = Math.Clamp((float)all[i].V, 0, n - 1); return old + (i - old) * m; }
            float ours = us < 0 ? n : Now(us);
            for (int pass = 0; pass < 2; pass++)
                for (int i = 0; i < n; i++)
                {
                    var r = all[i]; bool me = i == us; if (me != (pass == 1)) continue;   // ours on top when two change places
                    float at = y + Now(i) * High + (me ? 0 : more * Clamp(Now(i) - ours, 0, 1)), tall = me ? mine : High, mid = at + tall / 2; int ink = me ? l.RowInk : l.Ink;
                    float a = me || us < 0 ? e : e * Clamp((Math.Abs(mid - (y + ours * High + mine / 2)) - 14) / 16, 0, 1);   // words lie over every shape: a line that ours passes is gone for that moment
                    if (!me)
                    {
                        if (l.Alt >= 0 && i % 2 == 1) k.Box(x, at, w, tall, 0, l.Alt, e);
                        if (i < n - 1) k.Box(x + 8, at + tall - 1, w - 16, 1, 0, l.Line, a);
                    }
                    else if (l.Row == l.RowTo) k.Box(x, at, w, tall, 0, l.Row, e); else k.Field(x, at, w, tall, 0, 0, l.Row, l.RowTo, e);
                    if (me) { k.Box(x, at - 1, w, 2, 0, l.Back, e); k.Box(x, at + tall - 1, w, 2, 0, l.Back, e); }   // never one field with the head
                    Turn(k, r.C.Length > 0 && r.C != r.A ? r.C : "", r.A, x + 3, mid, 32, me ? 19 : 15.5f, ink, a, m, 0);
                    float name = x + 72;
                    if (me && face != null) { k.Dot(x + 56, mid, 19, l.RowInk, a); k.Show(face, x + 38, mid - 18, 36, 36, 18, a); name = x + 82; }
                    else Crest(k, me && Has.Contains("#u") ? "#u" : "#" + Key(i), r.B, r.Ink, x + 52, mid, me ? 30 : 20, a, t);
                    float value = me ? 46 : 40, right = x + w - 12; int moved = me ? PlaceOf(r.C) - PlaceOf(r.A) : 0;
                    float chip = moved != 0 ? 46 : 0, room = right - value - name - chip - 4, size = me ? 17.5f : 16; k.Say(r.B, name, mid, room, size, ink, a);
                    if (me && !double.IsNaN(r.X) && r.X != r.W) Count(k, r.X, r.W, right - value, mid, value, 24, ink, a, t, from); else Count(k, double.IsNaN(r.X) ? r.W : r.X, r.W, right - value, mid, value, me ? 24 : 16.5f, ink, a, t, from);
                    if (moved != 0)
                    {
                        float b = Ease(t, from + 1.5f, .3f), bx = name + Math.Min(Em(r.B) * size, room) + 7, by = mid; bool up = moved > 0; int mark = up ? 0x096335 : 0xb3263a;
                        int paper = Contrast(0xffffff, l.Row) < 1.25 ? 0xe4f3ea : 0xffffff;
                        k.Box(bx, by - 9.5f, 38, 19, 5, paper, b * a); k.Start(); k.To(bx + 6, by + (up ? 5 : -5)); k.To(bx + 12, by + (up ? -5 : 5)); k.To(bx + 18, by + (up ? 5 : -5)); k.Fill(mark, b * a); k.Say(Math.Abs(moved).ToString(CultureInfo.InvariantCulture), bx + 18, by, 18, 14, mark, b * a, 0);
                    }
                }
            return y + n * High + more;
        }

        internal const string Keys = "0123456789ab";
        private static string Key(int row) => row < Keys.Length ? Keys.Substring(row, 1) : "-";
        private static int PlaceOf(string text) => int.TryParse(text, NumberStyles.None, CultureInfo.InvariantCulture, out int n) ? n : 0;
        private static string Text(double v) => ((int)Math.Round(v)).ToString(CultureInfo.InvariantCulture);
        private static float Smooth(float q) => q * q * (3 - 2 * q);

        // The old one goes up and out, the new one comes from below.
        private static void Turn(CastInk k, string was, string now, float x, float mid, float w, float size, int rgb, float a, float q, int align)
        {
            if (was.Length == 0) { k.Say(now, x, mid, w, size, rgb, a, align); return; }
            float drop = size * .55f; if (q < 1) k.Say(was, x, mid - drop * q, w, size, rgb, a * Clamp(1 - q * 1.7f, 0, 1), align); k.Say(now, x, mid + drop * (1 - q), w, size, rgb, a * Clamp(q * 1.7f - .7f, 0, 1), align);
        }
        private static void Count(CastInk k, double from, double to, float x, float mid, float w, float size, int rgb, float a, float t, float at)
        {
            int n = (int)Math.Round(Math.Abs(to - from)), way = to > from ? 1 : -1; if (n == 0) { k.Say(Text(to), x, mid, w, size, rgb, a, 1); return; }
            float p = Seg(t, at, .7f) * n; int done = Math.Min(n - 1, (int)p); double was = from + way * done;   // one after the other, also for the two points of a win
            Turn(k, Text(was), Text(was + way), x, mid, w, size, rgb, a, Smooth(Clamp(p - done, 0, 1)), 1);
        }
    }

    /// <summary>45. 득점 순위: after a goal of ours, once GOAL, the film and the scorer card are gone. Title = our scorer. The scorers alone, without the assists (jacob 12-27 "도움까지나오니까 정신없네").</summary>
    internal sealed class CastLead : CastList
    {
        private CastTone _tone;
        private CastSheet _sheet;
        private CastSheet Sheet(CastTone c)
        {
            if (_sheet != null && _tone == c) return _sheet;
            _tone = c;
            return _sheet = !c.Bound ? CastSheet.Of(S.League, c) : new CastSheet {
                Back = c.Deep, Ink = c.Text, Dim = c.Dim, Round = c.Radius,
                Line = c.Stroke >= 0 ? c.Stroke : Mix(c.Deep, c.Text, .18f),
                Row = c.Row, RowTo = c.Row, RowInk = c.RowInk,
                Head = c.From, HeadTo = c.To, HeadInk = c.On };
        }
        private const float Mine = 42;
        internal const float Tallest = Top + 4 * High + Mine - High + 6; internal const double Shortest = 3.7;
        internal bool WithGoal;   // lead-with-goal-v1: up beside the GOAL, never longer than it
        internal CastLead(CastStore.Show s) { Kind = "lead"; S = s; Length = 5.6f; }
        internal override float Still => 3f;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            GoalFade(k, t);
            var l = Sheet(c); float h = Top + S.Rows.Count * High + (S.Rows.Exists(r => r.On == 1) ? Mine - High : 0) + 6, e = Ease(t, 0, .42f), x = 14 - 40 * (1 - e), y = 620 - h;
            if (c.Stroke >= 0) k.Box(x - 1, y - 1, Wide + 2, h + 2, l.Round + 1, c.Stroke, e);
            var (x0, w) = Plate(k, l, "득점 순위", x, y, h, e);
            Rows(k, l, x0, y + Top, w, Mine, Face, t, .075f, e);
        }
    }

    /// <summary>9. 추격 순위 탑, now "실시간 순위": our line and the clubs around it, as they were and as they are if it ends like this. Tag = the name of the league.</summary>
    internal sealed class CastTower : CastList
    {
        internal CastTower() { Kind = "tower"; Length = 7f; }
        internal override string Rests => "rank"; internal override float Still => 3.2f;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float mine = 42, foot = 30; var l = CastSheet.Of(S.League, c); bool note = S.Note.Length > 0;
            float h = Top + S.Rows.Count * High + (S.Rows.Exists(r => r.On == 1) ? mine - High : 0) + (note ? foot : 6), e = Ease(t, 0, .35f), x = 14 - 40 * (1 - e), y = 620 - h;
            var (x0, w) = Plate(k, l, "실시간 순위", x, y, h, e); float at = Rows(k, l, x0, y + Top, w, mine, null, t, .9f, e);
            if (note) k.Say(S.Note, x0 + 12, at + foot / 2, w - 24, 15, l.Dim, Ease(t, 2.3f, .4f));
        }
    }
}
