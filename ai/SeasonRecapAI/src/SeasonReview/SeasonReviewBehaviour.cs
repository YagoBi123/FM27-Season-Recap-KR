using System;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using UnityEngine;

namespace SeasonReview
{
    /// <summary>
    /// hot-v1: what used to be the injected Unity component. The loader's own component (the only type it ever
    /// injects into the game, so a new core never clashes with an old one) calls <see cref="Update"/> every frame.
    /// The owner object holds the game-side subscriptions of this core and nothing else.
    /// </summary>
    internal sealed class SeasonReviewBehaviour
    {
        private SeasonController _controller;
        private ReportPanel _panel;
        private bool _panelCreated;
        private readonly Il2CppSystem.Object _owner = new Il2CppSystem.Object();

        /// <summary>Null when this core may be swapped now, else why not (in a match, a read or a write under way…).</summary>
        public string SwapBlocker()
        {
            if (_panel != null && _panel.Showing) return "결산 창이 열려 있어요";
            return _controller?.SwapBlocker();
        }

        /// <summary>Everything this core holds in the game goes; nothing runs on afterwards. Main thread.</summary>
        public void Shutdown()
        {
            try { _panel?.Shutdown(); } catch (Exception) { }
            try { _controller?.Shutdown(); } catch (Exception) { }
            _panel = null; _controller = null; _panelCreated = true; // never comes back in this core
        }

        private static void OnGameQuit()
        {
            LivePublished.GameGone = true; // the local listener can still answer during shutdown
            AiEngines.KillRunning();
        }

        private static bool _quitHooked;
        public void Update()
        {
            if (!_quitHooked)
            {
                _quitHooked = true;   // ai-quit-v1: Unity's quit event (the loader's own quit does not reach the core)
                try { UnityEngine.Application.add_quitting((Il2CppSystem.Action)(System.Action)OnGameQuit); }
                catch (Exception e) { Plugin.L.LogInfo("ai-quit hook unavailable: " + e.Message); }
            }
            SeasonController.MarkMainThread(); // money-thread-v1
            _controller ??= new SeasonController(_owner);
            _controller.Update();

            // The in-game panel is an extra: it has its own error handling and never throws here.
            if (!_panelCreated)
            {
                _panelCreated = true;
                _panel = ReportPanel.Create(_controller);
            }
            _panel?.Tick();
            if (SeasonHistory.CardWaiting)
            {
                try { SeasonHistory.FlushCard(Plugin.ReportFolder(), message => Plugin.L.LogWarning(message)); }
                catch (Exception e) { Plugin.L.LogWarning("Mid-season card: " + e.Message); }
            }
        }
    }


    /// <summary>
    /// Runs on Unity's main thread. Watches for the end of the club's season, handles the
    /// hotkey, and turns game data into reports. Only reads from the game.
    /// </summary>
    internal sealed partial class SeasonController
    {
        private const double PeekSeconds = 3;            // how often to look at the in-game date
        private const double PreparedPeekSeconds = 0.1;
        private const double PreparedFallbackSeconds = 2;
        private const double FallbackCheckSeconds = 15; // retry a missing or stale date around June 1
        private const double RetrySeconds = 30;

        private enum Job { None, VizFm, VizHt, HotkeyHeader, HotkeyReport, SeasonHeader, SeasonCheck, SeasonReport, PreparePopup, PopupHeader, AchievementCheck, LiveHeader, LiveRefresh, DayRefresh, LiveStats, LiveTactic, LivePreview, CompScorers, CupBracket, LivePast, LiveMatch, LiveProbe, LiveTick, LiveFlags, ScoutDeep, WhistleResult, LastFixture, ScoutWorld, PiProbe, LabProbe, LabChunk, StatTypes }

        private readonly GameReader _reader = new GameReader();
        private ReportedSeasons _reported;
        private PopupHistory _popupHistory;
        private PopupHistory Popups => _popupHistory ??= new PopupHistory(Plugin.PopupStatePath());
        private Hotkey _hotkey, _probeHotkey;
        private string _parsedFrom;
        private Job _job;
        /// <summary>flag-busy-v1 (jacob 12-11 '계속 한번씩 없어져 · 잠깐잠깐'): when another read last held the reader (Environment.TickCount).
        /// The fast flags only run when the reader is free, so a long read (the 20-s live table, a goal's refresh) left them quiet for
        /// 2-4 s and the page's flag-stale-v1 took that for 'FM is on another screen': every panel over FM blinked out. /api/version says so.</summary>
        internal static int ReadOtherAt { get => LivePublished.ReadOtherAt; set => LivePublished.ReadOtherAt = value; }
        private SI.Bindable.Bindings _bindings;
        private string _seasonKey;
        private (string Date, string Career, string Club, string Season)? _lastCheck;
        private string _lastObservedDate;
        internal int CareerRewind { get; private set; }
        private DateTime _nextPeek, _nextFallbackCheck;
        private DateTime _nextSameDayCheck = DateTime.MaxValue;
        private DateTime _nextPanelCheck;
        private DateTime _nextBusyPeek;
        private bool _busyInGame;
        private readonly BackgroundReadGate _background = new();
        private long _bgHoldSince; private bool _bgHoldLogged;
        private CompletedPanel _completedPanel;
        private PreparedPopup _preparedPopup;
        private CompletedPanel _shownPreparation;
        private (PanelModel Before, PanelModel After)? _panelRefresh;
        private DateTime _popupVerifiedUntil;
        private sealed record CompletedPanel(string Key, string Season, DateTime GameDate, PanelModel Model, bool Prepared = false);
        private sealed record PreparedPopup(string Key, DateTime Date, PanelModel Model);
        private sealed record PreparingReport(Job Job, string Key, GameRecord Raw, string Folder, Task<ReviewDraft> Work);
        private sealed record SavingReport(Job Job, string Key, Task<string> Work);
        private PreparingReport _preparingReport;
        private SavingReport _savingReport;

        private readonly Il2CppSystem.Object _owner; // owns the game-side subscriptions
        private string _lastLoggedStatus;
        private string _lastSkippedKey; // "already reported" is logged once per season and session
        private string _lastPositionRecord; // last league position written, so an unchanged day is not written again
        private bool _midSeasonDue;
        private string _midSeasonKey;
        private DateTime _midSeasonDate;
        private DateTime _headerDay; private bool _midDayNoted;
        private const int MidSeasonDays = 14; // the mid-season review is offered during the first two weeks of the second half
        private string _achievementKey;
        private DateTime? _lastAchievementCheck;
        private AchievementNotices _notices;
        private AchievementToast _toast;

        // In-game panel: its read shares the reader but never the report path below.
        private readonly ReaderTurns _turns = new ReaderTurns();
        private PanelRead _panelRead;
        private Action<PanelModel> _panelShow;
        private bool _panelUserWaiting;   // recap-fast-v1: the player is looking at '불러오는 중' (not a quiet pre-read)

        private readonly Action _subTick, _inboxTick, _officeTick;
        private readonly Func<bool> _otherWrites;
        private static readonly Action PitchTick = PitchFeed.Tick, ClipTick = GoalClip.Tick;
        private readonly Action<GameRecord> _onFlags, _onSideFlags, _onTick, _onFull;
        private int _sideFlagsAt;

        public SeasonController(Il2CppSystem.Object owner)
        {
            _owner = owner;
            _subTick = _subWriter.Tick;
            _inboxTick = _inboxReader.Tick;
            _officeTick = () => OfficeHost.Tick(_otherWrites);
            _otherWrites = () => _continueWriter.Busy || ContinueWrite.HasPending || _subWriter.Busy;
            _onFlags = OnMatchFlags;
            _onSideFlags = OnSideFlags;
            _onTick = OnMatchTick;
            _onFull = OnLiveMatch;
        }

        /// <summary>hot-v1: why this core should not be swapped right now (null = it may).</summary>
        public string SwapBlocker()
        {
            if (LiveMatch.LiveNow) return "경기 중";
            if (_dayWork != null || _dayForRetry != null || _preparingReport != null || _savingReport != null || _panelRead?.InFlight == true) return "리포트를 만드는 중";
            if (_subWriter.Busy || _continueWriter.Busy || _inboxReader.Busy || OfficeHost.Busy) return "FM에 일을 보내는 중";
            if (_reader.Busy || _flagReader.Busy || _lab?.Working == true) return "읽는 중";
            if (UiSpy.Active) return "UI 기록(테스트) 켜짐";
            return null;
        }

        /// <summary>hot-v1: lets go of every game binding this controller holds. Main thread.</summary>
        public void Shutdown()
        {
            SlowPlay.Drop();
            LiveServer.CurrentLeague = null;
            try { _reader.Cancel(); } catch (Exception) { }
            try { _flagReader.Cancel(); } catch (Exception) { }   // flags-side-v1 (Fable FIX-1)
            try { GameReader.DropDay(GameReader.TryGetBindings()); } catch (Exception) { }
            try { _continueWriter.DropWatch(); } catch (Exception) { }
            OfficeHost.Shutdown();
            _bindings = null; _job = Job.None;
        }

        // v5.13.1: how much of each frame Yagobi itself uses (for "does it make the game stutter?"): logged once a minute
        // while a match is on, and whenever a single frame cost more than 25 ms.
        private long _frameCount, _frameSlow, _frameTicksMax, _frameTicksSum, _gameFrameSlow, _longReads;
        private float _gameFrameMax;
        private DateTime _frameLogAt = DateTime.UtcNow;
        private long _prevTicks;
        private void NoteFrame(long ticks)
        {
            _frameCount++;
            _frameTicksSum += ticks;
            try
            {
                float gf = UnityEngine.Time.unscaledDeltaTime; if (gf > _gameFrameMax) _gameFrameMax = gf; if (gf > 0.034f) _gameFrameSlow++;
                if (_lab?.Sampling == true) _lab.Frame(gf * 1000.0);
                if (_job == Job.ScoutWorld) { _wFrames++; _wSum += gf; if (gf > _wMax) _wMax = gf; } else if (_wTail > 0) { _wTail--; if (gf * 1000.0 > ScoutWorld.SlowFrameMs) ScoutWorld.TailFrame(gf * 1000.0); } // world-v1 freeze guard (+ 10 frames after a chunk)
                // v5.19.7: a long game frame during a match: ours if our own work (this frame or the last) was half of it.
                if (gf > 0.1f && MatchByRead) MatchPerf.Spike(Math.Max(ticks, _prevTicks) * 1000.0 / System.Diagnostics.Stopwatch.Frequency >= gf * 500);
            }
            catch (Exception) { }
            _prevTicks = ticks;
            if (ticks > _frameTicksMax) _frameTicksMax = ticks;
            double ms = ticks * 1000.0 / System.Diagnostics.Stopwatch.Frequency;
            if (ms > 8) _frameSlow++;
            var now = DateTime.UtcNow;
            if (now - _frameLogAt < TimeSpan.FromSeconds(60)) return;
            double secs = Math.Max(1, (now - _frameLogAt).TotalSeconds);
            // frame-min-v1: the line is written every minute, quiet ones too, so minutes with the Yagobi window open can be compared
            // with minutes with it closed (one line a minute; the numbers were already being counted)
                Plugin.L.LogInfo($"Yagobi frame cost (last minute{(MatchByRead ? ", match on" : "")}): {_frameCount} frames ({_frameCount / secs:0} fps, game frame worst {_gameFrameMax * 1000:0} ms, over 33 ms: {_gameFrameSlow}), Yagobi average {_frameTicksSum * 1000.0 / System.Diagnostics.Stopwatch.Frequency / Math.Max(1, _frameCount):0.000} ms, worst {_frameTicksMax * 1000.0 / System.Diagnostics.Stopwatch.Frequency:0.0} ms, over 8 ms: {_frameSlow}"
                    + (MatchByRead ? $"; perf {MatchPerf.Preset}{(MatchPerf.SwitchOn ? " +switch" : "")}{(MatchPerf.Pitch ? "" : " -pitch")}{(MatchPerf.Stats ? "" : " -stats")}{(MatchPerf.Table ? "" : " -table")}: {MatchPerf.TakeLine(secs)}" : "")
                    + $"; window {(LiveHub.ClientActive ? "on" : "off")}, long reads {_longReads}");   // frame-min-v1: at the end, so older log readers still match the line
            if (!MatchByRead) MatchPerf.TakeLine(secs);
            TreeWatch.Minute();   // tree-watch-v1
            _frameLogAt = now; _frameCount = _frameSlow = _frameTicksMax = _frameTicksSum = 0; _longReads = 0; _gameFrameMax = 0; _gameFrameSlow = 0;
        }

        public void Update()
        {
            long frameStart = System.Diagnostics.Stopwatch.GetTimestamp();
            try { UpdateCore(); }
            finally { try { NoteFrame(System.Diagnostics.Stopwatch.GetTimestamp() - frameStart); } catch (Exception) { } }
        }

        private readonly SubWriter _subWriter = new();
        private readonly ContinueWriter _continueWriter = new();
        private readonly InboxReader _inboxReader = new();

        private static void PauseTick()
        {
            if (!PauseWrite.Take()) return;
            try
            {
                if (!LiveMatch.LiveNow) { PauseWrite.Done("{\"state\":\"nomatch\"}"); return; }
                if (!SI.Core.GameSubsystems.TryGet<SI.Core.EventSubsystem>(out var events) || events == null) { PauseWrite.Done("{\"state\":\"fail\"}"); return; }
                events.SendEvent(FM.Match.MatchTogglePlayPauseEvent.GetPooled());
                PauseWrite.Done("{\"state\":\"sent\",\"at\":" + DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() + "}");
            }
            catch (Exception e) { PauseWrite.Done("{\"state\":\"fail\"}"); try { Plugin.L?.LogWarning("pause: " + e.Message); } catch (Exception) { } }
        }

        private int _compatFrames;

        /// <summary>The patch check, once the game's binding names are available (about 10 s after they appear).</summary>
        private void CompatCheckTick()
        {
            try
            {
                if (SI.Bindable.Bindings.Node.s_propertyIdentifierSet == null) return;
                if (++_compatFrames < 600) return;
                Compat.Check();
            }
            catch (Exception e) { Compat.Checked = true; Compat.PublishHttp(); Plugin.L.LogWarning("[호환] 검사 실패: " + e.Message); }
        }

        private readonly FmLink _fmLink = new();

