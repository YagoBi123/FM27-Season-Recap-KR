using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private readonly record struct PushShape(int Lines, int Rows);

        private void SetPushShape(IpSlot slot, PushShape shape, bool folded)
        {
            int fields = (string.IsNullOrEmpty(slot.TagCache) ? 0 : 1)
                | (string.IsNullOrEmpty(slot.SubCache) ? 0 : 2)
                | (string.IsNullOrEmpty(slot.TitleCache) ? 0 : 4)
                | (_uiHover ? 16 : 0)
                | (slot.CompactNotice ? 32 : 0);
            if (slot.LineOn)
            {   // line-v1: the size follows the picture, the shape is kept for the older card
                bool fold = slot.Folded != folded;
                slot.Shape = shape; slot.PushFields = fields; slot.Folded = folded;
                if (fold) { DressPushLine(slot); slot.LineWide = 0f; }
                LinePushShape(slot);
                return;
            }
            bool structure = !slot.HasShape || slot.Shape != shape || slot.NoticeDirty
                || ((slot.PushFields ^ fields) & 32) != 0;
            slot.NoticeDirty = false;
            if (!structure && fields == slot.PushFields && slot.Folded == folded) return;
            slot.PushFields = fields;
            slot.Shape = shape;
            slot.HasShape = true;
            slot.Folded = folded;
            if (!structure) { LayoutPush(slot, slot.FrameW, slot.FrameH); return; }

            float w = PushCardW, h = PushCardH;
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
            else
            {
                int rows = shape.Lines + shape.Rows;
                float row = Mathf.Max(IpPx(19f), 15f / PpPanelScale());
                h = Mathf.Max(h, IpPx(48f) + rows * row);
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
            if (slot.LineOn && !slot.Folded) { LayPushLine(slot, width); return; }
            var shape = slot.Shape;
            float k = IpPx(1f);
            float floor = (slot.CompactNotice ? 12f : 11.5f) / PpPanelScale();
            float visible = slot.Folded ? Mathf.Max(32f * k, floor * 2.4f) : height;
            float w = width - (slot.NoticeSkin == null ? 2f : 4f) * k, h = visible - 4f * k;
            float guard = (!_ipBuiltThin && _moveOn || _ipBuiltThin && !_uiHover) ? ThinBtnClearRight() : 0;
            float cw = w - guard;
            bool blank = !slot.Folded && (slot.PushFields & 7) == 0 && (_ipBuiltThin || !_moveOn);
            float hh = slot.Folded ? h : blank ? 0f : Mathf.Max(32f * k, floor * 2f);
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
            head.style.borderBottomWidth = blank ? 0f : k;
            PushRect(head, 0f, 0f, w, hh);
            PushRect(slot.Credit, 0f, 0f, cw, hh);
            bool tag = (slot.PushFields & 1) != 0, sub = (slot.PushFields & 2) != 0;
            float small = Mathf.Max(floor, 12f * k);
            float chipH = Mathf.Max(19f * k, small * 1.25f);
            float subW = sub ? cw * .33f : 0f;
            float tagW = tag ? Mathf.Min(w * .27f, 84f * k) : 0f;
            float y = (hh - chipH) / 2f;
            var pill = slot.TagPill;
            Pad(pill, 2f * k, 0f);
            pill.style.marginRight = slot.Sub.style.marginLeft = 0f;
            pill.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            Round(pill, 4f * k);
            slot.TagLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            slot.Sub.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight);
            slot.TagLbl.style.fontSize = small;
            slot.Title.style.fontSize = Mathf.Max(floor, 15f * k);
            slot.Sub.style.fontSize = Mathf.Max(floor, 13f * k);
            PushRect(pill, 8f * k, y, tagW, chipH);
            float titleX = (tag ? 15f : 8f) * k + tagW;
            PushRect(slot.Title, titleX, y, cw - titleX - 9f * k - subW, chipH);
            PushRect(slot.Sub, cw - subW - 7f * k, y, subW, chipH);
            if (slot.Folded) return;
            LayoutNoticeBody(slot, 0f, w, h, hh, k, floor);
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
            float room = h - top - 8f * k;
            float table = w, lineW = w;
            float tableH = room * rows / Math.Max(1, rows + lines);
            float lineH = room - tableH;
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

    }
}
