using System;
using System.Collections.Generic;
using System.Linq;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // grass-cast-v1: the nineteen graphics that lie on the pitch, attacking either way, on several screens.
    public class CastGrassTests
    {
        // FM's usual camera: at the side, 1456 x 818 units, more at the right on a wide screen.
        private sealed class Eye : ICastEye
        {
            internal double Look = 52.5, Wide = 1456; internal readonly List<(int S, int N, double X, double Y)> Men = new();
            public bool Ready => true;
            public bool Spot(double x, double y, double high, out float u, out float v) { double q = 1 - .0088 * y; u = (float)(Wide / 2 + 10.1 * (x - Look) / q); v = (float)((88 + 2.5 * y) / q - high * 15 / q); return true; }
            public bool Man(int s, int n, out double x, out double y) { foreach (var m in Men) if (m.S == s && m.N == n) { x = m.X; y = m.Y; return true; } x = y = 0; return false; }
            public void Crowd(List<(double X, double Y)> into) { foreach (var m in Men) into.Add((m.X, m.Y)); }
        }

        private static (CastMath.Look Look, Eye Eye) Field(bool right, double ball, double high = 32, double wide = 1456)
        {
            double Fx(double x) => right ? x : 105 - x; double Fy(double y) => right ? y : 68 - y;
            var l = new CastMath.Look { BallX = Fx(ball), BallY = Fy(high) }; var eye = new Eye { Look = Fx(ball), Wide = wide };
            void Man(int side, int no, double x, double y) { l.Side[l.Men] = side; l.No[l.Men] = no; l.X[l.Men] = Fx(x); l.Y[l.Men] = Fy(y); l.Men++; eye.Men.Add((side, no, Fx(x), Fy(y))); }
            for (int i = 0; i < 10; i++) { Man(1, i + 2, ball - 14 + i * 5 % 27, 8 + i * 17 % 52); Man(2, i + 2, ball - 9 + i * 7 % 29, 6 + i * 23 % 55); }
            return (l, eye);
        }

        public static IEnumerable<object[]> All() { for (int i = 0; i < CastTrial.Count; i++) foreach (bool right in new[] { true, false }) foreach (double wide in new[] { 1456d, 1940d }) yield return new object[] { i, right, wide }; }

        [Theory] [MemberData(nameof(All))]
        public void Each_lies_on_the_pitch(int at, bool right, double wide)
        {
            var (look, eye) = Field(right, at == 18 ? 28 : 84, 32, wide); var scene = CastTrial.Make(at, look, right); Assert.NotNull(scene);
            var g = new CastTurf { Wide = (float)wide }; scene.Flip = !right && scene is not (CastPath or CastTail or CastFree); Assert.True(CastLay.Fits(scene, g, eye, out string why), scene.Kind + ": " + why);
            scene.Turf = g; g.Fresh(); var k = new CastInk(); for (float t = 0; t < 2.5f; t += .1f) { k.Begin((float)wide, 818); scene.Frame(k, new CastTone(), eye, t); }
            Assert.False(CastLay.Gone(scene, g)); Assert.InRange(g.Pieces.Count, 3, 90); Assert.All(g.Points, p => Assert.True(float.IsFinite(p)));
            for (int i = 0; i < g.Points.Count; i += 2) { Assert.InRange(g.Points[i], -8, 113); Assert.InRange(g.Points[i + 1], -8, 76); }
            var letters = g.Pieces.Where(p => p.Form == CastTurf.Form.Glyph).ToList(); Assert.NotEmpty(letters);
            // Readable: every letter starts at the right of the one before it, and the text lies in the open part of the picture.
            float before = float.MinValue; char was = ' ';
            foreach (var p in letters.Take(at == 0 ? 3 : 9)) { float low = float.MaxValue, top = float.MaxValue, foot = float.MinValue; for (int i = 0; i < p.Count; i++) { eye.Spot(g.Points[p.From + i * 2], g.Points[p.From + i * 2 + 1], 0, out float u, out float v); low = Math.Min(low, u); top = Math.Min(top, v); foot = Math.Max(foot, v); } Assert.True(low > before, scene.Kind + was + p.Letter); before = low; was = p.Letter; if (p.Letter != '.') Assert.InRange(foot - top, 12, 68); Assert.InRange(low, 0, wide); }
            // The line that says what it is: in its corner, with its words inside.
            var (_, say) = CastLay.Say(scene); Assert.True(say.Length > 4); Assert.True(CastInk.Em(say) * 18.5f < 370, say); Assert.InRange(k.Body.W, 80, 470); Assert.All(k.Words, w => Assert.True(CastInk.Em(w.Text) * w.Size <= w.W + 2, w.Text));
            // As a sheet: the triangles cover what the outlines cover.
            var pos = new List<float>(); var rgb = new List<int>(); var a = new List<float>(); var tri = new List<int>(); g.Mesh(pos, rgb, a, tri, .06); Assert.Equal(a.Count, rgb.Count); Assert.Equal(a.Count * 2, pos.Count); Assert.True(a.Count < 65000); Assert.All(tri, i => Assert.InRange(i, 0, a.Count - 1));
            double solid = 0, lines = 0; for (int i = 0; i < tri.Count; i += 3) if (a[tri[i]] > 0 && a[tri[i + 1]] > 0 && a[tri[i + 2]] > 0) solid += Math.Abs(Area(pos, tri[i], tri[i + 1], tri[i + 2]));
            foreach (var p in g.Pieces) { double sum = 0; for (int c = 0, from = 0; c <= p.Cuts; c++) { int to = c < p.Cuts ? g.Cuts[p.CutFrom + c] : p.Count; double part = 0; for (int i = from; i < to; i++) { int j = i + 1 < to ? i + 1 : from, x = p.From; part += g.Points[x + i * 2] * (double)g.Points[x + j * 2 + 1] - g.Points[x + j * 2] * (double)g.Points[x + i * 2 + 1]; } if (p.Form == CastTurf.Form.Band && c == 1) sum = Math.Abs(sum) - Math.Abs(part); else sum += part; from = to; } lines += Math.Abs(sum) / 2; }
            Assert.InRange(solid / lines, .97, 1.03);
        }
        [Fact] public void A_long_name_keeps_the_caption_readable()
        {
            foreach (int at in new[] { 2, 3, 4, 18 })
            {
                var (look, _) = Field(true, at == 18 ? 28 : 84); var scene = CastTrial.Make(at, look, true); if (scene is CastOver o) o.From = "Alexander-Arnold"; if (scene is CastBack b) b.By = "Alexander-Arnold"; if (scene is CastCount c) c.By = "Alexander-Arnold"; if (scene is CastKeeper g) g.Name = "Alexander-Arnold";
                var k = new CastInk(); k.Begin(1456, 818); CastLay.Caption(scene, k, new CastTone(), 2); var say = k.Words[^1]; Assert.Contains("Alexander-Arnold", say.Text); Assert.True(say.Size >= 17, say.Text + " " + say.Size);
            }
        }
        private static double Area(List<float> p, int a, int b, int c) => ((p[b * 2] - p[a * 2]) * (double)(p[c * 2 + 1] - p[a * 2 + 1]) - (p[c * 2] - p[a * 2]) * (double)(p[b * 2 + 1] - p[a * 2 + 1])) / 2;

        [Fact] public void A_man_takes_his_ring_with_him_and_a_place_stays()
        {
            var (look, eye) = Field(true, 84); var g = new CastTurf(); var open = CastTrial.Make(10, look, true); open.Turf = g; var k = new CastInk(); int no = ((CastOpen)open).S.No;
            float Ring() { k.Begin(1456, 818); open.Frame(k, new CastTone(), eye, 2); return g.Points[0]; }
            float was = Ring(); int at = eye.Men.FindIndex(m => m.S == 1 && m.N == no); var him = eye.Men[at]; eye.Men[at] = (1, no, him.X + 3, him.Y); Assert.Equal(was + 3, Ring(), 2);
        }

        [Fact] public void His_name_stands_over_him_and_goes_when_he_is_lost()
        {
            var (look, eye) = Field(true, 84); var g = new CastTurf(); var open = CastTrial.Make(10, look, true); open.Turf = g; var k = new CastInk(); int no = ((CastOpen)open).S.No;
            void At(CastTone c) { k.Begin(1456, 818); open.Frame(k, c, eye, 2); } At(new CastTone()); var tag = Assert.Single(g.Tags); int at = eye.Men.FindIndex(m => m.S == 1 && m.N == no); var him = eye.Men[at];
            Assert.Equal(him.X, tag.X, 3); Assert.Equal(him.Y, tag.Y, 3); eye.Spot(him.X, him.Y, 0, out float u, out float v); var word = Assert.Single(k.Words, w => w.Text == tag.Name); Assert.InRange(word.X + word.W / 2, u - 1, u + 1); Assert.InRange(v - word.Y, 25, 110);
            eye.Men.RemoveAt(at); At(new CastTone()); Assert.Empty(g.Tags);
            // A white or a navy look has no clear colour of its own: another one, not a grey and not the colour of the grass.
            g.Wear(new CastTone { To = 0xffffff, Accent = 0xf0f0f0, From = 0x0d1b40 }); Assert.Equal(0xff4d82, g.Hot); g.Wear(new CastTone { To = 0x20c040, Accent = 0xffe08a, From = 0x208030 }); Assert.Equal(0xffe08a, g.Hot);
        }

        [Fact] public void Out_of_the_picture_it_stays_a_card()
        {
            var (look, eye) = Field(true, 84); var g = new CastTurf(); var back = CastTrial.Make(2, look, true); Assert.True(CastLay.Fits(back, g, eye, out _)); eye.Look = 5; Assert.False(CastLay.Fits(back, g, eye, out _)); g.Begin(false, eye); Assert.True(CastLay.Gone(back, g));
            Assert.Null(CastLay.Marks(new CastXi())); Assert.Null(CastLay.Marks(new CastRing())); Assert.False(CastLay.Fits(new CastXi(), g, eye, out _));
        }

        [Fact] public void The_pitch_is_the_average_of_the_looks_and_does_not_move_under_a_drawing()
        {
            var pitch = new CastMath.Fit(); var rnd = new Random(3); double[] x = new double[22], y = new double[22], w = new double[66];
            CastMath.Fit Look(double shift = 0) { var one = new CastMath.Fit(); for (int i = 0; i < 22; i++) { x[i] = 5 + i * 37 % 95; y[i] = 4 + i * 23 % 60; w[i * 3] = x[i] - 52.5 + shift + rnd.NextDouble() - .5; w[i * 3 + 1] = 0; w[i * 3 + 2] = y[i] - 34 + rnd.NextDouble() - .5; } Assert.True(one.Solve(x, y, w, 22)); return one; }
            for (int i = 0; i < 100; i++) pitch.Take(Look(), false); Assert.True(pitch.Settled); pitch.Place(105, 68, 0, out double a, out _, out double b); Assert.InRange(a, 52.4, 52.6); Assert.InRange(b, 33.9, 34.1);
            pitch.Take(Look(2), true); pitch.Place(105, 68, 0, out double c, out _, out _); Assert.Equal(a, c); for (int i = 0; i < 30; i++) pitch.Take(Look(40), true); pitch.Place(52.5, 34, 0, out c, out _, out _); Assert.InRange(c, 39, 41);
        }

        [Fact] public void The_way_of_a_goal_says_its_line_where_the_others_do()
        {
            var (look, eye) = Field(true, 84); var grip = new CastGrip(); grip.Read("path 0 330 1"); CastGrip.Area Line(int at) { var one = CastTrial.Make(at, look, true); one.Turf = new CastTurf(); var k = new CastInk(); k.Begin(1456, 818); one.Frame(k, new CastTone(), eye, 2); var b = k.Body; grip.Shift(one, b, 1456, 818); b.X += one.Dx; b.Y += one.Dy; return b; }
            var way = Line(5); var pull = Line(9); Assert.Equal(pull.X, way.X, 1); Assert.Equal(pull.Y, way.Y, 1); grip.Keep = new CastGrip.Area { X = 14, Y = 500, W = 300, H = 120 }; Assert.False(Line(5).Meets(grip.Keep));
        }

        private static int[] Sides(int[] us, int[] them, bool same, bool list, out CastKits kits)
        {
            kits = new CastKits(); long a = 0x6cabdd000000ffL, b = same ? a : 0x0a1f44000000ffL; bool Ours(int no) => us.Contains(no); bool Theirs(int no) => list && them.Contains(no);
            var men = us.Select(no => (No: no, Kit: a)).Concat(them.Select(no => (No: no, Kit: b))).ToArray();
            for (int i = 0; i < 4; i++) { foreach (var m in men) kits.See(m.Kit, Ours(m.No), Theirs(m.No)); kits.Settle(); }
            var k = kits; return men.Select(m => k.Side(m.Kit, Ours(m.No), Theirs(m.No))).ToArray();
        }

        [Fact] public void The_two_shirts_are_told_apart_together()
        {
            int[] city = { 3, 24, 5, 82, 16, 8, 47, 10, 11, 9 }, paris = { 2, 5, 51, 25, 17, 87, 8, 10, 9, 7 }, right = Enumerable.Repeat(1, 10).Concat(Enumerable.Repeat(2, 10)).ToArray();
            Assert.Equal(right, Sides(city, paris, false, true, out _));
            Assert.Equal(right, Sides(city, paris, false, false, out _));   // their men are not told: 5, 8, 9 and 10 of theirs look like ours
            var one = Sides(city, paris, true, true, out var kits); Assert.True(kits.Same); Assert.Equal(1, one[0]); Assert.Equal(2, one[10]); Assert.Equal(0, one[2]);   // one shirt: by the number, and who has the same number as another stays open
            Assert.All(Sides(city, city, false, true, out kits), s => Assert.Equal(0, s)); Assert.False(kits.Known);
        }

        [Fact] public void A_friendly_with_the_same_numbers_goes_by_names_and_then_by_colours()
        {
            const long city = 0x80a0e0f8f8f8L, paris = 0x002f80f8f8f8L; int Side(int us, int them, int looks) { var k = new CastKits(); for (int i = 0; i < looks; i++) { for (int m = 0; m < 10; m++) { k.See(city, true, true); k.See(paris, true, true); } k.Settle(us, them); } return k.Side(city, true, true) * 10 + k.Side(paris, true, true); }
            Assert.Equal(12, Side(0x6cabdd, 0x004170, 30)); Assert.Equal(21, Side(0x004170, 0x6cabdd, 30)); Assert.Equal(12, Side(0x6cabdd, -1, 30)); Assert.Equal(0, Side(-1, -1, 30)); Assert.Equal(0, Side(0x6cabdd, 0x004170, 10)); Assert.Equal(0, Side(0x6cabdd, 0x6cabdd, 30));
            Assert.True(CastKits.Named("HAALAND", "Erling Haaland")); Assert.True(CastKits.Named("DOKU", "Jérémy Doku")); Assert.True(CastKits.Named("N. O'REILLY", "Nico O’Reilly")); Assert.True(CastKits.Named("DEMBÉLÉ", "Ousmane Dembele")); Assert.False(CastKits.Named("DIAS", "Bradley Barcola")); Assert.False(CastKits.Named("", "Foden"));
            Assert.Equal(0x6cabdd, CastKits.Rgb("#6cabdd")); Assert.Equal(-1, CastKits.Rgb(null));
        }

        [Fact] public void Figures_stay_on_the_pitch_and_the_test_says_so()
        {
            var (look, eye) = Field(true, 92);
            for (int at = 0; at < CastTrial.Count; at++)
            {
                if (CastTrial.Make(at, look, true) is not { } one) continue; Assert.True(one.Trial); if (at == 0) continue; var g = new CastTurf(); if (!CastLay.Fits(one, g, eye, out _)) continue; g.Fresh(); one.Turf = g; var k = new CastInk(); k.Begin(1456, 818); one.Frame(k, new CastTone(), eye, 2.4f);
                Assert.Contains(k.Words, w => w.Text == "시험");
                foreach (var p in g.Pieces) if (p.Form == CastTurf.Form.Glyph) for (int i = 0; i < p.Count; i++) { Assert.InRange(g.Points[p.From + i * 2], 0, 105); Assert.InRange(g.Points[p.From + i * 2 + 1], 0, 68); }
            }
        }

        [Fact] public void No_figure_lies_under_the_fan_chat()
        {
            var (look, eye) = Field(true, 84); var chat = new CastGrip.Area { X = 1130, Y = 325, W = 326, H = 340 };
            foreach (int at in new[] { 1, 2, 3, 4, 6, 8, 9, 10, 13, 16 })
            {
                var one = CastTrial.Make(at, look, true); var g = new CastTurf(); g.Shut.Add(chat); if (!CastLay.Fits(one, g, eye, out _)) continue; g.Fresh(); one.Turf = g; var k = new CastInk(); k.Begin(1456, 818); one.Frame(k, new CastTone(), eye, 2.4f);
                foreach (var p in g.Pieces) if (p.Form == CastTurf.Form.Glyph) for (int i = 0; i < p.Count; i++) { eye.Spot(g.Points[p.From + i * 2], g.Points[p.From + i * 2 + 1], 0, out float u, out float v); Assert.False(chat.Has(u, v), one.Kind); }
            }
            var under = CastTrial.Make(10, look, true); var all = new CastTurf(); all.Shut.Add(new CastGrip.Area { X = 0, Y = 0, W = 1456, H = 818 }); Assert.False(CastLay.Fits(under, all, eye, out _));
        }

        [Fact] public void Every_sign_of_a_figure_is_known() { foreach (char c in "0123456789m%.초번명대") Assert.True(CastTurf.Long(c.ToString()) > 100, c.ToString()); }
    }
}
