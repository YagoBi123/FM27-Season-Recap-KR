using System;
using System.Collections.Generic;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;
namespace SeasonReview {
    // ft-passmap-v1 (jacob 12-14 15:09 'A + 패스맵 탭'): the FT card's second tab draws GPT-38's PassMap snapshot
    // (our average positions + the strongest pass links + passes completed per third). Built once per match key.
    internal sealed partial class ReportPanel {
        private static bool HasPassMapTab() => PassMap.TryGet(out _);
        private readonly List<object> _ftTabKeep = new List<object>();
        private string _ftPassKey;
        private bool _ftTabsWired;
        private const float FtPassW = 560f, FtPassH = 232f;

        private void WireFtPassTabs()
        {
            if (_ftTabsWired || _ftTabDeskLbl == null || _ftTabPassLbl == null) return;
            _ftTabsWired = true;
            void Wire(Label l, int idx)
            {
                l.pickingMode = PickingMode.Position;
                var down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(new Action<PointerDownEvent>(_ => { _ftTabIdx = idx; _ftNextLook = DateTime.MinValue; }));
                l.RegisterCallback(down, TrickleDown.TrickleDown); _ftTabKeep.Add(down);
            }
            Try(() => { Wire(_ftTabDeskLbl, 0); Wire(_ftTabPassLbl, 1); });
        }

        private void TickFtPassPane(InFmLook look, Color edge)
        {
            WireFtPassTabs();
            if (_ftTabDeskLbl != null) { StyleWebMinPill(_ftTabDeskLbl, look, _ftTabIdx == 0); _ftTabDeskLbl.style.color = new StyleColor(_ftTabIdx == 0 ? look.Accent : look.Dim); }
            if (_ftTabPassLbl != null) { StyleWebMinPill(_ftTabPassLbl, look, _ftTabIdx == 1); _ftTabPassLbl.style.color = new StyleColor(_ftTabIdx == 1 ? look.Accent : look.Dim); }
            if (_ftPassPane == null || !PassMap.TryGet(out var pm) || pm?.Us?.Players == null) return;
            if (pm.Key == _ftPassKey) return;
            _ftPassKey = pm.Key;
            Try(() => BuildFtPassPane(look, edge, pm.Us));
        }