        private void UpdateCore()
        {
            GameReader.BeginFrame();
            try
            {
                LiveAi.Tick(); // AI edition: the dashboard's "write now" (never throws)
                // FM patch safety: each feature runs on its own; one the new FM broke is switched off, the rest go on.
                Compat.Run("subs", _subTick); // v5.18 Quick Sub: substitutions asked for on the dashboard
                KickWatch.Tick(); // kick-now-v1: FM's kick-off event → ask for the match state at once (listen only, never throws)
                TacWatch.Tick(); // tac-hide-v1: FM's in-match tactics screen open/closed (listen only, never throws)
                PanelWatch.Tick(); // fm-panel-v1: FM's 경기 설정 window / 전술 조정 dropdown shown in a match (read only, never throws)
                if (!_subWriter.Busy) TweakWriter.Tick(); // 전술 조정 asked for on the dashboard (never throws)
                PauseTick(); // Space on the dashboard: FM's own play/pause toggle (never throws)
                _fmLink.Tick(GameBusy()); // fm-link-v1: what FM shows, and the FM screen the dashboard asked for (never throws)
                if (!OfficeHost.Busy) _continueWriter.Tick(); // v5.19 진행: FM's continue from Yagobi (never throws); never next to 감독실's own command
                Compat.Run("office", _officeTick);   // office-v1 감독실: FM control, only while its page is open
                _inboxReader.HoldAutomatic = GameBusy() || _background.Hold;
                if (!_continueWriter.Busy && !_subWriter.Busy) { long i0 = MatchPerf.Start(); using (LiveAlloc.Measure(LiveAlloc.Inbox)) Compat.Run("inbox", _inboxTick); if (LiveMatch.LiveNow) MatchPerf.Stop(MatchPerf.InboxK, i0); } // v5.19 받은 편지함 (read only)
                if (LiveMatch.LiveNow)
                {
                    long p0 = MatchPerf.Start(); using (LiveAlloc.Measure(LiveAlloc.Pitch)) { Compat.Run("pitch2d", PitchTick); Compat.Run("goalclip", ClipTick); } MatchPerf.Stop(MatchPerf.PitchK, p0);   // gclip-v1: 골 2D clips (cost counted with the 2D read)
                    if (MatchPerf.LeadOn) { long l0 = MatchPerf.Start(); HighlightLead.Tick(); MatchPerf.Stop(MatchPerf.LeadK, l0); } else HighlightLead.Off();
                } else if (GoalShot.Busy || GoalFilm.Busy || MatchEye.Hung) { GoalShot.Tick(); GoalFilm.Idle(); MatchEye.Tick(); }   // goal-film-v1: the last goal is finished, then the graphics memory given back
                Probe.NowTick(); UiSpy.Tick(); // v5.18: live 2D pitch, only while a page watches
                if (!Compat.Checked) CompatCheckTick();
                GameBindings.LangSpyTick(); // test only: developer flag file probe-lang.flag
                if (!GameBusy()) { Probe.FlagTick(); Probe.ScoutSpy(); GameBindings.AbilityProbeTick(); /* capa-probe-v1: only after 🔍 CA/PA 보기 was turned on */ } // v5.19.2: scoutspy.txt once; probe-now.flag runs the full probe
                if (FaceGrab.Due() && !LiveMatch.LiveNow && !GameBusy()) FaceGrab.Tick();   // fm-face-v2
                ParseHotkeys();
                if (_panelRead is { InFlight: true, ReadingGame: false } && !GameBusy()) _panelRead.Tick();
                FinishDayRefresh();
                FinishBackgroundReport();
                if (_job is Job.LabProbe or Job.LabChunk) CheckLabRead();
                if (_job == Job.PiProbe && (LiveMatch.LiveNow || _bindings == null || BusyInGame(_bindings) || !PiProbe.Enabled))
                    DeferActiveRead();
                // The live-match read is the one read allowed during a match (small, every 20 s, Yagobi only).
                if (_reader.Busy && GameBusy() && _job != Job.LiveMatch && _job != Job.LiveProbe && _job != Job.LiveTick && _job != Job.LiveFlags && _job != Job.VizHt && !WhistleReadAllowed()) DeferActiveRead();
                // viz-ht-v1: the half-time read runs only while the break lasts; play resumed → drop it (no big read in play)
                if (_job == Job.VizHt && (!VizFm.IsBreak(LiveMatch.PeriodNow) || (DateTime.UtcNow - _vizHtStart).TotalSeconds > 10 || GameReader.Peek(_bindings ?? GameReader.TryGetBindings(), "GameProcessing") == "True")) {   /* rep-viz-v1 (Fable): the result screen's period stays FullTime after 계속 → stop when FM starts processing */   /* period freezes while the reader is busy (Fable) → hard 10 s cap */ _job = Job.None; _bindings = null; _reader.Cancel(); }
                GameReader.Boost = _panelUserWaiting && _job == Job.None && _panelRead != null && _panelRead.ReadingGame
                    && Plugin.PanelFastRead?.Value != false && !LiveMatch.LiveNow && !GameBusy();
                long r0 = MatchPerf.Start(); var rjob = _job;
                using (LiveAlloc.Measure(rjob switch
                {
                    Job.LiveFlags => LiveAlloc.Flags, Job.LiveTick => LiveAlloc.Tick,
                    Job.LiveMatch => LiveAlloc.Full, _ => LiveAlloc.Reader
                }))
                {
                    if (_efCost == null) _reader.Tick();
                    else
                    {
                        // Sum the actual work on the game's frames. Do not count time waiting between frames.
                        var cost = _efCost;
                        cost.Start();
                        try { _reader.Tick(); } finally { cost.Stop(); }
                    }
                }
                if (_job != Job.None && _job != Job.LiveFlags) ReadOtherAt = Environment.TickCount;   // flag-busy-v1: another read holds the reader, so the fast flags wait
                if (LiveMatch.LiveNow) MatchPerf.Stop(rjob == Job.LiveFlags ? MatchPerf.FlagsK : rjob == Job.LiveTick ? MatchPerf.TickK : rjob == Job.LiveMatch ? MatchPerf.FullK : MatchPerf.ReaderK, r0);
                // v5.20 AI 영입 추천: the deep search read has its own time limit; over it, it is dropped (the page says so).
                // world-v1 🌍: a chunk of the league walk over its time limit is dropped and counted as slow (the walk shrinks or stops).
                if (_job == Job.ScoutWorld && ScoutWorld.ChunkOverdue)
                {
                    _job = Job.None; _bindings = null; _reader.Cancel();
                    ScoutWorld.ChunkFailed(_wComp, "timeout");
                    Plugin.L.LogInfo("Yagobi world walk: chunk over " + ScoutWorld.ChunkTimeoutSeconds + " s, dropped (" + (_wComp?.name ?? "leagues") + ").");
                }
                if (ScoutDeep.Overdue)
                {
                    if (_job == Job.ScoutDeep) { _job = Job.None; _bindings = null; _reader.Cancel(); }
                    ScoutDeep.Fail("timeout");
                    Plugin.L.LogInfo("Yagobi scout deep read: over " + ScoutDeep.TimeoutSeconds + " s, dropped.");
                }
                NoteWhyNoData();
                // flags-side-v1 (PC 6.0.16: the full match read holds the one reader 5.0–5.6 s every ~15 s, the 5/s match flags stop and every
                // window over FM blinked out): while the full read runs, a second small reader with its own owner and nodes keeps the flags coming
                if (_flagReader.Busy) { long f0 = MatchPerf.Start(); using (LiveAlloc.Measure(LiveAlloc.Flags)) _flagReader.Tick(); if (LiveMatch.LiveNow) MatchPerf.Stop(MatchPerf.FlagsK, f0); }
                else if (_reader.Busy && _job == Job.LiveMatch && LiveServer.Running && LiveMatch.LiveNow && LiveHub.ClientActive && Plugin.LiveMatchTable?.Value != false && DateTime.UtcNow >= _nextSideFlags)
                { _nextSideFlags = DateTime.UtcNow.AddMilliseconds(MatchPerf.FlagsMs); TrySideFlags(); }
                // recap-wait-v1 (jacob 12-24 photo, 7.1.1: Ctrl+F6 sat on '읽을 차례를 기다리는 중 · 14초' on an empty page): the panel
                // waited for whatever background read held the one reader (the dashboard's career refresh, past seasons, the league
                // walk…), which can take tens of seconds. When the player is waiting, such a read is cut short (each of them is read
                // again later on its own) and the recap goes first. Match reads, reports and season checks are never cut.
                if (_reader.Busy && _panelUserWaiting && _turns.PanelWaiting && PanelMayCut(_job) && !GameBusy())
                {
                    Plugin.L.LogInfo("Panel: cut short a background read (" + _job + ") so the recap goes first.");
                    DeferActiveRead();
                }
                if (_reader.Busy)
                {
                    // Busy for the panel: still watch the report hotkey, so the report is not lost and goes next.
                    _turns.WhileBusy(_panelRead != null && _panelRead.InFlight, _hotkey.PressedThisFrame);
                    return;
                }
                // speed1-ft: first free reader turn, ahead of probes, retries and the background hold.
                if (_job == Job.None && TryWhistle()) return;
                if (_dayWork != null || _dayForRetry != null || _preparingReport != null || _savingReport != null || _panelRead?.InFlight == true)
                {
                    if (_hotkey.PressedThisFrame()) _turns.DeferReport();
                    return;
                }

                if (_probeHotkey != null && _probeHotkey.PressedThisFrame())
                {
                    Probe.Run(true);
                    return;
                }
                if (_turns.ReportTurn(_hotkey.PressedThisFrame))
                {
                    if (GameBusy()) _turns.DeferReport();
                    else StartHotkeyReport();
                    return;
                }
                // v5.21.5 (FM코리아 "시즌 결산 로딩만 무한, 열리긴 하는데 전보다 너무 오래"): a waiting Ctrl+F6 panel goes before
                // Yagobi's background reads. Since v5.20 the dashboard reads the seasons before Yagobi one after another
                // (LivePast), and the panel, served last, waited until that and every live refresh had finished.
                if (_turns.PanelWaiting && !GameBusy() && _turns.PanelTurn(false)) { StartPanelRead(); return; }
                // passmap3: first idle slot after user requests, before match probes, LastFixture and live refreshes.
                // v5.13.1: is a match on? Asked (not peeked) every 6 seconds while a dashboard is open and no match is known.
                bool ftFeed = (LiveServer.Running && LiveHub.ClientActive && Plugin.LiveMatchTable?.Value != false) || ReportPanel.InFmRecapWanted;
                if (!MatchByRead && KickWatch.Take()) _nextMatchProbe = DateTime.MinValue;   // kick-now-v1 (late20: probe saw the match 14 s after kick-off)
                if (ftFeed && DateTime.UtcNow >= _nextMatchProbe && !MatchByRead)
                {
                    _nextMatchProbe = DateTime.UtcNow.AddSeconds(6);
                    if (TryMatchProbe()) return;
                }
                if (LiveMatch.ReadWanted) { LiveMatch.ReadWanted = false; _nextMatchRead = DateTime.MinValue; }
                // v5.23.1: the last match came back as one half (home or away numbers only): ask for that fixture alone a few
                // seconds later, so the match record, the result card and the card pack get the whole match (at most 6 tries).
                if (ftFeed && Plugin.LiveMatchTable?.Value != false && LiveMatch.LastWanted && DateTime.UtcNow >= _nextLastRead && !LiveMatch.LiveNow)
                {
                    _nextLastRead = DateTime.UtcNow.AddSeconds(5);
                    if (LiveMatch.LastWaiting != _lastTried) { _lastTried = LiveMatch.LastWaiting; _lastTries = 0; _lastCancels = 0; }
                    if (_lastTries >= 6) LiveMatch.LastWanted = false;
                    else if (TryLastFixture()) { _lastTries++; return; }
                }
                // Yagobi during a match: the live table and the other scores, every 20 seconds.
                if (ftFeed && DateTime.UtcNow >= _nextMatchRead)
                {
                    _nextMatchRead = DateTime.UtcNow.AddSeconds(MatchPerf.FullSeconds);
                    if ((MatchPerf.Stats || !LiveMatch.LiveNow || ReportPanel.InFmRecapWanted) && TryLiveMatch()) return;
                }
                // v5.18.6: five times a second, the match screen's flags alone (the FM/Yagobi window switch).
                if (LiveServer.Running && DateTime.UtcNow >= _nextMatchFlags && LiveMatch.LiveNow && LiveHub.ClientActive && Plugin.LiveMatchTable?.Value != false)
                {
                    _nextMatchFlags = DateTime.UtcNow.AddMilliseconds(MatchPerf.FlagsMs);
                    if (TryMatchFlags()) return;
                }
                // v5.13.1: between the full reads, a one-second look at the running match (clock, score, screen state).
                if (ftFeed && DateTime.UtcNow >= _nextMatchTick && LiveMatch.LiveNow)
                {
                    _nextMatchTick = DateTime.UtcNow.AddSeconds(MatchPerf.TickSeconds);
                    if (TryMatchTick()) return;
                }
                if (CheckNewDay()) return;
                // Do not consume queued scouts, season checks or league chunks during load/day churn.
                // Keep the match path above, and the in-match break/event checks below, on their own clocks.
                if (_background.Hold && !LiveMatch.LiveNow && !MatchByRead)
                {
                    // bg-gate-v1: one line when the hold lasts over 10 s (a stuck hold would stop career refreshes)
                    if (_bgHoldSince == 0) _bgHoldSince = Environment.TickCount64;
                    else if (!_bgHoldLogged && Environment.TickCount64 - _bgHoldSince > 10000) { _bgHoldLogged = true; try { Plugin.L.LogInfo("[bg-hold] background reads held over 10 s"); } catch (Exception) { } }
                    return;
                }
                _bgHoldSince = 0; _bgHoldLogged = false;
                // v5.20 AI 영입 추천: one deeper read of FM's search result, only when the page asked and no match is on.
                if (LiveServer.Running && !LiveMatch.LiveNow && ScoutDeep.Wanted > 0 && TryScoutDeep()) return;
                // world-v1 🌍 전체 선수 훑기: one small chunk of the league walk, only when the page started it and no match is on.
                if (LiveServer.Running && !LiveMatch.LiveNow && TryScoutWorld()) return;
                // viz-ht-v1: the same maps of the running match, once at half-time (FM stopped; flag-gated until the PC check passes).
                if (LiveServer.Running && LiveMatch.LiveNow && LiveHub.ClientActive && TryVizHt()) return;
                // viz-fm-v1: FM's post-match analysis of our last match (평균 위치 · 패스 연결), once per played match, never in a match.
                if (LiveServer.Running && !LiveMatch.LiveNow && LiveHub.ClientActive && VizFm.Due && TryVizFm()) return;
                // Yagobi: while a dashboard is open, read again when the game day changes (or on request).
                if (LiveServer.Running && DateTime.UtcNow >= _nextLiveCheck && LiveHub.ClientActive)
                {
                    _nextLiveCheck = DateTime.UtcNow.AddSeconds(3);
                    if (TryLiveRefresh()) return;
                }
                if (Plugin.AutoReport.Value) WatchSeason();

                // Reports had their turn on this frame; a waiting panel read may use an idle reader.
                if (_turns.PanelWaiting && !GameBusy() && _turns.PanelTurn(_reader.Busy)) StartPanelRead();
                if (_job == Job.None && !_reader.Busy && _panelRead?.InFlight != true && DateTime.UtcNow >= _labCheck) TryLeagueBase();
            }
            catch (Exception e)
            {
                if (_job is Job.LabProbe or Job.LabChunk) CancelLab(true);
                // Never let an exception escape into the game's update loop.
                Plugin.L.LogWarning($"Season Review update failed: {e.Message}");
                _job = Job.None;
            }
        }

        private void ParseHotkeys()
        {
            var text = Plugin.HotkeyText.Value;
            if (text == _parsedFrom) return;
            _parsedFrom = text;
            if (!Hotkey.TryParse(text, out _hotkey))
            {
                Plugin.L.LogWarning($"Invalid hotkey '{text}', falling back to Ctrl+F11.");
                Hotkey.TryParse("Ctrl+F11", out _hotkey);
            }
            _probeHotkey = null;
            if (Plugin.ProbeHotkey.Value && !_hotkey.Disabled && !_hotkey.Shift && Hotkey.TryParse("Shift+" + _hotkey, out var probe))
                _probeHotkey = probe;
            Plugin.L.LogInfo($"Hotkey: {_hotkey}" + (_probeHotkey != null ? $", discovery probe: {_probeHotkey}" : ""));
        }

        // ── In-game panel ──────────────────────────────────────────────────

        /// <summary>
        /// The panel asks for a fresh read of the loaded career. It waits until the reader is idle
        /// and no report wants it (see <see cref="ReaderTurns"/>); the result, or a message such
        /// as "no career loaded", goes to <paramref name="show"/>. Nothing is written.
        /// </summary>
        public void RequestPanelRead(Action<PanelModel> show, bool userWaiting = true)
        {
            AbandonPanel();
            _panelShow = show;
            _panelUserWaiting = userWaiting;
            _turns.RequestPanel();
        }

