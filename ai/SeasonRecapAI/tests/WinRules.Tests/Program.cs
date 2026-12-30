using System;
using Yagobi;
using M = Yagobi.WinRules.Mode; using W = Yagobi.WinRules.Why; using F = Yagobi.WinRules.Fg; using A = Yagobi.WinRules.Act;

// win-v2: every rule of the FM ↔ 야고비 window pairing, checked as plain logic.
internal static class Program
{
    private static int _n, _bad;
    private static void Is(string name, object got, object want)
    {
        _n++;
        if (!Equals(got, want)) { _bad++; Console.WriteLine("❌ " + name + ": " + got + " (바란 값 " + want + ")"); }
    }
    private static WinRules.Env E(F fg, F last = F.Fm, bool ready = true, bool mini = false, bool pin = false, bool fm = true, bool iconic = false, bool hung = false, double keep = 0, int other = 0)
        => new WinRules.Env { Fg = fg, LastFg = last, Ready = ready, Mini = mini, Pinned = pin, FmFound = fm, FmIconic = iconic, FmHung = hung, KeepAge = keep, OtherTicks = other };

    /// <summary>A small desktop that follows the decisions the way MainForm does, for whole scenarios.</summary>
    private sealed class Desk
    {
        public M Mode = M.Free; public W Why = W.None; public F Fg = F.Fm, Last = F.Fm; public int Other; public double Keep;
        public bool Pin, Mini, Iconic, Hung, FmFound = true; public int Activations; // times the keyboard changed hands by our doing
        private WinRules.Env Env() => new WinRules.Env { Fg = Fg, LastFg = Last, Ready = true, Mini = Mini, Pinned = Pin, FmFound = FmFound, FmIconic = Iconic, FmHung = Hung, KeepAge = Keep, OtherTicks = Other };
        public A Layer(W why)
        {
            Keep = 0;
            var a = WinRules.Enter(Mode, why, Env());
            if (a == A.Show || a == A.ShowAndHandOver) { Mode = M.Layer; Why = why; Other = 0; if (a == A.ShowAndHandOver) { Fg = F.Fm; Activations++; } Last = Fg; }
            else if (a == A.Keep) Why = why;
            return a;
        }
        public A Tick(double seconds = 0.2)
        {
            Keep += seconds;
            if (Fg == F.Other) Other++; else Other = 0;
            var a = WinRules.Tick(Mode, Why, Env());
            if (Fg != F.None && Fg != F.Neutral) Last = Fg;
            if (a == A.ToFree || a == A.StepBack || a == A.BehindOther) { Mode = M.Free; Why = W.None; Other = 0; }
            return a;
        }
        public int Clip()
        {
            int how = WinRules.FmFrontKind(Fg, Pin);
            if (how != 0) { Mode = M.Free; Why = W.None; }
            if (how == 2 || how == 3) { Fg = F.Fm; Activations++; }
            return how;
        }
        public void KeepAlive() { if (Mode == M.Layer) Keep = 0; }
    }

