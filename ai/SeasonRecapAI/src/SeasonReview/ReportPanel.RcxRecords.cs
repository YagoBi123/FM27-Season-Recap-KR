using System;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private void RcxRecordsPage(VisualElement host)
        {
            var records = Rx.Records;
            if (!records.Any) return;
            var flow = Rx.Flow;
            bool inspect = RxWide && records.LeagueCount > 0;
            VisualElement main = host;
            if (inspect)
            {
                if (_rxMatch <= 0 || _rxMatch > records.LeagueCount)
                    _rxMatch = records.BiggestRound > 0 ? records.BiggestRound :
                        flow.TurningRound > 0 && flow.TurningRound <= records.LeagueCount
                            ? flow.TurningRound : records.LeagueCount;
                var split = RxLine(host);
                main = RxStack(split, 78f);
                var side = RxStack(split, 22f, RxGap);
                RxFlowDetail(side);
                if (records.LeagueCount > 1) RxFlowAround(side, RxGap);
                if (flow.Months.Length > 0 && flow.Matches[_rxMatch - 1].Date.HasValue)
                    RxFlowMonthDetail(side, RxGap);
            }

            bool band = records.LeagueCount > 0;
            if (band) RxRecordBand(main, records);

            bool best = records.Biggest != null;
            bool facts = records.Marks.Count > 0 || records.Club.Count > 0;
            if (best || facts)
            {
                var mid = RxLine(main, 0f, band ? RxGap : 0f);
                if (best) RxRecordBiggest(RxStack(mid, 39f), records);
                if (facts)
                {
                    bool wrap = best && RxSmall && RxWidth < 940f;
                    if (wrap) mid = RxLine(main, 0f, RxGap);
                    RxRecordMarks(RxStack(mid, 61f, best && !wrap ? RxGap : 0f), records);
                }
            }

            if (!RxSmall && (records.Wins.Count > 0 || records.Runs.Count > 0 || records.Goals.Count > 0))
            {
                var lower = RxLine(main, 0f, RxGap);
                bool first = true;
                VisualElement Next(float weight)
                {
                    var stack = RxStack(lower, weight, first ? 0f : RxGap);
                    first = false;
                    return stack;
                }
                if (records.Wins.Count > 0) RxRecordWins(Next(34f), records);
                if (records.Runs.Count > 0) RxRecordRanges(Next(38f), records);
                if (records.Goals.Count > 0) RxRecordGoals(Next(28f), records);
            }
            if (inspect && flow.Months.Length > 0) RxFlowMonths(main, RxGap);
        }

        private void RxRecordSelect(int round)
        {
            if (round <= 0 || round > Rx.Records.LeagueCount) return;
            _rxMatch = round;
            if (RxWide) RxRefresh();
            else RxOpen(1);
        }

        private float RxRecordText => RxWide ? 18f : RxSmall ? 14f : 16f;

        private void RxRecordBand(VisualElement parent, RecapRcx.RecordView records)
        {
            var band = RxLine(parent);
            bool first = true;
            VisualElement Cell(string title)
            {
                bool wrap = !first && RxSmall && RxWidth < 940f;
                if (wrap) band = RxLine(parent, 0f, RxGap);
                var col = RxStack(band, 1f, first || wrap ? 0f : RxGap);
                first = false;
                return RxCard(col, title, 0f, "리그");
            }
            void Big(VisualElement row, string v)
            {
                RxLabel(row, v, RxWide ? 33f : RxSmall ? 24f : 29f, TextColor, true, 0f);
            }
            void Run(RecapRcx.RecordRun run)
            {
                if (run == null) return;
                var card = Cell("최장 " + run.Label);
                var line = RxLine(card, RxRow + 15f);
                Big(line, run.Count + (run == records.WinsRun ? "연승" : "경기"));
                if (run.First <= 0) return;
                var games = Rx.Flow.Matches;
                int start = Math.Max(run.First, run.Last - (RxSmall ? 5 : 9));
                var strip = RxLine(RxStack(line, 1f, RxGap), RxRow);
                for (int i = start; i <= run.Last; i++)
                {
                    bool win = games[i - 1].Outcome == 'W';
                    var cell = RxStack(strip, 1f, 2f);
                    var tint = SeasonInk(win ? "good" : "neutral");
                    RxLabel(RxLine(cell, RxRow - 4f), win ? "승" : "무", RxRecordText, tint, true, 1f, true);
                    RxBar(RxLine(cell, 3f), 1f, tint, 3f);
                }
                var mark = RxLine(card, RxRow);
                string label = run.First == run.Last ? $"{run.First}번째 경기" : $"{run.First}~{run.Last}번째 경기";
                if (run.Ties > 1) label += $" · {run.Ties}회 중 최근";
                if (start > run.First) label += $" · 뒤 {run.Last - start + 1}경기 표시";
                RxLabel(mark, label, RxRecordText, DimColor);
                RxAction(card, () => RxRecordSelect(run.Last));
            }
            Run(records.Unbeaten);
            Run(records.WinsRun);
            var clean = Cell("무실점");
            var top = RxLine(clean, RxRow + 15f);
            Big(top, records.CleanSheets + "경기");
            float rate = records.CleanSheets / (float)records.LeagueCount;
            RxLabel(top, (rate * 100f).ToString("0.#", System.Globalization.CultureInfo.InvariantCulture) + "%",
                RxRecordText + 3f, SeasonInk("good"), true, 1f, true);
            var bottom = RxLine(clean, RxRow);
            RxLabel(bottom, $"총 {records.LeagueCount}경기 중", RxRecordText, DimColor);
            RxBar(bottom, rate, SeasonInk("good"), 6f);
        }

        private void RxRecordBiggest(VisualElement col, RecapRcx.RecordView records)
        {
            var game = records.Biggest;
            var card = RxCard(col, "최다 점수 차 승리", 0f, "공식전");
            var score = RxLine(card, RxRow * 2.1f);
            RxLabel(score, Rx.Data.Club ?? Rx.Doc.Club ?? "우리 팀", RxRecordText + 1f, TextColor, true);
            RxLabel(score, $"{game.GoalsFor} – {game.GoalsAgainst}", RxWide ? 37f : RxSmall ? 26f : 31f,
                SeasonGold, true, 0f);
            RxLabel(score, game.Opponent, RxRecordText + 1f, TextColor, true, 1f, true);

            string stage = game.PlayOff ? "플레이오프" : game.Stage;
            string context = string.Join(" · ", new[]
            {
                game.Date?.ToString("yyyy.MM.dd", System.Globalization.CultureInfo.InvariantCulture),
                game.Competition, stage, game.Home ? "홈" : "원정"
            }.Where(v => !string.IsNullOrWhiteSpace(v) && v != "-" && v != "?"));
            RxLabel(RxLine(card, RxRow), context, RxRecordText, DimColor);
            if (records.BiggestRound == 0 && !RxHasDetail("league")) return;
            var footer = RxLine(card, RxRow, RxGap * .5f);
            if (records.BiggestRound > 0)
            {
                RxLabel(footer, $"리그 {records.BiggestRound}번째 경기", RxRecordText, DimColor);
                RxButton(footer, "흐름에서 보기", () => { _rxMatch = records.BiggestRound; RxOpen(1); });
            }
            else
            {
                // ReportBuilder.League includes AddCupRuns even if the league table is missing.
                RxButton(footer, "대회별 성적 보기", () => RxDetail("league"), false, 1f);
            }
        }

        private void RxRecordMarks(VisualElement col, RecapRcx.RecordView records)
        {
            bool hasMarks = records.Marks.Count > 0;
            var card = RxCard(col, hasMarks ? "구단 통산 이정표" : "구단 기록", 0f,
                hasMarks ? $"저장된 {records.Seasons}시즌" : "공식 기록");
            void Line(string left, string mid, string end, bool heading, bool near = false)
            {
                var row = RxLine(card, heading ? RxRow - 3f : RxRow);
                if (heading) row.style.backgroundColor = new StyleColor(TileBg);
                float fs = heading ? 14f : RxRecordText;
                RxLabel(row, left, fs, heading ? DimColor : TextColor, !heading, 1.3f);
                RxLabel(row, mid, fs, heading ? DimColor : SeasonGold, !heading, 1.25f);
                RxLabel(row, end, fs, heading ? DimColor : near ? SeasonGold : TextColor, near, 1f, true);
            }

            int limit = RxSmall ? 4 : RxWide ? 6 : 5;
            if (hasMarks)
            {
                Line("선수", "기준 기록", "달성 여부", true);
                // Reserve at least one row for an imminent milestone when both kinds exist.
                int count = Math.Min(records.Marks.Count, limit);
                var near = records.Marks.FirstOrDefault(m => m.Near);
                for (int i = 0; i < count; i++)
                {
                    var mark = records.Marks[i];
                    if (i + 1 == count && !mark.Near && near != null) mark = near;
                    Line(mark.Player, mark.Goal, mark.State, false, mark.Near);
                }
            }
            else
            {
                Line("기록", "보유자", "기록값", true);
                foreach (var entry in records.Club.Take(limit))
                    Line(entry.Title, entry.Holder, entry.Value, false);
            }
            if (records.Marks.Count + records.Club.Count > limit || hasMarks && records.Club.Count > 0)
            {
                string id = RxHasDetail("awards") ? "awards" : "players";
                if (RxHasDetail(id)) RxButton(RxLine(card, RxRow, 5f), "기록 더 보기", () => RxDetail(id), false, 1f);
            }
        }

        private void RxRecordWins(VisualElement col, RecapRcx.RecordView records)
        {
            var card = RxCard(col, "점수 차가 컸던 승리", 0f, "리그");
            foreach (var win in records.Wins.Take(RxWide ? 6 : 5))
            {
                var row = RxLine(card, RxRow);
                bool picked = RxWide && _rxMatch == win.Round;
                if (picked) row.style.backgroundColor = new StyleColor(TileBg);
                RxLabel(row, $"{win.Round}번째", 14f, DimColor, false, .75f);
                RxLabel(row, win.Game.Opponent, RxRecordText, picked ? SeasonGold : TextColor, true, 1.65f);
                RxLabel(row, win.Game.Home ? "홈" : "원정", 14f, DimColor, false, .5f);
                RxLabel(row, $"{win.Game.GoalsFor}–{win.Game.GoalsAgainst}", RxRecordText, SeasonGold, true, .75f, true);
                RxAction(row, () => RxRecordSelect(win.Round));
            }
        }

        private void RxRecordRanges(VisualElement col, RecapRcx.RecordView records)
        {
            var card = RxCard(col, "연속 기록", 0f, "리그 · 동률 시 최근 구간");
            foreach (var run in records.Runs)
            {
                var row = RxLine(card, RxRow + 6f);
                RxLabel(row, run.Label, RxRecordText, TextColor, true, 1.25f);
                var scale = RxStack(row, 1.5f, 3f);
                var rail = RxLine(scale, 8f);
                rail.style.backgroundColor = new StyleColor(CardBorder);
                // Place the segment at its actual offset in the league schedule.
                if (run.First > 1) RxStack(rail, run.First - 1);
                var fill = RxStack(rail, run.Count);
                fill.style.height = new StyleLength(RxUnit(8f));
                fill.style.backgroundColor = new StyleColor(SeasonGold);
                if (run.Last < records.LeagueCount) RxStack(rail, records.LeagueCount - run.Last);
                RxLabel(row, run.Count == 1 ? $"{run.Last}번째" : $"{run.First}~{run.Last}번째",
                    14f, DimColor, false, 1.3f, true);
                RxLabel(row, $"{run.Count}경기", RxRecordText, SeasonGold, true, 1f, true);
                RxAction(row, () => RxRecordSelect(run.Last));
            }
        }

        private void RxRecordGoals(VisualElement col, RecapRcx.RecordView records)
        {
            var card = RxCard(col, "리그 득점과 실점", 0f, "득점 / 실점");
            int max = Math.Max(1, records.Goals.Max(g => Math.Max(g.Scored, g.Conceded)));
            foreach (var goals in records.Goals)
            {
                var row = RxLine(card, RxRow + 6f);
                RxLabel(row, goals.Label, RxRecordText, TextColor, true, 1f);
                var bars = RxStack(row, 1.65f, 4f);
                RxBar(RxLine(bars, 6f), goals.Scored / (float)max, SeasonInk("good"), 5f);
                RxBar(RxLine(bars, 6f, 3f), goals.Conceded / (float)max, SeasonInk("bad"), 5f);
                RxLabel(row, $"{goals.Scored} / {goals.Conceded}", RxRecordText, TextColor, true, 1.3f, true);
                int diff = goals.Scored - goals.Conceded;
                RxLabel(row, diff.ToString("+0;-0;0", System.Globalization.CultureInfo.InvariantCulture),
                    RxRecordText, SeasonInk(diff > 0 ? "good" : diff < 0 ? "bad" : "neutral"), true, .8f, true);
            }
        }
    }
}
