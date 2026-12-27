using System;
using System.Collections.Generic;
using System.Linq;
using SI.Bindable;
using SI.Core;
using Il2CppMemory = Il2CppSystem.MemoryExtensions;

namespace SeasonReview
{
    /// <summary>
    /// v5.18 Quick Sub: makes a substitution in the running match exactly the way FM's own match tactics screen does
    /// (seen in the game's own event log): "making tactical changes" → "swap players" (the player going off with his
    /// team-selection slot, the substitute with his) → "confirm tactical changes", all aimed at our team's match tactic.
    /// The game then brings the substitute on at the next stoppage, as it does for its own screen. Nothing hidden is
    /// read and nothing but these three of the game's own UI events is sent. Runs on the main thread, a few frames per step.
    /// </summary>
    internal sealed class SubWriter
    {
        private const string Root = "YagobiQuickSub";
        private const int Slots = 26, WaitFrames = 150;
        // Field ids of the game's swap record (from the event the game's own screen sends).
        private const uint First = 929121399, Second = 944851554, FlagA = 1769491558, FlagB = 877999731, SlotField = 857762170;

        private enum Stage { Idle, Team, Tactic, Slots, Send, Swap, Confirm, Close, Verify }
        // sub-steps-v1 (PC 225, FM 27.2): all three events in one frame left FM's own tactics screen open with the swap
        // waiting for its 「변경사항 적용」. FM's own screen spreads them out and ends with a second confirm plus
        // "tactics screen closed" (events.log 02:50/03:08), so we do the same, a few frames apart.
        // Fable R-1: frames AND milliseconds, so a 144 fps PC does not rush it and a 30 fps PC does not drag it.
        private const int SwapGap = 30, ConfirmGap = 12, CloseGap = 20, SwapMs = 500, ConfirmMs = 200, CloseMs = 350;
        private int _stepAt;
        private bool Gap(int frames, int ms) => _frames >= frames && unchecked(Environment.TickCount - _stepAt) >= ms;
        private SI.Interop.InteropReference _target;
        private EventSubsystem _events;

        private Stage _stage;
        private SubWrite.Order _order;
        private Bindings _bindings;
        private Il2CppSystem.Object _owner;
        private Bindings.ValueChangedCallback _callback;
        private readonly List<Bindings.Key> _keys = new();
        private int _frames, _containers, _sent;
        private Bindings.Key _home, _away, _homeName, _awayName, _tactic, _subsLeft, _stopsLeft;
        private Il2CppSystem.Object _tacticRef;
        private sealed class Slot { public int Index; public Bindings.Key Main, Person, Name, PersonName; }
        private readonly List<Slot> _slots = new();
        private Dictionary<string, (int Slot, Il2CppSystem.Object Person)> _before;
        private readonly List<string> _lines = new();
        private string _club; private bool _homeSide;

        public bool Busy => _stage != Stage.Idle;
        public static Il2CppSystem.Object LastTactic;
        public static Dictionary<string, Il2CppSystem.Object> LastPeople;

        // v5.18.4: every few seconds while our match is live, a quiet dry look (no events sent) at the subs and
        // substitution windows left and at who sits in the bench slots, for the dashboard's 교체 bar and bench.
        private System.DateTime _nextWatch;
        private bool _watchLogged;
        private bool WatchDue()
        {
            var now = System.DateTime.UtcNow;
            if (now < _nextWatch) return false;
            _nextWatch = now.AddSeconds(6);
            return LiveMatch.Ours != null;
        }

        /// <summary>Once per frame. Never throws.</summary>
        public void Tick()
        {
            try
            {
                if (_stage == Stage.Idle)
                {
                    if (SubWrite.HasPending) _order = SubWrite.Take();
                    else if (WatchDue()) _order = new SubWrite.Order { DryRun = true, Watch = true };
                    if (_order == null) return;
                    Begin();
                    return;
                }
                _frames++;
                switch (_stage)
                {
                    case Stage.Team: TeamStep(); break;
                    case Stage.Tactic: TacticStep(); break;
                    case Stage.Slots: SlotsStep(); break;
                    case Stage.Send: SendStep(); break;
                    case Stage.Swap: if (Gap(SwapGap, SwapMs)) SwapStep(); break;
                    case Stage.Confirm: if (Gap(ConfirmGap, ConfirmMs)) ConfirmStep(); break;
                    case Stage.Close: if (Gap(CloseGap, CloseMs)) CloseStep(); break;
                    case Stage.Verify: VerifyStep(); break;
                }
            }
            catch (Exception e) { Fail("오류 " + e.Message); }
        }

