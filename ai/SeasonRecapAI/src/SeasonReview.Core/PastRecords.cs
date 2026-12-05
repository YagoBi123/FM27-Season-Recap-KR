using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    /// <summary>
    /// v5.20: the seasons before Yagobi. A save that is already several seasons in has history that Yagobi never
    /// saw: the game keeps it on its own screens (player history, the club's transfer history, the manager's
    /// job history, the club's league history). This reads those screens' values once, in small reads while the game
    /// is idle, and keeps them in one file per career and club, so each past year is read only once.
    ///
    /// Strictly read-only and visible values only (the same numbers the game's history screens show). The dashboard
    /// shows them marked "야고비 연결 이전"; they never count for achievements, badges or Y coins (they are not
    /// part of SeasonData and never reach the report or the achievement code).
    /// </summary>
    internal static class PastRecords
    {
        public const string Folder = "past-records";
        public const string SquadKey = "PastSquad", ManagerKey = "PastManager", JobKey = "PastJobs", LeagueKey = "PastLeague",
            LegendsKey = "PastClubLegends", IconsKey = "PastClubIcons", YearKey = "PastYear", CareerKey = "PastCareer",
            MilesSquadKey = "PastMilesSquad", MilesKey = "PastMiles", MilesCtxKey = "PastMilesCtx", MileRowsKey = "PastMileRows",
            MileYearsKey = "PastMileYears", MileSumKey = "PastMileSum";
        /// <summary>How far back the transfer years are read (seasons before the current one).</summary>
        public const int MaxYearsBack = 20;
        private const int SquadMax = 60, CareerMax = 30, DealsMax = 60, OutCareersMax = 45;
        /// <summary>The career timeline's milestone read: the first team only, a few dozen rows a player.</summary>
        private const int MilesPlayersMax = 45, MilesMax = 60, MileYearsMax = 25;

        // ── Saved file ──────────────────────────────────────────────────────
        internal sealed class Season { public int y; public string s, club; public uint? clubId; public int a, g, x; public double? r; public string fee; public bool loan; }
        /// <summary>One line of the game's career milestones screen (debut, first goal, transfer, honour, award…), dated.</summary>
        internal sealed class Mile { public string d, cat, text, sub, club, club2; public uint? clubId; public bool tr; }
        internal sealed class Player
        {
            public uint? id; public string name; public List<Season> seasons = new();
            /// <summary>v5.23 career timeline: every club of the player's history (youth teams, loans, earlier clubs), not only ours.</summary>
            public List<Season> all = new();
            public List<Mile> miles = new();
            /// <summary>The milestones summary: honours, awards, transfers, all (null when the game did not answer).</summary>
            public int? honours, awards, moves, total;
        }
        internal sealed class Deal { public int y; public string name, club, fee, date, nowClub; public uint? id, clubId, nowClubId; public double amount; public bool loan, arrival; }
        internal sealed class Job { public int y; public string s, club, div, pos, trophies, awards, title; public uint? clubId; }
        internal sealed class League { public int y; public string s, comp, fate; public int? pos, teams, level; }
        internal sealed class FileData
        {
            public int v = FileVersion;
            public string club;
            public uint? clubId;
            /// <summary>Season year of the last squad/manager/league read (read again once a season).</summary>
            public int squadYear;
            /// <summary>v5.23: season year of the last milestones read (the career timeline), once a season like the squad.</summary>
            public int milesYear;
            public List<int> doneYears = new();
            /// <summary>The oldest year with something in it, and whether going further back found nothing.</summary>
            public int oldest;
            public bool endReached;
            public List<Job> jobs = new();
            public List<League> league = new();
            public Dictionary<string, Player> players = new();
            public List<Deal> deals = new();
            public List<string> fmLegends = new(), fmIcons = new();
        }

        private static readonly object Gate = new();
        private static readonly JsonSerializerOptions Options = new() { IncludeFields = true };
        private static string _path, _json;
        private static FileData _file;
        private static int _seasonYear;
        private static string _season;
        private static DateTime _started = DateTime.MinValue;
        private static int _failures;
        /// <summary>Hang rule: a past read that took longer than this turns past reads off until the game restarts.</summary>
        internal static readonly TimeSpan SlowLimit = TimeSpan.FromSeconds(8);
        private static bool _slowOff;
        /// <summary>v5.23: the milestones read alone can be turned off (slow, or failed twice) without stopping the other past reads.</summary>
        private static bool _milesOff;
        private static int _milesFailures;
        /// <summary>설정 › 지난 기록: the person can turn backfilling off (kept in career-links.json; on by default).</summary>
        public static volatile bool Enabled;
        internal static bool SlowOff { get { lock (Gate) return _slowOff; } }
        /// <summary>What the read in flight is for: "squad" or a year.</summary>
        private static string _inFlight;

        /// <summary>After each full season read: which career and club the past belongs to (loads its file).</summary>
        public static void Note(string directory, SeasonData d, Action<string> warn)
        {
            try
            {
                if (d == null || d.Club == null || d.Season == null || d.ArchiveMode) return;
                int year = d.Season.Length >= 4 && int.TryParse(d.Season.Substring(0, 4), out var y) ? y : 0;
                if (year < 1900) return;
                var path = SeasonHistory.FilePath(directory, Folder, d.Career, d.CareerStart, d.Club, "*");
                if (path == null) return;
                lock (Gate)
                {
                    _seasonYear = year;
                    _season = d.Season;
                    if (_path == path && _file != null) return;
                    _path = path;
                    _file = Load(path, warn) ?? new FileData();
                    _file.club = d.Club;
                    _file.clubId = d.ClubArtworkId ?? _file.clubId;
                    _failures = 0;
                    _json = null;
                }
            }
            catch (Exception e) { warn?.Invoke("Past records: " + e.Message); }
        }

        /// <summary>A past read is due: something is still unread and the last try was a minute ago (more after failures).</summary>
        public static bool Wants
        {
            get
            {
                lock (Gate)
                {
                    if (!Enabled || _slowOff || _file == null || _seasonYear < 1900 || _inFlight != null && DateTime.UtcNow - _started < TimeSpan.FromMinutes(3)) return false;
                    if (DateTime.UtcNow - _started < TimeSpan.FromSeconds(_failures >= 3 ? 1800 : 45)) return false;
                    return NextPart() != null;
                }
            }
        }

        private static string NextPart()
        {
            if (_file.squadYear != _seasonYear) return "squad";
            if (_file.milesYear != _seasonYear && !_milesOff) return "miles";
            if (_file.endReached) return null;
            for (int y = _seasonYear - 1; y >= _seasonYear - MaxYearsBack; y--)
                if (!_file.doneYears.Contains(y)) return y.ToString(CultureInfo.InvariantCulture);
            return null;
        }

        /// <summary>The next small read, or null when everything is read.</summary>
        public static Spec NextSpec()
        {
            lock (Gate)
            {
                if (_file == null) return null;
                var part = NextPart();
                if (part == null) return null;
                _inFlight = part;
                _started = DateTime.UtcNow;
                return part == "squad" ? SquadSpec() : part == "miles" ? MilesSpec() : YearSpec(int.Parse(part, CultureInfo.InvariantCulture));
            }
        }

        /// <summary>A player's seasons as the profile's history screen has them (all competitions; assists and rating
        /// from the league-only line, which is what the screen shows beside them).</summary>
        private static Spec CareerRow() => new Spec().Value("SeasonYear", "SeasonYearLong", "Name", "Team.Name", "Team.Club.UniqueId",
            "Appearances", "Goals", "Fee", "SeasonStatLeagueOnly.Assists", "SeasonStatLeagueOnly.AverageRating", "SeasonTransferInfo");

        private static Spec SquadSpec()
        {
            var spec = new Spec().Value("CurrentGameDate", SeasonSpec.Team + ".Name");
            spec.List(SeasonSpec.Team + ".Players", new Spec { PlayerPath = "" }.Value("Name")
                .List("CareerStatsPerSeason", CareerRow(), CareerMax, CareerKey), SquadMax, SquadKey);
            // The manager's job history (FM.UI.JobHistoryReference: one row per season with the league and the finish).
            // PC check 12-03: "ManagerHistory" is the history timeline (events such as "채용", "대형 이적"), not seasons.
            var job = new Spec().Value("ManagerHistoryYear", "ManagerHistoryTeam.Name", "ManagerHistoryTeam.Club.UniqueId", "ManagerHistoryLeague.Name",
                "ManagerHistoryPosition", "ManagerHistoryTrophies", "ManagerHistoryAwards");
            spec.Object("GameCurrentManager", new Spec().Value("Name")
                .List("JobHistory", job, 80, JobKey), ManagerKey);
            // The club's league finish of every season (club history screen).
            spec.List(SeasonSpec.Club + ".LeagueHistory", new Spec().Value("Year", "YearSeasonString", "CompetitionLongName",
                "CompetitionShortName", "Competition.Name", "LeaguePosition", "NumberOfTeams", "LeagueFate", "Level"), 80, LeagueKey);
            // The game's own club legends and icons (club history screen).
            spec.List(SeasonSpec.Club + ".Legends", new Spec { PlayerPath = "" }.Value("Name", "Person.Name"), 30, LegendsKey);
            spec.List(SeasonSpec.Club + ".Icons", new Spec { PlayerPath = "" }.Value("Name", "Person.Name"), 30, IconsKey);
            return spec;
        }

        private static Spec YearSpec(int year)
        {
            var row = new Spec { PlayerPath = "Player", TransferArtwork = true }
                .Value("Player.Name", "BuyingTeam.Name", "SellingTeam.Name", "Fee", "IsOnLoan", "Date", "Player.Club.Name", "Player.Club.UniqueId");
            // Only the departures carry the player's history: whoever is still here is read with the squad.
            var leaving = new Spec { PlayerPath = "Player", TransferArtwork = true }
                .Value("Player.Name", "BuyingTeam.Name", "SellingTeam.Name", "Fee", "IsOnLoan", "Date", "Player.Club.Name", "Player.Club.UniqueId")
                .List("Player.CareerStatsPerSeason", CareerRow(), CareerMax, CareerKey);
            var spec = new Spec().Value("CurrentGameDate");
            // The transfer lists judge as the manager (the "human" context), as on the game's own screen.
            spec.Lists.Insert(0, new ListSpec { Path = "GameCurrentManager", Key = "PastHuman", Item = new Spec { CaptureHuman = true }.Value("UniqueId"), MaxItems = 1 });
            return spec.Object(SeasonSpec.Team, new Spec()
                .Context("team", Spec.Self).Context("Year", year).Context("TransferType", 0).Context("human", Spec.Human)
                .List(SeasonSpec.TransfersIn, row, DealsMax)
                .List(SeasonSpec.TransfersOut, leaving, OutCareersMax), YearKey);
        }

        /// <summary>v5.23 career timeline: the game's own career milestones of the first team (the player profile's
        /// 커리어 › 이정표 screen: debut, first goal, transfers, honours, awards, each with its date) and the summary counts.
        /// PC check pending (12-04): the list sits behind CareerMilestones, which declares the MilestoneID and MilestoneClubList
        /// contexts; it is read once without them and once with both at 0 (all milestones, every club), and whichever answers
        /// is kept. The log line carries the list notes either way.</summary>
        private static Spec MilesSpec()
        {
            var row = new Spec().Value("MilestoneDate", "MilestoneString", "MilestoneSubstring", "MilestoneCategory", "MilestoneIsTransfer",
                "MilestoneClub.Team.Name", "MilestoneClub.Team.Club.UniqueId", "MilestoneSecondClub.Team.Name");
            Spec Miles() => new Spec()
                .List("MilestoneList", row, MilesMax, MileRowsKey)
                .List("MilestoneYearList", new Spec().Value("MilestoneYear").List("MilestoneList", row, MilesMax, MileRowsKey), MileYearsMax, MileYearsKey);
            var player = new Spec { PlayerPath = "" }.Value("Name")
                .Object("CareerMilestonesSummary", new Spec().Value("MilestoneHonoursCount", "MilestoneAwardCount", "MilestoneTransfersCount", "MilestoneTotalCount"), MileSumKey)
                .Object("CareerMilestones", Miles(), MilesKey)
                .Object("CareerMilestones", Miles().Context("MilestoneID", 0).Context("MilestoneClubList", 0), MilesCtxKey);
            return new Spec().Value("CurrentGameDate").List(SeasonSpec.Team + ".Players", player, MilesPlayersMax, MilesSquadKey);
        }

        private static string TakeMiles(GameRecord raw)
        {
            int withMiles = 0, rows = 0, withSum = 0;
            var squad = raw.Items(MilesSquadKey);
            foreach (var p in squad)
            {
                var player = PlayerOf(p, "Name");
                if (player == null) continue;
                var sum = p.Items(MileSumKey).FirstOrDefault();
                if (sum != null)
                {
                    player.honours = Int(sum.Get("MilestoneHonoursCount")); player.awards = Int(sum.Get("MilestoneAwardCount"));
                    player.moves = Int(sum.Get("MilestoneTransfersCount")); player.total = Int(sum.Get("MilestoneTotalCount"));
                    if (player.total != null || player.honours != null) withSum++;
                }
                var found = new List<Mile>();
                foreach (var key in new[] { MilesKey, MilesCtxKey })
                {
                    foreach (var holder in p.Items(key))
                    {
                        var list = holder.Items(MileRowsKey).Concat(holder.Items(MileYearsKey).SelectMany(y => y.Items(MileRowsKey)));
                        foreach (var m in list)
                        {
                            string text = T(m.Get("MilestoneString"));
                            if (text == null) continue;
                            var date = SeasonDataBuilder.Date(m.Get("MilestoneDate"));
                            found.Add(new Mile
                            {
                                d = date?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) ?? T(m.Get("MilestoneDate")),
                                cat = T(m.Get("MilestoneCategory")), text = text, sub = T(m.Get("MilestoneSubstring")),
                                club = T(m.Get("MilestoneClub.Team.Name")), clubId = TrophyPack.DatabaseId(m.Get("MilestoneClub.Team.Club.UniqueId")),
                                club2 = T(m.Get("MilestoneSecondClub.Team.Name")), tr = IsTrue(m.Get("MilestoneIsTransfer")),
                            });
                        }
                    }
                    if (found.Count > 0) break; // the first form that answers is the one kept
                }
                if (found.Count == 0) continue;
                player.miles = found.GroupBy(m => m.d + "|" + m.text + "|" + m.sub).Select(g => g.First())
                    .OrderBy(m => m.d ?? "", StringComparer.Ordinal).Take(MilesMax).ToList();
                withMiles++; rows += player.miles.Count;
            }
            _file.milesYear = _seasonYear;
            string notes = string.Join("; ", squad.Take(1).SelectMany(r => r.Items(MilesKey).Concat(r.Items(MilesCtxKey)).Prepend(r))
                .SelectMany(r => r.ListNotes.Select(n => n.Key + ": " + n.Value)).Take(4));
            return $"past milestones read: {squad.Count} players, {withMiles} with milestones ({rows} rows), {withSum} with a summary" + (notes.Length > 0 ? " (" + notes + ")" : "");
        }

        private static bool IsTrue(string raw) => raw != null && (raw.Equals("true", StringComparison.OrdinalIgnoreCase) || raw == "1");
        /// <summary>The history screen marks a loan in the fee column or the transfer info ("Loan", "임대", "(L)").</summary>
        internal static bool IsLoan(string raw) => raw != null && (raw.IndexOf("loan", StringComparison.OrdinalIgnoreCase) >= 0 || raw.Contains("임대") || raw.Contains("(L)"));

        /// <summary>The answer of <see cref="NextSpec"/>. Returns a line for the log.</summary>
        public static string Take(GameRecord raw, Action<string> warn)
        {
            lock (Gate)
            {
                var part = _inFlight;
                _inFlight = null;
                if (_file == null || part == null) return null;
                var took = DateTime.UtcNow - _started;
                if (part == "miles" && took > SlowLimit)
                {
                    // The milestones are the career timeline's extra: a slow answer turns only them off (this game session).
                    _milesOff = true;
                    warn?.Invoke($"Past records: the milestones read took {took.TotalSeconds:0.0}s; milestone reads are off until the game restarts.");
                }
                else if (took > SlowLimit && !_slowOff)
                {
                    // Never let backfilling the past slow 야고비 or the game: what was read is kept, the rest waits.
                    _slowOff = true;
                    warn?.Invoke($"Past records: the {part} read took {took.TotalSeconds:0.0}s; past reads are off until the game restarts.");
                }
                try
                {
                    string line = part == "squad" ? TakeSquad(raw) : part == "miles" ? TakeMiles(raw) : TakeYear(raw, int.Parse(part, CultureInfo.InvariantCulture));
                    _failures = 0;
                    _json = null;
                    Save(warn);
                    return line;
                }
                catch (Exception e)
                {
                    _failures++;
                    if (part == "miles" && ++_milesFailures >= 2) _milesOff = true;
                    return "past read " + part + " failed: " + e.Message;
                }
            }
        }

        /// <summary>Tests: pretend the read in flight started this long ago.</summary>
        internal static void StartedAgo(TimeSpan ago) { lock (Gate) _started = DateTime.UtcNow - ago; }
        internal static void ResetSlow() { lock (Gate) { _slowOff = false; _milesOff = false; _milesFailures = 0; } }

        /// <summary>The read could not start or came back empty-handed: try later.</summary>
        public static void Failed() { lock (Gate) { if (_inFlight == "miles" && ++_milesFailures >= 2) _milesOff = true; _inFlight = null; _failures++; } }
        /// <summary>The game got busy and the read was set aside: the same part again later (not a failure).</summary>
        public static void Cancelled() { lock (Gate) _inFlight = null; }

        private static string TakeSquad(GameRecord raw)
        {
            int careers = 0;
            var squad = raw.Items(SquadKey);
            foreach (var p in squad)
            {
                var player = PlayerOf(p, "Name");
                if (player == null) continue;
                if (Merge(player, p.Items(CareerKey))) careers++;
            }
            var jobs = new List<Job>();
            foreach (var j in raw.Items(ManagerKey).SelectMany(m => m.Items(JobKey)))
            {
                string season = T(j.Get("ManagerHistoryYear"));
                int y = YearOf(season);
                string club = T(j.Get("ManagerHistoryTeam.Name"));
                if (y < 1900 || club == null) continue;
                jobs.Add(new Job
                {
                    y = y, s = season, club = club,
                    clubId = TrophyPack.DatabaseId(j.Get("ManagerHistoryTeam.Club.UniqueId")),
                    div = T(j.Get("ManagerHistoryLeague.Name")), pos = T(j.Get("ManagerHistoryPosition")),
                    trophies = T(j.Get("ManagerHistoryTrophies")), awards = T(j.Get("ManagerHistoryAwards")),
                });
            }
            if (jobs.Count > 0) _file.jobs = jobs.GroupBy(j => j.y + "|" + j.club).Select(g => g.First()).OrderBy(j => j.y).ToList();
            var league = new List<League>();
            foreach (var l in raw.Items(LeagueKey))
            {
                string season = T(l.Get("YearSeasonString")) ?? T(l.Get("Year"));
                int y = YearOf(season ?? T(l.Get("Year")));
                if (y < 1900) continue;
                league.Add(new League
                {
                    y = y, s = season,
                    comp = T(l.Get("CompetitionLongName")) ?? T(l.Get("Competition.Name")) ?? T(l.Get("CompetitionShortName")),
                    pos = Int(l.Get("LeaguePosition")), teams = Int(l.Get("NumberOfTeams")), level = Int(l.Get("Level")),
                    fate = T(l.Get("LeagueFate")),
                });
            }
            if (league.Count > 0) _file.league = league.GroupBy(l => l.y).Select(g => g.First()).OrderBy(l => l.y).ToList();
            List<string> Names(string key) => raw.Items(key).Select(x => T(x.Get("Name")) ?? T(x.Get("Person.Name"))).Where(n => n != null).Distinct().Take(30).ToList();
            var legends = Names(LegendsKey); if (legends.Count > 0) _file.fmLegends = legends;
            var icons = Names(IconsKey); if (icons.Count > 0) _file.fmIcons = icons;
            _file.squadYear = _seasonYear;
            string notes = string.Join("; ", new[] { raw, raw.Items(ManagerKey).FirstOrDefault() }.Where(r => r != null)
                .SelectMany(r => r.ListNotes.Select(n => n.Key + ": " + n.Value)).Take(4));
            return $"past squad read: {squad.Count} players ({careers} with history), {jobs.Count} job seasons, {league.Count} league seasons, "
                + $"{legends.Count}+{icons.Count} club legends/icons" + (notes.Length > 0 ? " (" + notes + ")" : "");
        }

        private static string TakeYear(GameRecord raw, int year)
        {
            var root = raw.Items(YearKey).FirstOrDefault();
            int added = 0, careers = 0;
            if (root != null)
            {
                foreach (var (key, arrival) in new[] { (SeasonSpec.TransfersIn, true), (SeasonSpec.TransfersOut, false) })
                    foreach (var t in root.Items(key))
                    {
                        string name = T(t.Get("Player.Name"));
                        if (name == null) continue;
                        var deal = new Deal
                        {
                            y = year, name = name, arrival = arrival,
                            id = MatchLineups.ReadPersonId(t.Get(MatchLineups.PersonId)),
                            club = T(t.Get(arrival ? "SellingTeam.Name" : "BuyingTeam.Name")),
                            clubId = TrophyPack.DatabaseId(t.Get(arrival ? "SellingTeam.DatabaseId" : "BuyingTeam.DatabaseId")),
                            amount = SeasonDataBuilder.Number(t.Get("Fee")) ?? 0,
                            loan = SeasonDataBuilder.Bool(t.Get("IsOnLoan")),
                            date = SeasonDataBuilder.Date(t.Get("Date"))?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                            nowClub = T(t.Get("Player.Club.Name")), nowClubId = TrophyPack.DatabaseId(t.Get("Player.Club.UniqueId")),
                        };
                        // The game may answer an earlier "Year" with a later list: a deal is kept once, in its own season.
                        if (deal.date != null && YearOfDate(deal.date) is int dy && (dy < year - 1 || dy > year + 1)) continue;
                        if (_file.deals.Any(d => d.arrival == arrival && d.name == name && d.date == deal.date)) continue;
                        _file.deals.Add(deal);
                        added++;
                        if (!arrival && !deal.loan && PlayerOf(t, "Player.Name") is Player who && Merge(who, t.Items(CareerKey))) careers++;
                    }
            }
            _file.doneYears.Add(year);
            if (added > 0) _file.oldest = _file.oldest == 0 ? year : Math.Min(_file.oldest, year);
            // Two empty years in a row (before the club's first deal found): the save started there.
            else if (_file.doneYears.Contains(year + 1) && !_file.deals.Any(d => d.y == year + 1) && year < _seasonYear - 1) _file.endReached = true;
            if (_file.deals.Count > 1500) _file.deals = _file.deals.OrderByDescending(d => d.y).Take(1500).ToList();
            return $"past transfers {year}: {added} new deals, {careers} careers" + (root == null ? " (no answer)" : "");
        }

        private static Player PlayerOf(GameRecord p, string namePath)
        {
            string name = T(p.Get(namePath));
            if (name == null) return null;
            uint? id = MatchLineups.ReadPersonId(p.Get(MatchLineups.PersonId));
            string key = id?.ToString(CultureInfo.InvariantCulture) ?? "n:" + name;
            if (!_file.players.TryGetValue(key, out var player)) _file.players[key] = player = new Player { id = id, name = name };
            player.name = name;
            return player;
        }

        /// <summary>Keeps the player's seasons at this club (a newer read replaces the older one).</summary>
        private static bool Merge(Player player, List<GameRecord> rows)
        {
            var seasons = new List<Season>();
            var all = new List<Season>();
            foreach (var row in rows)
            {
                string season = T(row.Get("SeasonYearLong")) ?? T(row.Get("SeasonYear"));
                int y = YearOf(season ?? T(row.Get("SeasonYear")));
                if (y < 1900) continue;
                var s = new Season
                {
                    y = y, s = season, club = T(row.Get("Team.Name")) ?? T(row.Get("Name")),
                    clubId = TrophyPack.DatabaseId(row.Get("Team.Club.UniqueId")),
                    a = Apps(row.Get("Appearances")), g = Int(row.Get("Goals")) ?? 0,
                    x = Int(row.Get("SeasonStatLeagueOnly.Assists")) ?? 0,
                    r = SeasonDataBuilder.Number(row.Get("SeasonStatLeagueOnly.AverageRating")) is double r && r > 0 && r <= 10 ? Math.Round(r, 2) : null,
                    fee = T(row.Get("Fee")),
                };
                string info = T(row.Get("SeasonTransferInfo"));
                s.loan = IsLoan(info) || IsLoan(s.fee);
                all.Add(s);
                if (!Ours(s)) continue;
                seasons.Add(s);
            }
            if (rows.Count == 0) return false;
            // v5.23 career timeline: the whole history, one line per season and club (a loan stays its own line).
            player.all = all.GroupBy(s => s.y + "|" + (s.clubId?.ToString(CultureInfo.InvariantCulture) ?? s.club) + "|" + s.loan).Select(g => new Season
            {
                y = g.First().y, s = g.First().s, club = g.First().club, clubId = g.First().clubId, loan = g.First().loan,
                a = g.Sum(x => x.a), g = g.Sum(x => x.g), x = g.Sum(x => x.x),
                r = g.Where(x => x.r != null && x.a > 0).Sum(x => x.a) is int ra && ra > 0 ? Math.Round(g.Where(x => x.r != null && x.a > 0).Sum(x => x.r.Value * x.a) / ra, 2) : g.First().r,
                fee = g.Select(x => x.fee).FirstOrDefault(f => f != null),
            }).OrderBy(s => s.y).Take(CareerMax).ToList();
            player.seasons = seasons.GroupBy(s => s.y).Select(g => new Season
            {
                // A season split by a loan or a youth team: one line at the club.
                y = g.Key, s = g.First().s, club = g.First().club, clubId = g.First().clubId,
                a = g.Sum(x => x.a), g = g.Sum(x => x.g), x = g.Sum(x => x.x),
                r = g.Where(x => x.r != null && x.a > 0).Sum(x => x.a) is int ra && ra > 0 ? Math.Round(g.Where(x => x.r != null && x.a > 0).Sum(x => x.r.Value * x.a) / ra, 2) : g.First().r,
                fee = g.Select(x => x.fee).FirstOrDefault(f => f != null),
            }).OrderBy(s => s.y).ToList();
            return true;
        }

        private static bool Ours(Season s) =>
            _file.clubId != null && s.clubId != null ? s.clubId == _file.clubId
            : s.club != null && _file.club != null && (s.club == _file.club || s.club.StartsWith(_file.club + " ", StringComparison.Ordinal));

        // ── For the dashboard ──────────────────────────────────────────────

        /// <summary>Compact JSON for the dashboard ("past"), or null when nothing was read yet.</summary>
        public static string Json
        {
            get
            {
                lock (Gate)
                {
                    if (_file == null) return null;
                    if (_json != null) return _json;
                    var f = _file;
                    bool any = f.jobs.Count > 0 || f.league.Count > 0 || f.deals.Count > 0 || f.players.Values.Any(p => p.seasons.Count > 0);
                    if (!any) return null;
                    var o = new Dictionary<string, object>
                    {
                        ["club"] = f.club, ["season"] = _season, ["oldest"] = f.oldest > 0 ? f.oldest : null, ["complete"] = f.endReached || NextPart() == null,
                        ["years"] = f.doneYears.Count,
                        ["jobs"] = f.jobs, ["league"] = f.league,
                        ["players"] = f.players.Values.Where(p => p.seasons.Any(s => s.y < _seasonYear) || p.all.Count > 0 || p.miles.Count > 0)
                            .Select(p => new
                            {
                                p.id, p.name, s = p.seasons.Where(s => s.y < _seasonYear).Select(s => new object[] { s.s ?? s.y.ToString(CultureInfo.InvariantCulture), s.y, s.a, s.g, s.x, s.r }),
                                // v5.23 career timeline: every club's seasons [label, year, club, clubId, apps, goals, assists, rating, fee, loan],
                                // the game's dated milestones [date, category, text, detail, club, second club, transfer] and the summary counts.
                                c = p.all.Count > 0 ? p.all.Select(s => new object[] { s.s ?? s.y.ToString(CultureInfo.InvariantCulture), s.y, s.club, s.clubId, s.a, s.g, s.x, s.r, s.fee, s.loan ? 1 : 0 }) : null,
                                m = p.miles.Count > 0 ? p.miles.Select(m => new object[] { m.d, m.cat, m.text, m.sub, m.club, m.club2, m.tr ? 1 : 0 }) : null,
                                h = p.total != null || p.honours != null ? new int?[] { p.honours, p.awards, p.moves, p.total } : null,
                            })
                            .Take(400).ToList(),
                        ["deals"] = f.deals.OrderByDescending(d => d.y).ThenByDescending(d => d.date ?? "").Take(600).ToList(),
                        ["fmLegends"] = f.fmLegends, ["fmIcons"] = f.fmIcons,
                    };
                    return _json = JsonSerializer.Serialize(o, Options);
                }
            }
        }

        // ── Parsing helpers ─────────────────────────────────────────────────

        private static string T(string raw) => SeasonDataBuilder.Text(raw);
        private static int? Int(string raw) => SeasonDataBuilder.Number(raw) is double v ? (int?)Math.Round(v) : FirstInt(raw);
        private static int? FirstInt(string raw)
        {
            if (raw == null) return null;
            var m = Regex.Match(raw, @"-?\d+");
            return m.Success && int.TryParse(m.Value, NumberStyles.Integer, CultureInfo.InvariantCulture, out var n) ? n : null;
        }
        /// <summary>Appearances as the history screen writes them: "34", or "30 (4)" for starts and substitute appearances.</summary>
        public static int Apps(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return 0;
            if (SeasonDataBuilder.Number(raw) is double v) return (int)Math.Round(v);
            var m = Regex.Matches(raw, @"\d+");
            return m.Take(2).Sum(x => int.Parse(x.Value, CultureInfo.InvariantCulture));
        }
        public static int YearOf(string season) =>
            season != null && Regex.Match(season, @"(18|19|20|21)\d\d") is { Success: true } m ? int.Parse(m.Value, CultureInfo.InvariantCulture) : 0;
        private static int? YearOfDate(string date) => date != null && date.Length >= 7 && int.TryParse(date.Substring(0, 4), out var y)
            // A season from July: deals of January–June belong to the season that started the year before.
            ? (int.TryParse(date.Substring(5, 2), out var mo) && mo < 7 ? y - 1 : y) : null;

        /// <summary>2: the jobs come from the manager's JobHistory (season rows with the league position); v1 read the
        /// history timeline (events, no position), so a v1 file reads its squad part again.</summary>
        internal const int FileVersion = 3;
        private static FileData Load(string path, Action<string> warn)
        {
            if (!File.Exists(path)) return null;
            try
            {
                var f = JsonSerializer.Deserialize<FileData>(File.ReadAllText(path), Options);
                // v2 → the jobs were the history timeline: read again. v3 → the squad again for every club's seasons (career timeline).
                if (f != null && f.v < FileVersion) { if (f.v < 2) f.jobs = new List<Job>(); f.v = FileVersion; f.squadYear = 0; }
                return f;
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException || e is JsonException)
            {
                warn?.Invoke("Past records could not be read: " + e.Message);
                return null;
            }
        }

        private static void Save(Action<string> warn)
        {
            if (_path == null || _file == null) return;
            DiskWrites.Demand("past records");
            string temp = _path + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(_path));
                File.WriteAllText(temp, JsonSerializer.Serialize(_file, Options));
                File.Move(temp, _path, overwrite: true);
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException) { warn?.Invoke("Past records could not be saved: " + e.Message); }
            finally { try { File.Delete(temp); } catch (Exception) { } }
        }
    }
}

