using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>board-one-v1 (jacob 12-24 11:44 KST picked A '얼굴 옆 두 줄'): 정보판 and 비서 on one plate. The 비서's round picture stands at the left, the
    /// information card beside it as it is, her words in one row below. Sizes: yagobi/board-biseo-one-1224/SPEC-A.md. x and y are told in units of the
    /// board, on the whole piece (726 x 146; round-140-v1, jacob 12-26 03:43 KST "B. 동그라미를 크게": the ring was 110 on 700. The card and the row keep their width).</summary>
    internal sealed partial class BoardArt
    {
        internal sealed class One
        {
            internal const float H = 146f, CardK = .98f, RowY = 103f, RowH = H - RowY, Photo = 140f, PhotoY = 3f, Edge = 16f;
            internal float Before => (CardX - PlateX) / CardK;   // so much of the plate lies left of the card, in units of the card
            internal float PlateX, CardX, TextX, W, PlateW;   // TextX, Edge: in the row, told from the left end of the plate
            private static One Of(float plate, float card, float text) => new() { PlateX = plate, CardX = card, TextX = text, W = card + CardK * Width, PlateW = card + CardK * Width - plate };
            private static readonly One Face = Of(70f, 138f, 84f), Alone = Of(0f, 0f, 14f);
            /// <summary>bare: there is no picture of the 비서 (voice-bare-v1), so the plate is as wide as the card.</summary>
            internal static One For(bool bare) => bare ? Alone : Face;
        }

        internal sealed partial class Tone
        {
            /// <summary>The same look for a card that lies on the joined plate: no frame of its own, no title band (board-tall-v1) and no round corners but those at the top end of the plate.</summary>
            internal Tone Open(bool bare) { var t = (Tone)MemberwiseClone(); t.Joined = true; t.Alone = bare; t.Merge(); t.Id = Id + (bare ? "-" : "+"); return t; }
            internal bool Joined, Alone;
        }

        internal sealed partial class Voice
        {
            /// <summary>The words stand in the row of the joined plate: one line, without the small pictures and labels, for which there is no room.</summary>
            internal bool Joined;
            internal One Place => One.For(Bare);
            private float RowText(BoardArt art) => Place.TextX + (Bare ? art.Measure(Head, 800, 15f) + 9f : 0f);   // without her picture the row says who speaks
            private float RowRoom(BoardArt art) => Place.PlateW - RowText(art) - One.Edge;
            private float RowDots => Turns > 1 ? 10f + DotStep * Turns : 0f;

            /// <summary>singles-v1: a single 비서 piece dresses her row, whatever the card above it wears.</summary>
            internal Tone Row;
            private int RowInk(float part) => Row != null && !Urgent ? Row.Bg : Urgent ? Skin != null ? Alarm(Skin).Plate : Mix(0xe0267f, 0xa01e9a, part) : Mix(PlateAt(part), Skin == null ? Pink : Skin.Ours, Skin == null ? .12f : .14f);

            /// <summary>The plate under everything: the ground of the card goes on behind the picture, the row has a tint of its own.</summary>
            internal Picture Ground(float scale)
            {
                var c = Canvas.Empty(Place.PlateW, One.H, scale); float round = (Skin == null ? 10f : Skin.Round) * scale, from = (Place.CardX - Place.PlateX) * scale;
                if (Row == null && !Urgent && BoardLook.Of(Skin) is { Id: not null } b)
                {
                    float corner = b.Id is "road" or "copa" ? 20f : b.Id is "isle" or "coppa" ? 10f : 0f;
                    int stroke = b.Id == "shield" ? b.Clock : b.Id == "nova" ? 0x02034a : b.Id == "coppa" ? 0x08773d : b.Fill;
                    for (int y = 0; y < c.H; y++)
                    {
                        float v = (y + .5f) / scale;
                        int ink = v < One.RowY - 1f ? b.Lead : v < One.RowY + 2f ? stroke : b.Foot;
                        float cut = b.Id == "roar" ? Math.Max(0f, 12f - Math.Min(v, One.H - v)) * scale : 0f;
                        for (int x = 0; x < c.W; x++)
                        {
                            float a = corner > 0f && x > c.W / 2 ? Corner(x, y, c.W, c.H, corner * scale) : Clamp(c.W - x - cut);
                            c.Put(x, y, ink, a);
                        }
                    }
                    return c.Done();
                }
                float Part(int x) => Clamp((x + .5f - from) / (c.W - from));
                for (int x = 0; x < c.W; x++) { int ink = Skin == null ? Mix(0x160824, 0x241038, Part(x)) : Skin.Plate(Part(x));   // only the row turns to its alarm
                    for (int y = 0; y < c.H; y++) c.Put(x, y, ink, Corner(x, y, c.W, c.H, round)); }
                if (Skin != null) { var open = Skin.Open(Bare); Cloth(c, open); Hem(c, open); }
                int top = (int)Math.Round(One.RowY * scale), line = Math.Max(1, (int)Math.Round(scale));
                for (int y = top; y < c.H; y++) for (int x = 0; x < c.W; x++) c.Blend(x, y, y < top + line ? Mix(RowInk(Part(x)), White, .1f) : RowInk(Part(x)), 1f);
                if (Row?.One != null && !Urgent)
                {
                    var strip = Canvas.Empty(Place.PlateW, One.RowH, scale); strip.Fill(Row.Bg); Cloth(strip, Row);
                    for (int y = top; y < c.H && y - top < strip.H; y++) for (int x = 0; x < c.W; x++) { int i = ((y - top) * strip.W + x) * 4; c.Blend(x, y, strip.Px[i] << 16 | strip.Px[i + 1] << 8 | strip.Px[i + 2], 1f); }
                }
                return c.Done();
            }

            /// <summary>The frame of a theme, over the card and the row. Empty for the plain look.</summary>
            internal Picture Frame(float scale)
            {
                if (Skin == null || Skin.Wear is "" or "bill" or "groovy" || CompArt.Of(Skin.Wear) != null) return default;   // these have none, or tear the paper itself
                var c = Canvas.Empty(Place.PlateW, One.H, scale); c.Clear = true; BoardArt.Edge(c, 0f, Skin, One.H, Place.PlateW); return c.Done();
            }

            internal Picture RowPortrait(BoardArt art, float scale, Picture photo) { var c = Canvas.Empty(One.Photo, One.Photo, scale); if (Deco != null) return Framed(art, c, One.Photo, photo); return Round(art, c, One.Photo, 4f, 30f, photo); }

            /// <summary>One row of words, in the middle of the row; the page dots at its right end.</summary>
            internal Picture RowWords(BoardArt art, float scale)
            {
                if (Row != null) { var own = (Voice)MemberwiseClone(); own.Skin = Row; own.Row = null; return own.RowWords(art, scale); }
                var (size, rows) = Rows(art); var c = Canvas.Empty(Place.PlateW, One.RowH, scale); c.Clear = true; float x = RowText(art), mid = One.RowH / 2f;
                if (!Urgent && BoardLook.Of(Skin) is { Id: not null } b)
                {
                    int bright = Contrast(b.Fill, b.Foot) >= 4.5 ? b.Fill : Contrast(b.Lead, b.Foot) >= 4.5 ? b.Lead : b.OnFoot;
                    if (Bare) art.Text(c, Head, 800, 15f, Place.TextX, mid + .356f * 15f, bright);
                    foreach (var r in rows[0]) x = art.Text(c, r.Text, Weight, size, x, mid + .356f * size, r.Kind is 1 or 2 ? bright : b.OnFoot);
                    for (int i = 0; i < Turns && Turns > 1; i++) c.Disc(RowDotX + DotStep * i, mid, 3f, i == Turn ? bright : Mix(b.Foot, b.OnFoot, .35f));
                    return c.Done();
                }
                if (Bare) art.Text(c, Head, 800, 15f, Place.TextX, mid + .356f * 15f, Skin == null ? Urgent ? 0xffffff : 0xff7fae : Urgent ? White : Skin.Light ? Skin.Big : Skin.Head >= 0 ? Skin.Ours : Skin.Tag);
                foreach (var r in rows[0]) x = art.Text(c, r.Text, Weight, size, x, mid + .356f * size, RunInk(r));
                for (int i = 0; i < Turns && Turns > 1; i++) c.Disc(RowDotX + DotStep * i, mid, 3f, i == Turn ? Skin == null ? Urgent ? 0xffffff : Pink : White : Mix(RowInk(.9f), White, .35f));
                return c.Done();
            }
            /// <summary>Middle of the first page dot, told from the left end of the plate.</summary>
            internal float RowDotX => Place.PlateW - One.Edge - DotStep * (Turns - 1) - 3f;
        }
    }
}
