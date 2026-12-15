using System;
using System.Collections.Generic;

namespace SeasonReview
{
    // PointerUp is the fallback only when Win32 never saw the button held. A polled
    // gesture owns its release even when it started outside or was cancelled.
    internal sealed class SubQEdges
    {
        internal bool Held { get; private set; }
        internal bool Pending { get; private set; }
        internal bool Paired { get; private set; }
        internal float FromX, FromY, X, Y;
        private bool _consumed;

        internal void Reset(bool held)
        {
            Held = held;
            Pending = Paired = false;
            _consumed = held;
        }

        internal void Down(float x, float y)
        {
            if (Held) return;
            _consumed = Pending = false;
            Paired = true; FromX = x; FromY = y;
        }

        internal void Up(float x, float y)
        {
            if (Held || _consumed) return;
            X = x; Y = y;
            Pending = _consumed = true;
        }

        internal bool Sample(bool held, out bool tap)
        {
            bool press = held && !Held;
            tap = !held && !Held && Pending;
            if (held) _consumed = true;
            Pending = false;
            Held = held;
            return press;
        }
    }

    // No FM/Unity state. Pos has already been resolved against today's Position mask.
    internal static class SubQSlots
    {
        // The detail read can trail the fast flag feed by a whole clip.
        internal static bool Replay(string flags, string detail) =>
            flags?.Contains("\"r\":1", StringComparison.Ordinal) == true ||
            (detail == "True" && flags?.Contains("\"r\":0", StringComparison.Ordinal) != true);

        // Map the client rectangle onto this document's full-screen root. The mover transforms
        // the card only. Its translation and scale are already reflected in each worldBound.
        internal static bool TryPanelPoint(int x, int y, int width, int height, float rootW, float rootH,
            out float panelX, out float panelY)
        {
            panelX = panelY = 0f;
            if (width <= 0 || height <= 0 || !(rootW > 0f && rootH > 0f)) return false;
            panelX = (float)x * rootW / width;
            panelY = (float)y * rootH / height;
            return float.IsFinite(panelX) && float.IsFinite(panelY);
        }

        private static readonly float[] Depth = { .93f, .74f, .60f, .48f, .30f, .10f };
        // A single L/R is wide. CL/CR belong to the central group (including DCL and DCR).
        private static (int Line, int Side, string Dot) Parse(string pos, int index)
        {
            Span<char> token = stackalloc char[12];
            int n = 0;
            foreach (char c in pos ?? "")
            {
                if (c == ',' || c == '/') break;
                char u = char.ToUpperInvariant(c);
                if (u >= 'A' && u <= 'Z' && n < token.Length) token[n++] = u;
            }
            var s = token.Slice(0, n);
            if (s.StartsWith("GK")) return (0, 0, "GK");
            int line, prefix = 1;
            string dot;
            if (s.StartsWith("WB")) { line = 2; prefix = 2; dot = "WB"; }
            else if (s.StartsWith("DM")) { line = 2; prefix = 2; dot = "DM"; }
            else if (s.StartsWith("AM")) { line = 4; prefix = 2; dot = "AM"; }
            else if (s.StartsWith("ST") || s.StartsWith("CF")) { line = 5; prefix = 2; dot = "ST"; }
            else if (s.StartsWith("SW")) return (1, 0, "SW");
            else if (s.StartsWith("D")) { line = 1; dot = "D"; }
            else if (s.StartsWith("M")) { line = 3; dot = "M"; }
            else if (s.StartsWith("F")) { line = 5; dot = "ST"; }
            else return (index == 0 ? 0 : index <= 4 ? 1 : index <= 8 ? 3 : 5, 0, "–");

            var tail = s.Slice(prefix);
            bool l = tail.IndexOf('L') >= 0, r = tail.IndexOf('R') >= 0;
            int side = l == r ? 0 : (l ? -1 : 1) * (tail.IndexOf('C') >= 0 ? 1 : 2);
            if (side == 0) dot = line == 1 ? "DC" : line == 3 ? "MC" : line == 4 ? "AMC" : line == 5 ? "STC" : dot;
            else if (side == -2) dot = line switch { 1 => "DL", 2 => dot == "WB" ? "WBL" : "DML", 3 => "ML", 4 => "AML", _ => "STL" };
            else if (side == 2) dot = line switch { 1 => "DR", 2 => dot == "WB" ? "WBR" : "DMR", 3 => "MR", 4 => "AMR", _ => "STR" };
            else dot = line switch { 1 => l ? "DCL" : "DCR", 2 => l ? "DML" : "DMR", 3 => l ? "MCL" : "MCR", 4 => l ? "AML" : "AMR", _ => l ? "STL" : "STR" };
            return (line, side, dot);
        }

        internal static void Apply(List<SubQRow> rows)
        {
            Span<int> lines = stackalloc int[11], sides = stackalloc int[11];
            int count = 0;
            foreach (var row in rows)
            {
                var (line, side, dot) = Parse(row.Pos, count);
                row.Dot = dot; row.X = row.Y = -1f;
                if (!row.Starter || count == 11) continue;
                lines[count] = line; sides[count++] = side;
            }
            // Starters come first. Keep FM order intact, only rank their positions.
            for (int i = 0; i < count; ++i)
            {
                int side = sides[i], line = lines[i], rank = 0, central = 0;
                for (int j = 0; j < count; ++j)
                {
                    if (lines[j] != line || Math.Abs(sides[j]) == 2) continue;
                    central++;
                    if (sides[j] < side || sides[j] == side && j < i) rank++;
                }
                float x = side == -2 ? .12f : side == 2 ? .88f :
                    .5f + (rank - .5f * (central - 1)) * Math.Min(.26f, .6f / Math.Max(1, central - 1));
                if (side == 0 && central == 2)
                {
                    if (line == 1 && rows[i].Dot == "DC") rows[i].Dot = rank == 0 ? "DCL" : "DCR";
                    if (line == 3 && rows[i].Dot == "MC") rows[i].Dot = rank == 0 ? "MCL" : "MCR";
                }
                float target = x;
                for (int jump = 1; jump <= 24; jump++)
                {
                    bool free = x >= .03f && x <= .97f;
                    for (int j = 0; free && j < i; ++j)
                        if (lines[j] == line && Math.Abs(rows[j].X - x) < .0799f) free = false;
                    if (free) break;
                    x = target + ((jump + 1) / 2) * .08f * ((jump & 1) != 0 ? 1 : -1);
                }
                rows[i].X = x; rows[i].Y = Depth[line];
            }
        }
    }
}
