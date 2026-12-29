using System;
using System.Collections.Generic;
using SI.Bindable;
using SI.Core;
using Il2CppCollections = Il2CppSystem.Collections;
using Il2CppMemory = Il2CppSystem.MemoryExtensions;

namespace SeasonReview
{
    /// <summary>
    /// Reads game values through the game's own UI binding tree. Read-only towards the game.
    ///
    /// The tree has a permanent "game" node (a GameReference). Binding a property path under a
    /// node makes the game resolve it exactly as it does for its own screens; the value arrives
    /// some frames later. List values are enumerated and each item is parked on a private node
    /// (under one top-level node owned by this mod) so its properties can be bound the same way.
    /// The private nodes are removed when the read finishes. No values are ever written to
    /// game-owned nodes and no events are sent to the simulation.
    /// </summary>
    internal sealed class GameReader
    {
        private const string MainRoot = "Fm27SeasonRecapKRBindings";
        // flags-side-v1: each reader keeps its private nodes under its own root, so a second small reader (the match flags during
        // the full match read) never removes the first one's nodes at its cleanup
        private readonly string PrivateRoot;
        public GameReader(string root = MainRoot) { PrivateRoot = root; }
        private const int CleanupPerFrame = 72;
        // recap-fast-v1 (jacob 12-11 "시즌결산 나오는 속도 좀 못올리나"; PC log: 7,071 of 15,412 values answered, the rest are empty
        // values that hold one of the 384 open slots until their 240-frame deadline): while the player waits on the panel's
        // '불러오는 중' and the game is idle (never in a match), more requests stay open and more are polled per frame, inside a
        // per-frame time box so FM's frame never takes much longer. Same calls on the same (main) thread, only more per frame.
        internal static bool Boost;
        // One soft deadline for inbox, main and side readers together. BeginFrame
        // runs on the controller's main thread, including frames spent in cleanup.
        private static long _frameStart;
        private static readonly long WorkTicks = System.Diagnostics.Stopwatch.Frequency * 5 / 1000;
        internal static void BeginFrame() => _frameStart = System.Diagnostics.Stopwatch.GetTimestamp();
        internal static bool FrameRoom => _frameStart == 0 ||
            System.Diagnostics.Stopwatch.GetTimestamp() - _frameStart < WorkTicks;
        private bool _dayRead;
        internal double DayWorstMs { get; private set; }
        internal int DayOver8 { get; private set; }
        private static int ScopesPerFrame => Boost ? 16 : 6;
        private static int ListItemsPerFrame => Boost ? 32 : 12;
        private int PollsPerFrame => _dayRead ? 192 : Boost ? 384 : 72;
        private static int ListReadsPerFrame => Boost ? 12 : 4;
        private static int MaxOpenRequests => Boost ? 1536 : 384;
        private bool OverFrameBudget => !FrameRoom;
        private const int RequestFrames = 240;
        private int _requestFrames = RequestFrames;
        private const int MaxFrames = 60 * 90;     // hard stop
        private const int MaxScopes = 4000;        // safety cap on objects visited
        private const int MaxAwardEntries = 480;

        private sealed class Scope
        {
            public int NextPath;
            public Bindings.Key Root;
            public Spec Spec;
            public GameRecord GameRecord;
            public string TypeName;
            public Il2CppSystem.Object TeamContext;
        }

        private sealed class Request
        {
            public Bindings.Key Key;
            public string Path;
            public GameRecord GameRecord;
            public Il2CppSystem.Object TeamContext;
            public ListSpec List; // null for plain values
            public int Deadline, Turn;
            public bool Expanding;
        }

        private sealed class ListWork
        {
            public Request Request;
            public readonly List<Il2CppSystem.Object> Items = new();
            public List<GameRecord> Records;
            public string TypeName, ItemType = "-";
            public int Next;
        }

        // speed1-pool. Only the reader owns the scratch queues. Keep neither
        // FM wrappers nor results (including LastPair and worker-owned rows).
        private readonly Stack<Scope> _freeScopes = new();
        private readonly Stack<ListWork> _freeLists = new();

        private void QueueScope(Bindings.Key key, Spec spec, GameRecord row,
            string type = null, Il2CppSystem.Object team = null)
        {
            if (!_freeScopes.TryPop(out var scope)) scope = new Scope();
            scope.Root = key;
            scope.Spec = spec;
            scope.GameRecord = row;
            scope.TypeName = type;
            scope.TeamContext = team;
            scope.NextPath = 0;
            _scopes.Enqueue(scope);
        }

        private void ReturnScope(Scope scope)
        {
            // Metadata follow-ups may retain these scopes in several lists.
            if (scope.Spec.FixtureLineup || scope.Spec.CompetitionHistoryEntry ||
                scope.Spec.PlayerInjuryHistory || _freeScopes.Count >= 256) return;
            scope.Root = default;
            scope.Spec = null;
            scope.GameRecord = null;
            scope.TypeName = null;
            scope.TeamContext = null;
            _freeScopes.Push(scope);
        }

        private void ReturnList(ListWork work)
        {
            if (work.Items.Capacity > 256 || _freeLists.Count >= 48) return;
            work.Items.Clear();
            work.Request = null;
            work.Records = null;
            work.TypeName = null;
            work.ItemType = "-";
            work.Next = 0;
            _freeLists.Push(work);
        }

        private readonly Queue<Scope> _scopes = new();
        private readonly Queue<ListWork> _lists = new();
        private readonly List<Scope> _lineupFixtures = new();
        private readonly List<Scope> _competitionEditions = new();
        private readonly HashSet<string> _competitionsRead = new(StringComparer.OrdinalIgnoreCase);
        private readonly List<Scope> _injuryPlayers = new();
        private readonly Queue<Request> _open = new();
        private readonly Stack<Request> _freeRequests = new();
        private Bindings _bindings;
        private Il2CppSystem.Object _owner;
        private Il2CppSystem.Object _human; // v5.15: the human manager, for the "human" context
        private readonly Dictionary<GameRecord, string> _containerOf = new(); // v5.15 test: player record -> its private node
        private readonly List<(GameRecord Row, Il2CppSystem.Object Person)> _people = new(); // fm-link-v1: rows that are a player, for FmLink.Remember
        private readonly Dictionary<GameRecord, TypedValue> _payloadOf = new(); // v5.15 test: dropdown row record -> its value
        private readonly List<Bindings.Key> _writeKeys = new(); // v5.15 test: live bindings used for writes, released at cleanup
        private Bindings.ValueChangedCallback _callback; // kept alive while bound
        private Action<GameRecord> _done;
        private GameRecord _result;
        private int _frames, _scopeCount, _privateCount, _cleanupIndex, _answered, _requested, _seasonYear, _awardEntries;
        private bool _cleaningUp;

