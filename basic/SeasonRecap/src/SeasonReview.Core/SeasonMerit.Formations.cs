using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    internal sealed class MeritXI
    {
        public string Name;
        public int Total, Filled;
        internal int Fit;   // Total less the points for men out of their role; only ranks the shapes
        public MeritSlot[] Slots = Array.Empty<MeritSlot>();
    }

    internal sealed class MeritSlot
    {
        public string Role, Id;
        public int Row, Col;
        public string[] Candidates = Array.Empty<string>();
    }

    internal sealed partial class SeasonMerit
    {
        // Each row runs left to right as viewed from behind our goalkeeper.
        private static readonly string[][] Systems =
        {
            new[] { "4-4-2",   "GK", "DL DC DC DR",    "ML MC MC MR",      "ST ST" },
            new[] { "4-3-3",   "GK", "DL DC DC DR",    "MC DM MC",         "AML ST AMR" },
            new[] { "4-2-3-1", "GK", "DL DC DC DR",    "DM DM",            "AML AMC AMR", "ST" },
            new[] { "3-5-2",   "GK", "DC DC DC",       "WBL MC DM MC WBR", "ST ST" },
            new[] { "5-3-2",   "GK", "DL DC DC DC DR", "MC DM MC",         "ST ST" },
            new[] { "4-1-4-1", "GK", "DL DC DC DR",    "DM",               "ML MC MC MR", "ST" }
        };

        private static readonly Regex PositionText = new(
            @"(?<![\p{L}0-9])(?<bands>(?:GK|SW|WB|DM|AM|ST|D|M|F)(?:/(?:GK|SW|WB|DM|AM|ST|D|M|F))*)" +
            // FM's short string has no brackets ("AM RL"); without this a winger was read as a central man (PC 12-26: Millar at DM)
            @"(?:\s*\((?<natural>[LRC]{1,3})\)|\s+(?<natural>[LRC]{1,3})|(?<slot>CL|CR|LC|RC|L|R|C))?(?![\p{L}0-9])",
            RegexOptions.CultureInvariant);

        // Match complete labels only: LW must not eat LWB, and DCL is a
        // central slot. Both the pitch abbreviations and the squad labels occur.
        private static readonly Regex DisplayRole = new(
            @"(?<![\p{L}0-9])(?:CB|LB|RB|CM|LW|RW|CF|LWB|RWB|CAM|CDM|LM|RM)(?![\p{L}0-9])",
            RegexOptions.CultureInvariant);

        internal static string Positions(PlayerSeason source, HashSet<string> eligible, bool expand = true)
        {
            string group = "";
            void Add(string role)
            {
                if (group.Length == 0)
                    group = role switch
                    {
                        "GK" => "GK",
                        "DL" or "DC" or "DR" or "WBL" or "WBR" => "수비",
                        "ST" or "AML" or "AMR" => "공격",
                        _ => "미드"
                    };
                eligible.Add(role);
                if (!expand) return;
                switch (role)
                {
                    case "DL": eligible.Add("WBL"); break;
                    case "DR": eligible.Add("WBR"); break;
                    case "WBL": eligible.Add("DL"); eligible.Add("ML"); break;
                    case "WBR": eligible.Add("DR"); eligible.Add("MR"); break;
                    case "DM": case "AMC": eligible.Add("MC"); break;
                    case "MC": eligible.Add("DM"); eligible.Add("AMC"); break;
                    case "ML": eligible.Add("AML"); eligible.Add("WBL"); break;
                    case "MR": eligible.Add("AMR"); eligible.Add("WBR"); break;
                    case "AML": eligible.Add("ML"); break;
                    case "AMR": eligible.Add("MR"); break;
                }
            }
            foreach (string raw in new[] { source.Position, source.BestPosition, source.Positions, source.Positions2 })
            {
                if (string.IsNullOrWhiteSpace(raw) || raw.Length > 300) continue;
                string text = raw.ToUpperInvariant().Replace("GOALKEEPER", "GK").Replace("골키퍼", "GK")
                    .Replace("센터백", "DC").Replace("CENTRE BACK", "DC").Replace("CENTER BACK", "DC")
                    .Replace("LEFT BACK", "DL").Replace("RIGHT BACK", "DR")
                    .Replace("공격형 미드필더", "AM").Replace("수비형 미드필더", "DM")
                    .Replace("미드필더", "M").Replace("수비수", "D").Replace("윙백", "WB")
                    .Replace("공격수", "ST").Replace("스트라이커", "ST").Replace("STRIKER", "ST")
                    .Replace("왼쪽 풀백", "DL").Replace("오른쪽 풀백", "DR")
                    .Replace("왼쪽 WB", "WBL").Replace("오른쪽 WB", "WBR")
                    .Replace("왼쪽 윙어", "AML").Replace("오른쪽 윙어", "AMR")
                    .Replace("중앙 M", "MC").Replace("중앙 D", "DC")
                    .Replace("중앙", "C").Replace("왼쪽", "L").Replace("오른쪽", "R")
                    .Replace("（", "(").Replace("）", ")");
                text = DisplayRole.Replace(text, m => m.Value switch
                {
                    "CB" => "DC", "LB" => "DL", "RB" => "DR", "CM" => "MC",
                    "LW" => "AML", "RW" => "AMR", "CF" => "ST", "LWB" => "WBL",
                    "RWB" => "WBR", "CAM" => "AMC", "CDM" => "DM",
                    "LM" => "ML", "RM" => "MR", _ => m.Value
                });
                foreach (Match token in PositionText.Matches(text))
                {
                    string sides = token.Groups["natural"].Value;
                    if (sides.Length == 0)
                    {
                        sides = token.Groups["slot"].Value;
                        // Match lineup DCL/DCR are central slots, not fullbacks.
                        if (sides.Length == 0 || sides.Contains('C')) sides = "C";
                    }
                    foreach (string band in token.Groups["bands"].Value.Split('/'))
                    {
                        if (band == "GK") Add("GK");
                        else if (band == "SW") Add("DC");
                        else if (band == "DM") Add("DM");
                        else if (band is "ST" or "F") Add("ST");
                        else foreach (char side in sides)
                            if (band != "WB" || side != 'C') Add(band + side);
                    }
                }
            }
            if (group.Length > 0) return group;
            // A line alone has no left/right evidence. It can group ratings
            // but cannot turn an unknown position into a central defender.
            return source.PositionLine switch { 0 => "GK", 1 => "수비", 2 or 3 or 4 => "미드", 5 => "공격", _ => "" };
        }

        // Other listed roles, and roles only next to a listed one, stay open to him, but only when he
        // is clearly better than the men of that role (a winger is no holding midfielder on points alone).
        private const int SecondRole = 20, NextToRole = 35;
        private static readonly string[] Wide = { "AML", "AMR", "ML", "MR" };

        // The slot read from the season's line-ups can be wrong: Millar, 'M/AM (L)' in FM, is read as 'DMCL' (app.js sqPosFit has the
        // same rule for the squad pages). A slot FM's own positions do not know is left out; without such a text it stays as read.
        internal static PlayerSeason Placed(PlayerSeason source)
        {
            var slot = new HashSet<string>(StringComparer.Ordinal);
            var own = new HashSet<string>(StringComparer.Ordinal);
            Positions(new PlayerSeason { Position = source.Position }, slot, false);
            Positions(new PlayerSeason { BestPosition = source.BestPosition, Positions = source.Positions }, own);
            if (slot.Count == 0 || own.Count == 0 || slot.Overlaps(own) || slot.Overlaps(Wide)) return source;
            return new PlayerSeason
            {
                BestPosition = source.BestPosition, Positions = source.Positions, Positions2 = source.Positions2,
                PositionLine = source.PositionLine
            };
        }

        // Where he really plays (match role and best position) and the same job one line up or down.
        internal static void Naturals(PlayerSeason source, HashSet<string> natural, HashSet<string> listed)
        {
            Positions(source, listed, false);
            var own = new HashSet<string>(StringComparer.Ordinal);
            Positions(new PlayerSeason { Position = source.Position, BestPosition = source.BestPosition }, own, false);
            // The role he mostly starts in outweighs FM's best position: a man used on the wing is no holding midfielder by nature.
            var used = new HashSet<string>(StringComparer.Ordinal);
            Positions(new PlayerSeason { Position = source.Position }, used, false);
            bool wing = used.Overlaps(Wide) || own.Overlaps(Wide) || used.Count == 0 && !own.Contains("DM") && listed.Overlaps(Wide);
            foreach (string role in own)
            {
                if (role == "DM" && used.Overlaps(Wide)) continue;
                natural.Add(role);
                switch (role)
                {
                    case "DL": natural.Add("WBL"); break;
                    case "DR": natural.Add("WBR"); break;
                    case "WBL": natural.Add("DL"); break;
                    case "WBR": natural.Add("DR"); break;
                    case "ML": natural.Add("AML"); break;
                    case "MR": natural.Add("AMR"); break;
                    case "AML": natural.Add("ML"); break;
                    case "AMR": natural.Add("MR"); break;
                    case "DM": case "AMC": natural.Add("MC"); break;
                    // a winger who can also play inside is still no holding midfielder (PC 12-24: Millar, LW 76, at DM before a CDM on 64)
                    case "MC": if (!wing) natural.Add("DM"); natural.Add("AMC"); break;
                }
            }
        }

        // No known role of his own: nothing to hold against him.
        private static int Fit(Entry p, string role) => p.Natural.Count == 0 || p.Natural.Contains(role)
            ? p.Card.Score.Value : Math.Max(0, p.Card.Score.Value - (p.Listed.Contains(role) ? SecondRole : NextToRole));

        private static string Preferred(SeasonData d)
        {
            foreach (string text in new[] { d.MatchLineup?.Formation, d.ShapeInPossession?.Shape, d.ShapeOutOfPossession?.Shape })
            {
                if (string.IsNullOrWhiteSpace(text) || text.Length > 100) continue;
                string key = Regex.Match(text.Replace(" ", "").Replace('–', '-'), @"(?<![\d-])\d(?:-\d){2,4}(?![\d-])").Value;
                if (key is "4-1-2-3" or "4-1-2-2-1") key = "4-3-3";
                if (key == "3-1-4-2") key = "3-5-2";
                if (key == "4-1-1-3-1") key = "4-2-3-1";   // form-all-v1: one holder + one midfielder is a double pivot
                if (Systems.Any(s => s[0] == key)) return key;
            }
            return null;
        }

        private static MeritXI[] Compare(SeasonData d, Entry[] squad)
        {
            var pool = squad.Where(e => e.Card.Score.HasValue && e.Eligible.Count > 0)
                .OrderByDescending(e => e.Card.Score).ThenBy(e => e.Card.Id, StringComparer.Ordinal).ToArray();
            string preferred = Preferred(d);
            var systems = new List<MeritXI>(Systems.Length);
            foreach (var layout in Systems)
            {
                var slots = new List<MeritSlot>(11);
                for (int row = 1; row < layout.Length; row++)
                {
                    int col = 0;
                    foreach (var role in layout[row].Split(' '))
                        slots.Add(new MeritSlot
                        {
                            Role = role, Row = row - 1, Col = col++,
                            Candidates = pool.Where(p => p.Eligible.Contains(role)).OrderByDescending(p => Fit(p, role)).Take(3).Select(p => p.Card.Id).ToArray()
                        });
                }
                var shape = new MeritXI { Name = layout[0], Slots = slots.ToArray() };
                Assign(shape, pool);
                systems.Add(shape);
            }
            return systems.OrderByDescending(x => x.Fit).ThenByDescending(x => x.Name == preferred)
                .ThenByDescending(x => x.Filled).ToArray();
        }

        // Rectangular Hungarian assignment. Each real column represents one
        // distinct player. One dummy per slot allows an incomplete team, even
        // with no keeper. A single point outweighs all eleven fill tie-breaks.
        private static void Assign(MeritXI shape, Entry[] pool)
        {
            int n = shape.Slots.Length, m = pool.Length + n;
            var cost = new int[n + 1, m + 1];
            for (int i = 1; i <= n; i++)
                for (int j = 1; j <= pool.Length; j++)
                    cost[i, j] = pool[j - 1].Eligible.Contains(shape.Slots[i - 1].Role)
                        ? -(Fit(pool[j - 1], shape.Slots[i - 1].Role) * (n + 1) + 1) : 1;
            var u = new int[n + 1];
            var v = new int[m + 1];
            var assigned = new int[m + 1];
            var prev = new int[m + 1];
            var best = new int[m + 1];
            var used = new bool[m + 1];
            for (int row = 1; row <= n; row++)
            {
                assigned[0] = row;
                int j = 0;
                Array.Fill(best, int.MaxValue);
                Array.Clear(used, 0, used.Length);
                do
                {
                    used[j] = true;
                    int i = assigned[j], step = int.MaxValue, next = 0;
                    for (int k = 1; k <= m; k++)
                    {
                        if (used[k]) continue;
                        int value = cost[i, k] - u[i] - v[k];
                        if (value < best[k]) { best[k] = value; prev[k] = j; }
                        if (best[k] < step) { step = best[k]; next = k; }
                    }
                    for (int k = 0; k <= m; k++)
                    {
                        if (used[k]) { u[assigned[k]] += step; v[k] -= step; }
                        else best[k] -= step;
                    }
                    j = next;
                } while (assigned[j] != 0);
                do
                {
                    int k = prev[j];
                    assigned[j] = assigned[k];
                    j = k;
                } while (j != 0);
            }
            for (int j = 1; j <= pool.Length; j++)
            {
                if (assigned[j] == 0) continue;
                var p = pool[j - 1].Card;
                shape.Slots[assigned[j] - 1].Id = p.Id;
                shape.Total += p.Score.Value;
                shape.Fit += Fit(pool[j - 1], shape.Slots[assigned[j] - 1].Role);
                shape.Filled++;
            }
        }
    }
}
