using System;

namespace SeasonReview
{
    // mid-recap-v1: the parts that differ between the editions (this one has no period bar).
    internal sealed partial class ReportPanel
    {
        private bool A3MidWanted(SeasonData data) =>
            _a3MidPick == true ? MidRecap.Offered(data) : _a3MidPick == null && MidRecap.OpensItself(data);

        private void A3MidSwitch(bool mid)
        {
            _a3MidPick = mid;
            Render(_model);
        }

        private bool A3MidHasApp => true;
        private void A3MidOpenApp() => LiveServer.Open();

        // season-story-v1: new pictures lie on the recap; the loader looks again
        private void A3ArtWake() { _a3ArtDirty = true; }
    }
}
