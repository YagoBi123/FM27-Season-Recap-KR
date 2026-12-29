using System;
using System.Collections.Generic;
using System.Globalization;

namespace SeasonReview
{
    /// <summary>fm-board-v2: the cards that come up most in a match, drawn like the web board. Look = v2(), vsHtml() in live/mod-chatboard.js;
    /// a change belongs in both. Each card carries a crest, a photo or a small graph; words alone never fill one.</summary>
    internal sealed partial class BoardArt
    {
        internal abstract partial class Card
        {
            internal string Tag = "";
            internal string Photo;         // the panel carries this player
            internal bool Major;           // a big moment: the name of the card is lit and a light crosses it once
            internal int Turn = -1, Turns;  // its place among the cards that take turns
            /// <summary>What the still picture depends on.</summary>
            internal abstract string Stamp { get; }
            internal float End = 436f;     // right end of what the card shows
            internal bool Tall; internal float K = 1f;   // board-tall-v1 (BoardArt.Tall.cs)
            internal virtual float Top => 29f; internal virtual float Foot => 94f;   // how high it reaches
            internal abstract void Paint(BoardArt art, Canvas g, Tone tone);
            internal abstract Part[] Parts(BoardArt art, Tone tone);
        }

        /// <summary>The minute is a small picture of its own: it changes far more often than the rest.</summary>
        internal const float MinuteX = 14f; internal static float MinuteY(bool tall) => tall ? 3f : 6f; internal static float MinuteH(bool tall) => tall ? 18f : 22f;
        private static float MinuteLine(Tone tone) => tone.Tall ? 13.7f : 15.2f;   // on the joined plate between the line at the top and the card
        private static float TagSize(Tone tone) => tone.Tall ? 15f : 14f;
        internal Picture Minute(string text, float scale, Tone tone)
        {
            if (BoardLook.Of(tone) is { Id: not null } look) return LeagueMinute(text, scale, tone, look);
            float pad = tone.Chip < 0 ? 0f : 7f; var c = Canvas.Empty(MinuteRoom(text, tone) + 5f, MinuteH(tone.Tall), scale);   // only as wide as its text: the name of the card follows
            if (tone.Wear == "") for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++) c.Put(x, y, tone.Plate((MinuteX * scale + x + .5f) / (Width * scale)), 1f);
            else   // the piece of the dressed plate that lies under it
            {
                var plate = Plate(scale, tone); int left = (int)Math.Round(MinuteX * scale), top = (int)Math.Round(MinuteY(tone.Tall) * scale);
                for (int y = 0; y < c.H; y++) Array.Copy(plate.Px, ((y + top) * plate.W + left) * 4, c.Px, y * c.W * 4, Math.Min(c.W, plate.W - left) * 4);
            }
            if (pad > 0f) c.Box(2f, MinuteLine(tone) - 13.2f, Measure(text, 800, TagSize(tone)) + pad * 2f, 17f, tone.Chip, tone.Chip);
            Text(c, text, 800, TagSize(tone), 2f + pad, MinuteLine(tone), tone.Lit);
            return c.Done();
        }
        /// <summary>Room the minute takes before the name of the card.</summary>
        internal float MinuteRoom(string text, Tone tone) => Measure(text, 800, TagSize(tone)) + (tone.Chip < 0 && BoardLook.Of(tone).Id == null ? 0f : 14f);

        /// <summary>Everything that does not move: plate, name of the card, and what the card itself paints.</summary>
        internal Picture Still(Card c, float scale, Tone tone, string minute)
        {
            if (c is Duel or Table or Grounds && BoardLook.Of(tone) is { Id: not null } look)
            {
                var plate = Canvas.Empty(Width, Height, scale);
                LeaguePage(c, tone, look, minute, plate, null);
                return plate.Done();
            }
            var g = Plate(scale, tone); float x = 16f + MinuteRoom(minute, tone) + 7f;
            float size = TagSize(tone); Text(g, Cut(c.Tag, 700, size, TagEnd(c) - x), 700, size, x, MinuteY(tone.Tall) + MinuteLine(tone), c.Major && tone.Head < 0 ? tone.Mark : tone.Tag);   // the ground never changes (jacob PC 12-23: the whole board turned red)
            if (c.Tall) PaintTall(c, g, scale, tone); else c.Paint(this, g, tone);
            return g.Done();
        }

        private static bool Has(string s) => !string.IsNullOrEmpty(s);
        private static string Num(float v) => v.ToString("0.##", CultureInfo.InvariantCulture);
        private static Part Crest(string id, bool ours, float x, float y, float size) => new() { Id = id, Look = ours ? Look.OurCrest : Look.TheirCrest, Move = Move.None, X = x, Y = y, W = size, H = size };
        private static Part Portrait(string id, string who, float x, float y, float size, float edge, int ring, float at) =>
            new() { Id = id, Look = Look.Man, Face = who, Ink = ring, Edge = edge, Move = Move.Pop, X = x, Y = y, W = size, H = size, At = at, For = .35f };

