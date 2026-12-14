using System;
using System.Diagnostics;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-boardskin-v1: mixed competition scoreboard skin ('combo') with 5 solid competition palettes
    /// (league, cup, cont, derby, po), club-color split + kit chips, 6x10 red-card bars, optional UserBg top-row image,
    /// 15 s rotating bottom info line, and 2 s our-goal yellow flash. Consumes <see cref="TryGetBoardCtx"/> only.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const double ComboCtxPollSec = 0.5, ComboInfoRotateSec = 15.0, ComboGoalFlashSec = 2.0;

        private struct ComboPalette
        {
            public Color Border, TagBg, TagFg, ScoreBg, ScoreFg, ClockBg, ClockFg, PillBg, PillFg, BotBg, BotSep, BotFg;
        }

        private VisualElement _cbHomeCrest, _cbAwayCrest;   // combo-crest-v1
        private VisualElement _cbCompLogo; private bool _cbFlashing;   // combo-complogo-v1
        private VisualElement _cbOuter, _cbTopRow, _cbTagCell, _cbHomeCell, _cbHomeKit, _cbScoreCell, _cbAwayCell, _cbAwayKit, _cbClockCell, _cbBotRow;
        private readonly VisualElement[] _cbHomeReds = new VisualElement[3], _cbAwayReds = new VisualElement[3];
        private Label _cbTagLbl, _cbHomeName, _cbHsLbl, _cbDashLbl, _cbAsLbl, _cbAwayName, _cbClockLbl, _cbPillLbl, _cbInfoLbl;

        private InFmBoardCtx _cbLastCtx;
        private Texture2D _cbAppliedUserBg;
        private DateTime _cbNextCtxAt = DateTime.MinValue, _cbMatchStart = DateTime.MinValue, _cbFlashUntil = DateTime.MinValue;
        private string _cbMatchHome, _cbMatchAway, _cbMinRaw, _cbPerRaw;
        private string _cbTagCache, _cbHomeCache, _cbHsCache, _cbAsCache, _cbAwayCache, _cbClockCache, _cbPillCache, _cbInfoCache, _cbFlashLine;
        private int _cbAppliedVersion = -1, _cbInfoIdx = -1, _cbPrevOurGoals = -1, _cbOurGoalFloor;
        private int _cbHsInt = -999, _cbAsInt = -999, _cbHomeRedsCount = -1, _cbAwayRedsCount = -1;
        private bool _cbMineHome, _cbMineSet, _cbNamesSet, _cbWasFlashing, _cbFlashResolved, _cbFlashLineDirty, _cbUserBgApplied;

        private float ComboEffectiveScale()
        {
            float bScale = InFmCfg.ScaleFactor("bar") * (_uiThin && !_moveBroken ? 1.12f : 1f);
            // combo-big-v1 (jacob 19:39 '스코어보드 너무 작아졌고'): sizes are drawn as X / eff, so dividing by 1.3 draws the combo board 30 % bigger (old bar size + jacob's +15 %).
            return Mathf.Max(0.25f, PpPanelScale() * bScale) / 1.3f;
        }

        private static ComboPalette ResolveComboPalette(string kind)
        {
            switch ((kind ?? "league").Trim().ToLowerInvariant())
            {
                case "cup":
                    return new ComboPalette
                    {
                        Border = Pc(78, 84, 96),
                        TagBg = Pc(230, 233, 239), TagFg = Pc(22, 24, 29),
                        ScoreBg = Pc(230, 233, 239), ScoreFg = Pc(18, 20, 24),
                        ClockBg = Pc(29, 32, 38), ClockFg = Color.white,
                        PillBg = Pc(230, 233, 239), PillFg = Pc(22, 24, 29),
                        BotBg = Pc(23, 26, 31), BotSep = Pc(52, 58, 68), BotFg = Pc(222, 227, 235),
                    };
                case "cont":
                    return new ComboPalette
                    {
                        Border = Pc(45, 72, 130),
                        TagBg = Pc(28, 57, 125), TagFg = Pc(235, 242, 255),
                        ScoreBg = Pc(16, 27, 56), ScoreFg = Pc(162, 201, 255),
                        ClockBg = Pc(19, 32, 66), ClockFg = Color.white,
                        PillBg = Pc(42, 82, 168), PillFg = Color.white,
                        BotBg = Pc(14, 23, 48), BotSep = Pc(36, 58, 106), BotFg = Pc(206, 220, 248),
                    };
                case "derby":
                    return new ComboPalette
                    {
                        Border = Pc(186, 42, 54),
                        TagBg = Pc(201, 42, 53), TagFg = Color.white,
                        ScoreBg = Pc(28, 17, 20), ScoreFg = Pc(255, 164, 172),
                        ClockBg = Pc(34, 20, 24), ClockFg = Color.white,
                        PillBg = Pc(201, 42, 53), PillFg = Color.white,
                        BotBg = Pc(24, 15, 18), BotSep = Pc(82, 30, 37), BotFg = Pc(238, 214, 218),
                    };
                case "po":
                    return new ComboPalette
                    {
                        Border = Pc(38, 118, 74),
                        TagBg = Pc(31, 122, 73), TagFg = Pc(236, 255, 244),
                        ScoreBg = Pc(17, 31, 24), ScoreFg = Pc(110, 231, 160),
                        ClockBg = Pc(22, 38, 29), ClockFg = Color.white,
                        PillBg = Pc(31, 122, 73), PillFg = Color.white,
                        BotBg = Pc(16, 27, 21), BotSep = Pc(36, 78, 54), BotFg = Pc(206, 234, 216),
                    };
                default: // "league"
                    return new ComboPalette
                    {
                        Border = Pc(48, 50, 56),
                        TagBg = Pc(242, 177, 52), TagFg = Pc(20, 17, 12),
                        ScoreBg = Pc(22, 22, 22), ScoreFg = Pc(242, 177, 52),
                        ClockBg = Pc(27, 28, 32), ClockFg = Color.white,
                        PillBg = Pc(242, 177, 52), PillFg = Pc(20, 17, 12),
                        BotBg = Pc(20, 21, 24), BotSep = Pc(40, 42, 48), BotFg = Pc(218, 222, 230),
                    };
            }
        }

        private static string DefaultComboTag(string kind)
        {
            switch ((kind ?? "league").Trim().ToLowerInvariant())
            {
                case "cup": return "컵";
                case "cont": return "★ 대륙";
                case "derby": return "더비";
                case "po": return "PO 결승";
                default: return "리그";
            }
        }

        private void BuildComboBoardContent(VisualElement box, InFmLook look, Color edge)
        {
            long t0 = Stopwatch.GetTimestamp();
            _sbPaintCbs.Clear();
            _sbskinBuilt = "combo";
            ResetComboBoardState();

            float eff = ComboEffectiveScale();
            float minFs = 12f / eff;
            float tagFs = Mathf.Max(12.2f / eff, minFs);
            float teamFs = Mathf.Max(15.0f / eff, minFs + 1.5f);
            float scoreFs = Mathf.Max(18.2f / eff, minFs + 3.5f);

            // 1080p actual heights: top row ~34 px, bottom row ~20 px; expands slightly if 720p 12 px floor needs headroom.
            float topH = Mathf.Max(34f / eff, minFs + 12f);
            float botH = Mathf.Max(20f / eff, minFs + 6f);
            float kitW = Mathf.Max(3.5f, 4f / eff), kitH = Mathf.Max(14f, 16f / eff);
            float redW = Mathf.Max(5.5f, 6f / eff), redH = Mathf.Max(9.5f, 10f / eff);

            box.style.paddingLeft = box.style.paddingRight = box.style.paddingTop = box.style.paddingBottom = new StyleLength(0f);
            box.style.borderTopWidth = box.style.borderRightWidth = box.style.borderBottomWidth = box.style.borderLeftWidth = new StyleFloat(1f);
            box.style.backgroundColor = new StyleColor(Pc(22, 22, 22));
            Round(box, 3f);

            _barTopBand = new VisualElement { pickingMode = PickingMode.Ignore };
            _barTopBand.style.display = DisplayStyle.None;
            box.Add(_barTopBand);

            _cbOuter = new VisualElement { pickingMode = PickingMode.Ignore };
            _cbOuter.style.flexDirection = FlexDirection.Column;
            _cbOuter.style.alignItems = new StyleEnum<Align>(Align.Stretch);

            if (!_moveBroken)
            {
                box.Add(_mvBar.BuildHandleBar(this, _barHolder, box, look, "점수판", _barPlace == "tr",
                    _barPlace == "tc" ? CentreX(420f) : BarSideX, BarTopY, 420f,
                    f => { if (_cbOuter != null) _cbOuter.style.display = f ? DisplayStyle.None : DisplayStyle.Flex; }));
            }

            // Top row: 대회 꼬리표 | 우리 구단 색 칸(유니폼 칩) BRA | 점수 | 상대 칸 STO(레드카드 막대, 칩) | 시계 [+알약]
            _cbTopRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _cbTopRow.style.flexDirection = FlexDirection.Row;
            _cbTopRow.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            _cbTopRow.style.height = _cbTopRow.style.minHeight = new StyleLength(topH);

            _cbTagCell = MakeComboCell(10f / eff);
            _cbTagLbl = GoalLabel("리그", tagFs, Pc(20, 17, 12), bold: true);
            // combo-complogo-v1 (jacob 20:16 '컵 자리에 대회 로고'): the competition logo from his FM logo pack (same art as the web
            // board's /img/complogo) fills the tag cell; the text tag stays as fallback and for the GOAL flash.
            _cbCompLogo = new Image { pickingMode = PickingMode.Ignore };   // Image keeps the logo aspect (ScaleToFit)
            _cbCompLogo.style.width = _cbCompLogo.style.height = new StyleLength(topH - 4f);
            _cbCompLogo.style.flexShrink = new StyleFloat(0f);
            _cbCompLogo.style.display = DisplayStyle.None;
            _cbTagCell.Add(_cbCompLogo);
            _cbTagCell.Add(_cbTagLbl);

            _cbHomeCell = MakeComboCell(9f / eff);
            _cbHomeCell.style.borderLeftWidth = new StyleFloat(1f);
            _cbHomeCell.style.borderLeftColor = new StyleColor(new Color(0f, 0f, 0f, 0.28f));
            _cbHomeKit = MakeComboKitChip(kitW, kitH, 0f, 7f / eff);
            _cbHomeName = GoalLabel("", teamFs, Color.white, bold: true);
            // combo-crest-v1 (jacob 17:32 '로고 더 키우자 · 정사각형이 네모 꽉차게'): the club crest fills the row square (row − 4);
            // the kit chip stays as the stand-in while no crest picture exists.
            float crestPx = topH - 4f;
            _cbHomeCrest = BuildCrestSlot(look, 0f, 7f / eff, minFs, out _sbHomeLogo, out _sbHomeIniBox, out _sbHomeIni, crestPx);
            _cbAwayCrest = BuildCrestSlot(look, 7f / eff, 0f, minFs, out _sbAwayLogo, out _sbAwayIniBox, out _sbAwayIni, crestPx);
            _cbHomeCrest.style.display = _cbAwayCrest.style.display = DisplayStyle.None;
            _cbHomeCell.Add(_cbHomeCrest);
            _cbHomeCell.Add(_cbHomeKit);
            _cbHomeCell.Add(_cbHomeName);
            for (int i = 0; i < 3; i++)
            {
                _cbHomeReds[i] = MakeComboRedBar(redW, redH, 4.5f / eff, 0f);
                _cbHomeCell.Add(_cbHomeReds[i]);
            }

            _cbScoreCell = MakeComboCell(12f / eff);
            _cbScoreCell.style.minWidth = new StyleLength(68f / eff);
            _cbScoreCell.style.borderLeftWidth = _cbScoreCell.style.borderRightWidth = new StyleFloat(1f);
            _cbScoreCell.style.borderLeftColor = _cbScoreCell.style.borderRightColor = new StyleColor(new Color(0f, 0f, 0f, 0.35f));
            _cbHsLbl = GoalLabel("0", scoreFs, Pc(242, 177, 52), bold: true);
            _cbDashLbl = GoalLabel("–", teamFs, Pc(242, 177, 52), bold: true);
            _cbDashLbl.style.marginLeft = _cbDashLbl.style.marginRight = new StyleLength(5.5f / eff);
            _cbAsLbl = GoalLabel("0", scoreFs, Pc(242, 177, 52), bold: true);
            _cbScoreCell.Add(_cbHsLbl); _cbScoreCell.Add(_cbDashLbl); _cbScoreCell.Add(_cbAsLbl);

            _cbAwayCell = MakeComboCell(9f / eff);
            _cbAwayName = GoalLabel("", teamFs, Color.white, bold: true);
            _cbAwayCell.Add(_cbAwayName);
            for (int i = 0; i < 3; i++)
            {
                _cbAwayReds[i] = MakeComboRedBar(redW, redH, 4.5f / eff, 0f);
                _cbAwayCell.Add(_cbAwayReds[i]);
            }
            _cbAwayKit = MakeComboKitChip(kitW, kitH, 7f / eff, 0f);
            _cbAwayCell.Add(_cbAwayKit);
            _cbAwayCell.Add(_cbAwayCrest);

            _cbClockCell = MakeComboCell(10f / eff);
            _cbClockCell.style.borderLeftWidth = new StyleFloat(1f);
            _cbClockCell.style.borderLeftColor = new StyleColor(new Color(1f, 1f, 1f, 0.08f));
            _cbClockLbl = GoalLabel("", teamFs, Color.white, bold: true);
            _cbPillLbl = GoalLabel("", tagFs, Pc(20, 17, 12), bold: true);
            _cbPillLbl.style.marginLeft = new StyleLength(6f / eff);
            _cbPillLbl.style.display = DisplayStyle.None;
            Round(_cbPillLbl, 2.5f);
            Pad(_cbPillLbl, 5.5f / eff, 1f / eff);
            _cbClockCell.Add(_cbClockLbl);
            _cbClockCell.Add(_cbPillLbl);

            _cbTopRow.Add(_cbTagCell);
            _cbTopRow.Add(_cbHomeCell);
            _cbTopRow.Add(_cbScoreCell);
            _cbTopRow.Add(_cbAwayCell);
            _cbTopRow.Add(_cbClockCell);
            _cbOuter.Add(_cbTopRow);

            // Bottom row: 정보 한 줄 (rotates every 15 s; shows scorer line during 2 s our-goal flash)
            _cbBotRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _cbBotRow.style.flexDirection = FlexDirection.Row;
            _cbBotRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            _cbBotRow.style.height = _cbBotRow.style.minHeight = new StyleLength(botH);
            _cbBotRow.style.paddingLeft = _cbBotRow.style.paddingRight = new StyleLength(10f / eff);
            _cbBotRow.style.borderTopWidth = new StyleFloat(1f);
            _cbBotRow.style.display = DisplayStyle.None;
            _cbInfoLbl = GoalLabel("", tagFs, Pc(218, 222, 230), bold: true);
            _cbInfoLbl.style.flexGrow = _cbInfoLbl.style.flexShrink = new StyleFloat(1f);
            _cbInfoLbl.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
            Try(() => _cbInfoLbl.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap));
            _cbBotRow.Add(_cbInfoLbl);
            _cbOuter.Add(_cbBotRow);

            box.Add(_cbOuter);
            _sbskinBuilds++;
            _sbskinTicks += Stopwatch.GetTimestamp() - t0;
        }

        private static VisualElement MakeComboCell(float padX)
        {
            var c = new VisualElement { pickingMode = PickingMode.Ignore };
            c.style.flexDirection = FlexDirection.Row;
            c.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => c.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            c.style.paddingLeft = c.style.paddingRight = new StyleLength(padX);
            c.style.flexShrink = new StyleFloat(0f);
            return c;
        }

        private static VisualElement MakeComboKitChip(float w, float h, float ml, float mr)
        {
            var chip = new VisualElement { pickingMode = PickingMode.Ignore };
            chip.style.width = new StyleLength(w);
            chip.style.height = new StyleLength(h);
            chip.style.marginLeft = new StyleLength(ml);
            chip.style.marginRight = new StyleLength(mr);
            chip.style.flexShrink = new StyleFloat(0f);
            chip.style.backgroundColor = new StyleColor(Color.white);
            Round(chip, 1f);
            return chip;
        }

        private static VisualElement MakeComboRedBar(float w, float h, float ml, float mr)
        {
            var bar = new VisualElement { pickingMode = PickingMode.Ignore };
            bar.style.display = DisplayStyle.None;
            bar.style.width = new StyleLength(w);
            bar.style.height = new StyleLength(h);
            bar.style.marginLeft = new StyleLength(ml);
            bar.style.marginRight = new StyleLength(mr);
            bar.style.flexShrink = new StyleFloat(0f);
            bar.style.backgroundColor = new StyleColor(Pc(239, 48, 56));
            bar.style.borderTopWidth = bar.style.borderRightWidth = bar.style.borderBottomWidth = bar.style.borderLeftWidth = new StyleFloat(0.75f);
            bar.style.borderTopColor = bar.style.borderRightColor = bar.style.borderBottomColor = bar.style.borderLeftColor = new StyleColor(new Color(1f, 0.92f, 0.92f, 0.65f));
            Round(bar, 1f);
            return bar;
        }

        /// <summary>combo-crest-v1: crest pictures come from the same decode as the band skin; with none, the kit chip shows.</summary>
        private void SyncComboCrests(LiveMatch.Detail det, string home, string away, bool mineHome)
        {
            if (_cbHomeCrest == null || _cbAwayCrest == null) return;
            string mk = (home ?? "") + "|" + (away ?? "") + "|" + (det?.date ?? "");
            if (_sbLogoMatchKey != null && _sbLogoMatchKey != mk) ClearBarLogos();
            _sbLogoMatchKey = mk; PumpBarLogoDecode(mk, det, home, away, mineHome);
            ApplyBarLogoTextures();
            bool h = _sbTex[0] != null, a = _sbTex[1] != null;
            var hd = h ? DisplayStyle.Flex : DisplayStyle.None; var ad = a ? DisplayStyle.Flex : DisplayStyle.None;
            if (_cbHomeCrest.style.display.value != hd) { _cbHomeCrest.style.display = hd; if (_cbHomeKit != null) _cbHomeKit.style.display = h ? DisplayStyle.None : DisplayStyle.Flex; }
            if (_cbAwayCrest.style.display.value != ad) { _cbAwayCrest.style.display = ad; if (_cbAwayKit != null) _cbAwayKit.style.display = a ? DisplayStyle.None : DisplayStyle.Flex; }
            SyncComboCompLogo();
        }

        private Texture2D _cbCompLogoTex;
        private void SyncComboCompLogo()
        {
            if (_cbCompLogo == null || _cbTagLbl == null) return;
            var tex = _sbTex[2];
            if (tex != null && !ReferenceEquals(tex, _cbCompLogoTex)) { SetPicture(_cbCompLogo, tex); _cbCompLogoTex = tex; }
            bool logo = tex != null && !_cbFlashing;
            var ld = logo ? DisplayStyle.Flex : DisplayStyle.None; var td = logo ? DisplayStyle.None : DisplayStyle.Flex;
            if (_cbCompLogo.style.display.value != ld) _cbCompLogo.style.display = ld;
            if (_cbTagLbl.style.display.value != td) _cbTagLbl.style.display = td;
        }

        private void InspectComboBoard(DateTime now,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c,
            int hs, int @as)
        {
            if (_cbTopRow == null) return;

            if (c.Home != _cbMatchHome || c.Away != _cbMatchAway)
            {
                _cbMatchHome = c.Home; _cbMatchAway = c.Away; _cbMatchStart = now;
                _cbPrevOurGoals = -1;
                _cbOurGoalFloor = LiveMatch.LastGoalNow(c.MineHome)?.Count ?? 0;
                _cbFlashUntil = DateTime.MinValue; _cbFlashLine = null; _cbFlashResolved = _cbFlashLineDirty = false;
                _cbAppliedVersion = -1; _cbInfoIdx = -1; _cbMineSet = _cbNamesSet = false;
                _cbMinRaw = _cbPerRaw = null; _cbHsInt = _cbAsInt = -999; _cbHomeRedsCount = _cbAwayRedsCount = -1;
            }

            if (!_cbNamesSet)
            {
                _cbNamesSet = true;
                SetBarText(_cbHomeName, ref _cbHomeCache, Short3Club(c.Home));
                SetBarText(_cbAwayName, ref _cbAwayCache, Short3Club(c.Away));
            }

            // Our-goal 2 s flash trigger (opponent goal updates score only with zero flash).
            int ourGoals = c.MineHome ? hs : @as;
            if (_cbPrevOurGoals >= 0 && ourGoals >= 0)
            {
                if (ourGoals > _cbPrevOurGoals)
                {
                    _cbOurGoalFloor = Math.Max(_cbOurGoalFloor, _cbPrevOurGoals);
                    _cbFlashUntil = now.AddSeconds(ComboGoalFlashSec);
                    _cbFlashResolved = false;
                    UpdateComboFlashScorerLine(c);
                }
                else if (ourGoals < _cbPrevOurGoals)
                {
                    _cbFlashUntil = DateTime.MinValue;
                    _cbOurGoalFloor = Math.Min(_cbOurGoalFloor, LiveMatch.LastGoalNow(c.MineHome)?.Count ?? ourGoals);
                }
            }
            if (ourGoals >= 0) _cbPrevOurGoals = ourGoals;

            bool flashing = now < _cbFlashUntil;
            if (flashing && !_cbFlashResolved) UpdateComboFlashScorerLine(c);

            // Score digits: write only when integer score changes.
            if (hs != _cbHsInt) { _cbHsInt = hs; SetBarText(_cbHsLbl, ref _cbHsCache, hs >= 0 ? ScoreText(hs) : "-"); }
            if (@as != _cbAsInt) { _cbAsInt = @as; SetBarText(_cbAsLbl, ref _cbAsCache, @as >= 0 ? ScoreText(@as) : "-"); }

            // Clock: write only when minute or period string changes.
            if (c.Min != _cbMinRaw || c.Period != _cbPerRaw)
            {
                _cbMinRaw = c.Min; _cbPerRaw = c.Period;
                string korPer = FormatKoreanPeriod(c.Period, c.Min);
                string clk = korPer == "승부차기" ? "PK" : FormatBoardClock(c.Min, korPer);
                SetBarText(_cbClockLbl, ref _cbClockCache, clk);
                _cbClockLbl.style.display = clk.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
            }

            // Red cards: up to 3 6x10 bars next to each team code.
            var (hReds, aReds) = LiveMatch.RedCardsNow();
            int hClamp = hReds < 0 ? 0 : (hReds > 3 ? 3 : hReds);
            int aClamp = aReds < 0 ? 0 : (aReds > 3 ? 3 : aReds);
            if (hClamp != _cbHomeRedsCount)
            {
                _cbHomeRedsCount = hClamp;
                for (int i = 0; i < 3; i++) _cbHomeReds[i].style.display = i < hClamp ? DisplayStyle.Flex : DisplayStyle.None;
            }
            if (aClamp != _cbAwayRedsCount)
            {
                _cbAwayRedsCount = aClamp;
                for (int i = 0; i < 3; i++) _cbAwayReds[i].style.display = i < aClamp ? DisplayStyle.Flex : DisplayStyle.None;
            }

            // Poll CONTRACT TryGetBoardCtx every 0.5 s (0 allocations); rewrite labels/colors only when Version or state changes.
            if (_cbLastCtx == null || now >= _cbNextCtxAt)
            {
                _cbNextCtxAt = now.AddSeconds(ComboCtxPollSec);
                if (TryGetBoardCtx(out var fresh) && fresh != null) _cbLastCtx = fresh;
            }
            ApplyComboVisualState(_cbLastCtx, c.MineHome, flashing, now);
            SetBarVisible(true);
        }

        private void TickComboBoardFrame(DateTime now)
        {
            if (!_cbWasFlashing || now < _cbFlashUntil || _cbTopRow == null) return;
            ApplyComboVisualState(_cbLastCtx, _cbMineHome, flashing: false, now);
        }

        private void ApplyComboVisualState(InFmBoardCtx ctx, bool mineHome, bool flashing, DateTime now)
        {
            int ver = ctx?.Version ?? 0;
            bool verOrSideChanged = ver != _cbAppliedVersion || !_cbMineSet || _cbMineHome != mineHome;
            bool flashChanged = flashing != _cbWasFlashing;
            bool userBgChanged = !ReferenceEquals(ctx?.UserBg, _cbAppliedUserBg);

            if (verOrSideChanged || flashChanged || userBgChanged)
            {
                _cbAppliedVersion = ver;
                _cbMineHome = mineHome;
                _cbMineSet = true;
                _cbWasFlashing = flashing;

                string kind = ctx?.Kind ?? "league";
                var pal = ResolveComboPalette(kind);
                Color yellow = Pc(242, 177, 52), darkInk = Pc(20, 17, 12);

                // UserBg stretches across the top row; when present (and not flashing), child fills clear so the image shows through.
                var ubg = ctx?.UserBg;
                if (userBgChanged)
                {
                    _cbAppliedUserBg = ubg;
                    if (ubg != null)
                    {
                        Try(() => _cbTopRow.style.backgroundImage = new StyleBackground(ubg));
                        _cbUserBgApplied = true;
                    }
                    else if (_cbUserBgApplied)
                    {
                        Try(() => _cbTopRow.style.backgroundImage = new StyleBackground(StyleKeyword.None));
                        _cbUserBgApplied = false;
                    }
                }
                bool hasBg = ubg != null;

                Color borderCol = flashing ? yellow : pal.Border;
                _barBox.style.borderTopColor = _barBox.style.borderRightColor = _barBox.style.borderBottomColor = _barBox.style.borderLeftColor = new StyleColor(borderCol);

                Color tagBg = flashing ? yellow : (hasBg ? Color.clear : pal.TagBg);
                Color tagFg = flashing ? darkInk : (hasBg ? Color.white : pal.TagFg);
                _cbTagCell.style.backgroundColor = new StyleColor(tagBg);
                _cbTagLbl.style.color = new StyleColor(tagFg);
                string rawTag = !string.IsNullOrWhiteSpace(ctx?.Tag) ? ctx.Tag : DefaultComboTag(kind);
                SetBarText(_cbTagLbl, ref _cbTagCache, flashing ? "GOAL" : rawTag);
                if (_cbFlashing != flashing) { _cbFlashing = flashing; SyncComboCompLogo(); }

                Color defOur = ResolveBarSkinLook("band").ResolveClubEdge(TryGetOurClubColor());
                Color ourCol = ctx != null && ctx.OurColor.a > 0.01f ? SolidColor(ctx.OurColor) : SolidColor(defOur);
                Color oppCol = ctx != null && ctx.OppColor.a > 0.01f ? SolidColor(ctx.OppColor) : Pc(44, 78, 138);
                Color ourKit = ctx != null && ctx.OurKit.a > 0.01f ? SolidColor(ctx.OurKit) : Color.white;
                Color oppKit = ctx != null && ctx.OppKit.a > 0.01f ? SolidColor(ctx.OppKit) : Color.white;

                Color hCol = mineHome ? ourCol : oppCol, aCol = mineHome ? oppCol : ourCol;
                Color hKit = mineHome ? ourKit : oppKit, aKit = mineHome ? oppKit : ourKit;
                _cbHomeCell.style.backgroundColor = new StyleColor(hasBg ? Color.clear : hCol);
                _cbAwayCell.style.backgroundColor = new StyleColor(hasBg ? Color.clear : aCol);
                _cbHomeKit.style.backgroundColor = new StyleColor(hKit);
                _cbAwayKit.style.backgroundColor = new StyleColor(aKit);
                _cbHomeName.style.color = new StyleColor(hasBg ? Color.white : EnsureContrast(Color.white, hCol, 4.5f, RelLum(hCol) > 0.42f));
                _cbAwayName.style.color = new StyleColor(hasBg ? Color.white : EnsureContrast(Color.white, aCol, 4.5f, RelLum(aCol) > 0.42f));

                Color scBg = flashing ? yellow : (hasBg ? Color.clear : pal.ScoreBg);
                Color scFg = flashing ? darkInk : (hasBg ? yellow : pal.ScoreFg);
                _cbScoreCell.style.backgroundColor = new StyleColor(scBg);
                _cbHsLbl.style.color = _cbDashLbl.style.color = _cbAsLbl.style.color = new StyleColor(scFg);

                _cbClockCell.style.backgroundColor = new StyleColor(hasBg ? Color.clear : pal.ClockBg);
                _cbClockLbl.style.color = new StyleColor(pal.ClockFg);

                string pill = ctx?.Pill ?? "";
                SetBarText(_cbPillLbl, ref _cbPillCache, pill);
                bool showPill = pill.Length > 0;
                _cbPillLbl.style.display = showPill ? DisplayStyle.Flex : DisplayStyle.None;
                if (showPill)
                {
                    _cbPillLbl.style.backgroundColor = new StyleColor(pal.PillBg);
                    _cbPillLbl.style.color = new StyleColor(pal.PillFg);
                }

                _cbBotRow.style.backgroundColor = new StyleColor(flashing ? Pc(24, 21, 14) : pal.BotBg);
                _cbBotRow.style.borderTopColor = new StyleColor(flashing ? new Color(yellow.r, yellow.g, yellow.b, 0.45f) : pal.BotSep);
                _cbInfoLbl.style.color = new StyleColor(flashing ? yellow : pal.BotFg);
            }

            // Bottom line rotation (every 15 s) or 2 s our-goal flash line; rewrite text only on change.
            int infoLen = ctx?.Info?.Length ?? 0;
            int infoIdx = infoLen > 0 ? (int)(Math.Max(0.0, (now - _cbMatchStart).TotalSeconds) / ComboInfoRotateSec) % infoLen : -1;
            if (flashing)
            {
                if (flashChanged || _cbFlashLineDirty)
                {
                    _cbFlashLineDirty = false;
                    string fl = _cbFlashLine ?? "";
                    SetBarText(_cbInfoLbl, ref _cbInfoCache, fl);
                    _cbBotRow.style.display = fl.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
                }
            }
            else if (verOrSideChanged || flashChanged || infoIdx != _cbInfoIdx)
            {
                _cbInfoIdx = infoIdx;
                string line = (infoIdx >= 0 && ctx?.Info != null && infoIdx < ctx.Info.Length) ? (ctx.Info[infoIdx] ?? "") : "";
                SetBarText(_cbInfoLbl, ref _cbInfoCache, line);
                _cbBotRow.style.display = line.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
            }
        }

        private static Color SolidColor(Color c) => new Color(c.r, c.g, c.b, 1f);

        private void UpdateComboFlashScorerLine(
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c)
        {
            var info = LiveMatch.LastGoalNow(c.MineHome);
            string line;
            if (info.HasValue && info.Value.Count > _cbOurGoalFloor && !string.IsNullOrWhiteSpace(info.Value.Scorer))
            {
                _cbOurGoalFloor = info.Value.Count;
                _cbFlashResolved = true;
                var g = info.Value;
                string minTxt = FormatMinute(!string.IsNullOrWhiteSpace(g.Min) ? g.Min : c.Min);
                string who = ShortPerson(g.Scorer);
                if (g.OwnGoal)
                {
                    line = minTxt + " " + who + " (자책)";
                }
                else
                {
                    string ast = !string.IsNullOrWhiteSpace(g.Assist) && !string.Equals(g.Assist.Trim(), g.Scorer.Trim(), StringComparison.OrdinalIgnoreCase)
                        ? " (" + ShortPerson(g.Assist) + ")" : "";
                    int seaN = 0;
                    int mNum = FirstMinuteNumber(!string.IsNullOrWhiteSpace(g.Min) ? g.Min : c.Min);
                    if (mNum >= 0 && InFmFjStore.TryGet(g.Scorer, mNum, out var fj) && (fj?.Sea?.G ?? fj?.Lg?.N) is int fg && fg > 0)
                        seaN = fg;
                    else if (LiveHub.SeasonByName(g.Scorer) is { } sb && sb.Goals >= 0)
                        seaN = sb.Goals + Math.Max(1, LiveMatch.GoalsInMatchBy(c.MineHome, g.Scorer));
                    string seaPart = seaN > 0 ? " · 시즌 " + ScoreText(seaN) + "호" : "";
                    line = minTxt + " " + who + ast + seaPart;
                }
            }
            else
            {
                string minTxt = FormatMinute(c.Min);
                string club = ShortClub(c.MineHome ? c.Home : c.Away);
                line = (minTxt.Length > 0 ? minTxt + " " : "") + club + " 득점";
            }

            if (line != _cbFlashLine)
            {
                _cbFlashLine = line;
                _cbFlashLineDirty = true;
            }
        }

        private void ResetComboBoardRefs()
        {
            _cbHomeCrest = _cbAwayCrest = null;
            _cbCompLogo = null; _cbCompLogoTex = null; _cbFlashing = false; _cbOuter = _cbTopRow = _cbTagCell = _cbHomeCell = _cbHomeKit = _cbScoreCell = _cbAwayCell = _cbAwayKit = _cbClockCell = _cbBotRow = null;
            for (int i = 0; i < 3; i++) _cbHomeReds[i] = _cbAwayReds[i] = null;
            _cbTagLbl = _cbHomeName = _cbHsLbl = _cbDashLbl = _cbAsLbl = _cbAwayName = _cbClockLbl = _cbPillLbl = _cbInfoLbl = null;
            ResetComboBoardState();
        }

        private void ResetComboBoardState()
        {
            _cbAppliedUserBg = null; _cbUserBgApplied = false;
            _cbAppliedVersion = -1; _cbInfoIdx = -1;
            _cbHsInt = _cbAsInt = -999; _cbHomeRedsCount = _cbAwayRedsCount = -1;
            _cbMinRaw = _cbPerRaw = null;
            _cbTagCache = _cbHomeCache = _cbHsCache = _cbAsCache = _cbAwayCache = _cbClockCache = _cbPillCache = _cbInfoCache = null;
            _cbMineSet = _cbNamesSet = _cbWasFlashing = _cbFlashLineDirty = false;
        }
    }
}

