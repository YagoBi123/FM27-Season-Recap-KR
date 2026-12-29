using System;
using System.Collections.Generic;
using System.Globalization;

namespace SeasonReview
{
    // cast-scenes-v1 (jacob 12-26 "A랑B랜덤으로나오게", "추천 세 가지 (1~3번)", "29가지 다"): when the graphics of a scene come. What they tell: Core/CastPlayScenes, how they look: Core/CastScenesPlay.
    // A match has far more scenes than room for graphics: each kind has its own limit, and what was shown least goes first, so that one match does not look like the last one.
    internal sealed partial class ReportPanel
    {
        private const int CastStrips = 6;   // the strips that run with the ball, all of them together in one match
        private readonly Dictionary<string, int> _castTimes = new(); private int _castShows;   // how often each was up in this match, and all of them
        private int CastTimes(string kind, bool add = false) { _castTimes.TryGetValue(kind, out int n); if (add) _castTimes[kind] = ++n; return n; }
        private static int CastMost(string kind) => kind switch { "one" => 4, "wall" or "again" or "mouth" or "score" or "count" or "over" or "free" or "tail" => 3, _ => 2 };
        private bool CastMayCome(string kind) => _castOn.Contains(kind) && CastTimes(kind) < CastMost(kind);

        /// <summary>The best of today: one scene is seen in many looks, so what comes again within a moment is the same one.</summary>
        private sealed class CastTop
        {
            private long _at = long.MinValue / 2; private double _now = double.NaN; internal double Before = double.NaN;
            internal void Clear() { _at = long.MinValue / 2; _now = Before = double.NaN; }
            internal void Note(long ms, double value, bool low = false)
            {
                bool better = double.IsNaN(_now) || (low ? value < _now : value > _now);
                if (ms - _at > 2500) { if (!double.IsNaN(_now) && (double.IsNaN(Before) || (low ? _now < Before : _now > Before))) Before = _now; _now = value; }
                else if (better) _now = value;
                _at = ms;
            }
            internal bool Beaten(double value, double by, bool low = false) => !double.IsNaN(Before) && (low ? value <= Before - by : value >= Before + by);
        }

        private readonly CastPlay.Spell _castSpell = new(); private readonly CastPlay.Chase _castChase = new(); private readonly CastPlay.DuelWatch _castDuelGo = new();
        private readonly CastTop _castTopTail = new(), _castTopRun = new(), _castTopBreak = new(); private readonly Dictionary<int, int> _castSolos = new();
        private CastPlay.Solo _castSolo; private CastPlay.Run _castRun; private CastPlay.Reel _castReel; private (string Us, string Them) _castDuelNames; private bool _castDuelNew, _castDuelOurs, _castReelShown;
        private double _castReelWorth, _castSiegeTop; private long _castSoloMs, _castReelMs; private int _castTailWas, _castStripsUp; private DateTime _castLiveOver, _castNextShot;
        // after a goal of ours: one of three
        private CastPath _castPathWay; private CastHard _castGoalScene; private CastGhost _castGoalRun; private bool _castPathSaid;

        private void ClearCastPlay()
        {
            _castTimes.Clear(); _castShows = 0; _castTrimmed = -1; _castSpell.Clear(); _castChase.Clear(); _castDuelGo.Clear(); _castTopTail.Clear(); _castTopRun.Clear(); _castTopBreak.Clear(); _castSolos.Clear();
            _castSolo = null; _castRun = null; _castReel = null; _castDuelNew = _castReelShown = _castPathSaid = false; _castReelWorth = _castSiegeTop = 0; _castSoloMs = _castReelMs = 0; _castTailWas = _castStripsUp = 0;
            _castPathWay = null; _castGoalScene = null; _castGoalRun = null; ClearCastTale();
        }

        private string CastWho(int no) => CastMan(no) is { } man ? CastName(man.name) : no + "번";
        private int CastKeeperNo() { if (CastOurs is { } men) foreach (var man in men) if (CastPlays(man) && CastPlace(man) is { } at && at.StartsWith("GK", StringComparison.OrdinalIgnoreCase)) return man.no.Value; return 0; }
        private T CastHim<T>(T scene, int no) where T : CastFront { scene.Name = CastWho(no); scene.Face = CastFace(CastMan(no)?.name); return scene; }

