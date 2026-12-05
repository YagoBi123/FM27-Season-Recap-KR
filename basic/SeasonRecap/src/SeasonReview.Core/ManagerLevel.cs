using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>Where a manager stands: the level, the experience in it and to the next one.</summary>
    internal sealed record LevelState(int Level, int Xp, int LevelStart, int NextLevel)
    {
        public bool Max => Level >= ManagerLevel.MaxLevel;
        public double Progress => Max ? 1 : Math.Max(0, Math.Min(1, (Xp - LevelStart) / (double)Math.Max(1, NextLevel - LevelStart)));
        /// <summary>0 … 10: a new title every five levels.</summary>
        public int TitleIndex => Math.Min(10, Level / 5);
    }

    /// <summary>One source of a season's experience, e.g. achievements or a league title.</summary>
    internal sealed record XpPart(string Key, int Amount, int Count);

    /// <summary>
    /// The manager level: experience earned season by season over the whole career (every club),
    /// from the achievement score plus bonuses for trophies, promotions, continental places and
    /// finishing a season. 50 levels; each needs a little more than the one before.
    /// </summary>
    internal static class ManagerLevel
    {
        public const int MaxLevel = 50;
        public const int LeagueTitleXp = 150, TrophyXp = 60, PromotionXp = 80, ContinentalXp = 40, SeasonXp = 30;

        /// <summary>Total experience needed to reach a level (level 1 needs none).</summary>
        public static int Need(int level) =>
            level <= 1 ? 0 : (int)Math.Round(30 * Math.Pow(Math.Min(level, MaxLevel) - 1, 1.6));

        public static LevelState For(int xp)
        {
            xp = Math.Max(0, xp);
            int level = 1;
            while (level < MaxLevel && xp >= Need(level + 1)) level++;
            return new LevelState(level, xp, Need(level), level < MaxLevel ? Need(level + 1) : Need(MaxLevel));
        }

        /// <summary>One season's experience and where it came from.</summary>
        public static List<XpPart> Season(int? badgeScore, bool champion, int titles, string zone, bool complete)
        {
            var parts = new List<XpPart>();
            if (badgeScore is int score && score > 0) parts.Add(new XpPart("badges", score, 1));
            if (champion) parts.Add(new XpPart("league", LeagueTitleXp, 1));
            int cups = Math.Max(0, titles - (champion ? 1 : 0));
            if (cups > 0) parts.Add(new XpPart("trophies", cups * TrophyXp, cups));
            // lv-src-v1: the table zone is only final once the season is over. Mid-season it follows the live
            // position, so counting it made the level flip (e.g. Lv.7 <-> Lv.8) as the club moved in and out of a zone.
            if (complete && !champion && zone == "up") parts.Add(new XpPart("promotion", PromotionXp, 1));
            if (complete && zone != null && zone.StartsWith("europe", StringComparison.Ordinal)) parts.Add(new XpPart("continental", ContinentalXp, 1));
            if (complete) parts.Add(new XpPart("season", SeasonXp, 1));
            return parts;
        }

        public static int Sum(List<XpPart> parts)
        {
            int total = 0;
            foreach (var part in parts) total += part.Amount;
            return total;
        }
    }
}
