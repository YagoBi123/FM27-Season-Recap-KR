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
            _deskCapNext = _deskCapSay = null; _capStood = _capGone = false; _capHold = default;
            _deskCapPriority = _deskCapGoal = _deskStripGoal = _deskStoryNew = _deskStoryGoal = false;
        }

        // The official VAR caption can lead the score correction by several seconds.
        private void DropWaitingCaption()
        {
            _deskCapNext = null;
            _deskCapNextAt = default;
            _deskCapNextUrgent = false;
        }

        private void ClearInfoCaption()
        {
            if (_deskCapGoal) { _deskCapUntil = default; _capGone = true; }
            DropWaitingCaption();
            if (_deskStripGoal) _deskStripUntil = default;
            if (_deskStoryGoal) _deskStoryUntil = default;
            // A retracted goal can change rank, xG and live scores together.
            _boardCount = 0;
            _boardMatch = null;
            _boardStats = _boardHeld = null;
            _infoNextData = _deskNextPaint = default;
        }

        private static bool DeskFlag(JsonElement item, string prop) =>
            item.TryGetProperty(prop, out var field) && field.ValueKind == JsonValueKind.True;

        private static string DeskString(JsonElement item, string prop) =>
            NoEmoji(PlainPushText(PlainSpaces(JsonStr(item, prop) ?? ""))).Trim();

        // money-space-v1 (jacob 12-27, 7.3.2: the 정보판 turned into the plain card and left the 비서 for one card): FM writes 51.23억 원 with a
        // no-break space. The drawn letters have none, so every card with an amount of FM's own fell back to the plain one.
        private static string PlainSpaces(string s) => s.IndexOf('\u00a0') < 0 && s.IndexOf('\u202f') < 0 && s.IndexOf('\u2009') < 0 ? s
            : s.Replace('\u00a0', ' ').Replace('\u202f', ' ').Replace('\u2009', ' ');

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
                if (now < CapFree(priority))
                {   // one place to wait in: the urgent line, else the newest
                    if (_deskCapNext == null || priority || !_deskCapNextUrgent) { _deskCapNext = item.GetRawText(); _deskCapNextUrgent = priority; _deskCapNextAt = now; }
                    return true;
                }
                _deskCapNext = null; _capStood = true; _capGone = false; _capHold = default; _capScore = null; _capMinute = -1;
                _deskCapKey = key;
                _deskCapAt = now; _deskCapHeld = default;
                _deskCapUntil = now.AddSeconds(DeskLife(item, priority ? 6 : 30));
            }
            deadline += _deskCapHeld.Ticks;   // pause-keep-v1: the sender's end time does not know of the stop
            if (priority && deadline < _deskCapUntil.Ticks) _deskCapUntil = new DateTime(deadline, DateTimeKind.Utc);
            _deskCapPriority = priority;
            _deskCapGoal = DeskFlag(item, "goalPin");
            _deskCapPhoto = JsonStr(item, "img") == "face:assistant";
            _deskCapSay = item.TryGetProperty("say", out var say) && say.ValueKind == JsonValueKind.Object && say.GetRawText() is { Length: <= 8192 } raw ? raw : "{}";   // cap-look-stay-v1: without pieces the words alone are painted, in the same look
            string next = DeskString(item, "nx");
            _deskCapText = next.Length > 0 && !text.Contains(next, StringComparison.Ordinal) ? text + " · " + next : text;
            return true;
        }

        // voice-stay-v1 (jacob 12-23 14:22 KST '무슨 말 하면 1초 정도는 안 바뀌게', '읽기도 전에 다음 이야기로 넘어가'): every line stands 1.2 s whatever
        // comes, an ordinary one long enough to be read. The page keeps the same times; this also covers an older page.
        private string _deskCapNext;
        private DateTime _deskCapNextAt;
        private bool _deskCapNextUrgent, _capStood;
        private DateTime CapFree(bool urgent)
        {
            if (_deskCapKey == null || _deskCapAt == default) return urgent ? default : _capHold;
            if (_deskHold && !urgent && _deskCapUntil > DateTime.UtcNow) return DateTime.MaxValue;   // pause-keep-v1: the line on show stays while FM stands
            var read = _deskCapAt.AddSeconds(urgent ? 1.2 : _deskCapPriority ? Math.Min(CapRead(_deskCapText), 6) : CapRead(_deskCapText));
            return !urgent && _capHold > read ? _capHold : read;
        }
        /// <summary>Seconds a line needs to be read: the same numbers as capRead in mod-infm.js (cap-read-v1).</summary>
        private static double CapRead(string text)
        {
            int len = text?.Length ?? 0, letters = 0;
            if (len > 46) return Math.Min(5, (len + 39) / 40) * 5;
            for (int i = 0; i < len; i++) if (!char.IsWhiteSpace(text[i])) letters++;
            return letters <= 24 ? 4 : 6;
        }
        private void TakeWaitingCaption(DateTime now)
        {
            if (_deskCapNext == null || now < CapFree(_deskCapNextUrgent)) return;
            string raw = _deskCapNext; _deskCapNext = null;
            if ((now - _deskCapNextAt).TotalSeconds > (_capHold > _deskCapNextAt ? 6 + DotHold : 6)) return;   // its moment has passed
            using var doc = JsonDocument.Parse(raw);
            AcceptDeskCaption(doc.RootElement, now);
        }
        // cap-keep-v1 (jacob PC 12-23 '비서는 저러다가 한마디 하고 다시 돌아가'): the last line stays until the next one. It goes when the score is no longer the one it
        // was said at, or after eight minutes; only then the resting words show. The web does the same (cap-keep-v1 in mod-chatboard.js).
        // goal-old-v1 (PC match 2, 12-23: words about a 4' goal stood until 13'; a whole match can pass in eight minutes): a goal line goes after
        // five minutes on the match clock.
        private string _capScore; private int _capMinute = -1;
        private bool _capGone;
        private DateTime _capHold;   // a page of the line was called back with its dot
        private bool CapKept(DateTime now)
        {
            if (!_capStood || _capGone || _deskCapSay == null) return false;
            string score = _deskHs == null ? null : _deskHs + ":" + _deskAs;
            bool clock = TryWholeMinute(_deskMinute, out int minute); if (clock && _capMinute < 0) _capMinute = minute;
            if (_capScore == null || _deskCapGoal && _deskCapUntil > now) _capScore = score;
            else if (_deskCapUntil <= now && (score != null && score != _capScore || _deskCapGoal && clock && minute - _capMinute >= 5 || (now - _deskCapAt).TotalMinutes > 8)) _capGone = true;
            return !_capGone;
        }
        /// <summary>The box and the picture stand through the match once the 비서 has spoken.</summary>
        private bool CapStands => _capStood && _voice?.Art.Art != null && _voiceBroken == null && (!_deskBreak || _deskHalf) && (PieceStock("cap") || PieceLook("cap").Concept);

        private void ForceHideCaption()
        {
            _deskNextPaint = default;
            var d = _desk;
            if (d == null) return;
            if (d.Band != null) DeskShow(d.Band, false);
            HideVoice();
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
            float u = d.Unit, face = attached ? 32 : 40, gutter = 4 + 10 + (d.NoFace ? 0 : face + 11) + 16;   // voice-bare-v1: no picture, no circle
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
            band.minHeight = d.CaptionMin = (attached ? 52 : 58) * u;
            d.CaptionLine = (attached ? 20 : 22) * u;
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
            if (d.NoFace != NoFace) { d.NoFace = NoFace; DeskShow(d.Face, !d.NoFace); d.FullCaption = null; }
            if (d.FullCaption != _deskCapText || d.Attached != attached || d.Urgent != _deskCapPriority ||
                (attached && d.CaptionWidth != available))
                StyleCaption(d, attached, _deskCapPriority, available, _deskCapText, stretch);
            var portrait = FaceTex;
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
            float h = d.CaptionMin + (n - 1) * d.CaptionLine + (n > 1 ? 6 * d.Unit : 0);   // the last of three rows was cut at the bottom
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
