using System;
using System.Buffers;
using System.IO;
using System.Text;

namespace SeasonReview
{
    internal static class LiveRequest
    {
        private const int Limit = 8192;
        internal readonly record struct Head(string Method, string Target, string Path, string ETag, int Length, byte[] Rest)
        {
            // Only populated on the consent endpoints. Do not relax the checks for any other request.
            internal byte ToonSite { get; init; } = 0;
            internal bool ToonPost { get; init; } = false;
        }

        // Keep the 8 KiB cap even if the pool supplies a larger bucket. All strings and
        // the body prefix are detached from the scratch arrays before they are returned.
        private static int ReadBytes(Stream stream, byte[] bytes, out byte[] rest)
        {
            rest = Array.Empty<byte>();
            int total = 0;
            while (total < Limit)
            {
                int read = stream.Read(bytes, total, Limit - total);
                if (read <= 0) break;
                int start = Math.Max(0, total - 3);
                total += read;
                for (int i = start; i + 3 < total; i++)
                {
                    if (bytes[i] != 13 || bytes[i + 1] != 10 || bytes[i + 2] != 13 || bytes[i + 3] != 10) continue;
                    if (i + 4 < total) rest = bytes.AsSpan(i + 4, total - i - 4).ToArray();
                    return i;
                }
            }
            return -1;
        }

        // Retain the string helper for existing split-read and pool-return tests.
        internal static string ReadHead(Stream stream, out byte[] rest, ArrayPool<byte> pool = null)
        {
            pool ??= ArrayPool<byte>.Shared;
            byte[] bytes = pool.Rent(Limit);
            try
            {
                int size = ReadBytes(stream, bytes, out rest);
                return size < 0 ? null : Encoding.ASCII.GetString(bytes, 0, size);
            }
            finally { pool.Return(bytes, clearArray: true); }
        }

        // Serve's hot path. Skip the full header string, line arrays and per-header
        // strings. Only request data still needed by a handler survives this method.
        internal static int Read(Stream stream, int port, out Head request, ArrayPool<byte> pool = null)
        {
            request = default;
            pool ??= ArrayPool<byte>.Shared;
            byte[] bytes = pool.Rent(Limit);
            char[] rented = null;
            try
            {
                int size = ReadBytes(stream, bytes, out var rest);
                if (size < 0) return 0;
                Span<char> chars = size <= 1024 ? stackalloc char[1024] : (rented = ArrayPool<char>.Shared.Rent(size));
                int count = Encoding.ASCII.GetChars(bytes.AsSpan(0, size), chars);
                return Parse(chars.Slice(0, count), rest, port, out request);
            }
            finally
            {
                if (rented != null) ArrayPool<char>.Shared.Return(rented, clearArray: true);
                pool.Return(bytes, clearArray: true);
            }
        }

        private static ReadOnlySpan<char> NextLine(ref ReadOnlySpan<char> text)
        {
            int end = text.IndexOf("\r\n".AsSpan(), StringComparison.Ordinal);
            var line = end < 0 ? text : text.Slice(0, end);
            text = end < 0 ? default : text.Slice(end + 2);
            return line;
        }

        private static bool Local(ReadOnlySpan<char> address, ReadOnlySpan<char> port)
        {
            int colon = address.IndexOf(':');
            if (colon <= 0 || !address.Slice(colon + 1).SequenceEqual(port)) return false;
            var name = address.Slice(0, colon);
            return name.SequenceEqual("127.0.0.1".AsSpan()) || name.SequenceEqual("localhost".AsSpan());
        }

