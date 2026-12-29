using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>Who came on for whom, one side of one match, from the lists the match read brings. No UI types.</summary>
    internal sealed class SubSide
    {
        private readonly HashSet<string> _entered = new(), _left = new(), _xi = new();
        private readonly List<(LiveMatch.Man Man, int Read)> _out = new();
        private readonly Dictionary<string, int> _spot = new();   // sub-place-v1: where each man last stood while he was on
        private List<LiveMatch.Man> _list;
        private int _reads, _still;   // match reads so far, and reads since the last man went off or came on
        private readonly List<(LiveMatch.Man Man, int Minute)> _in = new();
        private bool _ready;
        public void Reset() { _entered.Clear(); _left.Clear(); _xi.Clear(); _out.Clear(); _in.Clear(); _spot.Clear(); _list = null; _reads = _still = 0; _ready = false; }
        /// <summary>sub-soon-v1: somebody went off or came on and a read or two more tells who for whom. At most three reads after the last of them.</summary>
        internal bool Waiting => (_out.Count > 0 || _in.Count > 0) && _still < 3;
        /// <param name="clock">The minute on FM's clock now, or below zero. sub-seen-v1 (PC 12-25: ten substitutions, no card): FM never answers
        /// the minute a man came on, so a man who was not there before is new, at the minute he is first seen (or the one the match's own event says).</param>
        public void Read(List<LiveMatch.Man> men, bool home, bool enabled, bool restart, int clock, List<LiveMatch.Inc> events, List<SubBatch> queue)
        {
            if (men == null || men.Count == 0) return;
            if (!enabled) { _out.Clear(); _in.Clear(); }
            bool fresh = !ReferenceEquals(men, _list), moved = false; _list = men; if (fresh) ++_reads;
            // sub-ghost-v1 (FM코리아 12-17 '교체 안 한 선수가 교체로 뜸'): FM's on-pitch list can come back short for a moment
            // (treatment, a half-read), which marks men on the pitch as gone. A man seen back on the pitch is not off: forget
            // him, so he can't be paired with the next real sub. Only when the read has at most 11 men on counting the sent-off
            // (gone marks applied; an unmarked full list has 11 + subs - reds men 'on').
            int onNow = 0;
            foreach (var p in men) if (p != null && (p.red || (!(p.off > 0) && p.gone != true))) ++onNow;
            if (!_ready && onNow < 11) return;   // sub-seen-v1: a short first list would make its missing starters look new later
            if (onNow <= 11)
                foreach (var p in men)
                {
                    if (p == null || p.red || p.off > 0 || p.gone == true || string.IsNullOrWhiteSpace(p.name) || !_left.Remove(p.name)) continue;
                    for (int j = _out.Count - 1; j >= 0; --j) if (_out[j].Man.name == p.name) _out.RemoveAt(j);
                }
            foreach (var p in men)
            {
                if (p == null || string.IsNullOrWhiteSpace(p.name)) continue;
                if (p.red)
                {
                    _left.Add(p.name); _entered.Add(p.name);
                    for (int j = _out.Count - 1; j >= 0; --j) if (_out[j].Man.name == p.name) _out.RemoveAt(j);
                    for (int j = _in.Count - 1; j >= 0; --j) if (_in[j].Man.name == p.name) _in.RemoveAt(j);
                    continue;
                }
                if ((p.off > 0 || p.gone == true) && _left.Add(p.name) && _ready && enabled) { _out.Add((p, _reads)); moved = true; }
                int spot = Spot(p); if (spot != 0 && !_left.Contains(p.name)) _spot[p.name] = spot;
                for (int j = 0; j < _in.Count; ++j) if (_in[j].Man.name == p.name) _in[j] = (p, _in[j].Minute);   // his place can come a read later than he does
                if (!_ready) { if (p.on > 0) _entered.Add(p.name); else _xi.Add(p.name); }
                else if (!_xi.Contains(p.name) && (p.on > 0 || clock >= 0) && _entered.Add(p.name) && enabled && !_left.Contains(p.name))
                { _in.Add((p, p.on > 0 ? p.on.Value : clock)); moved = true; }   // sub-ghost-v1: a starter's stale 'came on' minute is no sub
            }
            _ready = true;
            if (moved) _still = 0; else if (fresh) ++_still;
            // Can these two be one change, and at which minute? told = the match's own event names both.
            bool Fits(LiveMatch.Man a, LiveMatch.Man b, ref int minute, out bool ht, out bool told)
            {
                int said = Told(events, a.name, b.name); told = said >= 0;
                if (said > 0 && !(b.on > 0)) minute = said;
                ht = restart && minute is 45 or 46 && (a.off == null || a.off is 45 or 46);
                if (a.name == b.name) return false;
                if (told) return true;
                if (Told(events, a.name, null) >= 0 || Told(events, b.name, null) >= 0) return false;   // the event names another man
                return ht || !(a.off > 0) || a.off == minute;
            }
            void Take(int j, int k)
            {
                var a = _out[j].Man; var (b, minute) = _in[k];
                Fits(a, b, ref minute, out bool ht, out _);
                if (ht) minute = 46;
                SubBatch batch = null;
                foreach (var q in queue) if (q.Home == home && q.Minute == minute) { batch = q; break; }
                if (batch == null) queue.Add(batch = new SubBatch { Home = home, Minute = minute, Restart = ht });
                batch.Pairs.Add((a, b));
            }
            for (int j = 0; j < _out.Count; ++j)   // sub-seen-v1: the match's own event knows who for whom
                for (int k = 0; k < _in.Count; ++k)
                {
                    int minute = _in[k].Minute;
                    if (!Fits(_out[j].Man, _in[k].Man, ref minute, out _, out bool told) || !told) continue;
                    Take(j, k); _out.RemoveAt(j--); _in.RemoveAt(k); break;
                }
            if (_out.Count == 0 || _in.Count == 0) return;
            // sub-place-v1 (PC 12-26: three changes at once, two pairs crossed): the men and their places can arrive over several reads. Pair when
            // a read brought nobody new, as many went off as came on and every place is known; after three such reads, with what is there.
            bool whole = _out.Count == _in.Count;
            foreach (var x in _in) whole &= Spot(x.Man) != 0 || _in.Count == 1;
            if (_still < (whole ? 1 : 3)) return;
            // The pairs whose places lie nearest to each other, all of them together.
            int n = Math.Min(_out.Count, 8), m = Math.Min(_in.Count, 8);
            var cost = new int[n, m];
            for (int j = 0; j < n; ++j)
                for (int k = 0; k < m; ++k)
                {
                    int minute = _in[k].Minute, off = 0;
                    if (!Fits(_out[j].Man, _in[k].Man, ref minute, out _, out _)) { cost[j, k] = -1; continue; }
                    _spot.TryGetValue(_out[j].Man.name, out off);
                    int far = Away(off, _in[k].Man);
                    // sub-ghost-v1: more men off than on → the newest gone man first (a man off for treatment went earlier), unless the place is the same
                    cost[j, k] = far == 0 ? 0 : far * 8 + (_out.Count > _in.Count ? 1000 * Math.Min(20, _reads - _out[j].Read) : 0);
                }
            int[] now = new int[n], best = new int[n]; int least = int.MaxValue;
            void Try(int j, int used, int sum)
            {
                if (sum >= least) return;
                if (j == n) { least = sum; Array.Copy(now, best, n); return; }
                for (int k = 0; k < m; ++k) if (cost[j, k] >= 0 && (used & 1 << k) == 0) { now[j] = k; Try(j + 1, used | 1 << k, sum + cost[j, k]); }
                now[j] = -1; Try(j + 1, used, sum + 100000);
            }
            Try(0, 0, 0);
            var done = new List<int>();
            for (int j = 0; j < n; ++j) if (best[j] >= 0) { Take(j, best[j]); done.Add(best[j]); }
            for (int j = n - 1; j >= 0; --j) if (best[j] >= 0) _out.RemoveAt(j);
            done.Sort(); for (int k = done.Count - 1; k >= 0; --k) _in.RemoveAt(done[k]);
        }

        /// <summary>FM's place bits of this man in the match (GK, DR, DL, DC … ST, one or more), 0 when it gives none.</summary>
        internal static int Spot(LiveMatch.Man p) => p?.x != null && p.x.TryGetValue("Position", out var v) && v > 0 && v < int.MaxValue ? (int)v & 0x7fff : 0;
        // Same bits as ActualPositions.Decode: the line (0 = goalkeeper … 5 = striker) and the side (-2 left, 2 right).
        private static readonly (int Line, int Side)[] Places = { (0, 0), (1, 0), (1, 2), (1, -2), (1, 0), (2, 2), (2, -2), (2, 0), (3, 2), (3, -2), (3, 0), (4, 2), (4, -2), (4, 0), (5, 0) };
        /// <summary>How far apart the place he left and the place of the man who came on are; 0 = the same.</summary>
        internal static int Away(int left, LiveMatch.Man b)
        {
            int came = Spot(b), extra = 0;
            if (came == 0) { came = Listed(LiveHub.PosByName(b.name)); extra = 1; }   // no place in this match yet: where FM lists him
            if (left == 0 || came == 0) return 12;
            int near = 99;
            for (int i = 0; i < Places.Length; ++i) if ((left & 1 << i) != 0)
                for (int j = 0; j < Places.Length; ++j) if ((came & 1 << j) != 0)
                {
                    var (l, s) = Places[i]; var (l2, s2) = Places[j];
                    near = Math.Min(near, (l == 0) != (l2 == 0) ? 40 : 2 * Math.Abs(l - l2) + Math.Abs(s - s2));
                }
            return near + extra;
        }
        /// <summary>"D/WB (R), DM, M (C)" as place bits.</summary>
        internal static int Listed(string pos)
        {
            int bits = 0; if (string.IsNullOrWhiteSpace(pos)) return 0;
            foreach (var part in pos.ToUpperInvariant().Split(','))
            {
                int at = part.IndexOf('('); string sides = at < 0 ? "C" : part.Substring(at + 1);
                foreach (var word in (at < 0 ? part : part.Substring(0, at)).Split('/'))
                {
                    int right = word.Trim() switch { "D" => 2, "WB" => 5, "M" => 8, "AM" => 11, "GK" => -1, "SW" => -2, "DM" => -7, "ST" or "S" or "F" => -14, _ => 99 };
                    if (right == 99) continue;
                    if (right < 0) { bits |= right == -1 ? 1 : right == -2 ? 2 : 1 << -right; continue; }
                    if (sides.Contains('R')) bits |= 1 << right;
                    if (sides.Contains('L')) bits |= 1 << right + 1;
                    if (sides.Contains('C') && right != 5) bits |= 1 << right + 2;
                }
            }
            return bits;
        }

        /// <summary>The minute of the substitution event with these two men (or, without <paramref name="b"/>, of any substitution of <paramref name="a"/>); -1 = none, 0 = no minute.</summary>
        internal static int Told(List<LiveMatch.Inc> events, string a, string b)
        {
            if (events == null) return -1;
            foreach (var i in events)
            {
                if (i == null || !Is(i, a, b)) continue;
                int m = MinuteIn(i.time); return m > 0 ? m : 0;
            }
            return -1;
        }
        // FM gives event kinds as numbers and only some are known (1 = goal, with the assist as the second name). A man who left and a man who
        // came on, named together in anything but a goal, are a substitution. One name alone counts only when the event says so in words.
        private static bool Is(LiveMatch.Inc i, string a, string b)
        {
            string p = Full(i.p), p2 = Full(i.p2);
            if (b != null) return i.type != "1" && ((p == a && p2 == b) || (p == b && p2 == a));
            return i.type != null && (i.type.IndexOf("Sub", StringComparison.OrdinalIgnoreCase) >= 0 || i.type.Contains("교체")) && (p == a || p2 == a);
        }
        private static string Full(string n) => n == null ? null : LiveHub.FullName(n) ?? n;
        internal static int MinuteIn(string time)
        {
            int n = 0, k = 0; if (time == null) return -1;
            while (k < time.Length && !(time[k] >= '0' && time[k] <= '9')) ++k;
            if (k == time.Length) return -1;
            while (k < time.Length && time[k] >= '0' && time[k] <= '9' && n < 1000) n = n * 10 + (time[k++] - '0');
            return n;
        }
    }

    internal sealed class SubBatch
    {
        public bool Home, Restart;
        public int Minute;
        public readonly List<(LiveMatch.Man Out, LiveMatch.Man In)> Pairs = new(3);
        /// <summary>sub-soon-v1: too long ago to be told as news, in minutes of the match. Added time is counted on from the 45th, 90th … minute, so there is more room.</summary>
        internal bool Late(LiveMatch.Detail d)
        {
            int m = SubSide.MinuteIn(d.time), plus = d.time?.IndexOf('+') ?? -1; if (m < 0 || Minute <= 0) return false;
            if (plus > 0) m += Math.Max(0, SubSide.MinuteIn(d.time.Substring(plus + 1)));
            return m - Minute > (Minute is 45 or 90 or 105 or 120 ? 12 : 4);
        }
        internal readonly DateTime Known = DateTime.UtcNow;
        /// <summary>sub-together-v1: the other changes of this side at the same minute, or one minute apart, go into this one. Five at most.</summary>
        internal void Join(List<SubBatch> queue, LiveMatch.Detail d)
        {
            for (int i = 0; i < queue.Count; ++i)
            {
                var o = queue[i]; if (o == this || o.Home != Home || o.Restart != Restart || Math.Abs(o.Minute - Minute) > 1 || Pairs.Count + o.Pairs.Count > 5 || !o.Due(d)) continue;
                Pairs.AddRange(o.Pairs); queue.RemoveAt(i--);
            }
        }
        public bool Due(LiveMatch.Detail d)
        {
            int at = Math.Min(d.cs ?? int.MaxValue, d.lcs ?? int.MaxValue);
            var incidents = Home ? d.hInc : d.aInc;
            if (at >= 0 && at < int.MaxValue && incidents != null)
                foreach (var i in incidents)
                    if (i != null && int.TryParse(i.slice, out int slice) && slice > at)
                        foreach (var (a, b) in Pairs)
                            if ((i.p == a.name && i.p2 == b.name) || (i.p == b.name && i.p2 == a.name)
                                || ((i.p == a.name || i.p == b.name) && (i.type?.Contains("Sub", StringComparison.OrdinalIgnoreCase) == true || i.type?.Contains("교체") == true))) return false;
            int m = SubSide.MinuteIn(d.time), plus = d.time?.IndexOf('+') ?? -1;
            if (plus > 0) m += Math.Max(0, SubSide.MinuteIn(d.time.Substring(plus + 1)));
            return Restart || m < 0 || m >= Minute;
        }
    }
}
