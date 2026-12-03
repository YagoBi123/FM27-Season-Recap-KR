using System;
using System.IO;
using System.Linq;
using FM.GamePlugin;
using Il2CppInterop.Runtime;
using SI.Core;

namespace SeasonReview
{
    /// <summary>
    /// v5.18 test only (developer flag file BepInEx\SeasonReview\probe-lang.flag): learns how the game's own menu sends a
    /// player on the intensive language course, so the 비서 can offer it with the manager's confirmation. Logs the events
    /// the game's screens send that are about actions, languages or courses, and the language fields a person shows.
    /// Changes nothing.
    /// </summary>
    internal static partial class GameBindings
    {
        private static bool _langOn, _langChecked, _langListening, _langProps;
        private static int _langFrames;
        private static Il2CppSystem.Object _langOwner;

        public static void LangSpyTick()
        {
            if (++_langFrames % 120 != 0) return;
            try
            {
                if (!_langChecked) { _langChecked = true; _langOn = File.Exists(Path.Combine(BepInEx.Paths.BepInExRootPath, "SeasonReview", "probe-lang.flag")); }
                if (!_langOn) return;
                if (!_langListening && GameSubsystems.TryGet<EventSubsystem>(out var events) && events != null)
                {
                    _langOwner = new Il2CppSystem.Object();
                    events.Register<EventToPlugin>(_langOwner, DelegateSupport.ConvertDelegate<Il2CppSystem.Action<EventToPlugin>>(new Action<EventToPlugin>(LangEvent)));
                    _langListening = true;
                    Plugin.L.LogWarning("Yagobi lang spy: listening");
                    try
                    {
                        if (GameSubsystems.TryGet<GameInteropSubsystem>(out var gi) && gi != null)
                            Plugin.L.LogWarning("Yagobi lang spy: action handler for language course = " + gi.TryGetActionHandler(ActionID.PersonSendOnIntensiveLanguageCourse, out var _));
                    }
                    catch (Exception e) { Plugin.L.LogWarning("Yagobi lang spy: handler check failed " + e.Message); }
                }
                if (!_langProps)
                {
                    _langProps = true;
                    foreach (var type in new[] { "FM.UI.PersonReference", "FM.UI.PlayerReference", "FM.UI.NonPlayerReference", "FM.UI.ClubReference", "FM.UI.NationReference", "FM.UI.LanguageReference" })
                    {
                        var names = GetProperties(type).Select(p => p.Name).Where(n => n.IndexOf("lang", StringComparison.OrdinalIgnoreCase) >= 0 || n.IndexOf("course", StringComparison.OrdinalIgnoreCase) >= 0 || n.IndexOf("speak", StringComparison.OrdinalIgnoreCase) >= 0 || n.IndexOf("fluen", StringComparison.OrdinalIgnoreCase) >= 0 || n.IndexOf("lesson", StringComparison.OrdinalIgnoreCase) >= 0).ToArray();
                        Plugin.L.LogWarning("Yagobi lang spy: " + type + " -> " + (names.Length == 0 ? "(none)" : string.Join(", ", names)));
                    }
                }
            }
            catch (Exception e) { _langOn = false; Plugin.L.LogWarning("Yagobi lang spy failed: " + e.Message); }
        }

        private static void LangEvent(EventToPlugin evt)
        {
            try
            {
                uint id = (uint)evt.ID;
                string name = evt.ID.ToString();
                bool hit = id == 44 || name.IndexOf("Press", StringComparison.OrdinalIgnoreCase) >= 0 || name.IndexOf("Action", StringComparison.OrdinalIgnoreCase) >= 0 || name.IndexOf("Lang", StringComparison.OrdinalIgnoreCase) >= 0
                    || name.IndexOf("Course", StringComparison.OrdinalIgnoreCase) >= 0 || name.IndexOf("Confirm", StringComparison.OrdinalIgnoreCase) >= 0 || name.IndexOf("Dialog", StringComparison.OrdinalIgnoreCase) >= 0;
                var target = evt.Target;
                string t = target == null ? "null" : target.GetIl2CppType().FullName + " " + TrainingSpy.SafeIdentity(target);
                // Every event is listed by name (short), the matching ones with their data.
                if (!hit) { Plugin.L.LogInfo("Yagobi lang spy (other): " + name + " (" + id + ") target=" + t); return; }
                var data = evt.DataToSend;
                Plugin.L.LogWarning("Yagobi lang spy: " + name + " (" + id + ") target=" + t + " data=" + (data == null ? "null" : TrainingSpy.Describe(data)));
            }
            catch (Exception e) { Plugin.L.LogWarning("Yagobi lang spy: event read failed " + e.Message); }
        }
    }
}
