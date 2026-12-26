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
            "arcade" => Hex(0x14104a), "depart" => Hex(0x15171a), "najeon" => Hex(0x0a2420),
            "crst" => Light ? Color.white : Hex(0x10224f), "dlab" => Hex(0x1c0e2f), "nova" => Hex(0x05024a), "fcut" => Hex(0x07150c), _ when CompArt.Of(Id) is { } k => Hex(k.Light ? 0xffffff : k.Low), _ => Light ? Color.white : Bg
        };
        internal Color Hot => Id switch
        {
            "a" => Hex(0x88233d), "b" => Hex(0xa0f1d8), "c" => Hex(0xcdff65),
            "e" => Hex(0xa52b1b), "manga" => Hex(0xffd400), "arcade" => Hex(0x2a2796),
            "depart" => Hex(0x3b3520), "najeon" => Hex(0x14444a), "jersey" => Hex(0xffe08a),
            "alley" => Hex(0x43203a), "snack" => Hex(0xffe75e), "bill" => Hex(0xd9d3c4), "groovy" => Hex(0xf0a51f),
            "crst" => Light ? Hex(0x15171c) : Hex(0xffe08a), "hanji" => Hex(0xb3261e), "pure" => Hex(0x0a6fe0), "dlab" => Hex(0xf7478f), "metro" => Hex(0x1f4fd8), "isle" => Hex(0xe4ff1a), "nova" => Hex(0x1a35ff), "fcut" => Hex(0x1fe06c), _ when CompArt.Of(Id) is { } k => Hex(k.Fill), _ => Accent
        };
        internal Color HotText => Id switch
        {
            "a" => Color.white, "b" => Hex(0x073334), "d" => Head,
            "e" => Hex(0xfff3d9), "f" => Hex(0x161711), "manga" => Text, "arcade" => Accent,
            "depart" => Accent, "najeon" => Text, "jersey" => Text,
            "alley" => Hex(0xffd95e), "snack" => Text, "bill" => Text, "groovy" => Text,
            "hanji" => Hex(0xfff4e2), "isle" => Text, "nova" => Color.white, _ when CompArt.Of(Id) is { } k => Hex(k.FillInk), _ => OnAccent
        };
        internal Color Track => Id switch
        {
            "a" => Hex(0x48586b), "b" => Hex(0xcbdbdb), "c" => Hex(0x524b77),
            "d" => Hex(0x34655e), "e" => Hex(0xd7bf99), "f" => Hex(0x46514d), "g" => Hex(0x324d4f),
            "manga" => Hex(0xffffff), "arcade" => Hex(0x2a2870), "depart" => Hex(0x3a3f47), "najeon" => Hex(0x5a4030), "jersey" => Hex(0xdccba4),
            "alley" => Hex(0x3a2e48), "snack" => Hex(0xd9d5c8), "bill" => Hex(0xd2ccbe), "groovy" => Hex(0xe0c88f),
            "hanji" => Hex(0xd3c6a9), "pure" => Hex(0xd9dde5), "dlab" => Hex(0x3d2460), "metro" => Hex(0xd9dee6), "isle" => Hex(0xe6dde8), "nova" => Hex(0x1a2190), "fcut" => Hex(0x31364a), _ when CompArt.Of(Id) is { } k => Hex(k.Track), _ => Divider
        };
        internal Color Rim => Id switch
        {
            "a" => Hex(0x13263b), "b" => Head, "c" => Hex(0x52458c),
            "d" => Hex(0x0c4b41), "e" => Text, "f" => Hex(0x111514), "g" => Hex(0x42615f),
            "manga" => Text, "arcade" => Text, "depart" => Hex(0x15171a), "najeon" => Hex(0xb88f45), "jersey" => Accent,
            "alley" => Hex(0xff5fab), "snack" => Hex(0xb9bdc4), "bill" => Text, "groovy" => Hex(0xd9501e),
            "hanji" => Hex(0x17130f), "pure" => Hex(0xf5f5f7), "dlab" => Hex(0x3d2460), "metro" => Hex(0x1f4fd8), "isle" => Color.white, "nova" => Hex(0x2f45e0), "fcut" => Hex(0x2c7c72), _ when CompArt.Of(Id) is { } k => Hex(k.Light ? k.Low : k.Fill), _ => Border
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

        // set-purple-v1 (jacob 12-24, all in-match pieces as one set, "A. 지금 보라판으로 모두 맞추기"): the substitution, the notices, the shootout,
        // the player board and the match record wear the colours of the info board. Colours only: no size, place or line of text changes here.
        // With the club colour setting on they take the managed club's tone, the same one the board has (BoardArt.OfClub).
        private static class Set51
        {
            private static readonly Color[] Purple =
            {
                Pc(28, 12, 46), Pc(42, 20, 68), Pc(53, 25, 79), Pc(36, 16, 56), Pc(76, 45, 104),
                Pc(244, 246, 249), Pc(213, 195, 228), Pc(171, 148, 192), Pc(255, 127, 174), Pc(111, 227, 165),
                Pc(184, 155, 232), Pc(255, 157, 77), Pc(27, 11, 44), Pc(255, 74, 134), Pc(106, 31, 168)
            };
            private static Color[] _wear = Purple;
            private static string _of = "";
            private static InFmLook? _standard;
            internal static Color[] Wearing => _wear;   // a painted piece keeps this to find its colours again after a change
            internal static Color Panel => _wear[0];
            internal static Color Head => _wear[1];
            internal static Color Cell => _wear[2];
            internal static Color Sub => _wear[3];
            internal static Color Line => _wear[4];
            internal static Color Text => _wear[5];
            internal static Color Muted => _wear[6];
            internal static Color Dim => _wear[7];
            internal static Color Gold => _wear[8];   // the accent of the set: pink, or the club's own
            internal static Color Mint => _wear[9];
            internal static Color Sky => _wear[10];
            internal static Color Red => _wear[11];
            internal static Color Ink => _wear[12];
            internal static Color Edge => _wear[13];
            internal static Color Side => _wear[14];   // the board's slanted panel, one flat colour
            internal static InFmLook Standard => _standard ??= new InFmLook(Panel, Line, Line, Text, Muted,
                Gold, Edge, Sky, Red, Cell, stock: true);

            /// <summary>null = the stock purple. True when the colours changed, so what is on the screen has to be painted again.</summary>
            internal static bool Wear(BoardArt.Tone tone)
            {
                string of = tone?.Id ?? "";
                if (of == _of) return false;
                _of = of; _standard = null;
                if (tone == null) { _wear = Purple; return true; }
                static Color C(int rgb) => P4Rgb(rgb);
                Color bg = C(tone.Bg), bg2 = C(tone.Bg2), track = C(tone.Track), panel = Color.Lerp(bg, bg2, .4f), soft = C(tone.Soft);
                _wear = new[]
                {
                    panel, Color.Lerp(bg2, track, .4f), track, bg2, Color.Lerp(track, soft, .18f),
                    C(tone.Ink), soft, Color.Lerp(soft, bg, .24f), C(tone.Lit), Purple[9],
                    C(tone.Theirs), Purple[11], bg, C(tone.Ours), C(tone.Side2)
                };
                return true;
            }

            /// <summary>The same part of the set in the colours worn now; a colour that is not of the set stays.</summary>
            internal static Color Now(Color old, Color[] was)
            {
                if (ReferenceEquals(was, _wear)) return old;
                for (int i = 0; i < was.Length; i++) if (was[i] == old) return _wear[i];
                return old;
            }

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
                Round(box, 10f * unit);
            }
        }
    }
}
