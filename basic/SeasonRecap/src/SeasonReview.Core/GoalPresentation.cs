namespace SeasonReview
{
    // Dismiss, late bind and manual fold do not give the slot back to the band.
    internal sealed class GoalPresentation
    {
        private long _taken = -1;
        internal void Take(long serial) => _taken = serial;
        internal bool HasCard(long serial) => serial == _taken;
        internal static double Hold(bool broadcast) => broadcast ? 15d : 5d;
        /// <summary>many-goals-v1 (jacob 12-27): from our fourth goal of a match on the scorer card stands 8 s. A time the user chose himself stays.</summary>
        internal static double Many(double hold, int goals) => goals >= 4 && hold == Hold(true) ? 8d : hold;
    }
}
