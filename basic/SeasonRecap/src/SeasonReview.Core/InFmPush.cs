using System;
using System.Threading;

namespace SeasonReview
{
    /// <summary>
    /// infm-push-v1: thread-safe string mailbox between LiveServer (background HTTP thread) and ReportPanel (Unity main thread).
    /// CODE REVIEW NOTE: background HTTP threads call ONLY Receive() and MarkPolled() — ZERO Unity, UI Toolkit, or FM API calls ever run here.
    /// </summary>
    internal static class InFmPushStore
    {
        internal const int MaxBodyBytes = 64 * 1024;
        private static volatile string _rawBody;
        private static volatile string _stateJson = "{\"on\":false,\"words\":[]}";
        private static long _seq, _lastPushTicks;
        internal static volatile bool PollAsked;
        /// <summary>Fable 611 FIX-1: the lab channel is on (the live answer carries infm:true so the page loads mod-infm.js only then).</summary>
        internal static volatile bool On;

        internal static string MarkPolled() { PollAsked = true; return _stateJson; }

        internal static void Receive(string body)
        {
            _rawBody = body ?? "";
            Interlocked.Exchange(ref _lastPushTicks, DateTime.UtcNow.Ticks);
            Interlocked.Increment(ref _seq);
        }

        internal static void SetState(bool on, string wordsJson)
        {
            On = on;
            _stateJson = "{\"on\":" + (on ? "true" : "false") + ",\"words\":" + (wordsJson ?? "[]") + "}";
        }

        internal static DateTime LastPushUtc
        {
            get { long t = Interlocked.Read(ref _lastPushTicks); return t <= 0 ? DateTime.MinValue : new DateTime(t, DateTimeKind.Utc); }
        }

        internal static bool TryTake(ref long seenSeq, out string body)
        {
            long cur = Interlocked.Read(ref _seq);
            if (cur == seenSeq) { body = null; return false; }
            seenSeq = cur; body = _rawBody;
            return body != null;
        }
    }
}
