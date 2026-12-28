using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>grass-cast-v1 (jacob 12-28 "이런것도 화면위로 볼수없나?", "자연스럽게", all 19 picked): what lies on the pitch itself, in metres of the pitch: strips, rings, fields and letters.
    /// It goes to the screen in one of two ways: Into lays it into a CastInk by FM's camera (over everything FM draws), Mesh gives its corners and triangles for a sheet in FM's own scene (behind the men).
    /// System only. The lists are used again every frame.</summary>
    internal sealed class CastTurf
    {
        internal enum Form { Fan, Band, Rail, Glyph }   // how its triangles run: round the first corner; between two rings; along two edges; as CastGlyphs says
        internal struct Piece { internal int From, Count, CutFrom, Cuts, Rgb; internal float A; internal Form Form; internal char Letter; }
        private struct Pose { internal double Ax, Ay, Bx, By; internal double Dx, Dy; internal bool Set, Seated; }   // metres for one unit of a letter: to the right, and up; Dx, Dy: from its place to where it found room

        internal const int White = 0xf7f8f4, Shade = 0x07140b;
        // grass-liga-v1 (jacob 12-28 "내가말하는건 라리가식 중계?오버레이", "잔디위"): as Spanish television draws on its pitch: fine white lines with a dark edge, one clear colour for who it is about, figures in a square cell, a small arrow over the head of a man.
        internal int Hot = 0xff4d82, Plate = 0x210d36, Ink = 0xffffff;   // of the look the user wears
        internal void Wear(CastTone c)
        {
            Plate = CastInk.Mix(c.Deep, c.Main, .5f); Ink = c.Text; Hot = 0xff4d82;
            foreach (int one in new[] { c.To, c.Accent, c.From }) if (Clear(one)) { Hot = one; break; }
        }
        /// <summary>A colour, not a grey and not dark: seen on the grass and beside the white lines.</summary>
        private static bool Clear(int rgb) { int r = rgb >> 16 & 255, g = rgb >> 8 & 255, b = rgb & 255, most = Math.Max(r, Math.Max(g, b)), least = Math.Min(r, Math.Min(g, b)); return most >= 190 && most - least >= 95 && !(g == most && r < g * .8 && b < g * .8); }
        internal struct Tag { internal double X, Y; internal string Name; internal float A; }
        internal readonly List<Tag> Tags = new();   // what stands over the men, upright: it goes over the picture in either way
        /// <summary>A small arrow over the head of a man, and his name if it is about him.</summary>
        internal void Point(double x, double y, string name, double a) { if (a > .02) Tags.Add(new Tag { X = x, Y = y, Name = name ?? "", A = (float)Math.Min(1, a) }); }
        internal readonly List<float> Points = new(4096); internal readonly List<int> Cuts = new(64); internal readonly List<Piece> Pieces = new(128);
        internal float Wide = 1456, High = 818;   // the picture in units of CastInk
        internal readonly List<CastGrip.Area> Shut = new();   // what lies over FM: the windows of the fan chat and the like
        internal bool Under(float u, float v) { foreach (var one in Shut) if (one.Has(u, v, 8)) return true; return false; }
        internal bool Turn, Deep; internal float Fade = 1f;   // Turn: the places are given as that side attacks, and it attacks towards 0; Deep: it lies in FM's scene, not in the CastInk
        private readonly List<Pose> _poses = new(); private readonly List<(double X, double Y)> _full = new(); private int _word, _from, _cut; private ICastEye _eye;

        /// <summary>A new graphic, or another camera: the letters look for their size and their place again.</summary>
        internal void Fresh() => _poses.Clear();

        internal void Begin(bool turn, ICastEye eye)
        {
            Points.Clear(); Cuts.Clear(); Pieces.Clear(); Tags.Clear(); _word = 0; Turn = turn; _eye = eye; Fade = 1f;
            _full.Clear(); eye.Crowd(_full); if (Turn) for (int i = 0; i < _full.Count; i++) _full[i] = (CastMath.Length - _full[i].X, CastMath.Width - _full[i].Y);
        }

        /// <summary>From the places of the scene to those of FM, and back.</summary>
        internal (double X, double Y) Of(double x, double y) => Turn ? (CastMath.Length - x, CastMath.Width - y) : (x, y);
        internal bool See(double x, double y, out float u, out float v) { var (a, b) = Of(x, y); return _eye.Spot(a, b, 0, out u, out v); }
        /// <summary>Where a man is in this frame; not known = where he was.</summary>
        internal (double X, double Y) Man(int side, int no, double x, double y) => no > 0 && _eye.Man(side, no, out double a, out double b) ? Of(a, b) : (x, y);
        internal bool Live(int side, int no, out double x, out double y) { bool ok = _eye.Man(side, no, out double a, out double b); (x, y) = Of(a, b); return ok; }

        // ---- pieces ----
        private void Start() { _from = Points.Count; _cut = Cuts.Count; }
        private void To(double x, double y) { if (Turn) { x = CastMath.Length - x; y = CastMath.Width - y; } Points.Add((float)x); Points.Add((float)y); }
        private void Cut() => Cuts.Add((Points.Count - _from) / 2);
        private void End(Form form, int rgb, double a, char letter = '\0')
        {
            int n = (Points.Count - _from) / 2;
            if (n < 3 || !(a > .01)) { Points.RemoveRange(_from, Points.Count - _from); Cuts.RemoveRange(_cut, Cuts.Count - _cut); return; }
            Pieces.Add(new Piece { From = _from, Count = n, CutFrom = _cut, Cuts = Cuts.Count - _cut, Rgb = rgb, A = (float)Math.Min(1, a), Form = form, Letter = letter });
        }

        /// <summary>A field without dents.</summary>
        internal void Area(int rgb, double a, params (double X, double Y)[] p) { Start(); foreach (var (x, y) in p) To(x, y); End(Form.Fan, rgb, a); }
        internal void Disc(double x, double y, double r, int rgb, double a) { if (r < .05) return; int n = Sides(r); Start(); for (int i = 0; i < n; i++) { double q = i * 2 * Math.PI / n; To(x + r * Math.Cos(q), y + r * Math.Sin(q)); } End(Form.Fan, rgb, a); }
        private static int Sides(double r) => r < 2.6 ? 28 : 48;
        /// <summary>A ring; fill = how solid it is inside, next to its line.</summary>
        internal void Ring(double x, double y, double r, double wide, int rgb, double a, double fill = 0)
        {
            if (r < .1) return; if (fill > 0) Disc(x, y, Math.Max(0, r - wide / 2), rgb, a * fill); Band(x, y, r, wide + Rim * 2, Shade, a * Dusk); Band(x, y, r, wide, rgb, a);
        }
        private const double Rim = .1, Dusk = .42;   // the dark edge of a line: how wide in metres, how strong
        private void Band(double x, double y, double r, double wide, int rgb, double a)
        {
            int n = Sides(r); double low = Math.Max(0, r - wide / 2), far = r + wide / 2;
            Start(); for (int i = 0; i < n; i++) { double q = i * 2 * Math.PI / n; To(x + far * Math.Cos(q), y + far * Math.Sin(q)); } Cut(); for (int i = 0; i < n; i++) { double q = i * 2 * Math.PI / n; To(x + low * Math.Cos(q), y + low * Math.Sin(q)); } End(Form.Band, rgb, a);
        }

        private readonly List<double> _far = new();
        /// <summary>A strip along a way, up to its share q. head: an arrow at its end; fade: faint at its tail; dash: in pieces.</summary>
        internal void Way(IReadOnlyList<(double X, double Y)> p, double q, double wide, int rgb, double a, bool head = false, bool fade = false, bool dash = false, double size = 1)
        {
            _far.Clear(); double all = 0; _far.Add(0); for (int i = 1; i < p.Count; i++) { all += Gap(p[i - 1], p[i]); _far.Add(all); }
            double end = all * Math.Clamp(q, 0, 1), tip = Math.Max(2.1, wide * 1.7) * size; if (p.Count < 2 || end < .15) return; bool arrow = head && end > tip + .6; double stop = arrow ? end - tip * .85 : end;
            _deep = Slim(p[0].X, p[0].Y); if (!dash) Span(p, 0, arrow ? end - .3 : stop, wide + Rim * 2, Shade, a * Dusk * (fade ? .7 : 1));
            if (dash) for (double d = 0; d < stop; d += 2.6) Span(p, d, Math.Min(stop, d + 1.4), wide, rgb, a * (fade ? .35 + .65 * d / all : 1));
            else if (fade) { const int parts = 14; for (int i = 0; i < parts; i++) { double from = all * .7 * i / parts, to = i == parts - 1 ? stop : Math.Min(stop, all * .7 * (i + 1) / parts); if (from >= stop) break; Span(p, from, to, wide, rgb, a * (.25 + .75 * (i + 1) / parts)); } }
            else Span(p, 0, stop, wide, rgb, a);
            if (!arrow) return; var z = At(p, end, out _, out _); At(p, Math.Max(0, end - 1), out double dx, out double dy); double half = Math.Max(.85, Math.Min(wide * 2.3, .6 + wide)) * size;   // a broad arrow has a long head, not a flat one
            Area(rgb, a, z, (z.X - dx * tip - dy * half, z.Y - dy * tip + dx * half), (z.X - dx * tip + dy * half, z.Y - dy * tip - dx * half));
        }
        private static double Gap((double X, double Y) a, (double X, double Y) b) => Math.Sqrt((a.X - b.X) * (a.X - b.X) + (a.Y - b.Y) * (a.Y - b.Y));
        private (double X, double Y) At(IReadOnlyList<(double X, double Y)> p, double d, out double dx, out double dy)
        {
            int i = 1; while (i < p.Count - 1 && (_far[i] < d || _far[i] - _far[i - 1] < 1e-6)) i++; double leg = Math.Max(1e-6, _far[i] - _far[i - 1]), f = Math.Clamp((d - _far[i - 1]) / leg, 0, 1); dx = (p[i].X - p[i - 1].X) / leg; dy = (p[i].Y - p[i - 1].Y) / leg;
            return (p[i - 1].X + (p[i].X - p[i - 1].X) * f, p[i - 1].Y + (p[i].Y - p[i - 1].Y) * f);
        }
        private readonly List<(double X, double Y, double Nx, double Ny)> _edge = new(); private (double X, double Y) _deep = (1, 1);
        // Seen from the side a metre into the picture is only a third as long as one along it: a line that runs along would be a hair, so it lies broader there.
        private (double X, double Y) Slim(double x, double y)
        {
            if (!See(x, y, out float u, out float v) || !See(x + 1, y, out float ux, out float vx) || !See(x, y + 1, out float uy, out float vy)) return (1, 1); double l = Math.Sqrt((ux - u) * (ux - u) + (vx - v) * (vx - v)), h = Math.Sqrt((uy - u) * (uy - u) + (vy - v) * (vy - v));
            return l < .5 || h < .3 ? (1, 1) : (Math.Clamp(h / l, 1, 1.9), Math.Clamp(l / h, 1, 1.9));
        }
        private void Span(IReadOnlyList<(double X, double Y)> p, double from, double to, double wide, int rgb, double a)
        {
            if (to - from < .02) return; _edge.Clear(); double dx, dy; var s = At(p, from + 1e-4, out dx, out dy); _edge.Add((s.X, s.Y, -dy, dx));
            for (int i = 1; i < p.Count - 1; i++)
            {
                if (_far[i] <= from + .02 || _far[i] >= to - .02) continue; At(p, _far[i] - 1e-4, out double ax, out double ay); At(p, _far[i] + 1e-4, out double bx, out double by);
                double nx = -(ay + by), ny = ax + bx, len = Math.Sqrt(nx * nx + ny * ny); if (len < .2) continue; double wider = Math.Min(1.6, 2 / len); _edge.Add((p[i].X, p[i].Y, nx / len * wider, ny / len * wider));
            }
            var z = At(p, to, out dx, out dy); _edge.Add((z.X, z.Y, -dy, dx)); double half = wide / 2;
            Start(); foreach (var e in _edge) To(e.X + e.Nx * half * _deep.X, e.Y + e.Ny * half * _deep.Y); for (int i = _edge.Count - 1; i >= 0; i--) { var e = _edge[i]; To(e.X - e.Nx * half * _deep.X, e.Y - e.Ny * half * _deep.Y); } End(Form.Rail, rgb, a);
        }

        /// <summary>The way with its corners taken off.</summary>
        internal static List<(double X, double Y)> Smooth(IReadOnlyList<(double X, double Y)> p, int parts = 6)
        {
            var all = new List<(double, double)>(); if (p.Count < 3) { all.AddRange(p); return all; }
            for (int i = 0; i + 1 < p.Count; i++)
            {
                var b = p[i]; var c = p[i + 1]; var a = i > 0 ? p[i - 1] : (X: 2 * b.X - c.X, Y: 2 * b.Y - c.Y); var d = i + 2 < p.Count ? p[i + 2] : (X: 2 * c.X - b.X, Y: 2 * c.Y - b.Y);
                for (int k = 0; k < parts; k++) { double t = k / (double)parts; all.Add((On(a.X, b.X, c.X, d.X, t), On(a.Y, b.Y, c.Y, d.Y, t))); }
            }
            all.Add(p[^1]); return all;
            static double On(double a, double b, double c, double d, double t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
        }

        // ---- letters ----
        private sealed class Glyph { internal int Wide; internal float[] At; internal int[] Cuts, Tri; }
        private static readonly Dictionary<char, Glyph> Known = new();
        private static Glyph Read(char c)
        {
            if (Known.TryGetValue(c, out var g)) return g; if (!CastGlyphs.Raw.TryGetValue(c, out string raw)) return Known[c] = null;
            var part = raw.Split('|'); var at = new List<float>(); var cuts = new List<int>(); foreach (string line in part[1].Split(';')) { if (at.Count > 0) cuts.Add(at.Count / 2); foreach (string n in line.Split(',')) at.Add(int.Parse(n, System.Globalization.CultureInfo.InvariantCulture)); }
            return Known[c] = new Glyph { Wide = int.Parse(part[0], System.Globalization.CultureInfo.InvariantCulture), At = at.ToArray(), Cuts = cuts.ToArray(), Tri = Array.ConvertAll(part[2].Split(','), n => int.Parse(n, System.Globalization.CultureInfo.InvariantCulture)) };
        }
        internal static double Long(string text) { double w = 0; foreach (char c in text) w += c == ' ' ? 330 : Read(c)?.Wide ?? 0; return w; }

        private const double Tall = 1000 + PadY * 2 + Foot * 2, PadX = 330, PadY = 270, Foot = 130; private int HotInk => ((Hot >> 16 & 255) * 299 + (Hot >> 8 & 255) * 587 + (Hot & 255) * 114) / 1000 > 165 ? 0x14101c : 0xffffff;
        /// <summary>A figure lying on the grass next to a place, upright for who looks at it. At its first look it takes its size and the nearest free grass, then it stays there. off: metres it keeps from its place at least, 0 = right on it. tail: it stands right behind the place, where an arrow to the goal begins.
        /// It stands in a dark square cell with a bright foot; hot = the cell itself is bright. size: 1 = as large as the others.</summary>
        internal void Word(string text, double x, double y, double off, double a, double size = 1, bool hot = false, IReadOnlyList<(double X, double Y)> keep = null, bool tail = false)
        {
            int at = _word++; while (_poses.Count <= at) _poses.Add(default); var pose = _poses[at]; double wide = Long(text) + PadX * 2;   // with the cell
            if (!pose.Set)
            {
                if (!See(x, y, out float u, out float v) || !See(x + 1, y, out float ux, out float vx) || !See(x, y + 1, out float uy, out float vy)) return;
                bool along = Math.Abs(ux - u) >= Math.Abs(uy - u); double across = along ? ux - u : uy - u, deep = along ? vy - v : vx - v; if (Math.Abs(across) < .5 || Math.Abs(deep) < .3) return;
                double tall = Math.Clamp(12 + .044 * v, 18, 30) * size, h = Math.Min(tall / Math.Abs(deep), 9), px = h * Math.Abs(deep);   // units of the screen, then metres
                double right = Math.Sign(across) * px * 1.06 / Math.Abs(across) / 1000, up = -Math.Sign(deep) * h / 1000;
                // Seen from a corner the lines of the pitch run aslant, and letters that follow them lie on their side (PC 12-28): so their upright leans a little at most; their foot stays on the line.
                double su = along ? uy - u : ux - u, sv = along ? vx - v : vy - v, lean = Math.Clamp(su / deep, -.2, .2), turn = across - lean * sv, over = Math.Abs(turn) > .2 * Math.Abs(across) ? Math.Clamp((lean * deep - su) / turn, -2.5, 2.5) : 0, tilt = (deep + over * sv) / deep;
                if (tilt is < .5 or > 2) over = 0; else up /= tilt;
                if (along) { pose.Ax = right; pose.By = up; pose.Bx = up * over; } else { pose.Ay = right; pose.Bx = up; pose.By = up * over; }
                pose.Set = true;
            }
            if (!pose.Seated) { if (tail) { var (gx, _) = Air(x, y); pose.Dx = -(Math.Abs(pose.Ax) * wide + Math.Abs(pose.Bx) * Tall) / 2 - gx; } else if (off > 0) Seat(ref pose, x, y, off, wide, keep); pose.Seated = true; }
            _poses[at] = pose; x += pose.Dx; y += pose.Dy; double pen = -wide / 2 + PadX;
            Cell(-wide / 2, -500 - PadY - Foot, wide / 2, 500 + PadY, hot ? Hot : Plate, a * .97); if (!hot) Cell(-wide / 2, -500 - PadY - Foot, wide / 2, -500 - PadY, Hot, a);
            void Cell(double l, double f, double r, double h, int rgb, double b) => Area(rgb, b, On(l, f), On(r, f), On(r, h), On(l, h)); (double, double) On(double r, double up) => (x + pose.Ax * r + pose.Bx * up, y + pose.Ay * r + pose.By * up); int ink = hot ? HotInk : Ink;
            foreach (char c in text)
            {
                if (c == ' ') { pen += 330; continue; } if (Read(c) is not { } g) continue;
                Start(); int cut = 0; for (int i = 0; i < g.At.Length; i += 2) { if (cut < g.Cuts.Length && g.Cuts[cut] == i / 2) { Cut(); cut++; } double r = pen + g.At[i], up = g.At[i + 1] - 500; To(x + pose.Ax * r + pose.Bx * up, y + pose.Ay * r + pose.By * up); }
                End(Form.Glyph, ink, a, c); pen += g.Wide;
            }
        }

        /// <summary>The part of the picture where figures may lie: not under FM's bars, the 정보판 and the chat.</summary>
        internal bool Open(float u, float v) => !Under(u, v) && u > 40 && u < Wide - 306 && v > 112 && v < High - 252;

        // fine-v1 (PC 12-28: figures touched rings and lines that lie far away, where a metre is only a few points deep): the least air round a figure, in metres along the pitch and across it.
        private (double X, double Y) Air(double x, double y)
        {
            const double air = 18; if (!See(x, y, out float u, out float v) || !See(x + 1, y, out float ux, out float vx) || !See(x, y + 1, out float uy, out float vy)) return (1, 1);
            return (Math.Clamp(air / Math.Max(.5, Math.Sqrt((ux - u) * (ux - u) + (vx - v) * (vx - v))), .6, 3.5), Math.Clamp(air / Math.Max(.5, Math.Sqrt((uy - u) * (uy - u) + (vy - v) * (vy - v))), .6, 3.5));
        }

        private void Seat(ref Pose p, double x, double y, double off, double wide, IReadOnlyList<(double X, double Y)> keep)
        {
            double hx = (Math.Abs(p.Ax) * wide + Math.Abs(p.Bx) * Tall) / 2, hy = (Math.Abs(p.Ay) * wide + Math.Abs(p.By) * Tall) / 2, best = double.MaxValue; var (ax, ay) = Air(x, y); int near = See(x, y, out _, out float v0) && See(x, y + 1, out _, out float v1) && v1 < v0 ? -1 : 1;
            for (int ring = 0; ring < 3; ring++)
                for (int i = 0; i < 8; i++)
                {
                    double q = i * Math.PI / 4, cx = Math.Cos(q), cy = Math.Sin(q) * near, dx = i % 2 == 0 ? cx * (off + ax * .6 + hx + ring * 4) : Math.Sign(cx) * hx * .8, dy = i % 2 == 0 && cx * cx > .5 ? 0 : Math.Sign(cy) * (off + ay * .6 + hy + ring * 3), cost = ring * 6 + i % 2 * 1.5 + (cy < -.5 ? 3 : 0);   // rather in front than behind
                    foreach (var (sx, sy) in new[] { (-1, -1), (1, -1), (1, 1), (-1, 1) }) if (!See(x + dx + sx * hx, y + dy + sy * hy, out float u, out float v) || !Open(u, v)) cost += 100;
                    if (See(x + dx, y + dy, out float mu, out float mv) && Under(mu, mv)) cost += 100;   // a wide word over a small window
                    if (x + dx - hx < .3 || x + dx + hx > CastMath.Length - .3 || y + dy - hy < .3 || y + dy + hy > CastMath.Width - .3) cost += 45;   // on the pitch, not in the goal or on the seats behind it
                    foreach (var m in _full) if (Math.Abs(m.X - x - dx) < hx + 1.5 && Math.Abs(m.Y - y - dy) < hy + 1.8) cost += 5;
                    if (keep != null) foreach (var m in keep) if (Math.Abs(m.X - x - dx) < hx + 1.5 + ax * .4 && Math.Abs(m.Y - y - dy) < hy + 1.4 + ay * .4) cost += 12;
                    if (cost < best) { best = cost; p.Dx = dx; p.Dy = dy; }
                }
        }

        // ---- to the screen ----
        internal void Into(CastInk k)
        {
            foreach (var p in Pieces)
            {
                k.Start(); bool whole = true; int cut = 0;
                for (int i = 0; i < p.Count && whole; i++)
                {
                    if (cut < p.Cuts && Cuts[p.CutFrom + cut] == i) { k.Cut(); cut++; }
                    whole = _eye.Spot(Points[p.From + i * 2], Points[p.From + i * 2 + 1], 0, out float u, out float v); k.To(u, v);
                }
                k.Fill(p.Rgb, whole ? p.A * Fade : 0f);
            }
        }

        /// <summary>What stands over the heads of the men.</summary>
        internal void Stand(CastInk k)
        {
            foreach (var g in Tags)
            {
                var (x, y) = Of(g.X, g.Y); if (!_eye.Spot(x, y, 2.15, out float u, out float v) || u < 20 || u > Wide - 20 || v < 70 || v > High - 60 || Under(u, v)) continue; float a = g.A * Fade; v -= g.Name.Length > 0 ? 6 : 3;
                Arrow(u, v + 1.6f, 9.2f, 11.4f, Shade, a * .55f); Arrow(u, v, 7.2f, 8.6f, Hot, a);
                if (g.Name.Length == 0) continue; const float size = 14.5f, h = 22; float w = CastInk.Em(g.Name) * size + 15, top = v - 13 - h; k.Box(u - w / 2, top, w, h, 0, Plate, a); k.Box(u - w / 2, top + h, w, 3, 0, Hot, a); k.Say(g.Name, u - w / 2 + 2, top + h / 2, w - 4, size, Ink, a, 0);
            }
            void Arrow(float u, float v, float half, float tall, int rgb, float a) { k.Start(); k.To(u, v); k.To(u - half, v - tall); k.To(u + half, v - tall); k.Fill(rgb, a); }
        }

        /// <summary>Corners (x, y in metres of FM's pitch) with their colours, three numbers a triangle. soft: how many metres the edges take to fade out, so that no steps show.</summary>
        internal void Mesh(List<float> at, List<int> rgb, List<float> a, List<int> tri, double soft)
        {
            at.Clear(); rgb.Clear(); a.Clear(); tri.Clear();
            foreach (var p in Pieces)
            {
                int first = a.Count, n = p.Count; float alpha = p.A * Fade; for (int i = 0; i < n; i++) Corner(Points[p.From + i * 2], Points[p.From + i * 2 + 1], alpha);
                switch (p.Form)
                {
                    case Form.Fan: for (int i = 1; i + 1 < n; i++) Three(0, i, i + 1); break;
                    case Form.Band: { int half = n / 2; for (int i = 0; i < half; i++) { int j = (i + 1) % half; Three(i, j, half + j); Three(i, half + j, half + i); } break; }
                    case Form.Rail: for (int i = 0; i + 1 < n / 2; i++) { Three(i, i + 1, n - 2 - i); Three(i, n - 2 - i, n - 1 - i); } break;
                    default: { var g = Read(p.Letter); for (int i = 0; i + 2 < g.Tri.Length; i += 3) Three(g.Tri[i], g.Tri[i + 1], g.Tri[i + 2]); break; }
                }
                // the soft edge: once round every outline, away from what is filled
                double turn = Around(p, 0, p.Cuts > 0 ? Cuts[p.CutFrom] : n) >= 0 ? 1 : -1;
                for (int c = 0, start = 0; c <= p.Cuts; c++)
                {
                    int stop = c < p.Cuts ? Cuts[p.CutFrom + c] : n, m = stop - start; double way = p.Form == Form.Band && c == 1 ? -turn : turn; int rim = a.Count;
                    for (int i = 0; i < m; i++)
                    {
                        var (x0, y0) = Pt((i + m - 1) % m); var (x1, y1) = Pt(i); var (x2, y2) = Pt((i + 1) % m); double nx = 0, ny = 0; Add(x1 - x0, y1 - y0); Add(x2 - x1, y2 - y1);
                        double len = Math.Max(.35, Math.Sqrt(nx * nx + ny * ny)); Corner((float)(x1 + nx / len * soft * way), (float)(y1 + ny / len * soft * way), 0f);
                        void Add(double dx, double dy) { double l = Math.Sqrt(dx * dx + dy * dy); if (l > 1e-6) { nx += dy / l; ny -= dx / l; } }
                    }
                    for (int i = 0; i < m; i++) { int j = (i + 1) % m, o = rim - first; Three(start + i, start + j, o + j); Three(start + i, o + j, o + i); }
                    (double, double) Pt(int i) => (Points[p.From + (start + i) * 2], Points[p.From + (start + i) * 2 + 1]);
                    start = stop;
                }
                void Corner(float x, float y, float alpha1) { at.Add(x); at.Add(y); rgb.Add(p.Rgb); a.Add(alpha1); }
                void Three(int i, int j, int k) { tri.Add(first + i); tri.Add(first + j); tri.Add(first + k); }
            }
        }
        private double Around(Piece p, int from, int to) { double s = 0; for (int i = from; i < to; i++) { int j = i + 1 < to ? i + 1 : from; s += Points[p.From + i * 2] * (double)Points[p.From + j * 2 + 1] - Points[p.From + j * 2] * (double)Points[p.From + i * 2 + 1]; } return s; }
    }
}
