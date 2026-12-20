using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Threading.Tasks;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-ftbody-v1 (61 ftbody, default ON via <c>InFmExtraOn("ftbody")</c>; <c>-ftbody</c> falls back to full A+ header/MOM):
    /// Headless, 100% opaque full-time body card placed directly beneath FM's own full-time result header
    /// (650 x &lt;=300 px at 1080p, top = FM result header bottom or 22% fallback, 12 px real text floor at 720p).
    /// Eliminates duplicate crests/large header/MOM and post-match background bleed-through while keeping pass-map tab, drag/fold/close, and ft-leave.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private static readonly int[] MileSteps = { 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100 };   // kept for FT milestone line (GPT-68 moved the scorer copy out)
        // Both result panels use the same broadcast palette while retaining explicit skin choices.
        private InFmLook ResultLook => FamilyLook("other");
        private VisualElement _ftGroundMark, _ftGroundGrid;
        private readonly LiveMatch.StatSnap[] _ftGroundStats = new LiveMatch.StatSnap[4];
        private readonly Label[] _ftGroundNum = new Label[4];
        private readonly VisualElement[] _ftGroundH = new VisualElement[4], _ftGroundA = new VisualElement[4];
        private readonly int[] _ftGroundWidths = new int[4];
        private bool _ftGroundMineHome, _ftGroundReady;
        private VisualElement _ftLeft, _ftRight, _ftPlayersSep, _ftStatsSep, _ftRule;
        private Label _ftStamp, _ftSummaryScore, _ftPlayersHeader, _ftFormHeader, _ftTop3Tail, _ftMileTag, _ftNextTag;

        // Repaint existing elements, including a dismissed FT view cached for next time.
        // No re-entry into live data, timing, spoiler, movement or close logic.
        private void RefreshResultLook()
        {
            if (_htCard == null && _ftSurface == null) return;
            var look = ResultLook;
            if (_htCard != null && _htAdvTag != null) PaintHtLook(look);
            if (_ftSurface != null && _ftNextTag != null)
            {
                PaintFtLook(look);
                _ftPassKey = null; // refresh the existing pass-map tab at its normal cadence
            }
        }

        private static void PaintResultFrame(VisualElement card, VisualElement header, Label stamp, InFmLook look, float u)
        {
            var s = card.style;
            s.backgroundColor = new StyleColor(new Color(look.Bg.r, look.Bg.g, look.Bg.b, 1f));
            bool paper = look.Id == "e";
            s.borderLeftWidth = s.borderRightWidth = s.borderBottomWidth = new StyleFloat((paper ? 2f : 1f) * u);
            s.borderLeftColor = s.borderRightColor = s.borderBottomColor = new StyleColor(look.Rim);
            s.borderTopWidth = new StyleFloat((look.Id is "a" or "c" or "e" ? 2f : 1f) * u);
            s.borderTopColor = new StyleColor(look.Id is "a" or "c" ? look.Accent : look.Rim);
            Round(card, look.Radius * u);
            header.style.backgroundColor = new StyleColor(look.Head);
            if (look.Broadcast7)
            {
                s.borderTopColor = new StyleColor(ClubStripe(Set51.Club(look.Assist), look.Head, look.Accent));
                s.borderTopWidth = new StyleFloat(3f * u);
                BroadcastKey(header, look.Accent, 4f * u);
            }
            header.style.borderBottomWidth = new StyleFloat(u);
            header.style.borderBottomColor = new StyleColor(paper ? look.Text : look.Divider);
            stamp.style.backgroundColor = new StyleColor(look.Accent);
            stamp.style.color = new StyleColor(look.OnAccent);
        }

        private static void PaintResultButtons(VisualElement host, InFmLook look)
        {
            for (int i = 0; i < host.childCount; i++)
            {
                var button = host.ElementAt(i)?.TryCast<Button>();
                if (button == null) continue;
                var s = button.style;
                s.backgroundColor = new StyleColor(look.Cell);
                s.color = new StyleColor(look.Text);
                s.borderLeftColor = s.borderRightColor = s.borderTopColor = s.borderBottomColor = new StyleColor(look.Border);
            }
        }

        private void PaintFtLook(InFmLook look)
        {
            float u = FtPx(1f);
            GroundHeader(ref _ftGroundMark, _ftGoalsRow, look, u);
            PaintResultFrame(_ftSurface, _ftGoalsRow, _ftStamp, look, u);
            PaintResultButtons(_ftCard, look);
            _ftShadow.style.backgroundColor = new StyleColor(new Color(0f, 0f, 0f, look.Light ? .16f : .42f));
            Round(_ftShadow, (look.Radius + 2f) * u);
            _ftRule.style.backgroundColor = new StyleColor(look.Id == "e" ? look.Text : Color.clear);
            _ftSubCenterLbl.style.color = new StyleColor(look.HeadText);
            if (_ftSummaryScore != null) _ftSummaryScore.style.color = new StyleColor(look.HeadAccent);
            _ftHomeGoalsLbl.style.color = _ftAwayGoalsLbl.style.color = new StyleColor(look.HeadAccent);
            _ftHomeRedsLbl.style.color = _ftAwayRedsLbl.style.color = new StyleColor(look.HeadText);
            StyleFtCompactTabPill(_ftTabDeskLbl, _ftTabIdx == 0, look);
            StyleFtCompactTabPill(_ftTabPassLbl, _ftTabIdx == 1, look);

            var text = new StyleColor(look.Text);
            var dim = new StyleColor(look.Dim);
            var line = new StyleColor(look.Divider);
            var key = new StyleColor(look.Accent);
            var cell = new StyleColor(look.Cell);
            _ftLeft.style.borderRightColor = line;
            _ftRight.style.backgroundColor = new StyleColor(Color.Lerp(look.Bg, look.Alt, .3f));
            _ftLeftSep.style.backgroundColor = _ftPlayersSep.style.backgroundColor = line;
            if (_ftStatsSep != null) _ftStatsSep.style.backgroundColor = line;
            _ftLeftTitle.style.color = _ftOthHdr.style.color = _ftPlayersHeader.style.color = _ftFormHeader.style.color = key;
            _ftLeftMetaPre.style.color = _ftLeftMetaPost.style.color = _ftLeftMetaDelta.style.color = dim;
            _ftOthEmptyLbl.style.color = _ftMomWaitLbl.style.color = _ftFormWaitLbl.style.color = dim;
            _ftFormTailLbl.style.color = key;
            for (int i = 0; i < FtTblRows; i++)
            {
                bool mine = _ftTblRowEls[i].style.borderLeftWidth.value > 0f;
                _ftTblPos[i].style.color = mine ? key : dim;
                _ftTblTeam[i].style.color = _ftTblPts[i].style.color = text;
                _ftTblGd[i].style.color = _ftTblDelta[i].style.color = dim;
                _ftTblRowEls[i].style.borderLeftColor = key;
                _ftTblRowEls[i].style.backgroundColor = new StyleColor(mine ? look.Cell : Color.clear);
            }
            for (int i = 0; i < FtOthRows; i++)
            {
                _ftOthHome[i].style.color = _ftOthAway[i].style.color = _ftOthScore[i].style.color = text;
                _ftOthScore[i].style.backgroundColor = cell;
                _ftOthPk[i].style.color = key;
            }
            for (int i = 0; i < FtTopChips; i++)
            {
                if (_ftTop3Chips[i] == null) continue;
                var chip = _ftTop3Chips[i].style;
                chip.backgroundColor = cell;
                chip.borderTopColor = chip.borderBottomColor = chip.borderLeftColor = chip.borderRightColor = line;
                _ftTop3Lbls[i].style.color = text;
            }
            if (_ftGroundReady) ShowFtGroundStats(look);
            _ftXgPossLbl.style.color = text;
            _ftXgPossLbl.style.backgroundColor = cell;
            if (_ftShotsLbl != null)
            {
                _ftShotsLbl.style.color = text;
                _ftShotsLbl.style.backgroundColor = cell;
            }
            _ftMileRow.style.backgroundColor = _ftNextRow.style.backgroundColor = cell;
            _ftMileRow.style.borderTopColor = _ftNextRow.style.borderTopColor = line;
            _ftMileTag.style.backgroundColor = _ftNextTag.style.backgroundColor = key;
            _ftMileTag.style.color = _ftNextTag.style.color = new StyleColor(look.OnAccent);
            _ftMileTitleLbl.style.color = _ftNextLeftLbl.style.color = text;
            _ftMileSubLbl.style.color = _ftNextRightLbl.style.color = dim;

            if (_ftBuiltBody) return;
            // The optional legacy layout retains the score, both crests and full MOM block.
            _ftHead.style.backgroundColor = new StyleColor(look.Bg);
            _ftHeadGoldLine.style.backgroundColor = key;
            _ftHomeLbl.style.color = _ftAwayLbl.style.color = text;
            _ftHsLbl.style.color = _ftPkLbl.style.color = key;
            _ftAsLbl.style.color = _ftDashLbl.style.color = text;
            _ftTop3Tail.style.color = _ftMomLine.style.color = dim;
            _ftMomName.style.color = _ftMomSeaLbl.style.color = text;
            _ftMomVal.style.backgroundColor = key;
            _ftMomVal.style.color = new StyleColor(look.OnAccent);
            var face = _ftMomFaceBox.style;
            face.borderLeftColor = face.borderRightColor = face.borderTopColor = face.borderBottomColor = key;
        }

        private const float FtLegacyTopY = 146f, FtLegacyW = 620f, FtLegacyH = 360f, FtLegacyLeftW = 310f;
        private const float FtBodyW = 650f, FtBodyMaxH = 300f, FtBodyLeftW = 318f, FtDefaultHeaderFrac = 0.22f, FtHeaderGapPx = 6f;
        private const double FtHoldSeconds = 600.0;
        private const int FtTblRows = 5, FtOthRows = 6, FtFormBoxes = 5, FtOthLeagueLegacyRows = 4, FtOthLeagueBodyRows = 2, FtTopChips = 3;
        private const int FtHeaderScanMaxNodes = 350;

        private static readonly string[] FmHeaderKeywords =
        {
            "header", "scoreboard", "score-board", "fulltime", "full-time", "match-header", "result-header", "match-title", "banner"
        };

        private static bool _ftBodyStatic = true;

        private static float FtPx(float px1080) => px1080 / InFmTextK();
        private static float FtFs(float px1080, bool is720, float minFs) =>
            is720 ? Mathf.Max(px1080 / InFmTextK(), minFs) : (px1080 / InFmTextK());

        private bool IsFtBodyWanted => InFmExtraOn("ftbody") && (!InFmCfg.HasJson || InFmCfg.GetBool("ft", "ftbody", true));

        internal static float FtCardWidth
        {
            get
            {
                float w = _ftBodyStatic ? FtBodyW : FtLegacyW;
                return PpPanelScale() < 0.74f
                    ? Mathf.Max(FtPx(w), (12f / PpPanelScale()) * (_ftBodyStatic ? 44.0f : 37.5f))
                    : FtPx(w);
            }
        }

        private float FtLegacyMinHeight() => PpPanelScale() < 0.74f
            ? Mathf.Max(FtPx(FtLegacyH), (12f / PpPanelScale()) * 23.0f)
            : FtPx(FtLegacyH);

        internal static volatile bool InFmFtWanted;
        /// <summary>Fable FIX-1 (c82417e3): the live read asks the board context values (cup/PO/aggregate/colours) only while our in-FM bar is on.</summary>
        internal static volatile bool InFmBoardWanted;

        private GameObject _ftObject;
        private PanelSettings _ftSettings;
        private VisualElement _ftHolder, _ftCard, _ftShadow, _ftSurface, _ftDragZone, _ftHead, _ftHeadGoldLine, _ftBody, _ftGoalsRow, _ftTabRow, _ftDeskPane, _ftPassPane;
        private VisualElement _ftSubLeft, _ftSubRight;
        private VisualElement _ftHomeCrestBox, _ftHomeCrestImg, _ftAwayCrestBox, _ftAwayCrestImg;
        private Label _ftHomeCrestIni, _ftAwayCrestIni;
        private VisualElement _ftHomeGoalWrap, _ftHomeBallIcon, _ftHomeRedWrap, _ftHomeRedCard;
        private VisualElement _ftAwayGoalWrap, _ftAwayBallIcon, _ftAwayRedWrap, _ftAwayRedCard;
        private Label _ftHomeGoalsLbl, _ftHomeRedsLbl, _ftSubCenterLbl, _ftAwayGoalsLbl, _ftAwayRedsLbl;

        private VisualElement _ftTblSec, _ftLeftSep, _ftOthSec, _ftMomFaceBox, _ftMomFace, _ftTop3Row, _ftFormRow, _ftMileRow, _ftNextRow;
        private VisualElement _ftLeftMetaWrap, _ftLeftMetaArrImg, _ftLeftMetaTriImg;
        private Label _ftHomeLbl, _ftHsLbl, _ftDashLbl, _ftAsLbl, _ftAwayLbl, _ftPkLbl;
        private Label _ftTabDeskLbl, _ftTabPassLbl, _ftLeftTitle, _ftLeftMetaPre, _ftLeftMetaPost, _ftLeftMetaDelta, _ftOthEmptyLbl, _ftOthHdr;
        private Label _ftMomName, _ftMomVal, _ftMomLine, _ftMomSeaLbl, _ftMomInit, _ftMomWaitLbl, _ftXgPossLbl, _ftShotsLbl;
        private readonly VisualElement[] _ftTop3Chips = new VisualElement[FtTopChips];
        private readonly Label[] _ftTop3Lbls = new Label[FtTopChips];
        private Label _ftFormWaitLbl, _ftFormTailLbl, _ftMileTitleLbl, _ftMileSubLbl, _ftNextLeftLbl, _ftNextRightLbl;
        private readonly Label[] _ftFormCells = new Label[FtFormBoxes];
        private readonly char[] _ftRecentBuf = new char[32], _ftBox5Buf = new char[FtFormBoxes];

        internal readonly struct FtGoalRow
        {
            public readonly string Main, Assist;
            public FtGoalRow(string m, string a) { Main = m; Assist = a; }
        }

        private readonly VisualElement[] _ftOthRows = new VisualElement[FtOthRows];
        private readonly Label[] _ftOthHome = new Label[FtOthRows], _ftOthScore = new Label[FtOthRows], _ftOthAway = new Label[FtOthRows], _ftOthPk = new Label[FtOthRows];
        private readonly (string Home, string Hs, string As, string Away, bool Done)[] _ftOthBuf = new (string, string, string, string, bool)[FtOthRows];

        private readonly VisualElement[] _ftTblRowEls = new VisualElement[FtTblRows], _ftTblDeltaWrap = new VisualElement[FtTblRows], _ftTblDeltaTri = new VisualElement[FtTblRows];
        private readonly Label[] _ftTblPos = new Label[FtTblRows], _ftTblTeam = new Label[FtTblRows], _ftTblDelta = new Label[FtTblRows];
        private readonly Label[] _ftTblGd = new Label[FtTblRows], _ftTblPts = new Label[FtTblRows];
        private readonly LiveMatch.TableRowSnap[] _ftTblBuf = new LiveMatch.TableRowSnap[FtTblRows];

        private readonly Dictionary<Label, string> _ftCache = new();
        private readonly Queue<VisualElement> _ftHdrQueue = new(64);
        // The scorer cache now contains 138:178 crops. Keep the square avatar
        // on the original artwork path and own any texture we upload here.
        private readonly Dictionary<string, Texture2D> _ftFaces = new(StringComparer.OrdinalIgnoreCase);
        private readonly List<(string Key, ArtworkImage Img, Task<ArtworkPixels> Task)> _ftFaceLoads = new(2);
        private Task<(string Key, ArtworkImage HImg, ArtworkPixels HPix, ArtworkImage AImg, ArtworkPixels APix)> _ftCrestTask;
        private readonly List<Texture2D> _ftCrestOwned = new(4);
        private Texture2D _ftHomeCrestTex, _ftAwayCrestTex;
        private string _ftCrestKey;

        private Button _ftClose;
        private Il2CppSystem.Action _ftCloseHandler;
        private readonly List<object> _ftHover = new();
        private bool _ftHot, _ftLmbWasDown, _ftDismissAsk, _ftOn, _ftBroken, _ftActive, _ftTblLogged, _ftPkLogged, _ftBuilt720, _ftBuiltBody = true;
        private bool _ftHdrMeasured, _ftHdrRetried, _ftHadCustomPos;
        private string _ftHdrDiag;
        private int _ftTabIdx;
        private DateTime _ftNextLook = DateTime.MinValue, _ftShownAt = DateTime.MinValue, _ftLogAt = DateTime.MinValue;
        private string _ftShownKey, _ftQueuedFace;
        private DateTime? _ftShownDay;
        private long _ftTicks, _ftTicksMax, _ftFrames, _ftUpdates, _ftShownFrames;
        private double _ftCreateMs = -1;

        // ft-leave-v1 + ft-leave-v2: close card once FM leaves the match screen.
        private DateTime _ftLeaveNext = DateTime.MinValue;
        private bool _ftLeaveSeen, _ftLeaveBroken;
        private int _ftLeaveMiss;
        private FM.Match.MatchPlaybackController _ftLeaveCtl;

        private bool FtLeftMatchScreen(DateTime now)
        {
            if (_ftLeaveBroken || now < _ftLeaveNext) return false;
            _ftLeaveNext = now.AddSeconds(2);
            try
            {
                var ctl = _ftLeaveCtl;
                bool alive = !(ctl is null) && !ctl.WasCollected && ctl != null && ctl.isActiveAndEnabled;
                if (!alive)
                {
                    ctl = _ftLeaveCtl = UnityEngine.Object.FindObjectOfType<FM.Match.MatchPlaybackController>();
                    alive = ctl != null && ctl.isActiveAndEnabled;
                }
                if (alive) { _ftLeaveSeen = true; _ftLeaveMiss = 0; return false; }
                _ftLeaveCtl = null;
                ++_ftLeaveMiss;
                if (!_ftLeaveSeen && _ftLeaveMiss >= 5) _ftLeaveNext = DateTime.MaxValue;
                return _ftLeaveSeen && _ftLeaveMiss >= 2;
            }
            catch (Exception e)
            {
                _ftLeaveBroken = true;
                try { Plugin.L.LogInfo("In-FM ft (lab): leave check off (" + e.GetType().Name + ")."); } catch (Exception) { }
                return false;
            }
        }

        /// <summary>
        /// Main-thread-only bounded BFS walk (&lt;= 350 nodes) over FM's active UIDocuments to measure the bottom edge
        /// of FM's full-time result header container (bottom within 14%..32% of screen height).
        /// Falls back cleanly to 22% of screen height + 6 px gap (~244 real px at 1080p) when absent or out of range.
        /// </summary>
        private int _ftHdrVisited;
        // ft-hdr-ms-v1 (Fable ask): time + node count of the header search, shown in the 'shown' log line.
        private float ResolveFtBodyTopPanel(out bool measured, out string diag)
        {
            long t0 = Stopwatch.GetTimestamp();
            _ftHdrVisited = 0;
            float r = ResolveFtBodyTopPanelCore(out measured, out diag);
            double ms = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            diag = diag + " · " + ms.ToString("0.00", CultureInfo.InvariantCulture) + " ms/" + _ftHdrVisited + " nodes";
            return r;
        }

        private float ResolveFtBodyTopPanelCore(out bool measured, out string diag)
        {
            float panelH = Mathf.Max(360f, Screen.height / PpPanelScale());
            float gap = FtPx(FtHeaderGapPx);
            float fallback = FtDefaultHeaderFrac * panelH + gap;
            measured = false;
            diag = "22% fallback";
            try
            {
                var all = UnityEngine.Object.FindObjectsOfType(Il2CppType.Of<UIDocument>());
                if (all == null || all.Length == 0) return fallback;

                float bestFrac = -1f;
                int bestScore = -1;
                string bestTag = null;
                int visited = 0;

                for (int d = 0; d < all.Length && visited < FtHeaderScanMaxNodes; d++)
                {
                    var doc = all[d]?.TryCast<UIDocument>();
                    if (doc == null || !doc.isActiveAndEnabled) continue;
                    string gname = "";
                    try { gname = doc.gameObject?.name ?? ""; } catch (Exception) { }
                    if (gname.StartsWith(OwnName, StringComparison.Ordinal)
                        || gname.IndexOf("SeasonRecap", StringComparison.OrdinalIgnoreCase) >= 0) continue;

                    VisualElement root = null;
                    try { root = doc.rootVisualElement; } catch (Exception) { }
                    if (root == null) continue;
                    Rect rb;
                    try { rb = root.worldBound; } catch (Exception) { continue; }
                    if (!float.IsFinite(rb.width) || !float.IsFinite(rb.height) || rb.width < 200f || rb.height < 200f) continue;

                    _ftHdrQueue.Clear();
                    _ftHdrQueue.Enqueue(root);
                    while (_ftHdrQueue.Count > 0 && visited < FtHeaderScanMaxNodes)
                    {
                        var el = _ftHdrQueue.Dequeue();
                        visited++; _ftHdrVisited = visited;
                        if (!ReferenceEquals(el, root))
                        {
                            bool vis = false;
                            Rect eb = default;
                            try
                            {
                                var rs = el.resolvedStyle;
                                vis = el.visible && rs.display != DisplayStyle.None && rs.visibility == Visibility.Visible && rs.opacity > 0.05f;
                                if (vis) eb = el.worldBound;
                            }
                            catch (Exception) { vis = false; }
                            if (!vis) continue;

                            if (float.IsFinite(eb.width) && float.IsFinite(eb.height) && eb.height >= rb.height * 0.08f)
                            {
                                float topFrac = (eb.yMin - rb.yMin) / rb.height;
                                if (topFrac > 0.33f) continue; // prune subtrees completely below the header zone

                                float botFrac = (eb.yMax - rb.yMin) / rb.height;
                                float wFrac = eb.width / rb.width;
                                float cxFrac = ((eb.xMin + eb.xMax) * 0.5f - rb.xMin) / rb.width;

                                if (topFrac >= -0.03f && topFrac <= 0.11f
                                    && botFrac >= 0.14f && botFrac <= 0.32f
                                    && wFrac >= 0.44f && Mathf.Abs(cxFrac - 0.5f) <= 0.12f)
                                {
                                    string nm = "";
                                    try { nm = el.name ?? ""; } catch (Exception) { }
                                    string cls = ReadFirstClasses(el);
                                    if (!ContainsAnyWord(nm, "", cls, ModalPositiveWords))
                                    {
                                        int score = (wFrac >= 0.78f ? 2 : 1) + (ContainsAnyWord(nm, "", cls, FmHeaderKeywords) ? 3 : 0);
                                        if (score > bestScore || (score == bestScore && botFrac > bestFrac))
                                        {
                                            bestScore = score;
                                            bestFrac = botFrac;
                                            bestTag = (nm.Length > 0 ? "#" + nm : "VE") + cls + " " + (botFrac * 100f).ToString("0.0", CultureInfo.InvariantCulture) + "%";
                                        }
                                    }
                                }
                            }
                        }

                        int cc = 0;
                        try { cc = el.hierarchy.childCount; } catch (Exception) { }
                        for (int i = 0; i < cc && i < 32 && _ftHdrQueue.Count < FtHeaderScanMaxNodes; i++)
                        {
                            VisualElement ch = null;
                            try { ch = el.hierarchy.ElementAt(i); } catch (Exception) { }
                            if (ch != null) _ftHdrQueue.Enqueue(ch);
                        }
                    }
                }
                _ftHdrQueue.Clear();

                if (bestScore >= 0 && bestFrac >= 0.14f && bestFrac <= 0.32f)
                {
                    measured = true;
                    diag = "fm-hdr " + bestTag;
                    return bestFrac * panelH + gap;
                }
            }
            catch (Exception e)
            {
                _ftHdrQueue.Clear();
                diag = "22% fallback (" + e.GetType().Name + ")";
            }
            return fallback;
        }

        private void SyncFtBodyPlacement()
        {
            if (!_ftBuiltBody || _ftHolder == null) return;
            if (!_moveBroken && _mvFt.HasCustomPos)
            {
                _ftHadCustomPos = true;
                return;
            }
            _ftHadCustomPos = false;
            float topPanel = ResolveFtBodyTopPanel(out _ftHdrMeasured, out _ftHdrDiag);
            _ftHolder.style.left = _ftHolder.style.right = new StyleLength(0f);
            _ftHolder.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ftHolder.style.top = new StyleLength(topPanel);
        }

        private void TickInFmFt()
        {
            if (_ftBroken) return;
            if (!_ftOn) { if (_ftObject != null) HideInFmFt("off"); return; }
            var now = DateTime.UtcNow;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _ftFrames++;
                if (!_ftBuiltBody)
                {
                    PollFtFaceLoads();
                    PollFtCrestLoads();
                }
                if (_ftDismissAsk)
                {
                    _ftDismissAsk = false;
                    Plugin.L.LogInfo("In-FM ft (lab): closed by × (click).");
                    DismissInFmFt();
                }
                else if (_ftActive && (_ftHot || _ftLmbWasDown))
                {
                    bool lmb = IsDown(VkLButton) && GameHasFocus();
                    if (_ftHot && _ftLmbWasDown && !lmb)
                    {
                        _ftHot = _ftLmbWasDown = false;
                        Plugin.L.LogInfo("In-FM ft (lab): closed by × (pointer up).");
                        DismissInFmFt();
                    }
                    else _ftLmbWasDown = lmb;
                }
                if (!_moveBroken && _ftActive)
                {
                    _mvFt.Tick(this, _ftShownKey, _ftActive, DismissInFmFt);
                    bool hasCustom = _mvFt.HasCustomPos;
                    if (_ftHadCustomPos && !hasCustom) SyncFtBodyPlacement();
                    _ftHadCustomPos = hasCustom;
                }
                if (_open)
                {
                    if (_ftActive) { Plugin.L.LogInfo("In-FM ft (lab): closed (recap panel open)."); DismissInFmFt(); }
                    return;
                }
                if (_ftActive)
                {
                    double holdMax = InFmCfg.HasJson ? (InFmCfg.GetInt("ft", "auto", 600) <= 0 ? 86400.0 : InFmCfg.GetInt("ft", "auto", 600)) : FtHoldSeconds;
                    if ((now - _ftShownAt).TotalSeconds >= holdMax) { Plugin.L.LogInfo("In-FM ft (lab): closed (10 min)."); DismissInFmFt(); return; }
                    var gd = LiveHub.GameDate;
                    var mn = LiveMatch.MatchNow;
                    string why = gd.HasValue && _ftShownDay.HasValue && gd.Value.Date != _ftShownDay.Value.Date ? "date change"
                        : mn != null && ((mn.date ?? "") + "|" + (mn.home ?? "") + "|" + (mn.away ?? "")) != _ftShownKey && !mn.done ? "new match" : null;
                    // ft-leave-v2: FM's own match flags close the card when leaving the match screen.
                    if (why == null && SeasonController.MatchScreenOffAt > _ftShownAt.AddSeconds(3)) why = "left the match (FM flags)";
                    if (why == null && FtLeftMatchScreen(now)) why = "left the match screen";
                    if (why != null) { Plugin.L.LogInfo("In-FM ft (lab): closed (" + why + ")."); DismissInFmFt(); return; }
                    _ftShownFrames++;
                }
                if (now < _ftNextLook) return;
                _ftNextLook = now.AddMilliseconds(500);
                var ft = LiveMatch.FullTimeNow;
                if (ft == null)
                {
                    if (_ftActive && _ftObject != null)
                    {
                        SyncFtMapTabs(ResultLook.Accent);
                        if (_ftOthSec != null && _ftOthSec.style.display == DisplayStyle.Flex) SyncFtCupFonts();
                    }
                    return;
                }
                if (ft.replay == "True" || !IsMatchFinished(ft.done, ft.period, ft.time)) return;
                if (_ifDelay > 0 && _ifDelay <= 30 && _igSeenAt != DateTime.MinValue && (now - _igSeenAt).TotalSeconds < _ifDelay) return;
                string key = (ft.date ?? "") + "|" + (ft.home ?? "") + "|" + (ft.away ?? "");
                if (!_moveBroken && _mvFt.IsClosed(key)) return;

                bool want720 = PpPanelScale() < 0.74f;
                bool wantBody = IsFtBodyWanted;
                _ftBodyStatic = wantBody;
                if (_ftObject == null && R3KickHold()) return;
                if (_ftObject != null && (_ftBuilt720 != want720 || _ftBuiltBody != wantBody)) HideInFmFt("mode/scale switch");

                if (!_ftActive)
                {
                    if (key == _ftShownKey) return;
                    if (_ftObject == null) { _ftNextLook = default; EnqueueBuild("ft", BuildInFmFt, true); return; } /* buildspike-v1 */
                    _ftShownKey = key;
                    _ftShownAt = now;
                    _ftActive = true;
                    _ftLeaveSeen = false; _ftLeaveMiss = 0; _ftLeaveNext = now.AddSeconds(3);
                    _ftTblLogged = _ftPkLogged = false;
                    _ftHdrMeasured = _ftHdrRetried = false;
                    _ftShownDay = LiveHub.GameDate;
                    _ftQueuedFace = null;
                    _ftTabIdx = 0;
                    SyncFtBodyPlacement();
                    ApplyFtFoldState(!_moveBroken && _mvFt.Folded);
                    SetFtDisplay(_ftCard, true);
                    Plugin.L.LogInfo($"In-FM ft (lab): shown for {ft.home} {ft.hs}-{ft.@as} {ft.away} (mode={(_ftBuiltBody ? "ftbody" : "legacy")}, place={(_ftBuiltBody ? (_mvFt.HasCustomPos ? "custom" : _ftHdrDiag) : "top146")}, {PassMap.Diag}).");
                }
                else if (_ftBuiltBody && !_ftHdrMeasured && !_ftHdrRetried && (now - _ftShownAt).TotalMilliseconds >= 400.0)
                {
                    // One-shot layout settle re-probe if frame 0 occurred before FM's FT header UIDocument finished layout.
                    _ftHdrRetried = true;
                    SyncFtBodyPlacement();
                }
                if (key == _ftShownKey && _ftObject != null) PopulateInFmFt(ft);
            }
            catch (Exception e)
            {
                _ftBroken = true;
                try { Plugin.L.LogWarning("In-FM ft (lab) switched off for this session after an error: " + e.Message); } catch (Exception) { }
                HideInFmFt("error");
            }
            finally
            {
                try
                {
                    long spent = Stopwatch.GetTimestamp() - t0;
                    if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.Ft, spent);
                    _ftTicks += spent;
                    if (spent > _ftTicksMax) _ftTicksMax = spent;
                    LogInFmFtMinute(now);
                }
                catch (Exception) { }
            }
        }

        private void PollFtFaceLoads()
        {
            for (int i = _ftFaceLoads.Count - 1; i >= 0; i--)
            {
                var job = _ftFaceLoads[i];
                if (!job.Task.IsCompleted) continue;
                if (!TryInFmWork(InFmWork.Scorer)) return;
                _ftFaceLoads.RemoveAt(i);
                if (!job.Task.IsCompletedSuccessfully || job.Task.Result == null) continue;
                var tex = UploadPicture(job.Img, job.Task.Result, null);
                if (tex == null) continue;
                _ftCrestOwned.Add(tex);
                _ftFaces[job.Key] = tex;
                _ftNextLook = DateTime.MinValue;
            }
        }

        private void PollFtCrestLoads()
        {
            if (_ftCrestTask == null || !_ftCrestTask.IsCompleted) return;
            var done = _ftCrestTask;
            _ftCrestTask = null;
            if (!done.IsCompletedSuccessfully || done.Result.Key != _ftCrestKey) return;
            if (done.Result.HPix != null)
            {
                var tx = UploadPicture(done.Result.HImg, done.Result.HPix, null);
                if (tx != null) { _ftCrestOwned.Add(tx); _ftHomeCrestTex = tx; }
            }
            if (done.Result.APix != null)
            {
                var tx = UploadPicture(done.Result.AImg, done.Result.APix, null);
                if (tx != null) { _ftCrestOwned.Add(tx); _ftAwayCrestTex = tx; }
            }
            ApplyFtCrestVisuals();
        }

        private void EnsureFtCrests(LiveMatch.Detail d, SeasonData sd)
        {
            string mk = (d.date ?? "") + "|" + (d.home ?? "") + "|" + (d.away ?? "");
            if (_ftCrestKey != mk)
            {
                _ftCrestKey = mk;
                _ftHomeCrestTex = _ftAwayCrestTex = null;
                var art = sd?.Artwork ?? _model?.Artwork ?? _lastShown?.Artwork;
                if (art != null && _ftCrestTask == null)
                {
                    ArtworkImage Pick(long? rawId, string club, bool ours)
                    {
                        uint? id = rawId is long v && v > 0 && v <= uint.MaxValue ? (uint)v
                            : (sd != null && club != null && sd.TeamIds != null && sd.TeamIds.TryGetValue(club, out var tid) ? tid : null);
                        return art.ClubLogo(id) ?? (ours ? art.Crest : null);
                    }
                    var hImg = Pick(d.homeLogo, d.home, d.mineHome);
                    var aImg = Pick(d.awayLogo, d.away, !d.mineHome);
                    if (hImg != null || aImg != null)
                    {
                        try { Plugin.LoadArtworkDecoder(); } catch (Exception) { hImg = aImg = null; }
                    }
                    if (hImg != null || aImg != null)
                    {
                        string keyCopy = mk;
                        // Worker thread rule: System.* + SeasonReview.Core ONLY (zero UnityEngine.* calls).
                        _ftCrestTask = Task.Run(() =>
                        {
                            ArtworkPixels hPix = null, aPix = null;
                            try
                            {
                                using (DiskWrites.Forbid(PanelRead.Reason))
                                {
                                    if (hImg?.Bytes != null) hPix = ArtworkPixels.Decode(hImg, 64);
                                    if (aImg?.Bytes != null) aPix = ArtworkPixels.Decode(aImg, 64);
                                }
                            }
                            catch (Exception) { }
                            return (keyCopy, hImg, hPix, aImg, aPix);
                        });
                    }
                }
            }

            SetFtText(_ftHomeCrestIni, Short3Club(d.home));
            SetFtText(_ftAwayCrestIni, Short3Club(d.away));
            Color gold = Set51.Gold, oppBlue = Set51.Cell;
            if (_ftHomeCrestBox != null)
            {
                _ftHomeCrestBox.style.backgroundColor = new StyleColor(_ftHomeCrestTex != null ? Color.clear : (d.mineHome ? gold : oppBlue));
                if (_ftHomeCrestIni != null) _ftHomeCrestIni.style.color = new StyleColor(d.mineHome ? Pc(74, 16, 28) : Color.white);
            }
            if (_ftAwayCrestBox != null)
            {
                _ftAwayCrestBox.style.backgroundColor = new StyleColor(_ftAwayCrestTex != null ? Color.clear : (!d.mineHome ? gold : oppBlue));
                if (_ftAwayCrestIni != null) _ftAwayCrestIni.style.color = new StyleColor(!d.mineHome ? Pc(74, 16, 28) : Color.white);
            }
            ApplyFtCrestVisuals();
        }

        private void ApplyFtCrestVisuals()
        {
            if (_ftHomeCrestImg != null)
            {
                if (_ftHomeCrestTex != null) SetPicture(_ftHomeCrestImg, _ftHomeCrestTex);
                SetFtDisplay(_ftHomeCrestImg, _ftHomeCrestTex != null);
                SetFtDisplay(_ftHomeCrestIni, _ftHomeCrestTex == null);
            }
            if (_ftAwayCrestImg != null)
            {
                if (_ftAwayCrestTex != null) SetPicture(_ftAwayCrestImg, _ftAwayCrestTex);
                SetFtDisplay(_ftAwayCrestImg, _ftAwayCrestTex != null);
                SetFtDisplay(_ftAwayCrestIni, _ftAwayCrestTex == null);
            }
        }

        private void ApplyFtCardBounds(bool folded)
        {
            if (_ftCard == null) return;
            // The mover owns a fixed height only after an edge drag. Reapplying
            // tab bounds must not cancel that drag or double-scale a restored size.
            var height = _ftCard.style.height;
            float explicitH = !folded && _mvFt.HeightRatio != 1f &&
                height.keyword == StyleKeyword.Undefined && height.value.unit == LengthUnit.Pixel
                ? height.value.value : 0f;
            if (_ftBuiltBody)
            {
                _ftCard.style.minHeight = new StyleLength(0f);
                bool cap300 = !folded && _ftTabIdx == 0 && !_ftBuilt720;
                _ftCard.style.maxHeight = cap300 ? new StyleLength(Mathf.Max(FtPx(FtBodyMaxH), explicitH)) : new StyleLength(StyleKeyword.None);
            }
            else
            {
                float minimum = FtLegacyMinHeight();
                _ftCard.style.minHeight = new StyleLength(folded ? 0f : explicitH > 0 ? Mathf.Min(minimum, explicitH) : minimum);
                _ftCard.style.maxHeight = new StyleLength(StyleKeyword.None);
            }
        }

        private void ApplyFtFoldState(bool folded)
        {
            SetFtDisplay(_ftBody, !folded);
            if (_ftBuiltBody && _ftTabRow != null)
            {
                bool hasPm = PassMap.TryGet(out var map) && map.Key == _ftShownKey;
                SetFtDisplay(_ftTabRow, !folded && hasPm);
            }
            ApplyFtCardBounds(folded);
        }

        private void SyncFtMapTabs(Color edge)
        {
            bool folded = !_moveBroken && _mvFt.Folded;
            bool hasPm = PassMap.TryGet(out var map) && map.Key == _ftShownKey;
            SetFtDisplay(_ftTabPassLbl, hasPm);
            SetFtDisplay(_ftTabRow, hasPm && (!_ftBuiltBody || !folded));
            if (!hasPm) _ftTabIdx = 0;
            SetFtDisplay(_ftDeskPane, _ftTabIdx == 0);
            SetFtDisplay(_ftPassPane, hasPm && _ftTabIdx == 1);
            ApplyFtCardBounds(folded);
            if (hasPm) TickFtPassPane(ResultLook, edge);
        }

        private static float FitFtClubFontSize(string shortClub, bool is720, float minFs)
        {
            int len = (shortClub ?? "").Length;
            float px = len >= 9 ? 15f : len >= 7 ? 16f : 17f;
            return FtFs(px, is720, minFs);
        }

        private static int VisibleSubChars(string richGoals, string plainReds)
        {
            int n = 0;
            if (!string.IsNullOrEmpty(richGoals))
            {
                bool inTag = false;
                for (int i = 0; i < richGoals.Length; i++)
                {
                    char c = richGoals[i];
                    if (c == '<') inTag = true;
                    else if (c == '>') inTag = false;
                    else if (!inTag) n++;
                }
            }
            if (!string.IsNullOrEmpty(plainReds)) n += plainReds.Length + 3;
            return n;
        }

        private void PopulateInFmFt(LiveMatch.Detail d)
        {
            EnsureFtPixelIcons();
            var look = ResultLook;
            var sd = LiveHub.LastSeasonData;
            bool is720 = _ftBuilt720;
            bool bodyOnly = _ftBuiltBody;
            float minFs = 12f / PpPanelScale();
            Color accentCol = look.Accent;
            Color fgMain = look.Text, fgDim = look.Dim;

            int hs = Whole(d.hs), @as = Whole(d.@as);
            ResolveFtOutcome(d, hs, @as, out int tone, out string resTxt, out string pkTxt);
            if (!_ftPkLogged && hs == @as)
            {
                _ftPkLogged = true;
                Plugin.L.LogInfo($"In-FM ft (lab): level score, period '{d.period}', score text '{d.mscore}', won h {d.homeWon} a {d.awayWon} -> '{resTxt}{pkTxt}'.");
            }
            string pkClean = pkTxt.Trim();

            // 1. Legacy header band (skipped completely when ftbody is ON)
            if (!bodyOnly)
            {
                EnsureFtCrests(d, sd);
                string hClub = ShortClub(d.home);
                string aClub = ShortClub(d.away);
                _ftHomeLbl.style.fontSize = new StyleLength(FitFtClubFontSize(hClub, is720, minFs));
                _ftAwayLbl.style.fontSize = new StyleLength(FitFtClubFontSize(aClub, is720, minFs));
                SetFtText(_ftHomeLbl, hClub);
                SetFtText(_ftHsLbl, ScoreText(hs));
                SetFtText(_ftDashLbl, "–");
                SetFtText(_ftAsLbl, ScoreText(@as));
                SetFtText(_ftAwayLbl, aClub);
                SetFtText(_ftPkLbl, pkClean);
                SetFtDisplay(_ftPkLbl, pkClean.Length > 0);
            }
            SyncFtMapTabs(accentCol);

            // 2. Standings, other results, form, and milestone check
            int tn = LiveMatch.CopyFtTable(d, _ftTblBuf, out int kickPos, out int nowPos);
            string division = sd?.Division ?? LiveMatch.BoardDivision;
            bool leagueDay = !string.IsNullOrWhiteSpace(d.comp) && string.Equals(d.comp.Trim(), division?.Trim(), StringComparison.OrdinalIgnoreCase);
            bool isLeague = tn > 0 && OtherLeagueMatch(d.comp, division);
            int rawOthers = LiveMatch.CopyFtOthers(d, _ftOthBuf);
            int ourPlayed = 0;
            if (isLeague)
                for (int i = 0; i < tn; i++)
                    if (_ftTblBuf[i].Mine) { ourPlayed = _ftTblBuf[i].Played; break; }

            string comp = string.IsNullOrWhiteSpace(d.comp) ? "" : ShortFtComp(d.comp.Trim());
            string stage = string.IsNullOrWhiteSpace(d.stage) ? "" : d.stage.Trim();
            string roundPart = stage.Length > 0 && !string.Equals(stage, comp, StringComparison.OrdinalIgnoreCase) ? stage
                : (isLeague && ourPlayed > 0 ? ScoreText(ourPlayed) + "R" : "");
            string compMeta = comp.Length > 0 && roundPart.Length > 0 ? comp + " " + roundPart : comp + roundPart;

            // Goals strip at top of ftbody: Left (home scorers + assist + red cards) | Center ('경기 종료 · 대회 라운드') | Right (away scorers + assist + red cards)
            string centerTxt = compMeta.Length > 0 ? "경기 종료 · " + compMeta : "경기 종료";
            if (bodyOnly && pkClean.Length > 0) centerTxt += " · " + pkClean.Trim('(', ')').Trim();
            SetFtText(_ftSubCenterLbl, centerTxt);
            if (bodyOnly)
            {
                // Compact home–away score stays visible even when the desk is folded.
                bool known = hs >= 0 && @as >= 0;
                SetFtDisplay(_ftSummaryScore, known);
                if (known) SetFtText(_ftSummaryScore, ScoreText(hs) + " – " + ScoreText(@as));
            }

            BuildFtSubSideStrings(d, wantHome: true, out string hGoalsRich, out string hRedsTxt);
            BuildFtSubSideStrings(d, wantHome: false, out string aGoalsRich, out string aRedsTxt);

            SetFtDisplay(_ftHomeGoalWrap, hGoalsRich.Length > 0);
            SetFtRichText(_ftHomeGoalsLbl, hGoalsRich);
            SetFtDisplay(_ftHomeRedWrap, hRedsTxt.Length > 0);
            SetFtText(_ftHomeRedsLbl, hRedsTxt);
            if (_ftHomeRedCard != null) _ftHomeRedCard.style.marginLeft = new StyleLength(hGoalsRich.Length > 0 ? FtPx(6f) : 0f);

            SetFtDisplay(_ftAwayGoalWrap, aGoalsRich.Length > 0);
            SetFtRichText(_ftAwayGoalsLbl, aGoalsRich);
            SetFtDisplay(_ftAwayRedWrap, aRedsTxt.Length > 0);
            SetFtText(_ftAwayRedsLbl, aRedsTxt);
            if (_ftAwayRedCard != null) _ftAwayRedCard.style.marginLeft = new StyleLength(aGoalsRich.Length > 0 ? FtPx(6f) : 0f);

            if (bodyOnly && _ftSubLeft != null && _ftSubRight != null)
            {
                int hChars = VisibleSubChars(hGoalsRich, hRedsTxt);
                int aChars = VisibleSubChars(aGoalsRich, aRedsTxt);
                float hGrow = 1f, aGrow = 1f;
                if (hChars > 28 && aChars == 0) { hGrow = 1.60f; aGrow = 0.40f; }
                else if (aChars > 28 && hChars == 0) { hGrow = 0.40f; aGrow = 1.60f; }
                else if (hChars + aChars > 44 && Math.Abs(hChars - aChars) >= 16)
                {
                    float tot = Mathf.Max(24f, hChars + aChars);
                    hGrow = Mathf.Clamp(2f * Mathf.Clamp(hChars, 14, 54) / tot, 0.80f, 1.20f);
                    aGrow = 2f - hGrow;
                }
                _ftSubLeft.style.flexGrow = new StyleFloat(hGrow);
                _ftSubRight.style.flexGrow = new StyleFloat(aGrow);
            }

            // Form & Milestone strip evaluation first so ftbody left-column row cap always fits <= 300 px at 1080p
            bool alreadyInSd = IsMatchInSeasonData(sd, d);
            int unbRunOut = 0;
            if (sd == null || sd.Matches == null)
            {
                SetFtDisplay(_ftFormRow, false);
                SetFtDisplay(_ftFormWaitLbl, true);
                SetFtText(_ftFormWaitLbl, "시즌 데이터 기다리는 중");
                SetFtDisplay(_ftFormTailLbl, false);
            }
            else
            {
                SetFtDisplay(_ftFormWaitLbl, false);
                SetFtDisplay(_ftFormRow, true);
                PopulateFtForm(sd, tone, alreadyInSd, out unbRunOut);
            }

            BuildFtMilestoneStrip(sd, d, alreadyInSd, unbRunOut, out string mileHead, out string mileDetail);
            if (!isLeague && (mileDetail.Contains("리그") || mileDetail.IndexOf("league", StringComparison.OrdinalIgnoreCase) >= 0))
                mileDetail = "";
            bool hasMile = mileHead.Length > 0;
            SetFtDisplay(_ftMileRow, hasMile);
            if (hasMile)
            {
                SetFtText(_ftMileTitleLbl, mileHead);
                SetFtText(_ftMileSubLbl, mileDetail.Length > 0 ? "· " + mileDetail : "");
                SetFtDisplay(_ftMileSubLbl, mileDetail.Length > 0);
            }

            int on2 = rawOthers;
            if (isLeague)
            {
                int leagueMax = bodyOnly ? (hasMile ? 1 : FtOthLeagueBodyRows) : FtOthLeagueLegacyRows;
                on2 = Math.Min(on2, leagueMax);
            }
            else if (bodyOnly)
            {
                int pkNotes = 0;
                for (int i = 0; i < on2; i++)
                {
                    FormatCupOtherScore(_ftOthBuf[i].Hs, _ftOthBuf[i].As, out _, out string pkn);
                    if (pkn.Length > 0) pkNotes++;
                }
                int cupMax = hasMile ? (pkNotes >= 1 ? 4 : 5) : (pkNotes >= 2 ? 5 : FtOthRows);
                on2 = Math.Min(on2, cupMax);
            }

            if (!_ftTblLogged)
            {
                _ftTblLogged = true;
                Plugin.L.LogInfo($"In-FM ft (lab): {(bodyOnly ? "ftbody-v1" : "ftdesk-v3")} table rows {tn}, kick-off {kickPos}, now {nowPos}, others {on2}/{rawOthers}, comp '{compMeta}', {LiveMatch.FtScoresDiag}.");
                try { Plugin.L.LogInfo("In-FM ft (lab): [inc-diag] h: " + IncDiag(d.hInc) + " | a: " + IncDiag(d.aInc) + " | scorers '" + (d.scorers ?? "") + "'."); } catch (Exception) { }
            }

            // 3. Left Column: League 5-row standings + compact 다른 경기장 (or Cup 같은 날 다른 결과 + competition name)
            SetFtDisplay(_ftTblSec, isLeague);
            SetFtDisplay(_ftLeftSep, isLeague && on2 > 0);
            SetFtDisplay(_ftOthSec, !isLeague || on2 > 0);
            SetFtDisplay(_ftOthHdr, isLeague && on2 > 0);

            if (isLeague)
            {
                // CopyFtOthers returns this fixture's other results, capped before display.
                // A partial buffer cannot prove that the whole round finished.
                bool pending = false;
                for (int i = 0; i < rawOthers && i < _ftOthBuf.Length; i++)
                {
                    var other = _ftOthBuf[i];
                    if (!other.Done && !string.IsNullOrEmpty(other.Home) && !string.IsNullOrEmpty(other.Away)
                        && (other.Home != d.home || other.Away != d.away)) { pending = true; break; }
                }
                SetFtText(_ftLeftTitle, nowPos <= 0 ? "리그 순위 · 미집계" : pending ? "순위 · 타 구장 미종료" : "순위 · 현재 집계");
                int diff = kickPos > 0 && nowPos > 0 ? kickPos - nowPos : 0;
                if (kickPos > 0 && nowPos > 0 && diff != 0)
                {
                    SetFtDisplay(_ftLeftMetaWrap, true);
                    SetFtText(_ftLeftMetaPre, $"킥오프 {ScoreText(kickPos)}위");
                    SetFtDisplay(_ftLeftMetaArrImg, true);
                    SetFtText(_ftLeftMetaPost, $"{ScoreText(nowPos)}위");
                    SetFtDisplay(_ftLeftMetaTriImg, true);
                    SetPicture(_ftLeftMetaTriImg, diff > 0 ? _ftTexUpGold : _ftTexDownRed);
                    SetFtText(_ftLeftMetaDelta, ScoreText(Math.Abs(diff)));
                    Color mCol = diff > 0 ? accentCol : look.CancelEdge;
                    _ftLeftMetaPre.style.color = _ftLeftMetaPost.style.color = _ftLeftMetaDelta.style.color = new StyleColor(mCol);
                }
                else
                {
                    string plainMeta = kickPos > 0 && nowPos > 0 ? $"킥오프 {ScoreText(nowPos)}위 유지" : (nowPos > 0 ? $"현재 {ScoreText(nowPos)}위" : "");
                    SetFtDisplay(_ftLeftMetaWrap, plainMeta.Length > 0);
                    SetFtText(_ftLeftMetaPre, plainMeta);
                    SetFtDisplay(_ftLeftMetaArrImg, false);
                    SetFtText(_ftLeftMetaPost, "");
                    SetFtDisplay(_ftLeftMetaTriImg, false);
                    SetFtText(_ftLeftMetaDelta, "");
                    _ftLeftMetaPre.style.color = new StyleColor(fgDim);
                }

                for (int i = 0; i < FtTblRows; i++)
                {
                    bool on = i < tn;
                    SetFtDisplay(_ftTblRowEls[i], on);
                    if (!on) continue;
                    var r = _ftTblBuf[i];
                    SetFtText(_ftTblPos[i], ScoreText(r.Pos));
                    _ftTblPos[i].style.color = new StyleColor(r.Mine ? accentCol : fgDim);

                    SetFtText(_ftTblTeam[i], ShortClub(r.Team));
                    _ftTblTeam[i].style.color = new StyleColor(fgMain);
                    Try(() => _ftTblTeam[i].style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(r.Mine ? FontStyle.Bold : FontStyle.Normal));

                    int rowDelta = r.Mine ? diff : r.Arrow;
                    if (!r.Mine && rowDelta == 0 && diff != 0)
                    {
                        if (diff > 0 && r.Pos > nowPos && r.Pos <= kickPos) rowDelta = -1;
                        else if (diff < 0 && r.Pos < nowPos && r.Pos >= kickPos) rowDelta = 1;
                    }
                    SetFtDisplay(_ftTblDeltaWrap[i], rowDelta != 0);
                    if (rowDelta != 0)
                    {
                        SetPicture(_ftTblDeltaTri[i], rowDelta > 0 ? (r.Mine ? _ftTexUpGold : _ftTexUpGreen) : _ftTexDownRed);
                        SetFtText(_ftTblDelta[i], ScoreText(Math.Abs(rowDelta)));
                        _ftTblDelta[i].style.color = new StyleColor(rowDelta > 0 ? (r.Mine ? accentCol : look.TintedSeven ? look.Assist : look.Light ? Pc(21, 113, 92) : Set51.Mint) : look.CancelEdge);
                    }

                    SetFtText(_ftTblGd[i], (r.Gd > 0 ? "+" : "") + ScoreText(r.Gd));
                    SetFtText(_ftTblPts[i], ScoreText(r.Points));
                    _ftTblPts[i].style.color = new StyleColor(fgMain);

                    _ftTblRowEls[i].style.backgroundColor = new StyleColor(r.Mine ? look.Cell : Color.clear);
                    _ftTblRowEls[i].style.borderLeftWidth = new StyleFloat(r.Mine ? FtPx(3f) : 0f);
                    _ftTblRowEls[i].style.borderLeftColor = new StyleColor(accentCol);
                }
            }
            else
            {
                SetFtText(_ftLeftTitle, leagueDay ? "리그 순위 · 미집계" : "같은 날 다른 결과");
                string cupRight = comp.Length > 0 && roundPart.Length > 0 ? comp + " · " + roundPart : (comp.Length > 0 ? comp : roundPart);
                SetFtDisplay(_ftLeftMetaWrap, cupRight.Length > 0);
                SetFtText(_ftLeftMetaPre, cupRight);
                _ftLeftMetaPre.style.color = new StyleColor(fgDim);
                SetFtDisplay(_ftLeftMetaArrImg, false);
                SetFtText(_ftLeftMetaPost, "");
                SetFtDisplay(_ftLeftMetaTriImg, false);
                SetFtText(_ftLeftMetaDelta, "");
                SetFtDisplay(_ftOthEmptyLbl, on2 == 0);
                if (on2 == 0) SetFtText(_ftOthEmptyLbl, "같은 날 다른 결과 없음");
            }

            if (!isLeague || on2 > 0)
            {
                if (isLeague) SetFtDisplay(_ftOthEmptyLbl, false);
                if (on2 > 0) SyncFtCupFonts();
                for (int i = 0; i < FtOthRows; i++)
                {
                    bool on = i < on2;
                    SetFtDisplay(_ftOthRows[i], on);
                    if (!on) continue;
                    var o = _ftOthBuf[i];
                    FormatCupOtherScore(o.Hs, o.As, out string mainSc, out string pkNote);
                    SetFtText(_ftOthHome[i], ShortClub(o.Home));
                    SetFtText(_ftOthScore[i], mainSc);
                    SetFtText(_ftOthAway[i], ShortClub(o.Away));
                    _ftOthScore[i].style.color = new StyleColor(o.Done ? fgMain : fgDim);
                    SetFtText(_ftOthPk[i], pkNote);
                    SetFtDisplay(_ftOthPk[i], pkNote.Length > 0);
                }
            }

            // 4. Right Column: 오늘의 3인 (MOM de-duplicated against FM's ★ MOM header) + 흐름 + xG / 점유 / 슈팅
            var ourMen = d.mineHome ? d.hMen : d.aMen;
            var oppMen = d.mineHome ? d.aMen : d.hMen;
            PickFtTop4(ourMen, out var m1, out var m2, out var m3, out var m4);
            ResolveFtOverallMom(d, ourMen, oppMen, m1, out string momRaw, out var momMan, out bool momOurs);

            if (!bodyOnly)
            {
                double? momR = d.potmRating ?? momMan?.rating ?? m1?.rating;
                if (momRaw.Length > 0)
                {
                    string fullMom = LiveHub.FullName(momRaw) ?? momRaw;
                    SetFtText(_ftMomName, FtDeskPersonName(fullMom));
                    bool hasMomR = momR is double mr && mr > 0;
                    SetFtDisplay(_ftMomVal, hasMomR);
                    SetFtText(_ftMomVal, hasMomR ? ((double)momR).ToString("0.0", CultureInfo.InvariantCulture) : "");
                    string momLine = BuildFtDeskMomLine(d, momMan, momRaw, hs, @as);
                    if (momLine.Length == 0 && !momOurs) momLine = ShortClub(d.mineHome ? d.away : d.home) + " · 오늘의 선수";
                    SetFtText(_ftMomLine, momLine);
                    SetFtDisplay(_ftMomLine, momLine.Length > 0);

                    string seaRich = BuildFtMomSeasonRichLine(sd, d, momRaw, momMan, momOurs, alreadyInSd);
                    SetFtRichText(_ftMomSeaLbl, seaRich);
                    SetFtDisplay(_ftMomSeaLbl, seaRich.Length > 0);

                    EnsureFtMomFaceQueued(momRaw);
                    BindFtFace(_ftMomFaceBox, _ftMomFace, _ftMomInit, momRaw, accentCol);
                }
                else
                {
                    SetFtText(_ftMomName, "집계 중");
                    SetFtDisplay(_ftMomVal, false);
                    SetFtDisplay(_ftMomLine, false);
                    SetFtDisplay(_ftMomSeaLbl, false);
                    BindFtFace(_ftMomFaceBox, _ftMomFace, _ftMomInit, "?", accentCol);
                }
                SetFtDisplay(_ftMomWaitLbl, sd == null);
                if (sd == null) SetFtText(_ftMomWaitLbl, "시즌 데이터 기다리는 중");
            }

            // CRITICAL MOM DE-DUPLICATION:
            // When overall MOM belongs to our team, skip him and show our next 3 (#2, #3, #4 of ours) so FM's ★ MOM is never repeated.
            // When overall MOM is an opponent player (or unknown), show our top 3 (#1, #2, #3 of ours).
            int maxChips = bodyOnly ? FtTopChips : 2;
            int chipIdx = 0;
            LiveMatch.Man[] cand4 = { m1, m2, m3, m4 };
            for (int i = 0; i < cand4.Length && chipIdx < maxChips; i++)
            {
                var cm = cand4[i];
                if (cm == null || string.IsNullOrWhiteSpace(cm.name) || !(cm.rating is double cr) || cr <= 0) continue;
                if (momOurs && (ReferenceEquals(cm, momMan) || (momRaw.Length > 0 && SamePersonSmart(cm.name, momRaw)))) continue;
                string who = FtSurnameOrShort(cm.name).Replace("<", "").Replace(">", "");
                string rateStr = cr.ToString("0.0", CultureInfo.InvariantCulture);
                SetFtRichText(_ftTop3Lbls[chipIdx], bodyOnly ? (who + " <b>" + rateStr + "</b>") : (who + " " + rateStr));
                SetFtDisplay(_ftTop3Chips[chipIdx], true);
                chipIdx++;
            }
            for (int i = chipIdx; i < FtTopChips; i++) SetFtDisplay(_ftTop3Chips[i], false);
            if (bodyOnly)
            {
                SetFtDisplay(_ftTop3Row, chipIdx > 0);
                SetFtDisplay(_ftMomWaitLbl, chipIdx == 0);
                if (chipIdx == 0) SetFtText(_ftMomWaitLbl, "선수 평점 집계 중");
            }
            else
            {
                SetFtDisplay(_ftTop3Row, chipIdx > 0);
            }

            // xG / 점유 + 슈팅 / 유효 슈팅 compact 1-2 line match stat strip
            BuildFtStatRichLines(d, bodyOnly, out string statLine1, out string statLine2);
            SetFtRichText(_ftXgPossLbl, statLine1);
            SetFtDisplay(_ftXgPossLbl, statLine1.Length > 0);
            if (_ftShotsLbl != null)
            {
                SetFtRichText(_ftShotsLbl, statLine2);
                SetFtDisplay(_ftShotsLbl, statLine2.Length > 0);
            }

            // 5. Bottom '다음 경기' footer line
            // Keep only the released numeric snapshot for a live wardrobe
            // change. Never reach into the current match from PaintFtLook.
            for (int i = 0; i < _ftGroundStats.Length; ++i) _ftGroundStats[i] = HtStatOf(d, i);
            _ftGroundMineHome = d.mineHome;
            _ftGroundReady = true;
            ShowFtGroundStats(look);

            PopulateFtNextStrip(sd, d, _ftTblBuf, tn);
        }

        private static void ResolveFtOverallMom(LiveMatch.Detail d, List<LiveMatch.Man> ourMen, List<LiveMatch.Man> oppMen,
            LiveMatch.Man ourTop1, out string momRaw, out LiveMatch.Man momMan, out bool momOurs)
        {
            momRaw = "";
            momMan = null;
            momOurs = false;
            if (d == null) return;

            PickFtTop3(oppMen, out var oppTop1, out _, out _);

            if (!string.IsNullOrWhiteSpace(d.potm))
            {
                string p = d.potm.Trim();
                var ourHit = FindManSmart(ourMen, p, d.potmRating);
                var oppHit = FindManSmart(oppMen, p, d.potmRating);
                if (ourHit != null && oppHit == null)
                {
                    momOurs = true;
                    momMan = ourHit;
                    momRaw = p;
                    return;
                }
                if (oppHit != null && ourHit == null)
                {
                    momOurs = false;
                    momMan = oppHit;
                    momRaw = p;
                    return;
                }
                if (ourHit != null && oppHit != null)
                {
                    double pr = d.potmRating ?? 0;
                    bool pickOurs = pr > 0
                        ? Math.Abs((ourHit.rating ?? 0) - pr) <= Math.Abs((oppHit.rating ?? 0) - pr)
                        : (ourHit.rating ?? 0) >= (oppHit.rating ?? 0);
                    momOurs = pickOurs;
                    momMan = pickOurs ? ourHit : oppHit;
                    momRaw = p;
                    return;
                }
                // Localized display name fallback when d.potmRating uniquely matches one team's top rating
                if (d.potmRating is double pRate && pRate > 0)
                {
                    bool ourMatch = ourTop1?.rating is double or1 && Math.Abs(or1 - pRate) <= 0.06;
                    bool oppMatch = oppTop1?.rating is double ar1 && Math.Abs(ar1 - pRate) <= 0.06;
                    if (ourMatch && !oppMatch)
                    {
                        momOurs = true;
                        momMan = ourTop1;
                        momRaw = p;
                        return;
                    }
                    if (oppMatch && !ourMatch)
                    {
                        momOurs = false;
                        momMan = oppTop1;
                        momRaw = p;
                        return;
                    }
                }
                momRaw = p;
                momOurs = false;
                return;
            }

            // No explicit d.potm field: determine overall MOM only when both teams have player ratings
            double ourBest = ourTop1?.rating ?? -1;
            double oppBest = oppTop1?.rating ?? -1;
            if (ourBest > 0 && oppBest > 0)
            {
                int ourGa = (ourTop1?.goals ?? 0) * 2 + (ourTop1?.assists ?? 0);
                int oppGa = (oppTop1?.goals ?? 0) * 2 + (oppTop1?.assists ?? 0);
                if (ourBest > oppBest + 0.001 || (Math.Abs(ourBest - oppBest) <= 0.001 && ourGa >= oppGa))
                {
                    momOurs = true;
                    momMan = ourTop1;
                    momRaw = ourTop1.name ?? "";
                }
                else
                {
                    momOurs = false;
                    momMan = oppTop1;
                    momRaw = oppTop1.name ?? "";
                }
            }
        }

        private void ShowFtGroundStats(InFmLook look)
        {
            // Full-width result headers keep their single line. Use the existing
            // two-row body grid in the broadcast skin and the stadium set.
            if (look.Id != "g" && !(look.Broadcast7 && _ftShotsLbl != null))
            {
                if (_ftGroundGrid != null)
                {
                    SetFtDisplay(_ftGroundGrid, false);
                    SetFtDisplay(_ftXgPossLbl, !string.IsNullOrEmpty(_ftXgPossLbl.text));
                    if (_ftShotsLbl != null) SetFtDisplay(_ftShotsLbl, !string.IsNullOrEmpty(_ftShotsLbl.text));
                }
                return;
            }
            SetFtDisplay(_ftXgPossLbl, false);
            SetFtDisplay(_ftShotsLbl, false);
            if (_ftGroundGrid == null)
            {
                var grid = _ftGroundGrid = MakeFtRow();
                grid.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
                float u = FtPx(1f), fs = Mathf.Max(12f / PpPanelScale(), 13 * u);
                for (int i = 0; i < _ftGroundStats.Length; ++i)
                {
                    var cell = MakeFtCol();
                    cell.style.width = new StyleLength(Length.Percent(50));
                    cell.style.minWidth = 8.1f * fs;
                    cell.style.flexGrow = 1;
                    Pad(cell, 3 * u, .5f * u);
                    var nums = _ftGroundNum[i] = GoalLabel("", fs, look.Text, bold: true);
                    nums.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                    cell.Add(nums);
                    var track = MakeFtRow();
                    track.style.height = 4 * u;
                    _ftGroundH[i] = BandBox(track);
                    _ftGroundA[i] = BandBox(track);
                    _ftGroundH[i].style.height = _ftGroundA[i].style.height = 4 * u;
                    _ftGroundWidths[i] = -1;
                    cell.Add(track);
                    grid.Add(cell);
                }
                _ftRight.Add(grid);
            }
            SetFtDisplay(_ftGroundGrid, true);
            for (int i = 0; i < _ftGroundStats.Length; ++i)
            {
                var stat = _ftGroundStats[i];
                string title = i == 1 ? "유효" : HtStatDefs[i].Label;
                if (look.Broadcast7) title = ChartStatGap(stat, ShortenLookBStatLabel(title), compact: true);
                SetFtText(_ftGroundNum[i], stat.Any
                    ? StatSide(stat, true) + " " + title + " " + StatSide(stat, false)
                    : title + " · 기록 대기");
                _ftGroundNum[i].style.color = new StyleColor(look.Text);
                _ftGroundH[i].style.backgroundColor = new StyleColor(_ftGroundMineHome ? look.Accent : ChartOpponent(look));
                _ftGroundA[i].style.backgroundColor = new StyleColor(_ftGroundMineHome ? ChartOpponent(look) : look.Accent);
                GroundBarPair(_ftGroundH[i], _ftGroundA[i], stat, ref _ftGroundWidths[i]);
            }
        }

        private void BuildFtStatRichLines(LiveMatch.Detail d, bool includeShotsLine, out string line1, out string line2)
        {
            line1 = "";
            line2 = "";
            if (d == null) return;
            // These four FT fields were also recovered outside the Info filter. Use the same
            // availability-aware lookup as HT, including when the filtered side alone arrived.
            // Inherit ink from the card. A cached result stays readable after a light/dark switch.
            string Part(string label, LiveMatch.StatSnap stat, bool pair = true)
            {
                if (!stat.Any) return "";
                string value = StatSide(stat, d.mineHome);
                if (pair) value += " : " + StatSide(stat, !d.mineHome);
                return $"{label} <b>{value}</b>";
            }
            static string JoinParts(string a, string b) => a.Length == 0 ? b : b.Length == 0 ? a : a + " · " + b;

            line1 = JoinParts(Part("xG", LiveMatch.ReadStat(d.hStats, d.aStats, "ExpectedGoals", decimals: 2)),
                Part("점유", LiveMatch.ReadStat(d.hStats, d.aStats, "TotalPossession", "Possession", percent: true), false));
            if (includeShotsLine)
            {
                string shots = JoinParts(Part("슈팅", LiveMatch.ReadStat(d.hStats, d.aStats, "TotalShots", "Shots")),
                    Part("유효", LiveMatch.ReadStat(d.hStats, d.aStats, "ShotsOnTarget")));
                if (line1.Length == 0) line1 = shots;
                else line2 = shots;
            }
        }

        private static string BuildFtMomSeasonRichLine(SeasonData sd, LiveMatch.Detail d, string momRaw, LiveMatch.Man momMan, bool momOurs, bool alreadyInSd)
        {
            if (sd == null || !momOurs || string.IsNullOrWhiteSpace(momRaw)) return "";
            int baseG = 0, baseA = 0, clubBestG = 0;
            bool found = false;
            if (sd.Players != null)
            {
                for (int i = 0; i < sd.Players.Count; i++)
                {
                    var pl = sd.Players[i];
                    if (pl == null) continue;
                    if (pl.Goals > clubBestG) clubBestG = pl.Goals;
                    if (!pl.LoanedOut && !found && SamePerson(pl.Name, momRaw))
                    {
                        baseG = pl.Goals; baseA = pl.Assists; found = true;
                    }
                }
            }
            if (!found && LiveHub.SeasonByName(momRaw) is { } sb)
            {
                baseG = sb.Goals; baseA = sb.Assists; found = true;
            }
            int? addG = alreadyInSd ? 0 : momMan?.goals;
            int? addA = alreadyInSd ? 0 : momMan?.assists;
            int totG = found && baseG >= 0 && addG >= 0 ? baseG + addG.Value : -1;
            int totA = found && baseA >= 0 && addA >= 0 ? baseA + addA.Value : -1;

            int momTotal = alreadyInSd ? 0 : 1;
            if (sd.Matches != null)
            {
                for (int i = sd.Matches.Count - 1; i >= 0; i--)
                {
                    var m = sd.Matches[i];
                    if (m != null && !m.Friendly && !string.IsNullOrWhiteSpace(m.Potm) && SamePerson(m.Potm, momRaw))
                        momTotal++;
                }
            }

            string left = totG > 0 && totA > 0 ? $"시즌 <b>{ScoreText(totG)}골</b> {ScoreText(totA)}도움"
                : totG > 0 ? $"시즌 <b>{ScoreText(totG)}골</b>"
                : totA > 0 ? $"시즌 <b>{ScoreText(totA)}도움</b>" : "";

            string right = "";
            if (totG > 0 && clubBestG > totG && clubBestG - totG <= 6)
                right = $"팀 최다까지 {ScoreText(clubBestG - totG)}";
            else if (momTotal >= 1)
                right = $"MOM 시즌 {ScoreText(momTotal)}번째";

            if (left.Length > 0 && right.Length > 0) return left + " · " + right;
            return left.Length > 0 ? left : right;
        }

        private void BuildFtMilestoneStrip(SeasonData sd, LiveMatch.Detail d, bool alreadyInSd, int unbRun, out string head, out string detail)
        {
            head = "";
            detail = "";
            if (d == null || !InFmExtraOn("milestone")) return;

            var ourInc = d.mineHome ? d.hInc : d.aInc;
            var ourMen = d.mineHome ? d.hMen : d.aMen;

            int clubTopBefore = 0;
            if (sd?.Players != null)
                for (int i = 0; i < sd.Players.Count; i++)
                    if (sd.Players[i] != null && sd.Players[i].Goals > clubTopBefore) clubTopBefore = sd.Players[i].Goals;

            int bestUnbSeason = 0, curRun = 0;
            if (sd?.Matches != null)
            {
                for (int i = 0; i < sd.Matches.Count; i++)
                {
                    var m = sd.Matches[i];
                    if (m == null || m.Friendly) continue;
                    char oc = m.PenaltyWin ? 'W' : m.PenaltyLoss ? 'L' : m.Outcome;
                    if (oc != 'L') { curRun++; if (curRun > bestUnbSeason) bestUnbSeason = curRun; }
                    else curRun = 0;
                }
            }
            string streakNote = (unbRun >= 5 && unbRun >= bestUnbSeason) ? $"{ScoreText(unbRun)}경기 무패는 올 시즌 최장" : "";

            if (ourMen != null)
            {
                for (int i = 0; i < ourMen.Count; i++)
                {
                    var m = ourMen[i];
                    int todayG = m?.goals ?? 0;
                    if (m == null || todayG <= 0 || string.IsNullOrWhiteSpace(m.name)) continue;

                    int baseG = 0;
                    bool found = false;
                    if (sd?.Players != null)
                    {
                        for (int p = 0; p < sd.Players.Count; p++)
                        {
                            var pl = sd.Players[p];
                            if (pl != null && !pl.LoanedOut && SamePerson(pl.Name, m.name)) { baseG = pl.Goals; found = true; break; }
                        }
                    }
                    if (!found && LiveHub.SeasonByName(m.name) is { } sb) { baseG = sb.Goals; found = true; }
                    int totG = found ? (baseG + (alreadyInSd ? 0 : todayG)) : todayG;
                    string who = FtSurnameOrShort(m.name);

                    string fjMs = "";
                    if (ourInc != null)
                    {
                        for (int k = ourInc.Count - 1; k >= 0; k--)
                        {
                            var inc = ourInc[k];
                            if (inc != null && SamePerson(inc.p, m.name))
                            {
                                int mn = FirstMinuteNumber(inc.time);
                                if (mn >= 0 && InFmFjStore.TryGet(inc.p.Trim(), mn, out var fj) && !string.IsNullOrWhiteSpace(fj?.Ms))
                                {
                                    fjMs = fj.Ms.Trim();
                                    break;
                                }
                            }
                        }
                    }

                    bool isRoundStep = found && Array.IndexOf(MileSteps, totG) >= 0;
                    if (todayG >= 3)
                    {
                        head = $"{who} 해트트릭 달성";
                        detail = found ? $"시즌 {ScoreText(totG)}골" + (streakNote.Length > 0 ? " · " + streakNote : "") : streakNote;
                        return;
                    }
                    if (isRoundStep)
                    {
                        head = $"{who} 시즌 {ScoreText(totG)}골";
                        var parts = new List<string>(2);
                        if (fjMs.Length > 0 && fjMs.IndexOf("골", StringComparison.Ordinal) >= 0 && !string.Equals(fjMs, head, StringComparison.Ordinal))
                            parts.Add(fjMs);
                        else if (clubTopBefore > totG)
                            parts.Add($"팀 시즌 최다골까지 {ScoreText(clubTopBefore - totG)}");
                        if (streakNote.Length > 0) parts.Add(streakNote);
                        detail = string.Join(" · ", parts);
                        return;
                    }
                    if (fjMs.Length > 0)
                    {
                        head = found && totG > 0 ? $"{who} 시즌 {ScoreText(totG)}골" : $"{who} 기록 달성";
                        detail = streakNote.Length > 0 ? fjMs + " · " + streakNote : fjMs;
                        return;
                    }
                    if (todayG == 2)
                    {
                        head = $"{who} 멀티골";
                        detail = found ? $"시즌 {ScoreText(totG)}골" + (streakNote.Length > 0 ? " · " + streakNote : "") : streakNote;
                        return;
                    }
                }
            }

            if (streakNote.Length > 0)
            {
                head = $"{ScoreText(unbRun)}경기 연속 무패";
                detail = "올 시즌 구단 최장 무패 행진";
            }
        }

        private void EnsureFtMomFaceQueued(string name)
        {
            string raw = (name ?? "").Trim();
            string full = (LiveHub.FullName(raw) ?? raw).Trim();
            if (raw.Length == 0 || raw == _ftQueuedFace || _ftFaces.ContainsKey(raw) || _ftFaces.ContainsKey(full) || _ftFaces.ContainsKey(ShortPerson(raw)))
                return;
            _ftQueuedFace = raw;
            var img = ResolveLiveHubFace(raw).Image;
            if (img == null) return;
            if (_textures.TryGetValue(img, out var cached) && cached != null) { _ftFaces[raw] = cached; return; }
            try { Plugin.LoadArtworkDecoder(); } catch (Exception) { return; }
            // Worker thread rule: System.* + SeasonReview.Core ONLY (zero UnityEngine.* calls).
            _ftFaceLoads.Add((raw, img, Task.Run(() =>
            {
                try
                {
                    using (DiskWrites.Forbid(PanelRead.Reason))
                    {
                        if (img.Bytes == null) return null;
                        return ArtworkPixels.Decode(img, 128);
                    }
                }
                catch (Exception) { return null; }
            })));
        }

        private static string ShortFtComp(string comp)
        {
            if (string.IsNullOrEmpty(comp)) return "";
            return comp.Trim();
        }

        private static string FtDeskPersonName(string name)
        {
            string n = (name ?? "").Trim();
            return n.Length <= 15 ? n : FtName(n);
        }

        private static bool IsMatchInSeasonData(SeasonData sd, LiveMatch.Detail d)
        {
            if (sd?.Matches == null || d == null) return false;
            string opp = (d.mineHome ? d.away : d.home)?.Trim() ?? "";
            DateTime? md = TryParseIsoDay(d.date);
            for (int i = sd.Matches.Count - 1; i >= 0 && i >= sd.Matches.Count - 8; i--)
            {
                var m = sd.Matches[i];
                if (m == null || m.Friendly) continue;
                if (md.HasValue && m.Date.HasValue && m.Date.Value.Date == md.Value.Date) return true;
                if (!md.HasValue && opp.Length > 0 && string.Equals(m.Opponent?.Trim(), opp, StringComparison.OrdinalIgnoreCase) && m.Home == d.mineHome
                    && m.GoalsFor == Whole(d.mineHome ? d.hs : d.@as) && m.GoalsAgainst == Whole(d.mineHome ? d.@as : d.hs)) return true;
            }
            return false;
        }

        private static DateTime? TryParseIsoDay(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return null;
            string s = raw.Trim();
            if (s.Length >= 10 && DateTime.TryParseExact(s.Substring(0, 10), "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var dt)) return dt.Date;
            return DateTime.TryParse(s, CultureInfo.InvariantCulture, DateTimeStyles.None, out var dt2) ? dt2.Date : null;
        }

        private static string BuildFtDeskMomLine(LiveMatch.Detail d, LiveMatch.Man m, string momRaw, int hs, int @as)
        {
            string goalTag = "";
            if (d != null && !string.IsNullOrWhiteSpace(momRaw))
            {
                int gCnt = 0;
                for (int s = 0; s < 2; s++)
                {
                    var list = s == 0 ? d.hInc : d.aInc;
                    if (list == null) continue;
                    for (int i = 0; i < list.Count; i++)
                    {
                        var inc = list[i];
                        if (inc != null && LiveMatch.GoalIncidentKind(inc.type) == 1 && SamePerson(inc.p, momRaw)) gCnt++;
                    }
                }
                if (gCnt >= 1) goalTag = ScoreText(gCnt) + "골";
            }
            if (m == null) return goalTag;
            var parts = new List<string>(3);
            string ga = "";
            int gVal = goalTag.Length > 0 ? 0 : (m.goals ?? 0);
            string gPart = goalTag.Length > 0 ? goalTag : (gVal > 0 ? ScoreText(gVal) + "골" : "");
            string aPart = m.assists is int a && a > 0 ? ScoreText(a) + "도움" : "";
            if (gPart.Length > 0 && aPart.Length > 0) ga = gPart + " " + aPart;
            else if (gPart.Length > 0) ga = gPart;
            else if (aPart.Length > 0) ga = aPart;
            if (ga.Length > 0) parts.Add(ga);

            void Add(int? v, string label) { if (parts.Count < 3 && v is int n && n > 0) parts.Add(label + " " + ScoreText(n)); }
            if (parts.Count < 3 && m.shots is int sh && sh >= 2) parts.Add("슈팅 " + ScoreText(sh));
            Add(m.keyPasses, "키패스");
            Add(m.saves, "선방");
            Add(m.dribbles, "드리블");
            int def = (m.tackles ?? 0) + (m.interceptions ?? 0);
            if (parts.Count < 3 && def >= 3) parts.Add("태클·차단 " + ScoreText(def));
            if (parts.Count < 3 && m.passes is int p && p >= 20 && m.passesOk is int ok) parts.Add("패스 " + Math.Round(100.0 * ok / p) + "%");
            return string.Join(" · ", parts);
        }

        private void PopulateFtForm(SeasonData sd, int todayTone, bool alreadyInSd, out int unbRunOut)
        {
            char todayCh = todayTone > 0 ? 'W' : todayTone < 0 ? 'L' : 'D';
            char[] recent = _ftRecentBuf;
            int rn = 0;
            for (int i = sd.Matches.Count - 1; i >= 0 && rn < 30; i--)
            {
                var m = sd.Matches[i];
                if (m == null || m.Friendly) continue;
                char oc = m.PenaltyWin ? 'W' : m.PenaltyLoss ? 'L' : m.Outcome;
                recent[rn++] = oc;
            }
            char[] box5 = _ftBox5Buf;
            int bCount = 0;
            if (!alreadyInSd)
            {
                int take = Math.Min(FtFormBoxes - 1, rn);
                for (int i = take - 1; i >= 0; i--) box5[bCount++] = recent[i];
                box5[bCount++] = todayCh;
            }
            else
            {
                int take = Math.Min(FtFormBoxes, rn);
                for (int i = take - 1; i >= 0; i--) box5[bCount++] = recent[i];
            }

            // Keep the explicit 승/무/패 glyphs, including for identical team colours.
            Color winBox = Set51.Mint, drawBox = Set51.Muted, lossBox = Set51.Red;
            for (int i = 0; i < FtFormBoxes; i++)
            {
                bool on = i < bCount;
                SetFtDisplay(_ftFormCells[i], on);
                if (!on) continue;
                char c = box5[i];
                SetFtText(_ftFormCells[i], c == 'W' ? "승" : c == 'L' ? "패" : "무");
                _ftFormCells[i].style.backgroundColor = new StyleColor(c == 'W' ? winBox : c == 'L' ? lossBox : drawBox);
            }

            int wRun = 0, unbRun = 0, lRun = 0;
            bool wOpen = true, uOpen = true, lOpen = true;
            void Step(char c)
            {
                if (wOpen) { if (c == 'W') wRun++; else wOpen = false; }
                if (uOpen) { if (c != 'L') unbRun++; else uOpen = false; }
                if (lOpen) { if (c == 'L') lRun++; else lOpen = false; }
            }
            if (!alreadyInSd) Step(todayCh);
            for (int i = 0; i < rn && (wOpen || uOpen || lOpen); i++) Step(recent[i]);
            unbRunOut = unbRun;

            string tail = (wRun >= 2 && unbRun > wRun && unbRun >= 3) ? $"{ScoreText(wRun)}연승 · {ScoreText(unbRun)}경기 무패"
                : wRun >= 2 ? $"{ScoreText(wRun)}연승"
                : unbRun >= 2 ? $"{ScoreText(unbRun)}경기 무패"
                : lRun >= 2 ? $"{ScoreText(lRun)}연패" : "";
            SetFtText(_ftFormTailLbl, tail);
            SetFtDisplay(_ftFormTailLbl, tail.Length > 0);
            if (tail.Length > 0)
            {
                Color streakGold = ResultLook.Accent;
                _ftFormTailLbl.style.color = new StyleColor(lRun >= 2 ? ResultLook.CancelEdge : streakGold);
            }
        }

        private void PopulateFtNextStrip(SeasonData sd, LiveMatch.Detail d, LiveMatch.TableRowSnap[] tbl, int tn)
        {
            if (sd == null)
            {
                SetFtText(_ftNextLeftLbl, "시즌 데이터 기다리는 중");
                SetFtText(_ftNextRightLbl, "");
                return;
            }
            DateTime? today = TryParseIsoDay(d?.date) ?? LiveHub.GameDate?.Date ?? sd.Date?.Date;
            string todayOpp = (d != null ? (d.mineHome ? d.away : d.home) : null)?.Trim() ?? "";
            MatchResult next = null;
            if (sd.Upcoming != null)
            {
                for (int i = 0; i < sd.Upcoming.Count; i++)
                {
                    var u = sd.Upcoming[i];
                    if (u == null || string.IsNullOrWhiteSpace(u.Opponent)) continue;
                    if (today.HasValue && u.Date.HasValue && u.Date.Value.Date < today.Value.Date) continue;
                    if (today.HasValue && u.Date.HasValue && u.Date.Value.Date == today.Value.Date
                        && todayOpp.Length > 0 && string.Equals(u.Opponent.Trim(), todayOpp, StringComparison.OrdinalIgnoreCase)) continue;
                    next = u;
                    break;
                }
            }
            if (next == null)
            {
                SetFtText(_ftNextLeftLbl, "예정된 공식 경기 없음");
                SetFtText(_ftNextRightLbl, "");
                return;
            }
            int oppPos = LookupClubRank(sd, tbl, tn, next.Opponent);
            string suffix = next.League && oppPos > 0 ? $" ({ScoreText(oppPos)}위)"
                : (!next.League && !string.IsNullOrWhiteSpace(next.Competition) ? $" ({ShortFtComp(next.Competition.Trim())})"
                : (oppPos > 0 ? $" ({ScoreText(oppPos)}위)" : ""));
            SetFtText(_ftNextLeftLbl, $"{(next.Home ? "홈" : "원정")} · {ShortClub(next.Opponent)}{suffix}");

            string right = "";
            if (next.Date is DateTime nd)
            {
                string dow = KorDayOfWeek(nd.DayOfWeek);
                string timePart = nd.TimeOfDay.TotalMinutes > 0 ? $"{dow} {nd:HH:mm}" : $"{nd.Month}/{nd.Day}({dow})";
                if (today.HasValue)
                {
                    int dDays = Math.Max(0, (nd.Date - today.Value.Date).Days);
                    right = $"D-{ScoreText(dDays)} · {timePart}";
                }
                else right = timePart;
            }
            SetFtText(_ftNextRightLbl, right);
        }

        private static int LookupClubRank(SeasonData sd, LiveMatch.TableRowSnap[] tbl, int tn, string club)
        {
            if (string.IsNullOrWhiteSpace(club)) return 0;
            string c = club.Trim();
            for (int i = 0; i < tn; i++)
                if (string.Equals(tbl[i].Team, c, StringComparison.OrdinalIgnoreCase) || string.Equals(ShortClub(tbl[i].Team), ShortClub(c), StringComparison.OrdinalIgnoreCase))
                    return tbl[i].Pos;
            if (sd?.Standings != null)
                for (int i = 0; i < sd.Standings.Count; i++)
                    if (string.Equals(sd.Standings[i].Team, c, StringComparison.OrdinalIgnoreCase) && sd.Standings[i].Position is int p && p > 0)
                        return p;
            return 0;
        }

        private static string KorDayOfWeek(DayOfWeek d) => d switch
        {
            DayOfWeek.Monday => "월", DayOfWeek.Tuesday => "화", DayOfWeek.Wednesday => "수",
            DayOfWeek.Thursday => "목", DayOfWeek.Friday => "금", DayOfWeek.Saturday => "토", _ => "일"
        };

        private static void FormatCupOtherScore(string hsRaw, string asRaw, out string mainScore, out string pkNote)
        {
            pkNote = "";
            string h = (hsRaw ?? "-").Trim(), a = (asRaw ?? "-").Trim();
            if (TrySplitCupPkToken(h, out string hMain, out int hPk) && TrySplitCupPkToken(a, out string aMain, out int aPk) && hPk >= 0 && aPk >= 0)
            {
                mainScore = hMain + "–" + aMain;
                pkNote = $"PK {ScoreText(hPk)}-{ScoreText(aPk)}";
                return;
            }
            if (h.EndsWith("p", StringComparison.OrdinalIgnoreCase) || a.EndsWith("p", StringComparison.OrdinalIgnoreCase))
            {
                bool hW = h.EndsWith("p", StringComparison.OrdinalIgnoreCase);
                mainScore = h.TrimEnd('p', 'P').Trim() + "–" + a.TrimEnd('p', 'P').Trim();
                pkNote = hW ? "홈 승부차기 승" : "원정 승부차기 승";
                return;
            }
            mainScore = h + "–" + a;
        }

        private static bool TrySplitCupPkToken(string s, out string main, out int pk)
        {
            main = s; pk = -1;
            if (string.IsNullOrEmpty(s)) return false;
            int lp = s.IndexOf('('), rp = lp >= 0 ? s.IndexOf(')', lp + 1) : -1;
            if (lp <= 0 || rp <= lp + 1) return false;
            string pStr = s.Substring(lp + 1, rp - lp - 1).Trim();
            if (!int.TryParse(pStr, NumberStyles.Integer, CultureInfo.InvariantCulture, out pk)) return false;
            main = s.Substring(0, lp).Trim();
            return main.Length > 0;
        }

        private static string IncDiag(List<LiveMatch.Inc> list)
        {
            if (list == null) return "-";
            var sb = new System.Text.StringBuilder();
            for (int i = 0; i < list.Count && i < 40; i++)
            {
                var x = list[i];
                if (x == null) continue;
                sb.Append(x.type).Append('@').Append(x.time).Append('/').Append(x.p).Append(' ');
            }
            return sb.ToString();
        }

        private static string InitName(string name)
        {
            string n = (name ?? "").Trim();
            int sp = n.LastIndexOf(' ');
            return sp > 0 && n.Length > 8 ? n.Substring(sp + 1) : n;
        }

        private static string FtName(string name) => InitName(name);

        private static LiveMatch.Man FindMan(List<LiveMatch.Man> men, string name)
        {
            if (men == null || string.IsNullOrWhiteSpace(name)) return null;
            for (int i = 0; i < men.Count; i++) if (men[i] != null && SamePerson(men[i].name, name)) return men[i];
            return null;
        }

        private static LiveMatch.Man FindManSmart(List<LiveMatch.Man> men, string name, double? hintRating)
        {
            if (men == null || string.IsNullOrWhiteSpace(name)) return null;
            var exact = FindMan(men, name);
            if (exact != null) return exact;

            LiveMatch.Man hit = null;
            int matches = 0;
            for (int i = 0; i < men.Count; i++)
            {
                var m = men[i];
                if (m == null || string.IsNullOrWhiteSpace(m.name)) continue;
                if (SamePersonSmart(m.name, name))
                {
                    matches++;
                    if (hit == null) hit = m;
                    else if (hintRating is double hr && hr > 0
                        && Math.Abs((m.rating ?? 0) - hr) < Math.Abs((hit.rating ?? 0) - hr))
                    {
                        hit = m;
                    }
                }
            }
            if (matches == 1) return hit;
            if (matches > 1 && hintRating is double rHint && rHint > 0 && hit?.rating is double rGot && Math.Abs(rGot - rHint) <= 0.15)
                return hit;
            return null;
        }

        private static bool SamePerson(string a, string b)
        {
            if (string.IsNullOrWhiteSpace(a) || string.IsNullOrWhiteSpace(b)) return false;
            return string.Equals(a.Trim(), b.Trim(), StringComparison.OrdinalIgnoreCase)
                || string.Equals(ShortPerson(a), ShortPerson(b), StringComparison.OrdinalIgnoreCase);
        }

        private static bool SamePersonSmart(string a, string b)
        {
            if (SamePerson(a, b)) return true;
            if (string.IsNullOrWhiteSpace(a) || string.IsNullOrWhiteSpace(b)) return false;
            string fa = (LiveHub.FullName(a.Trim()) ?? a.Trim()).Trim();
            string fb = (LiveHub.FullName(b.Trim()) ?? b.Trim()).Trim();
            if (string.Equals(fa, fb, StringComparison.OrdinalIgnoreCase)) return true;

            // Match abbreviated "D. Gray" / "B. 마샬" against full "Demarai Gray" / "벤 마샬"
            static void SplitInitialAndSurname(string s, out char asciiIni, out bool wasAbbrev, out string surname)
            {
                asciiIni = '\0';
                wasAbbrev = false;
                surname = s;
                int sp = s.LastIndexOf(' ');
                if (sp > 0 && sp < s.Length - 1)
                {
                    string head = s.Substring(0, sp).Trim();
                    surname = s.Substring(sp + 1).Trim();
                    string headClean = head.TrimEnd('.');
                    if (headClean.Length == 1) wasAbbrev = true;
                    if (headClean.Length > 0 && headClean[0] <= 0x7F && char.IsLetter(headClean[0]))
                        asciiIni = char.ToUpperInvariant(headClean[0]);
                }
            }

            SplitInitialAndSurname(fa, out char iniA, out bool abbA, out string surA);
            SplitInitialAndSurname(fb, out char iniB, out bool abbB, out string surB);
            if (surA.Length >= 2 && string.Equals(surA, surB, StringComparison.OrdinalIgnoreCase) && (abbA || abbB))
            {
                if (iniA != '\0' && iniB != '\0') return iniA == iniB;
                return true;
            }
            return false;
        }

        private static Color OppClubRing(InFmLook look) =>
            look.Light ? Color.Lerp(look.OpponentEdge, new Color(0.18f, 0.38f, 0.68f, 1f), 0.48f)
                       : Color.Lerp(look.OpponentEdge, new Color(0.40f, 0.60f, 0.88f, 1f), 0.45f);

        private static string AvatarInitials(string name)
        {
            string s = NoEmoji(ShortPerson(name ?? "")).Trim();
            if (s.Length == 0) return "?";
            if (char.IsSurrogate(s[0])) return StringInfo.GetNextTextElement(s);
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

        private void BindFtFace(VisualElement box, VisualElement face, Label init, string name, Color ringCol)
        {
            Texture2D tex = null;
            if (ReferenceEquals(face, _ftMomFace) && !string.IsNullOrWhiteSpace(name))
            {
                string raw = name.Trim();
                string full = (LiveHub.FullName(raw) ?? raw).Trim();
                if (!_ftFaces.TryGetValue(raw, out tex) && !_ftFaces.TryGetValue(full, out tex))
                    _ftFaces.TryGetValue(ShortPerson(raw), out tex);
            }
            box.style.borderTopColor = box.style.borderRightColor = box.style.borderBottomColor = box.style.borderLeftColor = new StyleColor(ringCol);
            box.style.backgroundColor = new StyleColor(Set51.Cell);
            if (tex != null) SetFacePicture(face, tex);
            SetFtDisplay(face, tex != null);
            SetFtDisplay(init, tex == null);
            if (tex == null && init != null)
            {
                init.style.color = new StyleColor(Set51.Text);
                string ini = AvatarInitials(name);
                if (init.text != ini) init.text = ini;
            }
        }

        internal static void ResolveFtOutcome(LiveMatch.Detail d, int hs, int @as, out int tone, out string badge, out string pkSuffix)
        {
            int us = d.mineHome ? hs : @as, them = d.mineHome ? @as : hs;
            pkSuffix = "";
            if (us != them) { tone = us > them ? 1 : -1; badge = tone > 0 ? "승" : "패"; return; }
            int ph = -1, pa = -1;
            if (!TryParseBracketPk(d.mscore, out ph, out pa)) TryParseBracketPk(d.period, out ph, out pa);
            if (ph < 0 || ph == pa)
            {
                int h7 = CountIncType(d.hInc, "7"), a7 = CountIncType(d.aInc, "7"), h8 = CountIncType(d.hInc, "8"), a8 = CountIncType(d.aInc, "8");
                if (h7 + a7 + h8 + a8 > 0)
                {
                    bool pick8 = d.homeWon ? (h8 > a8 && h7 <= a7) : d.awayWon ? (a8 > h8 && a7 <= h7) : (h7 == a7 || (h8 != a8 && h8 + a8 > h7 + a7));
                    ph = pick8 ? h8 : h7; pa = pick8 ? a8 : a7;
                }
            }
            bool hasPkScore = ph >= 0 && pa >= 0 && ph != pa;
            int pkWin = hasPkScore ? ((d.mineHome ? ph > pa : pa > ph) ? 1 : -1) : (d.homeWon != d.awayWon ? ((d.mineHome ? d.homeWon : d.awayWon) ? 1 : -1) : 0);
            if (pkWin != 0)
            {
                tone = pkWin;
                badge = pkWin > 0 ? "승 (승부차기)" : "패 (승부차기)";
                if (hasPkScore) pkSuffix = " (PK " + ScoreText(ph) + "-" + ScoreText(pa) + ")";
                return;
            }
            tone = 0; badge = "무";
        }

        private static int CountIncType(List<LiveMatch.Inc> list, string t)
        {
            int n = 0;
            if (list != null) for (int i = 0; i < list.Count; i++) if (list[i]?.type?.Trim() == t) n++;
            return n;
        }

        private static bool TryParseBracketPk(string s, out int h, out int a)
        {
            h = a = -1;
            if (string.IsNullOrEmpty(s)) return false;
            int lp = s.IndexOf('('), rp = lp >= 0 ? s.IndexOf(')', lp + 1) : -1;
            if (rp < 0) return false;
            string sub = s.Substring(lp + 1, rp - lp - 1);
            int sep = sub.IndexOfAny(new[] { '-', ':' });
            if (sep <= 0) return false;
            return int.TryParse(sub.Substring(0, sep).Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out h)
                && int.TryParse(sub.Substring(sep + 1).Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out a);
        }

        // Preserved for ReportPanel.InFmRecap.cs
        internal static void CollectFtSides(LiveMatch.Detail d, List<FtGoalRow> hGoals, List<FtGoalRow> aGoals, List<string> hReds, List<string> aReds)
        {
            hGoals.Clear(); aGoals.Clear(); hReds.Clear(); aReds.Clear();
            if (d == null) return;
            for (int side = 0; side < 2; side++)
            {
                bool srcHome = side == 0;
                var list = srcHome ? d.hInc : d.aInc;
                var ownMen = srcHome ? d.hMen : d.aMen;
                var ownBench = srcHome ? d.hBench : d.aBench;
                var oppMen = srcHome ? d.aMen : d.hMen;
                var oppBench = srcHome ? d.aBench : d.hBench;
                var redDst = srcHome ? hReds : aReds;
                if (list != null)
                {
                    for (int i = 0; i < list.Count; i++)
                    {
                        var inc = list[i];
                        if (inc == null || string.IsNullOrWhiteSpace(inc.p)) continue;
                        int kind = LiveMatch.GoalIncidentKind(inc.type);
                        if (kind == 1 || kind == 2)
                        {
                            bool forHome = kind == 1 ? srcHome : (LiveMatch.SideHasPlayer(oppMen, oppBench, inc.p) ? srcHome : !LiveMatch.SideHasPlayer(ownMen, ownBench, inc.p) && !srcHome);
                            if (kind == 2 && LiveMatch.SideHasPlayer(d.hMen, d.hBench, inc.p)) forHome = false;
                            else if (kind == 2 && LiveMatch.SideHasPlayer(d.aMen, d.aBench, inc.p)) forHome = true;
                            bool pen = kind == 1 && (LiveMatch.IsPenaltyGoalText(inc.type) || ScorerMarkedPen(d.scorers, inc.p, inc.time));
                            string min = FormatMinute(inc.time), who = InitName(inc.p) + (kind == 2 ? " (자책)" : pen ? " (P)" : "");
                            string main = min.Length > 0 ? min + " " + who : who;
                            string ast = kind == 1 && !pen && !string.IsNullOrWhiteSpace(inc.p2) && !string.Equals(inc.p2.Trim(), inc.p.Trim(), StringComparison.OrdinalIgnoreCase)
                                ? "도움 " + InitName(inc.p2) : "";
                            (forHome ? hGoals : aGoals).Add(new FtGoalRow(main, ast));
                        }
                        else if (LiveMatch.IsRedIncidentForSide(inc, ownMen))
                        {
                            string min = FormatMinute(inc.time), line = (min.Length > 0 ? min + " " : "") + ShortPerson(inc.p);
                            if (!redDst.Contains(line)) redDst.Add(line);
                        }
                    }
                }
                if (redDst.Count == 0 && ownMen != null)
                    for (int i = 0; i < ownMen.Count && redDst.Count < 3; i++)
                        if (ownMen[i]?.red == true && !string.IsNullOrWhiteSpace(ownMen[i].name)) redDst.Add(ShortPerson(ownMen[i].name));
            }
        }

        private static bool ScorerMarkedPen(string scorers, string player, string time)
        {
            if (string.IsNullOrWhiteSpace(scorers) || !LiveMatch.IsPenaltyGoalText(scorers)) return false;
            string p = ShortPerson(player), m = FirstMinuteNumber(time) is int mn && mn > 0 ? mn.ToString(CultureInfo.InvariantCulture) : "";
            foreach (var tok in scorers.Split(ScorerSeparators, StringSplitOptions.RemoveEmptyEntries))
                if (LiveMatch.IsPenaltyGoalText(tok) && ((p.Length > 0 && tok.IndexOf(p, StringComparison.OrdinalIgnoreCase) >= 0) || (m.Length > 0 && System.Text.RegularExpressions.Regex.IsMatch(tok, "(?<!\\d)" + m + "(?!\\d)"))))
                    return true;
            return false;
        }

        // Preserved for ReportPanel.InFmRecap.cs
        private static void PickFtTop3(List<LiveMatch.Man> men, out LiveMatch.Man m1, out LiveMatch.Man m2, out LiveMatch.Man m3) =>
            PickFtTop4(men, out m1, out m2, out m3, out _);

        private static void PickFtTop4(List<LiveMatch.Man> men, out LiveMatch.Man m1, out LiveMatch.Man m2, out LiveMatch.Man m3, out LiveMatch.Man m4)
        {
            m1 = m2 = m3 = m4 = null;
            if (men == null) return;
            double r1 = -1, r2 = -1, r3 = -1, r4 = -1;
            for (int i = 0; i < men.Count; i++)
            {
                var m = men[i];
                if (m == null || string.IsNullOrWhiteSpace(m.name) || !(m.rating is double r) || r <= 0) continue;
                if (r > r1) { r4 = r3; m4 = m3; r3 = r2; m3 = m2; r2 = r1; m2 = m1; r1 = r; m1 = m; }
                else if (r > r2) { r4 = r3; m4 = m3; r3 = r2; m3 = m2; r2 = r; m2 = m; }
                else if (r > r3) { r4 = r3; m4 = m3; r3 = r; m3 = m; }
                else if (r > r4) { r4 = r; m4 = m; }
            }
        }

        private void BuildFtCrestSlot(float sz, float radius, float iniFs, out VisualElement box, out VisualElement imgEl, out Label iniLbl)
        {
            box = new VisualElement { pickingMode = PickingMode.Ignore };
            box.style.width = box.style.height = new StyleLength(sz);
            box.style.flexShrink = new StyleFloat(0f);
            box.style.alignItems = new StyleEnum<Align>(Align.Center);
            var bRef = box;
            Try(() => bRef.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Round(box, radius);
            if (_clip) box.style.overflow = _hidden;

            imgEl = MakeBarLogoImage(sz);
            iniLbl = GoalLabel("", iniFs, Color.white, bold: true);
            var iRef = iniLbl;
            Try(() => iRef.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            box.Add(imgEl);
            box.Add(iniLbl);
        }

        private void BuildInFmFt()
        {
            long t0 = Stopwatch.GetTimestamp();
            EnsureFtPixelIcons();
            var (host, root, how) = CreateDocument(OwnName + "InFmFt", 2.4f, out var own);
            _ftObject = host;
            _ftSettings = own;
            root.pickingMode = PickingMode.Ignore;

            var look = ResultLook;
            bool is720 = _ftBuilt720 = PpPanelScale() < 0.74f;
            bool bodyOnly = _ftBuiltBody = IsFtBodyWanted;
            _ftBodyStatic = bodyOnly;
            float minFs = 12f / PpPanelScale();

            float fs10 = FtFs(10.5f, is720, minFs);
            float fs11 = FtFs(11f, is720, minFs);
            float fs12 = FtFs(12f, is720, minFs);
            float fs125 = FtFs(12.5f, is720, minFs);
            float fs13 = FtFs(13f, is720, minFs);
            float fs16 = FtFs(16f, is720, minFs);
            float fs17 = FtFs(17f, is720, minFs);
            float fs18 = FtFs(18f, is720, minFs);
            float fs34 = FtFs(34f, is720, minFs);

            float cardW = FtCardWidth;
            float leftW = is720
                ? Mathf.Round(cardW * (bodyOnly ? 0.466f : 0.50f))
                : FtPx(bodyOnly ? FtBodyLeftW : FtLegacyLeftW);

            Color accentCol = look.Accent, fgMain = look.Text, fgDim = look.Dim;
            Color fgKey = look.Accent, subGoalFg = look.HeadText, hairline = look.Divider;
            Color chipBg = look.Cell, scorePillBg = look.Cell;

            float topPanel = bodyOnly ? ResolveFtBodyTopPanel(out _ftHdrMeasured, out _ftHdrDiag) : (FtLegacyTopY / InFmTextK());

            _ftCache.Clear();
            _ftHolder = MakeFtCol();
            _ftHolder.style.position = new StyleEnum<Position>(Position.Absolute);
            _ftHolder.style.left = _ftHolder.style.right = new StyleLength(0f);
            _ftHolder.style.top = new StyleLength(topPanel);
            _ftHolder.style.alignItems = new StyleEnum<Align>(Align.Center);

            // Outer card container (650 x <=300 at 1080p in ftbody) + subtle outer shadow halo + 100% opaque inner surface
            _ftCard = MakeFtCol();
            _ftCard.style.position = new StyleEnum<Position>(Position.Relative);
            _ftCard.style.width = new StyleLength(cardW);
            ApplyFtCardBounds(folded: false);

            _ftShadow = new VisualElement { pickingMode = PickingMode.Ignore };
            _ftShadow.style.position = new StyleEnum<Position>(Position.Absolute);
            _ftShadow.style.left = _ftShadow.style.right = new StyleLength(-FtPx(2f));
            _ftShadow.style.top = new StyleLength(FtPx(2f));
            _ftShadow.style.bottom = new StyleLength(-FtPx(4f));
            _ftCard.Add(_ftShadow);

            _ftSurface = MakeFtCol();
            _ftSurface.style.flexGrow = new StyleFloat(1f);
            if (_clip) _ftSurface.style.overflow = _hidden;

            // Build compact goals strip & compact 데스크 | 패스맵 tab pills
            _ftTabRow = MakeFtRow();
            _ftTabRow.pickingMode = PickingMode.Position;
            _ftTabDeskLbl = GoalLabel("데스크", fs10, Set51.Ink, bold: true);
            Round(_ftTabDeskLbl, FtPx(3f));
            Pad(_ftTabDeskLbl, FtPx(6f), FtPx(1.5f));
            _ftTabDeskLbl.style.marginRight = new StyleLength(FtPx(4f));
            _ftTabPassLbl = GoalLabel("패스맵", fs10, fgKey, bold: true);
            Round(_ftTabPassLbl, FtPx(3f));
            Pad(_ftTabPassLbl, FtPx(6f), FtPx(1.5f));
            StyleFtCompactTabPill(_ftTabDeskLbl, true, look);
            StyleFtCompactTabPill(_ftTabPassLbl, false, look);
            _ftTabRow.Add(_ftTabDeskLbl);
            _ftTabRow.Add(_ftTabPassLbl);
            SetFtDisplay(_ftTabRow, HasPassMapTab());

            _ftGoalsRow = MakeFtRow();
            _ftGoalsRow.style.position = new StyleEnum<Position>(Position.Relative);
            _ftGoalsRow.style.paddingRight = new StyleLength(FtPx(bodyOnly ? 14f : 16f));
            if (bodyOnly)
            {
                _ftDragZone = new VisualElement { pickingMode = PickingMode.Position };
                _ftDragZone.style.position = new StyleEnum<Position>(Position.Absolute);
                _ftDragZone.style.left = _ftDragZone.style.right = _ftDragZone.style.top = _ftDragZone.style.bottom = new StyleLength(0f);
                _ftGoalsRow.Add(_ftDragZone);
            }

            _ftStamp = GoalLabel("FT", fs16, look.OnAccent, bold: true);
            _ftStamp.style.flexShrink = new StyleFloat(0f);
            _ftStamp.style.alignSelf = new StyleEnum<Align>(Align.Stretch);
            _ftStamp.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            _ftStamp.style.marginRight = new StyleLength(FtPx(7f));
            Pad(_ftStamp, FtPx(9f), FtPx(5f));
            _ftGoalsRow.Add(_ftStamp);
            _ftRule = MakeFtHairlineSep(0f, look.Divider);
            _ftRule.style.marginTop = new StyleLength(FtPx(1f));
            var subLeft = _ftSubLeft = MakeFtRow();
            subLeft.style.flexGrow = subLeft.style.flexShrink = new StyleFloat(1f);
            subLeft.style.flexBasis = new StyleLength(0f);
            subLeft.style.minWidth = new StyleLength(0f);
            if (bodyOnly) Try(() => subLeft.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap));
            _ftHomeGoalWrap = MakeFtRow();
            _ftHomeGoalWrap.style.flexShrink = new StyleFloat(1f);
            _ftHomeGoalWrap.style.minWidth = new StyleLength(0f);
            _ftHomeBallIcon = MakeFtIconImg(_ftTexBall, FtPx(11f), FtPx(11f), 0f, FtPx(4f));
            _ftHomeGoalsLbl = GoalLabel("", fs12, subGoalFg, bold: false);
            _ftHomeGoalsLbl.enableRichText = true;
            _ftHomeGoalsLbl.style.flexShrink = new StyleFloat(1f);
            AllowWrap(_ftHomeGoalsLbl);
            _ftHomeGoalWrap.Add(_ftHomeBallIcon);
            _ftHomeGoalWrap.Add(_ftHomeGoalsLbl);

            _ftHomeRedWrap = MakeFtRow();
            _ftHomeRedWrap.style.flexShrink = new StyleFloat(1f);
            _ftHomeRedWrap.style.minWidth = new StyleLength(0f);
            _ftHomeRedCard = MakeFtRedCardRect(FtPx(8f), FtPx(11f), FtPx(6f), FtPx(4f));
            _ftHomeRedsLbl = GoalLabel("", fs12, subGoalFg, bold: false);
            _ftHomeRedsLbl.style.flexShrink = new StyleFloat(1f);
            AllowWrap(_ftHomeRedsLbl);
            _ftHomeRedWrap.Add(_ftHomeRedCard);
            _ftHomeRedWrap.Add(_ftHomeRedsLbl);
            subLeft.Add(_ftHomeGoalWrap);
            subLeft.Add(_ftHomeRedWrap);

            var subCenter = MakeFtRow();
            subCenter.style.flexShrink = new StyleFloat(1f);
            subCenter.style.maxWidth = new StyleLength(Length.Percent(58f));
            subCenter.style.marginLeft = subCenter.style.marginRight = new StyleLength(FtPx(8f));
            _ftSubCenterLbl = GoalLabel("경기 종료", fs125, look.HeadText, bold: true);
            AllowWrap(_ftSubCenterLbl);
            _ftSubCenterLbl.style.flexShrink = new StyleFloat(1f);
            _ftSubCenterLbl.style.minWidth = new StyleLength(0f);
            _ftTabRow.style.flexShrink = new StyleFloat(0f);
            Try(() => _ftSubCenterLbl.style.letterSpacing = new StyleLength(new Length(FtPx(0.35f), LengthUnit.Pixel)));
            if (bodyOnly)
            {
                _ftSummaryScore = GoalLabel("", fs17, look.HeadAccent, bold: true);
                _ftSummaryScore.style.marginRight = new StyleLength(FtPx(7f));
                _ftSummaryScore.style.flexShrink = new StyleFloat(0f);
                subCenter.Add(_ftSummaryScore);
            }
            subCenter.Add(_ftSubCenterLbl);
            if (bodyOnly)
            {
                _ftTabRow.style.marginLeft = new StyleLength(FtPx(6f));
                subCenter.Add(_ftTabRow);
            }

            var subRight = _ftSubRight = MakeFtRow();
            subRight.style.flexGrow = subRight.style.flexShrink = new StyleFloat(1f);
            subRight.style.flexBasis = new StyleLength(0f);
            subRight.style.minWidth = new StyleLength(0f);
            Try(() => subRight.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd));
            if (bodyOnly) Try(() => subRight.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap));
            _ftAwayGoalWrap = MakeFtRow();
            _ftAwayGoalWrap.style.flexShrink = new StyleFloat(1f);
            _ftAwayGoalWrap.style.minWidth = new StyleLength(0f);
            _ftAwayGoalsLbl = GoalLabel("", fs12, subGoalFg, bold: false);
            _ftAwayGoalsLbl.enableRichText = true;
            _ftAwayGoalsLbl.style.flexShrink = new StyleFloat(1f);
            AllowWrap(_ftAwayGoalsLbl);
            Try(() => _ftAwayGoalsLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
            _ftAwayBallIcon = MakeFtIconImg(_ftTexBall, FtPx(11f), FtPx(11f), FtPx(4f), 0f);
            _ftAwayGoalWrap.Add(_ftAwayGoalsLbl);
            _ftAwayGoalWrap.Add(_ftAwayBallIcon);

            _ftAwayRedWrap = MakeFtRow();
            _ftAwayRedWrap.style.flexShrink = new StyleFloat(1f);
            _ftAwayRedWrap.style.minWidth = new StyleLength(0f);
            _ftAwayRedCard = MakeFtRedCardRect(FtPx(8f), FtPx(11f), FtPx(6f), FtPx(4f));
            _ftAwayRedsLbl = GoalLabel("", fs12, subGoalFg, bold: false);
            _ftAwayRedsLbl.style.flexShrink = new StyleFloat(1f);
            AllowWrap(_ftAwayRedsLbl);
            _ftAwayRedWrap.Add(_ftAwayRedCard);
            _ftAwayRedWrap.Add(_ftAwayRedsLbl);
            subRight.Add(_ftAwayGoalWrap);
            subRight.Add(_ftAwayRedWrap);

            _ftGoalsRow.Add(subLeft);
            _ftGoalsRow.Add(subCenter);
            _ftGoalsRow.Add(subRight);

            _ftBody = MakeFtCol();
            _ftBody.style.flexGrow = new StyleFloat(1f);

            VisualElement dragAnchor;
            if (bodyOnly)
            {
                // Keep the compact score in this strip. Leave the large header and MOM to FM.
                _ftSurface.Add(_ftGoalsRow);
                _ftSurface.Add(_ftRule);
                dragAnchor = _ftDragZone;
            }
            else
            {
                // Classic -ftbody fallback header band
                var head = _ftHead = MakeFtRow();
                head.style.position = new StyleEnum<Position>(Position.Relative);
                Pad(head, FtPx(16f), FtPx(12f));

                float crestSz = is720 ? Mathf.Max(FtPx(34f), minFs * 2.1f) : FtPx(34f);
                BuildFtCrestSlot(crestSz, FtPx(6f), fs13, out _ftHomeCrestBox, out _ftHomeCrestImg, out _ftHomeCrestIni);
                BuildFtCrestSlot(crestSz, FtPx(6f), fs13, out _ftAwayCrestBox, out _ftAwayCrestImg, out _ftAwayCrestIni);

                var hWing = MakeFtRow();
                hWing.style.flexGrow = hWing.style.flexShrink = new StyleFloat(1f);
                hWing.style.flexBasis = new StyleLength(0f);
                hWing.style.minWidth = new StyleLength(0f);
                _ftHomeCrestBox.style.marginRight = new StyleLength(FtPx(12f));
                _ftHomeLbl = GoalLabel("", fs17, Set51.Text, bold: true);
                _ftHomeLbl.style.flexShrink = new StyleFloat(1f);
                AllowWrap(_ftHomeLbl);
                hWing.Add(_ftHomeCrestBox);
                hWing.Add(_ftHomeLbl);

                var scWrap = MakeFtRow();
                scWrap.style.flexShrink = new StyleFloat(0f);
                scWrap.style.marginLeft = scWrap.style.marginRight = new StyleLength(FtPx(10f));
                _ftHsLbl = GoalLabel("0", fs34, Color.white, bold: true);
                _ftDashLbl = GoalLabel("–", fs34, fgMain, bold: true);
                _ftDashLbl.style.marginLeft = _ftDashLbl.style.marginRight = new StyleLength(FtPx(7f));
                _ftAsLbl = GoalLabel("0", fs34, Color.white, bold: true);
                _ftPkLbl = GoalLabel("", fs11, accentCol, bold: true);
                _ftPkLbl.style.marginLeft = new StyleLength(FtPx(6f));
                _ftPkLbl.style.display = DisplayStyle.None;
                scWrap.Add(_ftHsLbl);
                scWrap.Add(_ftDashLbl);
                scWrap.Add(_ftAsLbl);
                scWrap.Add(_ftPkLbl);

                var aWing = MakeFtRow();
                aWing.style.flexGrow = aWing.style.flexShrink = new StyleFloat(1f);
                aWing.style.flexBasis = new StyleLength(0f);
                aWing.style.minWidth = new StyleLength(0f);
                Try(() => aWing.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd));
                _ftAwayLbl = GoalLabel("", fs17, Set51.Text, bold: true);
                _ftAwayLbl.style.flexShrink = new StyleFloat(1f);
                AllowWrap(_ftAwayLbl);
                Try(() => _ftAwayLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
                _ftAwayCrestBox.style.marginLeft = new StyleLength(FtPx(12f));
                aWing.Add(_ftAwayLbl);
                aWing.Add(_ftAwayCrestBox);

                head.Add(hWing);
                head.Add(scWrap);
                head.Add(aWing);

                _ftHeadGoldLine = new VisualElement { pickingMode = PickingMode.Ignore };
                _ftHeadGoldLine.style.position = new StyleEnum<Position>(Position.Absolute);
                _ftHeadGoldLine.style.left = _ftHeadGoldLine.style.right = _ftHeadGoldLine.style.bottom = new StyleLength(0f);
                _ftHeadGoldLine.style.height = new StyleLength(FtPx(2f));
                head.Add(_ftHeadGoldLine);

                _ftSurface.Add(head);
                _ftBody.Add(_ftGoalsRow);
                _ftBody.Add(_ftRule);
                _ftTabRow.style.paddingLeft = _ftTabRow.style.paddingRight = new StyleLength(FtPx(16f));
                _ftTabRow.style.paddingTop = new StyleLength(FtPx(2f));
                _ftTabRow.style.paddingBottom = new StyleLength(FtPx(3f));
                _ftBody.Add(_ftTabRow);
                dragAnchor = head;
            }

            _ftDeskPane = MakeFtCol();
            _ftDeskPane.style.flexGrow = new StyleFloat(1f);

            _ftPassPane = MakeFtCol();
            _ftPassPane.style.flexGrow = new StyleFloat(1f);
            Pad(_ftPassPane, FtPx(14f), FtPx(10f));
            _ftPassPane.Add(GoalLabel("패스맵 데이터 기다리는 중", fs125, fgDim, bold: false));
            SetFtDisplay(_ftPassPane, false);

            // 2. Main 2-column body (left 318px | right 332px @ 1080p ftbody)
            var mid = MakeFtRow();
            mid.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            mid.style.flexGrow = new StyleFloat(1f);

            float colPadY = FtPx(bodyOnly ? 8f : 9f);
            var left = _ftLeft = MakeFtCol();
            // The columns respond to edge drags without scaling type or icons.
            left.style.width = new StyleLength(Length.Percent(100f * leftW / cardW));
            left.style.flexShrink = new StyleFloat(0f);
            left.style.borderRightWidth = new StyleFloat(1f);
            left.style.borderRightColor = new StyleColor(hairline);
            Pad(left, FtPx(14f), colPadY);

            var right = _ftRight = MakeFtCol();
            right.style.flexGrow = right.style.flexShrink = new StyleFloat(1f);
            right.style.minWidth = new StyleLength(0f);
            Pad(right, FtPx(14f), colPadY);

            // Left Header: '리그 순위' + '킥오프 5위 -> 3위 ▲ 2' (or '같은 날 다른 결과' + comp name)
            var lHdr = MakeFtRow();
            lHdr.style.marginBottom = new StyleLength(FtPx(4f));
            _ftLeftTitle = GoalLabel("리그 순위", Mathf.Max(12f, fs10), fgKey, bold: true);
            Try(() => _ftLeftTitle.style.letterSpacing = new StyleLength(new Length(0f, LengthUnit.Pixel)));
            var lSp = new VisualElement { pickingMode = PickingMode.Ignore };
            lSp.style.flexGrow = new StyleFloat(1f);

            _ftLeftMetaWrap = MakeFtRow();
            _ftLeftMetaWrap.style.flexShrink = new StyleFloat(1f);
            _ftLeftMetaWrap.style.minWidth = new StyleLength(0f);
            _ftLeftMetaPre = GoalLabel("", fs12, accentCol, bold: true);
            _ftLeftMetaPre.style.flexShrink = new StyleFloat(1f);
            _ftLeftMetaPre.style.minWidth = new StyleLength(0f);
            _ftLeftMetaArrImg = MakeFtIconImg(_ftTexArrowGold, FtPx(11f), FtPx(9f), FtPx(4f), FtPx(4f));
            _ftLeftMetaPost = GoalLabel("", fs12, accentCol, bold: true);
            _ftLeftMetaTriImg = MakeFtIconImg(_ftTexUpGold, FtPx(9f), FtPx(9f), FtPx(4f), FtPx(1.5f));
            _ftLeftMetaDelta = GoalLabel("", fs12, accentCol, bold: true);
            _ftLeftMetaWrap.Add(_ftLeftMetaPre);
            _ftLeftMetaWrap.Add(_ftLeftMetaArrImg);
            _ftLeftMetaWrap.Add(_ftLeftMetaPost);
            _ftLeftMetaWrap.Add(_ftLeftMetaTriImg);
            _ftLeftMetaWrap.Add(_ftLeftMetaDelta);

            lHdr.Add(_ftLeftTitle);
            lHdr.Add(lSp);
            lHdr.Add(_ftLeftMetaWrap);
            left.Add(lHdr);

            // 2a. 5-row League Standings
            float posW = is720 ? Mathf.Max(FtPx(22f), minFs * 1.35f) : FtPx(22f);
            float gdW = is720 ? Mathf.Max(FtPx(30f), minFs * 1.95f) : FtPx(30f);
            float ptsW = is720 ? Mathf.Max(FtPx(30f), minFs * 1.85f) : FtPx(30f);
            float tblRowPx = bodyOnly ? 21f : 22f;
            float tblRowH = is720 ? Mathf.Max(FtPx(tblRowPx), minFs + 3.5f) : FtPx(tblRowPx);

            _ftTblSec = MakeFtCol();
            for (int i = 0; i < FtTblRows; i++)
            {
                var r = MakeFtRow();
                r.style.minHeight = new StyleLength(tblRowH);
                Round(r, FtPx(3f));
                Pad(r, FtPx(6f), 0f);

                _ftTblPos[i] = FtCell(fgDim, posW, false, fs13);
                var tmWrap = MakeFtRow();
                tmWrap.style.flexGrow = tmWrap.style.flexShrink = new StyleFloat(1f);
                tmWrap.style.minWidth = new StyleLength(0f);
                _ftTblTeam[i] = GoalLabel("", fs13, fgMain, bold: false);
                _ftTblTeam[i].style.flexShrink = new StyleFloat(1f);

                var dWrap = _ftTblDeltaWrap[i] = MakeFtRow();
                dWrap.style.marginLeft = new StyleLength(FtPx(4f));
                dWrap.style.flexShrink = new StyleFloat(0f);
                dWrap.style.display = DisplayStyle.None;
                var dTri = _ftTblDeltaTri[i] = MakeFtIconImg(_ftTexUpGreen, FtPx(8.5f), FtPx(8.5f), 0f, FtPx(1.5f));
                _ftTblDelta[i] = GoalLabel("", fs11, accentCol, bold: true);
                dWrap.Add(dTri);
                dWrap.Add(_ftTblDelta[i]);

                tmWrap.Add(_ftTblTeam[i]);
                tmWrap.Add(dWrap);

                _ftTblGd[i] = FtCell(fgDim, gdW, true, fs13);
                _ftTblPts[i] = FtCell(fgMain, ptsW, true, fs13);
                Try(() => _ftTblPts[i].style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold));

                r.Add(_ftTblPos[i]);
                r.Add(tmWrap);
                r.Add(_ftTblGd[i]);
                r.Add(_ftTblPts[i]);
                _ftTblSec.Add(_ftTblRowEls[i] = r);
            }
            left.Add(_ftTblSec);

            _ftLeftSep = MakeFtHairlineSep(FtPx(bodyOnly ? 5f : 7f), hairline);
            left.Add(_ftLeftSep);

            // 2b. '다른 경기장' (compact 1-2 rows on league day in ftbody, up to 5-6 rows on cup day)
            _ftCupMinFs = 0f;
            _ftOthSec = MakeFtCol();
            _ftOthHdr = GoalLabel("다른 경기장", fs10, fgKey, bold: true);
            Try(() => _ftOthHdr.style.letterSpacing = new StyleLength(new Length(FtPx(1.5f), LengthUnit.Pixel)));
            _ftOthHdr.style.marginBottom = new StyleLength(FtPx(bodyOnly ? 2.5f : 3f));
            _ftOthSec.Add(_ftOthHdr);

            _ftOthEmptyLbl = GoalLabel("같은 날 다른 결과 없음", fs125, fgDim, bold: false);
            _ftOthEmptyLbl.style.marginTop = new StyleLength(FtPx(4f));
            SetFtDisplay(_ftOthEmptyLbl, false);
            _ftOthSec.Add(_ftOthEmptyLbl);

            float othRowPx = bodyOnly ? 20f : 21f;
            float othRowH = is720 ? Mathf.Max(FtPx(othRowPx), minFs + 3.5f) : FtPx(othRowPx);
            for (int i = 0; i < FtOthRows; i++)
            {
                var wrap = MakeFtCol();
                var r = MakeFtRow();
                r.style.minHeight = new StyleLength(othRowH);

                _ftOthHome[i] = FtCell(fgMain, -1f, true, fs125);
                _ftOthAway[i] = FtCell(fgMain, -1f, false, fs125);
                _ftOthHome[i].style.flexBasis = _ftOthAway[i].style.flexBasis = new StyleLength(0f);

                var score = _ftOthScore[i] = GoalLabel("", fs125, fgMain, bold: true);
                score.style.minWidth = new StyleLength(FtPx(46f));
                score.style.flexGrow = score.style.flexShrink = new StyleFloat(0f);
                score.style.marginLeft = score.style.marginRight = new StyleLength(FtPx(5f));
                score.style.backgroundColor = new StyleColor(scorePillBg);
                Round(score, FtPx(3f));
                Pad(score, FtPx(4f), FtPx(0.5f));
                Try(() => score.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));

                r.Add(_ftOthHome[i]);
                r.Add(score);
                r.Add(_ftOthAway[i]);
                wrap.Add(r);

                _ftOthPk[i] = GoalLabel("", fs11, accentCol, bold: true);
                _ftOthPk[i].style.display = DisplayStyle.None;
                Try(() => _ftOthPk[i].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                wrap.Add(_ftOthPk[i]);
                _ftOthSec.Add(_ftOthRows[i] = wrap);
            }
            left.Add(_ftOthSec);

            // 3. Right Column
            if (bodyOnly)
            {
                // 3a. '오늘의 3인' header + 3 dark star pills (MOM de-duplicated against FM's result header)
                var top3Hdr = _ftPlayersHeader = GoalLabel("오늘의 3인", fs10, fgKey, bold: true);
                Try(() => top3Hdr.style.letterSpacing = new StyleLength(new Length(FtPx(1.5f), LengthUnit.Pixel)));
                right.Add(top3Hdr);

                _ftMomWaitLbl = GoalLabel("", fs12, fgDim, bold: false);
                _ftMomWaitLbl.style.marginTop = new StyleLength(FtPx(5f));
                SetFtDisplay(_ftMomWaitLbl, false);
                right.Add(_ftMomWaitLbl);

                _ftTop3Row = MakeFtRow();
                _ftTop3Row.style.marginTop = new StyleLength(FtPx(5f));
                Try(() => _ftTop3Row.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap));
                for (int i = 0; i < FtTopChips; i++)
                {
                    var chip = _ftTop3Chips[i] = MakeFtRow();
                    chip.style.backgroundColor = new StyleColor(chipBg);
                    chip.style.borderTopWidth = chip.style.borderRightWidth = chip.style.borderBottomWidth = chip.style.borderLeftWidth = new StyleFloat(1f);
                    chip.style.borderTopColor = chip.style.borderRightColor = chip.style.borderBottomColor = chip.style.borderLeftColor = new StyleColor(hairline);
                    if (i < FtTopChips - 1) chip.style.marginRight = new StyleLength(FtPx(5f));
                    chip.style.marginBottom = new StyleLength(FtPx(2f));
                    Round(chip, FtPx(4f));
                    Pad(chip, FtPx(7f), FtPx(3f));
                    chip.Add(MakeFtIconImg(_ftTexStar, FtPx(11f), FtPx(11f), 0f, FtPx(3.5f)));
                    _ftTop3Lbls[i] = GoalLabel("", fs12, fgMain, bold: false);
                    _ftTop3Lbls[i].enableRichText = true;
                    chip.style.maxWidth = new StyleLength(Length.Percent(100f));
                    _ftTop3Lbls[i].style.flexShrink = new StyleFloat(1f);
                    AllowWrap(_ftTop3Lbls[i]);
                    chip.Add(_ftTop3Lbls[i]);
                    _ftTop3Row.Add(chip);
                }
                right.Add(_ftTop3Row);
                right.Add(_ftPlayersSep = MakeFtHairlineSep(FtPx(6.5f), hairline));
            }
            else
            {
                // Legacy -ftbody '오늘의 선수' 64px face block + 2 mini chips
                var rHdr = _ftPlayersHeader = GoalLabel("오늘의 선수", fs10, fgKey, bold: true);
                Try(() => rHdr.style.letterSpacing = new StyleLength(new Length(FtPx(1.6f), LengthUnit.Pixel)));
                rHdr.style.marginBottom = new StyleLength(FtPx(6f));
                right.Add(rHdr);

                var momTopRow = MakeFtRow();
                float faceSz = is720 ? Mathf.Max(FtPx(64f), minFs * 3.6f) : FtPx(64f);
                BuildFtFace(faceSz, fs18, out _ftMomFaceBox, out _ftMomFace, out _ftMomInit);
                momTopRow.Add(_ftMomFaceBox);

                var momCol = MakeFtCol();
                momCol.style.flexGrow = momCol.style.flexShrink = new StyleFloat(1f);
                momCol.style.minWidth = new StyleLength(0f);
                momCol.style.marginLeft = new StyleLength(FtPx(12f));

                var momNmRow = MakeFtRow();
                _ftMomName = GoalLabel("", fs18, fgMain, bold: true);
                _ftMomName.style.flexShrink = new StyleFloat(1f);
                AllowWrap(_ftMomName);
                _ftMomVal = GoalLabel("", fs16, Set51.Ink, bold: true);
                _ftMomVal.style.marginLeft = new StyleLength(FtPx(6f));
                _ftMomVal.style.flexShrink = new StyleFloat(0f);
                _ftMomVal.style.backgroundColor = new StyleColor(Set51.Mint);
                Round(_ftMomVal, FtPx(4f));
                Pad(_ftMomVal, FtPx(7f), FtPx(2f));
                momNmRow.Add(_ftMomName);
                momNmRow.Add(_ftMomVal);

                _ftMomLine = GoalLabel("", fs125, fgDim, bold: false);
                _ftMomLine.style.marginTop = new StyleLength(FtPx(3.5f));
                _ftMomSeaLbl = GoalLabel("", fs12, fgMain, bold: false);
                _ftMomSeaLbl.enableRichText = true;
                _ftMomSeaLbl.style.marginTop = new StyleLength(FtPx(2.5f));
                momCol.Add(momNmRow);
                momCol.Add(_ftMomLine);
                momCol.Add(_ftMomSeaLbl);
                momTopRow.Add(momCol);
                right.Add(momTopRow);

                _ftMomWaitLbl = GoalLabel("", fs12, fgDim, bold: false);
                _ftMomWaitLbl.style.marginTop = new StyleLength(FtPx(4f));
                SetFtDisplay(_ftMomWaitLbl, false);
                right.Add(_ftMomWaitLbl);

                _ftTop3Row = MakeFtRow();
                _ftTop3Row.style.marginTop = new StyleLength(FtPx(7f));
                _ftTop3Row.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
                for (int i = 0; i < 2; i++)
                {
                    var chip = _ftTop3Chips[i] = MakeFtRow();
                    chip.style.backgroundColor = new StyleColor(chipBg);
                    chip.style.marginRight = new StyleLength(FtPx(6f));
                    Round(chip, FtPx(4f));
                    Pad(chip, FtPx(7f), FtPx(3f));
                    chip.Add(MakeFtIconImg(_ftTexStar, FtPx(11f), FtPx(11f), 0f, FtPx(4f)));
                    _ftTop3Lbls[i] = GoalLabel("", fs12, fgMain, bold: false);
                    chip.style.maxWidth = new StyleLength(Length.Percent(100f));
                    _ftTop3Lbls[i].style.flexShrink = new StyleFloat(1f);
                    AllowWrap(_ftTop3Lbls[i]);
                    chip.Add(_ftTop3Lbls[i]);
                    _ftTop3Row.Add(chip);
                }
                _ftTop3Row.Add(_ftTop3Tail = GoalLabel("오늘의 3인", fs12, fgDim, bold: false));
                right.Add(_ftTop3Row);
                right.Add(_ftPlayersSep = MakeFtHairlineSep(FtPx(7f), hairline));
            }

            // 3b. '최근 전적' section (header left + gold streak right, 5 form chips below)
            var fHdrRow = MakeFtRow();
            var fHdr = _ftFormHeader = GoalLabel("최근 전적", fs10, fgKey, bold: true);
            Try(() => fHdr.style.letterSpacing = new StyleLength(new Length(FtPx(1.5f), LengthUnit.Pixel)));
            var fSp = new VisualElement { pickingMode = PickingMode.Ignore };
            fSp.style.flexGrow = new StyleFloat(1f);
            _ftFormTailLbl = GoalLabel("", fs12, accentCol, bold: true);
            _ftFormTailLbl.style.flexShrink = new StyleFloat(0f);
            fHdrRow.Add(fHdr);
            fHdrRow.Add(fSp);
            fHdrRow.Add(_ftFormTailLbl);
            right.Add(fHdrRow);

            _ftFormWaitLbl = GoalLabel("", fs12, fgDim, bold: false);
            _ftFormWaitLbl.style.marginTop = new StyleLength(FtPx(4f));
            SetFtDisplay(_ftFormWaitLbl, false);
            right.Add(_ftFormWaitLbl);

            _ftFormRow = MakeFtRow();
            _ftFormRow.style.marginTop = new StyleLength(FtPx(5.5f));
            float boxSz = is720 ? Mathf.Max(FtPx(22f), minFs * 1.45f) : FtPx(22f);
            for (int i = 0; i < FtFormBoxes; i++)
            {
                var cell = GoalLabel("승", fs12, Set51.Ink, bold: true);
                cell.style.width = cell.style.height = new StyleLength(boxSz);
                if (i < FtFormBoxes - 1) cell.style.marginRight = new StyleLength(FtPx(4f));
                cell.style.flexShrink = new StyleFloat(0f);
                Round(cell, FtPx(4f));
                Try(() => cell.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                _ftFormRow.Add(_ftFormCells[i] = cell);
            }
            right.Add(_ftFormRow);

            // 3c. 'xG / 점유' compact match stat strip (+ shots / on-target line in ftbody)
            if (bodyOnly) right.Add(_ftStatsSep = MakeFtHairlineSep(FtPx(5f), hairline));
            _ftXgPossLbl = GoalLabel("", fs12, fgDim, bold: false);
            _ftXgPossLbl.enableRichText = true;
            Pad(_ftXgPossLbl, FtPx(5f), 0f);
            if (!bodyOnly) _ftXgPossLbl.style.marginTop = new StyleLength(FtPx(7f));
            right.Add(_ftXgPossLbl);

            if (bodyOnly)
            {
                _ftShotsLbl = GoalLabel("", fs12, fgDim, bold: false);
                _ftShotsLbl.enableRichText = true;
                Pad(_ftShotsLbl, FtPx(5f), 0f);
                _ftShotsLbl.style.marginTop = new StyleLength(FtPx(2.5f));
                SetFtDisplay(_ftShotsLbl, false);
                right.Add(_ftShotsLbl);
            }

            mid.Add(left);
            mid.Add(right);
            _ftDeskPane.Add(mid);

            // 4. Bottom '기록' strip (milestone-v1; hidden when none)
            _ftMileRow = MakeFtRow();
            _ftMileRow.style.borderTopWidth = new StyleFloat(1f);
            _ftMileRow.style.borderTopColor = new StyleColor(hairline);
            Pad(_ftMileRow, FtPx(14f), FtPx(bodyOnly ? 5.5f : 6.5f));
            var mileTag = _ftMileTag = GoalLabel("기록", fs11, look.OnAccent, bold: true);
            mileTag.style.marginRight = new StyleLength(FtPx(8f));
            mileTag.style.flexShrink = new StyleFloat(0f);
            Round(mileTag, FtPx(3f));
            Pad(mileTag, FtPx(6f), FtPx(1f));
            _ftMileTitleLbl = GoalLabel("", fs125, fgMain, bold: true);
            _ftMileTitleLbl.style.flexShrink = new StyleFloat(1f);
            AllowWrap(_ftMileTitleLbl);
            _ftMileSubLbl = GoalLabel("", fs125, fgDim, bold: false);
            _ftMileSubLbl.style.marginLeft = new StyleLength(FtPx(6f));
            _ftMileSubLbl.style.flexGrow = _ftMileSubLbl.style.flexShrink = new StyleFloat(1f);
            _ftMileSubLbl.style.minWidth = new StyleLength(0f);
            AllowWrap(_ftMileSubLbl);
            _ftMileRow.Add(mileTag);
            _ftMileRow.Add(_ftMileTitleLbl);
            _ftMileRow.Add(_ftMileSubLbl);
            SetFtDisplay(_ftMileRow, false);
            _ftDeskPane.Add(_ftMileRow);

            // 5. Bottom '다음 경기' footer line
            _ftNextRow = MakeFtRow();
            _ftNextRow.style.borderTopWidth = new StyleFloat(1f);
            _ftNextRow.style.borderTopColor = new StyleColor(hairline);
            Pad(_ftNextRow, FtPx(14f), FtPx(bodyOnly ? 6.5f : 7.5f));
            var nextTag = _ftNextTag = GoalLabel("다음", fs11, look.OnAccent, bold: true);
            nextTag.style.marginRight = new StyleLength(FtPx(8f));
            nextTag.style.flexShrink = new StyleFloat(0f);
            Round(nextTag, FtPx(3f));
            Pad(nextTag, FtPx(6f), FtPx(1f));
            _ftNextLeftLbl = GoalLabel("", fs13, fgMain, bold: true);
            _ftNextLeftLbl.style.flexGrow = _ftNextLeftLbl.style.flexShrink = new StyleFloat(1f);
            _ftNextLeftLbl.style.minWidth = new StyleLength(0f);
            _ftNextRightLbl = GoalLabel("", fs13, fgDim, bold: false);
            _ftNextRightLbl.style.marginLeft = new StyleLength(FtPx(8f));
            _ftNextRightLbl.style.flexShrink = new StyleFloat(0f);
            _ftNextRow.Add(nextTag);
            _ftNextRow.Add(_ftNextLeftLbl);
            _ftNextRow.Add(_ftNextRightLbl);
            _ftDeskPane.Add(_ftNextRow);

            _ftBody.Add(_ftDeskPane);
            _ftBody.Add(_ftPassPane);
            _ftSurface.Add(_ftBody);
            _ftCard.Add(_ftSurface);

            // Attach mover drag + hover fold/close controls cleanly over top-right corner without adding a second header band
            if (!_moveBroken)
            {
                _ftHadCustomPos = _mvFt.HasSavedCustomPos();
                _mvFt.Folded = false;
                float defY1080 = topPanel * InFmTextK();
                _mvFt.AttachHeader(this, dragAnchor, _ftHolder, _ftCard, look, false, CentreX(cardW), defY1080, cardW, ApplyFtFoldState);
                float btnSz = Mathf.Max(20f, 17f / PpPanelScale());
                var floatBtns = new List<Button>(3);
                for (int ci = 0; ci < dragAnchor.childCount; ci++)
                {
                    var control = dragAnchor.ElementAt(ci)?.TryCast<Button>();
                    if (control != null) floatBtns.Add(control);
                }
                for (int bi = 0; bi < floatBtns.Count; bi++)
                {
                    var hb = floatBtns[bi];
                    _ftCard.Add(hb);
                    hb.style.position = new StyleEnum<Position>(Position.Absolute);
                    hb.style.top = new StyleLength(FtPx(4f));
                    hb.style.marginLeft = new StyleLength(0f);
                    hb.style.width = hb.style.height = new StyleLength(btnSz);
                    // AttachHeader appends settings, fold and close in that order.
                    hb.style.right = new StyleLength(FtPx(5f) + (floatBtns.Count - 1 - bi) * (btnSz + FtPx(3f)));
                }
            }
            else
            {
                Try(() => _ftCard.Add(_ftClose = BuildFtCloseButton(look)));
            }

            PaintFtLook(look);
            _ftHolder.Add(_ftCard);
            root.Add(_ftHolder);

            _ftCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM ft (lab): built inside FM in {_ftCreateMs:0.0} ms, {how} ({(bodyOnly ? "infm-ftbody-v1" : "infm-ftdesk-v3")}, {cardW:0} panel w, top {topPanel:0}, {(_ftBuiltBody ? _ftHdrDiag : "legacy")}).");
        }

        private static VisualElement MakeFtHairlineSep(float marginV, Color col)
        {
            var s = new VisualElement { pickingMode = PickingMode.Ignore };
            s.style.height = new StyleLength(1f);
            s.style.marginTop = s.style.marginBottom = new StyleLength(marginV);
            s.style.backgroundColor = new StyleColor(col);
            return s;
        }

        private Label FtCell(Color fg, float width, bool rightAlign, float fs)
        {
            var l = GoalLabel("", fs, fg, bold: false);
            if (width > 0) { l.style.width = new StyleLength(width); l.style.flexShrink = new StyleFloat(0f); }
            else { l.style.flexGrow = l.style.flexShrink = new StyleFloat(1f); l.style.minWidth = new StyleLength(0f); }
            if (rightAlign) Try(() => l.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
            return l;
        }

        // merge: older callers (lineup, sub card) pass a look first
        private void BuildFtFace(InFmLook look, float size, out VisualElement box, out VisualElement face, out Label init) => BuildFtFace(size, Mathf.Max(10f, size * 0.36f), out box, out face, out init);
        private void BuildFtFace(float size, float initFs, out VisualElement box, out VisualElement face, out Label init)
        {
            var b = new VisualElement { pickingMode = PickingMode.Ignore };
            b.style.width = b.style.height = new StyleLength(size);
            b.style.flexShrink = new StyleFloat(0f);
            b.style.backgroundColor = new StyleColor(Set51.Cell);
            b.style.borderTopWidth = b.style.borderRightWidth = b.style.borderBottomWidth = b.style.borderLeftWidth = new StyleFloat(FtPx(2f));
            b.style.borderTopColor = b.style.borderRightColor = b.style.borderBottomColor = b.style.borderLeftColor = new StyleColor(Set51.Gold);
            b.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => b.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Round(b, size * 0.5f);
            if (_clip) b.style.overflow = _hidden;

            VisualElement fc;
            try { fc = new Image(); } catch (Exception) { fc = new VisualElement(); }
            fc.pickingMode = PickingMode.Ignore;
            float inner = size - FtPx(4f);
            fc.style.width = fc.style.height = new StyleLength(inner);
            fc.style.display = DisplayStyle.None;
            Round(fc, inner * 0.5f);

            var lbl = GoalLabel("", initFs, Set51.Text, bold: true);
            Try(() => lbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            b.Add(fc);
            b.Add(lbl);
            box = b; face = fc; init = lbl;
        }

        private Button BuildFtCloseButton(InFmLook look)
        {
            _ftCloseHandler = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(InFmCost.Bind(() => _ftDismissAsk = true));
            var close = new Button { text = "×", pickingMode = PickingMode.Position };
            close.style.position = new StyleEnum<Position>(Position.Absolute);
            close.style.top = new StyleLength(FtPx(4f));
            close.style.right = new StyleLength(FtPx(5f));
            close.style.fontSize = new StyleLength(Mathf.Max(16f, 12f / PpPanelScale()));
            close.style.color = new StyleColor(look.Light ? new Color(0.1f, 0.1f, 0.12f, 1f) : Color.white);
            close.style.backgroundColor = new StyleColor(look.Light ? new Color(1f, 1f, 1f, 0.96f) : Set51.Head);
            close.style.width = close.style.height = new StyleLength(22f);
            close.style.paddingLeft = close.style.paddingRight = close.style.paddingTop = close.style.paddingBottom = new StyleLength(0f);
            close.style.borderTopWidth = close.style.borderBottomWidth = close.style.borderLeftWidth = close.style.borderRightWidth = new StyleFloat(1f);
            close.style.borderTopColor = close.style.borderBottomColor = close.style.borderLeftColor = close.style.borderRightColor = new StyleColor(Set51.Gold);
            Try(() => close.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            Round(close, 4f);
            if (_haveFont) Try(() => close.style.unityFontDefinition = new StyleFontDefinition(_font));
            close.add_clicked(_ftCloseHandler);
            _ftHot = false;
            var enter = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(InFmCost.Bind<PointerEnterEvent>(_ => _ftHot = true));
            var leave = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(InFmCost.Bind<PointerLeaveEvent>(_ => _ftHot = false));
            close.RegisterCallback(enter, TrickleDown.NoTrickleDown);
            close.RegisterCallback(leave, TrickleDown.NoTrickleDown);
            _ftHover.Add(enter); _ftHover.Add(leave);
            return close;
        }

        private static VisualElement MakeFtRow()
        {
            var r = new VisualElement { pickingMode = PickingMode.Ignore };
            r.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            r.style.alignItems = new StyleEnum<Align>(Align.Center);
            return r;
        }

        private static VisualElement MakeFtCol()
        {
            var c = new VisualElement { pickingMode = PickingMode.Ignore };
            c.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            return c;
        }

        private void AllowWrap(Label l)
        {
            if (l != null && _wrap) Try(() => l.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal));
        }

        // Preserved for ReportPanel.InFmRecap.cs
        private static VisualElement MakeFtSep(InFmLook look)
        {
            var s = new VisualElement { pickingMode = PickingMode.Ignore };
            s.style.height = new StyleLength(1f);
            s.style.marginTop = s.style.marginBottom = new StyleLength(8f);
            s.style.backgroundColor = new StyleColor(look.Divider);
            return s;
        }

        private static void SetFtDisplay(VisualElement el, bool show)
        {
            if (el == null) return;
            var want = show ? DisplayStyle.Flex : DisplayStyle.None;
            if (el.style.display != want) el.style.display = new StyleEnum<DisplayStyle>(want);
        }

        private void SetFtText(Label label, string value)
        {
            if (label == null) return;
            value ??= "";
            if (_ftCache.TryGetValue(label, out var had) && had == value) return;
            _ftCache[label] = value;
            label.text = NoEmoji(value);
            _ftUpdates++;
        }

        private void SetFtRichText(Label label, string value)
        {
            if (label == null) return;
            value ??= "";
            if (_ftCache.TryGetValue(label, out var had) && had == value) return;
            _ftCache[label] = value;
            label.text = NoEmoji(value);
            _ftUpdates++;
        }

        private void DismissInFmFt()
        {
            _ftActive = false;
            _ftHot = _ftLmbWasDown = _ftDismissAsk = false;
            _mvFt.ClearHot();
            SetFtDisplay(_ftCard, false);
            ReleaseHeldScorerFaces();
        }

        private void ReleaseFtCrestTextures()
        {
            for (int i = 0; i < _ftCrestOwned.Count; i++)
                try { if (_ftCrestOwned[i] != null) UnityEngine.Object.Destroy(_ftCrestOwned[i]); } catch (Exception) { }
            _ftCrestOwned.Clear();
            _ftFaces.Clear();
            _ftHomeCrestTex = _ftAwayCrestTex = null;
            _ftCrestKey = null;
        }

        private void HideInFmFt(string why)
        {
            bool had = _ftObject != null;
            _ftActive = false;
            ReleaseHeldScorerFaces();
            ReleaseFtCrestTextures();
            try { if (_ftHdrGradTex != null) UnityEngine.Object.Destroy(_ftHdrGradTex); } catch (Exception) { }
            _ftHdrGradTex = null;
            _ftHdrGradKey = new Color(-1f, -1f, -1f, -1f);
            try { if (_ftObject != null) UnityEngine.Object.Destroy(_ftObject); } catch (Exception) { }
            try { if (_ftSettings != null) UnityEngine.Object.Destroy(_ftSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM ft (lab): removed (" + why + ").");
            _mvFt.Detach();
            _ftObject = null; _ftSettings = null;
            _ftHolder = _ftCard = _ftShadow = _ftSurface = _ftDragZone = _ftHead = _ftHeadGoldLine = _ftBody = _ftGoalsRow = _ftTabRow = _ftDeskPane = _ftPassPane = null;
            _ftSubLeft = _ftSubRight = null;
            _ftGroundMark = _ftGroundGrid = null;
            _ftGroundReady = false;
            Array.Clear(_ftGroundNum, 0, _ftGroundNum.Length);
            Array.Clear(_ftGroundH, 0, _ftGroundH.Length);
            Array.Clear(_ftGroundA, 0, _ftGroundA.Length);
            _ftLeft = _ftRight = _ftPlayersSep = _ftStatsSep = _ftRule = null;
            _ftStamp = _ftSummaryScore = _ftPlayersHeader = _ftFormHeader = _ftTop3Tail = _ftMileTag = _ftNextTag = null;
            _ftHomeCrestBox = _ftHomeCrestImg = _ftAwayCrestBox = _ftAwayCrestImg = null;
            _ftHomeCrestIni = _ftAwayCrestIni = null;
            _ftHomeGoalWrap = _ftHomeBallIcon = _ftHomeRedWrap = _ftHomeRedCard = null;
            _ftAwayGoalWrap = _ftAwayBallIcon = _ftAwayRedWrap = _ftAwayRedCard = null;
            _ftHomeGoalsLbl = _ftHomeRedsLbl = _ftSubCenterLbl = _ftAwayGoalsLbl = _ftAwayRedsLbl = null;
            _ftTabsWired = false; _ftPassKey = null; _ftPitchResize = null; _ftTabKeep.Clear();
            _ftTblSec = _ftLeftSep = _ftOthSec = _ftMomFaceBox = _ftMomFace = _ftTop3Row = _ftFormRow = _ftMileRow = _ftNextRow = null;
            _ftLeftMetaWrap = _ftLeftMetaArrImg = _ftLeftMetaTriImg = null;
            _ftHomeLbl = _ftHsLbl = _ftDashLbl = _ftAsLbl = _ftAwayLbl = _ftPkLbl = null;
            _ftTabDeskLbl = _ftTabPassLbl = _ftLeftTitle = _ftLeftMetaPre = _ftLeftMetaPost = _ftLeftMetaDelta = _ftOthEmptyLbl = _ftOthHdr = null;
            _ftMomName = _ftMomVal = _ftMomLine = _ftMomSeaLbl = _ftMomInit = _ftMomWaitLbl = _ftXgPossLbl = _ftShotsLbl = null;
            _ftFormWaitLbl = _ftFormTailLbl = _ftMileTitleLbl = _ftMileSubLbl = _ftNextLeftLbl = _ftNextRightLbl = null;
            Array.Clear(_ftTop3Chips, 0, _ftTop3Chips.Length);
            Array.Clear(_ftTop3Lbls, 0, _ftTop3Lbls.Length);
            Array.Clear(_ftFormCells, 0, _ftFormCells.Length);
            Array.Clear(_ftOthRows, 0, _ftOthRows.Length);
            Array.Clear(_ftOthHome, 0, _ftOthHome.Length);
            Array.Clear(_ftOthScore, 0, _ftOthScore.Length);
            Array.Clear(_ftOthAway, 0, _ftOthAway.Length);
            Array.Clear(_ftOthPk, 0, _ftOthPk.Length);
            Array.Clear(_ftTblRowEls, 0, _ftTblRowEls.Length);
            Array.Clear(_ftTblDeltaWrap, 0, _ftTblDeltaWrap.Length);
            Array.Clear(_ftTblDeltaTri, 0, _ftTblDeltaTri.Length);
            Array.Clear(_ftTblPos, 0, _ftTblPos.Length);
            Array.Clear(_ftTblTeam, 0, _ftTblTeam.Length);
            Array.Clear(_ftTblDelta, 0, _ftTblDelta.Length);
            Array.Clear(_ftTblGd, 0, _ftTblGd.Length);
            Array.Clear(_ftTblPts, 0, _ftTblPts.Length);
            _ftCache.Clear(); _ftHdrQueue.Clear(); _ftFaceLoads.Clear(); _ftQueuedFace = null;
            _ftHdrMeasured = _ftHdrRetried = _ftHadCustomPos = false; _ftHdrDiag = null;
            _ftClose = null; _ftCloseHandler = null; _ftHover.Clear();
            _ftHot = _ftLmbWasDown = _ftDismissAsk = false;
        }

        private void LogInFmFtMinute(DateTime now)
        {
            if (_ftLogAt == DateTime.MinValue) { _ftLogAt = now; return; }
            if ((now - _ftLogAt).TotalSeconds < 60) return;
            if (_ftOn && _ftFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM ftdesk (lab) last minute: frames {_ftFrames}, shown {_ftShownFrames}, text updates {_ftUpdates}, " +
                    $"our work avg {_ftTicks * 1e6 / f / _ftFrames:0.0} µs/frame, worst {_ftTicksMax * 1000.0 / f:0.00} ms, build {(_ftCreateMs < 0 ? "-" : _ftCreateMs.ToString("0.0"))} ms.");
            }
            _ftLogAt = now;
            _ftTicks = _ftTicksMax = _ftFrames = _ftUpdates = _ftShownFrames = 0;
        }
    }
}
