using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // v4: "this season so far" — a page for checking in during the season: where the club
    // stands, the pace, recent form, the next games and who is carrying the team.
    internal sealed partial class ReportBuilder
    {
        // GX01: reuse the report's league results, never the live dashboard.
        private void GxRecentPoints(List<(string Label, string Value)> items)
        {
            var games = LeagueMatches().Where(m => m.Date != null)
                .OrderByDescending(m => m.Date).Take(6).Reverse().ToList();
            if (games.Count == 0 || games.Any(m => m.Outcome != 'W' && m.Outcome != 'D' && m.Outcome != 'L')) return;
            string label = _s.Code == "ko" ? "리그 최근 " + N(games.Count) + "경기" : "League · last " + N(games.Count);
            var form = string.Join(" ", games.Select(m => m.Outcome.ToString()));
            items.Add((label, form + "  ·  " + N(games.Sum(m => Points(m))) + " / " + N(3 * games.Count)));
        }

        // yu5-training-pro: in-season only. The snapshot stores session names, not measured day loads.
        private void AddSquadWeek(ReportSection section, int played)
        {
            if (played < 3) return;
            bool ko = _s.Code == "ko";
            var sessions = new Facts();
            if (_d.TrainingRaw != null)
            {
                var week = new List<TrainingRead.Day>();
                TrainingRead.FillWeek(_d.TrainingRaw, week);
                int today = week.FindIndex(day => day.today);
                for (int i = 0; i < Math.Min(week.Count, 7); i++)
                {
                    var day = week[i];
                    string label = day.day;
                    if (string.IsNullOrWhiteSpace(label) || label.Trim().All(char.IsDigit))
                    {
                        if (week.Count != 7 || today < 0 || _d.Date is not DateTime date) continue;
                        label = _s.Date(date.AddDays(i - today));
                    }
                    string session = day.session;
                    if (session != null && session.Trim().All(char.IsDigit)) session = null;
                    string text = string.Join(" · ", new[] { session, day.opponent }.Where(v => !string.IsNullOrWhiteSpace(v)));
                    if (text.Length == 0) continue;
                    sessions.Items.Add((label + (day.today ? (ko ? " · 오늘" : " · Today") : ""), text));
                }
            }
            var ready = _d.Squad.Where(q => q.Condition is >= 0 and <= 100 && q.Sharpness is >= 0 and <= 100)
                .OrderBy(q => q.Condition).ThenBy(q => q.Sharpness).ToList();
            if (sessions.Items.Count == 0 && ready.Count == 0) return;
            section.Add(new Subheading { Text = ko ? "이번 주 훈련 · 선수단 상태" : "Training · Squad readiness", Key = "yu5.week" });
            if (sessions.Items.Count > 0) section.Add(sessions);
            if (ready.Count == 0) return;

            var table = new Table
            {
                Headers = ko ? new[] { "체력 하위 " + N(Math.Min(3, ready.Count)) + "명", "체력", "경기 감각" }
                             : new[] { "Lowest condition", "Condition", "Sharpness" },
                Numeric = new[] { false, true, true }, HighlightRow = 0
            };
            table.Rows.Add(new[] { (ko ? "선수단 평균" : "Squad mean") + " · n=" + N(ready.Count),
                Decimal1(ready.Average(q => q.Condition.Value)) + "%", Decimal1(ready.Average(q => q.Sharpness.Value)) + "%" });
            foreach (var q in ready.Take(3))
                table.Rows.Add(new[] { q.Name, N(q.Condition.Value) + "%", N(q.Sharpness.Value) + "%" });
            section.Add(table);
        }

        private ReportSection NowSection()
        {
            if (_d.SeasonComplete) return null;
            var played = _d.Matches.Where(m => !m.Friendly).ToList();
            if (played.Count == 0 && _d.Upcoming.Count == 0) return null;
            var section = Section("now");
            var league = LeagueMatches();

            // Where we stand.
            var facts = new Facts();
            if (_d.LeaguePosition is int position)
                facts.Items.Add((_s.Get("now.position"), _s.Ordinal(position) + (_d.LeagueSize is int size ? " / " + N(size) : "")));
            if (league.Count > 0)
            {
                int points = league.Sum(m => Points(m));
                double ppg = points / (double)league.Count;
                int total = league.Count + _d.LeagueFixturesRemaining;
                facts.Items.Add((_s.Get("now.points"), _s.Format("now.points.value", ("points", N(points)), ("played", N(league.Count)))));
                facts.Items.Add((_s.Get("now.ppg"), _s.Decimal(ppg)));
                if (_d.LeagueFixturesRemaining > 0)
                    facts.Items.Add((_s.Get("now.pace"), _s.Format("now.pace.value", ("points", N((int)Math.Round(ppg * total))), ("games", N(total)))));
                // GX09: arithmetic bound only. No probability or standings model.
                if (_d.LeagueFixturesRemaining > 0)
                {
                    int gxBalance = _d.PointsFromTable ?? points;
                    int gxMax = gxBalance + 3 * _d.LeagueFixturesRemaining;
                    facts.Items.Add((_s.Code == "ko" ? "현재 → 전승 상한" : "Current → maximum", N(gxBalance) + " → " + N(gxMax)));
                }
                facts.Items.Add((_s.Get("now.left"), _s.Count(_d.LeagueFixturesRemaining, "leaguematch")));
            }
            if (_d.Standings.Count >= 2 && _d.LeaguePosition is int at)
            {
                var top = _d.Standings.FirstOrDefault(row => row.Position == 1);
                var mine = _d.Standings.FirstOrDefault(row => row.Position == at);
                int? Pts((string Team, int? Position, LeagueRecord Record, int? Points) row) => row.Points ?? row.Record?.Points;
                if (at > 1 && Pts(top) is int topPoints && Pts(mine) is int myPoints)
                    facts.Items.Add((_s.Get("now.gap"), _s.Format("now.gap.value", ("team", top.Team ?? "?"), ("points", N(topPoints - myPoints)))));
                else if (at == 1)
                {
                    var second = _d.Standings.FirstOrDefault(row => row.Position == 2);
                    if (Pts(second) is int secondPoints && Pts(mine) is int leadPoints)
                        facts.Items.Add((_s.Get("now.lead"), _s.Format("now.lead.value", ("points", N(leadPoints - secondPoints)))));
                }
            }
            if (league.Count > 0) GxRecentPoints(facts.Items);
            // Each cup: through to which round, or where it ended.
            foreach (var cup in _d.Cups.Where(c => !c.PlayOff && c.Competition != null).Take(5))
            {
                string status = null;
                try { status = _d.ConfirmedTitles.Contains(cup.Competition) ? _s.Get("details.winner") : CupOutcome(cup); }
                catch (Exception) { status = null; }
                if (!string.IsNullOrEmpty(status)) facts.Items.Add((cup.Competition, status));
            }
            if (facts.Items.Count > 0)
            {
                section.Add(new Subheading { Text = _s.Get("now.where"), Key = "now.where" });
                section.Add(facts);
            }

            // Next games.
            var next = _d.Upcoming.Where(m => m.Date != null).OrderBy(m => m.Date).Take(5).ToList();
            if (next.Count > 0)
            {
                section.Add(new Subheading { Text = _s.Get("now.next"), Key = "now.next" });
                var fixtures = new Table { Headers = new[] { _s.Get("now.h.date"), _s.Get("now.h.match"), _s.Get("now.h.comp") } };
                // yu5-results-pro: annotate only league opponents present in the existing table.
                foreach (var m in next)
                {
                    string rank = m.League && !m.PlayOff && TablePlace(m.Opponent) is int place && place > 0 ? " · " + _s.Ordinal(place) : "";
                    fixtures.Rows.Add(new[] { _s.Date(m.Date.Value), (m.Home ? _s.Get("now.home") : _s.Get("now.away")) + " · " + (m.Opponent ?? "?") + rank, m.Competition ?? "" });
                }
                section.Add(fixtures);
            }
            Safe(() => AddRunIn(section));
            Safe(() => AddSquadWeek(section, played.Count));

            // Who is carrying the team.
            var squad = _d.Squad.Where(p => p.Appearances > 0).ToList();
            if (squad.Count > 0)
            {
                var leaders = new Facts();
                if (squad.OrderByDescending(p => p.Goals).ThenBy(p => p.Appearances).ThenBy(p => p.Name, StringComparer.Ordinal).FirstOrDefault() is { Goals: > 0 } scorer)
                    leaders.Items.Add((_s.Get("now.scorer"), _s.Format("now.goals", ("name", scorer.Name), ("count", N(scorer.Goals)))));
                if (squad.OrderByDescending(p => p.Assists).ThenBy(p => p.Appearances).ThenBy(p => p.Name, StringComparer.Ordinal).FirstOrDefault() is { Assists: > 0 } maker)
                    leaders.Items.Add((_s.Get("now.maker"), _s.Format("now.assists", ("name", maker.Name), ("count", N(maker.Assists)))));
                int least = Math.Max(1, played.Count / 3);
                if (squad.Where(p => p.Appearances >= least && p.AverageRating > 0).OrderByDescending(p => p.AverageRating).FirstOrDefault() is { } best)
                    leaders.Items.Add((_s.Get("now.rating"), _s.Format("now.rating.value", ("name", best.Name), ("rating", _s.Decimal(best.AverageRating)))));
                var gxTop = squad.OrderByDescending(p => p.Goals + p.Assists).ThenByDescending(p => p.Goals)
                    .ThenByDescending(p => p.Minutes).FirstOrDefault();
                if (gxTop != null && gxTop.Goals + gxTop.Assists > 0)
                    leaders.Items.Add((_s.Code == "ko" ? "공격 포인트 · 전체 대회" : "G+A · all competitions",
                        gxTop.Name + "  ·  " + N(gxTop.Goals) + " + " + N(gxTop.Assists) + " = " + N(gxTop.Goals + gxTop.Assists)));
                if (leaders.Items.Count > 0)
                {
                    section.Add(new Subheading { Text = _s.Get("now.leaders"), Key = "now.leaders" });
                    section.Add(leaders);
                }
            }

            // The whole league table, our row highlighted.
            if (_d.Standings.Count >= 2)
                Safe(() => AddStandingsTable(section, "now.table"));

            // Our league position round by round, next to the past seasons.
            if (league.Count >= 2) Safe(() => AddSeasonChart(section));

            // Recent form, newest first.
            var recent = played.Where(m => m.Date != null).OrderByDescending(m => m.Date).Take(6).ToList();
            if (recent.Count > 0)
            {
                section.Add(new Subheading { Text = _s.Get("now.form"), Key = "now.form" });
                var form = new Table { Headers = new[] { _s.Get("now.h.date"), _s.Get("now.h.match"), _s.Get("now.h.score"), _s.Get("now.h.result") } };
                foreach (var m in recent)
                    form.Rows.Add(new[] { _s.Date(m.Date.Value), (m.Home ? _s.Get("now.home") : _s.Get("now.away")) + " · " + (m.Opponent ?? "?") + " (" + (m.Competition ?? "") + ")",
                        m.GoalsFor + "-" + m.GoalsAgainst, _s.Get("side.form." + m.Outcome) });
                section.Add(form);
                int unbeaten = 0, wins = 0;
                var ordered = played.Where(m => m.Date != null).OrderBy(m => m.Date).ToList();
                for (int i = ordered.Count - 1; i >= 0 && ordered[i].Outcome != 'L'; i--) unbeaten++;
                for (int i = ordered.Count - 1; i >= 0 && ordered[i].Outcome == 'W'; i--) wins++;
                var runs = new Bullets();
                if (wins >= 2) runs.Items.Add(_s.Format("now.run.wins", ("count", N(wins))));
                if (unbeaten >= 3) runs.Items.Add(_s.Format("now.run.unbeaten", ("count", N(unbeaten))));
                if (runs.Items.Count > 0) section.Add(runs);
            }

            // Fortress at home, army on the road (locked until five games each).
            if (!_d.Unavailable.Contains("matches") && league.Count > 0)
            {
                Safe(() => AddFortress(section));
                Safe(() => AddAwayArmy(section));
            }

            section.Add(new Note { Text = _s.Get("now.note") });
            return section;
        }
    }
}
