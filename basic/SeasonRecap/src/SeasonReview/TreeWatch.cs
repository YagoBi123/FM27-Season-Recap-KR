using System;
using System.Globalization;
using Il2CppInterop.Runtime;

namespace SeasonReview
{
    /// <summary>
    /// tree-watch-v1 (jacob 12-25 'FM이 너무 끊기는데 야고비 때문인지'): FM's memory clean-up grew from 0.2 s to 1.4 s in one
    /// session, and no log said what piles up. One line a minute with the sizes FM already keeps for its own binding tree and
    /// script heap: compare minutes with the Yagobi window open and closed. Plain counts only: nothing is walked, collected,
    /// changed or kept. Main thread, once a minute.
    /// </summary>
    internal static class TreeWatch
    {
        private static bool _off;

        internal static void Minute()
        {
            if (_off) return;
            try
            {
                long used = IL2CPP.il2cpp_gc_get_used_size() >> 20, heap = IL2CPP.il2cpp_gc_get_heap_size() >> 20;
                string tree = "no tree";
                var b = GameReader.TryGetBindings();
                if (b != null)
                    tree = $"nodes {N(b.m_nodes?.Count)}, aliases {N(b.m_aliases?.Count)}, values {N(b.m_data?.Count - b.m_freeDataIndices?.Count)}, " +
                        $"contexts {N(b.m_contextMapping?.Count)}, callbacks {b.m_allocatedCallbackHandleCount}, opening {N(b.m_pendingOpen?.Count)}";
                Plugin.L.LogInfo($"[tree] fm heap {used}/{heap} MB, {tree}");
            }
            catch (Exception e)
            {
                _off = true;   // another FM build: say so once, never again
                Plugin.L.LogInfo("[tree] not available on this FM build: " + e.GetType().Name);
            }
        }

        private static string N(int? value) => value?.ToString(CultureInfo.InvariantCulture) ?? "-";
    }
}
