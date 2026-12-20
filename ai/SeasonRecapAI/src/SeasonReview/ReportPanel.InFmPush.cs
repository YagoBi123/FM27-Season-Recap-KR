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
        private const int IpSlotCount = 6, IpMaxLines = 6, IpMaxRows = 6;
        private const int IpNoteMaxTiles = 3, IpNoteFormBars = 7, IpNoteMaxBars = 3, IpNoteMaxLinePts = 12;
        private const double IpCapSlideInSec = 0.15, IpCapSlideOutSec = 0.20, IpCapUrgentMaxSec = 6.0;
        private const float IpCapDefaultY = 738f;
        private static readonly string[] IpPlaceIds = { "tc", "tr", "bl", "br", "c", "bc" };

        private static float IpCapSlideDist => IpPx(10f);

        private static float IpPx(float px1080) => px1080 / InFmTextK();
        private static float IpFs(float px1080, bool is720, float minFs) =>
            is720 ? Mathf.Max(px1080 / InFmTextK(), minFs) : (px1080 / InFmTextK());

        private static float CapBandW => IpPx(720f);
        private static float CapBandH => IpPx(76f);
        private readonly record struct CapKey(string Title, string Sub, string Next, string Set,
            bool Folded, bool HasImg, string Face, int Condition);

        private sealed class IpSlot
        {
            public CapKey? AppliedCap;
            public string PpLine;
            public DateTime PpDimAt;
            public bool PpDocked, PpCanStay;

            // The style can change independently of the next POST. Keep values only, never a JsonElement.
            public Color WornClub;
            public bool NbLeadHighlight;
            public string NbLeadPlain, NbAccentTag, NbPaletteId;
            public int NbFormToday = -1;
            public readonly string[] LineTones = new string[IpMaxLines];
            public Action Close;
            public int Index, PushFields;
            public VisualElement Credit;
            public Action<float, float> Reflow;
            public PushShape Shape;
            public float FrameW, FrameH;
            public bool HasShape, Folded, CompactNotice, NoticeDirty, NoticeOurs;
            public string NoticeSkin;
            public VisualElement Holder, Card, HeadRow, TagPill, BodyRow, ImgEl, LinesWrap, RowsWrap;
            public VisualElement GroundWave;
            public bool GroundCaption;
            public VisualElement CapStage, CapBox, CapAvatarWrap, CapNamePill, CapNxRow, CapRing;
            public Image CapNxTri;
            public Label Title, Sub, TagLbl, FoldLbl, CapInitLbl, CapNxLbl;
            public double CapTtlSec = 15.0;
            public float CapLastSlideY, CapWidth, CapHeight;
            public bool CapUrgent, CapClosing, GoalPin, CapFolded, CapAssistant, CapSlide;
            public GoalEffectKey GoalOwner;
            public DateTime CapCloseEndAt;
            public string CapNxCache, CapInitCache, CapUrgentKeyCache, CapPortrait;
            public readonly Label[] Lines = new Label[IpMaxLines];
            public readonly VisualElement[] TableRows = new VisualElement[IpMaxRows];
            public readonly Label[,] Cells = new Label[IpMaxRows, 3];
            public string Id, Kind, TagCache, TitleCache, SubCache, ImgCache, BadgeCache;
            public readonly string[] LineCache = new string[IpMaxLines];
            public readonly string[,] CellCache = new string[IpMaxRows, 3];
            public bool Keep, Visible, IsNoteStyle, IsNoteCardB; public DateTime ExpiresAt, ShownAt; public float LastAlpha = 1f;

            // Card B keeps its own labels, plot samples and TTL while sharing the 560 × 64 story frame.
            public VisualElement NbBody, NbHeroRow, NbFaceBox, NbFaceImg, NbRtBox, NbLeadBlock, NbXgRow, NbXgChart, NbBarsWrap, NbTilesRow, NbFormWrap, NbFootRow, NbTtlTrack, NbTtlFill;
            public Label NbFaceIni, NbHeroName, NbHeroSub, NbRtVal, NbRtCap, NbLead1, NbLead2, NbXgOur, NbXgSep, NbXgOpp, NbXgSub, NbPgLbl;
            public readonly VisualElement[] NbBarRows = new VisualElement[IpNoteMaxBars], NbBarFills = new VisualElement[IpNoteMaxBars];
            public readonly Label[] NbBarLbls = new Label[IpNoteMaxBars];
            public readonly int[] NbBarPctCache = { -1, -1, -1 };
            public readonly byte[] NbBarMeCache = new byte[IpNoteMaxBars];
            public readonly string[] NbBarLblCache = new string[IpNoteMaxBars];
            public readonly VisualElement[] NbTiles = new VisualElement[IpNoteMaxTiles];
            public readonly Label[] NbTileLbls = new Label[IpNoteMaxTiles], NbTileVals = new Label[IpNoteMaxTiles];
            public readonly string[] NbTileLblCache = new string[IpNoteMaxTiles], NbTileValCache = new string[IpNoteMaxTiles];
            public readonly VisualElement[] NbFormBars = new VisualElement[IpNoteFormBars];
            public readonly int[] NbFormPctCache = { -1, -1, -1, -1, -1, -1, -1 };
            public readonly float[] NbLineA = new float[IpNoteMaxLinePts], NbLineB = new float[IpNoteMaxLinePts];
            public int NbLineACount, NbLineBCount, NbLastTtlPct = -1;
            public uint NbLineHash;
            public bool NbPainterFailed;
            public Il2CppSystem.Action<MeshGenerationContext> NbPaintCb;
            public string NbCkCache, NbFaceIniCache, NbHeroNameCache, NbHeroSubCache, NbRtValCache, NbLead1Cache, NbLead2Cache, NbXgOurCache, NbXgOppCache, NbXgSubCache, NbPgCache;
        }

        private GameObject _ipObject;
        private VisualElement _ipRoot;
        // One coalesced snapshot per position. JSON documents expire before the next queue turn.
        private readonly (string Id, DateTime Received, JsonElement Item, GoalEffectKey Owner)[] _ipPending =
            new (string, DateTime, JsonElement, GoalEffectKey)[IpSlotCount];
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
        private Texture2D _ipAsstTex;
        private long _ipCapFaceTicks, _ipCapFaceUploads;
        private readonly record struct PushNoteKey(string Title, string Lead, string Kind = null, string Big = null, string Page = null);
        private PushNoteKey? _ipNoteKey, _ipNoteDoneKey;
        private DateTime _noteCycleAt = DateTime.MinValue, _ipNoteShownAt = DateTime.MinValue, _ipNoteVisAt = DateTime.MinValue, _ipNoteFadeAt = DateTime.MinValue;
        private double _ipNoteTtlSec = 12.0;
        private float _ipNoteAlpha = 1f;
        private bool _pushOn, _mcardOn, _noticeOn, _noteOn, _capOn, _ipBroken, _ipBuiltThin, _ipBuilt720;
        private bool _hasSwitchDelay;
        private int _switchDelay;
        private long _ipSkipThrough = -1;
        private long _ipSeenSeq, _ipTicks, _ipTicksMax, _ipFrames, _ipUpdates, _ipShownFrames;
        private DateTime _ipNextLook = DateTime.MinValue, _ipLogAt = DateTime.MinValue;
        private double _ipCreateMs = -1;
        private readonly LiveMatch.StatSnap[] _ipXgStatBuf = new LiveMatch.StatSnap[6];

        private static readonly Regex NbLeadNumRe = new(@"(\d+(?:\.\d+)?(?:경기|골|도움|승|무|패|점|위|호|연승|연속|%))", RegexOptions.Compiled);

        private static float PushCardW => Mathf.Max(IpPx(330f), (12f / PpPanelScale()) * 24f);
        private static float PushCardH => Mathf.Max(IpPx(160f), (12f / PpPanelScale()) * 11.5f);
        private static float NoteCardBW => Mathf.Max(IpPx(560f), (12f / PpPanelScale()) * 36f);
        private static float NoteCardBH => Mathf.Max(IpPx(64f), (12f / PpPanelScale()) * 4.6f);

        private bool IsInFmPushChannelOn() => _pushOn || _mcardOn || _noticeOn || _capOn || _noteOn || _partsOn || _styleFeed;

        private void TickInFmPush()
        {
            if (_ipBroken) return;
            if (!IsInFmPushChannelOn())
            {
                if (_ipObject != null || _ipWanted != 0 || _ipPendingAny) HideInFmPush("off");
                return;
            }

            var now = DateTime.UtcNow;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _ipFrames++;
                if (_effectClearCaptions) { RevokeGoalCaptions(); _effectClearCaptions = false; }
                if (((_moveOn || _uiThin) && !_moveBroken) && _ipObject != null) {
                    if (_ipClosedMatch != (OverlayMatchKey ?? ""))
                    {
                        _ipClosedMatch = OverlayMatchKey ?? "";
                        _ipClosedKinds.Clear();
                    }
                    for (int i = 0; i < IpSlotCount; i++)
                        if (_ipSlots[i] is { } sl) _mvPush[i].Tick(this, _ipClosedMatch, sl.Visible && !sl.PpDocked, sl.Close);
                }
                // The board can close between snapshots. Request one ordinary budgeted
                // poll on a managed flag change, never inspect a native style per frame.
                bool hostReady = _ppCapStyle && _capOn && _ppOn && _ppVisible && (_sevenId == null || !_mvPp.Folded) && _ppBuiltFour && _pp4 is { Ready: true };
                if (hostReady != _ppCapReady) { _ppCapReady = hostReady; _ipNextLook = default; }
                // Retry next frame without consuming the snapshot or advancing the poll on denial.
                // Builds have their own turn. Expiry animations and pointer handling still run every frame.
                if (now >= _ipNextLook && TryInFmWork(InFmWork.Push))
                {
                    _ipNextLook = now.AddMilliseconds(250);
                    LookInFmPush(now);
                }
                if (_ipWanted != 0 || _ipSteps != null)
                    EnqueueBuild("push", _ipBuildAction ??= BuildInFmPush, true);
                AnimatePushCaption(now);
                if (_noteOn)
                {
                    if (_ipNoteFadeAt != DateTime.MinValue) AnimateInFmNoteFade(now);
                    if (_sevenId == null) TickNoteCardBTtlBar(now);
                }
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
            if (_ppCapSession != OverlayMatchSerial)
            {
                if (_ppCapSession >= 0 && _ppCapStyle)
                {
                    _ipPending[5] = default;
                    if (_ipSlots[5] is { } old) ClearPushSlot(old);
                }
                _ppCapSession = OverlayMatchSerial;
            }
            PumpPushFaceUpload();
            PumpAssistantFaceUpload();
            if (InFmPushStore.TryTakeParsed(ref _ipSeenSeq, out string raw, out var parsed))
            {
                // Pending items clone their element before the document expires.
                using (parsed) ParseInFmPushBody(now, raw, parsed);
            }
            if (!_ipWarm && (_capOn || _pushOn || _noteOn || _mcardOn || _noticeOn) && LiveMatch.CardNow.HasValue)
            {
                // In the menu only an actual notification can request its own slot.
                // The match warms all positions once, with the assistant first.
                for (int i = 0; i < IpSlotCount; ++i)
                    if (_ipSlots[i] == null) _ipWanted |= 1 << i;
                _ipWarm = true;
            }

            var lastPush = InFmPushStore.LastPushUtc;
            if (lastPush == DateTime.MinValue || (now - lastPush).TotalSeconds > 10.0)
            {
                if (_ipPendingAny) { Array.Clear(_ipPending); _ipPendingAny = false; }
                _noteCycleAt = DateTime.MinValue; ClearAllPushSlots(); return;
            }
            if (_ipPendingAny) BindPendingPush();
            if (_ipDeferNoticeLook && !R3KickHold()) RefreshPushLook(true, false);
            if (_open) { PaintPpCaption(null, false); SetAllPushSlotsDisplay(false); return; }

            var card = LiveMatch.CardNow;
            if (!card.HasValue) _ipNoteKey = _ipNoteDoneKey = null;
            bool inPlay = card.HasValue && !IsHalfTimePeriod(card.Value.Period) && !IsFullTimePeriod(card.Value.Period) && !IsShootoutOrBreak(card.Value.Period, card.Value.Min);   // cap-nopk-v1 (jacob 12-15 '승부차기화면 밑에있는거'): no 비서 caption/notes over the shoot-out
            bool goalOrScorer = _igMode != IgMode.None || _scorerShowing;
            // A naturally expired line may be dimmed after the slot was released.
            // Clear that row too when leaving play or removing its host.
            if (_pp4 is { CapH: > 0f } && (!inPlay || goalOrScorer || !PpCaptionHost()))
                PaintPpCaption(null, false);
            if (_ppCapStyle && (!inPlay || !_capOn))
            {
                _ipPending[5] = default;
                if (_ipSlots[5] is { Id: not null } inactive) ClearPushSlot(inactive);
            }
            for (int s = 0; s < IpSlotCount; s++)
            {
                var slot = _ipSlots[s];
                if (slot == null || slot.Id == null) continue;
                bool isCap = slot.Kind == "caption";
                bool canSlideOutCap = _sevenId == null && isCap && !slot.PpDocked && slot.Visible && inPlay && _capOn && !goalOrScorer && CapUrgencyEnabled();
                if (!slot.Keep && now >= slot.ExpiresAt)
                {
                    if (canSlideOutCap && slot.LastAlpha > 0.08f && (!slot.CapClosing || now < slot.CapCloseEndAt))
                    {
                        BeginCapSlideOut(now, slot);
                        ClampCapAboveCommentaryBar(slot);
                        continue;
                    }
                    ClearPushSlot(slot, remember: isCap && inPlay && !goalOrScorer); continue;
                }
                bool mvPushOn = (_moveOn || _uiThin) && !_moveBroken;
                if (mvPushOn && (_mvPush[s].IsClosed(_ipClosedMatch) || (!string.IsNullOrEmpty(slot.Kind) && _ipClosedKinds.Contains(slot.Kind)))) { ClearPushSlot(slot); continue; }
                if (slot.Id == "note")
                {
                    if (!_noteOn || IpPlaceIds[s] != (_infoPlace ?? "tr")) { ClearPushSlot(slot); continue; }
                    bool noteShow = ShouldShowInFmNote(now, inPlay);
                    if (noteShow && !slot.Visible)
                    {
                        if (_ipNoteShownAt == DateTime.MinValue) _ipNoteShownAt = now;
                        _ipNoteVisAt = now; slot.NbLastTtlPct = -1;
                        _ipNoteFadeAt = now; _ipNoteAlpha = -1f;
                        if (!(mvPushOn && _mvPush[s].HasCustomPos)) {
                            if (IpPlaceIds[s] != "bl") slot.Holder.style.top = new StyleLength((BarShown && _barPlace == _infoPlace) ? InfoBelowBarY : InfoTopY);
                            else slot.Holder.style.bottom = new StyleLength(InfoBottomY);
                        }
                    }
                    SetPushSlotDisplay(slot, noteShow); continue;
                }
                bool needPlay = isCap || slot.Kind == "note";
                bool show = (!needPlay || inPlay) && (!isCap || (_capOn && !goalOrScorer && (!InFmPushStore.WebChatOn || InFmPushStore.CapUrgentNow ||
                    // pp keeps the fan chat separate even when the board closes.
                    (_ppCapStyle && slot.Id == "cap" && !string.IsNullOrEmpty(slot.PpLine)))));
                if (isCap && !show && slot.Visible && slot.CapUrgent && !slot.CapClosing && inPlay && _capOn && !goalOrScorer && now < slot.ExpiresAt) show = true;   // cap-calm-v1 (jacob 12-15 '빰박거리고 움직이고'): a shown urgent line stays put for its 6 s, no slide out/in on chat/urgent-window flaps   // chat-one-v1 + GPT 65: urgent 비서 lines also show in FM (≤ 6 s) with the chat up
                if (isCap)
                {
                    if (show && !slot.CapClosing)
                    {
                        bool freshShow = !slot.Visible;
                        if (freshShow) { slot.ShownAt = now; slot.LastAlpha = -1f; slot.CapLastSlideY = -999f; }
                        SetPushSlotDisplay(slot, true);
                        if (!slot.PpDocked) ClampCapAboveCommentaryBar(slot);
                        if (freshShow) AnimatePushCaption(now);
                    }
                    else if (!show && canSlideOutCap && slot.LastAlpha > 0.08f && (!slot.CapClosing || now < slot.CapCloseEndAt))
                    {
                        BeginCapSlideOut(now, slot);
                        ClampCapAboveCommentaryBar(slot);
                    }
                    else if (!show)
                    {
                        slot.CapClosing = false;
                        SetPushSlotDisplay(slot, false);
                    }
                    continue;
                }
                SetPushSlotDisplay(slot, show);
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
            double age = _sevenId == null ? (now - _ipNoteFadeAt).TotalSeconds : 1d;
            float q = age >= 0.25 ? 1f : PieceStock("top")
                ? Mathf.Round(Mathf.Clamp01(0.25f + 0.75f * (float)(age / 0.25)) * 16f) / 16f
                : 0.94f + Mathf.Clamp01((float)(age / 0.25)) * 0.06f;
            if (age >= 0.25) _ipNoteFadeAt = DateTime.MinValue;
            if (q != _ipNoteAlpha) { _ipNoteAlpha = q; slot.Card.style.opacity = new StyleFloat(q); }
        }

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
                // Preserve arrival time so queueing cannot extend the TTL.
                if (pending.Owner.HasGoal && (pending.Owner != _goalEffects.Last || _goalEffects.Revoked(pending.Owner))) continue;
                if (pending.Id == "note" && !string.IsNullOrEmpty(JsonStr(pending.Item, "noteEvent")) &&
                    (_noteSession != OverlayMatchSerial || (DateTime.UtcNow - pending.Received).TotalSeconds >= 12)) continue;
                try { BindPushSlot(pending.Received, _ipSlots[i], pending.Id, pending.Item, JsonStr(pending.Item, "kind"), pending.Owner); }
                catch (Exception e) { Plugin.L.LogWarning("In-FM push (lab): dropped delayed item: " + e.Message); }
            }
        }

        // Only goal captions are owned by the current snapshot, even in pin mode.
        // The next snapshot omits the revoked goal. A queued slot must not resurrect it.
        private static bool IsGoalPin(JsonElement item) =>
            item.TryGetProperty("goalPin", out var tag) && tag.ValueKind == JsonValueKind.True;

        private void RevokeGoalCaptions()
        {
            for (int i = 0; i < IpSlotCount; ++i)
            {
                if (_goalEffects.Revoked(_ipPending[i].Owner)) _ipPending[i] = default;
                if (_ipSlots[i] is { GoalPin: true } slot && _goalEffects.Revoked(slot.GoalOwner))
                    ClearPushSlot(slot);
            }
        }

        // The transport explicitly separates out-of-match notices (contracts,
        // transfers, etc.) from captions and statistical cards.
        private static bool IndependentNotice(JsonElement item) =>
            !IsGoalPin(item) && string.Equals(JsonStr(item, "kind"), "notice", StringComparison.OrdinalIgnoreCase);

        // This map is touched on receipt only. A retry or a pending-slot replacement
        // must not restart a player's card, including after the slot was cleared.
        private readonly Dictionary<(int Place, string Style, string Event), (DateTime At, GoalEffectKey Owner)> _noteArrivals = new();
        private long _noteSession = -1;

        private void ParseInFmPushBody(DateTime now, string raw, JsonDocument parsed)
        {
            if (string.IsNullOrWhiteSpace(raw)) return;
            try
            {
                using var owned = parsed == null ? JsonDocument.Parse(raw) : null;
                var root = (parsed ?? owned).RootElement;
                if (root.ValueKind != JsonValueKind.Object) return;

                // The frame's setting was already sampled before goal, info and coin.
                // A stale heartbeat is not permission to reveal a held score.
                if (_capOn && root.TryGetProperty("assistant", out var asst) && asst.ValueKind == JsonValueKind.Object)
                    ConsiderAssistantFace(asst);
                bool hasParts = root.TryGetProperty("parts", out var pt) && pt.ValueKind == JsonValueKind.Object;
                var parts = hasParts ? new SkinParts(JsonStr(pt, "scorer"), JsonStr(pt, "pp"), JsonStr(pt, "top"),
                                                      JsonStr(pt, "goal"), JsonStr(pt, "cap"), JsonStr(pt, "other")) : default;
                ApplyWornStyles(JsonStr(root, "set"), hasParts, parts);

                // Keep the released cards and their original expiry. Do not clone
                // hidden recommendations, tables or xG fallbacks for a later VAR.
                bool restrict = InFmStatsHeld || _ipSeenSeq <= _ipSkipThrough;
                if (!root.TryGetProperty("items", out var items) || items.ValueKind != JsonValueKind.Array) return;
                if (_ipObject == null && !_ipPendingAny && items.GetArrayLength() == 0) return;
                if (_ipObject != null && (_ipBuiltThin != (_uiThin && !_moveBroken) || _ipBuilt720 != (PpPanelScale() < 0.74f)))
                    HideInFmPush("thin/scale switch");

                for (int i = 0; i < IpSlotCount; i++) _ipSeenInPush[i] = false;
                foreach (var item in items.EnumerateArray())
                {
                    if (item.ValueKind != JsonValueKind.Object || (restrict && !IndependentNotice(item))) continue;
                    string id = PushString(item, "id", "cap"); if (string.IsNullOrEmpty(id) || (id == "note" && !_noteOn) || (_lineupOn && id.StartsWith("mcard-pre-", StringComparison.Ordinal))) continue;
                    string kind = PushString(item, "kind", "caption");
                    int idx = PlaceIndex(id == "note" ? (_infoPlace ?? "tr") : string.Equals(kind, "caption", StringComparison.OrdinalIgnoreCase) ? "bc" : JsonStr(item, "place"));
                    // The bottom centre slot is a subtitle, never a stats/table tree.
                    if ((idx == 5) != string.Equals(kind, "caption", StringComparison.OrdinalIgnoreCase)) continue;
                    GoalEffectKey owner = default;
                    DateTime received = now;
                    string noteEvent = id == "note" && kind == "note" ? JsonStr(item, "noteEvent") : null;
                    if (!string.IsNullOrEmpty(noteEvent))
                    {
                        var match = LiveMatch.MatchNow;
                        if (match == null || JsonStr(item, "noteMatch") != match.date + "|" + match.home + "|" + match.away) continue;
                        if (_noteSession != OverlayMatchSerial)
                        {
                            _noteSession = OverlayMatchSerial;
                            _noteArrivals.Clear();
                        }
                        bool goalNote = item.TryGetProperty("noteGoal", out var ng) && ng.ValueKind == JsonValueKind.True;
                        var identity = (idx, JsonStr(item, "ck"), noteEvent);
                        bool seen = _noteArrivals.TryGetValue(identity, out var first);
                        if (seen)
                        {
                            if ((now - first.At).TotalSeconds >= 12 || first.Owner.HasGoal != goalNote) continue;
                            received = first.At;
                        }
                        if (goalNote)
                        {
                            // Retrying an older story must never attach it to the next scorer.
                            owner = seen ? first.Owner : _goalEffects.Last;
                            if (!owner.HasGoal || owner != _goalEffects.Last || GoalReplay || _goalEffects.Repeated || _goalEffects.Revoked(owner)) continue;
                            var receipt = new GoalEffects.Receipt(true, "note", noteEvent, null, 0, 0);
                            if (_goalEffects.WasRevoked(receipt)) continue;
                            if (!seen) _goalEffects.Remember(receipt);
                        }
                        if (!seen) _noteArrivals.Add(identity, (now, owner));
                    }
                    else if (IsGoalPin(item))
                    {
                        // A legacy goalPin has no generation. Do not re-stamp a
                        // retry after cancellation or during a replay.
                        owner = _goalEffects.Last;
                        if (!owner.HasGoal || GoalReplay || _goalEffects.Repeated) continue;
                        string caption = JsonStr(item, "sub");
                        var receipt = new GoalEffects.Receipt(true, JsonStr(item, "title"), caption,
                            string.IsNullOrEmpty(caption) ? JsonStr(item, "urgentKey") : null, 0, 0);
                        if (_goalEffects.WasRevoked(receipt)) continue;
                        _goalEffects.Remember(receipt);
                    }
                    _ipSeenInPush[idx] = true;
                    if (_ipSlots[idx] == null)
                    {
                        // Captions and notes cannot show on the FM menu. A menu heartbeat must not build them.
                        if ((idx != 5 && id != "note") || LiveMatch.CardNow.HasValue) _ipWanted |= 1 << idx;
                        _ipPending[idx] = (id, received, item.Clone(), owner);
                        _ipPendingAny = true;
                    }
                    else
                    {
                        _ipPending[idx] = default;
                        BindPushSlot(received, _ipSlots[idx], id, item, kind, owner);
                    }
                }
                if (restrict) return; // omissions in a filtered packet cannot revoke released unrelated items
                var pCard = LiveMatch.CardNow;
                bool pInPlay = !_open && _capOn && _igMode == IgMode.None && !_scorerShowing
                    && pCard.HasValue && !IsHalfTimePeriod(pCard.Value.Period) && !IsFullTimePeriod(pCard.Value.Period);
                for (int i = 0; i < IpSlotCount; i++)
                {
                    if (_ipSeenInPush[i]) continue;
                    var pending = _ipPending[i];
                    if (pending.Id != null && ((pending.Id == "cap" && IsGoalPin(pending.Item)) ||
                        !(pending.Item.TryGetProperty("keep", out var keep) && keep.ValueKind == JsonValueKind.True)))
                        _ipPending[i] = default;
                    if (_ipSlots[i] is { Id: "cap", GoalPin: true } pin) { ClearPushSlot(pin); continue; }
                    if (_ipSlots[i] is not { Id: not null, Keep: false } slot) continue;
                    if (slot.Kind == "caption" && slot.Visible && slot.CapUrgent && now < slot.ExpiresAt) continue;   // cap-calm-v1: a push without it does not cut a shown urgent line short
                    if (slot.Kind == "caption" && slot.Visible && !slot.PpDocked && pInPlay && CapUrgencyEnabled() && slot.LastAlpha > 0.08f)
                        BeginCapSlideOut(now, slot);
                    else
                        ClearPushSlot(slot, remember: pInPlay);
                }
            }
            catch (Exception e)
            {
                try { Plugin.L.LogWarning("In-FM push (lab): dropped malformed JSON (" + e.Message + ")."); } catch (Exception) { }
            }
        }

        private void BindPushSlot(DateTime now, IpSlot slot, string id, JsonElement item, string kind, GoalEffectKey owner)
        {
            string prevId = slot.Id, prevSub = slot.SubCache; DateTime prevExp = slot.ExpiresAt;
            slot.Id = id;
            slot.Kind = (kind ?? "card").ToLowerInvariant();
            bool isCap = slot.Kind == "caption";
            // The web story slot and subtitles keep their own presentation.
            var look = isCap ? PieceLook("cap") : id == "note" ? ResolvePushWebLook() : NoticeLook(slot, prevId == id);
            using var timer = TimeHitch(isCap ? "cap" : "push", nameof(BindPushSlot));
            slot.GoalPin = (isCap && IsGoalPin(item)) || (id == "note" && owner.HasGoal);
            slot.GoalOwner = slot.GoalPin ? owner : default;
            slot.Keep = item.TryGetProperty("keep", out var kp) && kp.ValueKind == JsonValueKind.True;
            double ttl = item.TryGetProperty("ttl", out var tp) && tp.ValueKind == JsonValueKind.Number && tp.TryGetDouble(out double tv) && tv > 0 ? tv : (slot.Keep ? 300.0 : 10.0);
            slot.ExpiresAt = now.AddSeconds(Math.Min(600.0, ttl));

            bool ours = !item.TryGetProperty("ours", out var op) || op.ValueKind != JsonValueKind.False, isNote = slot.Id == "note";
            string rawTitle = PushString(item, "title", slot.AppliedCap?.Title ?? slot.TitleCache) ?? "";
            string sub = PushString(item, "sub", prevSub) ?? "", tag = "", title = rawTitle;
            int clock = -1;
            if (isCap)
            {
                var cLook = ResolveCaptionLook();
                bool urgencyOn = CapUrgencyEnabled();
                bool itemUrgent = ReadCapUrgentFlag(item);
                bool isUrgent = urgencyOn && itemUrgent;
                string rawNx = PushString(item, "nx", slot.CapNxCache) ?? PushString(item, "next", slot.CapNxCache)
                    ?? PushString(item, "nextAction", slot.CapNxCache) ?? "";
                string nx = CleanCapNextAction(rawNx);
                sub = CaptionCause(item, sub, rawNx, ref nx);
                if (HasForbiddenWinProb(nx)) nx = "";
                if (isUrgent)
                {
                    ttl = Math.Min(IpCapUrgentMaxSec, ttl);
                    slot.ExpiresAt = now.AddSeconds(Math.Max(0.1, ttl));
                }

                if (!isUrgent && urgencyOn && slot.CapUrgent && slot.Visible && prevSub == sub && now < prevExp) isUrgent = true;   // cap-calm-v1: same delivery window (no restyle flicker)
                string uKey = PushString(item, "urgentKey", slot.CapUrgentKeyCache) ?? "";
                bool isNewLine = prevId != id || prevSub != sub || (uKey.Length > 0 && uKey != slot.CapUrgentKeyCache) || slot.CapUrgent != isUrgent;
                if (_ppCapStyle && slot.AppliedCap is { } prior && prior.Next != nx) isNewLine = true;
                slot.CapUrgent = isUrgent;
                slot.CapSlide = urgencyOn;
                slot.CapUrgentKeyCache = uKey;
                slot.CapClosing = false;

                if (isNewLine)
                {
                    slot.ShownAt = now;
                    slot.CapTtlSec = isUrgent ? Math.Clamp(ttl, 0.5, IpCapUrgentMaxSec) : Math.Clamp(ttl, 1.0, 600.0);
                    slot.LastAlpha = -1f;
                    slot.CapLastSlideY = -999f;
                }
                else if (!isUrgent && ttl > slot.CapTtlSec)
                {
                    slot.CapTtlSec = Math.Min(600.0, ttl);
                }

                bool folded = ((_moveOn || _uiThin) && !_moveBroken) && _mvPush[5].Folded;
                bool mute = item.TryGetProperty("k", out var category) &&
                    category.ValueKind == JsonValueKind.String && category.ValueEquals("mute");
                bool linger = !slot.GoalPin && !itemUrgent && !isUrgent && !mute;
                if (isNewLine || linger != slot.PpCanStay)
                {
                    slot.PpCanStay = linger;
                    // keep without an explicit TTL uses the web idle threshold, not
                    // the transport's 300-second default. A heartbeat cannot restart it.
                    double hold = slot.Keep && !item.TryGetProperty("ttl", out _) ? 15.0 : slot.CapTtlSec;
                    if (itemUrgent || isUrgent) hold = Math.Min(hold, IpCapUrgentMaxSec);
                    if (mute) hold = Math.Min(hold, 4.0);
                    slot.PpDimAt = now.AddSeconds(hold);
                }
                BindCaptionLine(slot, item, title, sub, nx, cLook, folded);
                return;
            }
            else
            {
                slot.AppliedCap = null;
                if (slot.IsNoteStyle && !isNote) slot.Card.style.opacity = new StyleFloat(1f);

                string ck = PushString(item, "ck", slot.NbCkCache);
                if (!string.IsNullOrWhiteSpace(ck))
                {
                    BindNoteCardBSlot(now, slot, item, ck.Trim().ToLowerInvariant(), ttl, isNote, rawTitle, sub, look);
                    return;
                }
                if (slot.IsNoteCardB)
                {
                    slot.IsNoteCardB = false;
                    slot.ImgCache = slot.NbCkCache = null;
                    SetIpDisplay(slot.NbBody, false);
                }
                slot.IsNoteStyle = isNote;
                // Repeated heartbeat with identical chrome needs no style writes.
                if (!look.Family || slot.NoticeSkin != look.Id || slot.NoticeOurs != ours || !slot.CompactNotice)
                {
                    Color edge = ours || isNote ? PushEdge(look) : look.OpponentEdge;
                    ApplyPushFramePalette(slot, look, edge, isNote);
                }
                slot.NoticeOurs = ours;

                int sep = isNote ? rawTitle.IndexOf(" · ", StringComparison.Ordinal) : -1;
                if (sep > 0) { tag = rawTitle.Substring(0, sep); title = rawTitle.Substring(sep + 3); } else if (isNote) tag = "중계 노트";
                if (isNote) StoryHeader(ref tag, ref title, ref sub, ref clock);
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
            string rawFirst = "";
            if (item.TryGetProperty("lines", out var lines) && lines.ValueKind == JsonValueKind.Array)
            {
                foreach (var le in lines.EnumerateArray())
                {
                    if (ln >= maxLines) break;
                    string txt = le.ValueKind == JsonValueKind.String ? PushString(le, slot.LineCache[ln]) :
                        le.ValueKind == JsonValueKind.Object ? PushString(le, "t", slot.LineCache[ln]) : null;
                    if (string.IsNullOrEmpty(txt)) continue;
                    if (rawFirst.Length == 0) rawFirst = txt;
                    if (isNote)
                    {
                        txt = StoryClockOnce(txt, ref clock);
                        if (string.IsNullOrEmpty(txt)) continue;
                    }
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
            SetPushShape(slot, new PushShape(isNote, false, ln, rn, false, false, 0, 0), pFold);
            var nk = new PushNoteKey(rawTitle, rawFirst);
            if (isNote && nk != _ipNoteKey) { _ipNoteKey = nk; _ipNoteShownAt = slot.Visible ? now : DateTime.MinValue; if (slot.Visible) { _ipNoteFadeAt = now; _ipNoteAlpha = -1f; } }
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
                if (slot.Kind == "caption" && _ipFaceTask != null && !ReferenceEquals(_ipFacePending, fimg))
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
            _ipAsstTex = tex; _ipAsstId = id; _ipAsstImageKey = "face:assistant:" + id; _ipCapFaceUploads++;
            if (_ipSlots[5] is { Kind: "caption", CapAssistant: true } cap)
            {
                cap.ImgCache = _ipAsstImageKey;
                SetPicture(cap.ImgEl, tex);
                SetIpDisplay(cap.ImgEl, true);
                SetIpDisplay(cap.CapInitLbl, false);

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
            for (int i = 0; i < IpSlotCount; i++)
            {
                if (_ipSlots[i] is not { } sl || !string.Equals(sl.ImgCache, sp, StringComparison.OrdinalIgnoreCase)) continue;
                if (sl.IsNoteCardB && sl.NbFaceImg != null)
                {
                    SetFacePicture(sl.NbFaceImg, tex);
                    SetIpDisplay(sl.NbFaceImg, true);
                    SetIpDisplay(sl.NbFaceIni, false);
                }
                else
                {
                    SetPicture(sl.ImgEl, tex);
                    SetIpDisplay(sl.ImgEl, true);
                    if (sl.Kind == "caption") SetIpDisplay(sl.CapInitLbl, false);
                    else SetIpDisplay(sl.BodyRow, true);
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
                bool cap = slot.Kind == "caption";
                if (cap ? !capChanged : !topChanged) continue;
                bool story = slot.Id == "note";
                var look = cap ? ResolveCaptionLook() : story ? ResolvePushWebLook() : FamilyLook("top");
                if (cap)
                {
                    slot.AppliedCap = null;
                    bool folded = ((_moveOn || _uiThin) && !_moveBroken) && _mvPush[5].Folded;
                    ApplyCaptionPalette(slot, look, folded);
                    continue;
                }
                else if (slot.IsNoteCardB)
                {
                    ApplyNotePalette(slot, look, PushEdge(look), slot.NbCkCache);
                    continue;
                }
                else
                {
                    bool compact = slot.CompactNotice;
                    var edge = story || slot.NoticeOurs ? PushEdge(look) : look.OpponentEdge;
                    ApplyPushFramePalette(slot, look, edge, story);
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
            return FamilyLook("top");
        }

        private Color PushEdge(InFmLook look) =>
            look.Family ? look.Accent : Set51.Club(look.ResolveClubEdge(TryGetOurClubColor()));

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
                if (look.Broadcast7) Round(card, IpPx(2f));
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
            if (!slot.IsNoteCardB)
            {
                for (int row = 0; row < IpMaxRows; row++)
                {
                    var bg = row % 2 != 0 ? Color.clear : stock ? Set51.Sub : look.Cell;
                    slot.TableRows[row].style.backgroundColor = new StyleColor(bg);
                    slot.TableRows[row].style.borderBottomColor = new StyleColor(look.Divider);
                }
            }
        }

        private void ApplyNotePalette(IpSlot slot, InFmLook look, Color club, string ck)
        {
            slot.WornClub = club;
            slot.NbPaletteId = look.Family ? look.Id : PieceId("top");
            bool stock = look.Id == "muk";
            ApplyPushFramePalette(slot, look, club, true);
            Color cell = look.Cell;
            cell.a = 1f;
            ApplyNoteChip(slot, look, ck);

            var face = slot.NbFaceBox;
            face.style.backgroundColor = new StyleColor(cell);
            face.style.borderTopColor = face.style.borderRightColor =
                face.style.borderBottomColor = face.style.borderLeftColor = new StyleColor(club);
            Round(face, IpPx(40f));
            slot.NbFaceIni.style.color = slot.NbHeroName.style.color = slot.NbLead1.style.color = new StyleColor(look.Text);
            slot.NbHeroSub.style.color = slot.NbXgOpp.style.color = slot.NbLead2.style.color = new StyleColor(look.Dim);
            // The rating chip keeps its FM-provided colours across palette changes.
            slot.NbXgOur.style.color = new StyleColor(look.Accent);
            slot.NbXgSep.style.color = slot.NbXgSub.style.color = new StyleColor(look.Dim);
            slot.NbPgLbl.style.color = new StyleColor(look.Family ? look.HeadText : look.Dim);
            slot.NbFootRow.style.borderTopColor = new StyleColor(look.Divider);
            slot.NbTtlTrack.style.backgroundColor = new StyleColor(cell);
            slot.NbTtlFill.style.backgroundColor = new StyleColor(look.Accent);
            for (int i = 0; i < IpNoteMaxBars; i++)
            {
                bool me = slot.NbBarMeCache[i] == 2;
                slot.NbBarFills[i].parent.style.backgroundColor = new StyleColor(cell);
                ApplyNoteBarColors(slot, look, i, me);
            }
            for (int i = 0; i < IpNoteMaxTiles; i++)
            {
                var tile = slot.NbTiles[i];
                tile.style.backgroundColor = new StyleColor(cell);
                tile.style.borderTopColor = tile.style.borderRightColor =
                    tile.style.borderBottomColor = tile.style.borderLeftColor = new StyleColor(look.Border);
                Round(tile, IpPx(5f));
                slot.NbTileLbls[i].style.color = new StyleColor(look.Dim);
                slot.NbTileVals[i].style.color = new StyleColor(stock ? Set51.Sky : look.Accent);
            }
            for (int b = 0; b < IpNoteFormBars; b++)
                slot.NbFormBars[b].style.backgroundColor = new StyleColor(b == slot.NbFormToday ? look.Accent : NoteFormColor(look));
            if (slot.NbLineACount > 1 || slot.NbLineBCount > 1)
                try { slot.NbXgChart.MarkDirtyRepaint(); } catch (Exception) { slot.NbPainterFailed = true; }

            // Format once on change. Avoid ColorUtility and a copy of the palette in rich text.
            Color c = look.Accent;
            slot.NbAccentTag = $"<color=#{Mathf.RoundToInt(c.r * 255f):X2}{Mathf.RoundToInt(c.g * 255f):X2}{Mathf.RoundToInt(c.b * 255f):X2}>$1</color>";
            if (slot.NbLeadPlain != null) SetNoteLead(slot);
        }

        private void ApplyNoteChip(IpSlot slot, InFmLook look, string ck)
        {
            slot.NbCkCache = ck;
            bool special = ck == "hero" || ck == "record" || ck == "xg";
            bool stock = look.Id == "muk";
            Color chip = stock && ck == "xg" ? Set51.Sky : special ? look.Accent : look.Cell;
            slot.TagPill.style.backgroundColor = new StyleColor(chip);
            slot.TagLbl.style.color = new StyleColor(!special ? look.Text : stock ? Set51.Ink
                : RelLum(chip) >= .179f ? Color.black : Color.white);
        }

        private static Color NoteFormColor(InFmLook look) =>
            look.Id == "muk" ? Set51.Dim : look.Modern ? look.Muted : look.Dim;

        private static void ApplyNoteBarColors(IpSlot slot, InFmLook look, int i, bool me)
        {
            bool stock = look.Id == "muk";
            Color muted = stock ? (i == 2 ? Set51.Line : Set51.Dim) : look.Modern ? look.Muted : look.Dim;
            slot.NbBarFills[i].style.backgroundColor = new StyleColor(me ? look.Accent : muted);
            slot.NbBarLbls[i].style.color = new StyleColor(me ? look.Accent : look.Dim);
        }

        private void SetNoteLead(IpSlot slot)
        {
            string first = slot.NbLeadHighlight ? NbLeadNumRe.Replace(slot.NbLeadPlain, slot.NbAccentTag) : slot.NbLeadPlain;
            SetIpRichText(slot.NbLead1, ref slot.NbLead1Cache, first);
        }

        private static Color ResolveLineColor(InFmLook look, string tone) =>
            string.Equals(tone, "accent", StringComparison.OrdinalIgnoreCase) ? look.Accent
            : string.Equals(tone, "dim", StringComparison.OrdinalIgnoreCase) ? look.Dim
            : string.Equals(tone, "bad", StringComparison.OrdinalIgnoreCase) ? look.CancelEdge
            : string.Equals(tone, "good", StringComparison.OrdinalIgnoreCase)
                ? look.TintedSeven ? look.Assist : look.Id == "muk" ? Set51.Mint : (look.Light ? new Color(0.11f, 0.48f, 0.27f, 1f) : new Color(0.32f, 0.86f, 0.54f, 1f))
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
                _ipBuiltThin = _uiThin && !_moveBroken;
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
                int s = (_ipWanted & (1 << 5)) != 0 ? 5 : 0;
                while ((_ipWanted & (1 << s)) == 0) s++;
                string place = IpPlaceIds[s];
                var slot = new IpSlot { Index = s };
                var holder = slot.Holder = new VisualElement { pickingMode = PickingMode.Ignore };
                holder.style.position = new StyleEnum<Position>(Position.Absolute);
                holder.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                if (place == "tr") { holder.style.right = new StyleLength(24f); holder.style.top = new StyleLength(148f); holder.style.alignItems = new StyleEnum<Align>(Align.FlexEnd); }
                else if (place == "bl") { holder.style.left = new StyleLength(24f); holder.style.bottom = new StyleLength(110f); holder.style.alignItems = new StyleEnum<Align>(Align.FlexStart); }
                else if (place == "br") { holder.style.right = new StyleLength(24f); holder.style.bottom = new StyleLength(110f); holder.style.alignItems = new StyleEnum<Align>(Align.FlexEnd); }
                else if (place == "bc") { holder.style.left = holder.style.right = new StyleLength(0f); holder.style.top = new StyleLength(IpPx(IpCapDefaultY)); holder.style.alignItems = new StyleEnum<Align>(Align.Center); }
                else if (place == "c") { holder.style.left = holder.style.right = new StyleLength(0f); holder.style.top = new StyleLength(230f); holder.style.alignItems = new StyleEnum<Align>(Align.Center); }
                else { holder.style.left = holder.style.right = new StyleLength(0f); holder.style.top = new StyleLength(112f); holder.style.alignItems = new StyleEnum<Align>(Align.Center); }

                var card = slot.Card = new VisualElement { pickingMode = PickingMode.Ignore };
                card.style.width = card.style.minWidth = card.style.maxWidth = new StyleLength(cardW); card.style.height = new StyleLength(cardH); if (_clip) card.style.overflow = _hidden;
                card.style.backgroundColor = new StyleColor(look.Bg);
                card.style.borderTopWidth = card.style.borderRightWidth = card.style.borderBottomWidth = new StyleFloat(1f);
                card.style.borderTopColor = card.style.borderRightColor = card.style.borderBottomColor = new StyleColor(look.Border);
                card.style.borderLeftWidth = new StyleFloat(_weblookOn ? 4f : 5f); card.style.borderLeftColor = new StyleColor(look.ClubEdge);
                Round(card, _weblookOn ? 3f : 6f); Pad(card, _weblookOn ? 10f : 12f, thin ? 6f : (_weblookOn ? 7f : 8f));

                yield return (s == 5 ? "cap" : "push", "BuildFrame");
                if (place == "bc")
                {
                    foreach (var step in BuildCaptionSteps(slot, thin)) yield return step;
                }
                else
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
                        if (slot.HasShape) LayoutPush(slot, slot.FrameW, slot.FrameH);
                        if (thin) SetIpDisplay(slot.HeadRow, !f);
                        if (slot.IsNoteCardB)
                        {
                            SetIpDisplay(slot.NbBody, !f);
                            SetIpDisplay(slot.BodyRow, false);
                            SetIpDisplay(slot.RowsWrap, false);
                        }
                        else
                        {
                            SetIpDisplay(slot.NbBody, false);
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
                    foreach (var step in BuildNoteCardBElements(slot, card, is720, minFs)) yield return step;
                }

                if (place != "bc")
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
                if (place == "bc")
                    _mvPush[5].BindReflow(CapBandW, CapBandH, (w, h) => LayoutCaption(slot, w, h));
                else slot.Reflow = (w, h) => LayoutPush(slot, w, h);
                _ipWanted &= ~(1 << s);
                if (_ipPending[s].Id != null) _ipNextLook = default;
                yield return (s == 5 ? "cap" : "push", "PublishSlot");
            }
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
                sub.style.maxHeight = new StyleLength(Mathf.Max(44f, 12f / PpPanelScale() * 2.6f));
                if (_wrap) try { sub.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal); } catch (Exception) { }
                if (_clip) sub.style.overflow = _hidden;
            }
        }

        private bool CapUrgencyEnabled() =>
            InFmExtraOn("capurgent") && InFmCfg.HasJson && InFmCfg.GetStr("cap", "urgent", "off") == "on";   // Preserves the optional six-second delivery window.

        private static bool ReadCapUrgentFlag(JsonElement item)
        {
            if (item.TryGetProperty("urgent", out var up))
            {
                return up.ValueKind == JsonValueKind.True
                    || (up.ValueKind == JsonValueKind.Number && up.TryGetInt32(out int ui) && ui != 0)
                    || (up.ValueKind == JsonValueKind.String && (up.ValueEquals("true") || up.ValueEquals("1")));
            }
            return InFmPushStore.CapUrgentNow;
        }

        private static string ResolveCapNameTag(string rawTitle)
        {
            string cfg = InFmCfg.HasJson ? InFmCfg.GetStr("cap", "name", null) : null;
            string nm = !string.IsNullOrWhiteSpace(cfg) ? cfg.Trim() : (rawTitle ?? "").Trim();
            if (nm.EndsWith("긴급", StringComparison.Ordinal)) nm = nm.Substring(0, nm.Length - 2).TrimEnd(' ', '·');
            if (nm.Length == 0) return "비서";
            return nm.StartsWith("비서", StringComparison.Ordinal) ? nm : "비서 " + nm;
        }

        private static string ResolveCapInitial(string rawTitle)
        {
            string cfg = InFmCfg.HasJson ? InFmCfg.GetStr("cap", "name", null) : null;
            string nm = !string.IsNullOrWhiteSpace(cfg) ? cfg.Trim() : (rawTitle ?? "").Trim();
            if (nm.StartsWith("비서 ", StringComparison.Ordinal) && nm.Length > 3) nm = nm.Substring(3).Trim();
            return nm.Length > 0 ? char.ToUpperInvariant(nm[0]).ToString() : "비";
        }

        private static string CleanCapNextAction(string rawNx)
        {
            if (string.IsNullOrWhiteSpace(rawNx)) return "";
            string s = PlainPushText(rawNx).Trim();
            int idx = 0;
            while (idx < s.Length && (s[idx] == '▶' || s[idx] == '▸' || s[idx] == '►' || s[idx] == '➤' || char.IsWhiteSpace(s[idx])))
                idx++;
            return idx > 0 ? s.Substring(idx).Trim() : s;
        }

        private static string StripCapInlineNextAction(string sub, string rawNx, string cleanNx)
        {
            if (string.IsNullOrEmpty(sub) || string.IsNullOrEmpty(cleanNx)) return sub ?? "";
            // GPT 65 mod-infm.js appends ' · ' + nx to sub for pre-59 compatibility; strip when rendering dedicated '▶ nx' row.
            int end = CapActionStart(sub, rawNx.AsSpan().Trim());
            if (end < 0) end = CapActionStart(sub, cleanNx.AsSpan());
            return end < 0 ? sub : sub.AsSpan(0, end).TrimEnd().ToString();
        }

        private static int CapActionStart(string sub, ReadOnlySpan<char> action)
        {
            const string separator = " · ";
            int start = sub.Length - action.Length - separator.Length;
            return start > 0 && !action.IsEmpty && sub.AsSpan(start, separator.Length).SequenceEqual(separator.AsSpan())
                && sub.AsSpan(start + separator.Length).SequenceEqual(action) ? start : -1;
        }

        private static DateTime ResolveCapEffectiveEnd(IpSlot slot)
        {
            DateTime eff = slot.ExpiresAt;
            if (slot.CapUrgent)
            {
                long uTicks = InFmPushStore.LastCapUrgentUntil;
                if (uTicks > 0)
                {
                    var uEnd = new DateTime(uTicks, DateTimeKind.Utc);
                    if (uEnd < eff) eff = uEnd;
                }
                var max6 = slot.ShownAt.AddSeconds(IpCapUrgentMaxSec);
                if (max6 < eff) eff = max6;
            }
            return eff;
        }

        private static void BeginCapSlideOut(DateTime now, IpSlot slot)
        {
            if (slot == null) return;
            if (!slot.CapClosing)
            {
                slot.CapClosing = true;
                double curAlpha = slot.LastAlpha > 0f && slot.LastAlpha <= 1f ? slot.LastAlpha : 1.0;
                slot.CapCloseEndAt = now.AddSeconds(IpCapSlideOutSec * curAlpha);
            }
        }

        private static void ApplyCapSlideOffset(IpSlot slot, float ty)
        {
            float qty = ty <= 0.2f ? 0f : Mathf.Round(ty * 2f) / 2f;
            if (Mathf.Abs(qty - slot.CapLastSlideY) < 0.05f) return;
            slot.CapLastSlideY = qty;
            var target = slot.CapStage ?? slot.Card;
            if (target == null) return;
            try { target.style.translate = new StyleTranslate(new Translate(new Length(0f, LengthUnit.Pixel), new Length(qty, LengthUnit.Pixel), 0f)); } catch (Exception) { }
        }

        private void AnimatePushCaption(DateTime now)
        {
            var slot = _ipSlots[5];
            if (slot == null || !slot.Visible || slot.Kind != "caption") return;
            bool slideOn = slot.CapSlide;
            double dur = slot.CapTtlSec > 0.2 ? slot.CapTtlSec : (slot.CapUrgent ? IpCapUrgentMaxSec : 15.0);
            double inAge = Math.Max(0.0, (now - slot.ShownAt).TotalSeconds);
            DateTime effEnd = slot.CapClosing ? slot.CapCloseEndAt : ResolveCapEffectiveEnd(slot);
            double remShown = dur - inAge;
            double remExp = (effEnd - now).TotalSeconds;
            double rem = slot.Keep && !slot.CapClosing ? 99.0 : (slot.CapClosing ? remExp : (remExp < dur - 0.15 ? Math.Min(remShown, remExp) : remShown));

            if (!slot.Keep && rem <= 0.0)
            {
                ClearPushSlot(slot, remember: !slot.CapClosing);
                return;
            }
            if (slot.PpDocked)
            {
                // Even an accidental keep on an urgent/mute notice must not pin it.
                // A goal pin remains owned by the existing revocation/snapshot path.
                if (!slot.PpCanStay && !slot.GoalPin && (now >= slot.PpDimAt || now >= effEnd))
                    ClearPushSlot(slot);
                return; // do not animate an invisible second copy
            }

            if (_sevenId != null)
            {
                if (_mvPush[5].SevenShelved || _mvPush[5].Folded) return;
                if (slot.LastAlpha != 1f) { slot.LastAlpha = 1f; slot.Card.style.opacity = new StyleFloat(1f); }
                ApplyCapSlideOffset(slot, 0f);
                return;
            }
            float slideDist = slideOn ? IpCapSlideDist : 0f;
            float alpha = 1f, ty = 0f;
            if (slideOn)
            {
                if (slot.CapClosing || rem < IpCapSlideOutSec)
                {
                    float u = 1f - Mathf.Clamp01((float)(rem / IpCapSlideOutSec)); // 0 -> 1 over 200 ms
                    float ease = u * u;
                    alpha = 1f - ease;
                    ty = ease * slideDist;
                }
                else if (inAge < IpCapSlideInSec)
                {
                    float u = Mathf.Clamp01((float)(inAge / IpCapSlideInSec)); // 0 -> 1 over 150 ms
                    float inv = 1f - u;
                    float ease = 1f - inv * inv * inv;
                    alpha = ease;
                    ty = (1f - ease) * slideDist;
                }
            }
            else
            {
                const double legacyFade = 0.30;
                alpha = inAge < legacyFade ? (float)(inAge / legacyFade) : rem < legacyFade ? (float)(rem / legacyFade) : 1f;
            }

            float qa = alpha >= 0.99f ? 1f : alpha <= 0.01f ? 0f : Mathf.Round(Mathf.Clamp01(alpha) * 25f) / 25f;
            if (!PieceStock("cap")) qa = Mathf.Max(0.94f, qa);
            if (qa != slot.LastAlpha) { slot.LastAlpha = qa; slot.Card.style.opacity = new StyleFloat(qa); }
            ApplyCapSlideOffset(slot, ty);

        }

        private bool AnyPushSlotVisible() { for (int i = 0; i < IpSlotCount; i++) if (_ipSlots[i] != null && _ipSlots[i].Visible) return true; return false; }
        private void ClearAllPushSlots() { for (int i = 0; i < IpSlotCount; i++) if (_ipSlots[i] != null) ClearPushSlot(_ipSlots[i]); }
        private void SetAllPushSlotsDisplay(bool show) { for (int i = 0; i < IpSlotCount; i++) if (_ipSlots[i] != null && _ipSlots[i].Id != null) SetPushSlotDisplay(_ipSlots[i], show); }
        private void ClearPushSlot(IpSlot slot) => ClearPushSlot(slot, false);
        private void ClearPushSlot(IpSlot slot, bool remember)
        {
            bool wasCap = slot.Kind == "caption";
            slot.AppliedCap = null;
            slot.Id = slot.Kind = null;
            slot.GoalPin = slot.Keep = slot.CapClosing = slot.CapUrgent = false;
            slot.GoalOwner = default;
            slot.CapUrgentKeyCache = null;
            if (wasCap) ApplyCapSlideOffset(slot, 0f);
            if (slot.Index == 5) SetCaptionOwner(slot, false, remember);
            else SetPushSlotDisplay(slot, false);
        }

        private void SetPushSlotDisplay(IpSlot slot, bool show)
        {
            if (slot.Holder == null) return;
            if (slot.Index == 5) { SetCaptionOwner(slot, show, false); return; }
            if (slot.Visible == show) return;
            slot.Visible = show;
            if (!show) for (int i = 0; i < IpSlotCount; i++)
                if (ReferenceEquals(_ipSlots[i], slot)) _mvPush[i].ClearHot();
            slot.Holder.style.display = new StyleEnum<DisplayStyle>(show ? DisplayStyle.Flex : DisplayStyle.None);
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

        private InFmLook ResolvePushWebLook() => _familyId == "g" && PieceStock("top")
            ? InFmLook.FamilyById("g") : PushLook(PieceLook("top"));
        private InFmLook ResolveCaptionLook() => !PieceStock("cap") ? PieceLook("cap") :
            _familyId == "g" ? InFmLook.FamilyById("g") : InFmLook.StockWeb;

        private static bool HasForbiddenWinProb(string s) =>
            !string.IsNullOrEmpty(s) && (s.IndexOf("승리 확률", StringComparison.Ordinal) >= 0
                || s.IndexOf("승리확률", StringComparison.Ordinal) >= 0
                || s.IndexOf("승률", StringComparison.Ordinal) >= 0
                || s.IndexOf("win prob", StringComparison.OrdinalIgnoreCase) >= 0);

        private IEnumerable<(string Piece, string Op)> BuildNoteCardBElements(IpSlot slot, VisualElement card, bool is720, float minFs)
        {
            var wLook = ResolvePushWebLook();
            float rtCapFs = IpFs(8f, is720, minFs);
            float tileLblFs = IpFs(9.5f, is720, minFs);
            float sub10Fs = IpFs(10f, is720, minFs);
            float sub105Fs = IpFs(10.5f, is720, minFs);
            float tileValFs = IpFs(15f, is720, minFs);
            float leadFs = IpFs(15f, is720, minFs);
            float heroNameFs = IpFs(16f, is720, minFs);
            float rtValFs = IpFs(18f, is720, minFs);
            float xgBigFs = IpFs(20f, is720, minFs);
            float faceSz = is720 ? Mathf.Max(IpPx(44f), minFs * 2.8f) : IpPx(44f);

            var body = slot.NbBody = new VisualElement { pickingMode = PickingMode.Ignore };
            body.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            body.style.flexGrow = new StyleFloat(1f);
            body.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

            // Bind and reflow after publication. Portrait, lead and rating share the main column.
            var hero = slot.NbHeroRow = new VisualElement { pickingMode = PickingMode.Ignore };
            hero.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            hero.style.alignItems = new StyleEnum<Align>(Align.Center);
            Pad(hero, IpPx(9f), IpPx(3f));
            hero.style.flexShrink = new StyleFloat(0f);
            hero.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

            var fBox = slot.NbFaceBox = new VisualElement { pickingMode = PickingMode.Ignore };
            fBox.style.width = fBox.style.height = new StyleLength(faceSz);
            fBox.style.marginRight = new StyleLength(IpPx(9f));
            fBox.style.flexShrink = new StyleFloat(0f);
            fBox.style.backgroundColor = new StyleColor(Pc(42, 42, 42));
            fBox.style.borderTopWidth = fBox.style.borderRightWidth = fBox.style.borderBottomWidth = fBox.style.borderLeftWidth = new StyleFloat(IpPx(2f));
            fBox.style.borderTopColor = fBox.style.borderRightColor = fBox.style.borderBottomColor = fBox.style.borderLeftColor = new StyleColor(wLook.ClubEdge);
            fBox.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => fBox.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            if (_clip) fBox.style.overflow = _hidden;
            Round(fBox, IpPx(4f));

            try { slot.NbFaceImg = new Image(); } catch (Exception) { slot.NbFaceImg = new VisualElement(); }
            slot.NbFaceImg.pickingMode = PickingMode.Ignore;
            slot.NbFaceImg.style.width = slot.NbFaceImg.style.height = new StyleLength(faceSz);
            slot.NbFaceImg.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            slot.NbFaceIni = GoalLabel("?", IpFs(15f, is720, minFs), Pc(237, 237, 237), bold: true);
            Try(() => slot.NbFaceIni.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            fBox.Add(slot.NbFaceImg);
            fBox.Add(slot.NbFaceIni);

            var hCol = new VisualElement { pickingMode = PickingMode.Ignore };
            hCol.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            hCol.style.flexGrow = hCol.style.flexShrink = new StyleFloat(1f);
            hCol.style.minWidth = new StyleLength(0f);
            slot.NbHeroName = GoalLabel("", heroNameFs, Pc(237, 237, 237), bold: true);
            slot.NbHeroSub = GoalLabel("", sub10Fs, Pc(154, 154, 154), bold: false);
            slot.NbHeroSub.style.marginTop = new StyleLength(IpPx(1f));
            hCol.Add(slot.NbHeroName);
            hCol.Add(slot.NbHeroSub);

            var rtBox = slot.NbRtBox = new VisualElement { pickingMode = PickingMode.Ignore };
            rtBox.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            rtBox.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => rtBox.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            rtBox.style.backgroundColor = new StyleColor(Pc(46, 125, 79)); // info.html #2e7d4f
            rtBox.style.marginLeft = new StyleLength(IpPx(8f));
            rtBox.style.flexShrink = new StyleFloat(0f);
            Round(rtBox, IpPx(3f));
            Pad(rtBox, IpPx(5f), IpPx(2f));
            slot.NbRtVal = GoalLabel("", rtValFs, Color.white, bold: true);
            slot.NbRtCap = GoalLabel("평점", rtCapFs, new Color(1f, 1f, 1f, 0.80f), bold: false);
            rtBox.Add(slot.NbRtVal);
            rtBox.Add(slot.NbRtCap);

            hero.Add(fBox);
            hero.Add(hCol);
            hero.Add(rtBox);
            body.Add(hero);
            yield return ("push", "BuildNoteHero");

            // 2. Record or story lead
            var lead = slot.NbLeadBlock = new VisualElement { pickingMode = PickingMode.Ignore };
            lead.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            lead.style.paddingLeft = lead.style.paddingRight = new StyleLength(IpPx(9f));
            lead.style.paddingTop = new StyleLength(IpPx(2f));
            lead.style.flexShrink = new StyleFloat(0f);
            lead.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            slot.NbLead1 = GoalLabel("", leadFs, Pc(237, 237, 237), bold: true);
            slot.NbLead1.enableRichText = true;
            slot.NbLead2 = GoalLabel("", sub105Fs, Pc(138, 138, 138), bold: false);
            slot.NbLead2.style.marginTop = new StyleLength(IpPx(1f));
            lead.Add(slot.NbLead1);
            lead.Add(slot.NbLead2);
            body.Add(lead);
            yield return ("push", "BuildNoteLead");

            // 3. xG and the existing two-line comparison
            var xgRow = slot.NbXgRow = new VisualElement { pickingMode = PickingMode.Ignore };
            xgRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            xgRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            xgRow.style.paddingLeft = xgRow.style.paddingRight = new StyleLength(IpPx(9f));
            xgRow.style.paddingTop = new StyleLength(IpPx(2f));
            xgRow.style.flexShrink = new StyleFloat(0f);
            xgRow.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

            var xgLeft = new VisualElement { pickingMode = PickingMode.Ignore };
            xgLeft.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            xgLeft.style.flexGrow = xgLeft.style.flexShrink = new StyleFloat(1f);
            xgLeft.style.minWidth = new StyleLength(0f);

            var xgNums = new VisualElement { pickingMode = PickingMode.Ignore };
            xgNums.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            xgNums.style.alignItems = new StyleEnum<Align>(Align.Center);
            slot.NbXgOur = GoalLabel("", xgBigFs, Pc(237, 237, 237), bold: true);
            slot.NbXgSep = GoalLabel(" : ", xgBigFs, Pc(138, 138, 138), bold: true);
            slot.NbXgOpp = GoalLabel("", xgBigFs, Pc(154, 154, 154), bold: true);
            xgNums.Add(slot.NbXgOur);
            xgNums.Add(slot.NbXgSep);
            xgNums.Add(slot.NbXgOpp);

            slot.NbXgSub = GoalLabel("", sub10Fs, Pc(138, 138, 138), bold: false);
            slot.NbXgSub.style.marginTop = new StyleLength(IpPx(1f));
            xgLeft.Add(xgNums);
            xgLeft.Add(slot.NbXgSub);

            var chart = slot.NbXgChart = new VisualElement { pickingMode = PickingMode.Ignore };
            chart.style.width = new StyleLength(IpPx(150f));
            chart.style.height = new StyleLength(IpPx(44f));
            chart.style.marginLeft = new StyleLength(IpPx(10f));
            chart.style.flexShrink = new StyleFloat(0f);
            var targetSlot = slot;
            slot.NbPaintCb = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(
                InFmCost.Bind<MeshGenerationContext>(ctx => PaintNoteXgChart(targetSlot, ctx)));
            chart.generateVisualContent = slot.NbPaintCb;

            xgRow.Add(xgLeft);
            xgRow.Add(chart);
            body.Add(xgRow);
            yield return ("push", "BuildNoteChart");

            // 4. Horizontal comparison bars
            var bars = slot.NbBarsWrap = new VisualElement { pickingMode = PickingMode.Ignore };
            bars.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            bars.style.paddingLeft = bars.style.paddingRight = new StyleLength(IpPx(9f));
            bars.style.paddingTop = new StyleLength(IpPx(4f));
            bars.style.flexShrink = new StyleFloat(0f);
            bars.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            float barLblW = is720 ? Mathf.Max(IpPx(84f), minFs * 6.4f) : IpPx(84f);
            float barH = IpPx(6f);
            for (int i = 0; i < IpNoteMaxBars; i++)
            {
                var r = slot.NbBarRows[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                r.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                r.style.alignItems = new StyleEnum<Align>(Align.Center);
                if (i > 0) r.style.marginTop = new StyleLength(IpPx(3f));
                r.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                var lbl = slot.NbBarLbls[i] = GoalLabel("", sub10Fs, Pc(207, 207, 207), bold: false);
                lbl.style.width = new StyleLength(barLblW);
                lbl.style.marginRight = new StyleLength(IpPx(6f));
                lbl.style.flexShrink = new StyleFloat(0f);

                var trk = new VisualElement { pickingMode = PickingMode.Ignore };
                trk.style.flexGrow = new StyleFloat(1f);
                trk.style.height = new StyleLength(barH);
                trk.style.backgroundColor = new StyleColor(Pc(34, 34, 34));
                if (_clip) trk.style.overflow = _hidden;
                Round(trk, IpPx(1f));

                var fill = slot.NbBarFills[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                fill.style.height = new StyleLength(barH);
                fill.style.width = new StyleLength(new Length(0f, LengthUnit.Percent));
                Round(fill, IpPx(1f));
                trk.Add(fill);

                r.Add(lbl);
                r.Add(trk);
                bars.Add(r);
                yield return ("push", "BuildNoteBar");
            }
            body.Add(bars);

            // 5. Optional stat and form tiles
            var tiles = slot.NbTilesRow = new VisualElement { pickingMode = PickingMode.Ignore };
            tiles.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            tiles.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            tiles.style.paddingLeft = tiles.style.paddingRight = new StyleLength(IpPx(9f));
            tiles.style.paddingTop = new StyleLength(IpPx(5f));
            tiles.style.flexShrink = new StyleFloat(0f);
            tiles.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            for (int i = 0; i < IpNoteMaxTiles; i++)
            {
                var tl = slot.NbTiles[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                tl.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
                tl.style.flexGrow = new StyleFloat(1f);
                tl.style.flexBasis = new StyleLength(0f);
                tl.style.minWidth = new StyleLength(0f);
                if (i < IpNoteMaxTiles - 1) tl.style.marginRight = new StyleLength(IpPx(5f));
                tl.style.backgroundColor = new StyleColor(Pc(29, 29, 29)); // #1d1d1d
                tl.style.borderTopWidth = tl.style.borderRightWidth = tl.style.borderBottomWidth = tl.style.borderLeftWidth = new StyleFloat(1f);
                tl.style.borderTopColor = tl.style.borderRightColor = tl.style.borderBottomColor = tl.style.borderLeftColor = new StyleColor(Pc(42, 42, 42)); // #2a2a2a
                Round(tl, IpPx(3f));
                Pad(tl, IpPx(6f), IpPx(3f));
                tl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                slot.NbTileLbls[i] = GoalLabel("", tileLblFs, Pc(154, 154, 154), bold: false);
                slot.NbTileVals[i] = GoalLabel("", tileValFs, Pc(237, 237, 237), bold: true);
                slot.NbTileVals[i].style.marginTop = new StyleLength(IpPx(1f));
                tl.Add(slot.NbTileLbls[i]);
                tl.Add(slot.NbTileVals[i]);

                if (i == IpNoteMaxTiles - 1)
                {
                    var fw = slot.NbFormWrap = new VisualElement { pickingMode = PickingMode.Ignore };
                    fw.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                    fw.style.alignItems = new StyleEnum<Align>(Align.FlexEnd);
                    fw.style.height = new StyleLength(IpPx(22f));
                    fw.style.marginTop = new StyleLength(IpPx(2f));
                    fw.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                    for (int b = 0; b < IpNoteFormBars; b++)
                    {
                        var fb = slot.NbFormBars[b] = new VisualElement { pickingMode = PickingMode.Ignore };
                        fb.style.flexGrow = new StyleFloat(1f);
                        if (b < IpNoteFormBars - 1) fb.style.marginRight = new StyleLength(IpPx(2f));
                        fb.style.height = new StyleLength(new Length(40f, LengthUnit.Percent));
                        fb.style.backgroundColor = new StyleColor(b == IpNoteFormBars - 1 ? Pc(242, 177, 52) : Pc(61, 75, 92));
                        Round(fb, IpPx(1f));
                        fw.Add(fb);
                    }
                    tl.Add(fw);
                }
                tiles.Add(tl);
                yield return ("push", "BuildNoteTile");
            }
            body.Add(tiles);

            // 6. Page lives under the time. The TTL stays at the foot of the story.
            var foot = slot.NbFootRow = new VisualElement { pickingMode = PickingMode.Ignore };
            foot.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            foot.style.alignItems = new StyleEnum<Align>(Align.Center);
            foot.style.height = new StyleLength(is720 ? Mathf.Max(IpPx(16f), minFs + 3f) : IpPx(16f));
            Pad(foot, IpPx(9f), 0f);
            foot.style.borderTopWidth = new StyleFloat(1f);
            foot.style.borderTopColor = new StyleColor(Pc(34, 34, 34));
            foot.style.flexShrink = new StyleFloat(0f);

            slot.NbPgLbl = GoalLabel("", tileLblFs, Pc(138, 138, 138), bold: false);
            slot.NbPgLbl.style.marginRight = new StyleLength(IpPx(6f));
            slot.NbPgLbl.style.flexShrink = new StyleFloat(0f);

            var ttlTrk = slot.NbTtlTrack = new VisualElement { pickingMode = PickingMode.Ignore };
            ttlTrk.style.flexGrow = new StyleFloat(1f);
            ttlTrk.style.height = new StyleLength(IpPx(2f));
            ttlTrk.style.backgroundColor = new StyleColor(Pc(42, 42, 42));
            if (_clip) ttlTrk.style.overflow = _hidden;
            Round(ttlTrk, IpPx(1f));

            var ttlFill = slot.NbTtlFill = new VisualElement { pickingMode = PickingMode.Ignore };
            ttlFill.style.height = new StyleLength(IpPx(2f));
            ttlFill.style.width = new StyleLength(new Length(100f, LengthUnit.Percent));
            ttlFill.style.backgroundColor = new StyleColor(Pc(242, 177, 52));
            Round(ttlFill, IpPx(1f));
            ttlTrk.Add(ttlFill);

            slot.Credit.Add(slot.NbPgLbl);
            foot.Add(ttlTrk);
            body.Add(foot);

            card.Add(body);
            yield return ("push", "BuildNoteFooter");
        }

        private void BindNoteCardBSlot(DateTime now, IpSlot slot, JsonElement item, string ck,
            double ttl, bool isNote, string rawTitle, string sub, InFmLook look)
        {
            if (slot.NbBody == null) return;
            Color ourEdge = PushEdge(look);
            bool pFold = ((_moveOn || _uiThin) && !_moveBroken) && _mvPush[slot.Index].Folded;

            if (!slot.IsNoteCardB)
            {
                slot.IsNoteCardB = true;
                SetIpDisplay(slot.BodyRow, false);
                SetIpDisplay(slot.RowsWrap, false);
            }
            slot.IsNoteStyle = isNote;
            if (slot.NbCkCache == null || slot.NbPaletteId != (look.Family ? look.Id : PieceId("top")) || !SamePushClub(slot.WornClub, ourEdge))
                ApplyNotePalette(slot, look, ourEdge, ck);
            else if (slot.NbCkCache != ck) ApplyNoteChip(slot, look, ck);

            // 1. Credit column with a single match minute.
            int sep = rawTitle.IndexOf(" · ", StringComparison.Ordinal);
            string tag = JsonStr(item, "tag") ?? "";
            string title = rawTitle;
            if (tag.Length == 0)
            {
                if (sep > 0) { tag = rawTitle.Substring(0, sep); title = rawTitle.Substring(sep + 3); }
                else
                {
                    tag = ck == "hero" ? "주인공" : ck == "record" ? "구단 기록" : ck == "xg" ? "xG 흐름" : "중계 노트";
                    if (string.Equals(title, tag, StringComparison.Ordinal)) title = "";
                }
            }
            if (HasForbiddenWinProb(tag) || HasForbiddenWinProb(title)) return;
            int clock = -1;
            StoryHeader(ref tag, ref title, ref sub, ref clock);
            if (slot.FoldLbl != null) { string ft = tag.Length > 0 ? tag : (title.Length > 0 ? title : "정보창"); if (slot.FoldLbl.text != ft) slot.FoldLbl.text = ft; }

            SetIpDisplay(slot.TagPill, tag.Length > 0);
            SetIpText(slot.TagLbl, ref slot.TagCache, tag);
            SetIpDisplay(slot.Title, title.Length > 0);
            SetIpText(slot.Title, ref slot.TitleCache, title);
            SetIpDisplay(slot.Sub, sub.Length > 0);
            SetIpText(slot.Sub, ref slot.SubCache, sub);
            SetIpDisplay(slot.HeadRow, !_ipBuiltThin || !pFold);

            // Extract lines[0..1]
            string l0 = "", l1 = "";
            string tone0 = null;
            if (item.TryGetProperty("lines", out var linesEl) && linesEl.ValueKind == JsonValueKind.Array)
            {
                int li = 0;
                foreach (var le in linesEl.EnumerateArray())
                {
                    string txt = le.ValueKind == JsonValueKind.String ? le.GetString() : le.ValueKind == JsonValueKind.Object ? JsonStr(le, "t") : null;
                    if (string.IsNullOrWhiteSpace(txt) || HasForbiddenWinProb(txt)) continue;
                    if (li == 0) { l0 = txt; tone0 = le.ValueKind == JsonValueKind.Object ? JsonStr(le, "s") : null; li = 1; }
                    else { l1 = txt; break; }
                }
            }

            string rawLead = l0; // Display deduplication must not change a note's identity or expiry.
            l0 = StoryClockOnce(l0, ref clock);
            l1 = StoryClockOnce(l1, ref clock);

            // Parse optional gfx metadata early
            string gfxKind = null, al = null, bl = null;
            JsonElement gfxEl = default;
            if (item.TryGetProperty("gfx", out gfxEl) && gfxEl.ValueKind == JsonValueKind.Object)
            {
                gfxKind = (JsonStr(gfxEl, "k") ?? "").Trim().ToLowerInvariant();
                al = JsonStr(gfxEl, "al");
                bl = JsonStr(gfxEl, "bl");
            }

            // 2. Hero / Record / xG / Other upper section
            string imgSpec = PushString(item, "img", slot.ImgCache) ?? "none";
            bool wantHeroRow = ck == "hero" || (ck == "other" && imgSpec != "none" && imgSpec.Length > 0);
            SetIpDisplay(slot.NbHeroRow, wantHeroRow);
            if (wantHeroRow)
            {
                string cleanHero = CleanPushPersonName(PlainPushText(l0));
                BindNoteCardBFace(slot, imgSpec, cleanHero);
                SetIpDisplay(slot.NbHeroName, cleanHero.Length > 0);
                SetIpText(slot.NbHeroName, ref slot.NbHeroNameCache, cleanHero);
                SetIpDisplay(slot.NbHeroSub, l1.Length > 0);
                SetIpText(slot.NbHeroSub, ref slot.NbHeroSubCache, l1);

                double rtVal = 0.0;
                bool hasRt = ck == "hero" && item.TryGetProperty("rt", out var rtEl) && TryJsonDouble(rtEl, out rtVal) && rtVal > 0.0;
                SetIpDisplay(slot.NbRtBox, hasRt);
                if (hasRt)
                {
                    SetIpText(slot.NbRtVal, ref slot.NbRtValCache, rtVal.ToString("0.0", CultureInfo.InvariantCulture));
                    ResolvePpRatingChipColours((float)rtVal, out var fill, out var ink);
                    slot.NbRtBox.style.backgroundColor = new StyleColor(fill);
                    slot.NbRtVal.style.color = slot.NbRtCap.style.color = new StyleColor(ink);
                }
            }

            string big = JsonStr(item, "big") ?? "";
            if (HasForbiddenWinProb(big)) big = "";
            bool wantXgRow = ck == "xg" || big.Length > 0 || gfxKind == "line";
            SetIpDisplay(slot.NbXgRow, wantXgRow);
            if (wantXgRow)
            {
                string bigSrc = PlainPushText(big.Length > 0 ? big : l0);
                int colon = bigSrc.IndexOf(':');
                if (colon > 0)
                {
                    string leftNum = bigSrc.Substring(0, colon).Trim();
                    string rightNum = bigSrc.Substring(colon + 1).Trim();
                    SetIpText(slot.NbXgOur, ref slot.NbXgOurCache, leftNum);
                    SetIpDisplay(slot.NbXgSep, true);
                    SetIpDisplay(slot.NbXgOpp, true);
                    SetIpText(slot.NbXgOpp, ref slot.NbXgOppCache, rightNum);
                }
                else
                {
                    SetIpText(slot.NbXgOur, ref slot.NbXgOurCache, bigSrc);
                    SetIpDisplay(slot.NbXgSep, false);
                    SetIpDisplay(slot.NbXgOpp, false);
                }
                string xgSub = (!string.IsNullOrEmpty(al) || !string.IsNullOrEmpty(bl))
                    ? ((al ?? "우리") + " : " + (bl ?? "상대"))
                    : (big.Length > 0 ? (l0.Length > 0 ? l0 : l1) : l1);
                if (HasForbiddenWinProb(xgSub)) xgSub = "";
                SetIpDisplay(slot.NbXgSub, xgSub.Length > 0);
                SetIpText(slot.NbXgSub, ref slot.NbXgSubCache, xgSub);

                bool hasLine = gfxKind == "line" && BindNoteCardBXgLine(slot, gfxEl);
                SetIpDisplay(slot.NbXgChart, hasLine);
            }

            bool wantLead = !wantHeroRow && !wantXgRow && (l0.Length > 0 || l1.Length > 0);
            SetIpDisplay(slot.NbLeadBlock, wantLead);
            if (wantLead)
            {
                string plainL0 = PlainPushText(l0).Replace("<", "").Replace(">", "");
                bool highlight = ck == "record" || string.Equals(tone0, "accent", StringComparison.OrdinalIgnoreCase);
                if (slot.NbLeadPlain != plainL0 || slot.NbLeadHighlight != highlight)
                {
                    slot.NbLeadPlain = plainL0;
                    slot.NbLeadHighlight = highlight;
                    SetNoteLead(slot);
                }
                SetIpDisplay(slot.NbLead1, plainL0.Length > 0);
                SetIpDisplay(slot.NbLead2, l1.Length > 0);
                SetIpText(slot.NbLead2, ref slot.NbLead2Cache, l1);
            }

            // 3. Horizontal bars (gfx.k == "bars", <= 3 rows, common scale)
            bool hasBars = gfxKind == "bars" && BindNoteCardBBars(slot, gfxEl, look);
            SetIpDisplay(slot.NbBarsWrap, hasBars);

            // 4. Tiles row (0-3 tiles + optional gfx.k == "form" 7 bars in the last tile; xg card auto-fills 2 live tiles when empty)
            bool hasForm = gfxKind == "form";
            BindNoteCardBTilesAndForm(slot, item, ck, hasForm ? gfxEl : default, hasForm, look);

            // 5. Page and remaining TTL
            string pg = PushString(item, "pg", slot.NbPgCache) ?? "";
            SetIpDisplay(slot.NbPgLbl, pg.Length > 0);
            if (pg.Length > 0)
            {
                SetIpText(slot.NbPgLbl, ref slot.NbPgCache, pg);
            }

            SetIpDisplay(slot.NbBody, !pFold);
            SetPushShape(slot, new PushShape(true, true, 0, 0, wantHeroRow, wantXgRow,
                hasBars ? VisiblePushCount(slot.NbBarRows) : 0,
                slot.NbTilesRow.style.display == DisplayStyle.Flex ? VisiblePushCount(slot.NbTiles) : 0), pFold);

            if (isNote)
            {
                string identity = JsonStr(item, "noteEvent");
                var nk = string.IsNullOrEmpty(identity) ? new PushNoteKey(rawTitle, rawLead, ck, big, pg)
                    : new PushNoteKey(JsonStr(item, "noteMatch"), identity, ck, JsonStr(item, "place"));
                if (nk != _ipNoteKey)
                {
                    _ipNoteKey = nk;
                    _ipNoteTtlSec = Math.Max(1.0, Math.Min(600.0, ttl));
                    _ipNoteShownAt = slot.Visible ? now : DateTime.MinValue;
                    _ipNoteVisAt = slot.Visible ? now : DateTime.MinValue;
                    slot.NbLastTtlPct = -1;
                    if (slot.Visible) { _ipNoteFadeAt = now; _ipNoteAlpha = -1f; }
                }
                else if (ttl > _ipNoteTtlSec)
                {
                    _ipNoteTtlSec = Math.Min(600.0, ttl);
                }
                UpdateSlotTtlBar(now, slot);
            }
        }

        private static string CleanPushPersonName(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return "";
            string full = LiveHub.FullName(raw.Trim()) ?? raw.Trim();
            return full;
        }

        private void BindNoteCardBFace(IpSlot slot, string spec, string fallbackName)
        {
            string ini = ExtractNoteInitial(fallbackName, spec);
            SetIpText(slot.NbFaceIni, ref slot.NbFaceIniCache, ini);
            if (string.IsNullOrEmpty(spec) || spec == "none")
            {
                slot.ImgCache = null;
                SetIpDisplay(slot.NbFaceImg, false);
                SetIpDisplay(slot.NbFaceIni, true);
                return;
            }
            slot.ImgCache = spec;
            var art = _model?.Artwork ?? _lastShown?.Artwork;
            ArtworkImage img = null;
            if (art != null && spec.StartsWith("crest:", StringComparison.OrdinalIgnoreCase))
            {
                string k = spec.Substring(6).Trim();
                if (uint.TryParse(k, NumberStyles.Integer, CultureInfo.InvariantCulture, out uint cid)) img = art.ClubLogo(cid);
                else if (string.Equals(k, _model?.Club ?? _lastShown?.Club, StringComparison.OrdinalIgnoreCase)) img = art.Crest;
            }
            else if (art != null && spec.StartsWith("face:", StringComparison.OrdinalIgnoreCase)
                && uint.TryParse(spec.AsSpan(5).Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out uint pid))
                img = art.Face(pid);

            if (img != null && !ReferenceEquals(img, art?.Kit) && _textures.TryGetValue(img, out var tex) && tex != null)
            {
                SetFacePicture(slot.NbFaceImg, tex);
                SetIpDisplay(slot.NbFaceImg, true);
                SetIpDisplay(slot.NbFaceIni, false);
                return;
            }
            if (spec.StartsWith("face:", StringComparison.OrdinalIgnoreCase))
            {
                string original = spec.Substring(5).Trim();
                string faceKey = CleanPushPersonName(original);
                var fimg = LiveHub.FaceByName(faceKey) ?? LiveHub.FaceByName(original);
                if (fimg != null)
                {
                    if (_ipFaces.TryGetValue(fimg, out var ftex) && ftex != null)
                    {
                        SetFacePicture(slot.NbFaceImg, ftex);
                        SetIpDisplay(slot.NbFaceImg, true);
                        SetIpDisplay(slot.NbFaceIni, false);
                        return;
                    }
                    if (_ipFaceTask == null && !ReferenceEquals(_ipFacePending, fimg) && TryPreparePushDecoder())
                    {
                        _ipFacePending = fimg;
                        _ipFaceTask = DecodePushFace(spec, fimg);
                    }
                }
            }
            SetIpDisplay(slot.NbFaceImg, false);
            SetIpDisplay(slot.NbFaceIni, true);
        }

        private static string ExtractNoteInitial(string name, string spec)
        {
            string src = !string.IsNullOrWhiteSpace(name) ? name.Trim()
                : (!string.IsNullOrWhiteSpace(spec) && spec.StartsWith("face:", StringComparison.OrdinalIgnoreCase) ? spec.Substring(5).Trim() : "");
            if (src.Length == 0) return "?";
            int sp = src.LastIndexOf(' ');
            if (sp > 0 && sp < src.Length - 1 && src[0] <= 127 && src[sp + 1] <= 127)
                return (char.ToUpperInvariant(src[0]).ToString() + char.ToUpperInvariant(src[sp + 1]));
            return char.ToUpperInvariant(src[0]).ToString();
        }

        private bool BindNoteCardBBars(IpSlot slot, JsonElement gfxEl, InFmLook look)
        {
            if (!gfxEl.TryGetProperty("rows", out var rowsEl) || rowsEl.ValueKind != JsonValueKind.Array) return false;
            int cnt = 0;
            double maxN = 0.001;
            double n0 = 0, n1 = 0, n2 = 0;
            string l0 = null, l1 = null, l2 = null;
            bool m0 = false, m1 = false, m2 = false;

            foreach (var r in rowsEl.EnumerateArray())
            {
                if (cnt >= IpNoteMaxBars || r.ValueKind != JsonValueKind.Object) break;
                string rl = JsonStr(r, "l") ?? "";
                if (HasForbiddenWinProb(rl)) continue;
                double rn = r.TryGetProperty("n", out var np) && TryJsonDouble(np, out double nv) ? Math.Max(0.0, nv) : 0.0;
                bool me = r.TryGetProperty("me", out var mp) && ((mp.ValueKind == JsonValueKind.Number && mp.TryGetInt32(out int mi) && mi != 0) || mp.ValueKind == JsonValueKind.True);
                if (rn > maxN) maxN = rn;
                if (cnt == 0) { l0 = rl; n0 = rn; m0 = me; }
                else if (cnt == 1) { l1 = rl; n1 = rn; m1 = me; }
                else { l2 = rl; n2 = rn; m2 = me; }
                cnt++;
            }
            if (cnt == 0) return false;

            for (int i = 0; i < IpNoteMaxBars; i++)
            {
                bool show = i < cnt;
                SetIpDisplay(slot.NbBarRows[i], show);
                if (!show) continue;
                string rl = i == 0 ? l0 : i == 1 ? l1 : l2;
                double rn = i == 0 ? n0 : i == 1 ? n1 : n2;
                bool me = i == 0 ? m0 : i == 1 ? m1 : m2;

                string dispLbl = (!me && rl.IndexOf('(') < 0 && rn > 0)
                    ? rl + " (" + FormatCompactNumber(rn) + ")"
                    : rl;
                SetIpText(slot.NbBarLbls[i], ref slot.NbBarLblCache[i], dispLbl);

                byte meState = me ? (byte)2 : (byte)(i == 2 ? 3 : 1);
                if (slot.NbBarMeCache[i] != meState)
                {
                    slot.NbBarMeCache[i] = meState;
                    ApplyNoteBarColors(slot, look, i, me);
                    try { slot.NbBarLbls[i].style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(me ? FontStyle.Bold : FontStyle.Normal); } catch (Exception) { }
                }
                int pct = rn <= 0 ? 0 : Mathf.Clamp(Mathf.RoundToInt((float)(rn / maxN) * 100f), 4, 100);
                if (slot.NbBarPctCache[i] != pct)
                {
                    slot.NbBarPctCache[i] = pct;
                    slot.NbBarFills[i].style.width = new StyleLength(new Length(pct, LengthUnit.Percent));
                }
            }
            return true;
        }

        private static bool TryJsonDouble(JsonElement el, out double val)
        {
            if (el.ValueKind == JsonValueKind.Number && el.TryGetDouble(out val) && double.IsFinite(val)) return true;
            if (el.ValueKind == JsonValueKind.String && double.TryParse(el.GetString(), NumberStyles.Float, CultureInfo.InvariantCulture, out val) && double.IsFinite(val)) return true;
            val = 0.0; return false;
        }

        private static string FormatCompactNumber(double v)
        {
            double r = Math.Round(v);
            if (Math.Abs(v - r) < 0.05)
            {
                int iv = (int)r;
                return iv >= 0 ? ScoreText(iv) : "-" + ScoreText(-iv);
            }
            return v.ToString("0.0", CultureInfo.InvariantCulture);
        }

        private void BindNoteCardBTilesAndForm(IpSlot slot, JsonElement item, string ck, JsonElement formGfx, bool wantForm, InFmLook look)
        {
            string tl0 = null, tv0 = null, tl1 = null, tv1 = null, tl2 = null, tv2 = null;
            int tCnt = 0;
            if (item.TryGetProperty("tiles", out var tArr) && tArr.ValueKind == JsonValueKind.Array)
            {
                foreach (var te in tArr.EnumerateArray())
                {
                    if (tCnt >= IpNoteMaxTiles || te.ValueKind != JsonValueKind.Object) break;
                    string l = JsonStr(te, "l") ?? "";
                    string v = JsonStr(te, "v") ?? "";
                    if (HasForbiddenWinProb(l) || HasForbiddenWinProb(v)) continue;
                    if (l.Length == 0 && v.Length == 0) continue;
                    if (tCnt == 0) { tl0 = l; tv0 = v; }
                    else if (tCnt == 1) { tl1 = l; tv1 = v; }
                    else { tl2 = l; tv2 = v; }
                    tCnt++;
                }
            }

            // info.html B3: when xg card arrives without explicit tiles (as seen in pc/02b-2nd-half-caption.jpg),
            // populate 유효 슈팅 and 점유 from the existing live match snapshot.
            if (tCnt == 0 && ck == "xg")
            {
                int sc = LiveMatch.CopyMatchStats(_ipXgStatBuf);
                bool mineHome = LiveMatch.CardNow?.MineHome ?? true;
                for (int i = 0; i < sc && tCnt < 2; i++)
                {
                    var st = _ipXgStatBuf[i];
                    if (st.Label == "유효 슈팅" || (st.Label == "슈팅" && tl0 == null))
                    {
                        tl0 = st.Label;
                        tv0 = StatSide(st, mineHome) + " : " + StatSide(st, !mineHome);
                        if (tCnt == 0) tCnt = 1;
                    }
                    else if (st.Label == "점유율")
                    {
                        if (tCnt == 0) { tl0 = "점유"; tv0 = StatSide(st, mineHome); tCnt = 1; }
                        else { tl1 = "점유"; tv1 = StatSide(st, mineHome); tCnt = 2; }
                    }
                }
            }

            int fCnt = 0;
            Color muted = NoteFormColor(look);
            if (wantForm && formGfx.ValueKind == JsonValueKind.Object && formGfx.TryGetProperty("v", out var fv) && fv.ValueKind == JsonValueKind.Array)
            {
                foreach (var fe in fv.EnumerateArray())
                {
                    if (fCnt >= IpNoteFormBars) break;
                    float r = TryJsonDouble(fe, out double rv) ? (float)rv : 0f;
                    int pct = r <= 0.1f ? 18 : Mathf.Clamp(Mathf.RoundToInt(((r - 5.3f) / 4.2f) * 100f), 18, 100);
                    if (slot.NbFormPctCache[fCnt] != pct)
                    {
                        slot.NbFormPctCache[fCnt] = pct;
                        slot.NbFormBars[fCnt].style.height = new StyleLength(new Length(pct, LengthUnit.Percent));
                    }
                    fCnt++;
                }
                for (int b = 0; b < IpNoteFormBars; b++)
                {
                    bool bShow = b < fCnt;
                    SetIpDisplay(slot.NbFormBars[b], bShow);
                    if (bShow)
                    {
                        bool isToday = b == fCnt - 1;
                        slot.NbFormBars[b].style.backgroundColor = new StyleColor(isToday ? look.Accent : muted);
                        slot.NbFormBars[b].style.marginRight = new StyleLength(isToday ? 0f : IpPx(2f));
                    }
                }
            }
            slot.NbFormToday = fCnt - 1;
            bool showForm = fCnt > 0;
            if (tCnt == 0 && !showForm)
            {
                SetIpDisplay(slot.NbTilesRow, false);
                return;
            }

            SetIpDisplay(slot.NbTilesRow, true);
            int statTiles = showForm ? Math.Min(2, tCnt) : tCnt;
            int lastVisIdx = showForm ? 2 : (statTiles - 1);

            for (int i = 0; i < IpNoteMaxTiles; i++)
            {
                bool isFormSlot = showForm && i == 2;
                bool showTile = isFormSlot || i < statTiles;
                SetIpDisplay(slot.NbTiles[i], showTile);
                if (!showTile) continue;

                slot.NbTiles[i].style.marginRight = new StyleLength(i < lastVisIdx ? IpPx(5f) : 0f);
                if (isFormSlot)
                {
                    string fTitle = (tCnt >= 3 && !string.IsNullOrEmpty(tl2)) ? tl2 : "최근 7경기";
                    SetIpText(slot.NbTileLbls[2], ref slot.NbTileLblCache[2], fTitle);
                    SetIpDisplay(slot.NbTileVals[2], false);
                    SetIpDisplay(slot.NbFormWrap, true);
                }
                else
                {
                    string l = i == 0 ? tl0 : i == 1 ? tl1 : tl2;
                    string v = i == 0 ? tv0 : i == 1 ? tv1 : tv2;
                    SetIpText(slot.NbTileLbls[i], ref slot.NbTileLblCache[i], l);
                    SetIpDisplay(slot.NbTileVals[i], true);
                    SetIpText(slot.NbTileVals[i], ref slot.NbTileValCache[i], v);
                    if (i == 2) SetIpDisplay(slot.NbFormWrap, false);
                }
            }
        }

        private static bool BindNoteCardBXgLine(IpSlot slot, JsonElement gfxEl)
        {
            int ca = ReadLineArray(gfxEl, "a", slot.NbLineA);
            int cb = ReadLineArray(gfxEl, "b", slot.NbLineB);
            if (ca < 2 && cb < 2) return false;
            slot.NbLineACount = ca;
            slot.NbLineBCount = cb;
            uint h = 2166136261u;
            h = (h ^ (uint)ca) * 16777619u;
            for (int i = 0; i < ca; i++) h = (h ^ (uint)Mathf.RoundToInt(slot.NbLineA[i] * 1000f)) * 16777619u;
            h = (h ^ (uint)cb) * 16777619u;
            for (int i = 0; i < cb; i++) h = (h ^ (uint)Mathf.RoundToInt(slot.NbLineB[i] * 1000f)) * 16777619u;
            if (h != slot.NbLineHash)
            {
                slot.NbLineHash = h;
                try { slot.NbXgChart?.MarkDirtyRepaint(); } catch (Exception) { }
            }
            return true;
        }

        private static int ReadLineArray(JsonElement obj, string prop, float[] dst)
        {
            if (!obj.TryGetProperty(prop, out var arr) || arr.ValueKind != JsonValueKind.Array) return 0;
            int n = 0;
            foreach (var e in arr.EnumerateArray())
            {
                if (n >= dst.Length) break;
                dst[n++] = TryJsonDouble(e, out double v) ? Mathf.Max(0f, (float)v) : 0f;
            }
            return n;
        }

        private void PaintNoteXgChart(IpSlot slot, MeshGenerationContext ctx)
        {
            if (slot == null || slot.NbPainterFailed || (slot.NbLineACount < 2 && slot.NbLineBCount < 2)) return;
            try
            {
                var p = ctx.painter2D;
                if (p == null) { slot.NbPainterFailed = true; return; }
                Rect rc = slot.NbXgChart.contentRect;
                float w = rc.width > 4f ? rc.width : IpPx(150f);
                float h = rc.height > 4f ? rc.height : IpPx(44f);
                float padX = IpPx(2f), padY = IpPx(3f);
                float iw = Mathf.Max(8f, w - padX * 2f), ih = Mathf.Max(8f, h - padY * 2f);

                float maxV = 0.5f;
                for (int i = 0; i < slot.NbLineACount; i++) if (slot.NbLineA[i] > maxV) maxV = slot.NbLineA[i];
                for (int i = 0; i < slot.NbLineBCount; i++) if (slot.NbLineB[i] > maxV) maxV = slot.NbLineB[i];

                var look = slot.IsNoteStyle || slot.NoticeSkin == null ? ResolvePushWebLook() : FamilyLook("top");
                // Opponent line
                if (slot.NbLineBCount >= 2)
                {
                    p.strokeColor = look.Id == "muk" ? Set51.Sky : look.Modern ? look.Muted : look.Dim;
                    p.lineWidth = IpPx(1.5f);
                    p.BeginPath();
                    for (int i = 0; i < slot.NbLineBCount; i++)
                    {
                        float x = padX + iw * i / (slot.NbLineBCount - 1);
                        float y = padY + ih * (1f - Mathf.Clamp01(slot.NbLineB[i] / maxV));
                        if (i == 0) p.MoveTo(new Vector2(x, y)); else p.LineTo(new Vector2(x, y));
                    }
                    p.Stroke();
                }

                // Our line
                if (slot.NbLineACount >= 2)
                {
                    p.strokeColor = look.Accent;
                    p.lineWidth = IpPx(2f);
                    p.BeginPath();
                    for (int i = 0; i < slot.NbLineACount; i++)
                    {
                        float x = padX + iw * i / (slot.NbLineACount - 1);
                        float y = padY + ih * (1f - Mathf.Clamp01(slot.NbLineA[i] / maxV));
                        if (i == 0) p.MoveTo(new Vector2(x, y)); else p.LineTo(new Vector2(x, y));
                    }
                    p.Stroke();
                }
            }
            catch (Exception) { slot.NbPainterFailed = true; }
        }

        private void TickNoteCardBTtlBar(DateTime now)
        {
            if (_ipObject == null) return;
            var slot = _ipSlots[PlaceIndex(_infoPlace ?? "tr")];
            if (slot == null || !slot.Visible || !slot.IsNoteCardB || slot.NbTtlFill == null) return;
            UpdateSlotTtlBar(now, slot);
        }

        private void UpdateSlotTtlBar(DateTime now, IpSlot slot)
        {
            int pct;
            if (slot.Keep) pct = 100;
            else
            {
                bool rotatingWithInfo = _infoOn && !_infoBroken && (_infoHasStats || _infoHasTable);
                double winSec = rotatingWithInfo ? Math.Min(_ipNoteTtlSec, Math.Max(2.0, 20.0 - InfoRotateSeconds)) : Math.Max(1.0, _ipNoteTtlSec);
                DateTime startAt = _ipNoteVisAt != DateTime.MinValue ? _ipNoteVisAt : (_ipNoteShownAt != DateTime.MinValue ? _ipNoteShownAt : now);
                double remVis = winSec - (now - startAt).TotalSeconds;
                double remExp = (slot.ExpiresAt - now).TotalSeconds;
                double rem = remExp < winSec - 0.4 ? Math.Min(remVis, remExp) : remVis;
                pct = Mathf.Clamp(Mathf.RoundToInt((float)(rem / winSec) * 100f), 0, 100);
            }
            if (pct != slot.NbLastTtlPct)
            {
                slot.NbLastTtlPct = pct;
                slot.NbTtlFill.style.width = new StyleLength(new Length(pct, LengthUnit.Percent));
            }
        }

        private void HideInFmPush(string why, bool keepPending = false)
        {
            try { PaintPpCaption(null, false); } catch (Exception) { } // PP document can outlive push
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
            _ipOwnedTextures.Clear(); _ipFaces.Clear(); _ipFacePending = null; _noteCycleAt = _ipNoteShownAt = _ipNoteVisAt = _ipNoteFadeAt = DateTime.MinValue;
            _ipCapLeft = _ipCapRight = _ipCapPlay = null;
            Array.Clear(_ipCapRings);
            if (why == "off" || why == "shutdown" || why == "panel off" || why == "error") {
                if (_ipAsstTex != null) { try { UnityEngine.Object.Destroy(_ipAsstTex); } catch (Exception) { } _ipAsstTex = null; _ipAsstId = _ipAsstImageKey = null; }

            }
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
