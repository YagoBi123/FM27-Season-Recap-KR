namespace SeasonReview
{
    /// <summary>
    /// goal-pair-v1 (jacob 12-23 '우리 goal에 골 넣은 선수랑 어시 선수 나오는 방식으로'): who scored and who set it up, for the line under our GOAL scene.
    /// System only. ReportPanel._goalPair is null while no name is known; _goalPairSerial goes up with every change.
    /// </summary>
    internal sealed record GoalPair(GoalPair.Person Scorer, GoalPair.Person Assist, GoalPair.GoalKind Kind, bool Theirs, string Minute)
    {
        internal enum GoalKind : byte { Goal, Penalty, Own }

        /// <summary>SeasonGoals / SeasonAssists count this goal too and are the scorer card's own figures; null = not known for certain.</summary>
        internal sealed record Person(string Name, int? No, int? Today, int? SeasonGoals, int? SeasonAssists);
    }

    /// <summary>
    /// fm-line-v1: when FM's own goal line (its lower third) has to be out of the way. No FM or Unity in here; milliseconds are monotonic.
    /// It is only kept away while our GOAL scene names the players. Scene off, no scene for this goal, or a scene without names: FM's line is back.
    /// </summary>
    internal sealed class FmLineGate
    {
        internal const int WaitScene = 5000, WaitNames = 2500;
        private bool _open, _named, _gaveUp;
        private long _openAt, _plateAt, _nameAt;

        internal void Clear() { _open = _named = _gaveUp = false; _openAt = _plateAt = _nameAt = 0; }

        /// <param name="line">FM's goal line is up now.</param>
        /// <param name="may">The GOAL overlay is on and working, and this goal is one it plays (our goal, or theirs with that switch on).</param>
        /// <param name="plate">Our GOAL scene is on the screen.</param>
        /// <param name="names">Its scorer line is on the screen.</param>
        internal bool Away(long ms, bool line, bool may, bool plate, bool names)
        {
            if (names) _nameAt = ms;
            if (!line) { _open = false; return false; }
            if (!_open) { _open = true; _openAt = ms; _plateAt = 0; _gaveUp = false; _named = _nameAt > 0 && ms - _nameAt < 6000; }   // our scene may have been first
            if (!may) return false;
            if (names) _named = true;
            if (_named) return true;       // the players were shown: FM's copy of them stays away until it closes
            if (plate && _plateAt == 0) _plateAt = ms;
            if (_gaveUp) return false;     // once back it stays; no blinking
            bool wait = _plateAt > 0 ? ms - _plateAt < WaitNames : ms - _openAt < WaitScene;
            if (!wait) _gaveUp = true;
            return wait;
        }
    }
}
