using System.Collections.Generic;
using System;
using System.Threading;
using System.Globalization;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>
    /// infm-push-v1: thread-safe string mailbox between LiveServer (background HTTP thread) and ReportPanel (Unity main thread).
    /// CODE REVIEW NOTE: background HTTP threads call ONLY Receive() and MarkPolled() — ZERO Unity, UI Toolkit, or FM API calls ever run here.
    /// </summary>
    internal static class InFmPushStore
    {
        internal const int MaxBodyBytes = 64 * 1024;
        private static volatile string _rawBody;
        private static volatile string _stateJson = "{\"on\":false,\"words\":[],\"cfg\":" + InFmCfg.DefaultStyleFlags + "}";
        private static long _seq, _lastPushTicks;
        internal static volatile bool PollAsked;
        /// <summary>Fable 611 FIX-1: the lab channel is on (the live answer carries infm:true so the page loads mod-infm.js only then).</summary>
        internal static volatile bool On;
        // A pushed deck may never be drawn. Echo only the selected card's lead
        // through the existing poll, briefly, without a UI query on the HTTP thread.
        private static volatile string _dcSeen;
        private static long _dcWhen;
        internal static void DecisionVisible(string lead)
        {
            if (lead == null || lead == _dcSeen || lead.Length > 32 || !lead.StartsWith("decide|", StringComparison.Ordinal)) return;
            Interlocked.Exchange(ref _dcWhen, Environment.TickCount64);
            _dcSeen = lead;
        }
        /// <summary>ng-web-v1: 'date|home|away|ourGoalNo|og|name' of FM's goal pop-up scorer (main thread writes, HTTP thread reads).</summary>
        private static volatile string _nativeGoal;
        private static long _nativeGoalAt;
        /// <summary>Main thread: set (stamped only when it changes) or clear.</summary>
        internal static void SetNativeGoal(string v) { if (v == _nativeGoal) return; _nativeGoal = v; Interlocked.Exchange(ref _nativeGoalAt, Environment.TickCount64); }
        /// <summary>Fable c61 FIX-1: shipped only within 15 s of the pop-up check (a reloaded fixture or a later disallowed goal never reuses it). Any thread.</summary>
        internal static string NativeGoalFresh() { var v = _nativeGoal; return v != null && Environment.TickCount64 - Interlocked.Read(ref _nativeGoalAt) < 15000 ? v : null; }
        // void-now-v1: "date|home|away|unix ms" while FM's own caption about a ruled-out goal is less than a minute old. Set on the main thread, read on any.
        private static volatile string _goalOff; private static long _goalOffAt;
        internal static void SetGoalOff(string match) { Interlocked.Exchange(ref _goalOffAt, Environment.TickCount64); _goalOff = match + "|" + DateTimeOffset.UtcNow.ToUnixTimeMilliseconds().ToString(CultureInfo.InvariantCulture); }
        internal static string GoalOffFresh() { var v = _goalOff; return v != null && Environment.TickCount64 - Interlocked.Read(ref _goalOffAt) < 60000 ? v : null; }

        // poll-calm-v1 (PC kit-00100b28: 'sets' ~300 µs every frame): the page GETs /api/infm every second, and each GET used to force a full
        // switch re-read (files + JSON) on the next frame, beating the 3 s cadence. Now only a page that comes back after ≥ 10 s quiet does that;
        // config POSTs still ask at once (InFmCfg). HTTP thread: System only.
        private static long _lastPollMs;
        // A stale HTTP reply must not grant chat a new turn after the native route resumes.
        // The poll and the route change share CaptionGate, including the lease deadline.
        private static volatile bool _chatCaption;
        private static long _chatUntil;
        internal static bool ChatLeaseActive
        {
            get
            {
                if (_chatCaption) return true; // only a published handoff can release the native caption
                long until = Interlocked.Read(ref _chatUntil);
                if (until == 0) return false;
                if (until > DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()) return true;
                Interlocked.CompareExchange(ref _chatUntil, 0, until);
                return false;
            }
        }

        // web-host-v1: the page says on its poll whether a Yagobi window can draw the web pieces ("?web=1"), or cannot
        // ("?web=0": plain browser, or an exe whose stage window never came up). Sticky; a poll without the field changes nothing.
        internal static volatile bool WebHost;
        // start-fm-v1: places a user picked on the page itself and not in the config. "capc=1" = 비서 at the top of the fan chat,
        // "bdc=1" = 정보판 in the chat window. Both mean the web side, also for a piece that otherwise starts inside FM.
        internal static volatile bool CapInChat, BoardInChat;
        // chat-pp-v1 (jacob 12-22 'A 채팅 위 기록 띠'): while the fan chat window draws the 선수 기록 strip, FM does not draw its own
        // board (the same numbers twice). Nothing saved changes: the piece stays on in the config and comes back within 8 s of the
        // last poll that said so (chat hidden, strip switched off, page gone).
        private static long _chatPpMs;
        internal static bool ChatPp { get { long at = Interlocked.Read(ref _chatPpMs), now = Environment.TickCount64; return at != 0 && now - at < 8000 && now >= Interlocked.Read(ref _ppOwnUntil); } }
        // rec-out-v1 (PC 12-27: '선수 기록' switched on in 모든 오버레이 설정 did not come, because the chat carries it and FM stood down): whoever switches 경기 기록 or
        // 선수 기록 on there takes it out of the chat, as '따로' does in the settings page (jacob 12-23 14:28 KST). Where the chat has it is the page's
        // own setting, so the page is told on its polls for half a minute; until its strip is gone FM does not stand down. false = put back what was taken out.
        private static long _ppOwnUntil, _recTurn, _recAt;
        private static bool? _recPp, _recInfo;
        internal static void AskRec(string id, bool apart)
        {
            long now = Environment.TickCount64;
            lock (CaptionGate)
            {
                if (now - _recAt >= 30000) _recPp = _recInfo = null;
                if (id == "pp") { _recPp = apart; Interlocked.Exchange(ref _ppOwnUntil, apart ? now + 20000 : 0); } else if (id == "info") _recInfo = apart; else return;
                _recAt = now; _recTurn = Math.Max(_recTurn + 1, DateTimeOffset.UtcNow.ToUnixTimeMilliseconds());   // new after FM was started again as well
            }
        }
        // CaptionGate held.
        private static string RecField(long now)
        {
            if (_recTurn == 0 || now - _recAt >= 30000) return "";
            string Of(string id, bool? apart) => apart is bool b ? ",\"" + id + "\":" + (b ? "true" : "false") : "";
            return "\"rec\":{\"n\":" + _recTurn.ToString(CultureInfo.InvariantCulture) + Of("pp", _recPp) + Of("info", _recInfo) + "},";
        }
        internal static void MarkWebHost(string target)
        {
            if (target == null) return;
            if (InFmCfg.ArrangeUp || ArrangeRows.Sending) ArrangeRows.ReadPoll(target);
            if (target.IndexOf("web=1", StringComparison.Ordinal) >= 0) WebHost = true;
            else if (target.IndexOf("web=0", StringComparison.Ordinal) >= 0) WebHost = false;
            if (target.IndexOf("web=", StringComparison.Ordinal) >= 0)
            {
                CapInChat = target.IndexOf("capc=1", StringComparison.Ordinal) >= 0;
                BoardInChat = target.IndexOf("bdc=1", StringComparison.Ordinal) >= 0;
            }
            // chat-pp-v1: "cpp=1" on every poll while the chat window shows its 선수 기록 strip; "cpp=0" the moment it stops
            if (target.IndexOf("cpp=1", StringComparison.Ordinal) >= 0) Interlocked.Exchange(ref _chatPpMs, Environment.TickCount64);
            else if (target.IndexOf("cpp=0", StringComparison.Ordinal) >= 0) Interlocked.Exchange(ref _chatPpMs, 0);
        }
        /// <summary>cap-face-early-v1: the picture of the 비서 FM holds now, empty = none yet. Main thread writes, the page's poll reads.</summary>
        internal static volatile string CapFace = "";
        internal static string MarkPolled()
        {
            long now = Environment.TickCount64, was = Interlocked.Exchange(ref _lastPollMs, now);
            if (was == 0 || now - was >= 10000) PollAsked = true;
            string st, rec;
            long until = 0;
            lock (CaptionGate)
            {
                st = _stateJson; rec = RecField(now);
                if (_chatCaption)
                {
                    until = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() + 2200;
                    Interlocked.Exchange(ref _chatUntil, until + 120); // allow the last web frame to clear
                }
            }
            if (InFmCfg.ArrangeUp || ArrangeRows.Sending) rec += ArrangeRows.PollField(now);
            var seen = _dcSeen;
            if (seen != null && now - Interlocked.Read(ref _dcWhen) < 15000)
                rec += "\"dcSeen\":" + JsonSerializer.Serialize(seen) + ",";
            if (until != 0) st = "{\"capChatUntil\":" + until.ToString(CultureInfo.InvariantCulture) + "," + st.Substring(1);
            st = "{" + rec + "\"face\":" + JsonSerializer.Serialize(CapFace) + "," + st.Substring(1);
            var ng = NativeGoalFresh();
            return ng == null ? st : "{\"ngWho\":" + JsonSerializer.Serialize(ng) + "," + st.Substring(1);
        }
        // biseourgent-v1. Pair the deadline with the body consumed by the main thread:
        // a push waiting for the next frame must not unhide the previous, ordinary caption.
        private static readonly object CaptionGate = new();
        private static readonly Queue<(string Key, long At)> RecentCaps = new(8);
        private static long _pendingUntil, _lastCapUrgentUntil, _admittedAt, _admittedUntil;
        private static string _admittedKey;
        private static bool _capEnabled;
        internal static long LastCapUrgentUntil => Interlocked.Read(ref _lastCapUrgentUntil); // UTC ticks
        internal static bool CapUrgentNow => DateTime.UtcNow.Ticks < LastCapUrgentUntil;

        // Under CaptionGate. Only inspect structured metadata; never consult the UI or match.
        private static long CaptionDeadline(string body, long now)
        {
            const long sec = TimeSpan.TicksPerSecond;
            if (!_capEnabled || body == null || body.Length > MaxBodyBytes ||
                !body.Contains("\"urgentAt\"", StringComparison.Ordinal)) return 0;
            try
            {
                using var doc = JsonDocument.Parse(body);
                var root = doc.RootElement;
                if (root.ValueKind != JsonValueKind.Object || !root.TryGetProperty("items", out var items) ||
                    items.ValueKind != JsonValueKind.Array) return 0;
                JsonElement cap = default;
                foreach (var item in items.EnumerateArray())
                {
                    if (item.ValueKind != JsonValueKind.Object || !item.TryGetProperty("kind", out var kind) ||
                        kind.ValueKind != JsonValueKind.String || !kind.ValueEquals("caption")) continue;
                    if (cap.ValueKind != JsonValueKind.Undefined) return 0;
                    cap = item;
                }
                if (cap.ValueKind != JsonValueKind.Object ||
                    !cap.TryGetProperty("id", out var id) || id.ValueKind != JsonValueKind.String || !id.ValueEquals("cap") ||
                    !cap.TryGetProperty("urgent", out var u) || u.ValueKind != JsonValueKind.True ||
                    !cap.TryGetProperty("sub", out var text) || text.ValueKind != JsonValueKind.String || string.IsNullOrWhiteSpace(text.GetString()) ||
                    (cap.TryGetProperty("keep", out var pin) && pin.ValueKind == JsonValueKind.True) ||
                    !cap.TryGetProperty("urgentAt", out var stamp) || stamp.ValueKind != JsonValueKind.Number || !stamp.TryGetInt64(out long ms) ||
                    !cap.TryGetProperty("urgentKey", out var keyProp) || keyProp.ValueKind != JsonValueKind.String ||
                    !cap.TryGetProperty("ttl", out var life) || life.ValueKind != JsonValueKind.Number ||
                    !life.TryGetDouble(out double ttl) || !(ttl > 0 && ttl <= 6)) return 0;

                string key = keyProp.GetString();
                long nowMs = (now - DateTime.UnixEpoch.Ticks) / TimeSpan.TicksPerMillisecond;
                if (string.IsNullOrWhiteSpace(key) || key.Length > 64 || ms > nowMs || ms <= nowMs - 6000) return 0;
                long at = DateTime.UnixEpoch.Ticks + ms * TimeSpan.TicksPerMillisecond;
                long until = Math.Min(at + 6 * sec, now + (long)(ttl * sec));
                if (at == _admittedAt && key == _admittedKey)
                    return _admittedUntil = Math.Min(_admittedUntil, until);

                // One web app normally enforces these gaps. Also cover a reload or a second sender.
                if (at - _admittedAt < 45 * sec) return 0;
                while (RecentCaps.Count > 0 && at - RecentCaps.Peek().At >= 300 * sec) RecentCaps.Dequeue();
                foreach (var e in RecentCaps) if (e.Key == key) return 0;
                RecentCaps.Enqueue((key, at));
                _admittedAt = at; _admittedKey = key;
                return _admittedUntil = until;
            }
            catch (JsonException) { return 0; }
            catch (InvalidOperationException) { return 0; } // invalid escaped UTF-16
        }

        internal static volatile int SpoilSeconds = -1;
        internal static long LatestSequence => Interlocked.Read(ref _seq);
        internal static void Receive(string body)
        {
            if (body != null && body.Length <= MaxBodyBytes)
            {
                int delay = InFmReleaseGate.ReadDelay(body);
                if (delay >= 0) SpoilSeconds = delay;
            }
            if (InFmFjStore.Consume(body)) return;
            lock (CaptionGate)
            {
                long now = DateTime.UtcNow.Ticks;
                _pendingUntil = CaptionDeadline(body, now);
                _rawBody = body ?? "";
                Interlocked.Exchange(ref _lastPushTicks, now);
                Interlocked.Increment(ref _seq);
            }
        }

        internal static void SetState(bool on, string wordsJson)
        {
            bool scorer = on && (wordsJson?.Contains("\"scorer\"", StringComparison.Ordinal) == true || wordsJson?.Contains("\"goal\"", StringComparison.Ordinal) == true);   // fj-goal-v1: the GOAL band reads the scorer from the fj feed too
            var match = scorer ? LiveMatch.MatchNow : null;
            InFmFjStore.Configure(scorer, match == null ? null : match.date + "|" + match.home + "|" + match.away);
            if (!on) SpoilSeconds = -1;
            string state = "{\"on\":" + (on ? "true" : "false") + ",\"words\":" + (wordsJson ?? "[]") + ",\"arrange\":" + (InFmCfg.ArrangeUp ? "true" : "false") + ",\"cfg\":" + InFmCfg.ClientFlagsJson +
                InFmCfg.PanelStatusField + "}";
            lock (CaptionGate)
            {
                _capEnabled = on && wordsJson?.Contains("\"cap\"", StringComparison.Ordinal) == true;
                _chatCaption = on && !_capEnabled && wordsJson?.Contains("\"capchat\"", StringComparison.Ordinal) == true;
                if (!_capEnabled) { _pendingUntil = 0; Interlocked.Exchange(ref _lastCapUrgentUntil, 0); }
                _stateJson = state;
                On = on;
            }
        }

        internal static DateTime LastPushUtc
        {
            get { long t = Interlocked.Read(ref _lastPushTicks); return t <= 0 ? DateTime.MinValue : new DateTime(t, DateTimeKind.Utc); }
        }

        internal static bool TryTake(ref long seenSeq, out string body)
        {
            long cur = Interlocked.Read(ref _seq);
            if (cur == seenSeq) { body = null; return false; }
            lock (CaptionGate)
            {
                seenSeq = _seq; body = _rawBody;
                Interlocked.Exchange(ref _lastCapUrgentUntil, _pendingUntil);
                return body != null;
            }
        }
    }

    /// <summary>infm-infmset-v1: thread-safe JSON config store for BepInEx\config\yagobi-infm.json (&lt;= 8 KB).</summary>
    internal static partial class InFmCfg
    {
        internal const int MaxConfigBytes = 8 * 1024;
        private static readonly object Gate = new();
        private static Dictionary<string, string> _vals = new(StringComparer.OrdinalIgnoreCase);
        private static HashSet<string> _onPieces;
        private static bool _hasJson, _masterOn, _masterOffSaid;
        internal const string DefaultGoalLook = "h";   // style-h-v1: H 방송 유리판
        internal const string DefaultStyleFlags = "{\"goallook\":\"" + DefaultGoalLook + "\",\"setchat\":false,\"clubcol\":false}";
        private static string _setId;
        private static volatile string _clientFlagsJson = DefaultStyleFlags;
        private static volatile string _goalLook = DefaultGoalLook;
        private static volatile bool _clubCol;
        private static DateTime _lastCheckUtc = DateTime.MinValue, _lastMtimeUtc = DateTime.MinValue;
        internal static string ConfigFolder;
        // Read-only view state. Never merged into the saved cfg or the lab switch text.
        internal static volatile string PanelStatus = "";
        internal static string PanelStatusField
        {
            get
            {
                string message = PanelStatus;
                return message.Length == 0 ? "" : ",\"panelStatus\":" + JsonSerializer.Serialize(message);
            }
        }
        private static readonly string[] KnownPlaceIds = { "board", "cap", "info", "pp", "goal", "scorer", "push-tc", "push-tr", "push-bl", "push-br", "push-c", "subcard", "pktrack", "month", "quick", "cast", "mocup", "mowin", "mosave", "molive", "morank", "barlow", "barmid", "barpens" };

        // together-v1 (jacob 12-27 "교체퇴장부상도 하나로"): the substitution, the red card (with kick-off) and the short notices (an injury) are one piece with one place, one
        // size and one opacity. Whoever asks for one of them asks for all; the notices have a mover for each corner of the settings.
        internal static string NoticeId => "push-" + (GetStr("notice", "place", "tr") is "tc" or "tr" or "bl" or "br" or "c" ? GetStr("notice", "place", "tr") : "tc");
        internal static bool IsTogether(string id) => id is "subcard" or "molive" || id == NoticeId;
        private static HashSet<string> Whole(IEnumerable<string> ids)
        {
            var all = new HashSet<string>(ids, StringComparer.Ordinal);
            foreach (string id in all) if (IsTogether(id)) { all.UnionWith(new[] { "subcard", "molive", NoticeId }); break; }
            return all;
        }

        // resetPlace persists in the HTTP payload. Signal only a successful request, never a disk reload.
        private static readonly HashSet<string> PlaceResets = new();
        internal static bool TakePlaceReset(string id) { lock (Gate) return PlaceResets.Remove(id); }

        private static readonly HashSet<string> SizeResets = new();
        internal static bool TakeSizeReset(string id) { lock (Gate) return SizeResets.Remove(id); }

        // goal-place-v1: one-time requests of the settings, never written to the file. setSize {"goal": 120} in percent; testGoal true / false.
        private static readonly Dictionary<string, float> SizeSets = new();
        internal static float? TakeSizeSet(string id) { lock (Gate) return SizeSets.Remove(id, out float to) ? to : null; }
        // see-v1: how much of a piece is seen, asked for the same way. setAlpha {"board": 80, …} in percent.
        private static readonly Dictionary<string, float> SeeSets = new();
        internal static float? TakeSee(string id) { lock (Gate) return SeeSets.Remove(id, out float to) ? to : null; }
        // In the file at once, for a piece that is not up before FM closes; the piece itself takes it with its next look.
        private static void KeepSee(string id, float see)
        {
            lock (Gate) SeeSets[id] = see;
            try
            {
                string path = System.IO.Path.Combine(ConfigFolder, InFmSizeState.FileName(id)), was = System.IO.File.Exists(path) ? System.IO.File.ReadAllText(path) : null;
                string next = id == "cast" ? InFmSizeState.CastSee(was, see) : InFmSizeState.WithSee(was, see);
                if (next == null) System.IO.File.Delete(path); else if (next != was) System.IO.File.WriteAllText(path, next);
            }
            catch (Exception e) when (e is System.IO.IOException || e is UnauthorizedAccessException) { }
        }
        private static bool? _goalTest;
        internal static bool? TakeGoalTest() { lock (Gate) { var ask = _goalTest; _goalTest = null; return ask; } }
        internal static void AskGoalTest(bool on) { lock (Gate) _goalTest = on; InFmPushStore.PollAsked = true; }
        internal static volatile bool GoalTestUp;
        // arrange-v1: '배치 바꾸기', asked for and reported the same way
        private static bool? _arrange;
        internal static bool? TakeArrange() { lock (Gate) { var ask = _arrange; _arrange = null; return ask; } }
        internal static void AskArrange(bool on) { lock (Gate) _arrange = on; InFmPushStore.PollAsked = true; }
        internal static volatile bool ArrangeUp;

        // The UI request is transient. Even inactive cards may already have a file.
        internal static void ResetSavedSize(string id)
        {
            if (string.IsNullOrEmpty(ConfigFolder) || Array.IndexOf(KnownPlaceIds, id) < 0) return;
            string path = System.IO.Path.Combine(ConfigFolder, InFmSizeState.FileName(id));
            if (!System.IO.File.Exists(path)) return;
            try
            {
                string[] tokens = System.IO.File.ReadAllText(path).Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
                bool changed = false;
                for (int i = 2; i < tokens.Length; i++)
                    changed |= InFmSizeState.ResetToken(ref tokens[i]);
                if (changed) System.IO.File.WriteAllText(path, string.Join(" ", tokens));
            }
            catch (Exception e) when (e is System.IO.IOException || e is UnauthorizedAccessException)
            {
                lock (Gate) SizeResets.Add(id);
            }
        }

        private static string JsonPath => string.IsNullOrEmpty(ConfigFolder) ? null : System.IO.Path.Combine(ConfigFolder, "yagobi-infm.json");

        internal static bool HasJson { get { lock (Gate) return _hasJson && _masterOn; } }   // infmset-fix-v2 (Fable leftover): a json with its master off changes nothing
        internal static bool MasterExplicitlyOff { get { lock (Gate) return _hasJson && _masterOffSaid; } }   // merge: only an explicit "on":false (infm-master-v1)
        internal static bool MasterOn { get { lock (Gate) return _masterOn; } }
        /// <summary>infm-master-v1 (PC a3a7b253): the settings' 'FM 안에 직접 그리기' wrote "on":false and nothing changed live. True when the
        /// json says off explicitly AND was saved after the switch file, so the switch file's '1 …' no longer wins.</summary>
        internal static bool JsonOlderThan(DateTime txtMtimeUtc) { lock (Gate) return !_hasJson || _lastMtimeUtc < txtMtimeUtc; }   // switch-wins-v1
        internal static bool MasterOffNewerThan(DateTime txtMtimeUtc) { lock (Gate) return _hasJson && _masterOffSaid && _lastMtimeUtc >= txtMtimeUtc; }
        internal static string SetId { get { lock (Gate) return _setId; } }
        // The HTTP worker only normalizes JSON. ReportPanel resolves worn pieces on the UI thread.
        internal static string GoalLook => _goalLook;
        /// <summary>club-col-v1: the stock purple of the information board and the assistant's voice in the managed club's colour.</summary>
        internal static bool ClubCol => _clubCol;
        private static string ParseGoalLook(JsonElement value) =>
            value.ValueKind == JsonValueKind.String
                ? value.GetString()?.Trim() switch
                {
                    // style-4-v1 (jacob 12-23 'A 4개로 줄이고 한 줄로'): the near-twins read as the style they went into, as on the web (LOOK_MERGE).
                    "a" or "A" or "f" or "F" => "a", "c" or "C" or "d" or "D" or "g" or "G" => "c",
                    "e" or "E" or "b" or "B" => "e", "h" or "H" => "h",
                    _ => DefaultGoalLook
                }
                : DefaultGoalLook;
        private static bool ParseSetChat(JsonElement value) => value.ValueKind == JsonValueKind.True;
        internal static string ClientFlagsJson => _clientFlagsJson;

        // start-fm-v1 (jacob 12-24 "기본세팅을 게임 안으로 · 채팅빼고"): where 정보판, 비서 and 득점 카드 are for someone who never picked a side.
        // A piece named here starts inside FM, any other in the Yagobi window. Take one name out to turn that piece back; the page
        // reads the same list (startFm of GET /api/infm/config). A saved choice always wins, whatever is named here.
        internal static readonly string[] StartInFm = { "board", "cap", "scorer" };
        internal static bool StartsInFm(string id) => Array.IndexOf(StartInFm, id) >= 0;

        /// <summary>The side of the three pieces that can be drawn in both places. capWhere: "board", "solo" or "chat" as saved in, as used out.</summary>
        internal static void WebSides(bool host, bool boardOn, bool scorerOn, ref string capWhere, out bool boardWeb, out bool scorerWeb)
        {
            bool picked = GetStr("board", "web", null) != null;   // the board was put somewhere: unset ones go where it is, as before
            boardWeb = boardOn && host && (picked ? GetBool("board", "web", false) : InFmPushStore.BoardInChat || !StartsInFm("board"));
            bool follow = picked || !StartsInFm("board");
            bool scorerStart = follow && (picked || !StartsInFm("scorer")) ? boardWeb : !StartsInFm("scorer");
            scorerWeb = scorerOn && host && GetBool("scorer", "web", scorerStart);
            if (capWhere == "board")
            {   // "정보판 아래" follows a board that was picked; else the line has its own start
                bool capWeb = picked ? boardWeb : InFmPushStore.CapInChat || !StartsInFm("cap") && (boardWeb || StartsInFm("board"));
                if (capWeb) capWhere = "chat"; else if (boardWeb) capWhere = "solo";
            }
            if (!host && capWhere == "chat") capWhere = "board";   // cap-back-v1: no window can draw it
        }

        internal static bool PieceOn(string id) { lock (Gate) return _masterOn && _onPieces != null && _onPieces.Contains(id); }
        internal static string GetStr(string piece, string key, string defVal) { lock (Gate) return _vals.TryGetValue(piece + "." + key, out var v) && !string.IsNullOrEmpty(v) ? v : defVal; }
        internal static int GetInt(string piece, string key, int defVal) { lock (Gate) return _vals.TryGetValue(piece + "." + key, out var v) && int.TryParse(v, System.Globalization.NumberStyles.Integer, System.Globalization.CultureInfo.InvariantCulture, out int n) ? n : defVal; }
        internal static bool GetBool(string piece, string key, bool defVal) { lock (Gate) return _vals.TryGetValue(piece + "." + key, out var v) ? (v == "1" || v.Equals("true", StringComparison.OrdinalIgnoreCase)) : defVal; }
        internal static float AlphaFactor(string piece) => !HasJson ? 1.0f : GetInt(piece, "alpha", 2) switch { 1 => 0.80f, 3 => 1.05f, _ => 1.0f };
        internal static float ScaleFactor(string piece) => !HasJson ? 1.0f : GetInt(piece, "scale", 100) switch { 90 => 0.90f, 115 => 1.15f, _ => 1.0f };

        // A02. The main thread passes only a requested value and a copy of active IDs.
        // No UI object, FM object or completion callback travels into the worker.
        internal static readonly string[] QuickIds =
        {
            "pp", "goal", "scorer", "pktrack", "cap", "subcard", "recap",
            "board", "info", "mcard", "notice"
        };
        private static int _quickBusy;
        private static volatile string _quickError = "";
        internal static bool QuickBusy => Volatile.Read(ref _quickBusy) != 0;
        internal static string QuickError => _quickError;

        // Run only on the existing switch cadence. A switched-off TXT takes
        // priority over old JSON even when no other document is still visible.
        private static DateTime _quickTxtCheck, _quickTxtStamp;
        private static string _quickTxtFolder;
        private static bool _quickTxtOff;
        private static bool QuickSwitchOff()
        {
            string folder = ConfigFolder;
            if (string.IsNullOrEmpty(folder)) return true;
            var now = DateTime.UtcNow;
            if (_quickTxtFolder == folder && (now - _quickTxtCheck).TotalSeconds < 2.5) return _quickTxtOff;
            _quickTxtCheck = now;
            try
            {
                var path = System.IO.Path.Combine(folder, "yagobi-infm.txt");
                var stamp = System.IO.File.GetLastWriteTimeUtc(path);
                if (_quickTxtFolder != folder || stamp != _quickTxtStamp)
                {
                    _quickTxtOff = ReadQuickSwitch(path) < 0;
                    _quickTxtFolder = folder;
                    _quickTxtStamp = stamp;
                }
                return _quickTxtOff;
            }
            catch (Exception) { _quickTxtStamp = default; return _quickTxtOff = true; }
        }

        private static int ReadQuickSwitch(string path) => ReadQuickSwitch(path, out _);
        private static int ReadQuickSwitch(string path, out string[] words)
        {
            words = Array.Empty<string>();
            string txt;
            try { txt = System.IO.File.ReadAllText(path); }
            catch (System.IO.FileNotFoundException) { return 0; }
            words = txt.Trim().Split(new[] { ' ', '\t', '\r', '\n', ',' }, StringSplitOptions.RemoveEmptyEntries);
            if (words.Length == 0) return 0;
            if (words[0] == "0" || words[0].Equals("off", StringComparison.OrdinalIgnoreCase)) return -1;
            return words[0] == "1" || words[0].Equals("on", StringComparison.OrdinalIgnoreCase) ? 1 : 0;
        }

        internal static bool QuickEnabledFor(bool fallbackActive)
        {
            if (QuickSwitchOff()) return false;
            lock (Gate)
            {
                if (_hasJson && _masterOffSaid) return false;
                if (_hasJson && _vals.TryGetValue("ui.quick", out string pref))
                    return (pref == "1" || string.Equals(pref, "true", StringComparison.OrdinalIgnoreCase)) &&
                        (_masterOn || fallbackActive);
                return fallbackActive || (_hasJson && _masterOn && _onPieces is { Count: > 0 });
            }
        }

        internal static bool QueueQuickLook(string id, string[] legacyOn = null) =>
            (id is "a" or "c" or "e" or "h") && QueueQuick(id, null, legacyOn);

        internal static bool QueueQuickPiece(string id, bool on, string[] legacyOn = null) =>
            Array.IndexOf(QuickIds, id) >= 0 && QueueQuick(id, on, legacyOn);

        /// <summary>pause-all-v1: several pieces with one switch, also when the folded panel itself is switched off.</summary>
        internal static bool QueuePieces(string[] ids, bool on, string[] legacyOn = null) =>
            Array.TrueForAll(ids, id => Array.IndexOf(QuickIds, id) >= 0) && QueueQuick(string.Join(",", ids), on, legacyOn, null, true);

        internal static bool QueueQuickCaption(string where, string[] legacyOn = null) =>
            (where is "board" or "one" or "chat" or "solo") && QueueQuick("cap", null, legacyOn, where);

        private static bool QueueQuick(string id, bool? on, string[] legacyOn, string where = null, bool any = false)
        {
            if (Interlocked.CompareExchange(ref _quickBusy, 1, 0) != 0) return false;
            _quickError = "";
            try
            {
                string folder = ConfigFolder;
                string[] seed = legacyOn == null ? null : (string[])legacyOn.Clone();
                _ = System.Threading.Tasks.Task.Run(() =>
                {
                    string error = "설정을 저장하지 못했어요";
                    try
                    {
                        lock (SaveGate)
                        {
                            if (!string.IsNullOrEmpty(folder) && folder == ConfigFolder)
                                error = SaveQuick(id, on, seed, where, any);
                        }
                    }
                    catch (Exception) { } // Bad JSON, oversize, locked file or missing folder. Leave the last good file intact.
                    finally { QuickCompleted(error); }
                });
                return true;
            }
            catch (Exception) { QuickCompleted("저장 요청을 보내지 못했어요"); return false; }
        }

        // ov-set-v1: the settings window of the overlay editions. "set" and "goallook" sit at the top of the file, "board.rot" and the like under pieces.
        // Everything the file already holds stays. The master switch goes on with the first change.
        internal static bool QueueEdits((string Key, object Value)[] edits)
        {
            if (edits == null || edits.Length == 0 || Interlocked.CompareExchange(ref _quickBusy, 1, 0) != 0) return false;
            _quickError = "";
            string folder = ConfigFolder;
            try
            {
                _ = System.Threading.Tasks.Task.Run(() =>
                {
                    string error = "설정을 저장하지 못했어요";
                    try { lock (SaveGate) { if (!string.IsNullOrEmpty(folder) && folder == ConfigFolder) error = SaveEdits(edits); } }
                    catch (Exception) { }   // the last good file stays
                    finally { QuickCompleted(error); }
                });
                return true;
            }
            catch (Exception) { QuickCompleted("저장 요청을 보내지 못했어요"); return false; }
        }

        private static string SaveEdits((string Key, object Value)[] edits)
        {
            string path = JsonPath;
            MoveToGlass(path);
            using var doc = JsonDocument.Parse(ReadCurrentConfig(path));
            var fields = QuickObject(doc.RootElement);
            var pieces = QuickChild(fields, "pieces");
            foreach (var (key, value) in edits)
            {
                int dot = key.IndexOf('.');
                if (dot < 0) { fields[key] = JsonSerializer.SerializeToElement(value); continue; }
                string id = key.Substring(0, dot);
                if (Array.IndexOf(QuickIds, id) < 0) continue;
                var piece = QuickChild(pieces, id);
                piece[key.Substring(dot + 1)] = JsonSerializer.SerializeToElement(value);
                pieces[id] = JsonSerializer.SerializeToElement(piece);
            }
            fields["on"] = JsonSerializer.SerializeToElement(true);
            fields["pieces"] = JsonSerializer.SerializeToElement(pieces);
            foreach (string once in new[] { "resetPlace", "resetSize", "setSize", "testGoal", "baseCfgTag", "cfgTag" }) fields.Remove(once);
            return WriteConfig(path, fields) ? "" : "설정 용량이 8KB를 넘었어요";
        }

        /// <summary>The first run of an overlay edition: the pieces most people want. A file from before is left as it is.</summary>
        internal static void SeedOverlays()
        {
            try
            {
                lock (SaveGate)
                {
                    if (JsonPath == null || System.IO.File.Exists(JsonPath)) return;
                    SaveEdits(Array.ConvertAll(QuickIds, id => (id + ".on", (object)(Array.IndexOf(OverlayStart, id) >= 0))));
                }
            }
            catch (Exception) { }   // the board alone comes up without a file
        }
        internal static readonly string[] OverlayStart = { "board", "cap", "goal", "scorer", "subcard", "pktrack", "mcard", "notice" };

        /// <summary>The win, title, player of the match and save scenes, in the words mod-moment.js reads.</summary>
        internal static string Moments
        {
            get
            {
                string words = "";
                foreach (string kind in new[] { "win", "cup", "mom", "save" })
                    if (GetStr("goal", kind, null) is { Length: > 1 } id) words += (words.Length > 0 ? " " : "") + kind + "-" + id;
                string more = GetStr("goal", "more", "");   // moment-more-v1: the special wins, the moments while the match is on, or both
                if (more is "all" or "big") foreach (string id in new[] { "clean", "turn", "derby", "streak", "big", "pens", "giant", "hundred", "round", "stay", "top" }) words += " one-" + id;
                if (more is "all" or "live") foreach (string id in new[] { "kick", "red", "late", "sub", "rank" }) words += " one-" + id;
                return words.Trim();
            }
        }

        /// <summary>moment-band-v1: ui.mooff = the coin-shop scenes switched off (win, cup, mom, save, big, live), written by "장면 끄기" on a scene and by the settings.</summary>
        internal static bool MomentIsOff(string kind) => OffList.Has(GetStr("ui", "mooff", ""), kind);
        internal static void QueueMomentOff(string kind) => QueueMoment(kind, false);
        internal static void QueueMoment(string kind, bool on) => ChangeUi("mooff", list => OffList.With(list, kind, on));

        /// <summary>pause-all-v1: ui.mooff as it is saved. "live" is kick-off, red card and a new place in the league at once, the word older versions and the
        /// settings page know; "kick" and "rank" are its two halves.</summary>
        internal static class OffList
        {
            internal static bool Has(string list, string kind) => CastAmount.IsLess(list, kind) || kind is "kick" or "rank" && CastAmount.IsLess(list, "live");
            internal static string With(string list, string kind, bool on)
            {
                if (Has(list, kind) != on) return list ?? "";
                if (!on)
                {
                    string more = CastAmount.With(list, kind);
                    return Has(more, "kick") && Has(more, "rank") ? CastAmount.With(Bare(more), "live") : more;
                }
                bool other = kind is "kick" or "rank" && Has(list, kind == "kick" ? "rank" : "kick");
                string left = kind is "kick" or "rank" or "live" ? Bare(list) : CastAmount.Without(list, kind, "");
                return other ? CastAmount.With(left, kind == "kick" ? "rank" : "kick") : left;
            }
            private static string Bare(string list) { foreach (string one in new[] { "live", "kick", "rank" }) list = CastAmount.Without(list, one, ""); return list; }
        }

        /// <summary>pause-all-v1: all broadcast graphics off or on. What was chosen before is kept in ui.castwas and comes back.</summary>
        internal static void QueueCastAll(bool on)
        {
            string now = GetStr("ui", "cast", ""), was = on ? GetStr("ui", "castwas", "") : now;
            if (on == (now != "none")) return;
            if (!on) ChangeUi("castwas", _ => was);
            ChangeUi("cast", _ => !on ? "none" : was is "" or "none" ? CastStore.First : was);
        }

        /// <summary>cast-move-v1: "그만 보기" on a broadcast graphic takes its kind out of ui.cast, the list the settings write; its 되돌리기 puts it back.</summary>
        internal static void QueueCastOff(string kind) => ChangeUi("cast", list => CastAmount.Without(CastStore.Full(list), kind, "none"));
        internal static void QueueCastOn(string kind) => ChangeUi("cast", list => CastAmount.With(CastAmount.Without(CastStore.Full(list), "none", ""), kind));
        /// <summary>cast-amount-v1: ui.castless = the graphics that come once a match at most ("덜 보기").</summary>
        internal static void QueueCastLess(string kind, bool on) => ChangeUi("castless", list => on ? CastAmount.With(list, kind) : CastAmount.Without(list, kind, ""));

        // One list of the "ui" part: at once for us, then in the file.
        private static void ChangeUi(string key, Func<string, string> change)
        {
            lock (Gate) _vals["ui." + key] = change(_vals.TryGetValue("ui." + key, out var was) ? was ?? "" : "");   // from now on, whatever becomes of the file
            _ = System.Threading.Tasks.Task.Run(() =>
            {
                try
                {
                    lock (SaveGate)
                    {
                        string path = JsonPath; if (path == null) return;
                        using var doc = JsonDocument.Parse(ReadCurrentConfig(path));
                        var fields = QuickObject(doc.RootElement);
                        if (!fields.ContainsKey("on")) return;   // a file without the main switch would change what the other pieces do
                        var ui = QuickChild(fields, "ui");
                        ui[key] = JsonSerializer.SerializeToElement(change(ui.TryGetValue(key, out var kept) && kept.ValueKind == JsonValueKind.String ? kept.GetString() ?? "" : ""));
                        fields["ui"] = JsonSerializer.SerializeToElement(ui);
                        WriteConfig(path, fields);
                    }
                }
                catch (Exception) { }   // an unreadable file is left as it is
            });
        }

        private static void QuickCompleted(string error)
        {
            _quickError = error;
            Volatile.Write(ref _quickBusy, 0);
            InFmPushStore.PollAsked = true;
        }

        // Read exactly one object, retaining unknown properties. Missing is allowed,
        // but an invalid shape or duplicate name must never be silently overwritten.
        private static Dictionary<string, JsonElement> QuickObject(JsonElement part)
        {
            var obj = new Dictionary<string, JsonElement>(StringComparer.Ordinal);
            if (part.ValueKind == JsonValueKind.Undefined) return obj;
            foreach (var pair in part.EnumerateObject()) obj.Add(pair.Name, pair.Value);
            return obj;
        }
        private static Dictionary<string, JsonElement> QuickChild(Dictionary<string, JsonElement> obj, string key) =>
            QuickObject(obj.TryGetValue(key, out var part) ? part : default);

        // One-time migration mirrors mod-infmset.fromTxt. Add missing fields only:
        // a style-only save may already have left a partial JSON on disk.
        private static bool SeedQuickLegacy(string[] words, string[] seed,
            Dictionary<string, JsonElement> fields, Dictionary<string, JsonElement> ui,
            Dictionary<string, JsonElement> pieces)
        {
            var flags = new HashSet<string>(words, StringComparer.OrdinalIgnoreCase);
            string set = null, place = null;
            foreach (string word in words)
            {
                if (set == null && word.StartsWith("set=", StringComparison.OrdinalIgnoreCase)) set = word.Substring(4);
                if (place == null && (word.ToLowerInvariant() is "tc" or "tr" or "bl")) place = word.ToLowerInvariant();
            }
            if (!string.IsNullOrEmpty(set)) fields.TryAdd("set", JsonSerializer.SerializeToElement(set));
            ui.TryAdd("hover", JsonSerializer.SerializeToElement(!flags.Contains("-hoverbtn")));
            ui.TryAdd("thin", JsonSerializer.SerializeToElement(!flags.Contains("-thinhead")));
            ui.TryAdd("fmmodal", JsonSerializer.SerializeToElement(flags.Contains("fmmodal")));
            ui.TryAdd("bottom", JsonSerializer.SerializeToElement(flags.Contains("hidebottom")));
            // A partial JSON may already have one half of the shared preference.
            if (!QuickChild(pieces, "goal").TryGetValue("theirs", out var goalTheirs) &&
                !QuickChild(pieces, "scorer").TryGetValue("theirs", out goalTheirs))
                goalTheirs = JsonSerializer.SerializeToElement(!flags.Contains("-goaltheirs"));
            bool any = false;
            foreach (string key in QuickIds)
            {
                var pc = QuickChild(pieces, key);
                bool active = Array.IndexOf(seed, key) >= 0;
                any |= active;
                pc.TryAdd("on", JsonSerializer.SerializeToElement(active));
                switch (key)
                {
                    case "goal":
                    case "scorer":
                        pc.TryAdd("theirs", goalTheirs);
                        break;
                    case "subcard":
                        pc.TryAdd("theirs", JsonSerializer.SerializeToElement(!flags.Contains("-subtheirs")));
                        break;
                    case "info":
                        pc.TryAdd("place", JsonSerializer.SerializeToElement(place ?? "tr"));
                        break;
                    case "pp":
                        var cols = new List<string> { "pos", "card", "ga", "cond", "rt" };
                        if (flags.Contains("ppbody") && !flags.Contains("-ppbody")) cols.Add("body");
                        if (flags.Contains("-ppcard") && flags.Contains("-ppinj")) cols.Remove("card");
                        if (pc.TryGetValue("cond", out var cond) && cond.ValueKind == JsonValueKind.False) cols.Remove("cond");
                        pc.TryAdd("cols", JsonSerializer.SerializeToElement(cols));
                        break;
                }
                pieces[key] = JsonSerializer.SerializeToElement(pc);
            }
            return any;
        }

        // SaveGate spans the entire read, change and replace, shared with HTTP saves.
        private static string SaveQuick(string id, bool? on, string[] seed, string where, bool any)
        {
            string path = JsonPath;
            int lab = ReadQuickSwitch(System.IO.Path.Combine(ConfigFolder, "yagobi-infm.txt"), out var words);
            if (lab < 0) return "FM 안 표시가 꺼져 있어요";
            MoveToGlass(path);
            string raw = ReadCurrentConfig(path);
            using var doc = JsonDocument.Parse(raw);
            var fields = QuickObject(doc.RootElement);
            var ui = QuickChild(fields, "ui");
            if (!any && ui.TryGetValue("quick", out var quick) && quick.ValueKind != JsonValueKind.True)
                return "빠른 패널이 꺼져 있어요";
            bool hasMaster = fields.TryGetValue("on", out var master);
            if (hasMaster && master.ValueKind != JsonValueKind.True) return "FM 안 표시가 꺼져 있어요";
            var pieces = QuickChild(fields, "pieces");
            if (!hasMaster)
            {
                // A fresh profile and legacy TXT users both start with the active FM panel set.
                // Explicit off settings were checked above. Preserve nested info preferences.
                if (seed == null || seed.Length == 0) return "FM 안 표시 설정을 확인해 주세요";
                if (!SeedQuickLegacy(words, seed, fields, ui, pieces)) return "FM 안 표시 설정을 확인해 주세요";
                fields["on"] = JsonSerializer.SerializeToElement(true);
            }

            bool setPiece = on.HasValue || where != null;
            if (setPiece)
                foreach (string one in id.Split(','))
                {
                    var pc = QuickChild(pieces, one);
                    if (where != null) pc["where"] = JsonSerializer.SerializeToElement(where);
                    else pc["on"] = JsonSerializer.SerializeToElement(on.Value);
                    pieces[one] = JsonSerializer.SerializeToElement(pc);
                }
            else
            {
                fields["goallook"] = JsonSerializer.SerializeToElement(id);
            }

            if (setPiece || !hasMaster) fields["pieces"] = JsonSerializer.SerializeToElement(pieces);
            // Pin the preference before the last piece turns off. This is not a piece.
            if (setPiece || !hasMaster)
            {
                ui.TryAdd("quick", JsonSerializer.SerializeToElement(true));
                fields["ui"] = JsonSerializer.SerializeToElement(ui);
            }
            fields.Remove("resetPlace");
            fields.Remove("resetSize");
            fields.Remove("baseCfgTag");
            fields.Remove("cfgTag");
            return WriteConfig(path, fields) ? "" : "설정 용량이 8KB를 넘었어요";
        }

        // style-h-v1: a settings file from before H moves to it once. "lookv" marks a file that has been through this, so a
        // style picked afterwards stays. Worn sets ("set", pieces) are not touched. The file keeps its time, because the
        // master switch goes by which of the two settings files is newer. Caller holds SaveGate.
        private const int LookVersion = 2;
        private static string _glassMoved;
        private static void MoveToGlass(string path, bool changed = false)
        {
            if (!changed && _glassMoved == path) return;
            try
            {
                if (!System.IO.File.Exists(path)) return;
                var time = System.IO.File.GetLastWriteTimeUtc(path);
                var fields = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(System.IO.File.ReadAllText(path));
                if (fields == null) return;
                bool first = !fields.TryGetValue("lookv", out var seen), box = !fields.ContainsKey("infov");
                // style-4-v1: lookv 2 = the letter in the file is one of the four that stay. A file from before H still goes to H.
                bool looks = first || !(seen.ValueKind == JsonValueKind.Number && seen.TryGetInt32(out int v) && v >= LookVersion);
                if (looks)
                {
                    // G switched the chat on by itself. The chat goes back unless the user asked for it.
                    bool had = fields.TryGetValue("goallook", out var old);
                    if (had && old.ValueKind == JsonValueKind.String && string.Equals(old.GetString()?.Trim(), "g", StringComparison.OrdinalIgnoreCase) &&
                        !(fields.TryGetValue("gAuto", out var auto) && auto.ValueKind == JsonValueKind.False))
                        fields["setchat"] = JsonSerializer.SerializeToElement(false);
                    fields["gAuto"] = JsonSerializer.SerializeToElement(false);
                    fields["goallook"] = JsonSerializer.SerializeToElement(first || !had ? DefaultGoalLook : ParseGoalLook(old));
                    fields["lookv"] = JsonSerializer.SerializeToElement(LookVersion);
                }
                if (box) RestInfoBox(path, fields);
                if (looks || box)
                {
                    ReplaceFile(path, JsonSerializer.SerializeToUtf8Bytes(fields, DiskJson));
                    System.IO.File.SetLastWriteTimeUtc(path, time);
                }
                _glassMoved = path;
            }
            catch (Exception) { /* unreadable or busy: the next read tries again */ }
        }

        // info-rest-v1 (jacob 12-23 '경기기록은 왜나오는거', '지금이 디폴트로 하고 원하면 다 따로 뺄 수도 있게'): the small records box came on by itself
        // and every save wrote that down as "on", so an old file cannot say who asked for it. The fan chat and the board carry its figures: it
        // goes off once. A box that was dragged somewhere, or stands in for a board that is off, stays. "infov" marks the file.
        private static void RestInfoBox(string path, Dictionary<string, JsonElement> fields)
        {
            fields["infov"] = JsonSerializer.SerializeToElement(1);
            string folder = System.IO.Path.GetDirectoryName(path);
            if (folder == null || System.IO.File.Exists(System.IO.Path.Combine(folder, InFmSizeState.FileName("info")))) return;
            var pieces = QuickChild(fields, "pieces"); var info = QuickChild(pieces, "info");
            if (!info.TryGetValue("on", out var on) || on.ValueKind != JsonValueKind.True) return;
            if (QuickChild(pieces, "board").TryGetValue("on", out var board) && board.ValueKind == JsonValueKind.False) return;
            info["on"] = JsonSerializer.SerializeToElement(false);
            pieces["info"] = JsonSerializer.SerializeToElement(info);
            fields["pieces"] = JsonSerializer.SerializeToElement(pieces);
        }

        private static string ReadCurrentConfig(string path)
        {
            try { return System.IO.File.ReadAllText(path); }
            catch (System.IO.FileNotFoundException) { return "{}"; }
        }

        // The tag belongs to the response envelope, not the user's config. New
        // clients can refuse a stale save, older clients retain the original API.
        private static string ConfigTag(string raw) =>
            Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(raw)));

        private static readonly JsonSerializerOptions DiskJson = new()
        {
            Encoder = System.Text.Encodings.Web.JavaScriptEncoder.Create(System.Text.Unicode.UnicodeRanges.All)
        };

        private static bool WriteConfig(string path, Dictionary<string, JsonElement> fields)
        {
            fields["lookv"] = JsonSerializer.SerializeToElement(LookVersion); fields["infov"] = JsonSerializer.SerializeToElement(1);
            byte[] bytes = JsonSerializer.SerializeToUtf8Bytes(fields, DiskJson);
            if (bytes.Length > MaxConfigBytes) return false;
            ReplaceFile(path, bytes);
            // The write has committed. Retry on the next poll if an external
            // reader temporarily prevents the forced refresh.
            if (!ReloadFromDisk(force: true))
            {
                _lastCheckUtc = DateTime.MinValue;
                lock (Gate) _lastMtimeUtc = DateTime.MinValue;
            }
            return true;
        }

        private static void ReplaceFile(string path, byte[] bytes)
        {
            string pending = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                System.IO.File.WriteAllBytes(pending, bytes);
                System.IO.File.Move(pending, path, overwrite: true);
            }
            catch
            {
                try { System.IO.File.Delete(pending); } catch (Exception) { }
                throw;
            }
        }

        // Serialize releases with HTTP resetPlace. An older task that starts late
        // cannot bring back a location after a newer drag or a successful reset.
        private static long _quickPlaceTicket;
        internal static volatile bool QuickPlaceError;
        internal static void QueueQuickPlace(string text)
        {
            if (string.IsNullOrWhiteSpace(text) || text.Length > 512) return;
            string folder = ConfigFolder;
            long ticket = Interlocked.Increment(ref _quickPlaceTicket);
            try
            {
                _ = System.Threading.Tasks.Task.Run(() =>
                {
                    lock (SaveGate)
                    {
                        if (ticket != Interlocked.Read(ref _quickPlaceTicket) || folder != ConfigFolder) return;
                        try
                        {
                            if (string.IsNullOrEmpty(folder)) throw new System.IO.DirectoryNotFoundException();
                            if (ReadQuickSwitch(System.IO.Path.Combine(folder, "yagobi-infm.txt")) < 0) return;
                            string path = System.IO.Path.Combine(folder, InFmSizeState.FileName("quick"));
                            ReplaceFile(path, System.Text.Encoding.UTF8.GetBytes(text));
                            if (QuickPlaceError) { QuickPlaceError = false; InFmPushStore.PollAsked = true; }
                        }
                        catch (Exception) { QuickPlaceError = true; InFmPushStore.PollAsked = true; }
                    }
                });
            }
            catch (Exception) { QuickPlaceError = true; InFmPushStore.PollAsked = true; }
        }

        internal static string ReadHttpJson() => ReadHttpJson(true);
        private static string ReadHttpJson(bool migrate)
        {
            string raw = "{}";
            try { lock (SaveGate) { var p = JsonPath; if (p != null) { if (migrate) MoveToGlass(p); raw = ReadCurrentConfig(p); } } } catch (Exception) { raw = "{}"; }
            var sb = new System.Text.StringBuilder("{\"startFm\":").Append(JsonSerializer.Serialize(StartInFm)).Append(",\"cfg\":");
            sb.Append(string.IsNullOrWhiteSpace(raw) ? "{}" : raw.Trim())
                .Append(",\"cfgTag\":\"").Append(ConfigTag(raw)).Append("\",\"moved\":[");
            var scales = new Dictionary<string, float>(); var seen = new Dictionary<string, float>();
            bool first = true;
            if (!string.IsNullOrEmpty(ConfigFolder))
                foreach (string id in KnownPlaceIds)
                {
                    string fp = System.IO.Path.Combine(ConfigFolder, InFmSizeState.FileName(id));
                    if (!System.IO.File.Exists(fp)) continue;
                    try
                    {
                        var tokens = System.IO.File.ReadAllText(fp).Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
                        if (tokens.Length < 2) continue;
                        float see = InFmSizeState.ReadSee(tokens);
                        if (id == "cast") { var grip = new CastGrip(); grip.Read(string.Join(" ", tokens)); see = grip.See; }
                        if (see < 1f) seen[id] = see;
                        if (float.TryParse(tokens[0], NumberStyles.Float, CultureInfo.InvariantCulture, out float x) &&
                            float.TryParse(tokens[1], NumberStyles.Float, CultureInfo.InvariantCulture, out float y) && (x >= 0 && y >= 0 || Array.IndexOf(tokens, InFmSizeState.OutMark) > 1))
                        {
                            if (!first) sb.Append(',');
                            first = false;
                            sb.Append('"').Append(id).Append('"');
                        }
                        for (int i = 2; i < tokens.Length; i++)
                            if (tokens[i].StartsWith("s=", StringComparison.Ordinal) &&
                                float.TryParse(tokens[i].AsSpan(2), NumberStyles.Float, CultureInfo.InvariantCulture, out float value) &&
                                float.IsFinite(value)) scales[id] = Math.Clamp(value, 0.5f, 2f);
                    }
                    catch (Exception e) when (e is System.IO.IOException || e is UnauthorizedAccessException) { }
                }
            lock (Gate) { foreach (string id in SizeResets) scales[id] = 1; foreach (var set in SizeSets) scales[set.Key] = set.Value; foreach (var set in SeeSets) seen[set.Key] = set.Value; }
            sb.Append("],\"sizes\":").Append(JsonSerializer.Serialize(scales)).Append(",\"alphas\":").Append(JsonSerializer.Serialize(seen)).Append(",\"testGoal\":").Append(GoalTestUp ? "true" : "false").Append(",\"arrangeUp\":").Append(ArrangeUp ? "true" : "false");
            // infmset-txt-v1 (PC 2bac4658): the settings screen starts from the txt lab switch when no json exists yet
            string txt = "";
            try { if (!string.IsNullOrEmpty(ConfigFolder)) { string tp = System.IO.Path.Combine(ConfigFolder, "yagobi-infm.txt"); if (System.IO.File.Exists(tp)) { txt = System.IO.File.ReadAllText(tp); if (txt.Length > 400) txt = txt.Substring(0, 400); } } } catch (Exception) { txt = ""; }
            sb.Append(",\"txt\":\"");
            foreach (char c in txt) { if (c == '"' || c == '\\') sb.Append('\\').Append(c); else if (c >= ' ') sb.Append(c); else sb.Append(' '); }
            return sb.Append('"').Append(PanelStatusField).Append('}').ToString();
        }

        private static readonly object SaveGate = new();
        internal static string SaveHttpJson(string body)
        {
            lock (SaveGate) return SaveConfig(body);
        }

        private static string SaveConfig(string body)
        {
            if (string.IsNullOrWhiteSpace(body) || body.Length > MaxConfigBytes) return "{\"ok\":false}";
            try
            {
                using var doc = System.Text.Json.JsonDocument.Parse(body);
                if (doc.RootElement.ValueKind != System.Text.Json.JsonValueKind.Object) return "{\"ok\":false}";
                var path = JsonPath;
                if (path == null) return "{\"ok\":false}";
                var fields = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(body);
                // A one-shot request is not a settings edit. Leave even legacy
                // files byte-for-byte intact on entry and exit.
                if (fields.Count == 1 && fields.TryGetValue("arrange", out var only) &&
                    only.ValueKind is JsonValueKind.True or JsonValueKind.False)
                {
                    AskArrange(only.ValueKind == JsonValueKind.True);
                    return ReadHttpJson(false);
                }
                MoveToGlass(path);
                fields.Remove("cfgTag");
                if (fields.Remove("baseCfgTag", out var tag) &&
                    (tag.ValueKind != JsonValueKind.String || !tag.ValueEquals(ConfigTag(ReadCurrentConfig(path)))))
                    return "{\"ok\":false,\"conflict\":true}";
                fields.Remove("resetSize");
                fields.Remove("resetPlace");
                fields.Remove("setSize");
                fields.Remove("setAlpha");
                fields.Remove("alphas");
                fields.Remove("testGoal");
                fields.Remove("arrange");
                fields.Remove("arrangeUp");
                if (fields.TryGetValue("goallook", out var look))
                    fields["goallook"] = JsonSerializer.SerializeToElement(ParseGoalLook(look));
                if (fields.TryGetValue("setchat", out var chat))
                    fields["setchat"] = JsonSerializer.SerializeToElement(ParseSetChat(chat));
                if (fields.TryGetValue("clubcol", out var clubField))
                    fields["clubcol"] = JsonSerializer.SerializeToElement(clubField.ValueKind == JsonValueKind.True);
                if (fields.Count > 0 && !WriteConfig(path, fields)) return "{\"ok\":false}";
                if (doc.RootElement.TryGetProperty("resetSize", out var sizes) && sizes.ValueKind == JsonValueKind.Array)
                {
                    var ids = new HashSet<string>(StringComparer.Ordinal);
                    foreach (var item in sizes.EnumerateArray())
                        if (item.ValueKind == JsonValueKind.String && Array.IndexOf(KnownPlaceIds, item.GetString()) >= 0) ids.Add(item.GetString());
                    ids = Whole(ids);
                    lock (Gate) SizeResets.UnionWith(ids);
                }
                if (doc.RootElement.TryGetProperty("setSize", out var picked) && picked.ValueKind == JsonValueKind.Object &&
                    picked.TryGetProperty("goal", out var percent) && percent.ValueKind == JsonValueKind.Number && percent.TryGetSingle(out float size) && float.IsFinite(size))
                    lock (Gate) SizeSets["goal"] = Math.Clamp(size, 50f, 200f) / 100f;
                if (doc.RootElement.TryGetProperty("setAlpha", out var alphas) && alphas.ValueKind == JsonValueKind.Object)
                {
                    var asked = new Dictionary<string, float>(StringComparer.Ordinal); float? both = null;
                    foreach (var one in alphas.EnumerateObject())
                        if (Array.IndexOf(KnownPlaceIds, one.Name) >= 0 && one.Value.ValueKind == JsonValueKind.Number && one.Value.TryGetSingle(out float part))
                        {
                            asked[one.Name] = InFmSizeState.SeeStep(part / 100f);
                            if (IsTogether(one.Name)) both = asked[one.Name];
                        }
                    if (both is float same) foreach (string id in KnownPlaceIds) if (IsTogether(id) || id.StartsWith("push-", StringComparison.Ordinal)) asked[id] = same;   // the corners of the notices share one value already
                    foreach (var one in asked) KeepSee(one.Key, one.Value);
                }
                if (doc.RootElement.TryGetProperty("testGoal", out var sample) && sample.ValueKind is JsonValueKind.True or JsonValueKind.False)
                    lock (Gate) _goalTest = sample.ValueKind == JsonValueKind.True;
                if (doc.RootElement.TryGetProperty("arrange", out var place) && place.ValueKind is JsonValueKind.True or JsonValueKind.False)
                    lock (Gate) _arrange = place.ValueKind == JsonValueKind.True;
                if (doc.RootElement.TryGetProperty("resetPlace", out var rp))
                {
                    // A single edit keeps the original string contract. Several changes
                    // may arrive in one save, still limited to the same known mover IDs.
                    var resetIds = new HashSet<string>(StringComparer.Ordinal);
                    if (rp.ValueKind == JsonValueKind.String) resetIds.Add((rp.GetString() ?? "").Trim().ToLowerInvariant());
                    else if (rp.ValueKind == JsonValueKind.Array)
                        foreach (var item in rp.EnumerateArray())
                            if (item.ValueKind == JsonValueKind.String) resetIds.Add((item.GetString() ?? "").Trim().ToLowerInvariant());
                    foreach (string rid in Whole(resetIds))
                    {
                        if (Array.IndexOf(KnownPlaceIds, rid) < 0) continue;
                        string fp = System.IO.Path.Combine(ConfigFolder, InFmSizeState.FileName(rid));
                        if (System.IO.File.Exists(fp))
                        {
                            string rest = rid == "quick" ? null : InFmSizeState.AfterReset(rid, System.IO.File.ReadAllText(fp));   // see-v1: another place is no reason to be whole again
                            if (rest == null) System.IO.File.Delete(fp); else System.IO.File.WriteAllText(fp, rest);
                        }
                        if (rid == "quick")
                        {
                            Interlocked.Increment(ref _quickPlaceTicket);
                            QuickPlaceError = false;
                        }
                        lock (Gate) PlaceResets.Add(rid);
                    }
                }
                InFmPushStore.PollAsked = true;
                return ReadHttpJson();
            }
            catch (Exception) { return "{\"ok\":false}"; }
        }

        internal static bool ReloadFromDisk(bool force = false)
        {
            // A writer publishes its own forced reload and poll request. Never
            // stall the FM thread or let an older read republish stale values.
            if (!Monitor.TryEnter(SaveGate)) return HasJson;
            try { return ReloadLocked(force); }
            finally { Monitor.Exit(SaveGate); }
        }

        // ov-time-v1: how long things stay, in seconds, for the page. Only what is written in the file, inside the range the settings offer.
        private static readonly (string Name, string Key, int Least, int Most)[] TimeKeys =
        {
            ("board", "board.rot", 4, 30), ("cap", "cap.hold", 5, 30), ("scorer", "scorer.hold", 5, 30),
            ("goal", "goal.hold", 3, 20), ("notice", "notice.hold", 3, 20), ("mcard", "mcard.hold", 8, 40)
        };
        private static Dictionary<string, int> Times(Dictionary<string, string> map)
        {
            var times = new Dictionary<string, int>();
            foreach (var t in TimeKeys)
                if (map.TryGetValue(t.Key, out var text) && int.TryParse(text, System.Globalization.NumberStyles.Integer, System.Globalization.CultureInfo.InvariantCulture, out int seconds))
                    times[t.Name] = Math.Clamp(seconds, t.Least, t.Most);
            return times;
        }

        private static bool ReloadLocked(bool force)
        {
            var p = JsonPath;
            if (p == null) return false;
            var now = DateTime.UtcNow;
            if (!force && (now - _lastCheckUtc).TotalSeconds < 2.5) return HasJson;
            _lastCheckUtc = now;
            try
            {
                if (!System.IO.File.Exists(p)) { lock (Gate) { _lastMtimeUtc = DateTime.MinValue; _hasJson = _masterOn = false; _masterOffSaid = false; _clubCol = false; _goalLook = DefaultGoalLook; _onPieces = null; _vals.Clear(); _clientFlagsJson = DefaultStyleFlags; } return false; }
                var mt = System.IO.File.GetLastWriteTimeUtc(p);
                if (!force && _hasJson && mt == _lastMtimeUtc) return true;
                MoveToGlass(p, true);
                using var doc = System.Text.Json.JsonDocument.Parse(System.IO.File.ReadAllText(p));
                var root = doc.RootElement;
                if (root.ValueKind != System.Text.Json.JsonValueKind.Object) return false;
                bool master = root.TryGetProperty("on", out var onEl) && onEl.ValueKind == System.Text.Json.JsonValueKind.True;
                bool offSaid = root.TryGetProperty("on", out var offEl) && offEl.ValueKind == System.Text.Json.JsonValueKind.False;
                string setId = root.TryGetProperty("set", out var sEl) && sEl.ValueKind == System.Text.Json.JsonValueKind.String ? sEl.GetString() : null;
                string goalLook = root.TryGetProperty("lookv", out _) && root.TryGetProperty("goallook", out var gl) ? ParseGoalLook(gl) : DefaultGoalLook;
                bool setChat = root.TryGetProperty("setchat", out var sc) && ParseSetChat(sc);
                bool clubCol = root.TryGetProperty("clubcol", out var cc) && cc.ValueKind == JsonValueKind.True;
                var pcs = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                var map = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                string noticeCsv = "inj,trf,rec,con";
                if (root.TryGetProperty("pieces", out var pe) && pe.ValueKind == System.Text.Json.JsonValueKind.Object)
                {
                    foreach (var prop in pe.EnumerateObject())
                    {
                        if (prop.Value.ValueKind != System.Text.Json.JsonValueKind.Object) continue;
                        string pid = prop.Name;
                        if (Array.IndexOf(QuickIds, pid) < 0) continue;
                        if (prop.Value.TryGetProperty("on", out var po) && po.ValueKind == System.Text.Json.JsonValueKind.True) pcs.Add(pid);
                        foreach (var kv in prop.Value.EnumerateObject())
                        {
                            if (pid == "cap" && kv.Name is "mode" or "style" or "dock" or "look") continue;
                            string k = pid + "." + kv.Name;
                            if (kv.Value.ValueKind == System.Text.Json.JsonValueKind.String) map[k] = kv.Value.GetString() ?? "";
                            else if (kv.Value.ValueKind == System.Text.Json.JsonValueKind.Number) map[k] = kv.Value.GetRawText();
                            else if (kv.Value.ValueKind == System.Text.Json.JsonValueKind.True || kv.Value.ValueKind == System.Text.Json.JsonValueKind.False) map[k] = kv.Value.ValueKind == System.Text.Json.JsonValueKind.True ? "1" : "0";
                            else if (kv.Value.ValueKind == System.Text.Json.JsonValueKind.Array)
                            {
                                var items = new List<string>();
                                foreach (var ae in kv.Value.EnumerateArray()) if (ae.ValueKind == System.Text.Json.JsonValueKind.String) items.Add(ae.GetString() ?? "");
                                map[k] = string.Join(",", items);
                            }
                        }
                    }
                }
                if (!map.ContainsKey("board.on")) pcs.Add("board");
                if (!map.ContainsKey("info.on") && !pcs.Contains("board")) pcs.Add("info");   // info-rest-v1: the small box stands in only where the board is off
                // Old info options belong to the rotating strip. Do not inherit info.on or its position.
                foreach (var key in new[] { "gstrip", "gsq", "table", "rot" })
                    if (map.TryGetValue("info." + key, out var value)) map.TryAdd("board." + key, value);
                // hover-btn-v1 / thin-head-v1 (jacob 12-14 15:17 '이 모든건 개별적으로 오버레이 세팅에서'): shared options live under "ui"
                if (root.TryGetProperty("ui", out var ue) && ue.ValueKind == System.Text.Json.JsonValueKind.Object)
                    foreach (var kv in ue.EnumerateObject())
                    {
                        if (kv.Value.ValueKind == System.Text.Json.JsonValueKind.True || kv.Value.ValueKind == System.Text.Json.JsonValueKind.False) map["ui." + kv.Name] = kv.Value.ValueKind == System.Text.Json.JsonValueKind.True ? "1" : "0";
                        else if (kv.Value.ValueKind == System.Text.Json.JsonValueKind.String) map["ui." + kv.Name] = kv.Value.GetString() ?? "";
                    }
                if (map.TryGetValue("notice.kinds", out var nk)) noticeCsv = nk;
                string flags = JsonSerializer.Serialize(new
                {
                    notice = noticeCsv,
                    goallook = goalLook, setchat = setChat, clubcol = clubCol, times = Times(map),
                    gAuto = root.TryGetProperty("gAuto", out var ga) && (ga.ValueKind is JsonValueKind.True or JsonValueKind.False)
                        ? (bool?)(ga.ValueKind == JsonValueKind.True) : null
                });
                lock (Gate) { _lastMtimeUtc = mt; _hasJson = true; _masterOn = master; _masterOffSaid = offSaid; _setId = setId; _onPieces = pcs; _vals = map; _clientFlagsJson = flags; _goalLook = goalLook; _clubCol = clubCol; }
                if (ArrangeUp) ArrangeRows.Changed();
                return true;
            }
            catch (Exception) { return false; }
        }
    }
}
