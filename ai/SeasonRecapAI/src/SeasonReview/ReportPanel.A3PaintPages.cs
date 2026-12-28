using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // recap-draw-v2 (coordinator 12-23: chapters 2–7 painted like page 1, one page in memory, 0 during a match): a chapter is
    // first run in record mode. Every box that knows how to be painted hands its numbers to the recorder instead of building
    // UI; anything that still builds UI is noticed (a non-empty column), and then the whole chapter stays ordinary, in the
    // look's colours, so a box can never go missing. The recorded page is painted on a worker by BoardArt.RecapPages.cs.
    internal sealed partial class ReportPanel
    {
        private sealed class A3Rec
        {
            internal readonly BoardArt.Page Page = new();
            internal readonly VisualElement Root = new();
            internal readonly Dictionary<VisualElement, List<BoardArt.PageBox>> Kids = new();
            internal readonly List<Action> Actions = new();
            internal readonly List<string> Foreign = new();   // what could not be recorded (for the log)
            internal A3Probe Probe;
        }

        // What a row's prefix/suffix callback would have drawn: a club badge, a bar, a coloured stripe.
        private sealed class A3Probe { internal string Badge, Face, Tag; internal float? Bar; internal bool BarOurs; }

        private A3Rec _a3Rec;

        // Chapters whose every box can be recorded (index from 0; 0 = page one, painted by A3Painted).
        private static readonly HashSet<int> A3PaintableChapters = new() { 1, 3, 4, 5, 6 };

        private void A3RecAdd(VisualElement host, BoardArt.PageBox box)
        {
            var r = _a3Rec;
            if (host == r.Root) { r.Page.Rows.Add(new[] { box }); return; }
            if (!r.Kids.TryGetValue(host, out var list)) r.Kids[host] = list = new List<BoardArt.PageBox>();
            list.Add(box);
        }

        private int A3RecAction(Action act) { _a3Rec.Actions.Add(act); return _a3Rec.Actions.Count - 1; }

        /// <summary>True when the chapter is painted (or being painted); false leaves the ordinary chapter to the caller.</summary>
        private bool A3PaintedChapter(VisualElement host, int index)
        {
            A3DropPaint(keep: index == 2);   // recap-draw-v8: chapter 3's painted parts wait for the rebuild
            if (_a3Paint == 0 || _a3PaintBroken || _a3Mid || LiveMatch.LiveNow || RxWidth < 900f || _rxPixelsPerUnit <= 0f ||
                !A3PaintableChapters.Contains(index)) return false;
            var hero = _a3Hero;
            var rec = _a3Rec = new A3Rec();
            try { A3DrawChapter(rec.Root, index); }
            catch (Exception e) { rec.Foreign.Add("error " + e.Message); }
            finally { _a3Rec = null; }
            if (rec.Root.childCount > 0) rec.Foreign.Add("top-level UI");
            if (rec.Foreign.Count > 0 || rec.Page.Rows.Count == 0)
            {
                Plugin.L.LogInfo("[recap-draw] chapter " + (index + 1) + " stays ordinary: " + string.Join(", ", rec.Foreign.Take(4)));
                _a3Hero = hero;   // the ordinary chapter gets its band back
                return false;
            }
            BoardArt.Balance(rec.Page);
            var look = A3PageLook;
            float width = RxUnit(RxWidth), scale = Mathf.Clamp(width * _rxPixelsPerUnit / 1600f, .6f, 2.4f);
            var image = new VisualElement { pickingMode = PickingMode.Ignore };
            image.style.width = new StyleLength(width);
            image.style.height = new StyleLength(width * BoardArt.PageHeightOf(rec.Page, look) / 1600f);
            image.style.flexShrink = new StyleFloat(0f);
            image.style.position = new StyleEnum<Position>(Position.Relative);
            image.style.backgroundColor = new StyleColor(A3PageBack(look));
            host.Add(image);
            _a3Paints.Add(new A3PaintJob { Bind = _rxBinding, Letters = ArtLetters(), Page = rec.Page, Actions = rec.Actions.ToArray(), Look = look, Image = image, Width = width, Scale = scale });
            return true;
        }

        /// <summary>recap-draw-v8 (coordinator 12-23: chapter 3 like the app, its clicks kept): a still part of an ordinary
        /// chapter (the hero, the best-XI notes) is recorded and painted as a picture of its own, in its place among the boxes;
        /// anything it cannot record, or no paint look, and the part is built as ordinary boxes. A rebuild that says the same
        /// (a pick or a sort elsewhere in the chapter) takes the last picture back instead of painting again.</summary>
        private void A3PaintPart(VisualElement host, string part, Action<VisualElement> draw, Action<BoardArt.Page> setup = null)
        {
            if (_a3Paint == 0 || _a3PaintBroken || _a3Mid || _a3Rec != null || LiveMatch.LiveNow || RxWidth < 900f || _rxPixelsPerUnit <= 0f)
            {
                draw(host);
                return;
            }
            var hero = _a3Hero;
            var rec = _a3Rec = new A3Rec();
            rec.Page.Part = true;
            try { setup?.Invoke(rec.Page); draw(rec.Root); }
            catch (Exception e) { rec.Foreign.Add("error " + e.Message); }
            finally { _a3Rec = null; }
            if (rec.Root.childCount > 0) rec.Foreign.Add("top-level UI");
            var page = rec.Page;
            bool empty = page.Rows.Count == 0 && page.Tiles.Length == 0 && page.Headline == null;
            if (rec.Foreign.Count > 0 || empty || rec.Actions.Count > 0)
            {
                if (rec.Foreign.Count > 0) Plugin.L.LogInfo("[recap-draw] " + part + " stays ordinary: " + string.Join(", ", rec.Foreign.Take(4)));
                _a3Hero = hero;
                draw(host);
                return;
            }
            var look = A3PageLook;
            float width = RxUnit(RxWidth), scale = Mathf.Clamp(width * _rxPixelsPerUnit / 1552f, .6f, 2.4f);
            var image = new VisualElement { pickingMode = PickingMode.Ignore };
            image.style.width = new StyleLength(width);
            image.style.height = new StyleLength(width * BoardArt.PageHeightOf(page, look) / 1552f);
            image.style.flexShrink = new StyleFloat(0f);
            image.style.position = new StyleEnum<Position>(Position.Relative);
            if (host.childCount > 0) image.style.marginTop = new StyleLength(RxUnit(RxGap));
            host.Add(image);
            string key = A3PartKey(page);
            var job = new A3PaintJob { Bind = _rxBinding, Letters = ArtLetters(), Page = page, Look = look, Image = image, Width = width, Scale = scale, Part = part, Key = key };
            var kept = _a3Keep.FirstOrDefault(j => j.Part == part && j.Look == look && Math.Abs(j.Width - width) < .5f && j.Texture != null);
            if (kept != null)
            {
                _a3Keep.Remove(kept);
                var taken = kept.Texture; kept.Texture = null;   // v12: the texture now belongs to this job alone
                SetPicture(image, taken);
                if (kept.Key == key) { job.Texture = taken; job.Slots = kept.Slots; job.Done = true; A3PaintSlots(job); }
                else job.Old = taken;   // shown, a little stretched, until the new one is painted
            }
            else image.style.backgroundColor = new StyleColor(A3PageBack(look));
            _a3Paints.Add(job);
        }

        // What a part says, so a rebuild can tell it is the same picture.
        private static string A3PartKey(BoardArt.Page p)
        {
            var b = new System.Text.StringBuilder();
            b.Append(p.Tag).Append('|').Append(p.Headline).Append('|').Append(p.Sub).Append('|').Append(p.Face).Append('|').Append(p.Club).Append('|').Append(p.GradeNote);
            foreach (var t in p.Tiles) b.Append('|').Append(t.Label).Append('=').Append(t.Value).Append('/').Append(t.Hint);
            if (p.Grades != null) b.Append('|').Append(string.Join(",", p.Grades));
            foreach (var row in p.Rows)
                foreach (var box in row)
                {
                    b.Append("||").Append(box.Kind).Append(box.Title).Append(box.Hint);
                    foreach (var c in box.Cards) b.Append('|').Append(c.Face).Append(c.Chip).Append(c.Info).Append(c.Score).Append(c.Text).Append(string.Join("/", c.Why)).Append(c.Long);
                    if (box.Fun is { } fun)
                    {
                        foreach (var m in fun.Men.Concat(fun.Rows.SelectMany(q => q.Men.Prepend(new BoardArt.FunMan { Name = "#" + q.Tier + q.Say + q.Fact })))) b.Append('|').Append(m.Name).Append(m.Mark).Append(m.Spot).Append(m.Line).Append(m.At);
                        foreach (var q in fun.Pairs) b.Append('|').Append(q.A).Append(q.B).Append(q.N).Append(q.Say);
                    }
                    foreach (var (cards, places) in box.CardRows) b.Append('#').Append(string.Join(",", cards)).Append(':').Append(places);
                }
            return b.ToString();
        }

        // ---- recording, called from the ordinary builders when _a3Rec is set ----

        private void A3RecGrid(VisualElement host, (float Weight, Action<VisualElement> Draw)[] columns)
        {
            var r = _a3Rec;
            var row = new List<BoardArt.PageBox>();
            // recap-draw-v5: a grid inside a column (chapter 4's budgets beside the monthly money) is one box with its parts side by side.
            void Flush()
            {
                if (row.Count == 0) return;
                if (host == r.Root) r.Page.Rows.Add(row.ToArray());
                else A3RecAdd(host, row.Count == 1 ? row[0] : new BoardArt.PageBox { Kind = BoardArt.BoxKind.Side, Kids = row.ToArray() });
                row.Clear();
            }
            foreach (var (weight, draw) in columns)
            {
                if (draw == null) continue;
                var column = new VisualElement();
                draw(column);
                if (column.childCount > 0) r.Foreign.Add("custom box in a column");
                if (!r.Kids.TryGetValue(column, out var kids) || kids.Count == 0) continue;
                r.Kids.Remove(column);
                var box = kids.Count == 1 ? kids[0] : new BoardArt.PageBox { Kind = BoardArt.BoxKind.Stack, Kids = kids.ToArray() };
                box.Weight = Math.Max(.1f, weight);
                if (row.Count == A3Columns) Flush();
                row.Add(box);
            }
            Flush();
        }

        private void A3RecTable(VisualElement host, string title, string[] headers, (string[] r, int index)[] data, int[] fields,
            int highlight, string detail, float[] weights, int left, Action<VisualElement, int> prefix, Action<VisualElement, int> suffix,
            Action<int> pick, int badgeBefore, bool extra)
        {
            var r = _a3Rec;
            if (extra) { r.Foreign.Add("table extras: " + title); return; }
            var box = new BoardArt.PageBox
            {
                Kind = BoardArt.BoxKind.Table, Title = A3Layout.Known(title) ? title : "",
                Heads = fields.Select(f => headers[f]).ToArray(),
                Rel = fields.Select(f => weights != null && f < weights.Length ? Math.Max(.1f, weights[f]) : f < left ? 2.25f : 1f).ToArray(),
                Left = Math.Max(1, fields.Count(f => f < left)),
                Rows = data.Select(t => fields.Select(f => f < t.r.Length && A3Layout.Known(t.r[f]) ? t.r[f] : "").ToArray()).ToArray(),
                Mine = Array.FindIndex(data, t => t.index == highlight),
            };
            if (detail != null && RxHasDetail(detail)) box.Detail = A3RecAction(() => RxDetail(detail));
            var badges = new string[data.Length]; var bars = new float[data.Length]; var barInk = new int[data.Length];
            var edge = new int[data.Length]; var picks = new int[data.Length];
            var faces = new string[data.Length]; var tags = new string[data.Length];
            bool anyBadge = false, anyBar = false, anyEdge = false, anyFace = false;
            for (int i = 0; i < data.Length; i++)
            {
                int at = data[i].index;
                picks[i] = pick == null ? -1 : A3RecAction(() => pick(at));
                if (badgeBefore >= 0 && badgeBefore < data[i].r.Length && A3Layout.Known(data[i].r[badgeBefore])) { badges[i] = data[i].r[badgeBefore]; anyBadge = true; }
                foreach (var (call, isPrefix) in new[] { (prefix, true), (suffix, false) })
                {
                    if (call == null) continue;
                    var slot = new VisualElement();
                    var probe = r.Probe = new A3Probe();
                    try { call(slot, at); } finally { r.Probe = null; }
                    if (slot.childCount > 0) r.Foreign.Add("row part: " + title);
                    if (probe.Badge != null && badges[i] == null) { badges[i] = probe.Badge; anyBadge = true; }
                    if (probe.Face != null || probe.Tag != null) { faces[i] = probe.Face ?? ""; tags[i] = probe.Tag; anyFace = true; }
                    if (probe.Bar is float f) { bars[i] = f; barInk[i] = probe.BarOurs ? 0 : 1; anyBar = true; }
                    if (isPrefix && slot.style.borderLeftWidth.keyword != StyleKeyword.Null && slot.style.borderLeftWidth.value > 0f)
                    {
                        var ink = slot.style.borderLeftColor.value;
                        edge[i] = ink == SeasonGold ? 1 : ink == DimColor ? 3 : 2;
                        anyEdge = true;
                    }
                }
            }
            if (anyBadge) { box.Badges = badges; box.BadgeInk = badges.Select(b => A3RecBadgeInk(b)).ToArray(); }
            int badgeAt = badgeBefore >= 0 ? Array.IndexOf(fields, badgeBefore) : -1;
            if (anyBadge && badgeAt > 0)
            {
                // recap-draw-v5: the ordinary row puts the badge in a narrow cell just before its column (the ledger's other club)
                box.BadgeCol = badgeAt;
                box.Heads = box.Heads.Take(badgeAt).Append("").Concat(box.Heads.Skip(badgeAt)).ToArray();
                box.Rel = box.Rel.Take(badgeAt).Append(.36f).Concat(box.Rel.Skip(badgeAt)).ToArray();
                box.Rows = box.Rows.Select(row => row.Take(badgeAt).Append("").Concat(row.Skip(badgeAt)).ToArray()).ToArray();
                if (box.Left > badgeAt) box.Left++;
            }
            if (anyFace && anyBadge && badgeAt > 0) { box.Faces = faces; box.FaceTags = tags; }
            if (anyBar) { box.Bars = bars; box.BarInk = barInk; }
            if (anyFace && !anyBadge) { box.Faces = faces; box.FaceTags = tags; }
            if (anyEdge) box.Edge = edge;
            if (pick != null) box.Picks = picks;
            A3RecAdd(host, box);
        }

        // recap-draw-v3: A3NoteList's rows; the 'under' callback may only draw a bar (A3Targets' board progress).
        private void A3RecNotes(VisualElement host, string title, string hint, string detail,
            (string Head, string Text, string Right)[] data, Action<VisualElement, int> under)
        {
            var r = _a3Rec;
            var notes = new (string, string, string, float)[data.Length];
            for (int i = 0; i < data.Length; i++)
            {
                float bar = -1f;
                if (under != null)
                {
                    var slot = new VisualElement();
                    var probe = r.Probe = new A3Probe();
                    try { under(slot, i); } finally { r.Probe = null; }
                    if (probe.Bar is float f) bar = f;
                    else if (slot.childCount > 0) r.Foreign.Add("note part: " + title);
                }
                var (head, text, right) = data[i];
                string shown = A3Layout.Known(text) ? text.Trim() : null;
                if (shown?.Length > 110) shown = shown.Substring(0, 108).TrimEnd() + "…";
                notes[i] = (A3Layout.Known(head) ? head : null, shown, A3Layout.Known(right) ? right : null, bar);
            }
            var box = new BoardArt.PageBox { Kind = BoardArt.BoxKind.Notes, Title = title, Hint = A3Layout.Known(hint) ? hint : null, Notes = notes };
            if (detail != null && RxHasDetail(detail)) box.Detail = A3RecAction(() => RxDetail(detail));
            A3RecAdd(host, box);
        }

        private BoardArt.PageBox A3RecLast(VisualElement host) =>
            _a3Rec.Kids.TryGetValue(host, out var list) && list.Count > 0 ? list[^1] : host == _a3Rec.Root && _a3Rec.Page.Rows.Count > 0 ? _a3Rec.Page.Rows[^1][^1] : null;

        private static int A3RecInk(Color c) =>
            ((int)Mathf.Clamp(c.r * 255f + .5f, 0, 255) << 16) | ((int)Mathf.Clamp(c.g * 255f + .5f, 0, 255) << 8) | (int)Mathf.Clamp(c.b * 255f + .5f, 0, 255);

        private int A3RecBadgeInk(string club)
        {
            if (club == null) return -1;
            bool home = string.Equals(club, _model?.Club, StringComparison.OrdinalIgnoreCase) ||
                string.Equals(club, _model?.Document?.Club, StringComparison.OrdinalIgnoreCase);
            if (!home || _model?.Artwork == null) return -1;
            var (red, green, blue) = _model.Artwork.ClubColor;
            return (red << 16) | (green << 8) | blue;
        }

        private void A3RecStrip(VisualElement host, Action<VisualElement> last, (string Label, string Value, string Hint)[] items)
        {
            var r = _a3Rec;
            var shown = items.Where(t => A3Layout.Known(t.Label) && A3Layout.Known(t.Value)).Take(7).ToArray();
            if (last != null && r.Page.Grades == null) r.Foreign.Add("strip extra");   // recap-draw-v8: chapter 3's grade tile is drawn
            if (_a3Hero is { } text && host == r.Root)
            {
                _a3Hero = null;
                r.Page.Tag = text.Tag ?? text.Chapter + "/7  " + A3Story.Chapters[Math.Clamp(text.Chapter - 1, 0, 6)];
                r.Page.Headline = text.Headline; r.Page.Sub = A3Layout.Known(text.Sub) ? text.Sub : null;
                r.Page.Club = text.Club ?? Rx.Data.Club; r.Page.Face = text.Face?.Name;
                r.Page.Tiles = shown;
                return;
            }
            if (shown.Length >= 2) r.Foreign.Add("second stat strip");
        }

    }
}
