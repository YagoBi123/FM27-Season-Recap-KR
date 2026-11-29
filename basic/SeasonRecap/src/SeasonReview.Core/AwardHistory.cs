using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    internal static class AwardHistory
    {
        public const string ListPrefix = "AwardHistory:";
        public const string CompetitionId = ".DatabaseId";
        public static readonly string[] IdProperties =
        {
            "UniqueID", "UniqueId", "UID", "Uid", "DatabaseUniqueID", "DatabaseUniqueId",
            "CompetitionUniqueID", "CompetitionUniqueId", "CompUniqueID", "CompUniqueId", "DBUniqueID",
        };

        private static readonly string[] Names = { "Award.Name", "Award.LongName", "AwardName", "AwardTitle", "AwardDisplayName", "HonourName", "TrophyName", "Name", "Title" };
        private static readonly string[] Recipients = { "Winner.Name", "Recipient.Name", "WinnerPerson.Name", "AwardWinner.Name",
            "WinnerName", "RecipientName", "Person.Name", "Player.Name", "Manager.Name", "Team.Name", "PlayerName", "ManagerName" };
        private static readonly string[] Dates = { "AwardDate", "DateWon", "DateAwarded", "WinDate", "Date", "HistoryDate" };
        private static readonly string[] Years = { "SeasonName", "SeasonYear", "AwardYear", "Year", "Season" };
        private static readonly string[] Clubs = { "WinnerClub.Name", "Club.Name", "ClubName", "WinnerClubName" };
        private static readonly string[] Places = { "AwardPosition", "AwardPlacement", "Position", "Placement", "Rank" };
        private static readonly string[] WinnerFlags = { "IsWinner", "WonAward", "IsAwardWinner" };
        private static readonly string[] Details = { "Competition.Name", "Award.Competition.Name", "CompetitionName" };
        private static readonly string[] NamedAwards = Names.Take(7).ToArray();

        public static readonly string[] EntryPaths = Names.Concat(Recipients).Concat(Dates).Concat(Years)
            .Concat(Clubs).Concat(Places).Concat(WinnerFlags).Concat(Details).ToArray();

        public static bool IsHistoryProperty(string name)
        {
            var lower = name.ToLowerInvariant();
            if (lower.Contains("nomina") || lower.Contains("candidat") || lower.Contains("shortlist") ||
                lower.Contains("upcoming") || lower.Contains("runnerup") || lower.Contains("count") ||
                lower.Contains("summary") || lower.Contains("favourit")) return false;

            return lower == "awards" || lower.Contains("awardslist") || lower.Contains("awardswon") ||
                lower.Contains("wonawards") || lower.Contains("awardlist") ||
                lower.Contains("awardsreceived") || lower.Contains("honour") || lower.Contains("honor") ||
                lower.Contains("trophyhistory") || lower.Contains("trophieswon") || IsMilestone(name) ||
                lower.Contains("award") && (lower.Contains("histor") || lower.Contains("winner") ||
                    lower.Contains("career") || lower.Contains("past") || lower.Contains("person") ||
                    lower.Contains("player") || lower.Contains("manager") || lower.Contains("club") || lower.Contains("season"));
        }

        private static bool IsMilestone(string name) => name.Contains("Milestone", StringComparison.OrdinalIgnoreCase) ||
            name.Contains("Achievement", StringComparison.OrdinalIgnoreCase);

        public static List<SeasonAward> Read(GameRecord root, SeasonData season)
        {
            var awards = new List<SeasonAward>();
            if (season.Date is not DateTime today || SeasonDataBuilder.SeasonStart(season.Season) is not DateTime firstDay)
                return awards;

            var manager = root.Items(SeasonSpec.AwardManager);
            var players = root.Items(SeasonSpec.Players);
            var club = root.Items(SeasonSpec.AwardTeam).Concat(root.Items(SeasonSpec.Objectives));
            var members = manager.Concat(players).Select(person => Text(person, "Name"))
                .Append(season.Club).Append(season.ClubLongName).Where(name => name != null)
                .ToHashSet(StringComparer.OrdinalIgnoreCase);
            Add(manager, "details.awards.manager", false);
            Add(players, "details.awards.players", true);
            Add(club, "details.awards.club", false);
            Add(root.Items(SeasonSpec.AllStages), "details.awards.competition", false);

            // One award may be visible in several histories.
            return awards.GroupBy(a => (a.Name, a.Recipient, a.Date)).Select(group => group.First()).ToList();

            void Add(IEnumerable<GameRecord> holders, string category, bool isPlayer)
            {
                foreach (var holder in holders)
                {
                    bool clubHistory = category == "details.awards.club";
                    bool competitionHistory = category == "details.awards.competition";
                    string subject = Text(holder, "Name");
                    if (clubHistory) subject ??= season.Club;
                    if (subject == null && !competitionHistory) continue;

                    foreach (var list in holder.Lists.Where(l => l.Key.StartsWith(ListPrefix, StringComparison.Ordinal)))
                    {
                        foreach (var (entry, awardName, fromWinnerHistory) in Entries(list.Key, list.Value))
                        {
                            if (bool.TryParse(Text(entry, WinnerFlags), out bool won) && !won) continue;
                            if (int.TryParse(Text(entry, Places), NumberStyles.Integer, CultureInfo.InvariantCulture, out int place) &&
                                place > 1) continue;

                            string recipient = Text(entry, Recipients) ?? (competitionHistory || fromWinnerHistory ? null : subject);
                            if (awardName == null || recipient == null || !members.Contains(recipient) ||
                                (!clubHistory && !competitionHistory &&
                                    !string.Equals(recipient, subject, StringComparison.OrdinalIgnoreCase))) continue;
                            var date = Dates.Select(path => SeasonDataBuilder.Date(entry.Get(path))).FirstOrDefault(value => value != null);
                            if (date is DateTime actualDate)
                            {
                                if (actualDate.Date < firstDay || actualDate.Date > today.Date) continue;
                            }
                            else
                            {
                                var year = Text(entry, Years);
                                bool match = year == season.Season || (firstDay.Month == 1 && year == firstDay.Year.ToString(CultureInfo.InvariantCulture));
                                if (!match) continue;
                            }

                            var winnerClub = Text(entry, Clubs);
                            if (winnerClub != null && !string.Equals(winnerClub, season.Club, StringComparison.OrdinalIgnoreCase) &&
                                !string.Equals(winnerClub, season.ClubLongName, StringComparison.OrdinalIgnoreCase)) continue;
                            if (isPlayer && winnerClub == null && season.Arrivals.Any(deal => deal.Player == subject &&
                                deal.Date is DateTime joined && (date == null || joined.Date > date.Value.Date))) continue;
                            if (isPlayer && winnerClub == null && season.Departures.Any(deal => deal.Player == subject && deal.Loan &&
                                deal.Date is DateTime left && (date == null || left.Date <= date.Value.Date) &&
                                !season.Arrivals.Any(a => a.Player == subject && left < a.Date && a.Date <= date))) continue;

                            awards.Add(new SeasonAward
                            {
                                Name = awardName, Recipient = recipient, Date = date, Category = category,
                                Detail = Text(entry, Details) ?? (competitionHistory ? season.Division : null),
                            });
                        }
                    }
                }
            }
        }

        private static IEnumerable<(GameRecord, string, bool)> Entries(string source, IEnumerable<GameRecord> entries)
        {
            foreach (var entry in entries)
            {
                var name = Text(entry, IsMilestone(source) ? NamedAwards : Names);
                var history = entry.Lists.Where(list => list.Key.StartsWith(ListPrefix, StringComparison.Ordinal)).ToArray();
                if (history.Length == 0 && !entry.IsAwardDefinition) yield return (entry, name, false);
                foreach (var winner in history.SelectMany(list => list.Value))
                    yield return (winner, Text(winner, NamedAwards) ?? name, true);
            }
        }

        private static string Text(GameRecord record, params string[] paths) =>
            paths.Select(path => SeasonDataBuilder.Text(record.Get(path))).FirstOrDefault(text => !string.IsNullOrWhiteSpace(text));
    }
}
