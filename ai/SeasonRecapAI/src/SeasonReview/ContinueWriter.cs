using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using SI.Bindable;
using SI.Core;
using DateTime = System.DateTime;
using Il2CppCollections = Il2CppSystem.Collections;
using Il2CppMemory = Il2CppSystem.MemoryExtensions;

namespace SeasonReview
{
    /// <summary>
    /// v5.19 진행 (FM's Continue from Yagobi). Sends the same UI event FM's own continue button / space bar sends, waits
    /// for the game day to be processed, then reads the new inbox items (title, sender, first lines, deadline) so the
    /// 비서 can summarise them. A run ("경기 날까지" / "경기 전날까지") repeats this until the target day, and stops at once
    /// when FM wants an answer, a match is on, or a new item looks like it needs the manager (ContinueWrite.Judge).
    /// Only FM's own continue event is sent; everything else is read through the game's UI bindings.
    /// </summary>
    internal sealed class ContinueWriter
    {
        private const string Root = "YagobiContinue";
        private const int MaxSteps = 45, ItemMax = 25;

        private enum Stage { Idle, Look, Seed, Send, Wait, Inbox, Playtime }
        private enum Sub { None, Lists, Items }

        private Stage _stage;
        private ContinueWrite.Order _order;
        private Bindings _bindings;
        private Il2CppSystem.Object _owner, _game, _manager, _team;
        private Bindings.ValueChangedCallback _callback;
        private readonly List<Bindings.Key> _gameKeys = new();
        private int _frames, _containers, _steps, _seq, _noProgress;
        private Bindings.Key _processing, _date, _during, _viewing, _taskHas, _taskText, _teamSel, _stopReason, _fixtureDate, _managerKey, _teamKey;
        private DateTime _waitStarted, _fallbackAt;
        // v5.19.2 (jacob: "하루 넘어가는게 느린데 FM 속도야, 우리 쪽이야?"): seconds FM spent processing vs seconds Yagobi spent
        // between FM finishing and the next press (settle, inbox read, message screens), over this run.
        private DateTime _pressAt, _doneAt; private double _fmSec, _ySec; private int _dayN;
        private bool _sawProcessing, _fallbackSent;
        private string _dateBefore, _target;
        private readonly HashSet<string> _seen = new(StringComparer.Ordinal);
        private readonly List<ContinueWrite.Item> _report = new();
        private readonly List<string> _lines = new();

        // Inbox read (its own nodes, removed after each read).
        private Sub _sub;
        private string _inboxRoot;
        private readonly List<Bindings.Key> _inboxKeys = new();
        private Bindings.Key _listA, _listB;
        private sealed class Pending { public Dictionary<string, Bindings.Key> Keys = new(); }
        private readonly List<Pending> _items = new();
        private int _subFrames;
        private bool _seeding;

        public bool Busy => _stage != Stage.Idle;

        /// <summary>hot-v1: the 👀 watch binding (kept between asks) goes, so FM no longer calls into this core.</summary>
        public void DropWatch()
        {
            try { if (_wB != null && _wKey.IsValid()) { var k = _wKey; _wB.Unbind(ref k, _wCb); } } catch (Exception) { }
            _wB = null; _wOwner = _wGame = null; _wCb = null; _wKey = default;
        }

        private static readonly string[] ItemFields =
        {
            "UniqueId", "NewsItemId", "NewsTitleString", "NewsPersonSender.Name", "NewsFirstBubbleSpeechString", "NewsBodyString",
            "ManagerTaskDeadlineDateText", "ManagerTaskTitle", "NewsItemIsImportant", "NewsItemIsPriority", "CanRespond", "NewsHasResponded",
            "NewsItemAgeRoundedString", "NewsItemHasBeenRead", "NewsItemTimeSent", "TagsList", "MediaNewsCategory",
        };

