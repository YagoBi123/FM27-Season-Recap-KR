using System;
using System.Buffers;
using System.IO;
using System.Text;

namespace SeasonReview
{
    // Synchronous writes only. No rented array escapes to an outstanding packet.
    internal static class LiveResponse
    {
        private const int Chunk = 65536;

        internal static void WriteText(Stream stream, string body, int bytes)
        {
            if (bytes <= 512)
            {
                Span<byte> scratch = stackalloc byte[512];
                int used = Encoding.UTF8.GetBytes(body.AsSpan(), scratch);
                if (used > 0) stream.Write(scratch.Slice(0, used));
                return;
            }
            byte[] block = ArrayPool<byte>.Shared.Rent(Math.Min(bytes, Chunk));
            try
            {
                if (bytes <= Chunk)
                {
                    int n = Encoding.UTF8.GetBytes(body, 0, body.Length, block, 0);
                    stream.Write(block, 0, n);
                    return;
                }
                // A report or large inbox can exceed the large-object threshold.
                // Encoder.Convert keeps UTF-16 surrogate pairs intact across writes.
                var encoder = Encoding.UTF8.GetEncoder();
                for (int pos = 0; pos < body.Length;)
                {
                    encoder.Convert(body.AsSpan(pos), block.AsSpan(0, Chunk), true, out int chars, out int n, out _);
                    if (chars == 0) throw new InvalidDataException();
                    stream.Write(block, 0, n);
                    pos += chars;
                }
            }
            finally { ArrayPool<byte>.Shared.Return(block, clearArray: true); }
        }

        internal static void WriteFile(Stream input, Stream output, int length)
        {
            if (length == 0) return;
            byte[] block = ArrayPool<byte>.Shared.Rent(Math.Min(length, Chunk));
            try
            {
                while (length > 0)
                {
                    int n = input.Read(block, 0, Math.Min(length, Chunk));
                    if (n <= 0) throw new EndOfStreamException();
                    output.Write(block, 0, n);
                    length -= n;
                }
            }
            finally { ArrayPool<byte>.Shared.Return(block, clearArray: true); }
        }
    }
}