        public bool Busy => _bindings != null;
        public string Progress => $"{_answered}/{_requested} values, {_scopeCount} objects";
        /// <summary>recap-loadline-v1: how far the running read is (values answered / asked so far), for the panel's loading line.</summary>
        public int Answered => _answered;
        public int Requested => _requested;

        // One wall timeline for a full live read. Times overlap: a later wave can
        // bind while an earlier wave is answering. The bind sum is native-call time.
        private long _matchStart, _parkedAt, _boundAt, _bindSum, _firstHit, _lastHit, _drainAt;
        private int _cachedScalars, _maxPending;
        private static long MatchStamp() => System.Diagnostics.Stopwatch.GetTimestamp();
        internal string MatchProfile(long entry, long ready, long built, long sent)
        {
            double ms = 1000.0 / System.Diagnostics.Stopwatch.Frequency;
            double Offset(long at) => at == 0 ? -1 : (at - entry) * ms;
            return $"ms from start: query={Offset(_matchStart):F2} park={Offset(_parkedAt):F2} lastBind={Offset(_boundAt):F2} firstAnswer={Offset(_firstHit):F2} lastAnswer={Offset(_lastHit):F2} cleanup={Offset(_drainAt):F2} ready={Offset(ready):F2} build={Offset(built):F2} publish={Offset(sent):F2}"
                + $" bindSumMs={_bindSum * ms:F2} frames={_frames} limit={_requestFrames} peak={_maxPending} answered={_answered}/{_requested} missing={_requested - _answered} cached={_cachedScalars}";
        }

        public bool Start(Bindings bindings, Il2CppSystem.Object owner, Spec spec, Action<GameRecord> done)
        {
            if (Busy) return false;

            _matchStart = spec.Globals.Count >= 3 && spec.Globals[2].Key == SeasonSpec.MatchView + SeasonSpec.MatchBench ? MatchStamp() : 0;
            if (_matchStart != 0)
            {
                _boundAt = _bindSum = _firstHit = _lastHit = _drainAt = 0;
                _cachedScalars = _maxPending = 0;
            }
            var game = FindGameNode(bindings);
            if (game == null)
            {
                Plugin.L.LogWarning("Game data unavailable: no 'game' node in the binding tree (is a save loaded?).");
                return false;
            }

            _bindings = bindings;
            _owner = owner;
            _done = done;
            _result = new GameRecord();
            _human = null;
            _containerOf.Clear(); _writesPrepared = false; _writeJobs.Clear(); _writeLines = null;
            _payloadOf.Clear();
            _people.Clear();
            _frames = _scopeCount = _privateCount = _cleanupIndex = _answered = _requested = 0;
            _seasonYear = spec.SeasonYear;
            _dayRead = ReferenceEquals(spec, LiveHub.DayPlan);
            if (_dayRead) { DayWorstMs = 0; DayOver8 = 0; }
            _requestFrames = spec.RequestFrames > 0 ? spec.RequestFrames : RequestFrames;
            _awardEntries = 0;
            // Keep the subscription alive. Read its cached value in Tick, never inside the game's update callback.
            _callback = (Action<Bindings.Key, TypedValue>)((_, _) => { });

            QueueScope(game.Key, spec, _result);
            // All Match contexts in this synchronous Start share the same root
            // lookup. Never hold the native node across frames, saves or rebinds.
            Bindings.Node match = null;
            foreach (var global in spec.Globals) ParkGlobal(bindings, global, ref match);
            if (_matchStart != 0) _parkedAt = MatchStamp();
            return true;
        }

        /// <summary>
        /// v5.13.1: an object the game keeps at the top of its tree (the running "Match"): a fresh holder of the same
        /// object goes on a private node with the spec's contexts, exactly like a list item. Nothing is written to the
        /// game's own node. Never throws; a missing node simply leaves the list empty.
        /// </summary>
        private void ParkGlobal(Bindings bindings, ListSpec global, ref Bindings.Node match)
        {
            try
            {
                var node = global.Path == "Match" ? (match ??= FindTopNode(bindings, global.Path)) : FindTopNode(bindings, global.Path);
                Il2CppSystem.Object payload = null;
                try { payload = node?.Value?.Get(); } catch (Exception) { }
                if (payload == null) { _result.ListNotes[global.Key] = node == null ? "no node" : "no object"; return; }
                var record = new GameRecord();
                _result.Lists[global.Key] = new List<GameRecord> { record };
                try { _result.ListNotes[global.Key] = "type " + payload.GetIl2CppType().FullName; } catch (Exception) { }
                string container = ContainerName(_privateCount++);
                foreach (var context in global.Item.Contexts)
                {
                    if (context.Value is bool flag) SetContext(container, context.Key, TypedValue.Create(flag));
                    else if (!ReferenceEquals(context.Value, Spec.Self) && !ReferenceEquals(context.Value, Spec.Human)) SetContext(container, context.Key, TypedValue.Create(Convert.ToInt32(context.Value)));
                }
                var span = Il2CppMemory.AsSpan(container + ".src");
                var key = _bindings.Set(ref span, ReferenceValue(payload), Bindings.NodeFlags.None, (Bindings.SetFlags)0);
                QueueScope(key, global.Item, record, team: global.Item.MatchTeamContext ? payload : null);
            }
            catch (Exception e) { Plugin.L.LogDebug($"Skipped the top-level '{global.Path}': {e.Message}"); }
        }

        internal static Bindings.Node FindTop(Bindings bindings, string name) => FindTopNode(bindings, name);

        private static Bindings.Node FindTopNode(Bindings bindings, string name)
        {
            var root = bindings.m_root;
            if (root == null) return null;
            for (var top = root.FirstChild; top != null; top = top.NextSibling)
            {
                if (string.Equals(top.Name, name, StringComparison.Ordinal) && top.Value != null) return top;
                for (var child = top.FirstChild; child != null; child = child.NextSibling)
                    if (string.Equals(child.Name, name, StringComparison.Ordinal) && child.Value != null && IsGameSibling(top)) return child;
            }
            return null;
        }

        // Only the level that also holds "game" counts (other mods park their own "Match" copies deeper).
        private static bool IsGameSibling(Bindings.Node parent)
        {
            for (var child = parent.FirstChild; child != null; child = child.NextSibling)
                if (IsGame(child)) return true;
            return false;
        }

        /// <summary>Call once per frame.</summary>
        public void Tick()
        {
            if (!Busy || !FrameRoom) return;
            bool timed = _dayRead;
            try { TickBudgeted(); }
            finally
            {
                if (timed)
                {
                    double elapsed = (System.Diagnostics.Stopwatch.GetTimestamp() - _frameStart) * 1000d /
                        System.Diagnostics.Stopwatch.Frequency;
                    DayWorstMs = Math.Max(DayWorstMs, elapsed);
                    if (elapsed > 8) DayOver8++;
                }
            }
        }

