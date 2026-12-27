using System;
using System.Collections.Generic;
using System.Linq;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // cast-tale-v1: the rules of 38, 39, 40, 41, 42 and 44, both ways round, and their cards with the longest words.
    public class CastTaleTests
    {
        private sealed class Play
        {
            internal readonly CastMath.Ring Ring = new(); internal long Ms = 1000; internal bool Turned;
            internal void At(double bx, double by, params (int No, int Side, double X, double Y)[] men)
            {
                var l = Ring.Next(); l.Ms = Ms; l.Slice = (int)(Ms / 250); Ms += 250; l.Men = 0; l.BallX = Turned ? 105 - bx : bx; l.BallY = Turned ? 68 - by : by;
                foreach (var m in men) { l.No[l.Men] = m.No; l.Side[l.Men] = m.Side; l.X[l.Men] = Turned ? 105 - m.X : m.X; l.Y[l.Men] = Turned ? 68 - m.Y : m.Y; l.Men++; }
                Ring.Take();
            }
        }

        // 10 passes to 9, who stands ahead of their second last man. ahead: metres in front of him at the pass, run: his speed.
        private static Play Through(bool turned, int side, double ahead, double run = 0, bool ruled = true, bool late = false)
        {
            var p = new Play { Turned = turned }; int foe = 3 - side; double t = 0;
            (int, int, double, double)[] Men() => new[] { (10, side, 60d, 30d), (9, side, 82 + ahead + run * (t - 1), 40d), (8, side, 55d, 50d), (1, foe, 102d, 34d), (2, foe, 82d, 20d), (3, foe, 80d, 30d), (4, foe, 79d, 44d), (5, foe, 70d, 36d), (6, foe, 68d, 20d), (7, foe, 66d, 50d), (11, foe, 60d, 40d) };
            for (int i = 0; i < 4; i++) { t = i * .25; p.At(60 - (3 - i) * .5, 30, Men()); }   // the last look with him is at .75 s, the pass at 1.0 less a little
            for (int i = 1; i <= 5; i++) { t = .75 + i * .25; double way = late ? i - .5 : i; p.At(60 + 4.6 * way, 30 + 2 * way, Men()); }
            for (int i = 0; i < 10; i++) { t = 2.25; p.At(i == 0 ? Men()[1].Item3 - 1 : 86, 41, ruled && i > 0 ? Men().Select(m => m.Item1 == 9 ? (9, side, 92d, 50d) : m).ToArray() : Men()); }
            return p;
        }

        [Theory] [InlineData(false, 1)] [InlineData(true, 1)] [InlineData(false, 2)] [InlineData(true, 2)]
        public void The_offside_line_is_the_second_last_man_at_the_pass(bool turned, int side)
        {
            bool right = side == 1 ? !turned : turned; var p = Through(turned, side, 2); var r = CastPlay.Offside(p.Ring, right, p.Ms, side); Assert.NotNull(r); Assert.Equal(9, r.No); Assert.Equal(82, r.Last, 1); Assert.Equal(2, r.Metres, 1); Assert.Equal(8, r.Foes.Count); Assert.Equal(2, r.Mates.Count);
            Assert.Null(CastPlay.Offside(Through(turned, side, .6).Ring, right, p.Ms, side)); Assert.Null(CastPlay.Offside(Through(turned, side, -2).Ring, right, p.Ms, side)); Assert.Null(CastPlay.Offside(p.Ring, right, p.Ms, 3 - side)); Assert.Null(CastPlay.Offside(p.Ring, right, p.Ms + 30000, side)); Assert.Null(CastPlay.Offside(new CastMath.Ring(), right, 1, side));
        }

        [Fact]
        public void The_place_at_the_pass_lies_between_two_looks()
        {
            // he runs 7 m/s: from one look to the next that is 1.75 m, so the look alone would be wrong by up to that
            var p = Through(false, 1, 4, 7); var r = CastPlay.Offside(p.Ring, true, p.Ms); Assert.NotNull(r); Assert.Equal(4 - 7 * .25, r.Metres, 1); Assert.Equal(4 - 7 * .125, CastPlay.Offside(Through(false, 1, 4, 7, late: true).Ring, true, p.Ms).Metres, 1);
        }

        [Fact]
        public void The_flag_is_up_only_after_FM_counted_one()
        {
            var f = new CastPlay.FlagWatch(); f.Count(1, 2, 1000); Assert.False(f.Up(1, 1000)); f.Count(1, 3, 2000); Assert.True(f.Up(1, 30000)); Assert.False(f.Up(1, 43000)); Assert.False(f.Up(2, 2000)); Assert.True(f.Take(1, 500)); Assert.False(f.Up(1, 2000)); f.Count(1, 4, 5000); Assert.False(f.Take(1, 500)); Assert.True(f.Up(1, 5000));
        }

        private static Play Shoot(bool turned, double endY, double stop = 107, bool bent = false)
        {
            var p = new Play { Turned = turned }; (int, int, double, double)[] men = { (9, 1, 84d, 40d), (4, 2, 92d, 30d), (1, 2, 103d, 34d) };
            for (int i = 0; i < 4; i++) p.At(84, 40, men); for (int i = 1; i <= 5; i++) { double q = i / 5d, x = 84 + 23 * q, y = 40 + (endY - 40) * (x - 84) / 21 + (bent && i is 2 or 3 ? 2.5 : 0); p.At(Math.Min(x, stop), y, men); } for (int i = 0; i < 8; i++) p.At(stop < 105 ? stop - 1 - i * .6 : 107 + i * .1, endY, men); return p;
        }

        [Theory] [InlineData(false)] [InlineData(true)]
        public void A_shot_just_beside_the_post(bool turned)
        {
            CastPlay.Wide See(Play p) => CastPlay.Missed(p.Ring, !turned, p.Ms); var r = See(Shoot(turned, 34 + 3.66 + 1)); Assert.NotNull(r); Assert.Equal(9, r.No); Assert.False(r.Left); Assert.Equal(1, r.Off, 1); Assert.True(See(Shoot(turned, 34 - 3.66 - 1.6)).Left);
            Assert.Null(See(Shoot(turned, 35))); Assert.Null(See(Shoot(turned, 41.5))); Assert.Null(See(Shoot(turned, 38.7, 102))); Assert.Null(See(Shoot(turned, 38.7, 107, true)));
        }

        [Theory] [InlineData(.3, "0.5m")] [InlineData(1.2, "1m")] [InlineData(1.3, "1.5m")] [InlineData(2.2, "2m")]
        public void Half_metres(double v, string s) => Assert.Equal(s, CastPlay.Rough(v));

        private static Play Come(bool turned, int foes, bool shot = false, bool still = false, bool keeper = false)
        {
            var p = new Play { Turned = turned }; (int, int, double, double)[] Men(double x) { var m = new List<(int, int, double, double)> { (4, 1, 14d, 34d), (1, 1, 3d, 34d), (8, 1, 60d, 30d), (7, 1, 62d, 40d) }; for (int i = 0; i < foes; i++) m.Add((9 + i, 2, x + (i == 0 ? 0 : -1), 34 + 9 * i)); return m.ToArray(); }
            if (still) for (int i = 0; i < 8; i++) p.At(40, 34, Men(40)); for (int i = 0; i < 12; i++) { double x = 40 - 2 * i; p.At(x, 34, Men(x)); }
            if (shot) { for (int i = 1; i <= 2; i++) p.At(18 - 7 * i, 34, Men(18)); p.At(3, 34, Men(18)); p.At(14, 34, Men(20)); }
            for (int i = 0; i < 3; i++) p.At(keeper ? 3 : 14, 34, Men(20)); return p;
        }

        [Theory] [InlineData(false)] [InlineData(true)]
        public void One_of_ours_stops_three(bool turned)
        {
            var r = CastPlay.Stopped(Come(turned, 3).Ring, !turned, 1); Assert.NotNull(r); Assert.Equal((4, 1, 3, false), (r.No, r.Us, r.Them, r.Back));
            Assert.Null(CastPlay.Stopped(Come(turned, 2).Ring, !turned, 1)); Assert.Null(CastPlay.Stopped(Come(turned, 3, true).Ring, !turned, 1)); Assert.Null(CastPlay.Stopped(Come(turned, 3, keeper: true).Ring, !turned, 1)); Assert.Null(CastPlay.Stopped(Come(turned, 3).Ring, !turned, 0));
        }

        private static Play Give(bool turned, int around, double room)
        {
            var p = new Play { Turned = turned }; var men = new List<(int, int, double, double)> { (10, 1, 72d, 30d), (7, 1, 88d, 50d), (2, 2, 88 + room, 50d) }; for (int i = 0; i < 4; i++) men.Add((3 + i, 2, i < around ? 72 + 4 * Math.Cos(i * 2) : 90, i < around ? 30 + 4 * Math.Sin(i * 2) : 10 + i)); var all = men.ToArray();
            for (int i = 0; i < 4; i++) p.At(72, 30, all); for (int i = 1; i < 5; i++) p.At(72 + 3.2 * i, 30 + 4 * i, all); for (int i = 0; i < 3; i++) p.At(88, 50, all); return p;
        }

        [Theory] [InlineData(false)] [InlineData(true)]
        public void Three_around_him_and_the_other_is_free(bool turned)
        {
            var r = CastPlay.Drew(Give(turned, 3, 6).Ring, !turned); Assert.NotNull(r); Assert.Equal((10, 7, 3), (r.From, r.To, r.Men)); Assert.Equal(6, r.Room, 1); Assert.Equal(3, r.Foes.Count(f => f.Hot)); Assert.Null(CastPlay.Drew(Give(turned, 2, 6).Ring, !turned)); Assert.Null(CastPlay.Drew(Give(turned, 3, 3).Ring, !turned));
        }

        [Theory] [InlineData(false)] [InlineData(true)]
        public void Crosses_are_kept_with_who_was_first(bool turned)
        {
            var p = new Play { Turned = turned }; var w = new CastPlay.CrossWatch(); void See(double x, double y, params (int, int, double, double)[] men) { p.At(x, y, men); w.Take(p.Ring, !turned); }
            void Cross(double toY, double ours, double theirs, double fromY = 6, bool still = false)
            {
                (int, int, double, double)[] men = { (7, 1, 92d, fromY), (9, 1, 97d, toY + ours), (4, 2, 97d, toY - theirs) }; if (still) for (int i = 0; i < 8; i++) See(92, fromY, men); else for (int i = 0; i < 6; i++) See(86 + 1.2 * i, fromY, (7, 1, 86 + 1.2 * i, fromY), men[1], men[2]);
                for (int i = 1; i <= 5; i++) See(92 + i, fromY + (toY - fromY) * i / 5d, men); See(94, toY + 6, men); See(90, toY + 9, men); p.Ms += 3000;
            }
            Cross(44, .5, 3); Cross(43, 3, .5); Cross(33, .5, 5); Assert.Equal(3, w.All.Count); Assert.Equal(new[] { true, false, true }, w.All.Select(a => a.Ours)); Assert.Equal(44, w.All[0].Y, 1); Assert.Equal(2, w.Most(out int n)); Assert.Equal(2, n);
            Cross(44, .5, 3, still: true); Assert.Equal(3, w.All.Count); Cross(44, .5, 3, fromY: 30); Assert.Equal(3, w.All.Count); w.Clear(); Assert.Empty(w.All);
        }

        private sealed class Flat : ICastEye { public bool Ready => true; public bool Spot(double x, double y, double high, out float sx, out float sy) { sx = sy = 0; return false; } public bool Man(int side, int no, out double x, out double y) { x = y = 0; return false; } }
        private static CastPlay.Dot D(double x, double y, bool hot = false) => new() { X = x, Y = y, Hot = hot };
        internal static List<CastScene> Cards(string a, string b, string face)
        {
            CastPlay.Line L(double last, double by, double x) { var l = new CastPlay.Line { No = 9, Last = last, X = last + by, Metres = by, Y = x, BallX = 40, BallY = 50 }; l.Foes.AddRange(new[] { D(last, 24, true), D(last - 5, 52), D(last - 8, 10), D(102, 35) }); l.Mates.AddRange(new[] { D(66, 60), D(70, 14) }); return l; }
            CastPlay.Tries T(string how) { var t = new CastPlay.Tries { No = 9 }; int i = 0; foreach (char r in how) { t.All.Add(new CastPlay.Try { X = 66 + 9 * (i % 4), Y = 20 + 11 * (i % 4), EndX = r == 'b' ? 92 : 105, EndY = r == 'm' ? 24 : r == 'b' ? 40 : 36, Result = r, Min = 12 + 19 * i }); i++; } return t; }
            var pull = new CastPlay.Pull { X0 = 72, Y0 = 34, X1 = 90, Y1 = 52, Room = 6.5, Men = 3 }; pull.Foes.AddRange(new[] { D(67, 28, true), D(77, 29, true), D(71, 40, true), D(94, 20) });
            var edge = new CastPlay.Pull { X0 = 103, Y0 = 1, X1 = 103, Y1 = 67, Room = 30, Men = 6 }; edge.Foes.AddRange(new[] { D(104, 0, true), D(100, 3, true) });
            CastCross X(params (double, double, bool)[] at) { var w = new CastPlay.CrossWatch(); foreach (var (x, y, us) in at) w.All.Add(new CastPlay.Landing { X = x, Y = y, Ours = us }); int third = w.Most(out int n); return new CastCross { S = w.All, Third = third, Most = n }; }
            return new List<CastScene> {
                new CastOffside { S = L(84, 1.6, 33), Name = a, Face = face, When = "52′" }, new CastOffside { S = L(84, 2.4, 33), Theirs = true, Name = "99번 " + b, When = "45+12′" }, new CastOffside { S = L(60, 11.6, 1), Name = b, When = "90′" }, new CastOffside { S = L(102, 1.2, 67), Name = b, When = "90′" },
                new CastBat { S = T("bmsg"), Turn = 4, Goal = true, Name = a, Face = face }, new CastBat { S = T("mpb"), Turn = 3, Name = b, Face = face }, new CastBat { S = T("bmsgbmsgbmsm"), Turn = 0, Name = b },
                new CastWide { S = new CastPlay.Wide { Off = 1.1 }, Name = a, When = "83′" }, new CastWide { S = new CastPlay.Wide { Off = 2.2, Left = true }, Name = b, When = "45+12′" }, new CastWide { S = new CastPlay.Wide { Off = .3 }, Name = a, When = "83′" },
                new CastHeld { S = new CastPlay.Held { Us = 1, Them = 3 }, Name = "4번 " + a }, new CastHeld { S = new CastPlay.Held { Us = 3, Them = 6 }, Name = "44번 " + b }, new CastHeld { S = new CastPlay.Held { Us = 2, Them = 4, Back = true }, Name = "4번 Li" },
                new CastPull { S = pull, Name = a, To = "Woolley", Face = face, When = "58′" }, new CastPull { S = edge, Name = b, To = b, When = "45+12′" },
                X((96, 44, false), (99, 46, true), (101, 43, true), (97.5, 50, false), (102.5, 47, false), (98, 26, false), (91, 31, true)), X((96, 20, true), (97, 34, true), (95, 45, false), (90, 21, true), (100, 33, false), (103, 50, false)) };
        }

        [Fact]
        public void Every_card_holds_its_words()
        {
            foreach (var scene in Cards("Yalcouyé", "Yalcouyé-Kristian", "a"))
                foreach (float t in new[] { .05f, .6f, 1f, 2.4f, scene.Length * .75f })
                {
                    string who = scene.Kind + " at " + t; if (scene is CastBat { Goal: true } g) g.Seat(14, 60, 372, 196, 1456); var k = new CastInk(); k.Begin(1456, 818); scene.Frame(k, new CastTone(), new Flat(), t); var b = k.Body; Assert.True(b.W > 0 && b.X >= 0 && b.Y >= 0 && b.X + b.W <= 1456 && b.Y + b.H <= 625, who); float slide = t < .4f ? 41 : 0;
                    foreach (var w in k.Words) { Assert.True(w.X >= b.X - .01f - slide && w.X + w.W <= b.X + b.W + .5f && w.Y - w.Size / 2 >= b.Y && w.Y + w.Size / 2 <= b.Y + b.H, who + ": " + w.Text); Assert.True(CastInk.Em(w.Text) * w.Size <= w.W + .5f, who + " cut: " + w.Text); Assert.True(w.Size >= 11, who + " small: " + w.Text + " " + w.Size); }
                    foreach (var p in k.Pictures) Assert.True(p.X >= b.X - slide && p.X + p.W <= b.X + b.W && p.Y >= b.Y && p.Y + p.H <= b.Y + b.H, who + " picture");
                    foreach (var s in k.Shapes) for (int i = 0; i < s.Count; i++) { float x = k.Points[s.From + 2 * i], y = k.Points[s.From + 2 * i + 1]; Assert.True(x >= b.X - 2 - slide && x <= b.X + b.W + 2 && y >= b.Y - 2 && y <= b.Y + b.H + 2, who + " drawing at " + x + " " + y + " outside " + b.X + " " + b.Y + " " + b.W + " " + b.H); }
                    Assert.Contains(scene.Place, CastScene.Places); Assert.Contains(scene.Kind, CastStore.Later.Split(','));
                }
        }

        [Fact]
        public void Names_get_the_right_ending() { Assert.Equal("Ramazan이", CastPull.Josa("Ramazan", "이", "가")); Assert.Equal("Woolley가", CastPull.Josa("Woolley", "이", "가")); Assert.Equal("손흥민이", CastPull.Josa("손흥민", "이", "가")); Assert.Equal("7번이", CastPull.Josa("7번", "이", "가")); }

        // Looked at by a person: SHEET=<file> writes what the cards draw, and dev/checks/cases/cast_sheet.js makes the picture of it.
        [Fact]
        public void The_cards_for_a_look()
        {
            if (Environment.GetEnvironmentVariable("SHEET") is not { Length: > 0 } file) return;
            var all = new List<object>(); foreach (var s in Cards("Yalcouyé", "Yalcouyé-Kristian", "yal")) { if (s is CastBat { Goal: true } g) g.Seat(14, 60, 372, 196, 1456); var k = new CastInk(); k.Begin(1456, 818); s.Frame(k, new CastTone { Them = 0xd8323f }, new Flat(), 3.4f); all.Add(new { kind = s.Kind, body = new[] { k.Body.X, k.Body.Y, k.Body.W, k.Body.H }, pts = k.Points.ToArray(), shapes = k.Shapes.Select(x => new object[] { x.From, x.Count, x.Rgb, x.A, x.Wide, x.Closed }), pics = k.Pictures.Select(x => new object[] { x.Key, x.X, x.Y, x.W, x.H, x.Round, x.A }), words = k.Words.Select(x => new object[] { x.Text, x.X, x.Y, x.W, x.Size, x.Rgb, x.A, x.Align }) }); }
            System.IO.File.WriteAllText(file, System.Text.Json.JsonSerializer.Serialize(all));
        }

        [Fact]
        public void A_look_costs_next_to_nothing()
        {
            var p = Through(false, 1, 2); while (p.Ring.Count < CastMath.Ring.Keep) p.At(60, 30, (10, 1, 60, 30), (2, 2, 70, 30)); var w = new CastPlay.CrossWatch(); void All() { CastPlay.Offside(p.Ring, true, p.Ms); CastPlay.Offside(p.Ring, true, p.Ms, 2); CastPlay.Missed(p.Ring, true, p.Ms); CastPlay.Stopped(p.Ring, true, 1); CastPlay.Drew(p.Ring, true); w.Take(p.Ring, true); }
            for (int i = 0; i < 300; i++) All(); var c = System.Diagnostics.Stopwatch.StartNew(); for (int i = 0; i < 300; i++) All(); Assert.True(c.Elapsed.TotalMilliseconds / 300 < 1, (c.Elapsed.TotalMilliseconds / 300).ToString());
        }
    }
}
