using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.Tasks;
using static SeasonReview.SeasonDataBuilder;
using static SeasonReview.SeasonSpec;
using static SeasonReview.LivePublished;

namespace SeasonReview
{
    // Main thread owns the bindings. The worker gets managed rows and the immutable
    // previous payload only. A dated read never runs the report or training pipeline.
    internal static partial class LiveHub
    {
        internal static void DayStarted()
        {
            // Leave a user refresh pending until the richer report actually starts.
            lock (Gate) { _refreshStarted = DateTime.UtcNow; _eventRequested = false; }
        }

        internal static readonly Spec DayPlan = MakeDayPlan();
        private static Spec MakeDayPlan()
        {
            var plan = new Spec { RequestFrames = 16 }.Value("CurrentGameDate", "GameName", "GameStartDate",
                Team + ".Name", Team + ".LongName", Team + ".LeaguePosition", Division + ".Name", Division + ".SeasonName");
            var row = new Spec().Value("Team.Name", "TablePosition", "LeagueGamesPlayed", "LeagueGamesWon",
                "LeagueGamesDrawn", "LeagueGamesLost", "LeagueGoalsFor", "LeagueGoalsAgainst", "LeaguePoints",
                "LeagueFate", "Team.Club.UniqueId");
            plan.List(Division + ".CurrentStages", new Spec().Context("LeagueTableType", 0)
                .List("LeagueTable", row, 40, LeagueTable), 12, Stages);
            plan.List(Team + ".Players", new Spec { PlayerPath = "" }.Value("Name", "Age", "SquadNumber",
                "BestPositionShortString", "ClubAppearancesThisSeason", "ClubGoalsThisSeason", "ClubAssistsThisSeason",
                "ClubAverageRatingThisSeason", "Minutes", "ClubStartsThisSeason", "StartingAppearances", "SubAppearances",
                "Condition", "ConditionString", "MatchSharpness", "MatchSharpnessString", "Morale", "LoanClub.Name"), 80, Players);
            // Today can move more than one day at a time. Read the compact calendar
            // (including rescheduled games), never per-opponent histories or lineups.
            var fixture = new Spec().Value("FixtureDate", "Competition.Name", "Competition.IsFriendly", "StageName",
                "HomeTeam.Name", "AwayTeam.Name", "HomeScore", "AwayScore", "HasResult", "IsLiveMatch", "IsPlayOffs",
                "HomeTeamWon", "AwayTeamWon", "IsSecondLeg", "AggregateHomeScore", "AggregateAwayScore");
            plan.Object(Team, FixtureContexts(new Spec()).Context("team", Spec.Self)
                .List("FixtureList", fixture, 120, Fixtures), Fixtures);
            return plan;
        }

        internal sealed record DayPacket(string Before, string Json, DateTime Day, DateTime Next, int Played,
            Dictionary<string, (int, int)> Totals, bool Enrich)
        {
            internal string FileName { get; init; }
            internal bool Switched { get; init; }
            internal string Season { get; init; }   // season-turn-v1: the season these totals belong to
        }

        private static string _dayFile;
        internal static bool FileChanged(string file)
        {
            lock (Gate) return _json != null && !string.IsNullOrWhiteSpace(file) && !string.IsNullOrEmpty(_dayFile) && !SameFile(file, _dayFile);
        }

        // The game's own rolling copies ("… (v02) (v02)") stay the same career: nothing is cleared for them, the full read follows as before.
        internal static bool SameFile(string a, string b)
        {
            static string Root(string n) { for (int i = 0; i < 20 && CareerLinks.WithoutCopyMark(n) is string cut; i++) n = cut; return n; }
            return a == b || Root(a) == Root(b);
        }

        internal static Task<DayPacket> PrepareDay(GameRecord raw, bool whistle)
        {
            string before;
            int played;
            lock (Gate) { before = _json; played = _lastPlayed; }
            var result = whistle ? WhistleResult : null;
            long version = Version + 1;
            string mod = ModVersion;
            int abilities = HiddenValues.AbilityMode;
            return Task.Run(() => LiveSnapshot.DayUpdate(raw, before, played, result, whistle, version, mod, abilities));
        }

