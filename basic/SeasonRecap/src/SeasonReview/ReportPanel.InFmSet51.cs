using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // Per-piece precedence stays with the existing worn-set resolver.
        // GoalLook is canonicalized by the config reader, never by a frame tick.
        private string R3Style(string piece) => PieceStock(piece) ? InFmCfg.GoalLook : string.Empty;

        private static float R3Unit() => Mathf.Max(.75f, BasePanelScale()) / PpPanelScale();

        private static bool R3KickHold()
        {
            int last = KickWatch.Last;
            return last != 0 && unchecked((uint)(System.Environment.TickCount - last)) < 2000u;
        }

        // GPT-110 broadcast family. Value types only. No stylesheet, font, texture
        // or per-panel settings lookup is needed to paint a row.
        private static class Set51
        {
            internal static readonly Color Panel = Pc(11, 24, 43);
            internal static readonly Color Head = Pc(20, 35, 56);
            internal static readonly Color Cell = Pc(23, 44, 69);
            internal static readonly Color Sub = Pc(16, 31, 51);
            internal static readonly Color Line = Pc(51, 72, 96);
            internal static readonly Color Text = Pc(247, 250, 255);
            internal static readonly Color Muted = Pc(189, 205, 224);
            internal static readonly Color Dim = Pc(133, 147, 171);
            internal static readonly Color Gold = Pc(255, 202, 82);
            internal static readonly Color Mint = Pc(120, 234, 207);
            internal static readonly Color Sky = Pc(132, 222, 248);
            internal static readonly Color Red = Pc(255, 139, 134);
            internal static readonly Color Ink = Pc(10, 22, 42);
            internal static readonly InFmLook Standard = new(Panel, Line, Line, Text, Muted,
                Gold, Gold, Sky, Red, Cell, stock: true);

            // Existing match snapshot only. Club colour is an accent, never a text colour.
            internal static Color Club(Color fallback)
            {
                var m = LiveMatch.MatchNow;
                return m == null ? fallback : BoardColor(m.mineHome ? m.HomePrimary : m.AwayPrimary, fallback);
            }

            internal static void Frame(VisualElement box, Color edge, float unit)
            {
                var s = box.style;
                s.borderTopWidth = new StyleFloat(3f * unit);
                s.borderTopColor = new StyleColor(edge);
                s.borderLeftWidth = s.borderRightWidth = s.borderBottomWidth = new StyleFloat(unit);
                s.borderLeftColor = s.borderRightColor = s.borderBottomColor = new StyleColor(Line);
                Round(box, 8f * unit);
            }
        }
    }
}
