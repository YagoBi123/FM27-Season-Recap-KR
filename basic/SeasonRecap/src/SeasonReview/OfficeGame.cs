using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using SI.Bindable;
using SI.Core;
using Il2CppMemory = Il2CppSystem.MemoryExtensions;

namespace SeasonReview
{
    /// <summary>
    /// office-v1 감독실: the game side of FmControl. Looks at FM's state through the same UI bindings ContinueWriter reads, presses
    /// FM's own continue once (the call its button and space bar end in), reads the eleven and bench of the tactic in use, and sends
    /// FM's own "swap players" event for one starter and one bench man. No keys or mouse are faked, no window is moved, nothing is
    /// submitted. It never decides anything: every permission and check is in FmControl. Main thread only.
    /// NOT CHECKED IN A REAL GAME (12-25): the swap event before a match, and which slot numbers the bench has there.
    /// </summary>
    internal sealed class OfficeGame : FmControl.IGame
    {
        private const string Root = "YagobiOffice";
        private const int Slots = 26;

        private Bindings _b;
        private Il2CppSystem.Object _owner, _game;
        private Bindings.ValueChangedCallback _cb;
        private readonly List<Bindings.Key> _keys = new(), _lineKeys = new();
        private readonly Dictionary<string, Bindings.Key> _look = new(StringComparer.Ordinal);
        private FM.UI.ContinueManagerModule _module;
        private FmControl.Seen _last;

        private static readonly string[] Paths =
        {
            "GameProcessing", "CurrentGameDate", "IsDuringMatch", "IsViewingMatch", "ImmediateUserRequiredTask.HasTask",
            "ImmediateUserRequiredTask.ContinueButtonMainString", "HasTeamSelectionRequiredTask", "GameCurrentManager", "GameCurrentManager.UniqueId",
        };
        private static readonly string TeamId = SeasonSpec.Team + ".UniqueId", TeamPath = SeasonSpec.Team, NextDate = SeasonSpec.Team + ".NextFixture.FixtureDate",
            NextHome = SeasonSpec.Team + ".NextFixture.HomeTeam.UniqueId", NextAway = SeasonSpec.Team + ".NextFixture.AwayTeam.UniqueId";

        // ── look ───────────────────────────────────────────────────────────
        public FmControl.Seen Look()
        {
            // During our match nothing is read: the match readers already know it is on.
            if (LiveMatch.LiveNow) { if (_last == null) return null; _last.Live = true; _last.Front = FrontIsOurs(); return _last; }
            if (!Bound()) return null;
            string date = T("CurrentGameDate"), man = T("GameCurrentManager.UniqueId"), team = T(TeamId);
            if (date == null || man == null || team == null || !GameText.TryParseGameDate(date, out var day)) return null;
            var m = Module(); bool busy = T("GameProcessing") == "True"; try { busy |= m?.IsProcessing == true; } catch (Exception) { }
            bool auto = AutoOn(m); string state = State(m);
            string next = GameText.TryParseGameDate(T(NextDate), out var nd) ? nd.ToString("yyyy-MM-dd") : null, home = T(NextHome), away = T(NextAway);
            _last = new FmControl.Seen
            {
                Scope = man + "|" + team, Date = day.ToString("yyyy-MM-dd"), State = state, Processing = busy, Auto = auto,
                Live = T("IsDuringMatch") == "True" || T("IsViewingMatch") == "True",
                Task = T("ImmediateUserRequiredTask.HasTask") == "True" ? SeasonDataBuilder.Text(T("ImmediateUserRequiredTask.ContinueButtonMainString")) ?? "답변할 안건" : null,
                TeamSelection = T("HasTeamSelectionRequiredTask") == "True", Front = FrontIsOurs(),
                NextMatch = next, Match = next == null || home == null || away == null ? null : next + "|" + home + "|" + away,
            };
            if (state != null && state != _strange && FmControl.PhaseOf(_last) == "unknown") Plugin.L.LogInfo("Yagobi 감독실 모르는 FM 상태: " + (_strange = state));
            return _last;
        }

        private bool Bound()
        {
            var b = GameReader.TryGetBindings(); Il2CppSystem.Object g = null;
            try { g = b == null ? null : GameReader.FindTop(b, "game")?.Value?.Get(); } catch (Exception) { }
            if (g == null) { Drop(); return false; }
            if (_b != null && _b.Pointer == b.Pointer && _game != null && _game.Pointer == g.Pointer) return true;
            Drop();
            _b = b; _game = g; _owner = new Il2CppSystem.Object(); _cb = (Action<Bindings.Key, TypedValue>)((_, _) => { });
            Set(Root + ".g.src", Ref(g));
            foreach (var p in Paths.Append(TeamId).Append(TeamPath).Append(NextDate).Append(NextHome).Append(NextAway)) _look[p] = Bind(Root + ".g", p, _keys);
            return false;   // the values fill in on a later frame
        }