        /// <summary>recap-pre-v1: a quiet pre-read is still waiting or running: the panel takes it over (no new read).</summary>
        public bool PanelReadPending => _panelShow != null && (_turns.PanelWaiting || _panelRead?.InFlight == true);

        public void WaitOnPanelRead(Action<PanelModel> show)
        {
            _panelShow = show;
            _panelUserWaiting = true;
        }

        /// <summary>recap-pre-v1: a career is loaded (the game's binding tree is there).</summary>
        internal static bool CareerLoaded()
        {
            try { return GameReader.TryGetBindings() != null; } catch (Exception) { return false; }
        }

        /// <summary>rcx-career-v1b: which save is loaded = FM's game (save) name + our club name; null while either is unknown.
        /// (v1 used the game object pointer: PC m9 showed it changes during a load and at kick-off within one save.)</summary>
        /// <summary>rcx-career-v1d: FM's day now, from the lasting day subscription (rebound when a save is loaded); null when unknown.</summary>
        internal DateTime? FmDayNow()
        {
            try
            {
                var b = GameReader.TryGetBindings();
                if (b == null) return null;
                return GameText.TryParseGameDate(GameReader.KeepDay(b, _owner) ?? GameReader.Peek(b, "CurrentGameDate"), out var day) ? day : (DateTime?)null;
            }
            catch (Exception) { return null; }
        }

        internal static string CareerStamp(out string game)
        {
            game = null;
            try
            {
                var b = GameReader.TryGetBindings();
                if (b == null) return null;
                game = GameReader.Peek(b, "GameName");
                string club = GameReader.Peek(b, SeasonSpec.Team + ".Name");
                if (string.IsNullOrWhiteSpace(game)) return null;
                if (!string.IsNullOrWhiteSpace(club)) return game + "|" + club;
                // No club yet: a dated career still counts. Only peek, never bind a new day subscription.
                if (!GameText.TryParseGameDate(GameReader.Peek(b, "CurrentGameDate"), out _)) game = null;
                return null;
            }
            catch (Exception) { return null; }
        }

        /// <summary>The panel was closed: cancel its own work and leave report requests alone.</summary>
        public void CancelPanelRead()
        {
            _turns.CancelPanel();
            AbandonPanel();
            _panelShow = null;
            _panelUserWaiting = false;
        }

        private void AbandonPanel()
        {
            if (_panelRead == null) return;
            if (_panelRead.ReadingGame && _job == Job.None) _reader.Cancel();
            _panelRead.Abandon();
            _panelRead = null;
        }

        // v5.19 (GitHub #25): while Yagobi is open and still has no data, say once a minute what holds the first read
        // back, so a "세이브를 기다리고 있어요" report's log shows the cause (every way here returned silently before).
        private DateTime _whyNoDataAt = DateTime.UtcNow.AddSeconds(45);
        private int _liveCancels;
        private void NoteWhyNoData()
        {
            try
            {
                var now = DateTime.UtcNow;
                if (now < _whyNoDataAt || !LiveServer.Running || !LiveHub.ClientActive || !LiveHub.NoDataYet) return;
                _whyNoDataAt = now.AddSeconds(60);
                var bindings = GameReader.TryGetBindings();
                string why = bindings == null ? "no game data (no career loaded yet?)"
                    : InMatch(bindings) ? "match on"
                    : GameReader.Peek(bindings, "GameProcessing") == "True" ? "game processing"
                    : _reader.Busy ? "reader busy (" + _job + (_panelRead?.InFlight == true ? ", panel read" : "") + ")"
                    : _preparingReport != null ? "building the data"
                    : "idle, next try in a few seconds";
                Plugin.L.LogInfo("Yagobi has no data yet: " + why + (_liveCancels > 0 ? "; reads cut short by the game: " + _liveCancels : "")
                    + "; club '" + (bindings == null ? "-" : GameReader.Peek(bindings, SeasonSpec.Team + ".Name") ?? "-") + "'");
            }
            catch (Exception e) { Plugin.L.LogInfo("Yagobi has no data yet (check failed: " + e.Message + ")"); }
        }

        /// <summary>recap-loadline-v1: what the panel's read is doing now, for the line under '불러오는 중'.
        /// wait = queued behind another read, header/season = reading the game, build = making the review, busy = game busy.</summary>
        internal string PanelStage(out int answered, out int requested)
        {
            answered = requested = 0;
            if (_panelShow == null) return null;
            if (GameBusy()) return "busy";
            // recap-wait-v1: say what the turn waits for: a match read (never cut) or a background read being stopped
            if (_panelRead == null && _reader.Busy) return _job is Job.LiveMatch or Job.LiveProbe or Job.LiveTick or Job.LiveFlags or Job.VizHt
                or Job.WhistleResult or Job.LastFixture ? "wait.match" : PanelMayCut(_job) ? "wait.cut" : "wait";
            if (_panelRead == null || !_panelRead.InFlight) return _panelRead == null ? "wait" : _panelRead.Step;
            if (_panelRead.ReadingGame) { answered = _reader.Answered; requested = _reader.Requested; }
            return _panelRead.Step;
        }

        private static bool PanelMayCut(Job job) => job is Job.LiveHeader or Job.LiveRefresh or Job.LiveStats
            or Job.LiveTactic or Job.LivePreview or Job.CompScorers or Job.CupBracket or Job.LivePast or Job.ScoutDeep or Job.ScoutWorld or Job.PiProbe or Job.LabProbe
            or Job.LabChunk or Job.StatTypes or Job.VizFm;

        internal bool GameBusy()
        {
            var now = DateTime.UtcNow;
            if (now < _nextBusyPeek) return _busyInGame;
            _nextBusyPeek = now.AddMilliseconds(350);
            var bindings = GameReader.TryGetBindings();
            if (bindings != null && MatchByRead)
            {
                _background.Sample(Environment.TickCount64, 0, false);
                return _busyInGame = true;
            }
            long game = GameReader.ReadBusyState(bindings, out bool processing, out bool match);
            _background.Sample(Environment.TickCount64, game, processing || match);
            if (processing) _processingSeen = true;
            return _busyInGame = processing || match;
        }

        private void DeferActiveRead()
        {
            if (_job is Job.LabProbe or Job.LabChunk) { CancelLab(false); return; }
            if (_panelRead?.ReadingGame == true && _job == Job.None)
            {
                AbandonPanel();
                if (_panelShow != null) _turns.RequestPanel();
                return;
            }
            if (_job == Job.None) return;
            if (_job == Job.PiProbe)
            {
                PiProbe.Cancel(_piRead);
                Plugin.L.LogInfo($"Yagobi ef-pi: cancelled read={_piRead?.Index + 1}/{PiProbe.Parts} wallMs={_piRead?.Clock.ElapsedMilliseconds}");
                _piRead = null;
            }
            if (_job == Job.ScoutDeep) ScoutDeep.Fail("busy");
            if (_job == Job.ScoutWorld) ScoutWorld.Paused(LiveMatch.LiveNow ? "match" : "busy");
            if (_job == Job.DayRefresh) DayMiss("read interrupted");
            if (_job is Job.LiveHeader or Job.LiveRefresh) _liveCancels++;
            if (_job == Job.LivePast) PastRecords.Cancelled();
            if (_job == Job.StatTypes) StatTypeProbe.Cancelled();   // stat-types-v1
            // 5.24.6 (idle QA: records, packs and the diary a match late): a last-fixture retry cut short because the game got busy
            // (the days after a match) used up a try without a word, so all 6 could go before FM was free. It no longer counts.
            if (_job == Job.LastFixture && _lastTries > 0 && _lastCancels < 30)
            {
                _lastTries--; _lastCancels++; _nextLastRead = DateTime.UtcNow.AddSeconds(10);
                if (_lastCancels == 1) Plugin.L.LogInfo("Yagobi last match retry: cut short by the game, tried again when it is free (" + _lastTried + ")");
            }
            _efCost = null;
            if (_job is Job.HotkeyHeader or Job.HotkeyReport) _turns.DeferReport();
            else if (_job != Job.PopupHeader) _lastCheck = null;
            _job = Job.None;
            _bindings = null;
            _reader.Cancel();
        }

        public bool HasCompletedPanel => _completedPanel != null;

        public PanelModel TakeCompletedPanel()
        {
            var now = DateTime.UtcNow;
            if (_completedPanel is not { } pending || now < _nextPanelCheck) return null;
            var bindings = GameReader.TryGetBindings();
            if (bindings == null || BusyInGame(bindings))
            {
                _popupVerifiedUntil = DateTime.MinValue;
                _nextPanelCheck = now.AddSeconds(1);
                return null;
            }
            if (now < _popupVerifiedUntil) return pending.Model;
            // Cached screen values can still belong to the previous day or save. Bind the
            // current identity again before presenting the completed report.
            if (!_reader.Busy && _reader.Start(bindings, _owner, SeasonEnd.BuildIdentityCheck(), header => OnPopupHeader(header, pending)))
            {
                _job = Job.PopupHeader;
                _bindings = bindings;
            }
            _nextPanelCheck = now.AddSeconds(1);
            return null;
        }

        private void OnPopupHeader(GameRecord header, CompletedPanel pending)
        {
            _job = Job.None;
            _bindings = null;
            if (!ReferenceEquals(_completedPanel, pending)) return;
            if (SeasonEnd.KeyOf(header) == pending.Key && GameText.TryParseGameDate(header.Get("CurrentGameDate"), out var date) &&
                SeasonEnd.HasReachedFinalReviewDate(pending.Season, date))
            {
                _popupVerifiedUntil = DateTime.UtcNow.AddSeconds(2);
                _nextPanelCheck = DateTime.MinValue;
                return;
            }
            _nextPanelCheck = DateTime.UtcNow.AddSeconds(RetrySeconds);
            Plugin.L.LogInfo("Season review popup waiting: loaded date or season does not yet match the final review.");
        }

        public void ConfirmCompletedPanel(PanelModel model)
        {
            if (_completedPanel is not { } pending || !ReferenceEquals(model, pending.Model)) return;
            _completedPanel = null;
            if (pending.Prepared) _shownPreparation = pending;
            try
            {
                Popups.Confirm(pending.Key, pending.GameDate);
            }
            catch (Exception e) { Plugin.L.LogWarning($"Could not remember the season review popup: {e.Message}"); }
            RecapFun.Shown();
            Plugin.L.LogInfo("Season review popup shown.");
        }

        public PanelModel TakePanelRefresh(PanelModel displayed)
        {
            if (_panelRefresh is not { } refresh) return null;
            _panelRefresh = null;
            return ReferenceEquals(displayed, refresh.Before) ? refresh.After : null;
        }

        private void StartPanelRead()
        {
            var show = _panelShow;
            if (show == null) return;
            try
            {
                var bindings = GameReader.TryGetBindings();
                var panelFolder = Plugin.ReportFolder();
                LeagueSnapshot.Root = panelFolder;
                _panelRead = new PanelRead(
                    (spec, done) => bindings != null && _reader.Start(bindings, _owner, spec, done),
                    Plugin.LoadStrings, Money, Plugin.Version, model => (_panelShow ?? show)(model), message => Plugin.L.LogWarning(message),
                    prepareDetails: (data, cancellation) => ReadDetails(data, panelFolder, cancellation), knownMoney: KnownMoney);
                CheckMoneyCache();
                _panelRead.Start();
            }
            catch (Exception e)
            {
                // Never let the panel disturb the report path that shares this update.
                Plugin.L.LogWarning($"Panel read could not start: {e.Message}");
            }
        }

        // ── Season-end watch ───────────────────────────────────────────────

        /// <summary>
        /// Checks the date and career first. Only the preparation day or dates eligible
        /// for a new final review get a fixture read.
        /// </summary>
        private void WatchSeason()
        {
            var now = DateTime.UtcNow;
            if (now < _nextPeek) return;
            _nextPeek = now.AddSeconds(_preparedPopup != null ? PreparedPeekSeconds : PeekSeconds);

            var bindings = GameReader.TryGetBindings();
            if (bindings == null) { _lastCheck = null; return; }

            if (InMatch(bindings))
            {
                _lastCheck = null; // A result can arrive on the same game day as the previous check.
                if (_preparedPopup != null) _nextFallbackCheck = DateTime.MinValue;
                return;
            }
            if (GameReader.Peek(bindings, "GameProcessing") == "True")
            {
                if (_preparedPopup != null) _nextFallbackCheck = DateTime.MinValue;
                return;
            }

            var date = GameReader.Peek(bindings, "CurrentGameDate");
            var season = GameReader.Peek(bindings, SeasonSpec.Division + ".SeasonName");
            bool hasDate = GameText.TryParseGameDate(date, out var today);
            bool armed = _preparedPopup is { } prepared &&
                (!hasDate || (today.Date >= prepared.Date && today.Date <= prepared.Date.AddDays(1)));
            if (!armed) _nextPeek = now.AddSeconds(PeekSeconds);
            double fallbackSeconds = armed ? PreparedFallbackSeconds : FallbackCheckSeconds;
            bool clockRewound = hasDate && date != _lastObservedDate &&
                GameText.TryParseGameDate(_lastObservedDate, out var previousDay) && today.Date < previousDay.Date;
            _lastObservedDate = date;
            var earliest = SeasonEnd.FinalReviewDate(SeasonDataBuilder.Text(season));
            bool fallback = !hasDate || (earliest.HasValue && today.Date < earliest.Value);
            bool farBeforeReview = fallback && hasDate && earliest.Value - today.Date > TimeSpan.FromDays(7);

            bool canPrepare = hasDate && Plugin.PanelEnabled.Value && Plugin.AutoOpenPanel.Value &&
                _preparedPopup == null && SeasonEnd.IsReviewPreparationDay(SeasonDataBuilder.Text(season), today);
            if (armed && fallback && !clockRewound && now < _nextFallbackCheck) return;
            var stamp = (Date: date, Career: GameReader.Peek(bindings, "GameName"),
                Club: GameReader.Peek(bindings, SeasonSpec.Team + ".Name"), Season: season);
            // A direct reload of an earlier save can keep both the binding tree and the career name.
            if (clockRewound && _lastCheck is { } old && old.Career != null &&
                SeasonEnd.CareerName(old.Career) == SeasonEnd.CareerName(stamp.Career))
                CareerRewind++;
            bool sameDay = _lastCheck == stamp && now < _nextSameDayCheck;
            if (fallback)
            {
                bool sameClub = _lastCheck is { } last && last.Career == stamp.Career &&
                    last.Club == stamp.Club && last.Season == stamp.Season;
                if (!clockRewound && sameClub && !(canPrepare && !sameDay) && now < _nextFallbackCheck) return;
                _nextFallbackCheck = now.AddSeconds(farBeforeReview ? 60 : fallbackSeconds);
            }
            else if (sameDay) return;

            // A prepared popup has already passed a full read. Use the lighter fixture check
            // directly on the due date. It still verifies the date and career from bound values.
            bool quickCheck = armed && hasDate && earliest is DateTime due && today.Date >= due;
            var query = quickCheck ? SeasonEnd.BuildCheck() : SeasonEnd.BuildIdentityCheck();
            if (_reader.Start(bindings, _owner, query, quickCheck ? OnSeasonCheck : OnSeasonHeader))
            {
                _lastCheck = stamp;
                _nextSameDayCheck = DateTime.MaxValue;
                _bindings = bindings;
                _job = quickCheck ? Job.SeasonCheck : Job.SeasonHeader;
            }
        }

