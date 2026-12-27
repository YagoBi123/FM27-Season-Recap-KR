using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    /// <summary>goal-rows-v1: who scored in the match on now, for each side of the score. FM names event kinds by number and only 1 (a plain goal) is certain, so an own goal
    /// (PC 12-28: 1-1 and one name) and a goal of another kind are worked out from the score, the squads and the men's own goals, the way live/app.js does it. No UI types.</summary>
    internal static class LiveGoals
    {
        internal sealed class Row { internal string Who, Time; internal bool Home, Own; }

        /// <param name="missing">Goals of the score nobody could be named for.</param>
        internal static List<Row> Of(LiveMatch.Detail m, out int missing)
        {
            var rows = new List<Row>(); missing = 0; if (m == null) return rows;
            foreach (bool home in new[] { true, false })
                foreach (var i in (home ? m.hInc : m.aInc) ?? new List<LiveMatch.Inc>())
                {
                    int kind = LiveMatch.GoalIncidentKind(i?.type); if (kind == 0 || string.IsNullOrWhiteSpace(i.p)) continue;
                    bool own = kind == 2, forHome = home;
                    if (own) { if (In(m, true, i.p)) forHome = false; else if (In(m, false, i.p)) forHome = true; }
                    Add(rows, i.p, i.time, forHome, own);
                }
            foreach (bool home in new[] { true, false })
            {
                // More names than goals: one was ruled out and is still in FM's list. The man who has fewer goals than rows loses his last one.
                for (int over = rows.Count(r => r.Home == home) - Whole(home ? m.hs : m.@as); over > 0; over--)
                {
                    int at = rows.FindLastIndex(r => r.Home == home && !r.Own && Man(m, home, r.Who)?.goals is int real && real < rows.Count(x => x.Home == home && !x.Own && x.Who == r.Who));
                    if (at < 0) break; rows.RemoveAt(at);
                }
                int need = Whole(home ? m.hs : m.@as) - rows.Count(r => r.Home == home);
                if (need > 0) need -= ByKind(m, home, need, rows);
                if (need > 0) need -= ByText(m, home, need, rows);
                missing += Math.Max(0, need);
            }
            return rows;
        }

        // One unknown kind, exactly as often as goals are missing. An own goal may lie in either side's list; the man's squad tells. A kind with a second name
        // (a change of players) or of a man sent off is something else, and where two kinds would fit nobody is named.
        private static int ByKind(LiveMatch.Detail m, bool home, int need, List<Row> rows)
        {
            var mine = Kinds(home ? m.hInc : m.aInc, need); var theirs = Kinds(home ? m.aInc : m.hInc, need);
            bool Own(List<LiveMatch.Inc> g) => g.All(i => In(m, !home, i.p) && !In(m, home, i.p) && string.IsNullOrWhiteSpace(i.p2) && Man(m, !home, i.p)?.red != true);
            var own = mine.Concat(theirs).Where(Own).ToList();
            var plain = mine.Where(g => g.All(i => In(m, home, i.p) && (Man(m, home, i.p)?.goals ?? 0) >= rows.Count(r => r.Home == home && !r.Own && r.Who == i.p) + g.Count(j => j.p == i.p))).ToList();
            if (own.Count + plain.Count != 1) return 0;
            foreach (var i in (own.Count == 1 ? own : plain)[0]) Add(rows, i.p, i.time, home, own.Count == 1);
            return need;
        }
        private static List<List<LiveMatch.Inc>> Kinds(List<LiveMatch.Inc> list, int need) => (list ?? new List<LiveMatch.Inc>())
            .Where(i => i != null && !string.IsNullOrWhiteSpace(i.p) && LiveMatch.IsUnknownNumericIncident(i.type ?? "")).GroupBy(i => i.type.Trim()).Where(g => g.Count() == need).Select(g => g.ToList()).ToList();

        // FM's own line of scorers, where it marks an own goal in words.
        private static int ByText(LiveMatch.Detail m, bool home, int need, List<Row> rows)
        {
            int found = 0; if (string.IsNullOrWhiteSpace(m.scorers)) return 0;
            foreach (string part in m.scorers.Split(',', ';', '\n', '|'))
            {
                if (found == need) break; if (part.IndexOf("자책", StringComparison.Ordinal) < 0 && part.IndexOf("(og", StringComparison.OrdinalIgnoreCase) < 0 && part.IndexOf("o.g.", StringComparison.OrdinalIgnoreCase) < 0) continue;
                var men = ((home ? m.aMen : m.hMen) ?? new List<LiveMatch.Man>()).Where(p => !string.IsNullOrWhiteSpace(p?.name) && part.IndexOf(Last(p.name), StringComparison.OrdinalIgnoreCase) >= 0).ToList();
                if (men.Count != 1) continue; int minute = SubSide.MinuteIn(part);
                if (rows.Any(r => r.Own && r.Home == home && r.Who == men[0].name)) continue;
                Add(rows, men[0].name, minute > 0 ? minute.ToString(System.Globalization.CultureInfo.InvariantCulture) : "", home, true); found++;
            }
            return found;
        }

        /// <summary>The rows of unknown kinds as they came, for the log: this is how FM's number for an own goal is learned.</summary>
        internal static string Unknown(LiveMatch.Detail m)
        {
            string Side(string name, List<LiveMatch.Inc> list) => name + ":" + string.Join(" ", (list ?? new List<LiveMatch.Inc>()).Where(i => i != null && LiveMatch.IsUnknownNumericIncident(i.type ?? "")).Take(12).Select(i => "[" + i.type + " " + i.time + " " + i.p + (string.IsNullOrWhiteSpace(i.p2) ? "" : " / " + i.p2) + "]"));
            return Side("home", m.hInc) + " " + Side("away", m.aInc) + " text:" + m.scorers;
        }

        private static void Add(List<Row> rows, string who, string time, bool home, bool own) => rows.Add(new Row { Who = who, Time = time, Home = home, Own = own });
        private static string Last(string name) { name = name.Trim(); int at = name.LastIndexOf(' '); return at < 0 ? name : name.Substring(at + 1); }
        private static int Whole(string raw) => int.TryParse(raw, out int n) ? n : 0;
        private static bool In(LiveMatch.Detail m, bool home, string name) => LiveMatch.SideHasPlayer(home ? m.hMen : m.aMen, home ? m.hBench : m.aBench, name);
        private static LiveMatch.Man Man(LiveMatch.Detail m, bool home, string name) => (home ? m.hMen : m.aMen)?.Find(p => p?.name == name);
    }
}
