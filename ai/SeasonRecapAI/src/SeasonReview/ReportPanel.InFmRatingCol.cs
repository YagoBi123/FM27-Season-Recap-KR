using UnityEngine;

namespace SeasonReview
{
    /// <summary>
    /// ppmix-v1 (GEMINI-67): FM match-screen rating chip colour bridge.
    /// <see cref="TryGetFmRatingColour"/> is an empty shell returning <c>false</c> until populated on PC from FM's bottom player strip;
    /// <see cref="ResolvePpRatingChipColours"/> applies the live FM colour when available or falls back to FM's default rating palette.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        // Preserve the FM fills. The lighter greens need dark rating numbers.
        private static readonly Color PpFmRtLow = new Color(0.784f, 0.259f, 0.235f, 1f);      // #c8423c (< 6.0)
        private static readonly Color PpFmRtMid = new Color(0.353f, 0.376f, 0.420f, 1f);      // #5a606b (6.0 – 6.9)
        private static readonly Color PpFmRtGood = new Color(0.235f, 0.604f, 0.373f, 1f);     // #3c9a5f (7.0 – 7.9)
        private static readonly Color PpFmRtTop = new Color(0.122f, 0.541f, 0.298f, 1f);      // #1f8a4c (>= 8.0)

        // ppmix-v1: stub to be filled on PC by sampling FM's bottom player bar rating chips
        internal bool TryGetFmRatingColour(float rating, out Color bg, out Color fg)
        {
            bg = default;
            fg = Color.white;
            return FmRatingLearned(rating, out bg, out fg);   // rt-fm-v1: FM's own chip colours, read from its card bar
        }

        // ppmix-v1: resolves live FM rating colour or FM default fallback without rebuilding rows
        private void ResolvePpRatingChipColours(float rating, out Color bg, out Color fg)
        {
            if (rating <= 0f)
            {
                bg = Color.clear;
                fg = PpPosCol;
                return;
            }

            float r1 = Mathf.Round(rating * 10f) * 0.1f;
            if (TryGetFmRatingColour(r1, out bg, out fg)) return;

            fg = r1 >= 7.0f ? Color.black : Color.white;
            bg = r1 >= 8.0f ? PpFmRtTop
                : r1 >= 7.0f ? PpFmRtGood
                : r1 >= 6.0f ? PpFmRtMid
                : PpFmRtLow;
        }

        // ppmix-v1: 32-bit packed RGBA cache key so FM preference colour changes update only chip backgrounds in place
        private static uint PackPpColor32(Color c)
        {
            uint r = (uint)Mathf.RoundToInt(Mathf.Clamp01(c.r) * 255f);
            uint g = (uint)Mathf.RoundToInt(Mathf.Clamp01(c.g) * 255f);
            uint b = (uint)Mathf.RoundToInt(Mathf.Clamp01(c.b) * 255f);
            uint a = (uint)Mathf.RoundToInt(Mathf.Clamp01(c.a) * 255f);
            return (r << 24) | (g << 16) | (b << 8) | a;
        }
    }
}
