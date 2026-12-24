using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // Values from design/sets. A family has a one-letter ID, distinct from the
    // wardrobe's palette IDs. In particular B has a dark header on a light body.
    internal readonly partial struct InFmLook
    {
        private static readonly InFmLook ClubImpact = new("a", 0x101e33, 0x081425, 0x152941, 0x35485f,
            0xf6f9ff, 0xbdcee3, 0xa7bdd6, 0xffce59, 0x85dbfa, 0xff8b86, 6f, false);
        private static readonly InFmLook DataDesk = new("b", 0xf9fbfc, 0x0b263f, 0xe2f0ef, 0xb9d2d3,
            0x0c2944, 0x405b70, 0x405b70, 0x065d5b, 0x144c95, 0xa92a32, 4f, true);
        private static readonly InFmLook NightMatch = new("c", 0x1b1839, 0x100f29, 0x2c2554, 0x49416f,
            0xfcfaff, 0xd0cbef, 0xb7b2de, 0xcefa69, 0xc7bcff, 0xff908e, 10f, false);
        private static readonly InFmLook Touchline = new("d", 0x063831, 0x052e29, 0x0e463f, 0x316259,
            0xf6fffc, 0xc0ddd6, 0xaed2cb, 0x83f4cf, 0xa3ddff, 0xffae9f, 22f, false);
        private static readonly InFmLook Bulletin = new("e", 0xf3ddbc, 0xf3ddbc, 0xebd0a8, 0xbea17c,
            0x271e18, 0x614630, 0x674832, 0xa22a1b, 0x7c251b, 0x962115, 0f, true);
        private static readonly InFmLook HomeEnd = new("f", 0x1e2424, 0x101514, 0x101514, 0x47504d,
            0xfff8e8, 0xcbd3cc, 0xafbeb4, 0xffbb48, 0xb6e2d6, 0xff948a, 8f, false);

        private static readonly InFmLook GroundLight = new("g", 0x091c20, 0x103836, 0x112d31, 0x42615f,
            0xf4faf8, 0xbccfcd, 0xacc6c4, 0xd0fb72, 0x9cdcff, 0xffb497, 9f, false);

        internal static InFmLook FamilyById(string id) => id switch
        {
            "a" => ClubImpact, "b" => DataDesk, "c" => NightMatch,
            "d" => Touchline, "f" => HomeEnd, "g" => GroundLight, _ => Bulletin
        };

        internal bool Family => Concept || Id is "a" or "b" or "c" or "d" or "e" or "f" or "g";
        internal Color HeadText => Concept ? ConceptHeadText : Id == "b" ? Color.white : Text;
        internal Color HeadAccent => Concept ? ConceptHeadText : Id == "b" ? Hex(0x7ef5ce) : Accent;
        internal Color OnAccent => Id switch
        {
            "a" => Head, "c" => Hex(0x161135), "d" => Hex(0x032e26),
            "e" => Hex(0xfff5e0), "f" => Hex(0x1a180d), "g" => Hex(0x0a2324),
            "arcade" => Hex(0x14104a), "depart" => Hex(0x15171a), "najeon" => Hex(0x0a2420), _ => Light ? Color.white : Bg
        };
        internal Color Hot => Id switch
        {
            "a" => Hex(0x88233d), "b" => Hex(0xa0f1d8), "c" => Hex(0xcdff65),
            "e" => Hex(0xa52b1b), "manga" => Hex(0xffd400), "arcade" => Hex(0x2a2796),
            "depart" => Hex(0x3b3520), "najeon" => Hex(0x14444a), "jersey" => Hex(0xffe08a),
            "alley" => Hex(0x43203a), "snack" => Hex(0xffe75e), "bill" => Hex(0xd9d3c4), "groovy" => Hex(0xf0a51f), _ => Accent
        };
        internal Color HotText => Id switch
        {
            "a" => Color.white, "b" => Hex(0x073334), "d" => Head,
            "e" => Hex(0xfff3d9), "f" => Hex(0x161711), "manga" => Text, "arcade" => Accent,
            "depart" => Accent, "najeon" => Text, "jersey" => Text,
            "alley" => Hex(0xffd95e), "snack" => Text, "bill" => Text, "groovy" => Text, _ => OnAccent
        };
        internal Color Track => Id switch
        {
            "a" => Hex(0x48586b), "b" => Hex(0xcbdbdb), "c" => Hex(0x524b77),
            "d" => Hex(0x34655e), "e" => Hex(0xd7bf99), "f" => Hex(0x46514d), "g" => Hex(0x324d4f),
            "manga" => Hex(0xffffff), "arcade" => Hex(0x2a2870), "depart" => Hex(0x3a3f47), "najeon" => Hex(0x5a4030), "jersey" => Hex(0xdccba4),
            "alley" => Hex(0x3a2e48), "snack" => Hex(0xd9d5c8), "bill" => Hex(0xd2ccbe), "groovy" => Hex(0xe0c88f), _ => Divider
        };
        internal Color Rim => Id switch
        {
            "a" => Hex(0x13263b), "b" => Head, "c" => Hex(0x52458c),
            "d" => Hex(0x0c4b41), "e" => Text, "f" => Hex(0x111514), "g" => Hex(0x42615f),
            "manga" => Text, "arcade" => Text, "depart" => Hex(0x15171a), "najeon" => Hex(0xb88f45), "jersey" => Accent,
            "alley" => Hex(0xff5fab), "snack" => Hex(0xb9bdc4), "bill" => Text, "groovy" => Hex(0xd9501e), _ => Border
        };
        internal Color Alt => Id switch { "b" => Hex(0xf0f6f6), "e" => Hex(0xf1d8b4),
            "arcade" or "najeon" or "jersey" or "alley" or "bill" => Color.clear, _ => Cell };
    }

    internal sealed partial class ReportPanel
    {
        // Per-piece precedence stays with the existing worn-set resolver.
        // Snapshot on the ordinary switch cadence so one render never mixes two HTTP saves.
        private string _familyId = InFmCfg.DefaultGoalLook;
        // style-h-v1 (jacob 12-22 picked A 방송 유리판): H is the stock glass set itself, so it has no family palette
        // and no R3 shape. A–G keep their own look; a worn 중계 세트 still wins piece by piece.
        private bool GlassStyle => _familyId == "h";
        // goal-base-v1: the centre goal is one shape in every broadcast look (InFmGoalLab), so its lettered bands of styles a, c and e rest.
        private string R3Style(string piece) => piece != "goal" && PieceStock(piece) && !GlassStyle ? _familyId : string.Empty;
        private InFmLook FamilyLook(string piece) => PieceStock(piece) && !GlassStyle
            ? InFmLook.FamilyById(_familyId) : PieceLook(piece);

        // Static floodlights, created once per G header on the UI thread.
        // Use percentages within the mark so resizing never rebuilds its children.
        private static VisualElement GroundLights(VisualElement parent, float unit, bool first = false)
        {
            var mark = new VisualElement { pickingMode = PickingMode.Ignore };
            mark.style.width = 26 * unit;
            mark.style.height = 12 * unit;
            mark.style.flexShrink = 0;
            var look = InFmLook.FamilyById("g");
            for (int i = 0; i < 8; ++i)
            {
                var lamp = BandBox(mark);
                lamp.style.left = new StyleLength(Length.Percent(25 * (i % 4)));
                lamp.style.top = new StyleLength(Length.Percent(i < 4 ? 0 : 56));
                lamp.style.width = new StyleLength(Length.Percent(18));
                lamp.style.height = new StyleLength(Length.Percent(40));
                lamp.style.backgroundColor = new StyleColor(i < 4 ? look.Text : look.Accent);
            }
            if (first) parent.Insert(0, mark);
            else parent.Add(mark);
            return mark;
        }

        private static void GroundHeader(ref VisualElement mark, VisualElement header, InFmLook look, float unit)
        {
            if (look.Id == "g" && mark == null)
            {
                mark = GroundLights(header, unit, true);
                mark.style.marginLeft = mark.style.marginRight = 5 * unit;
                mark.style.alignSelf = Align.Center;
            }
            if (mark != null) SetScorerDisplay(mark, look.Id == "g");
        }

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
