using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.Loader;
using System.Text;
using System.Threading;

namespace YagobiLoader
{
    /// <summary>
    /// hot-v1 (jacob 12-05 "매번 FM 껐다 킬 필요없게"): keeps one 야고비 core running and swaps it for a newer one while
    /// FM27 runs. No BepInEx or Unity in here (the CI runs it with test cores); <see cref="LoaderPlugin"/> feeds it
    /// the game's frames.
    ///
    /// Folder: BepInEx/plugins/SeasonRecapAI (basic edition: SeasonRecapKR)/core/
    ///   &lt;dir&gt;/YagobiCore.bin (+ live/, lang/)   one folder per version
    ///   current.txt   the folder running now        previous.txt   the one before (where a failure goes back to)
    ///   next.txt      a newer folder waiting (written last by the installer, so a half copy is never taken)
    ///   bad.txt       folders that failed (never loaded again)
    ///   good.txt      folders that ran healthy once (a later FM crash is not blamed on them)
    ///   starting.txt  a never-healthy folder being started; still there at the next FM start = it crashed FM → bad
    ///   result.txt    the last swap, for the log and Yagobi
    ///
    /// Rules: a swap only happens with the core's SwapBlocker() null (never in a match, never mid-read or mid-write),
    /// only on the main thread, only with 핫 업데이트 on (%LOCALAPPDATA%\Yagobi\hotupdate.txt not "0"; off = the
    /// waiting core is taken at the next FM start, as before). The new core is loaded and checked before the old one
    /// stops; if it does not start, or is not healthy, or keeps throwing in its first 30 seconds, the old one comes
    /// back fresh (and the old screen files with it).
    /// </summary>
    public sealed class CoreSwitch
    {
        public const string CoreFile = "YagobiCore.bin";
        public const int Api = 1;
        private const double CheckSeconds = 2, HealthySeconds = 20, WatchSeconds = 30;
        private const int MaxEarlyErrors = 20;

        private readonly string _plugin, _core, _localApp;
        private readonly Action<string> _log;
        private readonly object _hostLog, _hostConfig;
        private readonly Stopwatch _clock = Stopwatch.StartNew();
        private Core _running;
        private string _runningDir, _previousDir;
        private double _startedAt = -1, _lastCheck = -1e9, _lastBlockLog = -1e9;
        private int _earlyErrors;
        private bool _healthyMarked;
        private string _lastBlocker;
        private volatile Pending _pending;
        // swap-once-v1 (PC 12-07 5cae80c9: 6.0.93 → 6.0.93 swapped twice): the 2 s watcher must not re-queue next.txt while a swap runs
        private volatile bool _swapping;
        /// <summary>Tests: called at the start of every swap (to look in the middle of one).</summary>
        public Action SwapHookForTests;
        private Timer _watch;
        private int _watching;

        /// <summary>For tests: the core running now and what the last swap did.</summary>
        public string RunningDir => _runningDir;
        public string LastResult { get; private set; }

        /// <summary>Set by tests: the 핫 업데이트 switch without the file.</summary>
        public Func<bool> HotEnabledOverride;

        public CoreSwitch(string pluginFolder, string localAppData, Action<string> log, object hostLog, object hostConfig)
        {
            _plugin = pluginFolder;
            _core = Path.Combine(pluginFolder, "core");
            _localApp = localAppData;
            _log = log ?? (_ => { });
            _hostLog = hostLog;
            _hostConfig = hostConfig;
        }

        /// <summary>Set by tests: seconds since start, so the 20/30 second windows can be stepped through.</summary>
        public Func<double> ClockOverride;

        private double Now => ClockOverride?.Invoke() ?? _clock.Elapsed.TotalSeconds;

        // ── the core, by name (no shared types) ──

        private sealed class Core
        {
            public string Dir, Version;
            public Func<object, object, string, string> Start;
            public Action Update;
            public Func<string> SwapBlocker, Stop;
            public Func<bool> Healthy;
        }

