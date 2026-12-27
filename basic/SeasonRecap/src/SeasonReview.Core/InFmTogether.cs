using System;

namespace SeasonReview
{
    /// <summary>together-v1 (jacob 12-27 "교체퇴장부상도 하나로"): three cards that share one place. Numbers only.</summary>
    internal static class InFmTogether
    {
        internal struct Box
        {
            internal float X, Y, W, H;
            internal Box(float x, float y, float w, float h) { X = x; Y = y; W = w; H = h; }
            internal bool Meets(Box o) => W > 0f && o.W > 0f && X < o.X + o.W - .5f && o.X < X + W - .5f && Y < o.Y + o.H - .5f && o.Y < Y + H - .5f;
        }

        /// <summary>The place of a card of another size: right edges in line in the right half of the screen, left edges in the left half. Wholly on the screen.</summary>
        internal static Box Seat(Box from, float w, float h, float wide, float high)
        {
            bool right = from.X + from.W / 2f > wide / 2f;
            float x = right ? from.X + from.W - w : from.X;
            return new Box(Math.Clamp(x, 0f, Math.Max(0f, wide - w)), Math.Clamp(from.Y, 0f, Math.Max(0f, high - h)), w, h);
        }

        /// <summary>As Aside, but it stays where it is when there is no free place in its column.</summary>
        internal static float Clear(Box own, ReadOnlySpan<Box> others, float gap, float high)
        {
            float by = Aside(own, others, gap, high); if (by == 0f) return 0f;
            var to = own; to.Y += by; if (to.Y < 0f || to.Y + to.H > high) return 0f;
            foreach (var o in others) if (to.Meets(o)) return 0f;
            return by;
        }

        /// <summary>How far down (or up, when there is no room) a card goes so that it lies on none of those that came before it.</summary>
        internal static float Aside(Box own, ReadOnlySpan<Box> older, float gap, float high)
        {
            float down = own.Y, up = own.Y;
            for (int turn = 0; turn < 4; turn++)
                foreach (var o in older)
                {
                    if (new Box(own.X, down, own.W, own.H).Meets(o)) down = o.Y + o.H + gap;
                    if (new Box(own.X, up, own.W, own.H).Meets(o)) up = o.Y - gap - own.H;
                }
            return down + own.H <= high || up < 0f ? down - own.Y : up - own.Y;
        }
    }
}
