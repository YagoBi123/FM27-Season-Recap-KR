using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text.Json;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // pp.cap is the game-side projection of ovCfg().capStyle === "pp".
        // PP and push are separate documents. Keep only the flattened, released line
        // on PP. Never reparent the push tree, share textures or copy its saved axes.
        private const float P4CapH = 32f;
        private bool _ppCapStyle, _ppCapReady;
        private long _ppCapSession = -1;

        private bool PpCaptionHost() => _ppCapStyle && _capOn && _ppOn && _ppBuiltFour &&
            _ppVisible && (_sevenId == null || !_mvPp.Folded) && !_ifAside && !_open && _pp4 is { Ready: true } &&
            _ppBoard != null && ReferenceEquals(_ppBoard, _pp4.CapBoard) &&
            _ppBoard.style.display != DisplayStyle.None;

        private void PaintPpCaption(string text, bool dim)
        {
            var v = _pp4;
            if (v == null || !v.Ready || !_ppBuiltFour || _ppBoard == null ||
                !ReferenceEquals(_ppBoard, v.CapBoard)) return;
            bool show = !string.IsNullOrEmpty(text);
            if (show && v.CapCache != text)
            {
                v.CapCache = text;
                v.CapText.text = text;
            }
            if (show && dim != v.CapDim)
            {
                v.CapDim = dim;
                v.CapText.style.opacity = new StyleFloat(dim ? .64f : 1f);
            }
            if (show == (v.CapH > 0f)) return;
            if (!show) { v.CapCache = null; v.CapText.text = ""; }
            P4Show(v.CapRow, show);
            v.CapH = show ? P4CapH * v.Unit : 0f;
            v.FixedH = P4Fixed(v);
            _mvPp.RefitPpCaption();
            DirtySeven();
            if (_ppVisible) InvalidateSubPlacement();
        }

        // Deliberately called only on a push poll, a visibility transition or expiry.
        // A retained line owns no live slot. It cannot suppress the next delivery.
        private void SetCaptionOwner(IpSlot slot, bool show, bool remember)
        {
            bool dock = show && slot.Id == "cap" && slot.Kind == "caption" &&
                !string.IsNullOrEmpty(slot.PpLine) && PpCaptionHost();
            if (dock)
                PaintPpCaption(slot.PpLine, slot.PpCanStay && DateTime.UtcNow >= slot.PpDimAt);
            else if (_pp4 is { CapH: > 0f } view)
            {
                if (remember && slot.PpDocked && slot.PpCanStay && PpCaptionHost() &&
                    _ppCapSession == OverlayMatchSerial && _igMode == IgMode.None && !_scorerShowing)
                    PaintPpCaption(view.CapCache, true);
                else PaintPpCaption(null, false);
            }
            bool moved = slot.PpDocked != dock;
            slot.PpDocked = dock;
            if (!moved && slot.Visible == show) return;
            if (dock || !show) _mvPush[5].ClearHot();
            slot.Visible = show; // logical lifetime for expiry, VAR, urgent delivery and cancellation
            SetIpDisplay(slot.Holder, show && !dock);
            if (moved && show && !dock)
            {
                slot.LastAlpha = -1f;
                slot.CapLastSlideY = -999f;
                ClampCapAboveCommentaryBar(slot);
            }
        }

        // The caption owns its textures independently of the optional PP board. HideInFmPush
        // releases the shared _ipOwnedTextures list, even on an interrupted build.
        private Texture2D _ipCapLeft, _ipCapRight, _ipCapPlay;
        private readonly Texture2D[] _ipCapRings = new Texture2D[101];
        private readonly LiveMatch.PlayerSnap[] _ipCapMen = new LiveMatch.PlayerSnap[32];

        private IEnumerable<(string Piece, string Op)> BuildCaptionSteps(IpSlot slot, bool thin)
        {
            var card = slot.Card;
            var look = ResolveCaptionLook();
            slot.CapWidth = CapBandW;
            slot.CapHeight = CapBandH;
            card.style.width = card.style.minWidth = card.style.maxWidth = new StyleLength(slot.CapWidth);
            card.style.height = new StyleLength(slot.CapHeight);
            card.style.overflow = new StyleEnum<Overflow>(Overflow.Visible);
            card.style.borderTopWidth = card.style.borderRightWidth = card.style.borderBottomWidth = card.style.borderLeftWidth = new StyleFloat(0f);
            Pad(card, 0f, 0f);
            Round(card, 0f);
            var stage = slot.CapStage = new VisualElement { pickingMode = PickingMode.Ignore };
            card.Add(stage);
            stage.Add(slot.CapBox = new VisualElement { pickingMode = PickingMode.Ignore });
            yield return ("cap", "BuildStage");

            _ipCapLeft ??= BakeCaptionCut(false);
            var plate = slot.CapNamePill = new VisualElement { pickingMode = PickingMode.Ignore };
            if (_ipCapLeft != null) SetPicture(plate, _ipCapLeft);
            else plate.style.backgroundColor = new StyleColor(Pc(138, 34, 60));
            stage.Add(plate);
            slot.Title = CaptionText("비서", Color.white);
            stage.Add(slot.Title);
            yield return ("cap", "BuildTag");

            slot.Sub = CaptionText("", Color.white);
            stage.Add(slot.Sub);
            _ipCapRight ??= BakeCaptionCut(true);
            var action = slot.CapNxRow = new VisualElement { pickingMode = PickingMode.Ignore };
            if (_ipCapRight != null) SetPicture(action, _ipCapRight);
            else action.style.backgroundColor = new StyleColor(Pc(255, 199, 89));
            stage.Add(action);
            yield return ("cap", "BuildActionPlate");

            _ipCapPlay ??= BakeCaptionPlay();
            slot.CapNxTri = new Image { pickingMode = PickingMode.Ignore };
            if (_ipCapPlay != null) SetPicture(slot.CapNxTri, _ipCapPlay);
            else SetIpDisplay(slot.CapNxTri, false);
            slot.CapNxLbl = CaptionText("", Pc(23, 25, 35));
            slot.CapNxLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleLeft);
            action.Add(slot.CapNxTri);
            action.Add(slot.CapNxLbl);
            SetIpDisplay(action, false);
            yield return ("cap", "BuildNx");

            slot.CapRing = new VisualElement { pickingMode = PickingMode.Ignore };
            slot.CapRing.style.backgroundColor = new StyleColor(Pc(10, 22, 38));
            stage.Add(slot.CapRing);
            BindCaptionRing(slot, -1);
            var mask = slot.CapAvatarWrap = new VisualElement { pickingMode = PickingMode.Ignore };
            mask.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
            mask.style.backgroundColor = new StyleColor(Pc(32, 52, 77));
            mask.Add(slot.ImgEl = new Image { pickingMode = PickingMode.Ignore });
            SetIpDisplay(slot.ImgEl, false);
            mask.Add(slot.CapInitLbl = CaptionText("비", Color.white));
            stage.Add(mask);
            yield return ("cap", "BuildAvatar");

            ApplyCaptionPalette(slot, look, false);
            if (thin || (_moveOn && !_moveBroken))
            {
                var move = _mvPush[5];
                var bar = move.BuildHandleBar(this, slot.Holder, card, look, "비서", false,
                    CentreX(CapBandW), IpCapDefaultY, CapBandW, folded =>
                    {
                        ApplyCaptionPalette(slot, ResolveCaptionLook(), folded);
                        LayoutCaption(slot, slot.CapWidth, slot.CapHeight);
                    });
                move.HideGrip();
                slot.HeadRow = bar;
                if (bar.childCount > 0 && bar.ElementAt(0)?.TryCast<Label>() is { } label)
                {
                    slot.FoldLbl = label;
                    label.style.fontSize = new StyleLength(IpPx(18f));
                    SetIpDisplay(label, slot.CapFolded);
                }
                if (!thin)
                {
                    // Keep legacy header buttons outside the text line even when thin headers are off.
                    bar.style.position = new StyleEnum<Position>(Position.Absolute);
                    bar.style.left = bar.style.right = bar.style.top = new StyleLength(0f);
                    bar.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd);
                }
                card.Add(bar);
            }
            yield return ("cap", "BuildHandle");
        }

        private Label CaptionText(string text, Color colour)
        {
            var label = GoalLabel(text, IpPx(21f), colour, bold: true);
            label.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            label.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
            return label;
        }

        private void ApplyCaptionPalette(IpSlot slot, InFmLook look, bool folded)
        {
            slot.CapFolded = folded;
            bool ground = look.Id == "g";
            if (ground != slot.GroundCaption)
            {
                slot.GroundCaption = ground;
                var gold = Pc(255, 215, 134);
                var pill = slot.CapNamePill;
                if (ground)
                {
                    pill.style.backgroundImage = new StyleBackground(StyleKeyword.None);
                    pill.style.backgroundColor = new StyleColor(Pc(39, 53, 46));
                    slot.Title.style.color = new StyleColor(gold);
                    if (slot.GroundWave == null)
                    {
                        slot.GroundWave = BandBox(pill);
                        for (int i = 0; i < 5; ++i)
                        {
                            var bar = BandBox(slot.GroundWave);
                            float h = i == 2 ? 100 : i % 2 != 0 ? 64 : 32;
                            bar.style.left = new StyleLength(Length.Percent(i * 21));
                            bar.style.top = new StyleLength(Length.Percent((100 - h) / 2));
                            bar.style.height = new StyleLength(Length.Percent(h));
                            bar.style.width = new StyleLength(Length.Percent(13));
                            bar.style.backgroundColor = new StyleColor(gold);
                        }
                    }
                    var wave = slot.GroundWave.style;
                    wave.left = new StyleLength(Length.Percent(58));
                    wave.top = new StyleLength(Length.Percent(18));
                    wave.width = new StyleLength(Length.Percent(30));
                    wave.height = new StyleLength(Length.Percent(21));
                }
                else
                {
                    if (_ipCapLeft != null) SetPicture(pill, _ipCapLeft);
                    pill.style.backgroundColor = new StyleColor(_ipCapLeft == null ? Pc(138, 34, 60) : Color.clear);
                    slot.Title.style.color = new StyleColor(Color.white);
                }
                if (slot.GroundWave != null) SetIpDisplay(slot.GroundWave, ground);
                Round(pill, ground ? IpPx(7f) : 0);
                Round(slot.CapBox, ground ? IpPx(7f) : 0);
                slot.Title.style.unityTextAlign = new StyleEnum<TextAnchor>(ground ? TextAnchor.LowerCenter : TextAnchor.MiddleCenter);
                slot.Title.style.paddingBottom = ground ? IpPx(7f) : 0;
            }
            Color baseColour = ground ? look.Bg : PieceStock("cap") ? CfgBg(Pc(9, 24, 43), "cap") : look.Bg;
            slot.CapBox.style.backgroundColor = new StyleColor(baseColour);
            var ink = new StyleColor(!ground && PieceStock("cap") ? Color.white : look.Text);
            slot.Sub.style.color = ink;
            slot.Card.style.backgroundColor = new StyleColor(folded ? baseColour : Color.clear);
            if (slot.FoldLbl != null) slot.FoldLbl.style.color = ink;
            SetIpDisplay(slot.CapStage, !folded);
        }

        private static void CaptionRect(VisualElement e, float x, float y, float w, float h)
        {
            var st = e.style;
            st.position = new StyleEnum<Position>(Position.Absolute);
            st.left = new StyleLength(x);
            st.top = new StyleLength(y);
            st.width = new StyleLength(Mathf.Max(0f, w));
            st.height = new StyleLength(Mathf.Max(0f, h));
        }

        // Motion and text are independent of the backdrop. A one-axis resize redistributes
        // the free space to the cause line or vertical inset; no glyph or face is stretched.
        private void LayoutCaption(IpSlot slot, float width, float height)
        {
            slot.CapWidth = width;
            slot.CapHeight = height;
            var card = slot.Card;
            card.style.width = card.style.minWidth = card.style.maxWidth = new StyleLength(width);
            card.style.height = new StyleLength(slot.CapFolded ? IpPx(32f) : height);
            ClampCapAboveCommentaryBar(slot);
            if (slot.CapFolded) return;

            float k = Mathf.Min(width / 720f, height / 76f);
            float minFont = Mathf.Max((slot.GroundCaption ? 12f : 11.5f) / PpPanelScale(), IpPx(18f));
            float font = Mathf.Max(minFont, 21f * k);
            float top = height * (5f / 76f), slab = height * (65f / 76f);
            bool action = !string.IsNullOrEmpty(slot.CapNxCache);
            float actionW = action ? 229f * k : 0f;
            float photo = k * 56f, ring = k * 72f, cy = height * (37f / 76f);
            CaptionRect(slot.CapStage, 0, 0, width, height);
            CaptionRect(slot.CapBox, 40f * k, top, width - (action ? 80f : 48f) * k, slab);
            CaptionRect(slot.CapNamePill, 0, top, 156f * k, slab);
            CaptionRect(slot.CapRing, 18f * k, cy - ring / 2f, ring, ring);
            Round(slot.CapRing, ring / 2f);
            CaptionRect(slot.CapAvatarWrap, 26f * k, cy - photo / 2f, photo, photo);
            Round(slot.CapAvatarWrap, photo / 2f);
            CaptionRect(slot.ImgEl, 0, 0, photo, photo);
            CaptionRect(slot.CapInitLbl, 0, 0, photo, photo);
            CaptionRect(slot.Title, 86f * k, top, 55f * k, slab);
            float subW = width - 157f * k - actionW;
            CaptionRect(slot.Sub, 153f * k, top, subW, slab);
            // cap-wrap-v1 (jacob 12-18 shot: '침투에 맞춰 패…' cut): a line wider than the box goes to two lines
            // at a slightly smaller size instead of an ellipsis; only a line longer than two rows still ends in '…'.
            float est = CaptionTextEm(slot.Sub.text) * font;
            bool two = est > subW * 0.97f && slab / 2.5f >= minFont;   // Fable P-1: two rows only when they fit
            float subFont = two ? Mathf.Max(minFont, Mathf.Min(font * 0.86f, slab / 2.5f)) : font;
            if (_wrap) Try(() => slot.Sub.style.whiteSpace = new StyleEnum<WhiteSpace>(two ? WhiteSpace.Normal : WhiteSpace.NoWrap));
            slot.Sub.style.fontSize = new StyleLength(subFont);
            slot.CapInitLbl.style.fontSize = new StyleLength(font);
            slot.Title.style.fontSize = new StyleLength(Mathf.Max(minFont, k * 20f));
            if (action)
            {
                CaptionRect(slot.CapNxRow, width - actionW, top, actionW, slab);
                CaptionRect(slot.CapNxTri, 39f * k, (slab - 18f * k) / 2f, 18f * k, 18f * k);
                CaptionRect(slot.CapNxLbl, 61f * k, 0f, actionW - 84f * k, slab);
                slot.CapNxLbl.style.fontSize = new StyleLength(Mathf.Max(minFont, k * 19f));
            }
            SetIpDisplay(slot.CapNxRow, action);
        }

        // cap-wrap-v1: rough width of a caption line in em (Hangul/CJK ≈ 1, other characters ≈ 0.55; rich tags skipped).
        private static float CaptionTextEm(string text)
        {
            if (string.IsNullOrEmpty(text)) return 0f;
            float em = 0f; bool tag = false;
            foreach (char c in text)
            {
                if (c == '<') { tag = true; continue; }
                if (tag) { if (c == '>') tag = false; continue; }
                em += c >= '\u1100' && (c <= '\u11FF' || c >= '\u2E80') ? 1f : 0.55f;
            }
            return em;
        }

        private void ClampCapAboveCommentaryBar(IpSlot slot)
        {
            if (slot?.Holder == null) return;
            var mover = _mvPush[5];
            bool custom = ((_moveOn || _uiThin) && !_moveBroken) && mover.HasCustomPos;
            float y = custom ? mover.PosY : IpPx(IpCapDefaultY);
            float room = Screen.height / PpPanelScale() - IpPx(258f) - slot.CapHeight;
            slot.Holder.style.top = new StyleLength(Mathf.Clamp(y, 0f, Mathf.Max(0f, room)));
        }

        private static string CaptionCause(JsonElement item, string sub, string raw, ref string action)
        {
            if (string.IsNullOrWhiteSpace(sub) && item.TryGetProperty("lines", out var lines) &&
                lines.ValueKind == JsonValueKind.Array)
            {
                foreach (var line in lines.EnumerateArray())
                {
                    string text = line.ValueKind == JsonValueKind.String ? line.GetString() :
                        line.ValueKind == JsonValueKind.Object ? JsonStr(line, "t") : null;
                    if (!string.IsNullOrWhiteSpace(text)) { sub = text; break; }
                }
            }
            string cause = StripCapInlineNextAction(sub, raw, action).Trim();
            int arrow = cause.LastIndexOf('▶');
            if (arrow >= 0)
            {
                string tail = CleanCapNextAction(cause.Substring(arrow));
                if (tail.Length > 0 && (action.Length == 0 || action == tail))
                {
                    action = tail;
                    cause = cause.Substring(0, arrow).TrimEnd(' ', '·', '—', '-');
                }
            }
            action = action.Replace('\n', ' ').Replace('\r', ' ');
            return cause.Replace('\n', ' ').Replace('\r', ' ');
        }

        private void BindCaptionLine(IpSlot slot, JsonElement item, string title, string sub, string nx, InFmLook look, bool folded)
        {
            string spec = PushString(item, "img", slot.CapPortrait) ?? "face:assistant";
            int condition = CaptionCondition(item, sub, slot, ref spec);
            slot.CapAssistant = spec.Equals("face:assistant", StringComparison.OrdinalIgnoreCase);
            slot.CapPortrait = spec;
            BindPushImage(slot, spec);
            bool hasImg = slot.ImgEl.style.display == DisplayStyle.Flex;
            var key = new CapKey(title, sub, nx, look.Id == "g" ? "g" : PieceId("cap"), folded, hasImg, spec, condition);
            if (slot.AppliedCap == key) return;
            ApplyCaptionPalette(slot, look, folded);
            if (slot.FoldLbl != null) slot.FoldLbl.text = NoEmoji(PlainPushText(ResolveCapNameTag(title)));
            slot.TitleCache = "비서";
            SetIpText(slot.CapInitLbl, ref slot.CapInitCache,
                !slot.CapAssistant && spec.Length > 5 && spec.StartsWith("face:", StringComparison.OrdinalIgnoreCase)
                    && char.IsLetter(spec[5]) ? char.ToUpperInvariant(spec[5]).ToString() : ResolveCapInitial(title));
            SetIpDisplay(slot.CapInitLbl, !hasImg);
            BindCaptionRing(slot, condition);
            BindCaptionCause(slot, sub, nx, look);
            SetIpText(slot.CapNxLbl, ref slot.CapNxCache, _ipCapPlay == null && nx.Length > 0 ? "▶ " + nx : nx);
            LayoutCaption(slot, slot.CapWidth, slot.CapHeight);
            slot.AppliedCap = key;
        }

        private void BindCaptionCause(IpSlot slot, string sub, string nx, InFmLook look)
        {
            // Only our own tags may reach a rich label. Text containing markup remains plain.
            string line = NoEmoji(PlainPushText(sub));
            // Reuse the existing sanitisation before adding any local rich-text tags.
            // Keep the action exactly once. The PP label itself never parses markup.
            string next = nx.Length == 0 ? "" : NoEmoji(PlainPushText(nx));
            // NoWrap still honours explicit line breaks in source text.
            string flat = next.Length == 0 ? line : line.Length == 0 ? next : line + " · " + next;
            slot.PpLine = flat.Replace('\r', ' ').Replace('\n', ' ').Replace('\u2028', ' ').Replace('\u2029', ' ').Trim();
            bool decorate = !look.Light && line.IndexOf('<') < 0 && line.IndexOf('>') < 0;
            slot.Sub.enableRichText = decorate;
            if (decorate)
            {
                int at = line.IndexOf("체력", StringComparison.Ordinal);
                if (at >= 0)
                {
                    at += 2;
                    while (at < line.Length && line[at] == ' ') at++;
                    int end = line.IndexOf('%', at);
                    if (end > at && end - at <= 3 && int.TryParse(line.AsSpan(at, end - at),
                        NumberStyles.None, CultureInfo.InvariantCulture, out int value) && value <= 100)
                        line = line.Insert(end + 1, "</color>").Insert(at, look.Id == "g" ? "<color=#FFD786>" : "<color=#FFCA52>");
                }
                line = line.Replace("경고 1장", "<color=#FFE15A>■</color> 경고 1장");
            }
            slot.SubCache = sub;
            slot.Sub.text = line;
            _ipUpdates++;
        }

        // Restrict the fallback to a single unambiguous player in the existing live match
        // snapshot. Never infer condition from an arbitrary percentage (possession, etc.).
        private int CaptionCondition(JsonElement item, string cause, IpSlot slot, ref string spec)
        {
            int value = -1;
            if ((item.TryGetProperty("cond", out var field) || item.TryGetProperty("stamina", out field))
                && field.ValueKind == JsonValueKind.Number && field.TryGetInt32(out int n) && n is >= 0 and <= 100)
                value = n;
            int mark = cause.IndexOf("체력", StringComparison.Ordinal);
            if (mark >= 0 && value < 0)
            {
                var tail = cause.AsSpan(mark + 2).TrimStart();
                int stop = tail.IndexOf('%');
                if (stop > 0 && stop <= 3 &&
                    int.TryParse(tail.Slice(0, stop), NumberStyles.None, CultureInfo.InvariantCulture, out int percent)
                    && percent <= 100) value = percent;
            }
            if (!spec.StartsWith("face:", StringComparison.OrdinalIgnoreCase)) return -1;
            bool assistant = spec.Equals("face:assistant", StringComparison.OrdinalIgnoreCase);
            var name = assistant ? cause.AsSpan().TrimStart() : spec.AsSpan(5).Trim();
            if (name.IsEmpty || (assistant && mark < 0)) return value;
            int count = LiveMatch.CopyOurMen(_ipCapMen);
            int match = -1;
            for (int i = 0; i < count; i++)
            {
                var full = _ipCapMen[i].Name.AsSpan().Trim();
                var last = full.Slice(full.LastIndexOf(' ') + 1);
                if (!CaptionNameMatches(name, full, assistant) && !CaptionNameMatches(name, last, assistant)) continue;
                if (match >= 0) return value;
                match = i;
            }
            if (match < 0) return value;
            ref var player = ref _ipCapMen[match];
            if (assistant)
                spec = slot.CapPortrait != null && slot.CapPortrait.AsSpan().StartsWith("face:".AsSpan()) &&
                    slot.CapPortrait.AsSpan(5).SequenceEqual(player.Name.AsSpan()) ? slot.CapPortrait : "face:" + player.Name;
            return value >= 0 ? value : player.HasCond ? player.Cond : -1;
        }

        private static bool CaptionNameMatches(ReadOnlySpan<char> source, ReadOnlySpan<char> name, bool inSentence) =>
            name.Length > 0 && source.StartsWith(name, StringComparison.OrdinalIgnoreCase) &&
            (source.Length == name.Length || (inSentence && char.IsWhiteSpace(source[name.Length])));

        private Texture2D CaptionTexture(int width, int height, byte[] rgba)
        {
            var texture = UploadPicture(null, new ArtworkPixels(width, height, rgba), null, allowNativeFallback: false);
            if (texture == null) return null;
            _ipOwnedTextures.Add(texture);
            texture.hideFlags = HideFlags.HideAndDontSave;
            texture.wrapMode = TextureWrapMode.Clamp;
            texture.filterMode = FilterMode.Bilinear;
            return texture;
        }

        // Rows in ArtworkPixels are bottom-up. Only the bevels are raster art; the centre,
        // the labels and both ends keep their own layout when the user resizes the panel.
        private Texture2D BakeCaptionCut(bool right)
        {
            int w = right ? 229 : 156;
            const int h = 65;
            var pixels = new byte[w * h * 4];
            for (int y = 0; y < h; y++)
            {
                float slant = (y + 0.5f) * 19f / h;
                for (int x = 0; x < w; x++)
                {
                    float u = x + .5f - slant;
                    float left = right ? 6f : 2f;
                    float coverage = Mathf.Clamp01(Mathf.Min(u - left, w - 19f - u) + .5f);
                    if (right && u >= 9f && u < 12f) coverage = 0f;
                    if (coverage <= 0f) continue;
                    int p = (y * w + x) * 4;
                    bool edge = !right && u < 9f;
                    pixels[p] = (byte)(right || edge ? 255 : 138);
                    pixels[p + 1] = (byte)(right ? 199 : edge ? 112 : 34);
                    pixels[p + 2] = (byte)(right ? 89 : edge ? 101 : 60);
                    pixels[p + 3] = (byte)Mathf.RoundToInt(255f * coverage);
                }
            }
            return CaptionTexture(w, h, pixels);
        }

        private Texture2D BakeCaptionPlay()
        {
            const int size = 24;
            var pixels = new byte[size * size * 4];
            for (int y = 0; y < size; ++y)
            for (int x = 3; x < 21; ++x)
            {
                int p = (y * size + x) * 4;
                pixels[p] = 23; pixels[p + 1] = 25; pixels[p + 2] = 35;
                pixels[p + 3] = (byte)Mathf.RoundToInt(255f * Mathf.Clamp01((21f - x) * .55f - Mathf.Abs(y - 11.5f) + .5f));
            }
            return CaptionTexture(size, size, pixels);
        }

        private void BindCaptionRing(IpSlot slot, int condition)
        {
            // A missing value and 0% both use an unfilled track. Only actual data adds amber.
            int index = Mathf.Clamp(condition, 0, 100);
            Texture2D texture = _ipCapRings[index];
            if (texture == null)
            {
                const int size = 72;
                var pixels = new byte[size * size * 4];
                for (int y = 0; y < size; y++)
                for (int x = 0; x < size; x++)
                {
                    float dx = x - 35.5f, dy = y - 35.5f;
                    float coverage = Mathf.Clamp01(2.5f - Mathf.Abs(Mathf.Sqrt(dx * dx + dy * dy) - 32f));
                    if (coverage <= 0f) continue;
                    float angle = Mathf.Atan2(dx, dy) * Mathf.Rad2Deg;
                    if (angle < 0f) angle += 360f;
                    bool amber = angle < index * 3.6f;
                    int p = (y * size + x) * 4;
                    pixels[p] = (byte)(amber ? 255 : 81);
                    pixels[p + 1] = (byte)(amber ? 189 : 98);
                    pixels[p + 2] = (byte)(amber ? 66 : 118);
                    pixels[p + 3] = (byte)Mathf.RoundToInt(coverage * 255f);
                }
                texture = _ipCapRings[index] = CaptionTexture(size, size, pixels);
            }
            if (texture != null) SetPicture(slot.CapRing, texture);
            else slot.CapRing.style.backgroundImage = new StyleBackground(StyleKeyword.None);
        }
    }
}
