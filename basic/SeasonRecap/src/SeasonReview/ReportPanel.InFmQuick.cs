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
            ("board","정보판 (가운데 위)"), ("cap","비서 자막"), ("goal","GOAL!"), ("scorer","득점 카드"),
            ("subcard","교체 카드"), ("pktrack","승부차기"),
            ("mcard","경기 카드"), ("notice","짧은 알림"), ("recap","결산 최근 경기"),
            ("info","경기 기록 따로"), ("pp","선수 기록 따로")   // no page here: the fan chat carries both; taking them out is chosen in 오버레이 설정, which hides them in the chat too (jacob 12-23 14:28 KST)
        };
        private static readonly string[] QuickCaptionPlaces = { "board", "one", "chat", "solo" };
        private static readonly string[] QuickCaptionLabels = { "정보판 아래", "합치기", "채팅 안", "따로" };
        // style-4-v1: the four of the web's 👁 panel, in its order and with its names.
        private static readonly string[] QuickIdsLook = { "h", "a", "e", "c" };
        private static readonly string[] QuickNames = { "방송 유리판", "클럽 임팩트", "골 특보", "나이트 매치" };
        private static readonly string[] QuickShort = { "유리판", "클럽", "골 특보", "나이트" };
        private static readonly (int First, int Count, string Title, string Page)[] QuickPages = {
            (0, 6, "경기 중", "1 / 2"), (6, 3, "경기 카드 · 알림 · 결산", "2 / 2")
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
            public VisualElement Box, Head, Body, Min, Close, Arrow, Rule, CaptionRow;
            public readonly Label[] CaptionOptions = new Label[4];
            public Label Look, Group, Page, Status, Arrange, Title, StyleName, CaptionTitle, Back, Next;
            public string Palette;
            public VisualElement Rail0, Rail1, Rail2, Knob0, Knob1, Knob2;
            public VisualElement Icon;
            public readonly Label[] Chip = new Label[4], Names = new Label[6], State = new Label[6];
            public readonly VisualElement[] Cells = new VisualElement[6];
            public readonly List<object> Events = new(20);
            public int PageIndex, ScreenW, ScreenH;
            public bool Open, MouseDown, Parked, HadPp, AtBreak, Pending, GearHidden;
            public float K, U, X, Y, Width, Height;
            public long Session;
        }

        private QuickView _quick;
        private readonly InFmMover _mvQuick = new("quick", false, true);
        private bool _quickOn, _quickBroken, _quickLive;
        private int _quickMask, _quickLook;
        private string _quickWhere = "board";
        private Rect _quickPpBounds;
        private const string QuickMoveHint = "제목을 끌어 이동";
        private static readonly Color QuickText = P4Rgb(0xF4F7FB), QuickMute = P4Rgb(0xBCC9D3),
            QuickMint = P4Rgb(0x79F0C9), QuickInk = P4Rgb(0x11202B);

        // All identifiers below are the web editor's pieces keys, never FM commands.
        private bool QuickResolved(string id) => id switch
        {
            "pp" => _ppOn, "scorer" => _scorerOn, "goal" => _igOn, "cap" => _capOn,
            "board" => _boardOn, "info" => _infoOn, "mcard" => _mcardOn, "notice" => _noticeOn,
            "subcard" => _subcardOn, "pktrack" => _pktrackOn, "recap" => _recapOn,
            _ => false
        };

        private void QuickSwitches()
        {
            if (_quickBroken) return;
            int bits = 0;
            for (int i = 0; i < QuickItems.Length; i++)
            {
                string id = QuickItems[i].Id;
                if (QuickResolved(id)) bits |= 1 << i;
            }
            string capWhere = _capOne && _capWhere == "board" ? "one" : _capWhere;
            int look = Array.IndexOf(QuickIdsLook, InFmCfg.GoalLook);
            if (look < 0) look = 0;
            bool changed = bits != _quickMask || look != _quickLook || _quickWhere != capWhere;
            _quickWhere = capWhere;
            _quickLook = look;
            _quickMask = bits;
            _quickOn = Screen.width >= 480 && Screen.height >= 300 && InFmCfg.QuickEnabledFor(bits != 0);
            var q = _quick;
            if (InFmCfg.TakePlaceReset("quick"))
            {
                _mvQuick.ResetQuick();
                if (q != null) PlaceQuick(q);
            }
            if (q == null || !_quickOn) return;
            if (q.ScreenW != Screen.width || q.ScreenH != Screen.height ||
                !Mathf.Approximately(q.K, PpPanelScale())) { DropQuick(); return; }
            if (changed || q.Palette != PieceId("other")) PaintQuick(q);
            if (q.Pending && !InFmCfg.QuickBusy)
            {
                q.Pending = false;
                string error = InFmCfg.QuickError;
                if (q.Status != null) q.Status.text = string.IsNullOrEmpty(error) ? "저장했어요" : error;
            }
            if (InFmCfg.QuickPlaceError && q.Open && q.Status != null && q.Status.text != "위치를 저장하지 못했어요")
                q.Status.text = "위치를 저장하지 못했어요";
        }

        private void QuickChange(QuickView q, string style, int index, string where = null)
        {
            if (!q.Open || q.Pending || InFmCfg.QuickBusy || !_quickOn ||
                !ReferenceEquals(q, _quick) || _ifAside || _open || !LiveMatch.LiveNow) return;
            string[] seed = null;
            if (!InFmCfg.HasJson)
            {
                var on = new List<string>(QuickItems.Length);
                for (int i = 0; i < QuickItems.Length; i++)
                    if ((_quickMask & (1 << i)) != 0) on.Add(QuickItems[i].Id);
                seed = on.ToArray();
            }
            if (where != null)
                q.Pending = InFmCfg.QueueQuickCaption(where, seed);
            else if (style != null)
                q.Pending = InFmCfg.QueueQuickLook(style, seed);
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
                _x = _y = NoPlace;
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
                    if (Plugin.Overlays) owner.AskOvSettings();
                    else if (q.Open || !LiveServer.TryOpenChecklist()) owner.ExpandQuick(q, !q.Open);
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
        private static VisualElement QuickSliders(VisualElement parent, float u, float x, float y, QuickView q = null)
        {
            var icon = QuickBox(parent, u, x, y, 24, 37);
            icon.pickingMode = PickingMode.Ignore;
            Color gold = P4Rgb(0xFFCA64), back = P4Rgb(0x121C28);
            float[] rows = { 13f, 18.5f, 24f }, knobs = { 8f, 15f, 10f };
            for (int i = 0; i < 3; i++)
            {
                var rail = QuickBox(icon, u, 3, rows[i] - .9f, 18, 1.8f);
                rail.style.backgroundColor = new StyleColor(gold);
                rail.pickingMode = PickingMode.Ignore;
                var knob = QuickBox(icon, u, knobs[i] - 2.8f, rows[i] - 2.8f, 5.6f, 5.6f);
                knob.pickingMode = PickingMode.Ignore;
                if (q != null) {
                    if (q != null) {
                    if (i == 0) { q.Rail0 = rail; q.Knob0 = knob; }
                        else if (i == 1) { q.Rail1 = rail; q.Knob1 = knob; }
                        else { q.Rail2 = rail; q.Knob2 = knob; }
                }
                }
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
            var b = GoalLabel(text, Mathf.Max(12f, font) * u, colour, bold: true);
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
                new Action<PointerDownEvent>(e =>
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
            q.U = Mathf.Min(Mathf.Clamp(q.ScreenH / 819f, 1f, 1.45f), Mathf.Max(1f, (q.ScreenW * .25f - 12f) / 322f)) / q.K;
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
            // the style's name shows in the header once it is open. Folded width 183 → 136.
            q.Icon = QuickSliders(q.Head, u, 8, 0, q);
            q.Title = QuickLabel(q.Head, u, 35, 0, 69, 37, "빠른 설정", 14, QuickText);
            q.Look = QuickLabel(q.Head, u, 112, 0, 134, 37, "", 12f, QuickMute);
            q.Arrow = QuickLabel(q.Head, u, 107, 0, 21, 37, "∨", 13, QuickText, true);
            QuickBind(q, q.Head, () => _mvQuick.PressQuick(q.X, q.Y));
            PaintQuick(q);
            PlaceQuick(q);
        }

        private void BuildQuickBody(QuickView q)
        {
            float u = q.U;
            var b = q.Body = QuickBox(q.Box, u, 0, 37, 322, 245);
            q.Min = QuickLabel(q.Box, u, 252, 2, 32, 33, "–", 18, QuickText, true);
            q.Close = QuickLabel(q.Box, u, 284, 2, 32, 33, "×", 18, QuickText, true);
            QuickBind(q, q.Min, () => ExpandQuick(q, false));
            QuickBind(q, q.Close, () => ExpandQuick(q, false));
            q.Rule = QuickBox(b, u, 12, 0, 298, 1);
            q.Rule.style.backgroundColor = new StyleColor(new Color(1f, 1f, 1f, .18f));
            q.StyleName = QuickLabel(b, u, 13, 4, 175, 26, "중계 스타일", 12, QuickMute);
            for (int i = 0; i < q.Chip.Length; i++)
            {
                int slot = i;
                var chip = q.Chip[i] = QuickLabel(b, u, 12 + i * 75.5f, 33, 71.5f, 32,
                    QuickShort[i], 12.3f, QuickText, true);
                Round(chip, 5 * u);
                QuickBind(q, chip, () => QuickChange(q, QuickIdsLook[slot], -1));
            }

            q.Group = QuickLabel(b, u, 13, 72, 185, 27, QuickPages[0].Title, 12, QuickMute);
            var back = q.Back = QuickLabel(b, u, 203, 71, 30, 28, "‹", 18, QuickText, true);
            q.Page = QuickLabel(b, u, 233, 71, 47, 28, QuickPages[0].Page, 12, QuickText, true);
            var next = q.Next = QuickLabel(b, u, 280, 71, 30, 28, "›", 18, QuickText, true);
            back.style.backgroundColor = next.style.backgroundColor = new StyleColor(new Color(1f, 1f, 1f, .09f));
            Round(back, 5 * u); Round(next, 5 * u);
            QuickBind(q, back, () => { q.PageIndex = (q.PageIndex + QuickPages.Length - 1) % QuickPages.Length; PaintQuick(q); PlaceQuick(q); });
            QuickBind(q, next, () => { q.PageIndex = (q.PageIndex + 1) % QuickPages.Length; PaintQuick(q); PlaceQuick(q); });
            for (int i = 0; i < 6; i++)
            {
                int slot = i;
                var cell = q.Cells[i] = QuickBox(b, u, 12 + i % 2 * 151, 105 + i / 2 * 37, 147, 32);
                Round(cell, 5 * u);
                q.Names[i] = QuickLabel(cell, u, 5, 0, 116, 32, "", 11.5f, QuickText);
                q.State[i] = QuickLabel(cell, u, 123, 0, 20, 32, "", 12.3f, QuickMint, true);
                QuickBind(q, cell, () => QuickChange(q, null, QuickIndex(q.PageIndex, slot)));
            }
            q.CaptionRow = QuickBox(b, u, 12, 216, 298, 32);
            q.CaptionTitle = QuickLabel(q.CaptionRow, u, 1, 0, 62, 32, "비서 자리", 12f, QuickMute);
            for (int i = 0; i < QuickCaptionPlaces.Length; i++)
            {
                string where = QuickCaptionPlaces[i];
                float x = i == 0 ? 65 : i == 1 ? 145 : i == 2 ? 200 : 255;   // board-one-v1: four places in one row
                float w = i == 0 ? 77 : i == 3 ? 43 : 52;
                var option = q.CaptionOptions[i] = QuickLabel(q.CaptionRow, u, x, 0, w, 32,
                    QuickCaptionLabels[i], 12f, QuickText, true);
                Round(option, 5 * u);
                QuickBind(q, option, () => QuickChange(q, null, -1, where));
            }
            q.Status = QuickLabel(b, u, 13, 253, 190, 25, QuickMoveHint, 11.8f, QuickMute);
            var arrange = q.Arrange = QuickLabel(b, u, 214, 252, 96, 28, "배치 바꾸기", 12f, QuickInk, true);   // arrange-v1
            arrange.style.backgroundColor = new StyleColor(P4Rgb(0xFFCA64)); Round(arrange, 5 * u);
            QuickBind(q, arrange, () => { EnterArrangement(); ExpandQuick(q, false); });
        }

        private static int QuickHeight(QuickView q) => q.Open ? 171 + 37 * ((QuickPages[q.PageIndex].Count + 1) / 2) + (q.PageIndex == 0 ? 37 : 0) : 37;

        private void PaintQuick(QuickView q)
        {
            q.Palette = PieceId("other");
            var look = PushLook(FamilyLook("other"));
            Color accent = look.Accent, onAccent = P4Contrast(accent);
            Color On(Color ink, Color ground) => EnsureContrast(ink, ground, 4.5f, RelLum(ground) >= .179f);
            var head = new StyleColor(On(look.HeadText, look.Head));
            var signal = On(look.HeadAccent, look.Head);
            var tile = new StyleColor(look.Cell);
            var onTile = On(look.Text, look.Cell);
            var quiet = new StyleColor(On(look.Dim, look.Bg));
            var active = Color.Lerp(look.Cell, accent, .17f);
            var activeInk = new StyleColor(On(look.Text, active));
            var activeMark = new StyleColor(On(accent, active));
            float corner = Mathf.Min(look.Radius, 6f) * q.U;
            q.Box.style.backgroundColor = new StyleColor(look.Head);
            Round(q.Box, corner);
            q.Title.style.color = q.Arrow.style.color = head;
            q.Look.style.color = new StyleColor(signal);
            void Slider(VisualElement rail, VisualElement knob)
            {
                rail.style.backgroundColor = new StyleColor(signal);
                knob.style.backgroundColor = new StyleColor(look.Head);
                P4Border(knob, 1.7f * q.U, signal);
            }
            Slider(q.Rail0, q.Knob0); Slider(q.Rail1, q.Knob1); Slider(q.Rail2, q.Knob2);
            P4Show(q.Look, q.Open);
            q.Look.text = QuickNames[_quickLook];
            if (!q.Open) return;
            q.Min.style.color = q.Close.style.color = head;
            q.Body.style.backgroundColor = new StyleColor(look.Bg);
            q.Body.style.borderBottomLeftRadius = q.Body.style.borderBottomRightRadius = new StyleLength(corner);
            q.Rule.style.backgroundColor = new StyleColor(look.Rim);
            q.Status.style.color = q.Group.style.color = q.StyleName.style.color = q.CaptionTitle.style.color = quiet;
            q.Page.style.color = new StyleColor(look.Text);
            q.Back.style.color = q.Next.style.color = new StyleColor(onTile);
            q.Back.style.backgroundColor = q.Next.style.backgroundColor = tile;
            q.Arrange.style.backgroundColor = new StyleColor(accent);
            q.Arrange.style.color = new StyleColor(onAccent);
            Round(q.Arrange, corner); Round(q.Back, corner); Round(q.Next, corner);
            for (int i = 0; i < q.Chip.Length; i++)
            {
                Round(q.Chip[i], corner);
                q.Chip[i].style.backgroundColor = i == _quickLook ? new StyleColor(accent) : tile;
                q.Chip[i].style.color = new StyleColor(i == _quickLook ? onAccent : onTile);
            }
            P4Show(q.CaptionRow, q.PageIndex == 0);
            for (int i = 0; i < QuickCaptionPlaces.Length; i++)
            {
                bool selected = QuickCaptionPlaces[i] == _quickWhere;
                Round(q.CaptionOptions[i], corner);
                q.CaptionOptions[i].style.backgroundColor = selected ? new StyleColor(accent) : tile;
                q.CaptionOptions[i].style.color = new StyleColor(selected ? onAccent : onTile);
            }
            int body = QuickHeight(q) - 37;
            q.Box.style.height = QuickHeight(q) * q.U;
            q.Body.style.height = body * q.U;
            q.Status.style.top = (body - 29) * q.U; q.Arrange.style.top = (body - 30) * q.U;
            q.Group.text = QuickPages[q.PageIndex].Title;
            q.Page.text = QuickPages[q.PageIndex].Page;
            for (int i = 0; i < q.Cells.Length; i++)
            {
                int index = QuickIndex(q.PageIndex, i);
                P4Show(q.Cells[i], index >= 0);
                if (index < 0) continue;
                q.Names[i].text = QuickItems[index].Name;
                bool on = (_quickMask & (1 << index)) != 0;
                Round(q.Cells[i], corner);
                q.Cells[i].style.backgroundColor = on ? new StyleColor(active) : tile;
                q.Names[i].style.color = on ? activeInk : new StyleColor(onTile);
                q.State[i].text = on ? "켬" : "끔";
                q.State[i].style.color = on ? activeMark : new StyleColor(On(look.Dim, look.Cell));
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
            q.Box.style.height = QuickHeight(q) * q.U;
            if (open && !q.Pending) q.Status.text = InFmCfg.QuickPlaceError ? "위치를 저장하지 못했어요" : QuickMoveHint;
            PaintQuick(q);
            PlaceQuick(q);
        }

        // Track the resolved PP rectangle using the mover, not a layout query in Update.
        // Reserve the whole top band for FM's score/time and match controls. Width is
        // about a quarter screen at 720p or larger. Keep a legible 322px minimum.
        private void QuickPpMoved(float x, float y, float w, float h)
        {
            var old = _quickPpBounds;
            if (old.x == x && old.y == y && old.width == w && old.height == h) return;
            _quickPpBounds = new Rect(x, y, w, h);
            var q = _quick;
            if (q != null && !q.Parked && _ppVisible) PlaceQuick(q);
        }

        private static bool QuickBreak() => LiveMatch.CardNow is { } card &&
            (IsHalfTimePeriod(card.Period) || IsFullTimePeriod(card.Period));

        private void PlaceQuick(QuickView q)
        {
            float sw = q.ScreenW / q.K, sh = q.ScreenH / q.K;
            float gap = 5f / q.K, top = _mvQuick.HasCustomPos ? gap : Mathf.Max(60 * q.U, sh * (56f / 819f));   // free-place-v1
            float w = (q.Open ? 322 : QuickClosedW) * q.U, h = QuickHeight(q) * q.U;
            float x = Mathf.Clamp(_mvQuick.PosX, gap, sw - gap - w);
            float y = Mathf.Clamp(_mvQuick.PosY, top, sh - gap - h);
            q.AtBreak = QuickBreak();
            if (q.AtBreak && !q.Open && !_mvQuick.HasCustomPos)
            {
                x = Mathf.Clamp(sw * .66f, gap, sw - gap - w);
                y = gap;
            }
            q.HadPp = _ppVisible && _ppBuiltFour;
            if (q.HadPp)
            {
                var r = _quickPpBounds;
                if (r.width <= 0 && _ppBoard != null) r = _ppBoard.worldBound;
                if (x < r.xMax + gap && x + w > r.xMin - gap && y < r.yMax + gap && y + h > r.yMin - gap)
                {
                    float left = r.xMin - gap - w, right = r.xMax + gap;
                    if (left >= gap && (right + w > sw - gap || x - left < right - x)) x = left;
                    else if (right + w <= sw - gap) x = right;
                    else if (r.yMin - gap - h >= top) y = r.yMin - gap - h;
                    else y = Mathf.Min(sh - gap - h, r.yMax + gap);
                }
            }
            if (q.X != x) { q.X = x; q.Box.style.left = x; }
            if (q.Y != y) { q.Y = y; q.Box.style.top = y; }
            q.Width = w; q.Height = h;
        }

        private void EnterArrangement(bool back = false)
        {
            _arBack = back;
            InFmCfg.AskArrange(true);
        }

        private void ArrangeDetails()
        {
            _arBack = false;
            _arEnd = "details";
            if (Plugin.Overlays) { AskOvSettings(); return; }
            if (ArrangeRows.WebReady) ArrangeRows.Details(); else OpenOverlayList();
        }

        internal int _gearSeenAt = Environment.TickCount - 60000;
        // win-gear-v1: a window's sliders → the web list (LiveServer relay); if no 👁 host is up, the in-FM 빠른 설정 opens instead.
        internal void OpenOverlayList()
        {
            if (Plugin.Overlays) { AskOvSettings(); return; }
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
            if (!live || !_quickOn || _quickBroken)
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
            // win-gear-v1 (jacob 12-19 '창마다 sliders (칩 없앰)'): while an in-FM window with sliders is up, the folded chip hides; it is the way back only when none is.
            // film-quiet-v1 (jacob 12-27): and while the film picture of a goal is up, as long as it is folded.
            bool hide = !q.Open && !_mvQuick.QuickHeld && (_cast is CastFilm || unchecked(Environment.TickCount - _gearSeenAt) < 1500);
            if (hide != q.GearHidden) { q.GearHidden = hide; P4Show(q.Box, !hide); }
            if (hide) return;
            if (q.HadPp != (_ppVisible && _ppBuiltFour) || q.AtBreak != QuickBreak()) PlaceQuick(q);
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
