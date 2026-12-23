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
        private static void StyleCaption(InfoView d, bool attached, bool urgent, float available, string text, float stretch)
        {
            float u = d.Unit, face = attached ? 32 : 40, gutter = 4 + 10 + face + 11 + 16;
            float size = attached ? 15 : 16.5f;
            float width = attached ? available : Mathf.Min(available, Mathf.Max(230, Math.Clamp(gutter + 4 + CaptionEm(text) * size, 230, 470) * stretch) * u);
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
            // cast-glass-v1: under the board the line is part of the same dark panel (one hairline
            // between them, rounded bottom); the left bar stays for a lone caption and for urgent ones.
            bool joined = attached && !urgent;
            band.paddingLeft = (joined ? 14 : 10) * u;
            band.paddingRight = 16 * u;
            band.paddingTop = band.paddingBottom = 7 * u;
            band.backgroundColor = attached ? body.Bg : body.Cell;
            band.borderLeftWidth = (joined ? 0 : 4) * u;
            band.borderLeftColor = edge;
            band.borderTopWidth = attached ? 1 : 0;
            band.borderTopColor = body.Divider;
            Round(d.Band, attached ? 0 : 8 * u);
            if (attached) band.borderBottomLeftRadius = band.borderBottomRightRadius = 9 * u;
            var photo = d.Face.style;
            photo.width = photo.height = face * u;
            photo.marginRight = 11 * u;
            photo.backgroundColor = attached ? body.Cell : body.Bg;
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

        private void PaintDeskCaption(InfoView d, DateTime now, bool attached, bool bottom, float available, float stretch)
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
                StyleCaption(d, attached, _deskCapPriority, available, _deskCapText, stretch);
            var portrait = _deskCapPhoto ? _ipAsstTex : null;
            if (!ReferenceEquals(d.Portrait, portrait))
            {
                d.Portrait = portrait;
                if (portrait != null) SetFacePicture(d.Face, portrait);
                else SetPicture(d.Face, null);
            }
            d.Initial.Set(portrait == null ? "비" : "");
            double duration = Math.Max(.1, (_deskCapUntil - _deskCapAt).TotalSeconds);
            int index = Math.Clamp((int)((now - _deskCapAt).TotalSeconds / duration * d.Lines.Length), 0, d.Lines.Length - 1);
            if (d.CaptionMinute != _deskMinute || d.CaptionHeight == 0 || d.CaptionPage != index)
            {
                d.CaptionMinute = _deskMinute;
                d.CaptionPage = index;
                d.Speaker.Set((d.Urgent ? "긴급" : "비서") +
                    (attached || string.IsNullOrEmpty(_deskMinute) ? "" : " · " + _deskMinute) +
                    (d.Lines.Length > 1 ? "   " + (index + 1) + "/" + d.Lines.Length : ""));
            }
            string line = d.Lines[index];
            d.Message.Set(line);
            int n = 1;
            foreach (char ch in line) if (ch == '\n') n++;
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

        // cap-page-v1 (jacob 12-22 '체력을' cut): pages of at most three lines that end on a
        // sentence where they can, so a page never stops in the middle of a thought.
        private const int CaptionPageLines = 3;

        private static string[] SplitDeskCaption(string raw, float em)
        {
            string text = raw.Replace('\r', ' ').Replace('\n', ' ').Trim();
            var lines = WrapCaption(text, em, out var sentenceEnd);
            var pages = new List<string>(2);
            for (int start = 0; start < lines.Count;)
            {
                int take = Math.Min(CaptionPageLines, lines.Count - start);
                // Prefer to end the page after the last line that closes a sentence.
                for (int k = take; k >= 1; k--)
                    if (sentenceEnd[start + k - 1] || start + k == lines.Count) { take = k; break; }
                pages.Add(string.Join("\n", lines.GetRange(start, take)));
                start += take;
            }
            if (pages.Count == 0) pages.Add("");
            return pages.ToArray();
        }

        // Wraps sentence by sentence: a new sentence starts on a fresh line only when the
        // current line is already more than half full, so short sentences still share lines.
        private static List<string> WrapCaption(string text, float em, out List<bool> sentenceEnd)
        {
            var lines = new List<string>(4);
            sentenceEnd = new List<bool>(4);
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
                if (end < text.Length)
                {
                    int stop = LastSentenceStop(text, start, end);
                    if (stop > start && CaptionEm(text.Substring(start, stop - start)) > em * .5f) end = stop;
                    else if (space > start + (end - start) / 2) end = space;
                }
                string line = text.Substring(start, end - start).TrimEnd();
                lines.Add(line);
                sentenceEnd.Add(end >= text.Length || IsSentenceStop(line));
                start = end;
                while (start < text.Length && text[start] == ' ') start++;
            }
            return lines;
        }

        private static bool IsSentenceStop(string line) =>
            line.Length > 0 && line[line.Length - 1] is '.' or '!' or '?' or '~' or '…';

        // Index just after the last ". " / "! " / "? " / "~ " inside [start, end), or -1.
        private static int LastSentenceStop(string text, int start, int end)
        {
            for (int i = Math.Min(end, text.Length - 1) - 1; i > start; i--)
                if (text[i] == ' ' && text[i - 1] is '.' or '!' or '?' or '~' or '…') return i;
            return -1;
        }
    }
}