        internal static bool PublishDay(DayPacket p)
        {
            if (p == null) return false;
            lock (Gate)
            {
                // A simultaneous full read or a switch of career wins. Never
                // roll the match counter back to the worker's starting version.
                if (!ReferenceEquals(_json, p.Before) || _gameDate is DateTime date && date.Date > p.Day) return false;
                if (p.Switched)
                {
                    // No queued page, match, rankings or merit snapshot from the former file
                    // may be attached to the compact read. The next full read repopulates them.
                    ClearMatch();
                    Release();
                    _awaitFileDetail = true;
                    _htmlVersion = _version + 1;
                    _statsDate = null;
                    _statsJson = null;
                    _statsRequested = true;
                    LastSeasonData = null;
                    _lastWho = null;
                    LiveMatch.ResetTimeline();
                }
                _dayFile = p.FileName;
                _json = p.Json;
                _gameDate = p.Day;
                _published = DateTime.UtcNow;
                _lastPlayed = p.Played;
                _seasonByName = p.Totals;
                _totalsSeason = p.Season ?? _totalsSeason;   // season-turn-v1
                _version++;
                _fullVersion++;
                SetNextMatchDay(p.Next);
            }
            return true;
        }
    }

    internal static partial class LiveSnapshot
    {
        private static void DaySquad(GameRecord raw, Snap snap, JsonObject root, int abilityMode)
        {
            var cached = root["squad"]?.Deserialize<List<Player>>(Options) ?? new List<Player>();
            var rows = raw.Items(Players);
            // Never attach a cached profile to a namesake. The stable FM id wins.
            var byId = cached.Where(x => x.id.HasValue).GroupBy(x => x.id.Value)
                .Where(g => g.Count() == 1).ToDictionary(g => g.Key, g => g.First());
            var byName = cached.Where(x => x.name != null).GroupBy(x => x.name)
                .Where(g => g.Count() == 1).ToDictionary(g => g.Key, g => g.First());
            var duplicate = rows.GroupBy(p => Text(p.Get("Name"))).Where(g => g.Count() > 1).Select(g => g.Key).ToHashSet();
            foreach (var row in rows)
            {
                string name = Text(row.Get("Name"));
                if (name == null) throw new InvalidOperationException("incomplete day squad");
                long? id = MatchLineups.ReadPersonId(row.Get(MatchLineups.PersonId));
                Player p = null;
                if (id.HasValue) byId.TryGetValue(id.Value, out p);
                if (p == null && !duplicate.Contains(name) && byName.TryGetValue(name, out var same)
                    && (!id.HasValue || !same.id.HasValue)) p = same;
                if (p == null && Text(row.Get("LoanClub.Name")) != null) continue;
                p ??= new Player();
                p.name = name;
                p.id = id ?? p.id;
                p.age = Int(row.Get("Age")) ?? p.age;
                p.number = Int(row.Get("SquadNumber")) ?? Int(row.Get("SquadNumber.PropertyValue")) ?? p.number;
                if (p.number <= 0) p.number = null;   // FM gives -1 until a shirt number is chosen
                p.apps = Int(row.Get("ClubAppearancesThisSeason")) ?? p.apps;
                p.minutes = Int(row.Get("Minutes.PropertyValue")) ?? p.minutes;
                p.starts = Math.Min(p.apps, FmStarts(row) ?? p.starts);
                p.goals = Int(row.Get("ClubGoalsThisSeason")) ?? p.goals;
                p.assists = Int(row.Get("ClubAssistsThisSeason")) ?? p.assists;
                if (Number(row.Get("ClubAverageRatingThisSeason")) is double rating && double.IsFinite(rating))
                    p.rating = Math.Round(rating, 2);
                p.morale = Text(row.Get("Morale")) ?? p.morale;
                p.cond = Percent(row.Get("ConditionString")) ?? Percent(row.Get("Condition")) ?? p.cond;
                p.sharp = Percent(row.Get("MatchSharpnessString")) ?? Percent(row.Get("MatchSharpness")) ?? p.sharp;
                p.bestPos = Text(row.Get("BestPositionShortString")) ?? p.bestPos;
                p.pos ??= p.bestPos;
                p.keeper = p.pos == "GK" || p.line == 0;
                if (abilityMode < 1) p.ca = null;
                if (abilityMode < 2) p.pa = null;
                snap.squad.Add(p);
            }
            if (snap.squad.Count == 0 || snap.squad.Count * 4 < cached.Count * 3)
                throw new InvalidOperationException("short day squad");
            snap.squad = snap.squad.OrderByDescending(p => p.apps).ThenBy(p => p.name, StringComparer.Ordinal).ToList();
        }

