using System;
using FM.GamePlugin;
using Il2CppInterop.Runtime;
using SI.Core;

namespace SeasonReview
{
    /// <summary>
    /// v5.15 (test only): logs the training events the game's own screens send to the game, so Yagobi can send the same.
    /// Reads nothing hidden and changes nothing; removed before release.
    /// </summary>
    internal static class TrainingSpy
    {
        private static bool _registered;
        private static int _frames;
        private static Il2CppSystem.Object _owner;

        public static void Tick()
        {
            if (_registered || ++_frames % 120 != 0) return;
            try
            {
                if (!GameSubsystems.TryGet<EventSubsystem>(out var events) || events == null) return;
                _owner = new Il2CppSystem.Object();
                events.Register<EventToPlugin>(_owner, DelegateSupport.ConvertDelegate<Il2CppSystem.Action<EventToPlugin>>(new Action<EventToPlugin>(OnToPlugin)));
                _registered = true;
                Plugin.L.LogWarning("Yagobi training spy: listening");
            }
            catch (Exception e) { _registered = true; Plugin.L.LogWarning("Yagobi training spy failed: " + e.Message); }
        }

        private static void OnToPlugin(EventToPlugin evt)
        {
            try
            {
                uint id = (uint)evt.ID;
                string name = evt.ID.ToString();
                if (name.IndexOf("Train", StringComparison.OrdinalIgnoreCase) < 0 && name.IndexOf("Focus", StringComparison.OrdinalIgnoreCase) < 0) return;
                var target = evt.Target;
                string t = target == null ? "null" : target.GetIl2CppType().FullName + " " + SafeIdentity(target);
                var data = evt.DataToSend;
                string d = data == null ? "null" : Describe(data);
                Plugin.L.LogWarning("Yagobi training spy: " + name + " (" + id + ") target=" + t + " data=" + d);
            }
            catch (Exception e) { Plugin.L.LogWarning("Yagobi training spy: event read failed " + e.Message); }
        }

        internal static string SafeIdentity(SI.Interop.InteropReference r)
        {
            try { return r.GetPersistentIdentity(); } catch (Exception) { return "?"; }
        }

        internal static string Describe(TypedValue v)
        {
            string type = "?";
            try { var o = v.Get(); type = o == null ? "null" : o.GetIl2CppType().FullName; } catch (Exception) { }
            string s = "?";
            try { s = v.AsString(); } catch (Exception) { }
            return type + " '" + s + "' " + Dump(v, 0);
        }

        public static string NameOf(uint id)
        {
            try { return SI.Bindable.Bindings.Node.s_propertyIdentifierSet?.GetInfo(id)?.Name ?? ("#" + id); } catch (Exception) { return "#" + id; }
        }

        /// <summary>
        /// A copy-free edit of a UI-side DynamicReference (the same object the game's own dropdown fills in and sends):
        /// sets the field with this name. Returns false when the field is not there.
        /// </summary>
        public static bool SetField(TypedValue holder, string field, TypedValue value)
        {
            var dynamic = holder?.Get()?.TryCast<SI.Bindable.DynamicReference>();
            if (dynamic == null) return false;
            var dictionary = dynamic.Cast<Il2CppSystem.Collections.Generic.Dictionary<uint, TypedValue>>();
            int count = dictionary.Count;
            var keys = new Il2CppInterop.Runtime.InteropTypes.Arrays.Il2CppStructArray<uint>(count);
            dictionary.Keys.CopyTo(keys, 0);
            foreach (uint id in keys)
                if (NameOf(id) == field) { dictionary[id] = value; return true; }
            return false;
        }

        /// <summary>Field names and values of a DynamicReference (two levels), for the test log.</summary>
        public static string Dump(TypedValue value, int depth)
        {
            try
            {
                var dynamic = value?.Get()?.TryCast<SI.Bindable.DynamicReference>();
                if (dynamic == null) return "";
                var dictionary = dynamic.Cast<Il2CppSystem.Collections.Generic.Dictionary<uint, TypedValue>>();
                int count = dictionary.Count;
                if (count == 0 || count > 60) return "{" + count + "}";
                var keys = new Il2CppInterop.Runtime.InteropTypes.Arrays.Il2CppStructArray<uint>(count);
                dictionary.Keys.CopyTo(keys, 0);
                var identifiers = SI.Bindable.Bindings.Node.s_propertyIdentifierSet;
                var sb = new System.Text.StringBuilder("{");
                foreach (uint id in keys)
                {
                    string name = NameOf(id);
                    if (HiddenValues.IsHidden(name)) continue;
                    if (!dictionary.TryGetValue(id, out var field) || field == null) { sb.Append(name).Append("=null; "); continue; }
                    string type = "?";
                    try { var o = field.Get(); type = o == null ? "null" : o.GetIl2CppType().Name; } catch (Exception) { }
                    string text = "?";
                    try { text = field.AsString(); } catch (Exception) { }
                    if (text != null && text.Length > 60) text = text.Substring(0, 60);
                    sb.Append(name).Append('=').Append(type).Append(':').Append(text);
                    if (depth < 1 && type == "DynamicReference") sb.Append(Dump(field, depth + 1));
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
}
