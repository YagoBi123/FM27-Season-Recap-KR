using System;
using System.Diagnostics;
using System.Globalization;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-info-v1 (LAB, default OFF): rotating match numbers and 5-row live league table card drawn inside FM27.
    /// Enabled via <c>[Lab] InFmInfo</c> or the word <c>info</c> in <c>BepInEx\config\yagobi-infm.txt</c>.
    /// Rotates every 8 s with a 0.25 s opacity cross-fade; updates data at most once per second; no win-probability page.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        // info-narrow-v1 (jacob 12-14 15:41 '경기기록 가로길이 50퍼는 줄일수'): the 경기 기록 card itself is 236 px (−28 %; at −50 % the
        // 5-row table can't hold team names), push cards keep the 330 frame (InfoWidth). Table drops 득실 at this width.
        private const float InfoCardW = 236f, InfoMiniW = 184f;
        // info-mini-v1 (jacob 12-14 15:42 '이거는 미니하게' + live shot): with the thin header on, the card is a mini card: no title row
        // (10 px drag edge), a tiny team key, tighter rows, 3 px bars, solid background, ~half the old 330 px.
        private bool _infoMini;
        private float InfoW => _infoMini ? Mathf.Max(InfoMiniW, (12f / PpPanelScale()) * 14.2f) : InfoCardW;
        private float InfoBarMaxNow => _infoMini ? Mathf.Max(72f, (InfoW - 28f) * 0.5f) : InfoBarMax;
        private const float InfoWidth = 330f,   // jacob 12-14 "경기숫자도 가로폭 줄여도"
                              InfoRowHeight = 24f, InfoTopY = 106f, InfoBelowBarY = 150f, InfoBottomY = 144f, InfoSideX = 24f, InfoBarMax = 139f;
        private const double InfoRotateSeconds = 8.0, InfoFadeSeconds = 0.25;
        private const int InfoMaxStats = 6, InfoTableRows = 5;

        private GameObject _infoObject;
        private PanelSettings _infoSettings;
        private Label _infoVs; private string _infoVsCache; private float _infoVsFs, _infoVsScFs;
        private VisualElement _infoHolder, _infoCard, _infoTopBand, _infoPagePill, _infoPagePillTbl, _infoHomeMark, _infoAwayMark, _infoStatsPage, _infoTablePage;
        private Label _infoHeaderTitle, _infoHeaderPage, _infoHeaderPageTbl, _infoFoldLbl, _infoHomeClub, _infoAwayClub;
        private bool _infoBuiltThin;

        private readonly VisualElement[] _infoStatRows = new VisualElement[InfoMaxStats], _infoBarH = new VisualElement[InfoMaxStats], _infoBarA = new VisualElement[InfoMaxStats];
        private readonly Label[] _infoStatH = new Label[InfoMaxStats], _infoStatK = new Label[InfoMaxStats], _infoStatA = new Label[InfoMaxStats];
        private readonly string[] _infoStatHCache = new string[InfoMaxStats], _infoStatKCache = new string[InfoMaxStats], _infoStatACache = new string[InfoMaxStats];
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
                    return;
                }

                var raw = card.Value;
                if (_open || IsHalfTimePeriod(raw.Period) || IsFullTimePeriod(raw.Period))
                {
                    SetInfoVisible(false);
                    return;
                }
                if (InfoButtonsTick(raw.Home + "|" + raw.Away)) { SetInfoVisible(false); return; }   // info-btn-v1: × = gone for this match

                bool mvInfoOn = (_moveOn || _uiThin) && !_moveBroken;
                string infoMk = raw.Home + "|" + raw.Away;
                if (mvInfoOn && _mvInfo.IsClosed(infoMk)) { SetInfoVisible(false); return; }
                // Yield temporarily while GOAL or Scorer popup occupies the same corner/centre slot.
                bool popupSharing = !(mvInfoOn && _mvInfo.HasCustomPos) && ((IsInFmGoalShowing && _igPlace == _infoPlace)
                    || (IsInFmScorerShowing && _scorerPlace == _infoPlace));
                if (popupSharing) { SetInfoVisible(false); return; }
                if (_pkVisible && _infoPlace == "tc" && !_mvPk.HasCustomPos) { SetInfoVisible(false); return; }   // pk-info-v1 (PC fef7fced): the shoot-out tracker owns the top centre

                bool belowBar = BarShown && _barPlace == _infoPlace && _infoPlace != "bl";
                if (_infoObject == null || _infoBuiltPlace != _infoPlace || _infoBuiltThin != (_uiThin && !_moveBroken))
                {
                    if (_infoObject != null) HideInFmInfo("place changed");
                    BuildInFmInfo(belowBar);
                }
                else if (belowBar != _infoBelowBar && (!(_moveOn && _mvInfo.HasCustomPos) || (belowBar && InfoTopUnderBar())))   // bar-gap-v1 (PC 115f98e7): a saved spot that sits under the bar still moves down
                {
                    _infoBelowBar = belowBar;
                    _infoHolder.style.top = new StyleLength(belowBar ? InfoBelowBarY : InfoTopY);
                }

                var c = HoldForSpoiler(now, raw);
                bool spoilerHeld = c.Hs != raw.Hs || c.As != raw.As;

                if (now >= _infoNextData)
                {
                    _infoNextData = now.AddMilliseconds(1000);
                    RefreshInFmInfoData(now, c, spoilerHeld);
                }

                if (!_infoHasStats && !_infoHasTable) { SetInfoVisible(false); return; }
                if (ShouldShowInFmNote(now, inPlay: true)) { SetInfoVisible(false); return; }
                if (!_infoVisible) _infoPageAt = _infoFadeAt = now;

                StepInFmInfoRotation(now);
                SetInfoVisible(true);
                if (mvInfoOn) _mvInfo.Tick(this, infoMk, _infoVisible, () => SetInfoVisible(false));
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
                _infoHasTable = false;
            }

            var look = TopPartLook;
            var edge = look.ResolveClubEdge(TryGetOurClubColor());
            if (edge != _infoAppliedEdge)
            {
                _infoAppliedEdge = edge; _infoTeamsMineSet = false; _infoCard.style.borderLeftColor = new StyleColor(edge);
                _infoTopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.35f));
                for (int i = 0; i < InfoTableRows; i++) _infoTblMineState[i] = 0;
            }
            int statCount = LiveMatch.CopyMatchStats(_infoStatBuf);
            _infoHasStats = statCount > 0;
            Color homeBarCol = c.MineHome ? edge : look.OpponentEdge;
            Color awayBarCol = c.MineHome ? look.OpponentEdge : edge;
            SetInfoText(_infoHomeClub, ref _infoHomeClubCache, ShortClub(c.Home));
            SetInfoText(_infoAwayClub, ref _infoAwayClubCache, ShortClub(c.Away));
            {
                // info-score-v1: score between the names (FM's own numbers; kept hidden while the spoiler hold is on).
                bool sc = !spoilerHeld && !string.IsNullOrWhiteSpace(c.Hs) && !string.IsNullOrWhiteSpace(c.As);
                string mid = sc ? c.Hs.Trim() + " - " + c.As.Trim() : (_infoMini ? "·" : "VS");
                if (_infoVs != null && mid != _infoVsCache)
                {
                    _infoVsCache = mid; _infoVs.text = mid;
                    _infoVs.style.color = new StyleColor(sc ? look.Text : look.Dim);
                    _infoVs.style.fontSize = new StyleLength(sc ? _infoVsScFs : _infoVsFs);
                }
            }
            if (!_infoTeamsMineSet || _infoTeamsMineHome != c.MineHome)
            {
                _infoTeamsMineSet = true; _infoTeamsMineHome = c.MineHome;
                _infoHomeMark.style.backgroundColor = new StyleColor(homeBarCol); _infoAwayMark.style.backgroundColor = new StyleColor(awayBarCol);
                _infoHomeClub.style.color = new StyleColor(c.MineHome ? look.Text : look.Dim); _infoAwayClub.style.color = new StyleColor(c.MineHome ? look.Dim : look.Text);
                Try(() => _infoHomeClub.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(c.MineHome ? FontStyle.Bold : FontStyle.Normal));
                Try(() => _infoAwayClub.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(c.MineHome ? FontStyle.Normal : FontStyle.Bold));
            }

            for (int i = 0; i < InfoMaxStats; i++)
            {
                bool show = i < statCount;
                var want = show ? DisplayStyle.Flex : DisplayStyle.None;
                if (_infoStatRows[i].style.display != want) _infoStatRows[i].style.display = new StyleEnum<DisplayStyle>(want);
                if (!show) continue;

                var s = _infoStatBuf[i];
                SetInfoText(_infoStatH[i], ref _infoStatHCache[i], FormatStatNumber(s.Home, s.Decimals, s.Percent));
                SetInfoText(_infoStatK[i], ref _infoStatKCache[i], s.Label);
                SetInfoText(_infoStatA[i], ref _infoStatACache[i], FormatStatNumber(s.Away, s.Decimals, s.Percent));
                byte hTone = s.Home > s.Away + 0.01 ? (byte)2 : (byte)1, aTone = s.Away > s.Home + 0.01 ? (byte)2 : (byte)1;
                if (hTone != _infoStatHTone[i]) { _infoStatHTone[i] = hTone; _infoStatH[i].style.color = new StyleColor(hTone == 2 ? look.Accent : look.Text); }
                if (aTone != _infoStatATone[i]) { _infoStatATone[i] = aTone; _infoStatA[i].style.color = new StyleColor(aTone == 2 ? look.Accent : look.Text); }

                double sum = Math.Max(0.001, s.Home + s.Away);
                float hw = s.Home <= 0 && s.Away <= 0 ? 0f : Mathf.Round(Mathf.Clamp01((float)(s.Home / sum)) * InfoBarMaxNow);
                float aw = s.Home <= 0 && s.Away <= 0 ? 0f : Mathf.Round(Mathf.Clamp01((float)(s.Away / sum)) * InfoBarMaxNow);
                if (hw != _infoBarHWidth[i]) { _infoBarHWidth[i] = hw; _infoBarH[i].style.width = new StyleLength(hw); }
                if (aw != _infoBarAWidth[i]) { _infoBarAWidth[i] = aw; _infoBarA[i].style.width = new StyleLength(aw); }
                if (_infoBarHCol[i] != homeBarCol) { _infoBarHCol[i] = homeBarCol; _infoBarH[i].style.backgroundColor = new StyleColor(homeBarCol); }
                if (_infoBarACol[i] != awayBarCol) { _infoBarACol[i] = awayBarCol; _infoBarA[i].style.backgroundColor = new StyleColor(awayBarCol); }
            }

            if (spoilerHeld) return;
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
                    _infoTblRows[i].style.backgroundColor = new StyleColor(r.Mine ? (_weblookOn ? look.CloseBg : mineBg) : (!_weblookOn && i % 2 == 1 ? new Color(1f, 1f, 1f, 0.03f) : clearBg));
                    if (_weblookOn) { _infoTblRows[i].style.borderLeftWidth = new StyleFloat(r.Mine ? 3f : 0f); _infoTblRows[i].style.borderLeftColor = new StyleColor(look.Accent); }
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
                string ttl = target == 0 ? "경기 기록" : "실시간 순위";
                if (_infoHeaderTitle != null) SetInfoText(_infoHeaderTitle, ref _infoHeaderTitleCache, ttl);
                if (_infoFoldLbl != null && _infoFoldLbl.text != ttl) _infoFoldLbl.text = ttl;
                _infoLastOpacity = -1f;
            }
            string pgTxt = _infoHasStats && _infoHasTable ? (_infoMini ? (target == 0 ? "1/2" : "2/2") : (target == 0 ? "1 / 2" : "2 / 2")) : "";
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
            root.pickingMode = PickingMode.Ignore;

            var look = TopPartLook;
            _infoHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _infoHolder.style.position = new StyleEnum<Position>(Position.Absolute);
            _infoHolder.style.alignItems = new StyleEnum<Align>(_infoPlace == "tc" ? Align.Center : _infoPlace == "tr" ? Align.FlexEnd : Align.FlexStart);
            if (_infoPlace == "bl") { _infoHolder.style.left = new StyleLength(InfoSideX); _infoHolder.style.bottom = new StyleLength(InfoBottomY); }
            else if (_infoPlace == "tr") { _infoHolder.style.right = new StyleLength(InfoSideX); _infoHolder.style.top = new StyleLength(belowBar ? InfoBelowBarY : InfoTopY); }
            else { _infoHolder.style.left = new StyleLength(0f); _infoHolder.style.right = new StyleLength(0f); _infoHolder.style.top = new StyleLength(belowBar ? InfoBelowBarY : InfoTopY); }

            _infoAppliedEdge = look.ResolveClubEdge(TryGetOurClubColor());
            _infoCard = new VisualElement { pickingMode = PickingMode.Ignore };
            _infoCard.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            float minFs = 12f / PpPanelScale(), tagFs = Mathf.Max(12f, minFs);
            _infoMini = _infoBuiltThin = _uiThin && !_moveBroken;
            float mRow = _infoMini ? Mathf.Max(22f, minFs + 4.5f) : InfoRowHeight;
            _infoCard.style.width = new StyleLength(InfoW * InFmCfg.ScaleFactor("info"));
            _infoCard.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            var ibg = CfgBg(look.Bg, "info");
            _infoCard.style.backgroundColor = new StyleColor(_infoMini ? new Color(ibg.r, ibg.g, ibg.b, Mathf.Max(ibg.a, 0.97f)) : ibg);
            _infoCard.style.borderTopWidth = _infoCard.style.borderRightWidth = _infoCard.style.borderBottomWidth = new StyleFloat(1f);
            _infoCard.style.borderTopColor = _infoCard.style.borderRightColor = _infoCard.style.borderBottomColor = new StyleColor(look.Border);
            _infoCard.style.borderLeftWidth = new StyleFloat(4f);
            _infoCard.style.borderLeftColor = new StyleColor(_infoAppliedEdge);
            if (_clip) _infoCard.style.overflow = _hidden;
            Round(_infoCard, _weblookOn ? 3f : 7f);
            Pad(_infoCard, _infoMini ? 8f : 12f, _infoMini ? 6f : 8f);

            _infoTopBand = new VisualElement { pickingMode = PickingMode.Ignore }; _infoTopBand.style.height = new StyleLength(2f); _infoTopBand.style.marginBottom = new StyleLength(5f);
            _infoTopBand.style.backgroundColor = new StyleColor(new Color(_infoAppliedEdge.r, _infoAppliedEdge.g, _infoAppliedEdge.b, 0.35f)); if (_weblookOn || _infoMini) _infoTopBand.style.display = DisplayStyle.None; _infoCard.Add(_infoTopBand);
            DecorateTopPart(_infoCard, _infoTopBand, look, isBar: false);
            _infoBody = new VisualElement { pickingMode = PickingMode.Ignore };
            _infoPagePillTbl = null; _infoHeaderPageTbl = null; _infoFoldLbl = null;
            Action<bool> infoFold = f => { _infoShownPage = -1; if (_infoBody != null) _infoBody.style.display = new StyleEnum<DisplayStyle>(f ? DisplayStyle.None : DisplayStyle.Flex); if (f && _infoStatsPage != null && _infoTablePage != null) _infoStatsPage.style.display = _infoTablePage.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); };
            float infoDefY = belowBar ? InfoBelowBarY : InfoTopY, infoDefX = _infoPlace == "tc" ? CentreX(388f) : InfoSideX;
            if (_infoMini)
            {
                var bar = _mvInfo.BuildHandleBar(this, _infoHolder, _infoCard, look, "경기 기록", _infoPlace == "tr", infoDefX, infoDefY, InfoW, infoFold);
                if (bar.childCount > 0 && bar.ElementAt(0) is Label fl) { _infoFoldLbl = fl; fl.style.fontSize = new StyleLength(Mathf.Max(15f, minFs)); }
                _infoCard.Add(bar);
                var tagRow = new VisualElement { pickingMode = PickingMode.Ignore };
                tagRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); tagRow.style.alignItems = new StyleEnum<Align>(Align.Center);
                tagRow.style.marginBottom = new StyleLength(2f);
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
                header.style.height = new StyleLength(InfoRowHeight); header.style.marginBottom = new StyleLength(4f);
                header.style.borderBottomWidth = new StyleFloat(1f); header.style.borderBottomColor = new StyleColor(look.Divider);
                _infoHeaderTitle = GoalLabel("경기 기록", _weblookOn ? 14f : 18f, _weblookOn ? look.Dim : look.Text, bold: true); _infoHeaderTitle.style.flexGrow = new StyleFloat(1f);
                _infoPagePill = new VisualElement { pickingMode = PickingMode.Ignore }; _infoPagePill.style.backgroundColor = new StyleColor(_weblookOn ? new Color(0f, 0f, 0f, 0f) : look.CloseBg); Round(_infoPagePill, 3f); Pad(_infoPagePill, _weblookOn ? 4f : 7f, 1f);
                _infoHeaderPage = GoalLabel("", _weblookOn ? 14.5f : 18f, look.Accent, bold: true); _infoPagePill.Add(_infoHeaderPage);
                header.Add(_infoHeaderTitle); header.Add(_infoPagePill);
                if (_moveOn) _mvInfo.AttachHeader(this, header, _infoHolder, _infoCard, look, _infoPlace == "tr", infoDefX, infoDefY, InfoW, infoFold);
                else AddInfoHeaderButtons(header, look);
                _infoCard.Add(header);
            }
            _infoCard.Add(_infoBody);

            _infoStatsPage = new VisualElement { pickingMode = PickingMode.Ignore };
            _infoStatsPage.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            var teamsRow = new VisualElement { pickingMode = PickingMode.Ignore }; teamsRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); teamsRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            teamsRow.style.backgroundColor = new StyleColor(look.CloseBg); teamsRow.style.marginBottom = new StyleLength(_infoMini ? 3f : 4f); Round(teamsRow, 3f); Pad(teamsRow, _infoMini ? 5f : 8f, _infoMini ? 2f : 3f);
            if (_weblookOn) StyleWebColBand(teamsRow, look);
            _infoHomeMark = new VisualElement { pickingMode = PickingMode.Ignore }; _infoHomeMark.style.width = new StyleLength(4f); _infoHomeMark.style.height = new StyleLength(14f); _infoHomeMark.style.marginRight = new StyleLength(5f); Round(_infoHomeMark, 1.5f);
            float tkFs = _infoMini ? Mathf.Max(12.5f, minFs) : _weblookOn ? 15f : 18f;
            _infoHomeClub = GoalLabel("", tkFs, look.Text, bold: true); _infoHomeClub.style.flexGrow = _infoHomeClub.style.flexShrink = new StyleFloat(1f);
            var vsLbl = GoalLabel(_infoMini ? "·" : "VS", _infoMini ? tagFs : _weblookOn ? 14.5f : 18f, look.Dim, bold: true); vsLbl.style.marginLeft = vsLbl.style.marginRight = new StyleLength(_infoMini ? 4f : 8f);
            _infoAwayClub = GoalLabel("", tkFs, look.Dim, bold: _weblookOn); _infoAwayClub.style.flexGrow = _infoAwayClub.style.flexShrink = new StyleFloat(1f); Try(() => _infoAwayClub.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
            _infoAwayMark = new VisualElement { pickingMode = PickingMode.Ignore }; _infoAwayMark.style.width = new StyleLength(4f); _infoAwayMark.style.height = new StyleLength(14f); _infoAwayMark.style.marginLeft = new StyleLength(5f); Round(_infoAwayMark, 2f);
            _infoVs = vsLbl; _infoVsCache = null; _infoVsFs = _infoMini ? tagFs : _weblookOn ? 14.5f : 18f; _infoVsScFs = tkFs + 1f;   // info-score-v1 (jacob 12-14 17:17 KST "위에 점수도 나오게 팀 이름 옆에")
            teamsRow.Add(_infoHomeMark); teamsRow.Add(_infoHomeClub); teamsRow.Add(vsLbl); teamsRow.Add(_infoAwayClub); teamsRow.Add(_infoAwayMark);
            _infoStatsPage.Add(teamsRow);
            for (int i = 0; i < InfoMaxStats; i++)
            {
                var wrap = new VisualElement { pickingMode = PickingMode.Ignore };
                wrap.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                wrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
                wrap.style.marginTop = new StyleLength(i == 0 ? 0f : _infoMini ? 2f : 3f);

                var line = new VisualElement { pickingMode = PickingMode.Ignore };
                line.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                line.style.alignItems = new StyleEnum<Align>(Align.Center);
                line.style.height = new StyleLength(mRow);
                float vFs = _infoMini ? Mathf.Max(15.5f, minFs) : _weblookOn ? 16f : 19f, kFs = _infoMini ? Mathf.Max(14f, minFs) : _weblookOn ? 14.5f : 18f;
                float sideValW = _infoMini ? Mathf.Max(40f, minFs * 2.45f) : 44f;
                _infoStatH[i] = GoalLabel("", vFs, look.Text, bold: true); _infoStatH[i].style.width = new StyleLength(sideValW);
                _infoStatK[i] = GoalLabel("", kFs, look.Dim, bold: _weblookOn); _infoStatK[i].style.flexGrow = new StyleFloat(1f);
                Try(() => _infoStatK[i].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                _infoStatA[i] = GoalLabel("", vFs, look.Text, bold: true); _infoStatA[i].style.width = new StyleLength(sideValW);
                Try(() => _infoStatA[i].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
                line.Add(_infoStatH[i]); line.Add(_infoStatK[i]); line.Add(_infoStatA[i]);

                var bars = new VisualElement { pickingMode = PickingMode.Ignore };
                bars.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                bars.style.height = new StyleLength(_infoMini ? 3.5f : 4f);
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
            float tPosW = _infoMini ? Mathf.Max(22f, minFs * 1.35f) : 28f, tArrW = _infoMini ? 14f : 22f;
            float tPlW = _infoMini ? Mathf.Max(28f, minFs * 2.0f) : 34f, tPtW = _infoMini ? Mathf.Max(32f, minFs * 2.05f) : 42f;
            float tHdrFs = _infoMini ? tagFs : 13.5f, tCellFs = _infoMini ? Mathf.Max(14.5f, minFs) : (_weblookOn ? 15f : 18f);
            if (_weblookOn || _infoMini) {
                var th = new VisualElement { pickingMode = PickingMode.Ignore }; th.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); th.style.alignItems = new StyleEnum<Align>(Align.Center); StyleWebColBand(th, look); th.style.marginBottom = new StyleLength(1f);
                var c1 = BuildTableCell(tPosW, look.Dim, true, false); c1.text = "순"; var c2 = BuildTableCell(tArrW, look.Dim, true, false); var c3 = GoalLabel("팀", tHdrFs, look.Dim, true); c3.style.flexGrow = new StyleFloat(1f);
                var c4 = BuildTableCell(tPlW, look.Dim, true, true); c4.text = "경기"; var c5 = BuildTableCell(46f, look.Dim, true, true); c5.text = "득실"; var c6 = BuildTableCell(tPtW, look.Dim, true, true); c6.text = "승점";
                c1.style.fontSize = c4.style.fontSize = c5.style.fontSize = c6.style.fontSize = new StyleLength(tHdrFs);
                c5.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                th.Add(c1); th.Add(c2); th.Add(c3); th.Add(c4); th.Add(c5); th.Add(c6); _infoTablePage.Add(th);
            }
            for (int i = 0; i < InfoTableRows; i++)
            {
                var row = new VisualElement { pickingMode = PickingMode.Ignore };
                row.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                row.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                row.style.alignItems = new StyleEnum<Align>(Align.Center);
                row.style.height = new StyleLength(mRow);
                Pad(row, _infoMini ? 2f : 4f, 0f);
                Round(row, _weblookOn ? 2f : 4f);
                if (_weblookOn) StyleWebHairlineRow(row, look);

                _infoTblPos[i] = BuildTableCell(tPosW, look.Dim, bold: true, rightAlign: false);
                _infoTblArr[i] = BuildTableCell(tArrW, look.Dim, bold: true, rightAlign: false);
                _infoTblTeam[i] = GoalLabel("", tCellFs, look.Text, bold: _weblookOn);
                _infoTblTeam[i].style.flexGrow = _infoTblTeam[i].style.flexShrink = new StyleFloat(1f);
                _infoTblPl[i] = BuildTableCell(tPlW, look.Dim, bold: false, rightAlign: true);
                _infoTblGd[i] = BuildTableCell(46f, look.Dim, bold: false, rightAlign: true);
                _infoTblGd[i].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                _infoTblPts[i] = BuildTableCell(tPtW, look.Text, bold: true, rightAlign: true);
                if (_infoMini) _infoTblPos[i].style.fontSize = _infoTblArr[i].style.fontSize = _infoTblPl[i].style.fontSize = _infoTblPts[i].style.fontSize = new StyleLength(tCellFs);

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

        private VisualElement BuildBarTrack(Color bg, float rightMargin, float leftMargin, bool alignEnd, out VisualElement fill)
        {
            var track = new VisualElement { pickingMode = PickingMode.Ignore };
            track.style.flexGrow = new StyleFloat(1f);
            track.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            track.style.marginRight = new StyleLength(rightMargin);
            track.style.marginLeft = new StyleLength(leftMargin);
            track.style.backgroundColor = new StyleColor(bg); track.style.height = new StyleLength(5f); Round(track, 2.5f);
            if (alignEnd) Try(() => track.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd));
            fill = new VisualElement { pickingMode = PickingMode.Ignore }; fill.style.height = new StyleLength(5f); fill.style.width = new StyleLength(0f); Round(fill, 2.5f);
            track.Add(fill);
            return track;
        }

        private Label BuildTableCell(float width, Color color, bool bold, bool rightAlign)
        {
            var cell = GoalLabel("", _weblookOn ? 15f : 18f, color, bold);
            cell.style.width = new StyleLength(width);
            cell.style.flexShrink = new StyleFloat(0f);
            if (rightAlign) Try(() => cell.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
            return cell;
        }

        private static string FormatStatNumber(double v, byte decimals, bool percent)
        {
            if (decimals > 0) return v.ToString("0.0", CultureInfo.InvariantCulture);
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
            _mvInfo.Detach(); _infoHolder = _infoCard = _infoTopBand = _infoPagePill = _infoPagePillTbl = _infoHomeMark = _infoAwayMark = _infoStatsPage = _infoTablePage = null;
            _infoHeaderTitle = _infoHeaderPage = _infoHeaderPageTbl = _infoFoldLbl = _infoHomeClub = _infoAwayClub = null;
            _infoBuiltPlace = null; _infoVisible = false; _infoShownPage = -1;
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