        /// <summary>Lets go of every binding (page closed, save unloaded, core swapped).</summary>
        internal void Drop()
        {
            LineupEnd();
            if (_b != null) { Unbind(_keys); Remove(Root); }
            _look.Clear(); _b = null; _game = _owner = null; _cb = null; _last = null; _module = null;
        }
        internal bool Holding => _b != null;

        private FM.UI.ContinueManagerModule Module()
        {
            try { if (_module != null && _module.Pointer != IntPtr.Zero) return _module; } catch (Exception) { }
            return _module = UnityEngine.Object.FindObjectOfType<FM.UI.ContinueManagerModule>();
        }
        // FM 환경 설정 › 게임 플레이 › 자동 진행 (사용 안 함, 즉시, 2초, 5초, 10초). The two Enabled flags were false with 즉시 set (real
        // game, 2026-12-26). A length of 2, 5 or 10 is certain; what 즉시 and 사용 안 함 look like is not known yet, so the numbers are
        // logged when they change and nothing is claimed from them.
        private string _autoSeen, _strange;
        private bool AutoOn(FM.UI.ContinueManagerModule m)
        {
            if (m == null) return false;
            try
            {
                bool on = m.SoftContinueTimerEnabled || m.ForcedContinueTimerEnabled; int soft = m.m_softContinueCountdownDuration, none = FM.UI.ContinueManagerModule.InvalidCountdown;
                string seen = "켜짐 " + on + " · 길이 " + soft + " / " + m.m_forcedContinueCountdownDuration + " · 남음 " + (m.m_softCountdownValue == none ? "없음" : "있음") + " · 없음 값 " + none;
                if (seen != _autoSeen) { _autoSeen = seen; Plugin.L.LogInfo("Yagobi 감독실 FM 자동 진행: " + seen); }
                return on || soft > 0 && soft <= 60 && soft != none;
            }
            catch (Exception) { return false; }
        }
        private static string State(FM.UI.ContinueManagerModule m) { try { return m?.m_continueState.Value.ToString(); } catch (Exception) { return null; } }

        [DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr window, out uint pid);
        private static readonly uint Self = (uint)Environment.ProcessId;
        private static uint _frontPid; private static bool _frontOurs;
        /// <summary>The window in front is FM's or Yagobi's. The name is asked once per process id.</summary>
        private static bool FrontIsOurs()
        {
            try
            {
                var w = GetForegroundWindow(); if (w == IntPtr.Zero) return false;
                GetWindowThreadProcessId(w, out uint pid); if (pid == Self) return true; if (pid == 0) return false;
                if (pid != _frontPid) { bool ours = false; try { using var p = Process.GetProcessById((int)pid); ours = p.ProcessName.Equals("Yagobi", StringComparison.OrdinalIgnoreCase); } catch (Exception) { } _frontOurs = ours; _frontPid = pid; }
                return _frontOurs;
            }
            catch (Exception) { return false; }
        }

        // ── 진행 ───────────────────────────────────────────────────────────
        /// <summary>One press of FM's own continue button. An exception goes up: it may have reached FM.</summary>
        public bool Press(out string why)
        {
            why = null; var m = Module(); if (m == null) { why = "FM 진행 버튼을 못 찾았어요"; return false; }
            string at = State(m); long t0 = Stopwatch.GetTimestamp();     // FM does its own work inside this call; the time says how much of a long frame is FM's
            m.ProcessCurrentContinueFlowState(FM.UI.ContinueGameEvent.GetPooled());
            Plugin.L.LogInfo("Yagobi 감독실 진행 신호: " + at + " · " + (Stopwatch.GetTimestamp() - t0) * 1000 / Stopwatch.Frequency + " ms");
            return true;
        }

        private HashSet<string> _known; private long _askedAt; private bool _asked;
        public void MarkNews() { _known = OfficeNews.Ids(InboxRead.Status) ?? _known; _asked = false; }
        public Dictionary<string, bool> News(out string text)
        {
            text = null;
            if (!_asked) { _asked = true; _askedAt = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(); InboxRead.Ask(true); return null; }
            string s = InboxRead.Status; return OfficeNews.At(s) <= _askedAt ? null : OfficeNews.Kinds(s, _known, out text);
        }

