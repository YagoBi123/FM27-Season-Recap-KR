using System;
using System.Diagnostics;
using System.Globalization;
using System.Text.Json;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>infm-push-v1 (LAB, default OFF): main-thread consumer and reusable 5-slot card renderer for POST /api/infm/push.</summary>
    internal sealed partial class ReportPanel
    {
        private const int IpSlotCount = 6, IpMaxLines = 6, IpMaxRows = 6;
        private const double IpCapFadeSec = 0.30;
        private static readonly string[] IpPlaceIds = { "tc", "tr", "bl", "br", "c", "bc" };

        private sealed class IpSlot
        {
            public VisualElement Holder, Card, TopBand, HeadRow, CapBadge, ImgEl, LinesWrap, RowsWrap;
            public Label Title, Sub, CapBadgeLbl;
            public readonly Label[] Lines = new Label[IpMaxLines];
            public readonly VisualElement[] TableRows = new VisualElement[IpMaxRows];
            public readonly Label[,] Cells = new Label[IpMaxRows, 3];
            public string Id, Kind, TitleCache, SubCache, ImgCache, BadgeCache;
            public readonly string[] LineCache = new string[IpMaxLines];
            public readonly string[,] CellCache = new string[IpMaxRows, 3];
            public bool Keep, Visible, IsCapStyle; public DateTime ExpiresAt, ShownAt; public float LastAlpha = 1f;
        }

        private GameObject _ipObject;
        private PanelSettings _ipSettings;
        private readonly IpSlot[] _ipSlots = new IpSlot[IpSlotCount];
        private readonly bool[] _ipSeenInPush = new bool[IpSlotCount];
        private bool _pushOn, _mcardOn, _noticeOn, _capOn, _ipBroken;
        private int _switchDelay, _pushDelay = -1;
        private long _ipSeenSeq, _ipTicks, _ipTicksMax, _ipFrames, _ipUpdates, _ipShownFrames;
        private DateTime _ipNextLook = DateTime.MinValue, _ipLogAt = DateTime.MinValue;
        private double _ipCreateMs = -1;

        private bool IsInFmPushChannelOn() => _pushOn || _mcardOn || _noticeOn || _capOn;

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
                if (now >= _ipNextLook) { _ipNextLook = now.AddMilliseconds(250); LookInFmPush(now); }
                AnimatePushCaption(now);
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
            if (InFmPushStore.TryTake(ref _ipSeenSeq, out string raw)) ParseInFmPushBody(now, raw);

            var lastPush = InFmPushStore.LastPushUtc;
            if (lastPush == DateTime.MinValue || (now - lastPush).TotalSeconds > 10.0)
            {
                if (_pushDelay >= 0) { _pushDelay = -1; _ifDelay = _switchDelay; }
                ClearAllPushSlots();
                return;
            }
            if (_open) { SetAllPushSlotsDisplay(false); return; }

            var card = LiveMatch.CardNow;
            bool inPlay = card.HasValue && !IsHalfTimePeriod(card.Value.Period) && !IsFullTimePeriod(card.Value.Period);
            bool goalOrScorer = _igMode != IgMode.None || _scorerShowing;
            for (int s = 0; s < IpSlotCount; s++)
            {
                var slot = _ipSlots[s];
                if (slot == null || slot.Id == null) continue;
                if (!slot.Keep && now >= slot.ExpiresAt) { ClearPushSlot(slot); continue; }
                bool isCap = slot.Kind == "caption";
                bool needPlay = isCap || slot.Kind == "note";
                bool show = (!needPlay || inPlay) && (!isCap || (_capOn && !goalOrScorer));
                if (show && !slot.Visible && isCap) { slot.ShownAt = now; slot.LastAlpha = -1f; }
                SetPushSlotDisplay(slot, show);
            }
            // pp-side-v1 (PC 12-14): the 'tr' card (match card) moves beside the player board instead of over its header
            var tr = _ipSlots[1];
            if (tr?.Holder != null && tr.Id != null)
            {
                float r = RightBesidePp(24f, 440f);
                if (Math.Abs(r - _ipTrRight) > 0.5f) { _ipTrRight = r; tr.Holder.style.right = new StyleLength(r); }
            }
        }
        private float _ipTrRight = 24f;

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
                    _ifDelay = _pushDelay;
                }

                if (!root.TryGetProperty("items", out var items) || items.ValueKind != JsonValueKind.Array) return;
                if (_ipObject == null) BuildInFmPush();

                for (int i = 0; i < IpSlotCount; i++) _ipSeenInPush[i] = false;
                foreach (var item in items.EnumerateArray())
                {
                    if (item.ValueKind != JsonValueKind.Object) continue;
                    string id = JsonStr(item, "id"); if (string.IsNullOrEmpty(id)) continue;
                    int idx = PlaceIndex(JsonStr(item, "place")); _ipSeenInPush[idx] = true;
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

            bool ours = !item.TryGetProperty("ours", out var op) || op.ValueKind != JsonValueKind.False;
            Color edge = ours ? look.ResolveClubEdge(TryGetOurClubColor()) : look.OpponentEdge;
            slot.Card.style.backgroundColor = new StyleColor(look.Bg);
            slot.Card.style.borderTopColor = slot.Card.style.borderRightColor = slot.Card.style.borderBottomColor = new StyleColor(look.Border);
            slot.Card.style.borderLeftColor = new StyleColor(edge);

            string title = JsonStr(item, "title") ?? "", sub = JsonStr(item, "sub") ?? "";
            BindPushImage(slot, JsonStr(item, "img"));
            bool hasImg = slot.ImgEl.style.display == DisplayStyle.Flex;
            ApplyPushKindStyle(slot, look, edge, isCap, hasImg, title);

            if (isCap)
            {
                if (prevId != id || prevSub != sub) { slot.ShownAt = now; slot.LastAlpha = -1f; }
                SetIpDisplay(slot.Title, hasImg && title.Length > 0);
                if (hasImg && title.Length > 0) { slot.Title.style.color = new StyleColor(look.Accent); SetIpText(slot.Title, ref slot.TitleCache, title); }
                SetIpDisplay(slot.Sub, sub.Length > 0);
                slot.Sub.style.color = new StyleColor(look.Text);
                SetIpText(slot.Sub, ref slot.SubCache, sub);
                SetIpDisplay(slot.HeadRow, sub.Length > 0 || title.Length > 0 || hasImg);
            }
            else
            {
                SetIpDisplay(slot.Title, title.Length > 0);
                slot.Title.style.color = new StyleColor(slot.Kind == "notice" ? look.Accent : look.Text);
                SetIpText(slot.Title, ref slot.TitleCache, title);
                SetIpDisplay(slot.Sub, sub.Length > 0);
                slot.Sub.style.color = new StyleColor(look.Dim);
                SetIpText(slot.Sub, ref slot.SubCache, sub);
                SetIpDisplay(slot.HeadRow, title.Length > 0 || sub.Length > 0 || hasImg);
            }

            int ln = 0;
            if (item.TryGetProperty("lines", out var lines) && lines.ValueKind == JsonValueKind.Array)
            {
                foreach (var le in lines.EnumerateArray())
                {
                    if (ln >= IpMaxLines) break;
                    string txt = le.ValueKind == JsonValueKind.String ? le.GetString() : le.ValueKind == JsonValueKind.Object ? JsonStr(le, "t") : null;
                    if (string.IsNullOrEmpty(txt)) continue;
                    string tone = le.ValueKind == JsonValueKind.Object ? JsonStr(le, "s") : null;
                    bool bold = le.ValueKind == JsonValueKind.Object && le.TryGetProperty("b", out var bp) && bp.ValueKind == JsonValueKind.True;
                    var lbl = slot.Lines[ln];
                    lbl.style.color = new StyleColor(ResolveLineColor(look, tone));
                    Try(() => lbl.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(bold ? FontStyle.Bold : FontStyle.Normal));
                    SetIpDisplay(lbl, true);
                    SetIpText(lbl, ref slot.LineCache[ln], txt);
                    ln++;
                }
            }
            for (int i = ln; i < IpMaxLines; i++) SetIpDisplay(slot.Lines[i], false);
            SetIpDisplay(slot.LinesWrap, ln > 0);

            int rn = 0;
            if (item.TryGetProperty("rows", out var rows) && rows.ValueKind == JsonValueKind.Array)
            {
                foreach (var re in rows.EnumerateArray())
                {
                    if (rn >= IpMaxRows || re.ValueKind != JsonValueKind.Array) continue;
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
            SetIpDisplay(slot.RowsWrap, rn > 0);
        }

        private void BindPushImage(IpSlot slot, string spec)
        {
            spec ??= "none";
            if (spec == "none" || spec.Length == 0) { SetIpDisplay(slot.ImgEl, false); slot.ImgCache = null; return; }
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

            if (img != null && !ReferenceEquals(img, art?.Kit) && _textures.TryGetValue(img, out var tex) && tex != null)
            {
                SetPicture(slot.ImgEl, tex); SetIpDisplay(slot.ImgEl, true);
            }
            else SetIpDisplay(slot.ImgEl, false);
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
                card.style.minWidth = new StyleLength(260f); card.style.maxWidth = new StyleLength(440f);
                card.style.backgroundColor = new StyleColor(look.Bg);
                card.style.borderTopWidth = card.style.borderRightWidth = card.style.borderBottomWidth = new StyleFloat(1f);
                card.style.borderTopColor = card.style.borderRightColor = card.style.borderBottomColor = new StyleColor(look.Border);
                card.style.borderLeftWidth = new StyleFloat(5f); card.style.borderLeftColor = new StyleColor(look.ClubEdge);
                Round(card, 7f); Pad(card, 15f, 10f);

                slot.TopBand = new VisualElement { pickingMode = PickingMode.Ignore };
                slot.TopBand.style.height = new StyleLength(2f);
                slot.TopBand.style.marginBottom = new StyleLength(7f);
                slot.TopBand.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                Round(slot.TopBand, 1f);
                card.Add(slot.TopBand);

                var head = slot.HeadRow = new VisualElement { pickingMode = PickingMode.Ignore };
                head.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                head.style.alignItems = new StyleEnum<Align>(Align.Center);
                slot.ImgEl = new Image { pickingMode = PickingMode.Ignore };
                slot.ImgEl.style.width = slot.ImgEl.style.height = new StyleLength(34f);
                slot.ImgEl.style.marginRight = new StyleLength(10f);
                slot.ImgEl.style.flexShrink = new StyleFloat(0f);
                slot.ImgEl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                slot.CapBadge = new VisualElement { pickingMode = PickingMode.Ignore };
                slot.CapBadge.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                slot.CapBadge.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => slot.CapBadge.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                slot.CapBadge.style.marginRight = new StyleLength(12f);
                slot.CapBadge.style.flexShrink = new StyleFloat(0f);
                slot.CapBadge.style.borderTopWidth = slot.CapBadge.style.borderBottomWidth = slot.CapBadge.style.borderLeftWidth = slot.CapBadge.style.borderRightWidth = new StyleFloat(1f);
                Pad(slot.CapBadge, 10f, 4f); Round(slot.CapBadge, 14f);
                slot.CapBadge.Add(slot.CapBadgeLbl = GoalLabel("비서", 15f, look.Accent, bold: true));
                var hText = new VisualElement { pickingMode = PickingMode.Ignore };
                hText.style.flexGrow = hText.style.flexShrink = new StyleFloat(1f);
                hText.style.minWidth = new StyleLength(0f);
                hText.Add(slot.Title = GoalLabel("", 19f, look.Text, bold: true));
                slot.Sub = GoalLabel("", 18f, look.Dim, bold: false); slot.Sub.style.marginTop = new StyleLength(2f);
                hText.Add(slot.Sub); head.Add(slot.ImgEl); head.Add(slot.CapBadge); head.Add(hText); card.Add(head);

                slot.LinesWrap = new VisualElement { pickingMode = PickingMode.Ignore };
                slot.LinesWrap.style.marginTop = new StyleLength(5f);
                for (int i = 0; i < IpMaxLines; i++)
                {
                    var lbl = slot.Lines[i] = GoalLabel("", 18f, look.Text, bold: false);
                    if (i > 0) lbl.style.marginTop = new StyleLength(2f);
                    lbl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                    slot.LinesWrap.Add(lbl);
                }
                card.Add(slot.LinesWrap);

                slot.RowsWrap = new VisualElement { pickingMode = PickingMode.Ignore };
                slot.RowsWrap.style.marginTop = new StyleLength(6f);
                for (int r = 0; r < IpMaxRows; r++)
                {
                    var row = slot.TableRows[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                    row.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                    row.style.alignItems = new StyleEnum<Align>(Align.Center);
                    Try(() => row.style.justifyContent = new StyleEnum<Justify>(Justify.SpaceBetween));
                    if (r > 0) row.style.marginTop = new StyleLength(3f);
                    row.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                    for (int c = 0; c < 3; c++)
                    {
                        var cell = slot.Cells[r, c] = GoalLabel("", c == 2 ? 19f : 18f, c == 0 ? look.Dim : c == 2 ? look.Accent : look.Text, bold: c > 0);
                        if (c == 0) cell.style.flexGrow = new StyleFloat(1f); else cell.style.marginLeft = new StyleLength(10f);
                        row.Add(cell);
                    }
                    slot.RowsWrap.Add(row);
                }
                card.Add(slot.RowsWrap); holder.Add(card); root.Add(holder);
            }

            _ipCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM push (lab): built {IpSlotCount} reusable slots inside FM in {_ipCreateMs:0.0} ms, {how}.");
        }

        private void ApplyPushKindStyle(IpSlot slot, InFmLook look, Color edge, bool isCap, bool hasImg, string title)
        {
            if (isCap)
            {
                if (!slot.IsCapStyle)
                {
                    slot.IsCapStyle = true;
                    slot.Card.style.minWidth = new StyleLength(320f); slot.Card.style.maxWidth = new StyleLength(760f);
                    Round(slot.Card, 9f); Pad(slot.Card, 18f, 11f);
                    slot.ImgEl.style.width = slot.ImgEl.style.height = new StyleLength(40f); Round(slot.ImgEl, 20f);
                    slot.Title.style.fontSize = new StyleLength(14.5f);
                    slot.Sub.style.fontSize = new StyleLength(20f); slot.Sub.style.marginTop = new StyleLength(0f);
                    slot.Sub.style.maxHeight = new StyleLength(54f);
                    if (_wrap) Try(() => slot.Sub.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal));
                    Try(() => slot.Sub.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold));
                }
                SetIpDisplay(slot.TopBand, true);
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
                slot.Card.style.minWidth = new StyleLength(260f); slot.Card.style.maxWidth = new StyleLength(440f);
                Round(slot.Card, 7f); Pad(slot.Card, 15f, 10f);
                slot.ImgEl.style.width = slot.ImgEl.style.height = new StyleLength(34f); Round(slot.ImgEl, 0f);
                slot.Title.style.fontSize = new StyleLength(19f);
                slot.Sub.style.fontSize = new StyleLength(18f); slot.Sub.style.marginTop = new StyleLength(2f);
                slot.Sub.style.maxHeight = new StyleLength(StyleKeyword.Null);
                if (_wrap) Try(() => slot.Sub.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap));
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
        private static void ClearPushSlot(IpSlot slot) { slot.Id = slot.Kind = null; slot.Keep = false; SetPushSlotDisplay(slot, false); }

        private static void SetPushSlotDisplay(IpSlot slot, bool show) { if (slot.Holder == null || slot.Visible == show) return; slot.Visible = show; slot.Holder.style.display = new StyleEnum<DisplayStyle>(show ? DisplayStyle.Flex : DisplayStyle.None); }
        private static void SetIpDisplay(VisualElement el, bool show) { if (el == null) return; var want = show ? DisplayStyle.Flex : DisplayStyle.None; if (el.style.display != want) el.style.display = new StyleEnum<DisplayStyle>(want); }

        private void SetIpText(Label label, ref string cache, string value) { value ??= ""; if (value == cache) return; cache = value; label.text = NoEmoji(value); _ipUpdates++; }

        private void HideInFmPush(string why)
        {
            bool had = _ipObject != null;
            try { if (_ipObject != null) UnityEngine.Object.Destroy(_ipObject); } catch (Exception) { }
            try { if (_ipSettings != null) UnityEngine.Object.Destroy(_ipSettings); } catch (Exception) { }
            if (had) Plugin.L.LogInfo("In-FM push (lab): removed (" + why + ").");
            _ipObject = null; _ipSettings = null;
            for (int i = 0; i < IpSlotCount; i++) _ipSlots[i] = null;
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
            _ipLogAt = now; _ipTicks = _ipTicksMax = _ipFrames = _ipUpdates = _ipShownFrames = 0;
        }
    }
}
