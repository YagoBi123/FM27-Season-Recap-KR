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

        private const float ScorerSideX = 18f;
        private const float ScorerCompactH = 68f;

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
        // replay-fill-v1 (PC kc43 Millar 22′: FM replay ran past the 12 s card, the web fill came after it closed): while FM replays the goal and the card still waits for its fill, its age stands still (≤25 s extra).
        private bool _scorerFillWait; private double _scorerReplayExtra; private DateTime _scorerAgeTick = DateTime.MinValue;
        private bool _scorerPreloadDone, _scorerShowing, _scorerPendingGoal, _scorerGoalPen;
        private bool _scorerPreviewMode, _scorerPreviewSparse;
        private string _scorerFaceWhyKey;
        private string _scorerBuiltPlace, _scorerHomeRaw, _scorerAwayRaw, _scorerActiveName, _scorerActiveFaceKey;
        private string _scorerWaitWho, _scorerWaitAst, _scorerWaitMinRaw, _scorerPreviewKey;
        private FjData _scorerWaitFj;
        private string _scorerFaceAsked;
        private readonly GoalCounts _scorerCounts = new(), _scorerTheirCounts = new();
        private bool _scorerTheirs, _scorerOwnGoal, _scorerOfficial;
        private bool OpponentPortrait => _scorerTheirs && !_scorerOwnGoal;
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

        private InFmLook ResolveScorerWebLook() => FamilyLook("scorer");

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
        private const float ScorerTopInset = 78f;
        private float ScorerSafeTop() => PpPx(ScorerTopInset);
        private void ComputeScorerDefaultPos(out float wantX, out float wantY)
        {
            wantX = _scorerPlace == "tc" ? 0f : PpPx(ScorerSideX);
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
                if (_effectClearScorer != 0 && Environment.TickCount64 - _effectClearScorer >= 1500)
                {
                    _effectClearScorer = 0;
                    var dipNow = LiveMatch.CardNow is { } dc ? HoldForSpoiler(DateTime.UtcNow, dc) : default;
                    int dh = Whole(dipNow.Hs), da = Whole(dipNow.As);
                    if (dh >= 0 && da >= 0 && (dh < _scorerHs || da < _scorerAs))
                    {
                        _scorerWaitWho = _scorerWaitAst = _scorerFaceAsked = null;
                        _scorerWaitFj = null;
                        DismissInFmScorer();
                    }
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

                // Reuse the released-incident resume path. A preference change must
                // not rebuild other overlays, restart the clock or bypass the verdict.
                if (_fjView != null && _scorerSteps == null && _fjView.Style != R3Style("scorer") && !R3KickHold())
                    RefreshScorerLook();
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
                        _scorerTheirs = _scorerOwnGoal = false;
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
                RetryShownScorerFace(now);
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
            string sampleWho = !sparse ? "Mamadou Doumbia" :
                LiveHub.LastSeasonData?.Players is { Count: > 0 } pls && !string.IsNullOrWhiteSpace(pls[0]?.Name)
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
                    T = 56,
                    Who = sampleWho,
                    Tags = new[] { "해트트릭" },
                    Sea = new FjData.Season { G = 9, Apps = 9 },
                    Lg = new FjData.League { N = 3, Rk = 3, Tie = true },
                    Race = "공동 1위 Wright 4골 · 1골 차",
                    Tdy = new FjData.Today { G = 3, Sh = 4, Xg = 1.21, R = 9.2 }
                };
            ShowInFmScorer(sampleWho, "", sparse ? "34′" : "56′", sampleFj.T, raw, sampleFj);
        }

        private void ResetScorerMatch(string home, string away)
        {
            _momentReleasedAt = DateTime.MinValue;
            _scorerTheirs = _scorerOwnGoal = false;
            _scorerMatchKey = OverlayMatchKey;
            _scorerHomeRaw = home; _scorerAwayRaw = away; _scorerHs = _scorerAs = -1;
            _scorerCounts.Clear(); _scorerTheirCounts.Clear(); _scorerDip.Clear(); _scorerLastMenCount = _scorerUploadIndex = 0;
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
                    _scorerCounts.Clear(); _scorerTheirCounts.Clear();
                }
                return;
            }
            int ours = c.MineHome ? hs : @as, opposing = c.MineHome ? @as : hs;
            int prior = c.MineHome ? _scorerHs : _scorerAs, priorOpp = c.MineHome ? _scorerAs : _scorerHs;
            int dipMin = LiveMatch.ClockSeconds(c.Min); dipMin = dipMin < 0 ? -1 : dipMin / 60;
            if (_scorerDip.Hold(now, _scorerHs, _scorerAs, hs, @as, dipMin)) return;   // dip-guard-v1
            if ((hs > _scorerHs || @as > _scorerAs) && _scorerDip.QuietRestore(now, hs, @as, dipMin))
            {
                try { Plugin.L.LogInfo($"[infm-scorer] restore {_scorerHs}-{_scorerAs} → {hs}-{@as} (dip, no card)"); } catch (Exception) { }
                _scorerHs = hs; _scorerAs = @as;
                _scorerCounts.ScorerDelta(ours, _scorerMenBuf, _scorerLastMenCount);
                if (_goalTheirs) _scorerTheirCounts.ScorerDelta(opposing, _scorerMenBuf, 0, theirs: true);
                return;
            }
            bool rollback = hs < _scorerHs || @as < _scorerAs;
            if (rollback && _scorerHs >= 0) { try { Plugin.L.LogInfo($"[infm-scorer] rollback {_scorerHs}-{_scorerAs} → {hs}-{@as}"); } catch (Exception) { } }   // Fable c61: see if the dip reaches the core too
            if (hs != _scorerHs || @as != _scorerAs)
            {
                if (_scorerShowing || _scorerResume || _scorerBind != null) DismissInFmScorer();
                _scorerTheirs = prior >= 0 && LatestGoalAgainst(c.MineHome, hs, @as, prior, priorOpp);
                _scorerOwnGoal = _scorerOfficial = false;
                _scorerPendingGoal = !quietNow && !rollback && prior >= 0 &&
                    (_scorerTheirs ? _goalTheirs : ours > prior);
                _scorerHs = hs; _scorerAs = @as; _scorerRepair = false;
                _scorerWaitWho = _scorerWaitAst = _scorerFaceAsked = null;
                _scorerWaitFj = null;
                if (ours < prior) _scorerCounts.Clear(rollback: true);
                if (opposing < priorOpp) _scorerTheirCounts.Clear(rollback: true);
                if (_goalTheirs && (priorOpp < 0 || opposing < priorOpp))
                    _scorerTheirCounts.ScorerDelta(opposing, _scorerMenBuf, 0, theirs: true);
                if (_scorerPendingGoal)
                {
                    if (!_scorerTheirs)
                    {
                        _scorerGoalPrevOur = prior;
                        _scorerGoalPrevOpp = priorOpp;
                    }
                    _scorerBindDate = LiveMatch.MatchNow?.date;
                    _scorerBindHome = c.MineHome;
                    _scorerGoalAt = now; _scorerReplayHeld = 0; _scorerReplayTick = now;
                    _scorerWaitMinRaw = CardMinute(c.Min, c.Period);
                    (_scorerTheirs ? _scorerTheirCounts : _scorerCounts).Begin(now, _scorerWaitMinRaw,
                        ours - prior + opposing - priorOpp == 1);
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
                    var priorFeed = _scorerWaitFj;
                    string min = priorFeed?.Card?.Score?.Min ?? _scorerWaitMinRaw;
                    ShowInFmScorer(_scorerWaitWho, _scorerWaitAst ?? "", min,
                        priorFeed?.T ?? FirstMinuteNumber(min), c, priorFeed, resume: true);
                }
            }

            // A held goal has no public change in individual totals.
            var match = LiveMatch.MatchNow;
            if (match == null || Whole(match.hs) != hs || Whole(match.@as) != @as) return;
            _scorerCounts.CheckWithdrawal(c.MineHome, ours, prior);
            if (_goalTheirs) _scorerTheirCounts.CheckWithdrawal(!c.MineHome, opposing, priorOpp);
            if (!_scorerPendingGoal && !_scorerShowing && _scorerBind == null)
            {
                if (opposing == priorOpp || prior < 0) _scorerCounts.ScorerDelta(ours, _scorerMenBuf, _scorerLastMenCount);
                return;
            }
            bool scoringHome = c.MineHome != _scorerTheirs;
            var counts = _scorerTheirs ? _scorerTheirCounts : _scorerCounts;
            string delta = _scorerTheirs ? counts.ScorerDelta(opposing, _scorerMenBuf, 0, theirs: true)
                : counts.ScorerDelta(ours, _scorerMenBuf, _scorerLastMenCount);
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
            var info = LiveMatch.LastGoalNow(scoringHome);
            if (info is { } ev && IsMatchFinished(ev.Done, c.Period, c.Min))
            { DismissInFmScorer(); return; }

            var verdict = ResolveGoalVerdict(now, scoringHome, hs, @as, info, delta, c.Scorers, counts, _scorerTheirs);
            if (verdict == null) return;
            string who = verdict.Name.Who;
            var fj = verdict.Feed;
            bool changed = _scorerWaitWho != null && (who == null || (_scorerTheirs
                ? !string.Equals(_scorerWaitWho, who, StringComparison.OrdinalIgnoreCase) ||
                    _scorerOwnGoal != verdict.Name.OwnGoal || _scorerWaitAst != verdict.Assist ||
                    (!_scorerOfficial && (verdict.Name.Official || delta != null)) || _scorerWaitMinRaw != (verdict.OfficialMinute ?? verdict.Minute)
                : !SameScorer(_scorerWaitWho, who)));
            bool correctedAssist = verdict.Name.Official && (_scorerWaitAst != verdict.Assist ||
                (_scorerWaitFj != null && fj == null && !string.IsNullOrWhiteSpace(_scorerWaitFj.Card?.Ast?.Name)));
            // A first official assist can fill a released goal in place. A withdrawal,
            // different player, own goal or disputed name still takes the full repair path.
            if (!changed && correctedAssist && !verdict.Name.OwnGoal && !_scorerTheirs &&
                _scorerShowing && !_scorerPendingGoal && _scorerBind == null && _fjView?.Pair?.Active == true &&
                string.IsNullOrWhiteSpace(_scorerWaitAst) && ScorerNamed(verdict.Assist) &&
                SameScorer(_scorerActiveName, who) && StillReleasedGoal(now, _scorerBindDate,
                    _scorerHomeRaw, _scorerAwayRaw, _scorerBindHome, _scorerHs, _scorerAs))
            {
                string min = fj?.Card?.Score?.Min ?? verdict.OfficialMinute ?? _scorerWaitMinRaw;
                var enriched = fj?.Card ?? NativeScorerFj(who, verdict.Assist, min, fj, c);
                if (enriched != null && FjKnownAssist(enriched).Length > 0)
                {
                    _scorerWaitAst = verdict.Assist;
                    _scorerWaitFj = fj;
                    _scorerOfficial = true;
                    ClearScorerRace();
                    _scorerBind = BindScorerFj(FjLiveFix(enriched), fj, identityBound: true).GetEnumerator();
                    return;
                }
            }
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
            if (verdict.Name.OwnGoal && !_scorerTheirs)
            {
                DismissInFmScorer();
                _scorerWaitWho = _scorerWaitAst = null;
                _scorerWaitFj = null;
                return;
            }
            if (!_scorerPendingGoal)
            {
                // The lineup can trail the incident. Check it once more on the existing
                // goal poll, only after the fixture, score and identity guards above.
                if (OpponentPortrait && _scorerShowing && _scorerBind == null && _fjView?.PendingOpponent is { } pending &&
                    (now - _scorerShownAt).TotalSeconds >= 2 && !InFmStatsHeld &&
                    StillReleasedGoal(now, _scorerBindDate, _scorerHomeRaw, _scorerAwayRaw, _scorerBindHome, hs, @as))
                    BindOpponentTiles(pending, retry: true);
                RefreshScorerModel(fj);
                return;
            }
            if (who == null)
            {
                if (!_scorerRepair && elapsed >= ScorerIncidentWaitMax) SkipScorer();
                return;
            }
            if (_scorerWaitWho == null) _scorerNameAt = now;
            _scorerOwnGoal = verdict.Name.OwnGoal;
            _scorerOfficial = verdict.Name.Official;
            _scorerWaitWho = who;
            _scorerWaitAst = verdict.Assist;
            _scorerWaitMinRaw = verdict.OfficialMinute ?? verdict.Minute;
            _scorerWaitFj = fj;

            // Resolve the preloaded texture before either layout becomes visible.
            string key = ScorerFaceKey(fj, who);
            if (!TryLookupCachedScorerFace(key, who, out _, OpponentPortrait))
            {
                if (_scorerPreloadTask == null && _scorerUploadQueue == null && _scorerFaceAsked != key)
                {
                    _scorerFaceAsked = key;
                    TryStartScorerFacePreload(now, c.Home, c.Away, key);
                }
                // photo-cap-v1 (jacob 12-16 '확인 중 너무 오래 · 왼쪽 위 안 나와'): a known name never waits more than 2.5 s for its photo;
                //   the card shows now and the face binds when it lands (late-bind path in TickScorerFace). Never skip a named goal.
                if (!_scorerTheirs && !_scorerRepair && elapsed < ScorerIncidentWaitMax && (_scorerPreloadTask != null || _scorerUploadQueue != null) && (now - _scorerNameAt).TotalSeconds < 2.5)
                    return;
            }
            if (!_scorerTheirs && !_scorerRepair && fj?.Card == null && (now - _scorerNameAt).TotalSeconds < ScorerFjWaitMax && elapsed < ScorerIncidentWaitMax) return;
            _scorerPendingGoal = false;
            string minute = fj?.Card?.Score?.Min ?? _scorerWaitMinRaw;
            _scorerGoalPen = !_scorerTheirs && ScorerMarkedPen(c.Scorers, who, minute);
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
            if (_scorerTheirs) { LogTheirGoal(DateTime.UtcNow, skipped: true); return; }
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
        // dip-guard-v1 (Fable on opp-goal-v1, PC m11 90' 3-3 -> 2-3 -> 3-3): a lower score must be seen on 2+ looks
        // over 1.5 s before the band/card treat it as VAR; a rise back to the pre-drop score within 30 s restores quietly.
        private sealed class ScoreDipGuard
        {
            private int _hs = -1, _as = -1, _looks, _dropHs = -1, _dropAs = -1, _dropMin = -1;
            private DateTime _seenAt, _dropAt;
            internal void Clear() { _looks = 0; _hs = _as = _dropHs = _dropAs = -1; }
            internal bool Hold(DateTime now, int curHs, int curAs, int hs, int @as, int min)
            {
                if (curHs < 0 || curAs < 0 || (hs >= curHs && @as >= curAs)) { _looks = 0; return false; }
                if (_looks == 0 || hs != _hs || @as != _as) { _hs = hs; _as = @as; _seenAt = now; _looks = 1; return true; }
                _looks++;
                if ((now - _seenAt).TotalSeconds < 1.5) return true;
                _looks = 0; _dropHs = curHs; _dropAs = curAs; _dropAt = now; _dropMin = min;
                return false;
            }
            // dip-guard-v1b (Fable S-1): also within 3 match minutes, so a real VAR + the next real goal at fast speed still shows
            internal bool QuietRestore(DateTime now, int hs, int @as, int min)
            {
                if (_dropHs < 0 || hs != _dropHs || @as != _dropAs || (now - _dropAt).TotalSeconds > 30) return false;
                if (min >= 0 && _dropMin >= 0 && min - _dropMin > 3) { _dropHs = _dropAs = -1; return false; }
                _dropHs = _dropAs = -1;
                return true;
            }
        }
        private readonly ScoreDipGuard _scorerDip = new();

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

            internal void CheckWithdrawal(bool home, int score, int previous)
            {
                if (AfterVar && score <= previous && LiveMatch.LastGoalNow(home) is { } old && old.Count > score)
                    StaleIncident();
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

            internal string ScorerDelta(int ours, LiveMatch.PlayerSnap[] rows, int lastCount, bool theirs = false)
            {
                if (Score == ours && Goals.Count >= lastCount) return null;
                int count = CopyGoalMen(rows, theirs), sum = 0;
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
                var last = name.AsSpan(sp + 1);
                for (int i = 0; i < count; i++)
                {
                    string player = _scorerMenBuf[i].Name?.Trim();
                    if (!ScorerNamed(player)) continue;
                    bool shortName = sp < 0 || (initial && char.ToUpperInvariant(player[0]) == char.ToUpperInvariant(name[0]));
                    if (!string.Equals(player, name, StringComparison.OrdinalIgnoreCase) &&
                        !(shortName && LastPersonSpan(player).Equals(last, StringComparison.OrdinalIgnoreCase))) continue;
                    if (found != null) return null;
                    found = player;
                }
                if (found == null) return null;
            }
            return NativeScorerName(found);
        }

        // Keep read-only artwork lookups separate from the scorer delta buffer.
        private readonly LiveMatch.PlayerSnap[] _scorerShirtMen = new LiveMatch.PlayerSnap[24];
        private static int CopyGoalMen(LiveMatch.PlayerSnap[] rows, bool theirs)
        {
            if (!theirs) return LiveMatch.CopyOurMen(rows);
            var m = LiveMatch.MatchNow;
            // Use the already published match rows, without expanding a clipped
            // opponent name through our squad's alias list.
            var men = m == null ? null : m.mineHome ? m.aMen : m.hMen;
            if (men == null || men.Count > rows.Length) return 0;
            int n = 0;
            foreach (var p in men)
            {
                if (p == null) continue;
                rows[n++] = new LiveMatch.PlayerSnap { Name = p.name, No = p.no ?? 0,
                    Goals = p.goals ?? -1, HasGoals = p.goals is >= 0 };
            }
            return n;
        }

        // Called only on a released scorer/band bind. A surname collision has no badge.
        private string ScorerShirt(string rawName, bool theirs = false)
        {
            if (string.IsNullOrWhiteSpace(rawName)) return null;
            string player = rawName.Trim();
            int count = CopyGoalMen(_scorerShirtMen, theirs);
            int match = -1, best = 0;
            for (int i = 0; i < count; i++)
            {
                var candidate = _scorerShirtMen[i].Name;
                int quality = FjPersonMatch(candidate, player);
                if (quality == 0 || quality < best) continue;
                match = quality == best ? -1 : i;
                best = quality;
            }
            if (match < 0) return null;
            int number = _scorerShirtMen[match].No;
            return number is > 0 and <= 999 ? FjNum(number) : null;
        }

        // Mirror the scorer board's exact / initial / unique surname preference.
        private static int FjPersonMatch(string row, string target)
        {
            if (string.IsNullOrWhiteSpace(row) || string.IsNullOrWhiteSpace(target)) return 0;
            row = row.Trim(); target = target.Trim();
            if (row.Equals(target, StringComparison.OrdinalIgnoreCase)) return 3;
            if (row.Length > 2 && row[1] == '.' && row[2] != ' ') row = row.Insert(2, " ");
            if (target.Length > 2 && target[1] == '.' && target[2] != ' ') target = target.Insert(2, " ");
            if (!LastPersonSpan(row).Equals(LastPersonSpan(target), StringComparison.OrdinalIgnoreCase)) return 0;
            int a = row.LastIndexOf(' '), b = target.LastIndexOf(' ');
            if (a < 0 || b < 0) return 1;
            return (row.AsSpan(0, a).TrimEnd('.').Length == 1 || target.AsSpan(0, b).TrimEnd('.').Length == 1)
                && char.ToUpperInvariant(row[0]) == char.ToUpperInvariant(target[0]) ? 2 : 0;
        }

        private static ReadOnlySpan<char> LastPersonSpan(string raw)
        {
            var text = raw.AsSpan().Trim();
            int sp = text.LastIndexOf(' ');
            return sp >= 0 ? text.Slice(sp + 1).Trim() : text;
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

            var last = LastPersonSpan(trimmed);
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
                    if (!LastPersonSpan(pName).Equals(last, StringComparison.OrdinalIgnoreCase)) continue;
                    if (hasInitial && (trimmed.IndexOf(' ') > 2 || char.ToUpperInvariant(pName[0]) != firstInit)) continue;
                    if (bestMatch != null) { ambiguous = true; return (null, null); }
                    bestMatch = pName;
                }
                if (bestMatch != null) return (bestMatch, LiveHub.FaceByName(bestMatch));
            }
            return (null, null);
        }

        // Only use a verified popup ID or a unique exact name + club in the
        // already loaded scouting lists. Never key an opponent by a squad alias.
        private (string Key, ArtworkImage Image) OpponentFace(string raw)
        {
            var v = _goalVerdict;
            if (v == null || !v.Against || v.Name.OwnGoal || v.Serial != GoalEffectSerial ||
                string.IsNullOrWhiteSpace(raw) || !string.Equals(raw, v.Name.Who, StringComparison.OrdinalIgnoreCase))
                return default;
            if (v.PhotoName == raw) return (v.PhotoKey, v.Photo);
            var data = LiveHub.LastSeasonData;
            var art = data?.Artwork;
            if (art == null) return default;
            v.PhotoName = raw;
            v.PhotoKey = null;
            v.Photo = null;
            uint? id = string.Equals(raw, v.PopupName, StringComparison.OrdinalIgnoreCase) ? v.PopupId : null;
            if (!id.HasValue)
            {
                string club = v.Home ? _scorerHomeRaw : _scorerAwayRaw;
                bool MatchList(List<PlayerSeason> players)
                {
                    if (players != null)
                        foreach (var p in players)
                        {
                            if (p?.PersonId is not uint pid || !string.Equals(raw, p.Name, StringComparison.OrdinalIgnoreCase) ||
                                !string.Equals(club, p.ClubName, StringComparison.OrdinalIgnoreCase)) continue;
                            if (id.HasValue && id != pid) return false;
                            id = pid;
                        }
                    return true;
                }
                if (string.IsNullOrWhiteSpace(club) || !MatchList(data.Shortlist) ||
                    !MatchList(data.SearchList) || !MatchList(data.ScoutedList)) return default;
            }
            if (id == null || art.Face(id) is not { } img || ReferenceEquals(img, art.Kit)) return default;
            v.PhotoKey = "opp/" + id.Value.ToString(CultureInfo.InvariantCulture);
            v.Photo = img;
            return (v.PhotoKey, img);
        }

        private bool TryLookupCachedScorerFace(string faceKey, string scorerRaw, out Texture2D tex, bool theirs = false)
        {
            if (theirs)
            {
                tex = null;
                var (key, art) = OpponentFace(scorerRaw);
                return key != null && ((art?.Contents != null && _scorerPortraitSources.TryGetValue(art.Contents, out tex))
                    || _scorerFaces.TryGetValue(key, out tex)) && tex != null;
            }
            bool Cached(string name, out Texture2D face)
            {
                face = null;
                if (string.IsNullOrWhiteSpace(name)) return false;
                string raw = name.Trim();
                // Do not attach an old surname alias to a corrected goal. Only the
                // roster resolver may expand an abbreviation, and only uniquely.
                var (full, image) = ResolveLiveHubFace(raw, out bool ambiguous);
                if (ambiguous) return false;
                // face-stale-v1 (jacob 12-17 '얼굴들이 다 안나와 3골다'): FM's artwork is rebuilt several times before kick-off and
                //   every rebuild makes new Lazy sources, so a face cached under the old source was never found again.
                //   The resolved name is the second key.
                if (image?.Contents != null && _scorerPortraitSources.TryGetValue(image.Contents, out face) && face != null) return true;
                return _scorerFaces.TryGetValue(full ?? raw, out face) && face != null;
            }
            if (Cached(faceKey, out tex)) return true;
            return scorerRaw != faceKey && Cached(scorerRaw, out tex);
        }

        // The de-dup sets never leave the main thread. A nonempty work list is
        // transferred to a worker exactly once, including across match resets.
        private readonly HashSet<string> _preloadNames = new(StringComparer.OrdinalIgnoreCase);
        private readonly HashSet<Lazy<byte[]>> _preloadSources = new();
        private List<(string Name, ArtworkImage Image)> _preloadScratch;

        private void TryStartScorerFacePreload(DateTime now, string home, string away, string extraName)
        {
            int count = LiveMatch.CopyOurMen(_scorerMenBuf);
            if (_scorerPreloadDone && extraName == null && count == _scorerLastMenCount) { _scorerNextPreloadTry = now.AddSeconds(2); return; }
            _scorerLastMenCount = count;
            var seen = _preloadNames;
            var sources = _preloadSources;
            var requests = _preloadScratch ??= new List<(string Name, ArtworkImage Image)>(Math.Max(8, count + 4));
            try
            {
                void AddCandidate(string raw)
                {
                    if (string.IsNullOrWhiteSpace(raw)) return;
                    var (resolvedKey, img) = extraName != null && OpponentPortrait ? OpponentFace(raw) : ResolveLiveHubFace(raw);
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
                        if (art2 != null)
                        {
                            if (_scorerHomeLogo == null && MatchCrest(sd2, art2, true, home) is { } hl) requests.Add((ScorerHomeKey, hl));
                            if (_scorerAwayLogo == null && MatchCrest(sd2, art2, false, away) is { } al) requests.Add((ScorerAwayKey, al));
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
                _preloadScratch = null;
                _scorerPreloadTask = DecodeScorerBatch(home, away, requests);
            }
            finally
            {
                seen.Clear();
                sources.Clear();
                _preloadScratch?.Clear();
            }
        }

        private static Task<(string Home, string Away, List<(string Name, ArtworkImage Image, ArtworkPixels Pixels, Exception Error)> Results)>
            DecodeScorerBatch(string home, string away, List<(string Name, ArtworkImage Image)> requests)
        {
            return Task.Run(() =>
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
                if (_scorerShowing && OpponentPortrait && _scorerBoundFace == null && _fjView?.Face != null)
                    ApplyScorerFace(null);
                RefreshBandArtwork();
                return;
            }
            if (item.Name == ScorerCrestKey)
            {
                _scorerCrest = tex;
                if (_scorerShowing && _fjView != null) BindScorerTeamLogos();
                RefreshBandArtwork();
                return;
            }
            _scorerFaces[item.Name] = tex;
            RefreshBandArtwork();
            try { tex.wrapMode = TextureWrapMode.Clamp; tex.filterMode = FilterMode.Bilinear; }
            catch (Exception) { } // optional sampler interop, the texture is already usable

            if (_scorerShowing && _scorerBoundFace == null && _fjView?.Face != null && TryLookupCachedScorerFace(_scorerActiveFaceKey, _scorerActiveName, out var activeTex, OpponentPortrait))
                ApplyScorerFace(activeTex);
        }

        // face-retry-v1: a card on screen without its photo asks for that one face again every 3 s (≤ 4 times per scorer),
        //   the same way the pp board retries a missing face. One small decode off-thread, one upload.
        private DateTime _scorerFaceRetryAt;
        private int _scorerFaceRetries;
        private string _scorerFaceRetryKey;
        private void RetryShownScorerFace(DateTime now)
        {
            if (!_scorerShowing || _scorerPreviewMode || _scorerBoundFace != null || _fjView?.Face == null) return;
            string q = !string.IsNullOrWhiteSpace(_scorerActiveFaceKey) ? _scorerActiveFaceKey : _scorerActiveName;
            if (string.IsNullOrWhiteSpace(q)) return;
            if (_scorerFaceRetryKey != q) { _scorerFaceRetryKey = q; _scorerFaceRetries = 0; _scorerFaceRetryAt = now.AddSeconds(1); }
            if (now < _scorerFaceRetryAt || _scorerFaceRetries >= 4 || _scorerPreloadTask != null || _scorerUploadQueue != null) return;
            _scorerFaceRetryAt = now.AddSeconds(3); _scorerFaceRetries++;
            if (TryLookupCachedScorerFace(_scorerActiveFaceKey, _scorerActiveName, out var tex, OpponentPortrait)) { ApplyScorerFace(tex); return; }
            RefreshActiveScorerFace(now);   // logs '[fj-face]' once
            TryStartScorerFacePreload(now, _scorerHomeRaw, _scorerAwayRaw, q);
        }

        private void ApplyScorerFace(Texture2D tex)
        {
            // A crest must not suppress the normal face retry or late upload.
            _scorerBoundFace = tex;
            if (tex != null)
            {
                SetFacePicture(_fjView.Face, tex);
                SetFacePicture(_fjView.SmallFace, tex);
            }
            else if (OpponentPortrait)
            {
                var logos = ScorerTeamLogos();
                tex = _fjView.AwaySide ? logos.Away : logos.Home;
                if (tex != null)
                {
                    ClearFaceFit(_fjView.Face);
                    ClearFaceFit(_fjView.SmallFace);
                    SetPicture(_fjView.Face, tex);
                    SetPicture(_fjView.SmallFace, tex);
                }
            }
            SetScorerDisplay(_fjView.SmallFace, tex != null);
            SetScorerDisplay(_fjView.SmallInitials, tex == null);
            SetScorerDisplay(_fjView.Face, tex != null);
            SetScorerDisplay(_fjView.Initials, tex == null);
            if (_fjView.GroundKit != null) SetScorerDisplay(_fjView.GroundKit, tex == null && !OpponentPortrait);
        }

        private void RefreshActiveScorerFace(DateTime now)
        {
            if (_fjView?.Face == null || _fjView.Initials == null) return;
            bool got = TryLookupCachedScorerFace(_scorerActiveFaceKey, _scorerActiveName, out var tex, OpponentPortrait);
            ApplyScorerFace(got ? tex : null);
            if (got || _scorerTheirs) return;
            string queryName = !string.IsNullOrWhiteSpace(_scorerActiveFaceKey) ? _scorerActiveFaceKey : _scorerActiveName;
            // face-why-v1 (jacob live 12-17 Cartwright 'HC' initials): one line per scorer that has no photo yet.
            if (!_scorerPreviewMode && !string.IsNullOrWhiteSpace(queryName) && _scorerFaceWhyKey != queryName)
            {
                _scorerFaceWhyKey = queryName;
                try
                {
                    var (rk, img) = ResolveLiveHubFace(queryName, out bool amb);
                    Plugin.L.LogInfo(FormattableString.Invariant(
                        $"[fj-face] no photo yet who='{_scorerActiveName}' key='{_scorerActiveFaceKey}' resolved='{rk}' img={(img == null ? "none" : img.Contents == null ? "no-src" : img.Contents.IsValueCreated ? (img.Contents.Value == null ? "no-bytes" : "read") : "not-read")} ambiguous={amb} srcCached={(img?.Contents != null && _scorerPortraitSources.ContainsKey(img.Contents))} faces={_scorerFaces.Count} preload={(_scorerPreloadTask != null ? "running" : _scorerUploadQueue != null ? "uploading" : _scorerPreloadDone ? "done" : "none")} squad={LiveHub.LastSeasonData?.Players?.Count ?? -1}"));
                }
                catch (Exception) { }
            }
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
            _scorerFillWait = false;
        }

        private IEnumerable<int> RefreshScorerSteps(FjData next)
        {
            _scorerActiveFaceKey = ScorerFaceKey(next, _scorerActiveName);
            // The new immutable envelope is already matched to this released goal.
            // A late table may change the ribbon but never the centre or either clock.
            var corrected = FjLiveFix(next.Card);
            ResolveScorerMoment(corrected, next, _momentPeriod);
            foreach (int step in BindScorerFj(corrected, next)) yield return step;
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
            var counts = _scorerTheirs ? _scorerTheirCounts : _scorerCounts;
            if (!_scorerPreviewMode && LiveMatch.LastGoalNow(home) is { } current && current.Count == ours &&
                !current.OwnGoal && (_scorerTheirs
                    ? counts.Current(current.Scorer, current.Min) && FjPersonMatch(current.Scorer, name) > 0
                    : string.Equals(current.Scorer?.Trim(), name.Trim(), StringComparison.OrdinalIgnoreCase)))
            {
                int incidents = LiveMatch.GoalsInMatchBy(home, current.Scorer);
                if (incidents > 0 && incidents <= ours) return incidents;
            }
            if (feed > 0 && feed <= ours) return feed;
            if (!_scorerPreviewMode && counts.Score == ours &&
                counts.Goals.TryGetValue(name.Trim(), out int observed) && observed > 0 && observed <= ours)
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

        // One decision per released goal or verified replacement envelope. Folding
        // and resizing only lay out the cached strings. No polling in the banner.
        private FjMoment _scorerMoment;
        private string _momentPeriod;
        private bool _momentResolved, _momentOnScreen, _momentBodyReady;
        private DateTime _momentReleasedAt, _momentUntil;

        private void ResolveScorerMoment(FjCard card, FjData source, string period)
        {
            _momentPeriod = period;
            _momentResolved = true;
            _scorerMoment = _scorerPreviewMode && _scorerPreviewSparse ? null :
                ResolveSharedMoment(card, source, FjTodayGoals(card, source), period,
                    _scorerGoalPrevOur, _scorerGoalPrevOpp, _scorerPreviewMode);
            if (_scorerMoment != null) BindMomentTag(_fjView, LastPersonToken(FjPlain(card.Who.Last)));
        }

        private void BindMomentTag(ScorerFjView v, string last)
        {
            string label = _scorerMoment?.Label;
            if (_scorerMoment?.AssistLead == true && !string.IsNullOrEmpty(_scorerMoment.Who))
                last = FjPlain(_scorerMoment.Who);
            _scorerFoldLbl.text = (string.IsNullOrEmpty(label) ? (_scorerTheirs ? "실점" : "득점") : label) + " · " + v.Minute.text + " " + last;
            if (string.IsNullOrEmpty(label)) return;
            v.SmallAssist.text = label;
            v.SideEm = R3Em(label);
        }

        private bool ShowMomentCentre(DateTime now, FjCard card)
        {
            var m = _scorerMoment;
            var v = _fjView;
            string actor = m.AssistLead ? FjKnownAssist(card) : _scorerActiveName;
            string who = LastPersonToken(FjPlain(actor)).ToUpperInvariant();
            if (who.Length == 0) who = FjPlain(m.Who);
            string no = m.AssistLead ? ScorerShirt(actor) : v.MomentNo;
            if (string.IsNullOrEmpty(no)) no = FjPlain(m.Number);
            if (!ShowGoalMoment(m with { Who = who, Number = no, Minute = FjPlain(v.Minute.text) }, now))
                return false;
            _momentUntil = now.AddMilliseconds(1500);
            _momentOnScreen = true;
            _momentBodyReady = false;
            return true;
        }

        private void HideMomentCentre()
        {
            _momentOnScreen = false;
            ClearGoalMoment();
        }

        private void CancelScorerBind()
        {
            _scorerBind?.Dispose();
            _scorerBind = null;
            _scorerBindResume = false;
            ResetPlotPreparation();
        }

        private void AdvanceScorerBind(DateTime now)
        {
            bool replay = !_scorerPreviewMode && GoalReplay;
            if (_momentUntil != DateTime.MinValue)
            {
                // Let the normal, budgeted bind slices prepare the hidden body.
                // After that there is no work or extra match read until the cut.
                if (_momentOnScreen && (replay || now >= _momentUntil)) HideMomentCentre();
                if (replay && _scorerShowing)
                {
                    // sm2-fix2 (Fable 12-20): FM's replay ends the title; show the card at once like an ordinary goal.
                    _momentUntil = DateTime.MinValue;
                    _momentBodyReady = false;
                    SetScorerDisplay(_scorerCard, true);
                }
                else if (_momentBodyReady && now < _momentUntil) return;
            }
            if (replay) return;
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
            bool reveal = _momentUntil != DateTime.MinValue && _momentBodyReady;
            if (!_scorerBind.MoveNext()) CancelScorerBind();
            if (reveal && _scorerShowing)
            {
                // Both the race and the final layout now belong to this player.
                _momentUntil = DateTime.MinValue;
                _momentBodyReady = false;
                SetScorerDisplay(_scorerCard, true);
            }
        }

        private IEnumerable<int> BindScorerSteps(string scorerRaw, string astRaw, string minRaw, int minNum,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c, FjData fj, bool resume)
        {
            bool theirs = _scorerTheirs && !_scorerPreviewMode;
            bool scoringHome = c.MineHome != theirs;
            bool ownGoal = theirs && _scorerOwnGoal;
            if (theirs) fj = null; // The web envelope and squad season totals describe our players.
            bool sample = _scorerPreviewMode && !_scorerPreviewSparse;
            FjCard model = sample ? PreviewScorerFj() : fj?.Card;
            _scorerActiveName = scorerRaw;
            _scorerActiveFaceKey = sample ? model.Who.FaceKey : ScorerFaceKey(fj, scorerRaw);
            _scorerHot = _scorerLmbWasDown = _scorerDismissAsk = false;
            _scorerCard.style.opacity = new StyleFloat(1f);
            var shown = model ?? FjNameOnly(scorerRaw, ownGoal ? null : astRaw, minRaw, fj,
                c.Home, c.Away, c.Hs, c.As, scoringHome, theirs ? LiveMatch.MatchNow?.comp : null);
            // Release the portrait/name only after the final incident guard below. Hide stale
            // personal details, then expand only when reported facts arrive.
            ResetFjDetails();
            BindFjIdentity(shown, ShowScorerSeason());
            // Reject a correction received during hidden slices, even if the other
            // panel consumed it first. Never dispose the iterator from inside MoveNext.
            if (!_scorerPreviewMode)
            {
                var verdict = ResolveGoalVerdict(DateTime.UtcNow, scoringHome, _scorerHs, _scorerAs,
                    LiveMatch.LastGoalNow(scoringHome), null, c.Scorers, theirs ? _scorerTheirCounts : _scorerCounts, theirs: theirs);
                if (verdict?.Name.Who == null || verdict.Name.OwnGoal != ownGoal ||
                    (theirs ? !string.Equals(verdict.Name.Who, scorerRaw, StringComparison.OrdinalIgnoreCase) : !SameScorer(verdict.Name.Who, scorerRaw)) ||
                    (verdict.Name.Official && verdict.Assist != _scorerWaitAst))
                {
                    _scorerActiveName = _scorerActiveFaceKey = _scorerWaitWho = _scorerWaitAst = null;
                    _scorerWaitFj = null;
                    _scorerPendingGoal = theirs || verdict?.Name.OwnGoal != true;
                    _scorerRepair = resume && _scorerPendingGoal;
                    _scorerNextLook = DateTime.MinValue;
                    yield break;
                }
            }
            // Use the same one native snapshot for both the decision and the card.
            bool native = model == null && !_scorerPreviewMode && !theirs;   // opp-goal rebase: their card never reads our native squad snapshot
            if (native) model = NativeScorerFj(scorerRaw, astRaw, minRaw, fj, c);
            var corrected = theirs ? shown : FjLiveFix(model ?? shown);
            if (theirs) { _scorerMoment = null; _momentResolved = true; }   // special moments are for our goals only
            else if (!resume || !_momentResolved)
                ResolveScorerMoment(corrected, fj, c.Period);
            var now = DateTime.UtcNow;
            RefreshActiveScorerFace(now);
            if (!resume)   // sm2-fix4: a special goal opens a folded card like an ordinary goal
            {
                if (_fjView.Compact && !_mvScorer.Compact) SetScorerMode(false, remember: false);
                bool line = false;   // card-full-v1 (jacob wants the full scorer card; GPT 08's one-line start is not the default)
                if (ScorerHasMover) _mvScorer.StartScorerFold(line);
                else _scorerLine = line && _scorerExpand != null;
            }
            bool folded = ScorerFolded;
            SetScorerFold(folded);
            if (!_scorerPreviewMode)
            {
                _goalPresentation.Take(GoalEffectSerial);
                // Ordinary goals keep the simultaneous centre + card presentation.
            }
            // Repairs, remounts and late evidence may only change the existing card.
            bool fresh = !resume && (_scorerPreviewMode || _scorerGoalAt != _momentReleasedAt);
            if (!_scorerPreviewMode) _momentReleasedAt = _scorerGoalAt;
            // sm2-fix1: no title for this card → the ordinary GOAL! band stays (goal-both-v1).
            bool lead = fresh && !folded && !_fjView.Compact && !string.IsNullOrEmpty(_scorerMoment?.Word)
                && ShowMomentCentre(now, corrected);
            SetScorerDisplay(_scorerCard, !lead);
            _scorerShowing = true;
            if (!resume)
            {
                _scorerShownAt = lead ? _momentUntil : now;
                _scorerHold = GoalPresentation.Hold(true);   // card-full-v1: 12 s for every look (was 5 s outside 방송)
                _scorerFillWait = !theirs && _scorerMoment == null && fj?.Card == null && !_scorerPreviewMode; _scorerReplayExtra = 0; _scorerAgeTick = now;
                if (theirs) LogTheirGoal(now);
            }
            yield return 0;
            if (theirs)
            {
                // Keep the left summary separate from the opponent's live tiles.
                bool season = !ownGoal && ShowScorerSeason() && !FjCup(shown);
                int? today = ownGoal ? null : ConfirmedGoalsToday(scoringHome, scoringHome ? _scorerHs : _scorerAs, scorerRaw, null);
                FjRank rank = null;
                FjLeagueRace race = null;
                if (season)
                {
                    try { race = LiveHub.OpponentLeagueRace(shown, out rank); }
                    catch (Exception) { rank = null; } // Keep the match facts independent of optional boards.
                }
                model = shown with { Rank = rank, Graphs = today.HasValue ? new FjGraphs { Goals = today } : null };
                BindFjHero(model, null, false, season);
                _fjView.Ready = true;
                if (race != null)
                {
                    yield return 0;
                    BindScorerRace(model, true, season, false, race);
                    ReflowScorerRace(_fjView, ScorerFolded);
                }
                yield break;
            }
            if (native)
            {
                if (model != null)
                {
                    BindFjIdentity(model, ShowScorerSeason());
                }
                yield return 0;
            }
            foreach (int step in BindScorerFj(corrected, fj, true)) yield return step;
            if (resume) yield break;
            if (_scorerMoment == null) StartFjIntro(model);
            if (!_scorerPreviewMode)
            {
                // Distinguish an empty sender payload from a renderer fallback in the existing goal log.
                var g = fj?.Card?.Graphs;
                string sender = fj?.Card == null ? fj == null ? "none" : "envelope" : "v" + FjNum(fj.Card.V);
                int plots = model != null && !folded ? _fjView.PlotCount : 0;
                string footer = folded ? "folded" : model == null ? "compact" : plots > 0 ? "graphs" : "fact";
                Plugin.L.LogInfo(FormattableString.Invariant($"[goal-diag card] goal {scorerRaw} {FormatMinute(minRaw)} · name after {(_scorerNameAt - _scorerGoalAt).TotalSeconds:0.##} s · shown at {now:HH:mm:ss.fff}Z · hold {_scorerHold:0.##} s · sender={sender} season={g?.Season?.Length ?? 0} bars={g?.Games?.Count ?? 0} ratings={g?.Ratings?.Length ?? 0} shots={g?.Shots?.ToString(CultureInfo.InvariantCulture) ?? "-"} footer={footer} plots={plots} rank={(fj?.Card?.Rank == null ? "none" : (fj.Card.Rank.G?.Count ?? 0) + "/" + (fj.Card.Rank.A?.Count ?? 0) + (fj.Card.Rank.G?.Exists(r => r != null && r.Me) == true ? " me" : "") + (fj.Card.Rank.A?.Exists(r => r != null && r.As) == true ? " as" : "") + (fj.Card.Rank.Facts?.Count > 0 ? " facts" + fj.Card.Rank.Facts.Count : ""))}"));   // scorer-fit-v1: why rank tiles show or not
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
            v.IntroAt = DateTime.UtcNow;
            if (_scorerSideRace != null) _scorerSideRace.Slide = _clip && _scorerSideRace.Enabled;
            v.From = v.Palette.Ink(FjText);
            v.To = v.Palette.Ink(FjGold);
            var series = card.Graphs?.Season;
            // Only the first goal today can be checked against the last complete fixture.
            if (ShowScorerSeason() && series?.Length >= 2 && card.Wm > 0 && series[^1] == card.Wm &&
                series[^2] == card.Wm - 1 && card.Graphs.Goals == 1)
            {
                var counter = v.SeasonGoals;
                if (counter == null) return;
                string final = counter.text;
                string unit = "골";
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
            if (!_scorerShowing || _momentUntil != DateTime.MinValue) return;
            if (GoalReplay && _scorerFillWait && _scorerReplayExtra < 25 && _scorerAgeTick != DateTime.MinValue)
            {
                double dt = Math.Min(0.5, Math.Max(0, (now - _scorerAgeTick).TotalSeconds));
                _scorerShownAt = _scorerShownAt.AddSeconds(dt); _scorerReplayExtra += dt;
            }
            _scorerAgeTick = now;
            double age = (now - _scorerShownAt).TotalSeconds;
            if (age >= _scorerHold) { DismissInFmScorer(); return; }
            if (_sevenId != null && (_mvScorer.SevenShelved || _mvScorer.Folded)) return;
            _scorerShownFrames++;
            // The first bind already checks the Windows animation preference. Reuse
            // its clock for the 95 ms count and 200 ms fill, never on a refresh.
            if (_fjView.Playing) AnimateFjIntro(_fjView, _sevenId == null || _sevenLook.Broadcast7
                ? (now - _fjView.IntroAt).TotalSeconds : 30d);
            PlaceScorerRace(now);
        }

        private void DismissInFmScorer()
        {
            if (_momentOnScreen) HideMomentCentre();
            _momentUntil = DateTime.MinValue;
            _momentBodyReady = false;
            _scorerMoment = null;
            _momentResolved = false;
            ClearScorerRace();
            CancelScorerBind();
            _scorerPendingGoal = _scorerRepair = false;
            _scorerBoundFace = null; _scorerFaceRetryKey = null;   // Fable c48 S-1: a second goal by the same man gets fresh tries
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
                if (R3KickHold()) return;
                if (_scorerObject == null && _scorerSteps == null && !PrepareInFmDocument("scorer")) return;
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
            // The same document phases as CreateDocument. Only speculative warm-up
            // suspends an inactive host. Live demand consumes any remaining phases now.
            VisualElement root;
            using (var draft = new PendingDocument())
            {
                foreach (string phase in CreateDocumentSteps(OwnName + "InFmScorer", 2.04f, draft))
                    if (_kickRunning) yield return ("scorer", phase);
                (_scorerObject, root, _) = draft.Take(out _scorerSettings);
            }
            _scorerBuiltPlace = _scorerPlace;
            if (_scorerPlace != "bl") offsetY = Mathf.Max(offsetY, ScorerSafeTop());
            _scorerAppliedX = offsetX; _scorerAppliedY = offsetY;
            root.pickingMode = PickingMode.Ignore;

            bool is720 = _scorerBuilt720 = PpPanelScale() < 0.74f;
            _scorerBuiltThin = _uiThin && !_moveBroken;
            var look = ResolveScorerWebLook();
            yield return ("scorer", "CreateDocument");

            float minFs = 12f / PpPanelScale();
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
            foreach (var step in BuildScorerRace(root)) yield return step;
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
            grip.style.position = Position.Absolute;
            bool compact = _mvScorer.Compact;
            float width = (compact ? _fjView.MiniW : _fjView.LargeW) * _fjView.K;
            if ((_moveOn || _uiThin) && !_moveBroken)
            {
                float tk = InFmTextK(), defX = _scorerPlace == "tc" ? CentreX(width) : offsetX * tk;
                _mvScorer.AttachHeader(this, grip, _scorerHolder, _scorerCard, look,
                    _scorerPlace == "tr", defX, offsetY * tk, width, SetScorerFold);
            }
            else Try(() => {
                _scorerExpand = BuildScorerCloseButton(look, expand: true); grip.Add(_scorerExpand);
                _scorerClose = BuildScorerCloseButton(look); grip.Add(_scorerClose);
                HoverReveal(_scorerCard, _scorerExpand, _scorerClose);
            });

            _scorerHolder.Add(_scorerCard);
            root.Add(_scorerHolder);
            BuildScorerRibbon();
            yield return ("scorer", "FjMoments");
            // Separate from hover-only minimize/close. The mode is an explicit choice.
            var toggle = _fjView.Mode = new Button { pickingMode = PickingMode.Position };
            var css = toggle.style;
            css.position = Position.Absolute;
            css.paddingLeft = css.paddingRight = css.paddingTop = css.paddingBottom = 0f;
            css.marginLeft = css.marginRight = css.marginTop = css.marginBottom = 0f;
            css.backgroundColor = new StyleColor(_fjView.Palette.Ink(0x263a52));
            css.color = new StyleColor(_fjView.Palette.Ink(FjText));
            css.borderTopWidth = css.borderBottomWidth = css.borderLeftWidth = css.borderRightWidth = 0f;
            css.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            if (_haveFont) Try(() => css.unityFontDefinition = new StyleFontDefinition(_font));
            Round(toggle, PpPx(_fjView.Style == "d" ? 16f : _fjView.Style == "e" ? 0f : 5f));
            if (_fjView.Style == "e")
            {
                css.borderTopWidth = css.borderBottomWidth = css.borderLeftWidth = css.borderRightWidth = _fjView.K;
                FjFrameInk(toggle, _fjView.Palette.Ink(FjText));
            }
            var change = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(InFmCost.Bind<PointerDownEvent>(_ =>
            {
                if (!_scorerShowing || _fjView == null || ScorerFolded) return;
                SetScorerMode(!_fjView.Compact);
            }));
            toggle.RegisterCallback(change, TrickleDown.TrickleDown);
            _scorerHover.Add(change);
            _scorerCard.Add(toggle);
            SetScorerMode(compact);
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
            public float K, FontFloor, Width, Height, LayoutK;
            public bool Compact, AwaySide;
            public int PlotCount, FactCount, RankCount, StatCount, ChipCount;
            public string Style;
            public string PlayerName, FamilyName, DetailFull, DetailBrief;
            public string HomeClub, AwayClub, HomeShown, AwayShown;
            public bool ShortPlayer, ShortDetail;
            public float DetailBriefEm;
            public VisualElement HomeLamp, AwayLamp, SmallRoom, HeaderRoom, ScoreBox;
            public bool HasScore = true, WideScore;
            public Label StampApps, SmallTotal;
            public VisualElement GroundKit;
            public VisualElement MomentRibbon, MomentEdge;
            public Label MomentLabel, MomentDetail, MomentSide;
            public string MomentNo;
            public Texture2D MomentTip;
            public bool MomentTipTried;
            public float LargeW, LargeH, MiniW = 372, BaseW, BaseH;
            public float LayoutFloor, HomeEm, AwayEm, NameEm, AssistEm, DomEm, SideEm, MinuteEm, CompetitionEm;
            public bool SeasonVisible, HasSeasonCount, Ready;
            public bool OpponentTiles;
            public FjCard PendingOpponent;
            public GoalPair Pair;
            public readonly bool[] PlotActive = new bool[4];
            public readonly FjSection[] Panes = new FjSection[4];
            public readonly (VisualElement Box, Label Cap, Label Value)[] Facts = new (VisualElement, Label, Label)[6];
            public VisualElement StatRow, TodayBox, TodayRow, BigTotal, SmallCoin, ShotText, DeskLine;
            public Label TodayTitle, TotalNumber, TotalLead, TotalTail;
            public Action<float,float> Reflow;
            public FjPalette Palette;
            public Button Mode;
            public VisualElement Main, Small, Header, Tab, Grip, Portrait, PhotoBox, Face, HomeLogo, AwayLogo;
            public VisualElement Body, Hero, Metrics, Ranks, Strip, Graphs, SmallPhoto, SmallFace, SmallRanks;
            public Label Comp, Minute, Home, Hs, As, Away, Initials, Shirt, FullName, Summary, Detail;
            public Label SmallInitials, SmallName, SmallMinute, SmallAssist, SmallScore;
            public readonly (VisualElement Box, Label Cap, Label Value)[] Stats = new (VisualElement, Label, Label)[3];
            public int TopWant, TopMe = -1;
            public VisualElement TopList; public readonly (VisualElement Row, Label Name, Label Num)[] TopRows = new (VisualElement, Label, Label)[4];
            public Label GoalNote;
            public readonly (VisualElement Box, Label Cap, Label Value)[] Places = new (VisualElement, Label, Label)[4];
            public readonly Label[] Chips = new Label[4];
            public FjSection Season, Games, Attempts, Ratings;
            public Label First, Last, Percentage, ShotGoals, ShotXg, SeasonGoals;
            public VisualElement Ring;
            public readonly (Label Cap, VisualElement Fill, Label Value)[] Bars = new (Label, VisualElement, Label)[2];
            public readonly Label[] Points = new Label[5];
            public readonly (VisualElement Col, Label Num, VisualElement Bar, Label Cap)[] GoalCols = new (VisualElement, Label, VisualElement, Label)[4];
            public readonly List<(Label Label, float Size)> Labels = new(68);
            public readonly List<(VisualElement Element, float Side)> Squares = new(6);
            public Texture2D Sash;
            public int SashInk = -1;

            // Cached once per document or bind, never acquired in the frame loop.
            public IStyle Highlight, Meter;
            public Label Counter;
            public string FinalCount;
            public float Target;
            public bool Playing;
            public DateTime IntroAt;
            public Color From, To;
        }

        private ScorerFjView _fjView;
        private Texture2D _scorerCrest, _scorerHomeLogo, _scorerAwayLogo;
        private const string ScorerHomeKey = "\0fj-home", ScorerAwayKey = "\0fj-away";
        private const string ScorerCrestKey = "\0fj-crest";
        private const int FjPlate = 0x142338, FjLine = 0x334860, FjCell = 0x172c45, FjSub = 0x101f33;
        private const int FjText = 0xf7faff, FjMuted = 0xbdcde0, FjDim = 0x8593ab, FjGold = 0xffca52;
        private static float FjScale(float scale) => Mathf.Max(R3Unit() * scale, 12f / (16f * PpPanelScale()));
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

            internal readonly string Style;
            internal FjPalette(InFmLook look, string style) { Look = look; Stock = style.Length != 0; Style = style; }

            internal Color Ink(int rgb) => Stock ? FjRgb(R3CardInk(Style, rgb)) : rgb switch
            {
                FjPlate => Look.Bg,
                FjSub or 0x0a0e15 or 0x101621 or 0x081323 => Look.Head,
                FjCell or 0x1d3653 or 0x263a52 or 0x21334b or 0x3f3022 or 0x113c39 or 0x0b101a or 0x291d08 or 0x122d21 or 0x2a2006 or
                    0x102041 or 0x1f190b or 0x151b27 or 0x123222 => Look.Cell,
                FjLine or 0x263145 or 0x20252e or 0x284250 => Look.Border,
                FjGold or 0x7a5915 => Look.Accent,
                FjText or 0xffffff => Look.Text,
                FjDim or 0x7e8ca3 or 0x2a3550 or 0x5974a6 => Look.Muted,
                FjMuted or 0x2f6bff => Look.Dim,
                0x171102 => Look.Light ? Color.white : Look.Bg,
                0x84def8 or 0x69e7c5 or 0x5fe08f or 0x287648 or 0x9cc8ff or 0x5b9bff or 0x9cc2ff => Look.Assist,
                _ => FjRgb(rgb)
            };

            internal int Packed(int rgb) => Stock ? R3CardInk(Style, rgb) : FjRgb24(Ink(rgb));
            internal string Hex(int rgb) => Packed(rgb).ToString("X6", CultureInfo.InvariantCulture);
        }

        private static string FjNum(int n) => n.ToString(CultureInfo.InvariantCulture);

        private static void FjPct(VisualElement bar, double pct) =>
            bar.style.width = new StyleLength(new Length(Mathf.Clamp01((float)pct) * 100f, LengthUnit.Percent));

        private static void FjFrameInk(VisualElement el, Color ink) =>
            el.style.borderLeftColor = el.style.borderRightColor = el.style.borderTopColor = el.style.borderBottomColor = new StyleColor(ink);

        private static void FjStretch(VisualElement el, float weight = 1f)
        {
            el.style.flexGrow = weight; el.style.flexShrink = 1f; el.style.minWidth = el.style.minHeight = 0f; el.style.flexBasis = 0f;
        }

        private IEnumerable<(string Piece, string Op)> BuildScorerFjSteps(float scale)
        {
            var v = _fjView = new ScorerFjView {
                K = FjScale(scale), FontFloor = 12f / PpPanelScale(),
                Style = R3Style("scorer"), Reflow = ReflowScorer
            };
            bool desk = v.Style == "b", night = v.Style == "c";
            bool touch = v.Style == "d", press = v.Style == "e", end = v.Style == "f";
            bool ground = v.Style == "g";
            bool ribbon = touch || press || end || ground;
            v.LargeW = v.Style switch { "b" => 748, "c" => 764, "d" => 776, "e" => 794, "f" => 796, "g" => 715, _ => 756 };
            v.LargeH = v.Style switch { "b" => 340, "c" => 348, "d" => 302, "e" => 334, "f" => 340, "g" => 306, _ => 328 };
            float k = _scorerSizeK = v.K;
            var look = ResolveScorerWebLook();
            var palette = v.Palette = new FjPalette(look, v.Style);
            bool desk7 = _sevenLook.Broadcast7 && PieceId("scorer") == _sevenId;

            VisualElement Box(VisualElement parent, int bg = -1, bool row = false)
            {
                var el = new VisualElement { pickingMode = PickingMode.Ignore };
                el.style.flexShrink = 0f;
                if (bg >= 0) el.style.backgroundColor = new StyleColor(palette.Ink(bg));
                if (row) el.style.flexDirection = FlexDirection.Row;
                parent.Add(el);
                return el;
            }
            Label Txt(VisualElement parent, float size = 18, int ink = FjText, TextAnchor align = TextAnchor.MiddleLeft)
            {
                var l = GoalLabel("", Mathf.Max(size * k, v.FontFloor), palette.Ink(ink), true);
                l.style.minWidth = 0f;
                l.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip);
                l.style.flexShrink = 0f;
                l.style.unityTextAlign = new StyleEnum<TextAnchor>(align);
                parent.Add(l);
                v.Labels.Add((l, size));
                return l;
            }
            void Frame(VisualElement el, int colour, float radius)
            {
                el.style.borderTopWidth = el.style.borderBottomWidth = el.style.borderLeftWidth = el.style.borderRightWidth = k * 2;
                FjFrameInk(el, palette.Ink(colour)); Round(el, k * radius);
            }
            void At(VisualElement el)
            {
                el.style.position = Position.Absolute;
                el.style.left = el.style.right = el.style.top = el.style.bottom = 0f;
            }
            void Square(VisualElement el, float side)
            {
                el.style.width = el.style.height = side * k;
                v.Squares.Add((el, side));
            }
            void Divide(VisualElement box)
            {
                box.style.borderLeftWidth = k;
                box.style.borderLeftColor = new StyleColor(palette.Ink(FjLine));
            }
            void Pad(VisualElement el, float amount) => el.style.paddingLeft = el.style.paddingRight = amount * k;
            (VisualElement Box, Label Cap, Label Value) Metric(VisualElement parent, int ink, bool small = false)
            {
                var metric = Box(parent);
                FjStretch(metric); Divide(metric);
                metric.style.justifyContent = Justify.Center;
                var cap = Txt(metric, 16, FjMuted, TextAnchor.MiddleCenter);
                var value = Txt(metric, small ? 17 : desk ? 20 : desk7 ? 24 : 22, ink, TextAnchor.MiddleCenter);
                return (metric, cap, value);
            }
            FjSection Section(VisualElement parent, string title)
            {
                var part = new FjSection { Box = Box(parent, FjSub) };
                part.Box.style.position = Position.Absolute;
                Pad(part.Box, 9);
                part.Box.style.paddingTop = part.Box.style.paddingBottom = 6 * k;
                var row = Box(part.Box, row: true);
                if (desk7)
                {
                    BroadcastKey(row, palette.Ink(FjGold), 3f * k);
                    row.style.paddingLeft = 5f * k;
                }
                part.Title = Txt(row, 17);
                part.Title.text = title;
                FjStretch(part.Title);
                part.Head = Txt(row, 17, FjGold, TextAnchor.MiddleRight);
                return part;
            }

            if (_kickRunning) yield return ("scorer", "FjPalette");
            var main = v.Main = Box(_scorerCard, FjPlate);
            Round(main, (desk7 ? 2 : touch ? 22 : press ? 0 : end ? 8 : 10) * k);
            if (_clip) main.style.overflow = _hidden;
            var head = v.Header = Box(main, touch ? FjGold : end ? FjPlate : 0x081323, true);
            head.style.position = Position.Absolute;
            if (press)
            {
                // No external serif font in the FM panel. Weight, scale and rules
                // carry the headline against muted stock rather than pure white.
                head.style.borderTopWidth = 3 * k;
                head.style.borderBottomWidth = k;
                head.style.borderTopColor = head.style.borderBottomColor = new StyleColor(palette.Ink(FjText));
            }
            else if (end)
            {
                head.style.borderBottomWidth = k;
                head.style.borderBottomColor = new StyleColor(palette.Ink(FjLine));
            }
            else if (!desk && !touch)
            {
                head.style.borderTopWidth = 3 * k;
                head.style.borderTopColor = new StyleColor(palette.Ink(FjGold));
            }
            if (_sevenId != null && PieceId("scorer") == _sevenId)
            {
                head.style.borderBottomWidth = k;
                var stripe = _sevenLook.LightSeven
                    ? ClubStripe(_sevenLook.Accent, palette.Ink(touch ? FjGold : end ? FjPlate : 0x081323), _sevenLook.Bg)
                    : _sevenLook.Accent;
                head.style.borderBottomColor = new StyleColor(stripe);
                if (desk7)
                {
                    head.style.borderBottomWidth = new StyleFloat(2f * k);
                    head.style.borderTopWidth = new StyleFloat(3f * k);
                    head.style.borderTopColor = new StyleColor(ClubStripe(Set51.Club(_sevenLook.Assist), _sevenLook.Head, _sevenLook.Accent));
                }
            }
            head.style.alignItems = Align.Center;
            var tab = v.Tab = Box(head, row: true);
            tab.style.flexShrink = 0f;
            tab.style.alignSelf = Align.Stretch;
            tab.style.alignItems = Align.Center;
            tab.style.borderLeftWidth = 0f;
            Pad(tab, 8);
            if (ground) GroundLights(tab, k).style.marginRight = 6 * k;
            if (_kickRunning) yield return ("scorer", "FjTab");
            v.Comp = Txt(tab, 17); v.Comp.style.flexShrink = 1f;
            v.Minute = Txt(tab, 22, FjGold);
            v.Minute.style.marginLeft = 7 * k;
            yield return ("scorer", "FjComp");
            v.Home = Txt(head, 19, FjText, TextAnchor.MiddleRight); FjStretch(v.Home); Pad(v.Home, 6);
            v.HomeLogo = Box(head); Square(v.HomeLogo, 21);
            var score = v.ScoreBox = Box(head, end || touch ? 0x081323 : -1, true); Pad(score, touch || end ? 11 : 6);
            score.style.alignItems = Align.Center;
            if (touch || end) Round(score, (touch ? 24 : 3) * k);
            if (end)
            {
                score.style.paddingTop = score.style.paddingBottom = 6 * k;
                v.HomeLamp = Box(score);
            }
            v.Hs = Txt(score, 26);
            var dash = Box(score, end ? FjGold : FjMuted); dash.style.width = 9 * k; dash.style.height = 2 * k;
            dash.style.marginLeft = dash.style.marginRight = 4 * k;
            v.As = Txt(score, 26);
            if (end) v.AwayLamp = Box(score);
            v.AwayLogo = Box(head); Square(v.AwayLogo, 21);
            v.Away = Txt(head, 19); FjStretch(v.Away); Pad(v.Away, 6);
            v.HeaderRoom = Box(head);
            v.HeaderRoom.style.width = 91 * k; // Keep toggle clear, even with both crests present.
            if (touch)
            {
                v.Home.style.color = v.Away.style.color = v.Comp.style.color = v.Minute.style.color =
                    new StyleColor(palette.Ink(0x081323));
            }
            else if (desk)
            {
                v.Home.style.color = v.Away.style.color = v.Comp.style.color = new StyleColor(Color.white);
                v.Minute.style.color = new StyleColor(FjRgb(0x88f7ce));
            }
            yield return ("scorer", "FjScore");

            var body = v.Body = Box(main, FjPlate, true); body.style.position = Position.Absolute;
            if (press)
            {
                body.style.borderTopWidth = 2 * k;
                body.style.borderTopColor = new StyleColor(palette.Ink(FjText));
            }
            var portrait = v.Portrait = Box(body);
            portrait.style.alignSelf = Align.Stretch;
            portrait.style.justifyContent = Justify.Center;
            portrait.style.alignItems = Align.Center;
            var photo = v.PhotoBox = Box(portrait);
            float photoRadius = press ? 6 : ground ? 8 : end ? 11 : 60;
            Square(photo, desk ? 89 : night ? 88 : touch ? 74 : press || ground ? 86 : 96);
            Frame(photo, press ? FjText : end ? FjLine : FjGold, photoRadius);
            if (_clip) photo.style.overflow = _hidden;
            if (ground)
            {
                // The shirt sits behind the number and vanishes on the existing
                // face-upload callback. No texture or player-data lookup here.
                var kit = v.GroundKit = Box(photo); At(kit);
                void ShirtPart(float left, float top, float width, float height, int ink)
                {
                    var part = Box(kit, ink);
                    part.style.position = Position.Absolute;
                    part.style.left = new StyleLength(Length.Percent(left));
                    part.style.top = new StyleLength(Length.Percent(top));
                    part.style.width = new StyleLength(Length.Percent(width));
                    part.style.height = new StyleLength(Length.Percent(height));
                    Round(part, 3 * k);
                }
                ShirtPart(7, 14, 86, 27, FjGold);
                ShirtPart(20, 14, 60, 73, FjGold);
                ShirtPart(38, 12, 24, 10, FjPlate);
            }
            v.Initials = Txt(photo, ground ? 24 : 32, FjText, TextAnchor.MiddleCenter); At(v.Initials);
            v.Initials.style.color = new StyleColor(ground ? look.OnAccent : Color.white);
            v.Face = Box(photo); At(v.Face); Round(v.Face, photoRadius * k);
            var number = v.Shirt = Txt(portrait, 18, FjText, TextAnchor.MiddleCenter);
            number.style.position = Position.Absolute;
            number.style.right = number.style.bottom = 7 * k;
            number.style.backgroundColor = new StyleColor(palette.Ink(press ? FjText : ribbon ? FjGold : FjSub));
            if (ribbon) number.style.color = new StyleColor(palette.Ink(press ? FjPlate : 0x081323));
            Pad(number, 5); Frame(number, press ? FjText : FjGold, press ? 0 : 5);
            yield return ("scorer", "FjPortrait");
            if (palette.Stock)
            {
                R3Prime(v.Style, true);
                var art = R3Art(v.Style, true);
                if (art != null) SetPicture(portrait, art);
            }
            else BindScorerSash(v);
            yield return ("scorer", "FjClubSash");

            var mid = v.Hero = Box(body, FjPlate); FjStretch(mid); Pad(mid, 5);
            mid.style.justifyContent = Justify.SpaceAround;
            mid.style.paddingTop = mid.style.paddingBottom = 7 * k;
            var headline = desk ? (v.DeskLine = Box(mid, row: true)) : mid;
            v.FullName = Txt(headline, night ? 26 : press ? 32 : end ? 29 : 31);
            if (ribbon) v.Detail = Txt(mid, 17, FjMuted);
            v.Summary = Txt(headline, desk ? 17 : 18, FjGold); v.Summary.enableRichText = true;
            v.Highlight = v.Summary.style;
            if (!ribbon) v.Detail = Txt(night ? body : mid, 17, FjMuted);
            v.Detail.enableRichText = true;
            if (night) v.Detail.style.position = Position.Absolute;
            v.FullName.style.whiteSpace = v.Detail.style.whiteSpace =
                v.Summary.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
            if (desk)
            {
                v.BigTotal = Box(body, 0x1d3653, true);
                v.BigTotal.style.alignItems = Align.Center;
                v.BigTotal.style.justifyContent = Justify.Center;
                v.TotalLead = Txt(v.BigTotal, 18, FjGold); v.TotalLead.text = "시즌 ";
                v.TotalNumber = Txt(v.BigTotal, 50, FjGold);
                v.TotalTail = Txt(v.BigTotal, 18, FjGold); v.TotalTail.text = "호골";
            }
            // The season stamp can arrive after the identity. Append it on
            // the right, so the portrait and name keep their original origin.
            if (press)
            {
                var stamp = v.BigTotal = Box(body, FjGold);
                stamp.style.justifyContent = Justify.Center;
                stamp.style.marginTop = stamp.style.marginBottom = 7 * k;
                var row = Box(stamp, row: true);
                row.style.alignItems = Align.Center;
                row.style.justifyContent = Justify.Center;
                v.TotalLead = Txt(row, 16, FjPlate); v.TotalLead.text = "시즌 ";
                v.TotalNumber = Txt(row, 48, FjPlate);
                v.TotalTail = Txt(row, 16, FjPlate); v.TotalTail.text = "호골";
                v.StampApps = Txt(stamp, 16, FjPlate, TextAnchor.MiddleCenter);
            }
            yield return ("scorer", "FjNames");

            var metrics = v.Metrics = Box(main, FjCell, desk);
            metrics.style.position = Position.Absolute;
            var seasonStats = v.StatRow = Box(metrics, FjCell, true); FjStretch(seasonStats);
            for (int i = 0; i < 3; i++) v.Stats[i] = Metric(seasonStats, i == 1 ? FjGold : FjText);
            // top4-v1 (jacob 12-18 picked C): 팀 득점 순위 cell can show the team's TOP 4 by name; 시즌 득점 gets a small '경기당' line.
            v.GoalNote = Txt(v.Stats[1].Box, 13, FjDim, TextAnchor.MiddleCenter);
            SetScorerDisplay(v.GoalNote, false);
            v.TopList = Box(v.Stats[2].Box);
            var topFit = DelegateSupport.ConvertDelegate<EventCallback<GeometryChangedEvent>>(new Action<GeometryChangedEvent>(_ => FitFjTop(v)));
            v.TopList.style.alignSelf = Align.Stretch;
            Pad(v.TopList, 7);
            for (int i = 0; i < v.TopRows.Length; ++i)
            {
                var tr = Box(v.TopList, row: true);
                var nm = Txt(tr, 12, FjText); FjStretch(nm);
                nm.style.overflow = Overflow.Hidden; nm.style.textOverflow = TextOverflow.Ellipsis; nm.style.whiteSpace = WhiteSpace.NoWrap;
                var nu = Txt(tr, 12, FjText, TextAnchor.MiddleRight);
                v.TopRows[i] = (tr, nm, nu);
                // race-fix-v1 (jacob 12-19: 4th row cut at the bottom): show only the rows that fit.
                tr.RegisterCallback(topFit, TrickleDown.NoTrickleDown);
            }
            v.Stats[2].Box.RegisterCallback(topFit, TrickleDown.NoTrickleDown);
            SetScorerDisplay(v.TopList, false);
            var ranks = v.Ranks = Box(metrics, 0x1d3653, true);
            if (!desk)
            {
                ranks.style.borderTopWidth = k;
                ranks.style.borderTopColor = new StyleColor(palette.Ink(FjLine));
            }
            for (int i = 0; i < 2; ++i)
            {
                var place = v.Places[i] = Metric(ranks, i == 0 ? FjGold : 0x84def8);
                if (!desk)
                {
                    place.Box.style.flexDirection = FlexDirection.Row;
                    place.Box.style.alignItems = Align.Center;
                    place.Value.style.marginLeft = 5 * k;
                }
            }
            if (press)
            {
                // The leading stamp owns season goals and appearances when known.
                // Keep scoped rank rows, including the 3-digit lb case, on the right.
                Divide(metrics);
                seasonStats.style.flexDirection = ranks.style.flexDirection = FlexDirection.Column;
                ranks.style.borderTopWidth = 0;
                for (int n = 0; n < v.Stats.Length + 2; ++n)
                {
                    var item = n < v.Stats.Length ? v.Stats[n] : v.Places[n - v.Stats.Length];
                    item.Box.style.borderLeftWidth = 0;
                    item.Box.style.flexDirection = FlexDirection.Row;
                    item.Box.style.alignItems = Align.Center;
                    item.Box.style.justifyContent = Justify.SpaceBetween;
                    Pad(item.Box, 9);
                }
            }
            yield return ("scorer", "FjMetrics");

            var facts = v.Strip = Box(main, 0x081323, true); Pad(facts, 5);
            facts.style.position = Position.Absolute;
            facts.style.alignItems = Align.Center;
            if (press)
            {
                facts.style.borderTopWidth = k;
                facts.style.borderBottomWidth = 3 * k;
                facts.style.borderTopColor = facts.style.borderBottomColor = new StyleColor(palette.Ink(FjText));
            }
            for (int i = 0; i < v.Chips.Length; i++)
            {
                var chip = v.Chips[i] = Txt(facts, 16, i == 0 ? FjGold : i == 3 ? 0x69e7c5 : FjText, TextAnchor.MiddleCenter);
                chip.style.backgroundColor = new StyleColor(palette.Ink(i == 0 ? 0x3f3022 : i == 3 ? 0x113c39 : 0x21334b));
                chip.style.marginLeft = chip.style.marginRight = 3 * k;
                chip.style.flexShrink = 1f; chip.style.flexGrow = 1f;
                Pad(chip, 4); Round(chip, 4 * k);
                if (desk)
                {
                    chip.style.backgroundColor = new StyleColor(FjRgb(0x0c2944));
                    chip.style.color = new StyleColor(i == 0 || i == 3 ? FjRgb(0x91f5d0) : Color.white);
                }
            }
            yield return ("scorer", "FjFacts");

            var lower = v.Graphs = Box(main, FjLine);
            lower.style.position = Position.Absolute;
            lower.style.borderTopWidth = k;
            lower.style.borderTopColor = new StyleColor(palette.Ink(press ? FjText : FjLine));
            if (press) lower.style.borderTopWidth = 2 * k;
            if (touch) { Round(lower, 12 * k); if (_clip) lower.style.overflow = _hidden; }
            // goal-cols-v1 (jacob 12-18 picked B '경기별 막대+숫자' after '그래프 읽기 어려움'): the last 4 games' goals as bars
            //   with the count on top and the game under; today in gold. Plain elements, no baked plot (all styles).
            var season = v.Season = Section(lower, "최근 경기 골");
            season.Canvas = Box(season.Box, row: true); FjStretch(season.Canvas);
            season.Canvas.style.justifyContent = Justify.SpaceAround;
            for (int i = 0; i < v.GoalCols.Length; ++i)
            {
                var col = Box(season.Canvas); FjStretch(col);
                if (i > 0) col.style.marginLeft = 3 * k;
                col.style.maxWidth = 52 * k;   // Fable S-2: two columns stay bar-shaped, not slabs
                var num = Txt(col, 14, FjMuted, TextAnchor.MiddleCenter);
                var well = Box(col); FjStretch(well);
                well.style.justifyContent = Justify.FlexEnd;
                var bar = Box(well, FjGold);
                bar.style.marginLeft = bar.style.marginRight = 5 * k;
                bar.style.borderTopLeftRadius = bar.style.borderTopRightRadius = 2 * k;
                var cap = Txt(col, 12, FjMuted, TextAnchor.MiddleCenter);
                cap.style.overflow = new StyleEnum<Overflow>(Overflow.Visible);   // cap-short-v1: never cut to an ellipsis FM's font lacks
                v.GoalCols[i] = (col, num, bar, cap);
            }
            var axis = Box(season.Box, row: true);
            axis.style.display = DisplayStyle.None;   // the old left/right labels; kept so resets stay simple
            v.First = Txt(axis, 16, FjMuted); FjStretch(v.First);
            v.Last = Txt(axis, 16, FjGold, TextAnchor.MiddleRight);
            yield return ("scorer", "FjSeason");

            var games = v.Games = Section(lower, "최근 경기 xG");
            games.Canvas = Box(games.Box); FjStretch(games.Canvas);
            for (int i = 0; i < 2; ++i)
            {
                var line = Box(games.Canvas, row: true); FjStretch(line);
                line.style.alignItems = Align.Center;
                var cap = Txt(line, 16, i == 0 ? FjMuted : FjGold); FjStretch(cap);
                var value = Txt(line, 16, i == 0 ? FjText : FjGold, TextAnchor.MiddleRight);
                var track = Box(games.Canvas, FjLine);
                track.style.height = 6 * k;
                var fill = Box(track, i == 0 ? 0x84def8 : FjGold);
                fill.style.flexGrow = 1;
                v.Bars[i] = (cap, fill, value);
            }
            yield return ("scorer", "FjGames");
            var attempts = v.Attempts = Section(lower, "오늘 슈팅");
            var hit = attempts.Canvas = Box(attempts.Box, row: true); FjStretch(hit);
            hit.style.alignItems = Align.Center;
            v.Ring = Box(hit); Square(v.Ring, desk ? 58 : 70);
            v.Percentage = Txt(v.Ring, desk ? 16 : 18, 0x69e7c5, TextAnchor.MiddleCenter); At(v.Percentage);
            var shot = v.ShotText = Box(hit); FjStretch(shot);
            shot.style.marginLeft = 6 * k;
            v.ShotGoals = Txt(shot, 26, FjGold);
            v.ShotXg = Txt(shot, 16, FjMuted);
            yield return ("scorer", "FjAttempts");
            var ratings = v.Ratings = Section(lower, "최근 평점");
            ratings.Canvas = Box(ratings.Box); FjStretch(ratings.Canvas);
            var points = Box(ratings.Box, row: true);
            for (int i = 0; i < v.Points.Length; ++i)
            {
                var pt = v.Points[i] = Txt(points, 16, FjMuted, TextAnchor.MiddleCenter);
                FjStretch(pt);
            }
            yield return ("scorer", "FjRatings");

            v.Panes[0] = season; v.Panes[1] = games; v.Panes[2] = attempts; v.Panes[3] = ratings;
            v.TodayBox = Box(lower, FjSub);
            v.TodayBox.style.position = Position.Absolute;
            Pad(v.TodayBox, 6);
            v.TodayTitle = Txt(v.TodayBox, 17);
            v.TodayTitle.text = "오늘 경기 기록";
            v.TodayTitle.style.marginTop = 6 * k;
            v.TodayRow = Box(v.TodayBox); FjStretch(v.TodayRow);
            for (int i = 0; i < v.Facts.Length; ++i)
            {
                var f = v.Facts[i] = Metric(v.TodayRow, FjText);
                f.Box.style.position = Position.Absolute;
                if (i == 2) yield return ("scorer", "FjTodayTop");
            }
            yield return ("scorer", "FjToday");
            // Compact order is stable on late feeds: name, assist, score.
            var small = v.Small = Box(_scorerCard, FjPlate, true);
            Round(small, (touch ? 32 : press ? 0 : 8) * k);
            if (_clip) small.style.overflow = _hidden;
            if (ribbon)
            {
                v.SmallMinute = Txt(small, 20, touch ? 0x081323 : press || ground ? FjPlate : FjGold, TextAnchor.MiddleCenter);
                v.SmallMinute.style.backgroundColor = new StyleColor(palette.Ink(end ? FjSub : FjGold));
                if (press || end)
                {
                    small.style.borderTopWidth = small.style.borderBottomWidth = 2 * k;
                    small.style.borderTopColor = small.style.borderBottomColor = new StyleColor(palette.Ink(press ? FjText : FjLine));
                }
            }
            else
            {
                small.style.borderTopWidth = 3 * k;
                small.style.borderTopColor = new StyleColor(palette.Ink(FjGold));
            }
            var port = v.SmallPhoto = Box(small);
            if (palette.Stock && R3Art(v.Style, true) is { } miniArt) SetPicture(port, miniArt);
            port.style.alignItems = Align.Center; port.style.justifyContent = Justify.Center;
            var coin = v.SmallCoin = Box(port);
            Square(coin, ribbon ? 44 : 51);
            Frame(coin, press ? FjText : end ? FjLine : FjGold, ribbon ? photoRadius : 32);
            if (_clip) coin.style.overflow = _hidden;
            v.SmallInitials = Txt(coin, 18, FjText, TextAnchor.MiddleCenter); At(v.SmallInitials);
            v.SmallInitials.style.color = new StyleColor(Color.white);
            v.SmallFace = Box(coin); At(v.SmallFace); Round(v.SmallFace, (ribbon ? photoRadius : 32) * k);
            var copy = Box(small, row: ribbon); FjStretch(copy); Pad(copy, 4);
            copy.style.justifyContent = Justify.Center;
            if (ribbon)
            {
                copy.style.alignItems = Align.Center;
                v.SmallName = Txt(copy, 20); FjStretch(v.SmallName);
                v.SmallTotal = Txt(copy, 17, FjGold, TextAnchor.MiddleCenter);
                SetScorerDisplay(v.SmallTotal, false);
                v.SmallAssist = Txt(copy, 16, 0x84def8, TextAnchor.MiddleCenter); FjStretch(v.SmallAssist);
            }
            else
            {
                var upper = Box(copy, row: true);
                v.SmallName = Txt(upper, 20); FjStretch(v.SmallName);
                v.SmallMinute = Txt(upper, 16, FjGold, TextAnchor.MiddleRight);
                v.SmallMinute.style.marginLeft = 3 * k;
                var bottom = Box(copy, row: true);
                v.SmallAssist = Txt(bottom, 16, 0x84def8); FjStretch(v.SmallAssist);
                v.SmallScore = Txt(small, 24, FjText, TextAnchor.MiddleCenter);
            }
            if (ribbon)
            {
                v.SmallScore = Txt(small, 23, touch ? 0x081323 : FjText, TextAnchor.MiddleCenter);
                v.SmallScore.style.backgroundColor = new StyleColor(palette.Ink(touch ? FjGold : end ? FjSub : FjPlate));
                if (touch) Round(v.SmallScore, 30 * k);
            }
            v.SmallName.style.whiteSpace = v.SmallAssist.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
            if (desk || night)
            {
                v.SmallScore.style.backgroundColor = new StyleColor(desk ? FjRgb(0x0d2943) : FjRgb(0xccfc65));
                v.SmallScore.style.color = new StyleColor(desk ? Color.white : FjRgb(0x181333));
            }
            yield return ("scorer", "FjCompact");
            var smallRanks = v.SmallRanks = Box(small, FjCell, true);
            v.Places[2] = Metric(smallRanks, FjGold, true);
            v.Places[3] = Metric(smallRanks, 0x84def8, true);
            v.SmallRoom = Box(small);
            v.SmallRoom.style.width = (ribbon ? 76 : 53) * k;
            yield return ("scorer", "FjCompactRanks");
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
            string home, string away, string hs, string awayScore, bool scoringHome, string competition)
        {
            name = (name ?? "").Trim();
            string last = LastPersonToken(name);
            return new FjCard {
                Score = new FjScore { Home = home, Away = away, Hs = Whole(hs), As = Whole(awayScore),
                    Side = scoringHome ? "h" : "a", Min = minute, Comp = competition },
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
            if (FjHeaderEm(team) <= 5) return team;
            if (code.Length > 0) return code;
            return BandNameText(team, false, 5f, false);
        }

        // The early envelope has no right to retain a different player's numbers.
        // Publish only the identity until measured panels are ready.
        private void ResetFjDetails()
        {
            ClearScorerRace();
            var v = _fjView;
            v.PlotCount = 0; v.Meter = null;
            v.FactCount = v.RankCount = v.StatCount = v.ChipCount = 0;
            v.PendingOpponent = null;
            if (v.OpponentTiles) SetScorerDisplay(v.TodayTitle, true);
            v.OpponentTiles = false;
            v.Ready = v.SeasonVisible = v.HasSeasonCount = false;
            if (v.Pair != null)
            {
                v.Pair.Active = false;
                foreach (var slot in v.Pair.Slots) SetScorerDisplay(slot.Box, false);
            }
            v.AssistEm = v.SideEm = 0;
            foreach (var pane in v.Panes) SetScorerDisplay(pane.Box, false);
            SetScorerDisplay(v.TodayBox, false);
            SetScorerDisplay(v.BigTotal, false);
            SetScorerDisplay(v.Strip, false);
            SetScorerDisplay(v.Graphs, false);
            v.Summary.text = _scorerTheirs ? "실점" : "득점"; v.Detail.text = v.DetailFull = v.DetailBrief = "";
            v.DetailBriefEm = 0;
            v.ShortDetail = false;
            v.SmallAssist.text = "";
            SetScorerDisplay(v.Ranks, false);
            SetScorerDisplay(v.Metrics, false);
            SetScorerDisplay(v.SmallRanks, false);
            foreach (var chip in v.Chips) SetScorerDisplay(chip, false);
            v.Season.Head.text = v.Games.Head.text = v.Attempts.Head.text = v.Ratings.Head.text = "";
            v.First.text = v.Last.text = "";
            SetScorerDisplay(v.Season.Canvas, false);
            SetScorerDisplay(v.Games.Canvas, false);
            SetScorerDisplay(v.Attempts.Canvas, false);
            SetScorerDisplay(v.Ratings.Canvas, false);
            foreach (var point in v.Points) SetScorerDisplay(point, false);
        }

        private static string FjPlain(string text) => NameEntities(text ?? "").Replace('<', '‹').Replace('>', '›').Trim();

        private static string FjKnownAssist(FjCard card)
        {
            string name = FjPlain(card.Ast?.Name);
            return name is "?" or "？" or "—" or "–" or "-" ? "" : name;
        }

        private static void BindR3SmallClock(ScorerFjView v)
        {
            v.SmallMinute.text = v.Minute.text;
            v.MinuteEm = R3Em(v.SmallMinute.text);
        }

        private void BindFjIdentity(FjCard card, bool season)
        {
            var v = _fjView;
            var p = v.Palette;
            var s = card.Score;
            bool away = v.AwaySide = s.Side == "a";
            var match = _scorerTheirs ? LiveMatch.MatchNow : null;
            Color club = _scorerTheirs ? BoardColor(away ? match?.AwayPrimary ?? match?.acol : match?.HomePrimary ?? match?.hcol, p.Look.OpponentEdge)
                : card.Col?.Length == 7 && card.Col[0] == '#' &&
                int.TryParse(card.Col[1..], NumberStyles.HexNumber, CultureInfo.InvariantCulture, out int rgb)
                ? FjRgb(rgb) : p.Look.ResolveClubEdge(TryGetOurClubColor());
            club.a = 1f;
            v.Tab.style.borderLeftColor = new StyleColor(p.Ink(FjGold));
            Color fill = ResolveScorerPortraitClubFill(club);
            v.PhotoBox.style.backgroundColor = v.SmallCoin.style.backgroundColor = new StyleColor(fill);
            v.Portrait.style.backgroundColor = v.SmallPhoto.style.backgroundColor =
                new StyleColor(v.SmallTotal == null ? club : p.Ink(FjPlate));
            string minute = (s.Min ?? "").Trim().TrimEnd('′', '\'').TrimEnd();
            v.Minute.text = minute is "" or "-" or "—" ? "" : minute + "′";
            string comp = FjRank.ShortCompetition(s.Comp);
            if (comp?.EndsWith("…", StringComparison.Ordinal) == true) comp = FjPlain(s.Comp);
            bool cup = FjCup(card);
            // Include older data where a cup carried the league label. Keep
            // additional time readable if an unfamiliar title is too long.
            if (cup && (comp == null || comp.Contains("리그") || comp == "EPL" ||
                comp.IndexOf("League", StringComparison.OrdinalIgnoreCase) >= 0 ||
                (card.Rank?.Cup == true && !card.Rank.MatchesCompetition(s.Comp) && !FjRank.IsCupKey(FjRank.CompetitionKey(s.Comp)))))
                comp = "컵 경기";
            v.Comp.text = R3Em(comp) > 13 ? (cup ? "컵 경기" : "경기") : comp ?? "경기";
            v.HomeClub = FjPlain(s.Home);
            v.AwayClub = FjPlain(s.Away);
            v.HomeEm = R3Em(v.HomeClub); v.AwayEm = R3Em(v.AwayClub);
            v.CompetitionEm = R3Em(v.Comp.text);
            v.Hs.style.color = new StyleColor(away ? (v.Style == "b" ? Color.white : p.Ink(FjText)) : (v.Style == "b" ? FjRgb(0x88f7ce) : p.Ink(FjGold)));
            v.As.style.color = new StyleColor(!away ? (v.Style == "b" ? Color.white : p.Ink(FjText)) : (v.Style == "b" ? FjRgb(0x88f7ce) : p.Ink(FjGold)));
            bool scored = s.Hs >= 0 && s.As >= 0;
            v.WideScore = s.Hs > 9 || s.As > 9;
            if (scored != v.HasScore)
            {
                v.HasScore = scored;
                SetScorerDisplay(v.ScoreBox, scored);
                SetScorerDisplay(v.SmallScore, scored);
            }
            v.Hs.text = scored ? FjNum(s.Hs) : "";
            v.As.text = scored ? FjNum(s.As) : "";
            v.SmallScore.text = scored ? v.Hs.text + "–" + v.As.text : "";
            if (v.HomeLamp != null && scored)
            {
                // Borrow the band's warm slots only. Wider scores and failed
                // uploads keep the text pair, including when a prior goal used LEDs.
                Texture2D a = s.Hs is >= 0 and <= 9 ? R3LampDigit(s.Hs) : null;
                Texture2D b = s.As is >= 0 and <= 9 ? R3LampDigit(s.As) : null;
                bool dots = a != null && b != null;
                SetScorerDisplay(v.HomeLamp, dots); SetScorerDisplay(v.AwayLamp, dots);
                SetScorerDisplay(v.Hs, !dots); SetScorerDisplay(v.As, !dots);
                if (dots) { SetPicture(v.HomeLamp, a); SetPicture(v.AwayLamp, b); }
            }
            BindR3SmallClock(v);
            BindScorerTeamLogos();
            string player = (FjPlain(card.Who.First) + " " + FjPlain(card.Who.Last)).Trim();
            string actual = FjPlain(_scorerActiveFaceKey ?? _scorerActiveName);
            if (actual.Length > 0 && player.Equals(actual, StringComparison.OrdinalIgnoreCase)) player = actual;
            string last = LastPersonToken(player);
            v.Initials.text = v.SmallInitials.text = ScorerInitials(player);
            if (_scorerTheirs && _scorerOwnGoal) { player += " (자책)"; last += " (자책)"; }
            v.SmallName.text = v.FamilyName = last;
            v.FullName.text = v.PlayerName = player;
            v.ShortPlayer = false;
            v.NameEm = R3Em(player); v.DomEm = R3Em(last);
            if (!v.Ready)
            {
                string pending = FjKnownAssist(card);
                if (pending.Length > 0)
                {
                    v.SmallAssist.text = "도움 " + LastPersonToken(pending);
                    v.SideEm = R3Em(v.SmallAssist.text);
                    v.Detail.text = v.DetailFull = "도움 " + pending;
                    v.DetailBrief = v.SmallAssist.text;
                    v.AssistEm = R3Em(v.DetailFull);
                    v.DetailBriefEm = v.SideEm;
                }
                UpdateR3Size(v);
            }
            BindMomentTag(v, last);
            string no = v.MomentNo = _scorerPreviewMode && !_scorerPreviewSparse ? "11" : ScorerShirt(actual, theirs: OpponentPortrait);
            if (v.GroundKit != null)
            {
                v.Initials.style.color = new StyleColor(OpponentPortrait ? Color.white : p.Look.OnAccent);
                if (!OpponentPortrait && !string.IsNullOrEmpty(no)) v.Initials.text = no;
            }
            // shirt-name-v1 (jacob 12-18 '골화면 등번호가 사진가리는거 등번호 좀 옮겨줘'): face-big-v1 made the photo fill the portrait, so the
            //   '#10' tag on its bottom-right sat on the face/kit. The number now leads the name line in the card's gold ink, the photo stays clear.
            SetScorerDisplay(v.Shirt, false);
            if ((v.GroundKit == null || OpponentPortrait) && !string.IsNullOrEmpty(no))
            {
                var ink = v.Palette.Ink(FjGold);
                string pre = "<color=#" + ((int)(ink.r * 255)).ToString("X2") + ((int)(ink.g * 255)).ToString("X2") + ((int)(ink.b * 255)).ToString("X2") + ">#" + no + "</color> ";
                v.FullName.enableRichText = true;
                v.PlayerName = pre + player; v.FamilyName = pre + last;
                v.FullName.text = v.ShortPlayer ? v.FamilyName : v.PlayerName;
                v.NameEm = R3Em("#" + no + " " + player); v.DomEm = R3Em("#" + no + " " + last);
                UpdateR3Size(v);   // Fable c74 S-4: refit with the prefixed name
            }
            _scorerUpdates++;
        }

        // Transparent claret/club field with a cached halftone and gold diagonal. The
        // background behind it carries the actual club colour, so palette changes are cheap.
        private static void BindScorerSash(ScorerFjView view)
        {
            if (view.Sash != null || view.SashInk != -1) return;
            view.SashInk = view.Palette.Packed(FjGold);
            try
            {
                const int width = 113, height = 120;
                var pixels = new Color32[width * height];
                var gold = new Color32((byte)(view.SashInk >> 16), (byte)(view.SashInk >> 8), (byte)view.SashInk, 255);
                for (int y = 0; y < height; y++)
                for (int x = 0; x < width; x++)
                {
                    int edge = 82 + y / 4;
                    if (x >= edge - 5 && x < edge) pixels[x + y * width] = gold;
                    else if (x >= edge) pixels[x + y * width] = new Color32(0, 0, 0, 110);
                    else if (x % 7 < 2 && y % 7 < 2) pixels[x + y * width] = new Color32(255, 255, 255, 50);
                }
                view.Sash = new Texture2D(width, height, TextureFormat.RGBA32, false);
                view.Sash.hideFlags = HideFlags.HideAndDontSave;
                view.Sash.wrapMode = TextureWrapMode.Clamp;
                view.Sash.SetPixels32(pixels);
                view.Sash.Apply(false, true);
                SetPicture(view.Portrait, view.Sash);
            }
            catch (Exception) { } // Solid club colour remains available.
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
                    return " · " + line;
            }
            string now = ast?.Today?.Trim();
            return now?.StartsWith("오늘 ", StringComparison.Ordinal) == true && FjValue(now[3..], "도움") > 0
                ? " · " + now : "";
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
            (row.Rk[0] == '=' && FjRank.PositionOf(row) < 100 ? "공동 " : "") + FjNum(FjRank.PositionOf(row)) + "위";   // lrank-v1b: 3 digits drop '공동' to fit the 80 px tile

        // R7 selection only. PositionOf allows up to 30 on the standard board
        // or 999 on a verified lb row. Do not infer a place from a season total.
        // Score and assist are independent. In a cup only an exactly scoped board may pass.
        private static FjRankRow FjPersonalRank(FjCard card, bool assist)
        {
            var rank = card.Rank;
            string comp = card.Score.Comp;
            string key = FjRank.CompetitionKey(comp);
            if (rank == null || key is "" or "경기" || rank.N is < 1 or > 30) return null;
            if (rank.IsCup(comp))
            {
                if (!rank.MatchesCompetition(comp)) return null;
            }
            else if (!string.IsNullOrWhiteSpace(rank.Competition) && FjRank.CompetitionKey(rank.Competition) != key)
                return null;
            var list = assist ? rank.A : rank.G;
            if (list == null || list.Count is 0 or > 30) return null;
            string player = assist && !string.IsNullOrWhiteSpace(card.Ast?.Name)
                ? card.Ast.Name : (card.Who.First + " " + card.Who.Last).Trim();
            FjRankRow picked = null;
            foreach (var row in list)
            {
                if (row == null || !(assist ? row.As : row.Me)) continue;
                if (picked != null || row.V <= 0 || FjRank.PositionOf(row) == 0 || FjPersonMatch(row.N, player) == 0) return null;
                picked = row;
            }
            return picked;
        }

        private static string FjLeaderGap(FjCard card, FjRankRow me)
        {
            if (me == null || me.Lb == 1 || FjRank.PositionOf(me) <= 1) return null;   // lrank-v1b: lb counts all competitions
            var first = card.Rank.G[0];
            if (first == null || first.Lb == 1 || FjRank.PositionOf(first) != 1 || string.IsNullOrWhiteSpace(first.N) || first.V <= me.V) return null;
            string name = LastPersonToken(first.N);
            if (FjHeaderEm(name) > 6) name = "";
            string leader = "득점왕 " + FjPosition(first) + " " + (name.Length == 0 ? "" : name + " ");
            return leader + FjCount(first.V, "골") + " · " + FjCount(first.V - me.V, "골 차");
        }

        private static string FjCupFactText(FjCard card)
        {
            int ours = card.Score.Side == "a" ? card.Score.As : card.Score.Hs;
            var facts = card.Rank?.MatchesCompetition(card.Score.Comp) == true ? card.Rank.Facts : null;
            if (facts != null)
            {
                string[] total = facts.Find(f => f.Label == "팀 누적 득점")?.Value?.Split(' ');
                int? today = FjValue(facts.Find(f => f.Label == "오늘 팀 득점")?.Value, "골");
                if (today == ours && total?.Length == 2 && FjValue(total[0], "경기") > 1 && FjValue(total[1], "골") >= ours)
                    return "대회 팀 " + total[0] + " " + total[1];
            }
            return ours > 0 ? "이번 컵 경기 팀 " + FjCount(ours, "골") : null;
        }

        private static string FjRecentForm(FjCard card, FjData source)
        {
            int[] form = card.Form;
            if (form?.Length is >= 1 and <= 5)
            {
                int goals = 0;
                foreach (int result in form)
                {
                    if (result is < 0 or > 200) return null;
                    goals += result;
                }
                if (form.Length < 3) return FallbackFjStreak(source, card.Wm);   // form-min3-v1 (jacob 12-17): '최근 1경기 1골' is just today's goal
                return "최근 " + FjCount(form.Length, "경기 ") + FjCount(goals, "골");
            }
            var p = card.Polish;
            if (p?.FormLead?.StartsWith("최근 ", StringComparison.Ordinal) == true &&
                FjValue(p.FormLead[3..], "경기") is >= 3 and <= 5 && FjValue(p.FormGold, "골") >= 0)
                return p.FormLead + " " + p.FormGold;
            return FallbackFjStreak(source, card.Wm);
        }

        private static string FjOpponentFact(FjCard card, FjData source, int? today)
        {
            string opponent = FjClub(card.Score.Side == "a" ? card.Score.Home : card.Score.Away);
            if (FjHeaderEm(opponent) > 5 || opponent == "—") opponent = "";
            else opponent += " ";
            // Only explicit evidence counts. A partial recent-games window cannot establish a first.
            if (today == 1 && (source?.VsOpp == 0 || card.Tags?.Exists(t => t.T.EndsWith("상대 첫 골", StringComparison.Ordinal)) == true))
                return opponent + "상대 첫 골";
            if (source?.VsOpp > 0) return opponent + "상대 " + FjCount(source.VsOpp, "골");
            if (IsAllowedGoalKind(ExtractScorer2(source, false).Kind, out string kind)) return kind;
            return card.Tags?.Find(t => t?.B == false && t.T is "선제골" or "동점골" or "역전골" or "앞서가는 골")?.T;
        }

        private static int? FjShotCount(FjCard card, FjData source, int? today)
        {
            int? shots = card.Graphs?.Shots ?? FjValue(card.Polish?.Fact?.Shots, "") ?? source?.Tdy?.Sh;
            return shots is >= 1 and <= 200 && !(shots < today) ? shots : null;
        }

        private static double? FjShotXg(FjCard card, FjData source)
        {
            double? xg = card.Graphs?.Xg ?? source?.Tdy?.Xg;
            if (!xg.HasValue && double.TryParse(card.Polish?.Fact?.Xg ?? card.Tiles?.Find(t => t.Label == "오늘 기대득점")?.Value,
                NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out double parsed)) xg = parsed;
            // fj-stale-v1 (jacob 12-18 shot: '오늘 1골 · xG 0.00'): right after a goal FM's shot stats often lag; a scored goal at xG 0.00 = not updated yet
            if (xg is < 0.005 && FjTodayGoals(card, source) > 0) return null;
            return xg is >= 0 and <= 200 ? xg : null;
        }

        /* fj-late-v1 (PC m8 12-19 BIR 3-3 DER 40′: the same man's 2nd goal showed 'today=1 cnt=17' = the web model from before this goal;
           FM's player stats lag the goal incident). When the live incident list already has this goal (count = our score, same scorer, not an
           own goal) and counts more goals for him today than the card, today's goals, the season count and the last season step move up by
           the difference. The next web refresh brings the same numbers, so nothing jumps back. */
        private FjCard FjLiveFix(FjCard card)
        {
            try
            {
                if (card?.Score == null || _scorerPreviewMode || string.IsNullOrWhiteSpace(_scorerActiveName)) return card;
                bool home = card.Score.Side != "a"; int ours = home ? card.Score.Hs : card.Score.As;
                if (LiveMatch.LastGoalNow(home) is not { } cur || cur.Count != ours || cur.OwnGoal || string.IsNullOrWhiteSpace(cur.Scorer)
                    || !SameScorer(cur.Scorer.Trim(), _scorerActiveName.Trim())) return card;
                int live = LiveMatch.GoalsInMatchBy(home, cur.Scorer.Trim());
                var g = card.Graphs;
                int? web = g?.Goals ?? (card.V == 2 && card.Form?.Length > 0 ? card.Form[^1] : (int?)null);
                if (!(live > 0 && live <= ours && web > 0 && live > web)) return card;
                int bump = live - web.Value;
                int[] Up(int[] a) { if (a == null || a.Length == 0) return a; var b = (int[])a.Clone(); b[^1] += bump; return b; }
                var fixedCard = card with { Wm = card.Wm + bump, Form = card.V == 2 ? Up(card.Form) : card.Form,
                    Graphs = g == null ? null : g with { Goals = g.Goals.HasValue ? live : g.Goals, Season = card.Wm.HasValue ? Up(g.Season) : g.Season } };   // no wm: the season tile stays as sent, so the series must too
                Plugin.L.LogInfo(FormattableString.Invariant($"[scorer] late web model: today {web}→{live}, season {card.Wm}→{fixedCard.Wm}"));
                return fixedCard;
            }
            catch (Exception) { return card; }
        }

        private static int? FjSeasonCount(FjCard card, FjData source) =>
            card.Wm ?? FjValue(card.Tiles?.Find(t => t.Label == "이번 시즌 전체")?.Value, "") ?? source?.Sea?.G;

        private void BindFjHero(FjCard card, FjData source, bool cup, bool season)
        {
            var v = _fjView;
            var g = card.Graphs;
            int? today = FjTodayGoals(card, source);
            int? shots = FjShotCount(card, source, today);
            double? xg = FjShotXg(card, source);
            int? wm = season ? FjSeasonCount(card, source) : null;
            var all = card.Tiles?.Find(t => t.Label == "이번 시즌 전체");
            int? apps = season ? FjValue(all?.Sub, "경기 출전") ?? FjValue(all?.Sub, "경기") ?? source?.Sea?.Apps : null;
            var teamTile = season ? card.Tiles?.Find(t => t.Label == "팀 득점 순위") : null;
            string team = teamTile?.Value;
            if (team != null && FjValue(team.StartsWith("공동 ", StringComparison.Ordinal) ? team[3..] : team, "위") is not > 0) team = null;
            string ink = v.Palette.Hex(FjText);
            string TextPart(string copy) => "<color=#" + ink + ">" + copy + "</color>";
            string summary = today.HasValue ? "오늘 " + FjCount(today, "골") : _scorerTheirs ? "실점" : "득점";
            if (shots > 0) summary += TextPart((v.Style == "c" ? "\n" : "  ") + "슈팅 " + FjCount(shots, "회"));
            if (xg.HasValue) summary += TextPart(" · xG " + FjDecimal(xg.Value));
            v.Summary.text = summary;
            v.Summary.style.color = new StyleColor(v.Palette.Ink(FjGold));
            string ast = FjKnownAssist(card);
            v.Detail.text = v.SmallAssist.text = "";
            if (ast.Length > 0)
            {
                bool marked = !string.IsNullOrEmpty(_scorerMoment?.AssistTag);
                string detail = marked ? " · " + FjPlain(_scorerMoment.AssistTag) : FjAssistText(card.Ast, season);
                v.Detail.text = "도움 <color=#" + v.Palette.Hex(0x84def8) + ">" + ast + "</color>" +
                    (marked ? "<color=#F2B134>" + detail + "</color>" : detail);
                string shortName = LastPersonToken(ast);
                v.SmallAssist.text = "도움 " + shortName;
                v.AssistEm = R3Em("도움 " + ast) + R3Em(detail);
                v.DetailBrief = v.SmallAssist.text + (marked ? detail : "");
                v.DetailBriefEm = R3Em(v.DetailBrief);
            }
            else if (g?.OnTarget is int on && on is >= 0 and <= 200 && !(on > shots) && !(on < today)) v.Detail.text = "유효 슈팅 " + FjCount(on, "회");
            else if (g?.Passes is > 0 and <= 999 && g.PassesOk >= 0 && g.PassesOk <= g.Passes)
                v.Detail.text = "패스 성공 " + FjCount(g.PassesOk, "/") + FjNum(g.Passes.Value);
            else if (g?.KeyPasses is >= 0 and <= 999) v.Detail.text = "키패스 " + FjCount(g.KeyPasses, "회");
            else if (g?.Touches is >= 0 and <= 999) v.Detail.text = "터치 " + FjCount(g.Touches, "회");

            v.DetailFull = v.Detail.text;
            v.ShortDetail = false;
            if (ast.Length == 0)
            {
                v.DetailBrief = v.DetailFull;
                v.DetailBriefEm = v.AssistEm = R3Em(v.DetailFull);
            }
            if (_scorerMoment != null) v.SmallAssist.text = _scorerMoment.Label;
            v.SideEm = R3Em(v.SmallAssist.text);
            if (_scorerTheirs && !_scorerOwnGoal)
            {
                BindOpponentTiles(card);
                return;
            }
            var me = season ? FjPersonalRank(card, false) : null;
            var helper = season ? FjPersonalRank(card, true) : null;
            BindGoalPair(card, season && !cup, me, helper, ast, wm, today);
            int nr = (me != null ? 1 : 0) + (helper != null ? 1 : 0);
            for (int i = 0; i < v.Places.Length; ++i)
            {
                var cell = v.Places[i];
                bool assist = i % 2 != 0;
                var row = assist ? helper : me;
                SetScorerDisplay(cell.Box, row != null);
                if (row == null) continue;
                cell.Cap.text = row.Lb == 1 ? "시즌 " + (assist ? "도움" : "득점") : (cup ? "대회 " : "리그 ") + (assist ? "도움" : "득점");
                cell.Value.text = FjPosition(row);
            }
            SetScorerDisplay(v.Ranks, nr != 0);
            SetScorerDisplay(v.SmallRanks, false);
            v.RankCount = nr;
            v.StatCount = 0;

            void Stat(int i, string cap, string value)
            {
                var cell = v.Stats[i];
                bool ok = !string.IsNullOrEmpty(value);
                cell.Cap.text = cap; cell.Value.text = value ?? "";
                SetScorerDisplay(cell.Box, ok);
                if (ok) ++v.StatCount;
            }
            v.HasSeasonCount = season && wm > 0;
            v.SeasonGoals = v.HasSeasonCount ? v.Stats[1].Value : null;
            if (v.BigTotal != null)
            {
                v.TotalNumber.text = v.HasSeasonCount ? FjNum(wm.Value) : "";
                SetScorerDisplay(v.BigTotal, v.HasSeasonCount);
            }
            bool stamped = v.StampApps != null && v.HasSeasonCount;
            if (v.StampApps != null)
            {
                bool showApps = stamped && apps > 0;
                v.StampApps.text = showApps ? FjCount(apps, "경기 출전") : "";
                SetScorerDisplay(v.StampApps, showApps);
            }
            Stat(0, "시즌 출전", !stamped && season && apps > 0 ? FjCount(apps, "경기") : null);
            Stat(1, "시즌 득점", !stamped && v.HasSeasonCount ? FjCount(wm, "골") : null);
            Stat(2, "팀 득점 순위", season ? team : null);
            BindFjTop(v, team != null && !stamped ? teamTile?.Top : null, wm, apps);
            v.SeasonVisible = v.StatCount + nr > 0;
            SetScorerDisplay(v.Metrics, v.SeasonVisible);
            SetScorerDisplay(v.StatRow, v.StatCount > 0);
            v.ChipCount = 0;
            void Chip(int i, string text)
            {
                if (cup && text != null && (text.Contains("리그") || text.IndexOf("League", StringComparison.OrdinalIgnoreCase) >= 0)) text = null;
                var label = v.Chips[i];
                SetScorerDisplay(label, !string.IsNullOrWhiteSpace(text));
                label.text = text ?? "";
                if (!string.IsNullOrWhiteSpace(text)) ++v.ChipCount;
            }
            double? rating = g?.Rate ?? source?.Tdy?.R;
            Chip(0, cup ? FjCupFactText(card) : FjLeaderGap(card, me));
            Chip(1, season ? FjRecentForm(card, source) : null);
            Chip(2, season ? FjOpponentFact(card, source, today) : null);
            Chip(3, rating is > 0 and <= 10 ? "오늘 평점 " + FjDecimal(rating.Value, "0.0") : null);
            UpdateR3Size(v);
        }

        private string _fjWhyLast; private int _fjWhyN;
        // fb4-v1: today's passing in the xG box's two bar rows. Only FM's own counted numbers; nothing when it has none yet.
        // top4-v1: TOP 4 rows (rank, surname, goals; ours gold) replace the big '4위'; needs 2–4 clean rows with ours among them.
        private void BindFjTop(ScorerFjView v, FjTopRow[] top, int? goals, int? apps)
        {
            if (v.TopList == null) return;
            // top4-v1b (Fable FIX-1): desk (b), night (c) and press (e) have no room for cap + 4 rows → keep the big '4위' there.
            bool roomy = v.Style is not ("b" or "c" or "e");
            bool ok = roomy && top != null && top.Length is >= 2 and <= 4 && System.Linq.Enumerable.Count(top, r => r?.Me == true) == 1 &&
                System.Linq.Enumerable.All(top, r => r != null && r.V is >= 0 and <= 200 && r.Pos is >= 1 and <= 99 && !string.IsNullOrWhiteSpace(r.N) &&
                    r.N.Length <= 80 && r.N.IndexOf('<') < 0 && !System.Linq.Enumerable.Any(r.N, char.IsControl));
            SetScorerDisplay(v.TopList, ok);
            SetScorerDisplay(v.Stats[2].Value, !ok);
            v.TopWant = ok ? top.Length : 0;
            v.TopMe = ok ? System.Array.FindIndex(top, r => r.Me) : -1;
            FitFjTop(v); // Fable S-1: no extra layout pass with a 4th row that will not fit
            for (int i = 0; i < v.TopRows.Length; ++i)
            {
                var row = v.TopRows[i];
                bool on = ok && i < top.Length;
                SetScorerDisplay(row.Row, on);
                if (!on) continue;
                var r = top[i];
                int ink = r.Me ? FjGold : FjText;
                string last = LastPersonToken(r.N);
                int same = 0; foreach (var q in top) if (LastPersonToken(q.N) == last) ++same;
                string first = r.N.Trim();
                row.Name.text = r.Pos + "  " + (same > 1 && first.Length > last.Length ? first[0] + ". " + last : last);
                row.Num.text = r.V.ToString();
                row.Name.style.color = row.Num.style.color = new StyleColor(v.Palette.Ink(ink));
                row.Name.style.unityFontStyleAndWeight = row.Num.style.unityFontStyleAndWeight = r.Me ? FontStyle.Bold : FontStyle.Normal;
            }
            bool note = goals > 0 && apps > 0 && goals <= apps * 10;
            v.GoalNote.text = note ? "경기당 " + ((double)goals.Value / apps.Value).ToString("0.00", CultureInfo.InvariantCulture) : "";
            SetScorerDisplay(v.GoalNote, roomy && note && !string.IsNullOrEmpty(v.Stats[1].Value.text));
        }

        // race-fix-v1: rows that would cross the bottom of the 팀 득점 순위 cell are hidden; ours always stays.
        private static void FitFjTop(ScorerFjView v)
        {
            if (v.TopWant < 2 || v.TopList == null || v.TopList.resolvedStyle.display == DisplayStyle.None) return;
            var first = v.TopRows[0].Row;
            float rowH = first.worldBound.height;
            if (!(rowH > 1f)) return;
            float room = v.Stats[2].Box.worldBound.yMax - v.TopList.resolvedStyle.paddingBottom - first.worldBound.yMin;
            int fit = Math.Max(2, Math.Min(v.TopWant, (int)((room + .5f) / rowH)));
            for (int i = 0; i < v.TopRows.Length; ++i)
            {
                bool on = i < v.TopWant && (i < fit - 1 || i == fit - 1 && (v.TopMe < fit || v.TopMe == i) || i == v.TopMe);
                if ((v.TopRows[i].Row.resolvedStyle.display != DisplayStyle.None) != on) SetScorerDisplay(v.TopRows[i].Row, on);
            }
        }

        private bool BindFjPlayFallback(FjGraphs g)
        {
            var v = _fjView;
            int passes = g?.Passes ?? 0, ok = g?.PassesOk ?? -1;
            bool known = passes > 0 && ok >= 0 && ok <= passes;
            SetScorerDisplay(v.Games.Canvas, known);
            if (!known) return false;
            v.Games.Title.text = "오늘 플레이";
            v.Games.Head.text = "";
            v.Bars[0].Cap.text = "패스 성공";
            v.Bars[0].Value.text = ok + "/" + passes;
            FjPct(v.Bars[0].Fill, (double)ok / passes);
            int? key = g.KeyPasses, touch = g.Touches;
            bool useKey = key is > 0 || touch is not > 0;
            int second = useKey ? Math.Max(0, key ?? 0) : touch.Value;
            v.Bars[1].Cap.text = useKey ? "키패스" : "터치";
            v.Bars[1].Value.text = key == null && touch == null ? "–" : FjCount(second, "회");
            FjPct(v.Bars[1].Fill, useKey ? Math.Min(1, second / 5d) : Math.Min(1, second / 80d));
            return true;
        }

        // fb4-v1: the season's goals per game in the 전환율 box (big number + 'N경기 M골'); needs both counts.
        private bool BindFjRateFallback(FjCard card, FjData source, bool season)
        {
            var v = _fjView;
            int? goals = season ? FjSeasonCount(card, source) : null;
            var all = card?.Tiles?.Find(t => t.Label == "이번 시즌 전체");
            int? apps = season ? FjValue(all?.Sub, "경기 출전") ?? FjValue(all?.Sub, "경기") ?? source?.Sea?.Apps : null;
            bool known = goals is > 0 && apps is > 0 && goals <= apps * 10;
            SetScorerDisplay(v.Attempts.Canvas, known);
            SetScorerDisplay(v.Ring, false);
            if (!known) return false;
            v.Attempts.Title.text = "경기당 골";
            v.Attempts.Head.text = "";
            v.ShotGoals.text = ((double)goals.Value / apps.Value).ToString("0.00", CultureInfo.InvariantCulture);
            v.ShotXg.text = FjCount(apps, "경기") + " " + FjCount(goals, "골");
            return true;
        }

        private bool BindFjGames(FjGraphs g, int? today, bool season)
        {
            var v = _fjView;
            var games = g?.Games;
            // Only a measured series ending at this scoring event is comparable.
            bool history = season && ValidFjGames(g, today);
            SetScorerDisplay(v.Games.Canvas, history);
            if (!history) return false;
            v.Games.Title.text = "최근 경기 xG";   // fb4-v1: the fallback renames this box
            decimal previous = 0;
            for (int i = 0; i < games.Count - 1; ++i) previous += (decimal)games[i].Xg;
            decimal now = (decimal)games[^1].Xg;
            decimal total = previous + now;
            v.Games.Head.text = FjDecimal((double)total);
            v.Bars[0].Cap.text = "직전 " + FjCount(games.Count - 1, "경기");
            v.Bars[0].Value.text = FjDecimal((double)previous);
            FjPct(v.Bars[0].Fill, total > 0 ? (double)(previous / total) : 0);
            v.Bars[1].Cap.text = "오늘";
            v.Bars[1].Value.text = FjDecimal((double)now);
            double ratio = total > 0 ? (double)(now / total) : 0;
            FjPct(v.Bars[1].Fill, ratio);
            if (ratio > 0)
            {
                v.Meter = v.Bars[1].Fill.style;
                v.Target = (float)ratio * 100f;
            }
            return true;
        }

        private bool BindFjSeason(FjCard card, FjData source, bool season)
        {
            var v = _fjView;
            var series = card.Graphs?.Season;
            int? count = season ? FjSeasonCount(card, source) : null;
            bool known = season && ValidFjSeason(series)
                && (!count.HasValue || count.Value == series[^1]);
            SetScorerDisplay(v.Season.Canvas, known);
            if (!known) return false;
            v.Season.Head.text = "시즌 " + FjCount(series[^1], "골");
            // goal-cols-v1: per-game goals = steps of the cumulative series; the last step is today (series ends at this goal)
            int games = Math.Min(v.GoalCols.Length, series.Length - 1), top = 1;
            for (int i = 0; i < games; ++i) top = Math.Max(top, series[series.Length - games + i] - series[series.Length - games + i - 1]);
            for (int i = 0; i < v.GoalCols.Length; ++i)
            {
                var c = v.GoalCols[i];
                bool on = i < games;
                c.Col.style.display = on ? DisplayStyle.Flex : DisplayStyle.None;
                if (!on) continue;
                int at = series.Length - games + i, goals = series[at] - series[at - 1];
                bool today = i == games - 1;
                c.Num.text = FjNum(goals);
                c.Num.style.color = new StyleColor(v.Palette.Ink(today ? FjGold : FjMuted));
                // cap-short-v1 (PC m8 2560: '3경기전' ran past the 52 px column and showed as '경기?'): 오늘 · 직전 · 2전 · 3전
                int ago = games - 1 - i;
                c.Cap.text = today ? "오늘" : ago == 1 ? "직전" : FjNum(ago) + "전";
                c.Cap.style.color = c.Num.style.color;
                c.Bar.style.backgroundColor = new StyleColor(v.Palette.Ink(goals == 0 ? FjLine : today ? FjGold : 0xc9b98f));
                c.Bar.style.height = goals == 0 ? new StyleLength(2 * _scorerSizeK) : new StyleLength(Length.Percent(100f * goals / top));
            }
            return true;
        }

        private bool BindFjShots(FjCard card, FjData source, int? today, int? shots)
        {
            var v = _fjView;
            bool rate = ValidFjConversion(today, shots) && _fjPrepared[2] != null;
            SetScorerDisplay(v.Attempts.Canvas, rate);
            SetScorerDisplay(v.Ring, rate);
            if (!rate) return false;
            v.Attempts.Title.text = "골 전환율";
            v.Attempts.Head.text = "슈팅 " + FjCount(shots, "회");
            v.ShotGoals.text = FjCount(today, "골");
            int? on = card.Graphs?.OnTarget;
            double? xg = FjShotXg(card, source);
            v.ShotXg.text = on >= 0 && on <= shots ? "유효 " + FjCount(on, "회")
                : xg.HasValue ? "xG " + FjDecimal(xg.Value) : "";
            int pct = (int)Math.Round(100d * today.Value / shots.Value, MidpointRounding.AwayFromZero);
            v.Percentage.text = FjCount(pct, "%");
            SetPicture(v.Ring, _fjPrepared[2]);
            return true;
        }

        private bool BindFjRatings(FjGraphs g, bool season)
        {
            var v = _fjView;
            bool known = season && _fjPrepared[1] != null && ValidFjRatings(g?.Ratings);
            SetScorerDisplay(v.Ratings.Canvas, known);
            if (!known) return false;
            int n = g.Ratings.Length;
            decimal sum = 0;
            for (int i = 0; i < v.Points.Length; ++i)
            {
                var label = v.Points[i];
                SetScorerDisplay(label, i < n);
                if (i >= n) continue;
                sum += (decimal)g.Ratings[i];
                label.text = FjDecimal(g.Ratings[i], "0.0");
                label.style.color = new StyleColor(v.Palette.Ink(i == n - 1 ? FjGold : FjMuted));
            }
            v.Ratings.Head.text = FjCount(n, "경기") + " 평균 " + FjDecimal((double)(sum / n), "0.0");
            SetPicture(v.Ratings.Canvas, _fjPrepared[1]);
            return true;
        }

        private IEnumerable<int> BindScorerFj(FjCard card, FjData source, bool identityBound = false)
        {
            var v = _fjView;
            bool season = ShowScorerSeason(), cup = FjCup(card);
            var g = card.Graphs;
            if (v.Playing) AnimateFjIntro(v, 1);
            v.Meter = null;
            // FjLiveFix already ran once, before the matching ribbon decision.
            if (!identityBound)
            {
                ClearScorerRace();
                BindFjIdentity(card, season);
                yield return 0;
            }
            BindFjHero(card, source, cup, season);
            yield return 0;

            int? today = FjTodayGoals(card, source);
            int? shots = FjShotCount(card, source, today);
            // Early/native snapshots may have observed totals without a graph model.
            var plots = g;
            if (g == null || g.Shots != shots || g.Goals != today)
                plots = new FjGraphs { Shots = shots, Goals = today, Ratings = g?.Ratings, Season = g?.Season };
            while (PrepareNextPlot(plots, season)) yield return 0;
            (_fjPlots, _fjSparePlots) = (_fjSparePlots, _fjPlots);
            bool sOk = BindFjSeason(card, source, season), gOk = BindFjGames(g, today, season), tOk = BindFjShots(card, source, today, shots), rOk = BindFjRatings(g, season);
            bool tReal = tOk;
            // fb4-v1 (jacob 12-18 '4칸은 유지 · XG못읽으면 다른두개'): right after a goal FM often has no shot/xG yet → instead of
            //   dropping those two boxes, show today's passing (패스 성공 + 키패스/터치) and the season's goals per game
            if (!gOk) gOk = BindFjPlayFallback(g);
            if (!tOk) tOk = BindFjRateFallback(card, source, season);
            int count = (sOk ? 1 : 0) + (gOk ? 1 : 0) + (tOk ? 1 : 0) + (rOk ? 1 : 0);
            // Publish all four flags together. A zero-panel snapshot can still carry
            // useful facts, but it must never expose an empty chart shell.
            SetScorerDisplay(v.Season.Box, sOk);
            SetScorerDisplay(v.Games.Box, gOk);
            SetScorerDisplay(v.Attempts.Box, tOk);
            SetScorerDisplay(v.Ratings.Box, rOk);
            if (tReal && count == 1)
            {
                v.Attempts.Head.text = "오늘";
                v.ShotXg.text = "슈팅 " + FjCount(shots, "회");
            }
            v.PlotCount = count;
            // fj-panels-why-v1 (jacob 6.0.34 LEY 3-1 CAM 53′ '이거만나옴': name band only, no charts): one line per card change says which panel
            //   failed and on what (web card present, today goals/shots, season count vs the series end, last game G/xG vs today).
            try
            {
                string why = "min=" + _scorerWaitMinRaw + " " + (sOk ? "S" : "s") + (gOk ? "G" : "g") + (tOk ? "T" : "t") + (rOk ? "R" : "r") + " web=" + (source?.Card != null) + " season=" + season
                    + " today=" + today + " shots=" + shots + " cnt=" + (season ? FjSeasonCount(card, source) : null) + " ser=" + (g?.Season == null ? "-" : g.Season.Length + "/" + g.Season[^1])
                    + " games=" + (g?.Games == null ? "-" : g.Games.Count + "/" + g.Games[^1]?.G + "/" + g.Games[^1]?.Xg.ToString("0.00", CultureInfo.InvariantCulture)) + " xg=" + g?.Xg?.ToString("0.00", CultureInfo.InvariantCulture)
                    + " rat=" + (g?.Ratings?.Length ?? -1) + " prep=" + (_fjPrepared[0] != null ? 1 : 0) + (_fjPrepared[1] != null ? 1 : 0) + (_fjPrepared[2] != null ? 1 : 0);
                if (why != _fjWhyLast && _fjWhyN < 40) { _fjWhyLast = why; ++_fjWhyN; Plugin.L.LogInfo("[scorer] panels " + System.Text.RegularExpressions.Regex.Replace(v.PlayerName ?? "", "<[^>]+>", "") + " · " + why); }
            }
            catch (Exception) { }
            if (_momentUntil != DateTime.MinValue)
            {
                // The race is separately mounted. Publish it and the card together
                // on the first released, non-replay slice after the centre closes.
                _momentBodyReady = true;
                yield return 0;
            }
            BindScorerRace(card, source?.Card == null, season, cup);
            FinishR3Panels(card, source, season, sOk, gOk, tOk, rOk);
        }

        // Independent series, including today's entry. An absent value, a stale
        // final sample or fewer than three observations cannot form a trend.
        private static bool ValidFjGames(FjGraphs graphs, int? today)
        {
            var games = graphs?.Games;
            if (games == null || games.Count is < 3 or > 5 || !today.HasValue || !graphs.Xg.HasValue) return false;
            if (today > 0 && graphs.Xg < 0.005) return false;   // fj-stale-v1: today's bar would read 0.00 for a scored goal
            foreach (var game in games)
                if (game == null || game.G is < 0 or > 200 || !double.IsFinite(game.Xg) || game.Xg is < 0 or > 200)
                    return false;
            return games[^1].G == today && games[^1].Xg == graphs.Xg;
        }

        private static bool ValidFjSeason(int[] series)
        {
            if (series == null || series.Length is < 3 or > 256) return false;
            int prev = 0;
            foreach (int n in series)
            {
                if (n < prev || n > 65535) return false;
                prev = n;
            }
            return series[^1] > series[^2];
        }

        private static bool ValidFjRatings(double[] values)
        {
            if (values == null || values.Length is < 3 or > 5) return false;
            foreach (double n in values)
                if (!double.IsFinite(n) || n <= 0 || n > 10) return false;
            return true;
        }

        private static bool ValidFjConversion(int? goals, int? shots) =>
            shots is > 0 and <= 200 && goals > 0 && goals <= shots;

        private FjPalette _fjPrepPalette;
        private bool _fjPrepSeason;
        private FjGraphs _fjPrepGraphs;
        private int _fjPrepMask, _fjPrepNext;
        private readonly Texture2D[] _fjPrepared = new Texture2D[3];

        private void ResetPlotPreparation()
        {
            _fjPrepGraphs = null;
            _fjPrepPalette = null;
            _fjPrepMask = _fjPrepNext = 0;
            Array.Clear(_fjPrepared, 0, _fjPrepared.Length);
        }

        // The sender publishes immutable cards. A replacement or changed season
        // setting invalidates partial work. The renderer still reuses identical plots.
        private bool PrepareNextPlot(FjGraphs graphs, bool season, bool requestTurn = false)
        {
            var palette = _fjView?.Palette;
            if (graphs == null || palette == null) return false;
            if (!ReferenceEquals(graphs, _fjPrepGraphs) || season != _fjPrepSeason ||
                !ReferenceEquals(palette, _fjPrepPalette))
            {
                ResetPlotPreparation();
                _fjPrepGraphs = graphs;
                _fjPrepPalette = palette;
                _fjPrepSeason = season;
                _fjPrepMask = /* goal-cols-v1: the season plot is plain elements now */ 0 |
                    (season && ValidFjRatings(graphs.Ratings) ? 2 : 0) |
                    (ValidFjConversion(graphs.Goals, graphs.Shots) ? 4 : 0);
            }
            int mask = _fjPrepMask;
            while (_fjPrepNext < _fjPrepared.Length && (mask & (1 << _fjPrepNext)) == 0) _fjPrepNext++;
            if (_fjPrepNext == _fjPrepared.Length || (requestTurn && !TryInFmWork(InFmWork.Scorer))) return false;
            int index = _fjPrepNext++;
            _fjPrepared[index] = BakeFjPlot(index, graphs, index == 2 ? 72 : 154, index == 2 ? 72 : 55);
            return true;
        }

        // Keep the visible plots intact while the next immutable snapshot is prepared.
        private FjPlot[] _fjPlots = new FjPlot[3], _fjSparePlots = new FjPlot[3];

        // SetPixels32 copies the fully repainted raster synchronously. Keep the
        // live and spare textures separate, share only same-size CPU scratch.
        private Color32[] _fjLineRaster, _fjRingRaster;
        private Color32[] FjRaster(int index, int count)
        {
            ref var pixels = ref (index == 2 ? ref _fjRingRaster : ref _fjLineRaster);
            if (pixels == null || pixels.Length != count) pixels = new Color32[count];
            return pixels;
        }

        private Texture2D BakeFjPlot(int index, FjGraphs graphs, int width, int height)
        {
            if (graphs == null || width < 16 || height < 16 || width > 2048 || height > 256 ||
                (index == 1 && !ValidFjRatings(graphs.Ratings))) return null;
            // Prewarming can start before the portrait is visible and continue after
            // release. Never switch banks midway or write to the live image.
            var cache = _fjSparePlots;
            try
            {
                var plot = cache[index];
                if (plot == null || plot.W != width || plot.H != height || !plot.Matches(_fjView.Palette))
                {
                    plot?.Release();
                    cache[index] = plot = new FjPlot(width, height, _fjView.Palette, FjRaster(index, width * height));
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
            _fjLineRaster = _fjRingRaster = null;
            ResetPlotPreparation();
            try { if (_fjView?.Sash != null) UnityEngine.Object.Destroy(_fjView.Sash); } catch (Exception) { }
            if (_fjView != null) DropBandTexture(ref _fjView.MomentTip);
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

            internal FjPlot(int w, int h, FjPalette palette, Color32[] raster)
            {
                _palette = palette;
                Gold = palette.Packed(FjGold); Paper = palette.Packed(FjSub);
                W = w; H = h;
                _pixels = raster;
            }

            internal bool Matches(FjPalette palette) => ReferenceEquals(_palette, palette);

            internal void Release()
            {
                try { if (_texture != null) UnityEngine.Object.Destroy(_texture); } catch (Exception) { }
                _texture = null;
                _source = null;
            }

            // Distinct immutable cards may have identical plots, e.g. late assist data.
            private bool Same(int index, FjGraphs g)
            {
                if (_source == null) return false;
                if (ReferenceEquals(_source, g)) return true;
                if (index == 0) return _source.Season.AsSpan().SequenceEqual(g.Season);
                if (index == 2) return g.Shots == _source.Shots && g.Goals == _source.Goals;
                return _source.Ratings.AsSpan().SequenceEqual(g.Ratings);
            }

            internal Texture2D Render(int index, FjGraphs g)
            {
                if (_texture != null && Same(index, g)) return _texture;
                Array.Fill(_pixels, Ink(Paper));
                if (_palette.Style == "f" && index != 2) LampBars(g, index == 0);
                else if (index == 0) SeasonStep(g.Season);
                else if (index == 1) Ratings(g.Ratings);
                else ConversionRing(g.Goals.Value, g.Shots.Value);
                if (_texture == null)
                {
                    _texture = new Texture2D(W, H, TextureFormat.RGBA32, false);
                    _texture.hideFlags = HideFlags.HideAndDontSave;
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

            private void Rules()
            {
                var grid = Ink(_palette.Packed(FjLine));
                Array.Fill(_pixels, grid, W * 8, W);
                Array.Fill(_pixels, grid, W * (H / 2), W);
                Array.Fill(_pixels, grid, W * (H - 9), W);
            }

            // Every fixture gets its own horizontal interval. The vertical edge
            // belongs to the fixture where the cumulative count actually rose.
            private void SeasonStep(int[] series)
            {
                Rules();
                int last = series.Length - 1;
                double dx = (W - 17d) / last;
                double dy = (H - 17d) / (series[last] - series[0]);
                var tint = Ink(Gold);
                double prev = 8;
                for (int i = 1; i <= last; ++i)
                {
                    double left = 8 + dx * (i - 1), right = 8 + dx * i;
                    double next = 8 + (series[i] - series[0]) * dy;
                    for (int x = (int)Math.Ceiling(left); x < right; ++x)
                        for (int y = 4; y < prev - 1; ++y) Pixel(x, y, tint, .12);
                    Shape((left + right) * .5, prev, dx * .5 + 1, 1.5, 1, Gold);
                    if (next > prev)
                        Shape(right, (next + prev) * .5, 1.5, (next - prev) * .5 + 1, 1, Gold);
                    prev = next;
                }
                Shape(8, 8, 4, 4, 4, _palette.Packed(FjText));
                Shape(W - 9, H - 9, 5.5, 5.5, 5.5, Gold);
            }

            // Home End uses the same prevalidated, cached raster as the normal
            // plots. Each column ends on a real fixture. No per-bulb UI elements.
            private void LampBars(FjGraphs g, bool season)
            {
                int samples = season ? g.Season.Length : g.Ratings.Length;
                int bars = Math.Min(16, samples);
                double top = season ? g.Season[^1] : 10;
                // lamp-base-v1 (jacob 12-18 '왼쪽 밑 그래프 읽기 어려움': 17,17,17,17,18 drew five full bars): cumulative goals start
                //   from a baseline below the first game, as far below as the rise, so the climb is visible; ratings keep 0–10
                double floor = season ? Math.Max(0, g.Season[0] - Math.Max(1, top - g.Season[0])) : 0;
                var track = Ink(_palette.Packed(FjLine));
                var last = Ink(Gold);
                var prior = Ink(0xffe7b4);
                for (int i = 0; i < bars; ++i)
                {
                    int sample = (i + 1) * samples / bars - 1;
                    double n = season ? g.Season[sample] : g.Ratings[sample];
                    int x = i * W / bars + 2, width = (i + 1) * W / bars - x - 2;
                    var lit = i == bars - 1 ? last : prior;
                    for (int y = 0; y < H; ++y)
                        if (y % 5 < 4) Array.Fill(_pixels, y < (n - floor) * H / Math.Max(1, top - floor) ? lit : track, y * W + x, width);
                }
            }

            private void ConversionRing(int goals, int shots)
            {
                double stop = Math.PI * 2 * goals / shots;
                var fill = Ink(_palette.Packed(0x69e7c5));
                var track = Ink(_palette.Packed(FjLine));
                if (_palette.Style is "e" or "f")
                {
                    // Print and LED use a bar below the percentage, not a ring.
                    int through = (int)Math.Round((double)W * goals / shots);
                    for (int x = 0; x < W; ++x)
                    {
                        if (_palette.Style == "f" && x % 6 == 5) continue;
                        for (int y = 3; y < 10; ++y) _pixels[y * W + x] = x < through ? fill : track;
                    }
                    return;
                }
                for (int y = 0; y < H; y++)
                for (int x = 0; x < W; x++)
                {
                    double dx = x - (W - 1) * .5, dy = y - (H - 1) * .5;
                    double coverage = 3.5 - Math.Abs(Math.Sqrt(dx * dx + dy * dy) - (W * .5 - 5));
                    if (coverage <= 0) continue;
                    double angle = Math.Atan2(dx, dy);
                    if (angle < 0) angle += Math.PI * 2;
                    Pixel(x, y, angle < stop ? fill : track, coverage);
                }
            }

            private void Ratings(double[] points)
            {
                double lo = points[0], hi = points[0];
                foreach (double rating in points)
                {
                    lo = Math.Min(lo, rating);
                    hi = Math.Max(hi, rating);
                }
                double Y(double value) => hi > lo ? 8 + (H - 17d) * (value - lo) / (hi - lo) : H * .5;
                double step = (double)W / points.Length;
                Rules();
                var ink = Ink(_palette.Packed(0x84def8));
                for (int i = 1; i < points.Length; i++)
                {
                    double x0 = step * (i - .5), y0 = Y(points[i - 1]);
                    double dy = Y(points[i]) - y0, length = Math.Sqrt(step * step + dy * dy);
                    for (int x = (int)x0; x < W && x <= x0 + step; x++)
                    {
                        double yAt = y0 + (x - x0) * dy / step;
                        for (int y = 4; y < yAt - 2; ++y) Pixel(x, y, ink, .12);
                        for (int y = Math.Max(0, (int)yAt - 3); y < H && y <= yAt + 3; ++y)
                        {
                            double distance = Math.Abs((x - x0) * dy - (y - y0) * step) / length;
                            Pixel(x, y, ink, 1.6 - distance);
                        }
                    }
                }
                for (int i = 0; i < points.Length; i++)
                {
                    bool last = i == points.Length - 1;
                    int r = last ? 5 : 4;
                    Shape(step * (i + .5), Y(points[i]), r, r, r, last ? Gold : _palette.Packed(FjText));
                }
            }
        }

        private (Texture2D Home, Texture2D Away) ScorerTeamLogos()
        {
            bool managerAway = _fjView.AwaySide != _scorerTheirs;
            var home = _scorerHomeLogo ?? (!managerAway ? _scorerCrest : null);
            var away = _scorerAwayLogo ?? (managerAway ? _scorerCrest : null);
            if (_scorerTheirs && _ppHomeRaw == _scorerHomeRaw && _ppAwayRaw == _scorerAwayRaw &&
                (_ppCrestDate ?? "") == (_scorerBindDate ?? ""))
            {
                home ??= _ppCrestTex[0];
                away ??= _ppCrestTex[1];
            }
            return (home, away);
        }

        private void BindScorerTeamLogos()
        {
            var v = _fjView;
            if (v?.HomeLogo == null) return;
            var (home, away) = ScorerTeamLogos();
            if (home != null) SetPicture(v.HomeLogo, home);
            if (away != null) SetPicture(v.AwayLogo, away);
            SetScorerDisplay(v.HomeLogo, home != null);
            SetScorerDisplay(v.AwayLogo, away != null);
        }

        // The ribbon is a sibling of the original card surface. The score,
        // player, plots and right-hand race retain their own coordinate systems.
        private void BuildScorerRibbon()
        {
            var v = _fjView;
            var bar = v.MomentRibbon = new VisualElement { pickingMode = PickingMode.Ignore };
            bar.style.position = Position.Absolute;
            bar.style.left = bar.style.top = 0f;
            bar.style.flexDirection = FlexDirection.Row;
            bar.style.alignItems = Align.Stretch;
            bar.style.backgroundColor = new StyleColor(FjRgb(0x282215));
            bar.style.borderTopWidth = bar.style.borderBottomWidth = 1f;
            bar.style.borderTopColor = bar.style.borderBottomColor = new StyleColor(FjRgb(0x685426));
            SetScorerDisplay(bar, false);
            _scorerCard.Add(bar);
            Label Run(int ink, TextAnchor align)
            {
                var l = GoalLabel("", 16f, FjRgb(ink), true);
                l.style.unityTextAlign = new StyleEnum<TextAnchor>(align);
                l.style.flexShrink = 0f;
                bar.Add(l);
                return l;
            }
            v.MomentLabel = Run(0x161616, TextAnchor.MiddleCenter);
            v.MomentLabel.style.backgroundColor = new StyleColor(FjRgb(0xf2b134));
            v.MomentEdge = new VisualElement { pickingMode = PickingMode.Ignore };
            v.MomentEdge.style.flexShrink = 0f;
            bar.Add(v.MomentEdge);
            v.MomentDetail = Run(0xfff7e9, TextAnchor.MiddleLeft);
            v.MomentDetail.enableRichText = true;
            FjStretch(v.MomentDetail);
            v.MomentSide = Run(0xffce76, TextAnchor.MiddleRight);
        }

        // One tiny, opaque diagonal end cap for all moments in this document.
        private void PrepareMomentTip(ScorerFjView v)
        {
            if (v.MomentTipTried) return;
            v.MomentTipTried = true;
            const int width = 13, height = 36;
            var tip = new BandBitmap(width, height);
            for (int y = 0; y < height; y++)
            {
                // BandBitmap rows start at the top. Both halves are fully opaque.
                int split = 1 + (height - 1 - y) * width / height;
                tip.Run(y, 0, split, 0xf2b134);
                tip.Run(y, split, width, 0x282215);
            }
            v.MomentTip = tip.Bake(this);
            if (v.MomentTip != null) Try(() => SetPicture(v.MomentEdge, v.MomentTip));
        }

        private float LayoutScorerRibbon(ScorerFjView v, bool folded)
        {
            bool expanded = _scorerMoment != null && !folded && !v.Compact;
            SetScorerDisplay(v.MomentRibbon, expanded);
            float k = v.LayoutK;
            float extra = expanded ? Mathf.Min(36f * k, 36f / PpPanelScale()) : 0f;
            // The mover's real header, the legacy +/- and close buttons and the
            // persistent size toggle move together, including their hit targets.
            v.Main.style.marginTop = v.Grip.style.marginTop = v.Mode.style.marginTop = extra;
            if (!expanded) return 0f;
            PrepareMomentTip(v);
            var m = _scorerMoment;
            v.MomentRibbon.style.height = extra;
            v.MomentRibbon.style.width = v.Width;
            v.MomentLabel.style.paddingLeft = v.MomentLabel.style.paddingRight = 14f * k;
            v.MomentLabel.style.minWidth = 112f * k;
            v.MomentEdge.style.width = 13f * k;
            v.MomentDetail.style.paddingLeft = v.MomentDetail.style.paddingRight = 12f * k;
            v.MomentSide.style.paddingRight = 16f * k;
            v.MomentSide.style.maxWidth = v.Width * .47f;
            float Size(float px) => Mathf.Min(extra * .68f, Mathf.Max(v.LayoutFloor, px * k));
            v.MomentLabel.style.fontSize = Size(17f);
            v.MomentDetail.style.fontSize = Size(16f);
            v.MomentSide.style.fontSize = Size(15f);
            v.MomentLabel.text = FjPlain(m.Label);
            v.MomentSide.text = FjPlain(m.Side);
            SetScorerDisplay(v.MomentSide, v.MomentSide.text.Length > 0);
            string detail = FjPlain(m.Detail);
            int sep = detail.IndexOf(" | ", StringComparison.Ordinal);
            if (detail.EndsWith("′", StringComparison.Ordinal))
            {
                string prefix = sep < 0 ? "" : detail[..sep], times = sep < 0 ? detail : detail[(sep + 3)..];
                if (sep >= 0 && R3Em(detail) + R3Em(m.Label) + R3Em(v.MomentSide.text) > 34f) detail = prefix;
                else
                {
                    int last = times.LastIndexOf(' ') + 1;
                    detail = (sep < 0 ? "" : prefix + "  <color=#937741>│</color>  ") + times[..last] +
                        "<color=#F2B134>" + times[last..] + "</color>";
                }
            }
            else detail = detail.Replace(" | ", "  <color=#937741>│</color>  ");
            v.MomentDetail.text = detail;
            return extra;
        }

        private void SetScorerMode(bool compact, bool remember = true)
        {
            var v = _fjView;
            v.Compact = compact;
            v.Mode.text = compact ? "크게" : "− 작게";
            if (remember) _mvScorer.SetCompact(compact);
            UpdateR3Size(v, true);
        }

        private void SetScorerFold(bool folded)
        {
            var v = _fjView;
            if (v?.Mode == null || v.Width <= 0) return;
            if (folded)
            {
                _scorerFoldLbl.style.fontSize = Mathf.Max(v.LayoutFloor, 16f * v.LayoutK);
                _scorerFoldLbl.style.color = new StyleColor(v.Style == "b" ? Color.white : v.Palette.Ink(FjText));
            }
            if (_scorerExpand != null) _scorerExpand.text = folded ? "+" : "–";
            SetScorerDisplay(v.Main, !folded && !v.Compact);
            SetScorerDisplay(v.Small, !folded && v.Compact);
            SetScorerDisplay(v.Mode, !folded);
            SetScorerDisplay(_scorerFoldLbl, folded);
            float head = v.Compact ? v.Height : R3Header(v);
            float foldH = Mathf.Max(PpPx(32), 24f / PpPanelScale());
            _scorerCard.style.width = v.Width;
            float extra = LayoutScorerRibbon(v, folded);
            _scorerRibbonH = folded ? 0f : extra;   // race-below-v1b (Fable FIX-1): the race strip starts under the ribbon too
            _scorerCard.style.height = folded ? foldH : v.Height + extra;
            // Hover-only minimize/close stay in the drag zone, away from the persistent toggle.
            v.Grip.style.width = folded ? v.Width : v.Compact ? Mathf.Max(0, v.Width - (v.SmallTotal != null ? 76 : 55) * v.LayoutK)
                : v.Width - Mathf.Max(PpPx(10f), 9 * v.LayoutK) - 74 * v.LayoutK;
            v.Grip.style.height = folded ? foldH : head;
            var bg = folded && v.Style == "b" ? FjRgb(0x092641) : v.Palette.Ink(FjPlate);
            if (!folded) bg.a = 0f;
            v.Grip.style.backgroundColor = new StyleColor(bg);
            ReflowScorerRace(v, folded);
        }

        // Explicit scorerpreview fixture only. Never used as a live fallback.
        private static FjCard PreviewScorerFj() => new FjCard
        {
            V = 2, Col = "#161616", H = 316, Wm = 9, Form = new[] { 1, 1, 0, 1, 3 },
            Polish = new FjPolish { Title = "시즌 9호 골", FormLead = "최근 5경기", FormGold = "6골" },
            Score = new FjScore { Home = "블랙번", Away = "레이턴 오리엔트", Hs = 0, As = 4, Min = "56", Side = "a", Comp = "챔피언십" },
            Who = new FjWho { First = "Mamadou", Last = "DOUMBIA", FaceKey = "Mamadou Doumbia" },
            Tags = new() { new() { T = "해트트릭", B = true } },
            Tiles = new() {
                new() { Label = "이번 시즌 전체", Value = "9", Unit = "호골", Sub = "9경기 출전", Hl = true },
                new() { Label = "오늘 기대득점", Value = "1.21", Unit = "xG", Sub = "슈팅 4" }
            },
            Rank = new FjRank { N = 4, League = "챔피언십", G = new() {
                new() { Rk = "=1", N = "H. Wright", V = 4, Team = "COV" },
                new() { Rk = "=1", N = "R. Koné", V = 4, Team = "QPR" },
                new() { Rk = "=3", N = "A. Priske", V = 3, Team = "BIR" },
                new() { Rk = "=3", N = "Mamadou Doumbia", V = 3, Me = true, Team = "LEY" }
            } },
            Graphs = new FjGraphs {
                Season = new[] { 1, 1, 2, 3, 4, 5, 5, 6, 9 },
                Games = new() {
                    new() { Opp = "DER", Xg = .50, G = 1 }, new() { Opp = "SHE", Xg = .81, G = 1 },
                    new() { Opp = "WAT", Xg = .47, G = 0 }, new() { Opp = "HUL", Xg = .92, G = 1 },
                    new() { Opp = "BBR", Xg = 1.21, G = 3 }
                },
                Ratings = new[] { 8.0, 8.1, 7.0, 5.9, 9.2 },
                Shots = 4, OnTarget = 3, Goals = 3, Xg = 1.21, Rate = 9.2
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
                var toggle = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(InFmCost.Bind(() => {
                    if (_scorerShowing) SetScorerFold(_scorerLine = !_scorerLine);
                }));
                _scorerHover.Add(toggle);
                c.add_clicked(toggle);
                return c;
            }
            _scorerCloseHandler = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(InFmCost.Bind(() => _scorerDismissAsk = true));
            c.add_clicked(_scorerCloseHandler);
            var en = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(InFmCost.Bind<PointerEnterEvent>(_ => _scorerHot = true));
            var lv = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(InFmCost.Bind<PointerLeaveEvent>(_ => _scorerHot = false));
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
            if (_momentOnScreen) HideMomentCentre();
            _momentUntil = DateTime.MinValue;
            _momentBodyReady = false;
            if (!rebind) { _scorerMoment = null; _momentResolved = false; }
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
            ReleasePortraitArtR3();
            _scorerSideRace = null;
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
