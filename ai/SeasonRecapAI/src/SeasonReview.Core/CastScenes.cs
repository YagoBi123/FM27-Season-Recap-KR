using System;
using System.Globalization;
using System.Collections.Generic;
using System.Linq;
using static SeasonReview.CastInk;

namespace SeasonReview
{
    // laliga-cast-v1 (jacob 12-26 "여섯 가지 다", "일곱 가지", "우선 다 만들어보고 별로면 그것만빼고"): the broadcast graphics, each on its own so that any of
    // them can be taken out. A scene only says what is on the screen at a time (CastInk); nothing here knows FM.
    // jacob 12-26 "위에 정보창이랑 겹치는건없는건가" + "서로의 시너지가나게": every scene keeps to its place. Left column under FM's score (x 8 to 408),
    // the lower band that ends before the fan chat (x to 1186, y 408 to 632), and the grass. The place of the 정보판 (top centre) stays free.
    internal abstract class CastScene
    {
        internal const float Leave = .35f;
        // The scheduler can begin closing a little early. Keep its end time even on a replay.
        protected void GoalFade(CastInk k, float t)
        {
            if (t <= Length - Leave || Follows) return;
            float q = Seg(t, Length - .27f, .27f);
            k.A = 1f - q * q * (3f - 2f * q);
        }
        protected const float Veil = .62f;   // how solid the lines are that lie on the grass: the match shows through (jacob 12-26)
        internal string Kind; internal float Length = 6f, Dx, Dy, Z = 1f;   // Z: how large the user made its card; Dx, Dy: how far that then lies from its first place
        // corner-v2 (jacob 12-26 "왼쪽밑에나오게할까 이번에 추가한 오버레이들"): the small cards share one place and one size, so moving one moves them all.
        internal static readonly string[] Places = { "corner", "path", "race", "duel" };
        internal virtual string Place => "corner";
        /// <summary>The foot of the card stays where it is when it gets another height or size; false = its top.</summary>
        internal virtual bool Low => true;
        /// <summary>Drawn on the pitch, so it has to follow the camera in every frame.</summary>
        internal virtual bool Grass => false;
        // grass-cast-v1 (jacob 12-28): what has a place lies on the pitch itself, as long as the camera is followed and shows that place; else it is the card it was.
        internal bool Stopped;   // the line on the grass has its end
        internal bool Trial;   // made up for the test: it says so, and what goes on in the match does not end it
        internal CastTurf Turf; internal bool Flip; internal List<(double X, double Y)> Trail;   // Flip: its side attacks towards x = 0
        internal bool Follows => Grass || Turf != null;
        /// <summary>A card at the left edge: it comes from there and goes back there.</summary>
        internal virtual bool Slides => !Follows && Place is ("corner" or "path");
        /// <summary>It belongs to half-time and goes when they play again.</summary>
        internal virtual bool Break => false;
        /// <summary>The first second from which nothing moves any more.</summary>
        internal virtual float Still => 2.4f;
        /// <summary>Nothing moves at t although more is to come: the frame that is there can stay.</summary>
        internal virtual bool Holds(float t) => false;
        /// <summary>The 정보판 and the 비서 rest while it is up. "" = no; "rank" = only while the board shows the table; "all" = always.</summary>
        internal virtual string Rests => "";
        internal abstract void Draw(CastInk k, CastTone c, ICastEye eye, float t);

        internal float Rest => Still + (Slides && Enter.Way != CastEnter.Way.None ? CastEnter.Late : 0f);
        internal CastEnter.Look Enter;   // cast-enter-v1: the way in of the competition being played
        internal void Frame(CastInk k, CastTone c, ICastEye eye, float t)
        {
            float leave = !Follows && this is (CastDir or CastXi or CastPlate or CastDuel or CastFlip or CastPen) ? .27f : Leave;
            float q = Seg(t, Length - leave, leave); k.A = 1f - q * q * (3f - 2f * q);
            // soft-v1: a card goes out to the side it came from, slowly at first
            k.Lay(Z, Dx - (Slides ? 28f * q * q * Z : 0f), Dy); bool own = Slides && Enter.Way != CastEnter.Way.None; if (Turf != null) Lay(k, c, eye, t); else Draw(k, c, eye, own ? Math.Max(CastEnter.Ahead, t - CastEnter.Late) : t); if (Best.Length > 0 && k.Body.W > 0) Ribbon(k, t); k.Lay(1f, 0f, 0f); k.A = 1f;
            if (own && t < CastEnter.Takes && k.Body.W > 0) { var b = k.Body; CastEnter.Apply(k, Enter, t, b.X * Z + Dx, b.Y * Z + Dy, b.W * Z, b.H * Z, Z); k.Lay(1f, 0f, 0f); }
        }

        private void Lay(CastInk k, CastTone c, ICastEye eye, float t)
        {
            Turf.Begin(Flip, eye); Turf.Fade = k.A; Turf.Wear(c); CastLay.Draw(this, Turf, t); float a = k.A; k.A = 1f; k.Lay(1f, 0f, 0f); if (!Turf.Deep) Turf.Into(k); Turf.Stand(k); k.A = a; k.Lay(Z, Dx, Dy); CastLay.Caption(this, k, c, t);
        }

        // cast-best-v1 (jacob 12-26 "29가지 다", 16 and 24): a gold ribbon on top of the card: the best of today, or the record this goal has just made.
        internal string Best = "", Was = "";
        private void Ribbon(CastInk k, float t)
        {
            const float h = 30; const int ink = 0x241a00; float e = Ease(t, .45f, .35f), was = Was.Length > 0 ? Em(Was) * 14.5f + 12 : 0, w = Math.Min(Em(Best) * 16 + 24 + was, 372); var b = k.Body; float y = b.Y - h - 5;
            k.Card(b.X, y, Math.Max(b.W, w), b.H + h + 5); if (e <= 0f) return;
            k.Box(b.X, y + (1 - e) * 10, w, h, 8, 0xffc94d, e); k.Say(Best, b.X + 11, y + h / 2 + (1 - e) * 10, w - was - 20, 16, ink, e); if (was > 0) k.Say(Was, b.X + w - was - 1, y + h / 2 + (1 - e) * 10, was - 9, 14.5f, 0x6b5310, e, 1);
        }

        protected static string Pct(int n) => n + "%";
        protected static void Plate(CastInk k, CastTone c, float x, float y, float w, float h, float a, float round = 10f) { k.Box(x, y, w, h, round, Mix(c.Deep, c.Main, .5f), a); }   // solid: FM blends in linear light, where even 97 % lets a white panel through

        // A circle lying on the grass. from, to: degrees.
        protected static void Circle(CastInk k, ICastEye eye, double x, double y, double r, double from, double to, int rgb, float a, float wide)
        {
            if (r <= .05) return;
            bool all = to - from >= 359.9; int n = Math.Max(8, (int)((to - from) / 9));
            k.Start();
            for (int i = 0; i < (all ? n : n + 1); i++)
            {
                double q = (from + (to - from) * i / n) * Math.PI / 180;
                if (!eye.Spot(x + r * Math.Cos(q), y + r * Math.Sin(q), 0, out float sx, out float sy)) { k.Fill(0, 0f); return; }
                k.To(sx, sy);
            }
            if (wide > 0f) k.Stroke(rgb, a, wide, all); else k.Fill(rgb, a);
        }

        /// <summary>corner-v1 (jacob 12-26 "하이라이트를 가려", "왼쪽으로 옮기든지 좀 작게해서"): what comes while the match plays is one small card at the bottom left,
        /// above FM's line of words. Returns its left and top edge.</summary>
        protected static (float X, float Y) Card(CastInk k, CastTone c, string title, string right, float w, float h, float t) => Card(k, c, title, right, w, h, t, 14, 620 - h);
        protected static (float X, float Y) Card(CastInk k, CastTone c, string title, string right, float w, float h, float t, float left, float y)
        {
            float e = Ease(t, 0, .42f), x = left + (left < k.W / 2 ? -40 : 40) * (1 - e);
            k.Card(left, y, w, h); Plate(k, c, x, y, w, h, e); k.Box(x, y, w, 34, 10, 10, 0, 0, c.From, e);
            k.Box(x, y + 32, w, 2, 0, c.To, e);
            float side = right.Length > 0 ? Math.Min(w * .5f, Em(right) * 17 + 8) : 0;
            k.Say(title, x + 12, y + 17, w - side - 32, 19, c.On, e); k.Say(right, x + w - side - 12, y + 17, side, 17, c.On, e, 1);
            return (x, y);
        }

        protected static float Clamp(float v, float lo, float hi) => v < lo ? lo : v > hi ? hi : v;
    }

