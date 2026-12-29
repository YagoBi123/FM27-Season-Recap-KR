using System;

namespace SeasonReview
{
    /// <summary>
    /// slow-v1 (jacob 12-28 "저 오버레이나올때 잠시 슬로우모션처럼 자동으로 돌릴수있나?"): how fast the picture runs while a graphic lies on the grass.
    /// Only the time says it: nothing has to be put back, after All ms the factor is 1 whatever happened in between.
    /// </summary>
    internal sealed class CastSlow
    {
        internal const double Low = .45;
        internal const int Wait = 250, Into = 350, Hold = 2000, Out = 700, All = Wait + Into + Hold + Out, Most = 4, Gap = 60000;
        /// <summary>Seconds of the match that the user sees later than without it.</summary>
        internal const double Cost = (1 - Low) * (Into / 2d + Hold + Out / 2d) / 1000;
        // What happens at one moment and place. Not the replay of a goal, the counts of a whole half, or what follows a man for as long as he runs.
        private static readonly string[] Kinds = { "sprint", "dribble", "pull", "open", "wall", "offside", "over", "count", "back", "keeper" };
        private long _from = long.MinValue; private int _times;

        // A completed test can leave its slow flag behind. Only a live trial scene may use it.
        internal static bool Enabled(string setting, bool trial, bool trialSlow) => setting == "1" || (trial && trialSlow);

        internal static bool Suits(string kind) => Array.IndexOf(Kinds, kind) >= 0;

        internal static double Factor(double ms)
        {
            ms -= Wait; if (!(ms > 0) || ms >= All - Wait) return 1;
            double q = ms < Into ? ms / Into : ms < Into + Hold ? 1 : 1 - (ms - Into - Hold) / Out;
            return 1 - (1 - Low) * q * q * (3 - 2 * q);
        }

        internal bool Runs(long now) => _from != long.MinValue && now >= _from && now - _from < All;
        internal double At(long now) => Runs(now) ? Factor(now - _from) : 1;
        /// <summary>left: seconds of the clip that are still to come, -1 = not known. free: the test, as often as it likes.</summary>
        internal bool Start(string kind, double left, long now, bool free)
        {
            if (!Suits(kind) || left < 1.5 || Runs(now) || !free && (_times >= Most || _from != long.MinValue && now - _from < Gap)) return false;
            _from = now; _times++; return true;
        }
        internal void Stop() { if (_from != long.MinValue) _from = Math.Min(_from, Environment.TickCount64 - All); }
        /// <summary>FM stood still all the while (paused just then): nobody saw it, so it does not count.</summary>
        internal void Unseen() { if (_times > 0) _times--; _from = long.MinValue; }
        internal void Reset() { _from = long.MinValue; _times = 0; }
    }
}
