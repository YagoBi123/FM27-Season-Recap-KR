using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // Set once per mounted document. No polling, new artwork or paint callbacks.
        private string _a3Venue;
        private bool _a3CoverStage;
        // v13 (PC 19b77dff R3: 구단 역사 stayed office-green under 데이터 그래픽): a picked 결산 모양 has its own colours, so the stage's tint steps aside
        private bool A3HasStage => _a3Paint == 0 && (_a3Venue is RecapStage.Scrap or RecapStage.Office);

        private void A3Board(VisualElement host)
        {
            if (!A3HasStage) return;
            bool paper = _a3Venue == RecapStage.Scrap;
            // Keep the title and controls legible in both the light and dark panel palettes.
            var board = RxSurface.Light
                ? (paper ? new Color(.91f,.82f,.68f) : new Color(.84f,.88f,.83f))
                : (paper ? new Color(.17f,.11f,.075f) : new Color(.06f,.13f,.12f));
            host.style.backgroundColor = new StyleColor(board);
        }

        private void A3StageCard(VisualElement card, bool pin)
        {
            if (!A3HasStage) return;
            bool paper = _a3Venue == RecapStage.Scrap;
            var edge = paper ? new Color(.68f,.49f,.31f) : new Color(.66f,.55f,.35f);
            var s = card.style;
            s.borderTopColor = s.borderBottomColor = s.borderLeftColor = s.borderRightColor = new StyleColor(edge);
            s.borderTopLeftRadius = s.borderTopRightRadius = s.borderBottomLeftRadius =
                s.borderBottomRightRadius = new StyleLength(RxUnit(paper ? 1f : 5f));
            var baseColor = RxSurface.Light
                ? (paper ? new Color(.98f,.95f,.87f) : new Color(.93f,.96f,.94f))
                : (paper ? new Color(.145f,.12f,.10f) : new Color(.075f,.145f,.135f));
            s.backgroundColor = new StyleColor(baseColor);
            if (!pin) return;
            var tack = new VisualElement { pickingMode = PickingMode.Ignore };
            var p = tack.style;
            p.position = new StyleEnum<Position>(Position.Absolute);
            p.top = new StyleLength(RxUnit(2f));
            p.left = new StyleLength(RxUnit(2f));
            p.width = new StyleLength(RxUnit(paper ? 6f : 13f));
            p.height = new StyleLength(RxUnit(paper ? 6f : 2f));
            p.backgroundColor = new StyleColor(paper ? new Color(.81f,.23f,.15f) : edge);
            p.borderTopLeftRadius = p.borderTopRightRadius = p.borderBottomLeftRadius =
                p.borderBottomRightRadius = new StyleLength(RxUnit(paper ? 3f : 0f));
            card.Add(tack);
        }

        private void A3CareerStage(VisualElement page)
        {
            if (_a3Venue == null) return;
            A3Board(page);
            if (RecapStage.Trail(Rx.Data) is string trail)
                RxLabel(RxLine(page, RxRow, RxGap), "지나온 무대    " + trail, 16f, TextColor, true);
        }
    }
}
