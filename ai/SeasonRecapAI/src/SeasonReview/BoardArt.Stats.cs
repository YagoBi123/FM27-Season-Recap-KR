using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>stats-sheet-v1 (jacob 12-25 00:33 KST "B로 전부"): 경기 기록 as one sheet: the minute and one sentence, ours and theirs, the last 15 minutes beside the totals,
    /// the flow in five-minute bars and what happened since the last change of tactics. What is not known is left out, never a dash.
    /// System only: it is painted on a worker.</summary>
    internal sealed partial class BoardArt
    {
        internal sealed class Sheet1
        {
            internal const float W = 400f, Head = Line1.H;
            private const float Side = 16f, Top = 8f, Caps = 24f, RowH = 31f, Item = 78f, FlowTop = 8f, FlowCap = 20f, FlowH = 56f, NoteH = 38f;
            /// <summary>Us2/Them2: the last 15 minutes, empty where nobody can say (a share of the ball has no last 15 minutes).</summary>
            internal struct Row { internal string Name, Us, Them, Us2, Them2; }

            internal string Tab = "", Say = "", Span = "";
            internal readonly List<Row> Rows = new();
            /// <summary>-100..100, five minutes a bar; Mark = the bar before which the tactics changed, 0 = none.</summary>
            internal float[] Bars = Array.Empty<float>(); internal int Mark;
            internal readonly Line1 Note = new();

            internal bool Recent => Span != "" && Rows.Exists(r => !string.IsNullOrEmpty(r.Us2));
            private bool HasFlow { get { if (Bars.Length < 3) return false; foreach (float b in Bars) if (b != 0f) return true; return false; } }
            internal float Tall => Head + (Rows.Count > 0 ? Top + Caps + RowH * Rows.Count + 6f : 0f) + (HasFlow ? FlowTop + FlowCap + FlowH : 0f) + (Note.Under.Count > 0 ? NoteH : HasFlow ? 12f : 4f);
            private string _stamp;
            internal string Stamp
            {
                get
                {
                    if (_stamp != null) return _stamp; string s = "sheet|" + Tab + "|" + Say + "|" + Span + "|" + Mark;
                    foreach (var r in Rows) s += "|" + r.Name + "," + r.Us + "," + r.Them + "," + r.Us2 + "," + r.Them2;
                    foreach (float b in Bars) s += "," + (int)b;
                    foreach (var b in Note.Under) s += "|" + b.Text; return _stamp = s;
                }
            }
            internal bool Can(BoardArt art)
            {
                if (!art.Can(Tab) || !art.Can(Say) || !art.Can(Span)) return false;
                foreach (var r in Rows) if (!art.Can(r.Name + r.Us + r.Them + r.Us2 + r.Them2)) return false;
                foreach (var b in Note.Under) if (!art.Can(b.Text)) { Note.Under.Clear(); break; }
                return true;
            }

            internal Picture Paint(BoardArt art, float scale, Tone tone)
            {
                var d = LineDress.Of(tone); var t = tone.Bare(); float full = Tall; var c = Canvas.Empty(W, full, scale); float round = Math.Min(t.Round, Head / 2f) * scale;
                for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++) { float cover = Corner(x, y, c.W, c.H, round); if (cover > 0f) c.Put(x, y, t.Plate((x + .5f) / c.W), cover); }
                if (t.Wear is not ("" or "crst")) Cloth(c, t, Head - 1f);
                Banner(art, c, W, Tab, Say, t, d);
                int well = Mix(t.Plate(.6f), d.Soft, t.Light ? .16f : .12f), foe = Mix(d.Foe, t.Ink, .3f);
                float at = Head + Top; bool recent = Recent;
                float fr = recent ? (W - 2 * Side - Item) / 4f : (W - 2 * Side - Item) / 2f, us = Side + fr / 2f, item = Side + fr + Item / 2f, them = Side + fr + Item + fr / 2f, wellX = Side + 2 * fr + Item, wellW = 2 * fr;
                void Mid(string text, int weight, float size, float x, float top, float high, int ink) { if (!string.IsNullOrEmpty(text)) art.Text(c, text, weight, size, x - art.Measure(text, weight, size) / 2f, Line(top, high, size), ink); }
                if (Rows.Count > 0)
                {
                    if (recent)
                    {
                        int last = Rows.FindLastIndex(r => !string.IsNullOrEmpty(r.Us2));
                        c.Box(wellX, at, wellW, Caps + RowH * (last + 1) + 4f, well, well); Mid(Span, 600, 13f, wellX + wellW / 2f, at, Caps, d.Soft);
                    }
                    Mid("우리", 600, 13f, us, at, Caps, d.Soft); Mid("상대", 600, 13f, them, at, Caps, d.Soft); at += Caps;
                    foreach (var r in Rows)
                    {
                        Mid(r.Us, 820, 18f, us, at, RowH, t.Ink); Mid(r.Name, 600, 14f, item, at, RowH, d.Soft); Mid(r.Them, 820, 18f, them, at, RowH, foe);
                        if (recent) { Mid(r.Us2, 820, 18f, wellX + wellW * .25f, at, RowH, t.Ink); Mid(r.Them2, 820, 18f, wellX + wellW * .75f, at, RowH, foe); }
                        at += RowH;
                    }
                    at += 6f;
                }
                if (HasFlow)
                {
                    at += FlowTop; const string Cap = "5분마다 흐름, 위쪽이 우리"; if (art.Can(Cap)) art.Text(c, Cap, 600, 13f, Side, Line(at, FlowCap, 13f), d.Soft); at += FlowCap;
                    int n = Bars.Length; float room = W - 2 * Side, step = Math.Min(room / n, 30f), wide = step - 3f, mid = at + FlowH / 2f, half = FlowH / 2f - 2f;
                    c.Box(Side, mid - .5f, step * n - 3f, 1f, d.Off, d.Off);
                    for (int i = 0; i < n; i++)
                    {
                        float high = Math.Min(1f, Math.Abs(Bars[i]) / 100f) * half; if (high < 1f) continue;
                        int ink = Bars[i] > 0f ? d.Hot : t.Theirs; c.Box(Side + i * step, Bars[i] > 0f ? mid - high : mid, wide, high, ink, ink);
                    }
                    if (Mark > 0 && Mark < n) c.Box(Side + Mark * step - 2.5f, at, 2f, FlowH, t.Ink, t.Ink);
                    at += FlowH;
                }
                if (Note.Under.Count > 0)
                {
                    float x = Side; foreach (var b in Note.Under) { x += b.Gap; art.Text(c, b.Text, b.Weight, b.Size, x, Line(at, NoteH, b.Size), b.Tint == Line1.Tint.Ink ? t.Ink : d.Soft); x += art.Measure(b.Text, b.Weight, b.Size); }
                }
                if (t.Wear != "") Edge(c, 0f, t, full, W);
                return c.Done();
            }
        }

        /// <summary>The first row of a sheet: the leaning tab, then one sentence. `end` = room kept free at the right.</summary>
        private static void Banner(BoardArt art, Canvas c, float wide, string tab, string say, Tone t, LineDress d, float end = 14f)
        {
            float at = 14f;
            if (tab != "")
            {
                float w = Math.Max(78f, art.Measure(tab, 850, 18f) + 34f); Line1.Slab(c, 0f, w, 0f, d.Slant, d.Tab, d.Tab2);
                art.Text(c, tab, 850, 18f, (w - d.Slant * .8f - art.Measure(tab, 850, 18f)) / 2f, Line(0f, Line1.H, 18f), d.TabInk); at += w;
            }
            float size = 18f; string cut = art.Fit(say, 800, ref size, wide - at - end, 14f); art.Text(c, cut, 800, size, at, Line(0f, Line1.H, size), t.Ink);
        }

        /// <summary>The first row alone, for a sheet whose body is not a picture (선수 기록): square at the foot.</summary>
        internal sealed class Head1
        {
            internal string Tab = "", Say = ""; internal float W = 430f; internal const float H = Line1.H;
            internal string Stamp => "head|" + Tab + "|" + Say + "|" + (int)W;
            internal bool Can(BoardArt art) => art.Can(Tab) && art.Can(Say);
            internal Picture Paint(BoardArt art, float scale, Tone tone)
            {
                var d = LineDress.Of(tone); var t = tone.Bare(); var c = Canvas.Empty(W, H, scale);
                for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++) c.Put(x, y, t.Plate((x + .5f) / c.W), 1f);
                if (t.Wear is not ("" or "crst")) Cloth(c, t, H - 1f);
                Banner(art, c, W, Tab, Say, t, d); return c.Done();
            }
        }
    }
}
