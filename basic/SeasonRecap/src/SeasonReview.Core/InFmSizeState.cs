using System;
using System.Globalization;

namespace SeasonReview
{
    // Place file tail only. The established x, y and min prefix belongs to the mover.
    // Ratios are relative to this view's natural size, never to the previous drag.
    internal sealed class InFmSizeState
    {
        internal sealed class Size
        {
            internal float Zoom = 1, Width = 1, Height = 1, OffsetX, OffsetY;
            internal bool Changed => Zoom != 1 || Width != 1 || Height != 1 || OffsetX != 0 || OffsetY != 0;

            internal void Reset()
            {
                Zoom = Width = Height = 1;
                OffsetX = OffsetY = 0;
            }

            internal void Read(string key, float n)
            {
                switch (key)
                {
                    case "s": Zoom = MathF.Round(Math.Clamp(n, .8f, 2f) * 20f) / 20f; break;
                    case "w": Width = Math.Clamp(n, .6f, 2f); break;
                    case "h": Height = Math.Clamp(n, .6f, 2f); break;
                    case "dx": OffsetX = Math.Clamp(n, -3840f, 3840f); break;
                    case "dy": OffsetY = Math.Clamp(n, -2160f, 2160f); break;
                }
            }

            internal string Format(string prefix) => FormattableString.Invariant(
                $" {prefix}s={Zoom:0.00} {prefix}w={Width:0.####} {prefix}h={Height:0.####} {prefix}dx={OffsetX:0.##} {prefix}dy={OffsetY:0.##}");
        }

        internal readonly Size Full = new(), Small = new();
        internal bool Compact;
        internal Size Active => Compact ? Small : Full;
        internal bool Changed => Full.Changed || Small.Changed || Compact;
        internal void ResetSizes() { Full.Reset(); Small.Reset(); }

        internal void Read(string[] tokens, bool scorer)
        {
            ResetSizes();
            Compact = false;
            for (int i = 2; i < tokens.Length; ++i)
            {
                string t = tokens[i];
                if (scorer && t == "mode=small") { Compact = true; continue; }
                if (scorer && t == "mode=big") { Compact = false; continue; }
                int split = t.IndexOf('=');
                if (split < 1 || !float.TryParse(t.AsSpan(split + 1), NumberStyles.Float, CultureInfo.InvariantCulture, out float n) ||
                    !float.IsFinite(n)) continue;
                string key = t.Substring(0, split);
                if (scorer && key.StartsWith("c.", StringComparison.Ordinal)) Small.Read(key.Substring(2), n);
                else Full.Read(key, n);
            }
        }

        internal string Format(bool scorer) => Full.Format("") +
            (scorer ? (Compact ? " mode=small" : " mode=big") + Small.Format("c.") : "");

        internal static string FileName(string id) => "yagobi-infm-" + (id == "scorer" ? "scorer7" : id) + ".txt";

        internal static bool ResetToken(ref string token)
        {
            int split = token.IndexOf('=');
            if (split < 1) return false;
            string key = token.Substring(0, split);
            string axis = key.StartsWith("c.", StringComparison.Ordinal) ? key.Substring(2) : key;
            if (axis is not ("s" or "w" or "h" or "dx" or "dy")) return false;
            token = key + (axis is "dx" or "dy" ? "=0" : "=1.00");
            return true;
        }

        internal static float Drag(float start, float delta, float length)
        {
            if (!float.IsFinite(delta) || !float.IsFinite(length) || length < 1) return start;
            return Math.Clamp(start * (length + delta) / length, .6f, 2f);
        }
    }
}
