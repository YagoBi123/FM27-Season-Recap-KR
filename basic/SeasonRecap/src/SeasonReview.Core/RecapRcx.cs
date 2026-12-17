using System;
using System.Runtime.CompilerServices;

namespace SeasonReview
{
    // A projection over the already completed report, never a second season read.
    // The owner is the flat source panel. A refresh/AI rebuild gets a new owner
    // even when the displayed club and season labels happen to be identical.
    internal sealed partial class RecapRcx
    {
        internal readonly ReportDocument Doc;
        internal readonly SeasonData Data;
        internal readonly RecapBoard Board;
        internal readonly Strings Strings;

        internal RecapRcx(PanelModel model, Strings strings)
        {
            Doc = model?.Document;
            Data = Doc?.Data;
            Board = model?.Board;
            Strings = strings;
        }

        private static readonly ConditionalWeakTable<PanelModel, RecapRcx> Cache = new();

        // Main-thread view binding only. A retired save is not rooted by this cache.
        internal static RecapRcx For(PanelModel model, Strings strings)
        {
            if (model?.Document?.Data == null || model.Message != null) return null;
            var owner = model.Source ?? model;
            if (Cache.TryGetValue(owner, out var existing))
            {
                if (ReferenceEquals(existing.Doc, model.Document) && ReferenceEquals(existing.Data, model.Document.Data)
                    && (existing.Board != null || model.Board == null)) return existing;
                Cache.Remove(owner);
            }
            var view = new RecapRcx(model, strings);
            Cache.Add(owner, view);
            return view;
        }

        // The original pages can be merged, split or absent. A projected group ID
        // is not a tab offset. Prefer an exact destination to a joined part.
        internal static int FindDetail(PanelModel model, string id)
        {
            if (model == null || string.IsNullOrWhiteSpace(id)) return -1;
            int joined = -1;
            for (int i = 0; i < model.Tabs.Count; i++)
            {
                var tab = model.Tabs[i];
                if (tab.Id == id) return i;
                if (joined < 0 && tab.Shows(id)) joined = i;
            }
            return joined;
        }

        internal static int Tier(double availableWidth)
        {
            if (!double.IsFinite(availableWidth) || availableWidth <= 0) return -1;
            int width = (int)Math.Floor(availableWidth);
            return width <= 1366 ? 0 : width < 2200 ? 1 : 2;
        }

        // Pixel correction only for our reference-sized root. A shared FM panel
        // already exposes virtual units after its own UI scale has been applied.
        internal static float AvailableWidth(float logicalWidth, float rootWidth, int viewportPixels, bool referenceRoot)
        {
            if (!(logicalWidth > 0) || !float.IsFinite(logicalWidth)) return 0;
            if (!referenceRoot) return logicalWidth;
            if (!(rootWidth > 0) || !float.IsFinite(rootWidth) || viewportPixels < 1) return 0;
            return (float)((double)logicalWidth * viewportPixels / rootWidth);
        }
    }
}
