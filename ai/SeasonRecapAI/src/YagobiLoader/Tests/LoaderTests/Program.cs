using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using YagobiLoader;

/// <summary>
/// hot-v1 loader tests. args[0] = folder with fake cores built as &lt;version&gt;/YagobiCore.dll.
/// Each case gets a fresh plugin folder; the clock is stepped by hand.
/// </summary>
internal static class Program
{
    private static string _fakes;
    private static int _failed, _passed;
    private static double _t;

    private static int Main(string[] args)
    {
        _fakes = args.Length > 0 ? args[0] : throw new ArgumentException("fake core folder");
        Run("boot starts current", BootStartsCurrent);
        Run("swap while running", SwapWhileRunning);
        Run("blocked until quiet (match)", BlockedUntilQuiet);
        Run("switch off: waits for next FM start", SwitchOff);
        Run("new core fails to start → old back", StartFailRollsBack);
        Run("new core throws at start → old back", StartThrowRollsBack);
        Run("new core unhealthy → old back", UnhealthyRollsBack);
        Run("new core keeps throwing → old back", EarlyErrorsRollBack);
        Run("crash at start → bad, previous next time", CrashGuard);
        Run("waiting core fails at boot → previous screens and language", NextFailsAtBoot);
        Run("clean FM quit right after a swap: not blamed", CleanQuitNotBlamed);
        Run("FM crash on a known-good core: not blamed", GoodCoreNotBlamed);
        Run("only a bad core left: started anyway", OnlyBadLeft);
        Run("bad core never retried", BadNeverRetried);
        Run("waiting core taken at FM start", NextAtBoot);
        Run("screens follow the core, add-ons kept", ScreensFollow);
        Run("screens restored on rollback", ScreensRestored);
        Run("old stop throws: swap still works", OldStopThrows);
        Run("wrong api refused", WrongApi);
        Run("three swaps in a row + cleanup", ThreeSwaps);
        Run("watcher looks during a swap: swapped once", LookDuringSwap);
        Run("rollback never onto the failing core", BackNeverSelf);
        Run("last.txt for Yagobi", LastTxt);
        var real = Environment.GetEnvironmentVariable("YAGOBI_REAL_CORE");
        if (!string.IsNullOrEmpty(real)) Run("real core: door found (Api 1, all methods)", () => RealCore(real));
        Console.WriteLine($"\n{_passed} passed, {_failed} failed");
        return _failed == 0 ? 0 : 1;
    }

    // ── helpers ──

    private sealed class Box
    {
        public string Plugin, Core, Local;
        public CoreSwitch S;
        public List<string> Log = new List<string>();
        public bool Hot = true;
        public string Calls => File.Exists(Path.Combine(Plugin, "calls.txt")) ? File.ReadAllText(Path.Combine(Plugin, "calls.txt")) : "";
        public void Mode(string v, string mode) => File.WriteAllText(Path.Combine(Plugin, "fake-" + v + ".txt"), mode);
        public string State(string f) { var p = Path.Combine(Core, f); return File.Exists(p) ? File.ReadAllText(p).Trim() : null; }
        public void Put(string v, string screen = null)
        {
            var dir = Path.Combine(Core, v);
            Directory.CreateDirectory(Path.Combine(dir, "live"));
            File.Copy(Path.Combine(_fakes, v, "YagobiCore.dll"), Path.Combine(dir, CoreSwitch.CoreFile), true);
            File.WriteAllText(Path.Combine(dir, "version.txt"), v);
            File.WriteAllText(Path.Combine(dir, "live", "app.js"), screen ?? "app " + v);
            Directory.CreateDirectory(Path.Combine(dir, "lang"));
            File.WriteAllText(Path.Combine(dir, "lang", "ko.txt"), "ko " + v);
        }
        public void Stage(string v, string screen = null) { Put(v, screen); File.WriteAllText(Path.Combine(Core, "next.txt"), v); }
        public CoreSwitch New()
        {
            Environment.SetEnvironmentVariable("FAKE_PORT_TAKEN", null);
            S?.Dispose();
            S = new CoreSwitch(Plugin, Local, Log.Add, null, null) { HotEnabledOverride = () => Hot, ClockOverride = () => _t };
            return S;
        }
        /// <summary>Frames for this many seconds (10 per second), with the watcher looking each second.</summary>
        public void Frames(double seconds)
        {
            int frames = (int)Math.Round(seconds * 10);
            for (int i = 1; i <= frames; i++) { _t += 0.1; S.Update(); if (i % 10 == 0) S.Look(); }
        }
        public string Screen => File.ReadAllText(Path.Combine(Plugin, "live", "app.js"));
        public string Language => File.ReadAllText(Path.Combine(Plugin, "lang", "ko.txt"));
    }