        /// <summary>Once per frame. Never throws.</summary>
        public void Tick()
        {
            try
            {
                if (_stage == Stage.Idle)
                {
                    ContinueWrite.TakeStop(); // nothing to stop
                    if (ContinueWrite.TakeFmAsk())
                    {
                        // FM's own auto-continue timers (FM's settings): a run and FM's timer pressing at once can tangle.
                        var fm = Module();
                        if (fm != null) { try { bool busy = false; try { busy = fm.IsProcessing; } catch (Exception) { } ContinueWrite.SetFmTimers(fm.SoftContinueTimerEnabled, fm.ForcedContinueTimerEnabled, busy, FlowState(fm), WatchDate()); } catch (Exception) { } }
                    }
                    if (!ContinueWrite.HasPending) return;
                    _order = ContinueWrite.Take();
                    if (_order == null) return;
                    Begin();
                    return;
                }
                if (ContinueWrite.TakeStop()) { End("stopped", "멈춤 요청", null); return; }
                _frames++;
                switch (_stage)
                {
                    case Stage.Look: LookStep(); break;
                    case Stage.Seed: if (InboxTick()) { _stage = Stage.Send; _frames = 0; } break;
                    case Stage.Send: SendStep(); break;
                    case Stage.Wait: WaitStep(); if (_stage == Stage.Wait && _frames % 45 == 0) Publish("running", null, null); break;
                    case Stage.Inbox: if (InboxTick()) AfterStep(); break;
                    case Stage.Playtime: PlaytimeTick(); break;
                }
            }
            catch (Exception e) { End("failed", "오류 " + e.Message, null); }
        }

        // ── 👀 watching FM's own continue: today's date straight from the game (the dashboard's data lags a day or
        // two while FM runs on its own). One binding of its own, kept between asks, rebound when a save is loaded.
        private Bindings _wB; private Il2CppSystem.Object _wOwner, _wGame; private Bindings.ValueChangedCallback _wCb; private Bindings.Key _wKey;
        private string WatchDate()
        {
            try
            {
                var b = GameReader.TryGetBindings(); if (b == null) return null;
                Il2CppSystem.Object g = null;
                try { g = GameReader.FindTop(b, "game")?.Value?.Get(); } catch (Exception) { }
                if (g == null) return null;
                if (_wB == null || _wB.Pointer != b.Pointer || _wGame == null || _wGame.Pointer != g.Pointer)
                {
                    try { if (_wB != null && _wKey.IsValid()) { var k = _wKey; _wB.Unbind(ref k, _wCb); } } catch (Exception) { }
                    _wB = b; _wGame = g; _wOwner = new Il2CppSystem.Object(); _wCb = (Action<Bindings.Key, TypedValue>)((_, _) => { });
                    var tv = TypedValue.GetReferenceTypedValue(); tv.SetValue(g);
                    var node = Il2CppMemory.AsSpan(Root + "W.src"); b.Set(ref node, tv, Bindings.NodeFlags.None, (Bindings.SetFlags)0);
                    var src = Il2CppMemory.AsSpan(Root + "W.src"); var root = Bindings.MakeKey(ref src); var rel = Il2CppMemory.AsSpan("CurrentGameDate");
                    _wKey = b.Bind(ref root, ref rel, _wOwner, _wCb);
                    return null; // fills on a later frame
                }
                var key = _wKey; if (!key.IsValid()) return null;
                var txt = _wB.Get(ref key)?.AsString();
                return GameText.TryParseGameDate(txt, out var d) ? d.ToString("yyyy-MM-dd") : null;
            }
            catch (Exception) { return null; }
        }

        private void Begin()
        {
            _lines.Clear(); _report.Clear(); _presses = 0; _mailPresses = 0; _directTries = 0; _dateBefore = null; _steps = 0; _noProgress = 0; _containers = 0; _target = null; _start = null; _tagLogged = 0; _lastMove = DateTime.UtcNow; _ptDone = false; _playtime.Clear(); _msgChecked = false; _pressAt = _doneAt = default; _fmSec = _ySec = 0; _dayN = 0;
            _seq = ContinueWrite.NextSeq();
            _bindings = GameReader.TryGetBindings();
            var node = _bindings == null ? null : GameReader.FindTop(_bindings, "game");
            Il2CppSystem.Object payload = null;
            try { payload = node?.Value?.Get(); } catch (Exception) { }
            if (payload == null) { _bindings = null; Publish("blocked", "세이브를 불러온 뒤에 할 수 있어요", null); _order = null; return; }
            _game = payload;
            _owner = new Il2CppSystem.Object();
            _callback = (Action<Bindings.Key, TypedValue>)((_, _) => { });
            string c = Container(Root + ".g", payload, null, null);
            _processing = GBind(c, "GameProcessing"); _date = GBind(c, "CurrentGameDate");
            _during = GBind(c, "IsDuringMatch"); _viewing = GBind(c, "IsViewingMatch");
            _taskHas = GBind(c, "ImmediateUserRequiredTask.HasTask"); _taskText = GBind(c, "ImmediateUserRequiredTask.ContinueButtonMainString");
            _teamSel = GBind(c, "HasTeamSelectionRequiredTask"); _stopReason = GBind(c, "LatestReasonForStopProcess");
            _fixtureDate = GBind(c, SeasonSpec.Team + ".NextFixture.FixtureDate");
            _managerKey = GBind(c, "GameCurrentManager"); _teamKey = GBind(c, SeasonSpec.Team);
            _stage = Stage.Look; _frames = 0;
            Publish("running", null, null);
        }

