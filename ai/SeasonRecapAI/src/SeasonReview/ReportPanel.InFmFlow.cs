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
            public string HeldH, HeldA;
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

            var safe = HoldForSpoiler(now, c);
            bool held = safe.Hs != c.Hs || safe.As != c.As;
            int h = Whole(safe.Hs), a = Whole(safe.As), goals = h >= 0 && a >= 0 ? h + a : -1;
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
                if (held) { s.HeldH = c.Hs; s.HeldA = c.As; } // identity only, never parse or draw a held value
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
            if (!held && goals >= 0) {
                // Resolve a delayed boundary only against its own released score, not a later goal.
                int edge = _flowLast >= 60 ? 60 : _flowLast >= 45 ? 45 : 15;
                if (_flowRing[edge & 15].Minute == edge)
                    ResolveFlowScore(ref _flowRing[edge & 15], safe.Hs, safe.As, goals);
                if (_flowPending) ResolveFlowScore(ref _flowTo, safe.Hs, safe.As, goals);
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
            if (!_flowPending || held || FlowBusy()) return;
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

        private static void ResolveFlowScore(ref FlowSample s, string home, string away, int goals)
        {
            if (s.HeldH == null) {
                if (goals < s.Goals) s.Goals = goals;
                return;
            }
            if (s.HeldH == home && s.HeldA == away) s.Goals = goals;
            else if (goals != s.Goals) s.Goals = -1;
            s.HeldH = s.HeldA = null;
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
                // CopyMatchStats uses 0 for a missing side. Keep real zeros distinct from unknown.
                return new(stat.Home > 0 ? stat.Home : Read(m.hStats, key, alt),
                    stat.Away > 0 ? stat.Away : Read(m.aStats, key, alt));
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
            int goals = b.Goals >= 0 && x.Goals >= 0 && b.HeldH == null && x.HeldH == null ? x.Goals - b.Goals : 0;
            var (host, root, _) = CreateDocument(OwnName + "InFmFlow", 2.02f, out _flowSettings);
            _flowObject = host; root.pickingMode = PickingMode.Ignore;
            var l = _igLook;
            var box = _flowBox = MakeRecapCardBox(l, l.Accent, l.Bg, 4f, _weblookOn ? 3f : 7f, 0f, 0f);
            SetPushFrame(box, null); box.pickingMode = PickingMode.Ignore; box.style.position = Position.Absolute;
            float right = RightBesidePp(24f, InfoWidth), top = 148f, floor = 12f / PpPanelScale();
            if (_infoVisible && _infoCard != null) {
                var r = _infoCard.worldBound; float end = Screen.width / PpPanelScale() - right;
                if (r.xMin < end && r.xMax > end - InfoWidth && r.yMin < top + PushFrameH && r.yMax > top)
                    top = r.yMax + 8f;
            }
            top = Mathf.Max(0f, Mathf.Min(top, Screen.height / PpPanelScale() - PushFrameH));
            box.style.right = right; box.style.top = top;
            root.Add(box);

            VisualElement Row(VisualElement parent, float height, float pad, bool band) {
                var row = MakeFtRow(); row.style.height = height; Pad(row, pad, 0f);
                if (band) row.style.backgroundColor = new StyleColor(l.CloseBg);
                row.style.borderBottomWidth = new StyleFloat(1f); row.style.borderBottomColor = new StyleColor(l.Divider);
                parent.Add(row); return row;
            }
            Label TextAt(VisualElement row, string text, float size, Color color, float width = 0f) {
                var t = GoalLabel(text, Mathf.Max(size, floor), color, true);
                if (width > 0) { t.style.width = width; t.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter); }
                row.Add(t); return t;
            }
            var head = Row(box, 34f, 8f, false);
            TextAt(head, ScoreText(b.Minute) + "–" + ScoreText(x.Minute) + "′", 16f, l.Accent).style.marginRight = 8f;
            TextAt(head, "15분 흐름", 15f, l.Text).style.flexGrow = new StyleFloat(1f);
            if (goals > 0) TextAt(head, "이 사이 골 " + ScoreText(goals), 15f, l.Accent);
            _flowBody = new VisualElement { pickingMode = PickingMode.Ignore }; box.Add(_flowBody);
            var cols = Row(_flowBody, 26f, 6f, true);
            var ours = Row(_flowBody, 31f, 6f, false); var theirs = Row(_flowBody, 31f, 6f, false);
            TextAt(cols, "팀", 14f, l.Dim, 54f); TextAt(ours, "우리", 15f, l.Accent, 54f);
            TextAt(theirs, "상대", 15f, l.Text, 54f);
            void Column(string title, FlowPair pair, float width, bool dec = false, bool pct = false) {
                string Value(double v) => !double.IsFinite(v) ? "–" : pct ? FormatStatNumber(v, 0, true)
                    : "+" + v.ToString(dec ? "0.0" : "0", CultureInfo.InvariantCulture);
                TextAt(cols, title, 14f, l.Dim, width);
                double us = pair.At(home), them = pair.At(!home);
                TextAt(ours, Value(us), 17f, us > them ? l.Accent : l.Text, width);
                TextAt(theirs, Value(them), 17f, them > us ? l.Accent : l.Text, width);
            }
            Column("슈팅", shots, 44f); Column("유효", target, 47f); Column("xG", xg, 52f, true);
            Column("코너", corners, 47f); Column(_flowAverage ? "점유율" : "현 점유", x.Poss, 69f, pct: true);
            var foot = Row(_flowBody, 36f, 12f, true);
            TextAt(foot, "비서", 14f, l.Accent).style.marginRight = 10f;
            TextAt(foot, FlowSummary(shots, xg, home), 15f, l.Text);
            _flowEnd = now.AddSeconds(11); _flowClose ??= CloseFlow;
            _mvFlow ??= new InFmMover("flow", true) { OnlyThis = true };
            _mvFlow.AttachHeader(this, head, box, box, l, true, right, top, InfoWidth, FoldFlow);
        }

        private void FoldFlow(bool folded)
        {
            _flowBox.style.height = folded ? 36f : PushFrameH;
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
