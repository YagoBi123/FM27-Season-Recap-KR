using System;
using System.IO;
using System.Runtime.CompilerServices;
using System.Text;
using System.Threading.Tasks;

namespace SeasonReview
{
    // Pure arithmetic and file IO. No texture, panel or game object crosses this boundary.
    internal static class RecapPng
    {
        public const int Width = 1280, Height = 720;
        public readonly record struct Bounds(double X, double Y, double Width, double Height);
        public readonly record struct Pixels(int X, int Y, int Width, int Height);

        // Panel coordinates are top-down, texture coordinates bottom-up. Use the actual
        // full-screen UIDocument bounds so window DPI and UI scaling cancel out.
        public static Pixels Crop(Bounds screen, Bounds box, int width, int height, bool cover = false)
        {
            if (width < 1 || height < 1 || !(screen.Width > 0 && screen.Height > 0 && box.Width > 0 && box.Height > 0))
                throw new ArgumentOutOfRangeException(nameof(box));
            int Edge(double value, int limit, bool first)
            {
                if (!double.IsFinite(value) || value < -1 || value > limit + 1)
                    throw new ArgumentOutOfRangeException(nameof(box)); // fail closed on an invalid layout
                return (int)Math.Clamp(first != cover ? Math.Ceiling(value) : Math.Floor(value), 0, limit);
            }
            double x = box.X - screen.X, y = box.Y - screen.Y;
            int left = Edge(width * x / screen.Width, width, true);
            int right = Edge(width * (x + box.Width) / screen.Width, width, false);
            int top = Edge(height * y / screen.Height, height, true);
            int bottom = Edge(height * (y + box.Height) / screen.Height, height, false);
            if (right <= left || bottom <= top) throw new ArgumentOutOfRangeException(nameof(box));
            return new Pixels(left, height - bottom, right - left, bottom - top);
        }

        public static Pixels Fit(Pixels crop)
        {
            if (crop.Width < 1 || crop.Height < 1) throw new ArgumentOutOfRangeException(nameof(crop));
            double scale = Math.Min((double)Width / crop.Width, (double)Height / crop.Height);
            int w = Math.Max(1, (int)Math.Round(crop.Width * scale));
            int h = Math.Max(1, (int)Math.Round(crop.Height * scale));
            return new Pixels((Width - w) / 2, (Height - h) / 2, w, h);
        }

        // RGBA32 on little-endian Windows. Always emit opaque pixels even when the
        // back buffer has zero alpha. Clamp both samples to the panel for edge privacy.
        public static void Compose(Span<uint> screen, int stride, Pixels crop, Span<uint> output, uint background, Pixels progress)
        {
            if (stride <= 0 || screen.Length % stride != 0 || output.Length != Width * Height)
                throw new ArgumentOutOfRangeException(nameof(stride));
            int rows = screen.Length / stride;
            static bool Fits(Pixels p, int w, int h) => p.X >= 0 && p.Y >= 0 && p.Width > 0 && p.Height > 0
                && p.X <= w - p.Width && p.Y <= h - p.Height;
            if (!Fits(crop, stride, rows)) throw new ArgumentOutOfRangeException(nameof(crop));
            var fit = Fit(crop);
            background |= 0xff000000u;
            output.Fill(background);
            if (progress != default)
            {
                if (!Fits(progress, stride, rows)) throw new ArgumentOutOfRangeException(nameof(progress));
                for (int y = 0; y < progress.Height; ++y)
                    screen.Slice((progress.Y + y) * stride + progress.X, progress.Width).Fill(background);
            }

            // Pixel centres, 8-bit bilinear weights, one X plan per frame.
            Span<(int Left, int Right, uint T)> columns = stackalloc (int, int, uint)[fit.Width];
            static (int, int, uint) Axis(int i, int count, int size)
            {
                double p = Math.Clamp((i + 0.5) * size / count - 0.5, 0, size - 1);
                int a = (int)p;
                return (a, Math.Min(a + 1, size - 1), (uint)((p - a) * 256));
            }
            for (int x = 0; x < fit.Width; x++) columns[x] = Axis(x, fit.Width, crop.Width);
            for (int y = 0; y < fit.Height; y++)
            {
                var (a, b, ty) = Axis(y, fit.Height, crop.Height);
                var rowA = screen.Slice((crop.Y + a) * stride + crop.X, crop.Width);
                var rowB = screen.Slice((crop.Y + b) * stride + crop.X, crop.Width);
                var row = output.Slice((fit.Y + y) * Width + fit.X, fit.Width);
                for (int x = 0; x < row.Length; x++)
                {
                    var (l, r, tx) = columns[x];
                    row[x] = Mix(Mix(rowA[l], rowA[r], tx), Mix(rowB[l], rowB[r], tx), ty);
                }
            }
        }

