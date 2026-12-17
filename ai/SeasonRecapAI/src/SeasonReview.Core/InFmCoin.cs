using System;
using System.Collections.Generic;
using System.Text.Json;

namespace SeasonReview
{
    internal enum CoinEvKind { Don, BigDon, Hit, Miss, YBet, Ach, BigAch, Join }   // Join: GPT 62 joinfeed (가입·구독자), wired in ReportPanel.InFmCoin

    internal sealed class CoinEv
    {
        public long Id;
        public long GoalReceived;
        public bool GoalPin;
        public int GoalNo = -1, GoalHs = -1, GoalAs = -1;
        public string GoalSide;
        public GoalEffectKey GoalOwner;
        public CoinEvKind Kind;
        public string Who, Line, Quote, Next;
        public int Amount, Minute, Hits, Of, Months;
        public bool Replay;
    }

    internal enum JoinEvKind { Join, Subs }

    // At is the original Unix time in ms. Queue expiry uses monotonic reception time, not wall time.
    internal sealed record JoinEv(long Id, JoinEvKind Kind, string Who, int Months, long At,
        int Delta, int Total, bool Big, int Count)
    {
        public string Quote { get; init; }
        public int Minute { get; init; } = -1;
        public bool Replay { get; init; }
    }

    internal static class InFmCoinStore
    {
        // Keep these two display thresholds in sync with live/mod-infmcoin.js.
        internal const int PopCoins = 1000, PopMonths = 12;
        private static bool _replay;
        private static readonly object Gate = new();
        private static readonly List<(long At, CoinEv Event)> Recent = new(8);
        // joinfeed-v1. Sharing the transport must not evict coins, change balances, or award points.
        private static readonly Queue<(long Received, JoinEv Event)> Joins = new(8);
        private static long _nextSmall;
        private static readonly Queue<string> Diagnostics = new(32);
        private static string _fixture, _scope;
        private static long _highest, _lastLive;
        private static int _logs, _wallet = -1, _delta;
        private static long _walletVersion;
        private static string _skin = "";
        private static volatile bool _enabled, _chip = true, _cards = true, _flash = true;
        internal static bool Enabled => _enabled;
        internal static bool ChipOn => _chip;
        internal static bool CardsOn => _cards;
        internal static bool FlashOn => _flash;
        internal static int Wallet { get { lock (Gate) return _wallet; } }
        internal static int WalletDelta { get { lock (Gate) return _delta; } }
        internal static long WalletVersion { get { lock (Gate) return _walletVersion; } }
        internal static string FlashSkin { get { lock (Gate) return _skin; } }

        private static void Reset()
        {
            Recent.Clear();
            Joins.Clear(); _nextSmall = 0;
            ClearWallet();
            _skin = ""; _scope = null;
        }

        private static void ClearWallet()
        {
            if (_wallet != -1) _walletVersion++;
            _wallet = -1; _delta = 0;
        }

        internal static void Configure(bool on, bool chip, bool cards, bool flash, string fixture, bool replay = false)
        {
            string[] pending = null;
            lock (Gate)
            {
                long now = Environment.TickCount64;
                if (on && !string.IsNullOrEmpty(fixture)) _lastLive = now;
                else if (on && fixture == null && _fixture != null && now - _lastLive < 45000)
                {
                    fixture = _fixture;
                    replay = _replay; // keep the no-wallet gate through the final whistle
                }
                if (fixture == "") fixture = null; // explicit replay, no FT grace
                if (!on || fixture != _fixture) Reset();
                // A goal replay is the same fixture. Preserve display events and retry IDs.
                if (replay != _replay) ClearWallet();
                _replay = replay;
                if (fixture != _fixture) _logs = 0;
                _fixture = fixture;
                _enabled = on; _chip = chip; _cards = cards; _flash = flash;
                if (Diagnostics.Count != 0) { pending = Diagnostics.ToArray(); Diagnostics.Clear(); }
            }
            // Configure is called by ReportPanel on the main thread. The HTTP worker only stores strings.
            if (pending != null)
                foreach (string line in pending)
                    try { LiveHub.Trace?.Invoke(line); } catch (Exception) { }
        }

        private static int Num(JsonElement obj, string key, int fallback) =>
            obj.TryGetProperty(key, out var v) && v.ValueKind == JsonValueKind.Number && v.TryGetInt32(out int n) ? n : fallback;

        private static string Str(JsonElement obj, string key, int max)
        {
            if (!obj.TryGetProperty(key, out var v) || v.ValueKind != JsonValueKind.String) return null;
            string s = v.GetString();
            if (string.IsNullOrWhiteSpace(s) || s.Length > max) return null;
            foreach (char c in s) if (char.IsControl(c)) return null;
            return s;
        }

