using System;
using System.Text.Json;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private string _boardPageKey, _boardResumeKey;
        private int _boardIndex;
        private bool _boardPinAsked;

        private void ResetBoardDeck()
        {
            _boardMatch = _boardPageKey = _boardResumeKey = null;
            _boardLead = _boardLeadDone = null;
            _boardCount = _boardIndex = 0;
            _boardPinAsked = _deskPinned = false; _boardDot = -1; _boardHold = default;
            _boardStats = _boardFlash = _boardNote = _boardFlow = _boardHeld = null;
            _deskStoryUntil = _deskStripUntil = default;
            _deskStoryId = _deskStripKey = null;
            _deskStoryNew = _deskStripGoal = _deskStoryGoal = false;
            _infoPageAt = default;
        }

        // Called after the existing replay/VAR gate. Every snapshot is authoritative,
        // except the explicit unchanged-deck marker on a notification-only delivery.
        private void BindInfoPush(JsonElement root, DateTime now)
        {
            if (_deskSerial != OverlayMatchSerial) ResetDeskSession();
            if (!root.TryGetProperty("items", out var items) || items.ValueKind != JsonValueKind.Array) return;
            bool cap = false, note = false;
            bool keep = _boardOn && _boardMatch != null && DeskFlag(root, "boardSame");
            foreach (var item in items.EnumerateArray())
            {
                if (item.ValueKind != JsonValueKind.Object) continue;
                switch (JsonStr(item, "id"))
                {
                    case "board" when _boardOn:
                        keep = ReadBoardDeck(item);
                        break;
                    case "cap" when FmCaptionOn:
                        if (AdmitInfoItem(item, now)) cap |= AcceptDeskCaption(item, now);
                        break;
                    case "note" when _boardOn:
                        if (AdmitInfoItem(item, now)) note |= AcceptDeskStory(item, now);
                        break;
                    case "strip" when _boardOn:
                        string text = DeskString(item, "sub");
                        string key = JsonStr(item, "key") ?? text;
                        if (key == _deskStripKey && _deskQuiet && _boardFlash?.Kind == "strip" && item.TryGetProperty("line", out var told) && told.GetRawText() is { } raw && raw != _flashTold)
                        {   // the scorer's name comes a moment after the goal: the same line, its words only
                            _flashTold = raw; _boardFlash.LineOf = FlashLine(item); _boardFlash.Line = null;
                        }
                        if (text == "" || key == _deskStripKey || !AdmitInfoItem(item, now)) break;
                        _deskStripKey = key; _flashTold = item.TryGetProperty("line", out var first) ? first.GetRawText() : null;
                        _deskStripGoal = DeskFlag(item, "goalPin");
                        _deskStripUntil = now.AddSeconds(DeskLife(item, 6));
                        _boardFlash = new BoardModel { Kind = "strip", Key = "strip", Tag = _deskStripGoal ? "골" : "경기 속보",
                            Main = text, Top = "", Sub = "", Image = "none", Revision = ++_boardRevision, LineOf = FlashLine(item) };
                        break;
                }
            }
            if (!keep)
            {
                if (_boardCount > 0) _infoNextData = default;
                _boardCount = 0;
                _boardMatch = null;
                _infoHasTable = false;
            }
            if (!cap && (!_deskCapPriority || now >= _deskCapUntil) && now >= CapFree(false))
            {
                _deskCapUntil = default;
                _deskCapKey = null;
            }
            if (!note && !(_deskHold && _deskStoryUntil > now))   // pause-keep-v1
            {
                _deskStoryUntil = default;
                _deskStoryId = null;
                _deskStoryNew = false;
            }
            _deskNextPaint = default;
        }

        // dot-back-v1 (jacob PC 12-23 '비서랑 정보 저거 동그란거 전에꺼 누르면 다시 돌아가게'): a press on a dot brings that card, or that page of the 비서's line, back for
        // eight seconds; then the turn goes on from there. The band under the pointer already takes the press (it is the handle), so nothing new covers FM.
        private const double DotHold = 8;
        private int _boardDot = -1;
        private DateTime _boardHold;

        private void TapBoard()
        {
            if (TapVoice()) return;   // the 비서 under the board
            var a = _artBoard;
            if (a?.On == true && a.Card is { } card && a.Art.DotX(card, ArtTone(_desk.BoardLook), _deskMinute) is >= 0f and float x)
            {
                int dot = DotUnder(a.Root.Box, BoardArt.Width, x + 2.5f, card.Turns);
                if (dot >= 0) { _boardDot = dot; _deskNextPaint = default; return; }
            }
            AskBoardPin();
        }

        // The nearest dot; -1 = the press was elsewhere. The row counts as hit well above, below and beside the dots.
        private int DotUnder(VisualElement box, float wide, float first, int dots, float high = 30f)
        {
            var r = box.worldBound; if (dots < 2 || r.width < 1f) return -1;
            float k = wide / r.width, x = (_hoverX - r.xMin) * k, y = (_hoverY - r.yMin) * k, reach = BoardArt.DotStep * .75f;
            if (y < 0f || y > high || x < first - reach || x > first + BoardArt.DotStep * (dots - 1) + reach + 7f) return -1;
            return Mathf.Clamp(Mathf.RoundToInt((x - first) / BoardArt.DotStep), 0, dots - 1);
        }

        private void AskBoardPin()
        {
            if (!_boardOn || _desk?.Strip.HasPage != true) return;
            _boardPinAsked = true;
            _deskNextPaint = default;
        }

        private void InfoButtonsTick(DateTime now)
        {
            int dot = _boardDot; _boardDot = -1;
            if (dot >= 0 && dot < _boardCount && !_deskQuiet && !(_deskStripEnabled && _deskStripUntil > now) && BoardPage(dot, now) is { } back)
            {
                _boardIndex = dot; _boardPageKey = back.Key; _boardResumeKey = null;
                _infoPageAt = now; _boardHold = now.AddSeconds(DotHold); _deskPinned = false;
            }
            if (!_boardPinAsked) return;
            _boardPinAsked = false;
            if (_deskQuiet || _boardPageKey == null || _mvBoard.Folded ||
                (_deskStripEnabled && _deskStripUntil > now)) return;
            _deskPinned = !_deskPinned;
            _infoPageAt = now;
        }

        // A held deck can predate the scoring play. Only read the released score, never the next replay.
        private bool OldStartingPage(string key) => (key == "xi" || key?.StartsWith("xi/", StringComparison.Ordinal) == true)
            && (int.TryParse(_deskHs, out int h) && h > 0 || int.TryParse(_deskAs, out int a) && a > 0);

        private BoardModel BoardPage(int i, DateTime now)
        {
            if (i == _boardCount) return now < _deskStoryUntil ? _boardNote : null;
            if (i > _boardCount) return _boardCount > 0 ? null : i == _boardCount + 2 ? _boardFlow : _infoHasStats ? _boardStats : null;
            var page = _boardCards[i];
            if (OldStartingPage(page.Key)) return null;
            return page.Kind == "rank" && (!_boardTable || !_infoHasTable) ? null : page;
        }

        private BoardModel StepInFmInfoRotation(DateTime now)
        {
            InfoButtonsTick(now);
            if (!_boardOn || InFmStatsHeld) return null;
            if (_deskBreak && !_deskHalf) return null;   // only the 비서 speaks: no card of the running match in a break
            // The 6-second incident interrupts the current view without stealing its pin.
            if (_deskStripEnabled && _deskStripUntil > now && !(_deskStripGoal && GoalPlateUp)) return _boardFlash;   // the plate itself says it
            // ov-order-v1 (12-28 "어지럽지않게"): GOAL, the scorer card and a new page of the 정보판 all moved within one second. The page of the goal turns when the plate is gone.
            bool plate = _deskStoryNew && _deskStoryGoal && _deskStoryUntil > now && GoalPlateUp;
            if (plate && _deskStoryUntil < now.AddSeconds(8)) _deskStoryUntil = now.AddSeconds(8);
            int count = _boardCount + 3;   // the page's cards, the note, and without a page the two the plugin makes itself
            if (_deskQuiet)
            {
                _deskPinned = false;
                if (!plate && _deskStoryUntil > now && _boardNote?.Major == true) return _boardNote;
                for (int i = 0; i < _boardCount; i++) if (BoardPage(i, now)?.Major == true) return _boardCards[i];
                return null;
            }
            // A model may arrive with a different ordering. Preserve the selected
            // kind (or explicit key), never an old array index or a withdrawn note.
            BoardModel current = null;
            for (int i = 0; i < count; i++)
            {
                var page = BoardPage(i, now);
                if (page == null || page.Key != _boardPageKey) continue;
                _boardIndex = i;
                current = page;
                break;
            }
            if (current == null) _deskPinned = false;
            if (_deskPinned) return current;
            if (plate && current != null) return current;
            if (_deskHold && current != null) return current;   // pause-keep-v1: no turn while the user has stopped FM; a dot still works
            if (current != null && now < _boardHold && !(_deskStoryNew && _deskStoryUntil > now && _boardNote?.Major == true)) return current;
            if (current != null && !Calm(now, CalmBoard) && BoardMayWait(now) && !(_deskStoryNew && _deskStoryUntil > now && _boardNote?.Major == true)) return current;   // calm-v1
            // board-cast-v1 (jacob 12-22 picked 상황 연출): when the 비서 speaks about a number, the card
            // that shows it takes the next turn. A pin, a quiet board and the 6-second incident still win.
            if (_boardLead != null && _boardLead != _boardLeadDone)
            {
                _boardLeadDone = _boardLead;
                int bar = _boardLead.IndexOf('|');
                string wanted = bar > 0 ? _boardLead.Substring(0, bar) : _boardLead;
                for (int i = 0; i < _boardCount; i++)
                {
                    var led = BoardPage(i, now);
                    if (led == null || led.Key != wanted) continue;
                    _boardIndex = i;
                    _boardPageKey = led.Key;
                    _infoPageAt = now;
                    return led;
                }
            }
            // The web producer selects one story at a time. Give an ordinary note
            // the next turn before it expires, then continue the previous sequence.
            bool due = current == null || (now - _infoPageAt).TotalSeconds - PageHeld >= _deskPeriod && !(VoiceTurning(now) && BoardMayWait(now));
            if (_deskStoryNew && _deskStoryUntil > now &&
                (_boardNote.Major || due || (_deskStoryUntil - now).TotalSeconds <= 4))
            {
                _deskStoryNew = false;
                if (current != null && current != _boardNote) _boardResumeKey = current.Key;
                _boardIndex = _boardCount;
                _boardPageKey = _boardNote.Key;
                _infoPageAt = now;
                return _boardNote;
            }
            if (!due) return current;
            int start = current == null ? 0 : _boardIndex + 1;
            if (_boardPageKey == "note" && _boardResumeKey != null)
            {
                for (int i = 0; i < _boardCount; i++)
                    if (_boardCards[i].Key == _boardResumeKey) { start = i + 1; break; }
                _boardResumeKey = null;
            }
            for (int step = 0; step < count; step++)
            {
                int i = (start + step) % count;
                var page = BoardPage(i, now);
                if (page == null || (page == _boardNote && _boardCount > 0 && !_deskStoryNew)) continue;
                _boardIndex = i;
                _boardPageKey = page.Key;
                _infoPageAt = now;
                return page;
            }
            _boardPageKey = null;
            return null;
        }
    }
}
