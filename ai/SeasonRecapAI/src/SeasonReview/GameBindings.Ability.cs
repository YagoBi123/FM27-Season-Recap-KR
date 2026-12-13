using System;
using System.Collections.Generic;
using System.Linq;
using SI.Bindable;
using SI.Bindable.Reference.Core;
using Il2CppList = Il2CppSystem.Collections.Generic;

namespace SeasonReview
{
    /// <summary>
    /// capa-probe-v1 (PC 12-09: "CurrentAbility" / "PotentialAbility" never answered on FM27). Runs only after the person turned
    /// 🔍 CA/PA 보기 on: walks the binding NAMES the game declares on its UI reference types, a few types per frame and never while
    /// FM is busy, and keeps the ability-like ones ("Type::Name", names only, never a value). When the player reference declares
    /// a current / potential ability name, Yagobi reads that one from then on. Once per session (again when switched on again).
    /// </summary>
    internal static partial class GameBindings
    {
        private static List<Type> _abTypes;
        private static int _abAt, _abScanned;
        private const int AbTypesPerFrame = 20;

        public static void AbilityProbeTick()
        {
            if (!HiddenValues.ProbeWanted) return;
            if (HiddenValues.AbilityMode < 1) { HiddenValues.ProbeWanted = false; _abTypes = null; HiddenValues.ProbeState = ""; return; }
            var identifiers = Bindings.Node.s_propertyIdentifierSet;
            if (identifiers == null) return; // the binding list is not up yet
            try
            {
                if (_abTypes == null)
                {
                    Type[] all;
                    try { all = typeof(FM.UI.GameReference).Assembly.GetTypes(); }
                    catch (System.Reflection.ReflectionTypeLoadException e) { all = e.Types.Where(t => t != null).ToArray(); }
                    _abTypes = all
                        .Where(t => t.Name.EndsWith("Reference", StringComparison.Ordinal) && t.GetMethod("GetPropertiesInternal", StaticMembers) != null)
                        .OrderBy(t => Priority(t.Name)).ThenBy(t => t.FullName, StringComparer.Ordinal).ToList();
                    _abAt = 0; _abScanned = 0; HiddenValues.AbilityProbeFound.Clear();
                    HiddenValues.ProbeState = "scan 0/" + _abTypes.Count;
                }
                int end = Math.Min(_abTypes.Count, _abAt + AbTypesPerFrame);
                for (; _abAt < end; _abAt++)
                {
                    var type = _abTypes[_abAt];
                    try
                    {
                        var declared = new Il2CppList.List<PropertyID>();
                        type.GetMethod("GetPropertiesInternal", StaticMembers).Invoke(null, new object[] { declared });
                        for (int i = 0; i < declared.Count; i++)
                        {
                            var name = identifiers.GetInfo(declared[i].id)?.Name;
                            if (name != null && AbilityLike(name) && HiddenValues.AbilityProbeFound.Count < 200)
                                HiddenValues.AbilityProbeFound.TryAdd(type.Name + "::" + name, 0);
                        }
                    }
                    catch (Exception) { /* a type without discovery metadata */ }
                    _abScanned++;
                }
                HiddenValues.ProbeState = "scan " + _abAt + "/" + _abTypes.Count;
                if (_abAt < _abTypes.Count) return;
                Adopt();
                HiddenValues.ProbeState = "done " + _abScanned + " types · " + HiddenValues.AbilityProbeFound.Count + " names · use " + string.Join(",", HiddenValues.CaNames) + " / " + string.Join(",", HiddenValues.PaNames);
                Plugin.L.LogInfo("[capa-probe] " + HiddenValues.ProbeState + " · " + string.Join(", ", HiddenValues.AbilityProbeFound.Keys.OrderBy(x => x, StringComparer.Ordinal)));
            }
            catch (Exception e) { HiddenValues.ProbeState = "fail " + e.GetType().Name; Plugin.L.LogWarning("[capa-probe] " + e.Message); }
            HiddenValues.ProbeWanted = false; _abTypes = null;
        }

        private static int Priority(string n) => n is "PersonReference" or "PlayerReference" ? 0 : n.Contains("Player") || n.Contains("Person") ? 1 : n.Contains("Editor") || n.StartsWith("IGE", StringComparison.Ordinal) ? 2 : 3;

        private static readonly string[] NotAbility = { "availab", "adaptab", "readab", "reachab", "interactab", "capab", "probab", "suitab", "reliab", "visib", "sortab", "scrollab", "stab", "unhappiness", "fee", "affiliate", "ban", "conversation", "exchange" };
        private static bool AbilityLike(string name)
        {
            var n = name.ToLowerInvariant();
            if (n is "ca" or "pa" or "ability" or "potential") return true;
            if (!n.Contains("abilit") && !n.Contains("potential")) return false;
            foreach (var x in NotAbility) if (n.Contains(x)) return false;
            return true;
        }

        /// <summary>From what the player / person reference declares: a current and a potential ability name (exact names first;
        /// never star / rating / string / text / range / comparison variants, which are not the 1-200 number).</summary>
        private static void Adopt()
        {
            var mine = HiddenValues.AbilityProbeFound.Keys
                .Where(k => k.StartsWith("PlayerReference::", StringComparison.Ordinal) || k.StartsWith("PersonReference::", StringComparison.Ordinal))
                .Select(k => k.Substring(k.IndexOf("::", StringComparison.Ordinal) + 2)).Distinct(StringComparer.Ordinal).ToList();
            bool Plain(string n) { var l = n.ToLowerInvariant(); return !(l.Contains("star") || l.Contains("rating") || l.Contains("string") || l.Contains("text") || l.Contains("range") || l.Contains("compar") || l.Contains("role") || l.Contains("position") || l.Contains("scout")); }
            string[] Pick(Func<string, bool> want, string exact) =>
                mine.Where(want).Where(Plain).OrderBy(n => n.Equals(exact, StringComparison.OrdinalIgnoreCase) ? 0 : n.Length).Take(3).ToArray();
            var ca = Pick(n => { var l = n.ToLowerInvariant(); return l.Contains("currentabilit") || l == "ability" || l == "ca"; }, "CurrentAbility");
            var pa = Pick(n => { var l = n.ToLowerInvariant(); return l.Contains("potentialabilit") || l == "potential" || l == "pa"; }, "PotentialAbility");
            if (ca.Length > 0) HiddenValues.CaNames = ca;
            if (pa.Length > 0) HiddenValues.PaNames = pa;
            if (ca.Length > 0 || pa.Length > 0) LiveHub.RequestRefresh();
        }
    }
}