        private void TickBudgeted()
        {
            if (_cleaningUp)
            {
                int remaining = CleanupPerFrame;
                while (remaining > 0 && !OverFrameBudget && _open.TryDequeue(out var request))
                {
                    remaining--;
                    Unbind(request);
                }
                if (_open.Count == 0)
                {
                    for (int i = 0; i < remaining && _cleanupIndex < _privateCount && !OverFrameBudget; i++)
                        RemoveNode(ContainerName(_cleanupIndex++));
                    if (_cleanupIndex == _privateCount && !OverFrameBudget) Finish();
                }
                return;
            }
            _frames++;

            for (int i = 0; i < ListItemsPerFrame && !OverFrameBudget && _lists.TryPeek(out var work); i++)
            {
                if (work.Next < work.Items.Count) ExpandItem(work, work.Items[work.Next++]);
                if (work.Next >= work.Items.Count)
                {
                    work.Request.GameRecord.ListNotes[work.Request.List.Key] =
                        $"type {work.TypeName}; {work.Records.Count} items of {work.ItemType}";
                    _lists.Dequeue();
                    Unbind(work.Request);
                    ReturnList(work);
                }
            }
            OpenScopes();

            // Round-robin polling bounds the number of IL2CPP calls even with many lineups.
            int polls = Math.Min(PollsPerFrame, _open.Count);
            int listReads = 0, listCap = ListReadsPerFrame;
            for (int i = 0; i < polls; i++)
            {
                if (OverFrameBudget) break;
                var r = _open.Dequeue();
                if (r.List != null && listReads >= listCap)
                {
                    if (_frames >= r.Deadline) Unbind(r);
                    else _open.Enqueue(r);
                    continue;
                }
                if (r.List != null) listReads++;
                bool answered = false;
                try
                {
                    var key = r.Key;
                    answered = Answer(r, QuietLook.Get(_bindings, ref key, _frames >= r.Deadline || (++r.Turn & 15) == 0));
                }
                catch (Exception) { /* not ready yet */ }
                if (r.Expanding) continue; // the list's values may still belong to this subscription
                if (answered || _frames >= r.Deadline) Unbind(r);
                else _open.Enqueue(r);
            }
            if (OverFrameBudget) return;
            bool moreLineups = RequestMatchLineups();
            if (OverFrameBudget) return;
            bool moreWinners = RequestCompetitionWinners();
            if (OverFrameBudget) return;

            if (_open.Count == 0 && _scopes.Count == 0 && _lists.Count == 0 && !moreLineups && !moreWinners && !RequestInjuryHistory())
            {
                if (TrainingWritesBusy()) return;
                BeginCleanup(false);
            }
            else if (_frames > MaxFrames) { if (TrainingWritesBusy()) return; BeginCleanup(true); }
        }

        /// <summary>
        /// v5.15: the individual-training orders, sent the way the game's own focus dropdown does ("player training focus
        /// changed" with the chosen row in the player's AdditionalFocus). Only while the read's private nodes still exist,
        /// only for players the game marks editable, and coach-run players only when the manager asked (FM then asks too).
        /// </summary>
        private void RunTrainingWrites()
        {
            // Only the full read carries the training lists (and the dropdown rows); other reads leave the orders waiting.
            if (!TrainingWrite.HasPending || _result.Items(SeasonSpec.Training).Count == 0) return;
            List<TrainingWrite.Order> orders;
            try { orders = TrainingWrite.Take(); } catch (Exception) { return; }
            if (orders == null || orders.Count == 0) return;
            var lines = new List<string>();
            int ok = 0;
            try
            {
                string club = SeasonDataBuilder.Text(_result.Get(SeasonSpec.Team + ".Name")) ?? SeasonDataBuilder.Text(_result.Items(SeasonSpec.Training)[0].Get("Name"));
                if (!Compat.On("training"))
                {
                    TrainingWrite.Done("{\"state\":\"blocked\",\"why\":\"compat\"}");
                    return;
                }
                if (!TrainingWrite.Allowed(club))
                {
                    TrainingWrite.Done("{\"state\":\"blocked\"}");
                    return;
                }
                var players = new List<GameRecord>();
                foreach (var key in new[] { SeasonSpec.Training, SeasonSpec.TrainingYouth1, SeasonSpec.TrainingYouth2 })
                    foreach (var team in _result.Items(key)) players.AddRange(team.Items(SeasonSpec.TrainingPlayers));
                foreach (var order in orders)
                {
                    GameRecord player = null;
                    foreach (var p in players)
                        if (string.Equals(SeasonDataBuilder.Text(p.Get("Name")), order.Player, StringComparison.OrdinalIgnoreCase)) { player = p; break; }
                    if (player == null || !_containerOf.TryGetValue(player, out var container)) { lines.Add(order.Player + ": 선수 없음"); continue; }
                    if (!string.Equals(player.Get("PlayerTraining.AdditionalFocus.CanEdit"), "True", StringComparison.OrdinalIgnoreCase)) { lines.Add(order.Player + ": 바꿀 수 없음"); continue; }
                    // Youth/reserve players whose training a coach runs: FM would ask to take it over, so leave them alone.
                    if (!order.Ask && !string.Equals(player.Get("PlayerTraining.AdditionalFocus.HumanControlled"), "True", StringComparison.OrdinalIgnoreCase)) { lines.Add(order.Player + ": 코치 담당"); continue; }
                    GameRecord row = null;
                    var labels = new List<string>();
                    foreach (var r in player.Items(SeasonSpec.TrainingFocusRows))
                    {
                        // The rows are the dropdown's own rows: their text sits under RowData (RowData.DisplayValue = "신속함").
                        string label = SeasonDataBuilder.Text(r.Get("RowData.DisplayValue")) ?? SeasonDataBuilder.Text(r.Get("DisplayValue")) ?? SeasonDataBuilder.Text(r.Get("Name")) ?? "?";
                        labels.Add(label);
                        if (row == null && label.IndexOf(order.Focus, StringComparison.OrdinalIgnoreCase) >= 0) row = r;
                    }
                    if (row == null || !_payloadOf.TryGetValue(row, out var value)) { lines.Add(order.Player + ": 종목 없음 (" + string.Join("/", labels) + ")"); continue; }
                    // Like the dropdown: the choice's selection value, set once a live binding of the selection path has resolved.
                    TypedValue selection = null;
                    try { selection = SIDropdown.GetChoiceSelectionValue(value); } catch (Exception e) { lines.Add(order.Player + ": 선택값 오류 " + e.Message); }
                    var src = Il2CppMemory.AsSpan(container + ".src");
                    var root = Bindings.MakeKey(ref src);
                    var rel = Il2CppMemory.AsSpan("PlayerTraining");
                    var relFocus = Il2CppMemory.AsSpan("PlayerTraining.AdditionalFocus");
                    var focusKey = _bindings.Bind(ref root, ref relFocus, _owner, _callback);
                    _writeKeys.Add(focusKey);
                    var key = _bindings.Bind(ref root, ref rel, _owner, _callback);
                    var rel2 = Il2CppMemory.AsSpan("PlayerTraining.AdditionalFocus.IndividualTrainingType.Name");
                    var nameKey = _bindings.Bind(ref root, ref rel2, _owner, _callback);
                    _writeKeys.Add(key); _writeKeys.Add(nameKey);
                    _writeJobs.Add(new WriteJob { Key = key, NameKey = nameKey, FocusKey = focusKey, Value = selection ?? value, Player = order.Player, Focus = order.Focus });
                    ok++;
                }
            }
            catch (Exception e) { lines.Add("오류: " + e.Message); }
            _writeLines = lines;
            if (_writeJobs.Count == 0) FinishTrainingWrites();
        }

