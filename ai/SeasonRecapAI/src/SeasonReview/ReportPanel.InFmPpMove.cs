using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// pp-move-v1 (lab, jacob 12-14 '위에 상단 클릭드래그해서 이동 가능하게' + '최소화 버튼이랑 끄는 버튼 우측 위에'): the in-FM player board's
    /// header row takes the mouse (the rest stays click-through): drag it to move the board (place kept in BepInEx\config\yagobi-infm-pp.txt),
    /// '–' folds the board to its header, '×' closes it for this match. Mouse state by the same Win32 look as the GOAL box's ×.
    /// </summary>
    internal partial class ReportPanel
    {
        [StructLayout(LayoutKind.Sequential)] private struct PpPoint { public int X, Y; }
        [DllImport("user32.dll")] private static extern bool GetCursorPos(out PpPoint p);

        private readonly List<object> _ppHover = new();
        private Il2CppSystem.Action _ppMinHandler, _ppCloseHandler;
        private bool _ppHdrHot, _ppBtnHot, _ppLmbWas, _ppDragging, _ppMinAsk, _ppCloseAsk, _ppMin, _ppPlaceLoaded;
        private string _ppClosedMatch;
        private float _ppRight = -1f, _ppTop = -1f, _ppDragRight, _ppDragTop;
        private PpPoint _ppDragFrom;
        private Button _ppMinBtn;

        private static string PpPlacePath => Path.Combine(BepInEx.Paths.ConfigPath, "yagobi-infm-pp.txt");

        /// <summary>Header buttons ('–', '×') and the header's hover; called from BuildInFmPp.</summary>
        private void AddPpHeaderControls(VisualElement header, InFmLook look)
        {
            header.pickingMode = PickingMode.Position;   // the header alone takes the mouse (drag); rows stay click-through
            Hover(header, v => _ppHdrHot = v);
            _ppMinHandler = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(new Action(() => _ppMinAsk = true));
            _ppCloseHandler = DelegateSupport.ConvertDelegate<Il2CppSystem.Action>(new Action(() => _ppCloseAsk = true));
            _ppMinBtn = PpButton(_ppMin ? "+" : "–", look, _ppMinHandler, 8f);
            header.Add(_ppMinBtn);
            header.Add(PpButton("×", look, _ppCloseHandler, 4f));
            if (!_ppPlaceLoaded) LoadPpPlace();
            ApplyPpPlace();
            ApplyPpMin();
        }

        private Button PpButton(string text, InFmLook look, Il2CppSystem.Action onClick, float left)
        {
            var b = new Button { text = text };
            b.style.fontSize = new StyleLength(15f);
            b.style.color = new StyleColor(look.Dim);
            b.style.backgroundColor = new StyleColor(look.CloseBg);
            b.style.width = new StyleLength(22f);
            b.style.height = new StyleLength(22f);
            b.style.marginLeft = new StyleLength(left);
            b.style.marginRight = b.style.marginTop = b.style.marginBottom = new StyleLength(0f);
            b.style.paddingLeft = b.style.paddingRight = b.style.paddingTop = b.style.paddingBottom = new StyleLength(0f);
            b.style.flexShrink = new StyleFloat(0f);
            b.style.borderTopWidth = b.style.borderBottomWidth = b.style.borderLeftWidth = b.style.borderRightWidth = new StyleFloat(1f);
            b.style.borderTopColor = b.style.borderBottomColor = b.style.borderLeftColor = b.style.borderRightColor = new StyleColor(look.Border);
            Try(() => b.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            Round(b, 4f);
            if (_haveFont) Try(() => b.style.unityFontDefinition = new StyleFontDefinition(_font));
            b.pickingMode = PickingMode.Position;
            // pp-btn-v2 (PC 12-14: the first '–' clicks did nothing): act on pointer down, which arrives even when FM takes the up
            var down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(new Action<PointerDownEvent>(_ => onClick.Invoke()));
            b.RegisterCallback(down, TrickleDown.TrickleDown);
            _ppHover.Add(down);
            Hover(b, v => _ppBtnHot = v);
            return b;
        }

        private void Hover(VisualElement e, Action<bool> set)
        {
            var entered = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(new Action<PointerEnterEvent>(_ => set(true)));
            var left = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(new Action<PointerLeaveEvent>(_ => set(false)));
            e.RegisterCallback(entered, TrickleDown.NoTrickleDown);
            e.RegisterCallback(left, TrickleDown.NoTrickleDown);
            _ppHover.Add(entered); _ppHover.Add(left);
        }

        /// <summary>True when the person closed the board for this match (skip drawing).</summary>
        private bool PpClosedFor(string matchKey) => _ppClosedMatch != null && _ppClosedMatch == matchKey;

        /// <summary>Every frame while the board exists: clicks on '–' / '×' and the header drag. Cheap when the mouse is elsewhere.</summary>
        private void TickPpMouse(string matchKey)
        {
            if (_ppBoard == null) { _ppHdrHot = _ppBtnHot = _ppDragging = false; return; }
            if (_ppMinAsk) { _ppMinAsk = false; _ppMin = !_ppMin; ApplyPpMin(); SavePpPlace(); }   // Fable R-1: fold kept without a drag
            if (_ppCloseAsk)
            {
                _ppCloseAsk = false; _ppClosedMatch = matchKey; SetPpVisible(false); _ppHdrHot = _ppBtnHot = _ppDragging = _ppLmbWas = false;   // Fable S-2: hidden board gets no PointerLeave
                Plugin.L.LogInfo("In-FM pp (lab): closed for this match (×).");
                return;
            }
            if (!_ppDragging && _ppVisible && Environment.TickCount - _ppFitAt > 500) { _ppFitAt = Environment.TickCount; FitPpOnScreen(); }
            if (!_ppHdrHot && !_ppDragging && !_ppLmbWas) return;
            bool lmb = IsDown(VkLButton) && GameHasFocus();
            if (lmb && !_ppLmbWas && _ppHdrHot && !_ppBtnHot && GetCursorPos(out var p))
            {
                _ppDragging = true; _ppDragFrom = p;
                _ppDragRight = _ppRight >= 0 ? _ppRight : PpRightX; _ppDragTop = _ppTop >= 0 ? _ppTop : PpTopY;
            }
            else if (lmb && _ppDragging && GetCursorPos(out var q))
            {
                float k = PpPanelScale();
                float refW = Screen.width / k, refH = Screen.height / k;
                _ppRight = Mathf.Clamp(_ppDragRight - (q.X - _ppDragFrom.X) / k, 0f, Mathf.Max(0f, refW - PpWidth));
                _ppTop = Mathf.Clamp(_ppDragTop + (q.Y - _ppDragFrom.Y) / k, 0f, Mathf.Max(0f, refH - 60f));
                ApplyPpPlace();
            }
            else if (!lmb && _ppDragging) { _ppDragging = false; SavePpPlace(); }
            _ppLmbWas = lmb;
        }

        /// <summary>Screen pixels per panel unit (ScaleWithScreenSize 1920×1080, match 0.5).</summary>
        private static float PpPanelScale()
        {
            float w = Mathf.Max(1f, Screen.width) / 1920f, h = Mathf.Max(1f, Screen.height) / 1080f;
            return Mathf.Max(0.1f, Mathf.Pow(w, 0.5f) * Mathf.Pow(h, 0.5f));
        }

        /// <summary>pp-side-v1 (PC 12-14): right offset for a card of width <paramref name="w"/> that wants <paramref name="wantRight"/>;
        /// when the shown player board covers that column the card moves to the board's left (or right when there is no room).</summary>
        private float RightBesidePp(float wantRight, float w)
        {
            if (!_ppVisible || _ppBoard == null) return wantRight;
            float pr = _ppRight >= 0 ? _ppRight : PpRightX;
            if (wantRight >= pr + PpWidth || wantRight + w <= pr) return wantRight;
            float refW = Screen.width / PpPanelScale();
            float left = pr + PpWidth + 12f;
            if (left + w <= refW) return left;
            return Mathf.Max(0f, pr - w - 12f);
        }

        private void ApplyPpPlace()
        {
            if (_ppBoard == null) return;
            // Fable S-1: a place saved on a bigger screen is pulled back inside this one (same limits as the drag)
            float k = PpPanelScale(), refW = Screen.width / k, refH = Screen.height / k;
            if (_ppRight >= 0) _ppRight = Mathf.Clamp(_ppRight, 0f, Mathf.Max(0f, refW - PpWidth));
            if (_ppTop >= 0) _ppTop = Mathf.Clamp(_ppTop, 0f, Mathf.Max(0f, refH - 60f));
            _ppBoard.style.right = new StyleLength(_ppRight >= 0 ? _ppRight : PpRightX);
            _ppBoard.style.top = new StyleLength(_ppTop >= 0 ? _ppTop : PpTopY);
        }

        // pp-fit-v1 (PC 12-14: '+' near the bottom ran the open board off the screen): keep the whole board inside, twice a second
        private int _ppFitAt;
        private void FitPpOnScreen()
        {
            if (_ppBoard == null) return;
            float h = _ppBoard.layout.height;
            if (float.IsNaN(h) || h <= 0f) return;
            float refH = Screen.height / PpPanelScale(), top = _ppTop >= 0 ? _ppTop : PpTopY;
            if (top + h <= refH) return;
            _ppTop = Mathf.Max(0f, refH - h);
            ApplyPpPlace();
        }

        private void ApplyPpMin()
        {
            if (_ppMinBtn != null) _ppMinBtn.text = _ppMin ? "+" : "–";
            for (int r = 0; r < PpMaxRows; r++)
                if (_ppRows[r] != null && _ppMin && _ppRows[r].style.display != DisplayStyle.None) _ppRows[r].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            if (_ppMoreRow != null && _ppMin && _ppMoreRow.style.display != DisplayStyle.None) _ppMoreRow.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            if (_ppColRow != null) _ppColRow.style.display = new StyleEnum<DisplayStyle>(_ppMin ? DisplayStyle.None : DisplayStyle.Flex);   // pp-cols-v1
            if (!_ppMin) _ppNextData = DateTime.MinValue;   // rows come back on the next data look
        }

        private void LoadPpPlace()
        {
            _ppPlaceLoaded = true;
            try
            {
                if (!File.Exists(PpPlacePath)) return;
                var w = File.ReadAllText(PpPlacePath).Trim().Split(' ');
                if (w.Length >= 2 && float.TryParse(w[0], NumberStyles.Float, CultureInfo.InvariantCulture, out var r) && float.TryParse(w[1], NumberStyles.Float, CultureInfo.InvariantCulture, out var t))
                { _ppRight = Mathf.Max(0f, r); _ppTop = Mathf.Max(0f, t); }
                if (w.Length >= 3) _ppMin = w[2] == "min";
            }
            catch (Exception) { }
        }

        private void SavePpPlace()
        {
            try { File.WriteAllText(PpPlacePath, (_ppRight >= 0 ? _ppRight : PpRightX).ToString("0", CultureInfo.InvariantCulture) + " " + (_ppTop >= 0 ? _ppTop : PpTopY).ToString("0", CultureInfo.InvariantCulture) + (_ppMin ? " min" : "")); }
            catch (Exception) { }
        }

        // infm-aside-v1 (PC 12-14 kit-023eae98: the board and the info window stayed over FM's in-match tactics screen and hid the
        // '부상당한 선수' dialog's 확인). While FM's tactics screen is open in a match (TacWatch, listen only) every in-FM piece is removed;
        // they are built again when it closes. Cheap: one bool per frame.
        private bool _ifAside;
        private bool InFmStepAside()
        {
            bool aside = TacWatch.On;
            if (aside == _ifAside) return aside;
            _ifAside = aside;
            if (!aside) { Plugin.L.LogInfo("In-FM (lab): FM tactics screen closed, pieces back."); return false; }
            Plugin.L.LogInfo("In-FM (lab): FM tactics screen open, pieces step aside.");
            const string why = "FM tactics screen";
            try { if (_ifObject != null) HideInFm(why); } catch (Exception) { }
            try { if (_igObject != null) HideInFmGoal(why); } catch (Exception) { }
            try { if (_barObject != null) HideInFmBar(why); } catch (Exception) { }
            try { if (_infoObject != null) HideInFmInfo(why); } catch (Exception) { }
            try { if (_scorerObject != null) DestroyScorerDocument(why); } catch (Exception) { }   // Fable S-3: keep the loaded faces
            try { if (_ppObject != null) HideInFmPp(why); } catch (Exception) { }
            try { if (_ipObject != null) HideInFmPush(why); } catch (Exception) { }
            try { if (_htObject != null) HideInFmHt(why); } catch (Exception) { }
            try { if (_ftObject != null) { bool was = _ftActive; HideInFmFt(why); if (was) _ftShownKey = null; } } catch (Exception) { }
            return true;
        }
    }
}
