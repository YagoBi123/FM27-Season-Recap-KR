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
    /// Yagobi's stats read, as JSON: each squad player's season stats (xG, shots, key passes,
    /// tackles…) and the league's top ten in each of the game's stats categories. Values the
    /// game did not answer are simply left out.
    /// </summary>
    internal static class LiveStats
    {
        private static readonly JsonSerializerOptions Options = new()
        {
            IncludeFields = true,
            DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
            Encoder = JavaScriptEncoder.Create(UnicodeRanges.All),
        };

        internal sealed class Result
        {
            public string date, club;
            public List<Player> players = new();
            public List<Board> league = new();
        }

        internal sealed class Player
        {
            public string name;
            public long? id;
            public Dictionary<string, double> s = new(StringComparer.Ordinal);
        }

        internal sealed class Board
        {
            public int type;
            public string title, titleLong;
            public List<Row> rows = new();
        }

        internal sealed class Row
        {
            public string name, team, pos, text;
            public long? id, logo;
            public double? value;
            public bool mine;
        }

        public static string Build(GameRecord r, out int players, out int boards)
        {
            players = boards = 0;
            var result = new Result
            {
                date = SeasonDataBuilder.Date(r.Get("CurrentGameDate"))?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                club = SeasonDataBuilder.Text(r.Get(SeasonSpec.Team + ".Name")),
            };

            foreach (var p in r.Items(SeasonSpec.StatsPlayers))
            {
                string name = SeasonDataBuilder.Text(p.Get("Name"));
                if (name == null) continue;
                var player = new Player { name = name, id = MatchLineups.ReadPersonId(p.Get(MatchLineups.PersonId)) };
                foreach (var (property, key) in SeasonSpec.PlayerStats)
                    if (SeasonDataBuilder.Number(p.Get(property + ".PropertyValue")) is double value && !double.IsNaN(value) && !double.IsInfinity(value))
                        player.s[key] = Math.Round(value, 3);
                if (player.s.Count > 0) result.players.Add(player);
            }
            players = result.players.Count;

            foreach (int type in SeasonSpec.LeagueStatTypes)
            {
                var holder = r.Items(SeasonSpec.LeagueStatPrefix + type).FirstOrDefault();
                if (holder == null) continue;
                var board = new Board
                {
                    type = type,
                    title = SeasonDataBuilder.Text(holder.Get("PlayerStats.StatValueHeader")),
                    titleLong = SeasonDataBuilder.Text(holder.Get("PlayerStats.StatValueHeaderLong")),
                };
                foreach (var item in holder.Items(SeasonSpec.LeagueStatPlayers))
                {
                    string name = SeasonDataBuilder.Text(item.Get("Player.Name"));
                    if (name == null) continue;
                    string team = SeasonDataBuilder.Text(item.Get("Team.Name"));
                    string text = SeasonDataBuilder.Text(item.Get("StatValue"));
                    board.rows.Add(new Row
                    {
                        name = name, team = team, pos = SeasonDataBuilder.Text(item.Get("Position")), text = text,
                        id = MatchLineups.ReadPersonId(item.Get(MatchLineups.PersonId)),
                        logo = TrophyPack.DatabaseId(item.Get("Team.Club.UniqueId")),
                        value = SeasonDataBuilder.Number(item.Get("StatValueFloat")) ?? SeasonDataBuilder.Number(text),
                        mine = team != null && team == result.club,
                    });
                }
                if (board.rows.Count > 0 && board.title != null) result.league.Add(board);
            }
            boards = result.league.Count;
            return JsonSerializer.Serialize(result, Options);
        }
    }
}
