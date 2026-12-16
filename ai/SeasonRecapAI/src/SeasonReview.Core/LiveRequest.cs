using System;
using System.Buffers;
using System.IO;
using System.Text;

namespace SeasonReview
{
    internal static class LiveRequest
    {
        // Keep the original 8 KiB cap even if the pool supplies a larger bucket.
        // Neither the returned string nor any body prefix aliases the rented array.
        internal static string ReadHead(Stream stream, out byte[] rest, ArrayPool<byte> pool = null)
        {
            const int Limit = 8192;
            rest = Array.Empty<byte>();
            pool ??= ArrayPool<byte>.Shared;
            byte[] bytes = pool.Rent(Limit);
            try
            {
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
                        return Encoding.ASCII.GetString(bytes, 0, i);
                    }
                }
                return null;
            }
            finally { pool.Return(bytes, clearArray: true); }
        }
    }
}
