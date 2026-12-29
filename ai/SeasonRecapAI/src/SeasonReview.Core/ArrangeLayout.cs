using System;

namespace SeasonReview
{
    // All dimensions are in menu units. Prefer a side with the full gap, then any
    // usable gap, then the least overlap for a piece as large as the screen.
    internal static class ArrangeLayout
    {
        internal const float Width = 320, Tray = 92, Gap = 14;
        internal static float Unit(float w, float h) => Math.Min(Math.Clamp(h / 900f, 1, 1.6f), Math.Min(w / 820, h / 480));
        internal static float Height(string id) => id switch
        {
            "cast" => 294, "board" or "goal" or "cap" => 258, "scorer" => 220, _ => 172
        };

        internal static (float X, float Y) Beside(float sw, float sh, float x, float y, float w, float h, float mh, float trayTop)
        {
            float fitX = sw - Width, fitY = sh - mh;
            float edgeX = Math.Min(8, fitX / 2), edgeY = Math.Min(8, fitY / 2);
            float left = Math.Clamp(x, edgeX, fitX - edgeX);
            float top = Math.Clamp(y + (h - mh) * .5f, edgeY, Math.Max(edgeY, Math.Min(trayTop - mh - 8, fitY - edgeY)));
            for (int i = 0; i < 2; i++)
            {
                float gap = i == 0 ? Gap : 0;
                if (x + w + gap <= fitX) return (Math.Max(0, x + w + gap), top);
                if (x - gap >= Width) return (Math.Min(fitX, x - gap - Width), top);
                if (y + h + gap <= fitY) return (left, Math.Max(0, y + h + gap));
                if (y - gap >= mh) return (left, Math.Min(fitY, y - gap - mh));
            }
            float side = Math.Max(x, sw - x - w), end = Math.Max(y, sh - y - h);
            return (Width - side) * mh <= (mh - end) * Width
                ? (x > sw - x - w ? 0 : fitX, top)
                : (left, y > sh - y - h ? 0 : fitY);
        }

        // The fan chat is a window over FM: a menu under it cannot be pressed. keep = its pieces as parts of the
        // screen, four numbers each. The usual spot stays when it is free, else the nearest one clear of them.
        internal static (float X, float Y) Clear((float X, float Y) at, float sw, float sh, float x, float y, float w, float h, float mh, float trayTop, float[] keep)
        {
            float Under(float mx, float my)
            {
                float sum = 0;
                for (int i = 0; i + 3 < keep.Length; i += 4) sum += Over(mx, my, Width, mh, keep[i] * sw, keep[i + 1] * sh, keep[i + 2] * sw, keep[i + 3] * sh);
                return sum;
            }
            if (keep == null || Under(at.X, at.Y) <= 0) return at;
            float right = Math.Max(0, sw - Width), low = Math.Max(0, Math.Min(sh, trayTop - 8) - mh), best = float.MaxValue;
            var found = at;
            int n = keep.Length / 4;
            for (int i = -2; i <= n; i++)
            for (int side = 0; side < 2; side++)
            {
                float mx = Math.Clamp(Edge(i, side, at.X, x, w, Width, right, sw, 0), 0, right);
                for (int j = -2; j <= n; j++)
                for (int end = 0; end < 2; end++)
                {
                    float my = Math.Clamp(Edge(j, end, at.Y, y, h, mh, low, sh, 1), 0, low);
                    float dx = Math.Max(0, Math.Max(x - mx - Width, mx - x - w)), dy = Math.Max(0, Math.Max(y - my - mh, my - y - h));
                    float cost = 40 * Under(mx, my) + 2 * Over(mx, my, Width, mh, x, y, w, h) + 20 * (dx + dy) + .1f * (Math.Abs(mx - at.X) + Math.Abs(my - at.Y));
                    if (cost < best) { best = cost; found = (mx, my); }
                }
            }
            return found;

            // -2 the usual spot or the far edge of the screen, -1 beside the piece itself, then beside each kept one.
            float Edge(int i, int far, float usual, float from, float size, float own, float last, float whole, int axis)
            {
                if (i == -2) return far == 0 ? usual : last;
                if (i >= 0)
                {
                    if (i == n) return 0;
                    from = keep[4 * i + axis] * whole; size = keep[4 * i + 2 + axis] * whole;
                }
                return far == 0 ? from - Gap - own : from + size + Gap;
            }
        }
        private static float Over(float ax, float ay, float aw, float ah, float bx, float by, float bw, float bh) =>
            Math.Max(0, Math.Min(ax + aw, bx + bw) - Math.Max(ax, bx)) * Math.Max(0, Math.Min(ay + ah, by + bh) - Math.Max(ay, by));

        internal static int OnTrack(float x, int lo, int hi, int step)
        {
            float part = Math.Clamp((x - 110) / 140, 0, 1);
            return part == 0 ? lo : part == 1 ? hi :
                Math.Clamp((int)Math.Round((lo + part * (hi - lo)) / step) * step, lo, hi);
        }
    }
}