        private sealed class WriteJob
        {
            public Bindings.Key Key, NameKey, FocusKey;
            public TypedValue Value;
            public string Player, Focus, Before, After;
            public int Stage, Frames;
        }
        private readonly List<WriteJob> _writeJobs = new();
        private List<string> _writeLines;
        private bool _writesPrepared;

        /// <summary>True while training writes still need frames (the read's private nodes must stay until then).</summary>
        private bool TrainingWritesBusy()
        {
            if (!_writesPrepared) { _writesPrepared = true; RunTrainingWrites(); }
            if (_writeJobs.Count == 0) return false;
            bool busy = false;
            foreach (var job in _writeJobs)
            {
                if (job.Stage >= 2) continue;
                job.Frames++;
                string name = null;
                try { var k = job.NameKey; name = SeasonDataBuilder.Text(_bindings.Get(ref k)?.AsString()); } catch (Exception) { }
                if (job.Stage == 0)
                {
                    TypedValue current = null;
                    try { var k = job.Key; current = _bindings.Get(ref k); } catch (Exception) { }
                    TypedValue focusNow = null;
                    try { var fk = job.FocusKey; focusNow = _bindings.Get(ref fk); } catch (Exception) { }
                    if ((current == null || name == null || focusNow == null) && job.Frames < 120) { busy = true; continue; }
                    job.Before = name ?? "null";
                    // What the game's own focus dropdown sends: "player training focus changed", aimed at the player's
                    // training object, carrying the chosen row.
                    try
                    {
                        var target = current?.Get()?.TryCast<SI.Interop.InteropReference>();
                        if (target == null) { job.After = "대상 없음"; job.Stage = 2; continue; }
                        if (!GameSubsystems.TryGet<EventSubsystem>(out var events) || events == null) { job.After = "이벤트 없음"; job.Stage = 2; continue; }
                        var evt = FM.GamePlugin.EventToPlugin.GetPooled();
                        evt.ID = Compat.Event("EventFmxPlayerTrainingFocusChanged");
                        evt.Target = target;
                        // The dropdown sends the player's whole "AdditionalFocus" object with the chosen row in it.
                        TypedValue focus = null;
                        try { var fk = job.FocusKey; focus = _bindings.Get(ref fk); } catch (Exception) { }
                        if (focus == null) { job.After = "집중 훈련 정보 없음"; job.Stage = 2; continue; }
                        if (!TrainingSpy.SetField(focus, "IndividualTrainingTypeRow", job.Value)) { job.After = "종목 칸 없음"; job.Stage = 2; continue; }
                        evt.DataToSend = focus;
                        events.SendEvent(evt);
                    }
                    catch (Exception e) { job.After = "오류 " + e.Message; job.Stage = 2; continue; }
                    job.Stage = 1; job.Frames = 0; busy = true;
                }
                else if (job.Frames < 30) busy = true;
                else { job.After = name ?? "null"; job.Stage = 2; }
            }
            if (busy) return true;
            FinishTrainingWrites();
            return false;
        }

        private void FinishTrainingWrites()
        {
            var lines = _writeLines ?? new List<string>();
            int ok = 0;
            foreach (var job in _writeJobs)
            {
                bool took = job.After != null && job.After.IndexOf(job.Focus, StringComparison.OrdinalIgnoreCase) >= 0;
                if (took) ok++;
                lines.Add(job.Player + ": " + (took ? "적용됨" : "안 바뀜") + " (" + job.Before + " → " + job.After + ")");
            }
            _writeJobs.Clear();
            Plugin.L.LogInfo("Yagobi training: " + string.Join("; ", lines));
            var sb = new System.Text.StringBuilder("{\"state\":\"sent\",\"ok\":" + ok + ",\"lines\":[");
            for (int i = 0; i < lines.Count; i++) sb.Append(i > 0 ? "," : "").Append('"').Append(lines[i].Replace("\\", "\\\\").Replace("\"", "\\\"")).Append('"');
            TrainingWrite.Done(sb.Append("]}").ToString());
            LiveHub.RequestRefresh(); // read again so the page can show what the game kept
        }

        public void Cancel()
        {
            if (!Busy) return;
            _done = null;
            BeginCleanup(false);
        }

        // Stop inside a large squad member instead of binding a whole scope
        // after the deadline. The cursor is owned by the queue head, so cancel
        // and a fresh read cannot resume an old plan.
        private void OpenScopes()
        {
            int remaining = _dayRead ? 10 : ScopesPerFrame;
            while (remaining > 0 && _open.Count < MaxOpenRequests && !OverFrameBudget && _scopes.TryPeek(out var scope))
            {
                int count = scope.Spec.Values.Count;
                if (scope.NextPath == 0)
                {
                    if (++_scopeCount > MaxScopes) { _scopes.Clear(); return; }
                    if (count > 3) scope.GameRecord.Values.EnsureCapacity(count + 1);
                }
                if (scope.NextPath < count) Bind(scope, scope.Spec.Values[scope.NextPath++], null);
                else if (scope.NextPath - count < scope.Spec.Lists.Count)
                {
                    var list = scope.Spec.Lists[scope.NextPath++ - count];
                    Bind(scope, list.Path, list);
                }
                else
                {
                    remaining--;
                    OpenMetadata(_scopes.Dequeue());
                }
            }
        }

