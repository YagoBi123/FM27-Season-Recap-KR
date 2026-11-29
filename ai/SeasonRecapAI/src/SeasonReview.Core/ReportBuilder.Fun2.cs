using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // v2.9: the card value chart, the team-of-the-season hall of fame and seven card,
    // jinx and manager-type achievements.
    internal sealed partial class ReportBuilder
    {
        private PlayerSnapshot FindPast(List<PlayerSnapshot> players, string name, uint? id) =>
            players.FirstOrDefault(s => id != null && s.PersonId == id) ??
            players.FirstOrDefault(s => string.Equals(s.Name, name, StringComparison.OrdinalIgnoreCase));

        /// <summary>The card score of a saved season's statistics (same formula as this season's cards;
        /// the team's clean sheets of that season are not kept, so they count as ordinary).</summary>
        private static int? PastOverall(PlayerSnapshot snapshot, int seasonTop, int group)
        {
            if (snapshot == null || snapshot.Appearances < 3 || snapshot.AverageRating <= 0) return null;
            if (snapshot.CardOverall is int card) return card;
            double nineties = snapshot.Minutes > 0 ? snapshot.Minutes / 90.0 : snapshot.Appearances * 0.85;
            int overall = FutOverall(snapshot.AverageRating, snapshot.Appearances, snapshot.Goals, snapshot.Assists, nineties,
                Math.Min(1.0, snapshot.Appearances / (double)Math.Max(1, seasonTop)), group, 0.25);
            return overall > 0 ? overall : null;
        }

        private void AddFutTrend(ReportSection section)
        {
            var past = _d.PastPlayers.Where(p => p.Players != null && p.Players.Count > 0).Take(7).Reverse().ToList();
            if (past.Count == 0) return;
            var cards = FutCards();
            var trend = new FutTrend { Note = _s.Get("fut.trend.note") };
            trend.Seasons.AddRange(past.Select(p => p.Season ?? "?"));
            trend.Seasons.Add(_d.Season ?? "");
            foreach (var card in cards.Take(14))
            {
                var player = _d.Squad.FirstOrDefault(p => p.Name == card.Name);
                var values = new List<int?>();
                foreach (var (_, players) in past)
                {
                    int top = Math.Max(1, players.Max(p => p.Appearances));
                    values.Add(PastOverall(FindPast(players, card.Name, player?.PersonId), top, card.Line));
                }
                values.Add(card.Overall);
                if (values.Count(v => v.HasValue) < 2) continue;
                trend.Rows.Add(new TrendRow(card.Name, card.Position, card.Tier, card.Kind, card.Portrait, values));
                if (trend.Rows.Count >= 8) break;
            }
            if (trend.Rows.Count == 0) return;
            section.Add(new Subheading { Text = _s.Get("fut.trend.title"), Key = "fut.trend.title" });
            section.Add(trend);
        }

        private void AddTotsHall(ReportSection section)
        {
            var hall = new TotsHall { Note = _s.Get("fut.hall.note"), RegularsTitle = _s.Get("fut.hall.regulars") };
            if (_d.Tots.Count > 0)
                hall.Seasons.Add((_d.Season ?? "", _d.Tots.Select(t => new TotsPlayer(t.Position, t.Name, t.Overall, t.Kind, true)).ToList()));
            foreach (var past in _d.PastSeasons.Where(p => p.Tots != null && p.Tots.Count > 0).Take(9))
                hall.Seasons.Add((past.Season ?? "?", past.Tots.Select(t => new TotsPlayer(t.Position, t.Name, t.Overall, t.Kind, false)).ToList()));
            if (hall.Seasons.Count == 0) return;
            hall.Regulars.AddRange(hall.Seasons.SelectMany(s => s.Players.Select(p => p.Name)).GroupBy(n => n, StringComparer.OrdinalIgnoreCase)
                .Where(g => g.Count() >= 2).OrderByDescending(g => g.Count()).Take(8).Select(g => (g.Key, g.Count())));
            section.Add(new Subheading { Text = _s.Get("fut.hall.title"), Key = "fut.hall.title" });
            section.Add(hall);
        }

        private void MoreFunBadges(Func<string, BadgeTier, (string Name, object Value)[], Badge> add)
        {
            (string, object)[] Args(params (string, object)[] args) => args;
            var cards = FutCards();
            int elite = cards.Count(c => c.Overall >= 85);
            if (elite >= 3) add("cardcollector", BadgeTier.Silver, Args(("count", N(elite))));

            var rebel = cards.Where(c => c.Delta is int d && c.Overall - d < 65 && c.Overall >= 75).OrderByDescending(c => c.Delta).FirstOrDefault();
            if (rebel != null)
                add("bronzerebel", BadgeTier.Silver, Args(("player", rebel.Name), ("before", N(rebel.Overall - rebel.Delta.Value)), ("now", N(rebel.Overall))));

            if (_d.Tots.Count >= 11 && _d.Tots.All(t => t.Overall >= 75))
                add("allgold", BadgeTier.Gold, Args(("low", N(_d.Tots.Min(t => t.Overall)))));

            if (_d.Tots.Count > 0)
            {
                var regular = _d.Tots.Select(t => (Entry: t, Count: 1 + _d.PastSeasons.Count(p => p.Tots != null && p.Tots.Any(o =>
                        t.PersonId != null && o.PersonId == t.PersonId || string.Equals(o.Name, t.Name, StringComparison.OrdinalIgnoreCase)))))
                    .OrderByDescending(x => x.Count).First();
                if (regular.Count >= 3) add("totsregular", BadgeTier.Gold, Args(("player", regular.Entry.Name), ("count", N(regular.Count))));
            }

            var last = _d.PastSeasons.FirstOrDefault();
            if (last?.JinxDay is int jinxDay)
            {
                var onDay = _d.Matches.Where(m => !m.Friendly && m.Date.HasValue && (int)m.Date.Value.DayOfWeek == jinxDay).ToList();
                var all = _d.Matches.Where(m => !m.Friendly).ToList();
                if (onDay.Count >= 3 && Ppg(onDay) >= Ppg(all) && onDay.Any(m => m.Outcome == 'W'))
                    add("jinxbreaker", BadgeTier.Bronze, Args(("day", DayName((DayOfWeek)jinxDay)), ("record",
                        onDay.Count(m => m.Outcome == 'W') + "-" + onDay.Count(m => m.Outcome == 'D') + "-" + onDay.Count(m => m.Outcome == 'L'))));
            }

            if (ManagerTypeOf() is { } type)
            {
                string before = last?.ManagerType;
                if (before != null && before.Length == 4 && Enumerable.Range(0, 4).All(i => before[i] != type.Code[i]))
                    add("shapeshifter", BadgeTier.Silver, Args(("before", before), ("now", type.Code)));
                var recent = _d.PastSeasons.Take(2).Select(p => p.ManagerType).ToList();
                if (recent.Count == 2 && recent.All(code => code == type.Code))
                    add("steadytype", BadgeTier.Bronze, Args(("code", type.Code), ("name", _s.Get("mtype.name." + type.Code))));
            }
        }
    }
}