        /// <summary>Each core gets a load context of its own; the libraries beside the loader are shared through it.</summary>
        private sealed class CoreContext : AssemblyLoadContext
        {
            private readonly string _folder;
            public CoreContext(string name, string folder) : base(name, isCollectible: false) { _folder = folder; }
            protected override Assembly Load(AssemblyName name)
            {
                if (name.Name is "StbImageSharp" or "Jint" or "Acornima")   // the last two: only the basic edition's overlay kinds
                {
                    var file = Path.Combine(_folder, name.Name + ".dll");
                    if (File.Exists(file)) return LoadFromAssemblyPath(file);
                }
                return null; // everything else (BepInEx, the game's interop) from the default context
            }
        }

        private Core Load(string dir, byte[] bytes)
        {
            bytes ??= File.ReadAllBytes(Path.Combine(_core, dir, CoreFile));
            var context = new CoreContext("YagobiCore-" + dir, _plugin);
            Assembly assembly;
            using (var stream = new MemoryStream(bytes)) assembly = context.LoadFromStream(stream);
            var type = assembly.GetType("SeasonReview.YagobiCore", throwOnError: true);
            var api = type.GetField("Api", BindingFlags.Public | BindingFlags.Static);
            int got = api == null ? -1 : Convert.ToInt32(api.GetRawConstantValue() ?? api.GetValue(null), CultureInfo.InvariantCulture);
            if (got != Api) throw new InvalidOperationException("core api " + got + " (loader knows " + Api + ")");
            T M<T>(string name) where T : Delegate => (T)Delegate.CreateDelegate(typeof(T), type.GetMethod(name, BindingFlags.Public | BindingFlags.Static)
                ?? throw new MissingMethodException("YagobiCore." + name));
            string version = "?";
            try { version = (string)type.GetProperty("Version", BindingFlags.Public | BindingFlags.Static)?.GetValue(null) ?? "?"; } catch (Exception) { }
            return new Core
            {
                Dir = dir,
                Version = version,
                Start = M<Func<object, object, string, string>>("Start"),
                Update = M<Action>("Update"),
                SwapBlocker = M<Func<string>>("SwapBlocker"),
                Stop = M<Func<string>>("Stop"),
                Healthy = M<Func<bool>>("Healthy"),
            };
        }

        // ── state files ──

        private string Read(string name) { try { var f = Path.Combine(_core, name); return File.Exists(f) ? File.ReadAllText(f).Trim() : null; } catch (Exception) { return null; } }
        private void WriteState(string name, string value) { try { Directory.CreateDirectory(_core); File.WriteAllText(Path.Combine(_core, name), value ?? ""); } catch (Exception e) { _log("[핫] " + name + " 쓰기 실패: " + e.Message); } }
        private void Delete(string name) { try { File.Delete(Path.Combine(_core, name)); } catch (Exception) { } }
        private HashSet<string> Bad() { var b = Read("bad.txt"); return new HashSet<string>((b ?? "").Split(new[] { '\n', '\r' }, StringSplitOptions.RemoveEmptyEntries).Select(x => x.Trim()), StringComparer.OrdinalIgnoreCase); }
        private void MarkBad(string dir, string why)
        {
            if (string.IsNullOrEmpty(dir)) return;
            try { Directory.CreateDirectory(_core); File.AppendAllText(Path.Combine(_core, "bad.txt"), dir + "\n"); } catch (Exception) { }
            _log("[핫] " + dir + " 은 다시 쓰지 않아요: " + why);
        }
        private bool Good(string dir) { var g = Read("good.txt"); return !string.IsNullOrEmpty(dir) && (g ?? "").Split(new[] { '\n', '\r' }, StringSplitOptions.RemoveEmptyEntries).Any(x => string.Equals(x.Trim(), dir, StringComparison.OrdinalIgnoreCase)); }
        private void MarkGood(string dir) { if (string.IsNullOrEmpty(dir) || Good(dir)) return; try { File.AppendAllText(Path.Combine(_core, "good.txt"), dir + "\n"); } catch (Exception) { } }
        private bool Usable(string dir) => !string.IsNullOrEmpty(dir) && !Bad().Contains(dir) && File.Exists(Path.Combine(_core, dir, CoreFile));

        public bool HotEnabled
        {
            get
            {
                if (HotEnabledOverride != null) return HotEnabledOverride();
                try { var f = Path.Combine(_localApp, "Yagobi", "hotupdate.txt"); return !File.Exists(f) || File.ReadAllText(f).Trim() != "0"; }
                catch (Exception) { return true; }
            }
        }

        // ── start of FM27 ──