        private void OpenMetadata(Scope scope)
        {
            if (scope.Spec.CompetitionIdPath is string competition && GameBindings.CompetitionIdProperty() is string id)
                Bind(scope, competition + "." + id, null, competition + AwardHistory.CompetitionId);
            if (scope.Spec.ClubArtworkId && GameBindings.ClubIdProperty() is string clubId)
                Bind(scope, SeasonSpec.Club + "." + clubId, null, SeasonSpec.Club + AwardHistory.CompetitionId);
            if (scope.Spec.FixtureFinal && scope.TypeName != null && GameBindings.FixtureFinalProperty(scope.TypeName) is string final)
                Bind(scope, final, null, "IsCupFinal");
            if (scope.Spec.FixtureLineup && scope.TypeName != null)
                _lineupFixtures.Add(scope);
            if (scope.Spec.CompetitionHistoryEntry)
                _competitionEditions.Add(scope);
            if (scope.Spec.PlayerInjuryHistory)
                _injuryPlayers.Add(scope);
            if (scope.Spec.SeasonHonours && scope.TypeName != null && GameBindings.SeasonHonours(scope.TypeName) is { } honours)
                Bind(scope, honours.Path, honours);
            if (scope.TypeName != null && ReadsAwardHistory(scope.Spec, scope.TypeName))
                foreach (var list in GameBindings.Lists(scope.TypeName)) Bind(scope, list.Path, list);
            if (scope.Spec.AwardEntry && scope.TypeName != null)
                foreach (var path in GameBindings.PathsForEntry(scope.TypeName, scope.GameRecord))
                    Bind(scope, path, null);
            string player = scope.Spec.PlayerPath;
            if (scope.Spec.MatchPlayer && scope.TypeName != null)
            {
                foreach (var path in GameBindings.MatchPlayerPaths(scope.TypeName, scope.GameRecord))
                    Bind(scope, path, null);
                player = GameBindings.MatchPlayerPersonPath(scope.TypeName, scope.GameRecord);
            }
            if (player != null && GameBindings.PersonIdProperty() is string playerId)
                Bind(scope, player.Length == 0 ? playerId : player + "." + playerId, null, MatchLineups.PersonId);
            if (scope.Spec.TransferArtwork && GameBindings.ClubIdProperty() is string transferClubId)
            {
                Bind(scope, "BuyingTeam.Club." + transferClubId, null, "BuyingTeam.DatabaseId");
                Bind(scope, "SellingTeam.Club." + transferClubId, null, "SellingTeam.DatabaseId");
            }
            ReturnScope(scope);
        }

        private bool RequestInjuryHistory()
        {
            if (_injuryPlayers.Count == 0) return false;
            if (InjuryHistory.NeedsPlayerHistory(_result))
                foreach (var player in _injuryPlayers)
                    if (InjuryHistory.HasPlayerInjuries(player.GameRecord))
                        QueueScope(player.Root, SeasonSpec.InjuryHistoryFallback, player.GameRecord);
            _injuryPlayers.Clear();
            return _scopes.Count > 0;
        }

        private bool RequestMatchLineups()
        {
            if (_lineupFixtures.Count == 0) return false;
            var club = SeasonDataBuilder.Text(_result.Get(SeasonSpec.Team + ".Name"));
            if (club == null) return false;
            int scheduled = 0;
            for (int i = _lineupFixtures.Count - 1; i >= 0 && scheduled < ScopesPerFrame; i--)
            {
                if (_open.Count >= MaxOpenRequests) break;
                if (OverFrameBudget) return true;
                var scope = _lineupFixtures[i];
                var data = scope.GameRecord;
                if (!bool.TryParse(data.Get("HasResult"), out bool played)) continue;
                if (!played || SeasonDataBuilder.Bool(data.Get("IsLiveMatch")) || SeasonDataBuilder.Bool(data.Get("Competition.IsFriendly")))
                {
                    _lineupFixtures.RemoveAt(i);
                    continue;
                }
                if (data.Get("Competition.IsFriendly") == null) continue;
                var home = SeasonDataBuilder.Text(data.Get("HomeTeam.Name"));
                var away = SeasonDataBuilder.Text(data.Get("AwayTeam.Name"));
                var competition = SeasonDataBuilder.Text(data.Get("Competition.Name"));
                if (home == null || away == null || competition == null) continue;
                _lineupFixtures.RemoveAt(i);
                if (club != home && club != away) continue;
                scheduled++;
                if (_competitionsRead.Count < 10 && _competitionsRead.Add(competition))
                    Bind(scope, SeasonSpec.FixtureCompetitionHistory.Path, SeasonSpec.FixtureCompetitionHistory);
                var spec = GameBindings.MatchLineup(scope.TypeName, club == home, scope.TeamContext != null);
                if (spec.Formation != null) Bind(scope, spec.Formation, null, MatchLineups.Formation);
                foreach (var players in spec.Players) Bind(scope, players.Path, players);
            }
            return scheduled == ScopesPerFrame;
        }

        private bool RequestCompetitionWinners()
        {
            if (_competitionEditions.Count == 0) return false;
            var season = SeasonDataBuilder.Text(_result.Get(SeasonSpec.Division + ".SeasonName"));
            if (season == null) return false;
            int scheduled = 0;
            for (int i = _competitionEditions.Count - 1; i >= 0 && scheduled < ScopesPerFrame && _open.Count < MaxOpenRequests; i--)
            {
                if (OverFrameBudget) return true;
                var scope = _competitionEditions[i];
                var edition = scope.GameRecord.Get("Year");
                if (string.IsNullOrWhiteSpace(edition)) continue;
                _competitionEditions.RemoveAt(i);
                if (!SeasonEnd.MatchesHistoryEdition(season, edition)) continue;
                scheduled++;
                Bind(scope, "FirstPlaced.Name", null);
                Bind(scope, "FirstPlaced.Team.Name", null);
            }
            return scheduled == ScopesPerFrame;
        }

        private void Bind(Scope scope, string path, ListSpec list, string resultPath = null)
        {
            resultPath ??= path;
            if (list == null) scope.GameRecord.Values.TryAdd(resultPath, null);
            if (HiddenValues.IsHiddenPath(path)) return; // defence in depth

            try
            {
                // ExpandItem already copied many literal player values from the
                // same DynamicReference. Rebind dotted paths and empty placeholders.
                if (_matchStart != 0 && list == null && path == resultPath && path.IndexOf('.') < 0 &&
                    scope.Spec.Values.Count > 2 && scope.Spec.Values[0] == "Player.Name" &&
                    scope.Spec.Contexts.ContainsKey("isHomeTeam") && !string.IsNullOrEmpty(scope.GameRecord.Get(path)))
                {
                    _cachedScalars++;
                    return;
                }
                var root = scope.Root;
                var span = Il2CppMemory.AsSpan(path);
                long bind = _matchStart != 0 ? MatchStamp() : 0;
                var key = _bindings.Bind(ref root, ref span, _owner, _callback);
                if (_matchStart != 0)
                {
                    _boundAt = MatchStamp();
                    _bindSum += _boundAt - bind;
                    _maxPending = Math.Max(_maxPending, _open.Count + 1);
                }
                if (!_freeRequests.TryPop(out var request)) request = new Request();
                request.Key = key;
                request.Path = resultPath;
                request.GameRecord = scope.GameRecord;
                request.List = list;
                request.Deadline = _frames + _requestFrames; request.Turn = 0;
                request.TeamContext = scope.TeamContext;
                _open.Enqueue(request);
                _requested++;
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning($"Could not request '{path}': {e.Message}");
            }
        }

