using System;
using System.Collections.Generic;
using System.Linq;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private readonly Vector2[] _a3Offsets = new Vector2[7];
        private RxBindings _a3HeaderEvents, _a3Layer;
        private VisualElement _a3History, _a3Options, _a3BasicSettings;
        private bool _a3NativeBrowser;
        private readonly List<Button> _a3HeaderKeys = new();
        private ScrollView _a3Sheet;
        private int _a3Pane; // 0 chapter, 1 archive, 2 settings, 3 chapter details
        private string _a3Tab;
        private bool _a3Rail;
        private float _a3LastWheel;
        private const int A3SheetSlot = -50;

        private static readonly string[][] A3Parts =
        {
            new[] { "now", "summary", "wrapped", "timeline", "league" },
            new[] { "league", "timeline", "lab", "now" },
            new[] { "players", "lineup", "injuries", "youth", "fut" },
            new[] { "transfers", "finances" },
            new[] { "awards", "achievements", "career", "wrapped" },
            new[] { "fans", "board", "story", "wrapped" },
            new[] { "outlook", "league", "career" }
        };

        private void A3Hover(RxBindings owner, VisualElement key)
        {
            if (owner == null || key == null) return;
            Try(() =>
            {
                var idle = key.style.backgroundColor;
                var enter = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(
                    new Action<PointerEnterEvent>(_ =>
                    {
                        if (!owner.Retired)
                            key.style.backgroundColor = new StyleColor(Color.Lerp(idle.value, Color.white, .12f));
                    }));
                var leave = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(
                    new Action<PointerLeaveEvent>(_ => { if (!owner.Retired) key.style.backgroundColor = idle; }));
                key.RegisterCallback(enter, TrickleDown.NoTrickleDown);
                owner.Detach.Add(() => key.UnregisterCallback(enter, TrickleDown.NoTrickleDown));
                key.RegisterCallback(leave, TrickleDown.NoTrickleDown);
                owner.Detach.Add(() => key.UnregisterCallback(leave, TrickleDown.NoTrickleDown));
            });
        }

        // Reuse the host's native actions (including their live enabled states and
        // the pointer-up fallback on Close). Never re-create an AI/export action.
        private void A3Header(VisualElement side, bool periods)
        {
            if (side == null || _model?.Document?.Data == null || _model.Message != null ||
                _rxFallback || !_rows || _rxViewport == null || _model.Tabs.Count == 0) return;
            var buttons = new List<Button>();
            void Collect(VisualElement root, int depth)
            {
                if (depth > 5) return;
                for (int i = 0; i < root.childCount; ++i)
                {
                    var child = root.ElementAt(i);
                    var button = child.TryCast<Button>();
                    if (button != null) buttons.Add(button);
                    else Collect(child, depth + 1);
                }
            }
            if (!Try(() => Collect(side, 0))) return;
            var close = buttons.FirstOrDefault(b => b.text == NoEmoji(_model.Close) || b.text == "닫기");
            if (close == null) return;
            _a3HeaderEvents = new RxBindings();
            _a3Options = new VisualElement();
            _a3History = new VisualElement();
            var main = new VisualElement();
            main.style.flexDirection = _rowDirection;
            main.style.alignItems = new StyleEnum<Align>(Align.Center);
            main.style.flexShrink = new StyleFloat(0f);
            string folderLabel = _recapStrings.Get("panel.past.folder");
            string settingsLabel = NoEmoji(_recapStrings.Get("recap.settings"));
            string browserLabel = NoEmoji(_recapStrings.Get("panel.openhtml"));
            var textLabels = new[] { 90, 100, 115 }.Select(n =>
                NoEmoji(_recapStrings.Get("panel.textsize." + n))).ToArray();
            // recap-a3-keys-v1: match the period bar by its string keys (any language), not by Korean words.
            var gearLabels = new[] { "rcu.settings", "rcu.settings.update", "rcu.settings.close" }
                .Select(k => NoEmoji(_recapStrings.Get(k))).ToArray();
            var periodLabels = new[] { "rcu.tab.month", "rcu.tab.half", "rcu.tab.season", "rcu.tab.history" }
                .Select(k => NoEmoji(_recapStrings.Get(k))).ToArray();
            _a3NativeBrowser = false;
            foreach (var b in buttons)
            {
                _a3HeaderKeys.Add(b);
                b.RemoveFromHierarchy();
                b.style.fontSize = new StyleLength(16f);
                b.style.marginBottom = new StyleLength(4f);
                A3Hover(_a3HeaderEvents, b);
                if (ReferenceEquals(b, close)) continue;
                string text = b.text ?? "";
                if (text == settingsLabel || textLabels.Contains(text) || gearLabels.Contains(text)) continue;
                if (text == browserLabel) _a3NativeBrowser = true;
                bool folder = text == folderLabel || text.Contains("폴더");
                bool archive = !folder && (periods && periodLabels.Contains(text) || text.Contains("지난 결산") || text.Contains("시즌 선택") ||
                    text.Length >= 4 && text.Take(4).All(char.IsDigit) ||
                    periods && (text.Contains("월간") || text.Contains("반기") || text.Contains("시즌 전체") || text == "시즌" || text.Contains("월별") || text.Contains("상반기") || text.Contains("하반기")));
                (archive ? _a3History : _a3Options).Add(b);
            }
            void Toggle(string label, int pane)
            {
                var button = MakeButton(label, TileBg, () => RxQueue(() => A3ShowPane(pane)));
                button.style.fontSize = new StyleLength(16f);
                button.style.marginRight = new StyleLength(8f);
                button.style.marginBottom = new StyleLength(4f);
                _a3HeaderKeys.Add(button);
                main.Add(button);
                A3Hover(_a3HeaderEvents, button);
            }
            A3LookKeys(main);
            Toggle(A3ArchiveTitle, 1);
            Toggle("보기 설정", 2);
            main.Add(close);
            // The optional basic period bar can include the title. Keep non-button
            // title content in place; only its actions are folded into the two drawers.
            if (!periods) side.Clear();
            side.Add(main);
        }

        // look-top-v1 (jacob 12-24 "여기서 보기설정 들어가야 결산모양 바꿀수있는데 그거는 여기위로뺴자"): the looks sit in the top
        // bar as one group, the picked one lit; one press repaints. A narrow bar gets the short names and no "결산 모양" label,
        // so the bar never runs over at 125/150% or on a small window.
        private static readonly string[] A3PaintShort = { "지금", "앱", "화이트", "그래픽", "중계" };

        private void A3LookKeys(VisualElement main)
        {
            // The bar's letters are 14–20 px (A3 sizing, 16 × scale ≤ 1.25); with 20 px the whole bar (title, this group, 구단 역사,
            // 보기 설정, 닫기) needs ≈1650 px with the label, ≈1560 px without, ≈1235 px with the short names (cast-look-v1: five looks). The header is built
            // before the panel's own layout is known, so the screen's pixel width decides, with ~10% to spare.
            float px = Math.Max(1f, Screen.width);
            bool full = px >= 1720f, label = px >= 1820f;
            var group = new VisualElement();
            group.style.flexDirection = _rowDirection;
            group.style.alignItems = new StyleEnum<Align>(Align.Center);
            group.style.flexShrink = new StyleFloat(0f);
            group.style.marginRight = new StyleLength(full ? 18f : 10f);
            group.style.marginBottom = new StyleLength(4f);
            if (label)
            {
                var name = Text("결산 모양", 15f, DimColor, wrap: false);
                name.style.marginRight = new StyleLength(8f);
                name.pickingMode = PickingMode.Ignore;
                group.Add(name);
            }
            for (int i = 0; i < A3PaintNames.Length; i++)
            {
                int look = i;
                bool on = _a3Paint == look;
                var key = MakeButton(full ? A3PaintNames[i] : A3PaintShort[i], on ? TabActiveBg : TileBg, () => RxQueue(() =>
                {
                    if (_a3Paint == look) return;
                    _a3Paint = look; _a3PaintBroken = false;
                    if (_model != null) Render(_model, _pageIndex); else A3Reflow();
                }));
                key.style.fontSize = new StyleLength(full ? 15f : 14f);
                if (on) key.style.color = new StyleColor(SeasonGold);
                Pad(key, full ? 11f : 8f, 5f);
                // one joined group: only the outer corners round, a hairline between keys
                float r = 6f;
                key.style.borderTopLeftRadius = key.style.borderBottomLeftRadius = new StyleLength(i == 0 ? r : 0f);
                key.style.borderTopRightRadius = key.style.borderBottomRightRadius = new StyleLength(i == A3PaintNames.Length - 1 ? r : 0f);
                key.style.marginLeft = new StyleLength(i == 0 ? 0f : 1f);
                key.style.marginRight = new StyleLength(0f);
                _a3HeaderKeys.Add(key);
                group.Add(key);
                A3Hover(_a3HeaderEvents, key);
            }
            main.Add(group);
        }

        private void A3Remember()
        {
            if (_rxIndex >= 0 && _rxIndex < _a3Offsets.Length && _rxViews[_rxIndex]?.Scroll is { } scroll)
                Try(() => _a3Offsets[_rxIndex] = scroll.scrollOffset);
        }

        private void A3Restore(ScrollView scroll, Vector2 offset, RxBindings owner)
        {
            if (offset.y <= 0f) return;
            // Wait for the content extent. Assigning scrollOffset to a detached
            // ScrollView clamps it to 0 on the first layout.
            Try(() =>
            {
                var content = scroll.contentContainer;
                EventCallback<GeometryChangedEvent> ready = null;
                bool done = false;
                ready = DelegateSupport.ConvertDelegate<EventCallback<GeometryChangedEvent>>(
                    new Action<GeometryChangedEvent>(_ =>
                    {
                        if (done || owner.Retired || content.layout.height <= 0f) return;
                        done = true;
                        Try(() => scroll.scrollOffset = offset);
                    }));
                content.RegisterCallback(ready, TrickleDown.NoTrickleDown);
                owner.Detach.Add(() => content.UnregisterCallback(ready, TrickleDown.NoTrickleDown));
            });
            Try(() => scroll.scrollOffset = offset);
        }

        private void A3ClosePane(bool restore)
        {
            _a3Layer?.Release();
            _a3Layer = null;
            if (_a3Sheet == null) return;
            _a3Sheet.RemoveFromHierarchy();
            _a3Sheet = null;
            _a3Tab = null;
            _a3Pane = 0;
            _rxOld = false;
            A3ClearArt(A3SheetSlot);
            if (_rxViews[_rxIndex]?.Scroll is { } scroll)
            {
                scroll.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex);
                if (restore)
                {
                    _tabViews[0] = scroll;
                    Try(() => scroll.scrollOffset = _a3Offsets[_rxIndex]);
                }
            }
        }

        private void A3ShowPane(int pane, string id = null)
        {
            if (_rxStage == null || Rx == null) return;
            if (_a3Pane == pane && id == null) { A3ClosePane(true); return; }
            if (_a3Sheet == null) A3Remember();
            A3ClosePane(false);
            _a3Layer = _rxBinding = new RxBindings();
            _a3Pane = pane;
            // This host routes Esc through RxReturn while a secondary view is open.
            _rxOld = true;
            _periodPicked = true;
            _a3Tab = id;
            if (_rxViews[_rxIndex]?.Scroll is { } scroll)
                scroll.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _a3Sheet = _tabViews[0] = RxScroller(_rxStage);
            var page = _a3Sheet.contentContainer;
            try
            {
                var head = RxLine(page, RxRow, 4f);
                RxLabel(head, pane == 1 ? A3ArchiveTitle : pane == 2 ? "보기 설정" :
                    RxNames[_rxIndex] + "   더 보기", 18f, TextColor, true);
                RxButton(head, "돌아가기", () => A3ClosePane(true));
                if (pane == 3)
                {
                    int target = RecapRcx.FindDetail(_model, id);
                    var links = new List<int>();
                    foreach (var part in A3PartsNow)
                    {
                        int i = RecapRcx.FindDetail(_model, part);
                        if (i >= 0 && !links.Contains(i) && _model.Tabs[i].Id != "overview") links.Add(i);
                    }
                    if (target >= 0 && !links.Contains(target) && _model.Tabs[target].Id != "overview") links.Insert(0, target);
                    if (links.Count == 0) { A3ClosePane(true); return; }
                    if (!links.Contains(target)) target = links[0];
                    var tabs = RxLine(page, 0f, RxGap);
                    tabs.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
                    foreach (var i in links)
                    {
                        var tab = _model.Tabs[i];
                        RxButton(tabs, RxDetailTitle(tab), () => A3ShowPane(3, tab.Id), i == target);
                    }
                    var selected = _model.Tabs[target];
                    if (selected.Id == "career") A3CareerStage(page);
                    if (_sideNav) AddDensePage(page, selected);
                    else AddPageContent(page, selected, false);
                }
                else if (pane == 2)
                {
                    var spacing = RxLine(page, RxRow, RxGap);
                    RxLabel(spacing, "간격", 16f, DimColor);
                    void Density(bool loose) { _a3Loose = loose; A3Reflow(); }
                    RxButton(spacing, "촘촘하게", () => Density(false), !A3Loose);
                    RxButton(spacing, "넓게", () => Density(true), A3Loose);
                    var type = RxLine(page, RxRow, RxGap);
                    RxLabel(type, "결산 글자 크기", 16f, DimColor);
                    foreach (int pct in new[] { 100, 125, 150, 200 })
                        RxButton(type, pct + "%", () => { _a3Zoom = pct / 100f; A3Reflow(); },
                            Math.Abs(A3Zoom * 100f - pct) < .5f);
                    A3PaintOptions(page);   // recap-draw-v1
                    var check = Plugin.CareerCheckToast;
                    if (check != null)
                    {
                        var setting = RxLine(page, RxRow, RxGap);
                        var text = Plugin.CheckStrings();
                        RxButton(setting, text.Get(check.Value ? "check.toggle.on" : "check.toggle.off"), () =>
                        {
                            check.Value = !check.Value;
                            A3ClosePane(true);
                        }, check.Value);
                    }
                    if (!_a3NativeBrowser)
                        RxButton(RxLine(page, RxRow, RxGap), "브라우저로 보기", () => OpenInBrowser(Rx.Doc, null));
                    if (_a3Options != null)
                    {
                        _a3Options.RemoveFromHierarchy();
                        page.Add(_a3Options);
                    }
                    // Keep the standalone switches in the settings sheet. No second
                    // navigation tree or per-open re-registration of toggle delegates.
                    _a3BasicSettings ??= RecapSettingsRow();
                    _a3BasicSettings.RemoveFromHierarchy();
                    page.Add(_a3BasicSettings);
                }
                else
                {
                    if (_a3History != null)
                    {
                        _a3History.RemoveFromHierarchy();
                        page.Add(_a3History);
                    }
                    A3Archive(page);
                }
            }
            finally { _rxBinding = null; }
        }

        private void A3Reflow()
        {
            A3ClosePane(true);
            _rxRawWidth = 0;
            _rxMeasure = true;
        }

        private void A3Wheel(VisualElement element, RxBindings owner)
        {
            Try(() =>
            {
                var wheel = DelegateSupport.ConvertDelegate<EventCallback<WheelEvent>>(
                    new Action<WheelEvent>(e =>
                    {
                        if (owner.Retired || !_open || _a3Sheet != null || _rxStage == null ||
                            Math.Abs(e.delta.y) < .001f || _rxPending != null) return;
                        var sc = _rxViews[_rxIndex]?.Scroll;
                        if (sc == null) return;
                        // Never page through a scrollable table, even at its end.
                        if (sc.contentContainer.layout.height > sc.contentViewport.layout.height + 1f &&
                            sc.contentViewport.worldBound.Contains(e.mousePosition)) return;
                        e.StopPropagation();
                        float now = Time.realtimeSinceStartup;
                        if (now - _a3LastWheel < .35f) return; // trackpad inertia must not flip several chapters
                        _a3LastWheel = now;
                        int next = A3Turn(e.delta.y > 0f ? 1 : -1);
                        if (next != _rxIndex) RxQueue(() => RxOpen(next));
                    }));
                element.RegisterCallback(wheel, TrickleDown.TrickleDown);
                owner.Detach.Add(() => element.UnregisterCallback(wheel, TrickleDown.TrickleDown));
            });
        }

        private void A3Frame()
        {
            var split = RxLine(_rxRoot);
            SeasonShare(split, 1f);
            split.style.minHeight = new StyleLength(0f);
            A3Wheel(split, _rxChrome);
            if (_a3Rail)
            {
                var left = new VisualElement();
                RxFixed(left, RxSmall ? 144f : 166f);
                left.style.backgroundColor = new StyleColor(TabBg);
                split.Add(left);
                // Avoid a second scroller where all seven keys already fit.
                var rail = RxHeight >= 460f ? left : RxScroller(left).contentContainer;
                RxLabel(RxLine(rail, RxRow), "  목차    " + (_rxIndex + 1) + " / " + A3Count, 14f, DimColor, true);
                A3StoryButton(rail, true);   // season-story-v1
                for (int i = 0; i < A3Count; ++i)
                {
                    int page = i;
                    RxButton(rail, A3RailName(i), () => RxOpen(page), page == _rxIndex, icon: A3Icon(page));
                }
                var nav = RxLine(rail, RxRow, RxGap);
                if (_rxIndex > 0) RxButton(nav, "이전", () => RxOpen(_rxIndex - 1), false, 1f);
                if (_rxIndex < A3Count - 1) RxButton(nav, "다음", () => RxOpen(_rxIndex + 1), false, 1f);
                A3MidButton(rail, true);
                A3RailOwner(left, nav);
            }
            _rxStage = RxStack(split, 1f, _a3Rail ? RxGap : 0f);
            _rxStage.style.minHeight = new StyleLength(0f);
            if (_a3Rail) return;
            var compact = RxLine(_rxStage);
            compact.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
            A3StoryButton(compact, false);
            for (int i = 0; i < A3Count; i++)
            {
                int page = i;
                RxButton(compact, RxNames[i], () => RxOpen(page), _rxIndex == page);
            }
            A3MidButton(compact, false);
            A3RailOwner(compact, null);
            var body = RxStack(_rxStage);
            body.style.minHeight = new StyleLength(0f);
            _rxStage = body;
        }

        private void A3Title(VisualElement host)
        {
            var head = RxLine(host, RxRow + 4f);
            A3Badge(head, Rx.Doc.Club);
            // The combined fan/press chapter leaves the seventh slot for the outlook.
            string key = _rxIndex == 6 ? "next" : ReportBuilder.ReviewKey(_rxIndex);
            var lines = Rx.Doc.RecapHeadlines;
            string line = null;
            if (!_a3Mid && !lines.TryGetValue(key, out line) && key == "club") lines.TryGetValue("story", out line);
            bool wrap = line != null && RxWidth < 535f + line.Length * 18f;
            RxLabel(head, "  " + RxNames[_rxIndex], 18f, TextColor, true, line == null || wrap ? 1f : 0f);
            if (line != null)
            {
                var lead = RxLabel(wrap ? RxLine(host) : head, wrap ? line : "    " + line, 18f, TextColor, true);
                if (wrap && _wrap) lead.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
                lead.style.fontSize = new StyleLength(Math.Max(18f / _rxPixelsPerUnit, RxType(18f)));
            }
            // recap-a3-fit4 (PC check e22490be R1): a finished season is not a '중간' recap even before the final one opens.
            string status = _a3Mid ? "중간 결산" : Rx.Data.ReadyForFinalReview ? "확정 결산" : Rx.Data.SeasonComplete && A3LeagueOver ? "시즌 종료" : A3LeagueOver ? "리그 종료" : "중간 결산";
            // recap-draw-v11 (12-23 photo: '시즌 종료 2027.05.03' read as the season's end date next to '최종 결산은 6월 1일부터'): the date is when the record was read
            RxLabel(head, status + "   " + Rx.Data.Date?.ToString("yyyy.MM.dd") + (Rx.Data.Date.HasValue ? " 기준" : ""), 14f, SeasonGold, true, 0f);
            if (A3PartsNow.Any(RxHasDetail))
                RxButton(head, "더 보기", () => A3ShowPane(3));
        }
    }
}
