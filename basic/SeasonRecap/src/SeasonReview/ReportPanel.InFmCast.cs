using System;
using System.Collections.Generic;
using System.Globalization;
using System.Threading.Tasks;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // laliga-cast-v1 (jacob 12-26 "여섯 가지 다", "일곱 가지", "우선 다 만들어보고 별로면 그것만빼고"): broadcast graphics over the match. The scenes are drawn
    // in SeasonReview.Core/CastScenes; this decides when one is on and puts it on the screen.
    // One lead at a time (jacob "위에 정보창이랑 겹치는건없는건가", "서로의 시너지가나게"): a goal, a win or a dressing-room picture of ours goes first, then the
    // graphic of the moment; the 정보판 rests for the big ones (CastRests). View only. All switched off = one comparison a frame.
    internal sealed partial class ReportPanel
    {
        private const float CastWide = 1456f, CastHigh = 818f, CastOrder = 2.3f;
        private const double CastTacticGap = 45;   // seconds between two of the tactical cards
        private const double CastGap = 70;   // seconds between two of the small ones on the grass

        private sealed class CastView
        {
            internal GameObject Host; internal PanelSettings Own;
            internal VisualElement Root, Canvas, PictureLayer, WordLayer;
            internal Il2CppSystem.Action<MeshGenerationContext> Draw;
            internal readonly List<VisualElement> Boxes = new(); internal readonly List<Texture2D> Shown = new();
            internal readonly List<Label> Labels = new(); internal readonly List<CastInk.Word> Written = new();
            internal int PicturesUp, WordsUp; internal float U = 1f, K; internal bool Failed, Raised;
        }

        // The pitch as the scenes ask for it, in units of CastInk.
        private sealed class CastEye : ICastEye
        {
            internal CastFeed Feed; internal bool Live = true;   // Live: the camera shows the play the places are of (not a replay)
            internal bool Ground;   // Ground: what is drawn are places of the pitch, which stay where they are in a replay as well
            public bool Ready => Ground ? Feed.Laid : Live && Feed.Ready;
            public bool Spot(double x, double y, double high, out float sx, out float sy) { bool ok = Feed.Spot(x, y, high, out var at); sx = at.x; sy = at.y; return ok; }
            public bool Man(int side, int no, out double x, out double y) { x = y = 0; return Live && Feed.Now(side, no, out x, out y); }
            public void Crowd(List<(double X, double Y)> into) { if (Live && Feed.Ring.Back(0) is { } l) for (int i = 0; i < l.Men; i++) into.Add((l.X[i], l.Y[i])); }
        }

        private readonly CastFeed _castFeed = new();
        private readonly CastMath.ShotChance _castChance = new();
        private readonly CastInk _castInk = new();
        private readonly CastEye _castEye = new();
        private CastView _castView;
        private CastScene _cast;   // one at a time
        private CastTone _castTone;
        private readonly Dictionary<string, Texture2D> _castPictures = new();
        private readonly List<Texture2D> _castOwned = new();
        private Task<List<(string Key, ArtworkPixels Pixels)>> _castDecode;
        private CastStore.Show _castDecoding, _castShow;   // _castShow: what the lead was made of
        private CastStore.Show _castDuelFaceOf; private long _castDuelFaceNext; private bool _castDuelFaceTold;
        private string _castSet, _castMatch;
        private HashSet<string> _castPick = new();   // switched on by the user
        private readonly HashSet<string> _castOn = new();   // of these, what may still come now (cast-amount-v1); what is only counted along goes by _castPick
        private string _castCaps, _castLess; private int _castTrimmed = -1;
        private bool _castAny, _castGrassOn, _castBroken, _castStill, _castXiDone, _castFlipShown, _castGoalHid, _castScorerHid;
        private DateTime _castGrassSince, _castGrassAt, _castNextSet, _castNextLook, _castAt, _castGrassFree, _castNextPath, _castGoalGone;
        private int _castDirs, _castRings, _castTags, _castErrors, _castLogs;
        private readonly HashSet<string> _castSaid = new();
        private long _castTicks; private int _castFrames;
        private Func<int, int?> _castLane;
        private LiveMatch.Detail _castDetail;
        // the goal that is told now
        private long _castGoalKey = -1; private int _castGoalKick, _castGoalSum; private bool _castGoalOurs, _castFilmDone, _castPathDone;
        private CastFilm _castFilm; private CastGoal _castPath;
        // cast-tactic-v1: what has changed in the two teams, told at the next fitting moment
        private readonly CastPlay.ShapeWatch _castTheirShape = new(), _castOurShape = new(); private readonly CastPlay.AfterWatch _castAfterWatch = new(); private readonly FlowBook _castFlow = new();
        private CastTurn _castTurn; private CastAfter _castAfter; private TacticTimeline.Change[] _castChanges;
        private int _castTurnBy, _castAfterBy, _castTurns, _castAfters; private bool _castTacOpen; private DateTime _castNextShape, _castTacticFree, _castQuiet; private int _castPaintFaults;

        /// <summary>How likely the shot of our n-th goal was; null = not known, or the long GOAL is switched off.</summary>
        private double? CastChance(int goal) => _castAny && _castPick.Contains("long") ? _castChance.Of(goal) : null;

        /// <summary>The 정보판 makes room: for a big graphic always, for the table or the flow graph only while it shows the same.</summary>
        private bool CastRests()
        {
            if (_cast == null) return false;
            string rests = _cast.Rests;
            if (rests.Length == 0) return false;
            return rests == "all" || _boardIndex >= 0 && _boardIndex < _boardCount && _boardCards?[_boardIndex]?.Kind == rests;
        }

        private void TickInFmCast()
        {
            var now = DateTime.UtcNow;
            if (now >= _castNextSet) { _castNextSet = now.AddSeconds(1); ReadCastSet(); TrimCastOn(); ReadCastPlaces(); if (_castAny && CastStore.Ratings is { } sent && sent != _castNames) { _castNames = sent; foreach (var name in sent.Keys) if (HasLatinExtra(name)) { LearnLatin(); break; } } }
            if (!_castAny || _castBroken) { if (_cast != null || _castView != null) HideInFmCast("off"); return; }
            if (now < _castQuiet) return;
            var m = LiveMatch.MatchNow;
            if (m == null) { if (_castMatch != null) LeaveCastMatch(); return; }
            try
            {
                string key = m.date + "|" + m.home + "|" + m.away;
                if (key != _castMatch) { LeaveCastMatch(); _castMatch = key; CastStore.Keep(key); }
                _castDetail = m; _castEye.Feed = _castFeed;
                long ms = Environment.TickCount64; bool chat = BallTalk.Wanted(ms);   // ball-chat-v1: the fan chat follows the ball
                if (_castGrassOn || chat) _castFeed.Tick(now, m, _castLane ??= CastLaneOf);
                bool look = now >= _castNextLook;
                if (look)
                {
                    _castNextLook = now.AddMilliseconds(250);
                    if (_castPick.Contains("long") || _castPick.Contains("hard")) FeedCastChance(m);
                    if (_castPick.Contains("turn") || _castPick.Contains("after")) NoteCastTactics(now, m);
                }
                NoteCastGoal(now, m);
                if (look && CastStore.TakeLost() is { } lost && _castWhys++ < 30) Plugin.L.LogInfo("[cast] " + lost);
                if (look && _castGrassOn) NoteCastPlay(now, m);
                if (look && _castDuelTold == 0) NoteCastDuel(m);
                if (look) { if (CastOnGrass(m)) _castGrassAt = now; else _castGrassSince = now; }
                if (StepCastSample(now)) return;
                // They kick off, or FM's page of the break comes up under a card of the match: it goes out softly.
                bool gone = _cast is CastDuel ? !CastBefore(m) : _cast is not (null or CastRace or CastBoard or { Break: true }) && (CastOver(m) || IsHalfTimePeriod(m.period) || IsFullTimePeriod(m.period));
                if (gone && _castAt > now.AddSeconds(CastScene.Leave - _cast.Length)) _castAt = now.AddSeconds(CastScene.Leave - _cast.Length);
                bool away = IsInFmMomentShowing || _open || _pkVisible || BarUp || R3KickHold() && _cast is not (CastXi or CastDuel);
                if (_cast != null && (away || IsInFmGoalShowing && _cast is not (CastBoard or CastLead { WithGoal: true }) || !IsInFmGoalShowing && _cast is CastBoard or CastLead { WithGoal: true })) CutCast(now);
                if (_cast is { Follows: true } && !CastOnGrass(m) && (LiveHub.Grass == 0 || (now - _castGrassAt).TotalSeconds > 1)) DropCast();   // these lie on the pitch; a card stays its full time, and the film picture knows itself when to go (FilmStay) (jacob 12-26 "뜨려하다 안뜨는경우들이많네")
                if (look && chat) { if (CastOver(m) || GoalReplay || PkUp || IsInFmGoalShowing || !CastOnGrass(m)) BallTalk.Clear(); else BallTalk.Feed(_castFeed.Ring, _castFeed.Attack, ms); }
                if (look) { NoteMomentSpot(now); NoteCastPenalty(now, m, away); }
                if (look) ReadCastGrass(now); MindSlow();
                if (_cast == null && look && !away && !TryCastGrass(now, m)) PickCast(now, m);
                if (look) SeatCastPath();
                if (_cast != null) StepCast(now);
            }
            catch (Exception e)
            {
                // One fault does not cost the user all graphics for the evening: a pause that gets longer (15 s, 30 s … 8 min), then on again.
                string what = _cast?.Kind ?? "none"; bool sample = _castSample; if (sample) _castSampleOff = true;
                try { DropCast(); } catch (Exception) { _cast = null; }
                int turn = _castErrors++; double pause = sample ? 0 : 15 * Math.Pow(2, Math.Min(turn, 5)); _castQuiet = now.AddSeconds(pause);
                if (turn < 8) { var from = e.GetBaseException(); Plugin.L.LogWarning(FormattableString.Invariant($"[cast] {from.GetType().Name} in {(sample ? "the sample" : what)}, again in {pause:0} s: {from.Message}\n{from.StackTrace}")); }
            }
        }

        // Why the match began without today's duel, once a match in the log (PC 12-26: it stayed away and nothing said why).
        private DateTime _castChain;   // when the last graphic that belongs to a goal began
        private int _castDuelTold; private double _castReady; private bool _castKept;
        private void NoteCastDuel(LiveMatch.Detail m)
        {
            if (_cast is CastDuel || !_castPick.Contains("duel")) { _castDuelTold = 1; return; }
            if (CastBefore(m)) { if (_castFeed.Stadium) _castReady += .25; _castKept |= CastStore.Has("duel"); return; }
            _castDuelTold = 1;
            Plugin.L.LogInfo(FormattableString.Invariant($"[cast] no duel before the kick-off: {(_castKept ? "it waited" : "the page sent none")}, the stadium was up {_castReady:0.0} s"));
        }

        /// <summary>The teams stand ready and nobody has kicked off yet.</summary>
        // penalty-card-v1. How long the card stands before the kick could not be seen here: it is written to the log, and when it was under two and a half seconds twice
        // it stays away until FM is started again, because nobody can read it then.
        private CastPlay.Penalty _castPen; private int _castPenMinute = -9, _castPenShort; private DateTime _castPenShown;
        private void NoteCastPenalty(DateTime now, LiveMatch.Detail m, bool away)
        {
            if (_cast is CastPen up && !_castSample && !_castLeaving && CastPlay.Kicked(_castFeed.Ring))
            {
                double stood = (now - _castPenShown).TotalSeconds; if (stood < 2.5) _castPenShort++;
                Plugin.L.LogInfo(FormattableString.Invariant($"[cast] penalty card stood {stood:0.0} s before the kick{(_castPenShort >= 2 ? "; too short, off until FM starts again" : "")}"));
                CutCast(now);
            }
            if (!_castOn.Contains("pen") || _castPenShort >= 2 || _cast is CastPen || away || IsInFmGoalShowing || GoalReplay || CastOver(m) || !CastOnGrass(m)) { _castPen = null; return; }
            int minute = FirstMinuteNumber(m.time ?? ""); if (minute < 0 || Math.Abs(minute - _castPenMinute) < 3 || (m.period ?? "").IndexOf("enal", StringComparison.Ordinal) >= 0) return;   // the shoot-out has its own board
            if (CastPlay.Spot(_castFeed.Ring) is not { } pen) return;
            _castPenMinute = minute; _castPen = pen;
            if (_cast != null) DropCast();   // one lead at a time, and this one cannot wait
        }

        private CastPen MakeCastPen(LiveMatch.Detail m)
        {
            var p = _castPen; string when = FirstMinuteNumber(m.time ?? "") + "′";
            if (CastMan(p.Ours ? p.Kicker : p.Keeper) is not { } man) return null;
            var card = new CastPen { Ours = p.Ours, Name = CastName(man.name), When = when, Role = p.Ours ? "차는 선수" : "우리 골키퍼" };
            double Of(Dictionary<string, double> all) => all != null && all.TryGetValue(man.name ?? "", out double v) ? v : 0;
            if (p.Ours)
            {
                int scored = (int)Of(CastStore.PenGoals), skill = (int)Math.Round(Of(CastStore.Pens));
                card.Fact = scored > 0 ? "이번 시즌 페널티 " + scored + "골" : man.goals > 0 ? "오늘 " + man.goals + "골" : "";
                if (skill > 0) { card.Value = skill.ToString(CultureInfo.InvariantCulture); card.Unit = "페널티 능력"; }
            }
            else
            {
                card.Fact = man.saves > 0 ? "오늘 선방 " + man.saves + "번" : "";
                foreach (var foe in (m.mineHome ? m.aMen : m.hMen) ?? new List<LiveMatch.Man>()) if (foe?.no == p.Kicker && foe.name is { Length: > 0 }) card.Fact = (card.Fact.Length > 0 ? card.Fact + ", " : "") + "상대 " + CastName(foe.name);
            }
            card.Face = CastFace(man.name);
            return card;
        }

        // done-gate-v2 (PC 12-28): a match read for the first time in the middle (Yagobi changed with FM open, a save opened in a match) can say "done"
        // to its end. While FM names a half that is being played, it is not over: the same rule as the GOAL scene.
        private static bool CastOver(LiveMatch.Detail m) => m.done && !MatchEnd.Running(m.period);
        private static bool CastBefore(LiveMatch.Detail m) => string.Equals(m.period, "KickOff", StringComparison.OrdinalIgnoreCase) && !R3KickHold();
        /// <summary>FM shows the pitch long enough for this graphic (jacob 12-26 "뜨자마자 없어져서"): by the end of its clip, or, when that is not known, whether the pitch has stayed for a while.</summary>
        private bool CastLasts(double seconds, DateTime now, double steady = 1) => _castFeed.ClipLeft() is >= 0 and var left ? left >= seconds : (now - _castGrassSince).TotalSeconds >= steady;

        /// <summary>Something of ours that goes first pushed it out early: unless a goal made it old, it comes once more at the next fitting moment.</summary>
        private void CutCast(DateTime now)
        {
            if (_castLeaving) return;   // it is on its way out already
            bool check = VarOn || _igMode == IgMode.Check;   // ov-order-v1: a check ends none of it
            bool early = (now - _castAt).TotalSeconds < _cast.Length * .6 && (!IsInFmGoalShowing || check);
            if (check && _cast is CastFilm && (now - _castAt).TotalSeconds < 2.5) _castFilmDone = false;
            if (early && _cast is CastXi) _castXiDone = false;
            if (early && _castShow != null) CastStore.Again(_castShow);
            if (_open || _cast.Follows || (now - _castAt).TotalSeconds < .2) { DropCast(); return; }   // hardly there yet: nothing to fade
            _castLeaving = true; _castStill = false;   // soft-v1: out the way it goes at its own end, not within one frame
            var end = now.AddSeconds(CastScene.Leave - _cast.Length); if (_castAt > end) _castAt = end;
        }

        // They start only while the match is on the pitch. The others belong to the breaks.
        private static bool CastNeedsGrass(string kind) => kind is not ("duel" or "race" or "climb" or "board" or "path");   // path: it bears a blink of the flags, see StepCast
        /// <summary>FM shows the pitch, not its board of figures between two clips: the flags read a few times a second, or the last full read when they are old.</summary>
        private static bool CastOnGrass(LiveMatch.Detail m)
        {
            int on = Environment.TickCount64 - System.Threading.Volatile.Read(ref LiveHub.GrassAt) < 3000 ? LiveHub.Grass : -1;
            if (on < 0) on = LiveHub.OnGrass(m.overview, m.highlight);
            return FirstMinuteNumber(m.time ?? "") >= 90 ? on == 1 : on != 0;   // at 90 the result page can be up before the match is told to be over
        }

        private void ReadCastSet()
        {
            string set = CastStore.On();
            if (set == _castSet) return;
            _castSet = set; _castTrimmed = -1; _castPick = new HashSet<string>();
            foreach (string kind in set.Split(',')) if (Array.IndexOf(CastKinds, kind.Trim()) >= 0) _castPick.Add(kind.Trim());
            _castAny = _castPick.Count > 0;
            _castGrassOn = _castPick.Overlaps(CastGrass);
            if (!_castGrassOn) _castFeed.Reset();
            if (_cast != null && !_castPick.Contains(_cast.Kind) && _castOffSaid == null) DropCast();
        }

        // cast-amount-v1: once a second, and right after one was shown
        private void TrimCastOn()
        {
            string caps = InFmCfg.GetStr("ui", "castmax", ""), less = InFmCfg.GetStr("ui", "castless", "");
            if (caps != _castCaps || less != _castLess) { _castCaps = caps; _castLess = less; _castTrimmed = -1; }
            int minute = Math.Max(0, FirstMinuteNumber(_castDetail?.time ?? "")), mark = minute * 1000 + _castShows;
            if (mark == _castTrimmed) return;
            _castTrimmed = mark; CastAmount.Left(_castPick, _castOn, _castTimes, caps, less, minute);
        }
        private static readonly string[] CastKinds = CastStore.Kinds.Split(','), CastGrass = { "dir", "ring", "path", "film", "xi", "tag", "tail", "duel", "over", "more", "count", "free", "wall", "sprint", "again", "combo", "dribble", "hard", "score", "back", "open", "ghost", "chase", "mouth", "siege", "keeper", "one", "offside", "miss", "clutch", "pull", "cross", "pen" };   // duel: only to know when FM leaves the dressing room

        private void LeaveCastMatch()
        {
            HideInFmCast("match over"); SayCastCount();
            SlowPlay.Clock.Reset(); _castMatch = null; _castDetail = null; _castGoalKey = -1; _castFilm = null; _castPath = null; _castLogs = _castWhys = 0;   // each match has its own lines in the log
            _castDirs = _castRings = _castTags = 0; _castXiDone = _castFlipShown = false; _castSaid.Clear(); _castGrassFree = default;
            _castTheirShape.Clear(); _castOurShape.Clear(); _castAfterWatch.Clear(); _castTurn = null; _castAfter = null; _castChanges = null; _castTurns = _castAfters = 0; _castTacOpen = false; _castTacticFree = default;
            _castDuelTold = 0; _castReady = 0; _castKept = false; _castPen = null; _castPenMinute = -9;
            ClearCastPlay();
            _castWaits = 0; if (_castTried == null) _castGrassSet = null;   // a finished test starts again with the next match
            _castFeed.Reset();   // what the page sent stays: the match can be out of sight for a moment on the way to the pitch (CastStore.Keep)
        }

        /// <summary>FM's own screen is in front, or the panel goes: nothing of this stays, and what was on is over.</summary>
        private void HideInFmCast(string why)
        {
            DropCast();
            var v = _castView; _castView = null;
            if (v == null) return;
            _castGrab = null; _castTap = null; DropSheet();
            if (v.Canvas != null) Try(() => v.Canvas.generateVisualContent = null);
            try { if (v.Host != null) UnityEngine.Object.Destroy(v.Host); } catch (Exception) { }
            try { if (v.Own != null) UnityEngine.Object.Destroy(v.Own); } catch (Exception) { }
            Plugin.L.LogInfo("[cast] removed (" + why + ").");
        }

        private void DropCast()
        {
            if (_castGoalHid) { _castGoalHid = false; SetScorerDisplay(_igHolder, true); }
            if (_castScorerHid) { _castScorerHid = false; if (_scorerHolder != null) Try(() => _scorerHolder.style.visibility = Visibility.Visible); }
            if (_cast != null && _castLogs < 60 && _castFrames > 0)
            {
                _castLogs++;
                Plugin.L.LogInfo(FormattableString.Invariant($"[cast] {_cast.Kind} · {(DateTime.UtcNow - _castAt).TotalSeconds:0.0} of {_cast.Length:0.0} s · {_castFrames} frames · {_castTicks * 1000d / System.Diagnostics.Stopwatch.Frequency / _castFrames:0.000} ms each, {_castTicks * 1000d / System.Diagnostics.Stopwatch.Frequency / Math.Max(1, _castUp):0.000} over all {_castUp} · camera {_castEye.Ready == true} · grass {LiveHub.Grass} · clip left {_castFeed.ClipLeft():0.0} s"));
            }
            LetCastGo(); LiftCast();
            _cast = null; _castLeaving = false; _castDecoding = null; _castShow = null; _castTicks = 0; _castFrames = _castUp = 0;
            if (_castView != null) SetScorerDisplay(_castView.Root, false);
            _castPictures.Clear();
            foreach (var one in _castOwned) { var tex = one; DropBandTexture(ref tex); }
            _castOwned.Clear();
        }

        // ---- what the match says ----

        private int? CastLaneOf(int no) => CastMan(no) is { } man ? CastMath.LaneOf(CastPlace(man)) : null;
        private static string CastPlace(LiveMatch.Man man) => man.x != null && man.x.TryGetValue("Position", out double at) && at > 0 && PpMatchPos((int)at) is { } place ? CastMath.PairSide(place, (int)at) : null;
        private List<LiveMatch.Man> CastOurs => _castDetail == null ? null : _castDetail.mineHome ? _castDetail.hMen : _castDetail.aMen;
        private LiveMatch.Man CastMan(int no) { if (CastOurs is { } men) foreach (var man in men) if (man?.no == no) return man; return null; }
        private static bool CastPlays(LiveMatch.Man man) => man?.no is > 0 && man.gone != true && man.off == null && man.red != true;
        private static string CastName(string name) { string last = LastPersonToken(name ?? ""); return last.Length > 1 ? last : name ?? ""; }

        private void FeedCastChance(LiveMatch.Detail m)
        {
            var shots = LiveMatch.ReadStat(m.hStats, m.aStats, "TotalShots", "Shots"); var xg = LiveMatch.ReadStat(m.hStats, m.aStats, "ExpectedGoals", decimals: 2);
            if ((m.mineHome ? shots.HasHome && xg.HasHome : shots.HasAway && xg.HasAway) && Whole(m.mineHome ? m.hs : m.@as) is >= 0 and var goals)
                _castChance.Read(_castMatch, m.mineHome ? shots.Home : shots.Away, m.mineHome ? xg.Home : xg.Away, goals, Environment.TickCount64 / 1000d);
        }

        // Follows our GOAL scene: the way into the net is read while the last seconds are still kept, and told once the scene is over.
        private void NoteCastGoal(DateTime now, LiveMatch.Detail m)
        {
            if (IsInFmGoalShowing && _igMode is IgMode.Band or IgMode.Moment)
            {
                if (_castGoalKey != LabGoalKey)
                {
                    _castGoalKey = LabGoalKey; _castGoalSum = _igHs + _igAs; _castGoalOurs = !_igTheirs; _castGoalKick = KickWatch.Last; _castNextPath = now.AddSeconds(.5);
                    _castFilm = null; _castPath = null; _castPathWay = null; _castGoalScene = null; _castGoalRun = null; _castFilmDone = _castPathDone = _castPathSaid = false; _castPathWhy = "never looked"; _castFilmStay.Start(-1, -1); CastStore.DropGoal(4000);
                    if (_cast is CastLead old) old.WithGoal = false;   // the ranking of the goal before
                }
                _castGoalGone = now;
                if (_castGoalOurs && now >= _castNextPath && _goalPair is { Theirs: false, Scorer.No: > 0 } his && his.Kind != GoalPair.GoalKind.Own) NoteCastGoalShot(his);
                if (_castPathWay == null && !_castPathDone && _castGoalOurs && now >= _castNextPath && _castOn.Contains("path"))
                {
                    _castNextPath = now.AddSeconds(1);
                    var told = _goalPair is { Theirs: false, Scorer.No: > 0 } one && one.Kind != GoalPair.GoalKind.Own ? one : null;
                    if (told != null && !SameScorer(CastMan(told.Scorer.No.Value)?.name, told.Scorer.Name)) _castPathWhy = "the scorer is not one of our men";   // cast-name-v1: an own goal not yet known as one, by a man with the same shirt number
                    else if (told != null)
                    {
                        var path = CastMath.PathOf(_castFeed.Ring); string whyNot = CastMath.WhyNoPath(_castFeed.Ring, path, told.Scorer.No.Value, told.Assist?.No ?? 0);
                        // Told only when it ends with FM's own scorer and, when FM names one, his helper.
                        if (path == null) _castPathWhy = whyNot;
                        else if (!CastMath.EndWith(_castFeed.Ring, path, told.Scorer.No.Value, told.Assist?.No ?? 0)) { _castPathWhy = whyNot; if ((now - _igShownAt).TotalSeconds > 4) _castPathDone = true; }   // no way to show; the others may still come
                        else
                        {
                            var scene = new CastPath { Path = path };
                            foreach (var touch in path.Touches) scene.Names.Add(CastMan(touch.No) is { } man ? CastName(man.name) : touch.No.ToString(CultureInfo.InvariantCulture));   // the pictures: when it comes on, for a card before it drops them
                            if (scene.Names.Exists(string.IsNullOrWhiteSpace)) { _castPathWhy = "a man on the way has no name"; if ((now - _igShownAt).TotalSeconds > 4) _castPathDone = true; }   // cast-name-v1
                            else _castPathWay = scene;
                        }
                    }
                    else _castPathWhy = _goalPair is { Scorer.No: > 0 } ? "an own goal" : "FM's scorer has no number";
                }
                if (_goalPair is { Scorer.Name.Length: > 0 } g && _castGoalOurs && !g.Theirs) _castFilm = MakeCastFilm(g);
            }
            else if (IsInFmGoalShowing && _igMode == IgMode.Check) { if (_castGoalKey == LabGoalKey) _castGoalGone = now; }   // ov-order-v1 (PC 12-28 Fulham 15' and 45'): only being looked at: when the goal stands, the film, the way and the ranking still come
            else if (IsInFmGoalShowing) { _castFilm = null; _castPath = null; _castPathWay = null; _castGoalScene = null; _castGoalRun = null; CastStore.DropGoal(); if (_cast is CastLead old) old.WithGoal = false; }   // taken back
        }

        private CastFilm MakeCastFilm(GoalPair g)
        {
            bool own = g.Kind == GoalPair.GoalKind.Own;
            string min = g.Minute?.Trim().TrimEnd('\'', '′') ?? "", season = own ? SceneWords.OwnGoal(false) : g.Kind == GoalPair.GoalKind.Penalty ? SceneWords.Say("페널티") : SceneWords.Season(true, g.Scorer.SeasonGoals);
            return new CastFilm
            {
                Name = CastName(g.Scorer.Name), OursHome = _castDetail.mineHome,
                Over = min.Length > 0 && season.Length > 0 ? min + "′  " + season : min.Length > 0 ? min + "′" : season,
                Under = !own && g.Assist?.Name is { Length: > 0 } helper ? BarSay("도움 ", "Assist ") + CastName(helper) : "",
                Hs = ScoreText(GoalShownHs), As = ScoreText(GoalShownAs),
            };
        }

        // ---- who is on now ----

        private const double FilmWaits = 5;   // ov-order-v1: after three of our goals on 12-28 the pitch came back 2.5 to 4 s after the GOAL
        private const double FilmWaitsReplay = 11;   // PC 12-28 23:32, a goal that stood after a check: FM was still going to its replay and the pitch came back 6 to 8 s after our plate. Not without a replay: then it is the next moment of the match

        private void PickCast(DateTime now, LiveMatch.Detail m)
        {
            if (IsInFmGoalShowing)
            {
                if (_igMode == IgMode.Band && _castOn.Contains("board") && _igSteps == null && (now - _igShownAt).TotalSeconds is >= 0 and < 1.5) { StartCastBoard(now, m); return; }
                double left = CastStore.Has("lead") ? LeadLeft(now, m) : 0;   // lead-with-goal-v1
                if (left > 0 && _castOn.Contains("lead") && CastStore.Take(s => s.Kind == "lead" && s.Goal && _goalPair is { Scorer.Name.Length: > 0 } his && CastName(s.Title) == CastName(his.Scorer.Name)) is { } lead)
                {
                    StartCastShow(lead, now, m);
                    if (_cast is CastLead up) { up.WithGoal = true; up.Length = (float)Math.Min(up.Length, left); }
                }
                return;
            }
            // ov-order-v1: nothing of the goal while FM still looks at it, also between our plate and the one of the check; and nothing at all when FM's score has gone down again.
            if (_castGoalKey >= 0 && (now - _castGoalGone).TotalSeconds < 12)
            {
                if (VarOn || OffShown) { _castGoalGone = now; return; }
                if (LiveMatch.CardNow is { } score && Whole(score.Hs) is >= 0 and var sh && Whole(score.As) is >= 0 and var sa && sh + sa < _castGoalSum) { _castFilm = null; _castPath = null; _castPathWay = null; _castGoalScene = null; _castGoalRun = null; _castFilmDone = _castPathDone = _castPathSaid = true; }
            }
            bool half = IsHalfTimePeriod(m.period), over = CastOver(m) || IsFullTimePeriod(m.period), play = !half && !over, replay = GoalReplay;
            // The goal goes on: the film picture, then the way it came. Play that starts again ends both.
            if (_castGoalKey >= 0 && (now - _castGoalGone).TotalSeconds < (_castPath != null ? 30 : 12) && KickWatch.Last == _castGoalKick && play)
            {
                // The plate goes just as FM cuts to the replay: the pitch is only back for part of a second then (PC 12-27: Fry, 30'; 0.8 of the 1 s asked for), or the clip of the goal is in its last part of a second and the celebration follows (Millar, 41'). Look again for a moment.
                // Also when the clip has seconds left but FM is between two pictures (PC 12-29: Haaland 1', the pitch away for 0.0 s as a check began): that lost the film at once.
                if (!_castFilmDone && _castFilm != null && _castOn.Contains("film") && !(CastOnGrass(m) && CastLasts(2, now)) && (now - _castGoalGone).TotalSeconds < (replay ? FilmWaitsReplay : FilmWaits)) return;
                if (!_castFilmDone) { _castFilmDone = true; if (_castFilm != null && _castOn.Contains("film") && CastOnGrass(m) && CastLasts(2, now)) { CastCrests(m, out _castFilm.Home, out _castFilm.Away); StartCast(_castFilm, now); return; } CastStayed("film", _castFilm != null, now, m); }
                if (!_castPathSaid && CastOnGrass(m)) { _castPathSaid = _castPathDone = true; bool way = _castPathWay != null; _castPath = MakeCastGoal(m); _castPathBy = now.AddSeconds(4); if (_castPath == null) CastStayed("path", way, now, m); }
                // grass-cast-v1: on the pitch as soon as the camera looks there (the replay, or the way back to the middle); after four seconds as a card.
                // path-grass-v1: over FM's board of figures it hides one of its boxes (PC 12-28): it waits for the pitch, and is dropped with the kick-off.
                if (_castPath != null) { if (!CastOnGrass(m)) return; if (now < _castPathBy && CastLays(_castPath) && !CastFits(_castPath, now, out _)) return; var told = _castPath; _castPath = null; StartCast(told, now); return; }
            }
            if (_castPen != null && play) { if (MakeCastPen(m) is { } pen) { _castPenShown = now; StartCast(pen, now); } _castPen = null; return; }
            bool calm = Calm(now, CalmGap);   // calm-v1
            if (CastStore.Count > 0 && CastStore.Take(s => { string held = CastHeld(s, now, m, half, over); if (held != null) s.Held = held; return held == null; }) is { } show) { StartCastShow(show, now, m); return; }
            if (play && !half && !replay && CastCrossDue(now, m) is { } crosses) { StartCast(crosses, now); return; }
            if (half && MakeCastHalf(now) is { } best) { StartCast(best, now); return; }
            if (!play || replay || !CastOnGrass(m)) return;
            int minute = FirstMinuteNumber(m.time ?? "");
            if (minute >= 1 && Calm(now, CalmShort) && MakeCastLive(now, m, minute) is { } live) { StartCast(live, now); return; }
            // on the pitch it covers nothing, so 25 seconds of calm are enough there; a card waits for the whole minute, as calm-v1 has it
            if ((calm || !_castCards && _castFeed.Laid && Calm(now, CalmShort)) && minute >= 3 && MakeCastTactic(now, m, minute, calm) is { } tactic) { StartCast(tactic, now); _castTacticFree = now.AddSeconds(tactic.Length + (tactic.Turf != null ? CalmShort : CastTacticGap)); return; }
            if (!_castGrassOn) return;
            if (!_castXiDone && _castOn.Contains("xi"))
            {
                uint since = unchecked((uint)(Environment.TickCount - KickWatch.Last));
                // ov-order-v1 (12-28: it came in 3 of 7 matches): FM often shows no clip of five seconds in the first two minutes, so it may still come up to the 12th, then like the other calm ones.
                bool kicked = KickWatch.Last != 0 && since is > 2000 and < 900000 && CastLasts(5, now, 6) && (minute <= 2 || Calm(now, CalmShort));   // never in the few seconds FM gives a kick-off
                if (minute > 12) _castXiDone = true;
                else if (kicked) { _castXiDone = true; if (MakeCastXi() is { } xi) { StartCast(xi, now); return; } }
            }
            if (!calm || minute < 3 || !_castFeed.Moving || InFmStatsHeld || IsInFmScorerShowing || now < _castGrassFree || (now - _castGoalGone).TotalSeconds < 45) return;
            if (_castOn.Contains("dir") && CastLasts(4, now) && CastDirDue(minute) && MakeCastDir(m, minute) is { } dir) { _castFlipShown = false; StartCast(dir, now); return; }
            _castEye.Live = true;
            if (!_castEye.Ready) return;   // the small ones live on the grass only
            if (CastMayCome("tail") && CastLasts(3, now) && MakeCastTail() is { } tail) { StartCast(tail, now); return; }
            var ball = _castFeed.Ring.Back(0);
            if (ball == null) return;
            if (!CastLasts(4.8, now)) return;
            if (_castOn.Contains("ring") && _castRings < 6 && _castRings <= _castTags && MakeCastRing(ball) is { } ring) { _castRings++; StartCast(ring, now); return; }
            if (_castOn.Contains("tag") && _castTags < 5 && minute >= 20 && MakeCastTag(ball) is { } tag) { _castTags++; StartCast(tag, now); }
            else if (_castTags < _castRings && !_castOn.Contains("tag")) _castTags = _castRings;
        }

        // goal-why-v1: after some of our goals neither picture came and the log did not say why (7.3.2, 12-27).
        // lead-with-goal-v1 (jacob 12-28 "이때 왼쪽밑에 동시에 순위변화 나오게할까"): the scorers come up beside our GOAL, and are gone before it, so that the film and the way of the
        // goal have their moment. Seconds left for them; 0 = not now: a goal of theirs, too short, or the scorer card or the plate stands where they go. Then they come after it, as before.
        private double LeadLeft(DateTime now, LiveMatch.Detail m)
        {
            if (!_castGoalOurs || _igMode is not (IgMode.Band or IgMode.Moment) || _igSteps != null || CastOver(m) || IsHalfTimePeriod(m.period) || IsFullTimePeriod(m.period) || _goalPair is not { Theirs: false } g || g.Kind == GoalPair.GoalKind.Own) return 0;
            double age = (now - _igShownAt).TotalSeconds, left = GoalTotalNow() - age - .2;
            if (age < .9 || left < CastLead.Shortest || _igCard == null) return 0;
            float k = PpPanelScale(), u = Mathf.Min(Screen.width / k / CastWide, Screen.height / k / CastHigh);
            var place = _castGrip.Corner(CastList.Wide, CastLead.Tallest); var r = _igCard.worldBound; if (!float.IsFinite(r.x + r.y + r.width + r.height) || r.width < 2f) return 0;
            var plate = new CastGrip.Area { X = r.x / u, Y = r.y / u, W = r.width / u, H = r.height * 1.9f / u };   // with the names under it
            return place.Meets(plate) || place.Meets(CastScorerArea(new CastView { K = k, U = u })) ? 0 : left;
        }

        private int _castWhys; private string _castPathWhy = "";   // path-why-v1: what was missing for the way of the goal (PC 12-27: none after a goal in the 3rd minute)
        private void CastStayed(string kind, bool made, DateTime now, LiveMatch.Detail m)
        {
            if (!_castGoalOurs || _castWhys++ >= 30) return;
            Plugin.L.LogInfo(FormattableString.Invariant($"[cast] no {kind} after our goal: made {made} · on {_castOn.Contains(kind)} · grass {CastOnGrass(m)} for {(now - _castGrassSince).TotalSeconds:0.0} s · clip left {_castFeed.ClipLeft():0.0} · replay {GoalReplay}{(kind == "path" ? $" · why {(made ? "another card was due" : _castPathWhy)} · attack {_castFeed.Attack}" : "")}"));
        }

        /// <summary>What a graphic of the page still waits for; null = its moment is now.</summary>
        private string CastHeld(CastStore.Show s, DateTime now, LiveMatch.Detail m, bool half, bool over)
        {
            if (!_castOn.Contains(s.Kind)) return "switched off, or shown as often as chosen";
            if (s.Kind is not ("duel" or "race") && !Calm(now, !s.Goal ? CalmShort : (now - _castChain).TotalSeconds < 12 ? .3 : 2)) return "another overlay to go";
            if (!CastFits(s, m, half, over)) return half || over ? "the break" : "the scorer card to go";
            return !CastNeedsGrass(s.Kind) ? null : !CastOnGrass(m) ? "FM to show the pitch" : !CastLasts(4, now) ? "a clip with 4 s left" : null;
        }

        private bool CastFits(CastStore.Show s, LiveMatch.Detail m, bool half, bool over) => s.Kind switch
        {
            "duel" => CastBefore(m) && _castFeed.Stadium,   // not in the dressing room, where FM's papers fill the screen
            "climb" => half && !IsInFmScorerShowing,   // rank-line-v1: at half-time only; before the kick-off FM's line-up stands there
            "race" => over && !IsInFmScorerShowing,   // the same corner
            "run" => !half && !over && !IsInFmScorerShowing && FirstMinuteNumber(m.time ?? "") is >= 0 and <= 45,   // cast-run-v1: the first half only
            "tower" or "point" or "lead" => !half && !over && !IsInFmScorerShowing,   // the scorer card stands in the same column
            _ => !half && !over,
        };

        // Three times a match at most, and once more right after the swing of the match was shown.
        private bool CastDirDue(int minute)
        {
            int slot = minute is >= 30 and < 36 ? 1 : minute is >= 58 and < 64 ? 2 : minute is >= 76 and < 82 ? 4 : 0;
            if (_castFlipShown && (_castDirs & 8) == 0) slot = 8;
            if (slot == 0 || (_castDirs & slot) != 0) return false;
            _castDirs |= slot;
            return true;
        }

        // ---- cast-tactic-v1 (jacob 12-26, card "추천 다섯 가지"): what is told is worked out in Core/CastPlay ----

        // Four times a second, from figures that are read anyway; only the change of our own way of playing needs a look at our tactic (LiveMatch.CastChanges).
        private void NoteCastTactics(DateTime now, LiveMatch.Detail m)
        {
            bool open = TacWatch.On || PanelWatch.On, after = _castPick.Contains("after");
            if (_castTacOpen && !open && after) LiveMatch.TimelineSoon();   // the user has just closed the tactics
            _castTacOpen = open;
            int minute = FirstMinuteNumber(m.time ?? "");
            if (open || minute < 0 || CastOver(m) || IsHalfTimePeriod(m.period) || IsFullTimePeriod(m.period)) return;
            if (after)
            {
                var shots = LiveMatch.ReadStat(m.hStats, m.aStats, "TotalShots", "Shots"); var xg = LiveMatch.ReadStat(m.hStats, m.aStats, "ExpectedGoals", decimals: 2);
                if (xg.HasHome && xg.HasAway)
                    _castFlow.Add(_castMatch, minute, m.mineHome ? xg.Home : xg.Away, m.mineHome ? xg.Away : xg.Home, !shots.HasHome || !shots.HasAway ? null : m.mineHome ? shots.Home : shots.Away, !shots.HasHome || !shots.HasAway ? null : m.mineHome ? shots.Away : shots.Home);
                if (LiveMatch.CastChanges is { } changes && !ReferenceEquals(changes, _castChanges))
                {
                    _castChanges = changes; int last = changes.Length > 0 ? changes[^1].min : 0;
                    foreach (var c in changes)
                    {
                        if (c.min != last || c.kind == "opshape" || c.to == null || c.to.StartsWith("공 없을 때", StringComparison.Ordinal)) continue;
                        string mind = c.kind == "men" ? CastPlay.Mind(c.to) : ""; string shape = c.kind == "shape" ? CastPlay.Digits(c.to) : "";
                        _castAfterWatch.Note(minute, mind != "" ? 3 : shape != "" && shape != CastPlay.Digits(c.from) ? 2 : 1, mind != "" ? mind : shape);
                    }
                }
                if (_castAfterWatch.Take(minute, _castFlow) is { } told && _castAfters < 2) { _castAfter = new CastAfter { S = told, When = minute + "′" }; _castAfterBy = minute + 12; }
            }
            if (now < _castNextShape) return;
            _castNextShape = now.AddSeconds(2); long at = Environment.TickCount64;
            if (_castPick.Contains("turn") && _castTheirShape.Take(CastEleven(m.mineHome ? m.aMen : m.hMen), minute, at) && _castTurns < 2)
            {
                _castTurn = new CastTurn { From = _castTheirShape.From, To = _castTheirShape.To, When = _castTheirShape.Minute + "′" }; _castTurn.Seats.AddRange(_castTheirShape.Seats); _castTurnBy = minute + 12;
                Plugin.L.LogInfo("[cast] their shape " + _castTurn.From + " → " + _castTurn.To + " at " + _castTurn.When);
            }
            if (after && LiveMatch.CastChanges == null && _castOurShape.Take(CastEleven(CastOurs), minute, at)) _castAfterWatch.Note(_castOurShape.Minute, 2, _castOurShape.To);   // our tactic cannot be read: at least another formation is seen
        }

        private static List<(int No, string Place)> CastEleven(List<LiveMatch.Man> men)
        {
            if (men == null) return null;
            var all = new List<(int, string)>(11);
            foreach (var man in men) if (CastPlays(man) && CastPlace(man) is { } place) all.Add((man.no.Value, place));
            return all.Count == 11 ? all : null;
        }

        private CastScene MakeCastTactic(DateTime now, LiveMatch.Detail m, int minute, bool calm)
        {
            if (InFmStatsHeld || IsInFmScorerShowing || now < _castTacticFree || (now - _castGoalGone).TotalSeconds < 20) return null;
            string when = minute + "′"; bool lasts = CastLasts(2.5, now);
            if (calm && _castTurn is { } turn && lasts) { _castTurn = null; if (minute <= _castTurnBy && _castOn.Contains("turn")) { _castTurns++; return turn; } }
            if (calm && _castAfter is { } after && lasts) { _castAfter = null; if (minute <= _castAfterBy && _castOn.Contains("after")) { _castAfters++; return after; } }
            if (_castFeed.Attack is var way && way == 0) return null;
            string Name(int no) => CastMan(no) is { } man ? CastName(man.name) : no + "번"; bool Once(string kind) => _castSaid.Add(kind + minute);   // a second look at the same scene tells nothing new
            return MakeCastScene(m, way > 0, lasts, minute, when, Name, Once, scene => calm || CastLays(scene) && CastFits(scene, now, out _));
        }

        private CastDir MakeCastDir(LiveMatch.Detail m, int minute)
        {
            if (CastOurs is not { } men) return null;
            double left = 0, centre = 0, right = 0;
            foreach (var man in men)
                if (man?.x != null && man.x.TryGetValue("OpenPlayFinalThirdPasses", out double n) && n > 0)
                    switch (CastMath.LaneOf(CastPlace(man))) { case -1: left += n; break; case 0: centre += n; break; case 1: right += n; break; }
            return CastMath.Shares(left, centre, right) is { } shares ? new CastDir { Shares = shares, When = minute + "′" } : null;
        }

        private CastXi MakeCastXi()
        {
            var men = CastOurs?.FindAll(man => CastPlays(man) && man.on == null);
            if (men?.Count != 11) return null;
            var places = men.ConvertAll(CastPlace);
            if (places.Exists(string.IsNullOrEmpty)) return null;
            var seats = CastMath.Seats(places); var rate = CastStore.Ratings; var games = CastStore.Games; string none = "";
            var xi = new CastXi { Shape = CastMath.Formation(places) }; CastXi.Man best = null; double top = 0;
            for (int i = 0; i < 11; i++)
            {
                double r = 0; rate?.TryGetValue(men[i].name ?? "", out r);
                var man = new CastXi.Man { Name = CastName(men[i].name), Rate = r > 0 ? r.ToString("0.0", CultureInfo.InvariantCulture) : games != null && games.TryGetValue(men[i].name ?? "", out double n) ? n > 0 ? (int)n + "경기" : "첫 출전" : "", No = men[i].no ?? 0, Face = CastFace(men[i].name), Deep = seats[i].Deep, Side = seats[i].Side };
                if (r > top) { top = r; best = man; }
                if (r <= 0) none += (none == "" ? "" : ", ") + men[i].name + " " + (man.Rate == "" ? "unknown" : man.Rate);
                xi.Men.Add(man);
            }
            if (none != "") Plugin.L.LogInfo("[cast] xi without an average: " + none + " · " + (rate?.Count ?? 0) + " known");
            if (best != null) best.Best = true;
            return xi;
        }

        // The one figure of a man that is worth a ring; each is told once in a match.
        private CastRing MakeCastRing(CastMath.Look ball)
        {
            int at = ball.Nearest(1, ball.BallX, ball.BallY, out double metres);
            if (at < 0 || metres > 3 || CastMan(ball.No[at]) is not { } man || !CastPlays(man) || !CastSeen(ball.X[at], ball.Y[at])) return null;
            double most = 0; foreach (var one in CastOurs) if (one?.km is { } km && km > most) most = km;
            foreach (var (on, label, value) in new[]
            {
                (man.goals >= 2, "오늘 넣은 골", man.goals + "골"),
                (man.rating >= 8, "오늘 평점", (man.rating ?? 0).ToString("0.0", CultureInfo.InvariantCulture)),
                (man.km >= 4 && man.km >= most, "거리 1위", (man.km ?? 0).ToString("0.0", CultureInfo.InvariantCulture) + "km"),
                (man.shots >= 4, "오늘 슈팅", man.shots + "번"),
                (man.keyPasses >= 3, "오늘 키패스", man.keyPasses + "번"),
                (man.tackles >= 4, "오늘 태클", man.tackles + "번"),
                (man.passes >= 40 && man.passesOk >= man.passes * .92, "패스 성공", man.passesOk + "/" + man.passes),
            })
                if (on && _castSaid.Add(man.no + label)) return new CastRing { No = man.no ?? 0, Name = CastName(man.name), Label = label, Value = value, Face = CastFace(man.name) };
            return null;
        }

        private CastTag MakeCastTag(CastMath.Look ball)
        {
            var near = new List<(double Far, LiveMatch.Man Man)>();
            for (int i = 0; i < ball.Men; i++)
            {
                if (ball.Side[i] != 1 || CastMan(ball.No[i]) is not { } man || !CastPlays(man) || !CastSeen(ball.X[i], ball.Y[i])) continue;
                double far = Math.Abs(ball.X[i] - ball.BallX) + Math.Abs(ball.Y[i] - ball.BallY);
                if (far < 34) near.Add((far, man));
            }
            if (near.Count < 2) return null;
            near.Sort((a, b) => a.Far.CompareTo(b.Far));
            var tag = new CastTag(); int hot = -1; double most = 0;
            foreach (var (_, man) in near)
            {
                if (tag.Men.Count == 3) break;
                var (line, worth) = man.goals > 0 ? ("오늘 " + man.goals + "골", 9d) : man.shots >= 3 ? ("슈팅 " + man.shots + "번", man.shots.Value) : man.keyPasses >= 2 ? ("키패스 " + man.keyPasses + "번", man.keyPasses.Value + 1d)
                    : man.tackles >= 3 ? ("태클 " + man.tackles + "번", man.tackles.Value - .5) : man.rating > 0 ? ("평점 " + man.rating.Value.ToString("0.0", CultureInfo.InvariantCulture), man.rating.Value - 6d) : (null, 0d);
                if (line == null) continue;
                if (worth > most) { most = worth; hot = tag.Men.Count; }
                tag.Men.Add(new CastTag.Man { No = man.no ?? 0, Name = CastName(man.name), Line = line });
            }
            if (tag.Men.Count < 2) return null;
            tag.Men[hot < 0 ? 0 : hot].Hot = true;
            return tag;
        }

        // Well inside the picture, away from FM's bars and our plates.
        private bool CastSeen(double x, double y) => _castFeed.Aim(1f, 1f) && _castFeed.Spot(x, y, 0, out var at) && at.x is > .06f and < .9f && at.y is > .2f and < .74f;

        private void StartCastBoard(DateTime now, LiveMatch.Detail m)
        {
            CastCrests(m, out string h, out string a);
            bool home = _igHomeScored;
            var board = new CastBoard { Theirs = _igTheirs, Crest = home ? h : a, Hs = ScoreText(GoalShownHs), As = ScoreText(GoalShownAs), Length = Math.Max(2f, (float)GoalTotalNow()),
                Club = BandRgb(DarkenForContrast(BoardColor(home ? m.hcol ?? m.HomePrimary : m.acol ?? m.AwayPrimary, Pc(20, 58, 148)), .25f)) };
            NameCastBoard(board);
            StartCast(board, _igShownAt > now ? now : _igShownAt);
            _castGoalHid = true; SetScorerDisplay(_igHolder, false);   // one GOAL at a time: this look stands in for the one in the middle
        }

        // The scorer may be known a moment after the goal.
        private void NameCastBoard(CastBoard board)
        {
            if (_goalPair is not { Scorer.Name.Length: > 0 } g) return;
            board.Name = CastName(g.Scorer.Name);
            string min = g.Minute?.Trim().TrimEnd('\'', '′') ?? ""; board.When = min.Length > 0 ? min + "′" : "";
        }

        private void StartCastShow(CastStore.Show s, DateTime now, LiveMatch.Detail m)
        {
            CastScene scene = s.Kind switch
            {
                "flow" => new CastFlip { S = s }, "tower" => new CastTower { S = s, Length = s.Goal ? 5.5f : 6.5f }, "lead" => new CastLead(s), "run" => new CastRun { S = s }, "race" => new CastRace { S = s }, "climb" => new CastClimb { S = s },
                "duel" => new CastDuel { S = s }, _ => new CastPoint { S = s },
            };
            _castChain = s.Goal ? now : default;   // cast-lead-v1: our place in the table, then the scorers, one right after the other in the same corner
            if (scene is CastFlip flow) { _castFlipShown = true; CastCrests(m, out string h, out string a); flow.Ours = m.mineHome ? h : a; flow.Theirs = m.mineHome ? a : h; }
            StartCast(scene, now); _castShow = s; if (scene is CastDuel && s.At > 0 && s.Mark is > 0 and < 100) { _castDuelGo.Clear(); _castDuelGo.Us = (int)s.Mark; _castDuelGo.Them = s.At; _castDuelNames = (s.Title, s.Sub); }
            if (scene is CastDuel duel) duel.Face = CastFace(s.Title); if (scene is CastLead lead) lead.Face = CastFace(s.Title);
            if (scene is CastTable || scene is CastDuel && s.Pictures.Count > 0) DecodeCast(s, scene is CastTable ? m.comp : null);
            if (s.Us >= 0) _castTone.Us = CastInk.Seen(s.Us, _castTone.Us);
            if (s.Them >= 0) _castTone.Them = CastInk.Seen(s.Them, _castTone.Them);
        }

        private void DecodeCast(CastStore.Show s, string league)
        {
            LivePictureDecoder();
            _castDecoding = s;
            var pictures = new List<KeyValuePair<string, byte[]>>(s.Pictures);
            _castDecode = Task.Run(() =>   // System and Core only on this worker
            {
                var done = new List<(string, ArtworkPixels)>();
                // cast-league-v1: the user's own logo of the league, with the thin rim that keeps it clear on any ground; without one the emblem the page sent
                bool own = false; if (league != null && CompMark.Of(league) is { Rgba: { } } logo) { logo.Rgba = (byte[])logo.Rgba.Clone(); logo = BoardArt.Lay(logo); done.Add(("l", new ArtworkPixels(logo.W, logo.H, logo.Rgba))); own = true; }
                foreach (var (key, bytes) in pictures)
                {
                    if (own && key == "l") continue;
                    try { if (ArtworkPixels.Decode(new ArtworkImage("image/png", new Lazy<byte[]>(() => bytes)), 320) is { } p) done.Add((key, p)); } catch (Exception) { }   // the shirt number stands in
                }
                return done;
            });
        }

        // duel-face-v1 (jacob 12-29 "저기 팀 선수안보이고"): the page asks for the photo of their man once, often before the packs have been searched for him.
        // The number stands until it is found, then the photo takes its place. Two looks a second, only while the card is up.
        private void SeekDuelFace(CastDuel duel)
        {
            if (duel.Foe != null || _castDecode != null || _castShow is not { Man: > 0, At: > 0 } s || _castDuelFaceOf == s && Environment.TickCount64 < _castDuelFaceNext) return;
            if (_castDuelFaceOf != s) { _castDuelFaceOf = s; _castDuelFaceTold = false; }
            _castDuelFaceNext = Environment.TickCount64 + 500;
            var art = LiveHub.LastSeasonData?.Artwork; var image = art?.Face(s.Man);
            if (image == null || ReferenceEquals(image, art.Kit)) image = LabFaces.Image(s.Man);
            if (!_castDuelFaceTold && (image != null || LabFaces.Looked(s.Man))) { _castDuelFaceTold = true; Plugin.L.LogInfo("[cast] duel: photo of their man " + s.Man + (image != null ? " found" : " is in no pack")); }
            if (image?.Contents == null) return;
            _castDuelFaceNext = long.MaxValue;   // read once; what cannot be read stays a number
            _castDecoding = s; LivePictureDecoder();
            _castDecode = Task.Run(() =>   // System and Core only on this worker
            {
                var done = new List<(string, ArtworkPixels)>();
                try { if (ArtworkPixels.Decode(image, 320) is { } p) done.Add(("o", p)); } catch (Exception) { }
                return done;
            });
        }

        private void TakeCastPictures()
        {
            if (_cast is CastDuel seeks && !_castLeaving) SeekDuelFace(seeks);
            if (_castDecode is not { IsCompleted: true } done) return;
            _castDecode = null;
            if (!done.IsCompletedSuccessfully || _castShow == null || _castShow != _castDecoding) return;
            foreach (var (key, p) in done.Result)
            {
                if (BakeLabPixels(p.Width, p.Height, p.Rgba) is not { } tex) continue;
                string name = (_cast is CastTable || _castShow.At == 0 ? "#" : "@") + key;   // a trophy or a crest (At 0 = two clubs) keeps its shape
                _castOwned.Add(tex); _castPictures[name] = tex;
                if (_cast is CastTable table) { table.Has.Add(name); if (key == "p" && table is CastPoint point) point.Trophy = name; if (key == "p" && table is CastLead lead) lead.Face ??= name; } else if (_cast is not CastDuel duel) continue; else if (key == "p") duel.Face ??= name; else duel.Foe = name;
            }
            _castStill = false;
        }

        // A picture that is there already; nothing is loaded for these graphics.
        private string CastFace(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return null;
            if (!TryLookupCachedScorerFace(name, name, out var tex)) _ppMvpFaceTexMap.TryGetValue(PpRowFaceMapKey(name, _ppBuiltFour), out tex);
            if (tex == null) return null;
            _castPictures[name] = tex;
            return name;
        }

        private void CastCrests(LiveMatch.Detail m, out string home, out string away)
        {
            Texture2D h = null, a = null;
            if (LiveMatch.CardNow is { } c)
            {
                if (_ppHomeRaw == c.Home && _ppAwayRaw == c.Away && (_ppCrestDate ?? "") == (m.date ?? "")) { h = _ppCrestTex[0]; a = _ppCrestTex[1]; }
                if (_scorerHomeRaw == c.Home && _scorerAwayRaw == c.Away) { h ??= _scorerHomeLogo; a ??= _scorerAwayLogo; }
                if (_igHomeRaw == c.Home && _igAwayRaw == c.Away) { GoalCrests(out var gh, out var ga); h ??= gh; a ??= ga; }
            }
            home = away = null;
            if (h != null) _castPictures[home = "#h"] = h;
            if (a != null) _castPictures[away = "#a"] = a;
        }

        // ---- on the screen ----

        private void StartCast(CastScene scene, DateTime now)
        {
            LetCastGo(); LiftCast();
            if (!_castSample) { CastTimes(scene.Kind, true); _castShows++; TrimCastOn(); if (Array.IndexOf(CastSceneKinds, scene.Kind) >= 0 && scene is not CastGoal { Place: "path" } and not { Break: true }) _castScenesUp++; }
            scene.Enter = CastEnter.Of(CastStore.CompOf(_castMatch));   // cast-enter-v1
            _cast = scene; _castAt = _castStep = now; _castLeaving = false; _castStill = false; _castTicks = 0; _castFrames = 0;
            _castTone = CastToneNow();
            if (!scene.Follows && scene is (CastLead or CastRace or CastFilm) && GoalKitNow() is { } kit)
                _castTone.Broadcast(kit.Bg, kit.Cell, kit.Ink, kit.Quiet, kit.Gold,
                    kit.Own ? kit.FootBg : kit.Pill, kit.Round, kit.Line);
            LayCast(scene, now);
            _castView ??= BuildCast();
            SizeCast(_castView); SeatCastPath();
            SetScorerDisplay(_castView.Root, true); DimCast();
            if (scene.Grass) _castGrassFree = now.AddSeconds(scene.Length + CastGap);
            if (!_castSample) CastStore.Told(scene.Kind, CastWords(scene));
            if (scene is CastFilm) { _castFeed.ClipLeft(out int clip); _castFilmStay.Start(clip, FirstMinuteNumber(_castDetail?.time ?? "")); _castFilmLook = now; _castFilmWhy = null; }
            if (scene is CastFilm && _scorerHolder != null) { _castScorerHid = true; Try(() => _scorerHolder.style.visibility = Visibility.Hidden); }   // the name stands large enough
        }

        // The scorer card may be folded, pulled elsewhere or opened while the way of the goal is up: looked at four times a second, only then.
        private void SeatCastPath()
        {
            if (_cast is not CastGoal path || _castView is not { } v) return;
            var card = CastScorerArea(v); var was = _castGrip.Keep; _castGrip.Keep = card;
            if (was.X != card.X || was.Y != card.Y || was.W != card.W || was.H != card.H) _castStill = false;   // cast-one-v1: where the user put it, it gives way as well
            if (path.Turf == null && path.Seat(card.X, card.Y, card.W, card.H, Screen.width / v.K / v.U, _castGrip.Zoom(path.Place))) _castStill = false;
        }

        // The scorer card with what is folded out of it, in units of CastInk; W 0 = none is up.
        private CastGrip.Area CastScorerArea(CastView v)
        {
            float x = 0, y = 0, w = 0, h = 0;
            if (IsInFmScorerShowing && _scorerCard != null)
            {
                var r = _scorerCard.worldBound;
                if (r.width > 1f && r.height > 1f && float.IsFinite(r.x + r.y + r.width + r.height))
                {
                    float top = r.yMin, foot = r.yMax;
                    if (_pane is { Want: true, Now: not null } p && _fjView is { Height: > 0f } card)   // what is folded out of it
                    {
                        float more = p.Now.Pane.H * p.A.K * r.height / card.Height;
                        if (p.Up) top -= more; else foot += more;
                    }
                    x = r.xMin / v.U; y = top / v.U; w = r.width / v.U; h = (foot - top) / v.U;
                }
            }
            return new CastGrip.Area { X = x, Y = y, W = w, H = h };
        }

        // What the 비서 and the chat need to go on with the story; the page's own graphics carry their lines themselves.
        private static string[] CastWords(CastScene scene)
        {
            if (CastTaleWords(scene) is { } tale) return tale;
            switch (scene)
            {
                case CastPath p: return new[] { p.Names[0], Math.Max(1, (int)Math.Round(p.Path.Seconds)).ToString(CultureInfo.InvariantCulture), p.Path.Passes.ToString(CultureInfo.InvariantCulture) };
                case CastXi x: return new[] { x.Shape ?? "", x.Men.Find(one => one.Best)?.Name ?? "" };
                case CastDir d: int most = d.Shares[0] >= d.Shares[1] && d.Shares[0] >= d.Shares[2] ? 0 : d.Shares[2] >= d.Shares[1] ? 2 : 1; return new[] { most == 0 ? "왼쪽" : most == 1 ? "가운데" : "오른쪽" };
                case CastRing r: return new[] { r.Name, r.Value };
                case CastTail t: return new[] { t.From, t.Metres.ToString(CultureInfo.InvariantCulture), t.Shot ? "" : t.To };
                case CastFree f: return new[] { Math.Round(f.S.Metres).ToString("0", CultureInfo.InvariantCulture), f.S.Wall.ToString(CultureInfo.InvariantCulture) };
                case CastWall w: return new[] { w.Name, w.S.Block.ToString(CultureInfo.InvariantCulture), w.Theirs ? "foe" : "" };
                case CastSprint s: return new[] { s.Name, Math.Round(s.S.Metres).ToString("0", CultureInfo.InvariantCulture), s.S.Speed.ToString(CultureInfo.InvariantCulture) };
                case CastDribble d: return new[] { d.Name, d.S.Who.Count.ToString(CultureInfo.InvariantCulture) };
                case CastOpen o: return new[] { o.Name, o.S.Room.ToString("0", CultureInfo.InvariantCulture) };
                case CastBack b: return new[] { b.Seconds.ToString(CultureInfo.InvariantCulture) };
                case CastGhost g: return new[] { g.Name, Math.Round(g.S.Metres).ToString("0", CultureInfo.InvariantCulture) };
                case CastHard h: return new[] { h.Name, h.Mark.ToString(CultureInfo.InvariantCulture) };
                case CastScore s: return new[] { s.Ours, s.A.ToString(CultureInfo.InvariantCulture), s.B.ToString(CultureInfo.InvariantCulture) };
                case CastFront f: return new[] { f.Name };
                case CastOne o: return new[] { o.Name };
                case CastOver o: return new[] { o.From, o.To, o.Pass.Beaten.ToString(CultureInfo.InvariantCulture) };
                case CastMore m: return new[] { m.Side, m.S.Ball ? "ball" : "" };
                case CastCount c: return new[] { c.Seconds.ToString(CultureInfo.InvariantCulture) };
                case CastTurn n: return new[] { n.From, n.To };
                case CastPen p: return new[] { p.Name, p.Ours ? "us" : "" };
                case CastAfter a: return new[] { a.S.Shots0?.ToString("0", CultureInfo.InvariantCulture) ?? "", a.S.Shots1?.ToString("0", CultureInfo.InvariantCulture) ?? "", a.S.Xg0.ToString("0.00", CultureInfo.InvariantCulture), a.S.Xg1.ToString("0.00", CultureInfo.InvariantCulture), a.S.Against0.ToString("0.00", CultureInfo.InvariantCulture), a.S.Against1.ToString("0.00", CultureInfo.InvariantCulture) };
                default: return Array.Empty<string>();
            }
        }

        private CastTone CastToneNow()
        {
            var look = LabLookOf(LabLookId, GoalFxClub(), ClubTone()); var m = _castDetail;
            var c = new CastTone { Deep = look.Deep, Main = look.Main, Text = look.Text, Accent = look.Accent, Dim = look.Dim, From = look.Goal.Deep, To = look.Goal.Main, On = look.Goal.Word };
            c.Us = CastInk.Seen(BandRgb(BoardColor(m.mineHome ? m.hcol : m.acol, TryGetOurClubColor() ?? Pc(63, 134, 255))), c.Us);
            c.Them = CastInk.Seen(BandRgb(BoardColor(m.mineHome ? m.acol : m.hcol, Pc(192, 80, 106))), c.Them);
            // These cards belong to the information board. A shop set can have its own paper
            // even when the separate goal treatment has no matching competition palette.
            if (_cast is (CastDir or CastXi or SeasonReview.CastPlate or CastDuel or CastFlip or CastPen) && !_cast.Follows &&
                FamilyLook("board") is { Concept: true } board && CompArt.Of(board.Id) == null && LookTone(board) is { } skin)
            {
                c.Deep = skin.Bg2;
                c.Main = skin.Bg;
                c.Text = skin.Ink;
                c.Dim = skin.Soft;
                c.Accent = skin.Big;
                c.From = skin.Head >= 0 ? skin.Head : skin.Side2;
                c.To = skin.Side3;
                c.On = BoardArt.Contrast(skin.Tag, c.From) >= 4.5 ? skin.Tag
                    : BoardArt.Contrast(0xffffff, c.From) >= 4.5 ? 0xffffff : 0;
            }
            return c;
        }

        private CastView BuildCast()
        {
            var v = new CastView();
            var (host, root, _) = CreateDocument(OwnName + "InFmCast", CastOrder, out var own);   // over the panels, under GOAL, chat and the win scenes
            v.Host = host; v.Own = own; root.pickingMode = PickingMode.Ignore;
            v.Root = BandBox(root); v.Canvas = BandBox(v.Root); v.PictureLayer = BandBox(v.Root); v.WordLayer = BandBox(v.Root);
            v.Draw = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(new Action<MeshGenerationContext>(ctx => PaintCast(v, ctx)));
            v.Canvas.generateVisualContent = v.Draw;
            return v;
        }

        // The scenes are 16:9; a wider or taller screen gets more room at the right or the bottom, never larger letters.
        private void SizeCast(CastView v)
        {
            float k = PpPanelScale(), w = Screen.width / k, h = Screen.height / k;
            v.K = k; v.U = Mathf.Min(w / CastWide, h / CastHigh);
            BandRect(v.Root, 0, 0, w, h); BandRect(v.Canvas, 0, 0, w, h); BandRect(v.PictureLayer, 0, 0, w, h); BandRect(v.WordLayer, 0, 0, w, h);
        }

        // film-stay-v1: the film picture of a goal, asked four times a second whether FM still shows that goal
        private readonly FilmStay _castFilmStay = new(); private DateTime _castFilmLook; private string _castFilmWhy;
        private string FilmOver(DateTime now)
        {
            double passed = (now - _castFilmLook).TotalSeconds;
            if (_castFilmWhy == null)
            {
                if (passed < .25 || _castDetail is not { } m) return null;
                _castFilmLook = now;
                bool runs = _castFeed.ClipLeft(out int clip) >= 0; var ball = _castFeed.Ring.Back(0);
                double x = ball == null ? 0 : ball.BallX - CastMath.Length / 2, y = ball == null ? 0 : ball.BallY - CastMath.Width / 2, spot = ball == null ? -1 : Math.Sqrt(x * x + y * y);
                _castFilmWhy = CastOver(m) || IsHalfTimePeriod(m.period) || IsFullTimePeriod(m.period) ? "half-time or full time" : _castFilmStay.Look(passed, _pauseHold, GoalReplay, CastOnGrass(m), runs, clip, spot, FirstMinuteNumber(m.time ?? ""), Environment.TickCount64 - System.Threading.Volatile.Read(ref LiveHub.GrassAt) < 3000 ? LiveHub.Slice : -1);
            }
            return (now - _castAt).TotalSeconds > 2.75 ? _castFilmWhy : null;   // his name can be read first
        }

        private void LeaveCastFilm(DateTime now, string why)
        {
            if (_cast is CastFilm film) film.Large = (now - _castAt).TotalSeconds < CastFilm.Folds;
            _castLeaving = true; _castStill = false; _castAt = now.AddSeconds(CastScene.Leave - _cast.Length);
            _castGoalGone = now;   // the way of the goal may follow
            CastGrabs(false);
            if (_castLogs < 60) Plugin.L.LogInfo(FormattableString.Invariant($"[cast] film leaves after {_castFilmStay.Up:0.0} s: {why} · replay {GoalReplay} · pitch away (time/clock ahead){(_castFilmStay.Gaps is { Length: > 0 } g ? g : " never")}"));
        }

        /// <summary>How much longer than usual a moment of the match may wait, because the film picture stood in front of it.</summary>
        private double FilmWait => _cast is CastFilm || (DateTime.UtcNow - _castGoalGone).TotalSeconds < 20 ? _castFilmStay.Up : 0;

        private bool _castLeaving; private DateTime _castStep; private int _castUp;   // frames it was up; most of them draw nothing
        private void StepCast(DateTime now)
        {
            var v = _castView; var scene = _cast; _castUp++;
            // soft-v1: a frame that was held up (the first one builds the document) must not swallow the way in: the scene waits for it. Not the board, which runs with the GOAL.
            double held = (now - _castStep).TotalSeconds - .034; _castStep = now;
            if (held > 0 && held < 1 && scene is not CastBoard && (now - _castAt).TotalSeconds - held < .6) _castAt = _castAt.AddSeconds(Math.Min(held, (now - _castAt).TotalSeconds));
            float t = (float)(now - _castAt).TotalSeconds;
            // pause-keep-v1: a graphic waits just before its way out while the match is stopped, and the score board as long as the GOAL under it
            float stay = scene.Length - CastScene.Leave - .3f;
            if (!MindCastMouse(v, scene, now)) return;
            if (scene is CastGoal { Place: "path" } && !_castLeaving && (now - _castGrassAt).TotalSeconds is > 1.5 and < 60) { EndCast(now); t = (float)(now - _castAt).TotalSeconds; }
            if (scene is CastFilm && !_castLeaving && FilmOver(now) is { } why) { LeaveCastFilm(now, why); t = (float)(now - _castAt).TotalSeconds; }
            if (!_castLeaving && t > stay && stay > 0f && (scene is CastFilm || _pauseHold || now < _castHeld || scene is CastBoard && now < _hdGoal.Until)) { t = stay; _castAt = now.AddSeconds(-stay); }
            if (t >= scene.Length || v.Failed) { bool failed = v.Failed; DropCast(); if (failed) { _castBroken = ++_castPaintFaults >= 3; _castQuiet = now.AddSeconds(60); HideInFmCast(_castBroken ? "drawing failed three times, off until FM starts again" : "drawing failed, again in 60 s"); } return; }
            if (scene is CastBoard board) { string was = board.Name + board.When; NameCastBoard(board); if (was != board.Name + board.When) _castStill = false; }
            TakeCastPictures();
            bool moves = scene.Follows || t < scene.Rest && !scene.Holds(t) || t > scene.Length - CastScene.Leave;
            if (!moves && _castStill) return;
            _castStill = !moves;
            long start = System.Diagnostics.Stopwatch.GetTimestamp();
            _castEye.Live = !GoalReplay; _castEye.Ground = scene.Turf != null;
            float w = Screen.width / v.K / v.U, h = Screen.height / v.K / v.U;
            if (scene.Follows && !_castFeed.Aim(w, h)) _castEye.Live = false;
            if (scene.Turf != null && !MindGrass(scene, now)) return;
            DrawCast(_castInk, scene, w, h, t); if (scene.Turf is { Deep: true } turf) LaySheet(turf);
            HoldCast(v, scene, w, h);
            PlaceCastPictures(v); PlaceInkWords(v, _castInk);
            v.Canvas.MarkDirtyRepaint();
            _castTicks += System.Diagnostics.Stopwatch.GetTimestamp() - start; _castFrames++;
        }

        // Called by the engine when the canvas is drawn anew. Never throws into it.
        private void PaintCast(CastView v, MeshGenerationContext ctx)
        {
            try
            {
                if (_cast == null) return;
                long start = System.Diagnostics.Stopwatch.GetTimestamp();
                PaintInk(ctx.painter2D, _castInk, v.U);
                _castTicks += System.Diagnostics.Stopwatch.GetTimestamp() - start;
            }
            catch (Exception e) { v.Failed = true; if (_castPaintFaults == 0) Plugin.L.LogWarning("[cast] drawing: " + e.GetBaseException().Message); }
        }

        private static void PaintInk(Painter2D p, CastInk ink, float u)
        {
            foreach (var s in ink.Shapes)
            {
                // own-math-v1: the fields are written here, the engine's constructors are a native call each
                var color = new Color { r = (s.Rgb >> 16 & 255) / 255f, g = (s.Rgb >> 8 & 255) / 255f, b = (s.Rgb & 255) / 255f, a = s.A };
                p.BeginPath();
                p.MoveTo(new Vector2 { x = ink.Points[s.From] * u, y = ink.Points[s.From + 1] * u }); int cut = 0;
                for (int i = 1; i < s.Count; i++) if (cut < s.Cuts && ink.Breaks[s.CutFrom + cut] == i) { cut++; p.ClosePath(); p.MoveTo(new Vector2 { x = ink.Points[s.From + i * 2] * u, y = ink.Points[s.From + i * 2 + 1] * u }); } else p.LineTo(new Vector2 { x = ink.Points[s.From + i * 2] * u, y = ink.Points[s.From + i * 2 + 1] * u });
                if (s.Closed) p.ClosePath();
                if (s.Wide > 0f) { p.strokeColor = color; p.lineWidth = s.Wide * u; p.Stroke(); } else { p.fillColor = color; if (s.Cuts > 0) p.Fill(FillRule.OddEven); else p.Fill(); }
            }
        }

        private void PlaceCastPictures(CastView v)
        {
            int n = 0; float u = v.U;
            foreach (var one in _castInk.Pictures)
            {
                if (!_castPictures.TryGetValue(one.Key, out var tex) || tex == null) continue;
                if (n == v.Boxes.Count) { var made = BandBox(v.PictureLayer); if (_clip) made.style.overflow = _hidden; v.Boxes.Add(made); v.Shown.Add(null); }
                var box = v.Boxes[n];
                if (!ReferenceEquals(v.Shown[n], tex))
                {
                    if (one.Key[0] is '#') { ClearFaceFit(box); SetPicture(box, tex); } else SetFacePicture(box, tex);
                    v.Shown[n] = tex;
                }
                float w = one.W, h = one.H; if (one.Key[0] is '#') { float fit = Mathf.Min(w / tex.width, h / tex.height); w = tex.width * fit; h = tex.height * fit; }   // a crest, a logo or a trophy is never pulled out of shape
                BandRect(box, (one.X + (one.W - w) / 2) * u, (one.Y + (one.H - h) / 2) * u, w * u, h * u); Round(box, one.Round * u);
                box.style.opacity = new StyleFloat(one.A);
                SetScorerDisplay(box, true); n++;
            }
            for (int i = n; i < v.PicturesUp; i++) SetScorerDisplay(v.Boxes[i], false);
            v.PicturesUp = n;
        }

        // Only what changed is written: text is the dear part of a label.
        private void PlaceInkWords(CastView v, CastInk ink)
        {
            var words = ink.Words; float u = v.U, least = 11.5f / v.K;
            for (int i = 0; i < words.Count; i++)
            {
                var w = words[i];
                if (i == v.Labels.Count) { v.Labels.Add(BandLabel(v.WordLayer, Color.white)); v.Written.Add(new CastInk.Word { Rgb = -1, Align = 9 }); }
                var label = v.Labels[i]; var was = v.Written[i];
                if (was.Text != w.Text) label.text = NoEmoji(w.Text, LatinReady);   // the font has no ć; LearnLatin adds one that has
                if (was.Size != w.Size) label.style.fontSize = Mathf.Max(least, w.Size * u);
                if (was.Rgb != w.Rgb) label.style.color = new StyleColor(LabInk(w.Rgb));
                if (was.A != w.A) label.style.opacity = new StyleFloat(w.A);
                if (was.Align != w.Align) label.style.unityTextAlign = new StyleEnum<TextAnchor>(w.Align < 0 ? TextAnchor.MiddleLeft : w.Align == 0 ? TextAnchor.MiddleCenter : TextAnchor.MiddleRight);
                if (was.X != w.X || was.Y != w.Y || was.W != w.W || was.Size != w.Size) {
                    float wide = w.W * u, more = Mathf.Max(0f, wide * (Mathf.Max(least, w.Size * u) / (w.Size * u) - 1f));   // letters are never smaller than FM's smallest: then their label is wider
                    more += (w.W * .06f + w.Size * .4f) * u;   // room to spare on the side where nothing stands: a letter wider than CastInk.Em thinks must not end the word in dots
                    BandRect(label, w.X * u - (w.Align < 0 ? 0f : w.Align == 0 ? more * .5f : more), (w.Y - w.Size) * u, wide + more, 2f * w.Size * u);
                }
                v.Written[i] = w;
                SetScorerDisplay(label, true);
            }
            for (int i = words.Count; i < v.WordsUp; i++) SetScorerDisplay(v.Labels[i], false);
            v.WordsUp = words.Count;
        }
    }
}