    /// <summary>2. 공격 방향: three arrows on the small pitch, each as long and as broad as its share.</summary>
    internal sealed class CastDir : CastScene
    {
        internal const float Wide = 372, High = 162;
        internal int[] Shares; internal double At = 40; internal string When = "";
        internal CastDir() { Kind = "dir"; Length = 6.2f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            float e = Ease(t, 0, .42f); var (x, y) = Card(k, c, Title(), When, Wide, High, t); var p = new CastPitch(k, x, y + 34, Wide, High - 34, e); p.Ground(10);
            int most = 0; for (int i = 1; i < 3; i++) if (Shares[i] > Shares[most]) most = i;
            for (int i = 0; i < 3; i++)
            {
                double part = Shares[i] / Math.Max(1.0, Shares[most]), row = i == 0 ? 12 : i == 1 ? 34 : 56, go = Ease(t, .07f, .42f); bool hot = i == most;
                p.Arrow(26, 26 + 8 + (14 + 40 * part - 4) * go, row, 2 + 2.6 * part, hot ? c.To : 0xffffff);
                p.Tell(Pct(Shares[i]), p.U(22, row), p.V(row), hot ? 21 : 18, 0xffffff, 1, 1);
            }
        }
        internal string Title()
        {
            int most = Shares[0] >= Shares[1] && Shares[0] >= Shares[2] ? 0 : Shares[2] >= Shares[1] ? 2 : 1; string side = most == 0 ? "왼쪽" : most == 1 ? "가운데" : "오른쪽";
            return Shares[most] >= 50 ? side + " 공격이 절반 이상" : side + " 공격이 많아요";
        }
    }

