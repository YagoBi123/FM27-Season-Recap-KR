using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    /// <summary>
    /// Checks the club's fixture list for remaining competitive matches.
    /// </summary>
    internal static class SeasonEnd
    {
        public const string FixtureList = "CheckFixtures";
        private static readonly Regex SeasonYears = new(
            @"^(?<start>[0-9]{4})(?:\s*[/–-]\s*(?<end>[0-9]{4}|[0-9]{2}))?$",
            RegexOptions.CultureInvariant);

        public static DateTime? FinalReviewDate(string season)
        {
            var years = SeasonYears.Match(season?.Trim() ?? "");
            if (!years.Success || !int.TryParse(years.Groups["start"].Value, NumberStyles.None,
                    CultureInfo.InvariantCulture, out int year) || year == 0)
                return null;

            var end = years.Groups["end"];
            if (end.Success)
            {
                year++;
                int expected = end.Length == 2 ? year % 100 : year;
                if (year > 9999 || int.Parse(end.Value, CultureInfo.InvariantCulture) != expected)
                    return null;
            }
            return new DateTime(year, 6, 1);
        }

        public static bool HasReachedFinalReviewDate(string season, DateTime? gameDate) =>
            gameDate is DateTime today && FinalReviewDate(season) is DateTime earliest && today.Date >= earliest;

        public static bool IsReviewPreparationDay(string season, DateTime? gameDate) =>
            gameDate is DateTime today && FinalReviewDate(season) is DateTime earliest && today.Date == earliest.AddDays(-1);

        // A history row can give the ending year or spell out the competition season.
        public static bool MatchesHistoryEdition(string season, string edition) =>
            FinalReviewDate(season) is DateTime expected &&
            FinalReviewDate(SeasonDataBuilder.Text(edition)) == expected;

        public static Spec BuildIdentityCheck() => new Spec()
            .Value("CurrentGameDate", "GameName", "GameStartDate",
                   SeasonSpec.Team + ".Name", SeasonSpec.Division + ".Name", SeasonSpec.Division + ".SeasonName",
                   SeasonSpec.Team + ".LeaguePosition");

        public static Spec BuildCheck() => BuildIdentityCheck()
            .Object(SeasonSpec.Team, SeasonSpec.FixtureContexts(new Spec())
                .List("FixtureList", new Spec().Value("Competition.Name", "Competition.IsFriendly", "HasResult", "IsPlayOffs"), 120, FixtureList), FixtureList);

        /// <summary>
        /// Identifies one season of one club in one career, so a report is only ever produced
        /// once, even across game sessions. Needs the values read by <see cref="BuildCheck"/>
        /// (the full season read includes them too).
        /// </summary>
        public static string KeyOf(GameRecord r) => string.Join("|",
            GenName(CareerName(SeasonDataBuilder.Text(r.Get("GameName"))), SeasonDataBuilder.Text(r.Get("GameStartDate"))) ?? "-",
            SeasonDataBuilder.Text(r.Get("GameStartDate")) ?? "-",
            SeasonDataBuilder.Text(r.Get(SeasonSpec.Team + ".Name")) ?? "-",
            SeasonDataBuilder.Text(r.Get(SeasonSpec.Division + ".Name")) ?? "-",
            SeasonDataBuilder.Text(r.Get(SeasonSpec.Division + ".SeasonName")) ?? "-");

        /// <summary>cid-gen-v1: the save name with its restart generation (a new game of the same club and manager name).</summary>
        private static string GenName(string name, string start) => name == null ? null : name + CareerLinks.GenOf(name, start);

        /// <summary>
        /// The career's save name without the game's save counter. The game names the career
        /// e.g. <c>"Manager - Club" (38 defa kaydedildi)</c> or <c>"Manager - Club" (saved 38
        /// times)</c>: the counter changes with every save and its wording with the game's
        /// language, so it must not be part of the key. A quoted name is kept as it is, with
        /// any brackets of its own (<c>"Manager - Club (v03)"</c>).
        /// </summary>
        public static string CareerName(string gameName)
        {
            if (gameName == null) return null;
            var name = gameName.Trim();
            if (name.Length > 2 && name[0] == '"')
            {
                int close = name.IndexOf('"', 1);
                if (close > 1)
                {
                    // cid-gen-v1: a restart generation written after the quoted name ("\"Manager - Club\"#r2026-07-13") stays.
                    var gen = Regex.Match(name.Substring(close + 1), "^" + CareerLinks.GenPattern);
                    return name.Substring(0, close + 1) + (gen.Success ? gen.Value : "");
                }
            }
            // Unquoted (not seen in game): drop a trailing "(… 12 …)" with a number and a space.
            var counter = Regex.Match(name, @"^(.*\S)\s*\((?=[^()]*\d)(?=[^()]*\s)[^()]*\)$");
            return counter.Success ? counter.Groups[1].Value : name;
        }

        /// <summary>A key with its career name normalised (see <see cref="CareerName"/>), so keys
        /// written by older versions still match.</summary>
        public static string NormaliseKey(string key)
        {
            if (key == null) return null;
            key = key.Trim();
            int bar = key.IndexOf('|');
            return bar < 0 ? key : CareerName(key.Substring(0, bar)) + key.Substring(bar);
        }

        internal sealed class Status
        {
            public string Key, Club, Division, Season;
            public DateTime? GameDate;
            public int LeaguePlayed, LeagueRemaining, PlayOffsRemaining, CupsRemaining;
            public bool Ended;
            public bool Incomplete;
            public bool ReadyForReview => Ended && HasReachedFinalReviewDate(Season, GameDate);
            public string Reason;
        }

        public static Status Evaluate(GameRecord r)
        {
            var status = new Status
            {
                Club = SeasonDataBuilder.Text(r.Get(SeasonSpec.Team + ".Name")),
                Division = SeasonDataBuilder.Text(r.Get(SeasonSpec.Division + ".Name")),
                Season = SeasonDataBuilder.Text(r.Get(SeasonSpec.Division + ".SeasonName")),
            };
            if (GameText.TryParseGameDate(r.Get("CurrentGameDate"), out var gameDate))
                status.GameDate = gameDate;
            if (status.Club == null || status.Division == null || status.Season == null)
            {
                status.Incomplete = true;
                status.Reason = "no club, division or season (unemployed or no game loaded)";
                return status;
            }

            status.Key = KeyOf(r);

            var fixtures = new List<GameRecord>();
            foreach (var team in r.Items(FixtureList)) fixtures.AddRange(team.Items(FixtureList));
            if (fixtures.Count == 0)
            {
                status.Incomplete = true;
                status.Reason = "fixture list unavailable";
                return status;
            }

            foreach (var f in fixtures)
            {
                string competition = SeasonDataBuilder.Text(f.Get("Competition.Name"));
                bool league = competition == status.Division;
                if (!league && !IsCompetitiveCup(status.Division, competition, f.Get("Competition.IsFriendly"))) continue;
                if (!bool.TryParse(f.Get("HasResult"), out bool played))
                {
                    status.Incomplete = true;
                    status.Reason = "fixture list incomplete";
                    return status;
                }
                if (!league)
                {
                    if (!played) status.CupsRemaining++;
                    continue;
                }
                // The league's play-offs have the league's name: not league matches, but the
                // season is not over while one is still to be played.
                bool playOff = SeasonDataBuilder.Bool(f.Get("IsPlayOffs"));
                if (playOff) { if (!played) status.PlayOffsRemaining++; }
                else if (played) status.LeaguePlayed++;
                else status.LeagueRemaining++;
            }

            status.Ended = status.LeaguePlayed > 0 && status.LeagueRemaining == 0
                && status.PlayOffsRemaining == 0 && status.CupsRemaining == 0;
            if (status.Ended)
                status.Reason = status.ReadyForReview
                    ? "all scheduled competitive fixtures played and review date reached"
                    : "all scheduled competitive fixtures played; waiting for the June 1 review date";
            else
                status.Reason = $"{status.LeaguePlayed} league matches played, {status.LeagueRemaining} league, "
                    + $"{status.PlayOffsRemaining} play-off and {status.CupsRemaining} cup matches remaining";
            return status;
        }

        internal static bool IsCompetitiveCup(string division, string competition, string isFriendly) =>
            competition != null && competition != division &&
            string.Equals(isFriendly?.Trim(), "False", StringComparison.OrdinalIgnoreCase);
    }

    /// <summary>
    /// Remembers which seasons already have a report, in a small text file (one key per line)
    /// in BepInEx's config folder. Never touches the game's save files.
    /// </summary>
    internal sealed class ReportedSeasons
    {
        private readonly string _path;
        private readonly HashSet<string> _keys = new(StringComparer.Ordinal);

        public ReportedSeasons(string path)
        {
            _path = path;
            if (File.Exists(path))
                foreach (var line in File.ReadAllLines(path, Encoding.UTF8))
                    if (line.Trim().Length > 0 && !line.StartsWith("#", StringComparison.Ordinal))
                        _keys.Add(SeasonEnd.NormaliseKey(line));
        }

        public bool Contains(string key) => key != null && _keys.Contains(SeasonEnd.NormaliseKey(key));

        public void Add(string key)
        {
            DiskWrites.Demand("the list of reported seasons");
            if (key == null || !_keys.Add(SeasonEnd.NormaliseKey(key))) return;
            var lines = new List<string> { "# Season Review: seasons that already have a report. Delete a line to allow a new report." };
            lines.AddRange(_keys.OrderBy(k => k, StringComparer.Ordinal));
            Directory.CreateDirectory(Path.GetDirectoryName(_path) ?? ".");
            File.WriteAllLines(_path, lines, new UTF8Encoding(false));
        }
    }
}
