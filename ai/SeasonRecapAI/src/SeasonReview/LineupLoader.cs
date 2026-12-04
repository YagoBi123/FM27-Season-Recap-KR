using System;
using System.Collections.Generic;
using System.Reflection;
using SI.Core;

namespace SeasonReview
{
    /// <summary>
    /// 패치 ③ C1 (lu-auto-v1, 실험 기능 · 기본 꺼짐): load one of FM's own saved line-ups before a match, the way FM's
    /// 빠른 선발 ▼ → 팀 라인업 관리 → "선발 명단 사용" does it (PC probe 12-04 09:24: interop event
    /// EventFmxSelectTeamSelection, data field 1936077680 = the line-up's place in that list, 0-based).
    ///
    /// Learn-and-replay: the event's record also carries two of FM's own dynamic references that cannot be made from
    /// nothing. So nothing is ever sent until the person has loaded a line-up by hand once this session: a Harmony
    /// prefix only READS that one call (it lets it through unchanged) and keeps its target and fields. A later load
    /// re-sends the same record with only the index changed. Never during a match; one load at a time; FM's own
    /// screens are not opened or clicked. The hook is put in only after the page armed the feature.
    /// </summary>
    internal static class LineupLoader
    {
        private const uint IndexField = 1936077680;
        private static HarmonyLib.Harmony _hx;
        private static uint _eventId;
        private static bool _hookTried, _sending;
        private static SI.Interop.InteropReference _target;
        private static readonly List<KeyValuePair<uint, Il2CppSystem.Object>> _fields = new List<KeyValuePair<uint, Il2CppSystem.Object>>();
        private static readonly List<uint> _nulls = new List<uint>();

        /// <summary>Main thread, every frame. Cheap when off (one bool).</summary>
        public static void Tick()
        {
            if (!LineupWrite.Armed) return;
            if (!_hookTried) Hook();
            if (!LineupWrite.Take(out int index, out string why)) return;
            var lines = new List<string>();
            try
            {
                if (LiveMatch.LiveNow) { LineupWrite.Done(SubWrite.Json("blocked", 0, new[] { "경기 중에는 명단을 안 바꿔요" })); return; }
                if (_hx == null || _eventId == 0) { LineupWrite.Done(SubWrite.Json("fail", 0, new[] { "FM 연결을 준비하지 못했어요" })); return; }
                if (!LineupWrite.Learned || _target == null) { LineupWrite.Done(SubWrite.Json("learn", 0, new[] { "FM에서 '팀 라인업 관리 → 선발 명단 사용'을 한 번 눌러 주세요. 그 뒤부터 야고비가 대신 불러와요." })); return; }
                if (!GameSubsystems.TryGet<EventSubsystem>(out var events) || events == null) { LineupWrite.Done(SubWrite.Json("fail", 0, new[] { "게임 이벤트를 못 찾았어요" })); return; }
                var rec = new Record();
                foreach (var kv in _fields)
                    rec.InsertOrAssign(kv.Key, kv.Key == IndexField ? TypedValue.Create(index) : Wrap(kv.Value));
                if (!_fieldsHave(IndexField)) rec.InsertOrAssign(IndexField, TypedValue.Create(index));
                foreach (var k in _nulls) rec.InsertOrAssign(k, TypedValue.GetReferenceTypedValue());
                var data = TypedValue.GetReferenceTypedValue(); data.SetValue(rec);
                _sending = true;
                // same road as the 교체 writer (SubWriter.Send): FM's own EventToPlugin through the event system
                try { var evt = FM.GamePlugin.EventToPlugin.GetPooled(); evt.ID = (FM.GamePlugin.InteropEventIDs)_eventId; evt.Target = _target; evt.DataToSend = data; events.SendEvent(evt); }
                finally { _sending = false; }
                LineupWrite.LearnedIndex = index;
                lines.Add((index + 1) + "번째 명단 불러오기 보냄" + (string.IsNullOrEmpty(why) ? "" : " · " + why));
                LineupWrite.Done(SubWrite.Json("sent", 1, lines, ",\"index\":" + index));
                Plugin.L.LogInfo("Yagobi line-up load (lab): index " + index + (string.IsNullOrEmpty(why) ? "" : " (" + why + ")"));
            }
            catch (Exception e) { lines.Add("오류 " + e.GetType().Name + " " + e.Message); LineupWrite.Done(SubWrite.Json("fail", 0, lines)); }
        }

