using System;
using System.Linq;

namespace SeasonReview
{
    internal sealed partial class RecapRcx
    {
        // One projection per finished report. A resize reuses these numbers. No access
        // to game handles, no parsing localized report text, no other page construction.
        private CoverView _cover;
        internal CoverView Cover => _cover ??= BuildCover(Data, Board, Flow);

        internal sealed class CoverView
        {
            internal string Club, Season, League, SeasonStatus, Kicker, Hero;
            internal bool Final;
            internal int? Position, Points;
            internal LeagueRecord Total, Home, Away;
            internal CoverRun FirstHalf, SecondHalf, Ending, Recent;
            internal PlayerSeason Mvp;
            internal PlayerSeason[] Creators = Array.Empty<PlayerSeason>();
            internal BoardLine[] Competitions = Array.Empty<BoardLine>();
        }

        // Points here describe results on the field. An official points deduction
        // belongs in CoverView.Points and must never be smoothed into this series.
        internal sealed class CoverRun
        {
            internal readonly int Start, Count, Won, Drawn, Lost, GoalsFor, GoalsAgainst;
            internal readonly int[] PointsLine;
            internal int Points => PointsLine[^1];

            internal CoverRun(FlowView flow, int offset, int count, LeagueRecord segment = null)
            {
                Start = offset + 1;
                Count = count;
                int baseline = offset == 0 ? 0 : flow.Rounds[offset - 1].Points;
                PointsLine = new int[count];
                for (int i = 0; i < count; i++)
                    PointsLine[i] = flow.Rounds[offset + i].Points - baseline;
                if (segment != null)
                {
                    Won = segment.Won;
                    Drawn = segment.Drawn;
                    Lost = segment.Lost;
                    GoalsFor = segment.GoalsFor;
                    GoalsAgainst = segment.GoalsAgainst;
                    return;
                }
                for (int i = 0; i < count; i++)
                {
                    var game = flow.Matches[i + offset];
                    switch (game.Outcome)
                    {
                        case 'W': Won++; break;
                        case 'D': Drawn++; break;
                        default: Lost++; break;
                    }
                    GoalsFor += game.GoalsFor;
                    GoalsAgainst += game.GoalsAgainst;
                }
            }
        }

        private static bool CoverKnown(string s) => !string.IsNullOrWhiteSpace(s) && s != "-" && s != "?" && s != "—";
        private static bool CoverValid(LeagueRecord r) => r != null && r.Played > 0 &&
            r.Won >= 0 && r.Drawn >= 0 && r.Lost >= 0 && r.Played == r.Won + r.Drawn + r.Lost;

