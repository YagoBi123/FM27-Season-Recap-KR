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

        internal static int OnTrack(float x, int lo, int hi, int step)
        {
            float part = Math.Clamp((x - 110) / 140, 0, 1);
            return part == 0 ? lo : part == 1 ? hi :
                Math.Clamp((int)Math.Round((lo + part * (hi - lo)) / step) * step, lo, hi);
        }
    }
}