        /// <summary>Main thread, once, as the loader plugin loads. Picks the core (a waiting one first), starts it.</summary>
        public void Boot()
        {
            Directory.CreateDirectory(_core);
            // A start that never reached "healthy" last time: that folder crashed or hung FM27.
            string crashed = Read("starting.txt");
            if (!string.IsNullOrEmpty(crashed) && Good(crashed)) { Delete("starting.txt"); crashed = null; }
            // An interrupted swap can leave live/lang ahead of current.txt. Restore the
            // selected version before Start, including when a waiting core fails at boot.
            string screens = string.IsNullOrEmpty(crashed) ? Read("current.txt") : null;
            bool PrepareScreens(string dir)
            {
                if (string.Equals(screens, dir, StringComparison.OrdinalIgnoreCase)) return true;
                screens = null; // even a failed copy may have changed some files
                try { CopyScreens(dir); screens = dir; return true; }
                catch (Exception e) { _log("[핫] " + dir + " 화면 파일 복사 실패: " + e.Message); return false; }
            }
            if (!string.IsNullOrEmpty(crashed))
            {
                MarkBad(crashed, "지난번 FM27이 이 버전을 켜다가 멈췄어요");
                Delete("starting.txt");
                string previous = Read("previous.txt");
                if (string.Equals(crashed, Read("current.txt"), StringComparison.OrdinalIgnoreCase) && Usable(previous) && PrepareScreens(previous))
                {
                    WriteState("current.txt", previous);
                    Result("rolledback", crashed, previous, "FM27 시작 중 멈춤");
                }
            }
            // A newer core that was waiting (switch off, or FM closed before a quiet moment): it goes in now.
            string next = Read("next.txt");
            if (!string.IsNullOrEmpty(next))
            {
                Delete("next.txt");
                if (Usable(next) && !string.Equals(next, Read("current.txt"), StringComparison.OrdinalIgnoreCase) && PrepareScreens(next))
                {
                    WriteState("previous.txt", Read("current.txt"));
                    WriteState("current.txt", next);
                    _log("[핫] FM27 시작: 기다리던 " + next + " 적용");
                }
            }
            foreach (var dir in new[] { Read("current.txt"), Read("previous.txt") }.Concat(NewestFirst()).Distinct(StringComparer.OrdinalIgnoreCase))
            {
                if (dir == null || dir.StartsWith("_") || !Usable(dir) || !PrepareScreens(dir)) continue;
                if (TryStart(dir, null, !Good(dir), out string why))
                {
                    if (!string.Equals(dir, Read("current.txt"), StringComparison.OrdinalIgnoreCase)) WriteState("current.txt", dir);
                    StartWatch();
                    return;
                }
                MarkBad(dir, why);
            }
            // Nothing left that is not marked bad: the installed one anyway (a 야고비 that may fail beats none at all).
            // Its screens are put back when they can be; when that copy fails (a locked file), it starts all the same.
            string last = Read("current.txt");
            if (!string.IsNullOrEmpty(last) && File.Exists(Path.Combine(_core, last, CoreFile)) && (PrepareScreens(last) || true) && TryStart(last, null, false, out _))
            {
                _log("[핫] 문제가 있었던 " + last + " 을 다시 켜 봤어요");
                StartWatch();
                return;
            }
            _log("[핫][오류] 켤 수 있는 야고비 본체가 없어요 (core 폴더). 설치 프로그램으로 다시 설치해 주세요.");
            StartWatch();
        }

        private IEnumerable<string> NewestFirst()
        {
            try { return Directory.GetDirectories(_core).Select(Path.GetFileName).OrderByDescending(d => Directory.GetLastWriteTimeUtc(Path.Combine(_core, d))).ToList(); }
            catch (Exception) { return Array.Empty<string>(); }
        }

        /// <param name="guard">starting.txt while it starts: only for a core that never ran healthy (a known-good one
        /// is not blamed for an FM crash).</param>
        private bool TryStart(string dir, byte[] bytes, bool guard, out string why)
        {
            why = null;
            Core core;
            try { core = Load(dir, bytes); }
            catch (Exception e) { why = "불러오기 실패: " + (e.InnerException ?? e).Message; return false; }
            if (guard) WriteState("starting.txt", dir);
            string error;
            try { error = core.Start(_hostLog, _hostConfig, _plugin); }
            catch (Exception e) { error = (e.InnerException ?? e).Message; }
            if (error == null && !SafeHealthy(core)) error = "대시보드 서버가 켜지지 않았어요";
            if (error != null)
            {
                try { core.Stop(); } catch (Exception) { }
                if (guard) Delete("starting.txt");
                why = "시작 실패: " + error;
                return false;
            }
            _running = core; _runningDir = dir; _startedAt = Now; _earlyErrors = 0; _healthyMarked = false;
            _log("[핫] 야고비 본체 " + core.Version + " (" + dir + ") 켜짐");
            return true;
        }