namespace SeasonReview
{
    /// <summary>
    /// v5.20: 커리어 아카이브. A community idea: load the career's older saves one by one, let 야고비 write each season's
    /// review, and the newest save then shows the whole past. The season files are already keyed by career name, career
    /// start, club and season (never by the save file), so an older save of the same career writes into the same archive.
    /// This keeps track of the newest season 야고비 has seen in a career: a save of an older season is an archive visit.
    /// Then 야고비 only records: no achievement toasts, no badges in the archived season, no Y코인 (the dashboard stops
    /// paying), no past-record reads, and a season 야고비 already archived live is never overwritten by it.
    /// </summary>
    internal static class CareerArchive
    {
        public const string Folder = "career-latest";
        internal sealed class Latest { public int year { get; set; } public string season { get; set; } }
        private static readonly object Gate = new();
        private static readonly Dictionary<string, Latest> Cache = new(StringComparer.Ordinal);

        /// <summary>True when the season read is older than the newest season of this career seen so far.
        /// Notes a newer season as the newest. Never throws.</summary>
        public static bool Check(string directory, SeasonData d, Action<string> warn)
        {
            try
            {
                if (d?.Season == null) return false;
                int year = PastRecords.YearOf(d.Season);
                if (year < 1900) return false;
                // arch-club-v1 (PC 12-05: a NEW career with the same manager name and FM's default start date opened as a
                // "과거 세이브" of another career, so it never earned Y코인 or achievements): the newest season is kept per club.
                // An older save of the same club is still an archive visit; another club's save starts its own line.
                if (string.IsNullOrEmpty(d.Club)) return false;
                var path = SeasonHistory.FilePath(directory, Folder, d.Career, d.CareerStart, d.Club, "*");
                if (path == null) return false;
                lock (Gate)
                {
                    if (!Cache.TryGetValue(path, out var latest))
                    {
                        latest = null;
                        try { if (File.Exists(path)) latest = JsonSerializer.Deserialize<Latest>(File.ReadAllText(path)); }
                        catch (Exception e) when (e is IOException || e is UnauthorizedAccessException || e is JsonException) { }
                        Cache[path] = latest;
                    }
                    if (latest == null || year > latest.year)
                    {
                        Cache[path] = latest = new Latest { year = year, season = d.Season };
                        Write(path, latest, warn);
                    }
                    d.LatestSeason = latest.season;
                    return year < latest.year;
                }
            }
            catch (Exception e) { warn?.Invoke("Career archive check: " + e.Message); return false; }
        }

        private static void Write(string path, Latest latest, Action<string> warn)
        {
            DiskWrites.Demand("career archive");
            string temp = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(path));
                File.WriteAllText(temp, JsonSerializer.Serialize(latest));
                File.Move(temp, path, overwrite: true);
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException) { warn?.Invoke("Career archive could not be saved: " + e.Message); }
            finally { try { File.Delete(temp); } catch (Exception) { } }
        }
    }
}
