using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // recap-glory-v1 (jacob 12-12 "다 잘쓰니까 더 업글할방법찾아바", picked 1~4): what makes the season worth sharing, on the cover
    // right under the trophy row, so the panel, 결산만 and the HTML report all show it:
    //   ① 우승 순간 — the match each trophy was decided in (cup final, the league game that put us out of reach),
    //   ② 시즌 도장 — up to three rare feats as stamps (the matching #hashtags are then left out of the keywords),
    //   ③ 커리어 속 이 시즌 — this season's rank among all my seasons + club records broken,
    //   ④ 커리어 진열장 — the cover's trophy-room teaser marks this season's trophies NEW and shows them first.
    // Only data the report already has (matches, standings, journal, past seasons); nothing new is read from the game.
    internal sealed partial class ReportBuilder
    {
        /// <summary>Keyword ids that a stamp already says (so the cover keywords don't repeat it).</summary>
        private readonly HashSet<string> _stampedKeywords = new(StringComparer.Ordinal);
        /// <summary>'우승 순간' was shown (the cover headlines then leave out the cup final).</summary>
        private bool _titleMoments;

        private void AddGlory(ReportSection section)
        {
            try { AddSeasonStamps(section); } catch (Exception) { _stampedKeywords.Clear(); }
            try { AddTitleMoments(section); } catch (Exception) { /* optional extra */ }
            try { AddCareerPlace(section); } catch (Exception) { /* optional extra */ }
        }

        private List<string> SeasonTitles()
        {
            var supplemental = SeasonDetails.Rows(_d.Details?.Competitions).Where(c => c.WonTitle).Select(c => c.Name);
            return _d.ConfirmedTitles.Concat(supplemental).Where(n => !string.IsNullOrWhiteSpace(n))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .OrderByDescending(n => string.Equals(n, _d.Division, StringComparison.OrdinalIgnoreCase)).ToList();
        }

        // ── ② stamps ──────────────────────────────────────────────────────

        internal static List<(string Id, string Key, int Count)> StampsFor(int titles, bool leagueTitle, bool complete, int played, int lost,
            int points, bool promoted, bool firstTrophy, int records)
        {
            var list = new List<(string Id, string Key, int Count)>();
            if (titles >= 4) list.Add(("titles", "stamp.titles.many", titles));
            else if (titles == 3) list.Add(("titles", "stamp.titles.treble", 3));
            else if (titles == 2) list.Add(("titles", "stamp.titles.double", 2));
            else if (titles == 1) list.Add(("titles", leagueTitle ? "stamp.titles.league" : "stamp.titles.cup", 1));
            if (played >= 10 && lost == 0) list.Add(("unbeaten", complete ? (leagueTitle ? "stamp.invincible" : "stamp.unbeaten") : "stamp.unbeaten.now", played));
            else if (played >= 15 && lost == 1) list.Add(("onelost", complete ? "stamp.onelost" : "stamp.onelost.now", played));
            if (promoted && complete) list.Add(("promotion", "stamp.promotion", 0));
            if (firstTrophy) list.Add(("first", "stamp.first", 0));
            if (points >= 100) list.Add(("hundred", "stamp.hundred", points));
            if (records >= 3) list.Add(("records", "stamp.records", records));
            // The title stamp leads; a first trophy means more than the 4th stamp.
            return list.Take(3).ToList();
        }

        private void AddSeasonStamps(ReportSection section)
        {
            var titles = SeasonTitles();
            bool leagueTitle = _d.Division != null && titles.Contains(_d.Division, StringComparer.OrdinalIgnoreCase);
            var journal = _d.CareerJournal ?? new List<JournalEntry>();
            // A first trophy only when nothing before this season holds one (journal and linked past seasons alike).
            bool first = titles.Count > 0 && journal.Count > 0 && journal.All(j => (j.Titles?.Count ?? 0) == 0)
                && _d.PastSeasons.All(p => (p.Titles?.Count ?? 0) == 0);
            var total = _d.Total;
            int played = total?.Played ?? 0, lost = total?.Lost ?? 0, points = _d.PointsFromTable ?? total?.Points ?? 0;
            bool promoted = SeasonHistory.OwnZone(_d) == "up";
            int records = 0;
            try { records = ClubRecords().Count; } catch (Exception) { /* records are an extra */ }
            var stamps = StampsFor(titles.Count, leagueTitle, _d.SeasonComplete, played, lost, points, promoted, first, records);
            if (stamps.Count == 0) return;
            var block = new Keywords { Title = _s.Get("stamp.title"), Style = "stamp" };
            foreach (var st in stamps)
            {
                block.Items.Add(_s.Format(st.Key, ("count", N(st.Count)), ("cup", titles.FirstOrDefault() ?? "")));
                switch (st.Id)
                {
                    case "titles": foreach (var k in new[] { "treble", "double", "champion", "cupwinner" }) _stampedKeywords.Add(k); break;
                    case "unbeaten": _stampedKeywords.Add("invincible"); _stampedKeywords.Add("unbeaten"); break;
                    case "promotion": _stampedKeywords.Add("promotion"); break;
                }
            }
            section.Add(block);
        }

        // ── ① title moments ──────────────────────────────────────────────

        /// <summary>
        /// The league game after which our points passed every other team's FINAL points (season over only; there are no
        /// rival timelines, so this is "passed the runner-up's final total", not the day the title was sure). Only when the
        /// games add up exactly to our table line (every league game seen, no deduction, no split or play-off round);
        /// otherwise null. Returns the game and the league games left after it.
        /// </summary>
        internal static (MatchResult Game, int Left)? LeagueDecider(IReadOnlyList<MatchResult> league,
            IReadOnlyList<(string Team, int? Position, LeagueRecord Record, int? Points)> table, string club, bool complete)
        {
            if (!complete) return null;
            var games = league.Where(m => m.Date != null).OrderBy(m => m.Date).ToList();
            var others = table.Where(r => !string.Equals(r.Team, club, StringComparison.Ordinal) && r.Points != null).ToList();
            var me = table.FirstOrDefault(r => string.Equals(r.Team, club, StringComparison.Ordinal));
            if (games.Count < 5 || others.Count < 2 || me.Points == null || me.Record == null || me.Record.Played != games.Count) return null;
            static int P(MatchResult g) => g.Outcome == 'W' ? 3 : g.Outcome == 'D' ? 1 : 0;
            if (games.Sum(P) != me.Points.Value) return null;
            int best = others.Max(r => r.Points.Value), pts = 0;
            for (int i = 0; i < games.Count; i++)
            {
                pts += P(games[i]);
                if (pts > best) return (games[i], games.Count - 1 - i);
            }
            return null;
        }

        private void AddTitleMoments(ReportSection section)
        {
            var titles = SeasonTitles();
            if (titles.Count == 0) return;
            var facts = new Facts();
            string Line(MatchResult m)
            {
                string score = $"{m.GoalsFor}-{m.GoalsAgainst}" + (m.PenaltyWin ? " " + _s.Get("glory.pens") : "");
                return _s.Format("glory.match", ("date", _s.Date(m.Date)), ("side", _s.Get(m.Home ? "front.home" : "front.away")),
                    ("opponent", m.Opponent ?? "?"), ("score", score));
            }
            foreach (var name in titles.Take(6))
            {
                string value = null;
                if (string.Equals(name, _d.Division, StringComparison.OrdinalIgnoreCase))
                {
                    var decider = LeagueDecider(LeagueMatches(), _d.Standings, _d.Club, _d.SeasonComplete);
                    if (decider is { } d)
                        value = _s.Format(d.Left > 0 ? "glory.league.left" : "glory.league.last", ("left", N(d.Left))) + " · " + Line(d.Game);
                }
                else
                {
                    var cup = _d.Cups.FirstOrDefault(c => string.Equals(c.Competition, name, StringComparison.OrdinalIgnoreCase));
                    var final = cup?.LastMatch;
                    if (final != null && (final.Outcome == 'W' || final.PenaltyWin || (final.SecondLeg && final.AggregateFor > final.AggregateAgainst)))
                        value = (string.IsNullOrWhiteSpace(final.Stage) ? "" : final.Stage + " · ") + Line(final);   // no stage text → never claim "final"
                }
                facts.Items.Add((name, value ?? _s.Get("glory.won")));
            }
            if (facts.Items.All(i => i.Value == _s.Get("glory.won"))) return;   // nothing more than the trophy row already says
            section.Add(new Subheading { Text = _s.Get("glory.title"), Key = "glory.title" });
            section.Add(facts);
            _titleMoments = true;
        }

        // ── ③ + ④ this season inside the career ─────────────────────────

        internal static int? SeasonRank(double nowPpg, IEnumerable<double> pastPpg) =>
            pastPpg == null ? null : 1 + pastPpg.Count(p => p > nowPpg + 1e-9);

        // dpl: both the read-only Ctrl+F6 panel and the saved review render these cover facts.
        // Only use this club's existing snapshots. No live-dashboard state is needed in recap-only mode.
        private void AddPointsComparison(Facts facts)
        {
            if (_d.Total is not { Played: >= 3 } now || _d.PastSeasons.FirstOrDefault() is not { } last
                || FinanceHistory.PreviousSeason(_d.Season) is not string previous || last.Season != previous) return;
            int n = now.Played, diff;
            // Compare final table points when both campaigns have the same length. At an earlier
            // round both sides must use W/D/L points (old histories have no round-by-round deductions).
            if (_d.SeasonComplete && last.Played == n)
                diff = (_d.PointsFromTable ?? now.Points) - last.Points;
            else if (last.PointsByMatch is { } series && series.Count >= n && (last.Played == 0 || series.Count == last.Played))
                diff = now.Points - series[n - 1];
            else return;

            string signed = (diff > 0 ? "+" : "") + N(diff);
            string label = _s.Code switch { "ko" => $"리그 {N(n)}경기", "tr" => $"{N(n)} lig maçı", _ => $"{N(n)} league games" };
            string delta = _s.Code switch { "ko" => $"작년보다 승점 {signed}", "tr" => $"Geçen sezona göre {signed} puan", _ => $"Points vs last season {signed}" };
            if (!string.IsNullOrEmpty(last.Division) && !string.IsNullOrEmpty(_d.Division) && last.Division != _d.Division)
                delta += " · " + last.Division + " → " + _d.Division;
            facts.Items.Add((label, delta));
        }

        private void AddMvpRecord(Facts facts)
        {
            // A loan away or a mid-season move can include games for a different club.
            if (_d.PlayerOfTheSeason is not { LoanedOut: false, JoinedMidSeason: false, Appearances: > 0 } mvp) return;
            var careers = ClubCareers();
            var player = careers.FirstOrDefault(p => mvp.PersonId != null
                ? p.PersonId == mvp.PersonId : p.PersonId == null && p.Name == mvp.Name);
            if (player == null || (mvp.PersonId == null && _d.Squad.Count(p => p.Name == mvp.Name) != 1)) return;

            // Best position in the same three lists as the club board. Equal totals share a rank.
            var fields = new (string Key, string Ko, string Unit, Func<ClubCareer, int> Value)[]
            {
                ("goals", "득점", "골", p => p.Goals), ("assists", "도움", "도움", p => p.Assists), ("apps", "출전", "경기", p => p.Appearances)
            };
            var best = fields.Where(f => f.Value(player) > 0)
                .Select(f => (Field: f, Rank: 1 + careers.Count(p => f.Value(p) > f.Value(player))))
                .OrderBy(x => x.Rank).ToList();
            if (best.Count == 0) return;
            var stat = best[0].Field;
            int value = stat.Value(player);
            bool tie = careers.Any(p => p != player && stat.Value(p) == value);
            int seasons = _d.PastPlayers.Count + 1;
            string text = _s.Code == "ko"
                ? $"{mvp.Name} · 구단 {stat.Ko} {(tie ? "공동 " : "")}{N(best[0].Rank)}위 · {N(value)}{stat.Unit} ({N(seasons)}시즌 기준)"
                : $"{mvp.Name} · {_s.Get("legend." + stat.Key)} #{N(best[0].Rank)} · {_s.Format("mile." + stat.Key, ("count", N(value)))}";
            facts.Items.Add((_s.Code == "ko" ? "시즌 MVP" : _s.Get("players.pots"), text));
        }

        private void AddCareerPlace(ReportSection section)
        {
            var facts = new Facts();
            // ④ the career shelf is the cover's trophy-room teaser (AddCoverTeasers): its NEW marks are added there.
            // ③ the season among all my seasons (points per league game, so a 46- and a 38-game league compare).
            var past = _d.PastSeasons.Where(p => p.Played >= 10).ToList();
            var total = _d.Total;
            if (past.Count > 0 && total != null && total.Played >= 10)
            {
                double ppg = (_d.PointsFromTable ?? total.Points) / (double)total.Played;
                int rank = SeasonRank(ppg, past.Select(p => p.Points / (double)p.Played)) ?? 1;
                facts.Items.Add((_s.Get(_d.SeasonComplete ? "glory.rank" : "glory.rank.now"), _s.Format(rank == 1 ? "glory.rank.best" : "glory.rank.value",
                    ("seasons", N(past.Count + 1)), ("rank", N(rank)), ("ppg", Decimal2(ppg)))));
                var records = ClubRecords();
                if (records.Count > 0)
                    facts.Items.Add((_s.Get("glory.records"), _s.Format("glory.records.value", ("count", N(records.Count)),
                        ("list", string.Join(", ", records.Take(3).Select(r => _s.Get(r.Key) + " " + r.Now))))));
            }
            Safe(() => AddPointsComparison(facts));
            Safe(() => AddMvpRecord(facts));
            if (facts.Items.Count == 0) return;
            section.Add(new Subheading { Text = _s.Get("glory.career"), Key = "glory.career" });
            section.Add(facts);
        }

        // ── trophy-engrave-v1 (jacob 12-12 "우승하면 각인하자나", picked A 명판 + C 연도 쌓기) ──────────────
        // Under the trophy room: each trophy's engraved plate — every season it was won (repeat wins stack up as years) and,
        // for this season's wins, the full engraving (season · club · the record). No manager name here: that line is
        // opt-in and lives in 야고비's own setting. Only data the report already has.

        internal static List<string> EngravedYears(IEnumerable<string> seasons, int max = 6)
        {
            var list = seasons.Where(x => !string.IsNullOrWhiteSpace(x)).Distinct(StringComparer.Ordinal).OrderBy(x => x, StringComparer.Ordinal).ToList();
            if (list.Count <= max) return list;
            var tail = list.Skip(list.Count - (max - 1)).ToList();
            tail.Insert(0, "+" + (list.Count - (max - 1)));
            return tail;
        }

        private void AddEngravings(ReportSection section)
        {
            var view = section.Blocks.OfType<TrophyRoom>().LastOrDefault()?.Rooms.FirstOrDefault();
            if (view == null || view.Total == 0) return;
            var facts = new Facts();
            var shelves = view.Shelves.OrderByDescending(s => s.Wins.Any(w => w.Season == _d.Season)).ThenByDescending(s => s.Wins.Count).Take(8);
            foreach (var shelf in shelves)
            {
                var years = EngravedYears(shelf.Wins.Select(w => w.Season));
                string value = (shelf.Wins.Count >= 2 ? _s.Format("engrave.count", ("count", N(shelf.Wins.Count))) + " · " : "") + string.Join(" · ", years);
                var now = shelf.Wins.FirstOrDefault(w => w.Season == _d.Season && _d.Season != null);
                if (now != null)
                {
                    var parts = new List<string> { now.Season, now.Club ?? _d.Club ?? "" };
                    string rec = null;
                    if (string.Equals(shelf.Competition, _d.Division, StringComparison.OrdinalIgnoreCase) && _d.Total is { Played: >= 10 } t)
                        rec = _s.Format("engrave.league", ("points", N(_d.PointsFromTable ?? t.Points)), ("won", N(t.Won)), ("drawn", N(t.Drawn)), ("lost", N(t.Lost)));
                    else
                    {
                        var m = _d.Cups.FirstOrDefault(c => string.Equals(c.Competition, shelf.Competition, StringComparison.OrdinalIgnoreCase))?.LastMatch;
                        if (m != null && IsFinalStage(m.Stage) && (m.Outcome == 'W' || m.PenaltyWin || (m.SecondLeg && m.AggregateFor > m.AggregateAgainst)) && !string.IsNullOrWhiteSpace(m.Opponent))   // only a game known to be the final
                            rec = _s.Format("engrave.cup", ("opponent", m.Opponent), ("score", $"{m.GoalsFor}-{m.GoalsAgainst}" + (m.PenaltyWin ? " " + _s.Get("glory.pens") : "")));
                    }
                    if (rec != null) parts.Add(rec);
                    value = string.Join(" · ", parts.Where(x => !string.IsNullOrWhiteSpace(x))) + (shelf.Wins.Count >= 2 ? " — " + value : "");
                }
                facts.Items.Add((shelf.Competition, value));
            }
            if (facts.Items.Count == 0) return;
            section.Add(new Subheading { Text = _s.Get("engrave.title"), Key = "engrave.title" });
            section.Add(facts);
        }

        private string Decimal2(double value) =>
            value.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture).Replace(".", _s.Get("format.decimal"));
    }
}
