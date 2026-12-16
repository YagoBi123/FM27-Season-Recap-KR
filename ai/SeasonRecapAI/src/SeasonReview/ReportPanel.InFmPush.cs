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
    /// infm-push-v2 + infm-capurgent-v1 (54 mockmatch + 59 capurgent): main-thread consumer and reusable 6-slot renderer for POST /api/infm/push.
    /// Matches Info Card B (<c>mock/info.html</c> <c>.bc</c> 330x160) and Urgent Secretary Caption A (<c>mock/caprec.html</c> <c>.cA</c> 440w,
    /// '비서 · 긴급' #e5484d tag + r/o/y/g tone tags, thin red left edge, 1-line body + optional dim-gold '▶ next action' line,
    /// 150 ms slide-in / 200 ms slide-out, bottom &gt;= 165 above FM commentary bar, &lt;= 6 s urgent window).
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const int IpSlotCount = 6, IpMaxLines = 6, IpMaxRows = 6;
        private const int IpNoteMaxTiles = 3, IpNoteFormBars = 7, IpNoteMaxBars = 3, IpNoteMaxLinePts = 12;
        private const double IpCapSlideInSec = 0.15, IpCapSlideOutSec = 0.20, IpCapUrgentMaxSec = 6.0;
        private const float IpCapBottomFloor = 165f;
        private static readonly string[] IpPlaceIds = { "tc", "tr", "bl", "br", "c", "bc" };

        private static float IpCapSlideDist => IpPx(10f);
        private static float IpCapRestBottom => IpCapBottomFloor + IpCapSlideDist;

        private static float IpPx(float px1080) => px1080 / InFmTextK();
        private static float IpFs(float px1080, bool is720, float minFs) =>
            is720 ? Mathf.Max(px1080 / InFmTextK(), minFs) : (px1080 / InFmTextK());

        // infm-capband-v2 (54 mockmatch): broadcast subtitle width 440 actual px at 1080p (InFmTextK 0.8 -> 550 panel units).
        private static float CapBandW => PpPanelScale() < 0.74f
            ? Mathf.Max(IpPx(440f), (12f / PpPanelScale()) * 30.5f)
            : IpPx(440f);

        private readonly record struct CapKey(string Title, string Sub, string Tone, string Next,
            string Set, bool Urgent, bool Restyle, bool Folded, bool HasImg, bool Hover);

        private sealed class IpSlot
        {
            public CapKey? AppliedCap;
            public bool LightIcon;
            // The style can change independently of the next POST. Keep values only, never a JsonElement.
            public Color WornClub;
            public bool NoteOurs, NbLeadHighlight;
            public string NbLeadPlain, NbAccentTag, NbPaletteId;
            public int NbFormToday = -1;
            public readonly string[] LineTones = new string[IpMaxLines];
            public Action Close;
            public VisualElement Holder, Card, TopBand, AccentBand, HeadRow, CapBadge, TagPill, BodyRow, ImgEl, LinesWrap, RowsWrap;
            public VisualElement CapStage, CapBox, CapAvatarWrap, CapNamePill, CapTtlFill, CapNxRow;
            public Image CapNxTri;
            public Label Title, Sub, CapBadgeLbl, TagLbl, FoldLbl, CapInitLbl, CapMoreLbl, CapNxLbl;
            public double CapTtlSec = 15.0;
            public int CapLastTtlPct = -1;
            public float CapLastSlideY;
            public bool CapUrgent, CapSingleLine, CapClosing, GoalPin;
            public GoalEffectKey GoalOwner;
            public DateTime CapCloseEndAt;
            public Color CapEdgeCol, CapTagBgCol;
            public string CapNxCache, CapInitCache, CapToneCache, CapUrgentKeyCache;
            public readonly Label[] Lines = new Label[IpMaxLines];
            public readonly VisualElement[] TableRows = new VisualElement[IpMaxRows];
            public readonly Label[,] Cells = new Label[IpMaxRows, 3];
            public string Id, Kind, TagCache, TitleCache, SubCache, ImgCache, BadgeCache;
            public readonly string[] LineCache = new string[IpMaxLines];
            public readonly string[,] CellCache = new string[IpMaxRows, 3];
            public bool Keep, Visible, IsCapStyle, IsNoteStyle, IsNoteCardB; public DateTime ExpiresAt, ShownAt; public float LastAlpha = 1f;

            // infm-notecard-v2 (54 mockmatch): 330x160 fixed Card B widgets & caches (zero per-frame allocations)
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
        private bool _ipWarm;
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
        private Texture2D _ipAsstTex, _ipCapPlayGoldTex, _ipCapPlayLightTex;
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

        private static float PushCardW => Mathf.Max(304f, (12f / PpPanelScale()) * 19.6f);
        private static float PushCardH => Mathf.Max(142f, (12f / PpPanelScale()) * 9.3f);
        // infm-notecard-v2 (54 mockmatch): 330x160 actual px at 1080p (InFmTextK 0.8 -> 412.5x200 panel units), >=12 px text floor at 720p.
        private static float NoteCardBW => PpPanelScale() < 0.74f
            ? Mathf.Max(IpPx(330f), (12f / PpPanelScale()) * 25.5f)
            : IpPx(330f);
        private static float NoteCardBH => PpPanelScale() < 0.74f
            ? Mathf.Max(IpPx(160f), (12f / PpPanelScale()) * 13.0f)
            : IpPx(160f);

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
                        if (_ipSlots[i] is { } sl) _mvPush[i].Tick(this, _ipClosedMatch, sl.Visible, sl.Close);
                }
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
                    TickNoteCardBTtlBar(now);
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
            PumpPushFaceUpload();
            PumpAssistantFaceUpload();
            if (InFmPushStore.TryTake(ref _ipSeenSeq, out string raw)) ParseInFmPushBody(now, raw);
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
            if (_open) { SetAllPushSlotsDisplay(false); return; }

            var card = LiveMatch.CardNow;
            if (!card.HasValue) _ipNoteKey = _ipNoteDoneKey = null;
            bool inPlay = card.HasValue && !IsHalfTimePeriod(card.Value.Period) && !IsFullTimePeriod(card.Value.Period) && !IsShootoutOrBreak(card.Value.Period, card.Value.Min);   // cap-nopk-v1 (jacob 12-15 '승부차기화면 밑에있는거'): no 비서 caption/notes over the shoot-out
            bool goalOrScorer = _igMode != IgMode.None || _scorerShowing;
            for (int s = 0; s < IpSlotCount; s++)
            {
                var slot = _ipSlots[s];
                if (slot == null || slot.Id == null) continue;
                bool isCap = slot.Kind == "caption";
                bool canSlideOutCap = isCap && slot.Visible && inPlay && _capOn && !goalOrScorer && IsCapUrgentRestyleOn();
                if (!slot.Keep && now >= slot.ExpiresAt)
                {
                    if (canSlideOutCap && slot.LastAlpha > 0.08f && (!slot.CapClosing || now < slot.CapCloseEndAt))
                    {
                        BeginCapSlideOut(now, slot);
                        ClampCapAboveCommentaryBar(slot);
                        continue;
                    }
                    ClearPushSlot(slot); continue;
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
                bool show = (!needPlay || inPlay) && (!isCap || (_capOn && !goalOrScorer && (!InFmPushStore.WebChatOn || InFmPushStore.CapUrgentNow)));
                if (isCap && !show && slot.Visible && slot.CapUrgent && !slot.CapClosing && inPlay && _capOn && !goalOrScorer && now < slot.ExpiresAt) show = true;   // cap-calm-v1 (jacob 12-15 '빰박거리고 움직이고'): a shown urgent line stays put for its 6 s, no slide out/in on chat/urgent-window flaps   // chat-one-v1 + GPT 65: urgent 비서 lines also show in FM (≤ 6 s) with the chat up
                if (isCap)
                {
                    if (show && !slot.CapClosing)
                    {
                        bool freshShow = !slot.Visible;
                        if (freshShow) { slot.ShownAt = now; slot.LastAlpha = -1f; slot.CapLastSlideY = -999f; }
                        SetPushSlotDisplay(slot, true);
                        ClampCapAboveCommentaryBar(slot);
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
                float r = RightBesidePp(24f, tr.IsNoteCardB ? NoteCardBW : PushCardW);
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
                if (pending.Owner.HasGoal && pending.Owner != _goalEffects.Last) continue;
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

        private void ParseInFmPushBody(DateTime now, string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return;
            try
            {
                using var doc = JsonDocument.Parse(raw);
                var root = doc.RootElement;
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
                    GoalEffectKey owner = default;
                    if (IsGoalPin(item))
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
                        _ipPending[idx] = (id, now, item.Clone(), owner);
                        _ipPendingAny = true;
                    }
                    else
                    {
                        _ipPending[idx] = default;
                        BindPushSlot(now, _ipSlots[idx], id, item, kind, owner);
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
                    if (slot.Kind == "caption" && slot.Visible && pInPlay && IsCapUrgentRestyleOn() && slot.LastAlpha > 0.08f)
                        BeginCapSlideOut(now, slot);
                    else
                        ClearPushSlot(slot);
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
            var look = isCap ? PieceLook("cap") : id == "note" ? PieceLook("top") : _igLook;
            using var timer = TimeHitch(isCap ? "cap" : "push", nameof(BindPushSlot));
            slot.GoalPin = isCap && IsGoalPin(item);
            slot.GoalOwner = slot.GoalPin ? owner : default;
            slot.Keep = item.TryGetProperty("keep", out var kp) && kp.ValueKind == JsonValueKind.True;
            double ttl = item.TryGetProperty("ttl", out var tp) && tp.ValueKind == JsonValueKind.Number && tp.TryGetDouble(out double tv) && tv > 0 ? tv : (slot.Keep ? 300.0 : 10.0);
            slot.ExpiresAt = now.AddSeconds(Math.Min(600.0, ttl));

            bool ours = !item.TryGetProperty("ours", out var op) || op.ValueKind != JsonValueKind.False, isNote = slot.Id == "note";
            string rawTitle = PushString(item, "title", slot.AppliedCap?.Title ?? slot.TitleCache) ?? "";
            string sub = PushString(item, "sub", prevSub) ?? "", tag = "", title = rawTitle;
            if (isCap)
            {
                var cLook = ResolveCaptionLook();
                bool restyleOn = IsCapUrgentRestyleOn();
                bool itemUrgent = ReadCapUrgentFlag(item);
                bool isUrgent = restyleOn && itemUrgent;
                string rawTone = (PushString(item, "tone", slot.CapToneCache) ?? "").Trim().ToLowerInvariant();
                string rawNx = JsonStr(item, "nx") ?? JsonStr(item, "next") ?? JsonStr(item, "nextAction") ?? "";
                string nx = restyleOn ? CleanCapNextAction(rawNx) : "";
                if (HasForbiddenWinProb(nx)) nx = "";
                sub = StripCapInlineNextAction(sub, rawNx, nx);
                if (isUrgent)
                {
                    ttl = Math.Min(IpCapUrgentMaxSec, ttl);
                    slot.ExpiresAt = now.AddSeconds(Math.Max(0.1, ttl));
                }

                if (!isUrgent && restyleOn && slot.CapUrgent && slot.Visible && prevSub == sub && now < prevExp) isUrgent = true;   // cap-calm-v1: same line keeps its urgent look (no restyle flicker)
                string uKey = PushString(item, "urgentKey", slot.CapUrgentKeyCache) ?? "";
                bool isNewLine = prevId != id || prevSub != sub || (uKey.Length > 0 && uKey != slot.CapUrgentKeyCache) || slot.CapUrgent != isUrgent;
                slot.CapUrgent = isUrgent;
                slot.CapSingleLine = restyleOn;
                slot.CapUrgentKeyCache = uKey;
                slot.CapToneCache = rawTone;
                slot.CapClosing = false;

                if (isNewLine)
                {
                    slot.ShownAt = now;
                    slot.CapTtlSec = isUrgent ? Math.Clamp(ttl, 0.5, IpCapUrgentMaxSec) : Math.Clamp(ttl, 1.0, 600.0);
                    slot.CapLastTtlPct = -1;
                    slot.LastAlpha = -1f;
                    slot.CapLastSlideY = -999f;
                }
                else if (!isUrgent && ttl > slot.CapTtlSec)
                {
                    slot.CapTtlSec = Math.Min(600.0, ttl);
                }

                bool capFold = ((_moveOn || _uiThin) && !_moveBroken) && _mvPush[5].Folded;
                BindPushImage(slot, PushString(item, "img", "face:assistant"));
                bool hasImg = slot.ImgEl.style.display == DisplayStyle.Flex;
                Color club = cLook.ResolveClubEdge(TryGetOurClubColor());
                var key = new CapKey(title, sub, rawTone, nx, PieceId("cap"), isUrgent, restyleOn, capFold, hasImg, _uiHover);
                bool plain = (!item.TryGetProperty("lines", out var capLines) || capLines.ValueKind != JsonValueKind.Array || capLines.GetArrayLength() == 0)
                    && (!item.TryGetProperty("rows", out var capRows) || capRows.ValueKind != JsonValueKind.Array || capRows.GetArrayLength() == 0);
                if (plain && !isNewLine && slot.AppliedCap == key && SamePushClub(slot.WornClub, club)) return; // TTL/slide still animate independently.
                slot.AppliedCap = null;
                string dispName = ResolveCapNameTag(title, isUrgent);
                ApplyCaptionPalette(slot, cLook, club, capFold);
                if (slot.FoldLbl != null && slot.FoldLbl.text != dispName) slot.FoldLbl.text = dispName;

                if (slot.CapInitLbl != null)
                {
                    SetIpText(slot.CapInitLbl, ref slot.CapInitCache, ResolveCapInitial(title));
                }
                SetIpDisplay(slot.CapInitLbl, !hasImg);
                if (slot.CapNamePill != null)
                {
                    SetIpText(slot.Title, ref slot.TitleCache, dispName);
                    SetIpDisplay(slot.Title, true);
                    SetIpDisplay(slot.CapNamePill, !capFold);
                }

                ApplyCapLineMode(slot, restyleOn);
                SetIpDisplay(slot.Sub, !capFold && sub.Length > 0);
                SetIpText(slot.Sub, ref slot.SubCache, sub);

                if (slot.CapNxRow != null)
                {
                    if (slot.CapNxLbl != null) SetIpText(slot.CapNxLbl, ref slot.CapNxCache, nx);
                    SetIpDisplay(slot.CapNxRow, !capFold && nx.Length > 0);
                }

                if (slot.CapMoreLbl != null)
                {
                    SetIpDisplay(slot.CapMoreLbl, !capFold && !restyleOn && ExceedsCapThreeLines(sub));
                }
                SetIpDisplay(slot.CapStage, !capFold);
                ClampCapAboveCommentaryBar(slot);
                UpdateCapTtlBar(now, slot);
                if (plain) slot.AppliedCap = key;
            }
            else
            {
                slot.AppliedCap = null;
                slot.NoteOurs = ours;
                Color edge = ours || (isNote && !PieceStock("top")) ? look.ResolveClubEdge(TryGetOurClubColor()) : look.OpponentEdge;
                if (slot.IsCapStyle) ApplyPushKindStyle(slot, look, false);
                string ck = PushString(item, "ck", slot.NbCkCache);
                if (!string.IsNullOrWhiteSpace(ck))
                {
                    BindNoteCardBSlot(now, slot, id, item, ck.Trim().ToLowerInvariant(), ttl, ours, isNote, rawTitle, sub);
                    return;
                }
                if (slot.IsNoteCardB) ExitNoteCardBMode(slot, look);
                if (slot.IsNoteStyle != isNote)
                {
                    slot.IsNoteStyle = isNote; ApplyPushSlotFrame(slot.Card, slot.Sub);
                    slot.HeadRow.style.borderBottomWidth = new StyleFloat(!_ipBuiltThin && isNote ? 1f : 0f); slot.HeadRow.style.paddingBottom = new StyleLength(!_ipBuiltThin && isNote ? 5f : 0f);
                    float iSz = _ipBuiltThin ? (isNote ? 40f : 36f) : (isNote ? 38f : 32f);
                    slot.ImgEl.style.width = slot.ImgEl.style.height = new StyleLength(iSz); Round(slot.ImgEl, isNote ? iSz * 0.5f : 5f);
                    if (!isNote) slot.Card.style.opacity = new StyleFloat(1f);
                }
                ApplyPushFramePalette(slot, look, edge, isNote);
                if (_weblookOn) { Round(slot.ImgEl, 3.5f); slot.HeadRow.style.borderBottomWidth = new StyleFloat(_ipBuiltThin ? 0f : 1f); slot.HeadRow.style.paddingBottom = new StyleLength(_ipBuiltThin ? 0f : 4f); }
                SetIpDisplay(slot.AccentBand, isNote && !look.Modern && !_weblookOn && !_ipBuiltThin);

                int sep = isNote ? rawTitle.IndexOf(" · ", StringComparison.Ordinal) : -1;
                if (sep > 0) { tag = rawTitle.Substring(0, sep); title = rawTitle.Substring(sep + 3); } else if (isNote && rawTitle.Length > 0) tag = "중계 노트";
                if (slot.FoldLbl != null) { string ft = tag.Length > 0 ? tag : (title.Length > 0 ? title : "알림"); if (slot.FoldLbl.text != ft) slot.FoldLbl.text = ft; }
                SetIpDisplay(slot.TagPill, tag.Length > 0);
                if (tag.Length > 0) SetIpText(slot.TagLbl, ref slot.TagCache, tag);
                SetIpDisplay(slot.Title, title.Length > 0);
                SetIpText(slot.Title, ref slot.TitleCache, title);
                SetIpDisplay(slot.Sub, sub.Length > 0);
                SetIpText(slot.Sub, ref slot.SubCache, sub);

                BindPushImage(slot, PushString(item, "img", slot.ImgCache));
            }

            bool is720 = _ipBuilt720;
            int maxLines = (!isCap && is720) ? 4 : IpMaxLines;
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
                    try { lbl.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>((bold || (!isCap && ln == 0)) ? FontStyle.Bold : FontStyle.Normal); } catch (Exception) { }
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
                        string cell = ce.ValueKind == JsonValueKind.String ? PushString(ce, slot.CellCache[rn, cn]) : ce.ToString();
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
            var nk = new PushNoteKey(rawTitle, ln > 0 ? slot.LineCache[0] : "");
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
            if (_ipSlots[5] is { Kind: "caption" } cap)
            {
                cap.ImgCache = _ipAsstImageKey;
                SetPicture(cap.ImgEl, tex);
                SetIpDisplay(cap.ImgEl, true);
                SetIpDisplay(cap.CapInitLbl, false);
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
            for (int i = 0; i < IpSlotCount; i++)
            {
                if (_ipSlots[i] is not { } sl || !string.Equals(sl.ImgCache, sp, StringComparison.OrdinalIgnoreCase)) continue;
                if (sl.IsNoteCardB && sl.NbFaceImg != null)
                {
                    SetPicture(sl.NbFaceImg, tex);
                    SetIpDisplay(sl.NbFaceImg, true);
                    SetIpDisplay(sl.NbFaceIni, false);
                }
                else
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
            for (int i = 0; i < IpSlotCount; i++)
            {
                var slot = _ipSlots[i];
                if (slot?.Id == null) continue;
                bool cap = slot.Kind == "caption";
                if (cap ? !capChanged : !topChanged || slot.Id != "note") continue;
                var look = cap ? PieceLook("cap") : PieceLook("top");
                var visual = cap ? ResolveCaptionLook() : slot.IsNoteCardB ? ResolvePushWebLook() : look;
                Color club = visual.ResolveClubEdge(TryGetOurClubColor());
                if (cap)
                {
                    slot.AppliedCap = null;
                    bool folded = ((_moveOn || _uiThin) && !_moveBroken) && _mvPush[5].Folded;
                    ApplyCaptionPalette(slot, visual, club, folded);
                }
                else if (slot.IsNoteCardB)
                {
                    ApplyNotePalette(slot, visual, club, slot.NbCkCache);
                    continue;
                }
                else
                {
                    ApplyPushFramePalette(slot, look, PieceStock("top") && !slot.NoteOurs ? look.OpponentEdge : club, true);
                    SetIpDisplay(slot.AccentBand, !look.Modern && !_weblookOn && !_ipBuiltThin);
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

        // The six slots stay alive when a piece is removed. Restore the original small
        // type on unequip, and keep the 11.5 px minimum for equipped skins. At 720p
        // the shared builder already applies the higher 12 px minimum to every label.
        private static void ApplyPushSmallType(IpSlot slot, bool cap, bool stock)
        {
            float floor = stock ? 0f : 11.5f / PpPanelScale();
            StyleLength Size(float px) => new StyleLength(Mathf.Max(IpPx(px), floor));
            slot.Title.style.fontSize = Size(10.5f);
            if (cap)
            {
                slot.CapBadgeLbl.style.fontSize = Size(10.5f);
                slot.CapNxLbl.style.fontSize = Size(11.5f);
                if (slot.FoldLbl != null) slot.FoldLbl.style.fontSize = Size(10.5f);
                return;
            }
            slot.TagLbl.style.fontSize = slot.NbHeroSub.style.fontSize = slot.NbXgSub.style.fontSize = Size(10f);
            slot.Sub.style.fontSize = slot.NbLead2.style.fontSize = Size(10.5f);
            slot.NbRtCap.style.fontSize = Size(8f);
            slot.NbPgLbl.style.fontSize = Size(9.5f);
            for (int i = 0; i < IpNoteMaxBars; i++) slot.NbBarLbls[i].style.fontSize = Size(10f);
            for (int i = 0; i < IpNoteMaxTiles; i++) slot.NbTileLbls[i].style.fontSize = Size(9.5f);
        }

        private void ApplyCaptionPalette(IpSlot slot, InFmLook look, Color club, bool folded)
        {
            slot.WornClub = club;
            if (!_ipBuilt720) ApplyPushSmallType(slot, true, PieceStock("cap"));
            ResolveCapPalette(look, slot.CapUrgent, slot.CapToneCache, out Color bg, out Color fg,
                out Color signal, out Color initial);
            slot.CapTagBgCol = bg;
            slot.CapEdgeCol = signal;
            ApplyPushKindStyle(slot, look, true);
            ApplyCapFoldChrome(slot, look, folded);
            if (slot.FoldLbl != null) slot.FoldLbl.style.color = new StyleColor(look.Id == "muk" ? look.Dim : look.Text);
            slot.CapInitLbl.style.color = new StyleColor(initial);
            slot.CapNamePill.style.backgroundColor = new StyleColor(bg);
            Round(slot.CapNamePill, IpPx(look.Modern ? Mathf.Min(look.Radius, 8f) : 2f));
            slot.Title.style.color = new StyleColor(fg);
            slot.Sub.style.color = new StyleColor(look.Text);
            slot.CapNxLbl.style.color = new StyleColor(ResolveCapDimGold(look));
            slot.CapMoreLbl.style.color = new StyleColor(look.Dim);
            slot.CapTtlFill.style.backgroundColor = new StyleColor(signal);
            if (slot.LightIcon != look.Light)
            {
                slot.LightIcon = look.Light;
                var triTex = look.Light ? _ipCapPlayLightTex : _ipCapPlayGoldTex;
                if (triTex != null) SetPicture(slot.CapNxTri, triTex);
            }
        }

        private void ApplyPushFramePalette(IpSlot slot, InFmLook look, Color edge, bool note)
        {
            bool stock = !note || PieceStock("top");
            bool modern = note && look.Modern;
            bool broadcast = modern && look.Id == "bcast";
            var card = slot.Card;
            card.style.backgroundColor = new StyleColor(look.Bg);
            card.style.borderTopWidth = new StyleFloat(broadcast ? IpPx(3f) : 1f);
            card.style.borderTopColor = new StyleColor(broadcast ? look.Accent : look.Border);
            card.style.borderRightColor = card.style.borderBottomColor = new StyleColor(look.Border);
            card.style.borderLeftWidth = new StyleFloat(modern ? IpPx(4f) : _weblookOn ? 4f : 5f);
            card.style.borderLeftColor = new StyleColor(edge);
            Round(card, modern ? IpPx(look.Radius) : _weblookOn ? 3f : 6f);
            slot.AccentBand.style.backgroundColor = new StyleColor(stock ? new Color(edge.r, edge.g, edge.b, 0.35f) : edge);
            slot.ImgEl.style.backgroundColor = new StyleColor(modern ? look.Cell : look.CloseBg);
            slot.HeadRow.style.borderBottomColor = new StyleColor(look.Divider);
            slot.HeadRow.style.backgroundColor = new StyleColor(stock ? Color.clear : broadcast ? edge : modern ? look.Head : look.Bg);
            Color headerText = RelLum(edge) >= 0.179f ? Color.black : Color.white;
            Color tagBg = modern ? look.Cell : _ipBuiltThin ? (stock ? Color.clear : look.Bg) : slot.NoteOurs ? look.Accent : look.OpponentEdge;
            slot.TagPill.style.backgroundColor = new StyleColor(tagBg);
            slot.TagLbl.style.color = new StyleColor(modern ? look.Text : _ipBuiltThin ? look.Dim
                : stock ? new Color(0.07f, 0.08f, 0.11f, 1f) : RelLum(tagBg) >= 0.179f ? Color.black : Color.white);
            slot.Title.style.color = new StyleColor(broadcast ? headerText : slot.Kind == "notice" ? look.Accent : _ipBuiltThin ? look.Dim : look.Text);
            slot.Sub.style.color = new StyleColor(broadcast ? headerText : note ? look.Accent : look.Dim);
            if (slot.FoldLbl != null) slot.FoldLbl.style.color = new StyleColor(stock ? look.Dim : look.Text);
        }

        private void ApplyNotePalette(IpSlot slot, InFmLook look, Color club, string ck)
        {
            slot.WornClub = club;
            slot.NbPaletteId = PieceId("top");
            bool stock = PieceStock("top");
            if (!_ipBuilt720) ApplyPushSmallType(slot, false, stock);
            bool broadcast = look.Id == "bcast";
            Color cell = look.Modern ? look.Cell : look.CloseBg;
            cell.a = 1f;
            Color muted = stock ? Pc(138, 138, 138) : look.Modern ? look.Muted : look.Dim;
            Color secondary = stock ? Pc(154, 154, 154) : look.Dim;
            Color border = stock ? Pc(46, 46, 46) : look.Border;
            if (stock) cell = Pc(42, 42, 42);
            Color headerText = RelLum(club) >= 0.179f ? Color.black : Color.white;
            Color ink = stock ? Pc(207, 207, 207) : broadcast ? headerText : look.Text;
            var card = slot.Card;
            card.style.backgroundColor = new StyleColor(stock ? Pc(22, 22, 22) : look.Bg);
            card.style.borderTopWidth = new StyleFloat(broadcast ? IpPx(3f) : 1f);
            card.style.borderTopColor = new StyleColor(broadcast ? look.Accent : border);
            card.style.borderRightColor = card.style.borderBottomColor = new StyleColor(border);
            card.style.borderLeftWidth = new StyleFloat(IpPx(4f));
            Round(card, IpPx(look.Modern ? look.Radius : 4f));
            slot.HeadRow.style.backgroundColor = new StyleColor(stock ? Color.clear : broadcast ? club : look.Modern ? look.Head : look.Bg);
            slot.Title.style.color = new StyleColor(ink);
            slot.Sub.style.color = new StyleColor(broadcast ? ink : muted);
            if (slot.FoldLbl != null) slot.FoldLbl.style.color = new StyleColor(stock ? PieceLook("top").Dim : look.Text);
            ApplyNoteChip(slot, look, ck);

            var face = slot.NbFaceBox;
            face.style.backgroundColor = new StyleColor(cell);
            face.style.borderTopColor = face.style.borderRightColor =
                face.style.borderBottomColor = face.style.borderLeftColor = new StyleColor(club);
            Round(face, IpPx(look.Id == "orbit" ? 36f : look.Modern ? look.Radius : 4f));
            slot.NbFaceIni.style.color = slot.NbHeroName.style.color = slot.NbLead1.style.color = new StyleColor(look.Text);
            slot.NbHeroSub.style.color = slot.NbXgOpp.style.color = new StyleColor(secondary);
            slot.NbLead2.style.color = new StyleColor(stock ? muted : look.Dim);
            slot.NbRtBox.style.backgroundColor = new StyleColor(stock ? Pc(46, 125, 79) : cell);
            slot.NbRtVal.style.color = new StyleColor(stock ? Color.white : look.Accent);
            slot.NbXgOur.style.color = new StyleColor(stock ? look.Text : look.Accent);
            slot.NbRtCap.style.color = new StyleColor(stock ? new Color(1f, 1f, 1f, 0.80f) : look.Dim);
            slot.NbXgSep.style.color = slot.NbXgSub.style.color = slot.NbPgLbl.style.color = new StyleColor(muted);
            slot.NbFootRow.style.borderTopColor = new StyleColor(stock ? Pc(34, 34, 34) : look.Divider);
            slot.NbTtlTrack.style.backgroundColor = new StyleColor(cell);
            slot.NbTtlFill.style.backgroundColor = new StyleColor(look.Accent);
            for (int i = 0; i < IpNoteMaxBars; i++)
            {
                bool me = slot.NbBarMeCache[i] == 2;
                slot.NbBarFills[i].parent.style.backgroundColor = new StyleColor(stock ? Pc(34, 34, 34) : cell);
                ApplyNoteBarColors(slot, look, i, me);
            }
            for (int i = 0; i < IpNoteMaxTiles; i++)
            {
                var tile = slot.NbTiles[i];
                tile.style.backgroundColor = new StyleColor(stock ? Pc(29, 29, 29) : cell);
                tile.style.borderTopColor = tile.style.borderRightColor =
                    tile.style.borderBottomColor = tile.style.borderLeftColor = new StyleColor(stock ? cell : look.Border);
                Round(tile, IpPx(look.Modern ? Mathf.Min(look.Radius, 7f) : 3f));
                slot.NbTileLbls[i].style.color = new StyleColor(secondary);
                slot.NbTileVals[i].style.color = new StyleColor(stock ? look.Text : look.Accent);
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
            Color cell = look.Modern ? look.Cell : look.CloseBg;
            cell.a = 1f;
            bool special = ck == "hero" || ck == "record" || ck == "xg";
            bool stock = PieceStock("top");
            Color chip = special ? look.Accent : cell;
            if (stock && ck == "xg") chip = Pc(106, 162, 255);
            else if (stock && !special) chip = Pc(44, 47, 54);
            slot.Card.style.borderLeftColor = new StyleColor(stock && ck == "xg" ? chip : slot.WornClub);
            slot.TagPill.style.backgroundColor = new StyleColor(chip);
            slot.TagLbl.style.color = new StyleColor(!special ? look.Text : stock ? Pc(20, 16, 10)
                : RelLum(chip) >= 0.179f ? Color.black : Color.white);
            Round(slot.TagPill, IpPx(look.Modern ? Mathf.Min(look.Radius, 8f) : 2f));
        }

        private static Color NoteFormColor(InFmLook look) =>
            look.Id == "muk" ? Pc(61, 75, 92) : look.Modern ? look.Muted : look.Dim;

        private static void ApplyNoteBarColors(IpSlot slot, InFmLook look, int i, bool me)
        {
            bool stock = look.Id == "muk";
            Color muted = stock ? (i == 2 ? Pc(68, 68, 68) : Pc(85, 85, 85)) : look.Modern ? look.Muted : look.Dim;
            slot.NbBarFills[i].style.backgroundColor = new StyleColor(me ? look.Accent : muted);
            slot.NbBarLbls[i].style.color = new StyleColor(me ? look.Accent : stock ? Pc(207, 207, 207) : look.Dim);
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
                ? (look.Light ? new Color(0.11f, 0.48f, 0.27f, 1f) : new Color(0.32f, 0.86f, 0.54f, 1f))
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
                var slot = new IpSlot();
                var holder = slot.Holder = new VisualElement { pickingMode = PickingMode.Ignore };
                holder.style.position = new StyleEnum<Position>(Position.Absolute);
                holder.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                if (place == "tr") { holder.style.right = new StyleLength(24f); holder.style.top = new StyleLength(148f); holder.style.alignItems = new StyleEnum<Align>(Align.FlexEnd); }
                else if (place == "bl") { holder.style.left = new StyleLength(24f); holder.style.bottom = new StyleLength(110f); holder.style.alignItems = new StyleEnum<Align>(Align.FlexStart); }
                else if (place == "br") { holder.style.right = new StyleLength(24f); holder.style.bottom = new StyleLength(110f); holder.style.alignItems = new StyleEnum<Align>(Align.FlexEnd); }
                else if (place == "bc") { holder.style.left = holder.style.right = new StyleLength(0f); holder.style.bottom = new StyleLength(IpCapRestBottom);   /* cap-lift-v1 + capurgent-v1: resting bottom 165 + slideDist so animated bottom >= 165 always */ holder.style.alignItems = new StyleEnum<Align>(Align.Center); }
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
                // Compile the caption subtree only if this position actually needs it.
                IEnumerable<(string Piece, string Op)> CaptionSteps()
                {
                    // caprec.html .cA: 440w total, 46x46 circle w/ 3px #f2b134 ring overlapping top-left corner by 14px (margin-right:-14px -> 32px outside + 14px inside),
                    // Stock keeps the configured 0.94 alpha and square left corners. Worn palettes use an opaque box.
                    // .nm pill top -11px, left 18px (from .bx), #f2b134 bg, #14100a fg, 10.5px weight 900, pad 1px 7px, radius 2px,
                    // .tx 13px line-height 1.4 max 3 lines, .pr bottom 2px #f2b134.
                    EnsureCapPlayIcons();
                    yield return ("cap", "BakeIcons");
                    var cLook = ResolveCaptionLook();
                    Color capRed = PieceStock("cap") ? Pc(229, 72, 77) : cLook.CancelEdge;
                    Color dimGold = ResolveCapDimGold(cLook);
                    float capW = CapBandW;
                    float avSz = is720 ? Mathf.Max(IpPx(46f), minFs * 2.65f) : IpPx(46f);
                    float avOutside = avSz - IpPx(14f); // 32 px @ 1080p so 46 px avatar overlaps box left edge by 14 px (caprec.html margin-right:-14px)
                    float avBorder = IpPx(2.5f);
                    float thinRedEdge = IpPx(2f);
                    float capNameFs = IpFs(10.5f, is720, minFs);
                    float capBodyFs = IpFs(13f, is720, minFs);
                    float capNxFs = IpFs(11.5f, is720, minFs);
                    float capLineH = capBodyFs * 1.4f;
                    float pillLift = is720 ? Mathf.Max(IpPx(11f), capNameFs * 0.92f) : IpPx(11f);
                    float boxPadTop = is720 ? Mathf.Max(IpPx(8f), capNameFs * 0.62f) : IpPx(8f);

                    slot.IsCapStyle = true;
                    slot.CapSingleLine = true;
                    slot.CapEdgeCol = capRed;
                    slot.CapTagBgCol = capRed;
                    card.style.width = card.style.minWidth = card.style.maxWidth = new StyleLength(capW);
                    card.style.height = new StyleLength(StyleKeyword.Auto);
                    card.style.overflow = new StyleEnum<Overflow>(Overflow.Visible);
                    card.style.backgroundColor = new StyleColor(Color.clear);
                    card.style.borderTopWidth = card.style.borderRightWidth = card.style.borderBottomWidth = card.style.borderLeftWidth = new StyleFloat(0f);
                    Pad(card, 0f, 0f);

                    slot.TopBand = new VisualElement { pickingMode = PickingMode.Ignore };
                    slot.TopBand.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                    slot.CapBadge = new VisualElement { pickingMode = PickingMode.Ignore };
                    slot.CapBadge.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                    slot.CapBadgeLbl = GoalLabel("비서 · 긴급", capNameFs, capRed, bold: true);
                    yield return ("cap", "BuildBadge");
                    slot.CapBadge.Add(slot.CapBadgeLbl);

                    var stage = slot.CapStage = new VisualElement { pickingMode = PickingMode.Ignore };
                    stage.style.position = new StyleEnum<Position>(Position.Relative);
                    stage.style.paddingLeft = new StyleLength(avOutside);
                    stage.style.marginTop = new StyleLength(pillLift);
                    stage.style.overflow = new StyleEnum<Overflow>(Overflow.Visible);

                    var box = slot.CapBox = new VisualElement { pickingMode = PickingMode.Ignore };
                    box.style.position = new StyleEnum<Position>(Position.Relative);
                    box.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
                    Try(() => box.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                    box.style.minHeight = new StyleLength(IpPx(36f));
                    Color boxBg = CaptionBoxBg(cLook);
                    box.style.backgroundColor = new StyleColor(boxBg);
                    box.style.borderTopWidth = box.style.borderRightWidth = box.style.borderBottomWidth = new StyleFloat(0f);
                    box.style.borderLeftWidth = new StyleFloat(thinRedEdge);
                    box.style.borderLeftColor = new StyleColor(capRed);
                    if (_clip) box.style.overflow = _hidden;
                    box.style.borderTopLeftRadius = box.style.borderBottomLeftRadius = new StyleLength(0f);
                    box.style.borderTopRightRadius = box.style.borderBottomRightRadius = new StyleLength(IpPx(4f));
                    box.style.paddingLeft = new StyleLength(IpPx(22f));
                    box.style.paddingRight = new StyleLength(thin && !_uiHover ? thinRight : IpPx(10f));
                    box.style.paddingTop = new StyleLength(boxPadTop);
                    box.style.paddingBottom = new StyleLength(IpPx(7f));

                    var head = slot.HeadRow = new VisualElement { pickingMode = PickingMode.Ignore };
                    head.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                    head.style.alignItems = new StyleEnum<Align>(Align.Center);
                    Try(() => head.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd));
                    head.style.display = new StyleEnum<DisplayStyle>(!thin && _moveOn ? DisplayStyle.Flex : DisplayStyle.None);
                    box.Add(head);

                    slot.Sub = GoalLabel("", capBodyFs, cLook.Text, bold: false);
                    slot.Sub.style.maxHeight = new StyleLength(Mathf.Ceil(capLineH * 1.18f));
                    slot.Sub.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
                    Try(() => slot.Sub.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));
                    if (_wrap) Try(() => slot.Sub.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap));
                    yield return ("cap", "BuildText");
                    box.Add(slot.Sub);

                    // Optional '▶ next action' row (`nx` from 비서 feed, dim gold, zero height when absent)
                    var nxRow = slot.CapNxRow = new VisualElement { pickingMode = PickingMode.Ignore };
                    nxRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                    nxRow.style.alignItems = new StyleEnum<Align>(Align.Center);
                    nxRow.style.marginTop = new StyleLength(IpPx(2f));
                    nxRow.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                    float triSz = IpPx(8.5f);
                    var nxTri = slot.CapNxTri = new Image { pickingMode = PickingMode.Ignore };
                    nxTri.style.width = nxTri.style.height = new StyleLength(triSz);
                    nxTri.style.marginRight = new StyleLength(IpPx(4.5f));
                    nxTri.style.flexShrink = new StyleFloat(0f);
                    slot.LightIcon = cLook.Light;
                    var initTriTex = cLook.Light ? _ipCapPlayLightTex : _ipCapPlayGoldTex;
                    if (initTriTex != null) SetPicture(nxTri, initTriTex);

                    var nxLbl = slot.CapNxLbl = GoalLabel("", capNxFs, dimGold, bold: true);
                    nxLbl.style.flexGrow = nxLbl.style.flexShrink = new StyleFloat(1f);
                    nxLbl.style.minWidth = new StyleLength(0f);
                    nxLbl.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
                    Try(() => nxLbl.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));
                    if (_wrap) Try(() => nxLbl.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap));

                    nxRow.Add(nxTri);
                    nxRow.Add(nxLbl);
                    box.Add(nxRow);

                    slot.CapMoreLbl = GoalLabel("…", capBodyFs, cLook.Dim, bold: true);
                    slot.CapMoreLbl.style.marginTop = new StyleLength(-1f);
                    slot.CapMoreLbl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                    yield return ("cap", "BuildNx");
                    box.Add(slot.CapMoreLbl);

                    slot.LinesWrap = new VisualElement { pickingMode = PickingMode.Ignore };
                    slot.LinesWrap.style.marginTop = new StyleLength(IpPx(3f));
                    slot.LinesWrap.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                    for (int i = 0; i < IpMaxLines; i++)
                    {
                        var lbl = slot.Lines[i] = GoalLabel("", capBodyFs, cLook.Text, bold: false);
                        if (i > 0) lbl.style.marginTop = new StyleLength(IpPx(2f));
                        lbl.style.overflow = new StyleEnum<Overflow>(Overflow.Visible);
                        Try(() => lbl.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip));
                        lbl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                        slot.LinesWrap.Add(lbl);
                        if (_wrap) Try(() => lbl.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal));
                    }
                    box.Add(slot.LinesWrap);

                    var ttlFill = slot.CapTtlFill = new VisualElement { pickingMode = PickingMode.Ignore };
                    ttlFill.style.position = new StyleEnum<Position>(Position.Absolute);
                    ttlFill.style.right = new StyleLength(0f);   // cap-ttl-v1: shrink toward the right end, so the last second is no stray red stub under the photo
                    ttlFill.style.bottom = new StyleLength(0f);
                    ttlFill.style.height = new StyleLength(IpPx(2f));
                    ttlFill.style.width = new StyleLength(new Length(100f, LengthUnit.Percent));
                    ttlFill.style.backgroundColor = new StyleColor(capRed);
                    box.Add(ttlFill);
                    yield return ("cap", "BuildStage");
                    stage.Add(box);

                    // Top-straddling name pill ('비서 · 긴급' red #e5484d urgent / r,o,y,g tone / yellow non-urgent, top: -11px, left: 18px from .bx)
                    var pill = slot.CapNamePill = new VisualElement { pickingMode = PickingMode.Ignore };
                    pill.style.position = new StyleEnum<Position>(Position.Absolute);
                    pill.style.left = new StyleLength(avOutside + IpPx(18f));
                    pill.style.top = new StyleLength(-pillLift);
                    pill.style.backgroundColor = new StyleColor(capRed);
                    Round(pill, IpPx(2f));
                    Pad(pill, IpPx(7f), IpPx(1f));
                    slot.Title = GoalLabel("비서 · 긴급", capNameFs, Color.white, bold: true);
                    pill.Add(slot.Title);
                    yield return ("cap", "BuildTag");
                    stage.Add(pill);

                    // 46x46 avatar circle straddling the upper-left corner of CapBox
                    var avWrap = slot.CapAvatarWrap = new VisualElement { pickingMode = PickingMode.Ignore };
                    avWrap.style.position = new StyleEnum<Position>(Position.Absolute);
                    avWrap.style.left = new StyleLength(0f);
                    avWrap.style.top = new StyleLength(-IpPx(6f));
                    avWrap.style.width = avWrap.style.height = new StyleLength(avSz);
                    avWrap.style.backgroundColor = new StyleColor(CaptionAvatarBg(cLook));
                    avWrap.style.borderTopWidth = avWrap.style.borderRightWidth = avWrap.style.borderBottomWidth = avWrap.style.borderLeftWidth = new StyleFloat(avBorder);
                    avWrap.style.borderTopColor = avWrap.style.borderRightColor = avWrap.style.borderBottomColor = avWrap.style.borderLeftColor = new StyleColor(capRed);
                    avWrap.style.alignItems = new StyleEnum<Align>(Align.Center);
                    Try(() => avWrap.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                    if (_clip) avWrap.style.overflow = _hidden;
                    Round(avWrap, avSz * 0.5f);

                    float innerAvSz = Mathf.Max(20f, avSz - IpPx(3f) * 2f);
                    slot.ImgEl = new Image { pickingMode = PickingMode.Ignore };
                    slot.ImgEl.style.width = slot.ImgEl.style.height = new StyleLength(innerAvSz);
                    Round(slot.ImgEl, innerAvSz * 0.5f);
                    slot.ImgEl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                    slot.CapInitLbl = GoalLabel("비", IpFs(15f, is720, minFs), PieceStock("cap") ? Pc(255, 148, 152) : cLook.Text, bold: true);
                    Try(() => slot.CapInitLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                    avWrap.Add(slot.ImgEl);
                    avWrap.Add(slot.CapInitLbl);
                    yield return ("cap", "BuildAvatar");
                    stage.Add(avWrap);

                    Action<bool> onCapFold = f => {
                        slot.Card.style.height = new StyleLength(StyleKeyword.Auto);
                        ApplyCapFoldChrome(slot, ResolveCaptionLook(), f);
                        SetIpDisplay(slot.CapStage, !f);
                        SetIpDisplay(slot.Sub, !f && !string.IsNullOrEmpty(slot.SubCache));
                        SetIpDisplay(slot.CapNxRow, !f && !string.IsNullOrEmpty(slot.CapNxCache));
                        SetIpDisplay(slot.CapMoreLbl, !f && !slot.CapSingleLine && ExceedsCapThreeLines(slot.SubCache));
                        SetIpDisplay(slot.LinesWrap, !f && !string.IsNullOrEmpty(slot.LineCache[0]));
                        SetIpDisplay(slot.RowsWrap, !f && !string.IsNullOrEmpty(slot.CellCache[0, 0]));
                    };
                    card.Add(stage);
                    if (thin)
                    {
                        var bar = _mvPush[s].BuildHandleBar(this, holder, card, cLook, "비서 · 긴급", false, CentreX(capW), 840f, capW, onCapFold);
                        _mvPush[s].HideGrip();   // cap-grip-v1 (jacob 20:35 '비서 이상한거'): the 3 px grip line ran over the name tab
                        if (bar.childCount > 0 && bar.ElementAt(0)?.TryCast<Label>() is { } fl) { slot.FoldLbl = fl; fl.style.fontSize = new StyleLength(capNameFs); }
                        card.Add(bar);
                    }
                    else if (_moveOn) _mvPush[s].AttachHeader(this, head, holder, card, cLook, false, CentreX(capW), 840f, capW, onCapFold);
                    yield return ("cap", "BuildHandle");
                }
                if (place == "bc")
                {
                    foreach (var step in CaptionSteps()) yield return step;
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
                        slot.Card.style.height = f || slot.IsCapStyle ? new StyleLength(StyleKeyword.Auto) : new StyleLength(slot.IsNoteCardB ? NoteCardBH : cardH);
                        if (thin) SetIpDisplay(slot.HeadRow, !f && (!string.IsNullOrEmpty(slot.TagCache) || !string.IsNullOrEmpty(slot.TitleCache) || !string.IsNullOrEmpty(slot.SubCache)));
                        if (slot.IsNoteCardB)
                        {
                            SetIpDisplay(slot.NbBody, !f);
                            SetIpDisplay(slot.BodyRow, false);
                            SetIpDisplay(slot.RowsWrap, false);
                        }
                        else
                        {
                            SetIpDisplay(slot.NbBody, false);
                            SetIpDisplay(slot.BodyRow, !f && (!string.IsNullOrEmpty(slot.LineCache[0]) || !string.IsNullOrEmpty(slot.ImgCache)));
                            SetIpDisplay(slot.RowsWrap, !f && !string.IsNullOrEmpty(slot.CellCache[0, 0]));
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
                    yield return (s == 5 ? "cap" : "push", "BuildTableRow");
                }
                card.Add(slot.RowsWrap);
                holder.Add(card);
                // Preserve the original stacking order even if a menu notification built out of order.
                int before = 0;
                for (int i = 0; i < s; i++) if (_ipSlots[i] != null) before++;
                _ipRoot.Insert(before, holder);
                slot.Close = () => ClearPushSlot(slot);
                _ipSlots[s] = slot;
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

        private void ApplyPushSlotFrame(VisualElement card, Label sub)
        {
            float w = PushCardW, h = PushCardH;
            card.style.width = card.style.minWidth = card.style.maxWidth = new StyleLength(w);
            card.style.height = new StyleLength(h);
            if (_clip) card.style.overflow = _hidden;
            if (sub != null)
            {
                sub.style.maxHeight = new StyleLength(Mathf.Max(42f, 12f / PpPanelScale() * 2.6f));
                if (_wrap) try { sub.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal); } catch (Exception) { }
                if (_clip) sub.style.overflow = _hidden;
            }
        }

        private void ApplyPushKindStyle(IpSlot slot, InFmLook look, bool isCap)
        {
            float minFs = 12f / PpPanelScale(), tagFs = Mathf.Max(15f, minFs);
            if (isCap)
            {
                slot.IsCapStyle = true;
                float capW = CapBandW;
                Color edgeCol = slot.CapEdgeCol;
                float avRingW = slot.CapUrgent ? IpPx(2.5f) : IpPx(3f);
                slot.Card.style.width = slot.Card.style.minWidth = slot.Card.style.maxWidth = new StyleLength(capW);
                slot.Card.style.height = new StyleLength(StyleKeyword.Auto);
                if (slot.CapBox != null)
                {
                    var box = slot.CapBox;
                    box.style.backgroundColor = new StyleColor(CaptionBoxBg(look));
                    box.style.borderLeftWidth = new StyleFloat(IpPx(look.Modern ? 4f : slot.CapUrgent ? 2f : 3f));
                    box.style.borderLeftColor = new StyleColor(look.Modern ? slot.WornClub : edgeCol);
                    box.style.borderTopWidth = new StyleFloat(look.Id == "bcast" ? IpPx(3f) : 0f);
                    box.style.borderTopColor = new StyleColor(look.Accent);
                    Round(box, IpPx(look.Modern ? look.Radius : 4f));
                    if (PieceStock("cap")) box.style.borderTopLeftRadius = box.style.borderBottomLeftRadius = new StyleLength(0f);
                    float capNameFs = IpFs(10.5f, _ipBuilt720, minFs);
                    float padTop = _ipBuilt720 ? Mathf.Max(IpPx(slot.CapSingleLine ? 8f : 9f), capNameFs * 0.62f) : IpPx(slot.CapSingleLine ? 8f : 9f);
                    slot.CapBox.style.minHeight = new StyleLength(IpPx(slot.CapSingleLine ? 36f : 40f));
                    slot.CapBox.style.paddingTop = new StyleLength(padTop);
                    slot.CapBox.style.paddingRight = new StyleLength(_ipBuiltThin && !_uiHover ? ThinBtnClearRight() : IpPx(10f));
                }
                if (slot.CapAvatarWrap != null)
                {
                    slot.CapAvatarWrap.style.backgroundColor = new StyleColor(CaptionAvatarBg(look));
                    slot.CapAvatarWrap.style.borderTopWidth = slot.CapAvatarWrap.style.borderRightWidth =
                        slot.CapAvatarWrap.style.borderBottomWidth = slot.CapAvatarWrap.style.borderLeftWidth = new StyleFloat(avRingW);
                    slot.CapAvatarWrap.style.borderTopColor = slot.CapAvatarWrap.style.borderRightColor =
                        slot.CapAvatarWrap.style.borderBottomColor = slot.CapAvatarWrap.style.borderLeftColor = new StyleColor(edgeCol);
                }
            }
            else if (slot.IsCapStyle && slot.CapStage == null)
            {
                slot.IsCapStyle = false;
                Round(slot.Card, _weblookOn ? 3f : 6f); Pad(slot.Card, _weblookOn ? 10f : 12f, _ipBuiltThin ? 6f : 8f);
                slot.ImgEl.style.width = slot.ImgEl.style.height = new StyleLength(_ipBuiltThin ? 36f : 32f); Round(slot.ImgEl, 4f);
                slot.Title.style.fontSize = new StyleLength(_ipBuiltThin ? tagFs : Mathf.Max(16.5f, minFs));
                slot.Sub.style.fontSize = new StyleLength(tagFs); slot.Sub.style.marginTop = new StyleLength(1f);
                try { slot.Sub.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis); } catch (Exception) { }
                if (_wrap) try { slot.Sub.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap); } catch (Exception) { }
                ApplyPushSlotFrame(slot.Card, slot.Sub);
                try { slot.Sub.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Normal); } catch (Exception) { }
                SetIpDisplay(slot.TopBand, false); SetIpDisplay(slot.CapBadge, false);
                if (slot.LastAlpha != 1f) { slot.LastAlpha = 1f; slot.Card.style.opacity = new StyleFloat(1f); }
            }
        }

        private bool IsCapUrgentRestyleOn() =>
            InFmExtraOn("capurgent") && InFmCfg.HasJson && InFmCfg.GetStr("cap", "urgent", "off") == "on";   // urgent-off-v1 (jacob 12-16 '비서 긴급도 디폴트는 꺼놓자'): the urgent look (red tag, slide, sticky) only when 설정 says 켜기; the lines still show as normal 비서 captions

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

        private void ResolveCapPalette(InFmLook look, bool isUrgent, string rawTone,
            out Color tagBg, out Color tagFg, out Color edgeCol, out Color initCol)
        {
            Color urgentRed = look.Modern ? look.CancelEdge : Pc(229, 72, 77);
            Color defYellow = look.Accent;
            char tk = !string.IsNullOrEmpty(rawTone) ? rawTone[0] : (isUrgent ? 'r' : 'y');
            switch (tk)
            {
                case 'r':
                    tagBg = urgentRed;
                    break;
                case 'o':
                case 'w': // orange / warn
                    tagBg = Pc(240, 130, 36); // #f08224
                    break;
                case 'g':
                    tagBg = Pc(27, 138, 75); // #1b8a4b
                    break;
                case 'y':
                default:
                    tagBg = defYellow;
                    break;
            }
            if (look.Modern && isUrgent) tagBg = urgentRed;
            tagFg = PieceStock("cap") ? (tk == 'r' || tk == 'g' ? Color.white : Pc(20, 16, 10))
                : RelLum(tagBg) >= 0.179f ? Color.black : Color.white;
            edgeCol = isUrgent ? urgentRed : tagBg;
            initCol = look.Modern ? look.Text : isUrgent || tk == 'r' ? Pc(255, 148, 152) : tk == 'g' ? Pc(127, 224, 165) : tagBg;
        }

        private static Color ResolveCapDimGold(InFmLook look) =>
            look.Modern ? look.Accent : look.Light ? Pc(122, 86, 16) : Pc(201, 154, 62); // #c99a3e dim gold on dark (7.29:1), #7a5610 on paper/day

        private static string ResolveCapNameTag(string rawTitle, bool isUrgent)
        {
            string cfg = InFmCfg.HasJson ? InFmCfg.GetStr("cap", "name", null) : null;
            string nm = !string.IsNullOrWhiteSpace(cfg) ? cfg.Trim() : (rawTitle ?? "").Trim();
            if (isUrgent)
            {
                if (nm.EndsWith("긴급", StringComparison.Ordinal)) return nm;
                if (nm.Length == 0 || string.Equals(nm, "비서", StringComparison.Ordinal) || string.Equals(nm, "비서 카리나", StringComparison.Ordinal))
                    return "비서 · 긴급";
                string baseNm = nm.StartsWith("비서", StringComparison.Ordinal) ? nm : "비서 " + nm;
                return baseNm + " · 긴급";
            }
            // Non-urgent fallback (only shown when no web chat)
            if (nm.Length == 0 || string.Equals(nm, "비서", StringComparison.Ordinal)) return "비서 카리나";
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

        private void ApplyCapLineMode(IpSlot slot, bool singleLine)
        {
            if (slot?.Sub == null) return;
            float minFs = 12f / PpPanelScale();
            float capBodyFs = IpFs(13f, _ipBuilt720, minFs);
            float capLineH = capBodyFs * 1.4f;
            slot.Sub.style.maxHeight = new StyleLength(Mathf.Ceil(capLineH * (singleLine ? 1.18f : 3.08f)));
            try { slot.Sub.style.textOverflow = new StyleEnum<TextOverflow>(singleLine ? TextOverflow.Ellipsis : TextOverflow.Clip); } catch (Exception) { }
            if (_wrap) try { slot.Sub.style.whiteSpace = new StyleEnum<WhiteSpace>(singleLine ? WhiteSpace.NoWrap : WhiteSpace.Normal); } catch (Exception) { }
        }

        private void EnsureCapPlayIcons()
        {
            if (_ipCapPlayGoldTex == null) _ipCapPlayGoldTex = BakeCapPlayIcon(Pc(201, 154, 62));   // #c99a3e dim gold
            if (_ipCapPlayLightTex == null) _ipCapPlayLightTex = BakeCapPlayIcon(Pc(122, 86, 16)); // #7a5610 light-skin dim gold
        }

        private Texture2D BakeCapPlayIcon(Color col)
        {
            const int w = 12, h = 12;
            var pixels = new byte[w * h * 4];
            byte r = (byte)Mathf.RoundToInt(col.r * 255f), g = (byte)Mathf.RoundToInt(col.g * 255f), b = (byte)Mathf.RoundToInt(col.b * 255f);
            for (int y = 0; y < h; y++)
            {
                for (int x = 0; x < w; x++)
                {
                    float px = x - 1.5f;
                    if (px < -0.4f || px > 8.6f) continue;
                    float halfH = Mathf.Max(0f, (8.4f - px) * 0.54f);
                    float dy = Mathf.Abs(y - 5.5f);
                    if (dy > halfH + 0.55f) continue;
                    float aa = Mathf.Clamp01(halfH + 0.55f - dy) * Mathf.Clamp01(px + 0.5f);
                    int idx = (y * w + x) * 4;
                    pixels[idx] = r; pixels[idx + 1] = g; pixels[idx + 2] = b;
                    pixels[idx + 3] = (byte)Mathf.RoundToInt(aa * 255f);
                }
            }
            var tex = UploadPicture(null, new ArtworkPixels(w, h, pixels), new System.IO.InvalidDataException("cap-play"));
            if (tex != null) { tex.wrapMode = TextureWrapMode.Clamp; tex.filterMode = FilterMode.Bilinear; }
            return tex;
        }

        private static bool ExceedsCapThreeLines(string text)
        {
            if (string.IsNullOrEmpty(text)) return false;
            int units = 0;
            for (int i = 0; i < text.Length; i++)
            {
                char c = text[i];
                if (c == (char)10) units += 34;
                else units += c > 127 ? 2 : 1;
            }
            return units > 204;
        }

        private void ApplyCapFoldChrome(IpSlot slot, InFmLook look, bool folded)
        {
            if (slot?.Card == null) return;
            if (folded)
            {
                slot.Card.style.backgroundColor = new StyleColor(PieceStock("cap") ? Pc(18, 18, 18, 0.94f) : look.Bg);
                slot.Card.style.borderRightWidth = slot.Card.style.borderBottomWidth = new StyleFloat(1f);
                slot.Card.style.borderRightColor = slot.Card.style.borderBottomColor = new StyleColor(look.Border);
                slot.Card.style.borderTopWidth = new StyleFloat(look.Id == "bcast" ? IpPx(3f) : 1f);
                slot.Card.style.borderTopColor = new StyleColor(look.Id == "bcast" ? look.Accent : look.Border);
                slot.Card.style.borderLeftWidth = new StyleFloat(IpPx(look.Modern ? 4f : slot.CapUrgent ? 2f : 3f));
                slot.Card.style.borderLeftColor = new StyleColor(look.Modern ? slot.WornClub : slot.CapEdgeCol);
                Round(slot.Card, IpPx(look.Modern ? look.Radius : 4f));
                Pad(slot.Card, IpPx(10f), IpPx(4f));
            }
            else
            {
                slot.Card.style.backgroundColor = new StyleColor(Color.clear);
                slot.Card.style.borderTopWidth = slot.Card.style.borderRightWidth = slot.Card.style.borderBottomWidth = slot.Card.style.borderLeftWidth = new StyleFloat(0f);
                Round(slot.Card, 0f);
                Pad(slot.Card, 0f, 0f);
            }
        }

        private void ClampCapAboveCommentaryBar(IpSlot slot)
        {
            if (slot?.Holder == null) return;
            bool hasCustom = ((_moveOn || _uiThin) && !_moveBroken) && _mvPush[5].HasCustomPos;
            if (!hasCustom)
            {
                float restBot = IsCapUrgentRestyleOn() ? IpCapRestBottom : IpCapBottomFloor;
                slot.Holder.style.bottom = new StyleLength(restBot);
                return;
            }
            if (slot.Card == null) return;
            var wb = slot.Card.worldBound;
            if (wb.height <= 1f) return;
            float refH = Screen.height / PpPanelScale();
            float slidePad = IsCapUrgentRestyleOn() ? IpCapSlideDist : 0f;
            float maxBottomY = refH - IpCapBottomFloor - slidePad;
            if (wb.yMax > maxBottomY)
            {
                float curTop = _mvPush[5].PosY;
                float clampedTop = Mathf.Max(0f, curTop - (wb.yMax - maxBottomY));
                slot.Holder.style.top = new StyleLength(clampedTop);
            }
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

        private static void UpdateCapTtlBar(DateTime now, IpSlot slot)
        {
            if (slot?.CapTtlFill == null) return;
            int pct;
            if (slot.Keep) pct = 100;
            else
            {
                double dur = slot.CapTtlSec > 0.2 ? slot.CapTtlSec : (slot.CapUrgent ? IpCapUrgentMaxSec : 15.0);
                DateTime effEnd = slot.CapClosing ? slot.CapCloseEndAt : ResolveCapEffectiveEnd(slot);
                double remShown = dur - (now - slot.ShownAt).TotalSeconds;
                double remExp = (effEnd - now).TotalSeconds;
                double rem = remExp < dur - 0.15 ? Math.Min(remShown, remExp) : remShown;
                pct = Mathf.Clamp(Mathf.RoundToInt((float)(rem / dur) * 100f), 0, 100);
            }
            if (pct != slot.CapLastTtlPct)
            {
                slot.CapLastTtlPct = pct;
                slot.CapTtlFill.style.width = new StyleLength(new Length(pct, LengthUnit.Percent));
            }
        }

        private void AnimatePushCaption(DateTime now)
        {
            var slot = _ipSlots[5];
            if (slot == null || !slot.Visible || slot.Kind != "caption") return;
            bool slideOn = IsCapUrgentRestyleOn();
            double dur = slot.CapTtlSec > 0.2 ? slot.CapTtlSec : (slot.CapUrgent ? IpCapUrgentMaxSec : 15.0);
            double inAge = Math.Max(0.0, (now - slot.ShownAt).TotalSeconds);
            DateTime effEnd = slot.CapClosing ? slot.CapCloseEndAt : ResolveCapEffectiveEnd(slot);
            double remShown = dur - inAge;
            double remExp = (effEnd - now).TotalSeconds;
            double rem = slot.Keep && !slot.CapClosing ? 99.0 : (slot.CapClosing ? remExp : (remExp < dur - 0.15 ? Math.Min(remShown, remExp) : remShown));

            if (!slot.Keep && rem <= 0.0)
            {
                ClearPushSlot(slot);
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
            UpdateCapTtlBar(now, slot);
        }

        private bool AnyPushSlotVisible() { for (int i = 0; i < IpSlotCount; i++) if (_ipSlots[i] != null && _ipSlots[i].Visible) return true; return false; }
        private void ClearAllPushSlots() { for (int i = 0; i < IpSlotCount; i++) if (_ipSlots[i] != null) ClearPushSlot(_ipSlots[i]); }
        private void SetAllPushSlotsDisplay(bool show) { for (int i = 0; i < IpSlotCount; i++) if (_ipSlots[i] != null && _ipSlots[i].Id != null) SetPushSlotDisplay(_ipSlots[i], show); }
        private void ClearPushSlot(IpSlot slot)
        {
            bool wasCap = slot.Kind == "caption";
            slot.AppliedCap = null;
            slot.Id = slot.Kind = null;
            slot.GoalPin = slot.Keep = slot.CapClosing = slot.CapUrgent = false;
            slot.GoalOwner = default;
            slot.CapUrgentKeyCache = slot.CapToneCache = null;
            if (wasCap) ApplyCapSlideOffset(slot, 0f);
            SetPushSlotDisplay(slot, false);
        }

        private void SetPushSlotDisplay(IpSlot slot, bool show) { if (slot.Holder == null || slot.Visible == show) return; slot.Visible = show; if (!show) for (int i = 0; i < IpSlotCount; i++) if (ReferenceEquals(_ipSlots[i], slot)) _mvPush[i].ClearHot(); slot.Holder.style.display = new StyleEnum<DisplayStyle>(show ? DisplayStyle.Flex : DisplayStyle.None); }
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

        // ── infm-notecard-v2 (54 mockmatch): 정보창 카드 B (mock/info.html .bc 330x160 고정 틀) ──
        private InFmLook ResolvePushWebLook() => PieceStock("top") ? InFmLook.StockWeb : PieceLook("top");
        private InFmLook ResolveCaptionLook() => PieceStock("cap") ? InFmLook.StockWeb : PieceLook("cap");
        private static Color CaptionBoxBg(InFmLook look) => look.Id == "muk" ? CfgBg(Pc(18, 18, 18, 0.94f), "cap") : look.Bg;
        private static Color CaptionAvatarBg(InFmLook look) => look.Id == "muk" ? Pc(42, 42, 42) : look.Modern ? look.Cell : look.Bg;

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

            // 1. Hero row (.bc .main: padding 3px 9px; gap 9px; 44x44 face w/ 2px club border; 16px bold name; 10px #9a9a9a meta; #2e7d4f rating box 18px/8px)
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

            // 2. Lead lines block (info.html B2: padding 2px 9px 0, 15px bold title w/ #f2b134 highlight, 10.5px #8a8a8a sub)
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

            // 3. xG big numbers + 2-line sparkline block (info.html B3: padding 2px 9px, gap 10px, 20px bold xG, 150x44 svg)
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
                new Action<MeshGenerationContext>(ctx => PaintNoteXgChart(targetSlot, ctx)));
            chart.generateVisualContent = slot.NbPaintCb;

            xgRow.Add(xgLeft);
            xgRow.Add(chart);
            body.Add(xgRow);
            yield return ("push", "BuildNoteChart");

            // 4. Horizontal comparison bars (info.html B2: padding 4px 9px, gap 3px, label 84px 10px, bar height 6px radius 1px)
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

            // 5. Tiles row (.bc .bx: gap 5px; padding 5px 9px 0; tile #1d1d1d border #2a2a2a radius 3px pad 3px 6px, 9.5px #9a9a9a / 15px bold #ededed)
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

            // 6. Spacer + 16 px bottom footer (.bc .ft: height 16px; padding 0 9px; gap 6px; font-size 9.5px; color #8a8a8a; border-top 1px solid #222)
            var spacer = new VisualElement { pickingMode = PickingMode.Ignore };
            spacer.style.flexGrow = new StyleFloat(1f);
            spacer.style.minHeight = new StyleLength(1f);
            body.Add(spacer);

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

            foot.Add(slot.NbPgLbl);
            foot.Add(ttlTrk);
            body.Add(foot);

            card.Add(body);
            yield return ("push", "BuildNoteFooter");
        }

        private void ExitNoteCardBMode(IpSlot slot, InFmLook look)
        {
            float minFs = 12f / PpPanelScale(), tagFs = Mathf.Max(15f, minFs), bodyFs = Mathf.Max(16.5f, minFs);
            slot.IsNoteCardB = false;
            slot.NbCkCache = null;
            SetIpDisplay(slot.NbBody, false);
            ApplyPushSlotFrame(slot.Card, slot.Sub);
            slot.Card.style.borderLeftWidth = new StyleFloat(_weblookOn ? 4f : 5f);
            Round(slot.Card, _weblookOn ? 3f : 6f);
            Pad(slot.Card, _weblookOn ? 10f : 12f, _ipBuiltThin ? 6f : (_weblookOn ? 7f : 8f));
            slot.HeadRow.style.paddingLeft = slot.HeadRow.style.paddingTop = new StyleLength(0f);
            slot.HeadRow.style.paddingRight = new StyleLength(_ipBuiltThin ? ThinBtnClearRight() : 0f);
            slot.TagPill.style.marginRight = new StyleLength(_ipBuiltThin ? 5f : 7f);
            Round(slot.TagPill, _weblookOn ? 2.5f : 3.5f);
            Pad(slot.TagPill, _ipBuiltThin ? 0f : 6f, _ipBuiltThin ? 0f : 1f);
            slot.TagLbl.style.fontSize = new StyleLength(tagFs);
            slot.Title.style.fontSize = new StyleLength(_ipBuiltThin ? tagFs : bodyFs);
            slot.Sub.style.fontSize = new StyleLength(tagFs);
            slot.TagLbl.style.color = new StyleColor(_ipBuiltThin ? look.Dim : new Color(0.07f, 0.08f, 0.11f, 1f));
        }

        private void BindNoteCardBSlot(DateTime now, IpSlot slot, string id, JsonElement item, string ck,
            double ttl, bool ours, bool isNote, string rawTitle, string sub)
        {
            if (slot.NbBody == null) return;
            var look = ResolvePushWebLook();
            bool is720 = _ipBuilt720;
            float minFs = 12f / PpPanelScale();
            Color ourEdge = look.ResolveClubEdge(TryGetOurClubColor());
            int sIdx = Array.IndexOf(IpPlaceIds, id == "note" ? (_infoPlace ?? "tr") : (JsonStr(item, "place") ?? "tc"));
            if (sIdx < 0) sIdx = 0;
            bool pFold = ((_moveOn || _uiThin) && !_moveBroken) && _mvPush[sIdx].Folded;

            if (!slot.IsNoteCardB)
            {
                slot.IsNoteCardB = true;
                slot.IsNoteStyle = isNote;
                SetIpDisplay(slot.AccentBand, false);
                SetIpDisplay(slot.BodyRow, false);
                SetIpDisplay(slot.RowsWrap, false);
                Round(slot.Card, IpPx(4f));
                Pad(slot.Card, 0f, 0f);
                slot.HeadRow.style.borderBottomWidth = new StyleFloat(0f);
                slot.HeadRow.style.paddingLeft = new StyleLength(IpPx(9f));
                slot.HeadRow.style.paddingTop = new StyleLength(IpPx(5f));
                slot.HeadRow.style.paddingBottom = new StyleLength(IpPx(3f));
                slot.HeadRow.style.minHeight = new StyleLength(is720 ? Mathf.Max(IpPx(18f), minFs + 4f) : IpPx(18f));
                slot.TagPill.style.marginRight = new StyleLength(IpPx(6f));
                Round(slot.TagPill, IpPx(2f));
                Pad(slot.TagPill, IpPx(5f), IpPx(0.5f));
                slot.TagLbl.style.fontSize = new StyleLength(IpFs(10f, is720, minFs));
                slot.Title.style.fontSize = new StyleLength(IpFs(10.5f, is720, minFs));
                slot.Sub.style.fontSize = new StyleLength(IpFs(10.5f, is720, minFs));
            }
            float w = NoteCardBW, h = NoteCardBH;
            slot.Card.style.width = slot.Card.style.minWidth = slot.Card.style.maxWidth = new StyleLength(w);
            slot.Card.style.height = pFold ? new StyleLength(StyleKeyword.Auto) : new StyleLength(h);
            slot.HeadRow.style.paddingRight = new StyleLength((_ipBuiltThin && !_uiHover) ? ThinBtnClearRight() : IpPx(9f));
            if (slot.NbCkCache == null || slot.NbPaletteId != PieceId("top") || !SamePushClub(slot.WornClub, ourEdge))
                ApplyNotePalette(slot, look, ourEdge, ck);
            else if (slot.NbCkCache != ck) ApplyNoteChip(slot, look, ck);

            // 1. Header row (.bc .top: chip 10px weight 900 + title 10.5px #cfcfcf + right minute 10.5px #8a8a8a)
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
            if (slot.FoldLbl != null) { string ft = tag.Length > 0 ? tag : (title.Length > 0 ? title : "정보창"); if (slot.FoldLbl.text != ft) slot.FoldLbl.text = ft; }

            SetIpDisplay(slot.TagPill, tag.Length > 0);
            if (tag.Length > 0) SetIpText(slot.TagLbl, ref slot.TagCache, tag);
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
                if (hasRt) SetIpText(slot.NbRtVal, ref slot.NbRtValCache, rtVal.ToString("0.0", CultureInfo.InvariantCulture));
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

            // 5. Bottom 16 px row: pg + remaining TTL bar
            string pg = PushString(item, "pg", slot.NbPgCache) ?? "";
            SetIpDisplay(slot.NbPgLbl, pg.Length > 0);
            if (pg.Length > 0)
            {
                SetIpText(slot.NbPgLbl, ref slot.NbPgCache, pg);
            }

            SetIpDisplay(slot.NbBody, !pFold);

            if (isNote)
            {
                var nk = new PushNoteKey(rawTitle, l0, ck, big, pg);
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
                SetPicture(slot.NbFaceImg, tex);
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
                        SetPicture(slot.NbFaceImg, ftex);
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
            // populate '유효 슈팅' & '점유' tiles from live match stats so the 330x160 card has zero empty gap.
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

                var look = ResolvePushWebLook();
                // Opponent line (info.html B3: stroke #8a8a8a, stroke-width 1.5)
                if (slot.NbLineBCount >= 2)
                {
                    p.strokeColor = PieceStock("top") ? Pc(138, 138, 138) : look.Modern ? look.Muted : look.Dim;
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

                // Our line (info.html B3: stroke #f2b134, stroke-width 2)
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
            _ipSteps?.Dispose();
            _ipSteps = null;
            _ipRoot = null;
            _ipWarm = false;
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
            if (why == "off" || why == "shutdown" || why == "panel off" || why == "error") {
                if (_ipAsstTex != null) { try { UnityEngine.Object.Destroy(_ipAsstTex); } catch (Exception) { } _ipAsstTex = null; _ipAsstId = _ipAsstImageKey = null; }
                if (_ipCapPlayGoldTex != null) { try { UnityEngine.Object.Destroy(_ipCapPlayGoldTex); } catch (Exception) { } _ipCapPlayGoldTex = null; }
                if (_ipCapPlayLightTex != null) { try { UnityEngine.Object.Destroy(_ipCapPlayLightTex); } catch (Exception) { } _ipCapPlayLightTex = null; }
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