        // LastFixture may never supply both boxes together. The calendar
        // alone may advance recent, but it must never invent box-score details.
        internal static bool SettledOnDay(GameRecord raw, LiveMatch.Whistle w)
        {
            if (Day(Date(raw.Get("CurrentGameDate"))) != w.Day ||
                Text(raw.Get(Team + ".Name")) != (w.MineHome ? w.Home : w.Away)) return false;
            var games = raw.Items(Fixtures).FirstOrDefault()?.Items(Fixtures);
            return games != null && games.Count(f => Day(Date(f.Get("FixtureDate"))) == w.Day &&
                Text(f.Get("HomeTeam.Name")) == w.Home && Text(f.Get("AwayTeam.Name")) == w.Away &&
                f.Get("HasResult") == "True" && f.Get("IsLiveMatch") == "False" &&
                Int(f.Get("HomeScore")) is >= 0 && Int(f.Get("AwayScore")) is >= 0) == 1;
        }

        internal static LiveHub.DayPacket DayUpdate(GameRecord raw, string before, int played, LiveMatch.Detail result,
            bool whistle, long version, string mod, int abilityMode)
        {
            if (!GameText.TryParseGameDate(raw.Get("CurrentGameDate"), out var date)) return null;
            var d = new SeasonData
            {
                Date = date.Date, Club = Text(raw.Get(Team + ".Name")), ClubLongName = Text(raw.Get(Team + ".LongName")),
                Season = Text(raw.Get(Division + ".SeasonName")), Division = Text(raw.Get(Division + ".Name")),
                Career = SeasonEnd.CareerName(Text(raw.Get("GameName"))), CareerStart = Text(raw.Get("GameStartDate")),
                LeaguePosition = Int(raw.Get(Team + ".LeaguePosition"))
            };
            if (d.Club == null || d.Season == null || d.Division == null || string.IsNullOrEmpty(d.Career) || d.CareerStart == null) return null;
            string career = d.Career + "|" + d.CareerStart;
            var root = before == null ? new JsonObject() : JsonNode.Parse(before).AsObject();
            if (before != null && ((string)root["season"] != d.Season ||
                (string)root["club"] != d.Club || (string)root["division"] != d.Division ||
                root["capaMode"]?.GetValue<int>() != abilityMode)) return null;
            // Keep the identity and completeness gates. A different file with the same
            // start and club can be shown early, but only from its OWN verified rows.
            // Keep "before" as the compare-and-publish token, never as the content.
            bool switched = before != null && (string)root["career"] != career;
            var clubs = root;   // crest-switch-v1: a club's crest id is the same in every file of this game
            int priorSquad = 0;
            if (switched)
            {
                if (whistle || result != null || (string)root["career"] is not string old ||
                    !old.EndsWith("|" + d.CareerStart, StringComparison.Ordinal) ||
                    root["archive"]?.GetValue<bool>() == true ||
                    LiveHub.SameFile(old.Substring(0, old.Length - d.CareerStart.Length - 1), d.Career)) return null;
                priorSquad = (root["squad"] as JsonArray)?.Count ?? 0;
                root = new JsonObject();
            }
            var fixtures = raw.Items(Fixtures).FirstOrDefault()?.Items(Fixtures);
            if (fixtures == null || fixtures.Count == 0) return null;
            foreach (var f in fixtures)
            {
                if (Text(f.Get("HomeTeam.Name")) == null || Text(f.Get("AwayTeam.Name")) == null ||
                    !bool.TryParse(f.Get("HasResult"), out _))
                {
                    // Cup draws can contain an as-yet unknown future opponent.
                    if (!Bool(f.Get("HasResult")) && Date(f.Get("FixtureDate")) is DateTime future &&
                        future.Date > date.Date) continue;
                    return null;
                }
                // The still-open FT screen can leave the fixture marked live.
                // Only a settled result from exactly this fixture may close it.
                if (result?.done == true && !result.live && result.date == Day(Date(f.Get("FixtureDate"))) &&
                    result.home == Text(f.Get("HomeTeam.Name")) && result.away == Text(f.Get("AwayTeam.Name")) &&
                    (result.home == d.Club || result.away == d.Club) && Int(result.hs) != null && Int(result.@as) != null &&
                    (!Bool(f.Get("HasResult")) || Bool(f.Get("IsLiveMatch"))))
                {
                    f.Values["HasResult"] = "True";
                    f.Values["IsLiveMatch"] = "False";
                    f.Values["HomeScore"] = result.hs;
                    f.Values["AwayScore"] = result.@as;
                    f.Values["HomeTeamWon"] = result.homeWon.ToString();
                    f.Values["AwayTeamWon"] = result.awayWon.ToString();
                }
            }
            // FM can move the fixture out of the live slot before the calendar
            // receives it. Insert a *settled* result only if the calendar has no
            // matching row. Never use a bare done flag or overwrite a final score.
            if (whistle && result?.done == true && !result.live && result.date == Day(d.Date) &&
                (result.home == d.Club || result.away == d.Club) && !string.IsNullOrEmpty(result.comp) &&
                Int(result.hs) != null && Int(result.@as) != null &&
                !fixtures.Any(f => Day(Date(f.Get("FixtureDate"))) == result.date &&
                    Text(f.Get("HomeTeam.Name")) == result.home && Text(f.Get("AwayTeam.Name")) == result.away))
            {
                var f = new GameRecord();
                f.Values["FixtureDate"] = raw.Get("CurrentGameDate");
                f.Values["Competition.Name"] = result.comp;
                f.Values["StageName"] = result.stage;
                f.Values["HomeTeam.Name"] = result.home;
                f.Values["AwayTeam.Name"] = result.away;
                f.Values["HomeScore"] = result.hs;
                f.Values["AwayScore"] = result.@as;
                f.Values["HomeTeamWon"] = result.homeWon.ToString();
                f.Values["AwayTeamWon"] = result.awayWon.ToString();
                f.Values["HasResult"] = "True";
                f.Values["IsLiveMatch"] = "False";
                f.Values["IsPlayOffs"] = result.IsPlayOff.ToString();
                f.Values["IsSecondLeg"] = result.SecondLeg.ToString();
                fixtures.Add(f);
            }
            BuildMatches(raw, d);
            if (d.Matches.Count < played || d.DivisionRead != null) return null;
            try { BuildLeague(raw, d, _ => { }); } catch (InvalidOperationException) { }
            var snap = new Snap();
            DaySquad(raw, snap, root, abilityMode);
            if (snap.squad.Count * 4 < priorSquad * 3) return null;
            var oldTable = root["table"]?.Deserialize<List<Row>>(Options) ?? new List<Row>();
            foreach (var row in switched ? clubs["table"]?.Deserialize<List<Row>>(Options) ?? new List<Row>() : oldTable)
                if (row.team != null && row.logo is int logo && logo > 0) d.TeamIds[row.team] = (uint)logo;
            // crest-first-v1 (jacob 12-26: 파리 생제르맹 stood as '파' for 40 s after the day moved on): this plan reads no club ids for fixtures,
            // so every opponent outside our table lost his crest until the full read. The ids of the last full read are kept.
            foreach (var kept in clubs["crests"]?.Deserialize<Dictionary<string, uint>>(Options) ?? new Dictionary<string, uint>())
                d.TeamIds.TryAdd(kept.Key, kept.Value);
            bool tableReady = d.Standings.Count >= Math.Max(2, oldTable.Count) &&
                d.Standings.All(r => r.Position > 0 && r.Points != null) && d.Standings.Select(r => r.Team).Distinct().Count() == d.Standings.Count;
            if (tableReady)
            {
                BuildTable(d, snap, oldTable);
                root["table"] = JsonSerializer.SerializeToNode(snap.table, Options);
            }
            var games = d.Matches.Where(m => !m.Friendly).ToList();
            BuildCalendar(d, snap, games, false);
            root["source"] = whistle ? "FullTime" : "DayRefresh";
            root["updated"] = DateTime.UtcNow.ToString("o", CultureInfo.InvariantCulture);
            root["version"] = version;
            root["mod"] = mod;
            root["career"] = career;
            root["season"] = d.Season;
            root["club"] = d.Club;
            root["division"] = d.Division;
            root["gameDate"] = Day(d.Date);
            root["capaMode"] = abilityMode;
            root["phase"] = d.SeasonComplete ? "review" : games.Count == 0 ? "preseason" : "season";
            root["seasonComplete"] = d.SeasonComplete;
            root["readyForFinalReview"] = d.ReadyForFinalReview;
            root["reviewChapters"] = JsonSerializer.SerializeToNode(ReportBuilder.ReviewChapters(d.ReadyForFinalReview), Options);
            root["status"] = JsonSerializer.SerializeToNode(BuildStatus(d), Options);
            root["squad"] = JsonSerializer.SerializeToNode(snap.squad, Options);
            root["records"] = JsonSerializer.SerializeToNode(BuildRecords(d, games), Options);
            root["recent"] = JsonSerializer.SerializeToNode(snap.recent, Options);
            root["next"] = JsonSerializer.SerializeToNode(snap.next, Options);
            root["nextFriendly"] = JsonSerializer.SerializeToNode(snap.nextFriendly, Options);
            root["friendlies"] = JsonSerializer.SerializeToNode(snap.friendlies, Options);
            root["fixtures"] = JsonSerializer.SerializeToNode(snap.fixtures, Options);
            if (result?.done == true && !result.live && d.Matches.LastOrDefault() is MatchResult last &&
                Day(last.Date) == result.date && result.home == (last.Home ? d.Club : last.Opponent) &&
                result.away == (last.Home ? last.Opponent : d.Club) && Int(result.hs) == (last.Home ? last.GoalsFor : last.GoalsAgainst) &&
                Int(result.@as) == (last.Home ? last.GoalsAgainst : last.GoalsFor))
                root["lastMatch"] = JsonSerializer.SerializeToNode(result, Options);
            else if (whistle && result == null) root.Remove("lastMatch");
            var totals = new Dictionary<string, (int, int)>(StringComparer.OrdinalIgnoreCase);
            foreach (var p in snap.squad) totals[p.name.Trim()] = (p.goals, p.assists);
            DateTime next = d.Upcoming.Select(m => m.Date).Append(d.NextFriendly?.Date)
                .Where(x => x.HasValue).Select(x => x.Value.Date).DefaultIfEmpty(DateTime.MinValue).Min();
            return new LiveHub.DayPacket(before, root.ToJsonString(Options), date.Date, next, d.Matches.Count, totals,
                !tableReady || before == null || switched) { FileName = d.Career, Switched = switched, Season = d.Season };
        }
    }
}
