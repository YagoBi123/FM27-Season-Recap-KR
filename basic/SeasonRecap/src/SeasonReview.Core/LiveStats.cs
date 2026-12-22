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
            public List<Club> transfers;
            public List<TeamBoard> teams = new();
            public List<XgRow> xg;
            public Shapes shapes;
            public GoalHub hub;
        }

        /// <summary>dh-goal-v1: FM 데이터 허브 › 골 기록 분석 as FM counts it (its own window of recent matches, all competitions).
        /// f = how we score, a = how we concede. t = 7 time bands (1-15 … 76-90, 90+), z = 13 shot zones (SeasonSpec.GoalHubZones order),
        /// how = shot kinds, al = 5 assist zones (box, in front of the box, left, right, own half), ah = assist kinds,
        /// pos = 14 positions (SeasonSpec.GoalHubPosns order; for a = the position of the opponent who scored). n = matches FM says it counted.</summary>
        internal sealed class GoalHub { public GoalSide f, a; public Shapes faced; }
        internal sealed class GoalSide
        {
            public int? n;
            public List<int> t, z, al, pos;
            public List<KindRow> how, ah;
            public List<string> say;
        }
        internal sealed class KindRow { public string k; public int v; }

        /// <summary>shape-use-v1: FM's 사용한 포메이션 (our shapes in / out of possession).</summary>
        internal sealed class Shapes { public List<ShapeRow> ip, oop; }
        internal sealed class ShapeRow
        {
            public string f, every;
            public int? st, gp, min, ch;
            public double? pct;
        }

        /// <summary>dh-xg-v1: one team in FM's league xG table (real and expected goals for, against, points).</summary>
        internal sealed class XgRow
        {
            public string team;
            public long? logo;
            public int? pos, xpos;
            public double? gf, xgf, ga, xga, pts, xpts;
            public bool mine;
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

        /// <summary>One club's transfer window in the league: money in and out, players, the biggest deals.</summary>
        internal sealed class Club
        {
            public string team, spent, received, net, topSigning, topSigningFee, topSale, topSaleFee;
            public long? logo;
            public double? spentRaw, receivedRaw, netRaw, topSigningRaw, topSaleRaw;
            public int? inCount, outCount;
            public bool mine;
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
            public string kept;   // stat-keep-v1c: the game day of the read this board was kept from (null = this read)
            public List<Row> rows = new();
        }

        internal sealed class Row
        {
            public string name, team, pos, text;
            public long? id, logo;
            public double? value;
            public bool mine;
        }

        /// <summary>How many team stat boards the last read gave (for the log).</summary>
        public static int LastTeamBoards;

        /* stat-keep-v1 (PC m11 12-19: load read 20 boards; the read after the next day advance had 17 and no 득점/도움, so the race went off
           mid-match): FM sometimes answers a board with no rows right after a day moves on. A board the last read had (same club, within
           10 game days) is kept from it then, so one thin read can't drop the goals/assists races. Logged once per type and read. */
        /// <summary>stat-keep-v1c (Fable S-1): a seeded board (득점/도움) was kept or missing: the stats read is asked again on the next game day (3 times at most).</summary>
        public static volatile bool RetryNextDay;
        private static int _retries;
        private static int SeasonOf(DateTime d) => d.Month >= 7 ? d.Year : d.Year - 1;
        private static readonly Dictionary<int, (Board B, string Club, DateTime Day)> _lastBoards = new Dictionary<int, (Board, string, DateTime)>();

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

            foreach (int type in SeasonSpec.LeagueStatTypesNow)   // stat-types-v1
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
            try
            {
                DateTime.TryParse(result.date, System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out var today);
                var kept = new List<string>(); var miss = new List<string>(); bool seedOld = false;
                foreach (int type in SeasonSpec.LeagueStatTypesNow)
                {
                    var now = result.league.Find(b => b.type == type);
                    if (now != null) { if (result.club != null && today != default) _lastBoards[type] = (now, result.club, today); continue; }
                    if (_lastBoards.TryGetValue(type, out var last) && last.Club == result.club && today != default
                        && (today - last.Day).TotalDays is >= 0 and <= 10 && SeasonOf(today) == SeasonOf(last.Day))   // v1c N-2: never across a season change
                    { last.B.kept = last.Day.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture); result.league.Add(last.B); kept.Add(type + "(" + last.B.title + ")"); if (Array.IndexOf(StatTypeProbe.Seed, type) >= 0) seedOld = true; }
                    else if (Array.IndexOf(StatTypeProbe.Seed, type) >= 0) { miss.Add(type.ToString()); seedOld = true; }
                }
                if (!seedOld) { _retries = 0; RetryNextDay = false; }
                else if (_retries < 3) { _retries++; RetryNextDay = true; } else RetryNextDay = false;
                if (kept.Count > 0 || miss.Count > 0) StatTypeProbe.Log?.Invoke("[stats] boards empty this read" + (kept.Count > 0 ? ", kept from the last read: " + string.Join(" ", kept) : "") + (miss.Count > 0 ? ", missing with nothing to keep: " + string.Join(" ", miss) : "") + " · date " + result.date);
            }
            catch (Exception) { }
            boards = result.league.Count;
            try { StatTypeProbe.NoteBoards(result.league.Select(b => string.IsNullOrWhiteSpace(b.title) ? b.titleLong : b.title)); } catch (Exception) { }   // stat-types-v2
            try { ReadTransfers(r, result); } catch (Exception) { /* optional */ }
            try { ReadTeamStats(r, result); } catch (Exception) { /* optional */ }
            try { ReadXg(r, result); } catch (Exception) { /* optional */ }
            try { ReadShapes(r, result); } catch (Exception) { /* optional */ }
            try { ReadGoalHub(r, result); } catch (Exception) { /* optional */ }
            LastTeamBoards = result.teams.Count;
            return JsonSerializer.Serialize(result, Options);
        }

        private static void ReadGoalHub(GameRecord r, Result result)
        {
            var h = r.Items(SeasonSpec.GoalHub).FirstOrDefault(); if (h == null) return;
            // A count comes as a plain number, or as a typed value whose DisplayValue is the count (PropertyValue of a time band is its bar height, not the count).
            int? C(GameRecord rec, string path)
            {
                var v = SeasonDataBuilder.Number(rec.Get(path + ".DisplayValue")) ?? SeasonDataBuilder.Number(rec.Get(path)) ?? SeasonDataBuilder.Number(rec.Get(path + ".PropertyValue"));
                return v is double d && d >= 0 && d < 1000 ? (int?)Math.Round(d) : null;
            }
            List<int> Row(string prefix, string[] names, string suffix)
            {
                var list = new List<int>(names.Length); int got = 0;
                foreach (var n in names) { var v = C(h, prefix + n + suffix); if (v != null) got++; list.Add(v ?? 0); }
                return got == names.Length ? list : null;   // all or nothing: a half-answered row would draw wrong shares
            }
            List<KindRow> Kinds(string key)
            {
                var list = new List<KindRow>();
                foreach (var item in h.Items(key))
                {
                    string k = SeasonDataBuilder.Text(item.Get("DisplayValue")); var v = SeasonDataBuilder.Number(item.Get("PropertyValue"));
                    if (k != null && v is double d && d >= 0 && d < 1000) list.Add(new KindRow { k = k, v = (int)Math.Round(d) });
                }
                return list.Count > 0 ? list : null;
            }
            GoalSide Side(string goal, string assist, string posn)
            {
                var s = new GoalSide
                {
                    t = Row(goal + ".GoalTimes.", SeasonSpec.GoalHubTimes, ""), z = Row(goal + ".ShotLocationPitch.", SeasonSpec.GoalHubZones, ".SubjectStatValue"),
                    how = Kinds(goal + ":How"), al = Row(assist + ".AssistLocations.", SeasonSpec.GoalHubAssist, ""), ah = Kinds(assist + ":How"),
                    pos = Row(posn + ".", SeasonSpec.GoalHubPosns, ""),
                };
                var say = h.Items(assist + ":Say").Select(i => SeasonDataBuilder.Text(i.Get("."))).Where(x => x != null && x.Length < 200).ToList();
                if (say.Count > 0)
                {
                    s.say = say;
                    // "지난 49경기 동안 …": the number of matches FM counted, when its sentence says so.
                    var m = System.Text.RegularExpressions.Regex.Match(say[0], @"(\d{1,3})\s*경기");
                    if (m.Success && int.TryParse(m.Groups[1].Value, out int n) && n > 0) s.n = n;
                }
                return s.t != null || s.z != null || s.how != null ? s : null;
            }
            var hub = new GoalHub
            {
                f = Side("GoalAnalysisScoring", "AssistAnalysisScoring", "AnalysisScoringPositions"),
                a = Side("GoalAnalysisConceding", "AssistAnalysisConceding", "AnalysisConcedingPositions"),
            };
            int? I(GameRecord item, string path) { var v = SeasonDataBuilder.Number(item.Get(path + ".PropertyValue")) ?? SeasonDataBuilder.Number(item.Get(path)) ?? Leading(SeasonDataBuilder.Text(item.Get(path))); return v is double d && d >= 0 && d < 100000 ? (int?)Math.Round(d) : null; }
            List<ShapeRow> Faced(string key)
            {
                var list = new List<ShapeRow>();
                foreach (var item in h.Items(key))
                {
                    string f = SeasonDataBuilder.Text(item.Get("FormationType")); if (string.IsNullOrWhiteSpace(f)) continue;
                    var pct = SeasonDataBuilder.Number(item.Get("FormationUsedPercentage"));
                    list.Add(new ShapeRow { f = f.Trim(), st = I(item, "FormationStarted"), gp = I(item, "FormationTotalGames"), min = I(item, "FormationUsedMinutes"), ch = I(item, "ChancesCreated"),
                        pct = pct is double p && p >= 0 && p <= 100 ? Math.Round(p, 1) : (double?)null, every = SeasonDataBuilder.Text(item.Get("FormationChancesFrequency")) });
                }
                return list.Count > 0 ? list : null;
            }
            var fc = new Shapes { ip = Faced(SeasonSpec.FacedIp), oop = Faced(SeasonSpec.FacedOop) };
            if (fc.ip != null || fc.oop != null) hub.faced = fc;
            if (hub.f != null || hub.a != null || hub.faced != null) result.hub = hub;
        }

        private static void ReadShapes(GameRecord r, Result result)
        {
            var holder = r.Items(SeasonSpec.ShapeUse).FirstOrDefault(); if (holder == null) return;
            int? I(GameRecord item, string path) { var v = SeasonDataBuilder.Number(item.Get(path + ".PropertyValue")) ?? SeasonDataBuilder.Number(item.Get(path)) ?? Leading(SeasonDataBuilder.Text(item.Get(path))); return v is double d && d >= 0 && d < 100000 ? (int?)Math.Round(d) : null; }
            List<ShapeRow> Read(string key)
            {
                var list = new List<ShapeRow>();
                foreach (var item in holder.Items(key))
                {
                    string f = SeasonDataBuilder.Text(item.Get("FormationType"));
                    if (string.IsNullOrWhiteSpace(f)) continue;
                    var pct = SeasonDataBuilder.Number(item.Get("FormationUsedPercentage")) ?? Leading(SeasonDataBuilder.Text(item.Get("FormationUsedPercentage")));
                    list.Add(new ShapeRow
                    {
                        f = f.Trim(), st = I(item, "FormationStarted"), gp = I(item, "FormationTotalGames"), min = I(item, "FormationUsedMinutes"), ch = I(item, "ChancesCreated"),
                        pct = pct is double p && p >= 0 && p <= 100 ? Math.Round(p, 1) : (double?)null,
                        every = SeasonDataBuilder.Text(item.Get("FormationChancesFrequency")),
                    });
                }
                return list.Count > 0 ? list : null;
            }
            var s = new Shapes { ip = Read(SeasonSpec.ShapeIp), oop = Read(SeasonSpec.ShapeOop) };
            if (s.ip != null || s.oop != null) result.shapes = s;
        }

        private static void ReadXg(GameRecord r, Result result)
        {
            double? N(GameRecord item, string path)
            {
                var v = SeasonDataBuilder.Number(item.Get(path + ".PropertyValue")) ?? SeasonDataBuilder.Number(item.Get(path)) ?? Leading(SeasonDataBuilder.Text(item.Get(path)));
                return v is double d && !double.IsNaN(d) && !double.IsInfinity(d) && Math.Abs(d) < 1000 ? Math.Round(d, 2) : (double?)null;
            }
            int? P(GameRecord item, string path) => N(item, path) is double p && p >= 1 && p < 200 ? (int?)Math.Round(p) : null;
            var list = new List<XgRow>();
            foreach (var item in r.Items(SeasonSpec.LeagueXg))
            {
                string team = SeasonDataBuilder.Text(item.Get("Team.Name"));
                if (team == null) continue;
                var x = new XgRow
                {
                    team = team, mine = team == result.club, logo = TrophyPack.DatabaseId(item.Get("Team.Club.UniqueId")),
                    pos = P(item, "Position"), xpos = P(item, "XGPosition"),
                    gf = N(item, "XGGoals.ActualValue"), xgf = N(item, "XGGoals.EstimatedValue"),
                    ga = N(item, "XGGoalsAgainst.ActualValue"), xga = N(item, "XGGoalsAgainst.EstimatedValue"),
                    pts = N(item, "XGPoints.ActualValue"), xpts = N(item, "XGPoints.EstimatedValue"),
                };
                if (x.xgf != null) list.Add(x);
            }
            if (list.Count >= 4) result.xg = list;
        }

        private static void ReadTransfers(GameRecord r, Result result)
        {
            string Money(GameRecord item, string path) =>
                SeasonDataBuilder.Text(item.Get(path + ".DisplayValue")) ?? SeasonDataBuilder.Text(item.Get(path));
            double? Raw(GameRecord item, string path) =>
                SeasonDataBuilder.Number(item.Get(path + ".PropertyValue")) ?? SeasonDataBuilder.Number(item.Get(path));
            int? Count(GameRecord item, string path) => Raw(item, path) is double n && n >= 0 && n < 1000 ? (int?)Math.Round(n) : null;
            var list = new List<Club>();
            foreach (var item in r.Items(SeasonSpec.LeagueTransfers))
            {
                string team = SeasonDataBuilder.Text(item.Get("Team.Name"));
                if (team == null) continue;
                list.Add(new Club
                {
                    team = team, mine = team == result.club,
                    logo = TrophyPack.DatabaseId(item.Get("Team.Club.UniqueId")),
                    spent = Money(item, "TransferWindowIncomingCash"), spentRaw = Raw(item, "TransferWindowIncomingCash"),
                    received = Money(item, "TransferWindowOutgoingCash"), receivedRaw = Raw(item, "TransferWindowOutgoingCash"),
                    net = Money(item, "TransferWindowNetCash"), netRaw = Raw(item, "TransferWindowNetCash"),
                    inCount = Count(item, "TransferWindowIncomingPlayers"), outCount = Count(item, "TransferWindowOutgoingPlayers"),
                    topSigning = SeasonDataBuilder.Text(item.Get("TransferWindowBiggestSigningPerson.Name")),
                    topSigningFee = Money(item, "TransferWindowBiggestSigningCash"), topSigningRaw = Raw(item, "TransferWindowBiggestSigningCash"),
                    topSale = SeasonDataBuilder.Text(item.Get("TransferWindowBiggestSalePerson.Name")),
                    topSaleFee = Money(item, "TransferWindowBiggestSaleCash"), topSaleRaw = Raw(item, "TransferWindowBiggestSaleCash"),
                });
            }
            if (list.Count > 0) result.transfers = list;
        }
    }
}
