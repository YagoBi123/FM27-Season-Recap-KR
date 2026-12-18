using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // v2.8 in the game: the wrapped deck as coloured tiles and the FUT-style player cards.
    internal sealed partial class ReportPanel
    {
        /// <summary>The player's text size (config Panel.TextScale: 90, 100 or 115 percent).</summary>
        private static int TextScaleStep()
        {
            int value = Plugin.PanelTextScale?.Value ?? 100;
            return value <= 95 ? 90 : value >= 108 ? 115 : 100;
        }

        private static float s_sizeBoost = 1f; // win-full-v1: 1.15 while the review fills the game window
        private static float TextScale => TextScaleStep() / 100f * s_sizeBoost;

        /// <summary>Big buttons on the cover to the season wrapped and the MVP pack tabs.</summary>
        private VisualElement SpotlightButtons(ReportDocument document, bool compact = false)
        {
            var row = new VisualElement();
            row.style.flexShrink = new StyleFloat(0f);
            if (_rows) row.style.flexDirection = _rowDirection;
            row.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
            row.style.marginBottom = new StyleLength(10f);
            foreach (var spot in document.Spotlight)
            {
                string target = spot.Target;
                bool pack = spot.Kind == "pack";
                var back = pack ? new Color(0.42f, 0.16f, 0.70f, 1f) : AccentColor;
                var ink = (Plugin.RecapOnly ? OnAccent(back) : pack ? Color.white : new Color(0.10f, 0.07f, 0.02f, 1f));
                var button = MakeButton("", back, () =>
                {
                    int at = _model?.Tabs.FindIndex(tab => tab.Shows(target)) ?? -1;
                    if (at >= 0) SelectTab(at);
                });
                button.style.minWidth = new StyleLength(compact ? 0f : 300f);
                button.style.marginRight = new StyleLength(compact ? 8f : 10f);
                button.style.marginBottom = new StyleLength(6f);
                button.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
                // motta-ui-v1: compact = one small pill each (title only), so the cover's numbers lead.
                Pad(button, compact ? 12f : 16f, compact ? 5f : 10f);
                Round(button, compact ? 14f : 12f);
                var title = Text(PanelText.Bold(spot.Title + (Plugin.RecapOnly ? "  >" : "  →")), compact ? 13.5f : 17f, ink, rich: true, wrap: false);
                title.pickingMode = PickingMode.Ignore;
                button.Add(title);
                if (!compact)
                {
                    var sub = Text(spot.Sub, 12.5f, (Plugin.RecapOnly ? ink : new Color(ink.r, ink.g, ink.b, 0.8f)), wrap: false);
                    sub.pickingMode = PickingMode.Ignore;
                    button.Add(sub);
                }
                row.Add(button);
            }
            return row;
        }

        /// <summary>Headings of the tab being built, for its "jump to" bar (null when not collecting).</summary>
        private List<(string Text, VisualElement Element)> _headingSink;

        /// <summary>A row of buttons that scroll the tab to each of its headings, and a "back to top" button at the end.</summary>
        private void AddJumpBar(ScrollView view, List<(string Text, VisualElement Element)> headings)
        {
            var strings = (Plugin.RecapOnly ? _recapStrings : Plugin.LoadStrings());
            if (headings.Count >= 3)
            {
                // One quiet row that scrolls sideways: small links with dots between, the label first.
                var bar = new ScrollView(ScrollViewMode.Horizontal);
                bar.style.flexShrink = new StyleFloat(0f);
                bar.style.marginBottom = new StyleLength(10f);
                bar.style.paddingTop = bar.style.paddingBottom = new StyleLength(4f);
                bar.style.borderTopWidth = bar.style.borderBottomWidth = new StyleFloat(1f);
                bar.style.borderTopColor = bar.style.borderBottomColor = new StyleColor(CardBorder);
                var label = Text(strings.Get("panel.jump"), 12f, DimColor, wrap: false);
                label.style.marginRight = new StyleLength(8f);
                label.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold);
                label.style.alignSelf = new StyleEnum<Align>(Align.Center);
                bar.Add(label);
                var seen = new HashSet<string>(System.StringComparer.Ordinal);
                int shown = 0;
                foreach (var (text, element) in headings)
                {
                    if (shown >= 14) break;
                    string name = string.IsNullOrWhiteSpace(text) ? null : text.Trim();
                    if (name == null || !seen.Add(name)) continue;
                    if (name.Length > 18) name = name.Substring(0, 17) + "…";
                    if (shown > 0)
                    {
                        var dot = Text("·", 12f, CardBorder, wrap: false);
                        dot.style.alignSelf = new StyleEnum<Align>(Align.Center);
                        dot.pickingMode = PickingMode.Ignore;
                        bar.Add(dot);
                    }
                    var target = element;
                    var jump = JumpLink(name, () => Try(() =>
                    {
                        float y = target.worldBound.y - view.contentContainer.worldBound.y;
                        view.scrollOffset = new Vector2(0f, System.Math.Max(0f, y - 6f));
                    }));
                    bar.Add(jump);
                    shown++;
                }
                view.Insert((Plugin.RecapOnly ? 1 : 0), bar);
            }
            if (headings.Count >= 2)
            {
                var top = MakeButton(Plugin.RecapOnly ? strings.Get("panel.top") : "▲ " + strings.Get("panel.top"), TabBg, () => Try(() => view.scrollOffset = Vector2.zero));
                top.style.alignSelf = new StyleEnum<Align>(Align.Center);
                top.style.marginTop = new StyleLength(6f);
                top.style.marginBottom = new StyleLength(12f);
                view.Add(top);
            }
        }

        private static Color WrapColor(string theme) => theme switch
        {
            "blue" => new Color(0.14f, 0.36f, 0.95f, 1f),
            "green" => new Color(0.07f, 0.55f, 0.33f, 1f),
            "gold" => new Color(0.85f, 0.62f, 0.12f, 1f),
            "red" => new Color(0.75f, 0.18f, 0.20f, 1f),
            "purple" => new Color(0.45f, 0.22f, 0.85f, 1f),
            "teal" => new Color(0.05f, 0.60f, 0.60f, 1f),
            "pink" => new Color(0.85f, 0.22f, 0.55f, 1f),
            _ => new Color(0.16f, 0.21f, 0.31f, 1f),
        };

        private VisualElement WrapTile(Color background)
        {
            var tile = new VisualElement();
            tile.style.width = (Plugin.RecapOnly ? new StyleLength(Length.Percent(WidePage ? 32f : 48f)) : new StyleLength(262f));
            tile.style.minHeight = new StyleLength(Plugin.RecapOnly ? 158f : 172f);
            tile.style.marginRight = new StyleLength(10f);
            tile.style.marginBottom = new StyleLength(10f);
            tile.style.backgroundColor = new StyleColor(background);
            tile.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            Round(tile, 14f);
            Pad(tile, 16f, 12f);
            return tile;
        }

        private VisualElement WrappedTiles(WrappedDeck deck)
        {
            var root = new VisualElement();
            root.style.flexShrink = new StyleFloat(0f);
            root.Add(Spaced(Text(PanelText.Bold(deck.Title), 18f, TextColor, rich: true), 2f, 8f));
            var grid = new VisualElement();
            grid.style.flexDirection = _rowDirection;
            grid.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
            int total = deck.Slides.Count + 1;
            for (int i = 0; i < deck.Slides.Count; i++)
            {
                var slide = deck.Slides[i];
                var ink = Plugin.RecapOnly ? OnAccent(WrapColor(slide.Theme)) :
                    slide.Theme == "gold" ? new Color(0.10f, 0.07f, 0.02f, 1f) : Color.white;
                var tile = WrapTile(WrapColor(slide.Theme));
                var head = new VisualElement();
                head.style.flexDirection = _rowDirection;
                head.style.alignItems = new StyleEnum<Align>(Align.Center);
                head.Add(Text(PanelText.Bold(slide.Kicker), 11f, Plugin.RecapOnly ? ink : new Color(ink.r, ink.g, ink.b, 0.8f), rich: true, wrap: false));
                var number = Text((i + 1) + " / " + total, 11f, Plugin.RecapOnly ? ink : new Color(ink.r, ink.g, ink.b, 0.6f), wrap: false);
                number.style.marginLeft = new StyleLength(8f);
                head.Add(number);
                tile.Add(head);
                var body = new VisualElement();
                body.style.flexDirection = _rowDirection;
                body.style.alignItems = new StyleEnum<Align>(Align.Center);
                if (slide.Image != null && Picture(slide.Image, 46f, 46f) is { } picture)
                {
                    picture.style.marginRight = new StyleLength(10f);
                    Round(picture, 23f);
                    body.Add(picture);
                }
                var big = Text(PanelText.Bold(slide.Big ?? ""), (Plugin.RecapOnly ? (slide.Big ?? "").Length > 10 ? 18f : 22f : (slide.Big ?? "").Length > 10 ? 22f : 30f), ink, rich: true);
                big.style.flexShrink = new StyleFloat(1f);
                body.Add(big);
                tile.Add(Spaced(body, 4f, 4f));
                tile.Add(Text(PanelText.Bold(slide.Title), 13.5f, ink, rich: true));
                tile.Add(Text(slide.Sub, 11.5f, (Plugin.RecapOnly ? ink : new Color(ink.r, ink.g, ink.b, 0.85f))));
                grid.Add(tile);
            }
            var final = WrapTile(WrapColor("navy"));
            final.style.borderTopWidth = final.style.borderBottomWidth = final.style.borderLeftWidth = final.style.borderRightWidth = new StyleFloat(2f);
            final.style.borderTopColor = final.style.borderBottomColor = final.style.borderLeftColor = final.style.borderRightColor = new StyleColor(AccentColor);
            final.Add(Text(PanelText.Bold(deck.SummaryTitle), 13.5f, AccentColor, rich: true));
            foreach (var (label, value) in deck.Summary)
                final.Add(Text(PanelText.Escape(label) + "  " + PanelText.Bold(value), 12f, TextColor, rich: true, wrap: false));
            if (deck.Tags.Count > 0)
                final.Add(Spaced(Text(string.Join("  ", deck.Tags.Select(t => t.StartsWith("#") ? t : "#" + t)), 11.5f, AccentColor), 4f, 0f));
            grid.Add(final);
            root.Add(grid);
            return root;
        }

        // ── FUT cards ──────────────────────────────────────────────────────

        private static (Color Back, Color Ink, Color Edge) FutColors(FutCard card)
        {
            var dark = new Color(0.14f, 0.09f, 0.03f, 1f);
            switch (card.Kind)
            {
                case "mvp": return (new Color(0.42f, 0.16f, 0.70f, 1f), Color.white, new Color(1f, 0.84f, 0.42f, 1f));
                case "tots": return (new Color(0.10f, 0.22f, 0.62f, 1f), new Color(1f, 0.89f, 0.48f, 1f), new Color(0.55f, 0.72f, 1f, 1f));
                case "boot": return (new Color(0.78f, 0.13f, 0.37f, 1f), Color.white, new Color(1f, 0.65f, 0.80f, 1f));
                case "future": return ((Plugin.RecapOnly ? new Color(0.04f, 0.42f, 0.39f, 1f) : new Color(0.04f, 0.55f, 0.52f, 1f)), Color.white, new Color(0.55f, 0.96f, 0.91f, 1f));
            }
            return card.Tier switch
            {
                4 => (new Color(0.12f, 0.10f, 0.05f, 1f), new Color(0.96f, 0.84f, 0.48f, 1f), new Color(0.85f, 0.69f, 0.22f, 1f)),
                3 => (new Color(0.96f, 0.80f, 0.28f, 1f), dark, Color.white),
                2 => (new Color(0.90f, 0.72f, 0.25f, 1f), dark, new Color(1f, 0.93f, 0.66f, 1f)),
                1 => (new Color(0.72f, 0.75f, 0.79f, 1f), new Color(0.11f, 0.13f, 0.17f, 1f), new Color(0.93f, 0.95f, 0.97f, 1f)),
                _ => ((Plugin.RecapOnly ? new Color(0.76f, 0.52f, 0.33f, 1f) : new Color(0.70f, 0.45f, 0.28f, 1f)), dark, new Color(0.89f, 0.70f, 0.54f, 1f)),
            };
        }

        /// <summary>One card: rating and position, the face, the name and six season numbers.
        /// Every part has a fixed height, so all cards of a row line up whatever they hold.</summary>
        private VisualElement FutCardElement(FutCard card, float scale)
        {
            var (back, ink, edge) = FutColors(card);
            float s = scale;
            float k = 1f / TextScale; // card text keeps its size: the card is drawn to fixed measures
            bool full = s >= 0.9f;
            var soft = (Plugin.RecapOnly ? ink : new Color(ink.r, ink.g, ink.b, 0.75f));

            var box = new VisualElement();
            box.style.width = new StyleLength(156f * s);
            box.style.height = new StyleLength((full ? 236f : 182f) * s);
            box.style.flexShrink = new StyleFloat(0f);
            box.style.marginRight = new StyleLength(10f * s);
            box.style.marginBottom = new StyleLength(10f * s);
            box.style.backgroundColor = new StyleColor(back);
            box.style.borderTopWidth = box.style.borderBottomWidth = box.style.borderLeftWidth = box.style.borderRightWidth = new StyleFloat(full ? 2f : 1.5f);
            box.style.borderTopColor = box.style.borderBottomColor = box.style.borderLeftColor = box.style.borderRightColor = new StyleColor(edge);
            box.style.borderTopLeftRadius = box.style.borderTopRightRadius = new StyleLength(14f * s);
            box.style.borderBottomLeftRadius = box.style.borderBottomRightRadius = new StyleLength(30f * s);
            if (_clip) box.style.overflow = _hidden;
            Pad(box, 9f * s, 8f * s);

            Label Line(string text, float size, Color color, bool bold, float height)
            {
                // Small cards never drop below a readable size.
                var label = Text(bold ? PanelText.Bold(text ?? "") : PanelText.Escape(text ?? ""), System.Math.Max(size * s, 10.5f) * k, color, rich: true, wrap: false);
                label.style.height = new StyleLength(Plugin.RecapOnly ? System.Math.Max(15f, height * s) : height * s);
                if (Plugin.RecapOnly) label.tooltip = NoEmoji(text);
                label.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                if (_clip) label.style.overflow = _hidden;
                label.style.flexShrink = new StyleFloat(0f);
                return label;
            }

            // Top: rating, position and change on the left; the face on the right.
            var top = new VisualElement();
            if (_rows) top.style.flexDirection = _rowDirection;
            top.style.height = new StyleLength(92f * s);
            top.style.flexShrink = new StyleFloat(0f);
            var left = new VisualElement();
            left.style.width = new StyleLength(46f * s);
            left.style.flexShrink = new StyleFloat(0f);
            left.Add(Line(card.Overall.ToString(), 27f, ink, true, 32f));
            left.Add(Line(card.Position, 12f, ink, true, 16f));
            string change = card.Delta is int delta && delta != 0 && full ? (delta > 0 ? "▲" : "▼") + System.Math.Abs(delta) : "";
            left.Add(Line(change, 10f, (Plugin.RecapOnly ? ink : card.Delta > 0 ? new Color(0.12f, 0.62f, 0.30f, 1f) : new Color(0.80f, 0.18f, 0.15f, 1f)), true, 14f));
            top.Add(left);
            var faceBox = new VisualElement();
            faceBox.style.width = faceBox.style.height = new StyleLength(88f * s);
            faceBox.style.flexShrink = new StyleFloat(0f);
            faceBox.style.marginLeft = new StyleLength(2f * s);
            faceBox.style.backgroundColor = new StyleColor(new Color(0f, 0f, 0f, 0.14f));
            faceBox.style.alignItems = new StyleEnum<Align>(Align.Center);
            faceBox.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            Round(faceBox, 12f * s);
            if (_clip) faceBox.style.overflow = _hidden;
            var face = card.Portrait != null ? PlayerPicture(card.Portrait, 88f * s, 88f * s) : PlayerPicture(null, 62f * s, 62f * s);
            faceBox.Add(face);
            top.Add(faceBox);
            box.Add(top);

            // The card kind as a small pill, then the name.
            var pillRow = new VisualElement();
            pillRow.style.height = new StyleLength(18f * s);
            pillRow.style.marginTop = new StyleLength(4f * s);
            pillRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            pillRow.style.flexShrink = new StyleFloat(0f);
            var pill = Line(card.KindLabel, full ? 9.5f : 11f, ink, true, 16f);
            pill.style.backgroundColor = new StyleColor(new Color(0f, 0f, 0f, 0.16f));
            Round(pill, 8f * s);
            Pad(pill, 8f * s, 0f);
            pillRow.Add(pill);
            box.Add(pillRow);
            var name = Line(card.Name, full ? 13.5f : 15f, ink, true, 22f);
            name.style.borderBottomWidth = new StyleFloat(1f);
            name.style.borderBottomColor = new StyleColor(new Color(ink.r, ink.g, ink.b, 0.35f));
            name.style.marginBottom = new StyleLength(5f * s);
            box.Add(name);
            if (!full)
            {
                box.Add(Line(card.Line1, 9f, soft, false, 16f));
                return box;
            }

            // Six numbers in two columns of three.
            for (int row = 0; row < 3; row++)
            {
                var line = new VisualElement();
                if (_rows) line.style.flexDirection = _rowDirection;
                line.style.height = new StyleLength(18f * s);
                line.style.flexShrink = new StyleFloat(0f);
                for (int col = 0; col < 2; col++)
                {
                    int at = col * 3 + row;
                    var cell = new VisualElement();
                    if (_rows) cell.style.flexDirection = _rowDirection;
                    cell.style.width = new StyleLength(67f * s);
                    cell.style.alignItems = new StyleEnum<Align>(Align.Center);
                    if (col == 0) cell.style.marginLeft = new StyleLength(4f * s);
                    if (at < card.Stats.Count)
                    {
                        var value = Text(PanelText.Bold(card.Stats[at].Value.ToString()), 13f * s * k, ink, rich: true, wrap: false);
                        value.style.width = new StyleLength(24f * s);
                        cell.Add(value);
                        cell.Add(Text(card.Stats[at].Label, 10.5f * s * k, soft, wrap: false));
                    }
                    line.Add(cell);
                }
                box.Add(line);
            }
            var foot = Line(card.Line1, 9f, soft, false, 16f);
            foot.style.marginTop = new StyleLength(3f * s);
            box.Add(foot);
            return box;
        }

        private VisualElement FutRow(IEnumerable<FutCard> cards, float scale, bool center)
        {
            var row = new VisualElement();
            row.style.flexDirection = _rowDirection;
            row.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
            if (center) row.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            foreach (var card in cards)
            {
                var face = FutCardElement(card, scale);
                if (center || !Plugin.RecapOnly) row.Add(face); // tactical slots must preserve the formation
                else
                {
                    var slot = new VisualElement();
                    slot.style.width = new StyleLength(Length.Percent(33.3f));
                    slot.style.alignItems = new StyleEnum<Align>(Align.Center);
                    slot.Add(face);
                    row.Add(slot);
                }
            }
            return row;
        }

        /// <summary>A line of the manager's own shape: five columns, each card in its own one.</summary>
        private VisualElement FutPlacedRow(List<FutCard> cards, int[] sides, float scale)
        {
            var row = new VisualElement();
            row.style.flexDirection = _rowDirection;
            row.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            for (int column = -2; column <= 2; column++)
            {
                int at = System.Array.IndexOf(sides, column);
                if (at >= 0)
                {
                    row.Add(FutCardElement(cards[at], scale));
                    continue;
                }
                var gap = new VisualElement();
                gap.style.width = new StyleLength(166f * scale); // a card and its margin
                gap.style.flexShrink = new StyleFloat(0f);
                row.Add(gap);
            }
            return row;
        }

        private VisualElement FutSquadElement(FutSquad squad)
        {
            var root = new VisualElement();
            root.style.flexDirection = _rowDirection;
            root.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
            root.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
            if (squad.Mvp != null)
            {
                var hero = new VisualElement();
                hero.style.alignItems = new StyleEnum<Align>(Align.Center);
                hero.style.marginRight = new StyleLength(18f);
                hero.Add(Spaced(Text(PanelText.Bold(squad.MvpTitle), 14f, AccentColor, rich: true, wrap: false), 0f, 6f));
                hero.Add(FutCardElement(squad.Mvp, 1.2f));
                root.Add(hero);
            }
            if (squad.Lines.Count > 0)
            {
                var pitch = new VisualElement();
                pitch.style.flexGrow = new StyleFloat(1f);
                pitch.style.flexShrink = new StyleFloat(1f);
                pitch.style.minWidth = new StyleLength((Plugin.RecapOnly ? 760f : 560f));
                pitch.style.backgroundColor = new StyleColor(new Color(0.12f, 0.33f, 0.20f, 1f));
                pitch.style.borderTopWidth = pitch.style.borderBottomWidth = pitch.style.borderLeftWidth = pitch.style.borderRightWidth = new StyleFloat(2f);
                pitch.style.borderTopColor = pitch.style.borderBottomColor = pitch.style.borderLeftColor = pitch.style.borderRightColor = new StyleColor(new Color(1f, 1f, 1f, 0.3f));
                Round(pitch, 14f);
                Pad(pitch, 10f, 8f);
                var shapes = squad.Shapes.Count > 0 ? squad.Shapes
                    : new List<FutShape> { new FutShape { Formation = squad.Formation, Lines = squad.Lines } };
                var title = Text(PanelText.Bold(squad.TotsTitle) + "  " + shapes[0].Formation, Plugin.RecapOnly ? 13f : 14f, Plugin.RecapOnly ? Color.white : TextColor, rich: true, wrap: false);
                pitch.Add(Spaced(title, 0f, 6f));
                // Every formation is built at once and only one is shown, so the pictures load as usual.
                var views = new List<VisualElement>();
                var buttons = new List<Button>();
                void Show(int pick)
                {
                    for (int v = 0; v < views.Count; v++)
                        views[v].style.display = new StyleEnum<DisplayStyle>(v == pick ? DisplayStyle.Flex : DisplayStyle.None);
                    for (int v = 0; v < buttons.Count; v++)
                    {
                        buttons[v].style.backgroundColor = new StyleColor(v == pick ? AccentColor : TabBg);
                        if (Plugin.RecapOnly) buttons[v].style.color = new StyleColor(v == pick ? OnAccent(AccentColor) : TextColor);
                    }
                    title.text = ReportPanel.NoEmoji(PanelText.Bold(squad.TotsTitle) + "  " + shapes[pick].Formation);
                }
                if (shapes.Count > 1 && _rows)
                {
                    var bar = new VisualElement();
                    bar.style.flexDirection = _rowDirection;
                    bar.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
                    bar.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                    bar.style.marginBottom = new StyleLength(8f);
                    for (int b = 0; b < shapes.Count; b++)
                    {
                        int chosen = b;
                        string label = shapes[b].Mine && !string.IsNullOrEmpty(squad.MineLabel) ? squad.MineLabel + " " + shapes[b].Formation : shapes[b].Formation;
                        var button = MakeButton(label, TabBg, () => Show(chosen));
                        button.style.marginRight = new StyleLength(6f);
                        button.style.fontSize = new StyleLength((Plugin.RecapOnly ? RecapLayout.Font(12.5f, TextScale) : 12.5f * TextScale));
                        buttons.Add(button);
                        bar.Add(button);
                    }
                    pitch.Add(bar);
                }
                foreach (var shape in shapes)
                {
                    var view = new VisualElement();
                    for (int line = shape.Lines.Count - 1; line >= 0; line--)
                    {
                        var row = shape.Lines[line];
                        var sides = shape.Sides != null && line < shape.Sides.Length ? shape.Sides[line] : null;
                        if (sides != null && sides.Length == row.Count && sides.Distinct().Count() == sides.Length && _rows)
                            view.Add(FutPlacedRow(row, sides, 0.88f));
                        else view.Add(FutRow(row, 0.88f, true));
                    }
                    views.Add(view);
                    pitch.Add(view);
                    if (!_rows) break; // without side-by-side rows only the first formation is shown
                }
                Show(0);
                root.Add(pitch);
            }
            return root;
        }

        private VisualElement FutBinderElement(FutBinder binder)
        {
            var root = new VisualElement();
            root.style.flexShrink = new StyleFloat(0f);
            root.Add(Spaced(Text(binder.Summary, 12.5f, DimColor), 0f, 8f));
            root.Add(FutRow(binder.Cards, 1f, false));
            return root;
        }

        private VisualElement FutMoversElement(FutMovers movers)
        {
            var root = new VisualElement();
            root.style.flexDirection = _rowDirection;
            root.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
            void Column(string title, List<(FutCard Card, int Before)> list, Color tone)
            {
                if (list.Count == 0) return;
                var column = new VisualElement();
                column.style.marginRight = new StyleLength(24f);
                column.Add(Spaced(Text(PanelText.Bold(title), 13.5f, tone, rich: true, wrap: false), 0f, 6f));
                foreach (var (card, before) in list)
                {
                    var line = new VisualElement();
                    line.style.flexDirection = _rowDirection;
                    line.style.alignItems = new StyleEnum<Align>(Align.Center);
                    line.Add(FutCardElement(card, 0.8f));
                    var copy = new VisualElement();
                    copy.Add(Text(PanelText.Bold(card.Name), 13f, TextColor, rich: true, wrap: false));
                    copy.Add(Text(before + " → " + card.Overall + "   " + (card.Delta > 0 ? "▲" : "▼") + System.Math.Abs(card.Delta ?? 0), 13f, tone, wrap: false));
                    line.Add(copy);
                    column.Add(line);
                }
                root.Add(column);
            }
            if (Plugin.RecapOnly)
            {
                Column(movers.UpTitle, movers.Up, BriefGood);
                Column(movers.DownTitle, movers.Down, BriefBad);
            }
            else
            {
                Column(movers.UpTitle, movers.Up, new Color(0.35f, 0.83f, 0.58f, 1f));
                Column(movers.DownTitle, movers.Down, new Color(1f, 0.52f, 0.45f, 1f));
            }
            return root;
        }
    }
}
