using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// Immutable overlay colours. The R8 palette is shared with the web styles and shop previews.
    /// </summary>
    internal readonly partial struct InFmLook
    {
        public readonly Color Bg;
        public readonly Color Border;
        public readonly Color Divider;
        public readonly Color Text;
        public readonly Color Dim;
        public readonly Color Accent;
        public readonly Color ClubEdge;
        public readonly Color OpponentEdge;
        public readonly Color CancelEdge;
        public readonly Color CloseBg;
        public readonly bool Light;

        public InFmLook(Color bg, Color border, Color divider, Color text, Color dim, Color accent,
            Color clubEdge, Color opponentEdge, Color cancelEdge, Color closeBg, bool light = false, bool stock = false)
        {
            Bg = bg;
            Border = border;
            Divider = divider;
            Text = text;
            Dim = dim;
            Accent = accent;
            ClubEdge = clubEdge;
            OpponentEdge = opponentEdge;
            CancelEdge = cancelEdge;
            CloseBg = stock ? closeBg : Solid(closeBg);
            Cell = Head = CloseBg; Muted = dim; Assist = accent; Radius = 3f; Id = stock ? "muk" : string.Empty;
            Light = light;
        }

        private static Color C(byte r, byte g, byte b, float a = 1f) => new Color(r / 255f, g / 255f, b / 255f, a);

        public readonly string Id;
        public readonly Color Cell, Head, Muted, Assist;
        public readonly float Radius;
        public bool Modern => !string.IsNullOrEmpty(Id) && Id != "muk";

        private static Color Solid(Color c) { c.a = 1f; return c; }
        private static Color Hex(int c) => C((byte)((c >> 16) & 255), (byte)((c >> 8) & 255), (byte)(c & 255));

        private InFmLook(string id, int bg, int head, int cell, int line, int text, int dim, int muted,
            int accent, int assist, int warning, float radius, bool light)
            : this(Hex(bg), Hex(line), Hex(line), Hex(text), Hex(dim), Hex(accent),
                   Hex(0x0039A6), Hex(muted), Hex(warning), Hex(cell), light)
        {
            Id = id; Head = Hex(head); Cell = Hex(cell); Muted = Hex(muted);
            Assist = Hex(assist); Radius = radius;
        }

        // Generated from tests/palette.json. No per-frame parsing or colour conversion.
        /* YS_LOOK */
        public static readonly InFmLook Bcast = new("bcast", 0x0A0A0C, 0x111114, 0x18181D, 0x24242A, 0xF4F5F7, 0xC9CCD3, 0x8B8F99, 0xF2B134, 0x9ACDFF, 0xFF8069, 0f, false);
        public static readonly InFmLook Sprint = new("sprint", 0x101419, 0x171F27, 0x1E2831, 0x34404B, 0xF6F9FA, 0xC0CBD4, 0x94A6B4, 0xDEFF48, 0x75CCFF, 0xFF8069, 2f, false);
        public static readonly InFmLook Folio = new("folio", 0xF8FBFF, 0xEFF4FB, 0xE6EEF7, 0xBDCDDF, 0x111E33, 0x354963, 0x50627A, 0x143F87, 0x006A65, 0xAA2331, 4f, true);
        public static readonly InFmLook Orbit = new("orbit", 0x1B162C, 0x271F3E, 0x31264B, 0x493A67, 0xFAF8FF, 0xD8D0E7, 0xADA0C9, 0x66F0CD, 0xC5A7FF, 0xFF907C, 14f, false);
/* /YS_LOOK */
        // Keep both e74e803d default palettes byte-for-byte in value, including alpha.
        public static readonly InFmLook Muk = new(C(14, 17, 23, 0.94f), C(48, 54, 65), C(57, 64, 77, 0.80f), C(241, 243, 247), C(167, 175, 188), C(242, 177, 52), C(242, 177, 52), C(122, 130, 144), C(227, 83, 83), C(30, 35, 45, 0.90f), false, stock: true);
        // ov-one-v1 + mod-fjcard.js + v6-ovsets.css 1:1 web frame (#161616 bg, #2e2e2e border, #ededed text, #b4b4b4 muted, #f2b134 accent, #242424 surface)
        public static readonly InFmLook MukWeb = new(C(22, 22, 22, 0.96f), C(46, 46, 46), C(46, 46, 46, 0.90f), C(237, 237, 237), C(180, 180, 180), C(242, 177, 52), C(242, 177, 52), C(111, 125, 150), C(229, 96, 79), C(36, 36, 36, 0.96f), false, stock: true);
        public static readonly InFmLook Stock = Muk;
        public static readonly InFmLook StockWeb = MukWeb;
        public static readonly InFmLook PaperWeb = new(C(239, 233, 220, 0.96f), C(22, 19, 15), C(216, 207, 189, 0.90f), C(22, 19, 15), C(78, 70, 60), C(200, 16, 46), C(200, 16, 46), C(120, 112, 100), C(179, 38, 30), C(207, 198, 180, 0.95f), true);
        public static readonly InFmLook Night = new(C(8, 14, 26, 0.94f), C(111, 208, 255, 0.35f), C(111, 208, 255, 0.28f), C(228, 241, 251), C(157, 180, 200), C(111, 208, 255), C(111, 208, 255), C(108, 132, 156), C(239, 68, 68), C(15, 29, 51, 0.92f), false);
        public static readonly InFmLook Hall = new(C(20, 17, 15, 0.95f), C(140, 115, 64), C(214, 178, 94, 0.35f), C(243, 234, 214), C(203, 189, 156), C(214, 178, 94), C(214, 178, 94), C(138, 126, 104), C(239, 68, 68), C(36, 31, 24, 0.92f), false);
        public static readonly InFmLook Terrace = new(C(23, 16, 26, 0.94f), C(76, 63, 82), C(255, 255, 255, 0.20f), C(251, 239, 232), C(217, 198, 201), C(242, 182, 50), C(214, 40, 81), C(136, 120, 134), C(239, 68, 68), C(36, 26, 38, 0.92f), false);
        public static readonly InFmLook Chalk = new(C(20, 34, 27, 0.95f), C(92, 117, 102), C(234, 240, 230, 0.28f), C(243, 246, 239), C(195, 207, 191), C(255, 216, 107), C(255, 216, 107), C(125, 145, 132), C(239, 68, 68), C(32, 53, 40, 0.92f), false);
        public static readonly InFmLook Led = new(C(6, 6, 6, 0.95f), C(58, 42, 16), C(92, 64, 18, 0.85f), C(255, 232, 176), C(255, 207, 115), C(255, 176, 0), C(255, 176, 0), C(140, 112, 62), C(239, 68, 68), C(26, 18, 6, 0.92f), false);
        public static readonly InFmLook Paper = new(C(239, 233, 220, 0.96f), C(22, 19, 15), C(22, 19, 15, 0.25f), C(22, 19, 15), C(78, 70, 60), C(184, 13, 41), C(200, 16, 46), C(120, 112, 100), C(179, 38, 30), C(216, 207, 189, 0.92f), true);
        public static readonly InFmLook Day = new(C(248, 250, 252, 0.96f), C(205, 214, 226), C(15, 27, 45, 0.18f), C(15, 27, 45), C(74, 90, 114), C(176, 18, 47), C(176, 18, 47), C(122, 136, 156), C(179, 38, 30), C(232, 238, 246, 0.95f), true);

        public static InFmLook FromName(string id, out string canonical, bool web = false)
        {
            switch ((id ?? "").Trim().ToLowerInvariant())
            {
                case "bcast": canonical = "bcast"; return Bcast;
                case "sprint": canonical = "sprint"; return Sprint;
                case "folio": canonical = "folio"; return Folio;
                case "orbit": canonical = "orbit"; return Orbit;
                case "night": canonical = "night"; return Night;
                case "hall": canonical = "hall"; return Hall;
                case "terrace": canonical = "terrace"; return Terrace;
                case "chalk": canonical = "chalk"; return Chalk;
                case "led": canonical = "led"; return Led;
                case "paper": canonical = "paper"; return web ? PaperWeb : Paper;
                case "day": canonical = "day"; return Day;
                default: canonical = "muk"; return web ? MukWeb : Muk;
            }
        }

        /// <summary>R8 keeps the club hue and renders a solid edge. Legacy looks lift near-black crests.</summary>
        public Color ResolveClubEdge(Color? club)
        {
            if (Broadcast7 || LightSeven) return ReportPanel.ClubStripe(club ?? Accent, Bg, Accent);
            if (!club.HasValue) return ClubEdge;
            var c = club.Value;
            if (Modern) { c.a = 1f; return c; }
            Color.RGBToHSV(c, out float h, out float s, out float v);
            if (!Light)
            {
                if (v < 0.18f && s < 0.15f) return ClubEdge;
                if (v < 0.38f) c = Color.HSVToRGB(h, s, 0.42f);
            }
            else if (v > 0.88f && s < 0.15f)
            {
                c = Color.HSVToRGB(h, s, 0.35f);
            }
            c.a = 1f;
            return c;
        }
    }

    /// <summary>
    /// goalweb-v1. The goal switch owns one reusable, centred, two-row UI Toolkit band.
    /// Position defaults to the panel centre. Only a saved drag overrides it. The game's
    /// own scoreboard stays in place. Opponent goals share the band unless disabled.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private enum IgMode : byte { None = 0, Var = 2, Band = 3, BandPullback = 4, Moment = 5 }
        private int _igBeforeOur, _igBeforeTheir;

        private static readonly char[] SwitchSeparators = { ' ', '\t', '\r', '\n', ',' };
        private static readonly char[] ScorerSeparators = { ',', ';', '\n', '|' };
        private static readonly string[] SmallNumbers =
        {
            "0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
            "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20"
        };

        // The band never borrows extra seconds from a late name. The scorer
        // takes over this one slot at the final visible write, not at bind start.
        private readonly GoalPresentation _goalPresentation = new();
        private const double IgBandDefault = 5.0,
            IgBandWipeIn = 0.18,
            IgBandFadeOut = 0.4, IgBandPullback = 0.20, IgVarTotal = 3.0;
        private const float IgBandBoxW = 720f, IgBandBoxH = 206f;
        private double _igBandHold;
        private string _igRawName, _igRawAssist, _igRawMin, _igGoalPeriod;

        private double GoalTotalNow()
        {
            if (_igMode == IgMode.Moment) return 1.5;
            if (_igMode == IgMode.BandPullback) return IgBandPullback;
            if (_igMode == IgMode.Var) return IgVarTotal;
            return _igBandHold;
        }

        private GameObject _igObject;
        private PanelSettings _igSettings;
        private VisualElement _igHolder, _igCard, _igBandClip, _igBandInner, _igMainRow;
        private Label _igBandHero, _igBandWho, _igBandMeta, _igBandScore, _igMinute, _igSideH, _igSideA;
        private string _igSideHCache, _igSideACache;
        private GoalBandView _igBand;
        private float _igBandPullFromPct = 100f, _igBandLastWipe = -1f, _igBuiltK;
        private bool _igBuilt720, _igBandOwnGoal;
        private string _igBandHeroCache, _igBandWhoCache, _igBandMetaCache, _igBandScoreCache, _igMinText;
        private Action _igDismissAction;
        private IEnumerator<(string Piece, string Op)> _igSteps;
        private Action _igBuildAction;
        private bool _setsOn, _weblookOn;
        private string _setsSwitchId, _setsPushId, _setsActiveId = "muk";
        private DateTime _setsLogAt = DateTime.MinValue, _weblookLogAt = DateTime.MinValue;
        private long _setsTicks, _setsChecks, _setsFrame0, _weblookTicks, _weblookChecks, _weblookFrames;
        private DateTime _infmCfgLogAt = DateTime.MinValue;
        private int _infmCfgSig;
        private long _infmCfgTicks, _infmCfgChecks; private int _infmCfgFrame0;
        private void LogInFmSetCfgMinute(DateTime now, long ticks)
        {
            _infmCfgChecks++; _infmCfgTicks += ticks;
            if (_infmCfgLogAt == DateTime.MinValue) { _infmCfgLogAt = now; _infmCfgFrame0 = Time.frameCount; return; }
            if ((now - _infmCfgLogAt).TotalSeconds < 60) return;
            // infmset-perf-v2 (PC c22: '374 µs/frame' after a goal = divisor was other pieces' frame counters, reset by their own logs)
            double f = Stopwatch.Frequency, frames = Math.Max(1, Time.frameCount - _infmCfgFrame0);
            Plugin.L.LogInfo($"In-FM infmset (lab) last minute: checks {_infmCfgChecks} ({_infmCfgTicks * 1e6 / f / Math.Max(1, _infmCfgChecks):0} µs each), frames {frames:0}, our work avg {_infmCfgTicks * 1e6 / f / frames:0.00} µs/frame.");
            _infmCfgLogAt = now; _infmCfgFrame0 = Time.frameCount; _infmCfgTicks = _infmCfgChecks = 0;
        }
        // Keep labels legible even against white stands or a black pitch boundary.
        private static Color CfgBg(Color bg, string piece) => InFmCfg.HasJson ? new Color(bg.r, bg.g, bg.b, Mathf.Clamp(bg.a * InFmCfg.AlphaFactor(piece), .55f, 1f)) : bg;
        private Button _igClose;
        private Il2CppSystem.Action _igCloseHandler;
        private readonly List<object> _igHover = new();
        private bool _igHot, _igLmbWasDown, _igDismissAsk;

        private InFmLook _igLook = InFmLook.Muk;
        private bool _igOn;
        private bool _barOn, _infoOn, _scorerOn, _ppOn;
        private string _igPlace = "c", _barPlace = "tc", _infoPlace = "tr", _scorerPlace = "tl";
        private bool IsInFmGoalShowing => _igOn && _igMode != IgMode.None;
        private DateTime _igNextLook = DateTime.MinValue, _igShownAt = DateTime.MinValue, _igLogAt = DateTime.MinValue;

        private IgMode _igMode;
        private bool _igHomeScored, _igHasIncident, _igSettled, _igFullOpacity;
        private string _igHomeRaw, _igAwayRaw;
        private int _igHs = -1, _igAs = -1;
        private readonly GoalCounts _igCounts = new(), _igTheirCounts = new();
        private readonly ScoreDipGuard _igDip = new();

        private Color? _igClubColor;
        private bool _igClubColorDone;

        // Per-minute cost counters
        private long _igTicks, _igTicksMax, _igFrames, _igUpdates, _igGoals, _igShownFrames;
        private double _igCreateMs = -1;

        private void TickInFmGoal()
        {
            if (!_goalRecovery.CanRun(Environment.TickCount64)) return;
            var now = DateTime.UtcNow;
            // The switch file is read by TickInFm (runs first each frame, only while a match is live).
            if (!_igOn)
            {
                if (_igObject != null || _igSteps != null) HideInFmGoal("off");
                return;
            }

            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _igFrames++;

                // _mvGoal.OnlyThis means no match key is needed. No per-frame strings or delegates.
                if ((_moveOn || _uiThin) && !_moveBroken && _igObject != null)
                    _mvGoal.Tick(this, "", _igMode == IgMode.Band || _igMode == IgMode.Var || _igMode == IgMode.Moment, _igDismissAction ??= DismissInFmGoal);
                // Close button (×): only polls Win32 mouse state while the pointer is actually over ×.
                if (_igDismissAsk)
                {
                    _igDismissAsk = false;
                    Plugin.L.LogInfo("In-FM goal (lab): closed by × (click).");
                    DismissInFmGoal();
                }
                else if (_igMode != IgMode.None && (_igHot || _igLmbWasDown))
                {
                    bool lmbDown = IsDown(VkLButton) && GameHasFocus();
                    if (_igHot && _igLmbWasDown && !lmbDown)
                    {
                        _igHot = _igLmbWasDown = false;
                        Plugin.L.LogInfo("In-FM goal (lab): closed by × (pointer up).");
                        DismissInFmGoal();
                    }
                    else
                    {
                        _igLmbWasDown = lmbDown;
                    }
                }

                if (_igObject != null && _igSteps == null && !_open && now < _igNextLook)
                {
                    AnimateInFmGoal(now);
                    return;
                }

                var card = LiveMatch.CardNow;
                if (card == null)
                {
                    if (_igBind != GoalBind.None) DismissInFmGoal();
                    if (Parked(KickPart.Goal)) return;
                    if (_igObject != null || _igSteps != null) HideInFmGoal("no live match");
                    _igHomeRaw = _igAwayRaw = null;
                    _igHs = _igAs = -1;
                    _igCounts.Clear(); _igTheirCounts.Clear(); _igDip.Clear();
                    _igMode = IgMode.None;
                    return;
                }

                var c = card.Value;

                // Recap panel (Ctrl+F6) open: hide immediately and keep baseline score synced so closing it never replays old goals.
                if (_open)
                {
                    if (_igMode != IgMode.None) DismissInFmGoal();
                    if (now >= _igNextLook)
                    {
                        _igNextLook = now.AddMilliseconds(250);
                        SyncGoalBaseline(HoldForSpoiler(now, c));
                    }
                    return;
                }

                if (_igObject != null && (Mathf.Abs(_igBuiltK - InFmTextK()) > 0.001f || _igBuilt720 != (PpPanelScale() < 0.74f)))
                    HideInFmGoal("scale changed");
                if (_igObject == null || _igSteps != null)
                {
                    EnqueueBuild("goal", _igBuildAction ??= BuildInFmGoalQueued, true);
                    if (now >= _igNextLook) { _igNextLook = now.AddMilliseconds(250); SyncGoalBaseline(HoldForSpoiler(now, c)); }
                    return;
                }
                // Data check at most 4 times per second (every 250 ms).
                if (now >= _igNextLook)
                {
                    _igNextLook = now.AddMilliseconds(250);
                    // Same poll, no new timer. A graphic change must not restart a goal.
                    PollBandStyle();
                    InspectInFmGoalData(now, HoldForSpoiler(now, c));
                    if (_igTheirs && _igMode == IgMode.Band && (!_scorerOn || _scorerBroken))
                        PumpBandCrest();
                }

                AnimateInFmGoal(now);
            }
            catch (Exception e)
            {
                GoalPanelFailed(false, e);
            }
            finally
            {
                try
                {
                    long spent = Stopwatch.GetTimestamp() - t0;
                    if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.Goal, spent);
                    _igTicks += spent;
                    if (spent > _igTicksMax) _igTicksMax = spent;
                    LogInFmGoalMinute(now);
                }
                catch (Exception) { }
            }
        }

        // Sample before any panel publishes. All later reads this frame (including
        // queued UI work) consume the same decision even at the delay boundary.
        private string _igSpoilHome, _igSpoilAway, _igSpoilDate;
        private InFmReleaseGate _releaseGate = new() { Home = -1, Away = -1 };
        private int _igSpoilH { get => _releaseGate.Home; set => _releaseGate.Home = value; }
        private int _igSpoilA { get => _releaseGate.Away; set => _releaseGate.Away = value; }
        private DateTime _igSeenAt => _releaseGate.SeenAt;
        private bool InFmStatsHeld { get; set; }
        private string _igSafeHomeText = "-", _igSafeAwayText = "-";
        private string _releasePeriod;
        private bool _releaseHalfTime, _releaseFullTime;

        private void SampleInFmSpoiler(DateTime now)
        {
            bool channel = IsInFmPushChannelOn();
            if (!channel && !_ifOn && !_igOn && !_scorerOn && !_ppOn && !_infoOn && !_barOn &&
                !_subcardOn && !_othergoalOn && !_coinOn && !_flowOn && !_pktrackOn && !_htOn && !_ftOn && !_recapOn) return;
            int pushed = channel ? InFmPushStore.SpoilSeconds : -1;
            _ifDelay = _hasSwitchDelay || pushed < 0 ? _switchDelay : pushed;
            var m = LiveMatch.MatchNow;
            if (m == null)
            {
                // Maintain the hold during a short gap, even if the web heartbeat expires.
                if (InFmStatsHeld && LiveMatch.FullTimeNow is { } ft &&
                    ft.home == _igSpoilHome && ft.away == _igSpoilAway && ft.date == _igSpoilDate &&
                    !IsHalfTimePeriod(ft.period) && IsMatchFinished(ft.done, ft.period, ft.time) &&
                    (_ifDelay == InFmReleaseGate.UntilFinal || (now - _igSeenAt).TotalSeconds >= _ifDelay))
                {
                    _ipSkipThrough = InFmPushStore.LatestSequence;
                    InFmStatsHeld = false;
                }
                return;
            }
            if (m.home != _igSpoilHome || m.away != _igSpoilAway ||
                (m.date != null && _igSpoilDate != null && m.date != _igSpoilDate))
            {
                _igSpoilHome = m.home; _igSpoilAway = m.away; _igSpoilDate = m.date;
                _releaseGate = new() { Home = -1, Away = -1 };
                _igSafeHomeText = _igSafeAwayText = "-";
                _infoHasStats = _infoHasTable = false;
                _ppReleased = null;
                _infoNextData = _ppNextData = default;
            }
            _igSpoilDate ??= m.date;
            bool replay = string.Equals(m.replay, "True", StringComparison.OrdinalIgnoreCase);
            if (_releasePeriod != m.period)
            {
                _releasePeriod = m.period;
                _releaseHalfTime = IsHalfTimePeriod(m.period);
                _releaseFullTime = IsFullTimePeriod(m.period);
            }
            bool final = _ifDelay > 0 && !replay && !_releaseHalfTime &&
                (_releaseFullTime || (m.done && IsMatchFinished(true, m.period, m.time)));
            int priorH = _igSpoilH, priorA = _igSpoilA;
            _releaseGate.Observe(Whole(m.hs), Whole(m.@as), Environment.TickCount64, now,
                _ifDelay, final, LiveMatch.FullReadVersion, replay);
            if (priorH != _igSpoilH) _igSafeHomeText = ScoreText(_igSpoilH);
            if (priorA != _igSpoilA) _igSafeAwayText = ScoreText(_igSpoilA);
            if (_releaseGate.Reversed && _ifDelay > 0)
            {
                // A denied push turn may still have an unread pre-correction packet.
                _ipSkipThrough = InFmPushStore.LatestSequence;
                if (priorH > _igSpoilH || priorA > _igSpoilA)
                {
                    _infoHasStats = _infoHasTable = false;
                    _ppReleased = null;
                    _infoNextData = _ppNextData = default;
                }
            }
            if (InFmStatsHeld && !_releaseGate.StatsHeld)
            {
                _ipSkipThrough = InFmPushStore.LatestSequence;
                _infoNextData = _ppNextData = _ipNextLook = _ogPoll = default;
            }
            InFmStatsHeld = _releaseGate.StatsHeld;
        }

        private (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) HoldForSpoiler(
            DateTime now, (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c)
        {
            if (!InFmStatsHeld) return c;
            return (c.Home, c.Away, _igSafeHomeText, _igSafeAwayText, c.Min, c.Period, c.MineHome, null);
        }

        /// <summary>
        /// Shared 3-second switch reader for <c>yagobi-infm.txt</c> and <c>[Lab]</c> config entries.
        /// Format: <c>1|0 [tc|tr|bl] [goal] [strip] [pp] ...</c>.
        /// </summary>
        private bool _subTheirs = true, _goalTheirs = true;
        private HashSet<string> _infmNamed = new(StringComparer.OrdinalIgnoreCase);
        private bool InFmExtraOn(string word) => !_infmNamed.Contains("-" + word);
        private bool _ifMasterOffSaid, _overlayFirstMatch;
        private bool _comProbe, _fmColProbe, _fmModalProbe;
        private void SyncInFmSwitches()
        {
            bool coin = false, coinJson = false;
            long st0 = Stopwatch.GetTimestamp();
            bool subcardOn = Plugin.InFmSubcard?.Value == true;
            bool stripOn = Plugin.InFmCard?.Value == true, goalOn = Plugin.InFmGoal?.Value == true;
            bool barOn = Plugin.InFmBar?.Value == true, infoOn = Plugin.InFmInfo?.Value == true, scorerOn = Plugin.InFmScorer?.Value == true, ppOn = Plugin.InFmPp?.Value == true;
            bool pushOn = Plugin.InFmPush?.Value == true, mcardOn = Plugin.InFmMcard?.Value == true, noticeOn = Plugin.InFmNotice?.Value == true;
            bool setsOn = Plugin.InFmSets?.Value == true, htOn = Plugin.InFmHt?.Value == true, ftOn = Plugin.InFmFt?.Value == true, capOn = Plugin.InFmCap?.Value == true, noteOn = Plugin.InFmNote?.Value == true, recapOn = Plugin.InFmRecap?.Value == true, moveOn = (Plugin.InFmMove?.Value == true) && !_moveBroken, fmmodalOn = Plugin.InFmFmmodal?.Value == true, partsOn = Plugin.InFmParts?.Value == true, monthOn = Plugin.InFmMonth?.Value == true, weblookOn = Plugin.InFmWeblook?.Value == true, sbskinOn = Plugin.InFmSbskin?.Value == true, lineupOn = Plugin.InFmLineup?.Value == true, pktrackOn = Plugin.InFmPktrack?.Value == true;
            bool othergoalOn = Plugin.InFmOthergoal?.Value == true, otherAll = false, subTheirs = true, goalTheirs = true;
            string place = "tc", explicitPlace = null, setWord = null, partGoalWord = null, partTopWord = null, sbSkinWord = null;
            string partScorer = null, partPp = null, partCap = null, partOther = null;
            int delay = 0; bool hasDelay = false;
            int cfgSig = 0;
            bool flowOn = Plugin.InFmFlow?.Value == true, subQ = false;
            bool uiHover = true, uiThin = true, fmBottom = false; string fmBoard = "cover";
            string shell = null;
            bool hasSwitchText = false, releaseHost = false;
            _ngEnabled = true; // ng-default-v1 (6.0.29, PC kc35 17/19 instant, 0 wrong): FM goal-popup read ON whenever the GOAL band or scorer card is on; switch word nativegoal=off turns it off
            bool labMaster = false, cost = false, costOff = false;
            HashSet<string> swNamed = null; DateTime swMt = DateTime.MinValue;   // switch-wins-v1 (c20 PC: settings json kept 'scorer' off + 'pktrack' on against a newer kit switch)
            _hitchLab = false;
            _ppWhyDiag = false;
            // Explicit, non-piece words. A missing, empty or disabled lab file leaves probes off.
            _comProbe = _fmColProbe = _fmModalProbe = GameBindings.LangSpyLab = false;
            try
            {
                InFmCfg.ConfigFolder ??= BepInEx.Paths.ConfigPath;
                if (File.Exists(Path.Combine(BepInEx.Paths.ConfigPath, "yagobi-infm.txt")))
                {
                    var path = Path.Combine(BepInEx.Paths.ConfigPath, "yagobi-infm.txt");
                {
                    var words = File.ReadAllText(path).Trim().Split(SwitchSeparators, StringSplitOptions.RemoveEmptyEntries);
                    if (words.Length > 0)
                    {
                        hasSwitchText = true;
                        bool master = words[0] == "1" || words[0].Equals("on", StringComparison.OrdinalIgnoreCase);
                        if (master) { try { InFmCfg.ReloadFromDisk(); if (InFmCfg.MasterOffNewerThan(File.GetLastWriteTimeUtc(path))) { master = false; if (!_ifMasterOffSaid) Plugin.L.LogInfo("In-FM (lab): settings say 'FM 안에 직접 그리기' off → all pieces off."); } } catch (Exception) { } }
                        _ifMasterOffSaid = !master && (words[0] == "1" || words[0].Equals("on", StringComparison.OrdinalIgnoreCase));
                        labMaster = master;
                        _hitchLab = master && words[0] == "1";
                        var named = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                        for (int i = 1; i < words.Length; i++)
                        {
                            string w = words[i];
                            // Diagnostic only. Never let this token participate in piece selection.
                            if (w.Equals("cost", StringComparison.OrdinalIgnoreCase))
                            {
                                costOff = words[0] == "0" || words[0].Equals("off", StringComparison.OrdinalIgnoreCase);
                                cost = master || costOff;
                            }
                            else if (w.Equals("nativegoal=on", StringComparison.OrdinalIgnoreCase)) _ngEnabled = true;
                            else if (w.Equals("nativegoal=off", StringComparison.OrdinalIgnoreCase)) _ngEnabled = false;
                            else if (w.Equals("ppwhy", StringComparison.OrdinalIgnoreCase)) _ppWhyDiag = master;
                            else if (w.Equals("langspy", StringComparison.OrdinalIgnoreCase)) GameBindings.LangSpyLab = master;
                            else if (w.Equals("comprobe", StringComparison.OrdinalIgnoreCase)) _comProbe = master;
                            else if (w.Equals("fmcolprobe", StringComparison.OrdinalIgnoreCase)) _fmColProbe = master;
                            else if (w.Equals("fmmodalprobe", StringComparison.OrdinalIgnoreCase)) _fmModalProbe = master;
                            else if (w.Equals("tc", StringComparison.OrdinalIgnoreCase)) place = explicitPlace = "tc";
                            else if (w.Equals("tr", StringComparison.OrdinalIgnoreCase)) place = explicitPlace = "tr";
                            else if (w.Equals("bl", StringComparison.OrdinalIgnoreCase)) place = explicitPlace = "bl";
                            else if (w.Length > 1 && (w[0] == 'd' || w[0] == 'D') && int.TryParse(w.Substring(1), out var dsec)) { delay = Math.Max(0, Math.Min(30, dsec)); hasDelay = true; }
                            else if (w.StartsWith("set=", StringComparison.OrdinalIgnoreCase) && w.Length > 4) setWord = w.Substring(4);
                            else if (w.StartsWith("part.goal=", StringComparison.OrdinalIgnoreCase) && w.Length > 10) partGoalWord = w.Substring(10);
                            else if (w.StartsWith("part.top=", StringComparison.OrdinalIgnoreCase) && w.Length > 9) partTopWord = w.Substring(9);
                            else if (w.StartsWith("part.scorer=", StringComparison.OrdinalIgnoreCase)) partScorer = SkinWord(w.Substring(12));
                            else if (w.StartsWith("part.pp=", StringComparison.OrdinalIgnoreCase)) partPp = SkinWord(w.Substring(8));
                            else if (w.StartsWith("part.cap=", StringComparison.OrdinalIgnoreCase)) partCap = SkinWord(w.Substring(9));
                            else if (w.StartsWith("part.other=", StringComparison.OrdinalIgnoreCase)) partOther = SkinWord(w.Substring(11));
                            else if (w.StartsWith("sbskin=", StringComparison.OrdinalIgnoreCase) && w.Length > 7) { sbSkinWord = NormalizeSbSkin(w.Substring(7)); named.Add("sbskin"); }
                            else named.Add(w.Equals("card", StringComparison.OrdinalIgnoreCase) ? "strip" : w);
                        }
                        bool has = false; foreach (var nw in named) if (nw.Length > 0 && nw[0] != '-') { has = true; break; }
                        _infmNamed = named;
                        if (costOff && InFmCost.AllOff)
                        {
                            // Re-poll without re-applying settings or rebuilding hidden UI.
                            bool trace = InFmExtraOn("perf");
                            InFmCost.Configure(this, trace, true);
                            InFmPerf.SetEnabled(trace);
                            return;
                        }
                        if (has) { swNamed = named; try { swMt = File.GetLastWriteTimeUtc(path); } catch (Exception) { } }
                        bool On(string n, bool cfg) => master && (has ? named.Contains(n) : cfg);
                        subcardOn = On("subcard", subcardOn);
                        goalOn = On("goal", goalOn); barOn = On("bar", barOn); infoOn = On("info", infoOn); scorerOn = On("scorer", scorerOn); ppOn = On("pp", ppOn);
                        pushOn = On("push", pushOn); mcardOn = On("mcard", mcardOn); noticeOn = On("notice", noticeOn); htOn = On("ht", htOn); ftOn = On("ft", false); capOn = On("cap", capOn); noteOn = On("note", noteOn); recapOn = On("recap", recapOn); moveOn = On("move", moveOn) && !_moveBroken; fmmodalOn = On("fmmodal", fmmodalOn);
                        partsOn = On("parts", partsOn) || (master && (partGoalWord != null || partTopWord != null || partScorer != null || partPp != null || partCap != null || partOther != null));
                        monthOn = On("month", monthOn);
                        othergoalOn = On("othergoal", othergoalOn);
                        coin = master && named.Contains("coin");
                        subTheirs = InFmExtraOn("subtheirs");
                        goalTheirs = InFmExtraOn("goaltheirs");
                        otherAll = named.Contains("otherall") && InFmExtraOn("otherall");
                        weblookOn = On("weblook", weblookOn);
                        sbskinOn = On("sbskin", sbskinOn);
                        lineupOn = On("lineup", lineupOn);
                        pktrackOn = On("pktrack", pktrackOn);
                        flowOn = On("flow", flowOn);
                        subQ = false && On("subq", false);
                        uiHover = InFmExtraOn("hoverbtn"); uiThin = InFmExtraOn("thinhead"); InFmFmText = InFmExtraOn("fmtext"); fmBottom = master && named.Contains("hidebottom");
                        cfgSig = (InFmExtraOn("ppbody") ? 1 : 0) + (InFmExtraOn("ppinj") ? 2 : 0);
                        fmBoard = !InFmExtraOn("hidefm") ? "both" : named.Contains("hidefmonly") ? "hide" : "cover";
                        setsOn = master && (named.Contains("sets") || setWord != null || setsOn);
                        InFmOwnPanels = named.Contains("ownpanels");
                        InFmBottomProbe = named.Contains("fbprobe");   // probe-off-v1
                        stripOn = master && named.Contains("strip");
                    }
                }
            }
                if (InFmCfg.TakePlaceReset("subcard")) { _mvSub.ForgetPlace(); DropSubView(); }
                if (InFmCfg.TakePlaceReset("othergoal")) { _mvOther.ForgetPlace(); DestroyOtherView(); }
                if (InFmCfg.TakePlaceReset("lineup")) { _mvLineup.ForgetPlace(); HideInFmLineup("reset"); }
                if (InFmCfg.TakePlaceReset("pktrack")) { _mvPk.ForgetPlace(); HideInFmPk("reset"); }
                if (InFmCfg.TakePlaceReset("goal")) { _mvGoal.ForgetPlace(); HideInFmGoal("reset"); }
                _mvCoin.CheckSizeReset();
                if (InFmCfg.TakePlaceReset("coin")) { _mvCoin.ForgetPlace(); DestroyCoinDocument("reset"); }
                // A missing TXT is the release path. Neither TXT off nor an explicit
                // master-off is permission to seed a preset. No disk writes at launch.
                if (!hasSwitchText)
                {
                    _ifMasterOffSaid = false;
                    if (_infmNamed.Count != 0) _infmNamed.Clear();
                    bool loaded = InFmCfg.ReloadFromDisk();
                    if (loaded) fmBottom = InFmCfg.GetBool("ui", "bottom", false);
                    _overlayFirstMatch |= !Plugin.RecapOnly && LiveMatch.LiveNow;
                    releaseHost = !Plugin.RecapOnly && loaded && InFmCfg.HasJson && InFmCfg.GetStr("ui", "ovhost", null) is ("hybrid" or "web");
                    if (_overlayFirstMatch && !InFmCfg.HasSelection)
                    {
                        barOn = scorerOn = htOn = ftOn = sbskinOn = fmmodalOn = true;
                        sbSkinWord = "combo";
                        moveOn = !_moveBroken;
                        shell = OverlayTheme();
                    }
                    if (releaseHost) fmmodalOn = true;
                }
                if (labMaster) shell = OverlayTheme();
                if ((releaseHost || (labMaster && InFmCfg.ReloadFromDisk())) && InFmCfg.MasterOn)
                {
                    bool jm = true;
                    shell = OverlayTheme();
                    goalOn = InFmCfg.PieceOn("goal"); barOn = InFmCfg.PieceOn("bar"); infoOn = InFmCfg.PieceOn("info"); scorerOn = InFmCfg.PieceOn("scorer"); ppOn = InFmCfg.PieceOn("pp");
                    mcardOn = InFmCfg.PieceOn("mcard"); noticeOn = InFmCfg.PieceOn("notice"); htOn = InFmCfg.PieceOn("ht"); ftOn = InFmCfg.PieceOn("ft"); capOn = InFmCfg.PieceOn("cap"); noteOn = InFmCfg.PieceOn("note"); recapOn = InFmCfg.PieceOn("recap");
                    bool HasSwitch(string id) => InFmCfg.GetStr(id, "on", null) != null;
                    if (HasSwitch("subcard")) subcardOn = InFmCfg.PieceOn("subcard");
                    if (HasSwitch("othergoal")) othergoalOn = InFmCfg.PieceOn("othergoal");
                    coinJson = true; if (HasSwitch("coin")) coin = InFmCfg.PieceOn("coin");
                    if (HasSwitch("lineup")) lineupOn = InFmCfg.PieceOn("lineup");
                    if (HasSwitch("pktrack")) pktrackOn = InFmCfg.PieceOn("pktrack");
                    if (HasSwitch("weblook")) weblookOn = InFmCfg.PieceOn("weblook");
                    if (HasSwitch("month")) monthOn = InFmCfg.PieceOn("month");
                    if (HasSwitch("flow")) flowOn = InFmCfg.PieceOn("flow");
                    if (InFmCfg.GetStr("ui", "fmmodal", null) != null) fmmodalOn = InFmCfg.GetBool("ui", "fmmodal", true);
                    uiHover = InFmCfg.GetBool("ui", "hover", true); uiThin = InFmCfg.GetBool("ui", "thin", true); fmBottom = InFmCfg.GetBool("ui", "bottom", false);
                    string fb = InFmCfg.GetStr("bar", "fmBoard", "cover"); fmBoard = fb == "hide" || fb == "both" ? fb : "cover";
                    subTheirs = InFmCfg.GetBool("subcard", "theirs", subTheirs);
                    goalTheirs = InFmCfg.GetBool("goal", "theirs", InFmCfg.GetBool("scorer", "theirs", goalTheirs));
                    otherAll = InFmCfg.GetBool("othergoal", "all", otherAll);
                    if (swNamed != null && swMt > DateTime.MinValue && InFmCfg.JsonOlderThan(swMt))
                    {   // switch-wins-v1: a kit switch written after the settings json decides the lab pieces it lists (and those it leaves out)
                        goalOn = swNamed.Contains("goal"); scorerOn = swNamed.Contains("scorer"); ppOn = swNamed.Contains("pp"); capOn = swNamed.Contains("cap");
                        subcardOn = swNamed.Contains("subcard"); othergoalOn = swNamed.Contains("othergoal"); coin = swNamed.Contains("coin"); pktrackOn = swNamed.Contains("pktrack"); lineupOn = swNamed.Contains("lineup");
                        fmBottom = swNamed.Contains("hidebottom");
                    }
                    pushOn = jm && (mcardOn || noticeOn || capOn || noteOn); stripOn = false;
                    if (setWord == null || swMt == DateTime.MinValue || !InFmCfg.JsonOlderThan(swMt)) setWord = InFmCfg.SetId;
                    setsOn = jm && !string.IsNullOrEmpty(setWord) && !setWord.Equals("muk", StringComparison.OrdinalIgnoreCase);
                    explicitPlace = InFmCfg.GetStr("info", "place", "tr"); place = InFmCfg.GetStr("bar", "place", "tc");
                    cfgSig = HashCode.Combine(InFmCfg.GetInt("bar", "scale", 100), InFmCfg.GetInt("bar", "alpha", 2), InFmCfg.GetInt("info", "scale", 100), InFmCfg.GetInt("info", "alpha", 2), InFmCfg.GetInt("pp", "scale", 100), InFmCfg.GetInt("pp", "alpha", 2), InFmCfg.GetBool("pp", "cond", true), InFmCfg.GetBool("scorer", "season", true)) ^ (InFmCfg.GetStr("pp", "cols", "") ?? "").GetHashCode();
                    moveOn = !_moveBroken;
                }
            }
            catch (Exception) { if (InFmCost.AllOff) return; }

            _overlayWeb = InFmCfg.GetStr("ui", "ovhost", null) == "web";
            bool stack = InFmCfg.GetStr("ui", "ovlayout", "sides") == "stack";
            if (_overlayStack != stack)
            {
                _overlayStack = stack;
                if (_ppBuiltFour && !_mvPp.Placing && !_mvPp.HasCustomPos) _mvPp.ApplyPlace();
                DirtySeven();
            }
            string jsonBoard = releaseHost ? (barOn ? NormalizeSbSkin(InFmCfg.BoardSkin) ?? "combo" : "fm")
                : labMaster ? ReadJsonBoardSkin() : null;
            string chosenSkin = sbSkinWord ?? jsonBoard ?? (sbskinOn ? "combo" : "fm");
            if (jsonBoard != null) sbskinOn = true;
            if (sbskinOn) barOn = !string.Equals(chosenSkin, "fm", StringComparison.OrdinalIgnoreCase);
            if (_overlayWeb)
            {
                barOn = scorerOn = htOn = ftOn = sbskinOn = false;
                chosenSkin = "fm";
                fmBoard = "both";
            }
            string nonPpPlace = ppOn && place == "tr" ? "tc" : place;
            string infoPlace = explicitPlace ?? "tr";
            if (ppOn && infoPlace == "tr" && !(moveOn && (_mvInfo.HasSavedCustomPos() || _mvPp.HasSavedCustomPos()))) infoPlace = "tc";
            string P(InFmMover m) => moveOn && m.HasSavedCustomPos() ? place : nonPpPlace;
            void Say(bool now, bool was, string name, string where) { if (now != was) Plugin.L.LogInfo("In-FM " + name + " (lab): " + (now ? "on" + (where != null ? " (" + where + ")" : "") : "off") + "."); }
            _subcardOn = subcardOn; _subTheirs = subTheirs;
            if (_goalTheirs && !goalTheirs)
            {
                if (_igTheirs) DismissInFmGoal();
                if (_scorerTheirs) DismissInFmScorer();
            }
            _goalTheirs = goalTheirs;
            Say(stripOn, _ifOn, "card", nonPpPlace); Say(goalOn, _igOn, "goal", "c"); Say(barOn, _barOn, "bar", nonPpPlace);
            string scorerPlace = InFmCfg.HasJson ? (InFmCfg.GetStr("scorer", "place7", null) ?? "tl") : "tl";   // scorer-tl-v1 (c20 PC: old json place "tc" from the small card put the R7 card top-centre): the R7 card reads its own key, default tl
            Say(infoOn, _infoOn, "info", infoPlace); Say(scorerOn, _scorerOn, "scorer", scorerPlace); Say(ppOn, _ppOn, "pp", "tr");
            Say(pushOn, _pushOn, "push", null); Say(mcardOn, _mcardOn, "mcard", null); Say(noticeOn, _noticeOn, "notice", null);
            Say(htOn, _htOn, "ht", null); Say(ftOn, _ftOn, "ft", null); Say(capOn, _capOn, "cap", "bc"); Say(noteOn, _noteOn, "note", infoPlace); Say(recapOn, _recapOn, "recap", null); Say(moveOn, _moveOn, "move", null); Say(fmmodalOn, _fmmodalOn, "fmmodal", null); Say(monthOn, _monthOn, "month", null); Say(weblookOn, _weblookOn, "weblook", null); Say(sbskinOn, _sbskinOn, "sbskin", chosenSkin); Say(lineupOn, _lineupOn, "lineup", "tr"); Say(pktrackOn, _pktrackOn, "pktrack", "tc");
            if (shell != null) subQ = false; // never expose the lab command path in the new shell
            _sevenReadOnly = shell != null;
            bool shellModeChanged = (_sevenId == null) != (shell == null);
            bool shellChanged = SetSevenTheme(shell);
            bool mvChanged = moveOn != _moveOn, wlChanged = weblookOn != _weblookOn; _moveOn = moveOn; _weblookOn = weblookOn;
            _ifOn = stripOn; _ifPlace = P(_mvStrip); _igOn = goalOn; _igPlace = "c";
            _barOn = barOn; _barPlace = P(_mvBar); _infoOn = infoOn; _infoPlace = infoPlace; _scorerOn = scorerOn; _scorerPlace = scorerPlace; _ppOn = ppOn;
            _sbskinOn = sbskinOn; _sbskinId = chosenSkin; _pushOn = pushOn; _mcardOn = mcardOn; _noticeOn = noticeOn; _htOn = htOn; _ftOn = ftOn; _capOn = capOn; _noteOn = noteOn; _recapOn = recapOn; _fmmodalOn = fmmodalOn; _monthOn = monthOn; InFmFtWanted = ftOn || recapOn; InFmBoardWanted = barOn; _lineupOn = lineupOn; _pktrackOn = pktrackOn;
            if (uiThin != _uiThin) { _uiThin = uiThin; mvChanged = true; Plugin.L.LogInfo("In-FM (lab): thin header " + (uiThin ? "on" : "off") + "."); }
            if (fmBottom != _fmBottomOn) { _fmBottomOn = fmBottom; if (!fmBottom) ShowFmBottom("setting off"); Plugin.L.LogInfo("In-FM: FM card bar " + (fmBottom ? "hidden (bottom edge shows it)" : "shown") + "."); }
            if (uiHover != _uiHover) { _uiHover = uiHover; _hovAt = 0; Plugin.L.LogInfo("In-FM (lab): –/× " + (uiHover ? "on hover only" : "always shown") + "."); }
            if (fmBoard != _fmBoard) { if (fmBoard != "hide") RestoreFmBoard("setting " + fmBoard); _fmBoard = fmBoard; _fmSbTries = 0; _fmSbNext = DateTime.MinValue; if (_barObject != null) HideInFmBar("fm board " + fmBoard); }
            if (mvChanged && !shellModeChanged) ResetInFmMoveViews();
            _hasSwitchDelay = hasDelay; _switchDelay = delay;
            if (_flowOn && !flowOn) CloseFlow();
            _flowOn = flowOn;
            // 0 cost is a hard A/B bypass, even if the JSON asks for pieces.
            // Keep the existing [gc] comparison available in both halves.
            InFmCost.Configure(this, cost && InFmExtraOn("perf"), costOff);
            SyncResizeSwitch(labMaster || costOff);
            Say(subQ, _sqOn, "subq", null);
            if (_sqPlan?.Closed == true && (!subQ || !_sqPlan.Same(LiveMatch.MatchNow ?? LiveMatch.FullTimeNow))) DisposeSubQ();
            _sqOn = subQ;
            _styleFeed = goalOn || scorerOn || ppOn || capOn || infoOn || noteOn || othergoalOn
                || barOn || lineupOn || subcardOn || monthOn || flowOn || recapOn || stripOn
                || (labMaster && InFmCfg.MasterOn && InFmCfg.QuickEnabledFor(false))
                || htOn || ftOn || pktrackOn || noticeOn || mcardOn
                || (coin && !InFmCfg.MasterExplicitlyOff);
            _partsOn = partsOn;
            _othergoalOn = othergoalOn; _otherAll = otherAll;
            if (cfgSig != _infmCfgSig) { _infmCfgSig = cfgSig; if (!shellModeChanged) RebuildInFmForSet(); }
            if (InFmCfg.HasJson && InFmCfg.MasterOn) LogInFmSetCfgMinute(DateTime.UtcNow, Stopwatch.GetTimestamp() - st0);
            bool CoinOption(string key) => coinJson ? InFmCfg.GetBool("coin", key, InFmExtraOn("coin" + key)) : InFmExtraOn("coin" + key);
            var cm = coin ? LiveMatch.MatchNow : null;
            bool wallet = coinJson ? InFmCfg.GetBool("coin", "chip", false)
                : _infmNamed.Contains("coinchip") && InFmExtraOn("coinchip");
            // Resolve config strings only on the switch cadence. The page can still mute a piece immediately.
            _coinAllowChip = wallet && InFmExtraOn("coinchip");
            _coinAllowCards = CoinOption("cards") && InFmExtraOn("coincards");
            _coinAllowFlash = CoinOption("flash") && InFmExtraOn("coinflash");
            InFmCoinStore.Configure(coin && !InFmCfg.MasterExplicitlyOff, _coinAllowChip, _coinAllowCards, _coinAllowFlash,
                cm == null ? null : cm.date + "|" + cm.home + "|" + cm.away,
                string.Equals(cm?.replay, "True", StringComparison.OrdinalIgnoreCase));
            Say(InFmCoinStore.Enabled, _coinOn, "coin", null); _coinOn = InFmCoinStore.Enabled;
            var goalOnly = _igOn && !_igBroken && (!_scorerOn || _scorerBroken) ? LiveMatch.MatchNow : null;
            InFmFjStore.SetGoalFixture(goalOnly == null || string.Equals(goalOnly.replay, "True", StringComparison.OrdinalIgnoreCase)
                ? null : goalOnly.date + "|" + goalOnly.home + "|" + goalOnly.away);
            // A newly persisted set must not be masked permanently by the preceding push.
            if (_setsSwitchId != setWord && _setsSwitchId != null) _setsPushId = null;
            _setsSwitchId = setWord;
            _skinSwitch = partsOn ? new SkinParts(partScorer, partPp, partTopWord, partGoalWord, partCap, partOther) : default;
            UpdateInFmSet(setsOn, shellChanged);
            if (shellModeChanged)
            {
                // Invalidate a mounted header once. Keep the same move, wallet and event stores.
                RebuildInFmForSet();
                if (!_moveOn && _ipObject != null) HideInFmPush("overlay theme");
                if (!_moveOn && _ifObject != null) HideInFm("overlay theme");
                if (_coinObject != null) DestroyCoinDocument("overlay theme");
                if (_flowBox != null) CloseFlow();
                if (_quick != null) DropQuick();
            }
            UpdateInFmParts(partsOn, EffectWord(partGoalWord), EffectWord(partTopWord));
            InFmPushStore.SetState(IsInFmPushChannelOn() || SubQListening || _scorerOn || _igOn || InFmCoinStore.Enabled, BuildInFmWordsJson());
            if (wlChanged && !shellModeChanged) { RebuildInFmForSet(); if (_ifObject != null) HideInFm("weblook switch"); if (_igObject != null) HideInFmGoal("weblook switch"); if (_ipObject != null) HideInFmPush("weblook switch"); }
            if (_setsOn) { _setsChecks++; _setsTicks += Stopwatch.GetTimestamp() - st0; }
            if (_weblookOn) { _weblookChecks++; _weblookTicks += Stopwatch.GetTimestamp() - st0; }
        }

        private string BuildInFmWordsJson()
        {
            var sb = new System.Text.StringBuilder("[");
            void AddW(bool on, string w) { if (!on) return; if (sb.Length > 1) sb.Append(','); sb.Append('"').Append(w).Append('"'); }
            AddW(_ifOn, "strip"); AddW(_igOn && !_igBroken, "goal"); AddW(_pushOn, "push"); AddW(_mcardOn, "mcard"); AddW(_noticeOn, "notice"); AddW(_capOn, "cap"); AddW(_noteOn, "note"); AddW(_setsOn || _styleFeed, "sets"); AddW(_partsOn || _styleFeed, "parts"); AddW(_weblookOn, "weblook");
            if (InFmCoinStore.Enabled && !_coinBroken) { AddW(true, "coin"); AddW(!InFmCoinStore.ChipOn, "-coinchip"); AddW(!InFmCoinStore.CardsOn, "-coincards"); AddW(!InFmCoinStore.FlashOn, "-coinflash"); }
            AddW(SubQListening, "subq"); AddW(_scorerOn && !_scorerBroken, "scorer");
            AddW(BarShown && !_barBroken, "bar"); AddW(_htOn && !_htBroken, "ht"); AddW(_ftOn && !_ftBroken, "ft");
            return sb.Append(']').ToString();
        }

        private void SyncGoalBaseline((string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c)
        {
            if (c.Home != _igHomeRaw || c.Away != _igAwayRaw)
            {
                _igHomeRaw = c.Home;
                _igAwayRaw = c.Away;
                _igClubColorDone = false;
                if (_igSteps == null && _igObject != null) RefreshGoalLook();
                _igCounts.Clear(); _igTheirCounts.Clear(); _igDip.Clear();
            }
            int hs = Whole(c.Hs), @as = Whole(c.As);
            if (hs >= 0) _igHs = hs;
            if (@as >= 0) _igAs = @as;
        }

        private void InspectInFmGoalData(DateTime now, (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c)
        {
            if (string.Equals(LiveMatch.MatchNow?.replay, "True", StringComparison.OrdinalIgnoreCase))
            {
                ClearGoalMoment();
                return;
            }
            if (c.Home != _igHomeRaw || c.Away != _igAwayRaw)
            {
                _igHomeRaw = c.Home;
                _igAwayRaw = c.Away;
                _igCounts.Clear(); _igTheirCounts.Clear(); _igDip.Clear();
                _igHs = _igAs = -1;
                _igClubColorDone = false;
                DismissInFmGoal();
                // A host prepared before the first match read had only the fallback club colour.
                if (_igSteps == null && _igObject != null) RefreshGoalLook();
            }

            int hs = Whole(c.Hs), @as = Whole(c.As);
            if (_goalRecovery.NeedsBaseline)
            {
                var live = LiveMatch.MatchNow;
                if (_goalRecovery.TakeBaseline(hs, @as, Whole(live?.hs), Whole(live?.@as)))
                {
                    _igHs = hs; _igAs = @as;
                    _igCounts.Clear(); _igTheirCounts.Clear(); _igDip.Clear();
                }
                return;
            }

            if (GoalShootout(c.Period, c.Min) || IsHalfTimePeriod(c.Period) || IsFullTimePeriod(c.Period))
            {
                if (_igMode != IgMode.None) DismissInFmGoal();
                if (hs >= 0) _igHs = hs;
                if (@as >= 0) _igAs = @as;
                return;
            }

            if (_igHs < 0 || _igAs < 0)
            {
                if (hs >= 0 && @as >= 0)
                {
                    _igHs = hs;
                    _igAs = @as;
                    _igCounts.ScorerDelta(c.MineHome ? hs : @as, _scorerMenBuf, 0);
                    if (_goalTheirs) _igTheirCounts.ScorerDelta(c.MineHome ? @as : hs, _scorerMenBuf, 0, theirs: true);
                }
                return;
            }

            if (hs < 0 || @as < 0) return;

            if (InFmStatsHeld && hs == _igHs && @as == _igAs) return;
            int ours = c.MineHome ? hs : @as, prior = c.MineHome ? _igHs : _igAs;
            int opposing = c.MineHome ? @as : hs, previousOpp = c.MineHome ? _igAs : _igHs;
            int dipMin = LiveMatch.ClockSeconds(c.Min); dipMin = dipMin < 0 ? -1 : dipMin / 60;
            if (_igDip.Hold(now, _igHs, _igAs, hs, @as, dipMin)) return;   // dip-guard-v1: one-look dips never show VAR
            if ((ours > prior || opposing > previousOpp) && _igDip.QuietRestore(now, hs, @as, dipMin))
            {
                _igHs = hs; _igAs = @as;
                if (_igMode != IgMode.None) DismissInFmGoal();
                _igCounts.ScorerDelta(ours, _scorerMenBuf, 0);
                if (_goalTheirs) _igTheirCounts.ScorerDelta(opposing, _scorerMenBuf, 0, theirs: true);
                return;
            }
            if (ours > prior) { _igBeforeOur = prior; _igBeforeTheir = previousOpp; }
            _igHs = hs;
            _igAs = @as;
            if (ours < prior) _igCounts.Clear(rollback: true);
            if (opposing < previousOpp) _igTheirCounts.Clear(rollback: true);
            _igCounts.CheckWithdrawal(c.MineHome, ours, prior);
            if (_goalTheirs) _igTheirCounts.CheckWithdrawal(!c.MineHome, opposing, previousOpp);

            if (ours < prior || (ours == prior && opposing < previousOpp))
            {
                bool against = ours == prior;
                if (against && !_goalTheirs) { if (_igMode != IgMode.None) DismissInFmGoal(); return; }
                bool pull = _igMode == IgMode.Band && _igTheirs == against &&
                    (_igBind == GoalBind.None || _igBind == GoalBind.Refresh);
                ShowInFmVar(now, hs, @as, c.Min, c.Period, pull, against);
                return;
            }
            bool initial = ours > prior || opposing > previousOpp;
            bool theirs = initial ? LatestGoalAgainst(c.MineHome, hs, @as, prior, previousOpp) : _igTheirs;
            if (theirs && !_goalTheirs) { if (_igMode != IgMode.None) DismissInFmGoal(); return; }
            if (!initial && _igMode == IgMode.Moment)
            {
                // A web-only card has no native scorer poll watching for a revised assist.
                if (!_scorerPreviewMode && (!_scorerOn || _scorerBroken) &&
                    LiveMatch.LastGoalNow(c.MineHome) is { } correction && correction.Count == ours &&
                    (correction.OwnGoal || !SameScorer(correction.Scorer, _igRawName) ||
                     !string.Equals(correction.Assist?.Trim() ?? "", _igRawAssist?.Trim() ?? "", StringComparison.OrdinalIgnoreCase)))
                    ClearGoalMoment();
                return;
            }
            if (!initial && (_igMode != IgMode.Band || (now - _igShownAt).TotalSeconds >= GoalTotalNow()))
            {
                // Keep the existing idle baseline for our side. Their rows are only
                // sampled on a score edge or while resolving a released incident.
                _igCounts.ScorerDelta(ours, _scorerMenBuf, 0);
                return;
            }

            bool home = c.MineHome != theirs;
            var counts = theirs ? _igTheirCounts : _igCounts;
            string delta = counts.ScorerDelta(theirs ? opposing : ours, _scorerMenBuf, 0, theirs);
            var info = LiveMatch.LastGoalNow(home);
            if (info.HasValue && IsMatchFinished(info.Value.Done, c.Period, c.Min))
            {
                if (_igMode != IgMode.None) DismissInFmGoal();
                return;
            }
            if (initial)
            {
                ShowInFmGoal(now, hs, @as, home, c.Min, c.Period, theirs);
                counts.Begin(now, CardMinute(c.Min, c.Period), ours - prior + opposing - previousOpp == 1);
            }
            RefreshInFmGoalDetails(now, ResolveGoalVerdict(now, home, hs, @as, info, delta, c.Scorers, counts, theirs));
        }

        // Recheck the released score before every delayed write. VAR bypasses the
        // spoiler delay. Never hold on to a live Detail or a UI object across fixtures.
        private bool StillReleasedGoal(DateTime now, string date, string home, string away, bool mineHome, int hs, int awayScore)
        {
            var match = LiveMatch.MatchNow;
            if (match == null || match.date != date || match.home != home || match.away != away ||
                match.mineHome != mineHome || string.Equals(match.replay, "True", StringComparison.OrdinalIgnoreCase) ||
                GoalShootout(match.period, match.time) || IsHalfTimePeriod(match.period) || IsFullTimePeriod(match.period) ||
                IsMatchFinished(match.done, match.period, match.time) ||
                LiveMatch.CardNow is not { } card) return false;
            var released = HoldForSpoiler(now, card);
            return Whole(released.Hs) == hs && Whole(released.As) == awayScore;
        }

        private enum GoalBind { None, Header, Names, Refresh }
        private GoalBind _igBind;
        private string _igBindDate, _igBindMinute;

        private bool _igTheirs;
        private Color _igTheirColor;

        // The score strip always stays home/away. Only the event follows the scorer.
        private void SetGoalSide(bool home, bool theirs)
        {
            _igHomeScored = home;
            _igTheirs = theirs;
            if (!theirs) return;
            var d = LiveMatch.MatchNow;
            _igTheirColor = BoardColor(home ? d?.HomePrimary : d?.AwayPrimary,
                BoardColor(home ? d?.HomeKit : d?.AwayKit, Pc(145, 166, 187)));
        }

        private void ShowInFmGoal(DateTime now, int hs, int @as, bool home, string rawMin, string period, bool theirs = false)
        {
            if (_igMode != IgMode.None) DismissInFmGoal();
            _igGoals++;
            _igShownAt = now;
            SetGoalSide(home, theirs);
            _igHasIncident = _igBandOwnGoal = _igSettled = _igFullOpacity = false;
            _igHot = _igLmbWasDown = _igDismissAsk = false;
            _igRawName = _igRawAssist = _igRawMin = null;
            _igBandHold = InFmCfg.HasJson ? Math.Clamp(InFmCfg.GetInt("goal", "hold", 5), 3, 20) : IgBandDefault;
            _igMode = IgMode.Band;
            string minute = CardMinute(rawMin, period);
            _igGoalPeriod = period;
            _igBindDate = LiveMatch.MatchNow?.date;
            _igBindMinute = minute;
            _igBind = GoalBind.Header;
        }

        // Detection stays synchronous (the scorer delta is transient). Coalesce late
        // incident details into the latest name binding, then reveal the whole band.
        private bool AdvanceGoalBind(DateTime now)
        {
            if (GoalReplay || _effectDip.Pending || _igDip.Pending) return false;
            if (!StillReleasedGoal(now, _igBindDate, _igHomeRaw, _igAwayRaw, _igHomeScored != _igTheirs, _igHs, _igAs))
            {
                DismissInFmGoal();
                _igNextLook = DateTime.MinValue;
                return false;
            }
            // goal-both-v1 Fable FIX-1: a band bind after the card shows no longer closes the band.
            if (!TryInFmWork(InFmWork.Goal)) return _igBind == GoalBind.Refresh;
            if (_igBind == GoalBind.Header)
            {
                SetGoalText(_igBandHero, ref _igBandHeroCache, _igTheirs ? "실점" : "GOAL!");
                BindGoalSides();
                SetGoalText(_igMinute, ref _igMinText, _igBindMinute);
                SetGoalText(_igBandScore, ref _igBandScoreCache, ScoreText(_igHs) + " – " + ScoreText(_igAs));
                _igBind = GoalBind.Names;
                return false;
            }
            // A newer scorer poll may already have invalidated a provisional name.
            if (_goalVerdict is { } current && current.Serial == GoalEffectSerial &&
                current.Home == _igHomeScored && current.Hs == _igHs && current.As == _igAs)
                RefreshInFmGoalDetails(now, current);
            if (ClaimedByGoalMoment()) return false;
            if (_igHasIncident) BindGoalDetails();
            else
            {
                SetGoalText(_igBandWho, ref _igBandWhoCache, (_igHomeScored ? _igHomeRaw : _igAwayRaw)?.Trim() ?? "?");
                SetGoalText(_igMinute, ref _igMinText, _igBindMinute);
                BindBandPlayer(null);
            }
            if (_igBind == GoalBind.Names)
            {
                _igShownAt = now;
                SetBandWidth(0f);
                _igCard.style.opacity = new StyleFloat(1f);
                // A second released score may beat the previous card's 250 ms poll.
                if (_scorerShowing && !_scorerPreviewMode && !_goalPresentation.HasCard(GoalEffectSerial)) DismissInFmScorer();   // Fable FIX-2: only the previous goal's card
                _igCard.style.display = DisplayStyle.Flex;
                if (_igTheirs) LogTheirGoal(now);
            }
            _igBind = GoalBind.None;
            return true;
        }

        private void RefreshInFmGoalDetails(DateTime now, GoalVerdict verdict)
        {
            if (verdict == null) return;
            bool own = verdict.Name.OwnGoal;
            string who = verdict.Name.Who;
            if (own) who = _igTheirs && !string.IsNullOrWhiteSpace(who) ? who.Trim() + " (자책)" : "자책골";
            if (who == null)
            {
                if (_igHasIncident)
                {
                    _igHasIncident = _igBandOwnGoal = false;
                    _igRawName = _igRawAssist = _igRawMin = null;
                    if (_igBind == GoalBind.None) _igBind = GoalBind.Refresh;
                }
                return;
            }
            string ast = verdict.Assist;
            string minute = verdict.OfficialMinute ?? verdict.Feed?.Card?.Score?.Min ?? verdict.Minute;
            if (_igHasIncident && _igRawName == who && _igRawAssist == ast && _igRawMin == minute && own == _igBandOwnGoal) return;

            _igHasIncident = true;
            _igRawName = who;
            _igRawAssist = ast;
            _igRawMin = minute;
            _igBandOwnGoal = own;
            if (_igBind == GoalBind.None) _igBind = GoalBind.Refresh;
        }

        private void BindGoalDetails()
        {
            SetGoalText(_igBandWho, ref _igBandWhoCache, _igRawName?.Trim() ?? "");
            if (!string.IsNullOrWhiteSpace(_igRawMin))
                SetGoalText(_igMinute, ref _igMinText, CardMinute(_igRawMin, _igGoalPeriod));
            BindBandPlayer(_igBandOwnGoal ? null : _igRawName);
        }

        private void BindGoalSides()
        {
            // Retain complete strings for reflow and a mid-display wardrobe change.
            SetGoalText(_igSideH, ref _igSideHCache, _igHomeRaw?.Trim() ?? "");
            SetGoalText(_igSideA, ref _igSideACache, _igAwayRaw?.Trim() ?? "");
            bool cancelled = _igMode == IgMode.Var || _igMode == IgMode.BandPullback;
            if (!_igBand.Styled)
            {
                // Preserve worn club tint updates. R3 was prepared on the build or
                // settings path, never prime a texture while binding an incident.
                ApplyBandPalette(false);
                SetScorerDisplay(_igBand.Lettering, !cancelled && !_igTheirs && _igBand.WordTexture != null);
                SetScorerDisplay(_igBandHero, cancelled || _igTheirs || _igBand.WordTexture == null);
                SetScorerDisplay(_igBandMeta, !cancelled);
            }
            if (cancelled) BindBandPlayer(null);
        }

        private void ShowInFmVar(DateTime now, int hs, int @as, string rawMin, string period, bool pull, bool theirs = false)
        {
            RestoreOrdinaryBand();
            _smSerial = -1; _smSource = null; _smChoice = null;
            SetGoalSide((LiveMatch.MatchNow?.mineHome ?? LiveMatch.CardNow?.MineHome ?? true) != theirs, theirs);
            _igBind = GoalBind.None;
            _igBandPullFromPct = Mathf.Clamp(_igBandLastWipe, 8f, 100f);
            _igMode = pull ? IgMode.BandPullback : IgMode.Var;
            _igShownAt = now;
            _igSettled = _igFullOpacity = false;
            SetGoalText(_igBandHero, ref _igBandHeroCache, "득점 취소");
            BindGoalSides();
            SetGoalText(_igMinute, ref _igMinText, CardMinute(rawMin, period));
            SetGoalText(_igBandScore, ref _igBandScoreCache, ScoreText(hs) + " – " + ScoreText(@as));
            SetGoalText(_igBandWho, ref _igBandWhoCache, "경기 기록 정정");
            SetGoalText(_igBandMeta, ref _igBandMetaCache, "");
            if (_igBand.Styled) BindR3Band();
            if (pull) return;
            SetBandWidth(0f);
            _igCard.style.opacity = new StyleFloat(1f);
            _igCard.style.display = DisplayStyle.Flex;
        }

        private void SetBandWidth(float pct)
        {
            if (_igBandLastWipe == pct) return;
            _igBandLastWipe = pct;
            _igBandClip.style.width = new StyleLength(_igBand.Width * 0.01f * pct);
        }

        private void AnimateInFmGoal(DateTime now)
        {
            if (_igMode == IgMode.None) return;
            double total = GoalTotalNow(), age = (now - _igShownAt).TotalSeconds;
            if (age >= total)
            {
                DismissInFmGoal();
                return;
            }
            if (_sevenId != null && (_mvGoal.SevenShelved || _mvGoal.Folded)) return;
            if (_igMode == IgMode.Moment) return; // A single hard cut. Never run the stock wipe/fade.
            if (_igBind != GoalBind.None)
            {
                if (!AdvanceGoalBind(now)) return;
                age = (now - _igShownAt).TotalSeconds;
                total = GoalTotalNow();
            }
            _igShownFrames++;
            if (_igBand.Styled)
            {
                AnimateR3Band(age, total);
                return;
            }
            if (_igMode == IgMode.BandPullback)
            {
                float t = Mathf.Clamp01((float)(age / IgBandPullback));
                float ease = 1f - t * t;
                SetBandWidth(_igBandPullFromPct * ease);
                if (PieceStock("goal")) _igCard.style.opacity = new StyleFloat(ease);
                return;
            }
            if (age < IgBandWipeIn)
            {
                float t = Mathf.Clamp01((float)(age / IgBandWipeIn));
                SetBandWidth((1f - (1f - t) * (1f - t) * (1f - t)) * 100f);
                return;
            }
            if (!_igSettled)
            {
                _igSettled = true;
                SetBandWidth(100f);
            }
            if (age > total - IgBandFadeOut)
            {
                _igFullOpacity = false;
                float remain = Mathf.Clamp01((float)((total - age) / IgBandFadeOut));
                if (PieceStock("goal")) _igCard.style.opacity = new StyleFloat(remain);
                else SetBandWidth(100f * remain);
            }
            else if (!_igFullOpacity)
            {
                _igFullOpacity = true;
                _igCard.style.opacity = new StyleFloat(1f);
            }
        }

        private void DismissInFmGoal()
        {
            RestoreOrdinaryBand();
            _igTheirs = false;
            _igBind = GoalBind.None;
            _igMode = IgMode.None;
            _igShownAt = DateTime.MinValue;
            _igHot = _igLmbWasDown = _igDismissAsk = false;
            _mvGoal.ClearHot();
            if (_igCard != null) _igCard.style.display = DisplayStyle.None;
        }

        private void BuildInFmGoalQueued()
        {
            try
            {
                if (!_igOn || !_goalRecovery.CanRun(Environment.TickCount64) ||
                    (_igObject != null && _igSteps == null)) return;
                if (_igObject == null && _igSteps == null && !PrepareInFmDocument("goal")) return;
                if (_igSteps == null)
                {
                    _igCreateMs = 0d;
                    _igSteps = BuildInFmGoalSteps().GetEnumerator();
                }
                if (BuildSlice(ref _igSteps, "goal", nameof(BuildInFmGoalQueued), ref _igCreateMs))
                    Plugin.L.LogInfo($"In-FM goal (lab): built hidden at '{_igPlace}' in {_igCreateMs:0.0} ms across queue turns.");
            }
            catch (Exception e)
            {
                if (!_kickRunning || _kickBound) GoalPanelFailed(false, e);
                if (_kickRunning) throw; // the optional warm queue still owns its own flags
            }
        }

        private IEnumerable<(string Piece, string Op)> BuildInFmGoalSteps()
        {
            // The same document phases as CreateDocument. Only speculative warm-up
            // suspends an inactive host. Live demand consumes any remaining phases now.
            VisualElement root;
            using (var draft = new PendingDocument())
            {
                foreach (string phase in CreateDocumentSteps(OwnName + "InFmGoal", 2.5f, draft))
                    if (_kickRunning) yield return ("goal", phase);
                (_igObject, root, _) = draft.Take(out _igSettings);
            }
            _igBuiltK = InFmTextK();
            _igBuilt720 = PpPanelScale() < 0.74f;
            string style = R3KickHold() ? "" : R3Style("goal");
            float w = style.Length == 0 ? PpPx(IgBandBoxW) : BandR3Width(style) * R3Unit();
            float h = style.Length == 0 ? PpPx(IgBandBoxH) : BandR3Height(style) * R3Unit();
            _igBandLastWipe = -1f;
            root.pickingMode = PickingMode.Ignore;
            yield return ("goal", "CreateDocument");

            var v = _igBand = new GoalBandView { Width = w, Height = h };
            if (style.Length != 0 && !R3KickHold()) R3Prime(style, false);
            else { v.LegacyWordReady = true; v.WordTexture = BakeBandWord(); }
            yield return ("goal", "BakeBand");

            var holder = _igHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            holder.style.position = Position.Absolute;
            holder.style.left = holder.style.right = holder.style.top = holder.style.bottom = new StyleLength(0f);
            holder.style.alignItems = Align.Center;
            holder.style.justifyContent = Justify.Center;
            var card = _igCard = new VisualElement { pickingMode = PickingMode.Ignore };
            card.style.display = DisplayStyle.None;
            card.style.width = new StyleLength(w);
            card.style.height = new StyleLength(h);
            card.style.flexShrink = new StyleFloat(0f);
            holder.Add(card);
            root.Add(holder);
            _igBandClip = new VisualElement { pickingMode = PickingMode.Ignore };
            _igBandClip.style.position = Position.Absolute;
            _igBandClip.style.left = _igBandClip.style.top = _igBandClip.style.bottom = new StyleLength(0f);
            if (_clip) _igBandClip.style.overflow = _hidden;
            card.Add(_igBandClip);
            var inner = _igBandInner = new VisualElement { pickingMode = PickingMode.Ignore };
            inner.style.width = inner.style.minWidth = new StyleLength(w);
            inner.style.flexGrow = new StyleFloat(1f);
            _igBandClip.Add(inner);
            var main = _igMainRow = BandBox(inner);
            v.Plate = BandBox(main);
            v.ScorePlate = BandBox(inner);
            _igSideH = BandLabel(inner, Color.white);
            _igSideA = BandLabel(inner, Color.white);
            v.HomeLogo = BandBox(inner);
            v.AwayLogo = BandBox(inner);
            _igBandScore = BandLabel(inner, Pc(9, 21, 39));
            yield return ("goal", "BuildBandFrame");

            v.FaceFrame = BandBox(main);
            v.FaceFrame.style.backgroundColor = new StyleColor(Pc(9, 21, 39));
            v.Ring = BandBox(v.FaceFrame);
            v.Initials = BandLabel(v.FaceFrame, Color.white);
            v.Photo = BandBox(v.FaceFrame);
            if (_clip) v.Photo.style.overflow = _hidden;
            v.Badge = BandBox(main);
            v.Badge.style.backgroundColor = new StyleColor(Pc(9, 21, 39));
            v.BadgeLetter = BandLabel(main, Color.white);
            v.BadgeLogo = BandBox(main);
            yield return ("goal", "BuildBandScore");

            v.Lettering = BandBox(main);
            if (v.WordTexture != null) SetPicture(v.Lettering, v.WordTexture);
            _igBandHero = BandLabel(main, Color.white);
            _igMinute = BandLabel(main, Color.white);
            v.Shirt = BandLabel(main, Pc(214, 228, 247), TextAnchor.MiddleLeft);
            _igBandWho = BandLabel(main, Color.white, TextAnchor.MiddleLeft);
            _igBandMeta = BandLabel(main, Pc(25, 24, 18));
            _igBandMeta.style.backgroundColor = new StyleColor(Pc(255, 202, 82));
            _igBandHeroCache = _igBandWhoCache = _igBandMetaCache = _igBandScoreCache = _igMinText = _igSideHCache = _igSideACache = null;
            yield return ("goal", "BuildBandNames");
            if (style.Length != 0 && !R3KickHold())
            {
                v.R3 = CreateR3Band();
                yield return ("goal", "BandDetails");
            }
            MakeGoalMoment(v);
            yield return ("goal", "MomentFace");

            if ((_moveOn || _uiThin) && !_moveBroken)
            {
                var drag = new VisualElement();
                drag.style.position = Position.Absolute;
                drag.style.left = new StyleLength(PpPx(6f));
                drag.style.right = new StyleLength(PpPx(4f));
                drag.style.top = new StyleLength(PpPx(2f));
                drag.style.height = new StyleLength(PpPx(24f));
                drag.style.flexDirection = FlexDirection.Row;
                drag.style.justifyContent = Justify.FlexEnd;
                drag.style.alignItems = Align.Center;
                card.Add(drag);
                yield return ("goal", "BandDrag");
                _mvGoal.AttachHeader(this, drag, holder, card, GoalChrome(), false,
                    CentreX(w), (1080f - h * InFmTextK()) * 0.5f, w, FoldGoalBand);
            }
            else
            {
                _igClose = BuildGoalCloseButton(GoalChrome());
                _igClose.style.position = Position.Absolute;
                _igClose.style.right = new StyleLength(PpPx(4f));
                _igClose.style.top = new StyleLength(PpPx(2f));
                card.Add(_igClose);
                HoverReveal(card, _igClose);
            }
            v.Ready = true;
            v.BaseWidth = w;
            _mvGoal.BindReflow(w, h, LayoutGoalBand);
            yield return ("goal", "AttachBandHeader");
            RefreshGoalLook();
            yield return ("goal", "BandPalette");
        }

        private void FoldGoalBand(bool folded)
        {
            if (_igCard == null || _igBand == null) return;
            _igBand.Folded = folded;
            SetScorerDisplay(_igMainRow, !folded);
            LayoutGoalBand(_igBand.Width, _igBand.Height);
        }

        private Label GoalLabel(string text, float size, Color color, bool bold)
        {
            var label = Text(text, size, color, rich: false, wrap: false);
            label.pickingMode = PickingMode.Ignore;
            label.style.fontSize = new StyleLength(size);
            label.style.paddingLeft = label.style.paddingRight = label.style.paddingTop = label.style.paddingBottom = new StyleLength(0f);
            label.style.marginLeft = label.style.marginRight = label.style.marginTop = label.style.marginBottom = new StyleLength(0f);
            if (_wrap) Try(() => label.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap));
            if (_clip) label.style.overflow = _hidden;
            Try(() => label.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));
            if (bold) Try(() => label.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold));
            return label;
        }

        /// <summary>Fallback for a disabled movement header.</summary>
        private Button BuildGoalCloseButton(InFmLook look)
        {
            _igCloseHandler = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(
                InFmCost.Bind(() => _igDismissAsk = true));
            var close = new Button();
            close.text = "×";
            close.style.fontSize = new StyleLength(18f);
            close.style.color = new StyleColor(look.Dim);
            close.style.backgroundColor = new StyleColor(look.CloseBg);
            close.style.width = new StyleLength(24f);
            close.style.height = new StyleLength(24f);
            close.style.marginLeft = new StyleLength(14f);
            close.style.marginRight = close.style.marginTop = close.style.marginBottom = new StyleLength(0f);
            close.style.paddingLeft = close.style.paddingRight = close.style.paddingTop = close.style.paddingBottom = new StyleLength(0f);
            close.style.flexShrink = new StyleFloat(0f);
            close.style.alignSelf = new StyleEnum<Align>(Align.FlexStart);
            close.style.borderTopWidth = close.style.borderBottomWidth = close.style.borderLeftWidth = close.style.borderRightWidth = new StyleFloat(_weblookOn ? 0f : 1f);
            close.style.borderTopColor = close.style.borderBottomColor = close.style.borderLeftColor = close.style.borderRightColor = new StyleColor(look.Border);
            Try(() => close.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            Round(close, _weblookOn ? 3f : 4f);
            if (_haveFont) Try(() => close.style.unityFontDefinition = new StyleFontDefinition(_font));
            close.pickingMode = PickingMode.Position;
            close.add_clicked(_igCloseHandler);

            _igHot = false;
            var entered = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(
                InFmCost.Bind<PointerEnterEvent>(_ => _igHot = true));
            var left = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(
                InFmCost.Bind<PointerLeaveEvent>(_ => _igHot = false));
            close.RegisterCallback(entered, TrickleDown.NoTrickleDown);
            close.RegisterCallback(left, TrickleDown.NoTrickleDown);
            _igHover.Add(entered);
            _igHover.Add(left);
            return close;
        }

        private void SetGoalText(Label label, ref string cache, string value)
        {
            value ??= "";
            if (value == cache) return;
            cache = value;
            label.text = NoEmoji(value);
            if (ReferenceEquals(label, _igBandScore) || ReferenceEquals(label, _igBandWho) ||
                ReferenceEquals(label, _igSideH) || ReferenceEquals(label, _igSideA)) FitBandText(label, value);
            _igUpdates++;
        }

        private Color? TryGetOurClubColor()
        {
            if (_igClubColorDone) return _igClubColor;
            var art = _model?.Artwork ?? _lastShown?.Artwork;
            if (art?.Crest == null || !art.Crest.Contents.IsValueCreated)
            {
                if (LiveHub.ClubColorNow is { } hubCol)
                {
                    _igClubColorDone = true;
                    _igClubColor = new Color(hubCol.R / 255f, hubCol.G / 255f, hubCol.B / 255f, 1f);
                    return _igClubColor;
                }
                return null;
            }
            _igClubColorDone = true;
            try
            {
                var (r, g, b) = art.ClubColor;
                _igClubColor = new Color(r / 255f, g / 255f, b / 255f, 1f);
            }
            catch (Exception) { _igClubColor = null; }
            return _igClubColor;
        }

        // With the scorer and PP both disabled, neither portrait cache is
        // populated. Decode just the opponent crest on demand, once per fixture.
        private System.Threading.Tasks.Task<ArtworkPixels> _bandCrestJob;
        private Texture2D _bandCrest;
        private int _bandCrestSession = -1;

        private static ArtworkImage MatchCrest(SeasonData data, ReportArtwork art, bool home, string team)
        {
            var m = LiveMatch.MatchNow;
            long? raw = home ? m?.homeLogo : m?.awayLogo;
            if (raw is > 0 and <= uint.MaxValue && art.ClubLogo((uint)raw.Value) is { } crest) return crest;
            return !string.IsNullOrEmpty(team) && data?.TeamIds != null && data.TeamIds.TryGetValue(team, out var id)
                ? art.ClubLogo(id) : null;
        }

        private void PumpBandCrest()
        {
            if (_bandCrestSession != OverlayMatchSerial)
            {
                _bandCrestSession = OverlayMatchSerial;
                DropBandTexture(ref _bandCrest);
                _bandCrestJob = null;
                if (_ppHomeRaw == _igHomeRaw && _ppAwayRaw == _igAwayRaw &&
                    (_ppCrestDate ?? "") == (_igBindDate ?? "") && _ppCrestTex[_igHomeScored ? 0 : 1] != null) return;
                var data = LiveHub.LastSeasonData;
                var art = data?.Artwork ?? _model?.Artwork ?? _lastShown?.Artwork;
                if (art == null || MatchCrest(data, art, _igHomeScored, _igHomeScored ? _igHomeRaw : _igAwayRaw) is not { } img) return;
                try { Plugin.LoadArtworkDecoder(); } catch (Exception) { return; }
                _bandCrestJob = System.Threading.Tasks.Task.Run(() =>
                {
                    try { using (DiskWrites.Forbid(PanelRead.Reason)) return ArtworkPixels.Decode(img, 64); }
                    catch (Exception) { return null; }
                });
                return;
            }
            if (_bandCrestJob?.IsCompleted != true || !TryInFmWork(InFmWork.Goal)) return;
            var job = _bandCrestJob;
            _bandCrestJob = null;
            if (!job.IsCompletedSuccessfully || job.Result == null) return;
            _bandCrest = UploadPicture(null, job.Result, null, allowNativeFallback: false);
            RefreshBandArtwork();
        }

        private void HideInFmGoal(string why)
        {
            _bandCrestSession = -1;
            _bandCrestJob = null;
            DropBandTexture(ref _bandCrest);
            _igTheirs = false;
            _igBind = GoalBind.None;
            try { _igSteps?.Dispose(); } catch (Exception) { }
            _igSteps = null;
            bool had = _igObject != null;
            _igBand?.Release();
            _smSerial = -1; _smSource = null; _smChoice = null;
            _igBand = null;
            try { if (_igObject != null) UnityEngine.Object.Destroy(_igObject); } catch (Exception) { }
            try { if (_igSettings != null) UnityEngine.Object.Destroy(_igSettings); } catch (Exception) { }
            try { if (had) Plugin.L.LogInfo("In-FM goal (lab): removed (" + why + ")."); } catch (Exception) { }
            _igObject = null;
            _igSettings = null;
            _mvGoal.Detach();
            _igHolder = _igCard = _igMainRow = _igBandClip = _igBandInner = _igPartLayer = null;
            _igBandHero = _igBandWho = _igBandMeta = _igBandScore = _igMinute = _igSideH = _igSideA = null;
            _igBandHeroCache = _igBandWhoCache = _igBandMetaCache = _igBandScoreCache = _igMinText = null;
            _igRawName = _igRawAssist = _igRawMin = _igGoalPeriod = null;
            _igNextLook = DateTime.MinValue;
            _igClose = null;
            _igCloseHandler = null;
            _igHover.Clear();
            _igHot = _igLmbWasDown = _igDismissAsk = false;
            _igMode = IgMode.None;
        }

        // Switch and web payloads are resolved on the panel thread. No UI work on the HTTP thread.
        private readonly record struct SkinParts(string Scorer, string Pp, string Top, string Goal, string Cap, string Other)
        {
            public string Get(string part) => part switch {
                "scorer" => Scorer, "pp" => Pp, "top" => Top,
                "goal" => Goal, "cap" => Cap, "other" => Other, _ => null
            };
        }
        private SkinParts _skinSwitch, _skinPush;
        private bool _styleFeed;
        private SkinParts _skinIds = new("muk", "muk", "muk", "muk", "muk", "muk");

        private static string SkinWord(string id) => id?.ToLowerInvariant() switch {
            "bcast" => "bcast", "sprint" => "sprint", "folio" => "folio", "orbit" => "orbit",
            "muk" => "muk", _ => null
        };

        private static string EffectWord(string id) => !string.IsNullOrEmpty(id) && SkinWord(id) == null ? id : null;

        private string PieceId(string part) => _skinIds.Get(part) ?? _setsActiveId;

        private bool PieceStock(string part) => PieceId(part) == "muk";

        private InFmLook PieceLook(string part) => PieceId(part) switch {
            "muk" => _weblookOn ? InFmLook.StockWeb : InFmLook.Stock,
            "bcast" => InFmLook.Bcast, "sprint" => InFmLook.Sprint,
            "folio" => InFmLook.Folio, "orbit" => InFmLook.Orbit, _ => _igLook
        };

        private string ResolveSkinPart(string part)
        {
            var sent = _skinPush.Get(part);
            var value = string.IsNullOrEmpty(sent) ? _skinSwitch.Get(part) : sent;
            return SkinWord(value) ?? _setsActiveId;
        }

        private void ApplyWornStyles(string setId, bool hasParts, SkinParts parts)
        {
            if (!_styleFeed && !_setsOn && !_partsOn) return;
            bool changed = false;
            if (setId != null && setId != _setsPushId) { _setsPushId = setId; changed = true; }
            if (hasParts && _skinPush != parts)
            {
                bool fxChanged = EffectWord(parts.Goal) != EffectWord(_skinPush.Goal)
                    || EffectWord(parts.Top) != EffectWord(_skinPush.Top);
                _skinPush = parts; changed = true;
                // Legacy effects remain in their own allow-list. Never send palette names to that renderer.
                if (fxChanged) ApplyInFmPushParts(EffectWord(parts.Goal) ?? "", EffectWord(parts.Top) ?? "");
            }
            if (changed) UpdateInFmSet(_setsOn);
        }

        internal void ApplyInFmPushSet(string setId)
        {
            _setsPushId = string.IsNullOrWhiteSpace(setId) ? null : setId;
            UpdateInFmSet(_setsOn);
        }

        private void UpdateInFmSet(bool on, bool shellChanged = false)
        {
            _setsOn = on;
            // Both save paths request the existing main-thread poll. Do not discard that
            // notification at kick-off. Expensive cold builders still use their own gates.
            var before = _setsActiveId;
            var set = _styleFeed || on ? _setsPushId ?? (on ? _setsSwitchId : null) : null;
            _igLook = InFmLook.FromName(set, out _setsActiveId, _weblookOn);
            string family = InFmCfg.GoalLook;
            if (_setsActiveId == "muk")
            {
                // A deliberate A–G choice wins over the app default until the next app theme change.
                // The shell stays mounted. Piece overrides and purchased sets still take precedence.
                if (InFmCfg.GetBool("ui", "panelFamily", false))
                {
                    _igLook = InFmLook.FamilyById(family);
                    _setsActiveId = family;
                }
                else if (_sevenId != null)
                {
                    _igLook = InFmLook.Seven(_sevenId);
                    _setsActiveId = _sevenId;
                }
            }
            else if (!_igLook.Modern) _igLook = InFmLook.Seven(_setsActiveId);
            bool frameChanged = shellChanged || before != _setsActiveId;
            if (frameChanged)
            {
                _sevenLook = _sevenId == null ? default : _igLook;
                _sevenMark = _igLook.Light || _igLook.Family || !_igLook.TintedSeven
                    ? _igLook.Cell : InFmLook.SevenMark(_setsActiveId);
            }
            var prev = _skinIds;
            var next = new SkinParts(ResolveSkinPart("scorer"), ResolveSkinPart("pp"), ResolveSkinPart("top"),
                                     ResolveSkinPart("goal"), ResolveSkinPart("cap"), ResolveSkinPart("other"));
            bool changed = family != _familyId;
            bool groundChanged = changed && (family == "g" || _familyId == "g");
            if (prev == next && !changed && !frameChanged) return;
            _skinIds = next;
            _familyId = family;

            // A family change uses the normal band/scorer polls, which preserve
            // the active incident and its expiry. No cfgSig invalidation or replay.
            if (prev.Goal != next.Goal)
            {
                RefreshGoalLook();
                if (_igBand is { Ready: true, Styled: true }) LayoutR3Band();
            }
            if (prev.Other != next.Other) RefreshOtherLook();
            if (prev.Other != next.Other || (changed && PieceStock("other")))
            {
                RefreshResultLook();
                RefreshPkLook();
            }
            bool top = prev.Top != next.Top || (changed && PieceStock("top"));
            bool capChanged = prev.Cap != next.Cap || (groundChanged && PieceStock("cap"));
            if (top || capChanged) RefreshPushLook(top, capChanged);
            if (prev.Top != next.Top && _barObject != null)
            {
                HideInFmBar("board palette");
                _barNextLook = _barRetryAt = default;
            }
            if (_infoObject != null && (groundChanged || prev.Top != next.Top))
            {
                HideInFmInfo("board palette");
                _infoNextData = _infoRetryAt = default;
            }
            if (prev.Pp != next.Pp || (changed && PieceStock("pp"))) RefreshPpLook();
            if (prev.Scorer != next.Scorer) RefreshScorerLook();
            if (!frameChanged) return;
            // Refresh surviving views without clearing the incident, close state or spoiler delay.
            if (_subObject != null) DropSubView();
            if (_luObject != null) HideInFmLineup("board palette");
            if (_coinObject != null) DestroyCoinDocument("board palette");
            if (_moObject != null) DestroyMonthDocument("board palette");
            if (_ifObject != null) ApplyStripGoalLook();
            RefreshQuickPalette();
            RefreshRecapPalette();
            RefreshDeskFrames();
            if (_flowBox != null && LiveMatch.CardNow is { } card)
            {
                var expiry = _flowEnd;
                CloseFlow();
                if (DateTime.UtcNow < expiry)
                {
                    DrawFlow(DateTime.UtcNow, card.MineHome);
                    _flowEnd = expiry;
                }
            }
            DirtySeven();
        }

        private InFmLook GoalChrome() => FamilyLook("goal");

        private void RefreshGoalLook()
        {
            // The queued builder can be between yields. Its final step applies the latest palette again.
            if (_igBandInner == null || _igBandMeta == null || _igBand?.Ready != true) return;
            ApplyBandPalette();
            if (_igClose != null) {
                var chrome = GoalChrome();
                _igClose.style.backgroundColor = new StyleColor(chrome.CloseBg);
                _igClose.style.color = new StyleColor(chrome.Dim);
                _igClose.style.borderTopColor = _igClose.style.borderBottomColor = _igClose.style.borderLeftColor = _igClose.style.borderRightColor = new StyleColor(chrome.Border);
            }
        }

        private void StyleWebCard(VisualElement box, InFmLook look, Color edge, float edgeW = 4f, float rad = 3f) {
            box.style.backgroundColor = new StyleColor(look.Bg);
            box.style.borderTopWidth = box.style.borderRightWidth = box.style.borderBottomWidth = new StyleFloat(1f);
            box.style.borderTopColor = box.style.borderRightColor = box.style.borderBottomColor = new StyleColor(look.Border);
            box.style.borderLeftWidth = new StyleFloat(edgeW); box.style.borderLeftColor = new StyleColor(edge);
            if (look.Broadcast7 || look.Overlay) {
                box.style.borderTopColor = new StyleColor(look.Accent);
                box.style.borderTopWidth = new StyleFloat(2f);
            }
            Round(box, _sevenId != null && look.Id == _sevenId ? _sevenLook.Radius : rad);
        }
        private static void StyleWebMinPill(Label lbl, InFmLook look, bool active = true) {
            lbl.style.backgroundColor = new StyleColor(active ? look.Accent : look.CloseBg);
            lbl.style.color = new StyleColor(active ? (look.Light ? Color.white : new Color(0.08f, 0.06f, 0.04f, 1f)) : look.Dim);
            Round(lbl, 2.5f); Pad(lbl, 7f, 1f);
        }
        private static void StyleWebColBand(VisualElement row, InFmLook look) {
            row.style.minHeight = new StyleLength(21f); Round(row, 3f); Pad(row, 5f, 1f);
            row.style.backgroundColor = new StyleColor(new Color(look.Text.r, look.Text.g, look.Text.b, 0.06f));
        }
        private static void StyleWebHairlineRow(VisualElement row, InFmLook look) {
            row.style.borderBottomWidth = new StyleFloat(1f);
            row.style.borderBottomColor = new StyleColor(new Color(look.Divider.r, look.Divider.g, look.Divider.b, 0.55f));
        }
        private void LogInFmWeblookMinute(DateTime now) {
            if (_weblookLogAt == DateTime.MinValue) { _weblookLogAt = now; return; }
            if ((now - _weblookLogAt).TotalSeconds < 60) return;
            if (_weblookOn && _weblookFrames > 0) {
                double avgUs = _weblookTicks * 1e6 / Stopwatch.Frequency / Math.Max(1, _weblookFrames);
                Plugin.L.LogInfo($"In-FM weblook (lab) last minute: frames {_weblookFrames}, checks {_weblookChecks}, our work avg {avgUs:0.0} µs/frame.");
            }
            _weblookLogAt = now; _weblookTicks = _weblookChecks = _weblookFrames = 0;
        }

        private void RebuildInFmForSet()
        {
            try
            {
                if (_igObject != null) HideInFmGoal("set change");
                if (_barObject != null) HideInFmBar("set change");
                if (_infoObject != null) HideInFmInfo("set change");
                if (_scorerObject != null) DestroyScorerDocument("set change");
                if (_subObject != null) DropSubView();
                if (_ppObject != null) HideInFmPp("set change");
                if (_htObject != null) HideInFmHt("set change");
                if (_ftObject != null) { bool was = _ftActive; HideInFmFt("set change"); if (was) _ftShownKey = null; }
                if (_moveOn) { if (_ifObject != null) HideInFm("set change"); if (_ipObject != null) HideInFmPush("set change"); }
                if (_moObject != null) DestroyMonthDocument("set change");
                if (_ogBox != null) DestroyOtherView();
                if (_luObject != null) HideInFmLineup("set change");
                if (_pkObject != null) HideInFmPk("set change");
            }
            catch (Exception) { }
        }

        private void ApplyStripGoalLook()
        {
            if (_ifAppliedSet == _setsActiveId || _ifStrip == null || _ifGoal == null) return;
            _ifAppliedSet = _setsActiveId; var look = _igLook;
            _ifStrip.style.backgroundColor = _ifGoal.style.backgroundColor = new StyleColor(look.Bg);
            if (_weblookOn) { Round(_ifStrip, 3f); Round(_ifGoal, 3f); _ifGoal.style.borderLeftWidth = new StyleFloat(4f); }
            _ifStrip.style.borderTopColor = _ifStrip.style.borderBottomColor = _ifStrip.style.borderLeftColor = _ifStrip.style.borderRightColor = new StyleColor(look.Border);
            _ifGoal.style.borderTopColor = _ifGoal.style.borderRightColor = _ifGoal.style.borderBottomColor = new StyleColor(look.Border);
            if (_ifTag != null) _ifTag.style.color = new StyleColor(look.Accent);
            if (_ifClock != null) _ifClock.style.color = new StyleColor(look.Dim);
            if (_ifScore != null) _ifScore.style.color = new StyleColor(look.Text);
            if (_ifGoalScore != null) _ifGoalScore.style.color = new StyleColor(look.Text);
            if (_ifGoalWho != null) _ifGoalWho.style.color = new StyleColor(look.Dim);
        }

        private void LogInFmSetsMinute(DateTime now)
        {
            if (_setsLogAt == DateTime.MinValue) { _setsLogAt = now; return; }
            if ((now - _setsLogAt).TotalSeconds < 60) return;
            if (_setsOn)
            {
                long fr = Math.Max(1, Time.frameCount - _setsFrame0);
                double perUs = _setsTicks * 1e6 / Stopwatch.Frequency, avgUs = perUs / fr, chkUs = _setsChecks > 0 ? perUs / _setsChecks : 0.0;
                Plugin.L.LogInfo($"In-FM sets (lab) last minute: set '{_setsActiveId}', checks {_setsChecks} ({chkUs:0} µs each), frames {fr}, our work avg {avgUs:0.00} µs/frame.");
            }
            _setsLogAt = now; _setsTicks = _setsChecks = 0; _setsFrame0 = Time.frameCount;
        }

        private void LogInFmGoalMinute(DateTime now)
        {
            if (_igLogAt == DateTime.MinValue) { _igLogAt = now; return; }
            if ((now - _igLogAt).TotalSeconds < 60) return;
            if (_igOn && _igFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM goal (lab) last minute: frames {_igFrames}, shown {_igShownFrames}, text updates {_igUpdates}, goals {_igGoals}, " +
                    $"our work avg {_igTicks * 1e6 / f / _igFrames:0.0} µs/frame, worst {_igTicksMax * 1000.0 / f:0.00} ms, build {(_igCreateMs < 0 ? "-" : _igCreateMs.ToString("0.0"))} ms.");
            }
            _igLogAt = now;
            _igTicks = _igTicksMax = _igFrames = _igUpdates = _igGoals = _igShownFrames = 0;
        }

        private static string ScoreText(int score) =>
            score < 0 ? "-" : score < SmallNumbers.Length ? SmallNumbers[score] : score.ToString(CultureInfo.InvariantCulture);

        private static string ShortClub(string club)
        {
            if (string.IsNullOrWhiteSpace(club)) return "?";
            club = club.Trim();
            return club.Length <= 12 ? club : club.Substring(0, 11) + "…";
        }

        private static readonly string[] SideSuffix = { " 시티", " 유나이티드", " 타운", " 로버스", " 원더러스", " 앨비언", " 알비온", " 카운티", " 웬즈데이", " City", " United", " Town", " Rovers", " Wanderers", " Albion", " County", " FC", " AFC" };
        private static string SideClub(string club)
        {   // '브래드포드 시티' → '브래드포드' (like the web gwCalmHtml sn()), then the 12-char cap
            if (string.IsNullOrWhiteSpace(club)) return "";
            string c = club.Trim();
            foreach (var x in SideSuffix)
                if (c.Length > x.Length + 2 && c.EndsWith(x, StringComparison.OrdinalIgnoreCase)) { c = c.Substring(0, c.Length - x.Length); break; }
            return ShortClub(c);
        }

        private static string ShortPerson(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return "";
            name = name.Trim();
            return name.Length <= 20 ? name : name.Substring(0, 19) + "…";
        }

        private static string FormatOwnGoal(string name)
        {
            string person = ShortPerson(name);
            return person.Length == 0 ? "자책골" : person + " (자책골)";
        }

        private static bool IsPreKick(string min)
        {
            if (string.IsNullOrWhiteSpace(min)) return true;
            foreach (char ch in min) if (ch >= '1' && ch <= '9') return false;
            return true;
        }

        private static string CardMinute(string raw, string period = null)
        {
            string t = raw?.Trim() ?? "";
            if (FmClockRx.IsMatch(t) && int.TryParse(t.Substring(0, t.IndexOf(':')), out int mm))
            {
                string kp = FormatFixedKoreanPeriod(period, t);
                int reg = kp == "전반" ? 45 : kp == "후반" ? 90 : kp == "연장 전반" ? 105 : kp == "연장 후반" ? 120 : 0, n = mm + 1;
                var ci = System.Globalization.CultureInfo.InvariantCulture;
                return reg > 0 && n > reg ? reg.ToString(ci) + "+" + (n - reg).ToString(ci) + "′" : n.ToString(ci) + "′";
            }
            return FormatMinute(raw);
        }

        private static string FormatMinute(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return "";
            string t = raw.Trim();
            int end = t.Length;
            while (end > 0 && (t[end - 1] == '\'' || t[end - 1] == '′' || t[end - 1] == '분' || char.IsWhiteSpace(t[end - 1]))) end--;
            if (end <= 0) return "";
            if (t.IndexOf(' ') < 0) return end == t.Length ? t + "′" : t.Substring(0, end) + "′";
            var sb = new System.Text.StringBuilder(end + 1);
            for (int i = 0; i < end; i++)
            {
                if (!char.IsWhiteSpace(t[i])) sb.Append(t[i]);
            }
            sb.Append('′');
            return sb.ToString();
        }

        private static string ParseLastScorer(string scorers)
        {
            if (string.IsNullOrWhiteSpace(scorers)) return "";
            var parts = scorers.Split(ScorerSeparators, StringSplitOptions.RemoveEmptyEntries);
            bool sawOg = false;
            for (int i = parts.Length - 1; i >= 0; i--)
            {
                string part = parts[i].Trim();
                if (part.Length == 0) continue;
                if (part.IndexOf("og", StringComparison.OrdinalIgnoreCase) >= 0
                    || part.IndexOf("o.g", StringComparison.OrdinalIgnoreCase) >= 0
                    || part.IndexOf("own", StringComparison.OrdinalIgnoreCase) >= 0
                    || part.IndexOf("자책", StringComparison.OrdinalIgnoreCase) >= 0)
                {
                    sawOg = true;
                }
                string cleaned = StripScorerMinutes(part);
                if (cleaned.Length > 0)
                {
                    return sawOg ? FormatOwnGoal(cleaned) : ShortPerson(cleaned);
                }
            }
            return "";
        }

        private static string StripScorerMinutes(string token)
        {
            int paren = token.IndexOf('(');
            string head = (paren > 0 ? token.Substring(0, paren) : paren == 0 ? "" : token).Trim();
            int end = head.Length;
            while (end > 0)
            {
                char ch = head[end - 1];
                if (char.IsDigit(ch) || ch == '\'' || ch == '′' || ch == '+' || ch == ':' || char.IsWhiteSpace(ch)) end--;
                else break;
            }
            if (end <= 0) return "";
            string candidate = head.Substring(0, end).Trim();
            if (candidate.Equals("pen", StringComparison.OrdinalIgnoreCase)
                || candidate.Equals("pk", StringComparison.OrdinalIgnoreCase)
                || candidate.Equals("og", StringComparison.OrdinalIgnoreCase)
                || candidate.Equals("o.g.", StringComparison.OrdinalIgnoreCase))
            {
                return "";
            }
            for (int i = 0; i < candidate.Length; i++)
            {
                if (char.IsLetter(candidate[i])) return candidate;
            }
            return "";
        }

        private static int FirstMinuteNumber(string raw)
        {
            if (string.IsNullOrEmpty(raw)) return -1;
            int n = 0;
            bool any = false;
            for (int i = 0; i < raw.Length; i++)
            {
                char c = raw[i];
                if (char.IsDigit(c)) { n = n * 10 + (c - '0'); any = true; }
                else if (any) break;
            }
            return any ? n : -1;
        }

        private static bool IsHalfTimePeriod(string period)
        {
            if (string.IsNullOrWhiteSpace(period)) return false;
            if (VizFm.IsHalfTime(period)) return true;
            string p = period.Trim();
            return p.Equals("HT", StringComparison.OrdinalIgnoreCase)
                || p.Equals("ExtraTimeHalfTime", StringComparison.OrdinalIgnoreCase)
                || p.Equals("하프타임", StringComparison.Ordinal)
                || p.Equals("전반 종료", StringComparison.Ordinal)
                || p.Equals("전반종료", StringComparison.Ordinal)
                || p.Equals("연장 하프타임", StringComparison.Ordinal);
        }

        private static bool IsFullTimePeriod(string period)
        {
            if (string.IsNullOrWhiteSpace(period)) return false;
            string p = period.Trim();
            return p.Equals("FullTime", StringComparison.OrdinalIgnoreCase)
                || p.Equals("Full-Time", StringComparison.OrdinalIgnoreCase)
                || p.Equals("Full Time", StringComparison.OrdinalIgnoreCase)
                || p.Equals("FT", StringComparison.OrdinalIgnoreCase)
                || p.Equals("AfterExtraTime", StringComparison.OrdinalIgnoreCase)
                || p.Equals("AfterPenalties", StringComparison.OrdinalIgnoreCase)
                || p.Equals("경기 종료", StringComparison.Ordinal)
                || p.Equals("경기종료", StringComparison.Ordinal);
        }

        private static bool IsMatchFinished(bool done, string period, string clock)
        {
            if (IsFullTimePeriod(period)) return true;
            if (!done) return false;
            if (!string.IsNullOrEmpty(period)
                && (period.IndexOf("full", StringComparison.OrdinalIgnoreCase) >= 0
                    || period.IndexOf("extra", StringComparison.OrdinalIgnoreCase) >= 0
                    || period.IndexOf("penalt", StringComparison.OrdinalIgnoreCase) >= 0
                    || period.IndexOf("shoot", StringComparison.OrdinalIgnoreCase) >= 0
                    || period.IndexOf("종료", StringComparison.Ordinal) >= 0
                    || period.IndexOf("연장", StringComparison.Ordinal) >= 0
                    || period.IndexOf("승부", StringComparison.Ordinal) >= 0))
            {
                return true;
            }
            int min = FirstMinuteNumber(clock);
            return min >= 80;
        }
    }
}

