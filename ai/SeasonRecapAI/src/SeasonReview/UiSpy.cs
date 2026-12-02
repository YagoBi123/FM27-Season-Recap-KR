using System;
using System.IO;
using System.Reflection;
using System.Text;
using Il2CppInterop.Runtime;

namespace SeasonReview
{
    /// <summary>
    /// v5.19 test probe (jacob: "다른 프로그램들도 하는거보니까 방법은있을꺼야"): FM's own UI sends its clicks as events on the
    /// game's EventSubsystem. Choosing a team talk line is a SpeakToActionEvent, and the tactics screen sends
    /// TacticsPositionButton / FormationOption / RoleOption / ModifyTactic events. This only LISTENS: it registers a
    /// listener next to FM's own and writes each event's public fields to BepInEx\SeasonReview\uispy.txt, so 야고비 can
    /// later send the very same event a click would (same-as-UI). Nothing is sent, changed or blocked. Off unless the
    /// file BepInEx\SeasonReview\uispy.flag exists.
    /// </summary>
    internal static class UiSpy
    {
        private static SI.Core.EventSubsystem _events;
        private static Il2CppSystem.Object _owner;
        private static DateTime _next = DateTime.MinValue;
        private static string _dir, _file;
        private static bool _on, _toldOn;
        private static int _lines;

        /// <summary>Called every frame. Never throws.</summary>
        public static void Tick()
        {
            try
            {
                var now = DateTime.UtcNow;
                if (now < _next) return;
                _next = now.AddSeconds(2);
                _dir ??= Path.Combine(BepInEx.Paths.BepInExRootPath, "SeasonReview");
                _on = File.Exists(Path.Combine(_dir, "uispy.flag"));
                if (!_on) return;
                if (!SI.Core.GameSubsystems.TryGet<SI.Core.EventSubsystem>(out var ev) || ev == null) return;
                if (_events != null && _events.Pointer == ev.Pointer) return; // already listening on this one
                _events = ev; _owner = new Il2CppSystem.Object();
                _file = Path.Combine(_dir, "uispy.txt");
                int n = 0;
                n += Reg<FM.UI.SpeakToActionEvent>("SpeakToAction");
                n += Reg<FM.Match.TeamTalkEvent>("TeamTalk");
                n += Reg<FM.UI.TouchlineShoutEvent>("TouchlineShout");
                n += Reg<FM.UI.TacticsPositionButtonEvent>("TacticsPositionButton");
                n += Reg<FM.UI.TacticsPitchPositionEvent>("TacticsPitchPosition");
                n += Reg<FM.UI.FormationOptionEvent>("FormationOption");
                n += Reg<FM.UI.RoleOptionEvent>("RoleOption");
                n += Reg<FM.UI.ModifyTacticEvent>("ModifyTactic");
                n += Reg<FM.UI.QuickChangeTacticInstructionEvent>("QuickChangeTacticInstruction");
                n += Reg<FM.UI.TacticTeamSelectionDropdownEvent>("TacticTeamSelectionDropdown");
                n += Reg<FM.Match.TacticUndoEvent>("TacticUndo");
                n += Reg<FM.Match.OnMatchTacticsChangedEvent>("OnMatchTacticsChanged");
                Write("== listening (" + n + " event types) " + DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"));
                if (!_toldOn) { _toldOn = true; Plugin.L.LogInfo("Yagobi UI spy (test): listening to " + n + " FM UI event types → uispy.txt"); }
            }
            catch (Exception e) { _next = DateTime.UtcNow.AddSeconds(30); try { Plugin.L.LogWarning("Yagobi UI spy: " + e.GetType().Name + " " + e.Message); } catch (Exception) { } }
        }

        private static int Reg<T>(string name) where T : Il2CppSystem.Object
        {
            try
            {
                var cb = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<T>>(new Action<T>(e => Log(name, e)));
                _events.Register<T>(_owner, cb);
                return 1;
            }
            catch (Exception e) { Write("!! " + name + " register failed: " + e.GetType().Name + " " + e.Message); return 0; }
        }

        private static void Log(string name, Il2CppSystem.Object e)
        {
            try
            {
                if (!_on || e == null) return;
                var sb = new StringBuilder();
                sb.Append(DateTime.Now.ToString("HH:mm:ss.fff")).Append(" EVENT ").Append(name);
                foreach (var p in e.GetType().GetProperties(BindingFlags.Public | BindingFlags.Instance))
                {
                    string pn = p.Name;
                    if (pn.Contains("k__BackingField") || pn == "Pointer" || pn == "WasCollected" || pn == "ObjectClass" || pn.StartsWith("Native") || p.GetIndexParameters().Length > 0) continue;
                    string v;
                    try { v = Show(p.GetValue(e)); } catch (Exception ex) { v = "!" + ex.GetType().Name; }
                    sb.Append(" | ").Append(pn).Append('=').Append(v);
                }
                Write(sb.ToString());
            }
            catch (Exception ex) { Write("!! " + name + " log failed: " + ex.Message); }
        }

        private static string Show(object v)
        {
            if (v == null) return "null";
            if (v is string s) return "\"" + (s.Length > 120 ? s.Substring(0, 120) + "…" : s) + "\"";
            if (v.GetType().IsPrimitive || v is Enum) return v.ToString();
            string t = v.GetType().Name, txt = "";
            try { txt = v.ToString(); } catch (Exception) { }
            if (v is Il2CppSystem.Object io)
            {
                try { var u = io.GetType().GetProperty("UID"); if (u != null) txt += " uid=" + u.GetValue(io); } catch (Exception) { }
            }
            if (txt.Length > 300) txt = txt.Substring(0, 300) + "…";
            return t + (txt.Length > 0 && txt != v.GetType().FullName ? "(" + txt + ")" : "");
        }

        private static void Write(string line)
        {
            try
            {
                if (_file == null || ++_lines > 4000) return;
                File.AppendAllText(_file, line + Environment.NewLine);
            }
            catch (Exception) { }
        }
    }
}
