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
        // ppac merge: other-goal chips keep the ball drawing Gemini 53 removed from InFmPp.cs
        private void PaintPpBall(MeshGenerationContext ctx)
        {
            try
            {
                var p = ctx.painter2D; if (p == null) return;
                Vector2 c = new Vector2(7f, 7f);
                p.fillColor = new Color(0.97f, 0.98f, 1f, 1f);
                p.BeginPath(); p.Arc(c, 6.0f, Angle.Degrees(0f), Angle.Degrees(360f)); p.Fill();
                p.strokeColor = new Color(0.10f, 0.12f, 0.16f, 0.90f); p.lineWidth = 1.0f;
                p.BeginPath(); p.Arc(c, 6.0f, Angle.Degrees(0f), Angle.Degrees(360f)); p.Stroke();
                p.fillColor = new Color(0.10f, 0.12f, 0.16f, 1f);
                p.BeginPath();
                for (int i = 0; i < 5; i++)
                {
                    float rad = (-90f + i * 72f) * Mathf.Deg2Rad;
                    Vector2 pt = new Vector2(c.x + Mathf.Cos(rad) * 2.7f, c.y + Mathf.Sin(rad) * 2.7f);
                    if (i == 0) p.MoveTo(pt); else p.LineTo(pt);
                }
                p.ClosePath(); p.Fill();
            }
            catch (Exception) { }
        }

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
        private const float OgCardW = 436f;
        private static float OgCardWidth => Mathf.Max(OgCardW, (12f / PpPanelScale()) * 27.5f);
        private VisualElement _ogBox, _ogHead, _ogBody, _ogSecond;
        private readonly Label[,] _ogLabels = new Label[2, 5];
        private readonly VisualElement[,] _ogDots = new VisualElement[2, 2];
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
                    long elapsed = Stopwatch.GetTimestamp() - start;
                    if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.OtherGoal, elapsed);
                    _ogTicks += elapsed;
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
            using var buildTime = InFmPerf.Enabled ? new InFmPerf.Timer(PerfPart.OtherGoal, true) : default;
            var (host, root, _) = CreateDocument(OwnName + "InFmOther", 2.7f, out var own);
            _ogObject = host; _ogSettings = own; root.pickingMode = PickingMode.Ignore; var l = _igLook;
            float minFs = 12f / PpPanelScale(), tagFs = Mathf.Max(15f, minFs), clubFs = Mathf.Max(17f, minFs), scoreFs = Mathf.Max(20.5f, minFs + 2f);
            float cardW = OgCardWidth;
            _ogFont = tagFs;

            var box = _ogBox = MakeFtCol();
            box.style.position = Position.Absolute; box.style.top = 168f; box.style.width = new StyleLength(cardW);
            StyleWebCard(box, l, l.Accent, _weblookOn ? 4f : 3.5f, _weblookOn ? 3f : 6f);
            if (_clip) box.style.overflow = _hidden;
            Pad(box, _weblookOn ? 10f : 9f, _weblookOn ? 7f : 6f); root.Add(box);

            _ogBall = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(new Action<MeshGenerationContext>(PaintPpBall));
            var head = _ogHead = MakeHtRow();
            head.style.minHeight = new StyleLength(26f);
            head.style.paddingBottom = new StyleLength(4f); head.style.borderBottomWidth = new StyleFloat(1f); head.style.borderBottomColor = new StyleColor(l.Divider);
            var ball = new VisualElement { pickingMode = PickingMode.Ignore, generateVisualContent = _ogBall };
            ball.style.width = ball.style.height = 14f; ball.style.marginRight = 5f; ball.style.flexShrink = 0f; head.Add(ball);
            head.Add(GoalLabel("다른 경기 골", _ogFont, _weblookOn ? l.Dim : l.Accent, true));
            var min0 = _ogLabels[0, 0] = GoalLabel("", _ogFont, l.Accent, true); min0.style.marginLeft = 6f; min0.style.flexShrink = 0f;
            if (_weblookOn) StyleWebMinPill(min0, l, true);
            var rk0 = _ogLabels[0, 4] = GoalLabel("", _ogFont, l.Accent, true); rk0.style.marginLeft = 6f; rk0.style.flexShrink = 0f; Round(rk0, 2.5f); Pad(rk0, 5.5f, 1f);
            var hsp = new VisualElement { pickingMode = PickingMode.Ignore }; hsp.style.flexGrow = 1f;
            head.Add(min0); head.Add(rk0); head.Add(hsp); box.Add(head);

            _ogBody = MakeFtCol();
            for (int i = 0; i < 2; i++) {
                var row = MakeHtRow(); if (i == 1) _ogSecond = row;
                Pad(row, 2f, 4f);
                if (i == 1) {
                    row.style.borderTopWidth = new StyleFloat(1f); row.style.borderTopColor = new StyleColor(l.Divider);
                    var min1 = _ogLabels[1, 0] = GoalLabel("", _ogFont, l.Accent, true); min1.style.marginRight = 5f; min1.style.flexShrink = 0f;
                    if (_weblookOn) StyleWebMinPill(min1, l, true);
                    row.Add(min1);
                }
                var hm = _ogLabels[i, 1] = GoalLabel("", clubFs, l.Text, false); hm.style.flexGrow = hm.style.flexShrink = 1f; hm.style.minWidth = 0f; AllowWrap(hm);
                Try(() => hm.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
                var dH = _ogDots[i, 0] = MakeOgGoalDot(l.Accent, 4f, 0f);
                var sc = _ogLabels[i, 2] = GoalLabel("", scoreFs, l.Accent, true); sc.style.marginLeft = sc.style.marginRight = 7f; sc.style.flexShrink = 0f;
                sc.style.backgroundColor = new StyleColor(l.CloseBg); Round(sc, _weblookOn ? 3f : 4f); Pad(sc, 8f, 1f);
                if (_weblookOn) { sc.style.borderTopWidth = sc.style.borderBottomWidth = sc.style.borderLeftWidth = sc.style.borderRightWidth = new StyleFloat(1f); sc.style.borderTopColor = sc.style.borderBottomColor = sc.style.borderLeftColor = sc.style.borderRightColor = new StyleColor(l.Border); }
                var dA = _ogDots[i, 1] = MakeOgGoalDot(l.Accent, 0f, 4f);
                var aw = _ogLabels[i, 3] = GoalLabel("", clubFs, l.Text, false); aw.style.flexGrow = aw.style.flexShrink = 1f; aw.style.minWidth = 0f; AllowWrap(aw);
                row.Add(hm); row.Add(dH); row.Add(sc); row.Add(dA); row.Add(aw);
                if (i == 1) { var rk1 = _ogLabels[1, 4] = GoalLabel("", _ogFont, l.Accent, true); rk1.style.marginLeft = 5f; rk1.style.flexShrink = 0f; Round(rk1, 2.5f); Pad(rk1, 5f, 1f); row.Add(rk1); }
                _ogBody.Add(row);
            }
            box.Add(_ogBody); _ogClose = CloseOther;
            _mvOther.AttachHeader(this, head, box, box, l, false, CentreX(cardW), 168f, cardW, FoldOther);
        }
        private static VisualElement MakeOgGoalDot(Color col, float ml, float mr) {
            var d = new VisualElement { pickingMode = PickingMode.Ignore };
            d.style.width = d.style.height = 5.5f; d.style.marginLeft = ml; d.style.marginRight = mr; d.style.flexShrink = 0f;
            d.style.backgroundColor = new StyleColor(col); Round(d, 3f); return d;
        }
        private void FoldOther(bool fold)
        {
            _ogBox.style.width = new StyleLength(OgCardWidth);
            if (_ogHead != null) _ogHead.style.borderBottomWidth = new StyleFloat(fold ? 0f : 1f);
            SetHtDisplay(_ogBody, !fold); SetHtDisplay(_ogSecond, !fold && _ogShown > 1);
        }
        private void RenderOther()
        {
            if (_ogBox == null) BuildOther();
            if (_ogBroken) return;
            var l = _igLook;
            float cardW = OgCardWidth;
            if (!_mvOther.HasCustomPos) {
                float w = Screen.width / PpPanelScale();
                bool busy = (IsInFmGoalShowing && _igPlace == "tc") || (IsInFmScorerShowing && _scorerPlace == "tc")
                    || (_infoVisible && _infoPlace == "tc") || _ipSlots[0]?.Visible == true || (_barOn && _moveOn && _barPlace == "tc");
                _ogBox.style.left = w - RightBesidePp(busy ? w - (cardW + 24f) : (w - cardW) / 2f, cardW) - cardW;
            }
            for (int i = 0; i < _ogShown; i++) {
                var q = _ogQueue[i]; var s = q.Score;
                void Write(int k, string text) { var t = _ogLabels[i, k]; if (t != null && text != t.text) t.text = text; }
                void Club(int k, string name, bool scored) {
                    var t = _ogLabels[i, k]; Write(k, NoEmoji(ShortClub(name)));
                    t.style.color = new StyleColor(scored ? l.Text : l.Dim);
                    Try(() => t.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(scored ? FontStyle.Bold : FontStyle.Normal));
                }
                string minTxt = FirstMinuteNumber(s.Time) >= 0 ? FormatMinute(s.Time) : "";
                bool showMin = minTxt.Length > 0 && (i == 0 || minTxt != _ogLabels[0, 0]?.text); Write(0, minTxt); SetHtDisplay(_ogLabels[i, 0], showMin);
                Club(1, s.Home, q.Home); Write(2, ScoreText(s.H) + " - " + ScoreText(s.A)); Club(3, s.Away, q.Away);
                SetHtDisplay(_ogDots[i, 0], q.Home); SetHtDisplay(_ogDots[i, 1], q.Away);
                string badge = q.Rank != "" ? q.Rank : q.Zone;
                Write(4, badge); SetHtDisplay(_ogLabels[i, 4], badge.Length > 0);
                if (badge.Length > 0 && _ogLabels[i, 4] is { } rk) {
                    Color tc = q.Rank != "" ? (l.Light ? EnsureContrast(PpGreen, l.Bg, 4.5f, true) : PpGreen) : l.Accent;
                    rk.style.color = new StyleColor(tc); rk.style.backgroundColor = new StyleColor(new Color(tc.r, tc.g, tc.b, 0.16f));
                }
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
            _ogObject = null; _ogSettings = null; _ogBox = _ogHead = _ogBody = _ogSecond = null; _ogBall = null;
            Array.Clear(_ogLabels, 0, _ogLabels.Length); Array.Clear(_ogDots, 0, _ogDots.Length); _ogOpacity = -1;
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
