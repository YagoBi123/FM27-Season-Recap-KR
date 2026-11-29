using System;
using System.Collections.Generic;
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

        private void TickToast()
        {
            try
            {
                if (_toastObject != null && DateTime.UtcNow >= _toastUntil) HideToast();
                if (_toastObject != null || !_controller.HasAchievementToast || !GameHasFocus()) return;
                if (_controller.TakeAchievementToast() is { } toast) ShowToast(toast);
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning("Achievement notice failed: " + e.Message);
                HideToast();
            }
        }

        private void ShowToast(AchievementToast toast)
        {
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

            var title = Keep(Text(PanelText.Bold("★ " + toast.Title), 17f, AccentColor, rich: true, wrap: false));
            title.style.marginBottom = new StyleLength(6f);
            card.Add(title);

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

        private void HideToast()
        {
            try { if (_toastObject != null) UnityEngine.Object.Destroy(_toastObject); }
            catch (Exception e) { Plugin.L.LogWarning("Could not remove the achievement notice: " + e.Message); }
            try { if (_toastSettings != null) UnityEngine.Object.Destroy(_toastSettings); }
            catch (Exception) { }
            _toastObject = null;
            _toastSettings = null;
        }
    }
}
