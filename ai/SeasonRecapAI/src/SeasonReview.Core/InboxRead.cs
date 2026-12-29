using System;
using System.Collections.Generic;
using System.Text;

namespace SeasonReview
{
    /// <summary>
    /// v5.19 받은 편지함: FM's inbox read into Yagobi (read only). The page asks for a fresh read; InboxReader reads the
    /// messages through the game's UI bindings on the main thread and publishes them here as JSON.
    /// </summary>
    internal static class InboxRead
    {
        public sealed class Act { public string Title, Sub; public bool Recommended, Disabled; }

        public sealed class Item
        {
            public string Id, Title, Sender, SenderTeam, Body, Deadline, Task, Time, Age, Tag, Response;
            public bool Read, Important, Respond, Responded;
            /// <summary>In FM's own 업무 list. CanRespond alone only says that an answer is possible (2027-04-26: five of those, one 업무).</summary>
            public bool Must;
            public List<Act> Acts = new();
        }

        private static readonly object Gate = new();
        private static bool _pending, _force;
        private static DateTime _asked = DateTime.MinValue, _done = DateTime.MinValue;
        private static string _last = "{\"state\":\"empty\",\"items\":[]}";

        /// <summary>Queues a read unless one ran in the last few seconds (force skips that).</summary>
        public static void Ask(bool force)
        {
            lock (Gate)
            {
                if (_pending) { _force |= force; return; }
                // ib-live-v1 (PC 12-04: inbox reads every ~20 s during a match, 10x the frame cost): no automatic inbox read
                // while our match is on; a press of 새로고침 on the inbox page (force) still reads.
                if (!force && LiveMatch.LiveNow) return;
                if (!force && (DateTime.UtcNow - _done).TotalSeconds < 6) return;
                _pending = true; _force = force; _asked = DateTime.UtcNow;
            }
        }

        // Coalesce on a new in-game day even if the previous day was just read.
        // This is an automatic read. Never turn it into Open or override a force.
        internal static void AskDay()
        {
            lock (Gate)
            {
                if (_pending || LiveMatch.LiveNow) return;
                _pending = true;
                _asked = DateTime.UtcNow;
            }
        }

        public static bool Take(bool allowAuto = true)
        {
            lock (Gate)
            {
                // Coalesce requests while loading. Recheck a queued GET at kick-off, but keep manual refresh.
                if (!_pending || (!_force && (!allowAuto || LiveMatch.LiveNow))) return false;
                _pending = _force = false;
                return true;
            }
        }

        // "FM에서 처리하기": open one message in FM's own inbox (what clicking it in FM's message list does).
        private static string _openId, _openResult = "{\"state\":\"idle\"}";
        public static string AskOpen(string body)
        {
            string id = null;
            try
            {
                using var doc = System.Text.Json.JsonDocument.Parse(string.IsNullOrWhiteSpace(body) ? "{}" : body);
                if (doc.RootElement.TryGetProperty("id", out var v)) id = v.ValueKind == System.Text.Json.JsonValueKind.String ? v.GetString() : v.ToString();
            }
            catch (Exception) { return "{\"ok\":false,\"error\":\"bad body\"}"; }
            if (string.IsNullOrWhiteSpace(id)) return "{\"ok\":false,\"error\":\"no id\"}";
            lock (Gate) { _openId = id; _openResult = "{\"state\":\"queued\",\"id\":" + Q(id) + "}"; }
            return "{\"ok\":true,\"state\":\"queued\"}";
        }
        public static string TakeOpen() { lock (Gate) { var i = _openId; _openId = null; return i; } }
        public static string OpenStatus { get { lock (Gate) return _openResult; } }
        public static void OpenDone(string id, bool ok, string why) { lock (Gate) _openResult = "{\"state\":" + Q(ok ? "opened" : "failed") + ",\"id\":" + Q(id) + ",\"why\":" + Q(why) + ",\"at\":" + DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() + "}"; }

        public static string Status { get { lock (Gate) return _last; } }

        /// <summary>Another save was opened: the mail of the one before is not shown as its own, and the next read comes at once.</summary>
        public static void Forget() { lock (Gate) { _last = "{\"state\":\"empty\",\"items\":[]}"; _done = DateTime.MinValue; if (!LiveMatch.LiveNow) _pending = true; } }

        public static void Publish(string json) { lock (Gate) { _last = json; _done = DateTime.UtcNow; } }

        public static string Json(string state, string date, string source, IList<Item> items, IList<string> lines, bool tasks = false)
        {
            var sb = new StringBuilder("{");
            sb.Append("\"state\":").Append(Q(state)).Append(",\"date\":").Append(Q(date)).Append(",\"source\":").Append(Q(source))
              .Append(",\"at\":").Append(DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()).Append(",\"tasks\":").Append(tasks ? "true" : "false").Append(",\"items\":[");
            for (int i = 0; items != null && i < items.Count; i++)
            {
                var it = items[i];
                var c = new ContinueWrite.Item { Title = it.Title, Task = it.Task, Body = it.Body, Deadline = it.Deadline, Important = it.Important, Respond = it.Respond && !it.Responded };
                ContinueWrite.Judge(c);
                sb.Append(i > 0 ? "," : "").Append("{\"id\":").Append(Q(it.Id)).Append(",\"title\":").Append(Q(it.Title))
                  .Append(",\"from\":").Append(Q(it.Sender)).Append(",\"fromTeam\":").Append(Q(it.SenderTeam)).Append(",\"body\":").Append(Q(Cut(it.Body, 4000)))
                  .Append(",\"deadline\":").Append(Q(ContinueWrite.RealDeadline(it.Deadline) ? it.Deadline : null)).Append(",\"task\":").Append(Q(it.Task))
                  .Append(",\"time\":").Append(Q(it.Time)).Append(",\"age\":").Append(Q(it.Age)).Append(",\"tag\":").Append(Q(Cut(it.Tag, 24)))
                  .Append(",\"response\":").Append(Q(Cut(it.Response, 400)))
                  .Append(",\"read\":").Append(it.Read ? "true" : "false").Append(",\"important\":").Append(it.Important ? "true" : "false")
                  .Append(",\"respond\":").Append(it.Respond ? "true" : "false").Append(",\"responded\":").Append(it.Responded ? "true" : "false")
                  .Append(",\"must\":").Append(it.Must ? "true" : "false").Append(",\"stop\":").Append(c.Stop ? "true" : "false").Append(",\"why\":").Append(Q(c.Why)).Append(",\"acts\":[");
                for (int k = 0; k < it.Acts.Count; k++)
                {
                    var a = it.Acts[k];
                    sb.Append(k > 0 ? "," : "").Append("{\"t\":").Append(Q(a.Title)).Append(",\"s\":").Append(Q(a.Sub))
                      .Append(",\"rec\":").Append(a.Recommended ? "true" : "false").Append(",\"off\":").Append(a.Disabled ? "true" : "false").Append('}');
                }
                sb.Append("]}");
            }
            sb.Append("],\"lines\":[");
            for (int i = 0; lines != null && i < lines.Count; i++) sb.Append(i > 0 ? "," : "").Append(Q(lines[i]));
            return sb.Append("]}").ToString();
        }

        private static string Cut(string s, int n) => s == null ? null : s.Length <= n ? s : s.Substring(0, n) + "…";
        private static string Q(string s) => ContinueWrite.Q(s);
    }
}