        private void AnsweredOne()
        {
            _answered++;
            if (_matchStart == 0) return;
            _lastHit = MatchStamp();
            if (_firstHit == 0) _firstHit = _lastHit;
        }

        private bool Answer(Request r, TypedValue value)
        {
            if (value == null) return false;

            if (r.List != null)
            {
                Il2CppSystem.Object obj = null;
                try { obj = value.Get(); } catch (Exception) { }
                if (obj == null) return false;
                AnsweredOne();
                QueueList(r, obj);
                return true;
            }

            var text = value.AsString();
            if (text == null) return false;
            if (text.IndexOf("List`1[", StringComparison.Ordinal) >= 0 && JoinValues(value) is string joined) text = joined;
            r.GameRecord.Values[r.Path] = text;
            if (text.Length == 0) return false; // may be a placeholder
            Flatten(r.GameRecord, r.Path, value);
            AnsweredOne();
            return true;
        }

        /// <summary>A value that is itself a short list of values (a team's recent results, say): its items as text, comma separated.
        /// Result words become W, D and L so they read the same in every language the game hands them over in.</summary>
        private static string JoinValues(TypedValue value)
        {
            try
            {
                var obj = value.Get();
                if (obj == null) return null;
                var items = Enumerate(obj, 12);
                if (items == null || items.Count == 0) return null;
                var parts = new List<string>();
                foreach (var item in items)
                {
                    if (item == null) continue;
                    string s = null;
                    var wrapped = item.TryCast<TypedValue>();
                    try { s = wrapped != null ? wrapped.AsString() : item.ToString(); } catch (Exception) { }
                    if (string.IsNullOrWhiteSpace(s)) continue;
                    s = s.Trim();
                    string low = s.ToLowerInvariant();
                    if (low == "win" || low == "won" || low == "w" || s == "승" || s == "승리") s = "W";
                    else if (low == "draw" || low == "drawn" || low == "d" || s == "무" || s == "무승부") s = "D";
                    else if (low == "loss" || low == "lost" || low == "lose" || low == "defeat" || low == "l" || s == "패" || s == "패배") s = "L";
                    parts.Add(s);
                }
                return parts.Count > 0 ? string.Join(",", parts) : null;
            }
            catch (Exception) { return null; }
        }

        private void QueueList(Request r, Il2CppSystem.Object obj)
        {
            var records = new List<GameRecord>();
            r.GameRecord.Lists[r.List.Key] = records;
            string typeName = "?";
            try { typeName = obj.GetIl2CppType().FullName; } catch (Exception) { }

            if (!_freeLists.TryPop(out var work)) work = new ListWork();
            var items = work.Items;
            try
            {
                int limit = r.List.MaxItems;
                if (r.List.Item.AwardEntry)
                {
                    limit = Math.Min(limit, MaxAwardEntries - _awardEntries);
                    if (limit == 0) { ReturnList(work); return; }
                }
                int skip = r.List.Skip;
                bool worldKey = r.List.Key != null && r.List.Key.StartsWith("World", StringComparison.Ordinal);
                Enumerate(obj, limit + skip, out int whole, worldKey, items);
                // world-v1: a chunk of a long list (전체 선수 훑기) passes over the items read before and says how long the list is.
                if (worldKey)
                    r.GameRecord.Values["#n:" + r.List.Key] = whole.ToString(System.Globalization.CultureInfo.InvariantCulture);
                if (skip > 0) items.RemoveRange(0, Math.Min(skip, items.Count));
                if (r.List.Item.AwardEntry) _awardEntries += items.Count;
            }
            catch (Exception e)
            {
                ReturnList(work);
                r.GameRecord.ListNotes[r.List.Key] = $"type {typeName}; cannot enumerate: {e.Message}";
                return;
            }
            if (items.Count > records.Capacity) records.Capacity = items.Count;
            r.Expanding = true;
            work.Request = r;
            work.Records = records;
            work.TypeName = typeName;
            _lists.Enqueue(work);
        }

        private void ExpandItem(ListWork work, Il2CppSystem.Object item)
        {
            if (item == null || _privateCount >= MaxScopes) return;
            try
            {
                // Lists hold either references directly or TypedValues wrapping them.
                var payload = item;
                var wrapped = item.TryCast<TypedValue>();
                if (wrapped != null) payload = wrapped.Get();
                if (payload == null) return;
                var itemSpec = work.Request.List.Item;
                // EF-3: Match.Tactic resolves on Match with the real home/away reference beside it.
                // Re-use this read's parked Match, never another live node or an inferred team id.
                Il2CppSystem.Object matchTeam = null;
                if (itemSpec.MatchTeamContext)
                {
                    matchTeam = payload;
                    payload = work.Request.TeamContext;
                    if (payload == null) return;
                    wrapped = null;
                }
                string payloadType = work.ItemType == "-" || itemSpec.AwardHistory || itemSpec.AwardEntry ||
                    itemSpec.FixtureFinal || itemSpec.SeasonHonours || itemSpec.MatchPlayer || itemSpec.FixtureLineup
                    ? payload.GetIl2CppType().FullName : null;
                if (work.ItemType == "-") work.ItemType = payloadType ?? "-";

                // A fresh holder, so removing our node can never release a game-owned value.
                var holder = ReferenceValue(payload);

                // Private container: context values plus the object itself as "src".
                string container = ContainerName(_privateCount++);
                var contexts = itemSpec.Contexts;
                if (payloadType != null && ReadsAwardHistory(itemSpec, payloadType))
                {
                    contexts = new Dictionary<string, object>(contexts);
                    GameBindings.AddHistoryContexts(payloadType, _seasonYear, contexts);
                }
                if (itemSpec.CaptureHuman) _human = payload;
                Il2CppSystem.Object team = matchTeam ?? (itemSpec.FixtureLineup || itemSpec.OwnerTeamContext ? work.Request.TeamContext : null);
                if (team != null)
                {
                    SetContext(container, "team", ReferenceValue(team));
                    if (itemSpec.FixtureLineup) SetContext(container, "InPossession", TypedValue.Create(true));
                    // Our own team is also the human side; a property that wants another kind of reference simply stays empty.
                    if (itemSpec.OwnerTeamContext)
                    {
                        SetContext(container, "human", ReferenceValue(_human ?? team));
                        // The training screen judges as the manager (individual focus, traits, progress report).
                        if (_human != null) SetContext(container, "Judge", ReferenceValue(_human));
                    }
                }
                foreach (var context in contexts)
                {
                    TypedValue contextValue;
                    if (ReferenceEquals(context.Value, Spec.Self))
                    {
                        contextValue = ReferenceValue(payload);
                        if (context.Key == "team") team = payload;
                    }
                    else if (ReferenceEquals(context.Value, Spec.Human)) contextValue = ReferenceValue(_human ?? payload);
                    else if (context.Value is bool flag) contextValue = TypedValue.Create(flag);
                    else contextValue = TypedValue.Create(Convert.ToInt32(context.Value));
                    SetContext(container, context.Key, contextValue);
                }
                var span = Il2CppMemory.AsSpan(container + ".src");
                var key = _bindings.Set(ref span, holder, Bindings.NodeFlags.None, (Bindings.SetFlags)0);

                var record = new GameRecord
                {
                    IsAwardDefinition = itemSpec.AwardEntry && payloadType != null && GameBindings.IsAwardDefinition(payloadType),
                };
                work.Records.Add(record);
                if (itemSpec.OwnerTeamContext) _containerOf[record] = container;
                if (itemSpec.KeepPayload) _payloadOf[record] = wrapped ?? ReferenceValue(payload);
                if (itemSpec.PlayerPath is { Length: 0 } && !itemSpec.MatchPlayer) _people.Add((record, payload));
                if (wrapped != null) record.Values["."] = wrapped.AsString();
                Flatten(record, "", wrapped);
                QueueScope(key, itemSpec, record, payloadType, team);
            }
            catch (Exception e)
            {
                Plugin.L.LogDebug($"Skipped an item from {work.Request.List.Key}: {e.Message}");
            }
        }

