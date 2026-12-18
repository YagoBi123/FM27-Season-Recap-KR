using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed class SubQRow
    {
        public string Name, Short, Pos, Dot;
        public int Cond;
        public float Rating;
        public bool Injured, Booked, Sent, Starter;
        public float X, Y;
        public bool Picked;
        public string PairWith;
        public bool Dim;
    }

    internal sealed class SubQModel
    {
        public readonly List<SubQRow> Rows = new(40);
        public readonly List<(string OutShort, string InShort)> Queue = new(5);
        public string Tag, Minute, Block, Hint;
        public bool Sending;
        public string DragName;
        public Vector2 DragAt;
        public string DropOn;
        public int Version;
    }

    internal enum SubQHitKind { None, PitchMan, ListRow, QueueRemove, Send }
    internal struct SubQHit { public SubQHitKind Kind; public string Name; public int Index; }

    internal sealed partial class ReportPanel
    {
        // A drawing switch is not permission to send a change. The app publishes its separate
        // in-match switch for this fixture in the existing push envelope, with a short lease.
        private bool _sqOn;
        private SubQView _sq;
        private SubQPlan _sqPlan;
        /// <summary>subq-ask-v1: set by the pp board's 선수 교체 button (main thread); the next subq tick opens / hides the window.</summary>
        private bool _sqAsk;
        private bool SubQButtonOn => _sqOn;
        private bool SubQListening => _sqOn && (_sqPlan == null || !_sqPlan.Closed && !_sqPlan.Move.Folded);

        private sealed class SubQPlan
        {
            internal readonly string Key;
            internal readonly InFmMover Move = new("subq", false, true);
            internal readonly List<LiveMatch.PlayerSnap> Pitch = new(11);
            internal readonly List<string> Bench = new();
            internal readonly List<(string Out, string In)> Pairs = new(5);
            internal string Pick, Message, Tag;
            internal bool Closed, Sending;
            internal int Limit;
            internal DateTime Next;
            private readonly string _home, _away, _date;
            private readonly LiveMatch.PlayerSnap[] _buf = new LiveMatch.PlayerSnap[64];
            private readonly HashSet<string> _seen = new(StringComparer.Ordinal), _ambiguous = new(StringComparer.Ordinal);
            private readonly HashSet<string> _used = new(StringComparer.Ordinal), _entered = new(StringComparer.Ordinal);
            private string _clock, _status;
            private DateTime _moved, _permit, _lastDisplay;
            private long _seq;
            private int _stops;
            private readonly ReportPanel _owner;
            internal SubQPlan(ReportPanel owner, LiveMatch.Detail m)
            {
                _owner = owner;
                Close = () => Closed = true;
                Closed = true;   // subq-ask-v1 (jacob 12-14 21:04 KST '선수 기록에서 선수교체 누르면 뜨게'): hidden until the pp board's 선수 교체 button
                _date = m.date; _home = m.home; _away = m.away;
                Key = _date + "|" + _home + "|" + _away;
            }
            internal bool Same(LiveMatch.Detail m) => m != null && m.date == _date && m.home == _home && m.away == _away;

            internal void Observe(LiveMatch.Detail m, DateTime now)
            {
                // Prefer this fixture's fast clock. A first sample, rewind or replay is not progress.
                string clock = LiveMatch.BoardClock(m.time, now, false);
                if (clock == _clock) return;
                int prev = LiveMatch.ClockSeconds(_clock), next = LiveMatch.ClockSeconds(clock);
                _moved = prev >= 0 && next > prev ? now : default;
                _clock = clock;
            }

            /// <summary>subq-lab-v1 (PC be322ae9: the window sat on top of the 선수 기록 판 saying '앱에서 경기 중 FM 조작을 켜 주세요'):
            /// the window shows only while the app's 경기 중 FM 조작 is on (its 2 s permit seen in the last 30 s).</summary>
            internal bool LabOn(DateTime now, bool highlight)
            {
                Allowed(now);
                // Missing subq during a clip never grants a send lease. Keep a previously
                // enabled view until the clip ends. An explicit off always closes it.
                return _lastDisplay != default && now >= _lastDisplay &&
                    (highlight || (now - _lastDisplay).TotalSeconds < 30);
            }

            private bool Allowed(DateTime now)
            {
                if (InFmPushStore.TryTake(ref _seq, out var raw))
                {
                    _permit = default;
                    try
                    {
                        using var j = JsonDocument.Parse(raw);
                        if (j.RootElement.TryGetProperty("subq", out var s))
                        {
                            if (s.ValueKind == JsonValueKind.String && s.GetString() == Key)
                                _permit = InFmPushStore.LastPushUtc;
                            _lastDisplay = _permit;
                        }
                    }
                    catch (JsonException) { }
                }
                return now >= _permit && (now - _permit).TotalSeconds < 5;
            }

            internal readonly SubQModel Model = new();
            internal readonly Action Close;
            private bool _incoming, _dirty;
            private int _logCount, _lastLeft = int.MinValue, _lastStops, _lastUsed;
            private string _minuteClock, _period, _pickHint;
            private readonly HashSet<string> _locked = new(StringComparer.Ordinal);
            private readonly List<SubQRow> _pool = new(40);

            private void Log(string action, string first, string second = null)
            {
                if (_logCount >= 30) return;
                ++_logCount;
                try { Plugin.L.LogInfo("[subq] " + action + " " + first + (second == null ? "" : " ↔ " + second)); }
                catch (Exception) { }
            }

            private int _hits, _queues;
            internal bool TracePointer(bool down, Vector2 at, Rect b, SubQHit hit)
            {
                if (down && _hits >= 20) return false;
                if (down) ++_hits;
                try
                {
                    string tag = down ? "hit" : "drop";
                    Plugin.L.LogInfo(FormattableString.Invariant($"[subq-{tag}] at {at.x:0.#},{at.y:0.#} body {b.xMin:0.#}..{b.xMax:0.#},{b.yMin:0.#}..{b.yMax:0.#} kind {hit.Kind} name {hit.Name ?? "-"}"));
                }
                catch (Exception) { }
                return down;
            }

            private static bool Set<T>(ref T field, T value)
            {
                if (EqualityComparer<T>.Default.Equals(field, value)) return false;
                field = value; return true;
            }

            internal SubQRow Row(string name)
            {
                foreach (var row in Model.Rows) if (row.Name == name) return row;
                return null;
            }

            private void Player(int i, string name, LiveMatch.PlayerSnap p, bool starter, int reserveCond, ref bool layout)
            {
                if (i == _pool.Count) _pool.Add(new SubQRow());
                var r = _pool[i];
                if (i == Model.Rows.Count) { Model.Rows.Add(r); layout = true; }
                if (Set(ref r.Name, name)) { r.Short = PpName(name); layout = true; }
                layout |= Set(ref r.Starter, starter);
                layout |= Set(ref r.Pos, PpMatchPos(p.PosMask) ?? LiveHub.PosByName(name) ?? "–");
                int cond = p.HasCond ? p.Cond : reserveCond;
                _dirty |= Set(ref r.Cond, cond >= 0 ? Math.Min(100, cond) : -1);
                _dirty |= Set(ref r.Rating, p.Rating > 0 ? p.Rating : -1f);
                _dirty |= Set(ref r.Injured, p.Injured && !p.SubbedOff);
                _dirty |= Set(ref r.Booked, p.Yellow);
                _dirty |= Set(ref r.Sent, p.Red);
            }

            internal void Read(DateTime now)
            {
                Pitch.Clear(); Bench.Clear(); _seen.Clear(); _ambiguous.Clear(); _locked.Clear();
                int n = LiveMatch.CopyOurMen(_buf), used = 0, count = 0;
                bool layout = false;
                for (int i = 0; i < n; i++)
                {
                    ref var p = ref _buf[i];
                    p.Name = p.Name.Trim();
                    if (!_seen.Add(p.Name)) _ambiguous.Add(p.Name);
                    if (p.On > 0) used++;
                    bool off = p.Red || p.SubbedOff || p.Off > 0;
                    bool active = !off && (i < 11 || p.On > 0 || p.Rating > 0);
                    // Confirmation uses the real XI. Keep original starters in FM order
                    // and show unavailable men (including substitutes already used) dimmed.
                    if (active) Pitch.Add(p);
                    if (off || p.On > 0 || i >= 11 && active) _locked.Add(p.Name);
                    if (i < 11) Player(count++, p.Name, p, true, -1, ref layout);
                }
                void Reserve(string name)
                {
                    name = name?.Trim();
                    if (string.IsNullOrEmpty(name)) return;
                    for (int i = 0; i < Math.Min(11, n); i++) if (_buf[i].Name == name) return;
                    if (Bench.Contains(name)) _ambiguous.Add(name);
                    else Bench.Add(name);
                }
                var m = LiveMatch.MatchNow;
                var reserve = m == null ? null : m.mineHome ? m.hBench : m.aBench;
                var last = SubWrite.Last;
                if (last?.Bench != null && (now - last.At).TotalSeconds < 45)
                    foreach (var name in last.Bench) Reserve(name);
                if (Bench.Count == 0 && reserve != null) foreach (var b in reserve) Reserve(b?.name);
                bool fallback = Bench.Count == 0;
                for (int i = 11; i < n; i++)
                {
                    string name = _buf[i].Name;
                    if ((fallback || _locked.Contains(name)) && !Bench.Contains(name)) Reserve(name);
                }
                foreach (var name in Bench)
                {
                    LiveMatch.PlayerSnap p = default;
                    for (int j = 11; j < n; j++) if (_buf[j].Name == name) { p = _buf[j]; break; }
                    int cond = -1;
                    if (reserve != null) foreach (var b in reserve) if (b?.name?.Trim() == name) { cond = b.cond ?? -1; break; }
                    Player(count++, name, p, false, cond, ref layout);
                }
                if (count < Model.Rows.Count) { Model.Rows.RemoveRange(count, Model.Rows.Count - count); layout = true; }
                if (layout) { SubQSlots.Apply(Model.Rows); _dirty = true; }
                if (Pick != null && !Selectable(Pick, _incoming)) ClearPick();
                LiveMatch.OurSubsSeen(out int left, out _stops);
                Limit = left < 0 ? 5 : Math.Min(left, 10);
                if (_lastLeft != left || _lastStops != _stops || _lastUsed != used)
                {
                    _lastLeft = left; _lastStops = _stops; _lastUsed = used;
                    Tag = left < 0 ? "교체 " + used + "명" : "교체 " + left + "/5" + (_stops < 0 ? "" : " · 기회 " + _stops + "/3");
                }
            }

            internal bool Available(string name, bool incoming)
            {
                if (name == null || _ambiguous.Contains(name) || _locked.Contains(name) || _used.Contains(name) || _entered.Contains(name)) return false;
                return incoming ? Bench.Contains(name) && !OnPitch(name) : OnPitch(name);
            }
            private bool OnPitch(string name)
            {
                foreach (var p in Pitch) if (p.Name == name) return true;
                return false;
            }
            private bool Selectable(string name, bool incoming)
            {
                if (Sending || !Available(name, incoming)) return false;
                foreach (var pair in Pairs) if (pair.Out == name || pair.In == name) return false;
                return true;
            }
            private bool Room()
            {
                if (_stops == 0) Message = "남은 교체 기회가 없어요";
                else if (Pairs.Count >= Limit) Message = Limit == 0 ? "남은 교체가 없어요" : "남은 교체 수를 모두 골랐어요";
                else return true;
                return false;
            }

            internal void ClearPick() { Pick = _pickHint = null; }
            internal void Choose(string name, bool incoming)
            {
                if (!Selectable(name, incoming)) return;
                Message = null;
                if (Pick == name) { ClearPick(); return; }
                if (!Room()) return;
                if (Pick != null && incoming != _incoming)
                {
                    Pair(incoming ? Pick : name, incoming ? name : Pick);
                    return;
                }
                Pick = name; _incoming = incoming;
                _pickHint = Row(name)?.Short + (incoming ? " ↔ 나갈 선수를 골라 주세요" : " ↔ 들어갈 선수를 골라 주세요");
            }
            private void Pair(string outgoing, string incoming)
            {
                if (!Selectable(outgoing, false) || !Selectable(incoming, true) || !Room()) return;
                Pairs.Add((outgoing, incoming)); ClearPick(); Message = null;
                if (_queues < 20)
                {
                    ++_queues;
                    try { Plugin.L.LogInfo("[subq-queue] " + outgoing + " → " + incoming); } catch (Exception) { }
                }
            }
            internal void Remove(int i)
            {
                if (!Sending && i >= 0 && i < Pairs.Count) { Pairs.RemoveAt(i); Message = null; }
            }

            private string ShortName(string name) => Row(name)?.Short ?? PpName(name);
            internal void Sync(LiveMatch.Detail m, string block, bool roster)
            {
                var model = Model;
                bool changed = _dirty; _dirty = false;
                if (_minuteClock != m.time || _period != m.period)
                {
                    _minuteClock = m.time; _period = m.period;
                    changed |= Set(ref model.Minute, CardMinute(m.time, m.period));
                }
                changed |= Set(ref model.Tag, Tag);
                changed |= Set(ref model.Sending, Sending);
                changed |= Set(ref model.Block, Sending ? null : block);
                changed |= Set(ref model.Hint, Message ?? (Pick != null ? _pickHint :
                    Pairs.Count > 0 ? "한 번에 보낼 교체 명단을 확인해 주세요" : "후보를 끌어 경기장 선수에 놓으세요"));
                if (roster)
                {
                    var queue = model.Queue;
                    if (queue.Count > Pairs.Count) { queue.RemoveRange(Pairs.Count, queue.Count - Pairs.Count); changed = true; }
                    for (int i = 0; i < Pairs.Count; i++)
                    {
                        var pair = (ShortName(Pairs[i].Out), ShortName(Pairs[i].In));
                        if (i == queue.Count) { queue.Add(pair); changed = true; }
                        else if (queue[i] != pair) { queue[i] = pair; changed = true; }
                    }
                    foreach (var r in model.Rows)
                    {
                        string partner = null;
                        for (int i = 0; i < Pairs.Count; i++)
                        {
                            if (Pairs[i].Out == r.Name) partner = queue[i].InShort;
                            if (Pairs[i].In == r.Name) partner = queue[i].OutShort;
                        }
                        changed |= Set(ref r.PairWith, partner);
                        changed |= Set(ref r.Picked, r.Name == Pick);
                        changed |= Set(ref r.Dim, Sending || partner != null || !Available(r.Name, !r.Starter));
                    }
                }
                if (changed) ++model.Version;
            }

            private SubQHit _down;
            private int _x, _y;
            internal bool Pressed => _down.Kind != SubQHitKind.None;
            internal bool Dragging => Model.DragName != null;

            internal void Cancel()
            {
                _down = default;
                if (!Dragging) return;
                Model.DragName = Model.DropOn = null;
                ++Model.Version;
            }

            private SubQRow HitRow(SubQHit hit)
            {
                if (hit.Kind != SubQHitKind.PitchMan && hit.Kind != SubQHitKind.ListRow) return null;
                var r = Row(hit.Name);
                return r == null || r.Dim || !Selectable(hit.Name, !r.Starter) ||
                    hit.Kind == SubQHitKind.PitchMan && !r.Starter ? null : r;
            }

            internal void Press(SubQHit hit, int x, int y)
            {
                if (Sending || Pressed) return;
                if (hit.Kind != SubQHitKind.Send && hit.Kind != SubQHitKind.QueueRemove && HitRow(hit) == null) return;
                _down = hit; _x = x; _y = y;
            }

            // x/y are physical pixels; hit testing and the ghost use UI Toolkit panel coordinates.
            internal bool Track(SubQHit hit, int x, int y, Vector2 panel, bool held, string block, DateTime now)
            {
                if (!Pressed) return false;
                var start = _down;
                float dx = x - _x, dy = y - _y;
                if (Dragging || dx * dx + dy * dy > 36f)
                {
                    var from = HitRow(start);
                    // Planning is local. The clock and permission gate only the explicit Send click.
                    if (from == null || start.Kind == SubQHitKind.ListRow && from.Starter || !Room())
                    {
                        Cancel(); return true;
                    }
                    if (!Dragging)
                    {
                        ClearPick(); Message = null;
                        Model.DragName = from.Name; ++Model.Version;
                        Log("drag", from.Name);
                    }
                    Model.DragAt = panel;
                    var to = HitRow(hit);
                    bool valid = to != null && from.Starter != to.Starter &&
                        hit.Kind == (from.Starter ? SubQHitKind.ListRow : SubQHitKind.PitchMan);
                    // DropOn always refers to the pitch player, also on reverse drags.
                    string pitch = valid ? (from.Starter ? from.Name : to.Name) : null;
                    if (Set(ref Model.DropOn, pitch)) ++Model.Version;
                    if (!held)
                    {
                        if (valid) Pair(pitch, from.Starter ? to.Name : from.Name);
                        Cancel();
                    }
                    return true;
                }
                if (held) return false;
                Cancel();
                if (start.Kind != hit.Kind || start.Name != hit.Name || start.Index != hit.Index) return false;
                if (hit.Kind == SubQHitKind.QueueRemove) Remove(hit.Index);
                else if (hit.Kind == SubQHitKind.Send)
                {
                    if (block == null) Send(now);
                }
                else if (HitRow(hit) is { } row) Choose(row.Name, !row.Starter);
                return true;
            }

            /// <summary>subq-clock-v2: ET breaks / pre-shoot-out / shoot-out words that IsHalfTimePeriod does not name.</summary>
            private static bool SubQBreakWord(string period)
            {
                if (string.IsNullOrWhiteSpace(period)) return false;
                string p = period.ToLowerInvariant();
                return p.Contains("break") || p.Contains("penalt") || p.Contains("shoot") || p.Contains("interval");
            }

            internal string Block(LiveMatch.Detail m, DateTime now)
            {
                if (!Same(m) || !m.live || m.done || IsFullTimePeriod(m.period)) return "경기가 끝났어요";
                if (IsHalfTimePeriod(m.period)) return "하프타임에는 보낼 수 없어요";
                if (SubQBreakWord(m.period)) return "휴식 시간에는 보낼 수 없어요";
                if (TacWatch.On) return "FM 전술 화면을 닫아 주세요";
                if (_owner._open || _owner.FmDialogOpen) return "FM 대화창을 닫아 주세요";
                if (IsPreKick(_clock)) return "킥오프 전이에요";
                // PublishFlags emits compact JSON with 0/1/null. A stop from either feed wins.
                string flags = LiveHub.Flags;
                if (!LiveMatch.LiveNow || m.replay == "True" || flags?.Contains("\"r\":1", StringComparison.Ordinal) == true ||
                    m.playing == "False" || flags?.Contains("\"p\":0", StringComparison.Ordinal) == true ||
                    (m.playing != "True" && flags?.Contains("\"p\":1", StringComparison.Ordinal) != true) ||
                    _moved == default || now < _moved || (now - _moved).TotalSeconds > 3)  // subq-clock-v2 (Fable Q-1): send only while the clock moved ≤ 3 s ago
                    return "경기 시계가 움직이면 보낼 수 있어요";
                if (!Allowed(now)) return "앱에서 ‘경기 중 FM 조작’을 켜 주세요";
                if (Limit <= 0) return "남은 교체가 없어요";
                if (_stops == 0) return "남은 교체 기회가 없어요";
                if (Pairs.Count > Limit) return "남은 교체 수에 맞게 대기를 줄여 주세요";
                if (Pitch.Count > 11) return "현재 출전 명단을 확인하고 있어요";
                foreach (var p in Pairs)
                    if (!Available(p.Out, false) || !Available(p.In, true)) return "명단이 바뀌었어요 · 해당 쌍을 빼 주세요";
                if (SubWrite.HasPending) return "다른 교체를 처리하고 있어요";
                return null;
            }

            internal void Send(DateTime now)
            {
                if (Sending || Pairs.Count == 0) return;
                var m = LiveMatch.MatchNow;
                if (!Same(m)) { Message = "진행 중인 경기를 확인해 주세요"; return; }
                // Revalidate at the point of the click, including changes since the last list refresh.
                if (_owner._fmmodalOn) _owner._fmModalNextScan = default; // refresh the cached dialog state on release
                Observe(m, now); Read(now);
                Message = Block(m, now);
                if (Message != null) return;
                using var state = JsonDocument.Parse(SubWrite.Status);
                if (JsonStr(state.RootElement, "state") == "queued") { Message = "다른 교체를 처리하고 있어요"; return; }
                var body = JsonSerializer.Serialize(new { subs = Pairs.Select(p => new { @out = p.Out, @in = p.In }).ToArray() });
                using var reply = JsonDocument.Parse(SubWrite.Queue(body));
                Sending = reply.RootElement.TryGetProperty("queued", out var count) && count.GetInt32() == Pairs.Count;
                Log("send", Pairs.Count.ToString(CultureInfo.InvariantCulture));
                _status = null; ClearPick();
                Message = Sending ? "보냄 · FM 반영 확인 중" : "전송 실패 · 명단을 다시 확인해 주세요";
            }

            internal void Poll()
            {
                if (!Sending) return;
                if (Pairs.All(p => OnPitch(p.In) && !OnPitch(p.Out))) { Finish(); return; }
                string raw = SubWrite.Status;
                if (_status == raw) return;
                _status = raw;
                using var doc = JsonDocument.Parse(raw);
                var root = doc.RootElement;
                string state = JsonStr(root, "state");
                if (state == "queued") return;
                int ok = root.TryGetProperty("ok", out var v) && v.TryGetInt32(out int k) ? k : 0;
                var lines = new List<string>();
                if (root.TryGetProperty("lines", out var a) && a.ValueKind == JsonValueKind.Array)
                    foreach (var l in a.EnumerateArray()) if (l.ValueKind == JsonValueKind.String) lines.Add(l.GetString());
                if (state == "sent" || state == "pending")
                {
                    // Status is shared with the dashboard. A different order's success is not ours.
                    if (root.TryGetProperty("sent", out var count) && count.TryGetInt32(out int sent) && sent < Pairs.Count)
                    {
                        var rejected = Pairs.FindAll(p => lines.Exists(s => s.StartsWith(p.Out + ":", StringComparison.Ordinal) ||
                            s.StartsWith(p.In + ": 명단에 없음", StringComparison.Ordinal) || s.StartsWith(p.In + ": 이미 뛰는", StringComparison.Ordinal)));
                        if (rejected.Count == Pairs.Count - sent && sent > 0)
                        {
                            foreach (var p in rejected) Pairs.Remove(p);
                            Message = "일부 전송 실패 · 남은 " + sent + "명 확인 중";
                            if (ok < sent) return;
                        }
                    }
                    if (state == "sent" && ok == Pairs.Count &&
                        Pairs.All(p => lines.Exists(s => s.StartsWith(p.In + ": 들어갈 자리 ", StringComparison.Ordinal) && s.Contains('✓'))))
                        Finish();
                    else Message = ok > 0 ? "일부 반영 · 나머지 교체 확인 중" : "보냄 · 다음 경기 중단 때 반영 확인";
                    return;
                }
                Sending = false;
                string why = lines.Find(s => s.Contains("명단에 없음") || s.Contains("이미 뛰는") || s.Contains("선수가 아님"));
                if (why == null && (state == "blocked" || state == "failed")) why = lines.LastOrDefault();
                Message = "교체 실패 · " + (why ?? "FM에서 변경을 확인하지 못했어요").Replace('\r',' ').Replace('\n',' ');
            }

            private void Finish()
            {
                foreach (var p in Pairs) { _used.Add(p.Out); _entered.Add(p.In); }
                Message = "들어감 · " + Pairs.Count + "명" +
                    (Message?.StartsWith("일부 전송 실패", StringComparison.Ordinal) == true ? " · 일부 전송 실패" : "");
                Pairs.Clear(); Sending = false;
            }
        }

        private sealed class SubQView
        {
            internal GameObject Host;
            internal PanelSettings Settings;
            internal VisualElement Root, Card, Body;
            internal Label Tag, Minute;
            internal int Drawn = -1;
            internal bool Thin, Ghost, TraceDrop;
            internal readonly SubQEdges Edges = new();
            internal EventCallback<PointerDownEvent> Down;
            internal EventCallback<PointerUpEvent> Up;
            internal long NextMouse;
            internal string LastTag, LastMinute;
        }

        private void DisposeSubQ(bool keepPlan = false)
        {
            var v = _sq; _sq = null;
            _sqPlan?.Cancel();
            _sqPlan?.ClearPick();
            _sqPlan?.Move.Detach();
            if (!keepPlan) _sqPlan = null;
            if (v == null) return;
            try { SubQLookDispose(); } catch (Exception) { }
            _hovSets.RemoveAll(h => h.Box == v.Card);
            try { if (v.Host != null) UnityEngine.Object.Destroy(v.Host); } catch (Exception) { }
            try { if (v.Settings != null) UnityEngine.Object.Destroy(v.Settings); } catch (Exception) { }
        }

        private bool SubQMouse(SubQPlan q, SubQView v, DateTime now, string block, bool held)
        {
            long ms = Environment.TickCount64;
            bool sample = ms >= v.NextMouse;
            if (sample) v.NextMouse = ms + 80;
            if (!GameHasFocus() || IsDown(0x1B))
            {
                v.Edges.Reset(held); v.TraceDrop = false;
                bool changed = q.Pressed || q.Pick != null;
                q.Cancel(); q.ClearPick();
                return changed;
            }
            bool press = v.Edges.Sample(held, out bool tap);
            if (tap && !q.Pressed)
            {
                // UITK already gives panel coordinates. Do not sample a later cursor position.
                var e = v.Edges;
                var point = new Vector2(e.X, e.Y);
                var bounds = v.Body.worldBound;
                if (!bounds.Contains(point) || _activeResize != null) return false;
                var target = SubQLookHit(point);
                // A release alone may select a player, never submit an unobserved order.
                if (e.Paired)
                {
                    var start = new Vector2(e.FromX, e.FromY);
                    if (!bounds.Contains(start) || (start - point).sqrMagnitude * PpPanelScale() * PpPanelScale() > 36f) return false;
                    var first = SubQLookHit(start);
                    if (first.Kind != target.Kind || first.Name != target.Name || first.Index != target.Index) return false;
                }
                else if (target.Kind == SubQHitKind.Send || target.Kind == SubQHitKind.QueueRemove) return false;
                bool trace = q.TracePointer(true, point, bounds, target);
                if (trace) q.TracePointer(false, point, bounds, target);
                if (target.Kind == SubQHitKind.Send && block != null) return false;
                q.Press(target, 0, 0);
                return q.Track(target, 0, 0, point, false, block, now);
            }
            if (!press && !q.Pressed && (held || !v.TraceDrop)) return false;
            // A held click needs a prompt release, but cursor reads stay at 80 ms until dragging.
            if (held && !sample && !q.Dragging && !press) return false;
            var origin = new TbPoint();
            var window = GetForegroundWindow();
            var root = v.Root.worldBound;
            if (!GetCursorPos(out var pos) || !ClientToScreen(window, ref origin) || !GetClientRect(window, out var client) ||
                !SubQSlots.TryPanelPoint(pos.X - origin.X, pos.Y - origin.Y, client.Right - client.Left, client.Bottom - client.Top,
                    root.width, root.height, out float px, out float py))
            {
                v.TraceDrop = false; q.Cancel(); return true;
            }
            var at = new Vector2(root.xMin + px, root.yMin + py);
            var b = v.Body.worldBound;
            var hit = at.x >= b.xMin && at.x < b.xMax && at.y >= b.yMin && at.y < b.yMax ? SubQLookHit(at) : default;
            if (press)
            {
                v.TraceDrop = q.TracePointer(true, at, b, hit);
                if (hit.Kind != SubQHitKind.Send || block == null) q.Press(hit, pos.X, pos.Y);
                return false;
            }
            if (!held && v.TraceDrop) v.TraceDrop = q.TracePointer(false, at, b, hit);
            return q.Track(hit, pos.X, pos.Y, at, held, block, now);
        }

        private void TickSubQ()
        {
            try
            {
                if (!_sqOn || _disabled || !Plugin.PanelEnabled.Value) { DisposeSubQ(); return; }
                var m = LiveMatch.MatchNow;
                string flags = LiveHub.Flags;
                bool sqAside = TacWatch.On || _open || FmDialogOpen;   // aside-keep-v1: FM screens only hide the window (rebuild was 14–50 ms)
                if (_sq != null && _sq.Root != null) { var want = sqAside ? DisplayStyle.None : DisplayStyle.Flex; if (_sq.Root.style.display.value != want) _sq.Root.style.display = new StyleEnum<DisplayStyle>(want); }
                if (sqAside && m != null && m.live && !m.done) return;
                if (m == null || !m.live || m.done || SubQSlots.Replay(flags, m.replay) ||
                    IsHalfTimePeriod(m.period) || IsFullTimePeriod(m.period))
                {
                    if (_sq != null) DisposeSubQ(true);
                    return;
                }
                if (_sqPlan == null || !_sqPlan.Same(m))
                {
                    DisposeSubQ();
                    if (LiveMatch.Ours is not { } ours || ours.Club != (m.mineHome ? m.home : m.away)) return;
                    _sqPlan = new SubQPlan(this, m);
                }
                var q = _sqPlan;
                if (_sqAsk) { _sqAsk = false; q.Closed = !q.Closed; if (!q.Closed) { q.Move.Folded = false; if (_sq != null) q.Move.ApplyFold(); } Plugin.L.LogInfo("[subq] " + (q.Closed ? "hidden (pp button)" : "opened (pp button)")); }   // subq-ask-v1
                var now = DateTime.UtcNow;
                bool highlight = flags?.Contains("\"h\":1", StringComparison.Ordinal) == true ||
                    (m.highlight == "True" && flags?.Contains("\"h\":0", StringComparison.Ordinal) != true);
                if (q.Closed || !q.LabOn(now, highlight)) { if (_sq != null) DisposeSubQ(true); return; }
                if (_sq != null && _sq.Thin != _uiThin) DisposeSubQ(true);
                if (_sq == null) { EnqueueBuild("subq", () => { BuildSubQ(q); q.Next = default; }, true); return; }   // buildspike-v1
                q.Move.Tick(this, q.Key, true, q.Close);
                if (q.Closed) { DisposeSubQ(true); return; }
                q.Observe(m, now);   // Fable S-1: keep watching FM's clock while folded, so unfolding never stamps a fresh 'moved now'
                if (q.Move.Folded) return;
                var v = _sq;
                bool refresh = now >= q.Next;
                // Sample button edges every frame: an entire tap can fit between two 80 ms polls.
                // Retain the idle throttle for focus, cursor, layout and send eligibility checks.
                bool held = IsDown(VkLButton);
                if (!refresh && !q.Pressed && !v.Edges.Pending && held == v.Edges.Held && Environment.TickCount64 < v.NextMouse) return;
                if (refresh)
                {
                    q.Next = now.AddSeconds(1);
                    q.Read(now);
                    q.Poll();
                }
                var model = q.Model;
                string block = q.Block(m, now);
                if (refresh) q.Sync(m, block, true);
                bool wasDragging = q.Dragging;
                if (SubQMouse(q, v, now, block, held))
                {
                    // Moving a ghost alone never rebinds the rows.
                    if (!wasDragging || !q.Dragging) q.Sync(m, q.Block(m, now), true);
                }
                else if (!refresh && (model.Block != (q.Sending ? null : block) || model.Sending != q.Sending))
                    q.Sync(m, block, false);
                if (v.Drawn != model.Version)
                {
                    if (v.LastTag != model.Tag) v.Tag.text = v.LastTag = model.Tag;
                    if (v.LastMinute != model.Minute) v.Minute.text = v.LastMinute = model.Minute;
                    SubQLookDraw(model);
                    v.Drawn = model.Version;
                }
                if (q.Dragging || v.Ghost) { SubQLookDrag(model); v.Ghost = q.Dragging; }
            }
            catch (Exception e) { SubQError(e); }
        }

        private void SubQError(Exception e)
        {
            if (_sqPlan != null) _sqPlan.Closed = true;
            DisposeSubQ(true);
            try { Plugin.L.LogWarning("[subq] " + e.GetType().Name); } catch (Exception) { }
        }

        private void BuildSubQ(SubQPlan q)
        {
            var v = _sq = new SubQView { Thin = _uiThin };
            float textK = InFmTextK();
            var (host, root, _) = CreateDocument(OwnName + "InFmSubQ", 2.44f, out var own);
            v.Host = host; v.Settings = own; v.Root = root; root.pickingMode = PickingMode.Ignore;
            var t = InFmLook.MukWeb;
            var holder = new VisualElement { pickingMode = PickingMode.Ignore };
            holder.style.position = Position.Absolute;
            var card = v.Card = new VisualElement { pickingMode = PickingMode.Ignore };
            float width = SubQLookW / textK, height = SubQLookH / textK;
            card.style.width = new StyleLength(width); card.style.backgroundColor = new StyleColor(t.Bg);
            card.style.borderLeftWidth = new StyleFloat(4f); card.style.borderLeftColor = new StyleColor(t.ResolveClubEdge(TryGetOurClubColor()));
            Round(card, 7f);
            var header = MakeFtRow();
            header.style.height = new StyleLength(32f / textK);
            header.style.alignItems = new StyleEnum<Align>(Align.Center);
            header.style.flexShrink = new StyleFloat(0f);
            Pad(header, 8f, 0f);
            Label Title(string text, Color color)
            {
                var label = GoalLabel(text, 13f / textK, color, true);
                label.pickingMode = PickingMode.Ignore;
                label.style.marginRight = new StyleLength(8f);
                header.Add(label); return label;
            }
            Title("선수 교체", t.Text);
            v.Tag = Title("", t.Accent); v.Minute = Title("", t.Dim);
            var space = new VisualElement { pickingMode = PickingMode.Ignore };
            space.style.flexGrow = new StyleFloat(1f); header.Add(space);
            var body = v.Body = new VisualElement { pickingMode = PickingMode.Ignore };
            body.style.flexGrow = new StyleFloat(1f);
            card.Add(header); card.Add(body); holder.Add(card); root.Add(holder);
            // CentreX expects panel units. Divide by TextK to get 600 × 490 actual pixels at 1080p.
            q.Move.AttachHeader(this, header, holder, card, t, false, CentreX(width), 300f, width, folded =>
            {
                body.style.display = folded ? DisplayStyle.None : DisplayStyle.Flex;
                card.style.height = new StyleLength(folded ? 32f / textK : height);
                if (folded) { q.Cancel(); q.ClearPick(); v.Edges.Reset(true); v.TraceDrop = false; }
                q.Next = default;
            });
            SubQLookBuild(body, t, v.Thin);
            // The look builds click-through children. Only the body listens, after the
            // look has set its picking mode. No FM calls from either event callback.
            body.pickingMode = PickingMode.Position;
            v.Edges.Reset(IsDown(VkLButton));
            v.Down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(InFmCost.Bind<PointerDownEvent>(e =>
            {
                if (e.button == 0 && ReferenceEquals(_sq, v) && !q.Move.Folded)
                    v.Edges.Down(e.position.x, e.position.y);
            }));
            v.Up = DelegateSupport.ConvertDelegate<EventCallback<PointerUpEvent>>(InFmCost.Bind<PointerUpEvent>(e =>
            {
                if (e.button == 0 && ReferenceEquals(_sq, v) && !q.Move.Folded)
                    v.Edges.Up(e.position.x, e.position.y);
            }));
            body.RegisterCallback(v.Down, TrickleDown.TrickleDown);
            body.RegisterCallback(v.Up, TrickleDown.TrickleDown);
        }

#if !INFM_SUBQLOOK
        // GEMINI-51 supplies these members when both symbols are defined.
        private const float SubQLookW = 600f, SubQLookH = 490f;
        private void SubQLookBuild(VisualElement body, InFmLook look, bool thin) { }
        private void SubQLookDraw(SubQModel m) { }
        private void SubQLookDrag(SubQModel m) { }
        private SubQHit SubQLookHit(Vector2 panelPos) => new SubQHit { Kind = SubQHitKind.None, Name = null, Index = 0 };
        private void SubQLookDispose() { }
#endif
    }
}
