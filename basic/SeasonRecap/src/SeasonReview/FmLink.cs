using System;
using System.Collections.Generic;
using System.Globalization;
using Il2CppInterop.Runtime;
using SI.Bindable;
using SI.Core;
using Il2CppMemory = Il2CppSystem.MemoryExtensions;

namespace SeasonReview
{
    /// <summary>
    /// fm-link-v1, the game side of FmLinkState. PC probe 12-26 (link-1225/result): FM's own top bar keeps what is on screen under
    /// "gameworldsubtabsandbookmarks" (type 1 player, 2 competition, 3 club, 7 match, 0 menu, then PrimaryTab), and an opened screen comes up in
    /// about 0.25 s. Reading: three values, twice a second, only while a page follows and no match is on. Opening: the event a click
    /// on a name or on a bookmark sends. Nothing is written to the game. Never throws.
    /// </summary>
    internal sealed class FmLink
    {
        private const string Top = "gameworldsubtabsandbookmarks", Root = "YagobiLink";
        private const int Player = 1, Comp = 2, Club = 3, Match = 7;

        private Il2CppSystem.Object _owner;
        private Bindings.ValueChangedCallback _callback;
        private Bindings _boxIn; // the tree our private node and keys belong to
        private int _box;
        private string _boxPath;
        private readonly List<Bindings.Key> _keys = new();

        private long _pollAt;
        private int _type, _hash, _tab = -1; // what the last look saw (_tab: FM's main tab on a menu screen, -1 on a player, club …)
        private Il2CppSystem.Object _shown;  // the object whose name is being read
        private int _nameFrames;

        private FmLinkState.Ask _ask;        // a player being checked before he is opened
        private Il2CppSystem.Object _target;
        private int _askFrames;

        // ---- players the page can open: the ones the last reads met ----
        // Held by id. An id is asked again of the game before it is used, so one of an older save is never opened.
        private static readonly Dictionary<uint, Il2CppSystem.Object> Book = new();
        private const int BookMax = 3000;
        /// <summary>many = one of a long list (the walk through whole leagues): it never pushes our own players out of a full book.</summary>
        internal static void Remember(uint id, Il2CppSystem.Object person, bool many = false)
        {
            if (Book.Count >= BookMax && !Book.ContainsKey(id)) { if (many) return; Book.Clear(); }
            Book[id] = person;
        }
        /// <summary>fm-face-v3: the kept object of a player, or null. It must be asked who it is before use, like everywhere here.</summary>
        internal static Il2CppSystem.Object Person(uint id) => Book.TryGetValue(id, out var person) ? person : null;

        public void Tick(bool busy)
        {
            try
            {
                if (_ask == null)
                {
                    var ask = FmLinkState.Take();
                    if (ask != null) Begin(ask, busy);
                }
                else { Check(); return; }

                if (LiveMatch.LiveNow || busy || !FmLinkState.Wanted) { if (_shown != null || _type != 0 || _tab >= 0) Forget(); return; }
                if (_shown != null) { Names(); return; }
                long now = Environment.TickCount64;
                if (now < _pollAt) return;
                _pollAt = now + 500;
                Look();
            }
            catch (Exception e)
            {
                _pollAt = Environment.TickCount64 + 30000;
                if (_ask != null) { FmLinkState.Done(_ask, "error"); _ask = null; _target = null; }
                try { Forget(); } catch (Exception) { }
                try { Plugin.L.LogWarning("Yagobi FM link: " + e.GetType().Name + " " + e.Message); } catch (Exception) { }
            }
        }

        private void Forget() { Release(); _shown = null; _type = _hash = 0; _tab = -1; FmLinkState.Hide(); }

        // ---- FM → Yagobi ----