        private static bool _fieldsHave(uint key) { foreach (var kv in _fields) if (kv.Key == key) return true; return false; }

        private static TypedValue Wrap(Il2CppSystem.Object o)
        {
            // FM wrote whole numbers here as DynamicNumber; TypedValue.Create(int) is what our other writers send for those.
            try
            {
                string tn = o.GetIl2CppType().FullName;
                if (tn == "SI.Core.DynamicNumber") return TypedValue.Create((int)Math.Round(o.Unbox<DynamicNumber>().GetDouble()));
                if (tn == "System.Int32") return TypedValue.Create(o.Unbox<int>());
            }
            catch (Exception) { }
            var v = TypedValue.GetReferenceTypedValue(); v.SetValue(o); return v;
        }

        private static void Hook()
        {
            _hookTried = true;
            try
            {
                _eventId = (uint)Compat.Event("EventFmxSelectTeamSelection");
                _hx = new HarmonyLib.Harmony("yagobi.lineup");
                var m = typeof(FM.GamePlugin.GameInteropSubsystem).GetMethod("SendEvent", new[] { typeof(uint), typeof(SI.Interop.InteropReference), typeof(TypedValue) });
                if (m == null) { _hx = null; Plugin.L.LogWarning("Yagobi line-up load: SendEvent not found"); return; }
                _hx.Patch(m, prefix: new HarmonyLib.HarmonyMethod(typeof(LineupLoader).GetMethod(nameof(Pre), BindingFlags.NonPublic | BindingFlags.Static)));
                Plugin.L.LogInfo("Yagobi line-up load (lab): watching FM's own 'use line-up' once to learn it");
            }
            catch (Exception e) { _hx = null; Plugin.L.LogWarning("Yagobi line-up load: " + e.GetType().Name + " " + e.Message); }
        }

        // Reads FM's own call only (the call goes on unchanged). Every other event returns at the first compare.
        // If our own send reaches here later (queued), it only re-learns the same record: harmless.
        private static void Pre(uint __0, SI.Interop.InteropReference __1, TypedValue __2)
        {
            if (__0 != _eventId || _sending || __1 == null || __2 == null) return;
            try
            {
                var rec = __2.Get()?.TryCast<Record>(); if (rec == null) return;
                var f = new List<KeyValuePair<uint, Il2CppSystem.Object>>(); var nulls = new List<uint>(); int idx = -1;
                foreach (var kv in rec)
                {
                    if (!uint.TryParse(kv.Key.ToString(), out uint key)) continue;
                    Il2CppSystem.Object v = null; try { v = kv.Value?.Get(); } catch (Exception) { }
                    if (v == null) { nulls.Add(key); continue; }
                    if (key == IndexField) { try { idx = (int)Math.Round(v.Unbox<DynamicNumber>().GetDouble()); } catch (Exception) { try { idx = v.Unbox<int>(); } catch (Exception) { } } }
                    f.Add(new KeyValuePair<uint, Il2CppSystem.Object>(key, v));
                }
                _target = __1; _fields.Clear(); _fields.AddRange(f); _nulls.Clear(); _nulls.AddRange(nulls);
                LineupWrite.Learned = true; LineupWrite.LearnedIndex = idx; LineupWrite.LearnedAt = System.DateTime.UtcNow;
            }
            catch (Exception) { }
        }
    }
}
