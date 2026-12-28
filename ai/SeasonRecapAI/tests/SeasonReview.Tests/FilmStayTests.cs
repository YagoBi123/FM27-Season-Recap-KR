using Xunit;

namespace SeasonReview.Tests
{
    public class FilmStayTests
    {
        // Looks four times a second until it goes; the seconds it was up, and why.
        private static (double Up, string Why) Run(System.Func<double, (bool Stopped, bool Replay, bool Grass, bool Runs, int Clip, double Spot, int Minute)> at, double most = 200)
        {
            var film = new FilmStay(); film.Start(100, 30);
            for (double t = .25; t < most; t += .25) { var s = at(t); if (film.Look(.25, s.Stopped, s.Replay, s.Grass, s.Runs, s.Clip, s.Spot, s.Minute) is { } why) return (t, why); }
            return (most, null);
        }

        [Fact] public void It_stays_until_the_pitch_goes() => Assert.Equal((41.0, "the pitch is gone"), Run(t => (false, false, t < 40, false, 100, 40, 30)));
        [Fact] public void Soon_after_the_goal_it_waits_longer() => Assert.Equal((12.75, "the pitch is gone"), Run(t => (false, false, t < 8, false, 100, 40, 30)));
        [Fact] public void The_clock_running_ahead_on_the_board_ends_it_at_once() { var f = new FilmStay(); f.Start(100, 30); string why = null; double t = 0; while (why == null && t < 60) { t += .25; why = f.Look(.25, false, false, t < 8, false, 100, 40, 30, (int)(t < 8 ? t * 4 : 32 + (t - 8) * 80)); } Assert.Equal("the board of figures is up", why); Assert.InRange(t, 8.5, 9.5); }
        [Fact] public void The_log_tells_the_gaps() { var f = new FilmStay(); f.Start(100, 30); for (double t = .25; t < 14; t += .25) f.Look(.25, false, false, t is < 8 or > 11, false, 100, 40, 30, (int)(t * 4)); Assert.StartsWith(" 3.", f.Gaps); }
        [Fact] public void A_gap_at_the_usual_pace_does_not() { var f = new FilmStay(); f.Start(100, 30); for (double t = .25; t < 14; t += .25) Assert.Null(f.Look(.25, false, false, t is < 8 or > 11, false, 100, 40, 30, (int)(t * 4))); }
        [Fact] public void In_the_replay_longer_still() => Assert.Equal((12.75, "the pitch is gone"), Run(t => (false, true, t < 8, false, 100, 40, 30)));
        [Fact] public void The_short_gap_before_the_replay_does_not_end_it() => Assert.Equal((34.75, "the pitch is gone"), Run(t => (false, t is >= 19 and < 30, t is < 18 or >= 18.75 and < 30, false, 100, 40, 30)));
        [Fact] public void A_blink_of_the_flags_does_not_end_it() => Assert.Equal(FilmStay.Longest, Run(t => (false, false, t != 5, false, 100, 40, 30)).Up);
        [Fact] public void Without_any_sign_it_goes_after_the_safety_time() => Assert.Equal((FilmStay.Longest, "safety time"), Run(_ => (false, false, true, false, -1, -1, -1)));
        [Fact] public void A_long_replay_of_the_goal_keeps_it_to_its_end() => Assert.Equal((68.25, "the replays are over"), Run(t => (false, t is >= 11 and < 66, true, false, 100, 40, 30)));
        [Fact] public void Seven_replays_with_short_gaps_are_one() => Assert.Equal((62.25, "the replays are over"), Run(t => (false, t is >= 10 and < 60 && t % 8 > 1.5, true, false, 100, 40, 30)));
        [Fact] public void A_replay_that_never_ends_does_not() => Assert.Equal((FilmStay.LongestReplay, "safety time"), Run(_ => (false, true, true, false, 100, 40, 30)));
        [Fact] public void The_next_clip_ends_it_but_not_a_replay_of_the_goal() => Assert.Equal((12, "the next clip runs"), Run(t => (false, t < 12, true, true, 160, 40, 30)));
        [Fact] public void The_clip_of_the_goal_itself_keeps_it() => Assert.Equal((20, "the next clip runs"), Run(t => (false, false, true, true, t < 20 ? 100 : 160, 40, 30)));
        [Fact] public void The_clock_running_on_ends_it() => Assert.Equal((9, "the clock went on"), Run(t => (false, false, true, false, 100, 40, t < 9 ? 32 : 33)));
        [Fact] public void Only_the_kick_from_the_spot_ends_it_not_the_ball_lying_there() => Assert.Equal((25, "kick-off"), Run(t => (false, false, true, false, 100, t < 8 ? 45 : t < 25 ? .2 : 6, 30)));
        [Fact] public void A_pass_through_the_middle_is_no_kick_off() => Assert.Equal(FilmStay.Longest, Run(t => (false, false, true, false, 100, t == 6 ? 1 : 20, 30)).Up);
        [Fact] public void The_time_FM_stands_still_does_not_count() => Assert.Equal(60 + FilmStay.Longest, Run(t => (t <= 60, false, t > 60, false, 100, 40, 30)).Up);
    }
}