        internal static CoverView BuildCover(SeasonData d, RecapBoard board, FlowView flow)
        {
            var v = new CoverView();
            var league = flow?.Matches;
            if (d == null) return v;
            v.Final = d.ReadyForFinalReview;
            v.SeasonStatus = v.Final ? "최종" : d.SeasonComplete ? "결산 대기" : "중간 결산";
            v.League = CoverKnown(d.Division) ? d.Division : null;
            v.Club = CoverKnown(d.Club) ? d.Club : CoverKnown(d.ClubLongName) ? d.ClubLongName : null;
            v.Season = CoverKnown(d.Season) ? d.Season : null;
            var mine = d.Standings.FirstOrDefault(r => CoverKnown(r.Team) &&
                (string.Equals(r.Team, d.Club, StringComparison.OrdinalIgnoreCase) ||
                 string.Equals(r.Team, d.ClubLongName, StringComparison.OrdinalIgnoreCase)));
            int? position = mine.Position ?? d.LeaguePosition;
            v.Position = position > 0 ? position : null;
            var record = d.Total ?? mine.Record;
            if (CoverValid(record)) v.Total = record;
            v.Points = d.PointsFromTable ?? mine.Points ?? v.Total?.Points;
            if (CoverValid(d.Home)) v.Home = d.Home;
            if (CoverValid(d.Away)) v.Away = d.Away;
            bool champion = v.Final && v.League != null && d.ConfirmedTitles.Contains(v.League);
            bool promoted = v.Final &&
                ((CoverKnown(d.Club) && d.TeamZones.TryGetValue(d.Club, out string shortZone) && shortZone == "up") ||
                 (CoverKnown(d.ClubLongName) && d.TeamZones.TryGetValue(d.ClubLongName, out string longZone) && longZone == "up"));
            v.Hero = champion ? "리그 우승" : promoted ? "승격 확정" :
                v.Position.HasValue ? $"리그 {v.Position}위" : v.Points.HasValue ? $"리그 승점 {v.Points}점" :
                v.Club ?? v.League ?? "시즌 요약";

            // Do not infer a streak from a partial, undated or mixed-competition history.
            if (league != null && league.Length >= 2 && !d.Unavailable.Contains("matches") &&
                league.Length == v.Total?.Played && CoverComplete(league, v.Total))
            {
                if (v.Home == null && CoverValid(flow.Home)) v.Home = flow.Home;
                if (v.Away == null && CoverValid(flow.Away)) v.Away = flow.Away;
                int start = league.Length;
                while (start > 0 && league[start - 1].Outcome != 'L') start--;
                if (league.Length - start >= 2)
                    v.Ending = new CoverRun(flow, start, league.Length - start);
                // rcx-recent-v1 (PC kit9: a loss ended the unbeaten run and the cover's lower-left box went empty):
                // without a run, the same box shows the last five league games with their real results.
                else if (league.Length >= 3)
                {
                    int n = Math.Min(5, league.Length);
                    v.Recent = new CoverRun(flow, league.Length - n, n);
                }
                if (v.Final && league.Length >= 4)
                {
                    int middle = league.Length / 2;
                    v.FirstHalf = new CoverRun(flow, 0, middle, flow.First);
                    v.SecondHalf = new CoverRun(flow, middle, league.Length - middle, flow.Second);
                }
            }
            v.Kicker = v.Ending != null ? $"{(v.Final ? "마지막" : "최근")} {v.Ending.Count}경기 무패" :
                v.Total != null ? $"리그 {v.Total.Played}경기 · {v.Total.Won}승" : v.League;

            var competitions = board?.Boxes.Find(b => b.Id == "comps");
            if (competitions != null)
                v.Competitions = competitions.Rows.Where(r => r?.Cells?.Length >= 3 && CoverKnown(r.Cells[0]) &&
                    (CoverKnown(r.Cells[1]) || CoverKnown(r.Cells[2]))).Take(3).ToArray();
            if (d.Unavailable.Contains("players")) return v;
            var mvp = d.PlayerOfTheSeason;
            if (mvp != null && CoverKnown(mvp.Name) && d.Players.Contains(mvp) && !mvp.LoanedOut &&
                mvp.Appearances >= Math.Max(1, d.PlayerOfTheSeasonMinimum) &&
                mvp.AverageRating is > 0 and <= 10) v.Mvp = mvp;
            v.Creators = d.Players.Where(p => p != null && CoverKnown(p.Name) && !p.LoanedOut &&
                p.Appearances > 0 && p.Assists > 0)
                .OrderByDescending(p => p.Assists).ThenBy(p => p.Appearances).Take(3).ToArray();
            return v;
        }

        private static bool CoverComplete(MatchResult[] league, LeagueRecord total)
        {
            int won = 0, drawn = 0, gf = 0, ga = 0;
            DateTime? last = null;
            foreach (var game in league)
            {
                if (game == null || !game.League || game.Friendly || game.PlayOff ||
                    !game.Date.HasValue || game.Date < last || game.GoalsFor < 0 || game.GoalsAgainst < 0) return false;
                last = game.Date;
                if (game.Outcome == 'W') won++;
                if (game.Outcome == 'D') drawn++;
                gf += game.GoalsFor;
                ga += game.GoalsAgainst;
            }
            return won == total.Won && drawn == total.Drawn && gf == total.GoalsFor && ga == total.GoalsAgainst;
        }
    }
}