        private static bool InMatch(SI.Bindable.Bindings bindings) =>
            GameReader.Peek(bindings, "IsDuringMatch") == "True" || GameReader.Peek(bindings, "IsViewingMatch") == "True" || MatchByRead;

        // v5.13.1: the peek above only sees values the game's own screen happens to have bound; in the real game it
        // stayed empty during a match. So the match state is also ASKED for (a four-value read every few seconds
        // while a dashboard is open) and remembered here for a minute.
        /// <summary>ft-leave-v2: last time FM said it is neither during nor viewing a match (the user left the match screens).</summary>
        internal static DateTime MatchScreenOffAt;
        private static bool _matchByRead;
        private static DateTime _matchByReadAt;
        private static string _matchStateLogged;
        private static int _matchOffs;
        private static bool MatchByRead => _matchByRead && DateTime.UtcNow - _matchByReadAt < TimeSpan.FromSeconds(60);

        private static void NoteMatchState(GameRecord r, string source)
        {
            try
            {
                string during = r.Get("IsDuringMatch"), viewing = r.Get("IsViewingMatch");
                string next = r.FirstItem(SeasonSpec.MatchNext)?.Get("IsLiveMatch") ?? r.Get(SeasonSpec.Team + ".NextFixture.IsLiveMatch");
                string last = r.FirstItem(SeasonSpec.MatchLast)?.Get("IsLiveMatch") ?? r.Get(SeasonSpec.Team + ".LastFixture.IsLiveMatch");
                bool on = during == "True" || viewing == "True" || next == "True" || last == "True";
                if (during == "False" && viewing == "False") MatchScreenOffAt = DateTime.UtcNow;   // ft-leave-v2
                _matchByRead = on;
                _matchByReadAt = DateTime.UtcNow;
                // Twice in a row "no match": it ended. Take the live block away at once (it used to linger for two minutes).
                if (on) _matchOffs = 0;
                else if (++_matchOffs == 2) { LiveMatch.Forget(); LiveHub.ClearMatch(); Plugin.L.LogInfo("Yagobi match ended: live block cleared (" + source + ")"); }
                // v5.17.4 (GitHub #5): every value came back as the game object itself: the names asked for were lost on
                // the way (an old BepInEx). Nothing can be read; say so once instead of "waiting for a save" forever.
                if (during != null && during.StartsWith("FM.UI.", StringComparison.Ordinal) && LiveHub.Problem == null)
                {
                    LiveHub.Problem = "paths|" + during;
                    Plugin.L.LogError("Yagobi: the game answers every value with '" + during + "': the value names are lost on the way, so nothing can be read. "
                        + "This happens with old BepInEx builds; run Install_FM27 again (it updates BepInEx to be.793).");
                }
                string state = $"during={during ?? "-"} viewing={viewing ?? "-"} nextLive={next ?? "-"} lastLive={last ?? "-"}";
                if (state != _matchStateLogged) Plugin.L.LogInfo($"Yagobi match state ({source}): {_matchStateLogged = state}");
            }
            catch (Exception) { }
        }

        private DateTime _nextMatchProbe;
        private bool TryMatchProbe()
        {
            try
            {
                var bindings = GameReader.TryGetBindings();
                if (bindings == null || GameReader.Peek(bindings, "GameProcessing") == "True") return false;
                if (!_reader.Start(bindings, _owner, SeasonSpec.BuildMatchProbe(), OnMatchProbe)) return false;
                _bindings = bindings;
                _job = Job.LiveProbe;
                return true;
            }
            catch (Exception) { return false; }
        }

        private void OnMatchProbe(GameRecord raw)
        {
            _job = Job.None;
            _bindings = null;
            // v5.19 (GitHub #25): the next probe counts from the end of this one. On a PC where a probe takes longer than the
            // 6 s gap (a low frame rate: the reader's waits are counted in frames), probes ran back to back and the season
            // read never got its turn, so Yagobi stayed on "세이브를 기다리고 있어요". Before the first data, probe less often.
            _nextMatchProbe = DateTime.UtcNow.AddSeconds(LiveHub.NoDataYet ? 15 : 6);
            NoteMatchState(raw, "probe");
            if (MatchByRead) _nextMatchRead = DateTime.MinValue; // a match just started: read it now
        }

        private static bool BusyInGame(SI.Bindable.Bindings bindings) =>
            GameReader.Peek(bindings, "GameProcessing") == "True" || InMatch(bindings);

        private void OnSeasonHeader(GameRecord header)
        {
            _job = Job.None;
            var bindings = _bindings;
            _bindings = null;
            var season = SeasonDataBuilder.Text(header.Get(SeasonSpec.Division + ".SeasonName"));
            if (!GameText.TryParseGameDate(header.Get("CurrentGameDate"), out var date) ||
                SeasonEnd.FinalReviewDate(season) == null ||
                SeasonDataBuilder.Text(header.Get(SeasonSpec.Team + ".Name")) == null ||
                SeasonDataBuilder.Text(header.Get(SeasonSpec.Division + ".Name")) == null)
            {
                RetrySeason("waiting for a readable game date, club, division and season");
                return;
            }
            string key = SeasonEnd.KeyOf(header);
            RecordLeaguePosition(header, season, date);
            _headerDay = date.Date;   // mid-day-v1
            ObserveMidSeason(key, season, date);
            ObservePopupDate(key, season, date);
            if (SeasonEnd.HasReachedFinalReviewDate(season, date))
            {
                if (!NeedsAutomaticReview(key)) return;
            }
            else if (!ShouldPrepare(key, season, date))
            {
                TryAchievementCheck(bindings, key, season, date);
                return;
            }
            if (bindings != null && _reader.Start(bindings, _owner, SeasonEnd.BuildCheck(), OnSeasonCheck))
            {
                _bindings = bindings;
                _job = Job.SeasonCheck;
            }
            else RetrySeason("waiting for the fixture data reader");
        }

        /// <summary>
        /// Keeps the club's league position of each game day for the season chart. The identity
        /// check reads it anyway, so this costs no extra game read; the file only changes when
        /// the day or the position does. Never throws.
        /// </summary>
        private void RecordLeaguePosition(GameRecord header, string season, DateTime date)
        {
            try
            {
                if (SeasonDataBuilder.Int(header.Get(SeasonSpec.Team + ".LeaguePosition")) is not int position || position <= 0) return;
                string start = SeasonDataBuilder.Text(header.Get("GameStartDate"));
                string career = CareerLinks.GroupOf(Plugin.ReportFolder(), SeasonEnd.CareerName(SeasonDataBuilder.Text(header.Get("GameName"))), start);
                string club = SeasonDataBuilder.Text(header.Get(SeasonSpec.Team + ".Name"));
                string stamp = string.Join("|", career ?? "-", start ?? "-", club ?? "-", season ?? "-",
                    date.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture),
                    position.ToString(System.Globalization.CultureInfo.InvariantCulture));
                if (stamp == _lastPositionRecord) return;
                _lastPositionRecord = stamp;
                SeasonHistory.RecordPosition(Plugin.ReportFolder(), career, start, club, season, date, position,
                    message => Plugin.L.LogWarning(message));
            }
            catch (Exception e) { Plugin.L.LogWarning($"Could not record the league position: {e.Message}"); }
        }

        /// <summary>
        /// At the season's midpoint (1 January for "2026/27", 1 July for "2026") the panel opens
        /// once with the interim review, like the final one does on June 1. Remembered per
        /// career, club and season in the popup history. Never throws.
        /// </summary>
        private void ObserveMidSeason(string key, string season, DateTime date)
        {
            try
            {
                if (!Plugin.PanelEnabled.Value || !Plugin.MidSeasonPopup.Value || _midSeasonDue) return;
                if (SeasonDataBuilder.SeasonStart(season) is not DateTime start) return;
                var middle = start.AddMonths(6);
                // mid-recap-v1 (jacob 12-23 "겨울 이적시장 시작전 … 알려주는건어때"): a few days before the window, not on its first day.
                if (date.Date < middle.AddDays(-MidRecap.Lead) || date.Date >= middle.AddDays(MidSeasonDays)) return;
                _midSeasonWindow = MidRecap.WindowOpen(season);
                string midKey = key + "|midseason";
                if (_midSeasonKey == midKey || Popups.Contains(midKey)) return;
                _midSeasonKey = midKey;
                _midSeasonDate = date.Date;
                _midSeasonDue = true;
                Plugin.L.LogInfo("Mid-season review due: the panel opens with the interim review.");
            }
            catch (Exception e) { Plugin.L.LogWarning($"Mid-season check failed: {e.Message}"); }
        }

        private DateTime? _midSeasonWindow;
        /// <summary>Days until the January window for the notice, or null when this league's opening day is not known.</summary>
        internal int? MidSeasonWindowDays => _midSeasonWindow is DateTime open && _headerDay != default ? (open - _headerDay.Date).Days : null;
        /// <summary>One line about our own club from the last quiet read of this very save, or null.</summary>
        internal string MidSeasonLine
        {
            get
            {
                try
                {
                    var d = LiveHub.LastSeasonData;
                    return d?.Club != null && _midSeasonKey != null && ("|" + _midSeasonKey + "|").Contains("|" + d.Club + "|")
                        ? MidRecap.NoticeLine(d, _headerDay) : null;
                }
                catch (Exception) { return null; }
            }
        }

        /// <summary>True once, when the mid-season review should open now.</summary>
        public bool TakeMidSeasonPopup()
        {
            if (!_midSeasonDue || _completedPanel != null) return false;
            // mid-day-v1 (jacob 12-06 '1월1일 중간결산은 안나오게'): never on our match day; it opens on the next day without a match
            if (_headerDay != default && LiveHub.IsMatchDay(_headerDay)) { if (!_midDayNoted) { _midDayNoted = true; Plugin.L.LogInfo("Mid-season review waits: today is a match day."); } return false; }
            _midSeasonDue = false;
            try { Popups.Confirm(_midSeasonKey, _midSeasonDate); }
            catch (Exception e) { Plugin.L.LogWarning($"Could not remember the mid-season review: {e.Message}"); }
            return true;
        }

        // ── Achievement notices ────────────────────────────────────────────

        /// <summary>
        /// During the season, every AchievementCheckDays game days (and once after loading), reads
        /// the season in the background like the hotkey review does, only to find achievements
        /// earned since the last notice. Nothing is written except the notice list. Never throws.
        /// </summary>
        private void TryAchievementCheck(SI.Bindable.Bindings bindings, string key, string season, DateTime date)
        {
            try
            {
                if (bindings == null || !Plugin.PanelEnabled.Value || !Plugin.AchievementToasts.Value) return;
                int days = Plugin.AchievementCheckDays.Value;
                if (days <= 0) return;
                if (SeasonDataBuilder.SeasonStart(season) is not DateTime start || date.Date < start.AddDays(14)) return;
                if (_achievementKey == key && _lastAchievementCheck is DateTime last &&
                    date.Date >= last && (date.Date - last).TotalDays < days) return;
                _achievementKey = key;
                _lastAchievementCheck = date.Date;
                _bindings = bindings;
                StartFullRead(season, Job.AchievementCheck);
            }
            catch (Exception e) { Plugin.L.LogWarning($"Achievement check failed: {e.Message}"); }
        }

        /// <summary>
        /// Queues a notice for achievements not announced before in this career, club and season
        /// (or reached at a higher tier). Before the season ends only achievements that cannot be
        /// lost again are announced. Never throws.
        /// </summary>
        private void QueueAchievementToast(string key, SeasonData data, ReportDocument document, Strings strings)
        {
            try
            {
                if (!Plugin.PanelEnabled.Value || !Plugin.AchievementToasts.Value || key == null || data.ArchiveMode) return;
                var shelf = document.Sections.SelectMany(s => s.Blocks).OfType<AchievementShelf>().FirstOrDefault();
                if (shelf == null || shelf.Badges.Count == 0) return;
                _notices ??= new AchievementNotices(Plugin.AchievementStatePath());
                var fresh = shelf.Badges
                    .Where(b => data.SeasonComplete || ReportBuilder.InSeasonBadges.Contains(b.Id))
                    .Where(b => _notices.IsNew(key, b.Id, (int)b.Tier))
                    .ToList();
                if (fresh.Count == 0) return;
                foreach (var badge in fresh) _notices.Remember(key, badge.Id, (int)badge.Tier);
                _notices.Save(message => Plugin.L.LogWarning(message));
                var goals = data.PastSeasons.FirstOrDefault()?.Challenges;
                string Named(Badge b) => goals != null && goals.Any(c => c.Id == b.Id && (int)b.Tier >= c.Tier)
                    ? b.Name + " · " + strings.Get("challenge.toast") : b.Name;
                var shown = fresh.Take(3).Select(b => new ToastBadge(Named(b), b.Detail, b.Tier, shelf.TierLabel(b.Tier))).ToList();
                var toast = new AchievementToast(
                    fresh.Count == 1 ? strings.Get("toast.title") : strings.Format("toast.title.many", ("count", fresh.Count.ToString())),
                    fresh.Count > 3 ? strings.Format("toast.more", ("count", (fresh.Count - 3).ToString())) : null,
                    strings.Format("toast.hint", ("key", Plugin.PanelHotkeyText.Value)),
                    shown);
                // A notice still waiting is merged, so nothing is lost when two checks finish close together.
                if (_toast is { } waiting)
                    toast = toast with
                    {
                        Badges = waiting.Badges.Concat(shown).Take(3).ToList(),
                        Title = strings.Format("toast.title.many", ("count", (waiting.Count + fresh.Count).ToString())),
                        Count = waiting.Count + fresh.Count,
                        More = waiting.Count + fresh.Count > 3 ? strings.Format("toast.more", ("count", (waiting.Count + fresh.Count - 3).ToString())) : null,
                    };
                else toast = toast with { Count = fresh.Count };
                _toast = toast;
                Plugin.L.LogInfo($"Achievements earned: {string.Join(", ", fresh.Select(b => b.Name))}");
            }
            catch (Exception e) { Plugin.L.LogWarning($"Could not prepare the achievement notice: {e.Message}"); }
        }

        /// <summary>The waiting achievement notice, once.</summary>
        public AchievementToast TakeAchievementToast()
        {
            var toast = _toast;
            _toast = null;
            return toast;
        }

        public bool HasAchievementToast => _toast != null;

        /// <summary>
        /// AI edition: once per season, after the final review is saved, asks the person's AI tool
        /// (if one is installed and the setting allows it), keeps the answer and writes the page
        /// again with it. Runs on the report's background task; any failure leaves the ordinary report.
        /// </summary>
        private static void TryAiAtSeasonEnd(SeasonData data, ReportDocument document, Strings strings, string root, string reportFolder)
        {
            try
            {
                // An answer written for the final review already is kept; one written mid-season is replaced.
                if (Plugin.AiAtSeasonEnd == null || !Plugin.AiAtSeasonEnd.Value || AiEdition.LoadCached(document)?.Final == true) return;
                AiEdition.ExtraRequest = Plugin.AiExtraRequest?.Value;
                string engine = AiEngines.Pick(Plugin.AiEngine?.Value);
                if (engine == null) return;
                Plugin.L.LogInfo($"AI writing at season end: asking {engine}.");
                AiEngines.Ask(AiEdition.Prompt(document, strings), engine, Plugin.AiTimeoutSeconds?.Value ?? 300, AiEdition.CachePath(document), final: true, gameDate: document.GameDateText);
                var fresh = ReportBuilder.Build(data, strings, Money, Plugin.Version); // picks up the kept answer
                try { ReportFiles.AddSeasonMenu(fresh, root, reportFolder, strings.Get("season.menu")); } catch (Exception) { }
                fresh.Banner = document.Banner;
                ReportFiles.Write(reportFolder, ReportFiles.BaseName(data), HtmlRenderer.Render(fresh, interactive: true), MarkdownRenderer.Render(fresh));
                Plugin.L.LogInfo("AI writing at season end: page written again with the AI texts.");
            }
            catch (Exception e) { Plugin.L.LogWarning("AI writing at season end skipped: " + e.Message); }
        }

