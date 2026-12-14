using System;
using System.Collections.Generic;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // ft-passmap-v2 (55 ftdesk3): compact pass-map tab strip tucked under the A+ header/goals band, zero missing glyphs.
    internal sealed partial class ReportPanel
    {
        private static bool HasPassMapTab() => PassMap.TryGet(out _);
        private readonly List<object> _ftTabKeep = new List<object>();
        private string _ftPassKey;
        private bool _ftTabsWired;
        private const float FtPassH = 220f;

        private void WireFtPassTabs()
        {
            if (_ftTabsWired || _ftTabDeskLbl == null || _ftTabPassLbl == null) return;
            _ftTabsWired = true;
            void Wire(Label l, int idx)
            {
                l.pickingMode = PickingMode.Position;
                var down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(
                    new Action<PointerDownEvent>(_ => { _ftTabIdx = idx; _ftNextLook = DateTime.MinValue; }));
                l.RegisterCallback(down, TrickleDown.TrickleDown);
                _ftTabKeep.Add(down);
            }
            Try(() => { Wire(_ftTabDeskLbl, 0); Wire(_ftTabPassLbl, 1); });
        }

        private static void StyleFtCompactTabPill(Label lbl, bool active, bool light)
        {
            if (lbl == null) return;
            Color gold = Pc(242, 177, 52);
            if (active)
            {
                lbl.style.backgroundColor = new StyleColor(gold);
                lbl.style.color = new StyleColor(Pc(20, 16, 10));
            }
            else
            {
                lbl.style.backgroundColor = new StyleColor(light ? new Color(0f, 0f, 0f, 0.07f) : Pc(30, 32, 37));
                lbl.style.color = new StyleColor(light ? new Color(0.32f, 0.34f, 0.38f, 1f) : Pc(154, 160, 168));
            }
        }

        private void TickFtPassPane(InFmLook look, Color edge)
        {
            WireFtPassTabs();
            StyleFtCompactTabPill(_ftTabDeskLbl, _ftTabIdx == 0, look.Light);
            StyleFtCompactTabPill(_ftTabPassLbl, _ftTabIdx == 1, look.Light);
            if (_ftPassPane == null || !PassMap.TryGet(out var pm) || pm?.Us?.Players == null) return;
            if (pm.Key == _ftPassKey) return;
            _ftPassKey = pm.Key;
            Try(() => BuildFtPassPane(look, edge, pm.Us));
        }

        private void BuildFtPassPane(InFmLook look, Color edge, PassMapSide us)
        {
            EnsureFtPixelIcons();
            bool is720 = PpPanelScale() < 0.74f;
            float minFs = 12f / PpPanelScale();
            float tagFs = FtFs(11f, is720, minFs);
            float bodyFs = FtFs(12.5f, is720, minFs);
            float passW = FtCardWidth - FtPx(28f);
            float passH = Mathf.Max(FtPx(FtPassH), minFs * 13.0f);

            _ftPassPane.Clear();
            var head = MakeFtRow();
            head.style.marginBottom = new StyleLength(FtPx(5f));
            head.Add(GoalLabel("우리 패스맵", bodyFs, look.Light ? look.Text : Pc(237, 237, 237), bold: true));
            var sub = GoalLabel("평균 위치 · 굵은 선 = 자주 주고받음 ·", tagFs, Pc(141, 146, 154), bold: false);
            sub.style.marginLeft = new StyleLength(FtPx(8f));
            head.Add(sub);
            head.Add(MakeFtIconImg(_ftTexArrowGold, FtPx(11f), FtPx(9f), FtPx(4f), FtPx(3f)));
            head.Add(GoalLabel("공격 방향", tagFs, Pc(141, 146, 154), bold: false));
            _ftPassPane.Add(head);

            var pitch = new VisualElement { pickingMode = PickingMode.Ignore };
            pitch.style.width = new StyleLength(passW);
            pitch.style.height = new StyleLength(passH);
            pitch.style.backgroundColor = new StyleColor(look.Light ? new Color(0.90f, 0.94f, 0.90f, 1f) : new Color(0.09f, 0.14f, 0.11f, 1f));
            pitch.style.borderTopWidth = pitch.style.borderBottomWidth = pitch.style.borderLeftWidth = pitch.style.borderRightWidth = new StyleFloat(1f);
            Color lineC = look.Light ? new Color(0f, 0f, 0f, 0.14f) : new Color(1f, 1f, 1f, 0.12f);
            pitch.style.borderTopColor = pitch.style.borderBottomColor = pitch.style.borderLeftColor = pitch.style.borderRightColor = new StyleColor(lineC);
            Round(pitch, FtPx(4f));
            pitch.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);

            VisualElement Abs(float x, float y, float w, float h, Color c)
            {
                var e = new VisualElement { pickingMode = PickingMode.Ignore };
                e.style.position = new StyleEnum<Position>(Position.Absolute);
                e.style.left = new StyleLength(x); e.style.top = new StyleLength(y);
                e.style.width = new StyleLength(w); e.style.height = new StyleLength(h);
                e.style.backgroundColor = new StyleColor(c);
                pitch.Add(e);
                return e;
            }
            Abs(passW / 2f - 0.5f, 0f, 1f, passH, lineC);
            Abs(0f, passH * 0.21f, passW * 0.157f, 1f, lineC);
            Abs(0f, passH * 0.79f, passW * 0.157f, 1f, lineC);
            Abs(passW * 0.157f, passH * 0.21f, 1f, passH * 0.58f, lineC);
            Abs(passW * 0.843f, passH * 0.21f, passW * 0.157f, 1f, lineC);
            Abs(passW * 0.843f, passH * 0.79f, passW * 0.157f, 1f, lineC);
            Abs(passW * 0.843f, passH * 0.21f, 1f, passH * 0.58f, lineC);

            float padIn = FtPx(14f);
            var at = new Dictionary<int, Vector2>();
            foreach (var p in us.Players)
                if (p != null) at[p.No] = new Vector2(padIn + p.X * (passW - padIn * 2f), padIn + p.Y * (passH - padIn * 2.1f));
            var seen = new HashSet<long>();
            var links = new List<(Vector2 a, Vector2 b, float w)>();
            foreach (var p in us.Players)
            {
                if (p?.Links == null || !at.TryGetValue(p.No, out var a)) continue;
                foreach (var l in p.Links)
                {
                    if (l.Weight < 0.2f || !at.TryGetValue(l.No, out var b)) continue;
                    long k = Math.Min(p.No, l.No) * 1000L + Math.Max(p.No, l.No);
                    if (!seen.Add(k)) continue;
                    links.Add((a, b, l.Weight));
                }
            }
            links.Sort((x, y) => y.w.CompareTo(x.w));
            if (links.Count > 14) links.RemoveRange(14, links.Count - 14);
            foreach (var (a, b, w) in links)
            {
                Vector2 d = b - a;
                float len = d.magnitude;
                if (len < 4f) continue;
                float th = FtPx(1f + 3.0f * w);
                var ln = Abs(a.x, a.y - th / 2f, len, th, new Color(0.949f, 0.694f, 0.204f, 0.24f + 0.52f * w));
                float deg = Mathf.Atan2(d.y, d.x) * Mathf.Rad2Deg;
                Try(() =>
                {
                    ln.style.transformOrigin = new StyleTransformOrigin(new TransformOrigin(Length.Percent(0f), Length.Percent(50f), 0f));
                    ln.style.rotate = new StyleRotate(new Rotate(new Angle(deg, AngleUnit.Degree)));
                });
            }
            float dot = Mathf.Max(FtPx(22f), minFs * 1.55f);
            foreach (var p in us.Players)
            {
                if (p == null || !at.TryGetValue(p.No, out var c)) continue;
                var circle = Abs(c.x - dot / 2f, c.y - dot / 2f, dot, dot, look.Light ? Color.white : new Color(0.08f, 0.09f, 0.11f, 1f));
                Round(circle, dot / 2f);
                circle.style.borderTopWidth = circle.style.borderBottomWidth = circle.style.borderLeftWidth = circle.style.borderRightWidth = new StyleFloat(FtPx(2f));
                circle.style.borderTopColor = circle.style.borderBottomColor = circle.style.borderLeftColor = circle.style.borderRightColor = new StyleColor(Pc(242, 177, 52));
                circle.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => circle.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                var no = GoalLabel(ScoreText(p.No), tagFs, look.Light ? look.Text : Color.white, bold: true);
                Try(() => no.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                circle.Add(no);

                string nm = FtSurnameOrShort(p.Name ?? "");
                var name = GoalLabel(nm, tagFs, Pc(207, 210, 216), bold: false);
                name.style.position = new StyleEnum<Position>(Position.Absolute);
                float nw = FtPx(92f);
                name.style.left = new StyleLength(Mathf.Clamp(c.x - nw * 0.5f, 0f, passW - nw));
                name.style.width = new StyleLength(nw);
                name.style.top = new StyleLength(Mathf.Min(c.y + dot / 2f + 1f, passH - tagFs - 3f));
                Try(() => name.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.UpperCenter));
                name.pickingMode = PickingMode.Ignore;
                pitch.Add(name);
            }
            _ftPassPane.Add(pitch);
            if (us.Thirds != null && us.Thirds.Length == 3 && (us.Thirds[0] != null || us.Thirds[1] != null || us.Thirds[2] != null))
            {
                string T(int? v) => v is int n ? ScoreText(n) : "–";
                var foot = GoalLabel("패스 성공  수비 진영 " + T(us.Thirds[0]) + " · 중원 " + T(us.Thirds[1]) + " · 공격 진영 " + T(us.Thirds[2]), bodyFs, Pc(141, 146, 154), bold: true);
                foot.style.marginTop = new StyleLength(FtPx(5f));
                _ftPassPane.Add(foot);
            }
        }
    }
}
