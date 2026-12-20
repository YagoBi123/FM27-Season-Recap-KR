using System;
using UnityEngine;

namespace SeasonReview
{
    /// <summary>The colours of the in-game review: classic (navy and gold), the club's own colours
    /// (the default) or paper (a light newspaper look). Chosen with [Panel] Theme or the 🎨 button.</summary>
    internal sealed class PanelPalette
    {
        public Color BoxBg, TitleBg, TileBg, TabBg, TabActiveBg, PagingActionBg, CloseBg, HeadRowBg, AltRowBg, HighlightBg, CardBorder,
            TextColor, DimColor, AccentColor, NoticeColor;
        public bool Light;
        internal string OverlayLabel;
        internal static PanelPalette FromOverlay(InFmLook look) => new PanelPalette
        {
            OverlayLabel = look.Id switch { "ov-a" => "중계석", "ov-b" => "터치라인", "ov-c" => "호외", _ => "중계 세트" },
            Light = look.Light,
            BoxBg = look.Bg, TitleBg = look.Id == "b" ? look.Cell : look.Head, TileBg = look.Cell,
            TabBg = look.Cell, TabActiveBg = Color.Lerp(look.Cell, look.Accent, .14f),
            PagingActionBg = look.Accent, CloseBg = look.CloseBg, HeadRowBg = look.Cell,
            AltRowBg = Color.Lerp(look.Bg, look.Cell, .6f), HighlightBg = Color.Lerp(look.Cell, look.Accent, .1f),
            CardBorder = look.Border, TextColor = look.Text, DimColor = look.Dim,
            AccentColor = look.Accent, NoticeColor = look.CancelEdge
        };

        private static Color C(float r, float g, float b) => new Color(r, g, b, 1f);

        public static readonly PanelPalette Classic = new PanelPalette
        {
            BoxBg = C(0.051f, 0.063f, 0.090f), TitleBg = C(0.086f, 0.106f, 0.145f), TileBg = C(0.125f, 0.153f, 0.208f),
            TabBg = C(0.086f, 0.106f, 0.145f), TabActiveBg = C(0.137f, 0.208f, 0.310f), PagingActionBg = C(0.949f, 0.678f, 0.239f),
            CloseBg = C(0.125f, 0.153f, 0.208f), HeadRowBg = C(0.125f, 0.153f, 0.208f), AltRowBg = C(0.086f, 0.129f, 0.192f),
            HighlightBg = C(0.094f, 0.141f, 0.208f), CardBorder = C(0.165f, 0.224f, 0.318f), TextColor = C(0.937f, 0.949f, 0.965f),
            DimColor = C(0.714f, 0.765f, 0.839f), AccentColor = C(1f, 0.741f, 0.149f), NoticeColor = C(1f, 0.741f, 0.149f),
        };

        public static readonly PanelPalette Paper = new PanelPalette
        {
            Light = true,
            BoxBg = C(0.965f, 0.949f, 0.918f), TitleBg = C(0.937f, 0.914f, 0.867f), TileBg = C(1f, 1f, 1f),
            TabBg = C(0.914f, 0.886f, 0.831f), TabActiveBg = C(0.918f, 0.839f, 0.827f), PagingActionBg = C(0.541f, 0.110f, 0.110f),
            CloseBg = C(0.886f, 0.855f, 0.796f), HeadRowBg = C(0.914f, 0.886f, 0.831f), AltRowBg = C(0.941f, 0.922f, 0.882f),
            HighlightBg = C(0.925f, 0.898f, 0.847f), CardBorder = C(0.788f, 0.761f, 0.706f), TextColor = C(0.10f, 0.10f, 0.10f),
            DimColor = C(0.35f, 0.35f, 0.35f), AccentColor = C(0.541f, 0.110f, 0.110f), NoticeColor = C(0.541f, 0.110f, 0.110f),
        };

