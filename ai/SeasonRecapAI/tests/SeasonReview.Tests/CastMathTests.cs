using System;
using System.Collections.Generic;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    public class CastMathTests
    {
        private static double[] World(double[] x, double[] y, int n, Func<double, double, (double, double, double)> to)
        {
            var w = new double[n * 3];
            for (int i = 0; i < n; i++) (w[i * 3], w[i * 3 + 1], w[i * 3 + 2]) = to(x[i], y[i]);
            return w;
        }

        [Fact]
        public void The_fit_finds_a_turned_and_scaled_pitch_and_its_up()
        {
            var r = new Random(4); int n = 22; var x = new double[n]; var y = new double[n];
            for (int i = 0; i < n; i++) { x[i] = r.NextDouble() * 105; y[i] = r.NextDouble() * 68; }
            var fit = new CastMath.Fit();
            Assert.True(fit.Solve(x, y, World(x, y, n, (a, b) => (3 + (a - 50) * .5, 1, -(b - 34) * .5)), n));
            Assert.True(fit.Off < 1e-6);
            fit.Place(52, 34, 2, out double wx, out double wy, out double wz);
            Assert.True(fit.Back(wx, wy, wz, out double bx, out double by)); Assert.Equal(52, bx, 6); Assert.Equal(34, by, 6);   // and back, whatever the height
            Assert.Equal(4, wx, 6); Assert.Equal(2, wy, 6); Assert.Equal(0, wz, 6);   // half a unit a metre, upwards
        }

        [Fact]
        public void The_fit_says_no_when_the_places_do_not_belong_together()
        {
            var r = new Random(5); int n = 22; var x = new double[n]; var y = new double[n];
            for (int i = 0; i < n; i++) { x[i] = r.NextDouble() * 105; y[i] = r.NextDouble() * 68; }
            var fit = new CastMath.Fit();
            Assert.False(fit.Solve(x, y, World(x, y, n, (_, _) => (r.NextDouble() * 105, 0, r.NextDouble() * 68)), n));
            Assert.False(fit.Solve(x, y, World(x, y, n, (_, _) => (0, 0, 0)), n));
            Assert.False(fit.Solve(x, y, new double[66], 5));
        }

        private static void Put(CastMath.Ring ring, long ms, double bx, double by, params (int No, int Side, double X, double Y)[] men)
        {
            var l = ring.Next(); l.Ms = ms; l.BallX = bx; l.BallY = by; l.Men = men.Length;
            for (int i = 0; i < men.Length; i++) (l.No[i], l.Side[i], l.X[i], l.Y[i]) = men[i];
            ring.Take();
        }

        // ---- penalty-card-v1 / ball-chat-v1 ----
        private static CastMath.Ring OnTheSpot(bool high, bool crowded, bool keeper = true, int looks = 4)
        {
            var ring = new CastMath.Ring(); double X(double fromLine) => high ? 105 - fromLine : fromLine; int us = high ? 1 : 2, them = 3 - us;
            var men = new System.Collections.Generic.List<(int, int, double, double)> { (9, us, X(14), 33), (6, us, X(20), 30), (4, them, X(19), 38), (8, them, X(21), 34) };
            if (keeper) men.Add((1, them, X(.5), 34)); if (crowded) { men.Add((5, them, X(8), 30)); men.Add((7, us, X(9), 39)); }
            for (int i = 0; i < looks; i++) Put(ring, i * 250, X(11), 34.1, men.ToArray());
            return ring;
        }

        [Theory]
        [InlineData(true)] [InlineData(false)]
        public void A_penalty_is_seen_from_the_places_alone(bool high)
        {
            var pen = CastPlay.Spot(OnTheSpot(high, false)); Assert.NotNull(pen);
            Assert.Equal(high, pen.Ours); Assert.Equal(9, pen.Kicker); Assert.Equal(1, pen.Keeper); Assert.False(CastPlay.Kicked(OnTheSpot(high, false)));
            Assert.Null(CastPlay.Spot(OnTheSpot(high, true)));             // open play: the box is full
            Assert.Null(CastPlay.Spot(OnTheSpot(high, false, false)));     // no keeper on the line
            Assert.Null(CastPlay.Spot(OnTheSpot(high, false, true, 2)));   // the ball only passed over the spot
            var ring = OnTheSpot(high, false); Put(ring, 1000, high ? 100 : 5, 36); Assert.True(CastPlay.Kicked(ring)); Assert.Null(CastPlay.Spot(ring));
        }

        [Fact]
        public void The_chat_hears_an_attack_a_miss_and_nothing_of_a_goal()
        {
            long now = 1000000; string Kind() { string j = BallTalk.Ask(now); int at = j.IndexOf("\"k\":\""); return at < 0 ? "" : j.Substring(at + 5, j.IndexOf('"', at + 5) - at - 5); }
            var ring = new CastMath.Ring(); BallTalk.Clear(); Assert.False(BallTalk.Wanted(now)); BallTalk.Ask(now); Assert.True(BallTalk.Wanted(now)); Assert.False(BallTalk.Wanted(now + 5000));
            bool At(double x, double y, int side) { now += 250; Put(ring, now, x, y, (9, side, x - .5, y), (4, 3 - side, x + 6, y), (1, 2, 104, 34)); return BallTalk.Feed(ring, 1, now); }
            Assert.False(At(60, 30, 1)); Assert.False(At(80, 30, 1)); Assert.True(At(87, 32, 1)); Assert.Equal("nearU", Kind());
            Assert.False(At(88, 33, 1)); Assert.False(At(93, 34, 1)); Assert.False(At(100, 35, 1));                 // struck: wait and see
            for (int i = 0; i < 5; i++) Assert.False(At(103, 40, 2)); Assert.True(At(103, 40, 2)); Assert.Equal("offU", Kind());
            Assert.False(At(60, 34, 2)); Assert.False(At(18, 34, 2));                                               // too soon after the last word
            now += 20000; Assert.False(At(50, 34, 2)); Assert.False(At(40, 34, 2)); Assert.False(At(28, 34, 2)); Assert.True(At(17, 34, 2)); Assert.Equal("nearT", Kind());
            Assert.False(At(12, 34, 2)); Assert.False(At(5, 34.5, 2)); Assert.False(At(0.1, 35, 2)); for (int i = 0; i < 20; i++) Assert.False(At(0.1, 35, 2)); Assert.Equal("nearT", Kind());   // in the net
            Assert.False(BallTalk.Feed(ring, 0, now)); BallTalk.Clear();
        }

        [Fact]
        public void Between_two_clips_nothing_is_told()
        {
            long now = 500000; int slice = 0; var ring = new CastMath.Ring(); BallTalk.Clear(); BallTalk.Ask(now);
            for (int i = 0; i < 60; i++) { double x = i % 2 == 0 ? 92 : 70; ring.Next().Slice = slice += 45; Put(ring, now += 250, x, 34, (9, 1, x, 34.5), (1, 2, 104, 34)); Assert.False(BallTalk.Feed(ring, 1, now)); }
            Assert.False(CastMath.Fresh(ring, now - 1000)); Assert.True(CastMath.Fresh(ring, now));
            // a ball that is in the air already when a clip begins: nobody knows from where
            var late = new CastMath.Ring(); long ms = 0; for (int i = 0; i < 9; i++) Put(late, ms += 250, 20 + 5 * i, 30, (9, 1, 20, 30)); Put(late, ms += 250, 61, 30, (8, 1, 61, 30)); Put(late, ms += 250, 61.5, 30, (8, 1, 61, 30));
            Assert.False(CastMath.LongBall(late, out _, out _, out _));
        }

        [Fact]
        public void The_path_of_a_goal_goes_back_to_where_we_won_the_ball()
        {
            var ring = new CastMath.Ring();
            (int, int, double, double) a = (8, 1, 50, 20), b = (10, 1, 72, 40), c = (9, 1, 92, 33), d1 = (4, 2, 60, 30), d2 = (5, 2, 80, 34), gk = (1, 2, 104, 34);
            Put(ring, 0, 60, 30, a, b, c, d1, d2, gk); Put(ring, 250, 60, 30, a, b, c, d1, d2, gk);   // they had it
            Put(ring, 500, 50, 20, a, b, c, d1, d2, gk); Put(ring, 750, 51, 20, a, b, c, d1, d2, gk);
            Put(ring, 1000, 62, 30.5, a, b, c, (4, 2, 58, 25), d2, gk);                                 // on its way
            Put(ring, 1500, 72, 40, a, b, c, d1, d2, gk);
            Put(ring, 2500, 92, 33, a, b, c, d1, d2, gk);
            Put(ring, 3000, 104.5, 35, a, b, c, d1, d2, gk); Put(ring, 3250, 104.8, 35, a, b, c, d1, d2, gk);
            var path = CastMath.PathOf(ring);
            Assert.Equal(new[] { 8, 10, 9 }, path.Touches.ConvertAll(t => t.No));
            Assert.Equal(2, path.Passes); Assert.Equal(2.5, path.Seconds, 3); Assert.Equal(2, path.Beaten);
            Assert.InRange(path.Shot, 13, 13.1); Assert.Equal(105, path.GoalX);
        }

        [Fact]
        public void A_first_time_shot_between_two_looks_still_ends_with_the_scorer()
        {
            var ring = new CastMath.Ring();
            (int, int, double, double) a = (8, 1, 80, 12), b = (3, 1, 98, 14), s = (7, 1, 97, 40), gk = (1, 2, 104, 30);
            Put(ring, 0, 80, 12, a, b, s, gk); Put(ring, 1000, 98, 14, a, b, s, gk);        // the cross
            Put(ring, 1500, 97.5, 36.5, a, b, s, gk);                                       // 3.5 m from him, already on its way in
            Put(ring, 1750, 104.5, 35, a, b, s, gk);
            var path = CastMath.PathOf(ring);
            Assert.Equal(new[] { 8, 3 }, path.Touches.ConvertAll(t => t.No));
            Assert.True(CastMath.EndWith(ring, path, 7, 3));
            Assert.Equal(new[] { 8, 3, 7 }, path.Touches.ConvertAll(t => t.No)); Assert.InRange(path.Shot, 7, 9);
            Assert.False(CastMath.EndWith(ring, path, 7, 8));                               // FM names another helper: not told
            Assert.False(CastMath.EndWith(ring, CastMath.PathOf(ring), 11, 0));             // the scorer was never near the ball
        }

        [Theory]
        [InlineData(0, 0, 0, 0, 14, 424)]            // no scorer card
        [InlineData(20, 60, 330, 262, 20, 330)]      // folded out: right under it
        [InlineData(20, 60, 330, 380, 1070, 100)]    // no room under it: top right
        [InlineData(1100, 60, 330, 262, 14, 424)]    // the user keeps it at the right
        [InlineData(300, 380, 330, 240, 1070, 100)]  // pulled down to the bottom
        public void The_way_of_the_goal_never_lies_on_the_scorer_card(float x, float y, float w, float h, float left, float top)
        {
            var path = new CastPath(); path.Seat(x, y, w, h, 1456);
            Assert.Equal(left, path.X, 1); Assert.Equal(top, path.Y, 1);
            Assert.True(path.Y + CastPath.High <= 624.5);
        }

        [Fact]
        public void No_goal_or_a_goal_of_one_man_has_no_path()
        {
            var ring = new CastMath.Ring();
            Put(ring, 0, 50, 30, (8, 1, 50, 30)); Assert.Null(CastMath.PathOf(ring)); Assert.Equal(0, CastMath.NetOf(ring)); Assert.StartsWith("the ball was not seen in the net, 1 looks", CastMath.WhyNoPath(ring, null, 8, 0));
            Put(ring, 250, 104.5, 34, (8, 1, 95, 30)); Assert.Null(CastMath.PathOf(ring)); Assert.Equal(1, CastMath.NetOf(ring)); Assert.StartsWith("fewer than two of ours", CastMath.WhyNoPath(ring, null, 8, 0));
        }

        [Fact]
        public void The_ring_keeps_the_newest()
        {
            var ring = new CastMath.Ring();
            for (int i = 0; i < 100; i++) Put(ring, i, 50, 30);
            Assert.Equal(64, ring.Count); Assert.Equal(99, ring.Back(0).Ms); Assert.Equal(36, ring.Back(63).Ms); Assert.Null(ring.Back(64));
        }

        [Fact]
        public void The_shot_of_a_goal_is_known_when_it_was_the_only_one()
        {
            var s = new CastMath.ShotChance();
            s.Read("m", 4, .5, 0, 0); s.Read("m", 5, .58, 0, 10); s.Read("m", 5, .58, 1, 11);
            Assert.Equal(.08, s.Of(1).Value, 6);
            s.Read("m", 5, .58, 2, 40); Assert.Null(s.Of(2));                       // the goal came first …
            s.Read("m", 6, .98, 2, 43); Assert.Equal(.4, s.Of(2).Value, 6);         // … the shot a little later
            s.Read("m", 6, .98, 3, 80); s.Read("m", 6, .98, 3, 90); s.Read("m", 7, 1.1, 3, 91); Assert.Null(s.Of(3));   // an own goal, then another shot
            s.Read("m", 9, 1.5, 4, 120); Assert.Null(s.Of(4));                      // two shots at once
            s.Read("m", 5, .58, 1, 130); Assert.Null(s.Of(2)); Assert.NotNull(s.Of(1));
            s.Read("n", 0, 0, 0, 200); Assert.Null(s.Of(1));
        }

        [Theory]
        [InlineData(.08, 6)] [InlineData(.02, 8)] [InlineData(.34, 1)] [InlineData(.5, 1)] [InlineData(0, 1)] [InlineData(double.NaN, 1)]
        public void The_word_grows_with_an_unlikely_shot(double chance, int o) => Assert.Equal(o, CastMath.LongO(chance));

        [Fact]
        public void Lanes_and_formation()
        {
            Assert.Equal(-1, CastMath.LaneOf("DL")); Assert.Equal(1, CastMath.LaneOf("AMR")); Assert.Equal(0, CastMath.LaneOf("STC")); Assert.Null(CastMath.LaneOf("GK"));
            Assert.Equal(new[] { 33, 34, 33 }, CastMath.Shares(10, 10, 10)); Assert.Null(CastMath.Shares(3, 3, 3));
            Assert.Equal("4-2-3-1", CastMath.Formation(new[] { "GK", "DR", "DC", "DC", "DL", "DM", "DM", "AMR", "AMC", "AML", "STC" }));
            Assert.Equal("5-3-2", CastMath.Formation(new[] { "GK", "WBR", "DC", "DC", "DC", "WBL", "MC", "MC", "MC", "STC", "STC" }));
            Assert.Null(CastMath.Formation(new[] { "GK", "DR" }));
        }

        [Fact]
        public void The_line_up_takes_its_places_from_left_to_right()
        {
            var seats = CastMath.Seats(new[] { "GK", "DR", "DC", "DC", "DL", "DM", "DM", "AMR", "AMC", "AML", "STC" });
            Assert.Equal(34, seats[0].Side); Assert.True(seats[4].Side < seats[3].Side && seats[3].Side < seats[2].Side && seats[2].Side < seats[1].Side);   // FM lists a line from right to left
            Assert.True(seats[0].Deep < seats[2].Deep && seats[2].Deep < seats[5].Deep && seats[5].Deep < seats[8].Deep && seats[8].Deep < seats[10].Deep);
            Assert.All(seats, s => Assert.InRange(s.Side, 5, 63));
        }

        // jacob 12-29 "중미자리 둘이 바꿔서나온거같은데": the masks of that match (4-1-2-2-1). Tunkara 0x200400 played on the right, the card had him on the left.
        [Fact]
        public void The_two_men_of_a_central_pair_stand_on_the_side_FM_gives_them()
        {
            var places = new[] { ("GK", 0x1), ("DR", 0x4), ("DC", 0x200010), ("DC", 0x100010), ("DL", 0x8), ("DM", 0x80), ("MC", 0x200400), ("MC", 0x100400), ("AMR", 0x800), ("AML", 0x1000), ("ST", 0x4000) }.Select(p => CastMath.PairSide(p.Item1, p.Item2)).ToList();
            Assert.Equal("4-3-3", CastMath.Formation(places)); var s = CastMath.Seats(places);
            Assert.True(s[7].Side < 34 && 34 < s[6].Side); Assert.True(s[4].Side < s[3].Side && s[3].Side < 34 && 34 < s[2].Side && s[2].Side < s[1].Side); Assert.Equal(34, s[5].Side); Assert.Equal(34, s[10].Side);
            Assert.Equal("GK", CastMath.PairSide("GK", 0x1)); Assert.Equal("DL", CastMath.PairSide("DL", 0x100008)); Assert.Null(CastMath.PairSide(null, 0x100010)); Assert.Equal(0, CastMath.LaneOf("MC<")); Assert.Equal(0, CastMath.LaneOf("ST>"));
        }

        [Theory]
        [InlineData("DC")] [InlineData("DM")] [InlineData("MC")] [InlineData("AMC")] [InlineData("ST")]
        public void A_pair_a_three_and_a_man_beside_the_middle_in_every_line_whatever_the_list_says(string p)
        {
            foreach (var list in new[] { new[] { p + "<", p + ">" }, new[] { p + ">", p + "<" } }) { var s = CastMath.Seats(list); Assert.True(s[Array.IndexOf(list, p + "<")].Side < 34 && 34 < s[Array.IndexOf(list, p + ">")].Side); }
            foreach (var list in new[] { new[] { p, p + "<", p + ">" }, new[] { p + ">", p, p + "<" }, new[] { p + "<", p + ">", p } }) { var s = CastMath.Seats(list); Assert.Equal(34, s[Array.IndexOf(list, p)].Side, 6); Assert.True(s[Array.IndexOf(list, p + "<")].Side < 34 && 34 < s[Array.IndexOf(list, p + ">")].Side); }
            Assert.Equal(24.48, CastMath.Seats(new[] { p + "<" })[0].Side, 6); Assert.Equal(43.52, CastMath.Seats(new[] { p + ">" })[0].Side, 6); Assert.Equal(34, CastMath.Seats(new[] { p })[0].Side);
            var plain = CastMath.Seats(new[] { p, p }); Assert.True(plain[1].Side < plain[0].Side);
        }

        [Theory]
        [InlineData(8, 5.0, true)] [InlineData(4, 5.0, false)] [InlineData(8, 2.0, false)] [InlineData(3, 20.0, false)]   // far and fast; too short; rolling; a cut in the picture
        public void A_tail_only_behind_one_long_kick(int looks, double step, bool tail)
        {
            var ring = new CastMath.Ring(); double x = 20; long ms = 0;
            for (int i = 0; i < 4; i++) Put(ring, ms += 250, x, 30);
            for (int i = 0; i < looks; i++) Put(ring, ms += 250, x += step, 30);
            if (step > 3.4) Assert.False(CastMath.LongBall(ring, out _, out _, out _));   // still flying
            for (int i = 0; i < 2; i++) Put(ring, ms += 250, x, 30);
            Assert.Equal(tail, CastMath.LongBall(ring, out int from, out int to, out double metres));
            if (tail) { Assert.True(from > to); Assert.Equal(looks * step, metres, 1); }
        }

        [Fact]
        public void Numbers_in_one_heap_are_drawn_apart_and_inside()
        {
            float[] x = { 100, 104, 106, 104, 140, 200 }, y = { 190, 195, 180, 195, 199, 150 };
            CastMath.Apart(x, y, 20, 10, 10, 234, 200);
            for (int i = 0; i < 6; i++) { Assert.InRange(x[i], 10, 234); Assert.InRange(y[i], 10, 200); for (int j = 0; j < i; j++) Assert.True(Math.Sqrt(Math.Pow(x[i] - x[j], 2) + Math.Pow(y[i] - y[j], 2)) > 18.5, i + " " + j); }
            Assert.Equal(200, x[5]); Assert.Equal(150, y[5]);   // the one alone stays
        }

        [Fact]
        public void A_card_that_was_pulled_stays_there_and_on_the_screen()
        {
            var grip = new CastGrip(); grip.Read("path 900 100 1 corner 5000 -20 1 nothing 1 2 1 xi x 3 1 race - - 1.2 duel 1 2");
            Assert.Equal("path 900 100 1 corner 5000 -20 1 race - - 1.2", grip.Write());
            var path = new CastPath(); var card = new CastGrip.Area { X = 14, Y = 330, W = 372, H = 196 };
            Assert.True(grip.Shift(path, card, 1456, 818)); Assert.Equal(886, path.Dx); Assert.Equal(-230, path.Dy); Assert.False(grip.Shift(path, card, 1456, 818));
            var dir = new CastDir(); grip.Shift(dir, new CastGrip.Area { X = 14, Y = 458, W = 372, H = 162 }, 1456, 818); Assert.Equal(1456 - 372, 14 + dir.Dx); Assert.Equal(0, 458 + dir.Dy);
            grip.Read(""); Assert.True(grip.Shift(path, card, 1456, 818)); Assert.Equal(0, path.Dx);   // back at the first place
        }

        [Fact]
        public void One_size_and_one_place_for_the_corner_cards_and_the_lower_left_corner_stays()
        {
            var grip = new CastGrip(); var dir = new CastDir(); var xi = new CastXi(); var small = new CastGrip.Area { X = 14, Y = 458, W = 372, H = 162 }; var tall = new CastGrip.Area { X = 14, Y = 346, W = 404, H = 274 };
            CastGrip.Area Now(CastScene scene, CastGrip.Area first) { grip.Shift(scene, first, 1456, 818); return new CastGrip.Area { X = first.X * scene.Z + scene.Dx, Y = first.Y * scene.Z + scene.Dy, W = first.W * scene.Z, H = first.H * scene.Z }; }
            var card = Now(dir, small); grip.Seat(dir, card, default, 1456, 818);
            grip.Plain = true; Assert.Equal(CastGrip.Spot.Pull, grip.At(grip.Strip.X + grip.Strip.W - 8, grip.Strip.Y + 8)); grip.Plain = false; Assert.Equal(CastGrip.Spot.Close, grip.At(grip.Strip.X + grip.Strip.W - 8, grip.Strip.Y + 8));
            Assert.Equal(CastGrip.Spot.Size, grip.At(grip.Knob.X + 5, grip.Knob.Y + 5)); Assert.False(grip.Knob.Meets(card)); Assert.False(grip.Knob.Meets(grip.Strip));
            Assert.True(grip.Size(dir, grip.Pulled(dir, card, 1, 386, 458, 386 + 372 * .25f, 458 - 162 * .25f)));   // the corner pulled out by a quarter
            card = Now(dir, small); Assert.Equal(1.25f, dir.Z, 2); Assert.Equal(14, card.X, 1); Assert.Equal(620, card.Y + card.H, 1);
            grip.Put(dir, 100, 200, card.H); card = Now(dir, small); Assert.Equal(200, card.Y, 1); float foot = card.Y + card.H;
            card = Now(xi, tall); Assert.Equal(1.25f, xi.Z, 2); Assert.Equal(100, card.X, 1); Assert.Equal(foot, card.Y + card.H, 1);
            grip.Size(xi, 9); card = Now(xi, tall); Assert.Equal(CastGrip.Largest, xi.Z, 2); Assert.True(card.Y >= 0 && card.Y + card.H <= 818);
            grip.Size(xi, .1f); Assert.StartsWith("corner 100 402.5 0.7", grip.Write());   // cast-one-v1: one size for every graphic
            var again = new CastGrip(); again.Read(grip.Write()); Assert.Equal(.7f, again.Zoom("corner"), 2); Assert.Equal(.7f, again.Zoom("path"), 2);
        }

        // ---- cast-tactic-v1 ----

        private static CastMath.Ring Passed(bool mirrored, bool lost = false)
        {
            var ring = new CastMath.Ring();
            void At(long ms, double bx, double by, params (int No, int Side, double X, double Y)[] men)
            {
                if (mirrored) { bx = 105 - bx; by = 68 - by; for (int i = 0; i < men.Length; i++) men[i] = (men[i].No, men[i].Side, 105 - men[i].X, 68 - men[i].Y); }
                Put(ring, ms, bx, by, men);
            }
            (int, int, double, double) a = (6, 1, 40, 30), b = (10, 1, 74, 20), d1 = (4, 2, 50, 12), d2 = (5, 2, 55, 40), d3 = (7, 2, 60, 26), d4 = (8, 2, 66, 50), d5 = (3, 2, 86, 20), gk = (1, 2, 102, 34);
            At(0, 40, 30, a, b, d1, d2, d3, d4, d5, gk); At(250, 40.5, 30, a, b, d1, d2, d3, d4, d5, gk);
            At(500, 50, 27, a, b, d1, d2, d3, d4, d5, gk); At(750, 60, lost ? 26 : 24, a, b, d1, d2, (7, 2, 60, lost ? 26 : 29), d4, d5, gk);
            At(1000, 74, 20, a, b, d1, d2, d3, d4, d5, gk); At(1250, 74.5, 20, a, b, d1, d2, d3, d4, d5, gk);
            return ring;
        }

        [Theory]
        [InlineData(false)]
        [InlineData(true)]
        public void A_pass_counts_the_men_it_leaves_behind_whichever_way_we_attack(bool mirrored)
        {
            var p = CastPlay.Over(Passed(mirrored), !mirrored);
            Assert.Equal((6, 10, 4), (p.From, p.To, p.Beaten)); Assert.Equal(40.5, p.X0, 3); Assert.Equal(74, p.X1, 3); Assert.Equal(20, p.Y1, 3); Assert.Equal(6, p.Foes.Count); Assert.Equal(4, p.Foes.FindAll(m => m.Hot).Count);
            Assert.Null(CastPlay.Over(Passed(mirrored), mirrored)); Assert.Null(CastPlay.Over(Passed(mirrored), !mirrored, 5)); Assert.Null(CastPlay.Over(Passed(mirrored, true), !mirrored));   // backwards; too few; they touched it
        }

        [Theory]
        [InlineData(3, 1, true, 4, false)]
        [InlineData(3, 2, false, 4, false)]
        [InlineData(2, 0, false, 4, false)]
        [InlineData(3, 1, false, 2, false)]   // not long enough
        [InlineData(4, 1, true, 4, true)]     // the ball is there too
        public void More_of_ours_on_one_side(int us, int them, bool told, int looks, bool ball)
        {
            var ring = new CastMath.Ring(); var men = new System.Collections.Generic.List<(int, int, double, double)> { (6, 1, 66, ball ? 12 : 36), (2, 2, 90, 34), (1, 2, 103, 34) };
            for (int i = 0; i < us - (ball ? 1 : 0); i++) men.Add((10 + i, 1, 70 + 6 * i, 4 + 4 * i)); for (int i = 0; i < them; i++) men.Add((20 + i, 2, 82, 8 + 5 * i));
            var without = men.ToArray(); for (int m = 3; m < without.Length; m++) if (without[m].Item2 == 1) without[m].Item4 = 40;
            for (int i = 0; i < 6; i++) Put(ring, i * 250, 66, ball ? 12 : 36, i >= 6 - looks - 1 ? men.ToArray() : without);
            var free = CastPlay.Free(ring, true); Assert.Equal(told, free != null);
            if (told) { Assert.True(free.Left); Assert.Equal((us, them, ball), (free.Us, free.Them, free.Ball)); }
        }

        [Theory]
        [InlineData(10, 26, true, false)]     // won far back, a quick shot
        [InlineData(10, 26, false, false)]    // it goes in: told as a goal
        [InlineData(60, 26, true, false)]     // too slow
        [InlineData(10, 26, true, true)]      // a free kick: the ball lay still
        public void The_clock_of_a_counter(int looks, double from, bool wide, bool still)
        {
            var ring = new CastMath.Ring(); long ms = 0; (int, int, double, double) foe = (5, 2, from - 1, 40), gk = (1, 2, 104, 34);
            Put(ring, ms, from, 40, foe, gk); Put(ring, ms += 250, from, 40, foe, gk);
            if (still) for (int i = 0; i < 6; i++) Put(ring, ms += 250, from + 3, 40, (9, 1, from + 3, 40), foe, gk);
            for (int i = 0; i <= looks; i++) { double x = from + 3 + (84 - from - 3) * i / looks; Put(ring, ms += 250, x, 40, (9, 1, x, 40), foe, gk); }
            Put(ring, ms += 250, 93, 37, (9, 1, 84, 40), foe, gk); Put(ring, ms += 250, 102, 35, (9, 1, 84, 40), foe, gk); long shot = ms;
            for (int i = 0; i < 7; i++) Put(ring, ms += 250, wide ? 100 + i % 2 * .3 : 104.4, 35, (9, 1, 84, 40), foe, gk);
            var b = CastPlay.Counter(ring, true, ms); bool told = wide && !still && looks <= 10;
            Assert.Equal(told, b != null); if (!told) return;
            Assert.Equal(2.5, b.Seconds, 2); Assert.Equal(55, b.Metres, 1); Assert.Equal(9, b.Shooter); Assert.Equal(84, b.Way[^1].X, 2); Assert.Null(CastPlay.Counter(ring, true, shot + 500));   // not before it is clear what became of the shot
        }

        // one-play-v1: the corners of the line jacob saw at 72' on 12-27, read off his picture. 700 m of ball in six seconds: FM ran the match fast between two clips.
        private static readonly (double X, double Y)[] Seen72 = { (52, 35), (77, 56), (35, 58), (55, 66), (59, 65), (65, 22), (50, .3), (60, .3), (43, 29), (73, 29), (105, 8), (104, .5), (105, 67), (105, 34), (100, 28), (78, 45), (62, 62), (19, 62), (13, 56), (6, 35), (10, 18), (45, 59), (52, 67), (89, 52) };

        private static CastMath.Ring Counted((double X, double Y)[] way, int slices, int step = 250)
        {
            var ring = new CastMath.Ring(); long ms = 0; int slice = 100; (int, int, double, double) gk = (1, 2, 104, 34);
            void Look(double x, double y, params (int, int, double, double)[] men) { ring.Next().Slice = slices > 0 ? slice += slices : -1; Put(ring, ms += step, x, y, men); }
            for (int i = 0; i < 3; i++) Look(way[0].X, way[0].Y, (5, 2, way[0].X, way[0].Y), gk);
            foreach (var (x, y) in way) Look(x, y, (9, 1, x, y), gk);
            var (zx, zy) = way[^1]; Look((zx + 101) / 2, (zy + 35) / 2, (9, 1, zx, zy), gk); for (int i = 0; i < 8; i++) Look(101 + i % 2 * .3, 35, (9, 1, zx, zy), gk);
            return ring;
        }

        [Theory]
        [InlineData(0)]     // FM's clock is not known: the places alone say it
        [InlineData(1)]     // the clock stands behind
        [InlineData(20)]    // it ran fast
        public void The_line_across_the_whole_pitch_is_not_told(int slices)
        {
            var ring = Counted(Seen72, slices); Assert.Null(CastPlay.Counter(ring, true, ring.Back(0).Ms));
        }

        // jacob 12-28: "1초 만에 슛, 44m 전진", the corners of the line on his picture: 150 m of ball in one second.
        private static readonly (double X, double Y)[] SeenOneSecond = { (37, 26), (60, 11), (79, 61), (56, 24), (80.5, 33) };

        [Theory]
        [InlineData(0, 250)] [InlineData(1, 250)] [InlineData(2, 250)] [InlineData(3, 250)] [InlineData(20, 250)] [InlineData(0, 400)] [InlineData(3, 400)]
        public void The_shot_after_one_second_is_not_told(int slices, int step)
        {
            var ring = Counted(SeenOneSecond, slices, step); Assert.Null(CastPlay.Counter(ring, true, ring.Back(0).Ms));
        }

        // jacob 12-28, 19': "3초 만에 슛, 27m 전진", read off his picture the same way.
        private static readonly (double X, double Y)[] SeenThreeSeconds = { (58.4, 36.6), (65.7, 54.9), (53.4, 53.3), (4.1, 15.4), (43.1, 17.1), (57.6, 33.2), (99.6, 24.9), (67.1, 1.3), (63.8, 13.1), (84.8, 1.3) };

        [Theory]
        [InlineData(0, 250)] [InlineData(1, 250)] [InlineData(2, 250)] [InlineData(3, 250)] [InlineData(20, 250)] [InlineData(0, 350)] [InlineData(3, 350)]
        public void The_shot_after_three_seconds_is_not_told(int slices, int step)
        {
            var ring = Counted(SeenThreeSeconds, slices, step); Assert.Null(CastPlay.Counter(ring, true, ring.Back(0).Ms));
        }

        [Fact]
        public void Time_and_distance_of_a_counter_fit_together()
        {
            CastPlay.Break Told(double from, int looks) { var way = new (double, double)[looks + 1]; for (int i = 0; i <= looks; i++) way[i] = (from + (88 - from) * i / looks, 34); var ring = Counted(way, 1); return CastPlay.Counter(ring, true, ring.Back(0).Ms); }
            Assert.Null(Told(58, 5)); Assert.Null(Told(28, 9)); Assert.NotNull(Told(44, 10)); Assert.NotNull(Told(58, 9));   // 30 m in 1.25 s and 60 m in 2.25 s are not played by men
        }

        private static (double X, double Y)[] Straight(params (double X, double Y)[] corners)
        {
            var all = new System.Collections.Generic.List<(double, double)>(); for (int i = 0; i + 1 < corners.Length; i++) for (int j = 0; j < 5; j++) all.Add((corners[i].X + (corners[i + 1].X - corners[i].X) * j / 5, corners[i].Y + (corners[i + 1].Y - corners[i].Y) * j / 5)); all.Add(corners[^1]); return all.ToArray();
        }

        [Fact]
        public void A_counter_is_told_by_its_corners_and_by_FMs_clock()
        {
            var way = Straight((40, 40), (62, 24), (89, 40)); var ring = Counted(way, 1); var b = CastPlay.Counter(ring, true, ring.Back(0).Ms);
            Assert.Equal(3, b.Way.Count); Assert.Equal((62d, 24d), (b.Way[1].X, b.Way[1].Y)); Assert.Equal(2.5, b.Seconds, 2); Assert.InRange(b.Run, 58, 59);
            ring = Counted(way, 2); Assert.Equal(5, CastPlay.Counter(ring, true, ring.Back(0).Ms).Seconds, 2);   // a clip at twice the speed took twice as long in the match
            ring = Counted(way, 6); Assert.Null(CastPlay.Counter(ring, true, ring.Back(0).Ms));                   // no clip runs like that
        }

        [Fact]
        public void A_way_that_goes_round_about_or_out_is_no_counter()
        {
            foreach (var way in new[] { Straight((40, 40), (62, 24), (47, 30), (66, 40), (89, 40)), Straight((40, 40), (62, 67.95), (89, 40)) })
            { var ring = Counted(way, 1); Assert.Null(CastPlay.Counter(ring, true, ring.Back(0).Ms)); }
        }

        [Fact]
        public void Another_moment_is_seen_by_the_clock_the_ball_or_the_men()
        {
            CastMath.Look L(long ms, int slice, double ball, double men) { var l = new CastMath.Look { Ms = ms, Slice = slice, BallX = ball, BallY = 30, Men = 6 }; for (int i = 0; i < 6; i++) (l.No[i], l.Side[i], l.X[i], l.Y[i]) = (i + 1, 1 + i % 2, men + i * 5, 10 * i); return l; }
            var was = L(0, 100, 40, 20);
            Assert.True(CastMath.GoesOn(was, L(250, 101, 48, 21))); Assert.True(CastMath.GoesOn(was, L(250, 103, 48, 24))); Assert.True(CastMath.GoesOn(was, L(250, 100, 41, 20))); Assert.True(CastMath.GoesOn(was, L(250, -1, 48, 21)));
            Assert.False(CastMath.GoesOn(was, L(250, 106, 41, 21))); Assert.False(CastMath.GoesOn(was, L(250, 90, 41, 21))); Assert.False(CastMath.GoesOn(was, L(250, 101, 60, 21))); Assert.False(CastMath.GoesOn(was, L(250, 101, 41, 30)));
        }

        [Fact]
        public void The_way_of_a_goal_stops_where_another_moment_begins()
        {
            CastMath.GoalPath Goal(int jump)
            {
                var ring = new CastMath.Ring(); long ms = 0; int slice = 10; void Look(double x, double y, int no, double mx, double my, int on = 1) { ring.Next().Slice = slice += on; Put(ring, ms += 250, x, y, (no, 1, mx, my), (3, 2, 30, 5)); }
                Look(60, 20, 4, 60, 20); Look(61, 20, 4, 61, 20); Look(70, 26, 8, 70, 26, jump); Look(71, 26, 8, 71, 26); Look(82, 30, 9, 82, 30); Look(83, 30, 9, 83, 30); Look(94, 32, 9, 84, 30); Look(104.5, 34, 9, 85, 30); return CastMath.PathOf(ring);
            }
            Assert.Equal(3, Goal(1).Touches.Count); Assert.Equal(2, Goal(40).Touches.Count);
        }

        private static System.Collections.Generic.List<(int, string)> Eleven(string places, int first = 1) { var all = new System.Collections.Generic.List<(int, string)>(); foreach (string p in places.Split(' ')) all.Add((first++, p)); return all; }

        [Fact]
        public void Another_formation_counts_when_it_stays()
        {
            var w = new CastPlay.ShapeWatch(); var a = Eleven("GK DR DC DC DL DM DM AMC AMR AML ST"); var b = Eleven("GK MR DC DC DC MC MC MC STC ML STC"); b[10] = (77, "STC");
            Assert.False(w.Take(a, 50, 0)); Assert.False(w.Take(b, 60, 1000)); Assert.False(w.Take(a, 61, 20000)); Assert.False(w.Take(b, 62, 30000)); Assert.False(w.Take(b.GetRange(0, 10), 63, 50000)); Assert.False(w.Take(b, 63, 80000));
            Assert.True(w.Take(b, 64, 81000)); Assert.Equal(("4-2-3-1", "3-5-2", 62), (w.From, w.To, w.Minute)); Assert.Equal(11, w.Seats.Count); Assert.Equal(w.Seats[0].X0, w.Seats[0].X1); Assert.Equal(82, w.Seats[10].X0);   // the new man takes the seat of the one who went
            Assert.False(w.Take(b, 70, 200000));
        }

        [Fact]
        public void Ten_minutes_before_and_after_a_change()
        {
            FlowBook Until(int last) { var book = new FlowBook(); for (int m = 1; m <= last; m++) book.Add("m", m, m <= 60 ? m * .01 : .6 + (m - 60) * .05, 0, m <= 60 ? m / 10 : 6 + (m - 60) / 3, 0); return book; }
            var w = new CastPlay.AfterWatch(); w.Note(60, 1, ""); w.Note(60, 3, "공격형"); w.Note(61, 1, "");
            var at70 = Until(70); Assert.Null(w.Take(69, at70)); var r = w.Take(70, at70);
            Assert.Equal("공격형으로 바꾼 뒤 10분", r.Title); Assert.Equal((1d, 3d), (r.Shots0.Value, r.Shots1.Value)); Assert.Equal(.1, r.Xg0, 3); Assert.Equal(.5, r.Xg1, 3); Assert.Null(w.Take(71, at70)); Assert.Equal((0d, 0d), (r.Against0, r.Against1));
            w.Note(5, 3, "공격형"); Assert.Null(w.Take(15, at70)); w.Note(60, 2, "3-5-2"); Assert.Null(w.Take(80, at70)); w.Note(60, 1, ""); Assert.Null(w.Take(70, new FlowBook()));
            Assert.Equal("3-4-3으로", "3-4-3" + CastPlay.Ro("3-4-3")); Assert.Equal("로", CastPlay.Ro("3-5-2")); Assert.Equal("공격형", CastPlay.Mind("Attacking")); Assert.Equal("극단적 수비형", CastPlay.Mind("Very Defensive")); Assert.Equal("지배형", CastPlay.Mind("지배형")); Assert.Equal("", CastPlay.Mind("1131965302"));
            Assert.Equal("4-2-3-1", CastPlay.Digits("4-2-3-1 Wide")); Assert.Equal("", CastPlay.Digits("Custom 11"));
        }

        [Fact]
        public void After_a_change_their_chances_count_too()
        {
            var book = new FlowBook(); for (int m = 1; m <= 70; m++) book.Add("m", m, m * .01, m <= 60 ? m * .01 : .6 + (m - 60) * .05, 0, 0);
            var w = new CastPlay.AfterWatch(); w.Note(60, 1, ""); w.Note(60, 3, "공격형"); var r = w.Take(70, book);
            Assert.Equal(.1, r.Against0, 3); Assert.Equal(.5, r.Against1, 3); Assert.Equal(.1, r.Xg1, 3);
        }

        [Fact]
        public void The_new_kinds_are_in_the_settings_and_on_at_first()
        {
            foreach (string kind in new[] { "over", "more", "count", "turn", "after" }) { Assert.Contains(kind, CastStore.Kinds.Split(',')); Assert.Contains(kind, CastStore.First.Split(',')); }
        }

        // jacob 12-27, a picture of "상대가 바꿨어요" with "5-1-2…": a digit with its hyphen takes 1.10 to 1.14 em on his screen.
        [Theory] [InlineData("4-1-2-2-1", "5-1-2-2")] [InlineData("5-1-2-1-1", "4-1-2-1-2")] [InlineData("3-1-4-1-1", "4-1-2-2-1")]
        public void Both_formations_stand_there_whole(string from, string to)
        {
            var turn = new CastTurn { From = from, To = to }; for (int i = 0; i < 11; i++) turn.Seats.Add(new CastPlay.Seat { X0 = 6 * i, Y0 = 6 * i, X1 = 6 * i, Y1 = 6 * i });
            var k = new CastInk(); k.Begin(1456, 818); turn.Frame(k, new CastTone(), new Flat(), 3); var a = k.Words.Find(w => w.Text == "전에는 " + from); var b = k.Words.Find(w => w.Text == to);
            Assert.True(b.W >= b.Size * (1.14f * (to.Length / 2) + .63f), to + " " + b.W); Assert.True(a.W >= a.Size * (1.14f * (from.Length / 2) + .63f + CastInk.Em("전에는 ")), from + " " + a.W);
            Assert.True(b.X + b.W <= a.X && b.Size >= 20 && a.Size >= 13, b.Size + " " + a.Size);
        }

        // Every card with a place says where it is, stays inside its own card and on the screen, whatever its size.
        [Fact]
        public void No_word_and_no_picture_leaves_its_card()
        {
            CastStore.Show Show(string kind, string title, string sub, params (string A, string B, string C, int On)[] rows) { var s = new CastStore.Show { Kind = kind, Title = title, Sub = sub, Tag = "레이턴 미드필더", Note = "노팅엄 미드필더", Mark = 7 }; foreach (var r in rows) s.Rows.Add(new CastStore.Row { A = r.A, B = r.B, C = r.C, On = r.On, V = 60, W = 1 }); return s; }
            var path = new CastPath { Path = new CastMath.GoalPath { GoalX = 0, GoalY = 34, Seconds = 9 } };
            for (int i = 0; i < 6; i++) { path.Path.Touches.Add(new CastMath.Touch { No = i, X = 40 - 6 * i, Y = 30 + i, ToX = 38 - 6 * i, ToY = 31 + i }); path.Names.Add("Yalcouyé-Kristian"); }
            var tail = new CastTail { From = "Yalcouyé-Kristian", To = "Kristiansen-Longname", Metres = 41 }; tail.Way.Add((10, 10)); tail.Way.Add((50, 40));
            var far = new CastPlay.Pass { Beaten = 11, X0 = 0, Y0 = 68, X1 = 104, Y1 = 0, Metres = 124 }; for (int i = 0; i < 11; i++) far.Foes.Add(new CastPlay.Dot { X = 105 * (i % 2), Y = i * 6.8, Hot = true });
            var much = new CastMath.Ring(); for (int i = 0; i < 6; i++) Put(much, i * 250, 70, 60, (2, 1, 70, 60), (3, 1, 80, 67.9), (4, 1, 100, 67), (5, 1, 90, 50), (6, 1, 75, 64), (7, 1, 85, 60));
            var lost = new CastPlay.Break { Seconds = 9.8, Metres = 84 }; lost.Way.Add(new CastPlay.Dot { X = 1, Y = 67.5 }); lost.Way.Add(new CastPlay.Dot { X = 60, Y = 0 }); lost.Way.Add(new CastPlay.Dot { X = 98, Y = 2 }); lost.Foes.Add(new CastPlay.Dot { X = 105, Y = 68 });
            var turn = new CastTurn { From = "4-1-2-2-1", To = "3-1-4-1-1", When = "90′" }; for (int i = 0; i < 11; i++) turn.Seats.Add(new CastPlay.Seat { X0 = 6, Y0 = 6 * i, X1 = 88, Y1 = 66 - 6 * i });
            foreach (var scene in new CastScene[] { new CastDir { Shares = new[] { 100, 0, 0 }, When = "90′" }, path, tail,
                new CastOver { Pass = far, From = "Yalcouyé-Kristian", To = "Kristiansen-Longname", When = "90′" }, new CastMore { S = CastPlay.Free(much, true), When = "90′" },
                new CastCount { S = lost, When = "90′" }, turn, new CastAfter { When = "90′", S = new CastPlay.After { Title = "극단적 공격형으로 바꾼 뒤 10분", Shots0 = 0, Shots1 = 14, Xg0 = 0, Xg1 = 2.31 } }, new CastAfter { When = "90′", S = new CastPlay.After { Title = "전술 바꾼 뒤 10분", Xg0 = 1.2 } },
                new CastTower { S = Show("tower", "", "", ("19", "맨체스터 유나이티드", "19", 0), ("20", "맨체스터 유나이티드", "23", 1), ("21", "Wolverhampton", "20", 0)) },
                new CastLead(Show("lead", "Yalcouyé-Kristian", "Kristiansen", ("1", "Kristiansen-Longname", "1", 0), ("19", "Yalcouyé-Kristian-Lon", "23", 1), ("20", "Wolverhampton", "19", 0))) { Face = "a" },
                new CastDuel { Face = "a", S = Show("duel", "Kristiansen-Longname", "Yalcouyé", ("10위", "최근 5경기 승리", "9위", 2), ("22", "시즌 골", "4", 1), ("0", "시즌 도움", "0", 0), ("7.0", "평점", "7.7", 2), ("15", "스피드", "14", 1)) },
                new CastPoint { Trophy = "#p", S = Show("point", "우승 포인트", "이대로 끝나면 우승 확정") }, new CastRace { S = Show("race", "최고 시즌보다 100점 적어요", "46경기까지", ("", "올해 우리", "", 1), ("", "작년 우리", "", 0), ("", "우리 최고 시즌", "", 0)) }, new CastRace { S = Show("race", "작년과 승점이 같아요", "5경기까지", ("", "올해 우리", "", 1), ("", "작년 우리", "", 0)) } })
            foreach (string league in scene is CastTable ? new[] { "", "epl", "liga", "bund", "seri" } : new[] { "" })
            {
                if (scene is CastTable table) { table.S.League = league; if (league.Length > 0) foreach (string key in new[] { "#l", "#u", "#0", "#1", "#2" }) table.Has.Add(key); }
                var k = new CastInk(); k.Begin(1456, 818); scene.Frame(k, new CastTone(), new Flat(), scene.Length * .75f); var b = k.Body; Assert.True(b.W > 0, scene.Kind);
                Assert.True(b.X >= 0 && b.Y >= 0 && b.X + b.W <= 1456 && b.Y + b.H <= 818, scene.Kind);
                foreach (var w in k.Words) { Assert.True(w.X >= b.X && w.X + w.W <= b.X + b.W + .5f && w.Y - w.Size / 2 >= b.Y && w.Y + w.Size / 2 <= b.Y + b.H, scene.Kind + ": " + w.Text); Assert.True(CastInk.Em(w.Text) * w.Size <= w.W + .5f, scene.Kind + " cut: " + w.Text); Assert.True(w.Size >= 9, scene.Kind + " small: " + w.Text + " " + w.Size); }
                if (scene is CastTable) foreach (var s in k.Shapes) for (int i = 0; i < s.Count; i++) { float x = k.Points[s.From + 2 * i], y = k.Points[s.From + 2 * i + 1]; Assert.True(x >= b.X - .01f && x <= b.X + b.W + .01f && y >= b.Y - .01f && y <= b.Y + b.H + .01f, scene.Kind + " " + league + " pattern"); }
                foreach (var p in k.Pictures) Assert.True(p.X >= b.X && p.X + p.W <= b.X + b.W && p.Y >= b.Y && p.Y + p.H <= b.Y + b.H, scene.Kind + " picture");
                Assert.Contains(scene.Place, CastScene.Places);
            }
        }

        // cast-lead-v1 (jacob 12-27 "골수가 올라가면서 애니메이션으로 위로 올라가게")
        [Fact]
        public void Our_row_counts_first_and_then_passes_the_others()
        {
            var s = new CastStore.Show { Kind = "lead" }; foreach (var (a, c, b, w, x, v, on) in new[] { ("1", "1", "가", 26d, 26d, 0d, 0), ("2", "4", "나", 20, 19, 3, 1), ("3", "2", "다", 19, 19, 1, 0), ("4", "3", "라", 19, 19, 2, 0) }) s.Rows.Add(new CastStore.Row { A = a, C = c, B = b, W = w, X = x, V = v, On = on });
            CastInk At(float t) { var k = new CastInk(); k.Begin(1456, 818); new CastLead(s).Frame(k, new CastTone(), null, t); return k; }
            float Y(CastInk k, string text) => k.Words.Find(w => w.Text == text).Y;
            var early = At(.8f); Assert.Contains(early.Words, w => w.Text == "4"); Assert.True(Y(early, "나") > Y(early, "라")); Assert.DoesNotContain(early.Words, w => w.Text == "20");
            var counted = At(1.62f); Assert.Contains(counted.Words, w => w.Text == "20"); Assert.True(Y(counted, "나") > Y(counted, "라"));
            var late = At(4); Assert.True(Y(late, "나") > Y(late, "가") && Y(late, "나") < Y(late, "다")); Assert.Contains(late.Words, w => w.Text == "2" && w.Size == 14);   // two places up
        }
        private sealed class Flat : ICastEye { public bool Ready => true; public bool Spot(double x, double y, double high, out float sx, out float sy) { sx = (float)x * 12; sy = (float)(y * 8 - high * 5); return true; } public bool Man(int side, int no, out double x, out double y) { x = y = 0; return false; } }

        [Theory]
        [InlineData(14, 330, 430, 212, false, false)] [InlineData(14, 5, 430, 212, false, true)] [InlineData(14, 140, 290, 280, false, true)] [InlineData(14, 330, 430, 212, true, true)] [InlineData(1166, 300, 290, 300, false, false)]
        public void The_strip_lies_outside_the_card(float x, float y, float w, float h, bool scorer, bool under)
        {
            var grip = new CastGrip(); var card = new CastGrip.Area { X = x, Y = y, W = w, H = h };
            grip.Seat(new CastDir(), card, scorer ? new CastGrip.Area { X = 14, Y = 60, W = 440, H = 262 } : default, 1456, 818);
            Assert.False(grip.Strip.Meets(card)); Assert.False(grip.Strip.Meets(grip.Knob)); Assert.Equal(under, grip.Strip.Y > y); Assert.InRange(grip.Strip.X, 0, 1456 - grip.Strip.W);
            float mid = grip.Strip.Y + 15, right = grip.Strip.X + grip.Strip.W;
            Assert.Equal(CastGrip.Spot.Close, grip.At(right - 12, mid)); Assert.Equal(CastGrip.Spot.Settings, grip.At(right - 42, mid)); Assert.Equal(CastGrip.Spot.Off, grip.At(right - 110, mid));
            Assert.Equal(CastGrip.Spot.Pull, grip.At(grip.Strip.X + 20, mid)); Assert.Equal(CastGrip.Spot.Pull, grip.At(x + 50, y + 50)); Assert.Equal(CastGrip.Spot.None, grip.At(700, 700));
        }

        [Fact]
        public void The_eleven_without_an_average_say_how_often_they_played()
        {
            Assert.True(CastStore.Receive("{\"rat\":{\"Rui Araki\":7.04,\"Bad\":11},\"app\":{\"Vasilije Marković\":0,\"Cupps\":3,\"No\":\"x\"}}"));
            Assert.Equal(new[] { "Rui Araki" }, CastStore.Ratings.Keys); Assert.Equal(0, CastStore.Games["Vasilije Marković"]); Assert.Equal(3, CastStore.Games["Cupps"]); Assert.Equal(2, CastStore.Games.Count);
        }

        [Theory]
        [InlineData("GK,DR,DC,DC,DL,DM,DM,AMC,AMR,AML,ST")] [InlineData("GK,DC,DC,DC,WBL,WBR,MC,MC,MC,ST,ST")] [InlineData("GK,DR,DC,DC,DL,DM,MC,MC,AMR,AML,ST")] [InlineData("GK,DR,DC,DC,DL,MR,MC,MC,ML,ST,ST")]
        [InlineData("GK,DR,DC>,DC<,DL,DM<,MC>,AMR,AMC<,AML,ST>")] [InlineData("GK,DC>,DC,DC<,WBR,WBL,DM>,MC<,AMC>,ST>,ST<")] [InlineData("GK,DR,DC>,DC<,DL,DM>,MC>,MC<,AML,ST>,ST<")]   // lopsided ones
        public void The_line_up_keeps_its_size_and_no_two_names_meet(string shape)
        {
            var places = shape.Split(','); var seats = CastMath.Seats(places); var xi = new CastXi { Shape = "x" };
            for (int i = 0; i < 11; i++) xi.Men.Add(new CastXi.Man { Name = "Kristiansen" + (char)('A' + i), Rate = i == 3 ? "첫 출전" : "7.0", No = 30 + i, Deep = seats[i].Deep, Side = seats[i].Side });
            var k = new CastInk(); k.Begin(1456, 818); xi.Frame(k, new CastTone(), null, 4f);
            Assert.Equal(274, k.Body.H); Assert.Equal(404, k.Body.W);
            var names = k.Words.FindAll(w => w.Text.StartsWith("Kristiansen")); Assert.Equal(11, names.Count);
            for (int i = 0; i < 11; i++)
            {
                Assert.InRange(names[i].X, k.Body.X, k.Body.X + k.Body.W - names[i].W); Assert.InRange(names[i].Y, k.Body.Y + 36, k.Body.Y + k.Body.H - 8);
                for (int j = 0; j < i; j++) Assert.True(Math.Abs(names[i].Y - names[j].Y) > 15 || Math.Abs(names[i].X + names[i].W / 2 - names[j].X - names[j].W / 2) >= (names[i].W + names[j].W) / 2, names[i].Text + names[j].Text);
            }
        }

        // jacob 12-27: at 1080p a long name was 9.6 high. Now a long one takes the room beside short ones, or gives its first half as a letter.
        [Fact]
        public void The_names_of_a_row_can_be_read()
        {
            var at = new List<float> { 80, 170, 262, 354 }; var says = CastXi.Named(new List<string> { "Alexander-Arnold", "Saliba", "Van Dijk", "Calafiori" }, at, 18, 414, out float size); Assert.True(size >= 12, size.ToString()); Assert.Equal("A-Arnold", says[0]);
            says = CastXi.Named(new List<string> { "Li", "Alexander-Arnold", "Bo" }, new List<float> { 80, 216, 352 }, 18, 414, out size); Assert.Equal("Alexander-Arnold", says[1]); Assert.True(size >= 12);
            says = CastXi.Named(new List<string> { "한지우", "이든" }, new List<float> { 150, 280 }, 18, 414, out size); Assert.Equal(15f, size);
        }

        [Fact]
        public void The_scorer_card_is_shorter_when_we_score_many() { Assert.Equal(15, GoalPresentation.Many(15, 3)); Assert.Equal(8, GoalPresentation.Many(15, 4)); Assert.Equal(8, GoalPresentation.Many(15, 9)); Assert.Equal(20, GoalPresentation.Many(20, 6)); Assert.Equal(5, GoalPresentation.Many(5, 6)); }

        // jacob 12-29 "글씨너무안보여": yellow and white words on the paper of the league looks. Every word on a card must stand out from what lies under it, whatever the clubs wear.
        [Fact]
        public void Every_word_of_a_card_can_be_read_on_every_look()
        {
            CastTone Look(int main, int text, int accent, int dim, int from, int to, int on) => new() { Deep = main, Main = main, Text = text, Accent = accent, Dim = dim, From = from, To = to, On = on };
            var looks = new List<(string, CastTone)> { ("isle", Look(0xf5f1f8, 0x2a0a33, 0x6a1fc0, 0x65506e, 0x2c0030, 0x37003c, 0xffffff)), ("liga", Look(0xffffff, 0x0f0e1c, 0xcf2a23, 0x625e6b, 0xad2822, 0xd8322b, 0xffffff)), ("bund", Look(0xececee, 0x141414, 0xbd0010, 0x58595c, 0xa9010a, 0xd3010c, 0xffffff)),
                ("seri", Look(0xffffff, 0x0a1a3c, 0x1a4fd0, 0x53627f, 0x153fa6, 0x1a4fd0, 0xffffff)), ("nova", Look(0x070c47, 0xffffff, 0x7ff0ff, 0xb4c0f5, 0xffffff, 0xffffff, 0x0a1172)), ("e", Look(0xf2ddbb, 0x1c1a17, 0xa12a1c, 0x5e4a36, 0x741a10, 0xa12a1c, 0xfff6e6)), ("purple", new CastTone()) };
            CastStore.Show Duel() { var s = new CastStore.Show { Kind = "duel", Title = "Kirchler", Sub = "Escobar", Tag = "레이턴 공격수", Note = "맨체스터 수비수", Mark = 10, At = 3 }; for (int i = 0; i < 5; i++) s.Rows.Add(new CastStore.Row { A = "10", B = "시즌 골", C = "7", On = i % 3 }); return s; }
            var tries = new CastPlay.Tries { No = 9 }; foreach (char r in "bmsg") tries.All.Add(new CastPlay.Try { X = 80, Y = 30, EndX = 105, EndY = 34, Result = r, Min = 12 });
            var seats = CastMath.Seats("GK,DR,DC,DC,DL,MR,MC,MC,ML,ST,ST".Split(',')); var xi = new CastXi { Shape = "4-4-2" }; for (int i = 0; i < 11; i++) xi.Men.Add(new CastXi.Man { Name = "Man", Rate = "7.0", No = i + 1, Deep = seats[i].Deep, Side = seats[i].Side, Best = i == 4 });
            CastScene[] All() => new CastScene[] { new CastDuel { S = Duel() }, xi, new CastAfter { S = new CastPlay.After { Title = "바꾼 뒤 10분", Shots0 = 1, Shots1 = 4, Xg0 = .1, Xg1 = .5 } }, new CastScore { Ours = "Kirchler", Theirs = "Escobar", A = 3, B = 1, FoeNo = 3, Us = true }, new CastHard { Mark = 94, Block = 3, Metres = 27, Name = "Kirchler" },
                new CastSiege { Seconds = 42, Record = 31 }, new CastChase { Name = "Kirchler", Foe = "5", Gap = 1.8, Turn = -1, No = 9 }, new CastChase { Name = "Kirchler", Foe = "5", Gap = 1.8, Turn = 1, No = 9 }, new CastOne { Name = "Kirchler", No = 9 }, new CastHeld { S = new CastPlay.Held { Us = 1, Them = 3 }, Name = "Lopez" }, new CastBat { S = tries, Name = "Kirchler", Turn = 4 },
                new CastDir { Shares = new[] { 43, 17, 40 }, When = "31′" }, new CastPoint { S = new CastStore.Show { Kind = "point", Title = "우승 포인트", Sub = "한 골 더 넣으면 우승 확정" } } };
            bool In(CastInk k, CastInk.Shape s, float x, float y) { bool hit = false; for (int i = 0, j = s.Count - 1; i < s.Count; j = i++) { float xi0 = k.Points[s.From + 2 * i], yi = k.Points[s.From + 2 * i + 1], xj = k.Points[s.From + 2 * j], yj = k.Points[s.From + 2 * j + 1]; if (yi > y != yj > y && x < (xj - xi0) * (y - yi) / (yj - yi) + xi0) hit = !hit; } return hit; }
            var bad = new SortedSet<string>(); int seen = 0;
            foreach (var (id, look) in looks) foreach (var (us, them) in new[] { (0xc8102e, 0xaab2c4), (0x1b458f, 0xd8dbe2), (0xf0f0f4, 0x101014), (0xf5d020, 0x0a7a3c), (0x101014, 0xf5d020) })
            {
                look.Us = CastInk.Seen(us, 0); look.Them = CastInk.Seen(them, 0);
                foreach (var scene in All())
                {
                    var k = new CastInk(); k.Begin(1456, 818); scene.Frame(k, look, null, 4f);
                    foreach (var w in k.Words)
                    {
                        float wide = Math.Min(w.W, CastInk.Em(w.Text) * w.Size), from = w.Align < 0 ? w.X : w.Align > 0 ? w.X + w.W - wide : w.X + (w.W - wide) / 2;
                        for (int i = 1; i < 6; i++)
                        {
                            int ground = -1; foreach (var s in k.Shapes) if (s.Wide == 0 && s.Cuts == 0 && In(k, s, from + wide * i / 6, w.Y)) ground = s.A > .8f ? s.Rgb : ground < 0 ? -1 : CastInk.Mix(ground, s.Rgb, s.A);
                            if (ground < 0) continue; seen++; double clear = CastInk.Contrast(w.Rgb, ground); if (clear < 3.1) bad.Add(id + " " + scene.Kind + " \"" + w.Text + "\" " + clear.ToString("0.0"));
                        }
                    }
                }
            }
            Assert.True(seen > 5000, seen.ToString()); Assert.True(bad.Count == 0, string.Join("\n", bad));
        }

        // jacob 12-29 "저기 팀 선수안보이고": the page gives the number of their man along, so that his photo can still come while the card is up.
        [Fact]
        public void The_duel_knows_whose_photo_it_looks_for()
        {
            CastStore.Clear(); const string rows = "\"rows\":[{\"a\":\"10\",\"b\":\"골\",\"c\":\"0\",\"on\":1},{\"a\":\"1\",\"b\":\"도움\",\"c\":\"0\",\"on\":1},{\"a\":\"7\",\"b\":\"평점\",\"c\":\"6\",\"on\":1}]";
            foreach (var (man, want) in new[] { ("\"man\":2000478239,", 2000478239u), ("\"man\":-4,", 0u), ("\"man\":9999999999,", 0u), ("", 0u) })
            {
                Assert.True(CastStore.Receive("{\"show\":{\"key\":\"duel|face" + want + man.Length + "\",\"kind\":\"duel\",\"title\":\"Kirchler\",\"sub\":\"Escobar\",\"mark\":11,\"at\":3," + man + rows + "}}")); var s = CastStore.Take(); Assert.NotNull(s); Assert.Equal(want, s.Man);
            }
        }
    }
}
