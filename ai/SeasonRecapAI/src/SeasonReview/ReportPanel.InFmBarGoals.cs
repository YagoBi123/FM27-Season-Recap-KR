using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// bar-goals-v1 (jacob 12-14 15:47 '골넣으면 왼쪽위 나오는 정보도 원래랑 똑같이' · 시안 ②): with our board on FM's spot, FM's own
    /// goal lines under its board are gone too → a small 먹빛 list under our board: minute · scorer (assist) · 시즌 N호 for ours,
    /// the other side dimmed. Never ahead of the board's own (spoiler-held) score. Off with '-bargoals' or when both boards show.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const int BgMaxRows = 5;
        private VisualElement _bgList;
        private readonly VisualElement[] _bgRow = new VisualElement[BgMaxRows];
        private readonly Label[] _bgMin = new Label[BgMaxRows], _bgWho = new Label[BgMaxRows], _bgAst = new Label[BgMaxRows], _bgSea = new Label[BgMaxRows];
        private string _bgSig;
        private DateTime _bgNext = DateTime.MinValue;
        private readonly List<(int Ord, bool Home, bool Og, bool Pen, string Min, string Who, string Full, string Ast)> _bgBuf = new(16);

        private void BuildBarGoals(VisualElement holder, InFmLook look)
        {
            _bgSig = null; _bgList = null;
            if (holder == null || !InFmExtraOn("bargoals")) return;
            var l = new VisualElement { pickingMode = PickingMode.Ignore };
            l.style.display = DisplayStyle.None;
            l.style.flexDirection = FlexDirection.Column;
            l.style.marginTop = new StyleLength(3f);
            l.style.paddingTop = l.style.paddingBottom = new StyleLength(3f);
            l.style.paddingLeft = l.style.paddingRight = new StyleLength(8f);
            l.style.minWidth = new StyleLength(220f);
            l.style.maxWidth = new StyleLength(360f);
            var bg = look.Bg; bg.a = Mathf.Max(bg.a, 0.96f);
            l.style.backgroundColor = new StyleColor(bg);
            l.style.borderTopWidth = l.style.borderBottomWidth = l.style.borderLeftWidth = l.style.borderRightWidth = new StyleFloat(1f);
            l.style.borderTopColor = l.style.borderBottomColor = l.style.borderLeftColor = l.style.borderRightColor = new StyleColor(look.Border);
            bool family = look.Id == "muk";
            Round(l, family ? 8f : 3f);
            float fs = FloorPx(14f), fsS = FloorPx(12.5f);
            for (int r = 0; r < BgMaxRows; r++)
            {
                var row = new VisualElement { pickingMode = PickingMode.Ignore };
                row.style.flexDirection = FlexDirection.Row; row.style.alignItems = Align.Center; row.style.height = new StyleLength(fs + 7f);
                row.style.display = DisplayStyle.None;
                _bgMin[r] = GoalLabel("", fs, look.Accent, bold: true); _bgMin[r].style.minWidth = new StyleLength(fs * 2.6f);
                _bgWho[r] = GoalLabel("", fs, look.Text, bold: true); _bgWho[r].style.flexShrink = 1f; _bgWho[r].style.overflow = Overflow.Hidden; Try(() => _bgWho[r].style.textOverflow = TextOverflow.Ellipsis); _bgWho[r].style.whiteSpace = WhiteSpace.NoWrap;   // Fable S-4
                _bgAst[r] = GoalLabel("", fsS, look.Dim, bold: false); _bgAst[r].style.flexShrink = 1f; _bgAst[r].style.overflow = Overflow.Hidden; Try(() => _bgAst[r].style.textOverflow = TextOverflow.Ellipsis); _bgAst[r].style.whiteSpace = WhiteSpace.NoWrap; _bgAst[r].style.marginLeft = new StyleLength(5f);
                var sp = new VisualElement { pickingMode = PickingMode.Ignore }; sp.style.flexGrow = 1f; sp.style.minWidth = new StyleLength(10f);
                _bgSea[r] = GoalLabel("", fsS, look.Dim, bold: false);
                if (family)
                {
                    _bgMin[r].style.backgroundColor = new StyleColor(Set51.Cell);
                    _bgMin[r].style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                    _bgMin[r].style.marginRight = new StyleLength(6f);
                    _bgMin[r].style.flexShrink = new StyleFloat(0f);
                    Round(_bgMin[r], 4f);
                    _bgSea[r].style.color = new StyleColor(Set51.Gold);
                }
                row.Add(_bgMin[r]); row.Add(_bgWho[r]); row.Add(_bgAst[r]); row.Add(sp); row.Add(_bgSea[r]);
                _bgRow[r] = row; l.Add(row);
            }
            _bgList = l; holder.Add(l);
        }

        private void ClearBarGoalRefs()
        {
            _bgList = null; _bgSig = null;
            for (int r = 0; r < BgMaxRows; r++) { _bgRow[r] = null; _bgMin[r] = _bgWho[r] = _bgAst[r] = _bgSea[r] = null; }
        }

        /// <summary>Called from the bar tick while the board shows; cheap (every 0.5 s, text written only when the list changes).</summary>
        private void TickBarGoals(DateTime now, bool mineHome, int shownH, int shownA, float boxScale)
        {
            if (_bgList == null || now < _bgNext) return;
            _bgNext = now.AddMilliseconds(500);
            bool want = _barVisible && _fmBoard != "both" && (shownH > 0 || shownA > 0) && (InFmCfg.HasJson ? InFmCfg.GetStr("bar", "goals", "off") == "on" : _infmNamed.Contains("bargoals"))   /* bargoals-off-v1 (jacob 12-14 16:15 '득점자 나오는건 안해도될듯'): default off, code kept */;
            var d = want ? LiveMatch.MatchNow : null;
            if (d == null) { if (_bgList.style.display != DisplayStyle.None) _bgList.style.display = DisplayStyle.None; _bgSig = null; return; }

            CollectBarGoals(d);
            var look = ResolveBarSkinLook(ActiveBarSkin);
            // never ahead of the board: per side only as many goals as the (spoiler-held) score shows
            int keepH = Math.Max(0, shownH), keepA = Math.Max(0, shownA), nH = 0, nA = 0;
            for (int i = 0; i < _bgBuf.Count; i++)
            {
                bool h = _bgBuf[i].Home;
                if (h ? ++nH > keepH : ++nA > keepA) { _bgBuf.RemoveAt(i); i--; if (h) nH--; else nA--; }
            }
            if (_bgBuf.Count == 0) { if (_bgList.style.display != DisplayStyle.None) _bgList.style.display = DisplayStyle.None; _bgSig = null; return; }

            var sb = new System.Text.StringBuilder(64);
            for (int i = 0; i < _bgBuf.Count; i++) sb.Append(_bgBuf[i].Ord).Append(_bgBuf[i].Home ? 'h' : 'a').Append(_bgBuf[i].Who).Append('|').Append(_bgBuf[i].Ast).Append(';');
            string sig = sb.ToString();
            if (sig != _bgSig)
            {
                _bgSig = sig;
                int start = Math.Max(0, _bgBuf.Count - BgMaxRows);
                var seen = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
                for (int i = 0; i < start; i++) if (!_bgBuf[i].Og && _bgBuf[i].Home == mineHome) { seen.TryGetValue(_bgBuf[i].Full, out int k); seen[_bgBuf[i].Full] = k + 1; }
                for (int r = 0; r < BgMaxRows; r++)
                {
                    int i = start + r;
                    if (i >= _bgBuf.Count) { _bgRow[r].style.display = DisplayStyle.None; continue; }
                    var g = _bgBuf[i]; bool ours = g.Home == mineHome;
                    _bgRow[r].style.display = DisplayStyle.Flex;
                    _bgMin[r].text = g.Min;
                    _bgMin[r].style.color = new StyleColor(ours ? (look.Id == "muk" ? Set51.Mint : look.Accent) : look.Dim);
                    _bgWho[r].text = g.Who + (g.Og ? " (자책)" : g.Pen ? " (P)" : "");
                    _bgWho[r].style.color = new StyleColor(ours ? look.Text : look.Dim);
                    _bgAst[r].text = g.Ast.Length > 0 ? "(" + g.Ast + ")" : "";
                    string sea = "";
                    if (ours && !g.Og)
                    {
                        seen.TryGetValue(g.Full, out int k); k++; seen[g.Full] = k;
                        var pre = LiveHub.SeasonByName(g.Full);
                        if (pre is { } p && p.Goals >= 0) sea = "시즌 " + (p.Goals + k) + "호";
                    }
                    _bgSea[r].text = sea;
                }
                if (_bgList.style.display != DisplayStyle.Flex) _bgList.style.display = DisplayStyle.Flex;
            }
            // the board itself is drawn scaled (thin header ×1.12 / size setting) without moving what comes under it
            try { float bh = _barBox?.layout.height ?? 0f; float mt = 3f + (float.IsNaN(bh) ? 0f : Mathf.Max(0f, bh * (boxScale - 1f))); _bgList.style.marginTop = new StyleLength(mt); } catch (Exception) { }
        }

        /// <summary>Both sides' goals in time order (own goals on the side that got them), same side rules as the FT card.</summary>
        private void CollectBarGoals(LiveMatch.Detail d)
        {
            _bgBuf.Clear();
            for (int side = 0; side < 2; side++)
            {
                bool srcHome = side == 0;
                var list = srcHome ? d.hInc : d.aInc; if (list == null) continue;
                var ownMen = srcHome ? d.hMen : d.aMen; var ownBench = srcHome ? d.hBench : d.aBench;
                var oppMen = srcHome ? d.aMen : d.hMen; var oppBench = srcHome ? d.aBench : d.hBench;
                for (int i = 0; i < list.Count; i++)
                {
                    var inc = list[i]; if (inc == null || string.IsNullOrWhiteSpace(inc.p)) continue;
                    int kind = LiveMatch.GoalIncidentKind(inc.type); if (kind != 1 && kind != 2) continue;
                    bool forHome = kind == 1 ? srcHome : (LiveMatch.SideHasPlayer(oppMen, oppBench, inc.p) ? srcHome : !LiveMatch.SideHasPlayer(ownMen, ownBench, inc.p) && !srcHome);
                    if (kind == 2 && LiveMatch.SideHasPlayer(d.hMen, d.hBench, inc.p)) forHome = false;
                    else if (kind == 2 && LiveMatch.SideHasPlayer(d.aMen, d.aBench, inc.p)) forHome = true;
                    bool pen = kind == 1 && (LiveMatch.IsPenaltyGoalText(inc.type) || ScorerMarkedPen(d.scorers, inc.p, inc.time));
                    int m = FirstMinuteNumber(inc.time), plus = inc.time?.IndexOf('+') ?? -1;
                    int ord = Math.Max(0, m) * 100 + (plus > 0 ? Math.Max(0, FirstMinuteNumber(inc.time.Substring(plus + 1))) : 0);
                    string ast = kind == 1 && !pen && !string.IsNullOrWhiteSpace(inc.p2) && !string.Equals(inc.p2.Trim(), inc.p.Trim(), StringComparison.OrdinalIgnoreCase) ? ShortPerson(inc.p2) : "";
                    _bgBuf.Add((ord * 4 + side, forHome, kind == 2, pen, FormatMinute(inc.time), ShortPerson(inc.p), inc.p.Trim(), ast));
                }
            }
            _bgBuf.Sort((a, b) => a.Ord.CompareTo(b.Ord));
        }
    }
}