        private void LookStep()
        {
            if (_frames < 6) return;
            if (_order.Mode == ContinueWrite.Mode.Press || _order.Mode == ContinueWrite.Mode.Open)
            {
                // In a match (half-time, a stoppage, after a highlight): exactly one press of FM's own continue button,
                // whatever screen FM is on. FM decides what it means there (second half, team talk, back to the match).
                var pm = Module();
                if (pm == null) { End("failed", "FM 진행 버튼을 못 찾았어요", null); return; }
                string ps = FlowState(pm);
                // "FM에서 처리하기": FM's continue button opens what FM waits for (press conference, team meeting, contract
                // talk, team selection...). When FM could simply go on to the next day, nothing is pressed.
                if (_order.Mode == ContinueWrite.Mode.Open && (ps == null || ps == "CanContinue" || ps == "Processing" || ps == "Waiting" || ps == "Saving"))
                { End("pressed", "열 화면이 없어요", ps); return; }
                try { pm.ProcessCurrentContinueFlowState(FM.UI.ContinueGameEvent.GetPooled()); }
                catch (Exception e) { End("failed", "진행 오류 " + e.Message, ps); return; }
                _lines.Add("경기 중 진행 (상태 " + (ps ?? "?") + ")");
                End("pressed", null, ps); return;
            }
            string date = Text(_date);
            _manager = Get(_managerKey)?.Get(); _team = Get(_teamKey)?.Get();
            if (_start == null && GameText.TryParseGameDate(date, out var sd)) _start = sd.ToString("yyyy-MM-dd");
            if ((date == null || _manager == null) && _frames < 150) return;
            if (_order.Mode != ContinueWrite.Mode.Step)
            {
                string fx = Text(_fixtureDate);
                if (GameText.TryParseGameDate(fx, out var fixture))
                {
                    var t = _order.Mode == ContinueWrite.Mode.Eve ? fixture.Date.AddDays(-1) : fixture.Date;
                    _target = t.ToString("yyyy-MM-dd");
                }
                else _lines.Add("다음 경기 날짜를 못 읽음: " + (fx ?? "null"));
            }
            if (Blocked(out string why)) { End("stopped", why, null); return; }
            if (_target != null && TodayReached()) { End("arrived", null, null); return; }
            // The items already in the inbox are not news: remember them first.
            if (_manager != null) { _seeding = true; InboxBegin(); _stage = Stage.Seed; }
            else _stage = Stage.Send;
            _frames = 0;
        }

        /// <summary>True when FM itself will not (or should not) move on: a match on, a required answer, team selection.</summary>
        private bool Blocked(out string why)
        {
            why = null;
            if (LiveMatch.LiveNow || Text(_during) == "True" || Text(_viewing) == "True") { why = "경기 중"; return true; }
            if (Text(_taskHas) == "True") { why = "FM이 답을 기다려요"; return true; }
            if (Text(_teamSel) == "True") { why = "선발 명단 확인"; return true; }
            return false;
        }

        private bool TodayReached()
        {
            if (_target == null) return false;
            if (!GameText.TryParseGameDate(Text(_date), out var today)) return false;
            return string.CompareOrdinal(today.ToString("yyyy-MM-dd"), _target) >= 0;
        }

        // FM's own continue lives in its ContinueManagerModule: the button and the space bar end in
        // ProcessCurrentContinueFlowState, which looks at the module's flow state (a forced screen to show, a message to
        // answer, or "can continue") and does what the button would. Sending the event through the event subsystem did
        // nothing in the real game (2026-12-02 test), so the module is called directly, exactly like its own button.
        private FM.UI.ContinueManagerModule _module;
        private int _presses, _directTries;
        private bool _msgChecked;
        private int _mailPresses;
        private string _pressedState;

