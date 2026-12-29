using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    public class CastSlowTests
    {
        [Fact] public void SlowFlagOnlyOverridesTheSettingDuringATrial()
        {
            Assert.False(CastSlow.Enabled("", trial: false, trialSlow: false));
            Assert.True(CastSlow.Enabled("1", trial: false, trialSlow: false));
            Assert.False(CastSlow.Enabled("0", trial: true, trialSlow: false));
            Assert.True(CastSlow.Enabled("0", trial: true, trialSlow: true));
            Assert.False(CastSlow.Enabled("0", trial: false, trialSlow: true)); // test over, same file
            Assert.True(CastSlow.Enabled("1", trial: false, trialSlow: true));
        }

        [Fact] public void GoesDownSoftlyAndComesBackByItself()
        {
            double was = 1, sum = 0; for (int ms = 0; ms <= CastSlow.All + 5000; ms += 10)
            {
                double f = CastSlow.Factor(ms); Assert.InRange(f, CastSlow.Low - 1e-9, 1); Assert.True(System.Math.Abs(f - was) < .03); was = f; sum += (1 - f) * .01;
                if (ms <= CastSlow.Wait || ms >= CastSlow.All) Assert.Equal(1, f);
            }
            Assert.Equal(CastSlow.Low, CastSlow.Factor(1500), 6); Assert.Equal(CastSlow.Cost, sum, 1);
            Assert.Equal(1, CastSlow.Factor(-1e12)); Assert.Equal(1, CastSlow.Factor(double.NaN));
        }

        [Fact] public void OnlyAFewInAMatch()
        {
            var c = new CastSlow(); Assert.Equal(1, c.At(0)); Assert.False(c.Start("path", 9, 0, false)); Assert.False(c.Start("open", 1, 0, false)); Assert.False(c.Start("open", -1, 0, false));
            for (int i = 0; i < CastSlow.Most; i++) { long t = 1000 + i * (long)CastSlow.Gap; Assert.True(c.Start("open", 5, t, false)); Assert.True(c.At(t + 1500) < .5); Assert.False(c.Start("wall", 5, t + 100, true)); Assert.False(c.Start("wall", 5, t + 5000, false)); Assert.Equal(1, c.At(t + CastSlow.All)); }
            Assert.False(c.Start("open", 5, 9_000_000, false)); Assert.True(c.Start("open", 5, 9_000_000, true)); c.Reset(); Assert.Equal(1, c.At(9_000_100)); Assert.True(c.Start("open", 5, 9_100_000, false));
        }

        [Fact] public void OneThatNobodySawDoesNotCount()
        {
            var c = new CastSlow(); c.Unseen(); for (int i = 0; i < 9; i++) { Assert.True(c.Start("open", 5, 1000 + i * 5000, false)); c.Unseen(); }
            Assert.True(c.Start("open", 5, 90_000, false)); Assert.False(c.Start("open", 5, 100_000, false));
        }

        [Fact] public void StopIsAtOnce()
        {
            var c = new CastSlow(); long now = System.Environment.TickCount64; Assert.True(c.Start("open", 5, now - 1000, false)); Assert.True(c.At(now) < 1); c.Stop(); Assert.Equal(1, c.At(System.Environment.TickCount64)); c.Stop();
        }
    }
}