        // safe-keep-v1: the records of this season could not be written six times; asked again only after FM is started again.
        private string _recordsGaveUp;
        private int _recordMisses;
        private bool AlreadyReported(string key) => key != null && key == _recordsGaveUp || (_reported ??= new ReportedSeasons(Plugin.StatePath())).Contains(key);

        private bool NeedsPopup(string key) => Plugin.PanelEnabled.Value && Plugin.AutoOpenPanel.Value &&
            _completedPanel?.Key != key && !Popups.Contains(key);

        private void ObservePopupDate(string key, string season, DateTime date)
        {
            if (!Plugin.PanelEnabled.Value || !Plugin.AutoOpenPanel.Value || SeasonEnd.FinalReviewDate(season) is not DateTime due)
                return;
            if (date.Date < due)
            {
                if (_completedPanel?.Key == key) _completedPanel = null;
                if (_shownPreparation?.Key == key) _shownPreparation = null;
                if (_preparedPopup?.Key == key && _preparedPopup.Date != date.Date) _preparedPopup = null;
                // A cached June date can precede the actual day change in the save.
                if (_lastCheck is { } stamp && GameText.TryParseGameDate(stamp.Date, out var peek) && peek.Date >= due)
                    _nextSameDayCheck = DateTime.UtcNow.AddSeconds(PreparedFallbackSeconds);
            }
            try
            {
                if (Popups.Rearm(key, date.Date, due))
                {
                    _lastSkippedKey = null;
                    Plugin.L.LogInfo($"Season review popup rearmed: {date:yyyy-MM-dd}, due {due:yyyy-MM-dd}.");
                }
            }
            catch (IOException e) { Plugin.L.LogWarning($"Could not save the popup history: {e.Message}"); }
            catch (UnauthorizedAccessException e) { Plugin.L.LogWarning($"Could not save the popup history: {e.Message}"); }
        }

        private bool ShouldPrepare(string key, string season, DateTime? date) =>
            _preparedPopup?.Key != key && SeasonEnd.IsReviewPreparationDay(season, date) && NeedsPopup(key);

        private bool NeedsAutomaticReview(string key)
        {
            if (!AlreadyReported(key) || NeedsPopup(key)) return true;
            if (_lastSkippedKey != key)
            {
                _lastSkippedKey = key;
                Plugin.L.LogInfo("Season check: this season's report is already saved; no new automatic review needed.");
            }
            return false;
        }

        private void RetrySeason(string reason)
        {
            _nextSameDayCheck = DateTime.UtcNow.AddSeconds(RetrySeconds);
            if (reason == _lastLoggedStatus) return;
            _lastLoggedStatus = reason;
            Plugin.L.LogInfo($"Season check: {reason}; retrying on the same game day.");
        }

        private void OnSeasonCheck(GameRecord record)
        {
            _job = Job.None;
            var status = SeasonEnd.Evaluate(record);
            if (status.Incomplete || status.GameDate == null)
            {
                RetrySeason(status.GameDate == null ? "game date unavailable" : status.Reason);
                return;
            }
            ObservePopupDate(status.Key, status.Season, status.GameDate.Value);
            // Log a changed outcome once so remaining fixtures are distinguishable from a missing popup.
            if (status.Reason != _lastLoggedStatus)
            {
                _lastLoggedStatus = status.Reason;
                Plugin.L.LogInfo($"Season check: {status.Club ?? "-"} {status.Season ?? "-"}: {status.Reason}");
            }
            if (!status.ReadyForReview)
            {
                if (status.Ended && ShouldPrepare(status.Key, status.Season, status.GameDate))
                {
                    _seasonKey = status.Key;
                    StartFullRead(status.Season, Job.PreparePopup);
                    return;
                }
                // An instant result can arrive between peeks on the same date.
                if (!status.Ended && status.LeaguePlayed > 0 && status.LeagueRemaining <= 2)
                    _nextSameDayCheck = DateTime.UtcNow.AddSeconds(RetrySeconds);
                return;
            }

            if (!NeedsAutomaticReview(status.Key)) return;
            if (_preparedPopup is { } prepared)
            {
                _preparedPopup = null;
                if (prepared.Key == status.Key && prepared.Date.AddDays(1) == status.GameDate.Value.Date && NeedsPopup(status.Key))
                {
                    _completedPanel = new CompletedPanel(status.Key, status.Season, status.GameDate.Value, prepared.Model, Prepared: true);
                    _nextPanelCheck = DateTime.MinValue;
                    _popupVerifiedUntil = DateTime.UtcNow.AddSeconds(2);
                    Plugin.L.LogInfo("Season review popup ready from the previous day.");
                }
            }
            Plugin.L.LogInfo($"{status.Club}: the {status.Division} {status.Season} season is over. Preparing the season review...");
            _seasonKey = status.Key;
            StartFullRead(status.Season, Job.SeasonReport);
        }

        // ── Hotkey ─────────────────────────────────────────────────────────

        private DateTime _nextLiveCheck = DateTime.MinValue;

        /// <summary>Starts a live read when the dashboard wants one and the game is idle. Never throws.</summary>
        private const int LiveMatchSeconds = 10;
        private DateTime _nextMatchRead;

        /// <summary>Starts the small live-match read when a match is on (never between matches).</summary>
        private long _matchReadStart;
        private bool _currentOnly, _needFixtures, _eventTick;
        private DateTime _lastFixtureCheck;
        private int _matchReads;
        private bool TryLiveMatch()
        {
            try
            {
                _matchReadStart = System.Diagnostics.Stopwatch.GetTimestamp();
                var bindings = GameReader.TryGetBindings();
                if (bindings == null || !InMatch(bindings)) return false;
                _currentOnly = !_needFixtures && LiveMatch.CurrentViewReady && (DateTime.UtcNow - _lastFixtureCheck).TotalSeconds < 60;
                bool lpAsk = LiveMatch.WantLiveP();   // Fable U1: stamped only when the read starts
                if (!_reader.Start(bindings, _owner, SeasonSpec.BuildLiveMatch((MatchPerf.Table || !LiveMatch.LiveNow) && LiveHub.ClientActive, lpAsk, LiveMatch.WantCupScores && ReportPanel.InFmRecapWanted, _currentOnly), _onFull)) { if (lpAsk) LiveMatch.LivePNotSent(); return false; }
                if (!_currentOnly) { _needFixtures = false; _lastFixtureCheck = DateTime.UtcNow; }
                _bindings = bindings;
                _job = Job.LiveMatch;
                return true;
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning("Yagobi live table failed: " + e.Message);
                return false;
            }
        }

        private static IntPtr CurrentGamePointer(SI.Bindable.Bindings b)
        {
            try { return GameReader.FindTop(b, "game")?.Value?.Get()?.Pointer ?? IntPtr.Zero; }
            catch (Exception) { return IntPtr.Zero; }
        }

        private DateTime _nextLastRead;
        private string _lastTried;
        private int _lastTries, _lastCancels;
        private bool TryLastFixture()
        {
            try
            {
                var bindings = GameReader.TryGetBindings();
                if (bindings == null || BusyInGame(bindings) || GameBusy()) return false;
                if (!_reader.Start(bindings, _owner, SeasonSpec.BuildLastFixture(), OnLastFixture)) return false;
                _bindings = bindings;
                _job = Job.LastFixture;
                return true;
            }
            catch (Exception) { return false; }
        }

        private void OnLastFixture(GameRecord raw)
        {
            _job = Job.None;
            _bindings = null;
            try
            {
                string note = LiveMatch.Note, waiting = LiveMatch.LastWaiting;
                var f = LiveMatch.Fixture(raw, SeasonSpec.MatchLast);
                if (f != null) LiveMatch.NoteFullTimeCandidate(LiveMatch.DetailOf(f, SeasonDataBuilder.Text(raw.Get(SeasonSpec.Team + ".Name"))));
                Plugin.L.LogInfo("Yagobi last match retry #" + _lastTries + ": " + (f != null ? "both halves, reading the dashboard again" : "still one half") + " (" + LiveMatch.Note + ")");
                LiveMatch.Note = note;
                if (f != null && waiting != null) LiveHub.RequestRefresh();
            }
            catch (Exception e) { Plugin.L.LogWarning("Yagobi last match retry failed: " + e.Message); }
        }

        private DateTime _nextMatchTick, _tickStart;
        private DateTime _nextMatchFlags;
        private int _flagReads;

        private bool TryMatchFlags()
        {
            try
            {
                var bindings = GameReader.TryGetBindings();
                if (bindings == null) return false;
                if (!_reader.Start(bindings, _owner, SeasonSpec.BuildMatchFlags(), _onFlags)) return false;
                _bindings = bindings;
                _job = Job.LiveFlags;
                return true;
            }
            catch (Exception) { return false; }
        }

        private readonly GameReader _flagReader = new GameReader("Fm27SeasonRecapKRFlags");
        private readonly Il2CppSystem.Object _flagOwner = new Il2CppSystem.Object();
        private DateTime _nextSideFlags;
        private int _sideFlagReads;
        /// <summary>flags-side-v1: the match flags on the second reader, only while the full match read holds the first one.</summary>
        private bool TrySideFlags()
        {
            try
            {
                var bindings = GameReader.TryGetBindings();
                if (bindings == null) return false;
                // A single side reader owns one request at a time.
                _sideFlagsAt = Environment.TickCount;
                return _flagReader.Start(bindings, _flagOwner, SeasonSpec.BuildMatchFlags(), _onSideFlags);
            }
            catch (Exception) { return false; }
        }

        private void OnSideFlags(GameRecord raw)
        {
            if (++_sideFlagReads <= 5 || _sideFlagReads % 500 == 0)
                Plugin.L.LogInfo("Yagobi match flags beside the full read #" + _sideFlagReads + ": " + unchecked(Environment.TickCount - _sideFlagsAt) + " ms");
            PublishFlagsFrom(raw);
        }

        private void OnMatchFlags(GameRecord raw)
        {
            _job = Job.None;
            _bindings = null;
            PublishFlagsFrom(raw);
        }

        private void PublishFlagsFrom(GameRecord raw)
        {
            try
            {
                var v = raw.FirstItem(SeasonSpec.MatchFlags);
                if (v == null) return;
                try { MatchPerf.Scene(v.Get("IsInOverview"), v.Get("MatchHighlightVisibility"), v.Get("MatchIsInReplay")); } catch (Exception) { }
                // goal-now-v2 (jacob 12-12 22:50 KST '골 들어가자마자'): the flags read (every 200–500 ms) now carries the score; when it moves,
                // the one-second tick runs on the very next frame, so the page sees the goal within ~0.5 s instead of up to 1–2 s later
                try
                {
                    string home = v.Get("MatchHomeScore") ?? "", away = v.Get("MatchAwayScore") ?? "";
                    if ((home.Length != 0 || away.Length != 0) && (home != _flagHome || away != _flagAway))
                    {
                        if (_flagHome != null) { _eventTick = true; _nextMatchTick = DateTime.UtcNow; }
                        _flagHome = home; _flagAway = away;
                    }
                }
                catch (Exception) { }
                LiveHub.PublishFlags(v.Get("MatchTime"), v.Get("IsInOverview"), v.Get("MatchHighlightVisibility"), v.Get("MatchIsInReplay"),
                    v.Get("IsPlaying"), v.Get("MatchIsCommentaryOnly"), v.Get("MatchEventBannerVisibility"), v.Get("MatchCurrentTimeSlice"), v.Get("MatchMaximumTimeSlice"));
                if (LiveMatch.ObserveView(v) && !MatchPerf.Light && !MatchPerf.LightActive) _nextMatchTick = DateTime.UtcNow;
                if (++_flagReads == 1 || _flagReads % 1500 == 0) Plugin.L.LogInfo("Yagobi match flags #" + _flagReads + ": " + LiveHub.Flags);
            }
            catch (Exception e) { Plugin.L.LogWarning("Yagobi match flags failed: " + e.Message); }
        }
        private string _flagHome, _flagAway;
        private int _ticks;
        private double _tickMs;

        private System.Diagnostics.Stopwatch _efCost;
        private bool TryTacticTimeline(SI.Bindable.Bindings bindings)
        {
            try
            {
                var t = LiveMatch.DueTimeline(out int minute);
                if (t == null || TacWatch.On) return false; // do not sample a draft on FM's own tactics screen
                var wall = System.Diagnostics.Stopwatch.StartNew();
                var cost = System.Diagnostics.Stopwatch.StartNew();
                string way = t.Way;
                if (!_reader.Start(bindings, _owner, t.Build(), raw =>
                {
                    _job = Job.None;
                    _bindings = null;
                    _efCost = null;
                    int added = 0;
                    try { if (!TacWatch.On) added = LiveMatch.ApplyTimeline(t, raw, minute); }
                    catch (Exception e) { Plugin.L.LogWarning("Yagobi ef-tl failed: " + e.GetType().Name); }
                    finally
                    {
                        cost.Stop();
                        double ms = cost.Elapsed.TotalMilliseconds;
                        t.Timed(ms);
                        Plugin.L.LogInfo($"Yagobi ef-tl way={way} via={t.Via ?? "-"} min={minute} added={added} ms={ms:F3} wallMs={wall.Elapsed.TotalMilliseconds:F1}"
                            + (t.Stopped ? " STOP (>25 ms twice)" : ""));
                    }
                })) return false;
                t.Started(Environment.TickCount64);
                _bindings = bindings;
                _job = Job.LiveTick;
                _efCost = cost;
                cost.Stop();
                return true;
            }
            catch (Exception e) { Plugin.L.LogWarning("Yagobi ef-tl start failed: " + e.GetType().Name); return false; }
        }

        private bool TryMatchTick()
        {
            try
            {
                var bindings = GameReader.TryGetBindings();
                if (bindings == null) return false;
                if (TryTacticTimeline(bindings)) return true; // EF-3 replaces this tick, never a parallel reader
                bool tpAsk = LiveMatch.WantTickPlayers();
                if (!_reader.Start(bindings, _owner, SeasonSpec.BuildMatchTick(tpAsk, LiveMatch.TickCondNow, _eventTick), _onTick)) { if (tpAsk) LiveMatch.TickPNotSent(); return false; }
                _eventTick = false;
                _tickStart = DateTime.UtcNow;
                _bindings = bindings;
                _job = Job.LiveTick;
                return true;
            }
            catch (Exception) { return false; }
        }

        private void OnMatchTick(GameRecord raw)
        {
            _job = Job.None;
            _bindings = null;
            try
            {
                byte[] json = LiveMatch.TickBytes(raw);
                if (json != null) LiveHub.PublishTick(json);
                _tickMs += (DateTime.UtcNow - _tickStart).TotalMilliseconds;
                if (++_ticks % 300 == 1)
                {
                    var v = raw.FirstItem(SeasonSpec.MatchView);
                    Plugin.L.LogInfo($"Yagobi match tick #{_ticks}: average {_tickMs / Math.Max(1, _ticks == 1 ? 1 : 300):0} ms, {(json == null ? "no update" : "ok")}; clock={v?.Get("MatchTime")} score={v?.Get("MatchHomeScore")}-{v?.Get("MatchAwayScore")} overview={v?.Get("IsInOverview")} highlight={v?.Get("MatchHighlightVisibility")} replay={v?.Get("MatchIsInReplay")} stats={v?.Values.Count(x => x.Key.StartsWith("Stats.", StringComparison.Ordinal))}");
                    _tickMs = 0;
                }
            }
            catch (Exception e) { Plugin.L.LogWarning("Yagobi match tick failed: " + e.Message); }
        }

