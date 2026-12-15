using System;

namespace SeasonReview
{
    // The recap has a dedicated PanelSettings. These are design pixels; FM's own
    // interface zoom must not be applied again on top of ScaleWithScreenSize.
    internal static class RecapLayout
    {
        internal const int Width = 1280, Height = 720;
        internal const float PaddingX = 12f, PaddingY = 8f;
        internal const float SmallWidth = 1180f, SmallMaxWidth = 93f;
        internal const float MaxHeight = 94f;
        internal const float MinBodyWidth = 1150f, MinBodyHeight = 570f;

        internal static float Font(float requested, float scale)
        {
            if (requested >= 23f) return Math.Clamp(23f * scale, 22f, 24f);
            if (requested >= 17f) return Math.Clamp(requested * scale, 18f, 22f);
            if (requested >= 12f) return Math.Clamp(requested * scale, 12f, 13f);
            return Math.Clamp(requested * scale, 10.5f, 12f);
        }
    }
}
