using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Runtime.CompilerServices;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace SeasonReview
{
    // The same DTO drives the lazy web response and the in-game panel. Never
    // serialize the source row: it contains unrelated profile and scout fields.
    internal sealed class MeritPlayer
    {
        [JsonIgnore] public PlayerSeason Source;
        public string Id, Name, Group, Grade, Club, League;
        public bool Loan;
        public int? Score, Apps, Goals, Assists, Minutes;
        public double? Rating;
        public MeritPart[] Parts = Array.Empty<MeritPart>();
        public MeritMetric[] Metrics = Array.Empty<MeritMetric>();
        public string[] Reasons = Array.Empty<string>();
    }

    internal sealed class MeritPart
    {
        public string Label;
        public double Value, Max;
    }

    internal sealed class MeritMetric
    {
        public string Label, Actual, Benchmark;
        public double Value, Max;
    }

    internal sealed partial class SeasonMerit
    {
        public bool Pending;
        public MeritPlayer[] Players = Array.Empty<MeritPlayer>();
        public MeritXI[] Shapes = Array.Empty<MeritXI>();

        // No subscribe/tick, no access to any game API. Both consumers can
        // request one frozen report concurrently. Late statistics get a fresh
        // computation without keeping an old career or a sequence of JSONs alive.
        private sealed class Cache
        {
            internal SeasonMerit Plain, Detailed;
            internal string Stats;
        }
        private static readonly ConditionalWeakTable<SeasonData, Cache> Reports = new();
        private static readonly CultureInfo Invariant = CultureInfo.InvariantCulture;

        internal static SeasonMerit For(SeasonData data, string statsJson = null)
        {
            if (data == null) return new SeasonMerit { Pending = true };
            string kept = SeasonClose.NumbersOf(data);   // close-v1: one set of numbers for a finished season, whoever asks
            if (kept != null) statsJson = kept;
            var cache = Reports.GetValue(data, _ => new Cache());
            lock (cache)
            {
                if (string.IsNullOrWhiteSpace(statsJson))
                    return cache.Plain ??= Build(data, null);
                if (cache.Detailed == null || cache.Stats != statsJson)
                {
                    cache.Detailed = Build(data, statsJson, kept != null);
                    cache.Stats = statsJson;
                }
                return cache.Detailed;
            }
        }

        internal static string Grade(int score) => score switch
        {
            >= 95 => "S+", >= 90 => "S", >= 85 => "A+", >= 80 => "A",
            >= 75 => "B+", >= 70 => "B", >= 65 => "C+", >= 60 => "C",
            >= 55 => "D+", >= 50 => "D", _ => "F"
        };

        private sealed class Entry
        {
            internal MeritPlayer Card;
            internal HashSet<string> Eligible = new(StringComparer.Ordinal), Natural = new(StringComparer.Ordinal),
                Listed = new(StringComparer.Ordinal);
            internal Dictionary<string, double> Extra;
            internal int Wins;
            internal bool Played => Card.Source.Minutes > 0 && (!Card.Loan || Card.Apps > 0 ||
                Card.Apps == null && (Card.Rating > 0 || Card.Goals > 0 || Card.Assists > 0));
        }

        private static string Text(string value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
        private static string F(double value) => value.ToString("0.##", Invariant);
        private static double Round(double value) => Math.Round(value, 1, MidpointRounding.AwayFromZero);
        private static double Clip(double value) => Math.Clamp(value, 0d, 1d);
        private static int? Count(int? value) => value >= 0 ? value : null;
        private static bool Same(string a, string b) => Text(a) != null && string.Equals(Text(a), Text(b), StringComparison.OrdinalIgnoreCase);

        private static SeasonMerit Build(SeasonData d, string stats, bool finished = false)
        {
            if (d.Unavailable.Contains("players"))
                return new SeasonMerit { Pending = !d.ReadyForFinalReview, Shapes = Compare(d, Array.Empty<Entry>()) };
            var entries = new List<Entry>();
            var ids = new HashSet<uint>();
            var seen = new HashSet<PlayerSeason>();
            for (int i = 0; i < d.Players.Count; ++i)
            {
                var p = d.Players[i];
                if (p == null || Text(p.Name) == null || (!p.LoanedOut && Text(p.YouthTeam) != null) ||
                    !seen.Add(p) || (p.PersonId is uint key && key != 0 && !ids.Add(key))) continue;
                bool away = p.LoanedOut;
                string club = away ? Text(p.LoanClub) ?? Text(p.LoanClubName) : d.Club;
                double? rating = away ? p.LoanRating : p.AverageRating;
                var card = new MeritPlayer
                {
                    Id = p.PersonId > 0 ? p.PersonId.Value.ToString(Invariant) : "row-" + i.ToString(Invariant),
                    Source = p, Name = p.Name.Trim(), Loan = away, Club = club, League = away ?
                        (Text(p.ClubName) == null || Same(p.ClubName, club) ? Text(p.DivisionName) : null) : d.Division,
                    Apps = Count(away ? p.LoanApps : p.Appearances),
                    Goals = Count(away ? p.LoanGoals : p.Goals),
                    Assists = Count(away ? p.LoanAssists : p.Assists),
                    Rating = rating is > 0 and <= 10 ? rating : null,
                    Minutes = away && (p.LoanApps == null || p.LoanApps != p.Appearances) ? null : Count(p.Minutes)
                };
                if (away && card.League == null && club != null && p.PersonId > 0 &&
                    !d.Unavailable.Contains("transfers"))
                {
                    // The transfer may have been followed by a second loan.
                    // Accept only a unique division of this exact current club.
                    var leagues = d.Departures.Where(t => t != null && t.Loan && t.PersonId == p.PersonId &&
                            Same(t.NowClub, club) && Text(t.NowDivision) != null)
                        .Select(t => t.NowDivision.Trim()).Distinct(StringComparer.OrdinalIgnoreCase).Take(2).ToArray();
                    if (leagues.Length == 1) card.League = leagues[0];
                }
                var entry = new Entry { Card = card };
                var placed = Placed(p);
                card.Group = Positions(placed, entry.Eligible);
                Naturals(placed, entry.Natural, entry.Listed);
                entries.Add(entry);
            }
            var names = entries.GroupBy(p => p.Card.Name, StringComparer.OrdinalIgnoreCase)
                .Where(g => g.Count() == 1).ToDictionary(g => g.Key, g => g.First(), StringComparer.OrdinalIgnoreCase);
            ReadStats(d, entries, names, stats, finished);
            if (!d.Unavailable.Contains("awards"))
            {
                foreach (var a in d.Awards.Where(a => a != null && Text(a.Name) != null && Text(a.Recipient) != null &&
                    a.Category is not ("details.awards.manager" or "details.awards.club") &&
                    (!a.Date.HasValue || !d.Date.HasValue || a.Date.Value.Date <= d.Date.Value.Date))
                    .DistinctBy(a => (a.Name.Trim(), a.Recipient.Trim(), a.Date?.Date)))
                    if (names.TryGetValue(a.Recipient.Trim(), out var winner)) winner.Wins++;
            }

            var squad = entries.Where(e => !e.Card.Loan && e.Played).ToArray();
            int matches = d.CompetitiveMatches > 0 ? d.CompetitiveMatches :
                d.Unavailable.Contains("matches") ? 0 : d.Matches.Count(m => m != null && !m.Friendly);
            foreach (var p in entries)
            {
                var team = Team(d, p.Card);
                if (!p.Played) continue;
                var peers = squad.Where(q => q.Card.Group == p.Card.Group && p.Card.Group.Length > 0).ToArray();
                Evaluate(p, peers, matches, team, !d.Unavailable.Contains("awards"));
            }
            return new SeasonMerit
            {
                Pending = !d.ReadyForFinalReview,
                Players = entries.Select(e => e.Card).ToArray(),
                Shapes = Compare(d, squad)
            };
        }

        // Advanced data is optional. Only the already-published squad records
        // from this club on this game day are comparable. League leaderboards
        // contain a truncated top-N and can't establish a population percentile.
        private static void ReadStats(SeasonData d, List<Entry> entries, Dictionary<string, Entry> names, string json, bool finished)
        {
            if (json == null || d.Date == null || Text(d.Club) == null) return;
            try
            {
                using var doc = JsonDocument.Parse(json);
                var root = doc.RootElement;
                if (root.ValueKind != JsonValueKind.Object ||
                    !root.TryGetProperty("date", out var day) || day.ValueKind != JsonValueKind.String ||
                    !finished && day.GetString() != d.Date.Value.ToString("yyyy-MM-dd", Invariant) ||
                    !root.TryGetProperty("club", out var club) || club.ValueKind != JsonValueKind.String ||
                    !Same(d.Club, club.GetString()) || !root.TryGetProperty("players", out var list) ||
                    list.ValueKind != JsonValueKind.Array) return;
                var ids = entries.ToDictionary(e => e.Card.Id);
                var seen = new HashSet<Entry>();
                foreach (var row in list.EnumerateArray())
                {
                    if (row.ValueKind != JsonValueKind.Object ||
                        !row.TryGetProperty("s", out var fields) || fields.ValueKind != JsonValueKind.Object) continue;
                    Entry e;
                    if (row.TryGetProperty("id", out var id) && id.ValueKind != JsonValueKind.Null)
                    {
                        if (!ids.TryGetValue(id.ToString(), out e)) continue;
                    }
                    else if (!row.TryGetProperty("name", out var name) || name.ValueKind != JsonValueKind.String ||
                        !names.TryGetValue(name.GetString().Trim(), out e)) continue;
                    if (e.Card.Loan || !Records.TryGetValue(e.Card.Group, out var allowed)) continue;
                    if (!seen.Add(e)) { e.Extra = null; continue; }
                    e.Extra = new Dictionary<string, double>();
                    foreach (var field in fields.EnumerateObject())
                        if (field.Value.ValueKind == JsonValueKind.Number && allowed.Any(t => t.Key == field.Name) &&
                            field.Value.TryGetDouble(out double x) &&
                            double.IsFinite(x)) e.Extra[field.Name] = x;
                }
            }
            catch (JsonException) { /* optional malformed supplement: use the season snapshot */ }
        }

        // Only the loan club can supply team performance for an outgoing loan.
        // Its position is available when it is in the very same official table.
        private static (double Ratio, string Reason)? Team(SeasonData d, MeritPlayer card)
        {
            int? rank = null;
            int size = d.LeagueSize ?? d.Standings.Count;
            if (!d.LeagueFromFixtures && !d.Unavailable.Contains("league"))
            {
                if (!card.Loan) rank = d.LeaguePosition;
                else if (!Same(card.Club, d.Club) && !Same(card.Club, d.ClubLongName) &&
                    (card.League == null || Same(card.League, d.Division)))
                {
                    var rows = d.Standings.Where(t => Same(t.Team, card.Club)).Take(2).ToArray();
                    if (rows.Length == 1)
                    {
                        card.League ??= d.Division;
                        rank = rows[0].Position;
                    }
                }
            }
            double? league = size > 1 && rank > 0 && rank <= size ? (size - rank.Value) / (double)(size - 1) : null;
            int played = 0, wins = 0, draws = 0;
            if (!card.Loan && !d.Unavailable.Contains("matches"))
                foreach (var game in d.Matches)
                {
                    if (game == null || game.Friendly || game.League || game.PlayOff) continue;
                    played++;
                    if (game.PenaltyWin || game.Outcome == 'W') wins++;
                    else if (game.Outcome == 'D' && !game.PenaltyLoss) draws++;
                }
            if (!league.HasValue && played == 0) return null;
            string why = league.HasValue ? $"{size}팀 중 {rank}위" : "";
            double? cup = played > 0 ? (3d * wins + draws) / (3d * played) : null;
            if (cup.HasValue) why += (why.Length > 0 ? ", " : "") + $"컵 {played}경기 {wins}승 {draws}무";
            return (league.HasValue && cup.HasValue ? .7 * league.Value + .3 * cup.Value :
                league ?? cup.Value, why);
        }

        // merit-w-v1 (PC 36bfab88: a 23-goal striker scored 68 C+): each group's main job weighs more inside 개인 기록.
        private static readonly Dictionary<string, (string Key, string Label, double W)[]> Records = new()
        {
            ["GK"] = new[] { ("svp","선방률",2d), ("sv","선방",1d), ("cs","무실점",1.5), ("xgp","실점 방지",2d), ("psv","페널티 선방",.5), ("pcp","패스 성공률",.5) },
            ["수비"] = new[] { ("tkc","태클 성공",1.25), ("int","가로채기",1.25), ("hdc","헤더 성공",1.25), ("pwon","소유권 회복",1.25), ("cs","무실점",1.5), ("prog","전진 패스",.75) },
            ["미드"] = new[] { ("kp","키패스",2d), ("xa","기대 도움",1.5), ("prog","전진 패스",1.5), ("tkc","태클 성공",1d), ("assists","도움",1.5), ("goals","득점",1d) },
            ["공격"] = new[] { ("goals","득점",3d), ("assists","도움",1.5), ("xg","기대 득점",1d), ("sot","유효 슛",1d), ("kp","키패스",.75), ("drb","드리블 성공",.75) }
        };

        private static double? Measure(Entry e, string key)
        {
            if (key == "goals") return e.Card.Goals;
            if (key == "assists") return e.Card.Assists;
            if (e.Card.Loan) return null;
            if ((e.Extra == null || !e.Extra.TryGetValue(key, out double v)) &&
                (e.Card.Source.WorldStats == null || !e.Card.Source.WorldStats.TryGetValue(key, out v))) return null;
            if (!double.IsFinite(v) || (v < 0 && key != "xgp") || (key is "svp" or "pcp" && v > 100)) return null;
            return v;
        }

        private static void Evaluate(Entry entry, Entry[] peers, int matches,
            (double Ratio, string Reason)? team, bool awardsAvailable)
        {
            var card = entry.Card;
            var parts = new List<(string Label, double Weight, double Ratio, string Evidence)>();
            if (card.Rating is double r)
            {
                parts.Add(("평점", 25, Clip((r - 5d) / 2.5), "평균 " + r.ToString("0.00", Invariant)));
                int count = peers.Count(e => e.Card.Rating.HasValue);
                if (count >= 2)
                {
                    int above = peers.Count(e => e.Card.Rating > r);
                    int n = count + (card.Loan ? 1 : 0);
                    parts.Add(("포지션 순위", 15, 1d - (double)above / (n - 1),
                        $"우리 팀 {card.Group} 기준 {n}명 중 {above + 1}위"));
                }
            }

            var rows = new List<(MeritMetric Metric, double Ratio, double W)>();
            if (Records.TryGetValue(card.Group, out var keys))
            {
                foreach (var (key, label, w) in keys)
                {
                    if (Measure(entry, key) is not double actual) continue;
                    var sample = peers.Select(p => Measure(p, key)).OfType<double>().OrderBy(v => v).ToArray();
                    if (sample.Length < 2) continue;
                    double target = sample[(int)Math.Ceiling(.9 * sample.Length) - 1];
                    if (target <= 0) continue;
                    string unit = key is "svp" or "pcp" ? "%" : "";
                    rows.Add((new MeritMetric
                    {
                        Label = label, Actual = F(actual) + unit,
                        Benchmark = "우리 팀 " + card.Group + " 상위 10% " + F(target) + unit
                    }, Clip(actual / target), w));
                }
            }
            if (rows.Count > 0)
            {
                var leader = rows.OrderByDescending(m => m.Ratio).First().Metric;
                parts.Add(("개인 기록", 30, rows.Sum(m => m.Ratio * m.W) / rows.Sum(m => m.W), leader.Label + " " + leader.Actual +
                    " · " + leader.Benchmark));
            }
            // Club minutes before a mid-season transfer and the borrowing
            // club's fixture denominator cannot be reconstructed from this read.
            if (!card.Loan && !card.Source.JoinedMidSeason && matches > 0)
            {
                double share = card.Minutes.Value / (90d * matches);
                parts.Add(("출전 시간", 15, Clip(share / .7), $"{card.Minutes}분 · 공식 {matches}경기 기준 {F(share * 100)}%"));
            }
            if (parts.Count == 0) return;
            if (team.HasValue) parts.Add(("팀 성적", 15, team.Value.Ratio, team.Value.Reason));

            // Missing components are excluded BEFORE normalization. Round the
            // cumulative limits to keep displayed maxima at exactly 100.0.
            var bars = new List<MeritPart>();
            double total = parts.Sum(p => p.Weight), limit = 0, prevMax = 0;
            foreach (var part in parts)
            {
                limit += part.Weight;
                double max = Round(100d * limit / total);
                var bar = new MeritPart { Label = part.Label, Max = Round(max - prevMax) };
                bar.Value = Round(bar.Max * part.Ratio);
                if (part.Label == "개인 기록")
                {
                    double last = 0, wsum = rows.Sum(t => t.W), wrun = 0;
                    for (int i = 0; i < rows.Count; i++)
                    {
                        var (metric, ratio, w) = rows[i];
                        wrun += w;
                        double next = Round(bar.Max * wrun / wsum);
                        metric.Max = Round(next - last);
                        metric.Value = Round(metric.Max * ratio);
                        last = next;
                    }
                    bar.Value = Round(rows.Sum(t => t.Metric.Value));
                }
                bars.Add(bar);
                prevMax = max;
            }
            if (awardsAvailable) bars.Add(new MeritPart { Label = "개인 수상", Value = Math.Min(5, entry.Wins), Max = 5 });
            // goal-bonus-v1 (jacob 12-22 "ㅇㅇ": 23-goal striker stuck at 69 C+): forwards earn up to
            // +15 on top for goals per official match of the club (0.15 → 0, 0.5+ → full).
            double bonus = 0;
            if (card.Group == "공격" && !card.Loan && matches >= 5 && card.Goals is int goals && goals > 0)
            {
                bonus = Round(15 * Clip((goals / (double)matches - .15) / .35));
                if (bonus > 0) bars.Add(new MeritPart { Label = "득점 보너스", Value = bonus, Max = 15 });
            }
            card.Parts = bars.ToArray();
            card.Metrics = rows.Select(t => t.Metric).ToArray();
            card.Score = Math.Min(100, (int)Math.Round(Round(bars.Sum(b => b.Value)), MidpointRounding.AwayFromZero));
            card.Grade = Grade(card.Score.Value);

            var order = Enumerable.Range(0, parts.Count).OrderByDescending(i => parts[i].Ratio).ToArray();
            string Explain(int i) => $"{parts[i].Evidence} · {parts[i].Label} {F(bars[i].Value)}/{F(bars[i].Max)}점";
            var why = new List<string> { "가장 높은 항목  " + Explain(order[0]) };
            if (parts.Count > 1)
                why.Add((parts[order[0]].Ratio > parts[order[^1]].Ratio ? "보완할 항목  " : "같은 달성률  ") + Explain(order[^1]));
            if (bonus > 0) why.Add($"공식 {matches}경기 {card.Goals}골로 득점 보너스 {F(bonus)}점이 추가됐어요.");
            if (entry.Wins > 0) why.Add($"개인 수상 {entry.Wins}회로 {Math.Min(5, entry.Wins)}점이 추가됐어요.");
            else if (parts.Count < 5) why.Add($"확인된 {parts.Count}개 항목에 100점을 나눠 배정했어요.");
            card.Reasons = why.ToArray();
        }
    }
}
