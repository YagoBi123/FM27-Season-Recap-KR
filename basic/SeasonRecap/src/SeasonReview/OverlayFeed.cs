using System;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using Jint;

namespace SeasonReview
{
    /// <summary>feed-v1 (jacob 12-23 "설치 때 고르기 + 흐름 정보판까지", "야고비없이도 다 정상작동해?"): the overlay editions have no Yagobi window, yet the
    /// boards, the goal card and the 비서 say what the page says. The page's own match scripts run here in a small script engine on a thread of
    /// their own, from the kick-off to shortly after the match, and answer into the same stores the page posts to. Nothing is drawn here.
    /// This thread touches System, Jint and SeasonReview.Core only. A failure leaves the boards the plugin makes by itself.</summary>
    internal static class OverlayFeed
    {
        /// <summary>An answer to one request of the scripts; null = there is none. Set by the plugin.</summary>
        internal static Func<string, string, string, string> Http;
        /// <summary>One of the live files as text; null when it is missing.</summary>
        internal static Func<string, string> Source;
        internal static Func<string, string> Picture;    // one of the /img/ pictures in base64
        internal static Func<bool> MatchOn;
        internal static Action<string> Log;
        internal static string SaveFile;                 // what the scripts keep between matches: the matches seen, the lines already said

        private const int StepMs = 400, StayMs = 300000, SaveMs = 300000, MaxSaved = 4 * 1024 * 1024, MaxFaults = 20;
        private static int _started;
        private static volatile bool _broken;
        internal static bool Broken => _broken;

        internal static void Start()
        {
            if (Interlocked.Exchange(ref _started, 1) != 0) return;
            new Thread(Loop) { IsBackground = true, Name = "Yagobi-feed", Priority = ThreadPriority.BelowNormal }.Start();
        }

        private static void Loop()
        {
            while (!_broken)
            {
                try
                {
                    if (!MatchOn()) { Thread.Sleep(1000); continue; }
                    OneMatch();
                }
                catch (Exception e) { _broken = true; Say("off until FM27 restarts, the boards made without it stay: " + e.GetBaseException().Message); }
            }
        }

        // The engine lives for one match, so its memory is given back afterwards.
        private static void OneMatch()
        {
            var clock = Stopwatch.StartNew(); int notes = 0;
            using var js = new Engine(o => o.LimitRecursion(1500));
            js.SetValue("__now", new Func<double>(() => DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()));
            js.SetValue("__note", new Action<string>(text => { if (notes++ < 40) Say(Short(text)); }));
            js.SetValue("__http", new Func<string, string, string, string>((method, url, body) => Http(method, url, body)));
            js.SetValue("__src", new Func<string, bool>(name =>
            {
                if (name is not ("mod-infm.js" or "mod-fjcard.js" or "mod-moment.js" or "mod-bcast.js" or "mod-cupday.js" or "mod-relay.js" or "mod-coown.js" or "mod-cotone.js")) return false;   // the rest draws windows
                var text = Source(name); if (text == null) return false;
                js.Execute(text, name); return true;
            }));
            js.SetValue("__img", new Func<string, string>(url => Picture?.Invoke(url)));
            js.SetValue("__ids", string.Join(",", Ids(Source("index.html"))));
            js.SetValue("__saved", Saved());
            js.Execute(Source("mod-feedhost.js"), "mod-feedhost.js");
            string lean = Source("mod-ovlean.js"), more = Source("mod-feedpart.js"); int end = lean.LastIndexOf("})();", StringComparison.Ordinal);
            js.Execute(lean.Substring(0, end) + more + lean.Substring(end), "mod-ovlean.js"); lean = more = null;
            js.SetValue("__saved", ""); long boot = clock.ElapsedMilliseconds;

            var step = Engine.PrepareScript("__step()");   // Execute, not Invoke: only it also runs the answered promises
            long gone = -1, savedAt = clock.ElapsedMilliseconds, steps = 0, worst = 0; double spent = 0; int faults = 0;
            while (true)
            {
                long at = clock.ElapsedMilliseconds; var one = Stopwatch.StartNew();
                try { js.Execute(step); faults = 0; }
                catch (Exception e) { if (++faults == 1) Say("step: " + Short(e.Message)); if (faults >= MaxFaults) throw; }
                spent += one.Elapsed.TotalMilliseconds; worst = Math.Max(worst, one.ElapsedMilliseconds); steps++;
                if (steps == 25) Say("on, ready after " + boot + " ms, a step takes " + (spent / steps).ToString("0.0") + " ms");
                bool on = MatchOn(); gone = on ? -1 : gone < 0 ? at : gone;
                if (gone >= 0 && at - gone > StayMs) break;
                if (at - savedAt > SaveMs) { savedAt = at; Keep(js); }
                Thread.Sleep((int)Math.Clamp(StepMs - one.ElapsedMilliseconds, 50, StepMs));
            }
            Keep(js);
            Say("match over: " + steps + " steps, " + (spent / steps).ToString("0.0") + " ms each, longest " + worst + " ms");
        }

        private static System.Collections.Generic.IEnumerable<string> Ids(string page)
        {
            foreach (Match m in Regex.Matches(page ?? "", " id=\"([A-Za-z0-9_-]+)\"")) yield return m.Groups[1].Value;
        }

        private static string Saved()
        {
            try { if (SaveFile != null && File.Exists(SaveFile) && new FileInfo(SaveFile).Length <= MaxSaved) return File.ReadAllText(SaveFile, Encoding.UTF8); }
            catch (Exception e) { Say("kept notes unreadable: " + e.Message); }
            return "{}";
        }

        private static void Keep(Engine js)
        {
            try
            {
                if (SaveFile == null) return;
                string text = js.Invoke("__keep").AsString(); if (text.Length < 3 || text.Length > MaxSaved) return;
                File.WriteAllText(SaveFile + ".new", text, new UTF8Encoding(false)); File.Move(SaveFile + ".new", SaveFile, true);
            }
            catch (Exception e) { Say("could not keep notes: " + e.GetBaseException().Message); }
        }

        private static string Short(string text) => text == null ? "" : text.Length > 300 ? text.Substring(0, 300) : text;
        private static void Say(string text) { try { Log?.Invoke("[feed] " + text); } catch (Exception) { } }
    }
}
