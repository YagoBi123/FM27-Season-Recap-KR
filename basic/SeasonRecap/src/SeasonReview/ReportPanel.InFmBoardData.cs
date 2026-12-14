using System;
using System.Buffers.Binary;
using System.Globalization;
using System.IO;
using Il2CppInterop.Runtime.InteropTypes.Arrays;
using UnityEngine;

namespace SeasonReview
{
    internal sealed class InFmBoardCtx
    {
        public string Kind, Tag, Pill;
        public string[] Info = Array.Empty<string>();
        public Color OurColor, OurKit, OppColor, OppKit;
        public Texture2D UserBg;
        public int Version;
    }

    internal sealed partial class ReportPanel
    {
        private readonly InFmBoardCtx _boardData = new();
        private readonly string[][] _boardLines = { Array.Empty<string>(), new string[1], new string[2], new string[3] };
        private DateTime _boardNext;
        private string _boardDay, _boardHome, _boardAway, _boardFjKey, _boardAggKey, _boardBgKind;
        private bool _boardMineHome, _boardListedRival, _boardLogged, _boardAvailable, _boardHadInputs;
        private SeasonData _boardSeason;
        private string _boardComp, _boardStage;
        private MatchResult _boardFixture;
        private int _boardWins, _boardDraws, _boardLosses;
        private BoardInputs _boardInputs;
        private int _goalScore = -1, _goalIncCount = -1, _seasonGoal;
        private string _seasonScorer, _incidentScorer;

        private readonly record struct BoardInputs(string Kind, string Stage, string PeriodTag, int Added, int Position, int Change,
            string Scorer, int Goals, bool Transfer, int H, int A, int Outcome, int PenMinutes, int W, int D, int L,
            Color Our, Color OurKit, Color Opp, Color OppKit);
        private static readonly string[] ContNames = { "UEFA", "Champions League", "챔피언스 리그", "챔피언스리그", "Europa League", "유로파", "Conference League", "컨퍼런스 리그", "Libertadores", "리베르타도레스", "Sudamericana", "AFC Champions", "CONCACAF", "CAF Champions" };
        private static readonly string[] PoNames = { "play-off", "play off", "playoff", "플레이오프" };
        private static readonly string[] ExtraNames = { "extratime", "extra time", "extra-time", "연장" };
        private static readonly string[] PenNames = { "penaltyshoot", "penalty shoot", "penalties", "shootout", "shoot-out", "승부차기" };
        private static bool BoardHas(string s, string part) => s?.IndexOf(part, StringComparison.OrdinalIgnoreCase) >= 0;
        private static bool BoardAny(string s, string[] words) { foreach (var w in words) if (BoardHas(s, w)) return true; return false; }

        internal bool TryGetBoardCtx(out InFmBoardCtx ctx)
        {
            ctx = _boardData;
            var now = DateTime.UtcNow;
            if (now < _boardNext) return _boardAvailable;
            _boardNext = now.AddMilliseconds(500);
            var m = LiveMatch.MatchNow;
            if (m == null) { _boardAvailable = false; return false; }
            _boardAvailable = true;
            bool fixtureChanged = _boardDay != m.date || _boardHome != m.home || _boardAway != m.away || _boardMineHome != m.mineHome;
            var sd = LiveHub.LastSeasonData;
            string ours = m.mineHome ? m.home : m.away, opp = m.mineHome ? m.away : m.home;
            if (!SameBarText(sd?.Club, ours)) sd = null;
            bool sourceChanged = fixtureChanged || !ReferenceEquals(_boardSeason, sd) || _boardComp != m.comp || _boardStage != m.stage;
            if (fixtureChanged) {
                _boardDay = m.date; _boardHome = m.home; _boardAway = m.away; _boardMineHome = m.mineHome;
                _boardFjKey = m.date + "|" + m.home + "|" + m.away;
                _boardAggKey = m.home + "|" + m.away + "|" + m.date;
                _boardLogged = false; _boardRivalFileRead = false; _boardFileRival = false;
            }
            if (sourceChanged) {
                _goalScore = _goalIncCount = -1; _boardSeason = sd; _boardComp = m.comp; _boardStage = m.stage;
                ReadBoardSeason(sd, m, opp);
            }
            string stage = string.IsNullOrWhiteSpace(m.stage) ? _boardFixture?.Stage : m.stage;
            string kind = BoardKind(m, stage, _boardListedRival, _boardFixture, sd?.Division ?? LiveMatch.BoardDivision, out string reason);
            if (!_boardLogged && (!string.IsNullOrWhiteSpace(m.comp) || _boardFixture != null)) {
                _boardLogged = true; Plugin.L.LogInfo("[board] kind " + kind + " (" + reason + ")");
            }
            bool changedBg = _boardBgKind != kind;
            if (changedBg) {
                var old = ctx.UserBg;
                ctx.UserBg = ReadBoardBackground(kind); _boardBgKind = kind;
                if (old != null) UnityEngine.Object.Destroy(old);
            }
            var facts = BoardFacts(m, kind, stage, sd, now);
            if (!_boardHadInputs || changedBg || !_boardInputs.Equals(facts)) {
                _boardInputs = facts; _boardHadInputs = true;
                UpdateBoardText(ctx, facts, changedBg);
            }
            return true;
        }