        private void Begin()
        {
            _lines.Clear(); _keys.Clear(); _slots.Clear(); _containers = 0; _sent = 0; _tacticRef = null; _before = null;
            var ours = LiveMatch.Ours;
            if (ours == null) { if (_order.Watch) { _order = null; return; } SubWrite.Done(SubWrite.Json("blocked", 0, new[] { "진행 중인 경기가 없어요" })); _stage = Stage.Idle; return; }
            _club = ours.Value.Club; _homeSide = ours.Value.Home;
            _bindings = GameReader.TryGetBindings();
            var match = _bindings == null ? null : GameReader.FindTop(_bindings, "Match");
            Il2CppSystem.Object payload = null;
            try { payload = match?.Value?.Get(); } catch (Exception) { }
            if (payload == null)
            {
                if (!_order.Watch) SubWrite.Done(SubWrite.Json("blocked", 0, new[] { "경기 화면을 찾지 못했어요" }));
                _stage = Stage.Idle; _bindings = null; _order = null; return;
            }
            _owner = new Il2CppSystem.Object();
            _callback = (Action<Bindings.Key, TypedValue>)((_, _) => { });
            string c = Container(payload, null, 0);
            _home = Bind(c, "HomeTeam"); _away = Bind(c, "AwayTeam");
            _homeName = Bind(c, "HomeTeam.Name"); _awayName = Bind(c, "AwayTeam.Name");
            _matchPayload = payload;
            _stage = Stage.Team; _frames = 0;
        }

        private Il2CppSystem.Object _matchPayload;

        private void TeamStep()
        {
            var home = Get(_home); var away = Get(_away);
            string hn = Text(_homeName), an = Text(_awayName);
            if ((home == null || away == null) && _frames < WaitFrames) return;
            // Our side: by name when the game gives names, else the side the live read says.
            bool ourHome = hn != null && hn == _club ? true : an != null && an == _club ? false : _homeSide;
            var team = (ourHome ? home : away)?.Get();
            if (team == null) { Fail("팀 정보를 못 읽었어요"); return; }
            string c = Container(_matchPayload, team, 0);
            _tactic = Bind(c, "Tactic");
            _subsLeft = Bind(c, "Tactic.SubsRemaining");
            _stopsLeft = Bind(c, "Tactic.StoppagesRemaining");
            _stage = Stage.Tactic; _frames = 0;
        }

        private void TacticStep()
        {
            var t = Get(_tactic);
            if (t == null && _frames < WaitFrames) return;
            _tacticRef = t?.Get();
            if (_tacticRef == null) { Fail("경기 전술을 못 찾았어요"); return; }
            try { _lines.Add("전술 " + _tacticRef.GetIl2CppType().Name); } catch (Exception) { }
            BindSlots();
            _stage = Stage.Slots; _frames = 0;
        }

        private void BindSlots()
        {
            _slots.Clear();
            for (int i = 0; i < Slots; i++)
            {
                string c = Container(_tacticRef, null, i, true);
                _slots.Add(new Slot
                {
                    Index = i,
                    Main = Bind(c, "PlayerFromTeamSelectionIndex"),
                    Person = Bind(c, "PlayerFromTeamSelectionIndex.Person"),
                    Name = Bind(c, "PlayerFromTeamSelectionIndex.Name"),
                    PersonName = Bind(c, "PlayerFromTeamSelectionIndex.Person.Name"),
                });
            }
        }

        /// <summary>Name → (slot, person reference) for every slot the game has answered.</summary>
        private Dictionary<string, (int Slot, Il2CppSystem.Object Person)> ReadSlots(out int answered)
        {
            var map = new Dictionary<string, (int, Il2CppSystem.Object)>(StringComparer.Ordinal);
            answered = 0;
            foreach (var s in _slots)
            {
                var main = Get(s.Main)?.Get();
                if (main == null) continue;
                answered++;
                string name = Text(s.PersonName) ?? Text(s.Name);
                Il2CppSystem.Object person = Get(s.Person)?.Get();
                if (person == null)
                {
                    try { if (main.GetIl2CppType().Name == "PersonReference") person = main; } catch (Exception) { }
                }
                if (name != null && person != null && !map.ContainsKey(name)) map[name] = (s.Index, person);
            }
            return map;
        }

