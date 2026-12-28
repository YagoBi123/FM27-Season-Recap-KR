using System;
using System.Globalization;
using System.Runtime.CompilerServices;
using System.Threading;
using System.Text;

namespace SeasonReview
{
    // Synchronous regions only. A scope must begin and end on the same managed thread.
    // Counts allocations, not live memory, native resources or unrelated frames.
    internal static class LiveAlloc
    {
        internal const int Flags = 0, Tick = 1, Full = 2, Reader = 3, Http = 4,
            Pp = 5, Shape = 6, Queue = 7, Scorer = 8, Native = 9, Push = 10, Info = 11,
            Bottom = 12, Move = 13, Pitch = 14, Inbox = 15, Goal = 16;
        private static readonly string[] Labels = { "flags", "tick", "full", "reader", "http",
            "pp", "ppShape", "queue", "scorer", "native", "push", "info",
            "fmbottom", "move", "pitch", "inbox", "goal" };
        private static readonly long[] Totals = new long[Labels.Length];
        private static volatile int _epoch; // odd while perf is enabled
        private static volatile bool _unavailable;

        // Every enabled interval owns a collector. Re-enabling cannot revive an old
        // request. Count each finished request and all its synchronous allocations
        // together, including parsing, 304 responses, errors and aborted sockets.
        private static volatile Routes _routes;
        private static string _lastHttp = "none";
        internal static string TakeHttp()
        {
            string value = _lastHttp;
            _lastHttp = "none";
            return value;
        }

        internal sealed class Routes
        {
            // Fixed keys only. Never retain request URLs, launch tokens, player
            // names, save names, POST bodies or unbounded keys from local clients.
            private static readonly string[] Names =
            {
                "/api/version", "live.full", "live.partial", "/api/match",
                "image", "asset", "report", "rejected", "other",
                "/api/ai", "/api/ai/ask", "/api/ai/models", "/api/ai/notes", "/api/ai/setup", "/api/ai/test",
                "/api/ai/usage", "/api/ai/write", "/api/capa", "/api/career-link", "/api/club", "/api/comp-scorers", "/api/compat",
                "/api/continue", "/api/continue/fm", "/api/diag/bundle", "/api/diag/feedback", "/api/diag/feedback/open",
                "/api/fm/follow", "/api/fm/open", "/api/inbox", "/api/inbox/open", "/api/infm", "/api/infm/config", "/api/infm/perf",
                "/api/infm/push", "/api/ingame", "/api/lab/league", "/api/lab/teams", "/api/log",
                "/api/office/control", "/api/match/pause", "/api/match/sub", "/api/match/tweak", "/api/perf", "/api/pitch",
                "/api/pitch/clips", "/api/plugins", "/api/plugins/toggle", "/api/preview", "/api/preview/book",
                "/api/refresh", "/api/scout/deep", "/api/scout/filter", "/api/scout/world", "/api/tactics/book",
                "/api/tactics/files", "/api/tactics/mine", "/api/tactics/pilocks", "/api/training/apply",
                "/api/update", "/api/update/check", "/api/update/install",
            };
            private static readonly System.Collections.Generic.Dictionary<string, int> Api = Index();
            private static System.Collections.Generic.Dictionary<string, int> Index()
            {
                var index = new System.Collections.Generic.Dictionary<string, int>(StringComparer.Ordinal);
                for (int i = 0; i < Names.Length; i++)
                    if (Names[i].StartsWith("/api/", StringComparison.Ordinal)) index.Add(Names[i], i);
                return index;
            }

            private readonly object _gate = new();
            private readonly long[] _counts = new long[Names.Length], _bytes = new long[Names.Length];

            private static int Classify(string path, string target)
            {
                if (path == null) return 7;
                if (path == "/api/live") return Partial(target) ? 2 : 1;
                if (Api.TryGetValue(path, out int id)) return id;
                if (path.StartsWith("/img/", StringComparison.Ordinal)) return 4;
                if (path == "/" || path.EndsWith(".js", StringComparison.Ordinal) ||
                    path.EndsWith(".html", StringComparison.Ordinal) || path.EndsWith(".css", StringComparison.Ordinal) ||
                    path.EndsWith(".woff2", StringComparison.Ordinal) || path.EndsWith(".webp", StringComparison.Ordinal)) return 5;
                return path == "/report" ? 6 : 8;
            }

            internal void Record(string path, string target, long bytes)
            {
                int i = Classify(path, target);
                lock (_gate)
                {
                    _counts[i]++;
                    if (bytes > 0) _bytes[i] += bytes;
                }
            }

