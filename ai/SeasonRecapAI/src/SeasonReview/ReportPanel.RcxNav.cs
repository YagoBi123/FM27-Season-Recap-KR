using System;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private static readonly string[] RxSubtitles =
        {
            "시즌 성적과 흐름", "올해의 선수와 배치", "두 선정 기준 대조", "선수별 기록과 분포",
            "이적 장부와 합계", "리그와 컵 성적", "수상과 이정표", "리그 목표와 선수단 점검"
        };

        private static string RxDetailTitle(PanelTab tab) =>
            tab.Id == "overview" ? "기존 한눈에" :
            !string.IsNullOrWhiteSpace(tab.Label) ? tab.Label :
            !string.IsNullOrWhiteSpace(tab.Title) ? tab.Title : "상세 보기";

        private static string RxDetailHint(PanelTab tab) => tab.Id switch
        {
            "overview" => "기존 결산 첫 화면",
            "league" => "리그 성적과 경기 분석",
            "players" => "선수단과 개인 기록",
            "lineup" => "포지션별 베스트 11",
            "transfers" => "선수 영입과 이적",
            "finances" => "구단 재정",
            "fans" => "팬과 이사회 반응",
            "story" => "시즌의 주요 장면",
            "career" => "지난 시즌과 비교",
            "outlook" => "다음 시즌 전망",
            _ => tab.Title != tab.Label ? tab.Title : null
        };

        private void RxFrame()
        {
            if (RxWide)
            {
                var split = RxLine(_rxRoot);
                SeasonShare(split, 1f);
                split.style.minHeight = new StyleLength(0f);
                var left = new VisualElement();
                RxFixed(left, 210f);
                split.Add(left);
                var rail = RxScroller(left).contentContainer;
                RxLabel(RxLine(rail, RxRow), "시즌 결산", 16f, SeasonGold, true);
                for (int i = 0; i < RxNames.Length; ++i)
                {
                    int page = i;
                    RxButton(RxLine(rail, RxRow, 4f), RxNames[i], () => RxOpen(page), page == _rxIndex, 1f);
                }
                RxLabel(RxLine(rail, RxRow, RxGap), "상세", 16f, DimColor, true);
                foreach (var tab in _model.Tabs)
                {
                    var id = tab.Id;
                    RxButton(RxLine(rail, RxRow, 3f), RxDetailTitle(tab), () => RxDetail(id), false, 1f);
                }
                _rxStage = RxStack(split, 1f, RxGap);
            }
            else
            {
                if (RxWidth >= 760f * Math.Max(1f, TextScale))
                {
                    var top = RxLine(_rxRoot, RxRow, 4f);
                    for (int i = 0; i < RxContentsPage; ++i)
                    {
                        int page = i;
                        RxButton(top, RxNames[i], () => RxOpen(page), page == _rxIndex, 1f);
                    }
                }
                else
                {
                    var top = RxLine(_rxRoot, RxRow, 4f);
                    RxLabel(top, RxNames[_rxIndex], 15f, TextColor, true);
                    RxButton(top, "전체 목차", () => RxOpen(RxContentsPage));
                }
                _rxStage = new VisualElement();
                SeasonShare(_rxStage, 1f);
                _rxStage.style.marginTop = new StyleLength(RxUnit(RxGap));
                _rxRoot.Add(_rxStage);
            }
            _rxStage.style.minHeight = new StyleLength(0f);
            var bottom = RxLine(_rxRoot, RxRow, RxGap);
            bool narrow = RxWidth < 760f * Math.Max(1f, TextScale);
            bool contents = _rxIndex == RxContentsPage;
            if (_rxIndex > 0) RxButton(bottom, narrow ? "‹" : "‹  이전", () => RxOpen(_rxIndex - 1));
            string position = contents ? "전체 목차" : (_rxIndex + 1) + " / " + RxContentsPage;
            RxLabel(bottom, "   " + position + (narrow || contents ? "" : "    " + RxNames[_rxIndex]), 15f, DimColor, true);
            if (!narrow && !contents) RxButton(bottom, "전체 목차", () => RxOpen(RxContentsPage));
            RxButton(bottom, "그래픽형", () => RxSetStyle(true), _rxGraphics);
            RxButton(bottom, "데이터형", () => RxSetStyle(false), !_rxGraphics);
            if (_rxIndex < RxContentsPage - 1) RxButton(bottom, narrow ? "›" : "다음  ›", () => RxOpen(_rxIndex + 1));
            else RxButton(bottom, narrow ? "처음" : "시즌 요약  ›", () => RxOpen(0));
        }

        private void RxContents(VisualElement host)
        {
            int across = RxWidth < 510f ? 1 : RxSmall ? 2 : 4;
            for (int i = 0; i < RxContentsPage; i += across)
            {
                var row = RxLine(host, 0f, i == 0 ? 0f : RxGap);
                for (int j = 0; j < across && i + j < RxContentsPage; ++j)
                {
                    int page = i + j;
                    var tile = RxCard(RxStack(row, 1f, j == 0 ? 0f : RxGap));
                    var jump = RxLine(tile, RxRow);
                    RxLabel(jump, "0" + (page + 1) + "    " + RxNames[page], 18f, SeasonGold, true);
                    RxLabel(jump, "›", 20f, TextColor, true, 0f, true);
                    if (!RxSmall) RxLabel(RxLine(tile, RxRow), RxSubtitles[page], 15f, DimColor);
                    RxAction(tile, () => RxOpen(page));
                }
            }

            if (Plugin.RecapOnly)
            {
                // Local report and the existing settings row, even when no live
                // service or AI engine has been configured. Both are user actions.
                var options = RxLine(host, RxRow, RxGap);
                RxLabel(options, "결산만", 16f, DimColor, true);
                RxButton(options, "HTML 결산 열기", () => OpenInBrowser(Rx.Doc, null));
                RxButton(options, _recapSettings ? "설정 닫기" : "결산 설정", () =>
                {
                    _recapSettings = !_recapSettings;
                    Render(_model, _pageIndex);
                }, _recapSettings);
            }

            var tabs = _model.Tabs;
            if (tabs.Count == 0) return;
            _rxTocSelection = Math.Clamp(_rxTocSelection, 0, tabs.Count - 1);
            var section = RxLine(host, 0f, RxGap);
            // rcx-toc-fill-v4 (PC kit11 2560: page still ended at ~55 %): the page is one screen tall again (v1, shown to
            // work on kit10), the section takes the rest, and the list card and the preview card grow into it; list rows
            // share the height evenly, so no empty block is left under the list or on the right.
            bool fill = !RxSmall && RxHeight > 1f;
            if (fill)
            {
                host.style.minHeight = new StyleLength(Math.Max(0f, RxUnit(RxHeight - 3f * RxGap)));
                section.style.flexGrow = new StyleFloat(1f);
                section.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            }
            else section.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
            int columns = RxWide && tabs.Count > 12 ? 2 : 1;   // rcx-toc-fill-v2 (PC kit9 2560: middle still empty): one tall list beside the preview unless the list is long
            int perColumn = (tabs.Count + columns - 1) / columns;
            for (int column = 0; column < columns && column * perColumn < tabs.Count; ++column)
            {
                var card = RxCard(RxStack(section, 1f, column == 0 ? 0f : RxGap),
                    column == 0 ? "상세" : "상세  ·  계속", 0, column == 0 ? tabs.Count + "개" : null);
                if (fill) card.style.flexGrow = new StyleFloat(1f);
                for (int i = column * perColumn; i < Math.Min(tabs.Count, (column + 1) * perColumn); ++i)
                {
                    int pick = i;
                    var tab = tabs[i];
                    string id = tab.Id;
                    var line = RxLine(card, RxRow, RxSmall ? 3f : RxWide ? 10f : 6f);
                    if (fill)
                    {
                        line.style.height = new StyleLength(StyleKeyword.Auto);
                        line.style.minHeight = new StyleLength(RxUnit(RxRow));
                        line.style.flexGrow = new StyleFloat(1f);
                    }
                    bool selected = !RxSmall && pick == _rxTocSelection;
                    RxLabel(line, (i + 1).ToString("00") + "   " + RxDetailTitle(tab), 16f,
                        selected ? SeasonGold : TextColor, true);
                    if (!RxSmall)
                    {
                        var hint = RxDetailHint(tab);
                        if (!string.IsNullOrWhiteSpace(hint))
                            RxLabel(line, hint, 14f, DimColor, false, 1.4f);
                        RxButton(line, "미리보기", () => { _rxTocSelection = pick; RxRefresh(); }, selected);
                    }
                    RxButton(line, "열기  ›", () => RxDetail(id));
                    RxAction(line, () => RxDetail(id));
                }
            }
            if (!RxSmall)
            {
                // Show a small bounded sample of already materialised rows only.
                // A preview never constructs the legacy page or another RCX view.
                var tab = tabs[_rxTocSelection];
                var side = RxStack(section, RxWide ? .88f : .71f, RxGap);
                var preview = RxCard(side, RxDetailTitle(tab), 0f, "미리보기");
                if (fill) preview.style.flexGrow = new StyleFloat(1f);
                int count = 0;
                for (int i = 0; i < Math.Min(40, tab.Rows.Count) && count < (RxWide ? 14 : 5); ++i)
                {
                    var row = tab.Rows[i];
                    if (row.Kind is not (PanelRowKind.KeyValue or PanelRowKind.Text or PanelRowKind.Heading or PanelRowKind.Bullet
                        or PanelRowKind.PositiveBullet or PanelRowKind.NegativeBullet or PanelRowKind.Highlight or PanelRowKind.Mvp)
                        || row.Cells == null || row.Cells.Length == 0 || string.IsNullOrWhiteSpace(row.Cells[0])) continue;
                    var line = RxLine(preview, RxRow, RxWide ? 6f : 3f);
                    RxLabel(line, row.Cells[0], 15f, row.Kind == PanelRowKind.Heading ? SeasonGold : TextColor);
                    if (row.Kind == PanelRowKind.KeyValue && row.Cells.Length > 1)
                        RxLabel(line, row.Cells[1], 16f, TextColor, true, 1f, true);
                    count++;
                }
                if (count == 0 && !string.IsNullOrWhiteSpace(RxDetailHint(tab)))
                    RxLabel(RxLine(preview, RxRow), RxDetailHint(tab), 15f, DimColor);
                RxButton(RxLine(preview, RxRow, RxGap), "상세 열기  ›", () => RxDetail(tab.Id), true, 1f);
                if (_model.Tiles.Count > 0)
                {
                    var totals = RxCard(side, "시즌 성적", RxGap);
                    int shown = Math.Min(_model.Tiles.Count, RxWide ? 6 : 4), tileAcross = RxWide ? 3 : 1;
                    VisualElement strip = null;
                    for (int i = 0; i < shown; ++i)
                    {
                        if (i % tileAcross == 0) strip = RxLine(totals, 0f, i == 0 ? 0f : RxGap);
                        var tile = _model.Tiles[i];
                        if (tileAcross == 1)
                        {
                            var line = RxLine(strip, RxRow);
                            RxLabel(line, tile.Label, 15f, DimColor);
                            RxLabel(line, tile.Value, 16f, SeasonGold, true, 1f, true);
                            continue;
                        }
                        var cell = RxStack(strip, 1f, i % tileAcross == 0 ? 0f : RxGap);
                        RxLabel(RxLine(cell, RxRow), tile.Label, 15f, DimColor);
                        RxLabel(RxLine(cell, RxRow * 1.2f), tile.Value, 24f, SeasonGold, true);
                    }
                }
            }
        }
    }
}
