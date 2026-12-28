using System;
using System.Collections.Generic;
using System.Linq;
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
        private float RxGap => A3Loose ? 14f : RxSmall ? 8f : 10f;
        private float RxLedgerHeight => A3Loose ? 38f : RxSmall ? 28f : 32f;
        private bool RxTwoColumns => A3Columns >= 2;
        // Scope the two surfaces to this deck, keeping the user's paper/club palette legible.
        private PanelPalette RxSurface => _palette;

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
            Pad(row, RxUnit(4f), 0f);
            if (marked) A3Mark(row);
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
            RxLabel(RxLine(card, RxRow), "기록 없음", 14f, DimColor);
        }
        private VisualElement RxDetailLink(VisualElement host, string id, string caption)
        {
            if (!RxHasDetail(id)) return null;
            return RxButton(RxLine(host, RxRow, RxGap), caption + "  ›", () => RxDetail(id), false, 1f);
        }
        private float RxRow => A3Loose ? 38f : 32f;
        private float RxUnit(float pixels) => pixels / _rxLayoutScale;
        private float RxType(float pixels)
        {
            float size = pixels <= 14 ? 14f : pixels <= 16 ? 16f : pixels <= 20 ? 18f : pixels <= 32 ? 24f : 40f;
            return Math.Max((size <= 14 ? 14f : 15f) / Math.Max(.01f, _rxPixelsPerUnit), RxUnit(size));
        }

        // Only the mount owns routing. A detached tree cannot open an old report.
        private Action<int, string> _rxRoute;
        private void RxOpen(int page)
        {
            if (page >= 0 && page < A3Count) _rxRoute?.Invoke(page, null);
        }
        private void RxRefresh() => _rxRoute?.Invoke(-1, null);
        private void RxDetail(string id) => _rxRoute?.Invoke(-1, id);
        private bool RxHasDetail(string id) => RecapRcx.FindDetail(_model, id) >= 0;

        private sealed class RxBindings
        {
            internal readonly List<object> Roots = new();
            internal readonly List<(VisualElement Element, EventCallback<PointerUpEvent> Callback)> Clicks = new();
            internal readonly List<VisualElement> Paints = new();
            internal readonly List<Action> Detach = new();
            internal bool Retired;

            internal void Release()
            {
                Retired = true;
                foreach (var detach in Detach) try { detach(); } catch (Exception) { }
                Detach.Clear();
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
        private bool _rxLoose;
        private Action _rxPending;
        private void RxQueue(Action action) => _rxPending = action;
        private void RxKeep(object callback) => _rxBinding?.Roots.Add(callback);

        private void RxAction(VisualElement element, Action click)
        {
            var group = _rxBinding;
            if (group == null) { if (!_rxLoose) { _rxLoose = true; Plugin.L.LogWarning("Recap: a button was made outside a chapter and cannot be pressed"); } return; }
            if (element == null || click == null) return;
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
            A3Hover(group, element);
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

        // form-all-v1 (jacob 12-23 "포메이션은 전수조사해서 다확인해"): FM counts one holder and one midfielder as two lines
        // (4-1-1-3-1). When they stand on opposite sides they are one pair, so they share a row; two men who really stand
        // one behind the other (both central) stay on two rows.
        private static T[][] RxPairPivot<T>(T[][] lines, Func<T, float> x)
        {
            for (int i = 1; i + 2 < lines.Length; i++)
            {
                if (lines[i].Length != 1 || lines[i + 1].Length != 1) continue;
                float a = x(lines[i][0]), b = x(lines[i + 1][0]);
                if ((a - 50f) * (b - 50f) >= 0f) continue;
                var rows = lines.ToList();
                rows[i] = new[] { lines[i][0], lines[i + 1][0] }.OrderBy(x).ToArray();
                rows.RemoveAt(i + 1);
                return rows.ToArray();
            }
            return lines;
        }

        // The row spreads its men evenly, which is right for a full line. A man alone on one side, or a lopsided line,
        // moves to the place FM gave him. Returns the shift in percent of the row for each man (left to right).
        private static float[] RxSideShift(float[] x)
        {
            var shift = x.Select((at, i) => at - 100f * (i + .5f) / x.Length).ToArray();
            return shift.Any(s => Math.Abs(s) > 16f) ? shift : new float[x.Length];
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
            float pad = RxUnit(A3Pad);
            var s = card.style;
            s.backgroundColor = new StyleColor(RxSurface.TitleBg);
            s.minWidth = new StyleLength(0f);
            s.flexShrink = new StyleFloat(0f);
            if (top > 0f) s.marginTop = new StyleLength(RxUnit(top));
            s.borderLeftWidth = s.borderRightWidth = s.borderTopWidth = s.borderBottomWidth = new StyleFloat(RxUnit(1f));
            s.borderTopColor = s.borderBottomColor = s.borderLeftColor = s.borderRightColor = new StyleColor(RxSurface.CardBorder);
            s.borderTopLeftRadius = s.borderTopRightRadius = s.borderBottomLeftRadius =
                s.borderBottomRightRadius = new StyleLength(RxUnit(_rxGraphics ? 9f : 3f));
            s.borderTopColor = new StyleColor(Color.Lerp(TitleBg, SeasonGold, .42f));
            Pad(card, pad, RxUnit(A3Loose ? 8f : 4f));
            if (_a3CoverStage) A3StageCard(card, !string.IsNullOrWhiteSpace(title));
            parent.Add(card);
            if (!string.IsNullOrWhiteSpace(title))
            {
                var line = RxLine(card, RxRow);
                Pad(line, RxUnit(6f), 0f);
                if (_rxGraphics)
                {
                    line.style.borderLeftColor = new StyleColor(SeasonGold);
                    line.style.borderLeftWidth = new StyleFloat(RxUnit(3f));
                }
                else line.style.backgroundColor = new StyleColor(RxSurface.HeadRowBg);
                RxLabel(line, title, 18f, TextColor, true);
                if (A3Layout.Known(hint)) RxLabel(line, hint, 14f, DimColor, false, hint.Length > 16 ? 1.4f : 1f, true);
                line.style.marginBottom = new StyleLength(RxUnit(2f));
            }
            return card;
        }

        private VisualElement RxButton(VisualElement parent, string caption, Action click,
            bool selected = false, float weight = 0f, int icon = -1)
        {
            var key = RxLine(parent, RxRow);
            var s = key.style;
            s.backgroundColor = new StyleColor(selected ? TabActiveBg : RxSurface.TileBg);
            if (selected) A3Mark(key);
            s.marginLeft = new StyleLength(RxUnit(4f));
            s.borderTopLeftRadius = s.borderTopRightRadius = s.borderBottomLeftRadius =
                s.borderBottomRightRadius = new StyleLength(RxUnit(4f));
            Pad(key, RxUnit(RxWide ? 11f : 8f), 0f);
            if (weight > 0f) SeasonShare(key, weight);
            var label = RxLabel(key, caption, 14f,
                selected ? SeasonGold : TextColor, true, weight > 0f ? 1f : 0f);
            if (_right) label.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            if (icon >= 0)
            {
                s.marginTop = new StyleLength(RxUnit(4f));
                s.height = new StyleLength(RxUnit(RxRow + 9f));
                s.paddingLeft = new StyleLength(RxUnit(35f));
                s.backgroundColor = new StyleColor(selected ? Color.Lerp(TitleBg, SeasonGold, .13f) : TabBg);
                label.style.fontSize = new StyleLength(RxType(16f));
                A3Decorate(key, icon, selected);
            }
            RxAction(key, click);
            return key;
        }

        private void RxBar(VisualElement parent, float fraction, Color ink, float height = 5f)
        {
            if (!float.IsFinite(fraction)) return;
            if (_a3Rec?.Probe is { } probe) { probe.Bar = fraction; probe.BarOurs = ink == SeasonGold; return; }   // recap-draw-v2
            var rail = new VisualElement { pickingMode = PickingMode.Ignore };
            var fill = new VisualElement { pickingMode = PickingMode.Ignore };
            rail.style.backgroundColor = new StyleColor(CardBorder);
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
