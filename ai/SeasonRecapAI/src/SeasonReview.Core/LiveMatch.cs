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
            /// <summary>v5.13: our own match with its numbers, while it is live.</summary>
            public Detail match;
        }

        /// <summary>v5.13: one of our matches as the game's match-stats screens show it.</summary>
        internal sealed class Detail
        {
            public string home, away, hs, @as, time, comp, stage, date, scorers, potm;
            public long? homeLogo, awayLogo;
            public bool live, done, mineHome;
            public int? att;
            public double? potmRating;
            /// <summary>Team numbers by the game's own names (TotalShots, ExpectedGoals, ...), home and away.</summary>
            public Dictionary<string, double> hStats, aStats;
            public List<Man> hMen, aMen;
        }

        internal sealed class Man
        {
            public string name;
            public int? no, goals, assists, shots, onTarget, passes, passesOk, keyPasses, dribbles, tackles, interceptions, lost, fouls, saves;
            public double? rating, xg, xa, km;
            /// <summary>Condition in percent as the game shows it (null when it gave none).</summary>
            public int? cond;
            public bool yellow, red;
            /// <summary>More match numbers by the game's own names (Clearances, PossessionWon, ...), only those above zero.</summary>
            public Dictionary<string, double> x;
        }

        /// <summary>"54%", "1.84", "12" or "7,2" as a number; anything else is no number.</summary>
        internal static double? Num(string raw)
        {
            raw = SeasonDataBuilder.Text(raw);
            if (raw == null) return null;
            var sb = new System.Text.StringBuilder();
            foreach (char c in raw)
            {
                if (char.IsDigit(c) || c == '-' && sb.Length == 0) sb.Append(c);
                else if ((c == '.' || c == ',') && sb.Length > 0 && sb.ToString().IndexOf('.') < 0) sb.Append('.');
                else if (sb.Length > 0 && sb.ToString().Any(char.IsDigit)) break;
            }
            return double.TryParse(sb.ToString(), NumberStyles.Float, CultureInfo.InvariantCulture, out var n) && double.IsFinite(n) ? n : null;
        }

        private static int? Whole(string raw) { var n = Num(raw); return n == null ? null : (int?)Math.Round(n.Value); }

        private static Dictionary<string, double> StatsOf(GameRecord s)
        {
            if (s == null) return null;
            var d = new Dictionary<string, double>(StringComparer.Ordinal);
            foreach (var name in SeasonSpec.MatchTeamStats)
            {
                var n = Num(s.Get(name));
                if (n != null) d[name] = Math.Round(n.Value, 2);
            }
            return d.Count > 0 ? d : null;
        }

        /// <summary>"92%" or 92 or 9200 (hundredths) as a whole percentage between 1 and 100.</summary>
        internal static int? CondOf(GameRecord p)
        {
            var n = Num(p.Get("Player.ConditionString")) ?? Num(p.Get("Player.Condition"));
            if (n == null) return null;
            double v = n.Value;
            if (v > 100 && v <= 10000) v /= 100;
            return v >= 1 && v <= 100 ? (int?)Math.Round(v) : null;
        }

        private static Dictionary<string, double> ExtrasOf(GameRecord p)
        {
            var d = new Dictionary<string, double>(StringComparer.Ordinal);
            foreach (var name in SeasonSpec.MatchPlayerExtras)
            {
                var n = Num(p.Get(name));
                if (n != null && n.Value > 0) d[name] = Math.Round(n.Value, 2);
            }
            return d.Count > 0 ? d : null;
        }

        private static List<Man> MenOf(List<GameRecord> rows)
        {
            var list = new List<Man>();
            foreach (var p in rows)
            {
                string name = SeasonDataBuilder.Text(p.Get("Player.Name"));
                if (name == null) continue;
                var rating = Num(p.Get("TotalRating"));
                list.Add(new Man
                {
                    name = name, no = Whole(p.Get("SquadNumber")),
                    rating = rating is double r && r > 0 && r <= 10 ? Math.Round(r, 1) : null,
                    goals = Whole(p.Get("Goals")), assists = Whole(p.Get("Assists")), shots = Whole(p.Get("ShotAttempts")),
                    onTarget = Whole(p.Get("ShotsOnTarget")), xg = Num(p.Get("ExpectedGoals")), xa = Num(p.Get("ExpectedAssists")),
                    passes = Whole(p.Get("PassAttempts")), passesOk = Whole(p.Get("PassCompleted")), keyPasses = Whole(p.Get("KeyPasses")),
                    dribbles = Whole(p.Get("DribblesMade")), tackles = Whole(p.Get("TackleCompleted")),
                    interceptions = Whole(p.Get("Interceptions")), lost = Whole(p.Get("PossessionLost")), fouls = Whole(p.Get("FoulsMade")),
                    saves = Whole(p.Get("TotalSaves")), km = Num(p.Get("DistanceRan")),
                    yellow = SeasonDataBuilder.Bool(p.Get("YellowCardedInMatch")), red = SeasonDataBuilder.Bool(p.Get("RedCardedInMatch")),
                    x = ExtrasOf(p), cond = CondOf(p),
                });
            }
            return list.Count > 0 ? list : null;
        }

        /// <summary>One fixture record read with SeasonSpec.MatchDetail; null when the game gave no teams. Never throws.</summary>
        public static Detail DetailOf(GameRecord f, string club)
        {
            try
            {
                if (f == null) return null;
                string home = SeasonDataBuilder.Text(f.Get("HomeTeam.Name")), away = SeasonDataBuilder.Text(f.Get("AwayTeam.Name"));
                if (home == null || away == null) return null;
                var date = SeasonDataBuilder.Date(f.Get("FixtureDate"));
                return new Detail
                {
                    home = home, away = away, mineHome = home == club,
                    homeLogo = TrophyPack.DatabaseId(f.Get("HomeTeam.Club.UniqueId")), awayLogo = TrophyPack.DatabaseId(f.Get("AwayTeam.Club.UniqueId")),
                    hs = SeasonDataBuilder.Text(f.Get("HomeScore")), @as = SeasonDataBuilder.Text(f.Get("AwayScore")),
                    live = SeasonDataBuilder.Bool(f.Get("IsLiveMatch")), done = SeasonDataBuilder.Bool(f.Get("HasResult")),
                    time = SeasonDataBuilder.Text(f.Get("LatestScoreTime")) ?? SeasonDataBuilder.Text(f.Get("KickoffTime")),
                    comp = SeasonDataBuilder.Text(f.Get("Competition.Name")), stage = SeasonDataBuilder.Text(f.Get("StageName")),
                    date = date?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                    att = Whole(f.Get("Attendance")), scorers = SeasonDataBuilder.Text(f.Get("GoalscorersString")),
                    potm = SeasonDataBuilder.Text(f.Get("PlayerOfTheMatch.Name")), potmRating = Num(f.Get("PlayerOfTheMatchRating")),
                    hStats = StatsOf(f.Items(SeasonSpec.MatchStatsHome).FirstOrDefault()), aStats = StatsOf(f.Items(SeasonSpec.MatchStatsAway).FirstOrDefault()),
                    hMen = MenOf(f.Items(SeasonSpec.MatchPlayersHome)), aMen = MenOf(f.Items(SeasonSpec.MatchPlayersAway)),
                };
            }
            catch (Exception) { return null; }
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
            // v5.13: our own match, live: the next fixture while it is being played, else the last one if it still says live.
            foreach (var key in new[] { SeasonSpec.MatchNext, SeasonSpec.MatchLast })
            {
                var m = DetailOf(r.Items(key).FirstOrDefault(), result.club);
                if (m != null && m.live && (m.home == result.club || m.away == result.club)) { result.match = m; break; }
            }
            if (result.table.Count == 0 && result.scores.Count == 0 && result.match == null) return null;
            return JsonSerializer.Serialize(result, Options);
        }
    }
}
