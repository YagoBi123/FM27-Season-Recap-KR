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
        // ppac merge: the sub card still uses the pp board's old colour tiers (Gemini 53 removed them from InFmPp.cs)
        private static byte RatingColorTier(float r) =>
            r <= 0f ? (byte)0 : r >= 7.5f ? (byte)4 : r >= 6.8f ? (byte)3 : r >= 6.3f ? (byte)2 : (byte)1;
        private static Color RatingPillBg(byte tier) =>
            tier == 4 ? new Color(0.16f, 0.58f, 0.30f, 1f) : tier == 3 ? new Color(0.31f, 0.50f, 0.22f, 1f)
            : tier == 2 ? new Color(0.55f, 0.50f, 0.16f, 1f) : tier == 1 ? new Color(0.80f, 0.22f, 0.20f, 1f) : new Color(0f, 0f, 0f, 0f);
        private static byte CondColorTier(int c) =>
            c <= 0 ? (byte)0 : c >= 85 ? (byte)4 : c >= 70 ? (byte)3 : c >= 55 ? (byte)2 : (byte)1;
        private static readonly Color PpLime = new Color(0.651f, 0.824f, 0.353f, 1f);   // merge: ppunify dropped it from InFmPp
        private static Color ColorForCondTier(byte tier, InFmLook look) =>
            tier == 4 ? PpGreen : tier == 3 ? PpLime : tier == 2 ? PpYellow : tier == 1 ? PpOrangeRed : look.Dim;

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
                    long elapsed = Stopwatch.GetTimestamp() - start;
                    if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.Subcard, elapsed);
                    _subTicks += elapsed; ++_subFrames;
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
            bool ht = IsHalfTimePeriod(d.period), both = _subTheirs;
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

        private const float SubCardW = 384f;
        private static float SubCardWidth => Mathf.Max(SubCardW, (12f / PpPanelScale()) * 24.5f);

        private void PlaceSub()
        {
            if (_mvSub.HasCustomPos) return;
            float scale = PpPanelScale(), cardW = SubCardWidth, right = RightBesidePp(24f, cardW), x = Screen.width / scale - right, y = right > 24f ? 232f : 148f;
            float estH = 38f + Math.Min(3, _subActive?.Pairs.Count ?? 1) * (12f / scale > 16f ? 52f : 45f);
            void Avoid(VisualElement el)
            {
                if (el == null) return;
                var b = el.worldBound;
                if (x > b.xMin && x - cardW < b.xMax && y < b.yMax && y + estH > b.yMin) y = b.yMax + 8f;
            }
            if (IsInFmGoalShowing) Avoid(_igCard);
            if (IsInFmScorerShowing) Avoid(_scorerCard);
            if (_infoVisible) Avoid(_infoCard);
            foreach (var slot in _ipSlots) if (slot?.Visible == true) Avoid(slot.Card);
            if (y + estH > Screen.height / scale - 230) y = 148f;
            if (_subRight != right) _subBox.style.right = new StyleLength(_subRight = right);
            if (_subTop != y) _subBox.style.top = new StyleLength(_subTop = y);
        }

        private void BuildSub(LiveMatch.Detail d, SubBatch q)
        {
            using var buildTime = InFmPerf.Enabled ? new InFmPerf.Timer(PerfPart.Subcard, true) : default;
            var (host, root, _) = CreateDocument(OwnName + "InFmSub", 2.02f, out _subSettings);
            _subObject = host; root.pickingMode = PickingMode.Ignore; _subAlpha = _subRight = _subTop = -1f;
            var look = _igLook; bool mine = q.Home == d.mineHome;
            Color edge = mine ? look.ResolveClubEdge(TryGetOurClubColor()) : OppClubRing(look);
            float minFs = 12f / PpPanelScale(), tagFs = Mathf.Max(15f, minFs), bodyFs = Mathf.Max(17f, minFs), numFs = Mathf.Max(16.5f, minFs), clubFs = Mathf.Max(20f, minFs + 1.5f);
            float cardW = SubCardWidth;

            var box = _subBox = MakeFtCol();
            StyleWebCard(box, look, edge, 4f, _weblookOn ? 3f : 6f);
            box.style.position = new StyleEnum<Position>(Position.Absolute); box.style.width = new StyleLength(cardW);
            if (_clip) box.style.overflow = _hidden;
            Pad(box, _weblookOn ? 10f : 0f, _weblookOn ? 7f : 0f);

            var head = MakeFtRow();
            head.style.minHeight = new StyleLength(26f);
            string minStr = FormatMinute(ScoreText(q.Minute)), clubStr = ShortClub(q.Home ? d.home : d.away);
            string tail = q.Pairs.Count > 3 ? "외 " + ScoreText(q.Pairs.Count - 3) + "명" : (mine && d.qsSubs >= 0 ? "남은 " + ScoreText(d.qsSubs.Value) + "명" : "");
            if (_weblookOn)
            {
                head.style.paddingBottom = new StyleLength(4f); head.style.borderBottomWidth = new StyleFloat(1f); head.style.borderBottomColor = new StyleColor(look.Divider);
                head.Add(GoalLabel("교체", tagFs, look.Dim, true));
                var club = GoalLabel(clubStr, clubFs, look.Text, true); club.style.marginLeft = new StyleLength(6f); head.Add(club);
                var pill = GoalLabel(minStr, tagFs, look.Accent, true); pill.style.marginLeft = new StyleLength(6f); StyleWebMinPill(pill, look, mine); head.Add(pill);
                var sp = new VisualElement { pickingMode = PickingMode.Ignore }; sp.style.flexGrow = new StyleFloat(1f); head.Add(sp);
                if (tail.Length > 0) head.Add(GoalLabel(tail, tagFs, look.Dim, q.Pairs.Count > 3));
            }
            else
            {
                Pad(head, 9f, 4f); head.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.15f));
                head.Add(GoalLabel("교체 · " + minStr, bodyFs, look.Accent, true));
                var club = GoalLabel(clubStr, clubFs, look.Text, true); club.style.marginLeft = new StyleLength(8f); club.style.flexGrow = new StyleFloat(1f); head.Add(club);
                if (tail.Length > 0) head.Add(GoalLabel(tail, tagFs, look.Dim, q.Pairs.Count > 3));
            }

            _subBody = MakeFtCol(); box.Add(head); box.Add(_subBody);
            int n = Math.Min(3, q.Pairs.Count);
            for (int i = 0; i < n; ++i)
            {
                var (a, b) = q.Pairs[i]; var row = MakeFtRow();
                Pad(row, _weblookOn ? 1f : 8f, n >= 3 ? 3.5f : 5f);
                if (_weblookOn) { if (i < n - 1) StyleWebHairlineRow(row, look); }
                else { row.style.borderTopWidth = new StyleFloat(1f); row.style.borderTopColor = new StyleColor(look.Divider); }
                SubPlayer(row, a, false, edge, tagFs, bodyFs, numFs);
                SubPlayer(row, b, true, edge, tagFs, bodyFs, numFs);
                _subBody.Add(row);
            }
            root.Add(box);
            _mvSub.AttachHeader(this, head, box, box, look, true, 24f, 148f, cardW, folded => { SetFtDisplay(_subBody, !folded); if (_weblookOn) head.style.borderBottomWidth = new StyleFloat(folded ? 0f : 1f); });
        }

        private void SubPlayer(VisualElement row, LiveMatch.Man p, bool entry, Color clubEdge, float tagFs, float bodyFs, float numFs)
        {
            var l = _igLook; Color arrowCol = entry ? (l.Light ? EnsureContrast(PpGreen, l.Bg, 4.5f, true) : PpGreen) : l.CancelEdge;
            var col = MakeFtRow();
            col.style.flexGrow = col.style.flexShrink = new StyleFloat(1f); col.style.flexBasis = new StyleLength(0f); col.style.minWidth = new StyleLength(0f);
            if (entry) { col.style.marginLeft = new StyleLength(6f); col.style.paddingLeft = new StyleLength(6f); col.style.borderLeftWidth = new StyleFloat(1f); col.style.borderLeftColor = new StyleColor(l.Divider); }
            row.Add(col);

            VisualElement ring, face;
            Label init;
            using (TimeHitch("ft", nameof(BuildFtFace)))
                BuildFtFace(l, 32f, out ring, out face, out init);
            col.Add(ring);
            BindFtFace(ring, face, init, p.name, clubEdge);
            if (!_scorerFaces.ContainsKey(p.name.Trim()) && !_scorerFaces.ContainsKey(ShortPerson(p.name)) && LiveHub.FaceByName(p.name) is { } img)
                _subLoads.Add((face, init, img, Task.Run(() => {
                    try { using (DiskWrites.Forbid(PanelRead.Reason)) { if (img.Bytes == null) return null; Plugin.LoadArtworkDecoder(); return ArtworkPixels.Decode(img, 64); } }
                    catch (Exception) { return null; }
                })));

            var stack = MakeFtCol(); stack.style.marginLeft = new StyleLength(6f); stack.style.flexGrow = stack.style.flexShrink = new StyleFloat(1f); stack.style.minWidth = new StyleLength(0f);
            col.Add(stack);
            var nm = GoalLabel(FtName(p.name), bodyFs, entry ? l.Text : Color.Lerp(l.Text, l.Dim, 0.25f), true); AllowWrap(nm); stack.Add(nm);

            var meta = MakeFtRow(); meta.style.marginTop = new StyleLength(1.5f); stack.Add(meta);
            var arr = GoalLabel(entry ? "▲" : "▼", tagFs, arrowCol, true); arr.style.marginRight = new StyleLength(4f); arr.style.flexShrink = new StyleFloat(0f); meta.Add(arr);
            if (entry)
            {
                var pos = GoalLabel(LiveHub.PosByName(p.name) ?? "교체", tagFs, l.Accent, true);
                if (_weblookOn) { pos.style.backgroundColor = new StyleColor(l.CloseBg); Round(pos, 2.5f); Pad(pos, 5f, 0.5f); }
                meta.Add(pos);
            }
            else
            {
                float rv = (float)(p.rating ?? 0);
                var rt = GoalLabel(p.rating?.ToString("0.0", CultureInfo.InvariantCulture) ?? "–", numFs, l.Accent, true);
                if (_weblookOn && rv > 0f) { byte tier = RatingColorTier(rv); rt.style.backgroundColor = new StyleColor(RatingPillBg(tier)); rt.style.color = new StyleColor(Color.white); Round(rt, 3f); Pad(rt, 5f, 0.5f); }
                meta.Add(rt);
                if (p.cond.HasValue) { var cd = GoalLabel(ScoreText(p.cond.Value) + "%", tagFs, ColorForCondTier(CondColorTier(p.cond.Value), l), true); cd.style.marginLeft = new StyleLength(5f); meta.Add(cd); }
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