        // Four times a second while FM shows the pitch: what has to be counted along, and the graphics that run with the ball.
        private void NoteCastPlay(DateTime now, LiveMatch.Detail m)
        {
            bool play = CastOnGrass(m) && !GoalReplay && !IsHalfTimePeriod(m.period) && !IsFullTimePeriod(m.period) && !CastOver(m); int way = _castFeed.Attack; var ring = _castFeed.Ring; bool right = way > 0;
            TellShots(m, ring, play, way);
            if (play) { _castLooks++; if (way != 0) { _castSided++; if (_castFeed.Moving) CountCast(now, m, ring, right); } }
            if (play && way != 0) NoteCastTale(m, right, _castFeed.Moving);
            if (play && way != 0 && _castFeed.Moving)
            {
                long at = Environment.TickCount64; bool best = _castPick.Contains("best");
                if (_castPick.Contains("combo") || _castPick.Contains("siege")) { bool lost = _castSpell.Lost; double was = _castSpell.Seconds; _castSpell.Take(ring, right); if (!lost && (_castSpell.Lost || _castSpell.Seconds < was)) _castSiegeTop = Math.Max(_castSiegeTop, was); }
                if (_castPick.Contains("chase")) _castChase.Take(ring, right);
                if (_castPick.Contains("score") && _castDuelGo.Us > 0)
                {
                    if (CastMan(_castDuelGo.Us) is not { } he || !CastPlays(he)) _castDuelGo.Clear();   // the duel is over when one of them goes off
                    else { int ours = _castDuelGo.Ours; if (_castDuelGo.Take(ring, right)) { _castDuelNew = true; _castDuelOurs = _castDuelGo.Ours > ours; } }
                }
                if (best && _castPick.Contains("tail") && CastMath.LongBall(ring, out _, out _, out double metres)) _castTopTail.Note(at, metres);
                if (_castPick.Contains("sprint") && CastPlay.Sprint(ring, right, CastKeeperNo()) is { } run) { _castRun = run; _castTopRun.Note(at, run.Metres); }
                if (best && _castPick.Contains("count") && CastPlay.Counter(ring, right, at) is { } won) _castTopBreak.Note(at, won.Seconds, true);
                if (_castPick.Contains("dribble") && CastPlay.Past(ring, right) is { } solo && (solo.Ms > _castSoloMs + 1500 || _castSolo?.No != solo.No)) { _castSoloMs = solo.Ms; _castSolo = solo; _castSolos.TryGetValue(solo.No, out int n); _castSolos[solo.No] = n + 1; }
                if (!_castReelShown && _castPick.Contains("again") && FirstMinuteNumber(m.time ?? "") is var minute && minute is >= 0 and <= 45 && CastPlay.Struck(ring, right, at) is { Goal: false } shot && shot.Ms != _castReelMs)
                {
                    _castReelMs = shot.Ms; double worth = 60 - shot.Metres - 4 * shot.Block + (shot.In ? 6 : 0) + Math.Min(4, shot.Room);   // the best chance: near, free and on its way in
                    if (shot.Metres <= 22 && worth > _castReelWorth && CastPlay.Copy(ring, right, shot) is { } reel) { reel.When = minute + "′"; _castReel = reel; _castReelWorth = worth; }
                }
            }
            if (_cast is CastFree { Trial: false } free && !_castLeaving && (!play || ring.Back(0) is { } l && Math.Abs(l.BallX - free.S.BallX) + Math.Abs(l.BallY - free.S.BallY) > 1.2)) EndCast(now);
            if (_cast is { Break: true } && !IsHalfTimePeriod(m.period)) EndCast(now);
            if (_cast is CastLive { Trial: false } live) StepCastLive(live, now, play && way != 0 && _castFeed.Moving);
        }

        private void EndCast(DateTime now)
        {
            if (_cast == null || _castLeaving) return;
            _castLeaving = true; _castStill = false; _castAt = now.AddSeconds(CastScene.Leave - _cast.Length);
        }

