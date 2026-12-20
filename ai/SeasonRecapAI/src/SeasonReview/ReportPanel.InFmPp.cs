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
    /// ppmix-v1 (GEMINI-67): in-FM player ratings board matching refs/mock.html + mock.css (.B timing tower in Option A clothes) —
    /// 262 px @ 1080p / 244 px @ 720p, solid piece palette + 4 px left club-colour stripe,
    /// (rh+16) club-gradient header with 32 px #f2b134 crest/initial cell + '선수 기록' + minute chip + 2 px gold bottom border,
    /// (rh+10) '오늘의 선수' MVP strip with gold-ringed circular portrait + name + (f+8) #3fd17a rating,
    /// user-orderable column layout (pp.cols), (rh-1) pp-ring-num-v1 fitness rings (>=90 #3fd17a / >=84 #f2b134 / <84 #ff6b6b),
    /// 34x(rh-5) FM-synced rating colour chips (ReportPanel.InFmRatingCol.cs), and always-visible collapsible bench footer.
    /// Zero per-frame allocations; 2 ms sliced hidden build; System.Math only on Task.Run workers.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const int PpMaxRows = 11;
        private readonly byte[] _ppDisplay = new byte[PpMaxRows];

        // ppmix-v1: include packed rating bg/fg so FM preference colour edits update chips in place without rebuilding rows
        private readonly record struct PpRowKey(string Name, string DisplayName, string Position, string Body,
            int Goals, int Assists, int On, int Off, int Condition, float Rating, uint RtBg, uint RtFg,
            bool SubbedOff, bool Red, bool Yellow, bool Injured, bool Warn, bool Blink, uint Ring);
        private readonly PpRowKey?[] _ppRowKeys = new PpRowKey?[PpMaxRows];
        private const int PpMaxSubLines = 5;

        // ppmix-v1: exact mock widths (1080p = 262 px, 720p = 244 px)
        private const float PpWidth1080 = 318f, PpWidth720 = 296f, // pp-wide-v1: +56 for row face + 골·도움 columns (mock 실제경기화면-오늘밤)
           PpWidthUnused = 0f, PpRightX = 16f, PpTopY = 190f;

        // Compact fallback uses the same surface and typography as PP4.
        private static readonly Color PpBgTop = Set51.Panel;
        private static readonly Color PpZebraBg = new Color(1f, 1f, 1f, 0.03f);
        private static readonly Color PpBorderCol = Set51.Line;
        private static readonly Color PpMvpRuleCol = Set51.Line;
        private static readonly Color PpDefaultClub = new Color(0.478f, 0.122f, 0.169f, 1f);     // #7a1f2b
        private static readonly Color PpDefaultOpp = new Color(0.110f, 0.247f, 0.580f, 1f);      // #1c3f94
        private static readonly Color PpAmber = new Color(0.949f, 0.694f, 0.204f, 1f);           // #f2b134
        private static readonly Color PpAmberPillBg = new Color(0.949f, 0.694f, 0.204f, 0.15f);  // rgba(242,177,52,.15)
        private static readonly Color PpAmberInk = new Color(0.078f, 0.063f, 0.039f, 1f);        // #14100a
        private static readonly Color PpCrestInk = new Color(0.294f, 0.067f, 0.098f, 1f);        // #4b1119
        private static readonly Color PpTextCol = Set51.Text;
        private static readonly Color PpSubtleText = Set51.Muted;
        private static readonly Color PpHeroMetaCol = Set51.Muted;
        private static readonly Color PpGrpCol = Set51.Dim;
        private static readonly Color PpPosCol = Set51.Muted;
        private static readonly Color PpFitNumCol = Set51.Text;
        private static readonly Color PpRingTrack = Set51.Line;
        private static readonly Color PpRingInnerBg = Set51.Sub;
        private static readonly Color PpHdrBtnBg = Set51.Cell;
        private static readonly Color PpHdrBtnFg = Set51.Text;

        // ppmix-v1: fitness ring colour tiers (>=90 green #3fd17a, >=84 yellow #f2b134, <84 red #ff6b6b)
        private static readonly Color PpGreen = new Color(0.247f, 0.820f, 0.478f, 1f);           // #3fd17a
        private static readonly Color PpYellow = new Color(0.949f, 0.694f, 0.204f, 1f);          // #f2b134
        private static readonly Color PpRedRing = new Color(1.000f, 0.420f, 0.420f, 1f);         // #ff6b6b
        private static readonly Color PpOrangeRed = new Color(1.000f, 0.420f, 0.420f, 1f);       // #ff6b6b (sibling partial compat)

        // Compatibility rating chip constants retained for sibling partial files
        private static readonly Color PpChipTop = new Color(0.122f, 0.541f, 0.298f, 1f);         // #1f8a4c
        private static readonly Color PpChipGood = new Color(0.235f, 0.604f, 0.373f, 1f);        // #3c9a5f
        private static readonly Color PpChipMid = new Color(0.353f, 0.376f, 0.420f, 1f);         // #5a606b
        private static readonly Color PpChipLow = new Color(0.784f, 0.259f, 0.235f, 1f);         // #c8423c

        // ppmix-v1: mock.css card (#f5c400 / #e5484d) and red '+' injury badge (#e5484d bg, #ffffff cross)
        private static readonly Color PpCardYellow = new Color(0.961f, 0.769f, 0.000f, 1f);      // #f5c400
        private static readonly Color PpCardRed = new Color(0.898f, 0.282f, 0.302f, 1f);         // #e5484d
        private static readonly Color PpInjBg = new Color(0.898f, 0.282f, 0.302f, 1f);           // #e5484d
        private static readonly Color PpInjFg = Color.white;                                     // #ffffff
        private static readonly Color PpSubInBg = new Color(0.090f, 0.208f, 0.141f, 1f);         // #173524
        private static readonly Color PpSubInFg = new Color(0.373f, 0.816f, 0.545f, 1f);         // #5fd08b
        private static readonly Color PpSubOffBg = new Color(0.227f, 0.110f, 0.110f, 1f);        // #3a1c1c
        private static readonly Color PpSubOffFg = new Color(1.000f, 0.541f, 0.478f, 1f);        // #ff8a7a

        private float PpWidthNow => _ppBuiltFour
            ? 380f * Pp4Unit()
            : (PpPanelScale() < .74f ? PpWidth720 / PpPanelScale() : PpPx(PpWidth1080));

        private static float PpPx(float px1080) => px1080 / InFmTextK();
        private static float PpFs(float px1080, bool is720, float minFs) => is720 ? Mathf.Max(px1080 / InFmTextK(), minFs) : (px1080 / InFmTextK());

        // ppmix-v1: converts mock CSS px (1080p .B or 720p .k7 .B) to exact Unity panel units
        private static float PpMixUnit(float px, bool is720) => is720 ? (px / PpPanelScale()) : PpPx(px);

        // pp-tabular-v1: wraps digits and '-'/'–' in fixed-advance <mspace> cells so numeric columns never jitter as values change
        private static string PpTabDigits(string raw, string emWidth = "0.62em")
        {
            if (string.IsNullOrEmpty(raw)) return "";
            return "<mspace=" + emWidth + ">" + raw + "</mspace>";
        }

        // ppmix-v1: user-orderable column slots (Name is always present; Card/Injury attaches right after Name)
        private void PpGaNum(Label l, int v, Color on)
        {
            if (l == null) return;
            try
            {
                l.text = PpTabDigits(v >= 0 ? ScoreText(v) : "—");
                l.style.color = new StyleColor(v > 0 ? on : P4Stock ? new Color(PpPosCol.r, PpPosCol.g, PpPosCol.b, 0.72f) : _ppLook.Muted);
            }
            catch (Exception) { }
        }
        private enum PpColKind : byte { Pos = 0, Name = 1, Ga = 2, Cond = 3, Rt = 4, Body = 5 }
        private readonly PpColKind[] _ppColLayout = new PpColKind[6];
        private int _ppColCount = 5;
        private (string Csv, bool Json, bool Cond, bool Body, bool Injury) _ppBuiltColsSig;

        private GameObject _ppObject;
        private PanelSettings _ppSettings;
        private VisualElement _ppBoard, _ppHeaderBand, _ppHeaderLine, _ppCrestBox, _ppCrestImg, _ppBodyWrap, _ppMvpRow, _ppMvpFace, _ppColHdrRow, _ppMoreRow;
        private Label _ppCrestIni, _ppHeaderClub, _ppHeaderTitle, _ppScoreLbl, _ppVsLbl, _ppMinPill, _ppMvpTagLbl, _ppMvpNameLbl, _ppMvpRtLbl, _ppMoreLbl;

        private string _ppHeaderClubCache, _ppScoreCache, _ppVsCache, _ppMinCache, _ppMvpNameCache, _ppMvpRtCache, _ppMoreCache;
        private string _ppCrestIniCache;
        private byte _ppMvpRtToneCache;
        private float _ppBuiltScale;
        private bool _ppBuiltThin, _ppBuilt720, _ppBlink;

        // Cross-file compatibility arrays referenced by ReportPanel.InFmScorer.cs ClearScorerFaces() (slot 0 = hero face)
        private readonly bool[] _ppFaceHas = new bool[PpMaxRows], _ppInjState = new bool[PpMaxRows], _ppDimState = new bool[PpMaxRows];
        private readonly VisualElement[] _ppFaceImg = new VisualElement[PpMaxRows];
        private readonly Label[] _ppFaceIni = new Label[PpMaxRows];
        private readonly string[] _ppFaceName = new string[PpMaxRows];

        private bool _ppColPos = true, _ppColGoal = true, _ppColAst = true, _ppColCond = true, _ppColBody, _ppColRt = true, _ppColCard = true, _ppColInj = true;

        private readonly VisualElement[] _ppGrpRows = new VisualElement[PpMaxRows], _ppRows = new VisualElement[PpMaxRows];
        private readonly Label[] _ppGrpLbls = new Label[PpMaxRows];
        private readonly string[] _ppGrpCache = new string[PpMaxRows];

        private readonly Label[] _ppNo = new Label[PpMaxRows], _ppName = new Label[PpMaxRows];
        private readonly VisualElement[] _ppNameWrap = new VisualElement[PpMaxRows];
        private readonly VisualElement[] _ppCardMark = new VisualElement[PpMaxRows], _ppInjChip = new VisualElement[PpMaxRows];
        private readonly VisualElement[] _ppBodyCell = new VisualElement[PpMaxRows];
        private readonly Label[] _ppBodyBad = new Label[PpMaxRows];
        private readonly VisualElement[] _ppGaCell = new VisualElement[PpMaxRows], _ppGoalWrap = new VisualElement[PpMaxRows], _ppGoalBall = new VisualElement[PpMaxRows], _ppAstWrap = new VisualElement[PpMaxRows];
        private readonly Label[] _ppGoalCnt = new Label[PpMaxRows], _ppAstLbl = new Label[PpMaxRows];
        // ga-num-v1 (jacob 12-15 "골 어시 색션 만들까 · 거기 숫자로나오게"): own 골 | 도움 number columns with header words.
        private readonly Label[] _ppGNum = new Label[PpMaxRows], _ppANum = new Label[PpMaxRows];
        private readonly VisualElement[] _ppCondCell = new VisualElement[PpMaxRows], _ppCondRing = new VisualElement[PpMaxRows], _ppRatingWrap = new VisualElement[PpMaxRows];
        private readonly Label[] _ppCond = new Label[PpMaxRows], _ppRating = new Label[PpMaxRows];

        private readonly string[] _ppNoCache = new string[PpMaxRows], _ppNameCache = new string[PpMaxRows];
        private readonly string[] _ppBodyCache = new string[PpMaxRows], _ppBodyRaw = new string[PpMaxRows];
        private readonly string[] _ppGoalCntCache = new string[PpMaxRows], _ppAstCache = new string[PpMaxRows];
        private readonly string[] _ppCondCache = new string[PpMaxRows], _ppRatingCache = new string[PpMaxRows];
        private readonly byte[] _ppCardState = new byte[PpMaxRows], _ppBodyTier = new byte[PpMaxRows], _ppRingKey = new byte[PpMaxRows];
        private readonly byte[] _ppCondTier = new byte[PpMaxRows];
        private readonly uint[] _ppRatingBgCache = new uint[PpMaxRows], _ppRatingFgCache = new uint[PpMaxRows];
        private readonly int[] _ppGoalsCache = new int[PpMaxRows], _ppAssistsCache = new int[PpMaxRows];

        // UI retains its own arrays between samples and through cancelled paints.
        private readonly LiveMatch.PlayerSnap[] _ppBuf = new LiveMatch.PlayerSnap[24];
        private int _ppSubPairCount;
        private readonly int[] _ppSubOffIdx = new int[PpMaxSubLines], _ppSubOnIdx = new int[PpMaxSubLines],
            _ppSubMin = new int[PpMaxSubLines];

        // Pre-baked procedural textures (0 per-frame work) + async crest & MVP portrait decode
        private readonly List<Texture2D> _ppUiTextures = new();
        private readonly List<Texture2D> _ppMatchTextures = new();
        private readonly Texture2D[,] _ppRingTextures = new Texture2D[8, 13];   // cond-fm-v1: up to 8 ring colours (FM's own, read from its card bar, or FM's default 5)
        private readonly List<Color> _ppCondPal = new List<Color>(8);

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

        private Texture2D _ppRingEmptyTex, _ppCrestPlateTex, _ppAmberLineTex, _ppGrpLineTex, _ppBallTex, _ppMvpGradTex, _ppMvpAvatarTex;
        private readonly (PpClubBandPalette Palette, Texture2D Gradient, Texture2D Plate)[] _ppBands =
            new (PpClubBandPalette, Texture2D, Texture2D)[2];

        private string _ppCrestMatchKey, _ppCrestDate;
        private byte _ppCrestTriedMask;
        private readonly int[] _ppCrestBgPacked = { -1, -1 };
        private readonly Texture2D[] _ppCrestTex = new Texture2D[2]; // 0 = home, 1 = away
        private int _ppAppliedCrestSlot = -1;
        private Task<(string Key, (int Slot, int Packed, ArtworkPixels Pix)[] Items)> _ppCrestTask;

        // ppmix-v1: async circular MVP facepack portrait cache (falls back to _ppMvpAvatarTex)
        private readonly Dictionary<string, Texture2D> _ppMvpFaceTexMap = new(StringComparer.Ordinal);
        private readonly HashSet<string> _ppMvpFaceTried = new(StringComparer.Ordinal);
        private Task<(string MatchKey, string PlayerKey, ArtworkPixels Pix)> _ppMvpFaceTask;
        private string _ppAppliedMvpFaceKey;

        private bool _ppBroken, _ppVisible, _ppKickedOff;
        private int _ppErrCount;
        private string _ppHomeRaw, _ppAwayRaw, _ppKeyCached, _ppErrMatch, _ppFreshState;
        private PpClubBandPalette _ppAppliedBandPal;
        private DateTime _ppNextData = DateTime.MinValue, _ppLogAt = DateTime.MinValue, _ppRetryAt = DateTime.MinValue, _ppDiagAt = DateTime.MinValue;

        private long _ppTicks, _ppTicksMax, _ppFrames, _ppUpdates, _ppShownFrames;
        private double _ppCreateMs = -1;

        // ppmix-v1: current effective signature for pp.cols so changes rebuild the board immediately
        private (string Csv, bool Json, bool Cond, bool Body, bool Injury) CurrentPpColsSig()
        {
            if (InFmCfg.HasJson)
            {
                string csv = InFmCfg.GetStr("pp", "cols", null);
                return (csv, true, csv == null && InFmCfg.GetBool("pp", "cond", true), false, false);
            }
            return (null, false, false, _infmNamed.Contains("ppbody"), InFmExtraOn("ppinj"));
        }

        // ppmix-v1: reads on/off state + ordered column array from pp.cols (default = pos, name(+card), ga, cond, rt; body off)
        private void ReadPpCols()
        {
            _ppBuiltColsSig = CurrentPpColsSig();
            string csv = InFmCfg.HasJson ? InFmCfg.GetStr("pp", "cols", null) : null;

            _ppColPos = _ppColGoal = _ppColAst = _ppColCond = _ppColBody = _ppColRt = _ppColCard = _ppColInj = false;
            _ppColCount = 0;

            void AddSlot(PpColKind kind)
            {
                for (int i = 0; i < _ppColCount; i++) if (_ppColLayout[i] == kind) return;
                if (_ppColCount < _ppColLayout.Length) _ppColLayout[_ppColCount++] = kind;
            }

            if (csv == null)
            {
                _ppColPos = _ppColGoal = _ppColAst = _ppColRt = _ppColCard = true;
                _ppColInj = InFmExtraOn("ppinj");
                _ppColCond = !InFmCfg.HasJson || InFmCfg.GetBool("pp", "cond", true);
                _ppColBody = _infmNamed.Contains("ppbody");

                AddSlot(PpColKind.Pos);
                AddSlot(PpColKind.Name);
                if (_ppColBody) AddSlot(PpColKind.Body);
                AddSlot(PpColKind.Ga);
                if (_ppColCond) AddSlot(PpColKind.Cond);
                AddSlot(PpColKind.Rt);
                return;
            }

            string[] parts = csv.Split(',', StringSplitOptions.RemoveEmptyEntries);
            bool isLegacy = false;
            for (int i = 0; i < parts.Length; i++)
            {
                string t = parts[i].Trim();
                if (t.Equals("goal", StringComparison.OrdinalIgnoreCase) ||
                    t.Equals("ast", StringComparison.OrdinalIgnoreCase) ||
                    t.Equals("inj", StringComparison.OrdinalIgnoreCase))
                {
                    isLegacy = true;
                    break;
                }
            }

            if (isLegacy)
            {
                bool HasLegacy(string k)
                {
                    for (int i = 0; i < parts.Length; i++)
                        if (parts[i].Trim().Equals(k, StringComparison.OrdinalIgnoreCase)) return true;
                    return false;
                }
                _ppColPos = HasLegacy("pos");
                _ppColCard = HasLegacy("card");
                _ppColInj = HasLegacy("inj") || _ppColCard;
                _ppColGoal = HasLegacy("goal") || HasLegacy("ga");
                _ppColAst = HasLegacy("ast") || HasLegacy("ga");
                _ppColCond = HasLegacy("cond");
                _ppColRt = HasLegacy("rt");
                _ppColBody = HasLegacy("body");

                if (_ppColPos) AddSlot(PpColKind.Pos);
                AddSlot(PpColKind.Name);
                if (_ppColBody) AddSlot(PpColKind.Body);
                if (_ppColGoal || _ppColAst) AddSlot(PpColKind.Ga);
                if (_ppColCond) AddSlot(PpColKind.Cond);
                if (_ppColRt) AddSlot(PpColKind.Rt);
                return;
            }

            bool placedName = false;
            for (int i = 0; i < parts.Length; i++)
            {
                string t = parts[i].Trim();
                if (t.Equals("pos", StringComparison.OrdinalIgnoreCase))
                {
                    _ppColPos = true;
                    AddSlot(PpColKind.Pos);
                }
                else if (t.Equals("name", StringComparison.OrdinalIgnoreCase))
                {
                    placedName = true;
                    AddSlot(PpColKind.Name);
                }
                else if (t.Equals("card", StringComparison.OrdinalIgnoreCase))
                {
                    _ppColCard = _ppColInj = true;
                    if (!placedName) { placedName = true; AddSlot(PpColKind.Name); }
                }
                else if (t.Equals("ga", StringComparison.OrdinalIgnoreCase))
                {
                    _ppColGoal = _ppColAst = true;
                    AddSlot(PpColKind.Ga);
                }
                else if (t.Equals("cond", StringComparison.OrdinalIgnoreCase))
                {
                    _ppColCond = true;
                    AddSlot(PpColKind.Cond);
                }
                else if (t.Equals("rt", StringComparison.OrdinalIgnoreCase))
                {
                    _ppColRt = true;
                    AddSlot(PpColKind.Rt);
                }
                else if (t.Equals("body", StringComparison.OrdinalIgnoreCase))
                {
                    _ppColBody = true;
                    AddSlot(PpColKind.Body);
                }
            }

            if (!placedName)
            {
                int insertAt = 0;
                for (int i = 0; i < _ppColCount; i++)
                {
                    if (_ppColLayout[i] == PpColKind.Pos) { insertAt = i + 1; break; }
                }
                if (_ppColCount < _ppColLayout.Length)
                {
                    for (int i = _ppColCount; i > insertAt; i--) _ppColLayout[i] = _ppColLayout[i - 1];
                    _ppColLayout[insertAt] = PpColKind.Name;
                    _ppColCount++;
                }
            }
        }

        private static readonly string[] PpBadWords = { "부진", "나쁨", "좋지 않", "형편", "poor", "bad", "awful", "불만", "불안", "화남", "화가", "분노", "짜증", "실망", "위축", "긴장", "겁", "unhappy", "nervous", "angry", "frustrat", "annoy", "anxious", "subdued" };
        private static readonly string[] PpGoodWords = { "좋음", "훌륭", "뛰어", "good", "excellent", "great", "의욕", "자신", "좋아", "집중", "침착", "당당", "기뻐", "만족", "motivat", "confident", "focus", "happy", "calm", "delight" };
        private static readonly string[] PpTiredWords = { "지쳐", "피곤", "답답", "힘들", "무기력", "tired", "fatigu", "jaded", "listless" };

        private static byte PpBodyTone(string t)
        {
            if (string.IsNullOrEmpty(t)) return 0;
            static bool Any(string s, string[] ks) { foreach (var k in ks) if (s.IndexOf(k, StringComparison.OrdinalIgnoreCase) >= 0) return true; return false; }
            if (Any(t, PpBadWords)) return 3;
            if (Any(t, PpGoodWords)) return 1;
            if (Any(t, PpTiredWords)) return 2;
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
                    _ppHomeRaw = _ppAwayRaw = _ppKeyCached = null;
                    _ppKickedOff = false;
                    return;
                }

                var raw = card.Value;
                if (OverlayMatchKey == null) { SetPpVisible(false); return; }
                if (_ppKeyCached != OverlayMatchKey)
                {
                    SetPpVisible(false); // also detaches any outstanding row worker
                    _ppKeyCached = OverlayMatchKey;
                    _ppKickedOff = false;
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
                    // pp-prebuild-v1: build the board, hidden, before kick-off
                    if (!_ppKickedOff && !_open && (_ppObject == null || _ppSteps != null) && !_mvPp.IsClosed(_ppKeyCached)) EnqueueBuild("pp", _ppBuildAction ??= BuildInFmPp, true);
                    return;
                }

                // A prebuilt board needs neither a fresh snapshot nor a row job yet.
                if (R3KickHold()) return;
                string ppKey = _ppKeyCached;
                { int mm = 0; foreach (char ch in raw.Min ?? "") { if (ch < '0' || ch > '9') break; mm = mm * 10 + (ch - '0'); } if (mm >= 3 && InFmBottomProbe) try { ProbeFmBottom(ppKey); } catch (Exception) { } }
                if (_mvPp.IsClosed(ppKey)) { SetPpVisible(false); return; }

                bool wantThin = _uiThin && !_moveBroken;
                bool want720 = PpPanelScale() < 0.74f;
                bool wantFour = !_infmNamed.Contains("-fotmob4");
                // ppmix-v1: rebuild cleanly if scale, thin mode, or pp.cols selection/order changed
                if (_ppObject != null && (_ppBuiltFour != wantFour || _ppBuiltThin != wantThin || _ppBuilt720 != want720
                    || (_ppBuiltFour && Math.Abs(_ppBuiltScale - PpPanelScale()) > .001f)
                    || ((_sevenId == null || !_mvPp.Folded) && now >= _ppNextData && _ppBuiltColsSig != CurrentPpColsSig())))
                    HideInFmPp("scale/thin/cols switch");
                if (_ppObject == null || _ppSteps != null)
                {
                    EnqueueBuild("pp", _ppBuildAction ??= BuildInFmPp, true); return;
                }

                _mvPp.Tick(this, ppKey, _ppVisible, _ppCloseAction ??= () => SetPpVisible(false));
                if (_mvPp.IsClosed(ppKey)) return;
                if (_sevenId != null && _mvPp.Folded)
                {
                    _pp4?.Follow?.Clear();
                    // Leave the handle live. Discard unpublished rows and don't ask for new players.
                    if (_ppPending != null) DropPpData();
                    _ppNextData = default;
                    SetPpVisible(true);
                    return;
                }
                TickInFmPpBench();
                TickPpOverlapWhy(ppKey, now);   // pp-overlap-why-v1 (lab, log only)
                if (_pp4?.RepeatScroll == true) ApplyPp4Scroll(_pp4, false);

                var c = HoldForSpoiler(now, raw);
                bool spoilerHeld = InFmStatsHeld;
                if (spoilerHeld)
                {
                    TickHeldPp(now, raw.Min);
                    if (_ppVisible) _ppShownFrames++;
                    return;
                }

                // Only today's board, side, spoiler gate and selection may publish.
                // A click sets NextData to default. Discard, never wait for, a superseded worker.
                if (_ppPending is { } pending && (_ppNextData == default || now >= _ppNextData || pending.Home != c.Home ||
                    pending.Away != c.Away || !pending.ViewOurs || pending.Held != spoilerHeld ||
                    c.Hs != pending.Hs || c.As != pending.As || pending.ViewHome != (pending.ViewOurs == c.MineHome) ||
                    pending.Detail.date != LiveMatch.MatchNow?.date))
                {
                    DropPpData();
                    _ppNextData = default;
                }
                if (_ppPending == null && now >= _ppNextData && TryInFmWork(InFmWork.Pp))
                {
                    _ppNextData = now.AddMilliseconds(1000);
                    c.Min = LiveMatch.BoardClock(raw.Min, now, true);
                    _ppFreshState = LiveMatch.RequestFreshPlayers(now);
                    RefreshInFmPpData(now, c, spoilerHeld);
                }
                // Capture and the first UI slice never consume the same frame.
                else if (_ppPaint != null || _ppShape?.IsCompleted == true)
                    EnqueueBuild("ppRows", _ppAdvance ??= AdvancePpData, true);
                // Data is sampled at 1 Hz. Only advance an active digit roll on the UI tick.
                if (_pp4?.Rolling == true) TickPp4Counters(_pp4, Stopwatch.GetTimestamp());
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
                    _ppTickSpent = spent;
                    _ppTicks += spent;
                    if (spent > _ppTicksMax) _ppTicksMax = spent;
                    LogInFmPpMinute(now);
                }
                catch (Exception) { }
            }
        }

        // ppmix-v1: extracts first letter of club abbreviation ('B' for Bradford / BRA)
        private static string PpCrestLetter(string clubRaw)
        {
            string code = NoEmoji(Short3Club(clubRaw) ?? "").Trim();
            if (code.Length == 0) code = NoEmoji(clubRaw ?? "").Trim();
            return code.Length > 0 ? code.Substring(0, 1).ToUpperInvariant() : "B";
        }

        // A held frame may update the clock and replay a user's tab/detail change
        // from an already completed, detached snapshot. Never start a new sample.
        private PpData _ppReleased;
        private void TickHeldPp(DateTime now, string minute)
        {
            var d = _ppReleased;
            if (_ppPending != null && (!ReferenceEquals(_ppPending, d) || _ppNextData == default))
                DropPpData();
            if (d == null || d.Home != _ppHomeRaw || d.Away != _ppAwayRaw ||
                d.Detail.date != LiveMatch.MatchNow?.date || d.Four != (_pp4 != null))
            {
                SetPpVisible(false);
                return;
            }
            if (_ppPaint != null)
            {
                EnqueueBuild("ppRows", _ppAdvance ??= AdvancePpData, true);
                return;
            }
            if (now >= _ppNextData && TryInFmWork(InFmWork.Pp))
            {
                bool redraw = _ppNextData == default;
                // Expire an old row cue even while the release gate holds the
                // same snapshot. Do not resample or reopen a dismissed piece.
                if (_pp4 != null && _pp4.SignalUntil != default && now >= _pp4.SignalUntil)
                {
                    _pp4.SignalUntil = default;
                    redraw = true;
                }
                _ppNextData = now.AddSeconds(1);
                d.Min = LiveMatch.BoardClock(minute, now, false);
                UpdatePpMinute(d.Min);
                if (redraw)
                {
                    d.NextAt = _ppNextData;
                    _ppPending = d;
                    _ppPaint = PaintPpData(d).GetEnumerator();
                }
            }
            if (_pp4?.Rolling == true) TickPp4Counters(_pp4, Stopwatch.GetTimestamp());
        }

        private void UpdatePpMinute(string minute)
        {
            if (_pp4 is { } v)
            {
                int colon = minute?.IndexOf(':') ?? -1;
                string text = colon > 0 ? minute.Substring(0, colon) : minute;
                SetPpText(v.Min, ref v.MinCache, PpTabDigits(FormatMinute(text)?.Replace("<", "").Replace(">", "")));
                return;
            }
            string mn = FormatMinute(minute) ?? "";
            if (mn != _ppMinCache)
            {
                var mw = mn.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
                if (_ppMinPill.style.display != mw) _ppMinPill.style.display = new StyleEnum<DisplayStyle>(mw);
            }
            SetPpText(_ppMinPill, ref _ppMinCache, mn);
        }

        private void RefreshInFmPpData(
            DateTime now,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c,
            bool spoilerHeld)
        {
            using var timer = TimeHitch("pp", nameof(RefreshInFmPpData));
            long started = Stopwatch.GetTimestamp();
            var det = LiveMatch.MatchNow;
            if (c.Home != _ppHomeRaw || c.Away != _ppAwayRaw ||
                (_ppCrestMatchKey != null && (_ppCrestDate ?? "") != (det?.date ?? "")))
            {
                SetPpVisible(false);
                _ppHomeRaw = c.Home; _ppAwayRaw = c.Away;
                ClearPpMatchTextures();
            }
            if (det == null) { SetPpVisible(false); return; }
            if (_ppVisible && _ppBuiltFour && _ppColCond && !_ppRingLayoutLogged) LogPpRingLayout();
            if (spoilerHeld) return;
            var data = _ppPool.Rent(_ppReleased);
            if (data == null) { _ppNextData = now.AddMilliseconds(50); return; }
            data.Home = c.Home; data.Away = c.Away; data.Hs = c.Hs; data.As = c.As; data.Min = c.Min;
            data.Held = spoilerHeld; data.Four = _pp4 != null; data.Body = _ppColBody;
            // Both board layouts are scoped to our club, even for away fixtures.
            bool viewHome = c.MineHome;
            int total = LiveMatch.CopyOurMen(data.Players);
            if (total <= 0) { _ppPool.Release(); SetPpVisible(false); return; }

            if (now >= _ppDiagAt)
            {
                _ppDiagAt = now.AddSeconds(60);
                try { Plugin.L.LogInfo("[pp-diag] board min " + c.Min + " · side ours · flags " + (LiveHub.Flags ?? "-") + " · " + data.Players[0].Name + " cond " + data.Players[0].Cond + " rt " + data.Players[0].Rating.ToString("0.0", CultureInfo.InvariantCulture) + " · " + (total > 3 ? data.Players[3].Name + " cond " + data.Players[3].Cond : "") + " · fresh " + _ppFreshState); } catch (Exception) { }
            }

            QueuePpSnapshot(data, det, total, viewHome, true);
            _ppSampleMs = (Stopwatch.GetTimestamp() - started) * 1000d / Stopwatch.Frequency;
        }

        private void QueuePpSnapshot(PpData data, LiveMatch.Detail det, int total, bool viewHome, bool viewOurs)
        {
            data.CopyDetail(det);
            // Existing club-scoped tactics cache only. No new request or FM binding.
            if (data.Four && viewOurs && _pp4?.Tab == 1 && !data.Held)
            {
                data.PossessionJson = MyTactic.Json;
                MyTactic.AskDaily();   // pp-form-fb-v1: the board's 포메이션 tab wants FM's 공 소유 시 sample: read 내 전술 once per game day (never in a match)
            }
            data.NextAt = _ppNextData;
            if (data.Four)
            {
                // PpFour may reassign an own goal to the opposite side. Resolve both
                // incident feeds once, preserving their original unexpanded names.
                void AddAliases(List<LiveMatch.Inc> incidents)
                {
                    if (incidents == null) return;
                    foreach (var item in incidents)
                    {
                        string raw = item?.p;
                        if (string.IsNullOrEmpty(raw) || data.Aliases.ContainsKey(raw)) continue;
                        data.Aliases[raw] = LiveHub.FullName(raw) ?? raw;
                    }
                }
                AddAliases(data.Detail.hInc);
                AddAliases(data.Detail.aInc);
            }
            data.Total = total;
            data.ViewOurs = viewOurs;
            data.ViewHome = viewHome;
            data.ByRating = data.Four ? _pp4.ByRating : InFmCfg.HasJson && InFmCfg.GetStr("pp", "sort", "pos") == "rat";
            for (int i = 0; i < total; i++)
            {
                var p = data.Players[i];
                data.Full[i] = LiveHub.FullName(p.Name) ?? p.Name;
                if (p.PosMask <= 0 || p.PosMask % 32768 == 0) data.Fallback[i] = LiveHub.PosByName(p.Name);
                if (!data.Four && i < 11 && p.SubbedOff && (!p.Red || p.Off > 0))
                    data.Sent[i] = SubWrite.SentIn(data.Full[i]) ?? SubWrite.SentIn(p.Name);
            }
            _ppPaintMs = _ppMaxSlice = 0;
            _ppTurns = _ppWrites = _ppSkips = 0;
            _ppPending = data;
            _ppShape = _ppPool.Track(Task.Run(data.Work));
        }

        private IEnumerable<(string Piece, string Op)> PaintPpData(PpData c)
        {
            var det = c.Detail;
            bool viewHome = c.ViewHome, viewOurs = c.ViewOurs;
            c.Players.CopyTo(_ppBuf, 0);
            PpClubBandPalette bandPal = ResolvePpClubBandPalette(det, viewHome, viewOurs, preferCrest: _ppBuiltFour);
            if (bandPal != _ppAppliedBandPal)
            {
                _ppAppliedBandPal = bandPal;
                ApplyPpHeaderBandPalette(bandPal, viewOurs);
            }

            // Async club crest decode & slot binding
            string crestMk = _ppCrestMatchKey ?? ((c.Home ?? "") + "|" + (c.Away ?? "") + "|" + (det?.date ?? ""));
            yield return ("pp", "HeaderPalette");
            _ppCrestMatchKey = crestMk;
            _ppCrestDate = det?.date;
            PumpPpCrestDecode(crestMk, det, c.Home, c.Away, viewHome == viewOurs);
            yield return ("pp", "Crest");

            if (_pp4 != null)
            {
                foreach (var stage in RefreshPp4(c)) yield return stage;
                PumpPpRowFaces(crestMk);
                yield return ("pp", "Faces");
                SetPpVisible(true);
                yield break;
            }

            foreach (var stage in BindMixData(c, crestMk)) yield return stage;
        }

        private IEnumerable<(string Piece, string Op)> BindMixData(PpData c, string crestMk)
        {
            bool viewHome = c.ViewHome, viewOurs = c.ViewOurs, spoilerHeld = c.Held;
            string viewedClubRaw = viewHome ? c.Home : c.Away;
            int crestSlot = viewHome ? 0 : 1;
            ApplyPpCrestVisual(crestSlot, viewedClubRaw);

            // ppmix-v1: header shows only crest/letter + '선수 기록' + minute chip (no score)
            UpdatePpMinute(c.Min);

            var mvp = _ppBuf[c.Best];
            SetPpText(_ppMvpNameLbl, ref _ppMvpNameCache, mvp.HasRating ? c.Display[c.Best] : "—");
            string mvpRtTxt = c.Rating[c.Best];
            SetPpText(_ppMvpRtLbl, ref _ppMvpRtCache, mvpRtTxt);
            byte mvpTone = mvp.Rating > 0f ? (byte)2 : (byte)1;
            if (mvpTone != _ppMvpRtToneCache && _ppMvpRtLbl != null)
            {
                _ppMvpRtToneCache = mvpTone;
                _ppMvpRtLbl.style.color = new StyleColor(P4Stock ? (mvpTone == 2 ? PpGreen : PpPosCol)
                    : (mvpTone == 2 ? _ppLook.Accent : _ppLook.Muted));
            }
            PumpAndApplyPpMvpFace(crestMk, mvp.HasRating ? mvp.Name : null);
            yield return ("pp", "Mvp");
            PumpPpRowFaces(crestMk);   // pp-rowface-v1
            yield return ("pp", "Faces");

            int count = c.Count;
            bool warnOn = InFmExtraOn("ppwarn");
            _ppBlink = !_ppBlink;
            bool boardFolded = _mvPp.Folded;

            for (int r = 0; r < PpMaxRows; r++)
            {
                bool show = r < count && !boardFolded;
                byte display = show ? (byte)1 : (byte)0;
                if (_ppDisplay[r] != display)
                {
                    _ppRows[r].style.display = new StyleEnum<DisplayStyle>(show ? DisplayStyle.Flex : DisplayStyle.None);
                    _ppDisplay[r] = display;
                }
                if (!show) continue;

                int bufIdx = c.Order[r];
                var p = _ppBuf[bufIdx];
                int onMin = p.On > 0 ? p.On : (bufIdx >= 11 ? p.Mt : 0);
                string pos = _ppColPos ? c.Position[bufIdx] : null;
                string dispName = c.Display[bufIdx];
                bool blink = !_ppLook.Family && warnOn && p.LowCondition && _ppBlink;   // card-plain-v1 (jacob 12-15 01:58 KST '카드나오면 반짝이는거말고 그냥 노란색'): a card never blinks

                // ppmix-v1: resolve live FM rating chip colour (or FM default fallback) per tick
                Color rtBg = Color.clear, rtFg = PpPosCol;
                uint rtBgPack = 0, rtFgPack = 0;
                if (_ppColRt)
                {
                    if (_ppLook.Family) P4RatingColours(p.Rating, out rtBg, out rtFg);
                    else ResolvePpRatingChipColours(p.Rating, out rtBg, out rtFg);
                    rtBgPack = PackPpColor32(rtBg);
                    rtFgPack = PackPpColor32(rtFg);
                }

                var key = new PpRowKey(p.Name, dispName, pos, p.Body, spoilerHeld || !p.HasGoals ? -1 : p.Goals,
                    spoilerHeld || !p.HasAssists ? -1 : p.Assists, onMin, p.Off, p.Cond, p.Rating, rtBgPack, rtFgPack,
                    p.SubbedOff, p.Red, p.Yellow, p.Injured, warnOn, blink,
                    _ppColCond && p.Cond > 0 ? PackPpColor32(PpCondColour(p.Cond)) : 0);
                if (_ppRowKeys[r] == key) { _ppSkips++; continue; }
                _ppWrites++;
                BindMixRow(r, c, bufIdx, key, rtBg, rtFg);
                _ppRowKeys[r] = key;
                yield return ("pp", "BindMixRow");
            }

            _ppSubPairCount = c.Pairs;
            c.SubOn.CopyTo(_ppSubOnIdx, 0);
            c.SubOff.CopyTo(_ppSubOffIdx, 0);
            c.SubMin.CopyTo(_ppSubMin, 0);
            RefreshInFmPpBench(c.Detail, c.Total, viewHome, viewOurs);
            yield return ("pp", "Bench");
            SetPpVisible(true);
        }

        private void BindMixRow(int r, PpData c, int bufIdx, PpRowKey key, Color rtBg, Color rtFg)
        {
            var p = c.Players[bufIdx];

            if (_ppColPos) SetPpText(_ppNo[r], ref _ppNoCache[r], key.Position);
            SetPpText(_ppName[r], ref _ppNameCache[r], key.DisplayName);
            PpRowFace(r, p.Name);   // pp-rowface-v1

            // ppmix-v1: only yellow/red card rectangle and red '+' injury badge sit immediately after player name
            byte cardState = !_ppColCard ? (byte)0 : p.Red ? (byte)2 : p.Yellow ? (byte)1 : (byte)0;
            if (cardState != _ppCardState[r])
            {
                _ppCardState[r] = cardState;
                _ppCardMark[r].style.display = new StyleEnum<DisplayStyle>(cardState > 0 ? DisplayStyle.Flex : DisplayStyle.None);
                if (cardState > 0) _ppCardMark[r].style.backgroundColor = new StyleColor(cardState == 2 ? PpCardRed : PpCardYellow);
            }

            bool inj = _ppColInj && p.Injured && !p.SubbedOff;
            if (inj != _ppInjState[r])
            {
                _ppInjState[r] = inj;
                _ppInjChip[r].style.display = new StyleEnum<DisplayStyle>(inj ? DisplayStyle.Flex : DisplayStyle.None);
            }

            // ppmix-v1: right-aligned .ga cell (ball + white count when >=2; gold pill 'A' / 'A2')
            if (_ppColGoal || _ppColAst)
            {
                int gVal = _ppColGoal ? key.Goals : -1;
                int aVal = _ppColAst ? key.Assists : -1;
                if (gVal != _ppGoalsCache[r])
                {
                    _ppGoalsCache[r] = gVal;
                    PpGaNum(_ppGNum[r], gVal, P4Stock ? Color.white : _ppLook.Accent);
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
                    PpGaNum(_ppANum[r], aVal, P4Stock ? PpAmber : _ppLook.Assist);
                    string ac = aVal <= 0 ? "" : aVal == 1 ? "A" : "A" + ScoreText(aVal);
                    SetPpText(_ppAstLbl[r], ref _ppAstCache[r], ac);
                    _ppAstWrap[r].style.display = new StyleEnum<DisplayStyle>(ac.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None);
                }
            }

            // Optional bad condition word (off by default)
            if (_ppColBody && _ppBodyBad[r] != null)
            {
                if (!string.Equals(_ppBodyRaw[r], p.Body, StringComparison.Ordinal) || _ppBodyTier[r] == 255)
                {
                    _ppBodyRaw[r] = p.Body;
                    byte bt = c.Tone[bufIdx];
                    _ppBodyTier[r] = bt;
                    string badWord = c.Word[bufIdx];
                    SetPpText(_ppBodyBad[r], ref _ppBodyCache[r], badWord);
                    var bwDisp = badWord.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
                    if (_ppBodyBad[r].style.display != bwDisp) _ppBodyBad[r].style.display = new StyleEnum<DisplayStyle>(bwDisp);
                }
            }

            // ppmix-v1: (rh - 1) pp-ring-num-v1 fitness ring + tabular fixed-width number
            if (_ppColCond)
            {
                ApplyPpFitnessRing(_ppCondRing[r], ref _ppRingKey[r], p.Cond);
                SetPpText(_ppCond[r], ref _ppCondCache[r], c.Fitness[bufIdx]);
                bool lowBlink = key.Warn && p.LowCondition;
                byte cTone = _ppLook.Family ? (byte)(p.HasCond && p.Cond is > 0 and <= 40 ? 4 : 1)
                    : lowBlink ? (byte)(_ppBlink ? 3 : 2) : (byte)1;
                if (cTone != _ppCondTier[r])
                {
                    _ppCondTier[r] = cTone;
                    _ppCond[r].style.color = new StyleColor(cTone >= 2 ? (P4Stock ? PpRedRing : _ppLook.CancelEdge) : P4Stock ? PpFitNumCol : _ppLook.Text);
                }
            }

            // ppmix-v1: 36x(rh-5) FM-synced rating chip (tabular right-aligned, updates bg/fg in place)
            if (_ppColRt)
            {
                SetPpText(_ppRating[r], ref _ppRatingCache[r], c.Rating[bufIdx]);
                if (key.RtBg != _ppRatingBgCache[r])
                {
                    _ppRatingBgCache[r] = key.RtBg;
                    _ppRatingWrap[r].style.backgroundColor = new StyleColor(rtBg);
                }
                if (key.RtFg != _ppRatingFgCache[r])
                {
                    _ppRatingFgCache[r] = key.RtFg;
                    _ppRating[r].style.color = new StyleColor(rtFg);
                }
            }

            if (p.SubbedOff != _ppDimState[r])
            {
                _ppDimState[r] = p.SubbedOff;
                if (P4Stock) _ppRows[r].style.opacity = new StyleFloat(p.SubbedOff ? 0.48f : 1f);
                else _ppName[r].style.color = new StyleColor(p.SubbedOff ? _ppLook.Dim : _ppLook.Text);
            }
        }

        private IEnumerator<(string Piece, string Op)> _ppSteps;
        private Action _ppBuildAction, _ppCloseAction;

        private void BuildInFmPp()
        {
            // The pre-kick queue can still hold a partially built document at kick-off.
            // Keep its iterator intact. TickInFmPp queues it again after the quiet period.
            if (R3KickHold()) return;
            try
            {
                if (_ppObject == null && !PrepareInFmDocument("pp")) return;
                if (_ppSteps == null)
                {
                    _ppCreateMs = 0d;
                    _ppSteps = BuildInFmPpSteps().GetEnumerator();
                }
                if (BuildSlice(ref _ppSteps, "pp", nameof(BuildInFmPp), ref _ppCreateMs))
                    Plugin.L.LogInfo($"In-FM pp (ppmix-v1): built hidden in {_ppCreateMs:0.0} ms across queue turns.");
            }
            catch (Exception e)
            {
                if (_kickRunning) throw;
                OnInFmPieceError("pp", e, DateTime.UtcNow, ref _ppBroken, ref _ppErrMatch, ref _ppErrCount, ref _ppRetryAt);
                HideInFmPp("error");
            }
        }

        private IEnumerable<(string Piece, string Op)> BuildInFmPpSteps()
        {
            var (host, root, _) = CreateDocument(OwnName + "InFmPp", 2.01f, out var own);
            _ppObject = host; _ppSettings = own;
            root.pickingMode = PickingMode.Ignore;

            _ppBuiltFour = !_infmNamed.Contains("-fotmob4");
            _ppBuiltScale = PpPanelScale();
            ReadPpCols();
            bool is720 = _ppBuilt720 = PpPanelScale() < 0.74f;
            _ppBuiltThin = _uiThin && !_moveBroken;
            yield return ("pp", "CreateDocument");

            if (_ppBuiltFour)
            {
                foreach (var step in BuildPp4Steps(root)) yield return step;
                yield break;
            }
            foreach (var step in BuildPpMixSteps(root, is720)) yield return step;
        }

        // Keep the large classic tree out of the first MoveNext (and out of PP4's JIT entirely).
        private IEnumerable<(string Piece, string Op)> BuildPpMixSteps(VisualElement root, bool is720)
        {
            float tk = InFmTextK();
            float minFs = 11.5f / PpPanelScale();

            // ppmix-v1: exact mock CSS variables with strict 11.5 px floor @ 720p
            float fPx = is720 ? 12f : 13f;
            float sPx = is720 ? 11.5f : 11f;
            float rhPx = is720 ? 22f : 25f;
            float fsF = Mathf.Max(PpMixUnit(fPx, is720), is720 ? minFs : 0f);
            float fsS = Mathf.Max(PpMixUnit(sPx, is720), is720 ? minFs : 0f);
            float fsSmall = Mathf.Max(PpMixUnit(is720 ? 11.5f : 11f, is720), is720 ? minFs : 0f);
            float rowH = PpMixUnit(rhPx, is720);
            foreach (var step in BakePpUiTextureSteps()) yield return step;
            for (int r = 0; r < PpMaxRows; r++) { _ppFaceImg[r] = null; _ppFaceIni[r] = null; _ppFaceHas[r] = false; _ppFaceName[r] = null; }

            var look = _ppLook = FamilyLook("pp");
            var initDet = LiveMatch.MatchNow;
            _ppAppliedBandPal = ResolvePpClubBandPalette(initDet, initDet?.mineHome ?? true, true);

            // The compact fallback also follows the independently worn player board.
            _ppBoard = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppBoard.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _ppBoard.style.position = new StyleEnum<Position>(Position.Absolute);
            _ppBoard.style.right = new StyleLength(PpRightX);
            _ppBoard.style.top = new StyleLength(PpTopY);
            _ppBoard.style.width = new StyleLength(PpWidthNow * InFmCfg.ScaleFactor("pp"));
            _ppBoard.style.maxHeight = new StyleLength(Length.Percent(100f));
            _ppBoard.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            _ppBoard.style.backgroundColor = new StyleColor(P4Stock ? CfgBg(PpBgTop, "pp") : look.Bg);
            _ppBoard.style.borderTopWidth = _ppBoard.style.borderRightWidth = _ppBoard.style.borderBottomWidth = new StyleFloat(1f);
            _ppBoard.style.borderLeftWidth = new StyleFloat(PpMixUnit(4f, is720));
            _ppBoard.style.borderTopColor = _ppBoard.style.borderRightColor = _ppBoard.style.borderBottomColor = new StyleColor(P4Stock ? PpBorderCol : look.Border);
            _ppBoard.style.borderLeftColor = new StyleColor(_ppAppliedBandPal.Left);
            if (_clip) _ppBoard.style.overflow = _hidden;
            if (P4Stock) Set51.Frame(_ppBoard, _ppAppliedBandPal.Left, PpMixUnit(1f, is720));
            else Round(_ppBoard, PpMixUnit(look.Radius, is720));
            if (look.Id == "bcast")
            {
                _ppBoard.style.borderTopWidth = PpMixUnit(3f, is720);
                _ppBoard.style.borderTopColor = new StyleColor(look.Accent);
            }
            root.Add(_ppBoard);
            yield return ("pp", "BuildBoard");

            // ppmix-v1: 1. Header (.bh) — height rh+16, 32 px #f2b134 crest cell + '선수 기록' (f+2) + minute chip (s) + 2 px bottom gold border
            float hdH = PpMixUnit(rhPx + 16f, is720);
            float crestW = PpMixUnit(32f, is720);

            _ppHeaderBand = new VisualElement { pickingMode = PickingMode.Position };
            _ppHeaderBand.style.position = new StyleEnum<Position>(Position.Relative);
            _ppHeaderBand.style.height = new StyleLength(hdH);
            _ppHeaderBand.style.flexShrink = 0f;
            _ppHeaderBand.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppHeaderBand.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ppHeaderBand.style.paddingRight = new StyleLength(PpMixUnit(8f, is720));
            _ppHeaderBand.style.borderBottomWidth = new StyleFloat(PpMixUnit(2f, is720));
            _ppHeaderBand.style.borderBottomColor = new StyleColor(P4Stock ? PpAmber : look.Accent);

            _ppCrestBox = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppCrestBox.style.position = new StyleEnum<Position>(Position.Relative);
            _ppCrestBox.style.width = new StyleLength(crestW);
            _ppCrestBox.style.alignSelf = new StyleEnum<Align>(Align.Stretch);
            _ppCrestBox.style.marginRight = new StyleLength(PpMixUnit(8f, is720));
            _ppCrestBox.style.flexShrink = new StyleFloat(0f);
            _ppCrestBox.style.backgroundColor = new StyleColor(P4Stock ? PpAmber : look.Accent);
            _ppCrestBox.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => _ppCrestBox.style.justifyContent = new StyleEnum<Justify>(Justify.Center));

            _ppCrestImg = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppCrestImg.style.position = new StyleEnum<Position>(Position.Absolute);
            _ppCrestImg.style.left = _ppCrestImg.style.top = _ppCrestImg.style.right = _ppCrestImg.style.bottom = new StyleLength(PpMixUnit(2f, is720));
            _ppCrestImg.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _ppCrestIni = GoalLabel("B", fsF, PpCrestInk, bold: true);
            Try(() => _ppCrestIni.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            _ppCrestBox.Add(_ppCrestImg);
            _ppCrestBox.Add(_ppCrestIni);
            yield return ("pp", "BuildCrest");

            _ppHeaderTitle = GoalLabel("선수 기록", PpMixUnit(fPx + 2f, is720), P4Stock ? PpTextCol : look.Text, bold: true);
            _ppHeaderTitle.style.flexShrink = new StyleFloat(0f);

            var hdSpacer = new VisualElement { pickingMode = PickingMode.Ignore };
            hdSpacer.style.flexGrow = new StyleFloat(1f);

            _ppMinPill = GoalLabel("", fsS, P4Stock ? PpAmberInk : P4Contrast(look.Accent), bold: true);
            _ppMinPill.style.backgroundColor = new StyleColor(P4Stock ? PpAmber : look.Accent);
            Round(_ppMinPill, PpMixUnit(3f, is720));
            Pad(_ppMinPill, PpMixUnit(6f, is720), PpMixUnit(1f, is720));
            _ppMinPill.style.flexShrink = new StyleFloat(0f);
            _ppMinPill.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            Try(() => _ppMinPill.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));

            _ppHeaderBand.Add(_ppCrestBox);
            _ppHeaderBand.Add(_ppHeaderTitle);
            _ppHeaderBand.Add(hdSpacer);
            _ppHeaderBand.Add(_ppMinPill);
            yield return ("pp", "BuildHeader");

            // Compact board only. Keep the header and bench toggle outside the list.
            var list = new ScrollView(ScrollViewMode.Vertical);
            list.horizontalScrollerVisibility = ScrollerVisibility.Hidden;
            list.style.flexGrow = list.style.flexShrink = 1f;
            list.style.minHeight = 0f;
            list.contentContainer.style.width = new StyleLength(Length.Percent(100f));
            _ppBodyWrap = list;

            Action<bool> onPpFold = f =>
            {
                P4Show(_ppBodyWrap, !f);
                P4Show(_ppBenchBox, !f);
                if (!f) _ppNextData = DateTime.MinValue;
            };

            int beforeAttach = _ppHeaderBand.childCount;
            _mvPp.AttachHeader(this, _ppHeaderBand, _ppBoard, _ppBoard, look, true, PpRightX, PpTopY, PpWidthNow, onPpFold);
            // ppmix-v1: float – / × hover controls between '선수 기록' and '67′' so the minute pill stays flush at right: 8 px
            if (_ppHeaderBand.childCount >= beforeAttach + 3)   // win-gear-v2: ⚙ – × (was – ×; × fell out of the row on PC m7)
            {
                float btSz = PpMixUnit(18f, is720);
                float btFs = PpMixUnit(11.5f, is720);
                float btTop = (hdH - PpMixUnit(2f, is720) - btSz) * 0.5f;
                StylePpHeaderFloatBtn(_ppHeaderBand.ElementAt(beforeAttach), btSz, btFs, btTop, PpMixUnit(90f, is720));
                StylePpHeaderFloatBtn(_ppHeaderBand.ElementAt(beforeAttach + 1), btSz, btFs, btTop, PpMixUnit(68f, is720));
                StylePpHeaderFloatBtn(_ppHeaderBand.ElementAt(beforeAttach + 2), btSz, btFs, btTop, PpMixUnit(46f, is720));
            }
            ApplyPpHeaderBandPalette(_ppAppliedBandPal, true);
            _ppBoard.Add(_ppHeaderBand);
            _ppBoard.Add(_ppBodyWrap);
            yield return ("pp", "BuildBand");
            if (!look.Modern && initDet != null)
            {
                CachePpBand(ResolvePpClubBandPalette(initDet, !initDet.mineHome, false), false);
                yield return ("pp", "BuildOpponentBand");
            }

            // ppmix-v1: 2. Today's Player row (.bmvp, height rh+10, gold->transparent gradient, circular portrait + '오늘의 선수' + name + f+8 #3fd17a rating)
            float mvpH = PpMixUnit(rhPx + 10f, is720);
            float mvpFaceSz = PpMixUnit(rhPx + 6f, is720); // inner rh+4 + 2 px gold border baked into rim
            _ppMvpRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppMvpRow.style.height = new StyleLength(mvpH);
            _ppMvpRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppMvpRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ppMvpRow.style.paddingLeft = _ppMvpRow.style.paddingRight = new StyleLength(PpMixUnit(10f, is720));
            _ppMvpRow.style.borderBottomWidth = new StyleFloat(1f);
            _ppMvpRow.style.borderBottomColor = new StyleColor(P4Stock ? PpMvpRuleCol : look.Divider);
            if (P4Stock) { if (_ppMvpGradTex != null) SetPicture(_ppMvpRow, _ppMvpGradTex); }
            else _ppMvpRow.style.backgroundColor = new StyleColor(look.Cell);

            _ppMvpFace = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppMvpFace.style.width = _ppMvpFace.style.height = new StyleLength(mvpFaceSz);
            _ppMvpFace.style.marginRight = new StyleLength(PpMixUnit(8f, is720));
            _ppMvpFace.style.flexShrink = new StyleFloat(0f);
            Round(_ppMvpFace, mvpFaceSz * 0.5f);
            if (_ppMvpAvatarTex != null) SetFacePicture(_ppMvpFace, _ppMvpAvatarTex);

            var mvpTextCol = new VisualElement { pickingMode = PickingMode.Ignore };
            mvpTextCol.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            mvpTextCol.style.flexGrow = new StyleFloat(1f);
            mvpTextCol.style.flexShrink = new StyleFloat(1f);
            mvpTextCol.style.minWidth = new StyleLength(0f);
            Try(() => mvpTextCol.style.justifyContent = new StyleEnum<Justify>(Justify.Center));

            _ppMvpTagLbl = GoalLabel("오늘의 선수", fsSmall, P4Stock ? PpAmber : look.Accent, bold: true);
            _ppMvpNameLbl = GoalLabel("", fsF, P4Stock ? PpTextCol : look.Text, bold: true);
            if (_wrap) _ppMvpNameLbl.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            if (_clip) _ppMvpNameLbl.style.overflow = _hidden;
            Try(() => _ppMvpNameLbl.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));
            mvpTextCol.Add(_ppMvpTagLbl);
            mvpTextCol.Add(_ppMvpNameLbl);

            _ppMvpRtLbl = GoalLabel(PpTabDigits("–", "0.58em"), PpMixUnit(fPx + 8f, is720), P4Stock ? PpGreen : look.Accent, bold: true);
            _ppMvpRtLbl.enableRichText = true;
            _ppMvpRtLbl.style.width = new StyleLength(PpMixUnit(48f, is720));
            _ppMvpRtLbl.style.marginLeft = new StyleLength(PpMixUnit(6f, is720));
            _ppMvpRtLbl.style.flexShrink = new StyleFloat(0f);
            Try(() => _ppMvpRtLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));

            _ppMvpRow.Add(_ppMvpFace);
            _ppMvpRow.Add(mvpTextCol);
            _ppMvpRow.Add(_ppMvpRtLbl);
            _ppBodyWrap.Add(_ppMvpRow);
            yield return ("pp", "BuildMvp");

            foreach (var step in BuildPpMixRows(look, is720, minFs, fPx, sPx, rhPx, fsF, fsS, fsSmall, rowH, tk))
                yield return step;
        }

        private IEnumerable<(string Piece, string Op)> BuildPpMixRows(InFmLook look, bool is720, float minFs,
            float fPx, float sPx, float rhPx, float fsF, float fsS, float fsSmall, float rowH, float tk)
        {
            // ppmix-v1: 3. Column title row (.bcol) dynamically matching _ppColLayout order & exact tabular column widths
            float posW = PpMixUnit(34f, is720);
            float condCellW = PpMixUnit(44f, is720);
            float ringSz = PpMixUnit(rhPx - 0.5f, is720);
            float ringNumFs = Mathf.Max(PpMixUnit(is720 ? 11.5f : 10.5f, is720), is720 ? minFs : 0f);
            float rtW = PpMixUnit(36f, is720);
            float rtH = PpMixUnit(rhPx - 4f, is720);
            float rtGap = PpMixUnit(4f, is720);
            float gaFixedW = PpMixUnit(48f, is720);
            float gaColPadR = PpMixUnit(3f, is720);
            float rtPadR = PpMixUnit(4.5f, is720);
            float gaMinW = PpMixUnit(18f, is720);
            float bodyCellW = PpMixUnit(28f, is720);

            _ppColHdrRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppColHdrRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppColHdrRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ppColHdrRow.style.paddingLeft = _ppColHdrRow.style.paddingRight = new StyleLength(PpMixUnit(10f, is720));
            _ppColHdrRow.style.paddingTop = new StyleLength(PpMixUnit(4f, is720));
            _ppColHdrRow.style.paddingBottom = new StyleLength(PpMixUnit(1f, is720));

            for (int cIdx = 0; cIdx < _ppColCount; cIdx++)
            {
                PpColKind kind = _ppColLayout[cIdx];
                if (kind == PpColKind.Pos && cIdx + 1 < _ppColCount && _ppColLayout[cIdx + 1] == PpColKind.Name)
                {
                    // Default fused '자리 · 선수' header spanning Pos + Name (+ adjacent Ga)
                    var fused = GoalLabel("자리 · 선수", fsSmall, P4Stock ? PpPosCol : look.Dim, bold: true);
                    fused.style.flexGrow = new StyleFloat(1f);
                    fused.style.flexShrink = new StyleFloat(1f);
                    fused.style.minWidth = new StyleLength(0f);
                    _ppColHdrRow.Add(fused);
                    cIdx++; // skip Name (ga-num-v1: Ga keeps its own 골 | 도움 header)
                    continue;
                }
                if (kind == PpColKind.Pos)
                {
                    var hp = GoalLabel("자리", fsSmall, P4Stock ? PpPosCol : look.Dim, bold: true);
                    hp.style.width = new StyleLength(posW);
                    hp.style.flexShrink = new StyleFloat(0f);
                    _ppColHdrRow.Add(hp);
                }
                else if (kind == PpColKind.Name)
                {
                    var hn = GoalLabel("선수", fsSmall, P4Stock ? PpPosCol : look.Dim, bold: true);
                    hn.style.flexGrow = new StyleFloat(1f);
                    hn.style.flexShrink = new StyleFloat(1f);
                    hn.style.minWidth = new StyleLength(0f);
                    _ppColHdrRow.Add(hn);
                }
                else if (kind == PpColKind.Ga)
                {
                    var hg = new VisualElement { pickingMode = PickingMode.Ignore };
                    hg.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                    hg.style.width = new StyleLength(gaFixedW);
                    hg.style.marginRight = new StyleLength(rtGap);
                    hg.style.flexShrink = new StyleFloat(0f);
                    for (int gi = 0; gi < 2; gi++)
                    {
                        var hl = GoalLabel(gi == 0 ? "골" : "도움", fsSmall, P4Stock ? PpPosCol : look.Dim, bold: true);
                        hl.style.width = new StyleLength(gaFixedW * 0.5f);
                        hl.style.paddingRight = new StyleLength(gi == 0 ? gaColPadR : 0f);
                        hl.style.flexShrink = new StyleFloat(0f);
                        Try(() => hl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
                        hg.Add(hl);
                    }
                    _ppColHdrRow.Add(hg);
                }
                else if (kind == PpColKind.Body)
                {
                    var hb = GoalLabel("상태", fsSmall, P4Stock ? PpPosCol : look.Dim, bold: true);
                    hb.style.width = new StyleLength(bodyCellW);
                    hb.style.flexShrink = new StyleFloat(0f);
                    Try(() => hb.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                    _ppColHdrRow.Add(hb);
                }
                else if (kind == PpColKind.Cond)
                {
                    var hc = GoalLabel("체력", fsSmall, P4Stock ? PpPosCol : look.Dim, bold: true);
                    hc.style.width = new StyleLength(condCellW);
                    hc.style.paddingRight = new StyleLength(PpMixUnit(8f, is720));
                    hc.style.flexShrink = new StyleFloat(0f);
                    Try(() => hc.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
                    _ppColHdrRow.Add(hc);
                }
                else if (kind == PpColKind.Rt)
                {
                    var hr = GoalLabel("평점", fsSmall, P4Stock ? PpPosCol : look.Dim, bold: true);
                    hr.style.width = new StyleLength(rtW);
                    hr.style.paddingRight = new StyleLength(rtPadR);
                    if (cIdx > 0) hr.style.marginLeft = new StyleLength(rtGap);
                    else hr.style.marginRight = new StyleLength(rtGap);
                    hr.style.flexShrink = new StyleFloat(0f);
                    Try(() => hr.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
                    _ppColHdrRow.Add(hr);
                }
            }
            _ppBodyWrap.Add(_ppColHdrRow);
            yield return ("pp", "BuildColumns");

            // ppmix-v1: 4. 11 Pooled Timing-Tower Player Rows (.br: height rh, alternating solid rows, cells in _ppColLayout order)
            float cardW = PpMixUnit(fPx * 0.60f, is720);
            float cardH = PpMixUnit(fPx * 0.85f, is720);
            float injSz = PpMixUnit(fPx * 0.86f, is720);
            float ballSz = PpMixUnit(sPx + 1.5f, is720);
            float gaSubFs = PpMixUnit((sPx + 1f) * 0.88f, is720);
            if (!P4Stock) gaSubFs = Mathf.Max(minFs, gaSubFs);
            float gaAstFs = PpMixUnit(sPx + 0.5f, is720);

            for (int r = 0; r < PpMaxRows; r++)
            {
                var row = _ppRows[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                row.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                row.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                row.style.alignItems = new StyleEnum<Align>(Align.Center);
                row.style.height = new StyleLength(rowH);
                row.style.paddingLeft = row.style.paddingRight = new StyleLength(PpMixUnit(10f, is720));
                if (P4Stock) { if ((r & 1) == 0) row.style.backgroundColor = new StyleColor(PpZebraBg); }
                else row.style.backgroundColor = new StyleColor((r & 1) == 0 ? (look.Family ? look.Alt : look.Head) : look.Bg);

                // Build cell elements
                _ppNo[r] = GoalLabel("", fsS, P4Stock ? Set51.Sky : look.Text, bold: true);
                _ppNo[r].style.width = new StyleLength(posW - PpMixUnit(3f, is720));
                _ppNo[r].style.marginRight = new StyleLength(PpMixUnit(3f, is720));
                _ppNo[r].style.flexShrink = new StyleFloat(0f);
                _ppNo[r].style.unityTextAlign = TextAnchor.MiddleCenter;
                _ppNo[r].style.backgroundColor = new StyleColor(P4Stock ? Set51.Cell : look.Cell);
                Round(_ppNo[r], PpMixUnit(3f, is720));

                var nameWrap = _ppNameWrap[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                nameWrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                nameWrap.style.alignItems = new StyleEnum<Align>(Align.Center);
                nameWrap.style.flexGrow = new StyleFloat(1f);
                nameWrap.style.flexShrink = new StyleFloat(1f);
                nameWrap.style.minWidth = new StyleLength(0f);
                nameWrap.style.paddingRight = new StyleLength(PpMixUnit(3f, is720));
                if (_clip) nameWrap.style.overflow = _hidden;

                _ppName[r] = GoalLabel("", fsF, P4Stock ? PpTextCol : look.Text, bold: true);
                _ppName[r].style.flexShrink = new StyleFloat(1f);
                _ppName[r].style.minWidth = new StyleLength(0f);
                if (_wrap) _ppName[r].style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
                if (_clip) _ppName[r].style.overflow = _hidden;
                Try(() => _ppName[r].style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));

                var cardMark = _ppCardMark[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                cardMark.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                cardMark.style.width = new StyleLength(cardW);
                cardMark.style.height = new StyleLength(cardH);
                cardMark.style.marginLeft = new StyleLength(PpMixUnit(5f, is720));
                cardMark.style.flexShrink = new StyleFloat(0f);
                Round(cardMark, PpMixUnit(1f, is720));

                var injChip = _ppInjChip[r] = MakePpPlusChip(injSz);
                injChip.style.marginLeft = new StyleLength(PpMixUnit(5f, is720));
                injChip.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                // Keep the portrait in the name column if numerical fitness is switched off.
                float faceSz = _ppColCond ? ringSz * .76f : PpMixUnit(22f, is720);
                var rf = _ppFaceImg[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                rf.style.width = rf.style.height = new StyleLength(faceSz);
                rf.style.flexShrink = new StyleFloat(0f);
                rf.style.backgroundColor = new StyleColor(P4Stock ? Set51.Cell : look.Cell);
                Round(rf, faceSz * 0.5f);
                _ppFaceName[r] = null;
                var photo = rf;
                if (_ppColCond)
                {
                    photo = _ppCondRing[r] = MakePpRingElement(ringSz);
                    photo.style.alignItems = Align.Center;
                    photo.style.justifyContent = Justify.Center;
                    photo.Add(rf);
                }
                photo.style.marginRight = new StyleLength(PpMixUnit(6f, is720));
                nameWrap.Add(photo);
                nameWrap.Add(_ppName[r]);
                nameWrap.Add(cardMark);
                nameWrap.Add(injChip);

                // .ga cell (ball + white count >=2; gold pill 'A' / 'A2')
                var gaCell = _ppGaCell[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                gaCell.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                gaCell.style.alignItems = new StyleEnum<Align>(Align.Center);
                gaCell.style.flexShrink = new StyleFloat(0f);
                gaCell.style.marginRight = new StyleLength(rtGap);
                Try(() => gaCell.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd));

                var gWrap = _ppGoalWrap[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                gWrap.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                gWrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                gWrap.style.alignItems = new StyleEnum<Align>(Align.Center);
                gWrap.style.flexShrink = new StyleFloat(0f);
                var ball = _ppGoalBall[r] = MakePpBallIcon(ballSz);
                _ppGoalCnt[r] = GoalLabel("", gaSubFs, P4Stock ? Color.white : look.Accent, bold: true);
                _ppGoalCnt[r].style.marginLeft = new StyleLength(PpMixUnit(1.5f, is720));
                _ppGoalCnt[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                gWrap.Add(ball);
                gWrap.Add(_ppGoalCnt[r]);

                var aWrap = _ppAstWrap[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                aWrap.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                aWrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                aWrap.style.alignItems = new StyleEnum<Align>(Align.Center);
                aWrap.style.backgroundColor = new StyleColor(P4Stock ? PpAmberPillBg : look.Cell);
                aWrap.style.marginLeft = new StyleLength(PpMixUnit(3f, is720));
                aWrap.style.flexShrink = new StyleFloat(0f);
                Pad(aWrap, PpMixUnit(4f, is720), PpMixUnit(0.5f, is720));
                Round(aWrap, PpMixUnit(3f, is720));
                _ppAstLbl[r] = GoalLabel("", gaAstFs, P4Stock ? PpAmber : look.Assist, bold: true);
                aWrap.Add(_ppAstLbl[r]);

                // ga-num-v1: two fixed tabular right-aligned number cells
                for (int k = 0; k < 2; k++)
                {
                    var nl = GoalLabel(PpTabDigits("—"), gaAstFs, P4Stock ? new Color(PpPosCol.r, PpPosCol.g, PpPosCol.b, 0.72f) : look.Muted, bold: true);
                    nl.enableRichText = true;
                    nl.style.width = new StyleLength(gaFixedW * 0.5f);
                    nl.style.paddingRight = new StyleLength(k == 0 ? gaColPadR : PpMixUnit(1.5f, is720));
                    nl.style.flexShrink = new StyleFloat(0f);
                    Try(() => nl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
                    if (k == 0) _ppGNum[r] = nl; else _ppANum[r] = nl;
                    gaCell.Add(nl);
                }

                // Optional body status cell
                var bodyCell = _ppBodyCell[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                bodyCell.style.width = new StyleLength(bodyCellW);
                bodyCell.style.flexShrink = new StyleFloat(0f);
                bodyCell.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => bodyCell.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                _ppBodyBad[r] = GoalLabel("", fsS, P4Stock ? PpRedRing : look.CancelEdge, bold: true);
                _ppBodyBad[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                bodyCell.Add(_ppBodyBad[r]);

                // Fitness digits remain independently reorderable.
                var condCell = _ppCondCell[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                condCell.style.width = new StyleLength(condCellW);
                condCell.style.height = new StyleLength(rowH);
                condCell.style.paddingRight = new StyleLength(PpMixUnit(6f, is720));
                condCell.style.position = new StyleEnum<Position>(Position.Relative);
                condCell.style.flexShrink = new StyleFloat(0f);
                condCell.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                condCell.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => condCell.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd));

                _ppCond[r] = GoalLabel(PpTabDigits("–", "0.56em"), ringNumFs, P4Stock ? PpFitNumCol : look.Text, bold: true);
                _ppCond[r].enableRichText = true;
                _ppCond[r].style.position = new StyleEnum<Position>(Position.Absolute);
                _ppCond[r].style.left = _ppCond[r].style.top = _ppCond[r].style.bottom = new StyleLength(0f);
                _ppCond[r].style.right = new StyleLength(PpMixUnit(3.5f, is720));
                Try(() => _ppCond[r].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
                Try(() => _ppCond[r].style.overflow = new StyleEnum<Overflow>(Overflow.Visible));
                Try(() => _ppCond[r].style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip));
                condCell.Add(_ppCond[r]);

                // .brt cell (36 x (rh-4), radius 3, FM rating colour chip, tabular right-aligned)
                var rtWrap = _ppRatingWrap[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                rtWrap.style.width = new StyleLength(rtW);
                rtWrap.style.height = new StyleLength(rtH);
                rtWrap.style.flexShrink = new StyleFloat(0f);
                rtWrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                rtWrap.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => rtWrap.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd));
                Round(rtWrap, PpMixUnit(look.Family ? Mathf.Min(10, look.Radius) : 3f, is720));

                _ppRating[r] = GoalLabel(PpTabDigits("–", "0.58em"), fsF, Color.white, bold: true);
                _ppRating[r].enableRichText = true;
                _ppRating[r].style.width = new StyleLength(rtW);
                _ppRating[r].style.paddingRight = new StyleLength(rtPadR);
                Try(() => _ppRating[r].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
                rtWrap.Add(_ppRating[r]);

                // ppmix-v1: attach cells in user-selected _ppColLayout order
                for (int cIdx = 0; cIdx < _ppColCount; cIdx++)
                {
                    PpColKind kind = _ppColLayout[cIdx];
                    switch (kind)
                    {
                        case PpColKind.Pos:
                            row.Add(_ppNo[r]);
                            break;
                        case PpColKind.Name:
                            row.Add(nameWrap);
                            break;
                        case PpColKind.Ga:
                            gaCell.style.width = new StyleLength(gaFixedW); // ga-num-v1: own fixed column
                            row.Add(gaCell);
                            break;
                        case PpColKind.Body:
                            row.Add(bodyCell);
                            break;
                        case PpColKind.Cond:
                            row.Add(condCell);
                            break;
                        case PpColKind.Rt:
                            if (cIdx > 0) rtWrap.style.marginLeft = new StyleLength(rtGap);
                            else rtWrap.style.marginRight = new StyleLength(rtGap);
                            row.Add(rtWrap);
                            break;
                    }
                }
                _ppBodyWrap.Add(row);

                _ppNoCache[r] = _ppNameCache[r] = _ppBodyCache[r] = _ppBodyRaw[r] = null;
                _ppGoalCntCache[r] = _ppAstCache[r] = _ppCondCache[r] = _ppRatingCache[r] = null;
                _ppCardState[r] = _ppBodyTier[r] = _ppRingKey[r] = _ppCondTier[r] = 255;
                _ppRatingBgCache[r] = _ppRatingFgCache[r] = uint.MaxValue;
                _ppGoalsCache[r] = _ppAssistsCache[r] = -2;
                _ppInjState[r] = _ppDimState[r] = false;
                _ppRowKeys[r] = null;
                _ppDisplay[r] = 255;
                yield return ("pp", "BuildRow");
            }

            // Keep slice boundary yield ("BuildMore") expected by ReportPanel.InFmBuildQ.cs before bench build
            yield return ("pp", "BuildMore");

            // 5. Always-visible Collapsible Bench Footer (ReportPanel.InFmPpBench.cs)
            foreach (var step in BuildInFmPpBench(_ppBodyWrap, is720, minFs, tk)) yield return step;

            if (_mvPp.Folded) { P4Show(_ppBodyWrap, false); P4Show(_ppBenchBox, false); }

            _ppVisible = false; _ppAppliedCrestSlot = -1; _ppAppliedMvpFaceKey = null; _ppMvpRtToneCache = 0;
            _ppHeaderClubCache = _ppScoreCache = _ppVsCache = _ppMinCache = _ppMvpNameCache = _ppMvpRtCache = _ppMoreCache = _ppCrestIniCache = null;
            _ppNextData = DateTime.MinValue;
        }

        // ppmix-v1: floating header hover buttons so minute chip stays flush right
        private void StylePpHeaderFloatBtn(VisualElement b, float sz, float fs, float top, float right)
        {
            if (b == null) return;
            b.style.position = new StyleEnum<Position>(Position.Absolute);
            b.style.top = new StyleLength(top);
            b.style.right = new StyleLength(right);
            b.style.width = b.style.height = new StyleLength(sz);
            b.style.marginLeft = b.style.marginRight = b.style.marginTop = b.style.marginBottom = new StyleLength(0f);
            b.style.paddingLeft = b.style.paddingRight = b.style.paddingTop = b.style.paddingBottom = new StyleLength(0f);
            P4Paint(b, PpHdrBtnBg, P4Tone.Control, _ppBuiltFour);
            if (!_ppLook.Family) Round(b, sz * 0.2f);
            b.style.fontSize = new StyleLength(fs);
        }

        /// <summary>
        /// ppmix-v1: resolves dynamic club-colour left border &amp; header gradient stops (linear-gradient 90deg club -> dark 75%)
        /// from LiveMatch.Detail.HomePrimary/AwayPrimary on the main thread with WCAG >= 4.5:1 white-text contrast.
        /// </summary>
        private PpClubBandPalette ResolvePpClubBandPalette(LiveMatch.Detail det, bool sideHome, bool viewOurs, bool preferCrest = false)
        {
            // PP4 follows the club's loaded badge even in an alternate kit. Other callers
            // (classic, goal, substitution) keep FM's side primary as their first choice.
            Color? crest = viewOurs ? TryGetOurClubColor() : null;
            Color fallback = viewOurs ? (crest ?? PpDefaultClub) : PpDefaultOpp;
            string primHex = det != null ? (sideHome ? det.HomePrimary : det.AwayPrimary) : null;
            Color raw = preferCrest && crest.HasValue ? crest.Value : BoardColor(primHex, fallback);
            raw.a = 1f;

            float lum = RelLum(raw);
            if (_ppBuiltFour || _ppLook.Modern)
            {
                // Keep the actual primary, including white, yellow and near-black. At
                // L=.179 even the lower of the black/white contrast ratios exceeds 4.5.
                Color ink = lum >= .179f ? new Color(0, 0, 0, 1) : Color.white;
                return new PpClubBandPalette(raw, raw, raw, ink, PpAmber, PpCrestInk);
            }
            float maxC = Mathf.Max(raw.r, Mathf.Max(raw.g, raw.b));
            float minC = Mathf.Min(raw.r, Mathf.Min(raw.g, raw.b));
            float sat = maxC > 0.001f ? (maxC - minC) / maxC : 0f;
            Color nearBlack = new Color(0.055f, 0.059f, 0.075f, 1f);

            Color left, mid, right;
            if (lum < 0.025f)
            {
                left = new Color(0.165f, 0.176f, 0.204f, 1f);
                mid = new Color(0.102f, 0.110f, 0.133f, 1f);
                right = mid;
            }
            else if (lum > 0.45f && sat < 0.20f)
            {
                left = PpDefaultClub;
                mid = new Color(0.294f, 0.067f, 0.098f, 1f); // #4b1119
                right = mid;
            }
            else
            {
                left = raw;
                // Darken overly bright club colours just enough for crisp white '선수 기록' text
                for (int k = 0; k < 14 && RelLum(left) > 0.175f; k++)
                    left = new Color(left.r * 0.90f, left.g * 0.90f, left.b * 0.90f, 1f);
                // Matches #7a1f2b -> #4b1119 at 75% stop
                mid = Color.Lerp(new Color(left.r * 0.615f, left.g * 0.555f, left.b * 0.580f, 1f), nearBlack, 0.02f);
                right = mid;
            }

            Color kicker = EnsureContrast(Color.Lerp(left, Color.white, 0.76f), left, 4.5f, false);
            Color crestBg = PpAmber;
            Color crestFg = EnsureContrast(Color.Lerp(mid, PpAmberInk, 0.25f), crestBg, 4.5f, true);

            return new PpClubBandPalette(left, mid, right, kicker, crestBg, crestFg);
        }

        // ppmix-v1: linear-gradient(90deg, left 0%, mid 75%, right 100%)
        private Texture2D BakePpClubBandGradTex(Color left, Color mid, Color right, string tag)
        {
            const int W = 128;
            var rgba = new byte[W * 4];
            for (int x = 0; x < W; x++)
            {
                float t = x / (float)(W - 1);
                Color c = t <= 0.75f
                    ? Color.Lerp(left, mid, t / 0.75f)
                    : Color.Lerp(mid, right, (t - 0.75f) / 0.25f);
                int o = x * 4;
                rgba[o] = (byte)Mathf.RoundToInt(Mathf.Clamp01(c.r) * 255f);
                rgba[o + 1] = (byte)Mathf.RoundToInt(Mathf.Clamp01(c.g) * 255f);
                rgba[o + 2] = (byte)Mathf.RoundToInt(Mathf.Clamp01(c.b) * 255f);
                rgba[o + 3] = 255;
            }
            return UploadPicture(null, new ArtworkPixels(W, 1, rgba), new InvalidDataException(tag));
        }

        // Retained for sibling partial compatibility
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

        // Bounded to the two sides. Cached until club colours change.
        private void CachePpBand(PpClubBandPalette pal, bool ours)
        {
            ref var band = ref _ppBands[ours ? 0 : 1];
            if (!pal.Valid || (band.Palette == pal && band.Gradient != null)) return;
            var gradient = BakePpClubBandGradTex(pal.Left, pal.Mid, pal.Right, "pp-hdr-grad");
            DropPpBandTexture(band.Gradient);
            DropPpBandTexture(band.Plate);
            if (gradient != null) _ppUiTextures.Add(gradient);
            band = (pal, gradient, null);
        }

        private void DropPpBandTexture(Texture2D tex)
        {
            if (tex == null || tex == _ppCrestPlateTex) return;
            _ppUiTextures.Remove(tex);
            try { UnityEngine.Object.Destroy(tex); } catch (Exception) { }
        }

        // ppmix-v1: applies 4 px left club stripe + header gradient + #f2b134 32 px crest cell
        private void ApplyPpHeaderBandPalette(PpClubBandPalette pal, bool ours)
        {
            if (_ppHeaderBand == null || !pal.Valid) return;
            if (_ppBuiltFour) { ApplyPp4Band(pal); return; }
            if (_ppLook.Family)
            {
                _ppBoard.style.borderLeftColor = new StyleColor(_ppLook.Id == "a" ? pal.Left : _ppLook.Rim);
                _ppHeaderBand.style.backgroundColor = new StyleColor(_ppLook.Head);
                _ppHeaderTitle.style.color = new StyleColor(_ppLook.HeadText);
                _ppCrestIni.style.color = new StyleColor(_ppLook.OnAccent);
                return;
            }
            if (_ppLook.Modern)
            {
                _ppBoard.style.borderLeftColor = new StyleColor(_ppLook.ResolveClubEdge(pal.Left));
                _ppHeaderBand.style.backgroundColor = new StyleColor(_ppLook.TintedSeven ? _ppLook.Head : pal.Left);
                _ppHeaderTitle.style.color = new StyleColor(_ppLook.TintedSeven ? _ppLook.HeadText : pal.Kicker);
                _ppCrestIni.style.color = new StyleColor(P4Contrast(_ppLook.Accent));
                return;
            }
            if (_ppBoard != null) _ppBoard.style.borderTopColor = new StyleColor(pal.Left);
            if (_ppCrestBox != null) _ppCrestBox.style.backgroundColor = new StyleColor(PpAmber);
            if (_ppCrestIni != null) _ppCrestIni.style.color = new StyleColor(pal.CrestFg);

            CachePpBand(pal, ours);
            var band = _ppBands[ours ? 0 : 1];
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
            if (det == null || _ppCrestTriedMask == 3) return;

            var sd = LiveHub.LastSeasonData;
            var art = sd?.Artwork ?? _model?.Artwork ?? _lastShown?.Artwork;
            if (art == null) return;

            ArtworkImage PickClub(long? rawId, string club, bool ours)
            {
                uint? id = rawId is long v && v > 0 && v <= uint.MaxValue ? (uint)v : (sd != null && club != null && sd.TeamIds.TryGetValue(club, out var tid) ? tid : null);
                return art.ClubLogo(id) ?? (ours ? art.Crest : null);
            }

            ArtworkImage[] cand = { PickClub(det.homeLogo, home, mineHome), PickClub(det.awayLogo, away, !mineHome) };
            List<(int Slot, ArtworkImage Img)> todo = null;
            for (int s = 0; s < 2; s++)
            {
                byte bit = (byte)(1 << s);
                if ((_ppCrestTriedMask & bit) != 0) continue;
                _ppCrestTriedMask |= bit;
                if (_ppCrestTex[s] != null || cand[s] == null) continue;
                (todo ??= new List<(int, ArtworkImage)>(2)).Add((s, cand[s]));
            }
            if (todo == null) return;
            var jobs = todo.ToArray();
            bool transparent = _ppBuiltFour;
            try { Plugin.LoadArtworkDecoder(); } catch (Exception) { return; }
            _ppCrestTask = Task.Run(() =>
            {
                var res = new (int, int, ArtworkPixels)[jobs.Length];
                for (int i = 0; i < jobs.Length; i++)
                {
                    var (slot, img) = jobs[i];
                    try
                    {
                        using (DiskWrites.Forbid(PanelRead.Reason))
                        {
                            if (img.Bytes == null) throw new InvalidDataException("no logo");
                            var rawPix = ArtworkPixels.Decode(img, 64);
                            res[i] = (slot, 0xF2B134, transparent ? rawPix : ComposePpRectCrest(rawPix, 64, 242, 177, 52));
                        }
                    }
                    catch (Exception) { res[i] = (slot, 0xF2B134, null); }
                }
                return (mk, res);
            });
        }

        // ppmix-v1: async decode + circular gold-ring composite for '오늘의 선수' portrait (System.Math only on Task.Run)
        private void PumpAndApplyPpMvpFace(string mk, string rawPlayerName)
        {
            if (_ppMvpFace == null) return;

            if (_ppMvpFaceTask != null && _ppMvpFaceTask.IsCompleted)
            {
                var done = _ppMvpFaceTask;
                _ppMvpFaceTask = null;
                if (!done.IsFaulted && !done.IsCanceled && done.Result.MatchKey == mk && done.Result.Pix != null)
                {
                    var tex = UploadPicture(null, done.Result.Pix, new InvalidDataException("pp-mvp-face"));
                    if (tex != null)
                    {
                        _ppMatchTextures.Add(tex);
                        _ppMvpFaceTexMap[done.Result.PlayerKey] = tex;
                        if (_ppAppliedMvpFaceKey == done.Result.PlayerKey) _ppAppliedMvpFaceKey = null;
                    }
                }
            }

            string pKey = (rawPlayerName ?? "").Trim();
            if (pKey.Length > 0 && _ppMvpFaceTexMap.TryGetValue(pKey, out var cachedTex) && cachedTex != null)
            {
                string wantTag = "tex:" + pKey;
                if (_ppAppliedMvpFaceKey != wantTag)
                {
                    _ppAppliedMvpFaceKey = wantTag;
                    SetFacePicture(_ppMvpFace, cachedTex);
                }
                return;
            }

            if (_ppAppliedMvpFaceKey != "fallback")
            {
                _ppAppliedMvpFaceKey = "fallback";
                if (_ppMvpAvatarTex != null) SetFacePicture(_ppMvpFace, _ppMvpAvatarTex);
            }

            if (pKey.Length == 0 || _ppMvpFaceTask != null || !_ppMvpFaceTried.Add(pKey)) return;
            string fullName = LiveHub.FullName(pKey) ?? pKey;
            ArtworkImage faceImg = LiveHub.FaceByName(pKey) ?? LiveHub.FaceByName(fullName) ?? ResolveLiveHubFace(pKey).Image;   // pp-face-v1 (FMK 꽃바람순이 12-18): match names like "B. Marshall" never hit the squad-name map; use the scorer card's initial/last-name match
            if (faceImg == null) return;

            try { Plugin.LoadArtworkDecoder(); } catch (Exception) { return; }
            _ppMvpFaceTask = Task.Run(() =>
            {
                try
                {
                    using (DiskWrites.Forbid(PanelRead.Reason))
                    {
                        if (faceImg.Bytes == null) return (mk, pKey, (ArtworkPixels)null);
                        var rawPix = ArtworkPixels.Decode(faceImg, 64);
                        return (mk, pKey, ComposePpCircleMvpFace(rawPix, 64));
                    }
                }
                catch (Exception) { return (mk, pKey, (ArtworkPixels)null); }
            });
        }

        // gc-worker-v1: Task.Run worker helpers MUST use System.Math only (zero UnityEngine calls)
        private static float Clamp01W(float v) => v < 0f ? 0f : v > 1f ? 1f : v;

        // ppmix-v1: composites club emblem onto straight rectangular #f2b134 crest cell (System.Math only)
        private static ArtworkPixels ComposePpRectCrest(ArtworkPixels src, int sz, byte br, byte bg, byte bb)
        {
            if (src == null || src.Width <= 0 || src.Height <= 0) return null;
            var rgba = new byte[sz * sz * 4];
            float fit = sz * 0.84f;
            float scale = Math.Min(fit / src.Width, fit / src.Height);
            float dstW = src.Width * scale, dstH = src.Height * scale;
            float offX = (sz - dstW) * 0.5f, offY = (sz - dstH) * 0.5f;

            for (int y = 0; y < sz; y++)
            {
                for (int x = 0; x < sz; x++)
                {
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
                    rgba[o + 3] = 255;
                }
            }
            return new ArtworkPixels(sz, sz, rgba);
        }

        // ppmix-v1: crops player portrait into a circle with 2 px #f2b134 gold border (System.Math only)
        // pp-rowface-v1: row photos share the 오늘의 선수 photo map (same 64 px circle, same match clear); one decode at a time, off the main thread
        private Task<(string MatchKey, string PlayerKey, ArtworkPixels Pix)> _ppRowFaceTask;
        private bool _ppRowFacePlain; // reject a previous layout's result without starting two decodes
        private readonly Queue<string> _ppRowFaceWant = new Queue<string>();
        private readonly HashSet<string> _ppRowFaceTried = new HashSet<string>();
        // pp-face-retry-v1 (PC 230: AMC/AMR/AML/ST rows had no face): FM's face lookup can still be empty when a row first asks
        //   (attack rows bind last); such a name is asked again every 3 s, at most 10 times, instead of being dropped for the match.
        private readonly Dictionary<string, int> _ppRowFaceMiss = new Dictionary<string, int>();
        private DateTime _ppRowFaceRetryAt = DateTime.MinValue;
        private void PpRowFace(int r, string rawName)
        {
            var el = _ppFaceImg[r]; if (el == null) return;
            string key = (rawName ?? "").Trim();
            if (_ppFaceName[r] == key) return;
            _ppFaceName[r] = key; _ppFaceHas[r] = false;
            if (key.Length > 0 && _ppMvpFaceTexMap.TryGetValue(PpRowFaceMapKey(key, _ppBuiltFour), out var t) && t != null) { SetFacePicture(el, t); _ppFaceHas[r] = true; return; }
            try { el.style.backgroundImage = new StyleBackground(StyleKeyword.None); } catch (Exception) { }
            if (key.Length > 0 && _ppRowFaceTried.Add(key)) _ppRowFaceWant.Enqueue(key);
        }
        private void PumpPpRowFaces(string mk)
        {
            if (_ppRowFaceTask != null)
            {
                if (!_ppRowFaceTask.IsCompleted) return;
                var done = _ppRowFaceTask; _ppRowFaceTask = null;
                if (done.Status == TaskStatus.RanToCompletion && done.Result.Pix != null && done.Result.MatchKey == mk && _ppRowFacePlain != _ppBuiltFour)
                {   // Fable S-3: dropped by the layout check → ask again in the current crop instead of no photo until next match
                    if (_ppRowFaceTried.Remove(done.Result.PlayerKey) && _ppRowFaceTried.Add(done.Result.PlayerKey)) _ppRowFaceWant.Enqueue(done.Result.PlayerKey);
                }
                else if (done.Status == TaskStatus.RanToCompletion && done.Result.Pix != null &&
                    done.Result.MatchKey == mk && _ppRowFacePlain == _ppBuiltFour)
                {
                    var tex = UploadPicture(null, done.Result.Pix, new InvalidDataException("pp-row-face"));
                    if (tex != null)
                    {
                        _ppMatchTextures.Add(tex);
                        _ppMvpFaceTexMap[PpRowFaceMapKey(done.Result.PlayerKey, _ppRowFacePlain)] = tex;   // Fable S-3: plain row crop never shares the gold-rim MVP slot
                        for (int r = 0; r < PpMaxRows; r++) if (_ppFaceImg[r] != null && _ppFaceName[r] == done.Result.PlayerKey) { SetFacePicture(_ppFaceImg[r], tex); _ppFaceHas[r] = true; }
                        if (_pp4 != null)
                            foreach (var pr in _pp4.Rows)
                                if (pr?.Face != null && pr.FaceName == done.Result.PlayerKey)
                                {
                                    SetFacePicture(pr.Face, tex);
                                    P4Show(pr.Initials, false);
                                }
                    }
                }
            }
            if (_ppRowFaceWant.Count == 0 && _ppRowFaceMiss.Count > 0 && DateTime.UtcNow >= _ppRowFaceRetryAt)
            {
                _ppRowFaceRetryAt = DateTime.UtcNow.AddSeconds(3);
                foreach (var kv in _ppRowFaceMiss) if (kv.Value < 10) _ppRowFaceWant.Enqueue(kv.Key);
            }
            while (_ppRowFaceWant.Count > 0)
            {
                string key = _ppRowFaceWant.Dequeue();
                if (_ppMvpFaceTexMap.ContainsKey(PpRowFaceMapKey(key, _ppBuiltFour))) { _ppRowFaceMiss.Remove(key); continue; }   // Fable S-1
                string fullName = LiveHub.FullName(key) ?? key;
                ArtworkImage faceImg = LiveHub.FaceByName(key) ?? LiveHub.FaceByName(fullName) ?? ResolveLiveHubFace(key).Image;   // pp-face-v1
                if (faceImg == null) { _ppRowFaceMiss.TryGetValue(key, out int miss); if (miss < 10) _ppRowFaceMiss[key] = miss + 1; if (miss + 1 == 10) Plugin.L.LogInfo("[pp-face] gave up '" + key + "' (full '" + fullName + "') after 10 tries"); continue; }
                if (_ppRowFaceMiss.TryGetValue(key, out int missed)) Plugin.L.LogInfo("[pp-face] retry hit '" + key + "' after " + missed + " miss(es)");   // PC: proves the cause (Fable)
                _ppRowFaceMiss.Remove(key);
                string mk0 = mk, k0 = key;
                try { Plugin.LoadArtworkDecoder(); } catch (Exception) { return; }
                // A live stamina ring surrounds the PP4 face. Only send the crop flag to the worker.
                bool plain = _ppRowFacePlain = _ppBuiltFour;
                _ppRowFaceTask = Task.Run(() =>
                {
                    try
                    {
                        using (DiskWrites.Forbid(PanelRead.Reason))
                        {
                            if (faceImg.Bytes == null) return (mk0, k0, (ArtworkPixels)null);
                            var rawPix = ArtworkPixels.Decode(faceImg, 64);
                            return (mk0, k0, ComposePpCircleMvpFace(rawPix, 64, plain));
                        }
                    }
                    catch (Exception) { return (mk0, k0, (ArtworkPixels)null); }
                });
                return;
            }
        }

        private static string PpRowFaceMapKey(string key, bool plain) => plain ? "\u0001p|" + key : key;

        private static ArtworkPixels ComposePpCircleMvpFace(ArtworkPixels src, int sz, bool plain = false)
        {
            if (src == null || src.Width <= 0 || src.Height <= 0) return null;
            var rgba = new byte[sz * sz * 4];
            float half = sz * 0.5f;
            float outerR = half - 0.5f;
            float innerR = plain ? outerR : outerR - 4.2f; // classic MVP retains its gold rim

            float innerD = innerR * 2f;
            float scale = Math.Max(innerD / src.Width, innerD / src.Height);
            float dstW = src.Width * scale, dstH = src.Height * scale;
            float offX = (sz - dstW) * 0.5f;
            float offY = (sz - dstH) * 0.35f; // slight top bias for faces

            for (int y = 0; y < sz; y++)
            {
                for (int x = 0; x < sz; x++)
                {
                    float dx = x + 0.5f - half, dy = y + 0.5f - half;
                    float d = (float)Math.Sqrt(dx * dx + dy * dy);
                    float outerCov = Clamp01W(outerR + 0.5f - d);
                    if (outerCov <= 0f) continue;

                    float ringMix = plain ? 0f : Clamp01W(d - innerR + 0.5f);
                    float fr = 122f, fg = 122f, fb = 122f;

                    float sx = (x + 0.5f - offX) / scale - 0.5f;
                    float sy = (y + 0.5f - offY) / scale - 0.5f;
                    int ix = (int)Math.Round(sx), iy = (int)Math.Round(sy);
                    if (ix >= 0 && ix < src.Width && iy >= 0 && iy < src.Height)
                    {
                        int so = (iy * src.Width + ix) * 4;
                        float sa = src.Rgba[so + 3] / 255f;
                        if (sa > 0f)
                        {
                            fr = src.Rgba[so] * sa + 55f * (1f - sa);
                            fg = src.Rgba[so + 1] * sa + 58f * (1f - sa);
                            fb = src.Rgba[so + 2] * sa + 66f * (1f - sa);
                        }
                    }

                    // Blend inner face with #f2b134 (242, 177, 52) outer ring
                    float r = fr * (1f - ringMix) + 242f * ringMix;
                    float g = fg * (1f - ringMix) + 177f * ringMix;
                    float b = fb * (1f - ringMix) + 52f * ringMix;

                    int o = (y * sz + x) * 4;
                    rgba[o] = (byte)(int)Math.Round(r);
                    rgba[o + 1] = (byte)(int)Math.Round(g);
                    rgba[o + 2] = (byte)(int)Math.Round(b);
                    rgba[o + 3] = (byte)(int)Math.Round(outerCov * 255f);
                }
            }
            return new ArtworkPixels(sz, sz, rgba);
        }

        // Retained for sibling partial compatibility
        private static ArtworkPixels ComposePpSlantedCrest(ArtworkPixels src, int sz, byte br, byte bg, byte bb)
        {
            if (src == null || src.Width <= 0 || src.Height <= 0) return null;
            var rgba = new byte[sz * sz * 4];
            float fit = sz * 0.92f;
            float scale = Math.Min(fit / src.Width, fit / src.Height);
            float dstW = src.Width * scale, dstH = src.Height * scale;
            float offX = (sz * 0.94f - dstW) * 0.5f, offY = (sz - dstH) * 0.5f;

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

        // ppmix-v1: shows club emblem if decoded, else first letter of club abbreviation ('B')
        private void ApplyPpCrestVisual(int slot, string clubRaw)
        {
            if (_ppCrestImg == null || _ppCrestIni == null) return;
            var tex = slot >= 0 && slot < _ppCrestTex.Length ? _ppCrestTex[slot] : null;
            string letter = PpCrestLetter(clubRaw);
            int key = tex != null ? (slot + 10) : slot;
            if (key != _ppAppliedCrestSlot)
            {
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
                }
            }
            if (tex == null) SetPpText(_ppCrestIni, ref _ppCrestIniCache, letter);
        }

        // Keep the synchronous entry point used by the separate substitution overlay.
        private void BakePpUiTextures()
        {
            foreach (var step in BakePpUiTextureSteps()) { }
        }

        private IEnumerable<(string Piece, string Op)> BakePpUiTextureSteps()
        {
            // ppmix-v1: '오늘의 선수' horizontal gold->transparent gradient (rgba(242,177,52,.18) -> 0)
            if (!_ppBuiltFour && _ppMvpGradTex == null)
            {
                const int W = 128;
                var rgba = new byte[W * 4];
                for (int x = 0; x < W; x++)
                {
                    float t = x / (float)(W - 1);
                    float a = 0.18f * (1f - t);
                    int o = x * 4;
                    rgba[o] = 242; rgba[o + 1] = 177; rgba[o + 2] = 52;
                    rgba[o + 3] = (byte)Mathf.RoundToInt(a * 255f);
                }
                _ppMvpGradTex = RegisterPpUiTex(W, 1, rgba);
                yield return ("pp", "BakeMvpGrad");
            }

            // ppmix-v1: '오늘의 선수' default circular portrait matching mock.css .mf (radial-gradient #c9c9c9 at 50% 38% over #7a7a7a + 2 px #f2b134 ring)
            if (!_ppBuiltFour && _ppMvpAvatarTex == null)
            {
                const int S = 64;
                var rgba = new byte[S * S * 4];
                float half = S * 0.5f, outerR = half - 0.5f, innerR = outerR - 4.2f;
                float dotCx = S * 0.5f, dotCy = S * (1f - 0.38f); // Unity Texture2D y=0 is bottom, so 38% from top = 62% from bottom
                float dotR = innerR * 0.52f;
                for (int y = 0; y < S; y++)
                {
                    for (int x = 0; x < S; x++)
                    {
                        float dx = x + 0.5f - half, dy = y + 0.5f - half;
                        float d = Mathf.Sqrt(dx * dx + dy * dy);
                        float outerCov = Mathf.Clamp01(outerR + 0.5f - d);
                        if (outerCov <= 0f) continue;

                        float ddx = x + 0.5f - dotCx, ddy = y + 0.5f - dotCy;
                        float dd = Mathf.Sqrt(ddx * ddx + ddy * ddy);
                        float dotMix = Mathf.Clamp01(dotR + 0.6f - dd);
                        float gray = Mathf.Lerp(122f, 201f, dotMix); // #7a7a7a -> #c9c9c9

                        float ringMix = Mathf.Clamp01(d - innerR + 0.5f);
                        float r = Mathf.Lerp(gray, 242f, ringMix);
                        float g = Mathf.Lerp(gray, 177f, ringMix);
                        float b = Mathf.Lerp(gray, 52f, ringMix);

                        int o = (y * S + x) * 4;
                        rgba[o] = (byte)Mathf.RoundToInt(r);
                        rgba[o + 1] = (byte)Mathf.RoundToInt(g);
                        rgba[o + 2] = (byte)Mathf.RoundToInt(b);
                        rgba[o + 3] = (byte)Mathf.RoundToInt(outerCov * 255f);
                    }
                }
                _ppMvpAvatarTex = RegisterPpUiTex(S, S, rgba);
                yield return ("pp", "BakeMvpAvatar");
            }

            // ppmix-v1: crisp spherical soccer ball with continuous silver-white rim so it never blends into dark rows
            if (!_ppBuiltFour && _ppBallTex == null)
            {
                const int S = 40;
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

                        // Subtle top-left highlight -> bottom-right silver shading (Unity y=0 is bottom)
                        float light = Mathf.Clamp01(0.94f + (-dx + dy) / (S * 2.4f));
                        float baseV = Mathf.Lerp(196f, 250f, light);

                        // Antialiased central pentagon spot + 5 inset perimeter spots (kept inside bright outer rim)
                        float patchMix = Mathf.Clamp01(S * 0.145f + 0.55f - d);
                        float rimKeep = Mathf.Clamp01((outerR - 1.35f) - d + 0.5f);
                        if (rimKeep > 0f)
                        {
                            for (int k = 0; k < 5; k++)
                            {
                                float rad = (90f + k * 72f) * Mathf.Deg2Rad;
                                float px = cx + Mathf.Cos(rad) * (S * 0.335f);
                                float py = cy + Mathf.Sin(rad) * (S * 0.335f);
                                float pd = Mathf.Sqrt((x + 0.5f - px) * (x + 0.5f - px) + (y + 0.5f - py) * (y + 0.5f - py));
                                float spot = Mathf.Clamp01(S * 0.105f + 0.55f - pd) * rimKeep;
                                if (spot > patchMix) patchMix = spot;
                            }
                        }

                        float v = Mathf.Lerp(baseV, 26f, patchMix);
                        int o = (y * S + x) * 4;
                        rgba[o] = (byte)Mathf.RoundToInt(v);
                        rgba[o + 1] = (byte)Mathf.RoundToInt(v);
                        rgba[o + 2] = (byte)Mathf.RoundToInt(Mathf.Min(255f, v + 4f));
                        rgba[o + 3] = (byte)Mathf.RoundToInt(cov * 255f);
                    }
                }
                _ppBallTex = RegisterPpUiTex(S, S, rgba);
                yield return ("pp", "BakeBall");
            }

            // ppmix-v1: pp-ring-num-v1 shared mask matching SVG stroke-width 2.2 on viewBox 20x20 (~11% stroke width)
            // ReadPpCols ran before the first document yield. The same Cond slot builds both the ring and digits.
            if (_ppBuiltFour && !_ppColCond) yield break;
            if (_ppRingMask == null)
            {
                var mask = new List<(int Offset, float Angle, byte Alpha)>(720);
                for (int y = 0; y < 48; y++)
                {
                    for (int x = 0; x < 48; x++)
                    {
                        float dx = x + 0.5f - 24f, dy = y + 0.5f - 24f;
                        float d = Mathf.Sqrt(dx * dx + dy * dy);
                        float coverage = Mathf.Clamp01(23.5f - d) * Mathf.Clamp01(d - 18.2f);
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
            // One transparent sweep per step serves every PP4 palette. Tint the
            // Image on a value or style change. No texture uploads on the goal frame.
            if (_ppBuiltFour)
            {
                for (int st = 1; st <= 12; st++)
                {
                    if (_pp4Arcs[st] != null) continue;
                    _pp4Arcs[st] = BakePpRingStepTex(Color.white, st, maskOnly: true);
                    yield return ("pp", "BakeRing");
                }
                yield break;
            }
            for (int d = 0; d < 5; d++)
            {
                int t = PpCondPalIdx(PpCondDefault[d]);
                _ppRingTextures[t, 0] = _ppRingEmptyTex;
                for (int st = 1; st <= 12; st++)
                {
                    if (_ppRingTextures[t, st] != null) continue;
                    _ppRingTextures[t, st] = BakePpRingStepTex(_ppCondPal[t], st);
                    yield return ("pp", "BakeRing");
                }
            }
        }

        private (int Offset, float Angle, byte Alpha)[] _ppRingMask;

        private readonly Texture2D[] _pp4Arcs = new Texture2D[13];

        private Texture2D BakePpRingStepTex(Color arcCol, int step12, bool maskOnly = false)
        {
            const int S = 48;
            var rgba = new byte[S * S * 4];
            float sweepDeg = Mathf.Clamp(step12, 0, 12) * 30f;
            foreach (var (o, angle, alpha) in _ppRingMask)
            {
                if (maskOnly)
                {
                    float coverage = step12 >= 12 ? 1f : Mathf.Clamp01((sweepDeg - angle) * .5f + .5f);
                    rgba[o] = rgba[o + 1] = rgba[o + 2] = 255;
                    rgba[o + 3] = (byte)Mathf.RoundToInt(coverage * alpha);
                    continue;
                }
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
            if (tex != null)
            {
                _ppUiTextures.Add(tex);
                tex.hideFlags = HideFlags.HideAndDontSave;
            }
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
                el.style.borderTopWidth = el.style.borderBottomWidth = el.style.borderLeftWidth = el.style.borderRightWidth = new StyleFloat(Mathf.Max(1.5f, sz * 0.10f));
                el.style.borderTopColor = el.style.borderBottomColor = el.style.borderLeftColor = el.style.borderRightColor = new StyleColor(PpRingTrack);
            }
            return el;
        }

        // PP4 owns two paint paths. The thin rounded border is independent of texture upload
        // and survives a failed or silently clipped image. The 48 px arc sits above it, behind the label.
        private VisualElement MakePpRingElement(float sz, out Image arc)
        {
            var host = MakePpRingElement(sz);
            var style = host.style;
            float stroke = sz / 15f;
            style.backgroundColor = new StyleColor(PpRingInnerBg);
            style.borderLeftWidth = style.borderRightWidth = style.borderTopWidth = style.borderBottomWidth = new StyleFloat(stroke);
            style.borderLeftColor = style.borderRightColor = style.borderTopColor = style.borderBottomColor = new StyleColor(PpRingTrack);
            arc = null;
            try
            {
                var image = new Image { pickingMode = PickingMode.Ignore, tintColor = Color.white };
                // As in Artwork.Picture, ScaleMode lives in an optional interop assembly.
                try
                {
                    var scale = typeof(Image).GetProperty("scaleMode");
                    if (scale?.CanWrite == true && scale.PropertyType.IsEnum)
                        scale.SetValue(image, Enum.Parse(scale.PropertyType, "ScaleToFit"));
                }
                catch (Exception) { } // square texture and viewport have the same aspect ratio
                var layer = image.style;
                layer.position = Position.Absolute;
                layer.left = layer.top = new StyleLength(-stroke); // offset the host border
                layer.width = layer.height = new StyleLength(sz);
                layer.flexShrink = 0f;
                host.Add(image);
                arc = image;
            }
            catch (Exception) { } // the independent border still carries the FM colour
            return host;
        }

        private int _ppRingLogs;
        private bool _ppRingLayoutLogged;

        // Classic rows and the shared picker retain their own layout and background path.
        private void ApplyPpFitnessRing(VisualElement el, ref byte cacheKey, int cond) =>
            PaintPpFitnessRing(el, ref cacheKey, cond, null, false);

        private void ApplyPpFitnessRing(VisualElement el, ref byte cacheKey, int cond, Image arc, P4Cue cue = P4Cue.None) =>
            PaintPpFitnessRing(el, ref cacheKey, cond, arc, true, cue);

        private void PaintPpFitnessRing(VisualElement el, ref byte cacheKey, int cond, Image arc, bool board,
            P4Cue cue = P4Cue.None)
        {
            if (el == null) return;
            int step = cond <= 0 ? 0 : cond >= 100 ? 12 : Mathf.Clamp(Mathf.RoundToInt(cond * 12f / 100f), 1, 11);
            Color col = step == 0 ? PpRingTrack : PpCondColour(cond);
            int tier = step == 0 ? 0 : PpCondPalIdx(col);
            byte key = (byte)((tier << 4) | step);
            if (key == cacheKey) return;
            Texture2D tex = board ? _pp4Arcs[step] : step == 0 ? _ppRingEmptyTex : _ppRingTextures[tier, step];
            if (!board && step > 0 && tex == null && _ppRingEmptyTex != null)
            {
                // A newly sampled FM colour, once per missing step. No texture work on a cache hit.
                try { tex = _ppRingTextures[tier, step] = BakePpRingStepTex(_ppCondPal[tier], step); }
                catch (Exception) { tex = null; }
            }

            bool bound = false;
            if (board)
            {
                var rim = el.style;
                bool marked = cue != P4Cue.None;
                Color track = marked ? Color.Lerp(P4CueFill(cue), P4CueInk(cue), .28f) :
                    _ppLook.Family ? _ppLook.Track : PpRingTrack;
                Color tint = cue == P4Cue.Low ? P4Rgb(0xffe69d) : marked ? P4CueInk(cue) :
                    _ppLook.Family && _ppLook.Light ? Color.Lerp(col, _ppLook.Text, .38f) : col;
                tint.a = 1f;
                rim.backgroundColor = new StyleColor(_ppLook.Family ? Color.clear : _ppLook.Cell);
                if (arc != null)
                {
                    try
                    {
                        arc.image = tex;
                        arc.tintColor = tint;
                        bound = step == 0 || (tex != null && arc.image == tex);
                    }
                    catch (Exception) { try { arc.image = null; } catch (Exception) { } }
                }
                // Retain the independent fallback border under the tintable arc.
                var ink = new StyleColor(tint);
                var rest = new StyleColor(track);
                rim.borderRightColor = !bound && step > 0 ? ink : rest;
                rim.borderBottomColor = !bound && step >= 5 ? ink : rest;
                rim.borderLeftColor = !bound && step >= 8 ? ink : rest;
                rim.borderTopColor = !bound && step == 12 ? ink : rest;
            }
            else
            {
                if (tex != null)
                {
                    try { el.style.backgroundImage = new StyleBackground(tex); bound = true; }
                    catch (Exception) { }
                }
                if (!bound)
                {
                    var rim = el.style;
                    rim.borderLeftWidth = rim.borderRightWidth = rim.borderTopWidth = rim.borderBottomWidth = new StyleFloat(2f);
                    rim.borderLeftColor = rim.borderRightColor = rim.borderTopColor = rim.borderBottomColor = new StyleColor(col);
                }
            }
            // Never report a failed assignment as an atlas hit. A later bind can recover in place.
            cacheKey = bound ? key : (byte)255;
            if (board && _ppRingLogs < 4)
            {
                _ppRingLogs++;
                try { Plugin.L.LogInfo($"[pp-ring] cond {cond} step {step} tier {tier} tex {(tex == null ? "null" : tex.width + "x" + tex.height)} empty {(_ppRingEmptyTex != null)} mask {_ppRingMask?.Length ?? 0} path {(bound ? "image+rim" : "rim")}"); }
                catch (Exception) { }
            }
        }

        // The first row binds while the document is hidden. Check its box only after publish/layout.
        private void LogPpRingLayout()
        {
            var ring = _pp4?.Rows[0]?.Ring;
            if (ring == null) return;
            try
            {
                var wb = ring.worldBound;
                if (!(wb.width > 0 && wb.height > 0)) return;
                _ppRingLayoutLogged = true;
                Plugin.L.LogInfo($"[pp-ring] visible box {wb.width:0}x{wb.height:0} shown {ring.resolvedStyle.display}/{ring.resolvedStyle.opacity:0.00}");
            }
            catch (Exception) { _ppRingLayoutLogged = true; }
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

        /// <summary>ppmix-v1: font-independent red '+' injury badge (#e5484d bg, white '+' cross, 2 px radius).</summary>
        private static VisualElement MakePpPlusChip(float sz)
        {
            var chip = new VisualElement { pickingMode = PickingMode.Ignore };
            chip.style.position = new StyleEnum<Position>(Position.Relative);
            chip.style.width = chip.style.height = new StyleLength(sz);
            chip.style.backgroundColor = new StyleColor(PpInjBg);
            chip.style.flexShrink = new StyleFloat(0f);
            Round(chip, Mathf.Max(1.5f, sz * 0.18f));
            float arm = sz * 0.56f, th = Mathf.Max(1.5f, sz * 0.18f);
            chip.Add(PpPxBar((sz - arm) * 0.5f, (sz - th) * 0.5f, arm, th, PpInjFg));
            chip.Add(PpPxBar((sz - th) * 0.5f, (sz - arm) * 0.5f, th, arm, PpInjFg));
            return chip;
        }

        /// <summary>Font-independent up/down arrow icon built from pixel VisualElements (used by bench &amp; SubQ).</summary>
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

        // Retained for sibling partial compatibility (SubQ)
        private static byte PpChipRatingTier(float r)
        {
            if (r <= 0f) return 0;
            float r1 = Mathf.Round(r * 10f) * 0.1f;
            return r1 >= 8.0f ? (byte)4 : r1 >= 7.0f ? (byte)3 : r1 >= 6.0f ? (byte)2 : (byte)1;
        }

        private static Color PpChipRatingBg(byte tier) =>
            tier == 4 ? PpChipTop : tier == 3 ? PpChipGood : tier == 2 ? PpChipMid : tier == 1 ? PpChipLow : Color.clear;

        private static bool PpIsHangul(string s)
        {
            if (string.IsNullOrEmpty(s)) return false;
            for (int i = 0; i < s.Length; i++)
                if (s[i] >= 0xAC00 && s[i] <= 0xD7A3) return true;
            return false;
        }

        /// <summary>Full player display name ('B. Marshall', '김민수') resolved via LiveHub.FullName; never cut to 'F...'.</summary>
        private static string PpName(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return "";
            return PpResolvedName(LiveHub.FullName(name) ?? name);
        }

        private static string PpResolvedName(string name)
        {
            string full = (name ?? "").Trim();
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
            return StringInfo.GetNextTextElement(full) + ". " + rest;
        }

        private void SetPpVisible(bool on)
        {
            if (!on) _pp4?.Follow?.Clear();
            if (!on && _ppPending != null) { DropPpData(); _ppNextData = default; }
            if (_ppBoard == null || _ppVisible == on) return;
            _ppVisible = on;
            if (!on)
            {
                _mvPp.ClearHot();
                if (_pp4?.Hover != null && LiveMatch.CardNow is { } card && IsFullTimePeriod(card.Period))
                    P4HoverReset(_pp4);
                else P4HoverStop(_pp4);
            }
            else InvalidateSubPlacement();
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
            _ppReleased = null;
            if (_ppPending != null) { DropPpData(); _ppNextData = default; }
            Array.Clear(_ppRowKeys);
            if (_pp4 != null) _pp4.ResetMatch();
            _ppCrestMatchKey = _ppCrestDate = null;
            _ppCrestTriedMask = 0;
            _ppCrestBgPacked[0] = _ppCrestBgPacked[1] = -1;
            _ppAppliedCrestSlot = -1;
            _ppCrestTex[0] = _ppCrestTex[1] = null;
            _ppMvpFaceTexMap.Clear();
            _ppMvpFaceTried.Clear();
            _ppRowFaceTried.Clear(); _ppRowFaceWant.Clear(); _ppRowFaceMiss.Clear(); Array.Clear(_ppFaceName); Array.Clear(_ppFaceHas);
            if (_pp4 != null) foreach (var pr in _pp4.Rows) if (pr != null) { pr.FaceName = null; if (pr.Face != null && _ppMatchTextures.Count > 0) try { pr.Face.style.backgroundImage = new StyleBackground(StyleKeyword.None); } catch (Exception) { } }   // pp-pos-face-v1
            _ppAppliedMvpFaceKey = null;
            for (int i = 0; i < _ppMatchTextures.Count; i++)
                try { if (_ppMatchTextures[i] != null) UnityEngine.Object.Destroy(_ppMatchTextures[i]); } catch (Exception) { }
            _ppMatchTextures.Clear();
        }

        private void ClearPpUiTextures()
        {
            _ppRingLogs = 0;
            _ppRingLayoutLogged = false;
            _ppRingEmptyTex = _ppCrestPlateTex = _ppAmberLineTex = _ppGrpLineTex = _ppBallTex = _ppMvpGradTex = _ppMvpAvatarTex = null;
            Array.Clear(_ppBands);
            Array.Clear(_pp4Arcs);
            _ppAppliedBandPal = default;
            for (int t = 0; t < 8; t++) for (int s = 0; s <= 12; s++) _ppRingTextures[t, s] = null; _ppCondPal.Clear();
            for (int i = 0; i < _ppUiTextures.Count; i++)
                try { if (_ppUiTextures[i] != null) UnityEngine.Object.Destroy(_ppUiTextures[i]); } catch (Exception) { }
            _ppUiTextures.Clear();
        }

        private void HideInFmPp(string why)
        {
            DropPpData();
            Array.Clear(_ppBuf);
            _ppSteps?.Dispose();
            _ppSteps = null;
            Array.Clear(_ppRowKeys);
            bool had = _ppObject != null;
            ResetInFmPpBenchRefs();
            ClearPpMatchTextures();
            ClearPpUiTextures();
            _pp4 = null; _ppBuiltFour = false;
            try { if (_ppObject != null) UnityEngine.Object.Destroy(_ppObject); } catch (Exception) { }
            try { if (_ppSettings != null) UnityEngine.Object.Destroy(_ppSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM pp (ppmix-v1): removed (" + why + ").");

            _mvPp.Detach();
            _ppObject = null; _ppSettings = null;
            _ppBoard = _ppHeaderBand = _ppHeaderLine = _ppCrestBox = _ppCrestImg = _ppBodyWrap = _ppMvpRow = _ppMvpFace = _ppColHdrRow = _ppMoreRow = null;
            _ppCrestIni = _ppHeaderClub = _ppHeaderTitle = _ppScoreLbl = _ppVsLbl = _ppMinPill = _ppMvpTagLbl = _ppMvpNameLbl = _ppMvpRtLbl = _ppMoreLbl = null;
            _ppHeaderClubCache = _ppScoreCache = _ppVsCache = _ppMinCache = _ppMvpNameCache = _ppMvpRtCache = _ppMoreCache = _ppCrestIniCache = null;
            _ppMvpRtToneCache = 0;

            for (int i = 0; i < PpMaxRows; i++)
            {
                _ppGrpRows[i] = _ppRows[i] = _ppNameWrap[i] = _ppCardMark[i] = _ppInjChip[i] = _ppBodyCell[i] = null;
                _ppGNum[i] = _ppANum[i] = null;
                _ppGaCell[i] = _ppGoalWrap[i] = _ppGoalBall[i] = _ppAstWrap[i] = _ppCondCell[i] = _ppCondRing[i] = _ppRatingWrap[i] = _ppFaceImg[i] = null;
                _ppGrpLbls[i] = _ppNo[i] = _ppName[i] = _ppBodyBad[i] = _ppGoalCnt[i] = _ppAstLbl[i] = _ppCond[i] = _ppRating[i] = _ppFaceIni[i] = null;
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
                Plugin.L.LogInfo($"In-FM pp (ppmix-v1) last minute: frames {_ppFrames}, shown {_ppShownFrames}, text updates {_ppUpdates}, " +
                    $"our work avg {_ppTicks * 1e6 / f / _ppFrames:0.0} µs/frame, worst {_ppTicksMax * 1000.0 / f:0.00} ms, build {(_ppCreateMs < 0 ? "-" : _ppCreateMs.ToString("0.0"))} ms.");
            }
            _ppLogAt = now;
            _ppTicks = _ppTicksMax = _ppFrames = _ppUpdates = _ppShownFrames = 0;
        }
    }
}
