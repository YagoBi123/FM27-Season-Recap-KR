using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    // A local record of fields FM27 does not consistently expose through its UI bindings.
    // The game-derived figures continue to come from SeasonDataBuilder.
    internal sealed class SeasonDetails
    {
        public string Career { get; set; }
        public string Club { get; set; }
        public string Season { get; set; }
        public ArtworkSettings Artwork { get; set; }
        public List<CompetitionDetails> Competitions { get; set; }
        public List<NamedRecord> LeagueAdjustments { get; set; }
        public List<string> LeaguePositionHistory { get; set; }
        public TacticalLineup Lineup { get; set; }
        public FinancialDetails Finances { get; set; }
        public ManagerProfile Manager { get; set; }
        public List<SeasonAward> Awards { get; set; }
        public List<NamedRecord> SeasonLeaders { get; set; }
        public List<NamedRecord> Records { get; set; }
        public List<NamedRecord> TransferNotes { get; set; }

        public static IEnumerable<T> Rows<T>(List<T> rows) where T : class =>
            (rows ?? Enumerable.Empty<T>()).Where(row => row != null);
    }

    internal sealed class CompetitionDetails
    {
        public string Name { get; set; }
        public string Expectation { get; set; }
        public string Outcome { get; set; }
        public DateTime? EndDate { get; set; }
        public string FinalResult { get; set; }
        public bool WonTitle { get; set; }
        public string TopScorer { get; set; }
        public string TopAssist { get; set; }
        public string TopRating { get; set; }
        public string TeamStats { get; set; }
        public string PlayerRatings { get; set; }
        public string Rules { get; set; }
        public string Image { get; set; }
    }

    internal sealed class TacticalLineup
    {
        public string Formation { get; set; }
        public string Tactic { get; set; }
        public List<LineupPlayer> Players { get; set; }
        public int MatchesWithLineup, MatchesInFormation;
        /// <summary>Different formations started with over the matches with a lineup.</summary>
        public int DistinctFormations;

        /// <summary>form-all-v1 (jacob 12-23): the name to SHOW. The name of every screen (form-one-v1, Formations.Name);
        /// a name with words from the game stays. Formation itself keeps the raw count.</summary>
        public string ShownFormation
        {
            get
            {
                string name = Formation?.Trim();
                if (!string.IsNullOrEmpty(name) && name.Any(c => !char.IsDigit(c) && c != '-' && c != ' ')) return Formation;
                return Formations.Name((Players ?? new()).Select(p => p == null ? null : Formations.Read(p.Position, p.Line))) ?? Formations.Digits(name) ?? Formation;
            }
        }

        /// <summary>A man's place for Formations.Rows; his side counts only when match line-ups gave it.</summary>
        internal Formations.Spot? Seat(LineupPlayer p) => p == null ? null : Formations.Read(p.Position, p.Line, MatchesWithLineup > 0 && p.IndexAcrossPitch is >= -2 and <= 2 ? p.IndexAcrossPitch : null);

        // Each row is a line of the formation. 0 is the goalkeeper; higher rows are farther upfield.
        public bool HasCompletePitch => Players?.Count == 11
            && Players.All(p => p != null && !string.IsNullOrWhiteSpace(p.Name) && p.Line is >= 0 and <= 5)
            && Players.Count(p => p.Line == 0) == 1
            && Players.GroupBy(p => p.Line).All(line => line.Count() <= 5)
            && Players.Select(p => p.Name).Distinct(StringComparer.OrdinalIgnoreCase).Count() == 11;
    }

    internal sealed class LineupPlayer
    {
        public uint? PersonId;
        public int IndexAcrossPitch;
        public string Name { get; set; }
        public string Position { get; set; }
        public int? Line { get; set; }
        public int? Starts { get; set; }
        public int? SubstituteAppearances { get; set; }
        public int? Goals { get; set; }
        public int? Assists { get; set; }
        public double? Rating { get; set; }
    }

    internal sealed class FinancialDetails
    {
        public string PreviousReputation { get; set; }
        public string Reputation { get; set; }
        public double? PreviousIncome { get; set; }
        public double? PreviousExpenditure { get; set; }
        public Dictionary<string, double> PreviousIncomeByCategory { get; set; }
        public Dictionary<string, double> PreviousExpenditureByCategory { get; set; }
        public List<NamedRecord> Sponsors { get; set; }
        public MerchandiseDetails Merchandise { get; set; }
    }

    internal sealed class MerchandiseDetails
    {
        public double? Revenue { get; set; }
        public double? OverseasRevenue { get; set; }
        public int? ShirtsSold { get; set; }
        public List<NamedRecord> BestSellingShirts { get; set; }
    }

    internal sealed class SeasonAward
    {
        public string Category { get; set; }
        public string Name { get; set; }
        public string Recipient { get; set; }
        public DateTime? Date { get; set; }
        public string Detail { get; set; }
    }

    internal sealed class ManagerProfile
    {
        public string Name { get; set; }
        public string Nationality { get; set; }
        public DateTime? BirthDate { get; set; }
        public string PlayingCareer { get; set; }
    }

    internal sealed class NamedRecord
    {
        public string Name { get; set; }
        public string Holder { get; set; }
        public string Value { get; set; }
    }

    internal static class SeasonDetailsFile
    {
        internal const string Name = "season-details.json";
        private const long MaxBytes = 512 * 1024;
        private static readonly JsonSerializerOptions Options = new()
        {
            PropertyNameCaseInsensitive = true,
            ReadCommentHandling = JsonCommentHandling.Skip,
            AllowTrailingCommas = true,
            MaxDepth = 24,
        };

        public static void ReadInto(SeasonData data, string directory, Action<string> warn)
        {
            if (data.Club == null || data.Season == null) return;
            var path = Path.Combine(directory, Name);
            if (!File.Exists(path)) return;
            try
            {
                using var input = File.OpenRead(path);
                if (input.Length > MaxBytes) throw new InvalidDataException("the file exceeds 512 KiB");
                var entries = JsonSerializer.Deserialize<List<SeasonDetails>>(input, Options);
                data.Details = Select(entries, data);
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException || e is JsonException)
            {
                warn($"Season details could not be read: {e.Message}");
            }
        }

        private static SeasonDetails Select(List<SeasonDetails> entries, SeasonData data)
        {
            var matches = SeasonDetails.Rows(entries).Where(entry =>
                Same(entry.Season, data.Season)
                && (Same(entry.Club, data.Club) || Same(entry.Club, data.ClubLongName))).ToArray();
            var forCareer = matches.Where(entry => Same(SeasonEnd.CareerName(entry.Career), data.Career)
                || (data.SaveName != null && Same(SeasonEnd.CareerName(entry.Career), data.SaveName))).ToArray();
            var eligible = forCareer.Length > 0 ? forCareer : matches.Where(entry => string.IsNullOrWhiteSpace(entry.Career)).ToArray();
            if (eligible.Length > 1) throw new InvalidDataException("multiple entries match the current career, club and season");
            return eligible.SingleOrDefault();
        }

        private static bool Same(string first, string second) =>
            !string.IsNullOrWhiteSpace(first) && !string.IsNullOrWhiteSpace(second)
            && string.Equals(first.Trim(), second.Trim(), StringComparison.OrdinalIgnoreCase);
    }
}
