using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Threading.Tasks;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// GPT-A scorer. Both the envelope and the full model patch the same prebuilt view.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private readonly struct Scorer2Extra
        {
            public readonly IReadOnlyList<int> Form;
            public readonly string Kind;
            public readonly int? VsOpp;
            public readonly int? Streak;
            public readonly string NextMs;
            public readonly string FaceKey;

            public Scorer2Extra(IReadOnlyList<int> form, string kind, int? vsOpp, int? streak, string nextMs, string faceKey)
            {
                Form = form; Kind = kind; VsOpp = vsOpp; Streak = streak; NextMs = nextMs; FaceKey = faceKey;
            }
        }

        private static readonly int[] Scorer2PreviewForm = { 1, 0, 2, 1, 1 };
        private static readonly string[] AllowedGoalKinds = { "헤더", "PK", "프리킥", "중거리", "왼발", "오른발", "리바운드" };

        private static Scorer2Extra ExtractScorer2(FjData fj, bool previewSample)
        {
#if INFM_SCORER2
            if (fj != null)
                return new Scorer2Extra(fj.Form, fj.Kind, fj.VsOpp, fj.Streak, fj.NextMs, fj.FaceKey);
            if (!previewSample) return default;
            return new Scorer2Extra(Scorer2PreviewForm, "오른발", 3, 3, "시즌 10골까지 1골", null);
#else
            // Stub before GPT-73 defines INFM_SCORER2 at merge: live matches return unknown (null) so missing bits hide cleanly;
            // sample values activate ONLY in preview mode ('scorerpreview' word in yagobi-infm.txt).
            if (!previewSample) return default;
            return new Scorer2Extra(Scorer2PreviewForm, "오른발", 3, 3, "시즌 10골까지 1골", fj?.Who);
#endif
        }

        private static bool IsAllowedGoalKind(string kind, out string canonical)
        {
            canonical = "";
            if (string.IsNullOrWhiteSpace(kind)) return false;
            string t = kind.Trim();
            for (int i = 0; i < AllowedGoalKinds.Length; i++)
            {
                if (string.Equals(t, AllowedGoalKinds[i], StringComparison.Ordinal))
                {
                    canonical = AllowedGoalKinds[i];
                    return true;
                }
            }
            return false;
        }

        private const float ScorerBaseW1080 = 430f, ScorerSideX = 14f;
        private static float ScorerCardW => PpPanelScale() < 0.74f
            ? Mathf.Max(PpPx(ScorerBaseW1080), (11.5f / PpPanelScale()) * 36.0f)
            : PpPx(ScorerBaseW1080);

        // Both layouts share the same fixed lifetime from the first visible frame.
        private const double ScorerIncidentWaitMax = 20.0;
        private const double ScorerFjWaitMax = 0.5;
        private DateTime _scorerReplayTick = DateTime.MinValue; private double _scorerReplayHeld;

        private GameObject _scorerObject;
        private PanelSettings _scorerSettings;
        private VisualElement _scorerHolder, _scorerCard;
        private Label _scorerFoldLbl;
        private bool _scorerBuiltThin, _scorerBuilt720;
        private Button _scorerClose, _scorerExpand;
        private bool _scorerLine;
        private bool ScorerHasMover => (_moveOn || _uiThin) && !_moveBroken && _scorerExpand == null;
        private bool ScorerFolded => ScorerHasMover ? _mvScorer.Folded : _scorerLine;
        private Il2CppSystem.Action _scorerCloseHandler;
        private readonly List<object> _scorerHover = new();
        private bool _scorerHot, _scorerLmbWasDown, _scorerDismissAsk;

        private readonly LiveMatch.PlayerSnap[] _scorerMenBuf = new LiveMatch.PlayerSnap[24];
        // FT and substitution avatars use their own, uncropped images. Never
        // publish these scorer-only portraits to the shared artwork cache.
        private readonly Dictionary<string, Texture2D> _scorerFaces = new(StringComparer.OrdinalIgnoreCase);
        // Key on the lazy source, never force a file read here. A null value is a
        // failed decode or upload for this source during this match.
        private readonly Dictionary<Lazy<byte[]>, Texture2D> _scorerPortraitSources = new();
        private readonly List<Texture2D> _scorerOwnedTextures = new();
        private Task<(string Home, string Away, List<(string Name, ArtworkImage Image, ArtworkPixels Pixels, Exception Error)> Results)> _scorerPreloadTask;
        private List<(string Name, ArtworkImage Image, ArtworkPixels Pixels, Exception Error)> _scorerUploadQueue;
        private IEnumerator<(string Piece, string Op)> _scorerSteps;
        private Action _scorerBuildAction;
        private float _scorerBuildWantX, _scorerBuildWantY;
        private int _scorerUploadIndex, _scorerLastMenCount, _scorerHs = -1, _scorerAs = -1;
        private int _scorerGoalPrevOur, _scorerGoalPrevOpp;
        private DateTime _scorerNextPreloadTry = DateTime.MinValue, _scorerNextLook = DateTime.MinValue;
        private DateTime _scorerGoalAt = DateTime.MinValue, _scorerShownAt = DateTime.MinValue, _scorerLogAt = DateTime.MinValue;
        private DateTime _scorerNameAt;
        private double _scorerHold;
        private bool _scorerPreloadDone, _scorerShowing, _scorerPendingGoal, _scorerGoalPen;
        private bool _scorerPreviewMode, _scorerPreviewSparse;
        private string _scorerBuiltPlace, _scorerHomeRaw, _scorerAwayRaw, _scorerActiveName, _scorerActiveFaceKey;
        private string _scorerWaitWho, _scorerWaitAst, _scorerWaitMinRaw, _scorerPreviewKey;
        private FjData _scorerWaitFj;
        private string _scorerFaceAsked;
        private readonly GoalCounts _scorerCounts = new();
        private string _scorerMatchKey;
        private bool _scorerRepair;
        private float _scorerSizeK;
        private Action _scorerDismissAction;
        private Texture2D _scorerBoundFace;
        private float _scorerAppliedX = -1f, _scorerAppliedY = -1f;
        // Main-thread only: ensures club fill behind large white initials has >= 4.5:1 contrast with #FFFFFF
        private static Color ResolveScorerPortraitClubFill(Color raw)
        {
            Color c = new Color(raw.r, raw.g, raw.b, 1f);
            float lum = RelLum(c);
            if (lum < 0.015f) return new Color(0.16f, 0.17f, 0.20f, 1f);
            for (int k = 0; k < 16 && RelLum(c) > 0.175f; k++)
                c = new Color(c.r * 0.88f, c.g * 0.88f, c.b * 0.88f, 1f);
            return c;
        }


        private long _scorerTicks, _scorerTicksMax, _scorerFrames, _scorerUpdates, _scorerShownFrames;
        private double _scorerCreateMs = -1;

        private bool IsInFmScorerShowing => _scorerOn && (_scorerShowing || _scorerResume || _scorerBind != null);

        private InFmLook ResolveScorerWebLook() => PieceStock("scorer") ? InFmLook.MukWeb : PieceLook("scorer");

        // Portrait order, clipping, mover controls and labels are created together.
        // Invalidate just this document, through the normal sliced build queue.
        // Keep the released incident, preload cache and ORIGINAL expiry time.
        private bool _scorerResume;
        private void RefreshScorerLook()
        {
            if (_scorerObject == null && _scorerSteps == null) return;
            bool resume = _scorerResume || _scorerBindResume || (_scorerShowing && !_scorerPreviewMode && !_scorerDismissAsk);
            string closedPreview = _scorerPreviewMode && ((!_scorerShowing && _scorerBind == null) || _scorerDismissAsk) ? _scorerPreviewKey : null;
            DestroyScorerDocument("scorer look", rebind: true);
            _scorerPreviewMode = closedPreview != null;
            _scorerPreviewKey = closedPreview;
            _scorerResume = resume;
            _scorerNextLook = DateTime.MinValue;
        }

        // The transient goal card owns only its document. Keep the top band clear
        // in reference coordinates without reading or attaching to any FM widget.
        private const float ScorerTopInset = 68f;   // snug-v1 (jacob 12-15 "스코어보드 밑까지 붙고"): 4 px under FM's scoreboard
        private float ScorerSafeTop() => Mathf.Max(PpPx(ScorerTopInset), ScorerTopInset / PpPanelScale());
        private void ComputeScorerDefaultPos(out float wantX, out float wantY)
        {
            wantX = _scorerPlace == "tc" ? 0f : ScorerSideX / PpPanelScale();
            wantY = _scorerPlace == "bl" ? PpPx(144f) : ScorerSafeTop();
        }

        private void TickInFmScorer()
        {
            var now = DateTime.UtcNow;
            if (!_scorerOn) { _scorerHs = _scorerAs = -1; _scorerPendingGoal = false; if (_scorerObject != null || _scorerSteps != null || _scorerResume || _scorerOwnedTextures.Count > 0) HideInFmScorer("off"); return; }
            if (!_scorerRecovery.CanRun(Environment.TickCount64)) return;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _scorerFrames++;
                if (_effectClearScorer)
                {
                    _effectClearScorer = false;
                    _scorerWaitWho = _scorerWaitAst = _scorerFaceAsked = null;
                    _scorerWaitFj = null;
                    DismissInFmScorer();
                }
                if (_scorerDismissAsk) { _scorerDismissAsk = false; DismissInFmScorer(); }
                else if (_scorerShowing && (_scorerHot || _scorerLmbWasDown))
                {
                    bool lmbDown = IsDown(VkLButton) && GameHasFocus();
                    if (_scorerHot && _scorerLmbWasDown && !lmbDown) { _scorerHot = _scorerLmbWasDown = false; DismissInFmScorer(); }
                    else _scorerLmbWasDown = lmbDown;
                }

                bool wantPreviewFull = _infmNamed.Contains("scorerpreview");
                bool wantPreviewSparse = !wantPreviewFull && _infmNamed.Contains("scorerpreview-sparse");
                bool wantPreview = wantPreviewFull || wantPreviewSparse;

                var card = LiveMatch.CardNow;
                if (card == null && !wantPreview)
                {
                    if (_scorerBind != null || _scorerPendingGoal) DismissInFmScorer();
                    if (Parked(KickPart.Scorer)) return;
                    if (_scorerObject != null || _scorerSteps != null || _scorerResume || _scorerOwnedTextures.Count > 0) HideInFmScorer("no live match");
                    _scorerHomeRaw = _scorerAwayRaw = _scorerPreviewKey = null; _scorerHs = _scorerAs = -1;
                    _scorerPendingGoal = _scorerPreviewMode = false;
                    return;
                }

                var raw = card ?? ("브래드포드", "입스위치", "1", "0", "34′", "1st", true, "Marshall 34'");
                if (((_moveOn || _uiThin) && !_moveBroken) && _scorerObject != null && _scorerSteps == null)
                    _mvScorer.Tick(this, _scorerMatchKey ?? "", _scorerShowing, _scorerDismissAction ??= DismissInFmScorer);

                if (_open)
                {
                    if (_scorerShowing || _scorerResume || _scorerBind != null) DismissInFmScorer();
                    _scorerPendingGoal = false;
                    if (card != null && now >= _scorerNextLook) { _scorerNextLook = now.AddMilliseconds(250); InspectInFmScorer(now, HoldForSpoiler(now, raw), quiet: true); }
                    return;
                }

                ComputeScorerDefaultPos(out float wantX, out float wantY);
                bool wantThin = _uiThin && !_moveBroken;
                bool want720 = PpPanelScale() < 0.74f;
                if (_scorerObject != null && (_scorerBuiltPlace != _scorerPlace || _scorerBuiltThin != wantThin || _scorerBuilt720 != want720 ||
                    (now >= _scorerNextLook && _scorerSteps == null && Math.Abs(_scorerSizeK - FjScale(InFmCfg.ScaleFactor("scorer"))) > .001f)))
                    DestroyScorerDocument("place/scale changed", rebind: true);
                if (_scorerObject == null || _scorerSteps != null)
                {
                    _scorerBuildWantX = wantX;
                    _scorerBuildWantY = wantY;
                    EnqueueBuild("scorer", _scorerBuildAction ??= BuildInFmScorerQueued, true);
                    return;
                }

                if (!(((_moveOn || _uiThin) && !_moveBroken) && _mvScorer.HasCustomPos))
                {
                    if (Math.Abs(wantY - _scorerAppliedY) > 0.5f || (_scorerPlace != "bl" && _scorerAppliedY < wantY))
                    {
                        _scorerAppliedY = wantY;
                        if (_scorerPlace == "bl") _scorerHolder.style.bottom = wantY; else _scorerHolder.style.top = wantY;
                    }
                    if (_scorerPlace != "tc" && Math.Abs(wantX - _scorerAppliedX) > 0.5f)
                    {
                        _scorerAppliedX = wantX;
                        if (_scorerPlace == "tr") _scorerHolder.style.right = wantX; else _scorerHolder.style.left = wantX;
                    }
                }

                if (wantPreview)
                {
                    string pk = wantPreviewFull ? "full" : "sparse";
                    if (!_scorerShowing && _scorerBind == null && _scorerPreviewMode && _scorerPreviewKey == pk) return; // × stays closed until switched
                    if (!_scorerPreviewMode || _scorerPreviewKey != pk)
                    {
                        DismissInFmScorer();
                        _scorerPreviewMode = true;
                        _scorerPreviewSparse = wantPreviewSparse;
                        _scorerPreviewKey = pk;
                        ShowScorerPreviewSample(raw, wantPreviewSparse);
                    }
                    AdvanceScorerBind(now);
                    PumpScorerFaceUploads();
                    if (!_scorerShowing) return;
                    _scorerShownAt = now; // hold steady while preview word is active
                    if (_scorerCard.style.opacity != 1f) _scorerCard.style.opacity = new StyleFloat(1f);
                    _scorerResume = false;
                    return;
                }
                else if (_scorerPreviewMode)
                {
                    _scorerPreviewMode = false;
                    _scorerPreviewKey = null;
                    DismissInFmScorer();
                }

                if (now >= _scorerNextLook) { _scorerNextLook = now.AddMilliseconds(250); InspectInFmScorer(now, HoldForSpoiler(now, raw), quiet: false); }
                AdvanceScorerBind(now);
                PumpScorerFaceUploads();
                AnimateInFmScorer(now);
            }
            catch (Exception e)
            {
                GoalPanelFailed(true, e);
            }
            finally
            {
                try
                {
                    long spent = Stopwatch.GetTimestamp() - t0;
                    if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.Scorer, spent);
                    _scorerTicks += spent;
                    if (spent > _scorerTicksMax) _scorerTicksMax = spent;
                    LogInFmScorerMinute(now);
                }
                catch (Exception) { }
            }
        }

        private void ShowScorerPreviewSample(
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) raw, bool sparse)
        {
            string sampleWho = LiveHub.LastSeasonData?.Players is { Count: > 0 } pls && !string.IsNullOrWhiteSpace(pls[0]?.Name)
                ? pls[0].Name.Trim() : "Brad Marshall";
            var sampleFj = sparse
                ? new FjData
                {
                    Mid = "preview",
                    T = 34,
                    Who = sampleWho,
                    Tags = new[] { "선제골" },
                    Sea = new FjData.Season { G = 4 }
                }
                : new FjData
                {
                    Mid = "preview",
                    T = 34,
                    Who = sampleWho,
                    Ast = "Bobby Pointon",
                    Tags = new[] { "선제골", "멀티골" },
                    Sea = new FjData.Season { G = 9, Apps = 21 },
                    Lg = new FjData.League { N = 7, Rk = 3, Tie = false },
                    Car = new FjData.Career { G = 48, Rk = 2 },
                    Race = "1위와 2골 차 · 실시간 단독 3위 도약",
                    AstLine = new FjData.Assist { Tdy = 1, Lg = 5, Rk = 2 },
                    Tdy = new FjData.Today { G = 2, Sh = 3, Xg = 0.64, R = 8.2 }
                };
            ShowInFmScorer(sampleWho, sparse ? "" : "Bobby Pointon", "34′", 34, raw, sampleFj);
        }

        private void ResetScorerMatch(string home, string away)
        {
            _scorerMatchKey = OverlayMatchKey;
            _scorerHomeRaw = home; _scorerAwayRaw = away; _scorerHs = _scorerAs = -1;
            _scorerCounts.Clear(); _scorerLastMenCount = _scorerUploadIndex = 0;
            _scorerPendingGoal = _scorerPreloadDone = _scorerGoalPen = false;
            _scorerWaitFj = null; _scorerActiveFaceKey = null;
            _scorerPreloadTask = null; _scorerUploadQueue = null; _scorerNextPreloadTry = DateTime.MinValue;
            _scorerFacesHeld = false; ClearScorerFaces(); DismissInFmScorer();
        }

        private void InspectInFmScorer(DateTime now,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c, bool quiet)
        {
            if (GoalReplay)
            {
                // The old early return made the replay-wait-v2 accumulator unreachable.
                // Pause only the name/bind wait; a visible card still expires on time.
                if (_scorerPendingGoal || (_scorerBind != null && !_scorerShowing))
                {
                    if ((now - _scorerGoalAt).TotalSeconds >= 90)
                    {
                        if (_scorerPendingGoal) SkipScorer();
                        DismissInFmScorer();
                    }
                    else _scorerReplayHeld += Math.Min(0.5, Math.Max(0, (now - _scorerReplayTick).TotalSeconds));
                    _scorerReplayTick = now;
                }
                return;
            }
            if (c.Home != _scorerHomeRaw || c.Away != _scorerAwayRaw) ResetScorerMatch(c.Home, c.Away);
            if (_scorerPreloadTask == null && _scorerUploadQueue == null && now >= _scorerNextPreloadTry)
                TryStartScorerFacePreload(now, c.Home, c.Away, null);

            int hs = Whole(c.Hs), @as = Whole(c.As);
            bool quietNow = quiet || GoalShootout(c.Period, c.Min) || IsHalfTimePeriod(c.Period) || IsFullTimePeriod(c.Period);
            if (quietNow)
            {
                if (_scorerShowing || _scorerResume || _scorerBind != null) DismissInFmScorer();
                _scorerPendingGoal = false;
            }
            if (hs < 0 || @as < 0) return;
            if (_scorerRecovery.NeedsBaseline)
            {
                var live = LiveMatch.MatchNow;
                if (_scorerRecovery.TakeBaseline(hs, @as, Whole(live?.hs), Whole(live?.@as)))
                {
                    _scorerHs = hs; _scorerAs = @as;
                    _scorerCounts.Clear();
                }
                return;
            }
            int ours = c.MineHome ? hs : @as;
            bool rollback = hs < _scorerHs || @as < _scorerAs;
            if (hs != _scorerHs || @as != _scorerAs)
            {
                if (_scorerShowing || _scorerResume || _scorerBind != null) DismissInFmScorer();
                _scorerGoalPrevOur = c.MineHome ? _scorerHs : _scorerAs;
                _scorerGoalPrevOpp = c.MineHome ? _scorerAs : _scorerHs;
                _scorerPendingGoal = !quietNow && !rollback && _scorerGoalPrevOur >= 0 && ours > _scorerGoalPrevOur;
                _scorerHs = hs; _scorerAs = @as; _scorerRepair = false;
                _scorerWaitWho = _scorerWaitAst = _scorerFaceAsked = null;
                _scorerWaitFj = null;
                if (ours < _scorerGoalPrevOur) _scorerCounts.Clear(rollback: true);
                if (_scorerPendingGoal)
                {
                    _scorerBindDate = LiveMatch.MatchNow?.date;
                    _scorerBindHome = c.MineHome;
                    _scorerGoalAt = now; _scorerReplayHeld = 0; _scorerReplayTick = now;
                    _scorerWaitMinRaw = CardMinute(c.Min, c.Period);
                    _scorerCounts.Begin(now, _scorerWaitMinRaw, ours == _scorerGoalPrevOur + 1 && (c.MineHome ? @as : hs) == _scorerGoalPrevOpp);
                    _scorerGoalPen = false;
                }
            }

            // Resume only after the same fixture and released score survive the
            // normal rollback, quiet-period and expiry checks. Never revive a VAR.
            if (_scorerResume)
            {
                _scorerResume = false;
                if (!quietNow && !_scorerPendingGoal && _scorerWaitWho != null &&
                    _scorerWaitWho == _scorerActiveName && (now - _scorerShownAt).TotalSeconds < _scorerHold)
                {
                    var prior = _scorerWaitFj;
                    string min = prior?.Card?.Score?.Min ?? _scorerWaitMinRaw;
                    ShowInFmScorer(_scorerWaitWho, _scorerWaitAst ?? "", min,
                        prior?.T ?? FirstMinuteNumber(min), c, prior, resume: true);
                }
            }

            // A held goal has no public change in individual totals.
            var match = LiveMatch.MatchNow;
            if (match == null || Whole(match.hs) != hs || Whole(match.@as) != @as) return;
            string delta = _scorerCounts.ScorerDelta(ours, _scorerMenBuf, _scorerLastMenCount);
            if (!_scorerPendingGoal && !_scorerShowing && _scorerBind == null)
            {
                if (_scorerCounts.AfterVar && LiveMatch.LastGoalNow(c.MineHome) is { } oldGoal && oldGoal.Count > ours)
                    _scorerCounts.StaleIncident();
                return;
            }
            if ((_scorerRepair || _scorerShowing || _scorerBindResume) &&
                (now - _scorerShownAt).TotalSeconds >= _scorerHold)
            { DismissInFmScorer(); return; }
            if (((_moveOn || _uiThin) && !_moveBroken) && _mvScorer.IsClosed(_scorerMatchKey))
            { _scorerPendingGoal = false; return; }

            // replay-wait-v2 (Fable c33d FIX-1): _scorerGoalAt stays the real sighting time (cap, log key, commentary window);
            //   replay seconds are counted apart and only the 20 s wait subtracts them. Hard cap 90 s from the sighting.
            double since = (now - _scorerGoalAt).TotalSeconds;
            // replay-wait-v1 (PC live-0331: 38′ goal skipped 'no name' with replay=1): FM's record and the player rows stand still while the
            //   user watches a replay, so the 20 s clock only runs outside replays (hard cap 90 s).
            _scorerReplayTick = now;
            double elapsed = since < 90 ? since - _scorerReplayHeld : since;
            if (_scorerPendingGoal && !_scorerRepair && elapsed > ScorerIncidentWaitMax && _scorerWaitWho == null) { SkipScorer(); return; }
            var info = LiveMatch.LastGoalNow(c.MineHome);
            if (info is { } ev && IsMatchFinished(ev.Done, c.Period, c.Min))
            { DismissInFmScorer(); return; }

            var verdict = ResolveGoalVerdict(now, c.MineHome, hs, @as, info, delta, c.Scorers, _scorerCounts);
            if (verdict == null) return;
            string who = verdict.Name.Who;
            var fj = verdict.Feed;
            bool changed = _scorerWaitWho != null && (who == null || !SameScorer(_scorerWaitWho, who));
            bool correctedAssist = verdict.Name.Official && (_scorerWaitAst != verdict.Assist ||
                (_scorerWaitFj != null && fj == null && !string.IsNullOrWhiteSpace(_scorerWaitFj.Card?.Ast?.Name)));
            if (changed || (correctedAssist && !_scorerPendingGoal))
            {
                // Hide ALL former personal data before the first slice for the replacement.
                // Keep the one original read deadline, including while waiting out a dispute.
                bool repair = _scorerRepair || _scorerShowing || _scorerBindResume;
                DismissInFmScorer();
                _scorerRepair = repair;
                _scorerWaitWho = _scorerWaitAst = _scorerFaceAsked = null;
                _scorerWaitFj = null;
                _scorerGoalPen = false;
                _scorerPendingGoal = true;
            }
            if (verdict.Name.OwnGoal)
            {
                DismissInFmScorer();
                _scorerWaitWho = _scorerWaitAst = null;
                _scorerWaitFj = null;
                return;
            }
            if (!_scorerPendingGoal)
            {
                RefreshScorerModel(fj);
                return;
            }
            if (who == null)
            {
                if (!_scorerRepair && elapsed >= ScorerIncidentWaitMax) SkipScorer();
                return;
            }
            if (_scorerWaitWho == null) _scorerNameAt = now;
            _scorerWaitWho = who;
            _scorerWaitAst = verdict.Assist;
            _scorerWaitMinRaw = verdict.OfficialMinute ?? verdict.Minute;
            _scorerWaitFj = fj;

            // Resolve the preloaded texture before either layout becomes visible.
            string key = ScorerFaceKey(fj, who);
            if (!TryLookupCachedScorerFace(key, who, out _))
            {
                if (_scorerPreloadTask == null && _scorerUploadQueue == null && _scorerFaceAsked != key)
                {
                    _scorerFaceAsked = key;
                    TryStartScorerFacePreload(now, c.Home, c.Away, key);
                }
                // photo-cap-v1 (jacob 12-16 '확인 중 너무 오래 · 왼쪽 위 안 나와'): a known name never waits more than 2.5 s for its photo;
                //   the card shows now and the face binds when it lands (late-bind path in TickScorerFace). Never skip a named goal.
                if (!_scorerRepair && elapsed < ScorerIncidentWaitMax && (_scorerPreloadTask != null || _scorerUploadQueue != null) && (now - _scorerNameAt).TotalSeconds < 2.5)
                    return;
            }
            if (!_scorerRepair && fj?.Card == null && (now - _scorerNameAt).TotalSeconds < ScorerFjWaitMax && elapsed < ScorerIncidentWaitMax) return;
            _scorerPendingGoal = false;
            string minute = fj?.Card?.Score?.Min ?? _scorerWaitMinRaw;
            _scorerGoalPen = ScorerMarkedPen(c.Scorers, who, minute);
            ShowInFmScorer(who, _scorerWaitAst ?? "", minute, fj?.T ?? FirstMinuteNumber(minute), c, fj, resume: _scorerRepair);
            _scorerRepair = false;
        }

        // goal-src-v1 (jacob 12-16 'JH는 어케 하나'): per goal, when each FM-side source first gives the scorer (s after our goal sighting).
        private readonly HashSet<string> _goalSrcSeen = new HashSet<string>(); private DateTime _goalSrcFor = DateTime.MinValue;
        private void GoalSrcLog(DateTime at, DateTime now, string src, string name)
        {
            if (_goalSrcFor != at) { _goalSrcFor = at; _goalSrcSeen.Clear(); }
            if (string.IsNullOrWhiteSpace(name) || !_goalSrcSeen.Add(src)) return;
            try { Plugin.L.LogInfo(string.Format(System.Globalization.CultureInfo.InvariantCulture, "[goal-src] {0} '{1}' after {2:0.0} s · replay {3}", src, name.Trim(), (now - at).TotalSeconds, LiveMatch.MatchNow?.replay)); } catch (Exception) { }
        }

        // Fable c33 FIX: a commentary name counts only when it is exactly one of OUR players in the match rows (surname or full name).
        private readonly LiveMatch.PlayerSnap[] _comMenBuf = new LiveMatch.PlayerSnap[24];
        private string ComScorerOurs(DateTime at)
        {
            string raw = ComScorerNear(at); if (string.IsNullOrWhiteSpace(raw)) return null;
            raw = raw.Trim().TrimEnd('.');
            int n = LiveMatch.CopyOurMen(_comMenBuf); string hit = null; int hits = 0;
            for (int i = 0; i < n && i < _comMenBuf.Length; i++)
            {
                string nm = _comMenBuf[i].Name?.Trim(); if (string.IsNullOrEmpty(nm)) continue;
                int sp = nm.LastIndexOf(' '); string last = sp >= 0 ? nm.Substring(sp + 1) : nm;
                if (string.Equals(nm, raw, StringComparison.OrdinalIgnoreCase) || string.Equals(last, raw, StringComparison.OrdinalIgnoreCase)) { hit = nm; hits++; }
            }
            return hits == 1 ? hit : null;
        }

        private void SkipScorer()
        {
            _scorerPendingGoal = false;
            Plugin.L.LogInfo($"[goal-diag card] goal {_scorerWaitMinRaw} · skipped after 20 s ({(_scorerWaitWho == null ? "no name" : "photo pending")})");
            try   // Fable c33 root-cause diag: did the rows / incidents / replay flag move at all?
            {
                int n = LiveMatch.CopyOurMen(_comMenBuf), sum = 0;
                bool complete = n > 0;
                for (int i = 0; i < n; i++)
                {
                    if (!_comMenBuf[i].HasGoals) { complete = false; break; }
                    sum += _comMenBuf[i].Goals;
                }
                string g = complete ? ScoreText(sum) : "—";
                var hg = LiveMatch.LastGoalNow(true); var ag = LiveMatch.LastGoalNow(false); var mm = LiveMatch.MatchNow;
                Plugin.L.LogInfo($"[goal-diag card] why: our rows goals now {g} (rows {n}, last men count {_scorerLastMenCount}) · incidents h {(hg?.Count.ToString() ?? "-")} a {(ag?.Count.ToString() ?? "-")} · score {_scorerHs}-{_scorerAs} · replay '{mm?.replay}' (match read) · flags {LiveHub.Flags}");
            }
            catch (Exception) { }
        }

        private string ScorerFaceKey(FjData fj, string who)
        {
            string key = fj?.Card?.Who?.FaceKey ?? fj?.FaceKey ?? fj?.Who;
            return ScorerNamed(key) ? key.Trim() : who;
        }

        private static bool SameScorer(string a, string b) =>
            string.Equals(a, b, StringComparison.OrdinalIgnoreCase) ||
            string.Equals(ResolveLiveHubFace(a).Key ?? a, ResolveLiveHubFace(b).Key ?? b, StringComparison.OrdinalIgnoreCase);

        private bool ScorerNamed(string s)
        {
            if (string.IsNullOrWhiteSpace(s)) return false;
            s = s.Trim();
            if (s == _scorerHomeRaw || s == _scorerAwayRaw || s.Contains('?') || s.Contains('？') || s.Contains('…') || s.Contains("...") ||
                s.Equals("unknown", StringComparison.OrdinalIgnoreCase) || s is "미상" or "득점자" or "자책골" or "득점자 확인 중" or "N/A" or "null") return false;
            foreach (char ch in s) if (char.IsLetter(ch)) return true;
            return false;
        }

        // Separate baselines: the GOAL band and scorer can each run alone and poll in either order.
        private sealed class GoalCounts
        {
            internal Dictionary<string, int> Goals = new(StringComparer.OrdinalIgnoreCase);
            private Dictionary<string, int> _next = new(StringComparer.OrdinalIgnoreCase);
            internal int Score = -1;
            private bool _needBaseline;
            internal bool AfterVar, AllowText;
            internal string Minute;
            internal DateTime FeedAfter;
            // A fast tick updates the score in place, but only the next full
            // detail replaces the incident lists. Refuse that stale snapshot,
            // never the same name/minute on a freshly received list.
            private WeakReference<LiveMatch.Detail> _voidedSnapshot;

            internal bool Current(string who, string min) =>
                _voidedSnapshot == null || !_voidedSnapshot.TryGetTarget(out var prior) ||
                !ReferenceEquals(prior, LiveMatch.MatchNow);

            internal void StaleIncident()
            {
                if (_voidedSnapshot == null) _voidedSnapshot = new(LiveMatch.MatchNow);
                else _voidedSnapshot.SetTarget(LiveMatch.MatchNow);
            }

            internal void Clear(bool rollback = false)
            {
                Goals.Clear();
                Score = -1;
                AfterVar = _needBaseline = rollback;
                AllowText = false;
                if (rollback) StaleIncident(); else _voidedSnapshot = null;
            }

            internal void Begin(DateTime now, string minute, bool single)
            {
                Minute = minute;
                // Neither an old scorer string nor an early envelope proves a re-awarded goal.
                AllowText = single && !AfterVar;
                FeedAfter = AfterVar ? now : now.AddSeconds(-2);
                if (!AfterVar) _voidedSnapshot = null;
                AfterVar = false;
            }

            internal string ScorerDelta(int ours, LiveMatch.PlayerSnap[] rows, int lastCount)
            {
                if (Score == ours && Goals.Count >= lastCount) return null;
                int count = LiveMatch.CopyOurMen(rows), sum = 0;
                for (int i = 0; i < count; i++)
                {
                    if (!rows[i].HasGoals || rows[i].Goals < 0 || string.IsNullOrWhiteSpace(rows[i].Name)) return null;
                    sum += rows[i].Goals;
                }
                if (count == 0 || sum != ours) return null;

                // At 0 → 1 the complete aligned sum proves every prior count was zero,
                // even if the scorer was a substitute. A VAR needs a fresh aligned baseline.
                bool first = ours == 1 && Score <= 0 && !_needBaseline;
                bool ok = first || Score == ours - 1;
                _next.Clear();
                string found = null;
                for (int i = 0; i < count; i++)
                {
                    var p = rows[i];
                    if (!_next.TryAdd(p.Name.Trim(), p.Goals)) return null;
                    if (p.Goals == 0) continue;
                    if (!Goals.TryGetValue(p.Name.Trim(), out int n) && !first) ok = false;
                    if (p.Goals == n) continue;
                    if (found != null || p.Goals != n + 1) ok = false;
                    found = p.Name;
                }
                (_next, Goals) = (Goals, _next);
                Score = ours;
                _needBaseline = false;
                return ok ? found : null;
            }
        }

        private string NativeScorerName(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return null;
            raw = raw.Trim();
            string name = LiveHub.FullName(raw) ?? raw;
            if (!ScorerNamed(name)) return null;
            if (name.IndexOf(' ') > 2) return name;
            var match = ResolveLiveHubFace(name, out bool ambiguous);
            return ambiguous ? null : match.Key ?? name;
        }

        private static readonly System.Text.RegularExpressions.Regex GoalRowMinute =
            new(@"(?<![\d+:])\d{1,3}(?:\s*\+\s*\d{1,2})?\s*['′\u2019분]?(?![\d+:])");

        // CardNow.Scorers may contain both sides. Use exactly one minute-matched row,
        // and only when its entire name identifies one player among our match rows.
        private string ScorerFromCard(string scorers, GoalCounts counts)
        {
            if (!counts.AllowText || string.IsNullOrWhiteSpace(scorers) || scorers.Length > 2048) return null;
            string found = null;
            foreach (string row in scorers.Split(ScorerSeparators, StringSplitOptions.RemoveEmptyEntries))
            {
                var m = GoalRowMinute.Match(row);
                if (!m.Success || FormatMinute(m.Value.Replace('\u2019', '′')) != counts.Minute) continue;
                if (found != null || m.NextMatch().Success) return null;
                string name = row.Remove(m.Index, m.Length).Trim();
                if (name.EndsWith("(P)", StringComparison.OrdinalIgnoreCase)) name = name.Substring(0, name.Length - 3).Trim();
                if (!ScorerNamed(name) || name.Contains('(') || name.Contains(')') || name.Contains("자책")) return null;
                int count = LiveMatch.CopyOurMen(_scorerMenBuf);
                int sp = name.IndexOf(' ');
                bool initial = sp == 1 || (sp == 2 && name[1] == '.');
                string last = sp < 0 ? name : name.Substring(sp + 1);
                for (int i = 0; i < count; i++)
                {
                    string player = _scorerMenBuf[i].Name?.Trim();
                    if (!ScorerNamed(player)) continue;
                    bool shortName = sp < 0 || (initial && char.ToUpperInvariant(player[0]) == char.ToUpperInvariant(name[0]));
                    if (!string.Equals(player, name, StringComparison.OrdinalIgnoreCase) &&
                        !(shortName && string.Equals(LastPersonToken(player), last, StringComparison.OrdinalIgnoreCase))) continue;
                    if (found != null) return null;
                    found = player;
                }
                if (found == null) return null;
            }
            return NativeScorerName(found);
        }

        private static string LastPersonToken(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return "";
            string s = raw.Trim();
            int sp = s.LastIndexOf(' ');
            return sp >= 0 && sp < s.Length - 1 ? s.Substring(sp + 1).Trim() : s;
        }

        /// <summary>
        /// Resolves a player's ArtworkImage via LiveHub.FaceByName(name). CONTRACT-scorer2's faceKey is the player's name;
        /// also resolves abbreviated match names (e.g. "B. Marshall" / "Marshall") through LiveHub.FullName and squad roster.
        /// </summary>
        private static (string Key, ArtworkImage Image) ResolveLiveHubFace(string name) =>
            ResolveLiveHubFace(name, out _);
        private static (string Key, ArtworkImage Image) ResolveLiveHubFace(string name, out bool ambiguous)
        {
            ambiguous = false;
            if (string.IsNullOrWhiteSpace(name)) return (null, null);
            string trimmed = name.Trim();
            if (LiveHub.FaceByName(trimmed) is { } direct) return (trimmed, direct);

            string full = LiveHub.FullName(trimmed);
            if (!string.IsNullOrWhiteSpace(full) && !string.Equals(full, trimmed, StringComparison.OrdinalIgnoreCase)
                && LiveHub.FaceByName(full) is { } expanded)
                return (full.Trim(), expanded);

            string last = LastPersonToken(trimmed);
            var players = LiveHub.LastSeasonData?.Players;
            if (players != null && last.Length > 0)
            {
                char firstInit = char.ToUpperInvariant(trimmed[0]);
                bool hasInitial = trimmed.IndexOf(' ') > 0 && char.IsLetter(firstInit);
                string bestMatch = null;
                for (int i = 0; i < players.Count; i++)
                {
                    var pl = players[i];
                    if (pl == null || pl.LoanedOut || string.IsNullOrWhiteSpace(pl.Name)) continue;
                    string pName = pl.Name.Trim();
                    if (!string.Equals(LastPersonToken(pName), last, StringComparison.OrdinalIgnoreCase)) continue;
                    if (hasInitial && (trimmed.IndexOf(' ') > 2 || char.ToUpperInvariant(pName[0]) != firstInit)) continue;
                    if (bestMatch != null) { ambiguous = true; return (null, null); }
                    bestMatch = pName;
                }
                if (bestMatch != null) return (bestMatch, LiveHub.FaceByName(bestMatch));
            }
            return (null, null);
        }

        private bool TryLookupCachedScorerFace(string faceKey, string scorerRaw, out Texture2D tex)
        {
            bool Cached(string name, out Texture2D face)
            {
                face = null;
                if (string.IsNullOrWhiteSpace(name)) return false;
                string raw = name.Trim();
                // Do not attach an old surname alias to a corrected goal. Only the
                // roster resolver may expand an abbreviation, and only uniquely.
                var (full, image) = ResolveLiveHubFace(raw, out bool ambiguous);
                if (ambiguous) return false;
                if (image?.Contents != null)
                    return _scorerPortraitSources.TryGetValue(image.Contents, out face) && face != null;
                return _scorerFaces.TryGetValue(full ?? raw, out face) && face != null;
            }
            if (Cached(faceKey, out tex)) return true;
            return scorerRaw != faceKey && Cached(scorerRaw, out tex);
        }

        private void TryStartScorerFacePreload(DateTime now, string home, string away, string extraName)
        {
            int count = LiveMatch.CopyOurMen(_scorerMenBuf);
            if (_scorerPreloadDone && extraName == null && count == _scorerLastMenCount) { _scorerNextPreloadTry = now.AddSeconds(2); return; }
            _scorerLastMenCount = count;
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var sources = new HashSet<Lazy<byte[]>>();
            var requests = new List<(string Name, ArtworkImage Image)>(Math.Max(8, count + 4));

            void AddCandidate(string raw)
            {
                if (string.IsNullOrWhiteSpace(raw)) return;
                var (resolvedKey, img) = ResolveLiveHubFace(raw);
                if (img?.Contents == null || string.IsNullOrEmpty(resolvedKey)) return;
                if (_scorerPortraitSources.ContainsKey(img.Contents) || !seen.Add(resolvedKey) || !sources.Add(img.Contents)) return;
                requests.Add((resolvedKey, img));
            }

            if (extraName != null)
            {
                AddCandidate(extraName);
                if (requests.Count == 0) AddCandidate(_scorerWaitWho);
                if (requests.Count == 0) return;
            }
            else
            {
                // The crest never enters the player alias map.
                if (_scorerCrest == null)
                {
                    var art = LiveHub.LastSeasonData?.Artwork ?? _model?.Artwork ?? _lastShown?.Artwork;
                    if (art?.Crest is { } crest) requests.Add((ScorerCrestKey, crest));
                }
                try   // team-logo-v1: both clubs' logos for the head row (no logo → nothing shown)
                {
                    var art2 = LiveHub.LastSeasonData?.Artwork ?? _model?.Artwork ?? _lastShown?.Artwork; var sd2 = LiveHub.LastSeasonData;
                    if (art2 != null && sd2?.TeamIds != null)
                    {
                        if (_scorerHomeLogo == null && !string.IsNullOrEmpty(home) && sd2.TeamIds.TryGetValue(home, out var hid) && art2.ClubLogo(hid) is { } hl && hl.Bytes != null) requests.Add((ScorerHomeKey, hl));
                        if (_scorerAwayLogo == null && !string.IsNullOrEmpty(away) && sd2.TeamIds.TryGetValue(away, out var aid) && art2.ClubLogo(aid) is { } al && al.Bytes != null) requests.Add((ScorerAwayKey, al));
                    }
                }
                catch (Exception) { }
                for (int i = 0; i < count; i++) AddCandidate(_scorerMenBuf[i].Name);
                var squad = LiveHub.LastSeasonData?.Players;
                if (squad != null)
                    for (int i = 0; i < squad.Count && requests.Count < 28; i++)
                        if (squad[i] is { } pl && !pl.LoanedOut) AddCandidate(pl.Name);
                _scorerNextPreloadTry = now.AddSeconds(_scorerFaces.Count > 0 ? 2 : 1);
                if (requests.Count == 0) return;
                _scorerPreloadDone = true;
            }
            // STRICT THREAD RULE: System.* + SeasonReview.Core ONLY inside Task.Run (zero UnityEngine.* or FM calls).
            try { Plugin.LoadArtworkDecoder(); } catch (Exception) { _scorerPreloadDone = false; return; }
            _scorerPreloadTask = Task.Run(() =>
            {
                var results = new List<(string Name, ArtworkImage Image, ArtworkPixels Pixels, Exception Error)>(requests.Count);
                for (int i = 0; i < requests.Count; i++)
                {
                    var (nm, img) = requests[i];
                    try
                    {
                        using (DiskWrites.Forbid(PanelRead.Reason))
                        {
                            if (img.Bytes == null) throw new InvalidDataException("Face bytes unavailable.");
                            bool logo = nm == ScorerCrestKey || nm == ScorerHomeKey || nm == ScorerAwayKey;
                            var pixels = ArtworkPixels.Decode(img, logo ? 64 : 192);
                            results.Add((nm, img, logo ? pixels : pixels.CropForScorer(), null));
                        }
                    }
                    catch (Exception e) { results.Add((nm, img, null, e.GetBaseException())); }
                }
                return (home, away, results);
            });
        }

        private void PumpScorerFaceUploads()
        {
            if (_scorerPreloadTask != null && _scorerPreloadTask.IsCompleted)
            {
                var task = _scorerPreloadTask; _scorerPreloadTask = null;
                if (!task.IsFaulted && !task.IsCanceled)
                {
                    var batch = task.GetAwaiter().GetResult();
                    if (batch.Home == _scorerHomeRaw && batch.Away == _scorerAwayRaw && batch.Results.Count > 0)
                    { _scorerUploadQueue = batch.Results; _scorerUploadIndex = 0; }
                }
            }
            if (_scorerUploadQueue == null) return;
            if (_scorerUploadIndex >= _scorerUploadQueue.Count) { _scorerUploadQueue = null; return; }
            if (!TryInFmWork(InFmWork.Scorer)) return;
            var item = _scorerUploadQueue[_scorerUploadIndex++];
            bool portrait = item.Name != ScorerCrestKey && item.Name != ScorerHomeKey && item.Name != ScorerAwayKey;
            // Native LoadImage would upload the uncut original again. If the
            // cropped buffer cannot be uploaded, keep the existing initials.
            var tex = UploadPicture(item.Image, item.Pixels, item.Error, allowNativeFallback: !portrait);
            if (portrait) _scorerPortraitSources[item.Image.Contents] = tex;
            if (tex == null) return;
            _scorerOwnedTextures.Add(tex);
            if (item.Name == ScorerHomeKey || item.Name == ScorerAwayKey)
            {
                if (item.Name == ScorerHomeKey) _scorerHomeLogo = tex; else _scorerAwayLogo = tex;
                if (_scorerShowing && _fjView != null) BindScorerTeamLogos();
                return;
            }
            if (item.Name == ScorerCrestKey)
            {
                _scorerCrest = tex;
                if (_scorerShowing && _fjView != null) BindScorerCrest();
                return;
            }
            _scorerFaces[item.Name] = tex;
            try { tex.wrapMode = TextureWrapMode.Clamp; tex.filterMode = FilterMode.Bilinear; }
            catch (Exception) { } // optional sampler interop, the texture is already usable

            if (_scorerShowing && _scorerBoundFace == null && _fjView?.Face != null && TryLookupCachedScorerFace(_scorerActiveFaceKey, _scorerActiveName, out var activeTex))
                ApplyScorerFace(activeTex);
        }

        private void ApplyScorerFace(Texture2D tex)
        {
            _scorerBoundFace = tex;
            if (tex != null) SetPicture(_fjView.Face, tex);
            SetScorerDisplay(_fjView.Face, tex != null);
            SetScorerDisplay(_fjView.Initials, tex == null);
        }

        private void RefreshActiveScorerFace(DateTime now)
        {
            if (_fjView?.Face == null || _fjView.Initials == null) return;
            bool got = TryLookupCachedScorerFace(_scorerActiveFaceKey, _scorerActiveName, out var tex);
            ApplyScorerFace(got ? tex : null);
            if (got) return;
            string queryName = !string.IsNullOrWhiteSpace(_scorerActiveFaceKey) ? _scorerActiveFaceKey : _scorerActiveName;
            if (_scorerPreviewMode && !string.IsNullOrWhiteSpace(queryName) && _scorerPreloadTask == null && _scorerUploadQueue == null)
                TryStartScorerFacePreload(now, _scorerHomeRaw, _scorerAwayRaw, queryName);
        }

        // The small fj envelope can arrive before the complete model. Accept the
        // enrichment only for the same released goal, without restarting its timer.
        private void RefreshScorerModel(FjData next)
        {
            // The resolver already verified the released score, player and generation.
            if (!_scorerShowing || _scorerBind != null || _scorerPreviewMode || next?.Card == null ||
                ReferenceEquals(_scorerWaitFj, next) || !SameScorer(_scorerActiveName, next.Who.Trim()) ||
                (_scorerWaitFj != null && (_scorerWaitFj.T != next.T || _scorerWaitFj.Review != next.Review))) return;
            _scorerWaitFj = next;
            _scorerBind = RefreshScorerSteps(next).GetEnumerator();
        }

        private IEnumerable<int> RefreshScorerSteps(FjData next)
        {
            _scorerActiveFaceKey = ScorerFaceKey(next, _scorerActiveName);
            foreach (int step in BindScorerFj(next.Card, next)) yield return step;
            _fjView.Full = true;
            RefreshActiveScorerFace(DateTime.UtcNow);
            try { Plugin.L.LogInfo(FormattableString.Invariant($"[goal-diag card] filled in place after {(DateTime.UtcNow - _scorerGoalAt).TotalSeconds:0.0} s · sender=v{FjNum(next.Card.V)} plots={_fjView.PlotCount}")); } catch (Exception) { }
            SetScorerFold(ScorerFolded);
        }

        // The goal identity has already been resolved. Never turn a missing player row
        // into one goal in a match where this player could already have scored.
        private int? ConfirmedGoalsToday(bool home, int ours, string name, int? feed)
        {
            if (ours < 1 || string.IsNullOrWhiteSpace(name)) return null;
            if (ours == 1) return 1;
            if (!_scorerPreviewMode && LiveMatch.LastGoalNow(home) is { } current && current.Count == ours &&
                !current.OwnGoal && string.Equals(current.Scorer?.Trim(), name.Trim(), StringComparison.OrdinalIgnoreCase))
            {
                int incidents = LiveMatch.GoalsInMatchBy(home, name);
                if (incidents > 0 && incidents <= ours) return incidents;
            }
            if (feed > 0 && feed <= ours) return feed;
            if (!_scorerPreviewMode && _scorerCounts.Score == ours &&
                _scorerCounts.Goals.TryGetValue(name.Trim(), out int observed) && observed > 0 && observed <= ours)
                return observed;
            return null;
        }

        // With no web model use only the competition confirmed for this fixture.
        // An unscoped table is never a substitute for a cup scoring list.
        private FjCard NativeScorerFj(string who, string assister, string minute, FjData fj,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c)
        {
            int ours = Whole(c.MineHome ? c.Hs : c.As);
            if (ours <= 0 || !ScorerNamed(who)) return null;
            string name = ResolveLiveHubFace(who, out bool ambiguous).Key ?? who.Trim();
            if (ambiguous) return null;
            string ast = ScorerNamed(assister) ? ResolveLiveHubFace(assister, out _).Key ?? assister.Trim() : null;
            if (string.Equals(name, ast, StringComparison.OrdinalIgnoreCase)) ast = null;
            int? today = ConfirmedGoalsToday(c.MineHome, ours, name, fj?.Tdy?.G);
            int? goals = fj?.Sea?.G ?? (LiveHub.SeasonByName(name)?.Goals + today);
            int? assists = fj?.AstLine?.Tdy;
            if (assists <= 0 || assists > ours) assists = null;
            int? totalAst = ast == null ? null : LiveHub.SeasonByName(ast)?.Assists + assists;
            int? appearances = fj?.Sea?.Apps;
            var tiles = new List<FjTile>(3);
            if (goals > 0) tiles.Add(new FjTile { Label = "이번 시즌 전체", Value = FjNum(goals.Value), Unit = "호골", Hl = true,
                Sub = appearances > 0 ? FjNum(appearances.Value) + "경기 출전" :
                    today.HasValue ? "오늘 " + FjNum(today.Value) + "골" : "" });
            else if (today.HasValue) tiles.Add(new FjTile { Label = "이 경기", Value = FjNum(today.Value), Unit = "골", Hl = true });
            var t = fj?.Tdy;
            if (t?.Xg is double xg && double.IsFinite(xg) && xg >= 0)
                tiles.Add(new FjTile { Label = "오늘 기대득점", Value = xg.ToString("0.00", CultureInfo.InvariantCulture), Unit = "xG",
                    Sub = t.Sh is >= 1 and <= 200 && !(t.Sh < today) ? "슈팅 " + FjNum(t.Sh.Value) : "" });
            if (tiles.Count == 0) return null;
            // Load the competition once, only if this goal can use the full card.
            // ast-rank-v1: an unassisted goal ranks the scorer's own league assists (board value, no fake row)
            var rank = LiveHub.ScorerRanks(name, ast ?? name, goals, ast == null ? null : totalAst, c.Home, c.Away, today, ours);
            string last = LastPersonToken(name);
            var tags = new List<FjTag>();
            bool singleGoal = ours == _scorerGoalPrevOur + 1 && _scorerGoalPrevOpp == Whole(c.MineHome ? c.As : c.Hs);
            string situation = !singleGoal ? "" : _scorerGoalPrevOur == 0 && _scorerGoalPrevOpp == 0 ? "선제골"
                : ours == _scorerGoalPrevOpp ? "동점골" : _scorerGoalPrevOur == _scorerGoalPrevOpp ? "앞서가는 골" : "";
            if (situation.Length > 0) tags.Add(new FjTag { T = situation });
            if (goals == 1) tags.Add(new FjTag { T = "시즌 첫 골", B = true });
            else if (FallbackFjStreak(fj, goals) is string streak) tags.Add(new FjTag { T = streak, B = true });

            // In the outer envelope Form stops before today. In the v2 card it includes today.
            int[] form = today > 0 ? new[] { today.Value } : null;
            if (fj?.Form?.Length > 0 && today.HasValue)
            {
                int count = Math.Min(4, fj.Form.Length);
                form = new int[count + 1];
                Array.Copy(fj.Form, fj.Form.Length - count, form, 0, count);
                form[count] = today.Value;
            }
            var polish = FallbackFjPolish(goals, form, situation, minute, null, fj, _scorerGoalPen);
            var line = new List<FjSeg>();
            if (totalAst > 0) line.Add(new FjSeg { T = "시즌 " + FjNum(totalAst.Value) + "도움" });
            return new FjCard {
                V = 2, H = 216 + (ast == null ? 0 : 32) + (polish.Fact == null ? 0 : 56),
                Who = new FjWho { First = name.Substring(0, name.Length - last.Length).TrimEnd(), Last = last.ToUpperInvariant(), FaceKey = name },
                Score = new FjScore { Home = c.Home, Away = c.Away, Hs = Whole(c.Hs), As = Whole(c.As), Min = minute,
                    Side = c.MineHome ? "h" : "a", Comp = rank?.Competition },
                Tiles = tiles, Tags = tags, Rank = rank, Wm = goals, Form = form, Polish = polish,
                Ast = ast == null ? null : new FjAst { Name = ast, Today = assists > 0 ? "오늘 " + FjNum(assists.Value) + "도움" : "", Line = line }
            };
        }

        private void ShowInFmScorer(string scorerRaw, string astRaw, string minRaw, int minNum,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c, FjData fj, bool resume = false)
        {
            _scorerBindResume = resume;
            _scorerBind = BindScorerSteps(scorerRaw, astRaw, minRaw, minNum, c, fj, resume).GetEnumerator();
        }

        // Only one iterator owns the view. New scores, VAR, closing the overlay and
        // document teardown dispose it before another write can touch the old tree.
        private IEnumerator<int> _scorerBind;
        private string _scorerBindDate;
        private bool _scorerBindHome, _scorerBindResume;

        private void CancelScorerBind()
        {
            _scorerBind?.Dispose();
            _scorerBind = null;
            _scorerBindResume = false;
            ResetPlotPreparation();
        }

        private void AdvanceScorerBind(DateTime now)
        {
            if (!_scorerPreviewMode && GoalReplay) return;
            if (_scorerBind == null)
            {
                // While only waiting for a name, leave the existing 250 ms poll
                // alone. A replay must not discard an unbound pending incident.
                var waiting = _scorerWaitFj?.Card?.Graphs;
                if (!_scorerPendingGoal || waiting == null ||
                    (ReferenceEquals(waiting, _fjPrepGraphs) && _fjPrepNext == _fjPrepared.Length) ||
                    string.Equals(LiveMatch.MatchNow?.replay, "True", StringComparison.OrdinalIgnoreCase)) return;
            }
            if (!_scorerPreviewMode)
            {
                // The last released card can keep fading. Do not build its
                // next slice from the new score's individual totals.
                if (InFmStatsHeld) return;
                bool expired = (_scorerBindResume || _scorerShowing)
                    ? (now - _scorerShownAt).TotalSeconds >= _scorerHold
                    : (now - _scorerGoalAt).TotalSeconds >= 90 ||
                      (_scorerWaitWho == null && (now - _scorerGoalAt).TotalSeconds - _scorerReplayHeld > ScorerIncidentWaitMax);
                if (expired || !StillReleasedGoal(now, _scorerBindDate, _scorerHomeRaw, _scorerAwayRaw,
                        _scorerBindHome, _scorerHs, _scorerAs) ||
                    (((_moveOn || _uiThin) && !_moveBroken) && _mvScorer.IsClosed(_scorerMatchKey)))
                {
                    if (expired && _scorerPendingGoal) SkipScorer();
                    DismissInFmScorer();
                    _scorerNextLook = DateTime.MinValue;
                    return;
                }
            }
            if (_scorerBind == null)
            {
                // A score-checked feed can beat the photo queue and FM's incident.
                // Never infer a graph from a different player, fixture or score.
                if (_scorerWaitFj?.Card?.Graphs is { } early)
                    PrepareNextPlot(early, ShowScorerSeason(), requestTurn: true);
                return;
            }
            if (!TryInFmWork(InFmWork.Scorer)) return;
            if (!_scorerBind.MoveNext()) CancelScorerBind();
        }

        private IEnumerable<int> BindScorerSteps(string scorerRaw, string astRaw, string minRaw, int minNum,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c, FjData fj, bool resume)
        {
            bool sample = _scorerPreviewMode && !_scorerPreviewSparse;
            FjCard model = sample ? PreviewScorerFj() : fj?.Card;
            if (model == null && !_scorerPreviewMode)
            {
                model = NativeScorerFj(scorerRaw, astRaw, minRaw, fj, c);
                yield return 0;
            }
            _fjView.Full = model != null;
            _scorerActiveName = scorerRaw;
            _scorerActiveFaceKey = sample ? model.Who.FaceKey : ScorerFaceKey(fj, scorerRaw);
            _scorerHot = _scorerLmbWasDown = _scorerDismissAsk = false;
            _scorerCard.style.opacity = new StyleFloat(1f);
            var shown = model ?? FjNameOnly(scorerRaw, astRaw, minRaw, fj, c.Home, c.Away, c.Hs, c.As, c.MineHome);
            foreach (int step in BindScorerFj(shown, fj)) yield return step;
            // Reject a correction received during hidden slices, even if the other
            // panel consumed it first. Never dispose the iterator from inside MoveNext.
            if (!_scorerPreviewMode)
            {
                var verdict = ResolveGoalVerdict(DateTime.UtcNow, c.MineHome, _scorerHs, _scorerAs,
                    LiveMatch.LastGoalNow(c.MineHome), null, c.Scorers, _scorerCounts);
                if (verdict?.Name.Who == null || !SameScorer(verdict.Name.Who, scorerRaw) ||
                    (verdict.Name.Official && verdict.Assist != _scorerWaitAst))
                {
                    _scorerActiveName = _scorerActiveFaceKey = _scorerWaitWho = _scorerWaitAst = null;
                    _scorerWaitFj = null;
                    _scorerPendingGoal = verdict?.Name.OwnGoal != true;
                    _scorerRepair = resume && _scorerPendingGoal;
                    _scorerNextLook = DateTime.MinValue;
                    yield break;
                }
            }
            var now = DateTime.UtcNow;
            RefreshActiveScorerFace(now);
            if (!resume)
            {
                bool line = false;   // card-full-v1 (jacob wants the full scorer card; GPT 08's one-line start is not the default)
                if (ScorerHasMover) _mvScorer.StartScorerFold(line);
                else _scorerLine = line && _scorerExpand != null;
            }
            bool folded = ScorerFolded;
            SetScorerFold(folded);
            if (!_scorerPreviewMode)
            {
                _goalPresentation.Take(GoalEffectSerial);
                // goal-both-v1 (jacob 12-16 '골이랑 골넣은 선수정보창이랑 동시에'): the GOAL band (centre) keeps running beside the
                //   scorer card (top-left); they never overlap. GPT 08 one-slot dismiss removed; the band ends on its own timer.
            }
            _scorerCard.style.display = DisplayStyle.Flex;
            _scorerShowing = true;
            if (resume) yield break;
            _scorerShownAt = now;
            _scorerHold = GoalPresentation.Hold(true);   // card-full-v1: 12 s for every look (was 5 s outside 방송)
            StartFjIntro(model);
            if (!_scorerPreviewMode)
            {
                // Distinguish an empty sender payload from a renderer fallback in the existing goal log.
                var g = fj?.Card?.Graphs;
                string sender = fj?.Card == null ? fj == null ? "none" : "envelope" : "v" + FjNum(fj.Card.V);
                int plots = model != null && !folded ? _fjView.PlotCount : 0;
                string footer = folded ? "folded" : model == null ? "compact" : plots > 0 ? "graphs" : "fact";
                Plugin.L.LogInfo(FormattableString.Invariant($"[goal-diag card] goal {scorerRaw} {FormatMinute(minRaw)} · name after {(_scorerNameAt - _scorerGoalAt).TotalSeconds:0.##} s · shown at {now:HH:mm:ss.fff}Z · hold {_scorerHold:0.##} s · sender={sender} season={g?.Season?.Length ?? 0} bars={g?.Games?.Count ?? 0} ratings={g?.Ratings?.Length ?? 0} shots={g?.Shots?.ToString(CultureInfo.InvariantCulture) ?? "-"} footer={footer} plots={plots}"));
            }
        }

        private static string ScorerInitials(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return "?";
            string s = raw.Trim();
            char c0 = char.ToUpperInvariant(s[0]);
            if (c0 > 0x2E7F) return c0.ToString();
            int sp = s.LastIndexOf(' ');
            if (sp > 0 && sp < s.Length - 1)
            {
                char c1 = char.ToUpperInvariant(s[sp + 1]);
                if (c1 <= 0x2E7F && char.IsLetter(c1)) return new string(new[] { c0, c1 });
            }
            return c0.ToString();
        }

        private static void SetScorerDisplay(VisualElement el, bool show)
        {
            if (el == null) return;
            var want = show ? DisplayStyle.Flex : DisplayStyle.None;
            if (el.style.display != want) el.style.display = new StyleEnum<DisplayStyle>(want);
        }

        // SPI_GETCLIENTAREAANIMATION is a read of the Windows motion preference.
        // Read once on release, fail closed on unsupported platforms.
        [System.Runtime.InteropServices.DllImport("user32.dll", EntryPoint = "SystemParametersInfoW", ExactSpelling = true)]
        private static extern bool FjReadMotion(uint action, uint parameter, out int enabled, uint flags);

        private void StartFjIntro(FjCard card)
        {
            var v = _fjView;
            if (card == null || _scorerPreviewMode || ScorerFolded) return;
            try { if (!FjReadMotion(0x1042, 0, out int enabled, 0) || enabled == 0) return; }
            catch (Exception) { return; }
            v.From = v.Palette.Ink(FjText);
            v.To = v.Palette.Ink(FjGold);
            var series = card.Graphs?.Season;
            // Only the first goal today can be checked against the last complete fixture.
            if (ShowScorerSeason() && series?.Length >= 2 && card.Wm > 0 && series[^1] == card.Wm &&
                series[^2] == card.Wm - 1 && card.Graphs.Goals == 1)
            {
                bool summary = FjCup(card) || card.Rank?.LeagueScorer(card.Score.Comp) != null;
                var counter = summary ? v.Summary : v.SeasonGoals;
                if (counter == null) return;
                string final = counter.text;
                string unit = summary ? "호 골" : "골";
                string tail = FjCount(card.Wm, unit);
                if (final.EndsWith(tail, StringComparison.Ordinal))
                {
                    v.Counter = counter;
                    v.FinalCount = final;
                    counter.text = final[..^tail.Length] + FjCount(series[^2], unit);
                }
            }
            v.Playing = true;
            AnimateFjIntro(v, 0);
        }

        private static void AnimateFjIntro(ScorerFjView v, double seconds)
        {
            float t = Mathf.Clamp01((float)seconds / .28f);
            var a = v.From; var b = v.To;
            v.Highlight.color = new StyleColor(new Color(a.r + (b.r - a.r) * t,
                a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t, 1f));
            if (v.Meter != null)
            {
                float fraction = Mathf.Clamp01((float)seconds / .2f);
                v.Meter.width = new StyleLength(new Length(v.Target * fraction, LengthUnit.Percent));
                if (fraction >= 1f) v.Meter = null;
            }
            if (seconds >= .095 && !ReferenceEquals(v.Counter, null))
            {
                v.Counter.text = v.FinalCount;
                v.Counter = null;
                v.FinalCount = null;
            }
            if (t >= 1f) v.Playing = false;
        }

        private void AnimateInFmScorer(DateTime now)
        {
            if (!_scorerShowing) return;
            double age = (now - _scorerShownAt).TotalSeconds;
            if (age >= _scorerHold) { DismissInFmScorer(); return; }
            _scorerShownFrames++;
            if (_fjView.Playing) AnimateFjIntro(_fjView, age);
        }

        private void DismissInFmScorer()
        {
            CancelScorerBind();
            _scorerPendingGoal = _scorerRepair = false;
            _scorerBoundFace = null;
            if (_fjView != null)
            {
                _fjView.Playing = false;
                _fjView.Counter = null;
                _fjView.FinalCount = null;
                _fjView.Meter = null;
            }
            _scorerResume = _scorerShowing = false; _scorerActiveName = _scorerActiveFaceKey = null;
            _scorerHot = _scorerLmbWasDown = _scorerDismissAsk = false; _mvScorer.ClearHot();
            if (_scorerCard != null && _scorerCard.style.display != DisplayStyle.None) _scorerCard.style.display = DisplayStyle.None;
        }

        private void BuildInFmScorerQueued()
        {
            try
            {
                // A stale queued callback must not start a second document after the previous slice completed.
                if (!_scorerOn || !_scorerRecovery.CanRun(Environment.TickCount64) ||
                    (_scorerObject != null && _scorerSteps == null)) return;
                if (_scorerObject == null && !PrepareInFmDocument("scorer")) return;
                if (_scorerSteps == null)
                {
                    _scorerCreateMs = 0d;
                    _scorerSteps = BuildInFmScorerSteps(_scorerBuildWantX, _scorerBuildWantY).GetEnumerator();
                }
                if (BuildSlice(ref _scorerSteps, "scorer", nameof(BuildInFmScorerQueued), ref _scorerCreateMs))
                    Plugin.L.LogInfo($"In-FM scorer (lab): built hidden at '{_scorerPlace}' in {_scorerCreateMs:0.0} ms across queue turns (scorer-r7).");
            }
            catch (Exception e)
            {
                if (!_kickRunning || _kickBound) GoalPanelFailed(true, e);
                if (_kickRunning) throw;
            }
        }

        private IEnumerable<(string Piece, string Op)> BuildInFmScorerSteps(float offsetX, float offsetY)
        {
            var (host, root, _) = CreateDocument(OwnName + "InFmScorer", 2.04f, out var own);
            _scorerObject = host; _scorerSettings = own; _scorerBuiltPlace = _scorerPlace;
            if (_scorerPlace != "bl") offsetY = Mathf.Max(offsetY, ScorerSafeTop());
            _scorerAppliedX = offsetX; _scorerAppliedY = offsetY;
            root.pickingMode = PickingMode.Ignore;

            bool is720 = _scorerBuilt720 = PpPanelScale() < 0.74f;
            _scorerBuiltThin = _uiThin && !_moveBroken;
            var look = ResolveScorerWebLook();
            yield return ("scorer", "CreateDocument");

            float minFs = 11.5f / PpPanelScale();
            float tagFs = PpFs(12f, is720, minFs);
            float scaleF = InFmCfg.ScaleFactor("scorer");

            _scorerHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerHolder.style.position = Position.Absolute;
            _scorerHolder.style.alignItems = new StyleEnum<Align>(_scorerPlace == "tc" ? Align.Center : _scorerPlace == "tr" ? Align.FlexEnd : Align.FlexStart);
            if (_scorerPlace == "bl") { _scorerHolder.style.left = offsetX; _scorerHolder.style.bottom = offsetY; }
            else if (_scorerPlace == "tr") { _scorerHolder.style.right = offsetX; _scorerHolder.style.top = offsetY; }
            else if (_scorerPlace == "tc") { _scorerHolder.style.left = 0f; _scorerHolder.style.right = 0f; _scorerHolder.style.top = offsetY; }
            else { _scorerHolder.style.left = offsetX; _scorerHolder.style.top = offsetY; }

            _scorerCard = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerCard.style.display = DisplayStyle.None;
            _scorerCard.style.flexDirection = FlexDirection.Row;
            _scorerCard.style.alignItems = Align.FlexStart;
            _scorerCard.style.flexShrink = 0f;
            foreach (var step in BuildScorerFjSteps(scaleF)) yield return step;
            foreach (var step in MountScorer(root, look, tagFs, offsetX, offsetY)) yield return step;
        }

        private IEnumerable<(string Piece, string Op)> MountScorer(VisualElement root, InFmLook look, float tagFs,
            float offsetX, float offsetY)
        {

            // Absolute transparent grip leaves the score row centred and adds no
            // title bar. The same mover owns drag, fold, hover, close and resize
            // whether the card is detailed, compact or enriched mid-display.
            var grip = _fjView.Grip = new VisualElement { pickingMode = PickingMode.Ignore };
            grip.style.flexDirection = FlexDirection.Row;
            grip.style.alignItems = Align.Center; grip.style.left = grip.style.top = 0f;
            grip.style.paddingLeft = PpPx(12); grip.style.paddingRight = PpPx(8);
            _scorerFoldLbl = GoalLabel("득점", tagFs, look.Text, bold: true);
            _scorerFoldLbl.style.flexShrink = 1f; _scorerFoldLbl.style.minWidth = 0f;
            grip.Add(_scorerFoldLbl);
            var spacer = new VisualElement { pickingMode = PickingMode.Ignore };
            spacer.style.flexGrow = 1f; grip.Add(spacer);
            _scorerCard.Add(grip);
            SetScorerFold(false);
            if ((_moveOn || _uiThin) && !_moveBroken)
            {
                float tk = InFmTextK(), defX = _scorerPlace == "tc" ? CentreX(ScorerFjW * _fjView.K) : offsetX * tk;
                _mvScorer.AttachHeader(this, grip, _scorerHolder, _scorerCard, look,
                    _scorerPlace == "tr", defX, offsetY * tk, ScorerFjW * _fjView.K, SetScorerFold);
            }
            else Try(() => {
                _scorerExpand = BuildScorerCloseButton(look, expand: true); grip.Add(_scorerExpand);
                _scorerClose = BuildScorerCloseButton(look); grip.Add(_scorerClose);
                HoverReveal(_scorerCard, _scorerExpand, _scorerClose);
            });

            _scorerHolder.Add(_scorerCard);
            root.Add(_scorerHolder);
            yield return ("scorer", "BuildFooterAndMount");
        }

        // A single fixed-origin tree. Even the first, name-only bind reserves the last row.
        // This also keeps a bottom-anchored or manually positioned card still on enrichment.
        private sealed class FjSection
        {
            internal VisualElement Box, Canvas;
            internal Label Title, Head;
        }

        private sealed class ScorerFjView
        {
            public float K, FontFloor, HeaderHeight;
            public bool Full;
            public int PlotCount;
            public FjPalette Palette;
            public VisualElement Main, Header, Tab, Grip, Portrait, Face, Crest, HomeLogo, AwayLogo;
            public Label Comp, Minute, Home, Hs, As, Away, Initials, CrestLetter, Pick;
            public Label FullName, Situation, Summary, Detail;
            public VisualElement Metrics, Race, Assist, Hero;
            public Label AstName, AstLine, Gap;
            public readonly (VisualElement Box, Label Cap, Label Value)[] Stats = new (VisualElement, Label, Label)[3];
            public readonly (VisualElement Box, Label Rk, Label Name, Label Value)[] Leaders =
                new (VisualElement, Label, Label, Label)[3];

            public FjSection Season, Games, Attempts, Ratings, Cup, Facts;
            public Label First, Middle, Last;
            public readonly (VisualElement Box, Label Xg, VisualElement Bar, Label Goals)[] GamesCols =
                new (VisualElement, Label, VisualElement, Label)[5];
            public readonly (VisualElement Box, Label Cap, VisualElement Track, VisualElement Fill, Label Value)[] Bars =
                new (VisualElement, Label, VisualElement, VisualElement, Label)[3];
            public readonly Label[] Points = new Label[5];
            public readonly (VisualElement Box, Label Cap, Label Value)[] FactRows = new (VisualElement, Label, Label)[3];
            public VisualElement CupTrack, CupNow;
            public Label Previous, Today, SeasonGoals;
            public readonly VisualElement[] Marks = new VisualElement[15];

            // Cached once per document or bind, never acquired in the frame loop.
            public IStyle Highlight, Meter;
            public Label Counter;
            public string FinalCount;
            public float Target;
            public bool Playing;
            public Color From, To;
        }

        private ScorerFjView _fjView;
        private Texture2D _scorerCrest, _scorerHomeLogo, _scorerAwayLogo;
        private const string ScorerHomeKey = "\0fj-home", ScorerAwayKey = "\0fj-away";
        private const string ScorerCrestKey = "\0fj-crest";
        private const float ScorerFjK = 1.01f, ScorerFjW = 700f;
        private const int FjPlate = 0x161c25, FjLine = 0x39424e, FjCell = 0x1d2531, FjSub = 0x121821;
        private const int FjText = 0xf3f6fa, FjMuted = 0xb7c2d4, FjDim = 0x8593ab, FjGold = 0xffc557;

        private static float FjScale(float scale) => Mathf.Max(PpPx(ScorerFjK) * scale, .90f / PpPanelScale());
        private static Color FjRgb(int rgb, float alpha = 1f) =>
            new Color(((rgb >> 16) & 255) / 255f, ((rgb >> 8) & 255) / 255f, (rgb & 255) / 255f, alpha);

        private static int FjRgb24(Color c) =>
            (Mathf.RoundToInt(c.r * 255f) << 16) | (Mathf.RoundToInt(c.g * 255f) << 8) | Mathf.RoundToInt(c.b * 255f);

        // One palette per document, shared by the static UI, rebound rows and
        // chart textures. Stock keeps the original RGB values without rounding.
        private sealed class FjPalette
        {
            internal readonly InFmLook Look;
            internal readonly bool Stock;

            internal FjPalette(InFmLook look, bool stock) { Look = look; Stock = stock; }

            internal Color Ink(int rgb) => Stock ? FjRgb(rgb) : rgb switch
            {
                FjPlate => Look.Bg,
                FjSub or 0x0a0e15 or 0x101621 => Look.Head,
                FjCell or 0x0b101a or 0x291d08 or 0x122d21 or 0x2a2006 or
                    0x102041 or 0x1f190b or 0x151b27 or 0x123222 => Look.Cell,
                FjLine or 0x263145 or 0x20252e or 0x284250 => Look.Border,
                FjGold or 0x7a5915 => Look.Accent,
                FjText or 0xffffff => Look.Text,
                FjDim or 0x7e8ca3 or 0x2a3550 or 0x5974a6 => Look.Muted,
                FjMuted or 0x2f6bff => Look.Dim,
                0x171102 => Look.Light ? Color.white : Look.Bg,
                0x5fe08f or 0x287648 or 0x9cc8ff or 0x5b9bff or 0x9cc2ff => Look.Assist,
                _ => FjRgb(rgb)
            };

            internal int Packed(int rgb) => Stock ? rgb : FjRgb24(Ink(rgb));
            internal string Hex(int rgb) => Packed(rgb).ToString("X6", CultureInfo.InvariantCulture);
        }

        private static string FjNum(int n) => n.ToString(CultureInfo.InvariantCulture);
        private static string FjXg(double xg) => FjDecimal(xg) + " xG";

        private static void FjPct(VisualElement bar, double pct) =>
            bar.style.width = new StyleLength(new Length(Mathf.Clamp01((float)pct) * 100f, LengthUnit.Percent));

        private static void FjFrameInk(VisualElement el, Color ink) =>
            el.style.borderLeftColor = el.style.borderRightColor = el.style.borderTopColor = el.style.borderBottomColor = new StyleColor(ink);

        private static void FjStretch(VisualElement el, float weight = 1f)
        {
            el.style.flexGrow = weight; el.style.flexShrink = 1f; el.style.minWidth = 0f; el.style.flexBasis = 0f;
        }

        private IEnumerable<(string Piece, string Op)> BuildScorerFjSteps(float scale)
        {
            var v = _fjView = new ScorerFjView { K = FjScale(scale), FontFloor = 11.5f / PpPanelScale() };
            float k = _scorerSizeK = v.K;
            var look = ResolveScorerWebLook();
            bool stock = PieceStock("scorer");
            var palette = v.Palette = new FjPalette(look, stock);
            bool broadcast = look.Id == "bcast", orbit = look.Id == "orbit";
            float chip = broadcast ? 0f : orbit ? 10f : 3f;
            VisualElement Box(VisualElement parent, float w = 0, float h = 0, int bg = -1, bool row = false)
            {
                var el = new VisualElement { pickingMode = PickingMode.Ignore };
                if (w > 0) el.style.width = w * k;
                if (h > 0) el.style.height = h * k;
                if (bg >= 0) el.style.backgroundColor = new StyleColor(palette.Ink(bg));
                el.style.flexShrink = 0f;
                if (row) { el.style.flexDirection = FlexDirection.Row; el.style.alignItems = Align.Center; }
                parent.Add(el);
                return el;
            }
            Label Txt(VisualElement p, string s, float fs, int ink = FjText, float w = 0, float h = 0)
            {
                var l = GoalLabel(s, Mathf.Max(fs * k, v.FontFloor), palette.Ink(ink), true);
                l.style.minWidth = 0f;
                l.style.flexShrink = 0f;
                if (w > 0) l.style.width = w * k;
                if (h > 0) l.style.height = h * k;
                l.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleLeft);
                p.Add(l);
                return l;
            }
            void Frame(VisualElement el, int colour, float radius)
            {
                el.style.borderTopWidth = el.style.borderBottomWidth = el.style.borderLeftWidth = el.style.borderRightWidth = k;
                FjFrameInk(el, palette.Ink(colour)); Round(el, k * radius);
            }
            void Rule(VisualElement el)
            {
                el.style.borderTopWidth = k; el.style.borderTopColor = new StyleColor(palette.Ink(FjLine));
            }
            void At(VisualElement el, float x, float y)
            {
                el.style.position = Position.Absolute; el.style.left = x * k; el.style.top = y * k;
            }
            void Centre(Label l) => l.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            void Right(Label l) => l.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight);
            void PadX(VisualElement el, float amount) { el.style.paddingLeft = el.style.paddingRight = amount * k; }

            FjSection Section(VisualElement parent, float share)
            {
                var part = new FjSection { Box = Box(parent, 0, 84, FjSub) };
                FjStretch(part.Box, share);
                PadX(part.Box, 10);
                part.Box.style.borderLeftWidth = k;
                part.Box.style.borderLeftColor = new StyleColor(palette.Ink(FjLine));
                var row = Box(part.Box, 0, 24, row: true);
                part.Title = Txt(row, "", 13);
                FjStretch(part.Title);
                part.Head = Txt(row, "", 14, FjGold);
                part.Head.style.maxWidth = 158 * k;
                Right(part.Head);
                return part;
            }
            void Divide(VisualElement box)
            {
                box.style.borderLeftWidth = k;
                box.style.borderLeftColor = new StyleColor(palette.Ink(FjLine));
            }

            float clear = Mathf.Max(144 * k, ThinBtnClearRight() + 8 * k);
            float headerH = Mathf.Max(34, ThinBtnClearHeight() / k);
            v.HeaderHeight = headerH * k;
            var main = v.Main = Box(_scorerCard, ScorerFjW, headerH + 174, FjPlate);
            Frame(main, FjLine, stock ? 6 : look.Radius);
            if (_clip) main.style.overflow = _hidden;
            var head = v.Header = Box(main, 698, headerH, 0x0a0e15, true);
            head.style.borderBottomWidth = k;
            head.style.borderBottomColor = new StyleColor(palette.Ink(FjLine));
            var tab = v.Tab = Box(head, 0, headerH - 1, row: true);
            tab.style.width = clear;
            tab.style.borderLeftWidth = 4 * k;
            PadX(tab, 7);
            v.Comp = Txt(tab, "", 13, FjMuted);
            v.Comp.style.flexShrink = 1f;
            v.Minute = Txt(tab, "", 17, FjGold);
            v.Minute.style.marginLeft = 8 * k;
            yield return ("scorer", "FjComp");

            v.Home = Txt(head, "", 14); FjStretch(v.Home); Right(v.Home); PadX(v.Home, 6);
            v.HomeLogo = Box(head, 19, 19);
            var score = Box(head, 0, 24, row: true); PadX(score, 8);
            v.Hs = Txt(score, "", 18);
            var dash = Box(score, 8, 2, FjDim); dash.style.marginLeft = dash.style.marginRight = 6 * k;
            v.As = Txt(score, "", 18);
            v.AwayLogo = Box(head, 19, 19);
            v.Away = Txt(head, "", 14); FjStretch(v.Away); PadX(v.Away, 6);
            Box(head).style.width = clear;
            yield return ("scorer", "FjScore");

            var body = Box(main, 698, 88, FjPlate, true);
            var photo = v.Portrait = Box(body, 84, 88);
            if (_clip) photo.style.overflow = _hidden;
            v.Initials = Txt(photo, "", 32, FjText, 84, 88); At(v.Initials, 0, 0); Centre(v.Initials);
            v.Initials.style.color = new StyleColor(Color.white);
            v.Face = Box(photo, 80, 84); At(v.Face, 2, 4);
            if (orbit) Round(v.Face, 40 * k);
            var badge = Box(photo, 20, 20, 0x0b101a); At(badge, 61, 65); Frame(badge, FjLine, 10);
            v.CrestLetter = Txt(badge, "", 13, FjGold, 18, 18); Centre(v.CrestLetter);
            v.Crest = Box(badge, 16, 16); At(v.Crest, 1, 1);
            v.Pick = Txt(photo, "★", 15, FjGold, 20, 20); At(v.Pick, 3, 3); Centre(v.Pick);
            v.Pick.style.backgroundColor = new StyleColor(palette.Ink(FjCell));
            yield return ("scorer", "FjPortrait");

            // The start and baseline of both text rows are independent of all optional sections.
            var mid = v.Hero = Box(body, 0, 88); FjStretch(mid); PadX(mid, 11);
            var names = Box(mid, 0, 37, row: true);
            v.FullName = Txt(names, "", 25, FjText);
            v.FullName.enableRichText = true;
            v.FullName.style.flexShrink = 1f;
            v.Situation = Txt(names, "", 13, 0x171102, h: 21); Centre(v.Situation);
            PadX(v.Situation, 6);
            v.Situation.style.marginLeft = 8 * k;
            v.Situation.style.backgroundColor = new StyleColor(palette.Ink(FjGold));
            Round(v.Situation, chip * k);
            v.Summary = Txt(mid, "", 17, FjGold, h: 25);
            v.Summary.enableRichText = true;
            v.Highlight = v.Summary.style;
            v.Detail = Txt(mid, "", 13, FjMuted, h: 22);
            yield return ("scorer", "FjNames");

            // A late assist can expand here without pushing the portrait sideways.
            v.Assist = Box(body, 195, 88, FjCell, true); Divide(v.Assist);
            Centre(Txt(v.Assist, "←", 21, FjGold, 33));
            var ast = Box(v.Assist, 156, 58);
            v.AstLine = Txt(ast, "", 13, FjMuted, h: 23);
            v.AstName = Txt(ast, "", 20, FjText, h: 30);
            v.Metrics = Box(body, 314, 88, FjCell, true);
            for (int i = 0; i < v.Stats.Length; ++i)
            {
                var stat = Box(v.Metrics, 0, 56); FjStretch(stat); Divide(stat);
                var cap = Txt(stat, "", 13, FjMuted, h: 23); Centre(cap);
                var val = Txt(stat, "", 19, FjText, h: 30); Centre(val);
                v.Stats[i] = (stat, cap, val);
            }
            yield return ("scorer", "FjMetrics");

            v.Race = Box(body, 286, 88, FjCell); PadX(v.Race, 9); Divide(v.Race);
            var leaders = Box(v.Race, 0, 24, row: true);
            FjStretch(Txt(leaders, "리그 득점 · 최근 집계", 13));
            v.Gap = Txt(leaders, "", 13, FjGold); Right(v.Gap);
            for (int i = 0; i < v.Leaders.Length; ++i)
            {
                var line = Box(v.Race, 0, 20, row: true); PadX(line, 4);
                var place = Txt(line, "", 13, FjMuted, 70);
                var name = Txt(line, "", 13); FjStretch(name);
                var value = Txt(line, "", 13, FjText, 50); Right(value);
                v.Leaders[i] = (line, place, name, value);
            }
            yield return ("scorer", "FjRace");

            var lower = Box(main, 698, 84, FjSub, true); Rule(lower);
            var season = v.Season = Section(lower, .89f);
            season.Canvas = Box(season.Box, 0, 36);
            var axis = Box(season.Box, 0, 20, row: true);
            v.First = Txt(axis, "첫 경기", 13, FjMuted); FjStretch(v.First);
            v.Middle = Txt(axis, "", 13, FjMuted); FjStretch(v.Middle); Centre(v.Middle);
            v.Last = Txt(axis, "오늘", 13, FjGold); FjStretch(v.Last); Right(v.Last);
            yield return ("scorer", "FjSeason");

            var games = v.Games = Section(lower, 1.22f);
            var cols = Box(games.Box, 0, 56, row: true);
            for (int i = 0; i < v.GamesCols.Length; i++)
            {
                var col = Box(cols, 0, 56); FjStretch(col);
                col.style.alignItems = Align.Center;
                col.style.justifyContent = Justify.FlexEnd;
                var xg = Txt(col, "", 13, FjMuted, h: 18); Centre(xg);
                var bar = Box(col, 21, 1, 0x9cc2ff);
                var goals = Txt(col, "", 13, FjText, h: 19); Centre(goals);
                v.GamesCols[i] = (col, xg, bar, goals);
                if ((i & 1) != 0) yield return ("scorer", "FjGames");
            }
            var attempts = v.Attempts = Section(lower, 1.04f);
            for (int i = 0; i < v.Bars.Length; i++)
            {
                var line = Box(attempts.Box, 0, 19, row: true);
                var cap = Txt(line, "", 13, FjMuted, 73);
                var track = Box(line, 0, 8, 0x2a3550); FjStretch(track);
                var fill = Box(track, 0, 8, 0x9cc2ff);
                var value = Txt(line, "", 13, FjText, 55); Right(value);
                v.Bars[i] = (line, cap, track, fill, value);
                yield return ("scorer", "FjAttempts");
            }
            var ratings = v.Ratings = Section(lower, .96f);
            ratings.Canvas = Box(ratings.Box, 0, 36);
            var points = Box(ratings.Box, 0, 20, row: true);
            for (int i = 0; i < v.Points.Length; ++i)
            {
                var pt = v.Points[i] = Txt(points, "", 13, FjMuted); Centre(pt); FjStretch(pt);
            }
            yield return ("scorer", "FjRatings");

            var cup = v.Cup = Section(lower, 1.04f);
            cup.Box.style.paddingTop = 1 * k;
            v.CupTrack = Box(cup.Box, 0, 12, 0x9cc2ff);
            v.CupTrack.style.alignItems = Align.FlexEnd;
            v.CupTrack.style.marginTop = v.CupTrack.style.marginBottom = 7 * k;
            v.CupNow = Box(v.CupTrack, 0, 12, FjGold);
            for (int i = 0; i < v.Marks.Length; i++)
            {
                var mark = v.Marks[i] = Box(v.CupTrack, 3, 12, FjSub);
                mark.style.position = Position.Absolute;
                mark.style.top = 0;
                mark.style.marginLeft = -1.5f * k;
                if (i % 5 == 4) yield return ("scorer", "FjCupMarks");
            }
            var keys = Box(cup.Box, 0, 22, row: true);
            v.Previous = Txt(keys, "", 13, FjMuted); FjStretch(v.Previous);
            v.Today = Txt(keys, "", 13, FjGold); Right(v.Today);
            yield return ("scorer", "FjCup");

            var facts = v.Facts = Section(lower, .96f);
            for (int i = 0; i < v.FactRows.Length; ++i)
            {
                var line = Box(facts.Box, 0, 19, row: true);
                var cap = Txt(line, "", 13, FjMuted); FjStretch(cap);
                var value = Txt(line, "", 14); Right(value);
                v.FactRows[i] = (line, cap, value);
            }
            yield return ("scorer", "FjFacts");
        }

        private static string FallbackFjStreak(FjData source, int? goals) =>
            goals > 1 && source?.Streak >= 2 && source.Streak <= (source.Car?.G ?? goals)
                ? FjNum(source.Streak.Value) + "경기 연속" : null;

        // Only needed for a local snapshot or a sender predating the shared Polish section.
        // A short form array is evidence for those appearances, not for a club career total.
        private static FjPolish FallbackFjPolish(int? goals, int[] form, string meaning, string minute,
            FjGraphs graphs, FjData source = null, bool penalty = false)
        {
            string lead = null, gold = null;
            if (form?.Length is >= 1 and <= 5 && !Array.Exists(form, n => n < 0 || n > 200))
            {
                int total = 0;
                foreach (int g in form) total += g;
                lead = "최근 " + FjNum(form.Length) + "경기";
                gold = FjNum(total) + "골";
            }
            if (source?.Sea?.Apps is int played && played > (form?.Length ?? 0) && played <= 5 &&
                goals > 0 && goals == source.Sea.G)
            {
                // In the first five appearances the official season totals cover the whole window.
                lead = "최근 " + FjNum(played) + "경기";
                gold = FjNum(goals.Value) + "골";
            }
            string kind = penalty ? "PK" : source?.Kind == "리바운드" ? null : source?.Kind;
            string state = meaning switch
            {
                "동점골" or "동점" => string.IsNullOrWhiteSpace(minute) ? "동점골" : minute.Trim().TrimEnd('′', '\'') + "′ 동점",
                "역전골" or "선제골" or "결승골" or "앞서가는 골" or "추격골" or "달아나는 골" => meaning,
                _ => null
            };
            if (FallbackFjStreak(source, goals) is string streak) state = streak + " 골";
            string detail = kind == null ? state : state == null ? kind : kind + " · " + state;
            string title = goals > 0 ? "시즌 " + FjNum(goals.Value) + "호 골" : null;
            FjFact fact = null;
            if (title != null && graphs?.HasHistory != true && graphs?.HasFacts != true)
            {
                int? apps = source?.Sea?.Apps, career = source?.Car?.G;
                bool hasCareer = career >= goals;
                double? xg = graphs?.Xg ?? source?.Tdy?.Xg;
                int? shots = graphs?.Shots ?? source?.Tdy?.Sh;
                fact = new FjFact
                {
                    Title = title,
                    Sub = apps > 0 ? FjNum(apps.Value) + "경기 출전" : null,
                    Label = hasCareer ? "통산 골" : "시즌 골",
                    Value = FjNum(hasCareer ? career.Value : goals.Value),
                    Xg = xg is >= 0 and <= 200 ? xg.Value.ToString("0.00", CultureInfo.InvariantCulture) : null,
                    Shots = shots is >= 1 and <= 200 && !(shots < source?.Tdy?.G) ? FjNum(shots.Value) : null
                };
            }
            return new FjPolish { Title = title, Detail = detail, FormLead = lead, FormGold = gold, Fact = fact };
        }

        private static bool ShowScorerSeason() => !InFmCfg.HasJson || InFmCfg.GetBool("scorer", "season", true);

        private static float FjHeaderEm(string text)
        {
            float em = 0;
            foreach (char ch in text) em += ch == ' ' ? .4f : ch < 128 ? .75f : 1.04f;
            return em;
        }

        // The envelope may arrive alone. Use the already released header and identity
        // with the SAME labels, portrait, grip and row heights as the full model.
        private static FjCard FjNameOnly(string name, string ast, string minute, FjData source,
            string home, string away, string hs, string awayScore, bool mineHome)
        {
            name = (name ?? "").Trim();
            string last = LastPersonToken(name);
            return new FjCard {
                Score = new FjScore { Home = home, Away = away, Hs = Whole(hs), As = Whole(awayScore),
                    Side = mineHome ? "h" : "a", Min = minute },
                Who = new FjWho { First = name[..(name.Length - last.Length)].TrimEnd(), Last = last.ToUpperInvariant() },
                Wm = source?.Sea?.G,
                Ast = string.IsNullOrWhiteSpace(ast) ? null : new FjAst { Name = ast },
                Tags = source?.Tags?.Count > 0 ? new List<FjTag> { new FjTag { T = source.Tags[0] } } : null
            };
        }

        private static string FjCount(int? number, string unit) =>
            number is >= 0 ? FjNum(number.Value) + unit : "—";
        private static string FjDecimal(double n, string format = "0.00") =>
            Math.Round((decimal)n, format == "0.0" ? 1 : 2, MidpointRounding.AwayFromZero).ToString(format, CultureInfo.InvariantCulture);

        private static bool FjCup(FjCard c) =>
            c.Rank?.IsCup(c.Score.Comp) ?? FjRank.IsCupKey(FjRank.CompetitionKey(c.Score.Comp));

        private static string FjClub(string team)
        {
            if (string.IsNullOrWhiteSpace(team)) return "—";
            var code = FjRank.ClubCode(team);
            return FjHeaderEm(team) > 9 && code.Length > 0 ? code : ShortClub(team);
        }

        private static string FjFitPerson(string name, float em)
        {
            if (string.IsNullOrWhiteSpace(name)) return "—";
            name = name.Trim();
            if (FjHeaderEm(name) <= em) return name;
            string last = LastPersonToken(name);
            if (last.Length == name.Length) return last;
            var shortName = name[0] + ". " + last;
            return FjHeaderEm(shortName) <= em ? shortName : last;
        }

        private void BindFjIdentity(FjCard card, bool season)
        {
            var v = _fjView;
            var p = v.Palette;
            var s = card.Score;
            bool away = s.Side == "a";
            Color club = card.Col?.Length == 7 && card.Col[0] == '#' &&
                int.TryParse(card.Col[1..], NumberStyles.HexNumber, CultureInfo.InvariantCulture, out int rgb)
                ? FjRgb(rgb) : p.Look.ResolveClubEdge(TryGetOurClubColor());
            club.a = 1f;
            v.Tab.style.borderLeftColor = new StyleColor(club);
            Color fill = ResolveScorerPortraitClubFill(club);
            v.Portrait.style.backgroundColor = new StyleColor(fill);
            v.Hero.style.backgroundColor = new StyleColor(p.Stock && FjCup(card)
                ? new Color(fill.r * .72f, fill.g * .72f, fill.b * .72f, 1f) : p.Ink(FjPlate));
            string minute = (s.Min ?? "").Trim().TrimEnd('′', '\'').TrimEnd();
            v.Minute.text = string.IsNullOrEmpty(minute) || minute == "-" ? "—" : minute + "′";
            v.Comp.text = FjRank.ShortCompetition(s.Comp) ?? "경기";
            v.Home.text = FjClub(s.Home);
            v.Away.text = FjClub(s.Away);
            v.Hs.text = FjCount(s.Hs, ""); v.As.text = FjCount(s.As, "");
            v.Home.style.color = new StyleColor(p.Ink(away ? FjMuted : FjText));
            v.Away.style.color = new StyleColor(p.Ink(away ? FjText : FjMuted));
            v.Hs.style.color = new StyleColor(p.Ink(away ? FjText : FjGold));
            v.As.style.color = new StyleColor(p.Ink(away ? FjGold : FjText));
            BindScorerTeamLogos();
            v.CrestLetter.text = PpCrestLetter((away ? s.Away : s.Home) ?? "");
            BindScorerCrest();
            if (!_scorerShowing)
            {
                // Fixed name budget, even if an assist or a table arrives later.
                static string Plain(string t) => (t ?? "").Replace('<', '‹').Replace('>', '›');
                string first = Plain(card.Who.First).Trim(), last = Plain(card.Who.Last).Trim();
                if (FjHeaderEm(first) * 16 + FjHeaderEm(last) * 25 > 225 && first.Length > 1)
                    first = first[0] + ".";
                if (FjHeaderEm(first) * 16 + FjHeaderEm(last) * 25 > 234) first = "";
                v.FullName.text = (first.Length > 0 ? "<size=64%><color=#" + p.Hex(FjMuted) + ">" +
                    first + "</color></size> " : "") + last;
                v.Initials.text = ScorerInitials(_scorerActiveFaceKey ?? _scorerActiveName ?? last);
                _scorerFoldLbl.text = "득점 · " + v.Minute.text + " " + last;
            }
            SetScorerDisplay(v.Pick, card.Who.Pick);
            var tag = card.Tags?.Find(t => t?.B == false && !string.IsNullOrWhiteSpace(t.T))?.T ??
                card.Tags?.Find(t => !string.IsNullOrWhiteSpace(t?.T))?.T;
            if ((!season && tag?.Contains("시즌") == true) || tag?.Contains("리그") == true ||
                FjHeaderEm(tag ?? "") > 7 || FjHeaderEm(card.Who.Last ?? "") * 25 + FjHeaderEm(tag ?? "") * 13 > 219)
                tag = null;
            v.Situation.text = tag ?? "";
            SetScorerDisplay(v.Situation, !string.IsNullOrWhiteSpace(tag));
            _scorerUpdates++;
        }

        private static int? FjValue(string text, string suffix)
        {
            if (string.IsNullOrEmpty(text) || !text.EndsWith(suffix, StringComparison.Ordinal)) return null;
            return int.TryParse(text.AsSpan(0, text.Length - suffix.Length), NumberStyles.None,
                CultureInfo.InvariantCulture, out int n) ? n : null;
        }

        private static string FjAssistText(FjAst ast, bool season)
        {
            if (season && ast?.Line?.Count > 0)
            {
                string line = string.Concat(ast.Line.ConvertAll(x => x.T)).Trim();
                if (line.StartsWith("시즌 ", StringComparison.Ordinal) && FjValue(line[3..], "도움") > 0)
                    return "도움 · " + line;
            }
            string now = ast?.Today?.Trim();
            return now?.StartsWith("오늘 ", StringComparison.Ordinal) == true && FjValue(now[3..], "도움") > 0
                ? "도움 · " + now : "도움";
        }

        private static int? FjTodayGoals(FjCard card, FjData source)
        {
            int ours = card.Score.Side == "a" ? card.Score.As : card.Score.Hs;
            int? n = card.Graphs?.Goals;
            if (!n.HasValue && card.Rank?.MatchesCompetition(card.Score.Comp) == true)
                n = FjValue(card.Rank.Facts?.Find(f => f.Label == "오늘 개인 득점")?.Value, "골");
            if (!n.HasValue && card.V == 2 && card.Form?.Length > 0) n = card.Form[^1];
            n ??= source?.Tdy?.G;
            return n > 0 && n <= ours ? n : null;
        }

        private static string FjPosition(FjRankRow row) =>
            (row.Rk[0] == '=' ? "공동 " : "") + FjNum(FjRank.PositionOf(row)) + "위";

        private void BindFjLeague(FjRank rank, FjRankRow me)
        {
            var v = _fjView;
            var rows = rank.G;
            int gap = rows[0].V - me.V;
            v.Gap.text = gap > 0 && FjRank.PositionOf(me) > 1 ? "선두와 " + FjNum(gap) + "골 차" : FjPosition(me);
            // Preserve supplied tie marks. When the personal row is fourth, use the last
            // slot for it instead of inventing rank 3 or losing the league leader.
            int count = 0;
            bool included = false;
            foreach (var row in rows)
            {
                if (FjRank.PositionOf(row) == 0 || string.IsNullOrWhiteSpace(row.N)) continue;
                var item = count == 2 && !included ? me : row;
                included |= item.Me;
                var line = v.Leaders[count++];
                SetScorerDisplay(line.Box, true);
                line.Rk.text = FjPosition(item);
                string person = LastPersonToken(item.N);
                // Fable c38 S-4: never a rank row without a name; cut a long surname with '…'
                if (FjHeaderEm(person) > 10) { while (person.Length > 2 && FjHeaderEm(person + "…") > 10) person = person[..^1]; person = person.TrimEnd('-', ' ') + "…"; }
                line.Name.text = person;
                line.Value.text = FjCount(item.V, "골");
                var p = v.Palette;
                line.Box.style.backgroundColor = new StyleColor(p.Ink(item.Me ? FjPlate : FjCell));
                line.Rk.style.color = line.Value.style.color = new StyleColor(p.Ink(item.Me ? FjGold : FjMuted));
                if (count == v.Leaders.Length) break;
            }
            for (; count < v.Leaders.Length; count++) SetScorerDisplay(v.Leaders[count].Box, false);
        }

        private void BindFjHero(FjCard card, FjData source, bool cup, FjRankRow me, bool season)
        {
            var v = _fjView;
            var g = card.Graphs;
            bool race = me != null;
            string ast = card.Ast?.Name?.Trim();
            bool assist = !string.IsNullOrWhiteSpace(ast);
            var all = card.Tiles?.Find(t => t.Label == "이번 시즌 전체");
            int? wm = season ? card.Wm ?? FjValue(all?.Value, "") ?? source?.Sea?.G : null;
            int? apps = season ? FjValue(all?.Sub, "경기 출전") ?? FjValue(all?.Sub, "경기") ?? source?.Sea?.Apps : null;
            string team = season ? card.Tiles?.Find(t => t.Label == "팀 득점 순위")?.Value : null;
            int? today = FjTodayGoals(card, source);
            int? shots = g?.Shots ?? FjValue(card.Polish?.Fact?.Shots, "");
            if (g == null && source?.Tdy?.Sh is >= 0 and <= 200) shots ??= source.Tdy.Sh;
            // Only our own fixed copy and validated counts enter the rich text label.
            string ink = v.Palette.Hex(FjText);
            string TextPart(string copy) => "<color=#" + ink + ">" + copy + "</color>";
            string tally = wm > 0 ? TextPart("시즌 " + (cup && apps > 0 ? FjNum(apps.Value) + "경기 · " : "")) + FjNum(wm.Value) + "호 골" : "";
            string now = today.HasValue ? "오늘 " + FjCount(today, "골") : "";
            v.Summary.text = !cup && !race && shots > 0 && shots >= today ? TextPart("오늘 슈팅 ") + FjNum(shots.Value) + "회" + TextPart("로 ") + FjCount(today, "골")
                : race && now.Length > 0 && tally.Length > 0 ? TextPart("오늘 ") + FjCount(today, "골") + TextPart(" · ") + tally
                : !cup && now.Length > 0 ? now : tally.Length > 0 ? tally : now.Length > 0 ? now : "득점";
            v.Summary.style.color = new StyleColor(v.Palette.Ink(FjGold));

            // A cup assist gets a large dedicated column. League assists use the
            // third line so they never compete for width with three league rows.
            SetScorerDisplay(v.Assist, cup && assist);
            if (cup && assist)
            {
                v.AstName.text = FjFitPerson(ast, 7.5f);
                v.AstLine.text = FjAssistText(card.Ast, season);
            }
            string detail = "";
            // ast-rank-v1 (jacob 12-16 '어시순위는 안나오나'): league assist rank of the assister, or of the scorer when unassisted
            var ar = card.Rank?.A?.Find(r => r.As);
            int arPos = ar == null ? 0 : FjRank.PositionOf(ar);
            string arRank = arPos > 0 ? (ar.Rk[0] == '=' ? "공동 " : "") + FjNum(arPos) + "위" : "";
            string arLg = cup ? "대회" : "리그";
            if (assist && !cup)
            {
                detail = "도움  " + FjFitPerson(ast, 10);
                string caption = FjAssistText(card.Ast, season);
                string withRank = arRank.Length > 0 ? " · " + arLg + " " + arRank : "";
                if (caption.Length > 5 && FjHeaderEm(detail + caption[2..] + withRank) < 19) detail += caption[2..] + withRank;
                else if (withRank.Length > 0 && FjHeaderEm(detail + withRank) < 19) detail += withRank;   // jacob asked for the rank: it beats the season count
                else if (caption.Length > 5 && FjHeaderEm(detail + caption) < 19) detail += caption[2..];
            }
            else if (!assist && !cup && arRank.Length > 0 && ar.V > 0)
            {
                detail = arLg + " 도움 " + arRank + " (" + FjNum(ar.V) + "도움)";
                if (race && shots.HasValue) detail += "  ·  슈팅 " + FjCount(shots, "회");
            }
            else if (race)
            {
                if (shots.HasValue) detail = "슈팅 " + FjCount(shots, "회");
                if (g?.OnTarget is int on) detail += (detail == "" ? "" : "  ·  ") + "유효 " + FjCount(on, "회");
                if (!string.IsNullOrWhiteSpace(team)) detail += (detail == "" ? "" : "  ·  ") + "팀 득점 " + team;
            }
            else if (cup && now.Length > 0 && tally.Length > 0) detail = now;
            if (detail == "" && !v.Full && card.V == 0 && IsAllowedGoalKind(ExtractScorer2(source, false).Kind, out string kind))
                detail = kind;
            v.Detail.text = detail;
            v.Detail.style.fontSize = Mathf.Max(v.FontFloor, v.K * (assist && !cup ? 15f : 13f));
            v.Detail.style.color = new StyleColor(v.Palette.Ink(assist && !cup ? FjText : FjMuted));
            SetScorerDisplay(v.Race, race);
            SetScorerDisplay(v.Metrics, !race);
            if (race)
            {
                BindFjLeague(card.Rank, me);
                return;
            }
            int used = 0;
            v.SeasonGoals = null;
            void Metric(string caption, string value, bool highlight = false)
            {
                var cell = v.Stats[used++];
                cell.Cap.text = caption;
                cell.Value.text = value;
                cell.Value.style.color = new StyleColor(v.Palette.Ink(highlight ? FjGold : FjText));
                cell.Value.style.fontSize = Mathf.Max(v.FontFloor, v.K * (FjHeaderEm(value) > 4.9f ? 15f : 19f));
                SetScorerDisplay(cell.Box, true);
            }
            if (cup)
                Metric("오늘 평점", g?.Rate is > 0 and <= 10 ? FjDecimal(g.Rate.Value, "0.0") : "—", true);
            else
            {
                if (season)
                {
                    if (apps > 0) Metric("시즌 출전", FjCount(apps, "경기"));
                    v.SeasonGoals = v.Stats[used].Value;
                    Metric("시즌 득점", wm > 0 ? FjCount(wm, "골") : "—", true);
                    Metric("팀 득점 순위", string.IsNullOrWhiteSpace(team) ? "—" : team);
                }
                else if (g?.Rate is > 0 and <= 10) Metric("오늘 평점", FjDecimal(g.Rate.Value, "0.0"), true);
            }
            for (int i = used; i < v.Stats.Length; ++i) SetScorerDisplay(v.Stats[i].Box, false);
            v.Metrics.style.width = (used == 0 ? 0f : used == 1 ? 134f : 314f) * v.K;
        }

        private static void FjCaption(FjSection section, string title, string value)
        {
            section.Title.text = title;
            section.Head.text = value;
        }

        private void BindFjBar(int index, string label, string text, double? ratio, bool now, bool pair)
        {
            var v = _fjView;
            var row = v.Bars[index];
            SetScorerDisplay(row.Box, true);
            row.Box.style.height = (pair ? 26 : 19) * v.K;
            row.Cap.text = label;
            row.Value.text = text;
            row.Cap.style.color = new StyleColor(v.Palette.Ink(now ? FjGold : FjMuted));
            row.Value.style.color = new StyleColor(v.Palette.Ink(now ? FjGold : FjText));
            row.Fill.style.backgroundColor = new StyleColor(v.Palette.Ink(now ? FjGold :
                index == 1 ? 0x7cdad3 : 0x9cb5d2));
            FjPct(row.Fill, ratio ?? 0);
            SetScorerDisplay(row.Fill, ratio.HasValue);
            if (now && ratio is > 0)
            {
                v.Meter = row.Fill.style;
                v.Target = Mathf.Clamp01((float)ratio.Value) * 100;
            }
        }

        private bool BindFjBars(FjGraphs g, bool early)
        {
            if (g == null) return false;
            var v = _fjView;
            if (early && g.Games?.Count is >= 3 and <= 5 && g.Xg is double xg && g.Games[^1].Xg == xg)
            {
                decimal previous = 0;
                for (int i = 0; i < g.Games.Count - 1; ++i) previous += (decimal)g.Games[i].Xg;
                decimal total = previous + (decimal)xg;
                if (total > 0)
                {
                    FjCaption(v.Attempts, "최근 " + FjCount(g.Games.Count, "경기 개인 xG"), "합계 " + FjDecimal((double)total));
                    BindFjBar(0, "직전 " + FjCount(g.Games.Count - 1, "경기"), FjDecimal((double)previous), (double)(previous / total), false, true);
                    BindFjBar(1, "오늘", FjDecimal(xg), xg / (double)total, true, true);
                    SetScorerDisplay(v.Bars[2].Box, false);
                    return true;
                }
            }
            if (!(g.Shots > 0)) return false;
            double n = g.Shots.Value;
            FjCaption(v.Attempts, "오늘 슈팅", g.Xg.HasValue ? FjXg(g.Xg.Value) : "—");
            BindFjBar(0, "슈팅", FjCount(g.Shots, "회"), 1, false, false);
            BindFjBar(1, "유효 슈팅", FjCount(g.OnTarget, "회"), g.OnTarget / n, false, false);
            BindFjBar(2, "득점", FjCount(g.Goals, "골"), g.Goals / n, true, false);
            return true;
        }

        private void BindFjGames(FjGraphs g)
        {
            var v = _fjView;
            int count = g.Games.Count;
            double max = 0;
            decimal sum = 0;
            int goals = 0;
            foreach (var game in g.Games)
            {
                max = Math.Max(max, game.Xg);
                sum += (decimal)game.Xg;
                goals += game.G;
            }
            FjCaption(v.Games, "최근 " + FjCount(count, "경기"), FjDecimal((double)sum) + " xG · " + FjCount(goals, "골"));
            for (int i = 0; i < v.GamesCols.Length; ++i)
            {
                var col = v.GamesCols[i];
                SetScorerDisplay(col.Box, i < count);
                if (i >= count) continue;
                bool now = i == count - 1;
                var point = g.Games[i];
                col.Xg.text = FjDecimal(point.Xg);
                col.Goals.text = FjCount(point.G, "골");
                col.Xg.style.color = new StyleColor(v.Palette.Ink(now ? FjGold : FjMuted));
                col.Goals.style.color = new StyleColor(v.Palette.Ink(now ? FjGold : point.G == 0 ? FjDim : FjText));
                col.Bar.style.backgroundColor = new StyleColor(v.Palette.Ink(now ? FjGold : 0x9cb5d2));
                col.Bar.style.height = max > 0 ? 19 * v.K * (float)(point.Xg / max) : 0f;
            }
        }

        private void BindFjCup(FjCard card)
        {
            var v = _fjView;
            var s = card.Score;
            int ours = s.Side == "a" ? s.As : s.Hs;
            var facts = card.Rank?.MatchesCompetition(s.Comp) == true ? card.Rank.Facts : null;
            // Never infer earlier totals from a stale board, a different cup or an
            // unrecognised wording. The released score includes this goal already.
            string Single(string label)
            {
                if (facts == null) return null;
                string result = null;
                foreach (var f in facts)
                {
                    if (f.Label != label) continue;
                    if (result != null) return null;
                    result = f.Value;
                }
                return result;
            }
            string totalText = Single("팀 누적 득점");
            int? today = FjValue(Single("오늘 팀 득점"), "골");
            string[] parts = totalText?.Split(' ');
            int? games = parts?.Length == 2 ? FjValue(parts[0], "경기") : null;
            int? total = parts?.Length == 2 ? FjValue(parts[1], "골") : null;
            bool split = games > 1 && total >= ours && today == ours && ours > 0;
            if (games.HasValue && total.HasValue && !split) totalText = null;
            string title = totalText != null ? (FjRank.ShortCompetition(s.Comp) ?? "이번 대회") + " 팀 득점" : "오늘 팀 득점";
            FjCaption(v.Cup, title, totalText ?? FjCount(ours, "골"));
            SetScorerDisplay(v.CupTrack, split);
            if (split)
            {
                FjPct(v.CupNow, (double)ours / total.Value);
                for (int i = 0; i < v.Marks.Length; ++i)
                {
                    // Large totals retain proportional areas without unbounded cell creation.
                    bool show = total.Value <= v.Marks.Length + 1 && i + 1 < total.Value;
                    SetScorerDisplay(v.Marks[i], show);
                    if (show) v.Marks[i].style.left = new StyleLength(new Length(100f * (i + 1) / total.Value, LengthUnit.Percent));
                }
                v.Previous.text = "앞선 " + FjCount(games - 1, "경기 ") + FjCount(total - ours, "골");
                v.Today.text = "오늘 " + FjCount(ours, "골");
            }
            else
            {
                v.Previous.text = "오늘 개인 득점";
                v.Today.text = FjCount(FjTodayGoals(card, null), "골");
            }
        }

        private bool BindFjFacts(FjCard card, FjData source, bool cup, bool season, bool needPlaceholder)
        {
            var v = _fjView;
            int used = 0;
            void Row(string cap, string value)
            {
                if (used >= v.FactRows.Length || string.IsNullOrWhiteSpace(value)) return;
                var line = v.FactRows[used++];
                line.Cap.text = cap;
                line.Value.text = value;
                SetScorerDisplay(line.Box, true);
            }
            var f = card.Polish?.Fact;
            var g = card.Graphs;
            if (f != null && season && (!cup || !f.Title.Contains("리그")))
            {
                FjCaption(v.Facts, f.Title, f.Sub ?? "");
                if (!cup || f.Label?.Contains("리그") != true) Row(f.Label ?? "", f.Value);
                Row("xG", f.Xg);
                Row("슈팅", f.Shots);
            }
            else
            {
                FjCaption(v.Facts, "오늘 기록", "");
                if (g != null)
                {
                    if (!cup && !g.HasRatings && g.Rate is > 0 and <= 10) Row("평점", FjDecimal(g.Rate.Value, "0.0"));
                    if (!(g.Shots > 0) && g.Xg is double xg) Row("xG", FjDecimal(xg));
                    if (!(g.Shots > 0) && g.OnTarget.HasValue) Row("유효 슈팅", FjCount(g.OnTarget, "회"));
                    if (g.Passes is > 0 and <= 999 && g.PassesOk >= 0 && g.PassesOk <= g.Passes)
                        Row("패스 성공", FjCount(g.PassesOk, "/") + FjNum(g.Passes.Value));
                    if (g.KeyPasses is >= 0 and <= 99) Row("키패스", FjCount(g.KeyPasses, "회"));
                    if (g.Touches.HasValue) Row("터치", FjCount(g.Touches, "회"));
                }
                else
                {
                    if (source?.Tdy?.R is > 0 and <= 10) Row("평점", FjDecimal(source.Tdy.R.Value, "0.0"));
                    if (source?.Tdy?.Sh is >= 0 and <= 200) Row("슈팅", FjCount(source.Tdy.Sh, "회"));
                    if (source?.Tdy?.Xg is >= 0 and <= 200) Row("xG", FjDecimal(source.Tdy.Xg.Value));
                    else if (card.Tiles?.Find(t => t.Label == "오늘 기대득점") is FjTile tile) Row("xG", tile.Value);
                }
                if (used == 0 && needPlaceholder)
                {
                    // Keep the space, but never print a made-up zero while statistics are pending.
                    Row("슈팅", "—");
                    Row("기대 득점", "—");
                    Row("평점", "—");
                }
            }
            for (int i = used; i < v.FactRows.Length; ++i) SetScorerDisplay(v.FactRows[i].Box, false);
            return used > 0 || needPlaceholder;
        }

        private void BindFjSeason(FjGraphs g)
        {
            var p = _fjView;
            int n = g.Season.Length;
            FjCaption(p.Season, g.Partial ? "최근 누적 득점" : "시즌 누적 득점", FjCount(n, "경기"));
            p.First.text = g.Partial ? FjCount(g.Season[0], "골") : "첫 경기";
            p.Middle.text = g.Partial ? "" : FjCount((n + 1) / 2, "경기");
            p.Last.text = g.Partial ? "오늘 " + FjCount(g.Season[^1], "골") : "오늘";
            SetScorerDisplay(p.Middle, !g.Partial);
            SetPicture(p.Season.Canvas, _fjPrepared[0]);
        }

        private void BindFjRatings(FjGraphs g)
        {
            var v = _fjView;
            decimal sum = 0;
            int n = g.Ratings.Length;
            for (int i = 0; i < v.Points.Length; ++i)
            {
                var label = v.Points[i];
                SetScorerDisplay(label, i < n);
                if (i >= n) continue;
                sum += (decimal)g.Ratings[i];
                label.text = FjDecimal(g.Ratings[i], "0.0");
                label.style.color = new StyleColor(v.Palette.Ink(i == n - 1 ? FjGold : FjMuted));
            }
            FjCaption(v.Ratings, "최근 평점", "평균 " + FjDecimal((double)(sum / n), "0.0"));
            SetPicture(v.Ratings.Canvas, _fjPrepared[1]);
        }

        private IEnumerable<int> BindScorerFj(FjCard card, FjData source)
        {
            var v = _fjView;
            bool season = ShowScorerSeason();
            bool cup = FjCup(card);
            var me = !cup && season ? card.Rank?.LeagueScorer(card.Score.Comp) : null;
            bool race = me != null;
            var g = card.Graphs;
            // A rebind can stop a running intro, but can never arm a second one.
            if (v.Playing) AnimateFjIntro(v, 1);
            v.Meter = null;
            BindFjIdentity(card, season);
            yield return 0;
            BindFjHero(card, source, cup, me, season);
            yield return 0;

            while (PrepareNextPlot(g, race)) yield return 0;
            bool line = race && g?.Season?.Length >= 3 && g.Season[^1] == card.Wm && _fjPrepared[0] != null;
            bool ratings = !cup && g?.HasRatings == true && _fjPrepared[1] != null;
            bool history = !cup && g?.Games?.Count is >= 3 and <= 5 && g.Games[^1].Xg == g.Xg &&
                g.Games[^1].G == FjTodayGoals(card, source);
            bool games = race && history;
            if (_scorerShowing && (line || ratings)) (_fjPlots, _fjSparePlots) = (_fjSparePlots, _fjPlots);
            if (line) BindFjSeason(g);
            if (ratings) BindFjRatings(g);
            if (line || ratings) yield return 0;

            if (games) BindFjGames(g);
            bool bars = !games && BindFjBars(g, !race && history);
            if (games || bars) yield return 0;
            bool cupPanel = cup && card.Polish?.Fact == null;
            if (cupPanel) BindFjCup(card);
            int plots = (line ? 1 : 0) + (games || bars ? 1 : 0) + (ratings ? 1 : 0) + (cupPanel ? 1 : 0);
            bool facts = plots < 3 && (!(games || bars) || (!ratings && !cup)) &&
                BindFjFacts(card, source, cup, season, plots == 0);
            // Show the new set together. An old facts placeholder must not steal
            // width from the three chart columns between two budget turns.
            SetScorerDisplay(v.Season.Box, line);
            SetScorerDisplay(v.Ratings.Box, ratings);
            SetScorerDisplay(v.Games.Box, games);
            SetScorerDisplay(v.Attempts.Box, bars);
            SetScorerDisplay(v.Cup.Box, cupPanel);
            SetScorerDisplay(v.Facts.Box, facts);
            v.PlotCount = plots;
        }

        private FjGraphs _fjPrepGraphs;
        private int _fjPrepMask, _fjPrepNext;
        private readonly Texture2D[] _fjPrepared = new Texture2D[2];

        private void ResetPlotPreparation()
        {
            _fjPrepGraphs = null;
            _fjPrepMask = _fjPrepNext = 0;
            Array.Clear(_fjPrepared, 0, _fjPrepared.Length);
        }

        // The sender publishes immutable cards. A replacement or changed season
        // setting invalidates partial work. The renderer still reuses identical plots.
        private bool PrepareNextPlot(FjGraphs graphs, bool season, bool requestTurn = false)
        {
            if (graphs == null) return false;
            int mask = (season && graphs.Season?.Length >= 3 ? 1 : 0) | (graphs.HasRatings ? 2 : 0);
            if (!ReferenceEquals(graphs, _fjPrepGraphs) || mask != _fjPrepMask)
            {
                ResetPlotPreparation();
                _fjPrepGraphs = graphs;
                _fjPrepMask = mask;
            }
            while (_fjPrepNext < _fjPrepared.Length && (mask & (1 << _fjPrepNext)) == 0) _fjPrepNext++;
            if (_fjPrepNext == _fjPrepared.Length || (requestTurn && !TryInFmWork(InFmWork.Scorer))) return false;
            int index = _fjPrepNext++;
            _fjPrepared[index] = BakeFjPlot(index, graphs, index == 0 ? 184 : 244, 36);
            return true;
        }

        // Keep the visible plots intact while the next immutable snapshot is prepared.
        private FjPlot[] _fjPlots = new FjPlot[2], _fjSparePlots = new FjPlot[2];

        private Texture2D BakeFjPlot(int index, FjGraphs graphs, int width, int height)
        {
            if (graphs == null || width < 16 || height < 16 || width > 2048 || height > 256 ||
                (index == 0 ? !(graphs.Season?.Length >= 3) : !graphs.HasRatings)) return null;
            var cache = _scorerShowing ? _fjSparePlots : _fjPlots;
            try
            {
                var plot = cache[index];
                if (plot == null || plot.W != width || plot.H != height)
                {
                    plot?.Release();
                    cache[index] = plot = new FjPlot(width, height, _fjView.Palette);
                }
                return plot.Render(index, graphs);
            }
            catch (Exception e)
            {
                cache[index]?.Release();
                cache[index] = null;
                Plugin.L.LogInfo("[scorer] R7 chart unavailable: " + e.GetType().Name);
                return null;
            }
        }

        private void ReleaseFjPlots()
        {
            for (int i = 0; i < _fjPlots.Length; i++)
            {
                _fjPlots[i]?.Release();
                _fjPlots[i] = null;
                _fjSparePlots[i]?.Release();
                _fjSparePlots[i] = null;
            }
        }

        private sealed class FjPlot
        {
            internal readonly int W, H;
            private readonly Color32[] _pixels;
            private Texture2D _texture;
            private FjGraphs _source;
            private readonly FjPalette _palette;
            private readonly int Gold, Paper;

            internal FjPlot(int w, int h, FjPalette palette)
            {
                _palette = palette;
                Gold = palette.Packed(FjGold); Paper = palette.Packed(FjSub);
                W = w; H = h;
                _pixels = new Color32[w * h];
            }

            internal void Release()
            {
                try { if (_texture != null) UnityEngine.Object.Destroy(_texture); } catch (Exception) { }
                _texture = null;
                _source = null;
            }

            // Distinct immutable cards may have identical plots, e.g. late assist data.
            private bool Same(int index, FjGraphs g)
            {
                static bool Equal(int[] a, int[] b) => a == b ||
                    (a != null && b != null && a.AsSpan().SequenceEqual(b));
                if (_source == null) return false;
                if (ReferenceEquals(_source, g)) return true;
                return index == 0 ? _source.Partial == g.Partial && Equal(_source.Season, g.Season)
                    : _source.Ratings.AsSpan().SequenceEqual(g.Ratings);
            }

            internal Texture2D Render(int index, FjGraphs g)
            {
                if (_texture != null && Same(index, g)) return _texture;
                Array.Fill(_pixels, Ink(Paper));
                if (index == 0) Season(g);
                else Ratings(g.Ratings);
                if (_texture == null)
                {
                    _texture = new Texture2D(W, H, TextureFormat.RGBA32, false);
                    _texture.wrapMode = TextureWrapMode.Clamp;
                    _texture.filterMode = FilterMode.Bilinear;
                }
                _texture.SetPixels32(_pixels);
                _texture.Apply(false, false);
                _source = g;
                return _texture;
            }

            private static Color32 Ink(int rgb) =>
                new Color32((byte)(rgb >> 16), (byte)(rgb >> 8 & 255), (byte)(rgb & 255), 255);

            // Pixel centres are measured from the lower left, like SetPixels32.
            // Coverage is blended into the opaque backing colour, never into the FM scene.
            private void Pixel(int x, int y, Color32 ink, double coverage)
            {
                if (coverage <= 0) return;
                int i = y * W + x;
                if (coverage < 1)
                {
                    var p = _pixels[i];
                    ink = new Color32((byte)(p.r + (ink.r - p.r) * coverage + .5),
                        (byte)(p.g + (ink.g - p.g) * coverage + .5),
                        (byte)(p.b + (ink.b - p.b) * coverage + .5), 255);
                }
                _pixels[i] = ink;
            }

            // Filled round-rect, including circles when both half-sizes equal radius.
            private void Shape(double cx, double cy, double rx, double ry, double radius, int rgb)
            {
                var ink = Ink(rgb);
                double r = Math.Min(radius, Math.Min(rx, ry));
                for (int y = Math.Max(0, (int)(cy - ry - .5)); y < H && y <= cy + ry + .5; y++)
                for (int x = Math.Max(0, (int)(cx - rx - .5)); x < W && x <= cx + rx + .5; x++)
                {
                    double dx = Math.Abs(x - cx) - rx + r, dy = Math.Abs(y - cy) - ry + r;
                    double dist = dx > 0 && dy > 0 ? Math.Sqrt(dx * dx + dy * dy) : Math.Max(dx, dy);
                    Pixel(x, y, ink, r + .5 - dist);
                }
            }

            // Only opaque, unlabelled lines are rasterised. All numbers use the
            // same minimum font size and the same UI Toolkit labels as the rest.
            private void Season(FjGraphs g)
            {
                int n = g.Season.Length;
                double top = Math.Max(1, g.Season[^1]);
                double Y(int value) => 4d + (H - 10d) * value / top;
                int rule = _palette.Packed(FjLine);
                Array.Fill(_pixels, Ink(rule), W * 4, W);
                Array.Fill(_pixels, Ink(rule), W * (H / 2), W);
                // Partial data starts at the first known running total. A horizontal
                // segment extends to each fixture before its goals are added.
                int first = g.Partial ? 1 : 0;
                double x0 = 4, y0 = Y(g.Partial ? g.Season[0] : 0);
                for (int i = first; i < n; ++i)
                {
                    double x = 4 + (W - 10d) * (i + 1 - first) / (n - first);
                    double y = Y(g.Season[i]);
                    Shape((x + x0) / 2, y0, (x - x0) / 2 + 1.2, 1.2, 1, Gold);
                    if (y != y0) Shape(x, (y0 + y) / 2, 1.2, (y - y0) / 2 + 1.2, 1, Gold);
                    x0 = x; y0 = y;
                }
                Shape(x0, y0, 4, 4, 4, _palette.Packed(FjText));
            }

            private void Ratings(double[] points)
            {
                double lo = 5.5, hi = 9;
                foreach (double rating in points)
                {
                    lo = Math.Min(lo, rating);
                    hi = Math.Max(hi, rating);
                }
                double Y(double value) => 5 + (H - 11d) * (value - lo) / (hi - lo);
                double step = (double)W / points.Length;
                for (int i = 6; i <= 8; i += 2)
                    Array.Fill(_pixels, Ink(_palette.Packed(FjLine)), W * (int)Math.Round(Y(i)), W);

                var ink = Ink(_palette.Packed(FjMuted));
                for (int i = 1; i < points.Length; i++)
                {
                    double x0 = step * (i - .5), y0 = Y(points[i - 1]);
                    double dy = Y(points[i]) - y0, sq = step * step + dy * dy;
                    for (int x = (int)x0; x < W && x <= x0 + step; x++)
                    {
                        double yAt = y0 + (x - x0) * dy / step;
                        for (int y = Math.Max(0, (int)yAt - 3); y < H && y <= yAt + 3; ++y)
                        {
                            double distance = Math.Abs((x - x0) * dy - (y - y0) * step) / Math.Sqrt(sq);
                            Pixel(x, y, ink, 1.6 - distance);
                        }
                    }
                }
                for (int i = 0; i < points.Length; i++)
                {
                    bool last = i == points.Length - 1;
                    int r = last ? 4 : 3;
                    Shape(step * (i + .5), Y(points[i]), r, r, r, last ? Gold : _palette.Packed(FjText));
                }
            }
        }

        private void BindScorerTeamLogos()
        {
            if (_fjView?.HomeLogo == null) return;
            if (_scorerHomeLogo != null) SetPicture(_fjView.HomeLogo, _scorerHomeLogo);
            if (_scorerAwayLogo != null) SetPicture(_fjView.AwayLogo, _scorerAwayLogo);
            SetScorerDisplay(_fjView.HomeLogo, _scorerHomeLogo != null);
            SetScorerDisplay(_fjView.AwayLogo, _scorerAwayLogo != null);
        }

        private void BindScorerCrest()
        {
            if (_fjView == null) return;
            if (_scorerCrest != null) SetPicture(_fjView.Crest, _scorerCrest);
            SetScorerDisplay(_fjView.Crest, _scorerCrest != null);
            SetScorerDisplay(_fjView.CrestLetter, _scorerCrest == null);
        }

        private void SetScorerFold(bool folded)
        {
            var v = _fjView;
            if (v?.Grip == null) return;
            if (_scorerExpand != null) _scorerExpand.text = folded ? "+" : "–";
            SetScorerDisplay(v.Main, !folded);
            SetScorerDisplay(_scorerFoldLbl, folded);
            v.Grip.style.width = folded ? ScorerCardW * InFmCfg.ScaleFactor("scorer") : ScorerFjW * v.K;
            v.Grip.style.height = folded ? Mathf.Max(PpPx(30), 23f / PpPanelScale()) : v.HeaderHeight;
            v.Grip.style.position = folded ? Position.Relative : Position.Absolute;
            var bg = v.Palette.Ink(FjPlate);
            if (!folded) bg.a = 0f;
            v.Grip.style.backgroundColor = new StyleColor(bg);
        }

        // Explicit scorerpreview fixture only. Never used as a live fallback.
        private static FjCard PreviewScorerFj() => new FjCard
        {
            V = 2, Col = "#1b5ce6", H = 348, Wm = 1, Form = new[] { 0, 0, 0, 0, 1 },
            Polish = new FjPolish { Title = "시즌 1호 골", Detail = "오른발 · 54′ 동점", FormLead = "최근 5경기", FormGold = "1골" },
            Score = new FjScore { Home = "버밍엄", Away = "QPR", Hs = 1, As = 1, Min = "54", Side = "h", Comp = "EFL컵" },
            Who = new FjWho { First = "Carlos", Last = "VICENTE", FaceKey = "Carlos Vicente" },
            Tags = new() { new() { T = "동점골" }, new() { T = "시즌 첫 골", B = true } },
            Tiles = new() {
                new() { Label = "이번 시즌 전체", Value = "1", Unit = "호골", Sub = "5경기 출전", Hl = true },
                new() { Label = "오늘 기대득점", Value = "0.17", Unit = "xG", Sub = "슈팅 3" },
                new() { Label = "팀 득점 순위", Value = "공동 3위", Sub = "1위와 1골 차" }
            },
            Ast = new FjAst { Name = "J. Stansfield", Today = "오늘 1도움", Line = new() { new() { T = "시즌 2도움" } } },
            Rank = new FjRank { N = 4, Cup = true, Competition = "EFL컵", G = new() {
                new() { Rk = "1", N = "Koné", V = 5, Team = "QPR" },
                new() { Rk = "2", N = "Swan", V = 4, Team = "DER" },
                new() { Rk = "3", N = "Stansfield", V = 2, Team = "BIR" },
                new() { Rk = "14", N = "Vicente", V = 1, Me = true, Team = "BIR" }
            }, A = new() {
                new() { Rk = "1", N = "Pointon", V = 4, Team = "BRA" },
                new() { Rk = "=2", N = "Stansfield", V = 2, As = true, Team = "BIR" }
            } },
            Graphs = new FjGraphs {
                Season = new[] { 0, 0, 0, 0, 1 }, Leader = new[] { 0, 1, 1, 2, 2 }, LeaderName = "Stansfield",
                Games = new() {
                    new() { Opp = "DER", Xg = .12, G = 0 }, new() { Opp = "SHE", Xg = .31, G = 0 },
                    new() { Opp = "WAT", Xg = .05, G = 0 }, new() { Opp = "HUL", Xg = .21, G = 0 },
                    new() { Opp = "QPR", Xg = .17, G = 1 }
                },
                Ratings = new[] { 6.4, 7.2, 5.9, 6.9, 8.1 },
                Shots = 3, Goals = 1, Xg = .17
            }
        };

        private Button BuildScorerCloseButton(InFmLook look, bool expand = false)
        {
            var c = new Button { text = expand ? "+" : "×", pickingMode = PickingMode.Position };
            c.style.fontSize = Mathf.Max(16f, 11.5f / PpPanelScale()); c.style.color = new StyleColor(look.Dim); c.style.backgroundColor = new StyleColor(look.CloseBg);
            c.style.width = c.style.height = PpPx(22f); c.style.marginLeft = PpPx(6f);
            c.style.paddingLeft = c.style.paddingRight = c.style.paddingTop = c.style.paddingBottom = 0f;
            c.style.borderTopWidth = c.style.borderBottomWidth = c.style.borderLeftWidth = c.style.borderRightWidth = new StyleFloat(1f);
            c.style.borderTopColor = c.style.borderBottomColor = c.style.borderLeftColor = c.style.borderRightColor = new StyleColor(look.Border);
            Try(() => c.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            Round(c, PpPx(4f)); if (_haveFont) Try(() => c.style.unityFontDefinition = new StyleFontDefinition(_font));
            if (expand)
            {
                var toggle = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(new Action(() => {
                    if (_scorerShowing) SetScorerFold(_scorerLine = !_scorerLine);
                }));
                _scorerHover.Add(toggle);
                c.add_clicked(toggle);
                return c;
            }
            _scorerCloseHandler = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(new Action(() => _scorerDismissAsk = true));
            c.add_clicked(_scorerCloseHandler);
            var en = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(new Action<PointerEnterEvent>(_ => _scorerHot = true));
            var lv = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(new Action<PointerLeaveEvent>(_ => _scorerHot = false));
            c.RegisterCallback(en, TrickleDown.NoTrickleDown); c.RegisterCallback(lv, TrickleDown.NoTrickleDown);
            _scorerHover.Add(en); _scorerHover.Add(lv); return c;
        }

        private void ClearScorerFaces()
        {
            _scorerBoundFace = _scorerCrest = _scorerHomeLogo = _scorerAwayLogo = null;
            _scorerFaces.Clear();
            _scorerPortraitSources.Clear();
            for (int r = 0; r < PpMaxRows; r++) { _ppFaceHas[r] = false; _ppFaceName[r] = null; try { if (_ppFaceImg[r] != null) _ppFaceImg[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); if (_ppFaceIni[r] != null) _ppFaceIni[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex); } catch (Exception) { } }
            for (int i = 0; i < _scorerOwnedTextures.Count; i++) try { if (_scorerOwnedTextures[i] != null) UnityEngine.Object.Destroy(_scorerOwnedTextures[i]); } catch (Exception) { }
            _scorerOwnedTextures.Clear();
        }

        private void DestroyScorerDocument(string why, bool rebind = false)
        {
            // A style rebuild may discard an as-yet hidden view. Resolve it again
            // under the original incident deadline when the new document is ready.
            if (rebind && _scorerBind != null && !_scorerShowing && !_scorerBindResume && !_scorerPreviewMode)
                _scorerPendingGoal = true;
            try { CancelScorerBind(); } catch (Exception) { _scorerBind = null; _scorerBindResume = false; }
            try { _scorerSteps?.Dispose(); } catch (Exception) { }
            _scorerSteps = null;
            bool had = _scorerObject != null;
            try { if (_scorerObject != null) UnityEngine.Object.Destroy(_scorerObject); } catch (Exception) { }
            try { if (_scorerSettings != null) UnityEngine.Object.Destroy(_scorerSettings); } catch (Exception) { }
            try { if (had) Plugin.L.LogInfo("In-FM scorer (lab): removed (" + why + ")."); } catch (Exception) { }
            _scorerObject = null; _scorerSettings = null;
            _mvScorer.Detach();
            _hovSets.RemoveAll(h => ReferenceEquals(h.Box, _scorerCard));
            ReleaseFjPlots();
            _fjView = null; _scorerBoundFace = null;
            _scorerHolder = _scorerCard = null;
            _scorerFoldLbl = null;
            _scorerClose = _scorerExpand = null; _scorerCloseHandler = null; _scorerHover.Clear();
            _scorerHot = _scorerLmbWasDown = _scorerDismissAsk = false; _scorerBuiltPlace = null; _scorerResume = _scorerShowing = _scorerPreviewMode = false;
            _scorerPreviewKey = null;
        }

        private bool _scorerFacesHeld;
        private void HideInFmScorer(string why) { DestroyScorerDocument(why); if (_ftActive) _scorerFacesHeld = true; else ClearScorerFaces(); }
        private void ReleaseHeldScorerFaces() { if (!_scorerFacesHeld) return; _scorerFacesHeld = false; if (_scorerObject == null) ClearScorerFaces(); }

        private void LogInFmScorerMinute(DateTime now)
        {
            if (_scorerLogAt == DateTime.MinValue) { _scorerLogAt = now; return; }
            if ((now - _scorerLogAt).TotalSeconds < 60) return;
            if (_scorerOn && _scorerFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM scorer (lab) last minute: frames {_scorerFrames}, shown {_scorerShownFrames}, text updates {_scorerUpdates}, " +
                    $"our work avg {_scorerTicks * 1e6 / f / _scorerFrames:0.0} µs/frame, worst {_scorerTicksMax * 1000.0 / f:0.00} ms, build {(_scorerCreateMs < 0 ? "-" : _scorerCreateMs.ToString("0.0"))} ms.");
            }
            _scorerLogAt = now; _scorerTicks = _scorerTicksMax = _scorerFrames = _scorerUpdates = _scorerShownFrames = 0;
        }
    }
}
