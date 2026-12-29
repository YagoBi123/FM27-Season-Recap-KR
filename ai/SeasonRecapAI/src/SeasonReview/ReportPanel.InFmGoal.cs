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
                case "manga": case "arcade": case "depart": case "najeon": case "jersey":
                case "alley": case "snack": case "bill": case "groovy":
                case "crst": case "hanji": case "dlab": case "metro":
                case "isle": case "nova":
                    canonical = id.Trim().ToLowerInvariant(); return ConceptById(canonical, 0x9a142c);
                case var worn when CompArt.Of(worn) != null: canonical = worn; return ConceptById(worn, 0);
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
        private enum IgMode : byte { None = 0, Var = 2, Band = 3, BandPullback = 4, Moment = 5, Check = 6 }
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

        // goal-stay-v3 (jacob 12-22 "goal 너무빨리사라진다"): the times below are how long the finished plate stands still. Coming in (the last
        // digit lands at 1.05 s) and going out are added on top. "길게" in the settings (10) keeps every plate three seconds longer.
        // goal-stay-v4 (jacob 12-22 "골이랑 선수카드 2초씩 더 늘리자"): two seconds more on each; the coin-shop scenes use the same times.
        private const double GoalStill = 6.0, SpecialStill = 6.5, AgainstStill = 5.0, PlateIn = 1.05, SpecialIn = 1.25;
        private double PlateOut => GoalLabOn && !GoalFxActive ? LabLeave : 0.2;
        private double GoalTotalNow()
        {
            if (_gtUp) return 3600;   // goal-place-v1: the sample stays until it is put away
            double more = _igBandHold >= 10 ? 3.0 : 0.0;
            if (_igMode == IgMode.Moment) return _igBand?.Lab?.Ready == true ? (GoalFxActive ? GoalFxIn : LabPre(_igBand.Lab.Kind) + SpecialIn) + SpecialStill + PlateOut + more : 4.5;
            if (_igMode == IgMode.BandPullback) return IgBandPullback;
            if (_igMode == IgMode.Check) return VarPlateTotal;   // goal-var-v1
            if (_igMode == IgMode.Var) return GoalFxActive ? GoalFxIn + 1.6 : IgVarTotal;
            return (GoalFxActive ? GoalFxIn : PlateIn) + (_igTheirs ? AgainstStill : GoalStill) + PlateOut + more;
        }

        // Once a plate is on screen only a goal taken back, a newer goal, leaving the match or the user's own click ends it early.
        // One line when it comes up and one with the reason when it goes.
        private bool _igPlateUp;
        private DateTime _igNoCardAt;
        private bool GoalPlateUp => _igPlateUp && _igMode is IgMode.Band or IgMode.Moment or IgMode.Var or IgMode.Check && _igBind is GoalBind.None or GoalBind.Refresh;
        private string GoalPlateName => _igMode == IgMode.Var ? "cancelled" : _igMode == IgMode.Check ? "VAR " + _igBand?.Lab?.Text : _igTheirs ? "against " + _foeWord : _igMode == IgMode.Moment ? "special " + _igBand?.Lab?.Text : "goal";
        private void GoalPlateShown()
        {
            if (_igMode == IgMode.Moment) LatchClubGoal();
            if (_igMode is IgMode.Var or IgMode.Check) StopClubLead();
            _igPlateUp = true;
            CentreGoal();
            try { Plugin.L.LogInfo(FormattableString.Invariant($"[goal-plate] up · {GoalPlateName} · {_igHs}-{_igAs} · for {GoalTotalNow():0.0} s · replay {GoalReplay}")); } catch (Exception) { }
        }
        private void GoalPlateGone(string why)
        {
            StopClubLead();
            if (!_igPlateUp) return;
            _igPlateUp = false;
            try { Plugin.L.LogInfo(FormattableString.Invariant($"[goal-plate] gone · {GoalPlateName} · after {(DateTime.UtcNow - _igShownAt).TotalSeconds:0.0} of {GoalTotalNow():0.0} s · {why}")); } catch (Exception) { }
        }
        private void DropUnseenGoal(string why) { if (_igMode != IgMode.None && !GoalPlateUp) DismissInFmGoal(why); }

        private GameObject _igObject;
        private PanelSettings _igSettings;
        private VisualElement _igHolder, _igCard, _igDrag, _igBandClip, _igBandInner, _igMainRow;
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
        private static Color CfgBg(Color bg, string piece) => InFmCfg.HasJson ? new Color(bg.r, bg.g, bg.b, Mathf.Clamp01(bg.a * InFmCfg.AlphaFactor(piece))) : bg;
        private Button _igClose;
        private Il2CppSystem.Action _igCloseHandler;
        private readonly List<object> _igHover = new();
        private bool _igHot, _igLmbWasDown, _igDismissAsk;

        private InFmLook _igLook = InFmLook.Muk;
        private bool _igOn;
        private bool _infoOn, _scorerOn, _ppOn;
        private string _igPlace = "c", _infoPlace = "tr", _scorerPlace = "tl";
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
                    _mvGoal.Tick(this, "", _igMode == IgMode.Band || _igMode == IgMode.Var || _igMode == IgMode.Moment || _igMode == IgMode.Check, _igDismissAction ??= () => DismissInFmGoal("closed by the user"));
                // Close button (×): only polls Win32 mouse state while the pointer is actually over ×.
                if (_igDismissAsk)
                {
                    _igDismissAsk = false;
                    Plugin.L.LogInfo("In-FM goal (lab): closed by × (click).");
                    DismissInFmGoal("closed by the user");
                }
                else if (_igMode != IgMode.None && (_igHot || _igLmbWasDown))
                {
                    bool lmbDown = IsDown(VkLButton) && GameHasFocus();
                    if (_igHot && _igLmbWasDown && !lmbDown)
                    {
                        _igHot = _igLmbWasDown = false;
                        Plugin.L.LogInfo("In-FM goal (lab): closed by × (pointer up).");
                        DismissInFmGoal("closed by the user");
                    }
                    else
                    {
                        _igLmbWasDown = lmbDown;
                    }
                }

                if (TickGoalPlacing(now)) return;
                if (_igObject != null && _igSteps == null && !_open && now < _igNextLook)
                {
                    AnimateInFmGoal(now);
                    return;
                }

                var card = LiveMatch.CardNow;
                if (card == null)
                {
                    if (GoalPlateUp)
                    {
                        // One missed match read must not take the plate away; a match really left does, a second later.
                        if (_igNoCardAt == default) _igNoCardAt = now;
                        if ((now - _igNoCardAt).TotalSeconds < 1) { AnimateInFmGoal(now); return; }
                        DismissInFmGoal("match left");
                    }
                    if (_igBind != GoalBind.None) DismissInFmGoal("match left");
                    if (Parked(KickPart.Goal)) return;
                    if (_igObject != null || _igSteps != null) HideInFmGoal("no live match");
                    _igHomeRaw = _igAwayRaw = null;
                    _igHs = _igAs = -1;
                    _igCounts.Clear(); _igTheirCounts.Clear(); _igDip.Clear();
                    _igMode = IgMode.None;
                    return;
                }

                var c = card.Value;
                _igNoCardAt = default;

                // Recap panel (Ctrl+F6) open: hide immediately and keep baseline score synced so closing it never replays old goals.
                if (_open)
                {
                    if (_igMode != IgMode.None) DismissInFmGoal("recap opened");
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
                    if (_igTheirs && _igMode == IgMode.Band)   // opp-goal-only-v1b: no scorer card on a goal against → the band always pumps its own crest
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
            if (!channel && !_igOn && !_scorerOn && !_ppOn && !DeskEnabled &&
                !_subcardOn && !_pktrackOn && !_recapOn && !_barsOn) return;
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
                (_releaseFullTime || LiveMatchOver(m.done, m.period, m.time));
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
                _infoNextData = _ppNextData = _ipNextLook = default;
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
        /// Format: <c>1|0 [tc|tr|bl] [goal] [info] [pp] ...</c>.
        /// </summary>
        private bool _subTheirs = true, _goalTheirs = true, _goalOurs = true;   // goal-foe-v1: the scene for our goals can be off on its own too
        private HashSet<string> _infmNamed = new(StringComparer.OrdinalIgnoreCase);
        private bool InFmExtraOn(string word) => !_infmNamed.Contains("-" + word);
        private bool _ifMasterOffSaid;
        internal static volatile bool InFmRecapWanted;
        private bool _comProbe, _fmColProbe, _fmModalProbe;
        private void SyncInFmSwitches()
        {
            long st0 = Stopwatch.GetTimestamp();
            bool subcardOn = Plugin.InFmSubcard?.Value == true;
            bool goalOn = Plugin.InFmGoal?.Value == true;
            bool infoOn = false, boardOn = true, scorerOn = Plugin.InFmScorer?.Value == true, ppOn = Plugin.InFmPp?.Value == true;
            bool pushOn = Plugin.InFmPush?.Value == true, mcardOn = Plugin.InFmMcard?.Value == true, noticeOn = Plugin.InFmNotice?.Value == true;
            bool setsOn = Plugin.InFmSets?.Value == true, capOn = Plugin.InFmCap?.Value == true, recapOn = Plugin.InFmRecap?.Value == true, moveOn = !_moveBroken, fmmodalOn = Plugin.InFmFmmodal?.Value == true, partsOn = Plugin.InFmParts?.Value == true, monthOn = Plugin.InFmMonth?.Value == true, weblookOn = Plugin.InFmWeblook?.Value == true, pktrackOn = Plugin.InFmPktrack?.Value == true;
            bool subTheirs = true, goalTheirs = true, goalOurs = true;
            string explicitPlace = null, setWord = null, partGoalWord = null, partTopWord = null;
            string partScorer = null, partPp = null, partCap = null, partOther = null;
            int delay = 0; bool hasDelay = false;
            int cfgSig = 0;
            bool uiHover = true, uiThin = true, fmBottom = false, hasSwitchFile = false;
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
                        hasSwitchFile = true;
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
                            else if (w.Equals("tc", StringComparison.OrdinalIgnoreCase)) explicitPlace = "tc";
                            else if (w.Equals("tr", StringComparison.OrdinalIgnoreCase)) explicitPlace = "tr";
                            else if (w.Equals("bl", StringComparison.OrdinalIgnoreCase)) explicitPlace = "bl";
                            else if (w.Length > 1 && (w[0] == 'd' || w[0] == 'D') && int.TryParse(w.Substring(1), out var dsec)) { delay = Math.Max(0, Math.Min(30, dsec)); hasDelay = true; }
                            else if (w.StartsWith("set=", StringComparison.OrdinalIgnoreCase) && w.Length > 4) setWord = w.Substring(4);
                            else if (w.StartsWith("part.goal=", StringComparison.OrdinalIgnoreCase) && w.Length > 10) partGoalWord = w.Substring(10);
                            else if (w.StartsWith("part.top=", StringComparison.OrdinalIgnoreCase) && w.Length > 9) partTopWord = w.Substring(9);
                            else if (w.StartsWith("part.scorer=", StringComparison.OrdinalIgnoreCase)) partScorer = SkinWord(w.Substring(12));
                            else if (w.StartsWith("part.pp=", StringComparison.OrdinalIgnoreCase)) partPp = SkinWord(w.Substring(8));
                            else if (w.StartsWith("part.cap=", StringComparison.OrdinalIgnoreCase)) partCap = SkinWord(w.Substring(9));
                            else if (w.StartsWith("part.other=", StringComparison.OrdinalIgnoreCase)) partOther = SkinWord(w.Substring(11));
                            else named.Add(w);
                        }
                        // Removed words and diagnostic flags cannot turn other pieces off.
                        bool has = false;
                        foreach (var item in QuickItems) if (named.Contains(item.Id)) { has = true; break; }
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
                        goalOn = On("goal", goalOn); infoOn = master && named.Contains("info"); boardOn = master && InFmExtraOn("board"); scorerOn = On("scorer", scorerOn); ppOn = On("pp", ppOn);
                        pushOn = On("push", pushOn); mcardOn = On("mcard", mcardOn); noticeOn = On("notice", noticeOn); capOn = On("cap", capOn); recapOn = On("recap", recapOn); moveOn = master && !_moveBroken; fmmodalOn = On("fmmodal", fmmodalOn);
                        partsOn = On("parts", partsOn) || (master && (partGoalWord != null || partTopWord != null || partScorer != null || partPp != null || partCap != null || partOther != null));
                        monthOn = On("month", monthOn);
                        subTheirs = InFmExtraOn("subtheirs");
                        goalTheirs = InFmExtraOn("goaltheirs");
                        weblookOn = On("weblook", weblookOn);
                        pktrackOn = On("pktrack", pktrackOn);
                        uiHover = InFmExtraOn("hoverbtn"); uiThin = InFmExtraOn("thinhead"); InFmFmText = InFmExtraOn("fmtext"); fmBottom = master && named.Contains("hidebottom");
                        cfgSig = (InFmExtraOn("ppbody") ? 1 : 0) + (InFmExtraOn("ppinj") ? 2 : 0);
                        setsOn = master && (named.Contains("sets") || setWord != null || setsOn);
                        InFmOwnPanels = named.Contains("ownpanels");
                        InFmBottomProbe = named.Contains("fbprobe");   // probe-off-v1
                    }
                }
            }
                if (InFmCfg.TakePlaceReset("subcard")) { _mvSub.ForgetPlace(); DropSubView(); }
                if (InFmCfg.TakePlaceReset("pktrack")) { _mvPk.ForgetPlace(); HideInFmPk("reset"); }
                if (InFmCfg.TakePlaceReset("goal")) { _mvGoal.ForgetPlace(); HideInFmGoal("reset"); }
                // No kit switch is required for normal use. An explicit off in either
                // active settings source still suppresses the default information panel.
                if (labMaster || !hasSwitchFile) InFmCfg.ReloadFromDisk();
                // Partial saves can hold info preferences before the first master switch write.
                if ((labMaster || !hasSwitchFile) && !InFmCfg.MasterOn && !InFmCfg.MasterExplicitlyOff)
                {
                    infoOn = InFmCfg.GetBool("info", "on", infoOn);
                    boardOn = InFmCfg.GetBool("board", "on", boardOn);
                    explicitPlace = InFmCfg.GetStr("info", "place", explicitPlace);
                }
                if (!hasSwitchFile && InFmCfg.MasterExplicitlyOff)
                {
                    goalOn = infoOn = boardOn = scorerOn = ppOn = subcardOn = pktrackOn = false;
                    mcardOn = noticeOn = capOn = recapOn = pushOn = monthOn = false;
                    moveOn = partsOn = setsOn = weblookOn = false;
                }
                if ((labMaster || !hasSwitchFile) && InFmCfg.MasterOn)
                {
                    goalOn = InFmCfg.PieceOn("goal"); infoOn = InFmCfg.PieceOn("info"); boardOn = InFmCfg.PieceOn("board"); scorerOn = InFmCfg.PieceOn("scorer"); ppOn = InFmCfg.PieceOn("pp");
                    // take-out-v1: a board just switched on (따로, or its own switch) and last put away small opens at its usual place.
                    if (_recSeen && infoOn && !_infoPicked) { if (_arOn) _mvInfo.WakeForArrange(); else _mvInfo.TakeOut(); }
                    if (_recSeen && ppOn && !_ppPicked) { if (_arOn) _mvPp.WakeForArrange(); else _mvPp.TakeOut(); }
                    _recSeen = true; _infoPicked = infoOn; _ppPicked = ppOn;
                    mcardOn = InFmCfg.PieceOn("mcard"); noticeOn = InFmCfg.PieceOn("notice"); capOn = InFmCfg.PieceOn("cap"); recapOn = InFmCfg.PieceOn("recap");
                    bool HasSwitch(string id) => InFmCfg.GetStr(id, "on", null) != null;
                    if (HasSwitch("subcard")) subcardOn = InFmCfg.PieceOn("subcard");
                    if (HasSwitch("pktrack")) pktrackOn = InFmCfg.PieceOn("pktrack");
                    if (InFmCfg.GetStr("ui", "fmmodal", null) != null) fmmodalOn = InFmCfg.GetBool("ui", "fmmodal", true);
                    uiHover = InFmCfg.GetBool("ui", "hover", true); uiThin = InFmCfg.GetBool("ui", "thin", true); fmBottom = InFmCfg.GetBool("ui", "bottom", false);
                    subTheirs = InFmCfg.GetBool("subcard", "theirs", subTheirs);
                    goalTheirs = InFmCfg.GetBool("goal", "theirs", InFmCfg.GetBool("scorer", "theirs", goalTheirs));
                    goalOurs = InFmCfg.GetBool("goal", "ours", true);
                    if (swNamed != null && swMt > DateTime.MinValue && InFmCfg.JsonOlderThan(swMt))
                    {   // switch-wins-v1: a kit switch written after the settings json decides the lab pieces it lists (and those it leaves out)
                        goalOn = swNamed.Contains("goal"); scorerOn = swNamed.Contains("scorer"); ppOn = swNamed.Contains("pp"); capOn = swNamed.Contains("cap");
                        subcardOn = swNamed.Contains("subcard"); pktrackOn = swNamed.Contains("pktrack");
                        fmBottom = swNamed.Contains("hidebottom");
                    }
                    pushOn = false; // Legacy catch-all. JSON card and notice switches are independent.
                    if (setWord == null || swMt == DateTime.MinValue || !InFmCfg.JsonOlderThan(swMt)) setWord = InFmCfg.SetId;
                    setsOn = !string.IsNullOrEmpty(setWord) && !setWord.Equals("muk", StringComparison.OrdinalIgnoreCase);
                    explicitPlace = InFmCfg.GetStr("info", "place", "tr");
                    cfgSig = HashCode.Combine(InFmCfg.GetInt("pp", "scale", 100), InFmCfg.GetInt("pp", "alpha", 2), InFmCfg.GetBool("pp", "cond", true), InFmCfg.GetBool("scorer", "season", true)) ^ (InFmCfg.GetStr("pp", "cols", "") ?? "").GetHashCode();
                    moveOn = !_moveBroken;
                }
            }
            catch (Exception) { if (InFmCost.AllOff) return; }
            if (!hasSwitchFile && !InFmCfg.MasterOn) fmBottom = InFmCfg.GetBool("ui", "bottom", false);
            fmBottom = false; // fb-off-v1
            string infoPlace = explicitPlace ?? "tr";
            void Say(bool now, bool was, string name, string where) { if (now != was) Plugin.L.LogInfo("In-FM " + name + ": " + (now ? "on" + (where != null ? " (" + where + ")" : "") : "off") + "."); }
            _subcardOn = subcardOn; _subTheirs = subTheirs;
            if (_goalTheirs && !goalTheirs)
            {
                if (_igTheirs) DismissInFmGoal("setting off");
                if (_scorerTheirs) DismissInFmScorer();
            }
            if (_goalOurs && !goalOurs && !_igTheirs) DismissInFmGoal("setting off");
            _goalTheirs = goalTheirs; _goalOurs = goalOurs; SyncFoeLook();
            Say(goalOn, _igOn, "goal", "c");
            string scorerPlace = InFmCfg.HasJson ? (InFmCfg.GetStr("scorer", "place7", null) ?? "tl") : "tl";   // scorer-tl-v1 (c20 PC: old json place "tc" from the small card put the R7 card top-centre): the R7 card reads its own key, default tl
            string capWhere = InFmCfg.GetStr("cap", "where", "board");
            _capOne = capWhere == "one";
            if (capWhere is not ("chat" or "solo")) capWhere = "board";
            // board-web-v1 (jacob 12-22): 정보판 자리 = 야고비 채팅 창. The page keeps building the deck (word
            // "boardchat") and the chat window draws it; nothing of the board is drawn in FM.
            // start-fm-v1 (jacob 12-24): a piece nobody put anywhere starts where InFmCfg.StartInFm says; a saved side always wins.
            // web-host-v1: but only while the page reports a Yagobi window that can draw it; otherwise the pieces stay in FM.
            bool webDef = InFmPushStore.WebHost;
            // web-host-v2 (PC 12-22: the stage window was alive but drew 0 boxes, so nothing showed anywhere): a web place the user picked
            // also falls back to FM while the page reports that no window is drawing it.
            InFmCfg.WebSides(webDef, boardOn, scorerOn, ref capWhere, out bool boardChat, out bool scorerChat);
            if (boardChat) boardOn = false;
            // sce3-glass-v1 (jacob 12-22): 득점 카드 자리 = 야고비 채팅 창 (only together with the web 정보판, whose
            // window part draws it). The page keeps the goal feed (word "scorerchat"); FM draws no scorer card.
            // per-piece-v2 (jacob 12-22 "하나하나 fm안 - 웹 정할 수 있게"): the card picks its own place; unset it follows a board that was picked.
            if (scorerChat) scorerOn = false;
            // chat-pp-v1: the chat window is showing the 선수 기록 strip right now, so the board in FM stands down (config untouched)
            if (ppOn && InFmPushStore.ChatPp) ppOn = false;
            Say(boardOn, _boardOn, "board", "tc");
            Say(infoOn, _infoOn, "info", infoPlace); Say(scorerOn, _scorerOn, "scorer", scorerPlace); Say(ppOn, _ppOn, "pp", "tr");
            Say(pushOn, _pushOn, "push", null); Say(mcardOn, _mcardOn, "mcard", null); Say(noticeOn, _noticeOn, "notice", null);
            Say(capOn, _capOn, "cap", capWhere); Say(recapOn, _recapOn, "recap", null); Say(moveOn, _moveOn, "move", null);
            Say(fmmodalOn, _fmmodalOn, "fmmodal", null); Say(monthOn, _monthOn, "month", null);
            Say(weblookOn, _weblookOn, "weblook", null); Say(pktrackOn, _pktrackOn, "pktrack", "tc");
            bool mvChanged = moveOn != _moveOn, wlChanged = weblookOn != _weblookOn; _moveOn = moveOn; _weblookOn = weblookOn;
            _igOn = goalOn; _igPlace = "c";
            _mvGoal.CheckSizeReset();   // before a size asked for in the same save
            if (InFmCfg.TakeSizeSet("goal") is float zoom) _mvGoal.SetZoom(zoom);
            if (InFmCfg.TakeGoalTest() is bool sample) AskGoalTest(sample);
            if (_gtOn && !goalOn) EndGoalTest("goal scene off");
            // Hide before the HTTP state grants ownership to chat, even on a parked document.
            if (_capWhere != capWhere || _capOn != capOn || _boardOn != boardOn) ForceHideCaption();
            if (_infoOn != infoOn || _capOn != capOn || _boardOn != boardOn || _capWhere != capWhere)
                _infoNextData = _deskNextPaint = default;
            _boardOn = boardOn; _capWhere = capWhere; _boardChat = boardChat; _scorerChat = scorerChat;
            _infoOn = infoOn; _infoPlace = infoPlace; _scorerOn = scorerOn; _scorerPlace = scorerPlace; _ppOn = ppOn;
            _pushOn = pushOn; _mcardOn = mcardOn; _noticeOn = noticeOn; _capOn = capOn; _recapOn = recapOn;
            _fmmodalOn = fmmodalOn; _monthOn = monthOn; InFmRecapWanted = recapOn; _pktrackOn = pktrackOn;
            if (uiThin != _uiThin) { _uiThin = uiThin; mvChanged = true; Plugin.L.LogInfo("In-FM (lab): thin header " + (uiThin ? "on" : "off") + "."); }
            if (fmBottom != _fmBottomOn) { _fmBottomOn = fmBottom; if (!fmBottom) ShowFmBottom("setting off"); Plugin.L.LogInfo("In-FM: FM card bar " + (fmBottom ? "hidden (bottom edge shows it)" : "shown") + "."); }
            if (uiHover != _uiHover) { _uiHover = uiHover; _hovAt = 0; Plugin.L.LogInfo("In-FM (lab): –/× " + (uiHover ? "on hover only" : "always shown") + "."); }
            if (mvChanged) ResetInFmMoveViews();
            _hasSwitchDelay = hasDelay; _switchDelay = delay;
            // 0 cost is a hard A/B bypass, even if the JSON asks for pieces.
            // Keep the existing [gc] comparison available in both halves.
            InFmCost.Configure(this, cost && InFmExtraOn("perf"), costOff);
            SyncResizeSwitch(labMaster || costOff);
            _styleFeed = goalOn || scorerOn || ppOn || FmCaptionOn || boardOn || infoOn || pktrackOn || noticeOn || mcardOn;
            _partsOn = partsOn;
            if (cfgSig != _infmCfgSig) { _infmCfgSig = cfgSig; RebuildInFmForSet(); }
            if (InFmCfg.HasJson && InFmCfg.MasterOn) LogInFmSetCfgMinute(DateTime.UtcNow, Stopwatch.GetTimestamp() - st0);
            var goalOnly = _igOn && !_igBroken && (!_scorerOn || _scorerBroken) ? LiveMatch.MatchNow : null;
            InFmFjStore.SetGoalFixture(goalOnly == null || string.Equals(goalOnly.replay, "True", StringComparison.OrdinalIgnoreCase)
                ? null : goalOnly.date + "|" + goalOnly.home + "|" + goalOnly.away);
            _setsSwitchId = setWord;
            _skinSwitch = partsOn ? new SkinParts(partScorer, partPp, partTopWord, partGoalWord, partCap, partOther) : default;
            UpdateInFmSet(setsOn);
            UpdateInFmParts(partsOn, EffectWord(partGoalWord), EffectWord(partTopWord));
            if (InFmCfg.TakeArrange() is bool arrange) AskArrange(arrange);   // arrange-v1
            InFmPushStore.SetState(IsInFmPushChannelOn() || _boardOn || _boardChat || _scorerChat || _capOn || _scorerOn || _igOn, BuildInFmWordsJson());
            if (wlChanged) { RebuildInFmForSet(); if (_igObject != null) HideInFmGoal("weblook switch"); if (_ipObject != null) HideInFmPush("weblook switch"); }
            if (_setsOn) { _setsChecks++; _setsTicks += Stopwatch.GetTimestamp() - st0; }
            if (_weblookOn) { _weblookChecks++; _weblookTicks += Stopwatch.GetTimestamp() - st0; }
        }

        private string BuildInFmWordsJson()
        {
            var sb = new System.Text.StringBuilder("[");
            void AddW(bool on, string w) { if (!on) return; if (sb.Length > 1) sb.Append(','); sb.Append('"').Append(w).Append('"'); }
            AddW(_igOn && !_igBroken, "goal"); AddW(_pushOn, "push"); AddW(_mcardOn, "mcard"); AddW(_noticeOn, "notice"); AddW(FmCaptionOn, "cap"); AddW(_capOn && _capWhere == "chat", "capchat"); AddW(_boardOn, "board"); AddW(_boardChat, "boardchat"); AddW(_scorerChat, "scorerchat"); AddW(_setsOn || _styleFeed, "sets"); AddW(_partsOn || _styleFeed, "parts"); AddW(_weblookOn, "weblook");
            AddW(_scorerOn && !_scorerBroken, "scorer");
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
            // goal-stay-v2: FM often starts the goal's replay at once. That used to wipe a special goal; it now ends at its own time like GOAL!.
            if (GoalReplay) return;
            if (c.Home != _igHomeRaw || c.Away != _igAwayRaw)
            {
                _igHomeRaw = c.Home;
                _igAwayRaw = c.Away;
                _igCounts.Clear(); _igTheirCounts.Clear(); _igDip.Clear();
                _igHs = _igAs = -1;
                _igClubColorDone = false;
                DismissInFmGoal("another match");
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
                DropUnseenGoal("break");   // a goal right before the whistle keeps its time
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
            if (_igDip.Hold(now, _igHs, _igAs, hs, @as, dipMin, OffSaid)) return;   // dip-guard-v1: one-look dips never show VAR
            if ((ours > prior || opposing > previousOpp) && _igDip.QuietRestore(now, hs, @as, dipMin))
            {
                _igHs = hs; _igAs = @as;
                if (_igMode != IgMode.None) DismissInFmGoal("score back");
                _igCounts.ScorerDelta(ours, _scorerMenBuf, 0);
                if (_goalTheirs) _igTheirCounts.ScorerDelta(opposing, _scorerMenBuf, 0, theirs: true);
                return;
            }
            bool told = OffShown;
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
                if (!(against ? _goalTheirs : _goalOurs)) { if (_igMode != IgMode.None) DismissInFmGoal("goal taken back"); return; }
                if (told && against == (_offHome != c.MineHome)) { if (_igMode != IgMode.Var && _igMode != IgMode.None) DismissInFmGoal("goal taken back"); return; }   // off-now-v1
                ShowInFmVar(now, hs, @as, c.Min, c.Period, against);
                return;
            }
            bool initial = ours > prior || opposing > previousOpp;
            bool theirs = initial ? LatestGoalAgainst(c.MineHome, hs, @as, prior, previousOpp) : _igTheirs;
            if (!(theirs ? _goalTheirs : _goalOurs)) { if (_igMode != IgMode.None) DismissInFmGoal("newer goal"); return; }
            if (!initial && _igMode == IgMode.Moment)
            {
                // A web-only card has no native scorer poll watching for a revised assist.
                if (!_scorerPreviewMode && LiveMatch.LastGoalNow(c.MineHome) is { } correction && correction.Count == ours)
                {
                    bool other = correction.OwnGoal || !SameScorer(correction.Scorer, _igRawName);
                    bool helper = !string.Equals(correction.Assist?.Trim() ?? "", _igRawAssist?.Trim() ?? "", StringComparison.OrdinalIgnoreCase);
                    if (helper && !other && GoalLabOn && _smChoice?.AssistLead != true)
                    {
                        _igRawAssist = correction.Assist;   // goal-lab-v1: FM names the assister a moment later; the scene itself stays
                    }
                    else if ((other || helper) && (!_scorerOn || _scorerBroken)) PlainGoalMoment();
                }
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
            if (info.HasValue && LiveMatchOver(info.Value.Done, c.Period, c.Min))
            {
                DropUnseenGoal("match over");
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
                LiveMatchOver(match.done, match.period, match.time) ||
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
            _igTheirColor = BoardColor(home ? d?.hcol ?? d?.HomePrimary : d?.acol ?? d?.AwayPrimary,
                BoardColor(home ? d?.HomeKit : d?.AwayKit, Pc(145, 166, 187)));
        }

        private void ShowInFmGoal(DateTime now, int hs, int @as, bool home, string rawMin, string period, bool theirs = false)
        {
            if (_igMode != IgMode.None) DismissInFmGoal("newer goal");
            _igGoals++;
            _igShownAt = now;
            SetGoalSide(home, theirs);
            _igHasIncident = _igBandOwnGoal = _igSettled = _igFullOpacity = false;
            _igHot = _igLmbWasDown = _igDismissAsk = false;
            _igRawName = _igRawAssist = _igRawMin = null;
            _igBandHold = InFmCfg.HasJson ? Math.Clamp(InFmCfg.GetInt("goal", "hold", (int)IgBandDefault), 3, 20) : IgBandDefault;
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
            if (GoalReplay) return _igBind == GoalBind.Refresh;   // a late name waits, the plate already up keeps moving
            if (!StillReleasedGoal(now, _igBindDate, _igHomeRaw, _igAwayRaw, _igHomeScored != _igTheirs, _igHs, _igAs))
            {
                // A plate already up only loses the late name; the data check above ends it if the goal is taken back.
                if (_igBind == GoalBind.Refresh) { _igBind = GoalBind.None; return true; }
                DismissInFmGoal("not released any more");
                _igNextLook = DateTime.MinValue;
                return false;
            }
            // name-first-v1 (jacob 12-26, a hat-trick came up as GOAL! and started again as 해트트릭! half a second later): our plate waits up to 0.7 s
            // for the scorer, so a special goal is special from the first frame.
            // name-first-v2: FM's popup names him 0.3-0.5 s before the count of his goals is there (7.3.2 log, three plates started twice); from our second
            // goal on the plate waits for the count as well, within the same 0.7 s. A first goal cannot be a hat-trick and comes at once.
            if (_igBind == GoalBind.Names && !_igTheirs && (!_igHasIncident || !GoalCountIn) && (now - _igShownAt).TotalSeconds < .7) return false;
            // goal-both-v1 Fable FIX-1: a band bind after the card shows no longer closes the band.
            if (!TryInFmWork(InFmWork.Goal)) return _igBind == GoalBind.Refresh;
            if (_igBind == GoalBind.Header)
            {
                SetGoalText(_igBandHero, ref _igBandHeroCache, _igTheirs ? SceneWords.Say("실점") : "GOAL!");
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
            if (_igBind == GoalBind.Names) LatchClubGoal();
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
                GoalPlateShown();
            }
            if (GoalLabOn)
            {
                if (_igBand.Lab.Serial != LabGoalKey) StartGoalLab(_igTheirs ? LabKind.Against : LabKind.Goal, _igTheirs ? "실점" : "GOAL!", null);
                BindGoalLab();
                RestoreOrdinaryBand();
            }
            _igBind = GoalBind.None;
            return true;
        }

        private bool GoalCountIn
        {
            get
            {
                int ours = _igHomeScored ? _igHs : _igAs;
                return ours < 2 || _igBandOwnGoal || ConfirmedGoalsToday(_igHomeScored, ours, _igRawName, _goalVerdict?.Feed?.Tdy?.G) != null;
            }
        }

        private void RefreshInFmGoalDetails(DateTime now, GoalVerdict verdict)
        {
            if (verdict == null) return;
            bool own = verdict.Name.OwnGoal;
            string who = verdict.Name.Who;
            if (own) who = SceneWords.Say(_igTheirs && !string.IsNullOrWhiteSpace(who) ? who.Trim() + " (자책)" : "자책골");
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
            bool below = PairNamesHim;
            SetGoalText(_igBandWho, ref _igBandWhoCache, (below ? _igHomeScored ? _igHomeRaw : _igAwayRaw : _igRawName)?.Trim() ?? "");
            if (!string.IsNullOrWhiteSpace(_igRawMin))
                SetGoalText(_igMinute, ref _igMinText, CardMinute(_igRawMin, _igGoalPeriod));
            BindBandPlayer(_igBandOwnGoal || below ? null : _igRawName);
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

        // off-word-v1 (PC 12-28): FM only takes the goal back, a flag for offside looks the same. VAR is named only at the end of a check we saw.
        private bool _offByVar;
        private string OffWord => _offByVar ? "VAR" : SceneWords.Say("정정");
        private void ShowInFmVar(DateTime now, int hs, int @as, string rawMin, string period, bool theirs = false)
        {
            // void-plate-v1 (PC match 3, 12-23: an own goal ruled out 4 s later, our GOAL plate just went away and nothing said why): the plate
            // that is still up turns into the call too. It used to be pulled off without a word.
            string word = _igMode is IgMode.Check or IgMode.Band or IgMode.Moment ? "골 취소" : "득점 취소";   // goal-var-v1: the end of a check we showed
            _offByVar = _igMode == IgMode.Check;
            GoalPlateGone("goal taken back");
            _smSerial = -1; _smSource = null; _smChoice = null;
            SetGoalSide((LiveMatch.MatchNow?.mineHome ?? LiveMatch.CardNow?.MineHome ?? true) != theirs, theirs);
            _igBind = GoalBind.None;
            _igMode = IgMode.Var;
            _igShownAt = now;
            _igSettled = _igFullOpacity = false;
            SetGoalText(_igBandHero, ref _igBandHeroCache, SceneWords.Say(word));
            BindGoalSides();
            SetGoalText(_igMinute, ref _igMinText, CardMinute(rawMin, period));
            SetGoalText(_igBandScore, ref _igBandScoreCache, ScoreText(hs) + " – " + ScoreText(@as));
            SetGoalText(_igBandWho, ref _igBandWhoCache, SceneWords.Say("경기 기록 정정"));
            SetGoalText(_igBandMeta, ref _igBandMetaCache, "");
            if (_igBand.Styled) BindR3Band();
            else if (GoalLabOn)
            {
                StartGoalLab(LabKind.Cancel, word, null);
                BindGoalLab();
            }
            RestoreOrdinaryBand();
            SetBandWidth(0f);
            _igCard.style.opacity = new StyleFloat(1f);
            _igCard.style.display = DisplayStyle.Flex;
            GoalPlateShown();
        }

        private void SetBandWidth(float pct)
        {
            if (_igBandLastWipe == pct) return;
            _igBandLastWipe = pct;
            _igBandClip.style.width = new StyleLength(_igBand.Width * 0.01f * pct);
        }

        private void AnimateInFmGoal(DateTime now)
        {
            AnimateGoalPlate(now);
            if (_clubDigit != null && now >= _igShownAt) _clubDigit.Hide();
            TickGoalPair(now);   // goal-pair-v1: the scorer and the assister under it
            _goalPairShown = GoalPeopleShowing;   // FM's own goal line stays away only while this is true
        }

        private void AnimateGoalPlate(DateTime now)
        {
            if (_igMode == IgMode.None) return;
            double total = GoalTotalNow(), age = (now - _igShownAt).TotalSeconds;
            if (age >= total)
            {
                DismissInFmGoal("time up");
                return;
            }
            if (_igMode is IgMode.Moment or IgMode.Check)
            {
                if (_igBand.Lab?.Ready == true) { _igShownFrames++; AnimateGoalLab((float)age, (float)total); }
                return;
            }
            if (_igBind != GoalBind.None)
            {
                if (!AdvanceGoalBind(now)) return;
                age = (now - _igShownAt).TotalSeconds;
                total = GoalTotalNow();
            }
            _igShownFrames++;
            if (GoalLabOn) { AnimateGoalLab((float)age, (float)total); return; }
            if (_igMode == IgMode.Band && _clubPending) age = BeginClubLead((float)age);
            if (age < 0 && _igMode == IgMode.Band && ClubNumber > 0)
            {
                if (_igBand.Styled) AnimateR3Band(.25, total); else SetBandWidth(100f);
                _clubHero = true;
                SetScorerDisplay(_igBand.Lettering, false);
                SetScorerDisplay(_igBandHero, false);
                var box = _igBandHero.style;
                ClubStep((float)age, box.left.value.value, box.top.value.value, box.width.value.value, box.height.value.value, box.color.value);
                return;
            }
            if (_clubHero) StopClubLead();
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
                if (GoalPlateLook) _igCard.style.opacity = new StyleFloat(ease);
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
                if (GoalPlateLook) _igCard.style.opacity = new StyleFloat(remain);
                else SetBandWidth(100f * remain);
            }
            else if (!_igFullOpacity)
            {
                _igFullOpacity = true;
                _igCard.style.opacity = new StyleFloat(1f);
            }
        }

        private void DismissInFmGoal(string why)
        {
            GoalPlateGone(why);
            foreach (var fx in _fxTwo) EndGoalEvent(fx);
            _igTheirs = false;
            _igBind = GoalBind.None;
            _igMode = IgMode.None;
            DropGoalSample(why);
            RestoreOrdinaryBand();
            _igShownAt = DateTime.MinValue;
            HideGoalPair(); _goalPairShown = false;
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
            float w = style.Length == 0 ? GoalBaseW() : BandR3Width(style) * R3Unit() * GoalFit;
            float h = style.Length == 0 ? GoalBaseH() : BandR3Height(style) * R3Unit() * GoalFit;
            _igBandLastWipe = -1f;
            root.pickingMode = PickingMode.Ignore;
            yield return ("goal", "CreateDocument");

            var v = _igBand = new GoalBandView { Width = w, Height = h };
            if (style.Length != 0 && !R3KickHold()) R3Prime(style, false);
            else if (!GoalPlateLook) { v.LegacyWordReady = true; v.WordTexture = BakeBandWord(); }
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
            foreach (string part in MakeGoalLab(v)) yield return ("goal", part);

            if ((_moveOn || _uiThin) && !_moveBroken)
            {
                var drag = _igDrag = new VisualElement();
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
                    CentreX(w), (Screen.height / BasePanelScale() - h * InFmTextK()) * 0.5f, w, FoldGoalBand);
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
            GoalPlateGone(why); if (_varEl != null) VarWindowBack();   // without our plate FM's own window tells the check
            if (_gtUp) _igMode = IgMode.None;
            ForgetGoalSample();
            _bandCrestSession = -1;
            _bandCrestJob = null;
            DropBandTexture(ref _bandCrest);
            _igTheirs = false;
            _igBind = GoalBind.None;
            try { _igSteps?.Dispose(); } catch (Exception) { }
            _igSteps = null;
            bool had = _igObject != null;
            _igBand?.Release();
            ReleaseBothFx(); ReleaseFoeLine();
            ReleaseGoalPair(); _goalPairShown = false;
            _smSerial = -1; _smSource = null; _smChoice = null;
            _igBand = null;
            try { if (_igObject != null) UnityEngine.Object.Destroy(_igObject); } catch (Exception) { }
            try { if (_igSettings != null) UnityEngine.Object.Destroy(_igSettings); } catch (Exception) { }
            try { if (had) Plugin.L.LogInfo("In-FM goal (lab): removed (" + why + ")."); } catch (Exception) { }
            _igObject = null;
            _igSettings = null;
            _mvGoal.Detach();
            _igHolder = _igCard = _igDrag = _igMainRow = _igBandClip = _igBandInner = _igPartLayer = null;
            _clubParent = null; _clubText = null; _clubDigit = null; _clubHero = _clubPending = false;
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
                "scorer" => Scorer, "pp" => Pp, "top" or "board" => Top,
                "goal" => Goal, "cap" => Cap, "other" => Other, _ => null
            };
        }
        private SkinParts _skinSwitch, _skinPush;
        private bool _styleFeed;
        private SkinParts _skinIds = new("muk", "muk", "muk", "muk", "muk", "muk");

        private static string SkinWord(string id) => id?.ToLowerInvariant() switch {
            "bcast" => "bcast", "sprint" => "sprint", "folio" => "folio", "orbit" => "orbit",
            "manga" => "manga", "arcade" => "arcade", "depart" => "depart", "najeon" => "najeon", "jersey" => "jersey",
            "alley" => "alley", "snack" => "snack", "bill" => "bill", "groovy" => "groovy",
            "crst" => "crst", "hanji" => "hanji", "dlab" => "dlab", "metro" => "metro",
            "isle" => "isle", "nova" => "nova",
            "muk" => "muk", var worn => CompArt.Of(worn)?.Id
        };

        private static string EffectWord(string id) => !string.IsNullOrEmpty(id) && SkinWord(id) == null ? id : null;

        private string PieceId(string part) => _skinIds.Get(part) ?? _setsActiveId;

        private bool PieceStock(string part) => PieceId(part) == "muk";

        private InFmLook PieceLook(string part) => PieceId(part) switch {
            "muk" => _weblookOn ? InFmLook.StockWeb : InFmLook.Stock,
            "bcast" => InFmLook.Bcast, "sprint" => InFmLook.Sprint,
            "folio" => InFmLook.Folio, "orbit" => InFmLook.Orbit,
            "manga" or "arcade" or "depart" or "najeon" or "jersey"
                or "alley" or "snack" or "bill" or "groovy"
                or "crst" or "hanji" or "dlab" or "metro" or "isle" or "nova" => ConceptLook(PieceId(part)), var worn when CompArt.Of(worn) != null => ConceptLook(worn), _ => _igLook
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

        private void UpdateInFmSet(bool on)
        {
            _setsOn = on;
            // The periodic sync re-enters with the latest switch and push values.
            // Keep mounted pieces warm through the kick-off window.
            if (R3KickHold()) return;
            var set = _styleFeed || on ? _setsPushId ?? (on ? _setsSwitchId : null) : null;
            _igLook = InFmLook.FromName(set, out _setsActiveId, _weblookOn);
            var prev = _skinIds;
            var next = new SkinParts(ResolveSkinPart("scorer"), ResolveSkinPart("pp"), ResolveSkinPart("top"),
                                     ResolveSkinPart("goal"), ResolveSkinPart("cap"), ResolveSkinPart("other"));
            string family = InFmCfg.GoalLook;
            bool changed = family != _familyId;
            bool groundChanged = changed && (family == "g" || _familyId == "g");
            bool tinted = Set51.Wear(ClubTone());   // set-purple-v1: the club colour setting, or another club
            if (prev == next && !changed && !tinted) return;
            _skinIds = next;
            _familyId = family;

            // A family change uses the normal band/scorer polls, which preserve
            // the active incident and its expiry. No cfgSig invalidation or replay.
            if (prev.Goal != next.Goal) RefreshGoalLook();
            if (prev.Other != next.Other || ((changed || tinted) && PieceStock("other")))
            {
                RefreshPkLook();
            }
            bool top = prev.Top != next.Top || ((changed || tinted) && PieceStock("top"));
            if (tinted && _subActive == null) DropSubView();   // built again in the new colours with the next substitution
            bool capChanged = prev.Cap != next.Cap || (groundChanged && PieceStock("cap"));
            if (top || capChanged) RefreshPushLook(top, capChanged);
            if (prev.Pp != next.Pp || ((changed || tinted) && PieceStock("pp"))) RefreshPpLook();
            if (prev.Scorer != next.Scorer) RefreshScorerLook();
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
            Round(box, rad);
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
                if (_scorerObject != null) DestroyScorerDocument("set change");
                if (_subObject != null) DropSubView();
                if (_ppObject != null) HideInFmPp("set change");
                if (_moveOn && _ipObject != null) HideInFmPush("set change");
                if (_moObject != null) DestroyMonthDocument("set change");
                if (_pkObject != null) HideInFmPk("set change");
            }
            catch (Exception) { }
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

        // late-goal-v1: for a match still on the screen. A finished one (FullTimeNow) keeps the plain rule below.
        private static bool LiveMatchOver(bool done, string period, string clock) =>
            IsMatchFinished(done && !MatchEnd.Running(period), period, clock);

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

