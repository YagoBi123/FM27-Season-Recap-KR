using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text.Json;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private string _deskCapText, _deskCapTitle, _deskCapKey, _deskStripText, _deskStripKey;
        private DateTime _deskCapAt, _deskCapUntil, _deskStripUntil;
        private bool _deskCapPriority, _deskCapHighlight, _deskCapGoal, _deskCapPhoto, _deskStripGoal;
        private string _deskStoryId, _deskStoryTitle, _deskLead, _deskDetail, _deskLegend, _deskStoryImage;
        private DateTime _deskStoryUntil;
        private bool _deskStoryGoal, _deskStoryMajor, _deskStoryNew, _deskStoryPair;
        private readonly float[] _deskSamplesA = new float[12], _deskSamplesB = new float[12];
        private int _deskSampleCount, _deskStoryRevision;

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
            _deskCapPriority = _deskCapGoal = _deskStripGoal = _deskStoryMajor = _deskStoryNew = _deskStoryGoal = false;
        }

        private void ClearInfoCaption()
        {
            if (_deskCapGoal) _deskCapUntil = default;
            if (_deskStripGoal) _deskStripUntil = default;
            if (_deskStoryGoal) _deskStoryUntil = default;
            _deskNextPaint = default;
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

        // Called only on the FM thread, after the existing release/VAR gate.
        // Do not retain JsonElements beyond the lifetime of the parsed delivery.
        private void BindInfoPush(JsonElement root, DateTime now)
        {
            if (!LiveMatch.CardNow.HasValue || !root.TryGetProperty("items", out var items) ||
                items.ValueKind != JsonValueKind.Array) return;
            if (_deskSerial != OverlayMatchSerial) ResetDeskSession();
            bool cap = false, note = false;
            foreach (var item in items.EnumerateArray())
            {
                if (item.ValueKind != JsonValueKind.Object) continue;
                switch (JsonStr(item, "id"))
                {
                    case "cap" when _capOn:
                        if (AdmitInfoItem(item, now)) cap |= AcceptDeskCaption(item, now);
                        break;
                    case "note" when _infoOn:
                        if (AdmitInfoItem(item, now)) note |= AcceptDeskStory(item, now);
                        break;
                    case "strip" when _infoOn:
                        string text = DeskString(item, "sub");
                        string key = JsonStr(item, "key") ?? text;
                        if (text == "" || key == _deskStripKey || !AdmitInfoItem(item, now)) break;
                        _deskStripKey = key;
                        _deskStripText = text;
                        _deskStripGoal = DeskFlag(item, "goalPin");
                        _deskStripUntil = now.AddSeconds(DeskLife(item, 6));
                        break;
                }
            }
            // A notification-only delivery must not interrupt an urgent line.
            if (!cap && (!_deskCapPriority || now >= _deskCapUntil))
            {
                _deskCapUntil = default;
                _deskCapKey = null;
            }
            if (!note) { _deskStoryUntil = default; _deskStoryId = null; }
            _deskNextPaint = default;
            if (_desk != null) _desk.DataChanged = true;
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
            _deskCapHighlight = priority && InFmExtraOn("capurgent") && InFmCfg.GetStr("cap", "urgent", "off") == "on";
            _deskCapGoal = DeskFlag(item, "goalPin");
            _deskCapPhoto = JsonStr(item, "img") == "face:assistant";
            _deskCapTitle = DeskString(item, "title");
            if (_deskCapTitle == "") _deskCapTitle = "비서";
            string next = DeskString(item, "nx");
            _deskCapText = next.Length > 0 && !text.Contains(next, StringComparison.Ordinal) ? text + " · " + next : text;
            return true;
        }

        private bool AcceptDeskStory(JsonElement item, DateTime now)
        {
            if (!item.TryGetProperty("lines", out var lines) || lines.ValueKind != JsonValueKind.Array ||
                lines.GetArrayLength() == 0 || lines[0].ValueKind != JsonValueKind.Object) return false;
            string lead = DeskString(lines[0], "t");
            if (lead.Length == 0) return false;
            string title = DeskString(item, "title"), detail = lines.GetArrayLength() > 1 && lines[1].ValueKind == JsonValueKind.Object
                ? DeskString(lines[1], "t") : "";
            string context = DeskString(item, "sub");
            if (context.Length > 0 && !char.IsDigit(context[0]) && !title.Contains(context, StringComparison.Ordinal))
                title += " · " + context;
            string image = JsonStr(item, "img");
            if (image == null || !image.StartsWith("face:", StringComparison.Ordinal)) image = "none";
            string token = JsonStr(item, "noteEvent");
            string key = token ?? title + "|" + lead;
            bool fresh = key != _deskStoryId;
            if (fresh || token == null) _deskStoryUntil = now.AddSeconds(DeskLife(item, 12));
            if (!fresh && _deskLead == lead && _deskDetail == detail && _deskStoryTitle == title &&
                _deskStoryImage == image) return true;
            _deskStoryImage = image;
            _deskStoryId = key;
            _deskStoryGoal = DeskFlag(item, "noteGoal") || DeskFlag(item, "goalPin");
            _deskStoryMajor = _deskStoryGoal || DeskFlag(item, "major") || !string.IsNullOrEmpty(token) ||
                title.StartsWith("경고", StringComparison.Ordinal) || title.StartsWith("교체", StringComparison.Ordinal);
            _deskStoryNew |= fresh;
            _deskStoryTitle = title;
            _deskLead = lead;
            _deskDetail = detail;
            _deskStoryRevision++;
            _deskSampleCount = 0;
            _deskStoryPair = false;
            _deskLegend = "";
            if (!item.TryGetProperty("gfx", out var g) || g.ValueKind != JsonValueKind.Object) return true;
            switch (JsonStr(g, "k"))
            {
                case "line":
                    int n = ReadDeskSeries(g, "a", _deskSamplesA);
                    if (n >= 2 && ReadDeskSeries(g, "b", _deskSamplesB) == n)
                    {
                        _deskSampleCount = n;
                        _deskStoryPair = true;
                        _deskLegend = DeskString(g, "al") + "   " + DeskString(item, "big") + "   " + DeskString(g, "bl");
                    }
                    break;
                case "form":
                    _deskSampleCount = ReadDeskSeries(g, "v", _deskSamplesA);
                    Array.Clear(_deskSamplesB, 0, _deskSamplesB.Length);
                    _deskLegend = "최근 " + _deskSampleCount + "경기 평점";
                    break;
                case "bars":
                    if (!g.TryGetProperty("rows", out var rows) || rows.ValueKind != JsonValueKind.Array) break;
                    foreach (var r in rows.EnumerateArray())
                    {
                        if (_deskSampleCount >= 3 || r.ValueKind != JsonValueKind.Object ||
                            !r.TryGetProperty("n", out var count) || count.ValueKind != JsonValueKind.Number ||
                            !count.TryGetInt32(out int v) || v < 0) continue;
                        if (_deskSampleCount > 0) _deskLegend += "   ·   ";
                        _deskLegend += DeskString(r, "l") + " " + v;
                        _deskSamplesA[_deskSampleCount] = v;
                        _deskSamplesB[_deskSampleCount++] = 0;
                    }
                    break;
            }
            return true;
        }

        private static int ReadDeskSeries(JsonElement g, string name, float[] dest)
        {
            if (!g.TryGetProperty(name, out var values) || values.ValueKind != JsonValueKind.Array) return 0;
            int n = 0;
            foreach (var v in values.EnumerateArray())
            {
                if (n >= dest.Length || v.ValueKind != JsonValueKind.Number || !v.TryGetSingle(out float f) ||
                    !float.IsFinite(f) || f < 0) return 0;
                dest[n++] = f;
            }
            return n;
        }

        private void PaintDeskStory(InfoView d)
        {
            // The shared push decoder is single-flight. Only retry on a completed
            // decode and never start independent image work for an invisible tab.
            if (d.StoryRevision == _deskStoryRevision)
            {
                if (d.PortraitRetries > 0 && _ipFaceTask == null)
                {
                    d.PortraitRetries--;
                    d.Player.ImgCache = null;
                    BindPushImage(d.Player, _deskStoryImage);
                    if (_ipFaceTask == null) d.PortraitRetries = 0;
                }
                return;
            }
            d.StoryRevision = _deskStoryRevision;
            BindPushImage(d.Player, _deskStoryImage);
            d.PortraitRetries = _deskStoryImage != "none" && _ipFaceTask != null ? 2 : 0;
            d.NoteTitle.Set(_deskStoryTitle);
            d.Lead.Set(_deskLead);
            d.Detail.Set(_deskDetail);
            DeskShow(d.Detail.Box, !string.IsNullOrEmpty(_deskDetail));
            DeskShow(d.Plot, _deskSampleCount > 0);
            DeskShow(d.Legend.Box, _deskSampleCount > 0);
            if (_deskSampleCount == 0) return;
            d.Legend.Set(_deskLegend);
            float top = .01f;
            for (int i = 0; i < _deskSampleCount; i++) top = Math.Max(top, Math.Max(_deskSamplesA[i], _deskSamplesB[i]));
            for (int i = 0; i < d.Sample.Length; i++)
            {
                DeskShow(d.Sample[i], i < _deskSampleCount);
                if (i >= _deskSampleCount) continue;
                // The push payload orders paired series by us/them, not home/away.
                d.A[i].style.backgroundColor = _deskStoryPair && d.ClubsReady ? (d.MineHome ? d.HomeBar : d.AwayBar) : d.Look.Accent;
                d.B[i].style.backgroundColor = d.ClubsReady ? (d.MineHome ? d.AwayBar : d.HomeBar) : d.Look.Assist;
                d.A[i].style.height = 32 * d.Unit * (_deskSamplesA[i] / top);
                d.B[i].style.height = 32 * d.Unit * (_deskSamplesB[i] / top);
            }
        }

        // cap-one-v1 (jacob 12-22 "비주얼적으로 별로" → picked A 한 줄 자막): photo with an accent ring,
        // a small "비서 · 52′" kicker over one big line, accent bar on the left. Alone the window drops its
        // header row (drag + –/× stay on hover over the whole caption) and is only as wide as the line.
        private const float CapPadAlone = 88f, CapPadStrip = 74f, CapMaxAlone = 470f, CapMinAlone = 230f;

        private IEnumerable<(string Piece, string Op)> DeskCaptionSteps(InfoView d)
        {
            float u = d.Unit;
            d.Band = DeskBox(_infoCard, 0, true);
            d.Band.style.minHeight = 48 * u;
            d.Band.style.paddingLeft = 10 * u;
            d.Band.style.paddingRight = 16 * u;
            d.Band.style.paddingTop = d.Band.style.paddingBottom = 7 * u;
            d.Band.style.borderLeftWidth = 4 * u;
            d.Band.style.borderLeftColor = d.CapLook.Accent;
            d.Band.style.backgroundColor = d.CapLook.Cell;
            d.Face = DeskBox(d.Band, 32 * u);
            d.Face.style.width = 32 * u;
            d.Face.style.overflow = _hidden;
            d.Face.style.justifyContent = Justify.Center;
            d.Face.style.backgroundColor = d.CapLook.Bg;
            d.Face.style.marginRight = 11 * u;
            CapRing(d.Face, d.CapLook.Accent, 2 * u);
            Round(d.Face, 16 * u);
            d.Initial = DeskText(d.Face, 16, d.CapLook.Accent);
            yield return ("info", "Assistant");
            var words = DeskBox(d.Band);
            DeskGrow(words);
            words.style.justifyContent = Justify.Center;
            d.Badge = DeskText(words, 12.5f, d.CapLook.Accent, true, TextAnchor.MiddleLeft);
            d.Message = DeskText(words, 15, d.CapLook.Text, true, TextAnchor.UpperLeft, true);
            yield return ("info", "AssistantText");
        }

        private static void CapRing(VisualElement e, Color c, float w)
        {
            var s = e.style;
            s.borderTopWidth = s.borderBottomWidth = s.borderLeftWidth = s.borderRightWidth = w;
            s.borderTopColor = s.borderBottomColor = s.borderLeftColor = s.borderRightColor = c;
        }

        // Called on every state change of the window; alone = caption is the only thing shown.
        private void ApplyDeskCaptionMode(InfoView d, bool alone)
        {
            float u = d.Unit;
            d.CapAlone = alone;
            d.FullCaption = null;
            var h = d.Header.style;
            if (alone)
            {
                h.position = Position.Absolute;
                h.left = h.right = h.top = 0;
                h.height = new StyleLength(Length.Percent(100));
                h.backgroundColor = Color.clear;
                d.Header.BringToFront();   // transparent and on top: drag + hover –/× over the whole caption
            }
            else
            {
                h.position = Position.Relative;
                h.left = h.right = h.top = new StyleLength(StyleKeyword.Auto);
                h.height = 32 * u;
                h.backgroundColor = d.Look.Head;
                _infoCard.style.width = d.Width;
                d.Header.SendToBack();
            }
            DeskShow(d.Clock.Box, !alone && !string.IsNullOrEmpty(_deskMinute));
            d.Heading = null;
            float face = (alone ? 40 : 32) * u;
            d.Face.style.width = d.Face.style.height = face;
            Round(d.Face, face / 2);
            d.Band.style.minHeight = (alone ? 58 : 48) * u;
            d.Message.Box.style.fontSize = Mathf.Max(12.5f / PpPanelScale(), (alone ? 16.5f : 15f) * u);
            d.Badge.Box.style.fontSize = Mathf.Max(12.5f / PpPanelScale(), (alone ? 13f : 12.5f) * u);
        }

        private void PaintDeskCaption(InfoView d, DateTime now)
        {
            var portrait = _deskCapPhoto ? _ipAsstTex : null;
            if (!ReferenceEquals(d.Portrait, portrait))
            {
                d.Portrait = portrait;
                if (portrait != null) SetFacePicture(d.Face, portrait);
                else SetPicture(d.Face, null);
            }
            d.Initial.Set(portrait != null ? "" : StringInfo.GetNextTextElement(_deskCapTitle));
            if (d.Urgent != _deskCapHighlight)
            {
                d.Urgent = _deskCapHighlight;
                var edge = _deskCapHighlight ? d.CapLook.CancelEdge : d.CapLook.Accent;
                d.Band.style.borderLeftColor = edge;
                CapRing(d.Face, edge, 2 * d.Unit);
                d.Badge.Tint(EnsureContrast(edge, d.CapLook.Cell, 3f, d.CapLook.Light));
            }
            string who = _deskCapHighlight ? "긴급" : _deskCapTitle;
            d.Badge.Set(d.CapAlone && !string.IsNullOrEmpty(_deskMinute) ? who + " · " + _deskMinute : who);
            if (_deskCapText != d.FullCaption)
            {
                d.FullCaption = _deskCapText;
                float u = d.Unit, size = d.CapAlone ? 16.5f : 15f, pad = d.CapAlone ? CapPadAlone : CapPadStrip;
                float width = d.Width;
                if (d.CapAlone)
                {
                    // Fit the window to one line when it can; else use the widest size and two lines.
                    float max = Mathf.Max(d.Width, CapMaxAlone * u);
                    float need = (pad + CaptionEm(_deskCapText) * 1.06f * size) * u;
                    width = Mathf.Clamp(need, CapMinAlone * u, max);
                    _infoCard.style.width = width;
                }
                d.Lines = SplitDeskCaption(_deskCapText, (width / u - pad) / size);
            }
            // Keep a two-line footprint. Longer messages advance in place and
            // never push the strip into the next window or shrink the type.
            double duration = Math.Max(.1, (_deskCapUntil - _deskCapAt).TotalSeconds);
            int index = Math.Clamp((int)((now - _deskCapAt).TotalSeconds / duration * d.Lines.Length), 0, d.Lines.Length - 1);
            d.Message.Set(d.Lines[index]);
        }

        private static float CaptionEm(string raw)
        {
            float width = 0;
            foreach (char ch in raw ?? "")
                width += ch >= 128 ? 1.02f : ch == ' ' ? .36f : ch is 'M' or 'W' ? 1f : .7f;
            return width;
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
                    float add = ch >= 128 ? 1.02f : ch == ' ' ? .36f : ch is 'M' or 'W' ? 1f : .7f;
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
