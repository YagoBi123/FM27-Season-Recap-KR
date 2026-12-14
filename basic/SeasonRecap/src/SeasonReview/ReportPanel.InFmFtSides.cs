using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Threading.Tasks;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;
namespace SeasonReview {
    // ftdesk merge: the 결산만 recap still draws both goal sides + finds the MOM rating (helpers the A-card no longer uses)
    internal sealed partial class ReportPanel {
        // The mover scales the whole document after layout. Keep the cup results readable even at 80%.
        private float _ftCupMinFs;
        private void SyncFtCupFonts()
        {
            float scale = PpPanelScale();
            try {
                float zoom = _ftHolder.style.scale.value.value.x;
                if (zoom >= 0.8f && zoom < 1f) scale *= zoom;
            } catch (Exception) { } // No scale override on older panels.
            float floor = 12f / scale;
            if (_ftCupMinFs == floor) return;
            float num = Mathf.Max(17.5f, floor + 0.5f);
            for (int i = 0; i < FtOthRows; i++) {
                _ftOthHome[i].style.fontSize = _ftOthAway[i].style.fontSize = new StyleLength(Mathf.Max(16.5f, floor));
                _ftOthPk[i].style.fontSize = new StyleLength(Mathf.Max(15f, floor));
                _ftOthScore[i].style.fontSize = new StyleLength(num);
                _ftOthScore[i].style.minWidth = new StyleLength(Mathf.Ceil(2.8f * num) + 8f); // Minimum only. Wider text sizes itself.
            }
            _ftCupMinFs = floor;
        }

        private void RebuildFtSidesDom(VisualElement host, InFmLook look, Color edge, bool mineHome, string homeClub, string awayClub,
            List<FtGoalRow> hGoals, List<FtGoalRow> aGoals, List<string> hReds, List<string> aReds)
        {
            host.Clear();
            var cols = MakeFtRow(); cols.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
            cols.Add(BuildFtSideCol(look, mineHome ? edge : OppClubRing(look), ShortClub(homeClub), mineHome, hGoals, hReds, 10f));
            cols.Add(BuildFtSideCol(look, mineHome ? OppClubRing(look) : edge, ShortClub(awayClub), !mineHome, aGoals, aReds, 0f));
            host.Add(cols);
        }

        private VisualElement BuildFtSideCol(InFmLook look, Color barCol, string club, bool ours, List<FtGoalRow> goals, List<string> reds, float mr)
        {
            float minFs = 12f / PpPanelScale();
            var col = MakeFtCol();
            col.style.flexGrow = col.style.flexShrink = new StyleFloat(1f); col.style.flexBasis = new StyleLength(0f); col.style.minWidth = new StyleLength(0f);
            if (mr > 0f) col.style.marginRight = new StyleLength(mr);
            var hdr = MakeFtRow(); hdr.style.marginBottom = new StyleLength(4f);
            var mark = new VisualElement { pickingMode = PickingMode.Ignore };
            mark.style.width = new StyleLength(3f); mark.style.height = new StyleLength(13f); mark.style.marginRight = new StyleLength(6f); mark.style.flexShrink = new StyleFloat(0f);
            mark.style.backgroundColor = new StyleColor(barCol); Round(mark, 1.5f);
            Color mainCol = ours ? look.Text : Color.Lerp(look.Text, look.Dim, 0.36f);
            hdr.Add(mark); hdr.Add(GoalLabel(club, Mathf.Max(15f, minFs), ours ? look.Text : look.Dim, bold: ours)); col.Add(hdr);

            if (goals.Count == 0) col.Add(GoalLabel("—", Mathf.Max(15f, minFs), look.Dim, bold: false));
            else
            {
                int show = goals.Count > 6 ? 5 : goals.Count;
                for (int i = 0; i < show; i++)
                {
                    var g = GoalLabel(goals[i].Main, Mathf.Max(14.5f, minFs), mainCol, bold: ours); AllowWrap(g);
                    if (i > 0) g.style.marginTop = new StyleLength(3f);
                    col.Add(g);
                    if (!string.IsNullOrEmpty(goals[i].Assist))
                    {
                        var a = GoalLabel(goals[i].Assist, Mathf.Max(13.5f, minFs), look.Dim, bold: false); AllowWrap(a);
                        a.style.marginLeft = new StyleLength(8f); col.Add(a);
                    }
                }
                if (goals.Count > 6)
                {
                    var more = GoalLabel("+" + ScoreText(goals.Count - 5) + "골", Mathf.Max(14.5f, minFs), look.Accent, bold: true);
                    more.style.marginTop = new StyleLength(3f); col.Add(more);
                }
            }
            for (int i = 0; i < reds.Count; i++)
            {
                var rRow = MakeFtRow(); rRow.style.marginTop = new StyleLength(i == 0 ? 5f : 2f);
                var rc = new VisualElement { pickingMode = PickingMode.Ignore };
                rc.style.width = new StyleLength(8f); rc.style.height = new StyleLength(11f); rc.style.marginRight = new StyleLength(5f); rc.style.flexShrink = new StyleFloat(0f);
                rc.style.backgroundColor = new StyleColor(look.CancelEdge); Round(rc, 1.5f);
                var rl = GoalLabel(reds[i], Mathf.Max(13.5f, minFs), look.CancelEdge, bold: false); AllowWrap(rl);
                rRow.Add(rc); rRow.Add(rl); col.Add(rRow);
            }
            return col;
        }

        private static double? FindManRating(List<LiveMatch.Man> h, List<LiveMatch.Man> a, string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return null;
            for (int s = 0; s < 2; s++)
            {
                var list = s == 0 ? h : a;
                if (list == null) continue;
                for (int i = 0; i < list.Count; i++)
                    if (list[i] != null && string.Equals(list[i].name, name, StringComparison.OrdinalIgnoreCase)) return list[i].rating;
            }
            return null;
        }
    }
}
