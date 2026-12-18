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
        private EventCallback<GeometryChangedEvent> _ftPitchResize;
        private const float FtPassH = 220f;

        private void WireFtPassTabs()
        {
            if (_ftTabsWired || _ftTabDeskLbl == null || _ftTabPassLbl == null) return;
            _ftTabsWired = true;
            void Wire(Label l, int idx)
            {
                l.pickingMode = PickingMode.Position;
                var down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(
                    InFmCost.Bind<PointerDownEvent>(_ => { _ftTabIdx = idx; _ftNextLook = DateTime.MinValue; }));
                l.RegisterCallback(down, TrickleDown.TrickleDown);
                _ftTabKeep.Add(down);
            }
            Try(() => { Wire(_ftTabDeskLbl, 0); Wire(_ftTabPassLbl, 1); });
        }

        private static void StyleFtCompactTabPill(Label lbl, bool active, InFmLook look)
        {
            if (lbl == null) return;
            var fill = active ? look.Accent : look.Cell;
            var ink = active ? look.OnAccent : look.Dim;
            lbl.style.backgroundColor = new StyleColor(fill);
            lbl.style.color = new StyleColor(ink);
        }

        private void TickFtPassPane(InFmLook look, Color edge)
        {
            WireFtPassTabs();
            StyleFtCompactTabPill(_ftTabDeskLbl, _ftTabIdx == 0, look);
            StyleFtCompactTabPill(_ftTabPassLbl, _ftTabIdx == 1, look);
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
            _ftPitchResize = null;
            var head = MakeFtRow();
            head.style.marginBottom = new StyleLength(FtPx(5f));
            head.Add(GoalLabel("우리 패스맵", bodyFs, look.Text, bold: true));
            var sub = GoalLabel("평균 위치 · 굵은 선일수록 잦은 패스", tagFs, look.Dim, bold: false);
            sub.style.flexGrow = sub.style.flexShrink = new StyleFloat(1f);
            sub.style.marginLeft = new StyleLength(FtPx(8f));
            head.Add(sub);
            head.Add(MakeFtIconImg(_ftTexArrowGold, FtPx(11f), FtPx(9f), FtPx(4f), FtPx(3f)));
            head.Add(GoalLabel("공격 방향", tagFs, look.Accent, bold: true));
            _ftPassPane.Add(head);

            var pitch = new VisualElement { pickingMode = PickingMode.Ignore };
            pitch.style.width = new StyleLength(Length.Percent(100f));
            pitch.style.flexGrow = pitch.style.flexShrink = new StyleFloat(1f);
            pitch.style.height = new StyleLength(passH);
            pitch.style.backgroundColor = new StyleColor(look.Cell);
            pitch.style.borderTopWidth = pitch.style.borderBottomWidth = pitch.style.borderLeftWidth = pitch.style.borderRightWidth = new StyleFloat(1f);
            Color lineC = look.Divider;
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
            // Pitch markings follow the container. Labels, line weights and discs remain isotropic.
            void Mark(float x, float y, float w, float h)
            {
                var rule = Abs(0, 0, 1, 1, lineC);
                rule.style.left = new StyleLength(Length.Percent(x));
                rule.style.top = new StyleLength(Length.Percent(y));
                if (w > 0) rule.style.width = new StyleLength(Length.Percent(w));
                if (h > 0) rule.style.height = new StyleLength(Length.Percent(h));
            }
            Mark(50, 0, 0, 100);
            Mark(0, 21, 15.7f, 0); Mark(0, 79, 15.7f, 0); Mark(15.7f, 21, 0, 58);
            Mark(84.3f, 21, 15.7f, 0); Mark(84.3f, 79, 15.7f, 0); Mark(84.3f, 21, 0, 58);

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
            var strokes = new List<(VisualElement Bar, Vector2 A, Vector2 B, float Thickness)>(links.Count);
            var dots = new List<(VisualElement Disc, Label Caption, Vector2 At, float NameW)>(at.Count);
            Color linkInk = look.Accent;
            foreach (var (a, b, w) in links)
            {
                Vector2 d = b - a;
                float len = d.magnitude;
                if (len < 4f) continue;
                float th = FtPx(1f + 3.0f * w);
                var ln = Abs(a.x, a.y - th / 2f, len, th, new Color(linkInk.r, linkInk.g, linkInk.b, 0.24f + 0.52f * w));
                strokes.Add((ln, a, b, th));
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
                var circle = Abs(c.x - dot / 2f, c.y - dot / 2f, dot, dot, look.Bg);
                Round(circle, dot / 2f);
                circle.style.borderTopWidth = circle.style.borderBottomWidth = circle.style.borderLeftWidth = circle.style.borderRightWidth = new StyleFloat(FtPx(2f));
                circle.style.borderTopColor = circle.style.borderBottomColor = circle.style.borderLeftColor = circle.style.borderRightColor = new StyleColor(look.Accent);
                circle.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => circle.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                var no = GoalLabel(ScoreText(p.No), tagFs, look.Text, bold: true);
                Try(() => no.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                circle.Add(no);

                string nm = FtSurnameOrShort(p.Name ?? "");
                var name = GoalLabel(nm, tagFs, look.Text, bold: false);
                name.style.position = new StyleEnum<Position>(Position.Absolute);
                float floor = is720 ? minFs : tagFs * .70f;
                float em = R3Em(nm) + .75f;
                float nw = Mathf.Min(passW, Mathf.Max(FtPx(92f), em * floor));
                name.style.left = new StyleLength(Mathf.Clamp(c.x - nw * 0.5f, 0f, passW - nw));
                name.style.width = new StyleLength(nw);
                R3FitText(name, tagFs, floor, nw, em);
                name.style.top = new StyleLength(Mathf.Min(c.y + dot / 2f + 1f, passH - tagFs - 3f));
                Try(() => name.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.UpperCenter));
                name.pickingMode = PickingMode.Ignore;
                pitch.Add(name);
                dots.Add((circle, name, c, nw));
            }
            // Geometry only. The existing snapshot selects players and links once. Edge
            // drags reuse the same visuals, including after switching desk / map tabs.
            float nameW = FtPx(92);
            _ftPitchResize = DelegateSupport.ConvertDelegate<EventCallback<GeometryChangedEvent>>(InFmCost.Bind<GeometryChangedEvent>(e =>
            {
                var bounds = e.newRect;
                if (bounds.width < nameW || bounds.height < dot * 2f) return;
                // Keep an unscaled inset for the disc radius and the bottom name line.
                float inset = Mathf.Max(padIn, dot * .5f + 1f);
                float x = (bounds.width - 2f * inset) / (passW - 2f * padIn);
                float y = (bounds.height - 2f * inset - tagFs - 4f) / (passH - 2.1f * padIn);
                if (!(x > 0f && y > 0f)) return;
                for (int i = 0; i < strokes.Count; i++)
                {
                    var ln = strokes[i];
                    float dx = (ln.B.x - ln.A.x) * x, dy = (ln.B.y - ln.A.y) * y;
                    var style = ln.Bar.style;
                    style.left = inset + (ln.A.x - padIn) * x;
                    style.top = inset + (ln.A.y - padIn) * y - ln.Thickness * .5f;
                    style.width = Mathf.Sqrt(dx * dx + dy * dy);
                    try { style.rotate = new StyleRotate(new Rotate(new Angle(Mathf.Atan2(dy, dx) * Mathf.Rad2Deg, AngleUnit.Degree))); }
                    catch (Exception) { style.width = 0f; } // Do not display a false horizontal link on older interop.
                }
                for (int i = 0; i < dots.Count; i++)
                {
                    var p = dots[i];
                    float cx = inset + (p.At.x - padIn) * x;
                    float cy = inset + (p.At.y - padIn) * y;
                    p.Disc.style.left = cx - dot * .5f; p.Disc.style.top = cy - dot * .5f;
                    float captionW = Mathf.Min(p.NameW, bounds.width);
                    p.Caption.style.width = captionW;
                    p.Caption.style.left = Mathf.Clamp(cx - captionW * .5f, 0f, bounds.width - captionW);
                    p.Caption.style.top = Mathf.Min(cy + dot * .5f + 1f, bounds.height - tagFs - 3f);
                }
            }));
            pitch.RegisterCallback(_ftPitchResize, TrickleDown.NoTrickleDown);
            _ftPassPane.Add(pitch);
            if (us.Thirds != null && us.Thirds.Length == 3 && (us.Thirds[0] != null || us.Thirds[1] != null || us.Thirds[2] != null))
            {
                string T(int? v) => v is int n ? ScoreText(n) : "–";
                var foot = GoalLabel("패스 성공  수비 진영 " + T(us.Thirds[0]) + " · 중원 " + T(us.Thirds[1]) + " · 공격 진영 " + T(us.Thirds[2]), bodyFs, look.Dim, bold: true);
                foot.style.marginTop = new StyleLength(FtPx(5f));
                _ftPassPane.Add(foot);
            }
        }
    }
}
