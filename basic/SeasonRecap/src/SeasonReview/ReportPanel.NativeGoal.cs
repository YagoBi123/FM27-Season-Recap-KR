using System;
using System.Globalization;
using SI.Bindable;
using SI.Core;
using UnityEngine;
using UnityEngine.UIElements;
using QuickMemory = Il2CppSystem.MemoryExtensions;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // fm-popup-v1 (GPT GoalFast v1, adapted 12-16): read FM's own lower-third goal popup (scorer/assist) every 100 ms on the main thread.
        //   Claude change: NO second 'peek' card (jacob: one scorer card). The checked name feeds the normal card as a source
        //   (NativeScorerNow) and the GOAL band text. Only our own previews cross the web bridge. This code is called on the same main-thread Tick as the two overlays.
        // Never sets _scorerWaitWho, changes score, publishes an incident, or increments statistics.
        private bool _ngEnabled, _ngFailed, _ngRunning, _ngHome, _ngLogged;
        private string _ngDate, _ngA, _ngB, _ngName, _ngHelper, _ngMinute;
        private long _ngNext, _ngFindAt, _ngPlayerId;
        private int _ngAttempts, _ngSerial, _ngRefused;
        private FM.Match.FMMatchUIComponent _ngUi;
        private readonly NativeGoalWindow _ngWindow = new();
        private readonly NativePerson _ngFirst = new("YagobiQuickScorerV1");
        private readonly NativePerson _ngSecond = new("YagobiQuickAssistV1");
        private bool NativeGoalEnabled => _ngEnabled && !_ngFailed;

        // Bind child paths only on a live, eligible goal. The two roots belong exclusively
        // to this read, never to a game node. No game events, writes to FM data, or background calls.
        private sealed class NativePerson
        {
            private readonly string _path;
            private Bindings _tree;
            private Bindings.Key _idKey, _nameKey;
            // Fable c34 FIX-1: our own owner + ONE no-op callback for the plugin's life (FM may keep the pointer if Unbind fails).
            private static Il2CppSystem.Object s_owner;
            private static Bindings.ValueChangedCallback s_cb;
            private static bool s_removeLogged;
            private bool _rootSet;
            private IntPtr _player;
            internal long Id;
            internal string Name;
            internal NativePerson(string path) { _path = path; }

            internal void Close()
            {
                var tree = _tree;
                _tree = null;
                if (tree != null)
                {
                    try { if (_nameKey.IsValid()) tree.Unbind(ref _nameKey, s_cb); } catch (Exception) { }
                    try { if (_idKey.IsValid()) tree.Unbind(ref _idKey, s_cb); } catch (Exception) { }
                    if (_rootSet)
                    {
                        try { var s = QuickMemory.AsSpan(_path); var k = Bindings.MakeKey(ref s); tree.Remove(ref k); }
                        catch (Exception ex)
                        {
                            if (!s_removeLogged) { s_removeLogged = true; try { Plugin.L.LogWarning("[native-goal] root remove failed " + ex.GetType().Name); } catch (Exception) { } }
                        }
                    }
                }
                _nameKey = _idKey = default; _rootSet = false;
                _player = IntPtr.Zero; Name = null; Id = 0;
            }

            internal void Read(FM.UI.MatchPlayerReference p, FM.Match.FMMatchUIComponent owner, Bindings b)
            {
                if (p == null || p.Pointer == IntPtr.Zero) { Close(); return; }
                if (_tree == null || _tree.Pointer != b.Pointer || _player != p.Pointer)
                {
                    Close();
                    _tree = b;
                    _player = p.Pointer;
                    s_owner ??= new Il2CppSystem.Object();
                    s_cb ??= (Action<Bindings.Key, TypedValue>)((_, _) => { });
                    var holder = TypedValue.GetReferenceTypedValue();
                    holder.SetValue(p);
                    var path = QuickMemory.AsSpan(_path);
                    var root = b.Set(ref path, holder, Bindings.NodeFlags.None, (Bindings.SetFlags)0);
                    _rootSet = true;
                    if (!root.IsValid()) throw new InvalidOperationException("native goal root");
                    var id = QuickMemory.AsSpan("Person.UniqueId");
                    _idKey = b.Bind(ref root, ref id, s_owner, s_cb);
                    var nm = QuickMemory.AsSpan("Person.Name");
                    _nameKey = b.Bind(ref root, ref nm, s_owner, s_cb);
                    if (!_idKey.IsValid() || !_nameKey.IsValid()) throw new InvalidOperationException("native goal path");
                    return; // allow the binding tree to deliver its first answer
                }
                if (Id > 0 && Name != null) return;
                var raw = SeasonDataBuilder.Text(b.Get(ref _idKey)?.AsString());
                if (!long.TryParse(raw, NumberStyles.Integer, CultureInfo.InvariantCulture, out var n) || n <= 0) return;
                var name = SeasonDataBuilder.Text(b.Get(ref _nameKey)?.AsString());
                if (string.IsNullOrWhiteSpace(name) || name.Length > 100) return;
                Id = n; Name = name;
            }
        }

        private void StopNativeGoal()
        {
            ShowFmGoalLine();   // fm-line-v1: whatever stops the reader (tactics screen, switch, match over, error) gives FM's line back
            if (!_ngRunning && !_ngShown) return;
            try { DropNativeResult(); } catch (Exception) { }
            _ngRunning = false; _ngUi = null; _ngWindow.Clear();
            _ngSerial = _ngRefused = _ngAttempts = 0; _ngNext = _ngFindAt = 0;
            _ngDate = _ngA = _ngB = null;
            _ngReplayAt = 0; _ngDiagOur = -1; _ngDiagRise = _ngDiagOpenMs = 0; _ngDiagDone = true;
        }

        private void RefuseNativeGoal()
        {
            _ngRefused = _ngSerial;
            if (!_ngWindow.ScoredAgainst) InFmPushStore.SetNativeGoal(null);
            DropNativeResult();
        }

        private void DropNativeResult()
        {
            if (_ngReading && !_ngLogged)
            {
                try { Plugin.L.LogInfo($"[native-goal] fallback serial={_ngSerial} id={_ngFirst.Id > 0} name={_ngFirst.Name != null}"); }
                catch (Exception) { }
            }
            _ngFirst.Close(); _ngSecond.Close(); _ngReading = false;
            _ngName = _ngHelper = _ngMinute = null; _ngOwnGoal = false;
            HideNativePeek();
        }

        // ng-why-v1 (PC m5 12-17: no '[native-goal]' line at all in a whole match, card waited 4.1 s): say once per change why the
        //   pop-up reader is idle. Constant strings only, at most 16 lines per fixture.
        private string _ngWhy, _ngWatchKey; private object _ngDoneRef; private int _ngWhyN;
        private void NgSkip(string why)
        {
            if (ReferenceEquals(why, _ngWhy) || _ngWhyN >= 16) return;
            _ngWhy = why; _ngWhyN++;
            try { Plugin.L.LogInfo("[native-goal] idle: " + why); } catch (Exception) { }
        }

        private void TickNativeGoal()
        {
            if (!NativeGoalEnabled || _open || _scorerPreviewMode ||
                ((!_igOn || _igBroken) && (!_scorerOn || _scorerBroken)))
            {
                NgSkip(!NativeGoalEnabled ? (_ngFailed ? "failed" : "switch off") : _open ? "panel open" : _scorerPreviewMode ? "scorer preview" : "goal+scorer off");
                StopNativeGoal(); return;
            }
            try { NativeGoalFrame(); }
            catch (Exception ex)
            {
                _ngFailed = true;
                StopNativeGoal();
                try { Plugin.L.LogWarning("[native-goal] fallback " + ex.GetType().Name); } catch (Exception) { }
            }
        }

        private void NativeGoalFrame()
        {
            var m = LiveMatch.MatchNow;
            // ng-done-v1 (jacob 12-19 23:22 KST LEY 28′: no fast card all match; last line 'idle: match done' at kick-off and the reader
            //   never re-armed): a live match whose period is a running one (not empty, not full time) is played now, whatever an
            //   older result flag on the detail says. Only an empty or full-time period keeps the reader off on 'done'.
            string per0 = m?.period ?? "";
            bool over = m != null && m.done && (per0.Length == 0 || IsFullTimePeriod(per0));
            if (m != null && m.done && !over && !ReferenceEquals(_ngDoneRef, m))   // Fable S-1: key by the detail object, no per-frame string
            {
                _ngDoneRef = m;
                try { Plugin.L.LogInfo("[native-goal] done flag ignored: period=" + per0 + " " + m.home + " v " + m.away); } catch (Exception) { }
            }
            if (m == null || string.IsNullOrEmpty(m.date) || string.IsNullOrEmpty(m.home) ||
                string.IsNullOrEmpty(m.away) || over)
            { NgSkip(m == null ? "no match" : over ? "match done" : "match names empty"); StopNativeGoal(); return; }
            // replay-read-v1 (PC kc35 m5 22′ + live-0331 38′: goals that land while FM's MatchIsInReplay is True were missed because
            //   this reader paused). FM still shows its goal popup then, so we keep reading; a replayed OLD popup cannot pair, since
            //   pairing needs a single released score rise within −6..+3 s (6 s life) and FM's record still wins at the pick.
            if (!_ngRunning || m.date != _ngDate || m.home != _ngA || m.away != _ngB || m.mineHome != _ngHome)
            {
                StopNativeGoal();
                _ngRunning = true; _ngDate = m.date; _ngA = m.home; _ngB = m.away; _ngHome = m.mineHome;
                // ng-why-v2 (PC m8: at FullTime Stop/restart ran every frame → 472 watch+idle pairs in 3 s): reset and log once per FIXTURE,
                //   never per restart of the reader.
                string wk = m.date + "|" + m.home + "|" + m.away;
                if (wk != _ngWatchKey)
                {
                    _ngWatchKey = wk; _ngWhyN = 0; _ngWhy = null;
                    try { Plugin.L.LogInfo("[native-goal] watch " + m.home + " v " + m.away + " period=" + (m.period ?? "")); } catch (Exception) { }
                }
            }
            if (_ngShown && (_scorerShowing || (!_scorerPendingGoal && _scorerBind == null) || !_scorerOn ||
                _scorerBroken || _scorerObject == null || _scorerHolder == null)) HideNativePeek();
            // Rollback/transition: clear the provisional surface even before the next 100 ms sample.
            if ((_ngShown) && (Whole(m.hs) != (_ngHome ? _ngWindow.Our : _ngWindow.Their) ||
                Whole(m.@as) != (_ngHome ? _ngWindow.Their : _ngWindow.Our)))
            { HideNativePeek(); }
            long ms = System.Environment.TickCount64;
            if (ms < _ngNext) return;
            _ngNext = ms + 100;
            var per = m.period ?? "";
            if (IsHalfTimePeriod(per) || IsFullTimePeriod(per) || per.Contains("승부") ||
                per.IndexOf("shoot", StringComparison.OrdinalIgnoreCase) >= 0 ||
                per.IndexOf("penalt", StringComparison.OrdinalIgnoreCase) >= 0)
            { NgSkip("break or shootout"); StopNativeGoal(); return; }
            if (_ngUi == null)
            {
                if (_ngSerial != 0 || _ngWindow.Our >= 0) { NgSkip("stale window before find"); StopNativeGoal(); return; }
                if (ms < _ngFindAt || _ngAttempts >= 3) { if (_ngAttempts >= 3) NgSkip("find gave up"); return; }
                _ngFindAt = ms + 5000; _ngAttempts++;
                long fs = System.Diagnostics.Stopwatch.GetTimestamp();
                _ngUi = UnityEngine.Object.FindObjectOfType<FM.Match.FMMatchUIComponent>();
                try { Plugin.L.LogInfo(FormattableString.Invariant($"[native-goal] find #{_ngAttempts} {(_ngUi != null ? "hit" : "miss")} {(System.Diagnostics.Stopwatch.GetTimestamp() - fs) * 1000.0 / System.Diagnostics.Stopwatch.Frequency:0.0} ms")); } catch (Exception) { }
                if (_ngUi == null)
                {
                    if (_ngAttempts == 3) Plugin.L.LogInfo("[native-goal] no match UI after three attempts, using normal resolver");
                    return;
                }
            }
            var state = _ngUi.m_matchUIState;
            if (state == null || _igSpoilHome != m.home || _igSpoilAway != m.away || _igSpoilH < 0 || _igSpoilA < 0)
            { NgSkip(state == null ? "no ui state" : _igSpoilH < 0 || _igSpoilA < 0 ? "no released score" : "spoiler gate other fixture"); DropNativeResult(); _ngWindow.Clear(); _ngSerial = _ngRefused = 0; return; }
            // Reuse the ordinary spoiler gate. Never start or advance its clock here.
            int h = _igSpoilH, a = _igSpoilA;
            bool anyVis = state.m_lowerThirdVisible?.Value == true;
            int ltype = anyVis ? (state.m_lowerThirdType?.Value ?? -1) : -1;
            bool visible = anyVis && ltype == 2;
            // ng-nopair-v1 (PC kc35 m13 18′: live goal, no native line at all): once per our released rise with no
            //   preview/why after 6 s, say what FM's lower third did around it.
            int ourNow = _ngHome ? h : a;
            if (_ngDiagOur >= 0 && ourNow == _ngDiagOur + 1) { _ngDiagRise = ms; _ngDiagDone = false; }
            _ngDiagOur = ourNow;
            if (anyVis && !_ngDiagWasVis) { _ngDiagOpenMs = ms; _ngDiagOpenType = ltype; }
            if (!anyVis && _ngDiagWasVis) _ngDiagCloseMs = ms;
            _ngDiagWasVis = anyVis;
            bool slot = _ngWindow.Sample(ms, _ngHome ? h : a, _ngHome ? a : h, visible, _goalTheirs);
            if (_ngDiagRise > 0 && !_ngDiagDone && ms - _ngDiagRise > 6000)
            {
                _ngDiagDone = true;
                if (_ngDiagSaid < _ngDiagRise)
                    try { Plugin.L.LogInfo(FormattableString.Invariant($"[native-goal] no pair: our {ourNow} serial {_ngWindow.Serial} last lower-third open {(_ngDiagOpenMs > 0 ? _ngDiagOpenMs - _ngDiagRise : 0)} ms vs rise (closed {(_ngDiagCloseMs > 0 ? _ngDiagCloseMs - _ngDiagRise : 0)} ms), type {_ngDiagOpenType}, visible now {anyVis}, block {_ngWindow.BlockNext}, live {m.hs}-{m.@as} spoil {h}-{a}")); } catch (Exception) { }
            }
            if (_ngSerial != _ngWindow.Serial)
            {
                DropNativeResult(); _ngSerial = _ngWindow.Serial; _ngRefused = 0; _ngLogged = false;
            }
            if (!slot || (_ngWindow.ScoredAgainst && !_goalTheirs) || _ngSerial == 0 || _ngRefused == _ngSerial || h != Whole(m.hs) || a != Whole(m.@as))
            {
                if (_ngFirst.Id != 0 || _ngShown || _ngReading) DropNativeResult();
                _ngReading = false;
                return;
            }
            bool scoringHome = _ngHome != _ngWindow.ScoredAgainst;
            int ordinal = scoringHome ? h : a;
            var official = LiveMatch.LastGoalNow(scoringHome);
            if (official is { } confirmed && confirmed.Count >= ordinal)
            {
                // Let the original resolver take over, never race a cancellation or reassignment.
                if (confirmed.Count != ordinal || confirmed.OwnGoal || (_ngName != null &&
                    !string.IsNullOrEmpty(confirmed.Scorer) && !SameScorer(_ngName, confirmed.Scorer)))
                { RefuseNativeGoal(); return; }
                if (_ngName == null) { RefuseNativeGoal(); return; }
                // Keep the preview during the ordinary card bind but let the incident correct its assist.
                if (!string.IsNullOrWhiteSpace(confirmed.Assist) && _ngHelper != null &&
                    !SameScorer(confirmed.Assist, _ngHelper)) { RefuseNativeGoal(); return; }
            }
            var b = GameReader.TryGetBindings();
            if (b == null) { DropNativeResult(); return; }
            _ngReading = true;
            _ngFirst.Read(state.m_lowerThirdPlayer1?.Value, _ngUi, b);
            _ngSecond.Read(state.m_lowerThirdPlayer2?.Value, _ngUi, b);
            var t = state.m_lowerThirdEventTime?.Value;
            _ngRawMin = t;
            int minute = FirstMinuteNumber(CardMinute(t, per)), clock = FirstMinuteNumber(CardMinute(m.time, per));
            // ng-min-v1 (PC kc35 m4 58′: FM's popup time was empty → minute -1 refused a right name). The popup is already paired
            //   with a released score rise within seconds, so an empty popup time falls back to the live clock.
            if (minute <= 0 && string.IsNullOrWhiteSpace(t)) minute = clock;
            if (_ngName != null && ((_ngMinute != null && !string.IsNullOrWhiteSpace(t) && _ngMinute != t) || _ngPlayerId != _ngFirst.Id))
            { RefuseNativeGoal(); return; }
            _ngAskOwn = true;
            string name = CheckNativePerson(_ngFirst, m, minute, clock, h, a);
            bool ogNow = _ngLastOwn;
            _ngAskOwn = false;
            if (name != null && _ngName != null && ogNow != _ngOwnGoal) name = null;
            if (name == null || (_ngName != null && _ngName != name))
            {
                if (_ngName != null) { RefuseNativeGoal(); }
                return;
            }
            _ngName = name; _ngOwnGoal = ogNow; if (!string.IsNullOrWhiteSpace(t)) _ngMinute = t; _ngPlayerId = _ngFirst.Id;
            // ng-web-v1 (PC 12-17 m2: card showed the name at 0.3 s but its numbers only at 4.7 s, when the web's own incident read caught up):
            //   hand the checked popup scorer to the page, which builds the full card from it at once.
            if (!_ngWindow.ScoredAgainst)
                InFmPushStore.SetNativeGoal(m.date + "|" + m.home + "|" + m.away + "|" + ordinal + "|" + (ogNow ? "1" : "0") + "|" + name);
            _ngHelper = ogNow || _ngSecond.Id == _ngFirst.Id ? null : CheckNativePerson(_ngSecond, m, minute, clock, h, a);
            if (_ngHelper == name) _ngHelper = null;
            if (_ngHelper != null && official is { } latest && latest.Count == ordinal &&
                (string.IsNullOrWhiteSpace(latest.Assist) || !SameScorer(latest.Assist, _ngHelper))) _ngHelper = null;
            if (_ngWindow.ScoredAgainst) _ngLogged = true;
            bool band = _igMode == IgMode.Band && _igHasIncident && _igRawName == name;
            bool peek = false;
            if (!_ngLogged && _ngName != null)
            {
                _ngLogged = true;
                long assigned = System.Environment.TickCount64; _ngDiagSaid = assigned;
                Plugin.L.LogInfo($"[native-goal] preview goal={ordinal} side={(scoringHome ? "h" : "a")} og={_ngOwnGoal} who={_ngName} id={_ngPlayerId} t={_ngRawMin ?? "-"} banner_ms={assigned - _ngWindow.Edge} released_ms={assigned - _ngWindow.Rise} band={band} card={peek}");
            }
        }

        private bool _ngReading;
        private long _ngDiagRise, _ngDiagOpenMs; private long _ngDiagSaid, _ngDiagCloseMs; private int _ngDiagOur = -1, _ngDiagOpenType = -1; private bool _ngDiagDone, _ngDiagWasVis;
        // ng-og-v1 (PC kc35 m11 Osho OG): popup scorer uniquely on THEIR side = own goal for us.
        private bool _ngOwnGoal, _ngAskOwn, _ngLastOwn;
        private long _ngReplayAt; private int _ngWhySerial; private string _ngRawMin;
        private string CheckNativePerson(NativePerson p, LiveMatch.Detail m, int minute, int clock, int h, int a)
        {
            _ngLastOwn = false;
            if (p.Id <= 0 || !ScorerNamed(p.Name)) return null;
            bool scoringHome = _ngHome != _ngWindow.ScoredAgainst;
            var us = scoringHome ? m.hMen : m.aMen;
            var them = scoringHome ? m.aMen : m.hMen;
            if (us == null || them == null || them.Count == 0 || us.Count == 0) return null;
            int hits = 0, others = 0;
            bool active = false;
            string name = null;
            foreach (var row in us)
            {
                if (row == null || !string.Equals(row.name, p.Name, StringComparison.OrdinalIgnoreCase)) continue;
                hits++; name = row.name;
                active = !row.red && row.gone != true && !(row.off > 0);
            }
            foreach (var row in them)
                if (row != null && string.Equals(row.name, p.Name, StringComparison.OrdinalIgnoreCase)) others++;
            var otherBench = scoringHome ? m.aBench : m.hBench;
            if (otherBench != null)
                foreach (var row in otherBench)
                    if (row != null && string.Equals(row.name, p.Name, StringComparison.OrdinalIgnoreCase)) others++;
            bool sameMatch = m.home == _ngA && m.away == _ngB && m.date == _ngDate && m.mineHome == _ngHome;
            bool scoreOk = h == _igSpoilH && a == _igSpoilA && Whole(m.hs) == h && Whole(m.@as) == a;
            bool ok = NativeGoalWindow.Eligible(p.Id, hits, others, minute, clock, active,
                _ngRefused == _ngSerial, sameMatch, scoreOk);
            // ng-og-v1: scorer only on their side (one row, none of ours) = own goal; same time/score checks.
            // ng-og-v2 (PC 6.0.43rc m12 SOU 2-1 BIR 90+2′: our away goal Roberts read as own goal; the banner still named their earlier
            //   scorer with an empty time, and ng-min-v1 lets an empty time pass as the clock): the own-goal shortcut needs the banner's own time.
            if (!ok && _ngAskOwn && hits == 0 && others == 1 && !string.IsNullOrWhiteSpace(_ngRawMin) && NativeGoalWindow.Eligible(p.Id, 1, 0, minute, clock, true,
                _ngRefused == _ngSerial, sameMatch, scoreOk))
            {
                foreach (var row in them)
                    if (row != null && string.Equals(row.name, p.Name, StringComparison.OrdinalIgnoreCase)) { name = row.name; ok = _ngLastOwn = true; }
            }
            // ng-why-v1 (PC kc35 m2: popup read 'Max Bird' but never accepted): once per goal, say which check said no.
            if (!ok && _ngWhySerial != _ngSerial)
            {
                _ngWhySerial = _ngSerial; _ngDiagSaid = System.Environment.TickCount64;
                try { Plugin.L.LogInfo(FormattableString.Invariant($"[native-goal] why no: name '{p.Name}' ours {hits} theirs {others} active {active} min {minute} (raw '{_ngRawMin}') clock {clock} (raw '{m.time}') refused {_ngRefused == _ngSerial} match {sameMatch} score {scoreOk} (spoil {_igSpoilH}-{_igSpoilA} live {m.hs}-{m.@as})")); } catch (Exception) { }
            }
            return ok ? name : null;
        }

        // Temporary labels only. The normal incident, FJ feed and timer keep their existing priority.
        private bool _ngShown;
        private Label _ngLine1, _ngLine2, _ngLine3;
        private VisualElement _ngPeek;
        private Image _ngPortrait;

        // Validate the scoring side as well as both released totals (also at a tie).
        private string NativeScorerNow(int ordinal, int hs, int @as, bool theirs = false)
        {
            if (!NativeGoalEnabled || _ngName == null || _ngRefused == _ngSerial ||
                _ngWindow.ScoredAgainst != theirs || (theirs && !_goalTheirs)) return null;
            int h = _igSpoilH, a = _igSpoilA;
            var m = LiveMatch.MatchNow;
            if (m == null || m.date != _ngDate || m.home != _ngA || m.away != _ngB || m.mineHome != _ngHome ||
                h != hs || a != @as || (_ngHome != theirs ? h : a) != ordinal || _ngWindow.Our != (_ngHome ? h : a) ||
                _ngWindow.Their != (_ngHome ? a : h)) return null;
            return _ngName;
        }

        private bool NativeOwnGoalNow(int ours, int hs, int @as) => _ngOwnGoal && NativeScorerNow(ours, hs, @as) != null;

        // Only ResolveGoalVerdict may publish the popup. No saved label can
        // overwrite the next official correction when the FM popup closes.
        private void HideNativePeek()
        {
            if (!_ngShown) return;
            _ngShown = false;
            if (_ngPeek != null) _ngPeek.style.display = DisplayStyle.None;
            if (_ngPortrait != null) _ngPortrait.image = null;
        }

        private void ForgetNativeGoalView()
        {
            _ngShown = false; _ngPeek = null; _ngPortrait = null;
            _ngLine1 = _ngLine2 = _ngLine3 = null;
        }
    }
}
