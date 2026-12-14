using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // The match feed can update one player before the other. Keep observed edges, not live Man references as history.
        private sealed class SubSide
        {
            private readonly HashSet<string> _entered = new(), _left = new();
            private readonly List<LiveMatch.Man> _out = new(), _in = new();
            private bool _ready;
            public void Reset() { _entered.Clear(); _left.Clear(); _out.Clear(); _in.Clear(); _ready = false; }
            public void Read(List<LiveMatch.Man> men, bool home, bool enabled, bool restart, List<SubBatch> queue)
            {
                if (men == null || men.Count == 0) return;
                if (!enabled) { _out.Clear(); _in.Clear(); }
                foreach (var p in men)
                {
                    if (p == null || string.IsNullOrWhiteSpace(p.name)) continue;
                    if (p.red)
                    {
                        _left.Add(p.name); _entered.Add(p.name);
                        for (int j = _out.Count - 1; j >= 0; --j) if (_out[j].name == p.name) _out.RemoveAt(j);
                        for (int j = _in.Count - 1; j >= 0; --j) if (_in[j].name == p.name) _in.RemoveAt(j);
                        continue;
                    }
                    if ((p.off > 0 || p.gone == true) && _left.Add(p.name) && _ready && enabled) _out.Add(p);
                    if (p.on > 0 && _entered.Add(p.name) && _ready && enabled && !_left.Contains(p.name)) _in.Add(p);
                }
                _ready = true;
                // Exact minute first. A missing off minute (gone) can then use the entrant's clock.
                for (int pass = 0; pass < 2; ++pass)
                for (int j = 0; j < _out.Count; ++j)
                {
                    var a = _out[j];
                    for (int k = 0; k < _in.Count; ++k)
                    {
                        var b = _in[k]; int minute = b.on.Value;
                        bool ht = restart && minute is 45 or 46 && (a.off == null || a.off is 45 or 46);
                        if (a.name == b.name || (pass == 0 ? a.off != minute : a.off > 0 && !ht)) continue;
                        if (ht) minute = 46;
                        SubBatch batch = null;
                        foreach (var q in queue) if (q.Home == home && q.Minute == minute) { batch = q; break; }
                        if (batch == null) queue.Add(batch = new SubBatch { Home = home, Minute = minute, Restart = ht });
                        batch.Pairs.Add((a, b)); _out.RemoveAt(j--); _in.RemoveAt(k); break;
                    }
                }
            }
        }

        private sealed class SubBatch
        {
            public bool Home, Restart;
            public int Minute;
            public readonly List<(LiveMatch.Man Out, LiveMatch.Man In)> Pairs = new(3);
            public bool Due(LiveMatch.Detail d)
            {
                int at = Math.Min(d.cs ?? int.MaxValue, d.lcs ?? int.MaxValue);
                var incidents = Home ? d.hInc : d.aInc;
                if (at >= 0 && at < int.MaxValue && incidents != null)
                    foreach (var i in incidents)
                        if (i != null && Whole(i.slice) > at)
                            foreach (var (a, b) in Pairs)
                                if ((i.p == a.name && i.p2 == b.name) || (i.p == b.name && i.p2 == a.name)
                                    || ((i.p == a.name || i.p == b.name) && (i.type?.Contains("Sub", StringComparison.OrdinalIgnoreCase) == true || i.type?.Contains("교체") == true))) return false;
                int m = FirstMinuteNumber(d.time), plus = d.time?.IndexOf('+') ?? -1;
                if (plus > 0) m += Math.Max(0, FirstMinuteNumber(d.time.Substring(plus + 1)));
                return Restart || m < 0 || m >= Minute;
            }
        }

        private readonly SubSide _subHome = new(), _subAway = new();
        private readonly List<SubBatch> _subQueue = new();
        private readonly List<(VisualElement Face, Label Init, ArtworkImage Art, Task<ArtworkPixels> Decode)> _subLoads = new(6);
        private readonly List<Texture2D> _subTextures = new(6);
        private SubBatch _subActive;
        private bool _subcardOn, _subBroken, _subHt;
        private string _subH, _subA, _subDate;
        private GameObject _subObject;
        private PanelSettings _subSettings;
        private VisualElement _subBox, _subBody;
        private Action _subClose;
        private DateTime _subNext, _subStart, _subEnd, _subLog;
        private long _subTicks, _subFrames;
        private float _subAlpha, _subRight, _subTop;

        private void TickInFmSub()
        {
            if (_subBroken || (!_subcardOn && _subH == null && _subActive == null)) return;
            var now = DateTime.UtcNow; long start = Stopwatch.GetTimestamp();
            try
            {
                if (!_subcardOn) { ResetSub(); return; }
                if (now >= _subNext) { _subNext = now.AddMilliseconds(500); LookSub(now); }
                if (_subBox == null) return;
                if (_open) { CloseSub(); return; }
                _mvSub.Tick(this, _subH, true, _subClose ??= CloseSub);
                if (_subBox == null) return;
                float f = Mathf.Clamp01((float)Math.Min((now - _subStart).TotalSeconds, (_subEnd - now).TotalSeconds) * 4f);
                if (f <= 0 && now >= _subEnd) { CloseSub(); return; }
                if (f == _subAlpha) return;
                _subAlpha = f; _subBox.style.opacity = new StyleFloat(f);
                _subBox.style.marginTop = new StyleLength(6f * (1f - f));
            }
            catch (Exception e) { FailSub(e); }
            finally
            {
                try
                {
                    _subTicks += Stopwatch.GetTimestamp() - start; ++_subFrames;
                    if (_subLog == default) _subLog = now;
                    if ((now - _subLog).TotalSeconds >= 60)
                    {
                        double us = _subTicks * 1e6 / Stopwatch.Frequency / _subFrames;
                        _subFrames = _subTicks = 0; _subLog = now;
                        Plugin.L.LogInfo($"In-FM subcard (lab) last minute: {us:0.00} µs/frame");
                    }
                }
                catch (Exception) { }
            }
        }

        private void LookSub(DateTime now)
        {
            var d = LiveMatch.MatchNow;
            if (d?.home == null || d.away == null || IsMatchFinished(d.done, d.period, d.time)) { if (_subH != null) ResetSub(); return; }
            if (_subH != d.home || _subA != d.away || (_subDate != null && d.date != null && d.date != _subDate))
            { ResetSub(); _subH = d.home; _subA = d.away; }
            _subDate ??= d.date;
            bool ht = IsHalfTimePeriod(d.period), both = InFmExtraOn("subtheirs");
            if (ht && !_subHt) { CloseSub(); _subQueue.Clear(); }
            _subHome.Read(d.hMen, true, d.mineHome || both, ht || _subHt, _subQueue);
            _subAway.Read(d.aMen, false, !d.mineHome || both, ht || _subHt, _subQueue);
            _subHt = ht || (_subHt && FirstMinuteNumber(d.time) is 45 or 46);
            if (!both)
            {
                if (_subActive != null && _subActive.Home != d.mineHome) CloseSub();
                for (int i = _subQueue.Count - 1; i >= 0; --i) if (_subQueue[i].Home != d.mineHome) _subQueue.RemoveAt(i);
            }
            if (ht || _open || d.replay == "True") { CloseSub(); return; }
            if (_subActive == null)
            {
                for (int i = 0; i < _subQueue.Count; ++i)
                {
                    var q = _subQueue[i]; if (!q.Due(d)) continue;
                    _subQueue.RemoveAt(i); _subActive = q; _subStart = now; _subEnd = now.AddSeconds(6);
                    foreach (var (a,b) in q.Pairs)
                        Plugin.L.LogInfo($"In-FM subcard (lab): {FormatMinute(ScoreText(q.Minute))} {(q.Home ? "home" : "away")} off '{a.name}' on '{b.name}'");
                    break;
                }
            }
            if (_subActive == null) return;
            if (_subBox == null) BuildSub(d, _subActive);
            if (_subBox == null || _mvSub.IsClosed(_subH)) { CloseSub(); return; }
            if (SubHovered() && _subEnd < now.AddSeconds(1)) _subEnd = now.AddSeconds(1);
            PlaceSub();
            for (int i = _subLoads.Count - 1; i >= 0; --i)
            {
                var (face, init, art, task) = _subLoads[i]; if (!task.IsCompleted) continue;
                _subLoads.RemoveAt(i);
                if (task.IsCompletedSuccessfully && task.Result != null && UploadPicture(art, task.Result, null) is { } tex)
                { _subTextures.Add(tex); SetPicture(face, tex); SetFtDisplay(face, true); SetFtDisplay(init, false); break; }
            }
        }

        private bool SubHovered()
        {
            if (!GameHasFocus() || !GetCursorPos(out var pt)) return false;
            var origin = new TbPoint(); if (!ClientToScreen(GetForegroundWindow(), ref origin)) return false;
            float scale = PpPanelScale(), x = (pt.X - origin.X) / scale, y = (pt.Y - origin.Y) / scale;
            var b = _subBox.worldBound;
            return x >= b.xMin && x <= b.xMax && y >= b.yMin && y <= b.yMax;
        }

        private void PlaceSub()
        {
            if (_mvSub.HasCustomPos) return;
            float right = RightBesidePp(24f, 380f), x = Screen.width / PpPanelScale() - right, y = right > 24f ? 232f : 148f;
            void Avoid(VisualElement el)
            {
                if (el == null) return;
                var b = el.worldBound;
                if (x > b.xMin && x - 380 < b.xMax && y < b.yMax && y + 140 > b.yMin) y = b.yMax + 8f;
            }
            if (IsInFmGoalShowing) Avoid(_igCard);
            if (IsInFmScorerShowing) Avoid(_scorerCard);
            if (_infoVisible) Avoid(_infoCard);
            foreach (var slot in _ipSlots) if (slot?.Visible == true) Avoid(slot.Card);
            if (y + 140 > Screen.height / PpPanelScale() - 230) y = 148f;
            if (_subRight != right) _subBox.style.right = new StyleLength(_subRight = right);
            if (_subTop != y) _subBox.style.top = new StyleLength(_subTop = y);
        }

        private void BuildSub(LiveMatch.Detail d, SubBatch q)
        {
            var (host, root, _) = CreateDocument(OwnName + "InFmSub", 2.02f, out _subSettings);
            _subObject = host; root.pickingMode = PickingMode.Ignore; _subAlpha = _subRight = _subTop = -1f;
            var look = _igLook; bool mine = q.Home == d.mineHome;
            var edge = mine ? look.ResolveClubEdge(TryGetOurClubColor()) : look.OpponentEdge;
            var box = _subBox = MakeRecapCardBox(look, edge, look.Bg, 4f, 7f, 0f, 0f);
            box.pickingMode = PickingMode.Ignore; box.style.position = new StyleEnum<Position>(Position.Absolute);
            box.style.width = new StyleLength(380f); if (_clip) box.style.overflow = _hidden;
            var head = MakeFtRow(); Pad(head, 8, 0); head.style.height = new StyleLength(28f);
            head.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.15f));
            float min = Mathf.Max(15f, 12f / PpPanelScale());
            head.Add(GoalLabel("교체 · " + FormatMinute(ScoreText(q.Minute)), Mathf.Max(17f, min), look.Accent, true));
            var club = GoalLabel(ShortClub(q.Home ? d.home : d.away), Mathf.Max(16f, min), look.Text, true);
            club.style.marginLeft = new StyleLength(10f); club.style.flexGrow = new StyleFloat(1f); head.Add(club);
            if (q.Pairs.Count > 3) head.Add(GoalLabel("외 " + ScoreText(q.Pairs.Count - 3) + "명", min, look.Dim, true));
            box.Add(head); box.Add(_subBody = new VisualElement { pickingMode = PickingMode.Ignore });
            int n = Math.Min(3, q.Pairs.Count);
            for (int i = 0; i < n; ++i)
            {
                var (a, b) = q.Pairs[i]; var row = MakeFtRow(); row.style.height = new StyleLength(n == 3 ? 36f : 50f);
                row.style.borderTopWidth = new StyleFloat(1f); row.style.borderTopColor = new StyleColor(look.Divider);
                SubPlayer(row, a, false, min, null);
                SubPlayer(row, b, true, min, mine && i == n - 1 ? d.qsSubs : null); _subBody.Add(row);
            }
            root.Add(box);
            _mvSub.AttachHeader(this, head, box, box, look, true, 24f, 148f, 380f, folded => SetFtDisplay(_subBody, !folded));
        }

        private void SubPlayer(VisualElement row, LiveMatch.Man p, bool entry, float min, int? remaining)
        {
            var l = _igLook; var tint = entry ? (l.Light ? l.Accent : PpGreen) : l.CancelEdge;
            var col = MakeFtRow(); Pad(col, 6, 0); col.style.width = new StyleLength(187f); row.Add(col);
            if (entry) { col.style.borderLeftWidth = new StyleFloat(1f); col.style.borderLeftColor = new StyleColor(l.Divider); }
            BuildFtFace(l, 32f, out var ring, out var face, out var init); col.Add(ring);
            init.style.fontSize = new StyleLength(min); BindFtFace(ring, face, init, p.name, tint); _ftCache.Remove(init);
            if (!_scorerFaces.ContainsKey(p.name.Trim()) && !_scorerFaces.ContainsKey(ShortPerson(p.name)) && LiveHub.FaceByName(p.name) is { } img)
                _subLoads.Add((face, init, img, Task.Run(() => {
                    try { using (DiskWrites.Forbid(PanelRead.Reason)) { if (img.Bytes == null) return null; Plugin.LoadArtworkDecoder(); return ArtworkPixels.Decode(img, 64); } }
                    catch (Exception) { return null; }
                })));
            var stack = new VisualElement { pickingMode = PickingMode.Ignore }; stack.style.width = new StyleLength(137f);
            stack.style.marginLeft = new StyleLength(5f); col.Add(stack);
            var top = MakeFtRow(); top.Add(GoalLabel(entry ? "▲ " : "▼ ", min, tint, true));
            top.Add(GoalLabel(PpName(p.name), Mathf.Max(16f, min), l.Text, true)); stack.Add(top);
            var meta = MakeFtRow(); stack.Add(meta);
            if (_subActive.Pairs.Count >= 3) top.style.height = meta.style.height = new StyleLength(17.5f);
            if (entry)
            {
                var pos = GoalLabel(LiveHub.PosByName(p.name) ?? "–", min, l.Accent, true);
                pos.style.flexGrow = new StyleFloat(1f); meta.Add(pos);
                if (remaining >= 0) meta.Add(GoalLabel((min > 17f ? "남은 교체" : "남은 교체 ") + ScoreText(remaining.Value) + "명", min, l.Dim, false));
            }
            else
            {
                if (min < 17f) meta.Add(GoalLabel("평점 ", min, l.Dim, false));
                meta.Add(GoalLabel(p.rating?.ToString("0.0", CultureInfo.InvariantCulture) ?? "–", min, l.Accent, true));
                meta.Add(GoalLabel(" · 체력 ", min, l.Dim, false));
                meta.Add(GoalLabel(p.cond.HasValue ? ScoreText(p.cond.Value) + "%" : "–", min, l.Accent, true));
            }
        }

        private void FailSub(Exception e)
        {
            _subBroken = true; ResetSub();
            try { Plugin.L.LogWarning("In-FM subcard (lab) switched off for this session: " + e.Message); } catch (Exception) { }
        }
        private void ResetSub()
        {
            CloseSub(); _subH = _subA = _subDate = null; _subHt = false;
            _subHome.Reset(); _subAway.Reset(); _subQueue.Clear();
        }
        private void CloseSub() { _subActive = null; DropSubView(); }
        private void DropSubView()
        {
            _mvSub.ClearHot(); _mvSub.Detach(); _subLoads.Clear();
            try { if (_subObject != null) UnityEngine.Object.Destroy(_subObject); } catch (Exception) { }
            try { if (_subSettings != null) UnityEngine.Object.Destroy(_subSettings); } catch (Exception) { }
            foreach (var t in _subTextures) try { UnityEngine.Object.Destroy(t); } catch (Exception) { }
            _subTextures.Clear(); _subObject = null; _subSettings = null; _subBox = _subBody = null;
        }
    }
}
