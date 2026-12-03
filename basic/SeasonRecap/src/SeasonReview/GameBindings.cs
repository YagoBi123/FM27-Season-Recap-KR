using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using SI.Bindable;
using SI.Bindable.Reference.Core;
using Il2CppList = Il2CppSystem.Collections.Generic;

namespace SeasonReview
{
    /// <summary>Queries award histories the running FM build declares on its own reference types.</summary>
    internal static partial class GameBindings
    {
        private const BindingFlags StaticMembers = BindingFlags.Public | BindingFlags.Static | BindingFlags.DeclaredOnly;
        private sealed record Property(Type Owner, uint Id, string Name);
        private sealed record HistorySpec(ListSpec[] Lists, string[] Contexts);
        private static readonly Dictionary<string, Property[]> Properties = new(StringComparer.Ordinal);
        private static readonly Dictionary<string, HistorySpec> Histories = new(StringComparer.Ordinal);
        private static readonly Dictionary<string, string[]> EntryPaths = new(StringComparer.Ordinal);

        public static string CompetitionIdProperty() =>
            AwardHistory.IdProperties.FirstOrDefault(id => Has(GetProperties("FM.UI.CompReference"), id));

        public static string ClubIdProperty() =>
            AwardHistory.IdProperties.Concat(new[] { "ClubUniqueID", "ClubUniqueId" })
                .FirstOrDefault(id => Has(GetProperties("FM.UI.ClubReference"), id));

        public static string FixtureFinalProperty(string type) =>
            new[] { "IsCupFinal", "IsCompetitionFinal", "IsFinalMatch", "IsFinal" }
                .FirstOrDefault(name => Has(GetProperties(type), name));

        public static ListSpec SeasonHonours(string type)
        {
            var names = GetProperties(type);
            var path = new[] { "ClubSeasonSummaryCompetitions", "SeasonSummaryCompetitions" }
                .FirstOrDefault(name => Has(names, name));
            if (path == null)
            {
                if (type is not ("FM.UI.TeamReference" or "FM.UI.ClubReference")) return null;
                var summary = new[] { "ClubSeasonSummary", "SeasonSummary" }.FirstOrDefault(name => Has(names, name));
                return summary == null ? null : new ListSpec
                {
                    Path = summary, Key = SeasonSpec.SummaryObject, Item = new Spec { SeasonHonours = true }, MaxItems = 1,
                };
            }
            var items = new Spec().Value("Competition.Name", "CompetitionLongName", "DisplayString", "Results");
            return new ListSpec { Path = path, Key = SeasonSpec.Honours, Item = items, MaxItems = 20 };
        }

        public static ListSpec[] Lists(string type) => History(type).Lists;

        public static bool IsAwardDefinition(string type) => type.EndsWith(".AwardReference", StringComparison.Ordinal);

        private static HistorySpec History(string type)
        {
            if (Histories.TryGetValue(type, out var cached)) return cached;

            var lists = new List<ListSpec>();
            var contexts = new HashSet<string>(StringComparer.Ordinal);
            foreach (var property in GetProperties(type).Where(p => AwardHistory.IsHistoryProperty(p.Name) ||
                IsAwardDefinition(type) && (p.Name is "History" or "Winners" or "PastWinners" or "WinnerHistory" or "PreviousWinners")))
            {
                try
                {
                    var kind = property.Owner.GetMethod("GetPropertyTypeInternal", StaticMembers);
                    if (kind?.Invoke(null, new object[] { property.Id }) is not BindingKind binding || !binding.IsList)
                        continue;

                    var required = DeclaredContexts(property);
                    if (required.Any(name => !SupportsContext(type, name))) continue;
                    contexts.UnionWith(required);
                    var spec = new Spec { AwardEntry = true };
                    var list = new ListSpec { Path = property.Name, Key = AwardHistory.ListPrefix + property.Name, Item = spec, MaxItems = 48 };
                    lists.Add(list);
                    if (lists.Count == 4) break;
                }
                catch (Exception) { /* optional data on this game build */ }
            }
            Plugin.L.LogDebug($"Award history properties on {type}: {string.Join(", ", lists.Select(list => list.Path))}");
            return Histories[type] = new HistorySpec(lists.ToArray(), contexts.ToArray());
        }

