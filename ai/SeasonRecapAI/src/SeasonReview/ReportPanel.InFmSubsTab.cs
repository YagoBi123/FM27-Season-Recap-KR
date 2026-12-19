using System;
using System.Reflection;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;
using ToolkitButton = UnityEngine.UIElements.Button;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private const string SubsTabTip = "FM 전술 화면 열기 · 교체는 그 화면에서 FM으로 해요";
        private const string SubsTabHint = "FM에서 전술 또는 교체 버튼을 눌러 주세요.";
        private DateTime _subsNextPress;
        private bool _subsDispatching;

        private sealed class SubsTabState
        {
            public VisualElement Host, Ring;
            public Label Button, Tip;
            public bool On, Ground, Eligible, Empty, ShowingTip, ShowingFallback;
            public int Pointer = -1;
            public float X, Y;
            public DateTime DownAt, Until;
            public long Match = long.MinValue;

            public void Cancel()
            {
                Pointer = -1;
                if (ShowingTip || ShowingFallback) { P4Show(Tip, false); P4Show(Ring, false); }
                ShowingTip = ShowingFallback = false;
            }
        }

        private bool SubsTabEnabled() => !_sevenReadOnly && InFmCfg.HasJson && InFmCfg.GetBool("pp", "subbtn", false);

        private void SyncSubsTab()
        {
            var v = _pp4;
            var s = v?.SubOpen;
            if (s?.Button == null || !_ppBuiltFour) return;
            bool on = SubsTabEnabled();
            if (s.On != on)
            {
                s.Cancel();
                P4Show(s.Button, on);
                s.On = on;
                _ppNextData = default;
            }
            bool ground = _ppLook.Id == "g";
            if (ground == s.Ground) return;
            s.Ground = ground;
            s.Button.style.backgroundColor = new StyleColor(P4Rgb(ground ? 0x17453b : 0x145449));
            s.Button.style.color = new StyleColor(ground ? P4Rgb(0xffefca) : Color.white);
        }

        private void BuildSubsTab(Pp4View view, VisualElement tabs, VisualElement root)
        {
            var s = view.SubOpen;
            s.Host = root;
            float u = view.Unit;
            var b = s.Button = P4Text(tabs, "교체 ↗", 13, Color.white, true, true);
            b.style.width = 62 * u;
            b.style.height = 25 * u;
            b.style.marginLeft = b.style.marginRight = 4 * u;
            b.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            Round(b, 5 * u);
            b.pickingMode = PickingMode.Position;
            P4Show(b, false);
            s.Ground = _ppLook.Id != "g"; // force first colour application
            SyncSubsTab();
            try { b.tooltip = SubsTabTip; } catch (Exception) { } // runtime tip is drawn below

            var enter = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(InFmCost.Bind<PointerEnterEvent>(_ =>
            {
                if (!s.On || s.ShowingFallback || !ReferenceEquals(view, _pp4)) return;
                try { ShowSubsNotice(view, default, SubsTabTip, true); } catch (Exception) { }
            }));
            var leave = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(InFmCost.Bind<PointerLeaveEvent>(_ =>
            {
                s.Pointer = -1;
                if (s.ShowingTip) s.Cancel();
            }));
            var down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(InFmCost.Bind<PointerDownEvent>(e =>
            {
                if (e.button != 0) return;
                e.StopPropagation();
                s.Pointer = -1;
                if (!s.On || !ReferenceEquals(view, _pp4) || _mvPp.Folded || _mvPp.Placing ||
                    _activeResize != null || e.clickCount > 1 || !GameHasFocus()) return;
                s.DownAt = DateTime.UtcNow;
                s.X = e.position.x; s.Y = e.position.y;
                s.Pointer = e.pointerId;
            }));
            var up = DelegateSupport.ConvertDelegate<EventCallback<PointerUpEvent>>(InFmCost.Bind<PointerUpEvent>(e =>
            {
                if (e.button != 0) return;
                e.StopPropagation();
                int pointer = s.Pointer;
                s.Pointer = -1;
                if (pointer < 0 || pointer != e.pointerId || !ReferenceEquals(view, _pp4)) return;
                try
                {
                    DateTime now = DateTime.UtcNow;
                    float dx = e.position.x - s.X, dy = e.position.y - s.Y;
                    if ((now - s.DownAt).TotalSeconds > 1.2 || dx * dx + dy * dy > 25 * u * u ||
                        !b.worldBound.Contains(new Vector2(e.position.x, e.position.y))) return;
                    if (now < _subsNextPress || _subsDispatching) return;
                    _subsNextPress = now.AddSeconds(1);
                    s.Cancel();
                    TryOpenSubsTab(view);
                }
                catch (Exception ex) { SubsFallback(view, default, ex.GetType().Name); }
            }));
            b.RegisterCallback(enter, TrickleDown.NoTrickleDown);
            b.RegisterCallback(leave, TrickleDown.NoTrickleDown);
            b.RegisterCallback(down, TrickleDown.TrickleDown);
            b.RegisterCallback(up, TrickleDown.TrickleDown);
            _ppBenchCbs.Add(enter); _ppBenchCbs.Add(leave);
            _ppBenchCbs.Add(down); _ppBenchCbs.Add(up);
        }

        private void TryOpenSubsTab(Pp4View v)
        {
            var s = v.SubOpen;
            if (!_ppVisible || !_ppOn || !_ppBuiltFour || !v.Ready || _mvPp.Folded || _mvPp.Placing ||
                _activeResize != null || !s.On || !SubsTabEnabled() || !GameHasFocus() ||
                s.Match != OverlayMatchSerial || !s.Eligible || !SubsInPlay() || InFmStatsHeld)
            {
                SubsFallback(v, default, "unavailable");
                return;
            }
            // Fable c79 S-2: no subs left still opens FM's 전술 screen (shape, instructions); the count is FM's business

            // The probe owns no native reference. Reacquire a unique live button from the active tree.
            string reason = FindSubsOpener(out var fresh, out var b);
            if (reason == null)
            {
                var prev = _subsProbe;
                if (_subsProbeSerial != OverlayMatchSerial || prev.Node == IntPtr.Zero) reason = "no-probe";
                else if (prev.Node != fresh.Node || prev.Document != fresh.Document || prev.Path != fresh.Path ||
                    prev.Name != fresh.Name || prev.Caption != fresh.Caption) reason = "changed";
                else if (!prev.Named || !fresh.Named) reason = "unverified-name";
                else if (!prev.Visible || !prev.Enabled || !fresh.Visible || !fresh.Enabled || !b.enabledInHierarchy) reason = "hidden-or-disabled";
                else if (!SubsOnTop(b)) reason = "occluded";
                else if (!GameHasFocus() || !SubsInPlay() || !SubsTabEnabled()) reason = "state-changed";
                else
                {
                    _subsDispatching = true;
                    try { reason = InvokeSubsOpener(b); }
                    finally { _subsDispatching = false; }
                }
            }
            if (reason == null)
            {
                // Means the single UI callback returned. FM still owns the resulting screen.
                Plugin.L.LogInfo("[subs-open] click ok");
                return;
            }
            SubsFallback(v, fresh, reason);
        }

        private static bool SubsOnTop(ToolkitButton b)
        {
            try
            {
                var p = b.panel;
                var hit = p?.Pick(b.worldBound.center);
                for (int i = 0; hit != null && i < 16; i++, hit = hit.parent)
                    if (hit.Pointer == b.Pointer) return true;
            }
            catch (Exception) { }
            return false;
        }

        // Dispatch only the target button's own Clickable. Never bubble a generic submit to a
        // parent, simulate coordinates, route to game interop, try another click, or choose players.
        // Unity exposes Invoke(EventBase) as protected. Match this exact Toolkit signature only.
        private static string InvokeSubsOpener(ToolkitButton b)
        {
            try
            {
                var action = b.clickable;
                if (action?.target == null || action.target.Pointer != b.Pointer) return "no-clickable";
                var invoke = typeof(Clickable).GetMethod("Invoke", BindingFlags.Instance | BindingFlags.Public |
                    BindingFlags.NonPublic | BindingFlags.DeclaredOnly, null, new[] { typeof(EventBase) }, null);
                if (invoke == null || invoke.ReturnType != typeof(void)) return "no-click-api";
                // Interop builds may strip the pooled factory or expose a read-only target.
                // In that case there is no dispatch path, even if the button name matched.
                var pooled = typeof(ClickEvent).GetMethod("GetPooled", BindingFlags.Public | BindingFlags.Static |
                    BindingFlags.FlattenHierarchy, null, Type.EmptyTypes, null);
                var target = typeof(EventBase).GetProperty("target", BindingFlags.Public | BindingFlags.Instance);
                if (pooled == null || target?.GetSetMethod() == null) return "no-click-event";
                var click = pooled.Invoke(null, null) as ClickEvent;
                if (click == null) return "no-click-event";
                try
                {
                    target.SetValue(click, b.Cast<UnityEngine.UIElements.IEventHandler>());
                    var bound = click.target as Il2CppInterop.Runtime.InteropTypes.Il2CppObjectBase;
                    if (bound == null || bound.Pointer != b.Pointer || !b.enabledInHierarchy) return "inactive";
                    invoke.Invoke(action, new object[] { click });
                    return null;
                }
                finally { click.Dispose(); }
            }
            catch (Exception ex) { return ex.GetType().Name; }
        }

        private void SubsFallback(Pp4View v, SubsOpenHit hit, string reason)
        {
            try
            {
                Plugin.L.LogInfo("[subs-open] click fallback/" + reason);
                if (!ReferenceEquals(_pp4, v) || !_ppVisible || !v.SubOpen.On || _ifAside || _open) return;
                ShowSubsNotice(v, hit, reason == "no-subs-left" ? "남은 교체 인원이 없어요." : SubsTabHint, false);
            }
            catch (Exception) { }
        }

        // Both layers are siblings of the moving board, on our own document. No FM style changes.
        private void ShowSubsNotice(Pp4View v, SubsOpenHit hit, string text, bool tooltip)
        {
            var s = v.SubOpen;
            s.Cancel();
            float u = v.Unit;
            var host = s.Host.worldBound;
            if (host.width <= 4 || host.height <= 4) return;
            if (hit.Visible)
            {
                if (s.Ring == null)
                {
                    s.Ring = P4Box(s.Host);
                    s.Ring.style.position = Position.Absolute;
                    P4Border(s.Ring, 2 * u, P4Rgb(0x72efc7));
                    Round(s.Ring, 6 * u);
                }
                float pad = 4 * u;
                float x = Mathf.Max(0, hit.Area.xMin * host.width - pad);
                float y = Mathf.Max(0, hit.Area.yMin * host.height - pad);
                s.Ring.style.left = x; s.Ring.style.top = y;
                s.Ring.style.width = Mathf.Min(host.width, hit.Area.xMax * host.width + pad) - x;
                s.Ring.style.height = Mathf.Min(host.height, hit.Area.yMax * host.height + pad) - y;
                P4Show(s.Ring, true);
            }
            else
            {
                if (s.Tip == null)
                {
                    s.Tip = P4Text(s.Host, "", 13f, Color.white, true, true);
                    s.Tip.pickingMode = PickingMode.Ignore;
                    s.Tip.style.position = Position.Absolute;
                    s.Tip.style.backgroundColor = new StyleColor(P4Rgb(0x10212b));
                    Round(s.Tip, 6 * u);
                }
                float w = Mathf.Min((tooltip ? 366 : 294) * u, host.width - 4);
                float h = 35 * u;
                var r = s.Button.worldBound;
                float left = tooltip ? r.center.x - host.xMin - w / 2 : (host.width - w) / 2;
                float top = tooltip ? r.yMin - host.yMin - 6 * u - h : host.height * .74f;
                if (tooltip && top < 72 * u) top = r.yMax - host.yMin + 6 * u;
                s.Tip.style.left = Mathf.Clamp(left, 2, host.width - w - 2);
                s.Tip.style.top = Mathf.Clamp(top, 2, host.height - h - 2);
                s.Tip.style.width = w; s.Tip.style.height = h;
                if (s.Tip.text != text) s.Tip.text = text;
                P4Show(s.Tip, true);
            }
            s.ShowingTip = tooltip;
            s.ShowingFallback = !tooltip;
            s.Until = DateTime.UtcNow.AddSeconds(3);
        }

        private void ExpireSubsNotice()
        {
            var s = _pp4?.SubOpen;
            if (s == null || (!s.ShowingTip && !s.ShowingFallback)) return;
            if (!_ppVisible || _mvPp.Folded || _mvPp.Placing || _open || DateTime.UtcNow >= s.Until) s.Cancel();
        }
    }
}