        private void OnLiveMatch(GameRecord raw)
        {
            _job = Job.None;
            _bindings = null;
            try
            {
                long ready = System.Diagnostics.Stopwatch.GetTimestamp();
                if (_currentOnly && !LiveMatch.CompleteCurrentView(raw))
                {
                    _needFixtures = true;
                    _nextMatchRead = DateTime.MinValue;
                    Plugin.L.LogInfo($"[match-step] incomplete current view, keeping snapshot and requesting fixtures. {_reader.MatchProfile(_matchReadStart, ready, 0, 0)}");
                    return;
                }
                NoteMatchState(raw, "live");
                LiveMatch.TimelineFlag ??= System.IO.Path.Combine(BepInEx.Paths.BepInExRootPath, "SeasonReview", "ef-tl.flag");
                byte[] json = LiveMatch.BuildBytes(raw);
                long built = System.Diagnostics.Stopwatch.GetTimestamp();
                if (json != null) LiveHub.PublishMatchBytes(json);
                long sent = System.Diagnostics.Stopwatch.GetTimestamp();
                try
                {
                    double elapsed = (sent - _matchReadStart) * 1000.0 / System.Diagnostics.Stopwatch.Frequency;
                    if (++_matchReads <= 3 || _matchReads % 60 == 0)
                        Plugin.L.LogInfo($"Yagobi match read #{_matchReads}: {elapsed:0} ms, {(json == null ? "nothing live" : json.Length + " bytes")}; {LiveMatch.Note2}; {LiveMatch.Note}");
                    if (_matchReads <= 5 || _matchReads % 10 == 0 || elapsed > 1000)
                        Plugin.L.LogInfo($"[match-step] #{_matchReads} currentOnly={_currentOnly} {_reader.MatchProfile(_matchReadStart, ready, built, sent)}");
                }
                catch (Exception) { }
                try { if (LiveMatch.Note != null && LiveMatch.Note != LiveMatch.NoteLogged) Plugin.L.LogInfo("Yagobi match read: " + (LiveMatch.NoteLogged = LiveMatch.Note)); } catch (Exception) { }
                if (LiveMatch.TableNote is { } table) { LiveMatch.TableNote = null; Plugin.L.LogInfo("[live-table] " + table); }
                if (_matchReads == 8 && MatchByRead) Probe.MatchTree(); // developer flag file only
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning("Yagobi live table read failed: " + e.Message);
            }
        }

        private DateTime _busySince = DateTime.UtcNow, _busyNoted = DateTime.MinValue;   // fm-day-v2
        private bool TryLiveRefresh()
        {
            try
            {
                var bindings = GameReader.TryGetBindings();
                if (bindings == null) return false;
                NoteGameEvents(bindings);
                if (BusyInGame(bindings) || GameBusy())
                {
                    if (!InMatch(bindings) && DateTime.UtcNow - _busySince > TimeSpan.FromMinutes(3) && DateTime.UtcNow - _busyNoted > TimeSpan.FromMinutes(3)) { _busyNoted = DateTime.UtcNow; Plugin.L.LogInfo("Yagobi refresh held " + (int)(DateTime.UtcNow - _busySince).TotalMinutes + " min: " + (GameReader.Peek(bindings, "GameProcessing") == "True" ? "game processing" : "reader busy")); }   // fm-day-v2
                    // For a problem report: why "지금 갱신" waits (once a minute at most).
                    if (LiveHub.RefreshPending && DateTime.UtcNow - _waitNoted > TimeSpan.FromSeconds(60))
                    {
                        _waitNoted = DateTime.UtcNow;
                        Plugin.L.LogInfo("Yagobi refresh waits: " + (InMatch(bindings) ? "match on" : GameReader.Peek(bindings, "GameProcessing") == "True" ? "game processing" : "reader busy"));
                    }
                    return false;
                }
                _busySince = DateTime.UtcNow;   // fm-day-v2: not held now
                // fm-day-v3: FM keeps CurrentGameDate fresh only while it is bound; the lasting subscription first, the old peek as a fallback
                DateTime? day = GameText.TryParseGameDate(GameReader.KeepDay(bindings, _owner) ?? GameReader.Peek(bindings, "CurrentGameDate"), out var parsed) ? parsed : null;
                // A new file on the same day otherwise waits for the 90 s refresh and two
                // partial misses. Use the existing idle turn, never the in-match reader.
                if (_dayMisses < 2 && !LiveHub.RefreshPending && day is DateTime fileDay &&
                    LiveHub.GameDate is DateTime previous && fileDay.Date == previous.Date &&
                    LiveHub.FileChanged(GameReader.DayFileName(bindings)))
                    return TryDayRefresh(bindings, false);
                if (!LiveHub.WantsRefresh(day) && !EnrichmentDue)
                {
                    // my-tac-v1: the tactic in use (전술 › 내 전술), read only, once per game day or when the window asks.
                    if (MyTactic.Wants(day, LiveHub.ClientActive))
                    {
                        MyTactic.Started(day);   // Fable 12-12: before Start, so a read that won't start doesn't hold the stats/past reads below
                        if (_reader.Start(bindings, _owner, MyTactic.Build(), OnLiveTactic))
                        {
                            _bindings = bindings;
                            _job = Job.LiveTactic;
                            return true;
                        }
                    }
                    // prv-fm-v1: the season preview's read (last season's table + media prediction), only when the window asks
                    if (SeasonPreview.Wants(LiveHub.ClientActive))
                    {
                        int pvYear = SeasonPreview.WantYear;
                        SeasonPreview.Started();
                        if (pvYear > 1900 && _reader.Start(bindings, _owner, SeasonPreview.Build(pvYear), raw => OnLivePreview(raw, pvYear)))
                        {
                            _bindings = bindings;
                            _job = Job.LivePreview;
                            return true;
                        }
                    }
                    // comp-scorers-v1: the scorers of the competition of our next match, the day before it and on the day
                    if (!LiveHub.NoDataYet && !LiveMatch.LiveNow && CompScorers.Wants(day, LiveHub.ClientActive) && _reader.Start(bindings, _owner, CompScorers.Next(), OnCompScorers))
                    {
                        _bindings = bindings;
                        _job = Job.CompScorers;
                        return true;
                    }
                    // cup-bracket-v1: the bracket of a cup, only while its tab is open in the 야고비 window
                    if (!LiveHub.NoDataYet && !LiveMatch.LiveNow && CupBracket.Wants(day, LiveHub.ClientActive) && _reader.Start(bindings, _owner, CupBracket.Next(), OnCupBracket))
                    {
                        _bindings = bindings;
                        _job = Job.CupBracket;
                        return true;
                    }
                    // EF-2: after the first report, while idle. At most one slice per existing refresh turn.
                    if (day.HasValue && !LiveHub.NoDataYet && !LiveMatch.LiveNow && TryPiProbe(bindings, day.Value)) return true;
                    // stat-types-v1: once per session, idle only, 20 league board headers a read until the 득점/도움 types are known
                    StatTypeProbe.Log ??= m => Plugin.L.LogInfo(m);   // stat-types-v2: also for NoteBoards
                    if (StatTypeProbe.Wants && day.HasValue && !LiveHub.NoDataYet && !LiveMatch.LiveNow && LiveHub.ClientActive)
                    {
                        var probe = StatTypeProbe.NextSpec();
                        if (probe != null)
                        {
                            if (!_reader.Start(bindings, _owner, probe, OnStatTypes)) { StatTypeProbe.Failed("start"); return false; }
                            _bindings = bindings;
                            _job = Job.StatTypes;
                            return true;
                        }
                    }
                    // Player stats and league leaders: their own lighter read, every week of game time.
                    if (!LiveHub.WantsStats(day))
                    {
                        // v5.20: otherwise one small read of the seasons before Yagobi, until every past year is in.
                        if (!LiveHub.ClientActive || !PastRecords.Wants) return false;
                        var past = PastRecords.NextSpec();
                        if (past == null) return false;
                        if (!_reader.Start(bindings, _owner, past, OnLivePast)) { PastRecords.Failed(); return false; }
                        _bindings = bindings;
                        _job = Job.LivePast;
                        return true;
                    }
                    bool leagueFixtures = LeagueForm.WantsFixtures;
                    if (!_reader.Start(bindings, _owner, SeasonSpec.BuildStats(leagueFixtures), OnLiveStats)) return false;
                    if (leagueFixtures) LeagueForm.FixturesStarted();
                    LiveHub.StatsStarted();
                    _bindings = bindings;
                    _job = Job.LiveStats;
                    return true;
                }
                if (!EnrichmentDue && _dayMisses < 2 && !LiveHub.RefreshPending && day is DateTime nowDay &&
                    LiveHub.GameDate is DateTime shown && nowDay.Date >= shown.Date)
                    return TryDayRefresh(bindings, false);
                if (!_reader.Start(bindings, _owner, SeasonSpec.BuildHeader(), OnLiveHeader)) return false;
                _longReadAt = Environment.TickCount64; _longReads++;   // enrich-calm-v1
                LiveHub.RefreshStarted();
                _bindings = bindings;
                _job = Job.LiveHeader;
                return true;
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning("Yagobi refresh failed: " + e.Message);
                return false;
            }
        }

        // Yagobi after a match or a busy stretch: the match screen was left (the result, the table and the
        // player stats are new), or the game stopped processing (news, a deal done): read again then,
        // not only when the day changes.
        private bool _matchSeen, _processingSeen;
        private DateTime _waitNoted, _nextClubLook, _noSeasonNoted;
        private string _clubSeen;
        private void NoteGameEvents(SI.Bindable.Bindings bindings)
        {
            try
            {
                bool match = InMatch(bindings);
                bool processing = GameReader.Peek(bindings, "GameProcessing") == "True";
                // v5.14: a save with several human managers: when the game hands over to another manager (another
                // club), read again at once instead of waiting for the day to change.
                if (!match && !processing && DateTime.UtcNow >= _nextClubLook)
                {
                    _nextClubLook = DateTime.UtcNow.AddSeconds(2);
                    var club = GameReader.Peek(bindings, SeasonSpec.Team + ".Name");
                    if (!string.IsNullOrEmpty(club))
                    {
                        if (_clubSeen != null && club != _clubSeen)
                        {
                            Plugin.L.LogInfo("Yagobi: the manager's club changed (another manager's turn); reading again.");
                            LiveHub.RequestRefresh();
                        }
                        _clubSeen = club;
                    }
                }
                if (match) _matchSeen = true;
                else if (_matchSeen)
                {
                    _matchSeen = false;
                    LiveHub.GameEvent(matchEnded: true);
                    Trail.Mark("yagobi: match over, reading again");
                }
                if (processing) _processingSeen = true;
                else if (_processingSeen)
                {
                    _processingSeen = false;
                    LiveHub.GameEvent(matchEnded: false);
                }
            }
            catch (Exception) { /* only a hint for the next read */ }
        }

        private void OnStatTypes(GameRecord raw)   // stat-types-v1
        {
            _job = Job.None;
            _bindings = null;
            try { if (StatTypeProbe.Take(raw)) LiveHub.RequestRefresh(); }
            catch (Exception e) { StatTypeProbe.Failed(e.Message); }
        }

        private void OnLivePast(GameRecord raw)
        {
            _job = Job.None;
            _bindings = null;
            try
            {
                string line = PastRecords.Take(raw, message => Plugin.L.LogWarning(message));
                if (line != null) Plugin.L.LogInfo("Yagobi " + line);
                LiveHub.PastChanged();
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning("Yagobi past read failed: " + e.Message);
            }
        }

        // dlg-v1: the last idle slot, also in 결산만. An open dashboard is never
        // required. A new game binding (including loading from the menu) rearms 60 s.
        private LeagueBase.Walk _lab;
        private IntPtr _labGame;
        private DateTime _labCheck, _labProbeUntil, _labSkipLogAt;

        private bool SameLabGame(SI.Bindable.Bindings b)
        {
            var game = b == null ? IntPtr.Zero : CurrentGamePointer(b);
            if (game == _labGame) return game != IntPtr.Zero;
            LiveServer.CurrentLeague = null;
            _labGame = game;
            _lab ??= new LeagueBase.Walk { Log = message => Plugin.L.LogInfo(message) };
            _lab.Unloaded();
            return false;
        }

        private void PublishLeagueContext(GameRecord raw, string folder)
        {
            LeagueSnapshot.Root = folder;
            try
            {
                SameLabGame(GameReader.TryGetBindings());
                LiveServer.CurrentLeague = _labGame == IntPtr.Zero ? null : new LiveServer.LeagueContext(
                    LeagueSnapshot.Career(raw.Get("GameName"), raw.Get("GameStartDate")),
                    SeasonDataBuilder.Date(raw.Get("CurrentGameDate")),
                    SeasonDataBuilder.Text(raw.Get(SeasonSpec.Division + ".Name")),
                    SeasonDataBuilder.Text(raw.Get(SeasonSpec.Division + ".SeasonName")));
            }
            catch (Exception) { LiveServer.CurrentLeague = null; }
        }

        private bool LabIdle(SI.Bindable.Bindings b) =>
            b != null && !LiveMatch.LiveNow && !ScoutWorld.Walking && !_turns.PanelWaiting &&
            !_flagReader.Busy && !_subWriter.Busy && !_continueWriter.Busy && !_inboxReader.Busy && !OfficeHost.Busy &&
            !GameBusy() && !BusyInGame(b);

        private void TryLeagueBase()
        {
            var now = DateTime.UtcNow;
            _labCheck = now.AddSeconds(1);
            if (LiveMatch.LiveNow || GameBusy() || ScoutWorld.Walking) return;
            var b = GameReader.TryGetBindings();
            if (!SameLabGame(b) || !_lab.Due || !LabIdle(b)) return;
            // dlg-want-v2 (PC 12-16: peeks gave no usable name): the career key comes from the last full read (CurrentLeague), peeks only as fallback.
            if (string.IsNullOrWhiteSpace(LeagueSnapshot.Root)) { try { LeagueSnapshot.Root = Plugin.ReportFolder(); } catch (Exception) { } }
            string labCareer = LiveServer.CurrentLeague?.Career ?? LeagueSnapshot.Career(GameReader.Peek(b, "GameName"), GameReader.Peek(b, "GameStartDate"));
            if (!LeagueSnapshot.Wanted(labCareer))
            {
                _labCheck = now.AddSeconds(15);
                if (now >= _labSkipLogAt) { _labSkipLogAt = now.AddMinutes(10); Plugin.L.LogInfo("LeagueBase skip: " + LeagueSnapshot.WantInfo(labCareer)); }
                return;
            }
            string day = GameReader.KeepDay(b, _owner) ?? GameReader.Peek(b, "CurrentGameDate");
            if (!_lab.WantsProbe(day, GameReader.Peek(b, "GameName"), GameReader.Peek(b, "GameStartDate"))) return;

            // Peek can be empty on a match screen. Ask FM for positive off-match
            // flags and bound save identity before *each* table or team chunk.
            var probe = SeasonSpec.BuildMatchProbe().Value("GameProcessing", "CurrentGameDate", "GameName", "GameStartDate",
                SeasonSpec.Division + ".Name", SeasonSpec.Division + ".SeasonName");
            if (!_reader.StartLeague(b, _owner, probe, OnLabProbe)) return;
            _bindings = b;
            _job = Job.LabProbe;
            _labProbeUntil = now.AddSeconds(ScoutWorld.ChunkTimeoutSeconds);
        }

