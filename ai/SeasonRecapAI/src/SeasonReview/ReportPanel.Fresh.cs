using System;

namespace SeasonReview
{
    // recap-fresh-v1 (PC kit7 run 2: Ctrl+F6 opened at full time still showed the pre-match table, 27 games vs Yagobi's 28):
    // FM puts the result into its tables only after the match screen and the day processing end. While the panel is open,
    // the end of a busy spell (match or processing) reads the review again and redraws it on the same page.
    internal sealed partial class ReportPanel
    {
        private bool _freshBusySeen;
        private DateTime _freshNextPeek = DateTime.MinValue;

        private void FreshTick()
        {
            if (!_open) { _freshBusySeen = false; return; }
            var now = DateTime.UtcNow;
            if (now < _freshNextPeek) return;
            _freshNextPeek = now.AddSeconds(1);
            if (_controller.GameBusy()) { _freshBusySeen = true; return; }
            if (!_freshBusySeen || _loading || _controller.PanelReadPending) return;
            _freshBusySeen = false;
            int generation = _generation, page = _pageIndex;
            Plugin.L.LogInfo("Panel: game busy spell ended while open; reading the review again.");
            _controller.RequestPanelRead(model => Guarded("fresh", () =>
            {
                if (!_open || generation != _generation || model == null || model.Message != null) return;
                _lastShown = model; _lastShownAt = DateTime.Now; _lastShownPre = false;
                Render(model, page);
            }), userWaiting: false);
        }
    }
}