        private void BuildFtPassPane(InFmLook look, Color edge, PassMapSide us)
        {
            float minFs = 12f / PpPanelScale();
            _ftPassPane.Clear();
            var head = MakeFtRow(); head.style.marginBottom = new StyleLength(6f);
            head.Add(GoalLabel("우리 패스맵", Mathf.Max(15f, minFs), look.Text, bold: true));
            var sub = GoalLabel("평균 위치 · 굵은 선 = 자주 주고받음 · → 공격 방향", Mathf.Max(12.5f, minFs), look.Dim, bold: false); sub.style.marginLeft = new StyleLength(8f); head.Add(sub);
            _ftPassPane.Add(head);

            var pitch = new VisualElement { pickingMode = PickingMode.Ignore };
            pitch.style.width = new StyleLength(FtPassW); pitch.style.height = new StyleLength(FtPassH);
            pitch.style.backgroundColor = new StyleColor(look.Light ? new Color(0.90f, 0.94f, 0.90f, 1f) : new Color(0.09f, 0.14f, 0.11f, 1f));
            pitch.style.borderTopWidth = pitch.style.borderBottomWidth = pitch.style.borderLeftWidth = pitch.style.borderRightWidth = new StyleFloat(1f);
            Color lineC = look.Light ? new Color(0, 0, 0, 0.14f) : new Color(1, 1, 1, 0.12f);
            pitch.style.borderTopColor = pitch.style.borderBottomColor = pitch.style.borderLeftColor = pitch.style.borderRightColor = new StyleColor(lineC);
            Round(pitch, 4f); pitch.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
            VisualElement Abs(float x, float y, float w, float h, Color c)
            {
                var e = new VisualElement { pickingMode = PickingMode.Ignore };
                e.style.position = new StyleEnum<Position>(Position.Absolute);
                e.style.left = new StyleLength(x); e.style.top = new StyleLength(y); e.style.width = new StyleLength(w); e.style.height = new StyleLength(h);
                e.style.backgroundColor = new StyleColor(c); pitch.Add(e); return e;
            }
            Abs(FtPassW / 2f - 0.5f, 0f, 1f, FtPassH, lineC);                       // halfway line
            Abs(0f, FtPassH * 0.21f, FtPassW * 0.157f, 1f, lineC); Abs(0f, FtPassH * 0.79f, FtPassW * 0.157f, 1f, lineC); Abs(FtPassW * 0.157f, FtPassH * 0.21f, 1f, FtPassH * 0.58f, lineC);
            Abs(FtPassW * 0.843f, FtPassH * 0.21f, FtPassW * 0.157f, 1f, lineC); Abs(FtPassW * 0.843f, FtPassH * 0.79f, FtPassW * 0.157f, 1f, lineC); Abs(FtPassW * 0.843f, FtPassH * 0.21f, 1f, FtPassH * 0.58f, lineC);

            var at = new Dictionary<int, Vector2>();
            foreach (var p in us.Players) if (p != null) at[p.No] = new Vector2(12f + p.X * (FtPassW - 24f), 12f + p.Y * (FtPassH - 24f));
            // links: each pair once, strongest 14, weight 0..1 from FM
            var seen = new HashSet<long>(); var links = new List<(Vector2 a, Vector2 b, float w)>();
            foreach (var p in us.Players)
            {
                if (p?.Links == null || !at.TryGetValue(p.No, out var a)) continue;
                foreach (var l in p.Links)
                {
                    if (l.Weight < 0.2f || !at.TryGetValue(l.No, out var b)) continue;
                    long k = Math.Min(p.No, l.No) * 1000L + Math.Max(p.No, l.No);
                    if (!seen.Add(k)) continue; links.Add((a, b, l.Weight));
                }
            }
            links.Sort((x, y) => y.w.CompareTo(x.w)); if (links.Count > 14) links.RemoveRange(14, links.Count - 14);
            foreach (var (a, b, w) in links)
            {
                Vector2 d = b - a; float len = d.magnitude; if (len < 4f) continue;
                float th = 1f + 3.5f * w;
                var ln = Abs(a.x, a.y - th / 2f, len, th, new Color(edge.r, edge.g, edge.b, 0.22f + 0.5f * w));
                float deg = Mathf.Atan2(d.y, d.x) * Mathf.Rad2Deg;
                Try(() => { ln.style.transformOrigin = new StyleTransformOrigin(new TransformOrigin(Length.Percent(0f), Length.Percent(50f), 0f)); ln.style.rotate = new StyleRotate(new Rotate(new Angle(deg, AngleUnit.Degree))); });
            }
            float dot = Mathf.Max(22f, minFs * 1.7f), nFs = Mathf.Max(12f, minFs);
            foreach (var p in us.Players)
            {
                if (p == null || !at.TryGetValue(p.No, out var c)) continue;
                var circle = Abs(c.x - dot / 2f, c.y - dot / 2f, dot, dot, look.Light ? Color.white : new Color(0.07f, 0.08f, 0.1f, 1f));
                Round(circle, dot / 2f);
                circle.style.borderTopWidth = circle.style.borderBottomWidth = circle.style.borderLeftWidth = circle.style.borderRightWidth = new StyleFloat(2f);
                circle.style.borderTopColor = circle.style.borderBottomColor = circle.style.borderLeftColor = circle.style.borderRightColor = new StyleColor(edge);
                circle.style.alignItems = new StyleEnum<Align>(Align.Center); Try(() => circle.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                var no = GoalLabel(ScoreText(p.No), nFs, look.Text, bold: true); Try(() => no.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter)); circle.Add(no);
                string nm = ShortPerson(p.Name ?? ""); int sp = nm.LastIndexOf(' '); if (sp > 0) nm = nm.Substring(sp + 1);
                var name = GoalLabel(nm + (p.Percent is int pc ? " " + ScoreText(pc) + "%" : ""), nFs, look.Dim, bold: false);
                name.style.position = new StyleEnum<Position>(Position.Absolute);
                name.style.left = new StyleLength(Mathf.Clamp(c.x - 40f, 0f, FtPassW - 80f)); name.style.width = new StyleLength(80f);
                name.style.top = new StyleLength(Mathf.Min(c.y + dot / 2f, FtPassH - nFs - 4f));
                Try(() => name.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.UpperCenter)); name.pickingMode = PickingMode.Ignore; pitch.Add(name);
            }
            _ftPassPane.Add(pitch);
            if (us.Thirds != null && us.Thirds.Length == 3 && (us.Thirds[0] != null || us.Thirds[1] != null || us.Thirds[2] != null))
            {
                string T(int? v) => v is int n ? ScoreText(n) : "–";
                var foot = GoalLabel("패스 성공  수비 진영 " + T(us.Thirds[0]) + " · 중원 " + T(us.Thirds[1]) + " · 공격 진영 " + T(us.Thirds[2]), Mathf.Max(13f, minFs), look.Dim, bold: true);
                foot.style.marginTop = new StyleLength(6f); _ftPassPane.Add(foot);
            }
        }
    }
}