        private void OnLabProbe(GameRecord raw)
        {
            if (_job != Job.LabProbe) return;
            _job = Job.None; _bindings = null;
            _labCheck = DateTime.UtcNow.AddSeconds(10);
            var b = GameReader.TryGetBindings();
            if (!SameLabGame(b) || !LabIdle(b) || raw == null ||
                raw.Get("IsDuringMatch") != "False" || raw.Get("IsViewingMatch") != "False" ||
                raw.Get(SeasonSpec.Team + ".NextFixture.IsLiveMatch") == "True" ||
                raw.Get(SeasonSpec.Team + ".LastFixture.IsLiveMatch") == "True" ||
                raw.Get("GameProcessing") == "True") return;
            PublishLeagueContext(raw, Plugin.ReportFolder());
            var spec = _lab.Next(raw.Get("CurrentGameDate"), raw.Get("GameName"), raw.Get("GameStartDate"));
            _labCheck = DateTime.UtcNow.AddSeconds(1);
            if (spec == null) return;
            if (!LabIdle(b) || !_reader.StartLeague(b, _owner, spec, OnLabChunk)) { _lab.Paused(); return; }
            _job = Job.LabChunk; _bindings = b;
            _lab.Started();
        }

        private void OnLabChunk(GameRecord raw)
        {
            if (_job != Job.LabChunk) return;
            _job = Job.None; _bindings = null;
            try
            {
                var b = GameReader.TryGetBindings();
                if (!SameLabGame(b)) return; // Unloaded already restored the full warm-up
                if (!LabIdle(b)) { _lab.Paused(); return; }
                if (raw == null || _lab.Overdue) { _lab.Failed(); return; }
                _lab.Done(raw);
            }
            catch (Exception e)
            {
                _lab.Failed();
                Plugin.L.LogWarning("LeagueBase chunk: " + e.Message);
            }
        }

        // Run before the shared reader ticks. A kick event takes priority even
        // when the ordinary match watcher is off, as in recap-only mode.
        private void CheckLabRead()
        {
            bool kick = KickWatch.Take();
            if (kick) _nextMatchProbe = DateTime.MinValue;
            if (kick || LiveMatch.LiveNow || ScoutWorld.Walking || !SameLabGame(GameReader.TryGetBindings()) || !LabIdle(_bindings))
                CancelLab(false);
            else if (_job == Job.LabProbe ? DateTime.UtcNow >= _labProbeUntil : _lab.Overdue)
                CancelLab(true);
        }

        private void CancelLab(bool failed)
        {
            bool chunk = _job == Job.LabChunk;
            _job = Job.None; _bindings = null;
            _labCheck = DateTime.UtcNow.AddSeconds(failed ? 10 : 3);
            try { _reader.Cancel(); } catch (Exception) { }
            if (!chunk || !_lab.Sampling) return; // preserve the 60 s delay on a save switch
            if (failed) _lab.Failed(); else _lab.Paused();
        }

        private DateTime _deepStart;

        // ── world-v1 🌍 전체 선수 훑기 (영입 AI) ─────────────────────────────
        private ScoutWorld.Comp _wComp;
        private bool _wTable;
        private long _wFrames;
        private double _wSum, _wMax;
        private DateTime _wStart;
        private int _wTail;

        private bool TryScoutWorld()
        {
            bool list = ScoutWorld.WantsList;
            ScoutWorld.Comp comp = null; int skip = 0, take = 0;
            if (!list && (comp = ScoutWorld.NextChunk(out skip, out take)) == null) return false;
            // the match watch (probe, LiveNow) only runs while a 야고비 page is open: with none open, the walk waits too
            if (!LiveHub.ClientActive) { ScoutWorld.Paused("away"); return false; }
            if (Plugin.LiveMatchTable?.Value == false) { ScoutWorld.Paused("nowatch"); return false; }   // no match watch → we could not tell a match: never read
            try
            {
                var bindings = GameReader.TryGetBindings();
                if (bindings == null) return false;
                if (BusyInGame(bindings) || GameBusy()) { ScoutWorld.Paused(InMatch(bindings) ? "match" : "busy"); return false; }
                var spec = list ? SeasonSpec.BuildWorldComps(ScoutWorld.Scope == "cont") : SeasonSpec.BuildWorldChunk(comp.kind, comp.a, comp.b, comp.g, skip, take, comp.table, ScoutWorld.AttrsWanted);
                bool table = comp?.table ?? false;
                if (!_reader.Start(bindings, _owner, spec, raw => OnScoutWorld(raw, comp, table, take))) return false;
                ScoutWorld.ChunkStarted();
                _wComp = comp; _wTable = table; _wFrames = 0; _wSum = 0; _wMax = 0; _wStart = DateTime.UtcNow;
                _bindings = bindings;
                _job = Job.ScoutWorld;
                return true;
            }
            catch (Exception e)
            {
                ScoutWorld.ChunkFailed(comp, "error");
                Plugin.L.LogWarning("Yagobi world walk failed to start: " + e.Message);
                return false;
            }
        }

