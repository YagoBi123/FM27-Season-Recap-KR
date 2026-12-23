using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    // recap-lab-v1: "데이터 랩" — the season's numbers cut a few ways the other pages don't:
    // results by the opponent's table place, close games, a scoreline map, who shares the goals
    // and the minutes, and the home crowd. The position comparison uses a saved league read.
    // Each part shows only once there is enough to say something (no empty boxes).
    internal sealed partial class ReportBuilder
    {
        private ReportSection LabSection()
        {
            var section = Section("lab");
            Safe(() => AddLabLeague(section));
            var games = _d.Matches.Where(m => !m.Friendly).ToList();
            if (_d.Unavailable.Contains("matches") || games.Count < 5)
                return section.Blocks.Count >= 2 ? section : null;
            Safe(() => AddLabOpponents(section));
            Safe(() => AddLabMargins(section, games));
            Safe(() => AddLabScoreMap(section, games));
            Safe(() => AddLabGoalShare(section));
            Safe(() => AddLabMinutes(section, games));
            Safe(() => AddLabCrowd(section, games));
            return section.Blocks.Count >= 2 ? section : null;
        }

        private static string Big(int value) => value.ToString("N0", System.Globalization.CultureInfo.InvariantCulture);

        // dlg-v1. The recap's PlayerSeason has no detailed per-90 stats, so the numerator and
        // baseline both come from the same read. Join only the pinned own rows to today's squad.
        private void AddLabLeague(ReportSection section)
        {
            string name = _d.SaveName ?? _d.Career;
            if (string.IsNullOrWhiteSpace(name)) return;
            LeagueSnapshot.Want(name + "|" + (_d.CareerStart ?? ""));
            string json = LeagueSnapshot.Read(name + "|" + (_d.CareerStart ?? ""), _d.Date, _d.Division, _d.Season);
            if (json == "{}") return;
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;
            Safe(() => AddLabLeagueTop(section, root));
            var ids = root.GetProperty("ids");
            var squad = _d.Squad.Where(p => p.Minutes >= 450 && !string.IsNullOrWhiteSpace(p.Name)).ToArray();
            var labels = new[] { "xG", "슈팅", "기대 도움", "키패스", "기회 창출", "드리블", "전진 패스", "태클 성공", "인터셉트", "패스 성공률", "공중볼 승리" };
            var leaders = new List<(PlayerSeason Player, int Percentile, string[] Row)>();
            int index = 0;
            foreach (var point in root.GetProperty("p").EnumerateArray().Take(root.GetProperty("ours").GetInt32()))
            {
                var id = ids[index++];
                if (point[1].GetInt32() < 450) continue;
                string group = point[0].GetString(), shortName = point[2].GetString();
                if (!root.GetProperty("q").TryGetProperty(group, out var dist)) continue;
                var matches = squad.Where(p => id.ValueKind == JsonValueKind.Number
                    ? p.PersonId.HasValue && (long)p.PersonId.Value == id.GetInt64()
                    : LeagueSnapshot.ShortName(p.Name) == shortName).Take(2).ToArray();
                if (matches.Length != 1 || leaders.Any(r => r.Player == matches[0])) continue;
                var player = matches[0];
                int best = 79;
                string[] row = null;
                for (int i = 0; i < LeagueSnapshot.Keys.Length; i++)
                {
                    string key = LeagueSnapshot.Keys[i];
                    if (point[i + 3].ValueKind != JsonValueKind.Number || !dist.TryGetProperty(key, out var distribution)) continue;
                    double value = point[i + 3].GetDouble();
                    int pct = LeagueSnapshot.Percentile(distribution.EnumerateArray().Select(v => v.GetDouble()).ToArray(), value);
                    if (pct <= best) continue;
                    int count = root.GetProperty("n").GetProperty(group).GetInt32();
                    if (root.TryGetProperty("counts", out var counts) && counts.TryGetProperty(group, out var samples) &&
                        samples.TryGetProperty(key, out var sample)) count = sample.GetInt32();
                    best = pct;
                    string rate = value.ToString("0.##", System.Globalization.CultureInfo.InvariantCulture) + (key == "pcp" ? "%" : "");
                    row = new[] { player.Name, labels[i], rate, $"{pct} ({group} {N(count)}명)" };
                }
                if (row != null) leaders.Add((player, best, row));
            }
            if (leaders.Count == 0) return;
            var table = new Table { Headers = new[] { "선수", "기록", "90분당", "리그 백분위" }, Numeric = new[] { false, false, true, true } };
            foreach (var leader in leaders.OrderByDescending(r => r.Percentile).ThenByDescending(r => r.Player.Minutes)
                .ThenBy(r => r.Player.Name, StringComparer.Ordinal).Take(6))
                table.Rows.Add(leader.Row);
            var bestRow = table.Rows[0];
            section.Add(new Subheading { Text = "리그에서 통한 우리 선수", Key = "lab.league.title",
                Conclusion = RecapName(bestRow[0]) ? $"{bestRow[0]}의 {bestRow[1]} 기록은 같은 포지션에서 백분위 {leaders.Max(r => r.Percentile)}에 올랐다." : null });
            section.Add(new Note { Text = root.GetProperty("date").GetString() + " 기준 · 같은 포지션 450분 이상 · 선수별 최고 기록만 표시 · 패스 성공률은 %" });
            section.Add(table);
        }

        // dlg-cards-v1. Reuse the validated snapshot. The league leaders do not depend
        // on a successful join to our current squad or a 450-minute percentile sample.
        private static void AddLabLeagueTop(ReportSection section, JsonElement root)
        {
            if (!root.TryGetProperty("cards", out var cards) || cards.ValueKind != JsonValueKind.Object) return;
            var lists = new List<(string Title, List<(string Text, bool Mine)> Rows)>();

            static bool Mine(JsonElement row, int index) => row.GetArrayLength() > index &&
                row[index].ValueKind == JsonValueKind.Number && row[index].TryGetInt32(out int flag) && flag == 1;
            static string Club(string name, int limit)
            {
                name = name?.Trim();
                if (string.IsNullOrEmpty(name) || name.Length <= limit) return name;
                var text = new System.Globalization.StringInfo(name);
                return text.LengthInTextElements <= limit ? name : text.SubstringByTextElements(0, limit - 1).TrimEnd() + "…";
            }

            void Players(string key, string title)
            {
                if (!cards.TryGetProperty(key, out var card) || card.ValueKind != JsonValueKind.Object ||
                    !card.TryGetProperty("top", out var top) || top.ValueKind != JsonValueKind.Array) return;
                var rows = new List<(string Text, bool Mine)>();
                foreach (var row in top.EnumerateArray())
                {
                    if (row.ValueKind != JsonValueKind.Array || row.GetArrayLength() < 4 ||
                        row[0].ValueKind != JsonValueKind.String || string.IsNullOrWhiteSpace(row[0].GetString()) ||
                        row[3].ValueKind != JsonValueKind.Number || !row[3].TryGetDouble(out double value) ||
                        !double.IsFinite(value) || value < 0 || (key == "rate" && (value == 0 || value > 10))) continue;
                    string score = value.ToString(key == "rate" ? "0.00" : "0", System.Globalization.CultureInfo.InvariantCulture);
                    string club = row[1].ValueKind == JsonValueKind.String ? Club(row[1].GetString(), 12) : null;
                    string player = row[0].GetString() + (string.IsNullOrEmpty(club) ? "" : " (" + club + ")");
                    rows.Add(($"{score} · {player}", Mine(row, 4)));
                    if (rows.Count == 5) break;
                }
                if (rows.Count > 0) lists.Add((title, rows));
            }
            Players("rate", "평점 TOP 5");
            bool hasRatings = lists.Count > 0;
            Players("ga", "공격 포인트 TOP 5");
            if (lists.Count == 0) return;

            if (root.TryGetProperty("teams", out var teams) && teams.ValueKind == JsonValueKind.Array)
            {
                var runs = new List<(string Team, int Unbeaten, bool Mine)>();
                foreach (var row in teams.EnumerateArray())
                {
                    if (row.ValueKind != JsonValueKind.Array || row.GetArrayLength() < 5 ||
                        row[0].ValueKind != JsonValueKind.String || string.IsNullOrWhiteSpace(row[0].GetString()) ||
                        row[4].ValueKind != JsonValueKind.Number || !row[4].TryGetInt32(out int run) || run <= 0) continue;
                    runs.Add((row[0].GetString(), run, Mine(row, 2)));
                }
                if (runs.Count > 0)
                    lists.Add(("팀 최장 무패 TOP 3", runs.OrderByDescending(r => r.Unbeaten)
                        .ThenBy(r => r.Team, StringComparer.Ordinal).Take(3)
                        .Select(r => ($"{N(r.Unbeaten)}경기 · {Club(r.Team, 22)}", r.Mine)).ToList()));
            }

            var table = new Table { Headers = lists.Select(l => l.Title).ToArray(), Numeric = new bool[lists.Count] };
            int count = lists.Max(l => l.Rows.Count);
            for (int i = 0; i < count; i++)
            {
                var cells = new string[lists.Count];
                for (int j = 0; j < lists.Count; j++)
                {
                    var rows = lists[j].Rows;
                    cells[j] = i < rows.Count ? rows[i].Text : "";
                    if (i < rows.Count && rows[i].Mine) table.CellTones[(i, j)] = "good";
                }
                table.Rows.Add(cells);
            }
            int featured = lists.Count(l => l.Rows.Any(r => r.Mine));
            section.Add(new Subheading { Text = "리그 전체 TOP", Key = "lab.league.top.title",
                Conclusion = featured > 0 && lists.Count >= 2 ? $"리그 상위 기록 {lists.Count}개 부문 중 {featured}개에 우리 팀이 이름을 올렸다." : null });
            if (root.TryGetProperty("date", out var day) && day.ValueKind == JsonValueKind.String)
                section.Add(new Note { Text = day.GetString() + " 집계" + (hasRatings ? " · 평점은 5경기 이상 출전한 선수만 표시" : "") });
            section.Add(table);
        }

        private int? TablePlace(string team)
        {
            if (string.IsNullOrEmpty(team)) return null;
            var row = _d.Standings.FirstOrDefault(r => string.Equals(r.Team, team, StringComparison.OrdinalIgnoreCase));
            return row.Team != null ? row.Position : null;
        }

        // League results against the top, middle and bottom third of today's table.
        private void AddLabOpponents(ReportSection section)
        {
            int size = _d.Standings.Count;
            if (size < 6) return;
            var league = LeagueMatches().Where(m => TablePlace(m.Opponent) != null).ToList();
            if (league.Count < 6) return;
            int third = (int)Math.Ceiling(size / 3.0);
            var bands = new (string Key, Func<int, bool> In)[]
            {
                ("lab.opp.top", p => p <= third),
                ("lab.opp.mid", p => p > third && p <= size - third),
                ("lab.opp.bottom", p => p > size - third),
            };
            var table = NewTable(new[] { "lab.opp.band", "lab.h.played", "lab.h.wdl", "lab.h.goals", "lab.h.ppg" }, false, true, false, true, true);
            var ppgs = new List<(string Key, double Ppg, int Played)>();
            foreach (var band in bands)
            {
                var group = league.Where(m => band.In(TablePlace(m.Opponent).Value)).ToList();
                if (group.Count == 0) { table.Rows.Add(new[] { _s.Get(band.Key), "0", "-", "-", "-" }); table.Effects.Add(0); continue; }
                double ppg = group.Sum(Points) / (double)group.Count;
                ppgs.Add((band.Key, ppg, group.Count));
                table.Rows.Add(new[]
                {
                    _s.Get(band.Key), N(group.Count),
                    $"{group.Count(m => m.Outcome == 'W')}-{group.Count(m => m.Outcome == 'D')}-{group.Count(m => m.Outcome == 'L')}",
                    $"{group.Sum(m => m.GoalsFor)}-{group.Sum(m => m.GoalsAgainst)}",
                    Decimal1(ppg),
                });
                table.Effects.Add(Math.Max(0.1, ppg));
            }
            var heading = new Subheading { Text = _s.Get("lab.opp.title"), Key = "lab.opp.title" };
            section.Add(heading);
            section.Add(new Note { Text = _s.Format("lab.opp.note", ("size", N(size)), ("third", N(third))) });
            section.Add(table);
            var seen = ppgs.Where(x => x.Played >= 4).OrderByDescending(x => x.Ppg).ToList();
            if (seen.Count >= 2 && seen[0].Ppg - seen[^1].Ppg >= 0.3)
            {
                bool bestAlone = seen[0].Ppg - seen[1].Ppg >= 0.1, worstAlone = seen[^2].Ppg - seen[^1].Ppg >= 0.1;
                string read = bestAlone && worstAlone ? _s.Format("lab.opp.read", ("best", _s.Get(seen[0].Key)), ("worst", _s.Get(seen[^1].Key)))
                    : bestAlone ? _s.Format("lab.opp.read.best", ("best", _s.Get(seen[0].Key)))
                    : worstAlone ? _s.Format("lab.opp.read.worst", ("worst", _s.Get(seen[^1].Key))) : null;
                if (_s.Code == "ko")
                    heading.Conclusion = $"{_s.Get(seen[0].Key)}을 상대로 {_s.Get(seen[^1].Key)}보다 경기당 승점을 {Decimal1(seen[0].Ppg - seen[^1].Ppg)}점 더 따냈다.";
                else if (read != null) section.Add(new Bullets { Items = { read } });
            }
        }

        // One-goal games, draws and big margins.
        private void AddLabMargins(ReportSection section, List<MatchResult> games)
        {
            if (games.Count < 6) return;
            var rows = new (string Key, Func<MatchResult, bool> In)[]
            {
                ("lab.margin.one", m => Math.Abs(m.GoalsFor - m.GoalsAgainst) == 1),
                ("lab.margin.two", m => Math.Abs(m.GoalsFor - m.GoalsAgainst) == 2),
                ("lab.margin.big", m => Math.Abs(m.GoalsFor - m.GoalsAgainst) >= 3),
                ("lab.margin.draw", m => m.GoalsFor == m.GoalsAgainst),
            };
            var table = NewTable(new[] { "lab.margin.kind", "lab.h.played", "lab.h.won", "lab.h.lost" }, false, true, true, true);
            foreach (var row in rows)
            {
                var group = games.Where(row.In).ToList();
                if (group.Count == 0) continue;
                bool draw = row.Key == "lab.margin.draw";
                table.Rows.Add(new[] { _s.Get(row.Key), N(group.Count), draw ? "-" : N(group.Count(m => m.Outcome == 'W')), draw ? "-" : N(group.Count(m => m.Outcome == 'L')) });
            }
            if (table.Rows.Count < 2) return;
            var heading = new Subheading { Text = _s.Get("lab.margin.title"), Key = "lab.margin.title" };
            section.Add(heading);
            section.Add(table);
            var close = games.Where(m => Math.Abs(m.GoalsFor - m.GoalsAgainst) == 1).ToList();
            if (close.Count >= 4)
            {
                int won = close.Count(m => m.Outcome == 'W');
                string key = won * 3 >= close.Count * 2 ? "lab.margin.read.good" : won * 3 <= close.Count ? "lab.margin.read.bad" : "lab.margin.read.even";
                if (_s.Code == "ko") heading.Conclusion = $"한 골 차로 끝난 {close.Count}경기 중 {won}경기를 이겼다.";
                else section.Add(new Bullets { Items = { _s.Format(key, ("won", N(won)), ("count", N(close.Count))) } });
            }
        }

        // How often each scoreline came up: goals for down, goals against across, 4+ folded.
        private void AddLabScoreMap(ReportSection section, List<MatchResult> games)
        {
            if (games.Count < 8) return;
            const int cap = 4;
            var counts = new int[cap + 1, cap + 1];
            foreach (var m in games) counts[Math.Min(cap, m.GoalsFor), Math.Min(cap, m.GoalsAgainst)]++;
            string Label(int g) => g == cap ? N(cap) + "+" : N(g);
            var headers = new[] { _s.Get("lab.score.corner") }.Concat(Enumerable.Range(0, cap + 1).Select(g => _s.Format("lab.score.against", ("goals", Label(g))))).ToArray();
            var table = new Table { Headers = headers, Numeric = new[] { false }.Concat(Enumerable.Repeat(true, cap + 1)).ToArray() };
            int lastRow = 0;
            for (int f = 0; f <= cap; f++)
                for (int a = 0; a <= cap; a++)
                    if (counts[f, a] > 0) lastRow = Math.Max(lastRow, f);
            for (int f = 0; f <= lastRow; f++)
            {
                var row = new string[cap + 2];
                row[0] = _s.Format("lab.score.for", ("goals", Label(f)));
                for (int a = 0; a <= cap; a++)
                {
                    row[a + 1] = counts[f, a] > 0 ? N(counts[f, a]) : "·";
                    if (counts[f, a] > 0) table.CellTones[(table.Rows.Count, a + 1)] = f > a ? "good" : f < a ? "bad" : "even";
                }
                table.Rows.Add(row);
            }
            var heading = new Subheading { Text = _s.Get("lab.score.title"), Key = "lab.score.title" };
            section.Add(heading);
            section.Add(new Note { Text = _s.Get("lab.score.how") });
            section.Add(table);
            var common = games.GroupBy(m => (m.GoalsFor, m.GoalsAgainst)).OrderByDescending(g => g.Count()).First();
            if (common.Count() >= 3)
            {
                if (_s.Code == "ko") heading.Conclusion = $"공식전 {games.Count}경기 중 {common.Count()}경기가 {common.Key.GoalsFor}대{common.Key.GoalsAgainst}로 끝났다.";
                else section.Add(new Bullets { Items = { _s.Format("lab.score.read", ("score", common.Key.GoalsFor + "-" + common.Key.GoalsAgainst), ("count", N(common.Count()))) } });
            }
        }

        // Who shares the goals: by line (the players page already lists the top scorers by name).
        private void AddLabGoalShare(ReportSection section)
        {
            var squad = _d.Squad.Where(p => !p.LoanedOut && p.Appearances > 0).ToList();
            int goals = squad.Sum(p => p.Goals);
            if (goals < 6) return;
            var scorers = squad.Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).ThenByDescending(p => p.Assists).ToList();
            var lines = new (string Key, Func<PlayerSeason, bool> In)[]
            {
                ("lab.line.def", p => p.PositionLine is 0 or 1),
                ("lab.line.mid", p => p.PositionLine is 2 or 3),
                ("lab.line.att", p => p.PositionLine is 4 or 5),
                ("lab.line.none", p => p.PositionLine < 0),
            };
            var table = NewTable(new[] { "lab.h.line", "lab.h.goals1", "lab.h.assists", "lab.h.share" }, false, true, true, true);
            foreach (var line in lines)
            {
                var group = squad.Where(line.In).ToList();
                int g = group.Sum(p => p.Goals), a = group.Sum(p => p.Assists);
                if (g == 0 && a == 0) continue;
                double share = g * 100.0 / goals;
                table.Rows.Add(new[] { _s.Get(line.Key), N(g), N(a), N((int)Math.Round(share)) + "%" });
                table.Effects.Add(Math.Max(0.1, share));
            }
            int topShare = (int)Math.Round(scorers[0].Goals * 100.0 / goals);
            section.Add(new Subheading { Text = _s.Get("lab.share.title"), Key = "lab.share.title",
                Conclusion = _s.Code == "ko" && topShare >= 25 && RecapName(scorers[0].Name) && !squad.Any(p => p.JoinedMidSeason && p.Goals > 0)
                    ? $"선수단 득점의 {topShare}%가 {scorers[0].Name} 한 명에게서 나왔다." : null });
            if (table.Rows.Count >= 2) section.Add(table);
            var facts = new Facts();
            facts.Items.Add((_s.Get("lab.share.scorers"), _s.Format("lab.people", ("count", N(scorers.Count)))));
            facts.Items.Add((_s.Get("lab.share.top"), _s.Format("lab.share.topvalue", ("player", scorers[0].Name), ("pct", N((int)Math.Round(scorers[0].Goals * 100.0 / goals))))));
            if (scorers.Count >= 3)
                facts.Items.Add((_s.Get("lab.share.topthree"), N((int)Math.Round(scorers.Take(3).Sum(p => p.Goals) * 100.0 / goals)) + "%"));
            section.Add(facts);
        }

        // Minutes: how wide the rotation was (the players page has the per-player lists).
        private void AddLabMinutes(ReportSection section, List<MatchResult> games)
        {
            var squad = _d.Squad.Where(p => !p.LoanedOut && !p.JoinedMidSeason && p.Minutes > 0).ToList();
            if (squad.Count < 11 || games.Count < 6) return;
            double possible = games.Count * 90.0;
            var facts = new Facts();
            facts.Items.Add((_s.Get("lab.min.used"), _s.Format("lab.people", ("count", N(squad.Count)))));
            int regulars = squad.Count(p => p.Minutes >= possible * 0.5);
            facts.Items.Add((_s.Get("lab.min.regulars"), _s.Format("lab.people", ("count", N(regulars)))));
            double total = squad.Sum(p => (double)p.Minutes);
            int eleven = (int)Math.Round(squad.OrderByDescending(p => p.Minutes).Take(11).Sum(p => (double)p.Minutes) * 100 / Math.Max(1, total));
            facts.Items.Add((_s.Get("lab.min.eleven"), N(eleven) + "%"));
            var iron = squad.OrderByDescending(p => p.Minutes).Take(3).ToList();
            facts.Items.Add((_s.Get("lab.min.iron"), string.Join(" · ", iron.Select(p =>
                _s.Format("lab.min.ironvalue", ("player", p.Name), ("pct", N((int)Math.Round(Math.Min(100, p.Minutes * 100.0 / possible)))))))));
            section.Add(new Subheading { Text = _s.Get("lab.min.title"), Key = "lab.min.title",
                Conclusion = _s.Code == "ko" && squad.Count > 11 ? $"출전 선수 {squad.Count}명 중 상위 11명이 전체 출전 시간의 {eleven}%를 차지했다." : null });
            section.Add(facts);
        }

        // The home crowd: average, biggest, smallest and the direction over the season.
        private void AddLabCrowd(ReportSection section, List<MatchResult> games)
        {
            var home = games.Where(m => m.Home && m.Attendance is int n && n > 0 && m.Date != null).OrderBy(m => m.Date).ToList();
            if (home.Count < 3) return;
            var facts = new Facts();
            facts.Items.Add((_s.Get("lab.crowd.avg"), _s.Format("lab.people", ("count", Big((int)Math.Round(home.Average(m => (double)m.Attendance.Value)))))));
            string conclusion = null;
            var most = home.OrderByDescending(m => m.Attendance).First();
            facts.Items.Add((_s.Get("lab.crowd.max"), _s.Format("lab.crowd.game", ("count", Big(most.Attendance.Value)), ("team", most.Opponent ?? "?"))));
            var least = home.OrderBy(m => m.Attendance).First();
            facts.Items.Add((_s.Get("lab.crowd.min"), _s.Format("lab.crowd.game", ("count", Big(least.Attendance.Value)), ("team", least.Opponent ?? "?"))));
            if (home.Count >= 6)
            {
                int half = home.Count / 2;
                double first = home.Take(half).Average(m => (double)m.Attendance.Value);
                double last = home.Skip(home.Count - half).Average(m => (double)m.Attendance.Value);
                double change = (last - first) * 100 / Math.Max(1, first);
                string key = change >= 5 ? "lab.crowd.up" : change <= -5 ? "lab.crowd.down" : "lab.crowd.flat";
                if (_s.Code == "ko" && Math.Abs(change) >= 5)
                    conclusion = $"최근 홈 {half}경기 평균 관중이 첫 {half}경기보다 {Math.Round(Math.Abs(change))}% {(change > 0 ? "늘었다" : "줄었다")}.";
                facts.Items.Add((_s.Get("lab.crowd.trend"), _s.Format(key, ("pct", N((int)Math.Round(Math.Abs(change)))))));
            }
            section.Add(new Subheading { Text = _s.Get("lab.crowd.title"), Key = "lab.crowd.title", Conclusion = conclusion });
            section.Add(facts);
        }

        // recap-mile-v1: club milestones (appearances, goals, assists over the recorded seasons):
        // reached this season, and the ones a player is close to. Needs at least one past season.
        private void AddMilestones(ReportSection section)
        {
            if (_d.PastPlayers.Count == 0) return;
            var careers = ClubCareers();
            var kinds = new (string Key, int[] Marks, int Near, Func<PlayerSeason, int> Now, Func<ClubCareer, int> Total)[]
            {
                ("apps", new[] { 50, 100, 150, 200, 250, 300, 400, 500 }, 5, p => p.Appearances, c => c.Appearances),
                ("goals", new[] { 10, 25, 50, 75, 100, 150, 200, 250 }, 3, p => p.Goals, c => c.Goals),
                ("assists", new[] { 25, 50, 75, 100, 150 }, 3, p => p.Assists, c => c.Assists),
            };
            var reached = new List<(int Mark, string[] Row)>();
            var near = new List<(int Gap, int Mark, string[] Row)>();
            foreach (var p in _d.Squad.Where(p => !p.LoanedOut && p.Appearances > 0))
            {
                var career = careers.FirstOrDefault(c => SamePlayer(c.PersonId, c.Name, p.PersonId, p.Name));
                if (career == null) continue;
                foreach (var kind in kinds)
                {
                    int total = kind.Total(career), before = total - kind.Now(p);
                    int hit = kind.Marks.Where(m => before < m && m <= total).DefaultIfEmpty(0).Max();
                    string mark(int m) => _s.Format("mile." + kind.Key, ("count", N(m)));
                    if (hit > 0)
                        reached.Add((hit, new[] { p.Name, mark(hit), _s.Get("mile.done") }));
                    int next = kind.Marks.FirstOrDefault(m => m > total);
                    if (next > 0 && next - total <= kind.Near)
                        near.Add((next - total, next, new[] { p.Name, mark(next), _s.Format("mile.left." + kind.Key, ("count", N(next - total))) }));
                }
            }
            if (reached.Count + near.Count == 0) return;
            var table = NewTable(new[] { "mile.h.player", "mile.h.mark", "mile.h.state" }, false, false, false);
            foreach (var r in reached.OrderByDescending(r => r.Mark).Take(6)) table.Rows.Add(r.Row);
            foreach (var r in near.OrderBy(r => r.Gap).ThenByDescending(r => r.Mark).Take(Math.Max(2, 8 - table.Rows.Count)))
            {
                table.Rows.Add(r.Row);
                table.CellTones[(table.Rows.Count - 1, 2)] = "soon";
            }
            section.Add(new Subheading { Text = _s.Get("mile.title"), Key = "mile.title" });
            section.Add(new Note { Text = _s.Format("mile.note", ("seasons", N(_d.PastPlayers.Count + 1))) });
            section.Add(table);
        }

        // recap-runin-v1: how hard the league games already on the calendar look, by the opponents'
        // places in today's table (the now page lists the next five; this sums up all scheduled ones).
        private void AddRunIn(ReportSection section)
        {
            int size = _d.Standings.Count;
            if (size < 6) return;
            var left = _d.Upcoming.Where(m => m.League && !m.Friendly && !m.PlayOff)
                .Where(m => m.Date != null).OrderBy(m => m.Date)
                .Take(_d.LeagueFixturesRemaining > 0 ? _d.LeagueFixturesRemaining : int.MaxValue)   // never more than the games left
                .Select(m => (Match: m, Place: TablePlace(m.Opponent))).Where(x => x.Place != null).ToList();
            if (left.Count < 3) return;
            int third = (int)Math.Ceiling(size / 3.0);
            double average = left.Average(x => (double)x.Place.Value);
            double middle = (size + 1) / 2.0;
            string verdict = average <= middle - 2 ? "runin.hard" : average >= middle + 2 ? "runin.easy" : "runin.even";
            var facts = new Facts();
            facts.Items.Add((_s.Get("runin.games"), _s.Count(left.Count, "leaguematch")));
            facts.Items.Add((_s.Get("runin.avg"), _s.Format("runin.avg.value", ("place", Decimal1(average)), ("verdict", _s.Get(verdict)))));
            facts.Items.Add((_s.Get("runin.split"), _s.Format("runin.split.value",
                ("top", N(left.Count(x => x.Place <= third))), ("mid", N(left.Count(x => x.Place > third && x.Place <= size - third))), ("bottom", N(left.Count(x => x.Place > size - third))))));
            var toughest = left.OrderBy(x => x.Place).First();
            facts.Items.Add((_s.Get("runin.toughest"), _s.Format("runin.toughest.value", ("team", toughest.Match.Opponent ?? "?"), ("place", _s.Ordinal(toughest.Place.Value)),
                ("side", _s.Get(toughest.Match.Home ? "now.home" : "now.away")))));
            section.Add(new Subheading { Text = _s.Get("runin.title"), Key = "runin.title" });
            section.Add(facts);
        }
    }
}
