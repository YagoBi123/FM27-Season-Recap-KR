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
            /// <summary>ft-cup-v3b (Fable FIX-1): the live match's own competition list, only for the in-FM FT card (internal = never sent to the page).</summary>
            internal List<Score> cupScores;
            /// <summary>v5.13: our own match with its numbers, while it is live.</summary>
            public Detail match;
            /// <summary>Fable 611 FIX-1: true only while the in-FM lab channel is on (null = omitted).</summary>
            public bool? infm;
            public string ngWho;   // ng-web-v1
            public string goalOff;   // void-now-v1
        }

        /// <summary>v5.13: one of our matches as the game's match-stats screens show it.</summary>
        /// <summary>club-col-v1: '#rrggbb' / 'RRGGBBAA' / 'RGBA(r, g, b, a)' (0–1) → '#rrggbb'; anything else → null.</summary>
        internal static string HexColour(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return null;
            var s = raw.Trim();
            if (s.StartsWith("#")) s = s.Substring(1);
            if (s.Length == 8) s = s.Substring(0, 6);
            if (s.Length == 6 && uint.TryParse(s, System.Globalization.NumberStyles.HexNumber, System.Globalization.CultureInfo.InvariantCulture, out _)) return "#" + s.ToLowerInvariant();
            if (!s.StartsWith("RGBA(", StringComparison.OrdinalIgnoreCase) || !s.EndsWith(")")) return null;
            var parts = s.Substring(5, s.Length - 6).Split(',');
            if (parts.Length < 3) return null;
            var sb = new System.Text.StringBuilder("#");
            for (int i = 0; i < 3; i++)
            {
                if (!float.TryParse(parts[i].Trim(), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out float v) || !float.IsFinite(v) || v < 0f || v > 1f) return null;
                sb.Append(((int)Math.Round(v * 255f)).ToString("x2"));
            }
            return sb.ToString();
        }

        // apart-colour-v1 (jacob 12-22 photo, Leyton Orient at Arsenal: both red, so the xG and shot bars could not be told apart).
        internal static bool NearColour(string a, string b)
        {
            if (a == null || b == null || a.Length != 7 || b.Length != 7) return false;
            int x = Convert.ToInt32(a.Substring(1), 16), y = Convert.ToInt32(b.Substring(1), 16);
            int r1 = x >> 16, r2 = y >> 16, dr = r1 - r2, dg = ((x >> 8) & 255) - ((y >> 8) & 255), db = (x & 255) - (y & 255);
            float mean = (r1 + r2) / 2f;   // "redmean": close to how far apart two colours look, 0..765
            return Math.Sqrt((2 + mean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - mean) / 256) * db * db) < 150;
        }

        internal static string ApartColour(string ours, string theirs, params string[] others)
        {
            if (!NearColour(ours, theirs)) return theirs;
            foreach (var c in others) if (c != null && !NearColour(ours, c)) return c;
            return NearColour(ours, "#aab4c6") ? "#3f4a63" : "#aab4c6";
        }

        internal sealed class Detail
        {
            internal DateTime TickSeen, ConditionSeen, RatingSeen;
            internal string CompetitionType, Added, HomePrimary, HomeSecondary, AwayPrimary, AwaySecondary, HomeKit, AwayKit;
            internal bool IsPlayOff, SecondLeg;
            internal int? AggHome, AggAway;
            public string home, away, hs, @as, time, comp, stage, date, scorers, potm;
            public string gcRun;
            public long? gcStart;
            internal string matchClock; // MatchTime only, never a scheduled kick-off or latest-score time
            public TacticTimeline.Change[] tacTl;
            /// <summary>club-col-v1 (jacob '우리 팀 파란색이랑 정보창 파란색이랑 달라'): FM's own club primary colours (#rrggbb, what FM's scoreboard shows), null when unknown.</summary>
            public string hcol, acol;
            /// <summary>What the game's match screen is showing (raw, as the game says it), for the mini mode's auto-hide.</summary>
            public string overview, highlight, replay, playing;
            /// <summary>v5.18.4: two more screen values, to tell the in-match tactics screen from the match view.</summary>
            public string commentary, banner;
            /// <summary>Scoreboard: the game's match period and score text as it says them (to spot a penalty shootout and its score).</summary>
            public string period, mscore;
            /// <summary>mgr-h2h-v1: the home and away managers' names (null when unknown or the post is empty).</summary>
            public string hMgr, aMgr;
            public long? homeLogo, awayLogo;
            public bool live, done, mineHome, homeWon, awayWon;
            public int? att;
            public double? potmRating;
            /// <summary>Team numbers by the game's own names (TotalShots, ExpectedGoals, ...), home and away.</summary>
            public Dictionary<string, double> hStats, aStats;
            public List<Man> hMen, aMen;
            /// <summary>v5.18: unused substitutes still on the bench (name, shirt number, condition), for the bench row and Quick Sub.</summary>
            public List<Bench> hBench, aBench;
            /// <summary>v5.18.4: our subs and substitution windows left, as our match tactic says (null when not read yet).</summary>
            public int? qsSubs, qsStops;
            /// <summary>v5.14.2: the game's own incident list per side, as the game words it (type, time, player, second player).</summary>
            public List<Inc> hInc, aInc;
            /// <summary>v5.18.6 (fan chat 자이언트 킬링): the sum of each starting XI's player values in game money, as the
            /// player profiles show them (the scouted range's middle, our own players' value). Kept from the first read with
            /// eleven players; null when unknown.</summary>
            public long? hXIVal, aXIVal;
            /// <summary>v5.19.0 (spoiler gate): where FM's match playback is, in the incidents' time slices: the screen's
            /// slice (cs) and the engine's (lcs). Null when unknown. Goals past it are held back until FM shows them.</summary>
            public int? cs, lcs;
        }

        private static readonly Dictionary<string, long?[]> XiValues = new Dictionary<string, long?[]>();
        private static long? XiValue(GameRecord f, string key, bool ours)
        {
            if (f == null || !f.Lists.TryGetValue(key, out var men) || men == null || men.Count < 11) return null;
            double sum = 0; int known = 0;
            for (int i = 0; i < 11; i++)
            {
                var p = men[i];
                double? lo = Num(p.Get("Player.ScoutedMinValue")), hi = Num(p.Get("Player.ScoutedMaxValue")), v = null;
                if (lo is double a && hi is double b && b > 0) v = (a + b) / 2;
                else if (ours) v = Num(p.Get("Player.Value"));
                if (v is double x && x >= 0) { sum += x; known++; }
            }
            return known >= 9 ? (long?)Math.Round(sum * 11.0 / known) : null; // a player or two unknown: scaled up to eleven
        }
        private static void XiOf(Detail d, GameRecord f)
        {
            try
            {
                if (d == null || f == null || d.home == null || d.away == null) return;
                string k = d.date + "|" + d.home + "|" + d.away;
                lock (XiValues)
                {
                    XiValues.TryGetValue(k, out var have);
                    if (have == null) { if (XiValues.Count > 20) XiValues.Clear(); have = new long?[2]; XiValues[k] = have; }
                    if (have[0] == null) have[0] = XiValue(f, SeasonSpec.MatchPlayersHome, d.mineHome);
                    if (have[1] == null) have[1] = XiValue(f, SeasonSpec.MatchPlayersAway, !d.mineHome);
                    d.hXIVal = have[0]; d.aXIVal = have[1];
                }
            }
            catch (Exception) { }
        }

        internal sealed class Inc { public string type, time, slice, p, p2; }

        private static List<Inc> IncOf(GameRecord f, GameRecord b, string key)
        {
            try
            {
                var rows = f != null ? f.Items(key) : new List<GameRecord>();
                if (rows.Count == 0 && b != null) rows = b.Items(key);
                if (rows.Count == 0 && f != null) rows = f.Items(key + "2");
                if (rows.Count == 0 && b != null) rows = b.Items(key + "2");
                var list = new List<Inc>();
                foreach (var x in rows)
                {
                    var i = new Inc { type = SeasonDataBuilder.Text(x.Get("IncidentType")), time = SeasonDataBuilder.Text(x.Get("TimeString")), slice = SeasonDataBuilder.Text(x.Get("MatchTimeSlice")),
                        p = SeasonDataBuilder.Text(x.Get("Player.Name")), p2 = SeasonDataBuilder.Text(x.Get("Player2.Name")) };
                    if (i.type != null || i.p != null) list.Add(i);
                    if (list.Count >= 40) break;
                }
                return list.Count > 0 ? list : null;
            }
            catch (Exception) { return null; }
        }

        internal sealed class Bench { public string name; public int? no, cond, sharp; }

        private static bool OnBench(List<Bench> list, string name)
        {
            foreach (var item in list) if (item.name == name) return true;
            return false;
        }

        /// <summary>v5.18: players of the match list who are neither on the pitch nor have played (no rating, never came on). Never throws.</summary>
        private static List<Bench> BenchOf(GameRecord f, string key)
        {
            try
            {
                if (f == null) return null;
                var pitch = new HashSet<string>(StringComparer.Ordinal);
                foreach (var p in f.Items(key)) { var n = LiveHub.FullName(SeasonDataBuilder.Text(p.Get("Player.Name"))); if (n != null) pitch.Add(n); }
                if (pitch.Count == 0) return null;
                var list = new List<Bench>();
                foreach (var p in f.Items(key + SeasonSpec.MatchPlayersFull))
                {
                    string name = LiveHub.FullName(SeasonDataBuilder.Text(p.Get("Player.Name")));
                    if (name == null || pitch.Contains(name) || OnBench(list, name)) continue;
                    var rating = Num(p.Get("TotalRating"));
                    if (rating is double r && r > 0) continue; // played and went off
                    if (Minute(p, "Player.CameOnMinute", "CameOnMinute") != null) continue;
                    list.Add(new Bench { name = name, no = Shirt(p.Get("SquadNumber")), cond = CondOf(p) });
                    if (list.Count >= 14) break;
                }
                return list.Count > 0 ? list : null;
            }
            catch (Exception) { return null; }
        }

        // Both sides use the same names. Build this lookup once per sampled read,
        // keeping namesakes ambiguous, including when a name occurs more than twice.
        private static Dictionary<string, GameRecord> ConditionRows(List<GameRecord> rows)
        {
            var by = new Dictionary<string, GameRecord>(rows.Count, StringComparer.Ordinal);
            foreach (var row in rows)
            {
                var name = SeasonDataBuilder.Text(row.Get("Player.Person.Name"));
                if (name != null && !by.TryAdd(name, row)) by[name] = null;
            }
            return by;
        }

        /// <summary>cond-live-v4: lays the match player lists' live condition (and FM's one-word performance) over the men, by name. Returns how many matched.</summary>
        private static int LiveCond(Dictionary<string, GameRecord> by, List<Man> men)
        {
            try
            {
                if (men == null) return 0;
                int hit = 0;
                foreach (var m in men)
                {
                    if (m.name == null || !by.TryGetValue(m.name, out var q) || q == null) continue;
                    var c = CondOf(q, "Player.Condition", "Player.Condition"); if (c != null) { m.cond = c; m.ConditionSeen = DateTime.UtcNow; hit++; }
                    m.perf = SeasonDataBuilder.Text(q.Get("Player.Performance")) ?? m.perf;
                    var b1 = SeasonDataBuilder.Text(q.Get("Player.BodyLanguage.InteractionBodyLanguageString")); var b2 = b1 == null ? SeasonDataBuilder.Text(q.Get("BodyLanguage.InteractionBodyLanguageString")) : null;
                    var b3 = b1 == null && b2 == null ? SeasonDataBuilder.Text(q.Get("Player.Person.BodyLanguage.InteractionBodyLanguageString")) : null;
                    if (b1 != null) BodyHit[0]++; else if (b2 != null) BodyHit[1]++; else if (b3 != null) BodyHit[2]++;
                    m.body = b1 ?? b2 ?? b3 ?? m.body;   // body-probe-v1 (+ Fable r2: count which path answers, 'body hit a/b/c' on the read log)
                    lock (CondCache) CondCache[m.name] = (c, m.perf, m.body, c.HasValue ? m.ConditionSeen : DateTime.UtcNow);   // read-diet-v1
                }
                return hit;
            }
            catch (Exception) { return 0; }
        }

        // read-diet-v1: the live condition / performance / body language read on the last full read that asked the match's player list,
        // by name; the full reads in between (and only within 90 s of the value) use these instead of the stats rows' frozen kick-off value.
        public static readonly int[] BodyHit = new int[3];   // body-probe-v1: Player.BodyLanguage / BodyLanguage / Player.Person.BodyLanguage
        private static readonly Dictionary<string, (int? cond, string perf, string body, DateTime at)> CondCache = new(StringComparer.Ordinal);
        private static DateTime _livePAsked = DateTime.MinValue;
        /// <summary>read-diet-v1: whether this full read asks FM's both-teams match player list (48 rows): the first one, then at most every 25 s.</summary>
        public static bool WantLiveP()
        {
            var now = DateTime.UtcNow;
            if (!LiveNow) { lock (CondCache) CondCache.Clear(); _livePAsked = now; return true; }
            if ((now - _livePAsked).TotalSeconds < 30) return false;   // pp-fast-v1: the condition comes with the tick now; this list is only for FM's words
            _livePAsked = now; return true;
        }
        private static DateTime _tickPAsked = DateTime.MinValue, _subAsk = DateTime.MinValue, _tickCAsked = DateTime.MinValue;
        private static readonly Dictionary<string, int> _subAsks = new(StringComparer.Ordinal);   // Fable r2 P1: at most 3 full reads per unknown name
        /// <summary>pp-fast-v1 (Fable r2): whether the tick that asks the players also asks the live condition list (48 rows): every 10 s; the
        /// ratings come every 5 s. The condition moves about 1 a minute, so the flags/score tick carries the big list half as often.</summary>
        public static bool TickCondNow;
        /// <summary>pp-fast-v1: whether this tick also asks the ratings on the pitch and the live condition: every 5 s while a match is live.</summary>
        // These observations are taken on the same main thread as the existing web feed.
        private static string _flagHome, _flagAway, _flagDate, _flagTime, _flagPlay, _flagReplay, _flagOver;
        private static DateTime _flagAt, _clockMovedAt, _lastPlayerAsk;
        private static bool _freshPlayersWanted;
        private static string _lagHome, _lagAway, _lagDate;
        private static int _lagLines, _lastLag;
        private static DateTime _nextLagLog;

        internal static void ObserveFlags(string time, string playing, string replay, string overview = null)
        {
            var m = _last?.match;
            var now = DateTime.UtcNow;
            _flagsSeenAt = now;   // ft-leave-v1
            bool same = m != null && _flagHome == m.home && _flagAway == m.away && _flagDate == m.date;
            if (!same || ClockSeconds(time) < 0) _clockMovedAt = default;
            else if (time != _flagTime && ClockSeconds(_flagTime) >= 0) _clockMovedAt = now;
            _flagAt = now; _flagTime = time; _flagPlay = playing; _flagReplay = replay; _flagOver = overview;
            _flagHome = m?.home; _flagAway = m?.away; _flagDate = m?.date;
        }

        // The Match global can change underneath a read. Compare its own identity
        // to the active run and cache just managed strings, never an FM object.
        private static string _viewRun, _viewHome, _viewAway, _viewDate;
        private static DateTime _viewAt, _catchupAt;
        private static bool _viewActive;
        private static readonly int[] LagWindow = new int[64];
        private static int _lagCount;
        private static string _sampleRun;

        private static bool IsSameView(GameRecord v, Detail m)
        {
            if (v == null || m?.gcRun == null || m.date == null || m.home == null || m.away == null) return false;
            string h = v.Get("HomeTeam.Name"), a = v.Get("AwayTeam.Name"), day = v.Get("FixtureDate");
            if (h == null || a == null || day == null) return false;
            if (_viewRun == m.gcRun && h == _viewHome && a == _viewAway && day == _viewDate) return true;
            if (m.home != SeasonDataBuilder.Text(h) || m.away != SeasonDataBuilder.Text(a) ||
                m.date != SeasonDataBuilder.Date(day)?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)) return false;
            _viewRun = m.gcRun; _viewHome = h; _viewAway = a; _viewDate = day;
            return true;
        }

        // One sample per verified, playing, non-replay flags response. Include zero
        // and small gaps, independently of the rate-limited "[fresh] lag" warnings.
        private static void FlushLag()
        {
            int n = _lagCount;
            if (n == 0) return;
            _lagCount = 0;
            Array.Sort(LagWindow, 0, n);
            double median = (LagWindow[(n - 1) / 2] + LagWindow[n / 2]) / 2.0;
            LiveHub.Trace?.Invoke($"[fresh] samples={n} median={median:0.#}s p90={LagWindow[(9 * n - 1) / 10]}s max={LagWindow[n - 1]}s (FM clock)");
        }

        internal static bool ObserveView(GameRecord v)
        {
            _viewActive = false;
            var m = MatchNow;
            if (!IsSameView(v, m) || v.Get("MatchIsInReplay") != "False") return false;
            var period = v.Get("MatchStatePeriod");
            if (string.IsNullOrEmpty(period)) return false;
            if (_sampleRun != m.gcRun) { FlushLag(); _sampleRun = m.gcRun; _catchupAt = default; }
            WhistleGate(m, period);  // extra time or shoot-out also re-arms the FT edge
            if (VizFm.IsFullTime(period))
            {
                FlushLag();
                return false;
            }
            if (m.replay == "True" || v.Get("IsPlaying") != "True" || period != m.period || VizFm.IsHalfTime(period)) return false;
            int flags = ClockSeconds(v.Get("MatchTime")), tick = ClockSeconds(m.matchClock);
            if (tick < 0 || flags < 0) return false;
            _viewAt = DateTime.UtcNow;
            _viewActive = true;
            int gap = Math.Max(0, flags - tick);
            LagWindow[_lagCount++] = gap;
            if (_lagCount == LagWindow.Length) FlushLag();
            if (gap < 4 || _viewAt < _catchupAt) return false;
            _catchupAt = _viewAt.AddMilliseconds(350);
            return true;
        }

        internal static bool CurrentViewReady
        {
            get
            {
                var m = MatchNow;
                return _viewActive && !LastWanted && m != null && m.gcRun == _viewRun &&
                    m.replay != "True" && !VizFm.IsBreak(m.period) && (DateTime.UtcNow - _viewAt).TotalSeconds < 2 &&
                    m.hMen?.Count >= 7 && m.aMen?.Count >= 7;
            }
        }

        // Do not publish a partial short answer over a complete snapshot. The
        // controller immediately retries once with both fixture branches enabled.
        internal static bool CompleteCurrentView(GameRecord raw)
        {
            var m = MatchNow;
            var h = raw.Items(SeasonSpec.MatchView).FirstOrDefault();
            var a = raw.Items(SeasonSpec.MatchView + SeasonSpec.MatchAwayKey).FirstOrDefault();
            if (!IsSameView(h, m)) return false;
            if (h.Get("MatchIsInReplay") == "False") WhistleGate(m, h.Get("MatchStatePeriod"));
            if (a == null || (raw.Get("IsDuringMatch") != "True" && raw.Get("IsViewingMatch") != "True") ||
                SeasonDataBuilder.Text(raw.Get(SeasonSpec.Team + ".Name")) != _last?.club ||
                h.Get("MatchIsLive") != "True" || string.IsNullOrEmpty(h.Get("MatchStatePeriod")) ||
                h.Get("MatchIsInReplay") != "False" || VizFm.IsBreak(h.Get("MatchStatePeriod")) ||
                ClockSeconds(h.Get("MatchTime")) < 0 || Goals(h.Get("MatchHomeScore")) < 0 || Goals(h.Get("MatchAwayScore")) < 0)
                return false;
            static bool Ready(GameRecord side, string key)
            {
                if (!side.Lists.TryGetValue(key, out var men) || men == null || men.Count < 7) return false;
                foreach (var row in men) if (string.IsNullOrEmpty(row.Get("Player.Name"))) return false;
                return !string.IsNullOrEmpty(side.Get("Stats"));
            }
            return Ready(h, SeasonSpec.MatchPlayersHome) && Ready(a, SeasonSpec.MatchPlayersAway);
        }

        internal static int ClockSeconds(string text)
        {
            if (string.IsNullOrWhiteSpace(text)) return -1;
            var s = text.AsSpan().Trim().TrimEnd('′').TrimEnd('\'').Trim();
            int colon = s.IndexOf(':');
            var min = colon < 0 ? s : s.Slice(0, colon);
            int plus = min.IndexOf('+');
            static bool Number(ReadOnlySpan<char> v, out int n) => int.TryParse(v.Trim(), NumberStyles.None, CultureInfo.InvariantCulture, out n) && n <= 180;
            if (!Number(plus < 0 ? min : min.Slice(0, plus), out int minutes)) return -1;
            if (plus >= 0) { if (!Number(min.Slice(plus + 1), out int extra)) return -1; minutes += extra; }
            int sec = 0;
            if (colon >= 0 && (!Number(s.Slice(colon + 1), out sec) || sec > 59)) return -1;
            return minutes <= 180 ? minutes * 60 + sec : -1;
        }

        private static bool HaveFlags(Detail m, DateTime now) =>
            m != null && _flagHome == m.home && _flagAway == m.away && _flagDate == m.date &&
            now >= _flagAt && (now - _flagAt).TotalSeconds <= 3 && ClockSeconds(_flagTime) >= 0;

        internal static string BoardClock(string tick, DateTime now, bool diagnose)
        {
            var m = _last?.match;
            if (!HaveFlags(m, now)) return tick;
            if (diagnose) {
                if (_lagHome != m.home || _lagAway != m.away || _lagDate != m.date) {
                    _lagHome = m.home; _lagAway = m.away; _lagDate = m.date;
                    _lastLag = _lagLines = 0; _nextLagLog = default;
                }
                int seconds = ClockSeconds(tick);
                int lag = seconds < 0 ? 0 : ClockSeconds(_flagTime) - seconds;
                if (lag > 5 && lag != _lastLag && _lagLines < 10 && now >= _nextLagLog) {
                    _lagLines++; _nextLagLog = now.AddSeconds(5);
                    LiveHub.Trace?.Invoke($"[fresh] lag {lag} s (flags {_flagTime}, tick {tick}, measured before display)");
                }
                _lastLag = lag;
            }
            return _flagTime;
        }

        /// <summary>pause-keep-v1 (jacob 12-26 '스페이스바 누르면 계속 떠있게'): the user stopped a running match. Read only, from the same flags the
        /// window switch uses. Not a break, the whistle, a shoot-out, a replay or the wait before kick-off: there Space means 'go on' and FM shows
        /// its own screens. On the overview the flag alone may be false for a moment between clips, so the clock has to stand still too.
        /// A full read can hold the flags up for some seconds, so the last word counts for 8 s.</summary>
        internal static bool PausedNow(DateTime now)
        {
            if (_flagPlay != "False" || _flagReplay == "True" || now < _flagAt || (now - _flagAt).TotalSeconds > 8) return false;
            var m = _last?.match;
            if (m == null || !m.live || m.done || _flagHome != m.home || _flagAway != m.away || _flagDate != m.date) return false;
            string p = m.period ?? "";
            foreach (string stop in PauseNot) if (p.IndexOf(stop, StringComparison.OrdinalIgnoreCase) >= 0) return false;
            if (p == "HT" || p == "FT") return false;
            int s = ClockSeconds(_flagTime);
            if (s <= 0 || s == 45 * 60 || s == 90 * 60 || s == 105 * 60) return false;   // the period can lag behind the whistle of a half
            return _flagOver != "True" || _clockMovedAt == default || (now - _clockMovedAt).TotalSeconds >= 1.5;
        }
        private static readonly string[] PauseNot = { "halftime", "half time", "half-time", "fulltime", "full time", "full-time", "after", "break", "pen", "shoot", "하프타임", "종료", "승부차기" };

        private static bool RunningForPlayers(Detail m, DateTime now)
        {
            if (m == null || !m.live || m.done || m.replay == "True" || m.playing == "False") return false;
            string period = m.period ?? "";
            if (period.IndexOf("break", StringComparison.OrdinalIgnoreCase) >= 0 ||
                period.IndexOf("halftime", StringComparison.OrdinalIgnoreCase) >= 0 ||
                period.IndexOf("half time", StringComparison.OrdinalIgnoreCase) >= 0 ||
                period.IndexOf("half-time", StringComparison.OrdinalIgnoreCase) >= 0 ||
                period.IndexOf("fulltime", StringComparison.OrdinalIgnoreCase) >= 0 ||
                period == "HT" || period == "FT" || period.Contains("하프타임") || period.Contains("종료")) return false;
            if (HaveFlags(m, now)) return _flagPlay != "False" && _flagReplay != "True" && ClockSeconds(_flagTime) > 0 &&
                (_flagPlay == "True" || (now - _clockMovedAt).TotalSeconds <= 2);
            return m.playing == "True" && ClockSeconds(m.time) > 0 && (now - m.TickSeen).TotalSeconds <= 3;
        }

        internal static string RequestFreshPlayers(DateTime now)
        {
            var m = _last?.match;
            if (!RunningForPlayers(m, now)) { _freshPlayersWanted = false; return "stopped/no clock"; }
            if ((now - m.ConditionSeen).TotalSeconds <= 3 && (now - m.RatingSeen).TotalSeconds <= 3) return "current";
            if ((now - _lastPlayerAsk).TotalSeconds >= 1) { _freshPlayersWanted = true; _lastPlayerAsk = now; }
            return "waiting for player tick";
        }

        public static bool WantTickPlayers()
        {
            var now = DateTime.UtcNow;
            if (!LiveNow || _last?.match == null) { lock (_subAsks) _subAsks.Clear(); return false; }
            bool urgent = _freshPlayersWanted && (now - _lastPlayerAsk).TotalSeconds <= 2 && RunningForPlayers(_last.match, now);
            _freshPlayersWanted = false;
            if (urgent && (now - _tickPAsked).TotalSeconds >= 1) {
                _tickPAsked = _tickCAsked = now; TickCondNow = true; return true;
            }
            if ((now - _tickPAsked).TotalSeconds < 5) return false;
            _tickPAsked = now; TickCondNow = (now - _tickCAsked).TotalSeconds >= 9.5; if (TickCondNow) _tickCAsked = now; return true;
        }
        /// <summary>pp-fast-v1: lays the tick's ratings and live condition over the men by name; a man on the pitch the last full read did not
        /// have (a substitution) asks for the full read now (at most every 8 s). Returns how many values changed.</summary>
        private static int TickPlayers(GameRecord r, Detail d)
        {
            int n = 0;
            var readAt = DateTime.UtcNow;
            try
            {
                for (int i = 0; i < 2; i++)
                {
                    var men = i == 0 ? d.hMen : d.aMen;
                    var side = r.FirstItem(i == 0 ? SeasonSpec.MatchView + SeasonSpec.TickHome : SeasonSpec.MatchView + SeasonSpec.TickAway);
                    if (side == null || men == null || !side.Lists.TryGetValue(SeasonSpec.TickMen, out var rows) || rows.Count == 0) continue;
                    // The short tick has no shirt numbers. Leave namesakes for the full read.
                    var known = new Dictionary<string, Man>(men.Count, StringComparer.Ordinal);
                    foreach (var man in men)
                        if (man?.name != null && !known.TryAdd(man.name, man)) known[man.name] = null;
                    foreach (var p in rows)
                    {
                        var name = LiveHub.FullName(SeasonDataBuilder.Text(p.Get("Player.Name"))); if (name == null) continue;
                        if (!known.TryGetValue(name, out var man))
                        {
                            if (DateTime.UtcNow - _subAsk > TimeSpan.FromSeconds(8))
                                lock (_subAsks) { _subAsks.TryGetValue(name, out var k); if (k < 3) { _subAsks[name] = k + 1; _subAsk = DateTime.UtcNow; ReadWanted = true; SubAskNote = "tick sub ask " + name + " " + (k + 1); } }
                            continue;
                        }
                        if (man == null) continue;
                        var rt = Num(p.Get("TotalRating"));
                        if (rt is double v && v > 0 && v <= 10)
                        {
                            man.RatingSeen = readAt;
                            if (ReferenceEquals(men, d.mineHome ? d.hMen : d.aMen)) d.RatingSeen = readAt;
                            var rr = Math.Round(Math.Floor(v * 10 + 1e-4) / 10, 1);   // rate-floor-v1 (PC 12-23, 22 men at 21': 11 the same, 11 exactly 0.1 above FM, none below): FM's match screen drops the second decimal, it does not round; 1e-4 keeps a stored 7.3 (7.2999997 as a float) at 7.3
                            if (man.rating != rr) { man.rating = rr; n++; }
                        }
                        else if (rt is double z && z == 0 && man.rating.HasValue) { man.rating = null; n++; }   // Fable c36 FIX-3: only an answered 0 clears
                    }
                }
                var lc = r.FirstItem(SeasonSpec.MatchView + SeasonSpec.TickCond);
                if (lc != null && lc.Lists.TryGetValue(SeasonSpec.MatchLiveAll, out var all))
                {
                    var by = ConditionRows(all);
                    for (int i = 0; i < 2; i++)
                    {
                        var men = i == 0 ? d.hMen : d.aMen;
                        if (men != null)
                            foreach (var m in men)
                            {
                                if (m.name == null || by.Count == 0) continue;
                                // No condition query on most ticks. A sampled list with a missing
                                // or ambiguous row, however, must not keep an old low warning.
                                // Fable c36 FIX-2: not found / namesake / no value = keep the last value (the full read does the same).
                                if (!by.TryGetValue(m.name, out var q) || q == null) continue;
                                var c = CondOf(q, "Player.Condition", "Player.Condition");
                                if (c == null) continue;
                                if (c.HasValue)
                                {
                                    m.ConditionSeen = readAt;
                                    if (ReferenceEquals(men, d.mineHome ? d.hMen : d.aMen)) d.ConditionSeen = readAt;
                                }
                                if (m.cond != c) { m.cond = c; n++; }
                                lock (CondCache) { CondCache.TryGetValue(m.name, out var old); CondCache[m.name] = (c, old.perf ?? m.perf, old.body ?? m.body, readAt); }
                            }
                    }
                }
            }
            catch (Exception) { }
            return n;
        }

        /// <summary>Fable U1: the read that was to carry the list did not start, so the next one asks it again.</summary>
        public static void LivePNotSent() => _livePAsked = DateTime.MinValue;
        public static void TickPNotSent() { _tickPAsked = DateTime.MinValue; if (TickCondNow) _tickCAsked = DateTime.MinValue; }
        public static string SubAskNote;   // Fable r2 P1: shown once on the next full read's note line

        // Full reads replace the Man objects. Carry timestamps, never substitute a previous
        // number for a missing one. Ignore ambiguous rows and different shirt numbers.
        internal static void KeepPlayerTimes(List<Man> incoming, List<Man> previous)
        {
            if (incoming == null || previous == null) return;
            foreach (var man in incoming)
            {
                if (man?.name == null || (man.ConditionSeen != default && man.RatingSeen != default)) continue;
                Man old = null;
                foreach (var candidate in previous)
                {
                    if (candidate?.name != man.name || candidate.no != man.no) continue;
                    if (old != null) { old = null; break; }
                    old = candidate;
                }
                if (old == null) continue;
                if (man.ConditionSeen == default) man.ConditionSeen = old.ConditionSeen;
                if (man.RatingSeen == default) man.RatingSeen = old.RatingSeen;
            }
        }

        private static int CondGapNotes;
        private static int CondKept(List<Man> men)
        {
            if (men == null) return 0;
            int n = 0; var now = DateTime.UtcNow;
            lock (CondCache)
                foreach (var m in men)
                {
                    // cond-keep-v1 (jacob 12-19 '체력이 이상하게': 69′ board showed kick-off 95–98 vs FM 71–79): the full read's
                    // stats rows carry a frozen condition, so the last live value of this match always wins over it (cache is per match).
                    if (m.name == null || !CondCache.TryGetValue(m.name, out var v)) continue;
                    double age = (now - v.at).TotalSeconds;
                    if (v.cond != null && age > 300) { m.cond = null; continue; }   // cond-keep-v1b (Fable b): over 5 min old = '—', never a frozen or stale low number
                    if (v.cond != null) { if (m.cond != v.cond && CondGapNotes < 8 && m.cond is int f0 && v.cond is int l0 && Math.Abs(f0 - l0) >= 10) { CondGapNotes++; Note += $" || [cond-keep] {m.name} read {f0} kept {l0} age {(int)(now - v.at).TotalSeconds}s"; } m.cond = v.cond; m.ConditionSeen = v.at; n++; }
                    if ((now - v.at).TotalSeconds > 90) continue;
                    m.perf = v.perf ?? m.perf; m.body = v.body ?? m.body;
                }
            return n;
        }

        private static List<Bench> BenchFrom(GameRecord b, string key, List<Man> played)
        {
            try
            {
                if (b == null) return null;
                var gone = new HashSet<string>(StringComparer.Ordinal);
                if (played != null) foreach (var m in played) if (m.name != null) gone.Add(m.name);
                var list = new List<Bench>();
                foreach (var p in b.Items(key))
                {
                    string name = LiveHub.FullName(SeasonDataBuilder.Text(p.Get("Person.Name")));
                    if (name == null || gone.Contains(name) || OnBench(list, name)) continue;
                    if (SeasonDataBuilder.Bool(p.Get("Player.MatchWasSubbedOn"))) continue;
                    var sharp = Num(p.Get("Player.Sharpness"));
                    list.Add(new Bench
                    {
                        name = name, no = Shirt(p.Get("Player.SquadNumber")),
                        cond = CondOf(p, "Player.ConditionString", "Player.Condition"),
                        sharp = sharp is double v && v > 0 ? (int?)Math.Round(v > 100 ? v / 100 : v) : null,
                    });
                }
                return list.Count > 0 ? list : null;
            }
            catch (Exception) { return null; }
        }

        internal sealed class Man
        {
            public string name;
            public int? no, goals, assists, shots, onTarget, passes, passesOk, keyPasses, dribbles, tackles, interceptions, lost, fouls, saves;
            internal int? woodwork; // Keep a real zero distinct from a key absent in this build's GameRecord.
            public double? rating, xg, xa, km;
            public int? aerialOk, aerial; // preserve real 0/3, distinct from missing extras
            /// <summary>Condition in percent as the game shows it (null when it gave none).</summary>
            public int? cond;
            // Per player. Internal fields never change the live JSON contract.
            internal DateTime ConditionSeen, RatingSeen;
            /// <summary>pair-face-v1: the person's ID, the name his photo has in the face packs.</summary>
            internal uint? id;
            /// <summary>pair-face-v1: the same ID, given only for an opponent whose photo is in the face packs: the page shows /img/pface/{pf}.</summary>
            public uint? pf;
            public bool yellow, red;
            /// <summary>v5.14.2: the minute he came on or went off (null when the game gave none).</summary>
            public int? on, off;
            /// <summary>v5.23.1: true when the game's on-pitch list no longer has him (subbed off or sent off; FM gave no minute off).</summary>
            public bool? gone;
            /// <summary>Body language as the game words it in the match tactics screen, with its level and direction of change (null when not given).</summary>
            public string body, bodyLv, bodyCh;
            /// <summary>cond-live-v1: morale (the game's number) and its one-word performance from the match player row (null when not given).</summary>
            public string mor, perf;
            /// <summary>More match numbers by the game's own names (Clearances, PossessionWon, ...), only those above zero.</summary>
            public Dictionary<string, double> x;
        }

        /// <summary>"54%", "1.84", "12" or "7,2" as a number; anything else is no number.</summary>
        internal static double? Num(string raw)
        {
            raw = SeasonDataBuilder.Text(raw);
            if (raw == null) return null;
            // Same first-number grammar as before, including isolated '-' and
            // punctuation before the first digit. No builder or partial strings.
            Span<char> chars = raw.Length <= 64 ? stackalloc char[64] : new char[raw.Length];
            int count = 0;
            bool digits = false, point = false;
            foreach (char c in raw)
            {
                if (char.IsDigit(c)) { digits = true; chars[count++] = c; }
                else if (c == '-' && count == 0) chars[count++] = c;
                else if ((c == '.' || c == ',') && count > 0 && !point) { point = true; chars[count++] = '.'; }
                else if (digits) break;
            }
            return double.TryParse(chars[..count], NumberStyles.Float, CultureInfo.InvariantCulture, out var n) && double.IsFinite(n) ? n : null;
        }

        private static int? Shirt(string raw) => Whole(raw) is int n && n > 0 ? n : null;   // -1 = no number chosen yet
        private static int? Whole(string raw) { var n = Num(raw); return n == null ? null : (int?)Math.Round(n.Value); }

        private static readonly (string name, string home, string away)[] StatPaths =
            Array.ConvertAll(SeasonSpec.MatchTeamStats, name => (name, "Stats." + name, AwayStats + "." + name));

        // The short read has a separate away record. Read that side in place
        // instead of copying all its keys and values to a larger home dictionary.
        private static Dictionary<string, double> StatsOf(GameRecord s, string prefix, GameRecord separateAway = null)
        {
            if (s == null) return null;
            Dictionary<string, double> d = null;
            bool away = prefix == AwayStats;
            foreach (var path in StatPaths)
            {
                string raw;
                if (separateAway == null || !separateAway.Values.TryGetValue(path.home, out raw))
                    raw = s.Get(away ? path.away : path.home);
                var n = Num(raw);
                if (n == null) continue;
                d ??= new Dictionary<string, double>(StatPaths.Length, StringComparer.Ordinal);
                d[path.name] = Math.Round(n.Value, 2);
            }
            if (d == null)
            {
                foreach (var pair in DirectPaths)
                {
                    var n = Num(s.Get(away ? pair.away : pair.home));
                    if (n == null) continue;
                    d ??= new Dictionary<string, double>(DirectPaths.Length, StringComparer.Ordinal);
                    d[pair.name] = Math.Round(n.Value, 2);
                }
            }
            return d;
        }

        private static Dictionary<string, double> MergeStats(Dictionary<string, double> old, Dictionary<string, double> now)
        {
            if (old == null) return now;
            // A sparse tick may supply only a previously missing field (including 0.00).
            // Preserve other known keys even when the two dictionaries have the same size.
            bool complete = old.Count <= now.Count;
            if (complete) foreach (var key in old.Keys) if (!now.ContainsKey(key)) { complete = false; break; }
            if (complete) return now;
            var d = new Dictionary<string, double>(old, StringComparer.Ordinal);
            foreach (var kv in now) d[kv.Key] = kv.Value;
            return d;
        }

        private static readonly string[][] Direct =
        {
            new[] { "Possession", "TotalPossession" }, new[] { "Shots", "TotalShots" }, new[] { "ShotsOnTarget", "ShotsOnTarget" },
            new[] { "ExpectedGoals", "ExpectedGoals" }, new[] { "Corners", "Corners" }, new[] { "Fouls", "FoulsMade" },
        };

        private static readonly (string name, string home, string away)[] DirectPaths =
            Array.ConvertAll(Direct, pair => (pair[1], "Home" + pair[0], "Away" + pair[0]));

        /// <summary>"92%" or 92 or 9200 (hundredths) as a whole percentage between 0 and 100.</summary>
        internal static int? CondOf(GameRecord p) => CondOf(p, "Player.ConditionString", "Player.Condition");

        private static int? CondOf(GameRecord p, string text, string number)
        {
            var n = Num(p.Get(text)) ?? Num(p.Get(number));
            if (n == null) return null;
            double v = n.Value;
            if (v > 100 && v <= 10000) v /= 100;
            return v >= 1 && v <= 100 ? (int?)Math.Round(v) : null;   // Fable c36 FIX-1: 0 = no answer (keeps CondOf ?? fallbacks)
        }

        private static Dictionary<string, double> ExtrasOf(GameRecord p)
        {
            Dictionary<string, double> d = null;
            foreach (var name in SeasonSpec.MatchPlayerExtras)
            {
                var n = Num(p.Get(name));
                if (n != null && n.Value > 0)
                {
                    d ??= new Dictionary<string, double>(7, StringComparer.Ordinal);
                    d[name] = Math.Round(n.Value, 2);
                }
            }
            return d;
        }

        private static int? Minute(GameRecord p, string a, string b)
        {
            var n = Whole(p.Get(a)) ?? Whole(p.Get(b));
            return n is int v && v > 0 && v <= 130 ? n : null;
        }

        /// <summary>Adds what the match's own player list knows (minutes on and off, body language) to the players we already have, by name.</summary>
        private static List<Man> WithSquad(List<Man> men, GameRecord f, string key)
        {
            try
            {
                if (men == null || f == null) return men;
                if (!f.Lists.TryGetValue(key + SeasonSpec.MatchSquad, out var squad) || squad == null || squad.Count == 0) return men;
                var by = new Dictionary<string, GameRecord>(squad.Count);
                foreach (var q in squad)
                {
                    var n = SeasonDataBuilder.Text(q.Get("Player.Name")) ?? SeasonDataBuilder.Text(q.Get("Person.Name")) ?? SeasonDataBuilder.Text(q.Get("DisplayString"));
                    if (n != null && !by.ContainsKey(n)) by[n] = q;
                }
                foreach (var m in men)
                {
                    if (m.name == null || !by.TryGetValue(m.name, out var q)) continue;
                    m.on = m.on ?? Minute(q, "CameOnMinute", "CameOnMinute"); m.off = m.off ?? Minute(q, "CameOffMinute", "CameOffMinute");
                    m.body = SeasonDataBuilder.Text(q.Get("BodyLanguage.InteractionBodyLanguageString")) ?? m.body;
                    m.bodyLv = SeasonDataBuilder.Text(q.Get("BodyLanguage.InteractionBodyLanguageLevel")) ?? m.bodyLv;
                    m.bodyCh = SeasonDataBuilder.Text(q.Get("BodyLanguage.InteractionBodyLanguageChangeType")) ?? m.bodyCh;
                    var lc = CondOf(q, "ConditionString", "Condition"); if (lc != null) { m.cond = lc; m.ConditionSeen = DateTime.UtcNow; }   // cond-live-v1: the live match condition wins over the squad value
                    m.mor = SeasonDataBuilder.Text(q.Get("Morale")) ?? m.mor; m.perf = SeasonDataBuilder.Text(q.Get("Performance")) ?? m.perf;
                }
            }
            catch (Exception) { }
            return men;
        }

        // pair-face-v1: the opponents' photos are looked up once per match, on a worker, as soon as the rows say who they are.
        private static void TheirPhotos(Detail d)
        {
            var men = d.mineHome ? d.aMen : d.hMen;
            if (men == null) return;
            try
            {
                LabFaces.Find(men.Where(p => p.id.HasValue).Select(p => p.id.Value).Concat(LiveHub.RaceIds));   // race-face-v1: the league's top scorers in the same walk
                foreach (var p in men) p.pf = p.id is uint id && LabFaces.Has(id) ? id : null;
            }
            catch (Exception) { }
        }

        private static List<Man> MenOf(List<GameRecord> rows)
        {
            var list = new List<Man>(rows.Count);
            var readAt = DateTime.UtcNow;
            foreach (var p in rows)
            {
                string name = LiveHub.FullName(SeasonDataBuilder.Text(p.Get("Player.Name")));
                if (name == null) continue;
                var rating = Num(p.Get("TotalRating"));
                var man = new Man
                {
                    name = name, no = Shirt(p.Get("SquadNumber")), id = MatchLineups.ReadPersonId(p.Get(MatchLineups.PersonId)),
                    rating = rating is double r && r > 0 && r <= 10 ? Math.Round(Math.Floor(r * 10 + 1e-4) / 10, 1) : null,   // rate-floor-v1: dropped, not rounded, as FM shows it
                    goals = Whole(p.Get("Goals")), assists = Whole(p.Get("Assists")), shots = Whole(p.Get("ShotAttempts")),
                    woodwork = Whole(p.Get("ShotHitWoodwork")),
                    onTarget = Whole(p.Get("ShotsOnTarget")), xg = Num(p.Get("ExpectedGoals")), xa = Num(p.Get("ExpectedAssists")),
                    passes = Whole(p.Get("PassAttempts")), passesOk = Whole(p.Get("PassCompleted")), keyPasses = Whole(p.Get("KeyPasses")),
                    aerial = Whole(p.Get("AerialDuelsAttempted")), aerialOk = Whole(p.Get("AerialDuelsCompleted")),
                    dribbles = Whole(p.Get("DribblesMade")), tackles = Whole(p.Get("TackleCompleted")),
                    interceptions = Whole(p.Get("Interceptions")), lost = Whole(p.Get("PossessionLost")), fouls = Whole(p.Get("FoulsMade")),
                    saves = Whole(p.Get("TotalSaves")), km = Num(p.Get("DistanceRan")),
                    yellow = SeasonDataBuilder.Bool(p.Get("YellowCardedInMatch")), red = SeasonDataBuilder.Bool(p.Get("RedCardedInMatch")),
                    x = ExtrasOf(p), cond = CondOf(p, "MatchPlayer.ConditionString", "MatchPlayer.Condition") ?? CondOf(p, "Player.MatchCondition", "Player.MatchCondition") ?? CondOf(p, "ConditionString", "Condition") ?? CondOf(p),   // cond-live-v2: the match's live value first
                    body = SeasonDataBuilder.Text(p.Get("MatchPlayer.BodyLanguage.InteractionBodyLanguageString")), perf = SeasonDataBuilder.Text(p.Get("MatchPlayer.Performance")), mor = SeasonDataBuilder.Text(p.Get("MatchPlayer.Morale")),
                    on = Minute(p, "Player.CameOnMinute", "CameOnMinute"), off = Minute(p, "Player.CameOffMinute", "CameOffMinute"),
                    gone = p.Get(GoneKey) == "True" ? true : null,
                };
                if (man.cond.HasValue) man.ConditionSeen = readAt;
                if (man.rating.HasValue) man.RatingSeen = readAt;
                list.Add(man);
            }
            return list.Count > 0 ? list : null;
        }

        private const string AwayStats = "StatsAway";

        /// <summary>What the last match read brought back (counts only), for the log.</summary>
        public static string Note, NoteLogged, Note2;

        // table-diag-v1 (PC 12-28: our board said 6th, FM 7th): what FM handed over for the live table and the other grounds. One log line each
        // time the counts change, 20 at most; nothing is put together in between.
        public static string TableNote; private static int _tableSig = -1, _tableNotes;
        private static void TellTable(GameRecord r, int rows, List<GameRecord> games)
        {
            try
            {
                int stages = r.Items(SeasonSpec.LiveStages).Count, live = 0, done = 0;
                foreach (var f in games) { if (f.Get("IsLiveMatch") == "True") live++; if (f.Get("HasResult") == "True") done++; }
                int sig = ((stages * 41 + rows) * 41 + games.Count) * 41 * 41 + live * 41 + done;
                if (sig == _tableSig || _tableNotes >= 20) return;
                _tableSig = sig; _tableNotes++;
                TableNote = $"stages {stages}, rows {rows}{(r.ListNotes.TryGetValue(SeasonSpec.LiveStages, out var why) ? " (" + why + ")" : "")}; other grounds {games.Count}, live {live}, done {done}: " +
                    string.Join(" | ", games.Take(12).Select(f => $"{f.Get("HomeTeam.Name")} {f.Get("HomeScore")}-{f.Get("AwayScore")} {f.Get("AwayTeam.Name")} live={f.Get("IsLiveMatch")} result={f.Get("HasResult")} at={f.Get("LatestScoreTime")}/{f.Get("KickoffTime")}"));
            }
            catch (Exception) { }
        }
        private static object _doneDiag;

        /// <summary>The fixture record of <paramref name="key"/> with the away half (read separately) folded in. Never throws.</summary>
        public static GameRecord Fixture(GameRecord r, string key) => FixtureCore(r, key, true, out _);

        private static GameRecord FixtureCore(GameRecord r, string key, bool diagnostics, out GameRecord separateAway)
        {
            separateAway = null;
            try
            {
                var f = r.FirstItem(key);
                var b = r.FirstItem(key == SeasonSpec.MatchView ? SeasonSpec.MatchView + SeasonSpec.MatchAwayKey : key + SeasonSpec.MatchAwayKey);
                if (!diagnostics && key == SeasonSpec.MatchView && (b == null || b.Lists.Count == 0))
                {
                    separateAway = b;
                    return f;
                }
                if (diagnostics)
                {
                    try
                    {
                        string Team(GameRecord x) => x == null ? "-" : x.Values.Count(v => v.Key.StartsWith("Stats.", StringComparison.Ordinal) && v.Value != null).ToString();
                        string Count(GameRecord x, string k) => x == null ? "-" : x.Items(k).Count + (x.ListNotes.TryGetValue(k, out var n) ? " (" + n + ")" : "");
                        Note = key + ": home stats " + Team(f) + ", pitch " + Count(f, SeasonSpec.MatchPlayersHome) +
                            ", all " + Count(f, SeasonSpec.MatchPlayersHome + SeasonSpec.MatchPlayersFull) + "; away stats " + Team(b) +
                            ", pitch " + Count(b, SeasonSpec.MatchPlayersAway) + ", all " + Count(b, SeasonSpec.MatchPlayersAway + SeasonSpec.MatchPlayersFull) +
                            "; incidents " + Count(f, SeasonSpec.MatchPlayersHome + SeasonSpec.MatchIncidents) + " / " + Count(b, SeasonSpec.MatchPlayersAway + SeasonSpec.MatchIncidents) + "; squad " + Count(f, SeasonSpec.MatchPlayersHome + SeasonSpec.MatchSquad) + " / " + Count(b, SeasonSpec.MatchPlayersAway + SeasonSpec.MatchSquad) + SquadSample(f) + CondSample(f, b) + "; other name " + Count(f, SeasonSpec.MatchPlayersHome + SeasonSpec.MatchIncidents + "2") + " / " + Count(f, SeasonSpec.MatchPlayersAway + SeasonSpec.MatchIncidents + "2") + IncSample(f, b);
                    }
                    catch (Exception) { }
                }
                if (key == SeasonSpec.MatchLast) return LastPair(f, b);
                if (f != null && b != null)
                    foreach (var value in b.Values.ToList())
                        if (value.Key.StartsWith("Stats.", StringComparison.Ordinal)) f.Values[AwayStats + value.Key.Substring(5)] = value.Value;
                if (f != null && b != null)
                    foreach (var list in b.Lists)
                        if (list.Value != null && list.Value.Count > 0 && !f.Lists.ContainsKey(list.Key)) f.Lists[list.Key] = list.Value;
                return f;
            }
            catch (Exception) { return null; }
        }

        // v5.23.1 (idle QA 12-04, events 09:55-10:16): the last fixture comes in two reads (home half, away half). After a match
        // one read often brought back one half only (first the away half, later the home half), so the match record was filed
        // half empty or not at all, a match late, and the card pack and the result card took the players of the match before.
        // Now a half is kept until the other half of the SAME fixture comes (from any read: the full read, the live read right
        // after the whistle, or the small retry read), and only a whole pair is handed on.
        private static GameRecord _lastHome, _lastAway, _lastPair;
        private static string _lastHomeId, _lastAwayId, _lastPairId;
        private static readonly object _lastLock = new object();
        /// <summary>v5.23.1: the newest last-fixture read was a half without its other half: ask for the fixture again soon.</summary>
        public static volatile bool LastWanted;
        /// <summary>v5.23.1: the fixture (date|home|away) waiting for its other half, for the log and the retry limit.</summary>
        public static string LastWaiting;

        private static string FixtureId(GameRecord x)
        {
            if (x == null) return null;
            string date = x.Get("FixtureDate"), home = x.Get("HomeTeam.Name"), away = x.Get("AwayTeam.Name");
            return date == null || home == null || away == null ? null : date + "|" + home + "|" + away;
        }

        // 5.23.2: the score a half carries. The same fixture played again after loading an earlier save (another result) never
        // pairs with, or falls back to, a half kept from the dropped play (QA: a 1-2 match's paper written from the dropped 2-0).
        private static string ScoreOf(GameRecord x)
        {
            string hs = x?.Get("HomeScore"), aws = x?.Get("AwayScore");
            return hs == null || aws == null ? null : hs + "-" + aws;
        }
        private static bool SameScore(string a, string b) => a == null || b == null || a == b;

        private static bool HasSide(GameRecord x) =>
            x != null && (x.Values.Any(v => v.Key.StartsWith("Stats.", StringComparison.Ordinal) && v.Value != null) || x.Lists.Values.Any(l => l != null && l.Count > 0));

        /// <summary>v5.23.1: the last fixture as one record, only when both halves of the same fixture are known. Never throws.</summary>
        private static GameRecord LastPair(GameRecord f, GameRecord b)
        {
            try
            {
                lock (_lastLock)
                {
                    // The fixture the game names now (never an older pair when it names none: after loading an earlier save
                    // the pair kept may be a match that, in this save, was never played).
                    string want = FixtureId(f) ?? FixtureId(b);
                    if (want == null) return null;
                    string fid = HasSide(f) ? FixtureId(f) : null, bid = HasSide(b) ? FixtureId(b) : null;
                    string sc = ScoreOf(f) ?? ScoreOf(b);
                    if (fid != null) { _lastHome = f; _lastHomeId = fid; }
                    if (bid != null) { _lastAway = b; _lastAwayId = bid; }
                    if (want == _lastPairId && SameScore(sc, ScoreOf(_lastPair)) && (fid != want || bid != want)) { LastWanted = false; LastWaiting = null; return _lastPair; }
                    if (_lastHomeId == want && _lastAwayId == want && SameScore(ScoreOf(_lastHome), ScoreOf(_lastAway)) && SameScore(sc, ScoreOf(_lastHome)) && SameScore(sc, ScoreOf(_lastAway)))
                    {
                        var m = new GameRecord();
                        foreach (var v in _lastHome.Values) m.Values[v.Key] = v.Value;
                        foreach (var l in _lastHome.Lists) m.Lists[l.Key] = l.Value;
                        foreach (var n in _lastHome.ListNotes) m.ListNotes[n.Key] = n.Value;
                        foreach (var v in _lastAway.Values)
                            if (v.Key.StartsWith("Stats.", StringComparison.Ordinal)) m.Values[AwayStats + v.Key.Substring(5)] = v.Value;
                        foreach (var l in _lastAway.Lists)
                            if (l.Value != null && l.Value.Count > 0 && !m.Lists.ContainsKey(l.Key)) m.Lists[l.Key] = l.Value;
                        _lastPair = m; _lastPairId = want;
                        LastWanted = false; LastWaiting = null;
                        return m;
                    }
                    // Half of a fixture we have no pair for yet: nothing is handed on (a half record filed the wrong players).
                    LastWanted = true; LastWaiting = want;
                    return null;
                }
            }
            catch (Exception) { return null; }
        }

        /// <summary>The players of one side: everyone who played when the game lists them (a finished match), else those on the pitch.</summary>
        // cond-live-v2/v3: which condition names answer, row 6 of each side (for the PC check)
        private static string CondSample(GameRecord f, GameRecord b)
        {
            // cond-live-v3: both sides (the first home row was always the other team's keeper on the PC) and the match's own player list
            try
            {
                string[] k = { "Player.Condition", "MatchPlayer.Condition", "Condition", "Player.MatchCondition", "MatchPlayer.Performance", "MatchPlayer.Morale", "MatchPlayer.BodyLanguage.InteractionBodyLanguageString" };
                string One(GameRecord x, string tag) => x == null ? "" : " " + tag + "{" + (SeasonDataBuilder.Text(x.Get("Player.Name")) ?? "?") + ": " + string.Join(", ", k.Where(n => x.Get(n) != null).Select(n => n + "=" + x.Get(n))) + "}";
                string Sq(GameRecord x, string tag) => x == null ? "" : " " + tag + "{" + (SeasonDataBuilder.Text(x.Get("Player.Name")) ?? "?") + ": Condition=" + x.Get("Condition") + ", ConditionString=" + x.Get("ConditionString") + ", Performance=" + x.Get("Performance") + "}";
                return "; cond [" + One(f?.Items(SeasonSpec.MatchPlayersHome).ElementAtOrDefault(5), "h") + One(b?.Items(SeasonSpec.MatchPlayersAway).ElementAtOrDefault(5), "a")
                    + Sq(f?.Items(SeasonSpec.MatchPlayersHome + SeasonSpec.MatchSquad).ElementAtOrDefault(5), "hs") + Sq(b?.Items(SeasonSpec.MatchPlayersAway + SeasonSpec.MatchSquad).ElementAtOrDefault(5), "as") + " ]";
            }
            catch (Exception) { return ""; }
        }

        private static string SquadSample(GameRecord f)
        {
            try
            {
                var x = f?.Items(SeasonSpec.MatchPlayersHome + SeasonSpec.MatchSquad).FirstOrDefault() ?? f?.Items(SeasonSpec.MatchPlayersAway + SeasonSpec.MatchSquad).FirstOrDefault();
                return x == null ? "" : " [" + string.Join(", ", x.Values.Where(v => v.Value != null).Select(v => v.Key + "=" + v.Value).Take(16)) + "]";
            }
            catch (Exception) { return ""; }
        }

        private static string IncSample(GameRecord f, GameRecord b)
        {
            try
            {
                var x = (f?.Items(SeasonSpec.MatchPlayersHome + SeasonSpec.MatchIncidents).FirstOrDefault()) ?? (f?.Items(SeasonSpec.MatchPlayersHome + SeasonSpec.MatchIncidents + "2").FirstOrDefault()) ?? (f?.Items(SeasonSpec.MatchPlayersAway + SeasonSpec.MatchIncidents + "2").FirstOrDefault()) ?? (b?.Items(SeasonSpec.MatchPlayersAway + SeasonSpec.MatchIncidents).FirstOrDefault());
                return x == null ? "" : " [" + string.Join(", ", x.Values.Where(v => v.Value != null).Select(v => v.Key + "=" + v.Value).Take(6)) + "]";
            }
            catch (Exception) { return ""; }
        }

        private static List<GameRecord> Side(GameRecord f, string key)
        {
            var pitch = f.Items(key);
            var all = f.Items(key + SeasonSpec.MatchPlayersFull).Where(p =>
            {
                var rating = Num(p.Get("TotalRating"));
                return rating is double x && x > 0; // unused substitutes have no rating
            }).ToList();
            // sub-new-v1 (GitHub #307 '선수 교체 했는데 반영 안됨'): a man who just came on has no rating yet, so he was missing from the
            // rated list and, with the counts equal, the man he replaced was never marked gone. FM's on-pitch list is who is on now.
            if (all.Count > 0)
            {
                var rated = new HashSet<string>(all.Select(p => SeasonDataBuilder.Text(p.Get("Player.Name"))).Where(n => n != null), StringComparer.Ordinal);
                foreach (var p in pitch) { var n = SeasonDataBuilder.Text(p.Get("Player.Name")); if (n != null && rated.Add(n)) all.Add(p); }
            }
            if (!(all.Count >= pitch.Count && all.Count > 0)) return pitch;
            // v5.23.1 (idle QA 12-04: the 평점 포메 card kept Fry after his half-time sub and never showed Lund): FM leaves the
            // minute off empty, but its on-pitch list is who is on the pitch now. Everyone else in the full list has gone off.
            if (pitch.Count >= 7 && all.Count > pitch.Count)
            {
                var now = new HashSet<string>(pitch.Select(p => SeasonDataBuilder.Text(p.Get("Player.Name"))).Where(n => n != null), StringComparer.Ordinal);
                foreach (var p in all) { var n = SeasonDataBuilder.Text(p.Get("Player.Name")); if (n != null && !now.Contains(n)) p.Values[GoneKey] = "True"; }
            }
            return all;
        }
        private const string GoneKey = "~gone";

        /// <summary>One fixture record read with SeasonSpec.MatchDetail; null when the game gave no teams. Never throws.</summary>
        public static Detail DetailOf(GameRecord f, string club, bool during = false, string today = null, string rootClock = null)
            => DetailCore(f, club, during, today, rootClock, null);

        private static Detail DetailCore(GameRecord f, string club, bool during, string today, string rootClock, GameRecord separateAway)
        {
            try
            {
                if (f == null) return null;
                string home = SeasonDataBuilder.Text(f.Get("HomeTeam.Name")), away = SeasonDataBuilder.Text(f.Get("AwayTeam.Name"));
                if (home == null || away == null) return null;
                var date = SeasonDataBuilder.Date(f.Get("FixtureDate"));
                string day = date?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
                bool done = SeasonDataBuilder.Bool(f.Get("HasResult"));
                // v5.13.1 (seen in the real game): during our own match the fixture's IsLiveMatch stays False. The match
                // is live when the game says a match is on, this fixture is today's and it has no result yet.
                bool live = SeasonDataBuilder.Bool(f.Get("IsLiveMatch")) || SeasonDataBuilder.Bool(f.Get("MatchIsLive"))
                    || during && !done && day != null && day == today;
                string clock = SeasonDataBuilder.Text(f.Get("MatchTime")) ?? rootClock;
                var det = new Detail
                {
                    home = home, away = away, mineHome = home == club,
                    homeLogo = TrophyPack.DatabaseId(f.Get("HomeTeam.Club.UniqueId")), awayLogo = TrophyPack.DatabaseId(f.Get("AwayTeam.Club.UniqueId")),
                    hs = SeasonDataBuilder.Text(f.Get("MatchHomeScore")) ?? SeasonDataBuilder.Text(f.Get("HomeScore")),
                    @as = SeasonDataBuilder.Text(f.Get("MatchAwayScore")) ?? SeasonDataBuilder.Text(f.Get("AwayScore")),
                    overview = f.Get("IsInOverview"), highlight = f.Get("MatchHighlightVisibility"), replay = f.Get("MatchIsInReplay"), playing = f.Get("IsPlaying"), commentary = f.Get("MatchIsCommentaryOnly"), banner = f.Get("MatchEventBannerVisibility"), period = SeasonDataBuilder.Text(f.Get("MatchStatePeriod")), mscore = SeasonDataBuilder.Text(f.Get("MatchScore")),
                    live = live, done = done, homeWon = SeasonDataBuilder.Bool(f.Get("HomeTeamWon")), awayWon = SeasonDataBuilder.Bool(f.Get("AwayTeamWon")),
                    matchClock = clock,
                    time = (live ? clock : null) ?? SeasonDataBuilder.Text(f.Get("LatestScoreTime")) ?? SeasonDataBuilder.Text(f.Get("KickoffTime")),
                    comp = SeasonDataBuilder.Text(f.Get("Competition.Name")), stage = SeasonDataBuilder.Text(f.Get("StageName")),
                    date = day,
                    att = Whole(f.Get("Attendance")), scorers = SeasonDataBuilder.Text(f.Get("GoalscorersString")),
                    potm = SeasonDataBuilder.Text(f.Get("PlayerOfTheMatch.Name")), potmRating = Num(f.Get("PlayerOfTheMatchRating")),
                    hMgr = SeasonDataBuilder.Text(f.Get("HomeTeamManager.Name")), aMgr = SeasonDataBuilder.Text(f.Get("AwayTeamManager.Name")),
                    hStats = StatsOf(f, "Stats"), aStats = StatsOf(f, AwayStats, separateAway),
                };
                // All six outputs are null without lists. A normal tick has none.
                if (f.Lists.Count != 0)
                {
                    det.hMen = WithSquad(MenOf(Side(f, SeasonSpec.MatchPlayersHome)), f, SeasonSpec.MatchPlayersHome);
                    det.aMen = WithSquad(MenOf(Side(f, SeasonSpec.MatchPlayersAway)), f, SeasonSpec.MatchPlayersAway);
                    det.hBench = BenchOf(f, SeasonSpec.MatchPlayersHome);
                    det.aBench = BenchOf(f, SeasonSpec.MatchPlayersAway);
                    det.hInc = IncOf(f, null, SeasonSpec.MatchPlayersHome + SeasonSpec.MatchIncidents);
                    det.aInc = IncOf(f, null, SeasonSpec.MatchPlayersAway + SeasonSpec.MatchIncidents);
                }
                OneRate(det);
                if (live && !done) { int sl = LiveHub.Slice, lc = LiveHub.LeadCur; if (sl >= 0) det.cs = sl; if (lc >= 0) det.lcs = lc; }
                // Optional display fields are requested on the full fixture read only.
                if (f.Get("Competition.Name") != null) {
                    det.CompetitionType = f.Get("Competition.Type");
                    det.IsPlayOff = SeasonDataBuilder.Bool(f.Get("IsPlayOffs")); det.SecondLeg = SeasonDataBuilder.Bool(f.Get("IsSecondLeg"));
                    det.AggHome = Whole(f.Get("AggregateHomeScore")); det.AggAway = Whole(f.Get("AggregateAwayScore"));
                    det.Added = f.Get("AddedTime") ?? f.Get("MatchInjuryTime");
                    det.HomePrimary = f.Get("HomeTeam.PrimaryColour"); det.HomeSecondary = f.Get("HomeTeam.SecondaryColour");
                    det.AwayPrimary = f.Get("AwayTeam.PrimaryColour"); det.AwaySecondary = f.Get("AwayTeam.SecondaryColour");
                    det.hcol = HexColour(det.HomePrimary); det.acol = HexColour(det.AwayPrimary);
                    det.HomeKit = f.Get("MatchHomeKitColour"); det.AwayKit = f.Get("MatchAwayKitColour");
                    // Our own colour never moves. A rival in the same colour is drawn in its shirt or second colour.
                    if (det.mineHome) det.acol = ApartColour(det.hcol, det.acol, HexColour(det.AwayKit), HexColour(det.AwaySecondary));
                    else det.hcol = ApartColour(det.acol, det.hcol, HexColour(det.HomeKit), HexColour(det.HomeSecondary));
                }
                TheirPhotos(det);
                XiOf(det, f);
                return det;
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

        private static readonly string[] ViewNoteNames =
        {
            "MatchTimeWithoutAddedTime", "MatchPlaybackTime", "MatchInjuryTime", "AddedTime", "IsInOverview",
            "MatchHighlightVisibility", "MatchIsInReplay", "IsPlaying", "MatchIsCommentaryOnly", "MatchEventBannerVisibility",
            "MatchCurrentTimeSlice", "MatchMaximumTimeSlice", "IsManaging", "IsSpectating", "LatestScoreTime"
        };

        public static string Build(GameRecord r) =>
            BuildCore(r, static state => JsonSerializer.Serialize(state, Options));

        // Same as TickBytes. The live publisher already accepts ready-to-send UTF-8.
        internal static byte[] BuildBytes(GameRecord r) =>
            BuildCore(r, static state => JsonSerializer.SerializeToUtf8Bytes(state, Options));

        private static T BuildCore<T>(GameRecord r, Func<Result, T> serialize) where T : class
        {
            var result = new Result
            {
                updated = DateTime.UtcNow.ToString("o", CultureInfo.InvariantCulture),
                club = SeasonDataBuilder.Text(r.Get(SeasonSpec.Team + ".Name")),
                division = SeasonDataBuilder.Text(r.Get(SeasonSpec.Division + ".Name")),
            };
            // The league stage with the most rows is the live table (cups and splits have their own stages).
            // stage-own-v1: the one with our club in it goes first, then the one with the most clubs that have a name.
            var rows = r.Items(SeasonSpec.LiveStages).Select(stage => stage.Items(SeasonSpec.LeagueTable))
                .OrderByDescending(list => list.Exists(x => result.club != null && SeasonDataBuilder.Text(x.Get("Team.Name")) == result.club))
                .ThenByDescending(list => list.Count(x => SeasonDataBuilder.Text(x.Get("Team.Name")) != null)).FirstOrDefault() ?? new List<GameRecord>();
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
            // ft-cup-v3b (Fable FIX-1): the league list goes to the page as before; the cup list (asked only for the in-FM FT card) stays apart
            var leagueItems = r.Items(SeasonSpec.LiveScores);
            _leagueScoresEmpty = leagueItems.Count == 0;
            foreach (var f in leagueItems) { var sc = MakeScore(f); if (sc != null) result.scores.Add(sc); }
            TellTable(r, rows.Count, leagueItems);
            var cupItems = r.Items(SeasonSpec.LiveScoresCup);
            if (cupItems.Count > 0) { _cupSeen = Math.Max(_cupSeen, cupItems.Count); result.cupScores = new List<Score>(cupItems.Count); foreach (var f in cupItems) { var sc = MakeScore(f); if (sc != null) result.cupScores.Add(sc); } }
            Score MakeScore(GameRecord f)
            {
                string home = SeasonDataBuilder.Text(f.Get("HomeTeam.Name")), away = SeasonDataBuilder.Text(f.Get("AwayTeam.Name"));
                if (home == null || away == null) return null;
                return new Score
                {
                    home = home, away = away,
                    homeLogo = TrophyPack.DatabaseId(f.Get("HomeTeam.Club.UniqueId")),
                    awayLogo = TrophyPack.DatabaseId(f.Get("AwayTeam.Club.UniqueId")),
                    hs = SeasonDataBuilder.Text(f.Get("HomeScore")), @as = SeasonDataBuilder.Text(f.Get("AwayScore")),
                    live = f.Get("IsLiveMatch") == "True", done = f.Get("HasResult") == "True",
                    time = SeasonDataBuilder.Text(f.Get("LatestScoreTime")) ?? SeasonDataBuilder.Text(f.Get("KickoffTime")),
                    mine = home == result.club || away == result.club,
                };
            }
            // v5.13: our own match, live: the next fixture while it is being played, else the last one if it still says live.
            bool during = r.Get("IsDuringMatch") == "True" || r.Get("IsViewingMatch") == "True";
            string today = SeasonDataBuilder.Date(r.Get("CurrentGameDate"))?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            try
            {
                var note = new System.Text.StringBuilder(768);
                var nf = r.FirstItem(SeasonSpec.MatchNext);
                note.Append($"during={during} today={today} next: date={nf?.Get("FixtureDate")} result={nf?.Get("HasResult")} live={nf?.Get("IsLiveMatch")} matchLive={nf?.Get("MatchIsLive")} clock={nf?.Get("MatchTime")} score={nf?.Get("HomeScore")}-{nf?.Get("AwayScore")} / {nf?.Get("MatchHomeScore")}-{nf?.Get("MatchAwayScore")} latest={nf?.Get("LatestScoreTime")} poss={nf?.Get("HomePossession")}-{nf?.Get("AwayPossession")} shots={nf?.Get("HomeShots")}-{nf?.Get("AwayShots")}");
                var vf = r.FirstItem(SeasonSpec.MatchView);
                note.Append($" | rootClock={r.Get("MatchTime")} view: {(vf == null ? "none" : vf.Get("HomeTeam.Name") + " v " + vf.Get("AwayTeam.Name"))} date={vf?.Get("FixtureDate")} result={vf?.Get("HasResult")} live={vf?.Get("IsLiveMatch")} matchLive={vf?.Get("MatchIsLive")} clock={vf?.Get("MatchTime")} min={vf?.Get("MatchTimeInMinutes")} period={vf?.Get("MatchStatePeriod")} score={vf?.Get("HomeScore")}-{vf?.Get("AwayScore")} / {vf?.Get("MatchHomeScore")}-{vf?.Get("MatchAwayScore")} / {vf?.Get("MatchScore")} poss={vf?.Get("HomePossession")}-{vf?.Get("AwayPossession")} shots={vf?.Get("HomeShots")}-{vf?.Get("AwayShots")} xg={vf?.Get("HomeExpectedGoals")}-{vf?.Get("AwayExpectedGoals")}");
                note.Append($" viewNote={(r.ListNotes.TryGetValue(SeasonSpec.MatchView, out var vn) ? vn : "-")}");
                if (vf != null)
                    foreach (var name in ViewNoteNames)
                        note.Append(' ').Append(name).Append('=').Append(vf.Get(name));
                Note2 = note.ToString();
            }
            catch (Exception) { }
            string rootClock = during ? SeasonDataBuilder.Text(r.Get("MatchTime")) : null;
            string notes = null;
            foreach (var key in new[] { SeasonSpec.MatchView, SeasonSpec.MatchNext, SeasonSpec.MatchLast })
            {
                var m = DetailOf(Fixture(r, key), result.club, during, today, rootClock);
                notes = notes == null ? Note : notes + " || " + Note;
                if (key == SeasonSpec.MatchView && m != null && m.replay == "False" && _last?.match is { } prior &&
                    m.home == prior.home && m.away == prior.away && m.date == prior.date)
                    WhistleGate(prior, m.period);
                if (m != null && (m.home == result.club || m.away == result.club)) NoteFullTimeCandidate(m);
                if (m == null || !m.live || m.home != result.club && m.away != result.club) continue;
                // The fullest answer wins (the match on screen usually; the next fixture as the fallback).
                if (result.match == null) { result.match = m; continue; }
                var best = result.match;
                if (m.home != best.home || m.away != best.away) continue; // only the same match may fill gaps
                if (best.hMen == null && m.hMen != null) { best.hMen = m.hMen; best.aMen = m.aMen ?? best.aMen; }
                if (best.hBench == null && m.hBench != null) { best.hBench = m.hBench; best.aBench = m.aBench ?? best.aBench; }
                if (best.date == m.date)
                {
                    best.hStats ??= m.hStats;
                    best.aStats ??= m.aStats;
                }
                best.hs = best.hs ?? m.hs; best.@as = best.@as ?? m.@as;
            }
            Note = notes;
            try
            {
                // v5.18: the benches from the game's match line-up (the match lists only hold who has played).
                var m = result.match;
                var bench = m == null ? null : r.FirstItem(SeasonSpec.MatchView + SeasonSpec.MatchBench);
                if (bench != null)
                {
                    m.hBench = BenchFrom(bench, SeasonSpec.MatchBenchHome, m.hMen) ?? m.hBench;
                    m.aBench = BenchFrom(bench, SeasonSpec.MatchBenchAway, m.aMen) ?? m.aBench;
                    Note += $" || bench {bench.Items(SeasonSpec.MatchBenchHome).Count}/{bench.Items(SeasonSpec.MatchBenchAway).Count} -> {m.hBench?.Count ?? 0}/{m.aBench?.Count ?? 0}";
                    var first = bench.FirstItem(SeasonSpec.MatchBenchHome);
                    if (first != null) Note += " first: " + string.Join(", ", first.Values.Select(kv => kv.Key + "=" + kv.Value));
                }
                // cond-live-v4: the live condition from the match's own player lists (by name) wins over the stats rows' frozen value
                var prev = _last?.match;
                if (m != null && (prev == null || prev.done || prev.date != m.date || prev.home != m.home ||
                    prev.away != m.away || prev.mineHome != m.mineHome))
                {
                    lock (CondCache) CondCache.Clear();
                    CondGapNotes = 0;
                }
                var lp = m == null ? null : r.FirstItem(SeasonSpec.MatchView + SeasonSpec.MatchLiveP);
                if (lp == null && m != null) { int kept = CondKept(m.hMen) + CondKept(m.aMen); Note += $" || livep kept {kept}"; }   // read-diet-v1
                if (SubAskNote != null) { Note += " || " + SubAskNote; SubAskNote = null; }
                if (lp != null) Note += $" || body hit {BodyHit[0]}/{BodyHit[1]}/{BodyHit[2]}";
                if (lp != null)
                {
                    var byName = ConditionRows(lp.Items(SeasonSpec.MatchLiveAll));
                    CondKept(m.hMen); CondKept(m.aMen);   // cond-keep-v1b (Fable a): a man missing from a partial list keeps his last live value
                    int homeHit = LiveCond(byName, m.hMen), awayHit = LiveCond(byName, m.aMen);
                    int hit = homeHit + awayHit;
                    if ((m.mineHome ? homeHit : awayHit) > 0) m.ConditionSeen = DateTime.UtcNow;
                    var one = lp.Items(SeasonSpec.MatchLiveAll).ElementAtOrDefault(5);
                    Note += $" || livep {lp.Items(SeasonSpec.MatchLiveAll).Count} hit {hit}"
                        + (one == null ? "" : " [" + string.Join(", ", one.Values.Where(kv => kv.Value != null).Select(kv => kv.Key + "=" + kv.Value).Take(12)) + "]");
                }
                // v5.18.4: our bench and what is left, from the quiet look at our match tactic (its bench slots), when the
                // line-up list gave none (seen in the real game: 9 rows read, none with a usable name).
                var seen = SubWrite.Last;
                if (m != null && seen != null && (DateTime.UtcNow - seen.At).TotalSeconds < 45)
                {
                    m.qsSubs = seen.Subs; m.qsStops = seen.Stops;
                    var men = m.mineHome ? m.hMen : m.aMen;
                    if ((m.mineHome ? m.hBench : m.aBench) == null && seen.Bench.Count > 0)
                    {
                        var gone = new HashSet<string>(StringComparer.Ordinal);
                        if (men != null) foreach (var x in men) if (x.name != null) gone.Add(x.name);
                        var list = seen.Bench.Where(n => !gone.Contains(n)).Select(n => new Bench { name = n }).ToList();
                        if (list.Count > 0) { if (m.mineHome) m.hBench = list; else m.aBench = list; }
                    }
                }
            }
            catch (Exception) { }
            // ft-zero-v1 (jacob 12-22 레이턴–브렌트포드 2-1: 0-0, no shots, no ratings for a minute after he left the match): while FM closes
            // a match the next-fixture row answers once more as live with every number emptied. Such a read keeps what the match last had.
            try
            {
                var pv = _last?.match; var em = result.match;
                if (pv != null && em != null && em.home == pv.home && em.away == pv.away && (em.date == null || em.date == pv.date) && Emptied(em, pv))
                {
                    em.hs = pv.hs; em.@as = pv.@as; em.hStats = pv.hStats; em.aStats = pv.aStats; em.hMen = pv.hMen; em.aMen = pv.aMen;
                    em.hInc = pv.hInc; em.aInc = pv.aInc; em.time = pv.time; em.matchClock = pv.matchClock; em.period = pv.period ?? em.period;
                    em.mscore = pv.mscore ?? em.mscore; em.date ??= pv.date;
                    Note += " || emptied read: kept " + pv.hs + "-" + pv.@as;
                }
            }
            catch (Exception) { }
            HoldScore(result.match);
            MarkPlay(result.match);
            if (result.match != null) AttachTimeline(result.match);
            if (result.match != null) NoteFullTimeCandidate(result.match);
            NoteFtTable(result);
            // ko-gap-v2 (Fable 615 R-1): the full read that the tick asks for when it ends the live state can also find no match node while FM
            // is still settling; dropping _last then stopped the tick (LiveNow false) until the next full read 15-30 s later. For 15 s after
            // the tick ended a live match the old one is kept (not live), so the tick goes on looking and brings it back the moment FM shows it.
            bool keepLast = result.match == null && _last?.match != null && !_last.match.live && !_last.match.done && (DateTime.UtcNow - _liveEndAt).TotalSeconds < 15;
            if (!keepLast && result.match is { } incoming) {
                var previous = _last?.match;
                if (previous != null && incoming.date == previous.date && incoming.home == previous.home && incoming.away == previous.away
                    && incoming.mineHome == previous.mineHome && !previous.done) {
                    KeepPlayerTimes(incoming.hMen, previous.hMen);
                    KeepPlayerTimes(incoming.aMen, previous.aMen);
                    if (incoming.ConditionSeen == default) incoming.ConditionSeen = previous.ConditionSeen;
                    incoming.RatingSeen = previous.RatingSeen; incoming.TickSeen = previous.TickSeen;
                }
                var men = incoming.mineHome ? incoming.hMen : incoming.aMen;
                if (men != null) foreach (var man in men) if (man?.rating > 0) { incoming.RatingSeen = DateTime.UtcNow; break; }
            }
            if (!keepLast && result.match != null) FullReadVersion++;
            if (!keepLast) { _last = result.match != null ? result : null; _miss = 0; _lastAt = DateTime.UtcNow; }   // a kept match does not renew LiveNow (Fable 615 S-1)
            if (result.table.Count == 0 && result.scores.Count == 0 && result.match == null) return null;
            result.infm = InFmPushStore.On ? true : null; result.ngWho = InFmPushStore.On ? InFmPushStore.NativeGoalFresh() : null; result.goalOff = InFmPushStore.On ? InFmPushStore.GoalOffFresh() : null;
            return serialize(DisplayResult(result));
        }

        // EF-3. The full match read alone checks whether to arm the sampler. No disk polling every tick.
        internal static string TimelineFlag;
        private static TacticTimeline _timeline;
        internal static void ResetTimeline() => _timeline = null;
        private static string TimelineKey(Detail d) => d.home + "|" + d.away + "|" + d.date;
        private static bool Same(TacticTimeline t, Detail d) =>
            t != null && d != null && t.Home == d.mineHome && t.Key == TimelineKey(d);
        // cast-tactic-v1: '전술 바꾼 뒤' needs to know when the user changed how we play. One look every two minutes and one after FM's tactics are closed;
        // what is found then goes to that graphic only (CastChanges). The page gets it as before, only with the file.
        private static bool CastAsks => CastStore.IsOn("after");
        internal static TacticTimeline.Change[] CastChanges => _timeline is { Stopped: false, Via: not null } t && Same(t, _last?.match) ? t.Entries : null;
        internal static void TimelineSoon() => _timeline?.Soon(Environment.TickCount64);
        private static void AttachTimeline(Detail d)
        {
            if (d.date == null) return; // missing metadata cannot re-arm a stopped match
            if (!Same(_timeline, d)) ResetTimeline();
            bool file = System.IO.File.Exists(TimelineFlag);
            if (!file && !CastAsks) return;
            _timeline ??= new TacticTimeline(TimelineKey(d), d.mineHome);
            _timeline.Every = file ? 30000 : 120000;
            if (file) d.tacTl = _timeline.Entries;
        }

        // The finished fixture can arrive after ClearMatch. Never reuse the data under another key.
        internal static TacticTimeline.Change[] FinishedTimeline(Detail d) =>
            Same(_timeline, d) && System.IO.File.Exists(TimelineFlag) ? _timeline.Entries : null;

        internal static TacticTimeline DueTimeline(out int minute)
        {
            minute = 0;
            var t = _timeline;
            if (t == null || !t.Due(Environment.TickCount64)) return null;
            var d = _last?.match;
            if (!Same(t, d) || !d.live || d.done || d.replay == "True" || VizFm.IsFullTime(d.period)
                || TacticTimeline.Minute(d.matchClock) is not int min) return null;
            if (!System.IO.File.Exists(TimelineFlag)) { d.tacTl = null; if (!CastAsks) return null; }
            else if (d.tacTl == null) return null;
            minute = min;
            return t;
        }

        internal static int ApplyTimeline(TacticTimeline t, GameRecord raw, int minute)
        {
            var d = _last?.match;
            if (t != _timeline || !Same(t, d) || !LiveNow || !d.live || d.done) return 0;
            if (!System.IO.File.Exists(TimelineFlag)) { d.tacTl = null; return CastAsks ? t.Take(raw, minute) : 0; }
            int added = t.Take(raw, minute);
            if (added != 0)
            {
                d.tacTl = t.Entries;
                // The last stats' timestamp stays unchanged. This tick only sampled tactics.
                LiveHub.PublishMatch(JsonSerializer.Serialize(_last, Options));
            }
            return added;
        }

        // Main-thread sequence for consumers distinguishing full reads from tick merges.
        internal static long FullReadVersion { get; private set; }
        private static Result _last;
        private static DateTime _liveEndAt = DateTime.MinValue;
        private static string _heldMatch;
        private static int _heldHome, _heldAway;

        /// <summary>
        /// The game winds its score back while it replays a goal; the score we show never drops during a replay
        /// (outside one it may: a goal ruled out).
        /// </summary>
        private static double ShotsOf(Detail d) => (d?.hStats != null && d.hStats.TryGetValue("TotalShots", out var h) ? h : 0) + (d?.aStats != null && d.aStats.TryGetValue("TotalShots", out var a) ? a : 0);
        /// <summary>ft-zero-v1: a read of the same match whose score went down while every shot is gone (the old one had some), or that
        /// fell to 0-0 from two or more goals: the fixture row FM empties while it closes the match, not a disallowed goal.</summary>
        private static bool Emptied(Detail now, Detail old)
        {
            if (now == null || old == null || now.replay == "True") return false;   // a replayed goal shows an earlier score: HoldScore's case
            int nh = Math.Max(0, Goals(now.hs)), na = Math.Max(0, Goals(now.@as)), oh = Math.Max(0, Goals(old.hs)), oa = Math.Max(0, Goals(old.@as));
            if (nh >= oh && na >= oa) return false;
            // not a new play of the same fixture (a reload, then kick-off again): before the whistle the clock must not have gone back
            if (!VizFm.IsFullTime(old.period) && TacticTimeline.Minute(now.matchClock) is int nm && TacticTimeline.Minute(old.matchClock) is int om && nm < om - 5) return false;
            if (nh + na == 0 && oh + oa >= 2) return true;
            return (now.hStats != null || now.aStats != null) && ShotsOf(now) == 0 && ShotsOf(old) > 0;
        }
        private static void HoldScore(Detail d)
        {
            if (d == null) return;
            string id = d.date + "|" + d.home + "|" + d.away;
            if (!int.TryParse(d.hs, out int h) || !int.TryParse(d.@as, out int a)) return;
            if (id == _heldMatch && d.replay == "True")
            {
                if (h < _heldHome) { h = _heldHome; d.hs = h.ToString(CultureInfo.InvariantCulture); }
                if (a < _heldAway) { a = _heldAway; d.@as = a.ToString(CultureInfo.InvariantCulture); }
            }
            _heldMatch = id; _heldHome = h; _heldAway = a;
        }
        private static DateTime _lastAt;

        /// <summary>True while the last full read found our match running (the one-second tick only runs then).</summary>
        /// <summary>The match is over: forget it, so the one-second tick stops.</summary>
        public static void Forget() { if (_play != null) _play.Closed = true; _last = null; _viewActive = false; FlushLag(); }
        /// <summary>v5.18 Quick Sub: our club and whether it is the home side of the live match (null when no match is live).</summary>
        public static (string Club, bool Home)? Ours { get { var l = _last; return l?.match == null || !l.match.live ? null : (l.club, l.match.mineHome); } }
        private static int _miss;
        /// <summary>Set when a tick saw the match end: the behaviour reads the whole match again right away.</summary>
        public static volatile bool ReadWanted;

        /// <summary>viz-ht-v1: the game's match period text right now (e.g. half-time), or null.</summary>
        public static string PeriodNow { get { var m = _last?.match; return m == null || !LiveNow ? null : m.period; } }
        /// <summary>season-turn-v1: the day of the match on now ("yyyy-MM-dd"), null outside a match.</summary>
        internal static string DayNow { get { var m = _last?.match; return m == null || !LiveNow ? null : m.date; } }
        public static bool LiveNow => _last != null && (DateTime.UtcNow - _lastAt).TotalSeconds < 45;
        // ft-leave-v1 (jacob 12-19 '얘들 늦게 사라짐'): FM's match-screen flags stop when FM leaves the match screen. After full time,
        // flags quiet for 4 s while the live read still runs = FM is on its inbox/news screens, so in-FM controls step aside.
        private static DateTime _flagsSeenAt;
        private static string _leftFtKey;
        internal static bool LeftAfterFullTime
        {
            get
            {
                var m = _last?.match;
                if (m == null || !m.live || _flagsSeenAt == default) return false;
                bool fin = m.done || string.Equals(m.period, "FullTime", StringComparison.OrdinalIgnoreCase);
                if (!fin) { _leftFtKey = null; return false; }   // Fable F-2: a replay of the same fixture starts un-left
                // ft-leave-v2 (PC kit9: folded 빠른 설정 came back over FM's inbox for a few s after Ctrl+F6): once FM left the
                // finished match's screen, this match stays 'left' (a screen change can send one more flag burst)
                string key = m.date + "|" + m.home + "|" + m.away;
                if (_leftFtKey == key) return true;
                if ((DateTime.UtcNow - _flagsSeenAt).TotalSeconds <= 7) return false;   // Fable FIX-1: past the 5–5.6 s full-read flag gap
                _leftFtKey = key; return true;
            }
        }
        /// <summary>moment-here-v1: FM's match screen sent its flags within the last seconds, so it is in front right now.</summary>
        internal static bool MatchScreenSeen(double seconds) => _flagsSeenAt != default && (DateTime.UtcNow - _flagsSeenAt).TotalSeconds <= seconds;
        internal static DateTime FlagsSeenAt => _flagsSeenAt;
        internal static Detail MatchNow { get { var m = _last?.match; return m == null || !m.live || !LiveNow ? null : m; } }

        // othergoal: immutable value copies from the latest live read. Never expose mutable FM snapshots.
        internal readonly record struct OtherScore(string Home, string Away, long? HId, long? AId, int H, int A, string Time);
        internal readonly record struct OtherRow(string Team, long? Id, int? Pos, int? Pts, int? Gd, bool Mine, string Division);
        public static int CopyLiveScores(OtherScore[] dst)
        {
            var list = _last?.scores; int n = 0;
            if (dst == null || list == null || MatchNow == null) return 0;
            foreach (var s in list) {
                if (n >= dst.Length) break;
                if (s == null || !s.live || s.done || s.mine || s.home == null || s.away == null) continue;
                if (int.TryParse(s.hs, out int h) && h >= 0 && int.TryParse(s.@as, out int a) && a >= 0)
                    dst[n++] = new(s.home, s.away, s.homeLogo, s.awayLogo, h, a, s.time);
            }
            return n;
        }
        public static int CopyLiveTable(OtherRow[] dst)
        {
            var r = _last; int n = 0;
            if (dst == null || r?.table == null || MatchNow == null || r.table.Count > dst.Length) return 0;
            foreach (var t in r.table) if (t?.team != null)
                dst[n++] = new(t.team, t.logo, t.pos, t.points, t.gf - t.ga, t.mine || t.team == r.club, r.division);
            return n;
        }
        private static string _ftLiveKey;
        private static Detail _ftDetail;
        private static DateTime _ftAt = DateTime.MinValue;
        internal static string BoardDivision => _last?.division;
        internal static void BoardLeaguePlace(out int position, out int opening)
        {
            position = 0; opening = _ftKickPos ?? 0;
            var rows = _last?.table;
            if (rows == null) return;
            for (int i = 0; i < rows.Count; i++) {
                var row = rows[i];
                if (row != null && (row.mine || row.team == _last.club)) { position = row.pos ?? i + 1; break; }
            }
        }
        internal static Detail FullTimeNow => _ftDetail != null && (DateTime.UtcNow - _ftAt).TotalSeconds < 75 ? _ftDetail : null;
        internal static void NoteFullTimeCandidate(Detail m)
        {
            if (m == null || m.replay == "True" || m.home == null || m.away == null) return;
            string k = (m.date ?? "") + "|" + m.home + "|" + m.away;
            bool fin = m.done || (!string.IsNullOrEmpty(m.period) && (m.period.Equals("FullTime", StringComparison.OrdinalIgnoreCase) || m.period.Equals("FT", StringComparison.OrdinalIgnoreCase) || m.period.IndexOf("After", StringComparison.OrdinalIgnoreCase) == 0 || m.period.IndexOf("종료", StringComparison.Ordinal) >= 0));
            if (m.live && !fin) { _ftLiveKey = k; return; }
            if (!fin || k != _ftLiveKey) return;
            // Preserve the already materialised result for the later LastFixture pass.
            // Keep this independent of _ftDetail, whose identity is only a date and two teams.
            var play = _play;
            if (play != null && play.Same(m.date, m.home, m.away) && (m.gcRun == null || m.gcRun == play.Id)
                && (m.hMen != null || m.aMen != null)) play.ShotResult = m;
            if (_ftDetail == null || ((_ftDetail.date ?? "") + "|" + _ftDetail.home + "|" + _ftDetail.away) != k) _ftDetail = m;
            else { _ftDetail.done |= m.done; _ftDetail.homeWon |= m.homeWon; _ftDetail.awayWon |= m.awayWon; _ftDetail.mscore = m.mscore ?? _ftDetail.mscore; _ftDetail.period = m.period ?? _ftDetail.period; _ftDetail.hs = m.hs ?? _ftDetail.hs; _ftDetail.@as = m.@as ?? _ftDetail.@as; _ftDetail.potm ??= m.potm; _ftDetail.potmRating ??= m.potmRating; _ftDetail.att ??= m.att; _ftDetail.comp ??= m.comp; if ((m.hInc?.Count ?? 0) >= (_ftDetail.hInc?.Count ?? 0)) _ftDetail.hInc = m.hInc ?? _ftDetail.hInc; if ((m.aInc?.Count ?? 0) >= (_ftDetail.aInc?.Count ?? 0)) _ftDetail.aInc = m.aInc ?? _ftDetail.aInc; if ((m.hMen?.Count ?? 0) >= (_ftDetail.hMen?.Count ?? 0)) _ftDetail.hMen = m.hMen ?? _ftDetail.hMen; if ((m.aMen?.Count ?? 0) >= (_ftDetail.aMen?.Count ?? 0)) _ftDetail.aMen = m.aMen ?? _ftDetail.aMen; if (m.hStats != null && m.hStats.Count >= (_ftDetail.hStats?.Count ?? 0)) _ftDetail.hStats = m.hStats; if (m.aStats != null && m.aStats.Count >= (_ftDetail.aStats?.Count ?? 0)) _ftDetail.aStats = m.aStats; }
            OneRate(_ftDetail);
            _ftAt = DateTime.UtcNow;
        }
        // mom-rate-v1: FM keeps the man of the match's mark twice, and the two can differ by .1. The one in his own line is what FM's lists show.
        private static void OneRate(Detail m)
        {
            if (string.IsNullOrWhiteSpace(m?.potm)) return;
            foreach (var men in new[] { m.hMen, m.aMen })
                if (men != null) foreach (var man in men)
                    if (man != null && man.rating is > 0 && string.Equals(man.name, m.potm, StringComparison.OrdinalIgnoreCase)) { m.potmRating = man.rating; return; }
        }
        /// <summary>infm-v1 (lab, jacob 12-14 '우리도 그런 식으로'): what the in-FM test card shows: both clubs, score, clock,
        /// period, whether we are home, and the game's scorer text; null with no live match. Read only.</summary>
        public static (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers)? CardNow { get { var m = _last?.match; return m == null || !m.live || !LiveNow ? null : (m.home, m.away, m.hs, m.@as, m.time, m.period, m.mineHome, m.scorers); } }
        /// <summary>infm-v1 (Fable R-8): the last goal incident on one side's list (scorer, assist, minute) and how many goal incidents that list has, or null. Read only.</summary>
        public static (string Scorer, string Assist, string Time, int Count)? LastGoal(bool home)
        {
            try
            {
                var m = _last?.match; var list = m == null ? null : home ? m.hInc : m.aInc;
                if (list == null) return null;
                int n = 0, at = -1;
                for (int i = 0; i < list.Count; i++)
                {
                    var t = list[i]?.type ?? "";
                    if (GoalIncidentKind(t) == 1) { n++; at = i; }   // PC 12-14: FM's types are numbers (1 = goal); the card showed the club name
                }
                if (at >= 0) return (list[at].p, list[at].p2, list[at].time, n);
                return (null, null, null, 0);
            }
            catch (Exception) { }
            return null;
        }
        /// <summary>milestone-v1 (lab): how many goals (not own goals) this player has on one side's incident list in the live match. Read only.</summary>
        public static int GoalsInMatchBy(bool home, string name)
        {
            try
            {
                var m = _last?.match; var list = m == null ? null : home ? m.hInc : m.aInc;
                if (list == null || string.IsNullOrWhiteSpace(name)) return 0;
                string want = name.Trim(); int n = 0;
                for (int i = 0; i < list.Count; i++)
                {
                    var inc = list[i];
                    if (inc != null && GoalIncidentKind(inc.type) == 1 && string.Equals((inc.p ?? "").Trim(), want, StringComparison.OrdinalIgnoreCase)) n++;
                }
                return n;
            }
            catch (Exception) { return 0; }
        }
        /// <summary>infm-goal-v1 (lab): latest goal incident for <paramref name="home"/> (including an opponent own goal),
        /// total goal incidents recorded for that side, and whether FM marked the fixture finished; null with no live match. Read only.</summary>
        public static (string Scorer, string Assist, string Min, int Count, bool OwnGoal, bool Done)? LastGoalNow(bool home)
        {
            var m = _last?.match;
            if (m == null || !m.live || !LiveNow) return null;
            string scorer = null, assist = null, min = null;
            int count = 0, bestOrder = -1;
            bool bestOg = false;
            var ownList = home ? m.hInc : m.aInc;
            var oppList = home ? m.aInc : m.hInc;
            var ownMen = home ? m.hMen : m.aMen;
            var ownBench = home ? m.hBench : m.aBench;
            var oppMen = home ? m.aMen : m.hMen;
            var oppBench = home ? m.aBench : m.hBench;
            if (ownList != null)
            {
                for (int i = 0; i < ownList.Count; i++)
                {
                    var inc = ownList[i];
                    if (inc == null) continue;
                    int kind = GoalIncidentKind(inc.type);
                    if (kind == 1)
                    {
                        count++;
                        int ord = GoalIncidentOrder(inc.time, i);
                        if (ord >= bestOrder) { bestOrder = ord; scorer = inc.p; assist = inc.p2; min = inc.time; bestOg = false; }
                    }
                    else if (kind == 2 && HasSquadPlayer(oppMen, oppBench, inc.p))
                    {
                        count++;
                        int ord = GoalIncidentOrder(inc.time, i);
                        if (ord >= bestOrder) { bestOrder = ord; scorer = inc.p; assist = null; min = inc.time; bestOg = true; }
                    }
                }
            }
            if (oppList != null)
            {
                for (int i = 0; i < oppList.Count; i++)
                {
                    var inc = oppList[i];
                    if (inc == null || GoalIncidentKind(inc.type) != 2 || HasSquadPlayer(ownMen, ownBench, inc.p)) continue;
                    count++;
                    int ord = GoalIncidentOrder(inc.time, i);
                    if (ord >= bestOrder) { bestOrder = ord; scorer = inc.p; assist = null; min = inc.time; bestOg = true; }
                }
            }
            return (scorer, assist, min, count, bestOg, m.done);
        }

        private static bool HasSquadPlayer(List<Man> men, List<Bench> bench, string name)
        {
            if (string.IsNullOrEmpty(name)) return false;
            if (men != null)
                for (int i = 0; i < men.Count; i++)
                    if (men[i]?.name == name) return true;
            if (bench != null)
                for (int i = 0; i < bench.Count; i++)
                    if (bench[i]?.name == name) return true;
            return false;
        }

        private static int GoalIncidentOrder(string time, int index)
        {
            if (string.IsNullOrEmpty(time)) return index;
            int baseMin = 0, added = 0;
            bool inBase = false, afterPlus = false;
            for (int i = 0; i < time.Length; i++)
            {
                char c = time[i];
                if (char.IsDigit(c))
                {
                    if (!afterPlus) { baseMin = baseMin * 10 + (c - '0'); inBase = true; }
                    else added = added * 10 + (c - '0');
                }
                else if (c == '+' && inBase) afterPlus = true;
                else if (inBase && !char.IsWhiteSpace(c)) break;
            }
            return inBase ? (baseMin * 100 + added) * 100 + index : index;
        }

        /// <summary>1 = goal / scored penalty, 2 = own goal, 0 = anything else (including missed penalties, disallowed goals, shootout).</summary>
        internal static int GoalIncidentKind(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return 0;
            int s = 0, e = raw.Length;
            while (s < e && char.IsWhiteSpace(raw[s])) s++;
            while (e > s && char.IsWhiteSpace(raw[e - 1])) e--;
            int len = e - s;
            if (len <= 0) return 0;
            bool digits = true;
            for (int i = s; i < e; i++) if (!char.IsDigit(raw[i])) { digits = false; break; }
            if (digits) return len != 1 ? 0 : raw[s] == '1' ? 1 : raw[s] == '2' ? 2 : 0;   // FM's own numbers; 2 seen in a match 12-28 (N. Mendes 22')

            if (raw.IndexOf("miss", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("saved", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("fail", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("disallow", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("ruled out", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("cancel", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("no goal", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("nogoal", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("offside", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("var", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("shoot", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("실축", StringComparison.Ordinal) >= 0
                || raw.IndexOf("노골", StringComparison.Ordinal) >= 0
                || raw.IndexOf("실패", StringComparison.Ordinal) >= 0
                || raw.IndexOf("막힘", StringComparison.Ordinal) >= 0
                || raw.IndexOf("선방", StringComparison.Ordinal) >= 0
                || raw.IndexOf("취소", StringComparison.Ordinal) >= 0
                || raw.IndexOf("무효", StringComparison.Ordinal) >= 0
                || raw.IndexOf("오프사이드", StringComparison.Ordinal) >= 0
                || raw.IndexOf("승부차기", StringComparison.Ordinal) >= 0)
            {
                return 0;
            }
            if (raw.IndexOf("own", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("자책", StringComparison.Ordinal) >= 0
                || raw.IndexOf("o.g", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("kendi kalesine", StringComparison.OrdinalIgnoreCase) >= 0
                || (len == 2 && (raw[s] == 'o' || raw[s] == 'O') && (raw[s + 1] == 'g' || raw[s + 1] == 'G')))
            {
                return 2;
            }
            if (raw.IndexOf("goal", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("골", StringComparison.Ordinal) >= 0
                || raw.IndexOf("득점", StringComparison.Ordinal) >= 0
                || raw.IndexOf("penalty", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("페널티", StringComparison.Ordinal) >= 0
                || raw.IndexOf("pen.", StringComparison.OrdinalIgnoreCase) >= 0
                || (len == 3 && string.Compare(raw, s, "pen", 0, 3, StringComparison.OrdinalIgnoreCase) == 0)
                || (len == 2 && string.Compare(raw, s, "pk", 0, 2, StringComparison.OrdinalIgnoreCase) == 0)
                || (len == 3 && string.Compare(raw, s, "gol", 0, 3, StringComparison.OrdinalIgnoreCase) == 0))
            {
                return 1;
            }
            return 0;
        }
        /// <summary>infm-bar-v1 (lab): red-card count per side from expulsion incidents in Detail.hInc/aInc (with stats/player fallback). Read only.</summary>
        public static (int Home, int Away) RedCardsNow()
        {
            var m = _last?.match;
            if (m == null || !m.live || !LiveNow) return (0, 0);
            return (CountSideReds(m.hInc, m.hMen, m.hStats), CountSideReds(m.aInc, m.aMen, m.aStats));
        }

        private static int CountSideReds(List<Inc> incs, List<Man> men, Dictionary<string, double> stats)
        {
            int incReds = 0;
            HashSet<string> seenRed = null;   // Fable FIX-1: an unknown incident of a sent-off man counts once per man
            if (incs != null)
            {
                for (int i = 0; i < incs.Count; i++)
                {
                    var inc = incs[i];
                    if (inc == null) continue;
                    string t = inc.type ?? "";
                    if (IsRedCardIncident(t)) incReds++;
                    else if (IsUnknownNumericIncident(t) && !string.IsNullOrEmpty(inc.p) && IsManRedCarded(men, inc.p)
                        && (seenRed ??= new HashSet<string>(StringComparer.Ordinal)).Add(inc.p.Trim())) incReds++;
                }
            }
            int menReds = 0;
            if (men != null)
                for (int i = 0; i < men.Count; i++)
                    if (men[i]?.red == true) menReds++;
            int statReds = stats != null && stats.TryGetValue("RedCards", out var sr) && sr > 0 ? (int)Math.Round(sr) : 0;
            int n = Math.Max(incReds, Math.Max(menReds, statReds));
            return n < 0 ? 0 : n > 3 ? 3 : n;
        }

        // pen-word-v1 (Fable FIX-3): whole words only ('pen', 'pen.', 'penalty', 'pk', '(p)'), so Spence / Carpenter are not penalties
        private static readonly System.Text.RegularExpressions.Regex PenWordRe = new(@"(?i)(\b(pen|penalty|pk)\b|\(\s*p\s*\)|페널티|PK)", System.Text.RegularExpressions.RegexOptions.Compiled);
        internal static bool IsPenaltyGoalText(string raw) => !string.IsNullOrWhiteSpace(raw) && PenWordRe.IsMatch(raw);

        internal static bool IsRedIncidentForSide(Inc inc, List<Man> men) =>
            inc != null && !string.IsNullOrWhiteSpace(inc.p) && (IsRedCardIncident(inc.type ?? "")
                || (IsUnknownNumericIncident(inc.type ?? "") && IsManRedCarded(men, inc.p)));

        internal static bool SideHasPlayer(List<Man> men, List<Bench> bench, string name) => HasSquadPlayer(men, bench, name);

        private static bool IsRedCardIncident(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return false;
            return raw.IndexOf("red", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("second yellow", StringComparison.OrdinalIgnoreCase) >= 0   // Fable FIX-1: not any 'second'
                || raw.IndexOf("sent off", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("sending", StringComparison.OrdinalIgnoreCase) >= 0
                || raw.IndexOf("퇴장", StringComparison.Ordinal) >= 0
                || raw.IndexOf("레드", StringComparison.Ordinal) >= 0;
        }

        internal static bool IsUnknownNumericIncident(string raw)
        {
            string t = raw.Trim();
            if (t.Length == 0 || t == "1" || t == "2" || t == "6" || t == "7" || t == "8" || t == "38" || t == "41") return false;   // 41 = a goal taken back
            for (int i = 0; i < t.Length; i++) if (!char.IsDigit(t[i])) return false;
            return true;
        }

        private static bool IsManRedCarded(List<Man> men, string name)
        {
            if (men == null) return false;
            for (int i = 0; i < men.Count; i++)
                if (men[i]?.red == true && men[i].name == name) return true;
            return false;
        }

        internal struct StatSnap
        {
            public string Label;
            public double Home, Away;
            public bool HasHome, HasAway;
            public readonly bool Both => HasHome && HasAway;
            public readonly bool Any => HasHome || HasAway;
            public readonly bool HomeLead => Both && Home > Away + 0.005;
            public readonly bool AwayLead => Both && Away > Home + 0.005;
            public byte Decimals;
            public bool Percent;
        }

        internal struct TableRowSnap
        {
            public int Pos, Played, Gd, Points;
            public string Team;
            public sbyte Arrow;
            public bool Mine;
        }

        private static readonly string[] InfoStatShortIds = { "poss", "xg", "shots", "sot", "chances", "corners", "pass", "fouls" };
        private static readonly (string Key, string AltKey, string Label, byte Decimals, bool Percent)[] InfoStatCatalog =
        {
            ("TotalPossession", "Possession", "점유율", 0, true),
            ("ExpectedGoals", null, "xG", 2, false),
            ("TotalShots", "Shots", "슈팅", 0, false),
            ("ShotsOnTarget", null, "유효 슈팅", 0, false),
            ("ChancesCreated", null, "기회 창출", 0, false),
            ("Corners", null, "코너킥", 0, false),
            ("PassCompletionPercentage", null, "패스 성공률", 0, true),
            ("FoulsMade", "Fouls", "파울", 0, false),
        };

        /// <summary>infm-info-v1 (lab): copies up to <c>dst.Length</c> available match stats into a pre-allocated buffer. Read only.</summary>
        public static int CopyMatchStats(StatSnap[] dst)
        {
            var m = _last?.match;
            if (m == null || !m.live || !LiveNow) return 0;
            return CopyStatsOf(m, dst);
        }

        /// <summary>ft-plus-v1 (lab): the same numbers from any read match (the full-time card's own copy). Read only.</summary>
        public static int CopyStatsOf(Detail m, StatSnap[] dst)
        {
            if (dst == null || dst.Length == 0) return 0;
            if (m == null || (m.hStats == null && m.aStats == null)) return 0;
            string allow = InFmCfg.HasJson ? InFmCfg.GetStr("info", "stats", null) : null;
            int n = 0;
            for (int i = 0; i < InfoStatCatalog.Length && n < dst.Length; i++)
            {
                if (allow != null && allow.IndexOf(InfoStatShortIds[i], StringComparison.OrdinalIgnoreCase) < 0) continue;
                var def = InfoStatCatalog[i];
                var stat = ReadStat(m.hStats, m.aStats, def.Key, def.AltKey, def.Decimals, def.Percent);
                if (!stat.Any) continue;
                stat.Label = def.Label;
                dst[n++] = stat;
            }
            return n;
        }

        // A zero in a double slot is meaningful only if its side answered. Rebuild both flags
        // on every copy, even if this array slot held a complete pair on the previous sample.
        internal static StatSnap ReadStat(Dictionary<string, double> home, Dictionary<string, double> away,
            string key, string alt = null, byte decimals = 0, bool percent = false)
        {
            var s = new StatSnap { Decimals = decimals, Percent = percent };
            s.HasHome = TryGetStatValue(home, key, alt, out s.Home);
            s.HasAway = TryGetStatValue(away, key, alt, out s.Away);
            return s;
        }

        private static bool TryGetStatValue(Dictionary<string, double> map, string k1, string k2, out double val)
        {
            val = 0;
            if (map == null) return false;
            if (map.TryGetValue(k1, out val) && double.IsFinite(val) && val >= 0) return true;
            if (k2 != null && map.TryGetValue(k2, out val) && double.IsFinite(val) && val >= 0) return true;
            val = 0;
            return false;
        }

        /// <summary>infm-info-v1 (lab): copies a 5-row live table window centred on our club (2 above, ours, 2 below). Read only.</summary>
        public static int CopyLiveTableWindow(TableRowSnap[] dst)
        {
            if (dst == null || dst.Length == 0) return 0;
            var last = _last;
            var table = last?.table;
            if (last?.match == null || !last.match.live || !LiveNow || table == null || table.Count == 0) return 0;
            int mineIdx = -1;
            for (int i = 0; i < table.Count; i++)
            {
                var r = table[i];
                if (r != null && (r.mine || (!string.IsNullOrEmpty(last.club) && r.team == last.club))) { mineIdx = i; break; }
            }
            if (mineIdx < 0) return 0;
            int cap = Math.Min(5, Math.Min(dst.Length, table.Count));
            int start = Math.Max(0, Math.Min(mineIdx - 2, table.Count - cap));
            int n = 0;
            for (int i = 0; i < cap; i++)
            {
                var r = table[start + i];
                if (r == null) continue;
                int pos = r.pos ?? (start + i + 1);
                sbyte arr = r.arrow == "up" ? (sbyte)1 : r.arrow == "down" ? (sbyte)-1 : (sbyte)0;
                dst[n++] = new TableRowSnap
                {
                    Pos = pos,
                    Team = r.team ?? "?",
                    Played = r.played ?? 0,
                    Gd = (r.gf ?? 0) - (r.ga ?? 0),
                    Points = r.points ?? 0,
                    Arrow = arr,
                    Mine = (start + i) == mineIdx || r.mine,
                };
            }
            return n;
        }

        // ft-plus-v1 (lab, jacob 12-14 '경기후 팝업 내용 더 발전'): our league table place at kick-off and the table as it stood at
        // full time, kept per match (the live result is dropped a few seconds after FM leaves the match). Read only, no FM reads of its own.
        private static string _ftTblKey, _ftTblDivision;
        private static int? _ftKickPos;
        private static List<Row> _ftTblRows;
        private static List<Score> _ftScores;
        private static void NoteFtTable(Result r)
        {
            try
            {
                var m = r?.match;
                if (m == null || m.replay == "True" || m.home == null || m.away == null) return;
                bool hasTable = r.table != null && r.table.Count > 0;   // ft-cup-v2 (PC 12cfd933): a cup day has no table, but the other results still count
                string k = (m.date ?? "") + "|" + m.home + "|" + m.away;
                if (k != _ftTblKey)
                {
                    if (!m.live || m.done) return;   // only a match first seen live gets a kick-off place
                    _ftTblKey = k; _ftKickPos = null; _ftScores = null; _ftScoresMax = 0; _cupSeen = 0;
                    if (hasTable) foreach (var row in r.table) if (row != null && (row.mine || row.team == r.club)) { _ftKickPos = row.pos; break; }
                }
                if (hasTable) { _ftTblRows = r.table; _ftTblDivision = r.division; }   // else keep the last league table we saw
                var sl = r.scores != null && r.scores.Count > 0 ? r.scores : r.cupScores;   // ft-cup-v3b
                if (sl != null && sl.Count > 0) _ftScores = sl;
                _ftScoresMax = Math.Max(_ftScoresMax, sl?.Count ?? 0); _ftScoresLast = sl?.Count ?? -1;
            }
            catch (Exception) { }
        }

        /// <summary>ft-plus-v1: for a finished match, our place at kick-off, now, and up to <c>dst.Length</c> rows around us, when the
        /// match was in our league (the competition name matches the division); else 0. Read only.</summary>
        public static int CopyFtTable(Detail d, TableRowSnap[] dst, out int kickPos, out int nowPos, bool anyComp = false)
        {
            kickPos = nowPos = 0;
            if (d == null || dst == null || dst.Length == 0) return 0;
            string k = (d.date ?? "") + "|" + d.home + "|" + d.away;
            var table = _ftTblRows; string div = _ftTblDivision;
            if (k != _ftTblKey || table == null || table.Count == 0) return 0;
            string comp = d.comp?.Trim();
            if (!anyComp && (string.IsNullOrEmpty(comp) || string.IsNullOrEmpty(div))) return 0;   // Fable R-1: unknown competition = no table
            if (!anyComp && comp.IndexOf(div.Trim(), StringComparison.OrdinalIgnoreCase) < 0 && div.IndexOf(comp, StringComparison.OrdinalIgnoreCase) < 0) return 0;
            string ours = d.mineHome ? d.home : d.away;
            int mineIdx = -1;
            for (int i = 0; i < table.Count; i++) { var r = table[i]; if (r != null && (r.mine || r.team == ours)) { mineIdx = i; break; } }
            if (mineIdx < 0) return 0;
            nowPos = table[mineIdx].pos ?? (mineIdx + 1); kickPos = _ftKickPos ?? 0;
            int cap = Math.Min(dst.Length, table.Count), start = Math.Max(0, Math.Min(mineIdx - cap / 2, table.Count - cap)), n = 0;
            for (int i = 0; i < cap; i++)
            {
                var r = table[start + i]; if (r == null) continue;
                dst[n++] = new TableRowSnap { Pos = r.pos ?? (start + i + 1), Team = r.team ?? "?", Played = r.played ?? 0, Gd = (r.gf ?? 0) - (r.ga ?? 0), Points = r.points ?? 0, Arrow = 0, Mine = (start + i) == mineIdx };
            }
            return n;
        }

        /// <summary>ft-cup-v1 (jacob 12-14 '순위표나 그런게'): other matches FM listed with ours (same day), finished ones first, ours
        /// left out; for the FT card after a cup match. Read only.</summary>
        private static int _ftScoresMax, _ftScoresLast = -1;
        /// <summary>ft-cup-v2 diag: how many other scores the match reads carried (most seen, last), for the FT log line.</summary>
        // ft-cup-v3: ask the live match's competition list only while the league list is empty during a live match
        private static bool _leagueScoresEmpty; private static int _cupSeen;
        public static bool WantCupScores => LiveNow && _leagueScoresEmpty;   // callers add the recent match gate (ReportPanel.InFmRecapWanted)
        public static string FtScoresDiag => "cup list max " + _cupSeen + ", scores seen max " + _ftScoresMax + ", last " + _ftScoresLast + ", kept " + (_ftScores?.Count ?? -1) + ", key " + (_ftTblKey == null ? "none" : "set");
        public static int CopyFtOthers(Detail d, (string Home, string Hs, string As, string Away, bool Done)[] dst)
        {
            if (d == null || dst == null || dst.Length == 0) return 0;
            string k = (d.date ?? "") + "|" + d.home + "|" + d.away;
            var list = _ftScores;
            if (k != _ftTblKey || list == null) return 0;
            int n = 0;
            for (int pass = 0; pass < 2 && n < dst.Length; pass++)
                foreach (var sc in list)
                {
                    if (n >= dst.Length) break;
                    if (sc == null || sc.mine || sc.home == null || sc.away == null || (sc.home == d.home && sc.away == d.away)) continue;
                    if (sc.done != (pass == 0)) continue;
                    if (string.IsNullOrEmpty(sc.hs) && string.IsNullOrEmpty(sc.@as)) continue;
                    dst[n++] = (sc.home, sc.hs ?? "-", sc.@as ?? "-", sc.away, sc.done);
                }
            return n;
        }

        internal struct PlayerSnap
        {
            public string Name;
            public int No, Goals, Assists, Shots, OnTarget, Cond, On, Off;
            public bool HasGoals, HasAssists, HasCond, HasRating;
            public DateTime ConditionSeen, RatingSeen;
            public readonly bool LowCondition => HasCond && Cond < 55 && !SubbedOff;

            // Reused row keys and the existing scorer delta use negative sentinels.
            // The presence bits also keep default(PlayerSnap) from becoming a real zero.
            internal void CopyNumbers(Man p)
            {
                HasGoals = p.goals is >= 0;
                HasAssists = p.assists is >= 0;
                HasCond = p.cond is >= 0 and <= 100;
                HasRating = p.rating is > 0 and <= 10; // FM uses unrated zero for unused substitutes.
                Goals = HasGoals ? p.goals.Value : -1;
                Assists = HasAssists ? p.assists.Value : -1;
                Cond = HasCond ? p.cond.Value : -1;
                Rating = HasRating ? (float)p.rating.Value : -1f;
                ConditionSeen = p.ConditionSeen;
                RatingSeen = p.RatingSeen;
            }
            /// <summary>pp-web-pos-v1: FM's match position bit mask (x.Position, same as the web board) and the MatchTime minute (0 = none).</summary>
            public int PosMask, Mt;
            public float Rating, Xg;
            public int PassesOk, Passes, AerialOk, Aerial;
            public bool Yellow, Red, SubbedOff;
            /// <summary>pp-body-v1 (jacob 12-14 15:29 '컨디션도'): FM's body-language word, else its one-word performance (null = none).</summary>
            public string Body;
            /// <summary>pp-inj-v1 (jacob 12-14 15:29 '다친선수 표시'): a starter with a match minute that is no card and no substitution = hurt (same rule as the web board's ✚).</summary>
            public bool Injured;
        }

        /// <summary>pp-subs-tag-v1 (jacob 12-14 15:43 '교체기회랑 5명중 어케남았는지'): subs and stops left as the quiet tactic look last saw them (-1 = unknown).</summary>
        public static void OurSubsSeen(out int left, out int stops)
        {
            var m = _last?.match;
            left = m?.qsSubs ?? -1; stops = m?.qsStops ?? -1;
        }

        /// <summary>infm-scorer-v1 / infm-pp-v1 (lab): copies our team's live match players into a pre-allocated buffer. Read only.</summary>
        public static int CopyOurMen(PlayerSnap[] dst)
        {
            var m = _last?.match;
            return m == null ? 0 : CopySideMen(m, m.mineHome, dst);
        }

        internal static int CopySideMen(Detail m, bool homeSide, PlayerSnap[] dst)
        {
            if (dst == null || dst.Length == 0 || m == null || !m.live || !LiveNow) return 0;
            var men = homeSide ? m.hMen : m.aMen;
            if (men == null || men.Count == 0) return 0;
            int n = 0;
            // pp-inj-v1: minutes in which a man came on (men past the first eleven), so a starter's minute there is a substitution, not a knock
            int cameMask0 = 0, cameMask1 = 0, cameMask2 = 0, cameMask3 = 0;
            for (int i = 11; i < men.Count; i++)
            {
                var q = men[i]; if (q == null) continue;
                int v = q.on ?? (q.x != null && q.x.TryGetValue("MatchTime", out var qm) ? (int)qm : 0);
                if (v <= 0 || v > 127) continue;
                if (v < 32) cameMask0 |= 1 << v; else if (v < 64) cameMask1 |= 1 << (v - 32); else if (v < 96) cameMask2 |= 1 << (v - 64); else cameMask3 |= 1 << (v - 96);
            }
            bool Came(int v) => v > 0 && v <= 127 && ((v < 32 ? cameMask0 >> v : v < 64 ? cameMask1 >> (v - 32) : v < 96 ? cameMask2 >> (v - 64) : cameMask3 >> (v - 96)) & 1) != 0;
            for (int i = 0; i < men.Count && n < dst.Length; i++)
            {
                var p = men[i];
                if (p == null || string.IsNullOrWhiteSpace(p.name)) continue;
                bool off = p.off != null || p.gone == true;
                int mtm = p.x != null && p.x.TryGetValue("MatchTime", out var pm) ? (int)pm : 0;
                bool hurt = i < 11 && !off && !p.yellow && !p.red && mtm > 0 && !Came(mtm);
                var snap = new PlayerSnap
                {
                    Name = LiveHub.FullName(p.name),   // name-full-v3 (PC 00100b28: pp/subq still "Dael F..."; FullName was only used for sub pairing)
                    No = p.no ?? 0,
                    Shots = p.shots ?? -1,
                    OnTarget = p.onTarget ?? -1,
                    PassesOk = p.passesOk ?? -1, Passes = p.passes ?? -1,
                    AerialOk = p.aerialOk ?? -1, Aerial = p.aerial ?? -1,
                    On = p.on ?? 0,
                    Off = p.off ?? 0,
                    Xg = p.xg is double x && double.IsFinite(x) ? (float)x : -1f,
                    Yellow = p.yellow,
                    Red = p.red,
                    SubbedOff = off,
                    Body = string.IsNullOrWhiteSpace(p.body) ? (string.IsNullOrWhiteSpace(p.perf) ? null : p.perf) : p.body,
                    Injured = hurt,
                    PosMask = p.x != null && p.x.TryGetValue("Position", out var px) && px > 0 ? (int)px : 0,
                    Mt = mtm,
                };
                snap.CopyNumbers(p);
                dst[n++] = snap;
            }
            return n;
        }

        // Same fixture, different play after a reload. Build/Tick publish a single identity;
        // the frame reader and VizFm only read it. A pause or a missing tick is not a restart.
        private sealed class Play
        {
            internal readonly string Date, Home, Away, Key;
            internal readonly string Id = Guid.NewGuid().ToString("N");
            internal readonly long Start = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            internal int Peak;
            internal bool Closed;
            internal Detail ShotResult;
            internal Play(Detail d) { Date = d.date; Home = d.home; Away = d.away; Key = TimelineKey(d); }
            internal bool Same(string date, string home, string away) => Date == date && Home == home && Away == away;
        }
        private static volatile Play _play;
        // speed1-ft. The game can report HasResult from kick-off. Only the period edge
        // of our actual play arms a read. A replay of the same fixture gets another run.
        internal readonly record struct Whistle(string Run, string Day, string Home, string Away,
            bool MineHome, long At);
        internal static Whistle? PendingWhistle;
        private static string _whistledRun;
        internal static void WhistleGate(Detail m, string period)
        {
            if (m == null || m.replay == "True" || !m.live || m.gcRun == null || string.IsNullOrEmpty(period) ||
                m.gcRun != GcRun(m.date, m.home, m.away)) return;
            if (string.Equals(period, "FullTime", StringComparison.OrdinalIgnoreCase))
            {
                if (m.gcRun == _whistledRun) return;
                _whistledRun = m.gcRun;
                PendingWhistle = new Whistle(m.gcRun, m.date, m.home, m.away, m.mineHome, Environment.TickCount64);
            }
            else if (_whistledRun == m.gcRun && (period.StartsWith("ExtraTime", StringComparison.OrdinalIgnoreCase)
                || period.StartsWith("Penalt", StringComparison.OrdinalIgnoreCase) || period.StartsWith("Shoot", StringComparison.OrdinalIgnoreCase)))
            {
                PendingWhistle = null;
                _whistledRun = null;
                LiveHub.WhistleResult = null;
            }
        }
        internal static bool SameWhistle(Whistle w) => _whistledRun == w.Run && w.Run == GcRun(w.Day, w.Home, w.Away);
        // Do not let LastPair fill a missing half from an earlier play of this fixture.
        internal static Detail ReadWhistle(GameRecord raw, string club)
        {
            var home = raw.Items(SeasonSpec.MatchLast).FirstOrDefault();
            var away = raw.Items(SeasonSpec.MatchLast + SeasonSpec.MatchAwayKey).FirstOrDefault();
            if (!HasSide(home) || !HasSide(away) || FixtureId(home) == null || FixtureId(home) != FixtureId(away) ||
                ScoreOf(home) == null || ScoreOf(home) != ScoreOf(away) ||
                home.Get("HasResult") != "True" || away.Get("HasResult") != "True") return null;
            var detail = DetailOf(LastPair(home, away), club);
            if (detail != null)
            {
                // The in-play Match*Score can still lag the two settled rows.
                detail.hs = home.Get("HomeScore");
                detail.@as = home.Get("AwayScore");
            }
            return detail;
        }

        private static Result _whistlePacket;
        private static Result DisplayResult(Result current)
        {
            var m = current?.match;
            return m != null && _whistledRun != null && m.gcRun == _whistledRun &&
                _whistlePacket?.match?.gcRun == m.gcRun && LiveHub.WhistleResult != null
                    ? _whistlePacket : current;
        }

        internal static bool ConfirmWhistle(Whistle w, Detail d)
        {
            if (!SameWhistle(w) || d == null || d.live || !d.done || d.replay == "True" ||
                d.date != w.Day || d.home != w.Home || d.away != w.Away || d.mineHome != w.MineHome ||
                !int.TryParse(d.hs, out int h) || !int.TryParse(d.@as, out int a) || h < 0 || a < 0) return false;
            d.tacTl = FinishedTimeline(d);
            d.period = "FullTime";
            d.gcRun = w.Run;
            // A separate object from _last/_ftDetail. Neither flags nor a later tick
            // may change what the incremental snapshot is about to consume.
            var result = new Result { match = d, club = w.MineHome ? w.Home : w.Away,
                updated = DateTime.UtcNow.ToString("o", CultureInfo.InvariantCulture) };
            if (_last?.match?.gcRun == w.Run)
            {
                result.table = _last.table;
                result.division = _last.division;
                foreach (var x in _last.scores)
                    if (!x.mine) result.scores.Add(x);
            }
            result.scores.Add(new Score { mine = true, done = true, home = w.Home, away = w.Away, hs = d.hs, @as = d.@as });
            LiveHub.PublishMatch(JsonSerializer.Serialize(result, Options));
            _whistlePacket = result;
            LiveHub.WhistleResult = d;
            return true;
        }
        internal static Detail ShotResult(string run, int home, int away)
        {
            var play = _play;
            var m = play?.ShotResult;
            return m != null && play.Id == run && Goals(m.hs) == home && Goals(m.@as) == away ? m : null;
        }
        internal static string GcRun(string date, string home, string away)
        {
            var p = _play;
            return p != null && p.Same(date, home, away) ? p.Id : null;
        }
        private static void MarkPlay(Detail d)
        {
            if (d == null || !d.live || string.IsNullOrEmpty(d.date) || string.IsNullOrEmpty(d.home) || string.IsNullOrEmpty(d.away)) return;
            var p = _play;
            // Read MatchTime only, never scheduled kickoff. No parsing allocations on the tick.
            string t = d.matchClock;
            int n = 0, i = 0;
            while (t != null && i < t.Length && i < 3 && t[i] >= '0' && t[i] <= '9') n = n * 10 + (t[i++] - '0');
            bool same = p != null && p.Same(d.date, d.home, d.away);
            bool kick = string.Equals(d.period, "KickOff", StringComparison.OrdinalIgnoreCase);
            bool replay = string.Equals(d.replay, "True", StringComparison.OrdinalIgnoreCase);
            bool fresh = same && i != 0 && n <= 5 && !d.done && !replay && Goals(d.hs) == 0 && Goals(d.@as) == 0
                && (kick || string.IsNullOrEmpty(d.period) || string.Equals(d.period, "FirstHalf", StringComparison.OrdinalIgnoreCase))
                && (p.Closed || p.Peak > n + 20 || (kick && n == 0 && p.Peak > 0));
            if (!same || fresh) { _whistlePacket = null; _play = p = new Play(d); }
            if (!replay) p.Peak = Math.Max(p.Peak, n);
            if (string.Equals(d.period, "FullTime", StringComparison.OrdinalIgnoreCase)) p.Closed = true;
            d.gcRun = p.Id;
            d.gcStart = p.Start;
            WhistleGate(d, d.period);
        }
        internal static (string Key, string Run, long Start, string Hs, string As, string Min)? ClipNow
        {
            get
            {
                var d = _last?.match; var p = _play;
                if (p == null || d == null || !d.live || !LiveNow || d.gcRun != p.Id) return null;
                return (p.Key, p.Id, p.Start, d.hs, d.@as, d.matchClock);
            }
        }
        /// <summary>gclip-v1: the live match (home|away|date), its score as the tick last saw it, and its clock; null with no live match.</summary>
        public static (string Key, string Hs, string As, string Min)? ScoreNow { get { var m = _last?.match; return m == null || !m.live || !LiveNow ? null : (m.home + "|" + m.away + "|" + m.date, m.hs, m.@as, m.time); } }

        /// <summary>
        /// The one-second tick (SeasonSpec.BuildMatchTick): clock, score, screen state and team numbers laid over the
        /// last full answer. Null when there is nothing to update. Never throws.
        /// </summary>
        private static DateTime _goalAsk;
        private static int Goals(string v) => int.TryParse(v, System.Globalization.NumberStyles.Integer, CultureInfo.InvariantCulture, out var n) ? n : -1;

        public static string Tick(GameRecord r) =>
            TickCore(r, static state => JsonSerializer.Serialize(state, Options));

        // The in-game publisher needs UTF-8, not a transient UTF-16 copy. Keep
        // exactly the same merge, heartbeat, serializer options and error handling.
        internal static byte[] TickBytes(GameRecord r) =>
            TickCore(r, static state => JsonSerializer.SerializeToUtf8Bytes(state, Options));

        private static T TickCore<T>(GameRecord r, Func<Result, T> serialize) where T : class
        {
            try
            {
                var last = _last;
                if (last?.match == null) return null;
                // The small tick needs the same merge, without constructing and discarding the full-read log.
                var f = FixtureCore(r, SeasonSpec.MatchView, false, out var separateAway);
                var m = DetailCore(f, last.club, true, last.match.date, null, separateAway);
                if (m != null && m.live && (m.home != last.match.home || m.away != last.match.away || (m.date != null && m.date != last.match.date))) return null;
                if (m != null && !m.live && m.replay != "True" && m.date == last.match.date &&
                    m.home == last.match.home && m.away == last.match.away &&
                    string.Equals(m.period, "FullTime", StringComparison.OrdinalIgnoreCase))
                    WhistleGate(last.match, m.period);
                if (m == null || !m.live)
                {
                    // v5.16.2: the match screen is gone or the game has the result. Two quiet looks in a row (never
                    // one: the game can drop the node for a moment) end the live state at once instead of after the
                    // next full read, and that full read is asked for now.
                    if (++_miss < 2 || !last.match.live) return null;
                    last.match.live = false; _liveEndAt = DateTime.UtcNow;
                    if (m != null && m.done && m.home == last.match.home && m.away == last.match.away) { last.match.done = true; if (!Emptied(m, last.match)) { last.match.hs = m.hs ?? last.match.hs; last.match.@as = m.@as ?? last.match.@as; }   /* ft-zero-v1 */ NoteFullTimeCandidate(m); NoteFullTimeCandidate(last.match); }
                    ReadWanted = true;
                    last.updated = DateTime.UtcNow.ToString("o", CultureInfo.InvariantCulture); last.infm = InFmPushStore.On ? true : null; last.ngWho = InFmPushStore.On ? InFmPushStore.NativeGoalFresh() : null; last.goalOff = InFmPushStore.On ? InFmPushStore.GoalOffFresh() : null;
                    return serialize(DisplayResult(last));
                }
                _miss = 0;
                var d = last.match;
                if (Emptied(m, d)) return null;   // ft-zero-v1: the emptied row never overwrites the running match
                // ko-gap-v1 (jacob's PC 12-12 22:36: every window over FM went off ~30 s right after kick-off): two quiet looks while FM was
                // still settling into the match ended the live state, and only the next full read (15-30 s later) brought it back although
                // the tick saw the same match live again a second later. The tick now brings it back itself and asks for the full read.
                if (!d.live && !m.done) { d.live = true; ReadWanted = true; Note = "live again (tick)"; }
                // ng-done-v1 diag (Fable Q2): the tick's own row also says 'has result' while the match is live → say once per detail.
                if (d.done && m.done && !ReferenceEquals(_doneDiag, d)) { _doneDiag = d; Note = "done while live: row date=" + (m.date ?? "") + " period=" + (m.period ?? "") + " " + (m.home ?? "") + " v " + (m.away ?? ""); }
                if (d.done && !m.done) d.done = false;   // done-gate-v1 (12-08 노츠 카운티): a result flag from the kick-off read goes once FM's live fixture says no result
                _lastAt = d.TickSeen = DateTime.UtcNow; // a validated live tick is also proof this fixture is still open
                if (m.time != null) d.time = m.time;
                d.matchClock = m.matchClock;
                // goal-now-v1 (jacob 12-11 'FMJH 득점 패널은 골 순간 바로 뜨는데'): the 1-2 s tick sees the score first; the goal's incident
                // (scorer, time slice) only came with the next full read, 15-30 s later, and the page held the goal until then. A score
                // that went up asks for the full read now, so the incident and its slice arrive within a second or two and the page's
                // slice gate lets the goal out when FM's playback reaches it (never before the 3D shows it).
                if ((Goals(m.hs) > Goals(d.hs) || Goals(m.@as) > Goals(d.@as)) && DateTime.UtcNow - _goalAsk > TimeSpan.FromSeconds(3)) { _goalAsk = DateTime.UtcNow; ReadWanted = true; }
                d.hs = m.hs ?? d.hs; d.@as = m.@as ?? d.@as;
                d.replay = m.replay ?? d.replay;
                HoldScore(d);
                d.overview = m.overview ?? d.overview; d.highlight = m.highlight ?? d.highlight;
                d.replay = m.replay ?? d.replay; d.playing = m.playing ?? d.playing;
                d.commentary = m.commentary ?? d.commentary; d.banner = m.banner ?? d.banner;
                d.period = m.period ?? d.period; d.mscore = m.mscore ?? d.mscore;
                MarkPlay(d);
                if (m.date != null && m.date == d.date && m.replay == "False")
                {
                    // Only score-change ticks request incidents. The next full
                    // read reconciles corrections, including event deletions.
                    if (m.hInc != null && m.hInc.Count >= (d.hInc?.Count ?? 0)) d.hInc = m.hInc;
                    if (m.aInc != null && m.aInc.Count >= (d.aInc?.Count ?? 0)) d.aInc = m.aInc;
                }
                NoteFullTimeCandidate(d);
                // v5.18.5: the tick only has the fixture's 6 running totals; merge them so the full read's other
                // numbers (만든 기회, 패스 성공...) stay until the next full read instead of blinking out.
                if (m.hStats != null) d.hStats = MergeStats(d.hStats, m.hStats);
                if (m.aStats != null) d.aStats = MergeStats(d.aStats, m.aStats);
                TickPlayers(r, d);   // pp-fast-v1
                last.updated = DateTime.UtcNow.ToString("o", CultureInfo.InvariantCulture); last.infm = InFmPushStore.On ? true : null; last.ngWho = InFmPushStore.On ? InFmPushStore.NativeGoalFresh() : null; last.goalOff = InFmPushStore.On ? InFmPushStore.GoalOffFresh() : null;
                return serialize(DisplayResult(last));
            }
            catch (Exception) { return null; }
        }
    }
}
