using System;
using System.IO;
using System.Linq;
using FM.GamePlugin;
using Il2CppInterop.Runtime;
using SI.Core;

namespace SeasonReview
{
    /// <summary>
    /// v5.18 test only (lab word langspy AND developer flag file BepInEx\SeasonReview\probe-lang.flag): learns how the game's own menu sends a
    /// player on the intensive language course, so the 비서 can offer it with the manager's confirmation. Logs the events
    /// the game's screens send that are about actions, languages or courses, and the language fields a person shows.
    /// Changes nothing.
    /// </summary>
    internal static partial class GameBindings
    {
        // A flag left on disk after testing must never register the event hook by itself.
        internal static volatile bool LangSpyLab;
        private static bool _langOn, _langChecked, _langListening, _langProps;
        private static int _langFrames;
        private static Il2CppSystem.Object _langOwner;

        public static void LangSpyTick()
        {
            if (!LangSpyLab || (_langChecked && !_langOn) || ++_langFrames % 120 != 0) return;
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

        [System.Runtime.InteropServices.DllImport("user32.dll")] private static extern short GetAsyncKeyState(int key);
        [System.Runtime.InteropServices.DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();
        [System.Runtime.InteropServices.DllImport("user32.dll", CharSet = System.Runtime.InteropServices.CharSet.Unicode)] private static extern int GetClassName(IntPtr w, System.Text.StringBuilder s, int n);
        // quit-why-v1 (12-15 02:40 KST: FM's quit-confirm opened mid-match and was confirmed): which keys were held and which
        // window had the focus when FM raised its quit dialog, so the next one shows if it came from Alt+F4, Esc or a click.
        private static void QuitWhy()
        {
            try
            {
                var keys = new System.Collections.Generic.List<string>();
                void K(int vk, string n) { try { if (GetAsyncKeyState(vk) < 0) keys.Add(n); } catch (Exception) { } }
                K(0x12, "Alt"); K(0x11, "Ctrl"); K(0x10, "Shift"); K(0x5B, "Win"); K(0x73, "F4"); K(0x75, "F6"); K(0x1B, "Esc"); K(0x0D, "Enter"); K(0x20, "Space"); K(0x01, "Mouse");
                var sb = new System.Text.StringBuilder(128); string cls = "-";
                try { var fg = GetForegroundWindow(); if (fg != IntPtr.Zero && GetClassName(fg, sb, 128) > 0) cls = sb.ToString(); } catch (Exception) { }
                Plugin.L.LogWarning("[quit-why] FM quit dialog · keys held " + (keys.Count == 0 ? "none" : string.Join("+", keys)) + " · focus " + cls);
            }
            catch (Exception) { }
        }
        private static void LangEvent(EventToPlugin evt)
        {
            // A live switch-off also silences an already registered handler before any interop.
            if (!LangSpyLab || !_langOn) return;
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
                if (name.IndexOf("ConfirmQuit", StringComparison.OrdinalIgnoreCase) >= 0) QuitWhy(); // quit-why-v1
                Plugin.L.LogWarning("Yagobi lang spy: " + name + " (" + id + ") target=" + t + " data=" + (data == null ? "null" : TrainingSpy.Describe(data)));
            }
            catch (Exception e) { Plugin.L.LogWarning("Yagobi lang spy: event read failed " + e.Message); }
        }
    }
}
