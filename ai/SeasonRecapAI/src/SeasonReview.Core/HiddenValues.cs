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
        /// <summary>capa-probe-v1: the binding names FM uses for CA / PA on a player. "CurrentAbility" / "PotentialAbility" were a guess
        /// (PC 12-09: never answered on FM27); the name probe replaces them with what the running game declares.</summary>
        public static volatile string[] CaNames = { "CurrentAbility" }, PaNames = { "PotentialAbility" };
        /// <summary>The paths a player row asks for (read only while the opt-in is on; the reader skips them otherwise).</summary>
        public static string[] AbilityPaths
        {
            get
            {
                var list = new System.Collections.Generic.List<string>();
                foreach (var n in CaNames) { list.Add(n); list.Add(n + ".PropertyValue"); }
                foreach (var n in PaNames) { list.Add(n); list.Add(n + ".PropertyValue"); }
                return list.ToArray();
            }
        }
        /// <summary>Names (never values) of ability-like fields met while the opt-in is on, to check the game's naming.</summary>
        public static readonly ConcurrentDictionary<string, byte> AbilityNamesSeen = new(StringComparer.Ordinal);
        /// <summary>capa-probe-v1: "Type::Name" of every ability-like binding name the probe found (names only), and its state.</summary>
        public static readonly ConcurrentDictionary<string, byte> AbilityProbeFound = new(StringComparer.Ordinal);
        public static volatile bool ProbeWanted;
        public static volatile string ProbeState = "";

        /// <summary>CA (or PA) from a row: the first of the known names that answers a number 1-200.</summary>
        public static int? ReadAbility(Func<string, string> get, bool potential)
        {
            foreach (var n in potential ? PaNames : CaNames)
                foreach (var path in new[] { n, n + ".PropertyValue" })
                {
                    var text = get(path);
                    if (string.IsNullOrWhiteSpace(text)) continue;
                    if (double.TryParse(text.Trim(), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var v) && v >= 1 && v <= 200)
                        return (int)Math.Round(v);
                }
            return null;
        }

        private static bool In(string[] names, string name)
        {
            foreach (var n in names) if (n.Equals(name, StringComparison.OrdinalIgnoreCase)) return true;
            return false;
        }

        private static bool AbilityAllowed(string name) =>
            AbilityMode >= 1 && In(CaNames, name) || AbilityMode >= 2 && In(PaNames, name);

        public static bool IsHidden(string name)
        {
            if (string.IsNullOrEmpty(name)) return false;
            if (AbilityMode >= 1)
            {
                if (AbilityAllowed(name)) return false;
                if (AbilityNamesSeen.Count < 40 && (name.IndexOf("ability", StringComparison.OrdinalIgnoreCase) >= 0 || name.IndexOf("potential", StringComparison.OrdinalIgnoreCase) >= 0))
                    AbilityNamesSeen.TryAdd(name, 0);
            }
            return Restricted(name.AsSpan());
        }

        private static bool Restricted(ReadOnlySpan<char> name)
        {
            foreach (var fragment in Fragments)
                if (name.IndexOf(fragment.AsSpan(), StringComparison.OrdinalIgnoreCase) >= 0)
                    return true;
            return name.Equals("ca".AsSpan(), StringComparison.OrdinalIgnoreCase)
                   || name.Equals("pa".AsSpan(), StringComparison.OrdinalIgnoreCase);
        }

        /// <summary>True if any dot-separated segment of a binding path is a hidden value.</summary>
        public static bool IsHiddenPath(string path)
        {
            if (string.IsNullOrEmpty(path)) return false;
            if (path.IndexOf('.') < 0) return IsHidden(path);
            // Check the same segments without a string[] + substrings on every
            // Player.Name, etc. Keep the opt-in check and name probe unchanged.
            if (AbilityMode >= 1)
            {
                foreach (var segment in path.Split('.'))
                    if (IsHidden(segment)) return true;
                return false;
            }
            ReadOnlySpan<char> tail = path.AsSpan();
            while (true)
            {
                int dot = tail.IndexOf('.');
                if (dot < 0) return Restricted(tail);
                if (Restricted(tail[..dot])) return true;
                tail = tail[(dot + 1)..];
            }
        }
    }
}
