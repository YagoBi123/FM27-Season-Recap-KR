using System;
using System.Collections.Generic;
using System.Linq;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // The achievements page: a summary strip, a detail box, the season's achievements grouped
    // by category as clickable cards, the near misses and the codex. Clicking (or, where the
    // game allows it, hovering) an achievement shows how it is earned in the detail box.
    internal sealed partial class ReportPanel
    {
        private bool _hoverProbed, _hoverWorks;
        private readonly List<object> _hoverHandlers = new();

        private sealed record BadgeInfo(string Name, string TierLabel, Color Color, string Category, string Season,
            string History, string How, string Steps, string Next);

        private sealed record DetailLabels(string How, string Steps, string Season, string Hint);

        private VisualElement _tooltip;

        /// <summary>Runs the actions when the pointer enters and leaves the element, if the game build supports it. Clicks always work.</summary>
        private void OnHover(VisualElement element, Action enter, Action leave)
        {
            if (_hoverProbed && !_hoverWorks) return;
            try
            {
                var entered = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(
                    new Action<PointerEnterEvent>(_ => Guarded("hover", enter)));
                element.RegisterCallback(entered, TrickleDown.NoTrickleDown);
                _hoverHandlers.Add(entered);
                if (leave != null)
                {
                    var left = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(
                        new Action<PointerLeaveEvent>(_ => Guarded("hover end", leave)));
                    element.RegisterCallback(left, TrickleDown.NoTrickleDown);
                    _hoverHandlers.Add(left);
                }
                _hoverProbed = _hoverWorks = true;
            }
            catch (Exception e)
            {
                if (!_hoverProbed) Plugin.L.LogInfo("Panel: hover details unavailable (" + e.Message + "); clicking shows them.");
                _hoverProbed = true;
                _hoverWorks = false;
            }
        }

        private VisualElement DetailBox(string hint)
        {
            var box = new VisualElement();
            box.style.flexShrink = new StyleFloat(0f);
            box.style.minHeight = new StyleLength(64f);
            box.style.marginTop = new StyleLength(4f);
            box.style.marginBottom = new StyleLength(10f);
            box.style.backgroundColor = new StyleColor(HighlightBg);
            box.style.borderLeftWidth = new StyleFloat(4f);
            box.style.borderLeftColor = new StyleColor(AccentColor);
            Round(box, 8f);
            Pad(box, 14f, 10f);
            box.Add(Text(hint ?? "", 13f, DimColor));
            return box;
        }

        private void ShowDetail(VisualElement box, BadgeInfo info, DetailLabels labels)
        {
            box.Clear();
            // Nothing in the details takes the pointer, so a floating card never steals the hover.
            static void Put(VisualElement parent, VisualElement child)
            {
                child.pickingMode = PickingMode.Ignore;
                parent.Add(child);
            }
            box.style.borderLeftColor = new StyleColor(info.Color);
            var head = new VisualElement();
            if (_rows) head.style.flexDirection = _rowDirection;
            head.style.alignItems = new StyleEnum<Align>(Align.Center);
            if (Plugin.RecapOnly)
            {
                head.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
                Put(head, Text(PanelText.Bold(info.Name), 13f, TextColor, rich: true));
            }
            else
            {
                Put(head, Text(PanelText.Bold(info.Name), 17f, TextColor, rich: true, wrap: false));
            }
            var chip = Text(PanelText.Bold(info.TierLabel ?? ""), 11.5f, new Color(0.10f, 0.08f, 0.03f, 1f), rich: true, wrap: false);
            chip.style.backgroundColor = new StyleColor(info.Color);
            chip.style.marginLeft = new StyleLength(10f);
            Round(chip, 8f);
            Pad(chip, 8f, 2f);
            Put(head, chip);
            if (!string.IsNullOrEmpty(info.Category))
            {
                var category = Text(info.Category, 12f, DimColor, wrap: false);
                category.style.marginLeft = new StyleLength(10f);
                Put(head, category);
            }
            if (!string.IsNullOrEmpty(info.History))
            {
                var history = Text(PanelText.Bold(info.History), 11f, new Color(0.16f, 0.11f, 0f, 1f), rich: true, wrap: false);
                history.style.backgroundColor = new StyleColor(NewChip);
                history.style.marginLeft = new StyleLength(8f);
                Round(history, 7f);
                Pad(history, 6f, 1f);
                Put(head, history);
            }
            Put(box, head);
            void Line(string label, string value, Color color)
            {
                if (string.IsNullOrEmpty(value)) return;
                var line = Text(PanelText.Bold(label) + "  " + PanelText.Escape(value), 13.5f, color, rich: true);
                line.style.marginTop = new StyleLength(4f);
                Put(box, line);
            }
            Line(labels.Season, info.Season, TextColor);
            Line(labels.How, info.How, TextColor);
            Line(labels.Steps, info.Steps, DimColor);
            if (!string.IsNullOrEmpty(info.Next))
            {
                var next = Text("→ " + info.Next, 12.5f, AccentColor);
                next.style.marginTop = new StyleLength(4f);
                Put(box, next);
            }
        }

        /// <summary>
        /// Shows the achievement's details: in a floating card next to the pointed or clicked
        /// element when the panel can place elements freely, otherwise in the page's detail box.
        /// </summary>
        private void ShowInfo(VisualElement anchor, VisualElement detailBox, BadgeInfo info, DetailLabels labels)
        {
            if (detailBox != null || !_absolute || _box == null)
            {
                if (detailBox != null) ShowDetail(detailBox, info, labels);
                return;
            }
            if (_tooltip == null)
            {
                _tooltip = new VisualElement { name = OwnName + "Tooltip" };
                _tooltip.pickingMode = PickingMode.Ignore;
                _tooltip.style.position = new StyleEnum<Position>(Position.Absolute);
                _tooltip.style.width = new StyleLength(380f);
                _tooltip.style.backgroundColor = new StyleColor((Plugin.RecapOnly ? TitleBg : new Color(0.035f, 0.055f, 0.090f, 0.98f)));
                _tooltip.style.borderTopWidth = _tooltip.style.borderBottomWidth = _tooltip.style.borderRightWidth = new StyleFloat(1f);
                _tooltip.style.borderTopColor = _tooltip.style.borderBottomColor = _tooltip.style.borderRightColor = new StyleColor(CardBorder);
                _tooltip.style.borderLeftWidth = new StyleFloat(4f);
                Round(_tooltip, 8f);
                Pad(_tooltip, 14f, 10f);
            }
            ShowDetail(_tooltip, info, labels);
            if (_tooltip.parent == null) _box.Add(_tooltip);
            _tooltip.BringToFront();

            // Below the element, or above it near the bottom of the panel; never past the sides.
            var target = anchor.worldBound;
            var frame = _box.worldBound;
            const float width = 380f, estimate = 190f;
            float left = Math.Max(8f, Math.Min(target.x - frame.x, frame.width - width - 8f));
            float top = target.yMax - frame.y + 6f;
            if (top + estimate > frame.height) top = Math.Max(8f, target.y - frame.y - estimate - 6f);
            _tooltip.style.left = new StyleLength(left);
            _tooltip.style.top = new StyleLength(top);
        }

        private void HideTooltip()
        {
            try { _tooltip?.RemoveFromHierarchy(); }
            catch (Exception) { }
        }

        /// <summary>A clickable card or chip; children never take the pointer, so the whole thing reacts.</summary>
        private Button Selectable(Color background, Action select)
        {
            var button = MakeButton("", background, select);
            button.style.marginLeft = button.style.marginTop = new StyleLength(0f);
            button.style.paddingLeft = button.style.paddingRight = button.style.paddingTop = button.style.paddingBottom = new StyleLength(0f);
            button.style.borderTopWidth = button.style.borderBottomWidth = button.style.borderLeftWidth = button.style.borderRightWidth = new StyleFloat(0f);
            OnHover(button, select, HideTooltip);
            return button;
        }

        private static void NoPointer(VisualElement element) => element.pickingMode = PickingMode.Ignore;

        /// <summary>The mod's medal picture for a tier, or a coloured disc with the tier name when it cannot be shown.</summary>
        private VisualElement Medal(BadgeTier tier, string label, float size, bool picture = true)
        {
            if (picture && ReportArtwork.Medal((int)tier) is { } art && Picture(art, size, size) is { } image)
            {
                image.style.flexShrink = new StyleFloat(0f);
                return image;
            }
            var disc = Text(PanelText.Bold(label ?? ""), size * 0.36f, new Color(0.10f, 0.08f, 0.03f, 1f), rich: true, wrap: false);
            disc.style.width = disc.style.height = new StyleLength(size);
            disc.style.minWidth = new StyleLength(size);
            disc.style.flexShrink = new StyleFloat(0f);
            disc.style.backgroundColor = new StyleColor(MedalColor(tier));
            Round(disc, size / 2f);
            disc.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            return disc;
        }

        /// <summary>The achievement's own picture in a frame of its tier's colour, or null when it cannot be shown.</summary>
        private VisualElement Emblem(Badge badge, Color frame)
        {
            if (ReportArtwork.BadgeIcon(badge.Id, badge.Category) is not { } art) return null;
            float size = badge.Tier == BadgeTier.Legend ? 48f : 44f;
            if (Picture(art, size - 6f, size - 6f) is not { } image) return null;
            var box = new VisualElement();
            box.style.width = box.style.height = new StyleLength(size);
            box.style.minWidth = new StyleLength(size);
            box.style.flexShrink = new StyleFloat(0f);
            box.style.alignItems = new StyleEnum<Align>(Align.Center);
            box.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            box.style.backgroundColor = new StyleColor(frame);
            Round(box, 9f);
            Round(image, 7f);
            box.Add(image);
            return box;
        }

        /// <summary>An achievement picture of any id in a frame, or the medal when the picture cannot be shown.</summary>
        private VisualElement EmblemFor(string id, string category, BadgeTier tier, Color frame, float size, string label)
        {
            if (ReportArtwork.BadgeIcon(id, category) is { } art && Picture(art, size - 6f, size - 6f) is { } image)
            {
                var box = new VisualElement();
                box.style.width = box.style.height = new StyleLength(size);
                box.style.minWidth = new StyleLength(size);
                box.style.flexShrink = new StyleFloat(0f);
                box.style.alignItems = new StyleEnum<Align>(Align.Center);
                box.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                box.style.backgroundColor = new StyleColor(frame);
                Round(box, size * 0.2f);
                Round(image, size * 0.16f);
                box.Add(image);
                return box;
            }
            return Medal(tier, label, size - 4f);
        }

        /// <summary>Challenges as cards: picture, name, goal tier and how it went.</summary>
        private VisualElement ChallengeTiles(ChallengeBoard board)
        {
            var root = new VisualElement();
            root.style.flexShrink = new StyleFloat(0f);
            var labels = new DetailLabels(board.HowLabel, board.StepsLabel, null, board.Hint);
            VisualElement detail = _absolute ? null : DetailBox(board.Hint);
            if (detail != null) root.Add(detail);
            var grid = new VisualElement();
            if (_rows) grid.style.flexDirection = _rowDirection;
            grid.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
            grid.style.marginTop = new StyleLength(4f);
            root.Add(grid);
            var good = Plugin.RecapOnly ? BriefGood : new Color(0.37f, 0.83f, 0.54f, 1f);
            var bad = Plugin.RecapOnly ? BriefBad : new Color(1f, 0.48f, 0.48f, 1f);
            var going = Plugin.RecapOnly ? AccentColor : new Color(1f, 0.83f, 0.30f, 1f);
            foreach (var item in board.Items)
            {
                var medalColor = MedalColor(item.Goal);
                var info = new BadgeInfo(item.Name, item.GoalLabel, medalColor, (board.GoalLabel ?? "") + " " + item.GoalLabel,
                    item.Status, null, item.How, item.Steps, null);
                Button tile = null;
                tile = Selectable(Color.Lerp(TileBg, medalColor, (Plugin.RecapOnly ? item.State > 0 ? 0.08f : 0.04f : item.State > 0 ? 0.16f : 0.06f)), () => ShowInfo(tile, detail, info, labels));
                if (_rows) tile.style.flexDirection = _rowDirection;
                tile.style.alignItems = new StyleEnum<Align>(Align.Center);
                if (Plugin.RecapOnly)
                {
                    tile.style.width = new StyleLength(Length.Percent(WidePage ? 32f : 48f));
                    tile.style.minHeight = new StyleLength(64f);
                }
                else
                {
                    tile.style.width = new StyleLength(244f);
                    tile.style.height = new StyleLength(64f);
                }
                tile.style.marginRight = new StyleLength(6f);
                tile.style.marginBottom = new StyleLength(6f);
                tile.style.borderLeftWidth = new StyleFloat(4f);
                tile.style.borderLeftColor = new StyleColor(item.State > 0 ? good : item.State < 0 ? bad : medalColor);
                if (!Plugin.RecapOnly)
                {
                    if (item.State < 0) tile.style.opacity = new StyleFloat(0.6f);
                }
                Round(tile, 6f);
                Pad(tile, 8f, 4f);
                var emblem = EmblemFor(item.Id, item.Category, item.Goal, medalColor, 44f, item.GoalLabel);
                emblem.style.marginRight = new StyleLength(8f);
                NoPointer(emblem);
                tile.Add(emblem);
                var text = new VisualElement();
                text.style.flexGrow = new StyleFloat(1f);
                text.style.flexShrink = new StyleFloat(1f);
                text.style.minWidth = new StyleLength(0f);
                if (_clip) text.style.overflow = _hidden;
                NoPointer(text);
                var color = item.State > 0 ? good : item.State < 0 ? bad : going;
                foreach (var line in new[]
                {
                    Text(PanelText.Bold(item.Name), 13.5f, TextColor, rich: true, wrap: false),
                    Text((board.GoalLabel ?? "") + " " + item.GoalLabel, 11f, DimColor, wrap: false),
                    Text(PanelText.Bold(((Plugin.RecapOnly ? item.State > 0 ? "+ " : item.State < 0 ? "- " : "" : item.State > 0 ? "✓ " : item.State < 0 ? "✗ " : "")) + item.Status), 11.5f, color, rich: true, wrap: false),
                })
                {
                    NoPointer(line);
                    text.Add(line);
                }
                tile.Add(text);
                grid.Add(tile);
            }
            return root;
        }

        private VisualElement BadgeGrid(AchievementShelf shelf)
        {
            var root = new VisualElement();
            root.style.flexShrink = new StyleFloat(0f);
            var labels = new DetailLabels(shelf.HowLabel, shelf.StepsLabel, shelf.SeasonLabel, shelf.Hint);

            // Summary strip: score, verdict and career on the left, medal count per tier on the right.
            var summary = new VisualElement();
            if (_rows) summary.style.flexDirection = _rowDirection;
            summary.style.alignItems = new StyleEnum<Align>(Align.Center);
            summary.style.marginTop = new StyleLength(4f);
            summary.style.marginBottom = new StyleLength(6f);
            summary.style.backgroundColor = new StyleColor(Color.Lerp(TileBg, shelf.RankLevel >= 3 ? LegendMedal : GoldMedal, 0.10f));
            Round(summary, 8f);
            Pad(summary, 14f, 10f);
            var copy = new VisualElement();
            copy.style.flexGrow = new StyleFloat(1f);
            copy.style.flexShrink = new StyleFloat(1f);
            copy.style.minWidth = new StyleLength(0f);
            if (shelf.Score != null)
            {
                copy.Add(Text(shelf.ScoreLabel, 11.5f, DimColor, wrap: false));
                copy.Add(Text(PanelText.Bold(shelf.Score), 20f, TextColor, rich: true, wrap: false));
            }
            if (shelf.Rank != null) copy.Add(Text(shelf.Rank, 13f, TextColor));
            if (shelf.Career != null) copy.Add(Text(shelf.Career, 12f, DimColor));
            summary.Add(copy);
            foreach (var tier in new[] { BadgeTier.Legend, BadgeTier.Gold, BadgeTier.Silver, BadgeTier.Bronze })
            {
                int count = shelf.Count(tier);
                var color = MedalColor(tier);
                var box = new VisualElement();
                box.style.width = new StyleLength(60f);
                box.style.flexShrink = new StyleFloat(0f);
                box.style.marginLeft = new StyleLength(6f);
                box.style.alignItems = new StyleEnum<Align>(Align.Center);
                box.style.backgroundColor = new StyleColor(Color.Lerp(TileBg, color, count > 0 ? 0.22f : 0.05f));
                if (!Plugin.RecapOnly)
                {
                    box.style.opacity = new StyleFloat(count > 0 ? 1f : 0.45f);
                }
                Round(box, 7f);
                Pad(box, 4f, 6f);
                var tallyMedal = Medal(tier, shelf.TierLabel(tier), 24f);
                NoPointer(tallyMedal);
                box.Add(tallyMedal);
                var number = Text(PanelText.Bold(count.ToString()), 19f, (Plugin.RecapOnly ? TextColor : color), rich: true, wrap: false);
                number.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                box.Add(number);
                var label = Text(shelf.TierLabel(tier), 11f, DimColor, wrap: false);
                label.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                box.Add(label);
                summary.Add(box);
            }
            root.Add(summary);

            // The details follow the pointer; a fixed box is the fallback when elements cannot float.
            VisualElement detail = _absolute ? null : DetailBox(shelf.Hint);
            root.Add(detail ?? Spaced(Text(shelf.Hint ?? "", 12.5f, DimColor), 2f, 6f));

            // The achievements by category.
            foreach (var (categoryId, categoryLabel) in shelf.Categories)
            {
                var inCategory = shelf.Badges.Where(b => b.Category == categoryId).ToList();
                if (inCategory.Count == 0) continue;
                var heading = Text(PanelText.Bold(categoryLabel) + "  " + inCategory.Count, 13.5f, AccentColor, rich: true, wrap: false);
                heading.style.marginTop = new StyleLength(6f);
                heading.style.marginBottom = new StyleLength(4f);
                root.Add(heading);
                var grid = new VisualElement();
                if (_rows) grid.style.flexDirection = _rowDirection;
                grid.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
                foreach (var badge in inCategory)
                {
                    var medalColor = MedalColor(badge.Tier);
                    var info = new BadgeInfo(badge.Name, shelf.TierLabel(badge.Tier), medalColor, categoryLabel, badge.Detail,
                        shelf.History(badge), badge.How, badge.Steps, badge.Next);
                    Button tile = null;
                    tile = Selectable(Color.Lerp(TileBg, medalColor, (Plugin.RecapOnly ? badge.Tier == BadgeTier.Legend ? 0.14f : 0.08f : badge.Tier == BadgeTier.Legend ? 0.22f : 0.10f)),
                        () => ShowInfo(tile, detail, info, labels));
                    if (_rows) tile.style.flexDirection = _rowDirection;
                    tile.style.alignItems = new StyleEnum<Align>(Align.Center);
                    if (Plugin.RecapOnly)
                    {
                        tile.style.width = new StyleLength(Length.Percent(WidePage ? 32f : 48f));
                        tile.style.minHeight = new StyleLength(64f);
                    }
                    else
                    {
                        tile.style.width = new StyleLength(WidePage ? 304f : 244f);   // m9-fix (PC 2560: subtitles cut at 244 px)
                        tile.style.height = new StyleLength(64f);
                    }
                    tile.style.marginRight = new StyleLength(6f);
                    tile.style.marginBottom = new StyleLength(6f);
                    tile.style.borderLeftWidth = new StyleFloat(4f);
                    tile.style.borderLeftColor = new StyleColor(medalColor);
                    Round(tile, 6f);
                    Pad(tile, 8f, 4f);

                    var medal = Emblem(badge, medalColor) ?? Medal(badge.Tier, shelf.TierLabel(badge.Tier), badge.Tier == BadgeTier.Legend ? 46f : 42f);
                    medal.style.marginRight = new StyleLength(8f);
                    NoPointer(medal);
                    tile.Add(medal);

                    var text = new VisualElement();
                    text.style.flexGrow = new StyleFloat(1f);
                    text.style.flexShrink = new StyleFloat(1f);
                    text.style.minWidth = new StyleLength(0f);
                    if (_clip) text.style.overflow = _hidden;
                    NoPointer(text);
                    string title = PanelText.Bold(badge.Name);
                    if (badge.First && shelf.NewLabel != null) title += "  <color=#FFD34D>" + PanelText.Escape(shelf.NewLabel) + "</color>";
                    var name = Text(title, 13.5f, TextColor, rich: true, wrap: false);
                    NoPointer(name);
                    text.Add(name);
                    var reason = Text(badge.Detail ?? "", 12f, DimColor, wrap: Plugin.RecapOnly);
                    NoPointer(reason);
                    text.Add(reason);
                    if (badge.Next != null && badge.Progress is double progress)
                    {
                        var bar = Bar(progress, medalColor, 120f);
                        bar.style.marginTop = new StyleLength(3f);
                        NoPointer(bar);
                        text.Add(bar);
                    }
                    tile.Add(text);
                    grid.Add(tile);
                }
                root.Add(grid);
            }

            // Near misses: also selectable.
            if (shelf.NearMisses.Count > 0)
            {
                var heading = Text(PanelText.Bold(shelf.NearTitle), 13.5f, DimColor, rich: true, wrap: false);
                heading.style.marginTop = new StyleLength(8f);
                heading.style.marginBottom = new StyleLength(4f);
                root.Add(heading);
                var misses = new VisualElement();
                if (_rows) misses.style.flexDirection = _rowDirection;
                misses.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
                foreach (var miss in shelf.NearMisses)
                {
                    var info = new BadgeInfo(miss.Name, shelf.NearTitle, BronzeMedal, shelf.CategoryLabel(miss.Category ?? ""),
                        null, null, miss.How, miss.Steps, miss.Detail);
                    Button line = null;
                    line = Selectable(new Color(1f, 1f, 1f, 0.03f), () => ShowInfo(line, detail, info, labels));
                    if (_rows) line.style.flexDirection = _rowDirection;
                    line.style.alignItems = new StyleEnum<Align>(Align.Center);
                    line.style.width = new StyleLength(300f);
                    line.style.marginRight = new StyleLength(6f);
                    line.style.marginBottom = new StyleLength(5f);
                    Round(line, 6f);
                    Pad(line, 8f, 5f);
                    var name = Text(miss.Name, 12.5f, TextColor, wrap: false);
                    name.style.width = new StyleLength(110f);
                    name.style.flexShrink = new StyleFloat(0f);
                    NoPointer(name);
                    line.Add(name);
                    var bar = Bar(miss.Progress, BronzeMedal, 56f);
                    NoPointer(bar);
                    line.Add(bar);
                    var left = Text(miss.Detail, 11f, DimColor, wrap: false);
                    left.style.marginLeft = new StyleLength(6f);
                    NoPointer(left);
                    line.Add(left);
                    misses.Add(line);
                }
                root.Add(misses);
            }
            return root;
        }

        /// <summary>The codex: one line per category with a chip per achievement, coloured by the
        /// best tier ever earned; achievements not yet earned stay dim. Every chip can be selected.</summary>
        /// <summary>A thin track filled in the accent colour to the given share.</summary>
        private static VisualElement ProgressBar(int part, int whole, float width, float height)
        {
            float share = whole <= 0 ? 0f : Math.Max(0f, Math.Min(1f, part / (float)whole));
            var track = new VisualElement();
            track.pickingMode = PickingMode.Ignore;
            track.style.width = new StyleLength(width);
            track.style.height = new StyleLength(height);
            track.style.flexShrink = new StyleFloat(0f);
            track.style.backgroundColor = new StyleColor(new Color(AccentColor.r, AccentColor.g, AccentColor.b, 0.18f));
            Round(track, height / 2f);
            var fill = new VisualElement();
            fill.pickingMode = PickingMode.Ignore;
            fill.style.width = new StyleLength(width * share);
            fill.style.height = new StyleLength(height);
            fill.style.backgroundColor = new StyleColor(AccentColor);
            Round(fill, height / 2f);
            track.Add(fill);
            return track;
        }

        /// <summary>"도감 달성률 58 / 349 · 17%" above a bar.</summary>
        private VisualElement ProgressStrip(string label, int part, int whole, float width, bool big)
        {
            var box = new VisualElement();
            box.style.flexShrink = new StyleFloat(0f);
            int percent = whole <= 0 ? 0 : (int)Math.Round(part * 100.0 / whole);
            box.Add(Text(PanelText.Bold((label ?? "") + "  " + part + " / " + whole + " · " + percent + "%"), big ? 15f : 12f, TextColor, rich: true, wrap: false));
            box.Add(Spaced(ProgressBar(part, whole, width, big ? 7f : 4f), 4f, 0f));
            return box;
        }

        private VisualElement CodexRows(AchievementCodex codex)
        {
            var root = new VisualElement();
            root.style.flexShrink = new StyleFloat(0f);
            var labels = new DetailLabels(codex.HowLabel, codex.StepsLabel, null, codex.Hint);
            VisualElement detail = _absolute ? null : DetailBox(codex.Hint);
            root.Add(detail ?? Spaced(Text(codex.Hint ?? "", 12.5f, DimColor), 2f, 6f));
            int allEarned = codex.Entries.Count(e => e.Best != null);
            if (codex.Entries.Count > 0)
                Try(() => root.Add(Spaced(ProgressStrip(codex.ProgressLabel, allEarned, codex.Entries.Count, 260f, true), 4f, 10f)));
            foreach (var (id, label) in codex.Categories)
            {
                var entries = codex.In(id).ToList();
                if (entries.Count == 0) continue;
                var line = new VisualElement();
                if (_rows) line.style.flexDirection = _rowDirection;
                line.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
                line.style.marginBottom = new StyleLength(6f);
                var head = new VisualElement();
                head.style.width = new StyleLength(104f);
                head.style.flexShrink = new StyleFloat(0f);
                head.Add(Text(PanelText.Bold(label), 12.5f, TextColor, rich: true, wrap: false));
                int got = entries.Count(e => e.Best != null);
                head.Add(Text(got + " / " + entries.Count, 11f, DimColor, wrap: false));
                Try(() => head.Add(Spaced(ProgressBar(got, entries.Count, 88f, 4f), 3f, 0f)));
                line.Add(head);
                var right = new VisualElement();
                right.style.flexGrow = new StyleFloat(1f);
                right.style.flexShrink = new StyleFloat(1f);
                right.style.minWidth = new StyleLength(0f);
                var tiles = new VisualElement();
                if (_rows) tiles.style.flexDirection = _rowDirection;
                tiles.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
                foreach (var entry in entries.Where(e => e.Best != null).OrderByDescending(e => e.Best))
                {
                    var tier = entry.Best.Value;
                    var color = MedalColor(tier);
                    var info = new BadgeInfo(entry.Name, codex.TierLabel(tier), color, label, null, entry.Now ? codex.NowLabel : null, entry.How, entry.Steps, null);
                    Button tile = null;
                    tile = Selectable(Color.Lerp(TileBg, color, entry.Now ? 0.24f : 0.14f), () => ShowInfo(tile, detail, info, labels));
                    if (_rows) tile.style.flexDirection = _rowDirection;
                    tile.style.alignItems = new StyleEnum<Align>(Align.Center);
                    tile.style.width = (Plugin.RecapOnly ? new StyleLength(Length.Percent(WidePage ? 32f : 48f)) : new StyleLength(186f));
                    tile.style.height = new StyleLength(48f);
                    tile.style.marginRight = new StyleLength(5f);
                    tile.style.marginBottom = new StyleLength(5f);
                    tile.style.borderLeftWidth = new StyleFloat(3f);
                    tile.style.borderLeftColor = new StyleColor(color);
                    Round(tile, 6f);
                    Pad(tile, 6f, 3f);
                    var emblem = EmblemFor(entry.Id, entry.Category, tier, color, 36f, codex.TierLabel(tier));
                    emblem.style.marginRight = new StyleLength(7f);
                    NoPointer(emblem);
                    tile.Add(emblem);
                    var text = new VisualElement();
                    text.style.flexGrow = new StyleFloat(1f);
                    text.style.flexShrink = new StyleFloat(1f);
                    text.style.minWidth = new StyleLength(0f);
                    if (_clip) text.style.overflow = _hidden;
                    NoPointer(text);
                    var name = Text(PanelText.Bold(entry.Name), 12f, TextColor, rich: true, wrap: false);
                    NoPointer(name);
                    text.Add(name);
                    string sub = codex.TierLabel(tier) + (entry.Now ? " · " + codex.NowLabel : "");
                    var subText = Text(sub, 11.5f, entry.Now ? AccentColor : DimColor, wrap: false);
                    NoPointer(subText);
                    text.Add(subText);
                    tile.Add(text);
                    tiles.Add(tile);
                }
                if (tiles.childCount > 0) right.Add(tiles);
                var chips = new VisualElement();
                if (_rows) chips.style.flexDirection = _rowDirection;
                chips.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
                chips.style.flexGrow = new StyleFloat(1f);
                chips.style.flexShrink = new StyleFloat(1f);
                chips.style.minWidth = new StyleLength(0f);
                foreach (var entry in entries.Where(e => e.Best == null))
                {
                    bool earned = entry.Best is BadgeTier;
                    var color = entry.Best is BadgeTier tier ? MedalColor(tier) : DimColor;
                    var info = new BadgeInfo(entry.Name, entry.Best is BadgeTier best ? codex.TierLabel(best) : codex.LockedLabel,
                        color, label, null, entry.Now ? codex.NowLabel : null, entry.How, entry.Steps, null);
                    Button chip = null;
                    chip = Selectable(earned ? Color.Lerp(TileBg, color, 0.28f) : new Color(1f, 1f, 1f, 0.03f),
                        () => ShowInfo(chip, detail, info, labels));
                    chip.style.borderLeftWidth = new StyleFloat(3f);
                    chip.style.borderLeftColor = new StyleColor(earned ? color : new Color(1f, 1f, 1f, 0.10f));
                    chip.style.marginRight = new StyleLength(4f);
                    chip.style.marginBottom = new StyleLength(4f);
                    Round(chip, 4f);
                    Pad(chip, 7f, 2f);
                    string name = entry.Now ? entry.Name + " ●" : entry.Name;
                    var text = Text(earned ? PanelText.Bold(name) : PanelText.Escape(name), 11.5f,
                        earned ? TextColor : (Plugin.RecapOnly ? DimColor : new Color(DimColor.r, DimColor.g, DimColor.b, 0.6f)), rich: true, wrap: false);
                    NoPointer(text);
                    chip.Add(text);
                    chips.Add(chip);
                }
                if (chips.childCount > 0) right.Add(chips);
                line.Add(right);
                root.Add(line);
            }
            return root;
        }
    }
}
