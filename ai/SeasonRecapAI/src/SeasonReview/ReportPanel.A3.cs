using System;
using System.Collections.Generic;
using System.Linq;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // Pure decisions also used by the source-only smoke tests. UI sizes below are
    // in design units. Conversion to panel units happens exactly once, in RxUnit.
    internal static class A3Layout
    {
        internal static float Scale(float width, float height, float zoom)
        {
            if (!float.IsFinite(width) || !float.IsFinite(height) || width <= 0 || height <= 0) return 1f;
            float basis = Math.Min(width / 1920f, height / 1080f);
            float normal = basis <= 1f ? Math.Max(8f / 9f, basis)
                : Math.Max(1f, Math.Min(basis, Math.Min(width / 2100f, 8f / 7f)));
            return Math.Max(8f / 9f, normal) * Math.Clamp(zoom, 1f, 2f);
        }

        internal static int Columns(float width, bool wide) =>
            width < 810 ? 1 : width < 1320 ? 2 : wide && width >= 1680 ? 4 : 3;

        internal static int Rows(float width, bool wide) => width < 1320 ? 4 : wide ? 8 : 5;

        internal static bool Known(string s)
        {
            if (string.IsNullOrWhiteSpace(s)) return false;
            string value = s.Trim();
            return value != "-" && value != "–" && value != "—" && value != "?" &&
                value != "N/A" && value != "기록 없음" && value != "자료 없음" &&
                !value.Contains("미확인") && !value.Contains("추정") && !value.Contains("확인 불가");
        }

        internal static int Next(int current, int direction) =>
            Math.Clamp(current + Math.Sign(direction), 0, 6);

        internal static int[] Fields(string[] headers, IList<string[]> rows) =>
            Enumerable.Range(0, headers.Length)
                .Where(i => rows.Any(r => r != null && i < r.Length && Known(r[i]))).ToArray();
    }

    internal sealed partial class ReportPanel
    {
        private bool _a3Loose;
        private bool A3Loose => _a3Loose;
        private int A3Columns => A3Layout.Columns(RxWidth, RxWide);
        private int A3Rows => A3Layout.Rows(RxWidth, RxWide);
        private float _a3Zoom;
        private float A3Zoom => _a3Zoom > 0 ? _a3Zoom : 1f;
        private float A3Pad => RxSmall ? 10f : A3Loose ? 18f : 14f;

        private void A3Stats(VisualElement host, params (string Label, string Value, string Hint)[] items) =>
            A3StatStrip(host, null, items);

        private void A3StatStrip(VisualElement host, Action<VisualElement> last,
            params (string Label, string Value, string Hint)[] items)
        {
            if (_a3Rec != null) { A3RecStrip(host, last, items); return; }   // recap-draw-v2
            // recap-a3-more-v1: the chapter's first strip sits inside its team-colour hero band.
            if (_a3Hero is { } heroText)
            {
                _a3Hero = null;
                A3Hero(host, heroText, last, items);
                return;
            }
            bool inHero = _a3StripAcross > 0;
            int across = _a3StripAcross > 0 ? _a3StripAcross :
                RxWidth > 0 && RxWidth < 620f ? 2 : RxWidth > 0 && RxWidth < 1060f ? 3 :
                last != null && RxWidth >= 1480f ? 7 : 6;
            _a3StripAcross = 0;
            int capacity = Math.Max(6, across) - (last == null ? 0 : 1);
            var shown = items.Where(t => A3Layout.Known(t.Label) && A3Layout.Known(t.Value)).Take(capacity).ToArray();
            int count = shown.Length + (last == null ? 0 : 1);
            if (count < 2 && last == null) return;
            for (int i = 0; i < count; i += across)
            {
                var band = RxLine(host, 0f, i == 0 ? 0f : RxGap);
                for (int k = i; k < Math.Min(i + across, count); ++k)
                {
                    bool hero = k == 0 && shown.Length > 0;
                    var tile = RxStack(band, k == shown.Length ? 1.12f : 1f, k == i ? 0f : RxGap);
                    var s = tile.style;
                    // recap-a3-fit2: grow with the text (2560 PC check: third line clipped in every chapter).
                    s.minHeight = new StyleLength(RxUnit(A3Loose ? 86f : 76f));
                    s.backgroundColor = new StyleColor(hero ? Color.Lerp(TitleBg, SeasonGold, .09f) : TitleBg);
                    s.borderTopWidth = new StyleFloat(RxUnit(1f));
                    s.borderTopColor = new StyleColor(Color.Lerp(TitleBg, SeasonGold, hero ? .8f : .35f));
                    if (_a3CoverStage) A3StageCard(tile, false);
                    if (hero) { A3Mark(tile); A3Decorate(tile, -1, true); }
                    Pad(tile, RxUnit(A3Pad), RxUnit(3f));
                    if (k == shown.Length)
                    {
                        last(tile);
                        continue;
                    }
                    var (name, value, note) = shown[k];
                    // recap-a3-fit3 (PC check faa9c578: first tile title showed only '…'): inside the hero band the
                    // tiles share two thirds of the width, so the name sits above a big value there.
                    bool pair = hero && !inHero && value.Length <= 4 && name.Length <= 7 &&
                        (RxWidth <= 0 || RxWidth / Math.Min(across, count) >= name.Length * 16f + value.Length * 24f + 42f);
                    if (pair)
                    {
                        var row = RxLine(tile, 46f);
                        RxLabel(row, name, 16f, SeasonGold, true);
                        RxLabel(row, value, 40f, SeasonGold, true, 0f, true);
                    }
                    else
                    {
                        // The tile is already a column. Give each label its own
                        // height instead of allocating another container for it.
                        RxLabel(tile, name, 14f, hero ? SeasonGold : DimColor, true, 0f)
                            .style.minHeight = new StyleLength(RxUnit(20f));
                        var big = RxLabel(tile, value, value.Length > 13 ? 16f : value.Length > 9 ? 18f : hero && value.Length <= 6 ? 30f : 24f,
                            hero ? SeasonGold : TextColor, true, 0f);
                        big.style.minHeight = new StyleLength(RxUnit(hero && value.Length <= 6 ? 36f : 28f));
                        if (_wrap && value.Length > 9) big.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
                    }
                    if (A3Layout.Known(note))
                    {
                        var small = RxLabel(tile, note, 14f, DimColor, false, 0f);
                        small.style.minHeight = new StyleLength(RxUnit(20f));
                        if (_wrap && note.Length > 12) small.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
                    }
                }
            }
        }

        private void A3Grid(VisualElement host, params (float Weight, Action<VisualElement> Draw)[] columns)
        {
            if (_a3Rec != null) { A3RecGrid(host, columns); return; }   // recap-draw-v2: recording a chapter to paint it
            VisualElement line = null;
            int used = 0;
            foreach (var (weight, draw) in columns)
            {
                if (draw == null) continue;
                if (line == null || used == A3Columns)
                {
                    line = RxLine(host, 0f, host.childCount == 0 ? 0f : RxGap);
                    // recap-a3-fit3 (PC check faa9c578: black holes under short columns): the columns of a row
                    // share its height and the last box of each column reaches the row's bottom.
                    line.style.alignItems = new StyleEnum<Align>(Align.Stretch);
                    used = 0;
                }
                var stack = RxStack(line, Math.Max(.1f, weight), used == 0 ? 0f : RxGap);
                draw(stack);
                if (stack.childCount == 0) { stack.RemoveFromHierarchy(); continue; }
                used++;
                var end = stack.ElementAt(stack.childCount - 1);
                if (end.style.height.keyword == StyleKeyword.Null) end.style.flexGrow = new StyleFloat(1f);
            }
            if (line != null && used == 0) line.RemoveFromHierarchy();
        }

        private void A3Table(VisualElement host, string title, string[] headers, IEnumerable<string[]> rows,
            int limit, int left = 1, int highlight = -1, string detail = null, float[] weights = null,
            Action<VisualElement, int> prefix = null, Action<VisualElement, int> suffix = null,
            float height = 0f, float prefixWidth = 28f, float suffixWidth = 72f, Action<int> pick = null,
            int badgeBefore = -1, Action<VisualElement> suffixHead = null,
            Action<VisualElement, int> afterRow = null)
        {
            if (headers == null || rows == null || limit < 1) return;
            var data = rows.Select((r, index) => (r, index))
                .Where(t => t.r != null && t.r.Take(headers.Length).Count(A3Layout.Known) >= 2)
                .Take(limit).ToArray();
            if (data.Length == 0) return;
            var fields = A3Layout.Fields(headers, data.Select(t => t.r).ToArray());
            if (fields.Length < 2) return;
            if (_a3Rec != null)   // recap-draw-v2
            {
                A3RecTable(host, title, headers, data, fields, highlight, detail, weights, left, prefix, suffix, pick, badgeBefore,
                    suffixHead != null || afterRow != null);
                return;
            }
            var card = RxCard(host, null, host.childCount > 0 ? RxGap : 0f);
            if (A3Layout.Known(title))
            {
                var top = RxLine(card, RxRow);
                RxLabel(top, title, 18f, TextColor, true);
                if (Rx != null && detail != null && RxHasDetail(detail))
                    RxButton(top, "전체 보기", () => RxDetail(detail));
            }
            void Draw(string[] values, int at)
            {
                bool head = at < 0, mark = !head && at == highlight;
                var line = RxLedgerLine(card, at, mark, head ? 28f :
                    height > 0 ? height * (A3Loose ? 1.16f : 1f) : RxLedgerHeight);
                void Slot(Action<VisualElement, int> draw, float width, Action<VisualElement> heading = null)
                {
                    if (draw == null) return;
                    var span = RxLine(line, head ? 24f : RxLedgerHeight - 4f);
                    RxFixed(span, width);
                    if (head) heading?.Invoke(span);
                    else draw(span, at);
                }
                Slot(prefix, prefixWidth);
                foreach (int field in fields)
                {
                    string s = field < values.Length ? values[field] : null;
                    if (field == badgeBefore)
                    {
                        var badge = RxLine(line, 24f);
                        RxFixed(badge, 28f);
                        if (!head && A3Layout.Known(s)) A3Badge(badge, s);
                    }
                    float weight = weights != null && field < weights.Length ? weights[field] :
                        field < left ? 2.25f : 1f;
                    if (!A3Layout.Known(s))
                    {
                        // A blank share keeps the next number under its own heading. recap-a3-fit5 (jacob 12-23 photo:
                        // rows with a blank cell were shifted): it is an empty label, so it carries the same default
                        // label margins as a filled cell and every row splits its width the same way.
                        RxLabel(line, "", head ? 14f : 16f, TextColor, false, Math.Max(.1f, weight));
                        continue;
                    }
                    bool numeric = field >= left;
                    RxLabel(line, s, head ? 14f : 16f, head ? DimColor : mark ? SeasonGold : TextColor,
                        mark || (!head && field == fields[^1]), Math.Max(.1f, weight), numeric);
                }
                Slot(suffix, suffixWidth, suffixHead);
                if (!head && pick != null) RxAction(line, () => pick(at));
            }
            Draw(headers, -1);
            foreach (var (row, index) in data)
            {
                Draw(row, index);
                afterRow?.Invoke(card, index);
            }
        }

        // Icons and diagonal lines are paths, independent of the game's font.
        // One painter on the existing key, no image lookup or overlay elements.
        private static readonly byte[][] A3Paths =
        {
            new byte[] {1,13, 6,7, 10,10, 17,3, 12,3, 17,3, 17,8},
            new byte[] {1,15, 1,10, 4,10, 4,15, 7,15, 7,6, 10,6, 10,15, 13,15, 13,2, 16,2, 16,15, 1,15},
            new byte[] {9,9, 6,7, 6,4, 9,2, 12,4, 12,7, 9,9, 3,12, 2,16, 16,16, 15,12, 9,9},
            new byte[] {1,5, 16,5, 13,2, 16,5, 13,8, 255,0, 17,13, 2,13, 5,10, 2,13, 5,16},
            new byte[] {5,2, 13,2, 12,8, 9,11, 6,8, 5,2, 2,2, 2,6, 6,8, 255,0, 13,2, 16,2, 16,6, 12,8,
                255,0, 9,11, 9,16, 5,16, 13,16},
            new byte[] {2,14, 2,5, 5,5, 5,14, 2,14, 16,14, 16,3, 5,3, 5,5, 255,0, 8,7, 13,7, 255,0, 8,10, 13,10},
            new byte[] {2,4, 16,4, 16,15, 2,15, 2,4, 2,8, 16,8, 255,0, 6,1, 6,6, 255,0, 12,1, 12,6}
        };

        private void A3Decorate(VisualElement box, int icon, bool selected)
        {
            var owner = _rxBinding;
            if (owner == null) return;
            float px = RxUnit(1f);
            Color ink = selected ? SeasonGold : DimColor;
            bool failed = false;
            Try(() =>
            {
                var draw = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(
                    new Action<MeshGenerationContext>(ctx =>
                    {
                        if (failed || owner.Retired) return;
                        try
                        {
                            var p = ctx.painter2D;
                            float w = box.layout.width, h = box.layout.height;
                            if (!(w > 0 && h > 0)) return;
                            if (selected)
                            {
                                p.strokeColor = new Color(ink.r, ink.g, ink.b, .09f);
                                p.lineWidth = px;
                                p.BeginPath();
                                float dx = h * .45f;
                                for (float x = Math.Max(0, w - 92 * px); x + dx < w; x += 7 * px)
                                {
                                    p.MoveTo(new Vector2(x, h));
                                    p.LineTo(new Vector2(x + dx, 0));
                                }
                                p.Stroke();
                            }
                            if (icon < 0) return;
                            var path = A3Paths[icon];
                            bool move = true;
                            p.strokeColor = ink;
                            p.lineWidth = 1.6f * px;
                            p.BeginPath();
                            for (int i = 0; i < path.Length; i += 2)
                            {
                                if (path[i] == 255) { move = true; continue; }
                                var point = new Vector2((path[i] + 10) * px, h * .5f + (path[i + 1] - 9) * px);
                                if (move) p.MoveTo(point);
                                else p.LineTo(point);
                                move = false;
                            }
                            p.Stroke();
                        }
                        catch (Exception) { failed = true; }
                    }));
                box.generateVisualContent = draw;
                owner.Paints.Add(box);
                owner.Roots.Add(draw);
            });
        }

        private void A3Mark(VisualElement row)
        {
            row.style.borderLeftColor = new StyleColor(SeasonGold);
            row.style.borderLeftWidth = new StyleFloat(RxUnit(3f));
        }

        /// <summary>Another club's crest from the save's logo pack, by the name the table or the fixture list gives it; null without one.</summary>
        private ArtworkImage A3ClubLogo(string club)
        {
            if (Rx?.Data == null || string.IsNullOrWhiteSpace(club)) return null;
            return Rx.Doc.Artwork is { } logos && ClubIdOf(Rx.Data, club.Trim()) is uint id ? logos.ClubLogo(id) : null;
        }

        private void A3Badge(VisualElement row, string club, float size = 24f)
        {
            if (!A3Layout.Known(club)) return;
            if (_a3Rec?.Probe is { } probe) { probe.Badge ??= club; return; }   // recap-draw-v2: a row's badge, recorded
            bool home = string.Equals(club, _model?.Club, StringComparison.OrdinalIgnoreCase) ||
                string.Equals(club, _model?.Document?.Club, StringComparison.OrdinalIgnoreCase);
            float side = RxUnit(size);
            var art = _model?.Artwork;
            if (home && art?.Crest != null && Picture(art.Crest, side, side) is { } picture)
            {
                row.Add(picture);
                return;
            }
            // crest-fold-v1 (PC 12-27): the tables under '모든 기록' showed first letters where the pictures above had the real crests
            if (!home && A3ClubLogo(club) is { } logo && Picture(logo, side, side) is { } crest) { row.Add(crest); return; }
            Color bg = Color.Lerp(TitleBg, TextColor, .14f);
            if (home && art != null)
            {
                var (red, green, blue) = art.ClubColor;
                bg = new Color(red / 255f, green / 255f, blue / 255f);
            }
            string initial = System.Globalization.StringInfo.GetNextTextElement(club.Trim());
            var dot = RxLabel(row, initial, 14f, bg.grayscale > .53f ? Color.black : Color.white, true, 0f);
            RxFixed(dot, size);
            dot.style.height = new StyleLength(side);
            dot.style.backgroundColor = new StyleColor(bg);
            dot.style.borderTopLeftRadius = dot.style.borderTopRightRadius = dot.style.borderBottomLeftRadius =
                dot.style.borderBottomRightRadius = new StyleLength(side * .5f);
            if (_right) dot.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
        }
    }
}
