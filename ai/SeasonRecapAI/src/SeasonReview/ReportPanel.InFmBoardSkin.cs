using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Text.RegularExpressions;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// Competition board. Keep the original cell sizing, club kits, crest slots and custom backgrounds.
    /// The competition code colours the tag, secondary chip and highlights. A common body
    /// keeps the score and match clock in the same place at every competition level.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const double ComboCtxPollSec = 0.5, ComboInfoRotateSec = 15.0, ComboGoalFlashSec = 2.0;

        private struct ComboPalette
        {
            public Color TopBg, Border, TagBg, TagFg, ScoreBg, ScoreFg, ClockBg, ClockFg, PillBg, PillFg, BotBg, BotSep, BotFg;
            public string HlHex;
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
        private string _cbTagCache, _cbHomeCache, _cbHsCache, _cbAsCache, _cbAwayCache, _cbClockCache, _cbPillCache, _cbInfoCache, _cbFlashLine, _cbFallbackLine;
        private int _cbAppliedVersion = -1, _cbInfoIdx = -1, _cbPrevOurGoals = -1, _cbOurGoalFloor;
        private int _cbHsInt = -999, _cbAsInt = -999, _cbHomeRedsCount = -1, _cbAwayRedsCount = -1;
        private float _cbTeamPadNorm, _cbTeamPadCrest, _cbClockPadNorm, _cbClockPadPill;
        private bool _cbMineHome, _cbMineSet, _cbNamesSet, _cbWasFlashing, _cbFlashResolved, _cbFlashLineDirty, _cbUserBgApplied, _cbHomeHasCrest, _cbAwayHasCrest;
        private readonly LiveMatch.StatSnap[] _cbStatBuf = new LiveMatch.StatSnap[6];
        private int _cbFixture = -1;
        private ComboNews _cbNews;
        private string _cbNewsLine;
        private HashSet<int> _cbSeen, _cbPrevious, _cbOlder;
        private readonly record struct ComboNews(int Step, int H, int A, bool Held, string Legacy);

        private static readonly Regex ComboHighlightRe = new(
            @"(\d+위(?:\s*[▲▼]\d+)?|시즌\s*\d+호|\d+승\s*\d+무\s*\d+패|\d+\s*:\s*\d+|\d+분|결승|준결승|승격|우승|[▲▼]\d+)",
            RegexOptions.Compiled);

        /// <summary>
        /// Maps a <c>mock/sb2.html</c> CSS pixel value to panel units so that after <c>PpPanelScale()</c> and
        /// <c>_barBox.style.scale</c> (<c>1.15f</c> base), 1080p renders at exact <c>mockPx * 1.3</c> (<c>combo-big-v1</c>).
        /// </summary>
        private static float ComboPx(float mockPx) => (mockPx * 1.3f) / (InFmTextK() * 1.15f);

        private float ComboMinFs()
        {
            float bScale = InFmCfg.ScaleFactor("bar") * (_uiThin && !_moveBroken ? 1.12f : 1f) * 1.15f;
            return 12f / Mathf.Max(0.25f, PpPanelScale() * bScale);
        }

        private static float ComboFs(float mockPx, bool is720, float minFs)
        {
            float u = ComboPx(mockPx);
            return is720 ? Mathf.Max(u, minFs) : u;
        }

        private static ComboPalette ResolveComboPalette(string kind)
        {
            var code = kind.AsSpan().Trim();
            Color mark = Set51.Gold;
            string highlight = "#ffca52";
            if (code.Equals("cup".AsSpan(), StringComparison.OrdinalIgnoreCase))
            { mark = Pc(221, 231, 240); highlight = "#dde7f0"; }
            else if (code.Equals("cont".AsSpan(), StringComparison.OrdinalIgnoreCase))
            { mark = Set51.Sky; highlight = "#84def8"; }
            else if (code.Equals("derby".AsSpan(), StringComparison.OrdinalIgnoreCase))
            { mark = Set51.Red; highlight = "#ff8b86"; }
            else if (code.Equals("po".AsSpan(), StringComparison.OrdinalIgnoreCase))
            { mark = Set51.Mint; highlight = "#78eacf"; }
            return new ComboPalette
            {
                TopBg = Set51.Head, Border = Set51.Line,
                TagBg = mark, TagFg = Set51.Ink,
                ScoreBg = Set51.Ink, ScoreFg = Set51.Gold,
                ClockBg = Set51.Sub, ClockFg = Set51.Mint,
                PillBg = mark, PillFg = Set51.Ink,
                BotBg = Set51.Panel, BotSep = Set51.Line, BotFg = Set51.Muted, HlHex = highlight
            };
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

        private string _cbLookId;
        private void BuildComboBoardContent(VisualElement box, InFmLook look, Color edge)
        {
            long t0 = Stopwatch.GetTimestamp();
            _sbPaintCbs.Clear();
            _sbskinBuilt = "combo";
            ResetComboBoardState();

            bool is720 = PpPanelScale() < 0.74f;
            float minFs = ComboMinFs();
            float tagFs = ComboFs(11f, is720, minFs);
            float pillFs = ComboFs(12f, is720, minFs);
            float infoFs = ComboFs(12.5f, is720, minFs);
            float clkFs = ComboFs(16f, is720, minFs);
            float teamFs = ComboFs(17f, is720, minFs);
            float scoreFs = ComboFs(22f, is720, minFs);

            // sb2.html .top height = 40 px, .info padding = 3px 10px (~22 px total height)
            float topH = is720 ? Mathf.Max(ComboPx(40f), minFs + ComboPx(14f)) : ComboPx(40f);
            float botH = is720 ? Mathf.Max(ComboPx(22f), minFs + ComboPx(7f)) : ComboPx(22f);
            float kitW = Mathf.Max(3.5f, ComboPx(5f)), kitH = Mathf.Max(13f, ComboPx(22f));
            float redW = Mathf.Max(4.5f, ComboPx(6f)), redH = Mathf.Max(7.5f, ComboPx(10f));
            float teamGap = ComboPx(7f);
            _cbTeamPadNorm = ComboPx(11f);
            _cbTeamPadCrest = ComboPx(4f);
            _cbClockPadNorm = ComboPx(10f);
            _cbClockPadPill = ComboPx(6f);

            box.style.paddingLeft = box.style.paddingRight = box.style.paddingTop = box.style.paddingBottom = new StyleLength(0f);
            box.style.borderTopWidth = box.style.borderRightWidth = box.style.borderBottomWidth = box.style.borderLeftWidth = new StyleFloat(1f);
            _cbLookId = null;
            box.style.backgroundColor = new StyleColor(look.Modern ? look.Head : Set51.Head);
            Round(box, ComboPx(5.5f));

            _barTopBand = new VisualElement { pickingMode = PickingMode.Ignore };
            _barTopBand.style.display = DisplayStyle.None;
            box.Add(_barTopBand);

            _cbOuter = new VisualElement { pickingMode = PickingMode.Ignore };
            _cbOuter.style.flexDirection = FlexDirection.Column;
            _cbOuter.style.flexGrow = 1f;
            _cbOuter.style.alignItems = new StyleEnum<Align>(Align.Stretch);

            if (!_moveBroken)
            {
                box.Add(_mvBar.BuildHandleBar(this, _barHolder, box, look, "점수판", _barPlace == "tr",
                    _barPlace == "tc" ? CentreX(420f) : BarSideX, BarTopY, 420f,
                    f => { if (_cbOuter != null) _cbOuter.style.display = f ? DisplayStyle.None : DisplayStyle.Flex; }));
            }

            // Top row: [대회 꼬리표 | 우리 구단 색 칸+엠블럼/유니폼칩 | 점수 | 상대 칸 | 시계+알약]
            _cbTopRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _cbTopRow.style.flexDirection = FlexDirection.Row;
            _cbTopRow.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            _cbTopRow.style.height = _cbTopRow.style.minHeight = new StyleLength(topH);
            _cbTopRow.style.flexGrow = 1f;

            // .ct: padding 0 8px, font 11px weight 900, letter-spacing .04em
            _cbTagCell = MakeComboCell(ComboPx(8f));
            _cbTagLbl = GoalLabel("리그", tagFs, Set51.Ink, bold: true);
            Try(() => _cbTagLbl.style.letterSpacing = new StyleLength(new Length(ComboPx(0.44f), LengthUnit.Pixel)));
            // combo-complogo-v1 (jacob 20:16 '컵 자리에 대회 로고'): the competition logo from his FM logo pack fills the tag cell;
            // the text tag stays as fallback and for the GOAL flash.
            _cbCompLogo = new Image { pickingMode = PickingMode.Ignore };
            _cbCompLogo.style.width = _cbCompLogo.style.height = new StyleLength(Mathf.Max(14f, topH - ComboPx(4f)));
            _cbCompLogo.style.flexShrink = new StyleFloat(0f);
            _cbCompLogo.style.display = DisplayStyle.None;
            _cbTagCell.Add(_cbCompLogo);
            _cbTagCell.Add(_cbTagLbl);

            // .tm (home): padding 0 11px, gap 7px, font 17px weight 900, letter-spacing .03em
            _cbHomeCell = MakeComboCell(_cbTeamPadNorm);
            _cbHomeKit = MakeComboKitChip(kitW, kitH, 0f, teamGap);
            _cbHomeName = GoalLabel("", teamFs, Color.white, bold: true);
            Try(() => _cbHomeName.style.letterSpacing = new StyleLength(new Length(ComboPx(0.51f), LengthUnit.Pixel)));

            // combo-crest-v1: crest fills cell height minus 4 mock px (topH - ComboPx(4f))
            float crestPx = Mathf.Max(16f, topH - ComboPx(4f));
            _cbHomeCrest = BuildCrestSlot(look, 0f, teamGap, minFs, out _sbHomeLogo, out _sbHomeIniBox, out _sbHomeIni, crestPx);
            _cbAwayCrest = BuildCrestSlot(look, teamGap, 0f, minFs, out _sbAwayLogo, out _sbAwayIniBox, out _sbAwayIni, crestPx);
            _cbHomeCrest.style.display = _cbAwayCrest.style.display = DisplayStyle.None;
            _cbHomeCell.Add(_cbHomeCrest);
            _cbHomeCell.Add(_cbHomeKit);
            _cbHomeCell.Add(_cbHomeName);
            for (int i = 0; i < 3; i++)
            {
                _cbHomeReds[i] = MakeComboRedBar(redW, redH, i == 0 ? teamGap : ComboPx(2.5f), 0f);
                _cbHomeCell.Add(_cbHomeReds[i]);
            }

            // .sc: padding 0 12px, font 22px weight 900 (dash same 22px font as sb2.html '2 – 1')
            _cbScoreCell = MakeComboCell(ComboPx(12f));
            _cbHsLbl = GoalLabel("0", scoreFs, Set51.Gold, bold: true);
            _cbDashLbl = GoalLabel("–", scoreFs, Set51.Gold, bold: true);
            _cbDashLbl.style.marginLeft = _cbDashLbl.style.marginRight = new StyleLength(ComboPx(4.5f));
            _cbAsLbl = GoalLabel("0", scoreFs, Set51.Gold, bold: true);
            _cbScoreCell.Add(_cbHsLbl);
            _cbScoreCell.Add(_cbDashLbl);
            _cbScoreCell.Add(_cbAsLbl);

            // .tm (away): padding 0 11px, gap 7px, font 17px weight 900
            _cbAwayCell = MakeComboCell(_cbTeamPadNorm);
            _cbAwayName = GoalLabel("", teamFs, Color.white, bold: true);
            Try(() => _cbAwayName.style.letterSpacing = new StyleLength(new Length(ComboPx(0.51f), LengthUnit.Pixel)));
            _cbAwayCell.Add(_cbAwayName);
            for (int i = 0; i < 3; i++)
            {
                _cbAwayReds[i] = MakeComboRedBar(redW, redH, i == 0 ? teamGap : ComboPx(2.5f), 0f);
                _cbAwayCell.Add(_cbAwayReds[i]);
            }
            _cbAwayKit = MakeComboKitChip(kitW, kitH, teamGap, 0f);
            _cbAwayCell.Add(_cbAwayKit);
            _cbAwayCell.Add(_cbAwayCrest);

            // .clk + .add: clock padding 0 10px, font 16px weight 900; pill 12px weight 900, margin 9px 6px 9px 0, pad 0 5px, radius 2px
            _cbClockCell = MakeComboCell(_cbClockPadNorm);
            _cbClockLbl = GoalLabel("", clkFs, Set51.Mint, bold: true);
            _cbPillLbl = GoalLabel("", pillFs, Set51.Ink, bold: true);
            _cbPillLbl.style.marginLeft = new StyleLength(ComboPx(8f));
            _cbPillLbl.style.height = new StyleLength(Mathf.Max(minFs + ComboPx(4f), topH - ComboPx(18f)));
            _cbPillLbl.style.display = DisplayStyle.None;
            Try(() => _cbPillLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            Round(_cbPillLbl, ComboPx(2f));
            Pad(_cbPillLbl, ComboPx(5f), 0f);
            _cbClockCell.Add(_cbClockLbl);
            _cbClockCell.Add(_cbPillLbl);

            // Preserve the competition badge, actual crests, score, clock and red cards
            // when a side handle changes the width. Only club text may truncate.
            ComboTeamLane(_cbHomeCell, _cbHomeName);
            ComboTeamLane(_cbAwayCell, _cbAwayName);
            _cbTopRow.Add(_cbTagCell);
            _cbTopRow.Add(_cbHomeCell);
            _cbTopRow.Add(_cbScoreCell);
            _cbTopRow.Add(_cbAwayCell);
            _cbTopRow.Add(_cbClockCell);
            _cbOuter.Add(_cbTopRow);

            // Bottom row (.info): inside the same outer frame, padding 3px 10px, font 12.5px weight 700, 1px top divider
            _cbBotRow = new VisualElement { pickingMode = PickingMode.Ignore };
            _cbBotRow.style.flexDirection = FlexDirection.Row;
            _cbBotRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            _cbBotRow.style.minHeight = new StyleLength(botH);
            _cbBotRow.style.flexGrow = .55f;
            _cbBotRow.style.borderLeftWidth = new StyleFloat(ComboPx(2f));
            Pad(_cbBotRow, ComboPx(10f), ComboPx(3f));
            _cbBotRow.style.borderTopWidth = new StyleFloat(1f);
            _cbBotRow.style.display = DisplayStyle.None;
            _cbInfoLbl = GoalLabel("", infoFs, Set51.Muted, bold: true);
            _cbInfoLbl.enableRichText = true;
            _cbInfoLbl.style.flexGrow = _cbInfoLbl.style.flexShrink = new StyleFloat(1f);
            _cbInfoLbl.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
            Try(() => _cbInfoLbl.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap));
            Try(() => _cbInfoLbl.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));
            _cbBotRow.Add(_cbInfoLbl);
            _cbOuter.Add(_cbBotRow);

            box.Add(_cbOuter);
            _sbskinBuilds++;
            _sbskinTicks += Stopwatch.GetTimestamp() - t0;
        }

        private static void ComboTeamLane(VisualElement cell, Label name)
        {
            cell.style.flexGrow = cell.style.flexShrink = new StyleFloat(1f);
            cell.style.borderBottomWidth = new StyleFloat(ComboPx(2f));
            name.style.flexShrink = new StyleFloat(1f);
            name.style.minWidth = new StyleLength(0f);
            name.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
            Try(() => name.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));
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
            Round(chip, ComboPx(1f));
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
            bar.style.backgroundColor = new StyleColor(Pc(238, 51, 51)); // sb2.html .rc #e33
            Round(bar, ComboPx(1f));
            return bar;
        }

        /// <summary>combo-crest-v1: crest fills cell height - 4 px; tighter outer pad on crest side keeps square badge flush.</summary>
        private void SyncComboCrests(LiveMatch.Detail det, string home, string away, bool mineHome)
        {
            if (_cbHomeCrest == null || _cbAwayCrest == null) return;
            string mk = (home ?? "") + "|" + (away ?? "") + "|" + (det?.date ?? "");
            if (_sbLogoMatchKey != null && _sbLogoMatchKey != mk) ClearBarLogos();
            _sbLogoMatchKey = mk;
            PumpBarLogoDecode(mk, det, home, away, mineHome);
            ApplyBarLogoTextures();

            bool h = _sbTex[0] != null, a = _sbTex[1] != null;
            if (h != _cbHomeHasCrest || _cbHomeCrest.style.display.value != (h ? DisplayStyle.Flex : DisplayStyle.None))
            {
                _cbHomeHasCrest = h;
                _cbHomeCrest.style.display = h ? DisplayStyle.Flex : DisplayStyle.None;
                if (_cbHomeKit != null) _cbHomeKit.style.display = h ? DisplayStyle.None : DisplayStyle.Flex;
                if (_cbHomeCell != null) _cbHomeCell.style.paddingLeft = new StyleLength(h ? _cbTeamPadCrest : _cbTeamPadNorm);
            }
            if (a != _cbAwayHasCrest || _cbAwayCrest.style.display.value != (a ? DisplayStyle.Flex : DisplayStyle.None))
            {
                _cbAwayHasCrest = a;
                _cbAwayCrest.style.display = a ? DisplayStyle.Flex : DisplayStyle.None;
                if (_cbAwayKit != null) _cbAwayKit.style.display = a ? DisplayStyle.None : DisplayStyle.Flex;
                if (_cbAwayCell != null) _cbAwayCell.style.paddingRight = new StyleLength(a ? _cbTeamPadCrest : _cbTeamPadNorm);
            }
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

            if (_cbFixture != OverlayMatchSerial || c.Home != _cbMatchHome || c.Away != _cbMatchAway)
            {
                if (_cbFixture != OverlayMatchSerial)
                {
                    _cbFixture = OverlayMatchSerial;
                    var recycle = _cbOlder;
                    _cbOlder = _cbPrevious;
                    _cbPrevious = _cbSeen;
                    _cbSeen = recycle ?? new HashSet<int>();
                    _cbSeen.Clear();
                }
                _cbLastCtx = null; _cbNewsLine = null;
                _cbMatchHome = c.Home; _cbMatchAway = c.Away; _cbMatchStart = now;
                _cbPrevOurGoals = -1;
                _cbOurGoalFloor = LiveMatch.LastGoalNow(c.MineHome)?.Count ?? 0;
                _cbFlashUntil = DateTime.MinValue; _cbFlashLine = null; _cbFallbackLine = null;
                _cbFlashResolved = _cbFlashLineDirty = false;
                _cbAppliedVersion = -1; _cbInfoIdx = -2; _cbMineSet = _cbNamesSet = false;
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

            // Poll CONTRACT TryGetBoardCtx every 0.5 s; when ctx.Info is empty, build an in-frame live fallback line once per 0.5 s.
            bool polled = false;
            if (_cbLastCtx == null || now >= _cbNextCtxAt)
            {
                _cbNextCtxAt = now.AddSeconds(ComboCtxPollSec);
                if (TryGetBoardCtx(out var fresh) && fresh != null) _cbLastCtx = fresh;
                int turn = ComboStep(now);
                if (turn % 4 == 0 && (_cbLastCtx?.Info?.Length ?? 0) == 0 &&
                    (_cbNews.Step != turn || _cbNewsLine == null || _cbNews.H != hs || _cbNews.A != @as))
                    _cbFallbackLine = BuildComboFallbackInfoLine(c, hs, @as, _cbLastCtx?.Kind);
                polled = true;
            }
            ApplyComboVisualState(_cbLastCtx, c.MineHome, flashing, now, polled);
            SetBarVisible(true);
        }

        private void TickComboBoardFrame(DateTime now)
        {
            if (!_cbWasFlashing || now < _cbFlashUntil || _cbTopRow == null) return;
            ApplyComboVisualState(_cbLastCtx, _cbMineHome, flashing: false, now, polled: true);
        }

        private void ApplyComboVisualState(InFmBoardCtx ctx, bool mineHome, bool flashing, DateTime now, bool polled)
        {
            int ver = ctx?.Version ?? 0;
            bool verOrSideChanged = ver != _cbAppliedVersion || !_cbMineSet || _cbMineHome != mineHome;
            bool flashChanged = flashing != _cbWasFlashing;
            bool userBgChanged = !ReferenceEquals(ctx?.UserBg, _cbAppliedUserBg);
            string kind = ctx?.Kind ?? "league";
            var pal = ResolveComboPalette(kind);
            var desk = PieceLook("top");
            bool paletteChanged = _cbLookId != desk.Id;
            _cbLookId = desk.Id;
            if (desk.Modern)
            {
                pal.TopBg = desk.Head;
                pal.Border = pal.BotSep = desk.Border;
                pal.ScoreBg = desk.Bg; pal.ScoreFg = desk.Accent;
                pal.ClockBg = desk.Broadcast7 ? desk.Accent : desk.Cell;
                pal.ClockFg = desk.Broadcast7 ? desk.OnAccent : desk.Assist;
                pal.BotBg = desk.Bg; pal.BotFg = desk.Dim;
                if (desk.Overlay) pal.HlHex = desk.Id switch { "ov-b" => "#6af2cb", "ov-c" => "#9a2034", _ => "#ffc253" };
                else if (desk.Light) pal.HlHex = "#143f87";
                if (kind == "league")
                {
                    pal.TagBg = pal.PillBg = desk.Accent;
                    pal.TagFg = pal.PillFg = desk.OnAccent;
                }
            }

            if (paletteChanged || verOrSideChanged || flashChanged || userBgChanged)
            {
                _cbAppliedVersion = ver;
                _cbMineHome = mineHome;
                _cbMineSet = true;
                _cbWasFlashing = flashing;

                Color yellow = Set51.Gold, darkInk = Set51.Ink;

                // Keep a translucent ink plate under text even on a custom white image.
                var plate = Pc(10, 22, 42, .78f);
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

                _barBox.style.backgroundColor = new StyleColor(flashing ? Set51.Ink : pal.TopBg);
                Color borderCol = flashing ? yellow : pal.Border;
                _barBox.style.borderTopColor = _barBox.style.borderRightColor = _barBox.style.borderBottomColor = _barBox.style.borderLeftColor = new StyleColor(borderCol);

                Color tagBg = flashing ? yellow : (hasBg ? plate : pal.TagBg);
                Color tagFg = flashing ? darkInk : (hasBg ? Color.white : pal.TagFg);
                _cbTagCell.style.backgroundColor = new StyleColor(tagBg);
                _cbTagLbl.style.color = new StyleColor(tagFg);
                string rawTag = !string.IsNullOrWhiteSpace(ctx?.Tag) ? ctx.Tag : DefaultComboTag(kind);
                SetBarText(_cbTagLbl, ref _cbTagCache, flashing ? "GOAL" : rawTag);
                if (_cbFlashing != flashing) { _cbFlashing = flashing; SyncComboCompLogo(); }

                Color defOur = ResolveBarSkinLook("band").ResolveClubEdge(TryGetOurClubColor());
                Color ourCol = ctx != null && ctx.OurColor.a > 0.01f ? SolidColor(ctx.OurColor) : SolidColor(defOur);
                Color oppCol = ctx != null && ctx.OppColor.a > 0.01f ? SolidColor(ctx.OppColor) : Pc(28, 61, 143);
                Color ourKit = ctx != null && ctx.OurKit.a > 0.01f ? SolidColor(ctx.OurKit) : Color.white;
                Color oppKit = ctx != null && ctx.OppKit.a > 0.01f ? SolidColor(ctx.OppKit) : Color.white;

                Color hCol = mineHome ? ourCol : oppCol, aCol = mineHome ? oppCol : ourCol;
                Color hKit = mineHome ? ourKit : oppKit, aKit = mineHome ? oppKit : ourKit;
                // Keep native club colours at full saturation on the lower rail only.
                // The lower-contrast tint under the club names uses the same navy as the scorer.
                Color hFill = Color.Lerp(pal.TopBg, hCol, .22f);
                Color aFill = Color.Lerp(pal.TopBg, aCol, .22f);
                _cbHomeCell.style.backgroundColor = new StyleColor(hasBg ? plate : hFill);
                _cbAwayCell.style.backgroundColor = new StyleColor(hasBg ? plate : aFill);
                _cbHomeCell.style.borderBottomColor = new StyleColor(hasBg ? Color.clear : hCol);
                _cbAwayCell.style.borderBottomColor = new StyleColor(hasBg ? Color.clear : aCol);
                _cbHomeKit.style.backgroundColor = new StyleColor(hKit);
                _cbAwayKit.style.backgroundColor = new StyleColor(aKit);
                _cbHomeName.style.color = new StyleColor(hasBg ? Color.white : EnsureContrast(desk.Modern ? desk.Text : Set51.Text, hFill, 4.5f, desk.Light));
                _cbAwayName.style.color = new StyleColor(hasBg ? Color.white : EnsureContrast(desk.Modern ? desk.Text : Set51.Text, aFill, 4.5f, desk.Light));

                Color scBg = flashing ? yellow : (hasBg ? plate : pal.ScoreBg);
                Color scFg = flashing ? darkInk : (hasBg ? yellow : pal.ScoreFg);
                _cbScoreCell.style.backgroundColor = new StyleColor(scBg);
                _cbHsLbl.style.color = _cbDashLbl.style.color = _cbAsLbl.style.color = new StyleColor(scFg);

                _cbClockCell.style.backgroundColor = new StyleColor(hasBg ? plate : (flashing ? Set51.Ink : pal.ClockBg));
                _cbClockLbl.style.color = new StyleColor(hasBg || flashing ? Set51.Text : pal.ClockFg);

                string pill = ctx?.Pill ?? "";
                SetBarText(_cbPillLbl, ref _cbPillCache, pill);
                bool showPill = pill.Length > 0;
                _cbPillLbl.style.display = showPill ? DisplayStyle.Flex : DisplayStyle.None;
                _cbClockCell.style.paddingRight = new StyleLength(showPill ? _cbClockPadPill : _cbClockPadNorm);
                if (showPill)
                {
                    _cbPillLbl.style.backgroundColor = new StyleColor(pal.PillBg);
                    _cbPillLbl.style.color = new StyleColor(pal.PillFg);
                }

                // Flash and competition highlights follow the existing board clock.
                _cbBotRow.style.backgroundColor = new StyleColor(flashing ? Set51.Head : pal.BotBg);
                _cbBotRow.style.borderTopColor = new StyleColor(flashing ? yellow : pal.BotSep);
                _cbBotRow.style.borderLeftColor = new StyleColor(flashing ? yellow : pal.TagBg);
                _cbInfoLbl.style.color = new StyleColor(flashing ? Set51.Text : pal.BotFg);
            }

            bool wantInfoRow = !InFmCfg.HasJson || InFmCfg.GetBool("bar", "info", true);
            if (!wantInfoRow && !flashing)
            {
                if (_cbBotRow.style.display != DisplayStyle.None) _cbBotRow.style.display = DisplayStyle.None;
                return;
            }

            // Bottom line rotation (every 15 s) or 2 s our-goal flash line; falls back to live match line when ctx.Info is empty.
            int infoLen = ctx?.Info?.Length ?? 0;
            int step = ComboStep(now);
            // Every fourth slot retains the full legacy rotation, including its live fallback.
            int infoIdx = step % 4 != 0 ? -3 - step % 4 : infoLen > 0 ? step / 4 % infoLen : -1;
            if (flashing)
            {
                if (flashChanged || _cbFlashLineDirty)
                {
                    _cbFlashLineDirty = false;
                    string fl = FormatComboRichInfo(_cbFlashLine ?? "", "#ffca52", isFlash: true);
                    SetComboRichText(_cbInfoLbl, ref _cbInfoCache, fl);
                    _cbBotRow.style.display = fl.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
                }
            }
            else if (verOrSideChanged || flashChanged || infoIdx != _cbInfoIdx || polled)
            {
                _cbInfoIdx = infoIdx;
                string legacy = infoIdx < -2 ? null
                    : (infoIdx >= 0 && ctx?.Info != null && infoIdx < ctx.Info.Length)
                    ? (ctx.Info[infoIdx] ?? "")
                    : (_cbFallbackLine ?? "");
                var before = _cbNewsLine;
                string rawLine = ComboNewsLine(step, legacy);
                if (!flashChanged && !paletteChanged && rawLine == before && _cbInfoCache != null &&
                    _cbBotRow.style.display != DisplayStyle.None) return;
                string richLine = FormatComboRichInfo(rawLine, pal.HlHex, isFlash: false);
                SetComboRichText(_cbInfoLbl, ref _cbInfoCache, richLine);
                _cbBotRow.style.display = richLine.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
            }
        }

        private void SetComboRichText(Label label, ref string cache, string value)
        {
            value ??= "";
            if (value == cache || label == null) return;
            cache = value;
            label.text = NoEmoji(value);
            _barUpdates++;
        }

        private static string FormatComboRichInfo(string raw, string hlHex, bool isFlash)
        {
            if (string.IsNullOrWhiteSpace(raw)) return "";
            string clean = raw.Replace("<", "").Replace(">", "").Trim();
            if (string.IsNullOrEmpty(hlHex)) return clean;

            if (isFlash)
            {
                // Highlight scorer name right after minute (e.g. "67′ K. Kavanagh (Pattison) · 시즌 15호") + season goal
                int qIdx = clean.IndexOf('′');
                if (qIdx < 0) qIdx = clean.IndexOf('\'');
                if (qIdx > 0 && qIdx + 2 < clean.Length)
                {
                    string prefix = clean.Substring(0, qIdx + 1);
                    string rest = clean.Substring(qIdx + 1).TrimStart();
                    int endWho = rest.IndexOf(" (", StringComparison.Ordinal);
                    if (endWho < 0) endWho = rest.IndexOf(" · ", StringComparison.Ordinal);
                    if (endWho > 0)
                    {
                        string who = rest.Substring(0, endWho);
                        string tail = ComboHighlightRe.Replace(rest.Substring(endWho), $"<color={hlHex}>$1</color>");
                        return $"{prefix} <color={hlHex}>{who}</color>{tail}";
                    }
                }
            }

            return ComboHighlightRe.Replace(clean, $"<color={hlHex}>$1</color>");
        }

        private int ComboStep(DateTime now) => (int)(Math.Max(0.0, (now - _cbMatchStart).TotalSeconds) / ComboInfoRotateSec);

        // Cache a selected sentence for a rotation. A goal correction or spoiler hold overrides it.
        private string ComboNewsLine(int step, string legacy)
        {
            var m = LiveMatch.MatchNow;
            bool held = m == null || !m.live || InFmStatsHeld || m.replay == "True" ||
                (_ifDelay > 0 && (_igSpoilH != _cbHsInt || _igSpoilA != _cbAsInt));
            int hs = held ? -1 : _cbHsInt, away = held ? -1 : _cbAsInt;
            var news = new ComboNews(step, hs, away, held, held ? null : legacy);
            if (_cbNewsLine != null && _cbNews == news) return _cbNewsLine;
            _cbNews = news;
            int bank = Math.Max(0, _cbFixture) % 3, slot = step % 4;
            int minute = FirstMinuteNumber(_cbMinRaw);
            string home = ShortClub(_cbMatchHome), visitor = ShortClub(_cbMatchAway);
            string when = minute is > 0 and <= 150 ? $"{minute}분 기준 · " : "";
            if (!held && TryComboNews(legacy)) return _cbNewsLine;

            // Only actual, released events from the two live incident lists can enter this strip.
            if (!held && minute >= 0)
            {
                int slice = Math.Min(m.cs ?? int.MaxValue, m.lcs ?? int.MaxValue);
                for (int side = 0; side < 2; ++side)
                {
                    var incidents = side == 0 ? m.hInc : m.aInc;
                    if (incidents == null) continue;
                    for (int i = incidents.Count - 1; i >= 0; i--)
                    {
                        var evt = incidents[i];
                        if (evt == null || string.IsNullOrWhiteSpace(evt.p) || Whole(evt.slice) > slice) continue;
                        int at = FirstMinuteNumber(evt.time);
                        if (at < 0 || at > minute || at < minute - 7) continue;
                        string type = evt.type ?? "";
                        string what = type is "YellowCard" or "Yellow Card" or "Yellow" or "경고" ? "경고" :
                            type is "RedCard" or "Red Card" or "Second Yellow" or "퇴장" ? "퇴장" :
                            type is "Sub" or "Substitution" or "교체" ? "교체" : null;
                        if (what == null || what == "교체" && string.IsNullOrWhiteSpace(evt.p2)) continue;
                        int plus = evt.time.IndexOf('+');
                        if (plus > 0 && (at == minute && _cbMinRaw.IndexOf('+') < 0 ||
                            at == minute && FirstMinuteNumber(evt.time.Substring(plus + 1)) >
                                FirstMinuteNumber(_cbMinRaw.Substring(_cbMinRaw.IndexOf('+') + 1)))) continue;
                        string mark = FormatMinute(evt.time);
                        string team = side == 0 ? home : visitor;
                        string who = what == "교체" ? ShortPerson(evt.p) + " ↔ " + ShortPerson(evt.p2) : ShortPerson(evt.p);
                        if (TryComboNews(bank switch
                        {
                            0 => $"{mark} {team} · {what} {who}",
                            1 => $"{team} {what} · {mark} {who}",
                            _ => $"{what} 기록 · {who} ({team}, {mark})"
                        })) return _cbNewsLine;
                    }
                }
            }

            bool scores = hs >= 0 && away >= 0 && FormatKoreanPeriod(_cbPerRaw, _cbMinRaw) != "승부차기";
            string score = null;
            if (scores && slot == 1)
            {
                string leader = hs > away ? home : visitor;
                int gap = Math.Abs(hs - away);
                score = hs == away ? bank switch
                {
                    0 => hs == 0 ? "아직 득점 없이 0 : 0" : $"두 팀 모두 {hs}골 · 동점",
                    1 => $"{home} · {visitor} · {hs} : {away} 균형",
                    _ => hs == 0 ? "첫 골은 아직 · 0 : 0" : $"나란히 {hs}골씩 기록 중"
                } : bank switch
                {
                    0 => $"{leader} · {gap}골 차 리드",
                    1 => $"현재 {hs} : {away} · 앞서가는 {leader}",
                    _ => $"양 팀 합계 {hs + away}골 · {leader} 우세"
                };
                if (TryComboNews(score)) return _cbNewsLine;
            }

            // Prefer a new stat, then compare two stats from this same sample. Never synthesize
            // a missing side as zero. No reads or formatting on ordinary frames between turns.
            int n = held ? 0 : LiveMatch.CopyMatchStats(_cbStatBuf);
            string first = null, sample = null;
            for (int i = 0; i < n; i++)
            {
                var s = _cbStatBuf[(bank + step + i) % n];
                if (!s.Both || s.Home + s.Away <= 0 || s.Percent && (s.Home > 100 || s.Away > 100)) continue;
                string label = s.Label, h = ComboValue(s.Home, s), a = ComboValue(s.Away, s);
                if (i == 0 && slot % 2 != 0 && s.Home != s.Away &&
                    label is ("슈팅" or "유효 슈팅" or "기회 창출" or "코너킥"))
                {
                    string team = s.Home > s.Away ? home : visitor;
                    int high = (int)Math.Max(s.Home, s.Away);
                    int total = (int)(s.Home + s.Away), diff = (int)Math.Abs(s.Home - s.Away);
                    if (TryComboNews(bank switch
                    {
                        0 => $"{label} 합계 {total}회 · {team} {diff}회 우세",
                        1 => $"{team} {label} {high}회 · 양 팀 차이 {diff}회",
                        _ => $"양 팀 {label} {total}회 중 {high}회는 {team}"
                    })) return _cbNewsLine;
                }
                string line = bank switch
                {
                    0 => $"{label} · {home} {h} : {a} {visitor}",
                    1 => $"{home} {h} · {visitor} {a}   |   {label}",
                    _ => $"홈 {h}   {label}   원정 {a}"
                };
                if (TryComboNews(line)) return _cbNewsLine;
                if (first == null)
                {
                    first = $"{label} {h}:{a}";
                    sample = line;
                }
                else
                {
                    string second = $"{label} {h}:{a}";
                    string pair = bank switch
                    {
                        0 => $"홈 : 원정 · {first} / {second}",
                        1 => $"{first} · {second}   |   홈 : 원정",
                        _ => $"{home} : {visitor} · {first} · {second}"
                    };
                    if (TryComboNews(pair)) return _cbNewsLine;
                }
            }

            string comp = string.IsNullOrWhiteSpace(m?.comp) ? m?.stage : m.comp;
            if (!string.IsNullOrWhiteSpace(comp) && TryComboNews(bank switch
            {
                0 => $"오늘의 경기 · {comp}",
                1 => $"{comp} · {home} 홈 경기",
                _ => $"{comp} · 원정 {visitor}"
            })) return _cbNewsLine;
            string fixture = bank switch
            {
                0 => $"홈 {home} · 원정 {visitor}",
                1 => $"오늘의 대진 · {home} vs {visitor}",
                _ => $"{visitor} 원정 경기 · 홈팀은 {home}"
            };
            if (TryComboNews(fixture)) return _cbNewsLine;
            // In a quiet spell anchor a snapshot to its actual game minute. If all facts are
            // unchanged keep the same line rather than inventing changes on a paused clock.
            string snapshot = sample ?? score ?? (scores ? $"{home} {hs} : {away} {visitor}" : fixture);
            if (when.Length != 0 && TryComboNews(when + snapshot)) return _cbNewsLine;
            if (scores && sample != null && when.Length != 0 && TryComboNews(when + (bank switch
            {
                0 => $"{home} {hs} : {away} {visitor}",
                1 => $"홈 {hs}골 · 원정 {away}골",
                _ => $"{home} {hs}골 · {visitor} {away}골"
            }))) return _cbNewsLine;
            return _cbNewsLine = when + snapshot;
        }

        private static string ComboValue(double value, LiveMatch.StatSnap stat) =>
            value.ToString(stat.Decimals == 2 ? "0.00" : "0", CultureInfo.InvariantCulture) + (stat.Percent ? "%" : "");

        private bool TryComboNews(string line)
        {
            if (string.IsNullOrWhiteSpace(line)) return false;
            int key = StringComparer.Ordinal.GetHashCode(line);
            if (_cbPrevious?.Contains(key) == true || _cbOlder?.Contains(key) == true ||
                _cbSeen == null || _cbSeen.Contains(key)) return false;
            // At most 3 x 512 hashes. Never retain names, raw incidents or disk history.
            if (_cbSeen.Count < 512) _cbSeen.Add(key);
            _cbNewsLine = line;
            return true;
        }

        private string BuildComboFallbackInfoLine(
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c,
            int hs, int @as, string kind)
        {
            bool spoilerHeld = _ifDelay > 0 && ((hs >= 0 && _igSpoilH != hs) || (@as >= 0 && _igSpoilA != @as));
            var det = LiveMatch.MatchNow;
            string comp = !string.IsNullOrWhiteSpace(det?.comp) ? det.comp.Trim() : "";
            string stage = !string.IsNullOrWhiteSpace(det?.stage) ? det.stage.Trim() : "";
            string head = comp.Length > 0 && stage.Length > 0 && comp.IndexOf(stage, StringComparison.OrdinalIgnoreCase) < 0
                ? (comp + " · " + stage)
                : (comp.Length > 0 ? comp : stage);

            if (!spoilerHeld && !InFmStatsHeld && det?.replay != "True")
            {
                var g = LiveMatch.LastGoalNow(c.MineHome) ?? LiveMatch.LastGoalNow(!c.MineHome);
                if (g.HasValue && g.Value.Count > 0 && !string.IsNullOrWhiteSpace(g.Value.Scorer))
                {
                    string mn = FormatMinute(g.Value.Min);
                    string who = ShortPerson(g.Value.Scorer);
                    string gPart = (mn.Length > 0 ? mn + " " : "") + who + (g.Value.OwnGoal ? " (자책)" : "");
                    return head.Length > 0 ? (head + " · 최근 골 " + gPart) : ("최근 골 · " + gPart);
                }

                int sc = LiveMatch.CopyMatchStats(_cbStatBuf);
                if (sc > 0)
                {
                    string xgPart = null, shPart = null, posPart = null;
                    for (int i = 0; i < sc; i++)
                    {
                        var st = _cbStatBuf[i];
                        if (!st.Both) continue;
                        if (st.Label == "xG")
                            xgPart = "xG " + st.Home.ToString("0.0", CultureInfo.InvariantCulture) + " : " + st.Away.ToString("0.0", CultureInfo.InvariantCulture);
                        else if (st.Label == "슈팅")
                            shPart = "슈팅 " + ScoreText((int)Math.Round(st.Home)) + " : " + ScoreText((int)Math.Round(st.Away));
                        else if (st.Label == "점유율")
                            posPart = "점유 " + ScoreText((int)Math.Round(st.Home)) + "% : " + ScoreText((int)Math.Round(st.Away)) + "%";
                    }
                    string stats = xgPart != null && shPart != null ? (xgPart + " · " + shPart)
                        : xgPart ?? shPart ?? posPart;
                    if (!string.IsNullOrEmpty(stats))
                        return head.Length > 0 ? (head + " · " + stats) : stats;
                }
            }

            if (head.Length > 0) return head;
            return (kind ?? "league") == "cup" ? "토너먼트 경기 진행 중" : (ShortClub(c.Home) + " vs " + ShortClub(c.Away));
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
            _cbAppliedVersion = -1; _cbInfoIdx = -2;
            _cbHsInt = _cbAsInt = -999; _cbHomeRedsCount = _cbAwayRedsCount = -1;
            _cbMinRaw = _cbPerRaw = null;
            _cbTagCache = _cbHomeCache = _cbHsCache = _cbAsCache = _cbAwayCache = _cbClockCache = _cbPillCache = _cbInfoCache = _cbFallbackLine = null;
            _cbMineSet = _cbNamesSet = _cbWasFlashing = _cbFlashLineDirty = _cbHomeHasCrest = _cbAwayHasCrest = false;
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
            Color oppCol = Pc(28, 61, 143);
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