        private static void Expire(long now)
        {
            while (Joins.Count > 0 && now - Joins.Peek().Received >= 30000) Joins.Dequeue();
            while (Recent.Count > 0 && now - Recent[0].At >= 30000) Recent.RemoveAt(0);
        }

        private static bool ReplayFlag(JsonElement e, bool fallback) =>
            e.TryGetProperty("replay", out var flag) ? flag.ValueKind != JsonValueKind.False : fallback;

        private static JoinEv ParseJoin(JsonElement e, string kind, long id, bool replay)
        {
            long at = 0;
            if (e.TryGetProperty("at", out var stamp) && (stamp.ValueKind != JsonValueKind.Number ||
                !stamp.TryGetInt64(out at) || at < 0 || at > 253402300799999L)) return null;
            if (kind == "subs")
            {
                int delta = Num(e, "delta", 0), total = Num(e, "total", 0);
                if (delta <= 0 || total < delta) return null;
                return new JoinEv(id, JoinEvKind.Subs, null, 0, at, delta, total, delta >= 1000, 1) { Replay = replay };
            }
            int months = Num(e, "months", 0), count = Num(e, "count", 1);
            string who = Str(e, "who", 24);
            if (months <= 0 || count < 1 || who == null || who.Contains('<') || who.Contains('>')) return null;
            int minute = Num(e, "mn", -1);
            if (minute < -1 || minute > 180) return null;
            bool big = months >= PopMonths;
            return new JoinEv(id, JoinEvKind.Join, who, months, at, 0, 0, big, big || months == 1 ? 1 : count)
            {
                Minute = minute, Quote = Str(e, "q", 96), Replay = replay
            };
        }

        // Consume once on the main thread. Do not let a suppressed repeat hide a milestone behind it.
        internal static bool TakeJoin(out JoinEv item)
        {
            item = null;
            lock (Gate)
            {
                if (!_enabled || _fixture == null) return false;
                long now = Environment.TickCount64;
                Expire(now);
                while (Joins.Count != 0)
                {
                    var e = Joins.Dequeue().Event;
                    // A first subscription still bypasses grouping, without becoming a B pop.
                    bool small = !e.Big && e.Months != 1;
                    if (small && now < _nextSmall) continue;
                    if (small) _nextSmall = now + 20000;
                    item = e;
                    return true;
                }
                return false;
            }
        }

        private static void LogLater(string line)
        {
            if (Diagnostics.Count == 32) Diagnostics.Dequeue();
            Diagnostics.Enqueue(line);
        }

        // coin-diag-v1 (PC 8e1: fan chat had donations, no '[coin] ev'): once a minute, what the page sent (gate, events heard,
        // the fan chat's last reason) and whether the fixture matched. Log only; nothing here changes what is shown.
        private static long _feedLogAt; private static int _feedPosts, _feedMiss, _feedEv; private static string _feedDbg;
        private static void FeedDiag(string mid, string dbg, int ev)
        {
            _feedPosts++; _feedEv += ev; if (mid != null && mid != _fixture) _feedMiss++; if (dbg != null) _feedDbg = dbg;
            long now = Environment.TickCount64;
            if (now - _feedLogAt < 60000) return;
            _feedLogAt = now;
            LogLater($"[coin] feed posts {_feedPosts} ev {_feedEv} midMiss {_feedMiss} fixture {(_fixture == null ? "-" : "set")} page '{_feedDbg ?? "-"}'");
            _feedPosts = _feedMiss = _feedEv = 0;
        }

        internal static void Consume(string body) => Consume(body, null);