        private void Look()
        {
            var b = GameReader.TryGetBindings();
            var top = b == null ? null : GameReader.FindTop(b, Top);
            int type = 0; Bindings.Node type0 = null, player = null, club = null, fixture = null, comp = null, tab0 = null;
            for (var c = top?.FirstChild; c != null; c = c.NextSibling)
                switch (c.Name)
                {
                    case "CurrentViewedEntityType": type0 = c; break;
                    case "CurrentViewedPlayer": player = c; break;
                    case "CurrentViewedClub": club = c; break;
                    case "CurrentViewedFixture": fixture = c; break;
                    case "CurrentViewedComp": comp = c; break;
                    case "PrimaryTab": tab0 = c; break;
                }
            if (type0 != null) int.TryParse(type0.Value?.AsString(), NumberStyles.Integer, CultureInfo.InvariantCulture, out type);
            var node = type == Player ? player : type == Club ? club : type == Match ? fixture : type == Comp ? comp : null;
            var o = node?.Value?.Get()?.TryCast<SI.Interop.InteropReference>();
            if (o == null)
            {
                // side-v1: a menu screen. FM keeps the number of its main tab (0 포털, 2 전술, 3 영입, 4 훈련), one more value of the same node.
                int tab = -1;
                if (type != 0 || tab0 == null || !int.TryParse(tab0.Value?.AsString(), NumberStyles.Integer, CultureInfo.InvariantCulture, out tab)) tab = -1;
                if (_type == 0 && tab == _tab) return;
                Forget();
                if (tab >= 0) { _tab = tab; FmLinkState.ShowTab(tab); }
                return;
            }
            int hash = o.GetHashCode();
            if (type == _type && hash == _hash) return;
            _type = type; _hash = hash; _tab = -1;
            Hold(b, o, type == Match ? new[] { "HomeTeam.Name", "AwayTeam.Name", "FixtureDate" } : type == Player ? new[] { "Name", MatchLineups.PersonId, "UniqueId" } : new[] { "Name", "UniqueId" });
            _shown = o; _nameFrames = 0;
        }

        private void Names()
        {
            var b = GameReader.TryGetBindings();
            if (b == null || b.Pointer != _boxIn?.Pointer) { Forget(); return; }
            string name = Text(b, 0), second = Text(b, 1);
            string third = _keys.Count > 2 ? Text(b, 2) : null;
            bool ready = _type == Match ? name != null && second != null && third != null : name != null && (second != null || third != null);
            if (!ready && ++_nameFrames < 90) return;
            if (_type == Match)
            {
                string date = GameText.TryParseGameDate(third, out var d) ? d.ToString("yyyy-MM-dd") : null;
                if (name != null && second != null) FmLinkState.Show("m", null, name, date, second); else FmLinkState.Hide();
            }
            else
            {
                uint? id = MatchLineups.ReadPersonId(second) ?? MatchLineups.ReadPersonId(third);
                if (name == null) FmLinkState.Hide();
                else
                {
                    FmLinkState.Show(_type == Player ? "p" : _type == Comp ? "l" : "c", id, name);
                    if (_type == Player && id is uint n) Remember(n, _shown);
                }
            }
            Release(); _shown = null;
        }

        // ---- Yagobi → FM ----

        private void Begin(FmLinkState.Ask ask, bool busy)
        {
            if (LiveMatch.LiveNow) { FmLinkState.Done(ask, "match"); return; }
            if (busy) { FmLinkState.Done(ask, "busy"); return; }
            if (ask.Kind == "screen") { FmLinkState.Done(ask, OpenScreen(ask.Screen)); return; }
            var b = GameReader.TryGetBindings();
            if (b == null || !Book.TryGetValue(ask.Id, out var person) || person == null) { FmLinkState.Done(ask, "player"); return; }
            Hold(b, person, new[] { MatchLineups.PersonId, "UniqueId" });
            _shown = null; _ask = ask; _target = person; _askFrames = 0;
        }

        /// <summary>The kept object must still say it is this player (another save may be open by now).</summary>
        private void Check()
        {
            var b = GameReader.TryGetBindings();
            uint? id = null;
            if (b != null && b.Pointer == _boxIn?.Pointer) id = MatchLineups.ReadPersonId(Text(b, 0)) ?? MatchLineups.ReadPersonId(Text(b, 1));
            if (id == null && b != null && ++_askFrames < 60) return;
            var ask = _ask; var person = _target;
            _ask = null; _target = null; Release();
            _type = _hash = 0; _tab = -1; // look at the screen again
            if (id != ask.Id) { Book.Remove(ask.Id); FmLinkState.Done(ask, "player"); return; }
            var evt = EmbeddedDataClickedEvent.GetPooled();
            evt.Record = EmbeddedDataClickedEvent.PackValueInRecordForEvent(Ref(person));
            FmLinkState.Done(ask, Send(evt));
        }

