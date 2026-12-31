using System;
using System.Collections.Generic;
using System.Linq;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // cast-scenes-v1: the rules of the scene graphics, both ways round, and their cards with the longest words.
    public class CastPlayScenesTests
    {
        private sealed class Play
        {
            internal readonly CastMath.Ring Ring = new(); internal long Ms; internal bool Turned;
            internal void At(double bx, double by, params (int No, int Side, double X, double Y)[] men)
            {
                if (Ms == 0) Ms = 1000; var l = Ring.Next(); l.Ms = Ms; l.Slice = (int)(Ms / 250); Ms += 250; l.Men = 0; l.BallX = Turned ? 105 - bx : bx; l.BallY = Turned ? 68 - by : by;
                foreach (var m in men) { l.No[l.Men] = m.No; l.Side[l.Men] = m.Side; l.X[l.Men] = Turned ? 105 - m.X : m.X; l.Y[l.Men] = Turned ? 68 - m.Y : m.Y; l.Men++; }
                Ring.Take();
            }
        }

        [Theory] [InlineData(false)] [InlineData(true)]
        public void A_free_kick_is_a_still_ball_with_a_wall(bool turned)
        {
            Play Set(double x, double y, double wall, bool still = true) { var p = new Play { Turned = turned }; for (int i = 0; i < 7; i++) p.At(x + (still ? 0 : i * .4), y, (10, 1, x - 2, y), (4, 2, x + wall, y + .5), (5, 2, x + wall, y + 1.5), (6, 2, x + wall, y - .5), (1, 2, 103, 34)); return p; }
            var k = CastPlay.Placed(Set(78, 30, 9.5).Ring, !turned); Assert.NotNull(k); Assert.Equal(3, k.Wall); Assert.Equal(27.3, k.Metres, 1); Assert.Equal(turned ? 0 : 105, k.GoalX);
            Assert.Null(CastPlay.Placed(Set(78, 30, 9.5, false).Ring, !turned)); Assert.Null(CastPlay.Placed(Set(78, 30, 5).Ring, !turned)); Assert.Null(CastPlay.Placed(Set(94, 34, 9.5).Ring, !turned)); Assert.Null(CastPlay.Placed(Set(40, 30, 9.5).Ring, !turned)); Assert.Null(CastPlay.Placed(new CastMath.Ring(), true));
        }

        private static Play Shoot(bool turned, double endY = 33, bool goal = false, int side = 1)
        {
            var p = new Play { Turned = turned }; int foe = 3 - side; (int, int, double, double)[] Men(double x) => new[] { (9, side, x, 40), (4, foe, 92d, 38d), (5, foe, 95d, 36.5), (6, foe, 80d, 20d), (1, foe, 103d, 34d) };
            for (int i = 0; i < 16; i++) { double x = 62 + 1.5 * i; p.At(x, 40, Men(x)); }
            for (int i = 1; i <= 4; i++) { double q = i / 4d; p.At(84.5 + (goal ? 20 : 18.5) * q, 40 + (endY - 40) * q * (goal ? 1 : .9), Men(84.5)); }
            for (int i = 0; i < 6; i++) p.At(goal ? 104.5 : 101 - i * .2, endY, Men(84.5)); return p;
        }

        [Theory] [InlineData(false, 1)] [InlineData(true, 1)] [InlineData(false, 2)] [InlineData(true, 2)]
        public void A_shot_and_what_stood_around_it(bool turned, int side)
        {
            var p = Shoot(turned, side: side); var s = CastPlay.Struck(p.Ring, side == 1 ? !turned : turned, p.Ms, side); Assert.NotNull(s); Assert.Equal(9, s.No); Assert.False(s.Goal); Assert.True(s.In); Assert.Equal(2, s.Block); Assert.InRange(s.EndY, 31.5, 34); Assert.InRange(s.Room, 7, 9); Assert.Equal(34, s.KeeperY, 1);
            Assert.Null(CastPlay.Struck(p.Ring, side == 1 ? !turned : turned, p.Ms, 3 - side)); Assert.Null(CastPlay.Struck(p.Ring, side == 1 ? !turned : turned, p.Ms + 9000, side));
            Assert.False(CastPlay.Struck(Shoot(turned, 24, side: side).Ring, side == 1 ? !turned : turned, p.Ms, side).In); Assert.True(CastPlay.Struck(Shoot(turned, 33, true, side).Ring, side == 1 ? !turned : turned, p.Ms, side).Goal);
        }

        [Fact]
        public void The_shot_once_more_and_the_run_before_it()
        {
            var p = Shoot(true); var s = CastPlay.Struck(p.Ring, false, p.Ms); var r = CastPlay.Copy(p.Ring, false, s); Assert.InRange(r.Frames.Count, 15, 26); Assert.Equal(0, r.Frames[0].T); Assert.True(r.Frames[^1].BallX > 98); Assert.True(r.Frames.Zip(r.Frames.Skip(1)).All(f => f.Second.T > f.First.T));
            var g = CastPlay.Ghosts(p.Ring, false, s); Assert.Equal(5, g.Way.Count); Assert.Equal(22.5, g.Metres, 1); Assert.True(g.Way[4].X > g.Way[0].X);
        }

        [Theory] [InlineData(1.9, true)] [InlineData(1.1, false)] [InlineData(3.2, false)]
        public void A_sprint_takes_its_time_from_the_clock_of_the_match(double step, bool told)
        {
            var p = new Play(); double x = 30; for (int i = 0; i < 3; i++) p.At(x + 3, 30, (7, 1, x, 30)); for (int i = 0; i < 18; i++) { x += step; p.At(Math.Min(x + 3, 104), 30, (7, 1, Math.Min(x, 104), 30)); } for (int i = 0; i < 5; i++) p.At(x + 1, 30, (7, 1, x + .3 * i, 30));
            var run = CastPlay.Sprint(p.Ring, true); Assert.Equal(told, run != null); if (!told) return; Assert.InRange(run.Metres, 30, 36); Assert.InRange(run.Speed, 24, 30); Assert.Null(CastPlay.Sprint(p.Ring, true, 7));
            for (int i = 0; p.Ring.Back(i) is { } l; i++) l.Slice = -1; Assert.Null(CastPlay.Sprint(p.Ring, true));
        }

        [Theory] [InlineData(false)] [InlineData(true)]
        public void Two_men_left_behind_with_the_ball(bool turned)
        {
            var p = new Play { Turned = turned }; (int, int, double, double)[] Men(double x, bool all) => all ? new[] { (7, 1, x, 40), (4, 2, 60d, 43d), (5, 2, 68d, 37d), (1, 2, 103d, 34d) } : new[] { (7, 1, x, 40), (4, 2, 60d, 43d), (1, 2, 103d, 34d) };
            void Run(Play q, bool all) { for (int i = 0; i < 16; i++) q.At(54 + 1.2 * i, 40, Men(54 + 1.2 * i, all)); q.At(80, 30, Men(72, all)); }
            Run(p, true); var s = CastPlay.Past(p.Ring, !turned); Assert.NotNull(s); Assert.Equal(new[] { 4, 5 }, s.Who); Assert.Equal(7, s.No); Assert.True(s.Way[^1].X > 71);
            var one = new Play { Turned = turned }; Run(one, false); Assert.Null(CastPlay.Past(one.Ring, !turned));
        }

        [Theory] [InlineData(6, true)] [InlineData(2, false)] [InlineData(30, false)]
        public void Won_back_at_once(int theirs, bool told)
        {
            var p = new Play(); (int, int, double, double) a = (8, 1, 80, 30), b = (9, 1, 84, 33), foe = (4, 2, 82, 34);
            for (int i = 0; i < 4; i++) p.At(80, 30, a, b, foe); for (int i = 0; i < theirs; i++) p.At(82, 34, a, (9, 1, 86, 33), foe); for (int i = 0; i < 3; i++) p.At(84, 32, a, (9, 1, 84, 32), foe);
            var r = CastPlay.Regain(p.Ring, true); Assert.Equal(told, r != null); if (told) { Assert.InRange(r.Seconds, 1, 2.5); Assert.Equal(2, r.Men); Assert.Equal((80d, 30d, 84d, 32d), (r.X0, r.Y0, r.X, r.Y)); }
        }

        [Fact]
        public void Our_keeper_outside_his_area()
        {
            var p = new Play(); for (int i = 0; i < 5; i++) p.At(40 - 2 * i, 34, (9, 2, 40 - 2 * i, 34.5), (1, 1, 8 + 3 * i, 34)); for (int i = 0; i < 3; i++) p.At(22, 34, (9, 2, 27, 34), (1, 1, 22, 34));
            var o = CastPlay.Sweeper(p.Ring, true, 1); Assert.NotNull(o); Assert.Equal(22, o.Metres, 1); Assert.Null(CastPlay.Sweeper(p.Ring, true, 0)); Assert.Null(CastPlay.Sweeper(p.Ring, true, 5));
        }

        [Fact]
        public void What_runs_along_counts_and_ends()
        {
            var p = new Play(); var spell = new CastPlay.Spell();
            for (int i = 0; i < 30; i++) { int no = 5 + i / 3 % 3; p.At(70, 20 + no, (5, 1, 70, 25), (6, 1, 70, 26 + 3), (7, 1, 70, 27 + 7), (4, 2, 90, 30)); var l = p.Ring.Back(0); l.BallY = no == 5 ? 25 : no == 6 ? 29 : 34; spell.Take(p.Ring, true); }
            Assert.False(spell.Lost); Assert.Equal(9, spell.Passes); Assert.InRange(spell.Seconds, 7, 7.5); for (int i = 0; i < 2; i++) { p.At(90, 30, (5, 1, 70, 25), (4, 2, 90, 30)); spell.Take(p.Ring, true); } Assert.True(spell.Lost); Assert.Equal(9, spell.Passes);
            var q = new Play(); var chase = new CastPlay.Chase(); for (int i = 0; i < 12; i++) { q.At(50 + 2 * i, 30, (7, 1, 50 + 2 * i, 30), (4, 2, 47 + 1.8 * i, 31)); chase.Take(q.Ring, true); } Assert.False(chase.Over); Assert.Equal((7, 4, 1), (chase.No, chase.Foe, chase.Turn)); Assert.InRange(chase.Gap, 5, 5.6);
            q.At(80, 30, (7, 1, 72, 30), (4, 2, 80, 30)); chase.Take(q.Ring, true); Assert.True(chase.Over);
            var one = new Play(); for (int i = 0; i < 2; i++) one.At(80 + i, 34, (9, 1, 80 + i, 34), (4, 2, 76, 30), (1, 2, 101, 34)); Assert.Equal(9, CastPlay.Alone(one.Ring, true)); one.At(82, 34, (9, 1, 82, 34), (4, 2, 86, 30), (1, 2, 101, 34)); Assert.Equal(0, CastPlay.Alone(one.Ring, true));
        }

        [Fact]
        public void The_duel_of_the_day_gets_its_points()
        {
            var p = new Play(); var d = new CastPlay.DuelWatch { Us = 7, Them = 3 }; int told = 0; void See() { if (d.Take(p.Ring, true)) told++; }
            for (int i = 0; i < 8; i++) { p.At(60 + i, 30, (7, 1, 60 + i, 30), (3, 2, 63, 31)); See(); } Assert.Equal((1, 0, 1), (d.Ours, d.Theirs, told));   // past him with the ball
            for (int i = 0; i < 20; i++) { p.At(90, 60, (7, 1, 60, 30), (3, 2, 63, 31)); See(); } p.At(60, 30, (7, 1, 60, 30), (3, 2, 63, 31)); See(); p.At(62.8, 31, (7, 1, 60, 30), (3, 2, 63, 31)); See(); Assert.Equal((1, 1, 2), (d.Ours, d.Theirs, told));   // taken off him
        }

        [Fact]
        public void The_mark_of_a_goal() { Assert.InRange(CastPlay.Hard(6, 0, .8), 40, 45); Assert.InRange(CastPlay.Hard(28, 4, .03), 85, 99); Assert.True(CastPlay.Hard(20, 2, .05) > CastPlay.Hard(20, 2, .3)); Assert.Equal(99, CastPlay.Hard(60, 9, 0)); }

        [Fact]
        public void The_new_ones_are_on_for_whoever_saved_a_list_before()
        {
            Assert.All(CastStore.Later.Split(','), k => { Assert.Contains(k, CastStore.Kinds.Split(',')); Assert.Contains(k, CastStore.First.Split(',')); Assert.True(k.Length <= 8); });
            Assert.Equal("path," + CastStore.Later + ",v2,v3,v4", CastStore.Full("path")); Assert.Equal("none", CastStore.Full("none")); Assert.Equal("path,v2,v3,v4", CastStore.Full("path,v2")); Assert.Equal(CastStore.First + ",v2,v3,v4", CastStore.Full(""));
        }

        [Fact]
        public void What_the_secretary_said_waits_for_its_scene()
        {
            CastStore.Receive("{\"want\":{\"k\":\"more\",\"v\":\"L\",\"m\":\"A|B|1\"}}"); CastStore.Receive("{\"want\":{\"k\":\"foe\",\"v\":\"9\",\"m\":\"A|B|1\"}}"); CastStore.Receive("{\"want\":{\"k\":\"mark\",\"v\":\"시즌 10호\",\"n\":\"Rui Araki\",\"m\":\"A|B|1\"}}");
            Assert.Equal("L", CastStore.WantSide); Assert.Equal(9, CastStore.WantFoe); Assert.Equal("", CastStore.TakeMark("Someone")); Assert.Equal("시즌 10호", CastStore.TakeMark("Rui Araki")); Assert.Equal("", CastStore.TakeMark("Rui Araki")); CastStore.Keep("A|B"); Assert.Equal(9, CastStore.WantFoe); CastStore.Keep("C|D"); Assert.Equal((0, ""), (CastStore.WantFoe, CastStore.WantSide));
        }

        private sealed class Flat : ICastEye { public bool Ready => true; public bool Spot(double x, double y, double high, out float sx, out float sy) { sx = (float)x * 12; sy = (float)(y * 8 - high * 5); return true; } public bool Man(int side, int no, out double x, out double y) { x = y = 0; return false; } }

        // The words of every card stay inside it, whole and large enough, also with the longest name, the gold ribbon and nothing known but the least.
        [Fact]
        public void Every_card_holds_its_words()
        {
            const string Long = "Yalcouyé-Kristian"; CastPlay.Dot D(double x, double y, bool hot = false) => new() { X = x, Y = y, Hot = hot };
            CastPlay.Shot Shot(double x, double y, double end) { var s = new CastPlay.Shot { X = x, Y = y, Metres = 40, Room = 14.7, EndY = end, KeeperY = 38, In = true, Block = 8 }; for (int i = 0; i < 8; i++) s.Foes.Add(D(x + 1 + i, i * 9, true)); s.Foes.Add(D(103, 34)); return s; }
            var run = new CastPlay.Run { Metres = 84, Seconds = 11.6 }; run.Way.AddRange(new[] { D(4, 1), D(20, 10), D(50, 40), D(80, 60), D(103, 67) });
            var solo = new CastPlay.Solo(); solo.Way.AddRange(new[] { D(20, 2), D(60, 40), D(103, 66) }); for (int i = 0; i < 6; i++) { solo.Who.Add(i); solo.Beaten.Add(D(30 + 12 * i, 2 + 12 * i, true)); }
            var back = new CastPlay.Back { Seconds = 5, X = 103, Y = 1, Metres = 34, Men = 6 }; for (int i = 0; i < 6; i++) back.Ours.Add(D(98 + i, i * 2, true)); back.Foes.Add(D(104, 0));
            var sweep = new CastPlay.Out { X = 49, Y = 2, Metres = 58 }; sweep.Foes.Add(D(50, 1)); var ghost = new CastGhost { S = run, Name = Long, Face = "a", Best = "50경기 연속 득점", When = "90′" }; ghost.Foes.Add(D(90, 40));
            var reel = new CastPlay.Reel { Metres = 40, No = 1 }; for (int f = 0; f < 30; f++) reel.Frames.Add(new CastPlay.Frame { T = f * .25, BallX = 40 + 2 * f, BallY = f * 2, No = new[] { 1, 1 }, Side = new[] { 1, 2 }, X = new[] { 40d + 2 * f, 104 }, Y = new[] { 2d * f, 34 } });
            var all = new List<CastScene> { new CastWall { S = Shot(66, 2, 31), Name = Long, Face = "a", When = "45+12′" }, new CastWall { S = Shot(88, 64, 37), Theirs = true, Name = "99번 " + Long, When = "90′" }, new CastOpen { S = Shot(66, 66, 34), Name = Long, When = "90′" }, new CastMouth { S = Shot(80, 34, 31), Name = Long, When = "90′" }, new CastMouth { S = Shot(80, 34, 37.6), Name = "", When = "90′" },
                new CastSprint { S = run, Name = Long, Face = "a", When = "45+12′", Best = "오늘 가장 긴 질주", Was = "전 100m" }, new CastDribble { S = solo, Name = Long, Turn = 4, When = "90′" }, new CastBack { S = back, When = "90′" }, new CastKeeper { S = sweep, Name = Long, When = "90′" }, ghost,
                new CastAgain(reel) { Name = Long, Title = "전반 최고 기회", When = "45′" }, new CastHard { Mark = 99, Block = 8, Metres = 40, Chance = .01, Name = Long, Best = "시즌 10호" }, new CastHard { Mark = 70, Metres = 6, Name = "Li" }, new CastScore { Ours = Long, Theirs = Long, A = 11, B = 10, FoeNo = 99, Us = true }, new CastScore { Ours = "Li", Theirs = "", A = 1, B = 1 },
                new CastCombo { Passes = 42 }, new CastSiege { Seconds = 128, Record = 60 }, new CastSiege { Seconds = 20 }, new CastChase { Name = Long, Foe = "99", Gap = 8.9, Turn = -1, No = 77 }, new CastOne { Name = Long, No = 99 }, new CastFree { S = new CastPlay.Kick { BallX = 78, BallY = 30, GoalX = 105, Metres = 37.8, Wall = 6 } }, new CastTail { From = Long, To = Long, FromFace = "a", ToFace = "b", Metres = 104, Best = "오늘 가장 긴 패스", Was = "전 100m", Way = { (10, 10), (50, 40) } }, new CastTail { From = Long, Shot = true, Metres = 41, Way = { (10, 10), (50, 40) } } };
            foreach (var scene in all)
                foreach (float t in new[] { 2.3f, scene.Length * .75f })
                {
                    string who = scene.Kind + " at " + t; var k = new CastInk(); k.Begin(1456, 818); scene.Frame(k, new CastTone(), new Flat(), t); var b = k.Body; Assert.True(b.W > 0, who); Assert.True(b.X >= 0 && b.Y >= 0 && b.X + b.W <= 1456 && b.Y + b.H <= 818, who);
                    foreach (var w in k.Words) { Assert.True(w.X >= b.X - .01f && w.X + w.W <= b.X + b.W + .5f && w.Y - w.Size / 2 >= b.Y && w.Y + w.Size / 2 <= b.Y + b.H, who + ": " + w.Text); Assert.True(CastInk.Em(w.Text) * w.Size <= w.W + .5f, who + " cut: " + w.Text); Assert.True(w.Size >= 11, who + " small: " + w.Text + " " + w.Size); }
                    foreach (var p in k.Pictures) Assert.True(p.X >= b.X && p.X + p.W <= b.X + b.W && p.Y >= b.Y && p.Y + p.H <= b.Y + b.H, who + " picture");
                    if (!scene.Grass) foreach (var s in k.Shapes) for (int i = 0; i < s.Count; i++) { float x = k.Points[s.From + 2 * i], y = k.Points[s.From + 2 * i + 1]; Assert.True(x >= b.X - 2 && x <= b.X + b.W + 2 && y >= b.Y - 2 && y <= b.Y + b.H + 2, who + " drawing at " + x + " " + y + " outside " + b.X + " " + b.Y + " " + b.W + " " + b.H); }
                    Assert.Contains(scene.Place, CastScene.Places); Assert.Contains(scene.Kind, CastStore.Kinds.Split(','));
                }
        }

        [Theory] [InlineData(14, 60, 372, 196)] [InlineData(14, 330, 372, 196)] [InlineData(0, 0, 0, 0)]
        public void The_ribbon_of_a_goal_never_covers_the_scorer(float x, float y, float w, float h)
        {
            foreach (CastGoal scene in new CastGoal[] { new CastHard { Mark = 90, Name = "Li", Best = "시즌 10호" }, new CastHard { Mark = 90, Name = "Li" } })
            {
                scene.Seat(x, y, w, h, 1456); var k = new CastInk(); k.Begin(1456, 818); scene.Frame(k, new CastTone(), new Flat(), 3); var b = k.Body;
                Assert.True(b.X >= 0 && b.Y >= 0 && b.X + b.W <= 1456 && b.Y + b.H <= 625); Assert.True(w == 0 || b.X >= x + w || b.Y >= y + h || b.Y + b.H <= y);
            }
        }

        [Fact]
        public void The_distance_on_the_grass_has_no_card() { var tail = new CastTail { Lawn = true, From = "Cedergren", To = "Yalcouyé", Metres = 35, Way = { (30, 40), (60, 20) } }; var k = new CastInk(); k.Begin(1456, 818); tail.Frame(k, new CastTone(), new Flat(), 1.5f); Assert.Empty(k.Words); Assert.Equal(0, k.Body.W); Assert.True(k.Shapes.Count > 20); }
    }
}
