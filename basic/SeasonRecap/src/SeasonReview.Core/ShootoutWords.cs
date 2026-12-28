namespace SeasonReview
{
    /// <summary>under-v1: what the next kick of a shootout decides, in a few words. Only arithmetic: every sentence holds whichever side kicks next. System only.</summary>
    internal static class ShootoutWords
    {
        /// <param name="us">Our goals.</param> <param name="ours">Our kicks taken.</param>
        internal static string Say(int us, int ours, int them, int theirs)
        {
            if (us < 0 || them < 0 || us > ours || them > theirs || ours + theirs == 0 || ours - theirs is > 1 or < -1) return "";
            int left = 5 - ours, right = 5 - theirs;
            if (ours >= 5 && theirs >= 5)
            {   // one each from here on
                int round = ours > theirs ? ours : theirs; left = round - ours; right = round - theirs;
                if (left == 0 && right == 0) { if (us != them) return ""; left = right = 1; }
            }
            if (us > them + right || them > us + left) return "";   // it is over
            string mine = left <= 0 ? "" : us + 1 > them + right ? "넣으면 이겨요" : them > us + left - 1 ? "못 넣으면 져요" : "";
            string other = right <= 0 ? "" : us > them + right - 1 ? "막으면 이겨요" : them + 1 > us + left ? "먹히면 져요" : "";
            if (mine + other != "") return mine == "" || theirs < ours && other != "" ? other : mine;   // the side that is a kick behind is next
            if (left > 0 && right > 0 && us + 1 > them + right - 1) return "넣고 막으면 이겨요";
            return "";
        }
    }
}
