using System;
using System.Linq;
using System.Collections.Generic;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private sealed class RxView
        {
            internal ScrollView Scroll;
            internal readonly RxBindings Events = new();
            internal int Round;
        }

        private const int RxContentsPage = 8;
        // This panel owns its labels. A completed review must not rename a concurrent interim one.
        private readonly string[] RxNames = new string[RxContentsPage + 1];
        private int _rxPeoplePane;
        private bool _rxHomeReport;
        // Comparison borrows the active chapter's scroll slot. No ninth route or extra view cache.
        private bool _rxComparing;
        private Vector2 _rxChapterOffset;

        private void RxToggleComparison()
        {
            if (_rxRoot == null || Rx == null || _rxIndex >= RxContentsPage) return;
            if (!_rxComparing)
                _rxChapterOffset = _rxViews[_rxIndex]?.Scroll?.scrollOffset ?? Vector2.zero;
            _rxComparing = !_rxComparing;
            RxShow(_rxIndex, true, _rxComparing ? Vector2.zero : _rxChapterOffset);
        }

        private void RxLeaveComparison()
        {
            if (!_rxComparing) return;
            _rxComparing = false;
            _rxChapterOffset = Vector2.zero;
            RxDrop(_rxIndex);
        }

        private void RxSetPeoplePane(int tab)
        {
            _rxPeoplePane = tab;
            if (_rxIndex == 2) RxRefresh();
            else { RxDrop(2); RxOpen(2); }
        }

        private void RxBookPeople(VisualElement host)
        {
            var tabs = RxLine(host, RxRow);
            RxButton(tabs, "선수단", () => RxSetPeoplePane(0), _rxPeoplePane == 0, 1f);
            RxButton(tabs, "베스트 XI", () => RxSetPeoplePane(1), _rxPeoplePane == 1, 1f);
            RxButton(tabs, "기록 왕", () => RxSetPeoplePane(2), _rxPeoplePane == 2, 1f);
            if (_rxPeoplePane == 1) RxXiView(host, false);
            else if (_rxPeoplePane == 2) RxLeadersView(host);
            else BookPlayers(host);
        }

        // Preview the frozen document. The existing grouped report still owns the unabridged pages.
        private void RxBookRead(VisualElement host, params string[] sections)
        {
            bool any = false;
            if (_rxIndex == 7 && !Rx.Data.ReadyForFinalReview && Rx.Data.Upcoming.Count > 0)
            {
                var schedule = RxCard(host, "다가오는 경기", 0f, "리그 상대 · 현재 순위와 승점");
                int at = 0;
                foreach (var game in Rx.Data.Upcoming.Take(RxWide ? 16 : 8))
                {
                    var row = RxLedgerLine(schedule, at++);
                    RxLabel(row, game.Date?.ToString("MM.dd"), 13f, DimColor, false, .55f);
                    RxLabel(row, game.Competition, 13f, TextColor, false, 1.3f);
                    RxLabel(row, game.Opponent, 13f, TextColor, true, 1.6f);
                    RxLabel(row, game.Home ? "홈" : "원정", 13f, SeasonGold, true, .55f, true);
                    var opponent = game.League && !game.Friendly && !game.PlayOff && !string.IsNullOrWhiteSpace(game.Opponent)
                        ? Rx.Data.Standings.FirstOrDefault(q => q.Team == game.Opponent) : default;
                    RxLabel(row, opponent.Position > 0 ? opponent.Position + "위" : "", 13f, TextColor, true, .55f, true);
                    RxLabel(row, opponent.Points.HasValue ? opponent.Points + "점" : "", 13f, DimColor, false, .6f, true);
                }
                any = true;
            }
            foreach (string id in sections)
            {
                var source = Rx.Doc.Sections.FirstOrDefault(q => q.Id == id);
                if (source == null) continue;
                VisualElement card = null;
                int n = 0;
                void Pair(string label, string value, bool article = false)
                {
                    if ((!article && n >= (RxWide ? 20 : 12)) || string.IsNullOrWhiteSpace(value)) return;
                    card ??= RxCard(host, source.TabLabel ?? source.Title, any ? RxGap : 0f);
                    any = true;
                    var row = RxLedgerLine(card, n++);
                    // A lead or board objective can occupy more than one line.
                    row.style.height = new StyleLength(StyleKeyword.Auto);
                    row.style.minHeight = new StyleLength(RxUnit(RxLedgerHeight));
                    bool two = !string.IsNullOrWhiteSpace(label);
                    if (two)
                    {
                        var key = RxLabel(row, label, 13f, DimColor);
                        if (_wrap) key.style.whiteSpace = _wrapNormal;
                    }
                    var item = RxLabel(row, value, 13f, TextColor, true, 2f, two);
                    if (_wrap) item.style.whiteSpace = _wrapNormal;
                }
                string heading = null;
                foreach (var block in source.Blocks)
                {
                    if (block is Subheading sub) heading = sub.Text;
                    else if (block is FanFeed feed)
                    {
                        Pair("팬 반응 · 재구성", (feed.MoodLabel + "  " + feed.MoodText).Trim());
                        foreach (var post in feed.Posts.Take(FanFeed.Shown)) Pair(post.Nick, post.Text);
                    }
                    else if (block is Bullets list)
                    {
                        foreach (var line in list.Items) Pair(heading, line);
                    }
                    else if (block is Facts facts) foreach (var (field, textValue) in facts.Items) Pair(field, textValue);
                    else if (block is Newspaper paper)
                    {
                        Pair(null, paper.Headline, true);
                        Pair(null, paper.Subhead, true);
                        Pair(null, paper.Lead, true);
                        foreach (var paragraph in paper.Body) Pair(null, paragraph, true);
                        Pair(paper.QuoteBy, paper.Quote, true);
                        foreach (var item in paper.Side) Pair(paper.SideTitle, item, true);
                        foreach (var fact in paper.Stats) Pair(fact.Label, fact.Value, true);
                    }
                    else if (block is Paragraph p) Pair(null, p.Text);
                    else if (block is Note note && n == 0) Pair(null, note.Text);
                    else if (block is Table table)
                        foreach (var cells in table.Rows.Take(6))
                            Pair(cells.FirstOrDefault(), string.Join("   ", cells.Skip(1)));
                    if (n >= 20 && id != "story") break;
                }
                if (RxHasDetail(id)) RxDetailLink(host, id, (source.TabLabel ?? source.Title) + " 전체 보기");
            }
            if (_rxIndex == 7 && !Rx.Data.ReadyForFinalReview &&
                Rx.Data.Upcoming.Count is > 0 and <= 5 && Rx.Flow.TableCount > 1)
                BookTable(host, 5 + BookMore, RxGap);
            if (!any)
                RxHomeText(host, sections.Contains("finances") ? "확인된 거래와 재정 기록이 없습니다." :
                    sections.Contains("outlook") ? "아직 발표된 일정이나 다음 시즌 계획이 없습니다." :
                    sections.Contains("story") ? "이번 결산에 실린 기사나 칼럼이 없습니다." :
                    "확인된 팬과 구단 소식이 없습니다.", DimColor);
        }

        // Native UI has no web localStorage. Keep the selection local to the panel instance.
        private bool _rxGraphics;
        private bool _rxPlayerDetails, _rxFlowDetails;
        private void RxSetStyle(bool graphics)
        {
            if (_rxGraphics == graphics || _rxRoot == null) return;
            _rxGraphics = graphics;
            Render(_model);
        }
        private readonly RxView[] _rxViews = new RxView[RxContentsPage + 1];
        private RxBindings _rxChrome;
        private VisualElement _rxViewport, _rxRoot, _rxStage;
        private VisualElement _rxTabs, _rxFooter;
        private Vector2 _rxInitialOffset;
        private EventCallback<GeometryChangedEvent> _rxGeometry;
        private ReportDocument _rxDocument;
        private int _rxIndex, _rxTocSelection;
        private bool _rxOld, _rxPixels, _rxMeasure, _rxFallback;
        private float _rxRawWidth, _rxRawHeight;

        // Keep the original model and page number intact. The deck borrows
        // only the visible scroll slot, never inserts synthetic legacy tabs.
        private int RxArtworkSlot => _rxRoot == null ? _pageIndex : -10 - _rxIndex;

        // PNG All temporarily iterates the unchanged projected season tabs.
        // The restoring render must be able to mount RCX even while rebuilding.
        private bool RxAvailable(PanelModel model) =>
            _recapMode == RecapMode.Season && !_recapSettings && !_rxFallback &&
            !(_pngRebuilding && _png is { All: true, Restored: false }) &&
            _rows && _rxViewport != null && model?.Document?.Data != null &&
            model.Message == null && model.Tabs.Count > 0;

        private bool RxDeck => !_rxOld && RxAvailable(_model);

        private void RxDrop(int index)
        {
            var view = _rxViews[index];
            if (view == null) return;
            _rxViews[index] = null;
            view.Events.Release();
            if (_pendingArtwork.Count == 0) return;
            List<ArtworkImage> empty = null;
            foreach (var entry in _pendingArtwork)
            {
                entry.Value.RemoveAll(t => t.Page == -10 - index);
                if (entry.Value.Count == 0) (empty ??= new List<ArtworkImage>()).Add(entry.Key);
            }
            if (empty != null) foreach (var image in empty) _pendingArtwork.Remove(image);
        }

        private void RxTearDown(bool forget)
        {
            if (_rxGeometry != null)
            {
                try { _box?.UnregisterCallback(_rxGeometry, TrickleDown.NoTrickleDown); } catch (Exception) { }
                try { _rxViewport?.UnregisterCallback(_rxGeometry, TrickleDown.NoTrickleDown); } catch (Exception) { }
                _rxGeometry = null;
            }
            _rxMeasure = false;
            _rxPending = null;
            _rxRoute = null;
            _rxChrome?.Release();
            _rxChrome = _rxBinding = null;
            for (int i = 0; i < _rxViews.Length; ++i) RxDrop(i);
            _rxRoot = _rxStage = _rxTabs = _rxFooter = null;
            _rxInitialOffset = Vector2.zero;
            _rxRawWidth = _rxRawHeight = 0;
            Rx = null;
            if (forget)
            {
                _rxComparing = false;
                _rxChapterOffset = Vector2.zero;
                _rxViewport = null;
                _rxDocument = null;
                _rxHomeReport = false; _rxPeoplePane = 0;
                _rxIndex = _rxTocSelection = _rxMatch = 0;
                _rxOld = _rxFallback = _rxPixels = false;
                RcxResetPlayers();
                _rxPlayerDetails = _rxFlowDetails = false;
                RcxResetFlow();
            }
        }

        private void RxPrepare(PanelModel incoming)
        {
            RxTearDown(false);
            var doc = incoming?.Document;
            bool final = doc?.Data?.ReadyForFinalReview == true;
            for (int i = 0; i < RxContentsPage; ++i)
                RxNames[i] = ReportBuilder.ReviewName(i, final);
            RxNames[RxContentsPage] = "전체 목차";
            if (!ReferenceEquals(_rxDocument, doc))
            {
                bool same = doc != null && _rxDocument != null &&
                    !string.IsNullOrWhiteSpace(doc.Season) && doc.Season == _rxDocument.Season &&
                    doc.Club == _rxDocument.Club && doc.CareerFolder == _rxDocument.CareerFolder;
                if (!same)
                {
                    _rxComparing = false;
                    _rxChapterOffset = Vector2.zero;
                    _rxPlayerDetails = _rxFlowDetails = false;
                    _rxHomeReport = false; _rxPeoplePane = 0;
                    _rxIndex = _rxTocSelection = _rxMatch = 0;
                    _rxOld = false;
                    RcxResetFlow();
                }
                _rxFallback = false;
                RcxResetPlayers(); // never carry a PlayerSeason instance across snapshots
                _rxDocument = doc;
            }

            // Only the settings owned by this Ctrl+F6 window may be changed.
            // A constant-pixel root raises a geometry event even on a
            // 16:9 -> 16:9 resize. Never modify a borrowed FM PanelSettings.
            bool deck = !_rxOld && RxAvailable(incoming);
            bool pixels = deck && _settings != null;
            if (_settings != null && pixels != _rxPixels)
            {
                if (Try(() => _settings.scaleMode = pixels
                    ? PanelScaleMode.ConstantPixelSize : PanelScaleMode.ScaleWithScreenSize))
                {
                    _rxPixels = pixels;
                    if (_panelSize != PanelSize.Full)
                    {
                        // Preserve the window's share of the 1920 x 1080 reference.
                        // Its original max-size limits and margins stay in force.
                        bool large = _panelSize == PanelSize.Large;
                        float w = large ? PanelLayout.LargeWidth : PanelLayout.Width;
                        float h = large ? PanelLayout.LargeHeight : PanelLayout.Height;
                        float originalWidth = !large && Plugin.RecapOnly ? RecapLayout.SmallWidth : w;
                        _box.style.width = pixels ? new StyleLength(Length.Percent(100f * w / 1920f)) : new StyleLength(originalWidth);
                        _box.style.height = pixels ? new StyleLength(Length.Percent(100f * h / 1080f)) : new StyleLength(h);
                    }
                }
            }
        }

        private void RxHeader(VisualElement side, bool periodBar = false)
        {
            if (side == null || !RxDeck) return;
            if (periodBar)
            {
                // Basic uses a single row with period, PNG, settings and close actions.
                Try(() => side.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap));
                return;
            }
            // Keep the close action on screen even with a long list of past seasons.
            Try(() =>
            {
                side.style.maxWidth = new StyleLength(Length.Percent(83f));
                for (int i = 0; i < side.childCount; ++i)
                {
                    var line = side.ElementAt(i);
                    line.style.maxWidth = new StyleLength(Length.Percent(100f));
                    line.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
                    for (int n = 0; n < line.childCount; ++n)
                        line.ElementAt(n).style.fontSize = new StyleLength(14f);
                }
            });
        }

        private bool RxMount(PanelModel model)
        {
            if (!RxAvailable(model)) return false;

            if (_rxOld)
            {
                // Run the previous split or grouped tabs below this single return row.
                var back = SeasonLine(35f);
                back.Add(MakeButton("‹ 전체 목차", TabBg, () => RxQueue(() => RxReturn(RxContentsPage))));
                back.Add(MakeButton(RxNames[0], TabBg, () => RxQueue(() => RxReturn(0))));
                _box.Add(back);
                return false;
            }

            // The original projected tabs remain available through 상세 and PNG All.
            Rx = RecapRcx.For(model, _recapStrings);
            if (Rx == null) return false;
            _pageIndex = 0;
            _rxRoute = RxNavigate;
            // Basic artwork readiness and the single-page PNG crop share this body.
            _body = _rxRoot = new VisualElement();
            SeasonShare(_rxRoot, 1f);
            _rxRoot.style.minHeight = new StyleLength(0f);
            _box.Add(_rxRoot);
            try
            {
                _rxGeometry = DelegateSupport.ConvertDelegate<EventCallback<GeometryChangedEvent>>(
                    new Action<GeometryChangedEvent>(_ => { _rxMeasure = true; }));
                _box.RegisterCallback(_rxGeometry, TrickleDown.NoTrickleDown);
                _rxViewport.RegisterCallback(_rxGeometry, TrickleDown.NoTrickleDown);
            }
            catch (Exception e)
            {
                Plugin.L.LogDebug("Season review geometry unavailable: " + e.Message);
                _rxFallback = true;
                Render(model);
                return true;
            }

            // An existing host may already have its final geometry (theme or
            // text-size change). A newly created one settles on its first layout.
            _rxMeasure = true;
            if (_rxRoot.layout.width > 0f && _box.layout.width > 0f && _rxViewport.layout.width > 0f)
                RxDrain();
            return true;
        }

        private void RxReturn(int page)
        {
            _periodPicked = true;
            _rxIndex = page;
            _rxOld = false;
            Render(_model);
        }

        // A single dirty flag coalesces native events. No size, resolution or
        // data query occurs in steady state. Retire handlers outside callbacks.
        private void RxDrain()
        {
            var action = _rxPending;
            _rxPending = null;
            if (!_open || _box == null) { _rxMeasure = false; return; }
            try
            {
                action?.Invoke();
                if (!_rxMeasure) return;
                _rxMeasure = false;
                if (_rxRoot == null || _rxViewport == null) return;
                float width = _box.resolvedStyle.width;
                float root = _rxViewport.resolvedStyle.width;
                int pixels = Screen.width;
                float available = RecapRcx.AvailableWidth(width, root, pixels, _settings != null && !_rxPixels);
                int tier = RecapRcx.Tier(available);
                float h = _box.resolvedStyle.height;
                if (tier < 0 || !float.IsFinite(h) || h <= 0f || !(root > 0f) || pixels <= 0) return;
                float pixelRatio = pixels / root;
                float layout = available / width;
                float inset = Plugin.RecapOnly ? RecapLayout.PaddingX :
                    _panelSize == PanelSize.Full ? PanelLayout.FullScreenPadding :
                    _panelSize == PanelSize.Large ? 20f : PanelLayout.BoxPadding;
                float body = Math.Max(1f, available - (2 * inset + PanelLayout.ScrollBarRoom + 2) * layout);
                float rail = tier == 2 ? 218f : 0f;
                bool reflow = _rxStage == null || RxTier != tier ||
                    Math.Abs(_rxLayoutScale - layout) > .002f || Math.Abs(_rxPixelsPerUnit - pixelRatio) > .002f ||
                    Math.Abs(_rxRawWidth - available) >= 1f || Math.Abs(_rxRawHeight - h) >= 1f;
                if (!reflow) return;
                _rxRawWidth = available;
                _rxRawHeight = h;
                _rxPixelsPerUnit = pixelRatio;
                _rxLayoutScale = layout;
                RxTier = tier;
                RxWidth = Math.Max(1f, body - rail);
                RxHeight = Math.Max(1f, (_rxRoot.layout.height > 0f ? _rxRoot.layout.height : h - 120f) * layout
                    - (tier == 2 ? 1 : 2) * (RxRow + RxGap));
                var offset = _rxViews[_rxIndex]?.Scroll?.scrollOffset ?? _rxInitialOffset;
                _rxInitialOffset = Vector2.zero;
                for (int i = 0; i < _rxViews.Length; ++i) RxDrop(i);
                RxShow(_rxIndex, false, offset);
            }
            catch (Exception e)
            {
                // A missing optional IL2CPP surface must leave the original
                // report, HTML, settings and close action usable.
                _rxFallback = true;
                _rxOld = false;
                Plugin.L.LogWarning("Season review reverted to detail navigation: " + e.Message);
                Render(_model);
            }
        }

        private void RxNavigate(int page, string id)
        {
            if (_rxRoot == null || Rx == null) return;
            _periodPicked = true; // do not let a pending automatic period choice undo a user action
            if (id != null || page >= 0 && page < RxNames.Length) RxLeaveComparison();
            if (id != null)
            {
                int target = RecapRcx.FindDetail(_model, id);
                if (target < 0) { RxShow(RxContentsPage, false, Vector2.zero); return; }
                _rxOld = true;
                Render(_model, target);
                return;
            }
            bool refresh = page == -1;
            if (refresh) page = _rxIndex;
            if (page < 0 || page >= RxNames.Length) return;
            var offset = refresh ? _rxViews[page]?.Scroll?.scrollOffset ?? Vector2.zero : Vector2.zero;
            RxShow(page, refresh, offset);
        }

        private ScrollView RxScroller(VisualElement parent)
        {
            var view = new ScrollView(ScrollViewMode.Vertical);
            view.horizontalScrollerVisibility = ScrollerVisibility.Hidden;
            SeasonShare(view, 1f);
            view.style.minHeight = new StyleLength(0f);
            var style = view.contentContainer.style;
            style.width = style.maxWidth = new StyleLength(Length.Percent(100f));
            style.minWidth = new StyleLength(0f);
            parent.Add(view);
            return view;
        }

        private void RxShow(int index, bool refresh, Vector2 offset)
        {
            bool chrome = _rxStage == null || index != _rxIndex;
            // Retain at most the destination and the previous page (including pending portraits).
            if (chrome)
                for (int i = 0; i < _rxViews.Length; i++)
                    if (i != index && i != _rxIndex) RxDrop(i);
            if (chrome && index == RxContentsPage && _rxIndex < RxContentsPage)
            {
                _bookPick = _rxIndex;
                RxDrop(index);
            }
            _rxIndex = index;
            if (!refresh || chrome || _rxChrome == null)
            {
                _rxChrome?.Release();
                _rxChrome = _rxBinding = new RxBindings();
                _rxStage?.Clear();
                _rxRoot.Clear();
                RxFrame();
            }
            _rxStage.Clear();
            if (refresh || (index == 0 || index == 1 || index == 4) && _rxViews[index]?.Round != _rxMatch)
                RxDrop(index);

            var cached = _rxViews[index];
            if (cached != null)
            {
                _tabViews[0] = cached.Scroll;
                _rxStage.Add(cached.Scroll);
                _rxBinding = null;
                return;
            }

            var entry = _rxViews[index] = new RxView();
            _rxBinding = entry.Events;
            entry.Scroll = _tabViews[0] = RxScroller(_rxStage);
            var host = entry.Scroll.contentContainer;
            if (index == RxContentsPage) RxContents(host);
            else if (_rxComparing)
            {
                var heading = RxLine(host, RxRow);
                RxLabel(heading, "지난 시즌 대비", 18f, TextColor, true);
                RxButton(heading, "‹ " + RxNames[index], RxToggleComparison, true);
                BookSeasonComparison(host);
            }
            else
            {
                var heading = RxLine(host, RxRow);
                RxLabel(heading, index == 0 ? ReportBuilder.ReviewTitle(Rx.Data) : RxNames[index], 18f, TextColor, true);
                if (index == 0)
                    RxButton(heading, _rxHomeReport ? "표지" : "홈 리포트", () => { _rxHomeReport = !_rxHomeReport; RxRefresh(); });
                RxButton(heading, "상세 비교", RxToggleComparison);
                switch (ReportBuilder.ReviewKey(index))
                {
                    case "home":
                        if (_rxHomeReport) RcxHomePage(host);
                        else if (_rxGraphics) RcxCoverPage(host);
                        else BookCover(host);
                        break;
                    case "table": BookLeague(host); break;
                    case "players": RxBookPeople(host); break;
                    case "market": BookMarket(host); break;
                    case "honours": RxHonoursView(host); break;
                    case "club": RxBookRead(host, "fans", "board"); break;
                    case "story": RxBookRead(host, "story", "wrapped"); break;
                    case "next": RxBookRead(host, "outlook"); break;
                }
            }
            entry.Round = _rxMatch;
            if (host.childCount == 0)
                RxLabel(RxLine(host, RxRow), "이 시즌에는 확인된 항목이 없습니다.", 15f, DimColor);
            if (offset.y > 0f) Try(() => entry.Scroll.scrollOffset = offset);
            _rxBinding = null;
        }
    }
}
