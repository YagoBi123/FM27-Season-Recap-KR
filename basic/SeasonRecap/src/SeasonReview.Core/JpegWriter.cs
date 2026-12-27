using System;
using System.IO;

namespace SeasonReview
{
    /// <summary>Plain RGBA rows as a baseline JPEG (4:2:0). Bytes only, so it may run on a worker: Unity's own encoder is main thread only,
    /// and a goal picture as PNG would be seven times as large.</summary>
    internal static class JpegWriter
    {
        private static readonly byte[] ZigZag = {
            0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28,
            35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63 };
        private static readonly byte[] LumaQ = {
            16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62,
            18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99 };
        private static readonly byte[] ChromaQ = {
            17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99,
            99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99 };
        // The standard Huffman tables: how many codes of each length, then the symbols.
        private static readonly byte[] DcCount = { 0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0 }, DcSymbol = { 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 };
        private static readonly byte[] AcCount = { 0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 0x7d };
        private static readonly byte[] AcSymbol = Convert.FromHexString(
            "01020300041105122131410613516107227114328191A1082342B1C11552D1F02433627282090A161718191A25262728292A3435363738393A434445464748494A"
            + "535455565758595A636465666768696A737475767778797A838485868788898A92939495969798999AA2A3A4A5A6A7A8A9AAB2B3B4B5B6B7B8B9BAC2C3C4C5C6C7"
            + "C8C9CAD2D3D4D5D6D7D8D9DAE1E2E3E4E5E6E7E8E9EAF1F2F3F4F5F6F7F8F9FA");
        private static readonly (int Code, int Length)[] Dc = Codes(DcCount, DcSymbol), Ac = Codes(AcCount, AcSymbol);
        private static readonly float[] Cos = Cosines();

        private static (int, int)[] Codes(byte[] count, byte[] symbol)
        {
            var codes = new (int, int)[256];
            for (int length = 1, code = 0, k = 0; length <= 16; length++, code <<= 1)
                for (int i = 0; i < count[length - 1]; i++) codes[symbol[k++]] = (code++, length);
            return codes;
        }

        private static float[] Cosines()
        {
            var c = new float[64];
            for (int u = 0; u < 8; u++)
                for (int x = 0; x < 8; x++) c[u * 8 + x] = (float)(Math.Cos((2 * x + 1) * u * Math.PI / 16) * (u == 0 ? Math.Sqrt(.125) : .5));
            return c;
        }

        /// <summary>rgba: width × height × 4 bytes, the top row first, or the bottom row first with flip (as Unity gives them).</summary>
        internal static byte[] Encode(byte[] rgba, int width, int height, int quality, bool flip)
        {
            if (rgba == null || width < 1 || height < 1 || width > 8192 || height > 8192 || rgba.Length < width * height * 4) return null;
            int scale = quality < 50 ? 5000 / Math.Max(1, quality) : 200 - 2 * Math.Min(100, quality);
            var tables = new int[2][] { Scaled(LumaQ, scale), Scaled(ChromaQ, scale) };
            using var output = new MemoryStream(width * height / 5);
            void Mark(int marker, params byte[] body)
            {
                output.WriteByte(0xFF); output.WriteByte((byte)marker);
                output.WriteByte((byte)((body.Length + 2) >> 8)); output.WriteByte((byte)(body.Length + 2));
                output.Write(body, 0, body.Length);
            }
            output.WriteByte(0xFF); output.WriteByte(0xD8);
            Mark(0xE0, 0x4A, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0);
            for (int t = 0; t < 2; t++)
            {
                var body = new byte[65]; body[0] = (byte)t;
                for (int i = 0; i < 64; i++) body[i + 1] = (byte)tables[t][ZigZag[i]];
                Mark(0xDB, body);
            }
            Mark(0xC0, 8, (byte)(height >> 8), (byte)height, (byte)(width >> 8), (byte)width, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1);
            Mark(0xC4, Table(0x00, DcCount, DcSymbol)); Mark(0xC4, Table(0x10, AcCount, AcSymbol));
            Mark(0xDA, 3, 1, 0, 2, 0, 3, 0, 0, 63, 0);

            var bits = new Bits(output);
            var luma = new float[256]; var cb = new float[64]; var cr = new float[64]; var block = new float[64]; var work = new float[64];
            int lastY = 0, lastCb = 0, lastCr = 0;
            for (int my = 0; my < height; my += 16)
                for (int mx = 0; mx < width; mx += 16)
                {
                    Array.Clear(cb, 0, 64); Array.Clear(cr, 0, 64);
                    for (int y = 0; y < 16; y++)
                    {
                        int row = Math.Min(height - 1, my + y); if (flip) row = height - 1 - row;
                        for (int x = 0; x < 16; x++)
                        {
                            int i = (row * width + Math.Min(width - 1, mx + x)) * 4;
                            float r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
                            luma[y * 16 + x] = .299f * r + .587f * g + .114f * b - 128f;
                            int c = (y >> 1) * 8 + (x >> 1);
                            cb[c] += (-.168736f * r - .331264f * g + .5f * b) * .25f;
                            cr[c] += (.5f * r - .418688f * g - .081312f * b) * .25f;
                        }
                    }
                    for (int part = 0; part < 4; part++)
                    {
                        int from = (part >> 1) * 128 + (part & 1) * 8;
                        for (int y = 0; y < 8; y++) Array.Copy(luma, from + y * 16, block, y * 8, 8);
                        lastY = Block(bits, block, work, tables[0], lastY);
                    }
                    lastCb = Block(bits, cb, work, tables[1], lastCb);
                    lastCr = Block(bits, cr, work, tables[1], lastCr);
                }
            bits.End();
            output.WriteByte(0xFF); output.WriteByte(0xD9);
            return output.ToArray();
        }

