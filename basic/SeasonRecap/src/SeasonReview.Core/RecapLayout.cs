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

        // rcu-fmscale-v1 (jacob 12-16 "글씨사이즈랑 그런건 에펨설정따라가게"): the recap is drawn at FM's own UI zoom,
        // read from the game's PanelSettings, so text follows FM's interface-size setting. The canvas never gets
        // narrower than 1280x720 design px; on wide screens the full window is capped and centred (side gaps).
        internal const float MinZoom = 0.6f, MaxZoom = 3f;
        internal const float FullMaxWidth = 1600f;
        internal const float SideGapShare = 0.10f, MinFullBody = 1200f;

        /// <summary>Effective scale of a Unity UI Toolkit panel. mode: 0 ConstantPixelSize, 1 ConstantPhysicalSize,
        /// 2 ScaleWithScreenSize; matchMode: 0 MatchWidthOrHeight, 1 Shrink, 2 Expand. NaN when it can't be told.</summary>
        internal static float PanelZoom(int mode, float scale, float refW, float refH, int matchMode, float match,
            float screenDpi, float referenceDpi, float fallbackDpi, int screenW, int screenH)
        {
            if (!(scale > 0f) || screenW <= 0 || screenH <= 0) return float.NaN;
            switch (mode)
            {
                case 0: return scale;
                case 1:
                {
                    float dpi = screenDpi > 0f ? screenDpi : fallbackDpi;
                    return dpi > 0f && referenceDpi > 0f ? scale * dpi / referenceDpi : float.NaN;
                }
                case 2:
                {
                    if (!(refW > 0f) || !(refH > 0f)) return float.NaN;
                    float sx = screenW / refW, sy = screenH / refH;
                    float k = matchMode switch
                    {
                        1 => Math.Max(sx, sy),
                        2 => Math.Min(sx, sy),
                        _ => (float)Math.Pow(2, Lerp(Math.Log(sx, 2), Math.Log(sy, 2), Math.Clamp(match, 0f, 1f)))
                    };
                    return scale * k;
                }
                default: return float.NaN;
            }
        }

        /// <summary>Recap zoom from FM's zoom (NaN → FM-like default: 1:1 at 1080p, never below 1), clamped so the design
        /// canvas stays at least 1280x720.</summary>
        internal static float Zoom(float fmZoom, int screenW, int screenH)
        {
            float k = float.IsNaN(fmZoom) || fmZoom <= 0f ? Math.Max(1f, screenH / 1080f) : fmZoom;
            float fit = Math.Max(MinZoom, Math.Min(screenW / (float)Width, screenH / (float)Height));
            k = Math.Clamp(k, MinZoom, MaxZoom);
            k = Math.Max(k, Math.Min(1f, fit));   // readability floor: never smaller than 1:1 design px while the screen holds 1280x720
            k = Math.Min(k, fit);
            return k;
        }

        /// <summary>Reference resolution that makes a ScaleWithScreenSize panel (match 0.5) draw at exactly zoom k.</summary>
        internal static (int Width, int Height) ReferenceFor(float k, int screenW, int screenH) =>
            ((int)Math.Round(Math.Max(1, screenW) / k), (int)Math.Round(Math.Max(1, screenH) / k));

        /// <summary>rcfm-w (jacob 12-16 "양쪽에 한 10퍼씩 갭"): a full-window recap keeps 10 % of the width free on each
        /// side (never narrower than 1200 design px, never wider than 1600).</summary>
        internal static float SideGap(float canvasWidth, float edge)
        {
            float gap = canvasWidth * SideGapShare;
            gap = Math.Min(gap, Math.Max(edge, (canvasWidth - MinFullBody) / 2f));
            gap = Math.Max(gap, (canvasWidth - FullMaxWidth) / 2f);
            return Math.Max(edge, gap);
        }

        private static double Lerp(double a, double b, float t) => a + (b - a) * t;

        // rcu-size-v1: one step smaller than rcu-4 (jacob 12-16 "글씨가 다 너무 커"); the 글자 크기 setting moves it ±1 px.
        internal static float Font(float requested, float scale)
        {
            float nudge = Math.Clamp((scale - 1f) * 8f, -1.5f, 1.5f);
            if (requested >= 23f) return 21f + nudge;
            if (requested >= 17f) return Math.Clamp(requested - 2f + nudge, 16f, 20f);
            if (requested >= 12f) return 12f + nudge * 0.5f;
            return Math.Clamp(11f + nudge * 0.5f, 11f, 11.5f);   // Fable: 11 px floor at 1:1
        }
    }
}
