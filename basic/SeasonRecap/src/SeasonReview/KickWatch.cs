using System;
using FM.GamePlugin;
using Il2CppInterop.Runtime;
using SI.Core;

namespace SeasonReview
{
    /// <summary>
    /// kick-now-v1 (jacob 12-14 02:31 KST '경기 시작 20분 가까이되어서 다 나타났어'; PC log late20: FM sent EventFmxMatchKickedOff at
    /// 02:31:04, the 6/15 s match probe saw the match only at 02:31:18, and FM had already run the opening to 15′). FM tells the game
    /// when a match kicks off; this only LISTENS for that event (any event whose name has 'KickedOff' or 'KickOff') and keeps one
    /// number, so the next frame asks for the match state at once instead of waiting for the probe timer. Nothing is sent or changed.
    /// </summary>
    internal static class KickWatch
    {
        /// <summary>Environment.TickCount of the last kick-off event; 0 = none / used.</summary>
        internal static volatile int At;
        /// <summary>fb-kick-v1: TickCount of the last kick-off event, never taken (0 = none).</summary>
        internal static volatile int Last;
        private static bool _reg;
        private static int _frames, _said;
        private static Il2CppSystem.Object _owner;

        /// <summary>True once within 60 s of a kick-off; the caller takes it (one probe per kick-off).</summary>
        public static bool Take()
        {
            int a = At; if (a == 0) return false; At = 0;
            return unchecked((uint)(Environment.TickCount - a)) < 60000u;
        }

        /// <summary>Called every frame; registers once. Never throws.</summary>
        public static void Tick()
        {
            if (_reg || ++_frames % 120 != 0) return;
            try
            {
                if (!GameSubsystems.TryGet<EventSubsystem>(out var events) || events == null) return;
                _reg = true;
                _owner = new Il2CppSystem.Object();
                events.Register<EventToPlugin>(_owner, DelegateSupport.ConvertDelegate<Il2CppSystem.Action<EventToPlugin>>(new Action<EventToPlugin>(OnEvent)));
                Plugin.L.LogInfo("Yagobi kick-off watch: listening");
            }
            catch (Exception e) { _reg = true; Plugin.L.LogWarning("Yagobi kick-off watch off: " + e.Message); }
        }

        private static void OnEvent(EventToPlugin evt)
        {
            try
            {
                string n = evt.ID.ToString();
                if (n.IndexOf("KickedOff", StringComparison.OrdinalIgnoreCase) < 0 && n.IndexOf("KickOff", StringComparison.OrdinalIgnoreCase) < 0) return;
                At = Environment.TickCount | 1; Last = At;
                if (_said++ < 10) Plugin.L.LogInfo("Yagobi kick-off seen: " + n + " → match state asked now");
            }
            catch (Exception) { }
        }
    }
}
