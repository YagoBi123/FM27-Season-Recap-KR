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

        /// <summary>③ home-ground-v1: the home ground — name, seats, how full it was on average, the biggest crowd, games at
        /// 95 %+ and season-ticket holders. Hidden when the game gives neither a name nor a capacity.</summary>
        private void AddHomeGround(ReportSection section)
        {
            if (_d.StadiumName == null && _d.StadiumCapacity == null) return;
            var home = _d.Matches.Where(m => m.Home && !m.Friendly && m.Attendance is int n && n > 0).ToList();
            // panel-width-v1 (PC 221: the label/value list filled only ~55 % of its column): a three-column table, the figure
            // and a short note side by side (opened year, how full, which game), so the box is used without long empty rows.
            var table = new Table { Headers = new[] { _s.Get("ground.item"), _s.Get("ground.value"), _s.Get("ground.note") }, GrowColumn = 2 };
            void Row(string key, string value, string note) => table.Rows.Add(new[] { _s.Get(key), value, note ?? "" });
            string year = _d.StadiumYear != null && System.Text.RegularExpressions.Regex.IsMatch(_d.StadiumYear.Trim(), "^(1[89]|20)\\d\\d$") ? _d.StadiumYear.Trim() : null;
            bool ticketsShown = false;
            if (_d.StadiumName != null) Row("ground.name", _d.StadiumName, year != null ? _s.Format("ground.since", ("year", year)) : null);
            if (_d.StadiumCapacity is int cap)
            {
                ticketsShown = _d.SeasonTicketHolders is int;
                Row("ground.capacity", _s.Format("ground.seats", ("count", Big(cap))), _d.SeasonTicketHolders is int st0 ? _s.Format("ground.ticketsof", ("count", Big(st0))) : null);
            }
            if (SeasonCrowd(_d) is int avg)
                Row("ledger.crowd", _s.Format("lab.people", ("count", Big(avg))), _d.StadiumCapacity is int c2
                    ? (avg >= c2 ? _s.Get("ground.packed") : _s.Format("ground.fill", ("pct", N((int)Math.Round(Math.Min(99.0, avg * 100.0 / c2))))))
                    : null);
            if (home.Count > 0)
            {
                var top = home.OrderByDescending(m => m.Attendance).First();
                Row("ground.record", _s.Format("lab.people", ("count", Big(top.Attendance.Value))), _s.Format("ground.game", ("date", _s.Date(top.Date)), ("opponent", top.Opponent ?? "?")));
                if (_d.StadiumCapacity is int c3 && home.Count >= 3)
                    Row("ground.full", _s.Format("ground.count", ("count", N(home.Count(m => m.Attendance.Value >= c3 * 0.95)))), _s.Format("ground.fullcount", ("games", N(home.Count))));
            }
            if (!ticketsShown && _d.SeasonTicketHolders is int st) Row("ground.tickets", _s.Format("lab.people", ("count", Big(st))), null);
            if (table.Rows.Count < 2) return;
            section.Add(new Subheading { Text = _s.Get("ground.title"), Key = "ground.title" });
            section.Add(table);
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
            // panel-width-v1 (PC 221: two narrow columns used half the box): a 내용 column carries what the chips under the
            // table used to say (biggest income / cost) and the change since the start; the amount stays last (HTML bar).
            string topIn = null, topOut = null;
            var ti = _d.IncomeBreakdown.Where(r => r.Amount is double a && a != 0).OrderByDescending(r => Math.Abs(r.Amount.Value)).FirstOrDefault();
            if (ti.Name != null && inc > 0) topIn = _s.Format("mflow.topin", ("name", ti.Name), ("pct", N((int)Math.Round(Math.Abs(ti.Amount.Value) * 100 / inc))));
            var te = _d.ExpenditureBreakdown.Where(r => r.Amount is double a && a != 0).OrderByDescending(r => Math.Abs(r.Amount.Value)).FirstOrDefault();
            if (te.Name != null && exp > 0) topOut = _s.Format("mflow.topout", ("name", te.Name), ("pct", N((int)Math.Round(Math.Abs(te.Amount.Value) * 100 / exp))));
            var table = new Table { Headers = new[] { _s.Get("mflow.item"), _s.Get("mflow.note"), _s.Get("mflow.amount") }, Numeric = new[] { false, false, true }, GrowColumn = 1 };
            void Row(string key, string note, double value, double effect) { table.Rows.Add(new[] { _s.Get(key), note ?? "", Signed(value) }); table.Effects.Add(effect); }
            Row("mflow.start", _s.Get("mflow.startwhy"), start, Math.Abs(start) < 1 ? 0 : start);
            Row("mflow.income", topIn, inc, inc);
            Row("mflow.spend", topOut, -exp, -exp);
            if (Math.Abs(other) > Math.Max(1, (inc + exp) * 0.02)) Row("mflow.other", _s.Get("mflow.otherwhy"), other, other);
            double change = end - start;
            string changeNote = Math.Abs(change) < 1 ? null : _s.Format("mflow.change", ("sign", change > 0 ? "▲" : "▼"), ("amount", Cash(Math.Abs(change))));
            Row(_d.SeasonComplete ? "mflow.end" : "mflow.now", changeNote, end, Math.Abs(end) < 1 ? 0 : end);   // Fable C1: no "끝" mid-season
            section.Add(new Subheading { Text = _s.Get("mflow.title"), Key = "mflow.title" });
            section.Add(table);
        }
    }
}
