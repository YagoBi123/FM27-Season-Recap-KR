using System;
using System.Diagnostics;
using System.IO;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-v1 (LAB, default OFF; jacob 12-14 "우리도 그런 식으로 · 오버레이들만"): a test of drawing an in-match overlay INSIDE FM
    /// instead of in a separate transparent WebView2 window. Two pieces, both in one UI Toolkit document of our own (the same
    /// way as the achievement notice):
    ///   · a slim score strip (clock + score) while our match is live, and
    ///   · a GOAL card under it for 7 s when the score goes up (ours amber, theirs grey).
    /// Nothing in the game is changed; the pointer always goes through (every element ignores it). Its first error switches
    /// it off for the session and removes its objects. Once a minute while on, one log line says what it cost, so the PC can
    /// compare it with the WebView2 window: 'In-FM card (lab): ...'.
    ///
    /// Switch: BepInEx config [Lab] InFmCard, or the file BepInEx\config\yagobi-infm.txt (checked every 3 s, no restart):
    /// "1" on, "0" off; more words: the place tc (top centre, default) / tr (top right) / bl (bottom left), and dN = hold a new score N seconds (골 알림 늦추기, until the page can pass its own setting).
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private GameObject _ifObject;
        private PanelSettings _ifSettings;
        private VisualElement _ifColumn, _ifStrip, _ifStripRow, _ifGoal;
        private Label _ifTag, _ifClock, _ifScore, _ifGoalTitle, _ifGoalScore, _ifGoalWho;
        private string _ifAppliedSet;
        private bool _ifOn, _ifBroken;
        private string _ifPlace = "tc", _ifBuiltPlace;
        private DateTime _ifNextSwitch = DateTime.MinValue, _ifNextLook = DateTime.MinValue, _ifGoalAt = DateTime.MinValue, _ifLogAt = DateTime.MinValue, _ifAllLogAt = DateTime.MinValue;
        private string _ifMatch, _ifClockText, _ifScoreText;
        private int _ifHs = -1, _ifAs = -1;
        // cost counters for the minute log
        private readonly Stopwatch _ifWatch = new Stopwatch();
        private long _ifTicks, _ifTicksMax, _ifFrames, _ifUpdates, _ifGoals, _ifShownFrames;
        private double _ifCreateMs = -1;
        private const double IfGoalSeconds = 7, IfFadeIn = 0.25, IfFadeOut = 0.5;
        // who-wait-v1 (PC 12-14 kit 938d010e: FM's goal record came 5 s and 19 s after the score): the card waits for the name
        // up to 25 s, and a name that comes after 7 s gets 4 s more.
        private const double IfWaitMax = 25, IfAfterName = 4;
        private bool _ifWhoKnown;
        private DateTime _ifWhoAt = DateTime.MinValue;
        private double GoalSecondsNow(DateTime now)
        {
            double age = (now - _ifGoalAt).TotalSeconds;
            if (!_ifWhoKnown) return Math.Max(IfGoalSeconds, Math.Min(age + IfFadeOut + 0.3, IfWaitMax));
            return Math.Max(IfGoalSeconds, (_ifWhoAt - _ifGoalAt).TotalSeconds + IfAfterName + IfFadeOut);
        }

        private void TickInFm()
        {
            // Fable G-1: the switch file is read even when the strip broke, so it can still turn the GOAL box off.
            // Fable R-1: only while a match is live (or one of our pieces is up).
            var start = DateTime.UtcNow;
            ObserveOverlaySession();
            bool quickLive = LiveMatch.LiveNow;
            if (_quickLive != quickLive) { _quickLive = quickLive; _ifNextSwitch = default; }
            if (InFmPerf.Enabled) _perfFrameUtc = start;
            if ((start >= _ifNextSwitch || InFmPushStore.PollAsked) && (_ifNextSwitch == DateTime.MinValue || InFmPushStore.PollAsked || _ifObject != null || _igObject != null || _barObject != null || _coinObject != null || _infoObject != null || _scorerObject != null || _ppObject != null || _htObject != null || _ftObject != null || _moObject != null || KickWatch.At != 0 || LiveMatch.FullTimeNow != null || _ipObject != null || _recapOn || _open || LiveMatch.LiveNow))
            {
                InFmPushStore.PollAsked = false;
                try
                {
                    SyncInFmSwitches();
                    // Same switch cadence, no per-frame JSON or WebView access.
                    bool dock = InFmCfg.HasJson && InFmCfg.GetBool("pp", "cap", false);
                    if (_ppCapStyle != dock) { _ppCapStyle = dock; _ipNextLook = default; }
                }
                catch (Exception) { }
                try { QuickSwitches(); } catch (Exception ex) { QuickFailure(ex); }
                _ifNextSwitch = start.AddSeconds(LiveMatch.LiveNow || _open || AnyInFmActive() ? 3 : 30);
                if (!_sevenReadOnly) ProbeSubsOpen();   // 1911: one read-only lookup per live match, independent of the PP window.
                try { SyncSubsTab(); } catch (Exception) { }
            }
            // The quick controller must outlive the last piece it switched off.
            if (_quickOn || _quick != null)
            {
                using var cost = InFmPerf.Enabled ? new InFmPerf.Timer(PerfPart.Quick) : default;
                try { ServiceQuick(quickLive); } catch (Exception ex) { QuickFailure(ex); }
            }
            if (_sevenQuickAsked) OpenSevenSettings();
            if (InFmCost.AllOff) return;
            SampleInFmSpoiler(start);
            using (LiveAlloc.Measure(LiveAlloc.Move))
            using (InFmPerf.Enabled && (_moveOn || _activeResize != null || _hovSets.Count > 0) ? new InFmPerf.Timer(PerfPart.Move) : default)
            {
                TickInFmMove(start);
                try { TickHoverReveal(); } catch (Exception) { }
            }
            try { using (LiveAlloc.Measure(LiveAlloc.Bottom)) TickFmBottom(_ifAside); } catch (Exception) { }   // fm-bottom-v1
            if (_moveOn && _ifObject != null) _mvStrip.Tick(this, _ifMatch, _ifColumn != null && _ifColumn.style.display != DisplayStyle.None && _ifStrip != null && _ifStrip.style.display != DisplayStyle.None, () => { if (_ifColumn != null) _ifColumn.style.display = DisplayStyle.None; });
            if (_partsOn) _partsFrames++;
            if (_weblookOn) _weblookFrames++;
            if (_ifBroken) return;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                var now = start;
                if (!_ifOn) { if (_ifObject != null) HideInFm("off"); return; }   // infm-goal-v1 ticks on its own (TickInFmGoal)
                _ifFrames++;

                // Fable R-2: data, text and show/hide only 4 times a second; per frame only the GOAL card's fade.
                if (now >= _ifNextLook)
                {
                    _ifNextLook = now.AddMilliseconds(250);
                    LookInFm(now);
                }
                if (_ifGoalShown) FadeInFm(now);
                if (_ifObject != null) _ifShownFrames++;
            }
            catch (Exception e)
            {
                _ifBroken = true;
                try { Plugin.L.LogWarning("In-FM card (lab) switched off for this session after an error: " + e.Message); } catch (Exception) { }
                HideInFm("error");
            }
            finally
            {
                try
                {
                    long spent = Stopwatch.GetTimestamp() - t0;
                    _ifTicks += spent;
                    if (spent > _ifTicksMax) _ifTicksMax = spent;
                    LogInFmMinute();
                    if (_setsOn) LogInFmSetsMinute(start);
                    LogInFmAllMinute(start);
                    if (_partsOn) LogInFmPartsMinute(start);
                    if (_weblookOn) LogInFmWeblookMinute(start);
                }
                catch (Exception) { }   // Fable R-7
            }
        }

        private bool _ifGoalShown, _ifGoalHome;
        private int _ifGoalBase;
        private float _ifOpacity = -1f;
        private int _ifDelay;   // R-3: 골 알림 늦추기 (seconds), from the switch file 'dN' until the page can pass its own setting

        private void LookInFm(DateTime now)
        {
            var card = LiveMatch.CardNow;
            if (card == null || _open)
            {
                if (_ifObject != null) HideInFm(card == null ? "no live match" : "recap panel open");
                if (card == null) _ifMatch = null;   // Fable R-6
                return;
            }
            var c = card.Value;
            // PC 12-14: the strip stayed up on the half-time screen and in the dressing room → hide there.
            // PC 12-14 kit-4ffab9bd: the strip stayed on the pre-shootout dressing room and through the shootout with '00:00'.
            if (IsShootoutOrBreak(c.Period, c.Min))
            {
                if (_ifObject != null) HideInFm("shootout / break");
                return;
            }
            if (IsHalfTimePeriod(c.Period) || IsFullTimePeriod(c.Period))
            {
                if (_ifObject != null) HideInFm("half-time / full-time");
                return;
            }
            string key = OverlayMatchKey;
            if (_moveOn && _mvStrip.IsClosed(key)) { if (_ifColumn != null) _ifColumn.style.display = DisplayStyle.None; return; }
            if (_ifObject == null || _ifBuiltPlace != _ifPlace)
            {
                if (_ifObject != null) HideInFm("place changed");
                BuildInFm();
            }
            if (key != _ifMatch) { _ifMatch = key; _ifHs = _ifAs = -1; _ifGoalAt = DateTime.MinValue; _ifGoalShown = false; SetGoalVisible(false); }

            c = HoldForSpoiler(now, c);
            int hs = Whole(c.Hs), @as = Whole(c.As);
            bool up = _ifHs >= 0 && hs >= 0 && @as >= 0 && (hs > _ifHs || @as > _ifAs);
            bool ownGoalCard = !_igOn;   // infm-goal-v1: the Gemini GOAL box replaces this prototype card when 'goal' is listed
            if (_ifColumn != null && _ifColumn.style.display != DisplayStyle.Flex) _ifColumn.style.display = DisplayStyle.Flex;
            if (_ifStrip != null) _ifStrip.style.display = _barOn ? DisplayStyle.None : DisplayStyle.Flex;

            // Fable R-5: plain ASCII marks (FM's font may lack the prime and en dash).
            string clock = string.IsNullOrEmpty(c.Min) ? "" : c.Min.TrimEnd('\'', '\u2032') + "'";
            string score = Short(c.Home) + "  " + (hs < 0 ? "-" : hs.ToString()) + " - " + (@as < 0 ? "-" : @as.ToString()) + "  " + Short(c.Away);
            if (clock != _ifClockText) { _ifClockText = clock; _ifClock.text = clock; _ifUpdates++; }
            if (score != _ifScoreText) { _ifScoreText = score; _ifScore.text = score; _ifUpdates++; }

            if (up && ownGoalCard)
            {
                bool homeScored = hs > _ifHs;
                bool ours = homeScored == c.MineHome;
                _ifGoals++;
                _ifGoalAt = now;
                ApplyStripGoalLook();
                var accent = ours ? _igLook.Accent : _igLook.Dim;
                _ifGoalTitle.text = ours ? "GOAL" : "실점";
                _ifGoalTitle.style.color = new StyleColor(accent);
                _ifGoal.style.borderLeftColor = new StyleColor(ours ? _igLook.ResolveClubEdge(TryGetOurClubColor()) : _igLook.OpponentEdge);
                _ifGoalScore.text = score + (clock.Length > 0 ? "   " + clock : "");
                _ifGoalHome = homeScored;
                // Fable N-1 + who-wait-v1: a record counts as this goal's once the side's goal records outnumber its goals before
                // this one (FM can list the record before or well after the score changes).
                _ifGoalBase = homeScored ? Math.Max(0, _ifHs) : Math.Max(0, _ifAs);
                _ifGoalWho.text = WhoScored(homeScored, homeScored ? c.Home : c.Away, _ifGoalBase, out _ifWhoKnown);
                _ifWhoAt = now;
                _ifGoalShown = true; _ifOpacity = -1f;
                SetGoalVisible(!(_moveOn && _mvStrip.Folded));
                Plugin.L.LogInfo($"In-FM card (lab): goal {(ours ? "ours" : "theirs")} {hs}-{@as} at {clock}{(_ifDelay > 0 ? " (held " + _ifDelay + " s)" : "")}.");
            }
            else if (_ifGoalShown)
            {
                if (_ifHs >= 0 && (hs < _ifHs || @as < _ifAs)) { _ifGoalShown = false; SetGoalVisible(false); }   // VAR: the goal is gone
                else if (!InFmStatsHeld)
                {
                    // R-8: the scorer comes with a later full read, from the scoring side's own incident list.
                    var who = WhoScored(_ifGoalHome, _ifGoalHome ? c.Home : c.Away, _ifGoalBase, out bool known);
                    if (known && !_ifWhoKnown) { _ifWhoKnown = true; _ifWhoAt = now; _ifOpacity = -1f; }
                    if (who != _ifGoalWho.text) _ifGoalWho.text = who;
                }
            }
            if (hs >= 0) _ifHs = hs;
            if (@as >= 0) _ifAs = @as;
        }

        private void SetGoalVisible(bool on)
        {
            if (_ifGoal == null) return;
            _ifGoal.style.display = on ? DisplayStyle.Flex : DisplayStyle.None;
            if (!on) _ifOpacity = -1f;
        }

        /// <summary>The GOAL card's fade in / hold / fade out; opacity is written only when it changes.</summary>
        private void FadeInFm(DateTime now)
        {
            if (_ifGoal == null) { _ifGoalShown = false; return; }
            double age = (now - _ifGoalAt).TotalSeconds;
            double total = GoalSecondsNow(now);
            if (age >= total) { _ifGoalShown = false; SetGoalVisible(false); return; }
            float a = age < IfFadeIn ? (float)(age / IfFadeIn) : age > total - IfFadeOut ? (float)((total - age) / IfFadeOut) : 1f;
            a = Mathf.Clamp01(a);
            if (a == _ifOpacity || (a > 0f && a < 1f && Math.Abs(a - _ifOpacity) < 0.04f)) return;
            _ifOpacity = a;
            _ifGoal.style.opacity = new StyleFloat(a);
        }

        /// <summary>The scorer (and assist) once the scoring side's incident list has a goal record newer than the score change
        /// (Fable N-1: until then the last record is the previous goal's); the club name before that.</summary>
        /// <summary>Penalty shootout (FM's period text, as app.js reads it: /pen|shoot/) or a stopped clock '00:00' outside the first half.</summary>
        private static bool IsShootoutOrBreak(string period, string min)
        {
            string p = period ?? "";
            if (p.IndexOf("pen", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("shoot", StringComparison.OrdinalIgnoreCase) >= 0) return true;
            string m = (min ?? "").Trim();
            return m.StartsWith("00:00", StringComparison.Ordinal) && p.Length > 0 && p.IndexOf("First", StringComparison.OrdinalIgnoreCase) < 0;
        }

        private static string WhoScored(bool home, string club, int before, out bool known)
        {
            known = false;
            var g = LiveMatch.LastGoal(home);
            if (g != null && g.Value.Count > before && !string.IsNullOrWhiteSpace(g.Value.Scorer))
            {
                known = true;
                var name = g.Value.Scorer.Trim();
                if (name.Length > 30) name = name.Substring(0, 29) + "...";
                var assist = g.Value.Assist;
                return string.IsNullOrWhiteSpace(assist) ? name : name + "  (도움 " + assist.Trim() + ")";
            }
            return club ?? "";
        }

        private void BuildInFm()
        {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFm", 2f, out var own);
            _ifObject = host;
            _ifSettings = own;
            _ifBuiltPlace = _ifPlace;
            root.pickingMode = PickingMode.Ignore;

            var column = _ifColumn = new VisualElement();
            column.pickingMode = PickingMode.Ignore;
            column.style.position = Position.Absolute;
            column.style.alignItems = new StyleEnum<Align>(_ifPlace == "tc" ? Align.Center : _ifPlace == "tr" ? Align.FlexEnd : Align.FlexStart);
            if (_ifPlace == "bl") { column.style.left = 24f; column.style.bottom = 96f; column.style.flexDirection = FlexDirection.ColumnReverse; }
            else if (_ifPlace == "tr") { column.style.right = 24f; column.style.top = 64f; }
            else { column.style.left = 0f; column.style.right = 0f; column.style.top = 112f; }

            // The optional legacy strip shares the broadcast clock and team edge.
            // The separate legacy goal prototype retains its existing settings.
            _ifStrip = new VisualElement();
            _ifStrip.pickingMode = PickingMode.Ignore;
            _ifStrip.style.flexDirection = _moveOn ? FlexDirection.Column : FlexDirection.Row;
            if (!_moveOn) _ifStrip.style.alignItems = new StyleEnum<Align>(Align.Center);
            var look = _igLook; _ifAppliedSet = _setsActiveId;
            bool family = _setsActiveId == "muk";
            var strip = family ? Set51.Standard : look;
            _ifStrip.style.backgroundColor = new StyleColor(strip.Bg);
            _ifStrip.style.borderTopWidth = _ifStrip.style.borderBottomWidth = _ifStrip.style.borderLeftWidth = _ifStrip.style.borderRightWidth = new StyleFloat(1f);
            _ifStrip.style.borderTopColor = _ifStrip.style.borderBottomColor = _ifStrip.style.borderLeftColor = _ifStrip.style.borderRightColor = new StyleColor(strip.Border);
            if (family) Set51.Frame(_ifStrip, Set51.Club(strip.ClubEdge), 1f);
            else Round(_ifStrip, 6f);
            Pad(_ifStrip, 10f, 5f);
            var tag = _ifTag = Text("야고비 · FM 안", family ? FloorPx(14f) : 12f, strip.Accent, wrap: false);
            tag.style.marginRight = new StyleLength(10f);
            _ifClock = Text("", family ? FloorPx(17f) : 15f, family ? Set51.Mint : strip.Dim, wrap: false);
            _ifClock.style.marginRight = new StyleLength(10f);
            _ifClock.style.minWidth = new StyleLength(40f);
            _ifScore = Text("", family ? FloorPx(17f) : 15f, strip.Text, wrap: false);
            if (family)
            {
                _ifClock.style.backgroundColor = new StyleColor(Set51.Cell);
                _ifClock.style.flexShrink = new StyleFloat(0f);
                _ifClock.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                Try(() => _ifClock.style.unityFontStyleAndWeight = _ifScore.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold));
                // Lose the optional branding first if a side grip narrows the strip.
                tag.style.flexShrink = new StyleFloat(8f);
                tag.style.minWidth = new StyleLength(0f);
                tag.style.overflow = _ifScore.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
                _ifScore.style.flexShrink = new StyleFloat(1f);
                Try(() => tag.style.textOverflow = _ifScore.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));
                Pad(_ifClock, 7f, 2f);
                Round(_ifClock, 4f);
            }
            if (_moveOn) { _ifStripRow = new VisualElement { pickingMode = PickingMode.Ignore }; _ifStripRow.style.flexDirection = FlexDirection.Row; _ifStripRow.style.alignItems = new StyleEnum<Align>(Align.Center); _ifStripRow.Add(tag); _ifStripRow.Add(_ifClock); _ifStripRow.Add(_ifScore); _ifStrip.Add(_mvStrip.BuildHandleBar(this, column, _ifStrip, strip, "점수 띠", _ifPlace == "tr", _ifPlace == "tc" ? 780f : 24f, _ifPlace == "tr" ? 64f : 112f, 340f, f => { _ifStripRow.style.display = f ? DisplayStyle.None : DisplayStyle.Flex; if (f) SetGoalVisible(false); })); _ifStrip.Add(_ifStripRow); }
            else { _ifStrip.Add(tag); _ifStrip.Add(_ifClock); _ifStrip.Add(_ifScore); }
            if (_moveOn) _ifStripRow.style.flexGrow = new StyleFloat(1f);
            column.Add(_ifStrip);

            // GOAL card (hidden until a goal).
            _ifGoal = new VisualElement();
            _ifGoal.pickingMode = PickingMode.Ignore;
            _ifGoal.style.display = DisplayStyle.None;
            _ifGoal.style.marginTop = new StyleLength(8f);
            _ifGoal.style.marginBottom = new StyleLength(8f);
            _ifGoal.style.minWidth = new StyleLength(360f);
            _ifGoal.style.backgroundColor = new StyleColor(look.Bg);
            _ifGoal.style.borderTopWidth = _ifGoal.style.borderRightWidth = _ifGoal.style.borderBottomWidth = new StyleFloat(1f);
            _ifGoal.style.borderTopColor = _ifGoal.style.borderRightColor = _ifGoal.style.borderBottomColor = new StyleColor(look.Border);
            _ifGoal.style.borderLeftWidth = new StyleFloat(5f);
            _ifGoal.style.borderLeftColor = new StyleColor(look.ClubEdge);
            Round(_ifGoal, 8f);
            Pad(_ifGoal, 18f, 10f);
            _ifGoalTitle = Text("GOAL", 28f, look.Accent, wrap: false);
            _ifGoalScore = Text("", 15f, look.Text, wrap: false);
            _ifGoalWho = Text("", 13.5f, look.Dim, wrap: false);
            _ifGoalWho.style.marginTop = new StyleLength(2f);
            _ifGoal.Add(_ifGoalTitle); _ifGoal.Add(_ifGoalScore); _ifGoal.Add(_ifGoalWho);
            column.Add(_ifGoal);

            foreach (var label in new[] { tag, _ifClock, _ifScore, _ifGoalTitle, _ifGoalScore, _ifGoalWho }) label.pickingMode = PickingMode.Ignore;
            root.Add(column);
            _ifClockText = _ifScoreText = null;
            _ifCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM card (lab): drawn inside FM at '{_ifPlace}' in {_ifCreateMs:0.0} ms, {how}.");
        }

        private void HideInFm(string why)
        {
            _ifGoalShown = false;
            try { if (_ifObject != null) UnityEngine.Object.Destroy(_ifObject); } catch (Exception) { }
            try { if (_ifSettings != null) UnityEngine.Object.Destroy(_ifSettings); } catch (Exception) { }
            if (_ifObject != null) Plugin.L.LogInfo("In-FM card (lab): removed (" + why + ").");
            _mvStrip.Detach(); _ifObject = null; _ifSettings = null; _ifColumn = _ifStrip = _ifStripRow = _ifGoal = null;
            _ifTag = _ifClock = _ifScore = _ifGoalTitle = _ifGoalScore = _ifGoalWho = null;
            _ifBuiltPlace = null;
        }

        private void LogInFmMinute()
        {
            var now = DateTime.UtcNow;
            if (_ifLogAt == DateTime.MinValue) { _ifLogAt = now; return; }
            if ((now - _ifLogAt).TotalSeconds < 60) return;
            if (_ifOn && _ifFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM card (lab) last minute: frames {_ifFrames}, shown {_ifShownFrames}, text updates {_ifUpdates}, goals {_ifGoals}, " +
                    $"our work avg {_ifTicks * 1e6 / f / _ifFrames:0.0} µs/frame, worst {_ifTicksMax * 1000.0 / f:0.00} ms, build {(_ifCreateMs < 0 ? "-" : _ifCreateMs.ToString("0.0"))} ms.");
            }
            _ifLogAt = now;
            _ifTicks = _ifTicksMax = _ifFrames = _ifUpdates = _ifGoals = _ifShownFrames = 0;
        }
        private bool AnyInFmActive() => _quick != null || _ifOn || _igOn || _barOn || _coinOn || _infoOn || _scorerOn || _ppOn || _htOn || _ftOn || _recapOn || _setsOn || IsInFmPushChannelOn() || CountInFmDocs() > 0;
        private int CountInFmDocs() => (_quick != null ? 1 : 0) + (_ifObject != null ? 1 : 0) + (_igObject != null ? 1 : 0) + (_barObject != null ? 1 : 0) + (_coinObject != null ? 1 : 0) + (_infoObject != null ? 1 : 0) + (_scorerObject != null ? 1 : 0) + (_ppObject != null ? 1 : 0) + (_ipObject != null ? 1 : 0) + (_htObject != null ? 1 : 0) + (_ftObject != null ? 1 : 0);
        private void LogInFmAllMinute(DateTime now) {
            if (_ifAllLogAt == DateTime.MinValue) { _ifAllLogAt = now; return; }
            if ((now - _ifAllLogAt).TotalSeconds < 60) return;
            _ifAllLogAt = now;
            if (!AnyInFmActive()) return;
            double sum = 0; void Add(double v) { if (v >= 0) sum += v; }
            Add(_ifCreateMs); Add(_igCreateMs); Add(_barCreateMs); Add(_infoCreateMs); Add(_scorerCreateMs); Add(_ppCreateMs); Add(_ipCreateMs); Add(_htCreateMs); Add(_ftCreateMs);
            static string Ms(double v) => v < 0 ? "-" : v.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture);
            Plugin.L.LogInfo($"In-FM all (lab) last minute: documents {CountInFmDocs()}, build ms {sum:0.0} (card {Ms(_ifCreateMs)}, goal {Ms(_igCreateMs)}, bar {Ms(_barCreateMs)}, info {Ms(_infoCreateMs)}, scorer {Ms(_scorerCreateMs)}, pp {Ms(_ppCreateMs)}, push {Ms(_ipCreateMs)}, ht {Ms(_htCreateMs)}, ft {Ms(_ftCreateMs)}).");
        }

        private static int Whole(string v) => int.TryParse(v, System.Globalization.NumberStyles.Integer, System.Globalization.CultureInfo.InvariantCulture, out var n) ? n : -1;

        private static string Short(string club)
        {
            if (string.IsNullOrEmpty(club)) return "?";
            club = club.Trim();
            return club.Length <= 14 ? club : club.Substring(0, 13) + "...";
        }
    }
}
