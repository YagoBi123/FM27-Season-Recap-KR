using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text.Json;
using System.Threading;

namespace SeasonReview
{
    // /api/infm already carries arrange and rec. During arrangement the page also
    // reports its local choices, the time of its last edit and which requests it saw.
    // No storage here for page preferences. No extra timer or connection.
    internal static partial class ArrangeRows
    {
        private static class Connection { internal static readonly object Gate = new(); }
        private static object Pipe => Connection.Gate;
        private static volatile bool _match;
        private static long _webAt, _hostAt, _change, _focus, _serial, _sentAt;
        private static volatile int _chat = -1;
        private static volatile string _frequency;
        private static List<(long N, string Key, string Json)> _outbox;
        private static string _commands;
        internal static volatile bool Sending;
        // Where things stand, as parts of the screen: ours for the web menu, those of the web for ours.
        private static volatile float[] _web;
        private static volatile string _pieces = "";
        private static volatile int _inChat;
        internal static float[] Web => WebReady ? _web : null;
        internal static bool InChat(string id) => WebReady && (_inChat & (id == "info" ? 1 : id == "pp" ? 2 : 0)) != 0;
        internal static void TellPieces(string at) { if (at != _pieces) { _pieces = at; InFmPushStore.PollAsked = true; } }
        internal static bool Match
        {
            set
            {
                _match = value;
                Interlocked.Exchange(ref _webAt, 0);
                _chat = -1;
                _inChat = 0;
                _web = null;
                _pieces = "";
                _frequency = null;
                Error = "";
            }
        }

        internal static long ChatChange => Interlocked.Read(ref _change);
        internal static long ChatFocus => Interlocked.Read(ref _focus);
        internal static bool WebReady => _frequency != null && Recent(Environment.TickCount64, Interlocked.Read(ref _webAt));
        private static bool Recent(long now, long at) => at != 0 && now - at < 8000;
        internal static bool ChatOff => WebReady && _chat == 0;
        internal static int Frequency => !WebReady ? -1 : _frequency switch
        {
            "goal" => 0, "normal" or "unset" => 1, "often" => 2, "chatty" => 3, _ => -1
        };
        internal static Action SetFrequency(int index)
        {
            string pick = index switch { 0 => "goal", 1 => "normal", 2 => "often", 3 => "chatty", _ => null };
            if (!WebReady || pick == null || index == Frequency) return null;
            string was = _frequency;
            void Choose(string value) { lock (Pipe) { _frequency = value; Send("freq", value); } Changed(); }
            Choose(pick);
            return () => Choose(was);
        }
        internal static Action ShowChat()
        {
            if (!ChatOff) return null;
            lock (Pipe) { _chat = 1; Send("chat", "on"); }
            Changed();
            return () => { lock (Pipe) { _chat = 0; UndoChat(); } Changed(); };
        }
        internal static void UndoChat() => Send("chat", "undo");
        internal static void BlurChat() { if (WebReady && _chat >= 0) Send("chat", "blur"); }
        internal static void FocusWeb(string id) { if (id is "board" or "cap" or "scorer") Send("chat", id); }
        internal static void Details() => Send("details");
        internal static void Refresh() { if (WebReady) Send("refresh"); }

        // Numbered requests survive a lost reply and an immediate '다 됐어요'. Replaying
        // a response cannot apply the same undo twice. Never retain an abandoned queue.
        private static void Send(string key, string value = "")
        {
            lock (Pipe)
            {
                long now = Environment.TickCount64;
                Expire(now);
                _sentAt = now;
                long n = _serial = Math.Max(_serial + 1, DateTimeOffset.UtcNow.ToUnixTimeMilliseconds());
                _outbox ??= new();
                // One read of the latest file covers all edits made between two polls.
                if (key == "refresh") _outbox.RemoveAll(one => one.Key == "refresh");
                if (_outbox.Count >= 64) _outbox.RemoveAt(0);
                _outbox.Add((n, key, JsonSerializer.Serialize(new { n, key, value })));
                _commands = null;
                Sending = true;
            }
        }
        private static void Expire(long now)
        {
            if (_outbox == null || now - _sentAt < 30000) return;
            _outbox = null;
            _commands = null;
            Sending = false;
        }

