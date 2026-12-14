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
    /// Colour slots for an in-FM overlay skin. Stage 1 builds Muk (dark ink) only; the 7 coin-shop sets
    /// (night, hall, terrace, chalk, led, paper, day) become static value tables of this struct later.
    /// Light sets (paper, day) set <see cref="Light"/> = true and keep dark text at >= 4.5:1 contrast.
    /// </summary>
    internal readonly struct InFmLook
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
            Color clubEdge, Color opponentEdge, Color cancelEdge, Color closeBg, bool light = false)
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
            CloseBg = closeBg;
            Light = light;
        }

        private static Color C(byte r, byte g, byte b, float a = 1f) => new Color(r / 255f, g / 255f, b / 255f, a);

        // Default Muk (dark ink) + 7 coin-shop sets from live/v6-ovsets.css (all text/dim/accent >= 4.5:1 WCAG contrast).
        public static readonly InFmLook Muk = new(C(14, 17, 23, 0.94f), C(48, 54, 65), C(57, 64, 77, 0.80f), C(241, 243, 247), C(167, 175, 188), C(242, 177, 52), C(242, 177, 52), C(122, 130, 144), C(227, 83, 83), C(30, 35, 45, 0.90f), false);
        // ov-one-v1 + mod-fjcard.js + v6-ovsets.css 1:1 web frame (#161616 bg, #2e2e2e border, #ededed text, #b4b4b4 muted, #f2b134 accent, #242424 surface)
        public static readonly InFmLook MukWeb = new(C(22, 22, 22, 0.96f), C(46, 46, 46), C(46, 46, 46, 0.90f), C(237, 237, 237), C(180, 180, 180), C(242, 177, 52), C(242, 177, 52), C(111, 125, 150), C(229, 96, 79), C(36, 36, 36, 0.96f), false);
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

        /// <summary>Returns the 5 px left stripe colour for our club (lifting near-black crests on dark sets, or falling back to Accent).</summary>
        public Color ResolveClubEdge(Color? club)
        {
            if (!club.HasValue) return ClubEdge;
            var c = club.Value;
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
    /// infm-goal-v1 (LAB, default OFF): Yagobi's broadcast GOAL box drawn directly inside FM27 with Unity UI Toolkit,
    /// replacing the prototype GOAL card in <c>ReportPanel.InFm.cs</c> when enabled via <c>[Lab] InFmGoal</c> or the word
    /// <c>goal</c> in <c>BepInEx\config\yagobi-infm.txt</c> (e.g. <c>1 tc goal</c>).
    ///
    /// Rules:
    ///   · Read-only on FM and disk; every entry point guarded by try/catch. First error disables only GOAL for the session.
    ///   · One UIDocument built once per match and reused; zero per-frame allocations.
    ///   · Pointer passes through everywhere except the small × close button (Toast hover + LMB-up pattern).
    ///   · Reference 1920x1080; smallest label is 18 ref units (= 12.0 px at 1280x720).
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private enum IgMode : byte { None = 0, Goal = 1, Var = 2 }

        private static readonly char[] SwitchSeparators = { ' ', '\t', '\r', '\n', ',' };
        private static readonly char[] ScorerSeparators = { ',', ';', '\n' };
        private static readonly string[] SmallNumbers =
        {
            "0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
            "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20"
        };

        // Timing: 0.25 s slide-up + fade-in, 7.0 s hold, 0.5 s fade-out. VAR line holds 3.0 s total.
        private const double IgFadeIn = 0.25, IgHold = 7.0, IgFadeOut = 0.5, IgTotal = IgFadeIn + IgHold + IgFadeOut;
        // who-wait-v1 (PC 12-14 kit 938d010e: FM put the goal record in its list 5 s and 19 s after the score, so both cards
        // closed still showing the club): the GOAL card stays up while the scorer is unknown (25 s at most), and a name that
        // comes after the usual 7 s gets 4 s more on screen.
        private const double IgWaitMax = 25.0, IgAfterName = 4.0;
        private DateTime _igNameAt = DateTime.MinValue;
        private string _igFjUsed; private int _igWhoDiag;
        private double GoalTotalNow(DateTime now)
        {
            if (_igMode != IgMode.Goal) return IgVarTotal;
            double hold = InFmCfg.HasJson ? Math.Clamp(InFmCfg.GetInt("goal", "hold", 7), 3, 20) : IgHold, tot = IgFadeIn + hold + IgFadeOut;
            double age = (now - _igShownAt).TotalSeconds;
            if (!_igHasIncident) return Math.Max(tot, Math.Min(age + IgFadeOut + 0.3, IgWaitMax));
            return Math.Max(tot, (_igNameAt - _igShownAt).TotalSeconds + IgAfterName + IgFadeOut);
        }
        private const double IgVarFadeIn = 0.20, IgVarTotal = 3.0;
        private const float IgSlidePx = 12f;
        // Placement clearances: clears FM's top-left scoreboard (y 0..70), top-right buttons (y 0..70),
        // the prototype score strip (y 64..98 / bottom 96..130), and FM's bottom control bar.
        private const float IgTopY = 106f, IgBottomY = 144f, IgSideX = 24f;

        private GameObject _igObject;
        private PanelSettings _igSettings;
        private VisualElement _igHolder, _igCard, _igMainRow, _igDivider, _igVarBox;
        private bool _setsOn, _weblookOn;
        private string _setsSwitchId, _setsPushId, _setsActiveId = "muk", _igAppliedSet;
        private DateTime _setsLogAt = DateTime.MinValue, _weblookLogAt = DateTime.MinValue;
        private long _setsTicks, _setsChecks, _setsFrame0, _weblookTicks, _weblookChecks, _weblookFrames;
        private Label _igTitle, _igHomeClub, _igHomeNum, _igDash, _igAwayNum, _igAwayClub, _igMinute, _igScorer, _igAssist, _igVarLabel, _igMile;
        private DateTime _infmCfgLogAt = DateTime.MinValue;
        private int _infmCfgSig;
        private long _infmCfgTicks, _infmCfgChecks;
        private void LogInFmSetCfgMinute(DateTime now, long ticks)
        {
            _infmCfgChecks++; _infmCfgTicks += ticks;
            if (_infmCfgLogAt == DateTime.MinValue) { _infmCfgLogAt = now; return; }
            if ((now - _infmCfgLogAt).TotalSeconds < 60) return;
            double us = _infmCfgTicks * 1e6 / Stopwatch.Frequency / Math.Max(1, _ifFrames + _igFrames + _infmCfgChecks);
            Plugin.L.LogInfo($"In-FM infmset (lab) last minute: checks {_infmCfgChecks}, our work avg {us:0.0} µs/frame.");
            _infmCfgLogAt = now; _infmCfgTicks = _infmCfgChecks = 0;
        }
        private static Color CfgBg(Color bg, string piece) => InFmCfg.HasJson ? new Color(bg.r, bg.g, bg.b, Mathf.Clamp01(bg.a * InFmCfg.AlphaFactor(piece))) : bg;
        private Button _igClose;
        private Il2CppSystem.Action _igCloseHandler;
        private readonly List<object> _igHover = new();
        private bool _igHot, _igLmbWasDown, _igDismissAsk;

        private InFmLook _igLook = InFmLook.Muk;
        private bool _igOn, _igBroken, _igBelowBar;
        private bool _barOn, _infoOn, _scorerOn, _ppOn;
        private string _igPlace = "tc", _igBuiltPlace, _barPlace = "tc", _infoPlace = "tr", _scorerPlace = "tl";
        private bool IsInFmGoalShowing => _igOn && _igMode != IgMode.None;
        private DateTime _igNextLook = DateTime.MinValue, _igShownAt = DateTime.MinValue, _igLogAt = DateTime.MinValue;

        private IgMode _igMode;
        private bool _igHomeScored, _igHasIncident, _igSettled, _igFullOpacity;
        private float _igLastSlide = -1f;
        private string _igHomeRaw, _igAwayRaw, _igPrevScorers;
        private int _igHs = -1, _igAs = -1;
        private int _igHomeIncFloor, _igAwayIncFloor, _igActiveIncCount;

        private Color? _igClubColor;
        private bool _igClubColorDone;

        // Cached label texts so UI Toolkit labels are only touched when their string actually changes.
        private string _igTitleText, _igHomeClubText, _igHomeNumText, _igAwayNumText, _igAwayClubText, _igMinText, _igScorerText, _igAssistText, _igMileText;

        // Per-minute cost counters
        private long _igTicks, _igTicksMax, _igFrames, _igUpdates, _igGoals, _igShownFrames;
        private double _igCreateMs = -1;

        private void TickInFmGoal()
        {
            if (_igBroken) return;
            var now = DateTime.UtcNow;
            // The switch file is read by TickInFm (runs first each frame, only while a match is live).
            if (!_igOn)
            {
                if (_igObject != null) HideInFmGoal("off");
                return;
            }

            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _igFrames++;

                string igMk = LiveMatch.CardNow is { } cm ? cm.Home + "|" + cm.Away : "";
                if (_moveOn && _igObject != null) _mvGoal.Tick(this, igMk, _igMode == IgMode.Goal, DismissInFmGoal);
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

                var card = LiveMatch.CardNow;
                if (card == null)
                {
                    if (_igObject != null) HideInFmGoal("no live match");
                    _igHomeRaw = _igAwayRaw = _igPrevScorers = null;
                    _igHs = _igAs = -1;
                    _igHomeIncFloor = _igAwayIncFloor = _igActiveIncCount = 0;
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
                        SyncGoalBaseline(c);
                    }
                    return;
                }

                bool belowBar = BarShown && _barPlace == _igPlace && _igPlace != "bl";
                if (_igObject == null || _igBuiltPlace != _igPlace)
                {
                    if (_igObject != null) HideInFmGoal("place changed");
                    BuildInFmGoal();
                }
                if (_moveOn && _mvGoal.IsClosed(igMk)) { if (_igMode != IgMode.None) DismissInFmGoal(); if (now >= _igNextLook) { _igNextLook = now.AddMilliseconds(250); SyncGoalBaseline(c); } return; }
                if (belowBar != _igBelowBar && _igHolder != null && _igPlace != "bl" && !(_moveOn && _mvGoal.HasCustomPos))
                {
                    _igBelowBar = belowBar;
                    _igLastSlide = -1f;
                    SetGoalSlideOffset(0f);
                }

                // Data check at most 4 times per second (every 250 ms).
                if (now >= _igNextLook)
                {
                    _igNextLook = now.AddMilliseconds(250);
                    InspectInFmGoalData(now, HoldForSpoiler(now, c));
                }

                AnimateInFmGoal(now);
            }
            catch (Exception e)
            {
                _igBroken = true;
                Plugin.L.LogWarning("In-FM goal (lab) switched off for this session after an error: " + e.Message);
                HideInFmGoal("error");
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

        // 골 알림 늦추기 (switch word dN, until the page passes its own setting): a higher score is hidden from the GOAL box
        // for N seconds after it was first seen; a lower one (VAR) passes at once.
        private string _igSpoilHome, _igSpoilAway;
        private int _igSpoilH = -1, _igSpoilA = -1, _igSeenH = -1, _igSeenA = -1;
        private DateTime _igSeenAt = DateTime.MinValue;
        private (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) HoldForSpoiler(
            DateTime now, (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c)
        {
            int hs = Whole(c.Hs), @as = Whole(c.As);
            if (c.Home != _igSpoilHome || c.Away != _igSpoilAway)
            {
                _igSpoilHome = c.Home; _igSpoilAway = c.Away;
                _igSpoilH = _igSeenH = hs; _igSpoilA = _igSeenA = @as;
                _igSeenAt = now;
                return c;
            }
            if (hs != _igSeenH || @as != _igSeenA) { _igSeenH = hs; _igSeenA = @as; _igSeenAt = now; }
            if (hs < 0 || @as < 0) return c;
            if (_igSpoilH < 0 || _igSpoilA < 0) { _igSpoilH = hs; _igSpoilA = @as; return c; }
            if (hs < _igSpoilH || @as < _igSpoilA) { _igSpoilH = hs; _igSpoilA = @as; return c; }
            if (_ifDelay > 0 && (hs > _igSpoilH || @as > _igSpoilA) && (now - _igSeenAt).TotalSeconds < _ifDelay)
                return (c.Home, c.Away, ScoreText(_igSpoilH), ScoreText(_igSpoilA), c.Min, c.Period, c.MineHome, c.Scorers);
            _igSpoilH = hs; _igSpoilA = @as;
            return c;
        }

        /// <summary>
        /// Shared 3-second switch reader for <c>yagobi-infm.txt</c> and <c>[Lab]</c> config entries.
        /// Format: <c>1|0 [tc|tr|bl] [goal] [strip] [pp] ...</c>.
        /// </summary>
        // merge 12-14 (Gemini 2–11): one switch reader for every in-FM piece. Words after '1': places tc|tr|bl, dN (hold s),
        // set=<id>, and piece names strip|card goal bar info scorer pp push mcard notice sets ht ft. No names = the [Lab] config values.
        // infm-extras-v1 (jacob 12-14 "ㅇㅇ 넣어봐"): small add-ons ride on their piece and are on with it; '-<word>' in the switch
        // file turns one off (ppwarn, milestone, htadvice). Brief 24's settings screen will show the same words.
        private bool _subTheirs = true;
        private HashSet<string> _infmNamed = new(StringComparer.OrdinalIgnoreCase);
        private bool InFmExtraOn(string word) => !_infmNamed.Contains("-" + word);
        private bool _ifMasterOffSaid;
        private void SyncInFmSwitches()
        {
            bool coin = false, coinJson = false;
            long st0 = Stopwatch.GetTimestamp();
            if (!LiveMatch.LiveNow) { _igSpoilHome = _igSpoilAway = null; _igSpoilH = _igSpoilA = -1; }
            bool subcardOn = Plugin.InFmSubcard?.Value == true;
            bool stripOn = Plugin.InFmCard?.Value == true, goalOn = Plugin.InFmGoal?.Value == true;
            bool barOn = Plugin.InFmBar?.Value == true, infoOn = Plugin.InFmInfo?.Value == true, scorerOn = Plugin.InFmScorer?.Value == true, ppOn = Plugin.InFmPp?.Value == true;
            bool pushOn = Plugin.InFmPush?.Value == true, mcardOn = Plugin.InFmMcard?.Value == true, noticeOn = Plugin.InFmNotice?.Value == true;
            bool setsOn = Plugin.InFmSets?.Value == true, htOn = Plugin.InFmHt?.Value == true, ftOn = Plugin.InFmFt?.Value == true, capOn = Plugin.InFmCap?.Value == true, noteOn = Plugin.InFmNote?.Value == true, recapOn = Plugin.InFmRecap?.Value == true, moveOn = (Plugin.InFmMove?.Value == true) && !_moveBroken, fmmodalOn = Plugin.InFmFmmodal?.Value == true, partsOn = Plugin.InFmParts?.Value == true, monthOn = Plugin.InFmMonth?.Value == true, weblookOn = Plugin.InFmWeblook?.Value == true, sbskinOn = Plugin.InFmSbskin?.Value == true, lineupOn = Plugin.InFmLineup?.Value == true, pktrackOn = Plugin.InFmPktrack?.Value == true;
            bool othergoalOn = Plugin.InFmOthergoal?.Value == true, otherAll = false, subTheirs = true;
            string place = "tc", explicitPlace = null, setWord = null, partGoalWord = null, partTopWord = null, sbSkinWord = null;
            int delay = 0; bool hasDelay = false;
            int cfgSig = 0;
            bool flowOn = Plugin.InFmFlow?.Value == true, subQ = false;
            bool uiHover = true, uiThin = true, fmBottom = false; string fmBoard = "cover";   // hover-btn-v1 / thin-head-v1 / one-board-v1 (jacob 12-14 15:15–15:18)
            bool labMaster = false;
            _hitchLab = false;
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
                        bool master = words[0] == "1" || words[0].Equals("on", StringComparison.OrdinalIgnoreCase);
                        if (master) { try { InFmCfg.ReloadFromDisk(); if (InFmCfg.MasterOffNewerThan(File.GetLastWriteTimeUtc(path))) { master = false; if (!_ifMasterOffSaid) Plugin.L.LogInfo("In-FM (lab): settings say 'FM 안에 직접 그리기' off → all pieces off."); } } catch (Exception) { } }   // infm-master-v1
                        _ifMasterOffSaid = !master && (words[0] == "1" || words[0].Equals("on", StringComparison.OrdinalIgnoreCase));
                        labMaster = master;
                        _hitchLab = master && words[0] == "1";
                        var named = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                        for (int i = 1; i < words.Length; i++)
                        {
                            string w = words[i];
                            if (w.Equals("tc", StringComparison.OrdinalIgnoreCase)) place = explicitPlace = "tc";
                            else if (w.Equals("tr", StringComparison.OrdinalIgnoreCase)) place = explicitPlace = "tr";
                            else if (w.Equals("bl", StringComparison.OrdinalIgnoreCase)) place = explicitPlace = "bl";
                            else if (w.Length > 1 && (w[0] == 'd' || w[0] == 'D') && int.TryParse(w.Substring(1), out var dsec)) { delay = Math.Max(0, Math.Min(30, dsec)); hasDelay = true; }   // 골 알림 늦추기
                            else if (w.StartsWith("set=", StringComparison.OrdinalIgnoreCase) && w.Length > 4) setWord = w.Substring(4);
                            else if (w.StartsWith("part.goal=", StringComparison.OrdinalIgnoreCase) && w.Length > 10) partGoalWord = w.Substring(10);
                            else if (w.StartsWith("part.top=", StringComparison.OrdinalIgnoreCase) && w.Length > 9) partTopWord = w.Substring(9);
                            else if (w.StartsWith("sbskin=", StringComparison.OrdinalIgnoreCase) && w.Length > 7) { sbSkinWord = NormalizeSbSkin(w.Substring(7)); named.Add("sbskin"); }
                            else named.Add(w.Equals("card", StringComparison.OrdinalIgnoreCase) ? "strip" : w);
                        }
                        bool has = false; foreach (var nw in named) if (nw.Length > 0 && nw[0] != '-') { has = true; break; }
                        _infmNamed = named;
                        bool On(string n, bool cfg) => master && (has ? named.Contains(n) : cfg);
                        subcardOn = On("subcard", subcardOn);
                        goalOn = On("goal", goalOn); barOn = On("bar", barOn); infoOn = On("info", infoOn); scorerOn = On("scorer", scorerOn); ppOn = On("pp", ppOn);
                        pushOn = On("push", pushOn); mcardOn = On("mcard", mcardOn); noticeOn = On("notice", noticeOn); htOn = On("ht", htOn); ftOn = false && On("ft", ftOn);   /* ft-web-only-v1: web FT report replaces the in-FM card (jacob 12-14 22:56) */ capOn = On("cap", capOn); noteOn = On("note", noteOn); recapOn = On("recap", recapOn); moveOn = On("move", moveOn) && !_moveBroken; fmmodalOn = On("fmmodal", fmmodalOn);
                        partsOn = On("parts", partsOn) || (master && (partGoalWord != null || partTopWord != null));
                        monthOn = On("month", monthOn);
                        othergoalOn = On("othergoal", othergoalOn);
                        coin = master && named.Contains("coin");
                        subTheirs = InFmExtraOn("subtheirs");
                        otherAll = named.Contains("otherall") && InFmExtraOn("otherall");
                        weblookOn = On("weblook", weblookOn);
                        sbskinOn = On("sbskin", sbskinOn);
                        lineupOn = On("lineup", lineupOn);
                        pktrackOn = On("pktrack", pktrackOn);
                        flowOn = On("flow", flowOn);
                        subQ = false && On("subq", false);   // subs-fm-only-v1 (jacob 12-14 21:36 KST "선수교체기능은 넣지말자 · 그런거는 에펨 원래기능"): no 교체 창 / pp '선수 교체' button, whatever the switch says (code kept)
                        uiHover = InFmExtraOn("hoverbtn"); uiThin = InFmExtraOn("thinhead"); InFmFmText = InFmExtraOn("fmtext"); fmBottom = master && named.Contains("hidebottom");
                        cfgSig = (InFmExtraOn("ppbody") ? 1 : 0) + (InFmExtraOn("ppinj") ? 2 : 0);   // pp-cols-pick-v1: txt column words rebuild the board too
                        fmBoard = !InFmExtraOn("hidefm") ? "both" : named.Contains("hidefmonly") ? "hide" : "cover";
                        setsOn = master && (named.Contains("sets") || setWord != null || setsOn);
                        InFmOwnPanels = named.Contains("ownpanels");   // one-panel-v1 fallback
                        // the prototype strip: '1 tc' alone, or with 'strip' named, or 'goal' without the new 'bar'
                        // strip-off-v1 (PC 12-14 kit-023eae98): with 'bar' on, the old '야고비 · FM 안' strip (own clock, lags FM) stayed all match over the bar
                        stripOn = master && named.Contains("strip");   // strip-word-v1 (PC b31ea963: with 'bar' gone the old test card came back as a 2nd GOAL card)
                    }
                }
            }
                // infmset-fix-v1 (Fable FIX-1/FIX-2): the settings file only counts while the lab switch file is on ('1 …'), it only
                // covers 18 pieces and keeps move on. Consume reset requests on the Unity thread only.
                if (InFmCfg.TakePlaceReset("subcard")) { _mvSub.ForgetPlace(); DropSubView(); }
                if (InFmCfg.TakePlaceReset("othergoal")) { _mvOther.ForgetPlace(); DestroyOtherView(); }
                if (InFmCfg.TakePlaceReset("lineup")) { _mvLineup.ForgetPlace(); HideInFmLineup("reset"); }
                if (InFmCfg.TakePlaceReset("pktrack")) { _mvPk.ForgetPlace(); HideInFmPk("reset"); }
                if (InFmCfg.TakePlaceReset("coin")) { _mvCoin.ForgetPlace(); DestroyCoinDocument("reset"); }
                if (labMaster && InFmCfg.ReloadFromDisk() && InFmCfg.MasterOn)
                {
                    bool jm = true;
                    goalOn = InFmCfg.PieceOn("goal"); barOn = InFmCfg.PieceOn("bar"); infoOn = InFmCfg.PieceOn("info"); scorerOn = InFmCfg.PieceOn("scorer"); ppOn = InFmCfg.PieceOn("pp");
                    mcardOn = InFmCfg.PieceOn("mcard"); noticeOn = InFmCfg.PieceOn("notice"); htOn = false; ftOn = false && InFmCfg.PieceOn("ft");   /* ht shelved (jacob 12-14 14:59); ft = redesigned A card (jacob 15:09) */ capOn = InFmCfg.PieceOn("cap"); noteOn = InFmCfg.PieceOn("note"); recapOn = InFmCfg.PieceOn("recap");
                    // infm-infmset2-v1: explicit false overrides txt. Legacy 12-piece files have no such keys.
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
                    otherAll = InFmCfg.GetBool("othergoal", "all", otherAll);
                    pushOn = jm && (mcardOn || noticeOn || capOn || noteOn); stripOn = false;
                    setWord = InFmCfg.SetId; setsOn = jm && !string.IsNullOrEmpty(setWord) && !setWord.Equals("muk", StringComparison.OrdinalIgnoreCase);
                    explicitPlace = InFmCfg.GetStr("info", "place", "tr"); place = InFmCfg.GetStr("bar", "place", "tc");
                    cfgSig = HashCode.Combine(InFmCfg.GetInt("bar", "scale", 100), InFmCfg.GetInt("bar", "alpha", 2), InFmCfg.GetInt("info", "scale", 100), InFmCfg.GetInt("info", "alpha", 2), InFmCfg.GetInt("pp", "scale", 100), InFmCfg.GetInt("pp", "alpha", 2), InFmCfg.GetBool("pp", "cond", true), InFmCfg.GetBool("scorer", "season", true)) ^ (InFmCfg.GetStr("pp", "cols", "") ?? "").GetHashCode();   // pp-cols-pick-v1: a column change rebuilds the board
                    moveOn = !_moveBroken;
                }
            }
            catch (Exception) { }

            string jsonBoard = labMaster ? ReadJsonBoardSkin() : null;
            string chosenSkin = sbSkinWord ?? jsonBoard ?? (sbskinOn ? "combo" : "fm");
            if (jsonBoard != null) sbskinOn = true;
            if (sbskinOn) barOn = !string.Equals(chosenSkin, "fm", StringComparison.OrdinalIgnoreCase);
            // pp claims the right edge ('tr'); the others move to 'tc' instead of overlapping it.
            string nonPpPlace = ppOn && place == "tr" ? "tc" : place;
            string infoPlace = explicitPlace ?? "tr";
            // info-tr-v1 (jacob 19:40 '오른쪽 위 그 정보들 사라졌고'): when the pp board was moved by the user, the top-right corner is free → info stays tr.
            if (ppOn && infoPlace == "tr" && !(moveOn && (_mvInfo.HasSavedCustomPos() || _mvPp.HasSavedCustomPos()))) infoPlace = "tc";
            string P(InFmMover m) => moveOn && m.HasSavedCustomPos() ? place : nonPpPlace;
            void Say(bool now, bool was, string name, string where) { if (now != was) Plugin.L.LogInfo("In-FM " + name + " (lab): " + (now ? "on" + (where != null ? " (" + where + ")" : "") : "off") + "."); }
            _subcardOn = subcardOn; _subTheirs = subTheirs;
            Say(stripOn, _ifOn, "card", nonPpPlace); Say(goalOn, _igOn, "goal", nonPpPlace); Say(barOn, _barOn, "bar", nonPpPlace);
            string scorerPlace = InFmCfg.HasJson ? (InFmCfg.GetStr("scorer", "place", "tl") ?? "tl") : "tl";
            Say(infoOn, _infoOn, "info", infoPlace); Say(scorerOn, _scorerOn, "scorer", scorerPlace); Say(ppOn, _ppOn, "pp", "tr");
            Say(pushOn, _pushOn, "push", null); Say(mcardOn, _mcardOn, "mcard", null); Say(noticeOn, _noticeOn, "notice", null);
            Say(htOn, _htOn, "ht", null); Say(ftOn, _ftOn, "ft", null); Say(capOn, _capOn, "cap", "bc"); Say(noteOn, _noteOn, "note", infoPlace); Say(recapOn, _recapOn, "recap", null); Say(moveOn, _moveOn, "move", null); Say(fmmodalOn, _fmmodalOn, "fmmodal", null); Say(monthOn, _monthOn, "month", null); Say(weblookOn, _weblookOn, "weblook", null); Say(sbskinOn, _sbskinOn, "sbskin", chosenSkin); Say(lineupOn, _lineupOn, "lineup", "tr"); Say(pktrackOn, _pktrackOn, "pktrack", "tc");
            bool mvChanged = moveOn != _moveOn, wlChanged = weblookOn != _weblookOn; _moveOn = moveOn; _weblookOn = weblookOn;
            _ifOn = stripOn; _ifPlace = P(_mvStrip); _igOn = goalOn; _igPlace = P(_mvGoal);
            _barOn = barOn; _barPlace = P(_mvBar); _infoOn = infoOn; _infoPlace = infoPlace; _scorerOn = scorerOn; _scorerPlace = scorerPlace; _ppOn = ppOn;
            _sbskinOn = sbskinOn; _sbskinId = chosenSkin; _pushOn = pushOn; _mcardOn = mcardOn; _noticeOn = noticeOn; _htOn = htOn; _ftOn = ftOn; _capOn = capOn; _noteOn = noteOn; _recapOn = recapOn; _fmmodalOn = fmmodalOn; _monthOn = monthOn; InFmFtWanted = ftOn || recapOn; InFmBoardWanted = barOn; _lineupOn = lineupOn; _pktrackOn = pktrackOn;
            if (uiThin != _uiThin) { _uiThin = uiThin; mvChanged = true; Plugin.L.LogInfo("In-FM (lab): thin header " + (uiThin ? "on" : "off") + "."); }
            if (fmBottom != _fmBottomOn) { _fmBottomOn = fmBottom; if (!fmBottom) ShowFmBottom("setting off"); Plugin.L.LogInfo("In-FM (lab): FM card bar " + (fmBottom ? "hidden (bottom edge shows it)" : "shown") + "."); }   // fm-bottom-v1
            if (uiHover != _uiHover) { _uiHover = uiHover; _hovAt = 0; Plugin.L.LogInfo("In-FM (lab): –/× " + (uiHover ? "on hover only" : "always shown") + "."); }
            if (fmBoard != _fmBoard) { if (fmBoard != "hide") RestoreFmBoard("setting " + fmBoard); _fmBoard = fmBoard; _fmSbTries = 0; _fmSbNext = DateTime.MinValue; if (_barObject != null) HideInFmBar("fm board " + fmBoard); }
            if (mvChanged) ResetInFmMoveViews();
            _hasSwitchDelay = hasDelay; _switchDelay = delay; _ifDelay = !hasDelay && _pushDelay >= 0 && IsInFmPushChannelOn() ? _pushDelay : delay;
            if (_flowOn && !flowOn) CloseFlow();
            _flowOn = flowOn;
            SyncResizeSwitch(labMaster);
            Say(subQ, _sqOn, "subq", null);
            if (_sqPlan?.Closed == true && (!subQ || !_sqPlan.Same(LiveMatch.MatchNow ?? LiveMatch.FullTimeNow))) DisposeSubQ();
            _sqOn = subQ;
            _partsOn = partsOn;
            _othergoalOn = othergoalOn; _otherAll = otherAll;
            if (cfgSig != _infmCfgSig) { _infmCfgSig = cfgSig; RebuildInFmForSet(); }
            if (InFmCfg.HasJson && InFmCfg.MasterOn) LogInFmSetCfgMinute(DateTime.UtcNow, Stopwatch.GetTimestamp() - st0);
            bool CoinOption(string key) => coinJson ? InFmCfg.GetBool("coin", key, InFmExtraOn("coin" + key)) : InFmExtraOn("coin" + key);
            var cm = coin ? LiveMatch.MatchNow : null;
            InFmCoinStore.Configure(coin && !InFmCfg.MasterExplicitlyOff, CoinOption("chip"), CoinOption("cards"), CoinOption("flash"),
                cm == null ? null : string.Equals(cm.replay, "True", StringComparison.OrdinalIgnoreCase) ? "" : cm.date + "|" + cm.home + "|" + cm.away);
            Say(InFmCoinStore.Enabled, _coinOn, "coin", null); _coinOn = InFmCoinStore.Enabled;   // coinlook merge: look follows GPT-47 store gate
            InFmPushStore.SetState(IsInFmPushChannelOn() || SubQListening || _scorerOn || _igOn || InFmCoinStore.Enabled, BuildInFmWordsJson());   // Fable W-2: goal alone also tells the page (web-aside)
            _setsSwitchId = setWord;
            UpdateInFmSet(setsOn);
            UpdateInFmParts(partsOn, partGoalWord, partTopWord);
            if (wlChanged) { RebuildInFmForSet(); if (_ifObject != null) HideInFm("weblook switch"); if (_igObject != null) HideInFmGoal("weblook switch"); if (_ipObject != null) HideInFmPush("weblook switch"); }
            if (_setsOn) { _setsChecks++; _setsTicks += Stopwatch.GetTimestamp() - st0; }
            if (_weblookOn) { _weblookChecks++; _weblookTicks += Stopwatch.GetTimestamp() - st0; }
        }

        private string BuildInFmWordsJson()
        {
            var sb = new System.Text.StringBuilder("[");
            void AddW(bool on, string w) { if (!on) return; if (sb.Length > 1) sb.Append(','); sb.Append('"').Append(w).Append('"'); }
            AddW(_ifOn, "strip"); AddW(_igOn && !_igBroken, "goal");   /* Fable W-1: only what is really drawn */ AddW(_pushOn, "push"); AddW(_mcardOn, "mcard"); AddW(_noticeOn, "notice"); AddW(_capOn, "cap"); AddW(_noteOn, "note"); AddW(_setsOn, "sets"); AddW(_partsOn, "parts"); AddW(_weblookOn, "weblook");
            if (InFmCoinStore.Enabled) { AddW(true, "coin"); AddW(!InFmCoinStore.ChipOn, "-coinchip"); AddW(!InFmCoinStore.CardsOn, "-coincards"); AddW(!InFmCoinStore.FlashOn, "-coinflash"); }
            AddW(SubQListening, "subq"); AddW(_scorerOn && !_scorerBroken, "scorer");
            return sb.Append(']').ToString();
        }

        private void SyncGoalBaseline((string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c)
        {
            if (c.Home != _igHomeRaw || c.Away != _igAwayRaw)
            {
                _igHomeRaw = c.Home;
                _igAwayRaw = c.Away;
                _igClubColorDone = false;
                _igHomeIncFloor = _igAwayIncFloor = _igActiveIncCount = 0;
            }
            int hs = Whole(c.Hs), @as = Whole(c.As);
            if (hs >= 0) _igHs = hs;
            if (@as >= 0) _igAs = @as;
            _igPrevScorers = c.Scorers;
            _igHomeIncFloor = LiveMatch.LastGoalNow(true)?.Count ?? _igHomeIncFloor;
            _igAwayIncFloor = LiveMatch.LastGoalNow(false)?.Count ?? _igAwayIncFloor;
        }

        private void InspectInFmGoalData(DateTime now, (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c)
        {
            if (c.Home != _igHomeRaw || c.Away != _igAwayRaw)
            {
                _igHomeRaw = c.Home;
                _igAwayRaw = c.Away;
                _igHs = _igAs = -1;
                _igPrevScorers = c.Scorers;
                _igHomeIncFloor = _igAwayIncFloor = _igActiveIncCount = 0;
                _igClubColorDone = false;
                DismissInFmGoal();
            }

            int hs = Whole(c.Hs), @as = Whole(c.As);

            // Half-time or full-time whistle hides any active card right away and keeps the score baseline current.
            if (IsHalfTimePeriod(c.Period) || IsFullTimePeriod(c.Period))
            {
                if (_igMode != IgMode.None) DismissInFmGoal();
                if (hs >= 0) _igHs = hs;
                if (@as >= 0) _igAs = @as;
                _igPrevScorers = c.Scorers;
                return;
            }

            // First valid score read of the match (or after turning the switch on mid-match): seed without firing.
            if (_igHs < 0 || _igAs < 0)
            {
                if (hs >= 0 && @as >= 0)
                {
                    _igHs = hs;
                    _igAs = @as;
                    _igPrevScorers = c.Scorers;
                    _igHomeIncFloor = LiveMatch.LastGoalNow(true)?.Count ?? 0;
                    _igAwayIncFloor = LiveMatch.LastGoalNow(false)?.Count ?? 0;
                }
                return;
            }

            if (hs < 0 || @as < 0) return;

            // Score dropped outside a replay (LiveMatch.HoldScore already holds replay rollbacks): VAR disallowed goal.
            if (hs < _igHs || @as < _igAs)
            {
                ShowInFmVar(now, hs, @as, c.Min);
                _igHs = hs;
                _igAs = @as;
                _igPrevScorers = c.Scorers;
                _igHomeIncFloor = Math.Min(_igHomeIncFloor, LiveMatch.LastGoalNow(true)?.Count ?? hs);
                _igAwayIncFloor = Math.Min(_igAwayIncFloor, LiveMatch.LastGoalNow(false)?.Count ?? @as);
                _igActiveIncCount = 0;
                return;
            }

            // Score increased: new GOAL (replaces any active card in place).
            if (hs > _igHs || @as > _igAs)
            {
                bool homeScored = (hs - _igHs) >= (@as - _igAs) && hs > _igHs;
                if (_igMode == IgMode.Goal && _igActiveIncCount > 0)
                {
                    if (_igHomeScored) _igHomeIncFloor = Math.Max(_igHomeIncFloor, _igActiveIncCount);
                    else _igAwayIncFloor = Math.Max(_igAwayIncFloor, _igActiveIncCount);
                }
                else
                {
                    int prevSideScore = homeScored ? _igHs : _igAs;
                    if (homeScored) _igHomeIncFloor = Math.Max(_igHomeIncFloor, prevSideScore);
                    else _igAwayIncFloor = Math.Max(_igAwayIncFloor, prevSideScore);
                }
                _igActiveIncCount = 0;

                var info = LiveMatch.LastGoalNow(homeScored);
                if (info.HasValue && IsMatchFinished(info.Value.Done, c.Period, c.Min))
                {
                    if (_igMode != IgMode.None) DismissInFmGoal();
                    _igHs = hs;
                    _igAs = @as;
                    _igPrevScorers = c.Scorers;
                    return;
                }
                ShowInFmGoal(now, c, hs, @as, homeScored, info);
                _igHs = hs;
                _igAs = @as;
                return;
            }

            // While the GOAL card is open, pick up a late scorer / assist / minute update in place.
            if (_igMode == IgMode.Goal && (now - _igShownAt).TotalSeconds < GoalTotalNow(now))
            {
                var info = LiveMatch.LastGoalNow(_igHomeScored);
                if (info.HasValue && IsMatchFinished(info.Value.Done, c.Period, c.Min))
                {
                    DismissInFmGoal();
                    return;
                }
                RefreshInFmGoalDetails(c, _igHomeScored ? hs : @as, info, initial: false);
            }
            else
            {
                _igPrevScorers = c.Scorers;
            }
        }

        private void ShowInFmGoal(DateTime now,
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c,
            int hs, int @as, bool homeScored,
            (string Scorer, string Assist, string Min, int Count, bool OwnGoal, bool Done)? info)
        {
            bool ours = homeScored == c.MineHome;
            _igGoals++;
            _igMode = IgMode.Goal;
            _igShownAt = now;
            _igHomeScored = homeScored;
            _igHasIncident = false;
            _igSettled = false;
            _igFullOpacity = false;
            _igHot = _igLmbWasDown = _igDismissAsk = false;

            ApplyGoalCardLook();
            var look = GoalPartLook;
            if (_igPartLayer != null) _igPartLayer.style.display = new StyleEnum<DisplayStyle>(ours ? DisplayStyle.Flex : DisplayStyle.None);
            if (_igVarBox.style.display != DisplayStyle.None) _igVarBox.style.display = DisplayStyle.None;

            // Style card for our goal (amber + 5 px club stripe) vs conceded goal (grey, one step smaller).
            Color edge = ours ? look.ResolveClubEdge(TryGetOurClubColor()) : look.OpponentEdge;
            _igCard.style.borderLeftColor = new StyleColor(edge);
            Pad(_igCard, ours ? 18f : 15f, ours ? 11f : 9f);
            _igCard.style.minWidth = new StyleLength(ours ? 380f : 320f);

            SetGoalText(_igTitle, ref _igTitleText, ours ? "GOAL" : "실점");
            _igTitle.style.fontSize = new StyleLength(_weblookOn ? (ours ? 50f : 32f) : (ours ? 44f : 30f));
            _igTitle.style.color = new StyleColor(_weblookOn ? (ours ? look.Text : look.Dim) : (ours ? look.Accent : look.Dim));

            float numSize = _weblookOn ? 25f : (ours ? 26f : 22f);
            _igHomeNum.style.fontSize = new StyleLength(numSize);
            _igAwayNum.style.fontSize = new StyleLength(numSize);
            // Only the scoring side's number is highlighted in amber.
            _igHomeNum.style.color = new StyleColor(homeScored ? look.Accent : look.Text);
            _igAwayNum.style.color = new StyleColor(!homeScored ? look.Accent : look.Text);

            if (_weblookOn) StyleWebMinPill(_igMinute, look, ours);
            else _igMinute.style.color = new StyleColor(ours ? look.Accent : look.Dim);
            _igScorer.style.fontSize = new StyleLength(_weblookOn ? 17f : (ours ? 19f : 18f));
            _igScorer.style.color = new StyleColor(ours ? look.Text : look.Dim);

            SetGoalText(_igHomeClub, ref _igHomeClubText, ShortClub(c.Home));
            SetGoalText(_igAwayClub, ref _igAwayClubText, ShortClub(c.Away));
            SetGoalText(_igHomeNum, ref _igHomeNumText, ScoreText(hs));
            SetGoalText(_igAwayNum, ref _igAwayNumText, ScoreText(@as));

            RefreshInFmGoalDetails(c, homeScored ? hs : @as, info, initial: true);

            _igCard.style.opacity = new StyleFloat(0f);
            SetGoalSlideOffset(IgSlidePx);
            if (_igCard.style.display != DisplayStyle.Flex) _igCard.style.display = DisplayStyle.Flex;

            Plugin.L.LogInfo($"In-FM goal (lab): {(ours ? "GOAL" : "conceded")} {hs}-{@as} ({_igMinText} {_igScorerText}).");
        }

        private void RefreshInFmGoalDetails(
            (string Home, string Away, string Hs, string As, string Min, string Period, bool MineHome, string Scorers) c,
            int sideScore,
            (string Scorer, string Assist, string Min, int Count, bool OwnGoal, bool Done)? info,
            bool initial)
        {
            string clubFallback = ShortClub(_igHomeScored ? c.Home : c.Away);
            string minute = null, scorer = null, assist = "", mile = null;
            int floor = _igHomeScored ? _igHomeIncFloor : _igAwayIncFloor;

            // 1. Prefer FM's per-side incident list once a new goal incident beyond earlier goals has landed.
            if (info.HasValue && !string.IsNullOrWhiteSpace(info.Value.Scorer)
                && (info.Value.Count >= sideScore || info.Value.Count > floor))
            {
                var g = info.Value;
                scorer = g.OwnGoal ? FormatOwnGoal(g.Scorer) : ShortPerson(g.Scorer);
                if (!g.OwnGoal && !string.IsNullOrWhiteSpace(g.Assist)
                    && !string.Equals(g.Assist.Trim(), g.Scorer.Trim(), StringComparison.OrdinalIgnoreCase))
                {
                    assist = "·  도움 " + ShortPerson(g.Assist);
                }
                if (!string.IsNullOrWhiteSpace(g.Min)) minute = FormatMinute(g.Min);
                mile = g.OwnGoal ? "" : GoalMilestone(g.Scorer, _igHomeScored);
                if (!_igHasIncident) _igNameAt = DateTime.UtcNow;
                _igHasIncident = true;
                _igActiveIncCount = g.Count;
                _igPrevScorers = c.Scorers;
            }
            // 1b. goal-fj-v1 (PC ce9451ef: FM's per-side list never answered in the DLL, yet the app's 득점 카드 feed
            // '[fjfeed] got <name> 24′' came seconds later): our goal only, the newest fj item within 3 minutes of the card,
            // never one already used for an earlier goal of this match.
            if (scorer == null && !_igHasIncident && _igMode == IgMode.Goal && _igHomeScored == c.MineHome)
            {
                var lm = LiveMatch.MatchNow;
                var fj = lm == null ? null : InFmFjStore.LatestFor(lm.date + "|" + lm.home + "|" + lm.away, _igShownAt.AddSeconds(-2));
                int cardMin = FirstMinuteNumber(CardMinute(c.Min))   /* plain minute: the feed writes 45+5′ as 50 */;
                if (fj != null && !string.IsNullOrWhiteSpace(fj.Who) && cardMin >= 0 && Math.Abs(fj.T - cardMin) <= 3 && fj.Mid + "|" + fj.T != _igFjUsed)
                {
                    scorer = ShortPerson(fj.Who);
                    if (!string.IsNullOrWhiteSpace(fj.Ast) && !string.Equals(fj.Ast.Trim(), fj.Who.Trim(), StringComparison.OrdinalIgnoreCase))
                        assist = "·  도움 " + ShortPerson(fj.Ast);
                    mile = GoalMilestone(fj.Who, _igHomeScored);
                    _igFjUsed = fj.Mid + "|" + fj.T; _igNameAt = DateTime.UtcNow; _igHasIncident = true;
                    Plugin.L.LogInfo($"In-FM goal (lab): name from fj feed {scorer} {fj.T}′ (FM list {(info.HasValue ? "count " + info.Value.Count + " floor " + floor : "none")}).");
                }
            }
            if (initial && !_igHasIncident && _igWhoDiag < 12)
            {
                _igWhoDiag++;
                Plugin.L.LogInfo($"[goal-who] side {(_igHomeScored ? "H" : "A")} list {(info.HasValue ? "count " + info.Value.Count + " floor " + floor + " name " + (string.IsNullOrWhiteSpace(info.Value.Scorer) ? "-" : "yes") : "none")} live {LiveMatch.LiveNow} need {sideScore}");
            }
            // 2. Fallback to GoalscorersString when it has changed since before this goal.
            else if (false && !_igHasIncident && !string.IsNullOrWhiteSpace(c.Scorers) && c.Scorers != _igPrevScorers)   // Fable R-G1: off (no order or side guarantee)
            {
                string parsed = ParseLastScorer(c.Scorers);
                if (!string.IsNullOrEmpty(parsed))
                {
                    scorer = parsed;
                    _igPrevScorers = c.Scorers;
                }
            }

            if (initial)
            {
                minute ??= CardMinute(c.Min, c.Period);
                scorer ??= clubFallback;
                SetMinuteLabel(minute);
                SetGoalText(_igScorer, ref _igScorerText, scorer);
                SetAssistLabel(assist);
                SetMileLabel(mile ?? "");
                return;
            }

            if (!string.IsNullOrEmpty(minute)) SetMinuteLabel(minute);
            if (!string.IsNullOrEmpty(scorer)) SetGoalText(_igScorer, ref _igScorerText, scorer);
            if (assist.Length > 0 || _igHasIncident) SetAssistLabel(assist);
            if (mile != null) SetMileLabel(mile);
        }

        // milestone-v1: season count = last full report's goals (before this match) + this match's goals so far.
        // Only round numbers (5, 10, 15, 20, 25, 30, 40, 50) get a season line; 2 / 3+ goals today = 멀티골 / 해트트릭.
        private static readonly int[] MileSteps = { 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100 };
        private string GoalMilestone(string scorer, bool home)
        {
            try
            {
                if (!InFmExtraOn("milestone") || string.IsNullOrWhiteSpace(scorer)) return "";
                int today = LiveMatch.GoalsInMatchBy(home, scorer);
                if (today <= 0) return "";
                string multi = today == 2 ? "멀티골" : today == 3 ? "해트트릭" : today > 3 ? "오늘 " + today + "골째" : "";
                string season = "";
                if (LiveHub.SeasonByName(scorer) is { } sb)
                {
                    int n = sb.Goals + today;
                    if (Array.IndexOf(MileSteps, n) >= 0) season = "시즌 " + n + "호 골";
                }
                if (season.Length > 0 && multi.Length > 0) return multi + "  ·  " + season;
                string line = season.Length > 0 ? season : multi;
                if (line.Length > 0 && _igMileText != line) Plugin.L.LogInfo("In-FM goal (lab): milestone '" + line + "' for " + ShortPerson(scorer) + ".");
                return line;
            }
            catch (Exception) { return ""; }
        }

        private void SetMileLabel(string mile)
        {
            if (_igMile == null) return;
            mile ??= "";
            var want = mile.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
            if (_igMile.style.display != want) _igMile.style.display = new StyleEnum<DisplayStyle>(want);
            SetGoalText(_igMile, ref _igMileText, mile);
        }

        private void ShowInFmVar(DateTime now, int hs, int @as, string rawMin)
        {
            _igMode = IgMode.Var;
            _igShownAt = now;
            _igHasIncident = false;
            _igSettled = false;
            _igFullOpacity = false;
            _igHot = _igLmbWasDown = _igDismissAsk = false;

            ApplyGoalCardLook();
            if (_igCard.style.display != DisplayStyle.None) _igCard.style.display = DisplayStyle.None;
            _igVarBox.style.opacity = new StyleFloat(0f);
            SetGoalSlideOffset(IgSlidePx);
            if (_igVarBox.style.display != DisplayStyle.Flex) _igVarBox.style.display = DisplayStyle.Flex;

            Plugin.L.LogInfo($"In-FM goal (lab): VAR disallowed, score now {hs}-{@as} ({FormatMinute(rawMin)}).");
        }

        private void AnimateInFmGoal(DateTime now)
        {
            if (_igMode == IgMode.None) return;
            double total = GoalTotalNow(now);
            double fadeIn = _igMode == IgMode.Goal ? IgFadeIn : IgVarFadeIn;
            double age = (now - _igShownAt).TotalSeconds;
            if (age >= total)
            {
                DismissInFmGoal();
                return;
            }

            _igShownFrames++;
            var active = _igMode == IgMode.Goal ? _igCard : _igVarBox;
            if (age < fadeIn)
            {
                float t = Mathf.Clamp01((float)(age / fadeIn));
                float ease = 1f - (1f - t) * (1f - t);
                active.style.opacity = new StyleFloat(ease);
                SetGoalSlideOffset((1f - ease) * IgSlidePx);
            }
            else if (age <= total - IgFadeOut)
            {
                if (!_igSettled)
                {
                    _igSettled = true;
                    SetGoalSlideOffset(0f);
                }
                if (!_igFullOpacity)
                {
                    _igFullOpacity = true;
                    active.style.opacity = new StyleFloat(1f);
                }
            }
            else
            {
                if (!_igSettled)
                {
                    _igSettled = true;
                    SetGoalSlideOffset(0f);
                }
                float alpha = Mathf.Clamp01((float)((total - age) / IgFadeOut));
                active.style.opacity = new StyleFloat(alpha);
                _igFullOpacity = false;   // who-wait-v1: a late name can bring the card back to full
            }
        }

        private void SetGoalSlideOffset(float downPx)
        {
            if (_igHolder == null || Math.Abs(downPx - _igLastSlide) < 0.05f) return;
            _igLastSlide = downPx;
            if (_moveOn && _mvGoal.HasCustomPos) _igHolder.style.top = new StyleLength(_mvGoal.PosY + downPx);
            else if (_igBuiltPlace == "bl") _igHolder.style.bottom = new StyleLength(IgBottomY - downPx);
            else _igHolder.style.top = new StyleLength((_igBelowBar ? 150f : IgTopY) + downPx);
        }

        private void DismissInFmGoal()
        {
            if (_igMode == IgMode.Goal && _igActiveIncCount > 0)
            {
                if (_igHomeScored) _igHomeIncFloor = Math.Max(_igHomeIncFloor, _igActiveIncCount);
                else _igAwayIncFloor = Math.Max(_igAwayIncFloor, _igActiveIncCount);
            }
            _igActiveIncCount = 0;
            _igMode = IgMode.None;
            _igShownAt = DateTime.MinValue;
            _igHot = _igLmbWasDown = _igDismissAsk = false; _mvGoal.ClearHot();
            if (_igCard != null && _igCard.style.display != DisplayStyle.None) _igCard.style.display = DisplayStyle.None;
            if (_igVarBox != null && _igVarBox.style.display != DisplayStyle.None) _igVarBox.style.display = DisplayStyle.None;
        }

        private void BuildInFmGoal()
        {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFmGoal", 2.5f, out var own);
            _igObject = host;
            _igSettings = own;
            _igBuiltPlace = _igPlace;
            _igLastSlide = -1f;
            root.pickingMode = PickingMode.Ignore;

            var look = GoalPartLook; _igAppliedSet = _setsActiveId;

            _igHolder = new VisualElement { pickingMode = PickingMode.Ignore };
            _igHolder.style.position = new StyleEnum<Position>(Position.Absolute);
            _igHolder.style.alignItems = new StyleEnum<Align>(
                _igPlace == "tc" ? Align.Center : _igPlace == "tr" ? Align.FlexEnd : Align.FlexStart);
            if (_igPlace == "bl")
            {
                _igHolder.style.left = new StyleLength(IgSideX);
                _igHolder.style.bottom = new StyleLength(IgBottomY);
            }
            else if (_igPlace == "tr")
            {
                _igHolder.style.right = new StyleLength(IgSideX);
                _igHolder.style.top = new StyleLength(IgTopY);
            }
            else
            {
                _igHolder.style.left = new StyleLength(0f);
                _igHolder.style.right = new StyleLength(0f);
                _igHolder.style.top = new StyleLength(IgTopY);
            }

            // Main goal / conceded card (hidden until a goal).
            _igCard = new VisualElement { pickingMode = PickingMode.Ignore };
            _igCard.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _igCard.style.flexDirection = new StyleEnum<FlexDirection>(_moveOn ? FlexDirection.Column : FlexDirection.Row);
            if (!_moveOn) _igCard.style.alignItems = new StyleEnum<Align>(Align.Center);
            _igCard.style.minWidth = new StyleLength(380f);
            _igCard.style.maxWidth = new StyleLength(580f);
            _igCard.style.backgroundColor = new StyleColor(look.Bg);
            _igCard.style.borderTopWidth = _igCard.style.borderRightWidth = _igCard.style.borderBottomWidth = new StyleFloat(1f);
            _igCard.style.borderTopColor = _igCard.style.borderRightColor = _igCard.style.borderBottomColor = new StyleColor(look.Border);
            _igCard.style.borderLeftWidth = new StyleFloat(_weblookOn ? 6f : 5f);
            _igCard.style.borderLeftColor = new StyleColor(look.ClubEdge);
            if (_clip) _igCard.style.overflow = _hidden;
            Round(_igCard, _weblookOn ? 3f : 7f);
            Pad(_igCard, _weblookOn ? 22f : 18f, _weblookOn ? 12f : 11f);

            _igTitle = GoalLabel("GOAL", 44f, look.Accent, bold: true);
            _igTitle.style.flexShrink = new StyleFloat(0f);

            var divider = _igDivider = new VisualElement { pickingMode = PickingMode.Ignore };
            divider.style.width = new StyleLength(1f);
            divider.style.alignSelf = new StyleEnum<Align>(Align.Stretch);
            divider.style.marginLeft = new StyleLength(16f);
            divider.style.marginRight = new StyleLength(16f);
            divider.style.marginTop = new StyleLength(3f);
            divider.style.marginBottom = new StyleLength(3f);
            divider.style.backgroundColor = new StyleColor(look.Divider);
            divider.style.flexShrink = new StyleFloat(0f);

            var body = new VisualElement { pickingMode = PickingMode.Ignore };
            body.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            Try(() => body.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            body.style.flexGrow = new StyleFloat(1f);
            body.style.flexShrink = new StyleFloat(1f);
            body.style.minWidth = new StyleLength(0f);

            // Row 1: Home  2 – 1  Away (only the scoring side's number is amber).
            var scoreRow = new VisualElement { pickingMode = PickingMode.Ignore };
            scoreRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            scoreRow.style.alignItems = new StyleEnum<Align>(Align.Center);

            _igHomeClub = GoalLabel("", 18f, look.Text, bold: true);
            _igHomeNum = GoalLabel("", 26f, look.Accent, bold: true);
            _igHomeNum.style.marginLeft = new StyleLength(10f);
            _igHomeNum.style.marginRight = new StyleLength(7f);
            _igHomeNum.style.flexShrink = new StyleFloat(0f);
            _igDash = GoalLabel("–", 18f, look.Dim, bold: false);
            _igDash.style.flexShrink = new StyleFloat(0f);
            _igAwayNum = GoalLabel("", 26f, look.Text, bold: true);
            _igAwayNum.style.marginLeft = new StyleLength(7f);
            _igAwayNum.style.marginRight = new StyleLength(10f);
            _igAwayNum.style.flexShrink = new StyleFloat(0f);
            _igAwayClub = GoalLabel("", 18f, look.Text, bold: true);

            scoreRow.Add(_igHomeClub);
            scoreRow.Add(_igHomeNum);
            scoreRow.Add(_igDash);
            scoreRow.Add(_igAwayNum);
            scoreRow.Add(_igAwayClub);

            // Row 2: minute, scorer, and optional assist.
            var metaRow = new VisualElement { pickingMode = PickingMode.Ignore };
            metaRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            metaRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            metaRow.style.marginTop = new StyleLength(3f);

            _igMinute = GoalLabel("", _weblookOn ? 14f : 18f, look.Accent, bold: true);
            _igMinute.style.marginRight = new StyleLength(9f);
            _igMinute.style.flexShrink = new StyleFloat(0f);
            if (_weblookOn) StyleWebMinPill(_igMinute, look, true);
            _igScorer = GoalLabel("", _weblookOn ? 17f : 19f, look.Text, bold: true);
            _igScorer.style.flexShrink = new StyleFloat(1f);
            _igAssist = GoalLabel("", _weblookOn ? 14.5f : 18f, look.Dim, bold: false);
            _igAssist.style.marginLeft = new StyleLength(8f);
            _igAssist.style.flexShrink = new StyleFloat(1f);
            _igAssist.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

            metaRow.Add(_igMinute);
            metaRow.Add(_igScorer);
            metaRow.Add(_igAssist);

            body.Add(scoreRow);
            body.Add(metaRow);
            // milestone-v1 (jacob 12-14 '넣어바'): one small line under the scorer, e.g. '시즌 10호 골' / '해트트릭'. Off word '-milestone'.
            _igMile = GoalLabel("", 15f, look.Accent, bold: true);
            _igMile.style.marginTop = new StyleLength(2f);
            _igMile.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            body.Add(_igMile);

            if (_moveOn) { _igMainRow = new VisualElement { pickingMode = PickingMode.Ignore }; _igMainRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); _igMainRow.style.alignItems = new StyleEnum<Align>(Align.Center); _igMainRow.Add(_igTitle); _igMainRow.Add(divider); _igMainRow.Add(body); _igCard.Add(_mvGoal.BuildHandleBar(this, _igHolder, _igCard, look, "GOAL", _igPlace == "tr", _igPlace == "tc" ? 730f : IgSideX, IgTopY, 460f, f => _igMainRow.style.display = new StyleEnum<DisplayStyle>(f ? DisplayStyle.None : DisplayStyle.Flex))); _igCard.Add(_igMainRow); }
            else { _igCard.Add(_igTitle); _igCard.Add(divider); _igCard.Add(body); Try(() => { _igClose = BuildGoalCloseButton(look); _igCard.Add(_igClose); }); }

            // Single-line VAR disallowed-goal strip (3 s).
            _igVarBox = new VisualElement { pickingMode = PickingMode.Ignore };
            _igVarBox.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _igVarBox.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _igVarBox.style.alignItems = new StyleEnum<Align>(Align.Center);
            _igVarBox.style.backgroundColor = new StyleColor(look.Bg);
            _igVarBox.style.borderTopWidth = _igVarBox.style.borderRightWidth = _igVarBox.style.borderBottomWidth = new StyleFloat(1f);
            _igVarBox.style.borderTopColor = _igVarBox.style.borderRightColor = _igVarBox.style.borderBottomColor = new StyleColor(look.Border);
            _igVarBox.style.borderLeftWidth = new StyleFloat(_weblookOn ? 6f : 5f);
            _igVarBox.style.borderLeftColor = new StyleColor(look.CancelEdge);
            Round(_igVarBox, _weblookOn ? 3f : 7f);
            Pad(_igVarBox, 16f, 9f);
            _igVarLabel = GoalLabel("VAR · 골 취소", 19f, look.Text, bold: true);
            _igVarBox.Add(_igVarLabel);

            DecorateGoalPart(_igCard, look);
            _igHolder.Add(_igCard);
            _igHolder.Add(_igVarBox);
            root.Add(_igHolder);

            _igTitleText = _igHomeClubText = _igHomeNumText = _igAwayNumText = _igAwayClubText = _igMinText = _igScorerText = _igAssistText = _igMileText = null;
            _igCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM goal (lab): built inside FM at '{_igPlace}' in {_igCreateMs:0.0} ms, {how}.");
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

        /// <summary>The small × in the GOAL box's top-right corner: the sole element that receives pointer events (Toast pattern).</summary>
        private Button BuildGoalCloseButton(InFmLook look)
        {
            _igCloseHandler = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(
                new Action(() => _igDismissAsk = true));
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
            Round(close, _weblookOn ? 3f : 5f);
            if (_haveFont) Try(() => close.style.unityFontDefinition = new StyleFontDefinition(_font));
            close.pickingMode = PickingMode.Position;
            close.add_clicked(_igCloseHandler);

            _igHot = false;
            var entered = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(
                new Action<PointerEnterEvent>(_ => _igHot = true));
            var left = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(
                new Action<PointerLeaveEvent>(_ => _igHot = false));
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
            _igUpdates++;
        }

        private void SetMinuteLabel(string minute)
        {
            minute ??= "";
            bool show = minute.Length > 0;
            var want = show ? DisplayStyle.Flex : DisplayStyle.None;
            if (_igMinute.style.display != want) _igMinute.style.display = new StyleEnum<DisplayStyle>(want);
            SetGoalText(_igMinute, ref _igMinText, minute);
        }

        private void SetAssistLabel(string assist)
        {
            assist ??= "";
            bool show = assist.Length > 0;
            var want = show ? DisplayStyle.Flex : DisplayStyle.None;
            if (_igAssist.style.display != want) _igAssist.style.display = new StyleEnum<DisplayStyle>(want);
            SetGoalText(_igAssist, ref _igAssistText, assist);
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

        private void HideInFmGoal(string why)
        {
            bool had = _igObject != null;
            try { if (_igObject != null) UnityEngine.Object.Destroy(_igObject); } catch (Exception) { }
            try { if (_igSettings != null) UnityEngine.Object.Destroy(_igSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM goal (lab): removed (" + why + ").");
            _igObject = null;
            _igSettings = null;
            _mvGoal.Detach(); _igHolder = _igCard = _igMainRow = _igDivider = _igVarBox = _igPartLayer = null;
            _igTitle = _igHomeClub = _igHomeNum = _igDash = _igAwayNum = _igAwayClub = _igMinute = _igScorer = _igAssist = _igVarLabel = _igMile = null;
            _igClose = null;
            _igCloseHandler = null;
            _igHover.Clear();
            _igHot = _igLmbWasDown = _igDismissAsk = false;
            _igBuiltPlace = null;
            _igBelowBar = false;
            _igMode = IgMode.None;
            _igLastSlide = -1f;
        }

        // Channel v1 hook: push body "set":"paper" updates _setsPushId for the next card.
        internal void ApplyInFmPushSet(string setId) { _setsPushId = string.IsNullOrWhiteSpace(setId) ? null : setId; UpdateInFmSet(_setsOn); }

        private void UpdateInFmSet(bool on)
        {
            string prev = _setsActiveId; bool prevOn = _setsOn; _setsOn = on;
            _igLook = on ? InFmLook.FromName(_setsPushId ?? _setsSwitchId, out _setsActiveId, _weblookOn) : InFmLook.FromName(null, out _setsActiveId, _weblookOn);
            if (on != prevOn || _setsActiveId != prev) Plugin.L.LogInfo("In-FM sets (lab): " + (on ? "on (" + _setsActiveId + ")" : "off (muk)") + ".");
            if (_setsActiveId != prev) RebuildInFmForSet();
        }

        // infm-weblook-v1 shared web frame helpers (ov-one-v1 + pp-web-v1 + mod-fjcard.js)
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

        // set-swap-v1 (PC 12-14 kit-e5d6ee90): bar/info/scorer/pp/ht/ft take their background at build time,
        // so a set change mid-match left them on the old background with the new text colours. Rebuild them once.
        private void RebuildInFmForSet()
        {
            try
            {
                if (_partsOn && _igObject != null) HideInFmGoal("set change");
                if (_barObject != null) HideInFmBar("set change");
                if (_infoObject != null) HideInFmInfo("set change");
                if (_scorerObject != null) DestroyScorerDocument("set change");   // Fable S-3: keep the loaded faces
                if (_subObject != null) DropSubView();
                if (_ppObject != null) HideInFmPp("set change");
                if (_htObject != null) HideInFmHt("set change");
                if (_ftObject != null) { bool was = _ftActive; HideInFmFt("set change"); if (was) _ftShownKey = null; }
                if (_moveOn) { if (_ifObject != null) HideInFm("set change"); if (_igObject != null) HideInFmGoal("set change"); if (_ipObject != null) HideInFmPush("set change"); }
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

        private void ApplyGoalCardLook()
        {
            if (_igAppliedSet == _setsActiveId || _igCard == null) return;
            _igAppliedSet = _setsActiveId; var look = GoalPartLook;
            _igCard.style.backgroundColor = new StyleColor(look.Bg);
            _igCard.style.borderTopColor = _igCard.style.borderRightColor = _igCard.style.borderBottomColor = new StyleColor(look.Border);
            if (_igDivider != null) _igDivider.style.backgroundColor = new StyleColor(look.Divider);
            if (_igHomeClub != null) _igHomeClub.style.color = new StyleColor(look.Text);
            if (_igAwayClub != null) _igAwayClub.style.color = new StyleColor(look.Text);
            if (_igDash != null) _igDash.style.color = new StyleColor(look.Dim);
            if (_igAssist != null) _igAssist.style.color = new StyleColor(look.Dim);
            if (_igMile != null) _igMile.style.color = new StyleColor(look.Accent);
            if (_igClose != null) { _igClose.style.color = new StyleColor(look.Dim); _igClose.style.backgroundColor = new StyleColor(look.CloseBg); _igClose.style.borderTopColor = _igClose.style.borderBottomColor = _igClose.style.borderLeftColor = _igClose.style.borderRightColor = new StyleColor(look.Border); }
            if (_igVarBox != null) { _igVarBox.style.backgroundColor = new StyleColor(look.Bg); _igVarBox.style.borderTopColor = _igVarBox.style.borderRightColor = _igVarBox.style.borderBottomColor = new StyleColor(look.Border); _igVarBox.style.borderLeftColor = new StyleColor(look.CancelEdge); }
            if (_igVarLabel != null) _igVarLabel.style.color = new StyleColor(look.Text);
        }

        private void LogInFmSetsMinute(DateTime now)
        {
            if (_setsLogAt == DateTime.MinValue) { _setsLogAt = now; return; }
            if ((now - _setsLogAt).TotalSeconds < 60) return;
            if (_setsOn)
            {
                // sets-log-v2 (PC kit-49feea2d 'muk 358–444 µs/frame'): that number was per CHECK (frames of the strip/goal pieces, both off, + checks);
                // now per real frame, plus the per-check cost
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

        /// <summary>prematch-v1: the clock still reads 0 (00:00 / 0′ / empty) = before kick-off.</summary>
        private static bool IsPreKick(string min)
        {
            if (string.IsNullOrWhiteSpace(min)) return true;
            foreach (char ch in min) if (ch >= '1' && ch <= '9') return false;
            return true;
        }

        /// <summary>min-clock-v1 (PC be322ae9 GOAL card '12:49′'): FM's mm:ss clock → the minute in play, as FM's goal lists write it
        /// (12:49 → 13′). Only for card minutes; the board keeps FM's clock through FormatMinute.</summary>
        private static string CardMinute(string raw, string period = null)
        {
            string t = raw?.Trim() ?? "";
            if (FmClockRx.IsMatch(t) && int.TryParse(t.Substring(0, t.IndexOf(':')), out int mm))
            {
                // card-stop-v1 (PC ce9451ef: 45+5′ goal showed '50′'): past the period's regular end → '45+5′' like FM's lists.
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

        /// <summary>Extracts the latest scorer's name from FM's GoalscorersString (skipping bare minute tokens like "63'" in multi-goal entries).</summary>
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
            // Trim trailing "(23, 63)" or "63'" annotations while preserving the player's name letters.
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
            // Guard against FM's transient kick-off HasResult=True before minute 80 unless period confirms the end phase.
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
