using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private bool _rxFlowPoints;
        private void RcxResetFlow() => _rxFlowPoints = false;
        private bool RxCoverRanks => Rx.Flow.HasPositions &&
            Rx.Flow.Rounds.Count(r => r.Position.HasValue) * 2 >= Rx.Flow.Rounds.Length;
        private int RxFlowSelection
        {
            get
            {
                var f = Rx.Flow;
                if (_rxMatch > 0 && _rxMatch <= f.Matches.Length) return _rxMatch;
                if (f.TurningRound > 0 && f.TurningRound <= Math.Min(f.Matches.Length, f.Rounds.Length) &&
                    (!f.HasPositions || f.Rounds[f.TurningRound - 1].Position.HasValue)) return f.TurningRound;
                // m10-fix (PC: '32번째 · 순위 미확인' at the right edge): default to the last round whose rank is known
                int last = f.Matches.Length;
                if (f.HasPositions)
                    for (int i = Math.Min(last, f.Rounds.Length); i >= 1; --i)
                        if (f.Rounds[i - 1].Position.HasValue) { last = i; break; }
                return last;
            }
        }
        private void RxFlowSelect(int round)
        {
            if (round < 1 || round > Rx.Flow.Matches.Length || _rxMatch == round) return;
            _rxMatch = round;
            RxRefresh();
        }

        private static string RxFlowRecord(int w, int d, int l) => $"{w}승 {d}무 {l}패";
        private static string RxFlowResult(char c) => c == 'W' ? "승" : c == 'D' ? "무" : "패";
        private static Color RxFlowInk(char c) => SeasonInk(c == 'W' ? "good" : c == 'D' ? "neutral" : "bad");
        private static string RxFlowVenue(MatchResult m) => m.Home ? "홈" : "원정";
        private static string RxFlowScore(MatchResult m) => $"{m.GoalsFor}–{m.GoalsAgainst}";
        private static string RxFlowRate(double value) => value.ToString("0.00", CultureInfo.InvariantCulture);
        private float RxFlowFont => RxWide ? 17f : 15f;

        private void RcxFlowPage(VisualElement host)
        {
            var f = Rx.Flow;
            if (f.Matches.Length == 0)
            {
                if (f.TableCount > 0) RxFlowTable(host, RxSmall ? 6 : RxWide ? 12 : 7);
                else RxLabel(RxLine(host, RxRow), "아직 표시할 리그 경기 기록이 없습니다.", 16f, DimColor);
                return;
            }

            VisualElement main = host;
            if (RxWide)
            {
                var frame = RxLine(host);
                main = RxStack(frame, 79);
                var side = RxStack(frame, 21, RxGap);
                RxFlowDetail(side);
                RxFlowMonthDetail(side, RxGap);
                RxFlowAround(side, RxGap);
            }

            if (f.Matches.Length > 1)
            {
                if (RxWide || RxSmall) RxFlowGraphCard(main);
                else
                {
                    var head = RxLine(main);
                    RxFlowGraphCard(RxStack(head, 70));
                    RxFlowDetail(RxStack(head, 30, RxGap));
                }
            }
            else if (!RxWide) RxFlowDetail(main);

            RxFlowMonths(main, RxGap);
            if (RxSmall)
            {
                // No right rail at this size. A narrow action exposes the larger table.
                if (f.TableCount > 0 && RxHasDetail("league")) RxButton(RxLine(main, RxRow, 4f), "리그 상세", () => RxDetail("league"));
                return;
            }

            var bottom = RxLine(main, 0f, RxGap);
            bool table = f.TableCount > 0;
            if (table) RxFlowTable(RxStack(bottom, 40), RxWide ? 12 : 7);
            RxFlowKeys(RxStack(bottom, 32, table ? RxGap : 0f));
            var split = RxStack(bottom, 28, RxGap);
            bool halves = RxWide && f.Complete && f.First.Played > 0 && f.Second.Played > 0;
            if (halves)
            {
                var periods = RxCard(split, "구간별 승점");
                RxFlowSplit(periods, "전반기", f.First);
                RxFlowSplit(periods, "후반기", f.Second);
            }
            var grounds = RxCard(split, "홈과 원정", halves ? RxGap : 0f);
            if (f.Home.Played > 0) RxFlowSplit(grounds, "홈", f.Home);
            if (f.Away.Played > 0) RxFlowSplit(grounds, "원정", f.Away);
        }

        private void RxFlowSplit(VisualElement parent, string title, LeagueRecord s)
        {
            var line = RxLine(parent, RxRow);
            RxLabel(line, title + " · " + s.Played + "경기", RxFlowFont, TextColor, true);
            RxLabel(line, s.Points + "점", RxFlowFont + 3f, SeasonGold, true, .65f, true);
            RxBar(RxLine(parent, 8f), s.Points / (s.Played * 3f), SeasonInk("good"));
            var sub = RxLine(parent, RxRow - 2f);
            RxLabel(sub, RxFlowRecord(s.Won, s.Drawn, s.Lost), 14f, DimColor);
            RxLabel(sub, $"득실 {s.GoalsFor}–{s.GoalsAgainst}", 14f, DimColor, false, 1f, true);
        }

        private void RxFlowGraphCard(VisualElement parent)
        {
            var f = Rx.Flow;
            bool points = !f.HasPositions || _rxFlowPoints;
            string hint = f.Adjusted ? "경기 결과 기준 · 공식 " + f.OfficialPoints + "점" : "리그 " + f.Rounds.Length + "경기";
            var card = RxCard(parent);
            var title = RxLine(card, RxRow);
            RxLabel(title, "시즌 흐름", RxFlowFont + 4f, TextColor, true, .6f);
            RxLabel(title, hint, 14f, DimColor, false, 1f, true);
            if (f.HasPositions)
            {
                RxButton(title, "순위", () => { if (_rxFlowPoints) { _rxFlowPoints = false; RxRefresh(); } }, !points);
                RxButton(title, "누적 승점", () => { if (!_rxFlowPoints) { _rxFlowPoints = true; RxRefresh(); } }, points);
            }
            else RxLabel(title, "   누적 승점", RxFlowFont, SeasonGold, true, 0f);

            RxFlowPlot(card, RxSmall ? 163f : RxWide ? 256f : 188f, 4f, true);
            RxFlowStrip(card, 1, f.Matches.Length, RxWidth * (RxSmall ? .94f : RxWide ? .74f : .64f));
            var foot = RxLine(card, RxRow - 1f, 3f);
            string guide = !points && f.PromotionEnd > 0
                ? "승격권 " + f.PromotionEnd + "위까지" +
                  (f.PlayoffEnd > 0 ? $"  ·  플레이오프 {f.PromotionEnd + 1}~{f.PlayoffEnd}위" : "")
                : "경기 순서대로 표시 · 결과를 누르면 상세 기록";
            RxLabel(foot, guide, 14f, DimColor, false, 2f);
            RxLabel(foot, RxFlowRecord(f.Home.Won + f.Away.Won, f.Home.Drawn + f.Away.Drawn, f.Home.Lost + f.Away.Lost),
                RxFlowFont, TextColor, true, 1f, true);
            if (RxSmall) RxFlowMatchHead(card, true);
        }

        // The artist takes immutable coordinates and colours, not the live panel or FM handles.
        // Position gaps are left empty. The strip and numerical summary also work without Painter2D.
        private void RxFlowPlot(VisualElement parent, float height, float top = 0f, bool selectableMetric = false)
        {
            var f = Rx.Flow;
            if (f.Rounds.Length < 2) return;
            int n = f.Rounds.Length, chosen = Math.Clamp(RxFlowSelection - 1, 0, f.Rounds.Length - 1);
            bool rank = selectableMetric ? f.HasPositions && !_rxFlowPoints : RxCoverRanks;
            int high = rank ? Math.Max(2, f.Teams) : Math.Max(3, f.Rounds[^1].Points);
            float[] values = new float[n];
            for (int i = 0; i < n; i++)
            {
                var r = f.Rounds[i];
                values[i] = rank ? r.Position is int pos ? (pos - 1f) / (high - 1f) : -1f : 1f - r.Points / (float)high;
            }
            float axisWidth = 39f, chartHeight = Math.Max(34f, height - 22f);
            var line = RxLine(parent, chartHeight, top);
            var axis = RxStack(line);
            RxFixed(axis, axisWidth);
            axis.style.height = new StyleLength(RxUnit(chartHeight));
            axis.style.justifyContent = new StyleEnum<Justify>(Justify.SpaceBetween);
            string unit = rank ? "위" : "점";
            RxLabel(RxLine(axis, 19f), (rank ? 1 : high) + unit, 14f, DimColor);
            RxLabel(RxLine(axis, 19f), (rank ? high : 0) + unit, 14f, DimColor);
            var plot = RxStack(line);
            plot.style.height = new StyleLength(RxUnit(chartHeight));

            Color stroke = SeasonGold, grid = CardBorder, good = SeasonInk("good");
            var wash = rank ? default(Color) : ChartWash(stroke);
            int up = rank ? f.PromotionEnd : 0, po = rank ? f.PlayoffEnd : 0;
            float px = RxUnit(1f);
            var group = _rxBinding;
            bool failed = false;
            void TextHistory()
            {
                if (group?.Retired == true) return;
                var trend = f.Rounds.Where(r => !rank || r.Position.HasValue).TakeLast(6)
                    .Select(r => (rank ? r.Position.Value : r.Points) + unit);
                RxLabel(RxLine(plot, chartHeight), string.Join("  →  ", trend), RxFlowFont, SeasonGold);
            }
            void OnFailure()
            {
                failed = true;
                // No visual tree changes during generateVisualContent. User commands win.
                if (group?.Retired == false && _rxPending == null) RxQueue(TextHistory);
            }
            bool registered = Try(() =>
            {
                var draw = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(
                    new Action<MeshGenerationContext>(ctx =>
                {
                    if (failed || group?.Retired == true) return;
                    try
                    {
                        var p = ctx.painter2D;
                        if (p == null) { OnFailure(); return; }
                        var rect = plot.contentRect;
                        float width = rect.width, h = rect.height - px * 18f;
                        if (!(width > 0f && h > 0f)) return;
                        float dx = width / n, y0 = px * 9f;
                        p.strokeColor = grid;
                        p.lineWidth = px;
                        p.BeginPath();
                        int guides = h >= 110f * px ? 4 : 2;
                        for (int j = 0; j <= guides; j++)
                        {
                            float y = y0 + h * j / guides;
                            p.MoveTo(new Vector2(0f, y)); p.LineTo(new Vector2(width, y));
                        }
                        p.Stroke();
                        if (up > 0)
                        {
                            float unitH = h / (high - 1f);
                            p.strokeColor = new Color(good.r, good.g, good.b, .18f);
                            p.lineWidth = unitH * up;
                            float y = y0 + unitH * (up - 1) * .5f;
                            p.BeginPath(); p.MoveTo(new Vector2(0f, y)); p.LineTo(new Vector2(width, y)); p.Stroke();
                            if (po > up)
                            {
                                p.strokeColor = new Color(good.r, good.g, good.b, .08f);
                                p.lineWidth = unitH * (po - up);
                                y = y0 + unitH * (up + po - 1) * .5f;
                                p.BeginPath(); p.MoveTo(new Vector2(0f, y)); p.LineTo(new Vector2(width, y)); p.Stroke();
                            }
                        }
                        p.strokeColor = new Color(stroke.r, stroke.g, stroke.b, .64f);
                        p.lineWidth = px;
                        float at = (chosen + .5f) * dx;
                        p.BeginPath(); p.MoveTo(new Vector2(at, 0f)); p.LineTo(new Vector2(at, rect.height)); p.Stroke();
                        ChartTrace(ctx, values, dx * .5f, dx, y0, h, px, stroke, wash, chosen);
                    }
                    catch (Exception) { OnFailure(); }
                }));
                plot.generateVisualContent = draw;
                _rxBinding?.Paints.Add(plot);
                RxKeep(draw);
            });
            if (!registered) TextHistory();
            Try(() =>
            {
                if (group == null) return;
                var upEvent = DelegateSupport.ConvertDelegate<EventCallback<PointerUpEvent>>(new Action<PointerUpEvent>(e =>
                {
                    if (group.Retired || !_open || e.button != 0) return;
                    var b = plot.worldBound;
                    if (!(b.width > 0f)) return;
                    int round = Math.Clamp(1 + (int)((e.position.x - b.x) * n / b.width), 1, n);
                    e.StopPropagation();
                    RxQueue(() => RxFlowSelect(round));
                }));
                plot.pickingMode = PickingMode.Position;
                plot.RegisterCallback(upEvent, TrickleDown.NoTrickleDown);
                group.Clicks.Add((plot, upEvent));
            });
            var tick = RxLine(parent, 22f);
            RxFixed(RxStack(tick), axisWidth);
            RxLabel(tick, "1R", 14f, DimColor);
            var picked = f.Rounds[chosen];
            string value = rank ? picked.Position is int position ? $" · {position}위" : " · 순위 미확인" : $" · {picked.Points}점";
            if (chosen > 0 && !RxSmall)
            {
                var previous = f.Rounds[chosen - 1];
                int? delta = rank ? previous.Position - picked.Position : picked.Points - previous.Points;
                if (delta.HasValue) value += rank
                    ? delta.Value.ToString("  ▲0;  ▼0;  –", CultureInfo.InvariantCulture)
                    : delta.Value.ToString("  +0점;  -0점;  +0점", CultureInfo.InvariantCulture);
            }
            RxLabel(tick, (chosen + 1) + "R" + value, 14f, SeasonGold, true, 0f);
            RxLabel(tick, n + "R", 14f, DimColor, false, 1f, true);
        }

        private void RxFlowStrip(VisualElement parent, int firstRound, int count, float width)
        {
            var f = Rx.Flow;
            bool aligned = firstRound == 1 && count == f.Matches.Length && count > 1;
            int perRow = Math.Max(1, (int)((width - (aligned ? 39f : 0f)) / (18f * Math.Max(TextScale, 1f))));
            int picked = RxFlowSelection;
            for (int i = 0; i < count; i += perRow)
            {
                var strip = RxLine(parent, RxRow, 3f);
                if (aligned && count <= perRow) RxFixed(RxStack(strip), 39f);
                for (int j = i; j < Math.Min(i + perRow, count); j++)
                {
                    int number = firstRound + j;
                    var result = f.Matches[number - 1].Outcome;
                    Color ink = RxFlowInk(result);
                    var cell = RxStack(strip, 1f, j == i ? 0f : 2f);
                    cell.style.backgroundColor = new StyleColor(number == picked ? SeasonGold : new Color(ink.r, ink.g, ink.b, .16f));
                    var glyph = RxLabel(RxLine(cell, RxRow), RxFlowResult(result), 14f,
                        number == picked ? BoxBg : ink, true);
                    if (_right) glyph.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                    RxAction(cell, () => RxFlowSelect(number));
                }
            }
        }

        private void RxFlowMatchHead(VisualElement card, bool compact)
        {
            int number = RxFlowSelection;
            var f = Rx.Flow;
            var g = f.Matches[number - 1];
            var r = f.Rounds[number - 1];
            string date = g.Date?.ToString("M.d", CultureInfo.InvariantCulture);
            string caption = $"{number}번째 경기" + (date == null ? "" : " · " + date) + " · " + RxFlowVenue(g);
            var row = RxLine(card, RxRow + (compact ? 4f : 0f), compact ? 3f : 0f);
            RxLabel(row, caption, RxFlowFont, SeasonGold, true);
            if (number > 1) RxButton(row, "이전", () => RxFlowSelect(number - 1));
            if (number < f.Matches.Length) RxButton(row, "다음", () => RxFlowSelect(number + 1));
            var score = compact ? row : RxLine(card, RxRow + 17f, 5f);
            RxLabel(score, Rx.Data.Club, RxFlowFont, TextColor, true, 1f, true);
            RxLabel(score, $"   {RxFlowScore(g)} {RxFlowResult(g.Outcome)}   ", compact ? 18f : 23f, RxFlowInk(g.Outcome), true, 0f);
            RxLabel(score, g.Opponent, RxFlowFont, TextColor, true);
            var data = compact ? row : RxLine(card, RxRow, 5f);
            if (r.Position is int pos)
            {
                int? change = number > 1 ? f.Rounds[number - 2].Position - pos : null;
                string delta = change.HasValue && change.Value != 0 ? " (" + change.Value.ToString("+0;-0;0", CultureInfo.InvariantCulture) + ")" : "";
                RxLabel(data, "리그 " + pos + "위" + delta, RxFlowFont, SeasonGold, true, 1f, compact);
            }
            RxLabel(data, "누적 " + r.Points + "점", RxFlowFont, TextColor, true, 1f, true);
        }

        private void RxFlowDetail(VisualElement parent, float top = 0f)
        {
            int number = RxFlowSelection;
            if (number < 1) return;
            var f = Rx.Flow;
            var card = RxCard(parent, "선택한 경기", top, "리그");
            RxFlowMatchHead(card, false);
            if (f.Adjusted)
                RxLabel(RxLine(card, RxRow), $"결과 합계 {f.Rounds[^1].Points}점 · 공식 승점 {f.OfficialPoints}점", 14f, DimColor);
            if (number == f.TurningRound && number > 1 && number <= f.Rounds.Length &&
                f.Rounds[number - 2].Position.HasValue && f.Rounds[number - 1].Position.HasValue)
                RxLabel(RxLine(card, RxRow), "순위 전환점 · " + f.Rounds[number - 2].Position + "위에서 " +
                    f.Rounds[number - 1].Position + "위로", RxFlowFont, SeasonGold);
            else if (!string.IsNullOrWhiteSpace(f.Matches[number - 1].Potm))
                RxLabel(RxLine(card, RxRow), "경기 최우수 선수 · " + f.Matches[number - 1].Potm, 14f, DimColor);
        }

        private void RxFlowMonthDetail(VisualElement parent, float top = 0f)
        {
            var month = Rx.Flow.MonthFor(RxFlowSelection);
            if (month == null) return;
            var card = RxCard(parent, month.Month + "월 리그 성적", top, month.Count + "경기");
            var title = RxLine(card, RxRow);
            RxLabel(title, RxFlowRecord(month.Won, month.Drawn, month.Lost), RxFlowFont, TextColor, true);
            RxLabel(title, "승점 " + month.Points, RxFlowFont, SeasonGold, true, .7f, true);
            RxFlowStrip(card, month.FirstRound, month.Count, RxWidth * .17f);
            var bottom = RxLine(card, RxRow, 5f);
            RxLabel(bottom, $"{month.For}득점 {month.Against}실점", RxFlowFont, DimColor);
            RxLabel(bottom, "경기당 승점 " + RxFlowRate(month.Ppg), RxFlowFont, SeasonInk("good"), true, 1f, true);
        }

        private void RxFlowKeys(VisualElement parent, int count = 6, float top = 0f)
        {
            var keys = Rx.Flow.KeyRounds;
            if (keys.Length == 0 || count <= 0) return;
            var card = RxCard(parent, "주요 경기", top, "리그");
            for (int i = 0; i < Math.Min(count, keys.Length); i++) RxFlowGameRow(card, keys[i]);
        }

        private void RxFlowAround(VisualElement parent, float top = 0f)
        {
            var f = Rx.Flow;
            if (f.Matches.Length < 2) return;
            var card = RxCard(parent, "전후 경기", top, "리그");
            int first = Math.Max(1, Math.Min(f.Matches.Length - 6, RxFlowSelection - 3));
            for (int i = first; i < first + 7 && i <= f.Matches.Length; i++) RxFlowGameRow(card, i);
        }

        private void RxFlowGameRow(VisualElement parent, int round)
        {
            var f = Rx.Flow;
            var g = f.Matches[round - 1];
            var r = f.Rounds[round - 1];
            bool picked = round == RxFlowSelection;
            var row = RxLine(parent, RxRow);
            if (picked) row.style.backgroundColor = new StyleColor(HighlightBg);
            RxLabel(row, $"{round}번째", 14f, picked ? SeasonGold : DimColor, false, .57f);
            RxLabel(row, g.Opponent, RxFlowFont, picked ? SeasonGold : TextColor, true, 1.7f);
            RxLabel(row, RxFlowVenue(g), 14f, DimColor, false, .45f);
            RxLabel(row, RxFlowScore(g) + " " + RxFlowResult(g.Outcome), RxFlowFont, RxFlowInk(g.Outcome), true, .87f, true);
            if (r.Position.HasValue) RxLabel(row, r.Position.Value + "위", 14f, DimColor, false, .6f, true);
            else RxLabel(row, r.Points + "점", 14f, DimColor, false, .6f, true);
            RxAction(row, () => RxFlowSelect(round));
        }

        private void RxFlowMonths(VisualElement parent, float top = 0f, float share = 0f)
        {
            var f = Rx.Flow;
            if (f.Months.Length == 0) return;
            var card = RxCard(parent, "월별 경기당 승점", top, "리그 경기 · 월을 누르면 마지막 경기로");
            // lt-one-v1: share > 0 = the card sits in a side column of that share of the width.
            int per = Math.Max(1, (int)(RxWidth * (share > 0f ? share * .92f : RxSmall ? .92f : RxWide ? .74f : .63f) /
                (96f * Math.Max(1f, TextScale))));
            var current = f.MonthFor(RxFlowSelection);
            for (int offset = 0; offset < f.Months.Length; offset += per)
            {
                var row = RxLine(card, 0f, offset == 0 ? 0f : 5f);
                for (int j = offset; j < Math.Min(offset + per, f.Months.Length); j++)
                {
                    var month = f.Months[j];
                    var cell = RxStack(row, 1f, j == offset ? 0f : 5f);
                    Color tone = month == current ? SeasonGold : SeasonInk("good");
                    cell.style.backgroundColor = new StyleColor(new Color(tone.r, tone.g, tone.b,
                        month == current ? .21f : .04f + month.Level * .055f));
                    Pad(cell, RxUnit(5f), RxUnit(3f));
                    var title = RxLine(cell, RxRow - 4f);
                    RxLabel(title, month.Month + "월", RxFlowFont, TextColor, true, 1f);
                    RxLabel(title, month.Count + "경기", 14f, DimColor, false, 1f, true);
                    RxLabel(RxLine(cell, RxRow), RxFlowRate(month.Ppg), RxWide ? 24f : 20f, tone, true);
                    RxLabel(RxLine(cell, RxRow - 4f), RxFlowRecord(month.Won, month.Drawn, month.Lost), 14f, TextColor);
                    RxAction(cell, () => RxFlowSelect(month.LastRound));
                }
            }
        }

        private void RxFlowTable(VisualElement parent, int count, float top = 0f)
        {
            var f = Rx.Flow;
            var rows = f.Window(count);
            if (rows.Length == 0) return;
            bool stats = rows.Any(r => r.Record != null);
            bool points = rows.Any(r => r.Points.HasValue);
            bool wdl = stats && !RxSmall && RxWidth > 1400;
            bool goals = stats && RxWide && RxWidth > 1930;
            var card = RxCard(parent, Rx.Data.ReadyForFinalReview ? "최종 순위표" : "리그 순위표", top,
                $"{rows[0].Position}~{rows[^1].Position}위");
            void Line(RecapRcx.FlowStanding s)
            {
                bool title = s == null, us = s?.IsOurs == true;
                var rec = s?.Record;
                var line = RxLine(card, RxWide ? 32f : RxSmall ? 23f : 28f);
                if (us || title) line.style.backgroundColor = new StyleColor(title ? TileBg : HighlightBg);
                Color color = us ? SeasonGold : title ? DimColor : TextColor;
                float size = title ? 14f : RxFlowFont;
                void Add(string v, float w = 1f, bool right = true, bool bold = false) =>
                    RxLabel(line, v, size, color, us || bold, w, right);
                Add(title ? "순위" : s.Position.ToString(), 1.05f, false);
                Add(title ? "구단" : s.Team, wdl ? 3.3f : 4.1f, false, true);
                if (stats) Add(title ? "경기" : rec?.Played.ToString());
                if (wdl)
                {
                    Add(title ? "승" : rec?.Won.ToString());
                    Add(title ? "무" : rec?.Drawn.ToString());
                    Add(title ? "패" : rec?.Lost.ToString());
                }
                if (goals)
                {
                    Add(title ? "득점" : rec?.GoalsFor.ToString());
                    Add(title ? "실점" : rec?.GoalsAgainst.ToString());
                }
                if (stats) Add(title ? "득실차" : rec == null ? "" :
                    (rec.GoalsFor - rec.GoalsAgainst).ToString("+0;-0;0", CultureInfo.InvariantCulture), 1.45f);
                if (points) Add(title ? "승점" : s.Points?.ToString(), 1.1f, true, true);
            }
            Line(null);
            foreach (var standing in rows) Line(standing);
        }

        private void RxInspectRound()
        {
            _rxFlowDetails = true;
            if (_rxIndex == 1) { RxRefresh(); return; }
            RxDrop(1);
            RxOpen(1);
        }

        private void RxLeagueView(VisualElement host)
        {
            var f = Rx.Flow;
            var nav = RxLine(host, RxRow);
            RxLabel(nav, Rx.Data.ReadyForFinalReview ? "최종 순위표" : "리그 순위표", 17f, TextColor, true);
            if (f.Matches.Length > 0)
                RxButton(nav, _rxFlowDetails ? "순위표로" : "경기별 흐름", () =>
                {
                    _rxFlowDetails = !_rxFlowDetails;
                    RxRefresh();
                }, _rxFlowDetails);
            if (RxHasDetail("league")) RxButton(nav, "리그 상세", () => RxDetail("league"));
            if (_rxFlowDetails && f.Matches.Length > 0)
            {
                RcxFlowPage(host);
                return;
            }
            var rows = f.TableCount > 0 ? f.Window(f.TableCount) : Array.Empty<RecapRcx.FlowStanding>();
            // lt-one-v1 (jacob 12-18 '왜 두줄로나와' + '한줄로하고 얘들을 오른쪽에'): one table on the left in both looks;
            //   대회별 성적 · 홈과 원정 · 월별 · 선택한 경기 go to the right column (graphics look used to split 1~12 / 13~24).
            const bool paired = false;
            bool side = RxTwoColumns && rows.Length > 0;
            var frame = RxLine(host, 0f, RxGap);
            var main = RxStack(frame, 1.9f);
            var more = side ? RxStack(frame, 1f, RxGap) : host;
            var source = Rx.Doc.Sections.Where(s => s.Id == "league" || s.Id == "now")
                .SelectMany(s => s.Blocks).OfType<Table>().FirstOrDefault(t =>
                    t.Rows.Count == rows.Length && t.RowZones.Any() && rows.Length > 0 &&
                    t.Rows[0].Contains(rows[0].Team) && t.Rows[^1].Contains(rows[^1].Team));
            bool wide = RxWidth / Math.Max(1f, TextScale) >= (paired ? 984f : side ? 895f : 525f);
            bool records = rows.Any(s => s.Record != null);
            int half = paired ? (rows.Length + 1) / 2 : rows.Length;
            for (int part = 0; rows.Length > 0 && part < (paired ? 2 : 1); part++)
            {
                int begin = part * half, end = Math.Min(rows.Length, begin + half);
                var lane = part == 0 ? main : RxStack(frame, 1.9f, RxGap);
                var card = RxCard(lane, Rx.Cover.League ?? "리그", 0f,
                    $"{rows[begin].Position}~{rows[end - 1].Position}위");
                for (int i = begin - 1; i < end; ++i)
                {
                    bool header = i < begin;
                    var s = header ? null : rows[i];
                    var r = s?.Record;
                    bool mine = s?.IsOurs == true;
                    var row = RxLedgerLine(card, i - begin, mine);
                    if (!header && !mine)
                    {
                        string zone = null;
                        if (source != null && source.Rows[i].Contains(s.Team) &&
                            source.RowZones.TryGetValue(i, out var supplied)) zone = Convert.ToString(supplied, CultureInfo.InvariantCulture);
                        bool promotion = s.Position <= f.PromotionEnd || zone is "up" or "champion";
                        bool playoff = s.Position <= f.PlayoffEnd || zone == "playoff";
                        if (promotion || playoff || zone == "down")
                            row.style.backgroundColor = new StyleColor(Color.Lerp(RxSurface.TitleBg,
                                SeasonInk(zone == "down" ? "bad" : "good"), promotion || zone == "down" ? .16f : .07f));
                    }
                    void Cell(string label, string value, float weight, bool right = true, bool key = false) =>
                        RxLabel(row, header ? label : value ?? "–", 14f, header ? DimColor : mine ? SeasonGold :
                            TextColor, mine || key, weight, right);
                    Cell("순위", s?.Position.ToString(), .85f, false);
                    Cell("구단", s?.Team, 3.9f, false, true);
                    if (records)
                    {
                        Cell("경기", r?.Played.ToString(), .85f);
                        if (wide)
                        {
                            Cell("승", r?.Won.ToString(), .8f);
                            Cell("무", r?.Drawn.ToString(), .8f);
                            Cell("패", r?.Lost.ToString(), .8f);
                        }
                        Cell("득실차", r == null ? null : (r.GoalsFor - r.GoalsAgainst).ToString("+0;-0;0", CultureInfo.InvariantCulture), 1.25f);
                    }
                    Cell("승점", s?.Points?.ToString(), 1.05f, true, true);
                }
            }
            var v = Rx.Cover;
            if (v.Competitions.Length > 0 || v.Total != null)
                RxCoverResults(RxStack(RxLine(more, 0f, side ? 0f : RxGap)), v);
            if (v.Home != null || v.Away != null) RxCoverSites(RxStack(RxLine(more, 0f, RxGap)), v);
            // lt-one-v1b (Fable S-1): months + selected game join the right column only when it is ≥ ~400 px wide.
            bool roomy = side && RxWidth / Math.Max(1f, TextScale) >= 1150f;
            if (f.Months.Length > 0) RxFlowMonths(roomy ? more : host, RxGap, roomy ? 1f / 2.9f : 0f);
            if (f.Matches.Length > 0) RxFlowDetail(roomy ? more : host, RxGap);
        }


        private void BookLeague(VisualElement host)
        {
            var f = Rx.Flow;
            if (_rxFlowDetails || f.TableCount == 0)
            {
                RxLeagueView(host);
                if (f.TableCount == 0 && f.Matches.Length == 0)
                {
                    RxHomeText(host, "확인된 리그 순위표가 없습니다.", DimColor);
                    BookGames(host, 5 + BookMore, RxGap);
                }
                return;
            }
            var standings = f.Window(f.TableCount);
            bool paired = BookWidth >= 930f && standings.Length > 16 && RxHeight < standings.Length * RxLedgerHeight + 110f;
            var frame = RxLine(host);
            // Use the chapter viewport, never a fixed pixel height. Keep small pages scrollable.
            bool fill = RxFillPage(host, frame);
            var left = RxStack(frame, 1.22f);
            bool split = RxTwoColumns && (Rx.Data.Home?.Played > 0 || Rx.Data.Away?.Played > 0 ||
                Rx.Data.Upcoming.Count > 0 || Rx.Data.Matches.Any(m => !m.Friendly));
            var side = split ? RxStack(frame, 1f, RxGap) : left;
            var grid = RxCard(left, Rx.Data.ReadyForFinalReview ? "리그 최종 순위" : "리그 전체 순위", 0f,
                standings.Length + "팀   /   " + Rx.Data.Division);
            var lanes = RxLine(grid);
            if (fill)
            {
                grid.style.flexGrow = new StyleFloat(1f);
                lanes.style.flexGrow = new StyleFloat(1f);
                lanes.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            }
            int count = paired ? (standings.Length + 1) / 2 : standings.Length;
            int ceiling = Math.Max(1, standings.Max(q => q.Points ?? 0));
            var zones = Rx.Doc.Sections.Where(q => q.Id == "league" || q.Id == "now")
                .SelectMany(q => q.Blocks).OfType<Table>().FirstOrDefault(t => t.Rows.Count == standings.Length && t.RowZones.Any());
            for (int col = 0; col < (paired ? 2 : 1); col++)
            {
                var lane = RxStack(lanes, 1f, col == 0 ? 0f : RxGap);
                for (int k = -1; k < count && k + count * col < standings.Length; k++)
                {
                    int ix = k + col * count;
                    var q = k < 0 ? null : standings[ix];
                    bool mine = q?.IsOurs == true;
                    var row = RxLedgerLine(lane, k, mine);
                    if (fill && k >= 0) RxGrowRow(row);
                    string zone = q != null && zones != null && zones.Rows[ix].Contains(q.Team) &&
                        zones.RowZones.TryGetValue(ix, out var mark) ? Convert.ToString(mark) : null;
                    Color ink = mine ? SeasonGold : k < 0 ? DimColor : TextColor;
                    if (q != null && (zone is "down" or "champion" or "playoff" or "up" || mine || q.Position <= f.PlayoffEnd))
                    {
                        row.style.borderLeftColor = new StyleColor(mine ? SeasonGold : zone == "down" ? SeasonInk("bad")
                            : q.Position <= f.PromotionEnd || zone is "up" or "champion" ? SeasonInk("good") : DimColor);
                        row.style.borderLeftWidth = new StyleFloat(RxUnit(3f));
                    }
                    BookCell(row, k < 0 ? "순위" : q.Position.ToString(), .82f, false, ink);
                    BookCell(row, k < 0 ? "구단" : q.Team, 3.35f, false, ink, true);
                    BookCell(row, k < 0 ? "경기" : q.Record?.Played.ToString(), .95f, true, DimColor);
                    if (!paired && BookWidth > 730f)
                    {
                        BookCell(row, k < 0 ? "승" : q.Record?.Won.ToString(), .7f, true, ink);
                        BookCell(row, k < 0 ? "무" : q.Record?.Drawn.ToString(), .7f, true, ink);
                        BookCell(row, k < 0 ? "패" : q.Record?.Lost.ToString(), .7f, true, ink);
                        if (BookWidth >= 1210f)
                        {
                            BookCell(row, k < 0 ? "득" : q.Record?.GoalsFor.ToString(), .76f, true, ink);
                            BookCell(row, k < 0 ? "실" : q.Record?.GoalsAgainst.ToString(), .76f, true, ink);
                        }
                        BookCell(row, k < 0 ? "득실차" : (q.Record?.GoalsFor - q.Record?.GoalsAgainst)?.ToString(), 1.25f, true, ink);
                    }
                    var meter = RxStack(row, 1.2f, 5f);
                    if (q?.Points is int pts) RxBar(RxLine(meter, 6f), pts / (float)ceiling, mine ? SeasonGold : DimColor);
                    BookCell(row, k < 0 ? "승점" : q.Points?.ToString(), .95f, true, ink, true);
                }
            }
            var info = RxLine(RxCard(left, null, RxGap), 44f);
            if (Rx.Data.LeaguePosition is int rank) BookValue(info, rank + "위");
            if (f.PromotionEnd > 0) BookCell(info, "승격권 " + f.PromotionEnd + "위까지", 1.3f, false, SeasonInk("good"));
            if (f.PlayoffEnd > 0) BookCell(info, "PO " + f.PlayoffEnd + "위까지", 1f);
            if (f.Matches.Length > 0) RxButton(info, "경기별 흐름 ›", RxInspectRound);
            var home = Rx.Data.Home; var away = Rx.Data.Away;
            if (home?.Played > 0 || away?.Played > 0)
            {
                var sides = RxLine(side, 0f, RxTwoColumns ? 0f : RxGap);
                void Venue(string tag, LeagueRecord rec)
                {
                    if (rec == null || rec.Played == 0) return;
                    var card = RxCard(RxStack(sides, 1f, sides.childCount == 0 ? 0f : RxGap), tag, 0f, rec.Played + "경기");
                    BookCell(RxLine(card, RxLedgerHeight), RxFlowRecord(rec.Won, rec.Drawn, rec.Lost), 1f, false, TextColor, true);
                    BookCell(RxLine(card, RxLedgerHeight), $"{rec.GoalsFor}득점   {rec.GoalsAgainst}실점", 1f, false, DimColor);
                    RxCoverBand(card, rec);
                }
                Venue("리그 홈", home); Venue("리그 원정", away);
            }
            var cupMatches = Rx.Data.Matches.Where(g => !g.League && !g.Friendly && !g.PlayOff).OrderBy(g => g.Date).ToArray();
            if (cupMatches.Length > 0)
            {
                var runs = RxCard(side, "대회 진행", RxGap, "최근 경기 결과");
                foreach (var group in cupMatches.GroupBy(m => m.Competition))
                {
                    var row = RxLedgerLine(runs, runs.childCount);
                    BookCell(row, group.Key, 2f, false, TextColor, true);
                    var chips = RxStack(row, 1.5f);
                    var strip = RxLine(chips, RxLedgerHeight);
                    foreach (var game in group.TakeLast(5))
                        BookCell(strip, RxFlowResult(game.Outcome), 1f, true, RxFlowInk(game.Outcome), true);
                    BookCell(row, group.Count() + "경기", 1f, true, DimColor);
                }
                var log = RxCard(side, "컵 대회 경기", RxGap, "우리 팀 득점 먼저");
                int i = 0;
                foreach (var game in cupMatches.TakeLast(5 + BookMore))
                {
                    var row = RxLedgerLine(log, i++);
                    BookCell(row, game.Date?.ToString("MM.dd"), .85f, false, DimColor);
                    BookCell(row, game.Competition, 1.6f);
                    BookCell(row, game.Opponent, 1.75f, false, TextColor, true);
                    BookCell(row, game.PenaltyWin ? "승부차기 승" : game.PenaltyLoss ? "승부차기 패" : game.Stage, 1.3f, true, DimColor);
                    BookCell(row, RxFlowScore(game), .95f, true, RxFlowInk(game.Outcome), true);
                }
            }
            if (cupMatches.Length == 0 || BookMore >= 2) BookGames(side, 4 + BookMore, RxGap);
            // Reserve headings and navigation before using spare rows for actual league results.
            if (fill && split)
            {
                int cupRows = cupMatches.Length == 0 ? 0 :
                    4 + cupMatches.Select(m => m.Competition).Distinct().Count() + Math.Min(cupMatches.Length, 5 + BookMore);
                int games = cupMatches.Length == 0 || BookMore >= 2
                    ? Math.Min(4 + BookMore, Rx.Data.Upcoming.Count > 0 ? Rx.Data.Upcoming.Count : Rx.Data.Matches.Count(g => !g.Friendly)) : 0;
                int available = (int)(RxHeight / RxLedgerHeight) - cupRows - games - 14;
                if (available >= 2 && f.KeyRounds.Length > 0)
                    RxFlowKeys(side, Math.Min(available, 8), RxGap);
                if (f.Matches.Length > 0 && count < 12 && RxHeight > 24f * RxLedgerHeight)
                    RxFlowDetail(left, RxGap);
            }
            if (BookMore >= 4 && f.Months.Length > 0) RxFlowMonths(left, RxGap, .53f);
            RxDetailLink(side, "league", "대회 상세");
        }

        // Journal rows are completed seasons. PositionHistory and RecapMonths belong
        // to the open season only and cannot reconstruct last year's matching round.
        private sealed class RxComparisonSeason
        {
            internal string Season, Division;
            internal int? Rank, Points, Games, Won, Drawn, Lost, Scored, Conceded;
            internal bool Current;
        }

        private static string RxComparisonText(string value) =>
            value?.Replace('<', '‹').Replace('>', '›').Replace('\r', ' ').Replace('\n', ' ').Trim();

        private void BookSeasonComparison(VisualElement host)
        {
            var d = Rx.Data;
            bool final = d.ReadyForFinalReview;
            bool started = d.CompetitiveMatches > 0 || d.Total?.Played > 0 || d.Matches.Any(m => !m.Friendly);
            void Note(string text) => RxLabel(RxLine(host, RxRow), text, 13f, DimColor);
            if (string.IsNullOrWhiteSpace(d.Club) || string.IsNullOrWhiteSpace(d.Season))
            {
                Note("구단과 시즌을 확인한 뒤 비교할 수 있습니다.");
                return;
            }

            // Keep journal order (oldest first). A linked save can repeat the
            // same club/season. Ambiguous seasons cannot supply either column.
            var past = d.CareerJournal.Where(j => j != null && j.Club == d.Club &&
                (!j.ClubId.HasValue || !d.ClubArtworkId.HasValue || j.ClubId == d.ClubArtworkId) &&
                !string.IsNullOrWhiteSpace(j.Season) && j.Season != d.Season)
                .GroupBy(j => j.Season, StringComparer.Ordinal).ToArray();
            var finished = past.Where(g => g.Count() == 1).Select(g => g.First()).Select(j =>
                new RxComparisonSeason
                {
                    Season = j.Season, Division = j.Division, Rank = j.Position > 0 ? j.Position : null,
                    Points = j.Points, Games = j.Played, Won = j.Won, Drawn = j.Drawn, Lost = j.Lost,
                    Scored = j.GoalsFor, Conceded = j.GoalsAgainst
                }).ToList();
            if (past.Length == 0)
            {
                // The club's own final reviews can outlive its journal. Only use
                // their known season keys; never infer a table from player totals.
                foreach (var group in d.PastSeasons.Where(s => !string.IsNullOrWhiteSpace(s.Season) &&
                    s.Season != d.Season).GroupBy(s => s.Season, StringComparer.Ordinal).Reverse())
                    if (group.Count() == 1)
                    {
                        var s = group.First();   // Fable S-4: the club's own snapshot carries its league record too
                        bool played = s.Played > 0;
                        finished.Add(new RxComparisonSeason
                        {
                            Season = group.Key, Division = s.Division, Rank = s.Position > 0 ? s.Position : null,
                            Points = played ? s.Points : null, Games = played ? s.Played : null,
                            Won = played ? s.Won : null, Drawn = played ? s.Drawn : null, Lost = played ? s.Lost : null,
                            Scored = played ? s.GoalsFor : null, Conceded = played ? s.GoalsAgainst : null
                        });
                    }
            }
            var total = d.Total;
            // m9-fix (PC 2560: first season = one line on a blank page): with no past season, show this season's own
            // record so the page still says something; the comparison columns appear once a season is confirmed.
            bool alone = finished.Count == 0;
            if (alone)
            {
                if (!final && !started) { Note("개막 전입니다. 지난 시즌 기록이 없습니다."); return; }
                finished.Add(new RxComparisonSeason
                {
                    Current = true, Season = d.Season, Division = d.Division,
                    Rank = d.LeaguePosition > 0 ? d.LeaguePosition : null,
                    Points = d.PointsFromTable ?? total?.Points, Games = total?.Played, Won = total?.Won,
                    Drawn = total?.Drawn, Lost = total?.Lost, Scored = total?.GoalsFor, Conceded = total?.GoalsAgainst
                });
            }
            if (final && !alone)
                finished.Add(new RxComparisonSeason
                {
                    Current = true, Season = d.Season, Division = d.Division,
                    Rank = d.LeaguePosition > 0 ? d.LeaguePosition : null,
                    Points = d.PointsFromTable ?? total?.Points, Games = total?.Played, Won = total?.Won,
                    Drawn = total?.Drawn, Lost = total?.Lost, Scored = total?.GoalsFor, Conceded = total?.GoalsAgainst
                });
            var after = finished[^1];
            var before = finished.Count > 1 ? finished[^2] : null;
            if (alone) Note("비교할 지난 시즌이 아직 없어요. 이번 시즌 " + (final ? "최종" : "지금까지") + " 기록을 보여 줍니다.");
            else if (!final) Note(before == null ? "같은 시점 자료가 없어 지난 시즌 최종 기록만 표시합니다." :
                "같은 시점 자료가 없어 완료한 두 시즌만 비교합니다." + (BookWidth >= 460f ? "  ▲ 개선   ▼ 하락" : ""));
            else Note("같은 구단의 확정 결산 기준입니다.  ▲ 개선   ▼ 하락");

            var frame = RxLine(host, 0f, RxGap);
            var left = RxStack(frame, 1f);
            var right = RxTwoColumns ? RxStack(frame, 1.12f, RxGap) : left;
            bool sameLeague = before != null && !string.IsNullOrWhiteSpace(before.Division) &&
                string.Equals(before.Division, after.Division, StringComparison.Ordinal);
            bool differentGames = before?.Games != null && after.Games != null && before.Games != after.Games;
            bool wide = RxTwoColumns ? BookWidth >= 1020f : BookWidth >= 480f;
            string first = RxComparisonText(before?.Season), last = RxComparisonText(after.Season);
            bool liveOnly = alone && !final;
            var table = RxCard(left, liveOnly ? "리그 중간 성적" : "리그 최종 성적", 0f, RxComparisonText(d.Club));
            int index = 0;
            void Stat(string label, int? oldValue, int? value, bool lower = false, bool compare = true, bool marked = false)
            {
                if (oldValue == null && value == null) return;
                var row = RxLedgerLine(table, index++, marked);
                BookCell(row, label, 1.15f, false, marked ? SeasonGold : TextColor, marked);
                if (before != null) BookCell(row, oldValue?.ToString(), 1f, true, DimColor);
                BookCell(row, value?.ToString(), 1f, true, TextColor, true);
                if (before == null) return;
                int? diff = compare ? (lower ? oldValue - value : value - oldValue) : null;
                Color tone = diff > 0 ? SeasonInk("good") : diff < 0 ? SeasonInk("bad") : DimColor;
                if (wide)
                {
                    var slot = RxStack(row, .9f, 6f);
                    if (diff.HasValue)
                        RxBar(RxLine(slot, 5f), Math.Abs(diff.Value) /
                            (float)Math.Max(1, Math.Max(Math.Abs(oldValue.Value), Math.Abs(value.Value))), tone);
                }
                BookCell(row, diff == null ? null : diff == 0 ? "같음" :
                    (diff > 0 ? "▲ " : "▼ ") + Math.Abs(diff.Value), 1f, true, tone, true);
            }
            var head = RxLedgerLine(table, -1);
            BookCell(head, "항목", 1.15f, false, DimColor);
            if (before != null) BookCell(head, first, 1f, true, DimColor);
            BookCell(head, last, 1f, true, SeasonGold, true);
            if (before != null)
            {
                if (wide) RxStack(head, .9f, 6f);
                BookCell(head, "변화", 1f, true, DimColor);
            }
            Stat("순위", before?.Rank, after.Rank, true, sameLeague, true);
            Stat("승점", before?.Points, after.Points, false, true, true);
            Stat("경기", before?.Games, after.Games, false, false);
            Stat("승", before?.Won, after.Won);
            Stat("무", before?.Drawn, after.Drawn, false, false);
            Stat("패", before?.Lost, after.Lost, true);
            Stat("득점", before?.Scored, after.Scored);
            Stat("실점", before?.Conceded, after.Conceded, true);
            Stat("득실차", before?.Scored - before?.Conceded, after.Scored - after.Conceded);
            if (index == 0)
            {
                table.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                RxLabel(RxLine(left, RxRow), "이 시즌의 리그 성적은 저장되지 않았습니다.", 13f, DimColor);
            }
            if (before != null && !sameLeague && before.Rank != null && after.Rank != null)
                RxLabel(RxLine(left, RxRow), "같은 리그에서만 순위 변화를 표시합니다.", 12f, DimColor);
            if (differentGames)
                RxLabel(RxLine(left, RxRow), "경기 수가 달라 승점과 골은 시즌 합계로 비교합니다.", 12f, DimColor);
            if (after.Current && d.PointsFromTable == null && total?.Played > 0)
                RxLabel(RxLine(left, RxRow), "이번 시즌 승점은 경기 결과로 계산했습니다.", 12f, DimColor);

            if (alone && Rx.Flow.TableCount > 1)
                BookTable(left, 5 + BookMore, RxGap);
            var history = RxCard(right, "시즌별 리그 기록", RxTwoColumns ? 0f : RxGap,
                liveOnly ? (d.SeasonComplete ? "확정 대기" : "진행 중") : "확정 시즌");
            int n = 0;
            foreach (var item in finished.Where(s => !string.IsNullOrWhiteSpace(s.Division) ||
                s.Rank.HasValue || s.Points.HasValue).TakeLast(4 + BookMore).Reverse())
            {
                var row = RxLedgerLine(history, n++, item == after);
                BookCell(row, RxComparisonText(item.Season), 1.1f, false, item == after ? SeasonGold : TextColor, true);
                BookCell(row, RxComparisonText(item.Division), 2.4f, false, DimColor);
                BookCell(row, item.Rank is int rank ? rank + "위" : null, .8f, true, TextColor, true);
                BookCell(row, item.Points is int pts ? pts + "점" : null, .9f, true, TextColor, true);
            }
            if (n == 0) history.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            RxCompareLeaders(right, before, after);
            if (!final)
            {
                var live = RxLine(right, RxRow, RxGap);
                BookCell(live, RxComparisonText(d.Season) + (d.SeasonComplete ? " 확정 대기" : started ? " 진행 중" : " 개막 전"), 1.45f, false, SeasonGold, true);
                BookCell(live, RxComparisonText(d.Division), 1.6f);
                if (total?.Played > 0) BookCell(live, total.Played + "경기", .85f, true);
                if (d.LeagueFixturesRemaining > 0) BookCell(live, d.LeagueFixturesRemaining + "경기 남음", 1.05f, true, DimColor);
                var next = d.Upcoming.Where(g => g.League && !g.Friendly && !g.PlayOff &&
                    !string.IsNullOrWhiteSpace(g.Opponent)).Take(3 + BookMore).ToArray();
                if (next.Length > 0)
                {
                    var calendar = RxCard(right, "남은 리그 일정", RxGap, "상대 현재 순위");
                    int i = 0;
                    foreach (var game in next)
                    {
                        var row = RxLedgerLine(calendar, i++);
                        var opponent = d.Standings.FirstOrDefault(q => q.Team == game.Opponent);
                        BookCell(row, game.Date?.ToString("MM.dd"), .9f, false, DimColor);
                        BookCell(row, RxComparisonText(game.Opponent), 2.6f, false, TextColor, true);
                        BookCell(row, opponent.Position > 0 ? opponent.Position + "위" : null, .8f, true);
                        BookCell(row, game.Home ? "홈" : "원정", .7f, true, game.Home ? SeasonGold : DimColor);
                    }
                }
            }
        }

        private void RxCompareLeaders(VisualElement host, RxComparisonSeason before, RxComparisonSeason after)
        {
            // Each season has its own leaders. No joining players by name, or
            // averaging the ratings of a group, or using a current list for the past.
            var d = Rx.Data;
            List<(string Name, int Games, int Goals, int Assists, double Rating)> Roster(RxComparisonSeason season)
            {
                var rows = new List<(string Name, int Games, int Goals, int Assists, double Rating)>();
                if (season == null) return rows;
                if (season.Current)
                {
                    foreach (var p in d.Squad)
                        if (p.Appearances > 0 && !string.IsNullOrWhiteSpace(p.Name))
                            rows.Add((p.Name, p.Appearances, p.Goals, p.Assists, p.AverageRating));
                }
                else
                {
                    var matches = d.PastPlayers.Where(p => p.Season == season.Season && p.Players != null).Take(2).ToArray();
                    if (matches.Length == 1)
                        foreach (var p in matches[0].Players)
                            if (p.Appearances > 0 && !string.IsNullOrWhiteSpace(p.Name))
                                rows.Add((p.Name, p.Appearances, p.Goals, p.Assists, p.AverageRating));
                }
                return rows;
            }
            var old = Roster(before);
            var recent = Roster(after);
            if (old.Count == 0 && recent.Count == 0)
            {
                RxLabel(RxLine(host, RxRow, RxGap), "저장된 시즌별 출전 선수 기록이 없습니다.", 13f, DimColor);
                return;
            }
            var card = RxCard(host, "부문별 선두", RxGap, "공식전 · 출전 선수 기준");
            bool compare = old.Count > 0 && recent.Count > 0 && BookWidth >= 445f;
            var title = RxLedgerLine(card, -1);
            BookCell(title, "부문", .8f, false, DimColor);
            if (old.Count > 0) BookCell(title, RxComparisonText(before.Season), 2.8f, false, DimColor);
            if (recent.Count > 0) BookCell(title, RxComparisonText(after.Season), 2.8f, false, SeasonGold, true);
            if (compare) BookCell(title, "차이", 1.1f, true, DimColor);
            void Category(string label, int order, Func<(string Name, int Games, int Goals, int Assists, double Rating), double> score)
            {
                var row = RxLedgerLine(card, order);
                BookCell(row, label, .8f, false, DimColor);
                double? Best(List<(string Name, int Games, int Goals, int Assists, double Rating)> players, Color ink)
                {
                    if (players.Count == 0) return null;
                    double high = players.Max(score);
                    if (!(high > 0))
                    {
                        BookCell(row, order == 3 ? "평점 없음" : "–", 2.8f, false, DimColor);
                        return null;
                    }
                    var ties = players.Where(p => score(p) == high).ToArray();
                    string name = RxComparisonText(ties[0].Name);
                    if (ties.Length > 1) name += " 외 " + (ties.Length - 1) + "명";
                    BookCell(row, name, 2.1f);
                    BookCell(row, high.ToString(order == 3 ? "0.00" : "0"), .7f, true, ink, true);
                    return high;
                }
                var previous = Best(old, TextColor);
                var latest = Best(recent, SeasonGold);
                if (compare)
                {
                    double? diff = latest - previous;
                    string delta = diff == null ? null : diff == 0 ? "같음" :
                        (diff > 0 ? "▲ " : "▼ ") + Math.Abs(diff.Value).ToString(order == 3 ? "0.00" : "0");
                    BookCell(row, delta, 1.1f, true, diff > 0 ? SeasonInk("good") : diff < 0 ? SeasonInk("bad") : DimColor, true);
                }
            }
            Category("득점", 0, p => p.Goals);
            Category("도움", 1, p => p.Assists);
            Category("출전", 2, p => p.Games);
            Category("평점", 3, p => p.Rating > 0 && p.Rating <= 10 ? Math.Round(p.Rating, 2) : 0);
        }

    }
}
