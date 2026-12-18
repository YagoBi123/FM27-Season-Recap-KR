using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    internal sealed partial class ReportBuilder
    {
        // rt-one-v1 (C#, jacob 12-18 picked ①②④): page 3 was 'FM 평점 XI vs 야고비 선정 XI' (C# never had a 야고비 pitch,
        // so users only saw the waiting card) → 시즌 기록 왕 from FM's own season numbers, same groups as the web page.
        // Goals/assists from the squad; the rest from the last season-stats read of this club (≤10 game days old), else left out.
        internal const string LeadersKey = "lineup.leaders";
        private static readonly (string Ko, string En, string Key, string UnitKo, string UnitEn)[] LeaderGroups =
        {
            ("득점왕", "Top scorer", "goals", "골", ""), ("도움왕", "Most assists", "assists", "도움", ""),
            ("키패스", "Key passes", "kp", "회", ""), ("태클 성공", "Tackles won", "tkc", "회", ""),
            ("가로채기", "Interceptions", "int", "회", ""), ("선방", "Saves", "sv", "회", ""),
        };

        private void AddLeaders(ReportSection section)
        {
            bool ko = _s.Code == "ko";
            var squad = _d.Squad.Where(p => !string.IsNullOrWhiteSpace(p.Name)).ToList();
            if (squad.Count == 0) return;
            var stats = new Dictionary<PlayerSeason, Dictionary<string, double>>();
            try
            {
                string json = LiveHub.StatsFor(_d.Date);
                if (json != null)
                {
                    using var doc = JsonDocument.Parse(json);
                    var root = doc.RootElement;
                    string club = root.TryGetProperty("club", out var c) && c.ValueKind == JsonValueKind.String ? c.GetString() : null;
                    if (club != null && string.Equals(club, _d.Club, StringComparison.Ordinal) &&
                        root.TryGetProperty("players", out var list) && list.ValueKind == JsonValueKind.Array)
                        foreach (var sp in list.EnumerateArray())
                        {
                            string name = sp.TryGetProperty("name", out var n) && n.ValueKind == JsonValueKind.String ? n.GetString() : null;
                            long? id = sp.TryGetProperty("id", out var i) && i.ValueKind == JsonValueKind.Number && i.TryGetInt64(out long l) ? l : null;
                            var hits = squad.Where(p => id.HasValue ? p.PersonId.HasValue && p.PersonId.Value == id.Value : p.Name == name).Take(2).ToArray();
                            if (hits.Length != 1 || stats.ContainsKey(hits[0]) || !sp.TryGetProperty("s", out var s) || s.ValueKind != JsonValueKind.Object) continue;
                            var values = new Dictionary<string, double>(StringComparer.Ordinal);
                            foreach (var prop in s.EnumerateObject())
                                if (prop.Value.ValueKind == JsonValueKind.Number && prop.Value.TryGetDouble(out double v) && double.IsFinite(v)) values[prop.Name] = v;
                            stats[hits[0]] = values;
                        }
                }
            }
            catch (Exception) { stats.Clear(); /* optional: goals/assists still work */ }
            // Fable S-1: the first days of a new season can still hold last season's read (≤10 days, refreshed every 7).
            // A value no one reaches in the minutes this squad row has played means the read is not this season's → drop it all.
            if (stats.Count(kv => kv.Value.Any(v => v.Key is "kp" or "tkc" or "int" or "sv" && v.Value > kv.Key.Minutes / 9.0 + 2)) >= 2) stats.Clear();

            var table = new Table
            {
                Headers = ko ? new[] { "기록", "순위", "선수", "수치" } : new[] { "Record", "Rank", "Player", "Value" },
                Numeric = new[] { false, true, false, true },
            };
            int groups = 0;
            foreach (var g in LeaderGroups)
            {
                var top = squad.Select(p => (P: p, V: (int)Math.Round(g.Key == "goals" ? p.Goals : g.Key == "assists" ? p.Assists :
                        stats.TryGetValue(p, out var d) && d.TryGetValue(g.Key, out double v) ? v : 0)))
                    .Where(x => x.V > 0).OrderByDescending(x => x.V).ThenByDescending(x => x.P.Minutes).ThenBy(x => x.P.Name, StringComparer.Ordinal)
                    .Take(5).ToList();
                if (top.Count == 0) continue;
                groups++;
                foreach (var x in top)
                {
                    int rank = 1 + top.Count(y => y.V > x.V);   // a tie shares the rank
                    table.Rows.Add(new[] { ko ? g.Ko : g.En, rank.ToString(CultureInfo.InvariantCulture), x.P.Name,
                        x.V.ToString(CultureInfo.InvariantCulture) + (ko ? g.UnitKo : g.UnitEn) });
                    table.IllustrateLastRow(2, _d.Artwork?.Face(x.P.PersonId));
                }
            }
            if (groups < 3) return;   // same rule as the web page: fewer than 3 groups → no page
            section.Add(new Subheading { Text = ko ? "시즌 기록 왕" : "Season leaders", Key = LeadersKey });
            section.Add(table);
        }
    }
}
