using System;
using System.Collections.Generic;
using System.Linq;
using static SeasonReview.SeasonDataBuilder;

namespace SeasonReview
{
    internal static class InjuryHistory
    {
        public const string PlayerSeasonCount = "InjuriesThisSeason";

        private static readonly string[] SummaryCounts =
            { "MajorInjuryCount", "ModerateInjuryCount", "MinorInjuryCount", "SlightInjuryCount" };

        private static int? Stat(GameRecord row, string key) =>
            (Int(row.Get(key)) ?? Int(row.Get(key + ".PropertyValue")) ?? Int(row.Get(key + ".Value"))) is int value && value >= 0
                ? value : null;

        private static int?[] TeamCounts(GameRecord root) =>
            SummaryCounts.Select(key => Stat(root, SeasonSpec.InjurySummary + "." + key)).ToArray();

        public static bool NeedsPlayerHistory(GameRecord root)
        {
            var counts = TeamCounts(root);
            var rows = root.Items(SeasonSpec.PastInjuries);
            var start = SeasonStart(Text(root.Get(SeasonSpec.Division + ".SeasonName")));
            var end = Date(root.Get("CurrentGameDate"));
            int readable = rows.Count(row => Row(row) is { Date: DateTime day, Description: not null } injury &&
                InSeason(day, start, end) && (injury.Days.HasValue || injury.Duration != null || injury.Active == true));
            return readable < counts.Sum() || readable < rows.Count || readable == 0 && counts.Any(count => !count.HasValue);
        }

        public static bool HasPlayerInjuries(GameRecord player) => Stat(player, PlayerSeasonCount) > 0;

        public static void Read(GameRecord root, SeasonData season)
        {
            var counts = TeamCounts(root);
            (season.Major, season.Moderate, season.Minor, season.Slight) = (counts[0], counts[1], counts[2], counts[3]);
            int? reported = counts.All(count => count.HasValue) ? counts.Sum() : null;
            var start = SeasonStart(season.Season);
            var namesWithLoans = season.Players.Where(player => player.LoanedOut).Select(player => player.Name)
                .ToHashSet(StringComparer.OrdinalIgnoreCase);
            var past = root.Items(SeasonSpec.PastInjuries);
            var teamRows = past.Select(row => Row(row)).OfType<InjuryRecord>()
                .Where(injury => InSeason(injury.Date, start, season.Date)).ToArray();
            bool readTeamHistory = root.Lists.ContainsKey(SeasonSpec.PastInjuries) && teamRows.Length == past.Count &&
                (!root.ListNotes.TryGetValue(SeasonSpec.PastInjuries, out var note) || note.Contains(" items of ", StringComparison.Ordinal));
            foreach (var injury in teamRows) Merge(season.Injuries, injury);

            if (start != null)
            {
                foreach (var player in root.Items(SeasonSpec.Players))
                {
                    if (!player.Lists.TryGetValue(SeasonSpec.PlayerInjuryHistory, out var rows)) continue;
                    string name = Text(player.Get("Name"));
                    if (name == null || namesWithLoans.Contains(name)) continue;
                    var id = MatchLineups.ReadPersonId(player.Get(MatchLineups.PersonId));
                    var joined = season.Arrivals.Where(deal => SamePlayer(name, id, deal.Player, deal.PersonId))
                        .Select(deal => deal.Date).Max();
                    foreach (var row in rows)
                        if (Row(row, name, id) is { Date: DateTime day } injury &&
                            InSeason(day, start, season.Date) && (joined == null || day >= joined))
                            Merge(season.Injuries, injury);
                }
            }

            foreach (var row in root.Items(SeasonSpec.CurrentInjuries))
            {
                if (Row(row) is not { } injury || (season.Date != null && injury.Date > season.Date)) continue;
                injury.Active = true;
                // A current injury may have started during a previous season.
                injury.ThisSeason = injury.Date.HasValue && start != null && InSeason(injury.Date, start, season.Date);
                Merge(season.Injuries, injury, currentList: true);
            }

            int visible = season.Injuries.Count(injury => injury.ThisSeason);
            if (reported >= visible) season.SeasonInjuryCount = reported;
            else if (reported == null && readTeamHistory && counts.Sum() <= visible &&
                (past.Count > 0 || !root.Items(SeasonSpec.Players).Any(HasPlayerInjuries)))
                season.SeasonInjuryCount = visible;
            season.InjuryHistoryPartial = season.SeasonInjuryCount == null || season.SeasonInjuryCount > visible ||
                season.Injuries.Any(injury => injury.ThisSeason && (injury.Date == null || injury.Description == null));
            if (season.Injuries.Count == 0 && season.SeasonInjuryCount == null && !counts.Any(count => count > 0))
                throw new InvalidOperationException("no readable injury records or injury totals");
        }

        private static InjuryRecord Row(GameRecord row, string name = null, uint? personId = null)
        {
            name ??= Text(row.Get("Player.Name"));
            var date = Date(row.Get("InjuryDate")) ?? Date(row.Get("Date"));
            var description = Text(row.Get("InjuryDescription")) ?? Text(row.Get("DisplayString"));
            var days = Stat(row, "InjuryDurationDays");
            var duration = Text(row.Get("InjuryDurationShort")) ?? Text(row.Get("InjuryDuration"));
            if (name == null || (date == null && description == null && days == null && duration == null)) return null;
            return new InjuryRecord
            {
                Player = name, PersonId = personId ?? MatchLineups.ReadPersonId(row.Get(MatchLineups.PersonId)),
                Description = description, Date = date?.Date, Days = days, Duration = duration,
                Active = row.Get("IsActive")?.Trim() switch
                {
                    "1" => true,
                    "0" => false,
                    var flag => bool.TryParse(flag, out bool active) ? active : null,
                },
            };
        }

        private static bool InSeason(DateTime? day, DateTime? start, DateTime? end) =>
            day == null || (start == null || day >= start) && (end == null || day <= end);

        private static bool SamePlayer(string a, uint? aId, string b, uint? bId) =>
            aId.HasValue && bId.HasValue ? aId == bId : string.Equals(a, b, StringComparison.OrdinalIgnoreCase);

        private static void Merge(List<InjuryRecord> records, InjuryRecord injury, bool currentList = false)
        {
            var matches = records.Where(prior => SamePlayer(prior.Player, prior.PersonId, injury.Player, injury.PersonId) &&
                prior.Date == injury.Date && (prior.Description == null || injury.Description == null ||
                string.Equals(prior.Description, injury.Description, StringComparison.OrdinalIgnoreCase))).ToArray();
            var existing = matches.Length == 1 ? matches[0] : null;
            if (existing == null && currentList && injury.Date.HasValue)
            {
                var sameDay = records.Where(prior => prior.Date == injury.Date &&
                    SamePlayer(prior.Player, prior.PersonId, injury.Player, injury.PersonId)).ToArray();
                if (sameDay.Length == 1) existing = sameDay[0];
            }
            if (existing == null)
            {
                records.Add(injury);
                return;
            }
            existing.Description ??= injury.Description;
            existing.Days ??= injury.Days;
            existing.Duration ??= injury.Duration;
            existing.PersonId ??= injury.PersonId;
            existing.Active = injury.Active == true ? true : existing.Active ?? injury.Active;
            existing.ThisSeason |= injury.ThisSeason;
        }
    }
}
