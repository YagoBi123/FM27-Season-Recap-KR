using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    /// <summary>one-sign-v1 (PC 12-27: 최고의 영입 was Bird in the app and Lund inside FM): the best signing of the season by one rule, for every page of the recap inside FM.
    /// The twin of gradeSignings and signOrder in live/app.js, keep them in step: what he did against what he cost; equal grades go to the one who did more,
    /// then the dearer one, then the name.</summary>
    internal static class BestSigning
    {
        internal static (PlayerSeason Player, TransferDeal Deal, string Grade) Of(SeasonData d)
        {
            var buys = d.Arrivals.Where(t => !string.IsNullOrWhiteSpace(t?.Player)).ToArray();
            if (buys.Length == 0) return default;
            var squad = d.Squad.Where(p => p?.Name != null).ToArray();
            double top = Math.Max(1, buys.Where(t => !t.Loan).Select(t => t.Fee).DefaultIfEmpty(0).Max()), budget = d.TransferBudgetStart ?? 0;
            double big = Math.Max(top * .6, budget * .25), cheap = Math.Max(top * .2, budget * .06);
            var all = new List<(PlayerSeason Player, TransferDeal Deal, string Grade, int Score, double Did)>();
            foreach (var t in buys)
            {
                var same = squad.Where(x => x.Name == t.Player && (t.PersonId == null || x.PersonId == null || x.PersonId == t.PersonId)).Take(2).ToArray();
                if (same.Length != 1 || same[0].Appearances < 4) continue;
                var p = same[0]; double apps = p.Appearances, rating = Math.Round(p.AverageRating, 2);
                bool low = t.Loan || t.Fee <= cheap, dear = !low && t.Fee >= big, keeper = p.Position == "GK" || p.PositionLine == 0;
                double did = (rating > 0 ? (rating - 6.75) * 4 : 0) + (keeper ? 0 : (p.Goals + p.Assists) / apps * 2.2)
                    + (Math.Min(apps, p.Starts ?? p.LineupStarts) / apps - .5) * 1.2 + Math.Min(1, apps / 15) * .6;
                var (score, grade) = did >= 2.6 ? low ? (5, "대박") : (4, "대성공") : did >= 1.3 ? low ? (4, "가성비 갑") : dear ? (3, "성공") : (4, "대성공")
                    : did >= .3 ? low ? (3, "쏠쏠") : dear ? (2, "본전") : (3, "성공") : did >= -.8 && low ? (2, "본전") : (0, null);
                if (grade != null) all.Add((p, t, grade, score, did));
            }
            var best = all.OrderByDescending(x => x.Score).ThenByDescending(x => x.Did).ThenByDescending(x => x.Deal.Fee).ThenBy(x => x.Player.Name, StringComparer.Ordinal).FirstOrDefault();
            return (best.Player, best.Deal, best.Grade);
        }
    }
}
