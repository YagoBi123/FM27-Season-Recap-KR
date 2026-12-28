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

        /* stat-types-v1b (Fable): off switch pieces.lab.stattypes=false in yagobi-infm.json; an empty division (no club yet) waits 2 min */
        private static DateTime _holdUntil = DateTime.MinValue;
        private static int _chunkCancels, _cancels, _noDiv;
        private static readonly System.Diagnostics.Stopwatch _clock = new System.Diagnostics.Stopwatch();
        private static readonly List<int> _goalTypes = new List<int>(), _assistTypes = new List<int>();
        /* stat-types-v2 (PC m10 kit9: goals=2 assists=5, but the probe cost ~35 s of reads after every load): the found ids are read every time
           (Seed), and the probe only runs when a stats read came back without a plain 득점 or 도움 board (another FM build moved them). */
        public static readonly int[] Seed = { 2, 5 };
        private static bool _needed, _seedNoted;
        /// <summary>After each stats read: the board titles it got. A missing goals or assists board arms the probe (once per session).</summary>
        public static void NoteBoards(IEnumerable<string> titles)
        {
            bool g = false, a = false;
            foreach (var t in titles) { int k = Kind(t); g |= k == 1; a |= k == 2; }
            if (g && a) { if (!_seedNoted && !_done) { _seedNoted = true; Log?.Invoke("[stat-types] 득점/도움 boards came with the read (ids " + string.Join("/", Seed) + "); no probe"); } return; }
            if (!_needed && !_done) { _needed = true; Log?.Invoke("[stat-types] stats read had " + (g ? "" : "no 득점 ") + (a ? "" : "no 도움 ") + "board; probing"); }
        }
        /* stat-probe-off-v1 (#339 camjdk 12-24, 7.0.1 Game Pass 27.0.9: 득점왕 레이스 listed keepers 61/57/41): one stats read came back without
           the 득점/도움 boards, the probe ran and took type 40, which FM also heads '골|득점' but is not the scorers' table (61 = career goals).
           A header cannot tell them apart, so the probe is off unless pieces.lab.stattypes=true; with no board the race shows nothing. */
        public static bool Wants => _needed && !_done && DateTime.UtcNow >= _holdUntil && InFmCfg.GetBool("lab", "stattypes", false);

        public static Spec NextSpec()
        {
            var list = new List<int>();
            while (_next <= Last && list.Count < Chunk) { if (Array.IndexOf(SeasonSpec.LeagueStatTypes, _next) < 0 && Array.IndexOf(Seed, _next) < 0) list.Add(_next); _next++; }
            if (list.Count == 0) { Finish(); return null; }
            _chunk = list.ToArray();
            _clock.Restart();
            var spec = new Spec().Value(SeasonSpec.Division + ".Name");
            foreach (int t in _chunk)
                spec.Object(SeasonSpec.Division, new Spec().Context("Type", t).Context("Stage", 0)
                    .Value("PlayerStats.StatValueHeader", "PlayerStats.StatValueHeaderLong"), Key + t);
            return spec;
        }

        /// v1c (Fable N-1): a stop keeps what the earlier chunks found (the goals/assists types are still added) and logs the list so far.
        public static bool Failed(string why) { if (_done) return false; Log?.Invoke("[stat-types] stopped at type " + (_chunk.Length > 0 ? _chunk[0] : _next) + ": " + why); return Finish(); }

        public static Action<string> Log;
        /// <summary>The game got busy before the chunk came back: ask the same types again next time.</summary>
        /// stat-types-v1b (Fable FIX-1): at most 3 cancels per chunk and 10 in all, then the probe ends ('busy'), so a slow Type can't starve the stats read.
        public static void Cancelled()
        {
            if (_done || _chunk.Length == 0) return;
            if (++_chunkCancels > 3 || ++_cancels > 10) { Failed("busy (" + _cancels + " cancels)"); return; }
            _next = _chunk[0]; _chunk = new int[0];
        }

        /// <summary>Takes one chunk's answer. True when the probe just finished and found a goals or assists board.</summary>
        public static bool Take(GameRecord raw)
        {
            if (_chunk.Length == 0) return false;
            long ms = _clock.ElapsedMilliseconds;
            if (string.IsNullOrWhiteSpace(SeasonDataBuilder.Text(raw.Get(SeasonSpec.Division + ".Name"))))
            {   // no division yet (no club, menu): ask the same chunk again in 2 min, not 'none found'
                _next = _chunk[0]; _chunk = new int[0]; _holdUntil = DateTime.UtcNow.AddMinutes(2);
                if (++_noDiv >= 5) return Failed("no division after 5 tries");   // v1c (Fable N-2)
                return false;
            }
            int found = 0;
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
                found++;
                if (kind == 1) { _goalTypes.Add(t); if (_goals < 0) _goals = t; }
                if (kind == 2) { _assistTypes.Add(t); if (_assists < 0) _assists = t; }
            }
            Log?.Invoke("[stat-types] chunk " + _chunk[0] + "–" + _chunk[_chunk.Length - 1] + " · " + found + "/" + _chunk.Length + " named · " + ms + " ms");
            _chunk = new int[0]; _chunkCancels = 0;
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
            if (_extra.Length > 0) { try { LiveHub.RequestRefresh(); } catch (Exception) { } }   // v1c: also after a stop or a busy cap
            if (!_logged)
            {
                _logged = true;
                string all = _seen.ToString();
                for (int i = 0; i < all.Length; i += 900) Log?.Invoke("[stat-types] " + all.Substring(i, Math.Min(900, all.Length - i)));
                string Also(List<int> l) => l.Count > 1 ? " (also " + string.Join(",", l.Skip(1)) + ", the race uses the first)" : "";
                Log?.Invoke("[stat-types] goals=" + _goals + Also(_goalTypes) + " assists=" + _assists + Also(_assistTypes) + (_extra.Length > 0 ? " → added to the stats read" : " → none found"));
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
                case "득점": case "골": case "골 수": case "골수": case "goals": case "gls": return 1;   // v1b: bare 'g'/'a' dropped (too loose)
                case "도움": case "어시스트": case "어시": case "assists": case "ast": return 2;
                default: return 0;
            }
        }
    }
}
