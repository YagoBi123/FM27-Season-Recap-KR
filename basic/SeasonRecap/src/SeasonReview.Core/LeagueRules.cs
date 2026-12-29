using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    /// <summary>
    /// Typical end-of-season places of well-known leagues, used to colour the league table when
    /// the game does not give each team's fate (for example during the season). Only a guide:
    /// cup winners and rule changes can move a place, so the game's own fate always comes first.
    /// </summary>
    internal static class LeagueRules
    {
        private sealed record Rule(string[] Names, int Teams, int Champion, int[] Europe, int[] Europe2, int[] Europe3,
            int[] Up, int[] PlayOff, int Down);

        private static int[] Places(int from, int to) => Enumerable.Range(from, to - from + 1).ToArray();

        // Europe / Europe2 / Europe3: the first, second and third continental competitions
        // (Champions League, Europa League, Conference League in Europe). Down: the last N places.
        private static readonly Rule[] Rules =
        {
            new(new[] { "premier league", "프리미어 리그", "프리미어리그" }, 20, 1, Places(1, 4), new[] { 5 }, new[] { 6 }, null, null, 3),
            new(new[] { "championship", "챔피언십", "챔피언쉽" }, 24, 1, null, null, null, new[] { 2 }, Places(3, 8), 3),
            new(new[] { "league one", "리그 원", "리그원" }, 24, 1, null, null, null, new[] { 2 }, Places(3, 8), 4),
            new(new[] { "league two", "리그 투", "리그투" }, 24, 1, null, null, null, new[] { 2, 3 }, Places(4, 9), 2),
            new(new[] { "national league", "내셔널 리그" }, 24, 1, null, null, null, null, Places(2, 7), 4),
            new(new[] { "la liga", "laliga", "라리가" }, 20, 1, Places(1, 4), new[] { 5 }, new[] { 6 }, null, null, 3),
            new(new[] { "serie a", "세리에 a" }, 20, 1, Places(1, 4), new[] { 5 }, new[] { 6 }, null, null, 3),
            new(new[] { "bundesliga", "분데스리가" }, 18, 1, Places(1, 4), new[] { 5 }, new[] { 6 }, null, new[] { 16 }, 2),
            new(new[] { "ligue 1", "리그 1", "리그앙" }, 18, 1, Places(1, 4), new[] { 5 }, new[] { 6 }, null, new[] { 16 }, 2),
            new(new[] { "eredivisie", "에레디비시" }, 18, 1, Places(1, 2), new[] { 3 }, new[] { 4, 5 }, null, new[] { 16 }, 2),
            new(new[] { "k league 1", "k리그1", "k리그 1" }, 12, 1, Places(1, 3), null, null, null, new[] { 10, 11 }, 1),
            new(new[] { "k league 2", "k리그2", "k리그 2" }, 13, 1, null, null, null, null, Places(2, 5), 0),
        };

        /// <summary>True for a top division that sends teams to continental competitions (Premier League, La Liga …).</summary>
        public static bool IsTopFlight(string division) => Find(division, 0) is { } rule && rule.Europe != null;

        /// <summary>True for a recognised league below the top division (it has promotion places).</summary>
        public static bool IsLowerLeague(string division) => Find(division, 0) is { } rule && rule.Europe == null;

        private static Rule Find(string division, int teams)
        {
            if (string.IsNullOrWhiteSpace(division)) return null;
            var name = division.ToLowerInvariant();
            var rule = Rules
                .Select(r => (Rule: r, Match: r.Names.Where(n => name.Contains(n)).Select(n => n.Length).DefaultIfEmpty(0).Max()))
                .Where(x => x.Match > 0)
                .OrderByDescending(x => x.Match).Select(x => x.Rule).FirstOrDefault();
            if (rule == null || teams > 0 && Math.Abs(rule.Teams - teams) > 4) return null;
            return rule;
        }

        // As in LiveHub, an early down mark may be just the first club already relegated.
        // Once the full schedule has been played, do not add guessed relegations to official ones.
        internal static bool FinalZones(SeasonData d) => d.TeamZones.Count > 0 && d.Standings.Count > 1
            && d.Standings.All(r => (r.Record?.Played ?? 0) >= 2 * (d.Standings.Count - 1));

        internal static string TableZone(SeasonData d, string team, int? rank, bool finalZones, out bool guessed)
        {
            guessed = false;
            if (team != null && d.TeamZones.TryGetValue(team, out var official)) return official;
            if (rank is not int place) return null;
            var zone = Zone(d.Division, d.Standings.Count, place);
            if (finalZones && zone == "down") return null;
            guessed = zone != null;
            return zone;
        }

        /// <summary>The zone of a place (champion, europe, up, playoff, down) by the usual rules, or null.</summary>
        public static string Zone(string division, int teams, int position)
        {
            if (string.IsNullOrWhiteSpace(division) || teams <= 1 || position <= 0) return null;
            var name = division.ToLowerInvariant();
            // "premier league" also sits inside other names; the longest matching name wins.
            var rule = Rules
                .Select(r => (Rule: r, Match: r.Names.Where(n => name.Contains(n)).Select(n => n.Length).DefaultIfEmpty(0).Max()))
                .Where(x => x.Match > 0)
                .OrderByDescending(x => x.Match).Select(x => x.Rule).FirstOrDefault();
            if (rule == null) return null;
            if (Math.Abs(rule.Teams - teams) > 4) return null; // another competition with a similar name
            if (rule.Champion > 0 && position == rule.Champion) return "champion";
            if (rule.Up != null && rule.Up.Contains(position)) return "up";
            if (rule.Europe != null && rule.Europe.Contains(position)) return "europe";
            if (rule.Europe2 != null && rule.Europe2.Contains(position)) return "europe2";
            if (rule.Europe3 != null && rule.Europe3.Contains(position)) return "europe3";
            if (rule.PlayOff != null && rule.PlayOff.Contains(position)) return "playoff";
            if (rule.Down > 0 && position > teams - rule.Down) return "down";
            return null;
        }
    }
}
