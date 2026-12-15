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
        //   (NativeScorerNow) and the GOAL band text. Own-team preview only. This code is called on the same main-thread Tick as the two overlays.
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
            if (!_ngRunning && !_ngShown && !_ngBand) return;
            try { DropNativeResult(); } catch (Exception) { }
            _ngRunning = false; _ngUi = null; _ngWindow.Clear();
            _ngSerial = _ngRefused = _ngAttempts = 0; _ngNext = _ngFindAt = 0;
            _ngDate = _ngA = _ngB = null;
            _ngReplayAt = 0;
        }

        private void DropNativeResult()
        {
            if (_ngReading && !_ngLogged)
            {
                try { Plugin.L.LogInfo($"[native-goal] fallback serial={_ngSerial} id={_ngFirst.Id > 0} name={_ngFirst.Name != null}"); }
                catch (Exception) { }
            }
            _ngFirst.Close(); _ngSecond.Close(); _ngReading = false;
            _ngName = _ngHelper = _ngMinute = null;
            HideNativePeek();
            RestoreNativeBand();
        }

        private void TickNativeGoal()
        {
            if (!NativeGoalEnabled || _open || _scorerPreviewMode ||
                ((!_igOn || _igBroken) && (!_scorerOn || _scorerBroken)))
            { StopNativeGoal(); return; }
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
            if (m == null || string.IsNullOrEmpty(m.date) || string.IsNullOrEmpty(m.home) ||
                string.IsNullOrEmpty(m.away) || m.done)
            { StopNativeGoal(); return; }
            // replay-pause-v1 (Fable c34 R-5; live-0331 38′ had FM's MatchIsInReplay True): a replay PAUSES this reader (state kept,
            //   pairing clock shifted by the replay length) instead of resetting it, so a popup after the replay can still pair.
            bool inReplay = !string.IsNullOrEmpty(m.replay) && !string.Equals(m.replay, "False", StringComparison.OrdinalIgnoreCase) && m.replay != "0";
            if (inReplay)
            {
                if (_ngReplayAt == 0) _ngReplayAt = System.Environment.TickCount64;
                return;
            }
            if (_ngReplayAt != 0)
            {
                long d = System.Environment.TickCount64 - _ngReplayAt; _ngReplayAt = 0;
                if (d > 0 && d < 120000) { if (_ngWindow.Rise >= 0) _ngWindow.Rise += d; if (_ngWindow.Edge >= 0) _ngWindow.Edge += d; }
            }
            if (!_ngRunning || m.date != _ngDate || m.home != _ngA || m.away != _ngB || m.mineHome != _ngHome)
            {
                StopNativeGoal();
                _ngRunning = true; _ngDate = m.date; _ngA = m.home; _ngB = m.away; _ngHome = m.mineHome;
            }
            if (_ngShown && (_scorerShowing || (!_scorerPendingGoal && _scorerBind == null) || !_scorerOn ||
                _scorerBroken || _scorerObject == null || _scorerHolder == null)) HideNativePeek();
            // Rollback/transition: clear the provisional surface even before the next 100 ms sample.
            if ((_ngShown || _ngBand) && (Whole(m.hs) != (_ngHome ? _ngWindow.Our : _ngWindow.Their) ||
                Whole(m.@as) != (_ngHome ? _ngWindow.Their : _ngWindow.Our)))
            { HideNativePeek(); RestoreNativeBand(); }
            long ms = System.Environment.TickCount64;
            if (ms < _ngNext) return;
            _ngNext = ms + 100;
            var per = m.period ?? "";
            if (IsHalfTimePeriod(per) || IsFullTimePeriod(per) || per.Contains("승부") ||
                per.IndexOf("shoot", StringComparison.OrdinalIgnoreCase) >= 0 ||
                per.IndexOf("penalt", StringComparison.OrdinalIgnoreCase) >= 0)
            { StopNativeGoal(); return; }
            if (_ngUi == null)
            {
                if (_ngSerial != 0 || _ngWindow.Our >= 0) { StopNativeGoal(); return; }
                if (ms < _ngFindAt || _ngAttempts >= 3) return;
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
            { DropNativeResult(); _ngWindow.Clear(); _ngSerial = _ngRefused = 0; return; }
            // Reuse the ordinary spoiler gate. Never start or advance its clock here.
            int h = _igSpoilH, a = _igSpoilA;
            bool visible = state.m_lowerThirdVisible?.Value == true && state.m_lowerThirdType?.Value == 2;
            bool slot = _ngWindow.Sample(ms, _ngHome ? h : a, _ngHome ? a : h, visible);
            if (_ngSerial != _ngWindow.Serial)
            {
                DropNativeResult(); _ngSerial = _ngWindow.Serial; _ngRefused = 0; _ngLogged = false;
            }
            if (!slot || _ngSerial == 0 || _ngRefused == _ngSerial || h != Whole(m.hs) || a != Whole(m.@as))
            {
                if (_ngFirst.Id != 0 || _ngShown || _ngBand || _ngReading) DropNativeResult();
                _ngReading = false;
                return;
            }
            int ours = _ngHome ? h : a;
            var official = LiveMatch.LastGoalNow(_ngHome);
            if (official is { } confirmed && confirmed.Count >= ours)
            {
                // Let the original resolver take over, never race a cancellation or reassignment.
                if (confirmed.Count != ours || confirmed.OwnGoal || (_ngName != null &&
                    !string.IsNullOrEmpty(confirmed.Scorer) && !SameScorer(_ngName, confirmed.Scorer)))
                { _ngRefused = _ngSerial; DropNativeResult(); return; }
                if (_ngName == null) { _ngRefused = _ngSerial; DropNativeResult(); return; }
                // Keep the preview during the ordinary card bind but let the incident correct its assist.
                if (!string.IsNullOrWhiteSpace(confirmed.Assist) && _ngHelper != null &&
                    !SameScorer(confirmed.Assist, _ngHelper)) { _ngRefused = _ngSerial; DropNativeResult(); return; }
            }
            var b = GameReader.TryGetBindings();
            if (b == null) { DropNativeResult(); return; }
            _ngReading = true;
            _ngFirst.Read(state.m_lowerThirdPlayer1?.Value, _ngUi, b);
            _ngSecond.Read(state.m_lowerThirdPlayer2?.Value, _ngUi, b);
            var t = state.m_lowerThirdEventTime?.Value;
            _ngRawMin = t;
            int minute = FirstMinuteNumber(CardMinute(t, per)), clock = FirstMinuteNumber(CardMinute(m.time, per));
            if (_ngMinute != null && (_ngMinute != t || _ngPlayerId != _ngFirst.Id))
            { _ngRefused = _ngSerial; DropNativeResult(); return; }
            string name = CheckNativePerson(_ngFirst, m, minute, clock, h, a);
            if (name == null || (_ngName != null && _ngName != name))
            {
                if (_ngName != null) { _ngRefused = _ngSerial; DropNativeResult(); }
                return;
            }
            _ngName = name; _ngMinute = t; _ngPlayerId = _ngFirst.Id;
            _ngHelper = _ngSecond.Id == _ngFirst.Id ? null : CheckNativePerson(_ngSecond, m, minute, clock, h, a);
            if (_ngHelper == name) _ngHelper = null;
            if (_ngHelper != null && official is { } latest && latest.Count == ours &&
                (string.IsNullOrWhiteSpace(latest.Assist) || !SameScorer(latest.Assist, _ngHelper))) _ngHelper = null;
            bool band = PublishNativeBand(h, a);
            bool peek = false;
            if (!_ngLogged && _ngName != null)
            {
                _ngLogged = true;
                long assigned = System.Environment.TickCount64;
                Plugin.L.LogInfo($"[native-goal] preview goal={ours} side={(_ngHome ? "h" : "a")} banner_ms={assigned - _ngWindow.Edge} released_ms={assigned - _ngWindow.Rise} band={band} card={peek}");
            }
        }

        private bool _ngReading;
        private long _ngReplayAt; private int _ngWhySerial; private string _ngRawMin;
        private string CheckNativePerson(NativePerson p, LiveMatch.Detail m, int minute, int clock, int h, int a)
        {
            if (p.Id <= 0 || !ScorerNamed(p.Name)) return null;
            var us = _ngHome ? m.hMen : m.aMen;
            var them = _ngHome ? m.aMen : m.hMen;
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
            var otherBench = _ngHome ? m.aBench : m.hBench;
            if (otherBench != null)
                foreach (var row in otherBench)
                    if (row != null && string.Equals(row.name, p.Name, StringComparison.OrdinalIgnoreCase)) others++;
            bool sameMatch = m.home == _ngA && m.away == _ngB && m.date == _ngDate && m.mineHome == _ngHome;
            bool scoreOk = h == _igSpoilH && a == _igSpoilA && Whole(m.hs) == h && Whole(m.@as) == a;
            bool ok = NativeGoalWindow.Eligible(p.Id, hits, others, minute, clock, active,
                _ngRefused == _ngSerial, sameMatch, scoreOk);
            // ng-why-v1 (PC kc35 m2: popup read 'Max Bird' but never accepted): once per goal, say which check said no.
            if (!ok && _ngWhySerial != _ngSerial)
            {
                _ngWhySerial = _ngSerial;
                try { Plugin.L.LogInfo(FormattableString.Invariant($"[native-goal] why no: name '{p.Name}' ours {hits} theirs {others} active {active} min {minute} (raw '{_ngRawMin}') clock {clock} (raw '{m.time}') refused {_ngRefused == _ngSerial} match {sameMatch} score {scoreOk} (spoil {_igSpoilH}-{_igSpoilA} live {m.hs}-{m.@as})")); } catch (Exception) { }
            }
            return ok ? name : null;
        }

        // Temporary labels only. The normal incident, FJ feed and timer keep their existing priority.
        private bool _ngShown, _ngBand;
        private string _ngOldWho, _ngOldMeta, _ngBandText;
        private Label _ngOldLabel, _ngLine1, _ngLine2, _ngLine3;
        private VisualElement _ngPeek;
        private Image _ngPortrait;

        // The checked FM-popup scorer for OUR goal number 'ours' at the current released score, else null.
        private string NativeScorerNow(int ours, int hs, int @as)
        {
            if (!NativeGoalEnabled || _ngName == null || _ngRefused == _ngSerial) return null;
            int h = _igSpoilH, a = _igSpoilA;
            if (h != hs || a != @as || (_ngHome ? h : a) != ours) return null;
            return _ngName;
        }

        private bool PublishNativeBand(int h, int a)
        {
            if (!_igOn || _igBroken || _igMode != IgMode.Band || _igBind != GoalBind.None ||
                _igHasIncident || _igBandWho == null || _igBandMeta == null || _igHomeScored != _ngHome ||
                h != _igHs || a != _igAs || _igBindDate != _ngDate || _igHomeRaw != _ngA || _igAwayRaw != _ngB)
            { RestoreNativeBand(); return false; }
            if (!_ngBand)
            {
                _ngOldWho = _igBandWhoCache; _ngOldMeta = _igBandMetaCache; _ngOldLabel = _igBandWho;
            }
            _ngBand = true; _ngBandText = ShortPerson(_ngName);
            SetGoalText(_igBandWho, ref _igBandWhoCache, _ngBandText);
            SetGoalText(_igBandMeta, ref _igBandMetaCache, _ngHelper == null ? "" : "· 도움 " + ShortPerson(_ngHelper));
            return true;
        }

        private void RestoreNativeBand()
        {
            if (!_ngBand) return;
            _ngBand = false;
            if (!_igHasIncident && _igMode == IgMode.Band && _igBind == GoalBind.None &&
                _igBandWho != null && ReferenceEquals(_ngOldLabel, _igBandWho) && _igBandWhoCache == _ngBandText)
            {
                SetGoalText(_igBandWho, ref _igBandWhoCache, _ngOldWho ?? "");
                SetGoalText(_igBandMeta, ref _igBandMetaCache, _ngOldMeta ?? "");
            }
            _ngOldLabel = null;
        }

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
