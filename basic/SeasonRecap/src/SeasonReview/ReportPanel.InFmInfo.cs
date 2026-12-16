using System;
using System.Diagnostics;
using System.Globalization;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-info-v1 (LAB, default OFF): rotating match numbers (Look B broadcast stats matched 1:1 to <c>mock/caprec.html</c> <c>.iB</c>)
    /// and 5-row live league table card drawn inside FM27.
    /// Enabled via <c>[Lab] InFmInfo</c> or the word <c>info</c> in <c>BepInEx\config\yagobi-infm.txt</c>.
    /// Rotates every 8 s with a 0.25 s opacity cross-fade; updates data at most once per second; no win-probability page.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const float InfoCardW = 240f, InfoMiniW = 216f;
        private bool _infoMini, _infoBuiltLookB;
        private static bool WantInfoLookB() => !InFmCfg.HasJson || !string.Equals(InFmCfg.GetStr("info", "look", "b"), "old", StringComparison.OrdinalIgnoreCase);

        private static float IbPx(float px1080) => px1080 / InFmTextK();
        private static float IbFs(float px1080, bool is720, float minFs) =>
            is720 ? Mathf.Max(px1080 / InFmTextK(), minFs) : (px1080 / InFmTextK());

        // infm-statsb-v2 (54 mockmatch): broadcast stats B width = 250 actual px at 1080p (InFmTextK 0.8 -> 312.5 panel units).
        private static float InfoLookBW => PpPanelScale() < 0.74f
            ? Mathf.Max(IbPx(250f), (12f / PpPanelScale()) * 17.5f)
            : IbPx(250f);

        private float InfoW => _infoBuiltLookB ? InfoLookBW
            : (_infoMini ? Mathf.Max(InfoMiniW, (12f / PpPanelScale()) * 14.4f) : Mathf.Max(InfoCardW, (12f / PpPanelScale()) * 15.6f));
        private float InfoBarMaxNow => _infoMini ? Mathf.Max(76f, (InfoW - 24f) * 0.5f) : Mathf.Max(98f, (InfoW - 28f) * 0.5f);
        private const float InfoWidth = 330f,   // shared frame constant for InFmFlow.cs compatibility
                              InfoRowHeight = 22f, InfoTopY = 106f, InfoBelowBarY = 150f, InfoBottomY = 144f, InfoSideX = 24f, InfoBarMax = 128f;
        private const double InfoRotateSeconds = 8.0, InfoFadeSeconds = 0.25;
        private const int InfoMaxStats = 6, InfoTableRows = 5;

        private GameObject _infoObject;
        private PanelSettings _infoSettings;
        private Label _infoVs; private string _infoVsCache; private float _infoVsFs, _infoVsScFs;
        private VisualElement _infoHolder, _infoCard, _infoTopBand, _infoFooterRow, _infoPagePill, _infoPagePillTbl, _infoHomeMark, _infoAwayMark, _infoStatsPage, _infoTablePage;
        private Label _infoHeaderTitle, _infoHeaderPage, _infoHeaderPageTbl, _infoFoldLbl, _infoHomeClub, _infoAwayClub;
        private bool _infoBuiltThin, _infoBuilt720;
        private string _infoMinDisp = "";
        private readonly int[] _infoLookBOrder = new int[InfoMaxStats];

        private readonly VisualElement[] _infoStatRows = new VisualElement[InfoMaxStats], _infoBarH = new VisualElement[InfoMaxStats], _infoBarA = new VisualElement[InfoMaxStats];
        private readonly Label[] _infoStatH = new Label[InfoMaxStats], _infoStatK = new Label[InfoMaxStats], _infoStatA = new Label[InfoMaxStats];
        private readonly string[] _infoStatHCache = new string[InfoMaxStats], _infoStatKCache = new string[InfoMaxStats], _infoStatACache = new string[InfoMaxStats];
        private readonly VisualElement[] _infoBarTracks = new VisualElement[InfoMaxStats];
        private readonly bool[] _infoComparable = new bool[InfoMaxStats];
        private readonly float[] _infoBarHWidth = new float[InfoMaxStats], _infoBarAWidth = new float[InfoMaxStats];
        private readonly byte[] _infoStatHTone = new byte[InfoMaxStats], _infoStatATone = new byte[InfoMaxStats];
        private readonly Color[] _infoBarHCol = new Color[InfoMaxStats], _infoBarACol = new Color[InfoMaxStats];

        private readonly VisualElement[] _infoTblRows = new VisualElement[InfoTableRows];
        private readonly Label[] _infoTblPos = new Label[InfoTableRows], _infoTblArr = new Label[InfoTableRows], _infoTblTeam = new Label[InfoTableRows];
        private readonly Label[] _infoTblPl = new Label[InfoTableRows], _infoTblGd = new Label[InfoTableRows], _infoTblPts = new Label[InfoTableRows];
        private readonly string[] _infoTblPosCache = new string[InfoTableRows], _infoTblArrCache = new string[InfoTableRows], _infoTblTeamCache = new string[InfoTableRows];
        private readonly string[] _infoTblPlCache = new string[InfoTableRows], _infoTblGdCache = new string[InfoTableRows], _infoTblPtsCache = new string[InfoTableRows];
        private readonly byte[] _infoTblMineState = new byte[InfoTableRows];
        private readonly sbyte[] _infoTblArrTone = new sbyte[InfoTableRows];

        private readonly LiveMatch.StatSnap[] _infoStatBuf = new LiveMatch.StatSnap[InfoMaxStats];
        private readonly LiveMatch.TableRowSnap[] _infoTblBuf = new LiveMatch.TableRowSnap[InfoTableRows];

        private bool _infoBroken, _infoVisible, _infoHasStats, _infoHasTable, _infoBelowBar, _infoTeamsMineSet, _infoTeamsMineHome;
        private int _infoPage, _infoShownPage = -1, _infoErrCount;
        private float _infoLastOpacity = -1f;
        private string _infoBuiltPlace, _infoHomeRaw, _infoAwayRaw, _infoHomeClubCache, _infoAwayClubCache, _infoHeaderTitleCache, _infoHeaderPageCache, _infoErrMatch;
        private Color _infoAppliedEdge;
        private DateTime _infoNextData = DateTime.MinValue, _infoPageAt = DateTime.MinValue, _infoFadeAt = DateTime.MinValue, _infoLogAt = DateTime.MinValue, _infoRetryAt = DateTime.MinValue;

        private long _infoTicks, _infoTicksMax, _infoFrames, _infoUpdates, _infoShownFrames;
        private double _infoCreateMs = -1;

        internal static float ThinBtnClearRight() => 2f * Mathf.Max(24f, 20f / PpPanelScale()) + 10f;
        internal static float ThinBtnClearHeight() => Mathf.Max(26f, 20f / PpPanelScale() + 4f);

        // info-name-v2 (jacob 20:35 '정보이상한거': '셰필드 유... 0 – 0 브래드포드...'): drop the common club suffix so both names fit the 250 px box.
        private static readonly string[][] InfoClubSuffix = {
            new[] { " 유나이티드", " U" }, new[] { " United", " Utd" }, new[] { " 시티", "" }, new[] { " City", "" }, new[] { " 타운", "" }, new[] { " Town", "" },
            new[] { " 로버스", "" }, new[] { " Rovers", "" }, new[] { " 애슬레틱", "" }, new[] { " Athletic", "" }, new[] { " 앨비언", "" }, new[] { " Albion", "" },
            new[] { " 카운티", "" }, new[] { " County", "" }, new[] { " 원더러스", "" }, new[] { " Wanderers", "" }, new[] { " 호트스퍼", "" }, new[] { " Hotspur", "" }, new[] { " FC", "" } };
        private static string InfoClub(string club)
        {
            if (string.IsNullOrWhiteSpace(club)) return "?";
            string c = club.Trim();
            foreach (var sf in InfoClubSuffix)
                if (c.Length > sf[0].Length + 1 && c.EndsWith(sf[0], StringComparison.Ordinal)) { c = c.Substring(0, c.Length - sf[0].Length) + sf[1]; break; }
            return c.Length <= 8 ? c : c.Substring(0, 7) + "…";
        }

        // Button identity is needed before the 1 Hz data refresh. Keep its page-reset state separate.
        private string _infoKeyHome, _infoKeyAway, _infoKeyValue;
        private Action _infoCloseAction, _infoBuildBelow, _infoBuildTop;

        private void TickInFmInfo()
        {
            var now = DateTime.UtcNow;
            if (!_infoOn) { if (_infoObject != null) HideInFmInfo("off"); return; }
            if (!CanRunInFmPiece("info", now, ref _infoBroken, ref _infoErrMatch, ref _infoErrCount, ref _infoRetryAt)) return;

            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _infoFrames++;
                var card = LiveMatch.CardNow;
                if (card == null)
                {
                    if (_infoObject != null) HideInFmInfo("no live match");
                    _infoHomeRaw = _infoAwayRaw = null;
                    _infoKeyHome = _infoKeyAway = _infoKeyValue = null;
                    return;
                }

                var raw = card.Value;
                if (_open || IsHalfTimePeriod(raw.Period) || IsFullTimePeriod(raw.Period))
                {
                    SetInfoVisible(false);
                    return;
                }
                if (InFmPushStore.WebChatOn) { SetInfoVisible(false); return; }   // chat-one-v1: the web chat's stat strip already shows these numbers
                if (InfoButtonsTick(OverlayMatchKey)) { SetInfoVisible(false); return; }   // info-btn-v1: × = gone for this match

                bool mvInfoOn = (_moveOn || _uiThin) && !_moveBroken;
                string infoMk = OverlayMatchKey;
                if (mvInfoOn && _mvInfo.IsClosed(infoMk)) { SetInfoVisible(false); return; }
                bool popupSharing = !(mvInfoOn && _mvInfo.HasCustomPos) && ((IsInFmGoalShowing && _igPlace == _infoPlace)
                    || (IsInFmScorerShowing && _scorerPlace == _infoPlace));
                if (popupSharing) { SetInfoVisible(false); return; }
                if (_pkVisible && _infoPlace == "tc" && !_mvPk.HasCustomPos) { SetInfoVisible(false); return; }

                bool belowBar = BarShown && _barPlace == _infoPlace && _infoPlace != "bl";
                bool wantLookB = WantInfoLookB();
                bool want720 = PpPanelScale() < 0.74f;
                if (_infoObject == null || _infoBuiltPlace != _infoPlace || _infoBuiltLookB != wantLookB || _infoBuiltThin != (_uiThin && !_moveBroken) || _infoBuilt720 != want720)
                {
                    if (_infoObject != null) HideInFmInfo("place changed");
                    Action build = belowBar
                        ? (_infoBuildBelow ??= () => BuildInFmInfo(true))
                        : (_infoBuildTop ??= () => BuildInFmInfo(false));
                    EnqueueBuild("info", build, true); return;   // buildspike-v1
                }
                else if (belowBar != _infoBelowBar && (!(_moveOn && _mvInfo.HasCustomPos) || (belowBar && InfoTopUnderBar())))
                {
                    _infoBelowBar = belowBar;
                    _infoHolder.style.top = new StyleLength(belowBar ? InfoBelowBarY : InfoTopY);
                }

                var c = HoldForSpoiler(now, raw);
                bool spoilerHeld = InFmStatsHeld;

                if (now >= _infoNextData && InFmTimeLeft())
                {
                    _infoNextData = now.AddMilliseconds(1000);
                    RefreshInFmInfoData(now, c, spoilerHeld);
                }

                if (!_infoHasStats && !_infoHasTable) { SetInfoVisible(false); return; }
                if (ShouldShowInFmNote(now, inPlay: true)) { SetInfoVisible(false); return; }
                if (!_infoVisible) _infoPageAt = _infoFadeAt = now;

                StepInFmInfoRotation(now);
                SetInfoVisible(true);
                if (mvInfoOn) _mvInfo.Tick(this, infoMk, _infoVisible, _infoCloseAction ??= () => SetInfoVisible(false));
                AnimateInFmInfoFade(now);
                _infoShownFrames++;
            }
            catch (Exception e)
            {
                OnInFmPieceError("info", e, now, ref _infoBroken, ref _infoErrMatch, ref _infoErrCount, ref _infoRetryAt);
                HideInFmInfo("error");
            }
            finally
            {
                try
                {
                    long spent = Stopwatch.GetTimestamp() - t0;
                    if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.Info, spent);
                    _infoTicks += spent;
                    if (spent > _infoTicksMax) _infoTicksMax = spent;
                    LogInFmInfoMinute(now);
                }
                catch (Exception) { }
            }
        }

        private void RefreshInFmInfoData(DateTime now,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c,
            bool spoilerHeld)
        {
            if (c.Home != _infoHomeRaw || c.Away != _infoAwayRaw)
            {
                _infoHomeRaw = c.Home;
                _infoAwayRaw = c.Away;
                _infoPage = 0;
                _infoShownPage = -1;
                _infoPageAt = now;
                _infoHasStats = _infoHasTable = false;
            }

            var look = _infoBuiltLookB ? ResolveInfoLookB() : TopPartLook;
            var edge = look.ResolveClubEdge(TryGetOurClubColor());
            if (edge != _infoAppliedEdge)
            {
                _infoAppliedEdge = edge; _infoTeamsMineSet = false; _infoCard.style.borderLeftColor = new StyleColor(edge);
                if (_infoTopBand != null) _infoTopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.35f));
                for (int i = 0; i < InfoTableRows; i++) _infoTblMineState[i] = 0;
            }
            if (_infoBuiltLookB)
            {
                string nextMin = FormatMinute(c.Min);
                if (nextMin != _infoMinDisp) { _infoMinDisp = nextMin; UpdateInfoLookBFooterTitle(_infoShownPage >= 0 ? _infoShownPage : _infoPage); }
            }
            // Clock and controls remain live. Never sample comparison bars, table or
            // either look's score text while the current detail is not public.
            if (spoilerHeld) return;
            int statCount = LiveMatch.CopyMatchStats(_infoStatBuf);
            _infoHasStats = statCount > 0;
            Color homeBarCol = c.MineHome ? edge : look.OpponentEdge;
            Color awayBarCol = c.MineHome ? look.OpponentEdge : edge;

            // caprec.html .iB .hd: 3-letter club codes ('BRA 2–1 IPS') in Look B; ShortClub in legacy look.
            SetInfoText(_infoHomeClub, ref _infoHomeClubCache, _infoBuiltLookB ? Short3Club(c.Home) : InfoClub(c.Home));
            SetInfoText(_infoAwayClub, ref _infoAwayClubCache, _infoBuiltLookB ? Short3Club(c.Away) : InfoClub(c.Away));
            {
                bool sc = !string.IsNullOrWhiteSpace(c.Hs) && !string.IsNullOrWhiteSpace(c.As);
                string mid = _infoBuiltLookB
                    ? (sc ? c.Hs.Trim() + "–" + c.As.Trim() : "·")
                    : (sc ? c.Hs.Trim() + " - " + c.As.Trim() : (_infoMini ? "·" : "VS"));
                if (_infoBuiltLookB && sc) mid = c.Hs.Trim() + " – " + c.As.Trim();
                if (_infoVs != null && mid != _infoVsCache)
                {
                    _infoVsCache = mid; _infoVs.text = mid;
                    _infoVs.style.color = new StyleColor(sc ? (_infoBuiltLookB && !look.Light ? Pc(237, 237, 237) : look.Text) : look.Dim);
                    _infoVs.style.fontSize = new StyleLength(sc ? _infoVsScFs : _infoVsFs);
                }
            }
            if (!_infoTeamsMineSet || _infoTeamsMineHome != c.MineHome)
            {
                _infoTeamsMineSet = true; _infoTeamsMineHome = c.MineHome;
                if (_infoHomeMark != null) _infoHomeMark.style.backgroundColor = new StyleColor(homeBarCol);
                if (_infoAwayMark != null) _infoAwayMark.style.backgroundColor = new StyleColor(awayBarCol);
                if (_infoBuiltLookB)
                {
                    // caprec.html .iB .hd: both 3-letter codes are #ededed weight 900
                    Color hdText = look.Light ? look.Text : Pc(237, 237, 237);
                    _infoHomeClub.style.color = new StyleColor(hdText);
                    _infoAwayClub.style.color = new StyleColor(hdText);
                    Try(() => _infoHomeClub.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold));
                    Try(() => _infoAwayClub.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold));
                }
                else
                {
                    _infoHomeClub.style.color = new StyleColor(c.MineHome ? look.Text : look.Dim); _infoAwayClub.style.color = new StyleColor(c.MineHome ? look.Dim : look.Text);
                    Try(() => _infoHomeClub.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(c.MineHome ? FontStyle.Bold : FontStyle.Normal));
                    Try(() => _infoAwayClub.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(c.MineHome ? FontStyle.Normal : FontStyle.Bold));
                }
            }

            if (_infoBuiltLookB)
            {
                RefreshInfoLookBStats(statCount, look);
            }
            else
            {
                for (int i = 0; i < InfoMaxStats; i++)
                {
                    bool show = i < statCount;
                    var want = show ? DisplayStyle.Flex : DisplayStyle.None;
                    if (_infoStatRows[i].style.display != want) _infoStatRows[i].style.display = new StyleEnum<DisplayStyle>(want);
                    if (!show) continue;

                    var s = _infoStatBuf[i];
                    SetInfoText(_infoStatH[i], ref _infoStatHCache[i], StatSide(s, true));
                    SetInfoText(_infoStatK[i], ref _infoStatKCache[i], s.Label);
                    SetInfoText(_infoStatA[i], ref _infoStatACache[i], StatSide(s, false));
                    byte hTone = s.HomeLead ? (byte)2 : (byte)1, aTone = s.AwayLead ? (byte)2 : (byte)1;
                    if (hTone != _infoStatHTone[i]) { _infoStatHTone[i] = hTone; _infoStatH[i].style.color = new StyleColor(hTone == 2 ? look.Accent : look.Text); }
                    if (aTone != _infoStatATone[i]) { _infoStatATone[i] = aTone; _infoStatA[i].style.color = new StyleColor(aTone == 2 ? look.Accent : look.Text); }

                    if (_infoComparable[i] != s.Both)
                    {
                        _infoComparable[i] = s.Both;
                        // Keep row height fixed while hiding both tracks and their fills.
                        _infoBarTracks[i].style.opacity = new StyleFloat(s.Both ? 1f : 0f);
                    }
                    double sum = Math.Max(0.001, s.Home + s.Away);
                    float hw = !s.Both || (s.Home <= 0 && s.Away <= 0) ? 0f : Mathf.Round(Mathf.Clamp01((float)(s.Home / sum)) * InfoBarMaxNow);
                    float aw = !s.Both || (s.Home <= 0 && s.Away <= 0) ? 0f : Mathf.Round(Mathf.Clamp01((float)(s.Away / sum)) * InfoBarMaxNow);
                    if (hw != _infoBarHWidth[i]) { _infoBarHWidth[i] = hw; _infoBarH[i].style.width = new StyleLength(hw); }
                    if (aw != _infoBarAWidth[i]) { _infoBarAWidth[i] = aw; _infoBarA[i].style.width = new StyleLength(aw); }
                    if (_infoBarHCol[i] != homeBarCol) { _infoBarHCol[i] = homeBarCol; _infoBarH[i].style.backgroundColor = new StyleColor(homeBarCol); }
                    if (_infoBarACol[i] != awayBarCol) { _infoBarACol[i] = awayBarCol; _infoBarA[i].style.backgroundColor = new StyleColor(awayBarCol); }
                }
            }

            int tblCount = (!InFmCfg.HasJson || InFmCfg.GetBool("info", "table", true)) ? LiveMatch.CopyLiveTableWindow(_infoTblBuf) : 0;
            _infoHasTable = tblCount > 0;
            Color mineBg = new Color(edge.r, edge.g, edge.b, 0.20f);
            Color clearBg = new Color(0f, 0f, 0f, 0f);
            Color upCol = new Color(0.373f, 0.878f, 0.561f, 1f);

            for (int i = 0; i < InfoTableRows; i++)
            {
                bool show = i < tblCount;
                var want = show ? DisplayStyle.Flex : DisplayStyle.None;
                if (_infoTblRows[i].style.display != want) _infoTblRows[i].style.display = new StyleEnum<DisplayStyle>(want);
                if (!show) continue;

                var r = _infoTblBuf[i];
                SetInfoText(_infoTblPos[i], ref _infoTblPosCache[i], r.Pos > 0 ? ScoreText(r.Pos) : "-");
                SetInfoText(_infoTblArr[i], ref _infoTblArrCache[i], r.Arrow > 0 ? "▲" : r.Arrow < 0 ? "▼" : "");
                sbyte arrTone = (sbyte)(r.Arrow > 0 ? 1 : r.Arrow < 0 ? -1 : 0);
                if (arrTone != _infoTblArrTone[i]) { _infoTblArrTone[i] = arrTone; _infoTblArr[i].style.color = new StyleColor(arrTone > 0 ? upCol : arrTone < 0 ? look.CancelEdge : look.Dim); }
                SetInfoText(_infoTblTeam[i], ref _infoTblTeamCache[i], ShortClub(r.Team));
                SetInfoText(_infoTblPl[i], ref _infoTblPlCache[i], ScoreText(r.Played));
                SetInfoText(_infoTblGd[i], ref _infoTblGdCache[i], r.Gd > 0 ? "+" + ScoreText(r.Gd) : r.Gd < 0 ? "-" + ScoreText(-r.Gd) : "0");
                SetInfoText(_infoTblPts[i], ref _infoTblPtsCache[i], ScoreText(r.Points));

                byte mineState = r.Mine ? (byte)2 : (byte)1;
                if (_infoTblMineState[i] != mineState)
                {
                    _infoTblMineState[i] = mineState;
                    bool webRow = _weblookOn || _infoBuiltLookB;
                    _infoTblRows[i].style.backgroundColor = new StyleColor(r.Mine ? (webRow ? new Color(0.949f, 0.694f, 0.204f, 0.14f) : mineBg) : (!webRow && i % 2 == 1 ? new Color(1f, 1f, 1f, 0.03f) : clearBg));
                    if (webRow) { _infoTblRows[i].style.borderLeftWidth = new StyleFloat(r.Mine ? IbPx(3f) : 0f); _infoTblRows[i].style.borderLeftColor = new StyleColor(look.Accent); }
                    _infoTblTeam[i].style.color = new StyleColor(r.Mine ? look.Accent : look.Text);
                    _infoTblPts[i].style.color = new StyleColor(r.Mine ? look.Accent : look.Text);
                    Try(() => _infoTblTeam[i].style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(r.Mine ? FontStyle.Bold : FontStyle.Normal));
                }
            }
        }

        private void StepInFmInfoRotation(DateTime now)
        {
            int target = _infoPage;
            if (_infoHasStats && _infoHasTable)
            {
                if ((now - _infoPageAt).TotalSeconds >= (InFmCfg.HasJson ? Math.Clamp(InFmCfg.GetInt("info", "rot", 8), 5, 30) : InfoRotateSeconds))
                {
                    target = _infoPage == 0 ? 1 : 0;
                    _infoPage = target;
                    _infoPageAt = _infoFadeAt = now;
                }
            }
            else
            {
                _infoPage = target = _infoHasStats ? 0 : 1;
            }

            bool folded = ((_moveOn || _uiThin) && !_moveBroken) && _mvInfo.Folded;
            if (target != _infoShownPage)
            {
                _infoShownPage = target;
                _infoStatsPage.style.display = new StyleEnum<DisplayStyle>(!folded && target == 0 ? DisplayStyle.Flex : DisplayStyle.None);
                _infoTablePage.style.display = new StyleEnum<DisplayStyle>(!folded && target == 1 ? DisplayStyle.Flex : DisplayStyle.None);
                if (_infoBuiltLookB)
                {
                    UpdateInfoLookBFooterTitle(target);
                }
                else
                {
                    string ttl = target == 0 ? "경기 기록" : "실시간 순위";
                    if (_infoHeaderTitle != null) SetInfoText(_infoHeaderTitle, ref _infoHeaderTitleCache, ttl);
                    if (_infoFoldLbl != null && _infoFoldLbl.text != ttl) _infoFoldLbl.text = ttl;
                }
                _infoLastOpacity = -1f;
            }
            string pgTxt = _infoBuiltLookB ? "" : (_infoHasStats && _infoHasTable ? (_infoMini ? (target == 0 ? "1/2" : "2/2") : (target == 0 ? "1 / 2" : "2 / 2")) : "");
            if (_infoHeaderPage != null) SetInfoText(_infoHeaderPage, ref _infoHeaderPageCache, pgTxt);
            if (_infoHeaderPageTbl != null && _infoHeaderPageTbl.text != pgTxt) _infoHeaderPageTbl.text = pgTxt;
            var pgDisp = !folded && pgTxt.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
            if (_infoPagePill != null && _infoPagePill.style.display != pgDisp) _infoPagePill.style.display = new StyleEnum<DisplayStyle>(pgDisp);
            if (_infoPagePillTbl != null && _infoPagePillTbl.style.display != pgDisp) _infoPagePillTbl.style.display = new StyleEnum<DisplayStyle>(pgDisp);
        }

        private void AnimateInFmInfoFade(DateTime now)
        {
            if (_infoFadeAt == DateTime.MinValue)
            {
                if (_infoLastOpacity != 1f) { _infoLastOpacity = 1f; _infoCard.style.opacity = new StyleFloat(1f); }
                return;
            }
            double age = (now - _infoFadeAt).TotalSeconds;
            float a = age >= InfoFadeSeconds ? 1f : Mathf.Clamp01(0.25f + 0.75f * (float)(age / InfoFadeSeconds));
            if (a >= 1f) _infoFadeAt = DateTime.MinValue;
            float q = a >= 1f ? 1f : Mathf.Round(a * 16f) / 16f;
            if (q != _infoLastOpacity) { _infoLastOpacity = q; _infoCard.style.opacity = new StyleFloat(q); }
        }

        private bool InfoTopUnderBar() {
            try { var t = _infoHolder?.style.top; if (t == null || t.Value.keyword != StyleKeyword.Undefined) return false; float y = t.Value.value.value; return y < InfoBelowBarY - 4f && y > BarTopY - 40f; }
            catch (Exception) { return false; }
        }

        private void BuildInFmInfo(bool belowBar)
        {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFmInfo", 2.02f, out var own);
            _infoObject = host;
            _infoSettings = own;
            _infoBuiltPlace = _infoPlace;
            _infoBelowBar = belowBar;
            _infoBuilt720 = PpPanelScale() < 0.74f;
            root.pickingMode = PickingMode.Ignore;

            _infoBuiltLookB = WantInfoLookB();
            _infoBuiltThin = _uiThin && !_moveBroken;
            var look = _infoBuiltLookB ? ResolveInfoLookB() : TopPartLook;
            _infoHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _infoHolder.style.position = new StyleEnum<Position>(Position.Absolute);
            _infoHolder.style.alignItems = new StyleEnum<Align>(_infoPlace == "tc" ? Align.Center : _infoPlace == "tr" ? Align.FlexEnd : Align.FlexStart);
            if (_infoPlace == "bl") { _infoHolder.style.left = new StyleLength(InfoSideX); _infoHolder.style.bottom = new StyleLength(InfoBottomY); }
            else if (_infoPlace == "tr") { _infoHolder.style.right = new StyleLength(InfoSideX); _infoHolder.style.top = new StyleLength(belowBar ? InfoBelowBarY : InfoTopY); }
            else { _infoHolder.style.left = new StyleLength(0f); _infoHolder.style.right = new StyleLength(0f); _infoHolder.style.top = new StyleLength(belowBar ? InfoBelowBarY : InfoTopY); }

            if (_infoBuiltLookB)
            {
                BuildInFmInfoLookB(belowBar, t0, how, root, look);
                return;
            }

            _infoAppliedEdge = look.ResolveClubEdge(TryGetOurClubColor());
            _infoCard = new VisualElement { pickingMode = PickingMode.Ignore };
            _infoCard.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            float minFs = 12f / PpPanelScale(), tagFs = Mathf.Max(15f, minFs), bodyFs = Mathf.Max(16.5f, minFs), valFs = Mathf.Max(17.5f, minFs + 0.5f);
            _infoMini = _infoBuiltThin = _uiThin && !_moveBroken;
            float mRow = _infoMini ? Mathf.Max(20.5f, minFs + 4f) : Mathf.Max(InfoRowHeight, minFs + 5f);
            _infoCard.style.width = new StyleLength(InfoW * InFmCfg.ScaleFactor("info"));
            _infoCard.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            var ibg = CfgBg(look.Bg, "info");
            _infoCard.style.backgroundColor = new StyleColor(_infoMini ? new Color(ibg.r, ibg.g, ibg.b, Mathf.Max(ibg.a, 0.97f)) : ibg);
            _infoCard.style.borderTopWidth = _infoCard.style.borderRightWidth = _infoCard.style.borderBottomWidth = new StyleFloat(1f);
            _infoCard.style.borderTopColor = _infoCard.style.borderRightColor = _infoCard.style.borderBottomColor = new StyleColor(look.Border);
            _infoCard.style.borderLeftWidth = new StyleFloat(4f);
            _infoCard.style.borderLeftColor = new StyleColor(_infoAppliedEdge);
            if (_clip) _infoCard.style.overflow = _hidden;
            Round(_infoCard, _weblookOn ? 3f : 6f);
            Pad(_infoCard, _infoMini ? 8f : 10f, _infoMini ? 6f : 7f);

            _infoTopBand = new VisualElement { pickingMode = PickingMode.Ignore }; _infoTopBand.style.height = new StyleLength(2f); _infoTopBand.style.marginBottom = new StyleLength(4f);
            _infoTopBand.style.backgroundColor = new StyleColor(new Color(_infoAppliedEdge.r, _infoAppliedEdge.g, _infoAppliedEdge.b, 0.35f)); if (_weblookOn || _infoMini) _infoTopBand.style.display = DisplayStyle.None; _infoCard.Add(_infoTopBand);
            DecorateTopPart(_infoCard, _infoTopBand, look, isBar: false);
            _infoBody = new VisualElement { pickingMode = PickingMode.Ignore };
            _infoPagePillTbl = null; _infoHeaderPageTbl = null; _infoFoldLbl = null;
            Action<bool> infoFold = f => { _infoShownPage = -1; if (_infoBody != null) _infoBody.style.display = new StyleEnum<DisplayStyle>(f ? DisplayStyle.None : DisplayStyle.Flex); if (f && _infoStatsPage != null && _infoTablePage != null) _infoStatsPage.style.display = _infoTablePage.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); };
            float infoDefY = belowBar ? InfoBelowBarY : InfoTopY, infoDefX = _infoPlace == "tc" ? CentreX(InfoW) : InfoSideX;
            if (_infoMini)
            {
                var bar = _mvInfo.BuildHandleBar(this, _infoHolder, _infoCard, look, "경기 기록", _infoPlace == "tr", infoDefX, infoDefY, InfoW, infoFold);
                if (bar.childCount > 0 && bar.ElementAt(0) is Label fl) { _infoFoldLbl = fl; fl.style.fontSize = new StyleLength(tagFs); }
                _infoCard.Add(bar);
                var tagRow = new VisualElement { pickingMode = PickingMode.Ignore };
                tagRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); tagRow.style.alignItems = new StyleEnum<Align>(Align.Center);
                tagRow.style.minHeight = new StyleLength(Mathf.Max(20f, ThinBtnClearHeight() - 6f));
                tagRow.style.paddingRight = new StyleLength(ThinBtnClearRight());
                tagRow.style.marginBottom = new StyleLength(3f);
                _infoHeaderTitle = GoalLabel("경기 기록", tagFs, look.Dim, bold: true); _infoHeaderTitle.style.flexGrow = new StyleFloat(1f);
                _infoPagePill = new VisualElement { pickingMode = PickingMode.Ignore }; Round(_infoPagePill, 3f); Pad(_infoPagePill, 2f, 0f); _infoPagePill.style.flexShrink = new StyleFloat(0f);
                _infoHeaderPage = GoalLabel("", tagFs, look.Accent, bold: true); _infoPagePill.Add(_infoHeaderPage);
                tagRow.Add(_infoHeaderTitle); tagRow.Add(_infoPagePill);
                _infoBody.Add(tagRow);
            }
            else
            {
                var header = new VisualElement { pickingMode = PickingMode.Ignore };
                header.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); header.style.alignItems = new StyleEnum<Align>(Align.Center);
                header.style.minHeight = new StyleLength(mRow); header.style.marginBottom = new StyleLength(4f);
                header.style.borderBottomWidth = new StyleFloat(1f); header.style.borderBottomColor = new StyleColor(look.Divider);
                _infoHeaderTitle = GoalLabel("경기 기록", tagFs, _weblookOn ? look.Dim : look.Text, bold: true); _infoHeaderTitle.style.flexGrow = new StyleFloat(1f);
                _infoPagePill = new VisualElement { pickingMode = PickingMode.Ignore }; _infoPagePill.style.backgroundColor = new StyleColor(_weblookOn ? new Color(0f, 0f, 0f, 0f) : look.CloseBg); Round(_infoPagePill, 3f); Pad(_infoPagePill, _weblookOn ? 4f : 6f, 1f);
                _infoHeaderPage = GoalLabel("", tagFs, look.Accent, bold: true); _infoPagePill.Add(_infoHeaderPage);
                header.Add(_infoHeaderTitle); header.Add(_infoPagePill);
                if (_moveOn) _mvInfo.AttachHeader(this, header, _infoHolder, _infoCard, look, _infoPlace == "tr", infoDefX, infoDefY, InfoW, infoFold);
                else AddInfoHeaderButtons(header, look);
                _infoCard.Add(header);
            }
            _infoCard.Add(_infoBody);

            _infoStatsPage = new VisualElement { pickingMode = PickingMode.Ignore };
            _infoStatsPage.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            var teamsRow = new VisualElement { pickingMode = PickingMode.Ignore }; teamsRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); teamsRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            teamsRow.style.backgroundColor = new StyleColor(look.CloseBg); teamsRow.style.marginBottom = new StyleLength(_infoMini ? 3f : 4f); Round(teamsRow, 3f); Pad(teamsRow, _infoMini ? 5f : 7f, 2f);
            if (_weblookOn) StyleWebColBand(teamsRow, look);
            _infoHomeMark = new VisualElement { pickingMode = PickingMode.Ignore }; _infoHomeMark.style.width = new StyleLength(4f); _infoHomeMark.style.height = new StyleLength(13f); _infoHomeMark.style.marginRight = new StyleLength(5f); Round(_infoHomeMark, 1.5f);
            _infoHomeClub = GoalLabel("", bodyFs, look.Text, bold: true); _infoHomeClub.style.flexGrow = _infoHomeClub.style.flexShrink = new StyleFloat(1f);
            var vsLbl = GoalLabel(_infoMini ? "·" : "VS", tagFs, look.Dim, bold: true); vsLbl.style.marginLeft = vsLbl.style.marginRight = new StyleLength(_infoMini ? 4f : 6f);
            _infoAwayClub = GoalLabel("", bodyFs, look.Dim, bold: _weblookOn); _infoAwayClub.style.flexGrow = _infoAwayClub.style.flexShrink = new StyleFloat(1f); Try(() => _infoAwayClub.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
            _infoAwayMark = new VisualElement { pickingMode = PickingMode.Ignore }; _infoAwayMark.style.width = new StyleLength(4f); _infoAwayMark.style.height = new StyleLength(13f); _infoAwayMark.style.marginLeft = new StyleLength(5f); Round(_infoAwayMark, 2f);
            _infoVs = vsLbl; _infoVsCache = null; _infoVsFs = tagFs; _infoVsScFs = bodyFs + 1f;
            teamsRow.Add(_infoHomeMark); teamsRow.Add(_infoHomeClub); teamsRow.Add(vsLbl); teamsRow.Add(_infoAwayClub); teamsRow.Add(_infoAwayMark);
            _infoStatsPage.Add(teamsRow);
            for (int i = 0; i < InfoMaxStats; i++)
            {
                var wrap = new VisualElement { pickingMode = PickingMode.Ignore };
                wrap.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                wrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
                wrap.style.marginTop = new StyleLength(i == 0 ? 0f : 2f);

                var line = new VisualElement { pickingMode = PickingMode.Ignore };
                line.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                line.style.alignItems = new StyleEnum<Align>(Align.Center);
                line.style.minHeight = new StyleLength(Mathf.Max(mRow, Mathf.Ceil(valFs * 1.32f)));
                float sideValW = Mathf.Max(42f, minFs * 2.5f);
                _infoStatH[i] = GoalLabel("", valFs, look.Text, bold: true); _infoStatH[i].style.width = new StyleLength(sideValW);
                _infoStatK[i] = GoalLabel("", bodyFs, look.Dim, bold: _weblookOn); _infoStatK[i].style.flexGrow = new StyleFloat(1f);
                Try(() => _infoStatK[i].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                _infoStatA[i] = GoalLabel("", valFs, look.Text, bold: true); _infoStatA[i].style.width = new StyleLength(sideValW);
                Try(() => _infoStatA[i].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
                line.Add(_infoStatH[i]); line.Add(_infoStatK[i]); line.Add(_infoStatA[i]);

                var bars = _infoBarTracks[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                _infoComparable[i] = true;
                bars.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                bars.style.height = new StyleLength(3.5f);
                bars.style.marginTop = new StyleLength(1.5f);
                var leftTrack = BuildBarTrack(look.CloseBg, rightMargin: 3f, leftMargin: 0f, alignEnd: true, out _infoBarH[i]);
                var rightTrack = BuildBarTrack(look.CloseBg, rightMargin: 0f, leftMargin: 3f, alignEnd: false, out _infoBarA[i]);
                bars.Add(leftTrack); bars.Add(rightTrack);

                wrap.Add(line); wrap.Add(bars);
                _infoStatsPage.Add(_infoStatRows[i] = wrap);
                _infoStatHCache[i] = _infoStatKCache[i] = _infoStatACache[i] = null;
                _infoBarHWidth[i] = _infoBarAWidth[i] = -1f; _infoStatHTone[i] = _infoStatATone[i] = 0; _infoBarHCol[i] = _infoBarACol[i] = default;
            }

            _infoTablePage = new VisualElement { pickingMode = PickingMode.Ignore };
            _infoTablePage.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _infoTablePage.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            float tPosW = Mathf.Max(22f, minFs * 1.4f), tArrW = Mathf.Max(15f, minFs * 0.95f);
            float tPlW = Mathf.Max(30f, minFs * 1.95f), tPtW = Mathf.Max(34f, minFs * 2.1f);
            var th = new VisualElement { pickingMode = PickingMode.Ignore }; th.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); th.style.alignItems = new StyleEnum<Align>(Align.Center); StyleWebColBand(th, look); th.style.marginBottom = new StyleLength(1f);
            var c1 = BuildTableCell(tPosW, look.Dim, true, false, tagFs); c1.text = "순"; var c2 = BuildTableCell(tArrW, look.Dim, true, false, tagFs); var c3 = GoalLabel("팀", tagFs, look.Dim, true); c3.style.flexGrow = new StyleFloat(1f);
            var c4 = BuildTableCell(tPlW, look.Dim, true, true, tagFs); c4.text = "경기"; var c5 = BuildTableCell(44f, look.Dim, true, true, tagFs); c5.text = "득실"; var c6 = BuildTableCell(tPtW, look.Dim, true, true, tagFs); c6.text = "승점";
            c5.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            th.Add(c1); th.Add(c2); th.Add(c3); th.Add(c4); th.Add(c5); th.Add(c6); _infoTablePage.Add(th);
            for (int i = 0; i < InfoTableRows; i++)
            {
                var row = new VisualElement { pickingMode = PickingMode.Ignore };
                row.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                row.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                row.style.alignItems = new StyleEnum<Align>(Align.Center);
                row.style.minHeight = new StyleLength(Mathf.Max(mRow, Mathf.Ceil(bodyFs * 1.32f)));
                Pad(row, 3f, 0f);
                Round(row, _weblookOn ? 2f : 3f);
                if (_weblookOn) StyleWebHairlineRow(row, look);

                _infoTblPos[i] = BuildTableCell(tPosW, look.Dim, bold: true, rightAlign: false, bodyFs);
                _infoTblArr[i] = BuildTableCell(tArrW, look.Dim, bold: true, rightAlign: false, tagFs);
                _infoTblTeam[i] = GoalLabel("", bodyFs, look.Text, bold: _weblookOn);
                _infoTblTeam[i].style.flexGrow = _infoTblTeam[i].style.flexShrink = new StyleFloat(1f);
                _infoTblPl[i] = BuildTableCell(tPlW, look.Dim, bold: false, rightAlign: true, bodyFs);
                _infoTblGd[i] = BuildTableCell(44f, look.Dim, bold: false, rightAlign: true, bodyFs);
                _infoTblGd[i].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                _infoTblPts[i] = BuildTableCell(tPtW, look.Text, bold: true, rightAlign: true, valFs);

                row.Add(_infoTblPos[i]); row.Add(_infoTblArr[i]); row.Add(_infoTblTeam[i]);
                row.Add(_infoTblPl[i]); row.Add(_infoTblGd[i]); row.Add(_infoTblPts[i]);
                _infoTablePage.Add(_infoTblRows[i] = row);
                _infoTblPosCache[i] = _infoTblArrCache[i] = _infoTblTeamCache[i] = _infoTblPlCache[i] = _infoTblGdCache[i] = _infoTblPtsCache[i] = null;
                _infoTblMineState[i] = 0; _infoTblArrTone[i] = 127;
            }

            _infoBody.Add(_infoStatsPage); _infoBody.Add(_infoTablePage); ApplyInfoMin();
            _infoHolder.Add(_infoCard);
            root.Add(_infoHolder);

            _infoVisible = _infoTeamsMineSet = false; _infoShownPage = -1; _infoLastOpacity = -1f;
            _infoHeaderTitleCache = _infoHeaderPageCache = _infoHomeClubCache = _infoAwayClubCache = null;
            _infoNextData = DateTime.MinValue;
            _infoCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM info (lab): built inside FM at '{_infoPlace}' in {_infoCreateMs:0.0} ms, {how}.");
        }

        private InFmLook ResolveInfoLookB()
        {
            if (_partsOn && _activeTopPart != TopPartKind.None) return TopPartLook;
            bool customSet = _setsOn && !string.Equals(_setsActiveId, "muk", StringComparison.OrdinalIgnoreCase);
            return customSet ? _igLook : InFmLook.MukWeb;
        }

        private void UpdateInfoLookBFooterTitle(int page)
        {
            string baseTtl = page == 1 ? "실시간 순위" : "경기 기록";
            string full = !string.IsNullOrEmpty(_infoMinDisp) ? (baseTtl + " · " + _infoMinDisp) : baseTtl;
            if (_infoHeaderTitle != null) SetInfoText(_infoHeaderTitle, ref _infoHeaderTitleCache, full);
            if (_infoFoldLbl != null && _infoFoldLbl.text != full) _infoFoldLbl.text = full;
        }

        private static string ShortenLookBStatLabel(string label) =>
            string.Equals(label, "유효 슈팅", StringComparison.Ordinal) ? "유효"
            : string.Equals(label, "점유율", StringComparison.Ordinal) ? "점유"
            : string.Equals(label, "패스 성공률", StringComparison.Ordinal) ? "패스"
            : label ?? "";

        private void RefreshInfoLookBStats(int statCount, InFmLook look)
        {
            bool hasCustomStats = InFmCfg.HasJson && !string.IsNullOrWhiteSpace(InFmCfg.GetStr("info", "stats", null));
            int outCount = 0;
            if (!hasCustomStats)
            {
                // Canonical 4-row broadcast order: xG -> 슈팅 -> 유효(유효 슈팅) -> 점유(점유율)
                int iXg = -1, iSh = -1, iSot = -1, iPoss = -1;
                for (int i = 0; i < statCount; i++)
                {
                    string lb = _infoStatBuf[i].Label;
                    if (lb == "xG") iXg = i;
                    else if (lb == "슈팅") iSh = i;
                    else if (lb == "유효 슈팅") iSot = i;
                    else if (lb == "점유율") iPoss = i;
                }
                if (iXg >= 0) _infoLookBOrder[outCount++] = iXg;
                if (iSh >= 0) _infoLookBOrder[outCount++] = iSh;
                if (iSot >= 0) _infoLookBOrder[outCount++] = iSot;
                if (iPoss >= 0) _infoLookBOrder[outCount++] = iPoss;
                for (int i = 0; i < statCount && outCount < 4; i++)
                {
                    if (i != iXg && i != iSh && i != iSot && i != iPoss) _infoLookBOrder[outCount++] = i;
                }
            }
            else
            {
                int cap = Math.Min(InfoMaxStats, statCount);
                for (int i = 0; i < cap; i++) _infoLookBOrder[outCount++] = i;
            }

            // caprec.html .iB .g: leading side #ededed bold (weight 900), trailing side #9a9a9a normal, tied #cfcfcf normal
            Color leadCol = look.Light ? look.Text : Pc(237, 237, 237);
            Color trailCol = look.Light ? look.Dim : Pc(154, 154, 154);
            Color tieCol = look.Light ? look.Dim : Pc(207, 207, 207);

            for (int i = 0; i < InfoMaxStats; i++)
            {
                bool show = i < outCount;
                var want = show ? DisplayStyle.Flex : DisplayStyle.None;
                if (_infoStatRows[i].style.display != want) _infoStatRows[i].style.display = new StyleEnum<DisplayStyle>(want);
                if (!show) continue;

                var s = _infoStatBuf[_infoLookBOrder[i]];
                SetInfoText(_infoStatH[i], ref _infoStatHCache[i], StatSide(s, true));
                SetInfoText(_infoStatK[i], ref _infoStatKCache[i], ShortenLookBStatLabel(s.Label));
                SetInfoText(_infoStatA[i], ref _infoStatACache[i], StatSide(s, false));

                bool hLead = s.HomeLead, aLead = s.AwayLead;
                byte hTone = hLead ? (byte)3 : aLead ? (byte)1 : (byte)2;
                byte aTone = aLead ? (byte)3 : hLead ? (byte)1 : (byte)2;
                if (hTone != _infoStatHTone[i])
                {
                    _infoStatHTone[i] = hTone;
                    _infoStatH[i].style.color = new StyleColor(hTone == 3 ? leadCol : hTone == 1 ? trailCol : tieCol);
                    Try(() => _infoStatH[i].style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(hTone == 3 ? FontStyle.Bold : FontStyle.Normal));
                }
                if (aTone != _infoStatATone[i])
                {
                    _infoStatATone[i] = aTone;
                    _infoStatA[i].style.color = new StyleColor(aTone == 3 ? leadCol : aTone == 1 ? trailCol : tieCol);
                    Try(() => _infoStatA[i].style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(aTone == 3 ? FontStyle.Bold : FontStyle.Normal));
                }
            }
        }

        /// <summary>
        /// Builds Broadcast Stats B matched 1:1 to <c>mock/caprec.html</c> <c>.iB</c>:
        /// 250 px wide, #161616 bg, 1px #2e2e2e border, 3px left club border, 4px radius,
        /// #1f1f1f header ('BRA 2–1 IPS', 12.5px codes / 16px score, no marks), 4 bar-less rows (12px vals, 10px 70w center key),
        /// 9.5px #8a8a8a footer ('경기 기록 · 72′', no border-top).
        /// </summary>
        private void BuildInFmInfoLookB(bool belowBar, long t0, string how, VisualElement root, InFmLook look)
        {
            float minFs = 12f / PpPanelScale();
            bool is720 = _infoBuilt720;
            float footFs = IbFs(9.5f, is720, minFs);
            float centerFs = IbFs(10f, is720, minFs);
            float tblHdrFs = IbFs(10.5f, is720, minFs);
            float valFs = IbFs(12f, is720, minFs);
            float clubFs = IbFs(12.5f, is720, minFs);
            float scoreFs = IbFs(16f, is720, minFs);
            float statRowH = is720 ? Mathf.Max(IbPx(20f), minFs + 4f) : IbPx(20f);
            float tblRowH = is720 ? Mathf.Max(IbPx(19.5f), minFs + 4f) : IbPx(19.5f);

            _infoMini = false;
            _infoAppliedEdge = look.ResolveClubEdge(TryGetOurClubColor());
            _infoCard = new VisualElement { pickingMode = PickingMode.Ignore };
            _infoCard.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _infoCard.style.width = new StyleLength(InfoW * InFmCfg.ScaleFactor("info"));
            _infoCard.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            Color baseBg = look.Light ? look.Bg : Pc(22, 22, 22);
            Color baseBorder = look.Light ? look.Border : Pc(46, 46, 46);
            var ibg = CfgBg(baseBg, "info");
            _infoCard.style.backgroundColor = new StyleColor(ibg);
            _infoCard.style.borderTopWidth = _infoCard.style.borderRightWidth = _infoCard.style.borderBottomWidth = new StyleFloat(1f);
            _infoCard.style.borderTopColor = _infoCard.style.borderRightColor = _infoCard.style.borderBottomColor = new StyleColor(baseBorder);
            _infoCard.style.borderLeftWidth = new StyleFloat(IbPx(3f)); // caprec.html .iB: border-left: 3px solid #7a1f2b
            _infoCard.style.borderLeftColor = new StyleColor(_infoAppliedEdge);
            if (_clip) _infoCard.style.overflow = _hidden;
            Round(_infoCard, IbPx(4f));
            Pad(_infoCard, 0f, 0f);

            _infoTopBand = new VisualElement { pickingMode = PickingMode.Ignore };
            _infoTopBand.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _infoCard.Add(_infoTopBand);
            DecorateTopPart(_infoCard, _infoTopBand, look, isBar: false);

            _infoBody = new VisualElement { pickingMode = PickingMode.Ignore };
            _infoBody.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            _infoPagePill = _infoPagePillTbl = null;
            _infoHeaderPage = _infoHeaderPageTbl = _infoFoldLbl = null;
            _infoHomeMark = _infoAwayMark = null;

            // Page 1: Broadcast Match Stats (.hd: padding 4px 8px, bg #1f1f1f, 12.5px bold codes, 16px bold score)
            _infoStatsPage = new VisualElement { pickingMode = PickingMode.Ignore };
            _infoStatsPage.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);

            var teamsRow = new VisualElement { pickingMode = PickingMode.Ignore };
            teamsRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            teamsRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            teamsRow.style.minHeight = new StyleLength(is720 ? Mathf.Max(IbPx(26f), minFs + 10f) : IbPx(26f));
            teamsRow.style.backgroundColor = new StyleColor(look.Light ? look.CloseBg : Pc(31, 31, 31));
            Pad(teamsRow, IbPx(8f), IbPx(4f));

            Color hdTextCol = look.Light ? look.Text : Pc(237, 237, 237);
            _infoHomeClub = GoalLabel("", clubFs, hdTextCol, bold: true);
            _infoHomeClub.style.flexGrow = new StyleFloat(1f);
            _infoHomeClub.style.flexBasis = new StyleLength(0f);

            var vsLbl = GoalLabel("·", scoreFs, hdTextCol, bold: true);
            vsLbl.style.marginLeft = vsLbl.style.marginRight = new StyleLength(IbPx(6f));
            vsLbl.style.flexShrink = new StyleFloat(0f);
            Try(() => vsLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            _infoVs = vsLbl;
            _infoVsCache = null;
            _infoVsFs = scoreFs;
            _infoVsScFs = scoreFs;

            _infoAwayClub = GoalLabel("", clubFs, hdTextCol, bold: true);
            _infoAwayClub.style.flexGrow = new StyleFloat(1f);
            _infoAwayClub.style.flexBasis = new StyleLength(0f);
            Try(() => _infoAwayClub.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));

            teamsRow.Add(_infoHomeClub);
            teamsRow.Add(vsLbl);
            teamsRow.Add(_infoAwayClub);
            _infoStatsPage.Add(teamsRow);

            // .g: padding 2px 8px; 1fr | 70px | 1fr; 12px values, 10px #8a8a8a center label
            var statsList = new VisualElement { pickingMode = PickingMode.Ignore };
            statsList.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            statsList.style.paddingTop = new StyleLength(IbPx(2f));
            Color midGray = look.Light ? look.Dim : Pc(138, 138, 138); // #8a8a8a
            float centerKeyW = is720 ? Mathf.Max(IbPx(70f), minFs * 4.4f) : IbPx(70f);
            for (int i = 0; i < InfoMaxStats; i++)
            {
                var line = new VisualElement { pickingMode = PickingMode.Ignore };
                line.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                line.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                line.style.alignItems = new StyleEnum<Align>(Align.Center);
                line.style.minHeight = new StyleLength(statRowH);
                Pad(line, IbPx(8f), IbPx(2f));

                _infoStatH[i] = GoalLabel("", valFs, hdTextCol, bold: true);
                _infoStatH[i].style.flexGrow = new StyleFloat(1f);
                _infoStatH[i].style.flexBasis = new StyleLength(0f);

                _infoStatK[i] = GoalLabel("", centerFs, midGray, bold: false);
                _infoStatK[i].style.width = new StyleLength(centerKeyW);
                _infoStatK[i].style.flexShrink = new StyleFloat(0f);
                Try(() => _infoStatK[i].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));

                _infoStatA[i] = GoalLabel("", valFs, Pc(154, 154, 154), bold: false);
                _infoStatA[i].style.flexGrow = new StyleFloat(1f);
                _infoStatA[i].style.flexBasis = new StyleLength(0f);
                Try(() => _infoStatA[i].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));

                line.Add(_infoStatH[i]);
                line.Add(_infoStatK[i]);
                line.Add(_infoStatA[i]);
                statsList.Add(_infoStatRows[i] = line);
                _infoBarTracks[i] = _infoBarH[i] = _infoBarA[i] = null;
                _infoStatHCache[i] = _infoStatKCache[i] = _infoStatACache[i] = null;
                _infoBarHWidth[i] = _infoBarAWidth[i] = -1f;
                _infoStatHTone[i] = _infoStatATone[i] = 0;
                _infoBarHCol[i] = _infoBarACol[i] = default;
            }
            _infoStatsPage.Add(statsList);

            // Page 2: Live 5-row league table fitted cleanly inside the 250 px width
            _infoTablePage = new VisualElement { pickingMode = PickingMode.Ignore };
            _infoTablePage.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _infoTablePage.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            Pad(_infoTablePage, IbPx(8f), IbPx(4f));
            float tPosW = Mathf.Max(IbPx(18f), minFs * 1.35f), tArrW = Mathf.Max(IbPx(12f), minFs * 0.9f);
            float tPlW = Mathf.Max(IbPx(25f), minFs * 1.9f), tPtW = Mathf.Max(IbPx(28f), minFs * 2.05f);
            var th = new VisualElement { pickingMode = PickingMode.Ignore };
            th.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            th.style.alignItems = new StyleEnum<Align>(Align.Center);
            StyleWebColBand(th, look);
            th.style.marginBottom = new StyleLength(IbPx(1.5f));
            var c1 = BuildTableCell(tPosW, midGray, true, false, tblHdrFs); c1.text = "순";
            var c2 = BuildTableCell(tArrW, midGray, true, false, tblHdrFs);
            var c3 = GoalLabel("팀", tblHdrFs, midGray, true); c3.style.flexGrow = new StyleFloat(1f);
            var c4 = BuildTableCell(tPlW, midGray, true, true, tblHdrFs); c4.text = "경기";
            var c5 = BuildTableCell(44f, midGray, true, true, tblHdrFs); c5.text = "득실";
            var c6 = BuildTableCell(tPtW, midGray, true, true, tblHdrFs); c6.text = "승점";
            c5.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            th.Add(c1); th.Add(c2); th.Add(c3); th.Add(c4); th.Add(c5); th.Add(c6);
            _infoTablePage.Add(th);
            for (int i = 0; i < InfoTableRows; i++)
            {
                var row = new VisualElement { pickingMode = PickingMode.Ignore };
                row.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                row.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                row.style.alignItems = new StyleEnum<Align>(Align.Center);
                row.style.minHeight = new StyleLength(tblRowH);
                Pad(row, IbPx(3f), 0f);
                Round(row, IbPx(2f));
                StyleWebHairlineRow(row, look);

                _infoTblPos[i] = BuildTableCell(tPosW, midGray, bold: true, rightAlign: false, valFs);
                _infoTblArr[i] = BuildTableCell(tArrW, midGray, bold: true, rightAlign: false, tblHdrFs);
                _infoTblTeam[i] = GoalLabel("", valFs, hdTextCol, bold: true);
                _infoTblTeam[i].style.flexGrow = _infoTblTeam[i].style.flexShrink = new StyleFloat(1f);
                _infoTblPl[i] = BuildTableCell(tPlW, midGray, bold: false, rightAlign: true, valFs);
                _infoTblGd[i] = BuildTableCell(44f, midGray, bold: false, rightAlign: true, valFs);
                _infoTblGd[i].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                _infoTblPts[i] = BuildTableCell(tPtW, hdTextCol, bold: true, rightAlign: true, valFs);

                row.Add(_infoTblPos[i]); row.Add(_infoTblArr[i]); row.Add(_infoTblTeam[i]);
                row.Add(_infoTblPl[i]); row.Add(_infoTblGd[i]); row.Add(_infoTblPts[i]);
                _infoTablePage.Add(_infoTblRows[i] = row);
                _infoTblPosCache[i] = _infoTblArrCache[i] = _infoTblTeamCache[i] = _infoTblPlCache[i] = _infoTblGdCache[i] = _infoTblPtsCache[i] = null;
                _infoTblMineState[i] = 0; _infoTblArrTone[i] = 127;
            }

            _infoBody.Add(_infoStatsPage);
            _infoBody.Add(_infoTablePage);
            _infoCard.Add(_infoBody);

            // .ft: font-size 9.5px; color #8a8a8a; padding 2px 8px 4px (no border-top in caprec.html .iB .ft)
            var footer = _infoFooterRow = new VisualElement { pickingMode = PickingMode.Ignore };
            footer.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            footer.style.alignItems = new StyleEnum<Align>(Align.Center);
            footer.style.paddingLeft = new StyleLength(IbPx(8f));
            footer.style.paddingRight = new StyleLength((_infoBuiltThin && !_uiHover) ? ThinBtnClearRight() : IbPx(8f));
            footer.style.paddingTop = new StyleLength(IbPx(2f));
            footer.style.paddingBottom = new StyleLength(IbPx(4f));
            _infoHeaderTitle = GoalLabel("경기 기록", footFs, midGray, bold: false);
            _infoHeaderTitle.style.flexGrow = new StyleFloat(1f);
            footer.Add(_infoHeaderTitle);

            Action<bool> infoFold = f => {
                _infoShownPage = -1;
                if (_infoBody != null) _infoBody.style.display = new StyleEnum<DisplayStyle>(f ? DisplayStyle.None : DisplayStyle.Flex);
                if (_infoBuiltThin && _infoFooterRow != null) _infoFooterRow.style.display = new StyleEnum<DisplayStyle>(f ? DisplayStyle.None : DisplayStyle.Flex);
                if (f && _infoStatsPage != null && _infoTablePage != null)
                    _infoStatsPage.style.display = _infoTablePage.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            };
            float infoDefY = belowBar ? InfoBelowBarY : InfoTopY, infoDefX = _infoPlace == "tc" ? CentreX(InfoW) : InfoSideX;
            if (_infoBuiltThin)
            {
                _infoCard.Add(footer);
                var bar = _mvInfo.BuildHandleBar(this, _infoHolder, _infoCard, look, "경기 기록", _infoPlace == "tr", infoDefX, infoDefY, InfoW, infoFold);
                if (bar.childCount > 0 && bar.ElementAt(0) is Label fl) { _infoFoldLbl = fl; fl.style.fontSize = new StyleLength(clubFs); fl.style.marginLeft = new StyleLength(IbPx(8f)); }
                _infoCard.Insert(0, bar);
                // Dock thin –/× buttons into the bottom-right footer row (hover-revealed, clearing resize handle if bottom-right)
                float baseRight = (_infoPlace != "tr" && _resizeOn) ? 18f : 4f;
                float btnSz = Mathf.Max(18f, 16f / PpPanelScale());
                for (int ci = 0; ci < _infoCard.childCount; ci++)
                {
                    if (_infoCard.ElementAt(ci) is Button fb)
                    {
                        fb.style.top = new StyleLength(StyleKeyword.Auto);
                        fb.style.bottom = new StyleLength(2f);
                        fb.style.width = fb.style.height = new StyleLength(btnSz);
                        fb.style.fontSize = new StyleLength(Mathf.Max(13.5f, 12f / PpPanelScale()));
                        bool isClose = fb.text == "×";
                        fb.style.right = new StyleLength(isClose ? baseRight : (baseRight + btnSz + 3f));
                    }
                }
            }
            else
            {
                if (_moveOn) _mvInfo.AttachHeader(this, footer, _infoHolder, _infoCard, look, _infoPlace == "tr", infoDefX, infoDefY, InfoW, infoFold);
                else AddInfoHeaderButtons(footer, look);
                _infoCard.Add(footer);
                ApplyInfoMin();
            }

            _infoHolder.Add(_infoCard);
            root.Add(_infoHolder);

            _infoVisible = _infoTeamsMineSet = false; _infoShownPage = -1; _infoLastOpacity = -1f;
            _infoHeaderTitleCache = _infoHeaderPageCache = _infoHomeClubCache = _infoAwayClubCache = null;
            _infoMinDisp = "";
            _infoNextData = DateTime.MinValue;
            _infoCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM info (lab, look=b): built inside FM at '{_infoPlace}' in {_infoCreateMs:0.0} ms, {how}.");
        }

        private VisualElement BuildBarTrack(Color bg, float rightMargin, float leftMargin, bool alignEnd, out VisualElement fill)
        {
            var track = new VisualElement { pickingMode = PickingMode.Ignore };
            track.style.flexGrow = new StyleFloat(1f);
            track.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            track.style.marginRight = new StyleLength(rightMargin);
            track.style.marginLeft = new StyleLength(leftMargin);
            track.style.backgroundColor = new StyleColor(bg); track.style.height = new StyleLength(3.5f); Round(track, 2f);
            if (alignEnd) Try(() => track.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd));
            fill = new VisualElement { pickingMode = PickingMode.Ignore }; fill.style.height = new StyleLength(3.5f); fill.style.width = new StyleLength(0f); Round(fill, 2f);
            track.Add(fill);
            return track;
        }

        private Label BuildTableCell(float width, Color color, bool bold, bool rightAlign, float fontSize = 0f)
        {
            float fs = fontSize > 0f ? fontSize : Mathf.Max(16.5f, 12f / PpPanelScale());
            var cell = GoalLabel("", fs, color, bold);
            cell.style.width = new StyleLength(width);
            cell.style.flexShrink = new StyleFloat(0f);
            if (rightAlign) Try(() => cell.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
            return cell;
        }

        private static string StatSide(in LiveMatch.StatSnap s, bool home) =>
            (home ? s.HasHome : s.HasAway) ? FormatStatNumber(home ? s.Home : s.Away, s.Decimals, s.Percent) : "—";

        private static string FormatStatNumber(double v, byte decimals, bool percent)
        {
            if (decimals > 0) return v.ToString(decimals == 2 ? "0.00" : "0.0", CultureInfo.InvariantCulture);
            int n = (int)Math.Round(v);
            string s = n >= 0 ? ScoreText(n) : "-" + ScoreText(-n);
            return percent ? s + "%" : s;
        }

        private void SetInfoVisible(bool on)
        {
            if (_infoCard == null || _infoVisible == on) return;
            _infoVisible = on; if (!on) _mvInfo.ClearHot();
            _infoCard.style.display = new StyleEnum<DisplayStyle>(on ? DisplayStyle.Flex : DisplayStyle.None);
        }

        private void SetInfoText(Label label, ref string cache, string value)
        {
            value ??= "";
            if (value == cache) return;
            cache = value;
            label.text = NoEmoji(value);
            _infoUpdates++;
        }

        private void HideInFmInfo(string why)
        {
            bool had = _infoObject != null;
            try { if (_infoObject != null) UnityEngine.Object.Destroy(_infoObject); } catch (Exception) { }
            try { if (_infoSettings != null) UnityEngine.Object.Destroy(_infoSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM info (lab): removed (" + why + ").");
            _infoObject = null; _infoSettings = null;
            _mvInfo.Detach(); _infoHolder = _infoCard = _infoTopBand = _infoFooterRow = _infoPagePill = _infoPagePillTbl = _infoHomeMark = _infoAwayMark = _infoStatsPage = _infoTablePage = null;
            _infoHeaderTitle = _infoHeaderPage = _infoHeaderPageTbl = _infoFoldLbl = _infoHomeClub = _infoAwayClub = null;
            _infoBuiltPlace = null; _infoVisible = false; _infoShownPage = -1;
            _infoHasStats = _infoHasTable = false; _infoNextData = default;
        }

        private void LogInFmInfoMinute(DateTime now)
        {
            if (_infoLogAt == DateTime.MinValue) { _infoLogAt = now; return; }
            if ((now - _infoLogAt).TotalSeconds < 60) return;
            if (_infoOn && _infoFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM info (lab) last minute: frames {_infoFrames}, shown {_infoShownFrames}, text updates {_infoUpdates}, " +
                    $"our work avg {_infoTicks * 1e6 / f / _infoFrames:0.0} µs/frame, worst {_infoTicksMax * 1000.0 / f:0.00} ms, build {(_infoCreateMs < 0 ? "-" : _infoCreateMs.ToString("0.0"))} ms.");
            }
            _infoLogAt = now;
            _infoTicks = _infoTicksMax = _infoFrames = _infoUpdates = _infoShownFrames = 0;
        }
    }
}