        private void StepCastLive(CastLive live, DateTime now, bool runs)
        {
            if (_castLeaving) return;
            if (!live.Done)
            {
                switch (live)
                {
                    case CastCombo c: live.Done = !runs || _castSpell.Lost; if (!live.Done) c.Passes = Math.Max(c.Passes, _castSpell.Passes); break;
                    case CastSiege s: live.Done = !runs || _castSpell.Lost || _castSpell.Seconds < s.Seconds - 1; if (!live.Done) s.Seconds = _castSpell.Seconds; break;
                    case CastChase h: live.Done = !runs || _castChase.Over || _castChase.No != h.No; if (!live.Done) { h.Gap = _castChase.Gap; h.Turn = _castChase.Turn; h.Foe = _castChase.Foe.ToString(CultureInfo.InvariantCulture); } break;
                    case CastOne o: live.Done = !runs || CastPlay.Alone(_castFeed.Ring, _castFeed.Attack > 0) != o.No; break;
                }
                if (live.Done) _castLiveOver = now;
            }
            // what it came to can still be read, then it goes
            if (live.Done && (now - _castLiveOver).TotalSeconds >= live.Least && (now - _castAt).TotalSeconds >= 2.6) EndCast(now);
        }

        // ---- the count for the log: what a match had, and what kept it off (PC 12-28: 26 shots, five minutes of highlights, and only the graphic of our goal came) ----
        private readonly Dictionary<string, string> _castHad = new(); private readonly Dictionary<string, DateTime> _castHadAt = new(); private readonly Dictionary<string, int> _castHadKey = new(); private int _castLooks, _castSided;
        private void CountCast(DateTime now, LiveMatch.Detail m, CastMath.Ring ring, bool right)
        {
            long at = Environment.TickCount64; int minute = FirstMinuteNumber(m.time ?? "");
            void Had(string kind)
            {
                if (_castHadAt.TryGetValue(kind, out var seen) && (now - seen).TotalSeconds < 9) { _castHadAt[kind] = now; if (!_castHadKey.TryGetValue(kind, out minute)) return; } else _castHadKey[kind] = minute = FirstMinuteNumber(m.time ?? ""); _castHadAt[kind] = now;   // one shot stays one, also when the clock goes on to the next minute
                string key = kind + " " + minute + "′"; if (_castHad.TryGetValue(key, out string was) && was == "free" || _castHad.Count > 150) return;
                _castHad[key] = IsInFmGoalShowing ? "goal screen" : IsInFmMomentShowing || _open || _pkVisible ? "another overlay" : _cast != null ? "another graphic up" : InFmStatsHeld || IsInFmScorerShowing ? "scorer card" : (now - _castGoalGone).TotalSeconds < 20 ? "just after a goal" : !_castPick.Contains(kind) ? "switched off"
                    : !CastMayCome(kind) || _castScenesUp >= CastSceneMost && CastAmount.Cap(_castCaps, "shot") < 0 ? "enough of them" : minute < 3 ? "too early" : now < _castTacticFree ? "soon after the last" : !Calm(now, CalmShort) ? "25 s of calm" : !CastLasts(2.5, now) ? "the clip ends" : "free";
            }
            if (CastPlay.Struck(ring, right, at) is { Goal: false } s) { if (s.Block >= 3) Had("wall"); if (s.Room >= 3) Had("open"); if (s.In) Had("mouth"); if (s.Metres <= 20) Had("again"); if (s is { Block: < 3, Room: < 3, In: false, Metres: > 20 }) Had("shot"); }
            if (CastPlay.Struck(ring, right, at, 2) is { Goal: false }) Had("their shot"); if (CastPlay.Counter(ring, right, at) != null) Had("count"); if (CastPlay.Over(ring, right) != null) Had("over"); if (CastPlay.Regain(ring, right) != null) Had("back");
            if (_castRun is { } run && at - run.Ms < 1000) Had("sprint"); if (_castSolo is { } solo && at - solo.Ms < 1000) Had("dribble");
        }

