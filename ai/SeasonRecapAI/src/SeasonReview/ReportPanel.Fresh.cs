using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // recap-fresh-v1 (PC kit7 run 2: Ctrl+F6 opened at full time still showed the pre-match table, 27 games vs Yagobi's 28):
    // FM puts the result into its tables only after the match screen and the day processing end. While the panel is open,
    // the end of a busy spell (match or processing) reads the review again and redraws it where the player is.
    // v2 (Fable 22): page and scroll taken when the new review arrives, not when asked; waits while the left button is down
    // or the settings screen is open; a short line says the numbers were updated; nothing runs while the panel is closed.
    internal sealed partial class ReportPanel
    {
        private bool _freshBusySeen;
        private DateTime _freshNextPeek = DateTime.MinValue;
        private ScrollView _freshScroll;
        private Vector2 _freshOffset;
        private int _freshRestoreTicks;

        private ScrollView FreshCurrentScroll() =>
            _tabViews == null ? null : _rxRoot != null ? (_tabViews.Length > 0 ? _tabViews[0] : null)
            : _pageIndex >= 0 && _pageIndex < _tabViews.Length ? _tabViews[_pageIndex] : null;

        private void FreshTick()
        {
            if (_freshRestoreTicks > 0)
            {
                // The new page lays out over a frame or two; set the old scroll again until it holds.
                _freshRestoreTicks--;
                var view = FreshCurrentScroll();
                if (view != null && _freshOffset.y > 0f) Try(() => view.scrollOffset = _freshOffset);
            }
            if (!_open) { _freshBusySeen = false; _freshRestoreTicks = 0; return; }
            var now = DateTime.UtcNow;
            if (now < _freshNextPeek) return;
            _freshNextPeek = now.AddSeconds(1);
            if (_controller.GameBusy()) { _freshBusySeen = true; return; }
            if (!_freshBusySeen || _loading || _controller.PanelReadPending) return;
            if (_recapSettings || IsDown(VkLButton)) return;   // keep _freshBusySeen: try again next second
            _freshBusySeen = false;
            int generation = _generation;
            Plugin.L.LogInfo("Panel: game busy spell ended while open; reading the review again.");
            _controller.RequestPanelRead(model => Guarded("fresh", () =>
            {
                if (!_open || generation != _generation || model == null || model.Message != null) return;
                if (_recapSettings || IsDown(VkLButton)) { _freshBusySeen = true; return; }   // the player is busy: next quiet second
                int page = _pageIndex;
                _freshScroll = FreshCurrentScroll();
                _freshOffset = _freshScroll != null ? _freshScroll.scrollOffset : Vector2.zero;
                _lastShown = model; _lastShownAt = DateTime.Now; _lastShownPre = false;
                bool ko = (_recapStrings ??= Plugin.LoadStrings())?.Code == "ko";
                _statusSlot = false;
                bool part = _partialFix;   // recap-part-v1: the first read was taken before FM had its fixtures
                Render(WithNotice(model, (part ? ko ? "최신 기록으로 바꿨어요 · " : "Updated with the full record · " : ko ? "경기 결과를 반영해 새로 고쳤어요 · " : "Updated with the latest result · ") + _lastShownAt.ToString("HH:mm")), page);
                PartialAgain(model);
                var view = FreshCurrentScroll();
                if (view != null && _freshOffset.y > 0f) Try(() => view.scrollOffset = _freshOffset);
                _freshRestoreTicks = 3;
            }), userWaiting: false);
        }
    }
}
