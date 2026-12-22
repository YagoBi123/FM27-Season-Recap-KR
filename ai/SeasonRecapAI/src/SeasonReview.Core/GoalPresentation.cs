namespace SeasonReview
{
    // Dismiss, late bind and manual fold do not give the slot back to the band.
    internal sealed class GoalPresentation
    {
        private long _taken = -1;
        internal void Take(long serial) => _taken = serial;
        internal bool HasCard(long serial) => serial == _taken;
        internal static double Hold(bool broadcast) => broadcast ? 13d : 5d;
    }
}
