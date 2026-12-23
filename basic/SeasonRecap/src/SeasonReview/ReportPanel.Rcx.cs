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

        private const int RxContentsPage = 7;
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
                var schedule = RxCard(host, "다가오는 경기", 0f, Rx.Doc.Season);
                int at = 0;
                foreach (var game in Rx.Data.Upcoming.Take(RxWide ? 16 : 8))
                {
                    var row = RxLedgerLine(schedule, at++);
                    RxLabel(row, game.Date?.ToString("MM.dd"), 13f, DimColor, false, .55f);
                    RxLabel(row, game.Competition, 13f, TextColor, false, 1.3f);
                    RxLabel(row, game.Opponent, 13f, TextColor, true, 1.6f);
                    RxLabel(row, game.Home ? "홈" : "원정", 13f, SeasonGold, true, .55f, true);
                }
                any = true;
            }
            foreach (string id in sections)
            {
                var source = Rx.Doc.Sections.FirstOrDefault(q => q.Id == id);
                if (source == null) continue;
                VisualElement card = null;
                int n = 0;
                void Pair(string label, string value)
                {
                    if (n >= (RxWide ? 20 : 12) || string.IsNullOrWhiteSpace(value)) return;
                    card ??= RxCard(host, source.TabLabel ?? source.Title, any ? RxGap : 0f);
                    any = true;
                    var row = RxLedgerLine(card, n++);
                    if (!string.IsNullOrWhiteSpace(label)) RxLabel(row, label, 13f, DimColor);
                    RxLabel(row, value, 13f, TextColor, true, 2f, !string.IsNullOrWhiteSpace(label));
                }
                foreach (var block in source.Blocks)
                {
                    if (block is Facts facts) foreach (var (field, textValue) in facts.Items) Pair(field, textValue);
                    else if (block is Newspaper paper)
                    {
                        Pair(null, paper.Headline);
                        Pair(null, paper.Subhead);
                        Pair(null, paper.Lead);
                    }
                    else if (block is Paragraph p) Pair(null, p.Text);
                    else if (block is Table table)
                        foreach (var cells in table.Rows.Take(6))
                            Pair(cells.FirstOrDefault(), string.Join("   ", cells.Skip(1)));
                    if (n >= 20) break;
                }
                if (RxHasDetail(id)) RxDetailLink(host, id, (source.TabLabel ?? source.Title) + " 전체 보기");
            }
            if (!any) RcxHomePage(host);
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
        private int RxArtworkSlot => _rxRoot == null ? _pageIndex :
            _a3Sheet != null ? A3SheetSlot : -10 - _rxIndex;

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
            A3ClearArt(-10 - index);
        }

        private void A3ClearArt(int slot)
        {
            if (_pendingArtwork.Count == 0) return;
            List<ArtworkImage> empty = null;
            foreach (var entry in _pendingArtwork)
            {
                entry.Value.RemoveAll(t => t.Page == slot);
                if (entry.Value.Count == 0) (empty ??= new List<ArtworkImage>()).Add(entry.Key);
            }
            if (empty != null) foreach (var image in empty) _pendingArtwork.Remove(image);
        }

        private void RxTearDown(bool forget)
        {
            if (!forget && _a3Sheet == null) A3Remember();
            A3ClosePane(false);
            _a3HeaderEvents?.Release();
            _a3HeaderEvents = null;
            _a3HeaderKeys.Clear();
            _a3BasicSettings = _a3Options = _a3History = null;
            if (_rxGeometry != null)
            {
                try { _rxRoot?.UnregisterCallback(_rxGeometry, TrickleDown.NoTrickleDown); } catch (Exception) { }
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
            _rxLayoutScale = _rxPixelsPerUnit = 1f;
            RxWidth = RxHeight = 0;
            if (forget) Array.Clear(_a3Offsets, 0, _a3Offsets.Length);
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
            RxNames[0] = final ? "시즌 결산" : "지금까지";
            RxNames[1] = "순위·대회";
            RxNames[2] = "선수";
            RxNames[3] = "이적·재정";
            RxNames[4] = "수상·기록";
            RxNames[5] = "팬·구단·신문";
            RxNames[6] = final ? "다음 시즌" : "다음 일정";
            _rxIndex = Math.Clamp(_rxIndex, 0, RxContentsPage - 1);
            if (!ReferenceEquals(_rxDocument, doc))
            {
                bool same = doc != null && _rxDocument != null &&
                    !string.IsNullOrWhiteSpace(doc.Season) && doc.Season == _rxDocument.Season &&
                    doc.Club == _rxDocument.Club && doc.CareerFolder == _rxDocument.CareerFolder;
                if (!same)
                {
                    Array.Clear(_a3Offsets, 0, _a3Offsets.Length);
                    _a3FirstDeal = _a3FirstPlayer = 0;
                    _a3RosterKey = A3RosterKey.Apps;
                    _a3Ascending = false;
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

            // Never write the FM-provided root or another overlay's PanelSettings.
            _rxPixels = false;
            // recap-a3-scale-v1: only the season deck uses the 1920x1080 A3 scale. Month/half/history/settings
            // keep the host's FM-zoom reference (RecapReference, MatchWidthOrHeight 0.5), restored here.
            if (_settings == null) return;
            bool deck = !_rxOld && RxAvailable(incoming);
            if (deck && !_a3ScaleSaved)
            {
                Try(() =>
                {
                    _a3SavedMode = _settings.scaleMode;
                    _a3SavedRef = _settings.referenceResolution;
                    _a3SavedMatchMode = _settings.screenMatchMode;
                    _a3SavedMatch = _settings.match;
                    _settings.scaleMode = PanelScaleMode.ScaleWithScreenSize;
                    _settings.referenceResolution = new Vector2Int(1920, 1080);
                    _settings.screenMatchMode = PanelScreenMatchMode.Expand;
                    _a3ScaleSaved = true;
                });
            }
            else if (!deck && _a3ScaleSaved)
            {
                Try(() =>
                {
                    _settings.scaleMode = _a3SavedMode;
                    _settings.referenceResolution = _a3SavedRef;
                    _settings.screenMatchMode = _a3SavedMatchMode;
                    _settings.match = _a3SavedMatch;
                });
                _a3ScaleSaved = false;
            }
        }

        private bool _a3ScaleSaved;
        private PanelScaleMode _a3SavedMode;
        private Vector2Int _a3SavedRef;
        private PanelScreenMatchMode _a3SavedMatchMode;
        private float _a3SavedMatch;

        private void RxHeader(VisualElement side, bool periodBar = false)
        {
            if (!RxDeck) return;
            A3Header(side, periodBar);
        }

        private void A3RailOwner(VisualElement tabs, VisualElement footer)
        {
            _rxTabs = tabs;
            _rxFooter = footer;
        }

        private void A3Archive(VisualElement page)
        {
            A3CareerStage(page);
            // Standalone reports can contain snapshots without any external report files.
            var past = Rx.Data.PastSeasons.Where(s => A3Layout.Known(s.Season) &&
                    s.Season != Rx.Data.Season && s.Played > 0)
                .GroupBy(s => s.Season, StringComparer.Ordinal).Where(g => g.Count() == 1)
                .OrderByDescending(g => g.Key, StringComparer.Ordinal).Select(g => g.First()).ToArray();
            if (past.Length == 0) return;
            int index = Array.FindIndex(past, s => s.Season == _a3Tab);
            if (index >= 0)
            {
                var season = past[index];
                A3Stats(page, ("승점", season.Points.ToString(), season.Season),
                    ("경기", season.Played.ToString(), season.Division),
                    ("승", season.Won.ToString(), null), ("무", season.Drawn.ToString(), null),
                    ("패", season.Lost.ToString(), null),
                    ("득점 / 실점", season.GoalsFor + " / " + season.GoalsAgainst, null));
            }
            var rows = past.Select(s => new string[] { s.Season, s.Division,
                s.Position > 0 ? s.Position + "위" : null, s.Played.ToString(), s.Points.ToString() });
            A3Table(page, "지난 시즌", new[] { "시즌", "대회", "순위", "경기", "승점" }, rows, past.Length,
                left: 2, highlight: index, pick: i => A3ShowPane(1, past[i].Season));
        }

        // Compatibility implementation is retained for hosts without the deck.
        private void RxLegacyHeader(VisualElement side, bool periodBar = false)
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

            // Details stay inside the current stage. Never expose the projected rail.
            Rx = RecapRcx.For(model, _recapStrings);
            if (Rx == null) return false;
            _a3Venue = RecapStage.Automatic ? RecapStage.FromDivision(Rx.Data.Division) ?? RecapStage.Digital : null;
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
                _rxRoot.RegisterCallback(_rxGeometry, TrickleDown.NoTrickleDown);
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
            if (_a3Sheet != null) { A3ClosePane(true); return; }
            _rxIndex = Math.Clamp(page, 0, RxContentsPage - 1);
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
                float h = _box.resolvedStyle.height;
                float contentHeight = _rxRoot.layout.height;
                if (!float.IsFinite(width) || width <= 0f || !float.IsFinite(root) || root <= 0f ||
                    !float.IsFinite(h) || h <= 0f || !float.IsFinite(contentHeight) || contentHeight <= 0f || pixels < 1) return;
                float ratio = pixels / root;
                float available = width * ratio;
                float scale = A3Layout.Scale(available, h * ratio, A3Zoom);
                float layout = ratio / scale;
                int tier = available >= 2050f && available / scale >= 1840f ? 2 :
                    available / scale < 1500f ? 0 : 1;
                if (_rxStage != null && RxTier == tier &&
                    Math.Abs(_rxLayoutScale - layout) <= .002f && Math.Abs(_rxPixelsPerUnit - ratio) <= .002f &&
                    Math.Abs(_rxRawWidth - available) < 1f && Math.Abs(_rxRawHeight - contentHeight) < 1f) return;
                _rxRawWidth = available;
                _rxRawHeight = contentHeight;
                _rxPixelsPerUnit = ratio;
                _rxLayoutScale = layout;
                float buttonFont = Math.Max(14f / ratio, 16f * Math.Min(scale, 1.25f) / ratio);
                foreach (var key in _a3HeaderKeys) key.style.fontSize = new StyleLength(buttonFont);
                RxTier = tier;
                float widthInUnits = _rxRoot.layout.width * layout;
                _a3Rail = widthInUnits >= 1040f;
                float rail = _a3Rail ? (RxSmall ? 144f : 166f) + RxGap : 0f;
                RxWidth = Math.Max(1f, widthInUnits - rail - PanelLayout.ScrollBarRoom * layout);
                RxHeight = Math.Max(1f, contentHeight * layout - RxRow - 4f - (_a3Rail ? 0f : RxRow * 2f));
                int pane = _a3Pane;
                string tab = _a3Tab;
                if (_a3Sheet == null) A3Remember();
                else A3ClosePane(false);
                if (_rxInitialOffset.y > 0f) _a3Offsets[_rxIndex] = _rxInitialOffset;
                _rxInitialOffset = Vector2.zero;
                for (int i = 0; i < _rxViews.Length; ++i) RxDrop(i);
                RxShow(_rxIndex, false, _a3Offsets[_rxIndex]);
                if (pane > 0) A3ShowPane(pane, tab);
            }
            catch (Exception e)
            {
                // A missing optional IL2CPP surface must leave the original
                // report, HTML, settings and close action usable.
                _rxFallback = true;
                _rxOld = false;
                Plugin.L.LogWarning("Season review reverted to detail navigation: " + e);
                Render(_model);
            }
        }

        private void RxNavigate(int page, string id)
        {
            if (_rxRoot == null || Rx == null) return;
            _periodPicked = true; // do not let a pending automatic period choice undo a user action
            if (id != null)
            {
                if (RxHasDetail(id)) A3ShowPane(3, id);
                return;
            }
            bool refresh = page == -1;
            if (refresh) page = _rxIndex;
            if (page < 0 || page >= RxContentsPage) return;
            if (_a3Sheet != null) A3ClosePane(true);
            if (page == _rxIndex && !refresh && _rxStage != null) return;
            A3Remember();
            RxShow(page, refresh, _a3Offsets[page]);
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
            // recap-a3-fit6 (PC 12-23: white default scroll bar pressed against the tables): a thin dark bar with a
            // gap before it. Any part the game's UI build lacks is skipped and the default bar stays.
            style.paddingRight = new StyleLength(RxUnit(8f));
            Try(() =>
            {
                var bar = view.verticalScroller;
                bar.style.width = new StyleLength(RxUnit(8f));
                bar.style.backgroundColor = new StyleColor(new Color(0f, 0f, 0f, .25f));
                bar.style.borderLeftWidth = bar.style.borderRightWidth = bar.style.borderTopWidth = bar.style.borderBottomWidth = new StyleFloat(0f);
                bar.lowButton.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                bar.highButton.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                VisualElement Find(VisualElement root, string name)
                {
                    if (root == null) return null;
                    if (root.name == name) return root;
                    for (int i = 0; i < root.childCount; i++)
                        if (Find(root.ElementAt(i), name) is { } hit) return hit;
                    return null;
                }
                var track = Find(bar.slider, "unity-tracker");
                if (track != null)
                {
                    track.style.backgroundColor = new StyleColor(new Color(0f, 0f, 0f, 0f));
                    track.style.borderLeftWidth = track.style.borderRightWidth = track.style.borderTopWidth = track.style.borderBottomWidth = new StyleFloat(0f);
                }
                var drag = Find(bar.slider, "unity-dragger");
                if (drag != null)
                {
                    drag.style.backgroundColor = new StyleColor(Color.Lerp(TitleBg, DimColor, .55f));
                    drag.style.borderLeftWidth = drag.style.borderRightWidth = drag.style.borderTopWidth = drag.style.borderBottomWidth = new StyleFloat(0f);
                    drag.style.borderTopLeftRadius = drag.style.borderTopRightRadius = drag.style.borderBottomLeftRadius =
                        drag.style.borderBottomRightRadius = new StyleLength(RxUnit(4f));
                    drag.style.left = new StyleLength(0f);
                    drag.style.width = new StyleLength(RxUnit(8f));
                }
            });
            parent.Add(view);
            return view;
        }

        // Retained for source migration only. The new router never enters these pages.
        private void RxLegacyBack()
        {
            var back = SeasonLine(35f);
            back.Add(MakeButton("‹ 전체 목차", TabBg, () => RxQueue(() => RxReturn(RxContentsPage))));
            back.Add(MakeButton(RxNames[0], TabBg, () => RxQueue(() => RxReturn(0))));
            _box.Add(back);
        }

        private void RxLegacyBody(VisualElement host, int index)
        {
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
        }

        private void RxShow(int index, bool refresh, Vector2 offset)
        {
            bool chrome = _rxStage == null || index != _rxIndex;
            // Retain at most the destination and the previous page (including pending portraits).
            if (chrome)
                for (int i = 0; i < _rxViews.Length; i++)
                    if (i != index && i != _rxIndex) RxDrop(i);
            _rxIndex = index;
            if (!refresh || chrome || _rxChrome == null)
            {
                _rxChrome?.Release();
                _rxChrome = _rxBinding = new RxBindings();
                _rxStage?.Clear();
                _rxRoot.Clear();
                A3Frame();
            }
            _rxStage.Clear();
            if (refresh || (index == 0 || index == 1 || index == 4) && _rxViews[index]?.Round != _rxMatch)
                RxDrop(index);

            var cached = _rxViews[index];
            if (cached != null)
            {
                _tabViews[0] = cached.Scroll;
                _rxStage.Add(cached.Scroll);
                Try(() => cached.Scroll.scrollOffset = offset);
                _rxBinding = null;
                return;
            }

            var entry = _rxViews[index] = new RxView();
            _rxBinding = entry.Events;
            entry.Scroll = _tabViews[0] = RxScroller(_rxStage);
            var host = entry.Scroll.contentContainer;
            A3Title(host);
            A3Draw(host, index);
            entry.Round = _rxMatch;
            A3Restore(entry.Scroll, offset, entry.Events);
            _rxBinding = null;
        }
    }
}
