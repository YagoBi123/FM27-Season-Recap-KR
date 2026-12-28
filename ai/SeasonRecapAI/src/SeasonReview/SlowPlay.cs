using System;
using System.Reflection;

namespace SeasonReview
{
    /// <summary>
    /// slow-v1: FM asks itself in every frame how fast its picture of the match runs. While a graphic lies on the grass the answer is made smaller here for two seconds or so.
    /// Nothing is written into FM: not the speed the user chose, not the match. The answer is a function of the time (CastSlow), so it is FM's own again by itself.
    /// Off unless the user switches it on (ui.castslow). The hook is set the first time it is needed; whoever never switches it on has none.
    /// Seen in FM 12-28: 11 times in a match, from 1.50 down to 0.68 and back, no fault.
    /// </summary>
    internal static class SlowPlay
    {
        internal static readonly CastSlow Clock = new();
        private static HarmonyLib.Harmony _hook; private static bool _failed;
        private static int _asked; private static float _fast, _slow, _back;

        /// <summary>
        /// Before another core takes over (never in a match): FM's code goes its own way again, and the new core sets its own hook when it needs one.
        /// Should that fail, the old hook changes nothing any more: its clock stands, and a core that was replaced stays loaded.
        /// </summary>
        internal static void Drop()
        {
            Clock.Reset(); var hook = _hook; _hook = null; if (hook == null) return;
            try { hook.UnpatchSelf(); Plugin.L.LogInfo("[slow] hook off"); } catch (Exception e) { Plugin.L.LogWarning("[slow] hook stays, idle: " + e.GetBaseException().Message); }
        }

        internal static bool Hook()
        {
            if (_hook != null) return true; if (_failed) return false;
            var hook = new HarmonyLib.Harmony("yagobi.slowplay");
            try
            {
                var ask = typeof(FM.Match.Match).GetMethod("GetActivePlaybackModeSpeed", Type.EmptyTypes);
                hook.Patch(ask, postfix: new HarmonyLib.HarmonyMethod(typeof(SlowPlay).GetMethod(nameof(AfterMatch), BindingFlags.NonPublic | BindingFlags.Static)));
                _hook = hook; Plugin.L.LogInfo("[slow] on"); return true;
            }
            catch (Exception e) { _failed = true; try { hook.UnpatchSelf(); } catch (Exception) { } Plugin.L.LogWarning("[slow] no hook: " + e.GetBaseException().Message); return false; }
        }

        private static void AfterMatch(FM.Match.Match __instance, ref float __result)
        {
            if (!Clock.Runs(Environment.TickCount64)) { if (_asked > 0 && _back <= 0) _back = __result; return; }
            try { if (__instance.m_currentPlaybackMode == FM.Match.MatchPlaybackMode.Highlight) Less(ref __result); } catch (Exception) { Clock.Stop(); }
        }

        private static void Less(ref float speed) { _asked++; _fast = speed; speed *= (float)Clock.At(Environment.TickCount64); _slow = _asked == 1 ? speed : Math.Min(_slow, speed); }

        internal static void Clear() { _asked = 0; _fast = _slow = _back = 0; }
        internal static bool Seen => _asked > 0;
        /// <summary>FM has asked again since, and got its own speed.</summary>
        internal static bool Back => _back > 0;
        internal static string Said() => FormattableString.Invariant($"FM asked {_asked} times, its speed {_fast:0.00}, lowest given {_slow:0.00}, afterwards {_back:0.00}");
    }
}