    private static Box Fresh(string current = "1.0.0")
    {
        var root = Path.Combine(Path.GetTempPath(), "yhot-" + Guid.NewGuid().ToString("N").Substring(0, 8));
        var b = new Box { Plugin = Path.Combine(root, "SeasonRecapAI"), Local = Path.Combine(root, "local") };
        b.Core = Path.Combine(b.Plugin, "core");
        Directory.CreateDirectory(b.Core);
        Directory.CreateDirectory(Path.Combine(b.Plugin, "live"));
        _t = 0;
        if (current != null)
        {
            b.Put(current);
            File.WriteAllText(Path.Combine(b.Core, "current.txt"), current);
            File.WriteAllText(Path.Combine(b.Plugin, "live", "app.js"), "app " + current);
            Directory.CreateDirectory(Path.Combine(b.Plugin, "lang"));
            File.WriteAllText(Path.Combine(b.Plugin, "lang", "ko.txt"), "ko " + current);
        }
        return b;
    }

    private static void Run(string name, Action test)
    {
        try { test(); _passed++; Console.WriteLine("✅ " + name); }
        catch (Exception e) { _failed++; Console.WriteLine("❌ " + name + ": " + e.Message); }
    }

    private static void Is(object want, object got, string what)
    {
        if (!Equals(want?.ToString(), got?.ToString())) throw new Exception($"{what}: want '{want}', got '{got}'");
    }

    private static int Count(string text, string part) => text.Split('\n').Count(l => l.Trim() == part);

    // ── cases ──

    private static void BootStartsCurrent()
    {
        var b = Fresh(); b.New().Boot();
        Is("1.0.0", b.S.RunningDir, "running");
        Is(1, Count(b.Calls, "1.0.0 start"), "starts");
        b.Frames(25);
        Is(null, b.State("starting.txt"), "starting.txt after healthy");
    }