        private bool _boardRivalFileRead, _boardFileRival;
        private void ReadBoardSeason(SeasonData sd, LiveMatch.Detail m, string opp)
        {
            _boardFixture = null; _boardWins = _boardDraws = _boardLosses = 0;
            bool hasRivals = sd != null && (sd.RivalsFierce.Count != 0 || sd.RivalsOther.Count != 0);
            _boardListedRival = false;
            if (hasRivals) {
                foreach (string name in sd.RivalsFierce) if (SameBarText(name, opp)) _boardListedRival = true;
                foreach (string name in sd.RivalsOther) if (SameBarText(name, opp)) _boardListedRival = true;
            } else {
                if (!_boardRivalFileRead) {
                    _boardRivalFileRead = true;
                    try {
                        string path = Path.Combine(BepInEx.Paths.ConfigPath, "yagobi-derby.txt");
                        if (File.Exists(path)) foreach (var name in File.ReadLines(path))
                            if (SameBarText(name, opp)) { _boardFileRival = true; break; }
                    } catch (IOException) { } catch (UnauthorizedAccessException) { }
                }
                _boardListedRival = _boardFileRival;
            }
            if (sd == null || !DateTime.TryParse(m.date, CultureInfo.InvariantCulture, DateTimeStyles.None, out var day)) return;
            bool SameFixture(MatchResult f) => f?.Date?.Date == day.Date && f.Home == m.mineHome && SameBarText(f.Opponent, opp) &&
                (string.IsNullOrEmpty(m.comp) || SameBarText(f.Competition, m.comp));
            foreach (var f in sd.Upcoming) if (SameFixture(f)) { _boardFixture = f; break; }
            foreach (var f in sd.Matches) {
                if (SameFixture(f)) _boardFixture ??= f;
                if (f == null || f.Friendly || f.Date == null || f.Date.Value.Date >= day.Date || !SameBarText(f.Opponent, opp)) continue;
                if (f.Outcome == 'W') _boardWins++; else if (f.Outcome == 'D') _boardDraws++; else _boardLosses++;
            }
        }

        private static string BoardKind(LiveMatch.Detail m, string stage, bool derby, MatchResult fixture, string division, out string reason)
        {
            string comp = m.comp ?? fixture?.Competition, type = m.CompetitionType;
            bool continental = BoardHas(type, "continent") || BoardHas(type, "대륙") || BoardAny(comp, ContNames);
            if (m.IsPlayOff || fixture?.PlayOff == true || BoardAny(type, PoNames) || (!continental && (BoardAny(stage, PoNames) || BoardAny(comp, PoNames)))) {
                reason = "IsPlayOffs / play-off"; return "po";
            }
            if (derby) { reason = "rival list"; return "derby"; }
            if (continental) { reason = "continental competition type/name"; return "cont"; }
            if (fixture?.League == true || SameBarText(comp, division) || BoardHas(type, "league") || BoardHas(type, "리그")) {
                reason = "fixture league / division"; return "league";
            }
            if (fixture != null || !string.IsNullOrWhiteSpace(comp) || BoardHas(type, "cup")) {
                reason = "non-league fixture"; return "cup";
            }
            reason = "no competition yet"; return "league";
        }

