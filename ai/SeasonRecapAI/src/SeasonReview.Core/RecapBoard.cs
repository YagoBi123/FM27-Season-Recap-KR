using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    internal sealed record BoardTile(string Label, string Value, string Hint, string Tone, int Page, string Form = null);
    internal sealed record BoardBox(string Id, string Title, int Page, string[] Headers, List<BoardLine> Rows, string Hint = null);
    internal sealed record BoardLine(string[] Cells, string Tone = null);

    /// <summary>One read of the completed report. Page numbers are logical destinations, not visible indices.</summary>
    internal sealed class RecapBoard
    {
        internal readonly List<BoardTile> Tiles = new();
        internal readonly List<BoardBox> Boxes = new();
        internal readonly List<(int Round, int Position)> Trend = new();
        internal string[] Focus = Array.Empty<string>();
        internal int BandStart, BandEnd;

        private static readonly CultureInfo Inv = CultureInfo.InvariantCulture;
        private static bool Known(string value) => !string.IsNullOrWhiteSpace(value) && value != "-" && value != "?";
        private static string N(int n) => n.ToString(Inv);
        private static string Delta(int n) => n.ToString("+0;-0;0", Inv);
        private static bool League(MatchResult m) => m.League && !m.PlayOff && !m.Friendly;
        private static string Join(params string[] parts) => string.Join(" · ", parts.Where(Known));
        private static bool Same(string x, string y) => Known(x) && string.Equals(x, y, StringComparison.OrdinalIgnoreCase);
        private static BoardLine Row(string tone, params string[] cells) => new(cells, tone);

        internal static RecapBoard Build(ReportDocument doc, Strings s, Func<double, string> money = null)
        {
            var board = new RecapBoard();
            if (doc?.Data is not SeasonData d || s == null) return board;
            string T(string key) => s.Get("rcfm.b." + key);
            void Box(string id, int page, List<BoardLine> rows, string[] headers = null, string hint = null, string title = null)
            {
                if (rows.Count > 0 || id == "trend" && board.Trend.Count >= 2)
                    board.Boxes.Add(new BoardBox(id, title ?? T(id), page, headers ?? Array.Empty<string>(), rows, hint));
            }
            string Day(MatchResult m) => m.Date?.ToString(s.Has("rcfm.b.date") ? T("date") : "MM.dd", Inv) ?? "";
            string Side(MatchResult m) => s.Get(m.Home ? "now.home" : "now.away");
            var games = d.Matches.Where(m => m != null && !m.Friendly).OrderBy(m => m.Date).ToList();
            var league = games.Where(League).ToList();
            var recent = games.Where(m => m.Date.HasValue).TakeLast(5).ToList();
            var upcoming = d.Upcoming.Where(m => !d.SeasonComplete && m != null && !m.Friendly)
                .OrderBy(m => m.Date ?? DateTime.MaxValue).ToList();
            var table = d.Standings.Where(x => Known(x.Team) && x.Position > 0).OrderBy(x => x.Position).ToList();
            var mine = table.FirstOrDefault(x => Same(x.Team, d.Club) || Same(x.Team, d.ClubLongName));
            int place = mine.Position ?? d.LeaguePosition ?? 0;
            int size = d.LeagueSize ?? table.Count;
            var total = d.Total ?? mine.Record;
            if (total == null && league.Count > 0 && !d.Unavailable.Contains("matches"))
                total = new LeagueRecord
                {
                    Played = league.Count, Won = league.Count(m => m.Outcome == 'W'),
                    Drawn = league.Count(m => m.Outcome == 'D'), Lost = league.Count(m => m.Outcome == 'L'),
                    GoalsFor = league.Sum(m => m.GoalsFor), GoalsAgainst = league.Sum(m => m.GoalsAgainst)
                };
            int? points = d.PointsFromTable ?? mine.Points ?? total?.Points;
            var focus = new List<string>();

            // Reuse the chart's round mapping, including manual history. Never use the first
            // available point for a move "since the start" unless it actually was round 1.
            var blocks = doc.Sections.SelectMany(section => section.Blocks).ToList();
            var chart = blocks.OfType<SeasonChart>().FirstOrDefault(c => c.HasPositions);
            if (chart != null)
                board.Trend.AddRange(chart.Rounds.Where(r => r.Round > 0 && r.Position > 0)
                    .Select(r => (r.Round, r.Position.Value)).OrderBy(p => p.Round));
            else if (league.Count > 0 && (d.PositionHistory?.Count > 0 || d.Details?.LeaguePositionHistory?.Count > 0))
                board.Trend.AddRange(ReportBuilder.BoardPositions(d, s, league)
                    .Select((p, i) => (Round: i + 1, Position: p ?? 0)).Where(p => p.Position > 0));
            if (place > 0 && total?.Played > 0 && (board.Trend.Count == 0 || board.Trend[^1].Round < total.Played))
                board.Trend.Add((total.Played, place));

            // Prefer published fates. Do not colour a relegation play-off as a promotion place.
            var zone = new Dictionary<int, string>();
            foreach (var row in table)
                if (d.TeamZones.TryGetValue(row.Team, out string tableFate)) zone[row.Position.Value] = tableFate;
            bool guessed = false;
            var officialPlaces = zone.Where(e => e.Key <= size / 2 && (e.Value == "up" ||
                e.Value == "playoff" && (LeagueRules.IsLowerLeague(d.Division) || zone.ContainsValue("up"))))
                .Select(e => e.Key).ToArray();
            if (officialPlaces.Length > 0)
            {
                board.BandStart = zone.TryGetValue(1, out var firstFate) && firstFate == "champion" ? 1 : officialPlaces.Min();
                board.BandEnd = officialPlaces.Max();
            }
            else if (LeagueRules.IsLowerLeague(d.Division) && size is > 1 and <= 100)
            {
                for (int p = 1; p <= size / 2; p++)
                {
                    bool official = zone.TryGetValue(p, out string z);
                    if (!official) z = LeagueRules.Zone(d.Division, size, p);
                    if (z is not ("champion" or "up" or "playoff")) break;
                    guessed |= !official;
                    if (board.BandStart == 0) board.BandStart = p;
                    board.BandEnd = p;
                }
                if (board.BandEnd < 2) board.BandStart = board.BandEnd = 0;
            }

            string Gap(int rank)
            {
                var other = table.FirstOrDefault(x => x.Position == rank);
                if (points == null || (other.Points ?? other.Record?.Points) is not int then) return null;
                int diff = points.Value - then;
                return s.Format("rcfm.b." + (diff > 0 ? "ahead" : diff < 0 ? "behind" : "level"),
                    ("place", s.Ordinal(rank)), ("n", Math.Abs(diff)));
            }
            if (place > 0)
            {
                int first = board.Trend.FirstOrDefault().Round == 1 ? board.Trend[0].Position : 0;
                int change = first > 0 ? first - place : 0;
                board.Tiles.Add(new BoardTile(T(d.SeasonComplete ? "final" : "position"), s.Ordinal(place),
                    change == 0 ? "" : (change > 0 ? "▲ " : "▼ ") + N(Math.Abs(change)), "us", 1));
                string gap = board.BandEnd > 0 && !guessed ? Gap(place <= board.BandEnd ? board.BandEnd + 1 : board.BandEnd) : null;
                string race = zone.TryGetValue(place, out string z) && place <= board.BandEnd ?
                    z == "playoff" ? T("po") : z == "up" ? T("up") : null : null;
                focus.Add(Join(d.Division, s.Ordinal(place), race, gap ?? Gap(place == 1 ? 2 : place - 1)));
                if (PanelStandings.From(d, s, table) is { } near)
                {
                    var standings = new List<BoardLine>();
                    for (int i = Math.Max(0, near.Club - PanelStandings.Radius);
                         i < table.Count && i <= near.Club + PanelStandings.Radius; ++i)
                    {
                        var row = table[i];
                        var rec = row.Record;
                        bool us = i == near.Club;
                        int? pts = (us ? points : null) ?? row.Points ?? rec?.Points;
                        standings.Add(Row(us ? "us" : null, N(row.Position.Value), row.Team, rec == null ? "–" : N(rec.Played),
                            rec == null ? "–" : Delta(rec.GoalsFor - rec.GoalsAgainst),
                            pts?.ToString(Inv) ?? "–", near.Gaps[i]));
                    }
                    Box("league", 1, standings, new[] { T("rank"), s.Get("now.h.team"), s.Get("now.h.played"),
                        s.Get("details.goaldifference"), s.Get("now.h.points"), near.Header },
                        s.Code == "ko" ? "우리 팀 기준" : "vs our club", s.Get("tile.position"));
                }
            }
            if (points.HasValue && (total?.Played > 0 || d.PointsFromTable.HasValue || mine.Points.HasValue))
                board.Tiles.Add(new BoardTile(s.Get("tile.points"), N(points.Value),
                    total == null ? "" : s.Count(total.Played, "match"), null, 1));
            if (total?.Played > 0)
            {
                if (total.Won + total.Drawn + total.Lost == total.Played)
                    board.Tiles.Add(new BoardTile(s.Get("tile.record"), Join(N(total.Won), N(total.Drawn), N(total.Lost)), "", null, 1));
                int gd = total.GoalsFor - total.GoalsAgainst;
                board.Tiles.Add(new BoardTile(s.Get("tile.goals"), N(total.GoalsFor) + " – " + N(total.GoalsAgainst),
                    Delta(gd), gd > 0 ? "good" : gd < 0 ? "bad" : null, 1));
            }
            if (recent.Count > 0)
                board.Tiles.Add(new BoardTile(T("form"), "", "", null, 1, new string(recent.Select(m => m.Outcome).ToArray())));

            var squad = d.Players.Where(p => p != null && Known(p.Name) && !p.LoanedOut && !Known(p.YouthTeam)).ToList();
            var used = squad.Where(p => p.Appearances > 0).ToList();
            string Name(PlayerSeason p) => p.Name + (p.JoinedMidSeason ? "*" : "");
            var leaders = new List<BoardLine>();
            var scorer = used.Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).ThenBy(p => p.Appearances).ThenBy(p => p.Name, StringComparer.Ordinal).FirstOrDefault();
            if (scorer != null)
            {
                leaders.Add(Row(null, s.Get("players.goals"), Name(scorer), s.Count(scorer.Goals, "goal")));
                focus.Add(Join(s.Get("now.scorer"), s.Format("now.goals", ("name", Name(scorer)), ("count", scorer.Goals))));
            }
            if (used.Where(p => p.Assists > 0).OrderByDescending(p => p.Assists).ThenBy(p => p.Appearances).ThenBy(p => p.Name, StringComparer.Ordinal).FirstOrDefault() is { } maker)
                leaders.Add(Row(null, s.Get("players.assistsshort"), Name(maker), N(maker.Assists)));
            int played = Math.Max(games.Count, d.CompetitiveMatches);
            if (used.Where(p => p.Appearances >= Math.Max(1, played / 3) && p.AverageRating is > 0 and <= 10)
                .OrderByDescending(p => p.AverageRating).FirstOrDefault() is { } rated)
            {
                leaders.Add(Row(null, s.Get("players.rating"), Name(rated), s.Decimal(rated.AverageRating)));
                if (scorer == null) focus.Add(s.Format("now.rating.value", ("name", Name(rated)), ("rating", s.Decimal(rated.AverageRating))));
            }
            if (used.OrderByDescending(p => p.Appearances).FirstOrDefault() is { } most)
                leaders.Add(Row(null, s.Get("players.apps"), Name(most), N(most.Appearances)));
            // No keeper-level clean sheet field is present on PlayerSeason. Only credit the club.
            if (league.Count > 0 && !d.Unavailable.Contains("matches") && (total == null || league.Count == total.Played))
                leaders.Add(Row(null, T("clean"), d.Club ?? s.Get("now.h.team"), N(league.Count(m => m.GoalsAgainst == 0))));
            if (d.PlayerOfTheSeason is { LoanedOut: false, AverageRating: > 0 and <= 10 } mvp && Known(mvp.Name))
                leaders.Add(Row(null, d.SeasonComplete ? s.Get("players.pots") : T("candidate"), Name(mvp), s.Decimal(mvp.AverageRating)));
            Box("leaders", 2, leaders, new[] { T("stat"), T("who"), T("value") });

            var comps = new List<BoardLine>();
            bool Champion(string name) => d.ConfirmedTitles.Contains(name) ||
                blocks.OfType<CompetitionCard>().Any(c => c.Winner && Same(c.Name, name));
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            if (Known(d.Division) && (place > 0 || total?.Played > 0 || league.Count > 0 || upcoming.Any(League)))
            {
                seen.Add(d.Division);
                bool won = Champion(d.Division);
                string status = won ? s.Get("details.winner") : T(d.SeasonComplete ? "done" : "live");
                if (!won && !d.SeasonComplete && zone.TryGetValue(place, out string fate) && LeagueRules.IsLowerLeague(d.Division))
                    status = fate == "playoff" ? T("po") : fate == "up" ? T("up") : status;
                comps.Add(Row(won ? "good" : null, d.Division, place > 0 ? s.Ordinal(place) : "", status));
            }
            foreach (var cup in d.Cups.Where(c => c != null && Known(c.Competition)))
            {
                string name = cup.PlayOff ? T("playoff") : cup.Competition;
                if (!seen.Add(name)) continue;
                var last = cup.LastMatch;
                bool won = !cup.PlayOff && Champion(name);
                bool lost = last != null && (last.SecondLeg
                    ? last.AggregateFor is int gf && last.AggregateAgainst is int ga && (gf < ga || gf == ga && last.PenaltyLoss)
                    : last.Outcome == 'L' || last.PenaltyLoss);
                bool ended = !won && cup.NextMatch == null && lost && Known(last?.Stage)
                    && (!ReportBuilder.IsGroupStage(last.Stage) || d.SeasonComplete);
                string status = won ? s.Get("details.winner") : cup.NextMatch != null ? T("live")
                    : ended && ReportBuilder.IsFinalStage(last?.Stage) ? s.Get("cup.runnerup")
                    : ended ? T("out") : d.SeasonComplete ? T("done") : cup.BoardView ?? T("live");
                comps.Add(Row(won ? "good" : ended ? "bad" : null, name, cup.NextMatch?.Stage ?? last?.Stage ?? "", status));
            }
            foreach (var m in upcoming.Where(m => !League(m) && Known(m.Competition)))
            {
                string name = m.PlayOff ? T("playoff") : m.Competition;
                if (seen.Add(name)) comps.Add(Row(null, name, m.Stage ?? "", T("live")));
            }
            foreach (var card in blocks.OfType<CompetitionCard>().Where(c => Known(c.Name)))
                if (seen.Add(card.Name)) comps.Add(Row(card.Winner ? "good" : null, card.Name, "", card.Outcome ?? ""));
            Box("comps", 1, comps);
            Box("recent", 1, recent.AsEnumerable().Reverse().Take(3).Select(m => Row(
                m.Outcome == 'W' ? "good" : m.Outcome == 'L' ? "bad" : null,
                Day(m), Join(m.Opponent, Side(m)), N(m.GoalsFor) + " – " + N(m.GoalsAgainst))).ToList());
            if (board.Trend.Count >= 2)
            {
                string range = s.Format("rcfm.b.range", ("best", s.Ordinal(board.Trend.Min(p => p.Position))),
                    ("worst", s.Ordinal(board.Trend.Max(p => p.Position))));
                Box("trend", 1, new List<BoardLine>(), hint: Join(range,
                    board.BandEnd > 0 ? T("band") + (guessed ? " (" + T("estimate") + ")" : "") : null));
            }

            var verdicts = new List<BoardLine>();
            void Verdict(string what, string value)
            {
                if (!Known(what) || !Known(value)) return;
                var (text, tone) = value.Trim().ToLowerInvariant() switch
                {
                    "on track" or "순조" or "순조로움" or "yolunda" => (T("on"), "good"),
                    "achieved" or "met" or "달성" or "ulaşıldı" => (T("met"), "good"),
                    "off track" or "failed" or "미달" or "hedefin gerisinde" => (T("off"), "bad"),
                    "a+" or "a" or "a-" or "b+" or "b" or "b-" or "good" or "좋음" or "iyi" => (value, "good"),
                    "d" or "d-" or "e" or "f" or "poor" or "나쁨" or "kötü" => (value, "bad"),
                    _ => (value, "neutral")
                };
                verdicts.Add(Row(tone, what, text));
            }
            foreach (var goal in d.Objectives.Where(o => o != null && Known(o.Name) && Known(o.BoardView))
                .OrderByDescending(o => Same(o.Competition, d.Division)).Take(3))
                Verdict(s.GameText("objective", goal.Name, ("competition", goal.Competition)), goal.BoardView);
            if (verdicts.Count > 0)
            {
                var goal = verdicts[0];
                board.Tiles.Add(new BoardTile(Join(s.Get("board.board"), goal.Cells[0]), goal.Cells[1], "", goal.Tone, 6));
            }
            Verdict(s.Get("board.board"), d.Board?.Overall);
            Verdict(s.Get("board.supporters"), d.Supporters?.Overall);
            Box("board", 6, verdicts);

            // Keep the formatter optional so Core never depends on the game or its currency API.
            string Money(double value)
            {
                if (money != null)
                {
                    try { return (value < 0 ? "-" : "") + s.LocalizeDecimal(money(Math.Abs(value))); }
                    catch (Exception) { /* Use the original pound amount below. */ }
                }
                double n = Math.Abs(value);
                string amount = n >= 1000000 ? (n / 1000000).ToString("0.##", Inv) + "M" :
                    n >= 10000 ? (n / 1000).ToString("0.#", Inv) + "K" : n.ToString("0.##", Inv);
                return (value < 0 ? "-" : "") + "£" + s.LocalizeDecimal(amount);
            }
            var moves = d.Arrivals.Select(t => (Deal: t, Incoming: true))
                .Concat(d.Departures.Select(t => (Deal: t, Incoming: false)))
                .Where(e => e.Deal != null && Known(e.Deal.Player)).OrderByDescending(e => e.Deal.Fee)
                .ThenByDescending(e => e.Deal.Date).Take(3);
            var transfers = new List<BoardLine>();
            foreach (var (deal, incoming) in moves)
            {
                bool late = false;
                string fee = deal.Loan ? s.Get("common.loan") : deal.Fee > 0 ? Money(deal.Fee) : s.Get("common.free");
                int? apps = deal.NowApps, goals = deal.NowGoals;
                double? rating = deal.NowRating;
                if (incoming)
                {
                    var matches = squad.Where(p => p.PersonId.HasValue && deal.PersonId.HasValue
                        ? p.PersonId == deal.PersonId : Same(p.Name, deal.Player)).Take(2).ToList();
                    var entrant = matches.Count == 1 ? matches[0] : null;
                    late = entrant?.JoinedMidSeason == true;
                    apps = entrant?.Appearances ?? apps;
                    goals = entrant != null ? entrant.Goals : goals;
                    rating = entrant != null ? entrant.AverageRating : rating;
                }
                string output = apps > 0 ? goals > 0 ? s.Format("xbook.now.value", ("apps", apps), ("goals", goals))
                    : Join(s.Count(apps.Value, "match"), rating is > 0 and <= 10 ? s.Decimal(rating.Value) : null) : "";
                transfers.Add(Row(null, deal.Player + (late ? "*" : ""), T(incoming ? "in" : "outgoing"), fee, output));
            }
            Box("transfers", 4, transfers, new[] { s.Get("players.name"), T("type"), T("fee"), T("output") });
            var finance = new List<BoardLine>();
            if (d.BalanceEnd is double balance) finance.Add(Row(balance < 0 ? "bad" : null,
                s.Get(d.SeasonComplete ? "mflow.end" : "mflow.now"), Money(balance)));
            if (d.TransferBudget is double budget) finance.Add(Row(budget < 0 ? "bad" : null, T("budget"), Money(budget)));
            if (d.WeeklyWages is double pay && d.WeeklyWageBudget is double limit)
                finance.Add(Row(pay > limit ? "bad" : null, T("wages"), Money(pay) + " / " + Money(limit)));
            else if (d.WeeklyWages is double paid) finance.Add(Row(null, T("pay"), Money(paid)));
            else if (d.WeeklyWageBudget is double cap) finance.Add(Row(null, T("limit"), Money(cap)));
            Box("finance", 5, finance);

            // The fixture list can be capped. Only classify the run-in if every league opponent is known.
            var next = new List<BoardLine>();
            var places = table.GroupBy(t => t.Team, StringComparer.OrdinalIgnoreCase).Where(g => g.Count() == 1)
                .ToDictionary(g => g.Key, g => g.First().Position.Value, StringComparer.OrdinalIgnoreCase);
            foreach (var m in upcoming.Where(m => Known(m.Opponent)).Take(3))
            {
                string tag = League(m) ? places.TryGetValue(m.Opponent, out int pos) ? s.Ordinal(pos) : null
                    : m.PlayOff ? T("playoff") : m.Competition;
                if (next.Count == 0) focus.Add(Join(T("fixtures"), Day(m), m.Opponent, Side(m)));
                next.Add(Row(null, Day(m), Join(m.Opponent, tag), Side(m)));
            }
            var remaining = upcoming.Where(League).ToList();
            string detail = null;
            if (remaining.Count > 0 && remaining.Count == d.LeagueFixturesRemaining && size >= 6 &&
                remaining.All(m => Known(m.Opponent) && places.ContainsKey(m.Opponent)))
                detail = s.Format("rcfm.b.top", ("n", 6), ("games", s.Count(remaining.Count(m => places[m.Opponent] <= 6), "match")));
            Box("next", 1, next, hint: detail);
            board.Focus = focus.ToArray();
            return board;
        }
    }

    internal sealed partial class ReportBuilder
    {
        // Fallback for a stripped-down document with a position log but no chart block.
        internal static int?[] BoardPositions(SeasonData d, Strings s, List<MatchResult> league) =>
            new ReportBuilder(d, s, null).PositionsByRound(league);
    }
}
