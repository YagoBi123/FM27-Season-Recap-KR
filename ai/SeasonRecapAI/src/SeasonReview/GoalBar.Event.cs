using System;

namespace SeasonReview
{
    internal sealed partial class GoalBar
    {
        // Opt in on the worker, after the existing scene has supplied the exact footprint,
        // span, language and typefaces. The goal scene and the film encoder keep their own clock.
        internal static bool EventKind(string plate) => plate is "sub" or "tri2" or "tri3" or "tri4" or "tri5"
            or "check" or "stands" or "cancel" or "against";
        internal bool EventEnglish;
        internal int OffNumber, OnNumber;
        internal string[] EventWords = Array.Empty<string>();
        internal bool[] EventBadges;
        internal GoalBarInk.Shape EventLogo, EventBall;
        internal BoardArt.Picture EventSprite;
        private bool _event;
        internal bool EventEnabled
        {
            get => _event;
            set
            {
                if (!value || _event || !EventKind(Plate) || !Has(Id)) return;
                _event = true;
                EventBadges ??= new bool[2];
                _s.Bare = PaintEvent;
                _s.Crests = (side, at) => EventCrest(side);
                _s.Lines = EventLine;
            }
        }

        // A single reusable sprite for the moving motif, never a shipped league or club asset.
        internal BoardArt.Picture EventMark(bool flip)
        {
            if (Id is not ("bund" or "roar" or "road" or "lcup" or "shield" or "facup" or "pokal" or "copa" or "coppa"))
                return default;
            const int pixels = 180;
            var ink = new GoalBarInk();
            var rgba = new byte[pixels * pixels * 4];
            ink.Begin(pixels, pixels, pixels / 100f, rgba);
            const int white = 0xffffff;
            void Stamp(GoalBarInk.Shape shape, float diameter) =>
                ink.Draw(shape, 50, 50, diameter * Math.Min(1f, shape.H / Math.Max(1f, shape.W)));
            switch (Id)
            {
                case "bund":
                    if (EventBall != null) Stamp(EventBall, 98);
                    else
                    {
                        ink.Disc(50, 50, 49, 0x1b1b20);
                        ink.Disc(50, 50, 46, white);
                        if (EventLogo != null) Stamp(EventLogo, 62);
                        else
                        {
                            ink.Poly(0x18181b, 1, stackalloc float[] { 50, 31, 68, 44, 61, 65, 39, 65, 32, 44 });
                            ReadOnlySpan<float> patch = stackalloc float[] { -13, -44, 0, -48, 13, -44, 10, -37, 0, -33, -10, -37 };
                            for (int i = 0; i < 5; i++)
                            {
                                ink.Save(); ink.Move(50, 50); ink.Turn(TAU * i / 5f);
                                ink.Rect(-1.2f, -40, 2.4f, 24, 0x18181b);
                                ink.Poly(0x18181b, 1, patch);
                                ink.Restore();
                            }
                        }
                    }
                    break;
                case "roar":
                    ink.Ring(50, 50, 46, 6, 0xff7500, 1, PI / 8, TAU + PI / 8, 8);
                    ink.Ring(50, 50, 35, 2, white, 1, PI / 8, TAU + PI / 8, 8);
                    break;
                case "road":
                    ink.Disc(50, 50, 49, 0x052818);
                    ink.Ring(50, 50, 47, 2, 0x20ed59, 1);
                    for (int i = 0; i < 32; ++i)
                    {
                        ink.Save(); ink.Move(50, 50); ink.Turn(TAU * i / 32f);
                        ink.Rect(-.85f, -43, 1.7f, i % 4 == 0 ? 9 : 4, 0x1ff36b); ink.Restore();
                    }
                    if (EventLogo != null) Stamp(EventLogo, 56);
                    else
                    {
                        ink.Ring(50, 50, 25, 3, 0x1ff36b, 1);
                        ink.Poly(0x1ff36b, 1, stackalloc float[] { 40, 51, 56, 32, 65, 51, 57, 63, 47, 63 });
                    }
                    break;
                case "lcup":
                    ink.Disc(50, 50, 49, 0x006034);
                    ink.Ring(50, 50, 47, 2, 0x8aef9c, 1);
                    if (EventLogo != null) Stamp(EventLogo, 72);
                    else
                    {
                        ink.Poly(white, 1, stackalloc float[] { 9, 29, 18, 39, 37, 42, 45, 37, 55, 37, 63, 42, 82, 39, 91, 29,
                            86, 46, 67, 51, 60, 70, 54, 76, 46, 76, 40, 70, 33, 51, 14, 46 });
                        ink.Disc(43, 52, 2.5f, 0x006034); ink.Disc(57, 52, 2.5f, 0x006034);
                        ink.Pill(43, 63, 14, 6, 3, 0x006034);
                    }
                    break;
                case "shield":
                    ink.Disc(50, 50, 49, 0x9ba4af);
                    ink.Disc(50, 50, 46, white);
                    ink.Disc(50, 50, 43, 0xced5df);
                    ink.Ring(50, 50, 36, 2, white, 1);
                    ink.Disc(50, 50, 29, 0x11254c);
                    if (EventLogo != null) Stamp(EventLogo, 46);
                    else ink.Poly(0xf3f7ff, 1, stackalloc float[] { 34, 34, 66, 34, 66, 52, 61, 62, 50, 69, 39, 62, 34, 52 });
                    break;
                case "facup":
                    ink.Poly(0xbd0e27, 1, stackalloc float[] { 0, 0, 100, 0, 50, 98 });
                    ink.Rect(0, 0, 100, 5, white);
                    break;
                case "pokal":
                    ink.Ring(50, 50, 44, 10, 0xba8738, 1);
                    ink.Ring(50, 50, 45, 6, 0xf5d585, 1);
                    ink.Ring(50, 50, 47, 2, 0xfff6cb, 1);
                    break;
                case "copa":
                case "coppa":
                    bool italy = Id == "coppa";
                    for (int i = 0; i < pixels; ++i)
                    {
                        float dx = 100f / pixels, x = i * dx;
                        float y = 50 + 15 * Sin(TAU * x / (italy ? 100f : 50f));
                        if (italy)
                        {
                            ink.Rect(x, y - 24, dx, 16, 0x009354);
                            ink.Rect(x, y - 8, dx, 16, white);
                            ink.Rect(x, y + 8, dx, 16, 0xd52138);
                        }
                        else
                        {
                            ink.Rect(x, y - 8, dx, 8, 0xffcf55);
                            ink.Rect(x, y, dx, 100 - y, 0xc9002c);
                        }
                    }
                    break;
            }
            ink.Finish(flip, 0);
            return new BoardArt.Picture { W = pixels, H = pixels, Rgba = rgba, Low = flip };
        }
    }
}