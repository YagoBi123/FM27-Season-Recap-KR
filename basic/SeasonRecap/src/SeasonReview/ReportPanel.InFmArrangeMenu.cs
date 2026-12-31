using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // One set of controls for the open session. Reuse its rows and visible tray
    // slots even when there are dozens of hidden graphics. No textures to cache.
    internal sealed partial class ReportPanel
    {
        private sealed class ArTrack
        {
            internal VisualElement Box, Fill, Thumb;
            internal Label Name, Value;
            internal int Min, Max, At;
        }

        private sealed class ArTile
        {
            internal VisualElement Box, Picture;
            internal Label Name, Score;
            internal VisualElement[] Bars;
        }

        private VisualElement _arMenu, _arRule, _arJoin, _arToggle, _arDot, _arFeet, _arCastNav, _arMark;
        private VisualElement _arTrayItems, _arActions, _arPrev, _arNext;
        private Label _arKindName, _arUndoButton, _arWarning;
        private ArTrack[] _arTracks;
        private ArTile[] _arTiles;
        private Label[][] _arOptions;
        private Label[] _arCaptions;
        private List<(string Id, string Name)> _arOff;
        private int _arOffset, _arSlots;
        private float _arTrayWidth, _arTrayHeight, _arMenuHeight;
        private const int ArGold = 0xFFBD45, ArDark = 0x17130A, ArPaper = 0x15191F, ArKey = 0x28303A, ArWhite = 0xF6F8FB;

        private VisualElement ArPanel(VisualElement parent, float w, float h)
        {
            var p = QuickBox(parent, _arU, 0, 0, w, h);
            p.pickingMode = PickingMode.Position;
            p.style.backgroundColor = new StyleColor(P4Rgb(ArPaper));
            Round(p, 10 * _arU); P4Border(p, _arU, P4Rgb(0x485260));
            return p;
        }

        private Label ArButton(VisualElement parent, float x, float y, float w, float h, string text, Action act, bool main = false, float font = 14)
        {
            var b = QuickLabel(parent, _arU, x, y, w, h, text, font, P4Rgb(ArWhite), true);
            ArColour(b, main); Round(b, 6 * _arU); b.pickingMode = PickingMode.Position;
            ArrangePress(b, act);
            return b;
        }

        private static void ArColour(Label b, bool on)
        {
            b.style.backgroundColor = new StyleColor(P4Rgb(on ? ArGold : ArKey));
            b.style.color = new StyleColor(P4Rgb(on ? ArDark : ArWhite));
        }

        private void MakeArrangeBar(float sw, float sh)
        {
            float u = _arU;
            _arOff = new();
            _arLap = QuickLabel(_arRoot, u, 0, 0, 96, 30, "", 13, QuickInk, true);
            _arLap.style.backgroundColor = new StyleColor(Color.white); Round(_arLap, 15 * u); _arLap.pickingMode = PickingMode.Position; _arLapLook = 0; P4Show(_arLap, false);
            ArrangePress(_arLap, NextLap);
            _arMark = QuickBox(_arRoot, u, 0, 0, 0, 0);
            P4Border(_arMark, 3 * u, P4Rgb(ArGold)); Round(_arMark, 6 * u); P4Show(_arMark, false);
            _arMenu = ArPanel(_arRoot, ArrangeLayout.Width, 258);
            _arName = QuickLabel(_arMenu, u, 14, 9, 286, 31, "", 18, P4Rgb(ArWhite));
            _arRule = QuickBox(_arMenu, u, 14, 124, 290, 1);
            _arRule.style.backgroundColor = new StyleColor(P4Rgb(0x39424E));
            _arTracks = new ArTrack[3];
            for (int i = 0; i < 3; i++)
            {
                int row = i;
                var t = _arTracks[i] = new ArTrack();
                t.Box = QuickBox(_arMenu, u, 14, i == 2 ? 132 : 45 + 38 * i, 290, 38);
                t.Name = QuickLabel(t.Box, u, 0, 0, 94, 38, i == 0 ? "크기" : i == 1 ? "투명도" : "", 14, P4Rgb(0xCDD5DE));
                t.Value = QuickLabel(t.Box, u, 240, 0, 52, 38, "", 14, P4Rgb(ArWhite), true);
                var rail = QuickBox(t.Box, u, 96, 16, 140, 6);
                Round(rail, 3 * u); rail.style.backgroundColor = new StyleColor(P4Rgb(0x536070));
                t.Fill = QuickBox(rail, u, 0, 0, 1, 6); Round(t.Fill, 3 * u); t.Fill.style.backgroundColor = new StyleColor(P4Rgb(ArGold));
                t.Thumb = QuickBox(t.Box, u, 87, 10, 18, 18); Round(t.Thumb, 9 * u); t.Thumb.style.backgroundColor = new StyleColor(Color.white);
                var hit = QuickBox(t.Box, u, 86, 0, 160, 38); hit.pickingMode = PickingMode.Position;
                ArrangePress(hit, () => StartTrack(row));
            }
            _arJoin = QuickBox(_arMenu, u, 14, 170, 290, 38);
            QuickLabel(_arJoin, u, 0, 0, 210, 38, "비서 말 같이 보기", 14, P4Rgb(0xCDD5DE));
            _arToggle = QuickBox(_arJoin, u, 248, 7, 42, 24); Round(_arToggle, 12 * u);
            _arDot = QuickBox(_arToggle, u, 3, 3, 18, 18); Round(_arDot, 9 * u);
            _arJoin.pickingMode = PickingMode.Position; ArrangePress(_arJoin, ToggleJoined);
            _arCaptions = new Label[2]; _arOptions = new Label[2][];
            for (int i = 0; i < 2; i++)
            {
                _arCaptions[i] = QuickLabel(_arMenu, u, 14, 132 + 38 * i, 88, 38, "", 14, P4Rgb(0xCDD5DE));
                _arOptions[i] = new Label[3];
                for (int j = 0; j < 3; j++)
                {
                    int row = i, n = j;
                    _arOptions[i][j] = ArButton(_arMenu, 104 + 68 * j, 135 + 38 * i, 64, 32, "", () => PickOption(row, n), font: 13);
                }
            }
            _arCastNav = QuickBox(_arMenu, u, 14, 210, 290, 32);
            ArButton(_arCastNav, 0, 0, 34, 30, "‹", () => StepKind(-1), font: 18);
            _arKindName = QuickLabel(_arCastNav, u, 36, 0, 218, 30, "", 13, P4Rgb(ArGold), true);
            ArButton(_arCastNav, 256, 0, 34, 30, "›", () => StepKind(1), font: 18);
            _arFeet = QuickBox(_arMenu, u, 14, 212, 290, 34);
            ArButton(_arFeet, 0, 0, 141, 34, "처음대로", ResetOne);
            ArButton(_arFeet, 149, 0, 141, 34, "그만 보기", HideOne);
            P4Show(_arMenu, false);

            _arBar = ArPanel(_arRoot, 0, ArrangeLayout.Tray);
            _arTrayItems = QuickBox(_arBar, u, 0, 0, 0, ArrangeLayout.Tray);
            QuickLabel(_arTrayItems, u, 16, 20, 110, 26, "꺼 둔 것", 16, QuickText);
            QuickLabel(_arTrayItems, u, 16, 45, 112, 23, "누르면 켜져요", 13, P4Rgb(0xCDD5DE));
            _arPrev = ArButton(_arTrayItems, 126, 20, 32, 50, "‹", () => ScrollTray(-1), font: 20);
            _arNext = ArButton(_arTrayItems, 0, 20, 32, 50, "›", () => ScrollTray(1), font: 20);
            _arSlots = Math.Clamp((int)((sw / u - 516) / 154), 1, 8);
            _arTiles = new ArTile[_arSlots];
            _arActions = QuickBox(_arBar, u, 0, 0, 282, 38);
            var details = ArButton(_arActions, 0, 0, 96, 38, "자세한 설정", ArrangeDetails, font: 13);
            details.style.backgroundColor = new StyleColor(P4Rgb(ArPaper)); details.style.color = new StyleColor(P4Rgb(0xCDD5DE));
            _arUndoButton = ArButton(_arActions, 100, 0, 86, 38, "되돌리기", UndoArrange);
            ArButton(_arActions, 194, 0, 88, 38, "다 됐어요", () => _arEnd = "done", true);
            _arWarning = QuickLabel(_arRoot, u, 0, 0, 450, 32, "", 13, QuickText, true);
            _arWarning.style.backgroundColor = new StyleColor(P4Rgb(ArPaper)); P4Show(_arWarning, false);
            _arWarning.style.left = (sw - 450 * u) * .5f;
            _arWarning.style.top = sh - 142 * u;
        }

        private void ShowTrack(int index, int at, int min, int max)
        {
            var t = _arTracks[index];
            t.Min = min; t.Max = max; t.At = at;
            float x = 140 * Mathf.Clamp01((at - min) / (float)Math.Max(1, max - min));
            t.Fill.style.width = x * _arU; t.Thumb.style.left = (87 + x) * _arU;
            t.Value.text = at + (index == 2 ? "초" : "%");
        }

        private void Options(int row, string name, int value, string a = null, string b = null, string c = null)
        {
            var caption = _arCaptions[row]; P4Show(caption, name != null);
            if (name != null) caption.text = name;
            for (int i = 0; i < 3; i++)
            {
                var button = _arOptions[row][i]; string word = i == 0 ? a : i == 1 ? b : c;
                P4Show(button, word != null);
                if (word == null) continue;
                int w = c == null ? 98 : 64;
                button.style.left = (104 + (w + 4) * i) * _arU; button.style.width = w * _arU;
                button.text = word; ArColour(button, i == value);
            }
        }

        private void RenderMenu(string id, string title, int zoom, int least, int most, int see, int seconds, int choice, int amount, bool ready)
        {
            bool board = id == "board", cast = id == "cast", goal = id == "goal", time = board || goal || id is "cap" or "scorer";
            _arMenuHeight = ArrangeLayout.Height(id);
            _arName.text = cast ? "장면 그래픽" : title;
            _arMenu.style.height = _arMenuHeight * _arU;
            _arFeet.style.top = (_arMenuHeight - 46) * _arU;
            ShowTrack(0, zoom, least, most); ShowTrack(1, see, 40, 100);
            P4Show(_arRule, time || cast); P4Show(_arTracks[2].Box, time);
            if (time)
            {
                _arTracks[2].Name.text = board ? "넘기는 시간" : "떠 있는 시간";
                ShowTrack(2, seconds, board ? 4 : goal ? 3 : 5, goal ? 20 : 30);
            }
            P4Show(_arJoin, board);
            if (board)
            {
                _arToggle.style.backgroundColor = new StyleColor(P4Rgb(choice == 1 ? ArGold : 0x526071));
                _arDot.style.left = (choice == 1 ? 21 : 3) * _arU;
                _arDot.style.backgroundColor = new StyleColor(P4Rgb(choice == 1 ? ArDark : ArWhite));
            }
            P4Show(_arCastNav, cast);
            if (cast)
            {
                _arKindName.text = title;
                Options(0, "한 경기에", amount, "적게", "보통", "많이");
                Options(1, "이 그림", choice, "그대로", "덜 보기", "끄기");
            }
            else
            {
                Options(0, null, -1);
                if (goal) Options(1, "글자", choice, "한국어", "영어");
                else if (id == "cap")
                {
                    if (ready) Options(1, "말하는 때", Math.Min(2, choice), "골만", "보통", "자주");
                    else Options(1, "말하는 때", -1, "연결 대기");
                }
                else Options(1, null, -1);
            }
            P4Show(_arMenu, true);
        }

        private ArTile MakeTile(int i)
        {
            var t = new ArTile { Bars = new VisualElement[6] };
            float u = _arU;
            t.Box = QuickBox(_arTrayItems, u, 0, 8, 148, 76); t.Box.pickingMode = PickingMode.Position;
            ArrangePress(t.Box, () => RestoreTile(i));
            t.Name = QuickLabel(t.Box, u, 0, 51, 148, 25, "", 12.5f, QuickText, true);
            t.Picture = QuickBox(t.Box, u, 3, 0, 142, 49); Round(t.Picture, 5 * u);
            t.Picture.style.backgroundColor = new StyleColor(P4Rgb(0x245F40));
            var card = QuickBox(t.Picture, u, 5, 6, 132, 37); Round(card, 4 * u);
            card.style.backgroundColor = new StyleColor(P4Rgb(0x211334));
            t.Score = QuickLabel(card, u, 0, 0, 52, 37, "", 13, QuickText, true); Round(t.Score, 4 * u);
            for (int j = 0; j < t.Bars.Length; j++)
            {
                t.Bars[j] = QuickBox(card, u, 60 + 11 * j, 10, 7, 17);
                Round(t.Bars[j], 2 * u);
            }
            return t;
        }

        private void PaintTile(ArTile tile, string id, string name)
        {
            tile.Name.text = name;
            string kind = id.StartsWith("cast:", StringComparison.Ordinal) ? id.Substring(5) : id;
            tile.Score.text = kind switch
            {
                "cap" => "비서", "scorer" => "9", "goal" => "GOAL", "info" => "57:43", "pp" => "7.8",
                "subcard" => "교체", "pktrack" => "3 : 2", "chat" => "LIVE", "mocup" => "우승", "combo" => "14",
                "chase" => "1.8m", "pen" => "PK", "board" => "1.26", "duel" => "VS", "race" => "1위", "climb" => "7→4",
                _ => name.Substring(0, Math.Min(name.Length, 3)).Trim()
            };
            bool talk = kind is "cap" or "chat" or "subcard" or "barlow" or "scorer" or "barmid";
            tile.Score.style.backgroundColor = new StyleColor(P4Rgb(talk ? 0x743293 : 0xB51E64));
            int seed = kind.Length + kind[0];
            for (int i = 0; i < 6; i++)
            {
                var b = tile.Bars[i];
                int h = talk ? 4 : kind == "combo" ? 6 + 4 * i : 6 + (i * seed + 5) % 22;
                b.style.left = (talk ? 61 + (i % 3) * 21 : 60 + i * 11) * _arU;
                b.style.width = (talk ? 19 : 7) * _arU;
                b.style.top = (talk ? 11 + i / 3 * 11 : 32 - h) * _arU;
                b.style.height = h * _arU;
                b.style.backgroundColor = new StyleColor(P4Rgb(i >= 4 ? ArGold : talk ? 0xD8DAE5 : 0xCAA8F5));
            }
        }

        private void RenderTray(float sw, float sh)
        {
            _arTrayRect = default;
            int count = _arOff.Count, shown = Math.Min(_arSlots, count);
            bool scroll = count > shown;
            _arOffset = Math.Clamp(_arOffset, 0, count - shown);
            float u = _arU, x = scroll ? 162 : 130;
            P4Show(_arTrayItems, shown > 0);
            P4Show(_arPrev, scroll); P4Show(_arNext, scroll);
            _arPrev.style.opacity = new StyleFloat(_arOffset == 0 ? .55f : 1);
            _arNext.style.opacity = new StyleFloat(_arOffset + shown >= count ? .55f : 1);
            for (int i = 0; i < _arSlots; i++)
            {
                if (i >= shown) { if (_arTiles[i] != null) P4Show(_arTiles[i].Box, false); continue; }
                var t = _arTiles[i] ??= MakeTile(i);
                var item = _arOff[_arOffset + i];
                PaintTile(t, item.Id, item.Name);
                t.Box.style.left = x * u; P4Show(t.Box, true); x += 154;
            }
            _arNext.style.left = x * u;
            float actions = shown == 0 ? 10 : x + (scroll ? 40 : 4);
            _arTrayItems.style.width = actions * u;
            _arTrayWidth = (actions + 296) * u;
            _arTrayHeight = (shown == 0 ? 58 : ArrangeLayout.Tray) * u;
            _arBar.style.width = _arTrayWidth; _arBar.style.height = _arTrayHeight;
            _arBar.style.left = (sw - _arTrayWidth) * .5f; _arBar.style.top = sh - _arTrayHeight - 12 * u;
            _arActions.style.left = actions * u; _arActions.style.top = (_arTrayHeight - 38 * u) * .5f;
        }

        private void DropArrangeBar()
        {
            _arMenu = _arRule = _arJoin = _arToggle = _arDot = _arFeet = _arCastNav = _arMark = null;
            _arTrayItems = _arActions = _arPrev = _arNext = null;
            _arKindName = _arUndoButton = _arWarning = null;
            _arOff = null; _arOptions = null; _arCaptions = null; _arTracks = null; _arTiles = null;
            _arOffset = 0;
        }
    }
}
