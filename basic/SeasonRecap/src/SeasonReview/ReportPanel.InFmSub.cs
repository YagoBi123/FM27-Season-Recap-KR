using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;
using SubBounds = SeasonReview.SubCardPlacement.Box;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private static byte RatingColorTier(float r) =>
            r <= 0f ? (byte)0 : r >= 7.5f ? (byte)4 : r >= 6.8f ? (byte)3 : r >= 6.3f ? (byte)2 : (byte)1;
        private static Color RatingPillBg(byte tier) =>
            tier == 4 ? new Color(0.16f, 0.58f, 0.30f, 1f) : tier == 3 ? new Color(0.31f, 0.50f, 0.22f, 1f)
            : tier == 2 ? new Color(0.55f, 0.50f, 0.16f, 1f) : tier == 1 ? new Color(0.80f, 0.22f, 0.20f, 1f) : new Color(0f, 0f, 0f, 0f);
        private static byte CondColorTier(int c) =>
            c <= 0 ? (byte)0 : c >= 85 ? (byte)4 : c >= 70 ? (byte)3 : c >= 55 ? (byte)2 : (byte)1;
        private static readonly Color PpLime = new Color(0.651f, 0.824f, 0.353f, 1f);
        private static Color ColorForCondTier(byte tier, InFmLook look) =>
            tier == 4 ? PpGreen : tier == 3 ? PpLime : tier == 2 ? PpYellow : tier == 1 ? PpOrangeRed : look.Dim;

        private sealed class SubSide
        {
            private readonly HashSet<string> _entered = new(), _left = new(), _xi = new();
            private readonly List<LiveMatch.Man> _out = new(), _in = new();
            private bool _ready;
            public void Reset() { _entered.Clear(); _left.Clear(); _xi.Clear(); _out.Clear(); _in.Clear(); _ready = false; }
            public void Read(List<LiveMatch.Man> men, bool home, bool enabled, bool restart, List<SubBatch> queue)
            {
                if (men == null || men.Count == 0) return;
                if (!enabled) { _out.Clear(); _in.Clear(); }
                // sub-ghost-v1 (FM코리아 12-17 '교체 안 한 선수가 교체로 뜸'): FM's on-pitch list can come back short for a moment
                // (treatment, a half-read), which marks men on the pitch as gone. A man seen back on the pitch is not off: forget
                // him, so he can't be paired with the next real sub. Only when the read has at most 11 men on counting the sent-off
                // (gone marks applied; an unmarked full list has 11 + subs - reds men 'on').
                int onNow = 0;
                foreach (var p in men) if (p != null && (p.red || (!(p.off > 0) && p.gone != true))) ++onNow;
                if (onNow <= 11)
                    foreach (var p in men)
                    {
                        if (p == null || p.red || p.off > 0 || p.gone == true || string.IsNullOrWhiteSpace(p.name) || !_left.Remove(p.name)) continue;
                        for (int j = _out.Count - 1; j >= 0; --j) if (_out[j].name == p.name) _out.RemoveAt(j);
                    }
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
                    if (!_ready && !(p.on > 0)) _xi.Add(p.name);
                    if (p.on > 0 && !_xi.Contains(p.name) && _entered.Add(p.name) && _ready && enabled && !_left.Contains(p.name)) _in.Add(p);   // sub-ghost-v1: a starter's stale 'came on' minute is no sub
                }
                _ready = true;
                bool Pair(int j, int pass)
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
                        batch.Pairs.Add((a, b)); _out.RemoveAt(j); _in.RemoveAt(k); return true;
                    }
                    return false;
                }
                for (int j = 0; j < _out.Count; ++j) if (Pair(j, 0)) --j;
                for (int j = _out.Count - 1; j >= 0; --j) Pair(j, 1);   // sub-ghost-v1: no minute off → the newest gone man first (a man off for treatment went earlier)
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
        private SubBatch _subActive;
        private bool _subcardOn, _subBroken, _subHt, _subVisible;
        private string _subH, _subA, _subDate;
        private GameObject _subObject;
        private PanelSettings _subSettings;
        private VisualElement _subHolder, _subBox, _subTab, _subRing, _subFace;
        private Label _subClub, _subTitle, _subOutName, _subInName, _subPos, _subInit;
        private Action _subClose, _subBuild, _subUpload;
        private IEnumerator<(string Piece, string Op)> _subSteps;
        private double _subCreateMs;
        private ArtworkImage _subImage;
        private Task<ArtworkPixels> _subDecode;
        private Texture2D _subTexture;
        private DateTime _subNext, _subStart, _subEnd, _subLog;
        private long _subTicks, _subFrames;
        private float _subAlpha, _subUnit, _subFontFloor;
        private DateTime _subPlaceAt;
        private int _subLayoutFrame;
        private bool _subWaitingForDrag;
        private float _subMeasuredZoom, _subMeasuredPpZoom;

        private void TickInFmSub()
        {
            if (_subBroken || (!_subcardOn && _subH == null && _subActive == null && _subObject == null)) return;
            var now = DateTime.UtcNow; long start = Stopwatch.GetTimestamp();
            try
            {
                if (!_subcardOn) { ResetSub(); return; }
                if (now >= _subNext) { _subNext = now.AddMilliseconds(500); LookSub(); }
                if (_subActive == null) return;
                if (_open || _ifAside || (_subEnd != default && now >= _subEnd)) { CloseSub(); return; }
                if (!_subVisible)
                {
                    EnqueueBuild("subcard", _subBuild ??= BuildSubQueued, true);
                    return;
                }
                // The invisible header must not start a second drag when PP crosses it.
                bool ppDrag = _ppVisible && _mvPp.Placing;
                if (ppDrag != _subWaitingForDrag)
                {
                    _subWaitingForDrag = ppDrag;
                    _mvSub.ClearHot();
                    _subBox.style.display = ppDrag ? DisplayStyle.None : DisplayStyle.Flex;
                    InvalidateSubPlacement();
                }
                if (ppDrag) return;
                _mvSub.Tick(this, _subH, true, _subClose ??= CloseSub);
                if (!_subVisible) return;
                if (!StepSubLine(now)) return;
                if (!PlaceSub(now)) return;
                if (_subDecode?.IsCompleted == true) EnqueueBuild("subcard", _subUpload ??= UploadSubFace, true);
                float f = Mathf.Clamp01((float)Math.Min((now - _subStart).TotalSeconds, (_subEnd - now).TotalSeconds) / 0.4f);
                if (f == _subAlpha) return;
                _subAlpha = f; _subBox.style.opacity = new StyleFloat(f);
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
                        Plugin.L.LogInfo($"In-FM subcard last minute: {us:0.00} µs/frame");
                    }
                }
                catch (Exception) { }
            }
        }

        private void LookSub()
        {
            var d = LiveMatch.MatchNow;
            if (d?.home == null || d.away == null || LiveMatchOver(d.done, d.period, d.time)) { if (_subH != null) ResetSub(); return; }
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
                    var pair = q.Pairs[0];
                    q.Pairs.RemoveAt(0);
                    if (q.Pairs.Count == 0) _subQueue.RemoveAt(i);
                    _subActive = new SubBatch { Home = q.Home, Minute = q.Minute, Restart = q.Restart };
                    _subActive.Pairs.Add(pair);
                    break;
                }
            }
            if (_subVisible && (_subUnit != 1f / InFmTextK() || _subFontFloor != 11.5f / PpPanelScale())) DropSubView();
        }

        // PP can appear during the queued paint, after this frame's subcard tick.
        // Wait for fresh world bounds without extending the notice or persisting a move.
        private void InvalidateSubPlacement()
        {
            if (!_subVisible) return;
            _subLayoutFrame = _inFmBudget.Frame;
            _subPlaceAt = default;
            if (_subAlpha == 0f) return;
            try { _subBox.style.opacity = new StyleFloat(_subAlpha = 0f); }
            catch (Exception e) { FailSub(e); } // Keep a detached subcard from taking down PP.
        }

        private static SubBounds SubRect(Rect r) => new SubBounds(r.x, r.y, r.width, r.height);

        // Each UIDocument owns a full-screen root. This also works with ownpanels
        // and avoids relying on .panel, which can be null in the IL2CPP wrapper.
        private SubBounds SubObstacle(GameObject host, VisualElement element, SubBounds root)
        {
            if (host == null || element == null || !_docRoots.TryGetValue(host.Pointer, out var doc) || doc.Root == null)
                return default;
            return SubRect(element.worldBound).RelativeTo(SubRect(doc.Root.worldBound), root.W, root.H);
        }

        private bool PlaceSub(DateTime now)
        {
            if (_subMeasuredZoom != _mvSub.Pp4Scale || _subMeasuredPpZoom != _mvPp.Pp4Scale)
            {
                _subMeasuredZoom = _mvSub.Pp4Scale;
                _subMeasuredPpZoom = _mvPp.Pp4Scale;
                InvalidateSubPlacement();
            }
            if (_subLayoutFrame == _inFmBudget.Frame) return false;
            if (now < _subPlaceAt && !_mvSub.Placing) return true;
            if (!InFmTimeLeft()) return _subPlaceAt != default;
            if (!_docRoots.TryGetValue(_subObject.Pointer, out var doc) || doc.Root == null) return false;
            var root = SubRect(doc.Root.worldBound);
            var card = SubRect(_subBox.worldBound).RelativeTo(root, root.W, root.H);
            if (!card.Valid) { InvalidateSubPlacement(); return false; }

            // Only the six-second card samples geometry. No scene walk, allocations,
            // scoreboard lookup or changes to PP, the other notices or saved offsets.
            Span<SubBounds> blocked = stackalloc SubBounds[IpSlotCount + 6];
            int n = 0;
            if (_ppVisible)
            {
                var pp = SubObstacle(_ppObject, _ppBoard, root);
                if (!pp.Valid) { InvalidateSubPlacement(); return false; }
                blocked[n++] = pp;
            }
            if (IsInFmGoalShowing) blocked[n++] = SubObstacle(_igObject, _igCard, root);
            if (IsInFmScorerShowing) blocked[n++] = SubObstacle(_scorerObject, _scorerCard, root);
            if (_infoVisible) blocked[n++] = SubObstacle(_infoObject, _infoCard, root);
            if (_boardVisible) blocked[n++] = SubObstacle(_infoObject, _boardCard, root);
            if (_capVisible) blocked[n++] = SubObstacle(_infoObject, _capCard, root);
            foreach (var slot in _ipSlots)
                if (slot?.Visible == true) blocked[n++] = SubObstacle(_ipObject, slot.Card, root);

            float px = root.H / Mathf.Max(1, Screen.height);
            float top = Mathf.Max(106f * _subUnit, 106f * px);
            float bottom = root.H - Mathf.Max(230f, Pp4Bottom());
            var safe = new SubBounds(0, top, root.W, bottom - top);
            var obstacles = blocked.Slice(0, n);
            if (_mvSub.Placing || _mvSub.HasCustomPos)
            {
                // free-place-v1: a card put somewhere by hand shows there, whatever lies near it (it was dropped before, without a word).
                _subPlaceAt = _mvSub.Placing ? default : now.AddMilliseconds(80);
                return true;
            }

            float inset = 24f * _subUnit, left = Mathf.Max(inset, _mvPp.AutoMinX);
            float start = Mathf.Max(148f * _subUnit, top + 2f * px);
            var room = new SubBounds(left, start, root.W - inset - left, bottom - start - 2f * px);
            if (!SubCardPlacement.Find(room, card.W, card.H, 8f * px, obstacles, out var target))
            {
                CloseSub(); // No safe slot. The underlying substitution stays in the app.
                return false;
            }
            // Move by the transformed card's residual, not its unscaled width.
            // Round-off below one screen pixel need not cause a new layout.
            float dx = target.X - card.X, dy = target.Y - card.Y;
            if (Mathf.Abs(dx) > px || Mathf.Abs(dy) > px || !card.Fits(safe, obstacles))
            {
                var layout = _subHolder.layout;
                _subHolder.style.right = new StyleLength(root.W - layout.xMax - dx);
                _subHolder.style.top = new StyleLength(layout.yMin + dy);
                InvalidateSubPlacement();
                return false;
            }
            _subPlaceAt = now.AddMilliseconds(80);
            return true;
        }

        private void BuildSubQueued()
        {
            try
            {
                if (!_subcardOn || _subActive == null || _open || _ifAside) return;
                var d = LiveMatch.MatchNow;
                if (d == null || d.home != _subH || d.away != _subA || d.replay == "True" ||
                    (_subDate != null && d.date != null && _subDate != d.date) ||
                    IsHalfTimePeriod(d.period) || LiveMatchOver(d.done, d.period, d.time) ||
                    (!_subTheirs && d.mineHome != _subActive.Home)) { CloseSub(); return; }
                using var timer = InFmPerf.Enabled ? new InFmPerf.Timer(PerfPart.Subcard, true) : default;
                if (_subObject == null || _subSteps != null)
                {
                    if (_subObject == null && !PrepareInFmDocument("subcard")) return;
                    if (_subSteps == null)
                    {
                        _subCreateMs = 0;
                        _subSteps = BuildSubSteps().GetEnumerator();
                    }
                    BuildSlice(ref _subSteps, "subcard", nameof(BuildSubQueued), ref _subCreateMs);
                    return;
                }
                BindSub(d, _subActive);
            }
            catch (Exception e) { FailSub(e); }
        }

        // The substitution and XI notices share one shell. Leave the middle column
        // fluid so side drags give names room without widening a face or the pitch.
        private static void StyleTeamNotice(VisualElement box, InFmLook look, float u)
        {
            bool stock = look.Id == "muk";
            box.style.backgroundColor = new StyleColor(stock ? Set51.Panel : look.Bg);
            Set51.Frame(box, stock ? Set51.Edge : look.ClubEdge, u);
            if (!stock)
            {
                box.style.borderLeftColor = box.style.borderBottomColor = box.style.borderRightColor = new StyleColor(look.Border);
                Round(box, look.Radius * u);
            }
        }

        private static void TintTeamNotice(VisualElement box, VisualElement tab, Label club, Color edge)
        {
            // Keep gold and white legible even for a yellow or white kit.
            var fill = Color.Lerp(Set51.Head, edge, .22f);
            box.style.borderTopColor = new StyleColor(edge);
            tab.style.backgroundColor = new StyleColor(fill);
            club.style.color = new StyleColor(EnsureContrast(Set51.Text, fill, 4.5f, false));
        }

        private static void StyleNoticeSlot(VisualElement slot, InFmLook look, float u)
        {
            bool stock = look.Id == "muk";
            slot.style.flexShrink = new StyleFloat(0f);
            slot.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            slot.style.alignItems = new StyleEnum<Align>(Align.Center);
            slot.style.borderLeftWidth = new StyleFloat(u);
            slot.style.borderLeftColor = new StyleColor(stock ? Set51.Line : look.Divider);
            slot.style.backgroundColor = new StyleColor(stock ? Set51.Sub : look.Head);
        }

        private IEnumerable<(string Piece, string Op)> BuildSubSteps()
        {
            var (host, root, _) = CreateDocument(OwnName + "InFmSub", 2.02f, out _subSettings);
            _subObject = host; root.pickingMode = PickingMode.Ignore;
            float u = _subUnit = 1f / InFmTextK(), floor = _subFontFloor = 11.5f / PpPanelScale();
            var look = _igLook;
            bool stock = look.Id == "muk";
            float Fs(float px) => Mathf.Max(px * u, floor);
            yield return ("subcard", "CreateDocument");

            var holder = _subHolder = MakeFtCol();
            holder.style.position = Position.Absolute;
            holder.style.right = new StyleLength(24f * u);
            holder.style.top = new StyleLength(148f * u);
            holder.style.alignItems = new StyleEnum<Align>(Align.FlexEnd);
            var box = _subBox = MakeFtRow();
            box.style.display = DisplayStyle.None;
            box.style.width = new StyleLength(480f * u);
            box.style.height = new StyleLength(64f * u);
            box.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            StyleTeamNotice(box, look, u);
            if (_clip) box.style.overflow = _hidden;
            holder.Add(box); root.Add(holder);

            var tab = _subTab = MakeFtCol();
            tab.style.width = new StyleLength((floor > 14f * u ? 92f : 84f) * u);
            tab.style.flexShrink = new StyleFloat(0f);
            tab.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            tab.style.paddingLeft = new StyleLength((floor > 14f * u ? 6f : 10f) * u);
            tab.style.paddingRight = new StyleLength((floor > 14f * u ? 4f : 8f) * u);
            tab.Add(_subClub = GoalLabel("", Fs(12f), Set51.Text, true));
            tab.Add(_subTitle = GoalLabel("", Fs(13.5f), Set51.Gold, true));
            _subTitle.style.marginTop = new StyleLength(2.5f * u);
            box.Add(tab);
            yield return ("subcard", "ClubTab");

            var mid = _subMid = MakeFtCol();
            mid.style.flexGrow = mid.style.flexShrink = new StyleFloat(1f);
            mid.style.minWidth = new StyleLength(0f);
            if (_clip) mid.style.overflow = _hidden;
            mid.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            Pad(mid, 12f * u, 0f);

            var off = MakeFtRow();
            off.style.alignItems = new StyleEnum<Align>(Align.Center);
            var outArrow = GoalLabel("▼", Fs(11.5f), stock ? Set51.Red : look.CancelEdge, true);
            outArrow.style.marginRight = new StyleLength(5f * u);
            outArrow.style.flexShrink = new StyleFloat(0f);
            off.Add(outArrow);
            off.Add(_subOutName = GoalLabel("", Fs(13f), stock ? Set51.Muted : look.Dim, true));
            _subOutName.style.flexShrink = new StyleFloat(1f); _subOutName.style.minWidth = new StyleLength(0f);

            var entry = MakeFtRow();
            entry.style.alignItems = new StyleEnum<Align>(Align.Center);
            entry.style.marginTop = new StyleLength(3.5f * u);
            var inArrow = GoalLabel("▲", Fs(14f), look.Light ? Pc(0, 105, 88) : Set51.Mint, true);
            inArrow.style.marginRight = new StyleLength(5.5f * u);
            inArrow.style.flexShrink = new StyleFloat(0f);
            entry.Add(inArrow);
            entry.Add(_subInName = GoalLabel("", Fs(17f), stock ? Set51.Text : look.Text, true));
            _subInName.style.flexShrink = new StyleFloat(1f); _subInName.style.minWidth = new StyleLength(0f);
            entry.Add(_subPos = GoalLabel("", Fs(12f), stock ? Set51.Gold : look.Accent, true));
            _subPos.style.backgroundColor = new StyleColor(stock ? Set51.Cell : look.Cell);
            Pad(_subPos, 5f * u, u);
            Round(_subPos, 4f * u);
            _subPos.style.marginLeft = new StyleLength(6f * u);
            _subPos.style.maxWidth = new StyleLength(84f * u);
            _subPos.style.flexShrink = new StyleFloat(0f);
            mid.Add(off); mid.Add(entry); box.Add(mid);
            yield return ("subcard", "PlayerRows");

            var slot = _subSlot = MakeFtRow(); slot.style.width = new StyleLength(117f * u);
            StyleNoticeSlot(slot, look, u);
            BuildFtFace(look, 48f * u, out _subRing, out _subFace, out _subInit);
            _subInit.style.fontSize = new StyleLength(Fs(15f));
            slot.Add(_subRing); box.Add(slot);
            yield return ("subcard", "Face");

            var head = MakeFtRow(); head.style.position = Position.Absolute;
            head.style.left = head.style.top = head.style.right = new StyleLength(0f);
            head.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd);
            Pad(head, 3f * u, 2f * u); box.Add(head);
            _mvSub.AttachHeader(this, head, holder, box, look, true, 24f, 148f, 480f * u, ShapeSub);
        }

        private void BindSub(LiveMatch.Detail d, SubBatch q)
        {
            var (outgoing, incoming) = q.Pairs[0];
            bool ours = q.Home == d.mineHome;
            var edge = _igLook.Id == "muk" ? ours ? Set51.Edge : Set51.Sky : ours ? _igLook.ResolveClubEdge(TryGetOurClubColor())
                : BoardColor(q.Home ? d.HomePrimary : d.AwayPrimary, OppClubRing(_igLook));
            TintTeamNotice(_subBox, _subTab, _subClub, edge);
            _subClub.text = NoEmoji(ShortClub(q.Home ? d.home : d.away));
            _subTitle.text = (_subFontFloor > 14f * _subUnit ? "교체·" : "교체 · ") + FormatMinute(ScoreText(q.Minute));
            string off = FtName(outgoing.name);
            if (!InFmStatsHeld && outgoing.rating is double r && r > 0 && double.IsFinite(r)) off += " · " + r.ToString("0.0", CultureInfo.InvariantCulture);
            if (!InFmStatsHeld && outgoing.cond is int c && c >= 0 && c <= 100) off += " · " + ScoreText(c) + "%";
            _subOutName.text = NoEmoji(off);
            _subInName.text = NoEmoji(FtName(incoming.name));
            string pos = PpMatchPos(incoming.x != null && incoming.x.TryGetValue("Position", out var px) && px > 0 ? (int)px : 0)
                ?? LiveHub.PosByName(incoming.name);
            bool showPosition = !string.IsNullOrWhiteSpace(pos);
            _subPos.text = showPosition ? NoEmoji(pos) : "";
            SetFtDisplay(_subPos, showPosition);
            BindFtFace(_subRing, _subFace, _subInit, incoming.name, edge);
            // Substitution avatars stay square and use only the uncropped source.
            if (_lineBroken != null && ResolveLiveHubFace(incoming.name).Image is { } img)   // the thin line has no photo
            {
                try
                {
                    Plugin.LoadArtworkDecoder();
                    _subImage = img;
                    _subDecode = Task.Run(() => DecodeSubFace(img));
                }
                catch (Exception) { _subImage = null; _subDecode = null; }
            }
            string rated = !InFmStatsHeld && outgoing.rating is double mark && mark > 0 && double.IsFinite(mark) ? mark.ToString("0.0", CultureInfo.InvariantCulture) : "";
            string minute = FormatMinute(ScoreText(q.Minute)), comes = _subInName.text, goes = NoEmoji(FtName(outgoing.name)), club = ours ? "" : NoEmoji(ShortClub(q.Home ? d.home : d.away));
            string under = SubUnder(incoming, outgoing, ours, showPosition ? _subPos.text : "");
            _subLine = null; _subLineOf = badge => BoardArt.Line1.Sub(minute, comes, goes, rated, ours ? default : badge, club).Below(under);
            if (_subStart == default) { _subStart = DateTime.UtcNow; _subEnd = _subStart.AddSeconds(under == "" ? 6 : 8); }
            _subAlpha = 0f; _subBox.style.opacity = new StyleFloat(0f);
            _subBox.style.display = DisplayStyle.Flex; _subVisible = true;
            InvalidateSubPlacement();
        }

        // under-v1: who he is this season, and what the man he replaces did today. What is not known is left out; while the figures are held back none of today's are told.
        private string SubUnder(LiveMatch.Man comes, LiveMatch.Man goes, bool ours, string pos)
        {
            string up = pos == "" ? "" : "*" + pos + "*", down = "";
            void Up(string part) => up += (up == "" ? "" : "|") + part;
            void Down(string part) => down += (down == "" ? "" : "|") + part;
            if (ours && P4FindPlayer(LiveHub.LastSeasonData, comes.name.Trim(), (LiveHub.FullName(comes.name.Trim()) ?? comes.name).Trim(), comes.no ?? 0) is { } p)
            {
                if (p.Appearances >= 3 && p.AverageRating > 0 && double.IsFinite(p.AverageRating)) Up("시즌 *" + p.AverageRating.ToString("0.00", CultureInfo.InvariantCulture) + "*");
                if (p.Goals > 0) Up("*" + ScoreText(p.Goals) + "골*");
                else if (p.Assists > 0) Up("도움 *" + ScoreText(p.Assists) + "*");
            }
            if (!InFmStatsHeld)
            {
                if (goes.shots is int s && s > 0) Down("슈팅 *" + ScoreText(s) + "*");
                if (goes.cond is int c && c > 0 && c <= 100) Down("체력 *" + ScoreText(c) + "%*");
            }
            return (up == "" ? "" : "▲" + up) + (up != "" && down != "" ? "|" : "") + (down == "" ? "" : "▼" + down);
        }

        private static ArtworkPixels DecodeSubFace(ArtworkImage image)
        {
            try
            {
                using (DiskWrites.Forbid(PanelRead.Reason))
                    return image.Bytes == null ? null : ArtworkPixels.Decode(image, 96);
            }
            catch (Exception) { return null; }
        }

        private void UploadSubFace()
        {
            var task = _subDecode;
            if (!_subVisible || task == null || !task.IsCompleted) return;
            var art = _subImage;
            _subDecode = null; _subImage = null;
            try
            {
                if (!task.IsCompletedSuccessfully || task.Result == null) return;
                _subTexture = UploadPicture(art, task.Result, null);
                if (_subTexture == null) return;
                SetFacePicture(_subFace, _subTexture); SetFtDisplay(_subFace, true); SetFtDisplay(_subInit, false);
            }
            catch (Exception) { }
        }

        private void FailSub(Exception e)
        {
            _subBroken = true; ResetSub();
            try { Plugin.L.LogWarning("In-FM subcard switched off for this session: " + e.Message); } catch (Exception) { }
        }
        private void ResetSub()
        {
            CloseSub(); DropSubView(); _subH = _subA = _subDate = null; _subHt = false;
            _subHome.Reset(); _subAway.Reset(); _subQueue.Clear();
        }
        private void HideSubCard()
        {
            _mvSub.ClearHot();
            if (_subBox != null && _subVisible) _subBox.style.display = DisplayStyle.None;
            _subVisible = _subWaitingForDrag = false; _subDecode = null; _subImage = null; _subLine = null; _subLineOf = null;
            try { if (_subTexture != null) UnityEngine.Object.Destroy(_subTexture); } catch (Exception) { }
            _subTexture = null;
        }
        private void CloseSub()
        {
            HideSubCard();
            if (_subActive != null) _subNext = default;
            _subActive = null; _subStart = _subEnd = default;
        }
        private void DropSubView()
        {
            HideSubCard(); _mvSub.Detach();
            if (_subBox != null) _hovSets.RemoveAll(h => ReferenceEquals(h.Box, _subBox));
            _subSteps?.Dispose(); _subSteps = null;
            try { if (_subObject != null) UnityEngine.Object.Destroy(_subObject); } catch (Exception) { }
            try { if (_subSettings != null) UnityEngine.Object.Destroy(_subSettings); } catch (Exception) { }
            FreeLine(ref _subLineView); _subLineOn = false; _subLineWide = _subLineHigh = 0f; _subMid = _subSlot = null;
            _subObject = null; _subSettings = null;
            _subHolder = _subBox = _subTab = _subRing = _subFace = null;
            _subClub = _subTitle = _subOutName = _subInName = _subPos = _subInit = null;
        }
    }
}