        private void SlotsStep()
        {
            var map = ReadSlots(out int answered);
            if (answered < 12 && _frames < WaitFrames) return;
            if (_frames < 20) return; // let the rest of the slots answer
            _before = map;
            string left = Text(_subsLeft), stops = Text(_stopsLeft);
            _lines.Add("남은 교체 " + (left ?? "?") + " · 남은 교체 기회 " + (stops ?? "?"));
            _lines.Add("명단 " + string.Join(", ", map.OrderBy(p => p.Value.Slot).Select(p => p.Value.Slot + ":" + p.Key)));
            try { LiveHub.NoteNames(map.Keys); } catch (Exception) { }   // name-full-v2
            // Kept for the tactics tweaks (TweakWriter): our match tactic and the people in the slots.
            LastTactic = _tacticRef;
            LastPeople = map.ToDictionary(p => p.Key, p => p.Value.Person, StringComparer.Ordinal);
            if (_order.Watch)
            {
                var seen = new SubWrite.Seen { Subs = int.TryParse(left, out int l) ? l : null, Stops = int.TryParse(stops, out int st) ? st : null };
                foreach (var p in map.Where(p => p.Value.Slot > 10).OrderBy(p => p.Value.Slot)) seen.Bench.Add(p.Key);
                SubWrite.Last = seen;
                Finish("watch", 0); return;
            }
            if (_order.DryRun) { Finish("checked", 0, ",\"subsLeft\":" + Num(left) + ",\"stopsLeft\":" + Num(stops)); return; }
            _stage = Stage.Send; _frames = 0;
        }

        private readonly Dictionary<string, int> _expect = new(StringComparer.Ordinal);

        private void SendStep()
        {
            _expect.Clear();
            if (!GameSubsystems.TryGet<EventSubsystem>(out var events) || events == null) { Fail("게임 이벤트를 못 찾았어요"); return; }
            var target = _tacticRef.TryCast<SI.Interop.InteropReference>();
            if (target == null) { Fail("전술 대상이 아니에요"); return; }
            // Fable R-4: the user has FM's own tactics screen open → our confirm would also apply their unfinished changes.
            if (TacWatch.On) { _lines.Add("FM 전술 화면이 열려 있어요 · 닫고 다시 보내 주세요"); Finish("blocked", 0); return; }
            // Fable R-2: nothing valid to send → do not open FM's change set at all.
            if (!_order.Pairs.Any(p => _before.TryGetValue(p.Out, out var o) && _before.TryGetValue(p.In, out var i) && o.Slot <= 10 && (p.Swap ? i.Slot <= 10 : i.Slot > 10)))
            {
                foreach (var p in _order.Pairs) _lines.Add(p.Out + " ↔ " + p.In + ": 보낼 수 없음 (명단·자리 확인)");
                Finish("unchanged", 0, ",\"sent\":0"); return;
            }
            _events = events; _target = target;
            // sub-how-v2: a PC probe kit can put "full" or "noclose" in BepInEx/SeasonRecap-logs/sub-how.txt; anything else (e.g. "off") = default.
            if (_order.How == null)
                try { var hf = System.IO.Path.Combine(Diagnostics.Folder, "sub-how.txt"); if (System.IO.File.Exists(hf)) { var hv = System.IO.File.ReadAllText(hf).Trim(); if (hv == "full" || hv == "noclose") _order.How = hv; } } catch (Exception) { }
            // sub-how-v2 (PC 621): no "making changes" by default; with it FM 27.2 opens its tactics screen and leaves it open.
            // Fable R-1: on-pitch swaps (전술판) were never checked without "making changes" → keep the 6.0.20 order for them.
            if (_order.How == null && _order.Pairs.Any(p => p.Swap)) _order.How = "full";
            if (_order.How == "full") { _lines.Add("방식 full"); Send(_events, _target, Compat.Event("EventFmxMakingTacticalChanges"), null); }
            else _lines.Add("방식 " + (_order.How ?? "nomake"));
            _stage = Stage.Swap; _frames = 0; _stepAt = Environment.TickCount;
        }