            internal string Take(out long total, bool available)
            {
                // Copy the counters under the lock, then format only once per minute.
                Span<long> counts = stackalloc long[Names.Length];
                Span<long> bytes = stackalloc long[Names.Length];
                lock (_gate)
                {
                    _counts.AsSpan().CopyTo(counts);
                    _bytes.AsSpan().CopyTo(bytes);
                    Array.Clear(_counts, 0, _counts.Length);
                    Array.Clear(_bytes, 0, _bytes.Length);
                }
                var line = new StringBuilder(160);
                total = 0;
                for (int i = 0; i < Names.Length; i++)
                {
                    if (i >= 4 && counts[i] == 0) continue;
                    total += bytes[i];
                    string name = Names[i];
                    if (line.Length != 0) line.Append(',');
                    line.Append(name.AsSpan(name.StartsWith("/api/", StringComparison.Ordinal) ? 5 : 0))
                        .Append(':').Append(counts[i].ToString(CultureInfo.InvariantCulture))
                        .Append('/').Append(available ? bytes[i].ToString(CultureInfo.InvariantCulture) : "n/a");
                }
                return line.ToString();
            }
        }

        // Match the exact dispatch condition, including the old fallback to full for
        // URLs with an unrecognized query. Do not change the page's polling rhythm.
        internal static bool Partial(string target) => target != null && target.EndsWith("?m=1", StringComparison.Ordinal);

        internal static HttpScope BeginHttp() => new HttpScope(_routes);
        internal readonly struct HttpScope
        {
            private readonly Routes _owner;
            private readonly long _start;
            internal HttpScope(Routes owner)
            {
                _owner = owner;
                _start = owner != null && !_unavailable ? Sample() : 0;
            }

            internal void Complete(string path, string target)
            {
                if (_owner == null || _owner != _routes) return;
                long bytes = _unavailable ? 0 : Sample() - _start;
                _owner.Record(path, target, bytes);
            }
        }

        internal static void Enable(bool enabled)
        {
            if (((_epoch & 1) != 0) == enabled) return;
            if (enabled)
            {
                for (int i = 0; i < Totals.Length; ++i) Interlocked.Exchange(ref Totals[i], 0);
                _unavailable = false;
            }
            _lastHttp = "none";
            _routes = enabled ? new Routes() : null;
            _epoch = unchecked(_epoch + 1);
        }

        [MethodImpl(MethodImplOptions.AggressiveInlining)]
        internal static Scope Measure(int site)
        {
            int epoch = _epoch;
            return (epoch & 1) == 0 || _unavailable ? default : new Scope(site, epoch);
        }

        private static long Sample()
        {
            try { return GC.GetAllocatedBytesForCurrentThread(); }
            catch (Exception) { _unavailable = true; return 0; }
        }

        internal readonly struct Scope : IDisposable
        {
            private readonly int _site, _started;
            private readonly long _before;

            internal Scope(int site, int epoch)
            {
                _site = site;
                _started = epoch;
                _before = Sample();
            }

            [MethodImpl(MethodImplOptions.AggressiveInlining)]
            public void Dispose()
            {
                if (_started == 0 || _started != _epoch || _unavailable) return;
                long delta = Sample() - _before;
                if (delta > 0) Interlocked.Add(ref Totals[_site], delta);
            }
        }

        // Consume each completed interval once. Late worker completions belong to the next interval.
        internal static string TakeTop()
        {
            long http = 0, reader = 0, full = 0, inbox = 0;
            var routes = _routes;
            _lastHttp = routes == null ? "none" : routes.Take(out http, !_unavailable);
            if (_unavailable) return "n/a allocBytes=n/a";
            long a = 0, b = 0, c = 0;
            int ia = 0, ib = 0, ic = 0;
            for (int i = 0; i < Totals.Length; ++i)
            {
                long n = Interlocked.Exchange(ref Totals[i], 0);
                if (i == Http) { http += n; n = http; }
                else if (i == Reader) reader = n;
                else if (i == Full) full = n;
                else if (i == Inbox) inbox = n;
                if (n > a) { c = b; ic = ib; b = a; ib = ia; a = n; ia = i; }
                else if (n > b) { c = b; ic = ib; b = n; ib = i; }
                else if (n > c) { c = n; ic = i; }
            }
            static string Item(int id, long n) => Labels[id] + ":" + n.ToString(CultureInfo.InvariantCulture);
            string top = a == 0 ? "none" : Item(ia, a) + (b > 0 ? "," + Item(ib, b) : "") + (c > 0 ? "," + Item(ic, c) : "");
            return top + " allocBytes=" + Item(Reader, reader) + "," + Item(Http, http) + "," + Item(Full, full) + "," + Item(Inbox, inbox);
        }
    }
}
