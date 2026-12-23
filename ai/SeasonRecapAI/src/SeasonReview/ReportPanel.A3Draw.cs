namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private void A3Draw(UnityEngine.UIElements.VisualElement host, int index)
        {
            _a3Hero = A3Headline(index);
            try { A3DrawChapter(host, index); }
            finally { _a3Hero = null; }
        }

        private void A3DrawChapter(UnityEngine.UIElements.VisualElement host, int index)
        {
            switch (index)
            {
                case 0:
                    A3Board(host);
                    _a3CoverStage = A3HasStage;
                    try { A3Home(host); }
                    finally { _a3CoverStage = false; }
                    break;
                case 1: A3League(host); break;
                case 2: A3Players(host); break;
                case 3: A3Market(host); break;
                case 4: A3Records(host); break;
                case 5: A3Club(host); break;
                case 6: A3Next(host); break;
            }
        }
    }
}
