using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    /// <summary>
    /// The visible attributes (1-20) the player cards are built from, and the FIFA-style card
    /// numbers made from them: six face stats and an overall weighted by position.
    /// </summary>
    internal static class PlayerAttributes
    {
        /// <summary>Attribute names as the game's player reference has them ("Attribute" + name).</summary>
        public static readonly string[] Names =
        {
            "Acceleration", "Pace", "Finishing", "LongShots", "Composure", "Movement", "Passing", "Vision", "Crossing",
            "Dribbling", "FirstTouch", "Technique", "Agility", "Balance", "Tackling", "Marking", "Positioning",
            "Anticipation", "Heading", "Strength", "Stamina", "JumpingReach", "Aggression", "Decisions", "WorkRate",
            "Reflexes", "Handling", "OneOnOnes", "CommandOfArea", "Kicking", "Throwing", "AerialReach",
        };

        /// <summary>
        /// v5.12: the other visible attributes (mental, set pieces, goalkeeping extras) the scouting desk
        /// scores roles with. Read for the first team and the shortlist only; hidden values are never read.
        /// </summary>
        public static readonly string[] Extra =
        {
            "Concentration", "Bravery", "Teamwork", "Determination", "Flair", "Leadership",
            "Corners", "FreeKicks", "PenaltyTaking", "LongThrows", "NaturalFitness",
            "Communication", "Eccentricity", "RushingOut", "TendencyToPunch",
        };

        /// <summary>Every visible attribute Yagobi may read.</summary>
        public static readonly string[] All = Names.Concat(Extra).Distinct().ToArray();

        /// <summary>Fewer readable attributes than this: the card falls back to the season numbers.</summary>
        public const int Needed = 16;

        /// <summary>Reads "14", or a scouted range such as "11-15" (its middle); anything else is skipped.</summary>
        public static Dictionary<string, double> Read(Func<string, string> get) => Read(get, out _);

        // Keep the original endpoints alongside the sortable midpoint in the same pass.
        public static Dictionary<string, double> Read(Func<string, string> get, out Dictionary<string, int[]> ranges)
        {
            ranges = null;
            var values = new Dictionary<string, double>(StringComparer.Ordinal);
            foreach (var name in All)
            {
                string text = get(name);
                if (string.IsNullOrWhiteSpace(text)) continue;
                var numbers = new List<double>();
                var digits = "";
                foreach (char c in text + " ")
                {
                    if (char.IsDigit(c)) { digits += c; continue; }
                    if (digits.Length > 0 && double.TryParse(digits, NumberStyles.None, CultureInfo.InvariantCulture, out var n)) numbers.Add(n);
                    digits = "";
                }
                if (numbers.Count == 0 || numbers.Count > 2) continue;
                double value = numbers.Average();
                if (value >= 1 && value <= 20)
                {
                    values[name] = value;
                    if (numbers.Count == 2) AddRange(ref ranges, name, (int)numbers[0], (int)numbers[1]);
                }
            }
            return values;
        }

        private static void AddRange(ref Dictionary<string, int[]> ranges, string name, int a, int b)
        {
            int lo = Math.Min(a, b), hi = Math.Max(a, b);
            if (lo >= 1 && hi <= 20 && lo < hi)
                (ranges ??= new Dictionary<string, int[]>(StringComparer.Ordinal))[name] = new[] { lo, hi };
        }

        /// <summary>attr-range-v1 (PC mask check 12-09: on a masking-ON save FM gives '13-17'; <see cref="Read(Func{string,string})"/> keeps the midpoint for
        /// sorting): the ranges themselves, so the page can show them as ranges and mark grades as 추정. Null when every value is exact.</summary>
        public static Dictionary<string, int[]> ReadRanges(Func<string, string> get)
        {
            Dictionary<string, int[]> o = null;
            foreach (var name in All)
            {
                string text = get(name);
                if (string.IsNullOrWhiteSpace(text)) continue;
                var numbers = new List<int>();
                var digits = "";
                foreach (char c in text + " ")
                {
                    if (char.IsDigit(c)) { digits += c; continue; }
                    if (digits.Length > 0 && int.TryParse(digits, NumberStyles.None, CultureInfo.InvariantCulture, out var n)) numbers.Add(n);
                    digits = "";
                }
                if (numbers.Count != 2) continue;
                AddRange(ref o, name, numbers[0], numbers[1]);
            }
            return o;
        }

        /// <summary>One attribute (1-20) on the card scale.</summary>
        public static int CardValue(double attribute) => (int)Math.Round(Math.Max(20, Math.Min(97, 25 + attribute * 3.6)));

        private static double A(Dictionary<string, double> a, string name) => a.TryGetValue(name, out var v) ? v : 10;

        /// <summary>A weighted mean of attributes (1-20) put on the FIFA scale (about 30-97).</summary>
        private static int Stat(Dictionary<string, double> a, params (string Name, double Weight)[] parts)
        {
            double sum = 0, weights = 0;
            foreach (var (name, weight) in parts)
            {
                if (!a.ContainsKey(name)) continue;
                sum += a[name] * weight;
                weights += weight;
            }
            double value = weights > 0 ? sum / weights : 10;
            return CardValue(value);
        }

        /// <summary>
        /// The six face stats, in card order: outfield PAC SHO PAS DRI DEF PHY; goalkeepers DIV HAN KIC REF SPD POS.
        /// </summary>
        /// <summary>Card stat keys and the attributes (with weights) each is made of.</summary>
        public static readonly (string Key, (string Name, double Weight)[] Parts)[] FieldRecipes =
        {
            ("pac", new[] { ("Acceleration", 0.45), ("Pace", 0.55) }),
            ("sho", new[] { ("Finishing", 0.45), ("LongShots", 0.2), ("Composure", 0.2), ("Movement", 0.15) }),
            ("pas", new[] { ("Passing", 0.5), ("Vision", 0.3), ("Crossing", 0.2) }),
            ("dri", new[] { ("Dribbling", 0.35), ("FirstTouch", 0.25), ("Technique", 0.2), ("Agility", 0.1), ("Balance", 0.1) }),
            ("def", new[] { ("Tackling", 0.3), ("Marking", 0.3), ("Positioning", 0.2), ("Anticipation", 0.1), ("Heading", 0.1) }),
            ("phy", new[] { ("Strength", 0.35), ("Stamina", 0.3), ("JumpingReach", 0.2), ("Aggression", 0.15) }),
        };

        public static readonly (string Key, (string Name, double Weight)[] Parts)[] KeeperRecipes =
        {
            ("div", new[] { ("Reflexes", 0.5), ("Agility", 0.3), ("OneOnOnes", 0.2) }),
            ("han", new[] { ("Handling", 0.7), ("AerialReach", 0.3) }),
            ("kic", new[] { ("Kicking", 0.6), ("Throwing", 0.4) }),
            ("ref", new[] { ("Reflexes", 0.75), ("OneOnOnes", 0.25) }),
            ("spd", new[] { ("Acceleration", 0.5), ("Pace", 0.5) }),
            ("pos", new[] { ("Positioning", 0.4), ("CommandOfArea", 0.35), ("Decisions", 0.25) }),
        };

        /// <summary>Overall weights of the six stats (card order) by position group.</summary>
        public static readonly (string Positions, double[] Weights)[] OverallWeights =
        {
            ("ST", new[] { 0.15, 0.45, 0.1, 0.2, 0.0, 0.1 }),
            ("LW · RW · LM · RM", new[] { 0.25, 0.2, 0.2, 0.3, 0.0, 0.05 }),
            ("CAM", new[] { 0.1, 0.25, 0.3, 0.3, 0.0, 0.05 }),
            ("CM", new[] { 0.05, 0.1, 0.35, 0.2, 0.15, 0.15 }),
            ("CDM", new[] { 0.05, 0.0, 0.2, 0.1, 0.4, 0.25 }),
            ("LB · RB", new[] { 0.25, 0.0, 0.15, 0.1, 0.35, 0.15 }),
            ("CB", new[] { 0.1, 0.0, 0.05, 0.0, 0.55, 0.3 }),
            ("GK", new[] { 0.25, 0.2, 0.05, 0.3, 0.0, 0.2 }),
        };

        private static double[] WeightsFor(string position)
        {
            string group = position switch
            {
                "LW" or "RW" or "LM" or "RM" => "LW · RW · LM · RM",
                "LB" or "RB" => "LB · RB",
                "ST" or "CAM" or "CDM" or "CB" or "GK" => position,
                _ => "CM",
            };
            return OverallWeights.First(w => w.Positions == group).Weights;
        }

        public static int[] FaceStats(Dictionary<string, double> a, bool keeper) =>
            (keeper ? KeeperRecipes : FieldRecipes).Select(recipe => Stat(a, recipe.Parts)).ToArray();

        /// <summary>The card's base overall: the face stats weighted for the position (FIFA-like),
        /// with a little of the decision making every position needs.</summary>
        public static int Overall(Dictionary<string, double> a, int[] face, string position)
        {
            double[] w = WeightsFor(position);
            double overall = 0;
            for (int i = 0; i < 6; i++) overall += face[i] * w[i];
            // Decisions and anticipation lift every position a little, as reading the game does.
            double mind = (A(a, "Decisions") + A(a, "Anticipation")) / 2;
            overall += (mind - 12) * 0.6;
            return (int)Math.Round(Math.Max(40, Math.Min(97, overall)));
        }
    }
}