    /// <summary>3. 선수 발밑 표시: a ring that follows one man, his figure beside it.</summary>
    internal sealed class CastRing : CastScene
    {
        internal int No; internal string Name = "", Label = "", Value = "", Face; private double _x, _y; private bool _seen;
        internal CastRing() { Kind = "ring"; Length = 5.6f; }
        internal override bool Grass => true;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            float e = Ease(t, .05f, .5f), b = Ease(t, .4f, .4f);
            if (eye.Man(1, No, out double x, out double y)) { _x = x; _y = y; _seen = true; }
            if (!_seen || !eye.Spot(_x, _y, 0, out float u, out float v) || u < -40 || u > k.W + 40 || v < 60 || v > k.H - 90) return;   // out of the picture: nothing hangs in the air
            Circle(k, eye, _x, _y, 1.9 * e, 0, 360, c.To, .16f, 0);
            Circle(k, eye, _x, _y, 1.9 * e, 0, 360, 0xffffff, Veil, 2.6f);
            Circle(k, eye, _x, _y, 2.5 * e, t * 70, t * 70 + 230, c.To, Veil + .1f, 5f);
            bool left = u > k.W - 470; float w = 344, h = 88, s = left ? -1 : 1, px = Clamp(left ? u - 100 - w : u + 100, 12, k.W - w - 12), py = Clamp(v - 128, 96, k.H - 200);
            k.Start(); k.To(u + s * 26, v - 10); k.To(u + s * (26 + 38 * b), v - 10 - (v - 10 - py - h / 2) * b); k.To(left ? px + w : px, py + h / 2); k.Stroke(0xffffff, Veil * b, 2.4f);
            Plate(k, c, px, py, w, h, b);
            float at = px + 18;
            if (Face != null) { k.Show(Face, px + 12, py + 12, 64, 64, 32, b); at = px + 90; }
            float vw = Math.Min(130, Em(Value) * 34 + 4);
            k.Say(Name, at, py + 30, px + w - at - vw - 24, 25, c.Text, b); k.Say(Label, at, py + 60, px + w - at - vw - 24, 17, c.Dim, b);
            k.Say(Value, px + w - vw - 14, py + h / 2, vw, 34, c.Accent, b, 1);
        }
    }

    /// <summary>14. 선수 머리 위 실시간 기록: small plates over up to three of our men near the ball.</summary>
    internal sealed class CastTag : CastScene
    {
        internal sealed class Man { internal int No; internal string Name, Line; internal double X, Y; internal bool Seen, Hot; }
        internal readonly List<Man> Men = new(); private readonly float[] _px = new float[4], _py = new float[4];
        internal CastTag() { Kind = "tag"; Length = 5.2f; }
        internal override bool Grass => true;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            int put = 0;
            for (int i = 0; i < Men.Count && i < 4; i++)
            {
                var m = Men[i]; float e = Ease(t, .1f + i * .15f, .4f);
                if (eye.Man(1, m.No, out double x, out double y)) { m.X = x; m.Y = y; m.Seen = true; }
                if (!m.Seen || !eye.Spot(m.X, m.Y, 0, out float u, out float v) || u < 20 || u > k.W - 20 || v < 150 || v > k.H - 190) continue;
                eye.Spot(m.X, m.Y, 2.4, out _, out float top); top = Math.Min(top, v - 26);
                float w = Math.Max(118, Math.Max(Em(m.Name) * 19, Em(m.Line) * 16) + 26), px = Clamp(u - w / 2, 8, k.W - w - 8), py = top - 66; bool free = py > 92;
                for (int j = 0; j < put; j++) if (Math.Abs(_px[j] - px) < 190 && Math.Abs(_py[j] - py) < 56) free = false;   // two men side by side: only the first is named
                if (!free) continue;
                _px[put] = px; _py[put++] = py;
                Circle(k, eye, m.X, m.Y, 1.5 * e, 0, 360, m.Hot ? c.To : c.Us, .3f, 0); Circle(k, eye, m.X, m.Y, 1.5 * e, 0, 360, 0xffffff, Veil, 2);
                k.Line(u, py + 50, u, top, 0xffffff, Veil * e, 2);
                k.Box(px, py, w, 50, 8, m.Hot ? Mix(c.From, c.To, .5f) : Mix(c.Deep, c.Main, .5f), .82f * e);
                k.Say(m.Name, px + 6, py + 17, w - 12, 19, m.Hot ? c.On : c.Text, e, 0); k.Say(m.Line, px + 6, py + 37, w - 12, 15.5f, m.Hot ? c.On : c.Dim, e, 0);
            }
        }
    }

    /// <summary>4. 골이 된 길: the passes that led to the goal, on the part of the small pitch they went through, the men with their pictures and names.</summary>
    internal sealed class CastPath : CastGoal
    {
        internal new const float High = 196; internal override float H => High;
        internal CastMath.GoalPath Path; internal readonly List<string> Names = new(), Faces = new();   // Faces: the key of his picture, null = none
        internal CastPath() { Kind = "path"; Length = 7f; }
        internal override float Still => 3.8f;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var P = Path.Touches; int n = P.Count; float step = Math.Min(.5f, 2.4f / n), e = Ease(t, 0, .35f);
            var (x, y) = Card(k, c, "골이 된 길", "패스 " + Path.Passes + "번, " + Math.Max(1, (int)Math.Round(Path.Seconds)) + "초", Wide, High, t, X, Y);
            bool turn = Path.GoalX < CastMath.Length / 2;   // we always play to the right here, whichever goal it was in the match
            double L(double m) => turn ? CastMath.Length - m : m; double A(double m) => turn ? CastMath.Width - m : m;
            double back = CastMath.Length; foreach (var one in P) back = Math.Min(back, Math.Min(L(one.X), L(one.ToX)));
            var p = new CastPitch(k, x, y + 34, Wide, High - 34, e, Math.Clamp(back - 9, 0, 48)); p.Ground(10);
            float[] sx = new float[n], sy = new float[n], z = new float[n];   // where they stand: at the ball, but never on each other (jacob 12-26, four in one heap)
            for (int i = 0; i < n; i++) { sx[i] = p.U(L(P[i].ToX), A(P[i].ToY)); sy[i] = p.V(A(P[i].ToY)); z[i] = (n > 4 ? 28 : 33) * p.Near(A(P[i].ToY)); }
            CastMath.Apart(sx, sy, n > 4 ? 36 : 42, x + 24, y + 34 + 38, x + Wide - 30, y + High - 20);
            float gu = p.U(CastMath.Length, A(Path.GoalY)), gv = p.V(A(Path.GoalY));
            for (int i = 0; i < n; i++)
            {
                float q = Seg(t, .4f + i * step, step); if (q <= 0f) break;
                bool shot = i == n - 1; float tx = shot ? gu : sx[i + 1], ty = shot ? gv : sy[i + 1], far = (float)Math.Sqrt((tx - sx[i]) * (tx - sx[i]) + (ty - sy[i]) * (ty - sy[i]));
                p.Fly(sx[i], sy[i], tx, ty, shot ? 4 : Math.Clamp(far * .12f, 5, 16), q, shot ? c.To : CastPitch.Ball, shot ? 6 : 4);
            }
            var order = new int[n]; for (int i = 0; i < n; i++) order[i] = i; Array.Sort(order, (a, b) => sy[a].CompareTo(sy[b]));   // the near ones in front
            foreach (int i in order)
            {
                float q = Ease(t, .3f + i * step, .3f); if (q <= 0f) continue; bool shot = i == n - 1; int edge = shot ? c.To : 0xffffff;
                if (i < Faces.Count && Faces[i] != null) p.FaceAt(Faces[i], sx[i], sy[i], z[i], edge, q); else p.PinAt(sx[i], sy[i], z[i] * .42f, edge, q, (i + 1).ToString(), shot ? c.On : 0x1c0b2e);
            }
            // the names: the scorer first, then backwards; one that finds no free place near its man is moved to the least covered one
            var taken = new List<(float X, float Y, float W, float H)>(); for (int i = 0; i < n; i++) taken.Add((sx[i] - z[i] / 2, sy[i] - z[i] * 1.1f, z[i], z[i] * 1.1f));
            for (int i = n - 1; i >= 0; i--)
            {
                float size = i == n - 1 ? 14.5f : 13.5f, w = Em(Names[i]) * size + 12, h = size * 1.32f, best = float.MaxValue, bx = 0, by = 0;
                foreach (var (ox, oy) in new[] { (0f, h / 2 + 3), (0f, -z[i] * 1.12f - h / 2 - 1), (z[i] / 2 + w / 2 + 4, -z[i] * .56f), (-z[i] / 2 - w / 2 - 4, -z[i] * .56f) })
                {
                    float px = Clamp(sx[i] + ox, x + 4 + w / 2, x + Wide - 4 - w / 2), py = Clamp(sy[i] + oy, y + 36 + h / 2, y + High - 2 - h / 2), cost = best == float.MaxValue ? 0 : 1;
                    foreach (var o in taken) { float a = Math.Min(px + w / 2, o.X + o.W) - Math.Max(px - w / 2, o.X), b = Math.Min(py + h / 2, o.Y + o.H) - Math.Max(py - h / 2, o.Y); if (a > 0 && b > 0) cost += a * b; }
                    if (cost < best) { best = cost; bx = px; by = py; }
                }
                taken.Add((bx - w / 2, by - h / 2, w, h)); p.Tell(Names[i], bx, by, size, 0xffffff, Ease(t, .3f + i * step, .3f));
            }
        }
    }

    /// <summary>5. 골 순간 영화 화면: black bars, his name large, the picture between them a little darker.
    /// jacob 12-26 "이건조아" (a picture of 7.3.0): keep this look as it is. film-stay-v1: it stays until FM has shown the goal (FilmStay); the × at the top right closes it for this goal.</summary>
    internal sealed class CastFilm : CastScene
    {
        internal override bool Slides => false;
        internal string Name = "", Over = "", Under = "", Hs = "", As = "", Home, Away; internal bool OursHome = true, Hot;   // Hot: the mouse is on the ×
        internal const float CloseIn = 46, CloseY = 44, CloseBox = 56;   // the × in the upper bar: its middle from the right edge and from the top, and how much around it takes a press
        // film-fold-v1 (PC 12-28: Haaland's name lay over the men and FM's own lines for the whole minute of replays): once it was read, it goes down into the black bar.
        internal const float Folds = 3.2f; internal bool Large;   // Large: it goes before that
        internal CastFilm() { Kind = "film"; Length = 4.7f; }
        internal override float Still => 3.9f; internal override bool Holds(float t) => t is > 1f and < Folds; internal override string Rests => "all";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            GoalFade(k, t);
            float e = Ease(t, 0, .42f), b = Ease(t, .075f, .42f), top = 88 * e, foot = 150 * e, px = 84 + 24 * (1 - b), low = k.H - 818;   // film-clear-v1: the three lines end above FM's commentary bar, which lies 8 to 38 over the lower black bar
            k.Box(0, 0, k.W, k.H, 0, 0x05030a, .38f * e);
            k.Box(0, 0, k.W, top, 0, 0, 1); k.Box(0, k.H - foot, k.W, foot, 0, 0, 1);
            float mx = k.W - CloseIn, my = CloseY - 88 * (1 - e); int line = Hot ? 0xffffff : 0xcfc8d8;
            k.Dot(mx, my, 20, 0xffffff, (Hot ? .3f : .13f) * b); k.Line(mx - 7, my - 7, mx + 7, my + 7, line, b, 2.6f); k.Line(mx + 7, my - 7, mx - 7, my + 7, line, b, 2.6f);
            float cx = k.W - 330, cy = k.H - 84, big = Large ? b : b * (1 - Ease(t, Folds, .3f)), bar = Large ? 0 : Ease(t, Folds + .075f, .42f), room = cx - px - 50;
            // A see-through dark ground as wide as the words keeps them clear over white kits; the film shows through. The bar at its edge is the look's own.
            if (big > .004f)
            {
                float span = Math.Min(900, Math.Max(Em(Name) * 108, Math.Max(Em(Over), Em(Under)) * 27));
                k.Box(px - 18, low + 417, span + 36, 215, c.Radius, 0x07060c, .6f * big); k.Box(px - 18, low + 417, 7, 215, 0, c.From, big);
                k.Say(Over, px, low + 448, 700, 27, c.Lit, big);
                k.Say(Name, px, low + 524, 900, 108, 0xffffff, big);
                k.Say(Under, px, low + 602, 700, 27, 0xf1ecf6, big);
            }
            float after = Math.Min(room * .4f, Em(Over) * 23) + 22;
            if (bar > .004f)
            {
                k.Box(px - 18, k.H - 124, 7, 104, 0, c.From, bar);
                k.Say(Name, px, k.H - 92, room, 54, 0xffffff, bar);
                k.Say(Over, px, k.H - 38, room * .4f, 23, c.Lit, bar);
                k.Say(Under, px + after, k.H - 38, room - after, 23, 0xf1ecf6, bar);
            }
            if (c.Stroke >= 0) k.Box(cx - 13, cy - 37, 272, 74, c.Radius + 1, c.Stroke, b);
            k.Box(cx - 12, cy - 36, 270, 72, c.Radius, c.From, b);
            k.Show(Home, cx, cy - 24, 48, 48, 0, b); k.Show(Away, cx + 198, cy - 24, 48, 48, 0, b);
            k.Say(Hs, cx + 52, cy, 56, OursHome ? 48 : 40, c.On, b, 0); k.Say("-", cx + 110, cy, 24, 40, c.On, b, 0); k.Say(As, cx + 138, cy, 56, OursHome ? 40 : 48, c.On, b, 0);
        }
    }

    /// <summary>6. 선발 명단: our eleven where they play, our goal at the bottom, with their season ratings.</summary>
    internal sealed class CastXi : CastScene
    {
        internal override bool Slides => false;
        /// <summary>Rate: "7.4", "첫 출전", "3경기" or "" when nothing is known. Face: the key of his picture, null = his shirt number.</summary>
        internal sealed class Man { internal string Name, Rate, Face; internal int No; internal double Deep, Side; internal bool Best; }   // metres from our goal, and from our left
        internal readonly List<Man> Men = new(); internal string Shape;
        internal CastXi() { Kind = "xi"; Length = 7.5f; }
        private const float Pad = 10, Gap = 4;

        /// <summary>xi-name-v1 (jacob 12-27): the names of one row in one size that can be read. A long name uses the room its short neighbours leave; where that is not
        /// enough at 12, a double name gives its first half as a letter (Alexander-Arnold → A-Arnold). Only then the row gets smaller.</summary>
        internal static List<string> Named(List<string> names, List<float> at, float left, float right, out float size)
        {
            float Room(List<string> row)
            {
                float most = 15f, previous = 0;
                for (int i = 0; i < row.Count; i++)
                {
                    float em = Math.Max(.1f, CastInk.Em(row[i])); most = Math.Min(most, (2 * Math.Min(at[i] - left, right - at[i]) - Pad) / em);
                    if (i > 0) most = Math.Min(most, 2 * (at[i] - at[i - 1] - Gap - Pad) / (em + previous));
                    previous = em;
                }
                return Math.Max(1, most);
            }
            size = Room(names); if (size >= 12) return names;
            var says = names.ConvertAll(n => { int cut = n.IndexOf('-'); return cut > 1 && cut < n.Length - 2 && CastInk.Em(n) > 6 ? n[0] + n.Substring(cut) : n; });
            size = Room(says); return says;
        }
        // The lineup is a snapshot. Positions stay in card coordinates, independent of drag and theme.
        private readonly List<(Man Man, string Say, float X, float Top, float Size)> _seats = new();
        private void Seat(float gw, float gh, float block)
        {
            _seats.Clear();
            var lines = new List<double>();
            foreach (var m in Men.OrderBy(m => m.Deep))
                if (lines.Count == 0 || m.Deep - lines[^1] > 5) lines.Add(m.Deep);
            float row = (gh - 8) / Math.Max(1, lines.Count);
            for (int line = lines.Count - 1; line >= 0; line--)
            {
                var men = Men.FindAll(m => lines.FindLastIndex(d => m.Deep >= d) == line);
                men.Sort((a, b) => a.Side.CompareTo(b.Side));
                var at = men.ConvertAll(m => gw / 2 + (float)(Math.Clamp((m.Side - 11) / (CastMath.Width - 22), 0, 1) * 2 - 1) * (gw / 2 - 52 - 4f * line / lines.Count));
                var names = men.ConvertAll(m => m.Name);
                var says = Named(names, at, 0, gw, out float size);
                if (size < 11f)
                {
                    // A crowded line shares its width in proportion to the actual name lengths.
                    float total = 0;
                    foreach (var name in names) total += Math.Max(5f, Em(name));
                    float sx = Gap / 2f;
                    for (int i = 0; i < men.Count; i++)
                    {
                        float width = (gw - Gap) * Math.Max(5f, Em(names[i])) / total;
                        at[i] = sx + width / 2;
                        sx += width;
                    }
                    says = Named(names, at, 0, gw, out size);
                }
                float top = 4 + (lines.Count - 1 - line + .5f) * row - block / 2;
                for (int i = 0; i < men.Count; i++) _seats.Add((men[i], says[i], at[i], top, size));
            }
        }
        internal override float Still => .5f;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            // xi-card-v2 (jacob 12-26, a picture of the flat green box): a pitch with its lines that gets narrower and darker to the far end, every man with his face, all rows with the same air
            const float w = 404, high = 274, faceHigh = 25, block = 40; float e = Ease(t, 0, .42f);
            var (x, y) = Card(k, c, Men.Exists(m => m.Rate.Length > 0 && char.IsDigit(m.Rate[0]) && m.Rate.Contains('.')) ? "오늘의 선발, 시즌 평점" : "오늘의 선발", Shape ?? "", w, high, t);
            float gx = x + 4, gy = y + 36, gw = w - 8, gh = high - 40, mid = x + w / 2;
            const int stripes = 10;
            for (int i = 0; i < stripes; i++) k.Box(gx, gy + i * gh / stripes, gw, gh / stripes + (i < stripes - 1 ? .6f : 0), 0, 0, i == stripes - 1 ? 6 : 0, i == stripes - 1 ? 6 : 0, Mix(0x17492a, i % 2 == 0 ? 0x2f8046 : 0x276f3c, .35f + .65f * i / (stripes - 1)), e);
            // the lines, seen from behind our own goal: X -1 … 1 across, Y 0 (their end) … 1 (ours)
            float U(double side, double down) => mid + (float)(side * (gw / 2 - 30 + 22 * down)); float V(double down) => gy + 7 + (float)(down * (.86 + .14 * down)) * (gh - 14);
            void Way(float a, bool closed, params (double X, double Y)[] p) { k.Start(); foreach (var (px, py) in p) k.To(U(px, py), V(py)); k.Stroke(0xffffff, a * e, 1.3f, closed); }
            void Round(double cy, double ry, double from, double to) { k.Start(); for (int i = 0; i <= 20; i++) { double q = (from + (to - from) * i / 20) * Math.PI / 180, py = cy + Math.Sin(q) * ry; k.To(U(Math.Cos(q) * .27, py), V(py)); } k.Stroke(0xffffff, .34f * e, 1.3f); }
            Way(.42f, true, (-1, 0), (1, 0), (1, 1), (-1, 1)); Way(.34f, false, (-1, .5), (1, .5)); Round(.5, .115, 0, 360);
            foreach (bool ours in new[] { false, true })
            {
                double D(double d) => ours ? 1 - d : d;
                Way(.34f, false, (-.58, D(0)), (-.58, D(.155)), (.58, D(.155)), (.58, D(0))); Way(.34f, false, (-.27, D(0)), (-.27, D(.055)), (.27, D(.055)), (.27, D(0)));
                if (ours) Round(.845, .055, 180, 360); else Round(.155, .055, 0, 180);
            }
            if (_seats.Count != Men.Count) Seat(gw, gh, block);
            int plate = Mix(c.Deep, c.Main, .5f);
            foreach (var (m, say, px, py, size) in _seats)
            {
                float q = e, top = gy + py, cx = gx + px, my = top + faceHigh / 2, wide = CastInk.Em(say) * size + Pad, tag = m.Rate.Length == 0 ? 0 : CastInk.Em(m.Rate) * 13.5f + 9, left = cx - (faceHigh + (tag > 0 ? tag + 2 : 0)) / 2, fx = left + faceHigh / 2;
                k.Box(cx - wide / 2 + 2, top + block - 2.5f, wide - 4, 4, 2, 0x0a2413, .45f * q);   // his shadow on the grass
                k.Dot(fx, my, faceHigh / 2 + 1.5f, m.Best ? c.To : 0xffffff, q); k.Dot(fx, my, faceHigh / 2, m.Face != null ? 0x55606a : plate, q);
                if (m.Face != null) k.Show(m.Face, left, top, faceHigh, faceHigh, faceHigh / 2, q); else if (m.No > 0) k.Say(m.No.ToString(CultureInfo.InvariantCulture), left, my, faceHigh, 13, c.Text, q, 0);
                if (tag > 0) { k.Box(left + faceHigh + 3, my - 8.5f, tag, 17, 4, m.Best ? c.From : plate, q); k.Say(m.Rate, left + faceHigh + 3, my, tag, 13.5f, m.Best ? c.On : c.Text, q, 0); }
                k.Box(cx - wide / 2, top + faceHigh - 1 + 1.5f, wide, 16, 4, m.Best ? c.From : plate, q); k.Say(say, cx - wide / 2 + 3, top + faceHigh + 8.5f, wide - 6, size, m.Best ? c.On : c.Text, q, 0);
            }
        }
    }

    /// <summary>7. 점수판에서 터지는 골: opens out of FM's score at the top left and closes into it again.</summary>
    internal sealed class CastBoard : CastScene
    {
        internal override bool Slides => false;
        internal string Name = "", When = "", Hs = "", As = "", Crest; internal int Club = 0x143a94; internal bool Theirs;
        internal CastBoard() { Kind = "board"; Length = 5.6f; }
        internal override float Still => 99f;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            float shut = Seg(t, Length - .4f, .4f), e = Ease(t, 0, .4f) * (1 - shut * shut), b = Ease(t, .3f, .4f) * (1 - Seg(t, Length - .55f, .2f)); k.A = 1f - Seg(t, Length - .1f, .1f);
            float x = 8, y = 10, w = 250 + 224 * e, h = 34 + 134 * e; int dark = Mix(Club, 0x000000, .34f);
            k.Box(x, y, w, h, 10 * e, dark);
            for (int i = 0; i < 8; i++)   // stripes that run through the plate; cut at its edges by hand
            {
                float s = x - 60 + (i * 70 + t * 34 % 70), lean = h * .32f; if (s < x || s + 30 + lean > x + w) continue;
                k.Start(); k.To(s + lean, y); k.To(s + 30 + lean, y); k.To(s + 30, y + h); k.To(s, y + h); k.Fill(Club, .75f * e);
            }
            k.Show(Crest, x + 18, y + 26, 114, 114, 0, b);
            float at = x + (Crest != null ? 154 : 24) + 26 * (1 - b);
            k.Say(Theirs ? "실점" : "GOAL", at, y + 52, 200, 62, 0xffffff, b); k.Say(Name, at, y + 106, 200, 25, 0xffffff, b); k.Say(When, at, y + 138, 120, 20, 0xffffff, .85f * b);
            k.Say(Hs + " : " + As, x + w - 128, y + 136, 112, 38, 0xffffff, b, 1);
        }
    }

    /// <summary>8. 흐름이 뒤집힌 순간. Off at first (jacob 12-26 "너무 크고 안이쁘고", "자리만 뺏고"); its id was "flip" in 7.3.0, so a list saved there does not bring it back.
    /// flow-card-v2: one card of 300 × 108, bars that fill its height, ours up. Rows: A = minute under the bar or "", V = theirs (−) … ours (+), On = goals (1 ours, 2 theirs, 3 both); At = the row of the turn.</summary>
    internal sealed class CastFlip : CastScene
    {
        internal const float Wide = 300, High = 108;
        internal CastStore.Show S; internal string Ours, Theirs;   // the crests
        internal CastFlip() { Kind = "flow"; Length = 7f; }
        internal override float Still => .5f; internal override string Rests => "flow";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            float e = Ease(t, 0, .42f), x = 14 - 40 * (1 - e), y = 620 - High, x0 = x + 46, y0 = y + 61, half = 27; int n = S.Rows.Count, from = Math.Clamp(S.At, 0, n - 1);
            float step = (Wide - 58) / n; double most = 2; foreach (var r in S.Rows) most = Math.Max(most, Math.Abs(r.V));
            bool up = S.Rows[n - 1].V > 0; int ink = up ? c.Us : c.Them;
            k.Card(14, y, Wide, High); Plate(k, c, x, y, Wide, High, e, 10); k.Box(x + 12, y + 8, 5, 16, 2, ink, e); k.Say(S.Title, x + 24, y + 16, Wide - 36, 16, c.Text, e);
            k.Box(x0 + from * step - 1, y + 30, (n - from) * step + 2, 2 * half + 8, 4, ink, .24f * Ease(t, .07f, .42f));   // from the turn on
            Side(S.Sub, Ours, c.Us, y0 - 15); Side(S.Note, Theirs, c.Them, y0 + 15);
            for (int i = 0; i < n; i++)
            {
                var r = S.Rows[i]; float at = x0 + i * step, tall = (float)(Math.Abs(r.V) / most) * half * Ease(t, .07f, .42f), w = Math.Max(2, step - 1.6f), g = Ease(t, .07f, .42f);
                if (r.V != 0) k.Box(at, r.V > 0 ? y0 - tall : y0, w, tall, 0, r.V > 0 ? c.Us : c.Them, e);
                if ((r.On & 1) != 0) Goal(at + w / 2, y0 - half + 1, g); if ((r.On & 2) != 0) Goal(at + w / 2, y0 + half - 1, g);
                if (r.A.Length > 0) k.Say(r.A, Clamp(at + w / 2 - 20, x0 - 8, x + Wide - 46), y + High - 9, 40, 12, c.Dim, e, 0);
            }
            k.Line(x0, y0, x0 + n * step, y0, c.Text, .55f * e, 1);
            void Side(string name, string crest, int rgb, float at) { if (crest != null) k.Show(crest, x + 11, at - 13, 26, 26, 0, e); else { k.Dot(x + 24, at, 10, rgb, e); k.Say(name.Length > 0 ? name.Substring(0, 1) : "", x + 14, at, 20, 13, On(rgb), e, 0); } }
            void Goal(float gx, float gy, float a) { k.Dot(gx, gy, 6.5f, c.Deep, a); k.Dot(gx, gy, 5, 0xffffff, a); k.Dot(gx, gy, 2, 0x20242c, a); }
        }
    }

    /// <summary>cast-league-v1: a card about the table, in the look of its league. The pictures come a moment after the card: Has tells which are there
    /// ("#l" the logo of the league, "#u" our crest, "#0" … the crest of each row).</summary>
    internal abstract class CastTable : CastScene
    {
        internal CastStore.Show S; internal readonly HashSet<string> Has = new();

        /// <summary>A crest; a disc in the club's colour with the first letter where there is none.</summary>
        protected void Crest(CastInk k, string key, string name, int rgb, float cx, float cy, float size, float a, float t)
        {
            if (Has.Contains(key)) { k.Show(key, cx - size / 2, cy - size / 2, size, size, 0, a); return; }
            a *= Seg(t, .5f, .2f); k.Dot(cx, cy, size * .46f, 0xffffff, a); int disc = Mix(rgb < 0 ? 0x5b6472 : rgb, 0x000000, .3f); k.Dot(cx, cy, size * .4f, disc, a);   // not at once: the crest may be on its way
            k.Say(name.Length > 0 ? name.Substring(0, 1) : "", cx - size * .4f, cy, size * .8f, size * .46f, On(disc), a, 0);
        }
    }

    /// <summary>10. 승점 비교. Title = what it comes to, Sub = after how many matches, Tag = the league. Rows: B = name, V = points, On = this season.
    /// race-small-v1 (jacob 12-26, a wide plate over FM's half-time figures: "가려"): one small card in the empty left end of the head strip of FM's result page, beside the crests.
    /// race-clear-v1 (jacob 12-27 "이거 디자인도 좀 고치자", "기본 보라로하고 리그 로고든 머든 나오는게좋을거같아"): always the first purple, the logo of the league on a light tile, every figure in one column.</summary>
    internal sealed class CastRace : CastTable
    {
        internal const float X = 34, Y = 98, Wide = 446, High = 122;   // the club's name begins at 530, the line-ups under 224
        private const float Tile = 82, Top = 32, Row = 28;
        internal CastRace() { Kind = "race"; Length = 9f; }
        internal override string Place => "race"; internal override bool Low => false;
        internal override void Draw(CastInk k, CastTone worn, ICastEye eye, float t)
        {
            GoalFade(k, t);
            var c = worn; int n = Math.Min(3, S.Rows.Count), back = Mix(c.Deep, c.Main, .5f); float e = Ease(t, 0, .42f), run = e, h = High - (3 - n) * Row, x = X + Tile, w = Wide - Tile; double most = 1;
            foreach (var r in S.Rows) most = Math.Max(most, r.V);
            k.Card(X, Y, Wide, h);
            float edge = c.Radius;
            if (c.Stroke >= 0) k.Box(X - 1, Y - 1, Wide + 2, h + 2, edge + 1, c.Stroke, e);
            k.Box(X, Y, Tile, h, edge, 0, 0, edge, c.Bound ? c.Row : back, e);
            k.Box(x, Y + Top - 1, w, h - Top + 1, 0, 0, edge, 0, back, e);
            k.Box(x, Y, w, Top, 0, edge, 0, 0, c.From, e);
            // the logo of the league; our crest where there is none, the first letter where there is neither
            Crest(k, Has.Contains("#l") ? "#l" : "#u", S.Tag, c.From, X + Tile / 2, Y + h / 2, 62, e, t);
            float side = Math.Min(130, Em(S.Sub) * 14.5f + 2); k.Say(S.Title, x + 12, Y + Top / 2, w - side - 32, 18, c.On, e); k.Say(S.Sub, X + Wide - 12 - side, Y + Top / 2, side, 14.5f, c.On, e, 1);
            const float bar = X + Tile + 116, end = X + Wide - 72;
            for (int i = 0; i < n; i++)
            {
                var r = S.Rows[i]; bool us = r.On == 1; float cy = Y + Top + 3 + Row * i + Row / 2, tall = us ? 18 : 11, len = (float)(r.V / most) * (end - bar) * run;
                k.Say(r.B, x + 12, cy, 100, us ? 17 : 15.5f, us ? c.Text : c.Dim, e);
                k.Box(bar, cy - tall / 2, end - bar, tall, 3, Mix(back, c.Text, .09f), e);
                if (us) k.Box(bar, cy - tall / 2, len, tall, 3, c.Accent, e); else k.Box(bar, cy - tall / 2, len, tall, 3, Mix(back, c.Text, .42f), e);
                k.Say((int)Math.Round(r.V * run) + "점", X + Wide - 66, cy, 54, us ? 21 : 17, us ? c.Text : c.Dim, e, 1);
            }
        }
    }

    /// <summary>11. 오늘의 맞대결. Rows: A ours, B what, C theirs, On 1 = ours is better, 2 = theirs. Title/Tag = our man and his club and job, Sub/Note = theirs.
    /// duel-strip-v3 (PC 12-26: a card of 142 still lay over the corner of FM's line-up, whose foot is at 715): a low strip under it, the figures side by side.
    /// The better figure is larger and has the longer half of the bar, so it is not told by a colour alone.</summary>
    internal sealed class CastDuel : CastScene
    {
        internal const float Wide = 780, High = 94, Gap = 6;   // from 718 to 812
        internal CastStore.Show S; internal string Face, Foe;
        internal CastDuel() { Kind = "duel"; Length = 8.5f; }
        internal override string Place => "duel"; internal override string Rests => "all";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float side = 126; float top = k.H - Gap - High;
            float e = Ease(t, 0, .42f), x = 14 - 40 * (1 - e), y = top, mid = x + Wide / 2; int n = Math.Min(5, S.Rows.Count), deep = Mix(c.Deep, c.Main, .3f), us = Vivid(c.Us), them = Vivid(c.Them);
            k.Card(14, top, Wide, High); k.Box(x, y, Wide, High, 10, deep, e);
            Club(x, S.Title, S.Tag, Face, (int)S.Mark, us, false); Club(x + Wide - side, S.Sub, S.Note, Foe, S.At, them, true);
            k.Box(mid - 74, y + 5, 148, 22, 6, c.From, e); k.Say("오늘의 맞대결", mid - 70, y + 16, 140, 16, c.On, e, 0);
            float col = (Wide - 2 * side - 8) / Math.Max(1, n);
            for (int i = 0; i < n; i++)
            {
                var r = S.Rows[i]; float at = x + side + 4 + i * col, cx = at + col / 2, go = Ease(t, .07f, .42f), bar = col - 20; double a = Figure(r.A), b = Figure(r.C), less = Math.Max(a, b) > 0 ? Math.Min(a, b) / Math.Max(a, b) : 1;
                if (i > 0) k.Box(at - .5f, y + 38, 1, High - 48, 0, Mix(deep, c.Text, .2f), e);
                k.Say(r.B, at + 4, y + 40, col - 8, 15, c.Text, e, 0);
                Half(r.A, r.On != 2, us, -1); Half(r.C, r.On != 1, them, 1);
                void Half(string value, bool best, int rgb, int way)
                {
                    float room = bar / 2 - 2, len = Math.Max(3, room * (best ? 1 : (float)Math.Min(less, .94)) * go), from = cx + way * 2;
                    k.Say(value, way < 0 ? cx - col / 2 + 4 : cx + 4, y + 61, col / 2 - 8, best ? 22 : 17, best ? c.Text : c.Dim, e, 1);
                    k.Box(way < 0 ? from - room : from, y + 77, room, 8, 2, Mix(deep, c.Text, .12f), e); k.Box(way < 0 ? from - len : from, y + 77, len, 8, 2, best ? rgb : Mix(rgb, 0x8a8494, .7f), e);
                }
            }
            void Club(float at, string name, string job, string face, int no, int club, bool right)
            {
                int dark = deep, ink = c.Text;
                k.Box(right ? at + side - 6 : at + 2, y + 12, 4, High - 24, 2, club, e);
                k.Box(right ? at : at + side - 1, y + 12, 1, High - 24, 0, Mix(deep, ink, .2f), e);
                float cx = at + side / 2, cy = y + 30;
                if (S.At == 0) { if (face != null) k.Show(face, cx - 25, cy - 25, 50, 50, 0, e); }   // two clubs: the crest as it is
                else { k.Dot(cx, cy, 26, club, e); k.Dot(cx, cy, 24, dark, e); if (face != null) k.Show(face, cx - 24, cy - 24, 48, 48, 24, e); else if (no > 0) k.Say(no.ToString(), cx - 22, cy, 44, 25, ink, e, 0); }
                k.Say(name, at + 5, y + 67, side - 10, 16.5f, ink, e, 0); k.Say(job, at + 8, y + 83, side - 16, 14f, ink, e, 0);
            }
        }
        // "3위" = 3, "7.4" = 7.4
        private static double Figure(string text) { int n = 0; while (n < text.Length && (char.IsDigit(text[n]) || text[n] == '.')) n++; return double.TryParse(text.Substring(0, n), NumberStyles.Float, CultureInfo.InvariantCulture, out double v) ? v : 0; }
    }

    /// <summary>12. 우승·승격 포인트: a band at the bottom left: the trophy of the competition on the pattern of the league (jacob 12-26 "가능하면 그 대회 트로피나오게"),
    /// our crest, and the words. Mark 1 = it is the danger of going down; then, and when staying up is at stake, a sign stands in for the trophy.</summary>
    internal sealed class CastPoint : CastTable
    {
        internal string Trophy;   // the key of its picture, null = none (yet)
        internal CastPoint() { Kind = "point"; Length = 8f; }
        internal override float Still => 1.6f;
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float h = 84, tile = 92; bool down = S.Mark == 1, stay = S.Title.StartsWith("잔류", StringComparison.Ordinal), up = S.Title.StartsWith("승격", StringComparison.Ordinal), crest = Has.Contains("#u"), logo = Has.Contains("#l"); var l = CastLeague.Of(S.League, c);
            int sign = down ? 0xff5a4d : stay ? 0x4fd18b : up ? 0xcfd8e6 : 0xffc93c, ink = down ? l.Light ? 0xb3263a : 0xff7a6e : stay ? l.Light ? 0x0f7a3c : 0x4fd18b : l.Hot;
            float left = tile + (crest ? 80 : 16), mark = logo ? 31 : 0, w = Clamp(left + Math.Max(Em(S.Sub) * 19, mark + Em(S.Title) * 16) + 18, 300, 430), e = Ease(t, 0, .4f), x = 14 - 40 * (1 - e), y = 620 - h;
            k.Card(14, y, w, h); k.Box(x, y, w, h, l.Round, l.Back, e);
            if (l.Head == l.HeadTo) k.Box(x, y, tile, h, l.Round, 0, 0, l.Round, l.Head, e);
            else { k.Box(x, y, l.Round + 1, h, l.Round, 0, 0, l.Round, l.Head, e); k.Field(x + l.Round, y, tile - l.Round, h, 0, 0, l.Head, l.HeadTo, e); }
            l.Field(k, x, y, tile, h, l.Round, 0, l.Round, e);
            float mx = x + tile / 2, my = y + h / 2, pop = Ease(t, .2f, .5f);
            if (Trophy != null) k.Show(Trophy, mx - 36, y + 5 + 12 * (1 - pop), 72, 74, 0, pop);
            else
            {
                k.Dot(mx, my, 25, sign, pop); k.Dot(mx, my, 22, 0x1c1410, pop); k.Start();
                if (down) { k.To(mx - 5, my - 12); k.To(mx + 5, my - 12); k.To(mx + 5, my); k.To(mx + 12, my); k.To(mx, my + 13); k.To(mx - 12, my); k.To(mx - 5, my); k.Fill(sign, pop); }
                else if (stay) { k.To(mx - 10, my); k.To(mx - 3, my + 8); k.To(mx + 11, my - 8); k.Stroke(sign, pop, 5); }
                else { for (int i = 0; i < 10; i++) { double q = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 == 0 ? 15 : 6.4; k.To(mx + (float)(Math.Cos(q) * r), my + (float)(Math.Sin(q) * r)); } k.Fill(sign, pop); }
            }
            if (crest) k.Show("#u", x + tile + 11, y + 13, 58, 58, 0, e);
            float at = x + left, room = w - left - 12, s = Ease(t, .25f, .35f); if (logo) k.Show("#l", at, y + 14, 24, 24, 0, s);
            k.Say(S.Title, at + mark, y + 26, room - mark, 16, ink, s); k.Say(S.Sub, at, y + 55, room, 19, l.Ink, s);
        }
    }

    /// <summary>cast-tactic-v1 (jacob 12-26, card "추천 다섯 가지"): one card for the new tactical graphics: a head and the small pitch.
    /// number-first-v1 (jacob 12-27, card "버그와 다듬기 전부"): what was measured stands large at the top left, title and name beside it; no line under the pitch any more.</summary>
    internal abstract class CastPlate : CastScene
    {
        internal const float Wide = 372, Top = 50, High = Top + 132;
        internal string When = "";
        protected const int Gold = 0xffc94d;

        protected virtual float Px => 14; protected virtual float Py => 620 - High;   // where the card stands

        /// <summary>The card with its head. big, cap: the figure and what it is. sub: the second line, "" = the title alone. Returns the card's corner and where the second line begins.</summary>
        protected (float X, float Y, float E, float At) Head(CastInk k, CastTone c, string big, string cap, string title, string sub, float t)
        {
            float e = Ease(t, 0, .42f), px = Px, y = Py, x = px + (px < k.W / 2 ? -40 : 40) * (1 - e), tile = Clamp(Math.Max(Em(big) * 26, Em(cap) * 13) + 22, 88, 164), at = x + tile + 12, right = x + Wide - 12, side = When.Length > 0 ? Em(When) * 15 + 4 : 0;
            k.Card(px, y, Wide, High); Plate(k, c, x, y, Wide, High, e);
            k.Box(x + tile, y, Wide - tile, Top, 0, 10, 0, 0, c.From, e);
            k.Box(x + tile, y + Top - 2, Wide - tile, 2, 0, c.To, e);
            k.Say(big, x + 8, y + 18.5f, tile - 16, 26, c.Warm, e, 0); k.Say(cap, x + 8, y + 39, tile - 16, 14, c.Text, e, 0);
            k.Say(title, at, y + (sub.Length > 0 ? 17 : Top / 2), right - at - side - (side > 0 ? 8 : 0), 18.5f, c.On, e); k.Say(When, right - side, y + 17, side, 15, c.On, e, 1);
            if (sub != " ") k.Say(sub, at, y + 37, right - at, 15.5f, c.On, e); return (x, y, e, at);
        }

        protected (CastPitch P, float X, float Y, float E, float At) Open(CastInk k, CastTone c, string big, string cap, string title, string sub, float t, double from = 0)
        {
            var (x, y, e, at) = Head(k, c, big, cap, title, sub, t); var p = new CastPitch(k, x, y + Top, Wide, High - Top, e, Math.Clamp(from, 0, 58)); p.Ground(10); return (p, x, y, e, at);
        }
        /// <summary>Which men are whose, at the right end of the second line.</summary>
        protected static void Sides(CastInk k, CastTone c, float x, float y, float e, int foe)
        {
            float at = x + Wide - 11 - 2 * 51 + 6; One(0xffffff, "우리"); One(foe, "상대");
            void One(int rgb, string who) { k.Dot(at, y + 37, 6.4f, rgb == 0xffffff ? 0x1c0b2e : 0xffffff, e); k.Dot(at, y + 37, 5, rgb, e); k.Say(who, at + 10, y + 37, 36, 14.5f, c.On, e); at += 51; }
        }
        protected static string M(double metres) => Math.Round(metres).ToString("0", CultureInfo.InvariantCulture) + "m";

        /// <summary>An arrow between two words: FM's font may have none.</summary>
        protected static void Point(CastInk k, float x, float y, float w, int rgb, float a, float wide)
        {
            float head = wide * 2.6f; k.Line(x, y, x + w - 1, y, rgb, a, wide); k.Start(); k.To(x + w - head, y - head); k.To(x + w, y); k.To(x + w - head, y + head); k.Stroke(rgb, a, wide);
        }

        private static int Off(int a, int b) => Math.Abs((a >> 16 & 255) - (b >> 16 & 255)) + Math.Abs((a >> 8 & 255) - (b >> 8 & 255)) + Math.Abs((a & 255) - (b & 255));
        /// <summary>The ring under a man of that colour: gold, or light blue under a yellow shirt.</summary>
        protected static int Mark(int foe) => Off(foe, Gold) < 170 ? 0x7fe0ff : Gold;

        /// <summary>Their colour, dark when it could be taken for one of ours (white, or the bright one of the card).</summary>
        protected static int Foe(CastTone c)
        {
            int them = Vivid(c.Them); return Off(them, 0xffffff) < 190 || Off(them, c.To) < 110 ? 0x2e3647 : them;
        }
    }

    /// <summary>16. 상대를 넘긴 패스: the ball in the air, and a gold ring under every opponent it left behind.</summary>
    internal sealed class CastOver : CastPlate
    {
        internal CastPlay.Pass Pass; internal string From = "", To = "";
        internal CastOver() { Kind = "over"; Length = 6f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var (p, x, y, e, at) = Open(k, c, Pass.Beaten + "명", "넘겼어요", "상대를 넘긴 패스", " ", t); int foe = Foe(c); float fly = Ease(t, .4f, .9f), b = Ease(t, 1.1f, .4f);
            int mark = Mark(foe); foreach (var m in Pass.Foes) if (m.Hot) p.Disc(m.X, m.Y, 11.5f * (.6f + .4f * b), mark, .34f * b, mark);
            p.Disc(Pass.X1, Pass.Y1, 11.5f, c.To, .45f * b, c.To);
            Pass.Foes.Sort((a, d) => a.Y.CompareTo(d.Y)); foreach (var m in Pass.Foes) p.Pin(m.X, m.Y, 7, foe, e);
            p.Pin(Pass.X0, Pass.Y0, 8, 0xffffff, e); p.Pin(Pass.X1, Pass.Y1, 8.5f, c.To, e);
            float u0 = p.U(Pass.X0, Pass.Y0), v0 = p.V(Pass.Y0) - 6, u1 = p.U(Pass.X1, Pass.Y1), v1 = p.V(Pass.Y1) - 6; p.Fly(u0, v0, u1, v1, Clamp((float)Pass.Metres * .55f, 8, 20), fly, CastPitch.Ball, 4.5f);
            string far = M(Pass.Metres); float end = x + Wide - 11, one = Em(far) * 14.5f + 2, mid = y + 37; bool full = (Em(From) + Em(To)) * 12.5f + 32 > end - at - one - 10; if (full) one = -10;   // two long names: they need the whole line
            float size = Math.Min(14.5f, (end - at - one - 10 - 32) / Math.Max(1, Em(From) + Em(To))), a1 = Em(From) * size + 2;
            k.Say(From, at, mid, a1, size, c.On, e); Point(k, at + a1 + 6, mid, 16, c.On, e, 2); k.Say(To, at + a1 + 28, mid, Em(To) * size + 2, size, c.On, e); if (!full) k.Say(far, end - one, mid, one, 14.5f, c.On, e, 1);
        }
    }

    /// <summary>17. 수적 우위: the side of their half where more of ours stand.</summary>
    internal sealed class CastMore : CastPlate
    {
        internal CastPlay.More S;
        internal CastMore() { Kind = "more"; Length = 6f; }
        internal string Side => S.Left ? "왼쪽" : "오른쪽";
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var (p, _, _, e, _) = Open(k, c, S.Us + " 대 " + S.Them, Side + " 앞", S.Ball ? Side + "에 우리가 더 많아요" : Side + "이 비었어요", "우리 " + Count(S.Us) + ", 상대 " + Count(S.Them), t); int foe = Foe(c); float z = Ease(t, .3f, .5f); double to = S.From + (S.To - S.From) * z;
            p.Quad(S.From, S.Low, to, S.Low, to, S.High, S.From, S.High, c.To, .32f); Dashes(S.From, S.Low, to, S.Low); Dashes(to, S.Low, to, S.High); Dashes(to, S.High, S.From, S.High); Dashes(S.From, S.High, S.From, S.Low);
            var all = new List<(CastPlay.Dot D, bool Us)>(); foreach (var m in S.Ours) all.Add((m, true)); foreach (var m in S.Foes) all.Add((m, false)); all.Sort((a, d) => a.D.Y.CompareTo(d.D.Y));
            foreach (var (d, us) in all) p.Pin(d.X, d.Y, d.Hot && us ? 8.5f : 7, !us ? foe : d.Hot ? c.To : 0xffffff, e);
            void Dashes(double ax, double ay, double bx, double by) { double far = Math.Sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by)); for (double d = 0; d < far; d += 4.4) { double q = d / far, r = Math.Min(1, (d + 2.6) / far); p.Way(1, 1.8f, 0xffffff, false, (ax + (bx - ax) * q, ay + (by - ay) * q), (ax + (bx - ax) * r, ay + (by - ay) * r)); } }
        }
        private static string Count(int n) => n switch { 0 => "없음", 1 => "하나", 2 => "둘", 3 => "셋", 4 => "넷", 5 => "다섯", _ => n + "명" };
    }

    /// <summary>18. 역습 시계: where the ball was won, its way forward and the shot. counter-clear-v1 (jacob 12-27 "머라는지모르겠는뎈ㅋㅋ"): one plain line with an arrow, two words on the grass, the shot in gold, only the part of the pitch it needs.</summary>
    internal sealed class CastCount : CastPlate
    {
        internal CastPlay.Break S; internal string By = "";   // the man who shot
        internal CastCount() { Kind = "count"; Length = 6f; }
        internal int Seconds => Math.Max(1, (int)Math.Round(S.Seconds));
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const int ink = 0x7fe0ff; double from = CastMath.Length; foreach (var d in S.Way) from = Math.Min(from, d.X);
            var (p, _, _, e, _) = Open(k, c, Seconds + "초", "만에 슛", "뺏고 바로 슛까지", M(S.Metres) + " 전진", t, from - 16); int foe = Mix(Foe(c), 0x2b7a3e, .3f), n = S.Way.Count - 1; var a = S.Way[0]; var z = S.Way[n];
            // the ball and the shot in the units of the card, to keep the words off them
            var at = new List<(float U, float V)>(); foreach (var d in S.Way) at.Add((p.U(d.X, d.Y), p.V(d.Y))); float gu = p.U(CastMath.Length, 34), gv = p.V(34) - 4, all = 0; var (zu, zv) = at[n]; for (int i = 0; i < n; i++) all += Gap(at[i], at[i + 1]);
            S.Foes.Sort((m, d) => m.Y.CompareTo(d.Y)); foreach (var m in S.Foes) if (m.X > from - 14) p.Pin(m.X, m.Y, 5.5f, foe, e);
            p.Disc(a.X, a.Y, 12, ink, .4f, ink);
            float run = Ease(t, .4f, 1.3f) * all; var tip = at[0];
            for (int pass = 0; pass < 2; pass++)
            {
                float left = run; k.Start(); k.To(at[0].U, at[0].V);
                for (int i = 0; i < n && left > 0; i++) { float leg = Math.Max(.1f, Gap(at[i], at[i + 1])), q = Math.Min(1, left / leg); tip = (at[i].U + (at[i + 1].U - at[i].U) * q, at[i].V + (at[i + 1].V - at[i].V) * q); k.To(tip.U, tip.V); left -= leg; }
                k.Stroke(pass == 0 ? CastPitch.Shade : ink, e, pass == 0 ? 8 : 5);
            }
            k.Dot(at[0].U, at[0].V, 5, 0xffffff, e); if (t < 1.75f) k.Dot(tip.U, tip.V, 4.5f, 0xffffff, e);
            float shot = Ease(t, 1.75f, .35f);
            if (shot > 0)
            {
                float su = zu + (gu - zu) * shot, sv = zv + (gv - zv) * shot, far = Gap((zu, zv), (su, sv)), du = (gu - zu) / Math.Max(1, Gap((zu, zv), (gu, gv))), dv = (gv - zv) / Math.Max(1, Gap((zu, zv), (gu, gv)));
                k.Line(zu, zv, su, sv, CastPitch.Shade, e, 7); k.Line(zu, zv, su, sv, Gold, e, 4);
                if (far > 14) { k.Start(); k.To(su + du * 5, sv + dv * 5); k.To(su - du * 9 - dv * 7, sv - dv * 9 + du * 7); k.To(su - du * 9 + dv * 7, sv - dv * 9 - du * 7); k.Fill(Gold, e); }
            }
            p.Pin(z.X, z.Y, 8.5f, c.To, Ease(t, 1.5f, .3f));
            Word("여기서 뺏음", at[0], 17, Ease(t, .3f, .3f)); Word("슛", (zu, zv - 8), 21, Ease(t, 1.6f, .3f));

            static float Gap((float U, float V) i, (float U, float V) j) => (float)Math.Sqrt((i.U - j.U) * (i.U - j.U) + (i.V - j.V) * (i.V - j.V));
            // Under the place, over it or beside it: the first where no part of the ball's way runs through the word.
            void Word(string text, (float U, float V) by, float off, float show)
            {
                float w = Em(text) * 14 + 12, side = w / 2 + 14, best = float.MaxValue; var spot = (by.U, V: by.V + off);
                foreach (var one in new[] { (by.U, V: by.V + off), (by.U, V: by.V - off), (U: by.U - side, by.V), (U: by.U + side, by.V) })
                {
                    float hit = one.V - 10 < p.V(0) - 7 || one.V + 10 > p.Foot - 1 || one.U - w / 2 < p.Left + 3 || one.U + w / 2 > p.Right - 3 ? 60 : 0;
                    for (int i = 0; i <= n; i++) { var q = at[i]; var r = i < n ? at[i + 1] : (U: gu, V: gv); for (int j = 0; j <= 20; j++) { float u = q.U + (r.U - q.U) * j / 20, v = q.V + (r.V - q.V) * j / 20; if (Math.Abs(u - one.U) < w / 2 + 3 && Math.Abs(v - one.V) < 13) hit++; } }
                    if (hit < best) { best = hit; spot = one; }
                }
                p.Tell(text, spot.U, spot.V, 14, 0xffffff, show);
            }
        }
    }

    /// <summary>19. 상대가 바꿨다: their men go from the old seats to the new ones. They play to the left here, against ours.</summary>
    internal sealed class CastTurn : CastPlate
    {
        internal string From = "", To = ""; internal readonly List<CastPlay.Seat> Seats = new();
        internal CastTurn() { Kind = "turn"; Length = 7f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var (p, _, _, e, _) = Open(k, c, To, "지금 전술", "상대가 바꿨어요", "전에는 " + From, t); int foe = Foe(c); float go = Seg(t, .9f, 1f); go = go * go * (3 - 2 * go);
            var now = new List<(double X, double Y)>();
            foreach (var s in Seats)
            {
                double x0 = CastMath.Length - s.X0, y0 = CastMath.Width - s.Y0, x1 = CastMath.Length - s.X1, y1 = CastMath.Width - s.Y1, mx = x0 + (x1 - x0) * go, my = y0 + (y1 - y0) * go; now.Add((mx, my));
                if (Math.Abs(x0 - x1) + Math.Abs(y0 - y1) < 3) continue;
                p.Disc(x0, y0, 8, 0xffffff, .12f, 0xe6ede8); if (go > 0) p.Way(.75f, 1.8f, 0xffffff, false, (x0, y0), (mx, my));
            }
            now.Sort((a, b) => a.Y.CompareTo(b.Y)); foreach (var (mx, my) in now) p.Pin(mx, my, 7.5f, foe, e);
        }
    }

    /// <summary>penalty-card-v1 (jacob 12-26 "셋다"): the seconds before a penalty. Ours: the man who takes it. Theirs: our keeper. Only what is on record; it goes when the ball does.</summary>
    internal sealed class CastPen : CastScene
    {
        internal const float Wide = 372, High = 122;
        internal bool Ours; internal string Name = "", Role = "", Face, When = "", Fact = "", Value = "", Unit = "";
        internal CastPen() { Kind = "pen"; Length = 14f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            var (x, y) = Card(k, c, Ours ? "페널티킥" : "상대 페널티킥", When, Wide, High, t); float e = Ease(t, 0, .42f), at = x + 14, mid = y + 34 + (High - 34) / 2;
            if (Face != null) { k.Show(Face, x + 12, mid - 32, 64, 64, 32, e); at = x + 88; }
            float side = Value.Length == 0 ? 0 : Math.Max(Em(Value) * 36, Em(Unit) * 14) + 6, room = x + Wide - 14 - at - (side > 0 ? side + 10 : 0);
            k.Say(Name, at, mid - (Fact.Length > 0 ? 24 : 14), room, 25, c.Text, e); k.Say(Role, at, mid + (Fact.Length > 0 ? 2 : 14), room, 16, c.Dim, e); k.Say(Fact, at, mid + 25, room, 17, c.Text, e);
            if (side <= 0) return;
            k.Say(Value, x + Wide - 14 - side, mid - 9, side, 36, c.Accent, e, 1); k.Say(Unit, x + Wide - 14 - side, mid + 23, side, 14, c.Dim, e, 1);
        }
    }

    /// <summary>20. 전술 바꾼 뒤: shots and expected goals of ours in the ten minutes before and after a change.</summary>
    internal sealed class CastAfter : CastPlate
    {
        internal CastPlay.After S;
        internal CastAfter() { Kind = "after"; Length = 7f; }
        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            bool shots = S.Shots0 != null; float high = shots ? 176 : 122, e = Ease(t, 0, .42f), at; var (x, y) = Card(k, c, S.Title, When, Wide, high, t); at = y + 44; int grey = Mix(c.Main, c.Text, .42f);
            if (shots) { Pair("슈팅", S.Shots0.Value, S.Shots1.Value, "0", .3f); at += 54; }
            Pair("xG", S.Xg0, S.Xg1, "0.00", .45f);
            float foot = y + high - 15; k.Box(x + 12, foot - 6, 12, 12, 3, grey, e); k.Say("바꾸기 전 10분", x + 29, foot, 130, 14.5f, c.Dim, e); float w = Em("바꾼 뒤 10분") * 14.5f + 3; k.Box(x + Wide - 12 - w - 17, foot - 6, 12, 12, 3, c.To, e); k.Say("바꾼 뒤 10분", x + Wide - 12 - w, foot, w, 14.5f, c.Text, e);
            void Pair(string name, double was, double now, string form, float from)
            {
                const float left = 74, room = 216; double most = Math.Max(Math.Max(was, now), .01); float a = Math.Max(5, (float)(was / most) * room) * Ease(t, .07f, .42f), b = Math.Max(5, (float)(now / most) * room) * Ease(t, .07f, .42f);
                k.Say(name, x + 14, at + 19, 56, 17, c.Text, e); k.Box(x + left, at, a, 15, 4, grey, e); k.Say(was.ToString(form, CultureInfo.InvariantCulture), x + left + a + 8, at + 8, 60, 16, c.Dim, e);
                if (b > 12) k.Band(x + left, at + 19, b, 17, 4, true, c.From, c.To, e); else k.Box(x + left, at + 19, b, 17, 2, c.To, e); k.Say(now.ToString(form, CultureInfo.InvariantCulture), x + left + b + 8, at + 28, 60, 19, c.Text, e);
            }
        }
    }
}