    private static int Main()
    {
        // side-chat-v1: beside FM at 1456x819 the chat stands at 1203,325; the side window ends above it and never covers it.
        Is("채팅 위에서 끝남", WinRules.SideHeight(1084, 88, 372, 560, 1203, 325, 252, 340, 8, 200), 229);
        Is("채팅에 안 닿으면 그대로", WinRules.SideHeight(1084, 88, 372, 200, 1203, 325, 252, 340, 8, 200), 200);
        Is("왼쪽 옆 창은 그대로", WinRules.SideHeight(0, 88, 372, 560, 1203, 325, 252, 340, 8, 200), 560);
        Is("채팅 없음", WinRules.SideHeight(1084, 88, 372, 560, 0, 0, 0, 0, 8, 200), 560);
        Is("위에 남는 자리가 너무 작음", WinRules.SideHeight(1084, 200, 372, 560, 1203, 325, 252, 340, 8, 200), 560);
        Is("채팅 아래의 옆 창", WinRules.SideHeight(1084, 700, 372, 300, 1203, 325, 252, 340, 8, 200), 300);
        // Opening the side view while offline, then reconnecting, must not load a full dashboard at 372 px.
        foreach (string path in new[] { "/", "/_ovmain.html" })
        {
            Is("옆 창에서 FM 재연결 " + path, WinRules.DashboardAddress(path, true), path + "?mini=1&side=1");
            Is("미니 창에서 FM 재연결 " + path, WinRules.DashboardAddress(path, false, true), path + "?mini=1");
            Is("옆 창 우선 " + path, WinRules.DashboardAddress(path, true, true), path + "?mini=1&side=1");
            Is("큰 창에서 FM 재연결 " + path, WinRules.DashboardAddress(path, false), path);
        }
        Is("트레이에서 옆 창 복원", WinRules.RestoreTopmost(true, false), true);
        Is("트레이에서 미니 창 복원", WinRules.RestoreTopmost(false, false, true), true);
        Is("트레이에서 큰 창 복원", WinRules.RestoreTopmost(false, false), false);
        Is("트레이에서 고정한 큰 창 복원", WinRules.RestoreTopmost(false, true), true);
        Is("옆 창을 트레이에 숨김", WinRules.WatchSide(true, false, false), false);
        Is("옆 창 최소화", WinRules.WatchSide(true, true, true), false);
        Is("옆 창을 다시 표시", WinRules.WatchSide(true, true, false), true);
        Is("옆 창에서 큰 창으로", WinRules.WatchSide(false, true, false), false);

        // ── asking for the layer ──
        Is("경기: FM이 앞 → 얹기", WinRules.Enter(M.Free, W.Match, E(F.Fm)), A.Show);
        Is("경기: 오버레이·토스트가 앞 → 얹기", WinRules.Enter(M.Free, W.Match, E(F.Neutral)), A.Show);
        Is("경기: 야고비가 이미 앞 → 그대로", WinRules.Enter(M.Free, W.Match, E(F.Me)), A.None);
        Is("경기: 브라우저가 앞 → 안 건드림", WinRules.Enter(M.Free, W.Match, E(F.Other)), A.Refuse);
        Is("경기: 앞 창 없음 → 안 건드림", WinRules.Enter(M.Free, W.Match, E(F.None)), A.Refuse);
        Is("경기 뒤: FM이 앞 → 얹기", WinRules.Enter(M.Free, W.Post, E(F.Fm)), A.Show);
        Is("맨 위 고정 → 안 함", WinRules.Enter(M.Free, W.Match, E(F.Fm, pin: true)), A.Refuse);
        Is("미니 모드 → 안 함", WinRules.Enter(M.Free, W.Match, E(F.Fm, mini: true)), A.Refuse);
        Is("화면 준비 전 → 안 함", WinRules.Enter(M.Free, W.Match, E(F.Fm, ready: false)), A.Refuse);
        Is("이유 없음 → 안 함", WinRules.Enter(M.Free, W.None, E(F.Fm)), A.Refuse);
        Is("이미 얹힘 → 유지", WinRules.Enter(M.Layer, W.Match, E(F.Fm)), A.Keep);
        Is("진행: 야고비에서 누름 → 얹고 FM에 키보드", WinRules.Enter(M.Free, W.Run, E(F.Me)), A.ShowAndHandOver);
        Is("진행: FM이 앞 → 얹기만", WinRules.Enter(M.Free, W.Run, E(F.Fm)), A.Show);
        Is("진행: FM 창 없음 → 안 함", WinRules.Enter(M.Free, W.Run, E(F.Me, fm: false)), A.Refuse);
        Is("진행: FM 최소화 → 안 함", WinRules.Enter(M.Free, W.Run, E(F.Me, iconic: true)), A.Refuse);
        Is("진행: FM 응답 없음 → 안 건드림", WinRules.Enter(M.Free, W.Run, E(F.Me, hung: true)), A.Refuse);
        Is("진행: 다른 앱이 앞 → 안 건드림", WinRules.Enter(M.Free, W.Run, E(F.Other)), A.Refuse);
        Is("진행: 고정 → 안 함", WinRules.Enter(M.Free, W.Run, E(F.Me, pin: true)), A.Refuse);

        // ── while the layer is up ──
        Is("얹힘 아님 → 할 일 없음", WinRules.Tick(M.Free, W.None, E(F.Fm)), A.None);
        Is("FM이 앞 → 유지", WinRules.Tick(M.Layer, W.Match, E(F.Fm)), A.Keep);
        Is("오버레이가 잠깐 앞 → 유지", WinRules.Tick(M.Layer, W.Match, E(F.Neutral)), A.Keep);
        Is("앞 창 없음(전환 중) → 유지", WinRules.Tick(M.Layer, W.Match, E(F.None)), A.Keep);
        Is("야고비를 눌러 활성이 됨 (경기) → 얹힌 채 유지, 버튼이 먹음", WinRules.Tick(M.Layer, W.Match, E(F.Me)), A.Keep);
        Is("야고비를 눌러 활성이 됨 (경기 끝) → 유지", WinRules.Tick(M.Layer, W.Post, E(F.Me)), A.Keep);
        Is("야고비가 활성 (진행) → 보통 창", WinRules.Tick(M.Layer, W.Run, E(F.Me)), A.ToFree);
        Is("야고비가 활성인 채 장면 시작 → FM에게 넘김", WinRules.FmFrontKind(F.Me, false), 2);
        Is("다른 앱 1초 미만 → 유지", WinRules.Tick(M.Layer, W.Match, E(F.Other, other: WinRules.OtherTicksToYield - 1)), A.Keep);
        Is("다른 앱 계속 앞 → 그 뒤로", WinRules.Tick(M.Layer, W.Match, E(F.Other, other: WinRules.OtherTicksToYield)), A.BehindOther);
        Is("작업 표시줄에서 FM 고름 → 물러남", WinRules.Tick(M.Layer, W.Match, E(F.Fm, last: F.Other)), A.StepBack);
        Is("오버레이 뒤 FM → 유지 (사용자 선택 아님)", WinRules.Tick(M.Layer, W.Match, E(F.Fm, last: F.Fm)), A.Keep);
        Is("FM 최소화 → 물러남", WinRules.Tick(M.Layer, W.Match, E(F.Fm, iconic: true)), A.StepBack);
        Is("경기: 화면 요청 끊김 → FM 뒤로", WinRules.Tick(M.Layer, W.Match, E(F.Fm, keep: WinRules.KeepSeconds + 1)), A.StepBack);
        Is("진행: 쉬는 중 → 제자리에서 보통 창", WinRules.Tick(M.Layer, W.Run, E(F.Fm, keep: WinRules.KeepSeconds + 1)), A.ToFree);
        Is("얹힌 채 고정 켬 → 보통 창", WinRules.Tick(M.Layer, W.Match, E(F.Fm, pin: true)), A.ToFree);
        Is("얹힌 채 미니 → 보통 창", WinRules.Tick(M.Layer, W.Run, E(F.Fm, mini: true)), A.ToFree);

        // ── Space in the 진행 layer ──
        Is("Space: 진행 얹힘 + FM 키보드 + 마우스가 야고비 위", WinRules.SpaceKey(M.Layer, W.Run, F.Fm, true, false), true);
        Is("Space: 마우스가 FM 위 → FM 것", WinRules.SpaceKey(M.Layer, W.Run, F.Fm, false, false), false);
        Is("Space: 글 쓰는 중 → 안 가로챔", WinRules.SpaceKey(M.Layer, W.Run, F.Fm, true, true), false);
        Is("Space: 경기 중 얹힘 → FM 것 (재생/멈춤)", WinRules.SpaceKey(M.Layer, W.Match, F.Fm, true, false), false);
        Is("Space: 다른 앱이 앞 → 안 가로챔", WinRules.SpaceKey(M.Layer, W.Run, F.Other, true, false), false);
        Is("Space: 야고비가 활성 → 화면이 직접 받음", WinRules.SpaceKey(M.Layer, W.Run, F.Me, true, false), false);
        Is("Space: 보통 창 → 안 가로챔", WinRules.SpaceKey(M.Free, W.None, F.Fm, true, false), false);

        // ── a 3D clip ──
        Is("장면: FM이 이미 활성 → 야고비만 뒤로", WinRules.FmFrontKind(F.Fm, false), 1);
        Is("장면: 야고비가 활성 → FM에 넘김", WinRules.FmFrontKind(F.Me, false), 2);
        Is("장면: 오버레이가 가져감 → 되찾음", WinRules.FmFrontKind(F.Neutral, false), 3);
        Is("장면: 다른 앱이 앞 → 안 건드림", WinRules.FmFrontKind(F.Other, false), 0);
        Is("장면: 고정 → 안 건드림", WinRules.FmFrontKind(F.Fm, true), 0);

        // ── whole stories ──
        // A match watched the usual way: 20 clips, the user only clicks inside 야고비. The keyboard never changes hands.
        var d = new Desk();
        for (int i = 0; i < 20; i++)
        {
            Is("경기 " + i + ": 장면 사이 얹기", d.Layer(W.Match), A.Show);
            for (int t = 0; t < 40; t++) { if (t % 5 == 0) d.KeepAlive(); Is("경기 " + i + " 유지", d.Tick(), A.Keep); }
            Is("경기 " + i + ": 장면 시작", d.Clip(), 1);
        }
        Is("경기 20장면: 키보드 넘긴 횟수 0", d.Activations, 0);

        // 진행: ▶ pressed in 야고비, then 30 days by Space. The keyboard goes to FM once, before FM starts working.
        d = new Desk { Fg = F.Me, Last = F.Me };
        Is("진행 첫 누름", d.Layer(W.Run), A.ShowAndHandOver);
        for (int day = 0; day < 30; day++) { Is("진행 " + day, d.Layer(W.Run), A.Keep); for (int t = 0; t < 25; t++) { d.KeepAlive(); Is("진행 중 유지", d.Tick(), A.Keep); } }
        Is("진행 30일: 키보드 넘긴 횟수 1", d.Activations, 1);
        // The user reads 야고비 for a while (no keep-alive): the layer ends in place, FM still has the keyboard.
        A last = A.Keep; for (int t = 0; t < 100 && d.Mode == M.Layer; t++) last = d.Tick();
        Is("진행 쉬면 보통 창", last, A.ToFree);
        Is("쉰 뒤 다시 누름 (FM이 여전히 활성) → 넘김 없이 얹기", d.Layer(W.Run), A.Show);
        Is("키보드 넘긴 횟수 그대로 1", d.Activations, 1);
        // Typing in 야고비 (a search box): 야고비 takes the keyboard, the layer ends; the next ▶ hands it back once.
        d.Fg = F.Me; Is("글 쓰기 → 보통 창", d.Tick(), A.ToFree);
        Is("다시 ▶ → 얹고 넘김", d.Layer(W.Run), A.ShowAndHandOver);
        Is("키보드 넘긴 횟수 2", d.Activations, 2);

        // A browser comes to the front during a match: the pair goes behind it and never comes back over it.
        d = new Desk(); d.Layer(W.Match); d.Fg = F.Other;
        last = A.Keep; for (int t = 0; t < 10 && d.Mode == M.Layer; t++) last = d.Tick();
        Is("브라우저 → 그 뒤로", last, A.BehindOther);
        Is("브라우저가 앞인 동안 얹기 요청 → 거절", d.Layer(W.Match), A.Refuse);
        Is("브라우저가 앞일 때 장면 → 안 건드림", d.Clip(), 0);
        d.Fg = F.Fm; Is("FM으로 돌아오면 다시 얹기", d.Layer(W.Match), A.Show);

        // A toast flashes in front for under a second: nothing changes.
        d = new Desk(); d.Layer(W.Match); d.Fg = F.Other; for (int t = 0; t < WinRules.OtherTicksToYield - 1; t++) d.Tick();
        d.Fg = F.Fm; d.Last = F.Fm; Is("토스트 지나감 → 유지", d.Tick(), A.Keep);

        // Game Bar / Steam overlay takes the focus during a clip change: FM takes it back, 야고비 never ends up active.
        d = new Desk(); d.Layer(W.Match); d.Fg = F.Neutral; Is("오버레이가 앞 → 유지", d.Tick(), A.Keep);
        Is("오버레이가 앞일 때 장면 → FM이 되찾음", d.Clip(), 3);

        // Half time → second half → full time → post-match hold.
        d = new Desk(); Is("하프타임 얹기", d.Layer(W.Match), A.Show); Is("후반 첫 장면", d.Clip(), 1);
        Is("경기 끝 얹기", d.Layer(W.Post), A.Show);
        last = A.Keep; for (int t = 0; t < 100 && d.Mode == M.Layer; t++) last = d.Tick();
        Is("경기 뒤: 화면이 닫히면 FM 뒤로", last, A.StepBack);

        // Pin switched on mid-match: the layer ends and nothing else is asked of the window.
        d = new Desk(); d.Layer(W.Match); d.Pin = true; Is("고정 켬 → 보통 창", d.Tick(), A.ToFree);
        Is("고정 중 얹기 → 거절", d.Layer(W.Match), A.Refuse); Is("고정 중 장면 → 그대로", d.Clip(), 0);

        // FM crashes or hangs during 진행: a hung FM is never handed anything.
        d = new Desk { Fg = F.Me, Hung = true }; Is("FM 응답 없음 → 진행 얹기 거절", d.Layer(W.Run), A.Refuse);
        d = new Desk { Fg = F.Me, FmFound = false }; Is("FM 꺼짐 → 진행 얹기 거절", d.Layer(W.Run), A.Refuse);

        Console.WriteLine((_bad == 0 ? "✅ " : "❌ ") + (_n - _bad) + "/" + _n);
        return _bad == 0 ? 0 : 1;
    }
}