        // shot-why-v1: the log keeps what the picture showed when a shot may have been there, 8 times a match at most, and only in a clip (PC 12-28: the shots between two clips have no picture).
        private int _castTells, _castTellShots = -1; private long _castTellAt, _castTellFree;
        private void TellShots(LiveMatch.Detail m, CastMath.Ring ring, bool play, int way)
        {
            if (_castTells >= 8) return; long at = Environment.TickCount64;
            double Of(Dictionary<string, double> s) => s != null && s.TryGetValue("TotalShots", out double n) ? n : 0;
            int shots = (int)(Of(m.hStats) + Of(m.aStats)); bool more = _castTellShots >= 0 && shots > _castTellShots; _castTellShots = shots;
            if (_castTellAt == 0 && play && at >= _castTellFree && (more || CastPlay.Hot(ring))) _castTellAt = at;
            if (_castTellAt == 0 || at - _castTellAt < 1750 && play) return;   // the clip is over: what is there is all there will be
            _castTellAt = 0; _castTellFree = at + 4000; _castTells++; string us = "-", them = "-";
            if (way != 0) { us = CastPlay.Struck(ring, way > 0, at) is { } a ? $"{a.No} from {a.Metres:0} m{(a.Goal ? " goal" : "")}" : CastPlay.NoShot; them = CastPlay.Struck(ring, way > 0, at, 2) is { } b ? $"{b.No} from {b.Metres:0} m{(b.Goal ? " goal" : "")}" : CastPlay.NoShot; }
            Plugin.L.LogInfo(FormattableString.Invariant($"[cast] shot? {m.time} · shots {shots}{(more ? " NEW" : "")} · play {play} grass {CastOnGrass(m)} replay {GoalReplay} moving {_castFeed.Moving} goal {IsInFmGoalShowing} · clip left {_castFeed.ClipLeft():0.0} · attack {way} · us: {us} · them: {them} ·{CastPlay.Tell(ring)}"));
        }

        /// <summary>One line at the end of a match.</summary>
        private void SayCastCount()
        {
            if (_castLooks > 0)
            {
                var why = new SortedDictionary<string, List<string>>(StringComparer.Ordinal); foreach (var (what, held) in _castHad) { if (!why.TryGetValue(held, out var list)) why[held] = list = new(); list.Add(what); }
                string say = "", up = ""; foreach (var (held, list) in why) say += $" · {held} {list.Count}: {string.Join(", ", list.GetRange(0, Math.Min(list.Count, 14)))}"; foreach (var (kind, n) in _castTimes) up += $" {kind} {n}";
                Plugin.L.LogInfo(FormattableString.Invariant($"[cast] match: {_castLooks / 4} s of play on the pitch, sides known {_castSided / 4} s, shown{(up == "" ? " none" : up)}, chances {_castHad.Count}{say}"));
            }
            _castTells = 0; _castTellShots = -1; _castTellAt = _castTellFree = 0; _castHad.Clear(); _castLooks = _castSided = 0;
        }

        // Before the ball is kicked, and while it runs.
        private CastScene MakeCastLive(DateTime now, LiveMatch.Detail m, int minute)
        {
            if (InFmStatsHeld || IsInFmScorerShowing || (now - _castGoalGone).TotalSeconds < 20 || _castFeed.Attack is var way && way == 0) return null;
            var ring = _castFeed.Ring; bool right = way > 0;
            if (CastMayCome("free") && CastPlay.Placed(ring, right) is { } kick)
            {
                _castEye.Live = true;
                if (_castEye.Ready && CastLasts(2, now) && CastSeen(kick.BallX, kick.BallY)) return new CastFree { S = kick };
            }
            if (!_castFeed.Moving || _castStripsUp >= CastStrips) return null;
            CastLive live = null;
            if (CastMayCome("one") && CastPlay.Alone(ring, right) is > 0 and var who) live = new CastOne { No = who, Name = CastWho(who), Face = CastFace(CastMan(who)?.name) };
            else if (!Calm(now, CalmGap) || minute < 3 || !CastLasts(3, now)) return null;
            else if (CastMayCome("chase") && !_castChase.Over && _castChase.Foe > 0) live = new CastChase { No = _castChase.No, Name = CastWho(_castChase.No), Face = CastFace(CastMan(_castChase.No)?.name), Foe = _castChase.Foe.ToString(CultureInfo.InvariantCulture), Gap = _castChase.Gap, Turn = _castChase.Turn };
            else if (!_castSpell.Lost)
            {
                bool siege = CastMayCome("siege") && _castSpell.Seconds >= 20, combo = CastMayCome("combo") && _castSpell.Passes >= 6;
                if (siege && (!combo || CastTimes("siege") <= CastTimes("combo"))) live = new CastSiege { Seconds = _castSpell.Seconds, Record = _castSiegeTop }; else if (combo) live = new CastCombo { Passes = _castSpell.Passes };
            }
            if (live != null) _castStripsUp++;
            return live;
        }

