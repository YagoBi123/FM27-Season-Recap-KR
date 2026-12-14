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
    /// infm-scorer-v2 / scorerup-v1 (GEMINI-66, LAB, default OFF): 430 px (@1080p) web-layout goal-scorer card at top-left (8 px below score bar)
    /// shown for 6 s after our team scores. Keeps head line, #no + name, 3 stat tiles, race line, and assist line while upgrading player info
    /// via CONTRACT-scorer2: real face (LiveHub.FaceByName(faceKey)), goal kind chip, '오늘' tdy strip, '최근 5경기' form dots, streak chip,
    /// '상대로 통산 n골' vsOpp, and nextMs milestone line. Missing fields hide cleanly without showing 0 for unknown.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private sealed record FacePreloadBatch(string Home, string Away, List<(string Name, ArtworkImage Image, ArtworkPixels Pixels, Exception Error)> Results);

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

        private const float ScorerBaseW1080 = 430f, ScorerPhotoSz1080 = 68f, ScorerSideX = 24f;
        private static float ScorerCardW => PpPanelScale() < 0.74f
            ? Mathf.Max(PpPx(ScorerBaseW1080), (11.2f / PpPanelScale()) * 36.0f)
            : PpPx(ScorerBaseW1080);

        // Show 6 s total (same tl place as before).
        private const double ScorerFadeIn = 0.22, ScorerFadeOut = 0.35, ScorerTotal = 6.0, ScorerIncidentWaitMax = 25.0;
        private const double ScorerFjWaitMax = 8.0, ScorerFjPollSec = 0.5;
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
        private Button _scorerClose;
        private Il2CppSystem.Action _scorerCloseHandler;
        private readonly List<object> _scorerHover = new();
        private bool _scorerHot, _scorerLmbWasDown, _scorerDismissAsk;

        private readonly LiveMatch.PlayerSnap[] _scorerMenBuf = new LiveMatch.PlayerSnap[24];
        private readonly Dictionary<string, Texture2D> _scorerFaces = new(StringComparer.OrdinalIgnoreCase);
        // face-key-uniq-v1 (Fable N-1): short/last-name keys that two squad players share are never cached (wrong face risk)
        private readonly HashSet<string> _scorerFaceAmbig = new(StringComparer.OrdinalIgnoreCase);
        private readonly HashSet<string> _scorerAliasKeys = new(StringComparer.OrdinalIgnoreCase);   // Fable S-2: only aliases may be dropped
        private void AddScorerAliasFace(string key, Texture2D tex)
        {
            if (key.Length == 0 || _scorerFaceAmbig.Contains(key)) return;
            if (_scorerFaces.TryGetValue(key, out var had) && had != null)
            {
                if (had == tex || !_scorerAliasKeys.Contains(key)) return;   // a real full-name key is never replaced or removed
                _scorerFaces.Remove(key); _scorerAliasKeys.Remove(key); _scorerFaceAmbig.Add(key); return;
            }
            _scorerFaces[key] = tex; _scorerAliasKeys.Add(key);
        }
        private readonly List<Texture2D> _scorerOwnedTextures = new();
        private Task<FacePreloadBatch> _scorerPreloadTask;
        private List<(string Name, ArtworkImage Image, ArtworkPixels Pixels, Exception Error)> _scorerUploadQueue;
        private IEnumerator<(string Piece, string Op)> _scorerSteps;
        private Action _scorerBuildAction;
        private float _scorerBuildWantX, _scorerBuildWantY;
        private int _scorerUploadIndex, _scorerLastMenCount, _scorerErrCount, _scorerHs = -1, _scorerAs = -1, _scorerOurIncFloor;
        private int _scorerGoalPrevOur, _scorerGoalPrevOpp, _scorerActiveMinNum = -1, _scorerWaitMinNum = -1;
        private DateTime _scorerNextPreloadTry = DateTime.MinValue, _scorerNextLook = DateTime.MinValue, _scorerRetryAt = DateTime.MinValue;
        private DateTime _scorerGoalAt = DateTime.MinValue, _scorerShownAt = DateTime.MinValue, _scorerLogAt = DateTime.MinValue;
        private DateTime _scorerFjWaitStart = DateTime.MinValue, _scorerNextFjPoll = DateTime.MinValue;
        private bool _scorerPreloadDone, _scorerBroken, _scorerShowing, _scorerPendingGoal, _scorerPendingHome, _scorerWaitingFj, _scorerGoalPen, _scorerTriedBoardFind;
        private bool _scorerPreviewMode, _scorerPreviewSparse;
        private string _scorerBuiltPlace, _scorerHomeRaw, _scorerAwayRaw, _scorerActiveName, _scorerActiveFaceKey, _scorerActiveAst, _scorerActiveMinRaw, _scorerErrMatch;
        private string _scorerWaitWho, _scorerWaitAst, _scorerWaitMinRaw, _scorerPreviewKey;
        private FjData _scorerActiveFj;
        private float _scorerAppliedX = -1f, _scorerAppliedY = -1f, _scorerLastOpacity = -1f;

        private string _scorerMinCache, _scorerScHomeCache, _scorerScHsCache, _scorerScAsCache, _scorerScAwayCache;
        private string _scorerKindCache, _scorerStreakCache, _scorerTodayCache, _scorerFormCapCache, _scorerVsOppCache;
        private string _scorerInitCache, _scorerNoCache, _scorerNameCache, _scorerNoteKindCache, _scorerNoteTextCache, _scorerMsKindCache, _scorerMsTextCache;
        private string _scorerAstNameCache, _scorerAstSeaCache, _scorerAstMetaCache;
        private readonly string[] _scorerTagCache = new string[ScorerMaxTags];
        private readonly string[] _scorerTileCapCache = new string[ScorerTileCount], _scorerTileValCache = new string[ScorerTileCount], _scorerTileSubCache = new string[ScorerTileCount];

        private long _scorerTicks, _scorerTicksMax, _scorerFrames, _scorerUpdates, _scorerShownFrames;
        private double _scorerCreateMs = -1;

        private bool IsInFmScorerShowing => _scorerOn && _scorerShowing;

        private InFmLook ResolveScorerWebLook()
        {
            bool customSet = _setsOn && !string.Equals(_setsActiveId, "muk", StringComparison.OrdinalIgnoreCase);
            return customSet ? _igLook : InFmLook.MukWeb;
        }

        private void ComputeScorerDefaultPos(out float wantX, out float wantY)
        {
            float k = PpPanelScale(), gap = 8f / k;
            if (_scorerPlace == "bl")
            {
                wantX = ScorerSideX;
                wantY = (_igOn && _igPlace == "bl") ? 234f : 144f;
                return;
            }
            if (_scorerPlace == "tr")
            {
                wantX = ScorerSideX;
                wantY = ((_barOn && _barPlace == "tr") ? 150f : 106f) + ((_igOn && _igPlace == "tr") ? 90f : 0f);
                return;
            }
            if (_scorerPlace == "tc")
            {
                float cardW = ScorerCardW * InFmCfg.ScaleFactor("scorer");
                wantX = CentreX(cardW) / InFmTextK();
                wantY = ((_barOn && _barPlace == "tc") ? 150f : 106f) + ((_igOn && _igPlace == "tc") ? 90f : 0f);
                return;
            }

            // Default "tl": top-left, 8 real px below our score bar (or FM's own score bar when ours is off/elsewhere).
            if (_barVisible && _barBox != null)
            {
                var bb = _barBox.worldBound;
                if (!float.IsNaN(bb.width) && bb.width > 4f && bb.xMin < 480f)
                {
                    float bh = (!float.IsNaN(_barBox.layout.height) && _barBox.layout.height > 4f) ? _barBox.layout.height * _barBoxScale : bb.height;
                    float topY = (_barHolder != null && !float.IsNaN(_barHolder.layout.y) && _barHolder.layout.y > 0f) ? _barHolder.layout.y : bb.yMin;
                    wantX = Mathf.Max(8f, bb.xMin);
                    wantY = Mathf.Max(bb.yMax, topY + bh) + gap;
                    return;
                }
            }
            if (_fmSbRect.width < 4f && !_scorerTriedBoardFind && LiveMatch.CardNow is { } cn && !IsPreKick(cn.Min))
            {
                _scorerTriedBoardFind = true;
                try { FindFmBoard(out _fmSbRect, out _, out _); } catch (Exception) { }
            }
            if (_fmSbRect.width >= 4f)
            {
                wantX = Mathf.Max(8f, _fmSbRect.xMin / k);
                wantY = (_fmSbRect.yMax / k) + gap;
                return;
            }
            wantX = ScorerSideX;
            wantY = (BarShown && (_barPlace == "tl" || _fmBoard == "cover")) ? (BarTopY + 48f + gap) : (64f + gap);
        }

        private void TickInFmScorer()
        {
            var now = DateTime.UtcNow;
            if (!_scorerOn) { if (_scorerObject != null || _scorerSteps != null || _scorerOwnedTextures.Count > 0) HideInFmScorer("off"); return; }
            if (!CanRunInFmPiece("scorer", now, ref _scorerBroken, ref _scorerErrMatch, ref _scorerErrCount, ref _scorerRetryAt)) return;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _scorerFrames++;
                PumpScorerFaceUploads();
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
                    if (_scorerObject != null || _scorerSteps != null || _scorerOwnedTextures.Count > 0) HideInFmScorer("no live match");
                    _scorerHomeRaw = _scorerAwayRaw = _scorerPreviewKey = null; _scorerHs = _scorerAs = -1;
                    _scorerPendingGoal = _scorerWaitingFj = _scorerTriedBoardFind = _scorerPreviewMode = false;
                    return;
                }

                var raw = card ?? ("브래드포드", "입스위치", "1", "0", "34′", "1st", true, "Marshall 34'");
                string scMk = raw.Home + "|" + raw.Away;
                if (((_moveOn || _uiThin) && !_moveBroken) && _scorerObject != null && _scorerSteps == null)
                    _mvScorer.Tick(this, scMk, _scorerShowing, DismissInFmScorer);

                if (_open)
                {
                    if (_scorerShowing) DismissInFmScorer();
                    _scorerPendingGoal = _scorerWaitingFj = false;
                    if (card != null && now >= _scorerNextLook) { _scorerNextLook = now.AddMilliseconds(250); InspectInFmScorer(now, HoldForSpoiler(now, raw), quiet: true); }
                    return;
                }

                ComputeScorerDefaultPos(out float wantX, out float wantY);
                bool wantThin = _uiThin && !_moveBroken;
                bool want720 = PpPanelScale() < 0.74f;
                if (_scorerObject != null && (_scorerBuiltPlace != _scorerPlace || _scorerBuiltThin != wantThin || _scorerBuilt720 != want720))
                    DestroyScorerDocument("place/scale changed");
                if (_scorerObject == null || _scorerSteps != null)
                {
                    _scorerBuildWantX = wantX;
                    _scorerBuildWantY = wantY;
                    EnqueueBuild("scorer", _scorerBuildAction ??= BuildInFmScorerQueued, true);
                    return;
                }

                if (!(((_moveOn || _uiThin) && !_moveBroken) && _mvScorer.HasCustomPos))
                {
                    if (Math.Abs(wantY - _scorerAppliedY) > 0.5f)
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
                    if (!_scorerShowing || !_scorerPreviewMode || _scorerPreviewKey != pk)
                    {
                        _scorerPreviewMode = true;
                        _scorerPreviewSparse = wantPreviewSparse;
                        _scorerPreviewKey = pk;
                        ShowScorerPreviewSample(now, raw, wantPreviewSparse);
                    }
                    _scorerShownAt = now; // hold steady while preview word is active
                    if (_scorerCard.style.opacity != 1f) _scorerCard.style.opacity = new StyleFloat(1f);
                    return;
                }
                else if (_scorerPreviewMode)
                {
                    _scorerPreviewMode = false;
                    _scorerPreviewKey = null;
                    DismissInFmScorer();
                }

                if (now >= _scorerNextLook) { _scorerNextLook = now.AddMilliseconds(250); InspectInFmScorer(now, HoldForSpoiler(now, raw), quiet: false); }
                AnimateInFmScorer(now);
            }
            catch (Exception e)
            {
                OnInFmPieceError("scorer", e, now, ref _scorerBroken, ref _scorerErrMatch, ref _scorerErrCount, ref _scorerRetryAt);
                HideInFmScorer("error");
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

        private void ShowScorerPreviewSample(DateTime now,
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
            ShowInFmScorer(now, sampleWho, sparse ? "" : "Bobby Pointon", "34′", 34, raw, sampleFj);
        }

        private void ResetScorerMatch(string home, string away)
        {
            _scorerHomeRaw = home; _scorerAwayRaw = away; _scorerHs = _scorerAs = -1;
            _scorerOurIncFloor = _scorerLastMenCount = _scorerUploadIndex = 0;
            _scorerPendingGoal = _scorerWaitingFj = _scorerPreloadDone = _scorerGoalPen = _scorerTriedBoardFind = false;
            _scorerWaitWho = _scorerWaitAst = _scorerWaitMinRaw = null; _scorerActiveFj = null; _scorerActiveFaceKey = null;
            _scorerPreloadTask = null; _scorerUploadQueue = null; _scorerNextPreloadTry = DateTime.MinValue;
            _scorerFacesHeld = false; ClearScorerFaces(); DismissInFmScorer();
        }

        private void InspectInFmScorer(DateTime now,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c, bool quiet)
        {
            if (c.Home != _scorerHomeRaw || c.Away != _scorerAwayRaw) ResetScorerMatch(c.Home, c.Away);
            if (_scorerPreloadTask == null && _scorerUploadQueue == null && now >= _scorerNextPreloadTry)
                TryStartScorerFacePreload(now, c.Home, c.Away, null);

            int hs = Whole(c.Hs), @as = Whole(c.As);
            if (quiet || IsHalfTimePeriod(c.Period) || IsFullTimePeriod(c.Period))
            {
                if (_scorerShowing) DismissInFmScorer();
                _scorerPendingGoal = _scorerWaitingFj = false;
                if (hs >= 0) _scorerHs = hs;
                if (@as >= 0) _scorerAs = @as;
                _scorerOurIncFloor = LiveMatch.LastGoalNow(c.MineHome)?.Count ?? _scorerOurIncFloor;
                return;
            }
            if (_scorerHs < 0 || _scorerAs < 0)
            {
                if (hs >= 0 && @as >= 0) { _scorerHs = hs; _scorerAs = @as; _scorerOurIncFloor = LiveMatch.LastGoalNow(c.MineHome)?.Count ?? 0; }
                return;
            }
            if (hs < 0 || @as < 0) return;
            if (hs < _scorerHs || @as < _scorerAs)
            {
                _scorerPendingGoal = _scorerWaitingFj = false;
                if (_scorerShowing) DismissInFmScorer();
                _scorerHs = hs; _scorerAs = @as;
                _scorerOurIncFloor = Math.Min(_scorerOurIncFloor, LiveMatch.LastGoalNow(c.MineHome)?.Count ?? (c.MineHome ? hs : @as));
                return;
            }
            if (hs > _scorerHs || @as > _scorerAs)
            {
                bool homeScored = (hs - _scorerHs) >= (@as - _scorerAs) && hs > _scorerHs;
                bool ours = homeScored == c.MineHome;
                int prevOur = c.MineHome ? _scorerHs : _scorerAs;
                int prevOpp = c.MineHome ? _scorerAs : _scorerHs;
                _scorerHs = hs; _scorerAs = @as;
                if (!ours) { _scorerPendingGoal = _scorerWaitingFj = false; return; }
                _scorerGoalPrevOur = Math.Max(0, prevOur);
                _scorerGoalPrevOpp = Math.Max(0, prevOpp);
                _scorerOurIncFloor = Math.Max(_scorerOurIncFloor, prevOur);
                _scorerPendingGoal = true; _scorerWaitingFj = false; _scorerPendingHome = homeScored; _scorerGoalAt = now;
            }

            if (_scorerPendingGoal)
            {
                double waited = (now - _scorerGoalAt).TotalSeconds;
                if (waited > ScorerIncidentWaitMax) { _scorerPendingGoal = false; return; }
                var info = LiveMatch.LastGoalNow(_scorerPendingHome);
                if (info.HasValue && IsMatchFinished(info.Value.Done, c.Period, c.Min))
                {
                    _scorerPendingGoal = _scorerWaitingFj = false;
                    if (_scorerShowing) DismissInFmScorer();
                    return;
                }
                if (info.HasValue && info.Value.Count > _scorerOurIncFloor && !string.IsNullOrWhiteSpace(info.Value.Scorer))
                {
                    _scorerOurIncFloor = info.Value.Count; _scorerPendingGoal = false;
                    if (info.Value.OwnGoal || (((_moveOn || _uiThin) && !_moveBroken) && _mvScorer.IsClosed(c.Home + "|" + c.Away))) return;

                    string who = info.Value.Scorer.Trim();
                    string ast = string.IsNullOrWhiteSpace(info.Value.Assist) ? "" : info.Value.Assist.Trim();
                    string minRaw = !string.IsNullOrWhiteSpace(info.Value.Min) ? info.Value.Min.Trim() : (c.Min ?? "");
                    int minNum = FirstMinuteNumber(minRaw);
                    if (minNum < 0) minNum = FirstMinuteNumber(c.Min);
                    if (minNum < 0) minNum = 0;
                    _scorerGoalPen = ScorerMarkedPen(c.Scorers, who, minRaw);

                    if (!TryLookupCachedScorerFace(null, who, out _) && _scorerPreloadTask == null && _scorerUploadQueue == null)
                        TryStartScorerFacePreload(now, _scorerHomeRaw, _scorerAwayRaw, who);

                    if (InFmFjStore.TryGet(who, minNum, out var fj) && fj != null)
                    {
                        ShowInFmScorer(now, who, ast, minRaw, minNum, c, fj);
                    }
                    else
                    {
                        _scorerWaitingFj = true; _scorerFjWaitStart = now; _scorerNextFjPoll = now.AddSeconds(ScorerFjPollSec);
                        _scorerWaitWho = who; _scorerWaitAst = ast; _scorerWaitMinRaw = minRaw; _scorerWaitMinNum = minNum;
                    }
                }
                else if (waited > 3.0)
                {
                    var lm = LiveMatch.MatchNow;
                    var fj = lm == null ? null : InFmFjStore.LatestFor(lm.date + "|" + lm.home + "|" + lm.away, _scorerGoalAt.AddSeconds(-2));
                    int clk = FirstMinuteNumber(CardMinute(c.Min));
                    if (fj != null && !string.IsNullOrWhiteSpace(fj.Who) && clk >= 0 && Math.Abs(fj.T - clk) <= 3 && fj.Mid + "|" + fj.T != _scorerFjUsed)
                    {
                        _scorerFjUsed = fj.Mid + "|" + fj.T; _scorerPendingGoal = false;
                        Plugin.L.LogInfo($"In-FM scorer (lab): name from fj feed {fj.T}′ (FM list {(info.HasValue ? "count " + info.Value.Count + " floor " + _scorerOurIncFloor : "none")}).");
                        if (!(((_moveOn || _uiThin) && !_moveBroken) && _mvScorer.IsClosed(c.Home + "|" + c.Away)))
                            ShowInFmScorer(now, fj.Who.Trim(), fj.Ast?.Trim() ?? "", fj.T.ToString(CultureInfo.InvariantCulture), fj.T, c, fj);
                    }
                }
            }
            else if (_scorerWaitingFj)
            {
                if (((_moveOn || _uiThin) && !_moveBroken) && _mvScorer.IsClosed(c.Home + "|" + c.Away)) { _scorerWaitingFj = false; return; }
                if (now < _scorerNextFjPoll) return;
                _scorerNextFjPoll = now.AddSeconds(ScorerFjPollSec);
                if (InFmFjStore.TryGet(_scorerWaitWho, _scorerWaitMinNum, out var fj) && fj != null)
                {
                    _scorerWaitingFj = false;
                    ShowInFmScorer(now, _scorerWaitWho, _scorerWaitAst, _scorerWaitMinRaw, _scorerWaitMinNum, c, fj);
                }
                else if ((now - _scorerFjWaitStart).TotalSeconds >= ScorerFjWaitMax)
                {
                    _scorerWaitingFj = false;
                    ShowInFmScorer(now, _scorerWaitWho, _scorerWaitAst, _scorerWaitMinRaw, _scorerWaitMinNum, c, null);
                }
            }
            else if (_scorerShowing && !string.IsNullOrEmpty(_scorerActiveName))
            {
                if (_scorerActiveFj == null && now >= _scorerNextFjPoll)
                {
                    _scorerNextFjPoll = now.AddSeconds(ScorerFjPollSec);
                    if (InFmFjStore.TryGet(_scorerActiveName, _scorerActiveMinNum, out var lateFj) && lateFj != null)
                    {
                        _scorerActiveFj = lateFj;
                        var s2 = ExtractScorer2(lateFj, false);
                        if (!string.IsNullOrWhiteSpace(s2.FaceKey))
                        {
                            _scorerActiveFaceKey = s2.FaceKey.Trim();
                            RefreshActiveScorerFace(now);
                        }
                    }
                }
                PopulateScorerStats(_scorerActiveName, _scorerActiveAst, _scorerActiveMinRaw, _scorerActiveMinNum, c, _scorerActiveFj);
            }
        }

        private string _scorerFjUsed;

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
        private static (string Key, ArtworkImage Image) ResolveLiveHubFace(string name)
        {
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
                    if (hasInitial && char.ToUpperInvariant(pName[0]) == firstInit) { bestMatch = pName; break; }
                    bestMatch ??= pName;
                }
                if (bestMatch != null && LiveHub.FaceByName(bestMatch) is { } rosterImg)
                    return (bestMatch, rosterImg);
            }
            return (null, null);
        }

        private bool TryLookupCachedScorerFace(string faceKey, string scorerRaw, out Texture2D tex)
        {
            tex = null;
            if (!string.IsNullOrWhiteSpace(faceKey))
            {
                string fk = faceKey.Trim();
                if (_scorerFaces.TryGetValue(fk, out tex) && tex != null) return true;
                string fkFull = LiveHub.FullName(fk);
                if (!string.IsNullOrWhiteSpace(fkFull) && _scorerFaces.TryGetValue(fkFull.Trim(), out tex) && tex != null) return true;
                string fkShort = ShortPerson(fk);
                if (fkShort.Length > 0 && _scorerFaces.TryGetValue(fkShort, out tex) && tex != null) return true;
                string fkLast = LastPersonToken(fk);
                if (fkLast.Length > 0 && _scorerFaces.TryGetValue(fkLast, out tex) && tex != null) return true;
            }
            if (!string.IsNullOrWhiteSpace(scorerRaw))
            {
                string sr = scorerRaw.Trim();
                if (_scorerFaces.TryGetValue(sr, out tex) && tex != null) return true;
                string srFull = LiveHub.FullName(sr);
                if (!string.IsNullOrWhiteSpace(srFull) && _scorerFaces.TryGetValue(srFull.Trim(), out tex) && tex != null) return true;
                string srShort = ShortPerson(sr);
                if (srShort.Length > 0 && _scorerFaces.TryGetValue(srShort, out tex) && tex != null) return true;
                string srLast = LastPersonToken(sr);
                if (srLast.Length > 0 && _scorerFaces.TryGetValue(srLast, out tex) && tex != null) return true;
            }
            return false;
        }

        private void TryStartScorerFacePreload(DateTime now, string home, string away, string extraName)
        {
            int count = LiveMatch.CopyOurMen(_scorerMenBuf);
            if (_scorerPreloadDone && extraName == null && count == _scorerLastMenCount) { _scorerNextPreloadTry = now.AddSeconds(2); return; }
            _scorerLastMenCount = count;
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var requests = new List<(string Name, ArtworkImage Image)>(Math.Max(8, count + 4));

            void AddCandidate(string raw)
            {
                if (string.IsNullOrWhiteSpace(raw)) return;
                var (resolvedKey, img) = ResolveLiveHubFace(raw);
                if (img == null || string.IsNullOrEmpty(resolvedKey)) return;
                if (_scorerFaces.ContainsKey(resolvedKey) || !seen.Add(resolvedKey)) return;
                requests.Add((resolvedKey, img));
            }

            for (int i = 0; i < count; i++) AddCandidate(_scorerMenBuf[i].Name);
            // Also include squad players from LastSeasonData so substitutes who score have faces ready immediately.
            var squad = LiveHub.LastSeasonData?.Players;
            if (squad != null)
            {
                for (int i = 0; i < squad.Count && requests.Count < 28; i++)
                {
                    var pl = squad[i];
                    if (pl != null && !pl.LoanedOut) AddCandidate(pl.Name);
                }
            }
            AddCandidate(extraName);

            if (requests.Count == 0) { _scorerNextPreloadTry = now.AddSeconds(_scorerFaces.Count > 0 ? 2 : 1); return; }
            _scorerPreloadDone = true; _scorerNextPreloadTry = now.AddSeconds(2);
            // STRICT THREAD RULE: System.* + SeasonReview.Core ONLY inside Task.Run (zero UnityEngine.* or FM calls).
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
                            Plugin.LoadArtworkDecoder();
                            results.Add((nm, img, ArtworkPixels.Decode(img, 192), null));
                        }
                    }
                    catch (Exception e) { results.Add((nm, img, null, e.GetBaseException())); }
                }
                return new FacePreloadBatch(home, away, results);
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
                    if (batch != null && batch.Home == _scorerHomeRaw && batch.Away == _scorerAwayRaw && batch.Results.Count > 0)
                    { _scorerUploadQueue = batch.Results; _scorerUploadIndex = 0; }
                }
            }
            if (_scorerUploadQueue == null) return;
            if (_scorerUploadIndex >= _scorerUploadQueue.Count) { _scorerUploadQueue = null; return; }
            var item = _scorerUploadQueue[_scorerUploadIndex++];
            var tex = UploadPicture(item.Image, item.Pixels, item.Error);
            if (tex == null) return;
            _scorerOwnedTextures.Add(tex);
            _scorerFaces[item.Name] = tex; _scorerAliasKeys.Remove(item.Name);
            AddScorerAliasFace(ShortPerson(item.Name), tex);
            AddScorerAliasFace(LastPersonToken(item.Name), tex);

            if (_scorerShowing && _scorerPhoto != null && TryLookupCachedScorerFace(_scorerActiveFaceKey, _scorerActiveName, out var activeTex))
            {
                SetPicture(_scorerPhoto, activeTex);
                _scorerPhoto.style.display = DisplayStyle.Flex;
                _scorerSilhouette.style.display = DisplayStyle.None;
            }
        }

        private void RefreshActiveScorerFace(DateTime now)
        {
            if (_scorerPhoto == null || _scorerSilhouette == null) return;
            if (TryLookupCachedScorerFace(_scorerActiveFaceKey, _scorerActiveName, out var faceTex))
            {
                SetPicture(_scorerPhoto, faceTex);
                _scorerPhoto.style.display = DisplayStyle.Flex;
                _scorerSilhouette.style.display = DisplayStyle.None;
                return;
            }
            string queryName = !string.IsNullOrWhiteSpace(_scorerActiveFaceKey) ? _scorerActiveFaceKey : _scorerActiveName;
            if (!string.IsNullOrWhiteSpace(queryName) && _scorerPreloadTask == null && _scorerUploadQueue == null)
                TryStartScorerFacePreload(now, _scorerHomeRaw, _scorerAwayRaw, queryName);
            _scorerPhoto.style.display = DisplayStyle.None;
            _scorerSilhouette.style.display = DisplayStyle.Flex;
        }

        private void ShowInFmScorer(DateTime now, string scorerRaw, string astRaw, string minRaw, int minNum,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c, FjData fj)
        {
            var s2 = ExtractScorer2(fj, _scorerPreviewMode && !_scorerPreviewSparse);
            _scorerActiveName = scorerRaw;
            _scorerActiveFaceKey = !string.IsNullOrWhiteSpace(s2.FaceKey) ? s2.FaceKey.Trim()
                : (!string.IsNullOrWhiteSpace(fj?.Who) ? fj.Who.Trim() : scorerRaw);
            _scorerActiveAst = astRaw; _scorerActiveMinRaw = minRaw; _scorerActiveMinNum = minNum;
            _scorerActiveFj = fj; _scorerNextFjPoll = now.AddSeconds(ScorerFjPollSec);
            _scorerShowing = true; _scorerShownAt = now;
            _scorerLastOpacity = -1f; _scorerHot = _scorerLmbWasDown = _scorerDismissAsk = false;

            var look = ResolveScorerWebLook();
            var edge = look.ResolveClubEdge(TryGetOurClubColor());
            _scorerCard.style.borderLeftColor = new StyleColor(edge);
            _scorerPhotoBox.style.borderTopColor = _scorerPhotoBox.style.borderRightColor = _scorerPhotoBox.style.borderBottomColor = _scorerPhotoBox.style.borderLeftColor = new StyleColor(look.Border);
            ApplyScorerInitialRingColor(look, edge);
            SetScorerText(_scorerInitLbl, ref _scorerInitCache, ScorerInitials(_scorerActiveFaceKey ?? scorerRaw));
            RefreshActiveScorerFace(now);

            PopulateScorerStats(scorerRaw, astRaw, minRaw, minNum, c, fj);
            bool scFold = ((_moveOn || _uiThin) && !_moveBroken) && _mvScorer.Folded;
            if (_scorerBodyWrap != null) _scorerBodyWrap.style.display = scFold ? DisplayStyle.None : DisplayStyle.Flex;
            if (_scorerBuiltThin && _scorerHeadRow != null) _scorerHeadRow.style.display = scFold ? DisplayStyle.None : DisplayStyle.Flex;
            _scorerCard.style.opacity = new StyleFloat(0f);
            _scorerCard.style.display = DisplayStyle.Flex;
        }

        private void ApplyScorerInitialRingColor(InFmLook look, Color edge)
        {
            if (_scorerSilhouette == null) return;
            Color fill = Color.Lerp(look.CloseBg, new Color(edge.r, edge.g, edge.b, 1f), 0.24f); fill.a = 0.96f;
            _scorerSilhouette.style.backgroundColor = new StyleColor(fill);
            _scorerSilhouette.style.borderTopColor = _scorerSilhouette.style.borderRightColor = _scorerSilhouette.style.borderBottomColor = _scorerSilhouette.style.borderLeftColor = new StyleColor(edge);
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

        private void PopulateScorerStats(string scorerRaw, string astRaw, string minRaw, int minNum,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c, FjData fj)
        {
            var look = ResolveScorerWebLook();
            var s2 = ExtractScorer2(fj, _scorerPreviewMode && !_scorerPreviewSparse);
            bool hasAllowedKind = IsAllowedGoalKind(s2.Kind, out string goalKind);

            int count = LiveMatch.CopyOurMen(_scorerMenBuf), idx = -1;
            string shortTarget = ShortPerson(scorerRaw);
            for (int i = 0; i < count; i++)
            {
                string nm = _scorerMenBuf[i].Name?.Trim() ?? "";
                if (string.Equals(nm, scorerRaw, StringComparison.OrdinalIgnoreCase)
                    || (shortTarget.Length > 0 && string.Equals(ShortPerson(nm), shortTarget, StringComparison.OrdinalIgnoreCase)))
                { idx = i; break; }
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
            int mg = fj?.Tdy?.G is int tg && tg > 0 ? tg : (idx >= 0 ? Math.Max(1, _scorerMenBuf[idx].Goals) : 1);
            int localSeaG = ss.HasValue ? ss.Value.Goals + mg : -1;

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

            // 2. Hero row: #no + 이름 + streak chip ('n경기 연속골' when streak >= 2)
            string spName = LastPersonToken(!string.IsNullOrWhiteSpace(fj?.Who) ? fj.Who : scorerRaw);
            if (spName.Length <= 1) spName = ShortPerson(!string.IsNullOrWhiteSpace(fj?.Who) ? fj.Who : scorerRaw);
            SetScorerText(_scorerName, ref _scorerNameCache, spName);
            if (_scorerFoldLbl != null)
            {
                string ft = "득점 · " + minDisp + " " + spName;
                if (_scorerFoldLbl.text != ft) _scorerFoldLbl.text = ft;
            }
            int shirtNo = idx >= 0 ? _scorerMenBuf[idx].No : (_scorerPreviewMode && !_scorerPreviewSparse ? 9 : 0);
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

            // 3. Three fixed-width stat tiles: (시즌 골 / 리그 득점 순위 / 통산); missing tiles hide without stretching siblings.
            bool allowSeason = !InFmCfg.HasJson || InFmCfg.GetBool("scorer", "season", true);
            if (fj != null)
            {
                int? seaG = fj.Sea?.G ?? fj.Lg?.N ?? (localSeaG >= 0 ? localSeaG : (int?)null);
                if (allowSeason && seaG.HasValue)
                {
                    string seaSub = fj.Sea?.Apps is int ap && ap > 0 ? ScoreText(ap) + "경기"
                        : (fj.Lg?.N is int lgn && fj.Sea?.G != null && fj.Sea.G != lgn ? "리그 " + ScoreText(lgn) + "골"
                        : (preApps >= 0 ? ScoreText(preApps + 1) + "경기" : "이번 시즌"));
                    SetScorerTile(0, "시즌 골", ScoreText(seaG.Value) + "골", seaSub, true);
                }
                else SetScorerTile(0, "", "", "", false);

                if (fj.Lg?.Rk is int rk && rk > 0)
                {
                    string rkVal = (fj.Lg.Tie == true ? "공동 " : "") + ScoreText(rk) + "위";
                    string rkSub = fj.Lg.N is int lgn ? "리그 " + ScoreText(lgn) + "호골" : "리그 순위";
                    SetScorerTile(1, "리그 득점 순위", rkVal, rkSub, true);
                }
                else if (fj.Lg?.N is int lgOnly && lgOnly > 0)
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
                    SetScorerTile(0, "시즌 골", ScoreText(mg) + "골", "오늘 기록 반영", true);
                }
                SetScorerTile(1, "이 경기", ScoreText(mg) + "골", "오늘 득점", true);
                SetScorerTile(2, "", "", "", false);
            }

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
            string raceTxt = CleanScorerTag(fj?.Race);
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

            // 6. Assist row: 도움 · 이름 (시즌 n)   리그 k위
            string astWho = !string.IsNullOrWhiteSpace(fj?.Ast) ? fj.Ast.Trim() : (astRaw ?? "");
            if (astWho.Length > 0 && !string.Equals(astWho, scorerRaw, StringComparison.OrdinalIgnoreCase))
            {
                string astDisp = LastPersonToken(astWho);
                if (astDisp.Length <= 1) astDisp = ShortPerson(astWho);
                SetScorerText(_scorerAstName, ref _scorerAstNameCache, astDisp);
                int? astSeasonN = fj?.AstLine?.Lg;
                if (!astSeasonN.HasValue)
                {
                    var ass = LiveHub.SeasonByName(astWho);
                    int tdyAst = 1;
                    string astShort = ShortPerson(astWho);
                    for (int i = 0; i < count; i++)
                    {
                        string nm = _scorerMenBuf[i].Name?.Trim() ?? "";
                        if (string.Equals(nm, astWho, StringComparison.OrdinalIgnoreCase)
                            || (astShort.Length > 0 && string.Equals(ShortPerson(nm), astShort, StringComparison.OrdinalIgnoreCase)))
                        { tdyAst = Math.Max(1, _scorerMenBuf[i].Assists); break; }
                    }
                    if (ass.HasValue && ass.Value.Assists >= 0) astSeasonN = ass.Value.Assists + tdyAst;
                }
                string seaPart = astSeasonN.HasValue ? " (시즌 " + ScoreText(astSeasonN.Value) + ")" : "";
                SetScorerText(_scorerAstSea, ref _scorerAstSeaCache, seaPart);
                SetScorerDisplay(_scorerAstSea, seaPart.Length > 0);

                string metaPart = fj?.AstLine?.Rk is int ark && ark > 0 ? "리그 " + ScoreText(ark) + "위" : "";
                SetScorerText(_scorerAstMeta, ref _scorerAstMetaCache, metaPart);
                SetScorerDisplay(_scorerAstMeta, metaPart.Length > 0);
                SetScorerDisplay(_scorerAstRow, true);
            }
            else SetScorerDisplay(_scorerAstRow, false);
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
            if (!primary) pill.style.borderTopColor = pill.style.borderRightColor = pill.style.borderBottomColor = pill.style.borderLeftColor = new StyleColor(new Color(look.Accent.r, look.Accent.g, look.Accent.b, 0.55f));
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
            if (age >= ScorerTotal) { DismissInFmScorer(); return; }
            _scorerShownFrames++;
            float a = age < ScorerFadeIn ? (float)(age / ScorerFadeIn) : age > ScorerTotal - ScorerFadeOut ? (float)((ScorerTotal - age) / ScorerFadeOut) : 1f;
            float q = a >= 1f ? 1f : Mathf.Round(Mathf.Clamp01(a) * 20f) / 20f;
            if (q != _scorerLastOpacity) { _scorerLastOpacity = q; _scorerCard.style.opacity = new StyleFloat(q); }
        }

        private void DismissInFmScorer()
        {
            _scorerShowing = false; _scorerActiveName = _scorerActiveFaceKey = _scorerActiveAst = _scorerActiveMinRaw = null; _scorerActiveFj = null;
            _scorerHot = _scorerLmbWasDown = _scorerDismissAsk = false; _mvScorer.ClearHot();
            if (_scorerCard != null && _scorerCard.style.display != DisplayStyle.None) _scorerCard.style.display = DisplayStyle.None;
        }

        private void BuildInFmScorerQueued()
        {
            try
            {
                if (_scorerObject == null && !PrepareInFmDocument("scorer")) return;
                if (_scorerSteps == null)
                {
                    _scorerCreateMs = 0d;
                    _scorerSteps = BuildInFmScorerSteps(_scorerBuildWantX, _scorerBuildWantY).GetEnumerator();
                }
                if (BuildSlice(ref _scorerSteps, "scorer", nameof(BuildInFmScorerQueued), ref _scorerCreateMs))
                    Plugin.L.LogInfo($"In-FM scorer (lab): built hidden at '{_scorerPlace}' in {_scorerCreateMs:0.0} ms across queue turns (scorerup-v1).");
            }
            catch (Exception e)
            {
                OnInFmPieceError("scorer", e, DateTime.UtcNow, ref _scorerBroken, ref _scorerErrMatch, ref _scorerErrCount, ref _scorerRetryAt);
                HideInFmScorer("build error");
            }
        }

        private IEnumerable<(string Piece, string Op)> BuildInFmScorerSteps(float offsetX, float offsetY)
        {
            var (host, root, _) = CreateDocument(OwnName + "InFmScorer", 2.04f, out var own);
            _scorerObject = host; _scorerSettings = own; _scorerBuiltPlace = _scorerPlace;
            _scorerAppliedX = offsetX; _scorerAppliedY = offsetY;
            root.pickingMode = PickingMode.Ignore;

            bool is720 = _scorerBuilt720 = PpPanelScale() < 0.74f;
            bool thin = _scorerBuiltThin = _uiThin && !_moveBroken;
            var look = ResolveScorerWebLook();
            var edge = look.ResolveClubEdge(TryGetOurClubColor());
            yield return ("scorer", "CreateDocument");

            float minFs = 11.2f / PpPanelScale();
            float smallFs = PpFs(11f, is720, minFs);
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
            _scorerCard.style.width = _scorerCard.style.minWidth = _scorerCard.style.maxWidth = new StyleLength(cardW);
            _scorerCard.style.flexDirection = FlexDirection.Column;
            var sBg = CfgBg(look.Bg, "scorer"); sBg.a = Mathf.Max(sBg.a, 0.97f);
            _scorerCard.style.backgroundColor = new StyleColor(sBg);
            _scorerCard.style.borderTopWidth = _scorerCard.style.borderRightWidth = _scorerCard.style.borderBottomWidth = new StyleFloat(1f);
            _scorerCard.style.borderTopColor = _scorerCard.style.borderRightColor = _scorerCard.style.borderBottomColor = new StyleColor(look.Border);
            _scorerCard.style.borderLeftWidth = new StyleFloat(PpPx(3.5f));
            _scorerCard.style.borderLeftColor = new StyleColor(edge);
            if (_clip) _scorerCard.style.overflow = _hidden;
            Round(_scorerCard, PpPx(4f));
            Pad(_scorerCard, padX, padY);

            // 1. Header row: 득점 · 분′ · [선제골] [멀티골] [goal kind] | 구단 점수
            var headRow = _scorerHeadRow = new VisualElement { pickingMode = PickingMode.Ignore };
            headRow.style.flexDirection = FlexDirection.Row;
            headRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            headRow.style.minHeight = new StyleLength(Mathf.Max(PpPx(20f), ThinBtnClearHeight() - 4f));
            headRow.style.paddingBottom = new StyleLength(PpPx(4f));
            headRow.style.borderBottomWidth = new StyleFloat(1f);
            headRow.style.borderBottomColor = new StyleColor(look.Divider);
            if (thin) headRow.style.paddingRight = new StyleLength(ThinBtnClearRight());

            var kLbl = GoalLabel("득점", tagFs, look.Accent, bold: true); kLbl.style.flexShrink = new StyleFloat(0f);
            var dotLbl = GoalLabel("·", tagFs, look.Dim, bold: true); dotLbl.style.marginLeft = dotLbl.style.marginRight = new StyleLength(PpPx(4f)); dotLbl.style.flexShrink = new StyleFloat(0f);
            _scorerMinLbl = GoalLabel("", tagFs, look.Accent, bold: true); _scorerMinLbl.style.flexShrink = new StyleFloat(0f);
            headRow.Add(kLbl); headRow.Add(dotLbl); headRow.Add(_scorerMinLbl);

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
            if (!thin && !_moveOn) Try(() => { _scorerClose = BuildScorerCloseButton(look); headRow.Add(_scorerClose); });
            yield return ("scorer", "BuildHeader");

            // 2. Body container
            _scorerBodyWrap = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerBodyWrap.style.flexDirection = FlexDirection.Column;
            _scorerBodyWrap.style.marginTop = new StyleLength(PpPx(5.5f));

            _scorerHeroRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerHeroRow.style.flexDirection = FlexDirection.Row;
            _scorerHeroRow.style.alignItems = new StyleEnum<Align>(Align.FlexStart);

            _scorerPhotoBox = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerPhotoBox.style.width = _scorerPhotoBox.style.height = new StyleLength(photoSz);
            _scorerPhotoBox.style.marginRight = new StyleLength(photoGap); _scorerPhotoBox.style.flexShrink = new StyleFloat(0f);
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

            float ringSz = Mathf.Round(photoSz * 0.78f);
            _scorerSilhouette = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerSilhouette.style.width = _scorerSilhouette.style.height = new StyleLength(ringSz);
            _scorerSilhouette.style.borderTopWidth = _scorerSilhouette.style.borderRightWidth = _scorerSilhouette.style.borderBottomWidth = _scorerSilhouette.style.borderLeftWidth = new StyleFloat(2f);
            _scorerSilhouette.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => _scorerSilhouette.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Round(_scorerSilhouette, ringSz * 0.5f);
            _scorerInitLbl = GoalLabel("?", PpFs(16f, is720, minFs + 2f), look.Text, bold: true);
            Try(() => _scorerInitLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            _scorerSilhouette.Add(_scorerInitLbl);
            ApplyScorerInitialRingColor(look, edge);
            _scorerPhotoBox.Add(_scorerSilhouette);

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
            _scorerStreakPill.style.backgroundColor = new StyleColor(new Color(look.Accent.r, look.Accent.g, look.Accent.b, 0.14f));
            _scorerStreakPill.style.borderTopWidth = _scorerStreakPill.style.borderRightWidth = _scorerStreakPill.style.borderBottomWidth = _scorerStreakPill.style.borderLeftWidth = new StyleFloat(1f);
            _scorerStreakPill.style.borderTopColor = _scorerStreakPill.style.borderRightColor = _scorerStreakPill.style.borderBottomColor = _scorerStreakPill.style.borderLeftColor = new StyleColor(new Color(look.Accent.r, look.Accent.g, look.Accent.b, 0.5f));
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

            // 3. '최근 5경기' form dots + '상대로 통산 n골' row
            _scorerFormOppRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerFormOppRow.style.flexDirection = FlexDirection.Row;
            _scorerFormOppRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            _scorerFormOppRow.style.marginTop = new StyleLength(PpPx(5f));
            _scorerFormOppRow.style.paddingTop = new StyleLength(PpPx(3.5f));
            _scorerFormOppRow.style.borderTopWidth = new StyleFloat(1f);
            _scorerFormOppRow.style.borderTopColor = new StyleColor(new Color(look.Divider.r, look.Divider.g, look.Divider.b, 0.55f));
            _scorerFormOppRow.style.display = DisplayStyle.None;

            _scorerFormGroup = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerFormGroup.style.flexDirection = FlexDirection.Row;
            _scorerFormGroup.style.alignItems = new StyleEnum<Align>(Align.Center);
            _scorerFormCap = GoalLabel("최근 5경기", smallFs, look.Dim, bold: true);
            _scorerFormCap.style.marginRight = new StyleLength(PpPx(6f));
            _scorerFormCap.style.flexShrink = new StyleFloat(0f);
            _scorerFormGroup.Add(_scorerFormCap);

            float fDotSz = is720 ? Mathf.Max(PpPx(13.5f), minFs + 1.5f) : PpPx(13.5f);
            for (int i = 0; i < ScorerFormMax; i++)
            {
                var fd = _scorerFormDots[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                fd.style.width = fd.style.height = new StyleLength(fDotSz);
                fd.style.marginRight = new StyleLength(i < ScorerFormMax - 1 ? PpPx(3.5f) : 0f);
                fd.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => fd.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                fd.style.flexShrink = new StyleFloat(0f);
                Round(fd, fDotSz * 0.5f);
                var fl = _scorerFormDotLbls[i] = GoalLabel("", PpFs(9.5f, is720, minFs - 1f), look.Text, bold: true);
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
            _scorerNoteRow.style.backgroundColor = new StyleColor(new Color(look.Accent.r, look.Accent.g, look.Accent.b, 0.09f));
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
            _scorerAstSea = GoalLabel("", smallFs, look.Accent, bold: true); _scorerAstSea.style.marginLeft = new StyleLength(PpPx(3.5f)); _scorerAstSea.style.flexShrink = new StyleFloat(0f);
            var astSp = new VisualElement { pickingMode = PickingMode.Ignore }; astSp.style.flexGrow = new StyleFloat(1f);
            _scorerAstMeta = GoalLabel("", smallFs, look.Dim, bold: true); _scorerAstMeta.style.flexShrink = new StyleFloat(0f);
            _scorerAstRow.Add(astLead); _scorerAstRow.Add(_scorerAstName); _scorerAstRow.Add(_scorerAstSea); _scorerAstRow.Add(astSp); _scorerAstRow.Add(_scorerAstMeta);
            _scorerBodyWrap.Add(_scorerAstRow);

            _scorerFoldLbl = null;
            float tk = InFmTextK(), defX1920 = _scorerPlace == "tc" ? CentreX(cardW) : offsetX * tk, defY1920 = offsetY * tk;
            if (thin)
            {
                var bar = _mvScorer.BuildHandleBar(this, _scorerHolder, _scorerCard, look, "득점자", _scorerPlace == "tr", defX1920, defY1920, cardW,
                    f =>
                    {
                        if (_scorerHeadRow != null) _scorerHeadRow.style.display = f ? DisplayStyle.None : DisplayStyle.Flex;
                        if (_scorerBodyWrap != null) _scorerBodyWrap.style.display = f ? DisplayStyle.None : DisplayStyle.Flex;
                    });
                if (bar.childCount > 0 && bar.ElementAt(0) is Label fl) { _scorerFoldLbl = fl; fl.style.fontSize = new StyleLength(tagFs); }
                _scorerCard.Add(bar);
                _scorerCard.Add(headRow);
                _scorerCard.Add(_scorerBodyWrap);
            }
            else
            {
                if (_moveOn) _mvScorer.AttachHeader(this, headRow, _scorerHolder, _scorerCard, look, _scorerPlace == "tr", defX1920, defY1920, cardW,
                    f => { if (_scorerBodyWrap != null) _scorerBodyWrap.style.display = f ? DisplayStyle.None : DisplayStyle.Flex; });
                _scorerCard.Add(headRow);
                _scorerCard.Add(_scorerBodyWrap);
            }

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
            box.style.backgroundColor = new StyleColor(look.CloseBg);
            box.style.borderTopWidth = box.style.borderBottomWidth = box.style.borderLeftWidth = box.style.borderRightWidth = new StyleFloat(1f);
            box.style.borderTopColor = box.style.borderBottomColor = box.style.borderLeftColor = box.style.borderRightColor = new StyleColor(look.Border);
            Round(box, PpPx(3.5f)); Pad(box, PpPx(6f), PpPx(3.5f));
            capLbl = GoalLabel("", tagFs, look.Dim, bold: true);
            valLbl = GoalLabel("-", valFs, accent ? look.Accent : look.Text, bold: true);
            valLbl.style.marginTop = new StyleLength(PpPx(0.5f));
            subLbl = GoalLabel("", tagFs, look.Dim, bold: false);
            subLbl.style.marginTop = new StyleLength(PpPx(0.5f));
            box.Add(capLbl); box.Add(valLbl); box.Add(subLbl);
            return box;
        }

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

        private Button BuildScorerCloseButton(InFmLook look)
        {
            _scorerCloseHandler = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(new Action(() => _scorerDismissAsk = true));
            var c = new Button { text = "×", pickingMode = PickingMode.Position };
            c.style.fontSize = Mathf.Max(16f, 11.5f / PpPanelScale()); c.style.color = new StyleColor(look.Dim); c.style.backgroundColor = new StyleColor(look.CloseBg);
            c.style.width = c.style.height = PpPx(22f); c.style.marginLeft = PpPx(6f);
            c.style.paddingLeft = c.style.paddingRight = c.style.paddingTop = c.style.paddingBottom = 0f;
            c.style.borderTopWidth = c.style.borderBottomWidth = c.style.borderLeftWidth = c.style.borderRightWidth = new StyleFloat(1f);
            c.style.borderTopColor = c.style.borderBottomColor = c.style.borderLeftColor = c.style.borderRightColor = new StyleColor(look.Border);
            Try(() => c.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            Round(c, PpPx(4f)); if (_haveFont) Try(() => c.style.unityFontDefinition = new StyleFontDefinition(_font));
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
            _scorerFaces.Clear();
            _scorerFaceAmbig.Clear();
            _scorerAliasKeys.Clear();
            for (int r = 0; r < PpMaxRows; r++) { _ppFaceHas[r] = false; _ppFaceName[r] = null; try { if (_ppFaceImg[r] != null) _ppFaceImg[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); if (_ppFaceIni[r] != null) _ppFaceIni[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex); } catch (Exception) { } }
            for (int i = 0; i < _scorerOwnedTextures.Count; i++) try { if (_scorerOwnedTextures[i] != null) UnityEngine.Object.Destroy(_scorerOwnedTextures[i]); } catch (Exception) { }
            _scorerOwnedTextures.Clear();
        }

        private void DestroyScorerDocument(string why)
        {
            _scorerSteps?.Dispose();
            _scorerSteps = null;
            bool had = _scorerObject != null;
            try { if (_scorerObject != null) UnityEngine.Object.Destroy(_scorerObject); } catch (Exception) { }
            try { if (_scorerSettings != null) UnityEngine.Object.Destroy(_scorerSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM scorer (lab): removed (" + why + ").");
            _scorerObject = null; _scorerSettings = null;
            _mvScorer.Detach();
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
            _scorerClose = null; _scorerCloseHandler = null; _scorerHover.Clear();
            _scorerHot = _scorerLmbWasDown = _scorerDismissAsk = false; _scorerBuiltPlace = null; _scorerShowing = _scorerPreviewMode = false;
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
