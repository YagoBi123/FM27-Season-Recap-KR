using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // v2.7: the derby card, the transfer "stock board", the monthly report card, the career road
    // and the youth yearbook. All from results, the table, transfers and the history files.
    internal sealed partial class ReportBuilder
    {
        private static void Safe(Action action)
        {
            try { action(); }
            catch (Exception) { /* an extra page part: never lose the report over it */ }
        }

        // ── Derby ──────────────────────────────────────────────────────────

        /// <summary>The club's derby opponent: the team met most often over the recorded seasons and
        /// again this season (at least two meetings in all), with the all-time record; null when none.</summary>
        private (string Team, int[] Record)? DerbyPick()
        {
            var games = _d.Matches.Where(m => !m.Friendly && !string.IsNullOrEmpty(m.Opponent)).ToList();
            if (games.Count < 3) return null;
            var records = new Dictionary<string, int[]>(StringComparer.OrdinalIgnoreCase);
            void Merge(Dictionary<string, int[]> source)
            {
                if (source == null) return;
                foreach (var (team, row) in source)
                {
                    if (string.IsNullOrWhiteSpace(team) || row == null || row.Length < 6) continue;
                    if (!records.TryGetValue(team, out var sum)) records[team] = sum = new int[6];
                    for (int i = 0; i < 6; i++) sum[i] += row[i];
                }
            }
            Merge(SeasonHistory.OpponentRecords(_d.Matches));
            foreach (var past in _d.PastSeasons.Where(p => p.Opponents != null)) Merge(past.Opponents);
            var metNow = games.GroupBy(m => m.Opponent, StringComparer.OrdinalIgnoreCase).ToDictionary(g => g.Key, g => g.Count(), StringComparer.OrdinalIgnoreCase);
            var pick = records.Where(r => metNow.ContainsKey(r.Key))
                .OrderByDescending(r => r.Value[0]).ThenByDescending(r => metNow[r.Key]).ThenBy(r => r.Value[1] - r.Value[3]).FirstOrDefault();
            if (pick.Key == null || pick.Value[0] < 2) return null;
            return (pick.Key, pick.Value);
        }

        private void AddDerby(ReportSection section)
        {
            var games = _d.Matches.Where(m => !m.Friendly && !string.IsNullOrEmpty(m.Opponent)).ToList();
            if (DerbyPick() is not { } pick) return;
            var all = pick.Record;
            double rate = all[0] == 0 ? 0 : (all[1] - all[3]) / (double)all[0];
            int verdict = rate >= 0.4 ? 0 : rate >= 0.1 ? 1 : rate > -0.1 ? 2 : rate > -0.4 ? 3 : 4;
            var card = new DerbyCard
            {
                Title = _s.Get("derby.title"),
                Team = pick.Team,
                Subtitle = _s.Format("derby.subtitle", ("played", N(all[0]))),
                AllTimeTitle = _s.Get("derby.alltime"),
                Verdict = _s.Get("derby.verdict." + verdict),
                Played = all[0], Won = all[1], Drawn = all[2], Lost = all[3], For = all[4], Against = all[5],
            };
            foreach (var m in games.Where(m => string.Equals(m.Opponent, pick.Team, StringComparison.OrdinalIgnoreCase)).OrderBy(m => m.Date ?? DateTime.MaxValue))
                card.Matches.Add(new DerbyMatch(m.Date is DateTime day ? _s.Date(day) : "", _s.Get(m.Home ? "fortress.home" : "fortress.away"),
                    m.GoalsFor + "-" + m.GoalsAgainst, m.Outcome, m.League ? "" : m.Competition ?? ""));
            section.Add(new Subheading { Text = card.Title, Key = "derby.title" });
            section.Add(card);
        }

        // ── Transfer stock board ───────────────────────────────────────────

        private void AddStockBoard(ReportSection section)
        {
            if (_d.Unavailable.Contains("transfers")) return;
            var board = new StockBoard { Title = _s.Get("stock.title"), Note = _s.Get("stock.note"), BuyLabel = _s.Get("stock.buy"), NowLabel = _s.Get("stock.now") };
            foreach (var v in TransferVerdicts().Where(v => !v.Deal.Loan && v.Deal.Fee > 0))
            {
                double multiple = v.Grade switch { 4 => 1.6, 3 => 1.25, 2 => 1.0, 1 => 0.6, _ => 1.0 };
                if (v.Grade > 0 && v.Player.AverageRating > 0) multiple += (v.Player.AverageRating - 6.9) * 0.4;
                multiple = Math.Max(0.2, Math.Min(3.0, multiple));
                board.Rows.Add(new StockRow(v.Player.Name, Cash(v.Deal.Fee), Cash(v.Deal.Fee * multiple), (multiple - 1) * 100,
                    _s.Get("verdict.grade." + v.Grade), _d.Artwork?.Face(v.Player.PersonId)));
            }
            if (board.Rows.Count == 0) return;
            board.Rows.Sort((a, b) => b.Change.CompareTo(a.Change));
            section.Add(new Subheading { Text = board.Title, Key = "stock.title" });
            section.Add(board);
        }

        // ── Monthly report card ────────────────────────────────────────────

        private static string MonthGrade(double ppg) =>
            ppg >= 2.5 ? "A+" : ppg >= 2.2 ? "A" : ppg >= 1.9 ? "B+" : ppg >= 1.6 ? "B" : ppg >= 1.3 ? "C" : ppg >= 1.0 ? "D" : "F";

        private void AddMonthReport(ReportSection section)
        {
            var games = _d.Matches.Where(m => !m.Friendly && m.Date.HasValue).OrderBy(m => m.Date.Value).ToList();
            if (games.Count < 5) return;
            var report = new MonthReport { Title = _s.Get("month.title"), Note = _s.Get("month.note"), BestLabel = _s.Get("month.best"), ScoreLabel = _s.Get("month.score") };
            foreach (var g in games.GroupBy(m => (m.Date.Value.Year, m.Date.Value.Month)))
            {
                var list = g.ToList();
                int won = list.Count(m => m.Outcome == 'W'), drawn = list.Count(m => m.Outcome == 'D'), lost = list.Count(m => m.Outcome == 'L');
                double ppg = (won * 3 + drawn) / (double)list.Count;
                var best = list.OrderByDescending(m => m.GoalsFor - m.GoalsAgainst).ThenByDescending(m => m.GoalsFor).First();
                report.Months.Add(new MonthRow(_s.Format("month.label", ("month", N(g.Key.Month))), list.Count, won, drawn, lost,
                    list.Sum(m => m.GoalsFor), list.Sum(m => m.GoalsAgainst), MonthGrade(ppg), (best.Opponent ?? "?") + " " + best.GoalsFor + "-" + best.GoalsAgainst));
            }
            if (report.Months.Count < 2) return;
            section.Add(new Subheading { Text = report.Title, Key = "month.title" });
            section.Add(report);
        }

        // ── Career road ────────────────────────────────────────────────────

        private void AddCareerRoad(ReportSection section)
        {
            if (_d.CareerJournal.Count == 0) return;
            var road = new CareerRoad { Title = _s.Get("road.title"), Note = _s.Get("road.note") };
            string Place(int? position, int? teams) => position is int at && at > 0 ? _s.Ordinal(at) + (teams is int t && t > 0 ? " / " + N(t) : "") : "-";
            foreach (var j in _d.CareerJournal.Skip(Math.Max(0, _d.CareerJournal.Count - 11)))
                road.Stops.Add(new RoadStop(j.Season ?? "?", j.Club ?? "?", Place(j.Position, j.Teams), j.Champion ? "champion" : j.Zone,
                    j.Titles?.ToList() ?? new List<string>(), false));
            road.Stops.Add(new RoadStop(_d.Season ?? "?", _d.Club ?? "?", Place(_d.LeaguePosition, _d.LeagueSize), SeasonHistory.OwnZone(_d),
                _d.ConfirmedTitles.ToList(), true));
            section.Add(new Subheading { Text = road.Title, Key = "road.title" });
            section.Add(road);
        }

        // ── Youth yearbook ─────────────────────────────────────────────────

        private void AddYouthAlbum(ReportSection section)
        {
            var album = new YouthAlbum { Title = _s.Get("album.title"), Subtitle = _s.Get("album.subtitle") };
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (var p in _d.Squad.Where(p => !p.LoanedOut && p.Age > 0 && p.Age <= 21 && p.Appearances >= 10).OrderByDescending(p => p.Appearances).Take(10))
            {
                seen.Add(p.Name);
                album.Entries.Add(new AlbumEntry(p.Name, _s.Format("album.line", ("age", N(p.Age)), ("apps", N(p.Appearances)), ("goals", N(p.Goals)), ("rating", Rating(p))),
                    _d.Season ?? "", _d.Artwork?.Face(p.PersonId), true));
            }
            foreach (var (season, players) in _d.PastPlayers.Take(5))
            {
                if (players == null) continue;
                foreach (var p in players.Where(p => p.Age > 0 && p.Age <= 21 && p.Appearances >= 10).OrderByDescending(p => p.Appearances))
                {
                    if (album.Entries.Count >= 16 || !seen.Add(p.Name)) continue;
                    album.Entries.Add(new AlbumEntry(p.Name, _s.Format("album.line", ("age", N(p.Age)), ("apps", N(p.Appearances)), ("goals", N(p.Goals)),
                        ("rating", p.AverageRating > 0 ? _s.Decimal(p.AverageRating) : "-")), season ?? "", _d.Artwork?.Face(p.PersonId), false));
                }
            }
            if (album.Entries.Count == 0) return;
            section.Add(new Subheading { Text = album.Title, Key = "album.title" });
            section.Add(album);
        }
    }
}