        // recap-muk-v1: 먹빛, the 야고비 6 look (flat ink greys, one warm accent), dark and light.
        public static readonly PanelPalette Muk = new PanelPalette
        {
            BoxBg = C(0.071f, 0.071f, 0.071f), TitleBg = C(0.110f, 0.110f, 0.110f), TileBg = C(0.141f, 0.141f, 0.141f),
            TabBg = C(0.094f, 0.094f, 0.094f), TabActiveBg = C(0.180f, 0.149f, 0.094f), PagingActionBg = C(0.949f, 0.694f, 0.204f),
            CloseBg = C(0.141f, 0.141f, 0.141f), HeadRowBg = C(0.141f, 0.141f, 0.141f), AltRowBg = C(0.094f, 0.094f, 0.094f),
            HighlightBg = C(0.165f, 0.141f, 0.094f), CardBorder = C(0.180f, 0.180f, 0.180f), TextColor = C(0.929f, 0.929f, 0.929f),
            DimColor = C(0.706f, 0.706f, 0.706f), AccentColor = C(0.949f, 0.694f, 0.204f), NoticeColor = C(0.949f, 0.694f, 0.204f),
        };

        public static readonly PanelPalette MukLight = new PanelPalette
        {
            Light = true,
            BoxBg = C(0.894f, 0.894f, 0.878f), TitleBg = C(0.965f, 0.965f, 0.953f), TileBg = C(0.922f, 0.922f, 0.906f),
            TabBg = C(0.922f, 0.922f, 0.906f), TabActiveBg = C(0.937f, 0.890f, 0.784f), PagingActionBg = C(0.604f, 0.392f, 0.000f),
            CloseBg = C(0.922f, 0.922f, 0.906f), HeadRowBg = C(0.922f, 0.922f, 0.906f), AltRowBg = C(0.937f, 0.937f, 0.922f),
            HighlightBg = C(0.945f, 0.902f, 0.800f), CardBorder = C(0.796f, 0.796f, 0.776f), TextColor = C(0.090f, 0.090f, 0.086f),
            DimColor = C(0.235f, 0.235f, 0.224f), AccentColor = C(0.604f, 0.392f, 0.000f), NoticeColor = C(0.604f, 0.392f, 0.000f),
        };

        // Created lazily so the full edition keeps its original palette.
        private static class RecapPalette
        {
            internal static readonly PanelPalette Light = MakeLight();
            private static PanelPalette MakeLight()
            {
                var palette = (PanelPalette)MukLight.MemberwiseClone();
                palette.PagingActionBg = palette.AccentColor = palette.NoticeColor = C(0.486f, 0.310f, 0.000f);
                return palette;
            }
        }
        internal static PanelPalette LightReview => RecapPalette.Light;

        /// <summary>Dark surfaces in the club's hue with a bright accent of the same hue; black, white
        /// and grey clubs get neutral greys so they never turn an odd colour.</summary>
        public static PanelPalette Club(byte r, byte g, byte b)
        {
            Color.RGBToHSV(new Color(r / 255f, g / 255f, b / 255f), out float h, out float s, out float v);
            bool neutral = s < 0.18f || v < 0.12f;
            float sat = neutral ? 0f : Math.Max(0.45f, Math.Min(0.9f, s));
            Color Hsv(float value, float saturation) => Color.HSVToRGB(h, saturation, value);
            // Deep blues and purples are dark even at full brightness: take saturation out until the
            // accent reads well on the dark surfaces.
            float accentSat = Math.Min(0.75f, sat);
            while (!neutral && accentSat > 0.2f && Luminance(Hsv(1f, accentSat)) < 0.52f) accentSat -= 0.05f;
            var accent = neutral ? C(0.91f, 0.91f, 0.93f) : Hsv(1f, accentSat);
            return new PanelPalette
            {
                BoxBg = Hsv(0.09f, sat), TitleBg = Hsv(0.16f, sat), TileBg = Hsv(0.20f, sat * 0.9f),
                TabBg = Hsv(0.15f, sat), TabActiveBg = Hsv(0.30f, sat), PagingActionBg = accent,
                CloseBg = Hsv(0.22f, sat * 0.9f), HeadRowBg = Hsv(0.19f, sat), AltRowBg = Hsv(0.14f, sat),
                HighlightBg = Hsv(0.17f, sat), CardBorder = Hsv(0.34f, sat * 0.8f), TextColor = C(0.96f, 0.96f, 0.97f),
                DimColor = C(0.76f, 0.76f, 0.80f), AccentColor = accent, NoticeColor = accent,
            };
        }

        /// <summary>WCAG relative luminance of a colour (0 black … 1 white).</summary>
        internal static float Luminance(Color c)
        {
            static float Linear(float x) => x <= 0.03928f ? x / 12.92f : (float)Math.Pow((x + 0.055f) / 1.055f, 2.4f);
            return 0.2126f * Linear(c.r) + 0.7152f * Linear(c.g) + 0.0722f * Linear(c.b);
        }