        private static TypedValue ReferenceValue(Il2CppSystem.Object payload)
        {
            var value = TypedValue.GetReferenceTypedValue();
            value.SetValue(payload);
            return value;
        }

        private void SetContext(string container, string name, TypedValue value)
        {
            var span = Il2CppMemory.AsSpan(container + "." + name);
            _bindings.Set(ref span, value, Bindings.NodeFlags.None, (Bindings.SetFlags)0);
        }

        private static bool ReadsAwardHistory(Spec spec, string type) =>
            spec.AwardHistory || spec.AwardEntry && GameBindings.IsAwardDefinition(type);

        /// <summary>
        /// Some values are small records (property id -> value) delivered in one piece. Their
        /// fields are copied into the record as "path.FieldName"; hidden values are skipped.
        /// </summary>
        private static void Flatten(GameRecord record, string path, TypedValue value, int depth = 0)
        {
            try
            {
                var dynamic = value?.Get()?.TryCast<DynamicReference>();
                if (dynamic == null) return;
                var dictionary = dynamic.Cast<Il2CppSystem.Collections.Generic.Dictionary<uint, TypedValue>>();
                int count = dictionary.Count;
                if (count == 0 || count > 200) return;
                var keys = new Il2CppInterop.Runtime.InteropTypes.Arrays.Il2CppStructArray<uint>(count);
                dictionary.Keys.CopyTo(keys, 0);
                var identifiers = Bindings.Node.s_propertyIdentifierSet;
                foreach (uint id in keys)
                {
                    string name = identifiers?.GetInfo(id)?.Name ?? ("#" + id);
                    if (HiddenValues.IsHidden(name)) continue;
                    if (!dictionary.TryGetValue(id, out var field) || field == null) continue;
                    string fieldPath = path.Length == 0 ? name : path + "." + name;
                    record.Values[fieldPath] = field.AsString();
                    if (depth < 2) Flatten(record, fieldPath, field, depth + 1); // records inside records
                }
            }
            catch (Exception) { /* not a record, or not readable: keep the plain value */ }
        }

        private static List<Il2CppSystem.Object> Enumerate(Il2CppSystem.Object obj, int max) => Enumerate(obj, max, out _, false);

        /// <param name="whole">The list's whole size when the game says it (an indexed list), else the items seen (at most max).</param>
        private static List<Il2CppSystem.Object> Enumerate(Il2CppSystem.Object obj, int max, out int whole, bool probe, List<Il2CppSystem.Object> result = null)
        {
            result ??= new List<Il2CppSystem.Object>();

            var list = obj.TryCast<Il2CppCollections.IList>();
            var collection = obj.TryCast<Il2CppCollections.ICollection>();
            if (list != null && collection != null)
            {
                whole = collection.Count;
                int count = Math.Min(whole, max);
                if (count > result.Capacity) result.Capacity = count;
                for (int i = 0; i < count; i++) result.Add(list[i]);
                return result;
            }

            var enumerable = obj.TryCast<Il2CppCollections.IEnumerable>();
            if (enumerable == null || obj.TryCast<Il2CppSystem.String>() != null)
            {
                result.Add(obj); // a single object: a list of one
                whole = 1;
                return result;
            }
            var enumerator = enumerable.GetEnumerator();
            while (result.Count < max && enumerator.MoveNext()) result.Add(enumerator.Current);
            // cut at max with more behind it: the size is not known (-1), so a chunked read does not take this as the end
            whole = result.Count >= max && (!probe || enumerator.MoveNext()) ? -1 : result.Count;   // the extra look only for chunked world reads
            return result;
        }

        private void BeginCleanup(bool timedOut)
        {
            if (_cleaningUp) return;
            _cleaningUp = true;
            if (_matchStart != 0) _drainAt = MatchStamp();
            // Some values legitimately never answer (e.g. the competition of an objective that
            // has none), so unanswered values are only worth a warning on a hard timeout.
            if (timedOut)
                Plugin.L.LogWarning($"Game data read timed out ({Progress}); {_open.Count} values unanswered.");
            else
                Plugin.L.LogDebug($"Game data read finished: {Progress}, {_open.Count} without an answer.");

            if (timedOut && _dayRead) _result = null;
            _scopes.Clear();
            while (_lists.TryDequeue(out var list)) { _open.Enqueue(list.Request); ReturnList(list); }
            _lineupFixtures.Clear();
            _competitionEditions.Clear();
            _competitionsRead.Clear();
            _injuryPlayers.Clear();
        }

        private void Unbind(Request request)
        {
            try
            {
                var key = request.Key;
                if (key.IsValid()) _bindings.Unbind(ref key, _callback);
            }
            catch (Exception) { /* node may already be gone */ }
            if (_freeRequests.Count >= 384) return;
            request.Key = default;
            request.Path = null;
            request.GameRecord = null;
            request.List = null;
            request.TeamContext = null;
            request.Expanding = false;
            request.Deadline = 0;
            _freeRequests.Push(request);
        }

        private string ContainerName(int index) => PrivateRoot + "." + index.ToString("X");