        private static bool SafeHealthy(Core c) { try { return c.Healthy(); } catch (Exception) { return false; } }

        // ── every frame ──

        /// <summary>Main thread, every frame. Never throws.</summary>
        public void Update()
        {
            var core = _running;
            if (core != null)
            {
                try { core.Update(); }
                catch (Exception e)
                {
                    if (Now - _startedAt < WatchSeconds && ++_earlyErrors >= MaxEarlyErrors && _previousDir != null)
                    {
                        _log("[핫] 새 본체가 처음 30초 동안 계속 오류: " + (e.InnerException ?? e).Message);
                        RollBack("새 버전이 켜진 뒤 계속 오류가 났어요");
                        return;
                    }
                    if (_earlyErrors < 5) _log("[핫] 본체 오류: " + (e.InnerException ?? e).Message);
                }
                if (!_healthyMarked && Now - _startedAt > HealthySeconds)
                {
                    _healthyMarked = true;
                    Delete("starting.txt");
                    MarkGood(_runningDir);
                    if (_previousDir != null) { Result("ok", Ver(_previousDir), core.Version, null); CleanOld(); }
                    _previousDir = null;
                }
            }
            var pending = _pending;
            if (pending == null || Now - _lastCheck < 1) return;
            _lastCheck = Now;
            string blocker = null;
            try { blocker = core?.SwapBlocker(); } catch (Exception e) { blocker = e.Message; }
            if (blocker != null)
            {
                if (blocker != _lastBlocker || Now - _lastBlockLog > 600) { _log("[핫] 새 버전 " + pending.Dir + " 대기: " + blocker); _lastBlockLog = Now; }
                _lastBlocker = blocker;
                return;
            }
            _pending = null;
            _swapping = true;
            try { Swap(pending); } finally { _swapping = false; }
        }

        private string Ver(string dir) { var v = Read(Path.Combine(dir, "version.txt")); return string.IsNullOrEmpty(v) ? dir : v; }

        // ── the swap ──

        private sealed class Pending { public string Dir; public byte[] Bytes; }

        /// <summary>Background (every 2 s): a waiting core with the switch on is read into memory for the main thread.</summary>
        private void StartWatch()
        {
            _watch = new Timer(Tick, null, TimeSpan.FromSeconds(CheckSeconds), TimeSpan.FromSeconds(CheckSeconds));
        }

        private void Tick(object state)
        {
            if (Interlocked.Exchange(ref _watching, 1) == 1) return;
            try { Look(); } catch (Exception) { } finally { _watching = 0; }
        }

        /// <summary>Tests call this instead of waiting for the timer.</summary>
        public void Look()
        {
            if (_swapping || _pending != null || !HotEnabled) return;
            string next = Read("next.txt");
            if (string.IsNullOrEmpty(next) || string.Equals(next, _runningDir, StringComparison.OrdinalIgnoreCase)) return;
            if (!Usable(next)) { Delete("next.txt"); _log("[핫] " + next + " 은 쓸 수 없어서 건너뜀"); return; }
            var bytes = File.ReadAllBytes(Path.Combine(_core, next, CoreFile));
            _pending = new Pending { Dir = next, Bytes = bytes };
            _lastCheck = -1e9;
        }