        private static readonly string[] CastSceneKinds = { "count", "score", "wall", "open", "sprint", "dribble", "over", "back", "mouth", "again", "keeper", "more", "offside", "bat", "miss", "clutch", "pull" };

        // The scene that has just been seen. Called while nothing else is up and it has been calm for a minute.
        private CastScene MakeCastScene(LiveMatch.Detail m, bool right, bool lasts, int minute, string when, Func<int, string> name, Func<string, bool> once, Func<CastScene, bool> fits)
        {
            if (_castScenesUp >= CastSceneMost && CastAmount.Cap(_castCaps, "shot") < 0) return null;   // the total of 적게, 보통 and 많이 goes first
            var ring = _castFeed.Ring; long at = Environment.TickCount64; string side = CastStore.WantSide; int foe = CastStore.WantFoe;
            CastPlay.Shot shot = null; bool looked = false; CastPlay.Shot Shot() { if (!looked) { looked = true; shot = CastPlay.Struck(ring, right, at) is { Goal: false } s && CastMath.Fresh(ring, s.Ms) ? s : null; } return shot; }
            // 23. the man of theirs the 비서 named before the kick-off: his shot comes before everything else
            if (foe > 0 && CastMayCome("wall") && CastPlay.Struck(ring, right, at, 2) is { Goal: false, Block: >= 2 } his && his.No == foe && CastMath.Fresh(ring, his.Ms) && fits(new CastWall { S = his, Theirs = true }) && once("foe")) return new CastWall { S = his, Theirs = true, Name = CastFoeName(m, foe), When = when };
            // 22. the side the 비서 advised
            if (side.Length > 0 && _castOn.Contains("more") && _castFeed.Moving && lasts && CastPlay.Free(ring, right) is { } there && there.Left == (side == "L") && fits(new CastMore { S = there }) && once("more")) { CastStore.SideDone(); return new CastMore { S = there, When = when, Best = "비서가 말한 쪽" }; }
            var order = new List<string>(); foreach (string kind in CastSceneKinds) if (CastMayCome(kind)) order.Add(kind);
            var place = new Dictionary<string, int>(); for (int i = 0; i < order.Count; i++) place[order[i]] = CastTimes(order[i]) * 100 + i;
            order.Sort((a, b) => place[a].CompareTo(place[b]));
            foreach (string kind in order)
            {
                CastScene scene = null;
                switch (kind)
                {
                    case "count":
                        if (CastPlay.Counter(ring, right, at) is { } won) { var c = new CastCount { S = won, By = name(won.Shooter) ?? "", When = when }; if (_castLogs < 60) Plugin.L.LogInfo(FormattableString.Invariant($"[cast] counter at {when}: {won.Seconds:0.0} s, {won.Metres:0} m forward, the ball went {won.Run:0} m over {won.Way.Count} corners")); if (_castTopBreak.Beaten(won.Seconds, 1, true)) (c.Best, c.Was) = ("오늘 가장 빠른 역습", "전 " + Math.Max(1, Math.Round(_castTopBreak.Before)).ToString("0", CultureInfo.InvariantCulture) + "초"); scene = c; }
                        break;
                    case "score":
                        if (_castDuelNew && _castDuelGo.Ours + _castDuelGo.Theirs >= 2) { _castDuelNew = false; scene = new CastScore { Ours = CastWho(_castDuelGo.Us), Theirs = _castDuelNames.Them ?? "", Face = CastFace(CastMan(_castDuelGo.Us)?.name), FoeNo = _castDuelGo.Them, A = _castDuelGo.Ours, B = _castDuelGo.Theirs, Us = _castDuelOurs }; }
                        break;
                    case "wall": if (Shot() is { Block: >= 3 } w) scene = CastHim(new CastWall { S = w, When = when }, w.No); break;
                    case "open": if (Shot() is { Room: >= 3 } o) scene = CastHim(new CastOpen { S = o, When = when }, o.No); break;
                    case "mouth": if (Shot() is { In: true } i) scene = CastHim(new CastMouth { S = i, When = when }, i.No); break;
                    case "again": if (Shot() is { Metres: <= 20 } r && CastPlay.Copy(ring, right, r) is { } reel) scene = new CastAgain(reel) { Name = name(r.No), When = when }; break;
                    case "sprint":
                        if (_castRun is { } run && at - run.Ms < 3000 && CastMath.Fresh(ring, run.Ms)) { _castRun = null; var s = CastHim(new CastSprint { S = run, When = when }, run.No); if (_castTopRun.Beaten(run.Metres, 1)) (s.Best, s.Was) = ("오늘 가장 긴 질주", "전 " + Math.Round(_castTopRun.Before).ToString("0", CultureInfo.InvariantCulture) + "m"); scene = s; }
                        break;
                    case "dribble": if (_castSolo is { } solo && at - solo.Ms < 3000 && CastMath.Fresh(ring, solo.Ms)) { _castSolo = null; _castSolos.TryGetValue(solo.No, out int turn); scene = CastHim(new CastDribble { S = solo, Turn = turn, When = when }, solo.No); } break;
                    case "back": if (CastPlay.Regain(ring, right) is { } back) scene = new CastBack { S = back, By = back.No > 0 ? name(back.No) ?? "" : "", When = when }; break;
                    case "keeper": if (CastKeeperNo() is > 0 and var no && CastPlay.Sweeper(ring, right, no) is { } far) scene = CastHim(new CastKeeper { S = far, When = when }, no); break;
                    case "over": if (_castFeed.Moving && lasts && CastPlay.Over(ring, right) is { } pass) scene = new CastOver { Pass = pass, From = name(pass.From), To = name(pass.To), When = when }; break;
                    case "offside": case "bat": case "miss": case "clutch": case "pull": scene = MakeCastTale(kind, m, ring, right, at, when); break;
                    case "more": if (side.Length == 0 && _castFeed.Moving && lasts && CastPlay.Free(ring, right) is { } free) scene = new CastMore { S = free, When = when }; break;
                }
                if (scene == null) continue;
                if (!_castOn.Contains("best")) scene.Best = scene.Was = "";
                if (fits(scene) && once(kind)) return scene;
            }
            return null;
        }

