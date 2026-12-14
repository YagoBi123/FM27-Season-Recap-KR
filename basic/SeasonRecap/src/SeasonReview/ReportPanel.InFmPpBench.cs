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
    /// infm-ppac-v1 (53): collapsible substitutes section (22 px wrapped bench chips + subbed-off summary rows)
    /// persisted in <c>BepInEx\config\yagobi-infm-ppbench.txt</c> (seeded from <c>pp.bench</c>), plus web-style
    /// opponent view toggle strip. Only the buttons use <see cref="PickingMode.Position"/>; everything else stays click-through.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const int PpMaxBenchChips = 14;

        private static readonly Color PpBenchBg = new Color(1f, 1f, 1f, 0.025f);
        private static readonly Color PpBenchChipBg = new Color(1f, 1f, 1f, 0.055f);
        private static readonly Color PpBenchBtnBg = new Color(1f, 1f, 1f, 0.085f);
        private static readonly Color PpBenchRuleCol = new Color(0.141f, 0.153f, 0.176f, 1f); // #24272d
        private static readonly Color PpSubOffNameCol = new Color(0.847f, 0.859f, 0.878f, 1f); // #d8dbe0
        private static readonly Color PpSubOffMetaCol = new Color(0.541f, 0.561f, 0.596f, 1f); // #8a8f98

        private static string PpBenchPlacePath => Path.Combine(BepInEx.Paths.ConfigPath, "yagobi-infm-ppbench.txt");

        private VisualElement _ppBenchBox, _ppBenchHdr, _ppBenchBody, _ppBenchList, _ppBenchToggleBtn, _ppBenchTriUp, _ppBenchTriDn;
        private Label _ppBenchTitleLbl, _ppBenchSubsLbl, _ppBenchToggleLbl;
        private string _ppBenchTitleCache, _ppBenchSubsCache;

        private readonly VisualElement[] _ppBenchChips = new VisualElement[PpMaxBenchChips], _ppBenchRings = new VisualElement[PpMaxBenchChips];
        private readonly Label[] _ppBenchPos = new Label[PpMaxBenchChips], _ppBenchName = new Label[PpMaxBenchChips];
        private readonly string[] _ppBenchPosCache = new string[PpMaxBenchChips], _ppBenchNameCache = new string[PpMaxBenchChips];
        private readonly byte[] _ppBenchRingKey = new byte[PpMaxBenchChips];

        private readonly VisualElement[] _ppBenchSubRows = new VisualElement[PpMaxSubLines];
        private readonly Label[] _ppBenchSubMin = new Label[PpMaxSubLines], _ppBenchSubOut = new Label[PpMaxSubLines];
        private readonly Label[] _ppBenchSubRt = new Label[PpMaxSubLines], _ppBenchSubIn = new Label[PpMaxSubLines];
        private readonly string[] _ppBenchSubMinCache = new string[PpMaxSubLines], _ppBenchSubOutCache = new string[PpMaxSubLines];
        private readonly string[] _ppBenchSubRtCache = new string[PpMaxSubLines], _ppBenchSubInCache = new string[PpMaxSubLines];

        // Web-style opponent view toggle strip ('보기' / '우리 팀') — bar stays Ignore & clears 20 px bottom-left resize corner
        private VisualElement _ppOppBar, _ppOppBtn, _ppOppTriRight, _ppOppTriLeft;
        private Label _ppOppClubLbl, _ppOppSubLbl, _ppOppActionLbl;
        private string _ppOppClubCache, _ppOppActionCache;
        private bool _ppShowOpp, _ppShowOppStyleState, _ppOppToggleAsk;

        private bool _ppBenchFolded, _ppBenchLoaded, _ppBenchToggleAsk;
        private bool? _ppBenchLastCfg;
        private readonly List<object> _ppBenchCbs = new();

        private void EnsurePpBenchStateLoaded()
        {
            bool cfgOpen = InFmCfg.HasJson && InFmCfg.GetBool("pp", "bench", false);   // bench-fold-v1 (jacob 12-14 21:01 KST): folded unless the user picked 펼치기; the board toggle is remembered in the txt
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

        private void BuildInFmPpBench(VisualElement parent, bool is720, float minFs, float tk)
        {
            EnsurePpBenchStateLoaded();
            _ppBenchCbs.Clear();

            _ppBenchBox = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppBenchBox.style.marginTop = new StyleLength(PpPx(4f));
            _ppBenchBox.style.paddingLeft = _ppBenchBox.style.paddingRight = new StyleLength(PpPx(12f));
            _ppBenchBox.style.backgroundColor = new StyleColor(PpBenchBg);
            _ppBenchBox.style.borderTopWidth = new StyleFloat(1f);
            _ppBenchBox.style.borderTopColor = new StyleColor(PpBenchRuleCol);
            _ppBenchBox.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);

            // Bench header row: '후보 8' | '교체 3장 · 기회 2번 남음' + '접기 ▴' / '펼치기 ▾'
            _ppBenchHdr = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppBenchHdr.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppBenchHdr.style.alignItems = new StyleEnum<Align>(Align.Center);

            _ppBenchTitleLbl = GoalLabel("후보", PpFs(9f, is720, minFs), PpGrpCol, bold: true);
            Try(() => _ppBenchTitleLbl.style.letterSpacing = new StyleLength(new Length(PpPx(1.4f), LengthUnit.Pixel)));

            var hdrSp = new VisualElement { pickingMode = PickingMode.Ignore };
            hdrSp.style.flexGrow = new StyleFloat(1f);

            _ppBenchSubsLbl = GoalLabel("", PpFs(10.5f, is720, minFs), PpAmber, bold: true);
            _ppBenchSubsLbl.style.flexShrink = new StyleFloat(0f);

            _ppBenchToggleBtn = new VisualElement { pickingMode = PickingMode.Position };
            _ppBenchToggleBtn.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppBenchToggleBtn.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ppBenchToggleBtn.style.backgroundColor = new StyleColor(PpBenchBtnBg);
            _ppBenchToggleBtn.style.marginLeft = new StyleLength(PpPx(6f));
            _ppBenchToggleBtn.style.flexShrink = new StyleFloat(0f);
            Pad(_ppBenchToggleBtn, PpPx(6f), PpPx(2f));
            Round(_ppBenchToggleBtn, PpPx(3f));

            _ppBenchToggleLbl = GoalLabel(_ppBenchFolded ? "펼치기" : "접기", PpFs(10f, is720, minFs), PpSubtleText, bold: true);
            _ppBenchTriUp = MakePpTriV(up: true, PpSubtleText, tk);
            _ppBenchTriDn = MakePpTriV(up: false, PpSubtleText, tk);
            _ppBenchToggleBtn.Add(_ppBenchToggleLbl);
            _ppBenchToggleBtn.Add(_ppBenchTriUp);
            _ppBenchToggleBtn.Add(_ppBenchTriDn);

            var benchDown = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(
                new Action<PointerDownEvent>(e => { if (e.button == 0) { e.StopPropagation(); _ppBenchToggleAsk = true; } }));
            _ppBenchToggleBtn.RegisterCallback(benchDown, TrickleDown.TrickleDown);
            _ppBenchCbs.Add(benchDown);

            _ppBenchHdr.Add(_ppBenchTitleLbl);
            _ppBenchHdr.Add(hdrSp);
            _ppBenchHdr.Add(_ppBenchSubsLbl);
            if (SubQButtonOn)
            {
                // subq-ask-v1 (jacob 12-14 21:04 KST): the 교체 창 opens only from here
                var subBtn = new VisualElement { pickingMode = PickingMode.Position };
                subBtn.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                subBtn.style.alignItems = new StyleEnum<Align>(Align.Center);
                subBtn.style.backgroundColor = new StyleColor(PpAmber);
                subBtn.style.marginLeft = new StyleLength(PpPx(6f));
                subBtn.style.flexShrink = new StyleFloat(0f);
                Pad(subBtn, PpPx(7f), PpPx(2f));
                Round(subBtn, PpPx(3f));
                subBtn.Add(GoalLabel("선수 교체", PpFs(10f, is720, minFs), new Color(0.08f, 0.06f, 0.04f, 1f), bold: true));
                var subDown = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(
                    new Action<PointerDownEvent>(e => { if (e.button == 0) { e.StopPropagation(); _sqAsk = true; } }));
                subBtn.RegisterCallback(subDown, TrickleDown.TrickleDown);
                _ppBenchCbs.Add(subDown);
                _ppBenchHdr.Add(subBtn);
            }
            _ppBenchHdr.Add(_ppBenchToggleBtn);
            _ppBenchBox.Add(_ppBenchHdr);

            // Bench body (wrapped chips + subbed-off summary rows)
            _ppBenchBody = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppBenchBody.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            _ppBenchBody.style.marginTop = new StyleLength(PpPx(6f));

            _ppBenchList = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppBenchList.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppBenchList.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);

            float chipH = is720 ? Mathf.Max(PpPx(22f), minFs + 6f) : PpPx(22f);
            float ringSz = PpPx(12f);

            for (int i = 0; i < PpMaxBenchChips; i++)
            {
                var chip = _ppBenchChips[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                chip.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                chip.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                chip.style.alignItems = new StyleEnum<Align>(Align.Center);
                chip.style.height = new StyleLength(chipH);
                chip.style.paddingLeft = chip.style.paddingRight = new StyleLength(PpPx(7f));
                chip.style.marginRight = new StyleLength(PpPx(4f));
                chip.style.marginBottom = new StyleLength(PpPx(4f));
                chip.style.backgroundColor = new StyleColor(PpBenchChipBg);
                Round(chip, PpPx(3f));

                var ring = _ppBenchRings[i] = MakePpRingElement(ringSz);
                ring.style.marginRight = new StyleLength(PpPx(5f));
                if (!_ppColCond) ring.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                _ppBenchPos[i] = GoalLabel("", PpFs(8.5f, is720, minFs), PpPosCol, bold: true);
                _ppBenchPos[i].style.marginRight = new StyleLength(PpPx(4.5f));
                _ppBenchName[i] = GoalLabel("", PpFs(11f, is720, minFs), PpTextCol, bold: true);

                chip.Add(ring);
                chip.Add(_ppBenchPos[i]);
                chip.Add(_ppBenchName[i]);
                _ppBenchList.Add(chip);

                _ppBenchPosCache[i] = _ppBenchNameCache[i] = null;
                _ppBenchRingKey[i] = 255;
            }
            _ppBenchBody.Add(_ppBenchList);

            for (int k = 0; k < PpMaxSubLines; k++)
            {
                var sRow = _ppBenchSubRows[k] = new VisualElement { pickingMode = PickingMode.Ignore };
                sRow.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                sRow.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                sRow.style.alignItems = new StyleEnum<Align>(Align.Center);
                sRow.style.marginTop = new StyleLength(PpPx(k == 0 ? 4f : 2.5f));

                var tag = new VisualElement { pickingMode = PickingMode.Ignore };
                tag.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                tag.style.alignItems = new StyleEnum<Align>(Align.Center);
                tag.style.backgroundColor = new StyleColor(PpSubOffBg);
                tag.style.height = new StyleLength(is720 ? Mathf.Max(PpPx(13.5f), minFs + 2f) : PpPx(13.5f));
                tag.style.marginRight = new StyleLength(PpPx(6f));
                tag.style.flexShrink = new StyleFloat(0f);
                Pad(tag, PpPx(3.5f), 0f);
                Round(tag, PpPx(2f));
                tag.Add(MakePpArrowIcon(up: false, PpSubOffFg, tk));
                _ppBenchSubMin[k] = GoalLabel("", PpFs(8.5f, is720, minFs), PpSubOffFg, bold: true);
                tag.Add(_ppBenchSubMin[k]);

                _ppBenchSubOut[k] = GoalLabel("", PpFs(10.5f, is720, minFs), PpSubOffNameCol, bold: true);
                _ppBenchSubRt[k] = GoalLabel("", PpFs(10.5f, is720, minFs), PpSubOffMetaCol, bold: false);
                _ppBenchSubRt[k].style.marginLeft = new StyleLength(PpPx(4.5f));
                var rArr = MakePpRightArrowIcon(PpSubOffMetaCol, tk);
                _ppBenchSubIn[k] = GoalLabel("", PpFs(10.5f, is720, minFs), PpSubOffMetaCol, bold: false);

                sRow.Add(tag);
                sRow.Add(_ppBenchSubOut[k]);
                sRow.Add(_ppBenchSubRt[k]);
                sRow.Add(rArr);
                sRow.Add(_ppBenchSubIn[k]);
                _ppBenchBody.Add(sRow);

                _ppBenchSubMinCache[k] = _ppBenchSubOutCache[k] = _ppBenchSubRtCache[k] = _ppBenchSubInCache[k] = null;
            }

            _ppBenchBox.Add(_ppBenchBody);
            ApplyPpBenchFoldVisual();
            parent.Add(_ppBenchBox);

            // Web-style opponent view toggle strip ('입스위치 선수 기록   ▸ 보기' <-> '브래드포드 선수 기록   ◂ 우리 팀')
            // paddingLeft >= 22 logical px clears InFmMove's 20x20 bottom-left resize handle when hovered.
            _ppOppBar = new VisualElement { pickingMode = PickingMode.Ignore };
            _ppOppBar.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _ppOppBar.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppOppBar.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ppOppBar.style.height = new StyleLength(is720 ? Mathf.Max(PpPx(24f), minFs + 7f) : PpPx(24f));
            _ppOppBar.style.paddingLeft = new StyleLength(Mathf.Max(PpPx(19f), 22f));
            _ppOppBar.style.paddingRight = new StyleLength(PpPx(12f));
            _ppOppBar.style.backgroundColor = new StyleColor(new Color(0f, 0f, 0f, 0.24f));
            _ppOppBar.style.borderTopWidth = new StyleFloat(1f);
            _ppOppBar.style.borderTopColor = new StyleColor(PpBenchRuleCol);

            _ppOppClubLbl = GoalLabel("", PpFs(10.5f, is720, minFs), PpSubtleText, bold: true);
            _ppOppSubLbl = GoalLabel("선수 기록", PpFs(9.5f, is720, minFs), PpGrpCol, bold: false);
            _ppOppSubLbl.style.marginLeft = new StyleLength(PpPx(5f));

            var oppSp = new VisualElement { pickingMode = PickingMode.Ignore };
            oppSp.style.flexGrow = new StyleFloat(1f);

            _ppOppBtn = new VisualElement { pickingMode = PickingMode.Position };
            _ppOppBtn.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            _ppOppBtn.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ppOppBtn.style.backgroundColor = new StyleColor(PpBenchBtnBg);
            _ppOppBtn.style.flexShrink = new StyleFloat(0f);
            Pad(_ppOppBtn, PpPx(6f), PpPx(2f));
            Round(_ppOppBtn, PpPx(3f));

            _ppOppTriLeft = MakePpTriH(right: false, PpAmber, tk);
            _ppOppTriLeft.style.marginRight = new StyleLength(PpPx(4f));
            _ppOppTriLeft.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            _ppOppTriRight = MakePpTriH(right: true, PpSubtleText, tk);
            _ppOppTriRight.style.marginRight = new StyleLength(PpPx(4f));
            _ppOppActionLbl = GoalLabel("보기", PpFs(10f, is720, minFs), PpSubtleText, bold: true);

            _ppOppBtn.Add(_ppOppTriLeft);
            _ppOppBtn.Add(_ppOppTriRight);
            _ppOppBtn.Add(_ppOppActionLbl);

            var oppDown = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(
                new Action<PointerDownEvent>(e => { if (e.button == 0) { e.StopPropagation(); _ppOppToggleAsk = true; } }));
            _ppOppBtn.RegisterCallback(oppDown, TrickleDown.TrickleDown);
            _ppBenchCbs.Add(oppDown);

            _ppOppBar.Add(_ppOppClubLbl);
            _ppOppBar.Add(_ppOppSubLbl);
            _ppOppBar.Add(oppSp);
            _ppOppBar.Add(_ppOppBtn);
            parent.Add(_ppOppBar);

            _ppBenchTitleCache = _ppBenchSubsCache = _ppOppClubCache = _ppOppActionCache = null;
            _ppShowOppStyleState = !_ppShowOpp;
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

        private void ApplyPpBenchFoldVisual()
        {
            if (_ppBenchBox == null) return;
            _ppBenchBox.style.paddingTop = new StyleLength(PpPx(_ppBenchFolded ? 6f : 7f));
            _ppBenchBox.style.paddingBottom = new StyleLength(PpPx(_ppBenchFolded ? 6f : 9f));
            if (_ppBenchBody != null) _ppBenchBody.style.display = new StyleEnum<DisplayStyle>(_ppBenchFolded ? DisplayStyle.None : DisplayStyle.Flex);
            if (_ppBenchToggleLbl != null) _ppBenchToggleLbl.text = _ppBenchFolded ? "펼치기" : "접기";
            if (_ppBenchTriUp != null) _ppBenchTriUp.style.display = new StyleEnum<DisplayStyle>(_ppBenchFolded ? DisplayStyle.None : DisplayStyle.Flex);
            if (_ppBenchTriDn != null) _ppBenchTriDn.style.display = new StyleEnum<DisplayStyle>(_ppBenchFolded ? DisplayStyle.Flex : DisplayStyle.None);
        }

        private void RefreshInFmPpBench(LiveMatch.Detail det, int totalMen, bool viewHome, bool viewOurs, string oppRaw, string ourRaw)
        {
            EnsurePpBenchStateLoaded();
            if (_ppBenchBox == null) return;

            var rawBench = det == null ? null : (viewHome ? det.hBench : det.aBench);
            int benchCount = 0;

            if (rawBench != null)
            {
                for (int i = 0; i < rawBench.Count && benchCount < PpMaxBenchChips; i++)
                {
                    var b = rawBench[i];
                    if (b == null || string.IsNullOrWhiteSpace(b.name)) continue;
                    if (PpIsAlreadyInMen(b.name, totalMen)) continue;

                    if (!_ppBenchFolded)
                    {
                        var chip = _ppBenchChips[benchCount];
                        if (chip.style.display != DisplayStyle.Flex) chip.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.Flex);

                        if (_ppColCond)
                        {
                            int bc = b.cond is int cv && cv > 0 ? cv : 100;
                            ApplyPpFitnessRing(_ppBenchRings[benchCount], ref _ppBenchRingKey[benchCount], bc);
                        }
                        string pos = LiveHub.PosByName(b.name) ?? (b.no is int no && no > 0 ? "#" + ScoreText(no) : "-");
                        SetPpText(_ppBenchPos[benchCount], ref _ppBenchPosCache[benchCount], pos);
                        SetPpText(_ppBenchName[benchCount], ref _ppBenchNameCache[benchCount], PpBenchShortName(b.name, rawBench, totalMen));
                    }
                    benchCount++;
                }
            }

            if (!_ppBenchFolded)
            {
                for (int i = benchCount; i < PpMaxBenchChips; i++)
                {
                    if (_ppBenchChips[i].style.display != DisplayStyle.None)
                        _ppBenchChips[i].style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                }

                for (int k = 0; k < PpMaxSubLines; k++)
                {
                    bool showSub = k < _ppSubPairCount;
                    var sw = showSub ? DisplayStyle.Flex : DisplayStyle.None;
                    if (_ppBenchSubRows[k].style.display != sw) _ppBenchSubRows[k].style.display = new StyleEnum<DisplayStyle>(sw);
                    if (!showSub) continue;

                    var offMan = _ppBuf[_ppSubOffIdx[k]];
                    int onIdx = _ppSubOnIdx[k];
                    string inName = onIdx >= 0 && onIdx < totalMen ? PpShortOutInName(_ppBuf[onIdx].Name) : "";
                    int mn = _ppSubMin[k];

                    SetPpText(_ppBenchSubMin[k], ref _ppBenchSubMinCache[k], mn > 0 ? ScoreText(mn) + "′" : "");
                    SetPpText(_ppBenchSubOut[k], ref _ppBenchSubOutCache[k], PpShortOutInName(offMan.Name));
                    string rtTxt = offMan.Rating > 0f ? offMan.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "";
                    SetPpText(_ppBenchSubRt[k], ref _ppBenchSubRtCache[k], rtTxt);
                    _ppBenchSubRt[k].style.display = new StyleEnum<DisplayStyle>(rtTxt.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None);
                    SetPpText(_ppBenchSubIn[k], ref _ppBenchSubInCache[k], inName);
                }
            }

            bool hasBenchSection = benchCount > 0 || _ppSubPairCount > 0 || viewOurs;
            var boxDisp = hasBenchSection ? DisplayStyle.Flex : DisplayStyle.None;
            if (_ppBenchBox.style.display != boxDisp) _ppBenchBox.style.display = new StyleEnum<DisplayStyle>(boxDisp);

            if (hasBenchSection)
            {
                string titleTxt = benchCount > 0 ? ("후보 " + ScoreText(benchCount)) : "후보";
                SetPpText(_ppBenchTitleLbl, ref _ppBenchTitleCache, titleTxt);

                string subsTxt = FormatPpSubsRemaining(viewOurs, totalMen, _ppBenchFolded);
                SetPpText(_ppBenchSubsLbl, ref _ppBenchSubsCache, subsTxt);
            }

            // Opponent view toggle strip ('입스위치 선수 기록 ▸ 보기' <-> '브래드포드 선수 기록 ◂ 우리 팀')
            if (_ppOppBar != null)
            {
                bool hasOpp = det != null && ((det.mineHome ? det.aMen : det.hMen)?.Count ?? 0) > 0;
                var oppDisp = (hasOpp || _ppShowOpp) ? DisplayStyle.Flex : DisplayStyle.None;
                if (_ppOppBar.style.display != oppDisp) _ppOppBar.style.display = new StyleEnum<DisplayStyle>(oppDisp);

                if (hasOpp || _ppShowOpp)
                {
                    string targetClub = ShortClub(_ppShowOpp ? ourRaw : oppRaw);
                    SetPpText(_ppOppClubLbl, ref _ppOppClubCache, targetClub);
                    SetPpText(_ppOppActionLbl, ref _ppOppActionCache, _ppShowOpp ? "우리 팀" : "보기");

                    if (_ppShowOpp != _ppShowOppStyleState)
                    {
                        _ppShowOppStyleState = _ppShowOpp;
                        _ppOppTriLeft.style.display = new StyleEnum<DisplayStyle>(_ppShowOpp ? DisplayStyle.Flex : DisplayStyle.None);
                        _ppOppTriRight.style.display = new StyleEnum<DisplayStyle>(_ppShowOpp ? DisplayStyle.None : DisplayStyle.Flex);
                        _ppOppActionLbl.style.color = new StyleColor(_ppShowOpp ? PpAmber : PpSubtleText);
                    }
                }
            }
        }

        private string FormatPpSubsRemaining(bool viewOurs, int totalMen, bool folded)
        {
            if (viewOurs)
            {
                LiveMatch.OurSubsSeen(out int left, out int stops);
                if (left >= 0)
                {
                    if (folded || stops < 0)
                        return "교체 " + ScoreText(left) + "장 남음";
                    return "교체 " + ScoreText(left) + "장 · 기회 " + ScoreText(stops) + "번 남음";
                }
            }

            int used = 0;
            for (int i = 0; i < totalMen; i++)
            {
                if (_ppBuf[i].On > 0 || (i >= 11 && _ppBuf[i].Mt > 0)) used++;
            }
            return used > 0 ? ("교체 " + ScoreText(used) + "명") : "";
        }

        private bool PpIsAlreadyInMen(string benchName, int totalMen)
        {
            if (string.IsNullOrWhiteSpace(benchName)) return true;
            string b = benchName.Trim();
            for (int i = 0; i < totalMen; i++)
            {
                if (string.Equals(_ppBuf[i].Name?.Trim(), b, StringComparison.OrdinalIgnoreCase))
                    return true;
            }
            return false;
        }

        private string PpBenchShortName(string rawName, List<LiveMatch.Bench> benchList, int totalMen)
        {
            if (string.IsNullOrWhiteSpace(rawName)) return "";
            string name = rawName.Trim();
            int lastSp = name.LastIndexOf(' ');
            if (lastSp <= 0 || lastSp >= name.Length - 1)
                return name.Length <= 11 ? name : name.Substring(0, 10) + "…";

            string surname = name.Substring(lastSp + 1);
            bool dup = false;
            for (int i = 0; i < totalMen; i++)
            {
                string other = _ppBuf[i].Name?.Trim();
                if (!string.IsNullOrEmpty(other) && !string.Equals(other, name, StringComparison.OrdinalIgnoreCase) && EndsWithSurname(other, surname))
                { dup = true; break; }
            }
            if (!dup && benchList != null)
            {
                for (int i = 0; i < benchList.Count; i++)
                {
                    string other = benchList[i]?.name?.Trim();
                    if (!string.IsNullOrEmpty(other) && !string.Equals(other, name, StringComparison.OrdinalIgnoreCase) && EndsWithSurname(other, surname))
                    { dup = true; break; }
                }
            }
            string res = dup ? (name.Substring(0, 1) + ". " + surname) : surname;
            return res.Length <= 12 ? res : res.Substring(0, 11) + "…";
        }

        private static bool EndsWithSurname(string fullName, string surname)
        {
            int sp = fullName.LastIndexOf(' ');
            string s = sp > 0 && sp < fullName.Length - 1 ? fullName.Substring(sp + 1) : fullName;
            return string.Equals(s, surname, StringComparison.OrdinalIgnoreCase);
        }

        private static string PpShortOutInName(string rawName)
        {
            if (string.IsNullOrWhiteSpace(rawName)) return "";
            string n = rawName.Trim();
            int sp = n.LastIndexOf(' ');
            string s = sp > 0 && sp < n.Length - 1 ? n.Substring(sp + 1) : n;
            return s.Length <= 14 ? s : s.Substring(0, 13) + "…";
        }

        /// <summary>Font-independent ▴ / ▾ triangle icon for the bench fold button.</summary>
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

        /// <summary>Font-independent ▸ / ◂ triangle icon for the opponent toggle button.</summary>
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

        /// <summary>Font-independent → arrow icon for subbed-off summary rows.</summary>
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
            _ppBenchBox = _ppBenchHdr = _ppBenchBody = _ppBenchList = _ppBenchToggleBtn = _ppBenchTriUp = _ppBenchTriDn = null;
            _ppBenchTitleLbl = _ppBenchSubsLbl = _ppBenchToggleLbl = null;
            _ppOppBar = _ppOppBtn = _ppOppTriRight = _ppOppTriLeft = null;
            _ppOppClubLbl = _ppOppSubLbl = _ppOppActionLbl = null;
            _ppBenchTitleCache = _ppBenchSubsCache = _ppOppClubCache = _ppOppActionCache = null;

            for (int i = 0; i < PpMaxBenchChips; i++)
            {
                _ppBenchChips[i] = _ppBenchRings[i] = null;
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