        private void Swap(Pending p)
        {
            // swap-once-v1: a pending copy of the folder already running is dropped (it was queued while the last swap ran)
            if (string.Equals(p.Dir, _runningDir, StringComparison.OrdinalIgnoreCase)) { if (string.Equals(Read("next.txt"), p.Dir, StringComparison.OrdinalIgnoreCase)) Delete("next.txt"); return; }
            try { SwapHookForTests?.Invoke(); } catch (Exception) { }
            var old = _running;
            string oldDir = _runningDir, from = old?.Version ?? "?";
            _log("[핫] 새 버전 " + p.Dir + " 으로 바꿔요 (지금 " + from + ")");
            // 1. the new core loads and is checked before the old one stops
            Core fresh;
            try { fresh = Load(p.Dir, p.Bytes); }
            catch (Exception e)
            {
                MarkBad(p.Dir, "불러오기 실패: " + (e.InnerException ?? e).Message);
                Delete("next.txt");
                Result("failed", from, p.Dir, "새 버전을 불러오지 못해 지금 버전 그대로예요");
                return;
            }
            // 2. the screen files kept aside, the old core stops
            string back = Path.Combine(_core, "_screens-back");
            try { Directory.CreateDirectory(back); CopyFolder(Path.Combine(_plugin, "live"), Path.Combine(back, "live"), clean: true); CopyFolder(Path.Combine(_plugin, "lang"), Path.Combine(back, "lang"), clean: true); }
            catch (Exception e) { _log("[핫] 화면 파일 백업 실패 (계속): " + e.Message); }
            try { string s = old?.Stop(); if (s != null) _log("[핫] 예전 본체 멈춤: " + s); } catch (Exception e) { _log("[핫] 예전 본체 멈춤 오류: " + (e.InnerException ?? e).Message); }
            _running = null;
            // 3. the new screen files, then the new core
            string error = null;
            try { CopyScreens(p.Dir); } catch (Exception e) { error = "화면 파일 복사 실패: " + e.Message; }
            if (error == null)
            {
                WriteState("starting.txt", p.Dir);
                try { error = fresh.Start(_hostLog, _hostConfig, _plugin); }
                catch (Exception e) { error = (e.InnerException ?? e).Message; }
                if (error == null && !SafeHealthy(fresh)) error = "대시보드 서버가 켜지지 않았어요";
            }
            if (error == null)
            {
                _running = fresh; _runningDir = p.Dir; _previousDir = oldDir; _startedAt = Now; _earlyErrors = 0; _healthyMarked = false;
                if (oldDir != null && !string.Equals(oldDir, p.Dir, StringComparison.OrdinalIgnoreCase)) WriteState("previous.txt", oldDir);
                WriteState("current.txt", p.Dir);
                if (string.Equals(Read("next.txt"), p.Dir, StringComparison.OrdinalIgnoreCase)) Delete("next.txt");
                LastResult = "started";
                _log("[핫] 새 본체 " + fresh.Version + " 켜짐 · 30초 지켜봐요");
                return;
            }
            // 4. it did not start: everything back
            try { fresh.Stop(); } catch (Exception) { }
            MarkBad(p.Dir, error);
            Delete("next.txt");
            Delete("starting.txt");
            RestoreScreens(back);
            if (oldDir != null && TryStart(oldDir, null, false, out _)) _log("[핫] 예전 본체로 되돌림");
            else _log("[핫][오류] 예전 본체도 켜지지 않았어요: " + (oldDir ?? "(없음)"));
            Result("rolledback", from, p.Dir, error);
        }

        /// <summary>The new core misbehaved in its first seconds: it stops, the one before comes back fresh.</summary>
        private void RollBack(string why)
        {
            var bad = _running; string badDir = _runningDir, to = bad?.Version;
            try { bad?.Stop(); } catch (Exception) { }
            _running = null;
            MarkBad(badDir, why);
            Delete("starting.txt");
            RestoreScreens(Path.Combine(_core, "_screens-back"));
            string prev = _previousDir; _previousDir = null;
            // back-safe-v1 (PC 12-07: a double swap left previous = the failing folder, so it 'rolled back' onto itself): the way
            // back is never the folder that just failed; then previous.txt, then folders that ran healthy, newest first, then any usable one.
            var tries = new[] { prev, Read("previous.txt") }.Concat(NewestFirst().Where(Good)).Concat(NewestFirst())
                .Where(d => !string.IsNullOrEmpty(d) && !d.StartsWith("_") && !string.Equals(d, badDir, StringComparison.OrdinalIgnoreCase) && Usable(d))
                .Distinct(StringComparer.OrdinalIgnoreCase).Take(3).ToList();
            string back = null;
            foreach (var d in tries) if (TryStart(d, null, false, out _)) { back = d; break; }
            if (back != null) { WriteState("current.txt", back); _log("[핫] 예전 본체로 되돌림 (" + back + ")"); }
            else _log("[핫][오류] 되돌릴 본체를 켜지 못했어요");
            Result("rolledback", Ver(back ?? prev ?? "?"), to ?? badDir, why);
        }