        // ── 명단 ───────────────────────────────────────────────────────────
        private enum Line { None, Tactic, Slots, Done }
        private Line _line; private int _n, _stable, _answered;
        private Bindings.Key _tacKey, _tacName;
        private Il2CppSystem.Object _tactic;
        private readonly List<Dictionary<string, Bindings.Key>> _slots = new();
        private readonly Dictionary<long, Il2CppSystem.Object> _people = new();
        private FmControl.Lineup _lineup;
        private static readonly string[] SlotFields =
        {
            "PlayerFromTeamSelectionIndex", "PlayerFromTeamSelectionIndex.Person", "PlayerFromTeamSelectionIndex.UniqueId", "PlayerFromTeamSelectionIndex.Name",
            "IPPosition", "IPRole", "OOPPosition", "OOPRole",
        };

        public void ReadLineup()
        {
            LineupEnd(); _lineup = null; _people.Clear(); _n = _stable = 0; _answered = -1; _tactic = null; _line = Line.Tactic;
            var team = Get(_look.TryGetValue(TeamPath, out var tk) ? tk : default)?.Get(); var man = Get(_look.TryGetValue("GameCurrentManager", out var mk) ? mk : default)?.Get();
            if (team == null || man == null) { _line = Line.Done; return; }
            _team = team; _man = man;
            Scope(Root + ".l.t", team, null); Set(Root + ".l.t.Boolean", TypedValue.Create(true));   // as MyTactic: the team answers its tactic only with these
            _tacKey = Bind(Root + ".l.t", "Tactic", _lineKeys); _tacName = Bind(Root + ".l.t", "Tactic.Name", _lineKeys);
        }
        private Il2CppSystem.Object _team, _man;
        private void Scope(string c, Il2CppSystem.Object payload, int? slot)
        {
            Set(c + ".team", Ref(_team)); Set(c + ".human", Ref(_man)); Set(c + ".InPossession", TypedValue.Create(true));
            if (slot is int i) Set(c + ".TeamSelectionIndex", TypedValue.Create(i));
            Set(c + ".src", Ref(payload));
        }

        /// <summary>Called once a frame by OfficeHost while a read runs.</summary>
        internal void LineupTick()
        {
            if (_line is Line.None or Line.Done) return;
            _n++;
            if (_line == Line.Tactic)
            {
                _tactic = Get(_tacKey)?.Get(); if (_tactic == null) { if (_n > 150) LineupStop(); return; }
                for (int i = 0; i < Slots; i++)
                {
                    string c = Root + ".l.s" + i; Scope(c, _tactic, i);
                    var d = new Dictionary<string, Bindings.Key>(SlotFields.Length); foreach (var f in SlotFields) d[f] = Bind(c, f, _lineKeys); _slots.Add(d);
                }
                _line = Line.Slots; _n = 0; return;
            }
            if (_n % 5 != 0) return;
            int got = _slots.Count(s => Text(s["PlayerFromTeamSelectionIndex.UniqueId"]) != null);
            if (got == _answered) _stable++; else { _answered = got; _stable = 0; }
            if ((got < 11 || _stable < 4) && _n < 200) return;
            var l = new FmControl.Lineup { Tactic = Text(_tacName), Match = _last?.Match };
            for (int i = 0; i < _slots.Count; i++)
            {
                var s = _slots[i]; string id = Text(s["PlayerFromTeamSelectionIndex.UniqueId"]); if (id == null) continue;   // an empty place
                if (!long.TryParse(id, out long n)) { LineupStop(); return; }
                var person = Get(s["PlayerFromTeamSelectionIndex.Person"])?.Get();
                if (person == null) try { var main = Get(s["PlayerFromTeamSelectionIndex"])?.Get(); if (main?.GetIl2CppType().Name == "PersonReference") person = main; } catch (Exception) { }
                if (person != null) _people[n] = person;
                l.Men.Add(new FmControl.Man { Slot = i, Id = n, Name = Text(s["PlayerFromTeamSelectionIndex.Name"]), Roles = string.Join(",", new[] { "IPPosition", "IPRole", "OOPPosition", "OOPRole" }.Select(f => Text(s[f]) ?? "?")) });
            }
            var tactic = _tactic; LineupStop(); _tactic = tactic; _lineup = l;
        }
        private void LineupStop() { LineupEnd(); _line = Line.Done; }
        private void LineupEnd()
        {
            if (_b != null && _lineKeys.Count > 0) { Unbind(_lineKeys); Remove(Root + ".l"); }
            _slots.Clear(); _line = Line.None; _tactic = null; _tacKey = _tacName = default;
        }
        public bool LineupReady(out FmControl.Lineup lineup) { lineup = _lineup; return _line == Line.Done; }

