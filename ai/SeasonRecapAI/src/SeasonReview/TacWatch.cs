using System;
using System.Collections.Generic;
using FM.GamePlugin;
using Il2CppInterop.Runtime;
using SI.Core;

namespace SeasonReview
{
    /// <summary>
    /// tac-hide-v1 (PC 6.0.8 O1: on FM's in-match 전술 screen the fan chat and the top board stayed over FM's tactics list; FM's
    /// fast match flags still say 'playing', so the page could not tell). FM's own tactics screen tells the game when it opens
    /// (EventFmxMakingTacticalChanges) and when it closes (cancel · confirm · screen closed). This only LISTENS to those events
    /// and keeps one number; /api/version then says "tc":1 and the windows over FM step aside. Nothing is sent or changed.
    /// Yagobi's own substitutions send the same open event, so those are ignored (OwnUntil). Never longer than 3 minutes.
    /// </summary>
    internal static class TacWatch
    {
        /// <summary>Environment.TickCount when FM's tactics screen opened in a match; 0 = closed.</summary>
        internal static int OpenAt { get => LivePublished.TacAt; set => LivePublished.TacAt = value; }
        /// <summary>Set by SubWriter just before it sends FM's tactics events itself.</summary>
        internal static volatile int OwnUntil;
        private static bool _reg;
        private static int _frames;
        private static Il2CppSystem.Object _owner;
        private static readonly HashSet<int> _open = new HashSet<int>(), _close = new HashSet<int>();

        public static bool On => OpenAt != 0 && LiveMatch.LiveNow && unchecked((uint)(Environment.TickCount - OpenAt)) < 180000u;

        /// <summary>Called every frame; registers once. Never throws.</summary>
        public static void Tick()
        {
            if (!LiveMatch.LiveNow) { OpenAt = 0; return; }
            if (_reg || ++_frames % 120 != 0) return;
            try
            {
                if (!GameSubsystems.TryGet<EventSubsystem>(out var events) || events == null) return;
                _reg = true;
                _open.Add((int)InteropEventIDs.EventFmxMakingTacticalChanges);
                foreach (var n in Enum.GetNames(typeof(InteropEventIDs)))
                {
                    if (n.IndexOf("Tactic", StringComparison.OrdinalIgnoreCase) < 0) continue;
                    int id = (int)(InteropEventIDs)Enum.Parse(typeof(InteropEventIDs), n);
                    if (n.IndexOf("Cancel", StringComparison.OrdinalIgnoreCase) >= 0 || n.IndexOf("Closed", StringComparison.OrdinalIgnoreCase) >= 0
                        || n.IndexOf("Confirm", StringComparison.OrdinalIgnoreCase) >= 0 || n.IndexOf("Apply", StringComparison.OrdinalIgnoreCase) >= 0) _close.Add(id);
                    else if (n.IndexOf("ScreenOpen", StringComparison.OrdinalIgnoreCase) >= 0) _open.Add(id);
                }
                _close.ExceptWith(_open);
                _owner = new Il2CppSystem.Object();
                events.Register<EventToPlugin>(_owner, DelegateSupport.ConvertDelegate<Il2CppSystem.Action<EventToPlugin>>(new Action<EventToPlugin>(OnEvent)));
                Plugin.L.LogInfo("Yagobi tactics screen watch: open " + _open.Count + ", close " + _close.Count);
            }
            catch (Exception e) { Plugin.L.LogWarning("Yagobi tactics screen watch off: " + e.Message); }
        }

        // tac-log-v1 (PC 222 R4: every window over FM hid in every 3D clip on FM 27.2): which FM event opened / closed the watch, the first 30 times
        private static int _said;
        private static void Say(string what, int id)
        {
            try { if (_said++ < 30) Plugin.L.LogInfo("Yagobi tactics screen " + what + ": " + Enum.GetName(typeof(InteropEventIDs), id) + " (" + id + ")"); } catch (Exception) { }
        }

        private static void OnEvent(EventToPlugin evt)
        {
            try
            {
                int id = (int)evt.ID;
                if (_open.Contains(id)) { int own = OwnUntil;   /* tac-wrap-v1 (FMK 등찌 12-30, chat stayed on FM's tactics screen): with no own event OwnUntil is 0, and after 24.9 days of Windows uptime TickCount is negative, so every open event was dropped */ if ((own != 0 && unchecked(Environment.TickCount - own) < 0) || !LiveMatch.LiveNow) return; OpenAt = Environment.TickCount | 1; Say("open", id); }
                else if (_close.Contains(id)) { if (OpenAt != 0) Say("close", id); OpenAt = 0; }
            }
            catch (Exception) { }
        }
    }
}
