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
    /// infm-ppunify-v1 (GEMINI-58): unified player ratings board (384 px @ 1080p, Option A twin of substitution window A)
    /// matching ref/pp5_tpl.html — dynamic club-colour header band (GEMINI-57) + slanted 46x44 crest + 'PLAYER RATINGS / 선수 기록' +
    /// score/vs/minute pill, '체력 · 평점' column titles, gold letter-spaced tactical line headings with fading rule,
    /// 26 px rows with full names + event marks after name + 22 px pp-ring-num-v1 fitness rings + 34 px coloured rating chips,
    /// collapsible bench pill chips (ReportPanel.InFmPpBench.cs), and opponent view toggle footer. Zero per-frame allocations.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const int PpMaxRows = 11;
        private readonly byte[] _ppDisplay = new byte[PpMaxRows];
        private readonly record struct PpRowKey(string Name, string DisplayName, string Position, string Body,
            int Goals, int Assists, int On, int Off, int Condition, float Rating, bool SubbedOff, bool Red,
            bool Yellow, bool Injured, bool Warn, bool Blink);
        private readonly PpRowKey?[] _ppRowKeys = new PpRowKey?[PpMaxRows];
        private const int PpMaxSubLines = 5;
        private const float PpWidth1080 = 384f, PpRightX = 16f, PpTopY = 190f;

        private static readonly Color PpBgTop = new Color(0.071f, 0.075f, 0.090f, 0.97f);        // rgba(18,19,23,.97)
        private static readonly Color PpBorderCol = new Color(1f, 1f, 1f, 0.07f);
        private static readonly Color PpDefaultClub = new Color(0.427f, 0.102f, 0.149f, 1f);     // #6d1a26
        private static readonly Color PpDefaultOpp = new Color(0.200f, 0.243f, 0.322f, 1f);      // #333e52
        private static readonly Color PpAmber = new Color(0.949f, 0.694f, 0.204f, 1f);           // #f2b134
        private static readonly Color PpAmberInk = new Color(0.078f, 0.063f, 0.039f, 1f);        // #14100a
        private static readonly Color PpCrestInk = new Color(0.290f, 0.067f, 0.106f, 1f);        // #4a111b
        private static readonly Color PpTextCol = new Color(0.929f, 0.929f, 0.929f, 1f);         // #ededed
        private static readonly Color PpSubtleText = new Color(0.812f, 0.824f, 0.847f, 1f);      // #cfd2d8
        private static readonly Color PpHeroMetaCol = new Color(0.659f, 0.675f, 0.706f, 1f);     // #a8acb4
        private static readonly Color PpGrpCol = new Color(0.431f, 0.451f, 0.490f, 1f);          // #6e737d
        private static readonly Color PpPosCol = new Color(0.490f, 0.514f, 0.557f, 1f);          // #7d838e
        private static readonly Color PpFitNumCol = new Color(0.910f, 0.910f, 0.910f, 1f);       // #e8e8e8
        private static readonly Color PpRingTrack = new Color(0.169f, 0.180f, 0.208f, 1f);       // #2b2e35
        private static readonly Color PpRingInnerBg = new Color(0.078f, 0.082f, 0.102f, 1f);     // #14151a
        private static readonly Color PpHdrBtnBg = new Color(0f, 0f, 0f, 0.35f);
        private static readonly Color PpHdrBtnFg = new Color(0.867f, 0.867f, 0.867f, 1f);        // #dddddd

        // Unified fitness ring tiers (>=85 green #3fbf6a, >=72 gold #f2b134, <72 orange #ff7a3d)
        private static readonly Color PpGreen = new Color(0.247f, 0.749f, 0.416f, 1f);           // #3fbf6a
        private static readonly Color PpYellow = new Color(0.949f, 0.694f, 0.204f, 1f);          // #f2b134
        private static readonly Color PpOrangeRed = new Color(1.000f, 0.478f, 0.239f, 1f);       // #ff7a3d

        // Unified rating colour chips (ref/pp5_tpl.html & ref/subq3_tpl.html)
        private static readonly Color PpChipTop = new Color(0.122f, 0.616f, 0.333f, 1f);         // #1f9d55 (>= 7.5)
        private static readonly Color PpChipGood = new Color(0.227f, 0.490f, 0.298f, 1f);        // #3a7d4c (>= 7.0)
        private static readonly Color PpChipMid = new Color(0.357f, 0.376f, 0.408f, 1f);         // #5b6068 (>= 6.5)
        private static readonly Color PpChipLow = new Color(0.627f, 0.267f, 0.184f, 1f);         // #a0442f (< 6.5)

        private static readonly Color PpCardYellow = new Color(0.949f, 0.788f, 0.298f, 1f);      // #f2c94c
        private static readonly Color PpCardRed = new Color(0.898f, 0.282f, 0.302f, 1f);         // #e5484d
        private static readonly Color PpInjBg = new Color(0.941f, 0.541f, 0.141f, 1f);           // #f08a24
        private static readonly Color PpInjFg = new Color(0.082f, 0.082f, 0.082f, 1f);           // #151515
        private static readonly Color PpSubInBg = new Color(0.090f, 0.208f, 0.141f, 1f);         // #173524
        private static readonly Color PpSubInFg = new Color(0.373f, 0.816f, 0.545f, 1f);         // #5fd08b
        private static readonly Color PpSubOffBg = new Color(0.227f, 0.110f, 0.110f, 1f);        // #3a1c1c
        private static readonly Color PpSubOffFg = new Color(1.000f, 0.541f, 0.478f, 1f);        // #ff8a7a

        private float PpWidthNow
        {
            get
            {
                float tk = InFmTextK(), baseW = PpWidth1080 / tk;
                return PpPanelScale() < 0.74f ? Mathf.Max(baseW, (12f / PpPanelScale()) * 27.5f) : baseW;
            }
        }

        private static float PpPx(float px1080) => px1080 / InFmTextK();
        private static float PpFs(float px1080, bool is720, float minFs) => is720 ? Mathf.Max(px1080 / InFmTextK(), minFs) : (px1080 / InFmTextK());

        private GameObject _ppObject;
        private PanelSettings _ppSettings;
        private VisualElement _ppBoard, _ppHeaderBand, _ppHeaderLine, _ppCrestBox, _ppCrestImg, _ppBodyWrap, _ppMoreRow;
        private Label _ppCrestIni, _ppHeaderClub, _ppHeaderTitle, _ppScoreLbl, _ppVsLbl, _ppMinPill, _ppMoreLbl;

        private string _ppHeaderClubCache, _ppScoreCache, _ppVsCache, _ppMinCache, _ppMoreCache;
        private string _ppCrestIniCache;
        private bool _ppBuiltThin, _ppBuilt720, _ppBlink;

        // Cross-file compatibility arrays referenced by ReportPanel.InFmScorer.cs ClearScorerFaces() (slot 0 = hero face)
        private readonly bool[] _ppFaceHas = new bool[PpMaxRows], _ppInjState = new bool[PpMaxRows], _ppDimState = new bool[PpMaxRows];
        private readonly VisualElement[] _ppFaceImg = new VisualElement[PpMaxRows];
        private readonly Label[] _ppFaceIni = new Label[PpMaxRows];
        private readonly string[] _ppFaceName = new string[PpMaxRows];

        private bool _ppColPos = true, _ppColGoal = true, _ppColAst = true, _ppColCond = true, _ppColBody = true, _ppColRt = true, _ppColCard = true, _ppColInj = true;

        private readonly VisualElement[] _ppGrpRows = new VisualElement[PpMaxRows], _ppRows = new VisualElement[PpMaxRows];
        private readonly Label[] _ppGrpLbls = new Label[PpMaxRows];
        private readonly string[] _ppGrpCache = new string[PpMaxRows];

        private readonly Label[] _ppNo = new Label[PpMaxRows], _ppName = new Label[PpMaxRows];
        private readonly VisualElement[] _ppCardMark = new VisualElement[PpMaxRows], _ppInjChip = new VisualElement[PpMaxRows];
        private readonly VisualElement[] _ppSubChip = new VisualElement[PpMaxRows], _ppSubArrowUp = new VisualElement[PpMaxRows], _ppSubArrowDn = new VisualElement[PpMaxRows];
        private readonly Label[] _ppSubLbl = new Label[PpMaxRows], _ppBodyBad = new Label[PpMaxRows];
        private readonly VisualElement[] _ppGoalWrap = new VisualElement[PpMaxRows], _ppGoalBall = new VisualElement[PpMaxRows];
        private readonly Label[] _ppGoalCnt = new Label[PpMaxRows], _ppAstLbl = new Label[PpMaxRows];
        private readonly VisualElement[] _ppCondRing = new VisualElement[PpMaxRows], _ppRatingWrap = new VisualElement[PpMaxRows];
        private readonly Label[] _ppCond = new Label[PpMaxRows], _ppRating = new Label[PpMaxRows];

        private readonly string[] _ppNoCache = new string[PpMaxRows], _ppNameCache = new string[PpMaxRows];
        private readonly string[] _ppSubCache = new string[PpMaxRows], _ppBodyCache = new string[PpMaxRows], _ppBodyRaw = new string[PpMaxRows];
        private readonly string[] _ppGoalCntCache = new string[PpMaxRows], _ppAstCache = new string[PpMaxRows];
        private readonly string[] _ppCondCache = new string[PpMaxRows], _ppRatingCache = new string[PpMaxRows];
        private readonly byte[] _ppCardState = new byte[PpMaxRows], _ppBodyTier = new byte[PpMaxRows], _ppRingKey = new byte[PpMaxRows];
        private readonly byte[] _ppRatingTier = new byte[PpMaxRows], _ppCondTier = new byte[PpMaxRows], _ppLineGrp = new byte[PpMaxRows];
        private readonly int[] _ppGoalsCache = new int[PpMaxRows], _ppAssistsCache = new int[PpMaxRows];
        private readonly byte[] _ppSubDirCache = new byte[PpMaxRows];

        private readonly LiveMatch.PlayerSnap[] _ppBuf = new LiveMatch.PlayerSnap[24];
        private readonly int[] _ppOrder = new int[PpMaxRows];
        private readonly int[] _ppPosMask = new int[32];
        private readonly bool[] _ppUsed = new bool[32];

        // Subbed-off pairs populated during PpWebOrder for ReportPanel.InFmPpBench.cs
        private int _ppSubPairCount;
        private readonly int[] _ppSubOffIdx = new int[PpMaxSubLines], _ppSubOnIdx = new int[PpMaxSubLines], _ppSubMin = new int[PpMaxSubLines];

        // Pre-baked procedural textures (0 per-frame work) + async crest decode
        private readonly List<Texture2D> _ppUiTextures = new();
        private readonly List<Texture2D> _ppMatchTextures = new();
        private readonly Texture2D[,] _ppRingTextures = new Texture2D[3, 13];

        internal readonly struct PpClubBandPalette : IEquatable<PpClubBandPalette>
        {
            public readonly bool Valid;
            public readonly Color Left, Mid, Right, Kicker, CrestBg, CrestFg;
            public readonly byte CrestR, CrestG, CrestB;

            public PpClubBandPalette(Color left, Color mid, Color right, Color kicker, Color crestBg, Color crestFg)
            {
                Valid = true;
                Left = left; Mid = mid; Right = right;
                Kicker = kicker; CrestBg = crestBg; CrestFg = crestFg;
                CrestR = (byte)Mathf.RoundToInt(Mathf.Clamp01(crestBg.r) * 255f);
                CrestG = (byte)Mathf.RoundToInt(Mathf.Clamp01(crestBg.g) * 255f);
                CrestB = (byte)Mathf.RoundToInt(Mathf.Clamp01(crestBg.b) * 255f);
            }

            public int CrestPacked => (CrestR << 16) | (CrestG << 8) | CrestB;

            public bool Equals(PpClubBandPalette o) =>
                Valid == o.Valid && Left == o.Left && Mid == o.Mid && Right == o.Right &&
                CrestR == o.CrestR && CrestG == o.CrestG && CrestB == o.CrestB && CrestFg == o.CrestFg;

            public override bool Equals(object obj) => obj is PpClubBandPalette o && Equals(o);
            public override int GetHashCode() => HashCode.Combine(Valid, Left, Mid, CrestPacked);
            public static bool operator ==(PpClubBandPalette a, PpClubBandPalette b) => a.Equals(b);
            public static bool operator !=(PpClubBandPalette a, PpClubBandPalette b) => !a.Equals(b);
        }

        private Texture2D _ppRingEmptyTex, _ppCrestPlateTex, _ppAmberLineTex, _ppGrpLineTex, _ppBallTex;
        private readonly (PpClubBandPalette Palette, Texture2D Gradient, Texture2D Plate)[] _ppBands =
            new (PpClubBandPalette, Texture2D, Texture2D)[2];

        private string _ppCrestMatchKey;
        private byte _ppCrestTriedMask;
        private readonly int[] _ppCrestBgPacked = { -1, -1 };
        private readonly Texture2D[] _ppCrestTex = new Texture2D[2]; // 0 = home, 1 = away
        private int _ppAppliedCrestSlot = -1;
        private Task<(string Key, (int Slot, int Packed, ArtworkPixels Pix)[] Items)> _ppCrestTask;

        private bool _ppBroken, _ppVisible, _ppKickedOff;
        private int _ppErrCount;
        private string _ppHomeRaw, _ppAwayRaw, _ppKeyHome, _ppKeyAway, _ppKeyCached, _ppErrMatch, _ppFreshState;
        private PpClubBandPalette _ppAppliedBandPal;
        private DateTime _ppNextData = DateTime.MinValue, _ppLogAt = DateTime.MinValue, _ppRetryAt = DateTime.MinValue, _ppDiagAt = DateTime.MinValue;

        private long _ppTicks, _ppTicksMax, _ppFrames, _ppUpdates, _ppShownFrames;
        private double _ppCreateMs = -1;

        private void ReadPpCols()
        {
            string csv = InFmCfg.HasJson ? InFmCfg.GetStr("pp", "cols", null) : null;
            if (csv == null)
            {
                _ppColPos = _ppColGoal = _ppColAst = _ppColRt = _ppColCard = true;
                _ppColCond = !InFmCfg.HasJson || InFmCfg.GetBool("pp", "cond", true);
                _ppColBody = InFmExtraOn("ppbody");
                _ppColInj = InFmExtraOn("ppinj");
                return;
            }
            bool Has(string k) => ("," + csv + ",").IndexOf("," + k + ",", StringComparison.OrdinalIgnoreCase) >= 0;
            _ppColPos = Has("pos"); _ppColGoal = Has("goal"); _ppColAst = Has("ast");
            _ppColCond = Has("cond"); _ppColBody = Has("body"); _ppColRt = Has("rt");
            _ppColCard = Has("card"); _ppColInj = Has("inj");
        }

        private static byte PpBodyTone(string t)
        {
            if (string.IsNullOrEmpty(t)) return 0;
            static bool Any(string s, params string[] ks) { foreach (var k in ks) if (s.IndexOf(k, StringComparison.OrdinalIgnoreCase) >= 0) return true; return false; }
            if (Any(t, "부진", "나쁨", "좋지 않", "형편", "poor", "bad", "awful", "불만", "불안", "화남", "화가", "분노", "짜증", "실망", "위축", "긴장", "겁", "unhappy", "nervous", "angry", "frustrat", "annoy", "anxious", "subdued")) return 3;
            if (Any(t, "좋음", "훌륭", "뛰어", "good", "excellent", "great", "의욕", "자신", "좋아", "집중", "침착", "당당", "기뻐", "만족", "motivat", "confident", "focus", "happy", "calm", "delight")) return 1;
            if (Any(t, "지쳐", "피곤", "답답", "힘들", "무기력", "tired", "fatigu", "jaded", "listless")) return 2;
            return 0;
        }

        private static string PpBodyShort(string t, byte tone) =>
            string.IsNullOrEmpty(t) ? "" : tone == 2 ? (t.Length <= 3 ? t : "지침") : tone == 3 ? (t.Length <= 3 ? t : "부진") : "";

        private void TickInFmPp()
        {
            var now = DateTime.UtcNow;
            if (!_ppOn) { if (_ppObject != null) HideInFmPp("off"); return; }
            if (!CanRunInFmPiece("pp", now, ref _ppBroken, ref _ppErrMatch, ref _ppErrCount, ref _ppRetryAt)) return;

            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _ppFrames++;
                var card = LiveMatch.CardNow;
                if (card == null)
                {
                    // A card may disappear during the HT screen. Keep the hidden pool through that gap.
                    if (_ppObject != null)
                    {
                        SetPpVisible(false);
                        _ppNextData = default;
                        if (LiveMatch.FullTimeNow == null) return;
                        HideInFmPp("full time");
                    }
                    _ppHomeRaw = _ppAwayRaw = _ppKeyHome = _ppKeyAway = _ppKeyCached = null;
                    _ppKickedOff = false;
                    return;
                }

                var raw = card.Value;
                if (raw.Home != _ppKeyHome || raw.Away != _ppKeyAway || _ppKeyCached == null)
                {
                    _ppKeyHome = raw.Home; _ppKeyAway = raw.Away;
                    _ppKeyCached = (raw.Home ?? "") + "|" + (raw.Away ?? "");
                    _ppKickedOff = false;
                    _ppShowOpp = false;
                    _ppNextData = default;
                }

                if (!_ppKickedOff)
                {
                    if (!IsPreKick(LiveMatch.BoardClock(raw.Min, now, false))) _ppKickedOff = true;
                }
                else if (IsPreKick(raw.Min) && IsPreKick(LiveMatch.BoardClock(raw.Min, now, false)))
                {
                    _ppKickedOff = false;
                }

                if (_open || IsHalfTimePeriod(raw.Period) || IsFullTimePeriod(raw.Period) || !_ppKickedOff)
                {
                    SetPpVisible(false);
                    // pp-prebuild-v1 (PC kit-00100b28: first build 71 ms right at kick-off): build the board, hidden, before kick-off
                    if (!_ppKickedOff && !_open && (_ppObject == null || _ppSteps != null) && !_mvPp.IsClosed(_ppKeyCached)) EnqueueBuild("pp", _ppBuildAction ??= BuildInFmPp, true);
                    return;
                }

                string ppKey = _ppKeyCached;
                { int mm = 0; foreach (char ch in raw.Min ?? "") { if (ch < '0' || ch > '9') break; mm = mm * 10 + (ch - '0'); } if (mm >= 3) try { ProbeFmBottom(ppKey); } catch (Exception) { } }
                if (_mvPp.IsClosed(ppKey)) { SetPpVisible(false); return; }

                bool wantThin = _uiThin && !_moveBroken;
                bool want720 = PpPanelScale() < 0.74f;
                if (_ppObject != null && (_ppBuiltThin != wantThin || _ppBuilt720 != want720))
                    HideInFmPp("scale/thin switch");
                if (_ppObject == null || _ppSteps != null)
                {
                    EnqueueBuild("pp", _ppBuildAction ??= BuildInFmPp, true); return;
                }

                _mvPp.Tick(this, ppKey, _ppVisible, () => SetPpVisible(false));
                TickInFmPpBench();

                var c = HoldForSpoiler(now, raw);
                bool spoilerHeld = c.Hs != raw.Hs || c.As != raw.As;

                if (now >= _ppNextData)
                {
                    _ppNextData = now.AddMilliseconds(1000);
                    c.Min = LiveMatch.BoardClock(raw.Min, now, true);
                    _ppFreshState = LiveMatch.RequestFreshPlayers(now);
                    RefreshInFmPpData(now, c, spoilerHeld);
                }
                if (_ppVisible) _ppShownFrames++;
            }
            catch (Exception e)
            {
                OnInFmPieceError("pp", e, now, ref _ppBroken, ref _ppErrMatch, ref _ppErrCount, ref _ppRetryAt);
                HideInFmPp("error");
            }
            finally
            {
                try
                {
                    long spent = Stopwatch.GetTimestamp() - t0;
                    if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.Pp, spent);
                    _ppTicks += spent;
                    if (spent > _ppTicksMax) _ppTicksMax = spent;
                    LogInFmPpMinute(now);
                }
                catch (Exception) { }
            }
        }

        private void RefreshInFmPpData(
            DateTime now,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c,
            bool spoilerHeld)
        {
            using var timer = TimeHitch("pp", nameof(RefreshInFmPpData));
            if (c.Home != _ppHomeRaw || c.Away != _ppAwayRaw)
            {
                _ppHomeRaw = c.Home; _ppAwayRaw = c.Away;
                ClearPpMatchTextures();
            }

            var det = LiveMatch.MatchNow;
            bool viewHome = _ppShowOpp ? !c.MineHome : c.MineHome;
            bool viewOurs = !_ppShowOpp;

            int total = viewOurs ? LiveMatch.CopyOurMen(_ppBuf) : CopyPpSideMen(det, viewHome, _ppBuf);
            if (total <= 0 && !viewOurs)
            {
                _ppShowOpp = false; viewHome = c.MineHome; viewOurs = true;
                total = LiveMatch.CopyOurMen(_ppBuf);
            }
            if (total <= 0) { SetPpVisible(false); return; }

            if (now >= _ppDiagAt)
            {
                _ppDiagAt = now.AddSeconds(60);
                try { Plugin.L.LogInfo("[pp-diag] board min " + c.Min + " · side " + (viewOurs ? "ours" : "opp") + " · flags " + (LiveHub.Flags ?? "-") + " · " + _ppBuf[0].Name + " cond " + _ppBuf[0].Cond + " rt " + _ppBuf[0].Rating.ToString("0.0", CultureInfo.InvariantCulture) + " · " + (total > 3 ? _ppBuf[3].Name + " cond " + _ppBuf[3].Cond : "") + " · fresh " + _ppFreshState); } catch (Exception) { }
            }

            PpClubBandPalette bandPal = ResolvePpClubBandPalette(det, viewHome, viewOurs);
            if (bandPal != _ppAppliedBandPal)
            {
                _ppAppliedBandPal = bandPal;
                ApplyPpHeaderBandPalette(bandPal, viewOurs);
            }

            // Async club crest decode & slot binding
            string crestMk = (c.Home ?? "") + "|" + (c.Away ?? "") + "|" + (det?.date ?? "");
            if (_ppCrestMatchKey != null && _ppCrestMatchKey != crestMk) ClearPpMatchTextures();
            _ppCrestMatchKey = crestMk;
            PumpPpCrestDecode(crestMk, det, c.Home, c.Away, c.MineHome);

            string viewedClubRaw = viewHome ? c.Home : c.Away;
            string otherClubRaw = viewHome ? c.Away : c.Home;
            int crestSlot = viewHome ? 0 : 1;
            ApplyPpCrestVisual(crestSlot, viewedClubRaw);

            SetPpText(_ppHeaderClub, ref _ppHeaderClubCache, "PLAYER RATINGS");
            string crestCode = Short3Club(viewedClubRaw);
            if (_ppCrestIni != null && _ppCrestIniCache != crestCode)
            {
                SetPpText(_ppCrestIni, ref _ppCrestIniCache, crestCode);
                float cFs = PpIsHangul(crestCode) && crestCode.Length >= 3
                    ? PpFs(12.5f, _ppBuilt720, 12f / PpPanelScale())
                    : PpFs(15f, _ppBuilt720, 12f / PpPanelScale());
                _ppCrestIni.style.fontSize = new StyleLength(cFs);
            }

            bool showScore = !spoilerHeld && !string.IsNullOrWhiteSpace(c.Hs) && !string.IsNullOrWhiteSpace(c.As);
            string scTxt = showScore ? (c.Hs.Trim() + " – " + c.As.Trim()) : "·";
            SetPpText(_ppScoreLbl, ref _ppScoreCache, scTxt);

            string vsTxt = "vs " + ShortClub(otherClubRaw);
            SetPpText(_ppVsLbl, ref _ppVsCache, vsTxt);

            string mn = FormatMinute(c.Min) ?? "";
            if (mn != _ppMinCache)
            {
                var mw = mn.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
                if (_ppMinPill.style.display != mw) _ppMinPill.style.display = new StyleEnum<DisplayStyle>(mw);
            }
            SetPpText(_ppMinPill, ref _ppMinCache, mn);

            // The eleven active slots are reused. Outgoing players have their own summary in the bench.
            int count = 0;
            PpWebOrder(total, PpMaxRows, ref count);

            bool sortByRat = InFmCfg.HasJson && InFmCfg.GetStr("pp", "sort", "pos") == "rat";
            for (int r = 0; r < count; r++)
            {
                int idx = _ppOrder[r];
                var p = _ppBuf[idx];
                string posCode = PpResolvePos(idx, p);
                _ppLineGrp[r] = PpLineGroupOf(posCode, r == 0 ? (byte)0 : _ppLineGrp[r - 1]);
            }

            if (sortByRat)
            {
                for (int i = 1; i < count; i++)
                {
                    int cur = _ppOrder[i]; byte cg = _ppLineGrp[i]; int j = i - 1;
                    while (j >= 0 && (_ppBuf[_ppOrder[j]].SubbedOff == _ppBuf[cur].SubbedOff) && _ppBuf[_ppOrder[j]].Rating < _ppBuf[cur].Rating)
                    {
                        _ppOrder[j + 1] = _ppOrder[j]; _ppLineGrp[j + 1] = _ppLineGrp[j]; j--;
                    }
                    _ppOrder[j + 1] = cur; _ppLineGrp[j + 1] = cg;
                }
            }
            else
            {
                for (int i = 1; i < count; i++)
                {
                    int cur = _ppOrder[i]; byte cg = _ppLineGrp[i]; int j = i - 1;
                    while (j >= 0 && !_ppBuf[_ppOrder[j]].SubbedOff && (_ppBuf[cur].SubbedOff ? false : _ppLineGrp[j] > cg))
                    {
                        _ppOrder[j + 1] = _ppOrder[j]; _ppLineGrp[j + 1] = _ppLineGrp[j]; j--;
                    }
                    _ppOrder[j + 1] = cur; _ppLineGrp[j + 1] = cg;
                }
            }

            bool warnOn = InFmExtraOn("ppwarn");
            _ppBlink = !_ppBlink;
            bool boardFolded = _mvPp.Folded;
            byte prevGrp = 255;

            for (int r = 0; r < PpMaxRows; r++)
            {
                bool show = r < count && !boardFolded;
                bool showGrp = show && !sortByRat && _ppLineGrp[r] != prevGrp;
                if (show) prevGrp = _ppLineGrp[r];
                byte display = !show ? (byte)0 : showGrp ? (byte)2 : (byte)1;
                if (_ppDisplay[r] != display)
                {
                    _ppRows[r].style.display = new StyleEnum<DisplayStyle>(show ? DisplayStyle.Flex : DisplayStyle.None);
                    _ppGrpRows[r].style.display = new StyleEnum<DisplayStyle>(showGrp ? DisplayStyle.Flex : DisplayStyle.None);
                    _ppDisplay[r] = display;
                }
                if (!show) continue;
                if (showGrp) SetPpText(_ppGrpLbls[r], ref _ppGrpCache[r], PpGroupTitle(_ppLineGrp[r]));

                int bufIdx = _ppOrder[r];
                var p = _ppBuf[bufIdx];
                int onMin = p.On > 0 ? p.On : (bufIdx >= 11 ? p.Mt : 0);
                string pos = _ppColPos ? PpResolvePos(bufIdx, p) : null;
                string dispName = PpName(p.Name);
                bool blink = warnOn && !p.SubbedOff && (p.Yellow || (p.Cond > 0 && p.Cond < 55)) && _ppBlink;
                var key = new PpRowKey(p.Name, dispName, pos, p.Body, spoilerHeld ? 0 : p.Goals,
                    spoilerHeld ? 0 : p.Assists, onMin, p.Off, p.Cond, p.Rating, p.SubbedOff, p.Red, p.Yellow,
                    p.Injured, warnOn, blink);
                if (_ppRowKeys[r] == key) continue;
                if (_ppRowKeys[r]?.Warn != warnOn) _ppCardState[r] = 255;
                _ppRowKeys[r] = key;
                if (_ppColPos) SetPpText(_ppNo[r], ref _ppNoCache[r], pos);
                SetPpText(_ppName[r], ref _ppNameCache[r], dispName);

                // Goals (non-glyph ball + optional count) & Assists ('A' + optional count) immediately after name
                int gVal = spoilerHeld ? 0 : (_ppColGoal ? p.Goals : 0);
                int aVal = spoilerHeld ? 0 : (_ppColAst ? p.Assists : 0);
                if (gVal != _ppGoalsCache[r])
                {
                    _ppGoalsCache[r] = gVal;
                    _ppGoalWrap[r].style.display = new StyleEnum<DisplayStyle>(gVal > 0 ? DisplayStyle.Flex : DisplayStyle.None);
                    if (gVal > 0)
                    {
                        string gc = gVal > 1 ? ScoreText(gVal) : "";
                        SetPpText(_ppGoalCnt[r], ref _ppGoalCntCache[r], gc);
                        _ppGoalCnt[r].style.display = new StyleEnum<DisplayStyle>(gc.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None);
                    }
                }
                if (aVal != _ppAssistsCache[r])
                {
                    _ppAssistsCache[r] = aVal;
                    string ac = aVal <= 0 ? "" : aVal == 1 ? "A" : "A" + ScoreText(aVal);
                    SetPpText(_ppAstLbl[r], ref _ppAstCache[r], ac);
                    _ppAstLbl[r].style.display = new StyleEnum<DisplayStyle>(ac.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None);
                }

                // Card bar (yellow / red, 7x10 px @ 1080p)
                byte cardState = !_ppColCard ? (byte)0 : p.Red ? (byte)2 : p.Yellow ? (byte)1 : (byte)0;
                if (cardState != _ppCardState[r])
                {
                    _ppCardState[r] = cardState;
                    _ppCardMark[r].style.display = new StyleEnum<DisplayStyle>(cardState > 0 ? DisplayStyle.Flex : DisplayStyle.None);
                    if (cardState > 0) _ppCardMark[r].style.backgroundColor = new StyleColor(cardState == 2 ? PpCardRed : PpCardYellow);
                    bool edgeOn = warnOn && cardState == 1;
                    _ppCardMark[r].style.borderTopWidth = _ppCardMark[r].style.borderBottomWidth = _ppCardMark[r].style.borderLeftWidth = _ppCardMark[r].style.borderRightWidth = new StyleFloat(edgeOn ? 1.5f : 0f);
                    if (edgeOn) _ppCardMark[r].style.borderTopColor = _ppCardMark[r].style.borderBottomColor = _ppCardMark[r].style.borderLeftColor = _ppCardMark[r].style.borderRightColor = new StyleColor(PpCardRed);
                    if (!edgeOn) _ppCardMark[r].style.opacity = new StyleFloat(1f);
                }
                if (warnOn && cardState == 1 && !p.SubbedOff) _ppCardMark[r].style.opacity = new StyleFloat(_ppBlink ? 1f : 0.35f);

                // Injury orange '+' chip (non-glyph cross)
                bool inj = _ppColInj && p.Injured && !p.SubbedOff;
                if (inj != _ppInjState[r])
                {
                    _ppInjState[r] = inj;
                    _ppInjChip[r].style.display = new StyleEnum<DisplayStyle>(inj ? DisplayStyle.Flex : DisplayStyle.None);
                }

                // Substitution chip (non-glyph arrow + minute)
                byte subDir = p.Off > 0 || p.SubbedOff ? (byte)2 : onMin > 0 ? (byte)1 : (byte)0;
                string subMinTxt = subDir == 2 ? (p.Off > 0 ? ScoreText(p.Off) + "′" : "") : subDir == 1 ? (ScoreText(onMin) + "′") : "";
                if (subDir != _ppSubDirCache[r])
                {
                    _ppSubDirCache[r] = subDir;
                    _ppSubChip[r].style.display = new StyleEnum<DisplayStyle>(subDir > 0 ? DisplayStyle.Flex : DisplayStyle.None);
                    if (subDir > 0)
                    {
                        bool isUp = subDir == 1;
                        _ppSubChip[r].style.backgroundColor = new StyleColor(isUp ? PpSubInBg : PpSubOffBg);
                        _ppSubLbl[r].style.color = new StyleColor(isUp ? PpSubInFg : PpSubOffFg);
                        _ppSubArrowUp[r].style.display = new StyleEnum<DisplayStyle>(isUp ? DisplayStyle.Flex : DisplayStyle.None);
                        _ppSubArrowDn[r].style.display = new StyleEnum<DisplayStyle>(isUp ? DisplayStyle.None : DisplayStyle.Flex);
                    }
                }
                if (subDir > 0) SetPpText(_ppSubLbl[r], ref _ppSubCache[r], subMinTxt);

                // Bad condition word (only shown when tired/bad)
                if (_ppColBody)
                {
                    if (!string.Equals(_ppBodyRaw[r], p.Body, StringComparison.Ordinal) || _ppBodyTier[r] == 255)
                    {
                        _ppBodyRaw[r] = p.Body;
                        byte bt = PpBodyTone(p.Body);
                        _ppBodyTier[r] = bt;
                        string badWord = (bt == 2 || bt == 3) ? PpBodyShort(p.Body, bt) : "";
                        SetPpText(_ppBodyBad[r], ref _ppBodyCache[r], badWord);
                        var bwDisp = badWord.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
                        if (_ppBodyBad[r].style.display != bwDisp) _ppBodyBad[r].style.display = new StyleEnum<DisplayStyle>(bwDisp);
                    }
                }

                // 22 px pp-ring-num-v1 fitness ring + centered number inside
                if (_ppColCond)
                {
                    ApplyPpFitnessRing(_ppCondRing[r], ref _ppRingKey[r], p.Cond);
                    SetPpText(_ppCond[r], ref _ppCondCache[r], p.Cond > 0 ? ScoreText(Math.Min(100, p.Cond)) : "–");
                    bool lowBlink = warnOn && p.Cond > 0 && p.Cond < 55 && !p.SubbedOff;
                    byte cTone = lowBlink ? (byte)(_ppBlink ? 3 : 2) : (byte)1;
                    if (cTone != _ppCondTier[r])
                    {
                        _ppCondTier[r] = cTone;
                        _ppCond[r].style.color = new StyleColor(cTone == 3 ? PpCardRed : cTone == 2 ? PpOrangeRed : PpFitNumCol);
                    }
                }

                // 34 px wide Rating Colour Chip (초록 >=7.5 · 짙은 초록 >=7.0 · 회색 >=6.5 · 빨강 <6.5)
                if (_ppColRt)
                {
                    SetPpText(_ppRating[r], ref _ppRatingCache[r], p.Rating > 0f ? p.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "–");
                    byte rtTier = PpChipRatingTier(p.Rating);
                    if (rtTier != _ppRatingTier[r])
                    {
                        _ppRatingTier[r] = rtTier;
                        if (rtTier > 0)
                        {
                            _ppRatingWrap[r].style.backgroundColor = new StyleColor(PpChipRatingBg(rtTier));
                            _ppRating[r].style.color = new StyleColor(Color.white);
                        }
                        else
                        {
                            _ppRatingWrap[r].style.backgroundColor = new StyleColor(Color.clear);
                            _ppRating[r].style.color = new StyleColor(PpGrpCol);
                        }
                    }
                }

                if (p.SubbedOff != _ppDimState[r])
                {
                    _ppDimState[r] = p.SubbedOff;
                    _ppRows[r].style.opacity = new StyleFloat(p.SubbedOff ? 0.48f : 1f);
                }
            }

            bool showMore = !boardFolded && total > count;
            var moreWant = showMore ? DisplayStyle.Flex : DisplayStyle.None;
            if (_ppMoreRow.style.display != moreWant) _ppMoreRow.style.display = new StyleEnum<DisplayStyle>(moreWant);
            if (showMore) SetPpText(_ppMoreLbl, ref _ppMoreCache, "…  +" + ScoreText(total - count) + "명");

            // Update bench chips, subbed-off summary rows, and opponent toggle strip
            RefreshInFmPpBench(det, total, viewHome, viewOurs, c.MineHome ? c.Away : c.Home, c.MineHome ? c.Home : c.Away);

            SetPpVisible(true);
        }

        private IEnumerator<(string Piece, string Op)> _ppSteps;
        private Action _ppBuildAction;

        private void BuildInFmPp()
        {
            try
            {
                if (_ppObject == null && !PrepareInFmDocument("pp")) return;
                if (_ppSteps == null)
                {
                    _ppCreateMs = 0d;
                    _ppSteps = BuildInFmPpSteps().GetEnumerator();
                }
                if (BuildSlice(ref _ppSteps, "pp", nameof(BuildInFmPp), ref _ppCreateMs))
                    Plugin.L.LogInfo($"In-FM pp (lab): built hidden in {_ppCreateMs:0.0} ms across queue turns.");
            }
            catch (Exception e)
            {
                OnInFmPieceError("pp", e, DateTime.UtcNow, ref _ppBroken, ref _ppErrMatch, ref _ppErrCount, ref _ppRetryAt);
                HideInFmPp("error");
            }
        }

        private IEnumerable<(string Piece, string Op)> BuildInFmPpSteps()
        {
            var (host, root, _) = CreateDocument(OwnName + "InFmPp", 2.01f, out var own);
            _ppObject = host; _ppSettings = own;
            root.pickingMode = PickingMode.Ignore;

            ReadPpCols();
            bool is720 = _ppBuilt720 = PpPanelScale() < 0.74f;
            _ppBuiltThin = _uiThin && !_moveBroken;
            float tk = InFmTextK();
            float minFs = 12f / PpPanelScale();
            yield return ("pp", "CreateDocument");

            foreach (var step in BakePpUiTextureSteps()) yield return step;
            for (int r = 0; r < PpMaxRows; r++) { _ppFaceImg[r] = null; _ppFaceIni[r] = null; _ppFaceHas[r] = false; _ppFaceName[r] = null; }

            var look = _igLook;
            var initDet = LiveMatch.MatchNow;
            _ppAppliedBandPal = ResolvePpClubBandPalette(initDet, initDet?.mineHome ?? true, true);

            _ppBoard = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppBoard.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _ppBoard.style.position = new StyleEnum<Position>(Position.Absolute);
            _ppBoard.style.right = new StyleLength(PpRightX);
            _ppBoard.style.top = new StyleLength(PpTopY);
            _ppBoard.style.width = new StyleLength(PpWidthNow * InFmCfg.ScaleFactor("pp"));
            _ppBoard.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            _ppBoard.style.backgroundColor = new StyleColor(CfgBg(PpBgTop, "pp"));
            _ppBoard.style.borderTopWidth = _ppBoard.style.borderRightWidth = _ppBoard.style.borderBottomWidth = _ppBoard.style.borderLeftWidth = new StyleFloat(1f);
            _ppBoard.style.borderTopColor = _ppBoard.style.borderRightColor = _ppBoard.style.borderBottomColor = _ppBoard.style.borderLeftColor = new StyleColor(PpBorderCol);
            if (_clip) _ppBoard.style.overflow = _hidden;
            Round(_ppBoard, PpPx(7f));
            root.Add(_ppBoard);
            yield return ("pp", "BuildBoard");

            // 1. Unified 44 px Header Band (twin of substitution window A)
            float hdH = is720 ? Mathf.Max(PpPx(44f), minFs * 2.90f) : PpPx(44f);
            float crestW = Mathf.Round(hdH * (46f / 44f));

            _ppHeaderBand = new VisualElement { pickingMode = PickingMode.Position };
            _ppHeaderBand.style.position = new StyleEnum<Position>(Position.Relative);
            _ppHeaderBand.style.height = new StyleLength(hdH);
            _ppHeaderBand.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppHeaderBand.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ppHeaderBand.style.paddingRight = new StyleLength(PpPx(8f));

            // Slanted 46x44 crest plate
            _ppCrestBox = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppCrestBox.style.position = new StyleEnum<Position>(Position.Relative);
            _ppCrestBox.style.width = new StyleLength(crestW);
            _ppCrestBox.style.height = new StyleLength(hdH);
            _ppCrestBox.style.marginRight = new StyleLength(PpPx(10f));
            _ppCrestBox.style.flexShrink = new StyleFloat(0f);
            _ppCrestBox.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => _ppCrestBox.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            if (_ppCrestPlateTex != null) SetPicture(_ppCrestBox, _ppCrestPlateTex);
            else _ppCrestBox.style.backgroundColor = new StyleColor(PpAmber);

            _ppCrestImg = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppCrestImg.style.position = new StyleEnum<Position>(Position.Absolute);
            _ppCrestImg.style.left = _ppCrestImg.style.top = _ppCrestImg.style.right = _ppCrestImg.style.bottom = new StyleLength(0f);
            _ppCrestImg.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _ppCrestIni = GoalLabel("Y", PpFs(15f, is720, minFs), PpCrestInk, bold: true);
            _ppCrestIni.style.paddingRight = new StyleLength(PpPx(3f));
            Try(() => _ppCrestIni.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            _ppCrestBox.Add(_ppCrestImg);
            _ppCrestBox.Add(_ppCrestIni);
            yield return ("pp", "BuildCrest");

            // 'PLAYER RATINGS' / '선수 기록' title stack
            var ttCol = new VisualElement { pickingMode = PickingMode.Ignore };
            ttCol.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            ttCol.style.flexShrink = new StyleFloat(1f);
            Try(() => ttCol.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            _ppHeaderClub = GoalLabel("PLAYER RATINGS", PpFs(9f, is720, minFs), _ppAppliedBandPal.Kicker, bold: true);
            Try(() => _ppHeaderClub.style.letterSpacing = new StyleLength(new Length(PpPx(is720 ? 0.6f : 1.98f), LengthUnit.Pixel)));
            _ppHeaderTitle = GoalLabel("선수 기록", PpFs(16f, is720, minFs), PpTextCol, bold: true);
            ttCol.Add(_ppHeaderClub);
            ttCol.Add(_ppHeaderTitle);

            var hdSpacer = new VisualElement { pickingMode = PickingMode.Ignore };
            hdSpacer.style.flexGrow = new StyleFloat(1f);

            // Right score ('1 – 0') + 'vs 상대' stack
            var scCol = new VisualElement { pickingMode = PickingMode.Ignore };
            scCol.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            scCol.style.alignItems = new StyleEnum<Align>(Align.FlexEnd);
            scCol.style.flexShrink = new StyleFloat(0f);
            Try(() => scCol.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            _ppScoreLbl = GoalLabel("·", PpFs(17f, is720, minFs), PpTextCol, bold: true);
            Try(() => _ppScoreLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
            _ppVsLbl = GoalLabel("", PpFs(10f, is720, minFs), _ppAppliedBandPal.Kicker, bold: true);
            Try(() => _ppVsLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
            scCol.Add(_ppScoreLbl);
            scCol.Add(_ppVsLbl);

            // Gold minute pill ('63′')
            _ppMinPill = GoalLabel("", PpFs(12f, is720, minFs), PpAmberInk, bold: true);
            _ppMinPill.style.backgroundColor = new StyleColor(PpAmber);
            Round(_ppMinPill, PpPx(3f));
            Pad(_ppMinPill, PpPx(6f), PpPx(2f));
            _ppMinPill.style.marginLeft = new StyleLength(PpPx(8f));
            _ppMinPill.style.flexShrink = new StyleFloat(0f);
            _ppMinPill.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            Try(() => _ppMinPill.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));

            // Bottom 2 px fading gold line
            _ppHeaderLine = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppHeaderLine.style.position = new StyleEnum<Position>(Position.Absolute);
            _ppHeaderLine.style.left = _ppHeaderLine.style.right = _ppHeaderLine.style.bottom = new StyleLength(0f);
            _ppHeaderLine.style.height = new StyleLength(PpPx(2f));
            if (_ppAmberLineTex != null) SetPicture(_ppHeaderLine, _ppAmberLineTex);
            else _ppHeaderLine.style.backgroundColor = new StyleColor(PpAmber);

            _ppHeaderBand.Add(_ppCrestBox);
            _ppHeaderBand.Add(ttCol);
            _ppHeaderBand.Add(hdSpacer);
            _ppHeaderBand.Add(scCol);
            _ppHeaderBand.Add(_ppMinPill);
            yield return ("pp", "BuildHeader");

            _ppBodyWrap = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppBodyWrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);

            Action<bool> onPpFold = f =>
            {
                if (_ppBodyWrap != null) _ppBodyWrap.style.display = new StyleEnum<DisplayStyle>(f ? DisplayStyle.None : DisplayStyle.Flex);
                if (!f) _ppNextData = DateTime.MinValue;
            };

            int beforeAttach = _ppHeaderBand.childCount;
            _mvPp.AttachHeader(this, _ppHeaderBand, _ppBoard, _ppBoard, look, true, PpRightX, PpTopY, PpWidthNow, onPpFold);
            // Style inline 20x20 – / × header buttons matching substitution window .bt
            if (_ppHeaderBand.childCount >= beforeAttach + 2)
            {
                float btSz = is720 ? Mathf.Max(PpPx(20f), minFs + 4f) : PpPx(20f);
                float btFs = PpFs(12f, is720, minFs);
                StylePpHeaderBtn(_ppHeaderBand.ElementAt(beforeAttach), btSz, btFs);
                StylePpHeaderBtn(_ppHeaderBand.ElementAt(beforeAttach + 1), btSz, btFs);
            }
            _ppHeaderBand.Add(_ppHeaderLine);
            ApplyPpHeaderBandPalette(_ppAppliedBandPal, true);
            _ppBoard.Add(_ppHeaderBand);
            _ppBoard.Add(_ppBodyWrap);
            yield return ("pp", "BuildBand");
            if (initDet != null)
            {
                CachePpBand(ResolvePpClubBandPalette(initDet, !initDet.mineHome, false), false);
                yield return ("pp", "BuildOpponentBand");
            }

            // 2. Column titles ('체력 · 평점', pp-colhead-v1 restyled to align over 22 px ring and 34 px rating chip)
            float ringSz = is720 ? Mathf.Max(PpPx(22f), minFs * 1.95f) : PpPx(22f);
            float rowH = is720 ? Mathf.Max(PpPx(26f), ringSz + 2.5f) : PpPx(26f);
            float posW = is720 ? Mathf.Max(PpPx(30f), minFs * 2.55f) : PpPx(30f);
            float rtW = is720 ? Mathf.Max(PpPx(34f), minFs * 2.35f) : PpPx(34f);
            float rtH = is720 ? Mathf.Max(PpPx(19f), minFs + 4f) : PpPx(19f);
            float colGap = PpPx(10f);

            if (_ppColCond || _ppColRt)
            {
                var hdr = new VisualElement { pickingMode = PickingMode.Ignore };
                hdr.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                hdr.style.alignItems = new StyleEnum<Align>(Align.Center);
                hdr.style.paddingLeft = hdr.style.paddingRight = new StyleLength(PpPx(12f));
                hdr.style.paddingTop = new StyleLength(PpPx(6f));
                var hsp = new VisualElement { pickingMode = PickingMode.Ignore };
                hsp.style.flexGrow = new StyleFloat(1f);
                hdr.Add(hsp);

                float chFs = PpFs(9.5f, is720, minFs);
                if (_ppColCond)
                {
                    float fitHdrW = Mathf.Max(ringSz, PpPx(26f));
                    float extraHalf = (fitHdrW - ringSz) * 0.5f;
                    var hc = GoalLabel("체력", chFs, PpGrpCol, bold: true);
                    hc.style.width = new StyleLength(fitHdrW);
                    hc.style.marginRight = new StyleLength(_ppColRt ? Mathf.Max(2f, colGap - extraHalf) : 0f);
                    hc.style.flexShrink = new StyleFloat(0f);
                    Try(() => hc.style.letterSpacing = new StyleLength(new Length(PpPx(0.76f), LengthUnit.Pixel)));
                    Try(() => hc.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                    hdr.Add(hc);
                }
                if (_ppColRt)
                {
                    var hr = GoalLabel("평점", chFs, PpGrpCol, bold: true);
                    hr.style.width = new StyleLength(rtW);
                    hr.style.flexShrink = new StyleFloat(0f);
                    Try(() => hr.style.letterSpacing = new StyleLength(new Length(PpPx(0.76f), LengthUnit.Pixel)));
                    Try(() => hr.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                    hdr.Add(hr);
                }
                _ppBodyWrap.Add(hdr);
            }
            yield return ("pp", "BuildColumns");

            // 3 & 4. Gold Line Group Headings ('골키퍼 / 수비 / 미드필드 / 공격') + 26 px Player Rows
            float ringInnerInset = PpPx(2.5f);
            float ringInnerD = Mathf.Max(4f, ringSz - ringInnerInset * 2f);

            for (int r = 0; r < PpMaxRows; r++)
            {
                var grp = _ppGrpRows[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                grp.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                grp.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                grp.style.alignItems = new StyleEnum<Align>(Align.Center);
                grp.style.marginLeft = grp.style.marginRight = new StyleLength(PpPx(10f));
                grp.style.marginTop = new StyleLength(PpPx(2f));
                grp.style.marginBottom = new StyleLength(PpPx(1f));
                grp.style.paddingLeft = grp.style.paddingRight = new StyleLength(PpPx(2f));
                grp.style.paddingTop = new StyleLength(PpPx(5f));
                grp.style.paddingBottom = new StyleLength(PpPx(2f));

                var gl = _ppGrpLbls[r] = GoalLabel("", PpFs(9.5f, is720, minFs), PpAmber, bold: true);
                gl.style.marginRight = new StyleLength(PpPx(8f));
                gl.style.flexShrink = new StyleFloat(0f);
                Try(() => gl.style.letterSpacing = new StyleLength(new Length(PpPx(1.52f), LengthUnit.Pixel)));

                var gRule = new VisualElement { pickingMode = PickingMode.Ignore };
                gRule.style.flexGrow = new StyleFloat(1f);
                gRule.style.height = new StyleLength(Mathf.Max(1f, PpPx(1f)));
                if (_ppGrpLineTex != null) SetPicture(gRule, _ppGrpLineTex);
                else gRule.style.backgroundColor = new StyleColor(new Color(0.165f, 0.176f, 0.204f, 0.7f));
                grp.Add(gl);
                grp.Add(gRule);
                _ppBodyWrap.Add(grp);
                _ppGrpCache[r] = null;
                yield return ("pp", "BuildGroup");

                // 26 px player row
                var row = _ppRows[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                row.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                row.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                row.style.alignItems = new StyleEnum<Align>(Align.Center);
                row.style.height = new StyleLength(rowH);
                row.style.paddingLeft = row.style.paddingRight = new StyleLength(PpPx(12f));

                _ppNo[r] = GoalLabel("", PpFs(9.5f, is720, minFs), PpPosCol, bold: true);
                _ppNo[r].style.width = new StyleLength(posW);
                _ppNo[r].style.marginRight = new StyleLength(colGap);
                _ppNo[r].style.flexShrink = new StyleFloat(0f);
                if (!_ppColPos) _ppNo[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                _ppName[r] = GoalLabel("", PpFs(13f, is720, minFs), PpTextCol, bold: true);
                _ppName[r].style.flexShrink = new StyleFloat(1f);
                Try(() => _ppName[r].style.overflow = new StyleEnum<Overflow>(Overflow.Visible));

                // Event marks immediately after name (gap 5 px): ball(+count), assist, card, injury, sub, bad-body
                var gWrap = _ppGoalWrap[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                gWrap.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                gWrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                gWrap.style.alignItems = new StyleEnum<Align>(Align.Center);
                gWrap.style.marginLeft = new StyleLength(PpPx(5f));
                gWrap.style.flexShrink = new StyleFloat(0f);
                var ball = _ppGoalBall[r] = MakePpBallIcon(PpPx(11.5f));
                _ppGoalCnt[r] = GoalLabel("", PpFs(10.5f, is720, minFs), PpAmber, bold: true);
                _ppGoalCnt[r].style.marginLeft = new StyleLength(PpPx(1.5f));
                _ppGoalCnt[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                gWrap.Add(ball);
                gWrap.Add(_ppGoalCnt[r]);

                _ppAstLbl[r] = GoalLabel("", PpFs(10.5f, is720, minFs), PpAmber, bold: true);
                _ppAstLbl[r].style.marginLeft = new StyleLength(PpPx(5f));
                _ppAstLbl[r].style.flexShrink = new StyleFloat(0f);
                _ppAstLbl[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                var cardMark = _ppCardMark[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                cardMark.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                cardMark.style.width = new StyleLength(PpPx(7f));
                cardMark.style.height = new StyleLength(PpPx(10f));
                cardMark.style.marginLeft = new StyleLength(PpPx(5f));
                cardMark.style.flexShrink = new StyleFloat(0f);
                Round(cardMark, PpPx(1f));

                var injChip = _ppInjChip[r] = MakePpPlusChip(PpPx(12f));
                injChip.style.marginLeft = new StyleLength(PpPx(5f));
                injChip.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                var subChip = _ppSubChip[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                subChip.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                subChip.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                subChip.style.alignItems = new StyleEnum<Align>(Align.Center);
                subChip.style.height = new StyleLength(is720 ? Mathf.Max(PpPx(14f), minFs + 2f) : PpPx(14f));
                subChip.style.marginLeft = new StyleLength(PpPx(5f));
                subChip.style.flexShrink = new StyleFloat(0f);
                Pad(subChip, PpPx(3.5f), 0f);
                Round(subChip, PpPx(2.5f));
                _ppSubArrowUp[r] = MakePpArrowIcon(up: true, PpSubInFg, tk);
                _ppSubArrowDn[r] = MakePpArrowIcon(up: false, PpSubOffFg, tk);
                _ppSubArrowDn[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                _ppSubLbl[r] = GoalLabel("", PpFs(8.5f, is720, minFs), PpSubInFg, bold: true);
                subChip.Add(_ppSubArrowUp[r]);
                subChip.Add(_ppSubArrowDn[r]);
                subChip.Add(_ppSubLbl[r]);

                _ppBodyBad[r] = GoalLabel("", PpFs(10f, is720, minFs), PpOrangeRed, bold: true);
                _ppBodyBad[r].style.marginLeft = new StyleLength(PpPx(5f));
                _ppBodyBad[r].style.flexShrink = new StyleFloat(0f);
                _ppBodyBad[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                var sp = new VisualElement { pickingMode = PickingMode.Ignore };
                sp.style.flexGrow = new StyleFloat(1f);

                // 22 px pp-ring-num-v1 fitness ring + inner #14151a disc + 9 px bold centered number
                var cRing = _ppCondRing[r] = MakePpRingElement(ringSz);
                cRing.style.position = new StyleEnum<Position>(Position.Relative);
                cRing.style.marginLeft = new StyleLength(colGap);
                cRing.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => cRing.style.justifyContent = new StyleEnum<Justify>(Justify.Center));

                var cInner = new VisualElement { pickingMode = PickingMode.Ignore };
                cInner.style.position = new StyleEnum<Position>(Position.Absolute);
                cInner.style.left = cInner.style.top = new StyleLength(ringInnerInset);
                cInner.style.width = cInner.style.height = new StyleLength(ringInnerD);
                cInner.style.backgroundColor = new StyleColor(PpRingInnerBg);
                Round(cInner, ringInnerD * 0.5f);
                cRing.Add(cInner);

                _ppCond[r] = GoalLabel("–", PpFs(9f, is720, minFs), PpFitNumCol, bold: true);
                _ppCond[r].style.position = new StyleEnum<Position>(Position.Absolute);
                _ppCond[r].style.left = _ppCond[r].style.right = _ppCond[r].style.top = _ppCond[r].style.bottom = new StyleLength(0f);
                Try(() => _ppCond[r].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                Try(() => _ppCond[r].style.overflow = new StyleEnum<Overflow>(Overflow.Visible));
                Try(() => _ppCond[r].style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip));
                cRing.Add(_ppCond[r]);
                if (!_ppColCond)
                {
                    cRing.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                    _ppCond[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                }

                // 34 px wide Rating Colour Chip (.rc)
                var rtWrap = _ppRatingWrap[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                rtWrap.style.width = new StyleLength(rtW);
                rtWrap.style.height = new StyleLength(rtH);
                rtWrap.style.marginLeft = new StyleLength(colGap);
                rtWrap.style.flexShrink = new StyleFloat(0f);
                rtWrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                rtWrap.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => rtWrap.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                Round(rtWrap, PpPx(4f));
                if (!_ppColRt) rtWrap.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                _ppRating[r] = GoalLabel("–", PpFs(12.5f, is720, minFs), PpGrpCol, bold: true);
                Try(() => _ppRating[r].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                rtWrap.Add(_ppRating[r]);

                row.Add(_ppNo[r]);
                row.Add(_ppName[r]);
                row.Add(gWrap);
                row.Add(_ppAstLbl[r]);
                row.Add(cardMark);
                row.Add(injChip);
                row.Add(subChip);
                row.Add(_ppBodyBad[r]);
                row.Add(sp);
                row.Add(cRing);
                row.Add(rtWrap);
                _ppBodyWrap.Add(row);

                _ppNoCache[r] = _ppNameCache[r] = _ppSubCache[r] = _ppBodyCache[r] = _ppBodyRaw[r] = null;
                _ppGoalCntCache[r] = _ppAstCache[r] = _ppCondCache[r] = _ppRatingCache[r] = null;
                _ppCardState[r] = _ppBodyTier[r] = _ppRingKey[r] = _ppRatingTier[r] = _ppCondTier[r] = _ppSubDirCache[r] = 255;
                _ppGoalsCache[r] = _ppAssistsCache[r] = -1;
                _ppInjState[r] = _ppDimState[r] = false;
                _ppRowKeys[r] = null;
                _ppDisplay[r] = 255;
                yield return ("pp", "BuildRow");
            }

            _ppMoreRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppMoreRow.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _ppMoreRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppMoreRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ppMoreRow.style.height = new StyleLength(PpPx(18f));
            Pad(_ppMoreRow, PpPx(12f), 0f);
            _ppMoreLbl = GoalLabel("…", PpFs(10.5f, is720, minFs), PpGrpCol, bold: true);
            _ppMoreRow.Add(_ppMoreLbl);
            _ppBodyWrap.Add(_ppMoreRow);
            yield return ("pp", "BuildMore");

            // 5 & 6. Collapsible Bench Section + Opponent View Toggle Strip (ReportPanel.InFmPpBench.cs)
            foreach (var step in BuildInFmPpBench(_ppBodyWrap, is720, minFs, tk)) yield return step;

            if (_mvPp.Folded) _ppBodyWrap.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

            _ppVisible = false; _ppAppliedCrestSlot = -1;
            _ppHeaderClubCache = _ppScoreCache = _ppVsCache = _ppMinCache = _ppMoreCache = _ppCrestIniCache = null;
            _ppNextData = DateTime.MinValue;
        }

        private static void StylePpHeaderBtn(VisualElement b, float sz, float fs)
        {
            if (b == null) return;
            b.style.width = b.style.height = new StyleLength(sz);
            b.style.marginLeft = new StyleLength(PpPx(6f));
            b.style.marginRight = b.style.marginTop = b.style.marginBottom = new StyleLength(0f);
            b.style.paddingLeft = b.style.paddingRight = b.style.paddingTop = b.style.paddingBottom = new StyleLength(0f);
            b.style.backgroundColor = new StyleColor(PpHdrBtnBg);
            b.style.borderTopWidth = b.style.borderBottomWidth = b.style.borderLeftWidth = b.style.borderRightWidth = new StyleFloat(0f);
            Round(b, PpPx(4f));
            b.style.color = new StyleColor(PpHdrBtnFg);
            b.style.fontSize = new StyleLength(fs);
        }

        /// <summary>
        /// infm-clubband-v1 (GEMINI-57): resolves dynamic club-colour header band stops + slanted crest cell colour
        /// on the main thread with WCAG >= 4.5:1 white-text contrast and zero new FM reads.
        /// </summary>
        private PpClubBandPalette ResolvePpClubBandPalette(LiveMatch.Detail det, bool sideHome, bool viewOurs)
        {
            Color fallback = viewOurs ? (TryGetOurClubColor() ?? PpDefaultClub) : PpDefaultOpp;
            string primHex = det != null ? (sideHome ? det.HomePrimary : det.AwayPrimary) : null;
            Color raw = BoardColor(primHex, fallback);
            raw.a = 1f;

            float lum = RelLum(raw);
            float maxC = Mathf.Max(raw.r, Mathf.Max(raw.g, raw.b));
            float minC = Mathf.Min(raw.r, Mathf.Min(raw.g, raw.b));
            float sat = maxC > 0.001f ? (maxC - minC) / maxC : 0f;
            Color nearBlack = new Color(0.063f, 0.067f, 0.082f, 1f); // #101115

            Color left, mid, right;
            if (lum < 0.035f)
            {
                left = new Color(0.165f, 0.176f, 0.204f, 1f);
                mid = new Color(0.106f, 0.114f, 0.137f, 1f);
                right = nearBlack;
            }
            else if (lum > 0.45f && sat < 0.22f)
            {
                raw = PpDefaultClub;
                left = PpDefaultClub;
                mid = new Color(0.290f, 0.067f, 0.106f, 1f);
                right = new Color(0.165f, 0.055f, 0.078f, 1f);
            }
            else if (Mathf.Abs(raw.r - PpDefaultClub.r) < 0.012f &&
                     Mathf.Abs(raw.g - PpDefaultClub.g) < 0.012f &&
                     Mathf.Abs(raw.b - PpDefaultClub.b) < 0.012f)
            {
                left = PpDefaultClub;
                mid = new Color(0.290f, 0.067f, 0.106f, 1f);
                right = new Color(0.165f, 0.055f, 0.078f, 1f);
            }
            else
            {
                float scale = lum > 0.45f ? 0.40f
                    : lum <= 0.08f ? Mathf.Lerp(0.92f, 0.65f, Mathf.Clamp01((lum - 0.035f) / 0.045f))
                    : 0.65f;
                left = new Color(raw.r * scale, raw.g * scale, raw.b * scale, 1f);
                for (int k = 0; k < 14 && RelLum(left) > 0.140f; k++)
                    left = new Color(left.r * 0.90f, left.g * 0.90f, left.b * 0.90f, 1f);
                mid = Color.Lerp(new Color(left.r * 0.66f, left.g * 0.66f, left.b * 0.66f, 1f), nearBlack, 0.16f);
                right = Color.Lerp(mid, nearBlack, 0.78f);
            }

            Color kicker = EnsureContrast(Color.Lerp(left, Color.white, 0.76f), left, 4.5f, false);

            Color sentinel = new Color(-1f, -1f, -1f, 0f);
            string secHex = det != null ? (sideHome ? det.HomeSecondary : det.AwaySecondary) : null;
            string kitHex = det != null ? (sideHome ? det.HomeKit : det.AwayKit) : null;
            Color sec = BoardColor(secHex, sentinel);
            if (sec.r < 0f) sec = BoardColor(kitHex, sentinel);

            Color crestBg = PpAmber;
            if (sec.r >= 0f)
            {
                float dr1 = sec.r - raw.r, dg1 = sec.g - raw.g, db1 = sec.b - raw.b;
                float dr2 = sec.r - left.r, dg2 = sec.g - left.g, db2 = sec.b - left.b;
                float dPrim = Mathf.Sqrt(dr1 * dr1 + dg1 * dg1 + db1 * db1);
                float dLeft = Mathf.Sqrt(dr2 * dr2 + dg2 * dg2 + db2 * db2);
                if (dPrim >= 0.28f && dLeft >= 0.24f && RelLum(sec) >= 0.035f)
                    crestBg = new Color(sec.r, sec.g, sec.b, 1f);
            }

            bool lightCrest = RelLum(crestBg) > 0.24f;
            Color crestFg = lightCrest
                ? EnsureContrast(Color.Lerp(left, PpAmberInk, 0.58f), crestBg, 4.5f, true)
                : EnsureContrast(Color.white, crestBg, 4.5f, false);

            return new PpClubBandPalette(left, mid, right, kicker, crestBg, crestFg);
        }

        private Texture2D BakePpClubBandGradTex(Color left, Color mid, Color right, string tag)
        {
            const int W = 128;
            var rgba = new byte[W * 4];
            for (int x = 0; x < W; x++)
            {
                float t = x / (float)(W - 1);
                Color c = t <= 0.60f
                    ? Color.Lerp(left, mid, t / 0.60f)
                    : Color.Lerp(mid, right, (t - 0.60f) / 0.40f);
                int o = x * 4;
                rgba[o] = (byte)Mathf.RoundToInt(Mathf.Clamp01(c.r) * 255f);
                rgba[o + 1] = (byte)Mathf.RoundToInt(Mathf.Clamp01(c.g) * 255f);
                rgba[o + 2] = (byte)Mathf.RoundToInt(Mathf.Clamp01(c.b) * 255f);
                rgba[o + 3] = 255;
            }
            return UploadPicture(null, new ArtworkPixels(W, 1, rgba), new InvalidDataException(tag));
        }

        private Texture2D BakePpSlantedPlateTex(Color fill, string tag)
        {
            const int S = 76;
            var rgba = new byte[S * S * 4];
            byte r = (byte)Mathf.RoundToInt(Mathf.Clamp01(fill.r) * 255f);
            byte g = (byte)Mathf.RoundToInt(Mathf.Clamp01(fill.g) * 255f);
            byte b = (byte)Mathf.RoundToInt(Mathf.Clamp01(fill.b) * 255f);
            for (int y = 0; y < S; y++)
            {
                float tTop = (S - 1 - y) / (float)(S - 1);
                float edgeX = S * (1f - 0.16f * tTop);
                for (int x = 0; x < S; x++)
                {
                    float cov = Mathf.Clamp01(edgeX - x);
                    if (cov <= 0f) continue;
                    int o = (y * S + x) * 4;
                    rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b;
                    rgba[o + 3] = (byte)Mathf.RoundToInt(cov * 255f);
                }
            }
            return UploadPicture(null, new ArtworkPixels(S, S, rgba), new InvalidDataException(tag));
        }

        // Bounded to the two sides. All owned textures are also tracked by ClearPpUiTextures.
        private void CachePpBand(PpClubBandPalette pal, bool ours)
        {
            ref var band = ref _ppBands[ours ? 0 : 1];
            if (!pal.Valid || (band.Palette == pal && band.Gradient != null && band.Plate != null)) return;
            var gradient = BakePpClubBandGradTex(pal.Left, pal.Mid, pal.Right, "pp-hdr-grad");
            var plate = pal.CrestPacked == 0xF2B134 && _ppCrestPlateTex != null ? _ppCrestPlateTex
                : BakePpSlantedPlateTex(pal.CrestBg, "pp-crest-plate");
            DropPpBandTexture(band.Gradient);
            DropPpBandTexture(band.Plate);
            if (gradient != null) _ppUiTextures.Add(gradient);
            if (plate != null && plate != _ppCrestPlateTex) _ppUiTextures.Add(plate);
            band = (pal, gradient, plate);
        }

        private void DropPpBandTexture(Texture2D tex)
        {
            if (tex == null || tex == _ppCrestPlateTex) return;
            _ppUiTextures.Remove(tex);
            try { UnityEngine.Object.Destroy(tex); } catch (Exception) { }
        }

        private void ApplyPpHeaderBandPalette(PpClubBandPalette pal, bool ours)
        {
            if (_ppHeaderBand == null || !pal.Valid) return;
            if (_ppHeaderClub != null) _ppHeaderClub.style.color = new StyleColor(pal.Kicker);
            if (_ppVsLbl != null) _ppVsLbl.style.color = new StyleColor(pal.Kicker);
            if (_ppCrestIni != null) _ppCrestIni.style.color = new StyleColor(pal.CrestFg);

            CachePpBand(pal, ours);
            var band = _ppBands[ours ? 0 : 1];
            if (band.Plate != null) SetPicture(_ppCrestBox, band.Plate);
            else _ppCrestBox.style.backgroundColor = new StyleColor(pal.CrestBg);
            if (band.Gradient != null) SetPicture(_ppHeaderBand, band.Gradient);
            else _ppHeaderBand.style.backgroundColor = new StyleColor(pal.Left);
        }

        private void PumpPpCrestDecode(string mk, LiveMatch.Detail det, string home, string away, bool mineHome)
        {
            if (_ppCrestTask != null)
            {
                if (!_ppCrestTask.IsCompleted) return;
                var done = _ppCrestTask;
                _ppCrestTask = null;
                if (!done.IsFaulted && !done.IsCanceled && done.Result.Key == mk && done.Result.Items != null)
                {
                    foreach (var it in done.Result.Items)
                    {
                        if (it.Pix == null) continue;
                        var tex = UploadPicture(null, it.Pix, new InvalidDataException("pp-crest"));
                        if (tex != null)
                        {
                            _ppMatchTextures.Add(tex);
                            _ppCrestTex[it.Slot] = tex;
                            _ppCrestBgPacked[it.Slot] = it.Packed;
                            _ppAppliedCrestSlot = -1;
                        }
                    }
                }
            }
            if (det == null) return;

            PpClubBandPalette palHome = ResolvePpClubBandPalette(det, true, mineHome);
            PpClubBandPalette palAway = ResolvePpClubBandPalette(det, false, !mineHome);
            PpClubBandPalette[] pals = { palHome, palAway };
            for (int s = 0; s < 2; s++)
            {
                int wantPacked = pals[s].CrestPacked;
                if (_ppCrestBgPacked[s] != -1 && _ppCrestBgPacked[s] != wantPacked)
                {
                    _ppCrestBgPacked[s] = -1;
                    _ppCrestTex[s] = null;
                    _ppCrestTriedMask = (byte)(_ppCrestTriedMask & ~(1 << s));
                    _ppAppliedCrestSlot = -1;
                }
            }

            if (_ppCrestTriedMask == 3) return;
            var sd = LiveHub.LastSeasonData;
            var art = sd?.Artwork ?? _model?.Artwork ?? _lastShown?.Artwork;
            if (art == null) return;

            ArtworkImage PickClub(long? rawId, string club, bool ours)
            {
                uint? id = rawId is long v && v > 0 && v <= uint.MaxValue ? (uint)v : (sd != null && club != null && sd.TeamIds.TryGetValue(club, out var tid) ? tid : null);
                return art.ClubLogo(id) ?? (ours ? art.Crest : null);
            }

            ArtworkImage[] cand = { PickClub(det.homeLogo, home, mineHome), PickClub(det.awayLogo, away, !mineHome) };
            List<(int Slot, ArtworkImage Img, byte Br, byte Bg, byte Bb, int Packed)> todo = null;
            for (int s = 0; s < 2; s++)
            {
                byte bit = (byte)(1 << s);
                if ((_ppCrestTriedMask & bit) != 0) continue;
                _ppCrestTriedMask |= bit;
                if (_ppCrestTex[s] != null || cand[s] == null) continue;
                var p = pals[s];
                (todo ??= new List<(int, ArtworkImage, byte, byte, byte, int)>(2))
                    .Add((s, cand[s], p.CrestR, p.CrestG, p.CrestB, p.CrestPacked));
            }
            if (todo == null) return;
            var jobs = todo.ToArray();
            _ppCrestTask = Task.Run(() =>
            {
                var res = new (int, int, ArtworkPixels)[jobs.Length];
                for (int i = 0; i < jobs.Length; i++)
                {
                    var (slot, img, br, bg, bb, packed) = jobs[i];
                    try
                    {
                        using (DiskWrites.Forbid(PanelRead.Reason))
                        {
                            if (img.Bytes == null) throw new InvalidDataException("no logo");
                            Plugin.LoadArtworkDecoder();
                            var rawPix = ArtworkPixels.Decode(img, 76);
                            res[i] = (slot, packed, ComposePpSlantedCrest(rawPix, 76, br, bg, bb));
                        }
                    }
                    catch (Exception) { res[i] = (slot, packed, null); }
                }
                return (mk, res);
            });
        }

        /// <summary>Composites a club crest onto the slanted trapezoid plate (polygon 0 0, 100% 0, 84% 100%, 0 100%).</summary>
        // gc-worker-v1 (PC k007: FM 'Fatal error in GC — Collecting from unknown thread'): this runs on a Task.Run worker, which IL2CPP does not
        // know. UnityEngine.Mathf is an IL2CPP wrapper, so every call from the worker entered the game runtime off-thread. Plain System.Math only.
        private static float Clamp01W(float v) => v < 0f ? 0f : v > 1f ? 1f : v;

        private static ArtworkPixels ComposePpSlantedCrest(ArtworkPixels src, int sz, byte br, byte bg, byte bb)
        {
            if (src == null || src.Width <= 0 || src.Height <= 0) return null;
            var rgba = new byte[sz * sz * 4];

            float fit = sz * 0.92f;
            float scale = Math.Min(fit / src.Width, fit / src.Height);
            float dstW = src.Width * scale, dstH = src.Height * scale;
            float offX = (sz * 0.94f - dstW) * 0.5f;
            float offY = (sz - dstH) * 0.5f;

            for (int y = 0; y < sz; y++)
            {
                float tTop = (sz - 1 - y) / (float)(sz - 1);
                float edgeX = sz * (1f - 0.16f * tTop);
                for (int x = 0; x < sz; x++)
                {
                    float cov = Clamp01W(edgeX - x);
                    if (cov <= 0f) continue;

                    float r = br, g = bg, b = bb;
                    float sx = (x + 0.5f - offX) / scale - 0.5f;
                    float sy = (y + 0.5f - offY) / scale - 0.5f;
                    int ix = (int)Math.Round(sx), iy = (int)Math.Round(sy);
                    if (ix >= 0 && ix < src.Width && iy >= 0 && iy < src.Height)
                    {
                        int so = (iy * src.Width + ix) * 4;
                        float sa = src.Rgba[so + 3] / 255f;
                        if (sa > 0f)
                        {
                            r = src.Rgba[so] * sa + r * (1f - sa);
                            g = src.Rgba[so + 1] * sa + g * (1f - sa);
                            b = src.Rgba[so + 2] * sa + b * (1f - sa);
                        }
                    }

                    int o = (y * sz + x) * 4;
                    rgba[o] = (byte)(int)Math.Round(r);
                    rgba[o + 1] = (byte)(int)Math.Round(g);
                    rgba[o + 2] = (byte)(int)Math.Round(b);
                    rgba[o + 3] = (byte)(int)Math.Round(cov * 255f);
                }
            }
            return new ArtworkPixels(sz, sz, rgba);
        }

        private void ApplyPpCrestVisual(int slot, string clubRaw)
        {
            if (_ppCrestImg == null || _ppCrestIni == null) return;
            var tex = slot >= 0 && slot < _ppCrestTex.Length ? _ppCrestTex[slot] : null;
            int key = tex != null ? (slot + 10) : slot;
            if (key == _ppAppliedCrestSlot) return;
            _ppAppliedCrestSlot = key;
            if (tex != null)
            {
                SetPicture(_ppCrestImg, tex);
                _ppCrestImg.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex);
                _ppCrestIni.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            }
            else
            {
                _ppCrestImg.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                _ppCrestIni.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex);
                SetPpText(_ppCrestIni, ref _ppCrestIniCache, Short3Club(clubRaw));
            }
        }

        // Keep the synchronous entry point used by the separate substitution overlay.
        private void BakePpUiTextures()
        {
            foreach (var step in BakePpUiTextureSteps()) { }
        }

        private IEnumerable<(string Piece, string Op)> BakePpUiTextureSteps()
        {
            if (_ppCrestPlateTex == null)
            {
                const int S = 76;
                var rgba = new byte[S * S * 4];
                for (int y = 0; y < S; y++)
                {
                    float tTop = (S - 1 - y) / (float)(S - 1);
                    float edgeX = S * (1f - 0.16f * tTop);
                    for (int x = 0; x < S; x++)
                    {
                        float cov = Mathf.Clamp01(edgeX - x);
                        if (cov <= 0f) continue;
                        int o = (y * S + x) * 4;
                        rgba[o] = 242; rgba[o + 1] = 177; rgba[o + 2] = 52;
                        rgba[o + 3] = (byte)Mathf.RoundToInt(cov * 255f);
                    }
                }
                _ppCrestPlateTex = RegisterPpUiTex(S, S, rgba);
                yield return ("pp", "BakePlate");
            }

            if (_ppAmberLineTex == null)
            {
                const int W = 128;
                var rgba = new byte[W * 4];
                for (int x = 0; x < W; x++)
                {
                    float t = x / (float)(W - 1);
                    float a = t >= 0.72f ? 0f : (1f - t / 0.72f);
                    int o = x * 4;
                    rgba[o] = 242; rgba[o + 1] = 177; rgba[o + 2] = 52;
                    rgba[o + 3] = (byte)Mathf.RoundToInt(a * 255f);
                }
                _ppAmberLineTex = RegisterPpUiTex(W, 1, rgba);
                yield return ("pp", "BakeLine");
            }

            if (_ppGrpLineTex == null)
            {
                const int W = 96;
                var rgba = new byte[W * 4];
                for (int x = 0; x < W; x++)
                {
                    float a = 1f - x / (float)(W - 1);
                    int o = x * 4;
                    rgba[o] = 42; rgba[o + 1] = 45; rgba[o + 2] = 52;
                    rgba[o + 3] = (byte)Mathf.RoundToInt(a * 255f);
                }
                _ppGrpLineTex = RegisterPpUiTex(W, 1, rgba);
                yield return ("pp", "BakeGroupLine");
            }

            if (_ppBallTex == null)
            {
                const int S = 32;
                var rgba = new byte[S * S * 4];
                float cx = S * 0.5f, cy = S * 0.5f, outerR = S * 0.46f;
                for (int y = 0; y < S; y++)
                {
                    for (int x = 0; x < S; x++)
                    {
                        float dx = x + 0.5f - cx, dy = y + 0.5f - cy;
                        float d = Mathf.Sqrt(dx * dx + dy * dy);
                        float cov = Mathf.Clamp01(outerR + 0.5f - d);
                        if (cov <= 0f) continue;

                        bool darkPatch = d < S * 0.155f;
                        if (!darkPatch && d > S * 0.31f && d < outerR - 0.4f)
                        {
                            float ang = Mathf.Atan2(dy, dx) * Mathf.Rad2Deg;
                            for (int k = 0; k < 5; k++)
                            {
                                float pa = -90f + k * 72f;
                                float diff = Mathf.Abs(Mathf.DeltaAngle(ang, pa));
                                if (diff < 18f) { darkPatch = true; break; }
                            }
                        }
                        if (d >= outerR - 1.1f) darkPatch = true;

                        byte v = darkPatch ? (byte)22 : (byte)245;
                        int o = (y * S + x) * 4;
                        rgba[o] = v; rgba[o + 1] = v; rgba[o + 2] = (byte)(darkPatch ? 28 : 248);
                        rgba[o + 3] = (byte)Mathf.RoundToInt(cov * 255f);
                    }
                }
                _ppBallTex = RegisterPpUiTex(S, S, rgba);
                yield return ("pp", "BakeBall");
            }

            // One antialiasing mask and one angle per covered pixel, shared by all 37 variants.
            // Keep the same Unity math and RGBA rounding used for the original textures.
            if (_ppRingMask == null)
            {
                var mask = new List<(int Offset, float Angle, byte Alpha)>(640);
                for (int y = 0; y < 48; y++)
                {
                    for (int x = 0; x < 48; x++)
                    {
                        float dx = x + 0.5f - 24f, dy = y + 0.5f - 24f;
                        float d = Mathf.Sqrt(dx * dx + dy * dy);
                        float coverage = Mathf.Clamp01(23.5f - d) * Mathf.Clamp01(d - 19f);
                        if (coverage <= 0f) continue;
                        float angle = Mathf.Atan2(dx, dy) * Mathf.Rad2Deg;
                        if (angle < 0f) angle += 360f;
                        mask.Add(((y * 48 + x) * 4, angle, (byte)Mathf.RoundToInt(coverage * 255f)));
                    }
                    if ((y & 7) == 7) yield return ("pp", "BakeRingMask");
                }
                _ppRingMask = mask.ToArray();
            }
            if (_ppRingEmptyTex == null)
            {
                _ppRingEmptyTex = BakePpRingStepTex(PpRingTrack, 0);
                yield return ("pp", "BakeRing");
            }
            for (int t = 0; t < 3; t++)
            {
                _ppRingTextures[t, 0] = _ppRingEmptyTex;
                for (int st = 1; st <= 12; st++)
                {
                    if (_ppRingTextures[t, st] != null) continue;
                    _ppRingTextures[t, st] = BakePpRingStepTex(t == 0 ? PpOrangeRed : t == 1 ? PpYellow : PpGreen, st);
                    yield return ("pp", "BakeRing");
                }
            }
        }

        private (int Offset, float Angle, byte Alpha)[] _ppRingMask;

        private Texture2D BakePpRingStepTex(Color arcCol, int step12)
        {
            const int S = 48;
            var rgba = new byte[S * S * 4];
            float sweepDeg = Mathf.Clamp(step12, 0, 12) * 30f;
            foreach (var (o, angle, alpha) in _ppRingMask)
            {
                Color c = PpRingTrack;
                if (step12 >= 12) c = arcCol;
                else if (step12 > 0)
                {
                    float arcMix = Mathf.Clamp01((sweepDeg - angle) * 0.5f + 0.5f);
                    c = Color.Lerp(PpRingTrack, arcCol, arcMix);
                }
                rgba[o] = (byte)Mathf.RoundToInt(c.r * 255f);
                rgba[o + 1] = (byte)Mathf.RoundToInt(c.g * 255f);
                rgba[o + 2] = (byte)Mathf.RoundToInt(c.b * 255f);
                rgba[o + 3] = alpha;
            }
            return RegisterPpUiTex(S, S, rgba);
        }

        private Texture2D RegisterPpUiTex(int w, int h, byte[] rgba)
        {
            var tex = UploadPicture(null, new ArtworkPixels(w, h, rgba), new InvalidDataException("pp-ui"));
            if (tex != null) _ppUiTextures.Add(tex);
            return tex;
        }

        private VisualElement MakePpRingElement(float sz)
        {
            var el = new VisualElement { pickingMode = PickingMode.Ignore };
            el.style.width = el.style.height = new StyleLength(sz);
            el.style.flexShrink = new StyleFloat(0f);
            Round(el, sz * 0.5f);
            if (_ppRingEmptyTex == null)
            {
                el.style.borderTopWidth = el.style.borderBottomWidth = el.style.borderLeftWidth = el.style.borderRightWidth = new StyleFloat(Mathf.Max(1.5f, sz * 0.08f));
                el.style.borderTopColor = el.style.borderBottomColor = el.style.borderLeftColor = el.style.borderRightColor = new StyleColor(PpRingTrack);
            }
            return el;
        }

        private void ApplyPpFitnessRing(VisualElement el, ref byte cacheKey, int cond)
        {
            if (el == null) return;
            byte tier = cond >= 85 ? (byte)2 : cond >= 72 ? (byte)1 : (byte)0;
            int step = cond <= 0 ? 0 : Mathf.Clamp(Mathf.RoundToInt(cond * 12f / 100f), 1, 12);
            byte key = (byte)((tier << 4) | step);
            if (key == cacheKey) return;
            cacheKey = key;

            var tex = step == 0 ? _ppRingEmptyTex : _ppRingTextures[tier, step];
            if (tex != null)
            {
                SetPicture(el, tex);
            }
            else
            {
                Color c = step == 0 ? PpRingTrack : tier == 2 ? PpGreen : tier == 1 ? PpYellow : PpOrangeRed;
                el.style.borderTopColor = el.style.borderBottomColor = el.style.borderLeftColor = el.style.borderRightColor = new StyleColor(c);
            }
        }

        private VisualElement MakePpBallIcon(float sz)
        {
            var ico = new VisualElement { pickingMode = PickingMode.Ignore };
            ico.style.width = ico.style.height = new StyleLength(sz);
            ico.style.flexShrink = new StyleFloat(0f);
            if (_ppBallTex != null)
            {
                SetPicture(ico, _ppBallTex);
            }
            else
            {
                ico.style.backgroundColor = new StyleColor(new Color(0.96f, 0.97f, 0.99f, 1f));
                ico.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => ico.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                Round(ico, sz * 0.5f);
                var dot = new VisualElement { pickingMode = PickingMode.Ignore };
                dot.style.width = dot.style.height = new StyleLength(sz * 0.38f);
                dot.style.backgroundColor = new StyleColor(new Color(0.09f, 0.10f, 0.13f, 1f));
                Round(dot, sz * 0.2f);
                ico.Add(dot);
            }
            return ico;
        }

        private static VisualElement PpPxBar(float x, float y, float w, float h, Color c)
        {
            var p = new VisualElement { pickingMode = PickingMode.Ignore };
            p.style.position = new StyleEnum<Position>(Position.Absolute);
            p.style.left = new StyleLength(x);
            p.style.top = new StyleLength(y);
            p.style.width = new StyleLength(w);
            p.style.height = new StyleLength(h);
            p.style.backgroundColor = new StyleColor(c);
            return p;
        }

        /// <summary>Font-independent '+' injury chip (12x12 px @ 1080p) with zero reliance on missing cross glyphs.</summary>
        private static VisualElement MakePpPlusChip(float sz)
        {
            var chip = new VisualElement { pickingMode = PickingMode.Ignore };
            chip.style.position = new StyleEnum<Position>(Position.Relative);
            chip.style.width = chip.style.height = new StyleLength(sz);
            chip.style.backgroundColor = new StyleColor(PpInjBg);
            chip.style.flexShrink = new StyleFloat(0f);
            Round(chip, sz * 0.16f);
            float arm = sz * 0.54f, th = Mathf.Max(1.5f, sz * 0.16f);
            chip.Add(PpPxBar((sz - arm) * 0.5f, (sz - th) * 0.5f, arm, th, PpInjFg));
            chip.Add(PpPxBar((sz - th) * 0.5f, (sz - arm) * 0.5f, th, arm, PpInjFg));
            return chip;
        }

        /// <summary>Font-independent up/down arrow icon built from pixel VisualElements.</summary>
        private static VisualElement MakePpArrowIcon(bool up, Color c, float tk)
        {
            float k = 0.85f / tk;
            var box = new VisualElement { pickingMode = PickingMode.Ignore };
            box.style.position = new StyleEnum<Position>(Position.Relative);
            box.style.width = new StyleLength(7.5f * k);
            box.style.height = new StyleLength(8.5f * k);
            box.style.marginRight = new StyleLength(2.5f * k);
            box.style.flexShrink = new StyleFloat(0f);
            if (up)
            {
                box.Add(PpPxBar(3.0f * k, 0.5f * k, 1.5f * k, 1.3f * k, c));
                box.Add(PpPxBar(1.6f * k, 1.8f * k, 4.3f * k, 1.3f * k, c));
                box.Add(PpPxBar(0.4f * k, 3.1f * k, 6.7f * k, 1.3f * k, c));
                box.Add(PpPxBar(3.0f * k, 1.8f * k, 1.5f * k, 6.2f * k, c));
            }
            else
            {
                box.Add(PpPxBar(3.0f * k, 0.5f * k, 1.5f * k, 6.2f * k, c));
                box.Add(PpPxBar(0.4f * k, 4.1f * k, 6.7f * k, 1.3f * k, c));
                box.Add(PpPxBar(1.6f * k, 5.4f * k, 4.3f * k, 1.3f * k, c));
                box.Add(PpPxBar(3.0f * k, 6.7f * k, 1.5f * k, 1.3f * k, c));
            }
            return box;
        }

        private static readonly (int Bit, string Name)[] PpPosBits =
        {
            (1, "GK"), (2, "SW"), (4, "DR"), (8, "DL"), (16, "DC"), (32, "WBR"), (64, "WBL"),
            (128, "DM"), (256, "MR"), (512, "ML"), (1024, "MC"), (2048, "AMR"), (4096, "AML"), (8192, "AMC"), (16384, "ST")
        };

        private static string PpMatchPos(int mask)
        {
            if (mask <= 0) return null;
            int n = mask % 32768;
            for (int i = 0; i < PpPosBits.Length; i++)
                if ((n & PpPosBits[i].Bit) != 0) return PpPosBits[i].Name;
            return null;
        }

        private string PpResolvePos(int bufIdx, LiveMatch.PlayerSnap p) =>
            PpMatchPos(bufIdx >= 0 && bufIdx < _ppPosMask.Length ? _ppPosMask[bufIdx] : 0)
            ?? LiveHub.PosByName(p.Name)
            ?? (p.No > 0 ? "#" + ScoreText(p.No) : "-");

        private static byte PpLineGroupOf(string pos, byte fallback)
        {
            if (string.IsNullOrEmpty(pos) || pos[0] == '#' || pos[0] == '-') return fallback;
            if (pos.StartsWith("GK", StringComparison.OrdinalIgnoreCase)) return 0;
            if (pos.StartsWith("DM", StringComparison.OrdinalIgnoreCase) || pos.StartsWith("M", StringComparison.OrdinalIgnoreCase) || pos.StartsWith("CM", StringComparison.OrdinalIgnoreCase)) return 2;
            if (pos.StartsWith("D", StringComparison.OrdinalIgnoreCase) || pos.StartsWith("WB", StringComparison.OrdinalIgnoreCase) || pos.StartsWith("SW", StringComparison.OrdinalIgnoreCase) || pos.StartsWith("CB", StringComparison.OrdinalIgnoreCase) || pos.StartsWith("LB", StringComparison.OrdinalIgnoreCase) || pos.StartsWith("RB", StringComparison.OrdinalIgnoreCase)) return 1;
            if (pos.StartsWith("AM", StringComparison.OrdinalIgnoreCase) || pos.StartsWith("ST", StringComparison.OrdinalIgnoreCase) || pos.StartsWith("F", StringComparison.OrdinalIgnoreCase) || pos.StartsWith("CF", StringComparison.OrdinalIgnoreCase) || pos.StartsWith("LW", StringComparison.OrdinalIgnoreCase) || pos.StartsWith("RW", StringComparison.OrdinalIgnoreCase)) return 3;
            return fallback;
        }

        private static string PpGroupTitle(byte grp) =>
            grp == 0 ? "골키퍼" : grp == 1 ? "수비" : grp == 2 ? "미드필드" : "공격";

        private static byte PpChipRatingTier(float r) =>
            r <= 0f ? (byte)0 : r >= 7.5f ? (byte)4 : r >= 7.0f ? (byte)3 : r >= 6.5f ? (byte)2 : (byte)1;

        private static Color PpChipRatingBg(byte tier) =>
            tier == 4 ? PpChipTop : tier == 3 ? PpChipGood : tier == 2 ? PpChipMid : tier == 1 ? PpChipLow : Color.clear;

        /// <summary>Copies either side's players from MatchNow without modifying SeasonReview.Core/LiveMatch.cs.</summary>
        private static int CopyPpSideMen(LiveMatch.Detail m, bool homeSide, LiveMatch.PlayerSnap[] dst)
        {
            if (dst == null || dst.Length == 0 || m == null || !m.live || !LiveMatch.LiveNow) return 0;
            var men = homeSide ? m.hMen : m.aMen;
            if (men == null || men.Count == 0) return 0;
            int n = 0;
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
                dst[n++] = new LiveMatch.PlayerSnap
                {
                    Name = p.name,
                    No = p.no ?? 0,
                    Goals = p.goals ?? 0,
                    Assists = p.assists ?? 0,
                    Shots = p.shots ?? -1,
                    OnTarget = p.onTarget ?? -1,
                    Cond = p.cond ?? 0,
                    On = p.on ?? 0,
                    Off = p.off ?? 0,
                    Rating = p.rating is double r && double.IsFinite(r) ? (float)r : 0f,
                    Xg = p.xg is double x && double.IsFinite(x) ? (float)x : -1f,
                    Yellow = p.yellow,
                    Red = p.red,
                    SubbedOff = off,
                    Body = string.IsNullOrWhiteSpace(p.body) ? (string.IsNullOrWhiteSpace(p.perf) ? null : p.perf) : p.body,
                    Injured = hurt,
                    PosMask = p.x != null && p.x.TryGetValue("Position", out var px) && px > 0 ? (int)px : 0,
                    Mt = mtm,
                };
            }
            return n;
        }

        private void PpWebOrder(int total, int maxRows, ref int count)
        {
            int n = Math.Min(total, _ppUsed.Length);
            for (int i = 0; i < n; i++) _ppUsed[i] = false;
            _ppSubPairCount = 0;

            for (int i = 0; i < n && count < maxRows; i++)
            {
                if (i >= 11) break;
                var st = _ppBuf[i];
                if (!st.SubbedOff || (st.Red && st.Off <= 0))
                {
                    _ppOrder[count] = i;
                    _ppPosMask[i] = st.PosMask;
                    count++;
                    _ppUsed[i] = true;
                    continue;
                }
                int off = st.Off > 0 ? st.Off : st.Mt, pick = -1;
                string sentIn = SubWrite.SentIn(LiveHub.FullName(st.Name)) ?? SubWrite.SentIn(st.Name);   // sub-pair-v1: our own send wins
                if (sentIn != null)
                    for (int j = 11; j < n; j++)
                        if (!_ppUsed[j] && !_ppBuf[j].SubbedOff && (_ppBuf[j].Name == sentIn || LiveHub.FullName(_ppBuf[j].Name) == sentIn)) { pick = j; break; }
                if (pick < 0) for (int j = 11; j < n; j++)
                {
                    if (_ppUsed[j] || _ppBuf[j].SubbedOff) continue;
                    int on = _ppBuf[j].On > 0 ? _ppBuf[j].On : _ppBuf[j].Mt;
                    if (off > 0 && on == off)
                    {
                        if (pick < 0) pick = j;
                        if (st.PosMask > 0 && _ppBuf[j].PosMask == st.PosMask) { pick = j; break; }
                    }
                }
                if (_ppSubPairCount < PpMaxSubLines)
                {
                    _ppSubOffIdx[_ppSubPairCount] = i;
                    _ppSubOnIdx[_ppSubPairCount] = pick;
                    _ppSubMin[_ppSubPairCount] = off;
                    _ppSubPairCount++;
                }
                if (pick < 0) continue;
                _ppUsed[pick] = true;
                _ppOrder[count] = pick;
                _ppPosMask[pick] = _ppBuf[pick].PosMask > 0 ? _ppBuf[pick].PosMask : st.PosMask;
                count++;
            }

            // Also record any sub who was later subbed off himself
            for (int j = 11; j < n; j++)
            {
                if (_ppBuf[j].SubbedOff && !_ppBuf[j].Red && _ppSubPairCount < PpMaxSubLines)
                {
                    int off = _ppBuf[j].Off > 0 ? _ppBuf[j].Off : _ppBuf[j].Mt;
                    int pick = -1;
                    for (int k = 11; k < n; k++)
                    {
                        if (k == j || _ppUsed[k] || _ppBuf[k].SubbedOff) continue;
                        int on = _ppBuf[k].On > 0 ? _ppBuf[k].On : _ppBuf[k].Mt;
                        if (off > 0 && on == off) { pick = k; break; }
                    }
                    _ppSubOffIdx[_ppSubPairCount] = j;
                    _ppSubOnIdx[_ppSubPairCount] = pick;
                    _ppSubMin[_ppSubPairCount] = off;
                    _ppSubPairCount++;
                }
            }

            for (int j = 11; j < n && count < maxRows; j++)
            {
                if (!_ppUsed[j] && !_ppBuf[j].SubbedOff)
                {
                    _ppUsed[j] = true;
                    _ppOrder[count] = j;
                    _ppPosMask[j] = _ppBuf[j].PosMask;
                    count++;
                }
            }
        }

        private static bool PpIsHangul(string s)
        {
            if (string.IsNullOrEmpty(s)) return false;
            for (int i = 0; i < s.Length; i++)
                if (s[i] >= 0xAC00 && s[i] <= 0xD7A3) return true;
            return false;
        }

        /// <summary>Full player display name ('H. Cartwright', '김민수') resolved via LiveHub.FullName; never cut to 'F...'.</summary>
        private static string PpName(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return "";
            string full = (LiveHub.FullName(name) ?? name).Trim();
            if (full.Length == 0) return "";
            if (PpIsHangul(full)) return full.Length <= 6 ? full.Replace(" ", "") : full;
            int sp = full.IndexOf(' ');
            if (sp <= 0 || sp >= full.Length - 1) return full.TrimEnd('.', '…');
            string rest = full.Substring(sp + 1).Trim();
            if (rest.EndsWith("...", StringComparison.Ordinal) || rest.EndsWith("…", StringComparison.Ordinal))
            {
                string clean = rest.TrimEnd('.', '…').Trim();
                return clean.Length > 0 ? (full.Substring(0, sp) + " " + clean + ".") : full.Substring(0, sp);
            }
            if (full[0] != '.' && sp == 2 && full[1] == '.') return full[0] + ". " + rest;
            return full.Substring(0, 1) + ". " + rest;
        }

        private void SetPpVisible(bool on)
        {
            if (_ppBoard == null || _ppVisible == on) return;
            _ppVisible = on;
            if (!on) _mvPp.ClearHot();
            _ppBoard.style.display = new StyleEnum<DisplayStyle>(on ? DisplayStyle.Flex : DisplayStyle.None);
        }

        private void SetPpText(Label label, ref string cache, string value)
        {
            if (label == null) return;
            value ??= "";
            if (value == cache) return;
            cache = value;
            label.text = NoEmoji(value);
            _ppUpdates++;
        }

        private void ClearPpMatchTextures()
        {
            _ppCrestMatchKey = null;
            _ppCrestTriedMask = 0;
            _ppCrestBgPacked[0] = _ppCrestBgPacked[1] = -1;
            _ppAppliedCrestSlot = -1;
            _ppCrestTex[0] = _ppCrestTex[1] = null;
            for (int i = 0; i < _ppMatchTextures.Count; i++)
                try { if (_ppMatchTextures[i] != null) UnityEngine.Object.Destroy(_ppMatchTextures[i]); } catch (Exception) { }
            _ppMatchTextures.Clear();
        }

        private void ClearPpUiTextures()
        {
            _ppRingEmptyTex = _ppCrestPlateTex = _ppAmberLineTex = _ppGrpLineTex = _ppBallTex = null;
            Array.Clear(_ppBands);
            _ppAppliedBandPal = default;
            for (int t = 0; t < 3; t++) for (int s = 0; s <= 12; s++) _ppRingTextures[t, s] = null;
            for (int i = 0; i < _ppUiTextures.Count; i++)
                try { if (_ppUiTextures[i] != null) UnityEngine.Object.Destroy(_ppUiTextures[i]); } catch (Exception) { }
            _ppUiTextures.Clear();
        }

        private void HideInFmPp(string why)
        {
            _ppSteps?.Dispose();
            _ppSteps = null;
            Array.Clear(_ppRowKeys);
            bool had = _ppObject != null;
            ResetInFmPpBenchRefs();
            ClearPpMatchTextures();
            ClearPpUiTextures();
            try { if (_ppObject != null) UnityEngine.Object.Destroy(_ppObject); } catch (Exception) { }
            try { if (_ppSettings != null) UnityEngine.Object.Destroy(_ppSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM pp (lab): removed (" + why + ").");

            _mvPp.Detach();
            _ppObject = null; _ppSettings = null;
            _ppBoard = _ppHeaderBand = _ppHeaderLine = _ppCrestBox = _ppCrestImg = _ppBodyWrap = _ppMoreRow = null;
            _ppCrestIni = _ppHeaderClub = _ppHeaderTitle = _ppScoreLbl = _ppVsLbl = _ppMinPill = _ppMoreLbl = null;
            _ppHeaderClubCache = _ppScoreCache = _ppVsCache = _ppMinCache = _ppMoreCache = _ppCrestIniCache = null;

            for (int i = 0; i < PpMaxRows; i++)
            {
                _ppGrpRows[i] = _ppRows[i] = _ppCardMark[i] = _ppInjChip[i] = _ppSubChip[i] = _ppSubArrowUp[i] = _ppSubArrowDn[i] = null;
                _ppGoalWrap[i] = _ppGoalBall[i] = _ppCondRing[i] = _ppRatingWrap[i] = _ppFaceImg[i] = null;
                _ppGrpLbls[i] = _ppNo[i] = _ppName[i] = _ppSubLbl[i] = _ppBodyBad[i] = _ppGoalCnt[i] = _ppAstLbl[i] = _ppCond[i] = _ppRating[i] = _ppFaceIni[i] = null;
                _ppFaceHas[i] = false; _ppFaceName[i] = null;
            }
            _ppVisible = false;
        }

        private void LogInFmPpMinute(DateTime now)
        {
            if (_ppLogAt == DateTime.MinValue) { _ppLogAt = now; return; }
            if ((now - _ppLogAt).TotalSeconds < 60) return;
            if (_ppOn && _ppFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM pp (lab) last minute: frames {_ppFrames}, shown {_ppShownFrames}, text updates {_ppUpdates}, " +
                    $"our work avg {_ppTicks * 1e6 / f / _ppFrames:0.0} µs/frame, worst {_ppTicksMax * 1000.0 / f:0.00} ms, build {(_ppCreateMs < 0 ? "-" : _ppCreateMs.ToString("0.0"))} ms.");
            }
            _ppLogAt = now;
            _ppTicks = _ppTicksMax = _ppFrames = _ppUpdates = _ppShownFrames = 0;
        }
    }
}
