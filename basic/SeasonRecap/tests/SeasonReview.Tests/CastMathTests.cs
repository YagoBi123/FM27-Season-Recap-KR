using System;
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
        [InlineData(0, 0, 0, 0, 14, 330)]            // no scorer card
        [InlineData(20, 60, 330, 262, 20, 330)]      // folded out: right under it
        [InlineData(20, 60, 330, 380, 1012, 100)]    // no room under it: top right
        [InlineData(1100, 60, 330, 262, 14, 330)]    // the user keeps it at the right
        [InlineData(300, 380, 330, 240, 1012, 100)]  // pulled down to the bottom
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
            Put(ring, 0, 50, 30, (8, 1, 50, 30)); Assert.Null(CastMath.PathOf(ring));
            Put(ring, 250, 104.5, 34, (8, 1, 95, 30)); Assert.Null(CastMath.PathOf(ring));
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
            Assert.Equal(34, seats[0].Side); Assert.True(seats[4].Side < seats[2].Side && seats[2].Side < seats[3].Side && seats[3].Side < seats[1].Side);
            Assert.True(seats[0].Deep < seats[2].Deep && seats[2].Deep < seats[5].Deep && seats[5].Deep < seats[8].Deep && seats[8].Deep < seats[10].Deep);
            Assert.All(seats, s => Assert.InRange(s.Side, 5, 63));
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
    }
}
