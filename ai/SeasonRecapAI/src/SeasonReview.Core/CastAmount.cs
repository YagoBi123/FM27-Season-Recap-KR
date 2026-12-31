using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    /// <summary>cast-amount-v1 (jacob 12-26 22:46 KST, card "A. 적게, 보통, 많이"): how many of the broadcast graphics one match may have. System only.
    /// ui.castmax = "shot:3,flow:1": how many of each group; no entry = as many as before. ui.castless = kinds that come once a match at most.
    /// What belongs to a goal and to the time before and after the match is not counted, nor is the penalty card: they come only then anyway.</summary>
    internal static class CastAmount
    {
        private static readonly string[] Shot = { "free", "wall", "sprint", "again", "dribble", "score", "open", "chase", "mouth", "keeper", "one", "tail", "offside", "bat", "miss", "clutch", "pull", "cross" };
        private static readonly string[] Free = { "long", "path", "film", "ghost", "hard", "board", "best", "race", "climb", "duel", "pen", "lead" };
        /// <summary>"shot", "flow" or "" for what is not counted. A kind nobody has named here counts as flow.</summary>
        internal static string Group(string kind) => Array.IndexOf(Free, kind) >= 0 ? "" : Array.IndexOf(Shot, kind) >= 0 ? "shot" : "flow";
        /// <summary>It can come more than once in a match, so that 덜 보기 means something.</summary>
        internal static bool Often(string kind) => kind is not ("xi" or "duel" or "race" or "climb" or "board" or "film" or "cross" or "run");

        /// <summary>The cap of a group, or -1 = none.</summary>
        internal static int Cap(string caps, string group)
        {
            foreach (string one in (caps ?? "").Split(','))
            {
                int at = one.IndexOf(':');
                if (at > 0 && one.AsSpan(0, at).Trim().SequenceEqual(group) && int.TryParse(one.AsSpan(at + 1), out int n) && n >= 0) return Math.Min(n, 99);
            }
            return -1;
        }
        /// <summary>How many of a cap may have been up by this minute: spread over the match, so that the first ten minutes do not use them all.</summary>
        internal static int By(int cap, int minute) => cap <= 0 ? cap : Math.Min(cap, (int)Math.Ceiling(cap * (Math.Clamp(minute, 0, 90) + 15) / 95d));

        internal static bool IsLess(string less, string kind) => Array.IndexOf((less ?? "").Split(','), kind) >= 0;

        /// <summary>Of what is switched on, what may still come now.</summary>
        internal static void Left(IEnumerable<string> on, HashSet<string> left, IReadOnlyDictionary<string, int> shown, string caps, string less, int minute)
        {
            left.Clear();
            bool Full(string group) { int cap = Cap(caps, group); return cap >= 0 && shown.Where(one => Group(one.Key) == group).Sum(one => one.Value) >= By(cap, minute); }
            bool shots = Full("shot"), flow = Full("flow");
            foreach (string kind in on)
                if (!(Group(kind) switch { "shot" => shots, "flow" => flow, _ => false }) && !(shown.TryGetValue(kind, out int times) && times > 0 && IsLess(less, kind))) left.Add(kind);
        }

        // ---- the lists as they are saved ----
        internal static string Without(string list, string kind, string none)
        {
            string all = string.Join(",", (list ?? "").Split(',').Where(k => k.Length > 0 && k != kind)); return all.Length == 0 ? none : all;
        }
        internal static string With(string list, string kind) => IsLess(list, kind) ? list : string.IsNullOrEmpty(list) ? kind : list + "," + kind;
    }
}
