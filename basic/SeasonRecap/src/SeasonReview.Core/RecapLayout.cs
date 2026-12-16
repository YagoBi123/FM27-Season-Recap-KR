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

        // rcu-size-v1: design canvas. 1:1 up to 900 px screen height, then 1600x900 (1.2x at 1080p, 1.6x at 1440p).
        internal static (int Width, int Height) ReferenceSize(int screenHeight) =>
            screenHeight > 900 ? (1600, 900) : (Width, Height);

        // rcu-size-v1: one step smaller than rcu-4 (jacob 12-16 "글씨가 다 너무 커"); the 글자 크기 setting moves it ±1 px.
        internal static float Font(float requested, float scale)
        {
            float nudge = Math.Clamp((scale - 1f) * 8f, -1.5f, 1.5f);
            if (requested >= 23f) return 21f + nudge;
            if (requested >= 17f) return Math.Clamp(requested - 2f + nudge, 16f, 20f);
            if (requested >= 12f) return 12f + nudge * 0.5f;
            return Math.Clamp(10.5f + nudge * 0.5f, 10.5f, 11.5f);
        }
    }
}
