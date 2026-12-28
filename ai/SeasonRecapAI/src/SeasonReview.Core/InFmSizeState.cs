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
                    case "s": Zoom = MathF.Round(Math.Clamp(n, .5f, 2f) * 20f) / 20f; break;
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
        internal float See = 1f;   // see-v1: how much of the piece is seen; 1 = whole, as drawn
        internal bool Changed => Full.Changed || Small.Changed || Compact;
        internal void ResetSizes() { Full.Reset(); Small.Reset(); }

        internal void Read(string[] tokens, bool scorer)
        {
            ResetSizes();
            Compact = false;
            See = ReadSee(tokens);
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
            (scorer ? (Compact ? " mode=small" : " mode=big") + Small.Format("c.") : "") + (See < 1f ? SeeWord(See) : "");

        internal static string FileName(string id) => "yagobi-infm-" + (id == "scorer" ? "scorer7" : id) + ".txt";

        // goal-fit-v1/v2/v3: 100 % of the GOAL scene became a tenth smaller, then 15 % more, then a tenth bigger again. A size somebody chose before that keeps the size it
        // has on the screen; the mark in the file says which 100 % it was chosen against (none = the first).
        internal const float GoalFit = .8415f;
        internal const string GoalMark = "fit=4";
        /// <summary>True when an older place file was brought over (once; the mark says so).</summary>
        internal static bool GoalAsSeen(ref string[] tokens)
        {
            if (tokens.Length < 2 || Array.IndexOf(tokens, GoalMark) >= 0) return false;
            int mark = Array.IndexOf(tokens, "fit=3"); float was = .765f;
            if (mark < 0) { mark = Array.IndexOf(tokens, "fit=2"); was = mark >= 0 ? .9f : 1f; }
            for (int i = 2; i < tokens.Length; i++)
                if (tokens[i].StartsWith("s=", StringComparison.Ordinal) && float.TryParse(tokens[i].AsSpan(2), NumberStyles.Float, CultureInfo.InvariantCulture, out float zoom) &&
                    float.IsFinite(zoom) && zoom != 1f)
                    tokens[i] = FormattableString.Invariant($"s={MathF.Round(Math.Clamp(zoom * was / GoalFit, .5f, 2f) * 20f) / 20f:0.00}");
            if (mark < 0) { Array.Resize(ref tokens, tokens.Length + 1); mark = tokens.Length - 1; }
            tokens[mark] = GoalMark;
            return true;
        }

        // ---- see-v1 (FM코리아 12-27: the other overlays see-through as well, like the fan chat) ----------------------------------
        // "a=0.80" in the place file, written only when it is not whole. The page and the bar offer 40 to 100 %.
        internal const float SeeLeast = .4f;
        internal static float SeeStep(float v) => float.IsFinite(v) ? MathF.Round(Math.Clamp(v, SeeLeast, 1f) * 20f) / 20f : 1f;
        private static string SeeWord(float see) => FormattableString.Invariant($" a={see:0.00}");
        private static bool IsSee(string token) => token.StartsWith("a=", StringComparison.Ordinal);

        internal static float ReadSee(string[] tokens)
        {
            for (int i = 2; i < tokens.Length; i++)
                if (IsSee(tokens[i]) && float.TryParse(tokens[i].AsSpan(2), NumberStyles.Float, CultureInfo.InvariantCulture, out float n)) return SeeStep(n);
            return 1f;
        }

        /// <summary>A file that says nothing but this: the piece was neither moved, sized nor folded.</summary>
        internal static bool OnlySee(string[] tokens)
        {
            if (tokens.Length < 3 || tokens[0] != "-1" || tokens[1] != "-1") return false;
            for (int i = 2; i < tokens.Length; i++) if (!IsSee(tokens[i]) && tokens[i] != GoalMark) return false;
            return true;
        }

        /// <summary>The place file with another value and nothing else changed. null = no file is needed.</summary>
        internal static string WithSee(string text, float see)
        {
            var kept = new System.Collections.Generic.List<string>((text ?? "").Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries));
            if (kept.Count < 2) { kept.Clear(); kept.Add("-1"); kept.Add("-1"); }
            bool only = kept.Count == 2 && kept[0] == "-1" && kept[1] == "-1" || OnlySee(kept.ToArray());
            if (see >= 1f && only) return null;
            kept.RemoveAll(IsSee);
            return string.Join(" ", kept) + (see < 1f ? SeeWord(see) : "");
        }

        /// <summary>The same for the file of the broadcast graphics.</summary>
        internal static string CastSee(string text, float see)
        {
            var grip = new CastGrip(); grip.Read(text); grip.See = see;
            return grip.Write() is { Length: > 0 } line ? line : null;
        }

        /// <summary>What stays of a place file when the place goes back to the first one: only how much is seen.</summary>
        internal static string AfterReset(string id, string text)
        {
            if (id == "cast") { var grip = new CastGrip(); grip.Read(text); return CastSee("", grip.See); }
            float kept = ReadSee((text ?? "").Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries));
            return kept < 1f ? WithSee(null, kept) : null;
        }

        internal const string RestMark = "brk";   // break-aside-v1: put there during a break, so it stays there in a break
        internal const string OutMark = "out";   // edge-free-v1: a place below zero is meant (without it -1 -1 says 'never moved')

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