        // ── files ──

        private void CopyScreens(string dir)
        {
            foreach (var part in new[] { "live", "lang" })
            {
                string from = Path.Combine(_core, dir, part);
                if (Directory.Exists(from)) CopyFolder(from, Path.Combine(_plugin, part), clean: false);
            }
        }

        private void RestoreScreens(string back)
        {
            try
            {
                foreach (var part in new[] { "live", "lang" })
                {
                    string from = Path.Combine(back, part);
                    if (Directory.Exists(from)) CopyFolder(from, Path.Combine(_plugin, part), clean: false);
                }
            }
            catch (Exception e) { _log("[핫] 화면 파일 되돌리기 실패: " + e.Message); }
        }

        /// <summary>Copies the files of one folder (no sub folders). clean: the target is emptied first (only the backup).
        /// Files that are only in the target (mod-ystat.js and other add-ons) are left alone otherwise.</summary>
        private static void CopyFolder(string from, string to, bool clean)
        {
            if (!Directory.Exists(from)) return;
            if (clean && Directory.Exists(to)) foreach (var f in Directory.GetFiles(to)) File.Delete(f);
            Directory.CreateDirectory(to);
            foreach (var f in Directory.GetFiles(from))
            {
                string target = Path.Combine(to, Path.GetFileName(f));
                string temp = target + ".yhot";
                File.Copy(f, temp, true);
                File.Copy(temp, target, true);   // whole file in place (a page asking at that moment gets the old or the new one)
                File.Delete(temp);
            }
        }

        /// <summary>Keeps the folders in use (current, previous, waiting) and the newest two others; deletes the rest.</summary>
        private void CleanOld()
        {
            try
            {
                var keep = new HashSet<string>(new[] { Read("current.txt"), Read("previous.txt"), Read("next.txt") }.Where(x => !string.IsNullOrEmpty(x)), StringComparer.OrdinalIgnoreCase);
                foreach (var d in NewestFirst().Where(d => !d.StartsWith("_") && !keep.Contains(d)).Skip(2))
                    try { Directory.Delete(Path.Combine(_core, d), true); } catch (Exception) { }
            }
            catch (Exception) { }
        }

        /// <summary>core/result.txt, and Yagobi's update\last.txt (the one line it shows; same format as Yagobi-Setup's).</summary>
        private void Result(string result, string from, string to, string error)
        {
            LastResult = result;
            string at = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture);
            var lines = new List<string> { "result=" + result, "from=" + (from ?? ""), "to=" + (to ?? ""), "at=" + at, "error=" + (error ?? "").Replace("\r", " ").Replace("\n", " "), "log=", "hot=1" };
            WriteState("result.txt", string.Join("\n", lines));
            _log("[핫] 결과: " + result + " " + from + " → " + to + (error != null ? " · " + error : ""));
            try
            {
                string folder = Path.Combine(_localApp, "Yagobi", "update");
                Directory.CreateDirectory(folder);
                string file = Path.Combine(folder, "last.txt");
                int fails = 0;
                try
                {
                    var old = File.Exists(file) ? File.ReadAllLines(file, Encoding.UTF8) : new string[0];
                    if (old.Any(l => l == "to=" + (to ?? ""))) int.TryParse(old.Where(l => l.StartsWith("fails=")).Select(l => l.Substring(6)).FirstOrDefault(), out fails);
                }
                catch (Exception) { }
                if (result == "ok") fails = 0; else fails++;
                lines.Add("fails=" + fails);
                File.WriteAllLines(file, lines, new UTF8Encoding(false));
            }
            catch (Exception) { }
        }

        /// <summary>FM27 closing: the timer stops (the core itself ends with the process).
        /// FM27 closed normally, so a core still in its first 20 seconds did not crash it: its starting.txt goes.</summary>
        public void Dispose()
        {
            try { _watch?.Dispose(); } catch (Exception) { }
            if (_running != null && string.Equals(Read("starting.txt"), _runningDir, StringComparison.OrdinalIgnoreCase)) Delete("starting.txt");
        }
    }
}
