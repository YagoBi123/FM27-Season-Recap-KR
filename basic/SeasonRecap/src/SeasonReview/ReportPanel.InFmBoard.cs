using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private sealed class StripView
        {
            internal VisualElement Body, Tag, Copy, Figures, Side, Grid, Plot;
            internal readonly VisualElement[] Mark = new VisualElement[3], Bars = new VisualElement[24];
            internal DeskLabel Time, Heading, Top, Main, Sub, Prefix, First, Dash, Second, Fold;
            internal readonly StripRow[] Row = new StripRow[3];
            internal bool HasPage, Pinned;
            internal string Minute;
            internal float Width, Height, BottomWidth, BottomHeight;
            internal int State = -1;
        }

        private sealed class StripRow
        {
            internal VisualElement Box, Left, Right, L, R;
            internal DeskLabel A, K, B;
        }

        private IEnumerable<(string Piece, string Op)> BoardSteps(VisualElement root, InfoView d)
        {
            float u = d.Unit;
            var s = d.Strip;
            var look = d.BoardLook;
            _boardHolder = DeskBox(root);
            _boardCard = DeskBox(_boardHolder);
            // board-a-v1: the card does not clip, so –/× can float outside its right edge.
            DeskShow(_boardCard, false);
            s.Fold = DeskText(_boardCard, 14, look.Accent);
            s.Fold.Box.style.height = 28 * u;
            s.Body = DeskBox(_boardCard, 58 * u, true);
            s.Body.style.overflow = _hidden;
            s.Body.style.borderTopWidth = 3 * u;
            Round(s.Body, 9 * u);
            s.Tag = DeskBox(s.Body, 55 * u);
            s.Tag.style.justifyContent = Justify.Center;
            var timing = DeskBox(s.Tag, 20 * u, true);
            timing.style.justifyContent = Justify.Center;
            for (int i = 0; i < 3; i++)
            {
                var mark = s.Mark[i] = DeskBox(timing, (i == 1 ? 12 : i == 0 ? 7 : 9) * u);
                mark.style.width = 2 * u;
                mark.style.marginRight = (i == 2 ? 5 : 2) * u;
            }
            s.Time = DeskText(timing, 15, look.Text);
            s.Heading = DeskText(s.Tag, 17, look.Text);
            yield return ("board", "Tag");

            d.Player.ImgEl = DeskBox(s.Body, 50 * u);
            d.Player.ImgEl.style.width = 40 * u;
            d.Player.ImgEl.style.marginLeft = 6 * u;
            DeskShow(d.Player.ImgEl, false);
            s.Copy = DeskBox(s.Body, 55 * u);
            DeskGrow(s.Copy);
            Pad(s.Copy, 10 * u, 0);
            s.Copy.style.overflow = _hidden;
            s.Copy.style.justifyContent = Justify.Center;
            s.Top = DeskText(s.Copy, 14, look.Dim, true, TextAnchor.MiddleLeft);
            s.Top.Box.style.height = 17 * u;
            s.Main = DeskText(s.Copy, 18, look.Text, true, TextAnchor.MiddleLeft);
            s.Sub = DeskText(s.Copy, 13, look.Dim, true, TextAnchor.MiddleLeft);
            s.Sub.Box.style.height = 17 * u;
            yield return ("board", "Summary");

            s.Figures = DeskBox(s.Copy, 33 * u, true);
            s.Prefix = DeskText(s.Figures, 13, look.Text);
            s.Prefix.Box.style.marginRight = 8 * u;
            s.First = DeskText(s.Figures, 29, look.Text);
            s.Dash = DeskText(s.Figures, 17, look.Dim);
            s.Dash.Set("–");
            s.Dash.Box.style.width = 22 * u;
            s.Second = DeskText(s.Figures, 22, look.Accent);
            s.Side = DeskBox(s.Body, 55 * u);
            s.Side.style.borderLeftWidth = u;
            s.Side.style.justifyContent = Justify.Center;
            Pad(s.Side, 6 * u, 0);
            s.Grid = DeskBox(s.Side);
            yield return ("board", "Figures");

            for (int i = 0; i < s.Row.Length; ++i)
            {
                var row = s.Row[i] = new StripRow();
                row.Box = DeskBox(s.Grid, 18 * u, true);
                row.A = DeskText(row.Box, 12.5f, look.Text, true, TextAnchor.MiddleLeft);
                row.Left = DeskBox(row.Box, 5 * u);
                row.Left.style.alignItems = Align.FlexEnd;
                row.L = DeskBox(row.Left, 5 * u);
                DeskGrow(row.Left);
                yield return ("board", "LeftRail");
                row.K = DeskText(row.Box, 12.5f, look.Text);
                row.Right = DeskBox(row.Box, 5 * u);
                row.R = DeskBox(row.Right, 5 * u);
                DeskGrow(row.Right);
                row.B = DeskText(row.Box, 12.5f, look.Text, true, TextAnchor.MiddleRight);
                yield return ("board", "RightRail");
            }
            s.Plot = DeskBox(s.Side, 44 * u, true);
            s.Plot.style.alignItems = Align.FlexEnd;
            for (int i = 0; i < s.Bars.Length; ++i)
            {
                var bar = s.Bars[i] = DeskBox(s.Plot);
                DeskGrow(bar);
                bar.style.marginRight = 1.5f * u;
                if ((i & 3) == 3) yield return ("board", "Trend");
            }

            d.CaptionDock = DeskBox(_boardCard);
            _capHolder = DeskBox(root);
            _capCard = DeskBox(_capHolder);
            DeskShow(_capCard, false);
            d.SoloFold = DeskText(_capCard, 14, d.CapLook.Accent);
            d.SoloFold.Set("비서");
            d.SoloFold.Box.style.height = 28 * u;
            d.SoloFold.Box.style.backgroundColor = d.CapLook.Cell;
            d.SoloDock = DeskBox(_capCard);
            yield return ("board", "Docks");
            foreach (var phase in DeskCaptionSteps(d)) yield return phase;
            _mvBoard.AttachStrip(this, _boardHolder, _boardCard, look, u, _ => _deskNextPaint = default, AskBoardPin);
            yield return ("board", "BoardHandle");
            _mvCap.AttachStrip(this, _capHolder, _capCard, d.CapLook, u, _ => _deskNextPaint = default);
            yield return ("board", "SubtitleHandle");
        }

        private void PaintBoardAndCaption(InfoView d, DateTime now)
        {
            var s = d.Strip;
            float u = d.Unit;
            float width = BoardSeat(u).Width;
            if (d.BoardWidth != width) { d.BoardWidth = width; d.StoryRevision = -1; d.FullCaption = null; }
            bool top = BoardVisibleNow;
            var page = top ? StepInFmInfoRotation(now) : null;
            s.HasPage = page != null;
            bool bottom = SoloCaption;
            bool cap = MayDrawCaption && _deskCapUntil > now && (bottom ? SoloVisibleNow : top);
            bool show = page != null || cap && !bottom;
            bool bottomFold = bottom && _mvCap.Folded;
            bool folded = _mvBoard.Folded;
            bool attached = !bottom && page != null;
            bool paintCap = cap && !(bottom ? bottomFold : folded);
            if (paintCap) PaintDeskCaption(d, now, attached, bottom, bottom ? 470 * u : width);
            else if (d.CaptionShown) DeskShow(d.Band, d.CaptionShown = false);
            int state = (show ? 1 : 0) | (folded ? 2 : 0) | (page != null ? 4 : 0) |
                (cap ? 8 : 0) | (bottom ? 16 : 0) | (bottomFold ? 32 : 0);
            if (s.State != state)
            {
                s.State = state;
                DeskShow(s.Body, page != null && !folded);
                DeskShow(s.Fold.Box, folded);
                DeskShow(d.SoloFold.Box, bottomFold);
                DeskShow(d.CaptionDock, paintCap && !bottom);
                float corner = paintCap && !bottom && page != null ? 0 : 9 * u;
                s.Body.style.borderBottomLeftRadius = s.Body.style.borderBottomRightRadius = corner;
                DeskShow(d.SoloDock, paintCap && bottom);
                if (show && folded) s.Fold.Set(page == null ? "비서" : "정보판");
            }
            if (show)
            {
                if (folded)
                {
                    if (s.Fold.Ink != d.BoardLook.Accent || s.Width != 100 * u)
                    {
                        s.Fold.Tint(d.BoardLook.Accent);
                        s.Fold.Box.style.backgroundColor = d.BoardLook.Cell;
                    }
                }
                else if (page != null) PaintBoardCard(d, page);
                float w = folded ? 100 * u : page != null ? width : d.CaptionWidth;
                float h = folded ? 28 * u : (page != null ? 58 * u : 0) + (cap && !bottom ? d.CaptionHeight : 0);
                if (w != s.Width || h != s.Height)
                {
                    _boardCard.style.width = s.Width = w;
                    _boardCard.style.height = s.Height = h;
                }
                _mvBoard.PlaceStrip(w, h, u, false);
            }
            if (bottom && cap)
            {
                float w = bottomFold ? 100 * u : d.CaptionWidth, h = bottomFold ? 28 * u : d.CaptionHeight;
                if (w != s.BottomWidth || h != s.BottomHeight)
                {
                    _capCard.style.width = s.BottomWidth = w;
                    _capCard.style.height = s.BottomHeight = h;
                }
                _mvCap.PlaceStrip(w, h, u, true);
            }
            bool changed = _boardVisible != show;
            SetBoardVisible(show);
            SetSoloVisible(bottom && cap);
            if ((changed || _infoBuiltPlace == null) && _infoOn) RepositionDesk();
        }

        private void PaintBoardCard(InfoView d, BoardModel page)
        {
            var s = d.Strip;
            bool pinned = _deskPinned && page.Kind != "strip";
            if (s.Minute != _deskMinute || s.Pinned != pinned)
            {
                s.Minute = _deskMinute;
                s.Pinned = pinned;
                s.Time.Set(_deskMinute + (pinned ? " · 고정" : ""));
                foreach (var mark in s.Mark) DeskShow(mark, false);
            }
            if (page.Revision == d.StoryRevision)
            {
                if (d.PortraitRetries > 0 && _ipFaceTask == null)
                {
                    d.PortraitRetries--;
                    d.Player.ImgCache = null;
                    BindPushImage(d.Player, page.Image);
                    if (_ipFaceTask == null) d.PortraitRetries = 0;
                }
                return;
            }
            d.StoryRevision = page.Revision;
            var look = d.BoardLook;
            float u = d.Unit;
            float units = d.BoardWidth / u;
            bool narrow = units < 460;
            bool side = units >= 390 && (page.Rows > 0 || page.Samples > 0);
            bool photo = page.Image != "none" && units >= 335;
            BindPushImage(d.Player, photo ? page.Image : "none");
            d.PortraitRetries = photo && _ipFaceTask != null ? 2 : 0;
            Color us = BoardColor(page.C1, BoardColor(d.MineHome ? d.HomeHex : d.AwayHex, look.Accent));
            Color them = BoardColor(page.C2, BoardColor(d.MineHome ? d.AwayHex : d.HomeHex, look.OpponentEdge));
            Color tagInk = P4Contrast(us);
            Color left = EnsureContrast(us, look.Bg, 4.5f, look.Light);
            Color right = EnsureContrast(them, look.Bg, 4.5f, look.Light);
            if (Math.Abs(left.r - right.r) + Math.Abs(left.g - right.g) + Math.Abs(left.b - right.b) < .38f)
                right = EnsureContrast(P4Rgb(look.Light ? 0x185289 : 0x93c6ff), look.Bg, 4.5f, look.Light);

            // board-a-v1 (jacob 12-22 picked A 중계 띠): no big colour block. The team colour is a
            // 3px top line; the left cell holds the minute and the card name once.
            s.Body.style.backgroundColor = look.Bg;
            s.Body.style.borderTopColor = EnsureContrast(us, look.Bg, 1.6f, look.Light);
            s.Tag.style.backgroundColor = look.Bg;
            s.Tag.style.borderRightWidth = u;
            s.Tag.style.borderRightColor = look.Divider;
            float tag = units < 280 ? 58 : narrow ? 64 : 72;
            s.Tag.style.width = tag * u;
            foreach (var mark in s.Mark) DeskShow(mark, false);
            s.Time.Tint(look.Text);
            s.Time.Box.style.fontSize = (narrow ? 16 : 19) * u;
            s.Heading.Tint(EnsureContrast(look.Accent, look.Bg, 4.5f, look.Light));
            s.Heading.Set(page.Tag);
            s.Heading.Box.style.fontSize = Math.Max(12.5f / PpPanelScale(), (page.Tag.Length > 4 || narrow ? 11 : 12) * u);

            float railWidth = narrow ? 150 : 182;
            float room = units - tag - (side ? railWidth : 0) - (photo ? 46 : 0) - 20;
            bool paired = !string.IsNullOrEmpty(page.A) && !string.IsNullOrEmpty(page.B);
            bool compact = paired && (room < 208 || !string.IsNullOrEmpty(page.Sub) ||
                30 + 13 * CaptionEm(page.Main) + 29 * CaptionEm(page.A) + 22 * CaptionEm(page.B) > room);
            string topLine = BoardOnce(page.Top, page.Tag, page.Main), subLine = page.Sub;
            if (!string.IsNullOrEmpty(subLine) && (page.Top ?? "").Contains(subLine, StringComparison.Ordinal))
            {
                if (string.IsNullOrEmpty(topLine)) topLine = subLine;
                subLine = "";
            }
            s.Top.Set(topLine);
            s.Top.Tint(look.Dim);
            s.Sub.Set(subLine);
            s.Sub.Tint(look.Dim);
            DeskShow(s.Top.Box, !string.IsNullOrEmpty(topLine));
            DeskShow(s.Sub.Box, !string.IsNullOrEmpty(subLine));
            DeskShow(s.Main.Box, !paired || compact);
            DeskShow(s.Figures, paired && !compact);
            if (paired && !compact)
            {
                s.Prefix.Set(page.Main);
                s.Prefix.Tint(look.Text);
                s.First.Set(page.A);
                s.First.Tint(look.Text);
                s.Dash.Tint(look.Dim);
                s.Second.Set(page.B);
                s.Second.Tint(right);
            }
            else
            {
                var main = compact ? page.Main + "   " + page.A + " – " + page.B : page.Main;
                s.Main.Tint(look.Text);
                s.Main.Set(main);
                float size = string.IsNullOrEmpty(subLine) ? 19 : 16;
                s.Main.Box.style.fontSize = Math.Max(12.5f, Math.Min(size, room / Math.Max(1, CaptionEm(main)))) * u;
                s.Main.Box.style.height = (string.IsNullOrEmpty(subLine) ? 28 : 22) * u;
            }
            DeskShow(s.Side, side);
            if (!side) return;
            s.Side.style.width = railWidth * u;
            s.Side.style.borderLeftColor = look.Divider;
            bool graph = page.Samples > 0;
            DeskShow(s.Grid, !graph);
            DeskShow(s.Plot, graph);
            if (graph) PaintBoardPlot(s, page, left, right, u);
            else PaintBoardRows(s, page, look, left, right, railWidth, u);
        }

        // "경기 숫자 · 뛴 거리 · 팀 합계" over "뛴 거리 11.0km" under the tag 경기 숫자 → "팀 합계".
        private static string BoardOnce(string top, string tag, string main)
        {
            if (string.IsNullOrEmpty(top)) return "";
            var keep = new List<string>(3);
            foreach (var raw in top.Split('·'))
            {
                string part = raw.Trim();
                if (part.Length == 0 || part == tag || (main ?? "").StartsWith(part, StringComparison.Ordinal)) continue;
                keep.Add(part);
            }
            return string.Join(" · ", keep);
        }

        private static void PaintBoardRows(StripView s, BoardModel page, InFmLook look, Color left, Color right, float width, float u)
        {
            for (int i = 0; i < s.Row.Length; i++)
            {
                var row = s.Row[i];
                DeskShow(row.Box, i < page.Rows);
                if (i >= page.Rows) continue;
                var v = page.Row[i];
                bool games = page.Kind == "other";
                bool rail = v.Share >= 0 && page.Kind != "note";
                bool record = page.Kind == "note" && v.Share >= 0;
                float mid = games ? 44 : 48;
                float side = games ? (width - 13 - mid) / 2 : page.Kind == "stake" ? 54 : 31;
                row.A.Box.style.width = (v.A == "" ? 0 : side) * u;
                row.B.Box.style.width = side * u;
                row.K.Box.style.width = (rail || games ? mid : width - 13 - side - (v.A == "" ? 0 : side)) * u;
                row.A.Set(v.A);
                row.K.Set(v.K);
                row.B.Set(v.B);
                var ink = v.Mark ? left : look.Text;
                row.K.Tint(ink);
                row.A.Tint(rail ? left : games ? EnsureContrast(BoardColor(v.C1, look.Text), look.Bg, 4.5f, look.Light) : ink);
                row.B.Tint(rail ? right : games ? EnsureContrast(BoardColor(v.C2, look.Text), look.Bg, 4.5f, look.Light) : ink);
                row.Box.style.backgroundColor = v.Mark ? look.Cell : Color.clear;
                DeskShow(row.Left, rail);
                DeskShow(row.Right, rail || record);
                if (rail)
                {
                    row.Left.style.backgroundColor = look.Track;
                    row.L.style.backgroundColor = left;
                    row.L.style.width = new StyleLength(Length.Percent(v.Share));
                }
                if (record) row.K.Box.style.width = (width - 13 - side - 36) * u;
                if (rail || record)
                {
                    row.Right.style.backgroundColor = look.Track;
                    row.R.style.backgroundColor = record ? ink : right;
                    row.R.style.width = new StyleLength(Length.Percent(record ? v.Share : 100 - v.Share));
                }
            }
        }

        private static void PaintBoardPlot(StripView s, BoardModel page, Color left, Color right, float u)
        {
            bool signed = page.Kind is "race" or "flow" or "half";
            float peak = signed ? 100 : .01f;
            for (int i = 0; i < page.Samples; i++) peak = Math.Max(peak, Math.Abs(page.Values[i]));
            for (int i = 0; i < s.Bars.Length; i++)
            {
                var bar = s.Bars[i];
                DeskShow(bar, i < page.Samples);
                if (i >= page.Samples) continue;
                float value = page.Values[i];
                float h = Math.Abs(value) / peak * (signed ? 22 : 44);
                bar.style.height = h * u;
                bar.style.marginBottom = signed ? (value < 0 ? 22 - h : 22) * u : 0;
                bar.style.backgroundColor = value < 0 || (page.Pair && (i & 1) == 1) ? right : left;
            }
        }
    }
}
