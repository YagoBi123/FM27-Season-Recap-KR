using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    // v5.0: the youth page — the intake, every young player's plan (type, famous examples,
    // strengths, weaknesses, where to play next) and the intakes followed season by season.
    // Only visible attributes and ages are used; hidden values are never read.
    internal sealed partial class ReportBuilder
    {
        private ReportSection YouthSection()
        {
            var report = YouthAdvisor.Build(_d);
            bool intake = _d.YouthIntakeDays != null || _d.YouthPreviewTitle != null;
            if (report.Plans.Count == 0 && report.Cohorts.Count == 0 && !intake) return null;
            var section = Section("youth");

            var facts = new Facts();
            AddFact(facts, "youth.fact.players", N(report.Plans.Count));
            AddFact(facts, "youth.fact.top", N(report.Plans.Count(p => p.Grade == "S" || p.Grade == "A")));
            AddFact(facts, "youth.fact.debuts", N(report.Debuts));
            AddFact(facts, "youth.fact.loans", N(report.Plans.Count(p => p.OnLoan)));
            if (_d.YouthIntakeDays is int days)
                AddFact(facts, "youth.fact.intake", days <= 0 ? _s.Get("youth.intake.today") : _s.Format("youth.intake.days", ("n", N(days))));
            if (_d.YouthCandidates is int candidates && candidates > 0) AddFact(facts, "youth.fact.candidates", N(candidates));
            section.Add(facts);

            if (_d.YouthPreviewTitle != null || _d.YouthPreviewText != null)
            {
                section.Add(new Subheading { Text = _s.Get("youth.intake") });
                if (_d.YouthPreviewTitle != null) section.Add(new Paragraph { Text = _d.YouthPreviewTitle });
                if (_d.YouthPreviewText != null) section.Add(new Paragraph { Text = _d.YouthPreviewText });
            }

            if (report.Plans.Count > 0)
            {
                section.Add(new Subheading { Text = _s.Get("youth.plans") });
                var table = NewTable(new[] { "youth.col.player", "youth.col.age", "youth.col.where", "youth.col.ovr", "youth.col.grade", "youth.col.type", "youth.col.path" },
                    false, true, false, true, false, false, false);
                table.WrapText = true;
                foreach (var p in report.Plans.Take(30))
                {
                    int? delta = p.Previous is int before ? p.Overall - before : null;
                    table.Rows.Add(new[]
                    {
                        p.Name, N(p.Age), YouthWhere(p),
                        N(p.Overall) + (delta is int d && d != 0 ? " (" + (d > 0 ? "+" : "") + N(d) + ")" : ""),
                        p.Grade ?? "-", YouthType(p.Archetype), _s.Get("youth.path." + p.Path),
                    });
                }
                section.Add(table);

                section.Add(new Subheading { Text = _s.Get("youth.advice") });
                var advice = new Bullets();
                foreach (var p in report.Plans.Take(10))
                {
                    var parts = new List<string> { _s.Format("youth.line.type", ("name", p.Name), ("type", YouthType(p.Archetype)), ("comps", _s.Get("youth.comp." + p.Archetype))) };
                    if (p.Strengths.Count > 0) parts.Add(_s.Format("youth.line.good", ("list", string.Join(", ", p.Strengths.Select(a => _s.Get("fut.attr." + a.Attribute) + " " + N(a.Value))))));
                    if (p.Weaknesses.Count > 0) parts.Add(_s.Format("youth.line.bad", ("list", string.Join(", ", p.Weaknesses.Select(a => _s.Get("fut.attr." + a.Attribute) + " " + N(a.Value))))));
                    if (p.Focus.Count > 0) parts.Add(_s.Format("youth.line.focus", ("list", string.Join(", ", p.Focus.Select(a => _s.Get("fut.attr." + a))))));
                    parts.Add(_s.Get("youth.path." + p.Path) + " — " + YouthReason(p));
                    advice.Items.Add(string.Join(" ", parts));
                }
                section.Add(advice);
            }

            // The academy's season: young players who played for the first team, with their first moments.
            var academy = report.Plans.Where(p => p.FirstTeam && !p.OnLoan && p.Minutes > 0).OrderByDescending(p => p.Minutes).Take(12).ToList();
            if (academy.Count > 0)
            {
                section.Add(new Subheading { Text = _s.Get("youth.academy") });
                var table = NewTable(new[] { "youth.col.player", "youth.col.minutes", "youth.col.apps", "youth.col.goals", "youth.col.firstapp", "youth.col.firststart", "youth.col.firstgoal" },
                    false, true, true, true, false, false, false);
                foreach (var p in academy)
                    table.Rows.Add(new[]
                    {
                        p.Name + (p.Book?.DebutSeason == _d.Season ? " ★" : ""), N(p.Minutes), N(p.Apps), N(p.Goals) + " / " + N(p.Assists),
                        YouthWhen(p.Book?.FirstApp), YouthWhen(p.Book?.FirstStart), YouthWhen(p.Book?.FirstGoal),
                    });
                section.Add(table);
                section.Add(new Note { Text = _s.Get("youth.academy.note") });
            }

            // The manager's hall of fame: academy graduates who reached the first team.
            if (report.Alumni.Count > 0)
            {
                section.Add(new Subheading { Text = _s.Get("youth.hall") });
                var hall = NewTable(new[] { "youth.col.player", "youth.col.cohort", "youth.col.apps", "youth.col.goals", "youth.col.now" }, false, false, true, true, false);
                foreach (var e in report.Alumni.Take(15))
                {
                    var seasons = e.Seasons?.Values.ToList() ?? new List<YouthBook.SeasonCount>();
                    string now = e.Left != null ? _s.Format("youth.now.left", ("club", e.LeftTo ?? "?")) : e.Team == "loan" ? _s.Get("youth.path.onloan") : _s.Get("youth.where.first");
                    var badges = new List<string>();
                    if (e.Captain != null) badges.Add("©");
                    if (e.IntDebut != null || e.Caps != null) badges.Add("🌍");
                    if (e.Hattrick != null) badges.Add("⚽x3");
                    hall.Rows.Add(new[]
                    {
                        e.Name + (badges.Count > 0 ? " " + string.Join(" ", badges) : ""), e.Cohort ?? e.FirstSeason ?? "-",
                        N(seasons.Sum(c => c.Apps)), N(seasons.Sum(c => c.Goals)) + " / " + N(seasons.Sum(c => c.Assists)), now,
                    });
                }
                section.Add(hall);
            }

            if (report.Cohorts.Count > 0)
            {
                section.Add(new Subheading { Text = _s.Get("youth.cohorts") });
                var cohorts = NewTable(new[] { "youth.col.cohort", "youth.col.count", "youth.col.first", "youth.col.debuts", "youth.col.best", "youth.col.growth" },
                    false, true, true, true, false, true);
                foreach (var c in report.Cohorts)
                    cohorts.Rows.Add(new[]
                    {
                        c.Season, N(c.Count), N(c.InFirstTeam), N(c.Debuts),
                        c.Best == null ? "-" : c.Best + (c.BestOverall > 0 ? " (" + N(c.BestOverall) + ")" : ""),
                        (c.Growth > 0 ? "+" : "") + N(c.Growth),
                    });
                section.Add(cohorts);
            }
            section.Add(new Note { Text = _s.Get("youth.note") });
            return section;
        }

        private string YouthWhen(string when)
        {
            if (string.IsNullOrEmpty(when)) return "-";
            if (when[0] == '~') return _s.Format("youth.when.before", ("season", when.Substring(1)));
            return DateTime.TryParse(when, CultureInfo.InvariantCulture, DateTimeStyles.None, out var day) ? _s.Date(day) : when;
        }

        private string YouthType(string key) => key == null ? "-" : _s.Get("youth.arch." + key);

        private string YouthWhere(YouthAdvisor.Plan p) =>
            p.OnLoan ? _s.Format("youth.where.loan", ("club", p.LoanClub ?? "")) : p.FirstTeam ? _s.Get("youth.where.first") : p.Team ?? _s.Get("youth.where.youth");

        private string YouthReason(YouthAdvisor.Plan p) => _s.Format("youth.reason." + p.Reason,
            ("gap", (p.Gap > 0 ? "+" : "") + N(p.Gap)),
            ("blocker", p.Blocker ?? _s.Get("youth.blocker")),
            ("age", N(p.Age)),
            ("share", N(p.MinutesShare ?? 0)),
            ("rating", p.LoanRating is double r ? r.ToString("0.00", CultureInfo.InvariantCulture) : "-"));
    }
}