    private static void SwapWhileRunning()
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        b.Stage("2.0.0");
        b.Frames(3);
        Is("2.0.0", b.S.RunningDir, "running");
        Is("2.0.0", b.State("current.txt"), "current");
        Is("1.0.0", b.State("previous.txt"), "previous");
        Is(null, b.State("next.txt"), "next");
        Is(1, Count(b.Calls, "1.0.0 stop"), "old stopped");
        Is(1, Count(b.Calls, "2.0.0 start"), "new started");
        Is("app 2.0.0", b.Screen, "screens");
        b.Frames(25);
        Is("ok", b.S.LastResult, "result");
        Is(null, b.State("starting.txt"), "starting.txt");
    }

    // swap-once-v1 (PC 12-07): the watcher ran while the main thread swapped, re-queued the same folder and it swapped twice
    private static void LookDuringSwap()
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        b.S.SwapHookForTests = () => b.S.Look();
        b.Stage("2.0.0");
        b.Frames(3);
        Is("2.0.0", b.S.RunningDir, "running");
        Is(1, Count(b.Calls, "2.0.0 start"), "new started once");
        Is(0, Count(b.Calls, "2.0.0 stop"), "new not stopped");
        Is("1.0.0", b.State("previous.txt"), "previous");
        Is(null, b.State("next.txt"), "next");
        b.Frames(25);
        Is("ok", b.S.LastResult, "result");
    }

    // back-safe-v1 (PC 12-07): with the way back pointing at the failing folder itself, the previous good core comes back
    private static void BackNeverSelf()
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        b.Put("2.0.0"); b.Mode("2.0.0", "throw");
        b.S.SwapHookForTests = () => typeof(CoreSwitch).GetField("_runningDir", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance).SetValue(b.S, "2.0.0");
        b.Stage("2.0.0");
        b.Frames(10);
        Is("1.0.0", b.S.RunningDir, "back on the good one");
        Is("1.0.0", b.State("current.txt"), "current");
        Is("rolledback", b.S.LastResult, "result");
    }

    private static void BlockedUntilQuiet()
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        b.Mode("1.0.0", "block:경기 중");
        b.Stage("2.0.0");
        b.Frames(60);
        Is("1.0.0", b.S.RunningDir, "still old during match");
        Is(0, Count(b.Calls, "1.0.0 stop"), "old not stopped");
        if (!b.Log.Any(l => l.Contains("경기 중"))) throw new Exception("blocker not logged");
        b.Mode("1.0.0", "ok");
        b.Frames(3);
        Is("2.0.0", b.S.RunningDir, "swapped after match");
    }

    private static void SwitchOff()
    {
        var b = Fresh(); b.Hot = false; b.New().Boot(); b.Frames(25);
        b.Stage("2.0.0");
        b.Frames(30);
        Is("1.0.0", b.S.RunningDir, "no swap with switch off");
        Is("2.0.0", b.State("next.txt"), "still waiting");
        b.New().Boot(); // next FM start
        Is("2.0.0", b.S.RunningDir, "taken at start");
        Is("app 2.0.0", b.Screen, "screens at start");
    }

    private static void FailCase(string mode, string why)
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        b.Put("2.0.0"); b.Mode("2.0.0", mode); b.Stage("2.0.0");
        b.Frames(3);
        Is("1.0.0", b.S.RunningDir, why + ": old running");
        Is("1.0.0", b.State("current.txt"), "current");
        Is("rolledback", b.S.LastResult, "result");
        Is(2, Count(b.Calls, "1.0.0 start"), "old started again");
        Is("app 1.0.0", b.Screen, "old screens back");
        if (!(b.State("bad.txt") ?? "").Contains("2.0.0")) throw new Exception("not marked bad");
        Is(null, b.State("next.txt"), "next cleared");
        Is(null, b.State("starting.txt"), "no guard on the known-good core");
        b.Frames(25);
        Is("1.0.0", b.S.RunningDir, "stays on old");
    }

    private static void StartFailRollsBack() => FailCase("startfail", "start error");
    private static void StartThrowRollsBack() => FailCase("startthrow", "start throw");
    private static void UnhealthyRollsBack() => FailCase("unhealthy", "unhealthy");

    private static void EarlyErrorsRollBack()
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        b.Put("2.0.0"); b.Mode("2.0.0", "throw"); b.Stage("2.0.0");
        b.Frames(10);
        Is("1.0.0", b.S.RunningDir, "back on old");
        Is("1.0.0", b.State("current.txt"), "current");
        Is("rolledback", b.S.LastResult, "result");
        b.Frames(30);
        Is("1.0.0", b.S.RunningDir, "stays");
        Is(1, Count(b.Calls, "2.0.0 start"), "bad not retried");
    }

    private static void CrashGuard()
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        b.Stage("2.0.0"); b.Frames(3);
        Is("2.0.0", b.S.RunningDir, "swapped");
        Is("app 2.0.0", b.Screen, "new app.js before crash");
        Is("ko 2.0.0", b.Language, "new language before crash");
        string addon = Path.Combine(b.Plugin, "live", "mod-ystat.js");
        File.WriteAllText(addon, "addon");
        // FM27 dies within 20 s of the swap (no clean quit): starting.txt is still there
        Is("2.0.0", b.State("starting.txt"), "starting.txt kept until healthy");
        b.S = null; b.New().Boot();
        Is("1.0.0", b.S.RunningDir, "previous at next start");
        Is("1.0.0", b.State("current.txt"), "current");
        Is("app 1.0.0", b.Screen, "previous app.js at next start");
        Is("ko 1.0.0", b.Language, "previous language at next start");
        Is("addon", File.ReadAllText(addon), "add-on kept across crash");
        if (!(b.State("bad.txt") ?? "").Contains("2.0.0")) throw new Exception("crashed core not bad");
    }

    private static void NextFailsAtBoot()
    {
        var b = Fresh(); b.Stage("2.0.0"); b.Mode("2.0.0", "startfail");
        b.New().Boot();
        Is(1, Count(b.Calls, "2.0.0 start"), "waiting core attempted");
        Is("1.0.0", b.S.RunningDir, "previous after failed boot");
        Is("app 1.0.0", b.Screen, "previous app.js after failed boot");
        Is("ko 1.0.0", b.Language, "previous language after failed boot");
    }

    private static void BadNeverRetried()
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        b.Put("2.0.0"); b.Mode("2.0.0", "startfail"); b.Stage("2.0.0"); b.Frames(3);
        File.WriteAllText(Path.Combine(b.Core, "next.txt"), "2.0.0");
        b.Frames(5);
        Is(1, Count(b.Calls, "2.0.0 start"), "not retried while running");
        b.New().Boot();
        Is("1.0.0", b.S.RunningDir, "not taken at boot");
    }

    private static void NextAtBoot()
    {
        var b = Fresh(); b.Stage("2.0.0");
        b.New().Boot();
        Is("2.0.0", b.S.RunningDir, "running");
        Is("1.0.0", b.State("previous.txt"), "previous");
        Is(0, Count(b.Calls, "1.0.0 start"), "old never started");
    }

    private static void ScreensFollow()
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        File.WriteAllText(Path.Combine(b.Plugin, "live", "mod-ystat.js"), "addon");
        b.Stage("2.0.0"); b.Frames(3);
        Is("app 2.0.0", b.Screen, "new screens");
        Is("addon", File.ReadAllText(Path.Combine(b.Plugin, "live", "mod-ystat.js")), "add-on kept");
        if (Directory.GetFiles(Path.Combine(b.Plugin, "live"), "*.yhot").Length > 0) throw new Exception("temp file left");
    }

    private static void ScreensRestored()
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        b.Put("2.0.0"); b.Mode("2.0.0", "throw"); b.Stage("2.0.0");
        b.Frames(1.5);
        Is("app 2.0.0", b.Screen, "new screens while trying");
        b.Frames(10);
        Is("app 1.0.0", b.Screen, "old screens after rollback");
    }

    private static void OldStopThrows()
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        b.Mode("1.0.0", "stopthrow");
        b.Stage("2.0.0"); b.Frames(3);
        Is("2.0.0", b.S.RunningDir, "swapped anyway");
    }

    private static void WrongApi()
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        var dir = Path.Combine(b.Core, "9.9.9"); Directory.CreateDirectory(dir);
        File.Copy(Path.Combine(_fakes, "api2", "YagobiCore.dll"), Path.Combine(dir, CoreSwitch.CoreFile));
        File.WriteAllText(Path.Combine(b.Core, "next.txt"), "9.9.9");
        b.Frames(3);
        Is("1.0.0", b.S.RunningDir, "kept");
        Is(0, Count(b.Calls, "1.0.0 stop"), "old never stopped");
        Is("failed", b.S.LastResult, "result");
    }

    private static void ThreeSwaps()
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        foreach (var v in new[] { "2.0.0", "3.0.0", "4.0.0", "5.0.0" }) { b.Stage(v); b.Frames(25); if (b.S.RunningDir != v) Console.WriteLine(string.Join("\n", b.Log)); Is(v, b.S.RunningDir, "running " + v); }
        var left = Directory.GetDirectories(b.Core).Select(Path.GetFileName).Where(d => !d.StartsWith("_")).OrderBy(d => d).ToArray();
        if (left.Length > 4) throw new Exception("old folders kept: " + string.Join(",", left));
        if (!left.Contains("5.0.0") || !left.Contains("4.0.0")) throw new Exception("current/previous deleted: " + string.Join(",", left));
    }

    private static void LastTxt()
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        b.Stage("2.0.0"); b.Frames(25);
        var last = File.ReadAllText(Path.Combine(b.Local, "Yagobi", "update", "last.txt"));
        foreach (var want in new[] { "result=ok", "from=1.0.0", "to=2.0.0", "hot=1", "fails=0" })
            if (!last.Contains(want)) throw new Exception("last.txt lacks " + want + ": " + last);
    }

    private static void CleanQuitNotBlamed()
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        b.Stage("2.0.0"); b.Frames(3);
        b.New().Boot(); // New() = Dispose of the old switch = FM closed normally
        Is("2.0.0", b.S.RunningDir, "kept new");
    }

    private static void GoodCoreNotBlamed()
    {
        var b = Fresh(); b.New().Boot(); b.Frames(25);
        File.WriteAllText(Path.Combine(b.Core, "starting.txt"), "1.0.0"); // as if left over
        b.S = null; b.New().Boot();
        Is("1.0.0", b.S.RunningDir, "still runs");
        if ((b.State("bad.txt") ?? "").Contains("1.0.0")) throw new Exception("good core marked bad");
    }

    private static void OnlyBadLeft()
    {
        var b = Fresh(); File.WriteAllText(Path.Combine(b.Core, "bad.txt"), "1.0.0\n");
        b.New().Boot();
        Is("1.0.0", b.S.RunningDir, "started anyway");
    }

    /// <summary>The real YagobiCore.bin (built from SeasonReview.csproj): outside the game its Start cannot run, but the
    /// loader must get past the Api check and find every method.</summary>
    private static void RealCore(string bin)
    {
        var b = Fresh(null);
        var dir = Path.Combine(b.Core, "real"); Directory.CreateDirectory(dir);
        File.Copy(bin, Path.Combine(dir, CoreSwitch.CoreFile));
        File.WriteAllText(Path.Combine(b.Core, "current.txt"), "real");
        b.New().Boot();
        var log = string.Join("\n", b.Log);
        if (log.Contains("불러오기 실패")) throw new Exception("door not found: " + log);
        if (!log.Contains("시작 실패")) throw new Exception("unexpected: " + log);
    }
}
