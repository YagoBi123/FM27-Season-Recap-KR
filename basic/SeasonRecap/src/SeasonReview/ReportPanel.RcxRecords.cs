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
            else RxInspectRound();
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
                RxButton(footer, "흐름에서 보기", () => { _rxMatch = records.BiggestRound; RxInspectRound(); });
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

        // Keep all transactions on one native scroll page. Use only the report
        // snapshot; never derive a fee by parsing translated currency strings.
        private void RxMarketView(VisualElement host)
        {
            var blocks = Rx.Doc.Sections.Where(s => s.Id == "transfers").SelectMany(s => s.Blocks).ToArray();

            // xread-v1 (jacob 12-19 "더읽기편하게"): only the money tiles on top. The HERE WE GO / THANK YOU name tiles were cut
            // off ("Jaze Kabia, Armando Dobra, Nath…") and only repeated the tables below; they stay on the 이적 상세 page.
            var totals = blocks.OfType<Facts>().FirstOrDefault()?.Items.ToArray() ?? Array.Empty<(string Label, string Value)>();
            if (totals.Length > 0)
            {
                int most = Math.Max(1, Math.Min(6, (int)(RxWidth / (192f * Math.Max(1f, TextScale)))));
                int per = (totals.Length + (totals.Length + most - 1) / most - 1) / ((totals.Length + most - 1) / most);   // 6 → one row of 6, 7 → 4 + 3, never 5 + 1
                VisualElement band = null;
                for (int i = 0; i < totals.Length; i++)
                {
                    int at = i % per;
                    if (at == 0) band = RxLine(host, 0f, i == 0 ? 0f : RxGap);
                    var (label, value) = totals[i];
                    var card = RxCard(RxStack(band, 1f, at == 0 ? 0f : RxGap));
                    RxLabel(RxLine(card, RxLedgerHeight), label, 14f, DimColor);
                    RxLabel(RxLine(card, _rxGraphics ? RxRow + 7f : RxLedgerHeight + 3f), value,
                        _rxGraphics ? 21f : 16f, SeasonGold, true, 1f, true);
                }
            }
            string caption = null;
            int folded = 0, shown = 0;
            VisualElement last = null;
            foreach (var block in blocks)
            {
                if (block is Subheading heading) { caption = heading.Text; continue; }
                // xread-v1: the ledger's own foot note says what '남긴 돈' and '?' mean
                if (block is Note note && last != null && !string.IsNullOrWhiteSpace(note.Text))
                { RxLabel(RxLine(last, RxLedgerHeight, 4f), note.Text, 14f, DimColor); last = null; continue; }
                if (block is not Table t || t.Headers.Length == 0 || t.Rows.Count == 0) continue;
                var grid = last = RxCard(host, caption ?? "이적 장부", totals.Length > 0 || shown > 0 ? RxGap : 0f);
                caption = null;
                shown++;
                int count = t.Rows.Count;
                int limit = Math.Max(2, (int)(RxWidth / (125f * Math.Max(1f, TextScale))));
                // xread-v1: the 영입/방출 ledgers (window bands) are always one-line rows, so 방출 reads like 영입 and not as tall cards
                bool ledger = t.GroupRows.Count > 0;
                bool asCards = _rxGraphics && !ledger && count <= 16 && t.Headers.Length <= 6;
                bool numeric(int i) => t.Numeric != null && i < t.Numeric.Length && t.Numeric[i];
                bool hide(int i) => t.Headers[i]?.Replace(" ", "").Trim().ToUpperInvariant() is "CA" or "PA" or "CA/PA" or "현재능력" or "잠재능력" or "현재능력치" or "잠재능력치";
                var cols = Enumerable.Range(0, t.Headers.Length).Where(i => !hide(i)).ToArray();
                if (cols.Length == 0) { RxEmpty(grid); continue; }
                int lanes = Math.Max(1, Math.Min(3, (int)(RxWidth / (360f * Math.Max(1f, TextScale)))));
                VisualElement strip = null;
                int used = 0;
                var seen = new System.Collections.Generic.HashSet<string>(StringComparer.Ordinal);
                double max = t.Effects.Select(v => Math.Abs((double)v)).DefaultIfEmpty(0d).Max();
                for (int index = asCards ? 0 : -1; index < count; index++)
                {
                    bool header = index < 0;
                    var cells = header ? t.Headers : t.Rows[index];
                    if (!header && t.GroupRows.Contains(index))
                    {
                        RxLabel(RxLine(grid, RxLedgerHeight), string.Join("   ", cols.Select(col => cells.ElementAtOrDefault(col)).Where(v => !string.IsNullOrWhiteSpace(v))),
                            14f, SeasonGold, true);
                        used = 0;
                        continue;
                    }
                    if (!header && cells.Any(c => (c ?? "").Replace(" ", "") is "임대복귀" or "임대끝·돌아감" or "임대종료복귀"))
                    { folded++; continue; }
                    if (!header && !seen.Add(string.Join("\u001f", cells))) continue;
                    if (asCards)
                    {
                        if (used++ % lanes == 0) strip = RxLine(grid, 0f, 4f);
                        var box = RxStack(strip, 1f, 4f);
                        box.style.backgroundColor = new StyleColor(RxSurface.TileBg);
                        Pad(box, RxUnit(8f), RxUnit(5f));
                        if (t.Artwork.TryGetValue((index, cols[0]), out var portrait) &&
                            Picture(portrait, RxUnit(33f), RxUnit(33f)) is { } picture) box.Add(picture);
                        foreach (int col in cols)
                            if (col < cells.Length && !string.IsNullOrWhiteSpace(cells[col]))
                                RxPair(box, t.Headers[col], cells[col], col, numeric(col) ? SeasonGold : TextColor);
                    }
                    else
                    {
                        // A stacked record preserves all remaining fields on narrow layouts.
                        bool stack = cols.Length > limit;
                        if (stack && header) continue;
                        if (stack)
                        {
                            RxLabel(RxLine(grid, RxLedgerHeight, 4f), cells.ElementAtOrDefault(cols[0]), 14f, SeasonGold, true);
                            for (int col = 1; col < cols.Length; ++col)
                                RxPair(grid, t.Headers[cols[col]], cells.ElementAtOrDefault(cols[col]), col);
                            continue;
                        }
                        float compact = count > 16 ? (RxWide ? 25f : 21f) * Math.Max(1f, TextScale) : RxLedgerHeight;
                        var row = RxLedgerLine(grid, index, !header && index == t.HighlightRow, compact);
                        foreach (int col in cols)
                        {
                            bool num = numeric(col);
                            string text = cells.ElementAtOrDefault(col) ?? "–";
                            if (ledger) { LedgerCell(row, t, index, col, text, header, num); continue; }
                            RxLabel(row, text, 14f,
                                header ? DimColor : num ? SeasonGold : TextColor, !header && col == cols[0],
                                col == cols[0] ? 1.45f : 1f, num);
                        }
                    }
                    if (!header && index < t.Effects.Count && max > 0d && t.Effects[index] != 0)
                        RxBar(RxLine(asCards ? strip.ElementAt(strip.childCount - 1) : grid, 4f),
                            (float)(Math.Abs((double)t.Effects[index]) / max), SeasonGold, 3f);
                }
                RxDealScatter(host, t);
            }
            if (folded > 0) RxLabel(RxLine(host, RxRow), $"임대 복귀  ·  {folded}건", 14f, DimColor);
            if (shown == 0) RxEmpty(RxCard(host, "이적 장부", RxGap));
            RxDetailLink(host, "transfers", "이적 상세");
        }

        // xread-v1: who is the row (the player, bold) leads; the date steps back; gold only for money paid and the rating,
        // green for a sale that left money; '-', '?', 자유계약, 임대 are dim so the real numbers stand out.
        private void LedgerCell(VisualElement row, Table t, int index, int col, string text, bool header, bool num)
        {
            int n = t.Headers.Length;
            float weight = col == 0 ? .7f : col == 1 ? 1.7f : col == 2 ? 1.4f : col == 3 ? 1.05f : num ? (n == 6 ? 1.1f : .7f) : 1.3f;
            bool blank = text.Trim() is "-" or "–" or "?" or "";
            Color ink = header ? DimColor
                : blank || col == 0 ? DimColor
                : col == 3 ? (text.Any(char.IsDigit) ? SeasonGold : DimColor)
                : t.CellTones.TryGetValue((index, col), out var tone) && tone == "later" ? SeasonInk("good")
                : num && col == n - 1 ? SeasonGold
                : TextColor;
            RxLabel(row, text, !header && col == 1 ? 15f : 14f, ink, !header && (col == 1 || col == 3 && ink == SeasonGold), weight, num);
        }

        private void RxHonoursView(VisualElement host)
        {
            var top = RxLine(host);
            var left = RxStack(top, 1f);
            var right = RxTwoColumns ? RxStack(top, 1f, RxGap) : left;
            var shelves = Rx.Doc.Sections.SelectMany(s => s.Blocks).OfType<TrophyShelf>().ToArray();
            var trophy = RxCard(left, "트로피 · 각인 명판", 0f, Rx.Doc.Season);
            int at = 0;
            foreach (var shelf in shelves)
            {
                foreach (var name in shelf.Competitions)
                {
                    var row = RxLedgerLine(trophy, at++, false, _rxGraphics ? Math.Max(82f, RxRow * 2f) : RxLedgerHeight);
                    if (_rxGraphics && Rx.Doc.Artwork?.Trophy(name) is { } trophyArt &&
                        TrophyDisplay(trophyArt, RxUnit(58f), RxUnit(74f)) is { } image)
                        row.Add(image);
                    RxLabel(row, shelf.Caption(name), _rxGraphics ? 18f : 14f, SeasonGold, true, 1.65f);
                    RxLabel(row, Rx.Doc.Club, 14f, TextColor, true, 1f, true);
                }
            }
            if (at == 0) RxEmpty(trophy);
            var marks = Rx.Doc.Sections.SelectMany(s => s.Blocks).OfType<Keywords>().Where(k => k.Style == "stamp")
                .SelectMany(k => k.Items).Where(s => !string.IsNullOrWhiteSpace(s)).Distinct().ToArray();
            if (marks.Length > 0)
                foreach (var tag in marks) RxPair(trophy, "시즌 도장", tag, at++, SeasonGold);
            var awards = RxCard(right, "공식 수상", RxTwoColumns ? 0f : RxGap);
            at = 0;
            foreach (var award in Rx.Players.Official)
                RxPair(awards, award.Name, award.Recipient, at++, SeasonGold);
            if (at == 0) RxEmpty(awards);
            var leaders = RxCard(right, "구단 내 기록", RxGap, "공식전");
            at = 0;
            foreach (var entry in Rx.Players.Leaders)
            {
                var row = RxLedgerLine(leaders, at++);
                RxLabel(row, entry.Title, 14f, DimColor);
                RxLabel(row, entry.Name, 14f, TextColor, true, 1.6f);
                RxLabel(row, entry.Value, 14f, SeasonGold, true, .7f, true);
                if (entry.Player != null) RxAction(row, () => RxShowPlayer(entry.Player));
            }
            if (at == 0) RxEmpty(leaders);
            RxDetailLink(left, "awards", "수상 내역과 시즌 기록");
            if (Rx.Records.Any) RcxRecordsPage(RxStack(RxLine(host, 0f, RxGap)));
        }


        // Never join an arrival to a squad rating by id or a similar-looking name.
        // Only a single source table with explicit, comparable fee and rating fields qualifies.
        private void RxDealScatter(VisualElement host, Table table)
        {
            if (!_absolute || table.Rows.Count < 2) return;
            int fee = Array.FindIndex(table.Headers, h =>
                (h ?? "").Trim().ToLowerInvariant() is "이적료" or "fee" or "transfer fee");
            int rating = Array.FindIndex(table.Headers, h =>
                (h ?? "").Trim().ToLowerInvariant() is "평점" or "rating" or "av rat");
            if (fee < 0 || rating < 0) return;
            var values = new System.Collections.Generic.List<(double Fee, double Rating)>();
            string unit = null, largestLabel = null;
            double maximum = 0;
            var inv = System.Globalization.CultureInfo.InvariantCulture;
            const System.Globalization.NumberStyles style = System.Globalization.NumberStyles.AllowDecimalPoint;
            foreach (var cells in table.Rows)
            {
                if (cells.Length <= Math.Max(fee, rating)) continue;
                string raw = (cells[fee] ?? "").Trim().ToUpperInvariant();
                if (raw.Length == 0 || raw.Length > 30 || !double.TryParse(cells[rating], style, inv, out double score)
                    || !(score > 0 && score <= 10)) continue;
                string prefix = "£$€₩".Contains(raw[0]) ? raw.Substring(0, 1) : "";
                string number = raw.Substring(prefix.Length).Trim();
                if (number.Length == 0) continue;
                double factor = number[^1] switch { 'K' => 1000d, 'M' => 1000000d, 'B' => 1000000000d, _ => 1d };
                if (factor > 1) number = number.Substring(0, number.Length - 1);
                if (!double.TryParse(number, style, inv, out double amount) || !double.IsFinite(amount) || amount < 0) continue;
                amount *= factor;
                if (amount > 0)
                {
                    unit ??= prefix;
                    if (unit != prefix) return;
                }
                values.Add((amount, score));
                if (amount > maximum) { maximum = amount; largestLabel = raw; }
            }
            if (values.Count < 2 || maximum <= 0) return;
            double bottom = Math.Max(0, Math.Floor(values.Min(v => v.Rating) * 2) / 2 - .25);
            double top = Math.Min(10, Math.Ceiling(values.Max(v => v.Rating) * 2) / 2 + .25);
            var chart = RxCard(host, "이적료와 평점", RxGap, values.Count + "건");
            var graph = RxLine(chart, _rxGraphics ? 130f : 94f);
            graph.style.backgroundColor = new StyleColor(RxSurface.TabBg);
            foreach (var point in values)
            {
                var dot = new VisualElement { pickingMode = PickingMode.Ignore };
                dot.style.position = new StyleEnum<Position>(Position.Absolute);
                dot.style.left = new StyleLength(Length.Percent(2f + 95f * (float)(point.Fee / maximum)));
                dot.style.top = new StyleLength(Length.Percent(4f + 85f * (float)((top - point.Rating) / (top - bottom))));
                dot.style.width = dot.style.height = new StyleLength(RxUnit(7f));
                dot.style.backgroundColor = new StyleColor(SeasonGold);
                Round(dot, RxUnit(4f));
                graph.Add(dot);
            }
            RxPair(chart, "가로  0 ~ " + largestLabel, "세로  " + RxFlowRate(bottom) + " ~ " + RxFlowRate(top), 0);
        }

    }
}
