using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>board-set-v1 (jacob 12-24 "전부 이대로 만들기"): the cards that used to look alike or said one figure twice. Look = the "board-set-v1" block of picOf()
    /// in live/mod-chatboard.js; a change belongs in both. The crest at the right stays where it is on every one of them.</summary>
    internal sealed partial class BoardArt
    {
        /// <summary>One man: his face at the left, his name over one large figure. At the right up to three more figures, or a second man, or the goals up to a round number.</summary>
        internal sealed class Solo : Card
        {
            internal struct Man { internal string Name, Who, Value, Unit, No; internal bool Hot, Theirs; internal int Shirt; }   // Hot: the figure is a warning; Shirt: the cloth under his number
            internal Man One, Two; internal bool Pair;
            internal Story.Figure[] Cells = Array.Empty<Story.Figure>();
            internal int Goal;             // > 0: so many goals make the round number
            internal override string Stamp { get { string s = "solo|" + Tag + (Large ? "|large" : "") + Say(One) + (Pair ? Say(Two) : "") + "|" + Goal; foreach (var f in Cells) s += "|" + f.Value + f.Name; return s; } }
            private static string Say(Man m) => "|" + m.Name + m.Value + m.Unit + m.No + m.Hot + m.Theirs;

            private const float Gap = 18f;
            private bool Large => Photo != null && !Pair;   // panel-photo-v1: his photo fills the panel at the right, so the words have the whole plate
            private float Text0 => Large ? 16f : 91f;
            private float NameSize => Large ? 18f : 16f;
            private float FigSize => Large ? 42f : 32f;
            private float NameLine => Large ? Line(32f, 22f, 18f) : Line(34f, 20f, 16f);
            private float FigLine => Large ? Line(53f, 42f, 42f) : Line(54f, 34f, 32f);
            private Strip Fig(Man m, Tone tone) => new() { Size = FigSize, Gap = Large ? -1.6f : -.8f, Ink = m.Hot ? tone.Say(0xff9d4d) : tone.Big };
            private float Wide(BoardArt art, Man m) => Math.Max(Math.Min(Large ? 180f : 132f, art.Measure(m.Name, 700, NameSize)), art.Measure(m.Value, 900, FigSize, Large ? -1.6f : -.8f) + 3f + art.Measure(m.Unit, 800, 14.5f));
            private float SecondX(BoardArt art) => End - Wide(art, Two) - 72f;
            private static float CellW(BoardArt art, Story.Figure f) => Math.Max(art.Measure(f.Value, 900, 22f, -.4f), art.Measure(f.Name, 600, 13f));
            private int Fits(BoardArt art, out float left)   // a figure that has no room is left out, the first ones stay
            {
                float from = Text0 + Wide(art, One) + Gap; int n = 0; left = End;
                for (int i = 0; i < Cells.Length; i++) { float w = CellW(art, Cells[i]) + (i > 0 ? 16f : 0f); if (left - w < from) break; left -= w; n++; }
                return n;
            }
            private float DotRoom(BoardArt art) => Math.Min(222f, End - Text0 - Gap - Math.Min(Large ? 180f : 150f, art.Measure(One.Name, 700, NameSize)));   // clear of a long name
            private float DotStep1(BoardArt art) => Math.Min(23f, DotRoom(art) / Goal);
            private float Dot(BoardArt art) => Math.Min(18f, DotStep1(art) * .78f);

            private void Say(BoardArt art, Canvas g, Tone tone, Man m, float x, float room)
            {
                float size = NameSize; string name = art.Fit(m.Name, 700, ref size, room); art.Text(g, name, 700, size, x, NameLine, tone.Ink);
                float end = art.Figure(g, m.Value, Fig(m, tone), x, FigLine); art.Text(g, m.Unit, 800, Large ? 17f : 14.5f, end + 3f, FigLine, tone.Ink);
            }
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                float second = Pair ? SecondX(art) : End; Say(art, g, tone, One, Text0, Pair ? second - 12f - Text0 : Large ? 190f : 150f);
                if (Pair) { Say(art, g, tone, Two, second + 72f, End - second - 72f + 6f); return; }
                if (Goal > 0) { string left = Num(Goal) + "호 골까지 " + Num(Goal - Have) + "골"; art.Text(g, left, 700, 14f, End - art.Measure(left, 700, 14f), Line(70f, 17f, 14f), tone.Soft); return; }
                int n = Fits(art, out float x);
                for (int i = 0; i < n; i++)
                {
                    var f = Cells[i]; float w = CellW(art, f);
                    art.Text(g, f.Value, 900, 22f, x + (w - art.Measure(f.Value, 900, 22f, -.4f)) / 2f, Line(38.5f, 26f, 22f), tone.Ink, -.4f);
                    art.Text(g, f.Name, 600, 13f, x + (w - art.Measure(f.Name, 600, 13f)) / 2f, Line(67.5f, 15f, 13f), tone.Soft); x += w + 16f;
                }
            }
            private int Have => int.TryParse(One.Value, out int n) ? Math.Max(0, Math.Min(Goal, n)) : 0;
            private static Part Face(string id, Man m, float x, int ring, float at) { var p = Portrait(id, m.Who ?? m.Name, x, 30f, 62f, 2.5f, ring, at); p.Shirt = m.No; p.Fill = m.Shirt; return p; }
            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part>(); if (!Large) list.Add(Face("one", One, 16f, One.Theirs ? tone.Theirs : tone.Side3, .1f));
                art.Reels(list, "v", One.Value, null, Fig(One, tone), Text0, FigLine, .15f);
                if (Pair)
                {
                    float x = SecondX(art); list.Add(Face("two", Two, x, tone.Theirs, .25f));
                    art.Reels(list, "w", Two.Value, null, Fig(Two, tone), x + 72f, FigLine, .3f);
                }
                else if (Goal > 0)
                {
                    float d = Dot(art), step = DotStep1(art), x = End - step * (Goal - 1) - d, edge = Math.Max(1.5f, d * .11f); int off = Mix(tone.Plate(.7f), tone.Theirs, .9f);
                    for (int i = 0; i < Goal; i++) list.Add(new Part { Id = "d" + i, Look = Look.Dot, Edge = edge, Ink = i < Have ? tone.Side3 : off, Fill = (i < Have ? tone.Side3 : tone.Plate((x + step * i) / Width)) + 1, Move = Move.Pop, X = x + step * i, Y = 49f - d / 2f, W = d, H = d, At = .2f + .6f * i / Goal, For = .25f });
                }
                return list.ToArray();
            }
        }

        /// <summary>Three men side by side (or two), each with one figure: ours, or three of theirs. Same places as the scorers' race.</summary>
        internal sealed class Trio : Card
        {
            internal struct Man { internal string Name, Who, Value, Unit, No; internal bool Lit; internal int Shirt; }
            internal Man[] Men = Array.Empty<Man>(); internal bool Theirs;
            internal override string Stamp { get { string s = "trio|" + Tag + Theirs; foreach (var m in Men) s += "|" + m.Name + m.Value + m.Unit + m.No + m.Lit; return s; } }
            private const float Left = 10f, RowY = 31f, High = 66f, Text0 = 67f; internal override float Top => RowY; internal override float Foot => RowY + High;
            private float Cell => Men.Length == 2 ? (End - 436f) / 2f + 215.9f : (End - 436f) / 3f + 142.6f; private float Step => Cell + 4f; private float Room => Cell - 71.6f;
            private static readonly float FigLine = Line(RowY + 28f, 28f, 28f);
            private static Strip Fig(Tone tone) => new() { Size = 28f, Gap = -1f, Ink = tone.Big };
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                for (int i = 0; i < Men.Length; i++)
                {
                    var m = Men[i]; float x = Left + Step * i; if (m.Lit) g.Box(x, RowY, Cell, High, tone.Row, tone.Row);
                    float size = 14f; string name = art.Fit(m.Name, 700, ref size, Room); art.Text(g, name, 700, size, x + Text0, Line(RowY + 9f, 18f, size), tone.Ink);
                    float end = art.Figure(g, m.Value, Fig(tone), x + Text0, FigLine), unit = 14f; string said = art.Fit(m.Unit, 800, ref unit, x + Cell - end - 2f);
                    art.Text(g, said, 800, unit, end + 2f, FigLine, tone.Soft);
                }
            }
            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part>();
                for (int i = 0; i < Men.Length; i++)
                {
                    var m = Men[i]; float x = Left + Step * i, at = .1f + .1f * i;
                    var face = Portrait("man" + i, m.Who ?? m.Name, x + 9f, RowY + 8f, 50f, 2.5f, Theirs ? tone.Theirs : tone.Side3, at); face.Shirt = m.No; face.Fill = m.Shirt; list.Add(face);
                    art.Reels(list, "v" + i, m.Value, null, Fig(tone), x + Text0, FigLine, at);
                }
                return list.ToArray();
            }
        }

        /// <summary>Both sides, one bar each. Whole: the two parts of a bar make up the whole; else the second words stand after it.</summary>
        internal sealed class Sides : Card
        {
            internal struct Row { internal string Said, Rest; internal float Part; }
            internal Row[] Rows = Array.Empty<Row>(); internal bool Whole;
            internal override string Stamp { get { string s = "sides|" + Tag + Whole; foreach (var r in Rows) s += "|" + r.Said + r.Rest + Num(r.Part); return s; } }
            private const float X = 52f, H = 26f;
            private float RowY(int i) => 61f - (Rows.Length * 33f - 7f) / 2f + 33f * i;
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                float all = End - X;
                for (int i = 0; i < Rows.Length; i++)
                {
                    var r = Rows[i]; float y = RowY(i), said = art.Measure(r.Said, 800, 15f) + 18f, rest = art.Measure(r.Rest, 700, 15f) + 18f, w = Math.Max(said, Math.Min(all - rest - 3f, (all - 3f) * Math.Max(0f, Math.Min(100f, r.Part)) / 100f));
                    int ink = Under(i == 0 ? tone.Side3 : tone.Theirs, out int words); g.Box(X, y, w, H, ink, ink); art.Text(g, r.Said, 800, 15f, X + 9f, Line(y, H, 15f), words);
                    if (Whole) g.Box(X + w + 3f, y, all - w - 3f, H, tone.Track, tone.Track);
                    art.Text(g, r.Rest, 700, 15f, X + w + 12f, Line(y, H, 15f), Whole ? tone.Ink : tone.Soft);
                }
            }
            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part>(); for (int i = 0; i < Rows.Length; i++) { var c = Crest("side" + i, i == 0, 16f, RowY(i), 26f); c.Move = Move.Pop; c.At = .1f + .12f * i; c.For = .35f; list.Add(c); }
                return list.ToArray();
            }
        }
        /// <summary>A colour that letters can stand on: white ones after it is made darker, dark ones on a very light colour.</summary>
        private static int Under(int ink, out int words)
        {
            words = 0xffffff; if (Light(ink) > .66f) { words = 0x14181f; return ink; }
            int made = ink; for (float part = .06f; part < .7f && Contrast(made, words) < 4.2; part += .06f) made = Mix(ink, 0x000000, part); return made;
        }
        /// <summary>club-col-v1 (jacob 12-24): the stock look in the managed club's colour, same shapes. The other side is grey. The same sums as clubTones() in live/app.js: a change belongs in both.</summary>
        internal static Tone OfClub(int club)
        {
            static int Until(int ink, int to, float by, Func<int, bool> ok) { for (int i = 0; i < 60 && !ok(ink); i++) ink = Mix(ink, to, by); return ink; }
            static bool Near(int a, int b, int far = 90) => Math.Abs((a >> 16) - (b >> 16)) + Math.Abs((a >> 8 & 255) - (b >> 8 & 255)) + Math.Abs((a & 255) - (b & 255)) < far;
            int foe = 0x818a9b, bg = Mix(0x10131b, club, .07f), bg2 = Mix(0x262b36, club, .16f);
            int lit = Until(club, 0xffffff, .06f, c => Contrast(c, bg2) >= 4.5), side = Until(club, 0xffffff, .05f, c => Contrast(c, bg) >= 1.5), field = Until(side, 0x000000, .05f, c => Contrast(c, 0xffffff) >= 3.6);
            lit = Until(lit, 0xffffff, .06f, c => !Near(c, foe) && (Contrast(c, foe) >= 1.6 || !Near(Mix(c, 0x000000, .25f), foe)));
            if (Near(field, foe)) foe = 0x5f6878;
            int own = Until(side, 0xffffff, .05f, c => Contrast(c, bg2) >= 2.4); if (Near(own, foe, 150)) own = lit;   // what is ours in a chart
            int track = Mix(bg2, 0xffffff, .1f), dark = Mix(side, 0x000000, .35f);
            return new Tone { Bg = bg, Bg2 = bg2, Lit = lit, Tag = 0xc9ced8, Soft = 0xc9ced8, Quiet = 0xc9ced8, Axis = 0x98a1b2, Side = dark, Side2 = side, Side3 = own, End = side,
                Ours = lit, Ours2 = Mix(lit, bg, .4f), Theirs = foe, Track = track, Rail = track, Row = Mix(bg2, lit, .2f) };
        }

        internal static double Contrast(int a, int b)
        {
            static double One(int v) { double s = (v & 255) / 255.0; return s <= .04045 ? s / 12.92 : Math.Pow((s + .055) / 1.055, 2.4); }
            static double Lum(int c) => .2126 * One(c >> 16) + .7152 * One(c >> 8) + .0722 * One(c);
            double x = Lum(a) + .05, y = Lum(b) + .05; return x > y ? x / y : y / x;
        }

        /// <summary>The three commonest ways a goal is scored, or let in, each with its share.</summary>
        internal sealed class Ways : Card
        {
            internal struct Row { internal string Name; internal int Part; }
            internal Row[] Rows = Array.Empty<Row>();
            internal override float Top => 25f; internal override float Foot => 95f;   // three rows need air below the name of the card
            internal override string Stamp { get { string s = "ways|" + Tag; foreach (var r in Rows) s += "|" + r.Name + r.Part; return s; } }
            private float NameW(BoardArt art) { float w = 72f; foreach (var r in Rows) w = Math.Max(w, art.Measure(r.Name, 700, 15f)); return Math.Min(120f, w); }
            private static Strip Fig(Tone tone) => new() { Size = 18f, Gap = -.3f, Ink = tone.Ink };
            private float RowY(int i) => 61f - (Rows.Length * 23f - 3f) / 2f + 23f * i;
            private float FigX(BoardArt art, Row r) => End - art.Measure(Num(r.Part) + "%", 900, 18f, -.3f);
            private float Bar(BoardArt art, out float x) { x = 16f + NameW(art) + 14f; return End - 54f - x; }
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                float w = Bar(art, out float x);
                for (int i = 0; i < Rows.Length; i++)
                {
                    float y = RowY(i), size = 15f; string name = art.Fit(Rows[i].Name, 700, ref size, NameW(art)); art.Text(g, name, 700, size, 16f, Line(y, 20f, size), tone.Ink);
                    g.Box(x, y + 5f, w, 10f, tone.Rail, tone.Rail); art.Figure(g, Num(Rows[i].Part) + "%", Fig(tone), FigX(art, Rows[i]), Line(y, 20f, 18f));
                }
            }
            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part>(); float w = Bar(art, out float x);
                for (int i = 0; i < Rows.Length; i++)
                {
                    float y = RowY(i), at = .1f + .12f * i, long1 = w * Math.Max(0, Math.Min(100, Rows[i].Part)) / 100f;
                    if (long1 >= 1f) list.Add(Grows("b" + i, x, y + 5f, long1, 10f, i == 0 ? tone.Side3 : tone.Theirs, Move.Right, at));
                    art.Reels(list, "v" + i, Num(Rows[i].Part) + "%", null, Fig(tone), FigX(art, Rows[i]), Line(y, 20f, 18f), at);
                }
                return list.ToArray();
            }
        }

        /// <summary>board-far-v1: small plates side by side. Up to three, each with a line above its words and a place after them; or the last matches (Five), each result over the club, with its colour below.</summary>
        internal sealed class Plates : Card
        {
            internal struct Cell { internal string Over, Said, After; internal bool Lit; internal char End; }   // End: w, d, l
            internal Cell[] Cells = Array.Empty<Cell>(); internal bool Five;
            internal override string Stamp { get { string s = "plates|" + Tag + Five; foreach (var c in Cells) s += "|" + c.Over + "/" + c.Said + "/" + c.After + c.Lit + c.End; return s; } }
            private const float Left = 12f, RowY = 30f, High = 62f; private float Right => End + 4f;
            private static int Reads(int ink, int ground, int other) => Contrast(ink, ground) >= 4.5 ? ink : other;
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                int n = Math.Max(1, Cells.Length); float gap = Five ? 5f : 7f, w = (Right - Left - gap * (n - 1)) / n;
                for (int i = 0; i < Cells.Length; i++)
                {
                    var c = Cells[i]; float x = Left + (w + gap) * i; int ground = c.Lit ? tone.Row : tone.Track; g.Box(x, RowY, w, High, ground, ground);
                    if (Five)
                    {
                        float under = 13f; string club = art.Fit(c.Over, 600, ref under, w - 6f);
                        art.Text(g, c.Said, 900, 21f, x + (w - art.Measure(c.Said, 900, 21f, -.3f)) / 2f, Line(RowY + 6f, 26f, 21f), tone.Ink, -.3f);
                        art.Text(g, club, 600, under, x + (w - art.Measure(club, 600, under)) / 2f, Line(RowY + 32f, 17f, under), tone.Ink);
                        int end = c.End == 'w' ? 0x3ddc84 : c.End == 'l' ? 0xff5a5f : 0x8f85a3; g.Box(x, RowY + High - 4f, w, 4f, end, end); continue;
                    }
                    // the club has the whole width; when and where stand on the small line above it
                    float room = w - 20f, size = 13.5f, big = 18f, small = 13.5f, after = c.After == "" ? 0f : art.Measure(c.After, 800, small);
                    if (after > 0f) art.Text(g, c.After, 800, small, x + w - 10f - after, Line(RowY + 8f, 18f, small), Reads(tone.Mark, ground, tone.Ink));
                    art.Text(g, art.Fit(c.Over, 600, ref size, room - (after > 0f ? after + 6f : 0f)), 600, size, x + 10f, Line(RowY + 8f, 18f, size), c.Lit ? tone.Ink : Reads(tone.Soft, ground, tone.Ink));
                    string said = art.Fit(c.Said, 800, ref big, room, 14f); art.Text(g, said, 800, big, x + 10f, Line(RowY + 29f, 26f, big), tone.Ink, -.4f);
                }
            }
            internal override Part[] Parts(BoardArt art, Tone tone) => Array.Empty<Part>();
        }

        /// <summary>One or two sums, each under its name (the first is lit), after the opponent's crest when they are the opponent's. At the right one more fact, or two small counts.</summary>
        internal sealed class Sums : Card
        {
            internal struct Sum { internal string Name, Value, Unit; }
            internal Sum[] Rows = Array.Empty<Sum>(); internal bool Theirs; internal string Tail = "", TailName = ""; internal Story.Figure[] Cells = Array.Empty<Story.Figure>();
            internal override float Top => 26f;
            internal override string Stamp { get { string s = "sums|" + Tag + Theirs + "|" + Tail + TailName; foreach (var r in Rows) s += "|" + r.Name + r.Value + r.Unit; foreach (var f in Cells) s += "|" + f.Value + f.Name; return s; } }
            private const float Gap = 16f; private static readonly float FigLine = Line(52f, 36f, 32f);
            private static Strip Fig(Tone tone, int i) => new() { Size = 32f, Gap = -1f, Ink = i == 0 ? tone.Say(0xffc84a) : tone.Big };
            private float X0 => Theirs ? 76f : 16f;
            private static float UnitX(BoardArt art, Sum r) => art.Measure(r.Value, 900, 32f, -1f) + 2f;
            private static float Wide(BoardArt art, Sum r) => Math.Max(art.Measure(r.Name, 600, 14f), UnitX(art, r) + art.Measure(r.Unit, 800, 16f));
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                float x = X0;
                for (int i = 0; i < Rows.Length; i++)
                {
                    var r = Rows[i]; art.Text(g, r.Name, 600, 14f, x, Line(33f, 18f, 14f), tone.Soft); art.Figure(g, r.Value, Fig(tone, i), x, FigLine);
                    art.Text(g, r.Unit, 800, 16f, x + UnitX(art, r), FigLine, Fig(tone, i).Ink); x += Wide(art, r) + Gap;
                }
                if (Tail != "")
                {
                    float size = 17f, room = End - x; if (room < 60f) return;
                    string said = art.Fit(Tail, 800, ref size, room, 13f); art.Text(g, said, 800, size, End - art.Measure(said, 800, size, -.4f), Line(40f, 23f, size), tone.Ink, -.4f);
                    float low = 14f; string more = art.Fit(TailName, 600, ref low, room); art.Text(g, more, 600, low, End - art.Measure(more, 600, low), Line(63f, 18f, low), tone.Soft); return;
                }
                float right = End;
                for (int i = Cells.Length - 1; i >= 0; i--)
                {
                    var f = Cells[i]; float w = Math.Max(art.Measure(f.Value, 900, 22f, -.4f), art.Measure(f.Name, 600, 13f)); if (right - w < x) return;
                    art.Text(g, f.Value, 900, 22f, right - (w + art.Measure(f.Value, 900, 22f, -.4f)) / 2f, Line(38.5f, 26f, 22f), tone.Ink, -.4f);
                    art.Text(g, f.Name, 600, 13f, right - (w + art.Measure(f.Name, 600, 13f)) / 2f, Line(67.5f, 15f, 13f), tone.Soft); right -= w + 16f;
                }
            }
            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part>(); float x = X0; if (Theirs) list.Add(Crest("them", false, 16f, 39f, 44f));
                for (int i = 0; i < Rows.Length; i++) { art.Reels(list, "v" + i, Rows[i].Value, null, Fig(tone, i), x, FigLine, .1f + .12f * i); x += Wide(art, Rows[i]) + Gap; }
                return list.ToArray();
            }
        }

        /// <summary>파울: the count of each side with the yellow cards it has seen.</summary>
        internal sealed class Fouls : Card
        {
            internal string A = "", B = ""; internal int CardsA, CardsB;
            internal override string Stamp => "fouls|" + Tag + "|" + A + "/" + B + "|" + CardsA + "/" + CardsB;
            private static readonly float FigLine = Line(39f, 44f, 42f);
            private static Strip Fig(Tone tone) => new() { Size = 42f, Gap = -1.6f, Ink = tone.Big };
            private const int Yellow = 0xffd23c, Most = 5;
            private static float FigW(BoardArt art, string s) => art.Measure(s, 900, 42f, -1.6f);
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                art.Figure(g, A, Fig(tone), 69f, FigLine); art.Figure(g, B, Fig(tone), (End - 53f) - FigW(art, B), FigLine);
                string mid = CardsA + CardsB > 0 ? "노란 카드" : "아직 카드 없음"; art.Text(g, mid, 600, 14f, (16f + End) / 2f - art.Measure(mid, 600, 14f) / 2f, Line(52.5f, 17f, 14f), tone.Soft);
                if (CardsA > Most) art.Text(g, Num(CardsA), 800, 16f, 69f + FigW(art, A) + 28f, Line(51f, 20f, 16f), tone.Ink);
                if (CardsB > Most) art.Text(g, Num(CardsB), 800, 16f, (End - 53f) - FigW(art, B) - 28f - art.Measure(Num(CardsB), 800, 16f), Line(51f, 20f, 16f), tone.Ink);
            }
            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part> { Crest("us", true, 16f, 40f, 42f), Crest("them", false, End - 42f, 40f, 42f) };
                art.Reels(list, "a", A, null, Fig(tone), 69f, FigLine, .1f); art.Reels(list, "b", B, null, Fig(tone), (End - 53f) - FigW(art, B), FigLine, .1f);
                Cards("ya", CardsA, 69f + FigW(art, A) + 11f, 1f); Cards("yb", CardsB, (End - 53f) - FigW(art, B) - 11f - 13f, -1f);
                return list.ToArray();
                void Cards(string id, int n, float x, float way) { for (int i = 0; i < (n > Most ? 1 : n); i++) list.Add(new Part { Id = id + i, Look = Look.Plain, Ink = tone.Light ? 0xe0a800 : Yellow, Move = Move.Pop, X = x + way * 17f * i, Y = 51f, W = 13f, H = 20f, At = .3f + .08f * i, For = .3f }); }
            }
        }

        /// <summary>막판 주의: what is left of the match, how it stands, and the tired ones.</summary>
        internal sealed class Late : Card
        {
            internal string Left = "", Under1 = "", Head = "", Warn = ""; internal string[] Score = { "0", "0" };
            internal override string Stamp => "late|" + Tag + "|" + Left + Under1 + "|" + Head + "|" + Warn + "|" + Score[0] + ":" + Score[1];
            private static readonly float BigLine = Line(30f, 43f, 42f), ScoreLine = Line(36f, 50f, 46f);
            private static Strip Fig(Tone tone) => new() { Size = 42f, Gap = -1.6f, Ink = tone.Big };
            private static Strip Big1(Tone tone) => new() { Size = 46f, Gap = -1.4f, Ink = tone.Big };
            private static float W(BoardArt art, string s) => art.Measure(s, 900, 46f, -1.4f);
            private float ScoreX(BoardArt art) => End - W(art, Score[0]) - W(art, Score[1]) - 26f;
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                art.Figure(g, Left, Fig(tone), 16f, BigLine); art.Text(g, Under1, 600, 13f, 16f, Line(75f, 16f, 13f), tone.Soft);
                float x = 16f + Math.Max(art.Measure(Left, 900, 42f, -1.6f), art.Measure(Under1, 600, 13f)) + 18f, right = ScoreX(art), room = right - 14f - x, size = 21f, low = 14.5f;
                string head = art.Fit(Head, 800, ref size, room), warn = art.Fit(Warn, 700, ref low, room);
                art.Text(g, head, 800, size, x, warn == "" ? Line(47.5f, 27f, size) : Line(38.5f, 27f, size), tone.Ink, -.4f);
                if (warn != "") art.Text(g, warn, 700, low, x, Line(65.5f, 18f, low), tone.Say(0xff9d4d));
                art.Figure(g, Score[0], Big1(tone), right, ScoreLine); art.Text(g, ":", 800, 30f, right + W(art, Score[0]) + 8f, Line(34f, 50f, 30f), tone.Ink); art.Figure(g, Score[1], Big1(tone), End - W(art, Score[1]), ScoreLine);
            }
            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part>(); float right = ScoreX(art); art.Reels(list, "l", Left, null, Fig(tone), 16f, BigLine, .1f);
                art.Reels(list, "h", Score[0], Score[0], Big1(tone), right, ScoreLine, 0f); art.Reels(list, "w", Score[1], Score[1], Big1(tone), End - W(art, Score[1]), ScoreLine, 0f);
                return list.ToArray();
            }
        }
    }
}
