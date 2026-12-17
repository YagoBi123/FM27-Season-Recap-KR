using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    internal sealed partial class RecapRcx
    {
        private RecordView _records;
        internal RecordView Records => _records ??= BuildRecords(Doc, Flow);

        internal sealed record RecordMark(string Player, string Goal, string State, bool Near);
        internal sealed record RecordFact(string Title, string Holder, string Value);
        internal sealed record RecordRun(string Label, int First, int Last, int Count, int Ties);
        internal sealed record RecordWin(MatchResult Game, int Round);
        internal sealed record RecordGoals(string Label, int Scored, int Conceded);

        internal sealed class RecordView
        {
            internal MatchResult Biggest;
            internal int BiggestRound; // 1-based index in the same league series as Flow. Never for a cup.
            internal int CleanSheets, LeagueCount;
            internal RecordRun WinsRun, Unbeaten;
            internal readonly List<RecordRun> Runs = new();
            internal readonly List<RecordWin> Wins = new();
            internal readonly List<RecordGoals> Goals = new();
            internal readonly List<RecordMark> Marks = new();
            internal readonly List<RecordFact> Club = new();
            internal int Seasons;
            internal bool Any => LeagueCount > 0 || Biggest != null || Marks.Count > 0 || Club.Count > 0;
        }

        // Consume the report's own award blocks, including their order and the explicit "soon"
        // flag. Never infer a career total, a threshold or a date by parsing translated text.
        private static void RecordTables(ReportDocument doc, RecordView view)
        {
            foreach (var section in doc.Sections)
            {
                if (section == null) continue;
                string key = null;
                foreach (var block in section.Blocks)
                {
                    if (block is Subheading heading) { key = heading.Key; continue; }
                    if (block is Note) continue;
                    if (block is Table table && (key == "mile.title" || key == "details.clubrecords"))
                    {
                        for (int i = 0; i < table.Rows.Count; i++)
                        {
                            string[] cells = table.Rows[i];
                            if (cells == null || cells.Length < 3 || !RecordKnown(cells[0]) ||
                                !RecordKnown(cells[1]) || !RecordKnown(cells[2])) continue;
                            if (key == "mile.title" && view.Seasons > 1)
                            {
                                bool near = table.CellTones.TryGetValue((i, 2), out string tone) && tone == "soon";
                                view.Marks.Add(new RecordMark(cells[0], cells[1], cells[2], near));
                            }
                            else if (key == "details.clubrecords")
                                view.Club.Add(new RecordFact(cells[0], cells[1], cells[2]));
                        }
                    }
                    key = null;
                }
            }
        }

        private static bool RecordKnown(string value) =>
            !string.IsNullOrWhiteSpace(value) && value != "-" && value != "?" && value != "—";

        // The existing longest-run values remain authoritative. Locate their boundaries in
        // the league fixtures only. The last complete span wins a tie, as in the R2 preview.
        private static RecordRun RecordSpan(MatchResult[] games, string label, int length, Func<MatchResult, bool> test)
        {
            if (length <= 0) return null;
            int last = 0, count = 0, ties = 0, largest = 0;
            for (int i = 0; i < games.Length; i++)
            {
                count = test(games[i]) ? count + 1 : 0;
                largest = Math.Max(largest, count);
                if (count == length) { last = i + 1; ties++; }
            }
            // Partial snapshots can still carry the summary. Do not invent a range or a jump.
            return largest == length ? new RecordRun(label, last - length + 1, last, length, ties)
                : new RecordRun(label, 0, 0, length, 0);
        }

        private static RecordView BuildRecords(ReportDocument doc, FlowView flow)
        {
            var view = new RecordView();
            if (doc?.Data is not SeasonData data) return view;
            view.Seasons = 1 + data.PastPlayers.Count;
            RecordTables(doc, view);
            if (data.Unavailable.Contains("matches")) return view;
            if (data.BiggestWin is { Friendly: false, Outcome: 'W' } win && RecordKnown(win.Opponent))
                view.Biggest = win;
            var league = flow.Matches;
            if (league.Length == 0) return view;

            // The caller passes Flow.Matches in report order. Incomplete or mixed input cannot
            // be reindexed here without breaking selection in the flow page.
            if (league.Any(g => g == null || !g.League || g.Friendly || g.PlayOff)) return view;
            view.LeagueCount = league.Length;
            view.CleanSheets = league.Count(g => g.GoalsAgainst == 0);
            if (view.Biggest is { League: true, PlayOff: false })
                view.BiggestRound = Array.IndexOf(league, view.Biggest) + 1;
            view.Wins.AddRange(league.Select((g, i) => new RecordWin(g, i + 1))
                .Where(x => x.Game.Outcome == 'W' && RecordKnown(x.Game.Opponent))
                .OrderByDescending(x => x.Game.GoalsFor - x.Game.GoalsAgainst)
                .ThenByDescending(x => x.Game.GoalsFor).Take(6));

            view.WinsRun = RecordSpan(league, "연승", data.LongestWinningRun, g => g.Outcome == 'W');
            view.Unbeaten = RecordSpan(league, "무패", data.LongestUnbeatenRun, g => g.Outcome != 'L');
            void Span(RecordRun run)
            {
                if (run != null && run.First > 0) view.Runs.Add(run);
            }
            static bool Scored(MatchResult game) => game.GoalsFor > 0;
            static bool Clean(MatchResult game) => game.GoalsAgainst == 0;
            Span(RecordSpan(league, "연속 득점", SeasonDataBuilder.LongestRun(league, Scored), Scored));
            Span(view.Unbeaten);
            Span(view.WinsRun);
            Span(RecordSpan(league, "연속 무실점", SeasonDataBuilder.LongestRun(league, Clean), Clean));

            void AddGoals(string name, LeagueRecord record)
            {
                if (record?.Played > 0)
                    view.Goals.Add(new RecordGoals(name, record.GoalsFor, record.GoalsAgainst));
            }
            AddGoals("홈", data.Home ?? flow.Home);
            AddGoals("원정", data.Away ?? flow.Away);
            if (data.SeasonComplete && league.Length >= 2)
            {
                AddGoals("전반기", flow.First);
                AddGoals("후반기", flow.Second);
            }
            return view;
        }
    }
}
