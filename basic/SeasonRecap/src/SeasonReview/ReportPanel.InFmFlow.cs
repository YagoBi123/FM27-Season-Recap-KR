using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // infm-flow-v1. Match minutes index the ring. Real time controls the wait and display.
        private readonly record struct FlowPair(double Home, double Away)
        {
            public double At(bool home) => home ? Home : Away;
            private static double Inc(double a, double b) => a >= b ? a - b : double.NaN;
            public FlowPair Since(FlowPair b) => new(Inc(Home, b.Home), Inc(Away, b.Away));
        }
        private struct FlowSample
        {
            public int Minute, Goals;
            public FlowPair Shots, Target, Xg, Corners, Poss;
        }

        private bool _flowOn, _flowBroken, _flowPending, _flowAverage, _flowHalfFinal;
        private int _flowLast = -1;
        private string _flowHome, _flowAway, _flowDate;
        private FlowSample[] _flowRing;
        private LiveMatch.StatSnap[] _flowStats;
        private FlowSample _flowFrom, _flowTo;
        private InFmMover _mvFlow;
        private GameObject _flowObject;
        private PanelSettings _flowSettings;
        private VisualElement _flowBox, _flowBody;
        private Action _flowClose;
        private DateTime _flowNext, _flowDeadline, _flowEnd, _flowLog, _flowTalkCheck;
        private long _flowTicks, _flowFrames;

        private void TickInFmFlow()
        {
            if (!_flowOn) return;
            var now = DateTime.UtcNow;
            long start = Stopwatch.GetTimestamp();
            try {
                if (now >= _flowNext) { _flowNext = now.AddMilliseconds(250); LookFlow(now); }
                if (_flowBox == null) return;
                if (_open || _ifAside || FlowBusy() || now >= _flowEnd) { CloseFlow(); return; }
                _mvFlow.Tick(this, _flowDate, true, _flowClose);
            }
            catch (Exception e) { FailFlow(e); }
            finally {
                long elapsed = Stopwatch.GetTimestamp() - start;
                if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.Flow, elapsed);
                _flowTicks += elapsed; ++_flowFrames;
                if (_flowLog == default) _flowLog = now;
                if ((now - _flowLog).TotalSeconds >= 60) {
                    try {
                        if (!_flowBroken && LiveMatch.LiveNow)
                            Plugin.L.LogInfo($"In-FM flow (lab) last minute: {_flowFrames} frames, {_flowTicks * 1e6 / Stopwatch.Frequency / _flowFrames:0.00} µs/frame.");
                    } catch (Exception) { }
                    _flowLog = now; _flowTicks = _flowFrames = 0;
                }
            }
        }

        private bool FlowBusy() => IsInFmGoalShowing || (_ifOn && _ifGoalShown) ||
            IsInFmScorerShowing || _subActive != null || _ogShown > 0;

        private void LookFlow(DateTime now)
        {
            var m = LiveMatch.MatchNow;
            if (m?.home == null || m.away == null || LiveMatch.CardNow is not { } c) {
                if (_flowPending || _flowBox != null) CloseFlow();
                return; // A short feed gap must not re-arm a minute or revive a failed piece.
            }
            if (_flowHome != m.home || _flowAway != m.away || (_flowDate != null && m.date != null && m.date != _flowDate)) {
                CloseFlow();
                _flowHome = m.home; _flowAway = m.away; _flowDate = m.date;
                _flowLast = -1; _flowBroken = _flowHalfFinal = false; _flowTalkCheck = default;
                _flowRing ??= new FlowSample[16]; Array.Clear(_flowRing, 0, 16);
                _flowStats ??= new LiveMatch.StatSnap[8];
            }
            _flowDate ??= m.date;
            if (_flowBroken) return;
            bool ht = IsHalfTimePeriod(c.Period);
            int min = ht ? 45 : FirstMinuteNumber(c.Min);
            if (m.replay == "True" || c.Period is "TeamTalk" or "FullTimeTeamTalk" or "DressingRoom" ||
                IsMatchFinished(m.done, c.Period, c.Min) || min < 0 ||
                (!ht && (IsDressingRoomBreak(c.Period, c.Min) || IsShootoutOrBreak(c.Period, c.Min)))) {
                if (_flowPending || _flowBox != null) CloseFlow();
                return;
            }

            // Do not put delayed statistics into the ring. A cancelled score must
            // not become the next 15-minute comparison's starting point.
            if (InFmStatsHeld) return;
            int h = Whole(c.Hs), a = Whole(c.As), goals = h >= 0 && a >= 0 ? h + a : -1;
            // 45+ added time belongs to the first half. Prefer the HT totals as the 60' baseline.
            bool added = min >= 45 && !ht && (c.Period?.Contains("First", StringComparison.OrdinalIgnoreCase) == true
                || c.Period?.Contains("전반") == true || c.Min?.StartsWith("45+", StringComparison.Ordinal) == true);
            // Save the first 45' even if the break is never seen. On the transition, correct it
            // once from the HT detail without polling CopyMatchStats twice in minute 45.
            bool finishHalf = min == 45 && !added && _flowLast == 45 && !_flowHalfFinal;
            if (finishHalf || (min > _flowLast && min <= 75 && (min == 45 || !added))) {
                _flowLast = min;
                if (min == 45) _flowHalfFinal = !added;
                int n = finishHalf ? 0 : LiveMatch.CopyMatchStats(_flowStats);
                var s = new FlowSample { Minute = min, Goals = goals,
                    Shots = FlowStat(m, n, "슈팅", "TotalShots", "Shots"),
                    Target = FlowStat(m, n, "유효 슈팅", "ShotsOnTarget"),
                    Xg = FlowStat(m, n, "xG", "ExpectedGoals"),
                    Corners = FlowStat(m, n, "코너킥", "Corners"),
                    Poss = FlowStat(m, n, "점유율", "TotalPossession", "Possession") };
                if (!finishHalf || (m.hStats != null && m.aStats != null)) _flowRing[min & 15] = s;
                if (min is 15 or 30 or 60 or 75) {
                    CloseFlow();
                    // Kick-off is a known zero. Never substitute a nearby minute for a missing boundary.
                    _flowFrom = min == 15 ? default : _flowRing[(min - 15) & 15];
                    _flowTo = s; _flowAverage = AveragePossession(min, ref _flowTo);
                    _flowDeadline = now.AddSeconds(20);
                    _flowPending = _flowFrom.Minute == min - 15;
                }
            }
            if (goals >= 0) {
                int edge = _flowLast >= 60 ? 60 : _flowLast >= 45 ? 45 : 15;
                ref var previous = ref _flowRing[edge & 15];
                if (previous.Minute == edge && previous.Goals > goals) previous.Goals = goals;
                // VAR can retract a goal after the first safe read, while another card has priority.
                if (_flowPending && goals < _flowTo.Goals) _flowTo.Goals = goals;
                if (_flowBox != null && goals < _flowTo.Goals) { CloseFlow(); return; }
            }
            if (!_flowPending && _flowBox == null) return;
            if (ht || _open || _ifAside || _ftActive || _htObject != null || (_flowPending && now > _flowDeadline)) {
                CloseFlow(); return;
            }
            // The common step-aside path covers tactics and fmmodal. With fmmodal off, only
            // check the existing FM flow reader while a card is pending or visible.
            if (!_fmmodalOn && now >= _flowTalkCheck) {
                _flowTalkCheck = now.AddMilliseconds(500);
                if (ReadFmFlow(now) != null) { CloseFlow(); return; }
            }
            if (!_flowPending || FlowBusy()) return;
            _flowPending = false;
            DrawFlow(now, c.MineHome);
        }

        // Mean of 15 observed possession readings, not a difference between two percentages.
        private bool AveragePossession(int end, ref FlowSample to)
        {
            double h = 0, a = 0;
            for (int i = end - 14; i <= end; i++) {
                ref var s = ref _flowRing[i & 15];
                if (s.Minute != i || !double.IsFinite(s.Poss.Home + s.Poss.Away) || s.Poss.Home + s.Poss.Away <= 0)
                    return false;
                h += s.Poss.Home; a += s.Poss.Away;
            }
            to.Poss = new FlowPair(h / 15, a / 15);
            return true;
        }

        // CopyMatchStats respects info.stats. Recover filtered fields only from the same read-only detail.
        private FlowPair FlowStat(LiveMatch.Detail m, int n, string label, string key, string alt = null)
        {
            static double Read(Dictionary<string, double> map, string k, string k2) =>
                map != null && (map.TryGetValue(k, out double v) || (k2 != null && map.TryGetValue(k2, out v)))
                && double.IsFinite(v) && v >= 0 ? v : double.NaN;
            for (int i = 0; i < n; i++) {
                ref var stat = ref _flowStats[i];
                if (stat.Label != label) continue;
                return new(stat.HasHome ? stat.Home : double.NaN, stat.HasAway ? stat.Away : double.NaN);
            }
            return new(Read(m.hStats, key, alt), Read(m.aStats, key, alt));
        }

        private static string FlowSummary(FlowPair shots, FlowPair xg, bool home)
        {
            double diff = shots.At(home) - shots.At(!home), quality = xg.At(home) - xg.At(!home);
            double margin = (double.IsNaN(diff) ? 0 : diff) + (double.IsNaN(quality) ? 0 : quality * 5);
            if (margin >= 2) return "우리가 몰아붙여요";
            if (margin <= -2) return "상대 흐름이에요";
            if (double.IsNaN(diff) && double.IsNaN(quality)) return "기록을 기다리고 있어요";
            return shots.Home + shots.Away <= 1 ? "조용한 15분이에요" : "팽팽한 15분이에요";
        }

        private void DrawFlow(DateTime now, bool home)
        {
            using var buildTime = InFmPerf.Enabled ? new InFmPerf.Timer(PerfPart.Flow, true) : default;
            var x = _flowTo; var b = _flowFrom;
            var shots = x.Shots.Since(b.Shots); var target = x.Target.Since(b.Target);
            var xg = x.Xg.Since(b.Xg); var corners = x.Corners.Since(b.Corners);
            int goals = b.Goals >= 0 && x.Goals >= 0 ? x.Goals - b.Goals : 0;
            var (host, root, _) = CreateDocument(OwnName + "InFmFlow", 2.02f, out _flowSettings);
            _flowObject = host; root.pickingMode = PickingMode.Ignore;
            bool standard = _igLook.Id == "muk";
            var l = standard ? Set51.Standard : _igLook;
            float unit = PpPx(1f);
            float width = InfoWidth * unit, height = PushFrameH * unit;
            Color clock = standard ? Set51.Mint : l.Accent;
            Color edge = Set51.Club(l.ResolveClubEdge(TryGetOurClubColor()));
            var box = _flowBox = MakeRecapCardBox(l.Accent, l.Bg, 0f, 0f);
            SetPushFrame(box, null); box.pickingMode = PickingMode.Ignore; box.style.position = Position.Absolute;
            box.style.width = box.style.minWidth = box.style.maxWidth = new StyleLength(width);
            box.style.height = height;
            if (standard) Set51.Frame(box, edge, unit);
            float right = RightBesidePp(24f * unit, width), top = 148f * unit, floor = 11.5f / PpPanelScale();
            if (_infoVisible && _infoCard != null) {
                var r = _infoCard.worldBound; float end = Screen.width / PpPanelScale() - right;
                if (r.xMin < end && r.xMax > end - width && r.yMin < top + height && r.yMax > top)
                    top = r.yMax + 8f;
            }
            top = Mathf.Max(0f, Mathf.Min(top, Screen.height / PpPanelScale() - height));
            box.style.right = right; box.style.top = top;
            root.Add(box);

            VisualElement Row(VisualElement parent, float h, Color bg)
            {
                var row = MakeFtRow();
                row.style.height = h * unit;
                row.style.backgroundColor = new StyleColor(bg);
                Pad(row, 7f * unit, 0f);
                parent.Add(row);
                return row;
            }

            Label TextAt(VisualElement row, string text, float size, Color color, float share = 0f)
            {
                var t = GoalLabel(text, Mathf.Max(size * unit, floor), color, true);
                if (share > 0)
                {
                    t.style.width = new StyleLength(Length.Percent(share));
                    t.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                }
                row.Add(t);
                return t;
            }

            // Columns use the same percentages across all three rows. The independent
            // 15-minute card never inserts a chart or a flow line in the player board.
            var head = Row(box, 34f, standard ? Set51.Head : l.CloseBg);
            var minute = TextAt(head, ScoreText(b.Minute) + "–" + ScoreText(x.Minute) + "′", 15f, clock);
            minute.style.backgroundColor = new StyleColor(standard ? Pc(22, 59, 65) : l.Bg);
            Pad(minute, 6f * unit, 1f * unit);
            Round(minute, 4f * unit);
            minute.style.marginRight = 8f * unit;
            TextAt(head, "15분 흐름", 16f, l.Text).style.flexGrow = 1f;
            if (goals > 0) TextAt(head, "이 사이 골 " + ScoreText(goals), 14f, l.Accent);
            _flowBody = new VisualElement { pickingMode = PickingMode.Ignore };
            box.Add(_flowBody);
            var cols = Row(_flowBody, 25f, standard ? Set51.Sub : l.CloseBg);
            var ours = Row(_flowBody, 31f, l.Bg);
            var theirs = Row(_flowBody, 31f, l.Bg);
            ours.style.borderBottomWidth = 1f;
            ours.style.borderBottomColor = new StyleColor(l.Divider);
            TextAt(cols, "팀", 14f, l.Dim, 15f);
            TextAt(ours, "우리", 14f, l.Accent, 15f);
            TextAt(theirs, "상대", 14f, standard ? Set51.Sky : l.Text, 15f);
            void Column(string title, FlowPair pair, float share, bool dec = false, bool pct = false)
            {
                string Value(double v) => !double.IsFinite(v) ? "—" : pct ? FormatStatNumber(v, 0, true)
                    : "+" + v.ToString(dec ? "0.00" : "0", CultureInfo.InvariantCulture);
                TextAt(cols, title, 14f, l.Dim, share);
                double us = pair.At(home), them = pair.At(!home);
                TextAt(ours, Value(us), 16f, us > them ? l.Accent : l.Text, share);
                TextAt(theirs, Value(them), 16f, them > us ? (standard ? Set51.Sky : l.Accent) : l.Text, share);
            }
            Column("슈팅", shots, 14f); Column("유효", target, 14f); Column("xG", xg, 21f, true);
            Column("코너", corners, 14f); Column(_flowAverage ? "점유율" : "현 점유", x.Poss, 22f, pct: true);
            var foot = Row(_flowBody, 35f, l.CloseBg);
            TextAt(foot, "비서", 14f, l.Accent).style.marginRight = 10f * unit;
            TextAt(foot, FlowSummary(shots, xg, home), 15f, l.Text);
            _flowEnd = now.AddSeconds(11); _flowClose ??= CloseFlow;
            _mvFlow ??= new InFmMover("flow", true) { OnlyThis = true };
            _mvFlow.AttachHeader(this, head, box, box, l, true, right / unit, top / unit, width, FoldFlow);
        }

        private void FoldFlow(bool folded)
        {
            _flowBox.style.height = PpPx(folded ? 38f : PushFrameH);
            SetFtDisplay(_flowBody, !folded);
        }

        private void CloseFlow()
        {
            _flowPending = false;
            try { _mvFlow?.Detach(); } catch (Exception) { }
            try { if (_flowObject != null) UnityEngine.Object.Destroy(_flowObject); } catch (Exception) { }
            try { if (_flowSettings != null) UnityEngine.Object.Destroy(_flowSettings); } catch (Exception) { }
            _flowObject = null; _flowSettings = null; _flowBox = _flowBody = null;
        }

        private void FailFlow(Exception e)
        {
            if (_flowBroken) return;
            _flowBroken = true; CloseFlow();
            try { Plugin.L.LogWarning("In-FM flow (lab) off for this match: " + e.Message); } catch (Exception) { }
        }
    }
}