        private void OnScoutWorld(GameRecord raw, ScoutWorld.Comp comp, bool table, int take)
        {
            _job = Job.None;
            _bindings = null;
            _wTail = 10;
            double ms = (DateTime.UtcNow - _wStart).TotalMilliseconds, worst = _wMax * 1000.0, avg = _wFrames > 0 ? _wSum * 1000.0 / _wFrames : 0;
            try
            {
                string date = SeasonDataBuilder.Date(raw.Get("CurrentGameDate"))?.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture);
                if (comp == null)
                {
                    var comps = SeasonDataBuilder.ReadWorldComps(raw, out int ownRep, out long? ownClub);
                    ScoutWorld.Listed(comps, ownRep, ownClub, date);
                    Plugin.L.LogInfo($"Yagobi world walk: {comps.Count} leagues (ours + {comps.Count(c => c.kind == "own")} more at home, {comps.Count(c => c.kind == "cont")} abroad), {ms:0} ms, worst frame {worst:0} ms.");
                    return;
                }
                var players = SeasonDataBuilder.ReadWorldChunk(raw, table, out int teams, out int read, out string name);
                // a league whose TeamList stays empty on the first chunk: try its league table's teams once
                if (!table && read == 0 && comp.done == 0 && !comp.table)
                {
                    comp.table = true;
                    ScoutWorld.ChunkDone(comp, new System.Collections.Generic.List<LiveSnapshot.ScoutFull>(), -1, 0, true, worst, avg, ms);
                    comp.over = false;
                    Plugin.L.LogInfo($"Yagobi world walk: {comp.name} has no TeamList, trying its league table.");
                    return;
                }
                ScoutWorld.ChunkDone(comp, players.Select(p => LiveSnapshot.ScoutOf(p, Money)).ToList(), teams, read, table, worst, avg, ms);
                Plugin.L.LogInfo($"Yagobi world walk: {name ?? comp.name} teams {comp.done}/{(teams < 0 ? "?" : teams.ToString())} (+{read}, asked {take}), {players.Count} players, {ms:0} ms, {_wFrames} frames, worst frame {worst:0} ms, avg {avg:0.0} ms.");
            }
            catch (Exception e)
            {
                ScoutWorld.ChunkFailed(comp, "error");
                Plugin.L.LogWarning("Yagobi world walk failed: " + e.Message);
            }
        }
        private bool TryVizFm()
        {
            try
            {
                var bindings = GameReader.TryGetBindings();
                if (bindings == null || BusyInGame(bindings) || GameBusy()) return false;
                if (!_reader.Start(bindings, _owner, VizFm.Build(), raw => { _job = Job.None; _bindings = null; VizFm.Take(raw, msg => Plugin.L.LogInfo(msg)); })) return false;
                VizFm.Started();
                _bindings = bindings;
                _job = Job.VizFm;
                return true;
            }
            catch (Exception e) { Plugin.L.LogWarning("Yagobi viz read failed to start: " + e.Message); return false; }
        }

        private DateTime _nextVizHt = DateTime.MinValue, _vizHtStart = DateTime.MinValue;
        private bool TryVizHt()
        {
            try
            {
                var now = DateTime.UtcNow; if (now < _nextVizHt) return false; _nextVizHt = now.AddSeconds(1);   // once a second, not every frame
                var per = LiveMatch.PeriodNow; if (!VizFm.IsBreak(per)) { VizFm.PlayOn(per); return false; }   // rep-viz-v1: half-time and the full-time result screen; extra time after a 90′ 'FullTime' re-arms the FT read
                if (VizFm.FlagPath == null) VizFm.FlagPath = System.IO.Path.Combine(BepInEx.Paths.BepInExRootPath, "SeasonReview", "viz-ht-off.flag");
                var sn = LiveMatch.ScoreNow; var ours = LiveMatch.Ours;
                if (sn == null || ours == null || !VizFm.HtDue(sn.Value.Key, LiveMatch.PeriodNow)) return false;
                var bindings = GameReader.TryGetBindings();
                if (bindings == null || GameReader.Peek(bindings, "GameProcessing") == "True") return false;
                string key = VizFm.BreakKey(sn.Value.Key, LiveMatch.PeriodNow); bool home = ours.Value.Home;
                if (!_reader.Start(bindings, _owner, VizFm.BuildHt(), raw => { _job = Job.None; _bindings = null; VizFm.TakeHt(raw, key, home, msg => Plugin.L.LogInfo(msg)); })) return false;
                VizFm.HtStarted();
                _bindings = bindings;
                _job = Job.VizHt; _vizHtStart = DateTime.UtcNow;
                return true;
            }
            catch (Exception e) { Plugin.L.LogWarning("Yagobi viz-ht read failed to start: " + e.Message); return false; }
        }

        private bool TryScoutDeep()
        {
            try
            {
                var bindings = GameReader.TryGetBindings();
                if (bindings == null || BusyInGame(bindings) || GameBusy()) return false;
                int n = ScoutDeep.Wanted;
                if (n <= 0) return false;
                if (!_reader.Start(bindings, _owner, SeasonSpec.BuildScoutDeep(n), raw => OnScoutDeep(raw, n))) return false;
                ScoutDeep.Started(n);
                _deepStart = DateTime.UtcNow;
                _bindings = bindings;
                _job = Job.ScoutDeep;
                return true;
            }
            catch (Exception e)
            {
                ScoutDeep.Fail("error");
                Plugin.L.LogWarning("Yagobi scout deep read failed to start: " + e.Message);
                return false;
            }
        }

        private void OnScoutDeep(GameRecord raw, int n)
        {
            _job = Job.None;
            _bindings = null;
            try
            {
                var players = SeasonDataBuilder.ReadDeep(raw, n, out int total);
                string date = SeasonDataBuilder.Date(raw.Get("CurrentGameDate"))?.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture);
                ScoutDeep.Publish(players.Select(p => LiveSnapshot.ScoutOf(p, Money)).ToList(), total, date);
                Plugin.L.LogInfo($"Yagobi scout deep read: {players.Count} of {n} asked (FM says {total}), {(DateTime.UtcNow - _deepStart).TotalMilliseconds:0} ms.");
            }
            catch (Exception e)
            {
                ScoutDeep.Fail("error");
                Plugin.L.LogWarning("Yagobi scout deep read failed: " + e.Message);
            }
        }

        private void OnLivePreview(GameRecord raw, int year)
        {
            _job = Job.None;
            _bindings = null;
            try
            {
                SeasonPreview.Publish(raw, year);
                LiveHub.PastChanged();   // the window fetches again
                string j = SeasonPreview.Json;
                Plugin.L.LogInfo("Yagobi preview: " + (j.Length > 200 ? j.Substring(0, 200) : j));
            }
            catch (Exception e) { Plugin.L.LogWarning("Yagobi preview read failed: " + e.Message); }
        }

        private void OnCupBracket(GameRecord raw)
        {
            _job = Job.None;
            _bindings = null;
            string line = CupBracket.Take(raw);
            if (line != null) Plugin.L.LogInfo(line);
        }

        private void OnCompScorers(GameRecord raw)
        {
            _job = Job.None;
            _bindings = null;
            string line = CompScorers.Take(raw);
            if (line != null) Plugin.L.LogInfo(line);
        }

        private PiProbe.Read _piRead;
        private bool TryPiProbe(SI.Bindable.Bindings bindings, DateTime day)
        {
            // TryLiveRefresh has already rejected processing, an active match and a busy reader.
            var read = PiProbe.Take(day);
            if (read == null) return false;
            try
            {
                var spec = PiProbe.Build(read.Index);
                read.Clock.Start();
                if (!PiProbe.Enabled || LiveMatch.LiveNow || BusyInGame(bindings) || !_reader.Start(bindings, _owner, spec, OnPiProbe))
                {
                    PiProbe.Cancel(read);
                    return false;
                }
                _piRead = read;
                _bindings = bindings;
                _job = Job.PiProbe;
                return true;
            }
            catch (Exception)
            {
                PiProbe.Cancel(read);
                throw;
            }
        }

        private void OnPiProbe(GameRecord raw)
        {
            var read = _piRead;
            _piRead = null;
            _job = Job.None;
            _bindings = null;
            if (read == null) return;
            _ = PiProbe.Finish(read, raw);
            Plugin.L.LogInfo($"Yagobi ef-pi: read={read.Index + 1}/{PiProbe.Parts} wallMs={read.Clock.ElapsedMilliseconds} (time across many frames, not one frame; see frame cost line)");
        }

        private void OnLiveTactic(GameRecord raw)
        {
            _job = Job.None;
            _bindings = null;
            try
            {
                MyTactic.Publish(raw);
                LiveHub.PastChanged();   // the window fetches again
                Plugin.L.LogInfo("Yagobi tactic: " + (MyTactic.Json.Length > 160 ? MyTactic.Json.Substring(0, 160) : MyTactic.Json) + " " + MyTactic.DetailLog(raw));
            }
            catch (Exception e) { Plugin.L.LogWarning("Yagobi tactic read failed: " + e.Message); }
        }

        private void OnLiveStats(GameRecord raw)
        {
            _job = Job.None;
            _bindings = null;
            try
            {
                // v5.18.5: every league team's results from its fixture list (only in a read that asked for them).
                try { if (raw.Items(SeasonSpec.LeagueFixStages).Count > 0 && LeagueForm.ReadFixtures(raw) > 0) LiveHub.RequestTableRefresh(); } catch (Exception) { }
                string json = LiveStats.Build(raw, out int players, out int boards);
                if (players == 0 && boards == 0)
                {
                    LiveHub.StatsEmpty();
                    Plugin.L.LogInfo("Yagobi stats: the game gave no player stats this time; trying again later.");
                    return;
                }
                LiveHub.PublishStats(json, SeasonDataBuilder.Date(raw.Get("CurrentGameDate")));
                Plugin.L.LogInfo($"Yagobi stats: {players} players, {boards} league boards, {LiveStats.LastTeamBoards} team boards.");
                try { if (LiveMatch.Note != null && LiveMatch.Note != LiveMatch.NoteLogged) Plugin.L.LogInfo("Yagobi match read: " + (LiveMatch.NoteLogged = LiveMatch.Note)); } catch (Exception) { }
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning("Yagobi stats read failed: " + e.Message);
            }
        }

        private void OnLiveHeader(GameRecord header)
        {
            _job = Job.None;
            var season = SeasonDataBuilder.Text(header.Get(SeasonSpec.Division + ".SeasonName"));
            if (season == null)
            {
                // no-club-v1 (jacob 12-06 '경질당하고 무직되면 어케되는지'): the dashboard can say why nothing new comes
                LiveHub.NoClub(SeasonDataBuilder.Text(header.Get(SeasonSpec.Team + ".Name")), GameText.TryParseGameDate(header.Get("CurrentGameDate"), out var ncDay) ? ncDay : (DateTime?)null);
                // For a problem report: why the dashboard keeps waiting (once a minute at most).
                if (DateTime.UtcNow - _noSeasonNoted > TimeSpan.FromSeconds(60))
                {
                    _noSeasonNoted = DateTime.UtcNow;
                    Plugin.L.LogInfo("Yagobi waits: the game gave no league season for the current manager's team (club '"
                        + (SeasonDataBuilder.Text(header.Get(SeasonSpec.Team + ".Name")) ?? "-") + "'). A manager without a club, a national team only, or a save still loading.");
                }
                return;
            }
            LiveHub.NoClub(null, null, false);   // no-club-v1
            StartFullRead(season, Job.LiveRefresh);
        }

        private void StartHotkeyReport()
        {
            var bindings = GameReader.TryGetBindings();
            if (bindings == null)
            {
                Plugin.L.LogWarning("Game data unavailable: load a career first.");
                return;
            }
            if (_reader.Start(bindings, _owner, SeasonSpec.BuildHeader(), OnHotkeyHeader))
            {
                _bindings = bindings;
                _job = Job.HotkeyHeader;
                Plugin.L.LogInfo("Reading season data from the game...");
            }
        }

        // First read: which season is it? Then the full read with that season's year.
        private void OnHotkeyHeader(GameRecord header)
        {
            _job = Job.None;
            var season = SeasonDataBuilder.Text(header.Get(SeasonSpec.Division + ".SeasonName"));
            if (season == null)
            {
                Plugin.L.LogWarning("Game data unavailable: no club or season (are you employed by a club?).");
                return;
            }
            _seasonKey = null;
            StartFullRead(season, Job.HotkeyReport);
        }

        // ── Report ─────────────────────────────────────────────────────────

        private void StartFullRead(string season, Job job)
        {
            int year = SeasonYear(season);
            if (year == 0) Plugin.L.LogWarning($"Unrecognised season name '{season}'; transfers will be unavailable.");
            var bindings = _bindings ?? GameReader.TryGetBindings();
            if (bindings != null && _reader.Start(bindings, _owner, SeasonSpec.Build(year), raw => OnFullRead(raw, job)))
                _job = job;
            else
            {
                _bindings = null;
                if (job is Job.SeasonReport or Job.PreparePopup) _nextSameDayCheck = DateTime.UtcNow.AddSeconds(RetrySeconds);
                Plugin.L.LogWarning("Game data unavailable: could not start reading the season.");
            }
        }

        private int _thinReads;

        private void OnFullRead(GameRecord raw, Job job)
        {
            _job = Job.None;
            _bindings = null;
            var key = job is Job.AchievementCheck or Job.LiveRefresh ? SeasonEnd.KeyOf(raw) : _seasonKey ?? SeasonEnd.KeyOf(raw);
            var folder = Plugin.ReportFolder();
            PublishLeagueContext(raw, folder);
            CheckMoneyCache();
            _preparingReport = new PreparingReport(job, key, raw, folder, Task.Run(() =>
            {
                FirstUse.Rehearse(raw, Plugin.LoadStrings, Plugin.Version);   // first-read-v1
                var data = SeasonDataBuilder.Build(raw, message => Plugin.L.LogWarning(message), preparingFinalReview: job == Job.PreparePopup);
                if (job == Job.SeasonReport && (!data.ReadyForFinalReview || SeasonEnd.KeyOf(raw) != key)) return null;
                // thin-read-v1 (PC 12-27: the review of June 2 was saved without a single transfer): the one saved review waits for a whole read, but not for ever.
                if (job == Job.SeasonReport && data.Unavailable.Any(s => s is "transfers" or "players" or "matches" or "league" or "finances") && ++_thinReads <= 6)
                {
                    Plugin.L.LogWarning("The final review waits for a whole read; missing: " + string.Join(", ", data.Unavailable));
                    return null;
                }
                if (job == Job.PreparePopup && (!data.SeasonComplete || !SeasonEnd.IsReviewPreparationDay(data.Season, data.Date)
                    || SeasonEnd.KeyOf(raw) != key)) return null;
                ReadDetails(data, folder, CancellationToken.None);
                return new ReviewDraft(data, Plugin.LoadStrings(), KnownMoney, Plugin.Version);   // review-aside-v1
            }));
        }

        private void FinishBackgroundReport()
        {
            if (_savingReport is { } saved && saved.Work.IsCompleted)
            {
                _savingReport = null;
                try
                {
                    var path = saved.Work.GetAwaiter().GetResult();
                    if (saved.Job == Job.SeasonReport)
                    {
                        _reported ??= new ReportedSeasons(Plugin.StatePath());
                        _reported.Add(saved.Key);
                        _thinReads = 0;
                        _recordMisses = 0;
                    }
                    Plugin.L.LogInfo("Season review written: " + path);
                }
                catch (Exception e)
                {
                    if (e is RecordsNotSavedException && saved.Job == Job.SeasonReport && ++_recordMisses >= 6) { _recordsGaveUp = saved.Key; _recordMisses = 0; }
                    ReportFailed(saved.Job, e);
                }
            }

            if (_preparingReport is not { } pending || !pending.Work.IsCompleted || GameBusy()) return;
            _preparingReport = null;
            try
            {
                var draft = pending.Work.GetAwaiter().GetResult();
                var data = draft?.Data;
                if (data == null)
                {
                    _nextSameDayCheck = DateTime.UtcNow.AddSeconds(30);
                    Plugin.L.LogWarning("The full read did not confirm the final review conditions; waiting for the next check.");
                    return;
                }
                long buildStart = System.Diagnostics.Stopwatch.GetTimestamp();
                if (draft.Ask(Money)) { _preparingReport = pending with { Work = Task.Run(draft.Write) }; return; }
                draft.Finish(Money);
                var strings = draft.Strings;
                var document = draft.Document;
                if (pending.Job != Job.PreparePopup)
                {
                    LiveHub.Publish(data, document, pending.Job.ToString(), Money);
                    FirstUse.NoteGameThread(buildStart, pending.Job.ToString());
                    if (ReferenceEquals(LiveHub.LastSeasonData, data))
                    {
                        _dayEnrich = false;
                        _dayMisses = 0;
                    }
                    LiveAi.Remember(document);
                    // v5.20: the seasons before Yagobi belong to this career and club (their file is loaded once).
                    PastRecords.Note(Plugin.ReportFolder(), data, message => Plugin.L.LogWarning(message));
                }
                if (pending.Job is Job.AchievementCheck or Job.HotkeyReport or Job.SeasonReport or Job.LiveRefresh)
                    QueueAchievementToast(pending.Key, data, document, strings);
                if (pending.Job is Job.AchievementCheck or Job.LiveRefresh) return;
                if (pending.Job == Job.PreparePopup)
                {
                    if (NeedsPopup(pending.Key))
                    {
                        document.Banner = strings.Get("banner.final");
                        document.Notice = null; // this snapshot is only displayed after the final date is verified
                        _preparedPopup = new PreparedPopup(pending.Key, data.Date.Value.Date, PanelModelBuilder.Build(document, strings));
                        _nextPeek = _nextFallbackCheck = DateTime.MinValue;
                        Plugin.L.LogInfo("Season review popup prepared for June 1.");
                    }
                    return;
                }
                if (pending.Job == Job.SeasonReport)
                {
                    bool replacing = _completedPanel is { Prepared: true } initial && initial.Key == pending.Key;
                    if (_shownPreparation is { } shown && shown.Key == pending.Key)
                    {
                        _panelRefresh = (shown.Model, PanelModelBuilder.Build(document, strings));
                        _shownPreparation = null;
                    }
                    else if (replacing || NeedsPopup(pending.Key))
                    {
                        var model = PanelModelBuilder.Build(document, strings);
                        _completedPanel = new CompletedPanel(pending.Key, data.Season, data.Date.Value, model);
                        _popupVerifiedUntil = _nextPanelCheck = DateTime.MinValue;
                        Plugin.L.LogInfo("Season review popup queued.");
                    }
                }

                if (pending.Job == Job.SeasonReport && AlreadyReported(pending.Key)) return;
                var rawDump = Plugin.RawDump.Value;
                _savingReport = new SavingReport(pending.Job, pending.Key, Task.Run(() =>
                {
                    try { Plugin.LoadArtworkDecoder(); } catch (Exception) { } // for the club colour of the shirts
                    // Each career keeps its reports in a folder of its own, so another save with the same
                    // club never overwrites them; the page is the full browser page with the season menu.
                    string reportFolder = document.CareerFolder == null ? pending.Folder : System.IO.Path.Combine(pending.Folder, document.CareerFolder);
                    try { ReportFiles.AddSeasonMenu(document, pending.Folder, reportFolder, strings.Get("season.menu")); }
                    catch (Exception) { }
                    var path = ReportFiles.Write(reportFolder, ReportFiles.BaseName(data),
                        HtmlRenderer.Render(document, interactive: true), MarkdownRenderer.Render(document));
                    if (data.ReadyForFinalReview)
                    {
                        // safe-keep-v1: the season counts as recorded only when all three are on disk (each is tried, whatever the others did).
                        bool kept = FinanceHistory.SaveCompleted(data, pending.Folder, message => Plugin.L.LogWarning(message));
                        kept &= SeasonHistory.SavePlayers(data, pending.Folder, message => Plugin.L.LogWarning(message));
                        kept &= SeasonHistory.SaveSeason(data, pending.Folder, message => Plugin.L.LogWarning(message));
                        if (!kept && pending.Job == Job.SeasonReport) throw new RecordsNotSavedException();
                    }
                    if (data.ReadyForFinalReview)
                    {
                        string aiRoot = pending.Folder; // the AI can take minutes: never hold up the report job
                        Task.Run(() => TryAiAtSeasonEnd(data, document, strings, aiRoot, reportFolder));
                    }
                    if (data.Unavailable.Count > 0)
                        Plugin.L.LogWarning("Sections without data: " + string.Join(", ", data.Unavailable));
                    if (rawDump) Plugin.L.LogInfo("Raw data written: " + RawDump.Write(pending.Raw, pending.Folder));
                    return path;
                }));
            }
            catch (Exception e) { ReportFailed(pending.Job, e); }
        }

        private sealed class RecordsNotSavedException : Exception
        {
            public RecordsNotSavedException() : base("the records of this season could not be saved") { }
        }

        private void ReportFailed(Job job, Exception error)
        {
            if (job is Job.SeasonReport or Job.PreparePopup) _nextSameDayCheck = DateTime.UtcNow.AddSeconds(RetrySeconds);
            Plugin.L.LogWarning($"Could not write the season review: {error.Message}");
        }

        private static void ReadDetails(SeasonData data, string folder, CancellationToken cancellation)
        {
            cancellation.ThrowIfCancellationRequested();
            void Warn(string message) => Plugin.L.LogWarning(message);
            // v5.20 (#34): a save linked to another save name of this career reads and writes that name's archive.
            CareerLinks.Apply(folder, Plugin.StatePath(), data, Warn);
            // v5.20: an older save of this career only fills the archive (no achievements or Y코인 from it).
            data.ArchiveMode = CareerArchive.Check(folder, data, Warn);
            if (data.ArchiveMode) Plugin.L.LogInfo($"Career archive visit: {data.Season} (newest seen {data.LatestSeason}); recording only.");
            SeasonDetailsFile.ReadInto(data, folder, Warn);
            // recap-crest-past-v1: the past seasons first, so last seasons' opponents get their club ids before the crests are looked up.
            SeasonHistory.ReadPastSeasons(data, folder, Warn);
            int pastIds = ClubIdBook.AddPastOpponents(data);
            if (pastIds > 0) Plugin.L.LogInfo($"Past opponents: {pastIds} club ids added for their crests.");
            data.Artwork = ReportArtwork.Load(data, folder, Warn, Plugin.ArtworkLocations(),
                message => Plugin.L.LogInfo(message), cancellation);
            cancellation.ThrowIfCancellationRequested();
            int fixtures = data.Matches.Count(match => !match.Friendly);
            Plugin.L.LogInfo($"Starting lineups: {data.MatchLineup?.MatchesWithLineup ?? 0} of {fixtures} competitive fixtures.");
            if (data.MatchLineup == null && fixtures > 0)
                Plugin.L.LogInfo($"Lineup sources: {data.FixturesWithArchivedTactics} fixtures with archived tactics, " +
                    $"{data.ArchivedPositionRows} readable positions, {data.FixturesWithLineupRows} fixtures with lineup rows.");
            FinanceHistory.ReadPrevious(data, folder, Warn);
            SeasonHistory.ReadPositions(data, folder, Warn);
            SeasonHistory.ReadPreviousPlayers(data, folder, Warn);
            SeasonHistory.ReadPlayerHistory(data, folder, Warn);
            SeasonHistory.ReadJournal(data, folder, Warn);
            CareerLinks.Shape(data); // v5.20 (#34): what linked saves' seasons count for
        }

        /// <summary>Calendar year a season starts in: "2026/27" and "2026" both give 2026.</summary>
        private static int SeasonYear(string season) =>
            season != null && season.Length >= 4 && int.TryParse(season.Substring(0, 4), out var year) ? year : 0;

        /// <summary>Formats a raw amount (pounds) with the game's own formatter, which converts
        /// to the currency chosen in the game's preferences.</summary>
        /// <remarks>money-thread-v1 (PC 12-05 12:56 KST crash): FM's formatter is IL2CPP UI code and must only run on
        /// Unity's main thread. Off it (report rebuild after the season-end AI answer, panel or save tasks) an
        /// AccessViolation kills FM and no catch can stop it. So off the main thread only amounts already formatted
        /// on the main thread are reused; anything else gets the plain pound text.</remarks>
        private static int _mainThreadId = -1;
        private static readonly System.Collections.Concurrent.ConcurrentDictionary<double, string> MoneyCache =
            new System.Collections.Concurrent.ConcurrentDictionary<double, string>();

        /// <summary>review-aside-v1: the amount as FM wrote it before, or null. Any thread.</summary>
        internal static string KnownMoney(double pounds) => MoneyCache.TryGetValue(pounds, out var kept) ? kept : null;

        /// <summary>Game thread, before a review is made: another currency chosen in FM makes the kept texts wrong.</summary>
        private static void CheckMoneyCache()
        {
            const double Sample = 1_234_567;
            string before = KnownMoney(Sample);
            if (Money(Sample) is var now && before != null && before != now) { MoneyCache.Clear(); Money(Sample); }
        }

        /// <summary>Call from Unity's main thread (Awake/Update) so <see cref="Money"/> knows where it may call FM.</summary>
        internal static void MarkMainThread()
        {
            if (_mainThreadId < 0) _mainThreadId = System.Threading.Thread.CurrentThread.ManagedThreadId;
        }

        internal static string Money(double pounds)
        {
            string plain = "£" + pounds.ToString("N0", System.Globalization.CultureInfo.InvariantCulture);
            if (_mainThreadId < 0 || System.Threading.Thread.CurrentThread.ManagedThreadId != _mainThreadId)
                return MoneyCache.TryGetValue(pounds, out var kept) ? kept : plain;
            try
            {
                var text = FM.UI.ChartCurrencyVisualFunctionLibrary.TranslateCurrencyValue(pounds);
                if (text != null && MoneyCache.Count < 20000) MoneyCache[pounds] = text;
                return text ?? plain;
            }
            catch (Exception) { return plain; }
        }
    }
}
