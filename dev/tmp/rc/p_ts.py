for root in ['/home/claude/src_ai/SeasonRecapAI/src','/home/claude/src/SeasonRecap/src']:
    f=root+'/SeasonReview.Core/SeasonSpec.cs'; raw=open(f,'rb').read(); bom=raw.startswith(b'\xef\xbb\xbf'); s=raw.decode('utf-8-sig')
    def rep(a,b,n=1):
        global s
        assert s.count(a)==n,(s.count(a),a[:60]); s=s.replace(a,b)
    rep("        public static Spec BuildStats()\n","""        /// <summary>The league's team stats screen: the categories seen on it (its "Type" context). Each gives
        /// every team's value, with the title in the game's words.</summary>
        public static readonly int[] TeamStatTypes = { 28, 34, 35, 100, 101, 24, 25, 49 };
        public const string TeamStatPrefix = "TeamStat:";
        public const string TeamStatTeams = "TeamStatTeams";

        public static Spec BuildStats()
""")
    rep(".List(\"PlayerStats.Players\", row, 10, LeagueStatPlayers), LeagueStatPrefix + type);",""".List("PlayerStats.Players", row, 30, LeagueStatPlayers), LeagueStatPrefix + type);
            var teamRow = new Spec().Value("Team.Name", "Team.Club.UniqueId", "TablePosition", "StatValue", "StatValue.DisplayValue",
                "ContextStatValue1", "ContextStatValue1.DisplayValue", "ContextStatValue2", "ContextStatValue2.DisplayValue");
            foreach (int type in TeamStatTypes)
                spec.Object(Division, new Spec().Context("Type", type).Context("Stage", 0)
                    .Value("TeamStats.StatValueHeader", "TeamStats.ContextStatValueHeader1", "TeamStats.ContextStatValueHeader2")
                    .List("TeamStats.Teams", teamRow, 30, TeamStatTeams), TeamStatPrefix + type);""")
    open(f,'w',encoding='utf-8-sig' if bom else 'utf-8',newline='').write(s)
    f=root+'/SeasonReview.Core/LiveStats.cs'; raw=open(f,'rb').read(); bom=raw.startswith(b'\xef\xbb\xbf'); s=raw.decode('utf-8-sig')
    rep("            public List<Club> transfers;\n        }\n","""            public List<Club> transfers;
            public List<TeamBoard> teams = new();
        }

        /// <summary>One team stat across the league (possession, shots and the like), as the game's team stats screen lists it.</summary>
        internal sealed class TeamBoard
        {
            public int type;
            public string title, sub1, sub2;
            public List<TeamRow> rows = new();
        }

        internal sealed class TeamRow
        {
            public string team, text, c1, c2;
            public long? logo;
            public double? value;
            public int? pos;
            public bool mine;
        }

        /// <summary>The number at the front of a shown value ("54%", "1,204", "12.4 km").</summary>
        private static double? Leading(string text)
        {
            if (string.IsNullOrWhiteSpace(text)) return null;
            var digits = new System.Text.StringBuilder();
            foreach (char c in text.Trim())
            {
                if (char.IsDigit(c) || c == '.' || (c == '-' && digits.Length == 0)) digits.Append(c);
                else if (c == ',' && digits.Length > 0) continue;
                else if (digits.Length > 0) break;
            }
            return double.TryParse(digits.ToString(), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var n) ? n : (double?)null;
        }

        private static void ReadTeamStats(GameRecord r, Result result)
        {
            foreach (int type in SeasonSpec.TeamStatTypes)
            {
                var holder = r.Items(SeasonSpec.TeamStatPrefix + type).FirstOrDefault();
                if (holder == null) continue;
                var board = new TeamBoard
                {
                    type = type,
                    title = SeasonDataBuilder.Text(holder.Get("TeamStats.StatValueHeader")),
                    sub1 = SeasonDataBuilder.Text(holder.Get("TeamStats.ContextStatValueHeader1")),
                    sub2 = SeasonDataBuilder.Text(holder.Get("TeamStats.ContextStatValueHeader2")),
                };
                foreach (var item in holder.Items(SeasonSpec.TeamStatTeams))
                {
                    string team = SeasonDataBuilder.Text(item.Get("Team.Name"));
                    if (team == null) continue;
                    string text = SeasonDataBuilder.Text(item.Get("StatValue.DisplayValue")) ?? SeasonDataBuilder.Text(item.Get("StatValue"));
                    double? place = SeasonDataBuilder.Number(item.Get("TablePosition"));
                    board.rows.Add(new TeamRow
                    {
                        team = team, text = text,
                        c1 = SeasonDataBuilder.Text(item.Get("ContextStatValue1.DisplayValue")) ?? SeasonDataBuilder.Text(item.Get("ContextStatValue1")),
                        c2 = SeasonDataBuilder.Text(item.Get("ContextStatValue2.DisplayValue")) ?? SeasonDataBuilder.Text(item.Get("ContextStatValue2")),
                        logo = TrophyPack.DatabaseId(item.Get("Team.Club.UniqueId")),
                        value = SeasonDataBuilder.Number(item.Get("StatValue")) ?? Leading(text),
                        pos = place is double p && p >= 1 && p < 200 ? (int?)Math.Round(p) : null,
                        mine = team == result.club,
                    });
                }
                if (board.rows.Count > 0 && board.title != null) result.teams.Add(board);
            }
        }
""")
    rep("            try { ReadTransfers(r, result); } catch (Exception) { /* optional */ }\n","            try { ReadTransfers(r, result); } catch (Exception) { /* optional */ }\n            try { ReadTeamStats(r, result); } catch (Exception) { /* optional */ }\n")
    open(f,'w',encoding='utf-8-sig' if bom else 'utf-8',newline='').write(s); print('ok')
