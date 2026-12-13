using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    // mgrcard-v1 (FM Legacy study ①, jacob 12-13 card "1·2·3"): 감독 성적표 — the season in six subjects (영입 · 키우기 · 임대 ·
    // 살림 · 성적 · 기회 나누기), each 0–100, their average as the season's score, and the season's players. The same rules as the
    // dashboard's mod-mgrcard.js (one calculator), so Ctrl+F6, 결산만 and 야고비 show the same numbers. Only what FM shows.
    internal sealed partial class ReportBuilder
    {
        internal sealed record Subject(string Key, int? Score, string Why);

        internal sealed record SubjectCard(List<Subject> Subjects, int? Total, string Grade);

        private SubjectCard _subjects;

        internal SubjectCard Subjects() => _subjects ??= ComputeSubjects(_d, _s);

        internal static SubjectCard ComputeSubjects(SeasonData d, Strings s)
        {
            static double Cl(double v, double a, double b) => Math.Max(a, Math.Min(b, v));
            string Dec2(double v) => v.ToString("0.00", CultureInfo.InvariantCulture).Replace(".", s.Get("format.decimal"));
            var list = new List<Subject>();
            var squad = d.Squad.Where(p => p.Name != null).ToList();
            int lp = d.Matches.Count(m => m.League && !m.Friendly);
            int games = Math.Max(1, Math.Max(lp, squad.Count == 0 ? 0 : squad.Max(p => p.Appearances)));

            // 영입: this season's arrivals with five games or more — rating and share of the games
            var judged = new List<(PlayerSeason P, int G)>();
            foreach (var deal in d.Arrivals)
            {
                var p = squad.FirstOrDefault(x => (deal.PersonId != null && x.PersonId != null && deal.PersonId == x.PersonId)
                    || string.Equals(x.Name, deal.Player, StringComparison.OrdinalIgnoreCase));
                if (p == null || p.Appearances < 5 || judged.Any(j => j.P == p)) continue;
                double r = Math.Round(p.AverageRating, 2), sh = Math.Min(1.0, p.Appearances / (double)games);
                int pts = (r >= 7.2 ? 3 : r >= 6.95 ? 2 : r >= 6.7 ? 1 : 0) + (sh >= 0.6 ? 3 : sh >= 0.4 ? 2 : sh >= 0.2 ? 1 : 0);
                judged.Add((p, pts >= 5 ? 4 : pts >= 4 ? 3 : pts >= 2 ? 2 : 1));
            }
            list.Add(judged.Count > 0
                ? new Subject("buy", R0(judged.Average(j => j.G == 4 ? 100.0 : j.G == 3 ? 80 : j.G == 2 ? 55 : 25)),
                    s.Format("subj.why.buy", ("n", judged.Count.ToString(CultureInfo.InvariantCulture)), ("ok", judged.Count(j => j.G >= 3).ToString(CultureInfo.InvariantCulture))))
                : new Subject("buy", null, s.Get("subj.na.buy")));

            // 키우기: 23 and under — share of the minutes and their rating
            double tot = squad.Sum(p => (double)p.Minutes), ym = 0, yr = 0, yrm = 0;
            foreach (var p in squad.Where(p => p.Age > 0 && p.Age <= 23))
            {
                ym += p.Minutes;
                if (p.Appearances >= 5 && p.AverageRating > 0) { yr += Math.Round(p.AverageRating, 2) * p.Minutes; yrm += p.Minutes; }
            }
            if (tot > 0 && lp >= 3)
            {
                double ysh = ym / tot; double? yav = yrm > 0 ? yr / yrm : null;
                double v = Math.Min(1.0, ysh / 0.3) * 60 + (yav is double a ? Cl((a - 6.5) / 0.7, 0, 1) * 40 : 0);
                list.Add(new Subject("grow", R0(Cl(v, 0, 100)), s.Format("subj.why.grow", ("pct", R0(ysh * 100).ToString(CultureInfo.InvariantCulture)))
                    + (yav is double a2 ? " " + s.Format("subj.why.grow.rating", ("rating", Dec2(a2))) : "")));
            }
            else list.Add(new Subject("grow", null, s.Get("subj.na.games")));

            // 임대: our youth out on loan — games there and the rating
            var loans = YouthAdvisor.Build(d).Plans.Where(p => p.OnLoan).ToList();
            if (loans.Count > 0)
            {
                double v = loans.Average(p => Math.Min(1.0, (p.LoanApps ?? 0) / 15.0) * 50 + (p.LoanRating is double r && r > 0 ? Cl((r - 6.4) / 0.8, 0, 1) * 50 : 0));
                list.Add(new Subject("loan", R0(Cl(v, 0, 100)), s.Format("subj.why.loan", ("n", loans.Count.ToString(CultureInfo.InvariantCulture)),
                    ("ok", loans.Count(p => (p.LoanApps ?? 0) >= 8).ToString(CultureInfo.InvariantCulture)))));
            }
            else list.Add(new Subject("loan", null, s.Get("subj.na.loan")));

            // 살림: the balance since the season began, against the year's income (ManagerRating.Finance)
            if (d.BalanceStart is double start && d.BalanceEnd is double end)
            {
                double scale = d.Income is double inc && inc > 0 ? inc : Math.Max(Math.Abs(start), 1_000_000), dv = end - start;
                string how = Math.Abs(dv) < scale * 0.02 ? s.Get("subj.why.money.same") : dv > 0 ? s.Get("subj.why.money.up") : s.Get("subj.why.money.down");
                string pct = d.Income is double inc2 && inc2 > 0 ? " " + s.Format("subj.why.money.pct", ("pct", (dv > 0 ? "+" : "") + ((int)Math.Floor(dv / inc2 * 100 + 0.5)).ToString(CultureInfo.InvariantCulture))) : "";
                list.Add(new Subject("money", R0(Cl(10 + dv / scale * 25, 0, 15) / 15 * 100), how + pct));
            }
            else list.Add(new Subject("money", null, s.Get("subj.na.money")));

            // 성적: league place against the table and the media's pre-season pick (ManagerRating.League)
            int pos = d.LeaguePosition ?? 0, size = d.LeagueSize ?? 0, media = d.MediaPrediction ?? 0;
            if (pos == 1 && d.SeasonComplete)   // same as mod-mgrcard.js: 100 only once the season is over
                list.Add(new Subject("result", 100, s.Get("subj.why.result.title")));
            else if (pos > 0 && size >= 2 && lp >= 3)
            {
                double table = 1.0 - (pos - 1) / (double)(size - 1), exp = media > 0 ? Cl((media - pos) * 2.0, -10, 14) : 4;
                string why = (media > 0 ? s.Format("subj.why.result.media", ("media", media.ToString(CultureInfo.InvariantCulture))) + " " : "")
                    + s.Format(d.SeasonComplete ? "subj.why.result.final" : "subj.why.result.now", ("pos", pos.ToString(CultureInfo.InvariantCulture)));
                list.Add(new Subject("result", R0(Cl(26 * table + 6 + exp, 0, 40) / 40 * 100), why));
            }
            else list.Add(new Subject("result", null, s.Get("subj.na.result")));

            // 기회 나누기: how much of the minutes the eleven most-used players took
            var mins = squad.Select(p => p.Minutes).Where(m => m > 0).OrderByDescending(m => m).ToList();
            if (lp >= 5 && mins.Count >= 11)
            {
                double s11 = mins.Take(11).Sum(m => (double)m) / mins.Sum(m => (double)m);
                list.Add(new Subject("rot", R0(Cl((0.95 - s11) / 0.25, 0, 1) * 100), s.Format("subj.why.rot",
                    ("pct", R0(s11 * 100).ToString(CultureInfo.InvariantCulture)), ("n", squad.Count(p => p.Appearances >= 10).ToString(CultureInfo.InvariantCulture)))));
            }
            else list.Add(new Subject("rot", null, s.Get("subj.na.rot")));

            var scored = list.Where(x => x.Score != null).Select(x => x.Score.Value).ToList();
            int? total = scored.Count >= 3 ? R0(scored.Average()) : null;
            return new SubjectCard(list, total, total is int t ? ManagerRating.Grade(t) : null);
        }

        private void AddSubjectCard(ReportSection section)
        {
            var card = Subjects();
            if (card.Total == null) return;
            section.Add(new Subheading { Text = _s.Get("subj.title"), Key = "subj.title" });
            var facts = new Facts();
            facts.Items.Add((_s.Get("subj.total"), _s.Format("subj.total.value", ("grade", card.Grade), ("score", N(card.Total.Value))) + SubjectSay(card)));
            foreach (var x in card.Subjects)
                facts.Items.Add((_s.Get("subj." + x.Key), x.Score is int v ? _s.Format("subj.value", ("score", N(v)), ("why", x.Why)) : "- · " + x.Why));
            section.Add(facts);

            // the season's players: top scorer, top assists, best rating among regulars, best signing
            var squad = _d.Squad.Where(p => p.Name != null).ToList();
            var people = new Facts();
            var g = squad.Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).FirstOrDefault();
            var a = squad.Where(p => p.Assists > 0).OrderByDescending(p => p.Assists).FirstOrDefault();
            int regular = Math.Max(5, _d.CompetitiveMatches / 3);
            var r = squad.Where(p => p.Appearances >= regular && p.AverageRating > 0).OrderByDescending(p => p.AverageRating).FirstOrDefault();
            var best = TransferVerdicts().Where(v => v.Player != null && v.Grade >= 2).OrderByDescending(v => v.Grade).ThenByDescending(v => v.Player.AverageRating).FirstOrDefault();
            if (g != null) people.Items.Add((_s.Get("subj.p.goals"), _s.Format("subj.p.goals.value", ("name", g.Name), ("n", N(g.Goals)))));
            if (a != null) people.Items.Add((_s.Get("subj.p.assists"), _s.Format("subj.p.assists.value", ("name", a.Name), ("n", N(a.Assists)))));
            if (r != null) people.Items.Add((_s.Get("subj.p.rating"), _s.Format("subj.p.rating.value", ("name", r.Name), ("rating", r.AverageRating.ToString("0.00", CultureInfo.InvariantCulture).Replace(".", _s.Get("format.decimal"))))));
            if (best != null) people.Items.Add((_s.Get("subj.p.signing"), _s.Format("subj.p.rating.value", ("name", best.Player.Name), ("rating", best.Player.AverageRating.ToString("0.00", CultureInfo.InvariantCulture).Replace(".", _s.Get("format.decimal"))))));
            if (people.Items.Count > 0) section.Add(people);
            section.Add(new Note { Text = _s.Get("subj.note") });
        }

        // JS Math.round: .5 goes up (C#'s default would round it to even), so 야고비 and Ctrl+F6 never differ by one
        private static int R0(double v) => (int)Math.Round(v, MidpointRounding.AwayFromZero);

        private string SubjectSay(SubjectCard card)
        {
            var on = card.Subjects.Where(x => x.Score != null).OrderByDescending(x => x.Score).ToList();
            if (on.Count == 0) return "";
            var hi = on[0]; var lo = on[on.Count - 1];
            if (lo.Score >= 75) return " · " + _s.Get("subj.say.all");
            if (hi.Score < 50) return " · " + _s.Format("subj.say.hard", ("best", _s.Get("subj." + hi.Key)));
            return " · " + _s.Format("subj.say", ("best", _s.Get("subj." + hi.Key)), ("worst", _s.Get("subj." + lo.Key)));
        }
    }
}
