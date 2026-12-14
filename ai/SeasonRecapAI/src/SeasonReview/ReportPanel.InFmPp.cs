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
    /// infm-ppac-v1 (53): broadcast AC mixed player stats board (340 px @ 1080p) with slanted crest header,
    /// Player of the Match hero row (>= 15'), tactical line groups, 22 px slim rows with 12-step fitness rings
    /// + always-visible fitness numbers + rating underline bars, collapsible bench chips (ReportPanel.InFmPpBench.cs),
    /// and opponent view toggle. Zero per-frame heap allocations.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const int PpMaxRows = 16;
        private const int PpMaxSubLines = 5;
        private const float PpWidth1080 = 340f, PpRightX = 16f, PpTopY = 190f;

        private static readonly Color PpBgTop = new Color(0.071f, 0.075f, 0.090f, 0.97f);
        private static readonly Color PpBorderCol = new Color(1f, 1f, 1f, 0.07f);
        private static readonly Color PpDefaultClub = new Color(0.427f, 0.102f, 0.149f, 1f); // #6d1a26
        private static readonly Color PpDefaultOpp = new Color(0.200f, 0.243f, 0.322f, 1f);  // #333e52
        private static readonly Color PpAmber = new Color(0.949f, 0.694f, 0.204f, 1f);       // #f2b134
        private static readonly Color PpAmberInk = new Color(0.078f, 0.063f, 0.039f, 1f);    // #14100a
        private static readonly Color PpCrestInk = new Color(0.290f, 0.067f, 0.106f, 1f);    // #4a111b
        private static readonly Color PpTextCol = new Color(0.929f, 0.929f, 0.929f, 1f);     // #ededed
        private static readonly Color PpSubtleText = new Color(0.812f, 0.824f, 0.847f, 1f);  // #cfd2d8
        private static readonly Color PpHeroMetaCol = new Color(0.659f, 0.675f, 0.706f, 1f); // #a8acb4
        private static readonly Color PpGrpCol = new Color(0.431f, 0.451f, 0.490f, 1f);      // #6e737d
        private static readonly Color PpPosCol = new Color(0.490f, 0.514f, 0.557f, 1f);      // #7d838e
        private static readonly Color PpFitNumCol = new Color(0.604f, 0.627f, 0.667f, 1f);   // #9aa0aa
        private static readonly Color PpRingTrack = new Color(0.173f, 0.184f, 0.212f, 1f);   // #2c2f36

        // Rating & fitness tiers (ref-16-src-pp4.html)
        private static readonly Color PpGreen = new Color(0.247f, 0.816f, 0.478f, 1f);       // #3fd07a
        private static readonly Color PpLime = new Color(0.651f, 0.824f, 0.353f, 1f);        // #a6d25a
        private static readonly Color PpYellow = new Color(0.910f, 0.773f, 0.278f, 1f);      // #e8c547
        private static readonly Color PpOrange = new Color(1.000f, 0.478f, 0.302f, 1f);      // #ff7a4d
        private static readonly Color PpOrangeRed = new Color(1.000f, 0.420f, 0.369f, 1f);   // #ff6b5e

        private static readonly Color PpCardYellow = new Color(0.949f, 0.816f, 0.141f, 1f);  // #f2d024
        private static readonly Color PpCardRed = new Color(0.898f, 0.282f, 0.302f, 1f);     // #e5484d
        private static readonly Color PpInjBg = new Color(0.941f, 0.541f, 0.141f, 1f);       // #f08a24
        private static readonly Color PpInjFg = new Color(0.082f, 0.082f, 0.082f, 1f);       // #151515
        private static readonly Color PpSubInBg = new Color(0.090f, 0.208f, 0.141f, 1f);     // #173524
        private static readonly Color PpSubInFg = new Color(0.373f, 0.816f, 0.545f, 1f);     // #5fd08b
        private static readonly Color PpSubOffBg = new Color(0.227f, 0.110f, 0.110f, 1f);    // #3a1c1c
        private static readonly Color PpSubOffFg = new Color(1.000f, 0.541f, 0.478f, 1f);    // #ff8a7a

        private float PpWidthNow
        {
            get
            {
                float tk = InFmTextK(), baseW = PpWidth1080 / tk;
                return PpPanelScale() < 0.74f ? Mathf.Max(baseW, (12f / PpPanelScale()) * 24f) : baseW;
            }
        }

        private static float PpPx(float px1080) => px1080 / InFmTextK();
        private static float PpFs(float px1080, bool is720, float minFs) => is720 ? Mathf.Max(px1080 / InFmTextK(), minFs) : (px1080 / InFmTextK());

        private GameObject _ppObject;
        private PanelSettings _ppSettings;
        private VisualElement _ppBoard, _ppHeaderBand, _ppHeaderLine, _ppCrestBox, _ppCrestImg, _ppBodyWrap, _ppMoreRow;
        private VisualElement _ppHeroRow, _ppHeroRing, _ppHeroFaceInner;
        private Label _ppCrestIni, _ppHeaderClub, _ppHeaderTitle, _ppScoreLbl, _ppVsLbl, _ppMinPill, _ppMoreLbl;
        private Label _ppHeroKick, _ppHeroName, _ppHeroMeta, _ppHeroRating;

        private string _ppHeaderClubCache, _ppScoreCache, _ppVsCache, _ppMinCache, _ppMoreCache;
        private string _ppCrestIniCache, _ppHeroNameCache, _ppHeroMetaCache, _ppHeroRatingCache;
        private byte _ppHeroRingKey = 255;
        private bool _ppHeroShown, _ppBuiltThin, _ppBuilt720, _ppBlink;
        private float _ppRtBarMaxW = 40f;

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
        private readonly VisualElement[] _ppCondRing = new VisualElement[PpMaxRows], _ppRatingWrap = new VisualElement[PpMaxRows], _ppRatingBar = new VisualElement[PpMaxRows];
        private readonly Label[] _ppCond = new Label[PpMaxRows], _ppRating = new Label[PpMaxRows];

        private readonly string[] _ppRowRawName = new string[PpMaxRows], _ppNoCache = new string[PpMaxRows], _ppNameCache = new string[PpMaxRows];
        private readonly string[] _ppSubCache = new string[PpMaxRows], _ppBodyCache = new string[PpMaxRows], _ppBodyRaw = new string[PpMaxRows];
        private readonly string[] _ppGoalCntCache = new string[PpMaxRows], _ppAstCache = new string[PpMaxRows];
        private readonly string[] _ppCondCache = new string[PpMaxRows], _ppRatingCache = new string[PpMaxRows];
        private readonly byte[] _ppCardState = new byte[PpMaxRows], _ppBodyTier = new byte[PpMaxRows], _ppRingKey = new byte[PpMaxRows];
        private readonly byte[] _ppRatingTier = new byte[PpMaxRows], _ppCondTier = new byte[PpMaxRows], _ppLineGrp = new byte[PpMaxRows];
        private readonly int[] _ppGoalsCache = new int[PpMaxRows], _ppAssistsCache = new int[PpMaxRows], _ppRtBarPx = new int[PpMaxRows];
        private readonly byte[] _ppSubDirCache = new byte[PpMaxRows];

        private readonly LiveMatch.PlayerSnap[] _ppBuf = new LiveMatch.PlayerSnap[24];
        private readonly int[] _ppOrder = new int[PpMaxRows];
        private readonly int[] _ppPosMask = new int[32];
        private readonly bool[] _ppUsed = new bool[32];

        // Subbed-off pairs populated during PpWebOrder for ReportPanel.InFmPpBench.cs
        private int _ppSubPairCount;
        private readonly int[] _ppSubOffIdx = new int[PpMaxSubLines], _ppSubOnIdx = new int[PpMaxSubLines], _ppSubMin = new int[PpMaxSubLines];

        // Pre-baked procedural textures (0 per-frame work) + async crest / hero face decode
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

        private Texture2D _ppRingEmptyTex, _ppCrestPlateTex, _ppDynCrestPlateTex, _ppAmberLineTex, _ppGrpLineTex, _ppHeroGlowTex, _ppHeroSilTex, _ppBallTex, _ppHdrGradTex;
        private PpClubBandPalette _ppHdrGradPal;

        private string _ppCrestMatchKey;
        private byte _ppCrestTriedMask;
        private readonly int[] _ppCrestBgPacked = { -1, -1 };
        private readonly Texture2D[] _ppCrestTex = new Texture2D[2]; // 0 = home, 1 = away
        private int _ppAppliedCrestSlot = -1;
        private Task<(string Key, (int Slot, int Packed, ArtworkPixels Pix)[] Items)> _ppCrestTask;

        private string _ppHeroAsyncName;
        private Texture2D _ppHeroOwnFaceTex;
        private Task<(string Name, ArtworkImage Img, ArtworkPixels Pix, Exception Err)> _ppHeroFaceTask;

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
                    if (_ppObject != null) HideInFmPp("no live match");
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
                    return;
                }

                string ppKey = _ppKeyCached;
                { int mm = 0; foreach (char ch in raw.Min ?? "") { if (ch < '0' || ch > '9') break; mm = mm * 10 + (ch - '0'); } if (mm >= 3) try { ProbeFmBottom(ppKey); } catch (Exception) { } }
                if (_mvPp.IsClosed(ppKey)) { SetPpVisible(false); return; }

                bool wantThin = _uiThin && !_moveBroken;
                bool want720 = PpPanelScale() < 0.74f;
                if (_ppObject == null || _ppBuiltThin != wantThin || _ppBuilt720 != want720)
                {
                    if (_ppObject != null) HideInFmPp("scale/thin switch");
                    EnqueueBuild("pp", BuildInFmPp, true); return;   // buildspike-v1 (GPT 61): one big build per frame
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
                // Opponent list unavailable yet -> gracefully stay on our side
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
                ApplyPpHeaderBandPalette(bandPal);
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

            string clubUpper = PpHeaderClubLabel(viewedClubRaw);
            SetPpText(_ppHeaderClub, ref _ppHeaderClubCache, clubUpper);
            SetPpText(_ppCrestIni, ref _ppCrestIniCache, PpClubInitial(viewedClubRaw));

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

            // Order players: active 11 (subs take outgoing slot) + extra active subs, grouped by GK/DEF/MID/ATT unless rating sort is active.
            int maxRows = InFmCfg.HasJson && InFmCfg.GetInt("pp", "rows", 16) == 11 ? 11 : PpMaxRows;
            int count = 0;
            PpWebOrder(total, maxRows, ref count);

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
                // Stable group order: 0 골키퍼 -> 1 수비 -> 2 미드필드 -> 3 공격 so each line heading appears at most once.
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

            // Hero row (Player of the Match on viewed side; hidden before 15')
            RefreshPpHero(c.Min, c.Period, count, spoilerHeld);

            bool warnOn = InFmExtraOn("ppwarn");
            _ppBlink = !_ppBlink;
            bool boardFolded = _mvPp.Folded;
            byte prevGrp = 255;

            for (int r = 0; r < PpMaxRows; r++)
            {
                bool show = r < count && !boardFolded;
                var want = show ? DisplayStyle.Flex : DisplayStyle.None;
                if (_ppRows[r].style.display != want) _ppRows[r].style.display = new StyleEnum<DisplayStyle>(want);

                bool showGrp = show && !sortByRat && _ppLineGrp[r] != prevGrp;
                if (show) prevGrp = _ppLineGrp[r];
                var grpWant = showGrp ? DisplayStyle.Flex : DisplayStyle.None;
                if (_ppGrpRows[r].style.display != grpWant) _ppGrpRows[r].style.display = new StyleEnum<DisplayStyle>(grpWant);
                if (showGrp) SetPpText(_ppGrpLbls[r], ref _ppGrpCache[r], PpGroupTitle(_ppLineGrp[r]));

                if (!show) { _ppRowRawName[r] = null; continue; }

                int bufIdx = _ppOrder[r];
                var p = _ppBuf[bufIdx];
                bool samePlayer = _ppRowRawName[r] == p.Name;
                _ppRowRawName[r] = p.Name;

                if (_ppColPos) SetPpText(_ppNo[r], ref _ppNoCache[r], PpResolvePos(bufIdx, p));
                if (!samePlayer) SetPpText(_ppName[r], ref _ppNameCache[r], PpName(p.Name));

                // Card bar (yellow / red)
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
                int onMin = p.On > 0 ? p.On : (bufIdx >= 11 ? p.Mt : 0);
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

                // Goals (non-glyph ball + optional count) & Assists ('A' + optional count)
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

                // Fitness 12-step ring + always-visible fitness number (hidden together if pp.cols turns off 'cond')
                if (_ppColCond)
                {
                    ApplyPpFitnessRing(_ppCondRing[r], ref _ppRingKey[r], p.Cond);
                    SetPpText(_ppCond[r], ref _ppCondCache[r], p.Cond > 0 ? ScoreText(p.Cond) : "-");
                    bool lowBlink = warnOn && p.Cond > 0 && p.Cond < 55 && !p.SubbedOff;
                    byte cTone = lowBlink ? (byte)(_ppBlink ? 3 : 2) : (byte)1;
                    if (cTone != _ppCondTier[r])
                    {
                        _ppCondTier[r] = cTone;
                        _ppCond[r].style.color = new StyleColor(cTone == 3 ? PpCardRed : cTone == 2 ? PpOrangeRed : PpFitNumCol);
                    }
                }

                // Rating colored number + 2 px proportional underline
                if (_ppColRt)
                {
                    SetPpText(_ppRating[r], ref _ppRatingCache[r], p.Rating > 0f ? p.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "-");
                    byte rtTier = PpAcRatingTier(p.Rating);
                    Color rtCol = PpAcRatingColor(rtTier);
                    if (rtTier != _ppRatingTier[r])
                    {
                        _ppRatingTier[r] = rtTier;
                        _ppRating[r].style.color = new StyleColor(rtCol);
                        _ppRatingBar[r].style.display = new StyleEnum<DisplayStyle>(rtTier > 0 ? DisplayStyle.Flex : DisplayStyle.None);
                        if (rtTier > 0) _ppRatingBar[r].style.backgroundColor = new StyleColor(new Color(rtCol.r, rtCol.g, rtCol.b, 0.58f));
                    }
                    int barPx = rtTier == 0 ? 0 : Mathf.RoundToInt(Mathf.Clamp((p.Rating - 5f) / 4f, 0.14f, 1f) * _ppRtBarMaxW);
                    if (barPx != _ppRtBarPx[r])
                    {
                        _ppRtBarPx[r] = barPx;
                        _ppRatingBar[r].style.width = new StyleLength(barPx);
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

            // Update bench chips, subbed-off footer, and opponent toggle strip
            RefreshInFmPpBench(det, total, viewHome, viewOurs, c.MineHome ? c.Away : c.Home, c.MineHome ? c.Home : c.Away);

            SetPpVisible(true);
        }

        private void RefreshPpHero(string minStr, string periodStr, int count, bool spoilerHeld)
        {
            if (_ppHeroRow == null) return;
            bool past15 = PpIsAtLeast15Min(minStr, periodStr);
            int bestIdx = -1;
            float bestRt = 0f;
            int bestGoals = -1, bestAst = -1;

            if (past15 && !_mvPp.Folded)
            {
                for (int r = 0; r < count; r++)
                {
                    var p = _ppBuf[_ppOrder[r]];
                    if (p.SubbedOff || p.Rating <= 0f) continue;
                    int g = spoilerHeld ? 0 : p.Goals;
                    int a = spoilerHeld ? 0 : p.Assists;
                    if (bestIdx < 0 || p.Rating > bestRt + 0.001f ||
                        (Mathf.Abs(p.Rating - bestRt) <= 0.001f && (g > bestGoals || (g == bestGoals && a > bestAst))))
                    {
                        bestIdx = _ppOrder[r];
                        bestRt = p.Rating;
                        bestGoals = g;
                        bestAst = a;
                    }
                }
            }

            bool showHero = bestIdx >= 0;
            if (showHero != _ppHeroShown)
            {
                _ppHeroShown = showHero;
                _ppHeroRow.style.display = new StyleEnum<DisplayStyle>(showHero ? DisplayStyle.Flex : DisplayStyle.None);
            }
            if (!showHero) return;

            var hero = _ppBuf[bestIdx];
            SetPpText(_ppHeroName, ref _ppHeroNameCache, PpName(hero.Name));
            SetPpText(_ppHeroRating, ref _ppHeroRatingCache, hero.Rating.ToString("0.0", CultureInfo.InvariantCulture));
            ApplyPpFitnessRing(_ppHeroRing, ref _ppHeroRingKey, _ppColCond && hero.Cond > 0 ? hero.Cond : 100);

            string pos = PpResolvePos(bestIdx, hero);
            int hg = spoilerHeld ? 0 : hero.Goals;
            int ha = spoilerHeld ? 0 : hero.Assists;
            string meta = pos;
            if (hg > 0) meta += (meta.Length > 0 ? " · " : "") + ScoreText(hg) + "골";
            if (ha > 0) meta += (meta.Length > 0 ? " · " : "") + ScoreText(ha) + "도움";
            if (_ppColCond && hero.Cond > 0) meta += (meta.Length > 0 ? " · " : "") + "체력 " + ScoreText(hero.Cond);
            SetPpText(_ppHeroMeta, ref _ppHeroMetaCache, meta);

            BindPpHeroFace(hero.Name);
        }

        private void BindPpHeroFace(string rawName)
        {
            if (_ppFaceImg[0] == null || _ppFaceIni[0] == null) return;
            PumpPpHeroFaceUpload();

            string nm = rawName?.Trim() ?? "";
            if (_ppFaceHas[0] && string.Equals(_ppFaceName[0], nm, StringComparison.Ordinal)) return;

            Texture2D ft = null;
            if (nm.Length > 0)
            {
                if (!_scorerFaces.TryGetValue(nm, out ft))
                {
                    string sn = ShortPerson(nm);
                    if (sn.Length > 0) _scorerFaces.TryGetValue(sn, out ft);
                }
                if (ft == null && _ppHeroOwnFaceTex != null && string.Equals(_ppHeroAsyncName, nm, StringComparison.OrdinalIgnoreCase))
                    ft = _ppHeroOwnFaceTex;
                if (ft == null && _ppHeroFaceTask == null && !string.Equals(_ppHeroAsyncName, nm, StringComparison.OrdinalIgnoreCase) && LiveHub.FaceByName(nm) is { } fimg)
                {
                    string reqName = nm;
                    _ppHeroAsyncName = reqName;
                    _ppHeroFaceTask = Task.Run(() =>
                    {
                        try
                        {
                            using (DiskWrites.Forbid(PanelRead.Reason))
                            {
                                if (fimg.Bytes == null) throw new InvalidDataException("no hero face");
                                Plugin.LoadArtworkDecoder();
                                return (reqName, fimg, ArtworkPixels.Decode(fimg, 96), (Exception)null);
                            }
                        }
                        catch (Exception e) { return (reqName, fimg, (ArtworkPixels)null, e.GetBaseException()); }
                    });
                }
            }

            _ppFaceName[0] = nm;
            _ppFaceHas[0] = ft != null;
            if (ft != null)
            {
                SetPicture(_ppFaceImg[0], ft);
                _ppFaceImg[0].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex);
                _ppFaceIni[0].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            }
            else
            {
                _ppFaceImg[0].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                _ppFaceIni[0].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex);
                _ppFaceIni[0].text = _ppHeroSilTex != null ? "" : PpInitials(nm);
            }
        }

        private void PumpPpHeroFaceUpload()
        {
            if (_ppHeroFaceTask == null || !_ppHeroFaceTask.IsCompleted) return;
            var done = _ppHeroFaceTask;
            _ppHeroFaceTask = null;
            if (done.IsFaulted || done.IsCanceled || done.Result.Pix == null) return;
            var tex = UploadPicture(done.Result.Img, done.Result.Pix, done.Result.Err);
            if (tex == null) return;
            _ppMatchTextures.Add(tex);
            _ppHeroOwnFaceTex = tex;
            _ppHeroAsyncName = done.Result.Name;
            _ppFaceHas[0] = false; // trigger immediate bind
        }

        private void BuildInFmPp()
        {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFmPp", 2.01f, out var own);
            _ppObject = host; _ppSettings = own;
            root.pickingMode = PickingMode.Ignore;

            ReadPpCols();
            bool is720 = _ppBuilt720 = PpPanelScale() < 0.74f;
            _ppBuiltThin = _uiThin && !_moveBroken;
            float tk = InFmTextK();
            float minFs = 12f / PpPanelScale();

            BakePpUiTextures();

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
            Round(_ppBoard, PpPx(6f));

            // 1. Header band (38 px @ 1080p)
            float hdH = is720 ? Mathf.Max(PpPx(38f), minFs * 2.55f) : PpPx(38f);
            _ppHeaderBand = new VisualElement { pickingMode = PickingMode.Position };
            _ppHeaderBand.style.position = new StyleEnum<Position>(Position.Relative);
            _ppHeaderBand.style.height = new StyleLength(hdH);
            _ppHeaderBand.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppHeaderBand.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ppHeaderBand.style.paddingRight = new StyleLength(PpPx(12f));
                        // applied after header labels & crest box exist

            // Slanted 38x38 yellow crest box
            _ppCrestBox = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppCrestBox.style.width = _ppCrestBox.style.height = new StyleLength(hdH);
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
            _ppCrestIni.style.paddingRight = new StyleLength(PpPx(3f)); // optical centre of slanted trapezoid
            Try(() => _ppCrestIni.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            _ppCrestBox.Add(_ppCrestImg);
            _ppCrestBox.Add(_ppCrestIni);

            // Club kicker + '선수 기록' title stack
            var ttCol = new VisualElement { pickingMode = PickingMode.Ignore };
            ttCol.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            ttCol.style.flexShrink = new StyleFloat(1f);
            Try(() => ttCol.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            _ppHeaderClub = GoalLabel("", PpFs(8.5f, is720, minFs), _ppAppliedBandPal.Kicker, bold: true);
            Try(() => _ppHeaderClub.style.letterSpacing = new StyleLength(new Length(PpPx(1.7f), LengthUnit.Pixel)));
            _ppHeaderTitle = GoalLabel("선수 기록", PpFs(14.5f, is720, minFs), PpTextCol, bold: true);
            ttCol.Add(_ppHeaderClub);
            ttCol.Add(_ppHeaderTitle);

            var hdSpacer = new VisualElement { pickingMode = PickingMode.Ignore };
            hdSpacer.style.flexGrow = new StyleFloat(1f);

            // Right score + 'vs 상대' stack
            var scCol = new VisualElement { pickingMode = PickingMode.Ignore };
            scCol.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            scCol.style.alignItems = new StyleEnum<Align>(Align.FlexEnd);
            scCol.style.flexShrink = new StyleFloat(0f);
            Try(() => scCol.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            _ppScoreLbl = GoalLabel("·", PpFs(15f, is720, minFs), PpTextCol, bold: true);
            Try(() => _ppScoreLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
            _ppVsLbl = GoalLabel("", PpFs(10f, is720, minFs), PpSubtleText, bold: true);
            Try(() => _ppVsLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
            scCol.Add(_ppScoreLbl);
            scCol.Add(_ppVsLbl);

            // Yellow minute pill ('67′')
            _ppMinPill = GoalLabel("", PpFs(12f, is720, minFs), PpAmberInk, bold: true);
            _ppMinPill.style.backgroundColor = new StyleColor(PpAmber);
            Round(_ppMinPill, PpPx(3f));
            Pad(_ppMinPill, PpPx(6f), PpPx(2f));
            _ppMinPill.style.marginLeft = new StyleLength(PpPx(8f));
            _ppMinPill.style.flexShrink = new StyleFloat(0f);
            _ppMinPill.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            Try(() => _ppMinPill.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));

            // Bottom 2 px fading yellow line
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
            _ppHeaderBand.Add(_ppHeaderLine);
            ApplyPpHeaderBandPalette(_ppAppliedBandPal);

            _ppBodyWrap = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppBodyWrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);

            Action<bool> onPpFold = f =>
            {
                if (_ppBodyWrap != null) _ppBodyWrap.style.display = new StyleEnum<DisplayStyle>(f ? DisplayStyle.None : DisplayStyle.Flex);
                if (!f) _ppNextData = DateTime.MinValue;
            };

            int beforeAttach = _ppHeaderBand.childCount;
            _mvPp.AttachHeader(this, _ppHeaderBand, _ppBoard, _ppBoard, look, true, PpRightX, PpTopY, PpWidthNow, onPpFold);
            // Float the hover-only – / × buttons at the top-right corner so 67′ stays flush right when unhovered.
            if (_ppHeaderBand.childCount >= beforeAttach + 2)
            {
                var minB = _ppHeaderBand.ElementAt(beforeAttach);
                var xB = _ppHeaderBand.ElementAt(beforeAttach + 1);
                float btnSz = Mathf.Max(22f, 18f / PpPanelScale());
                FloatPpHeaderBtn(xB, PpPx(3f), btnSz);
                FloatPpHeaderBtn(minB, PpPx(3f) + btnSz + PpPx(4f), btnSz);
            }
            _ppBoard.Add(_ppHeaderBand);

            // 2. Player of the Match Hero Row (32 px face + fitness ring, hidden before 15')
            _ppHeroRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppHeroRow.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _ppHeroRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppHeroRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            Pad(_ppHeroRow, PpPx(12f), PpPx(7f));
            if (_ppHeroGlowTex != null) SetPicture(_ppHeroRow, _ppHeroGlowTex);

            float heroRingSz = PpPx(32f), heroInnerSz = PpPx(26f);
            _ppHeroRing = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppHeroRing.style.width = _ppHeroRing.style.height = new StyleLength(heroRingSz);
            _ppHeroRing.style.marginRight = new StyleLength(PpPx(9f));
            _ppHeroRing.style.flexShrink = new StyleFloat(0f);
            _ppHeroRing.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => _ppHeroRing.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Round(_ppHeroRing, heroRingSz * 0.5f);

            _ppHeroFaceInner = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppHeroFaceInner.style.width = _ppHeroFaceInner.style.height = new StyleLength(heroInnerSz);
            _ppHeroFaceInner.style.backgroundColor = new StyleColor(new Color(0.145f, 0.149f, 0.169f, 1f));
            _ppHeroFaceInner.style.overflow = _hidden;
            _ppHeroFaceInner.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => _ppHeroFaceInner.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Round(_ppHeroFaceInner, heroInnerSz * 0.5f);
            if (_ppHeroSilTex != null) SetPicture(_ppHeroFaceInner, _ppHeroSilTex);

            var heroImg = _ppFaceImg[0] = new VisualElement { pickingMode = PickingMode.Ignore };
            heroImg.style.position = new StyleEnum<Position>(Position.Absolute);
            heroImg.style.left = heroImg.style.top = heroImg.style.right = heroImg.style.bottom = new StyleLength(0f);
            heroImg.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            var heroIni = _ppFaceIni[0] = GoalLabel("", PpFs(10f, is720, minFs), PpHeroMetaCol, bold: true);
            Try(() => heroIni.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            _ppFaceHas[0] = false; _ppFaceName[0] = null;
            for (int r = 1; r < PpMaxRows; r++) { _ppFaceImg[r] = null; _ppFaceIni[r] = null; _ppFaceHas[r] = false; _ppFaceName[r] = null; }

            _ppHeroFaceInner.Add(heroImg);
            _ppHeroFaceInner.Add(heroIni);
            _ppHeroRing.Add(_ppHeroFaceInner);

            var heroTextCol = new VisualElement { pickingMode = PickingMode.Ignore };
            heroTextCol.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            heroTextCol.style.flexGrow = new StyleFloat(1f);
            heroTextCol.style.flexShrink = new StyleFloat(1f);
            _ppHeroKick = GoalLabel("오늘의 선수", PpFs(9f, is720, minFs), PpAmber, bold: true);
            Try(() => _ppHeroKick.style.letterSpacing = new StyleLength(new Length(PpPx(1.6f), LengthUnit.Pixel)));
            _ppHeroName = GoalLabel("", PpFs(14f, is720, minFs), PpTextCol, bold: true);
            _ppHeroMeta = GoalLabel("", PpFs(11f, is720, minFs), PpHeroMetaCol, bold: false);
            heroTextCol.Add(_ppHeroKick);
            heroTextCol.Add(_ppHeroName);
            heroTextCol.Add(_ppHeroMeta);

            _ppHeroRating = GoalLabel("", PpFs(24f, is720, minFs), PpAmber, bold: true);
            _ppHeroRating.style.marginLeft = new StyleLength(PpPx(8f));
            _ppHeroRating.style.flexShrink = new StyleFloat(0f);
            Try(() => _ppHeroRating.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));

            _ppHeroRow.Add(_ppHeroRing);
            _ppHeroRow.Add(heroTextCol);
            _ppHeroRow.Add(_ppHeroRating);
            _ppBodyWrap.Add(_ppHeroRow);

            // 3 & 4. Line headings ('골키퍼 / 수비 / 미드필드 / 공격') + 22 px Player Rows
            float rowH = is720 ? Mathf.Max(PpPx(22f), minFs + 7f) : PpPx(22f);
            float posW = is720 ? Mathf.Max(PpPx(30f), minFs * 2.55f) : PpPx(30f);
            float fitW = is720 ? Mathf.Max(PpPx(24f), minFs * 1.95f) : PpPx(24f);
            float rtW = is720 ? Mathf.Max(PpPx(32f), minFs * 2.35f) : PpPx(32f);
            _ppRtBarMaxW = rtW;
            float ringSz = Mathf.Max(PpPx(20f), rowH - PpPx(2f));   // pp-ring-num-v1 (jacob B '원 안에 숫자')

            // pp-colhead-v1 (jacob 20:23 '선수기록에 위에 체력 평점 같이 적어주고'): small column titles over the number columns,
            // same right edges as the rows (ring+number block, rating block).
            if (_ppColCond || _ppColRt)
            {
                var hdr = new VisualElement { pickingMode = PickingMode.Ignore };
                hdr.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                hdr.style.alignItems = new StyleEnum<Align>(Align.Center);
                hdr.style.paddingLeft = hdr.style.paddingRight = new StyleLength(PpPx(12f));
                hdr.style.paddingTop = new StyleLength(PpPx(4f));
                var hsp = new VisualElement { pickingMode = PickingMode.Ignore }; hsp.style.flexGrow = new StyleFloat(1f); hdr.Add(hsp);
                if (_ppColCond)
                {
                    var hc = GoalLabel("체력", PpFs(8.5f, is720, minFs), PpGrpCol, bold: true);
                    hc.style.width = new StyleLength(ringSz + PpPx(6f)); hc.style.marginLeft = new StyleLength(PpPx(8f)); hc.style.flexShrink = new StyleFloat(0f);
                    Try(() => hc.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
                    hdr.Add(hc);
                }
                if (_ppColRt)
                {
                    var hr = GoalLabel("평점", PpFs(8.5f, is720, minFs), PpGrpCol, bold: true);
                    hr.style.width = new StyleLength(rtW); hr.style.marginLeft = new StyleLength(PpPx(8f)); hr.style.flexShrink = new StyleFloat(0f);
                    Try(() => hr.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
                    hdr.Add(hr);
                }
                _ppBodyWrap.Add(hdr);
            }

            for (int r = 0; r < PpMaxRows; r++)
            {
                // Pre-built tactical line group heading row
                var grp = _ppGrpRows[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                grp.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                grp.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                grp.style.alignItems = new StyleEnum<Align>(Align.Center);
                grp.style.paddingLeft = grp.style.paddingRight = new StyleLength(PpPx(12f));
                grp.style.paddingTop = new StyleLength(PpPx(5f));
                grp.style.paddingBottom = new StyleLength(PpPx(1f));
                var gl = _ppGrpLbls[r] = GoalLabel("", PpFs(8.5f, is720, minFs), PpGrpCol, bold: true);
                gl.style.marginRight = new StyleLength(PpPx(8f));
                gl.style.flexShrink = new StyleFloat(0f);
                Try(() => gl.style.letterSpacing = new StyleLength(new Length(PpPx(1.5f), LengthUnit.Pixel)));
                var gRule = new VisualElement { pickingMode = PickingMode.Ignore };
                gRule.style.flexGrow = new StyleFloat(1f);
                gRule.style.height = new StyleLength(Mathf.Max(1f, PpPx(1f)));
                if (_ppGrpLineTex != null) SetPicture(gRule, _ppGrpLineTex);
                else gRule.style.backgroundColor = new StyleColor(new Color(0.165f, 0.176f, 0.204f, 0.7f));
                grp.Add(gl);
                grp.Add(gRule);
                _ppBodyWrap.Add(grp);
                _ppGrpCache[r] = null;

                // 22 px slim player row
                var row = _ppRows[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                row.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                row.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                row.style.alignItems = new StyleEnum<Align>(Align.Center);
                row.style.height = new StyleLength(rowH);
                row.style.paddingLeft = row.style.paddingRight = new StyleLength(PpPx(12f));

                _ppNo[r] = GoalLabel("", PpFs(9.5f, is720, minFs), PpPosCol, bold: true);
                _ppNo[r].style.width = new StyleLength(posW);
                _ppNo[r].style.marginRight = new StyleLength(PpPx(8f));
                _ppNo[r].style.flexShrink = new StyleFloat(0f);
                if (!_ppColPos) _ppNo[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                _ppName[r] = GoalLabel("", PpFs(12.5f, is720, minFs), PpTextCol, bold: true);
                _ppName[r].style.flexShrink = new StyleFloat(1f);

                // Card rectangle (6x9 px @ 1080p)
                var cardMark = _ppCardMark[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                cardMark.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                cardMark.style.width = new StyleLength(PpPx(6f));
                cardMark.style.height = new StyleLength(PpPx(9f));
                cardMark.style.marginLeft = new StyleLength(PpPx(5f));
                cardMark.style.flexShrink = new StyleFloat(0f);
                Round(cardMark, PpPx(1f));

                // Injury orange '+' chip (non-glyph bars)
                var injChip = _ppInjChip[r] = MakePpPlusChip(PpPx(12f));
                injChip.style.marginLeft = new StyleLength(PpPx(5f));
                injChip.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                // Subbed-on '↑61′' green chip (non-glyph arrow)
                var subChip = _ppSubChip[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                subChip.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                subChip.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                subChip.style.alignItems = new StyleEnum<Align>(Align.Center);
                subChip.style.height = new StyleLength(is720 ? Mathf.Max(PpPx(13.5f), minFs + 2f) : PpPx(13.5f));
                subChip.style.marginLeft = new StyleLength(PpPx(5f));
                subChip.style.flexShrink = new StyleFloat(0f);
                Pad(subChip, PpPx(3.5f), 0f);
                Round(subChip, PpPx(2f));
                _ppSubArrowUp[r] = MakePpArrowIcon(up: true, PpSubInFg, tk);
                _ppSubArrowDn[r] = MakePpArrowIcon(up: false, PpSubOffFg, tk);
                _ppSubArrowDn[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                _ppSubLbl[r] = GoalLabel("", PpFs(8.5f, is720, minFs), PpSubInFg, bold: true);
                subChip.Add(_ppSubArrowUp[r]);
                subChip.Add(_ppSubArrowDn[r]);
                subChip.Add(_ppSubLbl[r]);

                // Bad condition red word ('지침' / '부진')
                _ppBodyBad[r] = GoalLabel("", PpFs(10f, is720, minFs), PpOrangeRed, bold: true);
                _ppBodyBad[r].style.marginLeft = new StyleLength(PpPx(5f));
                _ppBodyBad[r].style.flexShrink = new StyleFloat(0f);
                _ppBodyBad[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                var sp = new VisualElement { pickingMode = PickingMode.Ignore };
                sp.style.flexGrow = new StyleFloat(1f);

                // Goal ball icon (non-glyph) + count
                var gWrap = _ppGoalWrap[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                gWrap.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                gWrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                gWrap.style.alignItems = new StyleEnum<Align>(Align.Center);
                gWrap.style.marginLeft = new StyleLength(PpPx(4f));
                gWrap.style.flexShrink = new StyleFloat(0f);
                var ball = _ppGoalBall[r] = MakePpBallIcon(PpPx(11f));
                _ppGoalCnt[r] = GoalLabel("", PpFs(11f, is720, minFs), PpAmber, bold: true);
                _ppGoalCnt[r].style.marginLeft = new StyleLength(PpPx(1.5f));
                _ppGoalCnt[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                gWrap.Add(ball);
                gWrap.Add(_ppGoalCnt[r]);

                // Assist 'A' badge
                _ppAstLbl[r] = GoalLabel("", PpFs(11f, is720, minFs), PpAmber, bold: true);
                _ppAstLbl[r].style.marginLeft = new StyleLength(PpPx(4f));
                _ppAstLbl[r].style.flexShrink = new StyleFloat(0f);
                _ppAstLbl[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                // 12 px fitness ring + always-visible 11 px fitness number
                var cRing = _ppCondRing[r] = MakePpRingElement(ringSz);
                cRing.style.marginLeft = new StyleLength(PpPx(8f));
                // pp-ring-num-v1: the number sits INSIDE the ring (one cell, value + amount at once)
                _ppCond[r] = GoalLabel("-", PpFs(8.5f, is720, minFs), PpFitNumCol, bold: true);
                _ppCond[r].style.position = new StyleEnum<Position>(Position.Absolute);
                _ppCond[r].style.left = _ppCond[r].style.right = _ppCond[r].style.top = _ppCond[r].style.bottom = new StyleLength(0f);
                _ppCond[r].style.marginLeft = new StyleLength(0f);
                _ppCond[r].style.paddingLeft = _ppCond[r].style.paddingRight = _ppCond[r].style.paddingTop = _ppCond[r].style.paddingBottom = new StyleLength(0f);
                Try(() => _ppCond[r].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                cRing.Add(_ppCond[r]);
                if (!_ppColCond)
                {
                    cRing.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                    _ppCond[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                }

                // 13.5 px colored rating + 2 px bottom proportional bar
                var rtWrap = _ppRatingWrap[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                rtWrap.style.position = new StyleEnum<Position>(Position.Relative);
                rtWrap.style.width = new StyleLength(rtW);
                rtWrap.style.height = new StyleLength(rowH);
                rtWrap.style.marginLeft = new StyleLength(PpPx(8f));
                rtWrap.style.flexShrink = new StyleFloat(0f);
                rtWrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                rtWrap.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => rtWrap.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd));
                if (!_ppColRt) rtWrap.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                _ppRating[r] = GoalLabel("-", PpFs(13.5f, is720, minFs), PpGrpCol, bold: true);
                Try(() => _ppRating[r].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
                var rtBar = _ppRatingBar[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                rtBar.style.position = new StyleEnum<Position>(Position.Absolute);
                rtBar.style.right = new StyleLength(0f);
                rtBar.style.bottom = new StyleLength(PpPx(1.5f));
                rtBar.style.height = new StyleLength(PpPx(2f));
                rtBar.style.width = new StyleLength(0f);
                rtBar.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                Round(rtBar, PpPx(1f));
                rtWrap.Add(_ppRating[r]);
                rtWrap.Add(rtBar);

                row.Add(_ppNo[r]);
                row.Add(_ppName[r]);
                row.Add(cardMark);
                row.Add(injChip);
                row.Add(subChip);
                row.Add(_ppBodyBad[r]);
                row.Add(sp);
                row.Add(gWrap);
                row.Add(_ppAstLbl[r]);
                row.Add(cRing);
                row.Add(rtWrap);
                _ppBodyWrap.Add(row);

                _ppRowRawName[r] = _ppNoCache[r] = _ppNameCache[r] = _ppSubCache[r] = _ppBodyCache[r] = _ppBodyRaw[r] = null;
                _ppGoalCntCache[r] = _ppAstCache[r] = _ppCondCache[r] = _ppRatingCache[r] = null;
                _ppCardState[r] = _ppBodyTier[r] = _ppRingKey[r] = _ppRatingTier[r] = _ppCondTier[r] = _ppSubDirCache[r] = 255;
                _ppGoalsCache[r] = _ppAssistsCache[r] = _ppRtBarPx[r] = -1;
                _ppInjState[r] = _ppDimState[r] = false;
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

            // 5 & 6. Collapsible Bench Section + Opponent View Toggle Strip (ReportPanel.InFmPpBench.cs)
            BuildInFmPpBench(_ppBodyWrap, is720, minFs, tk);

            if (_mvPp.Folded) _ppBodyWrap.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _ppBoard.Add(_ppBodyWrap);
            root.Add(_ppBoard);

            _ppVisible = false; _ppHeroShown = false; _ppHeroRingKey = 255; _ppAppliedCrestSlot = -1;
            _ppHeaderClubCache = _ppScoreCache = _ppVsCache = _ppMinCache = _ppMoreCache = _ppCrestIniCache = null;
            _ppHeroNameCache = _ppHeroMetaCache = _ppHeroRatingCache = null;
            _ppNextData = DateTime.MinValue;
            _ppCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM pp (lab): built AC board inside FM in {_ppCreateMs:0.0} ms, {how}.");
        }

        private static void FloatPpHeaderBtn(VisualElement b, float right, float sz)
        {
            if (b == null) return;
            b.style.position = new StyleEnum<Position>(Position.Absolute);
            b.style.top = new StyleLength(PpPx(2f));
            b.style.right = new StyleLength(right);
            b.style.marginLeft = new StyleLength(0f);
            b.style.width = b.style.height = new StyleLength(sz);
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
                // Too-dark (black/charcoal kit): lift left stop to #2a2d34 -> #1b1d23 -> #101115 + gold underline
                left = new Color(0.165f, 0.176f, 0.204f, 1f);
                mid = new Color(0.106f, 0.114f, 0.137f, 1f);
                right = nearBlack;
            }
            else if (lum > 0.45f && sat < 0.22f)
            {
                // Too-light achromatic (white/silver kit): fall back to signature claret #6d1a26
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
                // Chromatic club colour: darken ~35% (or ~60% for bright yellow/sky-blue) and clamp RelLum <= 0.140
                // so #ededed / #ffffff title text always maintains >= 4.7:1 WCAG contrast across the band.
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

            // Slanted crest cell: club secondary (or kit) if visually distinct from primary/band, else gold #f2b134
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

        private void ApplyPpHeaderBandPalette(PpClubBandPalette pal)
        {
            if (_ppHeaderBand == null || !pal.Valid) return;
            if (_ppHeaderClub != null) _ppHeaderClub.style.color = new StyleColor(pal.Kicker);
            if (_ppVsLbl != null) _ppVsLbl.style.color = new StyleColor(pal.Kicker);
            if (_ppCrestIni != null) _ppCrestIni.style.color = new StyleColor(pal.CrestFg);

            if (_ppHdrGradTex == null || _ppHdrGradPal != pal)
            {
                bool plateChanged = !_ppHdrGradPal.Valid || _ppHdrGradPal.CrestPacked != pal.CrestPacked;
                _ppHdrGradPal = pal;

                var tex = BakePpClubBandGradTex(pal.Left, pal.Mid, pal.Right, "pp-hdr-grad");
                if (tex != null)
                {
                    if (_ppHdrGradTex != null)
                    {
                        try { UnityEngine.Object.Destroy(_ppHdrGradTex); } catch (Exception) { }
                        _ppUiTextures.Remove(_ppHdrGradTex);
                    }
                    _ppHdrGradTex = tex;
                    _ppUiTextures.Add(tex);
                }

                if (_ppCrestBox != null && (plateChanged || _ppDynCrestPlateTex == null))
                {
                    bool isDefaultAmber = pal.CrestR == 242 && pal.CrestG == 177 && pal.CrestB == 52;
                    if (isDefaultAmber && _ppCrestPlateTex != null)
                    {
                        if (_ppDynCrestPlateTex != null)
                        {
                            try { UnityEngine.Object.Destroy(_ppDynCrestPlateTex); } catch (Exception) { }
                            _ppUiTextures.Remove(_ppDynCrestPlateTex);
                            _ppDynCrestPlateTex = null;
                        }
                        SetPicture(_ppCrestBox, _ppCrestPlateTex);
                    }
                    else
                    {
                        var pTex = BakePpSlantedPlateTex(pal.CrestBg, "pp-crest-plate");
                        if (pTex != null)
                        {
                            if (_ppDynCrestPlateTex != null)
                            {
                                try { UnityEngine.Object.Destroy(_ppDynCrestPlateTex); } catch (Exception) { }
                                _ppUiTextures.Remove(_ppDynCrestPlateTex);
                            }
                            _ppDynCrestPlateTex = pTex;
                            _ppUiTextures.Add(pTex);
                            SetPicture(_ppCrestBox, pTex);
                        }
                        else
                        {
                            _ppCrestBox.style.backgroundColor = new StyleColor(pal.CrestBg);
                        }
                    }
                }
            }

            if (_ppHdrGradTex != null) SetPicture(_ppHeaderBand, _ppHdrGradTex);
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

            // Main-thread colour resolution: extract plain (byte R, G, B) primitives before Task.Run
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

            // Fit crest to fill ~92% of the square box (preserving aspect ratio, centered in the trapezoid's optical centre)
            float fit = sz * 0.92f;
            float scale = Math.Min(fit / src.Width, fit / src.Height);
            float dstW = src.Width * scale, dstH = src.Height * scale;
            float offX = (sz * 0.94f - dstW) * 0.5f;
            float offY = (sz - dstH) * 0.5f;

            for (int y = 0; y < sz; y++)
            {
                // ArtworkPixels rows are bottom-up (y = sz-1 is top, y = 0 is bottom)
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
                SetPpText(_ppCrestIni, ref _ppCrestIniCache, PpClubInitial(clubRaw));
            }
        }

        private void BakePpUiTextures()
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
            }

            if (_ppHeroGlowTex == null)
            {
                const int W = 96, H = 24;
                var rgba = new byte[W * H * 4];
                for (int y = 0; y < H; y++)
                {
                    float ny = (y + 0.5f - H * 0.5f) / (H * 0.70f);
                    for (int x = 0; x < W; x++)
                    {
                        float nx = (x + 0.5f) / (W * 0.62f);
                        float d = Mathf.Sqrt(nx * nx + ny * ny);
                        float a = Mathf.Clamp01(1f - d) * 0.14f;
                        int o = (y * W + x) * 4;
                        rgba[o] = 242; rgba[o + 1] = 177; rgba[o + 2] = 52;
                        rgba[o + 3] = (byte)Mathf.RoundToInt(a * 255f);
                    }
                }
                _ppHeroGlowTex = RegisterPpUiTex(W, H, rgba);
            }

            if (_ppHeroSilTex == null)
            {
                const int S = 52;
                var rgba = new byte[S * S * 4];
                for (int y = 0; y < S; y++)
                {
                    // y=0 bottom, y=S-1 top
                    float ny = 1f - (y + 0.5f) / S; // 0 at top, 1 at bottom
                    for (int x = 0; x < S; x++)
                    {
                        float nx = (x + 0.5f) / S;
                        Color bg = Color.Lerp(new Color(0.204f, 0.208f, 0.227f, 1f), new Color(0.114f, 0.118f, 0.133f, 1f), ny);
                        // Head circle at (0.50, 0.38) radius 0.20
                        float hd = Mathf.Sqrt((nx - 0.50f) * (nx - 0.50f) + (ny - 0.38f) * (ny - 0.38f));
                        float hCov = Mathf.Clamp01((0.205f - hd) * S);
                        // Shoulders ellipse at (0.50, 1.02) rx=0.38, ry=0.33
                        float sx = (nx - 0.50f) / 0.38f, sy = (ny - 1.02f) / 0.33f;
                        float sd = Mathf.Sqrt(sx * sx + sy * sy);
                        float sCov = Mathf.Clamp01((1f - sd) * 18f);

                        Color c = bg;
                        if (sCov > 0f) c = Color.Lerp(c, new Color(0.424f, 0.424f, 0.447f, 1f), sCov);
                        if (hCov > 0f) c = Color.Lerp(c, new Color(0.553f, 0.553f, 0.576f, 1f), hCov);

                        int o = (y * S + x) * 4;
                        rgba[o] = (byte)Mathf.RoundToInt(c.r * 255f);
                        rgba[o + 1] = (byte)Mathf.RoundToInt(c.g * 255f);
                        rgba[o + 2] = (byte)Mathf.RoundToInt(c.b * 255f);
                        rgba[o + 3] = 255;
                    }
                }
                _ppHeroSilTex = RegisterPpUiTex(S, S, rgba);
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
            }

            if (_ppRingEmptyTex == null)
            {
                _ppRingEmptyTex = BakePpRingStepTex(PpRingTrack, 0);
                Color[] tiers = { PpOrangeRed, PpYellow, PpGreen };
                for (int t = 0; t < 3; t++)
                {
                    _ppRingTextures[t, 0] = _ppRingEmptyTex;
                    for (int st = 1; st <= 12; st++)
                        _ppRingTextures[t, st] = BakePpRingStepTex(tiers[t], st);
                }
            }
        }

        private Texture2D BakePpRingStepTex(Color arcCol, int step12)
        {
            const int S = 48;
            var rgba = new byte[S * S * 4];
            float cx = S * 0.5f, cy = S * 0.5f, rOut = 23.0f, rIn = 19.5f;   // pp-ring-num-v1: thin stroke, room for the number
            float sweepDeg = Mathf.Clamp(step12, 0, 12) * 30f;

            for (int y = 0; y < S; y++)
            {
                for (int x = 0; x < S; x++)
                {
                    float dx = x + 0.5f - cx, dy = y + 0.5f - cy;
                    float d = Mathf.Sqrt(dx * dx + dy * dy);
                    float aOut = Mathf.Clamp01(rOut + 0.5f - d);
                    float aIn = Mathf.Clamp01(d - (rIn - 0.5f));
                    float ringCov = aOut * aIn;
                    if (ringCov <= 0f) continue;

                    Color c = PpRingTrack;
                    if (step12 >= 12)
                    {
                        c = arcCol;
                    }
                    else if (step12 > 0)
                    {
                        // 0 deg at 12 o'clock (dy > 0), increasing clockwise (dx > 0)
                        float ang = Mathf.Atan2(dx, dy) * Mathf.Rad2Deg;
                        if (ang < 0f) ang += 360f;
                        float arcMix = Mathf.Clamp01((sweepDeg - ang) * 0.5f + 0.5f);
                        c = Color.Lerp(PpRingTrack, arcCol, arcMix);
                    }

                    int o = (y * S + x) * 4;
                    rgba[o] = (byte)Mathf.RoundToInt(c.r * 255f);
                    rgba[o + 1] = (byte)Mathf.RoundToInt(c.g * 255f);
                    rgba[o + 2] = (byte)Mathf.RoundToInt(c.b * 255f);
                    rgba[o + 3] = (byte)Mathf.RoundToInt(ringCov * 255f);
                }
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
                // Fallback border ring if texture upload API is absent
                el.style.borderTopWidth = el.style.borderBottomWidth = el.style.borderLeftWidth = el.style.borderRightWidth = new StyleFloat(Mathf.Max(1.5f, sz * 0.08f));
                el.style.borderTopColor = el.style.borderBottomColor = el.style.borderLeftColor = el.style.borderRightColor = new StyleColor(PpRingTrack);
            }
            return el;
        }

        private void ApplyPpFitnessRing(VisualElement el, ref byte cacheKey, int cond)
        {
            if (el == null) return;
            byte tier = cond >= 90 ? (byte)2 : cond >= 85 ? (byte)1 : (byte)0;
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

        /// <summary>Font-independent '+' injury chip (12x12 px @ 1080p) with zero reliance on ✚ glyphs.</summary>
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

        /// <summary>Font-independent ↑ / ↓ arrow icon built from pixel VisualElements (51 MakeSqUpArrow style).</summary>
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

        private static byte PpAcRatingTier(float r) =>
            r <= 0f ? (byte)0 : r >= 7.5f ? (byte)4 : r >= 6.9f ? (byte)3 : r >= 6.5f ? (byte)2 : (byte)1;

        private static Color PpAcRatingColor(byte tier) =>
            tier == 4 ? PpGreen : tier == 3 ? PpLime : tier == 2 ? PpYellow : tier == 1 ? PpOrange : PpGrpCol;

        private static bool PpIsAtLeast15Min(string min, string period)
        {
            if (!string.IsNullOrEmpty(period) &&
                (period.IndexOf("후반", StringComparison.Ordinal) >= 0 ||
                 period.IndexOf("연장", StringComparison.Ordinal) >= 0 ||
                 period.IndexOf("Second", StringComparison.OrdinalIgnoreCase) >= 0 ||
                 period.IndexOf("Extra", StringComparison.OrdinalIgnoreCase) >= 0))
                return true;
            int n = FirstMinuteNumber(min);
            return n >= 15;
        }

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

        private static string PpHeaderClubLabel(string club)
        {
            string s = ShortClub(club);
            return s.ToUpperInvariant();
        }

        private static string PpClubInitial(string club)
        {
            if (string.IsNullOrWhiteSpace(club)) return "Y";
            string s = club.Trim();
            return s.Substring(0, 1).ToUpperInvariant();
        }

        private static string PpInitials(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return "";
            var w = name.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            return w.Length == 1 ? w[0].Substring(0, 1).ToUpperInvariant() : (w[0].Substring(0, 1) + w[w.Length - 1].Substring(0, 1)).ToUpperInvariant();
        }

        private static string PpName(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return "";
            name = name.Trim();
            if (name.Length <= 11) return name;
            int sp = name.IndexOf(' ');
            if (sp > 0 && sp < name.Length - 1)
            {
                string shortName = name.Substring(0, 1) + ". " + name.Substring(sp + 1).Trim();
                if (shortName.Length <= 16) return shortName;
                int last = name.LastIndexOf(' ');
                string surname = name.Substring(last + 1);
                if (surname.Length <= 16) return surname;
            }
            return name.Length <= 16 ? name : name.Substring(0, 15) + "…";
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
            _ppHeroOwnFaceTex = null;
            _ppHeroAsyncName = null;
            for (int i = 0; i < _ppMatchTextures.Count; i++)
                try { if (_ppMatchTextures[i] != null) UnityEngine.Object.Destroy(_ppMatchTextures[i]); } catch (Exception) { }
            _ppMatchTextures.Clear();
        }

        private void ClearPpUiTextures()
        {
            _ppRingEmptyTex = _ppCrestPlateTex = _ppDynCrestPlateTex = _ppAmberLineTex = _ppGrpLineTex = _ppHeroGlowTex = _ppHeroSilTex = _ppBallTex = _ppHdrGradTex = null;
            _ppHdrGradPal = default; _ppAppliedBandPal = default;
            for (int t = 0; t < 3; t++) for (int s = 0; s <= 12; s++) _ppRingTextures[t, s] = null;
            for (int i = 0; i < _ppUiTextures.Count; i++)
                try { if (_ppUiTextures[i] != null) UnityEngine.Object.Destroy(_ppUiTextures[i]); } catch (Exception) { }
            _ppUiTextures.Clear();
        }

        private void HideInFmPp(string why)
        {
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
            _ppHeroRow = _ppHeroRing = _ppHeroFaceInner = null;
            _ppCrestIni = _ppHeaderClub = _ppHeaderTitle = _ppScoreLbl = _ppVsLbl = _ppMinPill = _ppMoreLbl = null;
            _ppHeroKick = _ppHeroName = _ppHeroMeta = _ppHeroRating = null;
            _ppHeaderClubCache = _ppScoreCache = _ppVsCache = _ppMinCache = _ppMoreCache = _ppCrestIniCache = null;
            _ppHeroNameCache = _ppHeroMetaCache = _ppHeroRatingCache = null;

            for (int i = 0; i < PpMaxRows; i++)
            {
                _ppGrpRows[i] = _ppRows[i] = _ppCardMark[i] = _ppInjChip[i] = _ppSubChip[i] = _ppSubArrowUp[i] = _ppSubArrowDn[i] = null;
                _ppGoalWrap[i] = _ppGoalBall[i] = _ppCondRing[i] = _ppRatingWrap[i] = _ppRatingBar[i] = _ppFaceImg[i] = null;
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
