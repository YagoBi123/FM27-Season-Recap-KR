using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // club-ledger-v1 (jacob 12-12, after another recap plugin's 재정 / 구단·서포터 pages): what we lacked was how the club
    // grew season by season, and the money of one season on one line. ① 구단 살림 연표 under 구단·팬 평가,
    // ② 돈의 흐름 at the top of 재정. Both only from numbers 야고비 already reads.
    internal sealed partial class ReportBuilder
    {
        /// <summary>Average home crowd of the season: the game's own average, else the competitive home games seen.</summary>
        internal static int? SeasonCrowd(SeasonData d)
        {
            if (d == null) return null;
            if (d.AverageAttendance is double a && a > 0) return (int)Math.Round(a);
            var home = d.Matches.Where(m => m.Home && !m.Friendly && m.Attendance is int n && n > 0).ToList();
            return home.Count >= 3 ? (int)Math.Round(home.Average(m => (double)m.Attendance.Value)) : (int?)null;
        }

        /// <summary>① one row per season at this club (journal lines with the new numbers + this season), oldest first.</summary>
        private void AddClubLedger(ReportSection section)
        {
            int? crowd = SeasonCrowd(_d);
            if (crowd == null && _d.BalanceEnd == null && _d.WeeklyWages == null) return;
            var past = _d.CareerJournal
                .Where(j => j != null && j.Club == _d.Club && j.Season != _d.Season && (j.Crowd != null || j.BalanceEnd != null || j.WeeklyWages != null))
                .OrderBy(j => j.Season, StringComparer.Ordinal).ToList();
            if (past.Count > 5) past = past.Skip(past.Count - 5).ToList();
            section.Add(new Subheading { Text = _s.Get("ledger.title"), Key = "ledger.title" });
            var table = new Table
            {
                Headers = new[] { _s.Get("ledger.season"), _s.Get("ledger.league"), _s.Get("ledger.crowd"), _s.Get("ledger.balance"), _s.Get("ledger.wages") },
                Numeric = new[] { false, false, true, true, true },
            };
            foreach (var j in past)
                table.Rows.Add(new[] { j.Season, LedgerLeague(j.Division, j.Position), j.Crowd is int c ? Big(c) : "–",
                    j.BalanceEnd is double b ? Signed(b) : "–", j.WeeklyWages is double w ? Cash(w * 52) : "–" });
            var last = past.LastOrDefault();
            table.Rows.Add(new[] { _d.SeasonComplete ? _d.Season : _s.Format("ledger.running", ("season", _d.Season)), LedgerLeague(_d.Division, _d.LeaguePosition),
                crowd is int cc ? Big(cc) + Arrow(cc, last?.Crowd) : "–",
                _d.BalanceEnd is double bb ? Signed(bb) + Arrow(bb, last?.BalanceEnd) : "–",
                _d.WeeklyWages is double ww ? Cash(ww * 52) + Arrow(ww, last?.WeeklyWages) : "–" });
            table.HighlightRow = table.Rows.Count - 1;
            section.Add(table);
            section.Add(new Note { Text = past.Count == 0 ? _s.Get("ledger.first") + " " + _s.Get("ledger.how") : _s.Get("ledger.how") });

            static string Arrow(double now, double? before) =>
                before is double b && Math.Abs(now - b) > Math.Max(1, Math.Abs(b) * 0.01) ? (now > b ? " ▲" : " ▼") : "";
        }

        private string LedgerLeague(string division, int? position) =>
            division == null ? "–" : position is int p ? _s.Format("ledger.leaguepos", ("league", division), ("pos", N(p))) : division;

        /// <summary>② start balance → income → spending → (anything else) → end balance, as one bar table.</summary>
        private void AddMoneyFlow(ReportSection section)
        {
            if (_d.BalanceStart is not double start || _d.BalanceEnd is not double end || _d.Income is not double inc || _d.Expenditure is not double exp) return;
            if (inc <= 0 && exp <= 0) return;
            double other = end - start - (inc - exp);
            var table = new Table { Headers = new[] { _s.Get("mflow.item"), _s.Get("mflow.amount") }, Numeric = new[] { false, true } };
            void Row(string key, double value, double effect) { table.Rows.Add(new[] { _s.Get(key), Signed(value) }); table.Effects.Add(effect); }
            Row("mflow.start", start, Math.Abs(start) < 1 ? 0 : start);
            Row("mflow.income", inc, inc);
            Row("mflow.spend", -exp, -exp);
            if (Math.Abs(other) > Math.Max(1, (inc + exp) * 0.02)) Row("mflow.other", other, other);
            Row(_d.SeasonComplete ? "mflow.end" : "mflow.now", end, Math.Abs(end) < 1 ? 0 : end);   // Fable C1: no "끝" mid-season
            section.Add(new Subheading { Text = _s.Get("mflow.title"), Key = "mflow.title" });
            section.Add(table);
            var tops = new List<string>();
            var ti = _d.IncomeBreakdown.Where(r => r.Amount is double a && a != 0).OrderByDescending(r => Math.Abs(r.Amount.Value)).FirstOrDefault();
            if (ti.Name != null && inc > 0) tops.Add(_s.Format("mflow.topin", ("name", ti.Name), ("pct", N((int)Math.Round(Math.Abs(ti.Amount.Value) * 100 / inc)))));
            var te = _d.ExpenditureBreakdown.Where(r => r.Amount is double a && a != 0).OrderByDescending(r => Math.Abs(r.Amount.Value)).FirstOrDefault();
            if (te.Name != null && exp > 0) tops.Add(_s.Format("mflow.topout", ("name", te.Name), ("pct", N((int)Math.Round(Math.Abs(te.Amount.Value) * 100 / exp)))));
            if (tops.Count > 0) { var chips = new Keywords { Title = _s.Get("mflow.title") }; chips.Items.AddRange(tops); section.Add(chips); }   // Fable C3: prominent chips
        }
    }
}
