using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Runtime.CompilerServices;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // Positions are one-based. Only boundaries published in the selected table
    // are actionable. LeagueRules.Zone is a guide, not proof of a club's fate.
    internal static class A3LeagueRules
    {
        internal static (int Promotion, int Playoff, int Relegation) Bands(string[] zones)
        {
            if (zones == null || zones.Length < 2) return default;
            int n = zones.Length, top = zones[0] == "champion" ? 1 : 0;
            int up = 0, playoff = 0, down = 0;
            while (top < n / 2 && zones[top] == "up") up = ++top;
            // A play-off near the bottom is not a route into the league above.
            while (top > 0 && top < n / 2 && zones[top] == "playoff") playoff = ++top;
            for (int i = n - 1; i >= (n + 1) / 2 && zones[i] == "down"; --i)
                down = i + 1;
            // Do not turn a gap in the published bands into a lower cutoff.
            for (int i = top; i < n / 2; ++i)
            {
                if (zones[i] == "up") { up = playoff = 0; break; }
                if (zones[i] == "playoff") playoff = 0;
            }
            for (int i = (n + 1) / 2; i < down - 1; ++i)
                if (zones[i] == "down") down = 0;
            return (up, playoff, down);
        }

        // Gap > 0 means points still needed to draw level at this snapshot.
        // Compare with the first outsider when already inside a protected zone.
        internal static (string Name, int Rank, int Gap) Target(int rank, int?[] points,
            (int Promotion, int Playoff, int Relegation) bands)
        {
            if (points == null || rank <= 0 || rank > points.Length || points[rank - 1] is not int ours)
                return default;
            (string Name, int Rank, int Gap) best = default;
            void Consider(int other, string label)
            {
                if (other == rank || other < 1 || other > points.Length || points[other - 1] is not int value) return;
                long gap = (long)value - ours;
                if (gap > int.MaxValue || gap < -int.MaxValue) return;
                if (best.Rank == 0 || Math.Abs(gap) < Math.Abs(best.Gap)
                    || Math.Abs(gap) == Math.Abs(best.Gap) && Math.Abs(other - rank) < Math.Abs(best.Rank - rank))
                    best = (label, other, (int)gap);
            }
            int down = bands.Relegation, up = bands.Promotion, po = bands.Playoff;
            if (down > 1 && down <= points.Length)
                Consider(rank < down ? down : down - 1, rank < down ? "강등권과 차이" : "잔류권까지");
            if (up > 0 && up < points.Length)
                Consider(rank <= up ? up + 1 : up, rank <= up ? "승격권 여유" : "승격권까지");
            if (po > up && po < points.Length && rank > up)
                Consider(rank <= po ? po + 1 : po, rank <= po ? "플레이오프권 여유" : "플레이오프권까지");
            return best;
        }

        // Do not guess the numeric enum, localized markup or competition context.
        internal static string Form(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw) || raw.Length > 512) return null;
            var text = raw.ToUpperInvariant().Replace("WON", "W").Replace("WIN", "W")
                .Replace("DRAWN", "D").Replace("DRAW", "D").Replace("LOSS", "L").Replace("LOST", "L");
            string result = "";
            foreach (char ch in text)
            {
                if (char.IsWhiteSpace(ch) || "[](),;|-./:\"'".IndexOf(ch) >= 0) continue;
                if (ch is 'W' or '승') result += "승";
                else if (ch is 'D' or '무') result += "무";
                else if (ch is 'L' or '패') result += "패";
                else return null;
                if (result.Length > 5) result = result.Substring(1);
            }
            return result.Length == 0 ? null : result;
        }
    }

    internal sealed partial class ReportPanel
    {
        private static bool A3LgKnown(string text) => A3Layout.Known(text) && text.Trim() != "N/A";

        private static string A3LgRecord(LeagueRecord r) => r?.Played > 0 &&
            r.Won + r.Drawn + r.Lost == r.Played ? RxFlowRecord(r.Won, r.Drawn, r.Lost) : null;

        private static string A3LgDiff(int value) => value.ToString("+0;-0;0", CultureInfo.InvariantCulture);

        // recap-a3-null-v1: team-name lookups never throw on a missing (null) name; one bad row must not
        // drop the whole deck back to the old navigation.
        internal sealed class A3TeamMap
        {
            private readonly Dictionary<string, RecapRcx.FlowStanding> _map = new(StringComparer.OrdinalIgnoreCase);
            internal int Count => _map.Count;
            internal A3TeamMap With(string key, RecapRcx.FlowStanding value) { _map[key] = value; return this; }
            internal bool ContainsKey(string key) => key != null && _map.ContainsKey(key);
            internal bool TryGetValue(string key, out RecapRcx.FlowStanding value)
            {
                value = null;
                return key != null && _map.TryGetValue(key, out value);
            }
            internal RecapRcx.FlowStanding this[string key] => _map[key];
        }

        private sealed class A3Race
        {
            internal readonly RecapRcx.FlowStanding[] Table;
            internal readonly MatchResult[] Remaining;
            internal readonly A3TeamMap Opponents;
            internal readonly (int Promotion, int Playoff, int Relegation) Bands;
            internal readonly (string Name, int Rank, int Gap) Target;
            internal readonly int? Left;
            internal readonly bool CompleteTable, CompleteList;
            internal readonly string Average, Tough, Split;
            internal readonly int Ranked;

            internal A3Race(RecapRcx rx)
            {
                var d = rx.Data;
                var flow = rx.Flow;
                Table = flow.Window(flow.TableCount);
                Opponents = Table.GroupBy(t => t.Team ?? "", StringComparer.OrdinalIgnoreCase)
                    .Where(g => A3LgKnown(g.Key) && g.Count() == 1).Aggregate(new A3TeamMap(), (map, g) => map.With(g.Key, g.First()));
                CompleteTable = Table.Length > 1 && !d.LeagueFromFixtures && d.LeagueSize == Table.Length &&
                    Opponents.Count == Table.Length && Table.Count(t => t.IsOurs) == 1 &&
                    Table.Select((r, i) => r.Position == i + 1).All(valid => valid);
                if (CompleteTable)
                {
                    // recap-a3-zone-v1: mid-season FM marks only settled fates (e.g. only 24th as 'down'),
                    // so the gap read '24위 왓포드' instead of the first relegation place. A known league
                    // format (LeagueRules: Championship 1–2 up, 3–8 play-off, 22–24 down) fills the places.
                    var fates = Table.Select(t => t.Team != null && d.TeamZones.TryGetValue(t.Team, out var z) ? z : null).ToArray();
                    var format = Table.Select(t => LeagueRules.Zone(d.Division, Table.Length, t.Position)).ToArray();
                    if (format.Any(z => z != null))
                        for (int i = 0; i < fates.Length; i++)
                            if (format[i] != null && format[i] is "champion" or "up" or "playoff" or "down") fates[i] = format[i];
                    Bands = A3LeagueRules.Bands(fates);
                    var us = Table.First(t => t.IsOurs);
                    if (!d.SeasonComplete && rx.Cover.Position == us.Position && rx.Cover.Points == us.Points)
                        Target = A3LeagueRules.Target(us.Position, Table.Select(t => t.Points).ToArray(), Bands);
                }
                Remaining = d.SeasonComplete || d.Unavailable.Contains("matches") ? Array.Empty<MatchResult>() :
                    d.Upcoming.Where(m => m != null && !m.Friendly && m.League && !m.PlayOff && A3LgKnown(m.Opponent))
                        .OrderBy(m => m.Date ?? DateTime.MaxValue).ToArray();
                if (d.SeasonComplete || d.Unavailable.Contains("matches")) return;
                if (d.LeagueFixturesRemaining > 0 && d.LeagueFixturesRemaining >= Remaining.Length)
                    Left = d.LeagueFixturesRemaining;
                CompleteList = Left.HasValue && Left == Remaining.Length;
                if (!CompleteList) return;
                int home = Remaining.Count(m => m.Home);
                Split = $"홈 {home}경기  ·  원정 {Remaining.Length - home}경기";
                var ranks = Remaining.Where(m => Opponents.ContainsKey(m.Opponent))
                    .Select(m => Opponents[m.Opponent].Position).ToArray();
                Ranked = ranks.Length;
                if (Ranked == 0) return;
                Average = ranks.Average().ToString("0.0", CultureInfo.InvariantCulture) + "위";
                if (Ranked == Left && Table.Length >= 6) Tough = ranks.Count(v => v <= 6) + "경기";
            }

            internal RecapRcx.FlowStanding Peer => Target.Rank > 0 ? Table[Target.Rank - 1] : null;
            internal string Gap => Peer == null ? null : Target.Gap == 0 ? "승점 동률" : Math.Abs(Target.Gap) + "점 차";
            internal string Hint => Peer == null ? null : $"{Peer.Position}위 {Peer.Team}  {Peer.Points}점";
            internal string AverageLabel => Ranked == Left ? "상대 평균 순위" : $"상대 평균 순위  ·  {Ranked}경기";
        }


        private (string Rank, string Points, string Difference) A3LgPrevious()
        {
            var d = Rx.Data;
            var v = Rx.Cover;
            if (!A3LgKnown(d.Division) || !A3LgKnown(d.Club) || d.Season == null ||
                d.Season.Length < 4 || !int.TryParse(d.Season.Substring(0, 4), out int year) || year <= 1 ||
                !(v.Total?.Played > 0)) return default;
            string previous = (year - 1).ToString(CultureInfo.InvariantCulture);
            bool IsPrior(string stamp) => stamp != null && stamp.StartsWith(previous, StringComparison.Ordinal) &&
                (stamp.Length == 4) == (d.Season.Length == 4);
            var seasons = d.PastSeasons.Where(s => IsPrior(s.Season) && s.Division == d.Division && s.Played > 0)
                .Select(s => new RxComparisonSeason
                {
                    Season = s.Season, Games = s.Played, Rank = s.Position, Points = s.Points,
                    Scored = s.GoalsFor, Conceded = s.GoalsAgainst
                }).Take(2).ToArray();
            if (seasons.Length == 0)
                seasons = d.CareerJournal.Where(j => j != null && IsPrior(j.Season) && j.Division == d.Division &&
                    j.Club == d.Club && (!d.ClubArtworkId.HasValue || !j.ClubId.HasValue || j.ClubId == d.ClubArtworkId))
                    .Select(j => new RxComparisonSeason
                    {
                        Season = j.Season, Games = j.Played, Rank = j.Position, Points = j.Points,
                        Scored = j.GoalsFor, Conceded = j.GoalsAgainst
                    }).Take(2).ToArray();
            if (seasons.Length != 1) return default;
            var before = seasons[0];
            string Change(int? delta) => !delta.HasValue ? null : delta == 0 ? "지난 시즌과 같음" :
                "지난 시즌 대비 " + (delta > 0 ? "▲ " : "▼ ") + Math.Abs(delta.Value);
            if (v.Final && before.Games == v.Total.Played)
                return (before.Rank > 0 ? Change(before.Rank - v.Position) : null,
                    Change(v.Points - before.Points),
                    Change(v.Total.GoalsFor - v.Total.GoalsAgainst - (before.Scored - before.Conceded)));
            // A prior final total is not a comparison for the current round.
            // Require a uniquely matching cumulative series with the verified end total.
            if (v.Final || before.Games < v.Total.Played || Rx.Flow.Adjusted ||
                Rx.Flow.Matches.Length != v.Total.Played) return default;
            var lines = Rx.Doc.Sections.SelectMany(s => s.Blocks).OfType<SeasonChart>()
                .SelectMany(c => c.Previous).Where(p => p != null && p.Label == before.Season &&
                    p.Points != null && p.Points.Length == before.Games && p.Points.Length >= v.Total.Played &&
                    p.Points[^1] == before.Points).Take(2).ToArray();
            if (lines.Length != 1) return default;
            int prev = 0;
            foreach (int value in lines[0].Points)
            {
                if (value - prev is not (0 or 1 or 3)) return default;
                prev = value;
            }
            return (null, Change(v.Points - lines[0].Points[v.Total.Played - 1]), null);
        }

        private void A3LeagueStats(VisualElement host, A3Race race, bool home)
        {
            var v = Rx.Cover;
            var r = v.Total;
            var old = A3LgPrevious();
            string rank = v.Position > 0 ? v.Position + "위" : null;
            string points = v.Points.HasValue ? v.Points + "점" : null;
            string diff = r == null ? null : A3LgDiff(r.GoalsFor - r.GoalsAgainst) + "골";
            string goals = r == null ? null : $"{r.GoalsFor}득점  ·  {r.GoalsAgainst}실점";
            string rate = r?.Played > 0 && v.Points.HasValue ? RxFlowRate((double)v.Points.Value / r.Played) + "점" : null;
            string split = v.Home != null && v.Away != null ? $"{v.Home.Points} / {v.Away.Points}점" : null;
            string dates = split == null ? null : $"홈 {v.Home.Played}경기  ·  원정 {v.Away.Played}경기";
            var tiles = new List<(string Label, string Value, string Hint)>();
            void Add(string label, string value, string hint)
            {
                if (A3LgKnown(value)) tiles.Add((label, value, hint));
            }
            Add(v.Final || Rx.Data.SeasonComplete || A3LeagueOver ? "최종 순위" : "현재 순위", rank, old.Rank ?? v.League);
            if (v.Final)
            {
                var titles = Rx.Data.ConfirmedTitles.Where(A3LgKnown).ToArray();
                if (titles.Length > 0) Add("확정 트로피", titles.Length + "개", titles[0]);
                if (race.Table.FirstOrDefault(t => t.IsOurs) is { } ours &&
                    ours.Team != null && Rx.Data.TeamZones.TryGetValue(ours.Team, out string fate) && fate is "up" or "down")
                    Add("시즌 결과", fate == "up" ? "승격" : "강등", v.League);
            }
            else if (r?.Played is > 0 and <= 3)
            {
                Add("치른 리그 경기", r.Played + "경기", A3LgRecord(r));
                Add("경기당 승점", rate, v.League);
            }
            else Add(race.Target.Name, race.Gap, race.Hint);
            Add(v.Final || Rx.Data.SeasonComplete || A3LeagueOver ? "최종 승점" : "승점", points, old.Points ?? A3LgRecord(r));
            if (home && race.Left.HasValue) Add("남은 리그", race.Left + "경기", race.Split);
            Add("득실차", diff, old.Difference ?? goals);
            if (home) Add("홈 / 원정 승점", split, dates);
            else
            {
                if (v.Home != null) Add("홈 승점", v.Home.Points + "점", A3LgRecord(v.Home));
                if (v.Away != null) Add("원정 승점", v.Away.Points + "점", A3LgRecord(v.Away));
            }
            if (r?.Played > 3) Add("경기당 승점", rate, r.Played + "경기");
            if (r != null) Add("승리", r.Won + "경기", A3LgRecord(r));
            A3Stats(host, tiles.ToArray());
        }

        private void A3TargetCard(VisualElement host, A3Race race)
        {
            var peer = race.Peer;
            if (peer == null && (race.Average == null || race.Tough == null)) return;
            var v = Rx.Cover;
            if (_a3Rec != null)   // recap-draw-v6
            {
                var items = new List<(char, string, string, float, bool)>(); var clubs = new List<string>();
                if (peer != null)
                {
                    float most = Math.Max(1, Math.Max(peer.Points ?? 0, v.Points ?? 0));
                    void Team(int? rank, string name, int? played, int? score, bool ours)
                    {
                        items.Add(('c', rank + "위  " + name + (played > 0 ? "  ·  " + played + "경기" : ""), score + "점",
                            A3Columns >= 3 && score >= 0 && peer.Points > 0 && v.Points > 0 ? score.Value / most : 0f, ours));
                        clubs.Add(name);
                    }
                    Team(peer.Position, peer.Team, peer.Record?.Played, peer.Points, false);
                    Team(v.Position, v.Club, v.Total?.Played, v.Points, true);
                    if (race.Target.Gap > 0 && race.Left > 0)
                    {
                        items.Add(('p', "현재 " + peer.Position + "위와 동률까지", race.Target.Gap > 3L * race.Left.Value ? "남은 승점 초과" :
                            "경기당 " + RxFlowRate((double)race.Target.Gap / race.Left.Value) + "점", 0f, true)); clubs.Add(null);
                    }
                }
                if (race.Average != null) { items.Add(('p', race.AverageLabel + " " + race.Average, race.Tough != null ? "6위 이내 " + race.Tough : null, 0f, false)); clubs.Add(null); }
                A3RecAdd(host, new BoardArt.PageBox { Kind = BoardArt.BoxKind.Lines, Title = race.Target.Name ?? "남은 상대", Hint = race.Gap, Items = items.ToArray(), ItemClub = clubs.ToArray() });
                return;
            }
            var card = RxCard(host, race.Target.Name ?? "남은 상대", host.childCount == 0 ? 0 : RxGap, race.Gap);
            if (peer != null)
            {
                void Team(int? rank, string name, int? played, int? score, bool ours)
                {
                    var row = RxLine(card, RxRow);
                    RxLabel(row, rank + "위", 14f, DimColor, false, .58f, true);
                    A3Badge(row, name);
                    RxLabel(row, name, 16f, ours ? SeasonGold : TextColor, ours, 1.9f);
                    if (played > 0) RxLabel(row, played + "경기", 14f, DimColor, false, .94f, true);
                    if (A3Columns >= 3 && score >= 0 && peer.Points > 0 && v.Points > 0)
                        RxBar(row, score.Value / (float)Math.Max(peer.Points.Value, v.Points.Value),
                            ours ? SeasonGold : DimColor, 8f);
                    RxLabel(row, score + "점", 16f, ours ? SeasonGold : TextColor, true, .76f, true);
                }
                Team(peer.Position, peer.Team, peer.Record?.Played, peer.Points, false);
                Team(v.Position, v.Club, v.Total?.Played, v.Points, true);
                if (race.Target.Gap > 0 && race.Left > 0)
                {
                    string needed = race.Target.Gap > 3L * race.Left.Value ? "남은 승점 초과" :
                        "경기당 " + RxFlowRate((double)race.Target.Gap / race.Left.Value) + "점";
                    var row = RxLine(card, RxRow);
                    RxLabel(row, "현재 " + peer.Position + "위와 동률까지", 14f, DimColor);
                    RxLabel(row, needed, 16f, SeasonGold, true, 1f, true);
                }
            }
            if (race.Average == null) return;
            var info = RxLine(card, RxRow);
            RxLabel(info, race.AverageLabel + " " + race.Average, 14f, TextColor);
            if (race.Tough != null) RxLabel(info, "6위 이내 " + race.Tough, 14f, TextColor, true, .75f, true);
        }

        private void A3SeasonNotes(VisualElement host)
        {
            var d = Rx.Data;
            var goal = d.Unavailable.Contains("objectives") ? null :
                d.Objectives.Where(o => o != null && A3LgKnown(o.Name) && A3LgKnown(o.BoardView))
                    .OrderByDescending(o => o.Competition == d.Division).FirstOrDefault();
            var latest = d.Unavailable.Contains("matches") ? null :
                d.Matches.Where(m => m != null && !m.Friendly && m.Date.HasValue &&
                    (!d.Date.HasValue || m.Date.Value.Date <= d.Date.Value.Date)).OrderByDescending(m => m.Date).FirstOrDefault();
            // recap-a3-fit4 (PC check e22490be R5): FM's match MVP can be the other club's player; only ours is named here.
            if (latest != null && A3LgKnown(latest.Potm) && !d.Players.Any(p => p != null && A3LgKnown(p.Name) &&
                    string.Equals(p.Name.Trim(), latest.Potm.Trim(), StringComparison.OrdinalIgnoreCase))) latest = null;
            if (goal == null && !A3LgKnown(latest?.Potm)) return;
            if (_a3Rec != null)   // recap-draw-v6
            {
                var items = new List<(char, string, string, float, bool)>();
                if (goal != null)
                {
                    items.Add(('p', "이사회 목표", goal.Name, 0f, false));
                    items.Add(('w', goal.BoardView, null, 0f, true));
                    if (A3BoardProgress(goal.BoardView) is float value) items.Add(('b', null, null, value, true));
                }
                if (A3LgKnown(latest?.Potm)) items.Add(('p', "최근 경기 최우수 선수", latest.Potm, 0f, false));
                A3RecAdd(host, new BoardArt.PageBox { Kind = BoardArt.BoxKind.Lines, Title = null, Items = items.ToArray() });
                return;
            }
            var body = RxCard(host, null, host.childCount == 0 ? 0 : RxGap);
            if (goal != null)
            {
                // recap-a3-fit-v1: goal and board view each get a full line (one row cut both).
                var line = RxLine(body, RxRow);
                RxLabel(line, "이사회 목표", 14f, DimColor, false, 0f);
                RxLabel(line, goal.Name, 14f, TextColor, true, 1f, true);
                var view = RxLabel(RxLine(body, 0f), goal.BoardView, 14f, SeasonGold, true);
                if (_wrap) view.style.whiteSpace = _wrapNormal;
                if (A3BoardProgress(goal.BoardView) is float value) RxBar(RxLine(body, 5f), value, SeasonGold);
            }
            if (A3LgKnown(latest?.Potm))
            {
                var line = RxLine(body, RxRow);
                RxLabel(line, "최근 경기 최우수 선수", 14f, DimColor);
                RxLabel(line, latest.Potm, 16f, TextColor, true, 1.1f, true);
            }
        }

        private string A3LgForm(RecapRcx.FlowStanding team)
        {
            if (team == null) return null;
            if (team.Team != null && Rx.Data.TeamFormRaw.TryGetValue(team.Team, out var text) && A3LeagueRules.Form(text) is string raw)
                return raw;
            if (!team.IsOurs || Rx.Flow.Matches.Length == 0 || Rx.Flow.Matches.Length != team.Record?.Played ||
                Rx.Flow.Matches.Any(m => !m.Date.HasValue)) return null;
            return string.Concat(Rx.Flow.Matches.TakeLast(5).Select(m => RxFlowResult(m.Outcome)));
        }

        private void A3Standings(VisualElement host, A3Race race, bool full)
        {
            int center = Array.FindIndex(race.Table, t => t.IsOurs);
            int first = Math.Max(0, Math.Min(race.Table.Length - 9, center - 4));
            var rows = full ? race.Table : race.Table.Skip(first).Take(9).ToArray();
            if (rows.Length == 0) return;
            int focus = Array.FindIndex(rows, r => r.IsOurs);
            var bands = race.Bands;
            bool broad = full && RxWidth >= 1150;
            bool detail = broad || !full && RxWidth >= 1000;
            // recap-a3-fit-v1: the side table is narrow (about 460 px at 4 columns). Form only when
            // most clubs have one and the column is wide; our own form already sits in 최근 리그 경기.
            bool form = full ? RxWidth >= 800 :
                RxWidth >= 1100 && A3Columns <= 3 && rows.Count(t => A3LgForm(t) != null) * 2 >= rows.Length;
            var data = rows.Select(t =>
            {
                var r = t.Record;
                bool valid = A3LgRecord(r) != null;
                return new[] { t.Team, t.Position.ToString(), r?.Played.ToString(),
                    detail && valid ? r.Won.ToString() : null, detail && valid ? r.Drawn.ToString() : null,
                    detail && valid ? r.Lost.ToString() : null,
                    broad && valid ? r.GoalsFor.ToString() : null, broad && valid ? r.GoalsAgainst.ToString() : null,
                    full && valid ? A3LgDiff(r.GoalsFor - r.GoalsAgainst) : null,
                    t.Points?.ToString(), form ? A3LgForm(t) : null,
                    (broad || !full && A3Columns >= 3) && Rx.Cover.Points is int mine && t.Points is int pts ? A3LgDiff(pts - mine) : null };
            });
            float rowHeight = full ? 30f : A3Columns <= 2 ? 28f : 32f;
            A3Table(host, full ? "리그 전체 순위" : "우리 팀 주변 순위",
                new[] { "구단", "순위", "경기", "승", "무", "패", "득", "실", "득실차", "승점", "최근 5", "승점 차" },
                data, rows.Length, highlight: focus, detail: "league",
                weights: full ? new[] { 3.95f, .83f, .8f, .62f, .62f, .62f, .65f, .65f, 1.05f, .84f, 1.85f, 1.14f } :
                    new[] { 3.3f, 1f, 1f, .74f, .74f, .74f, .7f, .7f, 1.1f, 1f, 2.3f, 1.3f },
                prefix: (slot, i) =>
                {
                    var t = rows[i];
                    bool top = t.Position > 0 && t.Position <= bands.Promotion;
                    bool playoff = t.Position > 0 && t.Position <= bands.Playoff;
                    bool down = bands.Relegation > 0 && t.Position >= bands.Relegation;
                    if (top || playoff || down)
                    {
                        slot.style.borderLeftWidth = new StyleFloat(RxUnit(4f));
                        slot.style.borderLeftColor = new StyleColor(top ? SeasonGold :
                            playoff ? Color.Lerp(SeasonGold, TitleBg, .43f) : DimColor);
                    }
                    A3Badge(slot, t.Team);
                }, height: rowHeight, prefixWidth: 32f);
        }

        private void A3Fixtures(VisualElement host, A3Race race, bool full)
        {
            int count = full ? race.Remaining.Length : Math.Min(A3Columns == 4 ? 10 : 6, race.Remaining.Length);
            if (count == 0) return;
            var games = race.Remaining.Take(count).ToArray();
            bool broad = full && RxWidth >= 1050;
            bool form = RxWidth >= 1000 || full;
            var rows = games.Select(m =>
            {
                race.Opponents.TryGetValue(m.Opponent, out var t);
                return new[] { m.Opponent, m.Date?.ToString("MM.dd"), broad ? m.Competition : null,
                    RxFlowVenue(m), t?.Position.ToString(), t?.Points?.ToString(), form ? A3LgForm(t) : null };
            });
            Action<VisualElement, int> difficulty = null;
            if (broad && race.CompleteTable && games.Any(g => race.Opponents.ContainsKey(g.Opponent)))
                difficulty = (slot, i) =>
                {
                    if (race.Opponents.TryGetValue(games[i].Opponent, out var t))
                        RxBar(slot, (race.Table.Length + 1f - t.Position) / race.Table.Length,
                            t.Position <= 6 ? SeasonGold : DimColor, 8f);
                };
            A3Table(host, full ? "남은 리그 전 경기" : $"다음 {count}경기",
                new[] { "상대", "날짜", "대회", "장소", "순위", "승점", "최근 5" }, rows, count, detail: "outlook",
                weights: new[] { 3.5f, 1.15f, 2.5f, .78f, .83f, .82f, 1.78f },
                prefix: (slot, i) => A3Badge(slot, games[i].Opponent), suffix: difficulty,
                height: A3Columns <= 2 ? 28f : 32f);
        }

        private void A3LgMonths(VisualElement host, int limit)
        {
            var flow = Rx.Flow;
            var months = flow.Months.TakeLast(limit).ToArray();
            bool cumulative = !flow.Adjusted && flow.Months.Sum(m => m.Count) == flow.Rounds.Length &&
                Rx.Cover.Total?.Played == flow.Rounds.Length;
            A3Table(host, "월별 리그 기록",
                new[] { "월", "경기", "승", "무", "패", "승점", "누적", "경기당" },
                months.Select(m => new[] { m.Month + "월", m.Count.ToString(), m.Won.ToString(), m.Drawn.ToString(),
                    m.Lost.ToString(), m.Points.ToString(),
                    cumulative && m.LastRound > 0 && m.LastRound <= flow.Rounds.Length ?
                        flow.Rounds[m.LastRound - 1].Points.ToString() : null, RxFlowRate(m.Ppg) }),
                limit, highlight: months.Length - 1, detail: "league",
                weights: new[] { 1.2f, 1f, .83f, .83f, .83f, 1f, 1f, 1.28f });
        }

        private void A3Venues(VisualElement host)
        {
            var v = Rx.Cover;
            var venues = new[] { (Name: "홈", Record: v.Home), (Name: "원정", Record: v.Away) }
                .Where(x => x.Record?.Played > 0).ToArray();
            A3Table(host, "홈과 원정", new[] { "장소", "경기", "승", "무", "패", "득", "실", "승점", "경기당" },
                venues.Select(x => new[] { x.Name, x.Record.Played.ToString(), x.Record.Won.ToString(),
                    x.Record.Drawn.ToString(), x.Record.Lost.ToString(), x.Record.GoalsFor.ToString(),
                    x.Record.GoalsAgainst.ToString(), x.Record.Points.ToString(), RxFlowRate((double)x.Record.Points / x.Record.Played) }),
                2, weights: new[] { 1.1f, 1f, .78f, .78f, .78f, .78f, .78f, 1f, 1.35f },
                suffix: (slot, i) => RxBar(slot, venues[i].Record.Points / (3f * venues[i].Record.Played),
                    i == 0 ? SeasonGold : DimColor, 8f), suffixWidth: 55f);
        }

        private void A3CupLog(VisualElement host, int limit)
        {
            if (Rx.Data.Unavailable.Contains("matches")) return;
            var matches = Rx.Data.Matches.Where(m => m != null && !m.League && !m.Friendly &&
                m.GoalsFor >= 0 && m.GoalsAgainst >= 0 && A3LgKnown(m.Opponent))
                .OrderBy(m => m.Date ?? DateTime.MinValue).TakeLast(limit).ToArray();
            A3Table(host, "컵 대회와 플레이오프", new[] { "상대", "날짜", "대회", "라운드", "점수", "결과", "관중" },
                matches.Select(m => new[] { m.Opponent, m.Date?.ToString("MM.dd"), m.Competition, m.Stage,
                    m.GoalsFor + " - " + m.GoalsAgainst,
                    m.PenaltyWin ? "승부차기 승" : m.PenaltyLoss ? "승부차기 패" : RxFlowResult(m.Outcome),
                    m.Attendance > 0 ? m.Attendance.Value.ToString("N0") : null }),
                limit, detail: "league", weights: new[] { 2.4f, .95f, 1.9f, 1.3f, .95f, 1.25f, 1.6f },
                prefix: (slot, i) => A3Badge(slot, matches[i].Opponent));
        }

        // Reuse the cover's two rankings. A refreshed season report gets a new
        // owner, while a resize, layout change or chapter revisit keeps the same one.
        private sealed class A3SeasonLeaders
        {
            internal readonly PlayerSeason[] Scorers, Helpers;
            internal readonly string Medals;

            internal A3SeasonLeaders(RecapRcx owner)
            {
                PlayerSeason[] Top(Func<PlayerSeason, int> score) => owner.Players.Rows
                    .Where(p => score(p) > 0 && A3LgKnown(p.Name) && !A3LgKnown(p.YouthTeam))
                    .OrderByDescending(score).ThenByDescending(p => p.Appearances)
                    .ThenBy(p => p.Name, StringComparer.Ordinal).Take(5).ToArray();
                Scorers = Top(p => p.Goals);
                Helpers = Top(p => p.Assists);
                string Name(PlayerSeason p) => p.Name.Replace('<', '＜').Replace('>', '＞').Replace('\n', ' ').Replace('\r', ' ').Trim();
                Medals = "기록 훈장 12";
                if (Scorers.FirstOrDefault() is {} g) Medals += $" · 골 기계 {Name(g)} {g.Goals}골";
                if (Helpers.FirstOrDefault() is {} a) Medals += $" · 킬패스 장인 {Name(a)} {a.Assists}도움";
                if (Scorers.Length + Helpers.Length == 0) Medals += " · 아직 기록 없음";
            }
        }

        private ConditionalWeakTable<RecapRcx, A3SeasonLeaders> _a3SeasonLeaders;
        private A3SeasonLeaders A3Scoring()
        {
            if (_a3SeasonLeaders != null && _a3SeasonLeaders.TryGetValue(Rx, out var saved)) return saved;
            if (LiveMatch.LiveNow) return null;
            return (_a3SeasonLeaders ??= new()).GetValue(Rx, owner => new A3SeasonLeaders(owner));
        }

        private void A3MedalLine(VisualElement host)
        {
            var leaders = A3Scoring();
            if (leaders == null) return;
            var row = RxLine(host, 0f, RxGap);
            var label = RxLabel(row, leaders.Medals, 16f,
                leaders.Scorers.Length + leaders.Helpers.Length == 0 ? DimColor : SeasonGold, true);
            if (_wrap) label.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
        }

        private void A3Leaders(VisualElement host, bool assists)
        {
            var leaders = A3Scoring();
            if (leaders == null) return;
            var top = assists ? leaders.Helpers : leaders.Scorers;
            if (top.Length == 0) return;
            int Metric(PlayerSeason player) => assists ? player.Assists : player.Goals;
            string title = assists ? "도움" : "득점";
            int max = Metric(top[0]);
            var banner = RxCard(host, null, host.childCount == 0 ? 0f : RxGap);
            var head = RxLine(banner, RxRow);
            RxLabel(head, title + $" 상위 {top.Length}명", 18f, TextColor, true);
            RxButton(head, "선수 보기", () => RxOpen(2));
            var featured = RxLine(banner, 64f);
            A3PlayerFace(featured, top[0], 54f);
            var who = RxStack(featured, 2.4f, 5f);
            RxLabel(RxLine(who, 26f), top[0].Name, 18f, TextColor, true);
            RxLabel(RxLine(who, 21f), top[0].Appearances + "경기  ·  " +
                (assists ? top[0].Goals + "골" : top[0].Assists + "도움"), 14f, DimColor);
            RxLabel(featured, max + (assists ? "도움" : "골"), 24f, SeasonGold, true, 1f, true);
            A3Table(host, null, new[] { "선수", "출전", "평점", title },
                top.Select(p => new[] { p.Name, p.Appearances.ToString(),
                    p.AverageRating is > 0 and <= 10 ? RxFlowRate(p.AverageRating) : null, Metric(p).ToString() }),
                5, detail: "players", weights: new[] { 3.2f, .97f, 1.15f, 1f },
                prefix: (slot, i) => A3PlayerFace(slot, top[i]),
                suffix: (slot, i) => RxBar(slot, Metric(top[i]) / (float)max, i == 0 ? SeasonGold : DimColor),
                suffixWidth: 48f);
        }

        private void A3CompactLeaders(VisualElement host)
        {
            var leaders = A3Scoring();
            if (leaders == null) return;
            var scorers = leaders.Scorers;
            var helpers = leaders.Helpers;
            if (scorers.Length + helpers.Length == 0) return;
            var card = RxCard(host, "득점과 도움", host.childCount == 0 ? 0 : RxGap);
            for (int i = 0; i < Math.Max(scorers.Length, helpers.Length); i++)
            {
                var line = RxLedgerLine(card, i);
                void Cell(PlayerSeason[] list, bool goals)
                {
                    if (i >= list.Length) { RxStack(line); return; }
                    var p = list[i];
                    A3PlayerFace(line, p);
                    RxLabel(line, p.Name, 16f, TextColor, false, 2f);
                    RxLabel(line, goals ? p.Goals + "골" : p.Assists + "도움", 16f, SeasonGold, true, 1f, true);
                }
                Cell(scorers, true);
                Cell(helpers, false);
            }
        }

        // Bars and the rank line share one game-index axis. Unknown ranks split the
        // path. The month labels and point totals survive a missing Painter2D.
        private void A3Ribbon(VisualElement host, A3Race race, bool league, float tall = 0f)
        {
            var flow = Rx.Flow;
            int n = flow.Rounds.Length;
            if (n < 2) return;
            // recap-a3-fit3 (PC check faa9c578: after a fresh read only the last two rounds had a place, so the
            // rank line was two dots): the rank line needs a place for at least half the rounds, else points.
            bool rank = flow.HasPositions && flow.Teams > 1 &&
                flow.Rounds.Count(r => r.Position is int q && q >= 1 && q <= flow.Teams) * 2 >= n;
            int high = rank ? flow.Teams : Math.Max(3, flow.Rounds[^1].Points);
            var months = flow.Months;
            bool bars = !league && months.Length > 1 && months.Length <= 12 &&
                months.Sum(m => m.Count) == n && months.All(m => m.Count == m.LastRound - m.FirstRound + 1);
            float max = bars ? Math.Max(1, months.Max(m => m.Points)) : 1;
            string legend = rank ? "순위" : "누적 승점";
            if (bars) legend += "  /  월 승점";
            var limits = new[] { race.Bands.Promotion, race.Bands.Playoff, race.Bands.Relegation };
            string FootMarks()
            {
                var marks = new List<string>();
                if (rank && limits[0] > 0) marks.Add("승격 " + limits[0] + "위");
                if (rank && limits[1] > 0) marks.Add("플레이오프 " + limits[1] + "위");
                if (rank && limits[2] > 0) marks.Add("강등 " + limits[2] + "위");
                if (marks.Count == 0)
                    marks.AddRange(flow.Rounds.Where(r => !rank || r.Position.HasValue).TakeLast(4)
                        .Select(r => r.Round + "경기 " + (rank ? r.Position + "위" : r.Points + "점")));
                return string.Join("  ·  ", marks);
            }
            if (_a3Rec != null)   // recap-draw-v2
            {
                var box = new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Line, Title = league && rank ? "경기별 순위 흐름" : "시즌 흐름", Hint = legend,
                    Points = flow.Rounds.Select(r => !rank ? 1f - r.Points / (float)high :
                        r.Position is int q && q >= 1 && q <= high ? (q - 1f) / (high - 1) : -1f).ToArray(),
                };
                if (league && rank)
                    box.Guides = limits.Select((l, i) => (l, i)).Where(t => t.l > 0 && t.l <= high).Select(t => ((t.l - 1f) / (high - 1), t.i)).ToArray();
                if (bars) box.Months = months.Select(m => ((m.FirstRound - 1f) / n, (m.FirstRound - 1f + m.Count) / n, m.Points / max, m.Month + "월 " + m.Points)).ToArray();
                else box.Foot = FootMarks();
                A3RecAdd(host, box);
                return;
            }
            var card = RxCard(host, league && rank ? "경기별 순위 흐름" : "시즌 흐름",
                host.childCount == 0 ? 0 : RxGap, legend);
            float height = tall > 0f ? tall : A3Columns <= 2 ? 75f : league ? 109f : 98f;
            var plot = RxLine(card, height);
            float px = RxUnit(1f);
            Color accent = SeasonGold, neutral = DimColor, grid = CardBorder;
            Color background = Color.Lerp(RxSurface.TitleBg, DimColor, .3f);
            var positions = flow.Rounds.Select(r => !rank ? 1f - r.Points / (float)high :
                r.Position is int p && p >= 1 && p <= high ? (p - 1f) / (high - 1) : -1f).ToArray();
            var group = _rxBinding;
            bool failed = false;
            void Fallback()
            {
                if (group == null || group.Retired) return;
                string[] observed = flow.Rounds.Where(r => !rank || r.Position.HasValue).TakeLast(5)
                    .Select(r => r.Round + "경기 " + (rank ? r.Position + "위" : r.Points + "점")).ToArray();
                if (observed.Length >= 2) RxLabel(plot, string.Join("  ·  ", observed), 14f, accent);
            }
            if (!Try(() =>
            {
                var draw = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(
                    new Action<MeshGenerationContext>(ctx =>
                    {
                        if (failed || group?.Retired == true) return;
                        try
                        {
                            var p = ctx.painter2D;
                            var rect = plot.contentRect;
                            float w = rect.width, h = rect.height - px * 12f, y0 = px * 6f;
                            if (w <= 0 || h <= 0) return;
                            for (int i = 0; i <= 3; i++)
                            {
                                p.lineWidth = px; p.strokeColor = grid;
                                float y = y0 + i * h / 3;
                                p.BeginPath(); p.MoveTo(new Vector2(0, y)); p.LineTo(new Vector2(w, y)); p.Stroke();
                            }
                            if (bars)
                            {
                                p.strokeColor = background;
                                for (int i = 0; i < months.Length; i++)
                                {
                                    var m = months[i];
                                    if (m.Points == 0) continue;
                                    float center = (m.FirstRound - 1 + m.Count * .5f) * w / n;
                                    p.lineWidth = Math.Max(px, w * m.Count / n - 4 * px);
                                    p.BeginPath(); p.MoveTo(new Vector2(center, y0 + h));
                                    p.LineTo(new Vector2(center, y0 + h * (1f - m.Points / max))); p.Stroke();
                                }
                            }
                            if (league && rank)
                            {
                                for (int i = 0; i < limits.Length; i++)
                                {
                                    if (limits[i] <= 0 || limits[i] > high) continue;
                                    float y = y0 + h * (limits[i] - 1) / (high - 1);
                                    p.strokeColor = i == 2 ? neutral : Color.Lerp(grid, accent, i == 0 ? .75f : .4f);
                                    p.lineWidth = px * 1.4f;
                                    p.BeginPath(); p.MoveTo(new Vector2(0, y)); p.LineTo(new Vector2(w, y)); p.Stroke();
                                }
                            }
                            p.lineWidth = px * 2.5f;
                            p.strokeColor = accent;
                            p.BeginPath();
                            for (int i = 0; i < n; i++)
                            {
                                if (positions[i] < 0f) continue;
                                var point = new Vector2((i + .5f) * w / n, y0 + h * positions[i]);
                                if (i == 0 || positions[i - 1] < 0) p.MoveTo(point);
                                else p.LineTo(point);
                            }
                            p.Stroke();
                            p.fillColor = accent;
                            for (int i = 0; i < n; i++)
                            {
                                if (positions[i] < 0) continue;
                                p.BeginPath();
                                p.Arc(new Vector2((i + .5f) * w / n, y0 + h * positions[i]), 2.7f * px, 0f, 360f);
                                p.Fill();
                            }
                        }
                        catch (Exception)
                        {
                            failed = true;
                            if (group?.Retired == false && _rxPending == null) RxQueue(Fallback);
                        }
                    }));
                plot.generateVisualContent = draw;
                group?.Paints.Add(plot);
                RxKeep(draw);
            })) Fallback();
            var foot = RxLine(card, 26f);
            if (bars)
            {
                foreach (var m in months)
                {
                    var value = RxLabel(foot, m.Month + "월 " + m.Points, 14f, TextColor, false, m.Count);
                    if (_right) value.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                }
            }
            else RxLabel(foot, FootMarks(), 14f, TextColor);
        }

        private void A3Recent(VisualElement host)
        {
            var flow = Rx.Flow;
            var matches = flow.Matches;
            if (matches.Length == 0 || matches.Any(m => !m.Date.HasValue) ||
                (Rx.Cover.Total != null && matches.Length != Rx.Cover.Total.Played)) return;
            int n = Math.Min(matches.Length, A3Columns switch { 1 => 6, 2 => 10, 4 => 14, _ => 12 });
            var games = matches.TakeLast(n).ToArray();
            int won = games.Count(m => m.Outcome == 'W'), draw = games.Count(m => m.Outcome == 'D');
            if (_a3Rec != null)   // recap-draw-v2
            {
                A3RecAdd(host, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Results, Title = $"최근 리그 {n}경기", Hint = "우리 팀 득점 먼저",
                    Games = games.Select(g => (g.Outcome, g.GoalsFor, g.GoalsAgainst)).ToArray(),
                    Total = RxFlowRecord(won, draw, n - won - draw), TotalPoints = won * 3 + draw + "점", Share = (won * 3 + draw) / (3f * n),
                    Foot = $"득 {games.Sum(g => g.GoalsFor)}  ·  실 {games.Sum(g => g.GoalsAgainst)}  ·  무실점 {games.Count(g => g.GoalsAgainst == 0)}경기   (위 = 넣은 골 · 아래 = 내준 골)",
                });
                return;
            }
            var card = RxCard(host, $"최근 리그 {n}경기", host.childCount > 0 ? RxGap : 0, "우리 팀 득점 먼저");
            var band = RxLine(card, 60f);
            foreach (var game in games)
            {
                var tile = RxStack(band, 1f, band.childCount > 0 ? 3f : 0f);
                bool win = game.Outcome == 'W';
                var chip = RxLine(tile, 29f);
                chip.style.backgroundColor = new StyleColor(win ? SeasonGold :
                    game.Outcome == 'D' ? Color.Lerp(TitleBg, DimColor, .30f) : RxSurface.TileBg);
                var result = RxLabel(chip, RxFlowResult(game.Outcome), 14f, win ? BoxBg : TextColor, true);
                var score = RxLabel(RxLine(tile, 25f), game.GoalsFor + "-" + game.GoalsAgainst, 14f, TextColor);
                if (_right) score.style.unityTextAlign = result.style.unityTextAlign =
                    new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            }
            var totals = RxLine(card, 28f);
            RxLabel(totals, RxFlowRecord(won, draw, n - won - draw), 16f, TextColor);
            RxLabel(totals, won * 3 + draw + "점", 16f, SeasonGold, true, .45f, true);
            RxBar(RxLine(card, 6f), (won * 3 + draw) / (3f * n), SeasonGold, 6f);
            A3GoalBars(card, games);
        }

        private void A3Start(VisualElement host, A3Race race)
        {
            var r = Rx.Cover.Total;
            A3Grid(host, (1.1f, p => A3Ribbon(p, race, false)), (1f, p => A3Recent(p)),
                (1f, p => A3Table(p, "승점 구성", new[] { "결과", "경기", "경기당", "승점" },
                    new[]
                    {
                        new[] { "승리", r.Won.ToString(), "3", (3 * r.Won).ToString() },
                        new[] { "무승부", r.Drawn.ToString(), "1", r.Drawn.ToString() },
                        new[] { "패배", r.Lost.ToString(), "0", "0" }
                    }, 3)));
            A3Grid(host, (1.18f, p => A3Standings(p, race, false)),
                (1f, p => { A3Fixtures(p, race, false); A3SeasonNotes(p); }),
                (1f, p =>
                {
                    if (race.Left is int left)
                    {
                        var card = RxCard(p, "리그 진행 상황", 0f, r.Played + " / " + (r.Played + left) + "경기");
                        RxBar(RxLine(card, 12f), r.Played / (float)(r.Played + left), SeasonGold, 12f);
                        RxLabel(RxLine(card, RxRow), left + "경기 남음", 16f, TextColor, true);
                    }
                    A3Venues(p);
                    A3CompactLeaders(p);
                }));
        }

        private void A3Home(VisualElement host)
        {
            var race = new A3Race(Rx);
            A3LeagueStats(host, race, true);
            A3TopGrades(host);
            A3MedalLine(host);
            if (!Rx.Data.SeasonComplete && Rx.Cover.Total?.Played is > 0 and <= 3)
            {
                A3Start(host, race);
                return;
            }
            bool final = Rx.Cover.Final;
            bool compact = A3Columns <= 2;
            // recap-a3-fit3 (PC check faa9c578: ch1 still had a big hole under the first two columns): the tall
            // race column is split, safety goes under the recent games, opponent tiers under the season line.
            bool over = final || Rx.Data.SeasonComplete;
            bool wide4 = A3Columns == 4;
            var halves = A3EndSeries(out var series, out var places) ? MidRecap.Halves(series, places) : null;
            if (halves is { } h)
            {
                // A finished season opens with its two halves. They carry home and away too, so those boxes and the
                // last games stay in chapter 2.
                A3Grid(host, (1.2f, p => A3Halves(p, h.First, h.Second)),
                    (compact ? 1.32f : 1.2f, p =>
                    {
                        A3Ribbon(p, race, false);
                        A3SeasonPath(p, true);
                        if (compact) A3EndForm(p); else if (wide4) A3OppTiers(p, race); else A3PointsMix(p, race);
                    }),
                    (1f, compact ? null : p => { A3EndForm(p); if (p.childCount == 0) A3Recent(p); if (wide4) { A3PointsMix(p, race); A3LastYear(p); } }));
            }
            else
            {
                A3Grid(host, (1.44f, p => { A3Ribbon(p, race, false); A3SeasonPath(p); if (wide4) A3OppTiers(p, race); }),
                    (1f, p => { A3Recent(p); if (!compact && !over) A3Safety(p, race); }),
                    (1f, compact ? null : p =>
                    {
                        if (over) A3Venues(p); else A3TargetCard(p, race);
                        // recap-a3-fit6 (PC 12-23: 승점 구성 box still mostly empty, no last-year data): the month-by-month
                        // run-in moves up here from row 2.
                        if (wide4) { A3PointsMix(p, race); A3LastYear(p); if (!over) A3MonthsAhead(p, race); }
                    }));
            }
            if (compact)
            {
                A3Grid(host,
                    (1f, p => { A3Standings(p, race, false); A3SeasonNotes(p); }),
                    (1f, p =>
                    {
                        if (final) A3CupLog(p, 4); else A3Fixtures(p, race, false);
                        A3CompactLeaders(p);
                    }));
                A3Grid(host, (1f, p => A3TargetCard(p, race)), (1f, A3Venues));
                return;
            }
            bool four = A3Columns == 4;
            A3Grid(host, (1.2f, p =>
                {
                    A3Standings(p, race, false);
                    // The monthly table of a finished season is in chapters 2 and 5 of a wide window.
                    if (halves == null || !four) A3LgMonths(p, four ? 10 : RxHeight >= 915 ? 7 : 5);
                }),
                (1.12f, p =>
                {
                    if (final) A3CupLog(p, 8); else A3Fixtures(p, race, false);
                    if (!over) A3Venues(p);
                    if (!four) A3OppTiers(p, race);
                    if (halves != null && !four) A3LastYear(p);
                    A3SeasonNotes(p);
                    // recap-a3-fit-v1: few league games left → cup results fill the column.
                    if (!final && race.Remaining.Length < 6) A3CupLog(p, four ? 6 : 4);
                }),
                (1f, p => { A3Leaders(p, false); if (!four) { A3Leaders(p, true); if (halves == null) A3PointsMix(p, race); } else A3PotmBoard(p); }),
                (1f, four ? p => { A3Leaders(p, true); if (over && !final) A3MonthsAhead(p, race); } : null));
        }

        private void A3League(VisualElement host)
        {
            var race = new A3Race(Rx);
            A3LeagueStats(host, race, false);
            // The report card makes the right side longer than the table, so two boxes go under the table then.
            bool over = (Rx.Cover.Final || Rx.Data.SeasonComplete) && A3Columns > 1;
            void Rest(VisualElement p)
            {
                A3CupLog(p, A3Columns == 4 ? 7 : 5);
                if (A3Columns == 4) A3LgMonths(p, 6);
                else A3Recent(p);
            }
            A3Grid(host, (1.55f, p => { A3Standings(p, race, true); if (over) Rest(p); }),
                (1f, p =>
                {
                    A3EndGrades(p);
                    A3Ribbon(p, race, true);
                    A3Ladder(p, race);
                    A3Venues(p);
                    A3OppTiers(p, race);
                    A3LastYear(p);
                    if (!over) Rest(p);
                }));
        }

        private void A3Calendar(VisualElement host, A3Race race, int offset, int take)
        {
            var games = race.Remaining.Skip(offset).Take(take).ToArray();
            if (games.Length == 0) return;
            if (_a3Rec != null)   // recap-draw-v6
            {
                A3RecAdd(host, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Days, Title = $"남은 일정  ·  {offset + 1}~{offset + games.Length}경기", Hint = race.CompleteTable ? "현재 순위 기준" : null,
                    Days = games.Select(m =>
                    {
                        race.Opponents.TryGetValue(m.Opponent, out var t);
                        return (m.Date?.ToString("MM.dd"), m.Opponent, RxFlowVenue(m), t != null ? t.Position + "위" : null,
                            t == null ? 2 : t.Position <= 6 ? 0 : t.Position <= 12 ? 1 : 2);
                    }).ToArray(),
                });
                return;
            }
            var card = RxCard(host, $"남은 일정  ·  {offset + 1}~{offset + games.Length}경기", 0f,
                race.CompleteTable ? "현재 순위 기준" : null);
            int across = A3Columns == 1 ? 5 : 7;
            for (int start = 0; start < games.Length; start += across)
            {
                var strip = RxLine(card, 0f, start == 0 ? 0f : RxGap);
                for (int j = start; j < Math.Min(start + across, games.Length); ++j)
                {
                    var m = games[j];
                    race.Opponents.TryGetValue(m.Opponent, out var t);
                    var day = RxStack(strip, 1f, j == start ? 0f : 5f);
                    var tone = t == null ? TitleBg : t.Position <= 6 ? SeasonGold :
                        t.Position <= 12 ? TextColor : Color.Lerp(DimColor, TitleBg, .42f);
                    day.style.borderTopWidth = new StyleFloat(RxUnit(4f));
                    day.style.borderTopColor = new StyleColor(tone);
                    void Text(string s, Color c, bool bold = false)
                    {
                        if (s == null) return;
                        var cell = RxLabel(RxLine(day, 21f), s, 14f, c, bold);
                        if (_right) cell.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                    }
                    Text(m.Date?.ToString("MM.dd"), DimColor);
                    var badge = RxLine(day, 32f);
                    badge.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                    A3Badge(badge, m.Opponent, 28f);
                    Text(RxFlowVenue(m), TextColor);
                    if (t != null) Text(t.Position + "위", t.Position <= 6 ? SeasonGold : TextColor, true);
                }
            }
        }

        private void A3Scenarios(VisualElement host, A3Race race)
        {
            var v = Rx.Cover;
            if (!race.CompleteTable || race.Left is not int left || left <= 0 ||
                v.Points is not int points || v.Total?.Played is not int played || played <= 0 ||
                race.Table.Any(t => !t.Points.HasValue || !(t.Record?.Played > 0) || t.Record.Played > played + left))
                return;
            var us = race.Table.First(t => t.IsOurs);
            if (us.Points != points || us.Record.Played != played) return;
            var rows = new[] { 1m, 1.5m, 2m }.Select(rate =>
            {
                decimal extra = rate * left;
                decimal total = points + extra;
                int position = 1 + race.Table.Count(t => !t.IsOurs &&
                    (decimal)t.Points.Value * (played + left) > total * t.Record.Played);
                return new[] { rate.ToString("0.0", CultureInfo.InvariantCulture) + "점",
                    extra.ToString("0.#", CultureInfo.InvariantCulture) + "점",
                    total.ToString("0.#", CultureInfo.InvariantCulture) + "점", position + "위권" };
            });
            A3Table(host, "다른 팀의 경기당 승점 유지 시",
                new[] { "경기당", "추가", "합계", "순위" }, rows, 3, weights: new[] { 1.12f, 1f, 1f, 1.1f });
        }

        private void A3MonthsAhead(VisualElement host, A3Race race)
        {
            if (race.Remaining.Length == 0 || race.Remaining.Any(m => !m.Date.HasValue)) return;
            var months = race.Remaining.GroupBy(m => m.Date.Value.ToString("yyyy.MM", CultureInfo.InvariantCulture))
                .Select(g => new[] { g.Key, g.Count().ToString(), g.Count(m => m.Home).ToString(),
                    g.Count(m => !m.Home).ToString(), g.All(m => race.Opponents.ContainsKey(m.Opponent)) ?
                    g.Count(m => race.Opponents[m.Opponent].Position <= 6).ToString() : null }).ToArray();
            A3Table(host, "월별 리그 일정", new[] { "월", "경기", "홈", "원정", "6위 이내" }, months, months.Length,
                weights: new[] { 1.6f, .84f, .68f, .85f, 1.23f });
        }

        private void A3CupDates(VisualElement host)
        {
            var d = Rx.Data;
            if (d.SeasonComplete || d.Unavailable.Contains("matches")) return;
            var games = d.Upcoming.Where(m => m != null && !m.Friendly && (!m.League || m.PlayOff) && A3LgKnown(m.Opponent))
                .OrderBy(m => m.Date ?? DateTime.MaxValue).ToArray();
            A3Table(host, "컵 대회와 플레이오프 일정", new[] { "상대", "날짜", "장소", "대회", "라운드" },
                games.Select(m => new[] { m.Opponent, m.Date?.ToString("MM.dd"), RxFlowVenue(m),
                    m.PlayOff ? "플레이오프" : m.Competition, m.Stage }), games.Length,
                weights: new[] { 2.6f, 1.2f, .85f, 2.5f, 1.4f }, prefix: (slot, i) => A3Badge(slot, games[i].Opponent));
        }

        private void A3Contracts(VisualElement host, PlayerSeason[] players)
        {
            A3Table(host, "6개월 안에 계약 만료", new[] { "선수", "출전", "종료일", "주급" },
                players.Select(p => new[] { p.Name, p.Appearances.ToString(), p.ContractEnd?.ToString("yy.MM.dd"),
                    !p.WageShown && p.WeeklyWage is double wage && double.IsFinite(wage) && wage >= 0 ?
                    BookFee(wage) : null }), players.Length, detail: "players",
                weights: new[] { 2.9f, .84f, 1.62f, 1.37f }, prefix: (slot, i) => A3PlayerFace(slot, players[i]));
        }

        private void A3Next(VisualElement host)
        {
            var race = new A3Race(Rx);
            var d = Rx.Data;
            var players = d.Date is not DateTime today || d.Unavailable.Contains("players") ? Array.Empty<PlayerSeason>() :
                d.Players.Where(p => p != null && A3LgKnown(p.Name) && !p.LoanedOut && p.LoanIn != true &&
                    !A3LgKnown(p.YouthTeam) && p.ContractEnd is DateTime end && end.Date >= today.Date &&
                    end.Date <= (today.Date > DateTime.MaxValue.AddMonths(-6) ? DateTime.MaxValue : today.Date.AddMonths(6)))
                    .OrderBy(p => p.ContractEnd).ThenByDescending(p => p.Minutes).ToArray();
            string count = players.Length > 0 ? players.Length + "명" : null;
            string due = players.FirstOrDefault()?.ContractEnd?.ToString("yyyy.MM.dd");
            if (d.SeasonComplete)
            {
                // recap-a3-fit3 (PC check faa9c578: three tiles showed the same £736.34K, '£ + K' beside 만/원):
                // FM's money, and a budget tile only when it says something the tile before it did not.
                var seen = new HashSet<string>();
                string Budget(double? value)
                {
                    if (d.Unavailable.Contains("finances") || value is not double n || !double.IsFinite(n) || n < 0) return null;
                    string text = A3Money(n);
                    return text != null && seen.Add(text) ? text : null;
                }
                A3Stats(host, ("계약 만료 예정", count, "6개월 이내"),
                    ("첫 계약 만료", due, players.FirstOrDefault()?.Name),
                    ("다음 이적 예산", Budget(d.TransferBudgetNext), null),
                    ("현재 주급", Budget(d.WeeklyWages), "주당"),
                    ("다음 주급 예산", Budget(d.WageBudgetNext), "주당"),
                    ("현재 주급 예산", Budget(d.WeeklyWageBudget), "주당"));
                var squad = d.Unavailable.Contains("players") ? Array.Empty<PlayerSeason>() :
                    d.Players.Where(p => p != null && A3LgKnown(p.Name) && !A3LgKnown(p.YouthTeam)).ToArray();
                // recap-a3-fit3: three columns that end near each other instead of one short list beside a tall one.
                A3Grid(host, (1.25f, p => { A3Contracts(p, players); A3ContractYears(p); }), (1f, p =>
                {
                    var outlook = Rx.Doc.Sections.Where(s => s.Id == "outlook").SelectMany(s => s.Blocks)
                        .OfType<Facts>().SelectMany(f => f.Items).Where(t => A3LgKnown(t.Label) && A3LgKnown(t.Value))
                        .Select(t => new[] { t.Label, t.Value });
                    // recap-a3-fit5: labels such as '출전 시간 가중 평균 나이' were cut; values are short.
                    A3Table(p, "다음 시즌", new[] { "항목", "내용" }, outlook, A3Rows, detail: "outlook",
                        weights: new[] { 2.2f, 1f });
                    var friends = d.Unavailable.Contains("matches") ? Array.Empty<MatchResult>() :
                        d.UpcomingFriendlies.Where(m => m != null && A3LgKnown(m.Opponent) &&
                            d.Date.HasValue && m.Date >= d.Date).OrderBy(m => m.Date).ToArray();
                    A3Table(p, "예정된 친선 경기", new[] { "상대", "날짜", "장소" },
                        friends.Select(m => new[] { m.Opponent, m.Date?.ToString("MM.dd"), RxFlowVenue(m) }),
                        friends.Length, prefix: (slot, i) => A3Badge(slot, friends[i].Opponent));
                    A3SeasonNotes(p);
                }), (1f, p => { A3SquadLines(p); A3AgeBands(p, squad); }));
                return;
            }

            var first = race.Remaining.FirstOrDefault();
            int? home = race.CompleteList ? race.Remaining.Count(m => m.Home) : null;
            A3Stats(host,
                ("남은 리그", race.Left is int left ? left + "경기" : null, race.Split),
                ("다음 상대", first?.Opponent, first?.Date?.ToString("MM.dd")),
                (race.AverageLabel, race.Average, "현재 순위 기준"),
                ("6위 이내 상대", race.Tough, null),
                (race.Target.Name, race.Gap, race.Hint),
                ("계약 만료 예정", count, due),
                ("남은 홈", home.HasValue ? home + "경기" : null, null),
                ("남은 원정", home.HasValue ? (race.Left - home) + "경기" : null, null));
            // recap-a3-fit3 (PC check faa9c578: ch7 still half empty with two games left): the next games are
            // cards at the top of the first column, above the full list; the race cards get their own column.
            var next = race.Remaining.Take(3).ToArray();
            if (race.Remaining.Length > 3)
                A3Grid(host, (1.15f, p => A3Calendar(p, race, 0, 7)), (1.15f, p => A3Calendar(p, race, 7, 7)),
                    (1f, p => { A3TargetCard(p, race); A3Safety(p, race); }));
            else
                A3Grid(host, (1.4f, p =>
                    {
                        foreach (var m in next) A3NextCard(p, race, m);
                        A3Fixtures(p, race, true);
                        A3CupDates(p);
                    }),
                    (1f, p => { A3TargetCard(p, race); A3Safety(p, race); }),
                    (1f, p => { A3MonthsAhead(p, race); A3Scenarios(p, race); }),
                    (1f, p => { A3Contracts(p, players); A3SquadLines(p); }));
            if (race.Remaining.Length <= 3)
            {
                // recap-a3-fit5 (PC check: with one game left the lower half of ch7 was empty): the summer ahead.
                var squad = d.Unavailable.Contains("players") ? Array.Empty<PlayerSeason>() :
                    d.Players.Where(p => p != null && A3LgKnown(p.Name) && !A3LgKnown(p.YouthTeam)).ToArray();
                A3Grid(host, (1.4f, A3ContractYears), (1f, p => A3AgeBands(p, squad)), (1f, A3LastYear), (1f, A3SeasonNotes));
            }
            if (race.Remaining.Length > 3)
                A3Grid(host, (1.4f, p => { foreach (var m in next) A3NextCard(p, race, m); A3Fixtures(p, race, true); A3CupDates(p); }),
                    (1f, p => { A3MonthsAhead(p, race); A3Scenarios(p, race); }),
                    (1f, p => { A3Contracts(p, players); A3SquadLines(p); }));
        }
    }
}
