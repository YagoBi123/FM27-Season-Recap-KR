using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>
    /// office-v1 감독실: the only place that decides whether Yagobi may act on FM. The page sends a request id and one of a few
    /// named actions; permission, the single lock, tickets, the check right before sending and the check afterwards live here.
    /// Nothing here touches the game: IGame (OfficeGame in the plug-in, a fake one in the tests) looks and sends.
    ///   - observe only by default; 진행 한 번 / 조건부 진행 / 선발 한 자리 are separate permissions, each off until the manager turns it on
    ///     for this session, and only offered when it was verified for this exact FM version (or a test kit names it).
    ///   - one command at a time, no queue, no automatic retry; an answer that never comes = "unconfirmed", which blocks
    ///     everything until the manager asks to look again.
    ///   - it never submits a line-up, signs, sells, answers or plays a match.
    /// Post/Status run on the HTTP threads, Tick on the game's main thread.
    /// </summary>
    internal sealed class FmControl
    {
        // ── what the game side gives ───────────────────────────────────────
        internal sealed class Seen
        {
            public string Scope, Date, State, Task, Window;   // Scope = career|club of the loaded save
            public bool Processing, TeamSelection, Live;
            public bool Front;            // FM or Yagobi is the window in front (another app = false)
            public bool Auto;             // FM's own auto-continue timer is on (FM 환경 설정): it presses 계속 by itself
            public int? Unread;           // unread FM messages, null = not readable
            public string NextMatch;      // date of our next match, null = unknown
            public string Match;          // date|opponent of that match, null = unknown
        }

        internal sealed class Man { public int Slot; public long Id; public string Name, Roles; }

        internal sealed class Lineup
        {
            public string Tactic, Match;
            public List<Man> Men = new();   // 0–10 the eleven, 11+ the bench, in FM's own order
            public bool Whole => !string.IsNullOrEmpty(Tactic) && Men.Count(m => m.Slot <= 10) == 11 && Men.All(m => m.Id > 0) && Men.Select(m => m.Id).Distinct().Count() == Men.Count
                && Men.Select(m => m.Slot).Distinct().Count() == Men.Count;
            public string Key => Tactic + "#" + Match + "#" + string.Join(";", Men.OrderBy(m => m.Slot).Select(m => m.Slot + ":" + m.Id + ":" + (m.Slot <= 10 ? m.Roles : "")));
        }

        internal interface IGame
        {
            Seen Look();                                        // null = the save or its values cannot be read now
            bool Press(out string why);                         // FM's own continue, exactly once
            void MarkNews();                                    // from here on News() counts as new
            Dictionary<string, bool> News(out string text);     // injury · target · scout · offer · ask since the mark; null = not known yet
            void ReadLineup();                                  // starts one read
            bool LineupReady(out Lineup lineup);                // true once it ended (null = could not be read whole)
            bool Swap(Lineup now, int slot, long inId, out string why); // one starter and one bench man, no submit
        }

        // ── limits ─────────────────────────────────────────────────────────
        internal const int MaxRunSteps = 5, MaxRunMs = 60_000, StaleMs = 3_000, QuietMs = 20_000, BusyMs = 180_000, TicketMs = 15_000, LostMs = 5_000, LineupMs = 10_000, SettleMs = 1_500, RollMs = 60_000, MailMs = 2_500, MaxMail = 20;
        internal static readonly string[] Caps = { "step", "until", "swap" };
        internal static readonly string[] StopKinds = { "injury", "target", "scout", "offer", "ask" };

        /// <summary>"FM version|action" pairs that were checked in a real game (2026-12-26, four checks). Another FM version stays off until it is checked too; each action still needs the manager's own switch.</summary>
        internal static readonly HashSet<string> Verified = new(StringComparer.Ordinal) { "27.2.1.2536568|step", "27.2.1.2536568|until", "27.2.1.2536568|swap" };

        private enum Stage { Idle, StepCheck, StepWait, News, LineupRead, SwapRead, SwapSettle, SwapBack }
        private sealed class Request { public string Op, Id, Scope, Ticket; public long At; }
        private sealed class Ticket { public string Id, Key; public int Slot; public long Out, In, Until; }
        private sealed class Run { public string Target; public HashSet<string> Stops; public int Max, N; public long Until; }

        private readonly object _gate = new();
        private readonly Func<long> _now;
        private readonly string _version;
        private readonly HashSet<string> _test;
        private readonly HashSet<string> _on = new(StringComparer.Ordinal);
        private readonly HashSet<string> _used = new(StringComparer.Ordinal);
        private readonly Queue<string> _usedOrder = new();
        private readonly List<string> _log = new();
        private string _session, _scope, _unconfirmed, _lastId, _lastKind, _lastResult, _lastText;
        private long _seq, _lastAt, _seenAt, _polledAt, _waitAt, _busyAt, _lineupAt, _lookAt;
        private int _stepNo, _sent;
        private bool _stop, _processed;
        private Stage _stage;
        private Request _req;
        private Ticket _ticket;
        private Run _run;
        private Seen _seen, _before;
        private Lineup _lineup, _swapFrom;
        private string _restDate, _restText;     // where our step ended: FM may go on from there by itself
        private long _restUntil;
        private bool _rolls, _rolledNow;
        private int _mail;
        private bool _swapSent;

        /// <summary>Another writer of FM's continue is at work (the older ▶ 진행 lab): the two never overlap.</summary>
        internal Func<bool> Other = () => false;

        internal FmControl(Func<long> now, string version, IEnumerable<string> test = null)
        {
            _now = now; _version = version ?? "";
            _test = new HashSet<string>((test ?? Array.Empty<string>()).Where(t => Caps.Contains(t)), StringComparer.Ordinal);
        }

        internal bool Busy { get { lock (_gate) return _stage != Stage.Idle || _req != null; } }
        internal int Sent => _sent;

        // ── from FM's own state names to what the manager can do ───────────
        internal static string PhaseOf(Seen s)
        {
            if (s == null) return "unknown";
            if (s.Live) return "match";
            if (s.Processing) return "busy";
            if (!string.IsNullOrEmpty(s.Task)) return "decision";
            if (Page(s.State)) return s.TeamSelection ? "lineup" : "ready";
            switch (s.State)
            {
                case "CanContinue": case "Messages": case "NextUnreadMessage": case "Portal": return s.TeamSelection ? "lineup" : "ready";
                case "SubmitTeam": case "TeamNews": case "Tactics": return "lineup";
                case "Processing": case "Waiting": case "Saving": return "busy";
                case "NeedAction": case "NeedHumanManager": case "NeedHumanManagerAndSaving": case "AddingHumanManager":
                case "SquadNumbers": case "PenaltyTakers": case "PressConference": case "TeamTalk": case "FullTimeTeamTalk": case "TunnelInterview": case "OnHoliday": return "decision";
                case "Match": case "MatchLoading": case "StepOntoThePitch": case "WarmUp": case "SecondHalf": case "ExtraTime": case "Penalties":
                case "LeaveMatch": case "PostMatchReaction": case "FullTimeMatchReport": case "AttendMatch": case "LatestScores": return "match";
                default: return "unknown";   // a state FM never showed before is not guessed at
            }
        }

        internal const string EveAuto = "FM 자동 진행이 켜져 있어서 경기 전날에 멈출 수 없어요. FM 환경 설정 › 게임 플레이 › 자동 진행을 '사용 안 함'으로 바꾸면 쓸 수 있어요";

        internal const string Strange = "야고비가 처음 보는 FM 단추예요. FM에서 한 번 눌러 주세요";

        /// <summary>FM's button names a screen to look at next (오늘의 경기 일정 …): nothing to answer, a press shows it and the date stays.</summary>
        internal static bool Page(string state) => state is "Fixtures" or "Results" or "NewsAggregator" or "Training" or "CompetitionHub" or "TransferHub" or "ManagerVacancies"
            or "AroundTheWorld" or "NewsForYou" or "CompetitionOverview" or "DataHub" or "YouthSetup";
        internal static bool Mail(string state) => state == "Messages" || state == "NextUnreadMessage" || state == "Portal";

        private static string Why(string phase, Seen s) => phase switch
        {
            "match" => "경기가 시작됐어요",
            "decision" => string.IsNullOrEmpty(s?.Task) ? "FM이 답을 기다려요" : "FM이 답을 기다려요: " + s.Task,
            "lineup" => "FM이 선발 명단을 기다려요",
            "busy" => "FM이 처리하고 있어요",
            "unknown" => s?.State == null ? "FM 화면 상태를 확인하지 못했어요" : Strange,
            _ => null,
        };

        /// <summary>False when the check at start found that this FM no longer has a part the action needs.</summary>
        internal Func<string, bool> Works = _ => true;
        private bool Offered(string cap) => Works(cap) && (Verified.Contains(_version + "|" + cap) || _test.Contains(cap));
        private bool Allowed(string cap) => Offered(cap) && _on.Contains(cap);

        // ── requests ───────────────────────────────────────────────────────
        internal string Post(string body)
        {
            JsonElement r;
            try
            {
                using var doc = JsonDocument.Parse(string.IsNullOrWhiteSpace(body) ? "{}" : body);
                if (doc.RootElement.ValueKind != JsonValueKind.Object) return No("형식이 잘못됐어요");
                r = doc.RootElement.Clone();
            }
            catch (Exception) { return No("형식이 잘못됐어요"); }
            string op = S(r, "op"), id = S(r, "id");
            lock (_gate)
            {
                if (op == "hello")
                {
                    // A new page is a new connection: it starts with nothing allowed, and a run of the old page ends.
                    _session = Guid.NewGuid().ToString("N"); _on.Clear(); _ticket = null; _lineup = null; _req = null; _run = null; _stop = _stage != Stage.Idle; _polledAt = _now();
                    return Json(true, null, ",\"session\":" + Q(_session));
                }
                if (op == "stop")
                {
                    // Always taken, also from an older page. What was already sent is not called back, only what would follow.
                    _stop = true; _req = null; _ticket = null; Note("중지 요청");
                    return Json(true, null);
                }
                if (_session == null || S(r, "session") != _session) return No("연결이 바뀌었어요. 다시 열어 주세요");
                _polledAt = _now();
                if (op == "allow")
                {
                    string cap = S(r, "cap"); bool on = r.TryGetProperty("on", out var v) && v.ValueKind == JsonValueKind.True;
                    if (!Caps.Contains(cap)) return No("없는 권한이에요");
                    if (!on) { _on.Remove(cap); if (cap == "until") _run = null; return Json(true, null); }
                    if (!Offered(cap)) return No("이 FM 버전에서는 아직 확인 전이라 켤 수 없어요");
                    _on.Add(cap); return Json(true, null);
                }
                if (op == "resync")
                {
                    if (_stage != Stage.Idle || _req != null) return No("아직 응답을 기다리고 있어요");
                    if (_seen == null || _now() - _seenAt > StaleMs) return No("FM 화면을 아직 못 읽었어요");
                    _unconfirmed = null; _scope = _seen.Scope; _lineup = null; _ticket = null; Note("다시 확인"); return Json(true, null);
                }
                if (op != "step" && op != "until" && op != "lineup" && op != "ticket" && op != "swap") return No("없는 동작이에요");
                if (string.IsNullOrWhiteSpace(id) || id.Length > 80) return No("요청 번호가 없어요");
                if (_used.Contains(id)) return No("이미 처리한 요청이에요");
                if (_unconfirmed != null && op != "lineup") return No("지난 요청의 결과를 아직 확인하지 못했어요");
                if (_stage != Stage.Idle || _req != null || Other()) return No("다른 요청을 처리하고 있어요");
                string gate = op == "step" ? "step" : op == "until" ? "until" : op == "lineup" ? null : "swap";
                if (gate != null && !Allowed(gate)) return No(Offered(gate) ? "이 조작이 꺼져 있어요" : "이 FM 버전에서는 아직 확인 전이에요. FM에서 직접 해 주세요");
                if (_seen == null || _now() - _seenAt > StaleMs) return No("FM 화면을 아직 못 읽었어요");
                if (_seen.Live) return No("경기 중이에요");

                if (op == "ticket")
                {
                    if (_lineup == null || _now() - _lineupAt > MaxRunMs) return No("명단을 다시 읽어 주세요");
                    int slot = r.TryGetProperty("slot", out var sv) && sv.TryGetInt32(out int si) ? si : -1;
                    long inId = L(r, "in"), outId = L(r, "out");
                    var off = _lineup.Men.FirstOrDefault(m => m.Slot == slot && slot <= 10 && slot >= 0); var on = _lineup.Men.FirstOrDefault(m => m.Id == inId);
                    if (S(r, "key") != Tag(_lineup.Key) || off == null || off.Id != outId) return No("명단이 바뀌었어요. 다시 비교해 주세요");
                    if (inId == outId) return No("이미 같은 선수예요");
                    if (on == null || on.Slot <= 10) return No("지금 벤치에 있는 선수만 바꿀 수 있어요");
                    Use(id);
                    _ticket = new Ticket { Id = Guid.NewGuid().ToString("N"), Key = _lineup.Key, Slot = slot, Out = outId, In = inId, Until = _now() + TicketMs };
                    return Json(true, null, ",\"ticket\":" + Q(_ticket.Id) + ",\"ticketMs\":" + TicketMs);
                }
                Run run = null;
                if (op == "until")
                {
                    string target = S(r, "target"); if (target != "eve" && target != "matchday" && target != "news") return No("목표를 골라 주세요");
                    if (target == "eve" && _seen.Auto) return No(EveAuto);     // the timer would go past it
                    var stops = new HashSet<string>(StringComparer.Ordinal) { "ask" };
                    if (r.TryGetProperty("stops", out var sl) && sl.ValueKind == JsonValueKind.Array)
                        foreach (var x in sl.EnumerateArray()) { string k = x.ValueKind == JsonValueKind.String ? x.GetString() : null; if (!StopKinds.Contains(k)) return No("모르는 멈춤 조건이에요"); stops.Add(k); }
                    run = new Run { Target = target, Stops = stops, Max = Math.Clamp((int)Math.Min(L(r, "max", MaxRunSteps), 1000), 1, MaxRunSteps), Until = _now() + Math.Clamp(L(r, "ms", MaxRunMs), 1_000, MaxRunMs) };
                    string bad = RunStop(_seen, run, null); if (bad != null) return No(bad);
                }
                if (op == "swap" && (_ticket == null || S(r, "ticket") != _ticket.Id || _now() > _ticket.Until)) { _ticket = null; return No("확인 시간이 지났어요. 다시 비교해 주세요"); }
                Use(id); _stop = false; _run = run; _restDate = null; _mail = 0;
                _req = new Request { Op = op, Id = id, Scope = _seen.Scope, Ticket = S(r, "ticket"), At = _now() };
                Last(id, op, "sent", op == "lineup" ? "명단을 읽고 있어요" : "FM에 보내기 전에 확인하고 있어요");
                return Json(true, null);
            }
        }

        private void Use(string id) { _used.Add(id); _usedOrder.Enqueue(id); while (_usedOrder.Count > 500) _used.Remove(_usedOrder.Dequeue()); }

        /// <summary>The page is open and asking (nothing is looked at for a closed page).</summary>
        internal string Status() { lock (_gate) { _polledAt = _now(); return Json(true, null); } }
        internal bool Wanted { get { lock (_gate) return _stage != Stage.Idle || _req != null || _session != null && _now() - _polledAt < 12_000; } }

        // ── main thread ────────────────────────────────────────────────────
        internal void Tick(IGame game)
        {
            lock (_gate)
            {
                long now = _now();
                if (now - _lookAt < 90 || _stage == Stage.Idle && _req == null && (_session == null || now - _polledAt > 12_000 || now - _lookAt < 700)) return;
                _lookAt = now;
                Seen s = null; try { s = game.Look(); } catch (Exception) { }
                if (s != null && _seen != null && s.Scope == _seen.Scope && string.CompareOrdinal(s.Date, _seen.Date) < 0) { _seen = s; _seenAt = now; Lose("다른 저장으로 바뀌었어요"); return; }   // the date never goes back in one save
                if (s != null) { _seen = s; _seenAt = now; }
                if (s != null && _scope != null && s.Scope != _scope) { Lose("다른 커리어로 바뀌었어요"); _scope = s.Scope; return; }
                if (s != null) _scope ??= s.Scope;
                if (s != null) Rolled(s, now);

                // Something may already have been sent: no answer for a while = unconfirmed, never a second try.
                bool sent = _stage == Stage.StepWait || _swapSent;
                if (s == null) { if (now - _seenAt > LostMs && (_stage != Stage.Idle || _req != null)) { if (sent) Unsure("FM 연결이 끊겨서 결과를 확인하지 못했어요"); else Finish("dropped", "FM 연결이 끊겨서 보내지 않았어요"); } return; }
                if (_stop && !sent && (_stage != Stage.Idle || _req != null || _run != null)) { Finish("stopped", _run != null && _run.N > 0 ? _run.N + "번 진행하고 멈췄어요" : "보내기 전에 멈췄어요"); return; }
                if (s.Live && !sent && (_stage != Stage.Idle || _req != null)) { Finish("dropped", "경기가 시작돼서 멈췄어요"); return; }

                if (_req != null && _stage == Stage.Idle)
                {
                    var q = _req; _req = null;
                    if (now - q.At > StaleMs || q.Scope != s.Scope) { Finish("dropped", "화면이 바뀌어 보내지 않았어요"); return; }
                    if (q.Op == "lineup") { _lineup = null; _waitAt = now; game.ReadLineup(); _stage = Stage.LineupRead; return; }
                    if (q.Op == "swap") { _waitAt = now; _swapSent = false; string no = SwapStop(s); if (no != null) { Finish("dropped", no); return; } game.ReadLineup(); _stage = Stage.SwapRead; return; }
                    _stage = Stage.StepCheck;
                }
                switch (_stage)
                {
                    case Stage.StepCheck: StepCheck(game, s, now); break;
                    case Stage.StepWait: StepWait(s, now); break;
                    case Stage.News: News(game, s, now); break;
                    case Stage.LineupRead: LineupRead(game, now); break;
                    case Stage.SwapRead: SwapRead(game, s, now); break;
                    case Stage.SwapSettle: if (now - _waitAt >= SettleMs) { _waitAt = now; game.ReadLineup(); _stage = Stage.SwapBack; } break;
                    case Stage.SwapBack: SwapBack(game, now); break;
                }
            }
        }

        private void StepCheck(IGame game, Seen s, long now)
        {
            string phase = PhaseOf(s);
            if (phase != "ready") { Finish("stopped", Why(phase, s)); return; }
            if (!s.Front) { Finish("dropped", "다른 창이 앞에 있어서 보내지 않았어요"); return; }
            if (!Allowed(_run != null ? "until" : "step")) { Finish("dropped", "조작이 꺼져 있어요"); return; }
            if (Other()) { Finish("dropped", "다른 진행이 실행 중이라 보내지 않았어요"); return; }
            if (_run != null) { string bad = RunStop(s, _run, null); if (bad != null) { Finish(_run.N > 0 ? "arrived" : "dropped", bad); return; } game.MarkNews(); }
            _before = s; _processed = false; _waitAt = _busyAt = now; _restDate = null;
            _sent++; _stage = Stage.StepWait;     // counted before the call: a call that throws may still have reached FM
            bool ok; string why; try { ok = game.Press(out why); } catch (Exception e) { ok = false; why = e.GetType().Name; Note("진행 오류 " + why); Unsure("FM에 보낸 결과를 확인하지 못했어요"); return; }
            if (!ok) { _sent--; Finish("failed", why ?? "FM 진행 버튼을 찾지 못했어요"); return; }
            Last(_lastId, _lastKind, "waiting", "FM 응답을 기다리고 있어요");
        }

        private void StepWait(Seen s, long now)
        {
            if (s.Processing || s.State == "Processing" || s.State == "Waiting" || s.State == "Saving") { _processed = true; _busyAt = now; if (now - _waitAt > BusyMs) Unsure("FM 처리가 너무 오래 걸려요. 결과를 확인하지 못했어요"); return; }
            string phase = PhaseOf(s);
            // Proof = a new game date, another named FM screen, a required answer or one unread message fewer. A redraw or the clock is none.
            // FM's button says 메시지 while unread mail waits: a press opens the next message and the date stays (real game, 2026-12-26).
            bool page = Page(_before.State);
            if ((page || Mail(_before.State)) && phase == "ready" && (s.Date == null || s.Date == _before.Date) && (s.State != _before.State || now - _waitAt >= MailMs))
            {
                Note(page ? _before.State == "Fixtures" ? "경기 일정 화면 넘김" : "FM이 보여 준 화면 넘김" : "안 읽은 메시지 넘김"); _waitAt = now;
                if (_run == null) { _restDate = s.Date; _restUntil = now + RollMs; Finish("done", page ? "FM이 볼 화면을 먼저 보여 줘요. 날짜는 그대로예요" : "FM이 안 읽은 메시지를 먼저 보여 줘요. 날짜는 그대로예요"); }
                else if (_stop) Finish("stopped", "메시지를 보다가 멈췄어요");
                else if (++_mail > MaxMail) Finish("stopped", "안 읽은 메시지가 많아서 멈췄어요. FM에서 확인해 주세요");
                else _stage = Stage.News;
                return;
            }
            // Another state of a name never seen before, standing still: FM did answer, only what it shows is not known here (real game 2026-12-26).
            if (phase == "unknown" && s.State != null && s.State != _before.State && s.Date == _before.Date && now - Math.Max(_waitAt, _busyAt) >= MailMs)
            { _stepNo++; Note("모르는 상태 " + s.State); _restDate = s.Date; _restUntil = now + RollMs; Finish("stopped", Strange); return; }
            bool moved = s.Date != null && s.Date != _before.Date, shown = s.State != null && s.State != _before.State && phase != "unknown" || !string.IsNullOrEmpty(s.Task) && s.Task != _before.Task || s.TeamSelection && !_before.TeamSelection,
                mail = s.Unread is int u && _before.Unread is int b && u != b;
            if (!moved && !shown && !mail && phase != "match") { if (now - Math.Max(_waitAt, _busyAt) > QuietMs) Unsure("FM이 바뀌었는지 확인하지 못했어요"); return; }
            _stepNo++; string text = moved ? "하루 진행 확인 · " + s.Date : phase == "match" ? "경기 화면으로 넘어갔어요" : phase == "ready" ? "FM 화면이 넘어갔어요" : Why(phase, s);
            Note(text); _restDate = s.Date; _restUntil = now + RollMs;
            if (_run == null) { Finish("done", text); return; }
            _run.N++; _waitAt = now;
            if (_stop) { Finish("stopped", _run.N + "번 진행하고 멈췄어요"); return; }
            if (phase != "ready") { Finish("arrived", Why(phase, s)); return; }
            _stage = Stage.News;
        }

        // Between two steps every condition is asked again from the start. A condition that cannot be read stops the run.
        private void News(IGame game, Seen s, long now)
        {
            string phase = PhaseOf(s);
            if (phase == "busy") { if (now - _waitAt > BusyMs) Finish("stopped", "FM 처리가 너무 오래 걸려서 멈췄어요"); return; }     // FM went on by itself: wait for it, press nothing
            if (phase != "ready") { Finish("arrived", Why(phase, s)); return; }
            var news = game.News(out string text);
            if (news == null) { if (now - _waitAt > LineupMs || now > _run.Until) Finish("stopped", "새 소식을 확인하지 못해서 멈췄어요"); return; }
            string bad = RunStop(s, _run, news); if (bad != null) { Finish("arrived", bad + (text != null && news.Any(n => n.Value && _run.Stops.Contains(n.Key)) ? " · 새 소식: " + text : "")); return; }
            _stage = Stage.StepCheck;
        }

        private string RunStop(Seen s, Run run, Dictionary<string, bool> news)
        {
            string phase = PhaseOf(s); if (phase != "ready") return Why(phase, s);
            if (!s.Front) return "다른 창이 앞에 있어서 멈췄어요";
            if (run.Target != "news")
            {
                if (s.NextMatch == null || s.Date == null) return "다음 경기 날짜를 확인하지 못했어요";
                if (!DateTime.TryParse(s.NextMatch, out var m) || !DateTime.TryParse(s.Date, out var d)) return "게임 날짜를 확인하지 못했어요";
                if (run.Target == "eve" && d.Date >= m.Date) return run.N > 0 ? "FM이 경기 전날을 지나쳐서 멈췄어요" : "이미 경기 날이에요";
                if (d.Date >= (run.Target == "eve" ? m.Date.AddDays(-1) : m.Date)) return run.Target == "eve" ? "경기 전날이에요" : "경기 날이에요";
            }
            if (news != null) foreach (var k in run.Stops) { if (!news.TryGetValue(k, out bool hit)) return "멈춤 조건을 확인하지 못했어요"; if (hit) return k switch { "injury" => "부상 소식으로 멈췄어요", "target" => "관심 선수 소식으로 멈췄어요", "scout" => "스카우트 보고로 멈췄어요", "offer" => "이적 제안으로 멈췄어요", _ => "확인할 안건으로 멈췄어요" }; }
            if (run.N >= run.Max) return run.Max + "번까지 진행하고 멈췄어요";
            if (_now() >= run.Until) return "정한 시간이 끝나서 멈췄어요";
            return null;
        }

        private void LineupRead(IGame game, long now)
        {
            if (!game.LineupReady(out var l)) { if (now - _waitAt > LineupMs) Finish("failed", "FM 명단을 읽지 못했어요"); return; }
            if (l == null || !l.Whole) { Finish("failed", "선발 11명과 벤치를 모두 확인하지 못했어요"); return; }
            _lineup = l; _lineupAt = now; Finish("done", "FM 명단을 읽었어요");
        }

        private string SwapStop(Seen s)
        {
            string phase = PhaseOf(s);
            if (phase != "lineup") return phase == "ready" ? "FM이 선발 명단 단계가 아니에요. FM에서 직접 바꿔 주세요" : Why(phase, s);
            if (!s.Front) return "다른 창이 앞에 있어서 보내지 않았어요";
            return !Allowed("swap") ? "조작이 꺼져 있어요" : Other() ? "다른 요청을 처리하고 있어요" : null;
        }

        private void SwapRead(IGame game, Seen s, long now)
        {
            if (!game.LineupReady(out var l)) { if (now - _waitAt > LineupMs) Finish("dropped", "FM 명단을 다시 읽지 못해서 보내지 않았어요"); return; }
            var t = _ticket; _ticket = null;      // used up here, whatever happens next
            string no = SwapStop(s);
            if (t == null || now > t.Until) no ??= "확인 시간이 지나서 보내지 않았어요";
            else if (l == null || !l.Whole || l.Key != t.Key) no ??= "명단이나 전술이 바뀌어서 보내지 않았어요";
            if (no != null) { Finish("dropped", no); return; }
            _swapFrom = l; _lineup = null; _swap = (t.Slot, t.Out, t.In); _waitAt = now; _sent++; _swapSent = true; _stage = Stage.SwapSettle;
            bool ok; string why; try { ok = game.Swap(l, t.Slot, t.In, out why); } catch (Exception e) { Note("명단 오류 " + e.GetType().Name); Unsure("명단을 보낸 결과를 확인하지 못했어요"); return; }
            if (!ok) { _sent--; Finish("failed", why ?? "이 화면에서는 명단을 바꿀 수 없어요"); }
        }

        private (int Slot, long Out, long In) _swap;
        private void SwapBack(IGame game, long now)
        {
            if (!game.LineupReady(out var l)) { if (now - _waitAt > LineupMs) Unsure("바뀐 명단을 확인하지 못했어요"); return; }
            if (l == null || !l.Whole) { Unsure("바뀐 명단을 확인하지 못했어요"); return; }
            _lineup = l; _lineupAt = now; string r = Reconcile(_swapFrom, l, _swap.Slot, _swap.In);
            Finish(r, r == "VERIFIED_DRAFT" ? "명단 편집 확인 · 제출 대기" : r == "UNCHANGED" ? "변경 미확인" : "직접 확인 필요");
        }

        /// <summary>Exactly one starter and one bench man traded places and nothing else moved, or it is not called a success.</summary>
        internal static string Reconcile(Lineup before, Lineup after, int slot, long inId)
        {
            if (before == null || after == null || before.Tactic != after.Tactic || before.Match != after.Match) return "REVIEW";
            if (before.Key == after.Key) return "UNCHANGED";
            var off = before.Men.First(m => m.Slot == slot); var on = before.Men.First(m => m.Id == inId);
            var want = new Lineup { Tactic = before.Tactic, Match = before.Match };
            foreach (var m in before.Men) want.Men.Add(m == off ? new Man { Slot = slot, Id = on.Id, Roles = off.Roles } : m == on ? new Man { Slot = on.Slot, Id = off.Id } : m);
            return want.Key == after.Key ? "VERIFIED_DRAFT" : "REVIEW";
        }

        /// <summary>
        /// Seen in the real game (27.2.1, 2026-12-26): after one press of 계속 FM rested for some seconds and then went on
        /// by itself to the team selection of the next day, with our button and with a plain Space alike. It cannot be
        /// called back from here, so it is watched and said.
        /// </summary>
        private void Rolled(Seen s, long now)
        {
            if (_restDate == null || _stage != Stage.Idle || _req != null) return;
            if (now > _restUntil || s.Live)
            {
                if (!_rolledNow && !s.Live && now - _restUntil < 5_000 && PhaseOf(s) == "ready") _rolls = false;     // it stood still for the whole minute: the setting is off now
                _restDate = null; return;
            }
            if (s.Date == null || string.CompareOrdinal(s.Date, _restDate) <= 0) return;
            if (_restText == null) return;
            _rolls = _rolledNow = true; _restDate = s.Date; string text = _restText + " · 그 뒤 FM이 " + s.Date + "까지 더 넘어갔어요";
            Last(_lastId, _lastKind, _lastKind == "until" ? "rolled" : _lastResult, text); Note(text);
        }

        // ── ends ───────────────────────────────────────────────────────────
        private void Finish(string result, string text) { _restText = _lastKind == "step" || _lastKind == "until" ? text : null; _rolledNow = false; Last(_lastId, _lastKind, result, text); Note(Say(_lastKind) + " · " + Say(result) + " · " + text); _stage = Stage.Idle; _req = null; _run = null; _stop = false; _swapSent = false; if (result == "dropped") _ticket = null; }
        /// <summary>The words of the log the manager reads.</summary>
        private static string Say(string k) => k switch
        {
            "step" => "진행 한 번", "until" => "조건부 진행", "lineup" => "명단 읽기", "swap" => "선발 교환",
            "done" => "완료", "arrived" => "멈출 곳 도착", "stopped" => "멈춤", "dropped" => "보내지 않음", "failed" => "실패", "unconfirmed" => "확인 못 함",
            "VERIFIED_DRAFT" => "확인됨", "UNCHANGED" => "바뀌지 않음", "REVIEW" => "직접 확인 필요", _ => k ?? "",
        };
        private void Unsure(string text) { _unconfirmed = text; Finish("unconfirmed", text); }
        private void Lose(string text) { bool sent = _stage == Stage.StepWait || _swapSent, was = _stage != Stage.Idle || _req != null; _session = null; _on.Clear(); _ticket = null; _lineup = null; _restDate = null; if (sent) Unsure(text); else if (was) Finish("dropped", text); }
        private void Last(string id, string kind, string result, string text) { _lastId = id; _lastKind = kind; _lastResult = result; _lastText = text; _lastAt = _now(); _seq++; }
        private void Note(string line) { if (_log.Count > 0 && _log[^1] == line && line.StartsWith("명단 읽기", StringComparison.Ordinal)) return; _log.Add(line);   // the page reads the lineup again while 경기 준비 is open
            if (_log.Count > 40) _log.RemoveAt(0); }

        // ── JSON ───────────────────────────────────────────────────────────
        private string No(string why) => Json(false, why);
        private string Json(bool ok, string why, string extra = null)
        {
            var s = _seen; bool fresh = s != null && _now() - _seenAt <= LostMs; string phase = fresh ? PhaseOf(s) : "unknown"; var sb = new StringBuilder("{\"ok\":").Append(B(ok)).Append(",\"error\":").Append(Q(why)).Append(",\"v\":1,\"seq\":").Append(_seq);
            // Only the page that said hello is told the whole session; the others can see that it is not theirs.
            sb.Append(",\"sid\":").Append(Q(_session?.Substring(0, 8))).Append(",\"version\":").Append(Q(_version)).Append(",\"fresh\":").Append(B(fresh)).Append(",\"phase\":").Append(Q(phase)).Append(",\"state\":").Append(Q(fresh ? s.State : null));
            sb.Append(",\"date\":").Append(Q(fresh ? s.Date : null)).Append(",\"scope\":").Append(Q(fresh ? s.Scope : null)).Append(",\"front\":").Append(B(fresh && s.Front)).Append(",\"required\":").Append(B(phase == "decision")).Append(",\"why\":").Append(Q(phase == "ready" ? null : Why(phase, s)));
            sb.Append(",\"step\":").Append(_stepNo).Append(",\"sent\":").Append(_sent).Append(",\"busy\":").Append(B(_stage != Stage.Idle || _req != null)).Append(",\"auto\":").Append(B(fresh && s.Auto)).Append(",\"rolls\":").Append(B(_rolls)).Append(",\"unconfirmed\":").Append(Q(_unconfirmed)).Append(",\"caps\":{");
            for (int i = 0; i < Caps.Length; i++) { string c = Caps[i]; sb.Append(i > 0 ? "," : "").Append(Q(c)).Append(":{\"verified\":").Append(B(Verified.Contains(_version + "|" + c))).Append(",\"test\":").Append(B(_test.Contains(c))).Append(",\"enabled\":").Append(B(Allowed(c))).Append('}'); }
            sb.Append("},\"run\":"); if (_run == null) sb.Append("null"); else sb.Append("{\"target\":").Append(Q(_run.Target)).Append(",\"n\":").Append(_run.N).Append(",\"max\":").Append(_run.Max).Append(",\"left\":").Append(Math.Max(0, _run.Until - _now())).Append('}');
            sb.Append(",\"last\":"); if (_lastKind == null) sb.Append("null"); else sb.Append("{\"id\":").Append(Q(_lastId)).Append(",\"kind\":").Append(Q(_lastKind)).Append(",\"result\":").Append(Q(_lastResult)).Append(",\"text\":").Append(Q(_lastText)).Append(",\"ago\":").Append(_now() - _lastAt).Append('}');
            sb.Append(",\"lineup\":"); if (_lineup == null) sb.Append("null");
            else
            {
                sb.Append("{\"key\":").Append(Q(Tag(_lineup.Key))).Append(",\"tactic\":").Append(Q(_lineup.Tactic)).Append(",\"match\":").Append(Q(_lineup.Match)).Append(",\"ago\":").Append(_now() - _lineupAt).Append(",\"men\":["); bool first = true;
                foreach (var m in _lineup.Men.OrderBy(m => m.Slot)) { sb.Append(first ? "" : ",").Append("{\"i\":").Append(m.Slot).Append(",\"id\":").Append(m.Id).Append(",\"name\":").Append(Q(GameText.StripLink(m.Name))).Append(m.Slot <= 10 ? Places(m.Roles) : "").Append('}'); first = false; }
                sb.Append("]}");
            }
            return sb.Append(",\"log\":[").Append(string.Join(",", _log.Skip(Math.Max(0, _log.Count - 12)).Select(Q))).Append(']').Append(extra).Append('}').ToString();
        }

        /// <summary>Roles = in-possession place, role, out-of-possession place, role; the page draws the shape FM has right now from the places.</summary>
        private static string Places(string roles) { var p = (roles ?? "").Split(','); return p.Length < 4 || p[0] is "" or "?" ? "" : ",\"pos\":" + Q(p[0]) + ",\"oop\":" + Q(p[2] == "?" ? null : p[2]); }
        private static string Tag(string key) { ulong h = 14695981039346656037; foreach (char c in key) { h ^= c; h *= 1099511628211; } return h.ToString("x"); }
        private static string S(JsonElement r, string k) => r.TryGetProperty(k, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;
        private static long L(JsonElement r, string k, long none = 0) => r.TryGetProperty(k, out var v) && (v.ValueKind == JsonValueKind.Number ? v.TryGetInt64(out long n) : long.TryParse(v.ValueKind == JsonValueKind.String ? v.GetString() : "", out n)) ? n : none;
        private static string B(bool b) => b ? "true" : "false";
        private static string Q(string s) => s == null ? "null" : JsonSerializer.Serialize(s, Plain);
        private static readonly JsonSerializerOptions Plain = new() { Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping };
    }
}
