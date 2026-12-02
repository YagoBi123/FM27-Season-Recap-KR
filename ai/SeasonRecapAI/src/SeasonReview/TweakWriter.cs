using System;
using System.Collections.Generic;
using System.Linq;
using SI.Core;
using Il2CppInterop.Runtime;

namespace SeasonReview
{
    /// <summary>
    /// Sends FM.UI.ToggleTacticalTweakEvent for our match tactic, exactly what FM's own 전술 조정 buttons send (seen in the
    /// game's event log: "ToggleTacticalTweak tweak=LockItDown/Team/-1 target=MatchTacticReference"). The tweak entries are
    /// the game's own assets; our match tactic and players come from the Quick Sub watch.
    /// </summary>
    internal static class TweakWriter
    {
        private static List<FM.UI.TacticalTweakEntry> _entries;

        private static List<FM.UI.TacticalTweakEntry> Entries()
        {
            if (_entries != null && _entries.Count > 0) return _entries;
            var list = new List<FM.UI.TacticalTweakEntry>();
            try
            {
                foreach (var o in UnityEngine.Resources.FindObjectsOfTypeAll(Il2CppType.Of<FM.UI.TacticalTweakEntry>()))
                { var e = o?.TryCast<FM.UI.TacticalTweakEntry>(); if (e != null) list.Add(e); }
            }
            catch (Exception) { }
            _entries = list;
            return list;
        }

        public static void Tick()
        {
            var items = TweakWrite.Take();
            if (items == null) return;
            var lines = new List<string>(); int ok = 0;
            try
            {
                if (LiveMatch.Ours == null) { TweakWrite.Done(SubWrite.Json("blocked", 0, new[] { "진행 중인 경기가 없어요" })); return; }
                var tactic = SubWriter.LastTactic?.TryCast<FM.UI.MatchTacticReference>();
                if (tactic == null) { TweakWrite.Done(SubWrite.Json("blocked", 0, new[] { "경기 전술을 아직 못 찾았어요 (몇 초 뒤 다시)" })); return; }
                if (!GameSubsystems.TryGet<EventSubsystem>(out var events) || events == null) { TweakWrite.Done(SubWrite.Json("fail", 0, new[] { "게임 이벤트를 못 찾았어요" })); return; }
                var all = Entries();
                lines.Add("조정 항목 " + all.Count + "개");
                foreach (var it in items)
                {
                    // "slot:N" (0-based) = FM's own 전술 1/2/3 buttons: EventFmxSetTacticSlot on the match tactic with a number,
                    // exactly what the UI sent in the spy log (target = match tactic, data = num:1 then num:0).
                    if (it.Tweak.StartsWith("slot:", StringComparison.Ordinal))
                    {
                        if (!int.TryParse(it.Tweak.Substring(5), out int sl) || sl < 0 || sl > 2) { lines.Add(it.Tweak + ": 잘못된 번호"); continue; }
                        var target = tactic.TryCast<SI.Interop.InteropReference>();
                        if (target == null) { lines.Add("전술 대상이 아니에요"); continue; }
                        var ev = FM.GamePlugin.EventToPlugin.GetPooled();
                        ev.ID = Compat.Event("EventFmxSetTacticSlot");
                        ev.Target = target;
                        ev.DataToSend = TypedValue.Create(sl);
                        events.SendEvent(ev);
                        ok++; lines.Add("전술 " + (sl + 1) + "번으로 바꾸기 보냄");
                        continue;
                    }
                    bool indiv = !string.IsNullOrEmpty(it.Player);
                    var entry = all.FirstOrDefault(e => { try { return e.TweakID.ToString() == it.Tweak && (e.Axis == FM.UI.TacticalTweakAxis.Individual) == indiv; } catch (Exception) { return false; } })
                        ?? all.FirstOrDefault(e => { try { return e.TweakID.ToString() == it.Tweak; } catch (Exception) { return false; } });
                    if (entry == null) { lines.Add(it.Tweak + ": 없음"); continue; }
                    var evt = FM.UI.ToggleTacticalTweakEvent.GetPooled();
                    evt.Target = tactic;
                    evt.Tweak = entry;
                    evt.TurnOff = it.Off;
                    if (indiv)
                    {
                        var people = SubWriter.LastPeople;
                        if (people == null || !people.TryGetValue(it.Player, out var person) || person == null) { lines.Add(it.Player + ": 선수를 못 찾음"); continue; }
                        var v = TypedValue.GetReferenceTypedValue(); v.SetValue(person); evt.TargetPlayer = v;
                    }
                    events.SendEvent(evt);
                    ok++;
                    lines.Add(it.Tweak + (indiv ? " → " + it.Player : "") + (it.Off ? " 끔" : " 켬") + " 보냄 (" + entry.Axis + "/" + entry.Category + ")");
                }
                TweakWrite.Done(SubWrite.Json(ok > 0 ? "sent" : "unchanged", ok, lines));
            }
            catch (Exception e) { lines.Add("오류 " + e.Message); TweakWrite.Done(SubWrite.Json("fail", ok, lines)); }
        }
    }
}
