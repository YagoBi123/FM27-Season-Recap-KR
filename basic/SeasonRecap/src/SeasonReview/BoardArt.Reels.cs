using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>fm-reel-v1 (jacob 12-23 '세세한 에니메이션 잘 넣어줘'): large figures roll like a counter. One strip of digits per letter size and
    /// colour is painted once; every digit of the figure is a small window over that strip, and only the strip moves.</summary>
    internal sealed partial class BoardArt
    {
        /// <summary>The digits of one large figure: size, colour, and the gap between letters.</summary>
        internal struct Strip
        {
            internal float Size, Gap; internal int Ink;
            internal float Cell => Size * 1.16f;             // height of one digit's window
            internal float Wide => Size * .74f;
        }

        // 7 8 9 0 1 .. 9: a digit d waits at place d + 3, so any digit has three places to come up from and 9 can pass to 0.
        internal const int StripCells = 13;
        internal Picture Digits(Strip s, float scale, bool flap = false)
        {
            int cell = Math.Max(1, (int)Math.Round(s.Cell * scale));
            var c = Canvas.Empty(1f, 1f, 1f); c.W = Math.Max(1, (int)Math.Ceiling(s.Wide * scale)); c.H = cell * StripCells; c.S = scale; c.Clear = true; c.Px = new byte[c.W * c.H * 4];
            for (int i = 0; i < StripCells; i++) Text(c, ((i + 7) % 10).ToString(), 900, s.Size, 0f, i * cell / scale + s.Cell / 2f + .356f * s.Size, s.Ink);
            if (flap && s.Size >= 24f) for (int i = 0; i < StripCells; i++) for (int y = (int)(i * cell + cell / 2f - .6f * scale); y < i * cell + cell / 2f + .6f * scale; y++) Array.Clear(c.Px, y * c.W * 4, c.W * 4);   // the joint of a split-flap tile
            return c.Done();
        }

        /// <summary>The strip a part shows a cell of, and what it is known by; null for every other part.</summary>
        internal static string SheetKey(in Part p) => p.Look == Look.Reel ? "d" + Num(p.H) + "/" + p.Ink : p.Look == Look.Dial ? "r" + Num(p.Edge) + "/" + p.Ink + "/" + p.Fill : p.Look == Look.Badge ? "b" + p.Face : p.Look == Look.Glint ? "g" : p.Look == Look.Fade ? "f" + p.Fill + "/" + p.Ink : p.Look == Look.Tip ? "t" + p.Ink : p.Look == Look.Rise ? "u" + p.Face : null;
        internal static int SheetCells(in Part p) => p.Look == Look.Reel ? StripCells : p.Look == Look.Dial ? DialSteps : 1;
        internal Picture Sheet(in Part p, float scale, Tone tone = null) => p.Look == Look.Reel ? Digits(new Strip { Size = p.H / 1.16f, Ink = p.Ink }, scale, tone?.Wear == "depart") : p.Look == Look.Badge ? Badge(p, scale) : p.Look == Look.Glint ? Glint(p, scale) : p.Look == Look.Fade ? Bar(p.Fill, p.Ink) : p.Look == Look.Tip ? Tip(p, scale) : p.Look == Look.Rise ? Rise(p, scale, tone) : Dial(scale, p.Ink, p.Fill, p.Edge);
        /// <summary>The strips these parts need and the panel does not have yet.</summary>
        internal Dictionary<string, Picture> Sheets(Part[] parts, float scale, HashSet<string> have, Tone tone = null)
        {
            var made = new Dictionary<string, Picture>();
            foreach (var p in parts) if (SheetKey(p) is { } key && !have.Contains(key) && !made.ContainsKey(key)) made[key] = Sheet(p, scale, tone);
            foreach (var p in parts) if (ShirtKey(p) is { } key && !have.Contains(key) && !made.ContainsKey(key)) made[key] = Shirt(p, scale, tone ?? new Tone());
            return made;
        }
        /// <summary>The cell in the window; below 0 = not there yet.</summary>
        internal static float Cell(in Part p, float t) => p.Look == Look.Reel ? Roll(p.From, p.Face[0] - '0', t - p.At, p.For) : t < p.At ? -1f : (int)(Out((t - p.At) / p.For) * (DialSteps - 1) + .5f);

        /// <summary>Place on the strip, in cells, of a digit that rolls from one figure to another; t = seconds since it began.</summary>
        internal static float Roll(int from, int to, float t, float length)
        {
            // reel-true-v1 (PC 12-23: 1.44 came in as 8.44): a new figure counts up from 0, so no digit ever shows more than it will be,
            // and 9 passes to 0..3 the short way round.
            int b = to + 3, a = from < 0 ? 3 : from + 3;
            if (from - to > 5) a = from - 7;
            return a + (b - a) * Out(t / length);
        }

        /// <summary>Writes what stands still of a figure ("." , "–", "%") and leaves its digits to the reels. Same places as Text().</summary>
        private float Figure(Canvas g, string text, Strip s, float x, float baseline)
        {
            foreach (char ch in text) { string one = ch.ToString(); if (ch is < '0' or > '9') Text(g, one, 900, s.Size, x, baseline, s.Ink); x += Measure(one, 900, s.Size) + s.Gap; }
            return x;
        }
        /// <summary>The digits of the same figure. was = the figure before (null: they come up three places).</summary>
        private void Reels(List<Part> list, string id, string text, string was, Strip s, float x, float baseline, float at)
        {
            int n = 0, digits = 0; foreach (char ch in text) if (ch is >= '0' and <= '9') digits++;
            string old = ""; foreach (char ch in was ?? "") if (ch is >= '0' and <= '9') old += ch;
            int point = was == null ? text.IndexOf('.') : -1, seat = 0;   // whole-still-v1 (PC 12-28: 7.4 on its way in was read as "6.3"): what stands before the point does not roll in
            foreach (char ch in text)
            {
                string one = ch.ToString(); float wide = Measure(one, 900, s.Size) + s.Gap;
                if (ch is >= '0' and <= '9')
                {
                    int left = old.Length - (digits - n), from = seat++ < point ? ch - '0' : was == null || left < 0 ? -1 : old[left] - '0';   // counted from the last digit
                    list.Add(new Part { Id = id + (digits - n), Look = Look.Reel, Move = Move.None, Face = one, From = from, Ink = s.Ink, X = x, Y = baseline - .356f * s.Size - s.Cell / 2f, W = s.Wide, H = s.Cell, At = at + (was == null ? .07f * n : 0f), For = was == null ? .6f : .7f });
                    n++;
                }
                x += wide;
            }
        }
    }
}
