using System;
using System.Collections.Generic;
using System.IO;
using BepInEx;
using BepInEx.Unity.IL2CPP;
using FM.GamePlugin;
using Il2CppInterop.Runtime;
using SI.Core;
using UnityEngine;

namespace YagobiSubSpy
{
    /// <summary>
    /// TEST ONLY (버밍엄 test save). Writes every event FM27's own screens send to the game while a match runs,
    /// to BepInEx/SeasonReview/subspy.txt: event name, target type and the fields of the data sent
    /// (hidden values skipped). Changes nothing in the game. Delete the DLL after the test.
    /// </summary>
    [BepInPlugin("fm27.yagobi.subspy", "Yagobi Sub Spy (test)", "0.1.0")]
    public class Plugin : BasePlugin
    {
        internal static BepInEx.Logging.ManualLogSource L;
        public override void Load()
        {
            L = Log;
            Il2CppInterop.Runtime.Injection.ClassInjector.RegisterTypeInIl2Cpp<SpyBehaviour>();
            AddComponent<SpyBehaviour>();
        }
    }

    public class SpyBehaviour : MonoBehaviour
    {
        public SpyBehaviour(IntPtr ptr) : base(ptr) { }
        private static bool _registered;
        private static int _frames;
        private static Il2CppSystem.Object _owner;
        private static StreamWriter _out;
        private static readonly Dictionary<string, int> Seen = new();

        private void Update()
        {
            if (_registered || ++_frames % 120 != 0) return;
            try
            {
                if (!GameSubsystems.TryGet<EventSubsystem>(out var events) || events == null) return;
                _owner = new Il2CppSystem.Object();
                events.Register<EventToPlugin>(_owner, DelegateSupport.ConvertDelegate<Il2CppSystem.Action<EventToPlugin>>(new Action<EventToPlugin>(OnToPlugin)));
                try { events.Register<FM.UI.SwapPlayersEvent>(_owner, DelegateSupport.ConvertDelegate<Il2CppSystem.Action<FM.UI.SwapPlayersEvent>>(new Action<FM.UI.SwapPlayersEvent>(OnSwap))); Write("swap listener on"); }
                catch (Exception e) { Write("swap listener failed: " + e.Message); }
                Listen<FM.UI.ToggleTacticalTweakEvent>(events, e => "UI ToggleTacticalTweak tweak=" + SafeTweak(e.Tweak) + " target=" + Ref(e.Target));
                Listen<FM.UI.QuickChangeTacticInstructionEvent>(events, e => "UI QuickChangeTacticInstruction dir=" + e.Direction + " handler=" + Ref(e.TargetHandler) + " data=" + Describe(e.Data));
                Listen<FM.UI.TouchlineShoutEvent>(events, e => "UI TouchlineShout target=" + Ref(e.Target) + " data=" + Describe(e.Data));
                Listen<FM.UI.TouchlineShoutMenuEvent>(events, e => "UI TouchlineShoutMenu");
                Listen<FM.UI.ModifyTacticEvent>(events, e => "UI ModifyTactic");
                Listen<FM.UI.RevertPlayerInstructionsEvent>(events, e => "UI RevertPlayerInstructions");
                SetSpy.Install();
                _registered = true;
                Write("listening (spy v4: talk/shout/tweak windows)");
                DumpNames();
            }
            catch (Exception e) { _registered = true; Write("failed: " + e); }
        }

        private static void Listen<T>(EventSubsystem events, Func<T, string> text) where T : Il2CppSystem.Object
        {
            try { events.Register<T>(_owner, DelegateSupport.ConvertDelegate<Il2CppSystem.Action<T>>(new Action<T>(e => { try { Write(text(e)); } catch (Exception x) { Write(typeof(T).Name + " read failed " + x.Message); } }))); Write(typeof(T).Name + " listener on"); }
            catch (Exception e) { Write(typeof(T).Name + " listener failed: " + e.Message); }
        }
        private static string Ref(Il2CppSystem.Object o) { try { var r = o?.TryCast<SI.Interop.InteropReference>(); return r == null ? (o == null ? "null" : o.GetIl2CppType().Name) : r.GetIl2CppType().Name + "[" + r.GetPersistentIdentity() + "]"; } catch (Exception) { return "?"; } }
        private static string SafeTweak(FM.UI.TacticalTweakEntry t) { try { return t == null ? "null" : t.TweakID + "/" + t.Axis + "/" + t.Category; } catch (Exception) { return "?"; } }

