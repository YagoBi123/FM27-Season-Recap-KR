using System;
using System.Collections.Generic;
using System.Text.Json;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private string _deskCapText, _deskCapKey, _deskStripKey, _deskStoryId;
        private DateTime _deskCapAt, _deskCapUntil, _deskStripUntil, _deskStoryUntil;
        private bool _deskCapPriority, _deskCapGoal, _deskCapPhoto, _deskStripGoal, _deskStoryGoal, _deskStoryNew;

        // Shared with the quick-settings panel.
        private static void CaptionRect(VisualElement e, float x, float y, float w, float h)
        {
            var st = e.style;
            st.position = new StyleEnum<Position>(Position.Absolute);
            st.left = new StyleLength(x);
            st.top = new StyleLength(y);
            st.width = new StyleLength(Mathf.Max(0f, w));
            st.height = new StyleLength(Mathf.Max(0f, h));
        }

        private void ResetDeskPush()
        {
            _deskCapAt = _deskCapUntil = _deskStripUntil = _deskStoryUntil = default;
            _deskCapKey = _deskStripKey = _deskStoryId = null;
            _deskCapPriority = _deskCapGoal = _deskStripGoal = _deskStoryNew = _deskStoryGoal = false;
        }

        private void ClearInfoCaption()
        {
            if (_deskCapGoal) _deskCapUntil = default;
            if (_deskStripGoal) _deskStripUntil = default;
            if (_deskStoryGoal) _deskStoryUntil = default;
            // A retracted goal can change rank, xG and live scores together.
            _boardCount = 0;
            _boardMatch = null;
            _boardStats = null;
            _infoNextData = _deskNextPaint = default;
        }

        private static bool DeskFlag(JsonElement item, string prop) =>
            item.TryGetProperty(prop, out var field) && field.ValueKind == JsonValueKind.True;

        private static string DeskString(JsonElement item, string prop) =>
            NoEmoji(PlainPushText(JsonStr(item, prop) ?? "")).Trim();

        private static double DeskLife(JsonElement item, double seconds)
        {
            if (item.TryGetProperty("ttl", out var v) && v.ValueKind == JsonValueKind.Number &&
                v.TryGetDouble(out var ttl) && double.IsFinite(ttl)) return Math.Clamp(ttl, 0, seconds);
            return seconds;
        }

        private bool AcceptDeskCaption(JsonElement item, DateTime now)
        {
            string text = DeskString(item, "sub");
            if (text == "") return false;
            bool priority = DeskFlag(item, "urgent");
            if (_deskCapPriority && now < _deskCapUntil && !priority) return false;
            string key = priority ? JsonStr(item, "urgentKey") : text;
            long deadline = InFmPushStore.LastCapUrgentUntil;
            if (priority && (string.IsNullOrEmpty(key) || deadline <= now.Ticks)) return false;
            if (_deskCapKey != key || _deskCapPriority != priority)
            {
                _deskCapKey = key;
                _deskCapAt = now;
                _deskCapUntil = now.AddSeconds(DeskLife(item, priority ? 6 : 15));
            }
            if (priority && deadline < _deskCapUntil.Ticks) _deskCapUntil = new DateTime(deadline, DateTimeKind.Utc);
            _deskCapPriority = priority;
            _deskCapGoal = DeskFlag(item, "goalPin");
            _deskCapPhoto = JsonStr(item, "img") == "face:assistant";
            string next = DeskString(item, "nx");
            _deskCapText = next.Length > 0 && !text.Contains(next, StringComparison.Ordinal) ? text + " · " + next : text;
            return true;
        }

        private void ForceHideCaption()
        {
            _deskNextPaint = default;
            var d = _desk;
            if (d == null) return;
            if (d.Band != null) DeskShow(d.Band, false);
            d.CaptionShown = false;
            d.FullCaption = null;
            SetSoloVisible(false);
            if (_boardVisible && !d.Strip.HasPage) SetBoardVisible(false);
        }

        private IEnumerable<(string Piece, string Op)> DeskCaptionSteps(InfoView d)
        {
            d.Band = DeskBox(d.CaptionDock, 0, true);
            DeskShow(d.Band, false);
            d.Face = DeskBox(d.Band);
            d.Face.style.overflow = _hidden;
            d.Face.style.justifyContent = Justify.Center;
            d.Initial = DeskText(d.Face, 16, d.CapLook.Accent);
            yield return ("info", "AssistantFace");
            var copy = DeskBox(d.Band);
            DeskGrow(copy);
            d.Speaker = DeskText(copy, 12.5f, d.CapLook.Accent, true, TextAnchor.MiddleLeft);
            d.Message = DeskText(copy, 15, d.CapLook.Text, true, TextAnchor.MiddleLeft);
            // Lines are paginated explicitly. Never let an automatic ellipsis
            // replace the second half of an urgent message.
            d.Message.Box.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip);
            yield return ("info", "AssistantText");
        }

        // LOOK-A. This is the sole style and sizing rule for attached and standalone subtitles.
        private static void StyleCaption(InfoView d, bool attached, bool urgent, float available, string text)
        {
            float u = d.Unit, face = attached ? 32 : 40, gutter = 4 + 10 + face + 11 + 16;
            float size = attached ? 15 : 16.5f;
            float width = attached ? available : Mathf.Min(available, Math.Clamp(gutter + 4 + CaptionEm(text) * size, 230, 470) * u);
            d.Attached = attached;
            d.Urgent = urgent;
            d.CaptionWidth = width;
            d.FullCaption = text;
            d.CaptionMinute = null;
            d.Lines = SplitDeskCaption(text, Math.Max(1.2f, (width / u - gutter - 2) / size));
            var body = attached ? d.BoardLook : d.CapLook;
            var edge = urgent ? InFmLook.Muk.CancelEdge : InFmLook.Muk.Accent;
            var ink = EnsureContrast(edge, body.Cell, 4.5f, body.Light);
            var band = d.Band.style;
            band.width = width;
            band.minHeight = d.CaptionMin = (attached ? 48 : 58) * u;
            d.CaptionLine = (attached ? 18 : 21) * u;
            band.paddingLeft = 10 * u;
            band.paddingRight = 16 * u;
            band.paddingTop = band.paddingBottom = 7 * u;
            band.backgroundColor = body.Cell;
            band.borderLeftWidth = 4 * u;
            band.borderLeftColor = edge;
            Round(d.Band, attached ? 0 : 8 * u);
            var photo = d.Face.style;
            photo.width = photo.height = face * u;
            photo.marginRight = 11 * u;
            photo.backgroundColor = body.Bg;
            photo.borderTopWidth = photo.borderBottomWidth = photo.borderLeftWidth = photo.borderRightWidth = 2 * u;
            photo.borderTopColor = photo.borderBottomColor = photo.borderLeftColor = photo.borderRightColor = edge;
            Round(d.Face, .5f * face * u);
            d.Initial.Tint(EnsureContrast(edge, body.Bg, 4.5f, body.Light));
            d.Speaker.Tint(ink);
            d.Speaker.Box.style.fontSize = (attached ? 12.5f : 13) * u;
            d.Speaker.Box.style.height = (attached ? 16 : 17) * u;
            d.Message.Tint(body.Text);
            d.Message.Box.style.fontSize = size * u;
            d.CaptionHeight = 0;
        }

        private void PaintDeskCaption(InfoView d, DateTime now, bool attached, bool bottom, float available)
        {
            if (d.AtBottom != bottom)
            {
                // Transfer exactly one subtree. The two docks never own copies.
                d.Band.RemoveFromHierarchy();
                (bottom ? d.SoloDock : d.CaptionDock).Add(d.Band);
                d.AtBottom = bottom;
                d.FullCaption = null;
            }
            if (d.FullCaption != _deskCapText || d.Attached != attached || d.Urgent != _deskCapPriority ||
                (attached && d.CaptionWidth != available))
                StyleCaption(d, attached, _deskCapPriority, available, _deskCapText);
            var portrait = _deskCapPhoto ? _ipAsstTex : null;
            if (!ReferenceEquals(d.Portrait, portrait))
            {
                d.Portrait = portrait;
                if (portrait != null) SetFacePicture(d.Face, portrait);
                else SetPicture(d.Face, null);
            }
            d.Initial.Set(portrait == null ? "비" : "");
            if (d.CaptionMinute != _deskMinute || d.CaptionHeight == 0)
            {
                d.CaptionMinute = _deskMinute;
                d.Speaker.Set((d.Urgent ? "긴급" : "비서") +
                    (attached || string.IsNullOrEmpty(_deskMinute) ? "" : " · " + _deskMinute));
            }
            double duration = Math.Max(.1, (_deskCapUntil - _deskCapAt).TotalSeconds);
            int index = Math.Clamp((int)((now - _deskCapAt).TotalSeconds / duration * d.Lines.Length), 0, d.Lines.Length - 1);
            string line = d.Lines[index];
            d.Message.Set(line);
            int n = line.IndexOf('\n') < 0 ? 1 : 2;
            float h = d.CaptionMin + (n - 1) * 18 * d.Unit;
            if (d.CaptionHeight != h)
            {
                d.CaptionHeight = h;
                d.Band.style.height = h;
                d.Message.Box.style.height = d.CaptionLine * n;
            }
            if (!d.CaptionShown) DeskShow(d.Band, d.CaptionShown = true);
        }

        private static float CaptionAdvance(char ch) => ch >= 128 ? 1.06f : ch == ' ' ? .4f :
            ch is 'M' or 'W' or '@' ? 1.05f : ch >= 'A' && ch <= 'Z' ? .85f : .72f;

        private static float CaptionEm(string text)
        {
            float size = 0;
            foreach (char c in text) size += CaptionAdvance(c);
            return size;
        }

        private static string[] SplitDeskCaption(string raw, float em)
        {
            var pages = new List<string>(2);
            string text = raw.Replace('\r', ' ').Replace('\n', ' ').Trim();
            string pending = null;
            for (int start = 0; start < text.Length;)
            {
                int end = start, space = -1;
                float width = 0;
                while (end < text.Length)
                {
                    char ch = text[end];
                    float add = CaptionAdvance(ch);
                    if (width + add > em && end > start) break;
                    width += add;
                    if (ch == ' ') space = end;
                    end += char.IsSurrogatePair(text, end) ? 2 : 1;
                }
                if (end < text.Length && space > start + (end - start) / 2) end = space;
                string line = text.Substring(start, end - start).TrimEnd();
                if (pending != null) { pages.Add(pending + "\n" + line); pending = null; }
                else pending = line;
                start = end;
                while (start < text.Length && text[start] == ' ') start++;
            }
            if (pending != null || pages.Count == 0) pages.Add(pending ?? "");
            return pages.ToArray();
        }
    }
}
