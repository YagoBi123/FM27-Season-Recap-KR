using System;
using System.Collections.Generic;
using System.Diagnostics;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;
using Fixture = SeasonReview.LiveMatch.OtherScore;
using Standing = SeasonReview.LiveMatch.OtherRow;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private readonly record struct Flash(Fixture Score, DateTime At, bool Home, bool Away, string Rank, string Zone, string Race);
        private bool _othergoalOn, _otherAll, _ogBroken, _ogDirty;
        private string _ogKey, _ogHome, _ogAway;
        private DateTime _ogLook, _ogPoll, _ogStart, _ogLog;
        private long _ogFrames, _ogTicks;
        private int _ogCount, _ogTeams, _ogShown;
        private Fixture[] _ogLast = new Fixture[64], _ogScores = new Fixture[64];
        private Standing[] _ogBefore = new Standing[64], _ogTable = new Standing[64];
        private readonly List<Flash> _ogQueue = new(16);
        private GameObject _ogObject;
        private PanelSettings _ogSettings;
        private VisualElement _ogBox, _ogBody, _ogSecond;
        private readonly Label[,] _ogLabels = new Label[2, 5];
        private Il2CppSystem.Action<MeshGenerationContext> _ogBall;
        private Action _ogClose;
        private float _ogOpacity, _ogFont;

        private void TickInFmOther()
        {
            if (_ogBroken) return;
            if (!_othergoalOn) { if (_ogKey != null) ResetOther(); return; }
            long start = Stopwatch.GetTimestamp(); var now = DateTime.UtcNow;
            try {
                _ogFrames++;
                if (now >= _ogLook) { _ogLook = now.AddMilliseconds(250); LookOther(now); }
                if (_ogShown == 0 || _ogBox == null) return;
                _mvOther.Tick(this, _ogKey, true, _ogClose);
                if (_ogShown == 0) return;
                double age = (now - _ogStart).TotalSeconds;
                if (age >= 5) { CloseOther(); return; }
                float a = Mathf.Clamp01((float)Math.Min(age, 5 - age) * 4f);
                if (a != _ogOpacity) _ogBox.style.opacity = _ogOpacity = a;
            }
            catch (Exception e) { FailOther(e); }
            finally {
                try {
                    _ogTicks += Stopwatch.GetTimestamp() - start;
                    if (_ogLog == default) _ogLog = now;
                    if ((now - _ogLog).TotalSeconds >= 60) {
                        Plugin.L.LogInfo($"In-FM othergoal (lab) last minute: {_ogFrames} frames, {_ogTicks * 1e6 / Stopwatch.Frequency / _ogFrames:0.00} µs/frame.");
                        _ogFrames = _ogTicks = 0; _ogLog = now;
                    }
                } catch (Exception) { }
            }
        }

        private void LookOther(DateTime now)
        {
            var m = LiveMatch.MatchNow;
            if (_open || m == null || m.replay == "True" || IsHalfTimePeriod(m.period) || IsMatchFinished(m.done, m.period, m.time)
                || LiveMatch.CardNow is not { } c) { if (_ogKey != null) ResetOther(); return; }
            if (_ogHome != c.Home || _ogAway != c.Away || _ogKey != (m.date ?? "")) {
                ResetOther(); _ogHome = c.Home; _ogAway = c.Away; _ogKey = m.date ?? "";
            }
            // HoldForSpoiler belongs to our fixture. Other fixtures use the same delay independently.
            var safe = HoldForSpoiler(now, c);
            bool held = safe.Hs != c.Hs || safe.As != c.As;
            if (now >= _ogPoll) { _ogPoll = now.AddSeconds(1); PollOther(now, held); }
            if (_ogShown > 0 && (now - _ogStart).TotalSeconds >= 5) CloseOther();
            if (_ogShown == 0 && !held && _ogQueue.Count > 0 && (now - _ogStart).TotalSeconds >= 5
                && (now - _ogQueue[0].At).TotalSeconds >= _ifDelay && !_mvOther.IsClosed(_ogKey)) {
                _ogShown = _ogQueue.Count > 1 && _ogQueue[1].At == _ogQueue[0].At ? 2 : 1;
                _ogStart = now; _ogDirty = true; _ogOpacity = -1;
                for (int i = 0; i < _ogShown; i++) {
                    var q = _ogQueue[i]; var s = q.Score;
                    Plugin.L.LogInfo($"In-FM othergoal (lab): '{s.Home} {s.H}-{s.A} {s.Away}' (race: {q.Race})");
                }
            }
            if (_ogShown > 0 && (_ogDirty || _ogBox == null)) RenderOther();
        }

        private static Standing FindOther(Standing[] rows, int n, string team, long? id = null)
        {
            for (int i = 0; i < n; i++)
                if (team == null ? rows[i].Mine : id.HasValue && rows[i].Id.HasValue ? id == rows[i].Id : rows[i].Team == team) return rows[i];
            return default;
        }
        private static bool Rival(Standing r, Standing us) => r.Team != null && !r.Mine &&
            ((r.Pos > 0 && us.Pos > 0 && Math.Abs(r.Pos.Value - us.Pos.Value) <= 3)
            || (r.Pts.HasValue && us.Pts.HasValue && Math.Abs(r.Pts.Value - us.Pts.Value) <= 6));

        // The live table can already include this goal. Never add the points twice or break ties by guessing.
        private static int OtherRank(Standing[] table, int n, Standing us)
        {
            if (!us.Pts.HasValue || !us.Gd.HasValue) return 0;
            int rank = 1;
            for (int i = 0; i < n; i++) {
                var r = table[i]; if (r.Mine) continue;
                if (!r.Pts.HasValue || !r.Gd.HasValue || (r.Pts == us.Pts && r.Gd == us.Gd)) return 0;
                if (r.Pts > us.Pts || (r.Pts == us.Pts && r.Gd > us.Gd)) rank++;
            }
            return rank == us.Pos ? rank : 0;
        }

        private static string OtherZone(Standing prev, Standing next, int teams)
        {
            if (prev.Pos == next.Pos || !(prev.Pos > 0 && next.Pos > 0)) return "";
            string before = LeagueRules.Zone(next.Division, teams, prev.Pos.Value), after = LeagueRules.Zone(next.Division, teams, next.Pos.Value);
            if (before == after) return "";
            return after switch { "champion" => "선두", "up" => "승격권", "playoff" => "PO권", "down" => "강등권", _ => before == "down" ? "강등권 탈출" : "" };
        }

        private void PollOther(DateTime now, bool held)
        {
            int n = LiveMatch.CopyLiveTable(_ogTable), count = LiveMatch.CopyLiveScores(_ogScores);
            var us = FindOther(_ogTable, n, null); var prev = FindOther(_ogBefore, _ogTeams, null);
            if (us.Team == null) { if (_ogShown > 0) CloseOther(); _ogQueue.Clear(); _ogCount = _ogTeams = 0; return; }
            for (int i = 0; i < count; i++) {
                var s = _ogScores[i]; int j = 0;
                while (j < _ogCount && (_ogLast[j].Home != s.Home || _ogLast[j].Away != s.Away)) j++;
                if (j == _ogCount) continue;
                var b = _ogLast[j];
                if (s.H < b.H || s.A < b.A) {
                    for (int k = _ogQueue.Count - 1; k >= 0; k--) {
                        var v = _ogQueue[k].Score;
                        if (v.Home != s.Home || v.Away != s.Away || (v.H <= s.H && v.A <= s.A)) continue;
                        _ogQueue.RemoveAt(k);
                        if (k < _ogShown) { _ogDirty = true; if (--_ogShown == 0) CloseOther(); }
                    }
                    continue;
                }
                if (s.H == b.H && s.A == b.A) continue;
                var h = FindOther(_ogTable, n, s.Home, s.HId); var a = FindOther(_ogTable, n, s.Away, s.AId);
                if (h.Team == null || a.Team == null || h.Mine || a.Mine || h.Team == a.Team) continue;
                var ph = FindOther(_ogBefore, _ogTeams, s.Home, s.HId); var pa = FindOther(_ogBefore, _ogTeams, s.Away, s.AId);
                bool rh = Rival(h, us) || Rival(ph, prev), ra = Rival(a, us) || Rival(pa, prev);
                if (!_otherAll && !rh && !ra) continue;
                var r = rh ? h : a;
                string rank = "", zone = "";
                if (!held && n == _ogTeams && prev.Team == us.Team) {
                    int from = OtherRank(_ogBefore, n, prev), to = OtherRank(_ogTable, n, us);
                    if (from > 0 && to > 0 && from != to && ((ph.Pos < from) != (h.Pos < to) || (pa.Pos < from) != (a.Pos < to)))
                        rank = $"우리 {from}위 → {to}위";
                    zone = OtherZone(ph, h, n); if (zone == "") zone = OtherZone(pa, a, n);
                }
                string race = rh || ra ? $"{r.Pos}위 / {r.Pts - us.Pts:+0;-0;0} pts" : "otherall";
                _ogQueue.Add(new Flash(s, now, s.H > b.H, s.A > b.A, rank, zone, race));
            }
            _ogCount = count; _ogTeams = n;
            (_ogLast, _ogScores) = (_ogScores, _ogLast); (_ogBefore, _ogTable) = (_ogTable, _ogBefore);
        }

        private void BuildOther()
        {
            var (host, root, _) = CreateDocument(OwnName + "InFmOther", 2.7f, out var own);
            _ogObject = host; _ogSettings = own; root.pickingMode = PickingMode.Ignore; var l = _igLook;
            var box = _ogBox = new VisualElement { pickingMode = PickingMode.Ignore }; var b = box.style;
            b.position = Position.Absolute; b.top = 168f; b.backgroundColor = new StyleColor(l.Bg);
            b.borderTopWidth = b.borderBottomWidth = b.borderRightWidth = new StyleFloat(1f);
            b.borderTopColor = b.borderBottomColor = b.borderRightColor = new StyleColor(l.Border);
            b.borderLeftWidth = new StyleFloat(3f); b.borderLeftColor = new StyleColor(l.Accent);
            Round(box, 6f); Pad(box, 6f, 0f); root.Add(box);
            _ogFont = Mathf.Max(15f, 12f / PpPanelScale());
            _ogBall = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(new Action<MeshGenerationContext>(PaintPpBall));
            var head = MakeHtRow();
            for (int i = 0; i < 2; i++) {
                var row = i == 0 ? head : (_ogSecond = MakeHtRow()); row.style.height = 27f; row.style.width = new StyleLength(Length.Percent(100f)); box.Add(row);
                if (i == 1) { row.style.borderTopWidth = new StyleFloat(1f); row.style.borderTopColor = new StyleColor(l.Divider); }
                var ball = new VisualElement { pickingMode = PickingMode.Ignore, generateVisualContent = _ogBall };
                ball.style.width = ball.style.height = 14f; ball.style.marginRight = 4f; ball.style.flexShrink = 0f; row.Add(ball);
                var title = _ogLabels[i, 0] = GoalLabel("", _ogFont, l.Accent, true); title.style.flexShrink = 0f; row.Add(title);
                var body = MakeHtRow(); if (i == 0) _ogBody = body;
                body.style.flexGrow = body.style.flexShrink = 1f; body.style.minWidth = 0f; row.Add(body);
                for (int k = 1; k <= 4; k++) {
                    var t = _ogLabels[i, k] = GoalLabel("", k == 2 ? _ogFont + 2 : _ogFont, k == 2 ? l.Accent : l.Text, k % 2 == 0);
                    t.style.marginLeft = 5f; t.style.flexShrink = 0f; body.Add(t);
                    if (k == 2) { t.style.backgroundColor = new StyleColor(l.CloseBg); Round(t, 4f); Pad(t, 5, 0); }
                    if (k % 2 == 1) { t.style.flexGrow = t.style.flexShrink = 1f; t.style.minWidth = 0f; }
                    if (k == 1) t.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight);
                }
            }
            _ogClose = CloseOther;
            _mvOther.AttachHeader(this, head, box, box, l, false, 730f, 168f, 460f, FoldOther);
        }
        private void FoldOther(bool fold)
        {
            _ogBox.style.width = fold ? 216f : 460f; _ogLabels[0, 0].style.flexGrow = fold ? 1f : 0f;
            SetHtDisplay(_ogBody, !fold); SetHtDisplay(_ogSecond, !fold && _ogShown > 1);
        }
        private void RenderOther()
        {
            if (_ogBox == null) BuildOther();
            if (_ogBroken) return;
            if (!_mvOther.HasCustomPos) {
                float w = Screen.width / PpPanelScale();
                bool busy = (IsInFmGoalShowing && _igPlace == "tc") || (IsInFmScorerShowing && _scorerPlace == "tc")
                    || (_infoVisible && _infoPlace == "tc") || _ipSlots[0]?.Visible == true || (_barOn && _moveOn && _barPlace == "tc");
                _ogBox.style.left = w - RightBesidePp(busy ? w - 484f : (w - 460f) / 2f, 460f) - 460f;
            }
            for (int i = 0; i < _ogShown; i++) {
                var q = _ogQueue[i]; var s = q.Score;
                void Write(int k, string text) { var t = _ogLabels[i, k]; if (text != t.text) t.text = text; }
                void Club(int k, string name, bool scored) {
                    var t = _ogLabels[i, k]; Write(k, NoEmoji(ShortClub(name)));
                    t.style.color = new StyleColor(scored ? _igLook.Text : _igLook.Dim);
                    t.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(scored ? FontStyle.Bold : FontStyle.Normal);
                }
                Write(0, "다른 경기" + (FirstMinuteNumber(s.Time) >= 0 ? " · " + FormatMinute(s.Time) : ""));
                Club(1, s.Home, q.Home); Write(2, ScoreText(s.H) + " - " + ScoreText(s.A)); Club(3, s.Away, q.Away);
                Write(4, q.Rank == "" ? q.Zone : _ogFont > 16f ? q.Rank.Replace("우리 ", "").Replace(" ", "") : q.Rank);
                _ogLabels[i, 4].style.color = new StyleColor(q.Rank == "" ? _igLook.Accent : _igLook.Text);
            }
            FoldOther(_mvOther.Folded); SetHtDisplay(_ogBox, true); _ogDirty = false;
        }
        private void CloseOther()
        {
            _ogQueue.RemoveRange(0, _ogShown); _ogShown = 0; _mvOther.ClearHot(); SetHtDisplay(_ogBox, false);
        }
        private void DestroyOtherView()
        {
            _mvOther.Detach();
            try { if (_ogObject != null) UnityEngine.Object.Destroy(_ogObject); } catch (Exception) { }
            try { if (_ogSettings != null) UnityEngine.Object.Destroy(_ogSettings); } catch (Exception) { }
            _ogObject = null; _ogSettings = null; _ogBox = _ogBody = _ogSecond = null; _ogBall = null;
            Array.Clear(_ogLabels, 0, _ogLabels.Length); _ogOpacity = -1;
        }
        private void ResetOther()
        {
            _ogKey = _ogHome = _ogAway = null; _ogStart = _ogPoll = default;
            _ogCount = _ogTeams = _ogShown = 0; _ogQueue.Clear(); DestroyOtherView();
        }
        private void FailOther(Exception e)
        {
            _ogBroken = true; ResetOther();
            try { Plugin.L.LogWarning("In-FM othergoal (lab) off for this session: " + e.Message); } catch (Exception) { }
        }
    }
}
