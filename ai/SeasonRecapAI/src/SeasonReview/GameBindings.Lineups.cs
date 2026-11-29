using System;
using System.Collections.Generic;
using System.Linq;
using SI.Bindable;
using SI.Bindable.Reference.Core;

namespace SeasonReview
{
    internal static partial class GameBindings
    {
        private static readonly Dictionary<(string Type, bool Home, bool TeamContext), MatchBindings> MatchSpecs = new();
        internal sealed record MatchBindings(string Formation, ListSpec[] Players);

        internal static string PersonIdProperty() =>
            AwardHistory.IdProperties.Concat(new[] { "PersonUniqueID", "PersonUniqueId", "UniquePersonID", "UniqueIDString" })
                .FirstOrDefault(name => Has(GetProperties("FM.UI.PersonReference"), name));

        internal static MatchBindings MatchLineup(string type, bool home, bool teamContext)
        {
            var key = (type, home, teamContext);
            if (MatchSpecs.TryGetValue(key, out var known)) return known;
            string side = home ? "Home" : "Away";
            var properties = GetProperties(type);
            const string archivedTactics = "PastMatchPlayerTacticData";
            string fixtureLineup = side + "Lineup";
            if (teamContext && Has(properties, archivedTactics))
            {
                // FM27 exposes these collections as Value bindings. Their elements are
                // PastMatchTacticPlayerReference and FixtureLineupReference, respectively.
                var lists = new List<ListSpec>
                {
                    new() { Path = archivedTactics, Key = MatchLineups.ArchivedTactics, MaxItems = 30,
                        Item = new Spec { PlayerPath = "Player" }.Value("Player.Name", "Position", "TeamSelectionIndex", "MatchWasSubbedOn") },
                };
                if (Has(properties, fixtureLineup))
                    lists.Add(new ListSpec { Path = fixtureLineup, Key = MatchLineups.FixtureLineup, MaxItems = 30,
                        Item = new Spec { PlayerPath = "Player" }.Value("Player.Name") });
                return MatchSpecs[key] = new MatchBindings(null, lists.ToArray());
            }

            var candidates = new List<(string Path, bool Starting)>();
            var formations = new List<string>();
            Find(type, "", false, 0);
            var players = candidates.OrderByDescending(p => p.Starting)
                .ThenBy(p => p.Path.Count(c => c == '.')).Take(2)
                .Select(p => new ListSpec
                {
                    Path = p.Path,
                    Key = (p.Starting ? MatchLineups.Starting : MatchLineups.Roster) + p.Path,
                    Item = new Spec { MatchPlayer = true },
                    MaxItems = p.Starting ? 18 : 28,
                }).ToArray();
            Plugin.L.LogDebug($"Match XI {type} {side}: {string.Join(", ", players.Select(p => p.Path))}");
            return MatchSpecs[key] = new MatchBindings(formations.FirstOrDefault(), players);

            void Find(string owner, string prefix, bool sideKnown, int depth)
            {
                if (depth > 3 || owner == null) return;
                foreach (var prop in GetProperties(owner))
                {
                    string name = prop.Name;
                    if (name.Contains(home ? "Away" : "Home", StringComparison.OrdinalIgnoreCase)) continue;
                    bool sideProperty = name.Contains(side, StringComparison.OrdinalIgnoreCase);
                    bool correctSide = sideKnown || sideProperty;
                    bool teamMatchData = EndsAs(name, "Match", "MatchData", "MatchDetails", "MatchStats", "MatchStatistics",
                        "MatchReport", "FixtureData", "FixtureDetails", "Lineup", "Lineups", "TeamStats", "TeamData",
                        "LineupData", "TeamSelection", "MatchTeam", "Tactics", "MatchInfo", "MatchTeams",
                        "TeamAnalysis", "MatchAnalysis", "Analysis", "FullTime", "TeamReport", "Teams");
                    // A bare HomeTeam/AwayTeam under the fixture points at the club's current team.
                    if (depth > 0 && sideProperty && EndsAs(name, "Team", "Home", "Away")) teamMatchData = true;
                    bool formation = correctSide && EndsAs(name, "Formation", "FormationName", "FormationString", "StartingShape");
                    bool lineup = correctSide && EndsAs(name, "XI", "Starting11", "StartingEleven", "StartingPlayers", "StartingLineup",
                        "Lineup", "Players", "PlayerStats", "PlayerMatchStats", "PlayersMatchStats", "PlayerRatings", "Squad", "TeamSheet");
                    if (!teamMatchData && !formation && !lineup) continue;
                    if (name.Contains("Bench", StringComparison.OrdinalIgnoreCase) || name.Contains("Substitute", StringComparison.OrdinalIgnoreCase) ||
                        name.Contains("Current", StringComparison.OrdinalIgnoreCase) || name.Contains("Predicted", StringComparison.OrdinalIgnoreCase)) continue;
                    if (!TryKind(prop, out var kind)) continue;
                    string path = prefix + name;
                    if (lineup && kind.IsList)
                    {
                        bool starting = name.Contains("Starting", StringComparison.OrdinalIgnoreCase) || name.EndsWith("XI", StringComparison.OrdinalIgnoreCase);
                        candidates.Add((path, starting));
                    }
                    else if (!kind.IsList)
                    {
                        var member = kind.Type;
                        if (formation)
                        {
                            var properties = member?.FullName == null ? Array.Empty<Property>() : GetProperties(member.FullName);
                            var display = new[] { "Name", "FormationName", "DisplayString", "ShortName" }.FirstOrDefault(field => Has(properties, field));
                            formations.Add(display == null ? path : path + "." + display);
                        }
                        if (teamMatchData) Find(member?.FullName, path + ".", correctSide, depth + 1);
                    }
                }
            }
        }

        internal static IEnumerable<string> MatchPlayerPaths(string type, GameRecord record)
        {
            var names = GetProperties(type);
            var paths = MatchLineups.NamePaths.Concat(MatchLineups.PositionPaths).Concat(MatchLineups.StartPaths)
                .Concat(MatchLineups.SubstitutePaths);
            foreach (var path in paths)
            {
                var first = FirstSegment(path);
                if (record.Get(path) == null && (Has(names, first) || record.Values.ContainsKey(first)))
                    yield return path;
            }
        }

        internal static string MatchPlayerPersonPath(string type, GameRecord record)
        {
            var names = GetProperties(type);
            if (Has(names, "Person") || record.Values.ContainsKey("Person")) return "Person";
            if (Has(names, "Player") || record.Values.ContainsKey("Player")) return "Player";
            return type.EndsWith(".PersonReference", StringComparison.Ordinal) ? "" : null;
        }

        private static bool TryKind(Property property, out BindingKind kind)
        {
            kind = default;
            try
            {
                var method = property.Owner.GetMethod("GetPropertyTypeInternal", StaticMembers);
                if (method?.Invoke(null, new object[] { property.Id }) is not BindingKind resolved) return false;
                kind = resolved;
                return true;
            }
            catch (Exception) { return false; }
        }

        private static bool EndsAs(string text, params string[] endings) =>
            endings.Any(ending => text.EndsWith(ending, StringComparison.OrdinalIgnoreCase));
    }
}