        private static int BoardAdded(string time, string added)
        {
            int plus = time?.IndexOf('+') ?? -1;
            ReadOnlySpan<char> s = plus >= 0 ? time.AsSpan(plus + 1).Trim() : added.AsSpan().Trim();
            if (s.Length > 0 && s[0] == '+') s = s.Slice(1);
            int i = 0;
            while (i < s.Length && s[i] >= '0' && s[i] <= '9') i++;
            if (i == 0 || !int.TryParse(s.Slice(0, i), out int n) || n <= 0 || n > 60) return 0;
            return i == s.Length || s[i] == '\'' || s[i] == '′' || s[i] == '분' || plus >= 0 && s[i] == ':' ? n : 0;
        }

        private BoardInputs BoardFacts(LiveMatch.Detail m, string kind, string stage, SeasonData sd, DateTime now)
        {
            string clock = LiveMatch.BoardClock(m.time, now, false);
            bool pens = BoardAny(m.period, PenNames), extra = BoardAny(m.period, ExtraNames);
            string phase = pens ? "승부차기" : extra ? "연장" : null;
            int added = pens ? 0 : BoardAdded(clock, m.Added);
            int hs = Whole(m.hs), awayScore = Whole(m.@as), ah = -1, aa = -1;
            bool hidden = _ifDelay > 0 && (_igSpoilH != hs || _igSpoilA != awayScore);
            bool second = m.SecondLeg || _boardFixture?.SecondLeg == true || BoardHas(stage, "2차전") || BoardHas(stage, "2nd leg") || BoardHas(stage, "second leg");
            if (second && !hidden) {
                if (m.AggHome >= 0 && m.AggAway >= 0 && m.AggHome >= hs && m.AggAway >= awayScore) { ah = m.AggHome.Value; aa = m.AggAway.Value; }
                if (ah < 0 && sd != null && hs >= 0 && awayScore >= 0) {
                    EnsureBarFirstLeg(_boardAggKey, m);
                    if (_sbHasAgg && _sbAggMatchKey == _boardAggKey) { ah = _sbAggBaseH + hs; aa = _sbAggBaseA + awayScore; }
                }
            }
            int pos = 0, opening = 0;
            string who = null; int goals = 0;
            if (kind == "league" && !hidden) {
                LiveMatch.BoardLeaguePlace(out pos, out opening);
                int ourScore = m.mineHome ? hs : awayScore;
                var ourInc = m.mineHome ? m.hInc : m.aInc;
                if (_goalScore != ourScore || _goalIncCount != (ourInc?.Count ?? 0)) {
                    _goalScore = ourScore; _goalIncCount = ourInc?.Count ?? 0;
                    _seasonGoal = 0; _seasonScorer = _incidentScorer = null;
                    var goal = ourScore > 0 ? LiveMatch.LastGoalNow(m.mineHome) : null;
                    if (goal.HasValue && !goal.Value.OwnGoal && goal.Value.Count == ourScore) {
                        _incidentScorer = goal.Value.Scorer;
                        if (sd != null) foreach (var player in sd.Players) {
                            if (!SameBarText(player.Name, goal.Value.Scorer)) continue;
                            int today = LiveMatch.GoalsInMatchBy(m.mineHome, player.Name);
                            int total = player.Goals + today;
                            if (today > 0 && (total == 1 || total % 5 == 0)) { _seasonGoal = total; _seasonScorer = player.Name; }
                            break;
                        }
                    }
                }
                goals = _seasonGoal; who = _seasonScorer;
                var fj = InFmFjStore.LatestFor(_boardFjKey);
                if (fj?.Sea?.G is int g && g > 0 && (g == 1 || g % 5 == 0) && ourScore > 0 &&
                    (ourInc == null || ourInc.Count == 0 || SameBarText(_incidentScorer, fj.Who))) { who = fj.Who; goals = g; }
            }
            int seconds = LiveMatch.ClockSeconds(clock);
            int ours = m.mineHome ? hs : awayScore, theirs = m.mineHome ? awayScore : hs;
            if (second) { ours = m.mineHome ? ah : aa; theirs = m.mineHome ? aa : ah; }
            int remain = kind == "cup" && extra && !pens && !hidden && ours >= 0 && ours == theirs && seconds >= 90 * 60 && seconds < 120 * 60
                ? (120 * 60 - seconds + 59) / 60 : -1;
            bool promotion = BoardHas(stage, "promotion") || BoardHas(stage, "승격") || BoardHas(m.comp, "promotion") || BoardHas(m.comp, "승격");
            int outcome = !hidden && !pens && ours >= 0 && theirs >= 0 && (second || BoardFinal(stage)) ? Math.Sign(ours - theirs) : 0;
            var look = ResolveBarSkinLook(ActiveBarSkin);
            var ourCol = BoardColor(m.mineHome ? m.HomePrimary : m.AwayPrimary, look.ResolveClubEdge(TryGetOurClubColor()));
            var oppCol = BoardColor(m.mineHome ? m.AwayPrimary : m.HomePrimary, look.OpponentEdge);
            var ourKit = BoardColor(m.mineHome ? m.HomeKit : m.AwayKit, BoardColor(m.mineHome ? m.HomeSecondary : m.AwaySecondary, ourCol));
            var oppKit = BoardColor(m.mineHome ? m.AwayKit : m.HomeKit, BoardColor(m.mineHome ? m.AwaySecondary : m.HomeSecondary, oppCol));
            return new BoardInputs(kind, stage, phase, added, pos, opening > 0 && pos > 0 ? opening - pos : 0,
                who, goals, promotion, ah, aa, outcome, remain, _boardWins, _boardDraws, _boardLosses, ourCol, ourKit, oppCol, oppKit);
        }

