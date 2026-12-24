using System.Text.RegularExpressions;

namespace SeasonReview
{
    /// <summary>goal-one-v1: "시즌 12호 골" as the large count and the small words behind it. Words without a count come back as they are.</summary>
    internal static class GoalCount
    {
        private static readonly Regex Form = new(@"^(?:시즌 )?(\d{1,3})(호 골|호 도움|(?:st|nd|rd|th) (?:goal|assist))(?: this season)?$", RegexOptions.CultureInvariant);

        internal static (string Count, string Unit) Split(string line)
        {
            var hit = Form.Match(line ?? "");
            return hit.Success ? (hit.Groups[1].Value, hit.Groups[2].Value) : ("", line ?? "");
        }
    }
}
