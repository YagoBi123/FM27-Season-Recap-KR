using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // v2.10: the MVP pack opening, the conquest dex, the hall of shame ("black museum"), the
    // season weather report and eight more achievements.
    internal sealed partial class ReportBuilder
    {
        private FutPack BuildFutPack(FutCard mvp) => mvp == null ? null : new FutPack
        {
            Title = _s.Get("pack.title"), Hint = _s.Get("pack.hint"), SkipLabel = _s.Get("pack.skip"),
            PanelNote = _s.Get("pack.panel"), Season = _d.Season ?? "", Card = mvp,
        };

        private void AddSpotlight(ReportDocument doc)
        {
            T Find<T>(string id) where T : Block => doc.Sections.FirstOrDefault(s => s.Id == id)?.Blocks.OfType<T>().FirstOrDefault();
            if (Find<WrappedDeck>("wrapped") is { } deck && deck.Slides.Count > 0)
                doc.Spotlight.Add(new CoverSpot("▶", _s.Get("spot.wrapped"), _s.Format("spot.wrapped.sub", ("count", N(deck.Slides.Count + 1))), "wrapped", "wrapped"));
            if (Find<FutPack>("fut") != null)
                doc.Spotlight.Add(new CoverSpot("🎁", _s.Get("spot.pack"), _s.Get("spot.pack.sub"), "fut", "pack"));
        }

        // ── Tab order ──────────────────────────────────────────────────────

        // The report, HTML, live dashboard and native panels use the same chapter keys.
        // Only sections are reordered. Their IDs remain valid for old saved links.
        internal sealed class ReviewChapter
        {
            public string key, title;
        }

        private static readonly (string Key, string Ko, string En, string[] Sections)[] TabGroups =
        {
            ("home", "지금까지", "So far", new[] { "summary", "now" }),
            ("table", "순위와 대회", "Competitions", new[] { "league", "timeline", "lab" }),
            ("players", "선수 기록", "Players", new[] { "players", "lineup", "injuries", "youth" }),
            ("market", "이적과 재정", "Transfers and finances", new[] { "transfers", "finances" }),
            ("honours", "수상과 기록", "Honours", new[] { "awards", "achievements", "career", "fut" }),
            ("club", "팬과 구단", "Club and fans", new[] { "fans", "board" }),
            ("story", "신문과 칼럼", "Press", new[] { "story", "wrapped" }),
            ("next", "다음 일정", "Next fixtures", new[] { "outlook" }),
        };

        internal static string ReviewKey(int page) => TabGroups[page].Key;
        internal static string ReviewName(int page, bool final, bool ko = true)
        {
            if (final && page == 0) return ko ? "시즌 결과" : "Season results";
            if (final && page == 7) return ko ? "다음 시즌" : "Next season";
            return ko ? TabGroups[page].Ko : TabGroups[page].En;
        }

        internal static string ReviewTitle(SeasonData data, bool ko = true)
        {
            bool final = data?.ReadyForFinalReview == true;
            string title = ReviewName(0, final, ko);
            return final || data?.Date == null ? title : title + " · " +
                data.Date.Value.ToString("yyyy.MM.dd", System.Globalization.CultureInfo.InvariantCulture) + (ko ? " 기준" : "");
        }

        // Share the two immutable wire descriptions. No per-tick deck, report or image loading.
        private static class WireChapters
        {
            internal static readonly ReviewChapter[] Running = List(false), Final = List(true);
            private static ReviewChapter[] List(bool final) => TabGroups.Select((g,i) =>
                new ReviewChapter { key = g.Key, title = ReviewName(i, final) }).ToArray();
        }
        internal static ReviewChapter[] ReviewChapters(bool final) => final ? WireChapters.Final : WireChapters.Running;

        /// <summary>Puts the pages in reading order by group; a page not listed goes last, in its own group.</summary>
        private void ArrangeTabs(ReportDocument doc)
        {
            doc.TabGroupNames.Clear();
            bool final = _d.ReadyForFinalReview;
            for (int g = 0; g < TabGroups.Length; g++) doc.TabGroupNames.Add(ReviewName(g, final, _s.Code == "ko"));
            var order = TabGroups.SelectMany((ids, group) => ids.Sections.Select(id => (Id: id, Group: group))).ToList();
            int Rank(ReportSection section) => order.FindIndex(o => o.Id == section.Id);
            var arranged = doc.Sections.OrderBy(s => Rank(s) < 0 ? int.MaxValue : Rank(s)).ToList();
            foreach (var section in arranged)
                section.TabGroup = Rank(section) is int at && at >= 0 ? order[at].Group : TabGroups.Length;
            doc.Sections.Clear();
            doc.Sections.AddRange(arranged);
        }

        // ── Weather ────────────────────────────────────────────────────────

        private static int WeatherLevel(double ppg) => ppg >= 2.3 ? 4 : ppg >= 1.8 ? 3 : ppg >= 1.3 ? 2 : ppg >= 0.8 ? 1 : 0;
        private static readonly string[] WeatherIcons = { "⛈️", "🌧️", "⛅", "🌤️", "☀️" };

        private List<(int Year, int Month, List<MatchResult> Games)> MonthGroups() =>
            DatedGames().GroupBy(m => (m.Date.Value.Year, m.Date.Value.Month))
                .Select(g => (g.Key.Year, g.Key.Month, Games: g.ToList())).ToList();

        private void AddWeather(ReportSection section)
        {
            var months = MonthGroups().Where(m => m.Games.Count >= 2).ToList();
            if (months.Count < 2) return;
            var weather = new SeasonWeather { Note = _s.Get("weather.note") };
            foreach (var (_, month, games) in months)
            {
                double ppg = Ppg(games);
                int level = WeatherLevel(ppg);
                weather.Months.Add(new WeatherMonth(_s.Format("month.label", ("month", N(month))), WeatherIcons[level], _s.Get("weather.level." + level),
                    _s.Format("weather.temp", ("temp", N((int)Math.Round(ppg * 10)))),
                    games.Count(m => m.Outcome == 'W') + "-" + games.Count(m => m.Outcome == 'D') + "-" + games.Count(m => m.Outcome == 'L'), level));
            }
            var worst = weather.Months.OrderBy(m => m.Level).First();
            var best = weather.Months.OrderByDescending(m => m.Level).First();
            int worstAt = weather.Months.IndexOf(worst), bestAt = weather.Months.IndexOf(best);
            weather.Headline = worst.Level == best.Level
                ? _s.Format("weather.head.steady", ("label", best.Label))
                : worst.Level <= 1 && bestAt > worstAt
                    ? _s.Format("weather.head.clearing", ("bad", worst.Month), ("badlabel", worst.Label), ("good", best.Month))
                    : worst.Level <= 1
                        ? _s.Format("weather.head.storm", ("good", best.Month), ("bad", worst.Month), ("badlabel", worst.Label))
                        : _s.Format("weather.head.mild", ("good", best.Month), ("label", best.Label));
            section.Add(new Subheading { Text = _s.Get("weather.title"), Key = "weather.title" });
            section.Add(weather);
        }

        // ── Conquest dex ───────────────────────────────────────────────────

        private Dictionary<string, int[]> _allOpponents;

        /// <summary>Played, won, drawn, lost, for, against per opponent over this season and the recorded ones.</summary>
        private Dictionary<string, int[]> AllOpponents()
        {
            if (_allOpponents != null) return _allOpponents;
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
            return _allOpponents = records;
        }

        private void AddConquest(ReportSection section)
        {
            var records = AllOpponents();
            if (records.Count < 5) return;
            var dex = new ConquestDex { Note = _s.Get("dex.note") };
            foreach (var (team, r) in records.OrderByDescending(x => x.Value[1] > 0).ThenByDescending(x => x.Value[1]).ThenByDescending(x => x.Value[0]))
            {
                uint? id = _d.TeamIds.TryGetValue(team, out var known) ? known : (uint?)null;
                dex.Entries.Add(new ConquestEntry(team, r[0], r[1], r[2], r[3], _d.Artwork?.ClubLogo(id)));
            }
            dex.Conquered = dex.Entries.Count(e => e.Won > 0);
            dex.Summary = _s.Format("dex.summary", ("won", N(dex.Conquered)), ("total", N(dex.Entries.Count)),
                ("pct", N((int)Math.Round(dex.Conquered * 100.0 / dex.Entries.Count))));
            var nemesis = dex.Entries.Where(e => e.Won == 0).OrderByDescending(e => e.Played).ThenByDescending(e => e.Lost).FirstOrDefault();
            if (nemesis != null && nemesis.Played >= 2)
                dex.NemesisLabel = _s.Format("dex.nemesis", ("team", nemesis.Team), ("played", N(nemesis.Played)), ("record", nemesis.Won + "-" + nemesis.Drawn + "-" + nemesis.Lost));
            section.Add(new Subheading { Text = _s.Get("dex.title"), Key = "dex.title" });
            section.Add(dex);
        }

        // ── Black museum ───────────────────────────────────────────────────

        private void AddBlackMuseum(ReportSection section)
        {
            var games = DatedGames();
            if (games.Count < 6) return;
            var museum = new BlackMuseum { Intro = _s.Get("museum.intro"), Note = _s.Get("museum.note") };
            void Show(string key, string icon, string value, params (string, object)[] args) =>
                museum.Exhibits.Add(new Exhibit(icon, _s.Get("museum." + key + ".title"), value, _s.Format("museum." + key + ".caption", args)));

            var defeat = games.Where(m => m.Outcome == 'L').OrderByDescending(m => m.GoalsAgainst - m.GoalsFor).ThenByDescending(m => m.GoalsAgainst).FirstOrDefault();
            if (defeat != null)
                Show("defeat", "🏚️", defeat.GoalsFor + "-" + defeat.GoalsAgainst, ("opponent", defeat.Opponent ?? "?"), ("date", _s.Date(defeat.Date)));

            if (!_d.Unavailable.Contains("transfers"))
            {
                var flop = TransferVerdicts().Where(v => v.Grade == 1 && v.Deal.Fee > 0).OrderByDescending(v => v.Deal.Fee).FirstOrDefault();
                if (flop != null)
                    Show("flop", "💸", flop.Player.Name, ("fee", _money(flop.Deal.Fee)), ("apps", N(flop.Player.Appearances)), ("goals", N(flop.Player.Goals)));
            }

            int run = 0, longest = 0, end = -1;
            for (int i = 0; i < games.Count; i++)
            {
                run = games[i].Outcome == 'W' ? 0 : run + 1;
                if (run > longest) { longest = run; end = i; }
            }
            if (longest >= 4)
                Show("winless", "🕸️", _s.Format("museum.winless.value", ("count", N(longest))),
                    ("from", _s.Date(games[end - longest + 1].Date)), ("to", _s.Date(games[end].Date)));

            int dry = 0, driest = 0;
            foreach (var m in games)
            {
                dry = m.GoalsFor == 0 ? dry + 1 : 0;
                driest = Math.Max(driest, dry);
            }
            if (driest >= 3) Show("dry", "🏜️", _s.Format("museum.dry.value", ("count", N(driest))), ("count", N(driest)));

            var month = MonthGroups().Where(m => m.Games.Count >= 3).OrderBy(m => Ppg(m.Games)).FirstOrDefault();
            if (month.Games != null && Ppg(month.Games) < 1.3)
                Show("month", "🥀", _s.Format("month.label", ("month", N(month.Month))),
                    ("record", month.Games.Count(m => m.Outcome == 'W') + "-" + month.Games.Count(m => m.Outcome == 'D') + "-" + month.Games.Count(m => m.Outcome == 'L')));

            int boring = games.Count(m => m.GoalsFor == 0 && m.GoalsAgainst == 0);
            if (boring >= 3) Show("nilnil", "😴", _s.Format("museum.nilnil.value", ("count", N(boring))), ("count", N(boring)));

            if (museum.Exhibits.Count < 2) return;
            section.Add(new Subheading { Text = _s.Get("museum.title"), Key = "museum.title" });
            section.Add(museum);
        }

        // ── Achievements ───────────────────────────────────────────────────

        private void FunBadges3(Func<string, BadgeTier, (string Name, object Value)[], Badge> add,
            Action<string, double, double[], (string Name, object Value)[]> tiers)
        {
            (string, object)[] Args(params (string, object)[] args) => args;
            var records = AllOpponents();
            int conquered = records.Count(r => r.Value[1] > 0);
            if (conquered > 0) tiers("conquest", conquered, new double[] { 10, 20, 40, 60 }, Args(("count", N(conquered))));
            var nemesis = records.Where(r => r.Value[0] >= 6 && r.Value[1] == 0).OrderByDescending(r => r.Value[0]).FirstOrDefault();
            if (nemesis.Key != null) add("nemesisforever", BadgeTier.Bronze, Args(("team", nemesis.Key), ("played", N(nemesis.Value[0]))));

            var months = MonthGroups().Where(m => m.Games.Count >= 3).ToList();
            if (months.Count >= 6 && months.All(m => WeatherLevel(Ppg(m.Games)) >= 2))
                add("sunnyseason", BadgeTier.Silver, Args(("count", N(months.Count))));
            for (int i = 1; i < months.Count; i++)
                if (WeatherLevel(Ppg(months[i - 1].Games)) == 4 && WeatherLevel(Ppg(months[i].Games)) == 0)
                {
                    add("weatherflip", BadgeTier.Bronze, Args(("sunny", N(months[i - 1].Month)), ("storm", N(months[i].Month))));
                    break;
                }

            var games = DatedGames();
            int winless = 0;
            for (int i = 0; i < games.Count; i++)
            {
                if (games[i].Outcome == 'W' && winless >= 8)
                {
                    add("droughtend", BadgeTier.Bronze, Args(("count", N(winless)), ("opponent", games[i].Opponent ?? "?")));
                    break;
                }
                winless = games[i].Outcome == 'W' ? 0 : winless + 1;
            }

            var cards = FutCards();
            var mvpCard = cards.FirstOrDefault(c => c.Kind == "mvp");
            if (mvpCard != null && mvpCard.Overall >= 90) add("godpack", BadgeTier.Gold, Args(("player", mvpCard.Name), ("ovr", N(mvpCard.Overall))));
            int special = cards.Count(c => c.Kind != "normal");
            if (special >= 5) add("limitededition", BadgeTier.Silver, Args(("count", N(special))));
            int future = cards.Count(c => c.Kind == "future");
            if (future >= 3) add("futurebright", BadgeTier.Silver, Args(("count", N(future))));
        }
    }
}
