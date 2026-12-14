using System;
using System.Diagnostics;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-bar-v1 (LAB, default OFF): broadcast score bar drawn inside FM27 with Unity UI Toolkit.
    /// Enabled via <c>[Lab] InFmBar</c> or <c>bar</c> in <c>BepInEx\config\yagobi-infm.txt</c>.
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
            if (!_barOn) { if (_barObject != null) HideInFmBar("off"); return; }
            if (!CanRunInFmPiece("bar", now, ref _barBroken, ref _barErrMatch, ref _barErrCount, ref _barRetryAt)) return;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _barFrames++;
                var card = LiveMatch.CardNow;
                if (card == null)
                {
                    if (_barObject != null) HideInFmBar("no live match");
                    _barHomeRaw = _barAwayRaw = null; _barPrevHs = _barPrevAs = -1;
                    return;
                }
                if (_open) { SetBarVisible(false); return; }
                string barMk = card.Value.Home + "|" + card.Value.Away;
                if (_moveOn && _mvBar.IsClosed(barMk)) { SetBarVisible(false); return; }
                if (_barObject == null || _barBuiltPlace != _barPlace) { if (_barObject != null) HideInFmBar("place changed"); BuildInFmBar(); }
                if (_moveOn) _mvBar.Tick(this, barMk, _barVisible, () => SetBarVisible(false));
                if (now >= _barNextLook) { _barNextLook = now.AddMilliseconds(250); InspectInFmBar(now, HoldForSpoiler(now, card.Value)); }
                if (_barVisible) { UpdateBarScoreFlash(now); _barShownFrames++; }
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

        private void InspectInFmBar(DateTime now,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c)
        {
            if (IsHalfTimePeriod(c.Period) || IsFullTimePeriod(c.Period))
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
                SetBarText(_barHome, ref _barHomeText, ShortClub(c.Home));
                SetBarText(_barAway, ref _barAwayText, ShortClub(c.Away));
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

            var topLook = TopPartLook;
            var edge = topLook.ResolveClubEdge(TryGetOurClubColor());
            if (edge != _barAppliedEdge)
            {
                _barAppliedEdge = edge; _barMineStyleSet = false; _barBox.style.borderLeftColor = new StyleColor(edge);
                _barTopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.40f));
                _barClockPill.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.16f));
            }
            if (!_barMineStyleSet || _barMineHome != c.MineHome)
            {
                _barMineHome = c.MineHome; _barMineStyleSet = true;
                _barHomeMark.style.backgroundColor = new StyleColor(c.MineHome ? edge : topLook.OpponentEdge);
                _barAwayMark.style.backgroundColor = new StyleColor(c.MineHome ? topLook.OpponentEdge : edge);
                Try(() => _barHome.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(c.MineHome ? FontStyle.Bold : FontStyle.Normal));
                Try(() => _barAway.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(c.MineHome ? FontStyle.Normal : FontStyle.Bold));
            }
            SetBarText(_barHs, ref _barHsText, ScoreText(hs));
            SetBarText(_barAs, ref _barAsText, ScoreText(@as));

            if (c.Min != _barMinRaw || c.Period != _barPeriodRaw)
            {
                _barMinRaw = c.Min; _barPeriodRaw = c.Period;
                string clock = FormatAsciiMinute(c.Min), period = FormatKoreanPeriod(c.Period, c.Min);
                SetBarText(_barMin, ref _barMinText, clock);
                var minDisp = clock.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
                if (_barMin.style.display != minDisp) _barMin.style.display = minDisp;
                SetBarText(_barPeriod, ref _barPeriodText, period);
                var perDisp = period.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
                if (_barPeriod.style.display != perDisp) _barPeriod.style.display = perDisp;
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
            var baseCol = TopPartLook.Accent; var litCol = new Color(1f, 0.93f, 0.68f, 1f);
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

            var look = TopPartLook;
            _barHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _barHolder.style.position = Position.Absolute;
            _barHolder.style.alignItems = new StyleEnum<Align>(_barPlace == "tc" ? Align.Center : _barPlace == "tr" ? Align.FlexEnd : Align.FlexStart);
            if (_barPlace == "bl") { _barHolder.style.left = BarSideX; _barHolder.style.bottom = BarBottomY; }
            else if (_barPlace == "tr") { _barHolder.style.right = BarSideX; _barHolder.style.top = BarTopY; }
            else { _barHolder.style.left = 0f; _barHolder.style.right = 0f; _barHolder.style.top = BarTopY; }

            _barAppliedEdge = look.ResolveClubEdge(TryGetOurClubColor());
            _barBox = new VisualElement { pickingMode = PickingMode.Ignore };
            _barBox.style.display = DisplayStyle.None;
            _barBox.style.flexDirection = _moveOn ? FlexDirection.Column : FlexDirection.Row;
            if (!_moveOn) { _barBox.style.alignItems = new StyleEnum<Align>(Align.Center); _barBox.style.height = new StyleLength(BarHeight); }
            _barBox.style.backgroundColor = new StyleColor(look.Bg);
            _barBox.style.borderTopWidth = _barBox.style.borderRightWidth = _barBox.style.borderBottomWidth = new StyleFloat(1f);
            _barBox.style.borderTopColor = _barBox.style.borderRightColor = _barBox.style.borderBottomColor = new StyleColor(look.Border);
            _barBox.style.borderLeftWidth = new StyleFloat(4f);
            _barBox.style.borderLeftColor = new StyleColor(_barAppliedEdge);
            if (_clip) _barBox.style.overflow = _hidden;
            Round(_barBox, _weblookOn ? 3f : 7f); Pad(_barBox, _weblookOn ? 10f : 12f, _moveOn ? 5f : 0f);
            _barTopBand = new VisualElement { pickingMode = PickingMode.Ignore }; _barTopBand.style.position = Position.Absolute; _barTopBand.style.left = _barTopBand.style.right = _barTopBand.style.top = new StyleLength(0f); _barTopBand.style.height = new StyleLength(2f);
            _barTopBand.style.backgroundColor = new StyleColor(new Color(_barAppliedEdge.r, _barAppliedEdge.g, _barAppliedEdge.b, 0.40f)); if (_weblookOn) _barTopBand.style.display = DisplayStyle.None; _barBox.Add(_barTopBand);
            var row = _barRow = _moveOn ? new VisualElement { pickingMode = PickingMode.Ignore } : _barBox;
            if (_moveOn) { row.style.flexDirection = FlexDirection.Row; row.style.alignItems = new StyleEnum<Align>(Align.Center); row.style.height = new StyleLength(BarHeight); _barBox.Add(_mvBar.BuildHandleBar(this, _barHolder, _barBox, look, "점수판", _barPlace == "tr", _barPlace == "tc" ? 740f : BarSideX, BarTopY, 420f, f => row.style.display = f ? DisplayStyle.None : DisplayStyle.Flex)); _barBox.Add(row); }
            _barClockPill = new VisualElement { pickingMode = PickingMode.Ignore }; _barClockPill.style.flexDirection = FlexDirection.Row; _barClockPill.style.alignItems = new StyleEnum<Align>(Align.Center);
            _barClockPill.style.backgroundColor = new StyleColor(_weblookOn ? look.CloseBg : new Color(_barAppliedEdge.r, _barAppliedEdge.g, _barAppliedEdge.b, 0.16f)); Round(_barClockPill, _weblookOn ? 2.5f : 4f); Pad(_barClockPill, 8f, _weblookOn ? 2f : 1f);
            _barMin = GoalLabel("", _weblookOn ? 17.5f : 18f, look.Accent, bold: true); _barMin.style.marginRight = new StyleLength(5f); _barPeriod = GoalLabel("", _weblookOn ? 13.5f : 18f, _weblookOn ? look.Dim : look.Text, bold: _weblookOn);
            _barClockPill.Add(_barMin); _barClockPill.Add(_barPeriod);
            if (_weblookOn) { row.Add(_barClockPill); row.Add(BuildBarDivider(look.Divider)); }
            _barHomeMark = BuildRedCardMark(_barAppliedEdge, 0f, 6f); _barHomeMark.style.display = DisplayStyle.Flex; _barHomeMark.style.width = new StyleLength(_weblookOn ? 5f : 3f); _barHomeMark.style.height = new StyleLength(_weblookOn ? 20f : 15f);
            row.Add(_barHomeMark); row.Add(_barHome = GoalLabel("", _weblookOn ? 17f : 18f, look.Text, bold: _weblookOn));
            for (int i = 0; i < 3; i++) row.Add(_barHomeReds[i] = BuildRedCardMark(look.CancelEdge, 5f, 0f));
            var scorePill = new VisualElement { pickingMode = PickingMode.Ignore }; scorePill.style.flexDirection = FlexDirection.Row; scorePill.style.alignItems = new StyleEnum<Align>(Align.Center);
            scorePill.style.marginLeft = scorePill.style.marginRight = new StyleLength(10f); scorePill.style.backgroundColor = new StyleColor(look.CloseBg);
            scorePill.style.borderTopWidth = scorePill.style.borderBottomWidth = scorePill.style.borderLeftWidth = scorePill.style.borderRightWidth = new StyleFloat(_weblookOn ? 0f : 1f);
            scorePill.style.borderTopColor = scorePill.style.borderBottomColor = scorePill.style.borderLeftColor = scorePill.style.borderRightColor = new StyleColor(look.Border);
            Round(scorePill, _weblookOn ? 3f : 5f); Pad(scorePill, 10f, 1f);
            _barHs = GoalLabel("-", _weblookOn ? 22f : 20f, look.Accent, bold: true); _barDash = GoalLabel(_weblookOn ? "–" : ":", _weblookOn ? 16f : 18f, look.Dim, bold: true); _barDash.style.marginLeft = _barDash.style.marginRight = new StyleLength(6f); _barAs = GoalLabel("-", _weblookOn ? 22f : 20f, look.Accent, bold: true);
            scorePill.Add(_barHs); scorePill.Add(_barDash); scorePill.Add(_barAs); row.Add(scorePill);
            for (int i = 0; i < 3; i++) row.Add(_barAwayReds[i] = BuildRedCardMark(look.CancelEdge, 0f, 5f));
            row.Add(_barAway = GoalLabel("", _weblookOn ? 17f : 18f, look.Text, bold: _weblookOn));
            _barAwayMark = BuildRedCardMark(look.OpponentEdge, 6f, 0f); _barAwayMark.style.display = DisplayStyle.Flex; _barAwayMark.style.width = new StyleLength(_weblookOn ? 5f : 3f); _barAwayMark.style.height = new StyleLength(_weblookOn ? 20f : 15f);
            row.Add(_barAwayMark);
            if (!_weblookOn) { row.Add(BuildBarDivider(look.Divider)); row.Add(_barClockPill); }

            DecorateTopPart(_barBox, _barTopBand, look, isBar: true);
            _barHolder.Add(_barBox); root.Add(_barHolder);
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
            card.style.width = new StyleLength(8f); card.style.height = new StyleLength(11f);
            card.style.marginLeft = new StyleLength(ml); card.style.marginRight = new StyleLength(mr);
            card.style.backgroundColor = new StyleColor(red); card.style.flexShrink = new StyleFloat(0f);
            Round(card, 1.5f); return card;
        }

        private static VisualElement BuildBarDivider(Color color)
        {
            var sep = new VisualElement { pickingMode = PickingMode.Ignore };
            sep.style.width = new StyleLength(1f); sep.style.height = new StyleLength(18f);
            sep.style.marginLeft = sep.style.marginRight = new StyleLength(10f);
            sep.style.backgroundColor = new StyleColor(color); sep.style.flexShrink = new StyleFloat(0f);
            return sep;
        }

        private void SetBarVisible(bool on)
        {
            if (_barBox == null || _barVisible == on) return;
            _barVisible = on; if (!on) _mvBar.ClearHot(); _barBox.style.display = on ? DisplayStyle.Flex : DisplayStyle.None;
        }

        private void SetBarText(Label label, ref string cache, string value)
        {
            value ??= "";
            if (value == cache) return;
            cache = value; label.text = NoEmoji(value); _barUpdates++;
        }

        private static string FormatAsciiMinute(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return "";
            string m = FormatMinute(raw);
            return m.Length > 0 && m[m.Length - 1] == '\u2032' ? m.Substring(0, m.Length - 1) + "'" : m;
        }

        private static string FormatKoreanPeriod(string period, string min)
        {
            string p = (period ?? "").Trim();
            if (p.IndexOf("pen", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("shoot", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("승부", StringComparison.Ordinal) >= 0) return "승부차기";
            if (p.IndexOf("extra", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("연장", StringComparison.Ordinal) >= 0) return "연장";
            if (p.IndexOf("second", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("2nd", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("후반", StringComparison.Ordinal) >= 0) return "후반";
            if (p.IndexOf("first", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("1st", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("전반", StringComparison.Ordinal) >= 0) return "전반";
            int n = FirstMinuteNumber(min);
            return n > 90 ? "연장" : n > 45 ? "후반" : n >= 0 ? "전반" : "";
        }

        private void HideInFmBar(string why)
        {
            bool had = _barObject != null;
            try { if (_barObject != null) UnityEngine.Object.Destroy(_barObject); } catch (Exception) { }
            try { if (_barSettings != null) UnityEngine.Object.Destroy(_barSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM bar (lab): removed (" + why + ").");
            _mvBar.Detach(); _barObject = null; _barSettings = null; _barHolder = _barBox = _barRow = _barTopBand = _barHomeMark = _barAwayMark = _barClockPill = null;
            _barHome = _barHs = _barDash = _barAs = _barAway = _barMin = _barPeriod = null;
            for (int i = 0; i < 3; i++) _barHomeReds[i] = _barAwayReds[i] = null;
            _barBuiltPlace = null; _barVisible = false;
        }

        private void LogInFmBarMinute(DateTime now)
        {
            if (_barLogAt == DateTime.MinValue) { _barLogAt = now; return; }
            if ((now - _barLogAt).TotalSeconds < 60) return;
            if (_barOn && _barFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM bar (lab) last minute: frames {_barFrames}, shown {_barShownFrames}, text updates {_barUpdates}, " +
                    $"our work avg {_barTicks * 1e6 / f / _barFrames:0.0} µs/frame, worst {_barTicksMax * 1000.0 / f:0.00} ms, build {(_barCreateMs < 0 ? "-" : _barCreateMs.ToString("0.0"))} ms.");
            }
            _barLogAt = now; _barTicks = _barTicksMax = _barFrames = _barUpdates = _barShownFrames = 0;
        }
    }
}