        /// <summary>경기 기록: one large pair of figures, and up to three smaller ones as two-sided bars.</summary>
        internal sealed class Duel : Card
        {
            internal struct Line { internal string Name, A, B; internal float Share; internal int Side; }   // Share: ours, 0..100. Side 1 ours, 2 theirs: a crest and the words or the last results in A
            internal string A = "", B = "", Us = "", Them = "";
            internal int Lean;             // > 0 ours is the larger one
            internal bool Turned;          // half-side-v1: away from home in the break the home side stands left, like the 전반 요약 page before it
            internal void Turn2Home()
            {
                Turned = true; (A, B, Us, Them, Lean) = (B, A, Them, Us, -Lean);
                for (int i = 0; i < Lines.Length; i++) { ref var l = ref Lines[i]; if (l.Side == 0) { (l.A, l.B) = (l.B, l.A); l.Share = 100f - l.Share; } }
                if (Lines.Length > 1) Array.Sort(Lines, (x, y) => (3 - x.Side) % 3 - (3 - y.Side) % 3);
            }
            internal string UpA, UpB, WasA, WasB;   // by how much a figure rose since this card was last up, and what it was then
            internal Line[] Lines = Array.Empty<Line>();
            internal override string Stamp { get { string s = (Turned ? "duel2|" : "duel|") + Tag + "|" + A + "|" + B + "|" + Us + "|" + Them + "|" + Lean + "|" + UpA + "/" + UpB; foreach (var l in Lines) s += "|" + l.Side + l.Name + l.A + "/" + l.B + "/" + Num(l.Share); return s; } }

