using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>
    /// v5.0 youth part (Yagobi and the season review): for every young player a growth plan made
    /// only from what the game shows — visible attributes, position, age, playing time and loan
    /// record (hidden values such as potential are never read). The plan says what kind of player
    /// he could become (a role type and two well-known players of that type), his strengths and
    /// what to work on, and where he should play next: first team, youth team, loan or elsewhere.
    /// Codes, not sentences: Yagobi and the report each put them into words.
    /// </summary>
    internal static class YouthAdvisor
    {
        internal sealed class Plan
        {
            public string Name, Team, Group, Archetype, Role, Position, Grade, Path, Reason, Cohort, LoanClub, Height, ScoutBest, ScoutWorst, HomeGrown, Blocker;
            public uint? PersonId;
            public int Age, Overall, Apps, Minutes, Goals, Assists, Gap, Score;
            public int? Previous, First, LoanApps, MinutesShare;
            public double Rating;
            public double? LoanRating;
            public bool FirstTeam, OnLoan;
            public List<string> Comps = new(), Focus = new();
            public List<(string Attribute, int Value)> Strengths = new(), Weaknesses = new();
            // v5.0.1: the group's attributes now, starts, contract, and what the book followed over time.
            public Dictionary<string, int> Attributes = new();
            /// <summary>v5.12: every visible attribute read for the player (the style match uses more than the group's ten).</summary>
            public Dictionary<string, double> All;
            public int? Starts;
            public DateTime? Contract;
            public string ValueText;
            public YouthBook.Entry Book;
        }

        /// <summary>A shortlisted player, set beside our prospects of the same group.</summary>
        internal sealed class Scout
        {
            public string Name, Club, Nation, Group, Archetype, Position;
            public uint? PersonId, ClubId;
            public int Age;
            public int? Overall;
            public Dictionary<string, int> Attributes = new();
        }

        /// <summary>A first-team player of a group, for the successor view.</summary>
        internal sealed class Starter
        {
            public string Group, Name;
            public uint? PersonId;
            public int Overall;
            public Dictionary<string, int> Attributes = new();
        }

        internal sealed class Cohort
        {
            public string Season, Best;
            public int Count, InFirstTeam, Debuts, BestOverall, Growth;
            public List<YouthBook.Entry> Members = new();
            /// <summary>The class was worked out from ages (players already there at the first read).</summary>
            public bool Guess;
        }

        internal sealed class Report
        {
            public List<Plan> Plans = new();
            public List<Cohort> Cohorts = new();
            public List<Starter> Starters = new();
            public List<Scout> Scouts = new();
            public List<YouthBook.Entry> Alumni = new();
            public int Debuts;
        }

        // Position groups: goalkeeper, centre-back, full-back, holding, central and attacking midfield, winger, striker.
        private static readonly Dictionary<string, string[]> GroupAttributes = new()
        {
            ["GK"] = new[] { "Reflexes", "Handling", "OneOnOnes", "CommandOfArea", "AerialReach", "Kicking", "Throwing", "Agility", "Decisions", "Composure" },
            ["CB"] = new[] { "Tackling", "Marking", "Positioning", "Heading", "JumpingReach", "Strength", "Anticipation", "Pace", "Passing", "Composure" },
            ["FB"] = new[] { "Pace", "Acceleration", "Stamina", "Crossing", "Tackling", "Marking", "Positioning", "Dribbling", "WorkRate", "Passing" },
            ["DM"] = new[] { "Tackling", "Positioning", "Anticipation", "Passing", "Strength", "Stamina", "Decisions", "Composure", "Marking", "WorkRate" },
            ["CM"] = new[] { "Passing", "Vision", "Stamina", "WorkRate", "Technique", "FirstTouch", "Decisions", "Tackling", "Composure", "Dribbling" },
            ["AM"] = new[] { "Vision", "Passing", "Technique", "FirstTouch", "Dribbling", "Composure", "Finishing", "Movement", "LongShots", "Agility" },
            ["W"] = new[] { "Pace", "Acceleration", "Dribbling", "Crossing", "Technique", "Finishing", "Agility", "Movement", "FirstTouch", "Stamina" },
            ["ST"] = new[] { "Finishing", "Movement", "Composure", "Anticipation", "Pace", "Acceleration", "Heading", "Strength", "Dribbling", "FirstTouch" },
        };

        /// <summary>Card position for the overall, and how many first-team places the group usually has.</summary>
        private static readonly Dictionary<string, (string Card, int Places)> GroupCard = new()
        {
            ["GK"] = ("GK", 1), ["CB"] = ("CB", 2), ["FB"] = ("LB", 2), ["DM"] = ("CDM", 1),
            ["CM"] = ("CM", 2), ["AM"] = ("CAM", 1), ["W"] = ("LW", 2), ["ST"] = ("ST", 1),
        };

        /// <summary>Role types: the group, a key, the attributes that make the type, and two famous examples.</summary>
        private static readonly (string Group, string Key, string[] Parts, string[] Comps)[] Archetypes =
        {
            ("GK", "sweeper", new[] { "Kicking", "OneOnOnes", "Acceleration", "Passing", "Composure" }, new[] { "마누엘 노이어", "에데르송" }),
            ("GK", "shotstopper", new[] { "Reflexes", "Handling", "OneOnOnes", "Agility" }, new[] { "티보 쿠르투아", "얀 오블락" }),
            ("GK", "aerial", new[] { "AerialReach", "CommandOfArea", "JumpingReach", "Handling" }, new[] { "에드윈 반 데 사르", "페트르 체흐" }),
            ("CB", "ballplaying", new[] { "Passing", "Composure", "Vision", "Technique", "FirstTouch" }, new[] { "제라르 피케", "존 스톤스" }),
            ("CB", "stopper", new[] { "Tackling", "Aggression", "Strength", "Heading", "JumpingReach" }, new[] { "카를레스 푸욜", "존 테리" }),
            ("CB", "cover", new[] { "Pace", "Acceleration", "Anticipation", "Positioning", "Marking" }, new[] { "라파엘 바란", "윌리엄 살리바" }),
            ("FB", "attacking", new[] { "Crossing", "Stamina", "Pace", "Dribbling", "Acceleration" }, new[] { "마르셀루", "다니 알베스" }),
            ("FB", "inverted", new[] { "Passing", "Decisions", "Technique", "Composure", "Vision" }, new[] { "필립 람", "주앙 칸셀루" }),
            ("FB", "defensive", new[] { "Tackling", "Marking", "Positioning", "Anticipation", "Strength" }, new[] { "세사르 아스필리쿠에타", "개리 네빌" }),
            ("DM", "anchor", new[] { "Positioning", "Anticipation", "Tackling", "Strength", "Marking" }, new[] { "클로드 마켈렐레", "로드리" }),
            ("DM", "deeplying", new[] { "Passing", "Vision", "Composure", "Technique", "Decisions" }, new[] { "안드레아 피를로", "사비 알론소" }),
            ("DM", "ballwinner", new[] { "Tackling", "Aggression", "Stamina", "WorkRate", "Acceleration" }, new[] { "은골로 캉테", "젠나로 가투소" }),
            ("CM", "boxtobox", new[] { "Stamina", "WorkRate", "Passing", "Finishing", "Strength" }, new[] { "프랭크 램파드", "스티븐 제라드" }),
            ("CM", "mezzala", new[] { "Dribbling", "Technique", "Passing", "Movement", "Agility" }, new[] { "니콜로 바렐라", "안드레스 이니에스타" }),
            ("CM", "regista", new[] { "Passing", "Vision", "Technique", "Decisions", "Composure" }, new[] { "사비 에르난데스", "토니 크로스" }),
            ("AM", "playmaker", new[] { "Vision", "Passing", "Technique", "FirstTouch", "Decisions" }, new[] { "메수트 외질", "케빈 더브라위너" }),
            ("AM", "shadow", new[] { "Movement", "Finishing", "Composure", "Anticipation", "Acceleration" }, new[] { "토마스 뮐러", "프랭크 램파드" }),
            ("W", "insideforward", new[] { "Dribbling", "Finishing", "Acceleration", "Technique", "Agility" }, new[] { "아르연 로번", "모하메드 살라" }),
            ("W", "classic", new[] { "Crossing", "Pace", "Dribbling", "Stamina", "Acceleration" }, new[] { "라이언 긱스", "데이비드 베컴" }),
            ("W", "creative", new[] { "Passing", "Vision", "Technique", "Dribbling", "FirstTouch" }, new[] { "다비드 실바", "리야드 마레즈" }),
            ("ST", "poacher", new[] { "Finishing", "Movement", "Composure", "Anticipation" }, new[] { "필리포 인차기", "뤼트 판 니스텔로이" }),
            ("ST", "target", new[] { "Heading", "Strength", "JumpingReach", "Finishing" }, new[] { "피터 크라우치", "올리비에 지루" }),
            ("ST", "pace", new[] { "Pace", "Acceleration", "Finishing", "Dribbling" }, new[] { "티에리 앙리", "킬리안 음바페" }),
            ("ST", "falsenine", new[] { "Passing", "Vision", "Technique", "Dribbling", "FirstTouch" }, new[] { "호베르투 피르미누", "프란체스코 토티" }),
        };

        /// <summary>The group's attributes of a player as whole numbers (empty without attributes).</summary>
        internal static Dictionary<string, int> GroupValues(PlayerSeason p, string group)
        {
            var values = new Dictionary<string, int>(StringComparer.Ordinal);
            if (group == null || p.Attributes == null || !GroupAttributes.TryGetValue(group, out var names)) return values;
            foreach (var n in names)
                if (p.Attributes.TryGetValue(n, out var v)) values[n] = (int)Math.Round(v);
            return values;
        }

        private static double A(Dictionary<string, double> a, string name) => a.TryGetValue(name, out var v) ? v : 0;

        private static double Mean(Dictionary<string, double> a, IEnumerable<string> names)
        {
            var values = names.Where(a.ContainsKey).Select(n => a[n]).ToList();
            return values.Count == 0 ? 0 : values.Average();
        }

        /// <summary>The position group, from the game's position text when it is clear, otherwise from the attributes.</summary>
        public static string GroupOf(PlayerSeason p)
        {
            string fromText = GroupFromText(p.BestPosition) ?? GroupFromText(p.Position);
            if (fromText != null) return fromText;
            var a = p.Attributes;
            if (a == null || a.Count < PlayerAttributes.Needed) return null;
            double keeper = Mean(a, new[] { "Reflexes", "Handling", "OneOnOnes" });
            double outfield = Mean(a, new[] { "Finishing", "Passing", "Tackling", "Dribbling" });
            if (keeper > outfield + 3) return "GK";
            return GroupAttributes.Keys.Where(g => g != "GK")
                .OrderByDescending(g => Mean(a, GroupAttributes[g].Take(6))).First();
        }

        internal static string GroupFromText(string text)
        {
            if (string.IsNullOrWhiteSpace(text)) return null;
            string t = KoreanToCodes(text).Trim().ToUpperInvariant();
            // The first position listed is the best one ("AM (RL), ST (C)").
            int comma = t.IndexOf(',');
            if (comma > 0) t = t.Substring(0, comma);
            t = t.Replace(" ", "");
            // The dashboard's own codes.
            switch (t)
            {
                case "GK": return "GK";
                case "CB": return "CB";
                case "LB": case "RB": case "LWB": case "RWB": return "FB";
                case "CDM": return "DM";
                case "CM": return "CM";
                case "CAM": return "AM";
                case "LW": case "RW": case "LM": case "RM": return "W";
                case "ST": case "CF": return "ST";
            }
            // The game's own text: a position ("D", "WB", "DM", "M", "AM", "ST", "GK") and its sides ("(RLC)").
            string head, sides;
            int paren = t.IndexOf('(');
            if (paren > 0)
            {
                head = t.Substring(0, paren);
                sides = t.Substring(paren + 1).TrimEnd(')');
            }
            else
            {
                head = new[] { "GK", "ST", "AM", "DM", "WB", "D", "M" }.FirstOrDefault(h => t.StartsWith(h, StringComparison.Ordinal));
                if (head == null) return null;
                sides = t.Substring(head.Length);
            }
            bool centre = sides.Length == 0 || sides.Contains('C');
            return head switch
            {
                "GK" => "GK",
                "ST" => "ST",
                "AM" => centre ? "AM" : "W",
                "DM" => "DM",
                "WB" => "FB",
                "D" => centre ? "CB" : "FB",
                "M" => centre ? "CM" : "W",
                _ => null,
            };
        }

        /// <summary>v5.18.5: the Korean game's position text ("공격형 미드필더 (좌우중)", "공미 (중)") as the English codes.</summary>
        private static string KoreanToCodes(string text)
        {
            if (!text.Any(c => c >= '\uAC00' && c <= '\uD7A3')) return text;
            string t = System.Text.RegularExpressions.Regex.Replace(text, @"\(([^)]*)\)", m =>
            {
                string sd = m.Groups[1].Value;
                foreach (var (from, to) in new[] { ("중앙", "C"), ("가운데", "C"), ("중", "C"), ("왼쪽", "L"), ("왼", "L"), ("좌", "L"), ("오른쪽", "R"), ("오른", "R"), ("우", "R") })
                    sd = sd.Replace(from, to);
                return "(" + new string(sd.Where(c => c == 'C' || c == 'L' || c == 'R').ToArray()) + ")";
            });
            foreach (var (pattern, code) in new[]
            {
                ("골키퍼|골", "GK"), ("스위퍼", "SW"), ("윙백", "WB"), (@"수비형\s*미드필더|수비형\s*미드|수미", "DM"), (@"공격형\s*미드필더|공격형\s*미드|공미", "AM"),
                (@"센터백|중앙\s*수비수", "D (C)"), (@"풀백|측면\s*수비수", "D (RL)"), ("수비수|수", "D"), ("윙어|윙", "AM (RL)"), ("미드필더|미드|미", "M"), ("스트라이커|공격수|스트|공", "ST"),
            })
                t = System.Text.RegularExpressions.Regex.Replace(t, pattern, code);
            return t;
        }

        /// <summary>The card overall for the player's group, or null without attributes.</summary>
        public static int? OverallOf(PlayerSeason p, string group)
        {
            var a = p.Attributes;
            if (group == null || a == null || a.Count < PlayerAttributes.Needed) return null;
            bool keeper = group == "GK";
            return PlayerAttributes.Overall(a, PlayerAttributes.FaceStats(a, keeper), GroupCard[group].Card);
        }

        /// <summary>The growth plans of the club's young players, and the youth intakes so far.</summary>
        public static Report Build(SeasonData d)
        {
            var report = new Report();
            if (d == null) return report;
            int teamMinutes = Math.Max(90, d.Matches.Count(m => !m.Friendly) * 90);

            // First-team level per group: the overall at the last usual place of the group.
            var firstTeam = d.Squad.Where(p => !p.LoanedOut).Select(p => (Player: p, Group: GroupOf(p))).Where(x => x.Group != null)
                .Select(x => (x.Player, x.Group, Overall: OverallOf(x.Player, x.Group))).Where(x => x.Overall != null).ToList();
            int fallback = firstTeam.Count == 0 ? 65 : (int)Math.Round(firstTeam.Select(x => x.Overall.Value).OrderByDescending(v => v).Take(11).Average());
            (int Level, string Name) StarterLevel(string group, string except)
            {
                var ranked = firstTeam.Where(x => x.Group == group && x.Player.Name != except).OrderByDescending(x => x.Overall).ToList();
                if (ranked.Count == 0) return (fallback, null);
                var at = ranked[Math.Min(GroupCard[group].Places, ranked.Count) - 1];
                return (at.Overall.Value, at.Player.Name);
            }

            var candidates = d.Players.Where(p => p.Age > 0 && p.Age <= 21).Select(p => (Player: p, FirstTeam: true))
                .Concat(d.YouthPlayers.Where(p => p.Age > 0 && p.Age <= 23).Select(p => (Player: p, FirstTeam: false)));
            var previous = d.PastPlayers.FirstOrDefault().Players ?? new List<PlayerSnapshot>();
            var book = YouthBook.Update(d);

            foreach (var (p, inFirstTeam) in candidates)
            {
                string group = GroupOf(p);
                int? overall = OverallOf(p, group);
                if (group == null || overall == null) continue;
                var plan = new Plan
                {
                    Name = p.Name, PersonId = p.PersonId, Age = p.Age, Group = group, Overall = overall.Value,
                    Team = inFirstTeam ? null : p.YouthTeam, FirstTeam = inFirstTeam,
                    Role = p.BestRole, Position = p.BestPosition, Height = p.Height, ScoutBest = p.ScoutBest, ScoutWorst = p.ScoutWorst, HomeGrown = p.HomeGrown,
                    Apps = p.Appearances, Minutes = p.Minutes, Goals = p.Goals, Assists = p.Assists, Rating = p.AverageRating,
                    LoanClub = p.LoanClubName ?? p.LoanClub, LoanApps = p.LoanApps, LoanRating = p.LoanRating,
                    OnLoan = p.LoanedOut || p.LoanClubName != null && (p.LoanApps ?? 0) > 0,
                    MinutesShare = (int)Math.Round(100.0 * p.Minutes / teamMinutes),
                };
                var before = previous.FirstOrDefault(s => p.PersonId != null && s.PersonId == p.PersonId) ?? previous.FirstOrDefault(s => s.Name == p.Name);
                plan.Previous = before?.CardOverall;
                plan.Attributes = GroupValues(p, group);
                plan.All = p.Attributes;
                plan.Starts = p.Starts;
                plan.Contract = p.ContractEnd;
                plan.ValueText = p.ValueMin != null && p.ValueMax != null && p.ValueMin != p.ValueMax ? p.ValueMin + " – " + p.ValueMax : p.ValueMax ?? p.ValueMin;
                if (book.TryGetValue(YouthBook.KeyOf(p), out var entry))
                {
                    plan.First = entry.FirstOverall;
                    if (plan.Previous == null && entry.LastSeasonOverall != null) plan.Previous = entry.LastSeasonOverall;
                    plan.Cohort = entry.Cohort;
                    plan.Book = entry;
                }

                // The role type that fits best, its examples, and what to work on.
                var types = Archetypes.Where(t => t.Group == group).OrderByDescending(t => Mean(p.Attributes, t.Parts)).ToList();
                var type = types.First();
                plan.Archetype = type.Key;
                plan.Comps.AddRange(type.Comps);
                plan.Focus.AddRange(type.Parts.Where(p.Attributes.ContainsKey).OrderBy(n => p.Attributes[n]).Take(2));
                var relevant = GroupAttributes[group].Where(p.Attributes.ContainsKey).ToList();
                plan.Strengths.AddRange(relevant.OrderByDescending(n => p.Attributes[n]).Where(n => p.Attributes[n] >= 11).Take(3)
                    .Select(n => (n, (int)Math.Round(p.Attributes[n]))));
                plan.Weaknesses.AddRange(relevant.OrderBy(n => p.Attributes[n]).Where(n => p.Attributes[n] <= 10).Take(2)
                    .Select(n => (n, (int)Math.Round(p.Attributes[n]))));

                // Promise for the age: what is visible now, with the years still to grow.
                plan.Score = (int)Math.Round(plan.Overall + Math.Max(0, 21 - p.Age) * 2.5);
                plan.Grade = plan.Score >= 84 ? "S" : plan.Score >= 77 ? "A" : plan.Score >= 70 ? "B" : plan.Score >= 62 ? "C" : "D";

                // Where to play next, against the first team's level in the same group.
                var (level, blocker) = StarterLevel(group, p.Name);
                plan.Gap = plan.Overall - level;
                plan.Blocker = blocker;
                ChoosePath(plan);
                report.Plans.Add(plan);
            }
            report.Plans = report.Plans.OrderByDescending(x => x.Score).ThenByDescending(x => x.Overall).Take(40).ToList();
            foreach (var g in firstTeam.GroupBy(x => x.Group))
                foreach (var x in g.OrderByDescending(s => s.Overall).Take(8))
                    report.Starters.Add(new Starter
                    {
                        Group = g.Key, Name = x.Player.Name, PersonId = x.Player.PersonId, Overall = x.Overall.Value,
                        Attributes = GroupValues(x.Player, g.Key),
                    });
            foreach (var p in d.Shortlist)
            {
                string group = GroupOf(p);
                var scout = new Scout
                {
                    Name = p.Name, PersonId = p.PersonId, Age = p.Age, Club = p.ClubName, ClubId = p.ClubId, Nation = p.NationName,
                    Position = p.BestPosition, Group = group, Overall = OverallOf(p, group), Attributes = GroupValues(p, group),
                };
                if (group != null && p.Attributes != null && p.Attributes.Count > 0)
                    scout.Archetype = Archetypes.Where(t => t.Group == group).OrderByDescending(t => Mean(p.Attributes, t.Parts)).First().Key;
                report.Scouts.Add(scout);
            }
            // The academy's graduates: through the youth teams (or an intake) and into the first team.
            report.Alumni = book.Values.Where(e => e.DebutSeason != null && (e.Cohort != null || (e.Teams ?? new List<YouthBook.Mark>()).Any(t => t.T != "first" && t.T != "loan")))
                .OrderByDescending(e => (e.Seasons ?? new Dictionary<string, YouthBook.SeasonCount>()).Values.Sum(c => c.Apps)).Take(40).ToList();
            report.Debuts = book.Values.Count(e => e.DebutSeason != null && e.DebutSeason == d.Season);
            report.Cohorts = book.Values.Where(e => e.Cohort != null).GroupBy(e => e.Cohort)
                .Select(g =>
                {
                    var best = g.OrderByDescending(e => e.LastOverall ?? 0).First();
                    return new Cohort
                    {
                        Season = g.Key, Count = g.Count(),
                        InFirstTeam = g.Count(e => d.Squad.Any(p => YouthBook.KeyOf(p) == e.Key && !p.LoanedOut)),
                        Debuts = g.Count(e => e.DebutSeason != null),
                        Best = best.Name, BestOverall = best.LastOverall ?? 0,
                        Growth = (int)Math.Round(g.Where(e => e.LastOverall != null && e.FirstOverall != null).Select(e => (double)(e.LastOverall.Value - e.FirstOverall.Value)).DefaultIfEmpty(0).Average()),
                        Members = g.OrderByDescending(e => e.LastOverall ?? 0).Take(12).ToList(),
                        Guess = g.All(e => e.CohortGuess),
                    };
                })
                .OrderByDescending(c => c.Season, StringComparer.Ordinal).Take(8).ToList();
            return report;
        }

        private static void ChoosePath(Plan p)
        {
            if (p.OnLoan)
            {
                p.Path = "onloan";
                p.Reason = p.LoanRating is double r && (p.LoanApps ?? 0) >= 5 ? (r >= 7.0 ? "loangood" : r < 6.6 ? "loanpoor" : "loanok") : "loanearly";
                return;
            }
            if (p.FirstTeam)
            {
                if (p.Gap >= -2) { p.Path = "starter"; p.Reason = "level"; }
                else if ((p.MinutesShare ?? 0) >= 35) { p.Path = "keep"; p.Reason = "minutes"; }
                else if (p.Age >= 19 && p.Gap <= -7) { p.Path = "loan"; p.Reason = "nominutes"; }
                else if (p.Age <= 18 && p.Gap <= -8) { p.Path = "youth"; p.Reason = "young"; }
                else { p.Path = "rotation"; p.Reason = "close"; }
                return;
            }
            if (p.Gap >= -4) { p.Path = "promote"; p.Reason = "level"; }
            else if (p.Age <= 17) { p.Path = "develop"; p.Reason = "young"; }
            else if (p.Age == 18) { p.Path = p.Gap >= -10 ? "train" : "develop"; p.Reason = p.Gap >= -10 ? "close" : "young"; }
            else if (p.Gap >= -12) { p.Path = "loan"; p.Reason = "experience"; }
            else if (p.Age >= 21 && p.Gap < -18) { p.Path = "release"; p.Reason = "far"; }
            else { p.Path = "youth"; p.Reason = "far"; }
        }
    }

    /// <summary>
    /// The club's young players season by season (v5.0), kept in a small file so intakes can be
    /// followed: when each was first seen, at what level, his first-team debut and his level now.
    /// </summary>
    internal static class YouthBook
    {
        internal static string File; // set by the plugin
        private static readonly object Gate = new();
        private static readonly JsonSerializerOptions Options = new() { IncludeFields = true };

        internal sealed class Book
        {
            public string Key;
            /// <summary>The game date of the book's first read: players already at the club then joined before it.</summary>
            public string Started;
            public int V;
            public Dictionary<string, Entry> Players = new(StringComparer.Ordinal);
        }

        internal sealed class Entry
        {
            public string Key, Name, FirstSeason, Cohort, DebutSeason, LastSeason;
            public int FirstAge;
            public int? FirstOverall, LastOverall, LastSeasonOverall;
            // v5.0.1: game dates (yyyy-MM-dd) of the first things seen; "~season" when it happened before Yagobi saw it.
            public string Joined, FirstApp, FirstStart, FirstGoal, FirstAssist, FirstTeamSince, Team, Group;
            public uint? PersonId;
            public List<Mark> Teams;
            public List<Snapshot> History;
            public List<LoanMark> Loans;
            // v5.2: the season's running totals (for the match after each read), the last match, and the moments
            // a career is made of — hat-tricks, the armband, caps, leaving (to whom, for how much) and coming back.
            public string LastSeen, Hattrick, Left, LeftTo, Returned, Captain, IntDebut, Caps;
            public int? BestScore, DebutAge, HattrickCount, Returns;
            public double? LeftFee;
            /// <summary>True when the intake season was worked out from the age (the player was already there at the first read).</summary>
            public bool CohortGuess;
            public SeasonCount Count;
            public Dictionary<string, SeasonCount> Seasons;
            public MatchLine Last;
        }

        /// <summary>A season's first-team numbers as last seen.</summary>
        internal sealed class SeasonCount { public string S; public int Apps, Starts, Goals, Assists, Minutes; public double Rating; }
        /// <summary>What a player did since the read before (usually one match).</summary>
        internal sealed class MatchLine { public string D; public int Games, Minutes, Goals, Assists; public bool Start; public double? Rating; }

        /// <summary>A move between teams: "first", "loan" or a youth team's name.</summary>
        internal sealed class Mark { public string D, T; }
        /// <summary>The group's attributes in one month (yyyy-MM).</summary>
        internal sealed class Snapshot { public string M; public Dictionary<string, int> A; }
        /// <summary>A loan's record at one read.</summary>
        internal sealed class LoanMark { public string D, Club; public int? Apps, Goals, Assists; public double? Rating; }

        public static string KeyOf(PlayerSeason p) => p.PersonId is uint id ? "id:" + id : "name:" + p.Name;

        /// <summary>Adds this read's young players to the book and returns it (empty on any problem).</summary>
        public static Dictionary<string, Entry> Update(SeasonData d)
        {
            var empty = new Dictionary<string, Entry>(StringComparer.Ordinal);
            try
            {
                if (d.Season == null) return empty;
                lock (Gate)
                {
                    string key = (d.Career ?? "") + "|" + (d.CareerStart ?? "") + "|" + (d.Club ?? "");
                    var book = Load(key);
                    if (book == null) return empty;   // the file is there but cannot be read just now: nothing is written over it
                    bool changed = false;
                    bool first = book.Players.Count == 0;
                    if (first && book.Started == null) { book.Started = Day(d.Date); changed = true; }
                    if (Migrate(book)) changed = true;
                    if (OneMan(book, d)) changed = true;
                    var everyone = d.YouthPlayers.Select(p => (Player: p, Youth: true))
                        .Concat(d.Players.Where(p => p.Age > 0).Select(p => (Player: p, Youth: false))).ToList();
                    var present = new HashSet<string>(everyone.Select(x => KeyOf(x.Player)), StringComparer.Ordinal);
                    bool numbered = everyone.Any(x => x.Player.PersonId != null);
                    foreach (var (p, youth) in everyone)
                    {
                        string group = YouthAdvisor.GroupOf(p);
                        int? overall = YouthAdvisor.OverallOf(p, group);
                        string id = KeyOf(p);
                        bool isNew = false;
                        if (!book.Players.TryGetValue(id, out var e))
                        {
                            isNew = true;
                            // A new name: only young players are followed (16-21 in the youth teams, up to 19 in the first team).
                            if (p.Age > (youth ? 21 : 19)) continue;
                            if (p.PersonId == null && numbered) continue;   // his number comes with a later read
                            e = new Entry
                            {
                                Key = id, Name = p.Name, FirstSeason = d.Season, FirstAge = p.Age, FirstOverall = overall,
                                Cohort = youth && p.Age <= 17 ? d.Season : null, LastSeason = d.Season,
                                Joined = first ? "~" + d.Season : Day(d.Date),
                            };
                            // Already at the club at the first read: the intake season is guessed from the age
                            // (intakes are usually 15-16 years old), so not every youth player lands in one class.
                            if (first && youth) { e.Cohort = GuessCohort(d.Season, p.Age); e.CohortGuess = e.Cohort != null; }
                            book.Players[id] = e;
                            changed = true;
                        }
                        if (e.LastSeason != d.Season)
                        {
                            e.LastSeasonOverall = e.LastOverall;
                            e.LastSeason = d.Season;
                            changed = true;
                        }
                        if (overall != null && e.LastOverall != overall) { e.LastOverall = overall; changed = true; }
                        if (Follow(e, p, youth, group, d, isNew)) changed = true;
                        if (!youth && e.DebutSeason == null && p.Appearances > 0 && !p.LoanedOut) { e.DebutSeason = d.Season; changed = true; }
                        if (e.Name != p.Name) { e.Name = p.Name; changed = true; }
                    }
                    if (Departures(book, d, present)) changed = true;
                    if (changed) Save(book);
                    return new Dictionary<string, Entry>(book.Players, StringComparer.Ordinal);
                }
            }
            catch (Exception) { return empty; }
        }

        /// <summary>
        /// youth-one-v1 (PC 12-28, a real career file: four men stood twice, once by number and once by name): FM now and then hands over a
        /// player without his number. He then takes the number the book has for his name, and an entry kept by name alone goes into the numbered
        /// one. Only when the name is one man's, here and in the book.
        /// </summary>
        private static bool OneMan(Book book, SeasonData d)
        {
            // The same man may stand in both lists; twice in one list is two men.
            var twice = new[] { d.YouthPlayers, d.Players }.SelectMany(l => l.Where(p => p.Name != null).GroupBy(p => p.Name, StringComparer.Ordinal).Where(g => g.Count() > 1).Select(g => g.Key)).ToHashSet(StringComparer.Ordinal);
            var here = d.YouthPlayers.Concat(d.Players).Where(p => p.Name != null && !twice.Contains(p.Name)).GroupBy(p => p.Name, StringComparer.Ordinal)
                .Where(g => g.Select(p => p.PersonId).Where(id => id != null).Distinct().Count() <= 1 && g.Select(p => p.Age).Distinct().Count() == 1).ToDictionary(g => g.Key, g => g.ToList(), StringComparer.Ordinal);
            var known = book.Players.Values.Where(e => e.Name != null && e.PersonId != null).ToLookup(e => e.Name, StringComparer.Ordinal);
            foreach (var men in here.Values)
            {
                if (men.All(p => p.PersonId != null)) continue;
                var same = known[men[0].Name].Take(2).Where(e => Grown(e, men[0], d.Season)).ToList();
                if (same.Count == 0 && known[men[0].Name].Any()) continue;   // youth-same-v1: somebody else of that name
                uint? id = men.Select(p => p.PersonId).FirstOrDefault(x => x != null) ?? (same.Count == 1 ? same[0].PersonId : null);
                foreach (var p in men) p.PersonId ??= id;
            }
            bool changed = false;
            foreach (var old in book.Players.Values.Where(e => e.PersonId == null && e.Name != null && e.Key == "name:" + e.Name).ToList())
            {
                var same = known[old.Name].Take(2).ToList();
                if (same.Count > 1) continue;
                if (same.Count == 0)
                {
                    // Kept by name so far, and his number is here now: the entry goes on under it.
                    if (!here.TryGetValue(old.Name, out var men) || men[0].PersonId is not uint id || book.Players.ContainsKey("id:" + id) || !Grown(old, men[0], d.Season)) continue;
                    book.Players.Remove(old.Key);
                    old.PersonId = id; old.Key = "id:" + id; book.Players[old.Key] = old;
                }
                else
                {
                    // youth-same-v1: only while he stands here under that very number and his age fits both; everything the older entry saw goes along.
                    var e = same[0];
                    if (!here.TryGetValue(old.Name, out var men) || men[0].PersonId != e.PersonId || !Grown(old, men[0], d.Season) || !Grown(e, men[0], d.Season)) continue;
                    Join(e, old);
                    book.Players.Remove(old.Key);
                }
                changed = true;
            }
            return changed;
        }

        /// <summary>youth-same-v1: could the man of this entry be this player today? As many years older as seasons have gone by, one either way for a birthday.</summary>
        internal static bool Grown(Entry e, PlayerSeason p, string season)
        {
            if (e.FirstAge <= 0 || p.Age <= 0 || !Year(e.FirstSeason, out int from) || !Year(season, out int now)) return true;
            return Math.Abs(p.Age - e.FirstAge - (now - from)) <= 1;
        }
        private static bool Year(string season, out int year) { year = 0; return season is { Length: >= 4 } && int.TryParse(season.Substring(0, 4), out year); }

        /// <summary>Two entries of one man become one: the earlier first things, the months, loans, moves and seasons of both. Nothing is added up.</summary>
        private static void Join(Entry e, Entry old)
        {
            bool before = string.CompareOrdinal(old.FirstSeason, e.FirstSeason) < 0;
            if (before)
            {
                e.FirstSeason = old.FirstSeason; e.FirstAge = old.FirstAge; e.FirstOverall = old.FirstOverall ?? e.FirstOverall;
                e.Joined = old.Joined ?? e.Joined; e.Cohort = old.Cohort ?? e.Cohort; e.CohortGuess = old.CohortGuess;
            }
            // "~2027/28" and "2027-09-01" both begin with the year; the smaller one came first.
            static string First(string a, string b) => a == null ? b : b == null ? a : string.CompareOrdinal(b.TrimStart('~'), a.TrimStart('~')) < 0 ? b : a;
            if (e.FirstApp == null || First(e.FirstApp, old.FirstApp) != e.FirstApp) e.DebutAge = old.DebutAge ?? e.DebutAge;
            e.DebutSeason = First(e.DebutSeason, old.DebutSeason); e.FirstApp = First(e.FirstApp, old.FirstApp); e.FirstStart = First(e.FirstStart, old.FirstStart);
            e.FirstGoal = First(e.FirstGoal, old.FirstGoal); e.FirstAssist = First(e.FirstAssist, old.FirstAssist); e.FirstTeamSince = First(e.FirstTeamSince, old.FirstTeamSince);
            e.Hattrick = First(e.Hattrick, old.Hattrick); e.Captain = First(e.Captain, old.Captain); e.IntDebut = First(e.IntDebut, old.IntDebut); e.Caps ??= old.Caps;
            if (old.HattrickCount > (e.HattrickCount ?? 0)) e.HattrickCount = old.HattrickCount;
            if (old.BestScore > (e.BestScore ?? 0)) e.BestScore = old.BestScore;
            e.LastSeasonOverall ??= old.LastSeasonOverall; e.LastOverall ??= old.LastOverall; e.Last ??= old.Last; e.Count ??= old.Count;
            if (old.Seasons != null)
            {
                e.Seasons ??= new Dictionary<string, SeasonCount>(StringComparer.Ordinal);
                foreach (var one in old.Seasons) if (!e.Seasons.TryGetValue(one.Key, out var has) || (one.Value?.Apps ?? 0) > (has?.Apps ?? 0)) e.Seasons[one.Key] = one.Value;
            }
            if (old.History != null)
            {
                var all = (e.History ?? new List<Snapshot>()).Concat(old.History).Where(h => h?.M != null).GroupBy(h => h.M, StringComparer.Ordinal).Select(g => g.First()).OrderBy(h => h.M, StringComparer.Ordinal).ToList();
                while (all.Count > 14) all.RemoveAt(1);
                e.History = all;
            }
            if (old.Loans != null)
                e.Loans = (e.Loans ?? new List<LoanMark>()).Concat(old.Loans).Where(l => l != null).GroupBy(l => (l.D, l.Club)).Select(g => g.First()).OrderBy(l => l.D, StringComparer.Ordinal).TakeLast(20).ToList();
            if (old.Teams != null)
                e.Teams = (before ? old.Teams.Concat(e.Teams ?? new List<Mark>()) : (e.Teams ?? new List<Mark>()).Concat(old.Teams)).Where(m => m != null).GroupBy(m => (m.D, m.T)).Select(g => g.First()).OrderBy(m => m.D ?? "", StringComparer.Ordinal).TakeLast(12).ToList();
        }

        /// <summary>The intake season of a player who was already in the youth teams: 16-year-olds this season, older ones earlier.</summary>
        internal static string GuessCohort(string season, int age)
        {
            if (season == null || age <= 0 || age > 21) return null;
            return ShiftSeason(season, -Math.Max(0, age - 16));
        }

        /// <summary>"2028/29" moved by whole seasons ("2026/27" for -2); a calendar-year season ("2028") the same way.</summary>
        internal static string ShiftSeason(string season, int by)
        {
            if (string.IsNullOrEmpty(season) || season.Length < 4 || !int.TryParse(season.Substring(0, 4), out int year)) return season;
            int start = year + by;
            if (season.Length >= 7 && season[4] == '/')
            {
                int width = season.Length - 5;
                int end = (start + 1) % (width >= 4 ? 10000 : 100);
                return start.ToString(System.Globalization.CultureInfo.InvariantCulture) + "/" + end.ToString(width >= 4 ? "0000" : "00", System.Globalization.CultureInfo.InvariantCulture);
            }
            return start.ToString(System.Globalization.CultureInfo.InvariantCulture) + season.Substring(4);
        }

        /// <summary>
        /// Books written by v5.0 test builds put everyone of the first read into one class with that day as
        /// their joining date. Those players get a guessed class and an unknown joining date instead (once).
        /// </summary>
        private static bool Migrate(Book book)
        {
            if (book.V >= 2) return false;
            book.V = 2;
            if (book.Players.Count == 0) return true;
            var dated = book.Players.Values.Where(e => e.Joined != null && e.Joined[0] != '~').Select(e => e.Joined).ToList();
            book.Started ??= dated.Count > 0 ? dated.OrderBy(x => x, StringComparer.Ordinal).First() : null;
            if (book.Started == null) return true;
            foreach (var e in book.Players.Values.Where(e => e.Joined == book.Started))
            {
                e.Joined = "~" + e.FirstSeason;
                if (e.Cohort != null) { e.Cohort = GuessCohort(e.FirstSeason, e.FirstAge) ?? e.Cohort; e.CohortGuess = true; }
                // The team on the first read was not a move.
                if (e.Teams != null) foreach (var m in e.Teams.Where(m => m.D == book.Started)) m.D = null;
            }
            return true;
        }

        private static string Day(DateTime? date) => date?.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture);

        /// <summary>Notes the player's milestones, team moves, monthly attributes and loan record. True when something changed.</summary>
        private static bool Follow(Entry e, PlayerSeason p, bool youth, string group, SeasonData d, bool isNew)
        {
            bool changed = false;
            string day = Day(d.Date);
            if (day == null) return false;
            // Before Yagobi saw it (already true at the first read): only the season is known.
            string when = isNew ? "~" + d.Season : day;
            if (p.PersonId != null && e.PersonId != p.PersonId) { e.PersonId = p.PersonId; changed = true; }
            if (e.LastSeen != day) { e.LastSeen = day; changed = true; }
            if (e.Left != null)
            {
                // Back at the club after leaving it.
                e.Returned = day; e.Returns = (e.Returns ?? 0) + 1; e.Left = null;
                changed = true;
            }
            int? overall = YouthAdvisor.OverallOf(p, group);
            if (overall != null && p.Age > 0)
            {
                int score = (int)Math.Round(overall.Value + Math.Max(0, 21 - p.Age) * 2.5);
                if (e.BestScore == null || score > e.BestScore) { e.BestScore = score; changed = true; }
            }
            if (d.Captain != null && p.Name == d.Captain && e.Captain == null) { e.Captain = day; changed = true; }
            if (p.IntDebut is DateTime caps && e.IntDebut == null) { e.IntDebut = Day(caps); changed = true; }
            if (p.IntCaps != null && e.Caps != p.IntCaps && (p.IntDebut != null || (p.IntApps ?? 0) > 0)) { e.Caps = p.IntCaps; changed = true; }
            if (group != null && e.Group != group) { e.Group = group; changed = true; }

            string team = youth ? (p.YouthTeam ?? "youth") : p.LoanedOut ? "loan" : "first";
            if (e.Team != team)
            {
                e.Teams ??= new List<Mark>();
                e.Teams.Add(new Mark { D = isNew ? null : day, T = team });
                if (e.Teams.Count > 12) e.Teams.RemoveAt(0);
                e.Team = team;
                changed = true;
            }
            if (team == "first" && e.FirstTeamSince == null) { e.FirstTeamSince = isNew ? "~" + d.Season : day; changed = true; }
            if (team == "first" && Count(e, p, d.Season, day, isNew)) changed = true;
            if (team == "first")
            {
                if (e.FirstApp == null && p.Appearances > 0) { e.FirstApp = when; e.DebutAge = p.Age; changed = true; }
                if (e.FirstStart == null && (p.Starts ?? 0) > 0) { e.FirstStart = when; changed = true; }
                if (e.FirstGoal == null && p.Goals > 0) { e.FirstGoal = when; changed = true; }
                if (e.FirstAssist == null && p.Assists > 0) { e.FirstAssist = when; changed = true; }
            }

            // One snapshot a month of the group's attributes (the latest read of the month wins).
            var values = YouthAdvisor.GroupValues(p, group);
            if (values.Count >= 4)
            {
                string month = day.Substring(0, 7);
                e.History ??= new List<Snapshot>();
                var last = e.History.Count > 0 ? e.History[e.History.Count - 1] : null;
                bool same = last?.A != null && last.A.Count == values.Count && values.All(kv => last.A.TryGetValue(kv.Key, out var v) && v == kv.Value);
                if (last != null && last.M == month) { if (!same) { last.A = values; changed = true; } }
                else if (last == null || !same || e.History.Count == 1)
                {
                    e.History.Add(new Snapshot { M = month, A = values });
                    if (e.History.Count > 14) e.History.RemoveAt(1); // the first one stays: growth since first seen
                    changed = true;
                }
            }

            // The loan, each time its numbers move.
            string club = p.LoanClubName ?? (p.LoanedOut ? p.LoanClub : null);
            if (club != null && (p.LoanedOut || (p.LoanApps ?? 0) > 0))
            {
                e.Loans ??= new List<LoanMark>();
                var last = e.Loans.Count > 0 ? e.Loans[e.Loans.Count - 1] : null;
                if (last == null || last.Club != club || last.Apps != p.LoanApps || last.Goals != p.LoanGoals || last.Assists != p.LoanAssists)
                {
                    e.Loans.Add(new LoanMark { D = day, Club = club, Apps = p.LoanApps, Goals = p.LoanGoals, Assists = p.LoanAssists, Rating = p.LoanRating });
                    if (e.Loans.Count > 20) e.Loans.RemoveAt(0);
                    changed = true;
                }
            }
            return changed;
        }

        /// <summary>The season's numbers, and what changed since the read before: the match just played, a hat-trick.</summary>
        private static bool Count(Entry e, PlayerSeason p, string season, string day, bool isNew)
        {
            var now = new SeasonCount { S = season, Apps = p.Appearances, Starts = p.Starts ?? 0, Goals = p.Goals, Assists = p.Assists, Minutes = p.Minutes, Rating = p.AverageRating };
            var before = e.Count != null && e.Count.S == season ? e.Count : null;
            if (before != null && before.Apps == now.Apps && before.Goals == now.Goals && before.Assists == now.Assists && before.Minutes == now.Minutes) return false;
            int games = now.Apps - (before?.Apps ?? 0);
            if (!isNew && games > 0 && games <= 3)
            {
                double? rating = null;
                if (now.Rating > 0 && (before == null || before.Rating > 0))
                {
                    double r = (now.Rating * now.Apps - (before?.Rating ?? 0) * (before?.Apps ?? 0)) / games;
                    if (r >= 1 && r <= 10) rating = Math.Round(r, 1);
                }
                e.Last = new MatchLine
                {
                    D = day, Games = games, Minutes = Math.Max(0, now.Minutes - (before?.Minutes ?? 0)), Goals = Math.Max(0, now.Goals - (before?.Goals ?? 0)),
                    Assists = Math.Max(0, now.Assists - (before?.Assists ?? 0)), Start = now.Starts > (before?.Starts ?? 0), Rating = rating,
                };
                if (games == 1 && e.Last.Goals >= 3) { e.Hattrick ??= day; e.HattrickCount = (e.HattrickCount ?? 0) + 1; }
            }
            e.Count = now;
            e.Seasons ??= new Dictionary<string, SeasonCount>(StringComparer.Ordinal);
            e.Seasons[season] = now;
            if (e.Seasons.Count > 20) e.Seasons.Remove(e.Seasons.Keys.OrderBy(k => k, StringComparer.Ordinal).First());
            return true;
        }

        /// <summary>Players of the book no longer at the club: when, to whom and for how much (from the season's departures).</summary>
        private static bool Departures(Book book, SeasonData d, HashSet<string> present)
        {
            string day = Day(d.Date);
            // A read that missed the squad would make everyone look gone: only a full one counts.
            if (day == null || d.Players.Count < 15) return false;
            bool changed = false;
            foreach (var e in book.Players.Values)
            {
                if (e.Left != null || present.Contains(e.Key) || e.LastSeen == null) continue;
                // Only someone seen lately: older entries left long ago, before Yagobi could tell.
                if (string.CompareOrdinal(e.LastSeen, Day(d.Date.Value.AddDays(-120))) < 0) continue;
                bool wasYouth = e.Team != null && e.Team != "first" && e.Team != "loan";
                if (wasYouth && d.YouthPlayers.Count < 5) continue;
                var deal = d.Departures.FirstOrDefault(t => !t.Loan && (e.PersonId != null && t.PersonId == e.PersonId || t.Player == e.Name));
                e.Left = day;
                e.LeftTo = deal?.OtherClub;
                e.LeftFee = deal != null && deal.Fee > 0 ? deal.Fee : null;
                changed = true;
            }
            return changed;
        }

        private static Book Load(string key)
        {
            var all = All(); if (all == null) return null;
            if (all.TryGetValue(key, out var book) && book?.Players != null)
            {
                book.Players = new Dictionary<string, Entry>(book.Players, StringComparer.Ordinal);
                return book;
            }
            return new Book { Key = key };
        }

        /// <summary>
        /// youth-safe-v1: every career's book in the file. No file = none yet. A file that is broken is put aside (".bad", nothing is lost) and the copy of the
        /// save before it is read; null = it cannot be opened just now, so this read must not write either.
        /// </summary>
        private static Dictionary<string, Book> All()
        {
            var none = new Dictionary<string, Book>(StringComparer.Ordinal);
            if (File == null) return none;
            foreach (string file in new[] { File, File + ".bak" })
            {
                try
                {
                    if (!System.IO.File.Exists(file)) continue;
                    string text = System.IO.File.ReadAllText(file);
                    if (JsonSerializer.Deserialize<Dictionary<string, Book>>(text, Options) is { } all) return all;
                    if (file == File) System.IO.File.Copy(file, File + ".bad", true);
                }
                catch (JsonException) { try { if (file == File) System.IO.File.Copy(file, File + ".bad", true); } catch (Exception) { return null; } }
                catch (Exception) { return null; }
            }
            return none;
        }

        private static bool _kept;
        private static void Save(Book book)
        {
            try
            {
                if (File == null) return;
                var all = All(); if (all == null) return;
                all[book.Key] = book;
                // Keep the file small: at most 12 careers and 400 players each.
                foreach (var extra in all.Keys.Where(k => k != book.Key).Skip(11).ToList()) all.Remove(extra);
                if (book.Players.Count > 400)
                    foreach (var old in book.Players.Values.OrderBy(e => e.LastSeason, StringComparer.Ordinal).Take(book.Players.Count - 400).Select(e => e.Key).ToList())
                        book.Players.Remove(old);
                Directory.CreateDirectory(Path.GetDirectoryName(File));
                string temp = File + ".tmp";   // written whole first, so a game that is closed half way leaves the old one
                System.IO.File.WriteAllText(temp, JsonSerializer.Serialize(all, Options));
                if (System.IO.File.Exists(File) && !_kept) { System.IO.File.Copy(File, File + ".bak", true); _kept = true; }   // the book as it was before this session
                System.IO.File.Move(temp, File, true);
            }
            catch (Exception) { }
        }
    }
}
