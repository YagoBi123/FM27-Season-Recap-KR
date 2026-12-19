using System;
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
        private int RxFlowSelection
        {
            get
            {
                var f = Rx.Flow;
                return _rxMatch > 0 && _rxMatch <= f.Matches.Length ? _rxMatch :
                    f.TurningRound > 0 ? f.TurningRound : f.Matches.Length;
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
            int n = f.Rounds.Length, chosen = RxFlowSelection - 1;
            bool rank = f.HasPositions && (!selectableMetric || !_rxFlowPoints);
            // Late capture can leave most of the rank series unknown. Only use observed points.
            if (rank && !selectableMetric && f.Rounds.Count(r => r.Position.HasValue) * 2 < n) rank = false;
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
                        for (int j = 0; j <= 4; j++)
                        {
                            float y = y0 + h * j / 4f;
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
                        p.strokeColor = stroke;
                        p.lineWidth = px;
                        float at = (chosen + .5f) * dx;
                        p.BeginPath(); p.MoveTo(new Vector2(at, 0f)); p.LineTo(new Vector2(at, rect.height)); p.Stroke();
                        p.lineWidth = 2.6f * px;
                        p.BeginPath();
                        for (int i = 0; i < n; i++)
                        {
                            if (values[i] < 0f) continue;
                            var point = new Vector2((i + .5f) * dx, y0 + values[i] * h);
                            if (i == 0 || values[i - 1] < 0f) p.MoveTo(point);
                            else p.LineTo(point);
                        }
                        p.Stroke();
                        p.fillColor = stroke;
                        for (int i = 0; i < n; i++)
                        {
                            if (values[i] < 0f) continue;
                            p.BeginPath();
                            p.Arc(new Vector2((i + .5f) * dx, y0 + values[i] * h), (i == chosen ? 6f : 3f) * px, 0f, 360f);
                            p.Fill();
                        }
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
            RxLabel(tick, "1번째 경기", 14f, DimColor);
            var picked = f.Rounds[chosen];
            string value = rank ? picked.Position is int position ? $" · {position}위" : " · 순위 미확인" : $" · {picked.Points}점";
            RxLabel(tick, (chosen + 1) + "번째" + value, 14f, SeasonGold, true, 0f);
            RxLabel(tick, "1–" + n + "R", 14f, DimColor, false, 1f, true);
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
            if (number == f.TurningRound)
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
            for (int part = 0; part < (paired ? 2 : 1); part++)
            {
                int begin = part * half, end = Math.Min(rows.Length, begin + half);
                var lane = part == 0 ? main : RxStack(frame, 1.9f, RxGap);
                var card = RxCard(lane, Rx.Cover.League ?? "리그", 0f, rows.Length == 0 ? null :
                    $"{rows[begin].Position}~{rows[end - 1].Position}위");
                if (rows.Length == 0) { RxEmpty(card); continue; }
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
            if (_rxFlowDetails || f.TableCount == 0) { RxLeagueView(host); return; }
            var standings = f.Window(f.TableCount);
            bool paired = BookWidth >= 930f && standings.Length > 16 && RxHeight < standings.Length * RxLedgerHeight + 110f;
            var frame = RxLine(host);
            var left = RxStack(frame, 1.22f);
            var side = RxTwoColumns ? RxStack(frame, 1f, RxGap) : left;
            var grid = RxCard(left, Rx.Data.ReadyForFinalReview ? "리그 최종 순위" : "리그 전체 순위", 0f,
                standings.Length + "팀   /   " + Rx.Data.Division);
            var lanes = RxLine(grid);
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
                Venue("홈", home); Venue("원정", away);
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
                    BookCell(row, game.Score ?? $"{game.GoalsFor}–{game.GoalsAgainst}", .95f, true, RxFlowInk(game.Outcome), true);
                }
            }
            if (cupMatches.Length == 0 || BookMore >= 2) BookGames(side, 4 + BookMore, RxGap);
            if (BookMore >= 4 && f.Months.Length > 0) RxFlowMonths(left, RxGap, .53f);
            RxDetailLink(side, "league", "대회 상세");
        }


    }
}
