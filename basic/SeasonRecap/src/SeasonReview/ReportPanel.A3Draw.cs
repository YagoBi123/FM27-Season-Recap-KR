namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private void A3Draw(UnityEngine.UIElements.VisualElement host, int index)
        {
            if (index == 0 && !_a3Mid) A3FateFirst(host);   // big-season-v1: a title, a promotion or a relegation opens the recap
            _a3Hero = _a3Mid ? null : A3Headline(index);
            try { if (_a3Mid) A3MidChapter(host, index); else if (!A3PaintedGraph(host, index) && !A3PaintedChapter(host, index)) A3DrawChapter(host, index); }   // recap-draw-v2, v9
            finally { _a3Hero = null; }
        }

        private void A3DrawChapter(UnityEngine.UIElements.VisualElement host, int index)
        {
            switch (index)
            {
                case 0:
                    if (A3Painted(host)) break;   // recap-draw-v1: the page painted like the web, picked in 보기 설정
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
