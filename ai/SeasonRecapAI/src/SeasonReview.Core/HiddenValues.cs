using System;
using System.Collections.Concurrent;

namespace SeasonReview
{
    /// <summary>
    /// Guards against hidden game values (CA/PA, hidden attributes, debug data) ever reaching
    /// a log or a file. Anything whose name matches is skipped entirely, name included.
    /// </summary>
    internal static class HiddenValues
    {
        private static readonly string[] Fragments =
        {
            "ability", "potential", "hidden", "debug", "proneness", "personality",
            "adaptability", "ambition", "controversy", "loyalty", "pressure", "professional",
            "sportsmanship", "temperament", "consistency", "dirtiness", "importantmatches",
            "versatility", "susceptib", "injuryrisk", "riskfactor",
        };

        /// <summary>v5.17.5: the person's own opt-in in Yagobi's settings (CA/PA 보기). 0 = off (default), 1 = CA, 2 = CA and PA.
        /// Only these two exact values are let through; every other hidden value stays hidden.</summary>
        public static volatile int AbilityMode;
        public static readonly string[] AbilityPaths = { "CurrentAbility", "PotentialAbility", "CurrentAbility.PropertyValue", "PotentialAbility.PropertyValue" };
        /// <summary>Names (never values) of ability-like fields met while the opt-in is on, to check the game's naming.</summary>
        public static readonly ConcurrentDictionary<string, byte> AbilityNamesSeen = new(StringComparer.Ordinal);

        private static bool AbilityAllowed(string name) =>
            AbilityMode >= 1 && name.Equals("CurrentAbility", StringComparison.OrdinalIgnoreCase)
            || AbilityMode >= 2 && name.Equals("PotentialAbility", StringComparison.OrdinalIgnoreCase);

        public static bool IsHidden(string name)
        {
            if (string.IsNullOrEmpty(name)) return false;
            if (AbilityMode >= 1)
            {
                if (AbilityAllowed(name)) return false;
                if (AbilityNamesSeen.Count < 40 && (name.IndexOf("ability", StringComparison.OrdinalIgnoreCase) >= 0 || name.IndexOf("potential", StringComparison.OrdinalIgnoreCase) >= 0))
                    AbilityNamesSeen.TryAdd(name, 0);
            }
            foreach (var fragment in Fragments)
                if (name.IndexOf(fragment, StringComparison.OrdinalIgnoreCase) >= 0)
                    return true;
            return name.Equals("ca", StringComparison.OrdinalIgnoreCase)
                   || name.Equals("pa", StringComparison.OrdinalIgnoreCase);
        }

        /// <summary>True if any dot-separated segment of a binding path is a hidden value.</summary>
        public static bool IsHiddenPath(string path)
        {
            if (string.IsNullOrEmpty(path)) return false;
            foreach (var segment in path.Split('.'))
                if (IsHidden(segment)) return true;
            return false;
        }
    }
}
