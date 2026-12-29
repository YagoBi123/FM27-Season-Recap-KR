using System;

namespace SeasonReview
{
    // mid-recap-v1: the parts that differ between the editions. The recap-only mode has its period bar, where 반기 is this
    // deck around the turn of the season; the full basic edition follows the calendar like the AI edition.
    internal sealed partial class ReportPanel
    {
        // The half-season tab of the recap-only mode as a deck. Outside the turn of the season, or when the deck cannot be
        // drawn, the tab keeps its single page.
        private bool A3HalfDeck(PanelModel model) =>
            Plugin.RecapOnly && _recapMode == RecapMode.Half && !_rxFallback && _rows && MidRecap.Offered(model?.Document?.Data);

        private bool SeasonSheet(PanelModel model) => _recapMode == RecapMode.Season || A3HalfDeck(model);

        private bool A3MidWanted(SeasonData data)
        {
            // A picture export renders the season's tabs for a moment; the deck behind it stays what it was.
            if (_pngRebuilding) return _a3Mid;
            if (Plugin.RecapOnly) return _recapMode == RecapMode.Half && MidRecap.Offered(data);
            return _a3MidPick == true ? MidRecap.Offered(data) : _a3MidPick == null && MidRecap.OpensItself(data);
        }

        private void A3MidSwitch(bool mid)
        {
            if (Plugin.RecapOnly) { PickPeriod(mid ? RecapMode.Half : RecapMode.Season); return; }
            _a3MidPick = mid;
            Render(_model);
        }

        private bool A3MidHasApp => !Plugin.RecapOnly;
        private void A3MidOpenApp() => LiveServer.Open();

        // season-story-v1: new pictures lie on the recap; this edition's loader looks every tick
        private void A3ArtWake() { }
    }
}
