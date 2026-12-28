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
    /// v5.19 받은 편지함 in Yagobi: reads FM's inbox (messages, sender, time, full text, whether FM wants an answer and
    /// the answer buttons FM shows) through the game's UI bindings, the same values FM's own inbox screen shows.
    /// Read only: nothing is sent to the game, and reading here does not mark anything read in FM.
    /// </summary>
    internal sealed class InboxReader
    {
        private const string Root = "YagobiInbox";
        private const int ListMax = 80, ActItems = 10, ActMax = 8;

        private enum Stage { Idle, Look, Lists, BindItems, Items, Acts, Drain }
        private readonly List<Il2CppSystem.Object> _objects = new(ListMax);
        private readonly HashSet<string> _seen = new();
        private readonly List<(string Name, List<Il2CppSystem.Object> L)> _candidates = new();
        private int _cursor;
        private long _sliceStart;
        private bool Room => GameReader.FrameRoom && System.Diagnostics.Stopwatch.GetTimestamp() - _sliceStart <
            System.Diagnostics.Stopwatch.Frequency / 500;

        private Stage _stage;
        private Bindings _bindings;
        private Il2CppSystem.Object _owner, _manager, _team;
        private Bindings.ValueChangedCallback _callback;
        private readonly List<Bindings.Key> _keys = new();
        private Bindings.Key _date, _managerKey, _teamKey;
        private readonly List<(string Name, Bindings.Key Key)> _lists = new();
        private sealed class Pending { public Dictionary<string, Bindings.Key> Keys = new(Fields.Length); public InboxRead.Item Item; public Il2CppSystem.Object Obj; public Bindings.Key ActList; public List<Dictionary<string, Bindings.Key>> Acts = new(); }
        private readonly List<Pending> _items = new();
        private readonly List<Pending> _actionItems = new();
        internal bool HoldAutomatic;
        private readonly List<Il2CppSystem.Object> _taskObjects = new();     // FM's own 업무 tab
        private readonly List<Bindings.Key> _taskKeys = new();
        private bool _tasks;
        private readonly List<string> _lines = new();
        private int _frames, _n;
        private string _source, _openId;

        public bool Busy => _stage != Stage.Idle;

        private static readonly string[] Fields =
        {
            "UniqueId", "NewsItemId", "NewsTitleString", "NewsPersonSender.Name", "NewsPersonSenderTeam.Name", "NewsFirstBubbleSpeechString",
            "NewsBodyString", "ManagerTaskDeadlineDateText", "ManagerTaskTitle", "NewsItemIsImportant", "NewsItemIsPriority", "CanRespond",
            "NewsHasResponded", "NewsItemHasBeenRead", "NewsItemTimeSent", "NewsItemAgeRoundedString", "TagsList", "MediaNewsCategory", "LatestResponseString",
        };
        private static readonly string[] ActFields = { "ActionTitle", "ActionSubTitle", "Recommended", "IsDisabled" };

        /// <summary>Once per frame, when nothing else writes. Never throws.</summary>
        public void Tick()
        {
            try
            {
                _sliceStart = System.Diagnostics.Stopwatch.GetTimestamp();
                if (!GameReader.FrameRoom) return;
                if (_stage == Stage.Idle)
                {
                    _openId = InboxRead.TakeOpen();
                    if (_openId == null && !InboxRead.Take(!HoldAutomatic)) return;
                    Begin(); return;
                }
                _frames++;
                switch (_stage)
                {
                    case Stage.Look: Look(); break;
                    case Stage.Lists: Lists(); break;
                    case Stage.BindItems: BindItems(); break;
                    case Stage.Items: Items(); break;
                    case Stage.Drain: Drain(); break;
                    case Stage.Acts: Acts(); break;
                }
            }
            catch (Exception e) { End("failed: " + e.Message); }
        }

        private void Begin()
        {
            _objects.Clear(); _seen.Clear(); _candidates.Clear(); _cursor = 0;
            _lines.Clear(); _items.Clear(); _actionItems.Clear(); _lists.Clear(); _n = 0; _source = null; _taskObjects.Clear(); _taskKeys.Clear(); _tasks = false;
            _bindings = GameReader.TryGetBindings();
            var node = _bindings == null ? null : GameReader.FindTop(_bindings, "game");
            Il2CppSystem.Object payload = null;
            try { payload = node?.Value?.Get(); } catch (Exception) { }
            if (payload == null) { _bindings = null; InboxRead.Publish(InboxRead.Json("blocked", null, null, null, null)); return; }
            _owner = new Il2CppSystem.Object();
            _callback = (Action<Bindings.Key, TypedValue>)((_, _) => { });
            string c = Container(Root + ".g", payload, null, null);
            _date = Bind(c, "CurrentGameDate");
            _managerKey = Bind(c, "GameCurrentManager"); _teamKey = Bind(c, SeasonSpec.Team);
            _stage = Stage.Look; _frames = 0;
        }

        private void Look()
        {
            _manager = Get(_managerKey)?.Get(); _team = Get(_teamKey)?.Get();
            if (_manager == null) { if (_frames > 150) End("no manager"); return; }
            // FM's inbox lists, fullest first. Which one answers on this build is logged.
            // The full list's context values are not known yet (2026-12-03: Number=80 and tab 0 gave nothing), so a few
            // candidates are read and the fullest wins; the log line names each one's count.
            int k = 0;
            foreach (int num in new[] { 0, 1, 20 })
            {
                string m = Container(Root + ".m" + (k++), _manager, _team, _manager);
                SetNode(m + ".Number", TypedValue.Create(num));
                _lists.Add(("more" + num, Bind(m, "HumanPortalMoreMessages")));
            }
            foreach (int tab in new[] { 0, 1, 2 })
            {
                string f = Container(Root + ".m" + (k++), _manager, _team, _manager);
                SetNode(f + ".PortalMessagesTab", TypedValue.Create(tab));
                SetNode(f + ".StringType", TypedValue.Create(""));
                _lists.Add(("filtered" + tab, Bind(f, "HumanPortalFilteredMessages")));
            }
            string an = Container(Root + ".m" + (k++), _manager, _team, _manager);
            _lists.Add(("allnews", Bind(an, "AllNews")));
            string u = Container(Root + ".m" + (k++), _manager, _team, _manager);
            _lists.Add(("new", Bind(u, "HumanPortalNewMessages")));
            _lists.Add(("unread", Bind(u, "HumanPortalUnreadMessages")));
            _stage = Stage.Lists; _frames = 0;
        }

        private void Lists()
        {
            if (_frames < 10) return;
            if (_candidates.Count == 0 && _frames < 120 && !_lists.Any(l => Get(l.Key)?.Get() != null)) return;
            while (_candidates.Count < _lists.Count)
            {
                if (!Room) return;
                var candidate = _lists[_candidates.Count];
                var obj = Get(candidate.Key)?.Get();
                _candidates.Add((candidate.Name, obj == null ? new List<Il2CppSystem.Object>() : Enumerate(obj, ListMax)));
            }
            var lists = _candidates;
            var ids = new HashSet<IntPtr>();
            _lines.Add(string.Join(" ", lists.Select(l => l.Name + "=" + l.L.Count)));
            // The fullest whole-inbox list wins; new + unread together only when none of them answers.
            var full = lists.Where(l => l.Name != "new" && l.Name != "unread" && l.L.Count > 0).OrderByDescending(l => l.L.Count).FirstOrDefault();
            var use = full.L != null ? new[] { full } : lists.Where(l => l.Name == "new" || l.Name == "unread").ToArray();
            _source = full.L != null ? full.Name : "new+unread";
            foreach (var (name, list) in use)
                foreach (var o in list)
                {
                    var p = o; var w = o?.TryCast<TypedValue>(); if (w != null) p = w.Get();
                    if (p != null && ids.Add(p.Pointer) && _objects.Count < ListMax) _objects.Add(p);
                }
            // Tab 2 is FM's 업무 (seen 2026-12-26: 업무 (1) on the screen, filtered2=1 here, filtered0 = the whole inbox).
            var work = lists.FirstOrDefault(l => l.Name == "filtered2").L; var whole = lists.FirstOrDefault(l => l.Name == "filtered0").L;
            _tasks = _openId == null && work != null && whole != null && whole.Count > 0 && work.Count < whole.Count;
            if (_tasks) foreach (var o in work) { var p = o; var w = o?.TryCast<TypedValue>(); if (w != null) p = w.Get(); if (p != null && _taskObjects.Count < 20) _taskObjects.Add(p); }
            _candidates.Clear();
            _stage = Stage.BindItems;
            _cursor = 0;
        }

        private void BindItems()
        {
            int cap = 6;
            while (_cursor < _objects.Count && cap-- > 0 && Room)
            {
                var p = _objects[_cursor++];
                string c = Container(Root + ".i" + (_n++).ToString("X"), p, null, _manager);
                var pend = new Pending { Obj = p };
                foreach (var fl in Fields) pend.Keys[fl] = Bind(c, fl);
                _items.Add(pend);
                pend.Item = new InboxRead.Item { Id = c };
            }
            if (_cursor < _objects.Count) return;
            foreach (var p in _taskObjects) _taskKeys.Add(Bind(Container(Root + ".i" + (_n++).ToString("X"), p, null, _manager), "UniqueId"));
            _taskObjects.Clear();
            _objects.Clear();
            _cursor = 0;
            _stage = Stage.Items; _frames = 0;
            if (_items.Count == 0) Finish();
        }

        private void Items()
        {
            // The first eleven frames never consume the result. Do not marshal 80 titles per frame.
            if (_frames < 12) return;
            int cap = 6;
            while (_cursor < _items.Count && cap-- > 0 && Room)
            {
                var pend = _items[_cursor];
                if (_frames < 120 && T(pend, "NewsTitleString") == null && T(pend, "UniqueId") == null) return;
                var c = pend.Item.Id;
                var it = pend.Item;
                it.Id = T(pend, "UniqueId") ?? T(pend, "NewsItemId") ?? c;
                if (!_seen.Add(it.Id)) { _items.RemoveAt(_cursor); continue; }
                _cursor++; // new and unread hold the same message
                it.Title = Clean(T(pend, "NewsTitleString")); it.Sender = Clean(T(pend, "NewsPersonSender.Name"));
                it.SenderTeam = Clean(T(pend, "NewsPersonSenderTeam.Name"));
                it.Body = CleanBody(T(pend, "NewsBodyString")) ?? Clean(T(pend, "NewsFirstBubbleSpeechString"));
                it.Deadline = Clean(T(pend, "ManagerTaskDeadlineDateText")); it.Task = Clean(T(pend, "ManagerTaskTitle"));
                it.Time = Clean(T(pend, "NewsItemTimeSent")); it.Age = Clean(T(pend, "NewsItemAgeRoundedString"));
                it.Tag = Clean(T(pend, "TagsList")) ?? Clean(T(pend, "MediaNewsCategory"));
                it.Response = Clean(T(pend, "LatestResponseString"));
                it.Read = T(pend, "NewsItemHasBeenRead") == "True";
                it.Important = T(pend, "NewsItemIsImportant") == "True" || T(pend, "NewsItemIsPriority") == "True";
                it.Respond = T(pend, "CanRespond") == "True"; it.Responded = T(pend, "NewsHasResponded") == "True";
                if (it.Respond && !it.Responded && _actionItems.Count < ActItems)
                {
                    pend.ActList = Bind(c, "SpeakTo.Actions.ActionsForButtonsList");
                    if (pend.ActList.IsValid()) _actionItems.Add(pend);
                }
            }
            if (_cursor < _items.Count) return;
            _cursor = 0;
            if (_openId != null) { Open(); return; }
            if (_tasks)
            {
                var ids = new HashSet<string>(_taskKeys.Select(Text).Where(t => t != null));
                if (ids.Count < _taskKeys.Count) _tasks = false;     // not read whole: nothing is claimed
                else foreach (var p in _items) p.Item.Must = ids.Contains(p.Item.Id);
            }
            if (_items.Count > 0) _lines.Add("tag " + (T(_items[0], "TagsList") ?? "-") + " / " + (T(_items[0], "MediaNewsCategory") ?? "-"));
            _stage = Stage.Acts; _frames = 0;
        }

        private void Acts()
        {
            var want = _actionItems;
            if (want.Count == 0) { Finish(); return; }
            if (_frames < 10) return;
            if (_cursor < want.Count)
            {
                while (_cursor < want.Count && Room)
                {
                    var p = want[_cursor++];
                    var obj = Get(p.ActList)?.Get();
                    var list = obj == null ? new List<Il2CppSystem.Object>() : Enumerate(obj, ActMax);
                    int k = 0;
                    foreach (var o in list)
                    {
                        var a = o; var w = o?.TryCast<TypedValue>(); if (w != null) a = w.Get();
                        if (a == null) continue;
                        string c = Container(Root + ".a" + (_n++).ToString("X"), a, null, _manager);
                        var d = new Dictionary<string, Bindings.Key>(ActFields.Length);
                        foreach (var f in ActFields) d[f] = Bind(c, f);
                        p.Acts.Add(d); k++;
                    }
                }
                if (_cursor < want.Count) return;
                _frames = 10;
                _lines.Add("acts " + string.Join(",", want.Select(p => p.Acts.Count)));
                return;
            }
            if (_frames < 24) return;
            while (_cursor < want.Count * 2)
            {
                if (!Room) return;
                var p = want[_cursor++ - want.Count];
                foreach (var d in p.Acts)
                {
                    string t = Clean(Text(d["ActionTitle"]));
                    if (t == null) continue;
                    p.Item.Acts.Add(new InboxRead.Act { Title = t, Sub = Clean(Text(d["ActionSubTitle"])), Recommended = Text(d["Recommended"]) == "True", Disabled = Text(d["IsDisabled"]) == "True" });
                }
            }
            Finish();
        }

        /// <summary>Opens one message in FM's inbox: the module FM's own message list calls when a message is clicked.</summary>
        private void Open()
        {
            string id = _openId;
            var hit = _items.FirstOrDefault(p => p.Item.Id == id);
            if (hit == null) { InboxRead.OpenDone(id, false, "FM 받은 편지함에서 이 메시지를 못 찾았어요"); End("open: not found " + id); return; }
            try
            {
                var news = hit.Obj?.TryCast<FM.UI.NewsItemReference>();
                if (news == null) { InboxRead.OpenDone(id, false, "메시지 형식이 달라요"); End("open: not a NewsItemReference"); return; }
                FM.UI.NewsActionHandlerModule module = null;
                foreach (var o in UnityEngine.Resources.FindObjectsOfTypeAll(Il2CppInterop.Runtime.Il2CppType.Of<FM.UI.NewsActionHandlerModule>()))
                { module = o.TryCast<FM.UI.NewsActionHandlerModule>(); if (module != null) break; }
                if (module == null) { InboxRead.OpenDone(id, false, "FM 메시지 화면을 못 찾았어요"); End("open: no NewsActionHandlerModule"); return; }
                module.OpenPortalMessagesTool(news, 0);
                _lines.Add("open " + id + " · " + (hit.Item.Title ?? "?"));
                InboxRead.OpenDone(id, true, null);
                End(null);
            }
            catch (Exception e) { InboxRead.OpenDone(id, false, e.Message); End("open: " + e.Message); }
        }

        private string T(Pending p, string f) => p.Keys.TryGetValue(f, out var k) && k.IsValid() ? Text(k) : null;

        private void Finish()
        {
            string date = GameText.TryParseGameDate(Text(_date), out var d) ? d.ToString("yyyy-MM-dd") : null;
            if (date != null) Compat.NoteScreenDate(d);
            InboxRead.Publish(InboxRead.Json("ok", date, _source, _items.Select(i => i.Item).ToList(), _lines, _tasks));
            End(null);
        }

        private void End(string why)
        {
            if (why != null) { try { InboxRead.Publish(InboxRead.Json("failed", null, why, null, _lines)); } catch (Exception) { } }
            try { Plugin.L.LogInfo("Yagobi inbox: " + (why ?? "ok") + " · " + _items.Count + " | " + string.Join("; ", _lines)); } catch (Exception) { }
            _stage = Stage.Drain;
            _objects.Clear(); _seen.Clear(); _candidates.Clear();
            _items.Clear(); _actionItems.Clear(); _lists.Clear(); _taskObjects.Clear(); _taskKeys.Clear();
        }

        private void Drain()
        {
            int cap = 96;
            while (_keys.Count > 0 && cap-- > 0 && Room)
            {
                int index = _keys.Count - 1;
                var key = _keys[index];
                _keys.RemoveAt(index);
                try { if (key.IsValid()) _bindings.Unbind(ref key, _callback); } catch (Exception) { }
            }
            if (_keys.Count != 0 || !Room) return;
            Remove(Root);
            _bindings = null; _owner = null; _callback = null; _manager = _team = null;
            _stage = Stage.Idle;
        }

        // ── Plumbing (same as ContinueWriter) ──────────────────────────────

        private static readonly Regex Tags = new("<[^>]{0,200}>", RegexOptions.Compiled);
        private static string Clean(string s)
        {
            if (s == null) return null;
            s = Tags.Replace(s, " ");
            s = SeasonDataBuilder.Text(s);
            return string.IsNullOrWhiteSpace(s) ? null : s;
        }

        /// <summary>Keeps paragraph breaks of a message body.</summary>
        private static string CleanBody(string s)
        {
            if (s == null) return null;
            s = Regex.Replace(s, "<br\\s*/?>|</p>", "\n", RegexOptions.IgnoreCase);
            var parts = s.Split('\n').Select(Clean).Where(x => x != null);
            var r = string.Join("\n", parts);
            return r.Length == 0 ? null : r;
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
                    if (count > 0) result.Capacity = count;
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

        private Bindings.Key Bind(string container, string path)
        {
            var src = Il2CppMemory.AsSpan(container + ".src");
            var root = Bindings.MakeKey(ref src);
            var rel = Il2CppMemory.AsSpan(path);
            var k = _bindings.Bind(ref root, ref rel, _owner, _callback);
            _keys.Add(k);
            return k;
        }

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
