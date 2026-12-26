using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    /// <summary>
    /// recap-crest-past-v1 (jacob 12-11 "1번은 잘나오는데 2번에는 안나오네"): club ids by team name for our country's
    /// divisions, so the crests of last seasons' opponents (now in another division) can be found. The season read
    /// only knows the ids of this season's league table and fixtures. Read once per FM run and career (a small list:
    /// division names, then each team's name and club id), kept in memory only. The same FM paths as world-v1's walk.
    /// </summary>
    internal static class ClubIdBook
    {
        public const string NationKey = "ClubIdNat", CompsKey = "ClubIdComps", TeamsKey = "ClubIdTeams";
        private const int MaxComps = 8, MaxTeams = 30, MaxTries = 2;
        private static readonly object Gate = new();
        private static Dictionary<string, uint> _ids = new(StringComparer.Ordinal);
        private static string _career;
        private static int _tries;
        private static bool _filled;

        /// <summary>True while the list is still worth asking for (not filled yet, and not given up on).</summary>
        public static bool Wanted { get { lock (Gate) return !_filled && _tries < MaxTries; } }

        /// <summary>Adds the small country-wide team list to a season read, only while it is wanted.</summary>
        public static void AddTo(Spec spec)
        {
            if (!Wanted) return;
            var team = new Spec().Value("Name", "Club.UniqueId");
            var comp = new Spec().Value("Name").List("TeamList", team, MaxTeams, TeamsKey);
            spec.Object(SeasonSpec.Division + ".Nation", new Spec().Context("Gender", 0).Context("human", Spec.Human)
                .List("DivisionList", comp, MaxComps, CompsKey), NationKey);
        }

        /// <summary>Takes the list from a finished read (any thread). A read without it changes nothing.</summary>
        public static void Read(GameRecord r, string career)
        {
            var nation = r.Items(NationKey).FirstOrDefault();
            lock (Gate)
            {
                if (career != _career) { _career = career; _ids = new Dictionary<string, uint>(StringComparer.Ordinal); _filled = false; _tries = 0; }
                if (nation == null) return;
                _tries++;
                int before = _ids.Count;
                foreach (var comp in nation.Items(CompsKey))
                    foreach (var t in comp.Items(TeamsKey))
                        if (SeasonDataBuilder.Text(t.Get("Name")) is string name && TrophyPack.DatabaseId(t.Get("Club.UniqueId")) is uint id)
                            _ids.TryAdd(name, id);
                if (_ids.Count >= 20) _filled = true;
                if (_ids.Count > before) LiveHub.Trace?.Invoke($"Club ids: {_ids.Count} teams of our country's divisions");
            }
        }

        public static bool TryGet(string name, out uint id)
        {
            lock (Gate) return _ids.TryGetValue(name ?? "", out id);
        }

        /// <summary>Gives last seasons' opponents their club ids (saved with the season, or from the country list), so the
        /// crest lookup and the 상대 전적 table find them. This season's own ids are never replaced.</summary>
        public static int AddPastOpponents(SeasonData data)
        {
            int added = 0;
            // crest-first-v1: rivals from another division have a name only; the country list knows their id
            foreach (var name in data.RivalsFierce.Concat(data.RivalsOther))
                if (name != null && !data.TeamIds.ContainsKey(name) && TryGet(name, out var rival)) { data.TeamIds[name] = rival; added++; }
            foreach (var season in data.PastSeasons)
            {
                foreach (var name in season.Opponents?.Keys ?? Enumerable.Empty<string>())
                {
                    if (name == null || data.TeamIds.ContainsKey(name)) continue;
                    if (season.TeamIds != null && season.TeamIds.TryGetValue(name, out var saved)) { data.TeamIds[name] = saved; added++; }
                    else if (TryGet(name, out var id)) { data.TeamIds[name] = id; added++; }
                }
            }
            return added;
        }

        /// <summary>Tests only.</summary>
        internal static void Reset() { lock (Gate) { _ids = new Dictionary<string, uint>(StringComparer.Ordinal); _career = null; _filled = false; _tries = 0; } }
    }
}
