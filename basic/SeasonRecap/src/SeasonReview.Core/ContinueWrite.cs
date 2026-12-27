using System;
using System.Collections.Generic;
using System.Text;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>
    /// v5.19 진행: FM's own Continue, asked for from Yagobi. One step (Space / 진행 button) or a run to match day / the day
    /// before, which stops by itself when FM wants an answer or a new inbox item looks like it needs the manager
    /// (concerns, complaints, offers, contracts, injuries, board, media, meetings). Sent on the game's main thread
    /// by ContinueWriter as the same UI event FM's continue button sends. Nothing is read beyond what the inbox shows.
    /// </summary>
    internal static class ContinueWrite
    {
        public enum Mode { Step, MatchDay, Eve, Press, Open }

        /// <summary>Quiet (run-quiet-v1, idle QA U16): a run to match day does not stop for Yagobi's own news (우려, 부상, 보고);
        /// it still stops wherever FM itself waits for an answer.</summary>
        public sealed class Order { public Mode Mode; public bool Quiet; public DateTime At = DateTime.UtcNow; }

        public sealed class Play { public string Name, Id, Level, Text, Agreed, Promises; }

        public sealed class Item
        {
            public string Id, Title, Sender, Body, Deadline, Task, Date, Why, Time, Tag;
            public bool Important, Respond, Stop;
        }

        private static readonly object Gate = new();
        private static Order _pending;
        private static bool _stopAsked;
        private static string _last = "{\"state\":\"idle\",\"seq\":0}";
        private static int _seq;

        public static bool HasPending { get { lock (Gate) return _pending != null; } }

        /// <summary>Body: {"mode":"step"|"matchday"|"eve"|"stop"}.</summary>
        public static string Queue(string body)
        {
            string mode = "step"; bool quiet = false;
            try
            {
                using var doc = JsonDocument.Parse(string.IsNullOrWhiteSpace(body) ? "{}" : body);
                if (doc.RootElement.TryGetProperty("mode", out var m) && m.ValueKind == JsonValueKind.String) mode = m.GetString();
                if (doc.RootElement.TryGetProperty("quiet", out var q) && q.ValueKind == JsonValueKind.True) quiet = true;
            }
            catch (Exception) { return "{\"ok\":false,\"error\":\"bad body\"}"; }
            lock (Gate)
            {
                if (mode == "stop") { _stopAsked = true; _pending = null; return "{\"ok\":true,\"state\":\"stopping\"}"; }
                _stopAsked = false;
                _pending = new Order { Mode = mode == "matchday" ? Mode.MatchDay : mode == "eve" ? Mode.Eve : mode == "press" ? Mode.Press : mode == "open" ? Mode.Open : Mode.Step, Quiet = quiet };
                return "{\"ok\":true,\"state\":\"queued\",\"mode\":\"" + Name(_pending.Mode) + "\"}";
            }
        }

        public static Order Take() { lock (Gate) { var p = _pending; _pending = null; return p; } }

        /// <summary>True once after the page asked to stop a run.</summary>
        public static bool TakeStop() { lock (Gate) { var s = _stopAsked; _stopAsked = false; return s; } }

        public static string Name(Mode m) => m == Mode.MatchDay ? "matchday" : m == Mode.Eve ? "eve" : m == Mode.Press ? "press" : m == Mode.Open ? "open" : "step";

        public static string Status { get { lock (Gate) return _last; } }

        // FM's own continue timers (auto-continue), read from FM's continue module when the page asks.
        private static bool _fmAsk;
        private static string _fm = "{\"known\":false}";
        public static string FmTimers { get { lock (Gate) { _fmAsk = true; return _fm; } } }
        public static bool TakeFmAsk() { lock (Gate) { var a = _fmAsk; _fmAsk = false; return a; } }
        /// <summary>FM's own continue, read only: its auto-continue timers, whether it is processing a day now and the
        /// screen its continue button would open (for 야고비's "watching FM" view while FM's own auto-continue runs).</summary>
        public static void SetFmTimers(bool soft, bool forced, bool processing = false, string state = null, string date = null)
        {
            lock (Gate) _fm = "{\"known\":true,\"soft\":" + (soft ? "true" : "false") + ",\"forced\":" + (forced ? "true" : "false")
                + ",\"processing\":" + (processing ? "true" : "false") + ",\"state\":" + Q(state) + ",\"date\":" + Q(date) + ",\"at\":" + DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() + "}";
        }

        public static void Publish(string json) { lock (Gate) _last = json; }

        public static int NextSeq() { lock (Gate) return ++_seq; }

        // ── What counts as "needs the manager" ─────────────────────────────

        // Korean first (jacob plays in Korean), English for the same game in English. Early words on purpose: a
        // "concern" left alone turns into unhappiness, so 우려 / 걱정 stop the run as well as 불만.
        private static readonly (string Word, string Why)[] Words =
        {
            ("불만", "선수 불만"), ("우려", "선수 우려"), ("걱정", "선수 우려"), ("실망", "선수 실망"), ("불행", "선수 불만"),
            ("화가", "선수 불만"), ("화났", "선수 불만"), ("면담", "면담 요청"), ("대화를 원", "대화 요청"), ("이야기하고 싶", "대화 요청"),
            ("약속", "약속"), ("요구", "요구"), ("요청", "요청"), ("출전 시간", "출전 시간"), ("기회를", "출전 시간"),
            ("이적 제안", "이적 제안"), ("제안", "제안"), ("입찰", "이적 제안"), ("계약", "계약"), ("재계약", "계약"),
            ("갱신", "계약"), ("협상", "계약"), ("만족하지", "선수 불만"), ("불안", "선수 우려"), ("이적 요청", "이적 요청"), ("이적을 원", "이적 요청"), ("떠나고 싶", "이적 요청"), ("향수병", "선수 우려"), ("사기", "선수단 분위기"),
            ("부상", "부상"), ("이사회", "이사회"), ("구단주", "이사회"), ("보드", "이사회"), ("기자", "언론"), ("인터뷰", "언론"),
            ("기자회견", "언론"), ("회견", "언론"), ("미디어", "언론"), ("회의", "회의"), ("미팅", "회의"), ("팀 미팅", "팀 미팅"),
            ("선수단 분위기", "선수단 분위기"), ("동요", "선수단 분위기"), ("징계", "징계"), ("사임", "이사회"), ("경질", "이사회"),
            ("unhappy", "선수 불만"), ("concern", "선수 우려"), ("worried", "선수 우려"), ("disappoint", "선수 실망"), ("upset", "선수 불만"),
            ("promise", "약속"), ("playing time", "출전 시간"), ("request", "요청"), ("demand", "요구"), ("wants to talk", "대화 요청"),
            ("offer", "이적 제안"), (" bid", "이적 제안"), ("contract", "계약"), ("injur", "부상"),
            ("board", "이사회"), ("press", "언론"), ("media", "언론"), ("interview", "언론"), ("meeting", "회의"), ("discipline", "징계"),
        };

        // Routine mail that matches a word above but never needs anything (a scout's report "interest", a contract
        // signed elsewhere in the league...). Only the plain, frequent ones; when unsure the run stops.
        private static readonly string[] Routine =
        {
            "스카우트 보고", "경기 보고", "경기 결과", "리그 순위", "월간", "재정 보고", "다음 상대", "경기 미리보기", "훈련 보고",
            // The staff's weekly notes (real game 2026-12-03: these stopped a run 3 times in two days). A reply or a
            // date still stops them; the words below only stop them when they are in the title.
            "경기 준비", "훈련 일정", "훈련 검토", "코치 조언", "스탭 조언", "스태프 조언", "전술 조언", "프리뷰",
            "scout report", "match report", "monthly", "financial", "preview", "match preparation", "training schedule", "training review", "staff advice", "coach advice",
        };

        /// <summary>FM fills the deadline text with "즉시" (immediately) on every plain message; only a date counts.</summary>
        public static bool RealDeadline(string d)
        {
            if (string.IsNullOrWhiteSpace(d)) return false;
            foreach (char c in d) if (char.IsDigit(c)) return true;
            return false;
        }

        /// <summary>Decides whether one new inbox item stops a run, and says why in a few words.</summary>
        public static void Judge(Item it)
        {
            string text = ((it.Title ?? "") + " " + (it.Task ?? "") + " " + (it.Body ?? "") + " " + (it.Tag ?? "")).ToLowerInvariant();
            string head = ((it.Title ?? "") + " " + (it.Task ?? "")).ToLowerInvariant();
            if (it.Respond) { it.Stop = true; it.Why = "답장 필요"; }
            if (RealDeadline(it.Deadline)) { it.Stop = true; it.Why ??= "기한 있음"; }
            bool routine = false;
            foreach (var r in Routine) if (head.Contains(r)) { routine = true; break; }
            foreach (var (word, why) in Words)
                if ((routine ? head : text).Contains(word))
                {
                    // A routine report only stops for the strong words (people, not numbers).
                    if (routine && !(why == "선수 불만" || why == "선수 우려" || why == "부상" || why == "이사회")) continue;
                    it.Stop = true; it.Why ??= why; break;
                }
            if (it.Important && !routine) { it.Stop = true; it.Why ??= "중요"; }
        }

        // ── Status JSON ────────────────────────────────────────────────────

        public static string Json(string state, string mode, string date, string start, string target, int steps, string reason, string fmTask,
            string fmReason, IList<Item> items, IList<string> lines, int seq, string phase = null, long moved = 0, IList<Play> play = null)
        {
            var sb = new StringBuilder("{");
            sb.Append("\"state\":").Append(Q(state)).Append(",\"mode\":").Append(Q(mode)).Append(",\"date\":").Append(Q(date))
              .Append(",\"start\":").Append(Q(start)).Append(",\"target\":").Append(Q(target)).Append(",\"steps\":").Append(steps).Append(",\"reason\":").Append(Q(reason))
              .Append(",\"fmTask\":").Append(Q(fmTask)).Append(",\"fmReason\":").Append(Q(fmReason)).Append(",\"seq\":").Append(seq).Append(",\"phase\":").Append(Q(phase)).Append(",\"moved\":").Append(moved)
              .Append(",\"at\":").Append(DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()).Append(",\"items\":[");
            for (int i = 0; items != null && i < items.Count; i++)
            {
                var it = items[i];
                sb.Append(i > 0 ? "," : "").Append("{\"id\":").Append(Q(it.Id)).Append(",\"title\":").Append(Q(it.Title))
                  .Append(",\"from\":").Append(Q(it.Sender)).Append(",\"body\":").Append(Q(Cut(it.Body, 280))).Append(",\"deadline\":").Append(Q(RealDeadline(it.Deadline) ? it.Deadline : null))
                  .Append(",\"task\":").Append(Q(it.Task)).Append(",\"date\":").Append(Q(it.Date)).Append(",\"important\":").Append(it.Important ? "true" : "false")
                  .Append(",\"respond\":").Append(it.Respond ? "true" : "false").Append(",\"stop\":").Append(it.Stop ? "true" : "false")
                  .Append(",\"why\":").Append(Q(it.Why)).Append(",\"time\":").Append(Q(it.Time)).Append(",\"tag\":").Append(Q(Cut(it.Tag, 24))).Append('}');
            }
            sb.Append("],\"playtime\":[");
            for (int i = 0; play != null && i < play.Count; i++)
            {
                var p = play[i];
                sb.Append(i > 0 ? "," : "").Append("{\"name\":").Append(Q(p.Name)).Append(",\"id\":").Append(Q(p.Id)).Append(",\"lvl\":").Append(Q(p.Level))
                  .Append(",\"text\":").Append(Q(Cut(p.Text, 200))).Append(",\"agreed\":").Append(Q(p.Agreed)).Append(",\"promises\":").Append(Q(p.Promises)).Append('}');
            }
            sb.Append("],\"lines\":[");
            for (int i = 0; lines != null && i < lines.Count; i++) sb.Append(i > 0 ? "," : "").Append(Q(lines[i]));
            return sb.Append("]}").ToString();
        }

        private static string Cut(string s, int n) => s == null ? null : s.Length <= n ? s : s.Substring(0, n) + "…";

        public static string Q(string s)
        {
            if (s == null) return "null";
            var sb = new StringBuilder("\"");
            foreach (char c in s)
            {
                if (c == '"') sb.Append("\\\""); else if (c == '\\') sb.Append("\\\\");
                else if (c == '\n') sb.Append("\\n"); else if (c == '\r') { } else if (c == '\t') sb.Append(' ');
                else if (c < 0x20) sb.Append(' '); else sb.Append(c);
            }
            return sb.Append('"').ToString();
        }
    }
}
