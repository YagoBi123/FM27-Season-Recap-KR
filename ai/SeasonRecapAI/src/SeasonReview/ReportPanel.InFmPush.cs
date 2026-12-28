using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// Main-thread renderer for POST /api/infm/push. The bottom centre slot has a single
    /// subtitle layout. Urgency only controls the existing delivery window and transitions.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const int IpSlotCount = 5, IpMaxLines = 6, IpMaxRows = 6;
        private static readonly string[] IpPlaceIds = { "tc", "tr", "bl", "br", "c" };


        private static float IpPx(float px1080) => px1080 / InFmTextK();
        private static float IpFs(float px1080, bool is720, float minFs) =>
            is720 ? Mathf.Max(px1080 / InFmTextK(), minFs) : (px1080 / InFmTextK());

        private sealed class IpSlot
        {
            public Color WornClub;
            public readonly string[] LineTones = new string[IpMaxLines];
            public Action Close;
            public int Index, PushFields;
            public VisualElement Credit;
            public Action<float, float> Reflow;
            public PushShape Shape;
            public float FrameW, FrameH;
            public bool HasShape, Folded, CompactNotice, NoticeDirty, NoticeOurs;
            public string NoticeSkin;
            public BoardArt.Line1 Line; public LineView LineView; public bool LineOn; public float LineWide, LineHigh;   // line-v1
            public VisualElement Holder, Card, HeadRow, TagPill, BodyRow, ImgEl, LinesWrap, RowsWrap;
            public Label Title, Sub, TagLbl, FoldLbl;
            public readonly Label[] Lines = new Label[IpMaxLines];
            public readonly VisualElement[] TableRows = new VisualElement[IpMaxRows];
            public readonly Label[,] Cells = new Label[IpMaxRows, 3];
            public string Id, Kind, TagCache, TitleCache, SubCache, ImgCache, BadgeCache;
            public readonly string[] LineCache = new string[IpMaxLines];
            public readonly string[,] CellCache = new string[IpMaxRows, 3];
            public bool Keep, Visible; public DateTime ExpiresAt, ShownAt; public float LastAlpha = 1f;
        }

        private GameObject _ipObject;
        private VisualElement _ipRoot;
        // One coalesced snapshot per position. JSON documents expire before the next queue turn.
        private readonly (string Id, DateTime Received, JsonElement Item)[] _ipPending =
            new (string, DateTime, JsonElement)[IpSlotCount];
        private int _ipWanted;
        private bool _ipWarm, _ipDeferNoticeLook;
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
        private string _ipAsstId, _ipAsstPendingId, _ipAsstImageKey;
        private Texture2D _ipAsstTex; private ArtworkPixels _ipAsstPix;   // the pixels go into the painted 비서 picture
        private long _ipCapFaceTicks, _ipCapFaceUploads;
        private bool _pushOn, _mcardOn, _noticeOn, _capOn, _ipBroken, _ipBuiltThin, _ipBuilt720;
        private bool _hasSwitchDelay;
        private int _switchDelay;
        private long _ipSkipThrough = -1;
        private long _ipSeenSeq, _ipTicks, _ipTicksMax, _ipFrames, _ipUpdates, _ipShownFrames;
        private DateTime _ipNextLook = DateTime.MinValue, _ipLogAt = DateTime.MinValue;
        private double _ipCreateMs = -1;
        private static float PushCardW => Mathf.Max(IpPx(330f), (12f / PpPanelScale()) * 24f);
        private static float PushCardH => Mathf.Max(IpPx(160f), (12f / PpPanelScale()) * 11.5f);

        private bool IsInFmPushChannelOn() => _pushOn || _mcardOn || _noticeOn || _capOn || _boardOn || _partsOn || _styleFeed;

        // Info-only stories also borrow the push decoder, without a notification
        // document. Player textures and queued uploads belong to one fixture.
        private bool HasFixturePushState => _ipObject != null || _ipSteps != null || _ipWanted != 0 ||
            _ipPendingAny || _ipOwnedTextures.Count != 0 || _ipFaceTask != null;
        private bool HasPushState => HasFixturePushState || _ipAsstTex != null || _ipAsstTask != null;

        private void TickInFmPush()
        {
            if (_ipBroken) return;
            if (!IsInFmPushChannelOn())
            {
                if (HasPushState) HideInFmPush("off");
                return;
            }

            var now = DateTime.UtcNow;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _ipFrames++;
                if (_effectClearCaptions) { ClearInfoCaption(); _effectClearCaptions = false; }
                if (((_moveOn || _uiThin) && !_moveBroken) && _ipObject != null) {
                    if (_ipClosedMatch != (OverlayMatchKey ?? ""))
                    {
                        _ipClosedMatch = OverlayMatchKey ?? "";
                        _ipClosedKinds.Clear();
                    }
                    for (int i = 0; i < IpSlotCount; i++)
                        if (_ipSlots[i] is { } sl) _mvPush[i].Tick(this, _ipClosedMatch, sl.Visible, sl.Close);
                }
                // Builds have their own turn. Expiry animations and pointer handling still run every frame.
                if (now >= _ipNextLook && TryInFmWork(InFmWork.Push))
                {
                    _ipNextLook = now.AddMilliseconds(250);
                    LookInFmPush(now);
                }
                if (_ipWanted != 0 || _ipSteps != null)
                    EnqueueBuild("push", _ipBuildAction ??= BuildInFmPush, true);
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
            using (TimeHitch("push", "faces")) { PumpPushFaceUpload(); PumpAssistantFaceUpload(); }
            InFmPushStore.CapFace = _ipAsstTex != null ? _ipAsstId ?? "" : "";
            if (InFmPushStore.TryTakeParsed(ref _ipSeenSeq, out string raw, out var parsed))
            {
                // Pending items clone their element before the document expires.
                using (TimeHitch("push", "message")) using (parsed) ParseInFmPushBody(now, raw, parsed);
            }
            if (!_ipWarm && (_pushOn || _mcardOn || _noticeOn) && LiveMatch.CardNow.HasValue)
            {
                // In the menu only an actual notification can request its own slot.
                // The match warms all positions once, with the assistant first.
                for (int i = 0; i < IpSlotCount; ++i)
                    if (_ipSlots[i] == null) _ipWanted |= 1 << i;
                _ipWarm = true;
            }

            var lastPush = InFmPushStore.LastPushUtc;
            if (lastPush == DateTime.MinValue || (now - lastPush).TotalSeconds > 10.0 && !AnyPushHeld())
            {
                if (_ipPendingAny) { Array.Clear(_ipPending); _ipPendingAny = false; }
                ClearAllPushSlots(); return;
            }
            if (_ipPendingAny) BindPendingPush();
            if (_ipDeferNoticeLook && !R3KickHold()) RefreshPushLook(true, false);
            if (_open) { SetAllPushSlotsDisplay(false); return; }

            for (int s = 0; s < IpSlotCount; s++)
            {
                var slot = _ipSlots[s];
                if (slot == null || slot.Id == null) continue;
                if (!slot.Keep && now >= slot.ExpiresAt)
                {
                    ClearPushSlot(slot); continue;
                }
                bool mvPushOn = (_moveOn || _uiThin) && !_moveBroken;
                if (mvPushOn && (_mvPush[s].IsClosed(_ipClosedMatch) || (!string.IsNullOrEmpty(slot.Kind) && _ipClosedKinds.Contains(slot.Kind)))) { ClearPushSlot(slot); continue; }
                if (!StepPushLine(slot, now)) continue;
                SetPushSlotDisplay(slot, true);
            }
            // pp-side-v1 (PC 12-14): the 'tr' card (match card) moves beside the player board instead of over its header
            var tr = _ipSlots[1];
            if (tr?.Holder != null && tr.Id != null && !(((_moveOn || _uiThin) && !_moveBroken) && _mvPush[1].HasCustomPos))
            {
                float r = RightBesidePp(24f, tr.FrameW > 0 ? tr.FrameW : PushCardW);
                if (Math.Abs(r - _ipTrRight) > 0.5f) { _ipTrRight = r; tr.Holder.style.right = new StyleLength(r); }
            }
        }
        private float _ipTrRight = 24f;
        private bool _ipPendingAny;

        private void BindPendingPush()
        {
            _ipPendingAny = false;
            for (int i = 0; i < IpSlotCount; i++)
            {
                var pending = _ipPending[i];
                if (pending.Id == null) continue;
                if (_ipSlots[i] == null || (InFmStatsHeld && !IndependentNotice(pending.Item)))
                { _ipPendingAny = true; continue; }
                _ipPending[i] = default;
                try { BindPushSlot(pending.Received, _ipSlots[i], pending.Id, pending.Item, JsonStr(pending.Item, "kind")); }
                catch (Exception e) { Plugin.L.LogWarning("In-FM push (lab): dropped delayed item: " + e.Message); }
            }
        }

        private static bool IsGoalPin(JsonElement item) =>
            item.TryGetProperty("goalPin", out var tag) && tag.ValueKind == JsonValueKind.True;

        // The transport explicitly separates out-of-match notices (contracts,
        // transfers, etc.) from captions and statistical cards.
        private static bool IndependentNotice(JsonElement item) =>
            !IsGoalPin(item) && string.Equals(JsonStr(item, "kind"), "notice", StringComparison.OrdinalIgnoreCase);

        // This map is touched on receipt only. A retry or a pending-slot replacement
        // must not restart a player's card, including after the slot was cleared.
        private readonly Dictionary<(int Place, string Style, string Event), (DateTime At, GoalEffectKey Owner)> _noteArrivals = new();
        private long _noteSession = -1;

        // Keep the original event ownership / rollback guard when a story or
        // assistant line moves into the same document as the live stats.
        private bool AdmitInfoItem(JsonElement item, DateTime now)
        {
            if (item.ValueKind != JsonValueKind.Object) return false;
            string id = JsonStr(item, "id"), kind = JsonStr(item, "kind");
            GoalEffectKey owner = default;
            string noteEvent = id == "note" && kind == "note" ? JsonStr(item, "noteEvent") : null;
            if (!string.IsNullOrEmpty(noteEvent))
            {
                var match = LiveMatch.MatchNow;
                if (match == null || JsonStr(item, "noteMatch") != match.date + "|" + match.home + "|" + match.away) return false;
                if (_noteSession != OverlayMatchSerial)
                {
                    _noteSession = OverlayMatchSerial;
                    _noteArrivals.Clear();
                }
                bool goalNote = item.TryGetProperty("noteGoal", out var ng) && ng.ValueKind == JsonValueKind.True;
                var identity = (1, JsonStr(item, "ck"), noteEvent);
                bool seen = _noteArrivals.TryGetValue(identity, out var first);
                if (seen)
                {
                    if ((now - first.At).TotalSeconds >= 12 || first.Owner.HasGoal != goalNote) return false;
                }
                if (goalNote)
                {
                    // Retrying an older story must never attach it to the next scorer.
                    owner = seen ? first.Owner : _goalEffects.Last;
                    if (!owner.HasGoal || owner != _goalEffects.Last || GoalReplay || _goalEffects.Repeated || _goalEffects.Revoked(owner)) return false;
                    var receipt = new GoalEffects.Receipt(true, "note", noteEvent, null, 0, 0);
                    if (_goalEffects.WasRevoked(receipt)) return false;
                    if (!seen) _goalEffects.Remember(receipt);
                }
                if (!seen) _noteArrivals.Add(identity, (now, owner));
            }
            else if (IsGoalPin(item))
            {
                // A legacy goalPin has no generation. Do not re-stamp a
                // retry after cancellation or during a replay.
                owner = _goalEffects.Last;
                if (!owner.HasGoal || GoalReplay || _goalEffects.Repeated) return false;
                string caption = JsonStr(item, "sub");
                var receipt = new GoalEffects.Receipt(true, JsonStr(item, "title"), caption,
                    string.IsNullOrEmpty(caption) ? JsonStr(item, "urgentKey") : null, 0, 0);
                if (_goalEffects.WasRevoked(receipt)) return false;
                _goalEffects.Remember(receipt);
            }
            return true;
        }

        private void ParseInFmPushBody(DateTime now, string raw, JsonDocument parsed)
        {
            if (string.IsNullOrWhiteSpace(raw)) return;
            try
            {
                using var owned = parsed == null ? JsonDocument.Parse(raw) : null;
                var root = (parsed ?? owned).RootElement;
                if (root.ValueKind != JsonValueKind.Object) return;

                // The frame's setting was already sampled before goal and info.
                // A stale heartbeat is not permission to reveal a held score.
                if (FmCaptionOn && root.TryGetProperty("assistant", out var asst) && asst.ValueKind == JsonValueKind.Object)
                    ConsiderAssistantFace(asst);
                bool hasParts = root.TryGetProperty("parts", out var pt) && pt.ValueKind == JsonValueKind.Object;
                var parts = hasParts ? new SkinParts(JsonStr(pt, "scorer"), JsonStr(pt, "pp"), JsonStr(pt, "top"),
                                                      JsonStr(pt, "goal"), JsonStr(pt, "cap"), JsonStr(pt, "other")) : default;
                if (hasParts) _frameWorn = JsonStr(pt, "frame") ?? "";   // singles-v1: the frame of the 비서 picture
                ApplyWornStyles(JsonStr(root, "set"), hasParts, parts);

                // Keep the released cards and their original expiry. Do not clone
                // hidden recommendations, tables or xG fallbacks for a later VAR.
                bool restrict = InFmStatsHeld || _ipSeenSeq <= _ipSkipThrough;
                if (!root.TryGetProperty("items", out var items) || items.ValueKind != JsonValueKind.Array) return;
                if (!restrict && (_boardOn || FmCaptionOn)) BindInfoPush(root, now);
                if (_ipObject == null && !_ipPendingAny && items.GetArrayLength() == 0) return;
                if (_ipObject != null && (_ipBuiltThin != !_moveBroken || _ipBuilt720 != (PpPanelScale() < 0.74f)))
                    HideInFmPush("thin/scale switch");

                for (int i = 0; i < IpSlotCount; i++) _ipSeenInPush[i] = false;
                foreach (var item in items.EnumerateArray())
                {
                    if (item.ValueKind != JsonValueKind.Object || (restrict && !IndependentNotice(item))) continue;
                    string id = JsonStr(item, "id"), kind = JsonStr(item, "kind");
                    if (string.IsNullOrEmpty(id) || kind is not ("notice" or "card")) continue;
                    if (kind == "card" && (!_mcardOn && !_pushOn || !id.StartsWith("mcard-pre-", StringComparison.Ordinal))) continue;
                    if (kind == "notice" && !_noticeOn && !_pushOn) continue;
                    int idx = PlaceIndex(JsonStr(item, "place"));
                    _ipSeenInPush[idx] = true;
                    if (_ipSlots[idx] == null)
                    {
                        _ipWanted |= 1 << idx;
                        _ipPending[idx] = (id, now, item.Clone());
                        _ipPendingAny = true;
                    }
                    else
                    {
                        _ipPending[idx] = default;
                        BindPushSlot(now, _ipSlots[idx], id, item, kind);
                    }
                }
                if (restrict) return; // omissions in a filtered packet cannot revoke released unrelated items
                for (int i = 0; i < IpSlotCount; i++)
                {
                    if (_ipSeenInPush[i]) continue;
                    var pending = _ipPending[i];
                    if (pending.Id != null && !(pending.Item.TryGetProperty("keep", out var keep) && keep.ValueKind == JsonValueKind.True))
                        _ipPending[i] = default;
                    if (_ipSlots[i] is not { Id: not null, Keep: false } slot || PushHeld(i)) continue;
                    ClearPushSlot(slot);
                }
            }
            catch (Exception e)
            {
                try { Plugin.L.LogWarning("In-FM push (lab): dropped malformed JSON (" + e.Message + ")."); } catch (Exception) { }
            }
        }

        private void BindPushSlot(DateTime now, IpSlot slot, string id, JsonElement item, string kind)
        {
            string prevId = slot.Id, prevSub = slot.SubCache;
            slot.Id = id;
            slot.Kind = (kind ?? "card").ToLowerInvariant();
            var look = NoticeLook(slot, prevId == id);
            using var timer = TimeHitch("push", nameof(BindPushSlot));
            slot.Keep = item.TryGetProperty("keep", out var kp) && kp.ValueKind == JsonValueKind.True;
            double ttl = item.TryGetProperty("ttl", out var tp) && tp.ValueKind == JsonValueKind.Number && tp.TryGetDouble(out double tv) && tv > 0 ? tv : (slot.Keep ? 300.0 : 10.0);
            slot.ExpiresAt = now.AddSeconds(Math.Min(600.0, ttl));

            bool ours = !item.TryGetProperty("ours", out var op) || op.ValueKind != JsonValueKind.False;
            string rawTitle = PushString(item, "title", slot.TitleCache) ?? "";
            string sub = PushString(item, "sub", prevSub) ?? "", tag = "", title = rawTitle;
            {
                if (!look.Family || slot.NoticeSkin != look.Id || slot.NoticeOurs != ours || !slot.CompactNotice)
                {
                    Color edge = ours ? PushEdge(look) : look.OpponentEdge;
                    ApplyPushFramePalette(slot, look, edge, false);
                }
                slot.NoticeOurs = ours;

                if (slot.FoldLbl != null) { string ft = tag.Length > 0 ? tag : (title.Length > 0 ? title : "알림"); if (slot.FoldLbl.text != ft) slot.FoldLbl.text = ft; }
                if (slot.CompactNotice && (title != slot.TitleCache || sub != slot.SubCache)) slot.NoticeDirty = true;
                SetIpDisplay(slot.TagPill, tag.Length > 0);
                SetIpText(slot.TagLbl, ref slot.TagCache, tag);
                SetIpDisplay(slot.Title, title.Length > 0);
                SetIpText(slot.Title, ref slot.TitleCache, title);
                SetIpDisplay(slot.Sub, sub.Length > 0);
                SetIpText(slot.Sub, ref slot.SubCache, sub);

                bool hadImage = !string.IsNullOrEmpty(slot.ImgCache);
                BindPushImage(slot, PushString(item, "img", slot.ImgCache));
                bool hasImage = !string.IsNullOrEmpty(slot.ImgCache);
                if (slot.CompactNotice && hadImage != hasImage) slot.NoticeDirty = true;
            }

            bool is720 = _ipBuilt720;
            int maxLines = is720 ? 4 : IpMaxLines;
            int ln = 0;
            if (item.TryGetProperty("lines", out var lines) && lines.ValueKind == JsonValueKind.Array)
            {
                foreach (var le in lines.EnumerateArray())
                {
                    if (ln >= maxLines) break;
                    string txt = le.ValueKind == JsonValueKind.String ? PushString(le, slot.LineCache[ln]) :
                        le.ValueKind == JsonValueKind.Object ? PushString(le, "t", slot.LineCache[ln]) : null;
                    if (string.IsNullOrEmpty(txt)) continue;
                    string tone = le.ValueKind == JsonValueKind.Object ? PushString(le, "s", slot.LineTones[ln]) : null;
                    bool bold = le.ValueKind == JsonValueKind.Object && le.TryGetProperty("b", out var bp) && bp.ValueKind == JsonValueKind.True;
                    var lbl = slot.Lines[ln];
                    slot.LineTones[ln] = tone;
                    lbl.style.color = new StyleColor(ResolveLineColor(look, tone));
                    try { lbl.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>((bold || ln == 0) ? FontStyle.Bold : FontStyle.Normal); } catch (Exception) { }
                    SetIpDisplay(lbl, true);
                    if (slot.CompactNotice && txt != slot.LineCache[ln]) slot.NoticeDirty = true;
                    SetIpText(lbl, ref slot.LineCache[ln], txt);
                    ln++;
                }
            }
            for (int i = ln; i < IpMaxLines; i++) SetIpDisplay(slot.Lines[i], false);
            SetIpDisplay(slot.LinesWrap, ln > 0);

            int maxRows = is720 ? (ln > 0 ? 3 : 4) : IpMaxRows;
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
                        string cell = ce.ValueKind == JsonValueKind.String ? PushString(ce, slot.CellCache[rn, cn]) : ce.ToString();
                        SetIpDisplay(slot.Cells[rn, cn], true);
                        slot.Cells[rn, cn].style.color = new StyleColor(cn == 0 ? look.Dim : cn == 2 ? look.Accent : look.Text);
                        if (slot.CompactNotice && cell != slot.CellCache[rn, cn]) slot.NoticeDirty = true;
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
            bool pFold = ((_moveOn || _uiThin) && !_moveBroken) && _mvPush[slot.Index].Folded;
            SetIpDisplay(slot.HeadRow, !_ipBuiltThin || !pFold);
            SetIpDisplay(slot.RowsWrap, !pFold && rn > 0); SetIpDisplay(slot.BodyRow, !pFold && (ln > 0 || slot.ImgEl.style.display == DisplayStyle.Flex));
            BoardArt.Picture badge = default; string club = "";
            if (slot.Kind == "card" && LiveMatch.MatchNow is { } match) { bool ready = LineBadges(out var hb, out var ab); badge = !ready ? default : match.mineHome ? ab : hb; club = NoEmoji(ShortClub(match.mineHome ? match.away : match.home)); }
            var line = LineOf(item, slot.Kind, badge, club);
            if (line?.Stamp != slot.Line?.Stamp) slot.Line = line;
            SetPushShape(slot, new PushShape(ln, rn), pFold);
        }

        private void BindPushImage(IpSlot slot, string spec)
        {
            spec ??= "none";
            if (spec == "none" || spec.Length == 0) { SetIpDisplay(slot.ImgEl, false); slot.ImgCache = null; return; }
            if (spec.Equals("face:assistant", StringComparison.OrdinalIgnoreCase))
            {
                if (_ipAsstTex != null)
                {
                    string key = _ipAsstImageKey;
                    if (slot.ImgCache != key)
                    {
                        slot.ImgCache = key;
                        SetPicture(slot.ImgEl, _ipAsstTex);
                    }
                    SetIpDisplay(slot.ImgEl, true);
                    return;
                }
                SetIpDisplay(slot.ImgEl, false); slot.ImgCache = null; return;
            }
            // Other slots can already be using the single decode worker. Retry a deferred
            // portrait on the next push instead of permanently caching an empty image.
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
            else if (art != null && spec.StartsWith("face:", StringComparison.OrdinalIgnoreCase) && uint.TryParse(spec.AsSpan(5).Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out uint pid))
                img = art.Face(pid);

            if (img != null && !ReferenceEquals(img, art?.Kit) && _textures.TryGetValue(img, out var tex) && tex != null) { SetPicture(slot.ImgEl, tex); SetIpDisplay(slot.ImgEl, true); return; }
            if (spec.StartsWith("face:", StringComparison.OrdinalIgnoreCase) && LiveHub.FaceByName(spec.Substring(5).Trim()) is { } fimg)
            {
                if (_ipFaces.TryGetValue(fimg, out var ftex) && ftex != null) { SetPicture(slot.ImgEl, ftex); SetIpDisplay(slot.ImgEl, true); return; }
                if (_ipFaceTask != null && !ReferenceEquals(_ipFacePending, fimg))
                    slot.ImgCache = null;
                if (_ipFaceTask == null && !ReferenceEquals(_ipFacePending, fimg) && TryPreparePushDecoder())
                {
                    _ipFacePending = fimg;
                    _ipFaceTask = DecodePushFace(spec, fimg);
                }
            }
            SetIpDisplay(slot.ImgEl, false);
        }

        private static Task<(string, ArtworkImage, ArtworkPixels, Exception)> DecodePushFace(string spec, ArtworkImage image)
        {
            return Task.Run(() =>
            {
                try
                {
                    using (DiskWrites.Forbid(PanelRead.Reason))
                    {
                        if (image.Bytes == null) throw new System.IO.InvalidDataException("Face bytes unavailable.");
                        return (spec, image, ArtworkPixels.Decode(image, 128), (Exception)null);
                    }
                }
                catch (Exception e) { return (spec, image, null, e.GetBaseException()); }
            });
        }

        // Call only from the UI consumer, before scheduling image work (same as PP and scorer).
        private static bool TryPreparePushDecoder()
        {
            try { Plugin.LoadArtworkDecoder(); return true; }
            catch (Exception) { return false; }
        }

        private void ConsiderAssistantFace(JsonElement assistant)
        {
            // Do not materialise a repeated base64 image (up to 64 KiB) on every heartbeat.
            if (_ipAsstTask != null || !assistant.TryGetProperty("id", out var id) || id.ValueKind != JsonValueKind.String ||
                (_ipAsstId != null && id.ValueEquals(_ipAsstId)) ||
                (_ipAsstPendingId != null && id.ValueEquals(_ipAsstPendingId))) return;
            QueueAssistantFaceDecode(id.GetString(), JsonStr(assistant, "img"));
        }

        private void QueueAssistantFaceDecode(string id, string dataUrl)
        {
            if (string.IsNullOrWhiteSpace(id) || string.IsNullOrWhiteSpace(dataUrl) || dataUrl.Length > 65536) return;
            if (id == _ipAsstId || id == _ipAsstPendingId || _ipAsstTask != null) return;
            int comma = dataUrl.IndexOf(',');
            if (comma <= 0 || comma >= dataUrl.Length - 4 || dataUrl.IndexOf("base64", 0, comma, StringComparison.OrdinalIgnoreCase) < 0) return;
            _ipAsstLastId = id; _ipAsstLastUrl = dataUrl;
            if (!TryPreparePushDecoder()) return; // keep the normal retry path, no pending task
            _ipAsstPendingId = id;
            _ipAsstTask = DecodeAssistantFace(id, dataUrl.Substring(comma + 1));
        }

        private static Task<(string, ArtworkImage, ArtworkPixels, Exception)> DecodeAssistantFace(string id, string b64)
        {
            return Task.Run(() =>
            {
                try
                {
                    using (DiskWrites.Forbid(PanelRead.Reason))
                    {
                        byte[] bytes = Convert.FromBase64String(b64);
                        var aimg = new ArtworkImage("image/jpeg", new Lazy<byte[]>(() => bytes));
                        _ = aimg.Bytes;
                        return (id, aimg, ArtworkPixels.Decode(aimg, 192), (Exception)null);
                    }
                }
                catch (Exception e) { return (id, (ArtworkImage)null, (ArtworkPixels)null, e.GetBaseException()); }
            });
        }

        private string _ipAsstLastId, _ipAsstLastUrl;
        private DateTime _ipAsstRetryAt = DateTime.MinValue;
        private void PumpAssistantFaceUpload()
        {
            if (_ipAsstTex == null && _ipAsstTask == null && FmCaptionOn && _ipAsstLastUrl != null && DateTime.UtcNow >= _ipAsstRetryAt)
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
            _ipAsstTex = tex; _ipAsstPix = pix; _ipAsstId = id; _ipAsstImageKey = "face:assistant:" + id; _ipCapFaceUploads++;
            try { Plugin.L.LogInfo("[cap-face] picture ready " + pix?.Width + "x" + pix?.Height + (LiveMatch.LiveNow ? " in a match" : " before a match")); } catch (Exception) { }
            _ipCapFaceTicks += Stopwatch.GetTimestamp() - t0;
        }

        private void PumpPushFaceUpload()
        {
            if (_ipFaceTask == null || !_ipFaceTask.IsCompleted) return;
            var t = _ipFaceTask; _ipFaceTask = null; _ipFacePending = null; if (t.IsFaulted || t.IsCanceled) return;
            var (sp, fimg, pix, err) = t.GetAwaiter().GetResult(); var tex = UploadPicture(fimg, pix, err); if (tex == null) return;
            _ipOwnedTextures.Add(tex); _ipFaces[fimg] = tex;
            for (int i = 0; i < IpSlotCount; i++)
            {
                if (_ipSlots[i] is not { } sl || !string.Equals(sl.ImgCache, sp, StringComparison.OrdinalIgnoreCase)) continue;
                {
                    SetPicture(sl.ImgEl, tex);
                    SetIpDisplay(sl.ImgEl, true);
                    SetIpDisplay(sl.BodyRow, true);
                }
            }
        }

        private static bool SamePushClub(Color a, Color b) => a.r == b.r && a.g == b.g && a.b == b.b;

        // GPT-97. Main-thread style changes patch the already-published slot, preserving
        // its close state, position, photo, urgency window and elapsed TTL. An unfinished
        // warm-up slot gets the latest colors on its first BindPushSlot.
        private void RefreshPushLook(bool topChanged, bool capChanged)
        {
            if (topChanged) _ipDeferNoticeLook = false;
            for (int i = 0; i < IpSlotCount; i++)
            {
                var slot = _ipSlots[i];
                if (slot?.Id == null) continue;
                if (!topChanged) continue;
                var look = PushLook(FamilyLook("top"));
                {
                    bool compact = slot.CompactNotice;
                    var edge = slot.NoticeOurs ? PushEdge(look) : look.OpponentEdge;
                    ApplyPushFramePalette(slot, look, edge, false);
                    if (slot.HasShape && compact != slot.CompactNotice)
                        SetPushShape(slot, slot.Shape, slot.Folded);
                }
                for (int j = 0; j < IpMaxLines; j++)
                    slot.Lines[j].style.color = new StyleColor(ResolveLineColor(look, slot.LineTones[j]));
                for (int r = 0; r < IpMaxRows; r++)
                {
                    slot.TableRows[r].style.borderBottomColor = new StyleColor(look.Divider);
                    slot.Cells[r, 0].style.color = new StyleColor(look.Dim);
                    slot.Cells[r, 1].style.color = new StyleColor(look.Text);
                    slot.Cells[r, 2].style.color = new StyleColor(look.Accent);
                }
            }
        }

        private static InFmLook PushLook(InFmLook look) => look.Id == "muk" ? Set51.Standard : look;

        private InFmLook NoticeLook(IpSlot slot, bool sameItem)
        {
            // A cold notice can still arrive through the existing independent-notice
            // path at kick-off. Keep its TTL and hand the new layout to a later poll.
            if ((!sameItem || slot.NoticeSkin == null) && R3KickHold() && PieceStock("top"))
            {
                _ipDeferNoticeLook = true;
                return Set51.Standard;
            }
            return PushLook(FamilyLook("top"));
        }

        private Color PushEdge(InFmLook look) =>
            look.Family ? look.Accent : look.Id == "muk" ? Set51.Edge : Set51.Club(look.ResolveClubEdge(TryGetOurClubColor()));

        private void ApplyPushFramePalette(IpSlot slot, InFmLook look, Color edge, bool note)
        {
            bool stock = look.Id == "muk";
            var card = slot.Card;
            bool compact = look.Family && !note;
            if (slot.CompactNotice != compact && _ipBuiltThin && _wrap)
            {
                var wrap = new StyleEnum<WhiteSpace>(compact ? WhiteSpace.NoWrap : WhiteSpace.Normal);
                for (int i = 0; i < IpMaxLines; ++i) slot.Lines[i].style.whiteSpace = wrap;
            }
            slot.CompactNotice = compact;
            slot.NoticeSkin = look.Family ? look.Id : null;
            if (look.Family) ApplyCompactFrame(card, look, IpPx(1f));
            else
            {
                Set51.Frame(card, edge, IpPx(1f));
                if (!stock) card.style.borderRightColor = card.style.borderBottomColor = card.style.borderLeftColor = new StyleColor(look.Border);
            }
            card.style.backgroundColor = new StyleColor(look.Bg);
            slot.ImgEl.style.backgroundColor = new StyleColor(look.Cell);
            Color head = look.Id == "g" ? look.Head : compact ? Color.clear : stock ? Set51.Head : look.Head;
            slot.Credit.style.backgroundColor = new StyleColor(head);
            if (!compact) slot.Credit.style.borderLeftWidth = 0f;
            slot.Credit.style.borderLeftColor = new StyleColor(edge);
            slot.HeadRow.style.borderBottomColor = new StyleColor(look.Divider);
            slot.HeadRow.style.backgroundColor = new StyleColor(note ? Color.clear : head);
            slot.TagPill.style.backgroundColor = new StyleColor(look.Accent);
            slot.TagLbl.style.color = new StyleColor(stock ? Set51.Ink : RelLum(look.Accent) >= .179f ? Color.black : Color.white);
            slot.Title.style.color = new StyleColor(compact ? look.Accent : look.Family ? look.HeadText
                : slot.Kind == "notice" && !note ? look.Accent : look.Text);
            slot.Sub.style.backgroundColor = new StyleColor(compact ? look.Id == "g" ? edge : look.Accent : Color.clear);
            slot.Sub.style.color = new StyleColor(compact ? look.OnAccent : look.Family ? look.HeadAccent : stock ? Set51.Mint : look.Dim);
            if (slot.FoldLbl != null) slot.FoldLbl.style.color = new StyleColor(look.Text);
            {
                for (int row = 0; row < IpMaxRows; row++)
                {
                    var bg = row % 2 != 0 ? Color.clear : stock ? Set51.Sub : look.Cell;
                    slot.TableRows[row].style.backgroundColor = new StyleColor(bg);
                    slot.TableRows[row].style.borderBottomColor = new StyleColor(look.Divider);
                }
            }
            if (slot.LineOn && !slot.Folded) BareFrame(card);
        }

        private static Color ResolveLineColor(InFmLook look, string tone) =>
            string.Equals(tone, "accent", StringComparison.OrdinalIgnoreCase) ? look.Accent
            : string.Equals(tone, "dim", StringComparison.OrdinalIgnoreCase) ? look.Dim
            : string.Equals(tone, "bad", StringComparison.OrdinalIgnoreCase) ? look.CancelEdge
            : string.Equals(tone, "good", StringComparison.OrdinalIgnoreCase)
                ? look.Id == "muk" ? Set51.Mint : (look.Light ? new Color(0.11f, 0.48f, 0.27f, 1f) : new Color(0.32f, 0.86f, 0.54f, 1f))
            : look.Text;

        private static int PlaceIndex(string place)
        {
            for (int i = 0; !string.IsNullOrEmpty(place) && i < IpPlaceIds.Length; i++) if (place.Equals(IpPlaceIds[i], StringComparison.OrdinalIgnoreCase)) return i;
            return 0;
        }
        private static string JsonStr(JsonElement obj, string prop) => obj.TryGetProperty(prop, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;

        private static string PushString(JsonElement value, string previous) =>
            previous != null && value.ValueEquals(previous) ? previous : value.GetString();

        private static string PushString(JsonElement obj, string prop, string previous) =>
            obj.TryGetProperty(prop, out var value) && value.ValueKind == JsonValueKind.String ? PushString(value, previous) : null;

        private IEnumerator<(string Piece, string Op)> _ipSteps;
        private Action _ipBuildAction;

        private void BuildInFmPush()
        {
            try
            {
                if (_ipObject == null && !PrepareInFmDocument("push")) return;
                if (_ipSteps == null)
                {
                    _ipCreateMs = 0d;
                    _ipSteps = BuildInFmPushSteps().GetEnumerator();
                }
                if (BuildSlice(ref _ipSteps, "push", nameof(BuildInFmPush), ref _ipCreateMs))
                    Plugin.L.LogInfo($"In-FM push (lab): built hidden in {_ipCreateMs:0.0} ms across queue turns.");
            }
            catch (Exception e)
            {
                if (_kickRunning) throw;
                _ipBroken = true;
                HideInFmPush("error");
                Plugin.L.LogWarning("In-FM push (lab) switched off after a build error: " + e.Message);
            }
        }

        private IEnumerable<(string Piece, string Op)> BuildInFmPushSteps()
        {
            if (_ipObject == null)
            {
                var (host, docRoot, _) = CreateDocument(OwnName + "InFmPush", 2.6f, out var own);
                _ipObject = host; _ipSettings = own; _ipRoot = docRoot;
                _ipTrRight = 24f;
                _ipBuiltThin = !_moveBroken;
                _ipBuilt720 = PpPanelScale() < 0.74f;
                yield return ("push", "CreateDocument");
            }
            var look = _igLook;
            bool thin = _ipBuiltThin;
            bool is720 = _ipBuilt720;
            float minFs = 12f / PpPanelScale(), tagFs = Mathf.Max(15f, minFs), bodyFs = Mathf.Max(16.5f, minFs), valFs = Mathf.Max(17.5f, minFs + 0.5f), leadFs = Mathf.Max(20f, minFs + 2f);
            float cardW = PushCardW, cardH = PushCardH, thinRight = ThinBtnClearRight();

            while (_ipWanted != 0)
            {
                int s = 0;
                while ((_ipWanted & (1 << s)) == 0) s++;
                string place = IpPlaceIds[s];
                var slot = new IpSlot { Index = s };
                var holder = slot.Holder = new VisualElement { pickingMode = PickingMode.Ignore };
                holder.style.position = new StyleEnum<Position>(Position.Absolute);
                holder.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                if (place == "tr") { holder.style.right = new StyleLength(24f); holder.style.top = new StyleLength(148f); holder.style.alignItems = new StyleEnum<Align>(Align.FlexEnd); }
                else if (place == "bl") { holder.style.left = new StyleLength(24f); holder.style.bottom = new StyleLength(110f); holder.style.alignItems = new StyleEnum<Align>(Align.FlexStart); }
                else if (place == "br") { holder.style.right = new StyleLength(24f); holder.style.bottom = new StyleLength(110f); holder.style.alignItems = new StyleEnum<Align>(Align.FlexEnd); }
                else if (place == "c") { holder.style.left = holder.style.right = new StyleLength(0f); holder.style.top = new StyleLength(230f); holder.style.alignItems = new StyleEnum<Align>(Align.Center); }
                else { holder.style.left = holder.style.right = new StyleLength(0f); holder.style.top = new StyleLength(112f); holder.style.alignItems = new StyleEnum<Align>(Align.Center); }

                var card = slot.Card = new VisualElement { pickingMode = PickingMode.Ignore };
                card.style.width = card.style.minWidth = card.style.maxWidth = new StyleLength(cardW); card.style.height = new StyleLength(cardH); if (_clip) card.style.overflow = _hidden;
                card.style.backgroundColor = new StyleColor(look.Bg);
                card.style.borderTopWidth = card.style.borderRightWidth = card.style.borderBottomWidth = new StyleFloat(1f);
                card.style.borderTopColor = card.style.borderRightColor = card.style.borderBottomColor = new StyleColor(look.Border);
                card.style.borderLeftWidth = new StyleFloat(_weblookOn ? 4f : 5f); card.style.borderLeftColor = new StyleColor(look.ClubEdge);
                Round(card, _weblookOn ? 3f : 6f); Pad(card, _weblookOn ? 10f : 12f, thin ? 6f : (_weblookOn ? 7f : 8f));

                yield return ("push", "BuildFrame");
                {
                    var head = slot.HeadRow = new VisualElement { pickingMode = PickingMode.Ignore }; head.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); head.style.alignItems = new StyleEnum<Align>(Align.Center); head.style.borderBottomColor = new StyleColor(look.Divider);
                    slot.TagPill = new VisualElement { pickingMode = PickingMode.Ignore }; slot.TagPill.style.marginRight = new StyleLength(thin ? 5f : 7f); slot.TagPill.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); Round(slot.TagPill, _weblookOn ? 2.5f : 3.5f); Pad(slot.TagPill, thin ? 0f : 6f, thin ? 0f : 1f);
                    slot.TagPill.Add(slot.TagLbl = GoalLabel("", tagFs, thin ? look.Dim : new Color(0.07f, 0.08f, 0.11f, 1f), bold: true));
                    slot.Title = GoalLabel("", thin ? tagFs : bodyFs, thin ? look.Dim : look.Text, bold: true); slot.Title.style.flexGrow = slot.Title.style.flexShrink = new StyleFloat(1f);
                    slot.Sub = GoalLabel("", tagFs, look.Dim, bold: true); slot.Sub.style.marginLeft = new StyleLength(5f);
                    var credit = slot.Credit = new VisualElement { pickingMode = PickingMode.Ignore };
                    credit.style.flexShrink = 0f;
                    if (_clip) credit.style.overflow = _hidden;
                    credit.Add(slot.TagPill); credit.Add(slot.Title); credit.Add(slot.Sub);
                    head.Add(credit); int si = s;
                    Action<bool> onSlotFold = f => {
                        slot.Folded = f;
                        if (slot.LineOn) DressPushLine(slot);
                        if (slot.HasShape) LayoutPush(slot, slot.FrameW, slot.FrameH);
                        if (thin) SetIpDisplay(slot.HeadRow, !f);
                        {
                            SetIpDisplay(slot.BodyRow, !f && (slot.Shape.Lines > 0 || !string.IsNullOrEmpty(slot.ImgCache)));
                            SetIpDisplay(slot.RowsWrap, !f && slot.Shape.Rows > 0);
                        }
                    };
                    if (thin)
                    {
                        head.style.paddingRight = new StyleLength(thinRight);
                        head.style.minHeight = new StyleLength(Mathf.Max(20f, ThinBtnClearHeight() - 6f));
                        var bar = _mvPush[si].BuildHandleBar(this, holder, card, look, "알림", place == "tr" || place == "br", place == "tc" || place == "c" ? CentreX(cardW) : 24f, place == "c" ? 230f : place == "tr" ? 148f : (place == "bl" || place == "br" ? 820f : 112f), cardW, onSlotFold);
                        if (bar.childCount > 0 && bar.ElementAt(0)?.TryCast<Label>() is { } fl) { slot.FoldLbl = fl; fl.style.fontSize = new StyleLength(tagFs); }
                        card.Add(bar);
                    }
                    else if (_moveOn) _mvPush[si].AttachHeader(this, head, holder, card, look, place == "tr" || place == "br", place == "tc" || place == "c" ? CentreX(cardW) : 24f, place == "c" ? 230f : place == "tr" ? 148f : (place == "bl" || place == "br" ? 820f : 112f), cardW, onSlotFold);
                    card.Add(head);
                    yield return ("push", "BuildHeader");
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
                    yield return ("push", "BuildBody");
                }

                {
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
                        yield return ("push", "BuildTableRow");
                    }
                    card.Add(slot.RowsWrap);
                }
                holder.Add(card);
                // Preserve the original stacking order even if a menu notification built out of order.
                int before = 0;
                for (int i = 0; i < s; i++) if (_ipSlots[i] != null) before++;
                _ipRoot.Insert(before, holder);
                slot.Close = () => ClearPushSlot(slot);
                _ipSlots[s] = slot;
                slot.Reflow = (w, h) => LayoutPush(slot, w, h);
                _ipWanted &= ~(1 << s);
                if (_ipPending[s].Id != null) _ipNextLook = default;
                yield return ("push", "PublishSlot");
            }
        }

        private bool AnyPushSlotVisible() { for (int i = 0; i < IpSlotCount; i++) if (_ipSlots[i] != null && _ipSlots[i].Visible) return true; return false; }
        private void ClearAllPushSlots() { for (int i = 0; i < IpSlotCount; i++) if (_ipSlots[i] != null) ClearPushSlot(_ipSlots[i]); }
        private void SetAllPushSlotsDisplay(bool show) { for (int i = 0; i < IpSlotCount; i++) if (_ipSlots[i] != null && _ipSlots[i].Id != null) SetPushSlotDisplay(_ipSlots[i], show); }
        private void ClearPushSlot(IpSlot slot)
        {
            slot.Id = slot.Kind = null;
            slot.Keep = false;
            SetPushSlotDisplay(slot, false);
        }

        private void SetPushSlotDisplay(IpSlot slot, bool show)
        {
            if (slot.Holder == null) return;
            if (slot.Visible == show) return;
            slot.Visible = show;
            if (!show) for (int i = 0; i < IpSlotCount; i++)
                if (ReferenceEquals(_ipSlots[i], slot)) _mvPush[i].ClearHot();
            SoftShow(slot.Holder, show);
        }
        private static void SetIpDisplay(VisualElement el, bool show) { if (el == null) return; var want = show ? DisplayStyle.Flex : DisplayStyle.None; if (el.style.display != want) el.style.display = new StyleEnum<DisplayStyle>(want); }

        private void SetIpText(Label label, ref string cache, string value) { value ??= ""; if (value == cache) return; cache = value; label.text = NoEmoji(PlainPushText(value)); _ipUpdates++; }
        private void SetIpRichText(Label label, ref string cache, string value) { value ??= ""; if (value == cache) return; cache = value; label.text = NoEmoji(value); _ipUpdates++; }

        private static readonly Regex PushTagRe = new("<[^>]{0,200}>", RegexOptions.Compiled);
        private static string PlainPushText(string v)
        {
            if (v.IndexOf('<') < 0 && v.IndexOf('&') < 0) return v;
            v = PushTagRe.Replace(v, " ");
            v = v.Replace("&nbsp;", " ").Replace("&lt;", "<").Replace("&gt;", ">").Replace("&quot;", "\"").Replace("&#39;", "'").Replace("&amp;", "&");
            return Regex.Replace(v, "\\s{2,}", " ").Trim();
        }

        private void HideInFmPush(string why, bool keepPending = false)
        {
            _ipSteps?.Dispose();
            _ipSteps = null;
            _ipRoot = null;
            _ipWarm = _ipDeferNoticeLook = false;
            _ipWanted = 0;
            if (keepPending && _ipPendingAny)
            {
                // Keep only requested positions and the original timestamps, never extend a TTL.
                for (int i = 0; i < IpSlotCount; ++i)
                    if (_ipPending[i].Id != null) _ipWanted |= 1 << i;
            }
            else { _ipPendingAny = false; Array.Clear(_ipPending); }
            bool had = _ipObject != null;
            try { if (_ipObject != null) UnityEngine.Object.Destroy(_ipObject); } catch (Exception) { }
            try { if (_ipSettings != null) UnityEngine.Object.Destroy(_ipSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM push (lab): removed (" + why + ").");
            for (int i = 0; i < _ipOwnedTextures.Count; i++) { try { if (_ipOwnedTextures[i] != null) UnityEngine.Object.Destroy(_ipOwnedTextures[i]); } catch (Exception) { } }
            // Workers return managed pixels only. Forget the previous decode so
            // a late completion cannot upload into the next fixture or session.
            _ipOwnedTextures.Clear(); _ipFaces.Clear(); _ipFacePending = null; _ipFaceTask = null;
            if (_desk != null)
            {
                _desk.Player.ImgCache = null;
                _desk.StoryRevision = -1;
                _desk.DataChanged = true;
            }
            if (why == "off" || why == "shutdown" || why == "panel off" || why == "error")
            {
                _ipAsstTask = null;
                _ipAsstPendingId = null;
                if (_ipAsstTex != null) { try { UnityEngine.Object.Destroy(_ipAsstTex); } catch (Exception) { } }
                _ipAsstTex = null; _ipAsstPix = null; _ipAsstId = _ipAsstImageKey = null;
            }
            _ipObject = null; _ipSettings = null;
            for (int i = 0; i < IpSlotCount; i++) { _mvPush[i].Detach(); if (_ipSlots[i] is { } gone) FreeLine(ref gone.LineView); _ipSlots[i] = null; }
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
            }
            if (_capOn && _ipFrames > 0)
                Plugin.L.LogInfo($"In-FM capface (lab) last minute: hasFace {_ipAsstTex != null}, uploads {_ipCapFaceUploads}, our work avg {_ipCapFaceTicks * 1e6 / Stopwatch.Frequency / _ipFrames:0.0} µs/frame.");
            _ipLogAt = now; _ipTicks = _ipTicksMax = _ipFrames = _ipUpdates = _ipShownFrames = _ipCapFaceTicks = _ipCapFaceUploads = 0;
        }
    }
}