        /// <summary>"muk" (먹빛, default), "muk-light", "club", "classic" or "paper".</summary>
        public static string Normalize(string theme)
        {
            string t = (theme ?? "").Trim().ToLowerInvariant();
            return t is "muk-light" or "club" or "classic" or "paper" ? t : "muk";
        }

        public static string Next(string theme) => Normalize(theme) switch
            { "muk" => "muk-light", "muk-light" => "club", "club" => "classic", "classic" => "paper", _ => "muk" };
    }

    internal sealed partial class ReportPanel
    {
        private static PanelPalette _palette = PanelPalette.Muk;

        // Accent lines never carry text. Keep the club hue when possible, and
        // use the palette accent on absent or indistinguishable swatches.
        internal static Color ClubStripe(Color raw, Color surface, Color accent)
        {
            float bg = RelLum(surface) + .05f;
            bool Visible(Color c)
            {
                float fg = RelLum(c) + .05f;
                return Mathf.Max(bg, fg) >= 4.5f * Mathf.Min(bg, fg);
            }
            if (raw.a <= 0f) raw = accent;
            raw.a = 1f;
            if (Visible(raw)) return raw;
            Color pole = bg <= .229f ? Color.white : Color.black;
            var tint = Color.Lerp(raw, pole, .5f);
            return Visible(tint) ? tint : Visible(accent) ? accent : pole;
        }

        // The report owns its colours even in recap-only mode, with no live dashboard.
        private static Color ReviewStripe(ReportDocument report)
        {
            if (report?.Artwork == null) return SeasonGold;
            try
            {
                var (r, g, b) = report.Artwork.ClubColor;
                return ClubStripe(new Color(r / 255f, g / 255f, b / 255f, 1f), TitleBg, SeasonGold);
            }
            catch (Exception) { return SeasonGold; }
        }

        private static Color BoxBg => _palette.BoxBg;
        private static Color TitleBg => _palette.TitleBg;
        private static Color TileBg => _palette.TileBg;
        private static Color TabBg => _palette.TabBg;
        private static Color TabActiveBg => _palette.TabActiveBg;
        private static Color PagingActionBg => _palette.PagingActionBg;
        private static Color CloseBg => _palette.CloseBg;
        private static Color HeadRowBg => _palette.HeadRowBg;
        private static Color AltRowBg => _palette.AltRowBg;
        private static Color HighlightBg => _palette.HighlightBg;
        private static Color CardBorder => _palette.CardBorder;
        private static Color TextColor => _palette.TextColor;
        private static Color DimColor => _palette.DimColor;
        private static Color AccentColor => _palette.AccentColor;
        private static Color NoticeColor => _palette.NoticeColor;

        private bool _reviewThemeOverride, _reviewPaletteDirty;
        private static string ThemeLabel() => _palette.OverlayLabel ??
            Plugin.LoadStrings().Get("panel.theme." + PanelPalette.Normalize(Plugin.PanelTheme?.Value));

        /// <summary>Picks the colours for a report: the configured theme, with the club's colour for "club".</summary>
        private void ChoosePalette(ReportDocument document)
        {
            try
            {
                string theme = PanelPalette.Normalize(Plugin.PanelTheme?.Value);
                // Keep the standalone review and its local theme cycle independent.
                if (!Plugin.RecapOnly && !_reviewThemeOverride && (_sevenId != null || theme == "muk"))
                {
                    var look = _sevenId != null && _igLook.Modern ? _igLook : InFmLook.Seven(OverlayTheme());
                    _palette = PanelPalette.FromOverlay(look);
                    return;
                }
                if (theme == "muk") { _palette = PanelPalette.Muk; return; }
                if (theme == "muk-light") { _palette = Plugin.RecapOnly ? PanelPalette.LightReview : PanelPalette.MukLight; return; }
                if (theme == "paper") { _palette = PanelPalette.Paper; return; }
                if (theme == "classic" || document?.Artwork == null) { _palette = PanelPalette.Classic; return; }
                var (r, g, b) = document.Artwork.ClubColor;
                _palette = PanelPalette.Club(r, g, b);
            }
            catch (Exception) { _palette = PanelPalette.Muk; }
        }
    }
}