        internal static void Consume(string body, JsonDocument borrowed)
        {
            if (body == null || body.Length > InFmPushStore.MaxBodyBytes ||   // coin-diag-v1: _enabled is checked under the lock, after the diag count
                body.IndexOf("\"coin\"", StringComparison.Ordinal) < 0) return;
            try
            {
                using var owned = borrowed == null ? JsonDocument.Parse(body) : null;
                var doc = borrowed ?? owned;
                if (doc.RootElement.ValueKind != JsonValueKind.Object || !doc.RootElement.TryGetProperty("coin", out var c) ||
                    c.ValueKind != JsonValueKind.Object) return;
                string mid = Str(c, "mid", 512), scope = Str(c, "scope", 768);
                lock (Gate)
                {
                    FeedDiag(mid, (_enabled ? "" : "store off · ") + Str(c, "dbg", 160), c.TryGetProperty("ev", out var evd) && evd.ValueKind == JsonValueKind.Array ? evd.GetArrayLength() : 0);
                    if (!_enabled || _fixture == null || (mid != null && mid != _fixture)) return;
                    // Switch polling and the page can be several frames apart. A packet's
                    // original display mode travels with each retry, even across a goal replay.
                    bool pageReplay = ReplayFlag(c, _replay);
                    if (pageReplay) ClearWallet();
                    if (c.TryGetProperty("clear", out var clear) && clear.ValueKind == JsonValueKind.True) { Reset(); return; }
                    if (scope != null && scope != _scope) { Reset(); _scope = scope; }
                    if (c.TryGetProperty("opt", out var o) && o.ValueKind == JsonValueKind.Object)
                    {
                        _chip = Num(o, "chip", _chip ? 1 : 0) != 0; _cards = Num(o, "cards", _cards ? 1 : 0) != 0;
                        _flash = Num(o, "flash", _flash ? 1 : 0) != 0;
                    }
                    int w = _replay || pageReplay ? -1 : Num(c, "w", -1);
                    if (w >= 0 && w != _wallet) { _delta = _wallet < 0 ? 0 : w - _wallet; _wallet = w; _walletVersion++; }
                    if (c.TryGetProperty("skin", out _)) _skin = Str(c, "skin", 40) ?? "";
                    if (!c.TryGetProperty("ev", out var arr) || arr.ValueKind != JsonValueKind.Array || arr.GetArrayLength() > 8) return;
                    long now = Environment.TickCount64;
                    Expire(now);
                    foreach (var e in arr.EnumerateArray())
                    {
                        if (e.ValueKind != JsonValueKind.Object || !e.TryGetProperty("id", out var idElem) ||
                            idElem.ValueKind != JsonValueKind.Number || !idElem.TryGetInt64(out long id) || id <= _highest) continue;
                        bool replay = ReplayFlag(e, pageReplay);
                        string k = Str(e, "k", 8);
                        if (k is "join" or "subs")
                        {
                            if (mid != _fixture || scope == null) continue;
                            var join = ParseJoin(e, k, id, replay);
                            if (join == null) continue;
                            _highest = id;
                            if (Joins.Count == 8) Joins.Dequeue();
                            Joins.Enqueue((now, join));
                            continue;
                        }
                        CoinEvKind? kind = k switch { "don" => CoinEvKind.Don, "bigdon" => CoinEvKind.BigDon, "hit" => CoinEvKind.Hit,
                            "miss" => CoinEvKind.Miss, "ybet" => CoinEvKind.YBet, "ach" => CoinEvKind.Ach, "bigach" => CoinEvKind.BigAch, _ => null };
                        int n = Num(e, "n", -1), mn = Num(e, "mn", -2);
                        if (!kind.HasValue || n < 0 || mn < -1 || mn > 180) continue;
                        var ev = new CoinEv { Id = id, Kind = kind.Value, Who = Str(e, "who", 24), Line = Str(e, "line", 96),
                            Quote = Str(e, "q", 96), Amount = n, Minute = mn, Replay = replay, Next = Str(e, "next", 96),
                            Of = Math.Clamp(Num(e, "of", 0), 0, 32) };
                        ev.Hits = Math.Clamp(Num(e, "hits", 0), 0, ev.Of);
                        // Only copy optional scalar metadata. Association and UI
                        // withdrawal happen in the main-thread consumer.
                        ev.GoalReceived = now;
                        ev.GoalNo = Num(e, "goalNo", -1);
                        ev.GoalPin = ev.GoalNo > 0 ||
                            (e.TryGetProperty("goalPin", out var pin) && pin.ValueKind == JsonValueKind.True);
                        if (ev.GoalPin)
                        {
                            ev.GoalHs = Num(e, "hs", -1);
                            ev.GoalAs = Num(e, "as", -1);
                            ev.GoalSide = Str(e, "side", 1);
                        }
                        _highest = id;
                        if (Recent.Count == 8) Recent.RemoveAt(0);
                        Recent.Add((now, ev));
                        if (_logs < 30) { _logs++; LogLater($"[coin] ev k={k} n={n}"); }
                    }
                }
            }
            catch (JsonException) { }
            catch (InvalidOperationException) { } // invalid escaped UTF-16 in received text
        }

        internal static bool TryTake(ref long seenId, List<CoinEv> into)
        {
            if (!_enabled || into == null) return false;
            lock (Gate)
            {
                Expire(Environment.TickCount64);
                int before = into.Count;
                foreach (var entry in Recent)
                    if (entry.Event.Id > seenId) { into.Add(entry.Event); seenId = entry.Event.Id; }
                return into.Count != before;
            }
        }
    }
}
