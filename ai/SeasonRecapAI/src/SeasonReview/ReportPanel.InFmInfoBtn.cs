using System;
using System.IO;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// info-btn-v1 (jacob 12-14 '최소화 + 끄는 버튼 없고 경기숫자에'): '–' folds the 경기 기록 window to its title row (kept in
    /// BepInEx\config\yagobi-infm-info-fold.txt; move off only), '×' closes it for this match. Buttons act on pointer down (pp-btn-v2); the rest of the
    /// window stays click-through. Drag comes with the shared mover (brief 16b).
    /// </summary>
    internal partial class ReportPanel
    {
        private VisualElement _infoBody;
        private Button _infoMinBtn, _infoGear;
        private bool _infoMin, _infoMinAsk, _infoCloseAsk, _infoMinLoaded, _infoGearAsk;
        private string _infoClosedMatch;
        private readonly System.Collections.Generic.List<object> _infoBtnKeep = new();
        private static string InfoPlacePath => Path.Combine(BepInEx.Paths.ConfigPath, "yagobi-infm-info-fold.txt");

        private void AddInfoHeaderButtons(VisualElement header, InFmLook look)
        {
            if (!_infoMinLoaded) { _infoMinLoaded = true; try { _infoMin = File.Exists(InfoPlacePath) && File.ReadAllText(InfoPlacePath).Trim() == "min"; } catch (Exception) { } }
            _infoBtnKeep.Clear();
            var gear = _infoGear = InfoButton("", look, () => _infoGearAsk = true, 8f);   // win-gear-v1
            GearGlyph(gear, look.Text, look.Cell);   // win-gear-v2: drawn, FM font has no ⚙
            _infoMinBtn = InfoButton(_infoMin ? "+" : "–", look, () => _infoMinAsk = true, 4f);
            var x = InfoButton("×", look, () => _infoCloseAsk = true, 4f);
            header.Add(gear); header.Add(_infoMinBtn); header.Add(x);
            HoverReveal(_infoCard, gear, _infoMinBtn, x);   // hover-btn-v1
        }

        private static void StyleInfoButton(Button button, InFmLook look)
        {
            var style = button.style;
            style.color = new StyleColor(button.text == "×" ? look.CancelEdge : look.Text);
            style.backgroundColor = new StyleColor(look.Cell);
            style.borderTopColor = style.borderBottomColor = style.borderLeftColor = style.borderRightColor = new StyleColor(look.Border);
            Round(button, IbPx(4f));
        }

        private Button InfoButton(string text, InFmLook look, Action onDown, float left)
        {
            var b = new Button { text = text };
            b.style.fontSize = new StyleLength(Mathf.Max(IbPx(13f), 12f / PpPanelScale()));
            b.style.width = b.style.height = new StyleLength(Mathf.Max(IbPx(18f), 16f / PpPanelScale()));
            b.style.marginLeft = new StyleLength(left);
            b.style.marginRight = b.style.marginTop = b.style.marginBottom = new StyleLength(0f);
            b.style.paddingLeft = b.style.paddingRight = b.style.paddingTop = b.style.paddingBottom = new StyleLength(0f);
            b.style.flexShrink = new StyleFloat(0f);
            b.style.borderTopWidth = b.style.borderBottomWidth = b.style.borderLeftWidth = b.style.borderRightWidth = new StyleFloat(1f);
            StyleInfoButton(b, look);
            Try(() => b.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            if (_haveFont) Try(() => b.style.unityFontDefinition = new StyleFontDefinition(_font));
            b.pickingMode = PickingMode.Position;
            var down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(InFmCost.Bind<PointerDownEvent>(_ => onDown()));
            b.RegisterCallback(down, TrickleDown.TrickleDown);
            _infoBtnKeep.Add(down);
            return b;
        }

        /// <summary>Handles the button asks; true when the window is closed for this match.</summary>
        private bool InfoButtonsTick(string matchKey)
        {
            if (_infoGearAsk) { _infoGearAsk = false; OpenOverlayList(); }
            if (_infoMinAsk)
            {
                _infoMinAsk = false; _infoMin = !_infoMin; ApplyInfoMin();
                try { File.WriteAllText(InfoPlacePath, _infoMin ? "min" : "open"); } catch (Exception) { }
            }
            if (_infoCloseAsk) { _infoCloseAsk = false; _infoClosedMatch = matchKey; Plugin.L.LogInfo("In-FM info (lab): closed for this match (×)."); }
            return _infoClosedMatch != null && _infoClosedMatch == matchKey;
        }

        private void ApplyInfoMin()
        {
            if (_infoBuiltLookB) FoldInfoB(_infoMin);
            if (_infoMinBtn != null) _infoMinBtn.text = _infoMin ? "+" : "–";
            if (_infoBody != null) _infoBody.style.display = new StyleEnum<DisplayStyle>(_infoMin ? DisplayStyle.None : DisplayStyle.Flex);
        }
    }
}
