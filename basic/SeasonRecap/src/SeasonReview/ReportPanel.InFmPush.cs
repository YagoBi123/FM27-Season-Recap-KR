using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Threading.Tasks;
using System.Globalization;
using System.Text.Json;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>infm-push-v1 (LAB, default OFF): main-thread consumer and reusable 6-slot card renderer for POST /api/infm/push.</summary>
    internal sealed partial class ReportPanel
    {
        private const int IpSlotCount = 6, IpMaxLines = 6, IpMaxRows = 6;
        private const double IpCapFadeSec = 0.30;
        private static readonly string[] IpPlaceIds = { "tc", "tr", "bl", "br", "c", "bc" };

        private sealed class IpSlot
        {
            public VisualElement Holder, Card, TopBand, AccentBand, HeadRow, CapBadge, TagPill, BodyRow, ImgEl, LinesWrap, RowsWrap;
            public Label Title, Sub, CapBadgeLbl, TagLbl, FoldLbl;
            public readonly Label[] Lines = new Label[IpMaxLines];
            public readonly VisualElement[] TableRows = new VisualElement[IpMaxRows];
            public readonly Label[,] Cells = new Label[IpMaxRows, 3];
            public string Id, Kind, TagCache, TitleCache, SubCache, ImgCache, BadgeCache;
            public readonly string[] LineCache = new string[IpMaxLines];
            public readonly string[,] CellCache = new string[IpMaxRows, 3];
            public bool Keep, Visible, IsCapStyle, IsNoteStyle; public DateTime ExpiresAt, ShownAt; public float LastAlpha = 1f;
        }

        private GameObject _ipObject;
        private PanelSettings _ipSettings;
        private readonly IpSlot[] _ipSlots = new IpSlot[IpSlotCount];
        private readonly bool[] _ipSeenInPush = new bool[IpSlotCount];
        private readonly HashSet<string> _ipClosedKinds = new(StringComparer.OrdinalIgnoreCase);
        private string _ipClosedMatch;
        private readonly Dictionary<ArtworkImage, Texture2D> _ipFaces = new();
        private readonly List<Texture2D> _ipOwnedTextures = new();
        private Task<(string Spec, ArtworkImage Img, ArtworkPixels Pix, Exception Err)> _ipFaceTask;
        private ArtworkImage _ipFacePending;
        private Task<(string Id, ArtworkImage Img, ArtworkPixels Pix, Exception Err)> _ipAsstTask;
        private string _ipAsstId, _ipAsstPendingId;
        private Texture2D _ipAsstTex;
        private long _ipCapFaceTicks, _ipCapFaceUploads;
        private string _ipNoteKey, _ipNoteDoneKey;
        private DateTime _noteCycleAt = DateTime.MinValue, _ipNoteShownAt = DateTime.MinValue, _ipNoteFadeAt = DateTime.MinValue;
        private float _ipNoteAlpha = 1f;
        private bool _pushOn, _mcardOn, _noticeOn, _noteOn, _capOn, _ipBroken, _ipBuiltThin;
        private bool _hasSwitchDelay;
        private int _switchDelay, _pushDelay = -1;
        private long _ipSeenSeq, _ipTicks, _ipTicksMax, _ipFrames, _ipUpdates, _ipShownFrames;
        private DateTime _ipNextLook = DateTime.MinValue, _ipLogAt = DateTime.MinValue;
        private double _ipCreateMs = -1;

        private static float PushCardW => Mathf.Max(304f, (12f / PpPanelScale()) * 19.6f);
        private static float PushCardH => Mathf.Max(142f, (12f / PpPanelScale()) * 9.3f);

        private bool IsInFmPushChannelOn() => _pushOn || _mcardOn || _noticeOn || _capOn || _noteOn || _partsOn;

        private void TickInFmPush()
        {
            if (_ipBroken) return;
            if (!IsInFmPushChannelOn())
            {
                if (_pushDelay >= 0) { _pushDelay = -1; _ifDelay = _switchDelay; }
                if (_ipObject != null) HideInFmPush("off");
                return;
            }

            var now = DateTime.UtcNow;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _ipFrames++;
                if (((_moveOn || _uiThin) && !_moveBroken) && _ipObject != null) {
                    string pmk = LiveMatch.CardNow is { } pc ? pc.Home + "|" + pc.Away : "";
                    if (pmk != _ipClosedMatch) { _ipClosedMatch = pmk; _ipClosedKinds.Clear(); }
                    for (int i = 0; i < IpSlotCount; i++) if (_ipSlots[i] is { } sl) { int si = i; _mvPush[si].Tick(this, pmk, sl.Visible, () => ClearPushSlot(sl)); }
                }
                if (now >= _ipNextLook) { _ipNextLook = now.AddMilliseconds(250); LookInFmPush(now); }
                AnimatePushCaption(now);
                if (_noteOn && _ipNoteFadeAt != DateTime.MinValue) AnimateInFmNoteFade(now);
                if (_ipObject != null && AnyPushSlotVisible()) _ipShownFrames++;
            }
            catch (Exception e)
            {
                _ipBroken = true;
                try { Plugin.L.LogWarning("In-FM push (lab) switched off for this session after an error: " + e.Message); } catch (Exception) { }
                HideInFmPush("error");
            }
            finally
            {
                try { long spent = Stopwatch.GetTimestamp() - t0; _ipTicks += spent; if (spent > _ipTicksMax) _ipTicksMax = spent; LogInFmPushMinute(now); }
                catch (Exception) { }
            }
        }

        private void LookInFmPush(DateTime now)
        {
            PumpPushFaceUpload();
            PumpAssistantFaceUpload();
            if (InFmPushStore.TryTake(ref _ipSeenSeq, out string raw)) ParseInFmPushBody(now, raw);

            var lastPush = InFmPushStore.LastPushUtc;
            if (lastPush == DateTime.MinValue || (now - lastPush).TotalSeconds > 10.0)
            {
                if (_pushDelay >= 0) { _pushDelay = -1; _ifDelay = _switchDelay; }
                _noteCycleAt = DateTime.MinValue; ClearAllPushSlots(); return;
            }
            if (_open) { SetAllPushSlotsDisplay(false); return; }

            var card = LiveMatch.CardNow;
            if (!card.HasValue) _ipNoteKey = _ipNoteDoneKey = null;
            bool inPlay = card.HasValue && !IsHalfTimePeriod(card.Value.Period) && !IsFullTimePeriod(card.Value.Period);
            bool goalOrScorer = _igMode != IgMode.None || _scorerShowing;
            for (int s = 0; s < IpSlotCount; s++)
            {
                var slot = _ipSlots[s];
                if (slot == null || slot.Id == null) continue;
                if (!slot.Keep && now >= slot.ExpiresAt) { ClearPushSlot(slot); continue; }
                bool mvPushOn = (_moveOn || _uiThin) && !_moveBroken;
                if (mvPushOn && (_mvPush[s].IsClosed(_ipClosedMatch) || (!string.IsNullOrEmpty(slot.Kind) && _ipClosedKinds.Contains(slot.Kind)))) { ClearPushSlot(slot); continue; }
                if (slot.Id == "note")
                {
                    if (!_noteOn || IpPlaceIds[s] != (_infoPlace ?? "tr")) { ClearPushSlot(slot); continue; }
                    bool noteShow = ShouldShowInFmNote(now, inPlay);
                    if (noteShow && !slot.Visible)
                    {
                        if (_ipNoteShownAt == DateTime.MinValue) _ipNoteShownAt = now;
                        _ipNoteFadeAt = now; _ipNoteAlpha = -1f;
                        if (!(mvPushOn && _mvPush[s].HasCustomPos)) {
                            if (IpPlaceIds[s] != "bl") slot.Holder.style.top = new StyleLength((BarShown && _barPlace == _infoPlace) ? InfoBelowBarY : InfoTopY);
                            else slot.Holder.style.bottom = new StyleLength(InfoBottomY);
                        }
                    }
                    SetPushSlotDisplay(slot, noteShow); continue;
                }
                bool isCap = slot.Kind == "caption";
                bool needPlay = isCap || slot.Kind == "note";
                bool show = (!needPlay || inPlay) && (!isCap || (_capOn && !goalOrScorer));
                if (show && !slot.Visible && isCap) { slot.ShownAt = now; slot.LastAlpha = -1f; }
                SetPushSlotDisplay(slot, show);
            }
            // pp-side-v1 (PC 12-14): the 'tr' card (match card) moves beside the player board instead of over its header
            var tr = _ipSlots[1];
            if (tr?.Holder != null && tr.Id != null && !(((_moveOn || _uiThin) && !_moveBroken) && _mvPush[1].HasCustomPos))
            {
                float r = RightBesidePp(24f, PushCardW);
                if (Math.Abs(r - _ipTrRight) > 0.5f) { _ipTrRight = r; tr.Holder.style.right = new StyleLength(r); }
            }
        }
        private float _ipTrRight = 24f;

        private bool HasReadyInFmNote(DateTime now)
        {
            if (!_noteOn || _ipBroken || _ipObject == null || InFmPushStore.LastPushUtc == DateTime.MinValue || (now - InFmPushStore.LastPushUtc).TotalSeconds > 10.0) return false;
            var slot = _ipSlots[PlaceIndex(_infoPlace ?? "tr")];
            if (slot == null || slot.Id != "note" || now >= slot.ExpiresAt || (!_infoOn && _ipNoteKey != null && _ipNoteKey == _ipNoteDoneKey)) return false;
            if (!_infoOn && _ipNoteShownAt != DateTime.MinValue && (now - _ipNoteShownAt).TotalSeconds >= 12.0) { _ipNoteDoneKey = _ipNoteKey; return false; }
            return true;
        }

        private bool ShouldShowInFmNote(DateTime now, bool inPlay)
        {
            if (!inPlay || _open || !HasReadyInFmNote(now)) { _noteCycleAt = DateTime.MinValue; return false; }
            if (IsInFmGoalShowing || IsInFmScorerShowing || (_ifOn && _ifGoalShown)) return false;
            if (!_infoOn || _infoBroken || (!_infoHasStats && !_infoHasTable)) return true;
            if (_noteCycleAt == DateTime.MinValue) _noteCycleAt = now;
            return ((now - _noteCycleAt).TotalSeconds % 20.0) >= InfoRotateSeconds;
        }

        private void AnimateInFmNoteFade(DateTime now)
        {
            var slot = _ipObject != null ? _ipSlots[PlaceIndex(_infoPlace ?? "tr")] : null;
            if (slot == null || slot.Id != "note" || !slot.Visible) { _ipNoteFadeAt = DateTime.MinValue; return; }
            double age = (now - _ipNoteFadeAt).TotalSeconds;
            float q = age >= 0.25 ? 1f : Mathf.Round(Mathf.Clamp01(0.25f + 0.75f * (float)(age / 0.25)) * 16f) / 16f;
            if (age >= 0.25) _ipNoteFadeAt = DateTime.MinValue;
            if (q != _ipNoteAlpha) { _ipNoteAlpha = q; slot.Card.style.opacity = new StyleFloat(q); }
        }

        private void ParseInFmPushBody(DateTime now, string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return;
            try
            {
                using var doc = JsonDocument.Parse(raw);
                var root = doc.RootElement;
                if (root.ValueKind != JsonValueKind.Object) return;

                if (root.TryGetProperty("spoil", out var sp))
                {
                    _pushDelay = sp.ValueKind == JsonValueKind.String && string.Equals(sp.GetString(), "ft", StringComparison.OrdinalIgnoreCase) ? 7200
                        : sp.ValueKind == JsonValueKind.Number && sp.TryGetInt32(out int sec) ? Math.Max(0, Math.Min(30, sec)) : 0;
                    _ifDelay = _hasSwitchDelay ? _switchDelay : _pushDelay;
                }

                if (_capOn && root.TryGetProperty("assistant", out var asst) && asst.ValueKind == JsonValueKind.Object)
                    QueueAssistantFaceDecode(JsonStr(asst, "id"), JsonStr(asst, "img"));
                if (root.TryGetProperty("parts", out var pt) && pt.ValueKind == JsonValueKind.Object)
                    ApplyInFmPushParts(JsonStr(pt, "goal"), JsonStr(pt, "top"));

                if (!root.TryGetProperty("items", out var items) || items.ValueKind != JsonValueKind.Array) return;
                if (_ipObject == null || _ipBuiltThin != (_uiThin && !_moveBroken)) { if (_ipObject != null) HideInFmPush("thin switch"); BuildInFmPush(); }

                for (int i = 0; i < IpSlotCount; i++) _ipSeenInPush[i] = false;
                foreach (var item in items.EnumerateArray())
                {
                    if (item.ValueKind != JsonValueKind.Object) continue;
                    string id = JsonStr(item, "id"); if (string.IsNullOrEmpty(id) || (id == "note" && !_noteOn) || (_lineupOn && id.StartsWith("mcard-pre-", StringComparison.Ordinal))) continue;
                    int idx = PlaceIndex(id == "note" ? (_infoPlace ?? "tr") : string.Equals(JsonStr(item, "kind"), "caption", StringComparison.OrdinalIgnoreCase) ? "bc" : JsonStr(item, "place"));   // merge 12-14: caption only in the cap-layout slot
                    _ipSeenInPush[idx] = true;   // seen-fix-v1 (PC 6021d731: this line sat inside the comment → every card cleared right after binding, shown 0)
                    BindPushSlot(now, _ipSlots[idx], id, item);
                }
                for (int i = 0; i < IpSlotCount; i++)
                    if (_ipSlots[i] is { Id: not null, Keep: false } slot && !_ipSeenInPush[i]) ClearPushSlot(slot);
            }
            catch (Exception e)
            {
                try { Plugin.L.LogWarning("In-FM push (lab): dropped malformed JSON (" + e.Message + ")."); } catch (Exception) { }
            }
        }

        private void BindPushSlot(DateTime now, IpSlot slot, string id, JsonElement item)
        {
            var look = _igLook;
            string prevId = slot.Id, prevSub = slot.SubCache;
            slot.Id = id;
            slot.Kind = (JsonStr(item, "kind") ?? "card").ToLowerInvariant();
            bool isCap = slot.Kind == "caption";
            slot.Keep = item.TryGetProperty("keep", out var kp) && kp.ValueKind == JsonValueKind.True;
            double ttl = item.TryGetProperty("ttl", out var tp) && tp.ValueKind == JsonValueKind.Number && tp.TryGetDouble(out double tv) && tv > 0 ? tv : (slot.Keep ? 300.0 : 10.0);
            slot.ExpiresAt = now.AddSeconds(Math.Min(600.0, ttl));

            bool ours = !item.TryGetProperty("ours", out var op) || op.ValueKind != JsonValueKind.False, isNote = slot.Id == "note";
            Color edge = ours ? look.ResolveClubEdge(TryGetOurClubColor()) : look.OpponentEdge;
            string rawTitle = JsonStr(item, "title") ?? "", sub = JsonStr(item, "sub") ?? "", tag = "", title = rawTitle;
            if (isCap)
            {
                slot.Card.style.backgroundColor = new StyleColor(look.Bg);
                slot.Card.style.borderTopColor = slot.Card.style.borderRightColor = slot.Card.style.borderBottomColor = new StyleColor(look.Border);
                slot.Card.style.borderLeftColor = new StyleColor(_weblookOn ? look.Accent : edge);

                BindPushImage(slot, JsonStr(item, "img"));
                bool hasImg = slot.ImgEl.style.display == DisplayStyle.Flex;
                ApplyPushKindStyle(slot, look, edge, isCap, hasImg, title);

                if (prevId != id || prevSub != sub) { slot.ShownAt = now; slot.LastAlpha = -1f; }
                if (title.Length > 0) { slot.Title.style.color = new StyleColor(look.Accent); SetIpText(slot.Title, ref slot.TitleCache, title); }
                else slot.TitleCache = "";
                SetIpDisplay(slot.Title, hasImg && title.Length > 0);
                bool capFold = ((_moveOn || _uiThin) && !_moveBroken) && _mvPush[5].Folded;
                if (slot.FoldLbl != null) { string ft = title.Length > 0 ? title : "비서 자막"; if (slot.FoldLbl.text != ft) slot.FoldLbl.text = ft; }
                SetIpDisplay(slot.Sub, !capFold && sub.Length > 0);
                slot.Sub.style.color = new StyleColor(look.Text);
                SetIpText(slot.Sub, ref slot.SubCache, sub);
                SetIpDisplay(slot.HeadRow, _ipBuiltThin ? (!capFold && (sub.Length > 0 || title.Length > 0 || hasImg)) : (_moveOn || sub.Length > 0 || title.Length > 0 || hasImg));
            }
            else
            {
                if (slot.IsCapStyle) ApplyPushKindStyle(slot, look, edge, false, false, "");
                if (slot.IsNoteStyle != isNote)
                {
                    slot.IsNoteStyle = isNote; ApplyPushSlotFrame(slot.Card, slot.Sub);
                    slot.HeadRow.style.borderBottomWidth = new StyleFloat(!_ipBuiltThin && isNote ? 1f : 0f); slot.HeadRow.style.paddingBottom = new StyleLength(!_ipBuiltThin && isNote ? 5f : 0f);
                    float iSz = _ipBuiltThin ? (isNote ? 40f : 36f) : (isNote ? 38f : 32f);
                    slot.ImgEl.style.width = slot.ImgEl.style.height = new StyleLength(iSz); Round(slot.ImgEl, isNote ? iSz * 0.5f : 5f);
                    if (!isNote) slot.Card.style.opacity = new StyleFloat(1f);
                }
                slot.Card.style.backgroundColor = new StyleColor(look.Bg);
                slot.Card.style.borderTopColor = slot.Card.style.borderRightColor = slot.Card.style.borderBottomColor = new StyleColor(look.Border);
                slot.Card.style.borderLeftColor = new StyleColor(edge);
                if (_weblookOn) { Round(slot.ImgEl, 3.5f); slot.HeadRow.style.borderBottomWidth = new StyleFloat(_ipBuiltThin ? 0f : 1f); slot.HeadRow.style.paddingBottom = new StyleLength(_ipBuiltThin ? 0f : 4f); }
                SetIpDisplay(slot.AccentBand, isNote && !_weblookOn && !_ipBuiltThin); if (isNote && !_weblookOn && !_ipBuiltThin) slot.AccentBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.35f));

                int sep = isNote ? rawTitle.IndexOf(" · ", StringComparison.Ordinal) : -1;
                if (sep > 0) { tag = rawTitle.Substring(0, sep); title = rawTitle.Substring(sep + 3); } else if (isNote && rawTitle.Length > 0) tag = "중계 노트";
                if (slot.FoldLbl != null) { string ft = tag.Length > 0 ? tag : (title.Length > 0 ? title : "알림"); if (slot.FoldLbl.text != ft) slot.FoldLbl.text = ft; }
                SetIpDisplay(slot.TagPill, tag.Length > 0);
                if (tag.Length > 0) { slot.TagPill.style.backgroundColor = new StyleColor(_ipBuiltThin ? new Color(0f, 0f, 0f, 0f) : (ours ? look.Accent : look.OpponentEdge)); if (_ipBuiltThin) slot.TagLbl.style.color = new StyleColor(look.Dim); SetIpText(slot.TagLbl, ref slot.TagCache, tag); }
                SetIpDisplay(slot.Title, title.Length > 0);
                slot.Title.style.color = new StyleColor(_ipBuiltThin ? (slot.Kind == "notice" ? look.Accent : look.Dim) : (slot.Kind == "notice" ? look.Accent : look.Text));
                SetIpText(slot.Title, ref slot.TitleCache, title);
                SetIpDisplay(slot.Sub, sub.Length > 0);
                slot.Sub.style.color = new StyleColor(isNote ? look.Accent : look.Dim);
                SetIpText(slot.Sub, ref slot.SubCache, sub);

                BindPushImage(slot, JsonStr(item, "img"));
            }

            bool is720 = PpPanelScale() < 0.72f;
            int maxLines = (!isCap && is720) ? 4 : IpMaxLines;
            int ln = 0;
            if (item.TryGetProperty("lines", out var lines) && lines.ValueKind == JsonValueKind.Array)
            {
                foreach (var le in lines.EnumerateArray())
                {
                    if (ln >= maxLines) break;
                    string txt = le.ValueKind == JsonValueKind.String ? le.GetString() : le.ValueKind == JsonValueKind.Object ? JsonStr(le, "t") : null;
                    if (string.IsNullOrEmpty(txt)) continue;
                    string tone = le.ValueKind == JsonValueKind.Object ? JsonStr(le, "s") : null;
                    bool bold = le.ValueKind == JsonValueKind.Object && le.TryGetProperty("b", out var bp) && bp.ValueKind == JsonValueKind.True;
                    var lbl = slot.Lines[ln];
                    lbl.style.color = new StyleColor(ResolveLineColor(look, tone));
                    Try(() => lbl.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>((bold || (!isCap && ln == 0)) ? FontStyle.Bold : FontStyle.Normal));
                    SetIpDisplay(lbl, true);
                    SetIpText(lbl, ref slot.LineCache[ln], txt);
                    ln++;
                }
            }
            for (int i = ln; i < IpMaxLines; i++) SetIpDisplay(slot.Lines[i], false);
            SetIpDisplay(slot.LinesWrap, ln > 0);

            int maxRows = (!isCap && is720) ? (ln > 0 ? 3 : 4) : IpMaxRows;
            int rn = 0;
            if (item.TryGetProperty("rows", out var rows) && rows.ValueKind == JsonValueKind.Array)
            {
                foreach (var re in rows.EnumerateArray())
                {
                    if (rn >= maxRows || re.ValueKind != JsonValueKind.Array) continue;
                    int cn = 0;
                    foreach (var ce in re.EnumerateArray())
                    {
                        if (cn >= 3) break;
                        string cell = ce.ValueKind == JsonValueKind.String ? ce.GetString() : ce.ToString();
                        SetIpDisplay(slot.Cells[rn, cn], true);
                        slot.Cells[rn, cn].style.color = new StyleColor(cn == 0 ? look.Dim : cn == 2 ? look.Accent : look.Text);
                        SetIpText(slot.Cells[rn, cn], ref slot.CellCache[rn, cn], cell);
                        cn++;
                    }
                    if (cn == 0) continue;
                    for (int c = cn; c < 3; c++) SetIpDisplay(slot.Cells[rn, c], false);
                    SetIpDisplay(slot.TableRows[rn], true);
                    rn++;
                }
            }
            for (int i = rn; i < IpMaxRows; i++) SetIpDisplay(slot.TableRows[i], false);
            int sIdx = Array.IndexOf(IpPlaceIds, id == "note" ? (_infoPlace ?? "tr") : isCap ? "bc" : (JsonStr(item, "place") ?? "tc")); if (sIdx < 0) sIdx = 0;
            bool pFold = ((_moveOn || _uiThin) && !_moveBroken) && _mvPush[sIdx].Folded;
            if (!isCap) SetIpDisplay(slot.HeadRow, _ipBuiltThin ? (!pFold && (tag.Length > 0 || title.Length > 0 || sub.Length > 0)) : (_moveOn || tag.Length > 0 || title.Length > 0 || sub.Length > 0));
            if (isCap) SetIpDisplay(slot.LinesWrap, !pFold && ln > 0);
            SetIpDisplay(slot.RowsWrap, !pFold && rn > 0); SetIpDisplay(slot.BodyRow, !pFold && (ln > 0 || slot.ImgEl.style.display == DisplayStyle.Flex));
            string nk = isNote ? rawTitle + "|" + (ln > 0 ? slot.LineCache[0] : "") : null;
            if (isNote && nk != _ipNoteKey) { _ipNoteKey = nk; _ipNoteShownAt = slot.Visible ? now : DateTime.MinValue; if (slot.Visible) { _ipNoteFadeAt = now; _ipNoteAlpha = -1f; } }
        }

        private void BindPushImage(IpSlot slot, string spec)
        {
            spec ??= "none";
            if (spec == "none" || spec.Length == 0) { SetIpDisplay(slot.ImgEl, false); slot.ImgCache = null; return; }
            if (spec.Equals("face:assistant", StringComparison.OrdinalIgnoreCase))
            {
                if (_ipAsstTex != null) { slot.ImgCache = "face:assistant:" + _ipAsstId; SetPicture(slot.ImgEl, _ipAsstTex); SetIpDisplay(slot.ImgEl, true); return; }
                SetIpDisplay(slot.ImgEl, false); slot.ImgCache = null; return;
            }
            if (spec == slot.ImgCache) return;
            slot.ImgCache = spec;
            var art = _model?.Artwork ?? _lastShown?.Artwork;
            ArtworkImage img = null;
            if (art != null && spec.StartsWith("crest:", StringComparison.OrdinalIgnoreCase))
            {
                string k = spec.Substring(6).Trim();
                if (uint.TryParse(k, NumberStyles.Integer, CultureInfo.InvariantCulture, out uint cid)) img = art.ClubLogo(cid);
                else if (string.Equals(k, _model?.Club ?? _lastShown?.Club, StringComparison.OrdinalIgnoreCase)) img = art.Crest;
            }
            else if (art != null && spec.StartsWith("face:", StringComparison.OrdinalIgnoreCase) && uint.TryParse(spec.Substring(5).Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out uint pid))
                img = art.Face(pid);

            if (img != null && !ReferenceEquals(img, art?.Kit) && _textures.TryGetValue(img, out var tex) && tex != null) { SetPicture(slot.ImgEl, tex); SetIpDisplay(slot.ImgEl, true); return; }
            if (spec.StartsWith("face:", StringComparison.OrdinalIgnoreCase) && LiveHub.FaceByName(spec.Substring(5).Trim()) is { } fimg)
            {
                if (_ipFaces.TryGetValue(fimg, out var ftex) && ftex != null) { SetPicture(slot.ImgEl, ftex); SetIpDisplay(slot.ImgEl, true); return; }
                if (_ipFaceTask == null && !ReferenceEquals(_ipFacePending, fimg))
                {
                    _ipFacePending = fimg; string sp = spec;
                    _ipFaceTask = Task.Run(() => { try { using (DiskWrites.Forbid(PanelRead.Reason)) { if (fimg.Bytes == null) throw new System.IO.InvalidDataException("Face bytes unavailable."); Plugin.LoadArtworkDecoder(); return (sp, fimg, ArtworkPixels.Decode(fimg, 128), (Exception)null); } } catch (Exception e) { return (sp, fimg, null, e.GetBaseException()); } });
                }
            }
            SetIpDisplay(slot.ImgEl, false);
        }

        private void QueueAssistantFaceDecode(string id, string dataUrl)
        {
            if (string.IsNullOrWhiteSpace(id) || string.IsNullOrWhiteSpace(dataUrl) || dataUrl.Length > 65536) return;
            if (id == _ipAsstId || id == _ipAsstPendingId || _ipAsstTask != null) return;
            int comma = dataUrl.IndexOf(',');
            if (comma <= 0 || comma >= dataUrl.Length - 4 || dataUrl.IndexOf("base64", 0, comma, StringComparison.OrdinalIgnoreCase) < 0) return;
            _ipAsstPendingId = id; _ipAsstLastId = id; _ipAsstLastUrl = dataUrl;   // face-keep-v1: kept to decode again after a texture loss
            string b64 = dataUrl.Substring(comma + 1);
            _ipAsstTask = Task.Run(() =>
            {
                try
                {
                    using (DiskWrites.Forbid(PanelRead.Reason))
                    {
                        byte[] bytes = Convert.FromBase64String(b64);
                        var aimg = new ArtworkImage("image/jpeg", new Lazy<byte[]>(() => bytes));
                        _ = aimg.Bytes;
                        Plugin.LoadArtworkDecoder();
                        return (id, aimg, ArtworkPixels.Decode(aimg, 96), (Exception)null);
                    }
                }
                catch (Exception e) { return (id, (ArtworkImage)null, (ArtworkPixels)null, e.GetBaseException()); }
            });
        }

        private string _ipAsstLastId, _ipAsstLastUrl;
        private DateTime _ipAsstRetryAt = DateTime.MinValue;
        private void PumpAssistantFaceUpload()
        {
            if (_ipAsstTex == null && _ipAsstTask == null && _capOn && _ipAsstLastUrl != null && DateTime.UtcNow >= _ipAsstRetryAt)
            {
                _ipAsstRetryAt = DateTime.UtcNow.AddSeconds(10); _ipAsstId = null;
                QueueAssistantFaceDecode(_ipAsstLastId, _ipAsstLastUrl);
            }
            if (_ipAsstTask == null || !_ipAsstTask.IsCompleted) return;
            long t0 = Stopwatch.GetTimestamp();
            var t = _ipAsstTask; _ipAsstTask = null; _ipAsstPendingId = null;
            if (t.IsFaulted || t.IsCanceled) return;
            var (id, aimg, pix, err) = t.GetAwaiter().GetResult();
            var tex = aimg != null ? UploadPicture(aimg, pix, err) : null;
            if (tex == null) return;
            if (_ipAsstTex != null) try { UnityEngine.Object.Destroy(_ipAsstTex); } catch (Exception) { }
            _ipAsstTex = tex; _ipAsstId = id; _ipCapFaceUploads++;
            if (_ipSlots[5] is { Kind: "caption" } cap)
            {
                cap.ImgCache = "face:assistant:" + id;
                SetPicture(cap.ImgEl, tex);
                SetIpDisplay(cap.ImgEl, true);
                SetIpDisplay(cap.CapBadge, false);
                SetIpDisplay(cap.Title, !string.IsNullOrEmpty(cap.TitleCache));
            }
            _ipCapFaceTicks += Stopwatch.GetTimestamp() - t0;
        }

        private void PumpPushFaceUpload()
        {
            if (_ipFaceTask == null || !_ipFaceTask.IsCompleted) return;
            var t = _ipFaceTask; _ipFaceTask = null; _ipFacePending = null; if (t.IsFaulted || t.IsCanceled) return;
            var (sp, fimg, pix, err) = t.GetAwaiter().GetResult(); var tex = UploadPicture(fimg, pix, err); if (tex == null) return;
            _ipOwnedTextures.Add(tex); _ipFaces[fimg] = tex;
            for (int i = 0; i < IpSlotCount; i++) if (_ipSlots[i] is { } sl && string.Equals(sl.ImgCache, sp, StringComparison.OrdinalIgnoreCase)) { SetPicture(sl.ImgEl, tex); SetIpDisplay(sl.ImgEl, true); SetIpDisplay(sl.BodyRow, true); }
        }

        private static Color ResolveLineColor(InFmLook look, string tone) =>
            string.Equals(tone, "accent", StringComparison.OrdinalIgnoreCase) ? look.Accent
            : string.Equals(tone, "dim", StringComparison.OrdinalIgnoreCase) ? look.Dim
            : string.Equals(tone, "bad", StringComparison.OrdinalIgnoreCase) ? look.CancelEdge
            : string.Equals(tone, "good", StringComparison.OrdinalIgnoreCase)
                ? (look.Light ? new Color(0.11f, 0.48f, 0.27f, 1f) : new Color(0.32f, 0.86f, 0.54f, 1f))
            : look.Text;

        private static int PlaceIndex(string place)
        {
            for (int i = 0; !string.IsNullOrEmpty(place) && i < IpPlaceIds.Length; i++) if (place.Equals(IpPlaceIds[i], StringComparison.OrdinalIgnoreCase)) return i;
            return 0;
        }
        private static string JsonStr(JsonElement obj, string prop) => obj.TryGetProperty(prop, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;

        private void BuildInFmPush()
        {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFmPush", 2.6f, out var own);
            _ipObject = host; _ipSettings = own; root.pickingMode = PickingMode.Ignore;
            _ipTrRight = 24f;
            var look = _igLook;
            bool thin = _ipBuiltThin = _uiThin && !_moveBroken;
            float minFs = 12f / PpPanelScale(), tagFs = Mathf.Max(15f, minFs), bodyFs = Mathf.Max(16.5f, minFs), valFs = Mathf.Max(17.5f, minFs + 0.5f), leadFs = Mathf.Max(20f, minFs + 2f);
            float cardW = PushCardW, cardH = PushCardH, thinRight = ThinBtnClearRight();

            for (int s = 0; s < IpSlotCount; s++)
            {
                string place = IpPlaceIds[s];
                var slot = _ipSlots[s] = new IpSlot();
                var holder = slot.Holder = new VisualElement { pickingMode = PickingMode.Ignore };
                holder.style.position = new StyleEnum<Position>(Position.Absolute);
                holder.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                if (place == "tr") { holder.style.right = new StyleLength(24f); holder.style.top = new StyleLength(148f); holder.style.alignItems = new StyleEnum<Align>(Align.FlexEnd); }
                else if (place == "bl") { holder.style.left = new StyleLength(24f); holder.style.bottom = new StyleLength(110f); holder.style.alignItems = new StyleEnum<Align>(Align.FlexStart); }
                else if (place == "br") { holder.style.right = new StyleLength(24f); holder.style.bottom = new StyleLength(110f); holder.style.alignItems = new StyleEnum<Align>(Align.FlexEnd); }
                else if (place == "bc") { holder.style.left = holder.style.right = new StyleLength(0f); holder.style.bottom = new StyleLength(120f); holder.style.alignItems = new StyleEnum<Align>(Align.Center); }
                else if (place == "c") { holder.style.left = holder.style.right = new StyleLength(0f); holder.style.top = new StyleLength(230f); holder.style.alignItems = new StyleEnum<Align>(Align.Center); }
                else { holder.style.left = holder.style.right = new StyleLength(0f); holder.style.top = new StyleLength(112f); holder.style.alignItems = new StyleEnum<Align>(Align.Center); }

                var card = slot.Card = new VisualElement { pickingMode = PickingMode.Ignore };
                card.style.width = card.style.minWidth = card.style.maxWidth = new StyleLength(cardW); card.style.height = new StyleLength(cardH); if (_clip) card.style.overflow = _hidden;
                card.style.backgroundColor = new StyleColor(look.Bg);
                card.style.borderTopWidth = card.style.borderRightWidth = card.style.borderBottomWidth = new StyleFloat(1f);
                card.style.borderTopColor = card.style.borderRightColor = card.style.borderBottomColor = new StyleColor(look.Border);
                card.style.borderLeftWidth = new StyleFloat(_weblookOn ? 4f : 5f); card.style.borderLeftColor = new StyleColor(look.ClubEdge);
                Round(card, _weblookOn ? 3f : 6f); Pad(card, _weblookOn ? 10f : 12f, thin ? 6f : (_weblookOn ? 7f : 8f));

                if (place == "bc")
                {
                    slot.TopBand = new VisualElement { pickingMode = PickingMode.Ignore };
                    slot.TopBand.style.height = new StyleLength(2f); slot.TopBand.style.marginBottom = new StyleLength(5f);
                    slot.TopBand.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); Round(slot.TopBand, 1f); card.Add(slot.TopBand);

                    var head = slot.HeadRow = new VisualElement { pickingMode = PickingMode.Ignore };
                    head.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); head.style.alignItems = new StyleEnum<Align>(Align.Center);
                    if (thin) { head.style.paddingRight = new StyleLength(thinRight); head.style.minHeight = new StyleLength(ThinBtnClearHeight() - 4f); }
                    float capImgSz = 36f;
                    slot.ImgEl = new Image { pickingMode = PickingMode.Ignore };
                    slot.ImgEl.style.width = slot.ImgEl.style.height = new StyleLength(capImgSz);
                    slot.ImgEl.style.marginRight = new StyleLength(10f); slot.ImgEl.style.flexShrink = new StyleFloat(0f);
                    slot.ImgEl.style.backgroundColor = new StyleColor(look.CloseBg);
                    slot.ImgEl.style.borderTopWidth = slot.ImgEl.style.borderBottomWidth = slot.ImgEl.style.borderLeftWidth = slot.ImgEl.style.borderRightWidth = new StyleFloat(_weblookOn ? 1.5f : 1f);
                    slot.ImgEl.style.borderTopColor = slot.ImgEl.style.borderBottomColor = slot.ImgEl.style.borderLeftColor = slot.ImgEl.style.borderRightColor = new StyleColor(_weblookOn ? look.Accent : look.Border);
                    if (_clip) slot.ImgEl.style.overflow = _hidden;
                    Round(slot.ImgEl, capImgSz * 0.5f); slot.ImgEl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                    slot.CapBadge = new VisualElement { pickingMode = PickingMode.Ignore }; slot.CapBadge.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                    slot.CapBadge.style.alignItems = new StyleEnum<Align>(Align.Center); Try(() => slot.CapBadge.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                    slot.CapBadge.style.marginRight = new StyleLength(10f); slot.CapBadge.style.flexShrink = new StyleFloat(0f);
                    slot.CapBadge.style.borderTopWidth = slot.CapBadge.style.borderBottomWidth = slot.CapBadge.style.borderLeftWidth = slot.CapBadge.style.borderRightWidth = new StyleFloat(1f);
                    Pad(slot.CapBadge, 8f, 2.5f); Round(slot.CapBadge, 11f);
                    slot.CapBadge.Add(slot.CapBadgeLbl = GoalLabel("비서", tagFs, look.Accent, bold: true));
                    var hText = new VisualElement { pickingMode = PickingMode.Ignore };
                    hText.style.flexGrow = hText.style.flexShrink = new StyleFloat(1f); hText.style.minWidth = new StyleLength(0f);
                    hText.Add(slot.Title = GoalLabel("", tagFs, look.Text, bold: true));
                    slot.Sub = GoalLabel("", valFs, look.Dim, bold: false); slot.Sub.style.marginTop = new StyleLength(1f);
                    hText.Add(slot.Sub); head.Add(slot.ImgEl); head.Add(slot.CapBadge); head.Add(hText); ApplyPushSlotFrame(card, slot.Sub);
                    Action<bool> onCapFold = f => {
                        slot.Card.style.height = f || slot.IsCapStyle ? new StyleLength(StyleKeyword.Auto) : new StyleLength(cardH);
                        if (thin) SetIpDisplay(slot.HeadRow, !f && (!string.IsNullOrEmpty(slot.SubCache) || !string.IsNullOrEmpty(slot.TitleCache) || slot.ImgEl.style.display == DisplayStyle.Flex));
                        SetIpDisplay(slot.Sub, !f && !string.IsNullOrEmpty(slot.SubCache)); SetIpDisplay(slot.LinesWrap, !f && !string.IsNullOrEmpty(slot.LineCache[0])); SetIpDisplay(slot.RowsWrap, !f && !string.IsNullOrEmpty(slot.CellCache[0, 0]));
                    };
                    if (thin)
                    {
                        var bar = _mvPush[s].BuildHandleBar(this, holder, card, look, "비서 자막", false, CentreX(532f), 840f, 532f, onCapFold);
                        if (bar.childCount > 0 && bar.ElementAt(0) is Label fl) { slot.FoldLbl = fl; fl.style.fontSize = new StyleLength(tagFs); }
                        card.Add(bar);
                    }
                    else if (_moveOn) _mvPush[s].AttachHeader(this, head, holder, card, look, false, CentreX(532f), 840f, 532f, onCapFold);
                    card.Add(head);

                    slot.LinesWrap = new VisualElement { pickingMode = PickingMode.Ignore }; slot.LinesWrap.style.marginTop = new StyleLength(4f);
                    for (int i = 0; i < IpMaxLines; i++)
                    {
                        var lbl = slot.Lines[i] = GoalLabel("", valFs, look.Text, bold: false);
                        if (i > 0) lbl.style.marginTop = new StyleLength(2f);
                        lbl.style.overflow = new StyleEnum<Overflow>(Overflow.Visible);
                        Try(() => lbl.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip));
                        lbl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); slot.LinesWrap.Add(lbl);
                        if (_wrap) Try(() => lbl.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal));   // cap-wrap-v1: never cut with ellipsis
                    }
                    card.Add(slot.LinesWrap);
                }
                else
                {
                    slot.AccentBand = new VisualElement { pickingMode = PickingMode.Ignore }; slot.AccentBand.style.height = new StyleLength(2f); slot.AccentBand.style.marginBottom = new StyleLength(4f); slot.AccentBand.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); card.Add(slot.AccentBand);
                    var head = slot.HeadRow = new VisualElement { pickingMode = PickingMode.Ignore }; head.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); head.style.alignItems = new StyleEnum<Align>(Align.Center); head.style.borderBottomColor = new StyleColor(look.Divider);
                    slot.TagPill = new VisualElement { pickingMode = PickingMode.Ignore }; slot.TagPill.style.marginRight = new StyleLength(thin ? 5f : 7f); slot.TagPill.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); Round(slot.TagPill, _weblookOn ? 2.5f : 3.5f); Pad(slot.TagPill, thin ? 0f : 6f, thin ? 0f : 1f);
                    slot.TagPill.Add(slot.TagLbl = GoalLabel("", tagFs, thin ? look.Dim : new Color(0.07f, 0.08f, 0.11f, 1f), bold: true));
                    slot.Title = GoalLabel("", thin ? tagFs : bodyFs, thin ? look.Dim : look.Text, bold: true); slot.Title.style.flexGrow = slot.Title.style.flexShrink = new StyleFloat(1f);
                    slot.Sub = GoalLabel("", tagFs, look.Dim, bold: true); slot.Sub.style.marginLeft = new StyleLength(5f);
                    head.Add(slot.TagPill); head.Add(slot.Title); head.Add(slot.Sub); int si = s;
                    Action<bool> onSlotFold = f => {
                        slot.Card.style.height = f || slot.IsCapStyle ? new StyleLength(StyleKeyword.Auto) : new StyleLength(cardH);
                        if (thin) SetIpDisplay(slot.HeadRow, !f && (!string.IsNullOrEmpty(slot.TagCache) || !string.IsNullOrEmpty(slot.TitleCache) || !string.IsNullOrEmpty(slot.SubCache)));
                        SetIpDisplay(slot.BodyRow, !f && (!string.IsNullOrEmpty(slot.LineCache[0]) || !string.IsNullOrEmpty(slot.ImgCache)));
                        SetIpDisplay(slot.RowsWrap, !f && !string.IsNullOrEmpty(slot.CellCache[0, 0]));
                    };
                    if (thin)
                    {
                        head.style.paddingRight = new StyleLength(thinRight);
                        head.style.minHeight = new StyleLength(Mathf.Max(20f, ThinBtnClearHeight() - 6f));
                        var bar = _mvPush[si].BuildHandleBar(this, holder, card, look, "알림", place == "tr" || place == "br", place == "tc" || place == "c" ? CentreX(cardW) : 24f, place == "c" ? 230f : place == "tr" ? 148f : (place == "bl" || place == "br" ? 820f : 112f), cardW, onSlotFold);
                        if (bar.childCount > 0 && bar.ElementAt(0) is Label fl) { slot.FoldLbl = fl; fl.style.fontSize = new StyleLength(tagFs); }
                        card.Add(bar);
                    }
                    else if (_moveOn) _mvPush[si].AttachHeader(this, head, holder, card, look, place == "tr" || place == "br", place == "tc" || place == "c" ? CentreX(cardW) : 24f, place == "c" ? 230f : place == "tr" ? 148f : (place == "bl" || place == "br" ? 820f : 112f), cardW, onSlotFold);
                    card.Add(head);
                    slot.BodyRow = new VisualElement { pickingMode = PickingMode.Ignore }; slot.BodyRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); slot.BodyRow.style.alignItems = new StyleEnum<Align>(Align.Center); slot.BodyRow.style.marginTop = new StyleLength(thin ? 3f : 5f);
                    float bImgSz = thin ? 36f : 32f;
                    slot.ImgEl = new Image { pickingMode = PickingMode.Ignore }; slot.ImgEl.style.width = slot.ImgEl.style.height = new StyleLength(bImgSz); slot.ImgEl.style.marginRight = new StyleLength(8f); slot.ImgEl.style.flexShrink = new StyleFloat(0f); slot.ImgEl.style.backgroundColor = new StyleColor(look.CloseBg); slot.ImgEl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); if (_clip) slot.ImgEl.style.overflow = _hidden;
                    slot.LinesWrap = new VisualElement { pickingMode = PickingMode.Ignore }; slot.LinesWrap.style.flexGrow = slot.LinesWrap.style.flexShrink = new StyleFloat(1f); slot.LinesWrap.style.minWidth = new StyleLength(0f);
                    for (int i = 0; i < IpMaxLines; i++)
                    {
                        float lFs = i == 0 ? leadFs : bodyFs;
                        var lbl = slot.Lines[i] = GoalLabel("", lFs, look.Text, bold: i == 0);
                        if (thin && _wrap) Try(() => lbl.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal));
                        if (i > 0) lbl.style.marginTop = new StyleLength(2f);
                        lbl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); slot.LinesWrap.Add(lbl);
                    }
                    slot.BodyRow.Add(slot.ImgEl); slot.BodyRow.Add(slot.LinesWrap); card.Add(slot.BodyRow);
                }

                slot.RowsWrap = new VisualElement { pickingMode = PickingMode.Ignore };
                slot.RowsWrap.style.marginTop = new StyleLength(4f);
                for (int r = 0; r < IpMaxRows; r++)
                {
                    var row = slot.TableRows[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                    row.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                    row.style.alignItems = new StyleEnum<Align>(Align.Center);
                    Try(() => row.style.justifyContent = new StyleEnum<Justify>(Justify.SpaceBetween));
                    if (r > 0) row.style.marginTop = new StyleLength(2.5f);
                    if (_weblookOn) StyleWebHairlineRow(row, look);
                    row.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                    for (int c = 0; c < 3; c++)
                    {
                        float cFs = c == 2 ? valFs : bodyFs;
                        var cell = slot.Cells[r, c] = GoalLabel("", cFs, c == 0 ? look.Dim : c == 2 ? look.Accent : look.Text, bold: c > 0);
                        if (c == 0) cell.style.flexGrow = new StyleFloat(1f); else cell.style.marginLeft = new StyleLength(8f);
                        row.Add(cell);
                    }
                    slot.RowsWrap.Add(row);
                }
                card.Add(slot.RowsWrap); holder.Add(card); root.Add(holder);
            }

            _ipCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM push (lab): built {IpSlotCount} reusable slots inside FM in {_ipCreateMs:0.0} ms, {how}.");
        }

        // push-frame-v1: shared 330x160 frame kept for InFmFlow.cs (SetPushFrame(box, null)); push/info slots use PushCardW x PushCardH.
        private const float PushFrameH = 160f;
        private void StylePushCoinCardBox(VisualElement card, InFmLook look, Color border, bool thin)
        {
            card.style.width = card.style.minWidth = card.style.maxWidth = new StyleLength(InfoWidth);
            if (_clip) card.style.overflow = _hidden;
            card.style.backgroundColor = new StyleColor(look.Bg);
            card.style.borderTopWidth = card.style.borderRightWidth = card.style.borderBottomWidth = card.style.borderLeftWidth = new StyleFloat(1.25f);
            card.style.borderTopColor = card.style.borderRightColor = card.style.borderBottomColor = card.style.borderLeftColor = new StyleColor(border);
            Round(card, _weblookOn ? 3.5f : 7f); Pad(card, _weblookOn ? 11.5f : 14f, thin ? 7.5f : (_weblookOn ? 8f : 10f));
        }
        private void SetPushFrame(VisualElement card, Label sub)
        {
            card.style.width = card.style.minWidth = card.style.maxWidth = new StyleLength(InfoWidth);
            card.style.height = new StyleLength(PushFrameH);
            if (_clip) card.style.overflow = _hidden;
            if (sub != null)
            {
                sub.style.maxHeight = new StyleLength(Mathf.Max(44f, 12f / PpPanelScale() * 2.6f));   // Fable S-1
                if (_wrap) Try(() => sub.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal));
                if (_clip) sub.style.overflow = _hidden;
            }
        }

        private void ApplyPushSlotFrame(VisualElement card, Label sub)
        {
            float w = PushCardW, h = PushCardH;
            card.style.width = card.style.minWidth = card.style.maxWidth = new StyleLength(w);
            card.style.height = new StyleLength(h);
            if (_clip) card.style.overflow = _hidden;
            if (sub != null)
            {
                sub.style.maxHeight = new StyleLength(Mathf.Max(42f, 12f / PpPanelScale() * 2.6f));   // Fable S-1
                if (_wrap) Try(() => sub.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal));
                if (_clip) sub.style.overflow = _hidden;
            }
        }

        private void ApplyPushKindStyle(IpSlot slot, InFmLook look, Color edge, bool isCap, bool hasImg, string title)
        {
            float minFs = 12f / PpPanelScale(), tagFs = Mathf.Max(15f, minFs), capBodyFs = Mathf.Max(17.5f, minFs + 0.5f);
            if (isCap)
            {
                if (!slot.IsCapStyle)
                {
                    slot.IsCapStyle = true;
                    slot.Card.style.width = new StyleLength(StyleKeyword.Auto); slot.Card.style.height = new StyleLength(StyleKeyword.Auto);
                    slot.Card.style.minWidth = new StyleLength(240f); slot.Card.style.maxWidth = new StyleLength(532f);   // cap-size-v1 (jacob 12-14 16:05): 532 max-width preserved
                    slot.Card.style.overflow = new StyleEnum<Overflow>(Overflow.Visible);
                    Round(slot.Card, _weblookOn ? 3f : 7f); Pad(slot.Card, _weblookOn ? 12f : 14f, _weblookOn ? 6f : 7f);
                    float cSz = 36f;
                    slot.ImgEl.style.width = slot.ImgEl.style.height = new StyleLength(cSz); Round(slot.ImgEl, cSz * 0.5f);
                    slot.Title.style.fontSize = new StyleLength(tagFs);
                    slot.Sub.style.fontSize = new StyleLength(capBodyFs); slot.Sub.style.marginTop = new StyleLength(0f);
                    slot.Sub.style.maxHeight = new StyleLength(StyleKeyword.None); slot.Sub.style.overflow = new StyleEnum<Overflow>(Overflow.Visible);
                    Try(() => slot.Sub.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip));   // cap-wrap-v1: never cut with ellipsis
                    if (_wrap) Try(() => slot.Sub.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal));
                    Try(() => slot.Sub.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold));
                }
                SetIpDisplay(slot.TopBand, !_weblookOn);
                slot.TopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, 0.42f));
                SetIpDisplay(slot.CapBadge, !hasImg);
                if (!hasImg)
                {
                    slot.CapBadge.style.backgroundColor = new StyleColor(new Color(look.Accent.r, look.Accent.g, look.Accent.b, look.Light ? 0.14f : 0.18f));
                    slot.CapBadge.style.borderTopColor = slot.CapBadge.style.borderBottomColor = slot.CapBadge.style.borderLeftColor = slot.CapBadge.style.borderRightColor = new StyleColor(new Color(look.Accent.r, look.Accent.g, look.Accent.b, 0.55f));
                    slot.CapBadgeLbl.style.color = new StyleColor(look.Accent);
                    SetIpText(slot.CapBadgeLbl, ref slot.BadgeCache, title.Length > 0 ? title : "비서");
                }
            }
            else if (slot.IsCapStyle)
            {
                slot.IsCapStyle = false;
                Round(slot.Card, _weblookOn ? 3f : 6f); Pad(slot.Card, _weblookOn ? 10f : 12f, _ipBuiltThin ? 6f : 8f);
                slot.ImgEl.style.width = slot.ImgEl.style.height = new StyleLength(_ipBuiltThin ? 36f : 32f); Round(slot.ImgEl, 4f);
                slot.Title.style.fontSize = new StyleLength(_ipBuiltThin ? tagFs : Mathf.Max(16.5f, minFs));
                slot.Sub.style.fontSize = new StyleLength(tagFs); slot.Sub.style.marginTop = new StyleLength(1f);
                Try(() => slot.Sub.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));
                if (_wrap) Try(() => slot.Sub.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap));
                ApplyPushSlotFrame(slot.Card, slot.Sub);
                Try(() => slot.Sub.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Normal));
                SetIpDisplay(slot.TopBand, false); SetIpDisplay(slot.CapBadge, false);
                if (slot.LastAlpha != 1f) { slot.LastAlpha = 1f; slot.Card.style.opacity = new StyleFloat(1f); }
            }
        }

        private void AnimatePushCaption(DateTime now)
        {
            var slot = _ipSlots[5];
            if (slot == null || !slot.Visible || slot.Kind != "caption") return;
            double inAge = (now - slot.ShownAt).TotalSeconds;
            double rem = slot.Keep ? 99.0 : (slot.ExpiresAt - now).TotalSeconds;
            float a = inAge < IpCapFadeSec ? (float)(inAge / IpCapFadeSec) : rem < IpCapFadeSec ? (float)(rem / IpCapFadeSec) : 1f;
            float q = a >= 1f ? 1f : Mathf.Round(Mathf.Clamp01(a) * 20f) / 20f;
            if (q != slot.LastAlpha) { slot.LastAlpha = q; slot.Card.style.opacity = new StyleFloat(q); }
        }

        private bool AnyPushSlotVisible() { for (int i = 0; i < IpSlotCount; i++) if (_ipSlots[i] != null && _ipSlots[i].Visible) return true; return false; }
        private void ClearAllPushSlots() { for (int i = 0; i < IpSlotCount; i++) if (_ipSlots[i] != null) ClearPushSlot(_ipSlots[i]); }
        private void SetAllPushSlotsDisplay(bool show) { for (int i = 0; i < IpSlotCount; i++) if (_ipSlots[i] != null && _ipSlots[i].Id != null) SetPushSlotDisplay(_ipSlots[i], show); }
        private void ClearPushSlot(IpSlot slot) { slot.Id = slot.Kind = null; slot.Keep = false; SetPushSlotDisplay(slot, false); }

        private void SetPushSlotDisplay(IpSlot slot, bool show) { if (slot.Holder == null || slot.Visible == show) return; slot.Visible = show; if (!show) for (int i = 0; i < IpSlotCount; i++) if (ReferenceEquals(_ipSlots[i], slot)) _mvPush[i].ClearHot(); slot.Holder.style.display = new StyleEnum<DisplayStyle>(show ? DisplayStyle.Flex : DisplayStyle.None); }
        private static void SetIpDisplay(VisualElement el, bool show) { if (el == null) return; var want = show ? DisplayStyle.Flex : DisplayStyle.None; if (el.style.display != want) el.style.display = new StyleEnum<DisplayStyle>(want); }

        private void SetIpText(Label label, ref string cache, string value) { value ??= ""; if (value == cache) return; cache = value; label.text = NoEmoji(PlainPushText(value)); _ipUpdates++; }
        private static readonly System.Text.RegularExpressions.Regex PushTagRe = new("<[^>]{0,200}>", System.Text.RegularExpressions.RegexOptions.Compiled);
        private static string PlainPushText(string v)
        {
            if (v.IndexOf('<') < 0 && v.IndexOf('&') < 0) return v;
            v = PushTagRe.Replace(v, " ");
            v = v.Replace("&nbsp;", " ").Replace("&lt;", "<").Replace("&gt;", ">").Replace("&quot;", "\"").Replace("&#39;", "'").Replace("&amp;", "&");
            return System.Text.RegularExpressions.Regex.Replace(v, "\\s{2,}", " ").Trim();
        }

        private void HideInFmPush(string why)
        {
            bool had = _ipObject != null;
            try { if (_ipObject != null) UnityEngine.Object.Destroy(_ipObject); } catch (Exception) { }
            try { if (_ipSettings != null) UnityEngine.Object.Destroy(_ipSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM push (lab): removed (" + why + ").");
            for (int i = 0; i < _ipOwnedTextures.Count; i++) { try { if (_ipOwnedTextures[i] != null) UnityEngine.Object.Destroy(_ipOwnedTextures[i]); } catch (Exception) { } }
            _ipOwnedTextures.Clear(); _ipFaces.Clear(); _ipFacePending = null; _noteCycleAt = _ipNoteShownAt = _ipNoteFadeAt = DateTime.MinValue;
            if ((why == "off" || why == "shutdown" || why == "panel off" || why == "error") && _ipAsstTex != null) {
                try { UnityEngine.Object.Destroy(_ipAsstTex); } catch (Exception) { } _ipAsstTex = null; _ipAsstId = null; }
            _ipObject = null; _ipSettings = null;
            for (int i = 0; i < IpSlotCount; i++) { _mvPush[i].Detach(); _ipSlots[i] = null; }
        }

        private void LogInFmPushMinute(DateTime now)
        {
            if (_ipLogAt == DateTime.MinValue) { _ipLogAt = now; return; }
            if ((now - _ipLogAt).TotalSeconds < 60) return;
            if (_ipFrames > 0)
            {
                double f = Stopwatch.Frequency;
                string tail = $"frames {_ipFrames}, shown {_ipShownFrames}, text updates {_ipUpdates}, our work avg {_ipTicks * 1e6 / f / _ipFrames:0.0} µs/frame, worst {_ipTicksMax * 1000.0 / f:0.00} ms, build {(_ipCreateMs < 0 ? "-" : _ipCreateMs.ToString("0.0"))} ms.";
                if (_pushOn) Plugin.L.LogInfo("In-FM push (lab) last minute: " + tail);
                if (_mcardOn) Plugin.L.LogInfo("In-FM mcard (lab) last minute: " + tail);
                if (_noticeOn) Plugin.L.LogInfo("In-FM notice (lab) last minute: " + tail);
                if (_capOn) Plugin.L.LogInfo("In-FM cap (lab) last minute: " + tail);
                if (_noteOn) Plugin.L.LogInfo("In-FM note (lab) last minute: " + tail);
            }
            if (_capOn && _ipFrames > 0)
                Plugin.L.LogInfo($"In-FM capface (lab) last minute: hasFace {_ipAsstTex != null}, uploads {_ipCapFaceUploads}, our work avg {_ipCapFaceTicks * 1e6 / Stopwatch.Frequency / _ipFrames:0.0} µs/frame.");
            _ipLogAt = now; _ipTicks = _ipTicksMax = _ipFrames = _ipUpdates = _ipShownFrames = _ipCapFaceTicks = _ipCapFaceUploads = 0;
        }
    }
}
