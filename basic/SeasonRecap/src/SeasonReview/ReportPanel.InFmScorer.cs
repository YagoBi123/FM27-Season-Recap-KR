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
    /// scorer-r7. A web-sized goal card (scorer), with the existing scorerup-v1
    /// panel as the fallback for offline, delayed or invalid web data.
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

        private const float ScorerBaseW1080 = 430f, ScorerPhotoSz1080 = 68f, ScorerSideX = 14f;
        private static float ScorerCardW => PpPanelScale() < 0.74f
            ? Mathf.Max(PpPx(ScorerBaseW1080), (11.5f / PpPanelScale()) * 36.0f)
            : PpPx(ScorerBaseW1080);

        // Both layouts share the same fixed lifetime from the first visible frame.
        private const double ScorerFadeIn = 0.22, ScorerFadeOut = 0.35, ScorerIncidentWaitMax = 20.0;
        private const double ScorerFjWaitMax = 0.5;
        private DateTime _scorerReplayTick = DateTime.MinValue; private double _scorerReplayHeld;
        private const int ScorerMaxTags = 3, ScorerTileCount = 3, ScorerFormMax = 5;

        private GameObject _scorerObject;
        private PanelSettings _scorerSettings;
        private VisualElement _scorerHolder, _scorerCard, _scorerHeadRow, _scorerBodyWrap, _scorerHeroRow, _scorerPhotoBox, _scorerPhoto, _scorerSilhouette;
        private VisualElement _scorerTodayRow, _scorerFormOppRow, _scorerFormGroup, _scorerNoteRow, _scorerMsRow, _scorerAstRow;
        private readonly VisualElement[] _scorerTiles = new VisualElement[ScorerTileCount];
        private readonly VisualElement[] _scorerFormDots = new VisualElement[ScorerFormMax];
        private readonly Label[] _scorerFormDotLbls = new Label[ScorerFormMax];
        private readonly byte[] _scorerFormStates = new byte[ScorerFormMax];
        private readonly Label[] _scorerTagPills = new Label[ScorerMaxTags];
        private readonly Label[] _scorerTileCap = new Label[ScorerTileCount], _scorerTileVal = new Label[ScorerTileCount], _scorerTileSub = new Label[ScorerTileCount];
        private Label _scorerKindPill, _scorerStreakPill;
        private Label _scorerMinLbl, _scorerScoreHome, _scorerScoreHs, _scorerScoreDash, _scorerScoreAs, _scorerScoreAway;
        private Label _scorerInitLbl, _scorerNo, _scorerName, _scorerTodayVal, _scorerFormCap, _scorerVsOppLbl;
        private Label _scorerNoteKind, _scorerNoteText, _scorerMsKind, _scorerMsText;
        private Label _scorerAstName, _scorerAstSea, _scorerAstMeta, _scorerFoldLbl;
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
        private float _scorerAppliedX = -1f, _scorerAppliedY = -1f, _scorerLastOpacity = -1f;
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


        private string _scorerMinCache, _scorerScHomeCache, _scorerScHsCache, _scorerScAsCache, _scorerScAwayCache;
        private string _scorerKindCache, _scorerStreakCache, _scorerTodayCache, _scorerFormCapCache, _scorerVsOppCache;
        private string _scorerInitCache, _scorerNoCache, _scorerNameCache, _scorerNoteKindCache, _scorerNoteTextCache, _scorerMsKindCache, _scorerMsTextCache;
        private string _scorerAstNameCache, _scorerAstSeaCache, _scorerAstMetaCache;
        private readonly string[] _scorerTagCache = new string[ScorerMaxTags];
        private readonly string[] _scorerTileCapCache = new string[ScorerTileCount], _scorerTileValCache = new string[ScorerTileCount], _scorerTileSubCache = new string[ScorerTileCount];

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
                if (_scorerShowing && _fjView?.Full == true) BindScorerTeamLogos();
                return;
            }
            if (item.Name == ScorerCrestKey)
            {
                _scorerCrest = tex;
                if (_scorerShowing && _fjView?.Full == true) BindScorerCrest();
                return;
            }
            _scorerFaces[item.Name] = tex;
            try { tex.wrapMode = TextureWrapMode.Clamp; tex.filterMode = FilterMode.Bilinear; }
            catch (Exception) { } // optional sampler interop, the texture is already usable

            if (_scorerShowing && _scorerBoundFace == null && _scorerPhoto != null && TryLookupCachedScorerFace(_scorerActiveFaceKey, _scorerActiveName, out var activeTex))
                ApplyScorerFace(activeTex);
        }

        private void ApplyScorerFace(Texture2D tex)
        {
            bool full = _fjView?.Full == true;
            var face = full ? _fjView.Face : _scorerPhoto;
            _scorerBoundFace = tex;
            if (tex != null) SetPicture(face, tex);
            SetScorerDisplay(face, tex != null);
            SetScorerDisplay(full ? _fjView.Initials : _scorerSilhouette, tex == null);
        }

        private void RefreshActiveScorerFace(DateTime now)
        {
            if (_scorerPhoto == null || _scorerSilhouette == null) return;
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
            var rank = LiveHub.ScorerRanks(name, ast, goals, totalAst, c.Home, c.Away, today, ours);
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
            _scorerCard.style.opacity = new StyleFloat(_fjView.Palette.Stock ? 0f : 1f);
            if (model != null)
            {
                foreach (int step in BindScorerFj(model, fj)) yield return step;
            }
            else
            {
                var look = ResolveScorerWebLook();
                var edge = look.ResolveClubEdge(TryGetOurClubColor());
                _scorerCompact.style.borderLeftColor = new StyleColor(edge);
                if (!_fjView.Palette.Stock) _scorerMsRow.style.borderLeftColor = new StyleColor(edge);
                _scorerPhotoBox.style.borderTopColor = _scorerPhotoBox.style.borderRightColor = _scorerPhotoBox.style.borderBottomColor = _scorerPhotoBox.style.borderLeftColor = new StyleColor(look.Border);
                ApplyScorerInitialRingColor(look, edge);
                SetScorerText(_scorerInitLbl, ref _scorerInitCache, ScorerInitials(_scorerActiveFaceKey ?? scorerRaw));
                yield return 0;
                foreach (int step in PopulateScorerStats(scorerRaw, astRaw, minRaw, minNum, c, fj)) yield return step;
            }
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
            bool broadcast = PieceId("scorer") == "bcast";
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
            _scorerLastOpacity = -1f;
            if (resume) yield break;
            _scorerShownAt = now;
            _scorerHold = GoalPresentation.Hold(true);   // card-full-v1: 12 s for every look (was 5 s outside 방송)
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

        private void ApplyScorerInitialRingColor(InFmLook look, Color edge)
        {
            if (_scorerSilhouette == null) return;
            Color fill = ResolveScorerPortraitClubFill(edge);
            if (_scorerPhotoBox != null) _scorerPhotoBox.style.backgroundColor = new StyleColor(fill);
            _scorerSilhouette.style.backgroundColor = new StyleColor(fill);
            _scorerSilhouette.style.borderTopWidth = _scorerSilhouette.style.borderRightWidth = _scorerSilhouette.style.borderBottomWidth = _scorerSilhouette.style.borderLeftWidth = new StyleFloat(0f);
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

        // The shared match buffer is reused by several polls between these steps.
        private readonly LiveMatch.PlayerSnap[] _scorerBindMen = new LiveMatch.PlayerSnap[24];

        private IEnumerable<int> PopulateScorerStats(string scorerRaw, string astRaw, string minRaw, int minNum,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c, FjData fj)
        {
            var look = ResolveScorerWebLook();
            var s2 = ExtractScorer2(fj, _scorerPreviewMode && !_scorerPreviewSparse);
            bool hasAllowedKind = IsAllowedGoalKind(s2.Kind, out string goalKind);

            int count = LiveMatch.CopyOurMen(_scorerBindMen), idx = -1;
            for (int i = 0; i < count; i++)
            {
                string nm = _scorerBindMen[i].Name?.Trim();
                if (string.IsNullOrEmpty(nm) || !SameScorer(nm, scorerRaw)) continue;
                if (idx >= 0) { idx = -1; break; }
                idx = i;
            }

            // 1. Header row: 득점 · 분′ · [선제골] [멀티골] + [goal kind chip] | 구단 점수
            string minDisp = fj != null && fj.T > 0 ? FormatMinute(ScoreText(fj.T)) : FormatMinute(string.IsNullOrWhiteSpace(minRaw) ? ScoreText(Math.Max(1, minNum)) : minRaw);
            SetScorerText(_scorerMinLbl, ref _scorerMinCache, minDisp);
            SetScorerText(_scorerScoreHome, ref _scorerScHomeCache, ShortClub(c.Home));
            SetScorerText(_scorerScoreHs, ref _scorerScHsCache, ScoreText(Math.Max(0, Whole(c.Hs))));
            SetScorerText(_scorerScoreAs, ref _scorerScAsCache, ScoreText(Math.Max(0, Whole(c.As))));
            SetScorerText(_scorerScoreAway, ref _scorerScAwayCache, ShortClub(c.Away));
            _scorerScoreHs.style.color = new StyleColor(c.MineHome ? look.Accent : look.Text);
            _scorerScoreAs.style.color = new StyleColor(!c.MineHome ? look.Accent : look.Text);

            var ss = LiveHub.SeasonByName(s2.FaceKey ?? scorerRaw) ?? LiveHub.SeasonByName(scorerRaw);
            int preApps = FindPreMatchApps(s2.FaceKey ?? scorerRaw);
            if (preApps < 0) preApps = FindPreMatchApps(scorerRaw);
            int teamGoals = Whole(c.MineHome ? c.Hs : c.As);
            int mg = ConfirmedGoalsToday(c.MineHome, teamGoals, scorerRaw, fj?.Tdy?.G) ?? -1;
            int localSeaG = ss.HasValue && ss.Value.Goals >= 0 && mg > 0 ? ss.Value.Goals + mg : -1;

            int tagCount = 0;
            if (fj?.Tags != null && fj.Tags.Count > 0)
            {
                for (int i = 0; i < fj.Tags.Count && tagCount < ScorerMaxTags; i++)
                {
                    string t = CleanScorerTag(fj.Tags[i]);
                    if (t.Length == 0) continue;
                    // Avoid duplicate PK tag if goalKind is already "PK"
                    if (hasAllowedKind && goalKind == "PK" && (t == "PK" || t == "페널티킥")) continue;
                    if (hasAllowedKind && t == goalKind) continue;
                    SetScorerTagPill(tagCount++, t, look);
                }
            }
            else
            {
                string sit = _scorerGoalPrevOur == 0 && _scorerGoalPrevOpp == 0 ? "선제골"
                    : (_scorerGoalPrevOur + 1 == _scorerGoalPrevOpp && _scorerGoalPrevOpp > 0) ? "동점골"
                    : (_scorerGoalPrevOur == _scorerGoalPrevOpp && _scorerGoalPrevOpp > 0) ? "역전골" : "";
                if (sit.Length > 0 && tagCount < ScorerMaxTags) SetScorerTagPill(tagCount++, sit, look);
                if (mg >= 3 && tagCount < ScorerMaxTags) SetScorerTagPill(tagCount++, "해트트릭", look);
                else if (mg == 2 && tagCount < ScorerMaxTags) SetScorerTagPill(tagCount++, "멀티골", look);
                else if (localSeaG == 1 && tagCount < ScorerMaxTags) SetScorerTagPill(tagCount++, "시즌 첫 골", look);
                if (_scorerGoalPen && !(hasAllowedKind && goalKind == "PK") && tagCount < ScorerMaxTags) SetScorerTagPill(tagCount++, "페널티킥", look);
            }
            for (int i = tagCount; i < ScorerMaxTags; i++) SetScorerDisplay(_scorerTagPills[i], false);

            // Goal kind chip next to 선제골/멀티골 (ONLY when CONTRACT-scorer2 kind is one of the 7 valid kinds)
            if (hasAllowedKind)
            {
                SetScorerText(_scorerKindPill, ref _scorerKindCache, goalKind);
                SetScorerDisplay(_scorerKindPill, true);
            }
            else SetScorerDisplay(_scorerKindPill, false);

            yield return 0;
            // 2. Hero row: #no + 이름 + streak chip ('n경기 연속골' when streak >= 2)
            string spName = LastPersonToken(!string.IsNullOrWhiteSpace(fj?.Who) ? fj.Who : scorerRaw);
            if (spName.Length <= 1) spName = ShortPerson(!string.IsNullOrWhiteSpace(fj?.Who) ? fj.Who : scorerRaw);
            SetScorerText(_scorerName, ref _scorerNameCache, spName);
            if (_scorerFoldLbl != null)
            {
                string ft = "득점 · " + minDisp + " " + spName;
                if (_scorerFoldLbl.text != ft) _scorerFoldLbl.text = ft;
            }
            int shirtNo = idx >= 0 ? _scorerBindMen[idx].No : (_scorerPreviewMode && !_scorerPreviewSparse ? 9 : 0);
            if (shirtNo > 0)
            {
                SetScorerText(_scorerNo, ref _scorerNoCache, "#" + ScoreText(shirtNo));
                SetScorerDisplay(_scorerNo, true);
            }
            else SetScorerDisplay(_scorerNo, false);

            if (s2.Streak is int stVal && stVal >= 2)
            {
                SetScorerText(_scorerStreakPill, ref _scorerStreakCache, ScoreText(stVal) + "경기 연속골");
                SetScorerDisplay(_scorerStreakPill, true);
            }
            else SetScorerDisplay(_scorerStreakPill, false);

            // 2b. '오늘' strip (슈팅 · xG · 평점 from tdy; null/missing = unknown -> hide, recorded 0 xG/shots shown)
            string todayLine = BuildTodayStripText(fj?.Tdy);
            if (todayLine.Length > 0)
            {
                SetScorerText(_scorerTodayVal, ref _scorerTodayCache, todayLine);
                SetScorerDisplay(_scorerTodayRow, true);
            }
            else SetScorerDisplay(_scorerTodayRow, false);

            yield return 0;
            // 3. Three fixed-width stat tiles: (시즌 골 / 리그 득점 순위 / 통산); missing tiles hide without stretching siblings.
            bool allowSeason = !InFmCfg.HasJson || InFmCfg.GetBool("scorer", "season", true);
            // Legacy envelopes cannot scope a race to a cup. Never reuse that league
            // context in the compact fallback if the fixture is a cup or is unknown.
            bool leagueMatch = fj != null && (_scorerPreviewMode || LiveHub.ScorerLeagueMatch(c.Home, c.Away));
            if (fj != null)
            {
                int? seaG = fj.Sea?.G ?? (localSeaG >= 0 ? localSeaG : (int?)null);
                if (allowSeason && seaG.HasValue)
                {
                    string seaSub = fj.Sea?.Apps is int ap && ap > 0 ? ScoreText(ap) + "경기"
                        : (leagueMatch && fj.Lg?.N is int lgn && fj.Sea?.G != null && fj.Sea.G != lgn ? "리그 " + ScoreText(lgn) + "골"
                        : (preApps >= 0 ? ScoreText(preApps + 1) + "경기" : "이번 시즌"));
                    SetScorerTile(0, "시즌 골", ScoreText(seaG.Value) + "골", seaSub, true);
                }
                else SetScorerTile(0, "이 경기", mg > 0 ? ScoreText(mg) + "골" : "—", "오늘 득점", true);

                if (leagueMatch && fj.Lg?.Rk is int rk && rk > 0)
                {
                    string rkVal = (fj.Lg.Tie == true ? "공동 " : "") + ScoreText(rk) + "위";
                    string rkSub = fj.Lg.N is int lgn ? "리그 " + ScoreText(lgn) + "호골" : "리그 순위";
                    SetScorerTile(1, "리그 득점 순위", rkVal, rkSub, true);
                }
                else if (leagueMatch && fj.Lg?.N is int lgOnly && lgOnly > 0)
                {
                    SetScorerTile(1, "리그 득점", ScoreText(lgOnly) + "호골", "리그 기록", true);
                }
                else SetScorerTile(1, "", "", "", false);

                if (fj.Car?.G is int cg && cg > 0)
                {
                    string carSub = fj.Car.Rk is int crk && crk > 0 ? "구단 역대 " + ScoreText(crk) + "위" : "구단 통산";
                    SetScorerTile(2, "통산", ScoreText(cg) + "골", carSub, true);
                }
                else SetScorerTile(2, "", "", "", false);
            }
            else
            {
                if (allowSeason && localSeaG >= 0)
                {
                    string seaSub = preApps >= 0 ? ScoreText(preApps + 1) + "경기" : "이번 시즌";
                    SetScorerTile(0, "시즌 골", ScoreText(localSeaG) + "골", seaSub, true);
                }
                else
                {
                    SetScorerTile(0, "", "", "", false);
                }
                SetScorerTile(1, "이 경기", mg > 0 ? ScoreText(mg) + "골" : "—", "오늘 득점", true);
                SetScorerTile(2, "", "", "", false);
            }

            yield return 0;
            // 4. Form & vsOpp row: '최근 5경기' dots (oldest first) | '상대로 통산 n골' (hide cleanly when unknown)
            bool hasForm = s2.Form != null && s2.Form.Count > 0;
            if (hasForm)
            {
                int nForm = Math.Min(ScorerFormMax, s2.Form.Count);
                int startF = s2.Form.Count - nForm;
                SetScorerText(_scorerFormCap, ref _scorerFormCapCache, nForm == 5 ? "최근 5경기" : "최근 " + ScoreText(nForm) + "경기");
                for (int i = 0; i < ScorerFormMax; i++)
                {
                    bool showDot = i < nForm;
                    SetScorerDisplay(_scorerFormDots[i], showDot);
                    if (!showDot) continue;
                    int gCnt = Math.Max(0, s2.Form[startF + i]);
                    StyleScorerFormDot(i, gCnt, look);
                }
                SetScorerDisplay(_scorerFormGroup, true);
            }
            else SetScorerDisplay(_scorerFormGroup, false);

            bool hasVsOpp = s2.VsOpp is int vo && vo > 0;
            if (hasVsOpp)
            {
                SetScorerText(_scorerVsOppLbl, ref _scorerVsOppCache, "상대로 통산 " + ScoreText(s2.VsOpp.Value) + "골");
                SetScorerDisplay(_scorerVsOppLbl, true);
            }
            else SetScorerDisplay(_scorerVsOppLbl, false);
            SetScorerDisplay(_scorerFormOppRow, hasForm || hasVsOpp);

            // 5. Race line (keep existing) + Next Milestone line (nextMs from CONTRACT-scorer2, <=16 chars)
            string raceTxt = leagueMatch ? CleanScorerTag(fj.Race) : "";
            string nextMsTxt = CleanScorerTag(s2.NextMs);
            if (nextMsTxt.Length > 18) nextMsTxt = nextMsTxt.Substring(0, 17) + "…";
            string legacyMsTxt = CleanScorerTag(fj?.Ms);

            if (raceTxt.Length > 0)
            {
                SetScorerText(_scorerNoteKind, ref _scorerNoteKindCache, "레이스");
                SetScorerText(_scorerNoteText, ref _scorerNoteTextCache, raceTxt);
                SetScorerDisplay(_scorerNoteRow, true);
            }
            else if (nextMsTxt.Length == 0 && legacyMsTxt.Length > 0)
            {
                SetScorerText(_scorerNoteKind, ref _scorerNoteKindCache, "이정표");
                SetScorerText(_scorerNoteText, ref _scorerNoteTextCache, legacyMsTxt);
                SetScorerDisplay(_scorerNoteRow, true);
            }
            else SetScorerDisplay(_scorerNoteRow, false);

            string msToDraw = nextMsTxt.Length > 0 ? nextMsTxt
                : (raceTxt.Length > 0 && legacyMsTxt.Length > 0 && !string.Equals(legacyMsTxt, raceTxt, StringComparison.Ordinal) ? legacyMsTxt : "");
            if (msToDraw.Length > 0)
            {
                SetScorerText(_scorerMsKind, ref _scorerMsKindCache, "다음 기록");
                SetScorerText(_scorerMsText, ref _scorerMsTextCache, msToDraw);
                SetScorerDisplay(_scorerMsRow, true);
            }
            else SetScorerDisplay(_scorerMsRow, false);

            yield return 0;
            // 6. Assist row: 도움 · 이름 (시즌 n)   리그 k위
            string astWho = !string.IsNullOrWhiteSpace(fj?.Ast) ? fj.Ast.Trim() : (astRaw ?? "");
            if (astWho.Length > 0 && !string.Equals(astWho, scorerRaw, StringComparison.OrdinalIgnoreCase))
            {
                string astDisp = LastPersonToken(astWho);
                if (astDisp.Length <= 1) astDisp = ShortPerson(astWho);
                SetScorerText(_scorerAstName, ref _scorerAstNameCache, astDisp);
                int? astSeasonN = leagueMatch ? fj.AstLine?.Lg : null;
                if (!astSeasonN.HasValue)
                {
                    var ass = LiveHub.SeasonByName(astWho);
                    int? tdyAst = fj?.AstLine?.Tdy;
                    if (!(tdyAst > 0 && tdyAst <= teamGoals))
                    {
                        tdyAst = null;
                        if (teamGoals == 1) tdyAst = 1; // named assist for the team's only goal
                        else if (!_scorerPreviewMode && _scorerCounts.Score == teamGoals)
                        {
                            int matches = 0;
                            for (int i = 0; i < count; i++)
                            {
                                var row = _scorerBindMen[i];
                                if (!string.Equals(row.Name?.Trim(), astWho.Trim(), StringComparison.OrdinalIgnoreCase)) continue;
                                if (++matches > 1) { tdyAst = null; break; }
                                if (row.HasAssists && row.Assists > 0 && row.Assists <= teamGoals) tdyAst = row.Assists;
                            }
                        }
                    }
                    if (ass.HasValue && ass.Value.Assists >= 0 && tdyAst.HasValue) astSeasonN = ass.Value.Assists + tdyAst.Value;
                }
                string seaPart = astSeasonN.HasValue ? " (시즌 " + ScoreText(astSeasonN.Value) + ")" : "";
                SetScorerText(_scorerAstSea, ref _scorerAstSeaCache, seaPart);
                SetScorerDisplay(_scorerAstSea, seaPart.Length > 0);

                string metaPart = leagueMatch && fj.AstLine?.Rk is int ark && ark > 0 ? "리그 " + ScoreText(ark) + "위" : "";
                SetScorerText(_scorerAstMeta, ref _scorerAstMetaCache, metaPart);
                SetScorerDisplay(_scorerAstMeta, metaPart.Length > 0);
                SetScorerDisplay(_scorerAstRow, true);
            }
            else SetScorerDisplay(_scorerAstRow, false);
            yield return 0;
        }

        private static string BuildTodayStripText(FjData.Today tdy)
        {
            if (tdy == null) return "";
            string p1 = tdy.Sh is int sh && sh >= 0 ? "슈팅 " + ScoreText(sh) : "";
            string p2 = tdy.Xg is double xg && double.IsFinite(xg) && xg >= 0d ? "xG " + xg.ToString("0.00", CultureInfo.InvariantCulture) : "";
            string p3 = tdy.R is double rt && double.IsFinite(rt) && rt > 0d ? "평점 " + rt.ToString("0.0", CultureInfo.InvariantCulture) : "";
            if (p1.Length == 0 && p2.Length == 0 && p3.Length == 0) return "";
            var sb = new System.Text.StringBuilder(32);
            if (p1.Length > 0) sb.Append(p1);
            if (p2.Length > 0) { if (sb.Length > 0) sb.Append(" · "); sb.Append(p2); }
            if (p3.Length > 0) { if (sb.Length > 0) sb.Append(" · "); sb.Append(p3); }
            return sb.ToString();
        }

        private void StyleScorerFormDot(int idx, int goals, InFmLook look)
        {
            byte st = (byte)Math.Min(9, Math.Max(0, goals) + 1);
            if (_scorerFormStates[idx] == st) return;
            _scorerFormStates[idx] = st;
            _scorerUpdates++;

            var dot = _scorerFormDots[idx];
            var lbl = _scorerFormDotLbls[idx];
            if (dot == null || lbl == null) return;

            if (goals <= 0)
            {
                dot.style.backgroundColor = new StyleColor(look.CloseBg);
                dot.style.borderTopWidth = dot.style.borderRightWidth = dot.style.borderBottomWidth = dot.style.borderLeftWidth = new StyleFloat(1f);
                dot.style.borderTopColor = dot.style.borderRightColor = dot.style.borderBottomColor = dot.style.borderLeftColor = new StyleColor(look.Divider);
                lbl.text = "";
                SetScorerDisplay(lbl, false);
            }
            else if (goals == 1)
            {
                dot.style.backgroundColor = new StyleColor(look.Accent);
                dot.style.borderTopWidth = dot.style.borderRightWidth = dot.style.borderBottomWidth = dot.style.borderLeftWidth = new StyleFloat(0f);
                lbl.text = "";
                SetScorerDisplay(lbl, false);
            }
            else
            {
                dot.style.backgroundColor = new StyleColor(look.Accent);
                dot.style.borderTopWidth = dot.style.borderRightWidth = dot.style.borderBottomWidth = dot.style.borderLeftWidth = new StyleFloat(0f);
                lbl.text = ScoreText(goals);
                lbl.style.color = new StyleColor(look.Light ? Color.white : new Color(0.08f, 0.06f, 0.04f, 1f));
                SetScorerDisplay(lbl, true);
            }
        }

        private static int FindPreMatchApps(string rawName)
        {
            var players = LiveHub.LastSeasonData?.Players;
            if (players == null || string.IsNullOrWhiteSpace(rawName)) return -1;
            string t = rawName.Trim(), sp = ShortPerson(t), lt = LastPersonToken(t);
            for (int i = 0; i < players.Count; i++)
            {
                var pl = players[i];
                if (pl == null || pl.LoanedOut || string.IsNullOrWhiteSpace(pl.Name)) continue;
                string nm = pl.Name.Trim();
                if (string.Equals(nm, t, StringComparison.OrdinalIgnoreCase)
                    || (sp.Length > 0 && string.Equals(ShortPerson(nm), sp, StringComparison.OrdinalIgnoreCase))
                    || (lt.Length > 1 && string.Equals(LastPersonToken(nm), lt, StringComparison.OrdinalIgnoreCase)))
                    return pl.Appearances;
            }
            return -1;
        }

        private static string CleanScorerTag(string s)
        {
            if (string.IsNullOrWhiteSpace(s)) return "";
            return NoEmoji(s).Replace("✚", "+").Replace("✕", "×").Trim();
        }

        private void SetScorerTagPill(int idx, string text, InFmLook look)
        {
            var pill = _scorerTagPills[idx];
            if (pill == null) return;
            SetScorerText(pill, ref _scorerTagCache[idx], text);
            bool primary = idx == 0;
            pill.style.backgroundColor = new StyleColor(primary ? look.Accent : look.CloseBg);
            pill.style.color = new StyleColor(primary ? (look.Light ? Color.white : new Color(0.08f, 0.06f, 0.04f, 1f)) : look.Accent);
            pill.style.borderTopWidth = pill.style.borderRightWidth = pill.style.borderBottomWidth = pill.style.borderLeftWidth = new StyleFloat(primary ? 0f : 1f);
            if (!primary) pill.style.borderTopColor = pill.style.borderRightColor = pill.style.borderBottomColor = pill.style.borderLeftColor = new StyleColor(!PieceStock("scorer") ? look.Accent : new Color(look.Accent.r, look.Accent.g, look.Accent.b, 0.55f));
            SetScorerDisplay(pill, true);
        }

        private void SetScorerTile(int idx, string cap, string val, string sub, bool show)
        {
            var box = _scorerTiles[idx];
            if (box == null) return;
            SetScorerDisplay(box, show);
            if (!show) return;
            SetScorerText(_scorerTileCap[idx], ref _scorerTileCapCache[idx], cap);
            SetScorerText(_scorerTileVal[idx], ref _scorerTileValCache[idx], val);
            SetScorerText(_scorerTileSub[idx], ref _scorerTileSubCache[idx], sub);
            SetScorerDisplay(_scorerTileSub[idx], !string.IsNullOrEmpty(sub));
        }

        private static void SetScorerDisplay(VisualElement el, bool show)
        {
            if (el == null) return;
            var want = show ? DisplayStyle.Flex : DisplayStyle.None;
            if (el.style.display != want) el.style.display = new StyleEnum<DisplayStyle>(want);
        }

        private void AnimateInFmScorer(DateTime now)
        {
            if (!_scorerShowing) return;
            double age = (now - _scorerShownAt).TotalSeconds;
            double total = _scorerHold;
            double fade = _fjView.Full ? ScorerFjFade : ScorerFadeOut;
            if (age >= total) { DismissInFmScorer(); return; }
            _scorerShownFrames++;
            if (!_fjView.Palette.Stock) return;
            float a = age < ScorerFadeIn ? (float)(age / ScorerFadeIn) : age > total - fade ? (float)((total - age) / fade) : 1f;
            float q = a >= 1f ? 1f : Mathf.Round(Mathf.Clamp01(a) * 20f) / 20f;
            if (age < ScorerFadeIn && q < .05f) q = .05f;
            if (q != _scorerLastOpacity) { _scorerLastOpacity = q; _scorerCard.style.opacity = new StyleFloat(q); }
        }

        private void DismissInFmScorer()
        {
            CancelScorerBind();
            _scorerPendingGoal = _scorerRepair = false;
            _scorerBoundFace = null;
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
            bool stock = PieceStock("scorer");
            var edge = look.ResolveClubEdge(TryGetOurClubColor());
            yield return ("scorer", "CreateDocument");

            float minFs = 11.5f / PpPanelScale();
            float smallFs = PpFs(11.5f, is720, minFs);
            float tagFs = PpFs(12f, is720, minFs);
            float bodyFs = PpFs(13f, is720, minFs);
            float tileValFs = PpFs(16.5f, is720, minFs + 2f);
            float nameFs = PpFs(18.5f, is720, minFs + 3.5f);
            float scaleF = InFmCfg.ScaleFactor("scorer");
            float cardW = ScorerCardW * scaleF;
            float padX = PpPx(10f), padY = PpPx(7f);
            float photoSz = is720 ? Mathf.Max(PpPx(ScorerPhotoSz1080), minFs * 4.8f) : PpPx(ScorerPhotoSz1080);
            float photoGap = PpPx(9f);
            float rightW = Mathf.Max(PpPx(240f), cardW - PpPx(4f) - padX * 2f - photoSz - photoGap);
            float tileGap = PpPx(4f);
            float tileW = Mathf.Floor((rightW - tileGap * 2f) / 3f);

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
            _scorerCompact = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerCompact.style.width = _scorerCompact.style.minWidth = _scorerCompact.style.maxWidth = new StyleLength(cardW);
            _scorerCompact.style.flexDirection = FlexDirection.Column;
            var sBg = stock ? FjRgb(FjPlate) : look.Bg;
            _scorerCompact.style.backgroundColor = new StyleColor(sBg);
            _scorerCompact.style.borderTopWidth = _scorerCompact.style.borderRightWidth = _scorerCompact.style.borderBottomWidth = new StyleFloat(1f);
            _scorerCompact.style.borderTopColor = _scorerCompact.style.borderRightColor = _scorerCompact.style.borderBottomColor = new StyleColor(look.Border);
            _scorerCompact.style.borderLeftWidth = new StyleFloat(PpPx(stock ? 3.5f : 4f));
            if (look.Id == "bcast")
            {
                _scorerCompact.style.borderTopWidth = new StyleFloat(PpPx(3f));
                _scorerCompact.style.borderTopColor = new StyleColor(look.Accent);
            }
            _scorerCompact.style.borderLeftColor = new StyleColor(edge);
            if (_clip) _scorerCompact.style.overflow = _hidden;
            Round(_scorerCompact, PpPx(stock ? 4f : look.Radius));
            Pad(_scorerCompact, padX, padY);

            // 1. Header row: 득점 · 분′ · [선제골] [멀티골] [goal kind] | 구단 점수
            var headRow = _scorerHeadRow = new VisualElement { pickingMode = PickingMode.Ignore };
            headRow.style.flexDirection = FlexDirection.Row;
            headRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            headRow.style.minHeight = new StyleLength(Mathf.Max(PpPx(20f), ThinBtnClearHeight() - 4f));
            headRow.style.paddingBottom = new StyleLength(PpPx(4f));
            headRow.style.borderBottomWidth = new StyleFloat(1f);
            headRow.style.borderBottomColor = new StyleColor(look.Divider);
            headRow.style.paddingRight = new StyleLength(Mathf.Max(ThinBtnClearRight(), PpPx(58)));

            var kLbl = GoalLabel("득점", tagFs, look.Accent, bold: true); kLbl.style.flexShrink = new StyleFloat(0f);
            var dotLbl = GoalLabel("·", tagFs, look.Dim, bold: true); dotLbl.style.marginLeft = dotLbl.style.marginRight = new StyleLength(PpPx(4f)); dotLbl.style.flexShrink = new StyleFloat(0f);
            _scorerMinLbl = GoalLabel("", tagFs, look.Accent, bold: true); _scorerMinLbl.style.flexShrink = new StyleFloat(0f);
            headRow.Add(kLbl); headRow.Add(dotLbl); headRow.Add(_scorerMinLbl);

            yield return ("scorer", "CompactHead");
            for (int i = 0; i < ScorerMaxTags; i++)
            {
                var tp = _scorerTagPills[i] = GoalLabel("", smallFs, look.Accent, bold: true);
                tp.style.marginLeft = new StyleLength(PpPx(4.5f)); tp.style.flexShrink = new StyleFloat(0f);
                tp.style.display = DisplayStyle.None;
                Round(tp, PpPx(2.5f)); Pad(tp, PpPx(5f), PpPx(1f));
                headRow.Add(tp);
            }

            _scorerKindPill = GoalLabel("", smallFs, look.Text, bold: true);
            _scorerKindPill.style.marginLeft = new StyleLength(PpPx(4.5f));
            _scorerKindPill.style.flexShrink = new StyleFloat(0f);
            _scorerKindPill.style.backgroundColor = new StyleColor(look.CloseBg);
            _scorerKindPill.style.borderTopWidth = _scorerKindPill.style.borderRightWidth = _scorerKindPill.style.borderBottomWidth = _scorerKindPill.style.borderLeftWidth = new StyleFloat(1f);
            _scorerKindPill.style.borderTopColor = _scorerKindPill.style.borderRightColor = _scorerKindPill.style.borderBottomColor = _scorerKindPill.style.borderLeftColor = new StyleColor(look.Divider);
            _scorerKindPill.style.display = DisplayStyle.None;
            Round(_scorerKindPill, PpPx(2.5f)); Pad(_scorerKindPill, PpPx(5f), PpPx(1f));
            headRow.Add(_scorerKindPill);

            yield return ("scorer", "CompactTags");
            var hSp = new VisualElement { pickingMode = PickingMode.Ignore }; hSp.style.flexGrow = new StyleFloat(1f); hSp.style.minWidth = new StyleLength(PpPx(4f));
            headRow.Add(hSp);

            var scWrap = new VisualElement { pickingMode = PickingMode.Ignore };
            scWrap.style.flexDirection = FlexDirection.Row; scWrap.style.alignItems = new StyleEnum<Align>(Align.Center); scWrap.style.flexShrink = new StyleFloat(0f);
            _scorerScoreHome = GoalLabel("", smallFs, look.Dim, bold: true);
            _scorerScoreHs = GoalLabel("", tagFs, look.Accent, bold: true); _scorerScoreHs.style.marginLeft = new StyleLength(PpPx(4f));
            _scorerScoreDash = GoalLabel(" – ", smallFs, look.Dim, bold: true);
            _scorerScoreAs = GoalLabel("", tagFs, look.Text, bold: true); _scorerScoreAs.style.marginRight = new StyleLength(PpPx(4f));
            _scorerScoreAway = GoalLabel("", smallFs, look.Dim, bold: true);
            scWrap.Add(_scorerScoreHome); scWrap.Add(_scorerScoreHs); scWrap.Add(_scorerScoreDash); scWrap.Add(_scorerScoreAs); scWrap.Add(_scorerScoreAway);
            headRow.Add(scWrap);
            yield return ("scorer", "BuildHeader");

            // 2. Body container
            _scorerBodyWrap = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerBodyWrap.style.flexDirection = FlexDirection.Column;
            _scorerBodyWrap.style.marginTop = new StyleLength(PpPx(5.5f));

            _scorerHeroRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerHeroRow.style.flexDirection = look.Id == "folio" ? FlexDirection.RowReverse : FlexDirection.Row;
            _scorerHeroRow.style.alignItems = new StyleEnum<Align>(Align.FlexStart);

            _scorerPhotoBox = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerPhotoBox.style.width = _scorerPhotoBox.style.height = new StyleLength(photoSz);
            if (look.Id == "folio") _scorerPhotoBox.style.marginLeft = new StyleLength(photoGap);
            else _scorerPhotoBox.style.marginRight = new StyleLength(photoGap);
            _scorerPhotoBox.style.flexShrink = new StyleFloat(0f);
            _scorerPhotoBox.style.backgroundColor = new StyleColor(look.CloseBg);
            _scorerPhotoBox.style.borderTopWidth = _scorerPhotoBox.style.borderRightWidth = _scorerPhotoBox.style.borderBottomWidth = _scorerPhotoBox.style.borderLeftWidth = new StyleFloat(1f);
            _scorerPhotoBox.style.borderTopColor = _scorerPhotoBox.style.borderRightColor = _scorerPhotoBox.style.borderBottomColor = _scorerPhotoBox.style.borderLeftColor = new StyleColor(look.Border);
            _scorerPhotoBox.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => _scorerPhotoBox.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            if (_clip) _scorerPhotoBox.style.overflow = _hidden;
            Round(_scorerPhotoBox, PpPx(4f));

            try { _scorerPhoto = new UnityEngine.UIElements.Image(); } catch (Exception) { _scorerPhoto = new VisualElement(); }
            _scorerPhoto.pickingMode = PickingMode.Ignore;
            _scorerPhoto.style.width = _scorerPhoto.style.height = new StyleLength(photoSz);
            _scorerPhoto.style.display = DisplayStyle.None;
            _scorerPhotoBox.Add(_scorerPhoto);

            float ringSz = photoSz;
            _scorerSilhouette = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerSilhouette.style.width = _scorerSilhouette.style.height = new StyleLength(ringSz);
            _scorerSilhouette.style.borderTopWidth = _scorerSilhouette.style.borderRightWidth = _scorerSilhouette.style.borderBottomWidth = _scorerSilhouette.style.borderLeftWidth = new StyleFloat(2f);
            _scorerSilhouette.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => _scorerSilhouette.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Round(_scorerSilhouette, PpPx(4f));
            _scorerInitLbl = GoalLabel("?", PpFs(16f, is720, minFs + 2f), stock ? look.Text : Color.white, bold: true);
            Try(() => _scorerInitLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            _scorerSilhouette.Add(_scorerInitLbl);
            ApplyScorerInitialRingColor(look, edge);
            _scorerPhotoBox.Add(_scorerSilhouette);
            if (look.Id == "orbit" && _clip)
            {
                _scorerPhotoBox.style.overflow = _hidden;
                Round(_scorerPhotoBox, photoSz * .5f);
                Round(_scorerPhoto, photoSz * .5f);
                Round(_scorerSilhouette, photoSz * .5f);
            }

            yield return ("scorer", "CompactFace");
            var rightCol = new VisualElement { pickingMode = PickingMode.Ignore };
            rightCol.style.flexDirection = FlexDirection.Column;
            rightCol.style.flexGrow = rightCol.style.flexShrink = new StyleFloat(1f);
            rightCol.style.minWidth = new StyleLength(0f);

            var nameRow = new VisualElement { pickingMode = PickingMode.Ignore };
            nameRow.style.flexDirection = FlexDirection.Row;
            nameRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            _scorerNo = GoalLabel("", bodyFs, look.Dim, bold: true);
            _scorerNo.style.marginRight = new StyleLength(PpPx(5f)); _scorerNo.style.flexShrink = new StyleFloat(0f);
            _scorerName = GoalLabel("", nameFs, look.Text, bold: true);
            _scorerName.style.flexGrow = _scorerName.style.flexShrink = new StyleFloat(1f); _scorerName.style.minWidth = new StyleLength(0f);

            _scorerStreakPill = GoalLabel("", smallFs, look.Accent, bold: true);
            _scorerStreakPill.style.marginLeft = new StyleLength(PpPx(6f));
            _scorerStreakPill.style.flexShrink = new StyleFloat(0f);
            _scorerStreakPill.style.backgroundColor = new StyleColor(!stock ? look.Cell : new Color(look.Accent.r, look.Accent.g, look.Accent.b, 0.14f));
            _scorerStreakPill.style.borderTopWidth = _scorerStreakPill.style.borderRightWidth = _scorerStreakPill.style.borderBottomWidth = _scorerStreakPill.style.borderLeftWidth = new StyleFloat(1f);
            _scorerStreakPill.style.borderTopColor = _scorerStreakPill.style.borderRightColor = _scorerStreakPill.style.borderBottomColor = _scorerStreakPill.style.borderLeftColor = new StyleColor(!stock ? look.Accent : new Color(look.Accent.r, look.Accent.g, look.Accent.b, 0.5f));
            _scorerStreakPill.style.display = DisplayStyle.None;
            Round(_scorerStreakPill, PpPx(3f)); Pad(_scorerStreakPill, PpPx(5.5f), PpPx(1f));

            nameRow.Add(_scorerNo); nameRow.Add(_scorerName); nameRow.Add(_scorerStreakPill);
            rightCol.Add(nameRow);

            // '오늘' strip: 슈팅 · xG · 평점 (from tdy)
            _scorerTodayRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerTodayRow.style.flexDirection = FlexDirection.Row;
            _scorerTodayRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            _scorerTodayRow.style.marginTop = new StyleLength(PpPx(2.5f));
            _scorerTodayRow.style.display = DisplayStyle.None;
            var tdyTag = GoalLabel("오늘", smallFs, look.Accent, bold: true);
            tdyTag.style.marginRight = new StyleLength(PpPx(5f)); tdyTag.style.flexShrink = new StyleFloat(0f);
            _scorerTodayVal = GoalLabel("", smallFs, look.Dim, bold: true);
            _scorerTodayVal.style.flexGrow = _scorerTodayVal.style.flexShrink = new StyleFloat(1f); _scorerTodayVal.style.minWidth = new StyleLength(0f);
            _scorerTodayRow.Add(tdyTag); _scorerTodayRow.Add(_scorerTodayVal);
            rightCol.Add(_scorerTodayRow);

            yield return ("scorer", "CompactName");
            var tilesRow = new VisualElement { pickingMode = PickingMode.Ignore };
            tilesRow.style.flexDirection = FlexDirection.Row;
            tilesRow.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            tilesRow.style.marginTop = new StyleLength(PpPx(4f));
            for (int i = 0; i < ScorerTileCount; i++)
            {
                _scorerTiles[i] = BuildScorerWebTile(look, tileW, i < ScorerTileCount - 1 ? tileGap : 0f, smallFs, tileValFs, i == 0,
                    out _scorerTileCap[i], out _scorerTileVal[i], out _scorerTileSub[i]);
                tilesRow.Add(_scorerTiles[i]);
            }
            rightCol.Add(tilesRow);

            _scorerHeroRow.Add(_scorerPhotoBox);
            _scorerHeroRow.Add(rightCol);
            _scorerBodyWrap.Add(_scorerHeroRow);
            yield return ("scorer", "BuildHeroAndTiles");

            foreach (var step in BuildScorerExtras(is720, look, stock, edge, minFs, smallFs, tagFs, headRow))
                yield return step;
            foreach (var step in BuildScorerFjSteps(scaleF)) yield return step;
            foreach (var step in MountScorer(root, look, tagFs, offsetX, offsetY)) yield return step;
        }

        private IEnumerable<(string Piece, string Op)> BuildScorerExtras(bool is720, InFmLook look, bool stock,
            Color edge, float minFs, float smallFs, float tagFs, VisualElement headRow)
        {
            // 3. '최근 5경기' form dots + '상대로 통산 n골' row
            _scorerFormOppRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerFormOppRow.style.flexDirection = FlexDirection.Row;
            _scorerFormOppRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            _scorerFormOppRow.style.marginTop = new StyleLength(PpPx(5f));
            _scorerFormOppRow.style.paddingTop = new StyleLength(PpPx(3.5f));
            _scorerFormOppRow.style.borderTopWidth = new StyleFloat(1f);
            _scorerFormOppRow.style.borderTopColor = new StyleColor(!stock ? look.Divider : new Color(look.Divider.r, look.Divider.g, look.Divider.b, 0.55f));
            _scorerFormOppRow.style.display = DisplayStyle.None;

            _scorerFormGroup = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerFormGroup.style.flexDirection = FlexDirection.Row;
            _scorerFormGroup.style.alignItems = new StyleEnum<Align>(Align.Center);
            _scorerFormCap = GoalLabel("최근 5경기", smallFs, look.Dim, bold: true);
            _scorerFormCap.style.marginRight = new StyleLength(PpPx(6f));
            _scorerFormCap.style.flexShrink = new StyleFloat(0f);
            _scorerFormGroup.Add(_scorerFormCap);

            float fDotSz = is720 ? Mathf.Max(PpPx(15f), minFs + 3f) : PpPx(15f);
            for (int i = 0; i < ScorerFormMax; i++)
            {
                var fd = _scorerFormDots[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                fd.style.width = fd.style.height = new StyleLength(fDotSz);
                fd.style.marginRight = new StyleLength(i < ScorerFormMax - 1 ? PpPx(3.5f) : 0f);
                fd.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => fd.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                fd.style.flexShrink = new StyleFloat(0f);
                Round(fd, fDotSz * 0.5f);
                var fl = _scorerFormDotLbls[i] = GoalLabel("", PpFs(11.5f, is720, minFs), look.Text, bold: true);
                Try(() => fl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                fl.style.display = DisplayStyle.None;
                fd.Add(fl);
                _scorerFormGroup.Add(fd);
                _scorerFormStates[i] = 0;
            }

            var foSp = new VisualElement { pickingMode = PickingMode.Ignore }; foSp.style.flexGrow = new StyleFloat(1f);
            _scorerVsOppLbl = GoalLabel("", smallFs, look.Text, bold: true);
            _scorerVsOppLbl.style.flexShrink = new StyleFloat(0f);
            _scorerFormOppRow.Add(_scorerFormGroup);
            _scorerFormOppRow.Add(foSp);
            _scorerFormOppRow.Add(_scorerVsOppLbl);
            _scorerBodyWrap.Add(_scorerFormOppRow);

            // 4. Race row (keep existing amber callout bar)
            _scorerNoteRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerNoteRow.style.flexDirection = FlexDirection.Row;
            _scorerNoteRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            _scorerNoteRow.style.marginTop = new StyleLength(PpPx(4.5f));
            _scorerNoteRow.style.backgroundColor = new StyleColor(!stock ? look.Cell : new Color(look.Accent.r, look.Accent.g, look.Accent.b, 0.09f));
            _scorerNoteRow.style.borderLeftWidth = new StyleFloat(PpPx(3f));
            _scorerNoteRow.style.borderLeftColor = new StyleColor(look.Accent);
            Round(_scorerNoteRow, PpPx(2.5f)); Pad(_scorerNoteRow, PpPx(7f), PpPx(2.5f));
            _scorerNoteRow.style.display = DisplayStyle.None;
            _scorerNoteKind = GoalLabel("", smallFs, look.Accent, bold: true);
            _scorerNoteKind.style.marginRight = new StyleLength(PpPx(6f)); _scorerNoteKind.style.flexShrink = new StyleFloat(0f);
            _scorerNoteText = GoalLabel("", tagFs, look.Text, bold: true);
            _scorerNoteText.style.flexGrow = _scorerNoteText.style.flexShrink = new StyleFloat(1f); _scorerNoteText.style.minWidth = new StyleLength(0f);
            _scorerNoteRow.Add(_scorerNoteKind); _scorerNoteRow.Add(_scorerNoteText);
            _scorerBodyWrap.Add(_scorerNoteRow);

            // 5. Next Milestone row (nextMs from CONTRACT-scorer2)
            yield return ("scorer", "CompactNote");
            _scorerMsRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerMsRow.style.flexDirection = FlexDirection.Row;
            _scorerMsRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            _scorerMsRow.style.marginTop = new StyleLength(PpPx(3.5f));
            _scorerMsRow.style.backgroundColor = new StyleColor(look.CloseBg);
            _scorerMsRow.style.borderLeftWidth = new StyleFloat(PpPx(3f));
            _scorerMsRow.style.borderLeftColor = new StyleColor(edge);
            Round(_scorerMsRow, PpPx(2.5f)); Pad(_scorerMsRow, PpPx(7f), PpPx(2f));
            _scorerMsRow.style.display = DisplayStyle.None;
            _scorerMsKind = GoalLabel("다음 기록", smallFs, look.Dim, bold: true);
            _scorerMsKind.style.marginRight = new StyleLength(PpPx(6f)); _scorerMsKind.style.flexShrink = new StyleFloat(0f);
            _scorerMsText = GoalLabel("", tagFs, look.Accent, bold: true);
            _scorerMsText.style.flexGrow = _scorerMsText.style.flexShrink = new StyleFloat(1f); _scorerMsText.style.minWidth = new StyleLength(0f);
            _scorerMsRow.Add(_scorerMsKind); _scorerMsRow.Add(_scorerMsText);
            _scorerBodyWrap.Add(_scorerMsRow);

            // 6. Assist row: 도움 · 이름 (시즌 n)   리그 k위
            yield return ("scorer", "CompactMilestone");
            _scorerAstRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerAstRow.style.flexDirection = FlexDirection.Row;
            _scorerAstRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            _scorerAstRow.style.marginTop = new StyleLength(PpPx(4.5f));
            _scorerAstRow.style.paddingTop = new StyleLength(PpPx(4f));
            _scorerAstRow.style.borderTopWidth = new StyleFloat(1f);
            _scorerAstRow.style.borderTopColor = new StyleColor(look.Divider);
            _scorerAstRow.style.display = DisplayStyle.None;
            var astLead = GoalLabel("도움 ·", smallFs, look.Dim, bold: true); astLead.style.marginRight = new StyleLength(PpPx(4.5f)); astLead.style.flexShrink = new StyleFloat(0f);
            _scorerAstName = GoalLabel("", tagFs, look.Text, bold: true); _scorerAstName.style.flexShrink = new StyleFloat(0f);
            _scorerAstSea = GoalLabel("", smallFs, stock ? look.Accent : look.Assist, bold: true); _scorerAstSea.style.marginLeft = new StyleLength(PpPx(3.5f)); _scorerAstSea.style.flexShrink = new StyleFloat(0f);
            var astSp = new VisualElement { pickingMode = PickingMode.Ignore }; astSp.style.flexGrow = new StyleFloat(1f);
            _scorerAstMeta = GoalLabel("", smallFs, look.Dim, bold: true); _scorerAstMeta.style.flexShrink = new StyleFloat(0f);
            _scorerAstRow.Add(astLead); _scorerAstRow.Add(_scorerAstName); _scorerAstRow.Add(_scorerAstSea); _scorerAstRow.Add(astSp); _scorerAstRow.Add(_scorerAstMeta);
            _scorerBodyWrap.Add(_scorerAstRow);

            _scorerCompact.Add(headRow); _scorerCompact.Add(_scorerBodyWrap);
            _scorerCard.Add(_scorerCompact);
            yield return ("scorer", "CompactDone");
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
            ClearScorerTextCaches();
            yield return ("scorer", "BuildFooterAndMount");
        }

        private VisualElement BuildScorerWebTile(InFmLook look, float tileW, float mr, float tagFs, float valFs, bool accent,
            out Label capLbl, out Label valLbl, out Label subLbl)
        {
            var box = new VisualElement { pickingMode = PickingMode.Ignore };
            box.style.flexDirection = FlexDirection.Column;
            box.style.width = box.style.minWidth = box.style.maxWidth = new StyleLength(tileW);
            box.style.flexGrow = box.style.flexShrink = new StyleFloat(0f);
            if (mr > 0f) box.style.marginRight = new StyleLength(mr);
            box.style.backgroundColor = new StyleColor(PieceStock("scorer") ? FjRgb(FjCell) : look.Cell);
            box.style.borderTopWidth = box.style.borderBottomWidth = box.style.borderLeftWidth = box.style.borderRightWidth = new StyleFloat(1f);
            box.style.borderTopColor = box.style.borderBottomColor = box.style.borderLeftColor = box.style.borderRightColor = new StyleColor(look.Border);
            Round(box, PpPx(PieceStock("scorer") ? 3.5f : Mathf.Min(look.Radius, 8f))); Pad(box, PpPx(6f), PpPx(3.5f));
            capLbl = GoalLabel("", tagFs, look.Dim, bold: true);
            valLbl = GoalLabel("-", valFs, accent ? look.Accent : look.Text, bold: true);
            valLbl.style.marginTop = new StyleLength(PpPx(0.5f));
            subLbl = GoalLabel("", tagFs, look.Dim, bold: false);
            subLbl.style.marginTop = new StyleLength(PpPx(0.5f));
            box.Add(capLbl); box.Add(valLbl); box.Add(subLbl);
            return box;
        }

        // R7. One scorer document and one mover, including the compact fallback.
        // Allocate UI only while the host advances BuildSlice. Goals only change values.
        private sealed class ScorerFjView
        {
            public float K, FontFloor;
            public bool WithRank, Full;
            public int PlotCount;
            public VisualElement Edge, Header, TagGroup, Main, Side, Grip, Tab, Portrait, Face, Pick, Tiles, Assist, Graphs, Opponents;
            public Label Comp, Minute, Home, Hs, As, Away, FormTitle, Initials, CrestLetter, FullName, AstName, AstToday, AstLine;
            public VisualElement Crest, HomeLogo, AwayLogo, PhotoBase;
            public FjPalette Palette;
            public readonly VisualElement[] EndDots = new VisualElement[6];
            public VisualElement CupBox;
            public Label CupTitle;
            public readonly (VisualElement Box, Label Label, Label Value)[] CupFacts = new (VisualElement, Label, Label)[3];
            public readonly Label[] Heading = new Label[2];
            public readonly Label[] Tags = new Label[ScorerMaxTags], Opponent = new Label[5];
            public Label FormGold, FormTail, NameTitle, NameDetail, FactNumber, FactTitle, FactSub;
            public VisualElement NameLine, Fact;
            public readonly (VisualElement Box, Label Value, Label Cap)[] Facts = new (VisualElement, Label, Label)[3];
            public readonly (VisualElement Box, Label Cap, Label Value, Label Unit, Label Sub)[] Stats =
                new (VisualElement, Label, Label, Label, Label)[3];
            public readonly (VisualElement Box, Label Top)[] Groups = new (VisualElement, Label)[2];
            public readonly (VisualElement Box, Label Rk, Label Name, Label Team, Label Value, VisualElement Bar)[] Leaders =
                new (VisualElement, Label, Label, Label, Label, VisualElement)[6];
            public readonly (VisualElement Box, Label Title, Label Head, VisualElement Canvas, Label Key, Label Info)[] Plots =
                new (VisualElement, Label, Label, VisualElement, Label, Label)[4];
            public VisualElement Today, RatingLegend;
            public readonly VisualElement[] TodayRows = new VisualElement[2];
            public readonly (VisualElement Box, Label Cap, Label Value)[] TodayChips = new (VisualElement, Label, Label)[4];
            public readonly (VisualElement Track, VisualElement Fill, Label Note)[] TodayMore = new (VisualElement, VisualElement, Label)[4];
        }

        private ScorerFjView _fjView;
        private VisualElement _scorerCompact;
        private Texture2D _scorerCrest, _scorerHomeLogo, _scorerAwayLogo;
        private const string ScorerHomeKey = "\0fj-home", ScorerAwayKey = "\0fj-away";
        private const string ScorerCrestKey = "\0fj-crest";
        private const float ScorerFjK = 1.01f, ScorerFjW = 700f;
        private const double ScorerFjFade = .4d;
        private const int FjPlate = 0x0e121a, FjLine = 0x283347, FjCell = 0x192130, FjSub = 0x0b0f17;
        private const int FjText = 0xf3f6fa, FjMuted = 0xb7c2d4, FjDim = 0x8593ab, FjGold = 0xf2b134;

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

        private static string FjBarShort(string team)
        {
            string t = (team ?? "").Trim();
            foreach (var tail in new[] { " FC", " AFC", "시티", "유나이티드", " United", " City", " Town" })
                if (t.Length > tail.Length + 1 && t.EndsWith(tail, StringComparison.OrdinalIgnoreCase)) { t = t[..^tail.Length].Trim(); break; }
            bool hangul = false; foreach (char c in t) if (c >= 0xAC00 && c <= 0xD7A3) { hangul = true; break; }
            var sb = new System.Text.StringBuilder();
            foreach (char c in t)
            {
                if (hangul ? (c >= 0xAC00 && c <= 0xD7A3) : char.IsLetter(c)) sb.Append(hangul ? c : char.ToUpperInvariant(c));
                if (sb.Length >= (hangul ? 2 : 3)) break;
            }
            return sb.ToString();
        }

        private static string FjNum(int n) => n.ToString(CultureInfo.InvariantCulture);
        private static string FjXg(double xg) => xg.ToString("0.00", CultureInfo.InvariantCulture) + " xG";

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
            bool broadcast = look.Id == "bcast", sprint = look.Id == "sprint", orbit = look.Id == "orbit";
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

            var main = v.Main = Box(_scorerCard, ScorerFjW, 348, FjPlate);
            Frame(main, FjLine, stock ? 6 : look.Radius);
            if (stock || broadcast) main.style.borderTopColor = new StyleColor(palette.Ink(FjGold));
            if (broadcast) main.style.borderTopWidth = 3 * k;
            if (_clip) main.style.overflow = _hidden;
            var head = v.Header = Box(main, 698, 36, 0x0a0e15, true);
            head.style.borderBottomWidth = k; head.style.borderBottomColor = new StyleColor(palette.Ink(FjLine));
            var tab = v.Tab = Box(head, 0, 35, FjCell, true);
            tab.style.borderLeftWidth = 4 * k; PadX(tab, 10);
            v.Comp = Txt(tab, "", 12, FjMuted); v.Comp.style.maxWidth = 94 * k;
            v.Minute = Txt(tab, "", 12, 0x171102, h: 19); Centre(v.Minute);
            PadX(v.Minute, 6); v.Minute.style.marginLeft = 7 * k; Round(v.Minute, chip * k);
            v.Minute.style.backgroundColor = new StyleColor(palette.Ink(FjGold));
            yield return ("scorer", "FjComp");

            v.Home = Txt(head, "", 14); FjStretch(v.Home); Right(v.Home); PadX(v.Home, 10);
            v.HomeLogo = Box(head, 22, 22); v.HomeLogo.style.marginRight = 8 * k; v.HomeLogo.style.display = DisplayStyle.None;   // team-logo-v1 (jacob 12-15 '팀 이름옆에 로고')
            var score = Box(head, 0, 25, FjCell, true); PadX(score, 11); Frame(score, FjLine, stock ? 4 : chip);
            v.Hs = Txt(score, "", 16);
            var dash = Box(score, 8, 2, FjDim); dash.style.marginLeft = dash.style.marginRight = 6 * k;
            v.As = Txt(score, "", 16);
            v.AwayLogo = Box(head, 22, 22); v.AwayLogo.style.marginLeft = 8 * k; v.AwayLogo.style.display = DisplayStyle.None;
            v.Away = Txt(head, "", 14); FjStretch(v.Away); PadX(v.Away, 10);
            yield return ("scorer", "FjScore");
            var form = Box(head, 0, 32, row: true); form.style.paddingRight = 12 * k;
            v.FormTitle = Txt(form, "", 12, FjMuted);
            v.FormTitle.style.maxWidth = 104 * k;
            v.FormGold = Txt(form, "", 12, FjGold);
            v.FormGold.style.marginLeft = 4 * k;
            v.FormTail = Txt(form, "", 12, FjMuted);
            if (broadcast) v.FormTitle.style.color = v.FormTail.style.color = new StyleColor(Color.white);
            yield return ("scorer", "FjForm");

            var body = Box(main, 698, 178, FjPlate, true);
            // Folio mirrors just the player pair. The rank/cup column stays last.
            var hero = body;
            if (look.Id == "folio")
            {
                hero = Box(body, 0, 178, row: true); FjStretch(hero);
                hero.style.flexDirection = FlexDirection.RowReverse;
            }
            var photo = v.Portrait = Box(hero, 138, 178);
            photo.style.borderRightWidth = k; photo.style.borderRightColor = new StyleColor(palette.Ink(FjLine));
            if (_clip) photo.style.overflow = _hidden;
            v.Initials = Txt(photo, "", 48, 0xffffff, 137, 178); At(v.Initials, 0, 0); Centre(v.Initials);
            // B: 90% of the original column, centred and aligned to its bottom.
            v.Face = Box(photo, 124, 160); At(v.Face, 7, 18);
            Round(v.Face, (orbit ? 62 : stock ? 5 : look.Radius) * k);
            if (_clip) v.Face.style.overflow = _hidden;
            var badge = Box(photo, 26, 26, 0x0b101a); At(badge, 105, 146); Frame(badge, FjLine, 13);
            v.CrestLetter = Txt(badge, "", 13, FjGold, 24, 24); Centre(v.CrestLetter);
            v.Crest = Box(badge, 20, 20); At(v.Crest, 2, 2);
            var edge = v.Edge = Box(photo, 4, 178, FjPlate); At(edge, 0, 0);
            if (sprint) { var stripe = Box(photo, 4, 178, FjGold); At(stripe, 133, 0); }
            v.PhotoBase = Box(photo, 137, 5, FjGold); At(v.PhotoBase, 0, 173);
            if (!stock) v.PhotoBase.style.backgroundColor = new StyleColor(FjRgb(FjGold));
            v.Pick = Txt(photo, "★ 내가 찍은 선수", 11.5f, FjGold, h: 20); At(v.Pick, 7, 6);
            Round(v.Pick, 4 * k); PadX(v.Pick, 5); v.Pick.style.backgroundColor = new StyleColor(palette.Ink(0x291d08));
            yield return ("scorer", "FjPortrait");

            var mid = Box(hero, 0, 178, FjPlate); FjStretch(mid);
            mid.style.borderRightWidth = k; mid.style.borderRightColor = new StyleColor(palette.Ink(FjLine));
            PadX(mid, 11); mid.style.paddingTop = mid.style.paddingBottom = 10 * k;
            var names = Box(mid, 0, 32, row: true); names.style.alignItems = Align.FlexEnd;
            // A single text run keeps the two sizes on exactly the same baseline.
            v.FullName = Txt(names, "", 26, 0xffffff);
            v.FullName.enableRichText = true;
            v.FullName.style.flexShrink = 1f; v.FullName.style.minWidth = 65 * k;
            var badges = v.TagGroup = Box(names, 0, 24, row: true);
            badges.style.flexShrink = 1f; badges.style.minWidth = 0f;
            yield return ("scorer", "FjNames");
            for (int i = 0; i < v.Tags.Length; i++)
            {
                var tag = v.Tags[i] = Txt(badges, "", 11.5f, h: 21);
                Centre(tag); tag.style.marginLeft = 7 * k; tag.style.marginBottom = 1 * k; tag.style.flexShrink = 1f;
                Frame(tag, 0x2f6bff, stock ? 4 : chip); PadX(tag, 6);
            }
            yield return ("scorer", "FjTags");

            FjStretch(Box(mid));
            var line = v.NameLine = Box(mid, 0, 21, row: true);
            v.NameTitle = Txt(line, "", 13, FjGold);
            v.NameDetail = Txt(line, "", 13, FjMuted); FjStretch(v.NameDetail);
            if (_clip) line.style.overflow = _hidden;
            FjStretch(Box(mid));
            var tiles = v.Tiles = Box(mid, 0, 71, row: true);
            yield return ("scorer", "FjGoalLine");
            for (int i = 0; i < v.Stats.Length; i++)
            {
                var tile = Box(tiles, 0, 71);
                tile.style.paddingTop = 4 * k; FjStretch(tile);
                Frame(tile, FjLine, stock ? 4 : chip); PadX(tile, 3);
                var cap = Txt(tile, "", 11.5f, FjDim, h: 17);
                var num = Box(tile, 0, 27, row: true);
                var val = Txt(num, "", 22); val.style.flexShrink = 1f;
                var unit = Txt(num, "", 12, FjMuted); unit.style.marginLeft = 2 * k; unit.style.marginTop = 5 * k;
                var sub = Txt(tile, "", 11.5f, FjDim, h: 18);
                v.Stats[i] = (tile, cap, val, unit, sub);
                yield return ("scorer", "FjTile");
            }

            // Side is part of the 700 px frame, never an extra window.
            var side = v.Side = Box(body, 236, 178, 0x101621);
            PadX(side, 12); side.style.paddingTop = 6 * k;
            for (int g = 0; g < 2; g++)
            {
                var group = Box(side, 212);
                if (g == 1) group.style.marginTop = 5 * k;
                var title = Box(group, 212, 20, row: true);
                v.Heading[g] = Txt(title, "", 11.5f, FjDim);
                v.Heading[g].style.maxWidth = 212 * k;
                var top = Txt(title, "", 11.5f, FjGold); FjStretch(top); Right(top);
                top.style.marginLeft = 4 * k;
                v.Groups[g] = (group, top);
                yield return ("scorer", "FjLeagueHead");
                for (int i = 0; i < (g == 0 ? 4 : 2); i++)
                {
                    var row = Box(group, 212, 19, row: true);
                    var rk = Txt(row, "", 11.5f, FjDim, w: 26);
                    var name = Txt(row, "", 11.5f, FjMuted); name.style.flexShrink = 1f;
                    var team = Txt(row, "", 11.5f, FjDim); team.style.marginLeft = 3 * k;
                    // The club abbreviation keeps its whole width; only the player's name may shrink.
                    var spacer = Box(row); FjStretch(spacer);
                    var track = Box(row, 34, 5, 0x263145); track.style.marginLeft = 5 * k; Round(track, 2 * k);
                    var bar = Box(track, 0, 5); Round(bar, 2 * k);
                    var value = Txt(row, "", 11.5f, FjMuted, w: 26); Right(value);
                    if (orbit)
                    {
                        var end = v.EndDots[4 * g + i] = Box(bar, 8, 8);
                        end.style.position = Position.Absolute; end.style.right = -3 * k;
                        end.style.top = -1.5f * k; Round(end, 4 * k);
                    }
                    v.Leaders[4 * g + i] = (row, rk, name, team, value, bar);
                    yield return ("scorer", "FjLeagueRow");
                }
            }

            // The same side column switches between race rows and cup facts.
            var cup = v.CupBox = Box(side, 212, 166);
            v.CupTitle = Txt(cup, "", 12, FjDim, 212, 30);
            SetScorerDisplay(cup, false);
            yield return ("scorer", "FjCupHead");
            for (int i = 0; i < v.CupFacts.Length; i++)
            {
                var row = Box(cup, 212, 44, row: true);
                Rule(row);
                var caption = Txt(row, "", 12, FjMuted); FjStretch(caption);
                var value = Txt(row, "", 15, i == 0 ? FjGold : FjText); Right(value);
                value.style.maxWidth = 124 * k;
                v.CupFacts[i] = (row, caption, value);
                yield return ("scorer", "FjCupRow");
            }

            var ast = v.Assist = Box(main, 698, 32, FjSub, true); Rule(ast); PadX(ast, 12);
            Txt(ast, "도움", 12, FjDim);
            v.AstName = Txt(ast, "", 13); v.AstName.style.marginLeft = 7 * k; v.AstName.style.maxWidth = 270 * k;
            v.AstToday = Txt(ast, "", 11.5f, 0x5fe08f, h: 20); Centre(v.AstToday);
            Frame(v.AstToday, 0x287648, stock ? 4 : chip); PadX(v.AstToday, 6);
            v.AstToday.style.marginLeft = 7 * k; v.AstToday.style.backgroundColor = new StyleColor(palette.Ink(0x122d21));
            v.AstLine = Txt(ast, "", 12, FjMuted); FjStretch(v.AstLine); Right(v.AstLine);
            v.AstLine.style.marginLeft = 10 * k;
            yield return ("scorer", "FjAssist");

            // Build both footer variants in slices. A goal only switches visibility and labels.
            var fact = v.Fact = Box(main, 698, 56, FjSub, true);
            Rule(fact); PadX(fact, 14); SetScorerDisplay(fact, false);
            v.FactNumber = Txt(fact, "", 13, FjGold, 30, 30);
            Centre(v.FactNumber); Frame(v.FactNumber, FjGold, 15);
            v.FactNumber.style.backgroundColor = new StyleColor(palette.Ink(0x2a2006));
            v.FactNumber.style.marginRight = 12 * k;
            var copy = Box(fact); FjStretch(copy);
            v.FactTitle = Txt(copy, "", 14, 0xffffff, h: 20);
            v.FactSub = Txt(copy, "", 13, FjMuted, h: 18);
            yield return ("scorer", "FjFact");
            for (int i = 0; i < v.Facts.Length; i++)
            {
                var metric = Box(fact); metric.style.marginLeft = 14 * k;
                var value = Txt(metric, "", 16, 0xffffff, h: 21); Right(value);
                var cap = Txt(metric, "", 11.5f, FjDim, h: 17); Right(cap);
                v.Facts[i] = (metric, value, cap);
                yield return ("scorer", "FjFactMetric");
            }

            var graphs = v.Graphs = Box(main, 698, 100, FjSub, true); Rule(graphs);
            graphs.style.backgroundColor = new StyleColor(FjRgb(palette.Packed(FjSub)));
            for (int i = 0; i < v.Plots.Length; i++)
            {
                var plot = Box(graphs, 0, 99); PadX(plot, 9); plot.style.paddingTop = 3 * k;
                plot.style.borderRightColor = new StyleColor(palette.Ink(FjLine));
                var header = Box(plot, 0, 19, row: true);
                var title = Txt(header, i == 0 ? "시즌 골 흐름" : i == 3 ? "오늘 슈팅" : "", 11.5f, FjDim);
                var plotHead = Txt(header, "", 11.5f, FjGold); FjStretch(plotHead); Right(plotHead);
                var canvas = Box(plot, 0, i == 1 ? 36 : 52, FjSub);
                yield return ("scorer", "FjPlot");
                if (i == 1)
                {
                    v.Opponents = Box(plot, 0, 16, row: true);
                    for (int j = 0; j < v.Opponent.Length; j++)
                    {
                        var opp = v.Opponent[j] = Txt(v.Opponents, "", 11.5f, FjDim, h: 16);
                        FjStretch(opp); Centre(opp);
                    }
                    yield return ("scorer", "FjOpponents");
                }
                var legend = Box(plot, 0, 20, row: true);
                var key = Txt(legend, "", 11.5f, FjDim); FjStretch(key); key.enableRichText = true;
                var info = Txt(legend, "", 11.5f, FjDim); Right(info);
                v.Plots[i] = (plot, title, plotHead, canvas, key, info);
                yield return ("scorer", "FjLegend");
                if (i != 2) continue;
                v.RatingLegend = legend;
                v.Today = Box(plot, 0, 72);
                v.Today.style.justifyContent = Justify.Center;
                for (int row = 0; row < 2; row++)
                {
                    var pair = v.TodayRows[row] = Box(v.Today, 0, 34, row: true);
                    if (row > 0) pair.style.marginTop = 3 * k;
                    for (int j = 0; j < 2; j++)
                    {
                        var cell = Box(pair, 0, 34); FjStretch(cell); Round(cell, chip * k);
                        cell.style.backgroundColor = new StyleColor(FjRgb(palette.Packed(FjCell)));
                        if (j > 0) cell.style.marginLeft = 3 * k;
                        var caption = Txt(cell, "", 11.5f, FjMuted, h: 16); Centre(caption);
                        var number = Txt(cell, "", 13, FjText, h: 18); Centre(number); number.enableRichText = true;
                        // five-equal-v1: ratio bar + note line, used when each figure is its own panel
                        var track = Box(cell, 0, 4, FjLine); Round(track, 2 * k); track.style.overflow = Overflow.Hidden;
                        var fill = Box(track, 0, 4, FjGold); fill.style.height = Length.Percent(100);
                        var note = Txt(cell, "", 11.5f, FjMuted, h: 16); note.enableRichText = true;
                        SetScorerDisplay(track, false); SetScorerDisplay(note, false);
                        v.TodayChips[2 * row + j] = (cell, caption, number);
                        v.TodayMore[2 * row + j] = (track, fill, note);
                    }
                    yield return ("scorer", "FjToday");
                }
            }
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

        // Main-thread binding of immutable models. Older senders keep their score,
        // tiles and highlights; height depends only on visible R7 sections.
        private static bool ShowScorerSeason() => !InFmCfg.HasJson || InFmCfg.GetBool("scorer", "season", true);

        private IEnumerable<int> BindScorerFj(FjCard card, FjData source)
        {
            var v = _fjView;
            var palette = v.Palette;
            bool broadcast = palette.Look.Id == "bcast";
            var s = card.Score;
            var w = card.Who;
            bool season = ShowScorerSeason();
            while (PrepareNextPlot(card.Graphs, season)) yield return 0;
            int colour = 0x1b5ce6;
            if (card.Col?.Length == 7 && card.Col[0] == '#' &&
                int.TryParse(card.Col.Substring(1), NumberStyles.HexNumber, CultureInfo.InvariantCulture, out var rgb))
                colour = rgb;
            Color club = card.Col == null ? palette.Look.ResolveClubEdge(TryGetOurClubColor()) : FjRgb(colour);
            club.a = 1f;
            var edge = new StyleColor(club);
            var gold = new StyleColor(palette.Ink(FjGold));
            var ink = new StyleColor(palette.Ink(FjText));
            var muted = new StyleColor(palette.Ink(FjDim));
            bool away = s.Side == "a";
            string minute = (s.Min ?? "").Trim().TrimEnd('\'', '′').TrimEnd();
            if (minute.Length != 0) minute += "′";
            v.Tab.style.borderLeftColor = v.Edge.style.backgroundColor = edge;
            BindFjBackdrop(v.Portrait, club);
            yield return 0;
            if (broadcast)
            {
                var fill = ResolveScorerPortraitClubFill(club);
                // Darken the club hue enough for both the white names and the gold form run.
                v.Header.style.backgroundColor = new StyleColor(new Color(fill.r * .62f, fill.g * .62f, fill.b * .62f, 1f));
            }
            v.Initials.style.color = new StyleColor(FjRgb(RelLum(club) > .28f ? 0x0b101a : 0xffffff));
            v.Comp.text = string.IsNullOrWhiteSpace(s.Comp) ? "경기" : s.Comp;
            v.Minute.text = minute; SetScorerDisplay(v.Minute, minute.Length > 0);
            v.Home.text = s.Home ?? ""; v.Away.text = s.Away ?? ""; BindScorerTeamLogos();
            v.Hs.text = FjNum(s.Hs); v.As.text = FjNum(s.As);
            var primary = broadcast ? new StyleColor(Color.white) : ink;
            var secondary = broadcast ? primary : muted;
            v.Home.style.color = away ? secondary : primary; v.Away.style.color = away ? primary : secondary;
            v.Hs.style.color = away ? ink : gold; v.As.style.color = away ? gold : ink;

            yield return 0;
            var polish = card.Polish;
            if (polish == null)
            {
                // Old v2 Form includes today. Use other known values from this same envelope only.
                string meaning = card.Tags?.Find(t => !t.B)?.T;
                polish = FallbackFjPolish(card.Wm ?? source?.Sea?.G, card.Form, meaning, minute, card.Graphs, source, _scorerGoalPen);
            }
            bool showForm = season || string.IsNullOrEmpty(polish?.FormTail);
            string head = showForm ? polish?.FormLead : null;
            string highlight = showForm ? polish?.FormGold : null;
            v.FormTitle.text = head ?? "";
            v.FormGold.text = highlight ?? "";
            bool hasTail = showForm && !string.IsNullOrEmpty(polish?.FormTail);
            v.FormTail.text = hasTail ? " · " + polish.FormTail : "";
            SetScorerDisplay(v.FormTitle, !string.IsNullOrEmpty(head));
            SetScorerDisplay(v.FormGold, !string.IsNullOrEmpty(highlight));
            SetScorerDisplay(v.FormTail, hasTail);

            string title = season ? polish?.Title : null;
            string detail = polish?.Detail;
            bool named = !string.IsNullOrEmpty(title), described = !string.IsNullOrEmpty(detail);
            v.NameTitle.text = title ?? "";
            v.NameDetail.text = described ? (named ? " · " : "") + detail : "";
            SetScorerDisplay(v.NameTitle, named);
            SetScorerDisplay(v.NameDetail, described);
            SetScorerDisplay(v.NameLine, named || described);

            yield return 0;
            // When badges wrap under a long name, reserve their height above the goal line.
            // tag-fit-v1 (PC c26 'Carlos VICE...' + '달아나...' '시즌 ...'): split whenever name + chips would not fit one row (~300 px of 178+)
            static float ScW(string t, float fs) { float x = 0; foreach (char ch in t ?? "") x += ch >= 0xAC00 && ch <= 0xD7A3 ? fs * 0.95f : ch == ' ' ? fs * 0.3f : fs * 0.62f; return x; }
            float rowNeed = ScW(w.First, 26 * 0.62f) + 8 + ScW((w.Last ?? "").ToUpperInvariant(), 26);
            if (card.Tags != null) foreach (var tg in card.Tags) if (!string.IsNullOrEmpty(tg?.T)) rowNeed += ScW(tg.T, 11.5f) + 19;
            bool split = (card.Rank != null && (w.First?.Length > 8 || w.Last?.Length > 8 || card.Tags?.Count > 2)) || rowNeed > 300;
            v.TagGroup.style.position = split ? Position.Absolute : Position.Relative;
            v.TagGroup.style.top = split ? 34 * v.K : 0f;
            v.NameLine.style.marginTop = split ? 28 * v.K : 0f;
            v.TagGroup.style.left = split ? -7 * v.K : 0f;
            v.TagGroup.style.maxWidth = (split ? 302 : 214) * v.K;
            static string SafeName(string n) => (n ?? "").Replace('<', '‹').Replace('>', '›');
            v.FullName.text = (string.IsNullOrWhiteSpace(w.First) ? "" :
                "<size=62%><color=#" + palette.Hex(FjMuted) + ">" + SafeName(w.First) + "</color></size> ") + SafeName(w.Last);
            SetScorerDisplay(v.Pick, w.Pick);
            v.Initials.text = ScorerInitials(_scorerActiveFaceKey ?? _scorerActiveName ?? w.Last);
            v.CrestLetter.text = PpCrestLetter((away ? s.Away : s.Home) ?? "");
            BindScorerCrest();
            _scorerFoldLbl.text = "득점 · " + minute + " " + (w.Last ?? "");
            for (int i = 0; i < v.Tags.Length; i++)
            {
                var item = i < (card.Tags?.Count ?? 0) ? card.Tags[i] : null;
                var tag = v.Tags[i];
                string caption = item?.T;
                if (card.V == 2 && item?.B == true && caption?.StartsWith("시즌 ", StringComparison.Ordinal) == true &&
                    (caption != "시즌 첫 골" || card.Wm > 1))
                    caption = card.Polish == null ? FallbackFjStreak(source, card.Wm) : null;
                bool show = !string.IsNullOrEmpty(caption) && (season || !caption.Contains("시즌"));
                SetScorerDisplay(tag, show);
                if (!show) continue;
                tag.text = caption;
                tag.style.backgroundColor = item.B ? new StyleColor(palette.Ink(0x102041)) : gold;
                FjFrameInk(tag, palette.Ink(item.B ? 0x2f6bff : FjGold));
                tag.style.color = new StyleColor(palette.Ink(item.B ? 0x9cc8ff : 0x171102));
            }

            yield return 0;
            bool hadTile = false;
            for (int i = 0; i < v.Stats.Length; i++)
            {
                var t = i < (card.Tiles?.Count ?? 0) ? card.Tiles[i] : null;
                var e = v.Stats[i];
                bool show = t != null && (season || !t.Label.Contains("시즌"));
                SetScorerDisplay(e.Box, show);
                if (!show) continue;
                e.Box.style.marginLeft = hadTile ? 6 * v.K : 0f; hadTile = true;
                e.Box.style.backgroundColor = new StyleColor(palette.Ink(t.Hl ? 0x1f190b : 0x151b27));
                FjFrameInk(e.Box, palette.Ink(t.Hl ? 0x7a5915 : FjLine));
                e.Cap.text = t.Label; e.Value.text = t.Value ?? ""; e.Unit.text = t.Unit ?? "";
                e.Value.style.fontSize = Mathf.Max(v.FontFloor, (t.Label.Contains("순위") ? 18 : 22) * v.K);
                e.Sub.text = FjTileSub(t.Sub); e.Value.style.color = t.Hl ? gold : ink;
            }
            SetScorerDisplay(v.Tiles, hadTile);
            yield return 0;
            // Older senders marked cup=true but attached the league table. A cup
            // race needs an explicit match on the board's own competition as well.
            bool cup = card.Rank?.IsCup(s.Comp) == true;
            bool facts = cup && !card.Rank.HasCupBoard(s.Comp);
            if (facts && source?.Card != null && !string.IsNullOrWhiteSpace(s.Comp))
            {
                var local = LiveHub.ScorerRanks(source.Who, card.Ast?.Name, null, null, s.Home, s.Away,
                    source.Tdy?.G, away ? s.As : s.Hs, s.Comp);
                if (local?.HasCupBoard(s.Comp) == true)
                {
                    card = card with { Rank = local };
                    facts = false;
                }
            }
            string competition = string.IsNullOrWhiteSpace(s.Comp) ? card.Rank?.Competition : s.Comp.Trim();
            if (string.IsNullOrWhiteSpace(competition)) competition = "이번 경기";
            v.WithRank = facts && BindFjCupFacts(v, card, source, competition);
            SetScorerDisplay(v.CupBox, v.WithRank);
            yield return 0;
            for (int g = 0; g < 2; g++)
            {
                if (g != 0) yield return 0;
                var group = v.Groups[g];
                var list = facts ? null : g == 0 ? card.Rank?.G : card.Rank?.A;
                int limit = g == 0 ? 4 : 2;
                int count = Math.Min(limit, list?.Count ?? 0);
                SetScorerDisplay(group.Box, count > 0);
                if (count == 0) continue;
                v.WithRank = true;
                string stat = g == 0 ? "득점" : "도움";
                string league = card.Rank.League?.Trim();
                v.Heading[g].text = cup ? competition + " " + stat + " 순위" :
                    (string.IsNullOrEmpty(league) ? "리그" : league) + " " + stat;
                int personal = list.FindIndex(x => g == 0 ? x.Me : x.As);
                var mine = personal < 0 ? null : list[personal];
                int leader = list[0].V, top = Math.Max(leader, mine?.V ?? 0);
                group.Top.text = "";
                if (!string.IsNullOrEmpty(mine?.Rk) && int.TryParse(mine.Rk.TrimStart('='), out int rank) && rank > 0)
                    group.Top.text = g == 0 && leader > mine.V
                        ? "1위와 " + FjNum(leader - mine.V) + "골 차"
                        : (mine.Rk[0] == '=' ? "공동 " : "") + FjNum(rank) + "위";
                // Keep the competition title over the optional gap on narrow displays.
                SetScorerDisplay(group.Top, !cup || (FjHeaderEm(v.Heading[g].text) + FjHeaderEm(group.Top.text))
                    * Mathf.Max(11.5f * v.K, v.FontFloor) <= 208 * v.K);
                for (int i = 0; i < limit; i++)
                {
                    // A v1 list may have five entries with the personal row last.
                    var row = i < count ? (i == limit - 1 && personal >= limit ? mine : list[i]) : null;
                    var e = v.Leaders[4 * g + i]; SetScorerDisplay(e.Box, row != null);
                    if (row == null) continue;
                    e.Rk.text = row.Rk ?? "–"; e.Name.text = LastPersonToken(row.N);
                    e.Team.text = FjRank.ClubCode(row.Team); e.Value.text = FjNum(row.V);
                    var tint = row.Me ? gold : row.As ? new StyleColor(palette.Ink(0x9cc8ff)) : new StyleColor(palette.Ink(FjMuted));
                    e.Rk.style.color = e.Team.style.color = row.Me || row.As ? tint : muted;
                    e.Name.style.color = e.Value.style.color = tint;
                    var bar = row.Me ? gold :
                        palette.Stock ? (g == 0 ? edge : new StyleColor(FjRgb(0x5b9bff))) :
                        row.As ? new StyleColor(palette.Look.Assist) : muted;
                    e.Bar.style.backgroundColor = bar;
                    var dot = v.EndDots[4 * g + i];
                    if (dot != null) { dot.style.backgroundColor = bar; SetScorerDisplay(dot, row.V > 0); }
                    FjPct(e.Bar, top > 0 ? (double)row.V / top : 0d);
                }
            }
            SetScorerDisplay(v.Side, v.WithRank);
            var ast = card.Ast;
            SetScorerDisplay(v.Assist, ast != null);
            if (ast != null)
            {
                v.AstName.text = ast.Name ?? "";
                v.AstToday.text = ast.Today ?? ""; SetScorerDisplay(v.AstToday, !string.IsNullOrEmpty(ast.Today));
                var line = new System.Text.StringBuilder(48);
                if (season && ast.Line != null) foreach (var segment in ast.Line) line.Append(segment.T);
                v.AstLine.text = line.ToString();
            }
            yield return 0;
            bool graphs = BindFjPlots(card, season);
            // Keep a real fact strip even if a sender has no graphs, the season toggle
            // hides the only line, or the renderer failed to upload the chart texture.
            SetScorerDisplay(v.Fact, !graphs);
            if (!graphs)
            {
                int? number = season ? card.Wm ?? source?.Sea?.G : null;
                var fact = number > 0 ? polish?.Fact : null;
                if (fact == null && number > 0)
                    fact = FallbackFjPolish(number, null, null, minute, null, source).Fact;
                if (fact == null)
                {
                    string state = card.Tags?.Find(t => !t.B && !string.IsNullOrEmpty(t.T) && !t.T.Contains("시즌"))?.T;
                    fact = new FjFact { Title = ((minute.Length > 0 ? minute + " " : "") + (state ?? "득점")) };
                }
                SetScorerDisplay(v.FactNumber, number > 0);
                v.FactNumber.text = number > 0 ? FjNum(number.Value) : "";
                v.FactTitle.text = fact.Title;
                v.FactSub.text = fact.Sub ?? "";
                SetScorerDisplay(v.FactSub, !string.IsNullOrEmpty(fact.Sub));
                double? xg = card.Graphs?.Xg ?? source?.Tdy?.Xg;
                int? shots = card.Graphs?.Shots ?? source?.Tdy?.Sh;
                for (int i = 0; i < v.Facts.Length; i++)
                {
                    var metric = v.Facts[i];
                    string cap = i == 0 ? fact.Label : i == 1 ? "오늘 xG" : "오늘 슈팅";
                    string val = i == 0 ? fact.Value : i == 1 ? fact.Xg ?? polish?.Fact?.Xg : fact.Shots ?? polish?.Fact?.Shots;
                    if (i == 1 && val == null && xg is >= 0 and <= 200)
                        val = xg.Value.ToString("0.00", CultureInfo.InvariantCulture);
                    if (i == 2 && val == null && shots is >= 1 and <= 200 && !(shots < source?.Tdy?.G)) val = FjNum(shots.Value);
                    metric.Cap.text = cap ?? "";
                    metric.Value.text = val ?? "";
                    SetScorerDisplay(metric.Box, !string.IsNullOrEmpty(val) && !string.IsNullOrEmpty(cap));
                }
            }
            v.Main.style.height = (216 + (broadcast ? 2 : 0) + (ast == null ? 0 : 32) + (graphs ? 100 : 56)) * v.K;
            yield return 0;
        }

        private static bool BindFjCupFacts(ScorerFjView v, FjCard card, FjData source, string competition)
        {
            var s = card.Score;
            var rank = card.Rank;
            v.CupTitle.text = competition + " 기록";
            int used = 0;
            void Add(string label, string value)
            {
                if (used == v.CupFacts.Length || string.IsNullOrWhiteSpace(label) || string.IsNullOrWhiteSpace(value)) return;
                var row = v.CupFacts[used++];
                row.Label.text = label;
                row.Value.text = value;
            }
            if (rank.Cup && rank.MatchesCompetition(s.Comp) && rank.Facts != null)
                foreach (var fact in rank.Facts) Add(fact?.Label, fact?.Value);
            if (used == 0)
            {
                // Only released match numbers are safe for legacy / mismatched senders.
                int ours = s.Side == "a" ? s.As : s.Hs;
                int? today = source?.Tdy?.G ?? card.Graphs?.Goals;
                if (today > 0 && today <= ours) Add("오늘 개인 득점", FjNum(today.Value) + "골");
                if (ours > 0) Add("오늘 팀 득점", FjNum(ours) + "골");
            }
            for (int i = 0; i < v.CupFacts.Length; i++)
            {
                var row = v.CupFacts[i];
                SetScorerDisplay(row.Box, i < used);
                if (i < used) row.Box.style.height = (used < 3 ? 58 : 44) * v.K;
            }
            return used > 0;
        }

        // Also compact the previous web sender's long two-part sublines.
        private static string FjTileSub(string value)
        {
            if (string.IsNullOrWhiteSpace(value)) return "";
            int sep = value.IndexOf('·');
            string t = (sep >= 0 ? value.Substring(0, sep) : value).Trim();
            if (t.EndsWith("경기", StringComparison.Ordinal)) return t + " 출전";
            if (t.StartsWith("팀 내 최다", StringComparison.Ordinal)) return "팀 내 최다";
            if (t.EndsWith("골 차", StringComparison.Ordinal) &&
                (t.StartsWith("선두와 ", StringComparison.Ordinal) || t.StartsWith("1위와 ", StringComparison.Ordinal)))
            {
                string gap = t.Substring(t.IndexOf(' ') + 1);
                return gap.Length > 4 ? gap : "1위와 " + gap;
            }
            return t;
        }

        private static float FjHeaderEm(string text)
        {
            float em = 0;
            foreach (char ch in text) em += ch == ' ' ? .4f : ch < 128 ? .75f : 1.04f;
            return em;
        }

        private static int FjRatingInk(double value) =>
            value >= 8 ? 0x2563EB : value >= 7 ? 0x16A34A : value >= 6 ? 0xD97706 : 0xDC2626;   // pp board tiers (P4Tiers)

        // today-plus-v1 / five-equal-v1 (jacob 12-15 22:32–22:52, web twin mod-fjcard facts): label, value, unit, bar 0–100 or -1.
        // Fable c27 U-3: with the shot panel on, 슈팅 and xG are already shown; keep the rest unless nothing is left.
        private static List<(string Label, string Value, string Unit, int Bar)> FjTodayFacts(FjGraphs g, bool shotPanel)
        {
            var list = new List<(string, string, string, int)>(6);
            if (g == null) return list;
            static int Pc(int a, int b) => b > 0 ? (int)Math.Round(100.0 * a / b) : -1;
            string N(int? x) => x?.ToString(CultureInfo.InvariantCulture);
            if (g.Shots.HasValue) list.Add(("슈팅", N(g.Shots), "회", -1));
            if (g.OnTarget.HasValue) list.Add(("유효 슈팅", N(g.OnTarget), g.Shots > 0 ? "/ " + N(g.Shots) : "", g.Shots > 0 ? Pc(g.OnTarget.Value, g.Shots.Value) : -1));
            if (g.Xg.HasValue) list.Add(("xG", g.Xg.Value.ToString("0.00", CultureInfo.InvariantCulture), "", -1));
            if (g.Passes > 0 && g.PassesOk.HasValue && g.PassesOk <= g.Passes) { int pc = Pc(g.PassesOk.Value, g.Passes.Value); list.Add(("패스 성공", pc + "%", "", pc)); }
            if (g.KeyPasses.HasValue) list.Add(("키패스", N(g.KeyPasses), "회", -1));
            if (g.Touches.HasValue) list.Add(("터치", N(g.Touches), "회", -1));
            if (shotPanel && list.Exists(f => f.Item1 != "슈팅" && f.Item1 != "xG")) list.RemoveAll(f => f.Item1 == "슈팅" || f.Item1 == "xG");
            if (list.Count > 4) list.RemoveRange(4, list.Count - 4);
            return list;
        }

        private static void BindFjToday(ScorerFjView v, FjGraphs g, bool shotPanel = false, bool split = false)
        {
            // Pack only present values, including measured zeroes. No texture for chips.
            var facts = FjTodayFacts(g, shotPanel);
            int used = facts.Count;
            float k = v.K;
            var row0 = v.TodayRows[0];
            for (int i = 0; i < v.TodayChips.Length; i++)
            {
                var chip = v.TodayChips[i]; var more = v.TodayMore[i];
                var want = split || i < 2 ? row0 : v.TodayRows[1];
                if (chip.Box.parent != want) want.Add(chip.Box);
                bool on = i < used;
                SetScorerDisplay(chip.Box, on);
                if (!on) continue;
                var (label, value, unit, bar) = facts[i];
                chip.Cap.text = label;
                string u = string.IsNullOrEmpty(unit) ? "" : "<size=" + Mathf.RoundToInt(Mathf.Max(11.5f * k, v.FontFloor)) + "><color=#8fa0b8> " + unit + "</color></size>";
                chip.Value.text = value + (split ? u : "");
                var st = chip.Box.style;
                st.marginLeft = split || i % 2 == 0 ? 0 : 3 * k;
                st.backgroundColor = new StyleColor(split ? new Color(0, 0, 0, 0) : v.Palette.Ink(FjCell));
                st.borderTopLeftRadius = st.borderTopRightRadius = st.borderBottomLeftRadius = st.borderBottomRightRadius = split ? 0 : 4 * k;
                st.borderRightWidth = split && i < used - 1 ? k : 0;
                st.borderRightColor = new StyleColor(v.Palette.Ink(FjLine));
                st.paddingLeft = st.paddingRight = split ? 9 * k : 0;
                st.paddingTop = split ? 3 * k : 0;
                st.height = split ? 99 * k : 34 * k;
                st.alignItems = split ? Align.Stretch : Align.Center;
                st.justifyContent = split ? Justify.FlexStart : Justify.Center;
                chip.Cap.style.unityTextAlign = split ? TextAnchor.MiddleLeft : TextAnchor.MiddleCenter;
                chip.Value.style.unityTextAlign = split ? TextAnchor.MiddleLeft : TextAnchor.MiddleCenter;
                chip.Value.style.fontSize = Mathf.Max(v.FontFloor, (split ? 25 : 13) * k);
                chip.Value.style.height = (split ? 34 : 18) * k;
                chip.Value.style.marginTop = split ? 6 * k : 0;
                bool showBar = split && bar >= 0;
                SetScorerDisplay(more.Track, showBar);
                if (showBar) { more.Track.style.marginTop = 5 * k; more.Fill.style.width = Length.Percent(Mathf.Clamp(bar, 4, 100)); }
                bool note = split && i == 0 && g.Rate is double r && r > 0 && r <= 10;
                SetScorerDisplay(more.Note, note);
                if (note)
                {
                    int ink = FjRatingInk(g.Rate.Value);
                    more.Note.text = "오늘 평점 <color=#" + v.Palette.Hex(ink == 0x2563EB ? 0x5b9bff : ink == 0xDC2626 ? 0xff7575 : ink) + "><b>" + g.Rate.Value.ToString("0.0", CultureInfo.InvariantCulture) + "</b></color>";
                    more.Note.style.marginTop = StyleKeyword.Auto;
                }
            }
            SetScorerDisplay(v.TodayRows[1], !split && used > 2);
            row0.style.height = (split ? 99 : 34) * k;
            v.Today.style.height = (split ? 99 : 72) * k;
        }

        // Fable c29 U-1: split only when it makes ≥3 equal panels; fewer keeps the old chip row
        private static bool FjSplit(FjGraphs graphs, bool line, bool bars, bool today, bool shots) =>
            today && !line && !bars && graphs?.HasRatings != true && FjTodayFacts(graphs, shots).Count + (shots ? 1 : 0) >= 3;

        // A fact-only Today column still consumes width but requires no texture.
        // Keep one layout calculation for pre-baking and the actual legend binding.
        private static (int Mask, float Inner) FjPlotLayout(FjGraphs graphs, bool season)
        {
            bool line = season && graphs?.Season?.Length >= 3;
            bool bars = graphs?.Games?.Count >= 3;
            bool today = graphs?.HasRatings == true || graphs?.HasFacts == true;
            bool shots = graphs?.Shots > 0;
            int count = (line ? 1 : 0) + (bars ? 1 : 0) + (today ? 1 : 0) + (shots ? 1 : 0);
            // five-equal-v1: only 오늘 figures (+ shots) → every figure and the shot panel share the width equally
            if (FjSplit(graphs, line, bars, today, shots)) count = FjTodayFacts(graphs, shots).Count + (shots ? 1 : 0);
            int mask = (line ? 1 : 0) | (bars ? 2 : 0) | (today ? 4 : 0) | (shots ? 8 : 0);
            return (mask, 698f / Math.Max(1, count) - 19);
        }

        private FjGraphs _fjPrepGraphs;
        private int _fjPrepMask, _fjPrepNext;
        private readonly Texture2D[] _fjPrepared = new Texture2D[4];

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
            var (mask, inner) = FjPlotLayout(graphs, season);
            if (!ReferenceEquals(graphs, _fjPrepGraphs) || mask != _fjPrepMask)
            {
                ResetPlotPreparation();
                _fjPrepGraphs = graphs;
                _fjPrepMask = mask;
            }
            int render = graphs.HasRatings ? mask : mask & ~4;
            while (_fjPrepNext < _fjPrepared.Length && (render & (1 << _fjPrepNext)) == 0) _fjPrepNext++;
            if (_fjPrepNext == _fjPrepared.Length || (requestTurn && !TryInFmWork(InFmWork.Scorer))) return false;
            int index = _fjPrepNext++;
            _fjPrepared[index] = BakeFjPlot(index, graphs, Mathf.RoundToInt(inner), index == 1 ? 36 : 52);
            return true;
        }

        private bool BindFjPlots(FjCard card, bool season)
        {
            var v = _fjView;
            string Mark(int rgb, string mark) => "<color=#" + v.Palette.Hex(rgb) + ">" + mark + "</color>";
            var graphs = card.Graphs;
            var (mask, inner) = FjPlotLayout(graphs, season);
            bool ratings = graphs?.HasRatings == true;
            bool split = !ratings && FjSplit(graphs, (mask & 1) != 0, (mask & 2) != 0, (mask & 4) != 0, (mask & 8) != 0);
            int splitN = split ? Math.Max(1, FjTodayFacts(graphs, graphs?.Shots > 0).Count) : 0;
            // A live enrichment uses the spare cache so a resized or updated plot
            // cannot invalidate the visible image while the rest are still baking.
            if (_scorerShowing && mask != 0) (_fjPlots, _fjSparePlots) = (_fjSparePlots, _fjPlots);
            float em = Mathf.Max(11.5f * v.K, v.FontFloor);
            bool Fits(string text) => FjHeaderEm(text) * em <= (inner - 3) * v.K;
            int placed = 0, visible = 0;
            for (int i = 0; i < v.Plots.Length; i++)
            {
                var plot = v.Plots[i];
                bool on = (mask & (1 << i)) != 0;
                SetScorerDisplay(plot.Box, on);
                if (!on) continue;
                if (i != 2 || ratings)
                {
                    var texture = _fjPrepared[i];
                    if (texture != null) SetPicture(plot.Canvas, texture);
                    else if (i == 2 && graphs.HasFacts) ratings = false;
                    else { SetScorerDisplay(plot.Box, false); continue; }
                }
                visible |= 1 << i;
                placed++;
                if (i == 0)
                {
                    int games = graphs.Season.Length;
                    plot.Head.text = FjNum(graphs.Season[games - 1]) + "골";
                    string note = (graphs.Partial ? "최근 " : "") + FjNum(games) + "경기";
                    string me = Safe(card.Who.Last), peer = Safe(LastPersonToken(graphs.LeaderName));
                    bool compare = graphs.Leader?.Length == games;
                    string legend = "━ " + me + (compare ? "   ┄ " + peer : "");
                    if (Fits(legend + "  " + note))
                        plot.Key.text = Mark(FjGold, "━") + " " + me + (compare ? "   " + Mark(0x5b9bff, "┄") + " " + peer : "");
                    else if (compare)
                    {
                        string goals = FjNum(graphs.Leader[games - 1]) + "골";
                        string leader = Fits("┄ " + peer + " " + goals + "  " + note) ? peer : "선두";
                        plot.Key.text = Mark(0x5b9bff, "┄") + " " + leader + " " + goals;
                        if (!Fits("┄ " + leader + " " + goals + "  " + note)) note = "";
                    }
                    else plot.Key.text = Mark(FjGold, "━") + " 누적";
                    plot.Info.text = note;
                }
                else if (i == 1)
                {
                    int goals = 0; double xg = 0;
                    for (int j = 0; j < v.Opponent.Length; j++)
                    {
                        bool show = j < graphs.Games.Count;
                        var opp = v.Opponent[j]; SetScorerDisplay(opp, show);
                        if (!show) continue;
                        var game = graphs.Games[j];
                        string code = FjRank.ClubCode(game.Opp);
                        // bar-label-v1 (PC c26: 3rd bar had no name): code, else 2-char/3-letter short, else index
                        bool BarFits(string t) => !string.IsNullOrEmpty(t) && FjHeaderEm(t) * em * graphs.Games.Count <= inner * v.K;
                        string shortName = FjBarShort(game.Opp);
                        opp.text = j == graphs.Games.Count - 1 ? "오늘" : BarFits(code) ? code : BarFits(shortName) ? shortName : FjNum(j + 1);
                        xg += game.Xg; goals += game.G;
                    }
                    string result = xg.ToString("0.00", CultureInfo.InvariantCulture) + " → " + FjNum(goals);
                    plot.Title.text = result.Length <= 9 || Fits("경기별 xG · 골  " + result) ? "경기별 xG · 골" : "xG · 골";
                    plot.Head.text = result;
                    plot.Key.text = Mark(0x5974a6, "━") + " xG   " + Mark(FjGold, "●") + " 골";
                }
                else if (i == 2)
                {
                    SetScorerDisplay(plot.Canvas, ratings);
                    SetScorerDisplay(v.RatingLegend, ratings);
                    SetScorerDisplay(v.Today, !ratings);
                    if (ratings)
                    {
                        double last = graphs.Ratings[graphs.Ratings.Length - 1];
                        plot.Title.text = "최근 " + FjNum(graphs.Ratings.Length) + "경기 평점";
                        plot.Head.text = last.ToString("0.0", CultureInfo.InvariantCulture);
                        plot.Head.style.color = new StyleColor(FjRgb(FjRatingInk(last)));
                        // Fable c27 U-1: no hover in an overlay, so every bar's value sits in the key line, coloured by tier
                        var sb = new System.Text.StringBuilder();
                        foreach (double r in graphs.Ratings) { if (sb.Length > 0) sb.Append(' '); int ink = FjRatingInk(r); sb.Append(Mark(ink == 0x2563EB ? 0x5b9bff : ink == 0xDC2626 ? 0xff7575 : ink, r.ToString("0.0", CultureInfo.InvariantCulture))); }
                        plot.Key.text = sb.ToString();
                    }
                    else
                    {
                        plot.Title.text = "오늘 기록";
                        plot.Head.text = "";
                        BindFjToday(v, graphs, graphs?.Shots > 0, split);
                    }
                    // five-equal-v1: in split mode the column is only the figure panels (no head/legend, no padding)
                    SetScorerDisplay(plot.Title.parent, !split);
                    if (split) SetScorerDisplay(v.RatingLegend, false);
                    plot.Box.style.paddingLeft = plot.Box.style.paddingRight = (split ? 0 : 9) * v.K;
                    plot.Box.style.paddingTop = (split ? 0 : 3) * v.K;
                }
                else
                {
                    plot.Head.text = FjNum(graphs.Shots.Value) + "회" + (graphs.Goals.HasValue ? " · " + FjNum(graphs.Goals.Value) + "골" : "");
                    plot.Key.text = (graphs.Xg.HasValue ? FjXg(graphs.Xg.Value) + "  " : "") +
                        (graphs.Goals.HasValue ? Mark(FjGold, "●") + " 골  " + Mark(0x9cc2ff, "○") + " 기타" : "슈팅");
                }
            }
            // Include padding and separators in each equal share, even after a failed texture upload.
            int remaining = placed;
            for (int i = 0; i < v.Plots.Length; i++)
            {
                if ((visible & (1 << i)) == 0) continue;
                var box = v.Plots[i].Box;
                FjStretch(box);
                float share = split ? (i == 2 ? 698f * splitN / (splitN + (placed - 1)) : 698f / (splitN + (placed - 1))) : 698f / placed;
                box.style.flexBasis = share * v.K;
                box.style.borderRightWidth = --remaining > 0 ? v.K : 0f;
            }
            v.PlotCount = placed;
            SetScorerDisplay(v.Graphs, placed > 0);
            return placed > 0;
            static string Safe(string name) => (name ?? "").Replace('<', '‹').Replace('>', '›');
        }

        // R7 option B. Text belongs to UITK so the 720p type floor also applies to
        // legends. Only the unlabelled, opaque chart areas are rasterized here.
        // Called from BindScorerFj on the main thread, never by the fj HTTP reader.
        private FjPlot[] _fjPlots = new FjPlot[4], _fjSparePlots = new FjPlot[4];

        private Texture2D BakeFjPlot(int index, FjGraphs graphs, int width, int height)
        {
            if (graphs == null || width < 16 || height < 16 || width > 2048 || height > 256 ||
                (index == 0 && !(graphs.Season?.Length > 0)) ||
                (index == 1 && !(graphs.Games?.Count > 0)) ||
                (index == 2 && !graphs.HasRatings) ||
                (index == 3 && !(graphs.Shots > 0))) return null;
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

        // Option B. This is only called by the main-thread view binder. The half-scale
        // texture is bilinearly filtered. The club gradient and ring are opaque, even
        // when the player's cutout contains transparent pixels or the photo is missing.
        private Texture2D _fjBackdrop;
        private int _fjBackdropKey = -1;

        private void BindFjBackdrop(VisualElement holder, Color club)
        {
            const int width = 69, height = 89;
            static int Byte(float v) => Mathf.RoundToInt(Mathf.Clamp01(v) * 255f);
            int r = Byte(club.r), g = Byte(club.g), b = Byte(club.b), key = (r << 16) | (g << 8) | b;
            if (key == _fjBackdropKey) return;
            holder.style.backgroundColor = new StyleColor(ResolveScorerPortraitClubFill(club));
            try
            {
                var pixels = new Color32[width * height];
                for (int y = 0; y < height; y++)
                {
                    // Sample the web's 145-degree gradient. Unity starts at the bottom.
                    float fromTop = height - y - .5f, dy = fromTop - 20f;
                    for (int x = 0; x < width; x++)
                    {
                        float h = ((x + .5f) * .573576f + fromTop * .819152f) /
                            (width * .573576f + height * .819152f);
                        float light = Math.Max(0f, 1f - h / .46f) * .28f;
                        float deep = Math.Max(0f, (h - .46f) / .54f) * .72f;
                        // Quiet watermark, radius 48 and centre (110, 40) in card pixels.
                        float dx = x + .5f - 55f;
                        float ring = .10f * Math.Clamp((104f - Math.Abs(dx * dx + dy * dy - 576f)) / 43f, 0f, 1f);
                        float scale = (1f - light - deep) * (1f - ring);
                        float tint = 255f * (light + (1f - light) * ring) + .5f;
                        float baseInk = deep * (1f - ring);
                        pixels[y * width + x] = new Color32((byte)(r * scale + tint + 6 * baseInk),
                            (byte)(g * scale + tint + 12 * baseInk), (byte)(b * scale + tint + 24 * baseInk), 255);
                    }
                }
                if (_fjBackdrop == null)
                {
                    _fjBackdrop = new Texture2D(width, height, TextureFormat.RGBA32, false);
                    _fjBackdrop.wrapMode = TextureWrapMode.Clamp;
                    _fjBackdrop.filterMode = FilterMode.Bilinear;
                }
                _fjBackdrop.SetPixels32(pixels);
                _fjBackdrop.Apply(false, false);
                SetPicture(holder, _fjBackdrop);
            }
            catch (Exception e)
            {
                ReleaseFjBackdrop();
                Plugin.L.LogInfo("[scorer] portrait uses solid club fill: " + e.GetType().Name);
            }
            _fjBackdropKey = key;
        }

        private void ReleaseFjBackdrop()
        {
            try { if (_fjBackdrop != null) UnityEngine.Object.Destroy(_fjBackdrop); } catch (Exception) { }
            _fjBackdrop = null;
            _fjBackdropKey = -1;
        }

        private void ReleaseFjPlots()
        {
            ReleaseFjBackdrop();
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
                if (index == 0) return _source.Partial == g.Partial && Equal(_source.Season, g.Season) && Equal(_source.Leader, g.Leader);
                if (index == 2) return _source.Ratings.AsSpan().SequenceEqual(g.Ratings);
                if (index == 3) return _source.Shots == g.Shots && _source.Goals == g.Goals;
                if (_source.Games.Count != g.Games.Count) return false;
                for (int i = 0; i < g.Games.Count; i++)
                    if (_source.Games[i].Xg != g.Games[i].Xg || _source.Games[i].G != g.Games[i].G) return false;
                return true;
            }

            internal Texture2D Render(int index, FjGraphs g)
            {
                if (_texture != null && Same(index, g)) return _texture;
                Array.Fill(_pixels, Ink(Paper));
                if (index == 0) Season(g);
                else if (index == 1) Bars(g);
                else if (index == 2) Ratings(g.Ratings);
                else Attempts(g);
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

            private void Dot(double x, double y, double r, int edge, int fill)
            {
                Shape(x, y, r, r, r, edge);
                double inner = Math.Max(0, r - Math.Min(1.25, r * .35));
                Shape(x, y, inner, inner, inner, fill);
            }

            private void Season(FjGraphs g)
            {
                int n = g.Season.Length;
                bool peer = g.Leader?.Length == n;
                double top = 1d + Math.Max(g.Season[n - 1], peer ? g.Leader[n - 1] : 0);
                for (int i = 1; i <= 2; i++) Array.Fill(_pixels, Ink(_palette.Packed(0x20252E)), H * i / 3 * W, W);
                if (peer) Curve(g.Leader, true);
                Curve(g.Season, false);

                void Curve(int[] goals, bool dashed)
                {
                    var ink = Ink(dashed ? _palette.Packed(0x5B9BFF) : Gold);
                    // A partial series begins at the first known cumulative value, not zero.
                    int begin = g.Partial && n > 1 ? 1 : 0;
                    double x0 = 0, y0 = 5 + (begin == 0 ? 0d : (H - 11d) * goals[0] / top), length = 0;
                    for (int i = begin; i < n; i++)
                    {
                        double x1 = (W - 6d) * (i + 1 - begin) / (n - begin), y1 = 5 + (H - 11d) * goals[i] / top;
                        double dx = x1 - x0, dy = y1 - y0, sq = dx * dx + dy * dy, span = Math.Sqrt(sq);
                        for (int y = Math.Max(0, (int)y0 - 2); y < H && y <= y1 + 2; y++)
                        for (int x = Math.Max(0, (int)x0 - 2); x < W && x <= x1 + 2; x++)
                        {
                            double t = Math.Clamp(((x - x0) * dx + (y - y0) * dy) / sq, 0d, 1d);
                            if (dashed && (length + t * span) % 6 >= 3) continue;
                            double a = x - x0 - t * dx, b = y - y0 - t * dy;
                            Pixel(x, y, ink, (dashed ? 1.2 : 1.7) - Math.Sqrt(a * a + b * b));
                        }
                        x0 = x1; y0 = y1; length += span;
                    }
                    if (!dashed) Dot(x0, y0, 4.7, _palette.Packed(0xFFFFFF), Gold);
                }
            }

            private void Bars(FjGraphs g)
            {
                double max = .05, step = (double)W / g.Games.Count;
                foreach (var match in g.Games) max = Math.Max(max, match.Xg);
                for (int i = 0; i < g.Games.Count; i++)
                {
                    var game = g.Games[i];
                    double x = step * (i + .5) - .5, height = (H - 12d) * (game.Xg / max);
                    if (height > 0) Shape(x, height / 2 - .5, Math.Min(11, step * .43), height / 2, 2,
                        i == g.Games.Count - 1 ? _palette.Packed(0x2F6BFF) : _palette.Packed(0x2A3550));
                    if (game.G > 0) Dot(x, height + 5.5, 4.6, _palette.Packed(0xFFFFFF), Gold);
                }
            }

            private void Ratings(double[] points)
            {
                // Same range and order as the web graph. Keep both guides in view even for outliers.
                double low = 5, high = 8.5, step = Math.Min((double)W / points.Length, 40), x0 = (W - step * points.Length) / 2;   // Fable c27 U-2: bars stay together in a wide box
                foreach (double value in points)
                {
                    low = Math.Min(low, value - .5);
                    high = Math.Max(high, value + .25);
                }
                double Y(double value) => (H - 2) * (value - low) / (high - low);
                var guide = Ink(_palette.Packed(FjDim));
                for (int mark = 6; mark <= 7; mark++)
                {
                    int offset = (int)Math.Round(Y(mark)) * W;
                    for (int x = 0; x < W; x += 6) Array.Fill(_pixels, guide, offset + x, Math.Min(3, W - x));
                }
                Array.Fill(_pixels, guide, 0, W);   // baseline under the bars
                for (int i = 0; i < points.Length; i++)
                {
                    double height = Y(points[i]);
                    Shape(x0 + step * (i + .5) - .5, height / 2 - .5, Math.Min(11, step * .33), height / 2, 2,
                        FjRatingInk(points[i]));
                }
            }

            // Aggregate attempts only. These dots are grouped by outcome, not by
            // position or minute. Never substitute the player's total xG for a shot.
            private void Attempts(FjGraphs g)
            {
                int turf = _palette.Packed(0x123222);
                double cx = (W - 1) * .5, cy = (H - 1) * .5;
                Shape(cx, cy, cx, cy, 4, _palette.Packed(0x284250));
                Shape(cx, cy, cx - 1, cy - 1, 3, turf);
                int count = g.Shots.Value;
                if (count <= 0) return;
                int cols = Math.Max(12, (int)Math.Ceiling(Math.Sqrt((W - 8d) * count / (H - 6d))));
                int rows = (count + cols - 1) / cols;
                cols = (count + rows - 1) / rows;
                double step = Math.Min(18, Math.Min((W - 8d) / cols, (H - 6d) / rows));
                double r = Math.Min(5.5, step * .35);
                for (int i = 0; i < count; i++)
                {
                    int row = i / cols, cells = Math.Min(cols, count - row * cols);
                    double x = cx + (i % cols - (cells - 1) * .5) * step;
                    double y = cy + ((rows - 1) * .5 - row) * step;
                    if (!g.Goals.HasValue) Shape(x, y, r, r, r, _palette.Packed(0x7E8CA3));
                    else if (i < g.Goals.Value) Dot(x, y, r, _palette.Packed(0xFFFFFF), Gold);
                    else Dot(x, y, r, _palette.Packed(0x9CC2FF), turf);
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
            bool full = v.Full && !folded;
            SetScorerDisplay(_scorerCompact, !folded && !full);
            SetScorerDisplay(v.Main, full); SetScorerDisplay(v.Side, full && v.WithRank);
            SetScorerDisplay(_scorerFoldLbl, folded);
            v.Grip.style.width = full ? ScorerFjW * v.K : ScorerCardW * InFmCfg.ScaleFactor("scorer");
            v.Grip.style.height = full ? 36 * v.K : Mathf.Max(PpPx(30), 23f / PpPanelScale());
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

        private void ClearScorerTextCaches()
        {
            _scorerMinCache = _scorerScHomeCache = _scorerScHsCache = _scorerScAsCache = _scorerScAwayCache = null;
            _scorerKindCache = _scorerStreakCache = _scorerTodayCache = _scorerFormCapCache = _scorerVsOppCache = null;
            _scorerInitCache = _scorerNoCache = _scorerNameCache = _scorerNoteKindCache = _scorerNoteTextCache = _scorerMsKindCache = _scorerMsTextCache = null;
            _scorerAstNameCache = _scorerAstSeaCache = _scorerAstMetaCache = null;
            for (int i = 0; i < ScorerMaxTags; i++) _scorerTagCache[i] = null;
            for (int i = 0; i < ScorerTileCount; i++) _scorerTileCapCache[i] = _scorerTileValCache[i] = _scorerTileSubCache[i] = null;
            for (int i = 0; i < ScorerFormMax; i++) _scorerFormStates[i] = 0;
        }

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

        private void SetScorerText(Label label, ref string cache, string value)
        {
            if (label == null) return;
            value ??= ""; if (value == cache) return;
            cache = value; label.text = NoEmoji(value); _scorerUpdates++;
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
            _fjView = null; _scorerCompact = null; _scorerBoundFace = null;
            _scorerHolder = _scorerCard = _scorerHeadRow = _scorerBodyWrap = _scorerHeroRow = _scorerPhotoBox = _scorerPhoto = _scorerSilhouette = null;
            _scorerTodayRow = _scorerFormOppRow = _scorerFormGroup = _scorerNoteRow = _scorerMsRow = _scorerAstRow = null;
            for (int i = 0; i < ScorerTileCount; i++) { _scorerTiles[i] = null; _scorerTileCap[i] = _scorerTileVal[i] = _scorerTileSub[i] = null; }
            for (int i = 0; i < ScorerFormMax; i++) { _scorerFormDots[i] = null; _scorerFormDotLbls[i] = null; _scorerFormStates[i] = 0; }
            for (int i = 0; i < ScorerMaxTags; i++) _scorerTagPills[i] = null;
            _scorerKindPill = _scorerStreakPill = null;
            _scorerMinLbl = _scorerScoreHome = _scorerScoreHs = _scorerScoreDash = _scorerScoreAs = _scorerScoreAway = null;
            _scorerInitLbl = _scorerNo = _scorerName = _scorerTodayVal = _scorerFormCap = _scorerVsOppLbl = null;
            _scorerNoteKind = _scorerNoteText = _scorerMsKind = _scorerMsText = _scorerAstName = _scorerAstSea = _scorerAstMeta = _scorerFoldLbl = null;
            ClearScorerTextCaches();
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
