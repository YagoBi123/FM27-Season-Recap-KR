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

        private const float ScorerSideX = 28f; // card-under-sb (jacob 12-22): left edge lines up with FM's scoreboard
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
        private bool _scorerPreviewMode, _scorerPreviewSparse, _scorerPreviewHat;
        private DateTime _scorerPreviewNext;
        private string _scorerFaceWhyKey;
        private string _scorerBuiltPlace, _scorerHomeRaw, _scorerAwayRaw, _scorerActiveName, _scorerActiveFaceKey;
        private string _scorerWaitWho, _scorerWaitAst, _scorerWaitMinRaw, _scorerPreviewKey;
        private FjData _scorerWaitFj;
        private string _scorerFaceAsked;
        private readonly GoalCounts _scorerCounts = new(), _scorerTheirCounts = new();
        private bool _scorerTheirs, _scorerOwnGoal, _scorerOfficial;
        private bool _scorerCrestsOnly;   // the last read took the crests alone: the scorer card is on the web and the centre goal asks for its two faces itself (InFmPairFaces)
        private bool OpponentPortrait => _scorerTheirs != _scorerOwnGoal;
        private bool OurOwnGoal => _scorerOwnGoal && !_scorerTheirs && !_scorerPreviewMode;   // own-name-v1: our goal, put in by one of theirs
        private string _scorerMatchKey;
        private bool _scorerRepair;
        private float _scorerSizeK;
        private Action _scorerDismissAction;
        private Texture2D _scorerBoundFace;
        private float _scorerAppliedX = -1f, _scorerAppliedY = -1f;
        // Main-thread only: ensures club fill behind the white shirt number has >= 4.5:1 contrast with #FFFFFF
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
        // card-under-sb (jacob 12-22 03:22 KST "스코어보드 밑에 붙여"): FM's scoreboard ends ~48 px
        // down at 1080p, so the card sits right under it instead of leaving a 60 px gap.
        private const float ScorerTopInset = 56f;
        private static float ScorerSafeTopStatic() => Mathf.Max(PpPx(ScorerTopInset), 52f / PpPanelScale());
        private float ScorerSafeTop() => ScorerSafeTopStatic();
        private void ComputeScorerDefaultPos(out float wantX, out float wantY)
        {
            wantX = _scorerPlace == "tc" ? 0f : PpPx(ScorerSideX);
            wantY = _scorerPlace == "bl" ? PpPx(144f) : ScorerSafeTop();
        }

        private void TickInFmScorer()
        {
            var now = DateTime.UtcNow;
            if (!_scorerOn)
            {
                _scorerHs = _scorerAs = -1; _scorerPendingGoal = false;
                if (_scorerObject != null || _scorerSteps != null || _scorerResume) DestroyScorerDocument("off");
                if (_igOn && !_igBroken) WarmGoalFaces(now);
                else if (_scorerOwnedTextures.Count > 0) ClearScorerFaces();
                return;
            }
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

                bool wantPreviewFull = _infmNamed.Contains("scorerpreview") || ArrangeSample;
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
                // The parked card has no interactive geometry. Keep uploads flowing,
                // and use the existing 250 ms inspection for idle style/position checks.
                if (!_open && !wantPreview && !_scorerPreviewMode && !_scorerShowing &&
                    !_scorerResume && !_scorerPendingGoal && _scorerBind == null &&
                    _scorerSteps == null && _scorerObject != null && now < _scorerNextLook)
                {
                    PumpScorerFaceUploads();
                    return;
                }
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
                    bool cycle = wantPreviewFull && !_arOn && _scorerPreviewMode && _scorerPreviewKey == pk &&
                        _scorerShowing && _scorerBind == null && !_fjView.Inside && now >= _scorerPreviewNext;
                    if (!_scorerPreviewMode || _scorerPreviewKey != pk || cycle)
                    {
                        _scorerPreviewHat = cycle && !_scorerPreviewHat;
                        _scorerPreviewNext = now.AddSeconds(9);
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
                    TickGoalArt(now);
                    _scorerShownAt = now; // hold steady while preview word is active
                    if (_momentUntil == DateTime.MinValue) TickScorerDetails(now);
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
                if (_scorerShowing) TickGoalArt(now);
                TickScorerLifetime(now);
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

        // goal-face-v1 (jacob 12-22 photos: "CA", "VB", "AG" in the centre goal): with the scorer card drawn on the web this piece was
        // off, and with it the only reader of the pictures. The centre goal keeps them warm now, once when the match appears and nothing
        // during play: both crests, and our squad's photos too when a worn set with a photo is on.
        private void WarmGoalFaces(DateTime now)
        {
            try
            {
                if (LiveMatch.CardNow is not { } card)
                {
                    if (_scorerOwnedTextures.Count > 0 && !Parked(KickPart.Goal)) ClearScorerFaces();
                    _scorerHomeRaw = _scorerAwayRaw = null;
                    return;
                }
                if (card.Home != _scorerHomeRaw || card.Away != _scorerAwayRaw) ResetScorerMatch(card.Home, card.Away);
                if (now >= _scorerNextPreloadTry && _scorerPreloadTask == null && _scorerUploadQueue == null)
                {
                    _scorerNextPreloadTry = now.AddSeconds(2);
                    TryStartScorerFacePreload(now, card.Home, card.Away, null);
                }
                PumpScorerFaceUploads();
            }
            catch (Exception e)
            {
                _scorerNextPreloadTry = now.AddSeconds(60);
                try { Plugin.L.LogWarning("[goal-face] " + e.GetBaseException().Message); } catch (Exception) { }
            }
        }

        private void ShowScorerPreviewSample(
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) raw, bool sparse)
        {
            string sampleWho = !sparse ? "득점 선수" :
                LiveHub.LastSeasonData?.Players is { Count: > 0 } pls && !string.IsNullOrWhiteSpace(pls[0]?.Name)
                ? pls[0].Name.Trim() : "Brad Marshall";
            int at = sparse ? 34 : _scorerPreviewHat ? 56 : 12;
            var sampleFj = new FjData {
                Mid = "preview", T = at, Who = sampleWho,
                Tags = new[] { _scorerPreviewHat ? "해트트릭" : "선제골" },
                Story = sparse ? null : _scorerPreviewHat ? PreviewStoryHat : PreviewStory,
                Sea = new FjData.Season { G = sparse ? 4 : _scorerPreviewHat ? 9 : 7 },
                Tdy = new FjData.Today { G = _scorerPreviewHat ? 3 : 1 }
            };
            ShowInFmScorer(sampleWho, "", FjNum(at) + "′", at, raw, sampleFj);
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
            ClearScorerFaces(); DismissInFmScorer();
        }

        private void InspectInFmScorer(DateTime now,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c, bool quiet)
        {
            // replay-named-v1 (PC b642 m5 43′ Priske: goal sighted late, FM replay began at once, card waited the whole 20 s replay
            //   with the name known): a pending goal that already has its name goes on to show during the replay; only the name wait pauses.
            if (GoalReplay && !(_scorerPendingGoal && !_scorerRepair && _scorerWaitWho != null))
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
            if (_scorerDip.Hold(now, _scorerHs, _scorerAs, hs, @as, dipMin, OffSaid)) return;   // dip-guard-v1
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
                _scorerPendingGoal = !quietNow && !rollback && prior >= 0 && (_scorerTheirs ? _goalTheirs : ours > prior);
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
            if (info is { } ev && LiveMatchOver(ev.Done, c.Period, c.Min))
            { DismissInFmScorer(); return; }

            var verdict = ResolveGoalVerdict(now, scoringHome, hs, @as, info, delta, c.Scorers, counts, _scorerTheirs);
            if (verdict == null) return;
            bool ownGift = verdict.Name.OwnGoal && !_scorerTheirs;   // own-name-v1
            string who = ownGift ? verdict.Name.OwnBy : verdict.Name.Who;
            var fj = verdict.Feed;
            bool changed = _scorerWaitWho != null && (who == null || (_scorerTheirs
                ? !string.Equals(_scorerWaitWho, who, StringComparison.OrdinalIgnoreCase) ||
                    _scorerOwnGoal != verdict.Name.OwnGoal || _scorerWaitAst != verdict.Assist ||
                    (!_scorerOfficial && (verdict.Name.Official || delta != null)) || _scorerWaitMinRaw != (verdict.OfficialMinute ?? verdict.Minute)
                : _scorerOwnGoal != ownGift || !(ownGift ? string.Equals(_scorerWaitWho, who, StringComparison.OrdinalIgnoreCase) : SameScorer(_scorerWaitWho, who))));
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
            if (ownGift && who == null)   // nobody named: the GOAL band alone, as before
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
                if (!GoalArtReady && !_scorerTheirs && !_scorerRepair && elapsed < ScorerIncidentWaitMax && (_scorerPreloadTask != null || _scorerUploadQueue != null) && (now - _scorerNameAt).TotalSeconds < 2.5)
                    return;
            }
            if (!_scorerTheirs && !ownGift && !_scorerRepair && fj?.Card == null && (now - _scorerNameAt).TotalSeconds < ScorerFjWaitMax && elapsed < ScorerIncidentWaitMax) return;
            _scorerPendingGoal = false;
            // opp-goal-only-v1b (jacob 12-21 02:26 KST, Derby goal vs Leyton: "골먹힐떄 … 선수창은 나오지않게하고 goal만"): a goal against
            // shows only the GOAL band. The wait above still runs so the band gets the scorer's photo; the card itself is for our goals.
            if (_scorerTheirs) { LogTheirGoal(now, skipped: true); return; }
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
            internal bool Hold(DateTime now, int curHs, int curAs, int hs, int @as, int min, bool sure = false)
            {
                if (curHs < 0 || curAs < 0 || (hs >= curHs && @as >= curAs)) { _looks = 0; return false; }
                if (!sure && (_looks == 0 || hs != _hs || @as != _as)) { _hs = hs; _as = @as; _seenAt = now; _looks = 1; return true; }
                _looks++;
                if (!sure && (now - _seenAt).TotalSeconds < 1.5) return true;   // sure: FM's caption says the goal is off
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
            bool crestsOnly = !_scorerOn && GoalPlateLook;
            if (crestsOnly != _scorerCrestsOnly) { _scorerCrestsOnly = crestsOnly; _scorerPreloadDone = false; }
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
                    for (int i = 0; i < count && !crestsOnly; i++) AddCandidate(_scorerMenBuf[i].Name);
                    var squad = crestsOnly ? null : LiveHub.LastSeasonData?.Players;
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

        private bool ReadScorerFaces(string home, string away, List<(string Name, ArtworkImage Image)> requests)
        {
            try { Plugin.LoadArtworkDecoder(); } catch (Exception) { return false; }
            _scorerPreloadTask = DecodeScorerBatch(home, away, requests);
            return true;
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
            // cropped buffer cannot be uploaded, keep the shirt number.
            var tex = UploadPicture(item.Image, item.Pixels, item.Error, allowNativeFallback: !portrait);
            if (portrait) _scorerPortraitSources[item.Image.Contents] = tex;
            if (tex == null) return;
            _scorerOwnedTextures.Add(tex);
            if (item.Name == ScorerHomeKey || item.Name == ScorerAwayKey)
            {
                if (item.Name == ScorerHomeKey) _scorerHomeLogo = tex; else _scorerAwayLogo = tex;
                if (_scorerShowing && _fjView != null) BindScorerTeamLogos();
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
            _scorerBoundFace = tex;
            if (tex != null)
            {
                SetFacePicture(_fjView.Face, tex);
                SetFacePicture(_fjView.SmallFace, tex);
            }
            SetScorerDisplay(_fjView.SmallFace, tex != null);
            SetScorerDisplay(_fjView.SmallShirt, tex == null);
            SetScorerDisplay(_fjView.Face, tex != null);
            SetScorerDisplay(_fjView.Shirt, tex == null);
        }

        private void RefreshActiveScorerFace(DateTime now)
        {
            if (_fjView?.Face == null || _fjView.Shirt == null) return;
            bool got = TryLookupCachedScorerFace(_scorerActiveFaceKey, _scorerActiveName, out var tex, OpponentPortrait);
            ApplyScorerFace(got ? tex : null);
            if (got || OpponentPortrait) return;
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
            var corrected = FjLiveFix(next.Card);
            ResolveScorerMoment(corrected, next, _momentPeriod);
            BindScorerFj(corrected, next, newGoal: false);
            StartGoalArt(GoalArtStory(next, next.Card, corrected), newGoal: false);
            RefreshActiveScorerFace(DateTime.UtcNow);
            yield break;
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
            if (t?.Xg is double xg && double.IsFinite(xg) && xg > 0)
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
            _scorerMoment = OurOwnGoal || _scorerPreviewMode && !_scorerPreviewHat ? null :
                ResolveSharedMoment(card, source, FjTodayGoals(card, source), period,
                    _scorerGoalPrevOur, _scorerGoalPrevOpp, _scorerPreviewMode);
        }

        private void BindMomentTag(ScorerFjView v, string last)
        {
            string label = _scorerMoment?.Label;
            if (_scorerMoment?.AssistLead == true && !string.IsNullOrEmpty(_scorerMoment.Who))
                last = FjPlain(_scorerMoment.Who);
            _scorerFoldLbl.text = (string.IsNullOrEmpty(label) ? (_scorerTheirs ? "실점" : OurOwnGoal ? "자책골" : "득점") : label) + " · " + v.Minute.text + " " + last;
            if (string.IsNullOrEmpty(label)) return;
            v.SmallAssist.text = label;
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
            _momentUntil = now.AddSeconds(GoalTotalNow());   // goal-lab-v1: as long as its own scene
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
        }

        private void AdvanceScorerBind(DateTime now)
        {
            bool replay = !_scorerPreviewMode && GoalReplay;
            if (_momentUntil != DateTime.MinValue)
            {
                // Let the normal, budgeted bind slices prepare the hidden body.
                // After that there is no work or extra match read until the cut.
                if (_momentOnScreen && now >= _momentUntil) HideMomentCentre();
                if (replay && _scorerShowing)
                {
                    // sm2-fix2 (Fable 12-20): show the card at once like an ordinary goal. goal-stay-v2: the title ends by its own clock.
                    _momentOnScreen = false;
                    _momentUntil = DateTime.MinValue;
                    _momentBodyReady = false;
                    SetScorerDisplay(_scorerCard, true);
                }
                else if (_momentBodyReady && now < _momentUntil) return;
            }
            if (replay && !(_scorerBind != null && !_scorerShowing && !_scorerBindResume)) return;   // replay-named-v1: a first bind finishes during the replay
            if (_scorerBind == null) return;
            if (!_scorerPreviewMode)
            {
                // Use only the individual totals for the released score.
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
            // The goal band owns the first beat. Keep the existing cancellation and replay checks alive above.
            // scorer-fm-v1: the new card stands at the side like the web one, so it comes with the goal scene instead of after it.
            if (!GoalArtReady && !_scorerPreviewMode && !_scorerShowing && _igOn && !_igBroken && !_igTheirs &&
                    _igMode == IgMode.Band && _igHs == _scorerHs && _igAs == _scorerAs) return;
            if (!TryInFmWork(InFmWork.Scorer)) return;
            bool reveal = _momentUntil != DateTime.MinValue && _momentBodyReady;
            if (!_scorerBind.MoveNext()) CancelScorerBind();
            if (reveal && _scorerShowing)
            {
                // Reveal the already bound body when the centre word ends.
                _momentUntil = DateTime.MinValue;
                _momentBodyReady = false;
                SetScorerDisplay(_scorerCard, true);
            }
        }

        private IEnumerable<int> BindScorerSteps(string scorerRaw, string astRaw, string minRaw, int minNum,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c, FjData fj, bool resume)
        {
            if (_scorerTheirs && !_scorerPreviewMode) yield break; // GOAL band only.
            bool scoringHome = c.MineHome;
            bool sample = _scorerPreviewMode && !_scorerPreviewSparse;
            FjCard model = sample ? PreviewScorerFj(_scorerPreviewHat) : fj?.Card;
            _scorerActiveName = scorerRaw;
            _scorerActiveFaceKey = sample ? model.Who.FaceKey : ScorerFaceKey(fj, scorerRaw);
            _scorerHot = _scorerLmbWasDown = _scorerDismissAsk = false;
            // Recheck the released incident before reading any personal details.
            if (!_scorerPreviewMode)
            {
                var verdict = ResolveGoalVerdict(DateTime.UtcNow, scoringHome, _scorerHs, _scorerAs,
                    LiveMatch.LastGoalNow(scoringHome), null, c.Scorers, _scorerCounts, theirs: false);
                bool same = verdict != null && verdict.Name.OwnGoal == _scorerOwnGoal && (_scorerOwnGoal
                    ? string.Equals(verdict.Name.OwnBy, scorerRaw, StringComparison.OrdinalIgnoreCase)
                    : verdict.Name.Who != null && SameScorer(verdict.Name.Who, scorerRaw));
                if (!same ||
                    (verdict.Name.Official && verdict.Assist != _scorerWaitAst))
                {
                    _scorerActiveName = _scorerActiveFaceKey = _scorerWaitWho = _scorerWaitAst = null;
                    _scorerWaitFj = null;
                    _scorerPendingGoal = verdict?.Name.OwnGoal != true || verdict.Name.OwnBy != null;
                    _scorerRepair = resume && _scorerPendingGoal;
                    _scorerNextLook = DateTime.MinValue;
                    yield break;
                }
            }
            // Use the same one native snapshot for both the decision and the card.
            if (model == null && !_scorerPreviewMode && !OurOwnGoal) model = NativeScorerFj(scorerRaw, astRaw, minRaw, fj, c);
            var corrected = FjLiveFix(model ?? FjNameOnly(scorerRaw, astRaw, minRaw, fj,
                c.Home, c.Away, c.Hs, c.As, scoringHome, null));
            if (!resume || !_momentResolved)
                ResolveScorerMoment(corrected, fj, c.Period);
            var now = DateTime.UtcNow;
            BindScorerFj(corrected, fj, newGoal: true);
            StartGoalArt(GoalArtStory(fj, model, corrected), newGoal: !resume);
            RefreshActiveScorerFace(now);
            if (!resume)   // sm2-fix4: a special goal opens a folded card like an ordinary goal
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
                // Ordinary goals keep the simultaneous centre + card presentation.
            }
            // Repairs, remounts and late evidence may only change the existing card.
            bool fresh = !resume && (_scorerPreviewMode || _scorerGoalAt != _momentReleasedAt);
            if (!_scorerPreviewMode) _momentReleasedAt = _scorerGoalAt;
            // sm2-fix1: no title for this card → the ordinary GOAL! band stays (goal-both-v1).
            bool paired = !_scorerPreviewMode && _igOn && !_igBroken && !_igTheirs && _igHs == _scorerHs && _igAs == _scorerAs
                && (_igShownAt - _scorerGoalAt).TotalSeconds >= -2;
            bool lead = !_scorerPreviewMode && fresh && !paired && !folded && !_fjView.Compact && !string.IsNullOrEmpty(_scorerMoment?.Word)
                && ShowMomentCentre(now, corrected);
            if (lead || resume) SetScorerDisplay(_scorerCard, !lead); else SoftShow(_scorerCard, true);
            _scorerShowing = true;
            if (!resume)
            {
                _scorerShownAt = lead ? _momentUntil : now;
                _scorerHold = Math.Clamp(InFmCfg.GetInt("scorer", "hold", (int)GoalPresentation.Hold(true)), 5, 30);   // card-full-v1: 15 s for every look; the user may choose
                if (!_scorerPreviewMode) _scorerHold = GoalPresentation.Many(_scorerHold, c.MineHome ? _scorerHs : _scorerAs);
                _scorerFillWait = _scorerMoment == null && fj?.Card == null && !_scorerPreviewMode; _scorerReplayExtra = 0; _scorerAgeTick = now;
            }
            if (lead)
            {
                _momentBodyReady = true;
                yield return 0;
            }
            if (!resume && !_scorerPreviewMode)
            {
                string sender = fj?.Card == null ? fj == null ? "none" : "envelope" : "v" + FjNum(fj.Card.V);
                Plugin.L.LogInfo(FormattableString.Invariant($"[goal-diag card] {scorerRaw} {FormatMinute(minRaw)} · hold {_scorerHold:0.##} s · sender={sender} easy={corrected.Easy != null}"));
            }
        }

        // sce2-fix1: the GOAL band (ReportPanel.InFmBand) still uses this helper after the scorer card dropped it.
        private static string ScorerInitials(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return "";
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

        private bool _scorerFading;
        private void TickScorerLifetime(DateTime now)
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
            float left = Math.Clamp((float)(_scorerHold - age) / .25f, 0f, 1f);   // soft-v1: its faces and figures are let go at the end, so it fades just before
            if (left < 1f || _scorerFading) { _scorerFading = left < 1f; _scorerCard.style.opacity = new StyleFloat(SoftSeen(left)); }
            _scorerShownFrames++;
            TickScorerDetails(now);
        }

        private void DismissInFmScorer()
        {
            if (_momentOnScreen && _scorerPreviewMode) HideMomentCentre(); _momentOnScreen = false;   // goal-stay-v3: the centre title ends by its own clock
            _momentUntil = DateTime.MinValue;
            _momentBodyReady = false;
            _scorerMoment = null;
            _momentResolved = false;
            CancelScorerBind(); StopGoalArt(); StopPane();
            _scorerPendingGoal = _scorerRepair = false;
            _scorerBoundFace = null; _scorerFaceRetryKey = null;   // Fable c48 S-1: a second goal by the same man gets fresh tries
            if (_fjView != null)
            {
                _fjView.Inside = false;
                _fjView.DetailDue = DateTime.MinValue;
                _fjView.Model = null;
                if (_fjView.Details != null) _fjView.Details.Bound = null;
            }
            if (_scorerShowing) try { Plugin.L.LogInfo(FormattableString.Invariant($"[scorer] gone · after {(DateTime.UtcNow - _scorerShownAt).TotalSeconds:0.0} of {_scorerHold:0.0} s")); } catch (Exception) { }
            _scorerResume = _scorerShowing = false; _scorerActiveName = _scorerActiveFaceKey = null;
            _scorerHot = _scorerLmbWasDown = _scorerDismissAsk = false; _mvScorer.ClearHot();
            if (_scorerCard != null && _scorerCard.style.display != DisplayStyle.None) _scorerCard.style.display = DisplayStyle.None;
            if (_scorerFading) { _scorerFading = false; if (_scorerCard != null) _scorerCard.style.opacity = new StyleFloat(1f); }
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

            float minFs = 13f / PpPanelScale();
            float tagFs = PpFs(13f, is720, minFs);
            float scaleF = InFmCfg.ScaleFactor("scorer");

            _scorerHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerHolder.style.position = Position.Absolute;
            _scorerHolder.style.alignItems = new StyleEnum<Align>(_scorerPlace == "tc" ? Align.Center : _scorerPlace == "tr" ? Align.FlexEnd : Align.FlexStart);
            if (_scorerPlace == "bl") { _scorerHolder.style.left = offsetX; _scorerHolder.style.bottom = offsetY; }
            else if (_scorerPlace == "tr") { _scorerHolder.style.right = offsetX; _scorerHolder.style.top = offsetY; }
            else if (_scorerPlace == "tc") { _scorerHolder.style.left = 0f; _scorerHolder.style.right = 0f; _scorerHolder.style.top = offsetY; }
            else { _scorerHolder.style.left = offsetX; _scorerHolder.style.top = offsetY; }

            _scorerCard = new VisualElement { pickingMode = PickingMode.Position };
            _scorerCard.style.display = DisplayStyle.None;
            _scorerCard.style.overflow = new StyleEnum<Overflow>(Overflow.Visible);
            _scorerCard.style.flexDirection = FlexDirection.Row;
            _scorerCard.style.alignItems = Align.FlexStart;
            _scorerCard.style.flexShrink = 0f;
            foreach (var step in BuildScorerFjSteps(scaleF)) yield return step;
            _fjView.Root = root;
            foreach (var step in MountScorer(root, look, tagFs, offsetX, offsetY)) yield return step;
            foreach (var step in WarmGoalArt()) yield return step;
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
            var spacer = _fjView.GripGap = new VisualElement { pickingMode = PickingMode.Ignore };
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
                SetScorerMode(!_mvScorer.Compact);
            }));
            toggle.RegisterCallback(change, TrickleDown.TrickleDown);
            _scorerHover.Add(change);
            _scorerCard.Add(toggle);
            SetScorerMode(compact);
            yield return ("scorer", "BuildFooterAndMount");
        }

        // Only the compact and standard shells are prebuilt. Expanded rows are
        // materialised once, from the same immutable snapshot as the visible card.
        private sealed class ScorerFjView
        {
            public float K, Width, Height, LayoutK, LayoutFloor, BaseW, BaseH;
            public VisualElement HeadFade;
            public Label[] FactV, FactK;
            public int Facts;
            public Texture2D HeadFadeTex;
            public float LargeW = 520, MiniW = 416;
            public bool Compact, AwaySide, SeasonVisible, ShowRace, HasRibbon;
            public string Style, MomentNo, HomeClub, AwayClub, HomeShown, AwayShown;
            public float HomeEm, AwayEm, NameEm, RecordEm;
            public Action<float, float> Reflow;
            public FjPalette Palette;
            public FjEasy Model;
            public Button Mode;
            public VisualElement Root, Main, Small, Header, Grip, GripGap, PhotoBox, Face, HomeLogo, AwayLogo;
            public VisualElement SmallCoin, SmallFace, More;
            public Label Comp, Minute, Home, Score, Away, Shirt, FullName, How, Ribbon, Record;
            public Label SmallShirt, SmallName, SmallAssist, SmallScore, Hint, Toggle;
            public readonly Label[] Tags = new Label[2];
            public VisualElement Ring;
            public int RingPct = -1;
            public Label Caption, Stats;
            public bool Expanded, Inside;
            public DateTime DetailDue;
            public ScorerDetails Details;
        }

        private sealed class ScorerDetails
        {
            public VisualElement Pane, Track, Fill;
            public Label Left, Right;
            public readonly Label[,] Cells = new Label[5, 6];
            public readonly int[] At = new int[5]; public int Rows = 5;   // which line a row stands on, -1 = not shown
            public FjEasy Bound;
            public bool Above, Positioned;
            public float Span;
        }

        private ScorerFjView _fjView;
        private Texture2D _scorerCrest, _scorerHomeLogo, _scorerAwayLogo;
        private const string ScorerHomeKey = "\0fj-home", ScorerAwayKey = "\0fj-away";
        private const string ScorerCrestKey = "\0fj-crest";
        private const int FjPlate = 0x142338, FjLine = 0x334860, FjCell = 0x172c45, FjSub = 0x101f33;
        private const int FjText = 0xf7faff, FjMuted = 0xbdcde0, FjDim = 0x8593ab, FjGold = 0xffca52;
        private static float FjScale(float scale) => Mathf.Max(R3Unit() * scale, 13f / (14f * PpPanelScale()));
        private static Color FjRgb(int rgb, float alpha = 1f) =>
            new Color(((rgb >> 16) & 255) / 255f, ((rgb >> 8) & 255) / 255f, (rgb & 255) / 255f, alpha);

        private sealed class FjPalette
        {
            internal readonly InFmLook Look;
            internal readonly string Style;
            internal FjPalette(InFmLook look, string style) { Look = look; Style = style; }
            internal Color Ink(int rgb) => FjRgb(R3CardInk(Style, rgb));
            internal string Hex(int rgb) => R3CardInk(Style, rgb).ToString("X6", CultureInfo.InvariantCulture);
        }

        private static string FjNum(int n) => n.ToString(CultureInfo.InvariantCulture);

        private static void FjPct(VisualElement bar, double pct) =>
            bar.style.width = new StyleLength(new Length(Mathf.Clamp01((float)pct) * 100f, LengthUnit.Percent));

        private static void FjFrameInk(VisualElement el, Color ink) =>
            el.style.borderLeftColor = el.style.borderRightColor = el.style.borderTopColor = el.style.borderBottomColor = new StyleColor(ink);

        private static VisualElement ScorerBox(VisualElement parent, FjPalette p, int ink = -1)
        {
            var box = new VisualElement { pickingMode = PickingMode.Ignore };
            box.style.position = Position.Absolute;
            if (ink >= 0) box.style.backgroundColor = new StyleColor(p.Ink(ink));
            parent.Add(box);
            return box;
        }

        private Label ScorerText(VisualElement parent, int ink = FjText, TextAnchor align = TextAnchor.MiddleLeft, bool bold = true)
        {
            var v = _fjView;
            var label = GoalLabel("", 14 * v.K, v.Palette.Ink(ink), bold: bold);
            label.pickingMode = PickingMode.Ignore;
            label.enableRichText = false;
            var s = label.style;
            s.position = Position.Absolute;
            s.paddingLeft = s.paddingRight = s.paddingTop = s.paddingBottom = 0;
            s.marginLeft = s.marginRight = s.marginTop = s.marginBottom = 0;
            s.minWidth = s.minHeight = 0;
            s.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            s.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
            s.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
            s.unityTextAlign = new StyleEnum<TextAnchor>(align);
            parent.Add(label);
            return label;
        }

        private IEnumerable<(string Piece, string Op)> BuildScorerFjSteps(float scale)
        {
            var v = _fjView = new ScorerFjView {
                K = FjScale(scale), Style = R3Style("scorer"), Reflow = ReflowScorer
            };
            float k = _scorerSizeK = v.K;
            var p = v.Palette = new FjPalette(ResolveScorerWebLook(), v.Style);
            const TextAnchor centre = TextAnchor.MiddleCenter;
            const TextAnchor right = TextAnchor.MiddleRight;
            var main = v.Main = ScorerBox(_scorerCard, p, FjPlate);
            var head = v.Header = ScorerBox(main, p, FjSub);
            if (string.IsNullOrEmpty(v.Style))
            {
                // cast-glass-v1: same family as the board. Rounded panel, the header carries the club
                // colour fading out to the right over a gold rule. Other styles keep their own frame.
                Round(main, 10 * k);
                head.style.borderTopLeftRadius = head.style.borderTopRightRadius = 10 * k;
                head.style.borderBottomWidth = 2 * k;
                head.style.borderBottomColor = new StyleColor(p.Ink(FjGold));
                var fade = v.HeadFade = ScorerBox(head, p);
                fade.style.left = fade.style.top = fade.style.bottom = 0;
                fade.style.width = new StyleLength(new Length(78, LengthUnit.Percent));
                fade.style.borderTopLeftRadius = 10 * k;
            }
            v.Comp = ScorerText(head);
            v.Minute = ScorerText(head, FjGold);
            v.Home = ScorerText(head, FjText, right);
            v.HomeLogo = ScorerBox(head, p);
            v.Score = ScorerText(head, FjText, centre);
            v.Score.style.backgroundColor = new StyleColor(p.Ink(FjCell));
            Round(v.Score, 4 * k);
            v.AwayLogo = ScorerBox(head, p);
            v.Away = ScorerText(head);
            v.Ribbon = ScorerText(main, FjPlate);
            v.Ribbon.style.paddingLeft = 12 * k;
            v.Ribbon.style.backgroundColor = new StyleColor(p.Ink(FjGold));
            yield return ("scorer", "FjScore");

            void Photo(VisualElement parent, out VisualElement box, out VisualElement face, out Label shirt)
            {
                box = ScorerBox(parent, p);
                ScorerCircle(box);
                box.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
                face = ScorerBox(box, p);
                ScorerCircle(face);
                shirt = ScorerText(box, FjText, centre);
                shirt.style.color = new StyleColor(Color.white);
                face.style.left = face.style.right = face.style.top = face.style.bottom = 0;
                shirt.style.left = shirt.style.right = shirt.style.top = shirt.style.bottom = 0;
            }
            BuildScorerRing(v);
            Photo(main, out v.PhotoBox, out v.Face, out v.Shirt);
            v.FullName = ScorerText(main);
            v.FullName.enableRichText = true;
            v.How = ScorerText(main);
            for (int i = 0; i < v.Tags.Length; ++i)
            {
                var tag = v.Tags[i] = ScorerText(main, FjGold, centre);
                tag.style.borderLeftWidth = tag.style.borderRightWidth =
                    tag.style.borderTopWidth = tag.style.borderBottomWidth = 1;
                FjFrameInk(tag, p.Ink(FjGold));
                Round(tag, 3 * k);
            }
            v.Caption = ScorerText(main, FjMuted, bold: false);
            v.Record = ScorerText(main, FjGold);
            yield return ("scorer", "FjPortrait");

            var stats = v.Stats = ScorerText(main, FjMuted, bold: false);
            stats.enableRichText = true;
            stats.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
            stats.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip);
            stats.style.backgroundColor = new StyleColor(p.Ink(string.IsNullOrEmpty(v.Style) ? 0x1c2227 : FjCell));
            Round(stats, 4 * k);
            if (string.IsNullOrEmpty(v.Style))
            {
                // scorer-facts-v1 (jacob 12-22 '골 선수카드도'): the figures as columns, not a sentence.
                v.FactV = new Label[6]; v.FactK = new Label[6];
                for (int i = 0; i < 6; ++i)
                {
                    v.FactV[i] = ScorerText(main, FjText, centre);
                    v.FactK[i] = ScorerText(main, FjMuted, centre, false);
                }
            }
            if (v.Style is "d" or "e")
            {
                stats.style.borderLeftWidth = stats.style.borderRightWidth =
                    stats.style.borderTopWidth = stats.style.borderBottomWidth = 1;
                FjFrameInk(stats, p.Ink(FjLine));
            }
            var small = v.Small = ScorerBox(_scorerCard, p, FjPlate);
            Photo(small, out v.SmallCoin, out v.SmallFace, out v.SmallShirt);
            v.SmallName = ScorerText(small);
            v.SmallAssist = ScorerText(small, FjMuted);
            v.SmallScore = ScorerText(small, FjGold, centre);
            var more = v.More = ScorerBox(_scorerCard, p, FjSub);
            more.pickingMode = PickingMode.Position;
            v.Hint = ScorerText(more, FjMuted);
            v.Toggle = ScorerText(more, FjGold, right);
            BindScorerDetailControls(v);
            yield return ("scorer", "FjMetrics");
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

        private static string FjPlain(string text) => NameEntities(text ?? "").Replace('<', '‹').Replace('>', '›').Trim();

        private static string FjKnownAssist(FjCard card)
        {
            string name = FjPlain(card.Ast?.Name);
            return name is "?" or "？" or "—" or "–" or "-" ? "" : name;
        }

        private static void ScorerCircle(VisualElement box)
        {
            var s = box.style;
            s.borderTopLeftRadius = s.borderTopRightRadius = s.borderBottomLeftRadius =
                s.borderBottomRightRadius = new StyleLength(new Length(50, LengthUnit.Percent));
        }

        // The native border doubles as the track and survives a failed painter.
        // Keep the painter separate from the photo so a late image needs no ring update.
        private void BuildScorerRing(ScorerFjView v)
        {
            var ring = v.Ring = ScorerBox(v.Main, v.Palette);
            ScorerCircle(ring);
            FjFrameInk(ring, v.Palette.Ink(FjLine));
            Color gold = v.Palette.Ink(FjGold);
            bool failed = false;
            Try(() =>
            {
                var draw = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(
                    new Action<MeshGenerationContext>(ctx =>
                    {
                        if (failed || v.RingPct <= 0) return;
                        try
                        {
                            float side = ring.layout.width;
                            if (!(side > 0)) return;
                            var p = ctx.painter2D;
                            float stroke = 3 * side / 74;
                            var centre = new Vector2(side * .5f, side * .5f);
                            float radius = (side - stroke) * .5f;
                            p.strokeColor = gold;
                            p.lineWidth = stroke;
                            p.BeginPath();
                            // A complete circle has coincident endpoints. Split it in half.
                            var top = new Angle(-90f, AngleUnit.Degree);
                            var end = new Angle(-90f + 3.6f * v.RingPct, AngleUnit.Degree);
                            if (v.RingPct == 100)
                            {
                                var bottom = new Angle(90f, AngleUnit.Degree);
                                p.Arc(centre, radius, top, bottom);  // default direction = clockwise (same 4-arg form as A3League)
                                p.Arc(centre, radius, bottom, end);  // default direction = clockwise (same 4-arg form as A3League)
                            }
                            else p.Arc(centre, radius, top, end);  // default direction = clockwise (same 4-arg form as A3League)
                            p.Stroke();
                        }
                        catch (Exception) { failed = true; }
                    }));
                ring.generateVisualContent = draw;
                _scorerHover.Add(draw);
            });
        }

        private static void BindScorerRing(ScorerFjView v, int? season)
        {
            var race = v.ShowRace ? v.Model.Race : null;
            int pct = race != null ? (int)Math.Round(Math.Clamp(race.Pct, 0d, 1d) * 100, MidpointRounding.AwayFromZero)
                : v.SeasonVisible && season.HasValue ? Math.Min(10, season.Value) * 10 : -1;
            v.Caption.text = pct < 0 ? "" :
                (race != null ? "링 = 득점왕 1위까지 " : "시즌 10골까지 ") + FjNum(pct) + "%";
            SetScorerDisplay(v.Caption, pct >= 0);
            if (v.RingPct == pct) return;
            v.RingPct = pct;
            v.Ring.MarkDirtyRepaint();
        }

        // Read the existing SCE1 facts once on bind. Gap tiles use the same
        // validated league board as FjEasy, including shared places.
        private static string ScorerStats(ScorerFjView v, FjCard card, int? season, List<(string K, string V)> into = null)
        {
            var tiles = v.Model.Tiles;
            string ink = string.IsNullOrEmpty(v.Style) ? "FFFFFF" : v.Palette.Hex(FjText);
            string Fact(string label, string value)
            {
                into?.Add((label == "xG" ? "기대 득점" : label, value));
                return label.Replace(' ', '\u00a0') + "\u00a0<color=#" + ink + "><b>" +
                    value.Replace(' ', '\u00a0') + "</b></color>";
            }
            string team = FjPlain(tiles[1].Value), line = Fact("시즌", FjCount(season, "골")) + (team is "" or "—" ? "" : " · " + Fact("팀 득점", team));   // a figure nobody has is not said
            var third = tiles[2];
            if (third.Label == "오늘")
            {
                string facts = FjPlain(third.Sub);
                if (facts == "")
                    return FjValue(third.Value, "골") is > 0 ? line + " · " + Fact("오늘", third.Value) : line;
                var parts = facts.Split('·');
                for (int i = 0; i < parts.Length; ++i)
                {
                    string part = parts[i].Trim();
                    int split = part.LastIndexOf(' ');
                    parts[i] = split > 0 ? Fact(part[..split], part[(split + 1)..]) : part;
                }
                return line + " · 오늘\u00a0" + string.Join(" · ", parts);
            }

            string place = third.Label == "리그 득점" ? FjPlain(third.Value) : "";
            if (third.Label is "득점왕까지" or "리그 골")
            {
                var mine = card.Rank?.LeagueScorer(card.Score.Comp, overview: true);
                if (mine != null) place = (mine.Rk[0] == '=' ? "공동 " : "") + FjNum(FjRank.PositionOf(mine)) + "위";
            }
            return place is "" or "—" ? line : line + " · " + Fact("리그 득점", place);
        }

        private void BindScorerFj(FjCard card, FjData source, bool newGoal)
        {
            var v = _fjView;
            var p = v.Palette;
            var s = card.Score;
            var number = card.Easy?.Number;
            if (string.IsNullOrEmpty(number) && !_scorerPreviewMode)
                number = newGoal ? ScorerShirt(_scorerActiveName, theirs: OurOwnGoal) : v.MomentNo;
            var model = v.Model = FjEasy.ForGoal(card, source, _scorerMoment, FjTodayGoals(card, source),
                _scorerActiveName, number, source?.Kind ?? (!_scorerPreviewMode && _scorerGoalPen ? "PK" : null));
            bool ownGift = OurOwnGoal;
            v.SeasonVisible = !ownGift && (ShowScorerSeason() || _scorerPreviewMode);
            v.ShowRace = v.SeasonVisible && (!InFmCfg.HasJson || InFmCfg.GetBool("scorer", "race", true));
            if (newGoal)
            {
                v.Inside = false;
                v.DetailDue = DateTime.MinValue;
                v.Expanded = ScorerDetailPreference && !ownGift;
            }

            v.AwaySide = s.Side == "a";
            Color club = card.Col?.Length == 7 && card.Col[0] == '#' &&
                int.TryParse(card.Col[1..], NumberStyles.HexNumber, CultureInfo.InvariantCulture, out int rgb)
                ? FjRgb(rgb) : p.Look.ResolveClubEdge(TryGetOurClubColor());
            v.PhotoBox.style.backgroundColor = v.SmallCoin.style.backgroundColor =
                new StyleColor(ResolveScorerPortraitClubFill(club));
            if (v.HeadFade != null)
            {
                var headTex = CastFade(2, CastBand(club), false);
                if (!ReferenceEquals(v.HeadFadeTex, headTex))
                {
                    v.HeadFadeTex = headTex;
                    SetPicture(v.HeadFade, headTex);
                }
            }
            string minute = FjMoments.Minute(s.Min);
            if (minute == "" && source?.T is > 0 and <= 180) minute = FjNum(source.T);
            v.Minute.text = minute.Length > 0 ? minute + "′" : "";
            string comp = FjRank.ShortCompetition(s.Comp);
            bool cup = FjCup(card);
            if (cup && (comp == null || comp.Contains("리그") || comp == "EPL" ||
                comp.IndexOf("League", StringComparison.OrdinalIgnoreCase) >= 0 ||
                (card.Rank?.Cup == true && !card.Rank.MatchesCompetition(s.Comp) && !FjRank.IsCupKey(FjRank.CompetitionKey(s.Comp)))))
                comp = "컵 경기";
            v.Comp.text = string.IsNullOrWhiteSpace(comp) ? "경기" : FjPlain(comp);
            v.HomeClub = FjPlain(s.Home); v.AwayClub = FjPlain(s.Away);
            v.HomeEm = R3Em(v.HomeClub); v.AwayEm = R3Em(v.AwayClub);
            v.Score.text = v.SmallScore.text = s.Hs >= 0 && s.As >= 0 ? FjNum(s.Hs) + "–" + FjNum(s.As) : "";
            BindScorerTeamLogos();

            string name = FjPlain(model.Name);
            if (name.Length == 0) name = FjPlain(_scorerActiveName);
            string no = v.MomentNo = string.IsNullOrEmpty(model.Number) ? number : model.Number;
            string prefix = string.IsNullOrEmpty(no) ? "" : "#" + FjPlain(no) + " ";
            string gold = "<color=#" + p.Hex(FjGold) + ">";
            v.FullName.text = (prefix == "" ? "" : gold + prefix + "</color>") + name;
            v.NameEm = R3Em(prefix + name);
            v.Shirt.text = v.SmallShirt.text = string.IsNullOrEmpty(no) ? "—" : FjPlain(no);
            v.SmallName.text = prefix + name;
            string how = FjPlain(model.How);
            int prime = how.IndexOf('′');
            if (prime >= 0 && prime + 2 < how.Length && how[prime + 1] == ' ' && how[prime + 2] != '·')
                how = how.Insert(prime + 1, " ·");
            v.How.text = how;
            v.Ribbon.text = FjPlain(model.Ribbon);
            v.HasRibbon = v.Ribbon.text.Length != 0;
            SetScorerDisplay(v.Ribbon, v.HasRibbon);
            string first = model.Tags.Length > 0 ? FjPlain(model.Tags[0]) : "";
            string second = model.Tags.Length > 1 ? FjPlain(model.Tags[1]) : "";
            if (v.HasRibbon)
            {
                if (second == "" && first.Contains("경기 ")) second = first;
                first = model.Matches[^1].G switch { 2 => "멀티골", 3 => "해트트릭", 4 => "포트트릭", _ => "다득점" };
            }
            bool minuteOnly = how.EndsWith("′", StringComparison.Ordinal);
            if (ownGift) { second = first; first = "상대 자책골"; }
            if (first == "") first = "득점";
            v.Tags[0].text = first;
            v.Tags[1].text = second;
            SetScorerDisplay(v.Tags[0], first != "");
            SetScorerDisplay(v.Tags[1], second != "");
            v.SmallAssist.text = minuteOnly ? how + " · " + first : how;
            BindMomentTag(v, LastPersonToken(name));

            string record = FjPlain(model.Record);
            v.Record.text = record == "" ? "" : "★ " + record;
            v.RecordEm = R3Em(v.Record.text);
            SetScorerDisplay(v.Record, record.Length > 0 && v.SeasonVisible);
            var seasonTile = model.Tiles[0];
            int? season = FjSeasonCount(card, source) ?? (seasonTile.Label == "시즌 골" ? FjValue(seasonTile.Value, "") : null);
            if (season <= 0 || season < model.Matches[^1].G || ownGift) season = null;
            BindScorerRing(v, season);
            var facts = v.FactV != null ? new List<(string K, string V)>(6) : null;
            string statLine = v.SeasonVisible ? ScorerStats(v, card, season, facts) : "";
            v.Facts = facts != null && facts.Count is >= 2 and <= 6 ? facts.Count : 0;
            for (int i = 0; v.FactV != null && i < 6; ++i)
            {
                bool on = i < v.Facts;
                SetScorerDisplay(v.FactV[i], on);
                SetScorerDisplay(v.FactK[i], on);
                if (!on) continue;
                v.FactV[i].text = facts[i].V;
                v.FactK[i].text = facts[i].K;
                v.FactV[i].style.color = new StyleColor(p.Ink(facts[i].K == "평점" ? FjGold : FjText));
            }
            v.Stats.text = v.Facts > 0 ? "" : statLine;
            SetScorerDisplay(v.Stats, v.SeasonVisible);
            UpdateR3Size(v);
            _scorerUpdates++;
        }

        private static int? FjValue(string text, string suffix)
        {
            if (string.IsNullOrEmpty(text) || !text.EndsWith(suffix, StringComparison.Ordinal)) return null;
            return int.TryParse(text.AsSpan(0, text.Length - suffix.Length), NumberStyles.None,
                CultureInfo.InvariantCulture, out int n) ? n : null;
        }

        private static int? FjTodayGoals(FjCard card, FjData source)
        {
            int ours = card.Score.Side == "a" ? card.Score.As : card.Score.Hs;
            int? n = card.Graphs?.Goals ?? card.Easy?.Matches[^1].G;
            if (!n.HasValue && card.Rank?.MatchesCompetition(card.Score.Comp) == true)
                n = FjValue(card.Rank.Facts?.Find(f => f.Label == "오늘 개인 득점")?.Value, "골");
            if (!n.HasValue && card.V == 2 && card.Form?.Length > 0) n = card.Form[^1];
            n ??= source?.Tdy?.G;
            return n > 0 && n <= ours ? n : null;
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
                int? web = g?.Goals ?? card.Easy?.Matches[^1].G ?? (card.V == 2 && card.Form?.Length > 0 ? card.Form[^1] : (int?)null);
                if (!(live > 0 && live <= ours && web > 0 && live > web)) return card;
                int bump = live - web.Value;
                int[] Up(int[] a) { if (a == null || a.Length == 0) return a; var b = (int[])a.Clone(); b[^1] += bump; return b; }
                var fixedCard = card with { Easy = null, Wm = card.Wm + bump, Form = card.V == 2 ? Up(card.Form) : card.Form,
                    Graphs = g == null ? new FjGraphs { Goals = live } : g with { Goals = live, Season = card.Wm.HasValue ? Up(g.Season) : g.Season } };   // no wm: the season tile stays as sent, so the series must too
                Plugin.L.LogInfo(FormattableString.Invariant($"[scorer] late web model: today {web}→{live}, season {card.Wm}→{fixedCard.Wm}"));
                return fixedCard;
            }
            catch (Exception) { return card; }
        }

        private static int? FjSeasonCount(FjCard card, FjData source) =>
            card.Wm ?? FjValue(card.Tiles?.Find(t => t.Label == "이번 시즌 전체")?.Value, "") ?? source?.Sea?.G;

        private void BindScorerTeamLogos()
        {
            var v = _fjView;
            if (v?.HomeLogo == null) return;
            bool managerAway = v.AwaySide != _scorerTheirs;
            var home = _scorerHomeLogo ?? (!managerAway ? _scorerCrest : null);
            var away = _scorerAwayLogo ?? (managerAway ? _scorerCrest : null);
            if (_scorerTheirs && _ppHomeRaw == _scorerHomeRaw && _ppAwayRaw == _scorerAwayRaw &&
                (_ppCrestDate ?? "") == (_scorerBindDate ?? ""))
            {
                home ??= _ppCrestTex[0];
                away ??= _ppCrestTex[1];
            }
            if (home != null) SetPicture(v.HomeLogo, home);
            if (away != null) SetPicture(v.AwayLogo, away);
            SetScorerDisplay(v.HomeLogo, home != null);
            SetScorerDisplay(v.AwayLogo, away != null);
        }

        private void SetScorerMode(bool compact)
        {
            var v = _fjView;
            v.Compact = compact;
            v.Mode.text = compact ? "크게" : "작게";
            _mvScorer.SetCompact(compact);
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
            bool art = GoalArtOn && !v.Compact;   // scorer-fm-v1: the drawn card in place of the older one
            if (_artGoal != null) SetScorerDisplay(_artGoal.Root.Box, art && !folded && _artGoal.On);
            SetScorerDisplay(v.Main, !folded && !v.Compact && !art);
            SetScorerDisplay(v.Small, !folded && v.Compact);
            SetScorerDisplay(v.Mode, !folded && !art);
            SetScorerDisplay(_scorerFoldLbl, folded);
            float head = v.Compact ? v.Height : R3Header(v);
            float foldH = Mathf.Max(PpPx(32), 24f / PpPanelScale());
            _scorerCard.style.width = v.Width;
            _scorerCard.style.height = folded ? foldH : v.Height;
            v.Grip.style.width = folded || art ? v.Width : Mathf.Max(0, v.Width - 64 * v.LayoutK);   // the drawn card has no mode button to leave room for
            // grip-photo-v1 (jacob 12-26, the buttons lay on "도움 Kristiansen"): a card with the photo at the left has its words up to the right edge, so there the buttons stand over the photo
            bool overPhoto = art && !folded && _goalArt?.Kit?.Shift > 0f;
            if (v.GripGap != null) v.GripGap.style.flexGrow = overPhoto ? 0f : 1f;
            v.Grip.style.paddingLeft = overPhoto ? 0f : PpPx(12);
            v.Grip.style.height = folded ? foldH : head;
            var bg = folded && v.Style == "b" ? FjRgb(0x092641) : v.Palette.Ink(FjPlate);
            if (!folded) bg.a = 0f;
            v.Grip.style.backgroundColor = new StyleColor(bg);
            ReflowScorerDetails(v, folded);
        }

        // scorerpreview alternates the two released goals, using only these
        // fixtures. scorerpreview-sparse keeps its original name-only probe.
        private const string PreviewStory = "{\"m\":\"12′\",\"h\":\"선제골 · 오른발\",\"a\":\"도움 선수\",\"af\":\"도움 선수\",\"big\":0,\"pre\":\"시즌\",\"n\":7,\"was\":6,\"u\":\"호 골\",\"name\":\"득점 선수\",\"who\":\"득점 선수\",\"sub\":\"득점 선두와 4골 차\",\"no\":\"11\",\"t\":[],\"b\":[[\"팀 순위\",\"5 → 3위\",\"climb\",[5,4,3]],[\"이번 시즌\",\"10골까지 3골\",\"ring\",70,\"7\"],[\"최근 5경기\",\"모두 4골\",\"ball\",[1,1,0,1,1]]],\"w\":null,\"d\":[[\"오늘 슈팅 \",0],[\"1\",1],[\" · 기대 득점 \",0],[\"0.40\",1]]}";
        private const string PreviewStoryHat = "{\"m\":\"56′\",\"h\":\"해트트릭\",\"a\":\"도움 선수\",\"af\":\"도움 선수\",\"big\":1,\"pre\":\"시즌\",\"n\":9,\"was\":8,\"u\":\"호 골\",\"name\":\"득점 선수\",\"who\":\"득점 선수\",\"sub\":\"득점 선두와 2골 차\",\"no\":\"11\",\"t\":[],\"b\":[],\"w\":{\"k\":\"hat\",\"t\":[[\"첫 골부터 \",0],[\"44분\",1]],\"n\":\"오늘 3골\",\"p\":[\"steps\",[[\"12′\",\"0 - 1\"],[\"34′\",\"0 - 2\"],[\"56′\",\"0 - 3\"]]]},\"d\":[[\"오늘 슈팅 \",0],[\"4\",1],[\" · 기대 득점 \",0],[\"1.21\",1]]}";

        private static FjCard PreviewScorerFj(bool hat)
        {
            int today = hat ? 3 : 1, goals = hat ? 9 : 7;
            string minute = hat ? "56" : "12";
            return new FjCard {
                V = 2, Col = "#161616", Wm = goals, Form = new[] { 1, 1, 0, 1, today },
                Score = new FjScore { Home = "상대 팀", Away = "우리 팀", Hs = 0, As = today,
                    Min = minute, Side = "a", Comp = "챔피언십" },
                Who = new FjWho { First = "", Last = "득점 선수", FaceKey = "득점 선수" },
                Ast = new FjAst { Name = "도움 선수" },
                Easy = new FjEasy {
                    Name = "득점 선수", Number = "11", How = minute + "′ 오른발 · 도움 선수",
                    Tags = hat ? new[] { "4경기 5골" } : new[] { "선제골" },
                    Ribbon = hat ? "⚽⚽⚽ 해트트릭 · 오늘 12′ 34′ 56′" : "",
                    Record = hat ? "해트트릭" : "이번 시즌 이 팀 상대 첫 골",
                    Tiles = new FjTile[] {
                        new() { Label = "시즌 골", Value = FjNum(goals), Sub = hat ? "9경기 · 경기당 1.00" : "9경기 · 경기당 0.78" },
                        new() { Label = "팀 득점", Value = "1위", Sub = "2위 6골" },
                        hat ? new FjTile { Label = "오늘", Value = "3골", Sub = "슈팅 4 · xG 1.21 · 평점 9.2" }
                            : new FjTile { Label = "리그 득점", Value = "4위", Sub = "1위와 4골 차" }
                    },
                    Matches = new FjEasyMatch[] {
                        new() { G = 1, Sh = 2, Xg = .50, R = 8.0 }, new() { G = 1, Sh = 3, Xg = .81, R = 8.1 },
                        new() { G = 0, Sh = 1, Xg = .47, R = 7.0 }, new() { G = 1, Sh = 3, Xg = .92, R = 7.3 },
                        new() { G = today, Sh = hat ? 4 : 1, Xg = hat ? 1.21 : .4, R = hat ? 9.2 : 7.4 }
                    },
                    Race = new FjEasyRace { Left = "시즌 " + FjNum(goals) + "골", Right = "득점왕 1위 11골", Pct = goals / 11d }
                }
            };
        }

        private Button BuildScorerCloseButton(InFmLook look, bool expand = false)
        {
            var c = new Button { text = expand ? "+" : "×", pickingMode = PickingMode.Position };
            c.style.fontSize = Mathf.Max(16f, 13f / PpPanelScale()); c.style.color = new StyleColor(look.Dim); c.style.backgroundColor = new StyleColor(look.CloseBg);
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
            if (_momentOnScreen && _scorerPreviewMode) HideMomentCentre(); _momentOnScreen = false;   // goal-stay-v3: the centre title ends by its own clock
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
            if (_fjView?.Ring is { } ring) Try(() => ring.generateVisualContent = null);
            bool had = _scorerObject != null;
            try { if (_scorerObject != null) UnityEngine.Object.Destroy(_scorerObject); } catch (Exception) { }
            try { if (_scorerSettings != null) UnityEngine.Object.Destroy(_scorerSettings); } catch (Exception) { }
            try { if (had) Plugin.L.LogInfo("In-FM scorer (lab): removed (" + why + ")."); } catch (Exception) { }
            _scorerObject = null; _scorerSettings = null;
            _mvScorer.Detach();
            _hovSets.RemoveAll(h => ReferenceEquals(h.Box, _scorerCard));
            ReleasePortraitArtR3(); ReleaseGoalArt(); ReleasePane();
            _fjView = null; _scorerBoundFace = null;
            _scorerHolder = _scorerCard = null;
            _scorerFoldLbl = null;
            _scorerClose = _scorerExpand = null; _scorerCloseHandler = null; _scorerHover.Clear();
            _scorerHot = _scorerLmbWasDown = _scorerDismissAsk = false; _scorerBuiltPlace = null; _scorerResume = _scorerShowing = _scorerPreviewMode = false;
            _scorerPreviewKey = null;
        }

        private void HideInFmScorer(string why) { DestroyScorerDocument(why); ClearScorerFaces(); }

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
