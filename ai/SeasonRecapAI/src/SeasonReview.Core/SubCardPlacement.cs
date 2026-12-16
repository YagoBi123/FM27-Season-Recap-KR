using System;

namespace SeasonReview
{
    // All edges are in the subcard document's local units. No UI types or saved positions.
    internal static class SubCardPlacement
    {
        internal readonly struct Box
        {
            internal readonly float X, Y, W, H;
            internal Box(float x, float y, float width, float height)
            { X = x; Y = y; W = width; H = height; }
            internal float Right => X + W;
            internal float Bottom => Y + H;
            internal bool Valid => W > 0 && H > 0 && float.IsFinite(Right) && float.IsFinite(Bottom);

            internal Box RelativeTo(Box root, float width, float height)
            {
                if (!root.Valid || !Valid) return default;
                float sx = width / root.W, sy = height / root.H;
                return new Box((X - root.X) * sx, (Y - root.Y) * sy, W * sx, H * sy);
            }

            private bool Intersects(Box b) => X < b.Right && Right > b.X && Y < b.Bottom && Bottom > b.Y;
            internal bool Fits(Box room, ReadOnlySpan<Box> obstacles)
            {
                if (!Valid || !room.Valid || X < room.X || Y < room.Y || Right > room.Right || Bottom > room.Bottom) return false;
                foreach (Box b in obstacles) if (Intersects(b)) return false;
                return true;
            }
        }

        // Search down the right edge, then down the opposite edge. Every step
        // passes the bottom of at least one obstacle. Order cannot affect the answer.
        internal static bool Find(Box room, float w, float h, float gap, ReadOnlySpan<Box> obstacles, out Box target)
        {
            target = default;
            if (!room.Valid || !(w > 0 && h > 0 && w <= room.W && h <= room.H && gap > 0)) return false;
            for (int side = 0; side < 2; side++)
            {
                float x = side == 0 ? room.Right - w : room.X;
                float y = room.Y;
                for (int step = 0; step <= obstacles.Length && y + h <= room.Bottom; ++step)
                {
                    float next = y;
                    foreach (Box b in obstacles)
                        if (x < b.Right + gap && x + w > b.X - gap && y < b.Bottom + gap && y + h > b.Y - gap)
                            next = Math.Max(next, b.Bottom + gap);
                    if (next == y)
                    {
                        target = new Box(x, y, w, h);
                        return true;
                    }
                    y = next;
                }
            }
            return false;
        }
    }
}
