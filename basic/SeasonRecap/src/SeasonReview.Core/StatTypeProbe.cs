using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace SeasonReview
{
    /// <summary>
    /// stat-types-v1 (PC kit9 c0ddbe61, Birmingham: the 18 fixed league board ids gave 평점/경기/팀득점/… but no plain 득점 or 도움 board,
    /// so the scorer race and the web race starved). Once per FM session, while idle and not in a match, the league stats screen is asked
    /// for its header under every Type 0–200 (20 a read, headers only), the list is logged as '[stat-types]', and the types whose header
    /// is plainly goals or assists are added to the weekly stats read. A read that fails ends the probe (nothing is retried).
    /// </summary>
    internal static class StatTypeProbe
    {
        public const string Key = "StatTypeProbe:";
        private const int Last = 200, Chunk = 20;
        private static int _next;
        private static bool _done, _logged;
        private static readonly StringBuilder _seen = new StringBuilder();
        private static int[] _extra = new int[0];
        private static int[] _chunk = new int[0];

        /// <summary>The types found for 득점/도움 that the fixed list does not have (empty until the probe is done).</summary>
        public static int[] Extra => _extra;
        private static int _goals = -1, _assists = -1;

        public static bool Wants => !_done;

        public static Spec NextSpec()
        {
            var list = new List<int>();
            while (_next <= Last && list.Count < Chunk) { if (Array.IndexOf(SeasonSpec.LeagueStatTypes, _next) < 0) list.Add(_next); _next++; }
            if (list.Count == 0) { Finish(); return null; }
            _chunk = list.ToArray();
            var spec = new Spec().Value(SeasonSpec.Division + ".Name");
            foreach (int t in _chunk)
                spec.Object(SeasonSpec.Division, new Spec().Context("Type", t).Context("Stage", 0)
                    .Value("PlayerStats.StatValueHeader", "PlayerStats.StatValueHeaderLong"), Key + t);
            return spec;
        }

        public static void Failed(string why) { if (_done) return; _done = true; _logged = true; Log?.Invoke("[stat-types] stopped at type " + (_chunk.Length > 0 ? _chunk[0] : _next) + ": " + why); }

        public static Action<string> Log;
        /// <summary>The game got busy before the chunk came back: ask the same types again next time.</summary>
        public static void Cancelled() { if (!_done && _chunk.Length > 0) { _next = _chunk[0]; _chunk = new int[0]; } }

        /// <summary>Takes one chunk's answer. True when the probe just finished and found a goals or assists board.</summary>
        public static bool Take(GameRecord raw)
        {
            foreach (int t in _chunk)
            {
                var holder = raw.Items(Key + t).FirstOrDefault(); if (holder == null) continue;
                string s = SeasonDataBuilder.Text(holder.Get("PlayerStats.StatValueHeader"))?.Trim();
                string l = SeasonDataBuilder.Text(holder.Get("PlayerStats.StatValueHeaderLong"))?.Trim();
                if (string.IsNullOrEmpty(s) && string.IsNullOrEmpty(l)) continue;
                if (_seen.Length > 0) _seen.Append(" · ");
                _seen.Append(t).Append('→').Append(s ?? "").Append('|').Append(l ?? "");
                int kind = Kind(s);
                if (kind == 0 && string.IsNullOrEmpty(s)) kind = Kind(l);
                if (kind == 1 && _goals < 0) _goals = t;
                if (kind == 2 && _assists < 0) _assists = t;
            }
            _chunk = new int[0];
            if (_next <= Last) return false;
            return Finish();
        }

        private static bool Finish()
        {
            if (_done) return false;
            _done = true;
            var extra = new List<int>();
            if (_goals >= 0) extra.Add(_goals);
            if (_assists >= 0) extra.Add(_assists);
            _extra = extra.ToArray();
            if (!_logged)
            {
                _logged = true;
                string all = _seen.ToString();
                for (int i = 0; i < all.Length; i += 900) Log?.Invoke("[stat-types] " + all.Substring(i, Math.Min(900, all.Length - i)));
                Log?.Invoke("[stat-types] goals=" + _goals + " assists=" + _assists + (_extra.Length > 0 ? " → added to the stats read" : " → none found"));
            }
            return _extra.Length > 0;
        }

        /// <summary>1 = goals, 2 = assists, 0 = anything else. Exact words only ('팀득점', '득점/90', 'xG' stay out).</summary>
        internal static int Kind(string header)
        {
            if (string.IsNullOrWhiteSpace(header)) return 0;
            string h = header.Trim().ToLowerInvariant();
            switch (h)
            {
                case "득점": case "골": case "골 수": case "골수": case "goals": case "gls": case "g": return 1;
                case "도움": case "어시스트": case "어시": case "assists": case "ast": case "a": return 2;
                default: return 0;
            }
        }
    }
}
