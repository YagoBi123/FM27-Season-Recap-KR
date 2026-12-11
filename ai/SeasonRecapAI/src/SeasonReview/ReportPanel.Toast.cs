using System;
using System.Collections.Generic;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // The achievement notice: a small card in the bottom-right corner, in its own overlay
    // document, shown for a few seconds whether the panel is open or not. It never takes
    // the pointer, so the game stays usable underneath.
    internal sealed partial class ReportPanel
    {
        private const double ToastSeconds = 9;
        private GameObject _toastObject;
        private PanelSettings _toastSettings;
        private DateTime _toastUntil;
        // Kept here (not in the panel's handler list, which a re-render clears) while the notice is up.
        private Il2CppSystem.Action _toastCloseHandler;
        // toast-once-v1 (FM코리아 호소Zero 12-11: an achievement notice stayed in the corner and its × did nothing):
        // the × also closes on the left button released over it (its click event does not always come, like 닫기),
        // with its own hover handlers that a panel re-render does not clear.
        private bool _toastHot, _toastLmbWasDown;
        private readonly List<object> _toastHover = new();

        private void TickToast()
        {
            try
            {
                if (_toastObject != null)
                {
                    var lmbDown = IsDown(VkLButton) && GameHasFocus();
                    if (_toastHot && _toastLmbWasDown && !lmbDown)
                    {
                        Plugin.L.LogInfo("Notice: closed by its × (pointer up).");
                        _toastUntil = DateTime.MinValue;
                    }
                    _toastLmbWasDown = lmbDown;
                }
                if (_toastObject != null && DateTime.UtcNow >= _toastUntil) HideToast();
                if (_toastObject != null || !GameHasFocus()) return;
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

        private void ShowToast(AchievementToast toast)
        {
            // toast-once-v1: one notice at a time. A second one used to replace _toastObject and leave the first card
            // in the game with nothing left to remove it (the mid-season notice right after an achievement notice).
            if (_toastObject != null) HideToast();
            var (host, root, _) = CreateDocument(OwnName + "Toast", 1f, out var own);
            _toastObject = host;
            _toastSettings = own;
            _toastUntil = DateTime.UtcNow.AddSeconds(ToastSeconds);
            root.pickingMode = PickingMode.Ignore;

            var created = new List<VisualElement>();
            T Keep<T>(T element) where T : VisualElement
            {
                created.Add(element);
                return element;
            }

            var best = toast.Badges.Count > 0 ? toast.Badges[0].Tier : BadgeTier.Gold;
            var accent = MedalColor(best);
            var card = Keep(new VisualElement());
            card.style.width = new StyleLength(390f);
            card.style.marginRight = new StyleLength(28f);
            card.style.marginBottom = new StyleLength(28f);
            // Auto margins push the card into the bottom-right corner of the full-screen root.
            card.style.marginTop = new StyleLength(StyleKeyword.Auto);
            card.style.marginLeft = new StyleLength(StyleKeyword.Auto);
            card.style.backgroundColor = new StyleColor(BoxBg);
            card.style.borderTopWidth = card.style.borderBottomWidth = card.style.borderRightWidth = new StyleFloat(1f);
            card.style.borderTopColor = card.style.borderBottomColor = card.style.borderRightColor =
                new StyleColor(new Color(accent.r, accent.g, accent.b, 0.55f));
            card.style.borderLeftWidth = new StyleFloat(5f);
            card.style.borderLeftColor = new StyleColor(accent);
            Round(card, 10f);
            Pad(card, 16f, 12f);

            // The title with a close button: the only part of the notice that takes the pointer.
            var head = Keep(new VisualElement());
            if (_rows) head.style.flexDirection = _rowDirection;
            head.style.alignItems = new StyleEnum<Align>(Align.Center);
            head.style.marginBottom = new StyleLength(6f);
            var title = Keep(Text(PanelText.Bold("★ " + toast.Title), 17f, AccentColor, rich: true, wrap: false));
            title.style.flexGrow = new StyleFloat(1f);
            title.style.flexShrink = new StyleFloat(1f);
            title.style.minWidth = new StyleLength(0f);
            head.Add(title);
            Try(() => head.Add(ToastCloseButton()));
            card.Add(head);

            foreach (var badge in toast.Badges)
            {
                var color = MedalColor(badge.Tier);
                var line = Keep(new VisualElement());
                if (_rows) line.style.flexDirection = _rowDirection;
                line.style.alignItems = new StyleEnum<Align>(Align.Center);
                line.style.marginTop = new StyleLength(5f);
                line.style.paddingTop = line.style.paddingBottom = new StyleLength(5f);
                line.style.paddingLeft = line.style.paddingRight = new StyleLength(8f);
                line.style.backgroundColor = new StyleColor(Color.Lerp(TileBg, color, 0.14f));
                Round(line, 6f);

                var medal = Keep(Medal(badge.Tier, badge.TierLabel, 38f, picture: false));
                medal.style.marginRight = new StyleLength(10f);
                line.Add(medal);

                var copy = Keep(new VisualElement());
                copy.style.flexGrow = new StyleFloat(1f);
                copy.style.flexShrink = new StyleFloat(1f);
                copy.style.minWidth = new StyleLength(0f);
                copy.Add(Keep(Text(PanelText.Bold(badge.Name), 14.5f, TextColor, rich: true, wrap: false)));
                if (!string.IsNullOrEmpty(badge.Detail)) copy.Add(Keep(Text(badge.Detail, 12f, DimColor)));
                line.Add(copy);
                card.Add(line);
            }
            if (!string.IsNullOrEmpty(toast.More))
            {
                var more = Keep(Text(toast.More, 12f, DimColor, wrap: false));
                more.style.marginTop = new StyleLength(6f);
                card.Add(more);
            }
            if (!string.IsNullOrEmpty(toast.Hint))
            {
                var hint = Keep(Text(toast.Hint, 11f, DimColor));
                hint.style.marginTop = new StyleLength(8f);
                card.Add(hint);
            }
            foreach (var element in created) element.pickingMode = PickingMode.Ignore;
            root.Add(card);
        }

        /// <summary>The "×" in the notice's corner. It only marks the notice as over; the next tick removes it
        /// (never destroyed inside its own click).</summary>
        private Button ToastCloseButton()
        {
            _toastCloseHandler = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(
                new Action(() => Guarded("toast close", () => _toastUntil = DateTime.MinValue)));
            var close = new Button();
            close.text = "×";
            close.tooltip = Plugin.LoadStrings().Get("toast.close");
            close.style.fontSize = new StyleLength(18f);
            close.style.color = new StyleColor(DimColor);
            close.style.backgroundColor = new StyleColor(Color.clear);
            close.style.width = new StyleLength(28f);
            close.style.height = new StyleLength(28f);
            close.style.marginLeft = new StyleLength(8f);
            close.style.flexShrink = new StyleFloat(0f);
            close.style.paddingLeft = close.style.paddingRight = close.style.paddingTop = close.style.paddingBottom = new StyleLength(0f);
            close.style.borderTopWidth = close.style.borderBottomWidth = close.style.borderLeftWidth = close.style.borderRightWidth = new StyleFloat(1f);
            close.style.borderTopColor = close.style.borderBottomColor = close.style.borderLeftColor = close.style.borderRightColor = new StyleColor(CardBorder);
            Round(close, 14f);
            if (_haveFont) Try(() => close.style.unityFontDefinition = new StyleFontDefinition(_font));
            close.pickingMode = PickingMode.Position;
            close.add_clicked(_toastCloseHandler);
            Try(() => ToastHover(close));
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

        private void HideToast()
        {
            try { if (_toastObject != null) UnityEngine.Object.Destroy(_toastObject); }
            catch (Exception e) { Plugin.L.LogWarning("Could not remove the achievement notice: " + e.Message); }
            try { if (_toastSettings != null) UnityEngine.Object.Destroy(_toastSettings); }
            catch (Exception) { }
            _toastObject = null;
            _toastSettings = null;
            _toastCloseHandler = null;
            _toastHot = _toastLmbWasDown = false;
            _toastHover.Clear();
            _queuedToast = false;
        }
    }
}