        private FM.UI.ContinueManagerModule Module()
        {
            try { if (_module != null && _module.Pointer != IntPtr.Zero) return _module; } catch (Exception) { }
            try { _module = UnityEngine.Object.FindObjectOfType<FM.UI.ContinueManagerModule>(); } catch (Exception e) { _lines.Add("모듈 못 찾음 " + e.Message); _module = null; }
            return _module;
        }

        private string FlowState(FM.UI.ContinueManagerModule m)
        {
            if (m == null) return null;
            try { return m.m_continueState.Value.ToString(); } catch (Exception) { }
            try { return "flags " + m.m_gameStateFlags.ToString(); } catch (Exception) { }
            return null;
        }

        // States where FM itself waits for the manager: the run stops and says why.
        private static string StopFor(string state) => state switch
        {
            "NeedAction" => "FM이 답을 기다려요",
            "NeedHumanManager" or "NeedHumanManagerAndSaving" or "AddingHumanManager" => "FM이 감독 설정을 기다려요",
            "PressConference" => "기자회견",
            "TeamTalk" or "FullTimeTeamTalk" => "팀 토크",
            "TunnelInterview" => "인터뷰",
            "SubmitTeam" or "TeamNews" or "Tactics" => "선발 명단 확인",
            "Match" or "MatchLoading" or "StepOntoThePitch" or "WarmUp" or "SecondHalf" or "ExtraTime" or "Penalties" or "LeaveMatch"
                or "PostMatchReaction" or "FullTimeMatchReport" or "AttendMatch" or "LatestScores" => "경기",
            "Disabled" => "FM이 지금은 진행할 수 없어요",
            "OnHoliday" => "휴가 중",
            _ => null,
        };

        private void SendStep()
        {
            _dateBefore ??= Text(_date);
            var m = Module();
            if (m == null) { End("failed", "FM 진행 버튼을 못 찾았어요", null); return; }
            string state = FlowState(m);
            if (_lines.Count < 14) _lines.Add("상태 " + (state ?? "?"));
            if (state == "Processing" || state == "Waiting" || state == "Saving")
            {
                if (_frames < 600) return; // FM is still busy with the last press
                End("stopped", "FM이 바빠요", state); return;
            }
            string stop = StopFor(state);
            if (stop != null) { End("stopped", stop, state); return; }
            // FM stops on a message it thinks matters (Messages / NextUnreadMessage). Pressing on would open it and move
            // past: read the inbox first and judge it like a new day's mail (a contract talk, a 우려), then press.
            if (_order.Mode != ContinueWrite.Mode.Step && (state == "Messages" || state == "NextUnreadMessage" || state == "Portal") && !_msgChecked)
            {
                _msgChecked = true; _lines.Add("FM이 메시지에서 멈춤 → 먼저 확인");
                InboxBegin(); _stage = Stage.Inbox; _frames = 0; return;
            }
            // Each press on a message screen opens the next unread one, so a full inbox needs more presses than a screen.
            // Counted apart: 16 unread messages after a load or a match used to eat the screen allowance, so the first
            // plain CanContinue press after them stopped the run (real game, 2026-12-03).
            bool mail = state == "Messages" || state == "NextUnreadMessage" || state == "Portal";
            if (mail ? ++_mailPresses > 60 : ++_presses > 10) { End("stopped", "FM이 화면을 계속 보여 줘요", state); return; }
            var nowP = DateTime.UtcNow;
            if (_doneAt != default) { _ySec += (nowP - _doneAt).TotalSeconds; _doneAt = default; }
            _pressAt = nowP;
            try { m.ProcessCurrentContinueFlowState(FM.UI.ContinueGameEvent.GetPooled()); }
            catch (Exception e) { End("failed", "진행 오류 " + e.Message, state); return; }
            _pressedState = state;
            _sawProcessing = false; _fallbackSent = false; _waitStarted = DateTime.UtcNow;
            _stage = Stage.Wait; _frames = 0;
            Publish("running", null, null);
        }

