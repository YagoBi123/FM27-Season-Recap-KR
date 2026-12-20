using System;
using System.Buffers;
using System.Globalization;
using System.Threading;

namespace SeasonReview
{
    // Shared with the HTTP worker. The ring contains only detached immutable
    // frame strings. Never hold Gate while formatting a reply or writing a socket.
    internal static class PitchWire
    {
        private const int Keep = 40;
        private static readonly object Gate = new();
        private static readonly string[] Frames = new string[Keep];
        private static readonly System.Diagnostics.Stopwatch Clock = System.Diagnostics.Stopwatch.StartNew();
        private static long _seq, _wantedUntil;
        private static int _still;
        internal static volatile string Note = "아직 안 읽음";
        internal static long Milliseconds => Clock.ElapsedMilliseconds;
        internal static bool Wanted(DateTime now) => now.Ticks <= Volatile.Read(ref _wantedUntil);

        internal static void Publish(string frame, int still)
        {
            lock (Gate)
            {
                Frames[(int)(++_seq % Keep)] = frame;
                _still = still;
            }
        }

        internal static long Since(string target)
        {
            int index = target.IndexOf("since=", StringComparison.Ordinal);
            if (index < 0) return 0;
            var value = target.AsSpan(index + 6);
            int end = value.IndexOf('&');
            return long.TryParse(end < 0 ? value : value.Slice(0, end), NumberStyles.None,
                CultureInfo.InvariantCulture, out long parsed) ? parsed : 0;
        }

        internal static string Json(long since)
        {
            Volatile.Write(ref _wantedUntil, DateTime.UtcNow.AddSeconds(4).Ticks);
            var frames = ArrayPool<string>.Shared.Rent(Keep);
            try
            {
                int count = 0, chars = 0, still;
                long seq;
                lock (Gate)
                {
                    seq = _seq;
                    still = _still;
                    // Clamp stale clients to the ring. Increment only when s < seq
                    // so an out-of-order client or long.MaxValue never wraps.
                    for (long s = Math.Max(0, Math.Max(since, seq - Keep)); s < seq;)
                    {
                        var frame = Frames[(int)(++s % Keep)];
                        frames[count++] = frame;
                        chars += frame.Length;
                    }
                }
                string note = Esc(Note);
                string header = string.Create(CultureInfo.InvariantCulture,
                    $"{{\"seq\":{seq},\"now\":{Milliseconds},\"still\":{still},\"note\":\"{note}\",\"f\":[");
                // Exactly one joined body. No 4096-char builder, temporary numeric
                // strings or repeated expansion when a client catches up.
                return string.Create(header.Length + chars + Math.Max(0, count - 1) + 2,
                    (header, frames, count), static (dest, state) =>
                    {
                        state.header.AsSpan().CopyTo(dest);
                        int offset = state.header.Length;
                        for (int i = 0; i < state.count; i++)
                        {
                            if (i != 0) dest[offset++] = ',';
                            var frame = state.frames[i];
                            frame.AsSpan().CopyTo(dest.Slice(offset));
                            offset += frame.Length;
                        }
                        dest[offset++] = ']';
                        dest[offset] = '}';
                    });
            }
            finally { ArrayPool<string>.Shared.Return(frames, clearArray: true); }
        }

        internal static string Esc(string value) => (value ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"")
            .Replace("\n", " ").Replace("\r", " ").Replace("\t", " ");
    }
}
