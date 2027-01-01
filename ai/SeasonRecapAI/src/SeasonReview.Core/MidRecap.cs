using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    /// <summary>
    /// mid-recap-v1 (jacob 12-23 "12월에 뜨는 것도 그 전용으로" + "겨울 이적시장 시작 전 영입 관련해서" + "약한 포지션들"):
    /// the sums behind the four half-season chapters and their early notice. Pure and read-only: every value comes from
    /// the season snapshot, and a value the save does not give stays null so its row or card is left out.
    /// </summary>
    internal static class MidRecap
    {
        internal const int Chapters = 4;
        /// <summary>The notice starts this many days before the second half begins.</summary>
        internal const int Lead = 5;
        /// <summary>The four chapters open by themselves from a week before until the end of the first month after.</summary>
        internal const int OpenBefore = 7, OpenAfter = 31;
        /// <summary>The button to them is there from a month before.</summary>
        internal const int OfferBefore = 31;
        /// <summary>Fewer league matches than this say too little about a half season.</summary>
        internal const int MinPlayed = 8;

        // ── Calendar ───────────────────────────────────────────────────────

        internal static DateTime? Middle(string season) =>
            SeasonDataBuilder.SeasonStart(season) is DateTime start && start.Year < 9999 ? start.AddMonths(6) : null;

        /// <summary>Only the January window is named: FM's own opening day is not read, and leagues that play within
        /// one calendar year open theirs on different days.</summary>
        internal static DateTime? WindowOpen(string season) =>
            Middle(season) is DateTime middle && middle.Month == 1 ? middle : null;

        internal static int? DaysToWindow(SeasonData d) =>
            WindowOpen(d?.Season) is DateTime open && d.Date is DateTime day ? (open - day.Date).Days : null;

        internal static bool Offered(SeasonData d) => Within(d, OfferBefore);

        internal static bool OpensItself(SeasonData d) => Within(d, OpenBefore);

        private static bool Within(SeasonData d, int before) =>
            d != null && !d.SeasonComplete && d.Date is DateTime day && Middle(d.Season) is DateTime middle &&
            day.Date >= middle.AddDays(-before) && day.Date <= middle.AddDays(OpenAfter) &&
            Math.Max(d.Matches.Count(m => m != null && m.League && !m.Friendly && !m.PlayOff), d.FixturesUnread ? d.Total?.Played ?? 0 : 0) >= MinPlayed;

        // ── Places on the pitch ────────────────────────────────────────────

        internal static readonly string[] Spots = { "GK", "RB", "CB", "LB", "CDM", "CM", "CAM", "RW", "LW", "ST" };

        internal static string SpotName(string spot) => spot switch
        {
            "GK" => "골키퍼", "RB" => "오른쪽 풀백", "CB" => "센터백", "LB" => "왼쪽 풀백", "CDM" => "수비형 미드",
            "CM" => "중앙 미드", "CAM" => "공격형 미드", "RW" => "오른쪽 윙", "LW" => "왼쪽 윙", "ST" => "스트라이커", _ => spot
        };

        private static readonly Regex Slot = new(@"^(?<band>GK|SW|WB|DM|AM|ST|D|M|F)(?<side>CL|CR|LC|RC|L|R|C)?$", RegexOptions.CultureInvariant);
        private static readonly Regex Listed = new(@"^(?<bands>[A-Z/]+)\s*(?:\((?<sides>[RLC]+)\))?$", RegexOptions.CultureInvariant);

        private static string Place(string band, string side)
        {
            char s = string.IsNullOrEmpty(side) || side.Contains('C') ? 'C' : side[0];
            return band switch
            {
                "GK" => "GK", "SW" => "CB", "DM" => "CDM", "ST" or "F" => "ST",
                "D" or "WB" => s == 'C' ? "CB" : s == 'R' ? "RB" : "LB",
                "M" => s == 'C' ? "CM" : s == 'R' ? "RW" : "LW",
                "AM" => s == 'C' ? "CAM" : s == 'R' ? "RW" : "LW",
                _ => null
            };
        }

        /// <summary>The place of a line-up code such as "DCL" or "AMR"; null when it is not one.</summary>
        internal static string PlaceOfCode(string code)
        {
            var hit = Slot.Match((code ?? "").Trim().ToUpperInvariant());
            return hit.Success ? Place(hit.Groups["band"].Value, hit.Groups["side"].Value) : null;
        }

        // The game may word positions in Korean; the same words the squad room reads (app.js scPosEn).
        private static readonly (string From, string To)[] Korean =
        {
            ("골키퍼|골", "GK"), ("스위퍼", "SW"), ("윙백", "WB"), (@"수비형\s*미드필더|수비형\s*미드|수미", "DM"),
            (@"공격형\s*미드필더|공격형\s*미드|공미", "AM"), (@"센터백|중앙\s*수비수", "D (C)"),
            (@"(?:풀백|측면\s*수비수)(?=\s*\([CLR]+\))", "D"), (@"풀백|측면\s*수비수", "D (RL)"), ("수비수|수", "D"),
            (@"(?:윙어|윙)(?=\s*\([CLR]+\))", "AM"), ("윙어|윙", "AM (RL)"), ("미드필더|미드|미", "M"), ("스트라이커|공격수|스트|공", "ST")
        };

        private static string English(string text)
        {
            if (string.IsNullOrWhiteSpace(text) || text.Length > 300) return "";
            if (text.Any(c => c >= '\uAC00' && c <= '\uD7A3'))
            {
                text = Regex.Replace(text, @"\(([^)]*)\)", m => "(" + Regex.Replace(
                    Regex.Replace(Regex.Replace(Regex.Replace(m.Groups[1].Value, "중앙|가운데|중", "C"), "왼쪽|왼|좌", "L"),
                        "오른쪽|오른|우", "R"), "[^CLR]", "") + ")");
                foreach (var (from, to) in Korean) text = Regex.Replace(text, from, to);
            }
            return text.ToUpperInvariant();
        }

        /// <summary>Every place FM's own position text lists, its first one first ("D/WB (R), M (C)" gives RB, CM).</summary>
        internal static List<string> PlacesOf(params string[] texts)
        {
            var places = new List<string>();
            foreach (string text in texts)
                foreach (string part in English(text).Split(','))
                {
                    var hit = Listed.Match(part.Trim());
                    if (!hit.Success) continue;
                    string sides = hit.Groups["sides"].Value;
                    foreach (string band in hit.Groups["bands"].Value.Split('/'))
                    {
                        void Add(string side) { if (Place(band, side) is string p && !places.Contains(p)) places.Add(p); }
                        if (sides.Length == 0 || sides.Contains('C')) Add("C");
                        foreach (char side in sides) if (side != 'C') Add(side.ToString());
                    }
                }
            return places;
        }

        // The squad room's rule (app.js sq-pos-fit): the line-up slot counts while FM itself lists the man there.
        private static string PlaceOf(PlayerSeason p)
        {
            if (p.PositionLine == 0 || p.Position == "GK") return "GK";
            var listed = PlacesOf(p.BestPosition, p.Positions);
            string played = PlaceOfCode(p.Position);
            if (played != null && (listed.Count == 0 || listed.Contains(played))) return played;
            return listed.Count > 0 ? listed[0] : null;
        }

        // ── Squad depth ────────────────────────────────────────────────────

        internal sealed class Depth
        {
            internal string Spot;
            internal int Need, Score, Age;
            internal double Rating;
            /// <summary>0 strengthen first, 1 watch, 2 fine.</summary>
            internal int Level;
            internal PlayerSeason[] First = Array.Empty<PlayerSeason>(), Backup = Array.Empty<PlayerSeason>();
            internal readonly List<string> Why = new();
            internal string Name => SpotName(Spot);
        }

        private static bool Rated(PlayerSeason p) => p.AverageRating is > 0 and <= 10;

        /// <summary>The man who is at the club now and may play for the first team.</summary>
        internal static bool Available(PlayerSeason p) =>
            p != null && !p.LoanedOut && !string.IsNullOrWhiteSpace(p.Name) && p.Name != "-" && p.Name != "?" &&
            string.IsNullOrWhiteSpace(p.YouthTeam);

        internal static int InjuryDays(SeasonData d, PlayerSeason p)
        {
            int days = p.Injured == true ? p.InjuryDays ?? 0 : 0;
            foreach (var i in d.Injuries)
                if (i != null && i.Active == true && i.Days is int n &&
                    (i.PersonId.HasValue && p.PersonId.HasValue ? i.PersonId == p.PersonId : i.Player == p.Name))
                    days = Math.Max(days, n);
            return days;
        }

        private static bool Hurt(SeasonData d, PlayerSeason p) => p.Injured == true || InjuryDays(d, p) > 0;

        internal static int? MonthsLeft(SeasonData d, PlayerSeason p) =>
            d.Date is DateTime day && p.ContractEnd is DateTime end && end.Date >= day.Date
                ? (int)Math.Round((end.Date - day.Date).TotalDays / 30.4) : null;

        /// <summary>The same scoring as the squad room's 급한 자리 (app.js dkRow): starters 45, backup 30, age 25.</summary>
        internal static Depth[] Squad(SeasonData d)
        {
            if (d == null || d.Unavailable.Contains("players")) return Array.Empty<Depth>();
            var lineup = d.MatchLineup?.Players?.Where(p => p != null && PlaceOfCode(p.Position) != null).ToArray();
            if (lineup == null || lineup.Length != 11) return Array.Empty<Depth>();
            var need = lineup.GroupBy(p => PlaceOfCode(p.Position)).ToDictionary(g => g.Key, g => g.Count());
            var pool = new Dictionary<string, List<(PlayerSeason Player, bool Eleven)>>();
            foreach (var p in d.Players.Where(Available))
            {
                var slot = lineup.FirstOrDefault(x => x.PersonId.HasValue && p.PersonId.HasValue ? x.PersonId == p.PersonId : x.Name == p.Name);
                string spot = slot != null ? PlaceOfCode(slot.Position) : PlaceOf(p);
                if (spot == null) continue;
                if (!pool.TryGetValue(spot, out var list)) pool[spot] = list = new();
                list.Add((p, slot != null));
            }
            var rows = new List<Depth>();
            foreach (string spot in Spots.Where(need.ContainsKey))
            {
                pool.TryGetValue(spot, out var list);
                var men = (list ?? new()).OrderByDescending(x => x.Eleven).ThenByDescending(x => x.Player.Minutes)
                    .ThenBy(x => x.Player.Name, StringComparer.Ordinal).Select(x => x.Player).ToArray();
                rows.Add(Judge(d, spot, need[spot], men.Take(need[spot]).ToArray(), men.Skip(need[spot]).ToArray()));
            }
            return rows.ToArray();
        }

        private static Depth Judge(SeasonData d, string spot, int need, PlayerSeason[] first, PlayerSeason[] backup)
        {
            var row = new Depth { Spot = spot, Need = need, First = first, Backup = backup };
            var rated = first.Where(Rated).ToArray();
            row.Rating = rated.Length > 0 ? rated.Average(p => p.AverageRating) : 0;
            var ages = first.Where(p => p.Age > 0).Select(p => p.Age).ToArray();
            row.Age = ages.Length > 0 ? ages.Max() : 0;
            int age = spot == "GK" ? row.Age - 3 : row.Age;
            double play = first.Length == 0 ? 0 : rated.Length == 0 ? 60 : Math.Clamp((row.Rating - 6.0) / 1.5 * 100, 0, 100);
            var ready = backup.Where(p => !Hurt(d, p) && (p.AverageRating >= 6.5 || p.CardOverall >= 60)).ToArray();
            double cover = first.Length < need ? 0 : ready.Length >= need ? 100 : ready.Length > 0 ? 65 : backup.Length > 0 ? 35 : 0;
            double years = age <= 29 ? 100 : age == 30 ? 80 : age == 31 ? 65 : age == 32 ? 50 : age == 33 ? 35 : 20;
            row.Score = (int)Math.Round(play * .45 + cover * .3 + years * .25, MidpointRounding.AwayFromZero);

            var longest = first.Select(p => (Player: p, Days: InjuryDays(d, p))).Where(x => x.Days >= 28)
                .OrderByDescending(x => x.Days).FirstOrDefault();
            if (longest.Player != null)
            {
                row.Score = Math.Max(0, row.Score - (longest.Days >= 56 ? 35 : 25));
                row.Why.Add("주전 " + ShortName(longest.Player.Name) + " 장기 부상, " + Length(longest.Days));
            }
            if (first.Length < need) row.Why.Add("주전 자리가 비어 있어요");
            if (backup.Length == 0) row.Why.Add("뒤를 받칠 선수가 없어요");
            else if (ready.Length == 0)
            {
                var next = backup[0];
                row.Why.Add("백업 " + ShortName(next.Name) + " " + next.Minutes + "분" +
                    (Rated(next) ? ", 평점 " + Rate(next.AverageRating) : ""));
            }
            if (rated.Length > 0 && row.Rating < 6.7)
                row.Why.Add("주전 평점 " + Rate(row.Rating));
            if (age >= 32) row.Why.Add("주전 " + row.Age + "세");
            if (longest.Player == null && first.Any(p => Hurt(d, p))) row.Why.Add("주전 부상 중");
            row.Level = row.Score < 50 ? 0 : row.Score < 70 ? 1 : 2;

            var ending = first.Where(p => p.LoanIn != true).Select(p => (Player: p, Months: MonthsLeft(d, p)))
                .Where(x => x.Months is int m && m <= 6).OrderBy(x => x.Months).FirstOrDefault();
            if (ending.Player != null)
                row.Why.Add(ShortName(ending.Player.Name) + " 계약 " + (ending.Months > 0 ? ending.Months + "개월 남음" : "이번 달 만료"));
            if (row.Level == 2 && (ending.Player != null || age >= 32 || first.Any(p => InjuryDays(d, p) >= 14))) row.Level = 1;
            return row;
        }

        internal static string Length(int days) => days >= 56 ? "약 " + Math.Round(days / 30.0) + "달" : days >= 14 ? "약 " + Math.Round(days / 7.0) + "주" : days + "일";
        internal static string Rate(double value) => value.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture);

        internal static string ShortName(string name)
        {
            var n = (name ?? "").Trim();
            if (n.Any(c => c >= '\uAC00' && c <= '\uD7A3')) return n;
            var parts = n.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
            return parts.Length > 1 ? parts[^1] : n;
        }

        // ── Where the team stands in the league ────────────────────────────

        internal static bool FullRun(string division, int teams, int played, MatchResult[] left, bool complete)
        {
            if (!complete || teams < 2 || left.Length < 1 || played < 1) return false;
            // The fixture reader counts only fixtures already released. A complete first stage can still
            // be followed by an unpublished championship / relegation group.
            string league = (division ?? "").ToLowerInvariant().Replace(" ", "");
            if (league.Contains("k리그1") || league.Contains("kleague1") || league.Contains("scottishpremiership") ||
                league.Contains("스코틀랜드프리미어십") || league.Contains("austrianbundesliga") ||
                league.Contains("스위스슈퍼리그") || league.Contains("swisssuperleague") || league.Contains("superligaen") ||
                league.Contains("belgianproleague") || league.Contains("그리스슈퍼리그")) return false;
            return (played + left.Length) % (teams - 1) == 0 &&
                !left.Any(m => Regex.IsMatch(m.Stage ?? "", "스플릿|파이널 [AB]|상위|하위|split|championship group|relegation group",
                    RegexOptions.IgnoreCase | RegexOptions.CultureInvariant));
        }

        // Zero = open, 1 = win, 2 = draw, 3 = loss. Use the most recent prior meeting.
        internal static int[] Choices(int preset, MatchResult[] games, MatchResult[] played, int position, int[] ranks)
        {
            var picks = new int[games.Length];
            for (int i = 0; i < games.Length; i++)
            {
                if (preset == 0)
                {
                    var last = played.LastOrDefault(m => string.Equals(m.Opponent, games[i].Opponent, StringComparison.OrdinalIgnoreCase));
                    picks[i] = last?.Outcome switch { 'W' => 1, 'D' => 2, 'L' => 3, _ => 0 };
                }
                else if (preset == 1 && games[i].Home || preset == 2 && position > 0 && ranks[i] > position) picks[i] = 1;
            }
            return picks;
        }

        internal sealed record Projection(int Points, int Picked, int? Rank, int? Line, int[] Totals);

        internal static Projection Project(int points, int played, int[] picks, int[] ranks,
            RecapRcx.FlowStanding[] table, bool full, int target)
        {
            int picked = 0, earned = 0;
            int Round(double x) => (int)Math.Round(x, MidpointRounding.AwayFromZero);
            var locked = new int[table.Length];
            var gained = new int[table.Length];
            for (int i = 0; i < picks.Length; i++)
            {
                int other = ranks[i] - 1;
                if (other < 0 || other >= table.Length || table[other].IsOurs) full = false;
                if (picks[i] == 0) continue;
                picked++;
                earned += picks[i] == 1 ? 3 : picks[i] == 2 ? 1 : 0;
                if (!full) continue;
                locked[other]++;
                gained[other] += picks[i] == 3 ? 3 : picks[i] == 2 ? 1 : 0;
            }
            int total = points + earned + Round((double)points * (picks.Length - picked) / Math.Max(1, played));
            var partial = new Projection(total, picked, null, null, Array.Empty<int>());
            if (!full || played < 1 || table.Count(t => t.IsOurs) != 1 || table.Any(t => t.Record?.Played is not > 0 || !t.Points.HasValue)) return partial;
            int me = Array.FindIndex(table, t => t.IsOurs);
            if (table[me].Record.Played != played || table[me].Points != points) return partial;
            var totals = new int[table.Length];
            int Difference(int i) => table[i].Record.GoalsFor - table[i].Record.GoalsAgainst;
            int rank = 1;
            for (int i = 0; i < table.Length; i++)
            {
                if (i == me) { totals[i] = total; continue; }
                int count = table[i].Record.Played, now = table[i].Points.Value;
                int open = played + picks.Length - count - locked[i];
                if (open < 0) return partial;
                totals[i] = now + gained[i] + Round((double)now * open / count);
                if (totals[i] > total || totals[i] == total && Difference(i) > Difference(me)) rank++;
            }
            int? line = target > 0 && target < totals.Length ?
                totals.Where((_, i) => i != me).OrderByDescending(p => p).ElementAt(target - 1) : null;
            return new Projection(total, picked, rank, line, totals);
        }


        /// <summary>A line of the table. <paramref name="Team"/> at <paramref name="Place"/> is the club our gap is counted to.</summary>
        internal sealed record Boundary(int Rank, string Title, int Gap, string Team = null, int Place = 0)
        {
            internal string Versus => Team == null ? null : $"{Place}위 {Team}" +
                (Gap == 0 ? ", 승점 같음" : $"보다 {Math.Abs(Gap)}점 " + (Gap > 0 ? "앞" : "뒤"));
        }

        /// <summary>The line the board's own league goal speaks of, as a place; null when its words name none.</summary>
        internal static int? GoalPlace(string goal, string division, int teams, (int Promotion, int Playoff, int Relegation) bands)
        {
            if (string.IsNullOrWhiteSpace(goal) || teams < 2) return null;
            string g = goal.ToLowerInvariant();
            if (!string.IsNullOrWhiteSpace(division)) g = g.Replace(division.Trim().ToLowerInvariant(), " ");   // "챔피언십" is no champion
            bool Has(params string[] words) => words.Any(g.Contains);
            int? Last(params string[] zones)
            {
                int last = 0;
                for (int i = 1; i <= teams; i++) if (zones.Contains(LeagueRules.Zone(division, teams, i))) last = i;
                return last > 0 ? last : null;
            }
            int? Band(int n) => n > 0 && n < teams ? n : null;
            if (Has("강등", "잔류", "relegat", "surviv")) return Band(bands.Relegation - 1);
            if (Has("컨퍼런스", "conference")) return Last("europe3");
            if (Has("유로파", "europa")) return Last("europe2");
            if (Has("챔피언스", "champions league")) return Last("europe");
            if (Has("유럽", "대륙", "europe", "continental")) return Last("europe", "europe2", "europe3");
            if (Has("플레이오프", "play-off", "playoff", "play off")) return Band(bands.Playoff);
            if (Has("우승", "선두", "champion", "title", "win the")) return 1;
            if (Has("승격", "promot")) return Band(bands.Promotion);
            if (Has("상위 절반", "top half")) return teams / 2;
            return null;
        }

        // The Nth *other* club sets the cutoff even when we occupy that place. The board's goal picks the line; the nearest one otherwise.
        internal static Boundary Nearest(string division, RecapRcx.FlowStanding[] table,
            (int Promotion, int Playoff, int Relegation) bands, string goal = null)
        {
            if (table.Length < 2 || table.Any(t => !t.Points.HasValue) || table.Count(t => t.IsOurs) != 1) return null;
            var us = table.First(t => t.IsOurs);
            var others = table.Where(t => !t.IsOurs).OrderByDescending(t => t.Points.Value).ToArray();
            var lines = new List<Boundary>();
            void Add(int n, string title)
            {
                if (n > 0 && n <= others.Length) lines.Add(new Boundary(n, title, us.Points.Value - others[n - 1].Points.Value,
                    others[n - 1].Team, others[n - 1].Position));
            }
            if (GoalPlace(goal, division, table.Length, bands) is int aim)
            {
                Add(aim, aim == 1 ? "우승 싸움" : aim == bands.Relegation - 1 ? "잔류 싸움" : aim + "위 싸움");
                if (lines.Count > 0) return lines[0];
            }
            Add(bands.Promotion, bands.Promotion + "위 싸움");
            Add(bands.Playoff, bands.Playoff + "위 싸움");
            Add(bands.Relegation - 1, "잔류 싸움");
            for (int i = 1; i < table.Length; i++)
            {
                string zone = LeagueRules.Zone(division, table.Length, i);
                if (zone == "champion") Add(i, "우승 싸움");
                if ((zone is "europe" or "europe2" or "europe3") && LeagueRules.Zone(division, table.Length, i + 1) != zone)
                    Add(i, i + "위 싸움");
            }
            return lines.OrderBy(x => Math.Abs(x.Gap)).ThenBy(x => Math.Abs(x.Rank - us.Position)).FirstOrDefault();
        }

        internal sealed record Timeline(int[][] Places, int[][] Behind, int[] Gaps, char[] Results);

        internal static LivePublished.LabTeam[] Aligned(SeasonData d, RecapRcx.FlowStanding[] table, LivePublished.LabTable lab)
        {
            if (lab?.Teams == null || table.Length < 2 || lab.Teams.Length != table.Length ||
                lab.Division != d.Division || lab.Season != d.Season || d.Date?.Date < lab.Day ||
                lab.Career != (d.SaveName ?? d.Career) + "|" + (d.CareerStart ?? "") ||
                table.Count(t => t.IsOurs) != 1 || lab.Teams.Count(t => t?.Mine == 1) != 1) return null;
            var rows = new LivePublished.LabTeam[table.Length];
            for (int i = 0; i < rows.Length; i++)
            {
                var t = table[i];
                var found = lab.Teams.FirstOrDefault(x => x != null && (x.Mine == 1) == t.IsOurs &&
                    (string.Equals(x.Name, t.Team, StringComparison.OrdinalIgnoreCase) || t.IsOurs && Ours(d, x.Name)));
                if (found?.Games == null || rows.Contains(found) || found.Games.Length != t.Record?.Played ||
                    found.Games.Any(g => g.Day <= 0 || g.Gf < 0 || g.Ga < 0)) return null;
                rows[i] = found;
            }
            return rows.Sum(x => x.Games.Length) == 2 * lab.Played ? rows : null;
        }

        // One pass shared with the season graph. The final observation includes official deductions.
        internal static Timeline RoundTable(SeasonData d, RecapRcx.FlowStanding[] table, int played, LivePublished.LabTable lab, int target)
        {
            var rows = Aligned(d, table, lab);
            if (rows == null) return null;
            int me = Array.FindIndex(table, t => t.IsOurs);
            var days = rows[me].Games.Select(x => x.Day).OrderBy(x => x).ToArray();
            if (days.Length < 3 || days.Length != played || days.Distinct().Count() != played) return null;
            int n = rows.Length; var at = new int[n]; var pts = new int[n]; var gd = new int[n]; var gf = new int[n];
            var games = rows.Select(r => r.Games.OrderBy(x => x.Day).ToArray()).ToArray();
            var places = new int[n][]; var behind = new int[n][];
            for (int i = 0; i < n; i++) { places[i] = new int[days.Length]; behind[i] = new int[days.Length]; }
            var gaps = target > 0 && target < n ? new int[days.Length] : null;
            for (int r = 0; r < days.Length; r++)
            {
                bool last = r == days.Length - 1;
                for (int i = 0; i < n; i++)
                    while (at[i] < games[i].Length && (games[i][at[i]].Day <= days[r] || last))
                    {
                        var x = games[i][at[i]++];
                        pts[i] += x.Gf > x.Ga ? 3 : x.Gf == x.Ga ? 1 : 0; gd[i] += x.Gf - x.Ga; gf[i] += x.Gf;
                    }
                var order = Enumerable.Range(0, n).ToArray();
                if (!last) order = order.OrderByDescending(i => pts[i]).ThenByDescending(i => gd[i]).ThenByDescending(i => gf[i]).ThenBy(i => i).ToArray();
                int top = order.Max(i => last ? table[i].Points ?? pts[i] : pts[i]);
                for (int j = 0; j < n; j++) places[order[j]][r] = j + 1;
                for (int i = 0; i < n; i++) behind[i][r] = (last ? table[i].Points ?? pts[i] : pts[i]) - top;
                if (gaps != null)
                    gaps[r] = behind[me][r] - order.Where(i => i != me).Select(i => behind[i][r]).OrderByDescending(x => x).ElementAt(target - 1);
            }
            return new Timeline(places, behind, gaps, games[me].Select(x => x.Gf > x.Ga ? 'W' : x.Gf < x.Ga ? 'L' : 'D').ToArray());
        }

        internal sealed record Standing(string Name, string Value, int Rank, int Teams)
        {
            /// <summary>0 best … 3 worst quarter of the table.</summary>
            internal int Quarter => Teams < 4 ? 1 : Math.Min(3, (Rank - 1) * 4 / Teams);
            internal string Grade => "ABCD".Substring(Quarter, 1);
        }

        /// <summary>Per-match places among every club of the table; expected goals only when FM's own table lists the whole league.</summary>
        internal static Standing[] LeaguePlaces(SeasonData d, string statsJson)
        {
            var result = new List<Standing>();
            if (d == null || d.LeagueFromFixtures) return result.ToArray();
            var table = d.Standings.Where(t => t.Team != null && t.Record?.Played > 0).ToArray();
            int n = table.Length;
            var ours = table.Where(t => Ours(d, t.Team)).ToArray();
            if (n < 6 || ours.Length != 1 || d.LeagueSize is int size && size != n) return result.ToArray();
            void Add(string name, Func<LeagueRecord, double> value, bool high, Func<LeagueRecord, string> text)
            {
                double mine = value(ours[0].Record) / ours[0].Record.Played;
                int better = table.Count(t =>
                {
                    double other = value(t.Record) / t.Record.Played;
                    return high ? other > mine + 1e-9 : other < mine - 1e-9;
                });
                result.Add(new Standing(name, text(ours[0].Record), better + 1, n));
            }
            Add("승리", r => r.Won, true, r => r.Won + "승");
            Add("득점", r => r.GoalsFor, true, r => r.GoalsFor + "골");
            Add("실점", r => r.GoalsAgainst, false, r => r.GoalsAgainst + "골");
            Add("패배", r => r.Lost, false, r => r.Lost + "패");
            foreach (var x in Expected(statsJson, n)) result.Add(x);
            return result.ToArray();
        }

        internal sealed record Mark(string Key, Standing Place, double Rate);
        internal sealed record Card(int Played, int Teams, string Division, Dictionary<string, double> Values, Dictionary<string, int> Ranks);

        internal static SeasonSnapshot Previous(SeasonData d)
        {
            string last = FinanceHistory.PreviousSeason(d?.Season);
            return last == null || string.IsNullOrWhiteSpace(d.Division) ? null :
                d.PastSeasons?.FirstOrDefault(s => s?.Season == last && s.Division == d.Division);
        }

        internal static Mark[] Report(SeasonData d, RecapRcx.FlowStanding[] table, string stats, LivePublished.LabTable lab)
        {
            int n = table.Length, me = Array.FindIndex(table, x => x.IsOurs);
            if (d.LeagueFromFixtures || n < 2 || d.LeagueSize != n || me < 0 || table.Count(t => t.IsOurs) != 1 ||
                table.Any(t => t.Record?.Played is not > 0 || !t.Points.HasValue)) return Array.Empty<Mark>();
            var result = new List<Mark>();
            void Add(string key, string name, double[] values, bool high)
            {
                int rank = 1 + values.Count(v => high ? v > values[me] + 1e-9 : v < values[me] - 1e-9);
                result.Add(new Mark(key, new Standing(name, Rate(values[me]), rank, n), values[me]));
            }
            double[] Per(Func<RecapRcx.FlowStanding, double> f) => table.Select(t => f(t) / t.Record.Played).ToArray();
            var xg = new Dictionary<string, (double For, double Against)>(StringComparer.OrdinalIgnoreCase);
            if (!string.IsNullOrWhiteSpace(stats))
                try
                {
                    using var doc = JsonDocument.Parse(stats);
                    if (doc.RootElement.TryGetProperty("xg", out var rows) && rows.GetArrayLength() == n)
                        foreach (var row in rows.EnumerateArray())
                        {
                            if (!row.TryGetProperty("team", out var team) || team.GetString() is not string name ||
                                !row.TryGetProperty("xgf", out var f) || !f.TryGetDouble(out var made) || !double.IsFinite(made) || made < 0 ||
                                !row.TryGetProperty("xga", out var a) || !a.TryGetDouble(out var given) || !double.IsFinite(given) || given < 0) break;
                            if (Ours(d, name)) name = table[me].Team;
                            if (row.TryGetProperty("mine", out var mine) && (mine.ValueKind == JsonValueKind.True) !=
                                string.Equals(name, table[me].Team, StringComparison.OrdinalIgnoreCase)) break;
                            if (!xg.TryAdd(name, (made, given))) break;
                        }
                }
                catch (Exception e) when (e is JsonException || e is InvalidOperationException) { xg.Clear(); }
            bool hasXg = xg.Count == n && table.All(t => xg.ContainsKey(t.Team));
            Add("p", "승점", Per(t => t.Points.Value), true);
            if (hasXg) Add("x", "만든 기회 (xG)", Per(t => xg[t.Team].For), true);
            Add("f", "넣은 골", Per(t => t.Record.GoalsFor), true);
            if (hasXg) Add("y", "내준 기회 (xGA)", Per(t => xg[t.Team].Against), false);
            Add("a", "내준 골", Per(t => t.Record.GoalsAgainst), false);
            var clubs = Aligned(d, table, lab);
            if (clubs != null)
                foreach (int home in new[] { 1, 0 })
                {
                    var sets = clubs.Select(t => t.Games.Where(g => g.Home == home).ToArray()).ToArray();
                    if (sets.All(g => g.Length > 0))
                        Add(home == 1 ? "h" : "v", home == 1 ? "홈 승점" : "원정 승점",
                            sets.Select(g => g.Average(x => x.Gf > x.Ga ? 3d : x.Gf == x.Ga ? 1d : 0d)).ToArray(), true);
                }
            return result.ToArray();
        }

        internal static Card RecordCard(Mark[] rows, int played, string division) =>
            new(played, rows[0].Place.Teams, division, rows.ToDictionary(r => r.Key, r => Math.Round(r.Rate, 4)),
                rows.ToDictionary(r => r.Key, r => r.Place.Rank));

        internal static string[] Observations(Card c, int? delta)
        {
            var notes = new List<string>();
            void Compare(string goals, string shots, string kind)
            {
                if (!c.Values.TryGetValue(goals, out double g) || !c.Values.TryGetValue(shots, out double x)) return;
                double diff = (g - x) * c.Played;
                if (Math.Abs(diff) < Math.Max(3, c.Played * .15)) return;
                string amount = Math.Abs(diff).ToString("0.0", System.Globalization.CultureInfo.InvariantCulture);
                notes.Add($"{kind} 기회보다 {amount}골 {(diff > 0 ? "더" : "덜")} {(goals == "f" ? "넣었어요" : "내줬어요")}");
            }
            Compare("f", "x", "만든");
            Compare("a", "y", "내준");
            if (c.Ranks.TryGetValue("h", out int home) && c.Ranks.TryGetValue("v", out int away) &&
                Math.Abs(home - away) >= Math.Max(4, Math.Ceiling(c.Teams / 4d)))
                notes.Add($"홈 승점은 {home}위, 원정 승점은 {away}위예요");
            if (delta is int diff && Math.Abs(diff) >= 4)
                notes.Add($"작년보다 승점이 {Math.Abs(diff)}점 {(diff > 0 ? "늘었어요" : "줄었어요")}");
            return notes.Take(3).ToArray();
        }


        private static bool Ours(SeasonData d, string team) => !string.IsNullOrWhiteSpace(team) && (
            string.Equals(team, d.Club, StringComparison.OrdinalIgnoreCase) || string.Equals(team, d.ClubLongName, StringComparison.OrdinalIgnoreCase));

        private static IEnumerable<Standing> Expected(string json, int teams)
        {
            var rows = new List<(bool Mine, double For, double Against)>();
            if (!string.IsNullOrEmpty(json))
                try
                {
                    using var doc = JsonDocument.Parse(json);
                    if (doc.RootElement.TryGetProperty("xg", out var list) && list.ValueKind == JsonValueKind.Array)
                        foreach (var e in list.EnumerateArray())
                            if (e.TryGetProperty("xgf", out var f) && f.TryGetDouble(out double made) &&
                                e.TryGetProperty("xga", out var a) && a.TryGetDouble(out double given))
                                rows.Add((e.TryGetProperty("mine", out var m) && m.ValueKind == JsonValueKind.True, made, given));
                }
                catch (Exception) { rows.Clear(); }
            if (rows.Count != teams || rows.Count(r => r.Mine) != 1) yield break;
            var us = rows.First(r => r.Mine);
            yield return new Standing("만든 기회 (xG)", us.For.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture), 1 + rows.Count(r => r.For > us.For), teams);
            yield return new Standing("내준 기회 (xGA)", us.Against.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture), 1 + rows.Count(r => r.Against < us.Against), teams);
        }

        // ── Matches ────────────────────────────────────────────────────────

        internal sealed record Turn(MatchResult Match, int Round, string Note);

        /// <summary>Up to three league matches that shaped the half: the biggest win, the heaviest defeat, and the day of the best place.</summary>
        internal static Turn[] Turns(RecapRcx.FlowView flow)
        {
            var games = flow?.Matches ?? Array.Empty<MatchResult>();
            if (games.Length < MinPlayed) return Array.Empty<Turn>();
            var picks = new List<Turn>();
            int At(Func<MatchResult, bool> which, Func<MatchResult, int> size)
            {
                int best = -1;
                for (int i = 0; i < games.Length; i++)
                    if (which(games[i]) && (best < 0 || size(games[i]) > size(games[best]))) best = i;
                return best;
            }
            void Take(int i, string note) { if (i >= 0 && picks.All(p => p.Round != i + 1)) picks.Add(new Turn(games[i], i + 1, note)); }
            Take(At(m => m.Outcome == 'W', m => (m.GoalsFor - m.GoalsAgainst) * 20 + m.GoalsFor), "가장 크게 이긴 경기");
            Take(At(m => m.Outcome == 'L', m => (m.GoalsAgainst - m.GoalsFor) * 20 + m.GoalsAgainst), "가장 크게 진 경기");
            if (flow.HasPositions && flow.Rounds.Length == games.Length)
            {
                int top = flow.Rounds.Where(r => r.Position > 0).Min(r => r.Position.Value);
                int first = Array.FindIndex(flow.Rounds, r => r.Position == top);
                // A place held since the start is not a day that changed anything.
                if (first >= 3) Take(first, "가장 높은 " + top + "위에 오른 경기");
            }
            int late = Enumerable.Range(0, games.Length).Where(i => games[i].Outcome == 'W' && picks.All(p => p.Round != i + 1))
                .Select(i => i + 1).DefaultIfEmpty(0).Max();
            if (picks.Count < 3 && late > 0) Take(late - 1, "가장 최근에 이긴 경기");
            return picks.OrderBy(p => p.Round).ToArray();
        }

        internal sealed record Again(MatchResult Lost, MatchResult Next);

        /// <summary>Clubs that beat us in the league and are still to come, in date order.</summary>
        internal static Again[] Rematches(IEnumerable<MatchResult> played, IEnumerable<MatchResult> left) =>
            left.Where(n => n?.Opponent != null).Select(n => new Again(played.Where(m => m.Outcome == 'L' && m.Opponent == n.Opponent)
                .OrderByDescending(m => m.GoalsAgainst - m.GoalsFor).FirstOrDefault(), n))
                .Where(x => x.Lost != null).GroupBy(x => x.Next.Opponent).Select(g => g.OrderBy(x => x.Next.Date).First())
                .OrderBy(x => x.Next.Date ?? DateTime.MaxValue).ToArray();

        internal sealed record Pace(string Name, double PerMatch, int Added, int Total);

        /// <summary>Plain sums, not predictions: the rest of the league at a rate the team really showed.</summary>
        internal static Pace[] Paces(int points, int left, LeagueRecord total, LeagueRecord home, LeagueRecord away, RecapRcx.FlowMonth last)
        {
            if (left <= 0 || total == null || total.Played <= 0) return Array.Empty<Pace>();
            var rows = new List<Pace>();
            void Add(string name, double rate)
            {
                if (!double.IsFinite(rate)) return;
                int added = (int)Math.Round(rate * left, MidpointRounding.AwayFromZero);
                rows.Add(new Pace(name, rate, added, points + added));
            }
            Add("지금처럼", (double)total.Points / total.Played);
            if (last != null && last.Count >= 3) Add(last.Month + "월처럼", (double)last.Points / last.Count);
            if (home?.Played >= 4) Add("모두 홈처럼", (double)home.Points / home.Played);
            if (away?.Played >= 4) Add("모두 원정처럼", (double)away.Points / away.Played);
            return rows.OrderByDescending(r => r.Total).ToArray();
        }

        // ── Players ────────────────────────────────────────────────────────

        internal sealed record Signing(TransferDeal Deal, PlayerSeason Player, int Verdict);

        /// <summary>This season's arrivals. Verdict: 0 works, 1 waiting, 2 no place (both from what he played, not from opinion).</summary>
        internal static Signing[] Signings(SeasonData d)
        {
            if (d == null || d.Unavailable.Contains("transfers") || d.Unavailable.Contains("players")) return Array.Empty<Signing>();
            var start = SeasonDataBuilder.SeasonStart(d.Season);
            int games = d.Matches.Count(m => m != null && !m.Friendly);
            var rows = new List<Signing>();
            foreach (var deal in d.Arrivals.Where(a => a != null && (a.Date == null || start == null || a.Date >= start.Value.AddDays(-31))))
            {
                var p = d.Players.FirstOrDefault(x => Available(x) && (deal.PersonId.HasValue && x.PersonId.HasValue
                    ? x.PersonId == deal.PersonId : x.Name == deal.Player));
                if (p == null || rows.Any(r => r.Player == p)) continue;
                bool regular = games > 0 && p.Appearances * 5 >= games * 2; // 40% of the matches
                int verdict = regular && p.AverageRating >= 6.8 ? 0 : p.Minutes < 90 && p.Appearances <= 1 ? 2 : 1;
                rows.Add(new Signing(deal, p, verdict));
            }
            return rows.OrderBy(r => r.Verdict).ThenByDescending(r => r.Player.Minutes).ToArray();
        }

        internal sealed record Change(PlayerSeason Player, double Before, double Now)
        {
            internal double Delta => Now - Before;
        }

        /// <summary>The last two recorded months against the ones before. Needs three appearances on each side.</summary>
        internal static (Change[] Rows, string Label) Form(SeasonData d) => Form(d, null);

        /// <summary>With <paramref name="from"/>, the months before that day against the months from it on.</summary>
        internal static (Change[] Rows, string Label) Form(SeasonData d, DateTime? from)
        {
            var months = d?.RecapMonths?.Where(m => m?.players != null && m.month?.Length == 7)
                .OrderBy(m => m.month, StringComparer.Ordinal).ToArray();
            if (months == null || months.Length < 2) return (Array.Empty<Change>(), null);
            int split = months.Length - Math.Min(2, months.Length / 2);
            if (from is DateTime day)
            {
                string key = day.ToString("yyyy-MM", System.Globalization.CultureInfo.InvariantCulture);
                split = months.Count(m => string.CompareOrdinal(m.month, key) < 0);
                if (split < 2 || months.Length - split < 2) return (Array.Empty<Change>(), null);
            }
            var early = months.Take(split).ToArray();
            var late = months.Skip(split).ToArray();
            (int Apps, double Sum) Total(MonthBook.Month[] part, PlayerSeason p)
            {
                int apps = 0; double sum = 0;
                foreach (var m in part)
                    foreach (var line in m.players)
                        if (line.rating is double r && r > 0 && (line.id.HasValue && p.PersonId.HasValue ? line.id == p.PersonId : line.name == p.Name))
                        { apps += line.apps; sum += r * line.apps; }
                return (apps, sum);
            }
            var rows = d.Players.Where(Available).Select(p => (Player: p, A: Total(early, p), B: Total(late, p)))
                .Where(x => x.A.Apps >= 3 && x.B.Apps >= 3)
                .Select(x => new Change(x.Player, x.A.Sum / x.A.Apps, x.B.Sum / x.B.Apps))
                .Where(x => Math.Abs(x.Delta) >= .05).OrderByDescending(x => x.Delta).ToArray();
            static string Span(MonthBook.Month[] part)
            {
                string a = int.Parse(part[0].month.Substring(5)) + "", b = int.Parse(part[^1].month.Substring(5)) + "";
                return a == b ? a + "월" : a + "~" + b + "월";
            }
            return (rows, Span(early) + "과 " + Span(late) + " 평점");
        }

        /// <summary>Men who hardly played, healthy ones only. Zero minutes beside appearances means FM gave no minutes.</summary>
        internal static PlayerSeason[] Unused(SeasonData d)
        {
            if (d == null || d.Unavailable.Contains("players")) return Array.Empty<PlayerSeason>();
            if (!d.Players.Any(p => p != null && p.Minutes >= 600)) return Array.Empty<PlayerSeason>();
            return d.Players.Where(p => Available(p) && p.Minutes is >= 0 and < 200 && !(p.Minutes == 0 && p.Appearances > 0) &&
                    PlaceOf(p) != "GK" && InjuryDays(d, p) < 28)
                .OrderByDescending(p => p.WeeklyWage ?? 0).ThenBy(p => p.Minutes).ToArray();
        }

        internal static PlayerSeason[] Expiring(SeasonData d) =>
            d == null || d.Date is not DateTime day || d.Unavailable.Contains("players") ? Array.Empty<PlayerSeason>() :
            d.Players.Where(p => Available(p) && p.LoanIn != true && p.ContractEnd is DateTime end && end.Date >= day.Date &&
                (end.Date - day.Date).TotalDays <= 190).OrderByDescending(p => p.Minutes).ToArray();

        // ── Candidates ─────────────────────────────────────────────────────

        internal sealed record Candidate(PlayerSeason Player, string Spot, string Grade, bool OnList);

        internal static int GradeOrder(string grade)
        {
            if (string.IsNullOrWhiteSpace(grade) || grade.Length > 2) return 99;
            int band = "SABCDEF".IndexOf(char.ToUpperInvariant(grade[0]));
            return band < 0 ? 99 : band * 3 + (grade.EndsWith("+") ? 0 : grade.EndsWith("-") ? 2 : 1);
        }

        /// <summary>The price under which a man is no help to this squad: a fifth of the middle price of the 16 who play most.
        /// Null when FM shows too few prices of our own players.</summary>
        internal static double? PriceFloor(SeasonData d, Func<string, double?> price)
        {
            if (d == null || price == null) return null;
            var own = d.Players.Where(p => Available(p) && p.Minutes > 0).OrderByDescending(p => p.Minutes).Take(16)
                .Select(p => price(p.ValueMax) ?? price(p.ValueMin)).Where(v => v > 0).Select(v => v.Value).OrderBy(v => v).ToArray();
            return own.Length >= 6 ? own[own.Length / 2] * .2 : null;
        }

        /// <summary>Players the club's own scouting already has (영입 명단 and the scouting centre) for the places that need one,
        /// in the order of the scouts' own grade. Never a player from outside those lists, never a hidden value.
        /// With <paramref name="price"/>, men far under the level of our own squad are left out (PC 01-02: a Derby striker of 54억
        /// behind Haaland), except a teenager or 20 to 21 year old the scouts grade A; with <paramref name="budget"/>, those we can pay come first.</summary>
        internal static Candidate[] Candidates(SeasonData d, IEnumerable<Depth> spots, int each, Func<string, double?> price = null, double? budget = null)
        {
            var result = new List<Candidate>();
            if (d == null) return result.ToArray();
            var own = new HashSet<string>(d.Players.Where(p => p?.Name != null).Select(p => p.Name), StringComparer.Ordinal);
            var pool = d.Shortlist.Select(p => (Player: p, List: true)).Concat(d.ScoutedList.Select(p => (Player: p, List: false)))
                .Where(x => x.Player != null && !string.IsNullOrWhiteSpace(x.Player.Name) && !own.Contains(x.Player.Name) &&
                    !Ours(d, x.Player.ClubName))
                .GroupBy(x => x.Player.PersonId?.ToString() ?? x.Player.Name).Select(g => g.OrderByDescending(x => x.List).First()).ToArray();
            var used = new HashSet<PlayerSeason>();
            double? floor = PriceFloor(d, price);
            bool Level(PlayerSeason p) => floor is not double least || (price(p.ValueMax) ?? price(p.ValueMin)) is not double worth ||
                worth >= least || p.Age is > 0 and <= 21 && GradeOrder(Grade(p)) < 6;
            bool Dear(PlayerSeason p) => price != null && budget is double have && (price(p.ValueMin) ?? price(p.ValueMax)) > have;
            foreach (var spot in spots)
                foreach (var pick in pool.Where(x => !used.Contains(x.Player) &&
                        PlacesOf(x.Player.BestPosition, x.Player.Positions, x.Player.Position).Contains(spot.Spot) && Level(x.Player))
                    .Select(x => new Candidate(x.Player, spot.Spot, Grade(x.Player), x.List))
                    .OrderBy(x => Dear(x.Player)).ThenBy(x => GradeOrder(x.Grade)).ThenByDescending(x => x.OnList).ThenBy(x => x.Player.Age > 0 ? x.Player.Age : 99)
                    .ThenBy(x => x.Player.Name, StringComparer.Ordinal).Take(each))
                {
                    used.Add(pick.Player);
                    result.Add(pick);
                }
            return result.ToArray();

            static string Grade(PlayerSeason p) => p.ScoutStars != null &&
                p.ScoutStars.TryGetValue("ScoutRecommendationGrade", out string g) && GradeOrder(g?.Trim()) < 99 ? g.Trim() : null;
        }

        /// <summary>Points ahead of (or behind) last season after the same number of matches in the same division.</summary>
        internal static int? AgainstLastSeason(SeasonData d, int played, int points)
        {
            var past = Previous(d);
            return past?.PointsByMatch != null && (past.Played == 0 || past.PointsByMatch.Count == past.Played) && played > 0 && past.PointsByMatch.Count >= played
                ? points - past.PointsByMatch[played - 1] : null;
        }

        /// <summary>The most matches in any 14 days still to come (every competition), with the first day of that run.</summary>
        internal static (int Count, DateTime From) Busiest(IEnumerable<MatchResult> left)
        {
            var days = left.Where(m => m?.Date != null).Select(m => m.Date.Value.Date).OrderBy(x => x).ToArray();
            (int Count, DateTime From) best = default;
            for (int i = 0, end = 0; i < days.Length; i++)
            {
                while (end < days.Length && (days[end] - days[i]).TotalDays < 14) end++;
                if (end - i > best.Count) best = (end - i, days[i]);
            }
            return best;
        }

        // ── The early notice ───────────────────────────────────────────────

        /// <summary>One line for the notice from the last read, or null when that read is another club's, too old or too thin.</summary>
        internal static string NoticeLine(SeasonData d, DateTime today)
        {
            if (d?.Date is not DateTime day || Math.Abs((today.Date - day.Date).TotalDays) > 10) return null;
            var parts = new List<string>();
            if (d.LeaguePosition is int rank && rank > 0)
                parts.Add("지금 " + rank + "위" + (d.PointsFromTable is int pts ? " · 승점 " + pts : ""));
            var weak = Squad(d).Where(x => x.Level == 0).OrderBy(x => x.Score).Take(2).Select(x => x.Name).ToArray();
            if (weak.Length > 0) parts.Add("보강 먼저: " + string.Join(", ", weak));
            return parts.Count > 0 ? string.Join("\n", parts) : null;
        }

        // ── The finished season ────────────────────────────────────────────

        internal sealed record HalfSide(int Played, int Won, int Drawn, int Lost, int For, int Against,
            double? HomePpg, double? AwayPpg, int? Place)
        {
            internal int Points => Won * 3 + Drawn;
            internal double Ppg => Played == 0 ? 0 : (double)Points / Played;
        }

        /// <summary>The first and the second half of the league games, in the order they were played. An odd game
        /// belongs to the second half. <paramref name="places"/> is the table place after each game, if known.</summary>
        internal static (HalfSide First, HalfSide Second)? Halves(MatchResult[] games, int?[] places)
        {
            if (games == null || games.Length < MinPlayed) return null;
            int half = games.Length / 2;
            HalfSide Side(MatchResult[] part, int last)
            {
                double? Ppg(bool home)
                {
                    var set = part.Where(m => m.Home == home).ToArray();
                    return set.Length == 0 ? null : set.Average(m => m.Outcome == 'W' ? 3d : m.Outcome == 'D' ? 1d : 0d);
                }
                return new HalfSide(part.Length, part.Count(m => m.Outcome == 'W'), part.Count(m => m.Outcome == 'D'),
                    part.Count(m => m.Outcome == 'L'), part.Sum(m => m.GoalsFor), part.Sum(m => m.GoalsAgainst),
                    Ppg(true), Ppg(false), places?.Length == games.Length && places[last] > 0 ? places[last] : null);
            }
            return (Side(games.Take(half).ToArray(), half - 1), Side(games.Skip(half).ToArray(), games.Length - 1));
        }

        /// <summary>One sentence for the two halves: the places when both are known, else the points per game.</summary>
        internal static string HalvesLine(HalfSide first, HalfSide second)
        {
            if (first.Place is int a && second.Place is int b)
                return a == b ? a + "위로 돌아서 " + b + "위를 지켰어요" : a + "위로 돌아서 " + b + "위로 끝냈어요";
            return Rate(first.Ppg) == Rate(second.Ppg) ? "전반기와 후반기 승점 속도가 같았어요" :
                second.Ppg > first.Ppg ? "후반기에 승점을 더 빨리 모았어요" : "후반기에 승점 속도가 떨어졌어요";
        }

        internal static string HalvesPace(HalfSide first, HalfSide second)
        {
            string a = Rate(first.Ppg), b = Rate(second.Ppg);
            return a == b ? "경기당 승점은 전반기와 후반기 모두 " + a + "이에요" :
                "경기당 승점이 " + a + "에서 " + b + Toward(b) + (second.Ppg > first.Ppg ? " 올랐어요" : " 내려갔어요");
        }

        // 영, 삼 and 육 end in a consonant, so they take 으로.
        private static string Toward(string number) => number[^1] is '0' or '3' or '6' ? "으로" : "로";

        /// <summary>The places at the end of a season: points first, with the table's own place.</summary>
        internal static Standing[] FinalPlaces(SeasonData d, string statsJson)
        {
            var rows = LeaguePlaces(d, statsJson);
            if (rows.Length == 0) return rows;
            var ours = d.Standings.First(t => t.Record?.Played > 0 && Ours(d, t.Team));
            int? points = ours.Points ?? d.PointsFromTable ?? ours.Record.Points;
            return ours.Position is int place && place > 0 && place <= rows[0].Teams
                ? rows.Where(r => r.Name != "승리").Prepend(new Standing("승점", points + "점", place, rows[0].Teams)).ToArray()
                : rows;
        }

        /// <summary>Up to three league games that shaped the season, in the order they were played.</summary>
        internal static Turn[] SeasonTurns(MatchResult[] games, int?[] places)
        {
            if (games == null || games.Length < MinPlayed) return Array.Empty<Turn>();
            var picks = new List<Turn>();
            void Take(int i, string note)
            {
                if (i >= 0 && picks.Count < 3 && picks.All(p => p.Round != i + 1)) picks.Add(new Turn(games[i], i + 1, note));
            }
            int Best(char outcome, Func<MatchResult, int> size) => Enumerable.Range(0, games.Length)
                .Where(i => games[i].Outcome == outcome).OrderByDescending(i => size(games[i])).DefaultIfEmpty(-1).First();
            int start = -1, longest = 0;
            for (int i = 0, run = 0; i < games.Length; i++)
            {
                run = games[i].Outcome == 'W' ? run + 1 : 0;
                if (run > longest) { longest = run; start = i - run + 1; }
            }
            if (longest >= 3) Take(start, longest + "경기 연속 승리의 시작");
            if (places?.Length == games.Length && places[^1] is int final && final > 0)
            {
                // Only a climb: a club that had been as high before did not reach the place on that day.
                int first = Array.FindIndex(places, p => p > 0 && p <= final);
                if (first >= 3 && games[first].Outcome != 'L' && places.Take(first).Count(p => p > 0) >= 3)
                    Take(first, final == 1 ? "처음 1위에 오른 경기" : "처음 " + final + "위 안에 든 경기");
            }
            Take(Best('L', m => (m.GoalsAgainst - m.GoalsFor) * 20 + m.GoalsAgainst), "가장 크게 진 경기");
            Take(Best('W', m => (m.GoalsFor - m.GoalsAgainst) * 20 + m.GoalsFor), "가장 크게 이긴 경기");
            return picks.OrderBy(p => p.Round).ToArray();
        }
    }
}