#if !INFM_BOARDDATA
namespace SeasonReview
{
    internal sealed class InFmBoardCtx
    {
        public string Kind;      // "league" | "cup" | "cont" | "derby" | "po"
        public string Tag;       // 꼬리표 글자: "리그", "컵", "★ 대륙", "더비", "PO 결승" 등 (FM 글꼴에 있는 글자만)
        public string Pill;      // 시계 옆 작은 알약: "+4", "연장", "승부차기", 없으면 null
        public string[] Info;    // 아래 정보 한 줄 후보 1~3개 (15초마다 돌림), 없으면 빈 배열
        public Color OurColor, OurKit, OppColor, OppKit;   // 구단 색 칸 + 유니폼 칩
        public Texture2D UserBg; // BepInEx\config\yagobi-boards\<Kind>.png (있으면), 없으면 null
        public int Version;      // 내용이 바뀔 때만 +1 (모양 쪽은 이 숫자가 바뀔 때만 글자 다시 씀)
    }

    internal sealed partial class ReportPanel
    {
        private InFmBoardCtx _stubBoardCtx;
        private Color _stubBoardOur, _stubBoardOpp;

        internal bool TryGetBoardCtx(out InFmBoardCtx ctx)
        {
            var look = ResolveBarSkinLook("band");
            Color ourCol = look.ResolveClubEdge(TryGetOurClubColor());
            Color oppCol = Pc(44, 78, 138);
            if (_stubBoardCtx == null)
            {
                _stubBoardCtx = new InFmBoardCtx
                {
                    Kind = "league",
                    Tag = "리그",
                    Pill = null,
                    Info = Array.Empty<string>(),
                    OurColor = ourCol,
                    OurKit = Color.white,
                    OppColor = oppCol,
                    OppKit = Color.white,
                    UserBg = null,
                    Version = 1,
                };
                _stubBoardOur = ourCol;
                _stubBoardOpp = oppCol;
            }
            else if (ourCol != _stubBoardOur || oppCol != _stubBoardOpp)
            {
                _stubBoardOur = _stubBoardCtx.OurColor = ourCol;
                _stubBoardOpp = _stubBoardCtx.OppColor = oppCol;
                _stubBoardCtx.Version++;
            }
            ctx = _stubBoardCtx;
            return true;
        }
    }
}
#endif