        private void RemoveNode(string path)
        {
            try
            {
                var span = Il2CppMemory.AsSpan(path);
                var key = Bindings.MakeKey(ref span);
                _bindings.Remove(ref key);
            }
            catch (Exception) { /* the game may already have unloaded its binding tree */ }
        }

        private void Finish()
        {
            foreach (var k in _writeKeys) { try { var key = k; if (key.IsValid()) _bindings.Unbind(ref key, _callback); } catch (Exception) { } }
            _writeKeys.Clear();
            if (_privateCount > 0) RemoveNode(PrivateRoot);
            var done = _done;
            var result = _result;
            foreach (var (row, person) in _people)
                if (MatchLineups.ReadPersonId(row.Get(MatchLineups.PersonId)) is uint personId) FmLink.Remember(personId, person, _people.Count > 200);
            _people.Clear();
            _bindings = null;
            _owner = null;
            _done = null;
            _callback = null;
            _result = null;
            _cleaningUp = false;
            QuietLook.Report();

            try { done?.Invoke(result); }
            catch (Exception e) { Plugin.L.LogWarning($"Result handler failed: {e}"); }
        }

        /// <summary>The game's UI binding tree, or null when no game is running.</summary>
        public static Bindings TryGetBindings()
        {
            try
            {
                if (GameSubsystems.TryGet<BindingSubsystem>(out var subsystem)) return subsystem;
            }
            catch (Exception) { }
            return null;
        }

        // This private alias keeps its own date node while report roots are
        // released. Only the subscription and a game identity outlive a read.
        private const string DayRoot = MainRoot + "Date";
        private static IntPtr _dayTree, _dayGame;
        private static Bindings.ValueChangedCallback _dayCb;
        private static Bindings.Key _dayKey, _fileKey;

        // Save As does not have to advance CurrentGameDate. Listen under the same private
        // root, with the same lifetime. This hint can only trigger a verified DayPlan read.
        internal static string DayFileName(Bindings bindings)
        {
            try
            {
                var key = _fileKey;
                string name = bindings.Pointer == _dayTree && key.IsValid() ? bindings.Get(ref key)?.AsString() : null;
                return SeasonEnd.CareerName(SeasonDataBuilder.Text(string.IsNullOrWhiteSpace(name) ? Peek(bindings, "GameName") : name));
            }
            catch (Exception) { return null; }
        }
        private static int _dayFail;
        private static long _dayRetry, _dayBoundAt, _dayLogAt;
        private static Il2CppSystem.Object _dayOwner;

        internal static void DropDay(Bindings bindings)
        {
            if (bindings != null && bindings.Pointer == _dayTree)
            {
                try { if (_fileKey.IsValid()) { var k = _fileKey; bindings.Unbind(ref k, _dayCb); } } catch (Exception) { }
                try { if (_dayKey.IsValid()) { var k = _dayKey; bindings.Unbind(ref k, _dayCb); } } catch (Exception) { }
                try
                {
                    var span = Il2CppMemory.AsSpan(DayRoot);
                    var root = Bindings.MakeKey(ref span);
                    if (root.IsValid()) bindings.Remove(ref root);
                }
                catch (Exception) { }
            }
            _dayTree = _dayGame = IntPtr.Zero;
            _dayKey = _fileKey = default;
            _dayOwner = null;
            _dayCb = null;
        }

        public static string KeepDay(Bindings bindings, Il2CppSystem.Object owner)
        {
            if (bindings == null || owner == null) return null;
            long now = Environment.TickCount64;
            if (now < _dayRetry) return null;
            try
            {
                var payload = FindGameNode(bindings)?.Value?.Get();
                if (payload == null) { DropDay(bindings); return null; }
                if (bindings.Pointer != _dayTree || payload.Pointer != _dayGame || !_dayKey.IsValid())
                {
                    DropDay(bindings);
                    _dayTree = bindings.Pointer;
                    _dayGame = payload.Pointer;
                    _dayCb = (Action<Bindings.Key, TypedValue>)((_, _) => { });
                    _dayOwner = new Il2CppSystem.Object();
                    var source = Il2CppMemory.AsSpan(DayRoot + ".src");
                    var root = bindings.Set(ref source, ReferenceValue(payload), Bindings.NodeFlags.None, (Bindings.SetFlags)0);
                    var path = Il2CppMemory.AsSpan("CurrentGameDate");
                    _dayKey = bindings.Bind(ref root, ref path, _dayOwner, _dayCb);
                    try
                    {
                        var file = Il2CppMemory.AsSpan("GameName");
                        _fileKey = bindings.Bind(ref root, ref file, _dayOwner, _dayCb);
                    }
                    catch (Exception) { _fileKey = default; } // the date subscription is independent
                    if (!_dayKey.IsValid()) throw new InvalidOperationException("invalid day key");
                    _dayBoundAt = now;
                    return null;
                }
                var key = _dayKey;
                string date = bindings.Get(ref key)?.AsString();
                if (!string.IsNullOrEmpty(date)) { _dayFail = 0; _dayBoundAt = now; return date; }
                if (now - _dayBoundAt < 1500) return null;
                throw new InvalidOperationException("empty day key");
            }
            catch (Exception e)
            {
                DropDay(bindings);
                _dayFail = Math.Min(_dayFail + 1, 5);
                _dayRetry = now + (100L << (_dayFail - 1));
                if (now >= _dayLogAt)
                {
                    _dayLogAt = now + 60000;
                    Plugin.L.LogInfo("Yagobi [day] subscription retry: " + e.GetType().Name);
                }
                return null;
            }
        }

        /// <summary>
        /// Reads an already-bound path under the game's "game" node.
        /// </summary>
        public static string Peek(Bindings bindings, string name)
        {
            try
            {
                var node = FindGameNode(bindings);
                foreach (var part in name.Split('.'))
                {
                    var child = node?.FirstChild;
                    while (child != null && !string.Equals(child.Name, part, StringComparison.Ordinal))
                        child = child.NextSibling;
                    if (child == null) return null;
                    node = child;
                }
                return node?.Value?.AsString();
            }
            catch (Exception) { }
            return null;
        }

        /// <summary>Finds the permanent node named "game" near the top of the tree.</summary>
        private static Bindings.Node FindGameNode(Bindings bindings)
        {
            var root = bindings.m_root;
            if (root == null) return null;
            for (var top = root.FirstChild; top != null; top = top.NextSibling)
            {
                if (IsGame(top)) return top;
                for (var child = top.FirstChild; child != null; child = child.NextSibling)
                    if (IsGame(child)) return child;
            }
            return null;
        }

        private static bool IsGame(Bindings.Node node) =>
            string.Equals(node.Name, "game", StringComparison.Ordinal) && node.Value != null;
    }
}
