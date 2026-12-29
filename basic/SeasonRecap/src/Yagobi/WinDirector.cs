using System;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace Yagobi
{
    /// <summary>win-v2: the one place that moves the 야고비 window relative to FM. The rules are in WinRules; this part
    /// only reads the desktop, carries the decision out and tells the page what happened ("yWin"), so the page never has to
    /// guess whether a switch worked.
    ///
    /// What it never does (each was a source of stalls or of FM's grey screen):
    ///  - move, resize or re-order FM's own window (only 야고비's window is placed; FM is only ever given the keyboard);
    ///  - hand the activation back and forth while FM works: a layer is shown without activating, and a click in it does
    ///    not activate either (WM_MOUSEACTIVATE → MA_NOACTIVATE);
    ///  - touch a hung FM.
    /// Page messages: win:layer:&lt;match|post|run&gt;[:id] · win:keep · win:fm[:id] · win:off · win:free · win:hello.
    /// The old ones (pop:on · pop:keep · pop:off · pop:fm · glue:on) mean the same as before.</summary>
    internal sealed partial class MainForm
    {
        private WinRules.Mode _wMode = WinRules.Mode.Free;
        private WinRules.Why _wWhy = WinRules.Why.None;
        private DateTime _wKeep, _wRefusedAt = DateTime.MinValue, _wGlueAt;
        private WinRules.Why _wRefusedWhy;
        private WinRules.Fg _wLastFg = WinRules.Fg.None;
        private int _wOther;
        private bool _wWasHidden, _wWasMin, _wSpace;
        private IntPtr _wBehind, _wNoteFg, _wGlueLast;
        private WinRules.Fg _wToldFg = WinRules.Fg.None; private bool _wToldOv = true;
        private System.Windows.Forms.Timer _wTimer;
        private const int RunSpaceKey = 0x5949;

        private bool Layered => _wMode == WinRules.Mode.Layer;
        /// <summary>Where the pairing stands, for the stall watchdog's log line (read from its own thread).</summary>
        internal static volatile string WinNote = "보통";
        private DateTime _wHandAt = DateTime.MinValue;
        private bool _wWasHiddenNow() => !Visible || WindowState == FormWindowState.Minimized;
        /// <summary>True when 야고비's window covers any part of FM's (same monitor). Apart, nothing needs to fade or step behind.</summary>
        private bool OverFm(IntPtr fm)
        {
            try
            {
                if (fm == IntPtr.Zero || !GetWindowRect(fm, out RECT a) || !GetWindowRect(Handle, out RECT b)) return true;
                return a.Left < b.Right && b.Left < a.Right && a.Top < b.Bottom && b.Top < a.Bottom;
            }
            catch (Exception) { return true; }
        }

        [StructLayout(LayoutKind.Sequential)] private struct WPOINT { public int X, Y; }
        [DllImport("user32.dll")] private static extern bool GetCursorPos(out WPOINT point);

        // The window in front, sorted into the five kinds the rules know. Asking which program owns a window is not free,
        // so the last answer is kept for as long as the same window stays in front (2 s at most).
        private IntPtr _wFgWin; private WinRules.Fg _wFgKind; private DateTime _wFgAt;
        private WinRules.Fg FgKind(out IntPtr f)
        {
            f = GetForegroundWindow();
            if (f == IntPtr.Zero) return WinRules.Fg.None;
            if (f == Handle) return WinRules.Fg.Me;
            if (f == _wFgWin && (DateTime.UtcNow - _wFgAt).TotalSeconds < 2) return _wFgKind;
            var k = IsFm(f) ? WinRules.Fg.Fm : IsMine(f) || StealerKind(f) != null ? WinRules.Fg.Neutral : WinRules.Fg.Other;
            _wFgWin = f; _wFgKind = k; _wFgAt = DateTime.UtcNow;
            return k;
        }

        private WinRules.Env WinEnv(out IntPtr f, out IntPtr fm)
        {
            var e = new WinRules.Env { Fg = FgKind(out f), LastFg = _wLastFg, Ready = _ready, Mini = _mini, Pinned = _pin, KeepAge = (DateTime.UtcNow - _wKeep).TotalSeconds, OtherTicks = _wOther };
            fm = FmWindow();
            e.FmFound = fm != IntPtr.Zero;
            if (e.FmFound) { e.FmIconic = IsIconic(fm); e.FmHung = IsHungAppWindow(fm); }
            return e;
        }

        private static string FgName(WinRules.Fg k) => k == WinRules.Fg.Me ? "me" : k == WinRules.Fg.Fm ? "fm" : k == WinRules.Fg.Neutral ? "overlay" : k == WinRules.Fg.Other ? "other" : "none";

        /// <summary>Tells the page where the window stands now. r = the id of the request this answers ("" = on its own).</summary>
        private void WinTell(string req, bool ok)
        {
            try
            {
                if (_web == null || _web.CoreWebView2 == null) return;
                var k = FgKind(out _);
                // winui-v1: ov = 야고비 covers part of FM (0 = beside it, on a second monitor: nothing fades or steps behind).
                bool ov = OverFm(FmWindow());
                _wToldFg = k; _wToldOv = ov;
                _web.CoreWebView2.ExecuteScriptAsync("window.yWin&&yWin({v:2,m:'" + (Layered ? "layer" : "free") + "',why:'" + WinRules.Name(Layered ? _wWhy : WinRules.Why.None) + "',ok:" + (ok ? "1" : "0") + ",fg:'" + FgName(k) + "',ov:" + (ov ? "1" : "0") + ",cap:'" + WinCaps + "',r:'" + Js(req ?? "") + "'});");
            }
            catch (Exception) { }
        }

        private void WinTimerOn()
        {
            if (_wTimer == null)
            {
                _wTimer = new System.Windows.Forms.Timer { Interval = 200 };
                _wTimer.Tick += (s, e) => { try { WinTick(); } catch (Exception ex) { YLog.Write("[알림] 창 전환 점검 실패: " + ex.Message); } };
            }
            if (!_wTimer.Enabled) _wTimer.Start();
        }

        /// <summary>The page asks for the layer ("win:layer:why:id", or the old "pop:on").</summary>
        private void WinLayer(WinRules.Why why, string req)
        {
            try
            {
                _wKeep = DateTime.UtcNow;
                var env = WinEnv(out IntPtr f, out IntPtr fm);
                var act = WinRules.Enter(_wMode, why, env);
                switch (act)
                {
                    case WinRules.Act.Keep:
                        if (why != _wWhy) { _wWhy = why; WinNote = "얹힘(" + WinRules.Name(why) + ")"; SpaceKeySync(env.Fg); }
                        // 진행 pressed in the moment 야고비 had just become the active window (a text box, Alt+Tab): FM gets the
                        // keyboard back before it starts working.
                        if (why == WinRules.Why.Run && env.Fg == WinRules.Fg.Me && env.FmFound && !env.FmIconic && !env.FmHung) { _wHandAt = DateTime.UtcNow; ForceFront(fm, "진행", ok => { SpaceKeySync(FgKind(out _)); WinTell(req, ok); }); return; }
                        WinTell(req, true);
                        return;
                    case WinRules.Act.None:
                        WinTell(req, true);
                        return;
                    case WinRules.Act.Refuse:
                        _wRefusedAt = DateTime.UtcNow; _wRefusedWhy = why;
                        if (f != _wNoteFg) { _wNoteFg = f; YLog.Write("전환: 야고비는 그대로 둠 (" + WinRules.Name(why) + " · 앞 창 " + (f == IntPtr.Zero ? "없음" : ProcName(f)) + (_pin ? " · 맨 위 고정" : "") + (_mini ? " · 미니" : "") + (why == WinRules.Why.Run && !env.FmFound ? " · FM 창 없음" : "") + (env.FmHung ? " · FM 응답 없음" : "") + ")"); }
                        WinTell(req, false);
                        return;
                }
                bool handOver = act == WinRules.Act.ShowAndHandOver;
                bool apart = !OverFm(fm) && !_wWasHiddenNow();
                _wNoteFg = IntPtr.Zero; _wRefusedAt = DateTime.MinValue;
                _wWasHidden = !Visible;
                _wWasMin = WindowState == FormWindowState.Minimized;
                _wBehind = env.Fg == WinRules.Fg.Fm ? f : fm;
                if (env.Fg == WinRules.Fg.Neutral) SwitchStats.Stolen(f);
                if (handOver || apart)
                {
                    // 야고비 is the window the user is looking at (or sits beside FM, on a second monitor): it only becomes
                    // "always above", nothing moves or fades on screen.
                    SetWindowPos(Handle, new IntPtr(-1), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010);
                    if (handOver) _wHandAt = DateTime.UtcNow;
                }
                else
                {
                    FadeStart(); // 야고비 fades in over the game instead of popping ("하나의 프로그램처럼")
                    if (_wWasHidden || _wWasMin) ShowWindow(Handle, 4); // SW_SHOWNOACTIVATE
                    SetWindowPos(Handle, new IntPtr(-1), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010 | 0x0040); // topmost, no focus
                    Fade(1.0, 160, null);
                }
                _wMode = WinRules.Mode.Layer; _wWhy = why; _wOther = 0; WinNote = "얹힘(" + WinRules.Name(why) + ")"; _wLastFg = handOver ? WinRules.Fg.Fm : env.Fg;
                OverlayForm.MainUp = true;
                WinNoAct(!_kbdWant);
                WinTimerOn();
                YLog.Write("전환: 야고비를 FM 위에 얹음 (" + WinRules.Name(why) + (handOver ? " · 키보드는 FM에게 넘김" : "") + ")");
                if (handOver) ForceFront(fm, "진행", ok => { if (!ok) YLog.Write("전환: FM이 키보드를 못 받음 (진행은 그대로 감)"); SpaceKeySync(FgKind(out _)); WinTell(req, ok); });
                else { SpaceKeySync(env.Fg); WinTell(req, true); }
            }
            catch (Exception e) { YLog.Write("[알림] 창 얹기 실패: " + e.Message); WinTell(req, false); }
        }

        /// <summary>"win:keep" / "pop:keep": the page still wants the layer. A layer that was refused because another
        /// app's window was in front (a toast at half time) comes up once that window is gone.</summary>
        private void WinKeep()
        {
            if (Layered) { _wKeep = DateTime.UtcNow; return; }
            if (_wRefusedWhy != WinRules.Why.Run && (DateTime.UtcNow - _wRefusedAt).TotalSeconds < 30) WinLayer(_wRefusedWhy, "");
        }

        // noact-v1 (PC 12-07): WM_MOUSEACTIVATE alone did not keep a click in the page from activating 야고비, so while
        // it is a layer the window also carries WS_EX_NOACTIVATE (the same style the overlay windows use). APPWINDOW keeps
        // its taskbar button. Taken off when the layer ends and when the user wants to type in 야고비.
        private bool _wNoAct;
        private void WinNoAct(bool on)
        {
            if (on == _wNoAct) return;
            try
            {
                int ex = GetWindowLong(Handle, -20);
                int want = on ? ex | 0x08000000 | 0x00040000 : ex & ~0x08000000;
                if (want != ex) SetWindowLong(Handle, -20, want);
                _wNoAct = on;
            }
            catch (Exception) { }
        }

        private void WinEndLayer()
        {
            WinNoAct(false);
            _wMode = WinRules.Mode.Free; _wWhy = WinRules.Why.None; _wOther = 0; WinNote = "보통";
            OverlayForm.MainUp = false;
            SpaceKeyOff();
            WaysEnd();
        }

        /// <summary>The layer ends where it is: 야고비 becomes an ordinary window again, nothing moves, nobody is activated.</summary>
        private void WinToFree(string note)
        {
            if (!Layered) return;
            WinEndLayer();
            try { SetWindowPos(Handle, new IntPtr(-2), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010); } catch (Exception) { }
            FadeStop();
            if (note != null) YLog.Write("전환: " + note);
            WinTell("", true);
        }

        /// <summary>The layer ends and 야고비 steps back behind FM (a clip is over, the match went on, the page is gone).</summary>
        private void WinStepBack(string note, string req)
        {
            if (!Layered) { if (req != null) WinTell(req, true); return; }
            WinEndLayer();
            try
            {
                SetWindowPos(Handle, new IntPtr(-2), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010); // not topmost any more
                YLog.Write("전환: " + (note ?? "야고비를 FM 뒤로"));
                if (GetForegroundWindow() == Handle) { FadeStop(); WinTell(req ?? "", true); return; } // the user clicked into 야고비: it stays
                bool wasMin = _wWasMin; IntPtr behind = _wBehind != IntPtr.Zero && IsWindow(_wBehind) ? _wBehind : FmWindow();
                if (!wasMin && !OverFm(FmWindow())) { FadeStop(); WinTell(req ?? "", true); return; } // beside FM (second monitor): nothing to step behind
                Fade(0.0, 130, () =>
                {
                    // ht-tray-v1: once it has come up over a match it stays a normal window behind the game (one taskbar
                    // click away), never back in the tray.
                    if (wasMin) ShowWindow(Handle, 7); // SW_SHOWMINNOACTIVE
                    else if (behind != IntPtr.Zero) SetWindowPos(Handle, behind, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010);
                });
            }
            catch (Exception e) { YLog.Write("[알림] 창 뒤로 보내기 실패: " + e.Message); }
            WinTell(req ?? "", true);
        }

        private void WinTick()
        {
            bool glue = (DateTime.UtcNow - _wGlueAt).TotalSeconds <= 10;
            if (!Layered)
            {
                if (!glue) { _wTimer.Stop(); _wGlueLast = IntPtr.Zero; return; }
                // "그 둘은 세트로": in a match, when FM comes to the front 야고비 is put right behind it, so no other window
                // sits between the two. Only 야고비's own window is moved, only when the front window changed.
                var gf = GetForegroundWindow();
                if (gf == _wGlueLast || gf == IntPtr.Zero) return;
                _wGlueLast = gf;
                if (_mini || _pin || !Visible || WindowState == FormWindowState.Minimized) return;
                if (gf != Handle && IsFm(gf)) SetWindowPos(Handle, gf, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010);
                return;
            }
            // min-free-v1 (PC 12-07): the user put 야고비 away (– · X · taskbar) while it was a layer. The layer ends, so the
            // next break asks again and brings it up (it stayed "layered" while minimised and never came up at half time).
            if (!Visible || WindowState == FormWindowState.Minimized) { WinToFree("야고비 창이 내려가 있어 얹기를 끝냄"); return; }
            var env = WinEnv(out IntPtr f, out IntPtr fmw);
            if (env.Fg == WinRules.Fg.Other) _wOther++; else _wOther = 0;
            env.OtherTicks = _wOther;
            if (env.Fg == WinRules.Fg.Me && (DateTime.UtcNow - _wHandAt).TotalSeconds < 1.5) return; // the keyboard is on its way to FM
            var act = WinRules.Tick(_wMode, _wWhy, env);
            if (env.Fg != WinRules.Fg.None && env.Fg != WinRules.Fg.Neutral) _wLastFg = env.Fg;
            switch (act)
            {
                case WinRules.Act.ToFree:
                    WinToFree(env.Fg == WinRules.Fg.Me ? "사용자가 야고비를 고름 (보통 창으로)" : env.KeepAge > WinRules.KeepSeconds ? "진행이 쉬는 중이라 보통 창으로" : "보통 창으로");
                    return;
                case WinRules.Act.StepBack:
                    WinStepBack(env.KeepAge > WinRules.KeepSeconds ? "화면 요청이 끊겨 야고비를 FM 뒤로" : env.FmIconic ? "FM이 최소화돼 야고비도 내림" : "사용자가 FM을 고름", null);
                    return;
                case WinRules.Act.BehindOther:
                    WinEndLayer();
                    SetWindowPos(Handle, new IntPtr(-2), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010);
                    SetWindowPos(Handle, f, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010);
                    FadeStop();
                    YLog.Write("전환: 다른 프로그램이 앞이라 야고비를 그 뒤로 (" + ProcName(f) + ")");
                    WinTell("", true);
                    return;
            }
            SpaceKeySync(env.Fg);
            // winui-v1: the page shows where the keyboard is and whether 야고비 sits beside FM; told only when one of them changed.
            if (env.Fg != WinRules.Fg.None && (env.Fg != _wToldFg || OverFm(fmw) != _wToldOv)) WinTell("", true);
            WaysTick();
        }

        // 진행 layer: FM has the keyboard, so Space would be FM's own continue and 야고비's stop rules (우려 · 제안 · 부상 …)
        // would never see it. While the mouse is over 야고비, Space is taken as a hot key and given to the page instead
        // (one day on, through the same checks as the ▶ button). Anywhere else it stays FM's.
        private void SpaceKeySync(WinRules.Fg fg)
        {
            bool over = false;
            try { if (Layered && _wWhy == WinRules.Why.Run && Visible && WindowState != FormWindowState.Minimized && GetCursorPos(out WPOINT p) && GetWindowRect(Handle, out RECT r)) over = p.X >= r.Left && p.X < r.Right && p.Y >= r.Top && p.Y < r.Bottom; } catch (Exception) { }
            bool want = WinRules.SpaceKey(_wMode, _wWhy, fg, over, _kbdWant);
            if (want == _wSpace) return;
            if (!want) { SpaceKeyOff(); return; }
            try { _wSpace = RegisterHotKey(Handle, RunSpaceKey, 0x4000, 0x20); } catch (Exception) { _wSpace = false; } // MOD_NOREPEAT, VK_SPACE
        }
        private void SpaceKeyOff()
        {
            if (!_wSpace) return;
            _wSpace = false;
            try { UnregisterHotKey(Handle, RunSpaceKey); } catch (Exception) { }
        }
        private void SpaceKeyHit()
        {
            // The key may arrive a moment after the mouse left 야고비 or the layer ended: checked again, then passed on.
            try { if (!Layered || _wWhy != WinRules.Why.Run) { SpaceKeyOff(); return; } if (_web != null && _web.CoreWebView2 != null) _web.CoreWebView2.ExecuteScriptAsync("window.yWinKey&&yWinKey('space')"); } catch (Exception) { }
        }

        /// <summary>A 3D clip starts, or the user asked for FM ("win:fm" / "pop:fm"). When FM is the active window already
        /// (the usual case: 야고비 was only a layer) 야고비 just fades out and steps behind it. Only when the user had made
        /// 야고비 the active window is the activation handed to FM.</summary>
        private void WinFm(string req)
        {
            if (_pin) { YLog.Write("전환: 야고비가 맨 위 고정이라 창은 그대로"); WinTell(req, false); return; }
            try
            {
                _wRefusedAt = DateTime.MinValue;
                var kind = FgKind(out IntPtr fg0);
                int how = WinRules.FmFrontKind(kind, _pin);
                if (Layered) WinEndLayer();
                SetWindowPos(Handle, new IntPtr(-2), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010);
                IntPtr fm = FmWindow();
                if (fm == IntPtr.Zero || how == 0) { FadeStop(); WinTell(req, false); return; }
                if (how == 3) SwitchStats.Stolen(fg0);
                if (how == 2 && IsIconic(fm))
                {
                    // fm-iconic-v1: a minimised window is parked at -32000, so OverFm would take it for one on another monitor, and SetForegroundWindow
                    // does not open it. Only when the user is in 야고비: FM minimised behind another program stays as it is. Async: a hung FM must not hold us.
                    FadeStop(); YLog.Write("전환: 최소화된 FM을 다시 펼침"); ShowWindowAsync(fm, 9); // SW_RESTORE
                    ForceFront(fm, "3D", ok => WinTell(req, ok)); return;
                }
                if (!OverFm(fm))
                {
                    // 야고비 sits beside FM (second monitor): no fade and no stepping behind; FM only gets the keyboard when 야고비 had it.
                    FadeStop();
                    if (how == 1) { WinTell(req, true); return; }
                    YLog.Write("전환: FM에게 키보드를 넘김 (야고비는 옆 화면에 그대로)"); ForceFront(fm, "3D", ok => WinTell(req, ok)); return;
                }
                // 야고비 fades out over FM first (130 ms), then steps behind it, so the swap looks like one program.
                if (how == 2) Fade(0.0, 130, () => { var f1 = GetForegroundWindow(); if (f1 != Handle && !IsStealer(f1)) { WinTell(req, true); return; } YLog.Write("전환: FM을 앞으로 (야고비에서 넘김)"); ForceFront(fm, "3D", ok => WinTell(req, ok)); });
                else if (how == 3) Fade(0.0, 130, () => { SetWindowPos(Handle, fm, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010); YLog.Write("전환: FM을 앞으로 (" + ProcName(fg0) + "가 포커스를 가져가 있어서 되찾음)"); ForceFront(fm, "3D", ok => WinTell(req, ok)); });
                else Fade(0.0, 130, () => { SetWindowPos(Handle, fm, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010); YLog.Write("전환: FM을 앞으로 (FM이 이미 활성 · 야고비만 뒤로)"); WinTell(req, true); });
            }
            catch (Exception e) { YLog.Write("[알림] FM 앞으로 실패: " + e.Message); WinTell(req, false); }
        }

        /// <summary>Page messages that start with "win:" and the old pop:/glue: names. True when it was one of them.</summary>
        private bool WinMessage(string message)
        {
            if (message == null) return false;
            if (message == "pop:on") { WinLayer(WinRules.Why.Match, ""); return true; }
            if (message == "pop:keep" || message == "win:keep") { WinKeep(); return true; }
            if (message == "pop:off" || message == "win:off") { _wRefusedAt = DateTime.MinValue; WinStepBack(null, ""); return true; }
            if (message == "pop:fm") { WinFm(""); return true; }
            if (message == "glue:on") { _wGlueAt = DateTime.UtcNow; WinTimerOn(); return true; }
            if (!message.StartsWith("win:", StringComparison.Ordinal)) return false;
            string[] p = message.Split(':');
            string verb = p.Length > 1 ? p[1] : "";
            if (verb == "layer") WinLayer(WinRules.ParseWhy(p.Length > 2 ? p[2] : ""), p.Length > 3 ? p[3] : "");
            else if (verb == "fm") WinFm(p.Length > 2 ? p[2] : "");
            else if (verb == "free") { _wRefusedAt = DateTime.MinValue; if (Layered) WinToFree("화면이 얹기를 끝냄 (보통 창으로)"); else WinTell("", true); }
            else if (verb == "hello") WinTell(p.Length > 2 ? p[2] : "", true);
            else if (WaysMessage(p)) { }
            else if (verb != "kbd") return false; // win:min · win:max · win:close are the title bar's own (PC 12-07: they were swallowed here)
            // winui-v1 (⌨ chip): the user wants to type in 야고비 while it is a layer. Only 야고비's own window is activated.
            else if (verb == "kbd") { if (Layered && GetForegroundWindow() != Handle) { try { WinNoAct(false); SetForegroundWindow(Handle); YLog.Write("전환: 키보드 표시를 눌러 야고비가 키보드를 받음"); } catch (Exception) { } } }
            return true;
        }
    }
}
