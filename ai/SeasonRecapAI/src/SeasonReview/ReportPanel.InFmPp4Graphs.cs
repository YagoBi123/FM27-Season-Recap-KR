using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // Called exclusively by the main-thread board refresh. A texture belongs to a player,
        // not to his current rank. Sorting only rebinds it. ClearPpMatchTextures owns disposal.
        private sealed class Pp4Plot
        {
            public Texture2D Texture;
            public Array Samples;
            public int Minute = -1;
            public DateTime Next;
        }

        private readonly Dictionary<(bool Opponent, string Name, int Number), Pp4Plot> _pp4Plots = new();
        private readonly Pp4Plot[] _pp4Pressure = { new(), new() };
        private readonly Texture2D[] _pp4Drawn = new Texture2D[25]; // 24 players + header
        private readonly VisualElement[] _pp4Slots = new VisualElement[25];

        private void ClearPp4Graphs()
        {
            _pp4Plots.Clear();
            for (int i = 0; i < _pp4Pressure.Length; i++) _pp4Pressure[i] = new();
            Array.Clear(_pp4Drawn);
            Array.Clear(_pp4Slots);
        }

        private void BindPp4Plot(int index, VisualElement slot, Texture2D texture)
        {
            if (ReferenceEquals(slot, _pp4Slots[index]) && ReferenceEquals(texture, _pp4Drawn[index])) return;
            if (texture != null) SetPicture(slot, texture);
            else slot.style.backgroundImage = new StyleBackground(StyleKeyword.None);
            _pp4Slots[index] = slot;
            _pp4Drawn[index] = texture;
        }

        private void BakePp4Plot(Pp4Plot plot, int width, int height, byte[] rgba, Array samples, int minute, DateTime now)
        {
            plot.Next = now.AddSeconds(5);
            var tex = UploadPicture(null, new ArtworkPixels(width, height, rgba), new InvalidDataException("pp4-plot"));
            if (tex == null) return;
            _ppMatchTextures.Add(tex);
            if (plot.Texture != null)
            {
                _ppMatchTextures.Remove(plot.Texture);
                UnityEngine.Object.Destroy(plot.Texture);
            }
            plot.Texture = tex;
            plot.Samples = samples;
            plot.Minute = minute;
        }

        private void UpdatePp4Spark(int row, VisualElement slot, LiveMatch.PlayerSnap p, Color col, DateTime now)
        {
            if (slot == null || (uint)row >= 24) return;
            var values = p.RatingHistory;
            if (values == null || values.Length < 2) { BindPp4Plot(row, slot, null); return; }
            var key = (_ppShowOpp, p.Name, p.No);
            if (!_pp4Plots.TryGetValue(key, out var plot)) _pp4Plots[key] = plot = new();
            if (now >= plot.Next && !ReferenceEquals(values, plot.Samples))
            {
                const int w = 34, h = 16;
                var pixels = new byte[w * h * 4];
                // Rasterize short segments in bottom-up RGBA with a one-pixel AA fringe.
                static float Y(float rating) => Math.Clamp(1f + (rating - 5.5f) * 3.5f, 1f, 14f);
                float dx = (w - 1f) / (values.Length - 1);
                for (int i = 1; i < values.Length; i++)
                {
                    float x0 = (i - 1) * dx, y0 = Y(values[i - 1]), dy = Y(values[i]) - y0;
                    int left = Math.Max(0, (int)x0 - 1), right = Math.Min(w - 1, (int)(x0 + dx) + 2);
                    for (int x = left; x <= right; x++)
                    for (int y = 0; y < h; y++)
                    {
                        float t = Math.Clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy), 0f, 1f);
                        float a = x - x0 - dx * t, b = y - y0 - dy * t;
                        var alpha = (byte)(255 * Math.Clamp(1.35f - MathF.Sqrt(a * a + b * b), 0, 1));
                        int off = (y * w + x) * 4;
                        if (alpha <= pixels[off + 3]) continue;
                        pixels[off] = (byte)(255 * col.r);
                        pixels[off + 1] = (byte)(255 * col.g);
                        pixels[off + 2] = (byte)(255 * col.b);
                        pixels[off + 3] = alpha;
                    }
                }
                BakePp4Plot(plot, w, h, pixels, values, 0, now);
            }
            BindPp4Plot(row, slot, plot.Texture);
        }

        private void UpdatePp4Momentum(VisualElement slot, LiveMatch.Detail det, bool viewHome, int minute, DateTime now)
        {
            if (slot == null) return;
            var values = det?.ppMomentum;
            if (values == null || minute < 1) { BindPp4Plot(24, slot, null); return; }
            var plot = _pp4Pressure[viewHome ? 0 : 1];
            if (now >= plot.Next && (plot.Minute != minute || !ReferenceEquals(plot.Samples, values)))
            {
                const int w = 332, h = 26, mid = h / 2;
                var pixels = new byte[w * h * 4];
                int end = minute <= 90 ? 90 : Math.Max(120, minute);
                int X(int m) => (int)Math.Round(m * (w - 2d) / end);
                void Paint(int x, int y, byte r, byte g, byte b, byte alpha = 255)
                {
                    int off = (y * w + x) * 4;
                    pixels[off] = r;
                    pixels[off + 1] = g;
                    pixels[off + 2] = b;
                    pixels[off + 3] = alpha;
                }
                for (int x = 0; x < w; x++) Paint(x, mid, 255, 255, 255, 39);
                for (int i = 1; i < values.Length && i <= minute; i++)
                {
                    if (values[i] is not float v || v == 0f) continue;
                    bool up = (v > 0) == viewHome;
                    int height = Math.Clamp((int)Math.Round(Math.Abs(v) * 11) + 1, 1, mid - 1);
                    int left = X(i - 1), right = Math.Max(left + 1, X(i) - 1);
                    for (int x = left; x < right; x++)
                    for (int j = 0; j < height; j++)
                        if (up) Paint(x, mid + j, 242, 177, 52);
                        else Paint(x, mid - 1 - j, 109, 124, 255);
                }
                for (int y = 0; y < h; y++)
                {
                    if (y % 4 < 2) Paint(X(45), y, 190, 190, 196, 180);
                    Paint(X(minute), y, 30, 200, 83);
                    Paint(X(minute) + 1, y, 30, 200, 83);
                }
                BakePp4Plot(plot, w, h, pixels, values, minute, now);
            }
            BindPp4Plot(24, slot, plot.Texture);
        }
    }
}
