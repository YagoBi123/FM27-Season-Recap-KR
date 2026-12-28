namespace SeasonReview
{
    // late-goal-v1 (jacob 12-24, LEY 2-0 MUN): FM can carry its "has a result" flag from kick-off to the whistle. The period is the
    // fresher word: while a half is being played the match is not over, whatever that flag and the clock say.
    internal static class MatchEnd
    {
        internal static bool Running(string period)
        {
            if (period is "FirstHalf" or "SecondHalf") return true;   // FM's own words, without making a string
            string p = (period ?? "").Replace(" ", "").Replace("-", "").Replace("_", "").ToLowerInvariant();
            return p is "firsthalf" or "secondhalf" or "1sthalf" or "2ndhalf" or "1st" or "2nd" or "1h" or "2h" or "전반" or "후반"
                or "extratimefirsthalf" or "extratimesecondhalf" or "firsthalfextratime" or "secondhalfextratime"
                or "extratime1sthalf" or "extratime2ndhalf" or "연장전반" or "연장후반";
        }
    }
}