        // ?easy=ack,freq,chat,change,focus,records in the chat (1 경기, 2 선수),x-y-w-h.x-y-w-h in thousandths of the screen, or just ?easy=ack after closing.
        internal static void ReadPoll(string target)
        {
            long now = Environment.TickCount64;
            if (target.Contains("web=", StringComparison.Ordinal)) Interlocked.Exchange(ref _hostAt, now);
            else if (Recent(now, Interlocked.Read(ref _hostAt))) return; // a second browser cannot claim the host's requests
            int pos = target.IndexOf("easy=", StringComparison.Ordinal);
            if (pos < 1 || target[pos - 1] is not ('?' or '&')) return;
            pos += 5;
            int end = target.IndexOf('&', pos);
            int length = (end < 0 ? target.Length : end) - pos;
            if (length is < 1 or > 220) return;
            var fields = target.Substring(pos, length).Replace("%2C", ",", StringComparison.OrdinalIgnoreCase).Split(',');
            if (!long.TryParse(fields[0], NumberStyles.None, CultureInfo.InvariantCulture, out long ack)) return;
            lock (Pipe)
            {
                Expire(now);
                if (_outbox != null && ack >= _outbox[0].N && ack <= _serial)
                {
                    while (_outbox.Count > 0 && ack >= _outbox[0].N) _outbox.RemoveAt(0);
                    if (_outbox.Count == 0) { _outbox = null; Sending = false; }
                    _commands = null;
                }
                if (!InFmCfg.ArrangeUp || fields.Length is not (5 or 7) ||
                    fields[1] is not ("unset" or "off" or "goal" or "normal" or "often" or "chatty") ||
                    fields[2] is not ("-1" or "0" or "1") ||
                    !long.TryParse(fields[3], NumberStyles.None, CultureInfo.InvariantCulture, out long change) ||
                    !long.TryParse(fields[4], NumberStyles.None, CultureInfo.InvariantCulture, out long focus)) return;
                bool changed = !WebReady;
                _web = fields.Length == 7 ? Places(fields[6]) : null;
                Interlocked.Exchange(ref _webAt, now);
                if (!Sending) // avoid painting an older poll over a choice awaiting acknowledgement
                {
                    int chat = fields[2] == "1" ? 1 : fields[2] == "0" ? 0 : -1;
                    changed |= _frequency != fields[1] || _chat != chat;
                    _frequency = fields[1];
                    _chat = chat;
                    int records = chat == 1 && fields.Length == 7 && fields[5] is "1" or "2" or "3" ? fields[5][0] - '0' : 0;
                    changed |= _inChat != records;
                    _inChat = records;
                }
                if (change > _change) { Interlocked.Exchange(ref _change, change); changed = true; }
                if (focus > _focus) { Interlocked.Exchange(ref _focus, focus); changed = true; }
                if (changed) Changed();
            }
        }

        private static float[] Places(string text)
        {
            if (text.Length == 0) return null;
            var all = text.Split('.');
            if (all.Length > 8) return null;
            var to = new float[4 * all.Length];
            for (int i = 0; i < all.Length; i++)
            {
                var part = all[i].Split('-');
                if (part.Length != 4) return null;
                for (int j = 0; j < 4; j++)
                    if (!int.TryParse(part[j], NumberStyles.None, CultureInfo.InvariantCulture, out int n) || n > 1000) return null;
                    else to[4 * i + j] = n / 1000f;
            }
            return to;
        }

        internal static string PollField(long now)
        {
            string stage = !InFmCfg.ArrangeUp ? "" : _match ? "\"arrangeMatch\":true," : "\"arrangeMatch\":false,";
            if (stage != "" && _pieces != "") stage += "\"arrangeAt\":\"" + _pieces + "\",";
            if (Recent(now, Interlocked.Read(ref _hostAt))) stage += "\"easyHost\":true,";
            lock (Pipe)
            {
                Expire(now);
                if (_outbox == null) return stage;
                _commands ??= "\"easy\":[" + string.Join(",", _outbox.ConvertAll(one => one.Json)) + "],";
                return stage + _commands;
            }
        }
    }
}