        private static string CastFoeName(LiveMatch.Detail m, int no) { if ((m.mineHome ? m.aMen : m.hMen) is { } men) foreach (var man in men) if (man?.no == no && !string.IsNullOrEmpty(man.name)) return no + "번 " + CastName(man.name); return "상대 " + no + "번"; }

        // ---- a goal of ours ----

        // Read while the last seconds are still kept. Only when the shot was the scorer's own.
        private void NoteCastGoalShot(GoalPair g)
        {
            var now = DateTime.UtcNow; if (_castGoalScene != null || now < _castNextShot || !_castOn.Contains("hard") && !_castOn.Contains("ghost")) return;
            _castNextShot = now.AddSeconds(.5); int way = _castFeed.Attack; if (way == 0) way = CastMath.NetOf(_castFeed.Ring); if (way == 0) return;   // path-why-v1: in the first minutes the sides are not told apart yet, but the ball lies in the goal we attack
            if (CastPlay.Struck(_castFeed.Ring, way > 0, Environment.TickCount64, 1, 700) is not { } shot || shot.No != g.Scorer.No) return;
            _castGoalScene = new CastHard { Name = CastWho(shot.No), Block = shot.Block, Metres = shot.Metres };
            if (CastPlay.Ghosts(_castFeed.Ring, way > 0, shot) is { } run) { _castGoalRun = new CastGhost { S = run, Name = _castGoalScene.Name }; _castGoalRun.Foes.AddRange(shot.Foes); }
        }