        internal static void Write(string line)
        {
            try
            {
                Plugin.L.LogWarning("subspy: " + line);
                if (_out == null)
                {
                    string dir = Path.Combine(Paths.BepInExRootPath, "SeasonReview");
                    Directory.CreateDirectory(dir);
                    _out = new StreamWriter(Path.Combine(dir, "subspy.txt"), true) { AutoFlush = true };
                }
                _out.WriteLine(System.DateTime.Now.ToString("HH:mm:ss.fff") + " " + line);
            }
            catch (Exception) { }
        }

        private static void OnSwap(FM.UI.SwapPlayersEvent e)
        {
            try
            {
                string s = "UI SwapPlayersEvent p1=" + e._Player1_k__BackingField + " p2=" + e._Player2_k__BackingField
                    + " pos=" + e._SwapPosition_k__BackingField + " inPoss=" + e._IsInPossession_k__BackingField;
                try { var r = e._EditSessionReference_k__BackingField; s += " session=" + (r == null ? "null" : r.GetIl2CppType().FullName + "[" + r.GetPersistentIdentity() + "]"); } catch (Exception x) { s += " session?" + x.Message; }
                Write(s);
            }
            catch (Exception x) { Write("swap read failed " + x.Message); }
        }

        private static void OnToPlugin(EventToPlugin evt)
        {
            try
            {
                uint id = (uint)evt.ID;
                string name = evt.ID.ToString();
                if (Seen.TryGetValue(name, out int n) && n > 200) return;
                Seen[name] = n + 1;
                var target = evt.Target;
                string t = "null";
                if (target != null) { t = target.GetIl2CppType().FullName; try { t += "[" + target.GetPersistentIdentity() + "]"; } catch (Exception) { } }
                var data = evt.DataToSend;
                Write("EVENT " + name + " (" + id + ") target=" + t + " data=" + (data == null ? "null" : Describe(data)));
            }
            catch (Exception e) { Write("event read failed " + e.Message); }
        }

        internal static string Describe(TypedValue v)
        {
            string type = "?";
            try { var o = v.Get(); type = o == null ? "null" : o.GetIl2CppType().FullName; } catch (Exception) { }
            string s = "?";
            try { s = v.AsString(); } catch (Exception) { }
            if (s != null && s.Length > 80) s = s.Substring(0, 80);
            string extra = "";
            try { var r = v.Get()?.TryCast<SI.Interop.InteropReference>(); if (r != null) extra = "[" + r.GetPersistentIdentity() + "]"; } catch (Exception) { }
            return type + extra + " '" + s + "' " + Dump(v, 0);
        }

        private static readonly string[] Hidden = { "ability", "potential", "hidden", "debug", "proneness", "personality", "adaptability", "ambition", "controversy", "loyalty", "pressure", "professional", "sportsmanship", "temperament", "consistency", "dirtiness", "importantmatches", "versatility", "susceptib", "injuryrisk", "riskfactor" };
        private static bool IsHidden(string name)
        {
            foreach (var f in Hidden) if (name.IndexOf(f, StringComparison.OrdinalIgnoreCase) >= 0) return true;
            return false;
        }

