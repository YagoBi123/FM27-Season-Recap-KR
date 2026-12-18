using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // Story cards and notices can alternate in the same slot. Keep the same mover,
        // cached labels, drag controls and texture references for both presentations.
        private readonly record struct PushShape(bool Story, bool Rich, int Lines, int Rows, bool Hero, bool Xg,
            int Bars, int Tiles);

        private static int VisiblePushCount(VisualElement[] elements)
        {
            int n = 0;
            for (int i = 0; i < elements.Length; ++i)
                if (elements[i].style.display == DisplayStyle.Flex) n++;
            return n;
        }

        // Prefer the actual time field. Do not manufacture a time from the match clock,
        // the duration of a streak or any of the other statistics carried in a note.
        private static void StoryHeader(ref string tag, ref string title, ref string sub, ref int clock)
        {
            sub = StoryClockOnce(sub, ref clock);
            tag = StoryClockOnce(tag, ref clock);
            title = StoryClockOnce(title, ref clock);
            if (title == tag) title = "";
        }

        // Only match a standalone leading or trailing time. A Korean duration in running
        // text ("최근 5분", "90분당") must survive, as must distinct incident minutes.
        private static string StoryClockOnce(string text, ref int clock)
        {
            if (string.IsNullOrEmpty(text)) return text;
            var s = text.AsSpan().Trim();
            for (int i = 0; i < s.Length; ++i)
            {
                if (s[i] < '0' || s[i] > '9' || (i != 0 && !Separator(s[i - 1]))) continue;
                int p = i, min = 0, extra = 0;
                while (p < s.Length && p - i < 3 && s[p] >= '0' && s[p] <= '9') min = min * 10 + s[p++] - '0';
                if (min > 130) continue;
                if (p < s.Length && s[p] == '+')
                {
                    int start = ++p;
                    while (p < s.Length && p - start < 2 && s[p] >= '0' && s[p] <= '9') extra = extra * 10 + s[p++] - '0';
                    if (p == start) continue;
                }
                if (p == s.Length || s[p] is not ('′' or '\'' or '’' or '분')) continue;
                if (++p < s.Length && !Separator(s[p])) continue;
                var left = s[..i].TrimEnd();
                var right = s[p..].TrimStart();
                if (left.Length > 0 && right.Length > 0) continue;
                if (s[p - 1] == '분' && left.Length > 0 && left[^1] is not ('·' or '|')) continue;
                int token = min * 100 + extra;
                if (clock < 0) { clock = token; return text; }
                if (clock != token) return text;
                while (right.Length > 0 && Separator(right[0])) right = right[1..];
                while (left.Length > 0 && Separator(left[^1])) left = left[..^1];
                return left.Length > 0 ? left.ToString() : right.ToString();
            }
            return text;
            static bool Separator(char c) => c is '·' or '|' || char.IsWhiteSpace(c);
        }

        private void SetPushShape(IpSlot slot, PushShape shape, bool folded)
        {
            int fields = (string.IsNullOrEmpty(slot.TagCache) ? 0 : 1)
                | (string.IsNullOrEmpty(slot.SubCache) ? 0 : 2)
                | (string.IsNullOrEmpty(slot.TitleCache) ? 0 : 4)
                | (shape.Rich && slot.NbPgLbl.style.display == DisplayStyle.Flex ? 8 : 0)
                | (_uiHover ? 16 : 0)
                | (slot.CompactNotice ? 32 : 0);
            bool structure = !slot.HasShape || slot.Shape != shape || slot.NoticeDirty
                || ((slot.PushFields ^ fields) & 32) != 0;
            slot.NoticeDirty = false;
            if (!structure && fields == slot.PushFields && slot.Folded == folded) return;
            slot.PushFields = fields;
            slot.Shape = shape;
            slot.HasShape = true;
            slot.Folded = folded;
            if (!shape.Rich) SetIpDisplay(slot.NbPgLbl, false);
            if (!structure) { LayoutPush(slot, slot.FrameW, slot.FrameH); return; }

            float w = shape.Story ? NoteCardBW : PushCardW;
            float h = shape.Story ? NoteCardBH : PushCardH;
            if (slot.CompactNotice)
            {
                // One-line event cards match 04-extra. Grow for a longer packet, an
                // image or the user's table instead of dropping a line to force a fit.
                float u = Mathf.Max(IpPx(1f), 12f / (16f * PpPanelScale()));
                bool image = !string.IsNullOrEmpty(slot.ImgCache);
                float em = BandEm(slot.TitleCache);
                for (int i = 0; i < shape.Lines; i++)
                    em = Mathf.Max(em, BandEm(slot.LineCache[i]));
                float rail = (fields & 2) == 0 ? 6f : Mathf.Clamp(22f + 18f * BandEm(slot.SubCache), 82f, 132f);
                w = Mathf.Clamp(rail + 32f + (image ? 52f : 0f) + em * 16f, 414f, 540f) * u;
                float body = Mathf.Max(image ? 48f : 0f, shape.Lines * 28f);
                h = Mathf.Max(78f, ((fields & 4) != 0 ? 46f : 16f) + body + shape.Rows * 28f) * u;
            }
            else if (shape.Rich)
            {
                // A packet can contain BOTH an independent bar graph and tiles, or
                // both player and xG detail. Keep these rare combinations readable.
                if ((shape.Hero && shape.Xg) || (shape.Bars > 0 && shape.Tiles > 0))
                    h += NoteCardBH - IpPx(8f);
            }
            else
            {
                int rows = shape.Story ? Math.Max(shape.Lines, shape.Rows) : shape.Lines + shape.Rows;
                float row = Mathf.Max(IpPx(19f), 15f / PpPanelScale());
                h = Mathf.Max(h, (shape.Story ? IpPx(10f) : IpPx(48f)) + rows * row);
            }
            _mvPush[slot.Index].BindReflow(w, h, slot.Reflow);
        }

        private static void PushRect(VisualElement e, float x, float y, float w, float h)
        {
            var s = e.style;
            s.position = Position.Absolute;
            s.left = x;
            s.top = y;
            s.width = Mathf.Max(0, w);
            s.height = Mathf.Max(0, h);
        }

        private void LayoutPush(IpSlot slot, float width, float height)
        {
            slot.FrameW = width;
            slot.FrameH = height;
            var shape = slot.Shape;
            bool story = shape.Story && !slot.Folded;
            float k = IpPx(1f);
            float floor = (slot.CompactNotice ? 12f : 11.5f) / PpPanelScale();
            float visible = slot.Folded ? Mathf.Max(32f * k, floor * 2.4f) : height;
            float w = width - (slot.NoticeSkin == null ? 2f : 4f) * k, h = visible - 4f * k;
            float guard = (!_ipBuiltThin && _moveOn || _ipBuiltThin && !_uiHover) ? ThinBtnClearRight() : 0;
            float cw = story ? Mathf.Clamp(w * .22f, Mathf.Max(116f * k, floor * 8.8f), 167f * k) : w - guard;
            bool blank = !story && !slot.Folded && (slot.PushFields & 7) == 0 && (_ipBuiltThin || !_moveOn);
            float hh = story || slot.Folded ? h : blank ? 0f : Mathf.Max(32f * k, floor * 2f);
            var card = slot.Card;
            Pad(card, 0f, 0f);
            card.style.width = card.style.minWidth = card.style.maxWidth = new StyleLength(width);
            card.style.height = visible;
            var head = slot.HeadRow;
            Pad(head, 0f, 0f);
            head.style.minHeight = 0f;
            head.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd);
            if (slot.CompactNotice)
            {
                LayoutCompactNotice(slot, w, h, guard, Mathf.Max(k, floor / 16f), floor);
                return;
            }
            head.style.borderBottomWidth = story || blank ? 0f : k;
            PushRect(head, 0f, 0f, w, hh);
            PushRect(slot.Credit, 0f, 0f, cw, hh);
            bool tag = (slot.PushFields & 1) != 0, sub = (slot.PushFields & 2) != 0;
            bool title = (slot.PushFields & 4) != 0, page = (slot.PushFields & 8) != 0;
            float small = Mathf.Max(floor, 12f * k);
            float chipH = Mathf.Max(19f * k, small * 1.25f);
            float subW = sub ? (story ? Mathf.Max(cw * .32f, floor * 3.1f) : cw * .33f) : 0f;
            float tagW = tag ? (story ? cw - 16f * k - subW : Mathf.Min(w * .27f, 84f * k)) : 0f;
            float y = story && (title || page) ? (hh - 2f * chipH) / 2f : (hh - chipH) / 2f;
            float pageW = story && page ? cw * .26f : 0f;
            var pill = slot.TagPill;
            Pad(pill, 2f * k, 0f);
            pill.style.marginRight = slot.Sub.style.marginLeft = slot.NbPgLbl.style.marginRight = 0f;
            pill.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            Round(pill, 4f * k);
            slot.TagLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            slot.Sub.style.unityTextAlign = slot.NbPgLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight);
            slot.TagLbl.style.fontSize = slot.NbPgLbl.style.fontSize = small;
            slot.Title.style.fontSize = Mathf.Max(floor, (story ? 13f : 15f) * k);
            slot.Sub.style.fontSize = Mathf.Max(floor, 13f * k);
            PushRect(pill, 8f * k, y, tagW, chipH);
            float titleX = (story || !tag ? 8f : 15f) * k + (story ? 0f : tagW);
            PushRect(slot.Title, titleX, story && (tag || sub) ? y + chipH : y,
                cw - titleX - 9f * k - (story ? pageW : subW), chipH);
            PushRect(slot.Sub, cw - subW - 7f * k, y, subW, chipH);
            PushRect(slot.NbPgLbl, cw - pageW - 7f * k, y + chipH, pageW, chipH);
            if (slot.Folded) return;
            float left = story ? cw : 0f;
            float bodyW = w - left - (story ? guard : 0f);
            if (shape.Rich) LayoutStoryBody(slot, left, bodyW, h, k, floor);
            else LayoutNoticeBody(slot, left, bodyW, h, story ? 0 : hh, k, floor);
        }

        // Share the compact shell with the penalty tracker. No additional overlay
        // document or text nodes are needed for the stamp on a notification.
        private static void ApplyCompactFrame(VisualElement box, InFmLook look, float u)
        {
            var s = box.style;
            s.borderTopWidth = s.borderLeftWidth = s.borderRightWidth = s.borderBottomWidth = 2f * u;
            s.borderLeftColor = s.borderRightColor = s.borderBottomColor = new StyleColor(look.Rim);
            s.borderTopColor = new StyleColor(look.Id is "a" or "c" ? look.Accent : look.Rim);
            Round(box, look.Radius * u);
        }

        private void LayoutCompactNotice(IpSlot slot, float w, float h, float guard, float u, float floor)
        {
            bool sub = (slot.PushFields & 2) != 0, title = (slot.PushFields & 4) != 0;
            bool body = !slot.Folded && (slot.Shape.Lines + slot.Shape.Rows > 0 || !string.IsNullOrEmpty(slot.ImgCache));
            float content = Mathf.Max(1f, w - guard);
            // Use only the actual sub field (e.g. the incident minute). When it is
            // absent the key colour becomes a narrow rule. No invented match clock.
            float subEm = BandEm(slot.SubCache);
            float rail = sub ? Mathf.Min(content * .36f, Mathf.Clamp(22f + 18f * subEm, 82f, 132f) * u) : 6f * u;
            if (!title && !body && sub) rail = content;
            slot.HeadRow.style.borderBottomWidth = 0f;
            PushRect(slot.HeadRow, 0, 0, w, h);
            PushRect(slot.Credit, 0, 0, content, h);
            slot.Credit.style.borderLeftWidth = sub ? 0f : rail;
            slot.Sub.style.marginLeft = 0f;
            slot.Sub.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            slot.Sub.style.fontSize = Mathf.Clamp((rail - 8f * u) / subEm, Mathf.Max(floor, 13.3f * u), 19f * u);
            PushRect(slot.Sub, 0f, 0f, rail, h);
            float titleH = !body ? h : !title ? 0f : Mathf.Min(h * .49f, 29f * u);
            float titleW = Mathf.Max(1f, content - rail - 20f * u);
            float size = (body ? 16f : 18f) * u;
            slot.Title.style.fontSize = Mathf.Clamp(titleW / BandEm(slot.TitleCache), Mathf.Max(.7f * size, floor), size);
            PushRect(slot.Title, (sub ? rail : 0f) + 10f * u, 0f, titleW, titleH);
            if (body) LayoutNoticeBody(slot, rail, content - rail, h, titleH, u, floor);
        }

        private void LayoutNoticeBody(IpSlot slot, float left, float w, float h, float top, float k, float floor)
        {
            int lines = slot.Shape.Lines, rows = slot.Shape.Rows;
            bool parallel = slot.Shape.Story && rows > 0 && lines > 0;
            float room = h - top - 8f * k;
            float table = parallel ? w * .42f : w;
            float lineW = parallel ? w - table : w;
            float tableH = parallel ? room : room * rows / Math.Max(1, rows + lines);
            float lineH = parallel ? room : room - tableH;
            if (slot.CompactNotice && lines == 0 && !string.IsNullOrEmpty(slot.ImgCache))
            {
                lineH = Mathf.Min(44f * k, room / (1 + rows * .6f));
                tableH = room - lineH;
            }
            slot.BodyRow.style.marginTop = slot.RowsWrap.style.marginTop = 0f;
            PushRect(slot.BodyRow, left + 10f * k, top + 4f * k, lineW - 20f * k, lineH);
            PushRect(slot.RowsWrap, left + w - table + 9f * k, h - tableH - 4f * k, table - 18f * k, tableH);
            float face = Mathf.Min(44f * k, lineH);
            slot.ImgEl.style.width = slot.ImgEl.style.height = face;
            Round(slot.ImgEl, face * .5f);
            float lineSize = lineH / Math.Max(1, lines);
            for (int i = 0; i < lines; i++)
            {
                float target = (i == 0 ? (slot.CompactNotice ? 20f : 17f) : 14f) * k;
                float fs = Mathf.Min(target, lineSize * .78f);
                if (slot.CompactNotice)
                {
                    float reserve = string.IsNullOrEmpty(slot.ImgCache) ? 0f : face + 8f;
                    fs = Mathf.Max(.7f * target, Mathf.Min(fs, (lineW - 24f * k - reserve) / BandEm(slot.LineCache[i])));
                }
                slot.Lines[i].style.fontSize = Mathf.Max(floor, fs);
                float reserveH = slot.CompactNotice ? Mathf.Max(20f * k, floor * 1.28f) : 20f * k;
                slot.Lines[i].style.marginTop = i > 0 ? Mathf.Min(4f * k, Mathf.Max(0f, lineSize - reserveH)) : 0f;
            }
            float rowH = tableH / Math.Max(1, rows);
            for (int i = 0; i < rows; i++)
            {
                slot.TableRows[i].style.marginTop = 0f;
                slot.TableRows[i].style.height = rowH;
                Pad(slot.TableRows[i], 5f * k, 0f);
                float fs = Mathf.Max(floor, Mathf.Min(14f * k, .77f * rowH));
                if (slot.CompactNotice)
                {
                    float em = 0f;
                    for (int j = 0; j < 3; j++)
                        if (slot.Cells[i, j].style.display != DisplayStyle.None) em += BandEm(slot.CellCache[i, j]);
                    fs = Mathf.Clamp((table - 28f * k - 16f) / Mathf.Max(1f, em), Mathf.Max(.7f * fs, floor), fs);
                }
                for (int j = 0; j < 3; j++) slot.Cells[i, j].style.fontSize = fs;
            }
        }

        private void LayoutStoryBody(IpSlot slot, float left, float w, float h, float k, float floor)
        {
            var shape = slot.Shape;
            PushRect(slot.NbBody, left, 0f, w, h);
            float room = h - 3f * k;
            bool graph = shape.Bars > 0, tiles = shape.Tiles > 0;
            float aside = graph ? w * .46f : Mathf.Min(.49f * w, shape.Tiles * 73f * k);
            float main = w - aside;
            float heroH = shape.Hero && shape.Xg ? room * .5f : room;
            float chartH = graph && tiles ? room * .5f : room;
            float small = Mathf.Max(12f * k, floor);
            float normal = Mathf.Max(17f * k, floor);
            bool tight = main < 200f * k;
            float face = Mathf.Min((tight ? 36f : 44f) * k, heroH - 4f * k);
            slot.NbFaceBox.style.marginRight = slot.NbRtBox.style.marginLeft = (tight ? 4f : 8f) * k;
            Pad(slot.NbRtBox, tight ? 2f * k : 5f * k, 1f * k);
            SetIpDisplay(slot.NbRtCap, heroH >= 2.55f * small);
            PushRect(slot.NbHeroRow, 0f, 0f, main, heroH);
            slot.NbFaceBox.style.width = slot.NbFaceBox.style.height = face;
            slot.NbFaceImg.style.width = slot.NbFaceImg.style.height = face - 4f * k;
            slot.NbHeroName.style.fontSize = slot.NbLead1.style.fontSize = normal;
            slot.NbRtVal.style.fontSize = normal;
            slot.NbHeroSub.style.fontSize = slot.NbLead2.style.fontSize = slot.NbRtCap.style.fontSize =
                slot.NbXgSub.style.fontSize = small;
            PushRect(slot.NbLeadBlock, 0f, 0f, main, room);
            slot.NbLeadBlock.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            PushRect(slot.NbXgRow, 0f, room - heroH, main, heroH);
            slot.NbXgOur.style.fontSize = slot.NbXgSep.style.fontSize = slot.NbXgOpp.style.fontSize =
                new StyleLength(Mathf.Max(floor, tight ? 16f * k : 20f * k));
            slot.NbXgChart.style.width = Mathf.Min(main * .42f, Mathf.Max(42f * k, main - 10f * floor - 30f * k));
            slot.NbXgChart.style.height = heroH - 8f * k;
            PushRect(slot.NbBarsWrap, main, 0f, aside, chartH);
            slot.NbBarsWrap.style.paddingTop = 0f;
            for (int i = 0; i < shape.Bars; i++)
            {
                slot.NbBarRows[i].style.height = chartH / shape.Bars;
                slot.NbBarRows[i].style.marginTop = 0f;
                slot.NbBarLbls[i].style.width = (aside - 20f * k) * .62f;
                slot.NbBarLbls[i].style.fontSize = small;
            }
            float tileH = chartH - 6f * k;
            PushRect(slot.NbTilesRow, main, room - chartH + 3f * k, aside, tileH);
            Pad(slot.NbTilesRow, 0f, 0f);
            slot.NbTilesRow.style.paddingRight = 6f * k;
            for (int i = 0; i < IpNoteMaxTiles; i++)
            {
                Pad(slot.NbTiles[i], 1f * k, 0f);
                slot.NbTiles[i].style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                slot.NbTileLbls[i].style.fontSize = small;
                slot.NbTileVals[i].style.fontSize = Mathf.Min(normal, Mathf.Max(floor, (tileH - small * 1.25f - k) * .8f));
                slot.NbTileLbls[i].style.unityTextAlign = slot.NbTileVals[i].style.unityTextAlign =
                    new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            }
            slot.NbFormWrap.style.height = Mathf.Max(8f * k, tileH - 1.35f * small - 7f * k);
            PushRect(slot.NbFootRow, 0f, h - 3f * k, w, 3f * k);
            slot.NbFootRow.style.borderTopWidth = 0f;
            Pad(slot.NbFootRow, 0f, 0f);
        }
    }
}