        private static Color BoardColor(string raw, Color fallback)
        {
            if (string.IsNullOrWhiteSpace(raw)) return fallback;
            var s = raw.AsSpan().Trim();
            if (s.StartsWith("#")) s = s.Slice(1);
            if (s.Length == 8) s = s.Slice(0, 6); // RRGGBBAA
            if (s.Length == 6 && uint.TryParse(s, NumberStyles.HexNumber, CultureInfo.InvariantCulture, out uint rgb))
                return new Color(((rgb >> 16) & 255) / 255f, ((rgb >> 8) & 255) / 255f, (rgb & 255) / 255f, 1);
            if (!s.StartsWith("RGBA(", StringComparison.OrdinalIgnoreCase) || s[s.Length - 1] != ')') return fallback;
            s = s.Slice(5, s.Length - 6);
            Span<float> channels = stackalloc float[3];
            for (int i = 0; i < 3; i++) {
                int end = s.IndexOf(',');
                if (end < 0 || !float.TryParse(s.Slice(0, end), NumberStyles.Float, CultureInfo.InvariantCulture, out float value) ||
                    !float.IsFinite(value) || value < 0f || value > 1f) return fallback;
                channels[i] = value; s = s.Slice(end + 1);
            }
            return new Color(channels[0], channels[1], channels[2], 1);
        }

        private static bool BoardSemi(string s) => BoardHas(s, "준결승") || BoardHas(s, "semi") || BoardHas(s, "4강");
        private static bool BoardFinal(string s) => !BoardSemi(s) && !BoardHas(s, "quarter") && !BoardHas(s, "16강") &&
            !BoardHas(s, "8강") && (BoardHas(s, "결승") || SameBarText(s, "final") || BoardHas(s, " final"));
        private static string AdvanceLine(string stage)
        {
            if (BoardHas(stage, "64강") || BoardHas(stage, "round of 64")) return "이기면 32강";
            if (BoardHas(stage, "32강") || BoardHas(stage, "round of 32")) return "이기면 16강";
            if (BoardHas(stage, "16강") || BoardHas(stage, "round of 16")) return "이기면 8강";
            if (BoardHas(stage, "8강") || BoardHas(stage, "quarter")) return "이기면 준결승";
            return BoardSemi(stage) ? "이기면 결승" : null;
        }