        [MethodImpl(MethodImplOptions.AggressiveInlining)]
        private static uint Mix(uint a, uint b, uint t)
        {
            const uint rb = 0xff00ff, g = 0x00ff00;
            uint u = 256 - t;
            return 0xff000000u | ((((a & rb) * u + (b & rb) * t) >> 8) & rb)
                               | ((((a & g) * u + (b & g) * t) >> 8) & g);
        }

        // Treat translations, tab titles and club names as single path components.
        internal static string Clean(string value, int limit = 64)
        {
            var result = new StringBuilder();
            foreach (char c in value ?? "")
            {
                if (result.Length >= limit) break;
                if (char.IsControl(c) || char.IsSurrogate(c)) continue;
                result.Append("<>:\"/\\|?*".Contains(c) ? '-' : c);
            }
            string s = result.ToString().Trim(' ', '.');
            if (s.Length == 0) return "_";
            string device = s.Split('.')[0].TrimEnd().ToUpperInvariant();
            if (device is "CON" or "NUL" or "PRN" or "AUX" or "CONIN$" or "CONOUT$" ||
                (device.Length == 4 && (device.StartsWith("COM", StringComparison.Ordinal) || device.StartsWith("LPT", StringComparison.Ordinal))
                    && "0123456789¹²³".Contains(device[3]))) s = "_" + s;
            return s;
        }

        public static string Folder(string documents, string root, string club, string season)
        {
            if (!Path.IsPathFullyQualified(documents)) throw new DirectoryNotFoundException();
            return Path.Combine(documents, Clean(root, 32), Clean(club, 50) + " " + Clean(season, 18));
        }

        // This worker receives two ordinary strings and a copy of the encoded PNG, nothing else.
        public static Task<(string File, Exception Error)> WriteAsync(string folder, string stem, byte[] bytes)
        {
            DiskWrites.Demand("PNG export");
            return Task.Run<(string, Exception)>(() =>
            {
                try { return (Write(folder, stem, bytes), null); }
                catch (Exception error) { return (null, error); }
            });
        }

        internal static string Write(string folder, string stem, byte[] bytes)
        {
            DiskWrites.Demand("PNG export");
            if (bytes == null || bytes.Length == 0) throw new InvalidDataException();
            Directory.CreateDirectory(folder);
            string name = Clean(stem);
            for (int i = 1; ; ++i)
            {
                string path = Path.Combine(folder, name + (i == 1 ? "" : " (" + i + ")") + ".png");
                FileStream stream;
                try { stream = new FileStream(path, FileMode.CreateNew, FileAccess.Write, FileShare.None); }
                catch (IOException) when (File.Exists(path)) { continue; }
                try { using (stream) stream.Write(bytes); }
                catch
                {
                    // Only the file we just created can be incomplete. No old file is ever replaced.
                    try { File.Delete(path); } catch (Exception) { }
                    throw;
                }
                return Path.GetFileName(path);
            }
        }
    }
}
