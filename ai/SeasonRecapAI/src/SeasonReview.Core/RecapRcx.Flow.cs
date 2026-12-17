using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    internal sealed partial class RecapRcx
    {
        private FlowView _flow;
        internal FlowView Flow => _flow ??= new FlowView(Doc, Board, Strings);

        internal sealed record FlowStanding(string Team, int Position, LeagueRecord Record, int? Points, bool IsOurs);
        internal sealed record FlowMonth(int Year, int Month, int FirstRound, int LastRound,
            int Won, int Drawn, int Lost, int For, int Against, int Points, double Ppg, int Level)
        {
            internal int Count => Won + Drawn + Lost;
        }

        // A projection of one completed read. The original report owns the position mapping.
        internal sealed class FlowView
        {
            internal readonly MatchResult[] Matches;
            internal readonly ChartRound[] Rounds;
            internal readonly FlowMonth[] Months;
            internal readonly int[] KeyRounds;
            internal readonly int TurningRound;
            internal readonly bool HasPositions, Complete;
            internal readonly int Teams, PromotionEnd, PlayoffEnd;
            internal readonly int? OfficialPoints;
            internal readonly LeagueRecord Home, Away, First, Second;
            private readonly FlowStanding[] _table;
            internal int TableCount => _table.Length;
            internal bool Adjusted => Rounds.Length != 0 && OfficialPoints.HasValue &&
                OfficialPoints.Value != Rounds[^1].Points;

            internal FlowView(ReportDocument doc, RecapBoard board = null, Strings strings = null)
            {
                var d = doc?.Data;
                Complete = d?.SeasonComplete == true;
                bool IsMine(string name) => string.Equals(name, d?.Club, StringComparison.OrdinalIgnoreCase)
                    || string.Equals(name, d?.ClubLongName, StringComparison.OrdinalIgnoreCase);
                _table = d?.Standings?.Where(x => x.Position > 0 && !string.IsNullOrWhiteSpace(x.Team)
                        && x.Team != "?" && x.Team != "-")
                    .OrderBy(x => x.Position)
                    .Select(x => new FlowStanding(x.Team, x.Position.Value, x.Record,
                        x.Points ?? (IsMine(x.Team) ? d.PointsFromTable : null) ?? x.Record?.Points, IsMine(x.Team)))
                    .ToArray() ?? Array.Empty<FlowStanding>();
                OfficialPoints = d?.PointsFromTable ?? _table.FirstOrDefault(x => x.IsOurs)?.Points;

                // SeasonData already puts undated games last. Keep AddSeasonChart's exact order.
                Matches = d?.Matches == null || d.Unavailable?.Contains("matches") == true
                    ? Array.Empty<MatchResult>()
                    : d.Matches.Where(m => m != null && m.League && !m.Friendly && !m.PlayOff).ToArray();
                var blocks = doc?.Sections.SelectMany(s => s.Blocks);
                var chart = blocks?.OfType<SeasonChart>().FirstOrDefault(Aligned);
                // Board.Trend may itself have been imported from a rejected chart.
                bool mismatch = chart == null && blocks?.OfType<SeasonChart>().Any() == true;
                Rounds = chart?.Rounds.ToArray() ?? RecoverRounds(d, mismatch ? null : board, strings);
                HasPositions = Rounds.Count(r => r.Position > 0) >= 2;
                Teams = Math.Max(Math.Max(d?.LeagueSize ?? 0, chart?.Teams ?? 0),
                    Rounds.Select(r => r.Position ?? 0).DefaultIfEmpty().Max());

                // Only continuous official bands. Do not infer fates from a competition name.
                if (d?.TeamZones != null && Teams > 1)
                {
                    int last = 0;
                    foreach (var row in _table)
                    {
                        if (row.Position != last + 1 || row.Position > Teams / 2 ||
                            !d.TeamZones.TryGetValue(row.Team, out string zone)) break;
                        if (row.Position == 1 && zone == "champion") last = 1;
                        else if (PlayoffEnd == 0 && zone == "up") last = PromotionEnd = row.Position;
                        else if (PromotionEnd > 0 && zone == "playoff") last = PlayoffEnd = row.Position;
                        else break;
                    }
                }
                TurningRound = FindTurningRound(Rounds);
                KeyRounds = BuildKeys();
                Months = BuildMonths();
                Home = new LeagueRecord();
                Away = new LeagueRecord();
                First = new LeagueRecord();
                Second = new LeagueRecord();
                for (int i = 0; i < Matches.Length; i++)
                {
                    Accumulate(Matches[i].Home ? Home : Away, Matches[i]);
                    Accumulate(i < Matches.Length / 2 ? First : Second, Matches[i]);
                }
            }

            private bool Aligned(SeasonChart chart)
            {
                if (chart.Rounds.Count != Matches.Length) return false;
                for (int i = 0; i < Matches.Length; i++)
                {
                    var r = chart.Rounds[i];
                    if (r == null || r.Round != i + 1 || r.Outcome != Matches[i].Outcome ||
                        r.Position is <= 0) return false;
                }
                return true;
            }

            private ChartRound[] RecoverRounds(SeasonData d, RecapBoard board, Strings strings)
            {
                if (Matches.Length == 0) return Array.Empty<ChartRound>();
                int?[] pos = new int?[Matches.Length];
                if (board != null && board.Trend.Count > 0 && Matches.All(m => m.Date.HasValue))
                {
                    foreach (var p in board.Trend)
                        if (p.Round >= 1 && p.Round <= pos.Length && p.Position > 0) pos[p.Round - 1] = p.Position;
                }
                else if (d.PositionHistory?.Count > 0 || d.Details?.LeaguePositionHistory?.Count > 0)
                    pos = ReportBuilder.BoardPositions(d, strings, Matches.ToList());
                if (Complete && d.LeaguePosition > 0) pos[^1] = d.LeaguePosition;
                var record = new LeagueRecord();
                var rounds = new ChartRound[Matches.Length];
                for (int i = 0; i < Matches.Length; i++)
                {
                    var match = Matches[i];
                    Accumulate(record, match);
                    rounds[i] = new ChartRound(i + 1, record.Points, pos[i], match.Outcome, null);
                }
                return rounds;
            }

            private static void Accumulate(LeagueRecord record, MatchResult match)
            {
                record.Played++;
                if (match.Outcome == 'W') record.Won++;
                else if (match.Outcome == 'D') record.Drawn++;
                else record.Lost++;
                record.GoalsFor += match.GoalsFor;
                record.GoalsAgainst += match.GoalsAgainst;
            }

            // Earliest round of the final unbroken run at or above the closing position.
            // No inferred turn when an intermediate observation is missing.
            internal static int FindTurningRound(ChartRound[] rounds)
            {
                if (rounds.Length < 2 || rounds[^1].Position is not int target || target <= 0) return 0;
                for (int i = rounds.Length - 2; i >= 0; i--)
                {
                    if (rounds[i].Position is not int prior || prior <= 0 ||
                        rounds[i].Round + 1 != rounds[i + 1].Round) return 0;
                    if (prior > target) return rounds[i + 1].Round;
                }
                return 0;
            }

            internal FlowStanding[] Window(int top)
            {
                if (top <= 0) return Array.Empty<FlowStanding>();
                if (top >= _table.Length) return _table;
                int us = Array.FindIndex(_table, t => t.IsOurs);
                int first = us < top ? 0 : Math.Min(_table.Length - top, us - top / 2);
                return _table.Skip(first).Take(top).ToArray();
            }

            internal FlowMonth MonthFor(int round)
            {
                if (round < 1 || round > Matches.Length || Matches[round - 1].Date is not DateTime dt) return null;
                return Array.Find(Months, m => m.Year == dt.Year && m.Month == dt.Month);
            }

            private FlowMonth[] BuildMonths()
            {
                var months = ReportBuilder.SeasonMonths(Matches);
                var result = new FlowMonth[months.Count];
                for (int i = 0; i < months.Count; ++i)
                {
                    var month = months[i];
                    var r = new LeagueRecord();
                    foreach (var index in month.Rounds) Accumulate(r, Matches[index]);
                    var (ppg, level) = ReportBuilder.MonthlyPace(r.Points, r.Played);
                    result[i] = new FlowMonth(month.Year, month.Month, month.Rounds[0] + 1, month.Rounds[^1] + 1,
                        r.Won, r.Drawn, r.Lost, r.GoalsFor, r.GoalsAgainst, r.Points, ppg, level);
                }
                return result;
            }

            private int[] BuildKeys()
            {
                if (Matches.Length == 0) return Array.Empty<int>();
                var choices = new List<int>(6);
                void Add(int n)
                {
                    if (n > 0 && n <= Matches.Length && choices.Count < 6 && !choices.Contains(n)) choices.Add(n);
                }
                Add(TurningRound);
                Add(Matches.Length);
                int win = 0, loss = 0, run = 0, longest = 0, start = 0, worst = 0, best = 0;
                for (int i = 0; i < Matches.Length; i++)
                {
                    var match = Matches[i];
                    if (match.Outcome == 'W')
                    {
                        if (win == 0 || match.GoalsFor - match.GoalsAgainst >
                            Matches[win - 1].GoalsFor - Matches[win - 1].GoalsAgainst) win = i + 1;
                        if (++run > longest) { longest = run; start = i + 2 - run; }
                    }
                    else run = 0;
                    if (match.Outcome == 'L') loss = i + 1;
                    if (Rounds[i].Position is int p)
                    {
                        if (worst == 0 || p > Rounds[worst - 1].Position.Value) worst = i + 1;
                        if (best == 0 || p < Rounds[best - 1].Position.Value) best = i + 1;
                    }
                }
                Add(win);
                Add(loss);
                if (longest >= 2) Add(start);
                Add(worst);
                Add(best);
                Add(1);
                return choices.ToArray();
            }
        }
    }
}
