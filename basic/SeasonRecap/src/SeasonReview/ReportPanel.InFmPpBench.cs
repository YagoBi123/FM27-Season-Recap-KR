using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// ppmix-v1 (GEMINI-67): always-visible compact bench footer matching refs/mock.css (.bb / .bbh / .bbc) —
    /// '후보 8' · '남은 교체 3/5 기회 2/3' (gold numbers) · '펼치기 ▾' (folded by default, persisted in
    /// <c>BepInEx\config\yagobi-infm-ppbench.txt</c>, unfolding to compact POS + Name chips). Only buttons use PickingMode.Position.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const int PpMaxBenchChips = 9;
        private int _ppChipsShown, _ppSubsShown;

        // ppmix-v1: keep legacy palette symbols available for sibling partial files while styling .bb/.bbh/.bbc to mock.css
        private static readonly Color PpBenchBg = new Color(0.063f, 0.067f, 0.082f, 1f);            // #101115 (legacy)
        private static readonly Color PpBenchChipBg = new Color(1f, 1f, 1f, 0.06f);                 // ppmix-v1: rgba(255,255,255,.06)
        private static readonly Color PpBenchBtnBg = new Color(1f, 1f, 1f, 0.08f);                  // ppmix-v1: rgba(255,255,255,.08)
        private static readonly Color PpBenchBtnFg = new Color(0.867f, 0.867f, 0.867f, 1f);         // ppmix-v1: #ddd
        private static readonly Color PpBenchRuleCol = new Color(1f, 1f, 1f, 0.08f);                // ppmix-v1: rgba(255,255,255,.08)
        private static readonly Color PpOppRuleCol = new Color(0.114f, 0.122f, 0.141f, 1f);         // #1d1f24
        private static readonly Color PpBenchTitleCol = new Color(0.667f, 0.667f, 0.733f, 1f);      // ppmix-v1: #aab
        private static readonly Color PpBenchMetaCol = new Color(0.545f, 0.565f, 0.604f, 1f);       // ppmix-v1: #8b909a
        private static readonly Color PpBenchSlCol = new Color(0.812f, 0.827f, 0.855f, 1f);         // ppmix-v1: #cfd3da
        private static readonly Color PpSubOffNameCol = new Color(0.847f, 0.859f, 0.878f, 1f);      // #d8dbe0
        private static readonly Color PpSubOffMetaCol = new Color(0.541f, 0.561f, 0.596f, 1f);      // #8a8f98

        private static string PpBenchPlacePath => Path.Combine(BepInEx.Paths.ConfigPath, "yagobi-infm-ppbench.txt");

        private VisualElement _ppBenchBox, _ppBenchHdr, _ppBenchSlWrap, _ppBenchStopWrap, _ppBenchBody, _ppBenchList, _ppBenchToggleBtn, _ppBenchTriUp, _ppBenchTriDn;
        private Label _ppBenchTitleLbl, _ppBenchSubWordLbl, _ppBenchSubNumLbl, _ppBenchSubMaxLbl, _ppBenchStopWordLbl, _ppBenchStopNumLbl, _ppBenchStopMaxLbl, _ppBenchToggleLbl;
        private string _ppBenchTitleCache, _ppBenchSubWordCache, _ppBenchSubNumCache, _ppBenchSubMaxCache, _ppBenchStopNumCache;

        private readonly VisualElement[] _ppBenchChips = new VisualElement[PpMaxBenchChips];
        private readonly Label[] _ppBenchPos = new Label[PpMaxBenchChips], _ppBenchName = new Label[PpMaxBenchChips];
        private readonly string[] _ppBenchPosCache = new string[PpMaxBenchChips], _ppBenchNameCache = new string[PpMaxBenchChips];

        private readonly VisualElement[] _ppBenchSubRows = new VisualElement[PpMaxSubLines];
        private readonly Label[] _ppBenchSubMin = new Label[PpMaxSubLines], _ppBenchSubOut = new Label[PpMaxSubLines];
        private readonly Label[] _ppBenchSubRt = new Label[PpMaxSubLines], _ppBenchSubIn = new Label[PpMaxSubLines];
        private readonly string[] _ppBenchSubMinCache = new string[PpMaxSubLines], _ppBenchSubOutCache = new string[PpMaxSubLines];
        private readonly string[] _ppBenchSubRtCache = new string[PpMaxSubLines], _ppBenchSubInCache = new string[PpMaxSubLines];

        // ppmix-v1: retain state fields for compatibility; opponent strip omitted per mock (.bb is the bottom row)
        private VisualElement _ppOppBar, _ppOppBtn, _ppOppTriRight, _ppOppTriLeft;
        private Label _ppOppClubLbl, _ppOppActionLbl;
        private string _ppOppClubCache, _ppOppActionCache;
        private bool _ppShowOpp, _ppShowOppStyleState, _ppOppToggleAsk;

        private bool _ppBenchFolded = true, _ppBenchLoaded, _ppBenchToggleAsk;
        private bool? _ppBenchLastCfg;
        private readonly List<object> _ppBenchCbs = new();

        private void EnsurePpBenchStateLoaded()
        {
            // ppmix-v1: folded by default unless pp.bench is true or yagobi-infm-ppbench.txt says "open"
            bool cfgOpen = InFmCfg.HasJson && InFmCfg.GetBool("pp", "bench", false);
            if (!_ppBenchLoaded)
            {
                _ppBenchLoaded = true;
                _ppBenchLastCfg = cfgOpen;
                bool readOk = false;
                try
                {
                    if (File.Exists(PpBenchPlacePath))
                    {
                        string v = File.ReadAllText(PpBenchPlacePath).Trim();
                        if (string.Equals(v, "fold", StringComparison.OrdinalIgnoreCase)) { _ppBenchFolded = true; readOk = true; }
                        else if (string.Equals(v, "open", StringComparison.OrdinalIgnoreCase)) { _ppBenchFolded = false; readOk = true; }
                    }
                }
                catch (Exception) { }
                if (!readOk) _ppBenchFolded = !cfgOpen;
                return;
            }

            if (_ppBenchLastCfg != cfgOpen)
            {
                _ppBenchLastCfg = cfgOpen;
                _ppBenchFolded = !cfgOpen;
                ApplyPpBenchFoldVisual();
                try { File.WriteAllText(PpBenchPlacePath, _ppBenchFolded ? "fold" : "open"); } catch (Exception) { }
            }
        }

        // ppmix-v1: builds .bb, .bbh ('후보 8' | '남은 교체 3/5 기회 2/3' | '펼치기 ▾'), and .bbc chips
        private IEnumerable<(string Piece, string Op)> BuildInFmPpBench(VisualElement parent, bool is720, float minFs, float tk)
        {
            EnsurePpBenchStateLoaded();
            _ppBenchCbs.Clear();

            float fPx = is720 ? 11.5f : 13f;
            float sPx = is720 ? 11.5f : 10f;
            float fsS = PpMixUnit(sPx, is720);
            float fsSubNum = PpMixUnit(fPx + 1f, is720); // calc(var(--f) + 1px): 14px @ 1080p, 12.5px @ 720p
            float fsChipPos = PpMixUnit(Mathf.Max(8.5f, sPx * 0.8f), is720);

            _ppBenchBox = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppBenchBox.style.paddingLeft = _ppBenchBox.style.paddingRight = new StyleLength(PpMixUnit(10f, is720));
            _ppBenchBox.style.paddingTop = new StyleLength(PpMixUnit(5f, is720));
            _ppBenchBox.style.paddingBottom = new StyleLength(PpMixUnit(7f, is720));
            _ppBenchBox.style.borderTopWidth = new StyleFloat(1f);
            _ppBenchBox.style.borderTopColor = new StyleColor(PpBenchRuleCol);
            _ppBenchBox.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);

            // ppmix-v1: .bbh row ('후보 8' + auto spacer + .sl '남은 교체 3/5 기회 2/3' + '펼치기 ▾')
            _ppBenchHdr = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppBenchHdr.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppBenchHdr.style.alignItems = new StyleEnum<Align>(Align.Center);

            _ppBenchTitleLbl = GoalLabel("후보", fsS, PpBenchTitleCol, bold: true);
            _ppBenchTitleLbl.style.flexShrink = new StyleFloat(0f);

            var hdrSp = new VisualElement { pickingMode = PickingMode.Ignore };
            hdrSp.style.flexGrow = new StyleFloat(1f);

            _ppBenchSlWrap = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppBenchSlWrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppBenchSlWrap.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ppBenchSlWrap.style.flexShrink = new StyleFloat(0f);

            _ppBenchSubWordLbl = GoalLabel("남은 교체", fsS, PpBenchMetaCol, bold: true);
            _ppBenchSubWordLbl.style.marginRight = new StyleLength(PpMixUnit(3f, is720));
            _ppBenchSubNumLbl = GoalLabel("", fsSubNum, PpAmber, bold: true);
            _ppBenchSubMaxLbl = GoalLabel("/5", fsS, PpBenchMetaCol, bold: true);

            _ppBenchStopWrap = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppBenchStopWrap.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppBenchStopWrap.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ppBenchStopWrap.style.marginLeft = new StyleLength(PpMixUnit(5f, is720));
            _ppBenchStopWrap.style.flexShrink = new StyleFloat(0f);

            _ppBenchStopWordLbl = GoalLabel("기회", fsS, PpBenchMetaCol, bold: true);
            _ppBenchStopWordLbl.style.marginRight = new StyleLength(PpMixUnit(3f, is720));
            _ppBenchStopNumLbl = GoalLabel("", fsSubNum, PpAmber, bold: true);
            _ppBenchStopMaxLbl = GoalLabel("/3", fsS, PpBenchMetaCol, bold: true);

            _ppBenchStopWrap.Add(_ppBenchStopWordLbl);
            _ppBenchStopWrap.Add(_ppBenchStopNumLbl);
            _ppBenchStopWrap.Add(_ppBenchStopMaxLbl);

            _ppBenchSlWrap.Add(_ppBenchSubWordLbl);
            _ppBenchSlWrap.Add(_ppBenchSubNumLbl);
            _ppBenchSlWrap.Add(_ppBenchSubMaxLbl);
            _ppBenchSlWrap.Add(_ppBenchStopWrap);

            _ppBenchToggleBtn = new VisualElement { pickingMode = PickingMode.Position };
            _ppBenchToggleBtn.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppBenchToggleBtn.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ppBenchToggleBtn.style.backgroundColor = new StyleColor(PpBenchBtnBg);
            _ppBenchToggleBtn.style.marginLeft = new StyleLength(PpMixUnit(8f, is720));
            _ppBenchToggleBtn.style.flexShrink = new StyleFloat(0f);
            Pad(_ppBenchToggleBtn, PpMixUnit(6f, is720), PpMixUnit(1f, is720));
            Round(_ppBenchToggleBtn, PpMixUnit(3f, is720));

            _ppBenchToggleLbl = GoalLabel(_ppBenchFolded ? "펼치기" : "접기", fsS, PpBenchBtnFg, bold: true);
            _ppBenchTriUp = MakePpTriV(up: true, PpBenchBtnFg, tk);
            _ppBenchTriDn = MakePpTriV(up: false, PpBenchBtnFg, tk);
            _ppBenchToggleBtn.Add(_ppBenchToggleLbl);
            _ppBenchToggleBtn.Add(_ppBenchTriUp);
            _ppBenchToggleBtn.Add(_ppBenchTriDn);

            var benchDown = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(
                new Action<PointerDownEvent>(e => { if (e.button == 0) { e.StopPropagation(); _ppBenchToggleAsk = true; } }));
            _ppBenchToggleBtn.RegisterCallback(benchDown, TrickleDown.TrickleDown);
            _ppBenchCbs.Add(benchDown);

            _ppBenchHdr.Add(_ppBenchTitleLbl);
            _ppBenchHdr.Add(hdrSp);
            _ppBenchHdr.Add(_ppBenchSlWrap);
            if (SubQButtonOn)
            {
                // subq-ask-v1: preserve optional SubQ trigger button when enabled
                var subBtn = new VisualElement { pickingMode = PickingMode.Position };
                subBtn.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                subBtn.style.alignItems = new StyleEnum<Align>(Align.Center);
                subBtn.style.backgroundColor = new StyleColor(PpAmber);
                subBtn.style.marginLeft = new StyleLength(PpMixUnit(6f, is720));
                subBtn.style.flexShrink = new StyleFloat(0f);
                Pad(subBtn, PpMixUnit(5f, is720), PpMixUnit(1f, is720));
                Round(subBtn, PpMixUnit(3f, is720));
                subBtn.Add(GoalLabel("교체", fsS, PpAmberInk, bold: true));
                var subDown = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(
                    new Action<PointerDownEvent>(e => { if (e.button == 0) { e.StopPropagation(); _sqAsk = true; } }));
                subBtn.RegisterCallback(subDown, TrickleDown.TrickleDown);
                _ppBenchCbs.Add(subDown);
                _ppBenchHdr.Add(subBtn);
            }
            _ppBenchHdr.Add(_ppBenchToggleBtn);
            _ppBenchBox.Add(_ppBenchHdr);
            yield return ("bench", "BuildHeader");

            // ppmix-v1: .bbc unfolded bench chips (margin-top: 5px, gap: 4px, radius: 3px, padding: 1px 6px)
            _ppBenchBody = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppBenchBody.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            _ppBenchBody.style.marginTop = new StyleLength(PpMixUnit(5f, is720));

            _ppBenchList = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppBenchList.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppBenchList.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);

            for (int i = 0; i < PpMaxBenchChips; i++)
            {
                var chip = _ppBenchChips[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                chip.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                chip.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                chip.style.alignItems = new StyleEnum<Align>(Align.Center);
                Pad(chip, PpMixUnit(6f, is720), PpMixUnit(1f, is720));
                chip.style.marginRight = new StyleLength(PpMixUnit(4f, is720));
                chip.style.marginBottom = new StyleLength(PpMixUnit(4f, is720));
                chip.style.backgroundColor = new StyleColor(PpBenchChipBg);
                Round(chip, PpMixUnit(3f, is720));

                _ppBenchPos[i] = GoalLabel("", fsChipPos, PpBenchMetaCol, bold: true);
                _ppBenchPos[i].style.marginRight = new StyleLength(PpMixUnit(4f, is720));
                _ppBenchName[i] = GoalLabel("", fsS, PpTextCol, bold: true);
                Try(() => _ppBenchName[i].style.overflow = new StyleEnum<Overflow>(Overflow.Visible));

                chip.Add(_ppBenchPos[i]);
                chip.Add(_ppBenchName[i]);
                _ppBenchList.Add(chip);

                _ppBenchPosCache[i] = _ppBenchNameCache[i] = null;
                yield return ("bench", "BuildChip");
            }
            _ppBenchBody.Add(_ppBenchList);

            for (int k = 0; k < PpMaxSubLines; k++)
            {
                var sRow = _ppBenchSubRows[k] = new VisualElement { pickingMode = PickingMode.Ignore };
                sRow.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                sRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                sRow.style.alignItems = new StyleEnum<Align>(Align.Center);
                sRow.style.marginTop = new StyleLength(PpMixUnit(k == 0 ? 3f : 2f, is720));

                var tag = new VisualElement { pickingMode = PickingMode.Ignore };
                tag.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                tag.style.alignItems = new StyleEnum<Align>(Align.Center);
                tag.style.backgroundColor = new StyleColor(PpSubOffBg);
                tag.style.height = new StyleLength(PpMixUnit(is720 ? 15f : 14f, is720));
                tag.style.marginRight = new StyleLength(PpMixUnit(5f, is720));
                tag.style.flexShrink = new StyleFloat(0f);
                Pad(tag, PpMixUnit(3.5f, is720), 0f);
                Round(tag, PpMixUnit(2.5f, is720));
                tag.Add(MakePpArrowIcon(up: false, PpSubOffFg, tk));
                _ppBenchSubMin[k] = GoalLabel("", fsChipPos, PpSubOffFg, bold: true);
                tag.Add(_ppBenchSubMin[k]);

                _ppBenchSubOut[k] = GoalLabel("", fsS, PpSubOffNameCol, bold: true);
                _ppBenchSubRt[k] = GoalLabel("", fsS, PpSubOffMetaCol, bold: false);
                _ppBenchSubRt[k].style.marginLeft = new StyleLength(PpMixUnit(4f, is720));
                var rArr = MakePpRightArrowIcon(PpSubOffMetaCol, tk);
                _ppBenchSubIn[k] = GoalLabel("", fsS, PpSubOffMetaCol, bold: false);

                sRow.Add(tag);
                sRow.Add(_ppBenchSubOut[k]);
                sRow.Add(_ppBenchSubRt[k]);
                sRow.Add(rArr);
                sRow.Add(_ppBenchSubIn[k]);
                _ppBenchBody.Add(sRow);

                _ppBenchSubMinCache[k] = _ppBenchSubOutCache[k] = _ppBenchSubRtCache[k] = _ppBenchSubInCache[k] = null;
                yield return ("bench", "BuildSub");
            }

            _ppBenchBox.Add(_ppBenchBody);
            ApplyPpBenchFoldVisual();
            parent.Add(_ppBenchBox);

            _ppBenchTitleCache = _ppBenchSubWordCache = _ppBenchSubNumCache = _ppBenchSubMaxCache = _ppBenchStopNumCache = null;
            _ppOppClubCache = _ppOppActionCache = null;
            _ppChipsShown = _ppSubsShown = 0;
            _ppShowOppStyleState = !_ppShowOpp;
            yield return ("bench", "BuildBody");
        }

        private void TickInFmPpBench()
        {
            if (_ppBenchToggleAsk)
            {
                _ppBenchToggleAsk = false;
                _ppBenchFolded = !_ppBenchFolded;
                ApplyPpBenchFoldVisual();
                try { File.WriteAllText(PpBenchPlacePath, _ppBenchFolded ? "fold" : "open"); } catch (Exception) { }
                _ppNextData = DateTime.MinValue;
            }
            if (_ppOppToggleAsk)
            {
                _ppOppToggleAsk = false;
                _ppShowOpp = !_ppShowOpp;
                _ppNextData = DateTime.MinValue;
            }
        }

        // ppmix-v1: toggles .bbc visibility and '펼치기 ▾' / '접기 ▴' button state
        private void ApplyPpBenchFoldVisual()
        {
            if (_ppBenchBox == null) return;
            if (_ppBenchBody != null) _ppBenchBody.style.display = new StyleEnum<DisplayStyle>(_ppBenchFolded ? DisplayStyle.None : DisplayStyle.Flex);
            if (_ppBenchToggleLbl != null) _ppBenchToggleLbl.text = _ppBenchFolded ? "펼치기" : "접기";
            if (_ppBenchTriUp != null) _ppBenchTriUp.style.display = new StyleEnum<DisplayStyle>(_ppBenchFolded ? DisplayStyle.None : DisplayStyle.Flex);
            if (_ppBenchTriDn != null) _ppBenchTriDn.style.display = new StyleEnum<DisplayStyle>(_ppBenchFolded ? DisplayStyle.Flex : DisplayStyle.None);
        }

        // ppmix-v1: updates always-visible bench footer ('후보 8' · '남은 교체 3/5 기회 2/3' · '펼치기 ▾') and unfolded chips
        private void RefreshInFmPpBench(LiveMatch.Detail det, int totalMen, bool viewHome, bool viewOurs, string oppRaw, string ourRaw)
        {
            EnsurePpBenchStateLoaded();
            if (_ppBenchBox == null) return;
            using var timer = TimeHitch("bench", nameof(RefreshInFmPpBench));

            var rawBench = det == null ? null : (viewHome ? det.hBench : det.aBench);
            int benchCount = 0;

            if (rawBench != null)
            {
                for (int i = 0; i < rawBench.Count && benchCount < PpMaxBenchChips; i++)
                {
                    var b = rawBench[i];
                    if (b == null || string.IsNullOrWhiteSpace(b.name)) continue;
                    string fullBenchName = LiveHub.FullName(b.name) ?? b.name;
                    if (PpIsAlreadyInMen(fullBenchName, totalMen) || PpIsAlreadyInMen(b.name, totalMen)) continue;

                    if (!_ppBenchFolded)
                    {
                        var chip = _ppBenchChips[benchCount];
                        if (benchCount >= _ppChipsShown) chip.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex);

                        string pos = LiveHub.PosByName(fullBenchName) ?? LiveHub.PosByName(b.name) ?? (b.no is int no && no > 0 ? "#" + ScoreText(no) : "–");
                        SetPpText(_ppBenchPos[benchCount], ref _ppBenchPosCache[benchCount], pos);
                        SetPpText(_ppBenchName[benchCount], ref _ppBenchNameCache[benchCount], PpName(fullBenchName));
                    }
                    benchCount++;
                }
            }

            if (!_ppBenchFolded)
            {
                for (int i = benchCount; i < _ppChipsShown; i++)
                    _ppBenchChips[i].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                _ppChipsShown = benchCount;

                for (int k = _ppSubPairCount; k < _ppSubsShown; k++)
                    _ppBenchSubRows[k].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                for (int k = 0; k < _ppSubPairCount; k++)
                {
                    if (k >= _ppSubsShown) _ppBenchSubRows[k].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex);
                    var offMan = _ppBuf[_ppSubOffIdx[k]];
                    int onIdx = _ppSubOnIdx[k];
                    string inName = onIdx >= 0 && onIdx < totalMen ? PpShortOutInName(_ppBuf[onIdx].Name) : "";
                    int mn = _ppSubMin[k];

                    SetPpText(_ppBenchSubMin[k], ref _ppBenchSubMinCache[k], mn > 0 ? ScoreText(mn) + "′" : "");
                    SetPpText(_ppBenchSubOut[k], ref _ppBenchSubOutCache[k], PpShortOutInName(offMan.Name));
                    string rtTxt = offMan.Rating > 0f ? offMan.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "";
                    if (_ppBenchSubRtCache[k] != rtTxt)
                    {
                        SetPpText(_ppBenchSubRt[k], ref _ppBenchSubRtCache[k], rtTxt);
                        _ppBenchSubRt[k].style.display = new StyleEnum<DisplayStyle>(rtTxt.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None);
                    }
                    SetPpText(_ppBenchSubIn[k], ref _ppBenchSubInCache[k], inName);
                }
                _ppSubsShown = _ppSubPairCount;
            }

            // ppmix-v1: bottom row is always visible ('후보 8')
            if (_ppBenchBox.style.display != DisplayStyle.Flex)
                _ppBenchBox.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex);

            string titleTxt = benchCount > 0 ? ("후보 " + ScoreText(benchCount)) : "후보";
            SetPpText(_ppBenchTitleLbl, ref _ppBenchTitleCache, titleTxt);

            UpdatePpSubsRemainingLabels(viewOurs, totalMen);
        }

        // ppmix-v1: populates '남은 교체 {left}/5 기회 {stops}/3' with gold numbers without string churn
        private void UpdatePpSubsRemainingLabels(bool viewOurs, int totalMen)
        {
            if (_ppBenchSlWrap == null) return;

            if (viewOurs)
            {
                LiveMatch.OurSubsSeen(out int left, out int stops);
                if (left >= 0)
                {
                    if (_ppBenchSlWrap.style.display != DisplayStyle.Flex)
                        _ppBenchSlWrap.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex);

                    SetPpText(_ppBenchSubWordLbl, ref _ppBenchSubWordCache, "남은 교체");
                    SetPpText(_ppBenchSubNumLbl, ref _ppBenchSubNumCache, ScoreText(left));
                    SetPpText(_ppBenchSubMaxLbl, ref _ppBenchSubMaxCache, "/5");

                    var stopDisp = stops >= 0 ? DisplayStyle.Flex : DisplayStyle.None;
                    if (_ppBenchStopWrap.style.display != stopDisp)
                        _ppBenchStopWrap.style.display = new StyleEnum<DisplayStyle>(stopDisp);
                    if (stops >= 0)
                        SetPpText(_ppBenchStopNumLbl, ref _ppBenchStopNumCache, ScoreText(stops));
                    return;
                }
            }

            int used = 0;
            for (int i = 0; i < totalMen; i++)
                if (_ppBuf[i].On > 0 || (i >= 11 && _ppBuf[i].Mt > 0)) used++;

            if (used > 0)
            {
                if (_ppBenchSlWrap.style.display != DisplayStyle.Flex)
                    _ppBenchSlWrap.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex);
                if (_ppBenchStopWrap.style.display != DisplayStyle.None)
                    _ppBenchStopWrap.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                SetPpText(_ppBenchSubWordLbl, ref _ppBenchSubWordCache, "남은 교체");
                SetPpText(_ppBenchSubNumLbl, ref _ppBenchSubNumCache, ScoreText(Math.Max(0, 5 - used)));
                SetPpText(_ppBenchSubMaxLbl, ref _ppBenchSubMaxCache, "/5");
            }
            else
            {
                if (_ppBenchSlWrap.style.display != DisplayStyle.None)
                    _ppBenchSlWrap.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            }
        }

        private bool PpIsAlreadyInMen(string benchName, int totalMen)
        {
            if (string.IsNullOrWhiteSpace(benchName)) return true;
            string b = benchName.Trim();
            for (int i = 0; i < totalMen; i++)
            {
                string mName = _ppBuf[i].Name?.Trim();
                if (string.Equals(mName, b, StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(LiveHub.FullName(mName), b, StringComparison.OrdinalIgnoreCase))
                    return true;
            }
            return false;
        }

        private static string PpShortOutInName(string rawName)
        {
            if (string.IsNullOrWhiteSpace(rawName)) return "";
            string n = (LiveHub.FullName(rawName) ?? rawName).Trim();
            if (PpIsHangul(n)) return n.Length <= 6 ? n.Replace(" ", "") : n;
            int sp = n.LastIndexOf(' ');
            if (sp <= 0 || sp >= n.Length - 1) return n.TrimEnd('.', '…');
            string s = n.Substring(sp + 1).Trim();
            if (s.EndsWith("...", StringComparison.Ordinal) || s.EndsWith("…", StringComparison.Ordinal) ||
                (s.Length <= 2 && s.EndsWith(".", StringComparison.Ordinal)))
            {
                int first = n.IndexOf(' ');
                return first > 0 ? n.Substring(0, first) : n.TrimEnd('.', '…');
            }
            return s;
        }

        /// <summary>Font-independent up/down triangle icon for bench fold &amp; substitution queue pills.</summary>
        private static VisualElement MakePpTriV(bool up, Color c, float tk)
        {
            float k = 0.85f / tk;
            var box = new VisualElement { pickingMode = PickingMode.Ignore };
            box.style.position = new StyleEnum<Position>(Position.Relative);
            box.style.width = new StyleLength(7.0f * k);
            box.style.height = new StyleLength(5.0f * k);
            box.style.marginLeft = new StyleLength(3.5f * k);
            box.style.flexShrink = new StyleFloat(0f);
            if (up)
            {
                box.Add(PpPxBar(2.7f * k, 0.4f * k, 1.6f * k, 1.3f * k, c));
                box.Add(PpPxBar(1.4f * k, 1.7f * k, 4.2f * k, 1.3f * k, c));
                box.Add(PpPxBar(0.2f * k, 3.0f * k, 6.6f * k, 1.3f * k, c));
            }
            else
            {
                box.Add(PpPxBar(0.2f * k, 0.5f * k, 6.6f * k, 1.3f * k, c));
                box.Add(PpPxBar(1.4f * k, 1.8f * k, 4.2f * k, 1.3f * k, c));
                box.Add(PpPxBar(2.7f * k, 3.1f * k, 1.6f * k, 1.3f * k, c));
            }
            return box;
        }

        /// <summary>Font-independent right/left triangle icon for compatibility.</summary>
        private static VisualElement MakePpTriH(bool right, Color c, float tk)
        {
            float k = 0.85f / tk;
            var box = new VisualElement { pickingMode = PickingMode.Ignore };
            box.style.position = new StyleEnum<Position>(Position.Relative);
            box.style.width = new StyleLength(5.0f * k);
            box.style.height = new StyleLength(7.0f * k);
            box.style.flexShrink = new StyleFloat(0f);
            if (right)
            {
                box.Add(PpPxBar(0.5f * k, 0.3f * k, 1.3f * k, 6.4f * k, c));
                box.Add(PpPxBar(1.8f * k, 1.5f * k, 1.3f * k, 4.0f * k, c));
                box.Add(PpPxBar(3.1f * k, 2.7f * k, 1.3f * k, 1.6f * k, c));
            }
            else
            {
                box.Add(PpPxBar(0.5f * k, 2.7f * k, 1.3f * k, 1.6f * k, c));
                box.Add(PpPxBar(1.8f * k, 1.5f * k, 1.3f * k, 4.0f * k, c));
                box.Add(PpPxBar(3.1f * k, 0.3f * k, 1.3f * k, 6.4f * k, c));
            }
            return box;
        }

        /// <summary>Font-independent right arrow icon for subbed-off &amp; queue summary rows.</summary>
        private static VisualElement MakePpRightArrowIcon(Color c, float tk)
        {
            float k = 0.85f / tk;
            var box = new VisualElement { pickingMode = PickingMode.Ignore };
            box.style.position = new StyleEnum<Position>(Position.Relative);
            box.style.width = new StyleLength(9.5f * k);
            box.style.height = new StyleLength(7.5f * k);
            box.style.marginLeft = box.style.marginRight = new StyleLength(4.5f * k);
            box.style.flexShrink = new StyleFloat(0f);
            box.Add(PpPxBar(0.4f * k, 3.1f * k, 7.2f * k, 1.3f * k, c));
            box.Add(PpPxBar(5.2f * k, 0.8f * k, 1.3f * k, 5.9f * k, c));
            box.Add(PpPxBar(6.5f * k, 1.9f * k, 1.3f * k, 3.7f * k, c));
            box.Add(PpPxBar(7.8f * k, 3.0f * k, 1.3f * k, 1.5f * k, c));
            return box;
        }

        private void ResetInFmPpBenchRefs()
        {
            _ppBenchCbs.Clear();
            _ppBenchToggleAsk = false; _ppOppToggleAsk = false;
            _ppBenchBox = _ppBenchHdr = _ppBenchSlWrap = _ppBenchStopWrap = _ppBenchBody = _ppBenchList = _ppBenchToggleBtn = _ppBenchTriUp = _ppBenchTriDn = null;
            _ppBenchTitleLbl = _ppBenchSubWordLbl = _ppBenchSubNumLbl = _ppBenchSubMaxLbl = _ppBenchStopWordLbl = _ppBenchStopNumLbl = _ppBenchStopMaxLbl = _ppBenchToggleLbl = null;
            _ppOppBar = _ppOppBtn = _ppOppTriRight = _ppOppTriLeft = null;
            _ppOppClubLbl = _ppOppActionLbl = null;
            _ppBenchTitleCache = _ppBenchSubWordCache = _ppBenchSubNumCache = _ppBenchSubMaxCache = _ppBenchStopNumCache = null;
            _ppOppClubCache = _ppOppActionCache = null;

            for (int i = 0; i < PpMaxBenchChips; i++)
            {
                _ppBenchChips[i] = null;
                _ppBenchPos[i] = _ppBenchName[i] = null;
            }
            for (int k = 0; k < PpMaxSubLines; k++)
            {
                _ppBenchSubRows[k] = null;
                _ppBenchSubMin[k] = _ppBenchSubOut[k] = _ppBenchSubRt[k] = _ppBenchSubIn[k] = null;
            }
        }
    }
}