        private static int Parse(ReadOnlySpan<char> text, byte[] rest, int port, out Head request)
        {
            request = default;
            var first = NextLine(ref text);
            int blank = first.IndexOf(' ');
            if (blank < 0) return 400;
            var verb = first.Slice(0, blank);
            var url = first.Slice(blank + 1);
            int end = url.IndexOf(' ');
            if (end >= 0) url = url.Slice(0, end);

            Span<char> digits = stackalloc char[12];
            if (!port.TryFormat(digits, out int n, provider: System.Globalization.CultureInfo.InvariantCulture)) return 403;
            bool host = false;
            bool toon = url.StartsWith("/api/ai/toon4/".AsSpan(), StringComparison.Ordinal);
            byte site = 0, origin = 0;
            bool json = false, sizeSeen = false;
            string etag = null;
            int length = 0;
            while (!text.IsEmpty)
            {
                var line = NextLine(ref text);
                int colon = line.IndexOf(':');
                if (colon <= 0) continue;
                var name = line.Slice(0, colon).Trim();
                var value = line.Slice(colon + 1).Trim();
                if (name.Equals("Host".AsSpan(), StringComparison.OrdinalIgnoreCase))
                {
                    if (!Local(value, digits.Slice(0, n))) return 403;
                    if (toon && host) return 403;
                    if (toon) site = value[0] == '1' ? (byte)1 : (byte)2;
                    host = true;
                }
                else if (name.Equals("Origin".AsSpan(), StringComparison.OrdinalIgnoreCase))
                {
                    if (!value.StartsWith("http://".AsSpan(), StringComparison.Ordinal) || !Local(value.Slice(7), digits.Slice(0, n))) return 403;
                    if (toon && origin != 0) return 403;
                    if (toon) origin = value[7] == '1' ? (byte)1 : (byte)2;
                }
                else if (name.Equals("Content-Length".AsSpan(), StringComparison.OrdinalIgnoreCase))
                {
                    if (toon && sizeSeen) return 400;
                    sizeSeen = true;
                    int.TryParse(value, out length);
                }
                else if (toon && name.Equals("Content-Type".AsSpan(), StringComparison.OrdinalIgnoreCase))
                {
                    int endType = value.IndexOf(';');
                    if (json || !(endType < 0 ? value : value.Slice(0, endType).Trim()).Equals("application/json".AsSpan(), StringComparison.OrdinalIgnoreCase)) return 403;
                    json = true;
                }
                else if (toon && name.Equals("Transfer-Encoding".AsSpan(), StringComparison.OrdinalIgnoreCase)) return 400;
                else if (toon && name.Equals("Sec-Fetch-Site".AsSpan(), StringComparison.OrdinalIgnoreCase)
                    && !value.SequenceEqual("same-origin".AsSpan())) return 403;
                else if (name.Equals("If-None-Match".AsSpan(), StringComparison.OrdinalIgnoreCase)) etag = value.ToString();
            }
            if (!host) return 403;
            string method = verb.Equals("GET".AsSpan(), StringComparison.OrdinalIgnoreCase) ? "GET"
                : verb.Equals("POST".AsSpan(), StringComparison.OrdinalIgnoreCase) ? "POST"
                : verb.Equals("HEAD".AsSpan(), StringComparison.OrdinalIgnoreCase) ? "HEAD" : verb.ToString().ToUpperInvariant();
            int q = url.IndexOf('?');
            string path = PollPath(q < 0 ? url : url.Slice(0, q));
            string target = q < 0 ? path
                : url.SequenceEqual("/api/version?ovck=1".AsSpan()) ? "/api/version?ovck=1"
                : url.SequenceEqual("/api/live?m=1".AsSpan()) ? "/api/live?m=1"
                : url.SequenceEqual("/api/infm?chat=1".AsSpan()) ? "/api/infm?chat=1"
                : url.ToString();
            request = new Head(method, target, path, etag, length, rest)
                { ToonSite = site, ToonPost = toon && json && origin != 0 && origin == site };
            return 200;
        }

        // Reuse only fixed, exact routes. Never intern arbitrary client input.
        private static string PollPath(ReadOnlySpan<char> path)
        {
            if (path.SequenceEqual("/api/version".AsSpan())) return "/api/version";
            if (path.SequenceEqual("/api/live".AsSpan())) return "/api/live";
            if (path.SequenceEqual("/api/infm".AsSpan())) return "/api/infm";
            if (path.SequenceEqual("/api/infm/push".AsSpan())) return "/api/infm/push";
            if (path.SequenceEqual("/api/pitch".AsSpan())) return "/api/pitch";
            return path.ToString();
        }

        internal static string ReadBody(Stream stream, byte[] rest, int length, int maxBytes)
        {
            if (length <= 0) return "";
            length = Math.Min(length, maxBytes);
            if (length <= rest.Length) return Encoding.UTF8.GetString(rest, 0, length);
            byte[] buffer = ArrayPool<byte>.Shared.Rent(length);
            try
            {
                int have = rest.Length;
                Array.Copy(rest, buffer, have);
                while (have < length)
                {
                    int read = stream.Read(buffer, have, length - have);
                    if (read <= 0) break;
                    have += read;
                }
                return Encoding.UTF8.GetString(buffer, 0, have);
            }
            finally { ArrayPool<byte>.Shared.Return(buffer, clearArray: true); }
        }
    }
}
