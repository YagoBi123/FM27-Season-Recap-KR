using System;
using System.Reflection;

namespace SeasonReview
{
    /// <summary>
    /// slow-v1, TEST ONLY: FM asks itself in every frame how fast its picture of the match runs. While a graphic lies on the grass the answer is made smaller here for two seconds or so.
    /// Nothing is written into FM: not the speed the user chose, not the match. The answer is a function of the time (CastSlow), so it is FM's own again by itself.
    /// The hook is set the first time it is needed, which only the word "slow" in config/yagobi-grass.txt can do; without it FM is untouched.
    /// </summary>
    internal static class SlowPlay
    {
        internal static readonly CastSlow Clock = new();
        private static HarmonyLib.Harmony _hook; private static bool _failed;
        private static int _asked; private static float _fast, _slow;

        /// <summary>FM's own code goes through here now: the core is not swapped then.</summary>
        internal static bool Active => _hook != null;

        /// <summary>other: the second way, in case FM does not pass through the first.</summary>
        internal static bool Hook(bool other)
        {
            if (_hook != null) return true; if (_failed) return false;
            var hook = new HarmonyLib.Harmony("yagobi.slowplay");
            try
            {
                var ask = other ? typeof(FM.Match.MatchPreferences).GetMethod("GetActivePlaybackModeSpeed", new[] { typeof(FM.Match.MatchPlaybackMode), typeof(bool) }) : typeof(FM.Match.Match).GetMethod("GetActivePlaybackModeSpeed", Type.EmptyTypes);
                hook.Patch(ask, postfix: new HarmonyLib.HarmonyMethod(typeof(SlowPlay).GetMethod(other ? nameof(AfterSetting) : nameof(AfterMatch), BindingFlags.NonPublic | BindingFlags.Static)));
                _hook = hook; Plugin.L.LogInfo("[slow] hook set: " + (other ? "preferences" : "match")); return true;
            }
            catch (Exception e) { _failed = true; try { hook.UnpatchSelf(); } catch (Exception) { } Plugin.L.LogWarning("[slow] no hook: " + e.GetBaseException().Message); return false; }
        }

        private static void AfterMatch(FM.Match.Match __instance, ref float __result)
        {
            if (!Clock.Runs(Environment.TickCount64)) return;
            try { if (__instance.m_currentPlaybackMode == FM.Match.MatchPlaybackMode.Highlight) Less(ref __result); } catch (Exception) { Clock.Stop(); }
        }

        private static void AfterSetting(FM.Match.MatchPlaybackMode __0, ref float __result) { if (__0 == FM.Match.MatchPlaybackMode.Highlight && Clock.Runs(Environment.TickCount64)) Less(ref __result); }

        private static void Less(ref float speed) { _asked++; _fast = speed; speed *= (float)Clock.At(Environment.TickCount64); _slow = _asked == 1 ? speed : Math.Min(_slow, speed); }

        internal static void Clear() { _asked = 0; _fast = _slow = 0; }
        internal static string Said() => FormattableString.Invariant($"FM asked {_asked} times, its speed {_fast:0.00}, lowest given {_slow:0.00}");
    }
}
