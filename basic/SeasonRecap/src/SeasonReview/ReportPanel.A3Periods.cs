using System;
using System.Linq;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // The two standalone popups already use panel units. Do not inherit the
        // transform, width or pixel floor of a previously mounted season deck.
        private readonly struct A3PeriodUnits : IDisposable
        {
            private readonly ReportPanel owner;
            private readonly float layout, pixels, width;
            private readonly int tier;

            internal A3PeriodUnits(ReportPanel panel)
            {
                owner = panel;
                layout = panel._rxLayoutScale;
                pixels = panel._rxPixelsPerUnit;
                width = panel.RxWidth;
                tier = panel.RxTier;
                float available = panel._box.layout.width;
                panel.RxWidth = float.IsFinite(available) && available > 0f
                    ? Math.Max(1f, available - panel.SideNavWidth - 64f)
                    : panel.WidePage ? 1320f : 810f;
                panel.RxTier = panel.RxWidth < 1320f ? 0 : panel.RxWidth >= 1680f ? 2 : 1;
                panel._rxLayoutScale = panel._rxPixelsPerUnit = 1f;
            }

            public void Dispose()
            {
                owner._rxLayoutScale = layout;
                owner._rxPixelsPerUnit = pixels;
                owner.RxWidth = width;
                owner.RxTier = tier;
            }
        }

        private bool A3PeriodColumns => _rows && RxWidth >= 1160f;

        private void A3MonthSummary(VisualElement host, MonthlyRecap view, Strings s)
        {
            var f = view.This;
            bool played = f.Games.Count > 0;
            int? change = view.RankFrom - view.RankTo;
            A3Stats(host,
                ("리그 승점", f.LeagueGames > 0 ? f.Points.ToString() : null, f.LeagueGames + "경기"),
                ("리그 순위", view.RankTo is int at && at > 0 ? s.Ordinal(at) : null,
                    change > 0 ? "▲ " + change : change < 0 ? "▼ " + (-change) : null),
                ("경기", played ? f.Games.Count.ToString() : null, s.Month(view.Month.Month)),
                ("득점", played ? f.Goals.ToString() : null, null),
                ("실점", played ? f.Against.ToString() : null, null),
                ("무실점", played ? f.Clean.ToString() : null, "경기"));
        }

        private void A3HalfSummary(VisualElement host, MatchResult[] games)
        {
            if (games.Length == 0) return;
            A3Stats(host,
                ("공식전", games.Length.ToString(), "해당 반기"),
                ("승", games.Count(g => g.Outcome == 'W').ToString(), null),
                ("무", games.Count(g => g.Outcome == 'D').ToString(), "승부차기 포함"),
                ("패", games.Count(g => g.Outcome == 'L').ToString(), null),
                ("득점", games.Sum(g => g.GoalsFor).ToString(), null),
                ("실점", games.Sum(g => g.GoalsAgainst).ToString(), null));
        }
    }
}
