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
        private void RcxCoverPage(VisualElement host)
        {
            var v = Rx.Cover;
            var f = Rx.Flow;
            bool compact = RxWidth < 930f;
            bool hasSide = RxWide && f.Matches.Length > 0;
            var main = host;
            if (hasSide)
            {
                var split = RxLine(host);
                main = RxStack(split, 79f);
                var rail = RxStack(split, 21f, RxGap);
                RxFlowDetail(rail);
                if (f.KeyRounds.Length > 0) RxFlowKeys(rail, 6, RxGap);
                if (f.Months.Length > 0) RxFlowMonthDetail(rail, RxGap);
            }

            bool competitions = !RxSmall && (v.Total != null || v.Competitions.Length > 0);
            var first = RxLine(main);
            RxCoverHero(RxStack(first, 69f), v, compact);
            if (competitions) RxCoverResults(RxStack(first, 31f, RxGap), v);

            int limit = RxWide ? 10 : RxSmall ? 4 : 7;
            bool table = f.TableCount > 0;
            bool curve = f.Rounds.Length >= 2;
            bool player = v.Mvp != null || RxWide && v.Creators.Length > 0;
            if (table || curve || player)
            {
                // A narrow floating panel keeps the same text floor, stacking instead
                // of squeezing the table and the player card into two half-width slots.
                var band = compact ? null : RxLine(main, 0f, RxGap);
                bool firstColumn = true;
                VisualElement Slot(float weight)
                {
                    if (compact) return RxStack(RxLine(main, 0f, RxGap));
                    var slot = RxStack(band, weight, firstColumn ? 0f : RxGap);
                    firstColumn = false;
                    return slot;
                }
                if (table) RxFlowTable(Slot(39f), limit);
                if (curve) RxCoverArc(Slot(32f), v);
                if (player) RxCoverPlayer(Slot(29f), v);
            }

            bool sites = RxWide && (v.Home != null || v.Away != null);
            bool halves = RxWide && v.FirstHalf != null && v.SecondHalf != null;
            bool monthly = !RxSmall && !RxWide && f.Months.Length > 0;
            bool ending = !RxSmall && (v.Ending ?? v.Recent) != null;
            if (sites || halves || monthly || ending)
            {
                var last = RxLine(main, 0f, RxGap);
                if (sites) RxCoverSites(RxStack(last, 34f), v);
                if (halves) RxCoverComparison(RxStack(last, 39f, sites ? RxGap : 0f), v);
                if (monthly) RxFlowMonths(RxStack(last, 68f));
                if (ending) RxCoverEnding(RxStack(last, 32f, sites || halves || monthly ? RxGap : 0f), v);
            }
        }

        private void RxCoverHero(VisualElement parent, RecapRcx.CoverView v, bool compact)
        {
            var card = RxCard(parent);
            // Same stadium/decode throttling, crest and background switch as the
            // original cover. No extra texture is created for the headline.
            Try(() => CoverArt(card));
            var top = RxLine(card);
            var copy = RxStack(top);
            BroadcastKey(copy, ReviewStripe(_model?.Document), RxUnit(5f));
            copy.style.paddingLeft = new StyleLength(RxUnit(8f));
            var identity = string.Join("  ·  ", new[] { v.Club, v.Season, v.SeasonStatus }
                .Where(t => !string.IsNullOrWhiteSpace(t)));
            RxLabel(RxLine(copy, RxRow), identity, RxWide ? 18f : 15f, TextColor, true);
            if (!string.IsNullOrWhiteSpace(v.Kicker))
                RxLabel(RxLine(copy, RxSmall ? 41f : 51f, 3f), v.Kicker, compact ? 23f : RxSmall ? 28f : 33f, SeasonGold, true);
            RxLabel(RxLine(copy, RxSmall ? 48f : 57f), v.Hero, compact ? 29f : RxSmall ? 37f : 43f, TextColor, true);
            if (compact && !string.IsNullOrWhiteSpace(v.League))
                RxLabel(RxLine(copy, RxRow), v.League, 14f, DimColor);
            float size = RxUnit(compact ? 68f : RxSmall ? 102f : 139f);
            if (Picture(_model?.Artwork?.Crest, size, size) is { } badge)
            {
                badge.style.alignSelf = new StyleEnum<Align>(Align.Center);
                top.Add(badge);
            }
            if (v.Position == null && v.Points == null && v.Total == null) return;
            var stats = RxLine(card, 0f, 4f);
            stats.style.backgroundColor = new StyleColor(BoxBg);
            stats.style.borderTopColor = new StyleColor(SeasonGold);
            stats.style.borderTopWidth = new StyleFloat(RxUnit(2f));
            void Metric(string name, string value, float weight, float sizePx)
            {
                var lane = RxStack(stats, weight, 5f);
                RxLabel(RxLine(lane, RxSmall ? 23f : 27f), name, 14f, DimColor);
                RxLabel(RxLine(lane, RxSmall ? 30f : 35f), value, sizePx, TextColor, true);
            }
            float big = compact ? 19f : RxSmall ? 24f : 29f;
            if (v.Position is int pos) Metric(v.Final ? "최종 순위" : "리그 순위", $"{pos}위", 1f, big);
            if (v.Points is int pts) Metric("승점", $"{pts}점", 1f, big);
            if (v.Total is { } total)
            {
                Metric("리그 전적", $"{total.Won}승 {total.Drawn}무 {total.Lost}패", 2.2f, compact ? 16f : big - 4f);
                Metric("득실차", (total.GoalsFor - total.GoalsAgainst).ToString("+0;-0;0", CultureInfo.InvariantCulture), 1f, big);
                CoverRates(card, total, compact || BookWidth < 1050f);
            }
        }

        // Use only the league record that owns these goals, not a cup-inclusive
        // match count. The same strip fits the book and the graphical cover.
        private void CoverRates(VisualElement card, LeagueRecord record, bool compact)
        {
            if (record == null || record.Played <= 0 || record.Played != record.Won + record.Drawn + record.Lost) return;
            var row = RxLine(card, RxLedgerHeight, 2f);
            row.style.backgroundColor = new StyleColor(RxSurface.HeadRowBg);
            BroadcastKey(row, ReviewStripe(_model?.Document), RxUnit(3f));
            row.style.paddingLeft = new StyleLength(RxUnit(6f));
            double count = record.Played;
            BookCell(row, $"승률 {100d * record.Won / count:0}%", .9f, false, SeasonGold, true);
            BookCell(row, $"경기당 득점 {record.GoalsFor / count:0.00}", 1.4f, false, TextColor);
            BookCell(row, $"경기당 실점 {record.GoalsAgainst / count:0.00}", 1.4f, false, TextColor);
            if (!compact)
            {
                BookCell(row, $"무패 {record.Won + record.Drawn}경기", 1.15f, false, DimColor);
                BookCell(row, $"득실차 {record.GoalsFor - record.GoalsAgainst:+0;-0;0}", 1.05f, false, DimColor);
            }
        }

        private void RxCoverResults(VisualElement parent, RecapRcx.CoverView v)
        {
            bool hasDetail = RxHasDetail("league");
            var card = RxCard(parent, "대회별 성적", 0f, hasDetail ? "상세  →" : null);
            if (hasDetail) RxAction(card, () => RxDetail("league"));
            foreach (var line in v.Competitions)
            {
                var row = RxLine(card, RxRow);
                RxLabel(row, line.Cells[0], RxWide ? 17f : 15f, TextColor, true, 1.25f);
                RxLabel(row, string.Join("  ", line.Cells.Skip(1).Where(s => !string.IsNullOrWhiteSpace(s)
                    && s != "-" && s != "?" && s != "—")), RxWide ? 16f : 14f, SeasonInk(line.Tone), false, 1f, true);
            }
            if (v.Total is not { } team) return;
            var totals = RxLine(card, RxRow, 6f);
            RxLabel(totals, $"리그 {team.Played}경기", 15f, DimColor, false, 1f);
            RxLabel(totals, $"{team.Won}승 {team.Drawn}무 {team.Lost}패", 16f, TextColor, true, 1.35f, true);
            RxCoverBand(card, team);
            var score = RxLine(card, RxRow, 4f);
            RxLabel(score, $"득점  {team.GoalsFor}", 16f, SeasonInk("good"), true);
            RxLabel(score, $"실점  {team.GoalsAgainst}", 16f, TextColor, true, 1f, true);
        }

        private void RxCoverBand(VisualElement card, LeagueRecord team)
        {
            var row = RxLine(card, 10f);
            void Slice(int n, string tone)
            {
                if (n <= 0) return;
                RxStack(row, n).style.backgroundColor = new StyleColor(SeasonInk(tone));
            }
            row.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            Slice(team.Won, "good");
            Slice(team.Drawn, "neutral");
            Slice(team.Lost, "bad");
        }

        private void RxCoverArc(VisualElement parent, RecapRcx.CoverView v)
        {
            var f = Rx.Flow;
            int index = Math.Clamp(RxFlowSelection - 1, 0, f.Rounds.Length - 1);
            var point = f.Rounds[index];
            bool rank = RxCoverRanks;
            var card = RxCard(parent, rank ? "순위 변화" : "누적 승점");
            var fact = rank && point.Position > 0 ? $"{point.Position}위" : $"승점 {point.Points}점";
            RxLabel(RxLine(card, RxRow), $"{point.Round}번째 경기  ·  {fact}", RxSmall ? 16f : 19f, SeasonGold, true);
            if (!RxSmall && f.Matches.Length > index)
            {
                var match = f.Matches[index];
                if (!string.IsNullOrWhiteSpace(match.Opponent))
                    RxLabel(RxLine(card, RxRow), $"{match.Opponent}전  {match.GoalsFor}–{match.GoalsAgainst}", 16f, TextColor);
            }
            RxFlowPlot(card, RxSmall ? 90f : RxWide ? 155f : 121f, 4f);
            if (RxWide && v.FirstHalf != null && v.SecondHalf != null)
            {
                var half = RxLine(card, RxRow, 6f);
                RxLabel(half, $"전반기 {v.FirstHalf.Points}점", 16f, DimColor);
                RxLabel(half, $"후반기 {v.SecondHalf.Points}점", 16f, TextColor, true, 1f, true);
            }
            RxButton(RxLine(card, RxRow, 4f), "흐름 보기  →", () =>
            {
                _rxMatch = point.Round;
                RxInspectRound();
            }, false, 1f);
        }

        private void RxCoverPlayer(VisualElement parent, RecapRcx.CoverView v)
        {
            if (v.Mvp is { } player)
            {
                var card = RxCard(parent, v.Final ? "시즌의 선수" : "현재 최고 평점", 0f, "야고비 선정");
                var actor = RxLine(card, RxSmall ? 80f : 92f);
                actor.style.backgroundColor = new StyleColor(RxSurface.TileBg);
                BroadcastKey(actor, ReviewStripe(_model?.Document), RxUnit(4f));
                float size = RxUnit(RxSmall ? 72f : 88f);
                var artwork = _model?.Artwork;
                actor.Add(Picture(artwork?.MvpPortrait ?? artwork?.Kit, size, size) ??
                    Shirt(size, size, SeasonGold, player.SquadNumber?.ToString(CultureInfo.InvariantCulture)));
                var copy = RxStack(actor, 1f, 7f);
                RxLabel(RxLine(copy, 34f), player.Name, RxSmall ? 19f : 22f, TextColor, true);
                RxLabel(RxLine(copy, 26f), $"{player.Appearances}경기  ·  평점 {player.AverageRating.ToString("0.00", CultureInfo.InvariantCulture)}", 15f, SeasonGold, true);
                RxLabel(RxLine(card, RxRow), $"{player.Goals}골   {player.Assists}도움" +
                    (player.JoinedMidSeason ? "   ·   시즌 중 합류" : ""), 16f, TextColor, true);
                RxButton(RxLine(card, RxRow), "베스트 XI  →", () => RxSetPeoplePane(1), false, 1f);
            }
            if (!RxWide || v.Creators.Length == 0) return;
            var assists = RxCard(parent, $"도움 상위 {v.Creators.Length}명", v.Mvp == null ? 0f : RxGap, "공식전");
            foreach (var p in v.Creators)
            {
                var line = RxLine(assists, 31f);
                RxLabel(line, p.Name, 16f, TextColor, false, 2f);
                RxBar(line, p.Assists / (float)v.Creators[0].Assists, SeasonInk("good"));
                RxLabel(line, p.Assists.ToString(CultureInfo.InvariantCulture), 16f, TextColor, true, .52f, true);
            }
            RxAction(assists, () => RxSetPeoplePane(0));
        }

        private void RxCoverSites(VisualElement parent, RecapRcx.CoverView v)
        {
            var card = RxCard(parent, "홈과 원정", 0f, "리그 경기");
            void Show(string name, LeagueRecord r)
            {
                if (r == null) return;
                var title = RxLine(card, 32f, 6f);
                RxLabel(title, $"{name}   {r.Played}경기", 17f, TextColor, true);
                RxLabel(title, $"{r.Points}점", 20f, SeasonGold, true, 1f, true);
                RxCoverBand(card, r);
                var details = RxLine(card, 32f);
                RxLabel(details, $"{r.Won}승 {r.Drawn}무 {r.Lost}패", 16f, DimColor);
                RxLabel(details, $"득실  {r.GoalsFor}–{r.GoalsAgainst}", 16f, DimColor, false, 1f, true);
            }
            Show("홈", v.Home);
            Show("원정", v.Away);
        }

        private void RxCoverComparison(VisualElement parent, RecapRcx.CoverView v)
        {
            var card = RxCard(parent, "구간별 승점", 0f, "경기 결과 기준");
            var row = RxLine(card);
            int ceiling = Math.Max(1, Math.Max(v.FirstHalf.Points, v.SecondHalf.Points));
            Show(v.FirstHalf, 0f, SeasonGold);
            Show(v.SecondHalf, RxGap, SeasonInk("good"));
            void Show(RecapRcx.CoverRun run, float gap, Color ink)
            {
                var side = RxStack(row, 1f, gap);
                var head = RxLine(side, 34f);
                RxLabel(head, $"{run.Start}~{run.Start + run.Count - 1}경기", 15f, TextColor, true, 1.45f);
                RxLabel(head, $"{run.Points}점", 18f, ink, true, 1f, true);
                var plot = RxLine(side, 76f);
                plot.style.backgroundColor = new StyleColor(TabBg);
                RxCoverPath(plot, run.PointsLine, ceiling, ink);
                RxLabel(RxLine(side, 36f), $"{run.Won}승 {run.Drawn}무 {run.Lost}패", 15f, DimColor);
            }
        }

        // Read the final content rect inside the paint event. Only the numbers
        // and this tiny immutable line series are retained, never the FM data.
        private void RxCoverPath(VisualElement plot, int[] points, int ceiling, Color ink)
        {
            if (points.Length < 2 || ceiling <= 0) return;
            float px = RxUnit(1f);
            var values = new float[points.Length];
            for (int i = 0; i < values.Length; i++) values[i] = 1f - points[i] / (float)ceiling;
            Color wash = ChartWash(ink), grid = RxSurface.CardBorder;
            bool failed = false;
            var group = _rxBinding;
            void Collapse()
            {
                if (group?.Retired == false) plot.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            }
            bool attached = Try(() =>
            {
                var draw = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(
                    new Action<MeshGenerationContext>(ctx =>
                    {
                        if (failed || group?.Retired == true) return;
                        try
                        {
                            var painter = ctx.painter2D;
                            var r = plot.contentRect;
                            bool mini = r.height < 45f * px;
                            float pad = (mini ? 3f : 6f) * px;
                            float w = r.width - pad * 2f, h = r.height - pad * 2f;
                            if (painter == null || !(w > 0f && h > 0f)) return;
                            if (!mini)
                            {
                                painter.strokeColor = grid;
                                painter.lineWidth = px;
                                painter.BeginPath();
                                for (int j = 0; j <= 2; j++)
                                {
                                    float y = pad + h * j / 2f;
                                    painter.MoveTo(new Vector2(pad, y));
                                    painter.LineTo(new Vector2(pad + w, y));
                                }
                                painter.Stroke();
                            }
                            ChartTrace(ctx, values, pad, w / (values.Length - 1), pad, h, px, ink,
                                mini ? default : wash, -1, mini);
                        }
                        catch (Exception)
                        {
                            failed = true;
                            if (group?.Retired == false && _rxPending == null) RxQueue(Collapse);
                        }
                    }));
                plot.generateVisualContent = draw;
                RxKeep(draw);
                _rxBinding.Paints.Add(plot);
            });
            if (!attached) Collapse();
        }

        private void RxCoverEnding(VisualElement parent, RecapRcx.CoverView v)
        {
            bool streak = v.Ending != null;
            var run = v.Ending ?? v.Recent;
            var card = RxCard(parent, $"{(v.Final ? "마지막" : "최근")} {run.Count}경기", 0f, streak ? "리그 무패" : "리그 결과");
            var main = RxLine(card, RxWide ? 43f : 29f);
            RxLabel(main, streak ? $"{run.Won}승 {run.Drawn}무" : $"{run.Won}승 {run.Drawn}무 {run.Lost}패", 17f, TextColor, true);
            RxLabel(main, $"승점 {run.Points}점", 18f, SeasonGold, true, 1f, true);
            var band = RxLine(card, RxWide ? 40f : 26f);
            var matches = Rx.Flow.Matches;
            // For long runs only show the final twelve results. Aggregates above
            // and below always cover the entire streak, as labelled.
            int length = Math.Min(12, run.Count);
            for (int i = matches.Length - length; i < matches.Length; i++)
            {
                int round = i + 1;
                char outcome = matches[i].Outcome;
                bool win = outcome == 'W', loss = outcome == 'L';
                var cell = RxStack(band, 1f, 3f);
                var ink = SeasonInk(win ? "good" : loss ? "bad" : "neutral");
                cell.style.backgroundColor = new StyleColor(new Color(ink.r, ink.g, ink.b, .15f));
                var result = RxLabel(RxLine(cell, RxWide ? 34f : 24f), win ? "승" : loss ? "패" : "무", 14f, ink, true);
                result.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                RxAction(cell, () => { _rxMatch = round; RxInspectRound(); });
            }
            var bottom = RxLine(card, RxWide ? 41f : 27f, 4f);
            RxLabel(bottom, $"득실  {run.GoalsFor}–{run.GoalsAgainst}", 15f, DimColor);
            string avg = ((double)run.Points / run.Count).ToString("0.00", CultureInfo.InvariantCulture);
            RxLabel(bottom, $"경기당 승점 {avg}", 15f, DimColor, false, 1.2f, true);
            if (run.Count > length)
                RxLabel(RxLine(card, 22f), "결과 띠는 최근 12경기", 14f, DimColor);
        }

        // Data view uses the same cached snapshot as the graphical cover. No CoverArt decode.
        private void RxDataSummary(VisualElement host)
        {
            var v = Rx.Cover;
            var flow = Rx.Flow;
            var first = RxLine(host);
            // rcx-sum-fill-v1 (PC kit9 2560: lower ~40 % empty): on a tall two-column page the table shows as
            // many rows as fit one screen, the chart grows to match the left column, and the last right card
            // takes what is left, so the page ends near the bottom instead of halfway.
            bool fill = RxTwoColumns && !RxSmall && RxHeight > 1f;
            float tableRow = RxWide ? 32f : 28f, cardPad = 2f * (_rxGraphics ? (RxWide ? 14f : 12f) : 7f);
            int tableRows = Math.Min(flow.TableCount, 8);
            float plotHeight = Math.Max(105f, RxLedgerHeight * 5f);
            if (fill)
            {
                float page = RxHeight - 3f * RxGap;
                int perLine = Math.Max(1, (int)(RxWidth * (RxWide ? .74f : .63f) / (96f * Math.Max(1f, TextScale))));
                int monthLines = (flow.Months.Length + perLine - 1) / perLine;
                float months = flow.Months.Length > 0 ? RxRow + monthLines * (3f * RxRow + 5f) + RxGap + cardPad : 0f;
                float summary = 9f * RxLedgerHeight + cardPad;
                float tableFrame = RxGap + 2f * Math.Max(RxLedgerHeight, 26f) + cardPad;
                if (flow.TableCount > 0)
                    tableRows = Math.Max(tableRows, Math.Min(flow.TableCount, (int)((page - months - summary - tableFrame) / tableRow)));
                float leftHeight = summary + (flow.TableCount > 0 ? tableFrame + tableRows * tableRow : 0f);
                float leaders = RxGap + Math.Max(RxLedgerHeight, 26f) + Math.Max(1, Rx.Players.Leaders.Count) * RxLedgerHeight + cardPad;
                float chartFrame = Math.Max(RxLedgerHeight, 26f) + RxRow + 4f + 4f + cardPad;
                float ending = v.Recent != null && flow.Matches.Length > 0 ? (RxWide ? 43f + 40f + 41f + 34f : 29f + 26f + 27f + 26f) + cardPad + RxGap : 0f;
                plotHeight = Math.Min(RxLedgerHeight * 20f, Math.Max(plotHeight, leftHeight - leaders - chartFrame - ending));
                host.style.minHeight = new StyleLength(Math.Max(0f, RxUnit(page)));
                first.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            }
            var left = RxStack(first, 1f);
            var right = RxTwoColumns ? RxStack(first, 1.35f, RxGap) : left;
            var card = RxCard(left, v.Club ?? "시즌 요약", 0f, v.Season);
            int row = 0;
            RxPair(card, v.League ?? "리그", v.SeasonStatus, row++);
            RxPair(card, v.Final ? "최종 순위" : "현재 순위", v.Position is int rank ? rank + "위" : null, row++, SeasonGold);
            RxPair(card, "승점", v.Points is int pts ? pts + "점" : null, row++, SeasonGold);
            if (v.Total is { } r && r.Played > 0)
            {
                RxPair(card, "리그 " + r.Played + "경기", RxFlowRecord(r.Won, r.Drawn, r.Lost), row++);
                RxPair(card, "경기당 승점", RxFlowRate((double)r.Points / r.Played), row++);
                RxPair(card, "승률", (100d * r.Won / r.Played).ToString("0.0", CultureInfo.InvariantCulture) + "%", row++);
                RxCoverBand(card, r);
            }
            if (flow.Rounds.Length >= 2)
            {
                var chart = RxCard(right, RxCoverRanks ? "순위 변화" : "누적 승점",
                    RxTwoColumns ? 0f : RxGap, flow.Rounds.Length + "경기");
                RxFlowPlot(chart, plotHeight, 4f);
                RxButton(RxLine(chart, RxRow, 4f), "경기별 흐름  ›", RxInspectRound, false, 1f);
            }
            if (flow.TableCount > 0) RxFlowTable(left, tableRows, RxGap);
            var body = RxCard(right, "선수단 주요 기록", RxGap, "공식전");
            int count = 0;
            foreach (var item in Rx.Players.Leaders)
            {
                var line = RxLedgerLine(body, count++);
                if (fill && RxTwoColumns)
                {
                    line.style.height = new StyleLength(StyleKeyword.Auto);
                    line.style.minHeight = new StyleLength(RxUnit(RxLedgerHeight));
                    line.style.maxHeight = new StyleLength(RxUnit(RxLedgerHeight * 2f));
                    line.style.flexGrow = new StyleFloat(1f);
                }
                RxLabel(line, item.Title, 14f, DimColor);
                RxLabel(line, item.Name, 14f, TextColor, true, 1.55f);
                RxLabel(line, item.Value, 14f, SeasonGold, true, .8f, true);
            }
            if (count == 0) RxEmpty(body);
            if (fill && right != left && count > 0) body.style.flexGrow = new StyleFloat(1f);
            if (v.Recent != null && flow.Matches.Length > 0) RxCoverEnding(right, v);
            if (flow.Months.Length > 0) RxFlowMonths(host, RxGap);
        }


        // Dense book. All arrays come from the snapshot already owned by the visible panel.
        private float BookWidth => RxWidth / Math.Max(1f, TextScale);
        private int BookMore => Math.Max(0, Math.Min(12, (int)((RxHeight - 440f) / RxLedgerHeight / 2f)));
        private void BookCell(VisualElement line, string value, float weight = 1f, bool number = false, Color? ink = null, bool bold = false) =>
            RxLabel(line, string.IsNullOrWhiteSpace(value) ? "–" : value, 13f, ink ?? TextColor, bold, weight, number);
        private void BookValue(VisualElement line, string value) => RxLabel(line, value, 40f, SeasonGold, true, 1f);
        private void BookSpark(VisualElement row, int[] series, Color ink)
        {
            if (series.Length < 2) return;
            var slot = RxStack(row, 1.2f, 4f);
            slot.style.height = new StyleLength(RxUnit(18f));
            RxCoverPath(slot, series, Math.Max(1, series.Max()), ink);
        }
        private void BookGames(VisualElement parent, int take, float gap = 0f)
        {
            var games = Rx.Data.Upcoming.Take(take).ToArray();
            bool past = games.Length == 0;
            if (past) games = Rx.Data.Matches.Where(g => !g.Friendly).OrderByDescending(g => g.Date).Take(take).ToArray();
            if (games.Length == 0) return;
            var card = RxCard(parent, past ? "최근 경기" : "다음 일정", gap, past ? "우리 팀 득점 먼저" : "상대 리그 순위");
            int n = 0;
            foreach (var game in games)
            {
                var row = RxLedgerLine(card, n++);
                BookCell(row, game.Date?.ToString("MM.dd"), .8f, false, DimColor);
                BookCell(row, game.Opponent, 2f, false, TextColor, true);
                BookCell(row, game.Home ? "홈" : "원정", .65f, true, DimColor);
                var other = Rx.Data.Standings.FirstOrDefault(p => p.Team == game.Opponent);
                BookCell(row, past ? $"{game.GoalsFor}–{game.GoalsAgainst}" :
                    other.Position is int pos && game.League ? pos + "위" : game.Competition, 1f, true, SeasonGold);
                if (!past && game.League) BookCell(row, other.Points?.ToString(), .8f, true, TextColor);
            }
        }

        private void BookTable(VisualElement parent, int take, float gap = 0f)
        {
            var f = Rx.Flow;
            if (f.TableCount == 0) return;
            var rows = f.Window(Math.Min(take, f.TableCount));
            if (rows.Length == 0) return;
            var grid = RxCard(parent, "리그 순위", gap, Rx.Data.Division);
            for (int i = -1; i < rows.Length; i++)
            {
                var team = i < 0 ? null : rows[i];
                bool us = team?.IsOurs == true;
                var row = RxLedgerLine(grid, i, us);
                Color tone = us ? SeasonGold : i < 0 ? DimColor : TextColor;
                BookCell(row, i < 0 ? "순위" : team.Position.ToString(), .85f, false, tone);
                BookCell(row, i < 0 ? "구단" : team.Team, 3.4f, false, tone, us);
                BookCell(row, i < 0 ? "경기" : team.Record?.Played.ToString(), 1f, true, DimColor);
                BookCell(row, i < 0 ? "승점" : team.Points?.ToString(), 1f, true, tone, true);
            }
        }

        private void BookTarget(VisualElement parent)
        {
            var f = Rx.Flow;
            var us = Rx.Data.LeaguePosition;
            var target = Rx.Data.Standings.FirstOrDefault(s => s.Position == (us > f.PromotionEnd && f.PromotionEnd > 0 ? f.PromotionEnd : 1));
            if (target.Points is not int points || Rx.Cover.Points is not int mine || us == null ||
                us == target.Position || string.IsNullOrEmpty(target.Team))
            {
                if (Rx.Flow.Months.Length > 0) RxFlowMonths(parent, 0f, .32f);
                else RxDetailLink(parent, "league", "리그 상세");
                return;
            }
            var card = RxCard(parent, target.Position == 1 ? "선두까지" : "승격권까지", 0f, target.Team);
            var band = RxLine(card, RxRow);
            BookCell(band, target.Position + "위  ·  " + target.Team, 2f);
            RxLabel(band, Math.Abs(points - mine) + "점 차", 18f, SeasonGold, true, 1f, true);
            var max = Math.Max(1, Math.Max(points, mine));
            foreach (var v in new[] { (Rx.Data.Club, mine, SeasonGold), (target.Team, points, SeasonInk("good")) })
            {
                var row = RxLine(card, RxLedgerHeight);
                BookCell(row, v.Item1, 1.4f);
                RxBar(row, v.Item2 / (float)max, v.Item3);
                BookCell(row, v.Item2.ToString(), .6f, true, v.Item3, true);
            }
            if (BookMore > 1) RxFlowMonths(card, RxGap, .32f);
        }

        private void BookCover(VisualElement host)
        {
            var data = Rx.Data;
            var f = Rx.Flow;
            var rec = data.Total;
            var rows = data.Standings;
            bool complete = rows.Count > 1 && rows.Count == data.LeagueSize &&
                rows.All(x => x.Record != null && x.Points.HasValue);
            var band = RxCard(host);
            band.style.borderTopWidth = new StyleFloat(RxUnit(3f));
            band.style.borderTopColor = new StyleColor(ReviewStripe(_model?.Document));
            var strip = RxLine(band);
            int tile = 0;
            void Metric(string name, int? value, double? average, string unit = "")
            {
                if (!value.HasValue) return;
                if (tile == 3 && BookWidth < 760f) strip = RxLine(band, 0f, RxGap);
                var cell = RxStack(strip, 1f, tile++ == 0 ? 0f : RxGap);
                cell.style.backgroundColor = new StyleColor(RxSurface.TileBg);
                Pad(cell, RxUnit(4f), 0f);
                RxLabel(RxLine(cell, 18f), name, 13f, DimColor, true);
                var row = RxLine(cell, 42f);
                if (tile == 1) BookValue(row, value + unit);
                else RxLabel(row, value + unit, 22f, TextColor, true, .75f);
                if (average is double mean)
                {
                    double delta = value.Value - mean;
                    var suffix = (delta > 0 ? " ▲" : delta < 0 ? " ▼" : " =") + Math.Abs(delta).ToString("0.#");
                    RxLabel(row, "평균 " + mean.ToString("0.#") + suffix, 12f,
                        SeasonInk((name == "실점" ? -delta : delta) >= 0 ? "good" : "bad"), true, 1.65f, true);
                    RxBar(RxLine(cell, 6f), (float)(value.Value / Math.Max(1d, mean * 1.5)), SeasonGold, 6f);
                }
            }
            Metric(data.ReadyForFinalReview ? "최종 순위" : "현재 순위", data.LeaguePosition, null, "위");
            Metric("승점", Rx.Cover.Points, complete ? rows.Average(s => s.Points.Value) : null);
            Metric("득점", rec?.GoalsFor, complete ? rows.Average(s => s.Record.GoalsFor) : null);
            Metric("실점", rec?.GoalsAgainst, complete ? rows.Average(s => s.Record.GoalsAgainst) : null);
            if (!data.ReadyForFinalReview && data.LeagueFixturesRemaining > 0)
                Metric("남은 리그 경기", data.LeagueFixturesRemaining, null, "경기");
            else Metric("리그 경기", rec?.Played, null, "경기");
            if (tile == 0) band.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            else CoverRates(band, rec, BookWidth < 760f);
            var split = RxLine(host, 0f, RxGap);
            var left = RxStack(split, 1.13f);
            var players = Rx.Players.Rows.Where(p => p.Appearances > 0 && !p.LoanedOut).ToArray();
            if (f.Rounds.Length >= 2)
            {
                var history = RxCard(left, RxCoverRanks ? "순위 흐름" : "누적 승점", 0f, "1–" + f.Rounds.Length + "R");
                RxFlowPlot(history, Math.Min(330f, 110f + BookMore * 14f));
                var caption = RxLine(history, RxRow);
                BookCell(caption, f.Adjusted ? "결과 기준 승점" : "누적 승점", 1f, false, DimColor);
                BookSpark(caption, f.Rounds.Select(q => q.Points).ToArray(), SeasonGold);
                if (f.TurningRound > 0 && f.TurningRound <= f.Rounds.Length)
                    BookCell(caption, f.TurningRound + "R 변곡점", 1f, true, SeasonGold);
                RxButton(caption, "경기별 흐름", RxInspectRound);
                int n = Math.Min(f.Matches.Length, 10 + BookMore);
                if (n > 0) RxFlowStrip(history, f.Matches.Length - n + 1, n, RxWidth * .5f);
            }
            else BookGames(left, 5);
            if (players.Length > 0)
            {
                var side = RxTwoColumns ? RxStack(split, 1f, RxGap) : left;
                var card = RxCard(side, "득점과 도움", RxTwoColumns ? 0f : RxGap, "공식전 · 선수 선택");
                var ranks = RxLine(card);
                var hot = players.OrderByDescending(p => p.Goals).ThenByDescending(p => p.Assists).First();
                void Leaders(bool goals)
                {
                    int Score(PlayerSeason p) => goals ? p.Goals : p.Assists;
                    var list = players.OrderByDescending(Score).ThenByDescending(p => p.Appearances).Take(5 + BookMore).ToArray();
                    var stack = RxStack(ranks, 1f, goals ? 0f : RxGap);
                    var first = RxLedgerLine(stack, -1);
                    bool showGames = BookWidth >= 1160f;
                    BookCell(first, "선수", 3.5f, false, DimColor);
                    if (showGames) BookCell(first, "출전", 1f, true, DimColor);
                    BookCell(first, goals ? "골" : "도움", 1.85f, true, DimColor);
                    int i = 0;
                    foreach (var player in list)
                    {
                        bool pick = player == hot;
                        var row = RxLedgerLine(stack, i++, pick);
                        BookCell(row, player.Name, 3.5f, false, pick ? SeasonGold : TextColor, true);
                        if (showGames) BookCell(row, player.Appearances + "경기", 1.25f, true, DimColor);
                        RxBar(row, Score(player) / (float)Math.Max(1, Score(list[0])), pick ? SeasonGold : SeasonInk("good"));
                        BookCell(row, Score(player).ToString(), .65f, true, pick ? SeasonGold : TextColor, true);
                        RxAction(row, () => RxShowPlayer(player));
                    }
                }
                Leaders(true); Leaders(false);
            }
            var bottom = RxLine(host, 0f, RxGap);
            var a = RxStack(bottom);
            BookTable(a, 3 + BookMore);
            if (f.TableCount > 1) BookTarget(RxTwoColumns ? RxStack(bottom, 1f, RxGap) : a);
            if (f.Rounds.Length >= 2 && (data.Upcoming.Count > 0 || data.Matches.Any(g => !g.Friendly)))
                BookGames(RxTwoColumns ? RxStack(bottom, 1.08f, RxGap) : a, 3 + BookMore);
            if (f.Rounds.Length < 2 && players.Length == 0 && data.Upcoming.Count == 0 && !data.Matches.Any(g => !g.Friendly))
                RxHomeText(left, "확인된 공식전과 예정 경기가 없습니다. 경기를 치르면 흐름과 선수 기록이 쌓입니다.", DimColor);
        }


    }
}
