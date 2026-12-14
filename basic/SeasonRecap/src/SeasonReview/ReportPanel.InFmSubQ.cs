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
    internal sealed partial class ReportPanel
    {
        // A drawing switch is not permission to send a change. The app publishes its separate
        // in-match switch for this fixture in the existing push envelope, with a short lease.
        private bool _sqOn;
        private SubQView _sq;
        private SubQPlan _sqPlan;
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
            private DateTime _moved, _permit;
            private long _seq;
            private int _stops;
            internal SubQPlan(LiveMatch.Detail m)
            {
                _date = m.date; _home = m.home; _away = m.away;
                Key = _date + "|" + _home + "|" + _away;
            }
            internal bool Same(LiveMatch.Detail m) => m != null && m.date == _date && m.home == _home && m.away == _away;

            internal void Observe(LiveMatch.Detail m, DateTime now)
            {
                if (m.time == _clock) return;
                if (!IsPreKick(_clock) && !IsPreKick(m.time)) _moved = now;
                else _moved = default;
                _clock = m.time;
            }

            /// <summary>subq-lab-v1 (PC be322ae9: the window sat on top of the 선수 기록 판 saying '앱에서 경기 중 FM 조작을 켜 주세요'):
            /// the window shows only while the app's 경기 중 FM 조작 is on (its 2 s permit seen in the last 30 s).</summary>
            internal bool LabOn(DateTime now) { Allowed(now); return _permit != default && (now - _permit).TotalSeconds < 30; }

            private bool Allowed(DateTime now)
            {
                if (InFmPushStore.TryTake(ref _seq, out var raw))
                {
                    _permit = default;
                    try
                    {
                        using var j = JsonDocument.Parse(raw);
                        if (j.RootElement.TryGetProperty("subq", out var s) && s.ValueKind == JsonValueKind.String && s.GetString() == Key)
                            _permit = InFmPushStore.LastPushUtc;
                    }
                    catch (JsonException) { }
                }
                return now >= _permit && (now - _permit).TotalSeconds < 5;
            }

            internal void Read(DateTime now)
            {
                Pitch.Clear(); Bench.Clear(); _seen.Clear(); _ambiguous.Clear();
                int n = LiveMatch.CopyOurMen(_buf), used = 0;
                for (int i = 0; i < n; i++)
                {
                    var p = _buf[i]; p.Name = p.Name.Trim();
                    if (!_seen.Add(p.Name)) _ambiguous.Add(p.Name);
                    if (p.On > 0) used++;
                    if (p.Red || p.SubbedOff || p.Off > 0) continue;
                    if (i < 11 || p.On > 0 || p.Rating > 0) Pitch.Add(p);
                    else _seen.Remove(p.Name); // unused reserve in a combined list
                }
                void Reserve(string name)
                {
                    name = name?.Trim();
                    if (string.IsNullOrEmpty(name) || _seen.Contains(name)) return;
                    if (Bench.Contains(name)) _ambiguous.Add(name);
                    else Bench.Add(name);
                }
                var last = SubWrite.Last;
                if (last?.Bench != null && (now - last.At).TotalSeconds < 45)
                    foreach (var name in last.Bench) Reserve(name);
                if (Bench.Count == 0)
                {
                    var m = LiveMatch.MatchNow;
                    var reserve = m == null ? null : m.mineHome ? m.hBench : m.aBench;
                    if (reserve != null) foreach (var b in reserve) Reserve(b?.name);
                    if (Bench.Count == 0) for (int i = 11; i < n; i++) Reserve(_buf[i].Name);
                }
                if (Pick != null && !Available(Pick, false)) Pick = null;
                LiveMatch.OurSubsSeen(out int left, out _stops);
                Limit = left < 0 ? 5 : Math.Min(left, 10); // existing Queue hard cap
                Tag = left < 0 ? "교체 " + used + "명" : "교체 " + left + "/5" + (_stops < 0 ? "" : " · 기회 " + _stops + "/3");
            }

            internal bool Available(string name, bool incoming)
            {
                if (name == null || _used.Contains(name) || _ambiguous.Contains(name)) return false;
                return incoming ? !_entered.Contains(name) && Bench.Contains(name) : OnPitch(name);
            }
            private bool OnPitch(string name)
            {
                foreach (var p in Pitch) if (p.Name == name) return true;
                return false;
            }
            internal bool Paired(string name)
            {
                foreach (var p in Pairs) if (p.Out == name || p.In == name) return true;
                return false;
            }
            internal void Choose(string name, bool incoming)
            {
                if (Sending || !Available(name, incoming) || Paired(name)) return;
                Message = null;
                if (Pairs.Count >= Limit) { Message = "남은 교체 수를 모두 골랐어요"; return; }
                if (!incoming) { Pick = Pick == name ? null : name; return; }
                if (Pick == null) { Message = "나갈 선수를 먼저 골라 주세요"; return; }
                if (Available(Pick, false)) Pairs.Add((Pick, name));
                Pick = null;
            }
            internal void Remove(int i)
            {
                if (!Sending && i >= 0 && i < Pairs.Count) { Pairs.RemoveAt(i); Message = null; }
            }

            internal string Block(LiveMatch.Detail m, DateTime now)
            {
                if (!Same(m) || !m.live || m.done || IsFullTimePeriod(m.period)) return "경기가 끝났어요";
                if (IsHalfTimePeriod(m.period)) return "하프타임에는 보낼 수 없어요";
                if (TacWatch.On) return "FM 전술 화면을 닫아 주세요";
                if (IsPreKick(m.time)) return "킥오프 전이에요";
                if (m.replay == "True" || m.playing == "False" || LiveHub.Flags?.Contains("\"p\":0", StringComparison.Ordinal) == true ||
                    _moved == default || now < _moved || (now - _moved).TotalSeconds > 2)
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
                Observe(m, now); Read(now);
                Message = Block(m, now);
                if (Message != null) return;
                using var state = JsonDocument.Parse(SubWrite.Status);
                if (JsonStr(state.RootElement, "state") == "queued") { Message = "다른 교체를 처리하고 있어요"; return; }
                var body = JsonSerializer.Serialize(new { subs = Pairs.Select(p => new { @out = p.Out, @in = p.In }).ToArray() });
                using var reply = JsonDocument.Parse(SubWrite.Queue(body));
                Sending = reply.RootElement.TryGetProperty("queued", out var count) && count.GetInt32() == Pairs.Count;
                _status = null; Pick = null;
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
            internal readonly List<object> Callbacks = new();
            internal VisualElement Card;
            internal Label Tag, Hint, Send, Page;
            internal int Offset;
            internal bool Thin, Ready;
            internal readonly Label[] Out = new Label[11], In = new Label[11], Wait = new Label[10], Remove = new Label[10];
        }

        private void DisposeSubQ(bool keepPlan = false)
        {
            var v = _sq; _sq = null;
            _sqPlan?.Move.Detach();
            if (!keepPlan) _sqPlan = null;
            if (v == null) return;
            _hovSets.RemoveAll(h => h.Box == v.Card);
            try { if (v.Host != null) UnityEngine.Object.Destroy(v.Host); } catch (Exception) { }
            try { if (v.Settings != null) UnityEngine.Object.Destroy(v.Settings); } catch (Exception) { }
            v.Callbacks.Clear();
        }

        private void TickSubQ()
        {
            try
            {
                if (!_sqOn || _disabled || !Plugin.PanelEnabled.Value) { DisposeSubQ(); return; }
                var live = LiveMatch.MatchNow;
                var m = live ?? LiveMatch.FullTimeNow;
                if (m == null || m.replay == "True" || _open || FmDialogOpen && !TacWatch.On)
                {
                    if (_sq != null) DisposeSubQ(true);
                    return;
                }
                if (_sqPlan == null || !_sqPlan.Same(m))
                {
                    DisposeSubQ();
                    if (live == null || LiveMatch.Ours is not { } ours || ours.Club != (m.mineHome ? m.home : m.away)) return;
                    _sqPlan = new SubQPlan(m);
                }
                var q = _sqPlan;
                if (q.Closed) return;
                // subq-lab-v1: only with 경기 중 FM 조작 on, and not on the HT / FT screens (PC be322ae9: it showed on the HT overview)
                if (live == null || !q.LabOn(DateTime.UtcNow) || IsHalfTimePeriod(m.period) || IsFullTimePeriod(m.period)) { if (_sq != null) DisposeSubQ(true); return; }
                if (_sq != null && _sq.Thin != _uiThin) DisposeSubQ(true);
                if (_sq == null) { BuildSubQ(q); q.Next = default; }
                q.Move.Tick(this, q.Key, true, () => q.Closed = true);
                if (q.Closed) { DisposeSubQ(true); return; }
                if (q.Move.Folded) return;
                var now = DateTime.UtcNow;
                q.Observe(m, now);
                if (now >= q.Next)
                {
                    q.Next = now.AddSeconds(1);
                    if (live != null) q.Read(now);
                    q.Poll();
                    DrawSubQ(q, m, now);
                }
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
            const float width = 418f;
            var v = _sq = new SubQView { Thin = _uiThin };
            var (host, root, _) = CreateDocument(OwnName + "InFmSubQ", 2.44f, out var own);
            v.Host = host; v.Settings = own; root.pickingMode = PickingMode.Ignore;
            var t = InFmLook.MukWeb;
            var holder = new VisualElement { pickingMode = PickingMode.Ignore };
            holder.style.position = Position.Absolute;
            var card = v.Card = new VisualElement { pickingMode = PickingMode.Position };
            card.style.width = new StyleLength(width); card.style.backgroundColor = new StyleColor(t.Bg);
            card.style.borderLeftWidth = new StyleFloat(4f); card.style.borderLeftColor = new StyleColor(t.ResolveClubEdge(TryGetOurClubColor()));
            Pad(card, 8f, 6f); Round(card, 7f);
            var body = new VisualElement { pickingMode = PickingMode.Ignore };
            card.Add(q.Move.BuildHandleBar(this, holder, card, t, "선수 교체", false, CentreX(width), 300f, width,   // subq-place-v1 (PC ce9451ef: sat on the pp board) → centre, below the bar
               
                folded => { body.style.display = folded ? DisplayStyle.None : DisplayStyle.Flex; q.Next = default; }));
            card.Add(body); holder.Add(card); root.Add(holder);

            Label Cell(VisualElement row, string initial, float w, Color color, Action click = null)
            {
                var l = GoalLabel(initial, FloorPx(13f), color, true);
                l.style.width = new StyleLength(w); l.style.height = new StyleLength(22f);
                l.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleLeft);
                l.style.paddingLeft = new StyleLength(4f);
                l.style.borderBottomWidth = new StyleFloat(1f); l.style.borderBottomColor = new StyleColor(t.Divider);
                if (click != null)
                {
                    l.pickingMode = PickingMode.Position;
                    var cb = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(new Action<PointerDownEvent>(ev =>
                    {
                        try
                        {
                            if (ev.button != 0 || _sq != v || q.Closed || q.Move.Folded || _open || _disabled ||
                                !_sqOn || !Plugin.PanelEnabled.Value || !GameHasFocus()) return;
                            var m = LiveMatch.MatchNow ?? LiveMatch.FullTimeNow;
                            if (!q.Same(m)) return;
                            click(); DrawSubQ(q, m, DateTime.UtcNow);
                        }
                        catch (Exception ex) { SubQError(ex); }
                    }));
                    l.RegisterCallback(cb, TrickleDown.TrickleDown);
                    v.Callbacks.Add(cb);
                }
                row.Add(l);
                return l;
            }
            VisualElement Row() { var r = MakeFtRow(); body.Add(r); return r; }
            var title = Row();
            Cell(title, "선수 교체", 100f, t.Text);
            v.Tag = Cell(title, "", 220f, t.Accent);
            var columns = Row();
            Cell(columns, "나갈 선수     체력 · 평점", 232f, t.Dim);
            Cell(columns, "들어갈 선수", 100f, t.Dim);
            v.Page = Cell(columns, "", 66f, t.Accent, () => v.Offset = v.Offset + 11 < q.Bench.Count ? v.Offset + 11 : 0);
            for (int i = 0; i < 11; i++)
            {
                int at = i;
                var r = Row();
                v.Out[i] = Cell(r, "", 232f, t.Text, () => { if (at < q.Pitch.Count) q.Choose(q.Pitch[at].Name, false); });
                v.In[i] = Cell(r, "", 166f, t.Text, () => { if (at + v.Offset < q.Bench.Count) q.Choose(q.Bench[at + v.Offset], true); });
            }
            Cell(Row(), "교체 대기", 398f, t.Accent);
            for (int i = 0; i < v.Wait.Length; i++)
            {
                int at = i;
                var r = Row();
                v.Wait[i] = Cell(r, "", 364f, t.Text);
                v.Remove[i] = Cell(r, "×", 34f, t.Dim, () => q.Remove(at));
                r.style.display = DisplayStyle.None;
            }
            v.Hint = Cell(Row(), "", 398f, t.Dim);
            v.Send = Cell(Row(), "", 398f, t.Text, () => { if (v.Ready) q.Send(DateTime.UtcNow); });
            v.Send.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            v.Send.style.height = new StyleLength(30f); Round(v.Send, 4f);
            v.Send.style.backgroundColor = new StyleColor(t.Border);
        }

        private void DrawSubQ(SubQPlan q, LiveMatch.Detail m, DateTime now)
        {
            var v = _sq;
            var t = InFmLook.MukWeb;
            static void Put(Label l, string text) { if (l.text != text) l.text = text; }
            static string Pos(string name) => LiveHub.PosByName(name) ?? "–";
            void Player(Label l, string name, string value, bool incoming)
            {
                bool selected = name != null && name == q.Pick, dim = name != null && (q.Paired(name) || !q.Available(name, incoming));
                Put(l, (selected ? "› " : dim ? "· " : "") + value);
                var color = selected ? t.Accent : dim ? t.Dim : t.Text;
                if (l.style.color.value != color) l.style.color = new StyleColor(color);
            }
            Put(v.Tag, q.Tag ?? "");
            if (v.Offset >= q.Bench.Count) v.Offset = 0;
            Put(v.Page, q.Bench.Count > 11 ? (1 + v.Offset / 11) + "/" + ((q.Bench.Count + 10) / 11) + " ›" : "");
            for (int i = 0; i < 11; i++)
            {
                var p = i < q.Pitch.Count ? q.Pitch[i] : default;
                string name = p.Name;
                string cond = p.Cond > 0 ? p.Cond + "%" : "–";
                string rating = p.Rating > 0 ? p.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "–";
                Player(v.Out[i], name, name == null ? "" : Pos(name) + "  " + PpName(name) + "  " + cond + "  " + rating, false);
                string b = v.Offset + i < q.Bench.Count ? q.Bench[v.Offset + i] : null;
                Player(v.In[i], b, b == null ? "" : Pos(b) + "  " + PpName(b), true);
            }
            for (int i = 0; i < v.Wait.Length; i++)
            {
                bool show = i < q.Pairs.Count;
                var r = v.Wait[i].parent;
                var display = show ? DisplayStyle.Flex : DisplayStyle.None;
                if (r.style.display != display) r.style.display = new StyleEnum<DisplayStyle>(display);
                if (!show) continue;
                var pair = q.Pairs[i];
                Put(v.Wait[i], PpName(pair.Out) + "  ↔  " + PpName(pair.In));
                Put(v.Remove[i], q.Sending ? "" : "×");
            }
            string block = q.Sending ? null : q.Block(m, now);
            bool ready = !q.Sending && block == null && q.Pairs.Count > 0;
            if (ready != v.Ready)
            {
                v.Ready = ready;
                v.Send.style.backgroundColor = new StyleColor(ready ? t.Accent : t.Border);
                v.Send.style.color = new StyleColor(ready ? t.Bg : t.Text);
            }
            Put(v.Send, "보내기 (" + q.Pairs.Count + "명)");
            if (block != null && q.Message != null && (q.Message.StartsWith("들어감", StringComparison.Ordinal) || q.Message.StartsWith("교체 실패", StringComparison.Ordinal)))
                block = q.Message + " · " + block;
            Put(v.Hint, block ?? q.Message ?? (q.Pick != null ? PpName(q.Pick) + " ↔ 들어갈 선수를 골라 주세요" :
                q.Pairs.Count > 0 ? "한 번에 보낼 교체 명단을 확인해 주세요" : "나갈 선수를 먼저 골라 주세요"));
        }
    }
}