        private void WaitStep()
        {
            bool processing = Text(_processing) == "True";
            try { processing |= Module()?.IsProcessing == true; } catch (Exception) { }
            if (processing) _sawProcessing = true;
            string date = Text(_date);
            bool moved = date != null && _dateBefore != null && date != _dateBefore;
            double secs = (DateTime.UtcNow - _waitStarted).TotalSeconds;
            if (!processing && (moved || (_sawProcessing && secs > 1.0)))
            {
                if (_doneAt == default && _pressAt != default) { _doneAt = DateTime.UtcNow; _fmSec += (_doneAt - _pressAt).TotalSeconds; }
                if (secs < 0.3) return; // let the day settle (the inbox fills right after); was 0.6 s
                if (moved) _dayN++;
                _noProgress = moved ? 0 : _noProgress + 1;
                // Steps are game days moved, not presses (FM's message screens take presses without moving a day).
                if (moved) { _lastMove = DateTime.UtcNow; _msgChecked = false; }
                if (moved) _steps += GameText.TryParseGameDate(_dateBefore, out var d0) && GameText.TryParseGameDate(date, out var d1) && d1 > d0 ? Math.Max(1, (int)(d1 - d0).TotalDays) : 1;
                _dateBefore = null; _presses = 0; _mailPresses = 0; _directTries = 0;
                InboxBegin(); _stage = Stage.Inbox; _frames = 0; return;
            }
            if (!processing && !_sawProcessing && secs > 0.9) // was 1.5 s: FM answers a press within a few frames
            {
                if (_doneAt == default && _pressAt != default) _doneAt = _pressAt; // a screen, not a day: all Yagobi's wait
                // The press showed one of FM's screens (a message, the news) instead of moving on: look again and press
                // on, like a manager pressing the button again. When FM says it can continue but nothing starts, the
                // module's own continue is called once.
                string state = FlowState(Module());
                if (state == "CanContinue" && _pressedState == "CanContinue" && _directTries++ == 0)
                {
                    try { Module()?.ContinueGame(FM.UI.ContinueManagerModule.TimerType.None); _lines.Add("ContinueGame 직접 호출"); } catch (Exception e) { _lines.Add("ContinueGame 실패 " + e.Message); }
                    _waitStarted = DateTime.UtcNow; return;
                }
                if (state == "CanContinue" && _directTries > 0 && secs > 4) { End("stopped", "FM이 진행하지 않아요", state); return; }
                _stage = Stage.Send; _frames = 0; return;
            }
            if (secs > 150) End("stopped", "진행이 너무 오래 걸려요", null);
        }

        private void AfterStep()
        {
            var fresh = _report.Where(i => i.Stop).ToList();
            bool step = _order.Mode == ContinueWrite.Mode.Step;
            if (step) { End("done", null, null); return; }
            if (fresh.Count > 0 && !_order.Quiet) { End("stopped", "확인할 소식", fresh[0].Why); return; } // run-quiet-v1: kept in the report, no stop
            if (Blocked(out string why)) { End("stopped", why, null); return; }
            if (TodayReached()) { End("arrived", null, null); return; }
            if (_noProgress >= 2) { End("stopped", "FM이 진행하지 않아요", null); return; }
            if (_steps >= MaxSteps) { End("stopped", "너무 많이 진행해서 쉬어요", null); return; }
            Publish("running", null, null);
            _stage = Stage.Send; _frames = 0;
        }

        // ── Inbox ──────────────────────────────────────────────────────────

        private void InboxBegin()
        {
            InboxClear();
            _inboxRoot = Root + ".i" + (_containers++).ToString("X");
            _sub = Sub.Lists; _subFrames = 0;
            if (_manager == null) { _sub = Sub.None; return; }
            string c = Container(_inboxRoot + ".m", _manager, _team, _manager);
            _listA = IBind(c, "HumanPortalNewMessages");
            _listB = IBind(c, "HumanPortalUnreadMessages");
        }

