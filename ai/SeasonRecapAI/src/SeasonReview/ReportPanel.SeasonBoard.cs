using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // The AI panel uses a 1920 x 1080 reference and a 50/50 width-height match.
        // Evaluate only while building pages. No extra layout polling or game reads.
        private float SeasonScale => (float)Math.Sqrt(Math.Max(1, Screen.width) / 1920d *
            (Math.Max(1, Screen.height) / 1080d));
        private float SeasonCanvasWidth => Math.Max(1, Screen.width) / SeasonScale;
        private bool CompactRail => SeasonCanvasWidth < 1100f;

        // rcx-kit9-v1c (Fable P-1): only a screen of 2200+ px gets the wider 1760 page; 1920 keeps 1536.
        private static float SeasonFullCap => Screen.width >= 2200 ? 1760f : 1536f;

        private float SeasonPageWidth
        {
            get
            {
                float canvas = SeasonCanvasWidth;
                bool full = _panelSize == PanelSize.Full;
                float usable = full
                    ? Math.Min(SeasonFullCap, canvas - 2f * (PanelLayout.FullScreenEdge + PanelLayout.FullScreenPadding) - 2f)
                    : Math.Min(PanelLayout.LargeWidth, canvas * PanelLayout.LargeMaxWidthPercent / 100f) - 2f * 20f - 2f;
                return Math.Max(1f, usable - SideNavWidth);
            }
        }

        private float SeasonRoom()
        {
            float h = Math.Max(1, Screen.height) / SeasonScale;
            h = _panelSize == PanelSize.Full
                ? h - 2f * (PanelLayout.FullScreenEdge + 18f)
                : Math.Min(PanelLayout.LargeHeight, h * PanelLayout.LargeMaxHeightPercent / 100f) - 2f * 14f;
            // Title with AI actions, past seasons, split margin and box borders.
            h -= 106f;
            if (Plugin.RecapOnly && _recapSettings) h -= 36f; // the open settings row sits above the board
            if (_statusSlot) return h - StatusSlotHeight - 2f;
            if (!string.IsNullOrEmpty(_model.Notice)) h -= 26f * _model.Notice.Split('\n').Length;
            return h - (_loading ? 26f : 0f);
        }

        private static Color SeasonGold => _palette.OverlayLabel != null ? AccentColor :
            _palette.Light ? new Color(.46f, .29f, .03f) : new Color(1f, .741f, .149f);
        private static Color SeasonInk(string tone) => tone switch
        {
            "us" => SeasonGold,
            "good" => _palette.Light ? new Color(.02f, .35f, .20f) : new Color(.47f, .93f, .74f),
            "bad" => _palette.Light ? new Color(.63f, .10f, .14f) : new Color(1f, .69f, .71f),
            "neutral" => DimColor,
            _ => TextColor
        };

        private static VisualElement SeasonLine(float height)
        {
            var row = new VisualElement();
            row.style.height = new StyleLength(height);
            row.style.minWidth = new StyleLength(0f);
            row.style.flexShrink = new StyleFloat(0f);
            row.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            row.style.alignItems = new StyleEnum<Align>(Align.Center);
            return row;
        }

        /// <summary>Board text follows the player's text size; on small windows (1280x720) it steps up so it stays readable.</summary>
        private float SeasonPx(float px) => px * Math.Max(1f, TextScale) * (SeasonScale < 0.8f ? 1.15f : 1f);

        private Label SeasonLabel(string value, float px, Color ink, bool right = false, bool bold = false)
        {
            px = SeasonPx(Math.Max(12f, px));
            var l = Text(value ?? "", px, ink, wrap: false);
            l.style.fontSize = new StyleLength(px);
            l.style.minWidth = new StyleLength(0f);
            l.style.flexShrink = new StyleFloat(1f);
            if (_right) l.style.unityTextAlign = new StyleEnum<TextAnchor>(right ? TextAnchor.MiddleRight : TextAnchor.MiddleLeft);
            if (bold) l.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold);
            if (_wrap) l.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            if (_clip)
            {
                l.style.overflow = _hidden;
                Try(() => l.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis));
            }
            l.pickingMode = PickingMode.Ignore;
            return l;
        }

        private static void SeasonShare(VisualElement element, float weight)
        {
            element.style.flexBasis = element.style.minWidth = new StyleLength(0f);
            element.style.flexGrow = new StyleFloat(weight);
            element.style.flexShrink = new StyleFloat(1f);
        }

        private void AddSeasonBoard(VisualElement host)
        {
            var data = _model.Board;
            float room = SeasonRoom();
            bool small = room < 710f;
            // Use the extra height for the rows on a tall canvas.
            float row = small ? 22f : room > 850f ? 30f : 26f, head = small ? 24f : room > 850f ? 30f : 28f;
            float width = Math.Min(SeasonFullCap - 112f, SeasonPageWidth);   // rcx-kit9-v1c: 1424 below 2200 px, 1648 above
            host.style.alignItems = new StyleEnum<Align>(Align.FlexStart);

            if (data.Focus.Length > 0)
            {
                var bar = SeasonLine(small ? 28f : 34f);
                bar.style.width = new StyleLength(width);
                bar.style.backgroundColor = new StyleColor(TitleBg);
                bar.style.borderLeftWidth = new StyleFloat(3f);
                bar.style.borderLeftColor = new StyleColor(SeasonGold);
                for (int i = 0; i < data.Focus.Length; i++)
                {
                    bool us = i == 0 && data.Tiles.Any(t => t.Tone == "us");
                    var item = SeasonLabel(data.Focus[i], 12f, us ? SeasonGold : TextColor,
                        i > 0 && i == data.Focus.Length - 1, us);
                    Pad(item, 10f, 0f);
                    SeasonShare(item, i == 0 ? 1.6f : 1f);   // The standing line is the longest.
                    if (i > 0)
                    {
                        item.style.borderLeftWidth = new StyleFloat(1f);
                        item.style.borderLeftColor = new StyleColor(CardBorder);
                    }
                    bar.Add(item);
                }
                host.Add(Spaced(bar, 0f, 8f));
                room -= (small ? 28f : 34f) + 8f;
            }
            if (data.Tiles.Count > 0)
            {
                var kpis = SeasonLine(small ? 54f : 60f);
                kpis.style.width = new StyleLength(width);
                for (int i = 0; i < data.Tiles.Count; i++)
                {
                    var tile = data.Tiles[i];
                    var cell = new VisualElement();
                    cell.style.backgroundColor = new StyleColor(TileBg);
                    cell.style.height = new StyleLength(small ? 54f : 60f);
                    if (i != 0) cell.style.marginLeft = new StyleLength(8f);
                    SeasonShare(cell, tile.Page == 6 ? 1.38f : 1f);
                    cell.style.maxWidth = new StyleLength(tile.Page == 6 ? 340f : 260f);
                    Pad(cell, 8f, small ? 5f : 8f);
                    Round(cell, 4f);
                    cell.Add(SeasonLabel(tile.Label, 11f, DimColor));
                    var values = SeasonLine(28f);
                    if (tile.Form != null)
                    {
                        var gap = new VisualElement();
                        gap.style.flexGrow = new StyleFloat(1f);
                        values.Add(gap);
                        foreach (char code in tile.Form)
                        {
                            Color ink = SeasonInk(code == 'W' ? "good" : code == 'L' ? "bad" : "neutral");
                            var chip = SeasonLabel(_recapStrings.Get("details.result." + code), 11f, ink);
                            chip.style.width = chip.style.height = new StyleLength(width < 890f ? 16f : 19f);
                            chip.style.marginLeft = new StyleLength(3f);
                            chip.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                            chip.style.backgroundColor = new StyleColor(new Color(ink.r, ink.g, ink.b, .14f));
                            Round(chip, 3f);
                            values.Add(chip);
                        }
                    }
                    else
                    {
                        bool goal = tile.Page == 6;
                        var hintInk = tile.Tone == "us" ? (tile.Hint?.StartsWith("▲", StringComparison.Ordinal) == true ?
                            SeasonInk("good") : SeasonInk("bad")) : tile.Tone == null ? DimColor : SeasonInk(tile.Tone);
                        var hint = SeasonLabel(tile.Hint, 11f, hintInk);
                        hint.style.flexGrow = new StyleFloat(1f);
                        values.Add(hint);
                        string text = goal ? "● " + tile.Value : tile.Value;
                        var value = SeasonLabel(text, text.Length > 10 || (goal && text.Length > 7) ? 12f : 20f,
                            goal || tile.Tone == "us" ? SeasonInk(tile.Tone) : TextColor, true, true);
                        value.style.marginLeft = new StyleLength(3f);
                        values.Add(value);
                    }
                    cell.Add(values);
                    kpis.Add(cell);
                }
                host.Add(Spaced(kpis, 0f, 8f));
                room -= (small ? 54f : 60f) + 8f;
            }
            if (data.Boxes.Count == 0 && data.Tiles.Count == 0)
            {
                // An archived document may have no SeasonData. Use its original, localized cover facts.
                var identity = SeasonLabel(_model.Club + "  " + _model.CoverTitle, 20f, SeasonGold, bold: true);
                identity.style.maxWidth = new StyleLength(width);
                host.Add(Spaced(identity, 6f, 8f));
                foreach (var t in _model.Tiles.Take((int)Math.Max(0, (room - 48f) / row)))
                    host.Add(SeasonLabel(t.Label + "    " + t.Value, 12f, TextColor));
                return;
            }
            // First-fit, with one shared three-column grid. Pack small boxes into earlier holes.
            var bands = new List<List<(BoardBox Box, BoardBox Below, int Span)>>();
            var recent = data.Boxes.FirstOrDefault(b => b.Id == "recent");
            bool pair = recent != null && data.Boxes.Any(b => b.Id == "comps");
            foreach (var box in data.Boxes)
            {
                if (box.Id == "recent" && pair) continue;
                int span = box.Id == "trend" ? 2 : 1;
                var line = bands.FirstOrDefault(b => b.Sum(item => item.Span) + span <= 3);
                if (line == null) { line = new(); bands.Add(line); }
                line.Add((box, box.Id == "comps" ? recent : null, span));
            }
            float[] widths = { (width - 16f) * .384f, (width - 16f) * .285f, (width - 16f) * .331f };
            float Height(BoardBox b) => b == null ? 0f : head + (b.Id == "trend" ? 5 :
                b.Rows.Count + (b.Headers.Length > 0 ? 1 : 0)) * row;
            float Minimum(BoardBox b) => b == null ? 0f : head +
                (b.Id == "trend" ? 56f : b.Id == "league" ? 2f * row : b.Headers.Length == 0 ? 0f : row);
            for (int at = 0; at < bands.Count; ++at)
            {
                var band = bands[at];
                float h = band.Max(c => Height(c.Box) + Height(c.Below)) + 2f;
                if (h > room && band.All(c => c.Box.Id is "transfers" or "finance" or "next")) break;
                // Exceptional tournament counts: preserve the route to the complete league/cup list.
                float other = band.Where(c => c.Box.Id != "comps").Select(c => Height(c.Box)).DefaultIfEmpty(0f).Max();
                float reserve = 0f;
                for (int later = at + 1; later < bands.Count; ++later)
                    if (bands[later].Any(c => c.Box.Id is "trend" or "board"))
                        reserve += 10f + bands[later].Max(c => Height(c.Box) + Height(c.Below));
                float cap = Math.Max(other, room - reserve - 2f);
                if (h > cap + 2f && band.Any(c => c.Box.Id == "comps")) h = cap + 2f;
                // Summaries may be shorter on limited-height displays. Keep the captions
                // clickable and reserve room for column headings or a readable chart.
                float minimum = band.Max(c => Minimum(c.Box) + Minimum(c.Below)) + 2f;
                if (room < minimum) break;
                h = Math.Clamp(h, minimum, room);
                var strip = SeasonLine(h);
                strip.style.width = new StyleLength(width);
                strip.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
                int col = 0;
                foreach (var (box, below, span) in band)
                {
                    float w = widths[col] + (span == 2 ? 8f + widths[col + 1] : 0f);
                    var card = new VisualElement();
                    card.style.width = new StyleLength(w);
                    if (col > 0) card.style.marginLeft = new StyleLength(8f);
                    card.style.backgroundColor = new StyleColor(TitleBg);
                    Round(card, 4f);
                    float second = Math.Min(Height(below), h - 2f - Minimum(box));
                    AddBoardBox(card, box, w, row, head, h - 2f - second);
                    if (below != null) AddBoardBox(card, below, w, row, head, second);
                    strip.Add(card);
                    col += span;
                }
                host.Add(Spaced(strip, 0f, 8f));
                room -= h + 8f;
            }
        }

        private void AddBoardBox(VisualElement card, BoardBox box, float width, float row, float head, float limit)
        {
            int target = _model.Tabs.FindIndex(t => t.Group == box.Page);
            int take = Math.Min(box.Rows.Count, Math.Max(0, (int)((limit - head) / row) - (box.Headers.Length == 0 ? 0 : 1)));
            // Resolve the logical page at render time. Empty destinations may be absent.
            var title = MakeButton("", Color.clear, () => { if (target >= 0) SelectTab(target); });
            title.style.flexDirection = _rowDirection;
            title.style.alignItems = new StyleEnum<Align>(Align.Center);
            title.style.height = new StyleLength(head);
            title.style.borderBottomWidth = new StyleFloat(1f);
            title.style.borderTopWidth = title.style.borderLeftWidth = title.style.borderRightWidth = new StyleFloat(0f);
            title.style.marginTop = title.style.marginBottom = title.style.marginLeft = title.style.marginRight = new StyleLength(0f);
            Pad(title, 8f, 0f);
            Round(title, 0f);
            title.Add(SeasonLabel(box.Title, 12f, TextColor, bold: true));
            var hint = SeasonLabel(take == box.Rows.Count ? box.Hint : "+" + (box.Rows.Count - take), 11f, DimColor, true);
            SeasonShare(hint, 1f);
            title.Add(hint);
            if (target >= 0) title.Add(SeasonLabel("   →", 12f, DimColor));
            card.Add(title);
            if (box.Id == "trend")
            {
                AddBoardTrend(card, width, Math.Min(row * 5f, limit - head));
                return;
            }

            // Fixed shares for numbers and flexible space for names, identical for head and data.
            int[] weights = box.Id switch
            {
                "league" => new[] { 11, 34, 12, 13, 13, 17 },
                "leaders" => new[] { 32, 42, 26 },
                "transfers" => new[] { 29, 16, 20, 35 },
                "comps" => new[] { 34, 18, 48 },   // m10-fix: the expectation text needs the room
                "board" => new[] { 38, 62 },
                "finance" => new[] { 42, 58 },
                _ => new[] { 19, 55, 26 }
            };
            // Keep our row in view even when the compact board has room for fewer than five clubs.
            int start = box.Id == "league" && take < box.Rows.Count
                ? Math.Clamp(box.Rows.FindIndex(line => line.Tone == "us") - take / 2, 0, box.Rows.Count - take) : 0;
            for (int i = box.Headers.Length > 0 ? -1 : 0; i < take; i++)
            {
                bool header = i < 0;
                string tone = header ? null : box.Rows[start + i].Tone;
                var values = header ? box.Headers : box.Rows[start + i].Cells;
                var line = SeasonLine(row);
                if (tone == "us")
                {
                    var gold = SeasonGold;
                    line.style.backgroundColor = new StyleColor(new Color(gold.r, gold.g, gold.b, .14f));
                }
                else if (header || i % 2 == 1)
                    line.style.backgroundColor = new StyleColor(header ? HeadRowBg : AltRowBg);
                for (int j = 0; j < values.Length; ++j)
                {
                    bool last = j == values.Length - 1;
                    bool numeric = last || box.Id == "league" && j != 1 || box.Id == "transfers" && j == 2;
                    Color ink = header ? DimColor : last || tone == "us" ? SeasonInk(tone)
                        : j == 0 && box.Id is "finance" or "recent" or "next" or "leaders" ? DimColor : TextColor;
                    string text = !header && last && box.Id == "board" ? "●  " + values[j] : values[j];
                    var label = SeasonLabel(text, header ? 11f : 12f, ink, numeric, last && !header && box.Id != "next");
                    label.style.width = new StyleLength(Length.Percent(weights[j]));
                    Pad(label, box.Id == "league" ? 2f : width < 340f ? 4f : 6f, 0f);
                    line.Add(label);
                }
                card.Add(line);
            }
        }

        private void AddBoardTrend(VisualElement parent, float width, float height)
        {
            var data = _model.Board;
            var points = data.Trend;
            if (points.Count < 2) return;
            if (!_absolute)
            {
                parent.Add(SeasonLabel(string.Join("  →  ", points.TakeLast(6).Select(p => _recapStrings.Ordinal(p.Position))),
                    12f, SeasonGold));
                return;
            }
            var plot = new VisualElement();
            plot.style.height = new StyleLength(height);
            plot.style.flexShrink = new StyleFloat(0f);
            parent.Add(plot);
            int lo = points[0].Round, hi = points[^1].Round;
            int bottom = Math.Max(4, Math.Max(data.BandEnd + 1, points.Max(p => p.Position)));
            float dx = (width - 76f) / Math.Max(1, hi - lo), dy = (height - 36f) / (bottom - 1);
            float X(int round) => 36f + (round - lo) * dx;
            float Y(int rank) => 11f + (rank - 1) * dy;
            void Place(VisualElement e, float x, float y, float w, float h)
            {
                e.style.position = new StyleEnum<Position>(Position.Absolute);
                e.style.left = new StyleLength(x);
                e.style.top = new StyleLength(y);
                e.style.width = new StyleLength(w);
                e.style.height = new StyleLength(h);
                plot.Add(e);
            }
            VisualElement Bar(float x, float y, float w, float h, Color color)
            {
                var bar = new VisualElement();
                bar.style.backgroundColor = new StyleColor(color);
                Place(bar, x, y, w, h);
                return bar;
            }
            if (data.BandStart > 0)
            {
                var good = SeasonInk("good");
                float y = Math.Max(2f, Y(data.BandStart) - dy / 2);
                Bar(X(lo), y, width - 76f, Y(data.BandEnd) + dy / 2 - y, new Color(good.r, good.g, good.b, .12f));
            }
            foreach (int rank in new[] { 1, bottom })
            {
                Bar(X(lo), Y(rank), width - 76f, 1f, CardBorder);
                Place(SeasonLabel(rank.ToString(), 11f, DimColor, true), 0f, Y(rank) - 8f, 28f, 16f);
            }
            int ticks = Math.Min(4, Math.Max(1, hi - lo));
            for (int i = 0; i <= ticks; ++i)
            {
                int round = lo + (hi - lo) * i / ticks;
                var tick = SeasonLabel(_recapStrings.Format("rcfm.b.round", ("n", round)), 11f, DimColor);
                tick.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                Place(tick, X(round) - 28f, height - 19f, 56f, 16f);
            }
            // One segment per pair of observations. Missing rounds retain their actual horizontal distance.
            for (int i = 1; i < points.Count; ++i)
            {
                var a = points[i - 1];
                var b = points[i];
                float x = X(a.Round), y = Y(a.Position), u = X(b.Round) - x, v = Y(b.Position) - y;
                var segment = Bar(x, y - 1f, (float)Math.Sqrt(u * u + v * v) + .5f, 2f, SeasonGold);
                if (!Try(() =>
                {
                    segment.style.transformOrigin = new StyleTransformOrigin(new TransformOrigin(Length.Percent(0f), Length.Percent(50f), 0f));
                    segment.style.rotate = new StyleRotate(new Rotate(new Angle(Mathf.Atan2(v, u) * Mathf.Rad2Deg, AngleUnit.Degree)));
                })) segment.style.width = new StyleLength(3f);
            }
            float end = Y(points[^1].Position);
            Round(Bar(X(hi) - 3f, end - 3f, 6f, 6f, SeasonGold), 3f);
            Place(SeasonLabel(_recapStrings.Ordinal(points[^1].Position), 11f, SeasonGold, true, true),
                X(hi) + 3f, end - 8f, 32f, 16f);
        }
    }
}
