using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace SeasonReview
{
    /// <summary>cast-move-v1 (jacob 12-26 "이것도 움직이거나 끌수있게해줘"): what a card of the broadcast graphics needs to be pulled elsewhere, closed or switched off.
    /// While the mouse is over a card a strip stands on it, outside the card, so no word is covered. System only: the places, the strip and what a press on it means.
    /// Units of CastInk.</summary>
    internal sealed class CastGrip
    {
        internal enum Spot { None, Pull, Off, Settings, Close, Size, Less, Undo }
        internal struct Area { internal float X, Y, W, H; internal bool Has(float x, float y, float by = 0f) => W > 0 && x >= X - by && x <= X + W + by && y >= Y - by && y <= Y + H + by; internal bool Meets(Area o) => W > 0 && o.W > 0 && X < o.X + o.W && o.X < X + W && Y < o.Y + o.H && o.Y < Y + H; }

        internal bool Plain;   // the sample of '배치 바꾸기': pulled and sized only, so no buttons that would do nothing

        internal int Less;   // the button 덜 보기: 0 = none (it comes once a match anyway), 1 = there, 2 = chosen

        internal const float High = 30, Gap = 2, Least = 330, PlainLeast = 130;
        private const float Button = 24, OffWide = 76, LessWide = 66, UndoWide = 76;
        private float Grab => Plain ? 32f : 28f;
        internal const float Smallest = .7f, Largest = 1.6f;
        internal Area Card, Strip, Knob;   // Knob: pulled, it makes the card larger or smaller
        internal float See = 1f;   // see-v1: how much of the graphics is seen; in the file as one more place, "see - - 0.8", that older versions pass over
        private readonly Dictionary<string, (float X, float Y, float Z)> _places = new();   // X, Y NaN = the first place, only the size is another one

        // ---- the places, one line in one file: "corner 14 620 1.2 path - - .9": left edge, the edge that stays (foot or top), size ----
        // Match corners and goal paths move together. The separate pre-match
        // and result seats keep their position when the shared size is reset.
        internal void ResetSample(string place)
        {
            See = 1;
            foreach (string id in CastScene.Places)
                if (id == place || (place is "corner" or "path") && (id is "corner" or "path")) _places.Remove(id);
                else if (_places.TryGetValue(id, out var p)) _places[id] = (p.X, p.Y, 1);
        }
        internal void Read(string text)
        {
            _places.Clear(); See = 1f;
            var w = (text ?? "").Split(new[] { ' ', '\r', '\n', '\t' }, StringSplitOptions.RemoveEmptyEntries);
            for (int i = 0; i + 3 < w.Length; i += 4)
                if (w[i] == "see") See = InFmSizeState.SeeStep(Num(w[i + 3]));
                else if (Array.IndexOf(CastScene.Places, w[i]) >= 0 && Num(w[i + 3]) is var z && float.IsFinite(z)) _places[w[i]] = Num(w[i + 1]) is var x && Num(w[i + 2]) is var y && float.IsFinite(x + y) ? (x, y, z) : (float.NaN, float.NaN, z);
        }
        private static float Num(string text) => float.TryParse(text, NumberStyles.Float, CultureInfo.InvariantCulture, out float v) && Math.Abs(v) < 1e5f ? v : float.NaN;
        internal string Write()
        {
            var sb = new StringBuilder();
            foreach (var one in _places) { var p = one.Value; sb.Append(sb.Length > 0 ? " " : "").Append(one.Key).Append(float.IsNaN(p.X) ? " - -" : FormattableString.Invariant($" {p.X:0.#} {p.Y:0.#}")).Append(FormattableString.Invariant($" {p.Z:0.##}")); }
            if (See < 1f) sb.Append(sb.Length > 0 ? " " : "").Append(FormattableString.Invariant($"see - - {See:0.##}"));
            return sb.ToString();
        }
        // cast-one-v1 (jacob 12-27 "라리가식얘들은 하나로모아"): all of them have one size, and the small card and the way of a goal, never up together, one place.
        // A file with places of their own keeps them until one of the two is pulled.
        private bool Own(string place) => _places.TryGetValue(place, out var p) && float.IsFinite(p.X);
        private bool Shares(CastScene scene) => scene.Place == "path" && !Own("path") && Own("corner");
        /// <summary>The foot of the card stays, not its top.</summary>
        internal bool Low(CastScene scene) => scene.Low || Shares(scene);
        /// <summary>The scorer card: the way of a goal never lies on it when it stands where the small cards were put. W 0 = none is up.</summary>
        internal Area Keep;
        internal float Zoom(string place) => _places.TryGetValue(place, out var p) ? Math.Clamp(p.Z, Smallest, Largest) : 1f;
        /// <summary>Where a small card of this size will stand in the lower left, before it is drawn.</summary>
        internal Area Corner(float w, float h)
        {
            float z = Zoom("corner"), x = 14, foot = 620; if (Own("corner")) { var p = _places["corner"]; x = p.X; foot = p.Y; }
            return new Area { X = x, Y = foot - h * z, W = w * z, H = h * z };
        }
        /// <summary>The card stands there now (its left and top edge, and how high it is).</summary>
        internal void Put(CastScene scene, float x, float y, float high)
        {
            float zoom = Zoom(scene.Place);
            if (scene.Place is "corner" or "path") { _places["corner"] = (x, y + high, zoom); _places["path"] = (float.NaN, float.NaN, zoom); }
            else _places[scene.Place] = (x, scene.Low ? y + high : y, zoom);
        }
        /// <summary>True = another size than before. Steps of 5 %.</summary>
        internal bool Size(CastScene scene, float zoom)
        {
            zoom = (float)Math.Round(Math.Clamp(zoom, Smallest, Largest) * 20) / 20f;
            if (Math.Abs(zoom - Zoom(scene.Place)) < .01f) return false;
            foreach (string place in CastScene.Places) _places[place] = _places.TryGetValue(place, out var p) ? (p.X, p.Y, zoom) : (float.NaN, float.NaN, zoom);
            return true;
        }
        /// <summary>The size for a mouse that took the knob at (gx, gy) and is at (x, y) now: how far it stands from the corner that stays.</summary>
        internal float Pulled(CastScene scene, Area card, float zoom, float gx, float gy, float x, float y)
        {
            float cx = card.X, cy = Low(scene) ? card.Y + card.H : card.Y, ax = gx - cx, ay = gy - cy, far = ax * ax + ay * ay;
            return far < 1 ? zoom : zoom * ((x - cx) * ax + (y - cy) * ay) / far;
        }

        /// <summary>How large this card is drawn and how far from its first place: where it was put, and always wholly on the screen. True = other than before.</summary>
        internal bool Shift(CastScene scene, Area first, float wide, float high)
        {
            var at = _places.TryGetValue(scene.Place, out var p) ? p : (X: float.NaN, Y: float.NaN, Z: 1f); bool shares = Shares(scene), low = Low(scene);
            if (shares) { var corner = _places["corner"]; at = (corner.X, corner.Y, at.Z); }
            float z = Math.Min(Math.Clamp(at.Z, Smallest, Largest), Math.Min(wide / first.W, high / first.H)), h = first.H * z;
            float x = float.IsNaN(at.X) ? first.X : at.X, edge = float.IsNaN(at.Y) ? low ? first.Y + first.H : first.Y : at.Y, y = low ? edge - h : edge;
            if (shares || scene is CastGoal { Turf: not null }) (x, y) = Beside(In(x, wide - first.W * z), In(y, high - h), first.W * z, h, wide, high);
            float dx = In(x, wide - first.W * z) - first.X * z, dy = In(y, high - h) - first.Y * z;
            if (Math.Abs(dx - scene.Dx) < .05f && Math.Abs(dy - scene.Dy) < .05f && Math.Abs(z - scene.Z) < .001f) return false;
            scene.Dx = dx; scene.Dy = dy; scene.Z = z; return true;
        }
        // Off the scorer card: above it, under it, or at its side, whichever is nearest and has room.
        private (float X, float Y) Beside(float x, float y, float w, float h, float wide, float high)
        {
            const float room = 8; var me = new Area { X = x, Y = y, W = w, H = h };
            if (!me.Meets(Keep)) return (x, y);
            var best = (x, y); float least = float.MaxValue;
            void Try(float tx, float ty)
            {
                if (tx < 0 || ty < 0 || tx + w > wide || ty + h > high || Math.Abs(tx - x) + Math.Abs(ty - y) is var far && far >= least) return;
                least = far; best = (tx, ty);
            }
            Try(x, Keep.Y - room - h); Try(x, Keep.Y + Keep.H + room); Try(Keep.X + Keep.W + room, y); Try(Keep.X - room - w, y);
            return best;
        }
        private static float In(float v, float most) => Math.Clamp(v, 0f, Math.Max(0f, most));

        // ---- the strip ----
        private static readonly Area Bench = new() { X = 0, Y = 64, W = 277, H = 68 };   // FM's card of substitutions with its buttons
        /// <summary>Above the card; under it when there is no room, or the scorer card (keep) or FM's buttons lie there.</summary>
        internal void Seat(CastScene scene, Area card, Area keep, float wide, float high)
        {
            Card = card;
            float w = Math.Max(card.W, Plain ? PlainLeast : Least);   // Least: room for the buttons, which the sample has not
            float height = Plain ? 32f : High;
            Strip = new Area { X = In(card.X, wide - w), Y = card.Y - Gap - height, W = w, H = height };
            var under = Strip; under.Y = card.Y + card.H + Gap;
            if ((Strip.Y < 0 || Strip.Meets(keep) || Strip.Meets(Bench)) && under.Y + height <= high) Strip = under;
            else if (Strip.Y < 0) Strip.Y = 0;
            // Outside the card at the corner that moves; no room there = inside it.
            Knob = new Area { X = card.X + card.W + Gap, Y = Low(scene) ? card.Y : card.Y + card.H - Grab, W = Grab, H = Grab };
            if (Knob.X + Grab > wide) Knob.X = card.X + card.W - Grab;
        }

        /// <summary>said: the strip holds words and 되돌리기 only.</summary>
        internal Spot At(float x, float y, bool said = false)
        {
            if (said) return Strip.Has(x, y) && x >= Strip.X + Strip.W - 3 - UndoWide ? Spot.Undo : Spot.None;
            if (Knob.Has(x, y)) return Spot.Size;
            if (Strip.Has(x, y))
            {
                if (Plain) return Spot.Pull;
                float right = Strip.X + Strip.W - 3;
                if (x >= right - Button) return Spot.Close;
                if (x >= right - 2 * Button - 3 && x <= right - Button - 3) return Spot.Settings;
                if (x >= right - 2 * Button - 6 - OffWide && x <= right - 2 * Button - 6) return Spot.Off;
                if (Less > 0 && x >= right - 2 * Button - 9 - OffWide - LessWide && x <= right - 2 * Button - 9 - OffWide) return Spot.Less;
                return Spot.Pull;
            }
            return Card.Has(x, y) ? Spot.Pull : Spot.None;
        }

        /// <summary>said: the words that stand there instead of the buttons once the graphic was switched off.</summary>
        internal void Draw(CastInk k, CastTone c, CastScene scene, Spot hot, string said)
        {
            const int back = 0x0e1f26, ink = 0xffffff; float y = Strip.Y, mid = y + Strip.H / 2, right = Strip.X + Strip.W - 3;
            k.Box(Strip.X, y, Strip.W, Strip.H, 5, back);
            if (said != null) { k.Say(said, Strip.X + 10, mid, Strip.W - UndoWide - 20, 14, ink); Press(right - UndoWide, UndoWide, Spot.Undo); k.Say("되돌리기", right - UndoWide + 4, mid, UndoWide - 8, 13.5f, ink, 1, 0); return; }
            for (int i = 0; i < 6; i++) k.Dot(Strip.X + 11 + i % 2 * 6, mid - 6 + i / 2 * 6, 1.7f, 0xa1ffd9, 1);
            k.Say(hot == Spot.Size ? "크기 " + (int)Math.Round(scene.Z * 100) + "%" : "끌어서 옮기기", Strip.X + 26, mid, Plain ? Strip.W - 36 : right - 2 * Button - OffWide - (Less > 0 ? LessWide + 3 : 0) - 14 - Strip.X - 26, Plain ? 14f : 13.5f, 0xa1ffd9);
            if (!Plain) Buttons();
            // the knob: an arrow with two heads, towards the corner that moves
            float nx = Knob.X, ny = Knob.Y, m = Grab / 2, up = Low(scene) ? -1 : 1; bool on = hot == Spot.Size; int mark = on ? 0x2a1500 : ink;
            k.Box(nx, ny, Grab, Grab, 6, on ? 0xffca64 : c.Accent); if (!on) k.Box(nx + 1.5f, ny + 1.5f, Grab - 3, Grab - 3, 5, back);
            void Head(float sx) { k.Start(); k.To(nx + m + sx * 7.5f, ny + m + up * sx * 7.5f); k.To(nx + m + sx * 7.5f - sx * 7, ny + m + up * sx * 7.5f); k.To(nx + m + sx * 7.5f, ny + m + up * sx * .5f); k.Fill(mark, 1); }
            k.Line(nx + m - 5, ny + m - up * 5, nx + m + 5, ny + m + up * 5, mark, 1, 2.4f); Head(1); Head(-1);
            void Buttons()
            {
                Press(right - 2 * Button - 6 - OffWide, OffWide, Spot.Off); k.Say("그만 보기", right - 2 * Button - 2 - OffWide, mid, OffWide - 8, 13.5f, ink, 1, 0);
                if (Less > 0) { float lx = right - 2 * Button - 9 - OffWide - LessWide; Press(lx, LessWide, Spot.Less, Less == 2); k.Say("덜 보기", lx + 4, mid, LessWide - 8, 13.5f, Less == 2 ? 0x1a1405 : ink, 1, 0); }
                float gx = right - 2 * Button - 3; Press(gx, Button, Spot.Settings);
                for (int i = 0; i < 3; i++) { float at = mid - 5 + i * 5; k.Box(gx + 5, at - .8f, 14, 1.6f, 0, ink); k.Dot(gx + (i == 1 ? 15 : 9), at, 2.3f, ink, 1); }
                float cx = right - Button; Press(cx, Button, Spot.Close);
                k.Line(cx + 7.5f, mid - 4.5f, cx + 16.5f, mid + 4.5f, ink, 1, 2); k.Line(cx + 16.5f, mid - 4.5f, cx + 7.5f, mid + 4.5f, ink, 1, 2);
            }
            void Press(float x, float w, Spot what, bool on = false) { k.Box(x, mid - 12, w, 24, 4, c.Accent, .85f); k.Box(x + 1, mid - 11, w - 2, 22, 3, on ? 0xffca64 : hot == what ? 0x3a4650 : 0x0d0f14); }
        }
    }
}