        private void SwapStep()
        {
            foreach (var pair in _order.Pairs)
            {
                if (!_before.TryGetValue(pair.Out, out var off)) { _lines.Add(pair.Out + ": 명단에 없음"); continue; }
                if (!_before.TryGetValue(pair.In, out var on)) { _lines.Add(pair.In + ": 명단에 없음"); continue; }
                if (off.Slot > 10) { _lines.Add(pair.Out + ": 지금 뛰는 선수가 아님"); continue; }
                if (pair.Swap)
                {
                    // v5.19 전술판: two men on the pitch trade places (FM's own drag on the match tactics screen).
                    if (on.Slot > 10) { _lines.Add(pair.In + ": 지금 뛰는 선수가 아님"); continue; }
                    _expect[pair.In] = off.Slot; _expect[pair.Out] = on.Slot;
                }
                else if (on.Slot <= 10) { _lines.Add(pair.In + ": 이미 뛰는 중"); continue; }
                SendSwap(_events, _target, off.Person, off.Slot, on.Person, on.Slot);
                _sent++;
                _lines.Add(pair.Out + " ↔ " + pair.In + (pair.Swap ? " 자리 바꿈 보냄" : " 보냄") + " (" + off.Slot + "↔" + on.Slot + ")");
                // Afterwards the two have each other's slot (later pairs in the same order use the new slots).
                _before[pair.Out] = (on.Slot, off.Person); _before[pair.In] = (off.Slot, on.Person);
            }
            _lines.Add("단계 making→swap " + _frames + "f " + unchecked(Environment.TickCount - _stepAt) + "ms");
            _stage = Stage.Confirm; _frames = 0; _stepAt = Environment.TickCount;
        }

        private void ConfirmStep()
        {
            Send(_events, _target, Compat.Event("EventFmxConfirmTacticalChanges"), TypedValue.Create(true));
            _stage = Stage.Close; _frames = 0; _stepAt = Environment.TickCount;
        }

        private void CloseStep()
        {
            // As FM's own 「변경사항 적용」: confirm once more, then "tactics screen closed".
            if (_order.How == "noclose") { _lines.Add("방식 noclose"); _events = null; _target = null; BindSlots(); _stage = Stage.Verify; _frames = 0; return; }
            Send(_events, _target, Compat.Event("EventFmxConfirmTacticalChanges"), TypedValue.Create(true));
            try { Send(_events, _target, Compat.Event("EventFmxTacticsScreenClosed"), null); _lines.Add("화면 닫힘 보냄"); }
            catch (Exception e) { _lines.Add("화면 닫힘 못 보냄 " + e.Message); }
            _events = null; _target = null;
            BindSlots(); // fresh bindings to read back what the game kept
            _stage = Stage.Verify; _frames = 0;
        }

        private void VerifyStep()
        {
            if (_frames < 45) return;
            var map = ReadSlots(out int answered);
            if (answered < 12 && _frames < WaitFrames) return;
            int ok = 0, swaps = 0;
            foreach (var pair in _order.Pairs)
                if (pair.Swap)
                {
                    if (_expect.TryGetValue(pair.In, out int want) && map.TryGetValue(pair.In, out var sn) && sn.Slot == want) { ok++; swaps++; _lines.Add(pair.In + ": 자리 " + want + " ✓"); }
                    else _lines.Add(pair.In + ": 자리 바꿈 확인 안 됨");
                }
                else if (map.TryGetValue(pair.In, out var now) && now.Slot <= 10) { ok++; _lines.Add(pair.In + ": 들어갈 자리 " + now.Slot + " ✓"); }
                else _lines.Add(pair.In + ": 확인 안 됨");
            // v5.18.4 (seen in the real game): FM keeps a sent sub as "교체 대기 중 · 다음 경기 중단 시 실행" and swaps the
            // slots only at the stoppage, so a sub the game took without complaint reads back unchanged until then.
            if (ok == 0 && _sent > 0) _lines.Add("FM 교체 대기 · 다음 경기 중단 때 들어가요");
            Finish(ok > 0 ? "sent" : _sent > 0 ? "pending" : "unchanged", ok, ",\"sent\":" + _sent);
            _nextWatch = System.DateTime.UtcNow;
        }

        /// <summary>FM's own "swap players" event: the two men with their team-selection slots.</summary>
        internal static void SendSwap(EventSubsystem events, SI.Interop.InteropReference target, Il2CppSystem.Object off, int offSlot, Il2CppSystem.Object on, int onSlot)
        {
            var data = new Record();
            data.InsertOrAssign(First, Wrap(Entry(First, off, offSlot)));
            data.InsertOrAssign(Second, Wrap(Entry(Second, on, onSlot)));
            Send(events, target, Compat.Event("EventFmxSwapPlayers"), Wrap(data));
        }