        // Every bindable property name the game knows that may belong to in-match instructions or tweaks (names only).
        private static void DumpNames()
        {
            try
            {
                var set = SI.Bindable.Reference.Core.IdentifierSet<SI.Bindable.Reference.Core.PropertyIdentifierSet, SI.Bindable.Reference.Core.PropertyID, SI.Bindable.Reference.Core.PropertyIDInfo>.Instance;
                var map = set?.m_idToInfo;
                if (map == null) { Write("names: none"); return; }
                var rx = new System.Text.RegularExpressions.Regex("talk|tone|statement|reaction|gesture|speak|shout|tweak|touchline", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
                var list = new System.Collections.Generic.List<string>();
                var e = map.GetEnumerator();
                while (e.MoveNext())
                {
                    var info = e.Current.Value; string n = info?.Name;
                    if (n != null && rx.IsMatch(n) && !IsHidden(n)) list.Add(n + "=" + e.Current.Key);
                }
                list.Sort(StringComparer.Ordinal);
                Write("names " + list.Count + " of " + map.Count + ": " + string.Join(", ", list));
            }
            catch (Exception x) { Write("names failed " + x.Message); }
        }

        private static string NameOf(uint id)
        {
            try { return SI.Bindable.Bindings.Node.s_propertyIdentifierSet?.GetInfo(id)?.Name ?? ("#" + id); } catch (Exception) { return "#" + id; }
        }

        private static string Dump(TypedValue value, int depth)
        {
            try
            {
                var obj = value?.Get();
                Il2CppSystem.Collections.Generic.Dictionary<uint, TypedValue> dictionary = null;
                var dynamic = obj?.TryCast<SI.Bindable.DynamicReference>();
                if (dynamic != null) dictionary = dynamic.Cast<Il2CppSystem.Collections.Generic.Dictionary<uint, TypedValue>>();
                else { var rec = obj?.TryCast<SI.Core.Record>(); if (rec != null) dictionary = rec.Cast<Il2CppSystem.Collections.Generic.Dictionary<uint, TypedValue>>(); }
                if (dictionary == null) return "";
                int count = dictionary.Count;
                if (count == 0 || count > 80) return "{" + count + "}";
                var keys = new Il2CppInterop.Runtime.InteropTypes.Arrays.Il2CppStructArray<uint>(count);
                dictionary.Keys.CopyTo(keys, 0);
                var sb = new System.Text.StringBuilder("{");
                foreach (uint id in keys)
                {
                    string name = NameOf(id);
                    if (IsHidden(name)) continue;
                    if (!dictionary.TryGetValue(id, out var field) || field == null) { sb.Append(name).Append("=null; "); continue; }
                    string type = "?";
                    try { var o = field.Get(); type = o == null ? "null" : o.GetIl2CppType().Name; } catch (Exception) { }
                    string text = "?";
                    try { text = field.AsString(); } catch (Exception) { }
                    if (text != null && text.Length > 60) text = text.Substring(0, 60);
                    sb.Append(name).Append('=').Append(type).Append(':').Append(text);
                    if (depth < 3 && (type == "DynamicReference" || type == "Record")) sb.Append(Dump(field, depth + 1));
                    else if (type != null && type.EndsWith("Reference"))
                    {
                        try { var r = field.Get().TryCast<SI.Interop.InteropReference>(); if (r != null) sb.Append('[').Append(r.GetPersistentIdentity()).Append(']'); } catch (Exception) { }
                    }
                    sb.Append("; ");
                }
                return sb.Append('}').ToString();
            }
            catch (Exception e) { return "{dump failed " + e.Message + "}"; }
        }
    }

    /// <summary>TEST ONLY: logs the game's own binding writes whose path looks like tactics (instructions, tweaks, shouts, talks).</summary>
    internal static class SetSpy
    {
        private static readonly System.Text.RegularExpressions.Regex Rx = new("tweak|instruction|tackl|shout|mentalit|pending|formation|role|talk|duty", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        private static readonly HashSet<string> Done = new();
        private static readonly System.Text.RegularExpressions.Regex Hot = new("TeamTalk|Talk|Touchline|Shout|Tweak|Tone|Statement", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        private static readonly System.Text.RegularExpressions.Regex Noise = new("CanSelect(Previous|Next)|styling|show(ip|oop)player|\\.Competition$|TileInteraction|Hover|Focus|Animat|Scroll|Tooltip", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        private static System.DateTime _until = System.DateTime.MinValue;
        private static int _count;
        public static void Install()
        {
            try
            {
                var h = new HarmonyLib.Harmony("fm27.yagobi.subspy.set");
                var m = HarmonyLib.AccessTools.Method(typeof(SI.Bindable.Bindings), "Set", new[] { typeof(SI.Bindable.Bindings.Key).MakeByRefType(), typeof(TypedValue), typeof(SI.Bindable.Bindings.SetFlags) });
                h.Patch(m, prefix: new HarmonyLib.HarmonyMethod(typeof(SetSpy).GetMethod(nameof(Prefix))));
                SpyBehaviour.Write("set spy on");
            }
            catch (Exception e) { SpyBehaviour.Write("set spy failed: " + e.Message); }
        }
        public static void Prefix(SI.Bindable.Bindings __instance, ref SI.Bindable.Bindings.Key __0, TypedValue __1)
        {
            if (_count > 12000) return;
            try
            {
                string path = __instance.GetPathDebug(ref __0);
                if (path == null || path.IndexOf("Yagobi", StringComparison.Ordinal) >= 0 || Noise.IsMatch(path)) return;
                // v4: a team-talk / shout / tweak write opens a 5 s window in which every other write is logged too
                // (the chosen tone and line live under names we do not know yet).
                bool hot = Hot.IsMatch(path);
                if (hot) _until = System.DateTime.UtcNow.AddSeconds(5);
                if (!hot && !Rx.IsMatch(path) && System.DateTime.UtcNow > _until) return;
                string val = __1 == null ? "null" : SpyBehaviour.Describe(__1);
                string line = path + " = " + val;
                if (line.Length > 1500) line = line.Substring(0, 1500);
                if (!Done.Add(line)) return;
                _count++;
                SpyBehaviour.Write("SET " + line);
            }
            catch (Exception) { }
        }
    }
}