            // board-fit-v1: the names of the clubs were cut at 104 also where the right side had room to spare
            private float First(BoardArt art) => Part(art, true);
            private float Second(BoardArt art) => Part(art, false);
            private float Part(BoardArt art, bool ours)
            {
                float a = Math.Max(art.Measure(Steady(A), 900, Lean < 0 ? 28f : 38f, -2f) + art.RiseW(UpA), 22f + art.Measure(Us, 600, 15f)), b = Math.Max(art.Measure(Steady(B), 900, Lean > 0 ? 28f : 38f, -2f) + art.RiseW(UpB), 22f + art.Measure(Them, 600, 15f));
                float room = End - 50f - Need(art), half = Math.Max(104f, room / 2f), one = ours ? a : b, other = ours ? b : a, rise = art.RiseW(ours ? UpA : UpB);
                return Math.Max(52f, Math.Min(Math.Max(104f + rise, room - Math.Min(other, half)), one));
            }
            /// <summary>What the lines at the right cannot do without.</summary>
            private float Need(BoardArt art)
            {
                float need = 0f, names = Names(art);
                foreach (var l in Lines)
                {
                    float w = names + 84f;
                    if (l.Side == 0) { if (l.A != "" || l.B != "") w += 16f + Math.Max(17f, art.Measure(Steady(l.A), 700, 15f)) + Math.Max(17f, art.Measure(Steady(l.B), 700, 15f)); }
                    else { w = 28f; foreach (string raw in l.A.Split('·')) { string part = raw.Trim(); w += Results(part) ? 19f * part.Length + 8f : art.Measure(part, 700, 15f) + 10f; } }
                    need = Math.Max(need, w);
                }
                return need;
            }
            private static bool Results(string part) => part.Length is >= 2 and <= 6 && part.Trim('승', '무', '패').Length == 0;
            private float LinesX(BoardArt art) => 16f + First(art) + 16f + Second(art) + 18f;
            private float Names(BoardArt art) { float w = 0f; foreach (var l in Lines) if (Has(l.Name)) w = Math.Max(w, 8f + Math.Max(28f, art.Measure(l.Name, 600, 15f))); return w; }
            private (float X, float W) Rail(BoardArt art, Line l)
            {
                bool bare = l.A == "" && l.B == ""; float a = bare ? -8f : Math.Max(17f, art.Measure(Steady(l.A), 700, 15f)), b = bare ? -8f : Math.Max(17f, art.Measure(Steady(l.B), 700, 15f)), x = LinesX(art) + Names(art) + a + 8f;
                return (x, End - b - 8f - x);
            }

            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                float x2 = 16f + First(art) + 16f;
                float s1 = Lean < 0 ? 28f : 38f, s2 = Lean > 0 ? 28f : 38f;
                art.Figure(g, A, Fig(s1, Lean < 0, tone), 16f, Line(31f, 42f, s1));
                art.Figure(g, B, Fig(s2, Lean > 0, tone), x2, Line(31f, 42f, s2));
                float us = 15f, them = 15f; string ours = art.Fit(Us, 600, ref us, First(art) - 22f), theirs = art.Fit(Them, 600, ref them, Second(art) - 22f);
                art.Text(g, ours, 600, us, 38f, Line(73f, 18f, 15f), tone.Soft);
                art.Text(g, theirs, 600, them, x2 + 22f, Line(73f, 18f, 15f), tone.Soft);
                for (int i = 0; i < Lines.Length; i++)
                {
                    var l = Lines[i]; float y = Row(i), x = LinesX(art);
                    if (Has(l.Name)) art.Text(g, l.Name, 600, 15f, x, Line(y, 17f, 15f), tone.Soft);
                    if (l.Side > 0) { Said(art, g, l.A, x + 28f, y, End - 28f - x, tone); continue; }
                    var rail = Rail(art, l);
                    art.Text(g, l.A, 700, 15f, rail.X - 8f - art.Measure(l.A, 700, 15f), Line(y, 17f, 15f), tone.Ink);
                    art.Text(g, l.B, 700, 15f, rail.X + rail.W + 8f, Line(y, 17f, 15f), tone.Ink);
                    float thick = Thick(tone); y += 8.5f - thick / 2f; if (Turned) g.Box(rail.X, y, rail.W, thick, tone.Ours, tone.Ours2); else g.Box(rail.X, y, rail.W, thick, tone.Theirs, tone.Theirs);
                }
            }
            // "지난 대결 2–1 · 승무승": words as they are, results as little coloured squares.
            private static void Said(BoardArt art, Canvas g, string text, float x, float y, float room, Tone tone)
            {
                foreach (string raw in text.Split('·'))
                {
                    string part = raw.Trim(); bool form = Results(part);
                    if (!form) { float size = 15f; string words = art.Fit(part, 700, ref size, room); float to = art.Text(g, words, 700, size, x, Line(y, 17f, size), tone.Ink) + 10f; room -= to - x; x = to; continue; }
                    foreach (char ch in part)
                    {
                        if (room < 17f) break;
                        int ink = ch == '승' ? 0x12704c : ch == '무' ? 0x566071 : 0xb12b36; string one = ch.ToString();
                        g.Box(x, y, 17f, 17f, ink, ink);
                        art.Text(g, one, 700, 14f, x + 8.5f - art.Measure(one, 700, 14f) / 2f, y + 8.5f + .356f * 14f, 0xffffff);
                        x += 19f; room -= 19f;
                    }
                    x += 8f; room -= 8f;
                }
            }
            private static Strip Fig(float size, bool quiet, Tone tone) => new() { Size = size, Gap = -2f, Ink = quiet ? tone.Quiet : tone.Big };
            private float Row(int i) => 61f - (Lines.Length * 24f - 7f) / 2f + i * 24f;
            private static float Thick(Tone tone) => tone.Fine ? 5f : 12f;

            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part> { Crest("us", !Turned, 16f, 74f, 16f), Crest("them", Turned, 32f + First(art), 74f, 16f) };
                float s1 = Lean < 0 ? 28f : 38f, s2 = Lean > 0 ? 28f : 38f;
                art.Reels(list, "a", A, WasA, Fig(s1, Lean < 0, tone), 16f, Line(31f, 42f, s1), .1f); art.Reels(list, "b", B, WasB, Fig(s2, Lean > 0, tone), 32f + First(art), Line(31f, 42f, s2), .1f);
                if (UpA != null) list.Add(art.Rising("upa", UpA, 18f + art.Measure(A, 900, s1, -2f), Line(31f, 42f, s1)));
                if (UpB != null) list.Add(art.Rising("upb", UpB, 34f + First(art) + art.Measure(B, 900, s2, -2f), Line(31f, 42f, s2)));
                for (int i = 0; i < Lines.Length; i++)
                {
                    if (Lines[i].Side > 0) { list.Add(Crest("side" + Lines[i].Side, Lines[i].Side == 1, LinesX(art), Row(i) - 1.5f, 20f)); continue; }
                    var rail = Rail(art, Lines[i]); float w = rail.W * Math.Max(0f, Math.Min(100f, Lines[i].Share)) / 100f, thick = Thick(tone), y = Row(i) + 8.5f - thick / 2f; if (w < 1f) continue;
                    list.Add(new Part { Id = "gap" + i, Look = Look.Plain, Ink = tone.Plate(.5f), Move = Move.Right, X = rail.X, Y = y, W = w, H = thick, At = .1f + .08f * i, For = .7f });
                    if (w > 3f) list.Add(new Part { Id = "bar" + i, Look = Turned ? Look.Plain : Look.Bar, Ink = tone.Theirs, Move = Move.Right, X = rail.X, Y = y, W = w - 2f, H = thick, At = .1f + .08f * i, For = .7f });
                }
                return list.ToArray();
            }
        }

        /// <summary>half-fm-v1, 하프타임 요약: both badges, the score, and up to three pairs of figures whose bars grow from the middle.
        /// The home side stands at the left, like FM's scoreboard. Look = cmpHtml() in live/mod-chatboard.js.</summary>
        internal sealed class Half : Card
        {
            internal struct Line { internal string Name, A, B; internal float X, Y; }   // X, Y: the figures as numbers
            internal string[] Score = { "0", "0" };
            internal bool Away;            // we play away: ours are the right-hand ones
            internal Line[] Lines = Array.Empty<Line>();
            internal override string Stamp { get { string s = "half|" + Tag + "|" + Score[0] + ":" + Score[1] + Away; foreach (var l in Lines) s += "|" + l.Name + l.A + "/" + l.B; return s; } }

            private const float FigW = 41f, NameW = 56f;
            private Strip Big(int i, Tone tone) { int.TryParse(Score[i], out int own); int.TryParse(Score[1 - i], out int other); return new Strip { Size = 38f, Gap = -1f, Ink = MatchInk(own >= other ? tone.Big : tone.Quiet, tone.Bg, 3) }; }
            private static Strip Small(bool less, Tone tone) => new() { Size = 18f, Gap = -.5f, Ink = MatchInk(less ? tone.Quiet : tone.Ink, tone.Bg) };
            private float ScoreW(BoardArt art, int i) => Math.Max(30f, art.Measure(Score[i], 900, 38f, -1f));
            private float ScoreX(BoardArt art, int i) => (i == 0 ? 76f : End - ScoreW(art, 1)) + (ScoreW(art, i) - art.Measure(Score[i], 900, 38f, -1f)) / 2f;
            private float Left(BoardArt art) => 92f + ScoreW(art, 0);
            private float Right(BoardArt art) => End - 16f - ScoreW(art, 1);
            private float BarW(BoardArt art) { float name = NameW; foreach (var l in Lines) name = Math.Max(name, art.Measure(l.Name, 700, 13f)); return Math.Max(10f, (Right(art) - Left(art) - name - 2f * FigW - 32f) / 2f); }
            private float Row(int i) => 62.5f - (Lines.Length * 23f - 4f) / 2f + i * 23f;   // clear of the title band
            private float FigureX(BoardArt art, string a) => Left(art) + Math.Max(0f, FigW - art.Measure(a, 900, 18f, -.5f));
            private static readonly float ScoreLine = BoardArt.Line(39f, 44f, 38f);

            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                for (int i = 0; i < 2; i++) art.Figure(g, Score[i], Big(i, tone), ScoreX(art, i), ScoreLine);
                float bar = BarW(art), left = Left(art), right = Right(art), mid = (left + right) / 2f;
                for (int i = 0; i < Lines.Length; i++)
                {
                    var l = Lines[i]; float y = Row(i);
                    art.Figure(g, l.A, Small(l.X < l.Y, tone), FigureX(art, l.A), Line(y, 19f, 18f));
                    art.Figure(g, l.B, Small(l.Y < l.X, tone), right - FigW, Line(y, 19f, 18f));
                    art.BoardWords(g, l.Name, mid - NameW / 2f, y + 9.5f, NameW, 14f, 700, MatchInk(tone.Soft, tone.Bg), 1);
                    g.Box(left + FigW + 8f, y + 4f, bar, 11f, tone.Rail, tone.Rail);
                    g.Box(right - FigW - 8f - bar, y + 4f, bar, 11f, tone.Rail, tone.Rail);
                }
            }

            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part> { Crest("home", !Away, 16f, 39f, 44f) };
                for (int i = 0; i < 2; i++) art.Reels(list, i == 0 ? "h" : "w", Score[i], Score[i], Big(i, tone), ScoreX(art, i), ScoreLine, 0f);
                float bar = BarW(art), left = Left(art) + FigW + 8f, right = Right(art) - FigW - 8f - bar;
                for (int i = 0; i < Lines.Length; i++)
                {
                    var l = Lines[i]; float y = Row(i), top = Math.Max(1f, Math.Max(l.X, l.Y)), a = bar * Math.Max(0f, l.X) / top, b = bar * Math.Max(0f, l.Y) / top;
                    art.Reels(list, "a" + i, l.A, null, Small(l.X < l.Y, tone), FigureX(art, l.A), Line(y, 19f, 18f), .1f);
                    art.Reels(list, "b" + i, l.B, null, Small(l.Y < l.X, tone), Right(art) - FigW, Line(y, 19f, 18f), .1f);
                    if (a >= .5f) list.Add(new Part { Id = "l" + i, Look = Away ? Look.Plain : Look.Back, Ink = tone.Theirs, Move = Move.Left, X = left + bar - a, Y = y + 4f, W = a, H = 11f, At = .1f, For = .7f });
                    if (b >= .5f) list.Add(new Part { Id = "r" + i, Look = Away ? Look.Bar : Look.Plain, Ink = tone.Theirs, Move = Move.Right, X = right, Y = y + 4f, W = b, H = 11f, At = .1f, For = .7f });
                }
                return list.ToArray();
            }
        }

        /// <summary>실시간 순위: our place, and the table around us.</summary>
        internal sealed class Table : Card
        {
            internal struct Team { internal string Place, Name, Points; internal bool Us; internal int Ink; }
            internal string Place = "";
            internal Team[] Teams = Array.Empty<Team>(); internal bool Badges = true;   // every club has its badge, or the list goes by name alone
            internal override string Stamp { get { string s = "table|" + Tag + "|" + Place + Badges; foreach (var t in Teams) s += "|" + t.Place + t.Name + t.Points + t.Us; return s; } }

            private float X(BoardArt art) => 16f + art.Measure(Place, 900, 44f, -2f) + 3f + art.Measure("위", 800, 19f) + 16f;
            private static Strip Fig(Tone tone) => new() { Size = 44f, Gap = -2f, Ink = tone.Big };
            private float ListTop => 61f - Teams.Length * 11f;
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                float x = art.Figure(g, Place, Fig(tone), 16f, Line(37.6f, 44f, 44f));
                art.Text(g, "위", 800, 19f, x + 3f, Line(37.6f, 44f, 44f), tone.Ink);
                x = X(art);
                for (int i = 0; i < Teams.Length; i++)
                {
                    var t = Teams[i]; float y = ListTop + 22f * i, line = Line(y, 22f, 15f), points = End - 8f - art.Measure(t.Points, 900, 15f), name = x + (Badges ? 54f : 30f) + Math.Max(0f, art.Measure(t.Place, 700, 15f) - 12f);
                    if (t.Us) g.Box(x, y, End - x, 22f, tone.Row, tone.Row);
                    art.Text(g, t.Place, 700, 15f, x + 8f, line, tone.Soft);
                    art.Text(g, art.Cut(t.Name, 700, 15f, points - 8f - name), 700, 15f, name, line, tone.Ink);
                    art.Text(g, t.Points, 900, 15f, points, line, tone.Ink);
                }
            }
            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part>(); float x = X(art); art.Reels(list, "p", Place, null, Fig(tone), 16f, Line(37.6f, 44f, 44f), .1f);
                for (int i = 0; Badges && i < Teams.Length; i++) list.Add(new Part { Id = "club" + Teams[i].Name, Look = Teams[i].Us ? Look.OurCrest : Look.Club, Face = Teams[i].Name, Ink = Teams[i].Ink, Move = Move.Pop,
                    X = x + 28f + Math.Max(0f, art.Measure(Teams[i].Place, 700, 15f) - 12f), Y = ListTop + 22f * i + 2f, W = 18f, H = 18f, At = .1f + .08f * i, For = .3f });
                return list.ToArray();
            }
        }

        /// <summary>선수 상태: up to three players, each with a photo, one figure and its bar.</summary>
        internal sealed class Squad : Card
        {
            internal struct Man { internal string Name, Value, Who, Unit, No, Lead; internal float Part; internal int Ink, Shirt; }   // Who: the name his photo is kept under; Part 0..100, below 0 = no bar; Unit, Lead: said small after, before the figure; Ink below 0 = the look's own colour; No, Shirt: his number and its cloth
            internal Man[] Men = Array.Empty<Man>();
            internal Story.Figure[] Cells = Array.Empty<Story.Figure>(); internal string Word;   // for one man alone: what stands at his right
            private const float CellX = 214f;
            private bool Alone => Men.Length == 1 && Cells.Length > 0;
            private bool Large => Alone && Photo != null; private float TextX => Large ? 0f : 54f; private float BarY => Large ? 82f : 79f;   // panel-photo-v1, as in Solo
            private float FigX(BoardArt art, Man m, float x) => m.Lead != null ? x + art.Measure(m.Lead, 700, 12f) + 5f : x;
            internal static int Fitness(float v) => v <= 62f ? 0xff5a5f : v <= 70f ? 0xff9d4d : v <= 80f ? 0xffca52 : 0x4fe09a;
            internal override string Stamp { get { string s = "squad|" + Tag + (Large ? "|large" : ""); foreach (var m in Men) s += "|" + m.Name + m.Value + m.Unit + m.No + m.Ink + m.Lead; foreach (var f in Cells) s += "|" + f.Name + f.Value; return s + Word; } }

            // board-fit-v1: "45+2′ 경고" ran into the next man's photo, "체력 100%" off the plate
            private float FigSize(BoardArt art, Man m)
            {
                float room = Step - 66f - (m.Lead != null ? art.Measure(m.Lead, 700, 12f) + 5f : 0f) - (m.Unit != null ? art.Measure(m.Unit, 700, 13f) + 1f : 0f), wide = art.Measure(m.Value, 900, 19f);
                return Large ? 30f : wide <= room ? 19f : Math.Max(13f, (float)Math.Floor(38f * room / wide) / 2f);
            }
            private Strip Fig(BoardArt art, Man m, Tone tone) => new() { Size = FigSize(art, m), Ink = m.Ink < 0 ? tone.Ink : tone.Say(m.Ink) };
            private float FigLine(Man m) => Large ? Line(50f, 28f, 30f) : m.Unit != null ? Line(53.3f, 19f, 19f) : Line(54f, 22f, 19f);
            private float Step => Alone ? CellX - 16f : (End - 4f) / Math.Max(1, Men.Length);
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                for (int i = 0; i < Men.Length; i++)
                {
                    var m = Men[i]; float x = 16f + i * Step + TextX, w = Step - 12f - TextX;
                    float size = Large ? 17f : 14f; string name = art.Fit(m.Name, 700, ref size, w + 7f); art.Text(g, name, 700, size, x, Large ? Line(31f, 20f, 17f) : Line(36f, 18f, 14f), tone.Ink);
                    if (m.Lead != null) art.Text(g, m.Lead, 700, 12f, x, FigLine(m), tone.Soft);
                    float end = art.Figure(g, m.Value, Fig(art, m, tone), FigX(art, m, x), FigLine(m)); if (m.Unit != null) art.Text(g, m.Unit, 700, 13f, end + 1f, FigLine(m), tone.Soft);
                    if (m.Part >= 0f) g.Box(x, BarY, w, 7f, tone.Track, tone.Track);
                }
                if (!Alone) return;
                float at = CellX + 6f;
                foreach (var f in Cells)
                {
                    float a = art.Measure(f.Value, 800, 17f), b = art.Measure(f.Name, 700, 12f), wide = Math.Max(a, b);
                    if (at + wide > End) break;
                    art.Text(g, f.Value, 800, 17f, at + (wide - a) / 2f, Line(35f, 20f, 17f), tone.Ink);
                    art.Text(g, f.Name, 700, 12f, at + (wide - b) / 2f, Line(55f, 15f, 12f), tone.Soft);
                    at += wide + 14f;
                }
                if (Word != null) { float size = 12f; string word = art.Fit(Word, 700, ref size, End - CellX - 6f, 10.5f); art.Text(g, word, 700, size, CellX + 6f, Line(75f, 15f, 12f), tone.Soft); }
            }
            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part>();
                for (int i = 0; i < Men.Length; i++)
                {
                    var m = Men[i]; float x = 16f + i * Step;
                    var face = Portrait("man" + m.Name, m.Who ?? m.Name, x, 38f, 46f, 2.5f, m.Ink < 0 ? tone.Side3 : m.Ink, .1f + .08f * i); face.Shirt = m.No; face.Fill = m.Shirt; if (!Large) list.Add(face);
                    art.Reels(list, "v" + m.Name, m.Value, null, Fig(art, m, tone), FigX(art, m, x + TextX), FigLine(m), .15f + .08f * i);
                    if (m.Part >= 1f) list.Add(new Part { Id = "fit" + m.Name, Look = Look.Plain, Ink = m.Ink < 0 ? tone.Side3 : m.Ink, Move = Move.Right, X = x + TextX, Y = BarY, W = (Step - 12f - TextX) * Math.Min(100f, m.Part) / 100f, H = 7f, At = .15f + .08f * i, For = .7f });
                }
                return list.ToArray();
            }
        }

        /// <summary>Everything that is said about the match: a figure, a ring or a player at the left, one line and its reason, and at the
        /// right the score over the match's own time line, or up to two figures, or a yellow card.</summary>
        internal sealed class Story : Card
        {
            internal struct Figure { internal string Value, Name; }
            internal string Head = "", Sub = "";
            internal string Big, Unit;                       // a large figure and what it is
            internal float Ring = -1f; internal string InRing = "";
            internal string Who;                             // a player at the left
            internal Figure[] Figures = Array.Empty<Figure>();
            internal bool Booked;
            internal struct Entry { internal string Name, Value; internal bool Lit; internal float Share; }   // Share 0..100 = a bar under it
            internal Entry[] List = Array.Empty<Entry>();
            internal float[] Columns = Array.Empty<float>();  // -100..100, oldest first
            internal string[] Score;                         // home, away; null = no score
            internal bool Home = true;                       // we play at home: our crest is the left one
            internal float Now; internal Goal[] Goals = Array.Empty<Goal>();
            internal override string Stamp
            {
                get
                {
                    string s = "story|" + Tag + "|" + Head + "|" + Sub + "|" + Big + "|" + Unit + "|" + Num(Ring) + InRing + "|" + Who + "|" + Booked + "|" + (Score == null ? "" : Score[0] + ":" + Score[1]) + Major;
                    foreach (var f in Figures) s += "|" + f.Value + f.Name;
                    foreach (var e in List) s += "|" + e.Name + "=" + e.Value + e.Lit; return s + "|" + Columns.Length + Ground;
                }
            }

            private float BigLine => Line(string.IsNullOrEmpty(Unit) ? 38f : 30.1f, 46f, 44f);
            private float ScoreW => !Tall ? 204f : Photo != null ? 164f : 180f; private float ScoreX => End - ScoreW; private float LineX => ScoreX + (Tall ? 0f : 4f); private float LineW => ScoreW - (Tall ? 0f : 8f);
            // board-tall-v1: score and badges a little larger still, and nearer to the top, where only the left side carries the name of the card
            private float ScoreSize => !Tall ? 36f : Photo != null ? 38f : 41f; private float Badge => Tall ? 36f : 32f; private float ScoreMid => Tall ? 46f : 51f; private float BarY => Tall ? 79f : 80f;
            private float ScoreLine => Line(ScoreMid - 20f, 40f, ScoreSize); private float Digit(BoardArt art, int i) => art.Measure(Score[i], 900, ScoreSize, -1f);
            private float Lead(BoardArt art) => Who != null ? 98f : Ring >= 0f ? 88f : Big != null ? 32f + Math.Max(art.Measure(Big, 900, 44f, -2f), art.Measure(Unit ?? "", 600, 13f)) : 16f;
            private bool Lined => Score != null && !Booked && Figures.Length + List.Length + Columns.Length == 0;
            private float Wide(BoardArt art, int i) => Math.Max(art.Measure(Figures[i].Value, 900, 22f, -.4f), art.Measure(Figures[i].Name, 600, 13f));
            private float Side(BoardArt art)
            {
                if (Lined || List.Length + Columns.Length > 0) return ScoreX;
                float x = End; if (Booked) x -= 56f;
                for (int i = 0; i < Figures.Length; i++) x -= Wide(art, i) + (i > 0 ? 14f : 0f);
                return x;
            }

            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                if (Who == null && Ring >= 0f)
                {
                    g.Ring(44f, 61f, 28f, 5.5f, Math.Min(1f, Ring / 100f), tone.Side3, tone.Track);
                    float size = Math.Min(14f, 14f * 40f / Math.Max(1f, art.Measure(InRing, 800, 14f)));
                    art.Text(g, InRing, 800, size, 44f - art.Measure(InRing, 800, size) / 2f, 61f + .356f * size, tone.Ink);
                }
                else if (Who == null && Big != null)
                {
                    bool unit = !string.IsNullOrEmpty(Unit);
                    art.Figure(g, Big, new Strip { Size = 44f, Gap = -2f, Ink = tone.Big }, 16f, BigLine);
                    if (unit) art.Text(g, Unit, 600, 13f, 16f, Line(76.9f, 15f, 13f), tone.Soft);
                }
                float x = Lead(art), side = Side(art);
                art.Saying(g, Head, Sub, x, (side < End ? side - 16f : End) - x, tone, false, Tall);
                if (Lined)
                {
                    float a = Digit(art, 0), left = ScoreLeft(art), line = ScoreLine;
                    art.Figure(g, Score[0], ScoreFig(tone), left + Badge + 8f, line);
                    art.Text(g, ":", 700, 16f, left + Badge + 16f + a, Line(ScoreMid - 9.5f, 19f, 16f), tone.Soft);
                    art.Figure(g, Score[1], ScoreFig(tone), left + Badge + 28.5f + a, line);
                    g.Box(LineX, BarY, LineW, 6f, tone.Track, tone.Track);
                }
                for (int i = 0; i < List.Length; i++)
                {
                    var e = List[i]; float y = ListTop + 22f * i, line = Line(y, 22f, 15f), value = End - 8f - art.Measure(e.Value, 900, 15f);
                    if (e.Lit) g.Box(ScoreX, y, ScoreW, 22f, tone.Row, tone.Row);
                    art.Text(g, art.Cut(e.Name, 700, 15f, value - 10f - ScoreX - 8f), 700, 15f, ScoreX + 8f, line, tone.Ink);
                    art.Text(g, e.Value, 900, 15f, value, line, tone.Ink);
                }
                if (Columns.Length > 0) g.Box(ScoreX, Ground, ScoreW, 1f, tone.Axis, tone.Axis);
                if (List.Length + Columns.Length > 0) return;
                for (int i = 0; i < Figures.Length; i++)
                {
                    float w = Wide(art, i); var f = Figures[i];
                    art.Text(g, f.Value, 900, 22f, side + (w - art.Measure(f.Value, 900, 22f, -.4f)) / 2f, Line(38.5f, 26f, 22f), tone.Ink, -.4f);
                    art.Text(g, f.Name, 600, 13f, side + (w - art.Measure(f.Name, 600, 13f)) / 2f, Line(67.5f, 15f, 13f), tone.Soft);
                    side += w + 14f;
                }
            }
            private Strip ScoreFig(Tone tone) => new() { Size = ScoreSize, Gap = -1f, Ink = tone.Big };
            private float Ground { get { foreach (float v in Columns) if (v < 0f) return 61f; return 88f; } }   // all upwards: the whole height is theirs
            private float ListTop => 61f - List.Length * 11f;
            private float ScoreLeft(BoardArt art) => ScoreX + (ScoreW - (2f * Badge + 36.5f + Digit(art, 0) + Digit(art, 1))) / 2f;

            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part>();
                if (Major) list.Add(Sweep(.45f));
                if (Who != null) list.Add(Portrait("who" + Who, Who, 16f, 28f, 66f, 3f, tone.Side3, .1f));
                else if (Ring < 0f && Big != null) art.Reels(list, "big", Big, null, new Strip { Size = 44f, Gap = -2f, Ink = tone.Big }, 16f, BigLine, .1f);
                if (Booked) list.Add(new Part { Id = "booked", Look = Look.Booking, Move = Move.Pop, X = End - 40f, Y = 37f, W = 40f, H = 48f, At = .25f, For = .4f });
                for (int i = 0; i < List.Length; i++)
                    if (List[i].Share >= 1f) list.Add(new Part { Id = "list" + i, Look = Look.Bar, Move = Move.Right, X = ScoreX, Y = ListTop + 22f * i + 19f, W = ScoreW * Math.Min(100f, List[i].Share) / 100f, H = 3f, At = .1f + .08f * i, For = .7f });
                for (int i = 0; i < Columns.Length; i++)
                {
                    float step = ScoreW / Columns.Length, v = Math.Max(-100f, Math.Min(100f, Columns[i])), ground = Ground, h = 2f + (ground > 61f ? 48f : 28f) * Math.Abs(v) / 100f; if (Math.Abs(v) < 1f) continue;
                    list.Add(new Part { Id = "col" + i, Look = v > 0f ? Look.Ours : Look.Theirs, Move = v > 0f ? Move.Up : Move.Down, X = ScoreX + i * step, Y = v > 0f ? ground - h : ground + 1f, W = step * .8f, H = h, At = BarAt(i, Columns.Length), For = .3f });
                }
                if (!Lined) return list.ToArray();
                float left = ScoreLeft(art), right = left + Badge + 36.5f + Digit(art, 0) + Digit(art, 1), top = Now > 90f ? 120f : 90f;
                art.Reels(list, "h", Score[0], Score[0], ScoreFig(tone), left + Badge + 8f, ScoreLine, 0f);   // stands; a goal while the card is up rolls it
                art.Reels(list, "w", Score[1], Score[1], ScoreFig(tone), left + Badge + 28.5f + Digit(art, 0), ScoreLine, 0f);
                list.Add(Crest("us", Home, left, ScoreMid - Badge / 2f, Badge)); list.Add(Crest("them", !Home, right, ScoreMid - Badge / 2f, Badge));
                float run = LineW * Math.Min(1f, Now / top);
                if (run >= 1f) list.Add(new Part { Id = "clock", Look = Look.Bar, Move = Move.Right, X = LineX, Y = BarY, W = run, H = 6f, At = .1f, For = .7f });
                list.Add(new Part { Id = "half", Look = Look.Plain, Ink = tone.Quiet, Move = Move.None, X = LineX + LineW * 45f / top - 1f, Y = BarY - 2f, W = 2f, H = 10f });
                for (int i = 0; i < Goals.Length; i++)
                {
                    float x = LineX + LineW * Math.Min(.98f, Goals[i].Minute / top), at = .1f + .7f * Math.Min(1f, Goals[i].Minute / Math.Max(1f, Now));
                    list.Add(new Part { Id = "g" + Num(Goals[i].Minute) + i, Look = Look.Dot, Ink = Goals[i].Ours ? tone.Ours : tone.Theirs, Move = Move.Pop, X = x - 6f, Y = BarY - 3f, W = 12f, H = 12f, Edge = 3f, At = at, For = .3f });
                }
                return list.ToArray();
            }
        }

        /// <summary>다른 경기장: up to three games, the ones that touch our place lit.</summary>
        internal sealed class Grounds : Card
        {
            internal struct Game { internal string Home, Score, Away, SayHome, SayAway; internal bool Lit; internal int Ink, Ink2; }
            internal string Head = "다른 경기장", Sub = "";
            internal Game[] Games = Array.Empty<Game>(); internal bool Badges = true;   // as in the table
            internal override string Stamp { get { string s = "grounds|" + Badges + Tag + "|" + Head + "|" + Sub; foreach (var g in Games) s += "|" + g.Home + g.Score + g.Away + g.Lit + g.SayHome + g.SayAway; return s; } }

            // board-tall-v1: the name of the card says it already, so the games have the room of the headline
            private bool Said => Tall && Tag.Contains(Head, StringComparison.Ordinal); private float X => Said ? 132f : 158f; private float Right => End; private float Middle => (X + Right) / 2f;
            private float Step => Said && Games.Length < 3 ? 31f : 22f; private float Mark => Step > 22f ? 20f : 18f; private float Size => Step > 22f ? 16f : 14f;
            private float ListTop => (Said ? 61.5f : 61f) - Games.Length * Step / 2f;
            internal override void Paint(BoardArt art, Canvas g, Tone tone)
            {
                float room = X - 32f, head = Math.Min(20f, 20f * room / Math.Max(1f, art.Measure(Head, 800, 20f, -.4f)));
                if (!Said) art.Text(g, art.Cut(Head, 800, Math.Max(15f, head), room, -.4f), 800, Math.Max(15f, head), 16f, Line(Sub == "" ? 48f : 38.5f, 26f, head), tone.Ink, -.4f);
                float sub = Said ? 17f : 14f; string under = art.Fit(Sub, Said ? 800 : 600, ref sub, room); art.Text(g, under, Said ? 800 : 600, sub, 16f, Said ? Line(51.5f, 20f, sub) : Line(67.5f, 15f, sub), Said ? tone.Ink : MatchInk(tone.Soft, tone.Bg));
                for (int i = 0; i < Games.Length; i++)
                {
                    var m = Games[i]; float y = ListTop + Step * i, line = Line(y, Step, Size), w = art.Measure(m.Score, 900, Size), edge = Badges ? Mark + 12f : 8f, side = Middle - X - w / 2f - 8f - edge;
                    if (m.Lit) g.Box(X, y, Right - X, Step, tone.Row, tone.Row);
                    int ink = MatchInk(tone.Ink, m.Lit ? tone.Row : tone.Bg);
                    art.Text(g, m.Score, 900, Size, Middle - w / 2f, line, ink);
                    float one = Size, two = Size; string home = art.Fit(m.SayHome ?? m.Home, 700, ref one, side), away = art.Fit(m.SayAway ?? m.Away, 700, ref two, side);
                    art.Text(g, home, 700, one, X + edge, line, ink);
                    art.Text(g, away, 700, two, Right - edge - art.Measure(away, 700, two), line, ink);
                }
            }
            internal override Part[] Parts(BoardArt art, Tone tone)
            {
                var list = new List<Part>();
                for (int i = 0; Badges && i < Games.Length; i++) for (int j = 0; j < 2; j++)
                {
                    string club = j == 0 ? Games[i].Home : Games[i].Away;
                    list.Add(new Part { Id = "club" + club, Look = Look.Club, Face = club, Ink = j == 0 ? Games[i].Ink : Games[i].Ink2, Move = Move.Pop, X = j == 0 ? X + 6f : Right - 6f - Mark, Y = ListTop + Step * i + (Step - Mark) / 2f, W = Mark, H = Mark, At = .1f + .08f * i, For = .3f });
                }
                return list.ToArray();
            }
        }

        /// <summary>A figure keeps its unit ("36.75억 원"), and an arrow opens the second line instead of ending the first.</summary>
        private static bool Parts(string text, int at)
        {
            if (text[at - 1] == '→') return false;
            int end = text.IndexOf(' ', at + 1); if (end < 0) end = text.Length;
            bool unit = end - at - 1 <= 2 && text[at + 1] >= '가' && text[at + 1] <= '힣';
            int from = text.LastIndexOf(' ', at - 1) + 1;
            return !(unit && text[from] >= '0' && text[from] <= '9' || unit && text[from] is '£' or '€' or '$');
        }

        /// <summary>Two lines, broken at the space that makes them most even; the second may still be too long.</summary>
        private string[] Break(string text, int weight, float size, float room, float gap)
        {
            int best = -1; float least = 1e9f;
            for (int i = 1; i < text.Length - 1; i++)
            {
                if (text[i] != ' ' || !Parts(text, i)) continue;
                float a = Measure(text.Substring(0, i), weight, size, gap), b = Measure(text.Substring(i + 1), weight, size, gap);
                if (a <= room && Math.Max(a, b) < least) { least = Math.Max(a, b); best = i; }
            }
            return best < 0 ? new[] { Cut(text, weight, size, room, gap), "" } : new[] { text.Substring(0, best), text.Substring(best + 1) };
        }
    }
}