        private static Record Entry(uint id, Il2CppSystem.Object person, int slot)
        {
            var r = new Record();
            r.InsertOrAssign(id, Ref(person));
            r.InsertOrAssign(FlagA, TypedValue.Create(true));
            r.InsertOrAssign(FlagB, TypedValue.Create(true));
            r.InsertOrAssign(SlotField, TypedValue.Create(slot));
            return r;
        }

        private static TypedValue Wrap(Record r) => Ref(r);

        private static TypedValue Ref(Il2CppSystem.Object o)
        {
            var v = TypedValue.GetReferenceTypedValue();
            v.SetValue(o);
            return v;
        }

        private static void Send(EventSubsystem events, SI.Interop.InteropReference target, FM.GamePlugin.InteropEventIDs id, TypedValue data)
        {
            TacWatch.OwnUntil = Environment.TickCount + 4000;   // tac-hide-v1: our own tactics events do not hide the windows
            var evt = FM.GamePlugin.EventToPlugin.GetPooled();
            evt.ID = id;
            evt.Target = target;
            if (data != null) evt.DataToSend = data;
            events.SendEvent(evt);
        }

        private string Container(Il2CppSystem.Object payload, Il2CppSystem.Object team, int index, bool selection = false)
        {
            string c = Root + "." + (_containers++).ToString("X");
            if (team != null) SetNode(c + ".team", Ref(team));
            if (selection) SetNode(c + ".TeamSelectionIndex", TypedValue.Create(index));
            SetNode(c + ".src", Ref(payload));
            return c;
        }

        private void SetNode(string path, TypedValue value)
        {
            var span = Il2CppMemory.AsSpan(path);
            _bindings.Set(ref span, value, Bindings.NodeFlags.None, (Bindings.SetFlags)0);
        }

        private Bindings.Key Bind(string container, string path)
        {
            var src = Il2CppMemory.AsSpan(container + ".src");
            var root = Bindings.MakeKey(ref src);
            var rel = Il2CppMemory.AsSpan(path);
            var key = _bindings.Bind(ref root, ref rel, _owner, _callback);
            _keys.Add(key);
            return key;
        }

        private TypedValue Get(Bindings.Key key)
        {
            try { return key.IsValid() ? _bindings.Get(ref key) : null; } catch (Exception) { return null; }
        }

        private string Text(Bindings.Key key)
        {
            try { return SeasonDataBuilder.Text(Get(key)?.AsString()); } catch (Exception) { return null; }
        }

        private static string Num(string s) => int.TryParse(s, out int n) ? n.ToString() : "null";

        private void Fail(string why)
        {
            _lines.Add(why);
            if (_events != null && _target != null)
            {
                // Failed between the first event and the close: end FM's change set the same way as a good send does,
                // so no change set is left open. Fable R-3: swaps already sent then go in too → say so.
                if (_sent > 0) _lines.Add("이미 보낸 " + _sent + "명은 FM이 받았을 수 있어요 · 경기 화면 확인");
                try { Send(_events, _target, Compat.Event("EventFmxConfirmTacticalChanges"), TypedValue.Create(true)); } catch (Exception) { }
                try { Send(_events, _target, Compat.Event("EventFmxTacticsScreenClosed"), null); } catch (Exception) { }
                _events = null; _target = null;
            }
            if (_order != null && _order.Watch) _nextWatch = System.DateTime.UtcNow.AddSeconds(20);
            Finish("failed", 0);
        }

        private void Finish(string state, int ok, string extra = null)
        {
            bool watch = _order != null && _order.Watch;
            if (!watch || !_watchLogged)
                try { Plugin.L.LogInfo("Yagobi quick sub: " + (watch ? "watch " : "") + state + " | " + string.Join("; ", _lines)); } catch (Exception) { }
            if (watch) _watchLogged = true;
            else SubWrite.Done(SubWrite.Json(state, ok, _lines, extra));
            try { foreach (var k in _keys) { var key = k; if (key.IsValid()) _bindings.Unbind(ref key, _callback); } } catch (Exception) { }
            _keys.Clear();
            try { var span = Il2CppMemory.AsSpan(Root); var key = Bindings.MakeKey(ref span); _bindings.Remove(ref key); } catch (Exception) { }
            _bindings = null; _owner = null; _callback = null; _tacticRef = null; _matchPayload = null; _order = null;
            _stage = Stage.Idle;
            if (state == "sent" || state == "pending") LiveHub.RequestRefresh();
        }
    }
}