        /// <summary>FM's own "swap players", once, for the tactic that was just read. No confirm, no submit.</summary>
        public bool Swap(FmControl.Lineup now, int slot, long inId, out string why)
        {
            why = null; var off = now.Men.FirstOrDefault(m => m.Slot == slot); var on = now.Men.FirstOrDefault(m => m.Id == inId);
            var target = _tactic?.TryCast<SI.Interop.InteropReference>();
            if (off == null || on == null || target == null || !_people.TryGetValue(off.Id, out var a) || !_people.TryGetValue(on.Id, out var b)) { why = "이 화면에서는 명단을 바꿀 수 없어요"; return false; }
            if (!GameSubsystems.TryGet<EventSubsystem>(out var events) || events == null) { why = "FM에 보낼 수 없는 상태예요"; return false; }
            SubWriter.SendSwap(events, target, a, off.Slot, b, on.Slot);
            return true;
        }

        // ── plumbing (as ContinueWriter) ───────────────────────────────────
        private static TypedValue Ref(Il2CppSystem.Object o) { var v = TypedValue.GetReferenceTypedValue(); v.SetValue(o); return v; }
        private void Set(string path, TypedValue value) { var s = Il2CppMemory.AsSpan(path); _b.Set(ref s, value, Bindings.NodeFlags.None, (Bindings.SetFlags)0); }
        private Bindings.Key Bind(string container, string path, List<Bindings.Key> into)
        {
            var src = Il2CppMemory.AsSpan(container + ".src"); var root = Bindings.MakeKey(ref src); var rel = Il2CppMemory.AsSpan(path);
            var k = _b.Bind(ref root, ref rel, _owner, _cb); into.Add(k); return k;
        }
        private void Unbind(List<Bindings.Key> keys) { foreach (var k in keys) { var key = k; try { if (key.IsValid()) _b.Unbind(ref key, _cb); } catch (Exception) { } } keys.Clear(); }
        private void Remove(string path) { try { var s = Il2CppMemory.AsSpan(path); var k = Bindings.MakeKey(ref s); _b.Remove(ref k); } catch (Exception) { } }
        private TypedValue Get(Bindings.Key key) { try { return _b != null && key.IsValid() ? _b.Get(ref key) : null; } catch (Exception) { return null; } }
        private string Text(Bindings.Key key) { try { var s = Get(key)?.AsString(); return string.IsNullOrEmpty(s) ? null : s; } catch (Exception) { return null; } }
        private string T(string path) => _look.TryGetValue(path, out var k) ? Text(k) : null;
    }

    /// <summary>The one FmControl of this game and its turn on the main thread.</summary>
    internal static class OfficeHost
    {
        private const string Wait = "{\"ok\":false,\"error\":\"FM을 준비하고 있어요\",\"phase\":\"unknown\",\"fresh\":false}";
        private static volatile FmControl _control;
        private static readonly OfficeGame Game = new();

        internal static string Post(string body) => _control?.Post(body) ?? Wait;
        internal static string Status() => _control?.Status() ?? Wait;
        internal static bool Busy => _control?.Busy == true;

        internal static void Tick(Func<bool> other)
        {
            var c = _control;
            if (c == null)
            {
                if (!Compat.Checked) return;   // first the check of what this FM still has
                c = new FmControl(() => Environment.TickCount64, Compat.GameVersion, TestCaps()) { Other = other, Works = cap => Compat.On(cap == "swap" ? "subs" : "continue") && (cap != "until" || Compat.On("inbox")) };
                _control = c;
            }
            if (!c.Wanted) { if (Game.Holding) Game.Drop(); return; }
            Game.LineupTick(); c.Tick(Game);
        }
        internal static void Shutdown() { try { Game.Drop(); } catch (Exception) { } }

        /// <summary>For the real-game check only: a kit writes the actions to try (step until swap) in this file. There is no switch for it in Yagobi.</summary>
        private static string[] TestCaps()
        {
            try { var f = Path.Combine(Diagnostics.Folder, "office-control-test.txt"); return File.Exists(f) ? File.ReadAllText(f).Split(new[] { ' ', ',', '\r', '\n', '\t' }, StringSplitOptions.RemoveEmptyEntries) : null; } catch (Exception) { return null; }
        }
    }
}
