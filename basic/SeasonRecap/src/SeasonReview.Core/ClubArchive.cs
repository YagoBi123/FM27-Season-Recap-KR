using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    /// <summary>One season of the career in the in-game record room, at whichever club.</summary>
    internal sealed class ArchiveSeason
    {
        public string Season, Club, Division, Mvp, TopScorer, Zone;
        public int? Position, Teams, Won, Drawn, Lost, GoalsFor, GoalsAgainst, Points, TopScorerGoals, Crowd;
        public int? WinRun, UnbeatenRun, CleanSheets, BiggestWinMargin;
        public List<string> Titles = new();
        public List<SigningEntry> Signings;
        public string Home, Away;
        /// <summary>The season being played: it counts in the totals, never in the best and worst seasons.</summary>
        public bool Open;
        public string Key => Season + "|" + Club;
        public int? Played => Won + Drawn + Lost;
        public string Record => Played is null ? null : $"{Won}승 {Drawn}무 {Lost}패";
    }

    internal sealed class ArchivePlayer
    {
        public string Name;
        public int Seasons, Apps, Goals, Assists;
        public bool Here;
    }

    /// <summary>
    /// in-fm-archive-v1 (jacob 12-23): the club record room of the in-game panel. It only puts together what the review
    /// already read (the career journal, the season files and the player files of this career); it reads no file itself.
    /// </summary>
    internal sealed class ClubArchive
    {
        /// <summary>Newest first.</summary>
        public List<ArchiveSeason> Seasons = new();
        public List<ArchivePlayer> Players = new();
        public List<(string Name, string Value, string Season)> Records = new();
        public List<(string Team, int Played, int Won, int Drawn, int Lost, int For, int Against)> Opponents = new();

        public int Won => Seasons.Sum(s => s.Won ?? 0);
        public int Drawn => Seasons.Sum(s => s.Drawn ?? 0);
        public int Lost => Seasons.Sum(s => s.Lost ?? 0);
        public int Titles => Seasons.Sum(s => s.Titles.Count);

        public static ClubArchive Build(SeasonData d)
        {
            var room = new ClubArchive();
            var rows = new Dictionary<string, ArchiveSeason>(StringComparer.Ordinal);
            ArchiveSeason Row(string season, string club)
            {
                string key = season + "|" + club;
                if (!rows.TryGetValue(key, out var row)) rows[key] = row = new ArchiveSeason { Season = season, Club = club };
                return row;
            }
            foreach (var j in d.CareerJournal.Where(j => j != null && !string.IsNullOrEmpty(j.Season)))
            {
                var r = Row(j.Season, j.Club);
                r.Division = j.Division; r.Position = j.Position; r.Teams = j.Teams; r.Zone = j.Zone;
                r.Won = j.Won; r.Drawn = j.Drawn; r.Lost = j.Lost; r.GoalsFor = j.GoalsFor; r.GoalsAgainst = j.GoalsAgainst;
                r.Points = j.Points; r.Mvp = j.Mvp; r.Crowd = j.Crowd;
                r.Titles = j.Titles ?? new List<string>();
            }
            foreach (var p in d.PastSeasons.Where(p => p != null && !string.IsNullOrEmpty(p.Season))) Fill(Row(p.Season, d.Club), p);
            if (!string.IsNullOrEmpty(d.Season))
            {
                var now = Row(d.Season, d.Club);
                Fill(now, SeasonHistory.Snapshot(d));
                now.Open = !d.SeasonComplete;
                if (now.Open && now.Played == 0) now.Position = null;
                now.Crowd ??= d.HomeCrowd is { } crowd && crowd > 0 ? (int)Math.Round((double)crowd) : null;
            }
            room.Seasons = rows.Values.OrderByDescending(s => s.Season, StringComparer.Ordinal).ThenBy(s => s.Club, StringComparer.Ordinal).ToList();
            room.Players = AllTime(d);
            room.Records = Best(room.Seasons.Where(s => s.Club == d.Club && !s.Open).ToList());
            room.Opponents = Meetings(d);
            return room;
        }

        /// <summary>
        /// The season against the one just before it at the same club ("6계단 상승", "승점 +13 · 득실차 +16"); a part is null
        /// when it is not known. Another division has no better or worse place, and points are compared over equal match counts only.
        /// </summary>
        public (string Place, string Points) AgainstLast(ArchiveSeason s)
        {
            if (s == null || s.Open || !(s.Played > 0) || Year(s) is not int year) return default;
            var last = Seasons.FirstOrDefault(x => x.Club == s.Club && Year(x) == year - 1);
            if (last == null || !(last.Played > 0)) return default;
            if (s.Division != null && last.Division != null && s.Division != last.Division) return ("리그가 바뀌었어요", null); // points of another league say nothing
            string place = null;
            var parts = new List<string>();
            if (s.Position > 0 && last.Position > 0)
                place = s.Position == last.Position ? "같은 순위" : Math.Abs(last.Position.Value - s.Position.Value) + "계단 " + (s.Position < last.Position ? "상승" : "하락");
            if (s.Played == last.Played)
            {
                if (s.Points is int now && last.Points is int then) parts.Add("승점 " + Signed(now - then));
                if (s.GoalsFor - s.GoalsAgainst is int diff && last.GoalsFor - last.GoalsAgainst is int was) parts.Add("득실차 " + Signed(diff - was));
            }
            return (place, parts.Count == 0 ? null : string.Join(" · ", parts));
        }

        private static int? Year(ArchiveSeason s) => s.Season?.Length >= 4 && int.TryParse(s.Season.Substring(0, 4), out int year) ? year : null;

        private static string Signed(int n) => n > 0 ? "+" + n : n.ToString();

        private static void Fill(ArchiveSeason r, SeasonSnapshot p)
        {
            r.Division ??= p.Division; r.Position ??= p.Position; r.Teams ??= p.Teams; r.Mvp ??= p.Mvp;
            if (r.Played == null) { r.Won = p.Won; r.Drawn = p.Drawn; r.Lost = p.Lost; }
            r.GoalsFor ??= p.GoalsFor; r.GoalsAgainst ??= p.GoalsAgainst; r.Points ??= p.Points;
            r.TopScorer = p.TopScorerGoals > 0 ? p.TopScorer : null; r.TopScorerGoals = p.TopScorerGoals;
            r.WinRun = p.WinRun; r.UnbeatenRun = p.UnbeatenRun; r.CleanSheets = p.CleanSheets; r.BiggestWinMargin = p.BiggestWinMargin;
            r.Crowd ??= p.Attendance; r.Signings = p.Signings;
            if (p.HomePlayed > 0 && p.HomeWon is int hw && p.HomeDrawn is int hd && p.HomeLost is int hl) r.Home = $"{hw}승 {hd}무 {hl}패";
            if (p.AwayPlayed > 0 && p.AwayWon is int aw && p.AwayDrawn is int ad && p.AwayLost is int al) r.Away = $"{aw}승 {ad}무 {al}패";
            if (r.Titles.Count == 0 && p.Titles != null) r.Titles = p.Titles;
        }

        private static List<ArchivePlayer> AllTime(SeasonData d)
        {
            var found = new Dictionary<string, ArchivePlayer>(StringComparer.Ordinal);
            // A player is known by the game's id; older files have the name only, so a name leads to the id it was seen with.
            var ids = new Dictionary<string, string>(StringComparer.Ordinal);
            void Add(uint? id, string name, int apps, int goals, int assists, bool here)
            {
                if (string.IsNullOrWhiteSpace(name) || apps <= 0 && !here) return;
                string key = id is uint n ? "#" + n : ids.TryGetValue(name, out var known) ? known : name;
                if (id != null && !ids.ContainsKey(name)) ids[name] = key;
                if (!found.TryGetValue(key, out var p)) found[key] = p = new ArchivePlayer { Name = name };
                p.Here |= here;
                if (apps <= 0) return;
                p.Seasons++; p.Apps += apps; p.Goals += goals; p.Assists += assists;
            }
            foreach (var p in d.Squad) Add(p.PersonId, p.Name, p.Appearances, p.Goals, p.Assists, true);
            foreach (var (_, players) in d.PastPlayers)
                foreach (var p in players ?? new List<PlayerSnapshot>()) if (p != null) Add(p.PersonId, p.Name, p.Appearances, p.Goals, p.Assists, false);
            return found.Values.Where(p => p.Apps > 0).OrderByDescending(p => p.Apps).ThenBy(p => p.Name, StringComparer.Ordinal).ToList();
        }

        private static List<(string, string, string)> Best(List<ArchiveSeason> closed)
        {
            var list = new List<(string, string, string)>();
            void Top(string name, Func<ArchiveSeason, int?> value, Func<ArchiveSeason, string> say, bool low = false)
            {
                var some = closed.Where(s => value(s) != null);
                var best = (low ? some.OrderBy(value) : some.OrderByDescending(value)).ThenBy(s => s.Season, StringComparer.Ordinal).FirstOrDefault();
                if (best != null && (low || value(best) > 0)) list.Add((name, say(best), best.Season));
            }
            Top("최다 승점", s => s.Points, s => s.Points + "점");
            Top("최다 득점", s => s.GoalsFor, s => s.GoalsFor + "골");
            Top("최소 실점", s => s.Played > 0 ? s.GoalsAgainst : null, s => s.GoalsAgainst + "골", low: true);
            Top("최다 무실점", s => s.CleanSheets, s => s.CleanSheets + "경기");
            Top("최장 연승", s => s.WinRun, s => s.WinRun + "경기");
            Top("최장 무패", s => s.UnbeatenRun, s => s.UnbeatenRun + "경기");
            Top("최다 골 차 승리", s => s.BiggestWinMargin, s => s.BiggestWinMargin + "골 차");
            Top("한 시즌 최다 골", s => s.TopScorerGoals, s => s.TopScorer + " " + s.TopScorerGoals + "골");
            Top("최다 평균 관중", s => s.Crowd, s => s.Crowd.Value.ToString("N0") + "명");
            return list;
        }

        private static List<(string, int, int, int, int, int, int)> Meetings(SeasonData d)
        {
            var all = new Dictionary<string, int[]>(StringComparer.Ordinal);
            foreach (var one in d.PastSeasons.Select(p => p?.Opponents).Append(SeasonHistory.OpponentRecords(d.Matches)).Where(o => o != null))
                foreach (var (team, r) in one)
                {
                    if (r == null || r.Length < 6) continue;
                    if (!all.TryGetValue(team, out var sum)) all[team] = sum = new int[6];
                    for (int i = 0; i < 6; i++) sum[i] += r[i];
                }
            return all.OrderByDescending(x => x.Value[0]).ThenByDescending(x => x.Value[1]).ThenBy(x => x.Key, StringComparer.Ordinal)
                .Select(x => (x.Key, x.Value[0], x.Value[1], x.Value[2], x.Value[3], x.Value[4], x.Value[5])).ToList();
        }
    }
}