        private void UpdateBoardText(InFmBoardCtx ctx, BoardInputs f, bool bgChanged)
        {
            string tag = f.Kind switch { "derby" => "더비", "cont" => "★ 대륙", "po" => BoardSemi(f.Stage) ? "PO 준결승" : BoardFinal(f.Stage) ? "PO 결승" : "PO",
                "cup" => string.IsNullOrWhiteSpace(f.Stage) ? "컵" : "컵 · " + f.Stage, _ => "리그" };
            string pill = f.Added > 0 ? "+" + f.Added : f.PeriodTag;
            string a = null, b = null, c = null; int count = 0;
            void Add(string line) { if (string.IsNullOrWhiteSpace(line)) return; if (count == 0) a = line; else if (count == 1) b = line; else if (count == 2) c = line; if (count < 3) count++; }
            if (f.Kind == "league") {
                if (f.Position > 0) Add("이대로 끝나면 " + f.Position + "위" + (f.Change > 0 ? " ▲" + f.Change : f.Change < 0 ? " ▼" + -f.Change : ""));
                if (f.Goals > 0) Add(f.Scorer + " 시즌 " + f.Goals + "호");
                Add(f.Stage);
            } else if (f.Kind == "derby") {
                if (f.W + f.D + f.L > 0) Add("이번 시즌 맞대결 " + f.W + "승 " + f.D + "무 " + f.L + "패");
                Add(f.Stage);
            } else if (f.Kind == "cup") {
                Add(AdvanceLine(f.Stage));
                if (f.PenMinutes >= 0) Add("동점 유지 시 승부차기까지 " + f.PenMinutes + "분");
                Add(f.Stage);
            } else {
                if (f.H >= 0 && f.A >= 0) Add("합산 " + f.H + "–" + f.A);
                if (f.Outcome != 0) Add(f.Outcome < 0 ? "이대로면 탈락" : f.Kind == "po" && f.Transfer && BoardFinal(f.Stage) ? "이대로면 승격" : BoardFinal(f.Stage) ? "이대로면 우승" : "이대로면 진출");
                Add(f.Stage);
            }
            bool changed = bgChanged || ctx.Kind != f.Kind || ctx.Tag != tag || ctx.Pill != pill || ctx.OurColor != f.Our || ctx.OurKit != f.OurKit ||
                ctx.OppColor != f.Opp || ctx.OppKit != f.OppKit || ctx.Info.Length != count ||
                (count > 0 && ctx.Info[0] != a) || (count > 1 && ctx.Info[1] != b) || (count > 2 && ctx.Info[2] != c);
            if (!changed) return;
            ctx.Kind = f.Kind; ctx.Tag = tag; ctx.Pill = pill; ctx.OurColor = f.Our; ctx.OurKit = f.OurKit; ctx.OppColor = f.Opp; ctx.OppKit = f.OppKit;
            ctx.Info = _boardLines[count]; if (count > 0) ctx.Info[0] = a; if (count > 1) ctx.Info[1] = b; if (count > 2) ctx.Info[2] = c;
            ctx.Version++;
        }

        private static string BoardKoreanName(string kind) => kind switch { "league" => "리그", "cup" => "컵", "cont" => "대륙", "po" => "플레이오프", _ => "더비" };
        private static Texture2D ReadBoardBackground(string kind)
        {
            Texture2D result = null;
            try {
                string dir = Path.Combine(BepInEx.Paths.ConfigPath, "yagobi-boards");
                string path = Path.Combine(dir, kind + ".png");
                if (!File.Exists(path)) path = Path.Combine(dir, BoardKoreanName(kind) + ".png");
                if (!File.Exists(path)) return null;
                using var stream = File.OpenRead(path);
                Span<byte> head = stackalloc byte[24];
                int read = 0;
                while (read < head.Length) { int n = stream.Read(head.Slice(read)); if (n == 0) break; read += n; }
                if (read != 24 || !ValidBoardPng(head)) throw new InvalidDataException("PNG header/dimensions (maximum 1024×128)");
                var load = Type.GetType("UnityEngine.ImageConversion, UnityEngine.ImageConversionModule")?.GetMethod("LoadImage",
                    new[] { typeof(Texture2D), typeof(Il2CppStructArray<byte>), typeof(bool) });
                if (load == null) throw new NotSupportedException("ImageConversion.LoadImage");
                stream.Position = 0;
                using var buffer = new MemoryStream(); stream.CopyTo(buffer);
                result = new Texture2D(2, 2);
                if (load.Invoke(null, new object[] { result, Il2CppBytes(buffer.ToArray()), true }) is true) return result;
                throw new InvalidDataException("PNG decode");
            }
            catch (Exception ex) {
                if (result != null) UnityEngine.Object.Destroy(result);
                Plugin.L.LogWarning("[board] ignored " + kind + ".png (" + ex.GetBaseException().Message + ")");
                return null;
            }
        }

        internal static bool ValidBoardPng(ReadOnlySpan<byte> h) =>
            h.Length >= 24 && BinaryPrimitives.ReadUInt64BigEndian(h) == 0x89504e470d0a1a0aUL &&
            BinaryPrimitives.ReadUInt32BigEndian(h.Slice(8)) == 13 && BinaryPrimitives.ReadUInt32BigEndian(h.Slice(12)) == 0x49484452 &&
            BinaryPrimitives.ReadUInt32BigEndian(h.Slice(16)) is > 0 and <= 1024 && BinaryPrimitives.ReadUInt32BigEndian(h.Slice(20)) is > 0 and <= 128;
    }
}
