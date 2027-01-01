using System;
using System.Collections.Generic;
using System.Linq;
using System.Runtime.InteropServices;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// The season review inside the game: a UI Toolkit panel on our own GameObject, UIDocument
    /// and PanelSettings, drawn from a <see cref="PanelModel"/>. It only reads from the game
    /// (the list of UI documents and panel settings, and the font of one game label) and only
    /// creates and removes its own objects. No game element is changed. The guarded panel
    /// handlers only queue exports. PNG files are written outside the read-only scope.
    ///
    /// The panel is an extra. Its first unexpected error disables it for the rest of the
    /// session, logs once and removes its own objects; the report writer is never involved.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private static readonly Color MarkGold = new Color(0.949f, 0.694f, 0.204f, 1f);
        private const int VkEscape = 0x1B;
        private const int VkLButton = 0x01;   // close-btn-v1
        private bool _closeHot, _lmbWasDown, _closeAsk;
        private const int VkLeft = 0x25, VkUp = 0x26, VkRight = 0x27, VkDown = 0x28;
        private bool _leftWasDown, _rightWasDown, _scrollBroken;
        private const string OwnName = "SeasonRecapKRPanel";
        private const string DefaultThemePanel = "HighlightingLayerSettings";
        private const int FallbackCharsPerLine = 120; // only for the positioned-text fallback

        // Dashboard palette: deep navy page, bordered navy cards, amber headings.
        private static readonly Color UrgentColor = new Color(1f, 0.408f, 0.373f, 1f);  // contract under a year: red
        private static readonly Color SoonColor = new Color(1f, 0.635f, 0.255f, 1f);    // under two years: orange

        private readonly SeasonController _controller;
        private Hotkey _hotkey;
        private string _hotkeyParsedFrom;
        private bool _disabled, _open, _escWasDown;
        private bool _openWhenIdle;
        private bool _openedByUser; // reopen-user-v1: the open panel was asked for with the hotkey (not the season-end popup)
        private int _generation;

        // Our own objects; all of them are removed on close.
        private GameObject _object;
        private PanelSettings _settings;
        private VisualElement _box, _body;
        private readonly List<Button> _tabButtons = new();
        private readonly List<Button> _groupButtons = new();
        private readonly List<int> _groupOfButton = new();
        private VisualElement _subBar;
        private bool _sideNav;   // rcfm-1
        private VisualElement _pageHost;
        private Button _previousPage, _nextPage;
        private Label _pagePosition;
        private int _pageIndex;
        private readonly List<Il2CppSystem.Action> _handlers = new(); // click handlers, kept alive while shown
        private PanelModel _model;
        // panel-busy-v1: true from Open until the first real content is drawn; when the game gets busy (a match starts) meanwhile,
        // the empty '불러오는 중' panel steps aside and comes back once the game is idle again.
        private bool _loading;
        // recap-loadline-v1 (jacob 12-11 "켜지는거 알수있는 표시"): a live line under '불러오는 중' with the step, values read and seconds.
        private Label _loadLine;
        // recap-pre-v1: one quiet read a few seconds after a save is loaded and the game sits idle, so Ctrl+F6 opens at once.
        private bool _prefetching, _prefetchDone, _careerLoaded;
        private DateTime _idleSince = DateTime.MaxValue, _nextCareerCheck;
        private const double PrefetchIdleSeconds = 12;
        private DateTime _loadStartedAt, _nextLoadLine;
        private DateTime _loadingBusySince = DateTime.MinValue;
        private ScrollView[] _tabViews;
        private readonly List<(VisualElement Row, List<(VisualElement Portrait, Label Name, Label Rating)> Players)> _pitchRows = new();
        private int _pitchRowHeight;
        private readonly Dictionary<VisualElement, string> _shirtNumbers = new(ReferenceEqualityComparer.Instance);   // recap-pitch-tall-v1

        private bool _stylesProbed, _rows, _wrap, _right, _clip, _absolute, _haveFont, _loggedHost, _loggedLayout;
        private StyleEnum<Overflow> _hidden;
        private int _measureIn; // frames until the tab's layout is measured for the log (0 = not waiting)
        private ScrollView _measureView;
        private StyleEnum<FlexDirection> _rowDirection;
        private PanelSize _panelSize = PanelSize.Large;
        private bool _resizeAsk; // win-full-v1: the window-size button rebuilds the box on the next frame, not inside its own click
        private StyleEnum<WhiteSpace> _wrapNormal;
        private StyleEnum<TextAnchor> _alignRight;
        private FontDefinition _font;
        /// <summary>Panel settings of the game screen whose label showed Korean: its text settings hold the
        /// fallback fonts that draw Hangul (custom skins can keep them on a different panel).</summary>
        private PanelSettings _hangulPanel;

        private ReportPanel(SeasonController controller) => _controller = controller;

        /// <summary>Neither review nor career check needs a host when both settings are off.</summary>
        public static ReportPanel Create(SeasonController controller)
        {
            try
            {
                if (!Plugin.PanelEnabled.Value && !Plugin.CareerCheckToast.Value) return null;
                return new ReportPanel(controller);
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning("In-game panel unavailable: " + e.Message);
                return null;
            }
        }

        // ── Keys ───────────────────────────────────────────────────────────

        /// <summary>hot-v1: the in-game review is open (someone is reading it): the core is not swapped then.</summary>
        public bool Showing => _open;

        /// <summary>hot-v1: everything this panel put in the game goes (the core is being swapped out).</summary>
        public void Shutdown()
        {
            StopNativeGoal();
            DropQuick();
            try { HideInFmPk("shutdown"); } catch (Exception) { }
            try { HideInFmMoment("shutdown"); } catch (Exception) { }
            try { DropBars("shutdown"); } catch (Exception) { }
            try { HideInFmCast("shutdown"); } catch (Exception) { }
            try { if (_open) Close(); } catch (Exception) { }
            try { HideToast(); } catch (Exception) { }
            try { HideInFmGoal("shutdown"); } catch (Exception) { }
            try { ShowFmBottom("shutdown"); } catch (Exception) { }   // fm-bottom-v1
            try { HideInFmInfo("shutdown"); } catch (Exception) { }
            try { HideInFmScorer("shutdown"); } catch (Exception) { }
            ResetSub();
            try { HideInFmPp("shutdown"); } catch (Exception) { }
            try { HideInFmPush("shutdown"); } catch (Exception) { }
            try { HideInFmMonth("shutdown"); } catch (Exception) { }
            try { Teardown(); } catch (Exception) { }
        }

        // Separate active-frame cost from the minute line, which sums document work across many turns.
        private long _kickSampleUntil, _kickSamplePeak;
        private int _kickSamples, _kickOver;
        private bool _kickGoalUp;
        private string _kickSampleKind;

        private void NoteKickFrame(long start, bool entered)
        {
            if (start == 0 || !_hitchLab) return;
            long now = System.Diagnostics.Stopwatch.GetTimestamp();
            long freq = System.Diagnostics.Stopwatch.Frequency;
            bool goal = IsInFmGoalShowing || IsInFmScorerShowing;
            bool rising = goal && !_kickGoalUp;
            _kickGoalUp = goal;
            if (_kickSampleUntil != 0 && (now >= _kickSampleUntil || entered || rising || !_kickBound))
            {
                try { Plugin.L.LogInfo(FormattableString.Invariant(
                    $"[infm-build] {_kickSampleKind} overlay peak {_kickSamplePeak * 1000d / freq:0.000} ms frames {_kickSamples} over8 {_kickOver}")); }
                catch (Exception) { }
                _kickSampleUntil = 0;
            }
            if (entered || rising)
            {
                _kickSampleKind = rising ? "goal" : "KO";
                _kickSampleUntil = now + 5 * freq;
                _kickSamplePeak = _kickSamples = _kickOver = 0;
            }
            if (_kickSampleUntil == 0) return;
            long ticks = now - start;
            _kickSamplePeak = Math.Max(_kickSamplePeak, ticks);
            _kickSamples++;
            if (ticks * 1000d / freq > 8d)
            {
                _kickOver++;
                LogHitch("infm", _kickSampleKind, ticks * 1000d / freq);
            }
        }

        public void Tick()
        {
            if (InFmPerf.Enabled && !_disabled) BeginPerfFrame();
            if (_disabled)
            {
                StopKickWindow();
                if (_quick != null) DropQuick();
                // A switched-off panel still takes its achievement notice away.
                if (_toastObject != null) HideToast();
                if (_igObject != null) HideInFmGoal("panel off");
                if (_infoObject != null || _deskSteps != null) HideInFmInfo("panel off");
                if (_scorerObject != null || _scorerOwnedTextures.Count > 0) HideInFmScorer("panel off");
                if (_subH != null) ResetSub();
                if (_ppObject != null) HideInFmPp("panel off");
                if (HasPushState) HideInFmPush("panel off");
                if (_moObject != null) HideInFmMonth("panel off");
                if (_pkObject != null) HideInFmPk("panel off");
                if (_moment != null || _momentSave != null || _boards != null) HideInFmMoment("panel off");
                if (_castView != null) HideInFmCast("panel off");
                if (_barHost != null) DropBars("panel off");
                try { ShowFmBottom("panel off"); } catch (Exception) { }   // fm-bottom-v1 Fable FIX-1
                try { InFmPushStore.SetState(false, "[]"); } catch (Exception) { }
                InFmRecapWanted = false;
                return;
            }
            // The review can be switched off independently. Close its UI once and keep only the load notice.
            if (!Plugin.PanelEnabled.Value)
            {
                if (_checkOnly)
                {
                    if (_checkVisible) TickToast();
                    if (!LiveMatch.LiveNow && DateTime.UtcNow >= _nextCareerCheck && Plugin.CareerCheckToast.Value)
                        try { PrefetchTick(); } catch (Exception e) { Disable("career check", e); }
                    return;
                }
                _checkOnly = true;
                StopKickWindow();
                if (_quick != null) DropQuick();
                if (_open) Guarded("off", () => Close());
                if (_toastObject != null) HideToast();
                if (_igObject != null) HideInFmGoal("panel off");
                if (_infoObject != null || _deskSteps != null) HideInFmInfo("panel off");
                if (_scorerObject != null || _scorerOwnedTextures.Count > 0) HideInFmScorer("panel off");
                if (_subH != null) ResetSub();
                if (_ppObject != null) HideInFmPp("panel off");
                if (HasPushState) HideInFmPush("panel off");
                if (_moObject != null) HideInFmMonth("panel off");
                if (_pkObject != null) HideInFmPk("panel off");
                if (_moment != null || _momentSave != null || _boards != null) HideInFmMoment("panel off");
                if (_castView != null) HideInFmCast("panel off");
                if (_barHost != null) DropBars("panel off");
                try { ShowFmBottom("panel off"); } catch (Exception) { }   // fm-bottom-v1 Fable FIX-1
                try { InFmPushStore.SetState(false, "[]"); } catch (Exception) { }
                InFmRecapWanted = false;
                return;
            }
            _checkOnly = false;
            try
            {
                ParseHotkey();
                FitPitch();
                TickArtwork();
                // rcu-fmscale-v1 (Fable M-1): a resolution/window change rebuilds the host, which re-reads FM's zoom (two int compares a frame).
                if (_open && Plugin.RecapOnly && _settings != null && (Screen.width != s_recapW || Screen.height != s_recapH)) { s_recapW = Screen.width; s_recapH = Screen.height; _resizeAsk = true; }
                if (_open && Plugin.RecapOnly && PngTick()) return;
                TickToast();
                if (Plugin.Overlays) TickOvSettings();
                long kickStart = System.Diagnostics.Stopwatch.GetTimestamp();
                _inFmBudget.Begin(UnityEngine.Time.frameCount, kickStart);
                if (_hitchLab) { _hitchGc0 = GC.CollectionCount(0); _hitchGc2 = GC.CollectionCount(2); }
                using var scaleFrame = BeginInFmScaleFrame();
                TickSoft();   // soft-v1
                bool wasPlaying = _kickPlayed, wasAside = _ifAside;
                if (InFmStepAside() || wasAside)
                {
                    StopNativeGoal();
                    // Hide immediately. On close, let FM finish its own layout first.
                    _inFmBudget.Hold();
                    StopKickWindow();
                    if (_cast != null) DropCast();
                    if (!MomentTalk) { if (_moment != null || InFmMomentStore.Count > 0) MomentAside(); }   // one screen may replace another, or a scene arrive, while it is open
                    else TickInFmMoment();   // moment-band-v1: a scene goes on as a thin band under FM's team talk
                }
                else   // infm-aside-v1: FM's in-match tactics screen (and its dialogs) wins
                {
                TickInFm();
                TickKickBuild(DateTime.UtcNow);
                // Only observe scores / advance clocks on entry. Defer the first
                // sample, bind, texture upload and any cold queue work until later.
                if (!wasPlaying && _kickPlayed) _inFmBudget.Hold();
                TickGoalEffects();
                TickInFmGoal();   // infm-goal-v1 (lab, Gemini, default off)
                TickInFmPk();     // infm-pktrack-v1 (lab, Gemini, default off)
                TickInFmMoment(); // momentfx-v1: win, title, MOM and save scenes from the coin shop
                TickInFmCast();   // laliga-cast-v1: broadcast graphics over the match
                TickInFmInfo();
                TickInFmScorer(); // infm-scorer-v1 (lab, default off)
                TickVarCheck();   // var-down-v1: a running VAR check takes both off the screen
                TickFmGoalLine(); // fm-line-v1: FM's own goal line gives way to our GOAL scene
                TickNativeGoal(); // fm-popup-v1 (lab, nativegoal=on): after the normal release / VAR checks
                TickInFmPp();     // infm-pp-v1 (lab, default off)
                TickInFmSub();
                TickInFmBars();   // bar-moments-v1: kick-off, half and full time, shoot-out, title, substitutions and a sending-off in the competition's look
                if (InFmPerf.Enabled && IsInFmPushChannelOn() && !_ipBroken)
                    MeasurePush();
                else TickInFmPush();   // infm-push-v1 (lab, Gemini, default off)
                TickTogether();   // together-v1: a red card, a substitution and an injury at once stand under each other
                TickInFmMonth();  // infm-month-v1 (lab, Gemini, default off)
                if (_asideRestoring) RestoreAsideRoot();
                }
                if (wasAside == _ifAside) TickInFmRecap();  // skip both transition frames
                TickBuildQueue(); // buildspike-v1 (GPT 61)
                NoteKickFrame(kickStart, !wasPlaying && _kickPlayed);
                if (_measureIn > 0 && --_measureIn == 0) LogLayout();
                if (_closeAsk) { _closeAsk = false; if (_open) { _openedByUser = false; Guarded("close", () => Close()); } }   // close-btn-v2
                if (_resizeAsk) { _resizeAsk = false; if (_open && _box != null) Guarded("resize", () => { var keep = _model; int page = _pageIndex; Teardown(); CreateHost(); if (keep != null) Render(keep, page); }); }
                if (_open && _a3MidLack) Guarded("half recap", A3MidTick);   // read-wait-v1
                if (_rxPending != null || _rxMeasure) Guarded("recap events", RxDrain);
                if (A3PaintBusy && (_open || _a3Keep.Count > 0)) Guarded("recap paint", A3PaintTick);   // recap-draw-v1
                if (_open || _freshBusySeen || _freshRestoreTicks > 0) Guarded("recap fresh", FreshTick);   // recap-fresh-v1 (v2: only while open)
                if (_controller.HasCompletedPanel && GameHasFocus()
                    && _controller.TakeCompletedPanel() is { } completed)
                {
                    bool shown = false;
                    Guarded("season end", () =>
                    {
                        _controller.CancelPanelRead();
                        _openWhenIdle = false;
                        _openedByUser = false;
                        Plugin.L.LogInfo("Panel: opened by itself for the season-end review.");
                        _generation++;
                        if (!_open) CreateHost();
                        _open = true;
                        _escWasDown = _leftWasDown = _rightWasDown = true;
                        _recapMode = RecapMode.Season;
                        _rxOld = false;
                        _rxIndex = 0;
                        _recapSettings = false;
                        _periodPicked = true;
                        _recapMonth = RecapCalendar.Previous(completed.Document?.Data?.Date);
                        _statusSlot = false; _loading = false;
                        Render(completed);
                        shown = true;
                    });
                    if (shown) _controller.ConfirmCompletedPanel(completed);
                    return;
                }
                // Only the recap-only edition starts with the checkpoint page.
                // Full-edition users retain the existing small notice.
                if (!_open && !_openWhenIdle && _toastObject == null && GameHasFocus() && !_controller.GameBusy() && _controller.TakeMidSeasonPopup())   // toast-once-v1: waits for a notice still up
                {
                    if (Plugin.RecapOnly)
                    {
                        _openedByUser = false;
                        Guarded("half-season", () => OpenRecap(halfPopup: true));
                        return;
                    }
                    var strings = Plugin.LoadStrings();
                    Plugin.L.LogInfo("Panel: mid-season review ready, shown as a notice (not opened).");
                    // mid-recap-v1: how many days are left, our place and the places to strengthen first; the four pages open with the key.
                    string title = _controller.MidSeasonWindowDays is int days && days >= 0
                        ? days == 0 ? strings.Get("mid.toast.today") : strings.Format("mid.toast.window", ("n", days)) : strings.Get("mid.toast.title");
                    ShowToast(new AchievementToast(title, strings.Code == "ko" ? _controller.MidSeasonLine : null,
                        strings.Format("mid.toast.hint", ("key", Plugin.PanelHotkeyText.Value ?? Plugin.DefaultPanelHotkey)), new List<ToastBadge>()));
                    return;
                }
                if (_open && _loading && _loadLine != null && DateTime.UtcNow >= _nextLoadLine)
                {
                    _nextLoadLine = DateTime.UtcNow.AddMilliseconds(500);
                    try { _loadLine.text = LoadingLine(); } catch (Exception) { _loadLine = null; }
                }
                if (_controller.TakePanelRefresh(_model?.Source ?? _model) is { } refreshed && _open)
                    Guarded("refresh", () => Render(refreshed, _pageIndex));
                // panel-busy-v1 (버밍엄 1/1 09:50: the mid-season review opened on the team screen, the match started a minute later and the
                // panel sat on '불러오는 중' over FM for the whole match): still loading and the game busy for 3 s → close, reopen when idle
                if (_open && _loading)
                {
                    if (!_controller.GameBusy()) _loadingBusySince = DateTime.MinValue;
                    else if (_loadingBusySince == DateTime.MinValue) _loadingBusySince = DateTime.UtcNow;
                    else if (DateTime.UtcNow - _loadingBusySince > TimeSpan.FromSeconds(3))
                    {
                        Plugin.L.LogInfo("Panel: still loading and the game got busy (match?): closed, it opens again when the game is idle.");
                        Guarded("busy", () => Close());
                        _openWhenIdle = _openedByUser; // reopen-user-v1: only a panel the player opened comes back by itself
                        if (_openWhenIdle) ShowQueuedToast();
                        return;
                    }
                }
                if (!_open) PrefetchTick();
                if (Plugin.RecapOff) { if (_hotkey.PressedThisFrame()) AskOvSettings(); return; }   // overlays only: the key opens their settings
                if (_hotkey.PressedThisFrame())
                {
                    if (_open) { _openedByUser = false; Guarded("close", () => Close()); }
                    else if (_openWhenIdle) { _openWhenIdle = false; if (_queuedToast) HideToast(); }
                    else if (_controller.GameBusy()) { _openWhenIdle = true; _openedByUser = true; Plugin.L.LogInfo("Panel: hotkey while the game is busy, opens when idle."); ShowQueuedToast(summary: true); }
                    else { _openedByUser = true; Plugin.L.LogInfo("Panel: opened by the hotkey."); Guarded("open", Open); }
                    return;
                }
                if (_openWhenIdle && GameHasFocus() && !_controller.GameBusy())
                {
                    _openWhenIdle = false;
                    if (_queuedToast) HideToast();
                    Plugin.L.LogInfo("Panel: opened when the game got idle (asked with the hotkey).");
                    Guarded("open", Open);
                    return;
                }
                if (!_open) return; // Esc is not read at all while the panel is closed

                var escDown = IsDown(VkEscape) && GameHasFocus();
                if (escDown && !_escWasDown)
                {
                    // rcx-esc-v1 (Fable 4 N-1): same as the AI edition: only the old detail tabs go back to the contents; on a chapter Esc closes
                    if (RxAvailable(_model) && _rxOld && !_rxFallback)
                        Guarded("recap contents", () => RxReturn(RxContentsPage));
                    else { _openedByUser = false; Guarded("close", () => Close()); }
                }
                _escWasDown = escDown;
                // close-btn-v1: left button released over 닫기 (the click event did not come)
                var lmbDown = IsDown(VkLButton) && GameHasFocus();
                if (_open && _closeHot && _lmbWasDown && !lmbDown)
                {
                    _closeHot = false; _openedByUser = false;
                    Plugin.L.LogInfo("Panel: closed by the close button (pointer up).");
                    Guarded("close", () => Close());
                }
                _lmbWasDown = lmbDown;
                if (_open) ArrowKeys();
            }
            catch (Exception e) { Disable("keys", e); }
        }

        private void ParseHotkey()
        {
            var text = Plugin.PanelHotkeyText.Value;
            if (text == _hotkeyParsedFrom) return;
            _hotkeyParsedFrom = text;
            if (!Hotkey.TryParse(text, out _hotkey))
            {
                Plugin.L.LogWarning($"Invalid PanelHotkey '{text}', falling back to {Plugin.DefaultPanelHotkey}.");
                Hotkey.TryParse(Plugin.DefaultPanelHotkey, out _hotkey);
            }
            // Older versions defaulted to F10, and BepInEx keeps the value in existing config
            // files. Only point it out; the user's setting is never changed.
            if (_hotkey.ToString() == "F10" && OtherPluginLoaded("com.woba.fm26.managerlife"))
                Plugin.L.LogWarning($"PanelHotkey F10 is also ManagerLife's panel key, so both panels open. "
                                    + $"Set PanelHotkey (e.g. {Plugin.DefaultPanelHotkey}) in BepInEx/config/{Plugin.Guid}.cfg while the game is closed.");
            if (!_hotkey.Disabled && Hotkey.TryParse(Plugin.HotkeyText.Value, out var report) && report.ToString() == _hotkey.ToString())
                Plugin.L.LogWarning($"PanelHotkey and Hotkey are both {_hotkey}: the key will open the panel and write a report.");
            Plugin.L.LogInfo($"Panel hotkey: {_hotkey}");
        }

        private static bool OtherPluginLoaded(string guid)
        {
            try { return BepInEx.Unity.IL2CPP.IL2CPPChainloader.Instance.Plugins.ContainsKey(guid); }
            catch (Exception) { return false; }
        }

        // ── Open / close ───────────────────────────────────────────────────

        private void Open() => OpenRecap(halfPopup: false);

        private void OpenRecap(bool halfPopup)
        {
            int generation = ++_generation;
            var strings = Plugin.LoadStrings();
            _partialTries = 0;

            CreateHost();
            _open = true;
            _escWasDown = _leftWasDown = _rightWasDown = true; // an Esc held while opening must be released first
            // panel-last-v1 (screens-up ⑤; PC test 211: every Ctrl+F6 sat ~50 s on '불러오는 중'): the review seen last time opens at once
            // with a line saying so, and the fresh read replaces it when it ends (on the page the player is on). Only within this FM run.
            _periodPicked = _recapSettings = false;
            _recapMode = RecapMode.Season;
            _recapMonth = default;
            _pageIndex = 0;
            CareerSwitched(true);   // rcx-career-v1: never open with another save's kept review
            var last = _stampUnknown && _careerStamp != null ? null : _lastShown;
            if (!KeptFitsToday(last)) last = null;
            if (halfPopup)
            {
                // Do not flash a stale page from a different day or save. A completed
                // quiet read for this exact checkpoint can be displayed immediately.
                _periodPicked = true;
                _recapMode = RecapMode.Half;
                if (_controller.SameCheckpoint(last?.Document?.Data))
                {
                    _recapMonth = RecapCalendar.Previous(last.Document.Data.Date);
                    _loading = false;
                    Render(last);
                    return;
                }
                last = null;
            }
            else StartPeriod(last);
            bool stale = last != null && last.Message == null && last.Document != null && last.Tabs.Count > 0;
            _statusSlot = stale;
            _loading = true; _loadingBusySince = DateTime.MinValue;
            _loadStartedAt = DateTime.UtcNow; _nextLoadLine = DateTime.MinValue;
            if (_toastObject != null && (_queuedToast || _monthToastVisible)) HideToast();
            if (stale) Render(WithNotice(last, strings.Format(_lastShownPre ? "panel.pre" : "panel.stale", ("when", _lastShownAt.ToString("HH:mm")))));
            else Render(PanelModelBuilder.Message(strings, "panel.loading"));

            Action<PanelModel> show = model => Guarded("show", () =>
            {
                _prefetching = false;
                if (!_open || generation != _generation) return;
                _loading = false;
                if (model != null && model.Message == null) { _lastShown = model; _lastShownAt = DateTime.Now; _lastShownPre = false; }
                if (halfPopup)
                {
                    if (!_controller.SameCheckpoint(model?.Document?.Data)) { Close(); return; }
                    _recapMonth = RecapCalendar.Previous(model.Document.Data.Date);
                }
                else StartPeriod(model);
                Render(model, stale && model != null && model.Message == null ? _pageIndex : 0);
                PartialAgain(model);   // recap-part-v1
            });
            // recap-pre-v1: a quiet pre-read already under way is taken over, not started again.
            if (_prefetching && _controller.PanelReadPending) { Plugin.L.LogInfo("Panel: took over the pre-read in progress."); _controller.WaitOnPanelRead(show); }
            else { _prefetching = false; _controller.RequestPanelRead(show); }
        }

        /// <summary>recap-pre-v1: after a save is loaded and the game has been idle for a few seconds (no match, no day
        /// processing), read the review once without showing it; Ctrl+F6 then opens it at once and refreshes it.
        /// Leaving the save (no career) forgets the kept review, so another save never shows it.</summary>
        private void PrefetchTick()
        {
            var now = DateTime.UtcNow;
            if (now >= _nextCareerCheck)
            {
                _nextCareerCheck = now.AddSeconds(2);
                bool loaded = SeasonController.CareerLoaded();
                if (!loaded && _careerLoaded)
                {
                    if (Plugin.RecapOnly) _controller.ResetPanelMonth();
                    _lastShown = null; _prefetchDone = false; _idleSince = DateTime.MaxValue;
                    if (_prefetching) { _controller.CancelPanelRead(); _prefetching = false; }
                    _careerStamp = _stampSeen = null;
                }
                else if (loaded && !_controller.GameBusy()) CareerSwitched(false);
                // A single missed binding can occur around kickoff. Require a second idle miss.
                if (!loaded && !LiveMatch.LiveNow) ObserveCareerCheck(null);
                _careerLoaded = loaded;
                if (_checkOnly) return;
                if (Plugin.RecapOff) { if (loaded) OvSettingsHint(); return; }
                // A quiet notice waits behind a mid-season / achievement notice and the
                // game busy gate. Use the existing two-second check, never open a panel.
                if (Plugin.RecapOnly && loaded && !_open && !_openWhenIdle && _toastObject == null && GameHasFocus()
                    && _controller.TakeMonthToast() is { } monthToast)
                {
                    _toastPlain = true;
                    try { ShowToast(monthToast); } finally { _toastPlain = false; }
                    _monthToastVisible = true;
                }
                // Reuse the existing career check, queue and read takeover. A failed
                // month read is spent too: never reschedule it on every idle check.
                if (Plugin.RecapOnly && loaded && !_openWhenIdle && !_prefetching && GameHasFocus()
                    && _controller.ObservePanelMonth(CacheQuietMonth))
                {
                    _prefetching = _prefetchDone = true;
                    return;
                }
            }
            if (_prefetchDone || !_careerLoaded || _openWhenIdle || Plugin.PanelPrefetch?.Value == false) return;
            if (_controller.GameBusy() || !GameHasFocus()) { _idleSince = DateTime.MaxValue; return; }
            if (_idleSince == DateTime.MaxValue) { _idleSince = now; return; }
            if ((now - _idleSince).TotalSeconds < PrefetchIdleSeconds || _lastShown != null) return;
            _prefetchDone = true;
            _prefetching = true;
            Plugin.L.LogInfo("Panel: quiet pre-read after the save load (Ctrl+F6 then opens at once).");
            _controller.RequestPanelRead(model => Guarded("pre-read", () =>
            {
                _prefetching = false;
                if (model == null || model.Message != null) { _prefetchDone = false; _idleSince = DateTime.MaxValue; return; }
                // recap-part-v1: a pre-read made before FM had the fixtures and line-ups is tried again later (3 times at most)
                // recap-wait-v1 (jacob 12-24: an empty page for the whole read): it is still kept meanwhile, so Ctrl+F6 opens on it at
                // once (with the '미리 읽어 둔 결산' line) instead of an empty page; the panel's own fresh read replaces it as before
                _lastShown = model; _lastShownAt = DateTime.Now; _lastShownPre = true;
                if (PartialRead(model) && ++_prePartial <= 3) { Plugin.L.LogInfo("Panel: pre-read was partial; kept for now, trying again later."); _prefetchDone = false; _idleSince = DateTime.MaxValue; return; }
                Plugin.L.LogInfo("Panel: pre-read ready.");
            }), userWaiting: false);
        }

        private void CacheQuietMonth(PanelModel model)
        {
            _prefetching = false;
            if (model == null || model.Message != null) return;
            _lastShown = model;
            _lastShownAt = DateTime.Now;
            _lastShownPre = true;
        }

        private PanelModel _lastShown;
        // rcx-career-v1 (PC m8 6.0.33: loading Birmingham from inside the Bradford save, Ctrl+F6 opened the Bradford review pre-read at 20:33
        // for ~15 s, and the queued toast showed Bradford numbers): FM stays 'career loaded' through a save switch, so the 2 s unload check
        // never fired. The kept review now belongs to the game object it was read under; a new one drops it (and any quiet pre-read).
        // v1b (PC m9: the object pointer changed 4× within one save → false drops): the stamp is save name + club name, a change must
        // be seen on two checks in a row (2 s apart, never while FM is busy loading or kicking off) unless the player is opening the panel,
        // and a dropped pre-read is re-armed at most 3 times per FM run (Fable S-1).
        private string _careerStamp, _stampSeen;
        private int _preReArm;
        // v1d (final PC 6.0.33: ~30 s after loading Leyton from Birmingham, GameName/club peeks were still Birmingham's, so Ctrl+F6
        // showed Birmingham first): the kept review must also be from FM's current day or up to 14 days before it. A save switch almost
        // always lands on another date; a long day jump just opens fresh. Unknown dates keep the old behaviour. Nothing is dropped.
        private bool KeptFitsToday(PanelModel model)
        {
            var kept = model?.Document?.Data?.Date;
            if (kept == null) return true;
            var now = _controller.FmDayNow();
            if (now == null) return true;
            double days = (now.Value.Date - kept.Value.Date).TotalDays;
            if (days >= 0 && days <= 14) return true;
            Plugin.L.LogInfo("Panel: kept review is from " + kept.Value.ToString("yyyy-MM-dd") + ", FM is on " + now.Value.ToString("yyyy-MM-dd") + "; opening fresh.");
            return false;
        }
        private bool _stampUnknown, _stampLogged;
        private bool CareerSwitched(bool now)
        {
            var stamp = SeasonController.CareerStamp(out string game);
            if (!now && !LiveMatch.LiveNow) ObserveCareerCheck(game);
            _stampUnknown = stamp == null;   // v1c (Fable S-2): Open skips the kept review once while the save can't be named
            if (stamp == null) return false;
            if (_careerStamp == null && !_stampLogged) { _stampLogged = true; Plugin.L.LogInfo("Panel: save stamp '" + stamp + "'."); }
            if (_careerStamp == null || stamp == _careerStamp) { _careerStamp = stamp; _stampSeen = null; return false; }
            if (!now && stamp != _stampSeen) { _stampSeen = stamp; return false; }
            _careerStamp = stamp; _stampSeen = null;
            Plugin.L.LogInfo("Panel: another save was loaded; the kept review was dropped.");
            if (Plugin.RecapOnly) _controller.ResetPanelMonth();
            _lastShown = null; _idleSince = DateTime.MaxValue;
            _prefetchDone = ++_preReArm > 3;
            if (_prefetching) { _controller.CancelPanelRead(); _prefetching = false; }
            return true;
        }
        private bool _lastShownPre;

        // recap-part-v1 (PC ecc8642f: Ctrl+F6 ~10 s after a load showed '리그 0경기 남음', no schedule, no line-ups, other scores, and
        // stayed so for minutes): a read taken before FM had filled its fixtures has league games left = 0 while fewer games than
        // a double round robin were played and nothing is upcoming. The open panel reads again a few seconds later (4 times at most).
        private int _partialTries, _prePartial;
        private bool _partialFix;

        private static bool PartialRead(PanelModel model)
        {
            var d = model?.Document?.Data;
            if (d?.FixturesUnread == true) return true;   // fixtures-unread-v1
            if (d == null || d.LeagueFixturesRemaining > 0 || d.Upcoming.Count > 0) return false;
            int played = d.Matches.Count(m => m != null && m.League && !m.Friendly);
            if (played < 3) return false;
            // A finished season still has its line-ups; a read taken too early has none (the best XI says '아직 선발 기록이 없습니다')
            bool lineups = model.Document.Sections.Where(x => x.Id == "lineup").SelectMany(x => x.Blocks).OfType<Pitch>().Any(t => t.Lines.Count > 0);
            return !lineups;
        }

        private void PartialAgain(PanelModel model)
        {
            if (!_open || !PartialRead(model) || _partialTries >= 4) { _partialFix = false; return; }
            _partialTries++;
            _partialFix = true;
            _freshBusySeen = true;   // FreshTick reads again at the next quiet second after this
            _freshNextPeek = DateTime.UtcNow.AddSeconds(4 * _partialTries);
            Plugin.L.LogInfo("Panel: the review was read before FM had its fixtures; reading again (" + _partialTries + "/4).");
        }
        private DateTime _lastShownAt;

        /// <summary>panel-slot-v1 (PC 6.0.30: the 'read ahead … reading' line went away after ~10 s and the body jumped up):
        /// when a panel opens on the earlier review, the notice and the reading line share one fixed line that keeps its
        /// place after the read ends (then it says the review is up to date), so nothing below it moves.</summary>
        private bool _statusSlot;
        // in-FM look-top-v1 (PC 7.1.0 / jacob 12-24 photo: the bottom of '중간 결산 · 리그 N경기 남음' was cut): Unity's default Label
        // margins and padding plus a Korean line (~1.45× the size) did not fit the fixed line, so the line is a little taller and
        // its labels lose their insets and sit in the middle.
        private static float StatusSlotHeight => Plugin.RecapOnly ? 24f : 28f;

        private VisualElement StatusSlot(PanelModel model, float size)
        {
            var row = new VisualElement();
            row.style.height = new StyleLength(StatusSlotHeight);
            row.style.marginTop = new StyleLength(2f);
            row.style.flexShrink = new StyleFloat(0f);
            row.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            row.style.alignItems = new StyleEnum<Align>(Align.Center);
            // Left: the review's own notice (pre/stale, interim…). Right: the reading line, then 'up to date'.
            row.Add(SlotLabel(string.IsNullOrEmpty(model.Notice) ? "" : model.Notice.Replace("\n", " · "), size, NoticeColor, grow: true));
            if (_loading) { _loadLine = SlotLabel(LoadingLine(), size, AccentColor, grow: false); row.Add(_loadLine); }
            else row.Add(SlotLabel(Plugin.LoadStrings().Format("panel.fresh", ("when", _lastShownAt.ToString("HH:mm"))), size, DimColor, grow: false));
            for (int i = 0; i < row.childCount; i++)
            {
                var l = row.ElementAt(i);
                l.style.marginTop = l.style.marginBottom = new StyleLength(0f);
                l.style.paddingTop = l.style.paddingBottom = new StyleLength(0f);
                if (_right) l.style.unityTextAlign = new StyleEnum<TextAnchor>(i == 0 ? TextAnchor.MiddleLeft : TextAnchor.MiddleRight);
            }
            return row;
        }

        private Label SlotLabel(string value, float size, Color ink, bool grow)
        {
            var l = Text(value ?? "", size, ink, wrap: false);
            l.style.minWidth = new StyleLength(0f);
            l.style.flexShrink = new StyleFloat(grow ? 1f : 0f);
            if (grow) l.style.flexGrow = new StyleFloat(1f);
            else l.style.marginLeft = new StyleLength(12f);
            if (_wrap) l.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            if (_clip)
            {
                l.style.overflow = _hidden;
                Try(() => l.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));
            }
            l.pickingMode = PickingMode.Ignore;
            return l;
        }

        /// <summary>panel-last-v1: the same review with one more line on top (the stored model itself is never changed).</summary>
        private static PanelModel WithNotice(PanelModel m, string line)
        {
            var c = new PanelModel
            {
                Title = m.Title, Subtitle = m.Subtitle, Banner = m.Banner, Club = m.Club, CoverTitle = m.CoverTitle,
                PreviousPage = m.PreviousPage, NextPage = m.NextPage, Artwork = m.Artwork, Document = m.Document, Close = m.Close,
                Notice = string.IsNullOrEmpty(m.Notice) ? line : line + "\n" + m.Notice,
            };
            c.Tiles.AddRange(m.Tiles);
            c.TileNotes.AddRange(m.TileNotes);
            c.Tabs.AddRange(m.Tabs);
            return c;
        }

        /// <summary>recap-loadline-v1: '기록 읽는 중 (1,240/3,100) · 12초' style line for the loading panel.</summary>
        private string LoadingLine()
        {
            var strings = Plugin.LoadStrings();
            int seconds = Math.Max(0, (int)(DateTime.UtcNow - _loadStartedAt).TotalSeconds);
            string step = _controller.PanelStage(out int answered, out int requested) ?? "wait";
            string text = step == "season" && requested > 0
                ? strings.Format("panel.step.season", ("done", answered.ToString("N0")), ("all", requested.ToString("N0")))
                : strings.Get("panel.step." + step);
            return text + " · " + strings.Format("panel.step.secs", ("secs", seconds.ToString()));
        }

        // recap-loadline-v1: Ctrl+F6 during a match or while days advance used to do nothing visible until the game stopped.
        private bool _queuedToast;
        // match-fold-v1 (jacob 12-12 업그레이드 찾기 ⑬, Fable pick 1): Ctrl+F6 during a match or while days advance shows the last review's
        // cover numbers (순위 · 승점 · 전적) in the same small corner notice instead of only '예약됨' — nothing covers FM, nothing is read
        // during the match; the full panel still opens by itself when the game stops. Only when this FM run already read a review.
        private void ShowQueuedToast(bool summary = false)
        {
            try
            {
                if (_toastObject != null) HideToast();
                var strings = Plugin.LoadStrings();
                string key = Plugin.PanelHotkeyText.Value ?? Plugin.DefaultPanelHotkey, more = null;
                if (summary) CareerSwitched(true);
                var last = summary ? _lastShown : null;
                if (!KeptFitsToday(last)) last = null;
                if (last != null && last.Message == null && last.Tiles != null && last.Tiles.Count > 0)
                    more = string.Join(" · ", last.Tiles.Take(3).Select(t => t.Label + " " + t.Value));
                ShowToast(more == null
                    ? new AchievementToast(strings.Get("panel.queued.title"), null, strings.Format("panel.queued.hint", ("key", key)), new List<ToastBadge>())
                    : new AchievementToast(strings.Format("panel.queued.summary", ("when", _lastShownAt.ToString("HH:mm"))), more,
                        strings.Format("panel.queued.hint.summary", ("key", key)), new List<ToastBadge>()));
                _queuedToast = true;
                _toastUntil = DateTime.UtcNow.AddSeconds(20);
            }
            catch (Exception e) { Plugin.L.LogWarning("Panel: queued notice failed: " + e.Message); }
        }

        private void Close()
        {
            _closeHot = false;
            _loading = false;
            _statusSlot = false;
            _loadLine = null;
            _prefetching = false;
            Trail.Mark("close");
            _open = false;
            _generation++;
            _controller.CancelPanelRead();
            Teardown();
        }

        /// <summary>Removes only what we created.</summary>
        private void Teardown()
        {
            CancelPng();
            A3DropPaint();   // recap-draw-v1: the painted page's texture goes with the host
            RxTearDown(!_open);
            _rxViewport = null;
            ClearArtwork();
            try { if (_object != null) UnityEngine.Object.Destroy(_object); }
            catch (Exception e) { Plugin.L.LogWarning("Panel: could not remove its GameObject: " + e.Message); }
            try { if (_settings != null) UnityEngine.Object.Destroy(_settings); }
            catch (Exception e) { Plugin.L.LogWarning("Panel: could not remove its PanelSettings: " + e.Message); }
            _object = null;
            _settings = null;
            _box = null;
            _tooltip = null;
            _pageHost = null;
            _body = null;
            _model = null;
            _recapStrings = null;
            _tabViews = null;
            _pitchRows.Clear();
            _shirtNumbers.Clear();
            _measureView = null;
            _measureIn = 0;
            _tabButtons.Clear();
            _groupButtons.Clear();
            _groupOfButton.Clear();
            _groupIcons.Clear();
            _groupLabels.Clear();
            _subBar = null;
            _handlers.Clear();
            _pngButtons.Clear();
        }

        // ── Safety ─────────────────────────────────────────────────────────

        /// <summary>Guarded handlers run read-only. Their errors only disable the panel.</summary>
        private void Guarded(string what, Action action)
        {
            if (_disabled) return;
            try
            {
                using (DiskWrites.Forbid(PanelRead.Reason)) action();
            }
            catch (Exception e) { Disable(what, e); }
        }

        private void Disable(string what, Exception e)
        {
            if (_disabled) return;
            StopNativeGoal();
            _disabled = true;
            _open = false;
            Plugin.L.LogWarning($"In-game panel disabled for this session after an error ({what}): {e.GetType().Name}: {e.Message}. Reports are not affected.");
            try { _controller.CancelPanelRead(); } catch (Exception) { }
            ResetSub();
            try { HideInFmInfo("panel disabled"); HideInFmScorer("panel disabled"); HideInFmPp("panel disabled"); } catch (Exception) { }
            Teardown();
        }

        // ── Host: our own PanelSettings, GameObject and UIDocument ─────────

        /// <summary>
        /// A full-screen overlay document of our own, themed like the game, with a root that
        /// lets the pointer through. Used by the panel and by the achievement notice.
        /// </summary>
        // aside-keep-v1 (PC kit-00100b28: each FM dialog destroyed pp/push/info and rebuilt them after, 40–70 ms hitches):
        // while FM's tactics screen or a dialog is up those pieces are only hidden (display none) and shown again after.
        private readonly Dictionary<IntPtr, (GameObject Host, VisualElement Root)> _docRoots = new();
        private (string Font, string Language) _resolvedFontKey;
        private static (string, string) PanelFontKey => (Plugin.PanelFont?.Value, Plugin.Language?.Value);
        private List<UIDocument> _hitchProbeDocs, _hitchPreparedDocs;
        private IEnumerator<int> _hitchProbe;
        private (string, string) _hitchProbeKey;

        private static List<UIDocument> ActiveGameDocuments()
        {
            var documents = new List<UIDocument>();
            Try(() => documents.AddRange(UnityEngine.Object.FindObjectsOfType(Il2CppType.Of<UIDocument>())
                .Select(o => o.TryCast<UIDocument>())
                .Where(doc => doc != null && doc.isActiveAndEnabled && !doc.gameObject.name.StartsWith(OwnName, StringComparison.Ordinal))));
            return documents;
        }

        private void CancelFontProbe()
        {
            _hitchProbe?.Dispose();
            _hitchProbe = null;
            _hitchProbeDocs = _hitchPreparedDocs = null;
        }

        // Hidden builders share this breadth-first walk. No Unity work leaves the main thread.
        // Only publish a result at the end, immediately before CreateDocument consumes it.
        private bool PrepareInFmDocument(string piece)
        {
            if (!InFmOwnPanels && _sharedInFmSettings != null && _resolvedFontKey == PanelFontKey
                && Mathf.Abs(_sharedInFmTk - InFmTextK()) < 0.001f)
            {
                if (_hitchProbe != null) CancelFontProbe();
                return true;
            }
            using var timer = TimeHitch(piece, "FindGameFont");
            long start = System.Diagnostics.Stopwatch.GetTimestamp();
            if (_hitchProbe != null && _hitchProbeKey != PanelFontKey) CancelFontProbe();
            if (_hitchProbe == null)
            {
                _hitchProbeDocs = ActiveGameDocuments();
                _hitchProbeKey = PanelFontKey;
                _hitchProbe = FindGameFontSteps(_hitchProbeDocs).GetEnumerator();
            }
            try
            {
                if (!InFmTimeLeft()) return false;
                while (_hitchProbe.MoveNext())
                    if (!InFmTimeLeft() || System.Diagnostics.Stopwatch.GetTimestamp() - start >= System.Diagnostics.Stopwatch.Frequency / 500)
                        return false;
            }
            catch (Exception)
            {
                // A live UI tree can vanish between turns. Keep the same theme fallback as a failed synchronous probe.
                _font = default; _haveFont = false; _hangulPanel = null;
                Plugin.L.LogDebug("Panel: game font discovery unavailable.");
            }
            _hitchProbe.Dispose();
            _hitchProbe = null;
            _hitchPreparedDocs = _hitchProbeDocs;
            _hitchProbeDocs = null;
            return true;
        }

        private void ResolvePanelFont(List<UIDocument> documents, bool scanned = false)
        {
            if (_hitchPreparedDocs == null && !scanned)
            {
                // A skin change can replace the font assets between openings.
                _font = default;
                _haveFont = false;
                _hangulPanel = null;
                if (!Try(() => { foreach (var step in FindGameFontSteps(documents)) { } }))
                    Plugin.L.LogDebug("Panel: game font discovery unavailable.");
            }
            _hitchPreparedDocs = null;
            _resolvedFontKey = PanelFontKey;
            bool themeFont = string.Equals(Plugin.PanelFont?.Value?.Trim(), "theme", StringComparison.OrdinalIgnoreCase);
            if (themeFont)
            {
                _font = default;
                _haveFont = false;
            }
            else if (string.Equals(Plugin.PanelFont?.Value?.Trim(), "system", StringComparison.OrdinalIgnoreCase))
            {
                if (TrySystemFont(out var system)) { _font = system; _haveFont = true; }
            }
            if (!_stylesProbed) ProbeStyles();
        }

        private PanelSettings _sharedInFmSettings; private float _sharedInFmTk;
        /// <summary>one-panel-v1 fallback: switch word 'ownpanels' (read in SyncInFmSwitches) = one panel per piece as before.</summary>
        internal static bool InFmOwnPanels;
        /// <summary>probe-off-v1 (PC c28e: 2429-node dump 9 ms mid-match): bottom-probe-v1 read-only dump only with switch word 'fbprobe'.</summary>
        internal static bool InFmBottomProbe;
        private readonly List<GameObject> _asideHidden = new(6);
        private bool _asideRestoring;
        private bool AsideHide(GameObject host)
        {
            if (host == null) return false;
            try
            {
                if (!_docRoots.TryGetValue(host.Pointer, out var e) || e.Root == null) return false;
                if (!_asideHidden.Contains(host))
                {
                    e.Root.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                    _asideHidden.Add(host);
                }
                return true;
            }
            catch (Exception) { return false; }
        }
        // Called by InFmStepAside on close. No relayout on the transition itself.
        private void AsideShowAll() => _asideRestoring = _asideHidden.Count != 0;

        private void RestoreAsideRoot()
        {
            if (!TryInFmWork(InFmWork.Restore)) return;
            // The list is tiny. A second dialog can open before restoration finishes.
            var h = _asideHidden[0];
            _asideHidden.RemoveAt(0);
            _asideRestoring = _asideHidden.Count != 0;
            try
            {
                if (h != null && _docRoots.TryGetValue(h.Pointer, out var e) && e.Host == h && e.Root != null)
                    e.Root.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex);
            }
            catch (Exception) { }
            if (_asideRestoring) return;
            if (_docRoots.Count > 64) { var dead = new List<IntPtr>(); foreach (var kv in _docRoots) { bool gone; try { gone = kv.Value.Host == null; } catch (Exception) { gone = true; }   /* Fable S-1: .panel is always null in IL2CPP; test the host */ if (gone) dead.Add(kv.Key); } foreach (var k in dead) _docRoots.Remove(k); }
        }
        private (GameObject Host, VisualElement Root, string How) CreateDocument(string objectName, float orderOffset, out PanelSettings ownSettings)
        {
            // Existing synchronous callers still finish within this call.
            using var draft = new PendingDocument();
            foreach (var phase in CreateDocumentSteps(objectName, orderOffset, draft)) { }
            return draft.Take(out ownSettings);
        }

        // A cancelled build owns only its inactive host and any PRIVATE settings.
        // The shared panel stays published for other pieces. Never own an FM asset.
        private sealed class PendingDocument : IDisposable
        {
            internal GameObject Host;
            internal PanelSettings Own;
            internal VisualElement Root;
            internal string How;

            internal (GameObject Host, VisualElement Root, string How) Take(out PanelSettings own)
            {
                own = Own;
                Own = null;
                var host = Host;
                Host = null;
                return (host, Root, How);
            }

            public void Dispose()
            {
                try { if (Host != null) UnityEngine.Object.Destroy(Host); } catch (Exception) { }
                try { if (Own != null) UnityEngine.Object.Destroy(Own); } catch (Exception) { }
                Host = null;
                Own = null;
            }
        }

        private IEnumerable<string> CreateDocumentSteps(string objectName, float orderOffset, PendingDocument draft)
        {
            PanelSettings settings;
            float documentOrder = 0f;
            string how;
            // one-panel-v1 (PC kit-00100b28 A/B: lab on 102 fps vs off 111 while our code is ~45 µs/frame): every in-FM piece made its
            // own PanelSettings = its own UI panel (own layout + repaint + draw). In-FM pieces (order ≥ 2) now share ONE panel; their
            // UIDocument sortingOrder keeps the old stacking. Switch word 'ownpanels' goes back to one panel per piece.
            bool sharePanel = orderOffset >= 2f && !InFmOwnPanels;
            float shareTk = orderOffset >= 2f ? InFmTextK() : 1f;
            // A warm in-FM panel already has the theme and resolved game font.
            // Avoid scanning every Unity document and font asset again for each hidden tree.
            if (sharePanel && _sharedInFmSettings != null && Mathf.Abs(_sharedInFmTk - shareTk) < 0.001f)
            {
                bool alive; try { alive = _sharedInFmSettings != null && _sharedInFmSettings.name != null; } catch (Exception) { alive = false; }
                if (alive)
                {
                    if (_resolvedFontKey != PanelFontKey || _hitchPreparedDocs != null)
                        ResolvePanelFont(_hitchPreparedDocs ?? ActiveGameDocuments());
                    settings = _sharedInFmSettings;
                    documentOrder = orderOffset * 100f;
                    how = $"shared in-FM panel (order {settings.sortingOrder}, doc {documentOrder:0})";
                    goto haveSettings;
                }
                _sharedInFmSettings = null;
            }
            // Consume the completed shared font probe before the first suspension.
            var documents = _hitchPreparedDocs ?? ActiveGameDocuments();
            // font-slice-v1 (PC c28b: coin warm 'peak 103 ms at ResolvePanelFont'): the game font
            // scan walks up to 8000 FM elements. Here it runs in ≤2 ms slices across frames.
            bool fontScanned = false;
            if (_hitchPreparedDocs == null)
            {
                // Fable R-1: keep the old font while suspended (live pieces may build labels);
                // FindGameFontSteps writes the fields only after its last yield.
                IEnumerator<int> scan = null;
                try { scan = FindGameFontSteps(documents).GetEnumerator(); } catch (Exception) { _font = default; _haveFont = false; _hangulPanel = null; }
                long sliceAt = System.Diagnostics.Stopwatch.GetTimestamp();
                long slice = System.Diagnostics.Stopwatch.Frequency / 500;
                while (scan != null)
                {
                    bool more;
                    try { more = scan.MoveNext(); } catch (Exception) { more = false; _font = default; _haveFont = false; _hangulPanel = null; }
                    if (!more) break;
                    if (System.Diagnostics.Stopwatch.GetTimestamp() - sliceAt > slice)
                    {
                        yield return "FontScan";
                        sliceAt = System.Diagnostics.Stopwatch.GetTimestamp();
                    }
                }
                try { scan?.Dispose(); } catch (Exception) { }
                fontScanned = true;
            }
            ResolvePanelFont(documents, fontScanned);
            var hangul = _hangulPanel;
            yield return "ResolvePanelFont";

            var gameSettings = Resources.FindObjectsOfTypeAll(Il2CppType.Of<PanelSettings>())
                .Select(o => o.TryCast<PanelSettings>())
                .Where(p => p != null && !p.name.StartsWith(OwnName, StringComparison.Ordinal)).ToList();
            yield return "ScanPanelSettings";
            PanelSettings activeTheme = null;
            foreach (var gameDocument in documents)
            {
                if (Try(() => activeTheme = gameDocument.panelSettings) && HasTheme(activeTheme)) break;
                activeTheme = null;
            }
            var themeSource = gameSettings.FirstOrDefault(p => p.name == DefaultThemePanel && HasTheme(p))
                              ?? activeTheme ?? gameSettings.FirstOrDefault(HasTheme);
            float highestOrder = gameSettings.Count > 0 ? gameSettings.Max(p => p.sortingOrder) : 0f;

            yield return "PanelTheme";

            try
            {
                var own = ScriptableObject.CreateInstance(Il2CppType.Of<PanelSettings>()).Cast<PanelSettings>();
                draft.Own = own;
                own.name = objectName + "Settings";
                own.hideFlags = HideFlags.HideAndDontSave;
                var appliedTheme = themeSource;
                if (!ApplyTheme(own, appliedTheme))
                    appliedTheme = activeTheme != themeSource && ApplyTheme(own, activeTheme) ? activeTheme : null;
                // The game's text settings hold its fallback fonts (Korean glyphs among them on some
                // skins); without them our labels can lose every character the main font lacks.
                bool textCopied = false;
                foreach (var textSource in new[] { hangul, activeTheme, appliedTheme, themeSource }.Concat(gameSettings))
                {
                    if (textSource == null) continue;
                    if (Try(() =>
                        {
                            var gameText = textSource.textSettings;
                            if (gameText == null) throw new InvalidOperationException();
                            own.textSettings = gameText;
                        }))
                    {
                        textCopied = true;
                        break;
                    }
                }
                if (!textCopied) Plugin.L.LogDebug("Panel: game text settings not found.");
                own.scaleMode = PanelScaleMode.ScaleWithScreenSize;
                // Own recap surface only. Never modify a borrowed setting or the game's zoom.
                // rcu-fmscale-v1 (jacob 12-16 "글씨사이즈랑 그런건 에펨설정따라가게"): the recap draws at FM's own UI zoom
                // (RecapReference), 1:1 at least, canvas never under 1280x720.
                if (Plugin.RecapOnly && objectName == OwnName) own.referenceResolution = RecapReference(activeTheme ?? themeSource);
                else { float tk = orderOffset >= 2f ? InFmTextK() : 1f; own.referenceResolution = new Vector2Int(Mathf.RoundToInt(1920f / tk), Mathf.RoundToInt(1080f / tk)); }   // fm-text-v1: in-FM pieces (order ≥ 2) drawn at FM's text size
                own.screenMatchMode = PanelScreenMatchMode.MatchWidthOrHeight;
                own.match = 0.5f;
                own.sortingOrder = highestOrder + 100f + orderOffset;
                settings = own;
                if (sharePanel)
                {
                    own.name = OwnName + "InFmSharedSettings"; own.sortingOrder = highestOrder + 102f;
                    _sharedInFmSettings = own; _sharedInFmTk = shareTk; draft.Own = null;   // pieces must not destroy the shared one
                    documentOrder = orderOffset * 100f;
                }
                how = $"own panel settings above the game's (order {own.sortingOrder}), theme from '{(appliedTheme != null ? appliedTheme.name : "none")}'";
            }
            catch (Exception e)
            {
                // Known alternative, not an error: share the game's themed panel, drawn last.
                try { if (draft.Own != null) UnityEngine.Object.Destroy(draft.Own); } catch (Exception) { }
                draft.Own = null;
                settings = activeTheme ?? themeSource ?? throw new InvalidOperationException("no panel settings available: " + e.Message);
                documentOrder = 10000f + orderOffset;
                how = $"shared panel settings '{settings.name}' (own ones could not be created: {e.Message})";
            }

            haveSettings:
            yield return "PanelSettings";
            var host = draft.Host = new GameObject(objectName);
            host.SetActive(false); // configure before UIDocument.OnEnable runs
            UnityEngine.Object.DontDestroyOnLoad(host);
            yield return "InactiveHost";
            var overlayDocument = host.AddComponent(Il2CppType.Of<UIDocument>()).Cast<UIDocument>();
            yield return "AddUIDocument";
            overlayDocument.panelSettings = settings;
            overlayDocument.sortingOrder = documentOrder;
            yield return "BindPanel";
            // Keep OnEnable, click-through and publication atomic on the main thread.
            host.SetActive(true);

            // Our document's full-screen root: lets clicks outside the box through to the game.
            var root = overlayDocument.rootVisualElement;
            root.pickingMode = PickingMode.Ignore;
            root.style.flexGrow = new StyleFloat(1f);
            root.style.width = new StyleLength(Length.Percent(100f));
            root.style.height = new StyleLength(Length.Percent(100f));
            _docRoots[host.Pointer] = (host, root);   // aside-keep-v1
            draft.Root = root;
            draft.How = how;
        }

        private void CreateHost()
        {
            var (host, root, how) = CreateDocument(OwnName, 0f, out var own);
            _object = host;
            _settings = own;
            _rxViewport = root;
            _rxPixels = false;

            _box = new VisualElement { name = OwnName + "Box" };
            _box.pickingMode = PickingMode.Position; // the box itself takes the pointer: nothing reaches the game behind it
            var s = _box.style;
            s.flexShrink = new StyleFloat(0f);
            s.backgroundColor = new StyleColor(BoxBg);
            if (_clip) s.overflow = _hidden; // nothing is ever drawn outside the panel
            string placement;
            _panelSize = PanelLayout.ParseSize(Plugin.PanelSizeText.Value, Plugin.FullScreenPanel.Value);
            s_sizeBoost = _panelSize == PanelSize.Full ? PanelLayout.FullTextBoost : 1f;   // win-full-v1: the whole-window review reads bigger too
            if (_panelSize == PanelSize.Full)
            {
                root.pickingMode = PickingMode.Position;
                // win-full-v1: a thin edge of the game stays visible around it, so it still reads as a window over FM
                if (_absolute) { Anchor(_box, PanelLayout.FullScreenEdge); s.borderTopWidth = s.borderBottomWidth = s.borderLeftWidth = s.borderRightWidth = new StyleFloat(1f); s.borderTopColor = s.borderBottomColor = s.borderLeftColor = s.borderRightColor = new StyleColor(TabActiveBg); }
                else { s.width = new StyleLength(Length.Percent(100f)); s.height = new StyleLength(Length.Percent(100f)); }
                Pad(_box, PanelLayout.FullScreenPadding, 18f);
                placement = "full viewport";
            }
            else
            {
                bool large = _panelSize == PanelSize.Large;
                s.width = new StyleLength(large ? PanelLayout.LargeWidth : PanelLayout.Width);
                s.height = new StyleLength(large ? PanelLayout.LargeHeight : PanelLayout.Height);
                s.maxWidth = new StyleLength(Length.Percent(large ? PanelLayout.LargeMaxWidthPercent : PanelLayout.MaxWidthPercent));
                s.maxHeight = new StyleLength(Length.Percent(large ? PanelLayout.LargeMaxHeightPercent : PanelLayout.MaxHeightPercent));
                Pad(_box, large ? 20f : PanelLayout.BoxPadding, large ? 14f : 10f);
                if (large)
                {
                    s.borderTopWidth = s.borderBottomWidth = s.borderLeftWidth = s.borderRightWidth = new StyleFloat(1f);
                    s.borderTopColor = s.borderBottomColor = s.borderLeftColor = s.borderRightColor = new StyleColor(TabActiveBg);
                }
                var position = PanelPosition.Center;
                if (!large && !PanelLayout.TryParsePosition(Plugin.PanelPositionText.Value, out position))
                    Plugin.L.LogWarning($"Invalid PanelPosition '{Plugin.PanelPositionText.Value}', using Center.");
                var (left, top, right, bottom) = PanelLayout.Margins(position);
                s.marginLeft = Margin(left);
                s.marginTop = Margin(top);
                s.marginRight = Margin(right);
                s.marginBottom = Margin(bottom);
                placement = position.ToString();
            }
            if (Plugin.RecapOnly)
            {
                Pad(_box, RecapLayout.PaddingX, RecapLayout.PaddingY);
                if (_panelSize == PanelSize.Full)
                {
                    // rcu-fmscale-v1: side gaps are set in FitRecapHeight on every draw; the in-flow fallback caps the width here.
                    if (!_absolute) Try(() => { s.maxWidth = new StyleLength(RecapLayout.FullMaxWidth); s.marginLeft = s.marginRight = new StyleLength(StyleKeyword.Auto); });
                }
                else
                {
                    s.maxHeight = new StyleLength(Length.Percent(RecapLayout.MaxHeight));
                    if (_panelSize == PanelSize.Small)
                    {
                        s.width = new StyleLength(RecapLayout.SmallWidth);
                        s.maxWidth = new StyleLength(Length.Percent(RecapLayout.SmallMaxWidth));
                    }
                }
            }
            root.Add(_box);

            if (!_loggedHost)
            {
                _loggedHost = true;
                Plugin.L.LogInfo($"Panel: {how}; {placement}; rows {(_rows ? "side by side" : "as positioned text (fallback)")}, " +
                                 $"wrapping {(_wrap ? "on" : "unavailable")}, clipping {(_clip ? "on" : "unavailable")}, right-aligned numbers {(_right ? "on" : "unavailable")}, " +
                                 $"game font {(_haveFont ? "found" : "not found (theme font)")}.");
            }
        }

        private static bool HasTheme(PanelSettings settings)
        {
            if (settings == null) return false;
            bool available = false;
            return Try(() => available = settings.themeStyleSheet != null) && available;
        }

        private static bool ApplyTheme(PanelSettings panel, PanelSettings source)
        {
            if (source == null) return false;
            Try(() => panel.textSettings = source.textSettings);
            return Try(() => panel.themeStyleSheet = source.themeStyleSheet);
        }

        private static StyleLength Margin(float? gap) =>
            gap.HasValue ? new StyleLength(gap.Value) : new StyleLength(StyleKeyword.Auto);

        /// <summary>
        /// Style values of generic type exist per enum in the game build, which cannot be checked
        /// in advance. Each is tried once on an element that is never shown; without them the
        /// panel still works with a simpler layout.
        /// </summary>
        private void ProbeStyles()
        {
            _stylesProbed = true;
            var probe = new VisualElement();
            _rows = Try(() => { _rowDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); probe.style.flexDirection = _rowDirection; });
            _wrap = Try(() => { _wrapNormal = new StyleEnum<WhiteSpace>(WhiteSpace.Normal); probe.style.whiteSpace = _wrapNormal; });
            _right = Try(() => { _alignRight = new StyleEnum<TextAnchor>(TextAnchor.UpperRight); probe.style.unityTextAlign = _alignRight; });
            _clip = Try(() => { _hidden = new StyleEnum<Overflow>(Overflow.Hidden); probe.style.overflow = _hidden; });
            _absolute = Try(() => Anchor(probe, 0f));
        }

        private static void Anchor(VisualElement element, float inset)
        {
            var style = element.style;
            style.left = new StyleLength(inset);
            style.top = new StyleLength(inset);
            style.right = new StyleLength(inset);
            style.bottom = new StyleLength(inset);
            style.position = new StyleEnum<Position>(Position.Absolute);
        }

        private static bool Try(Action action)
        {
            try { action(); return true; }
            catch (Exception) { return false; }
        }

        /// <summary>Reads a font from the currently active documents.</summary>
        private IEnumerable<int> FindGameFontSteps(IEnumerable<UIDocument> documents)
        {
            bool korean = string.Equals(Plugin.Language.Value?.Trim(), "ko", StringComparison.OrdinalIgnoreCase);
            var queue = new Queue<(VisualElement Element, UIDocument Owner)>();
            foreach (var document in documents)
            {
                var root = document.rootVisualElement;
                if (root != null) queue.Enqueue((root, document));
            }

            // Korean reports take the font of a label that shows Korean; otherwise the font of a label
            // with letters (never one with digits only, such as the clock, whose font may lack letters).
            int visited = 0;
            bool foundHangul = false, haveFont = false;
            FontDefinition font = default;
            PanelSettings hangulPanel = null;
            while (queue.Count > 0 && visited < 8000)
            {
                var (element, owner) = queue.Dequeue();
                visited++;
                var text = element.TryCast<TextElement>();
                if (text != null && !string.IsNullOrWhiteSpace(text.text))
                {
                    var definition = text.resolvedStyle.unityFontDefinition;
                    if ((definition.fontAsset != null || definition.font != null) && text.text.Any(char.IsLetter))
                    {
                        bool hangul = text.text.Any(c => c is >= '\uac00' and <= '\ud7a3');
                        if (!haveFont || hangul)
                        {
                            font = definition;
                            haveFont = true;
                        }
                        if (hangul)
                        {
                            foundHangul = true;
                            Try(() => hangulPanel = owner.panelSettings);
                        }
                        if (!korean || hangul) break;
                    }
                }
                int count = element.childCount;
                for (int i = 0; i < count; i++)
                {
                    queue.Enqueue((element.ElementAt(i), owner));
                    if ((i & 63) == 63) yield return visited;
                }
                if ((visited & 31) == 0) yield return visited;
            }
            _font = font;
            _haveFont = haveFont;
            _hangulPanel = hangulPanel;
            if (!korean) yield break;
            if (!foundHangul)
            {
                // No label showed Korean: the theme's own font (with the game's fallback fonts) is safer
                // than a font that may have no Korean glyphs at all.
                _font = default;
                _haveFont = false;
            }
            // Some skins draw Hangul only through a fallback font. When the chosen font cannot draw it
            // by itself, use the first font of its fallbacks (or of the game's text settings) that can.
            Try(() =>
            {
                object chosen = _haveFont ? (object)_font.fontAsset : null;
                if (chosen != null && DrawsHangul(chosen, true, false)) return;
                var candidates = new List<object>();
                if (chosen != null) candidates.AddRange(Items(Property(chosen, "fallbackFontAssetTable")));
                if (_hangulPanel != null) candidates.AddRange(Items(Property(Property(_hangulPanel, "textSettings"), "fallbackFontAssets")));
                foreach (var candidate in candidates)
                {
                    if (!DrawsHangul(candidate, false, true)) continue;
                    var make = typeof(FontDefinition).GetMethod("FromSDFFont");
                    if (make == null) return;
                    _font = (FontDefinition)make.Invoke(null, new[] { candidate });
                    _haveFont = true;
                    Plugin.L.LogInfo("Panel: using a Korean fallback font of the game for the review.");
                    return;
                }
            });

            // Some skins (custom fonts without Hangul) leave no game font that can draw Korean: the
            // review would show empty labels. Only when that is known for sure, use a Windows font.
            Try(() =>
            {
                bool? chosenDraws = _haveFont && _font.fontAsset != null ? CanDrawHangul(_font.fontAsset, true) : null;
                if (chosenDraws == true) return;
                if (_haveFont && chosenDraws == null) return; // cannot tell: keep the game's font
                if (!_haveFont)
                {
                    // The theme font with the game's fallbacks: any one of them drawing Hangul is enough.
                    var fallbacks = new List<object>();
                    foreach (var document in documents)
                        Try(() => fallbacks.AddRange(Items(Property(Property(document.panelSettings, "textSettings"), "fallbackFontAssets"))));
                    bool unknown = fallbacks.Count == 0;
                    foreach (var fallback in fallbacks)
                    {
                        bool? draws = CanDrawHangul(fallback, false);
                        if (draws == true) return;
                        if (draws == null) unknown = true;
                    }
                    if (unknown) return;
                }
                if (TrySystemFont(out var system))
                {
                    _font = system;
                    _haveFont = true;
                    Plugin.L.LogInfo("Panel: no game font draws Korean (custom skin?); using a Windows Korean font for the review.");
                }
            });
        }

        /// <summary>True / false when the font asset can / cannot draw '한' (loading the glyph if it may);
        /// null when this game build cannot tell.</summary>
        private static bool? CanDrawHangul(object fontAsset, bool searchFallbacks, char letter = '한')
        {
            if (fontAsset == null) return null;
            try
            {
                var type = fontAsset.GetType();
                var byChar = type.GetMethod("HasCharacter", new[] { typeof(char), typeof(bool), typeof(bool) });
                if (byChar != null) return (bool)byChar.Invoke(fontAsset, new object[] { letter, searchFallbacks, true });
                var byCode = type.GetMethod("HasCharacter", new[] { typeof(int), typeof(bool), typeof(bool) });
                if (byCode != null) return (bool)byCode.Invoke(fontAsset, new object[] { (int)letter, searchFallbacks, true });
            }
            catch (Exception) { /* unknown */ }
            return null;
        }

        /// <summary>A Korean font installed with Windows (Malgun Gothic first), as a panel font.
        /// Every step is looked up at run time: a game build without one of them simply skips this.</summary>
        // sysfont-cache-v1 (PC c28c: coin warm 'peak 103 ms at ResolvePanelFont' = this, run on every
        // document build since Font=system is the default; each call also made a new OS font + font asset).
        private static FontDefinition _sysFontDef;
        private static bool _sysFontOk;
        private static bool TrySystemFont(out FontDefinition definition)
        {
            if (_sysFontOk)
            {
                bool alive;
                try { alive = (_sysFontDef.fontAsset != null) || (_sysFontDef.font != null); } catch (Exception) { alive = false; }
                if (alive) { definition = _sysFontDef; return true; }
                _sysFontOk = false;
            }
            if (!TrySystemFontNew(out definition)) return false;
            _sysFontDef = definition;
            _sysFontOk = true;
            return true;
        }

        /// <summary>font-file-v1: Malgun Gothic straight from its Windows file. Asking Unity for an installed font by name took
        /// 0.04-2.3 s in one frame (53 logged steps, 10 of them about 1 s or more). Null when this game build or PC cannot;
        /// the by-name way follows then.</summary>
        private static UnityEngine.Object FileFontAsset(string name = "malgun.ttf", char letter = '한', int atlas = 1024)
        {
            try
            {
                string file = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Fonts), name);
                if (!System.IO.File.Exists(file)) return null;
                var type = typeof(FontDefinition).Assembly.GetType("UnityEngine.TextCore.Text.FontAsset")
                           ?? AppDomain.CurrentDomain.GetAssemblies().Select(a => a.GetType("UnityEngine.TextCore.Text.FontAsset")).FirstOrDefault(t => t != null);
                // (file, face, sampling size, padding, render mode, atlas width, atlas height)
                var make = type?.GetMethods().FirstOrDefault(m =>
                {
                    if (!m.IsStatic || m.Name != "CreateFontAsset") return false;
                    var p = m.GetParameters();
                    return p.Length == 7 && p[0].ParameterType == typeof(string) && p[4].ParameterType.IsEnum;
                });
                if (make == null) return null;
                // The same numbers CreateFontAsset(Font) uses, so the text looks the same.
                var mode = Enum.Parse(make.GetParameters()[4].ParameterType, "SDFAA");
                var asset = make.Invoke(null, new object[] { file, 0, 90, 9, mode, atlas, atlas }) as UnityEngine.Object;
                if (asset == null) return null;
                asset.hideFlags = HideFlags.HideAndDontSave;
                if (CanDrawHangul(asset, false, letter) == true) return asset;
                UnityEngine.Object.Destroy(asset);
            }
            catch (Exception e) { Plugin.L.LogDebug("Panel: font file unavailable: " + e.Message); }
            return null;
        }

        private static bool TrySystemFontNew(out FontDefinition definition)
        {
            definition = default;
            try
            {
                var create = typeof(Font).GetMethod("CreateDynamicFontFromOSFont", new[] { typeof(string), typeof(int) });
                if (create == null) return false;
                var direct = FileFontAsset();
                var useDirect = direct == null ? null : typeof(FontDefinition).GetMethod("FromSDFFont");
                if (useDirect != null) { definition = (FontDefinition)useDirect.Invoke(null, new object[] { direct }); return true; }
                foreach (var family in new[] { "Malgun Gothic", "맑은 고딕", "Gulim", "Dotum" })
                {
                    Font font = null;
                    try { font = create.Invoke(null, new object[] { family, 32 }) as Font; } catch (Exception) { font = null; }
                    if (font == null) continue;
                    try { font.hideFlags = HideFlags.HideAndDontSave; } catch (Exception) { }
                    // A TextCore font asset made from it, when the engine offers that; else the font itself.
                    var assetType = typeof(FontDefinition).Assembly.GetType("UnityEngine.TextCore.Text.FontAsset")
                                    ?? AppDomain.CurrentDomain.GetAssemblies().Select(a => a.GetType("UnityEngine.TextCore.Text.FontAsset")).FirstOrDefault(t => t != null);
                    var makeAsset = assetType?.GetMethod("CreateFontAsset", new[] { typeof(Font) });
                    object asset = null;
                    try { asset = makeAsset?.Invoke(null, new object[] { font }); } catch (Exception) { asset = null; }
                    try { if (asset is UnityEngine.Object ua) ua.hideFlags = HideFlags.HideAndDontSave; } catch (Exception) { }
                    if (asset != null && CanDrawHangul(asset, false) != false)
                    {
                        var fromAsset = typeof(FontDefinition).GetMethod("FromSDFFont");
                        if (fromAsset != null) { definition = (FontDefinition)fromAsset.Invoke(null, new[] { asset }); return true; }
                    }
                    var fromFont = typeof(FontDefinition).GetMethod("FromFont");
                    if (fromFont != null) { definition = (FontDefinition)fromFont.Invoke(null, new object[] { font }); return true; }
                }
            }
            catch (Exception e) { Plugin.L.LogDebug("Panel: Windows font unavailable: " + e.Message); }
            return false;
        }

        // Reflection keeps these calls optional: a game build without them simply skips the check.
        private static object Property(object target, string name)
        {
            if (target == null) return null;
            try { return target.GetType().GetProperty(name)?.GetValue(target); }
            catch (Exception) { return null; }
        }

        private static List<object> Items(object list)
        {
            var items = new List<object>();
            if (list == null) return items;
            try
            {
                int count = Convert.ToInt32(Property(list, "Count"));
                var get = list.GetType().GetMethod("get_Item", new[] { typeof(int) });
                if (get == null) return items;
                for (int i = 0; i < count && i < 64; i++)
                {
                    var item = get.Invoke(list, new object[] { i });
                    if (item != null) items.Add(item);
                }
            }
            catch (Exception) { /* no list */ }
            return items;
        }

        /// <summary>True when the font asset has (or can load) the glyph '한'.</summary>
        private static bool DrawsHangul(object fontAsset, bool searchFallbacks, bool tryAdd)
        {
            if (fontAsset == null) return false;
            try
            {
                var type = fontAsset.GetType();
                var byChar = type.GetMethod("HasCharacter", new[] { typeof(char), typeof(bool), typeof(bool) });
                if (byChar != null) return (bool)byChar.Invoke(fontAsset, new object[] { '한', searchFallbacks, tryAdd });
                var byCode = type.GetMethod("HasCharacter", new[] { typeof(int), typeof(bool), typeof(bool) });
                if (byCode != null) return (bool)byCode.Invoke(fontAsset, new object[] { (int)'한', searchFallbacks, tryAdd });
            }
            catch (Exception) { /* unknown */ }
            return false;
        }

        // ── Drawing ────────────────────────────────────────────────────────

        private void Render(PanelModel model, int initialPage = 0)
        {
            _sideNav = false;   // rcfm Fable S: set again only where the left list is built
            if (!_pngRebuilding) CancelPng();
            try { Plugin.LoadArtworkDecoder(); } catch (Exception) { } // the club colour comes from the crest
            ChoosePalette(model?.Document);
            A3LookPalette();   // recap-look-v1: 보기 설정 › 결산 모양 recolours the whole recap
            Trail.Mark("render " + (model?.Tabs.Count ?? 0) + " tabs, page " + initialPage);
            _recapStrings ??= Plugin.LoadStrings();
            // A capture started on a period sheet also needs the season page count up front.
            // Period sheets themselves continue to render the unchanged Document.Data.
            if (!Plugin.RecapOnly || SeasonSheet(model) || Plugin.PanelPngSave?.Value == true)
            {
                var original = model;
                model = RecapNavigation.Project(original, _recapStrings, SeasonController.Money);
                if (!ReferenceEquals(original, model))
                {
                    if (PotmLines.TryGetValue(original, out var potm)) SetPotmLine(model, potm);
                    if (CapsuleLines.TryGetValue(original, out var capsule)) CapsuleLines.Add(model, capsule);
                }
            }
            _model = model;
            RxPrepare(model);
            _pageIndex = Math.Clamp(initialPage, 0, Math.Max(0, model.Tabs.Count - 1));
            _pageHost = null;
            _body = null;
            _loadLine = null;
            _box.style.backgroundColor = new StyleColor(BoxBg);
            _box.Clear();
            _tooltip = null;
            ClearArtwork();
            _pitchRows.Clear();
            _shirtNumbers.Clear();
            _pitchRowHeight = 0;
            _tabButtons.Clear();
            _groupButtons.Clear();
            _groupOfButton.Clear();
            _groupIcons.Clear();
            _groupLabels.Clear();
            _subBar = null;
            _handlers.Clear();
            _pngButtons.Clear();
            _hoverHandlers.Clear();
            _tabViews = new ScrollView[model.Tabs.Count];

            bool periods = Plugin.RecapOnly && model.Message == null && model.Document?.Data != null;
            FitRecapHeight(periods && !_recapSettings && !SeasonSheet(model));   // Fable M-2: the settings drawer always gets the full window
            if (periods)
            {
                PeriodBar(model);
                if (_recapSettings)
                {
                    var drawer = new ScrollView(ScrollViewMode.Vertical);
                    drawer.style.flexGrow = new StyleFloat(1f);
                    drawer.Add(StandardBar(model, drawer: true));
                    drawer.Add(RecapSettingsRow());
                    _box.Add(drawer);
                    return;
                }
            }
            else _box.Add(StandardBar(model, drawer: false));

            bool briefing = periods && !SeasonSheet(model);
            if (!briefing && !_statusSlot && !string.IsNullOrEmpty(model.Notice))
                _box.Add(Spaced(Text(model.Notice, Plugin.RecapOnly ? 12f : 15f, NoticeColor), Plugin.RecapOnly ? 2f : 4f, 0f));

            if (model.Message != null)
            {
                _box.Add(Spaced(Text(model.Message, 18f, TextColor), 24f, 0f));
                if (_loading) { _loadLine = Text(LoadingLine(), 15f, AccentColor); _box.Add(Spaced(_loadLine, 10f, 0f)); }
                return;
            }
            if (_statusSlot) _box.Add(StatusSlot(model, Plugin.RecapOnly && !RxDeck ? 12f : 14f));
            else if (_loading)
            {
                _loadLine = Text(LoadingLine(), Plugin.RecapOnly ? 12f : 14f, AccentColor);
                if (briefing)
                {
                    var strip = BriefRow(24f);
                    strip.Add(BriefLabel(model.Notice?.Split('\n')[0], 12f, DimColor, grow: true));
                    strip.Add(_loadLine);
                    _box.Add(strip);
                }
                else _box.Add(Spaced(_loadLine, 2f, 0f));
            }

            if (periods && !SeasonSheet(model))
            {
                PeriodContent(model);
                return;
            }

            if (RxMount(model)) return;

            // rcfm-1 list. Keep the split directly under the box as the season capture surface.
            _sideNav = _rows && model.Tabs.Count > 0;
            if (_sideNav)
            {
                var nav = new VisualElement();
                nav.style.width = new StyleLength(SideNavWidth - 8f);
                nav.style.flexShrink = new StyleFloat(0f);
                nav.style.backgroundColor = new StyleColor(TitleBg);
                nav.style.borderRightWidth = new StyleFloat(1f);
                nav.style.borderRightColor = new StyleColor(CardBorder);
                nav.style.paddingTop = new StyleLength(6f);
                for (int i = 0; i < model.Tabs.Count; i++)
                {
                    int index = i;
                    var tab = model.Tabs[i];
                    var item = SideItem(tab, CompactRail, () => SelectTab(index));
                    _tabButtons.Add(item);
                    nav.Add(item);
                }
                var split = new VisualElement();
                if (!Plugin.RecapOnly && _panelSize == PanelSize.Full)
                {
                    split.style.width = new StyleLength(Length.Percent(100f));
                    split.style.maxWidth = new StyleLength(SeasonFullCap);   // rcx-kit9-v1c: 1760 at 2200+ px (blank strips beside the rail at 2560), else 1536
                    split.style.alignSelf = new StyleEnum<Align>(Align.Center);
                }
                split.style.flexDirection = _rowDirection;
                split.style.flexGrow = new StyleFloat(1f);
                split.style.flexShrink = new StyleFloat(1f);
                split.style.flexBasis = new StyleLength(0f);
                split.style.minHeight = new StyleLength(0f);
                split.style.marginTop = new StyleLength(8f);
                split.Add(nav);
                _pageHost = new VisualElement();
                _pageHost.style.flexGrow = new StyleFloat(1f);
                _pageHost.style.flexShrink = new StyleFloat(1f);
                _pageHost.style.flexBasis = new StyleLength(0f);
                _pageHost.style.minWidth = _pageHost.style.minHeight = new StyleLength(0f);
                _pageHost.style.marginLeft = new StyleLength(8f);
                split.Add(_pageHost);
                _body = split;
                _box.Add(split);
                _subBar = null;
                SelectTab(_pageIndex, fromRender: true);
                return;
            }
            // Preserve the original compatibility path if row styles are unavailable.
            {
                var groupStrings = _recapStrings;
                var tabBar = new ScrollView(ScrollViewMode.Horizontal);
                tabBar.style.flexShrink = new StyleFloat(0f);
                var subBar = new ScrollView(ScrollViewMode.Horizontal);
                subBar.style.flexShrink = new StyleFloat(0f);
                subBar.style.marginTop = new StyleLength(Plugin.RecapOnly ? 3f : 8f);
                subBar.style.marginBottom = new StyleLength(Plugin.RecapOnly ? 3f : 8f);
                subBar.style.paddingLeft = new StyleLength(8f);
                for (int i = 0; i < model.Tabs.Count; i++)
                {
                    int index = i;
                    int group = model.Tabs[i].Group;
                    if (i == 0 || group != model.Tabs[i - 1].Group)
                    {
                        string label = groupStrings.Has("panel.group." + group) && model.Tabs.Count(t => t.Group == group) > 1
                            ? groupStrings.Get("panel.group." + group) : model.Tabs[i].Label;
                        var main = MainTab(label, group, () => SelectTab(index));
                        _groupButtons.Add(main);
                        _groupOfButton.Add(group);
                        tabBar.Add(main);
                    }
                    var button = SubTab(model.Tabs[i].Label, () => SelectTab(index));
                    _tabButtons.Add(button);
                    subBar.Add(button);
                }
                _box.Add(tabBar);
                _subBar = subBar;
                _box.Add(subBar);

                _body = new VisualElement();
                _body.style.flexGrow = new StyleFloat(1f);
                _body.style.flexShrink = new StyleFloat(1f);
                _body.style.flexBasis = new StyleLength(0f);
                if (Plugin.RecapOnly) _body.style.minHeight = new StyleLength(0f);
                _box.Add(_body);
                _pageHost = _body;
            }

            if (model.Tabs.Count > 0)
            {
                var pager = new VisualElement();
                if (_rows)
                {
                    pager.style.flexDirection = _rowDirection;
                    pager.style.alignItems = new StyleEnum<Align>(Align.Center);
                }
                pager.style.flexShrink = new StyleFloat(0f);
                pager.style.backgroundColor = new StyleColor(TitleBg);
                if (Plugin.RecapOnly)
                {
                    Pad(pager, 10f, 2f);
                    _previousPage = MakeButton("<  " + model.PreviousPage, TabBg, () => MovePage(-1));
                    _nextPage = MakeButton(model.NextPage + "  >", PagingActionBg, () => MovePage(1));
                    _nextPage.style.color = new StyleColor(OnAccent(PagingActionBg));
                    _previousPage.style.fontSize = _nextPage.style.fontSize = new StyleLength(13f);
                }
                else
                {
                    Pad(pager, 10f, 4f);
                    _previousPage = MakeButton("‹  " + model.PreviousPage, TabBg, () => MovePage(-1));
                    _nextPage = MakeButton(model.NextPage + "  ›", PagingActionBg, () => MovePage(1));
                    _nextPage.style.color = new StyleColor(BoxBg);
                    _previousPage.style.fontSize = _nextPage.style.fontSize = new StyleLength(16f);
                }
                _pagePosition = Text("", 16f, TextColor);
                _pagePosition.style.flexGrow = new StyleFloat(1f);
                _pagePosition.style.flexShrink = new StyleFloat(1f);
                _pagePosition.style.minWidth = new StyleLength(0f);
                if (_right) _pagePosition.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                Pad(_pagePosition, 10f, 3f);
                pager.Add(_previousPage);
                pager.Add(_pagePosition);
                pager.Add(_nextPage);
                if (!_sideNav) _box.Add(Spaced(pager, 6f, 0f));   // rcfm-1: the left list replaces prev/next
                SelectTab(_pageIndex, fromRender: true);
            }
        }

        private VisualElement StandardBar(PanelModel model, bool drawer)
        {
            // Title bar with the Close button.
            var bar = new VisualElement();
            bar.style.backgroundColor = new StyleColor(TitleBg);
            bar.style.flexShrink = new StyleFloat(0f);
            Pad(bar, 10f, 6f);
            if (_rows) bar.style.flexDirection = _rowDirection;
            var title = Text(PanelText.Bold(model.Title), 21f, TextColor, rich: true);
            title.style.flexGrow = new StyleFloat(1f);
            title.style.flexShrink = new StyleFloat(1f);
            if (!drawer) bar.Add(title);
            else Try(() => bar.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap));
            // The buttons sit in a column on the right; past seasons go in the row under them.
            VisualElement side = null, actions = bar;
            if (!drawer && model.Message == null && model.Document != null)
            {
                side = new VisualElement();
                side.style.flexShrink = new StyleFloat(0f);
                Try(() => side.style.alignItems = new StyleEnum<Align>(_rows ? Align.FlexEnd : Align.FlexStart));
                actions = new VisualElement();
                actions.style.flexShrink = new StyleFloat(0f);
                if (_rows) actions.style.flexDirection = _rowDirection;
                side.Add(actions);
                bar.Add(side);
            }
            // Achievement notices on/off, saved to the config file at once.
            if (model.Message == null && Plugin.AchievementToasts != null && !Plugin.RecapOnly)
            {
                var strings = Plugin.LoadStrings();
                string ToggleText() => strings.Get(Plugin.AchievementToasts.Value ? "toast.toggle.on" : "toast.toggle.off");
                Button toggle = null;
                toggle = MakeButton(ToggleText(), TabBg, () =>
                {
                    Plugin.AchievementToasts.Value = !Plugin.AchievementToasts.Value;
                    toggle.text = ReportPanel.NoEmoji(ToggleText());
                    if (!Plugin.AchievementToasts.Value) HideToast();
                });
                toggle.style.marginRight = new StyleLength(8f);
                toggle.style.fontSize = new StyleLength(13f);
                if (!_rows) toggle.style.width = new StyleLength(200f);
                actions.Add(toggle);
            }
            if (model.Message == null && Plugin.PanelTextScale != null)
            {
                var sizeStrings = Plugin.LoadStrings();
                var size = MakeButton(sizeStrings.Get("panel.textsize." + TextScaleStep()), TabBg, () =>
                {
                    int[] steps = { 90, 100, 115 };
                    int at = System.Array.IndexOf(steps, TextScaleStep());
                    Plugin.PanelTextScale.Value = steps[(at + 1) % steps.Length];
                    var current = _model;
                    int page = _pageIndex;
                    if (current != null) Render(current, page);
                });
                size.style.marginRight = new StyleLength(8f);
                size.style.fontSize = new StyleLength(13f);
                if (!_rows) size.style.width = new StyleLength(200f);
                actions.Add(size);
                // win-full-v1 (jacob 12-09 '화면 꽉 채우게 · 너무 작아서'): the review fills the game window by default; this button goes back to the centred window
                var winStrings = sizeStrings;
                var win = MakeButton(winStrings.Get(_panelSize == PanelSize.Full ? "panel.winsize.full" : "panel.winsize.window"), TabBg, () =>
                {
                    Plugin.PanelSizeText.Value = _panelSize == PanelSize.Full ? "Large" : "Full";
                    _resizeAsk = true;
                });
                win.style.marginRight = new StyleLength(8f);
                win.style.fontSize = new StyleLength(13f);
                if (!_rows) win.style.width = new StyleLength(200f);
                actions.Add(win);
                Button theme = null;
                theme = MakeButton(ThemeLabel(), TabBg, () =>
                {
                    if (Plugin.PanelTheme != null) Plugin.PanelTheme.Value = PanelPalette.Next(Plugin.PanelTheme.Value);
                    if (_model != null) Render(_model, _pageIndex);
                });
                theme.style.marginRight = new StyleLength(8f);
                theme.style.fontSize = new StyleLength(13f);
                if (!_rows) theme.style.width = new StyleLength(200f);
                actions.Add(theme);
                if (!drawer && Plugin.RecapOnly)
                {
                    // recap-only-v1: the 결산만 install has no Yagobi settings screen; its few choices open here.
                    var gear = MakeButton(Plugin.LoadStrings().Get(_recapSettings ? "recap.settings.close" : "recap.settings"), TabBg, () =>
                    {
                        _recapSettings = !_recapSettings;
                        if (_model != null) Render(_model, _pageIndex);
                    });
                    gear.style.marginRight = new StyleLength(8f);
                    gear.style.fontSize = new StyleLength(13f);
                    if (!_rows) gear.style.width = new StyleLength(200f);
                    actions.Add(gear);
                }
            }
            if (model.Document != null)
            {
                var document = model.Document;
                Button browser = null;
                browser = MakeButton(Plugin.LoadStrings().Get("panel.openhtml"), TabBg, () => OpenInBrowser(document, browser));
                browser.style.marginRight = new StyleLength(8f);
                browser.style.fontSize = new StyleLength(13f);
                if (!_rows) browser.style.width = new StyleLength(200f);
                actions.Add(browser);
                if (!Plugin.RecapOnly && LiveServer.Running)
                {
                    // Yagobi: the season dashboard in its own window, updating as the game goes on.
                    var live = MakeButton(Plugin.LoadStrings().Get("panel.live"), TabBg, () => LiveServer.Open());
                    live.style.marginRight = new StyleLength(8f);
                    live.style.fontSize = new StyleLength(13f);
                    live.style.color = new StyleColor(AccentColor);
                    live.style.borderTopColor = live.style.borderBottomColor = live.style.borderLeftColor = live.style.borderRightColor = new StyleColor(AccentColor);
                    if (!_rows) live.style.width = new StyleLength(200f);
                    actions.Add(live);
                }
            }
            if (UpdateNotice.Available is string recapNewer && Plugin.RecapOnly)
            {
                // recap-only-v1: no Yagobi to install it, so the button (and the hourly check) does it here:
                // download now, the installer runs hidden after FM27 is closed.
                string state = UpdateInstaller.State;
                string key = state == "waiting" ? "recap.update.ready" : state is "downloading" or "preparing" ? "recap.update.busy"
                    : state == "error" ? "recap.update.retry" : "recap.update.button";
                var update = MakeButton(Plugin.LoadStrings().Format(key, ("version", recapNewer)), PagingActionBg, () =>
                {
                    if (UpdateInstaller.State is "waiting" or "downloading" or "preparing") return;
                    UpdateInstaller.Start();
                    if (_model != null) Render(_model, _pageIndex);
                });
                update.style.marginRight = new StyleLength(8f);
                update.style.fontSize = new StyleLength(13f);
                if (!_rows) update.style.width = new StyleLength(240f);
                actions.Add(update);
            }
            else if (UpdateNotice.Available is string newer)
            {
                var update = MakeButton(Plugin.LoadStrings().Format("update.button", ("version", newer)), PagingActionBg, () =>
                {
                    string page = UpdateNotice.Page;
                    // Through Explorer first: a browser started by the game would keep FM27 "running" in Steam.
                    if (!UpdateInstaller.LaunchOutside(page, System.IO.Path.GetTempPath())
                        && !TryOpen(() => System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(page) { UseShellExecute = true }), "update"))
                        TryOpen(() => Application.OpenURL(page), "update (Unity)");
                });
                update.style.marginRight = new StyleLength(8f);
                update.style.fontSize = new StyleLength(13f);
                if (!_rows) update.style.width = new StyleLength(200f);
                actions.Add(update);
            }
            if (drawer) return bar;
            // close-btn-v1 (PC 6.0.5: 닫기 did not close, Ctrl+F6 did): the button's click is one route; a second one does not
            // depend on UI Toolkit's click: the pointer is over 닫기 (hover events work on this build) and the left button
            // goes up there → close. Both log, so the next check shows which one fired.
            // close-btn-v2 (PC 12-11: 다음 페이지 works, 닫기 alone does nothing): Close() destroys the panel's own GameObject and
            // PanelSettings from inside that panel's click; like the window-size button (_resizeAsk) it now runs on the next frame.
            var close = MakeButton(model.Close, CloseBg, () => { Plugin.L.LogInfo("Panel: closed by the close button (click)."); _closeAsk = true; });
            _closeHot = false;
            OnHover(close, () => _closeHot = true, () => _closeHot = false);
            if (!_rows) close.style.width = new StyleLength(140f); // stacked under the title: do not stretch
            actions.Add(close);
            if (side != null) AddPastSeasons(side, model.Document);
            RxHeader(side);
            return bar;
        }

        /// <summary>
        /// While the panel is open: Left and Right turn the pages (once per press), Up and Down
        /// scroll the page while held. Off with PanelArrowKeys=false.
        /// </summary>
        private void ArrowKeys()
        {
            if (Plugin.PanelArrowKeys == null || !Plugin.PanelArrowKeys.Value) return;
            bool focus = GameHasFocus();
            bool left = focus && IsDown(VkLeft), right = focus && IsDown(VkRight);
            if (left && !_leftWasDown) Guarded("previous page", () => MovePage(-1));
            if (right && !_rightWasDown) Guarded("next page", () => MovePage(1));
            _leftWasDown = left;
            _rightWasDown = right;
            if (!focus || _scrollBroken || _tabViews == null || _pageIndex < 0 || _pageIndex >= _tabViews.Length) return;
            float delta = (IsDown(VkDown) ? 1f : 0f) - (IsDown(VkUp) ? 1f : 0f);
            if (delta == 0f) return;
            var view = _tabViews[_pageIndex];
            if (view == null) return;
            try
            {
                var offset = view.scrollOffset;
                view.scrollOffset = new Vector2(offset.x, Math.Max(0f, offset.y + delta * 16f));
            }
            catch (Exception e)
            {
                _scrollBroken = true;
                Plugin.L.LogInfo("Panel: arrow-key scrolling unavailable: " + e.Message);
            }
        }

        private void MovePage(int step)
        {
            if (_model == null || _recapSettings) return;
            if (_recapMode == RecapMode.Month && _model.Document?.Data is { } data)
            {
                var choices = MonthlyRecap.Available(data, MonthBook.ForPanel(data));
                int at = choices.IndexOf(_recapMonth) + step;
                if (at >= 0 && at < choices.Count)
                {
                    _recapMonth = choices[at];
                    PickPeriod(RecapMode.Month);
                }
                return;
            }
            if (!SeasonSheet(_model)) return;
            if (_rxRoot != null)
            {
                int page = _rxIndex + step;
                if (_rxStage != null && page >= 0 && page < A3Count)
                    RxQueue(() => RxOpen(page));
                return;
            }
            int target = _pageIndex + step;
            if (target >= 0 && target < _model.Tabs.Count) SelectTab(target);
        }

        private void SelectTab(int index, bool fromRender = false)
        {
            if (_model == null || _pageHost == null || index < 0 || index >= _model.Tabs.Count) return;
            if (!fromRender) _periodPicked = true;
            _pageIndex = index;
            Trail.Mark("tab " + _model.Tabs[index].Id + (_tabViews[index] == null ? " (build)" : ""));
            int openGroup = _model.Tabs[index].Group;
            bool several = _model.Tabs.Count(t => t.Group == openGroup) > 1;
            for (int i = 0; i < _tabButtons.Count; i++)
            {
                if (_sideNav) { PaintSideItem(i, i == index); continue; }
                PaintSubTab(_tabButtons[i], i == index);
                // Only the pages of the open group, and only when it has more than one.
                bool shown = several && i < _model.Tabs.Count && _model.Tabs[i].Group == openGroup;
                _tabButtons[i].style.display = new StyleEnum<DisplayStyle>(shown ? DisplayStyle.Flex : DisplayStyle.None);
            }
            if (_subBar != null) _subBar.style.display = new StyleEnum<DisplayStyle>(several ? DisplayStyle.Flex : DisplayStyle.None);
            for (int g = 0; g < _groupButtons.Count && g < _groupOfButton.Count; g++)
                PaintMainTab(g, _groupOfButton[g] == openGroup);

            _tabViews[index] ??= TabView(_model.Tabs[index], index == 0); // built the first time the tab is opened
            _pageHost.Clear();
            _pageHost.Add(_tabViews[index]);
            Trail.Mark("tab shown");
            if (!_sideNav)
            {
                _pagePosition.text = NoEmoji(_model.Tabs[index].PagePosition ?? _model.Tabs[index].Label);
                Try(() => _previousPage.SetEnabled(index > 0));
                Try(() => _nextPage.SetEnabled(index + 1 < _model.Tabs.Count));
            }
            if (!_loggedLayout)
            {
                _measureView = _tabViews[index];
                _measureIn = 5; // let the layout settle first
            }
        }

        /// <summary>
        /// Writes the measured widths of the open tab to the log, once per session: the proof
        /// that the content is as wide as the visible area and no wider. Only reads our own elements.
        /// </summary>
        private void LogLayout()
        {
            try
            {
                var view = _measureView;
                _measureView = null;
                if (view == null || _box == null) return;
                float viewport = view.contentViewport.layout.width, content = view.contentContainer.layout.width, widest = 0f;
                if (float.IsNaN(viewport) || viewport <= 0f) return; // not laid out yet: try again with the next tab
                var container = view.contentContainer;
                int count = container.childCount;
                for (int i = 0; i < count; i++) widest = Math.Max(widest, container.ElementAt(i).layout.xMax);
                _loggedLayout = true;
                Plugin.L.LogInfo($"Panel layout: panel {_box.layout.width:0.#} x {_box.layout.height:0.#}, tab area {viewport:0.#} wide, " +
                                 $"content {content:0.#}, widest row ends at {widest:0.#}" +
                                 (widest > viewport + 0.5f || content > viewport + 0.5f ? " (WIDER than the tab area)." : " (fits)."));
            }
            catch (Exception e)
            {
                _loggedLayout = true; // a measurement only: never a reason to disable the panel
                Plugin.L.LogInfo("Panel layout could not be measured: " + e.Message);
            }
        }

        /// <param name="signs">Colours a value green or red by its sign (e.g. finance figures).</param>
        /// <param name="tileWidth">Fixed tile width for wrapping grids; full-width rows stretch their tiles instead.</param>
        private static Color ZoneColor(string zone) => zone switch
        {
            "champion" => new Color(0.96f, 0.76f, 0.30f, 1f),
            "europe" => new Color(0.36f, 0.62f, 0.98f, 1f),
            "europe2" => new Color(0.93f, 0.40f, 0.70f, 1f),
            "europe3" => new Color(0.92f, 0.86f, 0.30f, 1f),
            "up" => new Color(0.33f, 0.80f, 0.52f, 1f),
            "playoff" => new Color(0.70f, 0.55f, 0.98f, 1f),
            "down" => new Color(0.95f, 0.38f, 0.36f, 1f),
            _ => AccentColor,
        };

        private VisualElement Tiles(IEnumerable<(string Label, string Value)> values, bool compact = false,
            Facts signs = null, float tileWidth = 0f, IReadOnlyList<string> notes = null)
        {
            if (!_rows)
                return Spaced(Text(string.Join("   ·   ", values.Select(t => t.Label + ": " + t.Value)), 16f, TextColor), 8f, 0f);

            var tiles = new VisualElement();
            tiles.style.flexDirection = _rowDirection;
            if (compact) tiles.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
            tiles.style.flexShrink = new StyleFloat(0f);
            tiles.style.marginTop = new StyleLength(8f);
            int index = 0;
            foreach (var (label, value) in values)
            {
                var sign = signs?.SignAt(index) ?? AmountSign.None;
                index++;
                var tile = new VisualElement();
                tile.style.backgroundColor = new StyleColor(TileBg);
                tile.style.marginRight = new StyleLength(8f);
                tile.style.borderTopWidth = new StyleFloat(2f);
                tile.style.borderTopColor = new StyleColor(sign == AmountSign.None ? TabActiveBg : TileBg);
                if (tileWidth > 0f) tile.style.width = new StyleLength(tileWidth);
                else tile.style.minWidth = new StyleLength(compact ? 96f : (Plugin.RecapOnly ? 0f : 120f));
                if (!compact && tileWidth <= 0f)
                {
                    tile.style.flexGrow = new StyleFloat(1f);
                    tile.style.flexBasis = new StyleLength(0f);
                }
                if (compact || tileWidth > 0f) tile.style.marginBottom = new StyleLength(8f);
                if (Plugin.RecapOnly)
                {
                    Pad(tile, 9f, compact ? 4f : 6f);
                }
                else
                {
                    Pad(tile, 14f, compact ? 7f : 10f);
                }
                tile.style.borderTopLeftRadius = tile.style.borderTopRightRadius =
                    tile.style.borderBottomLeftRadius = tile.style.borderBottomRightRadius = new StyleLength(6f);
                tile.Add(Text(label, 12f, DimColor));
                string shown = sign == AmountSign.None ? PanelText.Bold(value) : PanelText.SignedAmount(value, sign);
                tile.Add(Text(shown, compact ? 19f : (Plugin.RecapOnly ? 21f : 24f), TextColor, rich: true));
                // tile-vs-v1: one small '작년 대비' line under the cover numbers (▲ green, ▼ red)
                string note = notes != null && index - 1 < notes.Count ? notes[index - 1] : null;
                if (!string.IsNullOrEmpty(note))
                    tile.Add(Text(note, 11.5f, note.Contains("▲") ? (Plugin.RecapOnly ? BriefGood : new Color(0.35f, 0.83f, 0.58f)) : note.Contains("▼") ? (Plugin.RecapOnly ? BriefBad : new Color(1f, 0.52f, 0.45f)) : DimColor));
                tiles.Add(tile);
            }
            return tiles;
        }

        private ScrollView TabView(PanelTab tab, bool cover)
        {
            // Up and down only. The content is exactly as wide as the visible area, so rows
            // (whose cells are shares of the row) and wrapped text can never be wider than the panel.
            var view = new ScrollView(ScrollViewMode.Vertical);
            view.horizontalScrollerVisibility = ScrollerVisibility.Hidden;
            view.style.flexGrow = new StyleFloat(1f);
            view.style.minWidth = new StyleLength(0f);
            if (Plugin.RecapOnly) view.style.minHeight = new StyleLength(0f);
            var content = view.contentContainer.style;
            content.width = new StyleLength(Length.Percent(100f));
            content.maxWidth = new StyleLength(Length.Percent(100f));
            content.minWidth = new StyleLength(0f);
            if (tab.Id == "overview" && _rows && _model.Board != null)
            {
                // Keep the same viewport handle for keyboard and capture. An anchored board does
                // not contribute to the scroll extent, and never needs a wheel or a scrollbar.
                view.style.minHeight = new StyleLength(0f);
                view.style.flexBasis = new StyleLength(0f);
                var board = new VisualElement();
                if (_absolute) { Anchor(board, 0f); view.contentViewport.Add(board); }
                else view.Add(board);
                AddSeasonBoard(board);
                return view;
            }
            _headingSink = cover ? null : new List<(string Text, VisualElement Element)>();
            if (!cover && _model.Board != null) AddDensePage(view, tab);
            else AddPageContent(view, tab, cover);
            var headings = _headingSink;
            _headingSink = null;
            if (headings != null) Try(() => AddJumpBar(view, headings));
            return view;
        }

        private VisualElement Row(PanelRow row)
        {
            switch (row.Kind)
            {
                case PanelRowKind.Heading:
                    // A card title with a thin rule under it, as on a dashboard.
                    var heading = Text(PanelText.Bold(row.Text), 16f, AccentColor, rich: true);
                    heading.style.borderBottomWidth = new StyleFloat(1f);
                    heading.style.borderBottomColor = new StyleColor(CardBorder);
                    heading.style.borderLeftWidth = new StyleFloat(3f);
                    heading.style.borderLeftColor = new StyleColor(AccentColor);
                    heading.style.paddingLeft = new StyleLength(9f);
                    heading.style.paddingBottom = new StyleLength(7f);
                    var spacedHeading = Spaced(heading, 10f, 6f);
                    _headingSink?.Add((row.Text, spacedHeading));
                    return spacedHeading;
                case PanelRowKind.Text:
                    return Spaced(Text(row.Text, 14f, TextColor), 2f, 4f);
                case PanelRowKind.Note:
                    return Spaced(Text("<i>" + PanelText.Escape(row.Text) + "</i>", 12.5f, DimColor, rich: true), 2f, 2f);
                case PanelRowKind.Keywords:
                    var chips = new VisualElement();
                    chips.style.flexShrink = new StyleFloat(0f);
                    if (_rows) chips.style.flexDirection = _rowDirection;
                    if (Plugin.RecapOnly) chips.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
                    foreach (var tag in row.Cells)
                    {
                        var chip = Text(PanelText.Bold(tag), 15f, AccentColor, rich: true, wrap: false);
                        chip.style.backgroundColor = new StyleColor(TabActiveBg);
                        chip.style.borderTopWidth = chip.style.borderBottomWidth =
                            chip.style.borderLeftWidth = chip.style.borderRightWidth = new StyleFloat(1f);
                        chip.style.borderTopColor = chip.style.borderBottomColor =
                            chip.style.borderLeftColor = chip.style.borderRightColor = new StyleColor(AccentColor);
                        chip.style.borderTopLeftRadius = chip.style.borderTopRightRadius =
                            chip.style.borderBottomLeftRadius = chip.style.borderBottomRightRadius = new StyleLength(12f);
                        Pad(chip, 12f, 4f);
                        chip.style.marginRight = new StyleLength(8f);
                        chip.style.marginBottom = new StyleLength(4f);
                        chips.Add(chip);
                    }
                    return Spaced(chips, 6f, 6f);
                case PanelRowKind.Squares:
                    var squares = new VisualElement();
                    squares.style.flexShrink = new StyleFloat(0f);
                    if (_rows) squares.style.flexDirection = _rowDirection;
                    squares.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
                    string tones = row.Tones ?? "";
                    for (int i = 0; i < row.Cells.Length; i++)
                    {
                        char tone = i < tones.Length ? tones[i] : '-';
                        if (tone == '_')
                        {
                            // motta-flow-v1: '_' = a plain label in the row (month name, month sum), not a result square.
                            var plain = Text(PanelText.Bold(row.Cells[i]), 11.5f, DimColor, rich: true, wrap: false);
                            plain.style.flexShrink = new StyleFloat(0f);
                            plain.style.marginRight = new StyleLength(6f);
                            plain.style.minWidth = new StyleLength(i == 0 ? 40f : 0f);
                            Pad(plain, 2f, 3f);
                            squares.Add(plain);
                            continue;
                        }
                        bool marked = char.IsLower(tone);
                        char upper = char.ToUpperInvariant(tone);
                        var fill = upper == 'W' ? WinBar : upper == 'D' ? DrawBar : upper == 'L' ? LossBar : TileBg;
                        bool label = row.Cells[i].Length > 0;
                        var square = label
                            ? Text(PanelText.Bold(row.Cells[i]), 11.5f, upper == '-' ? DimColor : new Color(0.06f, 0.08f, 0.11f, 1f), rich: true, wrap: false)
                            : new VisualElement();
                        if (!label) square.style.width = square.style.height = new StyleLength(18f);
                        else Pad(square, 8f, 3f);
                        square.style.flexShrink = new StyleFloat(0f);
                        square.style.backgroundColor = new StyleColor(fill);
                        square.style.borderTopWidth = square.style.borderBottomWidth =
                            square.style.borderLeftWidth = square.style.borderRightWidth = new StyleFloat(marked || upper == '-' ? 2f : 0f);
                        square.style.borderTopColor = square.style.borderBottomColor =
                            square.style.borderLeftColor = square.style.borderRightColor = new StyleColor(marked ? MarkGold : DrawBar);   // fixed gold on every look (Fable motta FIX-1)
                        Round(square, label ? 9f : 4f);
                        square.style.marginRight = new StyleLength(4f);
                        square.style.marginBottom = new StyleLength(4f);
                        squares.Add(square);
                    }
                    return Spaced(squares, 4f, 4f);
                case PanelRowKind.Bullet:
                    return Spaced(Text("•  " + row.Text, 14f, TextColor), 1f, 1f);
                case PanelRowKind.PositiveBullet:
                case PanelRowKind.NegativeBullet:
                    return FeedbackBullet(row.Text, row.Kind == PanelRowKind.PositiveBullet);
                case PanelRowKind.Trophy:
                    return IllustratedRow(row.Image, Text(row.Text, 19f, AccentColor));
                case PanelRowKind.PitchLine:
                    return PitchLine(row);
                case PanelRowKind.Mvp:
                    return MvpCard(row.Mvp);
                case PanelRowKind.Highlight:
                    var box = new VisualElement();
                    box.style.backgroundColor = new StyleColor(HighlightBg);
                    box.style.marginTop = new StyleLength(6f);
                    box.style.marginBottom = new StyleLength(6f);
                    box.style.flexShrink = new StyleFloat(0f);
                    Pad(box, 12f, 8f);
                    if (row.Cells[0].Length > 0) box.Add(Text(row.Cells[0], 13f, DimColor));
                    box.Add(Text(PanelText.Bold(row.Cells[1]), 20f, TextColor, rich: true));
                    if (row.Cells[2].Length > 0) box.Add(Text(row.Cells[2], 15f, TextColor));
                    return row.Image == null ? box : IllustratedRow(row.Image, box);
                default:
                    return Cells(row);
            }
        }

        private VisualElement FeedbackBullet(string value, bool positive)
        {
            var row = new VisualElement();
            row.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            row.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
            var icon = Text((Plugin.RecapOnly ? positive ? "+" : "-" : positive ? "☺" : ""), 13f, new Color(0.08f, 0.22f, 0.14f));
            icon.style.backgroundColor = new StyleColor(positive ? new Color(0.26f, 0.77f, 0.47f) : new Color(0.86f, 0.36f, 0.36f));
            icon.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            icon.style.width = icon.style.height = new StyleLength(17f);
            icon.style.borderTopLeftRadius = icon.style.borderTopRightRadius =
                icon.style.borderBottomLeftRadius = icon.style.borderBottomRightRadius = new StyleLength(9f);
            icon.style.marginRight = new StyleLength(7f);
            icon.style.marginTop = new StyleLength(2f);
            icon.style.flexShrink = new StyleFloat(0f);
            row.Add(icon);

            var text = Text(value, 14f, TextColor);
            text.style.flexShrink = new StyleFloat(1f);
            text.style.minWidth = new StyleLength(0f);
            row.Add(text);
            return Spaced(row, 2f, 2f);
        }

        private VisualElement IllustratedRow(ArtworkImage artwork, VisualElement copy)
        {
            var picture = TrophyDisplay(artwork, 62f, 72f);
            if (picture == null) return copy;
            var row = new VisualElement();
            row.style.backgroundColor = new StyleColor(HighlightBg);
            row.style.flexShrink = new StyleFloat(0f);
            if (_rows) row.style.flexDirection = _rowDirection;
            Pad(row, 12f, 5f);
            row.Add(picture);
            row.Add(Spaced(copy, 8f, 4f));
            return Spaced(row, 4f, 4f);
        }

        // rcx-kit9-v1 (PC kit9: 'Jay Stansfi…'): a long name on the pitch keeps the surname whole, FM style.
        private static string PitchName(string name)
        {
            if (string.IsNullOrEmpty(name) || name.Length <= 11) return name;
            int space = name.IndexOf(' ');
            return space > 0 && space < name.Length - 1 ? name.Substring(0, 1) + ". " + name.Substring(space + 1) : name;
        }

        private VisualElement PitchLine(PanelRow lineup)
        {
            var grass = new Color(0.145f, 0.263f, 0.173f, 1f);
            if (!_rows)
            {
                var text = Text(string.Join("  ·  ", lineup.PitchPlayers.Select(player => $"{player.Name} ({player.Rating ?? "-"}{(GoalsAssists(player).Length > 0 ? " " + GoalsAssists(player) : "")})")),
                    Plugin.RecapOnly ? 13f : 15f, Plugin.RecapOnly ? Color.white : TextColor);
                text.style.backgroundColor = new StyleColor(grass);
                Pad(text, 10f, 8f);
                return text;
            }
            var row = new VisualElement();
            row.style.flexDirection = _rowDirection;
            row.style.flexShrink = new StyleFloat(0f);
            row.style.backgroundColor = new StyleColor(grass);
            row.style.minHeight = new StyleLength(PanelLayout.MaxPitchRowHeight);
            Pad(row, 6f, 2f);
            var cells = new List<(VisualElement Portrait, Label Name, Label Rating)>();
            // Keep cells in the row's layout so wrapped names and ratings contribute to its height.
            float previousRight = 0f;
            foreach (var player in lineup.PitchPlayers)
            {
                var cell = new VisualElement();
                float left = player.X - Pitch.SlotWidthPercent / 2f;
                cell.style.marginLeft = new StyleLength(Length.Percent(left - previousRight));
                cell.style.width = new StyleLength(Length.Percent(Pitch.SlotWidthPercent));
                previousRight = left + Pitch.SlotWidthPercent;
                cell.style.flexShrink = new StyleFloat(0f);
                cell.style.minWidth = new StyleLength(0f);
                cell.style.alignItems = new StyleEnum<Align>(Align.Center);
                // recap-pitch-tall-v1: the shirt sits in a holder so FitPitch can redraw it at the row's size.
                VisualElement image = null;
                if (player.Name != "-")
                {
                    image = new VisualElement();
                    _shirtNumbers[image] = player.Number;
                    image.style.flexShrink = new StyleFloat(0f);
                    image.pickingMode = PickingMode.Ignore;
                    image.Add(KitShirt(34f, player.Number));
                    cell.Add(image);
                }
                var name = Text(PitchName(player.Name), Plugin.RecapOnly ? 13f : 14f, Plugin.RecapOnly ? Color.white : TextColor, wrap: false);
                if (Plugin.RecapOnly) name.tooltip = NoEmoji(player.Name);
                name.style.maxWidth = new StyleLength(Length.Percent(100f));
                name.style.backgroundColor = new StyleColor(new Color(0.02f, 0.06f, 0.04f, 0.72f));
                name.style.borderTopLeftRadius = name.style.borderTopRightRadius =
                    name.style.borderBottomLeftRadius = name.style.borderBottomRightRadius = new StyleLength(4f);
                if (_right) name.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                if (_wrap) name.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
                if (_clip) name.style.overflow = _hidden;
                Try(() => name.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));
                Pad(name, 6f, 1f);
                cell.Add(Spaced(name, 0f, 0f));
                // recap-xi-v1: the rating sits on an accent badge, with ⚽ goals and 👟 assists beside it.
                bool rated = player.Rating != null;
                var rating = Text(player.Rating ?? "-", 12f, rated ? OnAccent(AccentColor) : (Plugin.RecapOnly ? Color.white : DimColor), wrap: false);
                Pad(rating, rated ? 6f : 0f, 0f);
                if (rated)
                {
                    rating.style.backgroundColor = new StyleColor(AccentColor);
                    rating.style.borderTopLeftRadius = rating.style.borderTopRightRadius =
                        rating.style.borderBottomLeftRadius = rating.style.borderBottomRightRadius = new StyleLength(7f);
                }
                var meta = new VisualElement();
                meta.style.flexDirection = _rowDirection;
                meta.style.alignItems = new StyleEnum<Align>(Align.Center);
                meta.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                meta.style.marginTop = new StyleLength(1f);
                meta.Add(rating);
                string ga = GoalsAssists(player);
                if (ga.Length > 0)
                {
                    var marks = Text(ga, 12f, new Color(0.96f, 0.96f, 0.96f, 1f), wrap: false);
                    marks.style.backgroundColor = new StyleColor(new Color(0f, 0f, 0f, 0.55f));
                    marks.style.marginLeft = new StyleLength(3f);
                    marks.style.borderTopLeftRadius = marks.style.borderTopRightRadius =
                        marks.style.borderBottomLeftRadius = marks.style.borderBottomRightRadius = new StyleLength(7f);
                    Pad(marks, 5f, 0f);
                    meta.Add(marks);
                }
                cell.Add(Spaced(meta, 0f, 0f));
                Pad(cell, 2f, 0f);
                row.Add(cell);
                cells.Add((image, name, rating));
            }
            _pitchRows.Add((row, cells));
            return row;
        }

        private static string GoalsAssists(PitchPlayer player)
        {
            bool ko = string.Equals(Plugin.Language.Value?.Trim(), "ko", StringComparison.OrdinalIgnoreCase);
            string g = player.Goals > 0 ? (ko ? player.Goals + "골" : "G" + player.Goals) : "", a = player.Assists > 0 ? (ko ? player.Assists + "도움" : "A" + player.Assists) : "";
            return g + (g.Length > 0 && a.Length > 0 ? " " : "") + a;
        }   // FM's font draws ⚽/👟 as boxes (PC 12-11)

        /// <summary>Text colour that reads on the accent: near-black on bright accents, white on deep ones.</summary>
        private static Color OnAccent(Color accent) =>
            Plugin.RecapOnly ? (PanelPalette.Luminance(accent) > 0.179f ? Color.black : Color.white) :
            0.299f * accent.r + 0.587f * accent.g + 0.114f * accent.b > 0.55f ? new Color(0.09f, 0.075f, 0.03f, 1f) : Color.white;

        private void FitPitch()
        {
            if (!_open || _pitchRows.Count == 0 || !_model.Tabs[_pageIndex].Shows("lineup")) return;
            float viewportHeight = _tabViews[_pageIndex].contentViewport.layout.height;
            if (!float.IsFinite(viewportHeight) || viewportHeight <= 0f) return;
            int height = PanelLayout.PitchRowHeight(viewportHeight, _pitchRows.Count);
            if (height == _pitchRowHeight) return;
            _pitchRowHeight = height;
            // recap-pitch-tall-v1: taller rows grow the shirt and text with them.
            float portraitSize = Math.Clamp(height - 36f, 10f, 56f);
            float nameSize = (Plugin.RecapOnly ? height >= 62 ? 13f : 12f : height >= 88 ? 16f : height >= 62 ? 14f : 12f);
            float ratingSize = height >= 88 ? 13f : height >= 62 ? 12f : 11f;
            foreach (var (row, players) in _pitchRows)
            {
                row.style.minHeight = new StyleLength(height);
                row.style.alignItems = new StyleEnum<Align>(Align.Center);
                foreach (var (portrait, name, rating) in players)
                {
                    if (portrait != null)
                    {
                        portrait.Clear();
                        portrait.Add(KitShirt(portraitSize, _shirtNumbers.TryGetValue(portrait, out var number) ? number : null));
                    }
                    name.style.fontSize = new StyleLength(nameSize);
                    rating.style.fontSize = new StyleLength(ratingSize);
                }
            }
        }

        /// <summary>A key/value pair or a table line: cells side by side, or one positioned line as the fallback.</summary>
        private VisualElement Cells(PanelRow row)
        {
            bool header = row.Kind == PanelRowKind.TableHeader;
            var background = header ? HeadRowBg : row.Alternate ? AltRowBg : (Color?)null;
            float size = PanelLayout.TextSize - 2.5f; // compact dashboard text; widths are planned for TextSize, so it always fits
            bool table = row.ColumnPixels != null && row.ColumnPixels.Length == row.Cells.Length;
            bool oneLine = table && !row.WrapText && (!Plugin.RecapOnly || !header);

            if (!_rows)
            {
                var line = Text(PanelText.PositionedRow(row.Cells, row.Widths, FallbackCharsPerLine, header, row.ValueSign),
                    size, TextColor, rich: true, wrap: false);
                if (background.HasValue) line.style.backgroundColor = new StyleColor(background.Value);
                if (_clip) line.style.overflow = _hidden;
                Pad(line, PanelLayout.CellPadding, 5f);
                return line;
            }

            var element = new VisualElement();
            element.style.flexDirection = _rowDirection;
            element.style.flexShrink = new StyleFloat(0f); // its height; the width comes from the tab
            element.style.minWidth = new StyleLength(0f);
            if (_clip) element.style.overflow = _hidden;
            if (background.HasValue) element.style.backgroundColor = new StyleColor(background.Value);
            // A label and its value stay close together (about 520 units apart at most), so the eye
            // does not have to travel across a wide card to read one figure.
            if (row.Kind == PanelRowKind.KeyValue) element.style.maxWidth = new StyleLength(PanelLayout.KeyValueMaxWidth * s_sizeBoost);
            // The row's own padding and zone stripe come on top of its columns, so numbers that may
            // not shrink are never pushed out of the row.
            else if (row.PreferredWidth > 0f) element.style.maxWidth = new StyleLength(row.PreferredWidth * s_sizeBoost + 56f);
            // League table: a coloured stripe for the zone, the manager's club in amber.
            // Every table row keeps the same stripe width (transparent without a zone), so the
            // columns of striped and plain rows line up.
            if (row.Kind is PanelRowKind.TableRow or PanelRowKind.TableHeader && row.PreferredWidth > 0f)
            {
                element.style.borderLeftWidth = new StyleFloat(5f);
                element.style.borderLeftColor = new StyleColor(new Color(0f, 0f, 0f, 0f));
            }
            if (row.Zone != null || row.Kind == PanelRowKind.TableRow && row.PreferredWidth > 0f && row.Highlight)
            {
                element.style.borderLeftWidth = new StyleFloat(5f);
                element.style.borderLeftColor = new StyleColor(ZoneColor(row.Zone));
                if (row.Zone != null && !row.Highlight)
                {
                    var zone = ZoneColor(row.Zone);
                    element.style.backgroundColor = new StyleColor(new Color(zone.r, zone.g, zone.b, 0.10f));
                }
            }
            if (row.Highlight) element.style.backgroundColor = new StyleColor((Plugin.RecapOnly ? HighlightBg : new Color(0.30f, 0.22f, 0.08f, 1f)));

            for (int i = 0; i < row.Cells.Length; i++)
            {
                var sign = i == row.Cells.Length - 1 ? row.ValueSign : AmountSign.None;
                var color = row.Kind == PanelRowKind.KeyValue && i == 0 ? DimColor : TextColor;
                string cellTone = !header && row.CellTones != null && i < row.CellTones.Length ? row.CellTones[i] : null;
                if (Plugin.RecapOnly)
                {
                    if (cellTone == "urgent") color = BriefBad;
                    else if (cellTone == "soon") color = _palette.Light ? AccentColor : SoonColor;
                    else if (cellTone == "good") color = BriefGood;   // recap-lab-v1 score map: wins / losses
                    else if (cellTone == "bad") color = BriefBad;
                }
                else
                {
                    if (cellTone == "urgent") color = UrgentColor;
                    else if (cellTone == "soon") color = SoonColor;
                    else if (cellTone == "good") color = WinBar;   // recap-lab-v1 score map: wins / losses
                    else if (cellTone == "bad") color = LossBar;
                }
                var text = header ? PanelText.Bold(row.Cells[i]) : row.Cells[i];
                if (sign != AmountSign.None) text = PanelText.SignedAmount(text, sign);
                var label = Text(text, header ? size - 1.5f : size, header ? DimColor : color, rich: header || sign != AmountSign.None);
                if (oneLine)
                {
                    if (Plugin.RecapOnly) label.tooltip = NoEmoji(row.Cells[i]);
                    // One line per row: a text too long for its column ends in "…" instead of wrapping.
                    if (_wrap) label.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
                    if (_clip) label.style.overflow = _hidden;
                    Try(() => label.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));
                }
                VisualElement cell = label;
                bool picturedColumn = !header && row.PicturedColumns != null && i < row.PicturedColumns.Length && row.PicturedColumns[i];
                var image = row.CellArtwork != null ? Picture(row.CellArtwork[i], 24f, 26f) : null;
                if (image != null || picturedColumn)
                {
                    cell = new VisualElement();
                    cell.style.flexDirection = _rowDirection;
                    cell.style.alignItems = new StyleEnum<Align>(Align.Center);
                    VisualElement slot = image ?? new VisualElement();
                    slot.style.width = new StyleLength(24f);
                    slot.style.minWidth = new StyleLength(24f);
                    slot.style.flexShrink = new StyleFloat(0f);
                    slot.style.marginRight = new StyleLength(8f);
                    label.style.minWidth = new StyleLength(0f);
                    label.style.flexShrink = new StyleFloat(1f);
                    cell.Add(slot);
                    cell.Add(label);
                }
                bool number = row.Numeric != null && i < row.Numeric.Length && row.Numeric[i];
                if (table)
                {
                    // Retain the measured width as a flex basis. Give text columns
                    // double the shrink weight, keeping numeric columns aligned with headers.
                    float full = row.ColumnPixels[i];
                    cell.style.width = new StyleLength(full);
                    cell.style.minWidth = new StyleLength(Plugin.RecapOnly
                        ? (number ? Math.Min(full, 32f) : picturedColumn ? 50f : 0f)
                        : (number ? Math.Max(34f, full - 12f) : Math.Min(full, 140f)));
                    cell.style.flexGrow = new StyleFloat(i == row.GrowColumn ? 1f : 0f);   // panel-width-v1
                    cell.style.flexShrink = new StyleFloat(number ? 0.5f : 1f);
                }
                else
                {
                    // A share of the row (the shares never add up to more than 100, see PanelModelBuilder),
                    // padding inside it. The cell never grows with its text: long text wraps or is cut,
                    // and if the cells were ever too wide together they shrink instead of widening the row.
                    cell.style.width = new StyleLength(Length.Percent(row.Widths[i]));
                    cell.style.minWidth = new StyleLength(0f);
                    cell.style.flexGrow = new StyleFloat(0f);
                    cell.style.flexShrink = new StyleFloat(1f);
                }
                if (_clip) cell.style.overflow = _hidden;
                Pad(cell, PanelLayout.CellPadding, 3f);
                if (_right && row.Numeric != null && row.Numeric[i]) label.style.unityTextAlign = _alignRight;
                element.Add(cell);
            }
            return element;
        }

        // ── Small builders ─────────────────────────────────────────────────

        /// <summary>A label with inline styles only. Plain text is shown exactly as given; rich text must be escaped by the caller.</summary>
        private Label Text(string text, float size, Color color, bool rich = false, bool wrap = true)
        {
            if (Plugin.RecapOnly && rich && _palette.Light && text != null)
                text = text.Replace("#8FDCA6", "#065833").Replace("#FDA29B", "#971520").Replace("#FFD34D", "#704300");
            var label = new Label(NoEmoji(text));
            label.enableRichText = rich;
            label.style.color = new StyleColor(color);
            if (Plugin.RecapOnly)
            {
                float pixels = RecapLayout.Font(size, TextScale);
                label.style.fontSize = new StyleLength(pixels);
                if (wrap && text != null && text.Length > 68)
                    label.style.maxWidth = new StyleLength(pixels * 68f);
                if (!wrap && _clip)
                {
                    label.style.overflow = _hidden;
                    Try(() => label.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));
                }
            }
            else
            {
                label.style.fontSize = new StyleLength(TypeStep(size) * TextScale);
            }
            if (_haveFont) Try(() => label.style.unityFontDefinition = new StyleFontDefinition(_font));
            if (wrap && _wrap) label.style.whiteSpace = _wrapNormal;
            return label;
        }

        /// <summary>recap-dense-v1 (jacob 12-12 "너무 다 큼지막해서 눈에안들어와"): the panel had ~16 different text sizes, so
        /// nothing stood out. Every label snaps to five steps (12 · 13.5 · 15 · 19 · 28) plus 36 for the cover number only.</summary>
        private static Vector2Int RecapReference(PanelSettings fm)
        {
            int sw = Mathf.Max(1, Screen.width), sh = Mathf.Max(1, Screen.height);
            s_recapW = Screen.width; s_recapH = Screen.height;
            float fmZoom = float.NaN;
            string read = "none";
            if (fm != null)
            {
                try
                {
                    var rr = fm.referenceResolution;
                    fmZoom = RecapLayout.PanelZoom((int)fm.scaleMode, fm.scale, rr.x, rr.y, (int)fm.screenMatchMode, fm.match,
                        Screen.dpi, fm.referenceDpi, fm.fallbackDpi, sw, sh);
                    read = $"'{fm.name}' {fm.scaleMode} x{fm.scale:0.##} ref {rr.x}x{rr.y} → {fmZoom:0.###}";
                }
                catch (Exception e) { read = "unreadable (" + e.GetType().Name + ")"; }
            }
            s_recapZoom = RecapLayout.Zoom(fmZoom, sw, sh);
            var (w, h) = RecapLayout.ReferenceFor(s_recapZoom, sw, sh);
            Plugin.L.LogInfo($"Panel: recap zoom {s_recapZoom:0.###} on {sw}x{sh} (FM panel {read}), canvas {w}x{h}.");
            return new Vector2Int(w, h);
        }
        private static float s_recapZoom = 1f;
        private static int s_recapW, s_recapH;


        /// <summary>rcu-r1e (PC 12-16 R1: half the window empty under 월간): the short month/half sheets end where their
        /// content ends (up to the full height, then they scroll); the season pages keep the whole window.</summary>
        private void FitRecapHeight(bool briefing)
        {
            if (!Plugin.RecapOnly || _panelSize != PanelSize.Full || _box == null) return;
            // Only the deck should span the whole window. The old 1600-unit
            // limit would prevent the wide tier, even on a 2560-pixel display.
            if (!_absolute)
            {
                Try(() => _box.style.maxWidth = RxDeck
                    ? new StyleLength(StyleKeyword.None) : new StyleLength(RecapLayout.FullMaxWidth));
                return;
            }
            float edge = PanelLayout.FullScreenEdge;
            float canvasH = Mathf.Max(1, Screen.height) / Mathf.Max(0.1f, s_recapZoom);
            // jacob 12-16 "너무 크면 양쪽에 갭을넣어서라두 한눈에": wide windows get side gaps (rcfm-w: 10 % each side, body 1200–1600 design px).
            float gap = RxDeck ? edge : RecapLayout.SideGap(Mathf.Max(1, Screen.width) / Mathf.Max(0.1f, s_recapZoom), edge);
            var s = _box.style;
            Try(() =>
            {
                s.left = new StyleLength(gap); s.right = new StyleLength(gap);
                if (briefing) { s.bottom = new StyleLength(StyleKeyword.Auto); s.maxHeight = new StyleLength(canvasH - edge * 2f); }
                else { s.bottom = new StyleLength(edge); s.maxHeight = new StyleLength(StyleKeyword.None); }
            });
        }

        internal static float TypeStep(float size)
        {
            if (size < 12.75f) return size < 11f ? size : 12f;
            if (size < 14.25f) return 13.5f;
            if (size < 17f) return 15f;
            if (size < 25f) return 19f;
            if (size < 32f) return 28f;
            return 36f;
        }

        /// <summary>panel-glyph-v1/v2 (PC 12-11): FM's fonts have no colour emoji, so 🤬 📸 ⚡ … showed as □ boxes, and no Latin
        /// Extended letters, so Bašić showed as Baši□. Every panel label drops emoji (outside the basic plane, plus the basic-plane
        /// ones drawn as emoji such as ⚡ ✨ ⭐ ✅ ❌; ★ ● ▲ → stay, FM draws them) and writes ć Š ș … as c S s; the HTML report keeps all.</summary>
        // ent-name-v1 (jacob 12-18 in-FM 경고 card 'O&#39;Neill'): web text reaches FM HTML-escaped, sometimes twice
        // ('&amp;#39;'). Decode only the entities a name or plain sentence can carry; &lt; / &gt; stay (rich text).
        internal static string NameEntities(string text)
        {
            if (text.IndexOf('&') < 0) return text;
            for (int pass = 0; pass < 2 && text.IndexOf('&') >= 0; pass++)
            {
                string before = text;
                text = text.Replace("&amp;", "&").Replace("&#39;", "'").Replace("&#039;", "'").Replace("&#x27;", "'")
                    .Replace("&apos;", "'").Replace("&quot;", "\"").Replace("&#34;", "\"").Replace("&nbsp;", " ");
                if (text == before) break;
            }
            return text;
        }

        internal static bool HasLatinExtra(string text) { foreach (char c in text ?? "") if (c >= '\u0100' && c <= '\u024F') return true; return false; }

        // latin-font-v1 (jacob's match 12-26, 'Marković' stood there as 'Markovic'): Malgun Gothic has no ć, ş or ő. Segoe UI, whose letters
        // Malgun uses for its own Latin, is hung under the panel's font once, from its Windows file, and only when a name needs it.
        // Any step that this game build lacks leaves the plain letters.
        private static UnityEngine.Object _latinUnder, _latinFont; private static int _latinTries;
        private bool LatinReady => _haveFont && _latinUnder != null && _latinUnder == _font.fontAsset;
        private void LearnLatin()
        {
            if (_latinTries >= 3 || !_haveFont || LatinReady) return;
            _latinTries++;
            var clock = System.Diagnostics.Stopwatch.StartNew(); string how = "no font asset";
            try
            {
                UnityEngine.Object asset = _font.fontAsset;
                if (asset != null)
                {
                    bool can = CanDrawHangul(asset, true, 'ć') == true; how = "already there";
                    if (!can)
                    {
                        how = "not added";
                        if (_latinFont == null) _latinFont = FileFontAsset("segoeui.ttf", 'ć', 512);
                        var table = _latinFont == null ? null : asset.GetType().GetProperty("fallbackFontAssetTable");
                        if (table != null)
                        {
                            var list = table.GetValue(asset);
                            if (list == null) { list = Activator.CreateInstance(table.PropertyType); table.SetValue(asset, list); list = table.GetValue(asset); }
                            list?.GetType().GetMethod("Add")?.Invoke(list, new object[] { _latinFont });
                            can = CanDrawHangul(asset, true, 'ć') == true; if (can) how = "added";
                        }
                    }
                    if (can) _latinUnder = asset;
                }
            }
            catch (Exception e) { how = e.GetBaseException().Message; }
            Plugin.L.LogInfo("[font] letters such as ć: " + how + ", " + clock.ElapsedMilliseconds + " ms");
        }

        internal static string NoEmoji(string text) => NoEmoji(text, false);
        internal static string NoEmoji(string text, bool latin)
        {
            if (string.IsNullOrEmpty(text)) return "";
            text = NameEntities(text);
            bool any = false;
            foreach (char c in text) if (GlyphOut(c) || (!latin && c >= '\u0100' && c <= '\u024F')) { any = true; break; }
            if (!any) return text;
            var sb = new System.Text.StringBuilder(text.Length);
            foreach (char c in text)
            {
                if (GlyphOut(c)) continue;
                if (!latin && c >= '\u0100' && c <= '\u024F') { sb.Append(Plain(c)); continue; }
                sb.Append(c);
            }
            return System.Text.RegularExpressions.Regex.Replace(sb.ToString(), " {2,}", " ").Trim();
        }

        // basic-plane characters with emoji presentation (Unicode Emoji_Presentation=Yes) + joiners / variation marks
        private const string EmojiBmp = "\u231A\u231B\u23E9\u23EA\u23EB\u23EC\u23F0\u23F3\u25FD\u25FE\u2614\u2615\u267F\u2693\u26A1\u26AA\u26AB\u26BD\u26BE\u26C4\u26C5\u26CE\u26D4\u26EA\u26F2\u26F3\u26F5\u26FA\u26FD\u2705\u270A\u270B\u2728\u274C\u274E\u2753\u2754\u2755\u2757\u2795\u2796\u2797\u27B0\u27BF\u2B1B\u2B1C\u2B50\u2B55";
        private static bool GlyphOut(char c) =>
            char.IsSurrogate(c) || c == '\uFE0F' || c == '\u200D' || c == '\u20E3' || (c >= '\u2648' && c <= '\u2653') || EmojiBmp.IndexOf(c) >= 0;

        private static string Plain(char c)
        {
            switch (c)
            {
                case 'đ': return "d"; case 'Đ': return "D"; case 'ł': return "l"; case 'Ł': return "L"; case 'ı': return "i";
                case 'ħ': return "h"; case 'Ħ': return "H"; case 'ŧ': return "t"; case 'Ŧ': return "T"; case 'œ': return "oe"; case 'Œ': return "OE";
                case 'ŋ': return "n"; case 'Ŋ': return "N"; case 'ĸ': return "k"; case 'ŀ': return "l"; case 'Ŀ': return "L";
            }
            var d = c.ToString().Normalize(System.Text.NormalizationForm.FormD);
            var o = new System.Text.StringBuilder(2);
            foreach (char x in d) if (System.Globalization.CharUnicodeInfo.GetUnicodeCategory(x) != System.Globalization.UnicodeCategory.NonSpacingMark) o.Append(x);
            var r = o.ToString().Normalize(System.Text.NormalizationForm.FormC);
            return r.Length > 0 && r[0] < '\u0100' ? r : c.ToString();
        }

        /// <summary>
        /// A row of buttons for the saved season-end reports of earlier seasons (newest first);
        /// each opens its HTML file in the browser. Only files are listed: nothing is rebuilt.
        /// </summary>
        private void AddPastSeasons(VisualElement parent, ReportDocument document)
        {
            List<(string Label, string Path)> reports;
            try { reports = PastReports(document); }
            catch (Exception e)
            {
                Plugin.L.LogWarning("Could not list past reports: " + e.Message);
                return;
            }
            var strings = Plugin.LoadStrings();
            var row = new VisualElement();
            row.style.flexShrink = new StyleFloat(0f);
            row.style.marginTop = new StyleLength(6f);
            if (_rows) row.style.flexDirection = _rowDirection;
            Try(() => row.style.alignItems = new StyleEnum<Align>(Align.Center));
            if (Plugin.RecapOnly)
            {
                row.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
                row.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
                if (reports.Count == 0) parent.Add(Spaced(Text(strings.Get("rcu.history.empty"), 13f, DimColor), 8f, 10f));
            }
            var label = Text(strings.Get("panel.past"), 12.5f, DimColor, wrap: false);
            label.style.marginRight = new StyleLength(6f);
            row.Add(label);
            foreach (var (name, path) in reports)
            {
                string file = path;
                Button button = null;
                button = MakeButton(Plugin.RecapOnly ? strings.Get("panel.openhtml") : name, TabBg, () =>
                {
                    bool opened = TryOpen(() => System.Diagnostics.Process.Start("explorer.exe", "\"" + file + "\""), "explorer")
                        || TryOpen(() => System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(file) { UseShellExecute = true }), "shell")
                        || TryOpen(() => Application.OpenURL(new Uri(file).AbsoluteUri), "Unity");
                    if (!opened) button.text = ReportPanel.NoEmoji(strings.Get("panel.openhtml.failed"));
                });
                SmallButton(button);
                if (!Plugin.RecapOnly) row.Add(button);
                else
                {
                    // Preserve season names in the PNG while hiding clickable controls.
                    var entry = BriefRow(38f, true);
                    entry.style.width = new StyleLength(640f);
                    entry.Add(BriefLabel(name, 13f, TextColor, true, true));
                    entry.Add(button);
                    row.Add(entry);
                }
            }
            var folderButton = MakeButton(strings.Get("panel.past.folder"), TabBg, () =>
            {
                string folder = CareerReportFolder(document);
                if (!TryOpen(() => System.Diagnostics.Process.Start("explorer.exe", "\"" + folder + "\""), "explorer"))
                    TryOpen(() => Application.OpenURL(new Uri(folder).AbsoluteUri), "Unity");
            });
            SmallButton(folderButton);
            row.Add(folderButton);
            parent.Add(row);
        }

        private static void SmallButton(Button button)
        {
            button.style.fontSize = new StyleLength(12.5f);
            button.style.marginLeft = new StyleLength(4f);
            Pad(button, 9f, 3f);
        }

        /// <summary>Season-end reports of this career (and older ones from the reports folder), newest first, without this one; at most six.</summary>
        private static List<(string Label, string Path)> PastReports(ReportDocument document, int max = 6) =>
            ReportFiles.SeasonReports(Plugin.ReportFolder(), document.CareerFolder, document.Club,
                ReportFiles.BaseName(document.Club, document.Season, null), max);

        private static string CareerReportFolder(ReportDocument document)
        {
            string root = Plugin.ReportFolder();
            if (document?.CareerFolder == null) return root;
            string own = System.IO.Path.Combine(root, document.CareerFolder);
            return System.IO.Directory.Exists(own) ? own : root;
        }

        /// <summary>
        /// Writes the panel's report as an HTML page next to the other reports (one file per club
        /// and season, replaced each time) and opens it in the default browser. The button says
        /// whether that worked; the log has the file path.
        /// </summary>
        private void OpenInBrowser(ReportDocument document, Button button)
        {
            var strings = Plugin.LoadStrings();
            string path = null;
            try
            {
                var folder = System.IO.Path.Combine(Plugin.ReportFolder(), document.CareerFolder ?? "", "view");
                System.IO.Directory.CreateDirectory(folder);
                try { ReportFiles.AddSeasonMenu(document, Plugin.ReportFolder(), folder, strings.Get("season.menu")); }
                catch (Exception) { }
                path = System.IO.Path.Combine(folder, ReportFiles.BaseName(document.Club, document.Season, null) + "_view.html");
                try { Plugin.LoadArtworkDecoder(); } catch (Exception) { } // for the club colour of the shirts
                System.IO.File.WriteAllText(path, HtmlRenderer.Render(document, interactive: true), new System.Text.UTF8Encoding(false));
                Plugin.L.LogInfo("Review page written: " + path);
                if (HtmlRenderer.LastProblems != null) Plugin.L.LogWarning("Some review pages could not be drawn:\n" + HtmlRenderer.LastProblems);
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning("Could not write the review page: " + e);
                if (button != null) button.text = ReportPanel.NoEmoji(strings.Get("panel.openhtml.failed"));
                return;
            }
            bool opened = TryOpen(() => System.Diagnostics.Process.Start("explorer.exe", "\"" + path + "\""), "explorer")
                || TryOpen(() => System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(path) { UseShellExecute = true }), "shell")
                || TryOpen(() => Application.OpenURL(new Uri(path).AbsoluteUri), "Unity");
            if (button != null) button.text = ReportPanel.NoEmoji(strings.Get(opened ? "panel.openhtml.done" : "panel.openhtml.failed"));
            if (!opened) Plugin.L.LogWarning("Could not open the browser. Open this file yourself: " + path);
        }

        private static bool TryOpen(Action open, string how)
        {
            try
            {
                open();
                return true;
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning($"Opening the review page ({how}) failed: {e.Message}");
                return false;
            }
        }

        private Button MakeButton(string text, Color background, Action onClick)
        {
            var handler = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(new Action(() => Guarded("click", onClick)));
            _handlers.Add(handler);

            var button = new Button();
            button.text = NoEmoji(text);
            button.style.backgroundColor = new StyleColor(background);
            button.style.color = new StyleColor(TextColor);
            button.style.fontSize = new StyleLength((Plugin.RecapOnly ? 13f : 15f));
            button.style.flexShrink = new StyleFloat(0f);
            if (Plugin.RecapOnly && (background.Equals(PagingActionBg) || background.Equals(AccentColor)))
                button.style.color = new StyleColor(OnAccent(background));
            if (_haveFont) Try(() => button.style.unityFontDefinition = new StyleFontDefinition(_font));
            if (Plugin.RecapOnly)
            {
                Pad(button, 11f, 4f);
            }
            else
            {
                Pad(button, 14f, 5f);
            }
            button.style.borderTopLeftRadius = button.style.borderTopRightRadius =
                button.style.borderBottomLeftRadius = button.style.borderBottomRightRadius = new StyleLength(6f);
            button.style.borderTopWidth = button.style.borderBottomWidth =
                button.style.borderLeftWidth = button.style.borderRightWidth = new StyleFloat(1f);
            button.style.borderTopColor = button.style.borderBottomColor =
                button.style.borderLeftColor = button.style.borderRightColor = new StyleColor(CardBorder);
            button.add_clicked(handler);
            if (Plugin.RecapOnly && !string.IsNullOrEmpty(text)) _pngButtons.Add(button);
            return button;
        }

        private static T Spaced<T>(T element, float top, float bottom) where T : VisualElement
        {
            element.style.marginTop = new StyleLength(top);
            element.style.marginBottom = new StyleLength(bottom);
            element.style.flexShrink = new StyleFloat(0f);
            return element;
        }

        private static void Pad(VisualElement element, float horizontal, float vertical)
        {
            element.style.paddingLeft = new StyleLength(horizontal);
            element.style.paddingRight = new StyleLength(horizontal);
            element.style.paddingTop = new StyleLength(vertical);
            element.style.paddingBottom = new StyleLength(vertical);
        }

        // ── Win32 keys (same approach as Hotkey) ───────────────────────────

        private static bool IsDown(int vk) => (GetAsyncKeyState(vk) & 0x8000) != 0;

        private static bool GameHasFocus()
        {
            var window = GetForegroundWindow();
            if (window == IntPtr.Zero) return false;
            GetWindowThreadProcessId(window, out var pid);
            return pid == (uint)Environment.ProcessId;
        }

        [DllImport("user32.dll")] private static extern short GetAsyncKeyState(int vKey);
        [DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
    }
}
