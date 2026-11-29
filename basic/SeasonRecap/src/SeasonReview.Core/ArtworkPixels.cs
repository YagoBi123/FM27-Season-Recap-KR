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
                var resized = new byte[width * height * 4];
                for (int y = 0; y < height; y++)
                    for (int x = 0; x < width; x++)
                    {
                        int from = ((height - 1 - y) * result.Height / height * result.Width + x * result.Width / width) * 4;
                        int to = (y * width + x) * 4;
                        Buffer.BlockCopy(result.Data, from, resized, to, 4);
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
