using System;
using Fixture = SeasonReview.LiveMatch.OtherScore;
using Standing = SeasonReview.LiveMatch.OtherRow;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private Fixture[] _deskScores = new Fixture[64], _deskPrevious = new Fixture[64];
        private readonly Standing[] _deskStandings = new Standing[64];
        private readonly record struct DeskGame(Fixture Score, int HomeRank, int AwayRank, int Distance);
        private readonly DeskGame[] _deskSchedule = new DeskGame[5];
        private int _deskGames, _deskPreviousCount;
        private string _deskRival;
        private DateTime _deskRivalUntil;
        private Fixture _deskRecentScore;

        private void ResetDeskOther()
        {
            _deskPreviousCount = _deskGames = 0;
            _deskRivalUntil = default;
            _deskRecentScore = default;
        }

        private static bool OtherLeagueMatch(string competition, string division)
        {
            if (string.IsNullOrWhiteSpace(competition)) return true;
            string comp = competition.Trim().Replace(" ", "");
            string div = division?.Trim().Replace(" ", "");
            if (string.Equals(comp, div, StringComparison.OrdinalIgnoreCase)) return true;
            if (comp.Equals("UCL", StringComparison.OrdinalIgnoreCase) || comp.Equals("UEL", StringComparison.OrdinalIgnoreCase)
                || comp.Equals("UECL", StringComparison.OrdinalIgnoreCase)) return false;
            foreach (var token in OgNonLeague)
                if (comp.Contains(token, StringComparison.OrdinalIgnoreCase)) return false;
            return true;
        }
        private static readonly string[] OgNonLeague = {
            "컵", "cup", "트로피", "trophy", "챔피언스리그", "championsleague", "유로파", "europa",
            "컨퍼런스리그", "conferenceleague", "플레이오프", "playoff", "play-off", "실드", "shield", "친선", "friendl"
        };

        private static Standing FindOther(Standing[] rows, int n, string team, long? id = null)
        {
            for (int i = 0; i < n; i++) {
                var r = rows[i];
                if (team == null ? r.Mine : id > 0 && r.Id > 0 ? id == r.Id :
                    string.Equals(r.Team, team, StringComparison.OrdinalIgnoreCase)) return r;
            }
            return default;
        }

        // Keep the near-rank ordering of the old information window. A score
        // from another ground is an update to this panel, never a new document.
        private void SampleDeskOther(DateTime now, string competition)
        {
            int n = LiveMatch.CopyLiveTable(_deskStandings);
            var us = FindOther(_deskStandings, n, null);
            if (!OtherLeagueMatch(competition, us.Division)) { ResetDeskOther(); return; }
            int count = LiveMatch.CopyLiveScores(_deskScores);
            _deskGames = 0;
            for (int i = 0; i < count; i++)
            {
                var f = _deskScores[i];
                var home = FindOther(_deskStandings, n, f.Home, f.HId);
                var away = FindOther(_deskStandings, n, f.Away, f.AId);
                if (home.Mine || away.Mine || f.Home == f.Away) continue;
                int near = Math.Min(Math.Abs((home.Pos - us.Pos) ?? 999), Math.Abs((away.Pos - us.Pos) ?? 999));
                int k = _deskGames;
                while (k > 0 && _deskSchedule[k - 1].Distance > near) k--;
                if (k < _deskSchedule.Length)
                {
                    if (_deskGames < _deskSchedule.Length) ++_deskGames;
                    for (int j = _deskGames - 1; j > k; j--) _deskSchedule[j] = _deskSchedule[j - 1];
                    _deskSchedule[k] = new DeskGame(f, home.Pos ?? 0, away.Pos ?? 0, near);
                }
                if (f.Home == _deskRecentScore.Home && f.Away == _deskRecentScore.Away &&
                    (f.H < _deskRecentScore.H || f.A < _deskRecentScore.A)) _deskRivalUntil = default;
                if (near > 3 && Math.Abs((home.Pts - us.Pts) ?? 999) > 6 && Math.Abs((away.Pts - us.Pts) ?? 999) > 6) continue;
                for (int j = 0; j < _deskPreviousCount; j++)
                {
                    var old = _deskPrevious[j];
                    if (old.Home != f.Home || old.Away != f.Away) continue;
                    if (f.H >= old.H && f.A >= old.A && (f.H > old.H || f.A > old.A))
                    {
                        _deskRecentScore = f;
                        _deskRival = "타구장 골   " + DeskClub(f.Home) + "  " + f.H + " – " + f.A + "  " + DeskClub(f.Away);
                        _deskRivalUntil = now.AddSeconds(6);
                    }
                    break;
                }
            }
            _deskPreviousCount = count;
            (_deskPrevious, _deskScores) = (_deskScores, _deskPrevious);
        }

        private static string DeskClub(string team)
        {
            string name = InfoClub(team);
            return name.Length > 5 ? Short3Club(name) : name;
        }

        private void PaintDeskGame(DeskLabel cell, int row, int column)
        {
            var g = _deskSchedule[row];
            var f = g.Score;
            cell.Set(column switch
            {
                0 => DeskMinute(f.Time), 1 => g.HomeRank > 0 ? ScoreText(g.HomeRank) : "",
                2 => DeskClub(f.Home), 3 => f.H + "–" + f.A, 4 => DeskClub(f.Away),
                _ => g.AwayRank > 0 ? ScoreText(g.AwayRank) : ""
            });
            cell.Tint(column switch
            {
                3 => g.Distance <= 3 ? _desk.Look.Accent : _desk.Look.Text,
                2 or 4 => _desk.Look.Text,
                _ => _desk.Look.Dim
            });
        }
    }
}