        private static int[] Scaled(byte[] table, int scale)
        {
            var scaled = new int[64];
            for (int i = 0; i < 64; i++) scaled[i] = Math.Clamp((table[i] * scale + 50) / 100, 1, 255);
            return scaled;
        }

        private static byte[] Table(int id, byte[] count, byte[] symbol)
        {
            var body = new byte[17 + symbol.Length];
            body[0] = (byte)id; Array.Copy(count, 0, body, 1, 16); Array.Copy(symbol, 0, body, 17, symbol.Length);
            return body;
        }

        private static int Block(Bits bits, float[] block, float[] work, int[] quant, int last)
        {
            for (int y = 0; y < 8; y++)
                for (int u = 0; u < 8; u++)
                {
                    float sum = 0;
                    for (int x = 0; x < 8; x++) sum += block[y * 8 + x] * Cos[u * 8 + x];
                    work[y * 8 + u] = sum;
                }
            Span<int> values = stackalloc int[64];
            int end = 0;
            for (int i = 0; i < 64; i++)
            {
                int at = ZigZag[i], v = at >> 3, u = at & 7; float sum = 0;
                for (int y = 0; y < 8; y++) sum += work[y * 8 + u] * Cos[v * 8 + y];
                values[i] = (int)MathF.Round(sum / quant[at]);
                if (values[i] != 0) end = i;
            }
            Value(bits, Dc, 0, values[0] - last);
            for (int i = 1, zeros = 0; i <= end; i++)
            {
                if (values[i] == 0) { zeros++; continue; }
                for (; zeros > 15; zeros -= 16) bits.Put(Ac[0xF0]);
                Value(bits, Ac, zeros << 4, values[i]); zeros = 0;
            }
            if (end < 63) bits.Put(Ac[0]);
            return values[0];
        }

        private static void Value(Bits bits, (int Code, int Length)[] codes, int run, int value)
        {
            int size = 0;
            for (int left = Math.Abs(value); left > 0; left >>= 1) size++;
            bits.Put(codes[run | size]);
            if (size > 0) bits.Put((value < 0 ? value + (1 << size) - 1 : value, size));
        }

        private sealed class Bits
        {
            private readonly Stream _to; private int _held, _count;
            internal Bits(Stream to) { _to = to; }
            internal void Put((int Code, int Length) part)
            {
                _held = _held << part.Length | part.Code; _count += part.Length;
                while (_count >= 8)
                {
                    int one = _held >> (_count - 8) & 0xFF;
                    _to.WriteByte((byte)one); if (one == 0xFF) _to.WriteByte(0);
                    _count -= 8; _held &= (1 << _count) - 1;
                }
            }
            internal void End() { if (_count > 0) Put(((1 << (8 - _count)) - 1, 8 - _count)); }
        }
    }
}
