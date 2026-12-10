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
                n += Hook();
                Write("== listening (" + n + " event types/hooks) " + DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"));
                if (!_toldOn) { _toldOn = true; Plugin.L.LogInfo("Yagobi UI spy (test): listening to " + n + " FM UI event types → uispy.txt"); }
            }
            catch (Exception e) { _next = DateTime.UtcNow.AddSeconds(30); try { Plugin.L.LogWarning("Yagobi UI spy: " + e.GetType().Name + " " + e.Message); } catch (Exception) { } }
        }

        // v5.20: FM's UI writes most actions (team talk, tactic slot, TI, role...) as interop events, not EventSubsystem
        // events: GameInteropSubsystem.SendEvent(InteropEventIDs, target, data). A Harmony prefix only READS the call and
        // logs it (the call itself goes on unchanged). Same idea as other FM27 mods' event watch.
        private static HarmonyLib.Harmony _hx;
        /// <summary>hot-v1: the test listener is on (dev flag) — its game hooks are not undone, so the core is not swapped then.</summary>
        public static bool Active => _events != null || _hx != null;
        private static int Hook()
        {
            if (_hx != null) return 0;
            int n = 0;
            try
            {
                _hx = new HarmonyLib.Harmony("yagobi.uispy");
                var pre = new HarmonyLib.HarmonyMethod(typeof(UiSpy).GetMethod(nameof(PreInterop), BindingFlags.NonPublic | BindingFlags.Static));
                foreach (var t in new[] { typeof(FM.GamePlugin.GameInteropSubsystem) })
                {
                    try
                    {
                        var m = t.GetMethod("SendEvent", new[] { typeof(uint), typeof(SI.Interop.InteropReference), typeof(SI.Core.TypedValue) });
                        if (m != null) { _hx.Patch(m, prefix: pre); n++; }
                    }
                    catch (Exception e) { Write("!! hook " + t.Name + ".SendEvent failed: " + e.GetType().Name + " " + e.Message); }
                }
                try
                {
                    var m = typeof(FM.GamePlugin.GameInteropSubsystem).GetMethod("OpenChannel", new[] { typeof(SI.Interop.InteropReference), typeof(SI.Bindable.Reference.Core.PropertyID), typeof(SI.Bindable.Bindings.Key) });
                    if (m != null) { _hx.Patch(m, prefix: new HarmonyLib.HarmonyMethod(typeof(UiSpy).GetMethod(nameof(PreOpen), BindingFlags.NonPublic | BindingFlags.Static))); n++; }
                }
                catch (Exception e) { Write("!! hook OpenChannel failed: " + e.GetType().Name + " " + e.Message); }
                try
                {
                    var m = typeof(FM.GamePlugin.GameInteropSubsystem).GetMethod("UpdateChannelData", new[] { typeof(SI.Bindable.Bindings.Key), typeof(SI.Core.TypedValue) });
                    if (m != null) { _hx.Patch(m, prefix: new HarmonyLib.HarmonyMethod(typeof(UiSpy).GetMethod(nameof(PreChannel), BindingFlags.NonPublic | BindingFlags.Static))); n++; }
                }
                catch (Exception e) { Write("!! hook UpdateChannelData failed: " + e.GetType().Name + " " + e.Message); }
                try
                {
                    var m = typeof(SI.Core.EventSubsystem).GetMethod("SendEvent", new[] { typeof(SI.Core.EventBase) });
                    if (m != null) { _hx.Patch(m, prefix: new HarmonyLib.HarmonyMethod(typeof(UiSpy).GetMethod(nameof(PreUi), BindingFlags.NonPublic | BindingFlags.Static))); n++; }
                }
                catch (Exception e) { Write("!! hook EventSubsystem.SendEvent failed: " + e.GetType().Name + " " + e.Message); }
            }
            catch (Exception e) { Write("!! harmony failed: " + e.GetType().Name + " " + e.Message); }
            return n;
        }

        private static void PreInterop(uint __0, SI.Interop.InteropReference __1, SI.Core.TypedValue __2)
        {
            try
            {
                if (!_on) return;
                string id; try { id = ((FM.GamePlugin.InteropEventIDs)__0).ToString(); } catch (Exception) { id = "?"; }
                string tgt = "null", dat = "null";
                try { if (__1 != null) tgt = __1.GetPersistentIdentity() ?? "?"; } catch (Exception) { tgt = "!"; }
                try { if (__2 != null) dat = Tv(__2, 0); } catch (Exception) { dat = "!"; }
                Write(DateTime.Now.ToString("HH:mm:ss.fff") + " INTEROP " + id + " (" + __0 + ") | target=" + tgt + " | data=" + dat);
            }
            catch (Exception) { }
        }

        private static string Tv(SI.Core.TypedValue tv, int depth)
        {
            if (tv == null) return "null";
            Il2CppSystem.Object v = null; try { v = tv.Get(); } catch (Exception) { }
            return Val(v, depth);
        }
        private static string Val(Il2CppSystem.Object v, int depth)
        {
            if (v == null) return "null";
            string tn = "?"; try { tn = v.GetIl2CppType().FullName; } catch (Exception) { }
            try
            {
                switch (tn)
                {
                    case "SI.Core.DynamicNumber": return "num:" + v.Unbox<SI.Core.DynamicNumber>().GetDouble();
                    case "System.Int32": return "i:" + v.Unbox<int>();
                    case "System.UInt32": return "u:" + v.Unbox<uint>();
                    case "System.Int64": return "l:" + v.Unbox<long>();
                    case "System.Boolean": return "b:" + v.Unbox<bool>();
                    case "System.Single": return "f:" + v.Unbox<float>();
                    case "System.String": return "\"" + v.ToString() + "\"";
                    case "SI.Interop.InteropReference": return "ref:" + v.Cast<SI.Interop.InteropReference>().GetPersistentIdentity();
                    case "SI.Core.Record":
                        if (depth > 3) return "Record{…}";
                        var sb = new StringBuilder("Record{");
                        int i = 0;
                        foreach (var kv in v.Cast<SI.Core.Record>())
                        {
                            if (i++ > 0) sb.Append(", ");
                            if (i > 40) { sb.Append("…"); break; }
                            sb.Append(kv.Key).Append('=').Append(Tv(kv.Value, depth + 1));
                        }
                        return sb.Append('}').ToString();
                }
            }
            catch (Exception e) { return tn + "(!" + e.GetType().Name + ")"; }
            string txt = ""; try { txt = v.ToString(); } catch (Exception) { }
            return tn + (txt.Length > 0 && txt != tn ? "(" + (txt.Length > 200 ? txt.Substring(0, 200) : txt) + ")" : "");
        }

        // A user edit of a game value (mentality, a TI toggle, a role...) goes back to the game as channel data.
        private static int _chN;
        private static readonly System.Collections.Generic.Dictionary<string, string> _chans = new System.Collections.Generic.Dictionary<string, string>();
        private static readonly System.Collections.Generic.Dictionary<string, int> _chCount = new System.Collections.Generic.Dictionary<string, int>();
        private static void PreOpen(SI.Interop.InteropReference __0, SI.Bindable.Reference.Core.PropertyID __1, SI.Bindable.Bindings.Key __2)
        {
            try
            {
                if (!_on) return;
                string k = "?", r = "null", pid = "?";
                try { k = __2.ToString(); } catch (Exception) { }
                try { if (__0 != null) r = __0.GetPersistentIdentity(); } catch (Exception) { }
                try { pid = ((uint)__1).ToString(); } catch (Exception) { }
                lock (_chans) _chans[k] = "ref=" + r + " prop=" + pid;
            }
            catch (Exception) { }
        }
        private static void PreChannel(SI.Bindable.Bindings.Key __0, SI.Core.TypedValue __1)
        {
            try
            {
                if (!_on || ++_chN > 3000) return;
                string k = "?"; try { k = __0.ToString(); } catch (Exception) { }
                int c; _chCount.TryGetValue(k, out c); _chCount[k] = ++c; if (c > 4 && c % 60 != 0) return; // a ticking counter would flood the log
                string where; lock (_chans) _chans.TryGetValue(k, out where);
                if (where != null) k += " [" + where + "]";
                Write(DateTime.Now.ToString("HH:mm:ss.fff") + " CHANNEL " + k + " = " + Tv(__1, 0));
            }
            catch (Exception) { }
        }

        private static int _uiN;
        private static void PreUi(SI.Core.EventBase __0)
        {
            try
            {
                if (!_on || __0 == null || ++_uiN > 3000) return;
                string tn; try { tn = __0.GetIl2CppType().FullName; } catch (Exception) { tn = __0.GetType().FullName; }
                if (tn.Contains("Hover") || tn.Contains("Pointer") || tn.Contains("Mouse") || tn.Contains("Tooltip") || tn.Contains("Focus") || tn.Contains("Layout") || tn.Contains("Tick")) return;
                Write(DateTime.Now.ToString("HH:mm:ss.fff") + " UI " + tn);
            }
            catch (Exception) { }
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
