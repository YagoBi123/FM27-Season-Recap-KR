using System;
using System.IO;

namespace SeasonReview
{
    /// <summary>Behaviour from &lt;plugin&gt;/fake-&lt;version&gt;.txt: ok | startfail | startthrow | unhealthy | throw | block:&lt;why&gt; | stopthrow.
    /// Every call is written to &lt;plugin&gt;/calls.txt. Statics are per load context, so two versions never share them.</summary>
    public static class YagobiCore
    {
        public const int Api = 1;
        public static string Version => FakeVersion.V;
        private static string _folder;
        private static int _updates;
        private static bool _running;

        private static string Mode()
        {
            try { var f = Path.Combine(_folder ?? "", "fake-" + Version + ".txt"); return File.Exists(f) ? File.ReadAllText(f).Trim() : "ok"; }
            catch (Exception) { return "ok"; }
        }
        private static void Call(string what) { try { File.AppendAllText(Path.Combine(_folder, "calls.txt"), Version + " " + what + "\n"); } catch (Exception) { } }

        public static string Start(object log, object config, string folder)
        {
            _folder = folder;
            Call("start");
            var m = Mode();
            if (m == "startfail") return "fake start failure";
            if (m == "startthrow") throw new InvalidOperationException("fake start throw");
            if (Static.Taken) return "port taken"; // the old core did not let go of the shared thing (port 27027 in the real one)
            Static.Taken = true;
            _running = true;
            return null;
        }

        public static void Update()
        {
            _updates++;
            if (Mode() == "throw") throw new InvalidOperationException("fake update throw");
        }

        public static string SwapBlocker() { var m = Mode(); return m.StartsWith("block:") ? m.Substring(6) : null; }
        public static bool Healthy() => _running && Mode() != "unhealthy";

        public static string Stop()
        {
            Call("stop");
            if (_running) Static.Taken = false;
            _running = false;
            if (Mode() == "stopthrow") throw new InvalidOperationException("fake stop throw");
            return null;
        }
    }

    /// <summary>Stand-in for something all cores share in the process (the dashboard port): an environment variable.</summary>
    internal static class Static
    {
        public static bool Taken
        {
            get => Environment.GetEnvironmentVariable("FAKE_PORT_TAKEN") == "1";
            set => Environment.SetEnvironmentVariable("FAKE_PORT_TAKEN", value ? "1" : null);
        }
    }
}
