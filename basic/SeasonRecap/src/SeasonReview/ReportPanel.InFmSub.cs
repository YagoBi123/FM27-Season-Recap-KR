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
        private float _subAlpha, _subRight, _subTop, _subUnit, _subFontFloor;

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
                _mvSub.Tick(this, _subH, true, _subClose ??= CloseSub);
                if (!_subVisible) return;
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
                    var pair = q.Pairs[0];
                    q.Pairs.RemoveAt(0);
                    if (q.Pairs.Count == 0) _subQueue.RemoveAt(i);
                    _subActive = new SubBatch { Home = q.Home, Minute = q.Minute, Restart = q.Restart };
                    _subActive.Pairs.Add(pair);
                    break;
                }
            }
            if (_subVisible)
            {
                if (_subUnit != 1f / InFmTextK() || _subFontFloor != 11.5f / PpPanelScale()) DropSubView();
                else PlaceSub();
            }
        }

        private void PlaceSub()
        {
            if (_mvSub.HasCustomPos) return;
            float scale = PpPanelScale(), cardW = 480f * _subUnit, x0 = 24f * _subUnit;
            float right = RightBesidePp(x0, cardW), x = Screen.width / scale - right, y = (right > x0 ? 232f : 148f) * _subUnit;
            float estH = 64f * _subUnit;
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
            if (y + estH > Screen.height / scale - 230f) y = 148f * _subUnit;
            if (_subRight != right) _subHolder.style.right = new StyleLength(_subRight = right);
            if (_subTop != y) _subHolder.style.top = new StyleLength(_subTop = y);
        }

        private void BuildSubQueued()
        {
            try
            {
                if (!_subcardOn || _subActive == null || _open || _ifAside) return;
                var d = LiveMatch.MatchNow;
                if (d == null || d.home != _subH || d.away != _subA || d.replay == "True" ||
                    (_subDate != null && d.date != null && _subDate != d.date) ||
                    IsHalfTimePeriod(d.period) || IsMatchFinished(d.done, d.period, d.time) ||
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

        private IEnumerable<(string Piece, string Op)> BuildSubSteps()
        {
            var (host, root, _) = CreateDocument(OwnName + "InFmSub", 2.02f, out _subSettings);
            _subObject = host; root.pickingMode = PickingMode.Ignore; _subRight = _subTop = -1f;
            float u = _subUnit = 1f / InFmTextK(), floor = _subFontFloor = 11.5f / PpPanelScale();
            var look = _igLook;
            float Fs(float px) => Mathf.Max(px * u, floor);
            yield return ("subcard", "CreateDocument");

            var holder = _subHolder = MakeFtCol();
            holder.style.position = Position.Absolute;
            holder.style.alignItems = new StyleEnum<Align>(Align.FlexEnd);
            var box = _subBox = MakeFtRow();
            box.style.display = DisplayStyle.None;
            box.style.width = new StyleLength(480f * u);
            box.style.height = new StyleLength(64f * u);
            box.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            box.style.backgroundColor = new StyleColor(new Color(18f / 255f, 20f / 255f, 24f / 255f, .95f));
            box.style.borderTopWidth = box.style.borderRightWidth = box.style.borderBottomWidth = new StyleFloat(u);
            box.style.borderTopColor = box.style.borderRightColor = box.style.borderBottomColor = new StyleColor(new Color(1f, 1f, 1f, .10f));
            box.style.borderLeftWidth = new StyleFloat(4f * u);
            Round(box, 4f * u);
            if (_clip) box.style.overflow = _hidden;
            holder.Add(box); root.Add(holder);

            var tab = _subTab = MakeFtCol();
            tab.style.width = new StyleLength(84f * u);
            tab.style.flexShrink = new StyleFloat(0f);
            tab.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            tab.style.paddingLeft = new StyleLength((floor > 14f * u ? 6f : 10f) * u);
            tab.style.paddingRight = new StyleLength((floor > 14f * u ? 4f : 8f) * u);
            tab.Add(_subClub = GoalLabel("", Fs(11.5f), Color.white, true));
            tab.Add(_subTitle = GoalLabel("", Fs(13.5f), Color.white, true));
            _subTitle.style.marginTop = new StyleLength(2.5f * u);
            box.Add(tab);
            yield return ("subcard", "ClubTab");

            var mid = MakeFtCol();
            mid.style.width = new StyleLength(274f * u);
            mid.style.flexShrink = new StyleFloat(0f);
            mid.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            Pad(mid, 12f * u, 0f);

            var off = MakeFtRow();
            off.style.alignItems = new StyleEnum<Align>(Align.Center);
            var outArrow = GoalLabel("▼", Fs(11.5f), new Color(1f, 118f / 255f, 128f / 255f, 1f), true);
            outArrow.style.marginRight = new StyleLength(5f * u);
            outArrow.style.flexShrink = new StyleFloat(0f);
            off.Add(outArrow);
            off.Add(_subOutName = GoalLabel("", Fs(12.5f), new Color(176f / 255f, 182f / 255f, 192f / 255f, 1f), true));
            _subOutName.style.flexShrink = new StyleFloat(1f); _subOutName.style.minWidth = new StyleLength(0f);

            var entry = MakeFtRow();
            entry.style.alignItems = new StyleEnum<Align>(Align.Center);
            entry.style.marginTop = new StyleLength(3.5f * u);
            var inArrow = GoalLabel("▲", Fs(14f), new Color(95f / 255f, 224f / 255f, 143f / 255f, 1f), true);
            inArrow.style.marginRight = new StyleLength(5.5f * u);
            inArrow.style.flexShrink = new StyleFloat(0f);
            entry.Add(inArrow);
            entry.Add(_subInName = GoalLabel("", Fs(16.5f), new Color(242f / 255f, 244f / 255f, 247f / 255f, 1f), true));
            _subInName.style.flexShrink = new StyleFloat(1f); _subInName.style.minWidth = new StyleLength(0f);
            entry.Add(_subPos = GoalLabel("", Fs(13.5f), new Color(242f / 255f, 177f / 255f, 52f / 255f, 1f), true));
            _subPos.style.marginLeft = new StyleLength(6f * u);
            _subPos.style.maxWidth = new StyleLength(84f * u);
            _subPos.style.flexShrink = new StyleFloat(0f);
            mid.Add(off); mid.Add(entry); box.Add(mid);
            yield return ("subcard", "PlayerRows");

            var slot = MakeFtRow(); slot.style.width = new StyleLength(117f * u);
            slot.style.flexShrink = new StyleFloat(0f);
            slot.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            slot.style.alignItems = new StyleEnum<Align>(Align.Center);
            slot.style.borderLeftWidth = new StyleFloat(u);
            slot.style.borderLeftColor = new StyleColor(new Color(1f, 1f, 1f, .10f));
            slot.style.backgroundColor = new StyleColor(new Color(1f, 1f, 1f, .035f));
            BuildFtFace(look, 48f * u, out _subRing, out _subFace, out _subInit);
            _subInit.style.fontSize = new StyleLength(Fs(15f));
            slot.Add(_subRing); box.Add(slot);
            yield return ("subcard", "Face");

            var head = MakeFtRow(); head.style.position = Position.Absolute;
            head.style.left = head.style.top = head.style.right = new StyleLength(0f);
            head.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd);
            Pad(head, 3f * u, 2f * u); box.Add(head);
            _mvSub.AttachHeader(this, head, holder, box, look, true, 24f, 148f, 480f * u, folded => {
                SetFtDisplay(mid, !folded); SetFtDisplay(slot, !folded);
                box.style.width = new StyleLength((folded ? 160f : 480f) * u);
                box.style.height = new StyleLength(folded ? Mathf.Max(38f * u, floor * 2.8f) : 64f * u);
            });
        }

        private void BindSub(LiveMatch.Detail d, SubBatch q)
        {
            var (outgoing, incoming) = q.Pairs[0];
            var edge = q.Home == d.mineHome ? _igLook.ResolveClubEdge(TryGetOurClubColor())
                : BoardColor(q.Home ? d.HomePrimary : d.AwayPrimary, OppClubRing(_igLook));
            var tab = EnsureContrast(Color.Lerp(edge, Color.black, .25f), Color.white, 4.5f, true);
            _subBox.style.borderLeftColor = new StyleColor(edge);
            _subTab.style.backgroundColor = new StyleColor(tab);
            _subClub.style.color = new StyleColor(EnsureContrast(Color.Lerp(tab, Color.white, .80f), tab, 4.5f, false));
            _subClub.text = NoEmoji(ShortClub(q.Home ? d.home : d.away));
            _subTitle.text = (_subFontFloor > 14f * _subUnit ? "교체·" : "교체 · ") + FormatMinute(ScoreText(q.Minute));
            string off = FtName(outgoing.name);
            if (outgoing.rating is double r && r > 0 && double.IsFinite(r)) off += " · " + r.ToString("0.0", CultureInfo.InvariantCulture);
            if (outgoing.cond is int c && c >= 0 && c <= 100) off += " · " + ScoreText(c) + "%";
            _subOutName.text = NoEmoji(off);
            _subInName.text = NoEmoji(FtName(incoming.name));
            string pos = PpMatchPos(incoming.x != null && incoming.x.TryGetValue("Position", out var px) && px > 0 ? (int)px : 0)
                ?? LiveHub.PosByName(incoming.name);
            _subPos.text = string.IsNullOrWhiteSpace(pos) ? "" : "· " + NoEmoji(pos);
            BindFtFace(_subRing, _subFace, _subInit, incoming.name, edge);
            if (!_scorerFaces.ContainsKey(incoming.name.Trim()) && !_scorerFaces.ContainsKey(ShortPerson(incoming.name)) &&
                LiveHub.FaceByName(incoming.name) is { } img)
            {
                try
                {
                    Plugin.LoadArtworkDecoder();
                    _subImage = img;
                    _subDecode = Task.Run(() => DecodeSubFace(img));
                }
                catch (Exception) { _subImage = null; _subDecode = null; }
            }
            PlaceSub();
            if (_subStart == default) { _subStart = DateTime.UtcNow; _subEnd = _subStart.AddSeconds(6); }
            _subAlpha = 0f; _subBox.style.opacity = new StyleFloat(0f);
            _subBox.style.display = DisplayStyle.Flex; _subVisible = true;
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
                SetPicture(_subFace, _subTexture); SetFtDisplay(_subFace, true); SetFtDisplay(_subInit, false);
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
            _subVisible = false; _subDecode = null; _subImage = null;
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
            _subObject = null; _subSettings = null;
            _subHolder = _subBox = _subTab = _subRing = _subFace = null;
            _subClub = _subTitle = _subOutName = _subInName = _subPos = _subInit = null;
        }
    }
}

