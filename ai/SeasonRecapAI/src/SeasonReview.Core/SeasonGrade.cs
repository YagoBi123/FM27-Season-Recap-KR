using System;

namespace SeasonReview
{
    /// <summary>
    /// season-grade-v1: the grade of a SEASON average rating, shared by the in-game panel, the browser report and
    /// Yagobi (app.js seasonGrade: same table, keep both in step). The one-match scale (S 9.0 … B 7.0) puts almost
    /// every season average into B/C+, so seasons get their own table. Checked on three real seasons
    /// (recap-share 0단계: 55 players spread S 3 · A 8 · B+ 15 · B 9 · C+ 11 · C 7 · D 2).
    /// </summary>
    internal static class SeasonGrade
    {
        public static string Of(double rating)
        {
            if (rating <= 0) return "-";
            double r = Math.Round(rating, 2, MidpointRounding.AwayFromZero);
            return r >= 7.40 ? "S" : r >= 7.20 ? "A" : r >= 7.05 ? "B+" : r >= 6.92 ? "B" : r >= 6.80 ? "C+" : r >= 6.65 ? "C" : "D";
        }
    }
}