        /// <summary>True when the read is finished (new items are in _report, or seeded into _seen).</summary>
        private bool InboxTick()
        {
            _subFrames++;
            if (_sub == Sub.None) { _seeding = false; return true; }
            if (_sub == Sub.Lists)
            {
                var a = Get(_listA)?.Get(); var b = Get(_listB)?.Get();
                if (a == null && b == null && _subFrames < 90) return false;
                if (_subFrames < 8) return false; // both lists have a chance to answer
                var items = new List<Il2CppSystem.Object>();
                var ids = new HashSet<IntPtr>();
                foreach (var list in new[] { a, b })
                {
                    if (list == null) continue;
                    foreach (var o in Enumerate(list, ItemMax))
                    {
                        var p = o; var w = o?.TryCast<TypedValue>(); if (w != null) p = w.Get();
                        if (p == null || !ids.Add(p.Pointer)) continue;
                        items.Add(p);
                    }
                }
                if (!_inboxLogged) { _inboxLogged = true; _lines.Add("받은 편지함 읽기: 새 " + Count(a) + " · 안 읽음 " + Count(b)); }
                _items.Clear();
                int n = 0;
                foreach (var p in items.Take(ItemMax))
                {
                    string c = Container(_inboxRoot + "." + (n++).ToString("X"), p, null, _manager);
                    var pend = new Pending();
                    foreach (var f in ItemFields) pend.Keys[f] = IBind(c, f);
                    _items.Add(pend);
                }
                _sub = Sub.Items; _subFrames = 0;
                return _items.Count == 0 && Finish();
            }
            // Items: wait for titles.
            int answered = _items.Count(i => Text(i.Keys["NewsTitleString"]) != null || Text(i.Keys["UniqueId"]) != null);
            if (answered < _items.Count && _subFrames < 100) return false;
            if (_subFrames < 12) return false;
            foreach (var pend in _items)
            {
                string id = Text(pend.Keys["UniqueId"]) ?? Text(pend.Keys["NewsItemId"]);
                string title = Clean(Text(pend.Keys["NewsTitleString"]));
                string key = id ?? title;
                if (key == null) continue;
                if (!_seen.Add(key) || _seeding) continue;
                // No "already read" skip: FM's own continue opens the message it stopped for (which marks it read)
                // before this read sees it. Old mail is in _seen from the seed, so read-but-new still counts.
                var it = new ContinueWrite.Item
                {
                    Id = id, Title = title, Sender = Clean(Text(pend.Keys["NewsPersonSender.Name"])),
                    Body = Clean(Text(pend.Keys["NewsFirstBubbleSpeechString"]) ?? Text(pend.Keys["NewsBodyString"])),
                    Deadline = Clean(Text(pend.Keys["ManagerTaskDeadlineDateText"])), Task = Clean(Text(pend.Keys["ManagerTaskTitle"])),
                    Date = Clean(Text(_date)) is string d && GameText.TryParseGameDate(d, out var dd) ? dd.ToString("yyyy-MM-dd") : null,
                    Important = Text(pend.Keys["NewsItemIsImportant"]) == "True" || Text(pend.Keys["NewsItemIsPriority"]) == "True",
                    Respond = Text(pend.Keys["CanRespond"]) == "True" && Text(pend.Keys["NewsHasResponded"]) != "True",
                    Time = Clean(Text(pend.Keys["NewsItemTimeSent"])),
                    Tag = Clean(Text(pend.Keys["TagsList"])) ?? Clean(Text(pend.Keys["MediaNewsCategory"])),
                };
                // What FM hands over for the inbox chip is unknown yet: note it for the first few items.
                if (_tagLogged++ < 4) _lines.Add("태그 " + (Text(pend.Keys["TagsList"]) ?? "-") + " / " + (Text(pend.Keys["MediaNewsCategory"]) ?? "-") + " / " + (it.Time ?? "-"));
                ContinueWrite.Judge(it);
                _report.Add(it);
            }
            return Finish();

            bool Finish() { _seeding = false; InboxClear(); _sub = Sub.None; return true; }
        }

        private bool _inboxLogged;
        private string _start;
        private DateTime _lastMove;
        private readonly List<ContinueWrite.Play> _playtime = new();
        private int _tagLogged;

        private static string Count(Il2CppSystem.Object list)
        {
            if (list == null) return "없음";
            try { var c = list.TryCast<Il2CppCollections.ICollection>(); if (c != null) return c.Count.ToString(); } catch (Exception) { }
            return "?";
        }

        private static readonly Regex Tags = new("<[^>]{0,200}>", RegexOptions.Compiled);
        private static string Clean(string s)
        {
            if (s == null) return null;
            s = Tags.Replace(s, " ");
            s = SeasonDataBuilder.Text(s);
            return string.IsNullOrWhiteSpace(s) ? null : s;
        }

        private void InboxClear()
        {
            try { foreach (var k in _inboxKeys) { var key = k; if (key.IsValid()) _bindings.Unbind(ref key, _callback); } } catch (Exception) { }
            _inboxKeys.Clear(); _items.Clear();
            if (_inboxRoot != null) { Remove(_inboxRoot); _inboxRoot = null; }
        }

