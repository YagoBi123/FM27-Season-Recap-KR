using System;
using System.IO;
using StbImageSharp;

namespace SeasonReview
{
    internal sealed record ArtworkPixels(int Width, int Height, byte[] Rgba)
    {
        public static double? AspectRatio(byte[] bytes)
        {
            using var stream = new MemoryStream(bytes, writable: false);
            try
            {
                var info = ImageInfo.FromStream(stream);
                return info is { Width: > 0, Height: > 0 } size ? (double)size.Width / size.Height : null;
            }
            catch (Exception) { return null; }
        }

        public static ArtworkPixels Decode(ArtworkImage image, int maximumSize = 4096)
        {
            var bytes = image.Bytes ?? throw new InvalidDataException("The artwork is unavailable.");
            using var stream = new MemoryStream(bytes, writable: false);
            var info = ImageInfo.FromStream(stream);
            if (info is not { Width: > 0, Height: > 0 } size || size.Width > 4096 || size.Height > 4096
                || (long)size.Width * size.Height > 8_000_000)
                throw new InvalidDataException("Unsupported artwork dimensions.");

            stream.Position = 0;
            var result = ImageResult.FromStream(stream, ColorComponents.RedGreenBlueAlpha);
            if (Math.Max(result.Width, result.Height) > maximumSize)
            {
                double scale = (double)maximumSize / Math.Max(result.Width, result.Height);
                int width = Math.Max(1, (int)Math.Round(result.Width * scale));
                int height = Math.Max(1, (int)Math.Round(result.Height * scale));
                // Each small pixel is the average of the block of pixels it replaces (colours weighted by
                // how solid they are). Taking a single pixel from the block colFrom club logos jagged.
                var resized = new byte[width * height * 4];
                for (int y = 0; y < height; y++)
                {
                    int rowFrom = (height - 1 - y) * result.Height / height;
                    int rowTo = Math.Max(rowFrom + 1, (height - y) * result.Height / height);
                    for (int x = 0; x < width; x++)
                    {
                        int colFrom = x * result.Width / width;
                        int colTo = Math.Max(colFrom + 1, (x + 1) * result.Width / width);
                        long red = 0, green = 0, blue = 0, solid = 0;
                        int count = 0;
                        for (int sy = rowFrom; sy < rowTo && sy < result.Height; sy++)
                            for (int sx = colFrom; sx < colTo && sx < result.Width; sx++)
                            {
                                int from = (sy * result.Width + sx) * 4;
                                int alpha = result.Data[from + 3];
                                red += result.Data[from] * alpha;
                                green += result.Data[from + 1] * alpha;
                                blue += result.Data[from + 2] * alpha;
                                solid += alpha;
                                count++;
                            }
                        int to = (y * width + x) * 4;
                        if (solid > 0)
                        {
                            resized[to] = (byte)(red / solid);
                            resized[to + 1] = (byte)(green / solid);
                            resized[to + 2] = (byte)(blue / solid);
                        }
                        resized[to + 3] = (byte)(count > 0 ? solid / count : 0);
                    }
                }
                return DisplayPixels(image, width, height, resized);
            }
            int stride = result.Width * 4;
            var row = new byte[stride];
            // Unity texture uploads start at the bottom-left.
            for (int top = 0, bottom = result.Height - 1; top < bottom; top++, bottom--)
            {
                Buffer.BlockCopy(result.Data, top * stride, row, 0, stride);
                Buffer.BlockCopy(result.Data, bottom * stride, result.Data, top * stride, stride);
                Buffer.BlockCopy(row, 0, result.Data, bottom * stride, stride);
            }
            return DisplayPixels(image, result.Width, result.Height, result.Data);
        }

        /// <summary>
        /// The picture made small enough for the HTML page (longest side <paramref name="maximumSize"/>),
        /// as a PNG. Browsers ignore a CSS picture of more than about 2 MB, so big face-pack photos
        /// are shrunk before they go into the page. Null when the picture cannot be decoded.
        /// </summary>
        public static byte[] SmallPng(byte[] bytes, int maximumSize)
        {
            try
            {
                var image = new ArtworkImage("image/png", new Lazy<byte[]>(() => bytes));
                var pixels = Decode(image, maximumSize); // rows bottom-up, as Unity wants them
                int stride = pixels.Width * 4;
                var raw = new byte[(stride + 1) * pixels.Height];
                for (int y = 0; y < pixels.Height; y++)
                {
                    int source = (pixels.Height - 1 - y) * stride; // back to top-down for PNG
                    raw[y * (stride + 1)] = 0; // no filter
                    Buffer.BlockCopy(pixels.Rgba, source, raw, y * (stride + 1) + 1, stride);
                }
                using var output = new MemoryStream();
                output.Write(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 });
                var header = new byte[13];
                WriteBigEndian(header, 0, pixels.Width);
                WriteBigEndian(header, 4, pixels.Height);
                header[8] = 8; header[9] = 6; // 8-bit RGBA
                PngChunk(output, "IHDR", header);
                using (var packed = new MemoryStream())
                {
                    using (var zlib = new System.IO.Compression.ZLibStream(packed, System.IO.Compression.CompressionLevel.Optimal, leaveOpen: true))
                        zlib.Write(raw, 0, raw.Length);
                    PngChunk(output, "IDAT", packed.ToArray());
                }
                PngChunk(output, "IEND", Array.Empty<byte>());
                return output.ToArray();
            }
            catch (Exception) { return null; }
        }

        private static void WriteBigEndian(byte[] target, int at, int value)
        {
            target[at] = (byte)(value >> 24); target[at + 1] = (byte)(value >> 16);
            target[at + 2] = (byte)(value >> 8); target[at + 3] = (byte)value;
        }

        private static void PngChunk(Stream output, string type, byte[] data)
        {
            var length = new byte[4];
            WriteBigEndian(length, 0, data.Length);
            output.Write(length);
            var typeBytes = System.Text.Encoding.ASCII.GetBytes(type);
            output.Write(typeBytes);
            output.Write(data);
            uint crc = 0xFFFFFFFF;
            foreach (var part in new[] { typeBytes, data })
                foreach (byte b in part)
                {
                    crc ^= b;
                    for (int k = 0; k < 8; k++) crc = (crc & 1) != 0 ? 0xEDB88320 ^ (crc >> 1) : crc >> 1;
                }
            crc ^= 0xFFFFFFFF;
            var tail = new byte[4];
            WriteBigEndian(tail, 0, (int)crc);
            output.Write(tail);
        }

        private static ArtworkPixels DisplayPixels(ArtworkImage image, int width, int height, byte[] rgba)
        {
            if (image.FeatherTrophyEdges)
            {
                var columns = EdgeOpacity(width, 0.16f);
                var rows = EdgeOpacity(height, 0.10f);
                for (int y = 0; y < height; y++)
                    for (int x = 0; x < width; x++)
                    {
                        int alpha = (y * width + x) * 4 + 3;
                        rgba[alpha] = (byte)Math.Round(rgba[alpha] * columns[x] * rows[y]);
                    }
            }
            return new ArtworkPixels(width, height, rgba);
        }

        private static float[] EdgeOpacity(int length, float fraction)
        {
            var opacity = new float[length];
            if (length < 3)
            {
                Array.Fill(opacity, 1f);
                return opacity;
            }
            float feather = Math.Max((length - 1) * fraction, 1f);
            for (int i = 0; i < length; i++)
            {
                float t = Math.Min(Math.Min(i, length - 1 - i) / feather, 1f);
                opacity[i] = t * t * (3f - 2f * t);
            }
            return opacity;
        }
    }
}
