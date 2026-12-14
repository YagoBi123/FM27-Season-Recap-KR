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
    /// fjcard-v1. A web-sized goal card (scorer), with the existing scorerup-v1
    /// panel as the fallback for offline, delayed or invalid web data.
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
            ? Mathf.Max(PpPx(ScorerBaseW1080), (11.5f / PpPanelScale()) * 36.0f)
            : PpPx(ScorerBaseW1080);

        // The compact fallback retains its six-second timing.
        private const double ScorerFadeIn = 0.22, ScorerFadeOut = 0.35, ScorerTotal = 6.0, ScorerIncidentWaitMax = 20.0;
        private const double ScorerFjWaitMax = 0.5;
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
        private int _scorerUploadIndex, _scorerLastMenCount, _scorerErrCount, _scorerHs = -1, _scorerAs = -1, _scorerSnapScore = -1;
        private int _scorerGoalPrevOur, _scorerGoalPrevOpp;
        private DateTime _scorerNextPreloadTry = DateTime.MinValue, _scorerNextLook = DateTime.MinValue, _scorerRetryAt = DateTime.MinValue;
        private DateTime _scorerGoalAt = DateTime.MinValue, _scorerShownAt = DateTime.MinValue, _scorerLogAt = DateTime.MinValue;
        private DateTime _scorerNameAt, _scorerFeedAfter;
        private double _scorerHold;
        private bool _scorerPreloadDone, _scorerBroken, _scorerShowing, _scorerPendingGoal, _scorerAfterVar, _scorerGoalPen;
        private bool _scorerPreviewMode, _scorerPreviewSparse;
        private string _scorerBuiltPlace, _scorerHomeRaw, _scorerAwayRaw, _scorerActiveName, _scorerActiveFaceKey, _scorerErrMatch;
        private string _scorerWaitWho, _scorerWaitAst, _scorerWaitMinRaw, _scorerPreviewKey;
        private FjData _scorerWaitFj;
        private string _scorerFaceAsked;
        private (string Who, string Min) _scorerVoided;
        private readonly Dictionary<string, int> _scorerGoals = new(StringComparer.OrdinalIgnoreCase);
        private string _scorerMatchKey, _scorerFjMatch;
        private float _scorerSizeK;
        private Action _scorerDismissAction;
        private Texture2D _scorerBoundFace;
        private readonly Dictionary<int, Texture2D> _scorerTopCoverFaces = new();
        private float _scorerAppliedX = -1f, _scorerAppliedY = -1f, _scorerLastOpacity = -1f;
        // Main-thread only: crops a decoded player portrait to 150:162 aspect anchored to the top (head/face never cut off)
        private Texture2D GetOrMakeScorerTopCover(Texture2D src)
        {
            if (src == null) return null;
            int id = src.GetInstanceID();
            if (_scorerTopCoverFaces.TryGetValue(id, out var cached) && cached != null) return cached;
            int sw = src.width, sh = src.height;
            if (sw <= 4 || sh <= 4) return src;

            const float targetAspect = 150f / 162f;
            float srcAspect = sw / (float)sh;
            if (Mathf.Abs(srcAspect - targetAspect) <= 0.03f) return src;

            int cw, ch, ox, oy;
            if (srcAspect > targetAspect)
            {
                // Wider than 150:162 -> full height, horizontal center
                ch = sh;
                cw = Mathf.Clamp(Mathf.RoundToInt(sh * targetAspect), 1, sw);
                ox = (sw - cw) / 2;
                oy = 0;
            }
            else
            {
                // Taller than 150:162 -> full width, anchor to TOP (Unity GetPixels32 y=0 is bottom, so top = sh - ch)
                cw = sw;
                ch = Mathf.Clamp(Mathf.RoundToInt(sw / targetAspect), 1, sh);
                ox = 0;
                oy = sh - ch;
            }

            try
            {
                var srcPx = src.GetPixels32();
                if (srcPx == null || srcPx.Length < sw * sh) return src;
                var dstPx = new Color32[cw * ch];
                for (int y = 0; y < ch; y++)
                {
                    int sRow = (oy + y) * sw + ox;
                    int dRow = y * cw;
                    for (int x = 0; x < cw; x++) dstPx[dRow + x] = srcPx[sRow + x];
                }
                var cropped = new Texture2D(cw, ch, TextureFormat.RGBA32, false);
                cropped.wrapMode = TextureWrapMode.Clamp;
                cropped.filterMode = FilterMode.Bilinear;
                cropped.SetPixels32(dstPx);
                cropped.Apply(false, false);
                _scorerOwnedTextures.Add(cropped);
                _scorerTopCoverFaces[id] = cropped;
                return cropped;
            }
            catch (Exception e)
            {
                if (!_scorerCropLogged) { _scorerCropLogged = true; try { Plugin.L.LogInfo("[scorer] top-cover crop skipped (" + e.GetType().Name + "), photo shown uncropped"); } catch (Exception) { } }   // Fable c15 S-1
                return src;
            }
        }
        private bool _scorerCropLogged;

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

        private bool IsInFmScorerShowing => _scorerOn && _scorerShowing;

        private InFmLook ResolveScorerWebLook()
        {
            bool customSet = _setsOn && !string.Equals(_setsActiveId, "muk", StringComparison.OrdinalIgnoreCase);
            return customSet ? _igLook : InFmLook.MukWeb;
        }

        // The transient goal card owns only its document. Keep the top band clear
        // in reference coordinates without reading or attaching to any FM widget.
        private const float ScorerTopInset = 106f;
        private float ScorerSafeTop() => Mathf.Max(PpPx(ScorerTopInset), ScorerTopInset / PpPanelScale());
        private void ComputeScorerDefaultPos(out float wantX, out float wantY)
        {
            wantX = _scorerPlace == "tc" ? 0f : PpPx(ScorerSideX);
            wantY = _scorerPlace == "bl" ? PpPx(144f) : ScorerSafeTop();
        }

        private void TickInFmScorer()
        {
            var now = DateTime.UtcNow;
            if (!_scorerOn) { _scorerHs = _scorerAs = -1; _scorerPendingGoal = false; if (_scorerObject != null || _scorerSteps != null || _scorerOwnedTextures.Count > 0) HideInFmScorer("off"); return; }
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
                    _scorerPendingGoal = _scorerPreviewMode = false;
                    return;
                }

                var raw = card ?? ("브래드포드", "입스위치", "1", "0", "34′", "1st", true, "Marshall 34'");
                if (((_moveOn || _uiThin) && !_moveBroken) && _scorerObject != null && _scorerSteps == null)
                    _mvScorer.Tick(this, _scorerMatchKey ?? "", _scorerShowing, _scorerDismissAction ??= DismissInFmScorer);

                if (_open)
                {
                    if (_scorerShowing) DismissInFmScorer();
                    _scorerPendingGoal = false;
                    if (card != null && now >= _scorerNextLook) { _scorerNextLook = now.AddMilliseconds(250); InspectInFmScorer(now, HoldForSpoiler(now, raw), quiet: true); }
                    return;
                }

                ComputeScorerDefaultPos(out float wantX, out float wantY);
                bool wantThin = _uiThin && !_moveBroken;
                bool want720 = PpPanelScale() < 0.74f;
                if (_scorerObject != null && (_scorerBuiltPlace != _scorerPlace || _scorerBuiltThin != wantThin || _scorerBuilt720 != want720 ||
                    (now >= _scorerNextLook && _scorerSteps == null && Math.Abs(_scorerSizeK - PpPx(ScorerFjK) * InFmCfg.ScaleFactor("scorer")) > .001f)))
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
                    if (!_scorerShowing && _scorerPreviewMode && _scorerPreviewKey == pk) return; // × stays closed until switched
                    if (!_scorerPreviewMode || _scorerPreviewKey != pk)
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
            _scorerAfterVar = false; _scorerVoided = default; _scorerMatchKey = home + "|" + away;
            _scorerHomeRaw = home; _scorerAwayRaw = away; _scorerHs = _scorerAs = -1;
            _scorerGoals.Clear(); _scorerSnapScore = -1; _scorerLastMenCount = _scorerUploadIndex = 0;
            _scorerPendingGoal = _scorerPreloadDone = _scorerGoalPen = false;
            _scorerWaitFj = null; _scorerActiveFaceKey = null;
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
            bool quietNow = quiet || IsHalfTimePeriod(c.Period) || IsFullTimePeriod(c.Period);
            if (quietNow)
            {
                if (_scorerShowing) DismissInFmScorer();
                _scorerPendingGoal = false;
            }
            if (hs < 0 || @as < 0) return;
            int ours = c.MineHome ? hs : @as;
            bool rollback = hs < _scorerHs || @as < _scorerAs;
            if (hs != _scorerHs || @as != _scorerAs)
            {
                if (_scorerShowing) DismissInFmScorer();
                _scorerGoalPrevOur = c.MineHome ? _scorerHs : _scorerAs;
                _scorerGoalPrevOpp = c.MineHome ? _scorerAs : _scorerHs;
                _scorerPendingGoal = !quietNow && !rollback && _scorerGoalPrevOur >= 0 && ours > _scorerGoalPrevOur;
                if (!_scorerAfterVar) _scorerVoided = default;
                _scorerHs = hs; _scorerAs = @as;
                _scorerWaitWho = _scorerWaitAst = _scorerFaceAsked = _scorerFjMatch = null;
                _scorerWaitFj = null;
                if (rollback)
                {
                    _scorerAfterVar = true;
                    _scorerSnapScore = -1; _scorerGoals.Clear();
                }
                if (_scorerPendingGoal)
                {
                    _scorerGoalAt = now;
                    // A cancelled card can carry exactly the same score as the next valid goal.
                    _scorerFeedAfter = _scorerAfterVar ? now : now.AddSeconds(-2);
                    _scorerAfterVar = false;
                    _scorerWaitMinRaw = CardMinute(c.Min, c.Period);
                    _scorerGoalPen = false;
                }
            }

            string delta = ScorerDelta(ours);
            if (!_scorerPendingGoal)
            {
                if (_scorerAfterVar)
                    _scorerVoided = LiveMatch.LastGoalNow(c.MineHome) is { } oldGoal && oldGoal.Count > ours
                        ? (oldGoal.Scorer, oldGoal.Min) : default;
                return;
            }
            if (((_moveOn || _uiThin) && !_moveBroken) && _mvScorer.IsClosed(_scorerMatchKey))
            { _scorerPendingGoal = false; return; }

            double elapsed = (now - _scorerGoalAt).TotalSeconds;
            if (_scorerWaitWho == null && elapsed > ScorerIncidentWaitMax) { SkipScorer(); return; }
            var info = LiveMatch.LastGoalNow(c.MineHome);
            bool current = info is { } g && g.Count == ours && (_scorerVoided.Who == null || _scorerVoided != (g.Scorer, g.Min));
            if (info is { } ev && (IsMatchFinished(ev.Done, c.Period, c.Min) || (current && ev.OwnGoal)))
            { _scorerPendingGoal = false; return; }

            // A feed can precede the 250 ms poll. Bind by fixture + goal number, never by minute alone.
            if (_scorerFjMatch == null && LiveMatch.MatchNow is { } lm)
                _scorerFjMatch = lm.date + "|" + lm.home + "|" + lm.away;
            var fj = _scorerFjMatch == null ? null :
                InFmFjStore.LatestFor(_scorerFjMatch, _scorerFeedAfter);
            if (fj?.Card?.Score is { } s)
            {
                if (s.Hs != hs || s.As != @as || s.Side != (c.MineHome ? "h" : "a") || !ScorerNamed(fj.Card.Who?.Last)) fj = null;
            }
            else if (fj?.GoalNo != ours) fj = null;
            if (ScorerNamed(fj?.Who) && (!fj.GoalNo.HasValue || fj.GoalNo == ours)) _scorerWaitFj = fj;

            string incident = current ? LiveHub.FullName(info.Value.Scorer?.Trim()) : null;
            if (!ScorerNamed(incident)) incident = null;
            else if (incident.IndexOf(' ') <= 2)
            {
                var match = ResolveLiveHubFace(incident, out bool ambiguous);
                incident = ambiguous ? null : match.Key ?? incident;
            }
            string who = incident ?? delta ?? _scorerWaitWho ?? _scorerWaitFj?.Who?.Trim();
            if (ScorerNamed(who))
            {
                if (_scorerWaitWho == null || !SameScorer(_scorerWaitWho, who)) _scorerNameAt = now;
                _scorerWaitWho = who;
                if (incident != null)
                {
                    _scorerWaitAst = info.Value.Assist?.Trim();
                    if (!string.IsNullOrWhiteSpace(info.Value.Min)) _scorerWaitMinRaw = info.Value.Min;
                }
            }
            if (_scorerWaitWho == null)
            {
                if (elapsed >= ScorerIncidentWaitMax) SkipScorer();
                return;
            }
            who = _scorerWaitWho;
            fj = _scorerWaitFj;
            if (fj != null && !SameScorer(who, fj.Who.Trim()))
                fj = _scorerWaitFj = null;

            // Resolve the preloaded texture before either layout becomes visible.
            string key = ScorerFaceKey(fj, who);
            if (!TryLookupCachedScorerFace(key, who, out _))
            {
                if (_scorerPreloadTask == null && _scorerUploadQueue == null && _scorerFaceAsked != key)
                {
                    _scorerFaceAsked = key;
                    TryStartScorerFacePreload(now, c.Home, c.Away, key);
                }
                if (_scorerPreloadTask != null || _scorerUploadQueue != null)
                {
                    if (elapsed >= ScorerIncidentWaitMax) SkipScorer();
                    return;
                }
            }
            if (fj?.Card == null && (now - _scorerNameAt).TotalSeconds < ScorerFjWaitMax && elapsed < ScorerIncidentWaitMax) return;
            _scorerPendingGoal = false;
            string minute = fj?.Card?.Score?.Min ?? _scorerWaitMinRaw;
            _scorerGoalPen = ScorerMarkedPen(c.Scorers, who, minute);
            ShowInFmScorer(now, who, _scorerWaitAst ?? fj?.Ast ?? "", minute, fj?.T ?? FirstMinuteNumber(minute), c, fj);
        }

        private void SkipScorer()
        {
            _scorerPendingGoal = false;
            Plugin.L.LogInfo($"[goal-diag card] goal {_scorerWaitMinRaw} · skipped after 20 s ({(_scorerWaitWho == null ? "no name" : "photo pending")})");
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

        // Compare complete, score-aligned snapshots. A lagging first goal cannot name the second.
        private string ScorerDelta(int ours)
        {
            if (_scorerSnapScore == ours && _scorerGoals.Count >= _scorerLastMenCount) return null;
            int count = LiveMatch.CopyOurMen(_scorerMenBuf), sum = 0;
            for (int i = 0; i < count; i++) sum += _scorerMenBuf[i].Goals;
            if (count == 0 || sum != ours) return null;
            bool ok = _scorerSnapScore == ours - 1;
            string found = null;
            for (int i = 0; i < count; i++)
            {
                var p = _scorerMenBuf[i];
                if (p.Goals == 0) continue;
                if (p.Name == null || !_scorerGoals.TryGetValue(p.Name, out int n)) { ok = false; break; }
                if (p.Goals == n) continue;
                if (found != null || p.Goals != n + 1) ok = false;
                found = p.Name;
            }
            _scorerGoals.Clear();
            for (int i = 0; i < count; i++)
            {
                var p = _scorerMenBuf[i];
                if (p.Name == null || !_scorerGoals.TryAdd(p.Name, p.Goals)) { _scorerGoals.Clear(); return null; }
            }
            _scorerSnapScore = ours;
            return ok ? found : null;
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
                if (_scorerFaces.TryGetValue(raw, out face) && face != null &&
                    (!_scorerAliasKeys.Contains(raw) || LiveHub.LastSeasonData?.Players == null)) return true;
                // A surname or initial is usable only when the roster resolves it uniquely.
                string full = ResolveLiveHubFace(raw).Key;
                return full != null && _scorerFaces.TryGetValue(full, out face) && face != null;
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
            var requests = new List<(string Name, ArtworkImage Image)>(Math.Max(8, count + 4));

            void AddCandidate(string raw)
            {
                if (string.IsNullOrWhiteSpace(raw)) return;
                var (resolvedKey, img) = ResolveLiveHubFace(raw);
                if (img == null || string.IsNullOrEmpty(resolvedKey)) return;
                if (_scorerFaces.ContainsKey(resolvedKey) || !seen.Add(resolvedKey)) return;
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
                            results.Add((nm, img, ArtworkPixels.Decode(img, nm == ScorerCrestKey ? 64 : 192), null));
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
            if (item.Name == ScorerCrestKey)
            {
                _scorerCrest = tex;
                if (_scorerShowing && _fjView?.Full == true) BindScorerCrest();
                return;
            }
            _scorerFaces[item.Name] = tex; _scorerAliasKeys.Remove(item.Name);
            AddScorerAliasFace(ShortPerson(item.Name), tex);
            AddScorerAliasFace(LastPersonToken(item.Name), tex);
            try { GetOrMakeScorerTopCover(tex); } catch (Exception) { }   // crop-prebake-v1: crop when the face arrives (preload), not at the goal

            if (_scorerPreviewMode && _scorerShowing && _scorerBoundFace == null && _scorerPhoto != null && TryLookupCachedScorerFace(_scorerActiveFaceKey, _scorerActiveName, out var activeTex))
                ApplyScorerFace(activeTex);
        }

        private void ApplyScorerFace(Texture2D tex)
        {
            bool full = _fjView?.Full == true;
            var face = full ? _fjView.Face : _scorerPhoto;
            _scorerBoundFace = tex;
            if (tex != null)
            {
                var fitTex = full ? GetOrMakeScorerTopCover(tex) : tex;
                SetPicture(face, fitTex);
            }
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

        private void ShowInFmScorer(DateTime now, string scorerRaw, string astRaw, string minRaw, int minNum,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c, FjData fj)
        {
            bool sample = _scorerPreviewMode && !_scorerPreviewSparse;
            FjCard model = sample ? PreviewScorerFj() : fj?.Card;
            _fjView.Full = model != null;
            _scorerActiveName = scorerRaw;
            _scorerActiveFaceKey = sample ? model.Who.FaceKey : ScorerFaceKey(fj, scorerRaw);
            _scorerHot = _scorerLmbWasDown = _scorerDismissAsk = false;
            _scorerCard.style.opacity = new StyleFloat(0f);
            if (model != null) BindScorerFj(model);
            else
            {
                var look = ResolveScorerWebLook();
                var edge = look.ResolveClubEdge(TryGetOurClubColor());
                _scorerCompact.style.borderLeftColor = new StyleColor(edge);
                _scorerPhotoBox.style.borderTopColor = _scorerPhotoBox.style.borderRightColor = _scorerPhotoBox.style.borderBottomColor = _scorerPhotoBox.style.borderLeftColor = new StyleColor(look.Border);
                ApplyScorerInitialRingColor(look, edge);
                SetScorerText(_scorerInitLbl, ref _scorerInitCache, ScorerInitials(_scorerActiveFaceKey ?? scorerRaw));
                PopulateScorerStats(scorerRaw, astRaw, minRaw, minNum, c, fj);
            }
            RefreshActiveScorerFace(now);
            SetScorerFold(((_moveOn || _uiThin) && !_moveBroken) && _mvScorer.Folded);
            _scorerCard.style.display = DisplayStyle.Flex;
            _scorerShowing = true;
            _scorerShownAt = now; _scorerLastOpacity = -1f;
            _scorerHold = (model == null ? ScorerTotal : ScorerFjTotal) + Math.Clamp((now - _scorerGoalAt).TotalSeconds, 0d, 3d);
            if (!_scorerPreviewMode)
                Plugin.L.LogInfo(FormattableString.Invariant($"[goal-diag card] goal {scorerRaw} {FormatMinute(minRaw)} · name after {(_scorerNameAt - _scorerGoalAt).TotalSeconds:0.##} s · shown at {now:HH:mm:ss.fff}Z · hold {_scorerHold:0.##} s"));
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
            if (!_scorerPreviewMode)
                mg = Math.Min(Math.Max(1, c.MineHome ? _scorerHs : _scorerAs), Math.Max(mg, LiveMatch.GoalsInMatchBy(c.MineHome, scorerRaw)));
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
                int? seaG = fj.Sea?.G ?? (localSeaG >= 0 ? localSeaG : (int?)null);
                if (allowSeason && seaG.HasValue)
                {
                    string seaSub = fj.Sea?.Apps is int ap && ap > 0 ? ScoreText(ap) + "경기"
                        : (fj.Lg?.N is int lgn && fj.Sea?.G != null && fj.Sea.G != lgn ? "리그 " + ScoreText(lgn) + "골"
                        : (preApps >= 0 ? ScoreText(preApps + 1) + "경기" : "이번 시즌"));
                    SetScorerTile(0, "시즌 골", ScoreText(seaG.Value) + "골", seaSub, true);
                }
                else SetScorerTile(0, "이 경기", ScoreText(mg) + "골", "오늘 득점", true);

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
                    SetScorerTile(0, "", "", "", false);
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
            double total = _scorerHold;
            double fade = _fjView.Full ? ScorerFjFade : ScorerFadeOut;
            if (age >= total) { DismissInFmScorer(); return; }
            _scorerShownFrames++;
            float a = age < ScorerFadeIn ? (float)(age / ScorerFadeIn) : age > total - fade ? (float)((total - age) / fade) : 1f;
            float q = a >= 1f ? 1f : Mathf.Round(Mathf.Clamp01(a) * 20f) / 20f;
            if (age < ScorerFadeIn && q < .05f) q = .05f;
            if (q != _scorerLastOpacity) { _scorerLastOpacity = q; _scorerCard.style.opacity = new StyleFloat(q); }
        }

        private void DismissInFmScorer()
        {
            _scorerBoundFace = null;
            _scorerShowing = false; _scorerActiveName = _scorerActiveFaceKey = null;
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
            if (_scorerPlace != "bl") offsetY = Mathf.Max(offsetY, ScorerSafeTop());
            _scorerAppliedX = offsetX; _scorerAppliedY = offsetY;
            root.pickingMode = PickingMode.Ignore;

            bool is720 = _scorerBuilt720 = PpPanelScale() < 0.74f;
            _scorerBuiltThin = _uiThin && !_moveBroken;
            var look = ResolveScorerWebLook();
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
            var sBg = CfgBg(look.Bg, "scorer"); sBg.a = Mathf.Max(sBg.a, 0.97f);
            _scorerCompact.style.backgroundColor = new StyleColor(sBg);
            _scorerCompact.style.borderTopWidth = _scorerCompact.style.borderRightWidth = _scorerCompact.style.borderBottomWidth = new StyleFloat(1f);
            _scorerCompact.style.borderTopColor = _scorerCompact.style.borderRightColor = _scorerCompact.style.borderBottomColor = new StyleColor(look.Border);
            _scorerCompact.style.borderLeftWidth = new StyleFloat(PpPx(3.5f));
            _scorerCompact.style.borderLeftColor = new StyleColor(edge);
            if (_clip) _scorerCompact.style.overflow = _hidden;
            Round(_scorerCompact, PpPx(4f));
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

            float ringSz = photoSz;
            _scorerSilhouette = new VisualElement { pickingMode = PickingMode.Ignore };
            _scorerSilhouette.style.width = _scorerSilhouette.style.height = new StyleLength(ringSz);
            _scorerSilhouette.style.borderTopWidth = _scorerSilhouette.style.borderRightWidth = _scorerSilhouette.style.borderBottomWidth = _scorerSilhouette.style.borderLeftWidth = new StyleFloat(2f);
            _scorerSilhouette.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => _scorerSilhouette.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Round(_scorerSilhouette, PpPx(4f));
            _scorerInitLbl = GoalLabel("?", PpFs(16f, is720, minFs + 2f), look.Text, bold: true);
            Try(() => _scorerInitLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            _scorerSilhouette.Add(_scorerInitLbl);
            ApplyScorerInitialRingColor(look, edge);
            _scorerPhotoBox.Add(_scorerSilhouette);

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
            _scorerAstSea = GoalLabel("", smallFs, look.Accent, bold: true); _scorerAstSea.style.marginLeft = new StyleLength(PpPx(3.5f)); _scorerAstSea.style.flexShrink = new StyleFloat(0f);
            var astSp = new VisualElement { pickingMode = PickingMode.Ignore }; astSp.style.flexGrow = new StyleFloat(1f);
            _scorerAstMeta = GoalLabel("", smallFs, look.Dim, bold: true); _scorerAstMeta.style.flexShrink = new StyleFloat(0f);
            _scorerAstRow.Add(astLead); _scorerAstRow.Add(_scorerAstName); _scorerAstRow.Add(_scorerAstSea); _scorerAstRow.Add(astSp); _scorerAstRow.Add(_scorerAstMeta);
            _scorerBodyWrap.Add(_scorerAstRow);

            _scorerCompact.Add(headRow); _scorerCompact.Add(_scorerBodyWrap);
            _scorerCard.Add(_scorerCompact);
            yield return ("scorer", "CompactDone");
            foreach (var step in BuildScorerFjSteps(scaleF)) yield return step;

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
                float tk = InFmTextK(), defX = _scorerPlace == "tc" ? CentreX(900 * _fjView.K) : offsetX * tk;
                _mvScorer.AttachHeader(this, grip, _scorerHolder, _scorerCard, look,
                    _scorerPlace == "tr", defX, offsetY * tk, 900 * _fjView.K, SetScorerFold);
            }
            else Try(() => {
                _scorerClose = BuildScorerCloseButton(look); grip.Add(_scorerClose);
                HoverReveal(_scorerCard, _scorerClose);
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

        // fjcard-v1. The card and the compact fallback share one document, one mover
        // and one life cycle. Only a new immutable web model can change the detailed view.
        private sealed class ScorerFjView
        {
            public float K, FontFloor;
            public bool WithRank, Full;
            public Texture2D Shade;
            public VisualElement Main, Side, Grip, Tab, Portrait, Face, Pick, Tiles, Race, Assist, Foot, Milestone, Track, Fill, Today;
            public Label Comp, Minute, Home, Hs, As, Away, Watermark, Initials, CrestLetter, First, Last, RaceTitle;
            public VisualElement Crest;
            public Label AstName, AstToday, AstLine, MsLabel, MsText, MsLeft, TodayLine;
            public readonly Label[] Tags = new Label[3];
            public readonly (VisualElement Box, Label Cap, Label Value, Label Unit, Label Sub)[] Stats =
                new (VisualElement, Label, Label, Label, Label)[3];
            public readonly (VisualElement Box, Label Rk, Label Name, VisualElement Bar, Label Value)[] Rows =
                new (VisualElement, Label, Label, VisualElement, Label)[5];
            public readonly (VisualElement Box, Label Top)[] Groups = new (VisualElement, Label)[2];
            public readonly (VisualElement Box, Label Rk, Label Name, Label Team, Label Value)[] Leaders =
                new (VisualElement, Label, Label, Label, Label)[10];
        }

        private ScorerFjView _fjView;
        private VisualElement _scorerCompact;
        private Texture2D _scorerCrest;
        private const string ScorerCrestKey = "\0fj-crest";
        private const float ScorerFjK = .92f;
        private const double ScorerFjTotal = 9d, ScorerFjFade = .4d;

        private static Color FjRgb(int rgb, float alpha = 1f) =>
            new Color(((rgb >> 16) & 255) / 255f, ((rgb >> 8) & 255) / 255f, (rgb & 255) / 255f, alpha);

        private static string FjNum(int n) => n.ToString(CultureInfo.InvariantCulture);

        private static void FjPct(VisualElement bar, double pct) =>
            bar.style.width = new StyleLength(new Length(Mathf.Clamp01((float)pct) * 100f, LengthUnit.Percent));

        // Do not pass text from the HTTP payload through as UITK markup. Only our
        // formatting tags for numeric emphasis and colours are allowed in these two labels.
        private static string FjRuns(List<FjSeg> line, bool assist)
        {
            if (line == null || line.Count == 0) return "";
            var str = new System.Text.StringBuilder(96);
            foreach (var seg in line)
            {
                if (string.IsNullOrEmpty(seg?.T)) continue;
                bool up = seg.Up != 0, colour = up || seg.Y != 0, bold = seg.B != 0 || colour;
                bool big = assist && seg.B != 0;
                if (colour) str.Append(up ? "<color=#5FE08F>" : "<color=#F2B134>");
                if (bold) str.Append("<b>");
                if (big) str.Append("<size=131%>");
                str.Append(seg.T.Replace('<', '‹').Replace('>', '›'));
                if (big) str.Append("</size>");
                if (bold) str.Append("</b>");
                if (colour) str.Append("</color>");
            }
            return str.ToString();
        }

        // Dimming layer over the unmodified club colour. One tiny, reusable alpha
        // texture per document. The portrait itself comes from the normal face queue.
        private Texture2D FjShade()
        {
            const int w = 50, h = 54;
            var bytes = new byte[4 * w * h];
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                {
                    double t = (h - 1 - y + .268 * x) / (h - 1 + .268 * (w - 1));
                    double deep = Math.Max(0, (t - .64) / .36);
                    int i = 4 * (y * w + x);
                    bytes[i] = (byte)(44 - 25 * deep); bytes[i + 1] = (byte)(14 - 4 * deep);
                    bytes[i + 2] = (byte)(21 - 8 * deep); bytes[i + 3] = (byte)(255 * Math.Min(1, t / .64));
                }
            return UploadPicture(null, new ArtworkPixels(w, h, bytes), new InvalidDataException("fj-shade"));
        }

        private IEnumerable<(string Piece, string Op)> BuildScorerFjSteps(float scale)
        {
            var v = _fjView = new ScorerFjView { K = PpPx(ScorerFjK) * scale, FontFloor = 11.5f / PpPanelScale() };
            float k = _scorerSizeK = v.K;
            VisualElement Box(VisualElement parent, float w = 0, float h = 0, int bg = -1, bool row = false)
            {
                var el = new VisualElement { pickingMode = PickingMode.Ignore };
                if (w > 0) el.style.width = w * k;
                if (h > 0) el.style.height = h * k;
                if (bg >= 0) el.style.backgroundColor = new StyleColor(FjRgb(bg));
                el.style.flexShrink = 0f;
                if (row) { el.style.flexDirection = FlexDirection.Row; el.style.alignItems = Align.Center; }
                parent.Add(el);
                return el;
            }
            Label Txt(VisualElement p, string s, float fs, int ink = 0xededed, bool bold = true, float w = 0, float h = 0)
            {
                var l = GoalLabel(s, Mathf.Max(fs * k, v.FontFloor), FjRgb(ink), bold);
                l.style.minWidth = 0f;
                l.style.flexShrink = 0f;
                if (w > 0) l.style.width = w * k;
                if (h > 0) l.style.height = h * k;
                l.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleLeft);
                p.Add(l);
                return l;
            }
            void Stretch(VisualElement el) { el.style.flexGrow = el.style.flexShrink = 1f; el.style.minWidth = 0f; el.style.flexBasis = 0f; }
            void Frame(VisualElement el, int colour, float radius)
            {
                el.style.borderTopWidth = el.style.borderBottomWidth = el.style.borderLeftWidth = el.style.borderRightWidth = k;
                FjFrameInk(el, FjRgb(colour));
                Round(el, k * radius);
            }
            void Rule(VisualElement el)
            {
                el.style.borderTopWidth = 2f * k; el.style.borderTopColor = new StyleColor(FjRgb(0x1f1f1f));
            }
            void At(VisualElement el, float x, float y)
            {
                el.style.position = Position.Absolute; el.style.left = x * k; el.style.top = y * k;
            }
            void Centre(Label l) => l.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            void Right(Label l) => l.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight);
            void PadX(VisualElement el, float amount) { el.style.paddingLeft = el.style.paddingRight = amount * k; }

            var main = v.Main = Box(_scorerCard, 900, 294, 0x161616);
            Frame(main, 0x2e2e2e, 3);
            if (_clip) main.style.overflow = _hidden;
            var head = Box(main, 898, 44, 0x121212, true);
            var tab = v.Tab = Box(head, 230, 44, 0x1d1d1d, true);
            tab.style.borderLeftWidth = 6f * k; PadX(tab, 12);
            v.Comp = Txt(tab, "", 13, 0xd6d6d6); Stretch(v.Comp);
            v.Minute = Txt(tab, "", 13, 0x1a1300, h: Mathf.Max(23f, v.FontFloor * 1.28f / k));
            PadX(v.Minute, 7); v.Minute.style.marginLeft = 7 * k; Round(v.Minute, 3 * k);
            v.Minute.style.backgroundColor = new StyleColor(FjRgb(0xf2b134));
            v.Home = Txt(head, "", 17); Stretch(v.Home); Right(v.Home); PadX(v.Home, 12);
            var score = Box(head, 0, 36, 0x1f1f1f, true); PadX(score, 14); Round(score, 6 * k);
            v.Hs = Txt(score, "", 24);
            var dash = Box(score, 9, 3, 0x8a8a8a); dash.style.marginLeft = dash.style.marginRight = 8 * k;
            v.As = Txt(score, "", 24);
            v.Away = Txt(head, "", 17); Stretch(v.Away); PadX(v.Away, 12);
            Box(head, 230);
            yield return ("scorer", "FjScore");

            float tagHeight = Mathf.Max(23f, v.FontFloor * 1.28f / k);
            var body = Box(main, 898, 162, row: true);
            var photo = v.Portrait = Box(body, 150, 162, 0x7a1f2b);
            photo.style.borderLeftWidth = 6f * k;
            if (_clip) photo.style.overflow = _hidden;
            v.Shade = null;
            v.Watermark = Txt(photo, "", 12, 0xffffff, w: 0, h: 0);
            SetScorerDisplay(v.Watermark, false);
            v.Initials = Txt(photo, "", 56, 0xffffff, w: 144, h: 162);
            At(v.Initials, 0, 0); Centre(v.Initials);
            v.Face = Box(photo, 144, 162); At(v.Face, 0, 0);
            if (_clip) v.Face.style.overflow = _hidden;
            var badge = Box(photo, 26, 26, 0x121212); At(badge, 112, 128); Round(badge, 13 * k);
            v.CrestLetter = Txt(badge, "", 13, 0xf2b134, w: 26, h: 26); Centre(v.CrestLetter);
            v.Crest = Box(badge, 20, 20); At(v.Crest, 3, 3);
            yield return ("scorer", "FjPortrait");

            var mid = Box(body, 448, 162);
            mid.style.borderRightWidth = 2 * k; mid.style.borderRightColor = new StyleColor(FjRgb(0x1f1f1f));
            PadX(mid, 14); mid.style.paddingTop = 10 * k;
            var names = Box(mid, 418, 38, row: true);
            names.style.alignItems = Align.FlexEnd;
            var pick = Txt(names, "★ 내가 찍은 선수", 13, 0xf2b134, h: tagHeight + 2); v.Pick = pick;
            pick.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            pick.style.backgroundColor = new StyleColor(FjRgb(0x2a1d00)); Frame(pick, 0xf2b134, 4); PadX(pick, 7);
            pick.style.marginRight = 8 * k; pick.style.marginBottom = 3 * k; pick.style.flexShrink = 1f;
            v.First = Txt(names, "", 15, 0xb4b4b4, true); v.First.style.maxWidth = 120 * k;
            v.First.style.marginRight = 7 * k; v.First.style.marginBottom = 4 * k; v.First.style.flexShrink = 1f;
            v.Last = Txt(names, "", 32); v.Last.style.flexShrink = 1f; v.Last.style.minWidth = 64 * k;
            for (int i = 0; i < v.Tags.Length; i++)
            {
                var t = v.Tags[i] = Txt(names, "", 13, h: tagHeight);
                t.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                t.style.marginLeft = 7 * k; t.style.marginBottom = 3.5f * k; t.style.flexShrink = 1f;
                Frame(t, 0x2b4c7e, 4); PadX(t, 8);
            }
            var tiles = v.Tiles = Box(mid, 418, 88, row: true);
            tiles.style.marginTop = 9 * k;
            for (int i = 0; i < v.Stats.Length; i++)
            {
                var tile = Box(tiles, 0, 88);
                tile.style.paddingTop = 4 * k; Stretch(tile); Frame(tile, 0x222222, 8); PadX(tile, 8);
                var cap = Txt(tile, "", 12.5f, 0x8a8a8a, h: 22);
                var num = Box(tile, 0, 35, row: true);
                var val = Txt(num, "", 29); val.style.flexShrink = 1f;
                var unit = Txt(num, "", 14.5f, 0xd6d6d6); unit.style.marginLeft = 2 * k; unit.style.marginTop = 9 * k;
                var sub = Txt(tile, "", 12, 0x8a8a8a, false, h: 22);
                v.Stats[i] = (tile, cap, val, unit, sub);
                yield return ("scorer", "FjTile");
            }

            v.Race = Box(body, 300, 162);
            PadX(v.Race, 14); v.Race.style.paddingTop = 8 * k;
            v.RaceTitle = Txt(v.Race, "", 12.5f, 0x8a8a8a, h: 24);
            v.RaceTitle.style.marginBottom = 3 * k;
            for (int i = 0; i < v.Rows.Length; i++)
            {
                var row = Box(v.Race, 272, 23, row: true);
                var rk = Txt(row, "", 12, w: 27);
                var name = Txt(row, "", 13, w: 115); name.style.marginLeft = 3 * k;
                var track = Box(row, 86, 8); track.style.marginLeft = 6 * k;
                var bar = Box(track, 0, 8); Round(bar, 4 * k);
                var value = Txt(row, "", 13, w: 29); Right(value); value.style.marginLeft = 6 * k;
                v.Rows[i] = (row, rk, name, bar, value);
                yield return ("scorer", "FjRaceRow");
            }

            var ast = v.Assist = Box(main, 898, 44, 0x181818, true); Rule(ast); PadX(ast, 14);
            Txt(ast, "도움", 12.5f, 0x8a8a8a);
            v.AstName = Txt(ast, "", 18); v.AstName.style.marginLeft = 10 * k; v.AstName.style.maxWidth = 316 * k;
            v.AstToday = Txt(ast, "", 13, 0x7ee2a8, h: tagHeight + 2);
            v.AstToday.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            Frame(v.AstToday, 0x2a6b4a, 4); PadX(v.AstToday, 8);
            v.AstToday.style.marginLeft = 10 * k; v.AstToday.style.backgroundColor = new StyleColor(FjRgb(0x132a1f));
            v.AstLine = Txt(ast, "", 14.5f, bold: false); Stretch(v.AstLine); Right(v.AstLine);
            v.AstLine.style.marginLeft = 10 * k; v.AstLine.enableRichText = true;
            yield return ("scorer", "FjAssist");

            var foot = v.Foot = Box(main, 898, 40, 0x121212, true); Rule(foot);
            var ms = v.Milestone = Box(foot, 0, 38, row: true); Stretch(ms); PadX(ms, 14);
            v.MsLabel = Txt(ms, "", 12.5f, 0x8a8a8a);
            v.MsText = Txt(ms, "", 14, bold: false); v.MsText.style.marginLeft = 9 * k; v.MsText.style.flexShrink = 1f;
            v.MsLeft = Txt(ms, "", 14, 0xf2b134); v.MsLeft.style.marginLeft = 4 * k;
            v.Track = Box(ms, 0, 8, 0x1f1f1f); v.Track.style.marginLeft = 9 * k; Stretch(v.Track);
            v.Track.style.minWidth = 64 * k; Round(v.Track, 4 * k);
            v.Fill = Box(v.Track, 0, 8, 0xf2b134); Round(v.Fill, 4 * k);
            var today = v.Today = Box(foot, 0, 38, row: true); Stretch(today); PadX(today, 14);
            today.style.borderLeftColor = new StyleColor(FjRgb(0x1f1f1f));
            Txt(today, "이 골", 12.5f, 0x8a8a8a);
            v.TodayLine = Txt(today, "", 14, bold: false); Stretch(v.TodayLine);
            v.TodayLine.style.marginLeft = 9 * k; v.TodayLine.enableRichText = true;
            yield return ("scorer", "FjFoot");

            var side = v.Side = Box(_scorerCard, 250, 294, 0x161616);
            side.style.marginLeft = 8 * k; Frame(side, 0x2e2e2e, 3);
            side.style.borderTopWidth = 3 * k; side.style.borderTopColor = new StyleColor(FjRgb(0xf2b134));
            side.style.justifyContent = Justify.SpaceAround;
            if (_clip) side.style.overflow = _hidden;
            for (int g = 0; g < 2; g++)
            {
                var group = Box(side, 248);
                var title = Box(group, 248, 25, row: true); PadX(title, 12);
                if (g == 0)
                {
                    var ball = Box(title, 14, 14, 0xededed); Round(ball, 7 * k);
                    var centre = Box(ball, 6, 6, 0x161616); Round(centre, 3 * k); At(centre, 4, 4);
                }
                else
                {
                    var icon = Txt(title, "A", 12, 0x161616, w: 19, h: Mathf.Min(tagHeight, 25)); Centre(icon);
                    Round(icon, 3 * k); icon.style.backgroundColor = new StyleColor(FjRgb(0xededed));
                }
                var heading = Txt(title, g == 0 ? "리그 득점" : "리그 도움", 14); Stretch(heading); heading.style.marginLeft = 6 * k;
                var top = Txt(title, "", 12, 0x8a8a8a, false);
                v.Groups[g] = (group, top);
                yield return ("scorer", "FjLeagueHead");
                for (int i = 0; i < 5; i++)
                {
                    var row = Box(group, 248, 24, row: true); PadX(row, 12);
                    var rk = Txt(row, "", 14, 0x8a8a8a, w: 24);
                    var name = Txt(row, "", 14); Stretch(name); name.style.marginLeft = 4 * k;
                    var team = Txt(row, "", 12); team.style.maxWidth = 70 * k; team.style.marginLeft = 8 * k;
                    var val = Txt(row, "", 14, w: 28); val.style.marginLeft = 4 * k; Right(val);
                    v.Leaders[5 * g + i] = (row, rk, name, team, val);
                    yield return ("scorer", "FjLeagueRow");
                }
            }
        }

        private static void FjFrameInk(VisualElement el, Color ink) =>
            el.style.borderLeftColor = el.style.borderRightColor = el.style.borderTopColor = el.style.borderBottomColor = new StyleColor(ink);

        // Called only on first display or when the optional 74 follow-up enriches
        // a previously received goal. No sorting, ranking or stat aggregation in FM.
        private void BindScorerFj(FjCard card)
        {
            var v = _fjView;
            var s = card.Score;
            var w = card.Who;
            int colour = 0xb8202a;
            if (card.Col?.Length == 7 && card.Col[0] == '#' &&
                int.TryParse(card.Col.Substring(1), NumberStyles.HexNumber, CultureInfo.InvariantCulture, out var rgb))
                colour = rgb;
            var edge = new StyleColor(FjRgb(colour));
            var gold = new StyleColor(FjRgb(0xf2b134));
            var ink = new StyleColor(FjRgb(0xededed));
            var muted = new StyleColor(FjRgb(0x8a8a8a));
            bool away = s.Side == "a";
            string minute = (s.Min ?? "").Trim().TrimEnd('\'', '′').TrimEnd();
            if (minute.Length != 0) minute += "′";
            Color clubFill = ResolveScorerPortraitClubFill(FjRgb(colour));
            v.Tab.style.borderLeftColor = v.Portrait.style.borderLeftColor = edge;
            v.Portrait.style.backgroundColor = new StyleColor(clubFill);
            v.Comp.text = s.Comp ?? "경기";
            v.Minute.text = minute; SetScorerDisplay(v.Minute, minute.Length > 0);
            v.Home.text = s.Home ?? ""; v.Away.text = s.Away ?? "";
            v.Hs.text = FjNum(s.Hs); v.As.text = FjNum(s.As);
            v.Home.style.color = away ? muted : new StyleColor(Color.white);
            v.Away.style.color = away ? new StyleColor(Color.white) : muted;
            v.Hs.style.color = away ? ink : new StyleColor(FjRgb(0xff6b6b));
            v.As.style.color = away ? new StyleColor(FjRgb(0xff6b6b)) : ink;
            v.First.text = w.First ?? ""; SetScorerDisplay(v.First, !string.IsNullOrEmpty(w.First));
            v.Last.text = w.Last ?? ""; SetScorerDisplay(v.Pick, w.Pick);
            v.Watermark.text = ""; SetScorerDisplay(v.Watermark, false);
            v.Initials.text = ScorerInitials(_scorerActiveFaceKey ?? _scorerActiveName);
            v.CrestLetter.text = PpCrestLetter((away ? s.Away : s.Home) ?? "");
            BindScorerCrest();
            _scorerFoldLbl.text = "득점 · " + minute + " " + (w.Last ?? "");
            for (int i = 0; i < v.Tags.Length; i++)
            {
                var item = i < (card.Tags?.Count ?? 0) ? card.Tags[i] : null;
                var tag = v.Tags[i]; SetScorerDisplay(tag, !string.IsNullOrEmpty(item?.T));
                if (item == null) continue;
                tag.text = item.T ?? "";
                tag.style.backgroundColor = item.B ? new StyleColor(FjRgb(0x17263b)) : gold;
                FjFrameInk(tag, item.B ? FjRgb(0x2b4c7e) : FjRgb(0xf2b134));
                tag.style.color = new StyleColor(FjRgb(item.B ? 0x9cc8ff : 0x1a1300));
            }

            bool allowSeason = !InFmCfg.HasJson || InFmCfg.GetBool("scorer", "season", true);
            bool hadTile = false;
            for (int i = 0; i < v.Stats.Length; i++)
            {
                var t = i < (card.Tiles?.Count ?? 0) ? card.Tiles[i] : null;
                var e = v.Stats[i];
                bool show = t != null && (allowSeason || t.Label != "이번 시즌 전체");
                SetScorerDisplay(e.Box, show);
                if (!show) continue;
                e.Box.style.marginLeft = hadTile ? 7 * v.K : 0f; hadTile = true;
                e.Box.style.backgroundColor = new StyleColor(FjRgb(t.Hl ? 0x1a1408 : 0x121212));
                FjFrameInk(e.Box, FjRgb(t.Hl ? 0x6b4d12 : 0x222222));
                e.Cap.text = t.Label ?? ""; e.Value.text = t.Value ?? ""; e.Unit.text = t.Unit ?? "";
                e.Sub.text = t.Sub ?? ""; e.Value.style.color = t.Hl ? gold : ink;
            }
            SetScorerDisplay(v.Tiles, hadTile);

            var race = card.Race;
            SetScorerDisplay(v.Race, (race?.Rows?.Count ?? 0) > 0);
            v.RaceTitle.text = race?.Title ?? "";
            for (int i = 0; i < v.Rows.Length; i++)
            {
                var row = i < (race?.Rows?.Count ?? 0) ? race.Rows[i] : null;
                var e = v.Rows[i]; SetScorerDisplay(e.Box, row != null);
                if (row == null) continue;
                e.Rk.text = row.Rk ?? ""; e.Name.text = row.N ?? ""; e.Value.text = FjNum(row.V);
                e.Name.style.color = e.Value.style.color = row.Me ? gold : ink;
                e.Rk.style.color = row.Me ? gold : muted;
                e.Bar.style.backgroundColor = row.Me ? gold : edge;
                FjPct(e.Bar, row.Pct);
            }

            var ast = card.Ast;
            SetScorerDisplay(v.Assist, ast != null);
            if (ast != null)
            {
                v.AstName.text = ast.Name ?? "";
                v.AstToday.text = ast.Today ?? ""; SetScorerDisplay(v.AstToday, !string.IsNullOrEmpty(ast.Today));
                v.AstLine.text = FjRuns(ast.Line, true);
            }

            var foot = card.Foot;
            SetScorerDisplay(v.Foot, foot != null);
            if (foot != null)
            {
                var ms = foot.Ms;
                SetScorerDisplay(v.Milestone, ms != null);
                if (ms != null)
                {
                    v.Milestone.style.backgroundColor = new StyleColor(FjRgb(ms.Hit ? 0x2a1d00 : 0x121212));
                    v.MsLabel.text = ms.Label ?? ""; v.MsText.text = ms.T ?? "";
                    v.MsText.style.color = ms.Hit ? gold : ink;
                    SetScorerDisplay(v.MsLeft, !ms.Hit && ms.N.HasValue);
                    v.MsLeft.text = ms.N.HasValue ? FjNum(ms.N.Value) : "";
                    SetScorerDisplay(v.Track, !ms.Hit); FjPct(v.Fill, ms.Pct);
                }
                string today = "";
                if (foot.Today != null)
                    foreach (var parts in foot.Today)
                    {
                        string line = FjRuns(parts, false);
                        if (line.Length > 0) today += (today.Length == 0 ? "" : " · ") + line;
                    }
                v.TodayLine.text = today; SetScorerDisplay(v.Today, today.Length != 0);
                v.Today.style.borderLeftWidth = ms == null ? 0f : 2 * v.K;
            }

            int height = card.H;
            v.Main.style.height = v.Side.style.height = height * v.K;
            var rank = card.Rank;
            int n = Math.Clamp(rank?.N ?? 0, 0, 5);
            int goals = Math.Min(n, rank?.G?.Count ?? 0), assists = Math.Min(n, rank?.A?.Count ?? 0);
            v.WithRank = goals + assists > 0;
            if (!v.WithRank) return;
            bool both = goals > 0 && assists > 0;
            float rowHeight = Math.Min(24f, (height - (both ? 61f : 31f)) / (goals + assists));
            for (int g = 0; g < 2; g++)
            {
                var group = v.Groups[g];
                var list = g == 0 ? rank.G : rank.A;
                int count = g == 0 ? goals : assists;
                SetScorerDisplay(group.Box, count > 0);
                if (count == 0) continue;
                group.Top.text = "TOP " + FjNum(n);
                if (g == 1)
                {
                    group.Box.style.borderTopWidth = both ? v.K : 0f;
                    group.Box.style.borderTopColor = new StyleColor(FjRgb(0x2e2e2e));
                    group.Box.style.paddingTop = both ? 4 * v.K : 0f;
                }
                for (int i = 0; i < 5; i++)
                {
                    var row = i < count ? list[i] : null;
                    var e = v.Leaders[g * 5 + i]; SetScorerDisplay(e.Box, row != null);
                    if (row == null) continue;
                    e.Box.style.height = rowHeight * v.K;
                    e.Box.style.backgroundColor = new StyleColor(row.Me ? FjRgb(0xf2b134, .12f)
                        : row.As ? FjRgb(0x8cc4ff, .12f) : FjRgb(0x161616));
                    e.Rk.text = row.Rk ?? ""; e.Name.text = row.N ?? "";
                    e.Value.text = FjNum(row.V);
                    e.Name.style.color = e.Value.style.color = row.Me ? gold : row.As ? new StyleColor(FjRgb(0x8cc4ff)) : ink;
                    e.Team.text = row.Up > 0 ? "▲" + FjNum(row.Up) : row.Team ?? "";
                    e.Team.style.color = row.Up > 0 ? new StyleColor(FjRgb(0x3fd17a)) : muted;
                }
            }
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
            bool full = v.Full && !folded;
            SetScorerDisplay(_scorerCompact, !folded && !full);
            SetScorerDisplay(v.Main, full); SetScorerDisplay(v.Side, full && v.WithRank);
            SetScorerDisplay(_scorerFoldLbl, folded);
            v.Grip.style.width = full ? 900 * v.K : ScorerCardW * InFmCfg.ScaleFactor("scorer");
            v.Grip.style.height = full ? 44 * v.K : Mathf.Max(PpPx(30), 23f / PpPanelScale());
            v.Grip.style.position = folded ? Position.Relative : Position.Absolute;
            v.Grip.style.backgroundColor = new StyleColor(FjRgb(0x161616, folded ? .98f : 0f));
        }

        private static FjCard PreviewScorerFj() => new FjCard
        {
            V = 1, Col = "#7a1f2b", H = 294, Wm = 9,
            Score = new FjScore { Home = "브래드포드", Away = "입스위치", Hs = 2, As = 1, Min = "67", Side = "h", Comp = "경기" },
            Who = new FjWho { First = "Andy", Last = "COOK", FaceKey = "Andy Cook" },
            Tags = new() { new() { T = "역전골" }, new() { T = "멀티골", B = true } },
            Tiles = new() {
                new() { Label = "리그", Value = "7", Unit = "호골", Sub = "득점 1위", Hl = true },
                new() { Label = "이번 시즌 전체", Value = "9", Unit = "골", Sub = "18경기 · 리그 밖 2골" },
                new() { Label = "브래드포드 통산", Value = "48", Unit = "골", Sub = "구단 역대 2위" }
            },
            Race = new FjRace { Title = "팀 안 득점 순위 (모든 대회)", Rows = new() {
                new() { Rk = "1", N = "Cook", V = 9, Pct = .9, Me = true },
                new() { Rk = "2", N = "Pointon", V = 6, Pct = .64 },
                new() { Rk = "3", N = "Kavanagh", V = 5, Pct = .55 },
                new() { Rk = "=4", N = "Walker", V = 3, Pct = .38 },
                new() { Rk = "=4", N = "Sarcevic", V = 3, Pct = .38 }
            } },
            Ast = new FjAst { Name = "Bobby Pointon", Today = "오늘 1도움", Line = new() {
                new() { T = "리그 " }, new() { T = "4", B = 1 }, new() { T = " 도움 · 도움 3위 " }, new() { T = "▲1", Up = 1 }
            } },
            Foot = new FjFoot { Ms = new() { Label = "이정표", T = "시즌 10골까지", N = 1, Pct = .9 },
                Today = new() { new() { new() { T = "오늘 xG " }, new() { T = "0.64", B = 1 }, new() { T = " · 슈팅 3" } } } },
            Rank = new FjRank { N = 3, G = new() {
                new() { Rk = "1", N = "A. Cook", V = 7, Me = true, Up = 1 },
                new() { Rk = "2", N = "J. Clarke", V = 6, Team = "선덜랜드" },
                new() { Rk = "3", N = "M. Leko", V = 5, Team = "찰턴" }
            }, A = new() {
                new() { Rk = "1", N = "L. Ward", V = 6, Team = "반즐리" },
                new() { Rk = "2", N = "R. Akins", V = 5, Team = "찰턴" },
                new() { Rk = "3", N = "B. Pointon", V = 4, As = true, Up = 1 }
            } }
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
            _scorerBoundFace = _scorerCrest = null;
            _scorerTopCoverFaces.Clear();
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
            _hovSets.RemoveAll(h => ReferenceEquals(h.Box, _scorerCard));
            try { if (_fjView?.Shade != null) UnityEngine.Object.Destroy(_fjView.Shade); } catch (Exception) { }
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
