using System;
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

        private const int RxContentsPage = 8;   // rc3 + r2-B: 7 recap pages, 홈 리포트, then 전체 목차
        private static readonly string[] RxNames = { "시즌 요약", "베스트 XI", "기록 왕", "선수단", "영입·방출", "순위·대회", "수상·기록", "홈 리포트", "전체 목차" };
        // Native UI has no web localStorage. Keep the selection local to the panel instance.
        private bool _rxGraphics;
        private bool _rxPlayerDetails, _rxFlowDetails;
        private void RxSetStyle(bool graphics)
        {
            if (_rxGraphics == graphics || _rxRoot == null) return;
            _rxGraphics = graphics;
            Render(_model);
        }
        private readonly RxView[] _rxViews = new RxView[RxNames.Length];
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
                _rxViewport = null;
                _rxDocument = null;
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
            if (!ReferenceEquals(_rxDocument, doc))
            {
                bool same = doc != null && _rxDocument != null &&
                    !string.IsNullOrWhiteSpace(doc.Season) && doc.Season == _rxDocument.Season &&
                    doc.Club == _rxDocument.Club && doc.CareerFolder == _rxDocument.CareerFolder;
                if (!same)
                {
                    _rxPlayerDetails = _rxFlowDetails = false;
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
                back.Add(MakeButton("시즌 요약", TabBg, () => RxQueue(() => RxReturn(0))));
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
                float rail = tier == 2 ? 226f : 0f;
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
            if (refresh || (index == 0 || index == 5 || index == 6) && _rxViews[index]?.Round != _rxMatch)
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
            switch (index)
            {
                case 0: if (_rxGraphics) RcxCoverPage(host); else RxDataSummary(host); break;
                case 1: RxXiView(host, false); break;
                case 2: RxLeadersView(host); break;   // rt-one-v1 (C#): was RxXiView(compare)
                case 3: RxSquadView(host); break;
                case 4: RxMarketView(host); break;
                case 5: RxLeagueView(host); break;
                case 6: RxHonoursView(host); break;
                case 7: RcxHomePage(host); break;
                case RxContentsPage: RxContents(host); break;
            }
            entry.Round = _rxMatch;
            if (host.childCount == 0)
                RxLabel(RxLine(host, RxRow), "이 시즌에는 확인된 항목이 없습니다.", 15f, DimColor);
            if (offset.y > 0f) Try(() => entry.Scroll.scrollOffset = offset);
            _rxBinding = null;
        }
    }
}
