using System;
using System.Collections.Generic;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // Unit conversion is confined to the new deck. The existing detail
        // pages keep their original reference resolution, typography and rail.
        private RecapRcx Rx { get; set; }
        private int RxTier { get; set; }
        private bool RxWide => RxTier == 2;
        private bool RxSmall => RxTier == 0;
        private float RxWidth { get; set; }
        private float RxHeight { get; set; }
        private float _rxPixelsPerUnit = 1f;
        private float _rxLayoutScale = 1f;
        private int _rxMatch;
        private float RxGap => RxWide ? 8f : 7f;
        private float RxLedgerHeight => (RxWide ? 26f : 23f) * Math.Max(1f, TextScale);
        private bool RxTwoColumns => RxWidth >= 850f * Math.Max(1f, TextScale);
        // Scope the two surfaces to this deck, keeping the user's paper/club palette legible.
        private PanelPalette RxSurface => _palette.Light || _palette.OverlayLabel != null ? _palette : _rxGraphics ? PanelPalette.Classic : PanelPalette.Muk;

        // rcx-fill-v2 (PC m8 2560: 결산 3·4쪽 아래 ~40 % 빔): a tall two-column chapter is one screen high and its
        //   main row stretches; cards that opt in share the rest, their rows grow up to 2× (never a few giant stripes).
        private bool RxFillPage(VisualElement host, VisualElement split)
        {
            if (!RxTwoColumns || RxSmall || RxHeight <= 1f) return false;
            host.style.minHeight = new StyleLength(Math.Max(0f, RxUnit(RxHeight - 3f * RxGap)));
            split.style.flexGrow = new StyleFloat(1f);
            split.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            return true;
        }

        private void RxGrowRow(VisualElement row)
        {
            row.style.height = new StyleLength(StyleKeyword.Auto);
            row.style.minHeight = new StyleLength(RxUnit(RxLedgerHeight));
            row.style.maxHeight = new StyleLength(RxUnit(RxLedgerHeight * 2f));
            row.style.flexGrow = new StyleFloat(1f);
        }

        private VisualElement RxLedgerLine(VisualElement card, int index, bool marked = false, float height = 0f)
        {
            var row = RxLine(card, height > 0 ? height : RxLedgerHeight);
            row.style.backgroundColor = new StyleColor(marked ? Color.Lerp(RxSurface.TileBg, SeasonGold, .15f)
                : index < 0 ? RxSurface.HeadRowBg : (index & 1) == 1 ? RxSurface.AltRowBg : RxSurface.TitleBg);
            if (marked) BroadcastKey(row, SeasonGold, RxUnit(3f));
            Pad(row, RxUnit(marked ? 3.5f : 5f), 0f);
            if (!_rxGraphics)
            {
                row.style.borderBottomColor = new StyleColor(RxSurface.CardBorder);
                row.style.borderBottomWidth = new StyleFloat(RxUnit(1f));
            }
            return row;
        }

        private void RxPair(VisualElement card, string label, string value, int row, Color? ink = null)
        {
            var line = RxLedgerLine(card, row);
            RxLabel(line, label, 13f, DimColor, false, 1.3f);
            RxLabel(line, string.IsNullOrWhiteSpace(value) ? "기록 없음" : value, _rxGraphics ? 14f : 13f,
                ink ?? TextColor, true, 1.25f, true);
        }

        private void RxEmpty(VisualElement card)
        {
            if (!Rx.Data.ReadyForFinalReview)
            {
                card.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                return;
            }
            RxLabel(RxLine(card, RxRow), "목차에서 다른 기록을 확인해요", 13f, DimColor);
        }
        private VisualElement RxDetailLink(VisualElement host, string id, string caption)
        {
            if (!RxHasDetail(id)) return null;
            return RxButton(RxLine(host, RxRow, RxGap), caption + "  ›", () => RxDetail(id), false, 1f);
        }
        private float RxRow => (RxWide ? 26f : 24f) * Math.Max(1f, TextScale);
        private float RxUnit(float pixels) => pixels / _rxLayoutScale;
        private float RxType(float pixels) => Math.Max(12f / _rxPixelsPerUnit, RxUnit(pixels * TextScale));

        // Only the mount owns routing. A detached tree cannot open an old report.
        private Action<int, string> _rxRoute;
        private void RxOpen(int page) => _rxRoute?.Invoke(page, null);
        private void RxRefresh() => _rxRoute?.Invoke(-1, null);
        private void RxDetail(string id) => _rxRoute?.Invoke(-1, id);
        private bool RxHasDetail(string id) => RecapRcx.FindDetail(_model, id) >= 0;

        private sealed class RxBindings
        {
            internal readonly List<object> Roots = new();
            internal readonly List<(VisualElement Element, EventCallback<PointerUpEvent> Callback)> Clicks = new();
            internal readonly List<VisualElement> Paints = new();
            internal bool Retired;

            internal void Release()
            {
                Retired = true;
                foreach (var entry in Clicks)
                    try { entry.Element.UnregisterCallback(entry.Callback, TrickleDown.NoTrickleDown); }
                    catch (Exception) { } // a destroyed panel already dropped its handlers
                foreach (var chart in Paints)
                    try { chart.generateVisualContent = null; } catch (Exception) { }
                Paints.Clear();
                Clicks.Clear();
                Roots.Clear();
            }
        }

        private RxBindings _rxBinding;
        private Action _rxPending;
        private void RxQueue(Action action) => _rxPending = action;
        private void RxKeep(object callback) => _rxBinding?.Roots.Add(callback);

        private void RxAction(VisualElement element, Action click)
        {
            var group = _rxBinding;
            if (group == null || element == null || click == null) return;
            var callback = DelegateSupport.ConvertDelegate<EventCallback<PointerUpEvent>>(
                new Action<PointerUpEvent>(e =>
                {
                    if (e.button != 0 || group.Retired || !_open) return;
                    e.StopPropagation();
                    RxQueue(click);
                }));
            element.pickingMode = PickingMode.Position;
            element.RegisterCallback(callback, TrickleDown.NoTrickleDown);
            group.Clicks.Add((element, callback));
        }

        private VisualElement RxLine(VisualElement parent, float height = 0f, float top = 0f)
        {
            var row = new VisualElement();
            row.style.flexDirection = _rowDirection;
            row.style.minWidth = new StyleLength(0f);
            row.style.flexShrink = new StyleFloat(0f);
            if (height > 0f)
            {
                row.style.height = new StyleLength(RxUnit(height));
                row.style.alignItems = new StyleEnum<Align>(Align.Center);
            }
            if (top > 0f) row.style.marginTop = new StyleLength(RxUnit(top));
            parent.Add(row);
            return row;
        }

        private VisualElement RxStack(VisualElement parent, float weight = 1f, float gap = 0f)
        {
            var slot = new VisualElement();
            SeasonShare(slot, weight);
            if (gap > 0f) slot.style.marginLeft = new StyleLength(RxUnit(gap));
            parent.Add(slot);
            return slot;
        }

        private void RxFixed(VisualElement element, float width)
        {
            element.style.flexGrow = element.style.flexShrink = new StyleFloat(0f);
            element.style.flexBasis = element.style.width = new StyleLength(RxUnit(width));
        }

        private Label RxLabel(VisualElement parent, string text, float size = 15f,
            Color? color = null, bool bold = false, float weight = 1f, bool right = false)
        {
            var label = SeasonLabel(text ?? "", size, color ?? TextColor, right, bold);
            // SeasonLabel shares the host font and clipping support. Its legacy
            // 1920 scale does not apply to the measured pixel layout.
            label.style.fontSize = new StyleLength(RxType(size));
            if (weight > 0f) SeasonShare(label, weight);
            else label.style.flexShrink = new StyleFloat(0f);
            parent.Add(label);
            return label;
        }

        private VisualElement RxCard(VisualElement parent, string title = null, float top = 0f, string hint = null)
        {
            var card = new VisualElement();
            float pad = RxUnit(_rxGraphics ? 6f : 4f);
            var s = card.style;
            s.backgroundColor = new StyleColor(RxSurface.TitleBg);
            s.minWidth = new StyleLength(0f);
            s.flexShrink = new StyleFloat(0f);
            if (top > 0f) s.marginTop = new StyleLength(RxUnit(top));
            s.borderLeftWidth = s.borderRightWidth = s.borderTopWidth = s.borderBottomWidth = new StyleFloat(RxUnit(1f));
            s.borderTopColor = s.borderBottomColor = s.borderLeftColor = s.borderRightColor = new StyleColor(RxSurface.CardBorder);
            s.borderTopLeftRadius = s.borderTopRightRadius = s.borderBottomLeftRadius =
                s.borderBottomRightRadius = new StyleLength(RxUnit(2f));
            Pad(card, pad, pad);
            parent.Add(card);
            if (!string.IsNullOrWhiteSpace(title))
            {
                var line = RxLine(card, RxRow);
                Pad(line, RxUnit(6f), 0f);
                line.style.backgroundColor = new StyleColor(RxSurface.HeadRowBg);
                BroadcastKey(line, SeasonGold, RxUnit(_rxGraphics ? 4f : 3f));
                RxLabel(line, title, _rxGraphics && RxWide ? 16f : 14f, TextColor, true);
                if (!string.IsNullOrWhiteSpace(hint)) RxLabel(line, hint, 12f, DimColor, false, hint.Length > 16 ? 1.4f : 1f, true);
                line.style.marginBottom = new StyleLength(RxUnit(2f));
            }
            return card;
        }

        private VisualElement RxButton(VisualElement parent, string caption, Action click,
            bool selected = false, float weight = 0f)
        {
            var key = RxLine(parent, RxRow);
            var s = key.style;
            s.backgroundColor = new StyleColor(selected ? SeasonGold : RxSurface.TileBg);
            s.marginLeft = new StyleLength(RxUnit(4f));
            s.borderTopLeftRadius = s.borderTopRightRadius = s.borderBottomLeftRadius =
                s.borderBottomRightRadius = new StyleLength(RxUnit(2f));
            Pad(key, RxUnit(RxWide ? 11f : 8f), 0f);
            if (weight > 0f) SeasonShare(key, weight);
            var label = RxLabel(key, caption, 13f,
                selected ? BoxBg : TextColor, true, weight > 0f ? 1f : 0f);
            if (_right) label.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            RxAction(key, click);
            return key;
        }

        // The full plot and the small history plots share one scale convention:
        // zero at the top, one at the bottom. A missing rank breaks the line.
        private static void ChartTrace(MeshGenerationContext ctx, float[] values, float x0, float dx,
            float y0, float h, float px, Color ink, Color wash, int chosen = -1, bool compact = false)
        {
            var p = ctx.painter2D;
            int last = values.Length - 1;
            while (last >= 0 && values[last] < 0f) last--;
            if (last < 0) return;
            Vector2 Point(int i) => new Vector2(x0 + i * dx, y0 + values[i] * h);
            // Only cumulative points have a meaningful area down to zero.
            if (wash.a > 0f && last > 0)
            {
                p.fillColor = wash;
                p.BeginPath();
                p.MoveTo(new Vector2(x0, y0 + h));
                for (int i = 0; i <= last; i++) p.LineTo(Point(i));
                p.LineTo(new Vector2(x0 + last * dx, y0 + h));
                p.LineTo(new Vector2(x0, y0 + h));
                p.Fill();
            }
            p.strokeColor = ink;
            p.lineWidth = (compact ? 1.8f : 2.7f) * px;
            p.BeginPath();
            for (int i = 0; i <= last; i++)
            {
                if (values[i] < 0f) continue;
                if (i == 0 || values[i - 1] < 0f) p.MoveTo(Point(i));
                else p.LineTo(Point(i));
            }
            p.Stroke();
            for (int i = 0; i <= last; i++)
            {
                if (values[i] < 0f) continue;
                bool highlight = i == chosen || i == last;
                if (!highlight && (compact || (dx < px * 9f && i > 0 && values[i - 1] >= 0f))) continue;
                if (highlight && !compact)
                {
                    p.fillColor = new Color(ink.r, ink.g, ink.b, .24f);
                    p.BeginPath(); p.Arc(Point(i), (i == chosen ? 7f : 5f) * px, 0f, 360f); p.Fill();
                }
                p.fillColor = ink;
                p.BeginPath();
                p.Arc(Point(i), (compact ? 2.6f : i == chosen ? 4.6f : i == last ? 3.5f : 2f) * px, 0f, 360f);
                p.Fill();
            }
        }

        private Color ChartWash(Color ink)
        {
            var tone = Color.Lerp(ink, ReviewStripe(_model?.Document), .52f);
            return new Color(tone.r, tone.g, tone.b, .16f);
        }

        private void RxBar(VisualElement parent, float fraction, Color ink, float height = 6f)
        {
            if (!float.IsFinite(fraction)) return;
            var rail = new VisualElement { pickingMode = PickingMode.Ignore };
            var fill = new VisualElement { pickingMode = PickingMode.Ignore };
            rail.style.backgroundColor = new StyleColor(Color.Lerp(RxSurface.CardBorder, RxSurface.TitleBg, .28f));
            rail.style.borderTopRightRadius = rail.style.borderBottomRightRadius =
                fill.style.borderTopRightRadius = fill.style.borderBottomRightRadius = new StyleLength(RxUnit(Math.Min(2f, height * .4f)));
            rail.style.height = fill.style.height = new StyleLength(RxUnit(height));
            rail.style.minWidth = new StyleLength(0f);
            rail.style.flexGrow = new StyleFloat(1f);
            fill.style.width = new StyleLength(Length.Percent(100f * Math.Clamp(fraction, 0f, 1f)));
            fill.style.backgroundColor = new StyleColor(ink);
            rail.Add(fill);
            parent.Add(rail);
        }
    }
}
