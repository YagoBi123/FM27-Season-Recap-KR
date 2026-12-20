using System;
using System.Diagnostics;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-bar-v1 / infm-board2-v1 (LAB, default OFF / 'fm'): broadcast score bar drawn inside FM27 when a non-'fm' skin is chosen.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const float BarHeight = 38f, BarTopY = 106f, BarBottomY = 96f, BarSideX = 24f;
        private const double BarFlashSeconds = 3.0;

        private GameObject _barObject;
        private PanelSettings _barSettings;
        private VisualElement _barHolder, _barBox, _barRow, _barTopBand, _barHomeMark, _barAwayMark, _barClockPill;
        private Label _barHome, _barHs, _barDash, _barAs, _barAway, _barMin, _barPeriod;
        private readonly VisualElement[] _barHomeReds = new VisualElement[3], _barAwayReds = new VisualElement[3];

        private bool _barBroken, _barVisible, _barMineHome, _barMineStyleSet;
        private int _barErrCount;
        private string _barBuiltPlace, _barHomeRaw, _barAwayRaw, _barMinRaw, _barPeriodRaw, _barErrMatch;
        private string _barHomeText, _barHsText, _barAsText, _barAwayText, _barMinText, _barPeriodText;
        private DateTime _barNextLook = DateTime.MinValue, _barLogAt = DateTime.MinValue, _barRetryAt = DateTime.MinValue;
        private DateTime _barHomeFlashUntil = DateTime.MinValue, _barAwayFlashUntil = DateTime.MinValue;
        private int _barPrevHs = -1, _barPrevAs = -1, _barPrevHomeReds = -1, _barPrevAwayReds = -1;
        private float _barHomeFlashAlpha = -1f, _barAwayFlashAlpha = -1f;
        private Color _barAppliedEdge;
        private long _barTicks, _barTicksMax, _barFrames, _barUpdates, _barShownFrames;
        private double _barCreateMs = -1;
        private float _barBoxScale = 1f;

        private static string CurrentInFmMatchKey() => LiveMatch.CardNow is { } c ? (c.Home ?? "") + "|" + (c.Away ?? "") : null;

        private static bool CanRunInFmPiece(string piece, DateTime now, ref bool broken, ref string errMatch, ref int errCount, ref DateTime retryAt)
        {
            if (!broken) return now >= retryAt;
            if (now < retryAt) return false; retryAt = now.AddSeconds(1); string mk = CurrentInFmMatchKey();
            if (string.IsNullOrEmpty(mk) || mk == errMatch) return false;
            broken = false; errMatch = mk; errCount = 0; retryAt = DateTime.MinValue;
            try { Plugin.L.LogInfo("In-FM " + piece + " (lab): new match started, trying again after previous error."); } catch (Exception) { }
            return true;
        }
        private static void OnInFmPieceError(string piece, Exception e, DateTime now, ref bool broken, ref string errMatch, ref int errCount, ref DateTime retryAt)
        {
            string mk = CurrentInFmMatchKey() ?? ""; if (mk != errMatch) { errMatch = mk; errCount = 0; } retryAt = now.AddSeconds(1);
            if (++errCount >= 2) { broken = true; try { Plugin.L.LogWarning("In-FM " + piece + " (lab) switched off for this match after 2nd error: " + e.Message); } catch (Exception) { } }
            else { try { Plugin.L.LogWarning("In-FM " + piece + " (lab) error (will retry once): " + e.Message); } catch (Exception) { } }
        }

        private void TickInFmBar()
        {
            var now = DateTime.UtcNow;
            TickInFmBarSkin(now);
            if ((_barOn && _fmBoard != "both") || _fmSbHidden) { var c0 = LiveMatch.CardNow; TickFmBoard(now, c0 == null ? null : c0.Value.Home + "|" + c0.Value.Away); }   // one-board-v1
            if (!_barOn || ShouldSkipBarForFmDefault) { if (_barObject != null) HideInFmBar("off"); else if (_sbLogoMatchKey != null) ClearBarLogos(); return; }
            if (!CanRunInFmPiece("bar", now, ref _barBroken, ref _barErrMatch, ref _barErrCount, ref _barRetryAt)) return;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _barFrames++;
                var card = LiveMatch.CardNow;
                if (card == null)
                {
                    if (_barObject != null) HideInFmBar("no live match");
                    else if (_sbLogoMatchKey != null) ClearBarLogos();
                    _barHomeRaw = _barAwayRaw = null; _barPrevHs = _barPrevAs = -1;
                    return;
                }
                if (_open) { SetBarVisible(false); return; }
                string barMk = card.Value.Home + "|" + card.Value.Away;
                if (!_moveBroken && _mvBar.IsClosed(barMk)) { SetBarVisible(false); return; }
                if (_barObject == null || _barBuiltPlace != _barPlace) { if (_barObject != null) HideInFmBar("place changed"); BuildInFmBar(); }
                if (!_moveBroken) _mvBar.Tick(this, barMk, _barVisible, () => SetBarVisible(false));
                if (!_moveBroken && _mvBar.IsClosed(barMk)) { SetBarVisible(false); return; }
                if (_sevenId != null && !_moveBroken && _mvBar.Folded)
                {
                    var c = card.Value;
                    SetBarVisible(!IsHalfTimePeriod(c.Period) && !IsFullTimePeriod(c.Period)
                        && !IsDressingRoomBreak(c.Period, c.Min)
                        && !(_pktrackOn && IsShootoutOrBreak(c.Period, c.Min)));
                    _barNextLook = default;
                    return;
                }
                if (now >= _barNextLook) { _barNextLook = now.AddMilliseconds(250); InspectInFmBar(now, HoldForSpoiler(now, card.Value)); }
                if (_barVisible) { UpdateBarScoreFlash(now); _barShownFrames++; }
                TickBarGoals(now, card.Value.MineHome, _barPrevHs, _barPrevAs, _barBoxScale);   // bar-goals-v1
            }
            catch (Exception e)
            {
                OnInFmPieceError("bar", e, now, ref _barBroken, ref _barErrMatch, ref _barErrCount, ref _barRetryAt);
                HideInFmBar("error");
            }
            finally
            {
                try
                {
                    long spent = Stopwatch.GetTimestamp() - t0;
                    _barTicks += spent; if (spent > _barTicksMax) _barTicksMax = spent;
                    LogInFmBarMinute(now);
                }
                catch (Exception) { }
            }
        }

        private static bool IsDressingRoomBreak(string period, string min)
        {
            string m = (min ?? "").Trim(), p = (period ?? "").Trim();
            return m.StartsWith("00:00", StringComparison.Ordinal) && p.Length > 0
                && p.IndexOf("First", StringComparison.OrdinalIgnoreCase) < 0 && p.IndexOf("전반", StringComparison.Ordinal) < 0;
        }

        private void InspectInFmBar(DateTime now,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c)
        {
            c.Min = LiveMatch.BoardClock(c.Min, now, true);
            var det = LiveMatch.MatchNow;
            bool isPk = TryEvalLiveShootout(det, _sbPkBufH, _sbPkBufA, out int rawPh, out int rawPa, out int pkHN, out int pkAN, out bool pkCertain);
            if (IsHalfTimePeriod(c.Period) || IsFullTimePeriod(c.Period)
                || (_pktrackOn && (isPk || IsShootoutOrBreak(c.Period, c.Min)))
                || (!isPk && IsDressingRoomBreak(c.Period, c.Min)))
            {
                SetBarVisible(false);
                int h0 = Whole(c.Hs), a0 = Whole(c.As);
                if (h0 >= 0) _barPrevHs = h0;
                if (a0 >= 0) _barPrevAs = a0;
                return;
            }
            if (c.Home != _barHomeRaw || c.Away != _barAwayRaw)
            {
                _barHomeRaw = c.Home; _barAwayRaw = c.Away; _barMinRaw = _barPeriodRaw = null;
                _barPrevHs = _barPrevAs = _barPrevHomeReds = _barPrevAwayReds = -1;
                _barMineStyleSet = false; _barHomeFlashUntil = _barAwayFlashUntil = DateTime.MinValue;
                _barHomeText = _barAwayText = null;
                ResetBarExtrasForMatch();
            }

            int hs = Whole(c.Hs), @as = Whole(c.As);
            if (_barPrevHs >= 0 && _barPrevAs >= 0 && hs >= 0 && @as >= 0)
            {
                if (hs > _barPrevHs) _barHomeFlashUntil = now.AddSeconds(BarFlashSeconds);
                if (@as > _barPrevAs) _barAwayFlashUntil = now.AddSeconds(BarFlashSeconds);
                if (hs < _barPrevHs) _barHomeFlashUntil = DateTime.MinValue;
                if (@as < _barPrevAs) _barAwayFlashUntil = DateTime.MinValue;
            }
            if (hs >= 0) _barPrevHs = hs;
            if (@as >= 0) _barPrevAs = @as;
            if (ActiveBarSkin == "combo") { SyncComboCrests(det, c.Home, c.Away, c.MineHome); InspectComboBoard(now, c, hs, @as); return; }

            var topLook = ResolveBarSkinLook(ActiveBarSkin);
            var edge = topLook.ResolveClubEdge(TryGetOurClubColor());
            ApplyBarSkinColorsAndNames(now, c.Home, c.Away, c.MineHome, edge, topLook);
            if (edge != _barAppliedEdge)
            {
                _barAppliedEdge = edge; _barMineStyleSet = false;
                if (ActiveBarSkin != "slim" && ActiveBarSkin != "split" && ActiveBarSkin != "wings") _barBox.style.borderLeftColor = new StyleColor(edge);
                _barTopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, (ActiveBarSkin == "band" || ActiveBarSkin == "led") ? 0.40f : 0f));
                if (ActiveBarSkin == "stack") _barClockPill.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.16f));
            }
            if (!_barMineStyleSet || _barMineHome != c.MineHome)
            {
                _barMineHome = c.MineHome; _barMineStyleSet = true;
                _barHomeMark.style.backgroundColor = new StyleColor(c.MineHome ? edge : topLook.OpponentEdge);
                _barAwayMark.style.backgroundColor = new StyleColor(c.MineHome ? topLook.OpponentEdge : edge);
                Try(() => _barHome.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(c.MineHome || ActiveBarSkin == "band" ? FontStyle.Bold : FontStyle.Normal));
                Try(() => _barAway.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(!c.MineHome || ActiveBarSkin == "band" ? FontStyle.Bold : FontStyle.Normal));
            }
            SetBarText(_barHs, ref _barHsText, ScoreText(hs));
            SetBarText(_barAs, ref _barAsText, ScoreText(@as));
            UpdateBarExtras(now, det, c.Home, c.Away, c.MineHome, hs, @as, isPk, rawPh, rawPa, pkHN, pkAN, pkCertain, edge, topLook);

            if (c.Min != _barMinRaw || c.Period != _barPeriodRaw || isPk != _sbWasPk)
            {
                _barMinRaw = c.Min; _barPeriodRaw = c.Period; _sbWasPk = isPk;
                string period = isPk ? "승부차기" : FormatKoreanPeriod(c.Period, c.Min);
                string rawClock = isPk ? "" : FormatBoardClock(c.Min, period), clock = rawClock, stop = "";
                int plus = rawClock.IndexOf('+');
                if (plus > 0 && _sbStopChip != null && (ActiveBarSkin == "ribbon" || ActiveBarSkin == "split" || ActiveBarSkin == "wings"))
                { clock = rawClock.Substring(0, plus) + "'"; stop = "+" + rawClock.Substring(plus + 1).TrimEnd('\''); }
                SetBarText(_barMin, ref _barMinText, clock);
                _barMin.style.display = clock.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
                _barMin.style.marginRight = new StyleLength(clock.Length > 0 && (stop.Length > 0 || period.Length > 0) ? 5f : 0f);
                if (_sbStopChip != null) { SetBarText(_sbStopChip, ref _sbStopCache, stop); _sbStopChip.style.display = stop.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None; }
                SetBarText(_barPeriod, ref _barPeriodText, period);
                _barPeriod.style.display = period.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
            }

            var (hReds, aReds) = LiveMatch.RedCardsNow();
            if (hReds != _barPrevHomeReds)
            {
                _barPrevHomeReds = hReds;
                for (int i = 0; i < 3; i++) _barHomeReds[i].style.display = i < hReds ? DisplayStyle.Flex : DisplayStyle.None;
            }
            if (aReds != _barPrevAwayReds)
            {
                _barPrevAwayReds = aReds;
                for (int i = 0; i < 3; i++) _barAwayReds[i].style.display = i < aReds ? DisplayStyle.Flex : DisplayStyle.None;
            }
            SetBarVisible(true);
        }

        private void UpdateBarScoreFlash(DateTime now)
        {
            string sk = ActiveBarSkin; if (sk == "split" || sk == "combo") { if (sk == "combo") TickComboBoardFrame(now); return; }
            bool darkPill = sk == "ribbon" || sk == "wings";
            var look = darkPill ? default : ResolveBarSkinLook(sk);
            var baseCol = darkPill ? Color.white : look.Accent;
            var litCol = look.Light ? look.CancelEdge : new Color(1f, 0.93f, 0.68f, 1f);
            ApplyScoreDigitFlash(_barHs, ref _barHomeFlashAlpha, _barHomeFlashUntil > now ? (float)((_barHomeFlashUntil - now).TotalSeconds / BarFlashSeconds) : 0f, baseCol, litCol);
            ApplyScoreDigitFlash(_barAs, ref _barAwayFlashAlpha, _barAwayFlashUntil > now ? (float)((_barAwayFlashUntil - now).TotalSeconds / BarFlashSeconds) : 0f, baseCol, litCol);
        }

        private static void ApplyScoreDigitFlash(Label label, ref float lastAlpha, float ratio, Color baseCol, Color litCol)
        {
            float q = ratio <= 0f ? 0f : Mathf.Clamp01(Mathf.Round(ratio * 12f) / 12f);
            if (q == lastAlpha) return;
            lastAlpha = q; label.style.color = new StyleColor(q <= 0f ? baseCol : Color.Lerp(baseCol, litCol, q));
        }

        private void BuildInFmBar()
        {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFmBar", 2.05f, out var own);
            _barObject = host; _barSettings = own; _barBuiltPlace = _barPlace;
            root.pickingMode = PickingMode.Ignore;

            var look = ResolveBarSkinLook(ActiveBarSkin);
            _barHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _barHolder.style.position = Position.Absolute;
            _barHolder.style.alignItems = new StyleEnum<Align>(_barPlace == "tc" ? Align.Center : _barPlace == "tr" ? Align.FlexEnd : Align.FlexStart);
            if (_barPlace == "bl") { _barHolder.style.left = BarSideX; _barHolder.style.bottom = BarBottomY; }
            else if (_barPlace == "tr") { _barHolder.style.right = BarSideX; _barHolder.style.top = BarTopY; }
            else { _barHolder.style.left = 0f; _barHolder.style.right = 0f; _barHolder.style.top = BarTopY; }

            _barAppliedEdge = look.ResolveClubEdge(TryGetOurClubColor());
            _barBox = new VisualElement { pickingMode = PickingMode.Ignore };
            _barBox.style.display = DisplayStyle.None;
            _barBox.style.flexDirection = FlexDirection.Column;
            _barBox.style.borderTopWidth = _barBox.style.borderBottomWidth = new StyleFloat(1f);
            _barBox.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            _barBox.style.borderTopColor = _barBox.style.borderBottomColor = new StyleColor(look.Border);
            if (_clip) _barBox.style.overflow = _hidden;
            if (ActiveBarSkin == "combo") BuildComboBoardContent(_barBox, look, _barAppliedEdge); else BuildSkinnedBarContent(_barBox, look, _barAppliedEdge);
            // thin-head-v1 (jacob 12-14 15:18 '그만큼 스코어보드 더 크게'): the header row's height goes to the board (×1.12), plus the settings size
            float bScale = InFmCfg.ScaleFactor("bar") * (_uiThin && !_moveBroken ? 1.12f : 1f) * 1.15f;   // bar-big-v1 (jacob 17:14 '스코어보드 15퍼정도 키워바')
            if (Mathf.Abs(bScale - 1f) > 0.001f) Try(() => {
                float ox = !_moveBroken && _mvBar.HasSavedCustomPos() ? (_mvBar.UseRight ? 100f : 0f) : _fmBoard == "cover" ? 0f : _barPlace == "tr" ? 100f : _barPlace == "tc" ? 50f : 0f;
                _barBox.style.transformOrigin = new StyleTransformOrigin(new TransformOrigin(new Length(ox, LengthUnit.Percent), new Length(0f, LengthUnit.Pixel), 0f));
                _barBox.style.scale = new StyleScale(new Scale(new Vector3(bScale, bScale, 1f)));
            });

            if (ActiveBarSkin != "combo") DecorateTopPart(_barBox, _barTopBand, look, isBar: true);
            _barHolder.Add(_barBox); BuildBarGoals(_barHolder, look); _barBoxScale = bScale; root.Add(_barHolder);   // bar-goals-v1
            _barVisible = _barMineStyleSet = false;
            _barHomeRaw = _barAwayRaw = _barMinRaw = _barPeriodRaw = null;
            _barHomeFlashAlpha = _barAwayFlashAlpha = -1f; _barPrevHomeReds = _barPrevAwayReds = -1;
            _barHomeText = _barHsText = _barAsText = _barAwayText = _barMinText = _barPeriodText = null;
            _barCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM bar (lab): built inside FM at '{_barPlace}' in {_barCreateMs:0.0} ms, {how}.");
        }

        private VisualElement BuildRedCardMark(Color red, float ml, float mr)
        {
            var card = new VisualElement { pickingMode = PickingMode.Ignore };
            card.style.display = DisplayStyle.None;
            card.style.width = new StyleLength(8f); card.style.height = new StyleLength(11.5f);
            card.style.marginLeft = new StyleLength(ml); card.style.marginRight = new StyleLength(mr);
            card.style.backgroundColor = new StyleColor(red); card.style.flexShrink = new StyleFloat(0f);
            Round(card, 1.5f); return card;
        }

        private static VisualElement BuildBarDivider(Color color)
        {
            var sep = new VisualElement { pickingMode = PickingMode.Ignore };
            sep.style.width = new StyleLength(1f); sep.style.height = new StyleLength(18f);
            sep.style.marginLeft = sep.style.marginRight = new StyleLength(9f);
            sep.style.backgroundColor = new StyleColor(color); sep.style.flexShrink = new StyleFloat(0f);
            return sep;
        }

        private void SetBarVisible(bool on)
        {
            if (_barBox == null || _barVisible == on) return;
            _barVisible = on; if (!on) { _mvBar.ClearHot(); SetCoinChipVisible(false); } _barBox.style.display = on ? DisplayStyle.Flex : DisplayStyle.None;
        }

        private bool TryGetBarCoinAnchor(out float x, out float midY)
        {
            x = midY = 0f;
            if (!_barVisible || _barBox == null || _open || (!_moveBroken && _mvBar.Folded)) return false;
            var wb = _barBox.worldBound;
            if (float.IsNaN(wb.width) || wb.width < 10f) return false;
            float rowMid = wb.yMin + Mathf.Min(wb.height * 0.5f, 19f * _barBoxScale);
            if (_barRow != null)
            {
                var rw = _barRow.worldBound;
                if (!float.IsNaN(rw.height) && rw.height > 4f) rowMid = rw.yMin + rw.height * 0.5f;
            }
            x = wb.xMax + CoinChipGapRef;
            midY = rowMid;
            return true;
        }

        private void SetBarText(Label label, ref string cache, string value)
        {
            value ??= "";
            if (value == cache || label == null) return;
            cache = value; label.text = NoEmoji(value); _barUpdates++;
        }

        private static string FormatAsciiMinute(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return "";
            string m = FormatMinute(raw);
            return m.Length > 0 && m[m.Length - 1] == '\u2032' ? m.Substring(0, m.Length - 1) + "'" : m;
        }

        private static string FormatKoreanPeriod(string period, string min) => FormatFixedKoreanPeriod(period, min);

        private void HideInFmBar(string why)
        {
            bool had = _barObject != null;
            try { if (_barObject != null) UnityEngine.Object.Destroy(_barObject); } catch (Exception) { }
            try { if (_barSettings != null) UnityEngine.Object.Destroy(_barSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM bar (lab): removed (" + why + ").");
            // one-board-fix1 (Fable FIX-1): every path that takes our board away gives FM's back, except an immediate rebuild
            if (why != "place changed" && why != "sbskin changed" && why != "set change" && why != "part change" && why != "move switch" && !why.StartsWith("fm board", StringComparison.Ordinal))
                try { RestoreFmBoard(why); } catch (Exception) { }
            ClearBarGoalRefs(); _mvBar.Detach(); _barObject = null; _barSettings = null; _barHolder = _barBox = _barRow = _barTopBand = _barHomeMark = _barAwayMark = _barClockPill = null;
            _barHome = _barHs = _barDash = _barAs = _barAway = _barMin = _barPeriod = null;
            for (int i = 0; i < 3; i++) _barHomeReds[i] = _barAwayReds[i] = null;
            ResetComboBoardRefs(); ResetSkinnedBarRefs(why == "off" || why == "shutdown" || why == "panel off" || why == "panel disabled" || why == "error" || why == "no live match");
            _barBuiltPlace = _sbskinBuilt = null; _barVisible = false; SetCoinChipVisible(false);
        }

        private void LogInFmBarMinute(DateTime now)
        {
            if (_barLogAt == DateTime.MinValue) { _barLogAt = now; return; }
            if ((now - _barLogAt).TotalSeconds < 60) return;
            if (_barOn && !ShouldSkipBarForFmDefault && _barFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM bar (lab) last minute: frames {_barFrames}, shown {_barShownFrames}, text updates {_barUpdates}, " +
                    $"our work avg {_barTicks * 1e6 / f / _barFrames:0.0} µs/frame, worst {_barTicksMax * 1000.0 / f:0.00} ms, build {(_barCreateMs < 0 ? "-" : _barCreateMs.ToString("0.0"))} ms.");
            }
            _barLogAt = now; _barTicks = _barTicksMax = _barFrames = _barUpdates = _barShownFrames = 0;
        }
    }
}
