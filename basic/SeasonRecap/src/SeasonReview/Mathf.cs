using System;

namespace SeasonReview
{
    /// <summary>
    /// own-math-v1: the same arithmetic as UnityEngine.Mathf, done here. In FM every call of the engine's Mathf goes through il2cpp_runtime_invoke and leaves
    /// one boxed number behind on FM's heap; a painted goal plate made several hundred thousand of them on the frame of the goal. The name is the engine's on purpose: a type of
    /// this namespace wins over a using, so all our code takes this one. System code only, so it is also safe on a worker.
    /// </summary>
    internal static class Mathf
    {
        internal const float PI = (float)Math.PI, Deg2Rad = PI * 2f / 360f, Rad2Deg = 1f / Deg2Rad;

        // Written with the engine's comparisons, so that NaN comes out the same.
        internal static float Max(float a, float b) => a > b ? a : b;
        internal static int Max(int a, int b) => a > b ? a : b;
        internal static float Max(float a, float b, float c) => Max(Max(a, b), c);
        internal static float Min(float a, float b) => a < b ? a : b;
        internal static int Min(int a, int b) => a < b ? a : b;
        internal static float Min(float a, float b, float c) => Min(Min(a, b), c);
        internal static float Clamp(float v, float min, float max) => v < min ? min : v > max ? max : v;
        internal static int Clamp(int v, int min, int max) => v < min ? min : v > max ? max : v;
        internal static float Clamp01(float v) => v < 0f ? 0f : v > 1f ? 1f : v;
        internal static float Lerp(float a, float b, float t) => a + (b - a) * Clamp01(t);
        internal static float Abs(float v) => Math.Abs(v);
        internal static int Abs(int v) => Math.Abs(v);
        internal static float Floor(float v) => (float)Math.Floor(v);
        internal static float Round(float v) => (float)Math.Round(v);
        internal static int RoundToInt(float v) => (int)Math.Round(v);
        internal static float Sqrt(float v) => (float)Math.Sqrt(v);
        internal static float Pow(float v, float p) => (float)Math.Pow(v, p);
        internal static float Sin(float v) => (float)Math.Sin(v);
        internal static float Cos(float v) => (float)Math.Cos(v);
        internal static float Atan2(float y, float x) => (float)Math.Atan2(y, x);
        internal static float Repeat(float t, float length) => Clamp(t - Floor(t / length) * length, 0f, length);
        internal static bool Approximately(float a, float b) => Abs(b - a) < Max(1E-06f * Max(Abs(a), Abs(b)), float.Epsilon * 8f);
    }
}
