namespace SeasonReview
{
    // No FM or Unity dependencies. One instance per ReportPanel. Milliseconds are monotonic.
    // A visible banner on entry cannot be paired with the first score change.
    internal sealed class NativeGoalWindow
    {
        internal int Our = -1;
        internal int Their = -1;
        internal long Edge = -1;
        internal long Rise = -1;
        internal bool Visible = false;
        internal bool BlockNext = false;
        internal bool ScoredAgainst;
        internal long TheirDownAt = -1;
        internal int Serial = 0;
        internal long DownAt = -1;

        internal void Clear()
        {
            this.Our = -1;
            this.Their = -1;
            this.Edge = -1;
            this.Rise = -1;
            this.Visible = false;
            this.BlockNext = false;
            this.Serial = 0;
            this.DownAt = TheirDownAt = -1;
            ScoredAgainst = false;
        }

        internal bool Sample(long ms, int ours, int theirs, bool banner, bool includeTheirs = false)
        {
            if (ours < 0 || theirs < 0) { this.Clear(); return false; }
            if (this.Our < 0)
            {
                this.Our = ours;
                this.Their = theirs;
                this.Visible = banner;
                return false;
            }
            bool changed = ours != this.Our || theirs != this.Their;
            bool down = ours < this.Our || theirs < this.Their;
            bool single = ours == this.Our + 1 && theirs == this.Their;
            bool against = includeTheirs && theirs == this.Their + 1 && ours == this.Our;
            bool opening = banner && !this.Visible;
            this.Visible = banner;
            if (!banner && this.Edge >= 0)
            {
                this.Edge = -1;
                this.Rise = -1;
            }
            if (changed)
            {
                bool ourDrop = ours < Our;
                if (theirs < Their) TheirDownAt = ms;
                this.Our = ours;
                this.Their = theirs;
                // ng-void-v1 (PC kit9 m3: VAR took back the 10′ goal → the block stayed for 13 minutes and the real 23′ goal got
                //   no quick card). The block only covers the same goal coming back, so it ends 30 s after the score went down.
                if (this.BlockNext && this.DownAt >= 0 && ms - this.DownAt > 30000) this.BlockNext = false;
                // A withdrawal blocks only a quick re-award for that same side.
                bool allowed = (single && !BlockNext) || (against && (TheirDownAt < 0 || ms - TheirDownAt > 30000));
                if (ourDrop || (down && !includeTheirs)) { BlockNext = true; DownAt = ms; }
                else if (single) BlockNext = false;
                if (against) TheirDownAt = -1;
                // A single uninterrupted banner cannot serve two increases.
                if (!allowed || (this.Rise >= 0 && this.Edge >= 0 && !opening))
                {
                    this.Edge = -1;
                    this.Rise = -1;
                    return false;
                }
                ScoredAgainst = against;
                this.Rise = ms;
                this.Serial++;
            }
            if (opening) this.Edge = ms;
            // Accept the banner up to 6 s ahead of the released score, or 3 s after. ng-early-v1 (PC kc35 m16 60′: FM lower third opened
            //   4.3 s before our released rise → no pair). Still one uninterrupted type-2 banner; minute/side checks and the record guard stay.
            if (this.Edge < 0 || this.Rise < 0) return false;
            if (this.Rise - this.Edge > 6000 || this.Edge - this.Rise > 3000 ||
                ms - this.Rise > 6000 || ms < this.Rise || ms < this.Edge) return false;
            return true;
        }

        internal static bool Eligible(long id, int ours, int opponents, int eventMinute, int clockMinute,
            bool active, bool blocked, bool sameFixture, bool sameReleasedScore)
        {
            return id > 0 && ours == 1 && opponents == 0 && active && !blocked &&
                sameFixture && sameReleasedScore && eventMinute > 0 && clockMinute > 0 &&
                eventMinute <= 150 && clockMinute <= 150 &&
                eventMinute - clockMinute <= 1 && clockMinute - eventMinute <= 1;
        }
    }
}
