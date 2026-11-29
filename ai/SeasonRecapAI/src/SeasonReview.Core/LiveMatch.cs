using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.Unicode;

namespace SeasonReview
{
    /// <summary>
    /// Yagobi during a match: the league's live table and the other matches' latest scores, from
    /// the small read in SeasonSpec.BuildLiveMatch. Returns null when the game gave neither.
    /// </summary>
    internal static class LiveMatch
    {
        private static readonly JsonSerializerOptions Options = new()
        {
            IncludeFields = true,
            DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
            Encoder = JavaScriptEncoder.Create(UnicodeRanges.All),
        };

        internal sealed class Result
        {
            public string updated, club, division;
            public List<Row> table = new();
            public List<Score> scores = new();
        }

        internal sealed class Row
        {
            public int? pos, played, won, drawn, lost, gf, ga, points;
            public string team, arrow;
            public long? logo;
            public bool mine;
        }

        internal sealed class Score
        {
            public string home, away, hs, @as, time;
            public long? homeLogo, awayLogo;
            public bool live, done, mine;
        }

        public static string Build(GameRecord r)
        {
            var result = new Result
            {
                updated = DateTime.UtcNow.ToString("o", CultureInfo.InvariantCulture),
                club = SeasonDataBuilder.Text(r.Get(SeasonSpec.Team + ".Name")),
                division = SeasonDataBuilder.Text(r.Get(SeasonSpec.Division + ".Name")),
            };
            // The league stage with the most rows is the live table (cups and splits have their own stages).
            var rows = r.Items(SeasonSpec.LiveStages).Select(stage => stage.Items(SeasonSpec.LeagueTable))
                .OrderByDescending(list => list.Count).FirstOrDefault() ?? new List<GameRecord>();
            foreach (var row in rows)
            {
                string team = SeasonDataBuilder.Text(row.Get("Team.Name"));
                if (team == null) continue;
                bool up = row.Get("IsRisingUpTable") == "True", down = row.Get("IsFallingDownTable") == "True";
                result.table.Add(new Row
                {
                    team = team, mine = team == result.club,
                    logo = TrophyPack.DatabaseId(row.Get("Team.Club.UniqueId")),
                    pos = SeasonDataBuilder.Int(row.Get("TablePosition")),
                    played = SeasonDataBuilder.Int(row.Get("LeagueGamesPlayed")),
                    won = SeasonDataBuilder.Int(row.Get("LeagueGamesWon")),
                    drawn = SeasonDataBuilder.Int(row.Get("LeagueGamesDrawn")),
                    lost = SeasonDataBuilder.Int(row.Get("LeagueGamesLost")),
                    gf = SeasonDataBuilder.Int(row.Get("LeagueGoalsFor")),
                    ga = SeasonDataBuilder.Int(row.Get("LeagueGoalsAgainst")),
                    points = SeasonDataBuilder.Int(row.Get("LeaguePoints")),
                    arrow = up ? "up" : down ? "down" : null,
                });
            }
            result.table = result.table.OrderBy(x => x.pos ?? int.MaxValue).ToList();
            foreach (var f in r.Items(SeasonSpec.LiveScores))
            {
                string home = SeasonDataBuilder.Text(f.Get("HomeTeam.Name")), away = SeasonDataBuilder.Text(f.Get("AwayTeam.Name"));
                if (home == null || away == null) continue;
                result.scores.Add(new Score
                {
                    home = home, away = away,
                    homeLogo = TrophyPack.DatabaseId(f.Get("HomeTeam.Club.UniqueId")),
                    awayLogo = TrophyPack.DatabaseId(f.Get("AwayTeam.Club.UniqueId")),
                    hs = SeasonDataBuilder.Text(f.Get("HomeScore")), @as = SeasonDataBuilder.Text(f.Get("AwayScore")),
                    live = f.Get("IsLiveMatch") == "True", done = f.Get("HasResult") == "True",
                    time = SeasonDataBuilder.Text(f.Get("LatestScoreTime")) ?? SeasonDataBuilder.Text(f.Get("KickoffTime")),
                    mine = home == result.club || away == result.club,
                });
            }
            if (result.table.Count == 0 && result.scores.Count == 0) return null;
            return JsonSerializer.Serialize(result, Options);
        }
    }
}
