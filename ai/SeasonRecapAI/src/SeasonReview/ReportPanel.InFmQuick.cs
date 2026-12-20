using System;
using System.Collections.Generic;
using System.Globalization;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // A click asks the existing checklist host first. The local grid is still
        // usable without the desktop app or when its checklist window is disabled.
        private static readonly (string Id, string Name)[] QuickItems = {
            ("cap","비서 자막"), ("pp","선수 기록 판"), ("bar","점수 띠"), ("info","경기 기록"),
            ("goal","골 연출 (GOAL!)"), ("scorer","득점자 카드"), ("subcard","교체 카드"),
            ("othergoal","다른 경기 골"), ("pktrack","승부차기"),
            ("lineup","선발 카드"), ("mcard","경기 카드"), ("ht","하프타임 카드"), ("ft","경기 끝 카드"),
            ("notice","짧은 알림"), ("note","이야기 카드"), ("coin","코인 후원"), ("recap","결산 최근 경기"), ("month","월간 · 시즌")
        };
        private static readonly string[] QuickIdsLook = { "a", "b", "c", "d", "e", "f", "g" };
        private static readonly string[] QuickNames = { "A 클럽 임팩트", "B 데이터 데스크", "C 나이트 매치",
            "D 터치라인", "E 골 특보", "F 홈 엔드", "G 그라운드 라이트" };
        private static readonly string[] QuickShort = { "A 클럽", "B 데이터", "C 나이트", "D 터치라인", "E 골 특보", "F 홈 엔드", "G 그라운드" };
        private static readonly (int First, int Count, string Title, string Page)[] QuickPages = {
            (0, 4, "늘 떠 있는 것", "1 / 4"), (4, 5, "골 · 큰 순간", "2 / 4"),
            (9, 4, "경기 전 · 하프타임 · 끝", "3 / 4"), (13, 5, "알림 · 기타", "4 / 4")
        };
        private static int QuickIndex(int page, int slot)
        {
            var group = QuickPages[page];
            return (uint)slot < (uint)group.Count ? group.First + slot : -1;
        }

        private sealed class QuickView
        {
            public GameObject Host;
            public PanelSettings Settings;
            public VisualElement Box, Head, Body, Min, Close, Arrow, Rule;
            public Label Look, LookKey, Group, Page, Status;
            public VisualElement Icon;
            public readonly Label[] Chip = new Label[7], Names = new Label[6], State = new Label[6], Overlay = new Label[4];
            public readonly VisualElement[] Cells = new VisualElement[6];
            public readonly List<object> Events = new(20);
            public int PageIndex, ScreenW, ScreenH;
            public bool Open, MouseDown, Parked, HadPp, Pending, GearHidden;
            public float K, U, X, Y, Width, Height;
            public long Session;
        }

        private QuickView _quick;
        private readonly InFmMover _mvQuick = new("quick", false, true);
        private bool _quickOn, _quickBroken, _quickLive;
        private int _quickMask, _quickLook = 4;
        private int _quickOverlay;
        private bool _quickFamily;
        private const int QuickOpenH = 342;
        private static string QuickOverlayName(int i) => i switch { 1 => "B 터치라인", 2 => "C 호외", 3 => "앱 테마", _ => "A 중계석" };
        private static string QuickOverlayId(int i) => i switch { 1 => "b", 2 => "c", 3 => "auto", _ => "a" };
        private Rect _quickPpBounds;
        private const string QuickMoveHint = "제목을 끌어 이동";
        private static readonly Color QuickPale = P4Rgb(0xF4F7FB), QuickSoft = P4Rgb(0xBCC9D3),
            QuickGreen = P4Rgb(0x79F0C9), QuickDark = P4Rgb(0x11202B);
        private InFmLook QuickPalette => _igLook;
        private Color QuickText => QuickPalette.Modern ? QuickPalette.Text : QuickPale;
        private Color QuickMute => QuickPalette.Modern ? QuickPalette.Dim : QuickSoft;
        private Color QuickMint => QuickPalette.Modern ? QuickPalette.Assist : QuickGreen;
        private Color QuickInk => QuickPalette.Modern ? QuickPalette.OnAccent : QuickDark;

        // All identifiers below are the web editor's pieces keys, never FM commands.
        private bool QuickLegacy(string id) => id switch
        {
            "pp" => _ppOn, "scorer" => _scorerOn, "goal" => _igOn, "cap" => _capOn,
            "bar" => _barOn, "info" => _infoOn, "ht" => _htOn, "ft" => _ftOn,
            "note" => _noteOn, "mcard" => _mcardOn, "notice" => _noticeOn,
            "coin" => _coinOn, "lineup" => _lineupOn, "recap" => _recapOn, "month" => _monthOn,
            _ => _infmNamed?.Contains(id) == true
        };

        private void QuickSwitches()
        {
            if (_quickBroken) return;
            bool json = InFmCfg.HasSelection;
            int bits = 0;
            for (int i = 0; i < QuickItems.Length; i++)
            {
                string id = QuickItems[i].Id;
                if (_overlayWeb && id is ("bar" or "scorer" or "ht" or "ft")) continue;
                if (id == "bar" ? BarShown : json ? InFmCfg.PieceOn(id) : QuickLegacy(id)) bits |= 1 << i;
            }
            int look = Array.IndexOf(QuickIdsLook, InFmCfg.GoalLook);
            if (look < 0) look = 4;
            bool family = InFmCfg.GetBool("ui", "panelFamily", false);
            int overlay = InFmCfg.GetStr("ui", "ovlook", "a") switch { "b" => 1, "c" => 2, "auto" => 3, _ => 0 };
            bool changed = bits != _quickMask || look != _quickLook || _quickOverlay != overlay || _quickFamily != family;
            _quickOverlay = overlay;
            _quickFamily = family;
            _quickLook = look;
            _quickMask = bits;
            _quickOn = Screen.width >= 480 && Screen.height >= 300 && InFmCfg.QuickEnabledFor(bits != 0);
            if (!_quickOn) _sevenQuickHiddenSession = long.MinValue;
            var q = _quick;
            if (InFmCfg.TakePlaceReset("quick"))
            {
                _mvQuick.ResetQuick();
                if (q != null) PlaceQuick(q);
            }
            if (q == null || !_quickOn) return;
            if (q.ScreenW != Screen.width || q.ScreenH != Screen.height ||
                !Mathf.Approximately(q.K, PpPanelScale())) { DropQuick(); return; }
            if (changed) PaintQuick(q);
            if (q.Pending && !InFmCfg.QuickBusy)
            {
                q.Pending = false;
                string error = InFmCfg.QuickError;
                if (q.Status != null) q.Status.text = string.IsNullOrEmpty(error) ? "저장했어요" : error;
            }
            if (InFmCfg.QuickPlaceError && q.Open && q.Status != null && q.Status.text != "위치를 저장하지 못했어요")
                q.Status.text = "위치를 저장하지 못했어요";
        }

        private void QuickChange(QuickView q, string style, int index)
        {
            if (!q.Open || q.Pending || InFmCfg.QuickBusy || !_quickOn ||
                !ReferenceEquals(q, _quick) || _ifAside || _open || !LiveMatch.LiveNow) return;
            string[] seed = null;
            if (!InFmCfg.HasSelection)
            {
                var on = new List<string>(QuickItems.Length);
                for (int i = 0; i < QuickItems.Length; i++)
                    if ((_quickMask & (1 << i)) != 0) on.Add(QuickItems[i].Id);
                seed = on.ToArray();
            }
            if (style != null && index == -2)
                q.Pending = InFmCfg.QueueOverlayLook(style, seed);
            else if (style != null)
                q.Pending = InFmCfg.QueueQuickLook(style, seed);
            else if (_overlayWeb && (uint)index < (uint)QuickItems.Length && QuickItems[index].Id is ("bar" or "scorer" or "ht" or "ft"))
            {
                q.Status.text = "별도 창 모드 · 앱 설정에서 표시 방식을 바꿀 수 있어요";
                return;
            }
            else if ((uint)index < (uint)QuickItems.Length)
                q.Pending = InFmCfg.QueueQuickPiece(QuickItems[index].Id, (_quickMask & (1 << index)) == 0, seed);
            else return;
            // Show the actual state until the worker publishes its result via PollAsked.
            q.Status.text = q.Pending ? "저장 중…" : "설정을 다시 확인해 주세요";
        }

        // Same mover, 1920-base placement file, mouse deltas and drag ownership.
        // Quick has fixed sizes and a momentary fold. Never install resize grips,
        // register a hover action or set _closedMatch for this header.
        private sealed partial class InFmMover
        {
            private bool _quickMoved;
            internal void InitQuick(ReportPanel owner, float unit)
            {
                _owner = owner;
                if (!_loaded) Load();
                _defX = 15f * unit;
                _defY = 60f * unit;
                Folded = true;
                ClearHot();
            }
            internal void ResetQuick()
            {
                ClearHot();
                _x = _y = -1f;
                _savedScale = HasCustomPos = false;
            }
            internal void PressQuick(float x, float y)
            {
                if (_dragging || !GetCursorPos(out _dragFrom)) return;
                _dragX = x; _dragY = y;
                _quickMoved = false;
                _dragging = true;
            }
            internal bool QuickHeld => _dragging;
            internal void TrackQuick(ReportPanel owner, QuickView q, bool down)
            {
                if (!_dragging) return;
                if (!GameHasFocus() || !GetCursorPos(out var point)) { ClearHot(); return; }
                int dx = point.X - _dragFrom.X, dy = point.Y - _dragFrom.Y;
                if (Math.Abs(dx) >= 5 || Math.Abs(dy) >= 5) _quickMoved = true;
                if (_quickMoved)
                {
                    float x = Mathf.Max(0f, _dragX + dx / q.K), y = Mathf.Max(0f, _dragY + dy / q.K);
                    if (x != _x || y != _y)
                    {
                        _x = x; _y = y;
                        HasCustomPos = true;
                        owner.PlaceQuick(q);
                    }
                }
                if (down) return;
                _dragging = false;
                if (!_quickMoved)
                {
                    if (q.Open || !LiveServer.TryOpenChecklist()) owner.ExpandQuick(q, !q.Open);
                    return;
                }
                _x = q.X; _y = q.Y;
                float k = InFmTextK();
                InFmCfg.QueueQuickPlace((_x * k).ToString("0", CultureInfo.InvariantCulture) + " " +
                    (_y * k).ToString("0", CultureInfo.InvariantCulture) + _size.Format(false));
            }
        }

        private const float QuickClosedW = 136f;

        // qk-icon-v1: three slider rails with knobs, drawn from boxes (no texture to load), gold like the chips.
        private VisualElement QuickSliders(VisualElement parent, float u, float x, float y)
        {
            var icon = QuickBox(parent, u, x, y, 24, 37);
            icon.pickingMode = PickingMode.Ignore;
            Color gold = QuickPalette.Modern ? QuickPalette.Accent : P4Rgb(0xFFCA64);
            Color back = QuickPalette.Modern ? (QuickPalette.Id == "b" ? QuickPalette.Cell : QuickPalette.Head) : P4Rgb(0x121C28);
            float[] rows = { 13f, 18.5f, 24f }, knobs = { 8f, 15f, 10f };
            for (int i = 0; i < 3; i++)
            {
                var rail = QuickBox(icon, u, 3, rows[i] - .9f, 18, 1.8f);
                rail.style.backgroundColor = new StyleColor(gold);
                rail.pickingMode = PickingMode.Ignore;
                var knob = QuickBox(icon, u, knobs[i] - 2.8f, rows[i] - 2.8f, 5.6f, 5.6f);
                knob.pickingMode = PickingMode.Ignore;
                knob.style.backgroundColor = new StyleColor(back);
                knob.style.borderTopWidth = knob.style.borderBottomWidth = knob.style.borderLeftWidth = knob.style.borderRightWidth = new StyleFloat(1.7f * u);
                knob.style.borderTopColor = knob.style.borderBottomColor = knob.style.borderLeftColor = knob.style.borderRightColor = new StyleColor(gold);
                knob.style.borderTopLeftRadius = knob.style.borderTopRightRadius = knob.style.borderBottomLeftRadius = knob.style.borderBottomRightRadius = new StyleLength(2.8f * u);
            }
            return icon;
        }

        private static VisualElement QuickBox(VisualElement parent, float u, float x, float y, float w, float h)
        {
            var b = new VisualElement { pickingMode = PickingMode.Ignore };
            CaptionRect(b, x * u, y * u, w * u, h * u);
            parent.Add(b);
            return b;
        }

        private Label QuickLabel(VisualElement parent, float u, float x, float y, float w, float h,
            string text, float font, Color colour, bool center = false)
        {
            var b = GoalLabel(text, font * u, colour, bold: true);
            b.pickingMode = PickingMode.Ignore;
            b.enableRichText = false;
            CaptionRect(b, x * u, y * u, w * u, h * u);
            b.style.unityTextAlign = new StyleEnum<TextAnchor>(center ? TextAnchor.MiddleCenter : TextAnchor.MiddleLeft);
            b.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            b.style.overflow = _hidden;
            b.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
            parent.Add(b);
            return b;
        }

        // No full-screen PickingMode.Position element. A click on the pitch remains a
        // single ordinary FM click. Only our own controls stop propagation.
        private void QuickBind(QuickView q, VisualElement b, Action act)
        {
            b.pickingMode = PickingMode.Position;
            var cb = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(
                InFmCost.Bind<PointerDownEvent>(e =>
                {
                    if (e.button != 0 || !ReferenceEquals(_quick, q) || q.Parked || _ifAside ||
                        _open || !_quickOn || _activeResize != null || !GameHasFocus()) return;
                    e.StopPropagation();
                    q.MouseDown = true;
                    try { act(); }
                    catch (Exception ex) { QuickFailure(ex); }
                }));
            b.RegisterCallback(cb, TrickleDown.TrickleDown);
            q.Events.Add(cb);
        }

        private void BuildQuick()
        {
            if (Screen.width < 480 || Screen.height < 300) return;
            var q = _quick = new QuickView { ScreenW = Screen.width, ScreenH = Screen.height,
                Session = OverlayMatchSerial, K = PpPanelScale() };
            // High DPI can leave only 853 × 480 logical pixels. Keep the smallest label at
            // 11 px when the expanded panel fits between the two protected match strips.
            float fit = Mathf.Min((q.ScreenW - 12f) / 322f, (q.ScreenH * .89f - 5f) / (QuickOpenH + 60f));
            float column = Mathf.Max(Mathf.Min(.96f, fit), (q.ScreenW * .25f - 12f) / 322f);
            q.U = Mathf.Min(Mathf.Clamp(q.ScreenH / 819f, 1f, 1.45f), Mathf.Min(column, fit)) / q.K;
            float u = q.U;
            var (host, root, _) = CreateDocument(OwnName + "InFmQuick", 3.1f, out var settings);
            q.Host = host; q.Settings = settings;
            root.pickingMode = PickingMode.Ignore;
            _mvQuick.InitQuick(this, u);
            q.Box = QuickBox(root, u, 0, 0, QuickClosedW, 37);
            q.Box.pickingMode = PickingMode.Position; // Blank space inside the panel is not a pitch click.
            Round(q.Box, 7 * u);
            q.Head = QuickBox(q.Box, u, 0, 0, QuickClosedW, 37);
            // qk-icon-v1 (jacob 12-18 picked C '아이콘만' + '가로 좀 줄여도'): a drawn slider icon + 빠른 설정 only while folded;
            // the style (gold keycap + name) shows in the header once it is open. Folded width 183 → 136.
            // Keep the existing slider icon. Its sibling header still takes drag gestures.
            q.Icon = QuickSliders(_sevenId == null ? q.Head : q.Box, u, 8, 0);
            if (_sevenId != null) QuickBind(q, q.Icon, AskSevenSettings);
            QuickLabel(q.Head, u, 35, 0, 69, 37, "빠른 설정", 14, QuickText);
            q.LookKey = QuickLabel(q.Head, u, 110, 9, 19, 19, "", 11.5f, QuickInk, true);
            Round(q.LookKey, 4 * u);
            q.Look = QuickLabel(q.Head, u, 134, 0, 112, 37, "", 12f, QuickMute);
            q.Arrow = QuickLabel(q.Head, u, 107, 0, 21, 37, "∨", 13, QuickText, true);
            QuickBind(q, q.Head, () => _mvQuick.PressQuick(q.X, q.Y));
            PaintQuick(q);
            PlaceQuick(q);
        }

        private void BuildQuickBody(QuickView q)
        {
            float u = q.U;
            var body = q.Body = QuickBox(q.Box, u, 0, 37, 322, QuickOpenH - 37);
            QuickLabel(body, u, 13, 3, 296, 23, "오버레이 스타일", 12, QuickMute);
            for (int i = 0; i < q.Overlay.Length; i++)
            {
                int slot = i;
                var chip = q.Overlay[i] = QuickLabel(body, u, 12 + i * 75, 26, 72, 31, QuickOverlayName(i), 12, QuickText, true);
                Round(chip, QuickPalette.Radius * u);
                QuickBind(q, chip, () => QuickChange(q, QuickOverlayId(slot), -2));
            }
            var b = QuickBox(body, u, 0, 60, 322, 245);
            q.Min = QuickLabel(q.Box, u, 252, 2, 32, 33, "–", 18, QuickText, true);
            q.Close = QuickLabel(q.Box, u, 284, 2, 32, 33, "×", 18, QuickText, true);
            QuickBind(q, q.Min, () => ExpandQuick(q, false));
            QuickBind(q, q.Close, () =>
            {
                if (_sevenId == null) ExpandQuick(q, false);
                else _sevenQuickHiddenSession = OverlayMatchSerial;
            });
            q.Rule = QuickBox(b, u, 12, 0, 298, 1);
            q.Rule.style.backgroundColor = new StyleColor(QuickPalette.Modern ? QuickPalette.Divider : new Color(1f, 1f, 1f, .18f));
            QuickLabel(b, u, 13, 4, 296, 26, "기존 중계 세트", 12, QuickMute);
            for (int i = 0; i < 7; i++)
            {
                int slot = i;
                var chip = q.Chip[i] = QuickLabel(b, u, 12 + i * 43, 33, 39, 32,
                    QuickIdsLook[i].ToUpperInvariant(), 14, QuickText, true);
                Round(chip, (QuickPalette.Broadcast7 ? 2 : 5) * u);
                QuickBind(q, chip, () => QuickChange(q, QuickIdsLook[slot], -1));
            }

            q.Group = QuickLabel(b, u, 13, 72, 185, 27, QuickPages[0].Title, 12, QuickMute);
            var back = QuickLabel(b, u, 203, 71, 30, 28, "‹", 18, QuickText, true);
            q.Page = QuickLabel(b, u, 233, 71, 47, 28, QuickPages[0].Page, 12, QuickText, true);
            var next = QuickLabel(b, u, 280, 71, 30, 28, "›", 18, QuickText, true);
            back.style.backgroundColor = next.style.backgroundColor = new StyleColor(QuickPalette.Modern ? _sevenMark : new Color(1f, 1f, 1f, .09f));
            Round(back, (QuickPalette.Broadcast7 ? 2 : 5) * u); Round(next, (QuickPalette.Broadcast7 ? 2 : 5) * u);
            QuickBind(q, back, () => { q.PageIndex = (q.PageIndex + QuickPages.Length - 1) % QuickPages.Length; PaintQuick(q); });
            QuickBind(q, next, () => { q.PageIndex = (q.PageIndex + 1) % QuickPages.Length; PaintQuick(q); });
            for (int i = 0; i < 6; i++)
            {
                int slot = i;
                var cell = q.Cells[i] = QuickBox(b, u, 12 + i % 2 * 151, 105 + i / 2 * 37, 147, 32);
                Round(cell, 5 * u);
                q.Names[i] = QuickLabel(cell, u, 6, 0, 110, 32, "", 12.6f, QuickText);
                q.State[i] = QuickLabel(cell, u, 117, 0, 23, 32, "", 13f, QuickMint, true);
                QuickBind(q, cell, () => QuickChange(q, null, QuickIndex(q.PageIndex, slot)));
            }
            q.Status = QuickLabel(b, u, 13, 216, 296, 25, QuickMoveHint, 11.8f, QuickMute);
        }

        private void PaintQuick(QuickView q)
        {
            bool g = _quickLook == 6;
            Color accent = g ? P4Rgb(0xFFD786) : P4Rgb(0xFFCA64);
            var tile = new StyleColor(g ? P4Rgb(0x26403B) : P4Rgb(0x273644));
            q.Box.style.backgroundColor = new StyleColor(g ? P4Rgb(0x192D29) : P4Rgb(0x121C28));
            if (QuickPalette.Modern)
            {
                accent = QuickPalette.Accent;
                tile = new StyleColor(QuickPalette.Cell);
                q.Box.style.backgroundColor = new StyleColor(QuickPalette.Bg);
                q.Head.style.backgroundColor = new StyleColor((QuickPalette.Id == "b" ? QuickPalette.Cell : QuickPalette.Head));
                Round(q.Box, QuickPalette.Radius * q.U);
                Round(q.Head, QuickPalette.Radius * q.U);
                if (QuickPalette.Broadcast7)
                {
                    var club = Set51.Club(accent);
                    var band = Color.Lerp(QuickPalette.Bg, club, .14f);
                    q.Head.style.backgroundColor = new StyleColor(band);
                    BroadcastKey(q.Head, ClubStripe(club, band, accent), 4f * q.U);
                }
            }
            string look = _quickFamily ? (q.Open ? QuickNames : QuickShort)[_quickLook] : QuickOverlayName(_quickOverlay);
            P4Show(q.Look, q.Open); P4Show(q.LookKey, q.Open);   // qk-icon-v1: style shows only when open
            q.LookKey.text = look.Substring(0, 1);
            q.LookKey.style.backgroundColor = new StyleColor(accent);
            q.Look.text = look.Length > 2 ? look.Substring(2) : look;
            if (!q.Open) return;
            for (int i = 0; i < q.Overlay.Length; i++)
            {
                bool pick = !_quickFamily && i == _quickOverlay;
                q.Overlay[i].style.backgroundColor = pick ? new StyleColor(accent) : tile;
                q.Overlay[i].style.color = new StyleColor(pick ? QuickInk : QuickText);
            }
            for (int i = 0; i < q.Chip.Length; i++)
            {
                bool pick = _quickFamily && i == _quickLook;
                q.Chip[i].style.backgroundColor = pick ? new StyleColor(accent) : tile;
                q.Chip[i].style.color = new StyleColor(pick ? QuickInk : QuickText);
            }
            var page = QuickPages[q.PageIndex];
            int selected = 0;
            for (int slot = 0; slot < page.Count; slot++)
                if ((_quickMask & (1 << (page.First + slot))) != 0) selected++;
            string title = q.PageIndex == 2 ? "경기 전·중·후" : page.Title;
            q.Group.text = $"{title}   켬 {selected}/{page.Count}";
            q.Page.text = QuickPages[q.PageIndex].Page;
            for (int i = 0; i < q.Cells.Length; i++)
            {
                int index = QuickIndex(q.PageIndex, i);
                P4Show(q.Cells[i], index >= 0);
                if (index < 0) continue;
                q.Cells[i].style.backgroundColor = tile;
                if (QuickPalette.Broadcast7)
                {
                    Round(q.Cells[i], 2f * q.U);
                    BroadcastKey(q.Cells[i], (_quickMask & (1 << index)) != 0 ? QuickMint : QuickPalette.Border, 3f * q.U);
                }
                q.Names[i].text = QuickItems[index].Name;
                bool on = (_quickMask & (1 << index)) != 0;
                q.State[i].text = on ? "켬" : "끔";
                q.State[i].style.color = new StyleColor(on ? QuickMint : QuickMute);
            }
        }

        private void ExpandQuick(QuickView q, bool open)
        {
            if (q.Open == open) return;
            if (open && q.Body == null) BuildQuickBody(q);
            q.Open = open;
            _mvQuick.Folded = !open;
            P4Show(q.Body, open); P4Show(q.Min, open); P4Show(q.Close, open);
            P4Show(q.Arrow, !open);
            q.Head.style.width = (open ? 251 : QuickClosedW) * q.U;
            q.Box.style.width = (open ? 322 : QuickClosedW) * q.U;
            q.Box.style.height = (open ? QuickOpenH : 37) * q.U;
            if (open && !q.Pending) q.Status.text = InFmCfg.QuickPlaceError ? "위치를 저장하지 못했어요" : QuickMoveHint;
            PaintQuick(q);
            PlaceQuick(q);
        }

        // Track the resolved PP rectangle using the mover, not a layout query in Update.
        // Reserve the whole top band for FM's score/time and match controls. Width is
        // normally a quarter screen. Try above or below a centred PP at narrow widths.
        private void QuickPpMoved(float x, float y, float w, float h)
        {
            var old = _quickPpBounds;
            if (old.x == x && old.y == y && old.width == w && old.height == h) return;
            _quickPpBounds = new Rect(x, y, w, h);
            var q = _quick;
            if (q != null && !q.Parked && _ppVisible) PlaceQuick(q);
        }

        private void PlaceQuick(QuickView q)
        {
            float sw = q.ScreenW / q.K, sh = q.ScreenH / q.K;
            float gap = 5f / q.K, top = Mathf.Max(60 * q.U, sh * .10f);
            float w = (q.Open ? 322 : QuickClosedW) * q.U, h = (q.Open ? QuickOpenH : 37) * q.U;
            // Reserve the FM sidebar even for a saved left-edge position and PP collision fallback.
            float menu = Mathf.Max(.12f * sw, Mathf.Min(.25f * sw, 196f * q.U));
            float safeLeft = Mathf.Min(menu + gap, sw - gap - w);
            float x = Mathf.Clamp(_mvQuick.PosX, safeLeft, sw - gap - w);
            float bottom = _sevenId == null ? sh - gap : Mathf.Max(top + h, sh * .89f);
            float y = Mathf.Clamp(_mvQuick.PosY, top, bottom - h);
            if (_mvQuick.QuickHeld && _sevenId != null)
            {
                x = SnapOverlayAxis(x, safeLeft, sw - gap - w, 12f / q.K);
                y = SnapOverlayAxis(y, top, bottom - h, 12f / q.K);
            }
            q.HadPp = _ppVisible && _ppBuiltFour;
            if (q.HadPp)
            {
                var r = _quickPpBounds;
                if (r.width <= 0 && _ppBoard != null) r = _ppBoard.worldBound;
                if (x < r.xMax + gap && x + w > r.xMin - gap && y < r.yMax + gap && y + h > r.yMin - gap)
                {
                    float left = r.xMin - gap - w, right = r.xMax + gap;
                    if (left >= safeLeft && (right + w > sw - gap || x - left < right - x)) x = left;
                    else if (right + w <= sw - gap) x = right;
                    else if (r.yMin - gap - h >= top) y = r.yMin - gap - h;
                    else y = Mathf.Min(bottom - h, r.yMax + gap);
                }
            }
            // The native PP and the external chat are separate obstacles. Never
            // persist this temporary nudge as the user's preferred drag position.
            if (_sevenId != null && LiveServer.ChatBounds is { Fresh: true } box)
            {
                Rect chat = new Rect(box.X * sw, box.Y * sh, box.W * sw, box.H * sh);
                bool Hits(Rect r, float a, float b) => a < r.xMax + gap && a + w > r.xMin - gap &&
                    b < r.yMax + gap && b + h > r.yMin - gap;
                if (Hits(chat, x, y))
                {
                    Rect pp = _quickPpBounds;
                    if (q.HadPp && pp.width <= 0 && _ppBoard != null) pp = _ppBoard.worldBound;
                    float best = float.MaxValue, nx = x, ny = y;
                    for (int i = 0; i < 8; i++)
                    {
                        float a = i switch { 0 => chat.xMin - gap - w, 1 => chat.xMax + gap,
                            2 => x, 3 => safeLeft, 4 => sw - gap - w, 5 => (sw - w) / 2,
                            6 => pp.xMax + gap, _ => pp.xMin - gap - w };
                        if (a < safeLeft || a + w > sw - gap) continue;
                        for (int j = 0; j < 7; j++)
                        {
                            float b = j switch { 0 => y, 1 => top, 2 => bottom - h,
                                3 => chat.yMin - gap - h, 4 => chat.yMax + gap,
                                5 => pp.yMin - gap - h, _ => pp.yMax + gap };
                            if (b < top || b + h > bottom || Hits(chat, a, b) || (q.HadPp && Hits(pp, a, b))) continue;
                            float cost = Mathf.Abs(x - a) + Mathf.Abs(y - b);
                            if (cost < best) { best = cost; nx = a; ny = b; }
                        }
                    }
                    x = nx; y = ny;
                }
            }
            if (q.X != x) { q.X = x; q.Box.style.left = x; }
            if (q.Y != y) { q.Y = y; q.Box.style.top = y; }
            q.Width = w; q.Height = h;
            DirtySeven();
        }

        internal int _gearSeenAt = Environment.TickCount - 60000;
        // win-gear-v1: a window's ⚙ → the web list (LiveServer relay); if no 👁 host is up, the in-FM 빠른 설정 opens instead.
        internal void OpenOverlayList()
        {
            // Both the existing mover gear and the standalone info gear use this path.
            if (_sevenId != null) { AskSevenSettings(); return; }
            if (LiveServer.TryOpenChecklist()) return;
            var q = _quick;
            if (q == null || q.Parked || !_quickOn) return;
            if (q.GearHidden) { q.GearHidden = false; P4Show(q.Box, true); }
            ExpandQuick(q, true);
        }

        private void ParkQuick()
        {
            var q = _quick;
            if (q == null || q.Parked) return;
            _mvQuick.ClearHot();
            ExpandQuick(q, false);
            q.Parked = true;
            q.MouseDown = false;
            P4Show(q.Box, false);
        }

        // Called from the existing match tick, before the last-piece AllOff exit.
        // In the folded steady state nothing queries layout, input, styles or disk.
        private void ServiceQuick(bool live)
        {
            var q = _quick;
            if (!live || !_quickOn || _quickBroken || (_sevenId != null && _sevenQuickHiddenSession == OverlayMatchSerial))
            {
                if (q != null) DropQuick();
                return;
            }
            if (_open || _ifAside || LiveMatch.LeftAfterFullTime) { ParkQuick(); return; }   // ft-leave-v1: off FM's match screen after full time
            if (q == null) { BuildQuick(); return; }
            if (q.Session != OverlayMatchSerial)
            {
                ParkQuick();
                q.Session = OverlayMatchSerial;
                q.PageIndex = 0;
            }
            if (q.Parked) { q.Parked = false; q.GearHidden = false; PlaceQuick(q); P4Show(q.Box, true); }
            // win-gear-v1 (jacob 12-19 '창마다 ⚙ (칩 없앰)'): while an in-FM window with ⚙ is up, the folded chip hides; it is the way back only when none is.
            bool hide = !q.Open && !_mvQuick.QuickHeld && unchecked(Environment.TickCount - _gearSeenAt) < 1500;
            if (hide != q.GearHidden) { q.GearHidden = hide; P4Show(q.Box, !hide); }
            if (hide) return;
            if (q.HadPp != (_ppVisible && _ppBuiltFour)) PlaceQuick(q);
            if (!q.Open && !_mvQuick.QuickHeld) return;
            bool down = IsDown(VkLButton);
            if (_mvQuick.QuickHeld) _mvQuick.TrackQuick(this, q, down);
            else if (down && !q.MouseDown && GameHasFocus())
            {
                // Use the same client-to-panel transform as TickHoverReveal, only
                // on a press. No modal glass pane, synthetic input or Esc binding.
                var origin = new TbPoint();
                if (GetCursorPos(out var pt) && ClientToScreen(GetForegroundWindow(), ref origin))
                {
                    float x = (pt.X - origin.X) / q.K, y = (pt.Y - origin.Y) / q.K;
                    if (x < q.X || x > q.X + q.Width || y < q.Y || y > q.Y + q.Height)
                        ExpandQuick(q, false);
                }
            }
            q.MouseDown = down;
        }

        private void QuickFailure(Exception error)
        {
            _quickBroken = true;
            _quickOn = false;
            DropQuick();
            try { Plugin.L.LogWarning("[quick] disabled this session: " + error.GetType().Name); } catch (Exception) { }
        }

        private void RefreshQuickPalette()
        {
            var old = _quick;
            if (old == null) return;
            try
            {
                DropQuick();
                if (old.Parked || !_quickOn || _ifAside || _open || !LiveMatch.LiveNow) return;
                BuildQuick();
                var next = _quick;
                if (next == null) return;
                next.PageIndex = old.PageIndex;
                next.MouseDown = old.MouseDown;
                next.Pending = old.Pending;
                if (old.Open) ExpandQuick(next, true);
                if (old.GearHidden && !old.Open) { next.GearHidden = true; P4Show(next.Box, false); }
            }
            catch (Exception ex) { QuickFailure(ex); }
        }

        private void DropQuick()
        {
            var q = _quick;
            _quick = null;
            if (q == null) return;
            try { _mvQuick.Detach(); } catch (Exception) { }
            try { if (q.Host != null) UnityEngine.Object.Destroy(q.Host); } catch (Exception) { }
            try { if (q.Settings != null) UnityEngine.Object.Destroy(q.Settings); } catch (Exception) { }
            q.Events.Clear();
        }
    }
}
