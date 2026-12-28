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
                // Each small pixel is the average of the exact area of the big picture it covers, partly
                // covered edge pixels counted by how much of them it covers (colours weighted by how solid
                // they are). Whole-pixel blocks alternated between 1 and 2 pixels wide for a 250 px logo
                // shrunk to 128, which left club crests ragged and soft (jacob 12-03: 스코어보드 로고).
                var resized = new byte[width * height * 4];
                double stepX = (double)result.Width / width, stepY = (double)result.Height / height;
                for (int y = 0; y < height; y++)
                {
                    double top = (height - 1 - y) * stepY, bottom = top + stepY; // rows go bottom-up for Unity
                    for (int x = 0; x < width; x++)
                    {
                        double left = x * stepX, right = left + stepX;
                        double red = 0, green = 0, blue = 0, solid = 0, area = 0;
                        for (int sy = (int)top; sy < result.Height && sy < bottom; sy++)
                        {
                            double wy = Math.Min(bottom, sy + 1) - Math.Max(top, sy);
                            if (wy <= 0) continue;
                            for (int sx = (int)left; sx < result.Width && sx < right; sx++)
                            {
                                double w = (Math.Min(right, sx + 1) - Math.Max(left, sx)) * wy;
                                if (w <= 0) continue;
                                int from = (sy * result.Width + sx) * 4;
                                double alpha = result.Data[from + 3] * w;
                                red += result.Data[from] * alpha;
                                green += result.Data[from + 1] * alpha;
                                blue += result.Data[from + 2] * alpha;
                                solid += alpha;
                                area += w;
                            }
                        }
                        int to = (y * width + x) * 4;
                        if (solid > 0)
                        {
                            resized[to] = (byte)Math.Min(255, Math.Round(red / solid));
                            resized[to + 1] = (byte)Math.Min(255, Math.Round(green / solid));
                            resized[to + 2] = (byte)Math.Min(255, Math.Round(blue / solid));
                        }
                        resized[to + 3] = (byte)(area > 0 ? Math.Min(255, Math.Round(solid / area)) : 0);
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

        // Only for the scorer card. Decode has already resized the face and flipped
        // the rows for Unity. Copy whole RGBA runs, preserving alpha and the source.
        internal ArtworkPixels CropForScorer()
        {
            if (Width <= 0 || Height <= 0 || Rgba == null || (long)Width * Height != Rgba.LongLength / 4
                || Rgba.Length % 4 != 0)
                throw new InvalidDataException("Invalid scorer portrait buffer.");

            int width = Width, height = Height;
            if ((long)Width * 178 > (long)Height * 138)
                width = Math.Max(1, (int)Math.Round(Height * 138.0 / 178.0));
            else
                height = Math.Max(1, (int)Math.Round(Width * 178.0 / 138.0));
            if (width == Width && height == Height) return this;

            int left = (Width - width) / 2;
            int bottom = Height - height; // y = 0 is the bottom, keep the top of the head
            int stride = width * 4;
            var cropped = new byte[stride * height];
            for (int y = 0; y < height; ++y)
                Buffer.BlockCopy(Rgba, ((bottom + y) * Width + left) * 4, cropped, y * stride, stride);
            return new ArtworkPixels(width, height, cropped);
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
                // A PNG that is already small enough goes out as it is: no second resample, no re-encode
                // (a 250 px logo-pack crest stays sharp and keeps the pack's own compression).
                if (bytes.Length is > 8 and < 600_000 && bytes[0] == 137 && bytes[1] == 80 && bytes[2] == 78 && bytes[3] == 71)
                {
                    using var probe = new MemoryStream(bytes, writable: false);
                    var info = ImageInfo.FromStream(probe);
                    if (info is { Width: > 0, Height: > 0 } size && Math.Max(size.Width, size.Height) <= maximumSize) return bytes;
                }
                var image = new ArtworkImage("image/png", new Lazy<byte[]>(() => bytes));
                var pixels = Decode(image, maximumSize); // rows bottom-up, as Unity wants them
                int stride = pixels.Width * 4;
                var rows = new byte[stride * pixels.Height];
                for (int y = 0; y < pixels.Height; y++) // back to top-down for PNG
                    Buffer.BlockCopy(pixels.Rgba, (pixels.Height - 1 - y) * stride, rows, y * stride, stride);
                return Png(rows, pixels.Width, pixels.Height);
            }
            catch (Exception) { return null; }
        }

        /// <summary>RGBA rows, top row first, as a PNG.</summary>
        internal static byte[] Png(byte[] rows, int width, int height)
        {
            try
            {
                int stride = width * 4;
                var raw = new byte[(stride + 1) * height]; // each row starts with 0: no filter
                for (int y = 0; y < height; y++) Buffer.BlockCopy(rows, y * stride, raw, y * (stride + 1) + 1, stride);
                using var output = new MemoryStream();
                output.Write(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 });
                var header = new byte[13];
                WriteBigEndian(header, 0, width);
                WriteBigEndian(header, 4, height);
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
