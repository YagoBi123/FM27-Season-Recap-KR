using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>The club's league position on one game day.</summary>
    internal sealed class PositionPoint
    {
        public DateTime Date { get; set; }
        public int Position { get; set; }
    }

    internal sealed class PositionLog
    {
        public List<PositionPoint> Points { get; set; }
        [System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)]
        public MidRecap.Card Mid { get; set; }
    }

    /// <summary>One player's season, kept for the next season's comparison.</summary>
    internal sealed class PlayerSnapshot
    {
        public uint? PersonId { get; set; }
        public string Name { get; set; }
        public int Age { get; set; }
        public int Appearances { get; set; }
        public int Goals { get; set; }
        public int Assists { get; set; }
        public int Minutes { get; set; }
        public double AverageRating { get; set; }
        /// <summary>The player-card rating of that season (from the attributes), when it was known.</summary>
        public int? CardOverall { get; set; }
    }

    internal sealed class PlayerSnapshotFile
    {
        public List<PlayerSnapshot> Players { get; set; }
    }

    /// <summary>One finished season of the manager's career, at whichever club.</summary>
    internal sealed class JournalEntry
    {
        public string Season { get; set; }
        public string Club { get; set; }
        /// <summary>The club's id, for its logo in the trophy room; null before v4.16.</summary>
        public uint? ClubId { get; set; }
        public string Division { get; set; }
        public int? Position { get; set; }
        public int? Teams { get; set; }
        /// <summary>The club's league zone at the end: champion, europe, up, playoff, down or null.</summary>
        public string Zone { get; set; }
        public bool Champion { get; set; }
        public List<string> Titles { get; set; }
        /// <summary>The game's id of each title's competition (for its trophy picture); null before v4.17.2.</summary>
        public Dictionary<string, uint> TitleIds { get; set; }
        public int? BadgeScore { get; set; }
        public int? ManagerScore { get; set; }
        /// <summary>League wins; null before v0.9.9.</summary>
        public int? Won { get; set; }
        // League record, the season's player, keywords and achievements; null before v2.0.
        public int? Played { get; set; }
        public int? Drawn { get; set; }
        public int? Lost { get; set; }
        public int? GoalsFor { get; set; }
        public int? GoalsAgainst { get; set; }
        public int? Points { get; set; }
        public string Mvp { get; set; }
        public List<string> Keywords { get; set; }
        /// <summary>Id of the season's strongest achievement.</summary>
        public string BestBadge { get; set; }
        public int? Legends { get; set; }
        public int? Golds { get; set; }
        /// <summary>club-ledger-v1 (12-12): the club's size at the end of the season — average home crowd, balance and
        /// weekly wage bill — for the 구단 살림 연표; null before 6.0.13.</summary>
        public int? Crowd { get; set; }
        public double? BalanceEnd { get; set; }
        public double? WeeklyWages { get; set; }
        /// <summary>v5.20 (#34): copied in from a linked save name (in memory only).</summary>
        [System.Text.Json.Serialization.JsonIgnore] public bool Imported { get; set; }
    }

    /// <summary>An achievement set as a goal for the next season, with the tier to reach (0 bronze … 3 legend).</summary>
    /// <summary>A player in the season's team of the season (FUT cards).</summary>
    internal sealed class TotsEntry
    {
        public string Name { get; set; }
        public uint? PersonId { get; set; }
        public string Position { get; set; }
        public int Overall { get; set; }
        public string Kind { get; set; }
    }

    internal sealed class ChallengeEntry
    {
        public string Id { get; set; }
        public int Tier { get; set; }
    }

    internal sealed class JournalFile
    {
        public List<JournalEntry> Seasons { get; set; }
    }

    /// <summary>One finished season of a career, kept for the season-to-season comparison.</summary>
    internal sealed class SeasonSnapshot
    {
        public string Season { get; set; }
        public string Division { get; set; }
        public int? Position { get; set; }
        public int? Teams { get; set; }
        public int Played { get; set; }
        public int Won { get; set; }
        public int Drawn { get; set; }
        public int Lost { get; set; }
        public int GoalsFor { get; set; }
        public int GoalsAgainst { get; set; }
        public int Points { get; set; }
        /// <summary>Cumulative league points after each league match.</summary>
        public List<int> PointsByMatch { get; set; }
        [System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)]
        public MidRecap.Card Mid { get; set; }
        public int? ManagerScore { get; set; }
        public string ManagerGrade { get; set; }
        public List<string> Titles { get; set; }
        /// <summary>Achievement ids earned that season; null in files written before v0.8.3.</summary>
        public List<string> Badges { get; set; }
        /// <summary>Achievement id → tier (0 bronze … 3 legend); null before v0.8.4.</summary>
        public Dictionary<string, int> BadgeTiers { get; set; }
        // Club record inputs; null in files written before v0.8.4.
        public int? WinRun { get; set; }
        public int? UnbeatenRun { get; set; }
        public int? CleanSheets { get; set; }
        public int? TopScorerGoals { get; set; }
        public string TopScorer { get; set; }
        public int? BiggestWinMargin { get; set; }
        // For the career chronicle; null before v0.8.6.
        public string Mvp { get; set; }
        public double? MvpRating { get; set; }
        public int? BadgeScore { get; set; }
        /// <summary>The goals set for the next season; null before v0.9.9.</summary>
        public List<ChallengeEntry> Challenges { get; set; }
        /// <summary>Competitive record against each opponent: played, won, drawn, lost, scored, conceded; null before v1.0.1.</summary>
        public Dictionary<string, int[]> Opponents { get; set; }
        /// <summary>recap-crest-past-v1: club id of each opponent above, for its crest in later seasons; null before 6.0.8.</summary>
        public Dictionary<string, uint> TeamIds { get; set; }
        // Home record, team style, squad ages, signings; null before v2.1.
        public int? HomePlayed { get; set; }
        public int? HomeWon { get; set; }
        public int? HomeDrawn { get; set; }
        /// <summary>tile-vs-v1: average home league crowd; null before 6.0.10.</summary>
        public int? Attendance { get; set; }
        public int? HomeLost { get; set; }
        public int? HomeFor { get; set; }
        public int? HomeAgainst { get; set; }
        public int? AwayPoints { get; set; }
        // Away record; null before v3.8.
        public int? AwayPlayed { get; set; }
        public int? AwayWon { get; set; }
        public int? AwayDrawn { get; set; }
        public int? AwayLost { get; set; }
        public string Style { get; set; }
        public string ManagerType { get; set; }
        public List<TotsEntry> Tots { get; set; }
        public int? JinxDay { get; set; }
        public double? U23Share { get; set; }
        public double? Over30Share { get; set; }
        public double? AverageAge { get; set; }
        public List<SigningEntry> Signings { get; set; }
        /// <summary>Signings judged a big success that season.</summary>
        public int? BigHits { get; set; }
        public string TopRated { get; set; }
    }

    /// <summary>A permanent signing, remembered to follow the player in later seasons.</summary>
    internal sealed class SigningEntry
    {
        public string Name { get; set; }
        public uint? PersonId { get; set; }
        public double Fee { get; set; }
        public string From { get; set; }
    }

    /// <summary>
    /// Small files beside the reports that remember what a single read cannot see: the league
    /// position on each game day of the season (for the season chart) and the squad's
    /// statistics of the last final review (for next season's player comparison). One file per
    /// career, club and season. Reading never throws; a failed write is only logged.
    /// </summary>
    internal static class SeasonHistory
    {
        public const string PositionFolder = "position-history";
        public const string PlayerFolder = "player-history";
        public const string SeasonFolder = "season-history";
        public const string JournalFolder = "career-journal";
        /// <summary>season-vault-v1 (jacob 12-23 "장기간 하는 사람들은 12시즌 넘어가면"): how far back a career is looked for, not how much
        /// is kept. It was 12, so a long career's older seasons (all still on disk) went out of sight in the recap.</summary>
        private const int MaxPastSeasons = 80;
        private const int MaxPositionPoints = 500;

        public static string FilePath(string directory, string folder, string career, string careerStart, string club, string season)
        {
            if (string.IsNullOrEmpty(directory) || career == null || careerStart == null || club == null || season == null)
                return null;
            var identity = JsonSerializer.Serialize(new[] { career, careerStart, club, season });
            var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(identity)));
            return Path.Combine(directory, folder, hash + ".json");
        }

        // ── League positions ───────────────────────────────────────────────

        /// <summary>Stores the position for the game day; a later reading of the same day replaces it.</summary>
        /// <returns>True when the file was written.</returns>
        public static bool RecordPosition(string directory, string career, string careerStart, string club, string season,
            DateTime date, int position, Action<string> warn)
        {
            if (position <= 0) return false;
            var path = FilePath(directory, PositionFolder, career, careerStart, club, season);
            if (path == null) return false;

            var points = ReadPositionFile(path, warn, out var readError, out var mid);
            if (!MayWriteOver(path, readError, warn)) return false;   // safe-keep-v1: the next reading tries again
            var day = date.Date;
            var existing = points.FirstOrDefault(point => point.Date.Date == day);
            if (existing != null && existing.Position == position) return false;
            if (existing != null) existing.Position = position;
            else points.Add(new PositionPoint { Date = day, Position = position });

            points = points.OrderBy(point => point.Date).ToList();
            if (points.Count > MaxPositionPoints) points = points.Skip(points.Count - MaxPositionPoints).ToList();
            return WriteJson(path, new PositionLog { Points = points, Mid = mid }, "league position history", warn);
        }

        // The panel is read-only. Hand off just the small card, never a SeasonData or a UI object.
        private sealed record PendingCard(string Career, string Start, string Club, string Season, MidRecap.Card Card);
        private static PendingCard _pendingCard;
        internal static bool CardWaiting => _pendingCard != null;
        internal static void RememberCard(SeasonData d, MidRecap.Card card)
        {
            if (d.ArchiveMode || d.SeasonComplete || card.Played < MidRecap.MinPlayed || string.IsNullOrWhiteSpace(d.Division) ||
                string.IsNullOrWhiteSpace(d.Club) || d.Career == null || d.CareerStart == null || d.Season == null) return;
            _pendingCard = new PendingCard(d.Career, d.CareerStart, d.Club, d.Season, card);
        }

        internal static void FlushCard(string directory, Action<string> warn)
        {
            var job = _pendingCard;
            if (job == null || DiskWrites.Forbidden) return;
            _pendingCard = null;
            var path = FilePath(directory, PositionFolder, job.Career, job.Start, job.Club, job.Season);
            if (path == null) return;
            var points = ReadPositionFile(path, warn, out var error, out var old);
            if (error != null || old?.Played == job.Card.Played && old.Division == job.Card.Division &&
                old.Ranks?.Count >= job.Card.Ranks.Count) return;
            WriteJson(path, new PositionLog { Points = points, Mid = job.Card }, "mid-season card", warn);
        }


        public static void ReadPositions(SeasonData data, string directory, Action<string> warn)
        {
            var path = FilePath(directory, PositionFolder, data.Career, data.CareerStart, data.Club, data.Season);
            if (path == null) return;
            data.PositionHistory = ReadPositionFile(path, warn, out _, out _).OrderBy(point => point.Date).ToList();
        }

        private static List<PositionPoint> ReadPositionFile(string path, Action<string> warn, out Exception readError, out MidRecap.Card mid)
        {
            mid = null;
            readError = null;
            if (!File.Exists(path)) return new List<PositionPoint>();
            try
            {
                using var stream = File.OpenRead(path);
                var log = JsonSerializer.Deserialize<PositionLog>(stream);
                mid = log?.Mid;
                return (log?.Points ?? new List<PositionPoint>()).Where(point => point != null && point.Position > 0).ToList();
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException || e is JsonException)
            {
                readError = e;
                warn($"League position history could not be read: {e.Message}");
                return new List<PositionPoint>();
            }
        }

        // ── Player statistics ──────────────────────────────────────────────

        /// <returns>False only when there was something to save and it could not be written.</returns>
        public static bool SavePlayers(SeasonData data, string directory, Action<string> warn)
        {
            if (!data.SeasonComplete || data.Unavailable.Contains("players")) return true;
            var path = FilePath(directory, PlayerFolder, data.Career, data.CareerStart, data.Club, data.Season);
            if (path == null) return true;
            if (data.ArchiveMode && File.Exists(path)) return true; // v5.20: never over what 야고비 saved live
            var players = data.Squad.Where(p => p.Appearances > 0).Select(p => new PlayerSnapshot
            {
                PersonId = p.PersonId,
                Name = p.Name,
                Age = p.Age,
                Appearances = p.Appearances,
                Goals = p.Goals,
                Assists = p.Assists,
                Minutes = p.Minutes,
                AverageRating = p.AverageRating,
                CardOverall = p.CardOverall,
            }).ToList();
            if (players.Count == 0) return true;
            return WriteJson(path, new PlayerSnapshotFile { Players = players }, "season player history", warn);
        }

        public static void ReadPreviousPlayers(SeasonData data, string directory, Action<string> warn)
        {
            var path = FilePath(directory, PlayerFolder, data.Career, data.CareerStart, data.Club,
                FinanceHistory.PreviousSeason(data.Season));
            if (path == null || !File.Exists(path)) return;
            try
            {
                using var stream = File.OpenRead(path);
                var file = JsonSerializer.Deserialize<PlayerSnapshotFile>(stream);
                var players = file?.Players?.Where(p => p != null && !string.IsNullOrWhiteSpace(p.Name)).ToList();
                if (players != null && players.Count > 0) data.PreviousPlayers = players;
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException || e is JsonException)
            {
                warn($"Prior season player statistics could not be read: {e.Message}");
            }
        }

        /// <summary>Squad statistics of every earlier recorded season of this career at this club, newest first.</summary>
        public static void ReadPlayerHistory(SeasonData data, string directory, Action<string> warn)
        {
            var seasons = new List<(string Season, List<PlayerSnapshot> Players)>();
            string season = data.Season;
            for (int i = 0; i < MaxPastSeasons; i++)
            {
                season = FinanceHistory.PreviousSeason(season);
                if (season == null) break;
                var path = FilePath(directory, PlayerFolder, data.Career, data.CareerStart, data.Club, season);
                if (path == null) break;
                if (!File.Exists(path)) continue;
                try
                {
                    using var stream = File.OpenRead(path);
                    var file = JsonSerializer.Deserialize<PlayerSnapshotFile>(stream);
                    var players = file?.Players?.Where(p => p != null && !string.IsNullOrWhiteSpace(p.Name)).ToList();
                    if (players != null && players.Count > 0) seasons.Add((season, players));
                }
                catch (Exception e) when (e is IOException || e is UnauthorizedAccessException || e is JsonException)
                {
                    warn($"Player statistics of {season} could not be read: {e.Message}");
                }
            }
            data.PastPlayers = seasons;
        }

        // ── Season summaries ───────────────────────────────────────────────

        private static Dictionary<string, uint> OpponentIds(SeasonData data)
        {
            var ids = new Dictionary<string, uint>(StringComparer.Ordinal);
            foreach (var m in data.Matches)
                if (m.Opponent != null && !ids.ContainsKey(m.Opponent) && (data.TeamIds.TryGetValue(m.Opponent, out var id) || ClubIdBook.TryGet(m.Opponent, out id)))
                    ids[m.Opponent] = id;
            return ids.Count > 0 ? ids : null;
        }

        public static SeasonSnapshot Snapshot(SeasonData data)
        {
            var league = data.Matches.Where(m => m.League && !m.Friendly).ToList();
            var cumulative = new List<int>();
            int points = 0;
            foreach (var m in league)
            {
                points += m.Outcome == 'W' ? 3 : m.Outcome == 'D' ? 1 : 0;
                cumulative.Add(points);
            }
            var total = data.Total ?? new LeagueRecord();
            var score = ManagerRating.Compute(data);
            var home = league.Where(m => m.Home).ToList();
            var aged = data.Squad.Where(p => p.Age > 0 && p.Minutes > 0).ToList();
            double minutes = aged.Sum(p => (double)p.Minutes);
            return new SeasonSnapshot
            {
                Season = data.Season,
                Division = data.Division,
                Position = data.LeaguePosition,
                Teams = data.LeagueSize,
                Played = total.Played,
                Won = total.Won,
                Drawn = total.Drawn,
                Lost = total.Lost,
                GoalsFor = total.GoalsFor,
                GoalsAgainst = total.GoalsAgainst,
                Points = data.PointsFromTable ?? total.Points,
                PointsByMatch = cumulative,
                ManagerScore = score.Total,
                ManagerGrade = score.Grade,
                Titles = data.ConfirmedTitles.OrderBy(title => title, StringComparer.Ordinal).ToList(),
                Badges = data.EarnedBadges.Keys.OrderBy(id => id, StringComparer.Ordinal).ToList(),
                BadgeTiers = new Dictionary<string, int>(data.EarnedBadges, StringComparer.Ordinal),
                WinRun = data.LongestWinningRun,
                UnbeatenRun = data.LongestUnbeatenRun,
                CleanSheets = league.Count(m => m.GoalsAgainst == 0),
                TopScorerGoals = data.Squad.Select(p => p.Goals).DefaultIfEmpty(0).Max(),
                TopScorer = data.Squad.OrderByDescending(p => p.Goals).FirstOrDefault()?.Name,
                BiggestWinMargin = data.BiggestWin is { } win ? win.GoalsFor - win.GoalsAgainst : 0,
                Mvp = data.PlayerOfTheSeason?.Name,
                MvpRating = data.PlayerOfTheSeason?.AverageRating,
                BadgeScore = data.BadgeScore,
                Challenges = data.NextChallenges.Select(c => new ChallengeEntry { Id = c.Id, Tier = c.Tier }).ToList(),
                Opponents = OpponentRecords(data.Matches),
                TeamIds = OpponentIds(data),
                HomePlayed = home.Count,
                HomeWon = home.Count(m => m.Outcome == 'W'),
                HomeDrawn = home.Count(m => m.Outcome == 'D'),
                Attendance = data.HomeCrowd is double crowd && crowd > 0 ? (int)Math.Round(crowd) : (int?)null,
                HomeLost = home.Count(m => m.Outcome == 'L'),
                HomeFor = home.Sum(m => m.GoalsFor),
                HomeAgainst = home.Sum(m => m.GoalsAgainst),
                AwayPoints = league.Where(m => !m.Home).Sum(m => m.Outcome == 'W' ? 3 : m.Outcome == 'D' ? 1 : 0),
                AwayPlayed = league.Count(m => !m.Home),
                AwayWon = league.Count(m => !m.Home && m.Outcome == 'W'),
                AwayDrawn = league.Count(m => !m.Home && m.Outcome == 'D'),
                AwayLost = league.Count(m => !m.Home && m.Outcome == 'L'),
                Style = data.StyleCode,
                ManagerType = data.ManagerType,
                Tots = data.Tots.Count > 0 ? data.Tots.ToList() : null,
                JinxDay = data.JinxDay,
                U23Share = minutes > 0 ? aged.Where(p => p.Age <= 23).Sum(p => (double)p.Minutes) / minutes : (double?)null,
                Over30Share = minutes > 0 ? aged.Where(p => p.Age >= 30).Sum(p => (double)p.Minutes) / minutes : (double?)null,
                AverageAge = minutes > 0 ? aged.Sum(p => (double)p.Age * p.Minutes) / minutes : (double?)null,
                Signings = data.Arrivals.Where(t => !t.Loan && !string.IsNullOrWhiteSpace(t.Player))
                    .Select(t => new SigningEntry { Name = t.Player, PersonId = t.PersonId, Fee = t.Fee, From = t.OtherClub }).ToList(),
                BigHits = data.BigHits,
                TopRated = data.Squad.Where(p => p.Appearances >= 10 && p.AverageRating > 0).OrderByDescending(p => p.AverageRating).FirstOrDefault()?.Name,
            };
        }

        /// <summary>Competitive matches grouped by opponent: played, won, drawn, lost, scored, conceded.</summary>
        public static Dictionary<string, int[]> OpponentRecords(IEnumerable<MatchResult> matches)
        {
            var result = new Dictionary<string, int[]>(StringComparer.Ordinal);
            foreach (var m in matches)
            {
                if (m.Friendly || string.IsNullOrWhiteSpace(m.Opponent)) continue;
                if (!result.TryGetValue(m.Opponent, out var row)) result[m.Opponent] = row = new int[6];
                row[0]++;
                if (m.Outcome == 'W') row[1]++;
                else if (m.Outcome == 'D') row[2]++;
                else row[3]++;
                row[4] += m.GoalsFor;
                row[5] += m.GoalsAgainst;
            }
            return result;
        }

        /// <returns>False only when there was something to save and it could not be written.</returns>
        public static bool SaveSeason(SeasonData data, string directory, Action<string> warn)
        {
            if (!data.SeasonComplete || data.Total == null) return true;
            var path = FilePath(directory, SeasonFolder, data.Career, data.CareerStart, data.Club, data.Season);
            if (path == null) return true;
            // v5.20: an older save only fills a gap in the archive, and its badges are not kept (no achievements from it).
            if (data.ArchiveMode && File.Exists(path)) return true;
            // safe-keep-v1: the journal first. When it has to wait, the season file is not there yet, so an older save's visit
            // is not taken for done either.
            if (!SaveJournal(data, directory, warn)) return false;
            var snapshot = Snapshot(data);
            var positions = FilePath(directory, PositionFolder, data.Career, data.CareerStart, data.Club, data.Season);
            ReadPositionFile(positions, warn, out _, out var mid);
            if (mid != null && mid.Division == data.Division && mid.Played <= snapshot.Played) snapshot.Mid = mid;
            if (snapshot.Mid == null && File.Exists(path))
            {
                try
                {
                    using var previous = File.OpenRead(path);
                    var saved = JsonSerializer.Deserialize<SeasonSnapshot>(previous)?.Mid;
                    if (saved?.Division == data.Division && saved?.Played <= snapshot.Played) snapshot.Mid = saved;
                }
                catch (Exception e) when (e is IOException || e is UnauthorizedAccessException || e is JsonException)
                { warn($"Previous mid-season card could not be read: {e.Message}"); return false; }
            }
            if (data.ArchiveMode) { snapshot.Badges = null; snapshot.BadgeTiers = null; }
            return WriteJson(path, snapshot, "season summary history", warn);
        }

        // ── Career journal: every club the manager has had in this career ──

        private static string JournalPath(string directory, SeasonData data) =>
            FilePath(directory, JournalFolder, data.Career, data.CareerStart, "*", "*");

        /// <summary>The club's own league zone (champion, europe, up, playoff, down) from the final table, or null.</summary>
        public static string OwnZone(SeasonData data)
        {
            if (data.Club != null && data.TeamZones.TryGetValue(data.Club, out var zone)) return zone;
            if (data.ClubLongName != null && data.TeamZones.TryGetValue(data.ClubLongName, out var longZone)) return longZone;
            return null;
        }

        /// <summary>safe-keep-v1: a record book that is there but could not be read must never be written over with what little is
        /// known now. One that no longer holds readable JSON is renamed and kept next to the new one; one that is only locked or
        /// refused at the moment is left alone (false: do not write, try again later).</summary>
        private static bool MayWriteOver(string path, Exception readError, Action<string> warn)
        {
            if (readError == null) return true;
            if (readError is not JsonException) return false;
            DiskWrites.Demand("record book");
            try
            {
                string aside = path + ".broken-" + DateTime.Now.ToString("yyyyMMdd-HHmmss-fff", System.Globalization.CultureInfo.InvariantCulture);
                File.Move(path, aside);
                warn("A record book could not be understood; it was kept as " + Path.GetFileName(aside) + " and a new one starts.");
                return true;
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException)
            {
                warn($"A broken record book could not be set aside; nothing is written: {e.Message}");
                return false;
            }
        }

        private static List<JournalEntry> ReadJournalFile(string path, Action<string> warn) => ReadJournalFile(path, warn, out _);

        private static List<JournalEntry> ReadJournalFile(string path, Action<string> warn, out Exception readError)
        {
            readError = null;
            if (path == null || !File.Exists(path)) return new List<JournalEntry>();
            try
            {
                using var stream = File.OpenRead(path);
                return JsonSerializer.Deserialize<JournalFile>(stream)?.Seasons?.Where(s => s != null && s.Season != null && s.Club != null).ToList()
                    ?? new List<JournalEntry>();
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException || e is JsonException)
            {
                readError = e;
                warn($"The career journal could not be read: {e.Message}");
                return new List<JournalEntry>();
            }
        }

        /// <summary>v5.20 (#34): a journal's lines, for copying them into a linked career.</summary>
        internal static List<JournalEntry> ReadJournalLines(string path, Action<string> warn) => ReadJournalFile(path, warn);

        /// <summary>v5.20 (#34): adds the lines whose season and club the journal does not have yet (never over a line).</summary>
        internal static void MergeJournalLines(string path, List<JournalEntry> lines, Action<string> warn)
        {
            if (path == null || lines == null || lines.Count == 0) return;
            var seasons = ReadJournalFile(path, warn, out var readError);
            if (!MayWriteOver(path, readError, warn)) return;
            int before = seasons.Count;
            foreach (var line in lines)
                if (line?.Season != null && line.Club != null && !seasons.Any(s => s.Season == line.Season && s.Club == line.Club)) seasons.Add(line);
            if (seasons.Count == before) return;
            seasons.Sort((a, b) => string.CompareOrdinal(a.Season, b.Season));
            WriteJson(path, new JournalFile { Seasons = seasons }, "career journal", warn);
        }

        /// <summary>Adds or replaces this season's line in the career journal.</summary>
        private static bool SaveJournal(SeasonData data, string directory, Action<string> warn)
        {
            var path = JournalPath(directory, data);
            if (path == null) return true;
            var seasons = ReadJournalFile(path, warn, out var readError);
            if (!MayWriteOver(path, readError, warn)) return false;
            if (data.ArchiveMode && seasons.Any(s => s.Season == data.Season && s.Club == data.Club)) return true;
            seasons.RemoveAll(s => s.Season == data.Season && s.Club == data.Club);
            seasons.Add(new JournalEntry
            {
                Season = data.Season,
                Club = data.Club,
                ClubId = data.ClubArtworkId ?? TrophyPack.KnownClubId(data.ClubLongName) ?? TrophyPack.KnownClubId(data.Club),
                Division = data.Division,
                Position = data.LeaguePosition,
                Teams = data.LeagueSize,
                Zone = OwnZone(data),
                Champion = data.Division != null && data.ConfirmedTitles.Contains(data.Division),
                Titles = data.ConfirmedTitles.OrderBy(t => t, StringComparer.Ordinal).ToList(),
                TitleIds = data.ConfirmedTitles.Where(t => t != null && data.CompetitionIds.ContainsKey(t))
                    .Distinct(StringComparer.Ordinal).ToDictionary(t => t, t => data.CompetitionIds[t], StringComparer.Ordinal),
                BadgeScore = data.BadgeScore,
                ManagerScore = ManagerRating.Compute(data).Total,
                Won = data.Total?.Won,
                Played = data.Total?.Played,
                Drawn = data.Total?.Drawn,
                Lost = data.Total?.Lost,
                GoalsFor = data.Total?.GoalsFor,
                GoalsAgainst = data.Total?.GoalsAgainst,
                Points = data.Total == null ? (int?)null : data.PointsFromTable ?? data.Total.Points,
                Mvp = data.PlayerOfTheSeason?.Name,
                Keywords = data.SeasonKeywords.ToList(),
                BestBadge = data.BestBadge,
                Legends = data.EarnedBadges.Values.Count(tier => tier >= 3),
                Golds = data.EarnedBadges.Values.Count(tier => tier == 2),
                Crowd = ReportBuilder.SeasonCrowd(data),
                BalanceEnd = data.BalanceEnd,
                WeeklyWages = data.WeeklyWages,
            });
            if (data.ArchiveMode)
            {
                var added = seasons[seasons.Count - 1];
                added.BadgeScore = null; added.BestBadge = null; added.Legends = null; added.Golds = null;
            }
            seasons.Sort((a, b) => string.CompareOrdinal(a.Season, b.Season));
            return WriteJson(path, new JournalFile { Seasons = seasons }, "career journal", warn);
        }

        /// <summary>The manager's earlier seasons of this career at any club, oldest first.</summary>
        /// <summary>Every title of the career so far with its season's league and the competition's id when known
        /// (for the trophy pictures of past seasons); empty when unknown. Never throws.</summary>
        public static List<(string Name, string Division, uint? Id)> JournalTitles(SeasonData data, string directory, Action<string> warn)
        {
            var list = new List<(string Name, string Division, uint? Id)>();
            try
            {
                foreach (var season in ReadJournalFile(JournalPath(directory, data), warn))
                    foreach (var title in season.Titles ?? new List<string>())
                    {
                        if (string.IsNullOrWhiteSpace(title)) continue;
                        uint? id = season.TitleIds != null && season.TitleIds.TryGetValue(title, out var known) ? known : (uint?)null;
                        list.Add((title, season.Division, id));
                    }
            }
            catch (Exception) { }
            return list;
        }

        /// <summary>Ids of the clubs of the career so far (for their logos); empty when unknown. Never throws.</summary>
        public static List<uint> JournalClubIds(SeasonData data, string directory, Action<string> warn)
        {
            try
            {
                return ReadJournalFile(JournalPath(directory, data), warn)
                    .Select(s => s.ClubId ?? TrophyPack.KnownClubId(s.Club)).OfType<uint>().Distinct().ToList();
            }
            catch (Exception) { return new List<uint>(); }
        }

        public static void ReadJournal(SeasonData data, string directory, Action<string> warn)
        {
            data.CareerJournal = ReadJournalFile(JournalPath(directory, data), warn)
                .Where(s => string.CompareOrdinal(s.Season, data.Season ?? "") < 0)
                .OrderBy(s => s.Season, StringComparer.Ordinal).ToList();
        }

        /// <summary>Saved summaries of the seasons before this one, newest first.</summary>
        public static void ReadPastSeasons(SeasonData data, string directory, Action<string> warn)
        {
            var seasons = new List<SeasonSnapshot>();
            string season = data.Season;
            for (int i = 0; i < MaxPastSeasons; i++)
            {
                season = FinanceHistory.PreviousSeason(season);
                if (season == null) break;
                var path = FilePath(directory, SeasonFolder, data.Career, data.CareerStart, data.Club, season);
                if (path == null) break;
                if (!File.Exists(path)) continue;
                try
                {
                    using var stream = File.OpenRead(path);
                    var snapshot = JsonSerializer.Deserialize<SeasonSnapshot>(stream);
                    if (snapshot != null)
                    {
                        snapshot.Season ??= season;
                        seasons.Add(snapshot);
                    }
                }
                catch (Exception e) when (e is IOException || e is UnauthorizedAccessException || e is JsonException)
                {
                    warn($"Season summary {season} could not be read: {e.Message}");
                }
            }
            data.PastSeasons = seasons;
        }

        // ── Writing ────────────────────────────────────────────────────────

        private static bool WriteJson<T>(string path, T value, string what, Action<string> warn)
        {
            DiskWrites.Demand(what);
            string temporary = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(path));
                using (var stream = File.Create(temporary)) JsonSerializer.Serialize(stream, value);
                File.Move(temporary, path, overwrite: true);
                return true;
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException)
            {
                warn($"The {what} could not be saved: {e.Message}");
                return false;
            }
            finally
            {
                try { File.Delete(temporary); }
                catch (IOException) { }
                catch (UnauthorizedAccessException) { }
            }
        }
    }
}