        // One goal, one graphic: of those that are known the one shown least.
        private CastGoal MakeCastGoal(LiveMatch.Detail m)
        {
            var may = new List<CastGoal>(); int no = _goalPair?.Scorer?.No ?? 0;
            if (_castPathWay != null && _castOn.Contains("path")) may.Add(_castPathWay);
            if (_castGoalRun != null && _castOn.Contains("ghost")) may.Add(_castGoalRun);
            if (_castGoalScene is { } hard && _castOn.Contains("hard") && _goalPair is { Kind: GoalPair.GoalKind.Goal })
            {
                hard.Chance = _castChance.Of(Whole(m.mineHome ? m.hs : m.@as)); hard.Mark = CastPlay.Hard(hard.Metres, hard.Block, hard.Chance);
                if (hard.Mark >= 70) may.Add(hard);
            }
            if (_goalPair is { Kind: GoalPair.GoalKind.Goal } && CastBatGoal(m, no) is { } bat) may.Insert(0, bat);   // at last, after the others did not go in
            _castPathWay = null; _castGoalRun = null; _castGoalScene = null; if (may.Count == 0) return null;
            var best = may[0]; foreach (var one in may) if (CastTimes(one.Kind) < CastTimes(best.Kind)) best = one;
            if (best is CastPath path) foreach (var touch in path.Path.Touches) path.Faces.Add(CastFace(CastMan(touch.No)?.name)); else best.Face = CastFace(CastMan(no)?.name);
            if (_castOn.Contains("best")) best.Best = CastStore.TakeMark(CastMan(no)?.name ?? "");   // 24. the record the 정보판 has told of before
            return best;
        }

        // 25. half-time: the best chance of the first half once more, small.
        private CastScene MakeCastHalf(DateTime now)
        {
            if (_castCards && _castCrosses.All.Count >= 5 && (_castReel == null || _castReelShown || !_castOn.Contains("again")) && !IsInFmScorerShowing && Calm(now, _castReelShown ? CalmShort : 4) && MakeCastCross() is { } cross) return cross;   // 44 (on the pitch: CastCrossDue): after the best chance, never both at once
            if (_castReel is not { } reel || _castReelShown || !_castOn.Contains("again") || !Calm(now, 4) || IsInFmScorerShowing) return null;
            _castReelShown = true; _castReel = null; return new CastAgain(reel) { Half = true, Title = "전반 최고 기회", Name = CastWho(reel.No), When = reel.When };
        }

        // ---- 15. the long pass ----

        private CastTail MakeCastTail()
        {
            var ring = _castFeed.Ring;
            if (!CastMath.LongBall(ring, out int from, out int to, out double metres)) return null;
            var first = ring.Back(from); var last = ring.Back(to); var now = ring.Back(0);
            int at = first.Nearest(1, first.BallX, first.BallY, out double mine); first.Nearest(2, first.BallX, first.BallY, out double his);
            if (at < 0 || mine > 3 || his < mine || CastMan(first.No[at]) is not { } man || !CastSeen(last.BallX, last.BallY)) return null;
            int goal = _castFeed.Attack; double gx = goal > 0 ? CastMath.Length : 0;
            bool shot = goal != 0 && Math.Abs(last.BallX - gx) < 6 && Math.Abs(last.BallY - CastMath.Width / 2) < 10;
            var tail = new CastTail { From = CastName(man.name), Metres = (int)Math.Round(metres), High = shot ? 0 : Math.Min(4.5, metres * .1), Shot = shot };
            if (!shot)
            {
                int got = now.Nearest(1, now.BallX, now.BallY, out double ours); now.Nearest(2, now.BallX, now.BallY, out double theirs);   // a pass only when one of ours has it now
                if (got < 0 || ours > 4 || theirs < ours || now.No[got] == first.No[at] || CastMan(now.No[got]) is not { } mate) return null;
                tail.To = CastName(mate.name); tail.ToFace = CastFace(mate.name);
            }
            tail.FromFace = CastFace(man.name);
            for (int i = from; i >= to; i--) tail.Way.Add((ring.Back(i).BallX, ring.Back(i).BallY));
            if (_castOn.Contains("best") && !shot && _castTopTail.Beaten(metres, 1)) (tail.Best, tail.Was) = ("오늘 가장 긴 패스", "전 " + Math.Round(_castTopTail.Before).ToString("0", CultureInfo.InvariantCulture) + "m");
            // A or B by chance, never the same three times in a row. The ribbon needs the card of A; B needs both ends in the picture and a name FM's grass can carry.
            bool lawn = Random.Shared.Next(2) == 0; if (_castTailWas >= 2) lawn = false; else if (_castTailWas <= -2) lawn = true;
            if (tail.Best.Length > 0 || CastLawn.Plain(tail.From) == null || !CastSeen(first.BallX, first.BallY)) lawn = false;
            _castTailWas = lawn ? Math.Max(1, _castTailWas + 1) : Math.Min(-1, _castTailWas - 1); tail.Lawn = lawn;
            return tail;
        }
    }
}