        private static List<Il2CppSystem.Object> Enumerate(Il2CppSystem.Object obj, int max)
        {
            var result = new List<Il2CppSystem.Object>();
            try
            {
                var list = obj.TryCast<Il2CppCollections.IList>();
                var collection = obj.TryCast<Il2CppCollections.ICollection>();
                if (list != null && collection != null)
                {
                    int count = Math.Min(collection.Count, max);
                    for (int i = 0; i < count; i++) result.Add(list[i]);
                    return result;
                }
                var enumerable = obj.TryCast<Il2CppCollections.IEnumerable>();
                if (enumerable == null || obj.TryCast<Il2CppSystem.String>() != null) { result.Add(obj); return result; }
                var e = enumerable.GetEnumerator();
                while (result.Count < max && e.MoveNext()) result.Add(e.Current);
            }
            catch (Exception) { }
            return result;
        }

        // ── Plumbing ───────────────────────────────────────────────────────

        private void Publish(string state, string reason, string why)
        {
            string fmTask = Text(_taskHas) == "True" ? Clean(Text(_taskText)) : null;
            string date = GameText.TryParseGameDate(Text(_date), out var d) ? d.ToString("yyyy-MM-dd") : null;
            if (date != null) Compat.NoteScreenDate(d);
            string mode = _order == null ? null : ContinueWrite.Name(_order.Mode);
            string r = reason == null ? null : why == null ? reason : reason + " · " + why;
            string phase = null;
            if (state == "running")
            {
                bool busy = Text(_processing) == "True";
                try { busy |= Module()?.IsProcessing == true; } catch (Exception) { }
                phase = _stage == Stage.Inbox || _stage == Stage.Seed ? "inbox" : busy ? "processing" : _stage == Stage.Wait ? "waiting" : "pressing";
            }
            string json = ContinueWrite.Json(state, mode, date, _start, _target, _steps, r, fmTask, Clean(Text(_stopReason)), _report, _lines, _seq,
                phase, _lastMove == default ? 0 : new DateTimeOffset(_lastMove).ToUnixTimeMilliseconds(), _playtime);
            if (_dayN > 0 && json.EndsWith("}", StringComparison.Ordinal))
                json = json.Substring(0, json.Length - 1) + ",\"timing\":{\"days\":" + _dayN + ",\"fm\":" + _fmSec.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture)
                    + ",\"y\":" + _ySec.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture) + "}}";
            ContinueWrite.Publish(json);
        }

        // ── Playing time, the day before / of a match ───────────────────────
        // Like a manager checking the squad before naming the team: who expects minutes and how FM says they feel about
        // their playing time, so nobody's concern turns into a complaint because he was left out again.
        private (string State, string Reason, string Why) _endAfter;
        private bool _ptDone;
        private readonly List<Dictionary<string, Bindings.Key>> _pt = new();
        private Bindings.Key _ptList;
        private int _ptFrames;
        private static readonly string[] PtFields = { "Name", "UniqueId", "PlayingTimeHappinessLevel", "PlayingTimeHappinessLongText", "FullContract.AgreedPlayingTime", "FullContract.AgreedPlayingTime.Name", "ActivePromisesCount" };

        private bool WantPlaytime(string state, string reason)
            => !_ptDone && _order != null && (_order.Mode == ContinueWrite.Mode.MatchDay || _order.Mode == ContinueWrite.Mode.Eve)
               && _bindings != null && _team != null && (state == "arrived" || reason == "선발 명단 확인");

        private void PlaytimeBegin(string state, string reason, string why)
        {
            _endAfter = (state, reason, why); _ptDone = true; _pt.Clear(); _ptFrames = 0;
            InboxClear();
            _inboxRoot = Root + ".pt";
            string c = Container(_inboxRoot + ".t", _team, _team, _manager);
            _ptList = IBind(c, "Players");
            _stage = Stage.Playtime;
        }

        private void PlaytimeTick()
        {
            _ptFrames++;
            if (_pt.Count == 0)
            {
                var obj = Get(_ptList)?.Get();
                if (obj == null && _ptFrames < 90) return;
                if (_ptFrames < 6) return;
                int n = 0;
                foreach (var o in obj == null ? new List<Il2CppSystem.Object>() : Enumerate(obj, 60))
                {
                    var p = o; var w = o?.TryCast<TypedValue>(); if (w != null) p = w.Get();
                    if (p == null) continue;
                    string c = Container(_inboxRoot + ".p" + (n++).ToString("X"), p, _team, _manager);
                    var d = new Dictionary<string, Bindings.Key>();
                    foreach (var f in PtFields) d[f] = IBind(c, f);
                    _pt.Add(d);
                }
                if (_pt.Count == 0) { PlaytimeEnd(); return; }
                _ptFrames = 0; return;
            }
            int answered = _pt.Count(d => Text(d["Name"]) != null);
            if (answered < _pt.Count && _ptFrames < 100) return;
            if (_ptFrames < 12) return;
            _playtime.Clear();
            foreach (var d in _pt)
            {
                string name = Clean(Text(d["Name"])); if (name == null) continue;
                _playtime.Add(new ContinueWrite.Play
                {
                    Name = name, Id = Text(d["UniqueId"]), Level = Text(d["PlayingTimeHappinessLevel"]), Text = Clean(Text(d["PlayingTimeHappinessLongText"])),
                    Agreed = Clean(Text(d["FullContract.AgreedPlayingTime.Name"]) ?? Text(d["FullContract.AgreedPlayingTime"])), Promises = Text(d["ActivePromisesCount"]),
                });
            }
            var lv = _playtime.Take(5).Select(x => x.Name + ":" + (x.Level ?? "-") + "/" + (x.Agreed ?? "-")).ToList();
            _lines.Add("출전 시간 " + _playtime.Count + "명 · " + string.Join(", ", lv));
            PlaytimeEnd();
        }

        private void PlaytimeEnd() { InboxClear(); var e = _endAfter; End(e.State, e.Reason, e.Why); }

        private void End(string state, string reason, string why)
        {
            if (WantPlaytime(state, reason)) { try { PlaytimeBegin(state, reason, why); return; } catch (Exception) { } }
            if (_dayN > 0) _lines.Add("시간: " + _dayN + "일 · FM 처리 " + _fmSec.ToString("0.0") + "초 · 야고비 " + _ySec.ToString("0.0") + "초");
            try { Publish(state, reason, why); } catch (Exception) { }
            try { Plugin.L.LogInfo("Yagobi continue: " + state + " (" + (reason ?? "-") + (why != null ? " · " + why : "") + ") steps " + _steps + ", items " + _report.Count + " | " + string.Join("; ", _lines)); } catch (Exception) { }
            InboxClear();
            try { foreach (var k in _gameKeys) { var key = k; if (key.IsValid()) _bindings.Unbind(ref key, _callback); } } catch (Exception) { }
            _gameKeys.Clear();
            Remove(Root);
            _bindings = null; _owner = null; _callback = null; _game = _manager = _team = null; _order = null; _inboxLogged = false;
            _stage = Stage.Idle;
            if (_steps > 0) LiveHub.RequestRefresh(); // the dashboard reads the new day
        }

        private string Container(string c, Il2CppSystem.Object payload, Il2CppSystem.Object team, Il2CppSystem.Object human)
        {
            if (team != null) SetNode(c + ".team", Ref(team));
            if (human != null) SetNode(c + ".human", Ref(human));
            SetNode(c + ".src", Ref(payload));
            return c;
        }

        private static TypedValue Ref(Il2CppSystem.Object o) { var v = TypedValue.GetReferenceTypedValue(); v.SetValue(o); return v; }

        private void SetNode(string path, TypedValue value)
        {
            var span = Il2CppMemory.AsSpan(path);
            _bindings.Set(ref span, value, Bindings.NodeFlags.None, (Bindings.SetFlags)0);
        }

        private void Remove(string path)
        {
            try { if (_bindings == null) return; var span = Il2CppMemory.AsSpan(path); var key = Bindings.MakeKey(ref span); _bindings.Remove(ref key); } catch (Exception) { }
        }

        private Bindings.Key BindAt(string container, string path)
        {
            var src = Il2CppMemory.AsSpan(container + ".src");
            var root = Bindings.MakeKey(ref src);
            var rel = Il2CppMemory.AsSpan(path);
            return _bindings.Bind(ref root, ref rel, _owner, _callback);
        }
        private Bindings.Key GBind(string c, string path) { var k = BindAt(c, path); _gameKeys.Add(k); return k; }
        private Bindings.Key IBind(string c, string path) { var k = BindAt(c, path); _inboxKeys.Add(k); return k; }

        private TypedValue Get(Bindings.Key key)
        {
            try { return _bindings != null && key.IsValid() ? _bindings.Get(ref key) : null; } catch (Exception) { return null; }
        }

        private string Text(Bindings.Key key)
        {
            try { var s = Get(key)?.AsString(); return string.IsNullOrEmpty(s) ? null : s; } catch (Exception) { return null; }
        }
    }
}
