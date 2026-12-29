using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>board-plus-fm-v1: the cards of boardPlusCards() (live/mod-infm.js) drawn like the web ones (picOf(), aceHtml() in live/mod-chatboard.js; a change
    /// belongs in both). Inside FM they also move where the web stands still: the men of a formation walk to their new places, figures roll,
    /// goals drop on their minute one after the other.</summary>
    internal sealed partial class BoardArt
    {

        // ---- small pictures of their own: a shirt with its number, a count on a photo, the light that crosses a big moment ----

        /// <summary>The shirt a man without a photo shows: the number, on the colour of his club.</summary>
        internal static string ShirtKey(in Part p) => p.Look == Look.Man && !string.IsNullOrEmpty(p.Shirt) ? "s" + p.Shirt + "/" + p.Fill : null;
        private static readonly float[] ShirtLine = { 10f, 6f, 4.5f, 9f, 2.5f, 14.5f, 7f, 16f, 7f, 25f, 22f, 25f, 22f, 16f, 26.5f, 14.5f, 24.5f, 9f, 19f, 6f, 17.3f, 7.5f, 14.5f, 7.9f, 11.7f, 7.5f };
        private Picture Shirt(in Part p, float scale, Tone tone)
        {
            int ink = p.Fill; var c = Canvas.Empty(64f, 64f, scale); c.Round(32f, 32f, 32f, tone.Track);
            const float s = 58f / 29f, o = 3f; var line = new float[ShirtLine.Length]; for (int i = 0; i < line.Length; i++) line[i] = o + ShirtLine[i] * s;
            c.Shape(line, ink);
            Text(c, p.Shirt, 900, 10f * s, 32f - Measure(p.Shirt, 900, 10f * s) / 2f, o + 20.5f * s, Light(ink) > .6f ? 0x14181f : 0xffffff);
            return c.Done();
        }
        private static float Light(int c) => (.299f * (c >> 16 & 255) + .587f * (c >> 8 & 255) + .114f * (c & 255)) / 255f;

        private Picture Badge(in Part p, float scale)
        {
            var c = Canvas.Empty(p.W, p.H, scale); c.Clear = true; c.Disc(p.W / 2f, p.H / 2f, p.W / 2f, 0x1a0628); c.Disc(p.W / 2f, p.H / 2f, p.W / 2f - 1f, 0xffffff); float size = (p.Face.Length > 1 ? 12f : 14f) * p.W / 21f;
            Text(c, p.Face, 900, size, (p.W - Measure(p.Face, 900, size)) / 2f, Line(0f, p.H, size), 0x1a0628);
            return c.Done();
        }

        private const int Up = 0x3ddc84;
        private float RiseW(string by) => string.IsNullOrEmpty(by) ? 0f : Measure(by, 900, 12f) + 13f;
        private Picture Rise(in Part p, float scale, Tone tone)
        {
            int up = tone?.Say(Up) ?? Up;
            var c = Canvas.Empty(p.W, p.H, scale); c.Clear = true; float k = p.H / 14f; c.Shape(new[] { 0f, 11f * k, 4.5f * k, 3f * k, 9f * k, 11f * k }, up);
            Text(c, p.Face, 900, 12f * k, 11f * k, 11.4f * k, up); return c.Done();
        }
        private Part Rising(string id, string by, float x, float baseline) => new() { Id = id, Look = Look.Rise, Face = by, Move = Move.Pop, X = x, Y = baseline - 11.4f, W = RiseW(by), H = 14f, At = .75f, For = .35f };

        internal const float DotStep = 12f;
        /// <summary>Left edge of the first dot; under 0 = no dots on this card. The name of the card is measured with every digit as a 0, so a figure in it that changes does not push the dots.</summary>
        internal float DotX(Card c, Tone tone, string minute)
        {
            if (c.Turns is < 2 or > 8 || c.Turn < 0) return -1f;
            float x = 16f + MinuteRoom(minute, tone) + 7f, size = TagSize(tone); x += Measure(Steady(Cut(c.Tag, 700, size, TagEnd(c) - x)), 700, size) + 8f;
            return x + DotStep * (c.Turns - 1) + 12f > TagEnd(c) ? -1f : x;
        }
        /// <summary>The same text with every digit a 0: what has a place of its own must not move when a figure changes.</summary>
        internal static string Steady(string s) { var made = (s ?? "").ToCharArray(); for (int i = 0; i < made.Length; i++) if (made[i] is >= '0' and <= '9') made[i] = '0'; return new string(made); }
        /// <summary>Which card of how many: small dots after the name of the card. The lit one comes from where the last card's was.</summary>
        internal Part[] Dressed(Card c, Tone tone, string minute)
        {
            if (c is Duel or Table or Grounds && BoardLook.Of(tone) is { Id: not null } look)
            {
                var items = new List<Part>(16);
                LeaguePage(c, tone, look, minute, null, items);
                return items.ToArray();
            }
            var parts = c.Parts(this, tone); if (c.Tall) FitTall(c, parts); float x = DotX(c, tone, minute), y = tone.Tall ? 9.5f : 14f; if (x < 0f) return parts;
            var list = new List<Part>(parts); int under = tone.Head >= 0 ? tone.Head : tone.Plate(x / Width), text = tone.Head >= 0 ? tone.Tag : tone.Ink, dim = Mix(under, text, tone.Head >= 0 ? .45f : .28f), lit = Contrast(tone.Lit, under) >= 3 ? tone.Lit : text;   // on the title band, where the look has one
            for (int i = 0; i < c.Turns; i++) if (i != c.Turn) list.Add(new Part { Id = "turn" + i, Look = Look.Dot, Ink = dim, Fill = dim + 1, Move = Move.None, X = x + DotStep * i + (i > c.Turn ? 7f : 0f), Y = y, W = 5f, H = 5f });
            list.Add(new Part { Id = "here", Look = Look.Dot, Ink = lit, Fill = lit + 1, Move = Move.Glide, X = x + DotStep * c.Turn, Y = y, W = 12f, H = 5f, Dx = c.Turn > 0 ? -DotStep : 0f, At = .15f, For = .4f });
            return list.ToArray();
        }

        private static Picture Tip(in Part p, float scale) { var c = Canvas.Empty(p.W, p.H, scale); c.Clear = true; c.Shape(new[] { 0f, 0f, p.W, p.H / 2f, 0f, p.H }, p.Ink); return c.Done(); }

        private static Picture Glint(in Part p, float scale)
        {
            var c = Canvas.Empty(p.W, p.H, scale); float lean = 30f * scale, half = (c.W - lean) / 2f;
            for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++)
            {
                float mid = half + lean * (1f - (y + .5f) / c.H), far = Clamp(1f - Math.Abs(x + .5f - mid) / half);
                c.Put(x, y, 0xffffff, .3f * far * far);
            }
            return c.Done();
        }
        /// <summary>One light that crosses the card once and ends behind the panel.</summary>
        private static Part Sweep(float at, float to = 470f, float tall = Height) => new() { Id = "glint", Look = Look.Glint, Move = Move.Glide, X = to, Y = 0f, W = 110f, H = tall, Dx = -110f - to, At = at, For = .9f };

        // ---- shared by the cards ----

        /// <summary>One line and its reason. A line that is too long is set smaller, and at last on two lines.</summary>
        private void Saying(Canvas g, string head, string sub, float x, float room, Tone tone, bool beside = false, bool tall = false)
        {
            float size = beside ? 18f : tall ? 22.5f : 21f, half = tall ? 18.5f : 17f;
            while (size > 16f && Measure(head, 800, size, -.4f) > room) size -= .5f;
            var two = Measure(head, 800, size, -.4f) > room ? Break(head, 800, half, room, -.4f) : null;
            if (two != null)
            {
                float top = sub == "" ? 40f : 31f;
                Text(g, two[0], 800, half, x, Line(top, 21f, half), tone.Ink, -.4f);
                if (tall) while (half > 17f && Measure(two[1], 800, half, -.4f) > room) half -= .5f;
                Text(g, Cut(two[1], 800, half, room, -.4f), 800, half, x, Line(top + 21f, 21f, half), tone.Ink, -.4f);
                float low = 13f; if (sub != "") Text(g, Fit(sub, 600, ref low, room), 600, low, x, Line(75f, 17f, low), tone.Soft);
                return;
            }
            float small = 14f; while (small > 13f && Measure(sub, 600, small) > room) small -= .25f;
            if (Measure(sub, 600, small) > room && Break(sub, 600, 13f, room, 0f) is { } said && said[1] != "")
            {   // board-fit-v1: a reason that does not fit on one line takes two, it was cut
                Text(g, head, 800, size, x, Line(34f, 24f, size), tone.Ink, -.4f);
                for (int i = 0; i < 2; i++) Text(g, Cut(said[i].Trim(' ', '·'), 600, 13f, room), 600, 13f, x, Line(60f + 16f * i, 16f, 13f), tone.Soft);
                return;
            }
            Text(g, head, 800, size, x, sub == "" ? Line(47.5f, 27f, size) : beside ? Line(41f, 22f, size) : Line(38.5f, 27f, size), tone.Ink, -.4f);
            if (sub == "") return;
            Text(g, Cut(sub, 600, small, room), 600, small, x, beside ? Line(63f, 18f, small) : Line(65.5f, 18f, small), tone.Soft);
        }

        private static float Whole(float v) => Math.Max(0f, Math.Min(100f, v));
        private static Part Grows(string id, float x, float y, float w, float h, int ink, Move move, float at, float length = .7f) => new() { Id = id, Look = Look.Plain, Ink = ink, Move = move, X = x, Y = y, W = w, H = h, At = at, For = length };

        /// <summary>One pair of figures with its bars, growing out of the middle.</summary>
        internal struct Two { internal string Name; internal int A, B; }
        private void PaintTwo(Canvas g, Two t, float x, float y, float size, float fig, float bar, float gap, float name, float h, Tone tone)
        {
            string a = Num(t.A), b = Num(t.B); float at = x + fig + gap;
            Figure(g, a, Pair(size, t.A < t.B, tone), x + fig - Measure(a, 900, size, -.5f), Line(y, 19f, size));
            g.Box(at, y + 9.5f - h / 2f, bar, h, tone.Rail, tone.Rail); at += bar + gap;
            Text(g, t.Name, 700, 13f, at + (name - Measure(t.Name, 700, 13f)) / 2f, Line(y + 2f, 15f, 13f), tone.Soft); at += name + gap;
            g.Box(at, y + 9.5f - h / 2f, bar, h, tone.Rail, tone.Rail); at += bar + gap;
            Figure(g, b, Pair(size, t.B < t.A, tone), at, Line(y, 19f, size));
        }
        private static Strip Pair(float size, bool less, Tone tone) => new() { Size = size, Gap = -.5f, Ink = less ? tone.Quiet : tone.Ink };
        private void PartsTwo(List<Part> list, string id, Two t, float x, float y, float size, float fig, float bar, float gap, float name, float h, Tone tone, float at)
        {
            string a = Num(t.A), b = Num(t.B); float top = Math.Max(1f, Math.Max(t.A, t.B)), l = bar * t.A / top, r = bar * t.B / top, right = x + fig + 3f * gap + bar + name;
            Reels(list, id + "a", a, null, Pair(size, t.A < t.B, tone), x + fig - Measure(a, 900, size, -.5f), Line(y, 19f, size), at);
            Reels(list, id + "b", b, null, Pair(size, t.B < t.A, tone), right + bar + gap, Line(y, 19f, size), at);
            if (l >= .5f) list.Add(new Part { Id = id + "l", Look = Look.Back, Move = Move.Left, X = x + fig + gap + bar - l, Y = y + 9.5f - h / 2f, W = l, H = h, At = at, For = .7f });
            if (r >= .5f) list.Add(Grows(id + "r", right, y + 9.5f - h / 2f, r, h, tone.Theirs, Move.Right, at));
        }

        /// <summary>에이스 대결: the best rated man of each side, and three figures between them. board-set-v1: large faces, whole names, and the better figure is the bright one.</summary>
        internal sealed class Ace : Card
        {
            internal string A = "", B = "", NameA = "", NameB = "", WhoA, WhoB, NoA, NoB; internal int InkA, InkB, Lean;   // Lean > 0: ours is the better rated one
            internal Two[] Rows = Array.Empty<Two>();
            internal override string Stamp { get { string s = "ace|" + Tag + "|" + Lean + A + NameA + NoA + "|" + B + NameB + NoB; foreach (var r in Rows) s += "|" + r.Name + r.A + "/" + r.B; return s; } }

            private const float LeftX = 88f; private float RightX => End - 72f; private float Most => Tall ? 104f : 88f;
            private static readonly float NameLine = Line(36f, 17f, 14f), MarkLine = Line(54.7f, 30f, 27f);
            private static Strip Mark27(Tone tone, bool less) => new() { Size = 27f, Gap = -.6f, Ink = less ? tone.Quiet : tone.Big };
            private float Wide(BoardArt art, string name, string mark) => Math.Min(Most, Math.Max(art.Measure(name, 700, 14f), art.Measure(mark, 900, 27f, -.6f)));
            private (float Mid, float Half) Mid(BoardArt art)
            {
                float from = LeftX + Wide(art, NameA, A) + 10f, to = RightX - Wide(art, NameB, B) - 10f; return ((from + to) / 2f, Math.Min(62f, (to - from) / 2f));
            }
            private float Row(int i) => 61f - (Rows.Length * 23f - 3f) / 2f + i * 23f;
            private static Strip Fig(Tone tone, int own, int other, bool ours) => new() { Size = 17f, Gap = -.3f, Ink = own < other ? tone.Quiet : ours && own > other ? (tone.Chip < 0 && tone.Head < 0 ? tone.Lit : tone.Big) : tone.Ink };
            private static float FigX(BoardArt art, float mid, float half, string s, bool ours) => mid + (ours ? -1f : 1f) * (half + 22f) / 2f - art.Measure(s, 900, 17f, -.3f) / 2f;   // in the middle between the name of the figure and the edge

            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                float nameA = 14f, nameB = 14f; string first = art.Fit(NameA, 700, ref nameA, Most), name = art.Fit(NameB, 700, ref nameB, Most);
                art.Text(g, first, 700, nameA, LeftX, NameLine, tone.Ink); art.Figure(g, A, Mark27(tone, Lean < 0), LeftX, MarkLine);
                art.Text(g, name, 700, nameB, RightX - art.Measure(name, 700, nameB), NameLine, tone.Ink); art.Figure(g, B, Mark27(tone, Lean > 0), RightX - art.Measure(B, 900, 27f, -.6f), MarkLine);
                var m = Mid(art);
                for (int i = 0; i < Rows.Length; i++)
                {
                    var r = Rows[i]; float y = Row(i), line = Line(y, 20f, 17f); art.Text(g, r.Name, 600, 13f, m.Mid - art.Measure(r.Name, 600, 13f) / 2f, Line(y, 20f, 13f), tone.Soft);
                    art.Figure(g, Num(r.A), Fig(tone, r.A, r.B, true), FigX(art, m.Mid, m.Half, Num(r.A), true), line); art.Figure(g, Num(r.B), Fig(tone, r.B, r.A, false), FigX(art, m.Mid, m.Half, Num(r.B), false), line);
                }
            }
            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var one = Portrait("ours", WhoA ?? NameA, 16f, 30f, 62f, 2.5f, tone.Side3, .1f); one.Shirt = NoA; one.Fill = InkA;
                var two = Portrait("theirs", WhoB ?? "", End - 62f, 30f, 62f, 2.5f, tone.Theirs, .22f); two.Shirt = NoB; two.Fill = InkB;
                var list = new List<Part> { one, two };
                art.Reels(list, "a", A, null, Mark27(tone, Lean < 0), LeftX, MarkLine, .15f); art.Reels(list, "b", B, null, Mark27(tone, Lean > 0), RightX - art.Measure(B, 900, 27f, -.6f), MarkLine, .25f);
                var m = Mid(art);
                for (int i = 0; i < Rows.Length; i++)
                {
                    var r = Rows[i]; float line = Line(Row(i), 20f, 17f), at = .3f + .1f * i;
                    art.Reels(list, "r" + i + "a", Num(r.A), null, Fig(tone, r.A, r.B, true), FigX(art, m.Mid, m.Half, Num(r.A), true), line, at); art.Reels(list, "r" + i + "b", Num(r.B), null, Fig(tone, r.B, r.A, false), FigX(art, m.Mid, m.Half, Num(r.B), false), line, at);
                }
                return list.ToArray();
            }
        }

        /// <summary>득점왕 레이스: our man and his goals at the left, the leader and the man ahead of him at the right. With nobody of ours on
        /// the board the leader stands there, in the colour of the others (race-face-v1: he used to wear ours). The bars run up from nothing, and what was scored today is set on the end of its bar last.</summary>
        internal sealed class Chase : Card
        {
            internal struct Man { internal string Name, Who; internal int Place, Goals, Today; internal bool Ours; }
            internal Man[] Men = Array.Empty<Man>();
            internal override string Stamp { get { string s = "chase|" + Tag; foreach (var m in Men) s += "|" + m.Place + m.Name + m.Goals + "+" + m.Today + m.Ours; return s; } }

            private const float Left = 10f, RowY = 31f, High = 66f, Text0 = 67f; private float Cell => (End - 436f) / 3f + 142.6f; private float Step => Cell + 4f; private float Room => Cell - 71.6f; internal override float Top => RowY; internal override float Foot => RowY + High;   // clear of the title band and the frame of the themes that have one
            private static readonly float NameLine = RowY + 9f, FigLine = Line(RowY + 28f, 28f, 28f);
            private static Strip Fig(Tone tone) => new() { Size = 28f, Gap = -1f, Ink = tone.Big };

            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                for (int i = 0; i < Men.Length; i++)
                {
                    var m = Men[i]; float x = Left + Step * i;
                    if (m.Ours) g.Box(x, RowY, Cell, High, tone.Row, tone.Row);
                    float size = 14f; string name = art.Fit(m.Name, 700, ref size, Room);
                    art.Text(g, name, 700, size, x + Text0, Line(NameLine, 18f, size), m.Ours ? tone.Ink : tone.Quiet);
                    float end = art.Figure(g, Num(m.Goals), Fig(tone), x + Text0, FigLine);
                    art.Text(g, "골", 800, 14f, end + 2f, FigLine, tone.Ink);
                }
            }
            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part>();
                for (int i = 0; i < Men.Length; i++)
                {
                    var m = Men[i]; float x = Left + Step * i, at = .1f + .1f * i; bool now = m.Today > 0 && m.Goals > m.Today;
                    list.Add(Portrait("man" + i, m.Who ?? m.Name, x + 9f, RowY + 8f, 50f, 2.5f, m.Ours ? tone.Side3 : tone.Theirs, at));
                    list.Add(new Part { Id = "n" + i, Look = Look.Badge, Face = Num(m.Place), Move = Move.Pop, X = x + 4f, Y = RowY + 3f, W = 21f, H = 21f, At = at + .2f, For = .3f });
                    art.Reels(list, "v" + i, Num(m.Goals), now ? Num(m.Goals - m.Today) : null, Fig(tone), x + Text0, FigLine, now ? .85f : at);
                }
                return list.ToArray();
            }
        }

        /// <summary>A line and its reason at the left, after a large figure if there is one, and a picture that proves it at the right.</summary>
        internal sealed class Proof : Card
        {
            internal string Head = "", Sub = "", Big, Unit = "";
            internal View Shows;
            internal override string Stamp => "proof|" + Tag + "|" + Head + "|" + Sub + "|" + Big + Unit + "|" + Shows.Stamp;
            private Strip Fig(Tone tone) => new() { Size = 44f, Gap = -2f, Ink = tone.Big };
            private static readonly float BigLine = Line(37.6f, 44f, 44f);
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                float x = 16f;
                if (Big != null)
                {
                    x = art.Figure(g, Big, Fig(tone), 16f, BigLine);
                    if (Unit != "") x = art.Text(g, Unit, 800, 19f, x + 3f, BigLine, tone.Ink);
                    x += 16f;
                }
                art.Saying(g, Head, Sub, x, Shows.X - 16f - x, tone, Unit != "");
                Shows.Paint(art, g, tone);
            }
            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part>(); if (Big != null) art.Reels(list, "big", Big, null, Fig(tone), 16f, BigLine, .1f);
                Shows.Parts(art, list, tone); return list.ToArray();
            }
        }

        /// <summary>The picture of a Proof: from X to the right end of the card.</summary>
        internal abstract class View
        {
            internal float End = 436f; internal abstract float X { get; }
            internal abstract string Stamp { get; }
            internal virtual void Paint(BoardArt art, Canvas g, Tone tone) { }
            internal abstract void Parts(BoardArt art, List<Part> list, Tone tone);
        }

        internal struct Player { internal string Name, Who, Value, Unit, No; internal int Ink; }
        private static Part Photo(string id, Player p, float x, float y, float size, int ring, float at) { var part = Portrait(id, p.Who ?? p.Name, x, y, size, 2.5f, ring, at); part.Shirt = p.No; part.Fill = p.Ink; return part; }

        /// <summary>One man and his figure.</summary>
        internal sealed class OneMan : View
        {
            internal Player Man; internal bool Large; internal override float X => End - (Large ? 84f : 126f); internal override string Stamp => "man" + (Large ? "|large|" : "") + Man.Name + Man.Value + Man.Unit + Man.No;
            private static Strip Fig(Tone tone) => new() { Size = 26f, Ink = tone.Big };
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                float size = 14f; string name = art.Fit(Man.Name, 700, ref size, 72f); art.Text(g, name, 700, size, End - 72f, Line(35.5f, 18f, 14f), tone.Ink);
                art.Text(g, Man.Unit, 700, 17f, art.Figure(g, Man.Value, Fig(tone), End - 72f, Line(54.6f, 26f, 26f)) + 1f, Line(54.6f, 26f, 26f), tone.Soft);
            }
            internal override void Parts(BoardArt art, List<Part> list, Tone tone) { if (!Large) list.Add(Photo("man", Man, X, 38f, 46f, tone.Side3, .15f)); art.Reels(list, "v", Man.Value, null, Fig(tone), End - 72f, Line(54.6f, 26f, 26f), .25f); }
        }

        /// <summary>Up to three men and a count on each.</summary>
        internal sealed class Tally : View
        {
            internal Player[] Men = Array.Empty<Player>(); internal override float X => End + 10f - 58f * Men.Length;
            internal override string Stamp { get { string s = "tally"; foreach (var m in Men) s += "|" + m.Name + m.Value + m.No; return s; } }
            internal override void Parts(BoardArt art, List<Part> list, Tone tone)
            {
                for (int i = 0; i < Men.Length; i++)
                {
                    float x = X + 58f * i; list.Add(Photo("m" + i, Men[i], x, 37f, 48f, tone.Side3, .1f + .1f * i));
                    list.Add(new Part { Id = "n" + i, Look = Look.Badge, Face = Men[i].Value, Move = Move.Pop, X = x + 32f, Y = 68f, W = 21f, H = 21f, At = .35f + .1f * i, For = .3f });
                }
            }
        }

        /// <summary>One or two pairs: before and after.</summary>
        internal sealed class Pairs : View
        {
            internal Two[] Rows = Array.Empty<Two>(); internal override float X => End - 226f;
            internal override string Stamp { get { string s = "pairs"; foreach (var r in Rows) s += "|" + r.Name + r.A + "/" + r.B; return s; } }
            private float Row(int i) => 61f - (Rows.Length * 29f - 5f) / 2f + 29f * i + 2.5f;
            internal override void Paint(BoardArt art, Canvas g, Tone tone) { for (int i = 0; i < Rows.Length; i++) art.PaintTwo(g, Rows[i], X, Row(i), 18f, 22f, 40f, 8f, 70f, 14f, tone); }
            internal override void Parts(BoardArt art, List<Part> list, Tone tone) { for (int i = 0; i < Rows.Length; i++) art.PartsTwo(list, "p" + i, Rows[i], X, Row(i), 18f, 22f, 40f, 8f, 70f, 14f, tone, .15f + .25f * i); }
        }

        /// <summary>The swing of the match in columns, ours upwards, with the minute of a change; what was before it is dim.</summary>
        internal sealed class Swing : View
        {
            internal float[] Values = Array.Empty<float>(); internal int At; internal string Minute = "";
            internal override float X => End - Wide; private const float Wide = 196f;
            internal override string Stamp { get { string s = "swing" + At + Minute; foreach (float v in Values) s += "|" + Num(v); return s; } }
            private float MarkX => X + Wide * At / Math.Max(1, Values.Length) - 3f;
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                g.Box(X, 62f, Wide, 1f, tone.Axis, tone.Axis);
                float w = art.Measure(Minute, 800, 13f), x = MarkX - 5f - w; art.Text(g, Minute, 800, 13f, x < X ? MarkX + 7f : x, Line(26f, 16f, 13f), tone.Mark);
            }
            internal override void Parts(BoardArt art, List<Part> list, Tone tone)
            {
                float top = 1f, step = Wide / Math.Max(1, Values.Length); foreach (float v in Values) top = Math.Max(top, Math.Abs(v));
                for (int i = 0; i < Values.Length; i++)
                {
                    float v = Values[i], h = (float)Math.Round(3f + 25f * Math.Abs(v) / top), at = .1f + (i < At ? .3f * i / Math.Max(1, At) : .75f + .35f * (i - At) / Math.Max(1, Values.Length - At)); if (Math.Abs(v) < .1f) continue;
                    int ink = v > 0f ? tone.Side3 : tone.Theirs; if (i < At) ink = Mix(tone.Plate((X + i * step) / Width), ink, .45f);
                    list.Add(Grows("c" + i, X + i * step, v > 0f ? 62f - h : 63f, step - 3f, h, ink, v > 0f ? Move.Up : Move.Down, at, .3f));
                }
                for (int i = 0; i < 8; i++) list.Add(Grows("d" + i, MarkX, 30f + 8f * i, 2f, 5f, tone.Mark, Move.Down, .5f + .03f * i, .12f));   // the change comes down between before and after
            }
        }

        /// <summary>Two shapes of a side. The men of the second one start from where they stood and walk to their new places.</summary>
        internal sealed class Shapes : View
        {
            internal string From = "", To = ""; internal override float X => End - 222f; internal override string Stamp => "shapes" + From + ">" + To;
            private float Second => End - 96f; private const float Top = 30f;
            private static List<(float X, float Y)> Men(string shape)
            {
                var lines = new List<int> { 1 }; foreach (string part in shape.Split('-')) if (int.TryParse(part, out int n) && n is > 0 and < 8) lines.Add(n);
                var men = new List<(float, float)>();
                for (int i = 0; i < lines.Count; i++) for (int j = 0; j < lines[i]; j++) men.Add((8f + i * 78f / Math.Max(1, lines.Count - 1), 62f * (j + 1) / (lines[i] + 1)));
                return men;
            }
            private static void Pitch(Canvas g, float x, Tone tone)
            {
                int line = Mix(tone.Plate((x + 48f) / Width), tone.Ink, .32f), grass = Mix(tone.Plate((x + 48f) / Width), tone.Ink, .05f);
                g.Box(x, Top, 96f, 62f, grass, grass); Frame(x, Top, 96f, 62f); g.Box(x + 47.5f, Top, 1f, 62f, line, line); Frame(x, Top + 17.5f, 12f, 27f); Frame(x + 84f, Top + 17.5f, 12f, 27f);
                void Frame(float l, float t, float w, float h) { g.Box(l, t, w, 1f, line, line); g.Box(l, t + h - 1f, w, 1f, line, line); g.Box(l, t + 1f, 1f, h - 2f, line, line); g.Box(l + w - 1f, t + 1f, 1f, h - 2f, line, line); }
            }
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                Pitch(g, X, tone); Pitch(g, Second, tone); int dim = Mix(tone.Plate(.43f), tone.Theirs, tone.Light ? .5f : .75f);
                foreach (var m in Men(From)) g.Disc(X + m.X, Top + m.Y, 3.6f, dim);
                float to = Second - 10f; g.Stroke(to - 12f, 61f, to - 1f, 61f, 2.4f, tone.Ink); g.Stroke(to - 5f, 56f, to, 61f, 2.4f, tone.Ink); g.Stroke(to, 61f, to - 5f, 66f, 2.4f, tone.Ink);
            }
            internal override void Parts(BoardArt art, List<Part> list, Tone tone)
            {
                var old = Men(From); var now = Men(To); int ink = Mix(tone.Theirs, tone.Ink, tone.Light ? .35f : .7f);   // the new shape is the strong one on a light ground too
                for (int i = 0; i < now.Count; i++)
                {
                    var was = i < old.Count ? old[i] : now[i];
                    list.Add(new Part { Id = "m" + i, Look = Look.Dot, Ink = ink, Fill = ink + 1, Move = Move.Glide, X = Second + now[i].X - 3.6f, Y = Top + now[i].Y - 3.6f, W = 7.2f, H = 7.2f, Dx = was.X - now[i].X, Dy = was.Y - now[i].Y, At = .55f + .02f * i, For = .75f });
                }
            }
        }

        /// <summary>Rows with a bar each: against the usual figure, or two sums side by side.</summary>
        internal sealed class Rails : View
        {
            internal struct Row { internal string Name, Value; internal float Part, Usual; internal int Crest; }   // Usual below 0 = no mark; Crest 1 ours, 2 theirs, instead of the name
            internal Row[] Rows = Array.Empty<Row>(); internal override float X => End - 210f;
            internal override string Stamp { get { string s = "rails"; foreach (var r in Rows) s += "|" + r.Name + r.Value + "/" + Num(r.Part) + "/" + Num(r.Usual); return s; } }
            private bool Sums => Rows.Length > 0 && Rows[0].Crest > 0;
            private float Step => Sums ? 33f : 24f;
            private float High => Sums ? 26f : 19f;
            private float Thick => Sums ? 14f : 11f;
            private float RowY(int i) => 61f - (Rows.Length * Step - (Step - High)) / 2f + Step * i;
            private float Size => Sums ? 19f : 16f;
            private Strip Fig(Tone tone) => new() { Size = Size, Ink = tone.Ink };
            private float Left => X + (Sums ? 34f : 52f);
            private float Values(BoardArt art) { float w = Sums ? 56f : 26f; foreach (var r in Rows) w = Math.Max(w, art.Measure(r.Value, 900, Size)); return w; }
            private float Rail(BoardArt art) => End - Values(art) - 8f - Left;
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                float rail = Rail(art);
                for (int i = 0; i < Rows.Length; i++)
                {
                    float y = RowY(i); var r = Rows[i]; int track = Mix(tone.Plate(.55f), tone.Ink, .08f);
                    if (!Sums) art.Text(g, r.Name, 600, 13f, X, Line(y, 19f, 13f), tone.Soft);
                    g.Box(Left, y + (High - Thick) / 2f, rail, Thick, track, track);
                    art.Figure(g, r.Value, Fig(tone), End - art.Measure(r.Value, 900, Size), Line(y, High, Size));
                }
            }
            internal override void Parts(BoardArt art, List<Part> list, Tone tone)
            {
                float rail = Rail(art);
                for (int i = 0; i < Rows.Length; i++)
                {
                    float y = RowY(i), at = .15f + .12f * i, w = rail * Whole(Rows[i].Part) / 100f; var r = Rows[i];
                    if (Sums) { var c = Crest("side" + i, r.Crest == 1, X, y, 26f); list.Add(c); }
                    if (w >= 1f) list.Add(Grows("b" + i, Left, y + (High - Thick) / 2f, w, Thick, r.Crest == 2 ? tone.Theirs : tone.Side3, Move.Right, at));
                    if (r.Usual >= 0f) list.Add(Grows("u" + i, Left + rail * Whole(r.Usual) / 100f, y + 1f, 3f, 17f, tone.Mark, Move.Down, at + .55f, .25f));
                    art.Reels(list, "v" + i, r.Value, null, Fig(tone), End - art.Measure(r.Value, 900, Size), Line(y, High, Size), at);
                }
            }
        }

        /// <summary>The last meeting and today up to this minute, goals on their minute.</summary>
        internal sealed class Meeting : View
        {
            internal struct Row { internal string Name, Score; internal Goal[] Goals; }
            internal Row[] Rows = Array.Empty<Row>(); internal float Now; internal override float X => End - 210f;
            internal override string Stamp { get { string s = "meeting" + Num(Now); foreach (var r in Rows) { s += "|" + r.Name + r.Score; foreach (var g in r.Goals) s += "," + Num(g.Minute) + g.Ours; } return s; } }
            private float Left => X + 60f; private const float Rail = 106f;
            private static float RowY(int i) => 35.5f + 29f * i;
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                int track = Mix(tone.Plate(.55f), tone.Ink, .08f);
                for (int i = 0; i < Rows.Length; i++)
                {
                    float y = RowY(i); art.Text(g, Rows[i].Name, 600, 13f, X, Line(y + 3.5f, 15f, 13f), tone.Soft);
                    g.Box(Left, y + 8.5f, Rail, 5f, track, track);
                    art.Text(g, Rows[i].Score, 900, 19f, End - art.Measure(Rows[i].Score, 900, 19f), Line(y, 22f, 19f), tone.Ink);
                }
            }
            internal override void Parts(BoardArt art, List<Part> list, Tone tone)
            {
                for (int i = 0; i < Rows.Length; i++)
                {
                    float y = RowY(i), start = .1f + .35f * i;
                    list.Add(Grows("t" + i, Left, y + 8.5f, Rail * Math.Min(1f, Now / 90f), 5f, i == 0 ? tone.Theirs : Mix(tone.Plate(.5f), tone.Side3, .55f), Move.Right, start));
                    var goals = Rows[i].Goals;
                    for (int j = 0; j < goals.Length; j++)
                        list.Add(new Part { Id = "g" + i + "_" + j, Look = Look.Dot, Edge = 3f, Ink = goals[j].Ours ? tone.Side3 : tone.Theirs, Move = Move.Pop, X = Left + Rail * Math.Min(.97f, goals[j].Minute / 90f) - 6f, Y = y + 4.5f, W = 13f, H = 13f, At = start + .6f * Math.Min(1f, goals[j].Minute / Math.Max(1f, Now)), For = .3f });
                }
            }
        }
    }
}