        public static void AddHistoryContexts(string type, int year, Dictionary<string, object> contexts)
        {
            foreach (var name in History(type).Contexts)
            {
                if (name is "Year" or "SeasonYear" or "AwardYear") contexts.TryAdd(name, year);
                else if (name is "YearIndex" or "ViewID") contexts.TryAdd(name, 0);
                else contexts.TryAdd(name, Spec.Self);
            }
        }

        private static bool SupportsContext(string type, string name) =>
            name is "Year" or "SeasonYear" or "AwardYear" or "YearIndex" or "ViewID" ||
            name == "club" && type.EndsWith("ClubReference", StringComparison.Ordinal) ||
            name == "team" && type.EndsWith("TeamReference", StringComparison.Ordinal) ||
            (name is "person" or "player" or "manager") && type.EndsWith("PersonReference", StringComparison.Ordinal) ||
            (name is "comp" or "competition") && type.EndsWith("CompReference", StringComparison.Ordinal);

        private static IEnumerable<string> DeclaredContexts(Property property)
        {
            var method = property.Owner.GetMethod("GetContextsInternal", StaticMembers);
            if (method == null) yield break;
            var declared = new Il2CppList.List<ContextID>();
            method.Invoke(null, new object[] { property.Id, declared });
            for (int i = 0; i < declared.Count; i++)
            {
                var id = declared[i];
                yield return id.GetIdentifierSet()?.GetInfo(id.id)?.Name;
            }
        }

        public static IEnumerable<string> PathsForEntry(string type, GameRecord record)
        {
            if (!EntryPaths.TryGetValue(type, out var paths))
            {
                var names = GetProperties(type);
                EntryPaths[type] = paths = AwardHistory.EntryPaths.Where(path => Has(names, FirstSegment(path))).ToArray();
            }
            // Dynamic records expose their fields directly instead of declaring static properties.
            return AwardHistory.EntryPaths.Where(path => record.Get(path) == null &&
                (paths.Contains(path, StringComparer.Ordinal) ||
                    path.Contains('.') && record.Values.ContainsKey(FirstSegment(path))));
        }

        private static string FirstSegment(string path) => path.Split('.', 2)[0];

        private static bool Has(Property[] properties, string name) =>
            properties.Any(property => property.Name == name);

        /// <summary>Names the game's binding system declares on a type (and its bases); null while that list is not
        /// available yet (before the first read) or the type is unknown. For the patch check (Compat).</summary>
        public static HashSet<string> PropertyNames(string typeName)
        {
            if (Bindings.Node.s_propertyIdentifierSet == null) return null;
            var found = GetProperties(typeName);
            return found.Length == 0 ? null : new HashSet<string>(found.Select(p => p.Name), StringComparer.Ordinal);
        }

        private static Property[] GetProperties(string typeName)
        {
            if (Properties.TryGetValue(typeName, out var cached)) return cached;
            var byName = new Dictionary<string, Property>(StringComparer.Ordinal);
            try
            {
                var identifiers = Bindings.Node.s_propertyIdentifierSet;
                if (identifiers == null) return Array.Empty<Property>();
                var type = typeof(FM.UI.GameReference).Assembly.GetType(typeName, throwOnError: false);
                for (; type != null; type = type.BaseType)
                {
                    var method = type.GetMethod("GetPropertiesInternal", StaticMembers);
                    if (method == null) continue;
                    var declared = new Il2CppList.List<PropertyID>();
                    method.Invoke(null, new object[] { declared });
                    for (int i = 0; i < declared.Count; i++)
                    {
                        uint id = declared[i].id;
                        var name = identifiers.GetInfo(id)?.Name;
                        if (name != null && !HiddenValues.IsHidden(name))
                            byName.TryAdd(name, new Property(type, id, name));
                    }
                }
            }
            catch (Exception) { /* older interop assemblies may omit discovery metadata */ }
            return Properties[typeName] = byName.Values.ToArray();
        }
    }
}