        private static string OpenScreen(string screen)
        {
            if (screen == FmLinkState.Tactics)
            {
                foreach (var o in UnityEngine.Resources.FindObjectsOfTypeAll(Il2CppType.Of<PanelID>()))
                {
                    var id = o.TryCast<PanelID>();
                    if (id == null || id.name != FmLinkState.TacticsPanel) continue;
                    var tab = FM.UI.OpenPrimaryTabEvent.GetPooled();
                    tab.MainTabPanelID = id;
                    return Send(tab);
                }
                return "screen";
            }
            string want = FmLinkState.Bookmark(screen);
            foreach (var o in UnityEngine.Resources.FindObjectsOfTypeAll(Il2CppType.Of<GameWorldTabsAndBookmarksModule>()))
            {
                var marks = o.TryCast<GameWorldTabsAndBookmarksModule>()?.m_possibleBookmarks?.Bookmarks;
                for (int i = 0; marks != null && i < marks.Count; i++)
                {
                    var info = marks[i];
                    if (info == null || info.name != want) continue;
                    var evt = FM.UI.OpenBookmarkEvent.GetPooled();
                    // The two references are Unity.Addressables types, which this project does not build against.
                    typeof(FM.UI.OpenBookmarkEvent).GetProperty("BookmarkPanelID").SetValue(evt, typeof(BookmarkInfo).GetProperty("PanelIDRef").GetValue(info));
                    typeof(FM.UI.OpenBookmarkEvent).GetProperty("MainTabPanelID").SetValue(evt, typeof(BookmarkInfo).GetProperty("MainPanelIDRef").GetValue(info));
                    return Send(evt);
                }
            }
            return "screen";
        }

        private static string Send(EventBase evt)
        {
            if (!GameSubsystems.TryGet<EventSubsystem>(out var events) || events == null) return "error";
            events.SendEvent(evt);
            return null;
        }

        // ---- a private node that asks the game about one object ----

        private void Hold(Bindings b, Il2CppSystem.Object o, string[] fields)
        {
            Release();
            _owner ??= new Il2CppSystem.Object();
            _callback ??= (Action<Bindings.Key, TypedValue>)((_, _) => { });
            _boxIn = b; _boxPath = Root + ".n" + (_box++).ToString("X");
            var span = Il2CppMemory.AsSpan(_boxPath + ".src");
            b.Set(ref span, Ref(o), Bindings.NodeFlags.None, (Bindings.SetFlags)0);
            foreach (string f in fields)
            {
                var src = Il2CppMemory.AsSpan(_boxPath + ".src"); var root = Bindings.MakeKey(ref src); var rel = Il2CppMemory.AsSpan(f);
                _keys.Add(b.Bind(ref root, ref rel, _owner, _callback));
            }
        }

        private void Release()
        {
            if (_boxPath == null) return;
            var b = GameReader.TryGetBindings();
            if (b != null && b.Pointer == _boxIn?.Pointer)
            {
                foreach (var k in _keys) { var key = k; try { if (key.IsValid()) b.Unbind(ref key, _callback); } catch (Exception) { } }
                try { var span = Il2CppMemory.AsSpan(_boxPath); var key = Bindings.MakeKey(ref span); b.Remove(ref key); } catch (Exception) { }
            }
            _keys.Clear(); _boxPath = null; _boxIn = null;
        }

        private static TypedValue Ref(Il2CppSystem.Object o) { var v = TypedValue.GetReferenceTypedValue(); v.SetValue(o); return v; }

        private string Text(Bindings b, int i)
        {
            try { var k = _keys[i]; var s = k.IsValid() ? b.Get(ref k)?.AsString() : null; return string.IsNullOrEmpty(s) ? null : SeasonDataBuilder.Text(s); }
            catch (Exception) { return null; }
        }
    }
}
