using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // The achievement notice: a small card in the bottom-right corner, in its own overlay
    // document. The career check uses the same slot at bottom centre. Only that card
    // and the usual close controls take the pointer.
    internal sealed partial class ReportPanel
    {
        private const double ToastSeconds = 9;
        private GameObject _toastObject;
        private bool _monthToastVisible;
        private bool _toastPlain; // rcu fix: only the month notice drops the star and wraps; every other notice looks as before
        private PanelSettings _toastSettings;
        private DateTime _toastUntil;
        // Kept here (not in the panel's handler list, which a re-render clears) while the notice is up.
        private Il2CppSystem.Action _toastCloseHandler;
        // toast-once-v1 (FM코리아 호소Zero 12-11: an achievement notice stayed in the corner and its × did nothing):
        // the × also closes on the left button released over it (its click event does not always come, like 닫기),
        // with its own hover handlers that a panel re-render does not clear.
        private bool _toastHot, _toastLmbWasDown;
        private readonly List<object> _toastHover = new();
        private InFmMover _sevenToastMove;
        private VisualElement _sevenToastCard;
        private Action _sevenToastClose;
        private bool _sevenToastParked;

        private void ParkSevenToast(bool park)
        {
            if (_sevenToastCard == null || _sevenToastParked == park) return;
            _sevenToastParked = park;
            _sevenToastCard.style.display = new StyleEnum<DisplayStyle>(park ? DisplayStyle.None : DisplayStyle.Flex);
            if (park) _sevenToastMove.ClearHot();
            DirtySeven();
        }

        private void TickToast()
        {
            try
            {
                if (_toastObject != null)
                {
                    if (_checkVisible && (_open || LiveMatch.LiveNow || _controller.GameBusy() || !Plugin.CareerCheckToast.Value))
                    {
                        HideToast();
                        return;
                    }
                    if (_monthToastVisible && (_controller.GameBusy() || Plugin.MonthPopup?.Value == false))
                    {
                        HideToast();
                        return;
                    }
                    if (_sevenToastCard != null)
                    {
                        ParkSevenToast(_ifAside || _ifAsideChanged || _open);
                        if (!_sevenToastParked)
                            _sevenToastMove.Tick(this, "", true, _sevenToastClose ??= () => _toastUntil = DateTime.MinValue);
                    }
                    var lmbDown = _sevenToastCard == null && IsDown(VkLButton) && GameHasFocus();
                    if (_toastHot && _toastLmbWasDown && !lmbDown)
                    {
                        Plugin.L.LogInfo("Notice: closed by its × (pointer up).");
                        _toastUntil = DateTime.MinValue;
                    }
                    _toastLmbWasDown = lmbDown;
                }
                if (_toastObject != null && DateTime.UtcNow >= _toastUntil) HideToast();
                if (_toastObject != null || _checkOnly || !GameHasFocus()) return;
                if (_sevenId != null && (_ifAside || _ifAsideChanged || _open)) return;
                if (_controller.HasAchievementToast)
                {
                    if (_controller.TakeAchievementToast() is { } toast) ShowToast(toast);
                    return;
                }
                if (UpdateNotice.TakeToast() is string version)
                {
                    var strings = Plugin.LoadStrings();
                    bool hot = UpdateNotice.Hotfix;   // update-toast-v2: hotfixes say so, and point at Yagobi's own updater
                    ShowToast(new AchievementToast(strings.Format(hot ? "update.toast.title.hotfix" : "update.toast.title", ("version", version)), null,
                        strings.Get(!Plugin.RecapOnly ? "update.toast.hint"
                            : Plugin.RecapAutoInstall?.Value != false ? "recap.update.toast.auto" : "recap.update.toast.hint"), new List<ToastBadge>()));
                }
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning("Achievement notice failed: " + e.Message);
                HideToast();
            }
        }

        private void ShowToast(AchievementToast toast, List<string> checkLines = null, string closeHint = null)
        {
            // toast-once-v1: one notice at a time. A second one used to replace _toastObject and leave the first card
            // in the game with nothing left to remove it (the mid-season notice right after an achievement notice).
            if (_toastObject != null) HideToast();
            var (host, root, _) = CreateDocument(OwnName + "Toast", 1f, out var own);
            _toastObject = host;
            _toastSettings = own;
            bool check = _checkVisible = checkLines != null;
            _toastUntil = DateTime.UtcNow.AddSeconds(check ? 7 : ToastSeconds);
            root.pickingMode = PickingMode.Ignore;

            var created = new List<VisualElement>();
            T Keep<T>(T element) where T : VisualElement
            {
                created.Add(element);
                return element;
            }

            var best = toast.Badges.Count > 0 ? toast.Badges[0].Tier : BadgeTier.Gold;
            var accent = check ? AccentColor : MedalColor(best);
            bool seven = !check && _sevenId != null && _moveOn && !_moveBroken;
            if (seven) accent = _sevenLook.Accent;
            var card = Keep(new VisualElement());
            // Keep the small print near 12 screen pixels at 720p. Other notices keep their size.
            float k = check ? Mathf.Clamp(12f / (14f * BasePanelScale()), 1f, 1.4f) : 1f;
            card.style.width = new StyleLength(check ? 360f * k : 390f);
            var (padRight, padBottom) = TaskbarInset();   // toast-taskbar-v1
            // Equal auto margins centre the load notice, clear of both corners and saved match positions.
            card.style.marginRight = check ? new StyleLength(StyleKeyword.Auto) : new StyleLength(28f + padRight);
            card.style.marginBottom = new StyleLength(28f + padBottom);
            card.style.marginTop = new StyleLength(StyleKeyword.Auto);
            card.style.marginLeft = new StyleLength(StyleKeyword.Auto);
            if (seven)
            {
                card.style.position = new StyleEnum<Position>(Position.Absolute);
                card.style.marginLeft = card.style.marginRight = card.style.marginTop = card.style.marginBottom = new StyleLength(0f);
            }
            card.style.backgroundColor = new StyleColor(seven ? _sevenLook.Bg : BoxBg);
            card.style.borderTopWidth = card.style.borderBottomWidth = card.style.borderRightWidth = new StyleFloat(1f);
            card.style.borderTopColor = card.style.borderBottomColor = card.style.borderRightColor =
                new StyleColor(new Color(accent.r, accent.g, accent.b, 0.55f));
            card.style.borderLeftWidth = new StyleFloat(5f);
            card.style.borderLeftColor = new StyleColor(accent);
            Round(card, 10f);
            Pad(card, 16f * k, 12f * k);

            // Reuse the close control even on the fully clickable load notice.
            var head = Keep(new VisualElement());
            if (_rows) head.style.flexDirection = _rowDirection;
            head.style.alignItems = new StyleEnum<Align>(Align.Center);
            head.style.marginBottom = new StyleLength(check ? 0f : 6f);
            var title = Keep(Text(PanelText.Bold(_toastPlain || check ? toast.Title : "★ " + toast.Title), 17f, seven ? _sevenLook.Accent : AccentColor, rich: true, wrap: false));
            if (check) title.style.fontSize = new StyleLength(17f * k);
            title.style.flexGrow = new StyleFloat(1f);
            title.style.flexShrink = new StyleFloat(1f);
            title.style.minWidth = new StyleLength(0f);
            head.Add(title);
            if (!seven && (!check || _rows)) Try(() => head.Add(ToastCloseButton(closeHint, k)));
            card.Add(head);
            var content = seven ? Keep(new VisualElement()) : card;
            if (seven) card.Add(content);

            foreach (var badge in toast.Badges)
            {
                var color = MedalColor(badge.Tier);
                var line = Keep(new VisualElement());
                if (_rows) line.style.flexDirection = _rowDirection;
                line.style.alignItems = new StyleEnum<Align>(Align.Center);
                line.style.marginTop = new StyleLength(5f);
                line.style.paddingTop = line.style.paddingBottom = new StyleLength(5f);
                line.style.paddingLeft = line.style.paddingRight = new StyleLength(8f);
                line.style.backgroundColor = new StyleColor(seven ? _sevenLook.Cell : Color.Lerp(TileBg, color, 0.14f));
                Round(line, 6f);

                var medal = Keep(Medal(badge.Tier, badge.TierLabel, 38f, picture: false));
                medal.style.marginRight = new StyleLength(10f);
                line.Add(medal);

                var copy = Keep(new VisualElement());
                copy.style.flexGrow = new StyleFloat(1f);
                copy.style.flexShrink = new StyleFloat(1f);
                copy.style.minWidth = new StyleLength(0f);
                copy.Add(Keep(Text(PanelText.Bold(badge.Name), 14.5f, seven ? _sevenLook.Text : TextColor, rich: true, wrap: false)));
                if (!string.IsNullOrEmpty(badge.Detail)) copy.Add(Keep(Text(badge.Detail, 12f, seven ? _sevenLook.Dim : DimColor)));
                line.Add(copy);
                content.Add(line);
            }
            if (!string.IsNullOrEmpty(toast.More))
            {
                var more = Keep(Text(toast.More, 12f, seven ? _sevenLook.Dim : DimColor, wrap: _toastPlain));
                more.style.marginTop = new StyleLength(6f);
                content.Add(more);
            }
            if (!string.IsNullOrEmpty(toast.Hint))
            {
                var hint = Keep(Text(toast.Hint, 11f, seven ? _sevenLook.Dim : DimColor));
                hint.style.marginTop = new StyleLength(8f);
                content.Add(hint);
            }
            if (check)
                foreach (string reason in checkLines)
                {
                    var row = Keep(Text(reason, 14f, TextColor, wrap: false));
                    row.style.fontSize = new StyleLength(14f * k);
                    row.style.marginTop = new StyleLength(4f * k);
                    card.Add(row);
                }
            foreach (var element in created) element.pickingMode = PickingMode.Ignore;
            if (check)
            {
                card.pickingMode = PickingMode.Position;
                var up = DelegateSupport.ConvertDelegate<EventCallback<PointerUpEvent>>(
                    new Action<PointerUpEvent>(e => { if (e.button == 0) _toastUntil = DateTime.MinValue; }));
                card.RegisterCallback(up, TrickleDown.NoTrickleDown);
                _toastHover.Add(up);
                Try(() => ToastHover(card));
            }
            root.Add(card);
            if (seven)
            {
                _sevenToastCard = card;
                _sevenToastParked = false;
                _sevenToastMove ??= new InFmMover("toast", true, true) { OnlyThis = true };
                _sevenToastMove.AttachHeader(this, head, card, card, _sevenLook, true, 28f + padRight, 158f, 390f,
                    fold => content.style.display = new StyleEnum<DisplayStyle>(fold ? DisplayStyle.None : DisplayStyle.Flex));
                ParkSevenToast(_ifAside || _ifAsideChanged || _open);
            }
        }

        /// <summary>The "×" in the notice's corner. It only marks the notice as over; the next tick removes it
        /// (never destroyed inside its own click).</summary>
        private Button ToastCloseButton(string closeHint, float k)
        {
            _toastCloseHandler = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(
                new Action(() => Guarded("toast close", () => _toastUntil = DateTime.MinValue)));
            var close = new Button();
            close.text = "×";
            close.tooltip = closeHint ?? Plugin.LoadStrings().Get("toast.close");
            close.style.fontSize = new StyleLength(18f * k);
            close.style.color = new StyleColor(DimColor);
            close.style.backgroundColor = new StyleColor(Color.clear);
            close.style.width = new StyleLength(28f);
            close.style.height = new StyleLength(28f * k);
            close.style.marginLeft = new StyleLength(8f);
            if (closeHint != null)
                close.style.marginTop = close.style.marginBottom = close.style.marginRight = new StyleLength(0f);
            close.style.flexShrink = new StyleFloat(0f);
            close.style.paddingLeft = close.style.paddingRight = close.style.paddingTop = close.style.paddingBottom = new StyleLength(0f);
            close.style.borderTopWidth = close.style.borderBottomWidth = close.style.borderLeftWidth = close.style.borderRightWidth = new StyleFloat(1f);
            close.style.borderTopColor = close.style.borderBottomColor = close.style.borderLeftColor = close.style.borderRightColor = new StyleColor(CardBorder);
            Round(close, 14f);
            if (_haveFont) Try(() => close.style.unityFontDefinition = new StyleFontDefinition(_font));
            close.pickingMode = PickingMode.Position;
            close.add_clicked(_toastCloseHandler);
            if (closeHint == null) Try(() => ToastHover(close));
            return close;
        }

        private void ToastHover(VisualElement close)
        {
            _toastHot = false;
            var entered = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(
                new Action<PointerEnterEvent>(_ => _toastHot = true));
            var left = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(
                new Action<PointerLeaveEvent>(_ => _toastHot = false));
            close.RegisterCallback(entered, TrickleDown.NoTrickleDown);
            close.RegisterCallback(left, TrickleDown.NoTrickleDown);
            _toastHover.Add(entered);
            _toastHover.Add(left);
        }

        // toast-taskbar-v1 (FM코리아 Zoosh03 12-11: '전체화면해도 작업표시줄 때문에 오른쪽 아래 알림창이 살짝 잘려요'): FM's picture can run under the
        // Windows taskbar (borderless full screen, or a window reaching behind it). The notice keeps clear of the part the taskbar covers:
        // how far FM's picture reaches past the monitor's work area, bottom and right, in panel units (1920x1080 reference, match 0.5).
        private static (float Right, float Bottom) TaskbarInset()
        {
            try
            {
                var fm = GetForegroundWindow();
                if (fm == IntPtr.Zero || !GetClientRect(fm, out var c)) return (0f, 0f);
                var tl = new TbPoint { X = c.Left, Y = c.Top };
                var br = new TbPoint { X = c.Right, Y = c.Bottom };
                if (!ClientToScreen(fm, ref tl) || !ClientToScreen(fm, ref br)) return (0f, 0f);
                var mon = MonitorFromWindow(fm, 2 /* MONITOR_DEFAULTTONEAREST */);
                var mi = new TbMonitorInfo { Size = Marshal.SizeOf<TbMonitorInfo>() };
                if (mon == IntPtr.Zero || !GetMonitorInfo(mon, ref mi)) return (0f, 0f);
                int w = br.X - tl.X, h = br.Y - tl.Y;
                if (w < 200 || h < 200) return (0f, 0f);
                int bottom = Math.Max(0, Math.Min(200, br.Y - mi.Work.Bottom));
                int right = Math.Max(0, Math.Min(200, br.X - mi.Work.Right));
                if (bottom == 0 && right == 0) return (0f, 0f);
                float scale = (float)Math.Sqrt(w / 1920.0 * (h / 1080.0));
                if (scale <= 0.1f) scale = 1f;
                return (right / scale, bottom / scale);
            }
            catch (Exception) { return (0f, 0f); }
        }

        [StructLayout(LayoutKind.Sequential)] private struct TbRect { public int Left, Top, Right, Bottom; }
        [StructLayout(LayoutKind.Sequential)] private struct TbPoint { public int X, Y; }
        [StructLayout(LayoutKind.Sequential)] private struct TbMonitorInfo { public int Size; public TbRect Monitor; public TbRect Work; public uint Flags; }
        [DllImport("user32.dll")] private static extern bool GetClientRect(IntPtr hWnd, out TbRect rect);
        [DllImport("user32.dll")] private static extern bool ClientToScreen(IntPtr hWnd, ref TbPoint point);
        [DllImport("user32.dll")] private static extern IntPtr MonitorFromWindow(IntPtr hWnd, uint flags);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern bool GetMonitorInfo(IntPtr monitor, ref TbMonitorInfo info);

        private void HideToast()
        {
            if (_sevenToastCard != null)
            {
                try { _sevenToastMove.Detach(); } catch (Exception) { }
                _sevenToastCard = null;
                _sevenToastParked = false;
                DirtySeven();
            }
            _monthToastVisible = false;
            try { if (_checkVisible && _toastObject != null) _docRoots.Remove(_toastObject.Pointer); }
            catch (Exception) { }
            try { if (_toastObject != null) UnityEngine.Object.Destroy(_toastObject); }
            catch (Exception e) { Plugin.L.LogWarning("Could not remove the achievement notice: " + e.Message); }
            try { if (_toastSettings != null) UnityEngine.Object.Destroy(_toastSettings); }
            catch (Exception) { }
            _checkVisible = false;
            _toastObject = null;
            _toastSettings = null;
            _toastCloseHandler = null;
            _toastHot = _toastLmbWasDown = false;
            _toastHover.Clear();
            _queuedToast = false;
        }
    }
}
