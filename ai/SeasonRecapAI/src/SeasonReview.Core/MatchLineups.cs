using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    internal static class MatchLineups
    {
        public const string Starting = "StartingXI:";
        public const string Roster = "MatchRoster:";
        public const string ArchivedTactics = "PastMatchPlayerTacticData";
        public const string FixtureLineup = "FixtureLineup";
        public const string Formation = "StartingFormation";
        public const string PersonId = "Person.DatabaseId";

        public static readonly string[] NamePaths = { "Person.Name", "Player.Name", "Player.Person.Name", "PlayerName", "Name" };
        public static readonly string[] PositionPaths = { "StartingPosition.Abbreviation", "StartingPosition.ShortName",
            "StartingPosition.Name", "StartingPosition", "TacticalPosition.Abbreviation", "TacticalPosition.Name", "TacticalPosition", "Position.Abbreviation", "Position.ShortName",
            "Position.Name", "PositionString", "PositionShortName", "Position", "PlayingPosition", "TacticalPositionName" };
        public static readonly string[] StartPaths = { "IsStarter", "IsStarting", "IsStartingPlayer", "Started", "IsInStartingEleven", "Starting" };
        public static readonly string[] SubstitutePaths = { "IsSubstitute", "IsOnBench", "IsSub" };
        private static readonly Regex PositionToken = new(
            @"^(?<band>GK|SW|WB|DM|AM|ST|D|M|F)(?<side>L|R|C|CL|CR|LC|RC)?$",
            RegexOptions.CultureInvariant | RegexOptions.Compiled);
        private static readonly Regex FormationToken = new(@"\b\d(?:\s*[-–]\s*\d){1,4}\b", RegexOptions.Compiled);

        private sealed record Starter(string Name, uint? Id, string Position, int Line, int Side)
        {
            public string Key => Id?.ToString() ?? Name;
        }
        private sealed record MatchXI(string Shape, string Label, Starter[] Players);
        private sealed record PlayerCount(Starter Player, int[] Counts);
        private sealed record Selection(long Score, Selection Previous, Starter Player, int Slot);

        public static TacticalLineup Build(GameRecord root, SeasonData season)
        {
            var fixtures = root.Items(SeasonSpec.Fixtures).SelectMany(team => team.Items(SeasonSpec.Fixtures));
            var dates = new HashSet<(DateTime?, string, string, string)>();
            var teams = new List<MatchXI>();
            var first = SeasonDataBuilder.SeasonStart(season.Season);
            foreach (var fixture in fixtures)
            {
                if (!SeasonDataBuilder.Bool(fixture.Get("HasResult")) || SeasonDataBuilder.Bool(fixture.Get("IsLiveMatch")) || SeasonDataBuilder.Bool(fixture.Get("Competition.IsFriendly"))) continue;
                var home = SeasonDataBuilder.Text(fixture.Get("HomeTeam.Name"));
                var away = SeasonDataBuilder.Text(fixture.Get("AwayTeam.Name"));
                if (season.Club == null || home != season.Club && away != season.Club) continue;
                var date = SeasonDataBuilder.Date(fixture.Get("FixtureDate"));
                if (date is DateTime day && (day < first || day > season.Date)) continue;
                var competition = SeasonDataBuilder.Text(fixture.Get("Competition.Name"));
                if (!dates.Add((date, home, away, competition))) continue;
                var archived = fixture.Items(ArchivedTactics);
                var fixtureLineup = fixture.Items(FixtureLineup);
                var startingEleven = ReadXI(fixture, archived, fixtureLineup);
                if (archived.Count > 0)
                {
                    season.FixturesWithArchivedTactics++;
                    season.ArchivedPositionRows += archived.Count(row => TryRowPosition(row, out _, out _, out _, archived: true));
                }
                if (fixtureLineup.Count > 0) season.FixturesWithLineupRows++;
                if (startingEleven != null) teams.Add(startingEleven);
            }

            AssignSquadPositions(season, teams);
            var mostUsed = teams.GroupBy(xi => xi.Shape).OrderByDescending(group => group.Count()).FirstOrDefault();
            if (mostUsed == null) return null;
            var rosterByName = season.Players.GroupBy(p => p.Name, StringComparer.OrdinalIgnoreCase)
                .Where(group => group.Count() == 1).ToDictionary(g => g.Key, g => g.First(), StringComparer.OrdinalIgnoreCase);
            Starter WithKnownId(Starter player) =>
                player.Id == null && rosterByName.TryGetValue(player.Name, out var squad) ? player with { Id = squad.PersonId } : player;

            var selectedMatches = mostUsed.Select(xi => xi.Players.Select(WithKnownId).ToArray()).ToArray();
            var best = AssignPositions(selectedMatches);
            if (best == null) return null;
            var allStarts = teams.SelectMany(xi => xi.Players).Select(WithKnownId).GroupBy(p => p.Key, StringComparer.OrdinalIgnoreCase)
                .ToDictionary(group => group.Key, group => group.Count(), StringComparer.OrdinalIgnoreCase);
            var lineup = new TacticalLineup
            {
                Formation = mostUsed.GroupBy(xi => xi.Label).OrderByDescending(group => group.Count())
                    .ThenByDescending(group => group.Key.Length).First().Key,
                MatchesWithLineup = teams.Count,
                MatchesInFormation = selectedMatches.Length,
                DistinctFormations = teams.Select(xi => xi.Label).Where(label => !string.IsNullOrEmpty(label)).Distinct().Count(),
                Players = new List<LineupPlayer>(),
            };
            for (int slot = 0; slot < best.Length; slot++)
            {
                var player = best[slot];
                var position = selectedMatches[0][slot];
                bool known = rosterByName.TryGetValue(player.Name, out var stats) &&
                    (player.Id == null || stats.PersonId == null || player.Id == stats.PersonId);
                int starts = known && stats.Starts is int reported && reported > 0
                    ? reported : allStarts[player.Key];
                lineup.Players.Add(new LineupPlayer
                {
                    Name = player.Name, PersonId = player.Id, Position = position.Position, Line = position.Line,
                    Starts = starts, IndexAcrossPitch = position.Side,
                    SubstituteAppearances = known && stats.Appearances >= starts && stats.Starts != null
                        ? stats.Appearances - starts : null,
                    Goals = known ? stats.Goals : null, Assists = known ? stats.Assists : null,
                    Rating = known ? stats.AverageRating : null,
                });
            }
            return lineup;
        }

        /// <summary>Each player's most used starting position this season, for the squad depth chart.</summary>
        private static void AssignSquadPositions(SeasonData season, List<MatchXI> teams)
        {
            var byPlayer = new Dictionary<string, List<Starter>>(StringComparer.OrdinalIgnoreCase);
            foreach (var starter in teams.SelectMany(xi => xi.Players))
            {
                if (starter == null) continue;
                string key = starter.Id?.ToString(CultureInfo.InvariantCulture) ?? starter.Name;
                if (key == null) continue;
                if (!byPlayer.TryGetValue(key, out var starts))
                {
                    starts = new List<Starter>();
                    byPlayer[key] = starts;
                }
                starts.Add(starter);
            }
            foreach (var player in season.Players)
            {
                List<Starter> found = null;
                if (player.PersonId is uint id) byPlayer.TryGetValue(id.ToString(CultureInfo.InvariantCulture), out found);
                if (found == null && player.Name != null) byPlayer.TryGetValue(player.Name, out found);
                if (found == null || found.Count == 0) continue;
                var common = found.GroupBy(s => s.Position ?? "").OrderByDescending(g => g.Count()).First();
                player.Position = common.Key.Length > 0 ? common.Key : null;
                player.PositionLine = common.First().Line;
                player.LineupStarts = found.Count;
                player.SlotStarts = found.Where(s => !string.IsNullOrEmpty(s.Position)).GroupBy(s => s.Position)
                    .ToDictionary(g => g.Key, g => g.Count(), StringComparer.Ordinal);
            }
        }

        private static MatchXI ReadXI(GameRecord fixture, List<GameRecord> archived, List<GameRecord> fixtureLineup)
        {
            if (archived.Count > 0)
            {
                var starters = ArchivedStarters(archived, fixtureLineup)
                    .Select(row => ReadStarter(row, archived: true)).ToList();
                var actual = BuildXI(fixture, starters);
                if (actual != null) return actual;
            }
            foreach (var list in fixture.Lists.OrderByDescending(pair => pair.Key.StartsWith(Starting, StringComparison.Ordinal)))
            {
                bool startingList = list.Key.StartsWith(Starting, StringComparison.Ordinal);
                if (!startingList && !list.Key.StartsWith(Roster, StringComparison.Ordinal)) continue;
                var starters = new List<Starter>();
                foreach (var row in list.Value)
                {
                    var start = Find(row, StartPaths);
                    if (bool.TryParse(start, out bool isStart) && !isStart ||
                        SubstitutePaths.Any(key => SeasonDataBuilder.Bool(row.Get(key)))) continue;
                    if (!startingList && list.Value.Count != 11 && !SeasonDataBuilder.Bool(start) &&
                        Find(row, PositionPaths.Take(4)) == null) continue;
                    var player = ReadStarter(row, archived: false);
                    if (player != null) starters.Add(player);
                }
                var eleven = BuildXI(fixture, starters);
                if (eleven != null) return eleven;
            }
            return null;
        }

        private static IEnumerable<GameRecord> ArchivedStarters(List<GameRecord> rows, List<GameRecord> fixtureLineup)
        {
            var eligible = rows.Where(row => !SeasonDataBuilder.Bool(row.Get("MatchWasSubbedOn")) &&
                row.Get("MatchWasSubbedOn") != "1").ToList();
            var slots = eligible.Select(row => (Row: row, Index: SelectionIndex(row)))
                .Where(entry => entry.Index is >= 0 and < 11).ToList();
            if (slots.Select(entry => entry.Index).Distinct().Count() == 11 && slots.Count == 11)
                return slots.Select(entry => entry.Row);

            if (eligible.Count == 11 && (eligible.Count == rows.Count || eligible.All(row => SelectionIndex(row) is >= 0 and <= 11)))
                return eligible;

            // The fixture lineup has names and IDs, but only the saved tactics have positions.
            if (fixtureLineup.Count == 11)
            {
                var startingNames = new HashSet<string>(fixtureLineup.Select(PlayerKey), StringComparer.OrdinalIgnoreCase);
                if (startingNames.Count == 11 && !startingNames.Contains(null))
                    return eligible.Where(row => startingNames.Contains(PlayerKey(row)));
            }
            return Array.Empty<GameRecord>();
        }

        private static int? SelectionIndex(GameRecord row) =>
            int.TryParse(row.Get("TeamSelectionIndex"), NumberStyles.Integer, CultureInfo.InvariantCulture, out int index) ? index : null;

        private static string PlayerKey(GameRecord row) =>
            ReadPersonId(row.Get(PersonId))?.ToString(CultureInfo.InvariantCulture) ?? Find(row, NamePaths);

        private static Starter ReadStarter(GameRecord row, bool archived)
        {
            string name = Find(row, NamePaths);
            if (name == null || !TryRowPosition(row, out var position, out int line, out int side, archived)) return null;
            var id = ReadPersonId(row.Get(PersonId)) ?? ReadPersonId(row.Get("Person.UniqueID"));
            return new Starter(name, id, position, line, side);
        }

        private static MatchXI BuildXI(GameRecord fixture, List<Starter> starters)
        {
            if (starters.Count != 11 || starters.Any(player => player == null) ||
                starters.Count(p => p.Line == 0) != 1 ||
                starters.Select(p => p.Key).Distinct(StringComparer.OrdinalIgnoreCase).Count() != 11 ||
                starters.GroupBy(p => p.Line).Any(group => group.Count() > 5)) return null;

            var ordered = starters.OrderBy(p => p.Line).ThenBy(p => p.Side).ToArray();
            string numeric = string.Join("-", ordered.Where(p => p.Line > 0).GroupBy(p => p.Line).Select(g => g.Count()));
            string declared = SeasonDataBuilder.Text(fixture.Get(Formation));
            string detected = declared == null ? "" : FormationToken.Match(declared).Value.Replace(" ", "").Replace('–', '-');
            return new MatchXI(numeric, declared != null && (detected == numeric || Formations.Digits(detected) is { } said && said == Formations.Name(ordered.Select(p => p.Position))) ? declared : numeric, ordered);
        }

        private static string Find(GameRecord row, IEnumerable<string> keys) =>
            keys.Select(path => SeasonDataBuilder.Text(row.Get(path))).FirstOrDefault(text => text != null);

        public static uint? ReadPersonId(string raw) =>
            TrophyPack.DatabaseId(raw?.StartsWith("r-", StringComparison.OrdinalIgnoreCase) == true ? raw.Substring(2) : raw);

        private static bool TryRowPosition(GameRecord row, out string position, out int line, out int side, bool archived = false)
        {
            foreach (var path in PositionPaths)
                if (TryPosition(SeasonDataBuilder.Text(row.Get(path)), out position, out line, out side)) return true;
            if (archived &&
                (TryStoredPosition(row.Get("Position"), out position, out line, out side) ||
                 TryStoredPosition(row.Get("Position.Value"), out position, out line, out side))) return true;
            position = null;
            line = side = 0;
            return false;
        }

        private static bool TryStoredPosition(string raw, out string position, out int line, out int side)
        {
            raw = raw?.Trim();
            bool hex = raw?.StartsWith("0x", StringComparison.OrdinalIgnoreCase) == true;
            uint.TryParse(hex ? raw.Substring(2) : raw, hex ? NumberStyles.HexNumber : NumberStyles.Integer,
                CultureInfo.InvariantCulture, out uint mask);
            // FM's exact position masks. Combined positions here describe a specific slot.
            string slot = mask switch
            {
                0x1 => "GK", 0x4 => "DR", 0x8 => "DL", 0x10 => "DC", 0x20 => "WBR", 0x40 => "WBL",
                0x80 => "DMC", 0x100 => "MR", 0x200 => "ML", 0x400 => "MC",
                0x800 => "AMR", 0x1000 => "AML", 0x2000 => "AMC", 0x4000 => "STC",
                0x100010 => "DCL", 0x200010 => "DCR", 0x100080 => "DMCL", 0x200080 => "DMCR",
                0x100400 => "MCL", 0x200400 => "MCR", 0x102000 => "AMCL", 0x202000 => "AMCR",
                0x104000 => "STCL", 0x204000 => "STCR", _ => null,
            };
            return TryPosition(slot, out position, out line, out side);
        }

        private static bool TryPosition(string raw, out string position, out int line, out int side)
        {
            position = null;
            line = side = 0;
            if (raw == null) return false;
            string token = new string(raw.Where(char.IsLetter).ToArray()).ToUpperInvariant();
            token = token switch
            {
                "GOALKEEPER" or "골키퍼" => "GK",
                "CENTREBACK" or "CENTERBACK" or "CENTRALDEFENDER" => "DC",
                "LEFTBACK" => "DL", "RIGHTBACK" => "DR",
                "DEFENSIVEMIDFIELDER" or "DEFENSIVEMIDFIELDCENTRE" => "DMC",
                "CENTRALMIDFIELDER" or "MIDFIELDCENTRE" => "MC",
                "ATTACKINGMIDFIELDER" or "ATTACKINGMIDFIELDCENTRE" => "AMC",
                "LEFTWINGER" or "ATTACKINGMIDFIELDLEFT" => "AML",
                "RIGHTWINGER" or "ATTACKINGMIDFIELDRIGHT" => "AMR",
                "STRIKER" or "CENTREFORWARD" or "FORWARDCENTRE" => "STC",
                _ => token,
            };
            var match = PositionToken.Match(token);
            if (!match.Success) return false;
            line = match.Groups["band"].Value switch { "GK" => 0, "D" or "SW" => 1, "DM" or "WB" => 2, "M" => 3, "AM" => 4, _ => 5 };
            side = match.Groups["side"].Value switch { "L" => -2, "CL" or "LC" => -1, "R" => 2, "CR" or "RC" => 1, _ => 0 };
            position = token;
            return true;
        }

        private static Starter[] AssignPositions(Starter[][] matches)
        {
            var group = new Dictionary<string, PlayerCount>(StringComparer.OrdinalIgnoreCase);
            foreach (var match in matches)
                for (int slot = 0; slot < match.Length; slot++)
                {
                    var player = match[slot];
                    if (!group.TryGetValue(player.Key, out var count))
                        group.Add(player.Key, count = new PlayerCount(player, new int[11]));
                    count.Counts[slot]++;
                }
            // One player is visited once. Each state assigns a different subset of the 11 slots.
            // This maximizes total starts without putting the same player in multiple positions.
            var states = new Selection[1 << 11];
            states[0] = new Selection(0, null, null, -1);
            foreach (var entry in group.Values)
                for (int mask = states.Length - 2; mask >= 0; mask--)
                {
                    var prior = states[mask];
                    if (prior == null) continue;
                    for (int slot = 0; slot < 11; slot++)
                    {
                        int bit = 1 << slot;
                        int starts = entry.Counts[slot];
                        if (starts == 0 || (mask & bit) != 0) continue;
                        int next = mask | bit;
                        long score = prior.Score + starts;
                        if (states[next] == null || score > states[next].Score)
                            states[next] = new Selection(score, prior, entry.Player, slot);
                    }
                }
            if (states[^1] == null) return null;
            var chosen = new Starter[11];
            for (var link = states[^1]; link.Slot >= 0; link = link.Previous)
                chosen[link.Slot] = link.Player;
            return chosen;
        }
    }
}
