namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // Transitional chapter providers. Bundle 2 supplies the compact six-tile renderers.
        private void A3Draw(UnityEngine.UIElements.VisualElement host, int index)
        {
            var v = Rx.Cover;
            A3Stats(host, ("순위", v.Position?.ToString(), v.League), ("승점", v.Points?.ToString(), null),
                ("득점", v.Total?.GoalsFor.ToString(), null), ("실점", v.Total?.GoalsAgainst.ToString(), null));
            switch (index)
            {
                case 0: BookCover(host); break;
                case 1: BookLeague(host); break;
                case 2: BookPlayers(host); break;
                case 3: BookMarket(host); break;
                case 4: RxHonoursView(host); break;
                case 5: RxBookRead(host, "fans", "board", "story", "wrapped"); break;
                case 6: RxBookRead(host, "outlook"); break;
            }
        }
    }
}
