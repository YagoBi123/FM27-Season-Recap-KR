using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    internal sealed record RatingPart(string Key, int Score, int Max);

    internal sealed record ManagerScore(int Total, string Grade, List<RatingPart> Parts);

    /// <summary>
    /// The manager's season as a score out of 100, from what the report already knows: league
    /// finish against the table and the media prediction, cup runs, points per game, the change
    /// in the club's balance, and how the squad was used. Missing data scores the middle of its
    /// range, so an unreadable section never decides the grade.
    /// </summary>
    internal static class ManagerRating
    {
        public static ManagerScore Compute(SeasonData d)
        {
            var parts = new List<RatingPart>
            {
                new("rating.league", League(d), 40),
                new("rating.cups", Cups(d), 20),
                new("rating.form", Form(d), 15),
                new("rating.finance", Finance(d), 15),
                new("rating.squad", Squad(d), 10),
            };
            int total = Math.Max(0, Math.Min(100, parts.Sum(part => part.Score)));
            return new ManagerScore(total, Grade(total), parts);
        }

        public static string Grade(int total) =>
            total >= 92 ? "S" : total >= 85 ? "A+" : total >= 78 ? "A" : total >= 72 ? "A-" : total >= 66 ? "B+"
            : total >= 60 ? "B" : total >= 54 ? "B-" : total >= 48 ? "C+" : total >= 42 ? "C" : total >= 34 ? "D" : "F";

        private static int Clamp(double value, int max) => (int)Math.Max(0, Math.Min(max, Math.Round(value)));

        private static int League(SeasonData d)
        {
            if (d.Division != null && d.ConfirmedTitles.Contains(d.Division)) return 40;
            if (d.LeaguePosition is not int position || d.LeagueSize is not int size || size < 2) return 20;
            double table = 1.0 - (position - 1) / (double)(size - 1);
            double expectation = d.MediaPrediction is int predicted && predicted > 0
                ? Math.Max(-10, Math.Min(14, (predicted - position) * 2.0))
                : 4;
            return Clamp(26 * table + 6 + expectation, 40);
        }

        private static int Cups(SeasonData d)
        {
            var cups = d.Cups.Where(c => !c.PlayOff && c.Competition != null).ToList();
            if (cups.Count == 0) return 10;
            int titles = cups.Count(c => d.ConfirmedTitles.Contains(c.Competition));
            double wins = cups.Sum(c => Math.Min(c.Won, 6));
            return Clamp(titles * 12 + wins * 1.5 + 3, 20);
        }

        private static int Form(SeasonData d)
        {
            if (d.Total == null || d.Total.Played == 0) return 8;
            double perGame = (d.PointsFromTable ?? d.Total.Points) / (double)d.Total.Played;
            return Clamp(15 * perGame / 2.4, 15);
        }

        private static int Finance(SeasonData d)
        {
            if (d.BalanceStart is not double start || d.BalanceEnd is not double end) return 8;
            double scale = d.Income is double income && income > 0 ? income : Math.Max(Math.Abs(start), 1_000_000);
            return Clamp(10 + (end - start) / scale * 25, 15);
        }

        private static int Squad(SeasonData d)
        {
            var squad = d.Squad.Where(p => p.Minutes > 0).ToList();
            if (squad.Count == 0) return 5;
            double minutes = squad.Sum(p => (double)p.Minutes);
            double youth = minutes > 0 ? squad.Where(p => p.Age > 0 && p.Age <= 21).Sum(p => (double)p.Minutes) / minutes : 0;
            var regulars = squad.Where(p => p.AverageRating > 0).OrderByDescending(p => p.Minutes).Take(11).ToList();
            double rating = regulars.Count == 0 ? 6.9 : regulars.Average(p => p.AverageRating);
            return Clamp(Math.Min(5, youth * 25) + Math.Max(0, Math.Min(5, (rating - 6.6) / 0.6 * 5)), 10);
        }
    }
}
