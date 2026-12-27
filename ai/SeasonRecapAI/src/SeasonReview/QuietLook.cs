using System;
using System.Collections.Generic;
using SI.Bindable;
using SI.Core;

namespace SeasonReview
{
    /// <summary>
    /// quiet-look-v1 (PC 12-27: 17,000 KeyNotFoundException objects after a match). FM throws when a value is asked for before it has arrived,
    /// and a big read asks up to 384 times a frame. FM has cheap yes/no questions for the same key; which of them foretells the throw is learned
    /// here from real looks, and it is only trusted while it has never been wrong. One look in 16, and the last one, still asks FM itself.
    /// Main thread only.
    /// </summary>
    internal static class QuietLook
    {
        private const int Need = 60, GiveUp = 4000;
        private static readonly bool[] Dead = new bool[2];
        private static readonly int[] Foretold = new int[2], Agreed = new int[2];
        private static int _use = -1, _looks, _threw, _all, _skipped, _logs;
        private static readonly List<string> Kinds = new();

        private static bool Ask(int which, Bindings b, ref Bindings.Key key)
        {
            try { return which == 0 ? b.IsDataSet(key) : b.Exists(ref key); }
            catch (Exception) { Drop(which); return true; }
        }

        private static void Drop(int which) { Dead[which] = true; if (_use == which) _use = -1; }

        /// <summary>The value, or null while FM has none. "sure" always asks FM.</summary>
        internal static TypedValue Get(Bindings b, ref Bindings.Key key, bool sure)
        {
            bool a0 = true, a1 = true;
            if (_use >= 0)
            {
                bool has = Ask(_use, b, ref key);
                if (!has && !sure) { _skipped++; return null; }
                if (_use == 0) a0 = has; else a1 = has;
            }
            else
            {
                if (!Dead[0]) a0 = Ask(0, b, ref key);
                if (!Dead[1]) a1 = Ask(1, b, ref key);
            }
            _looks++;
            TypedValue value;
            try { value = b.Get(ref key); }
            catch (Exception e)
            {
                _threw++; _all++;
                if (!a0) Foretold[0]++;
                if (!a1) Foretold[1]++;
                if (Kinds.Count < 3) Kind(e);
                if (_use < 0) Choose();
                return null;
            }
            if (value == null) return null;
            if (a0) Agreed[0]++; else Drop(0);
            if (a1) Agreed[1]++; else Drop(1);
            return value;
        }

        private static void Choose()
        {
            int best = -1;
            for (int i = 0; i < 2; i++)
                if (!Dead[i] && Foretold[i] >= Need && Agreed[i] >= Need && Foretold[i] * 2 > _all && (best < 0 || Foretold[i] > Foretold[best])) best = i;
            _use = best;
            if (best < 0 && _all > GiveUp) Dead[0] = Dead[1] = true;   // neither question helps: stop asking them
        }

        private static void Kind(Exception e)
        {
            string s = (e.Message ?? "").Split('\n')[0].Trim();
            s = e.GetType().Name + ": " + (s.Length > 140 ? s.Substring(0, 140) : s);
            if (!Kinds.Contains(s)) Kinds.Add(s);
        }

        /// <summary>One line after a big read, for the PC checks.</summary>
        internal static void Report()
        {
            if (_threw + _skipped < 500) return;
            if (_logs++ < 12)
                Plugin.L.LogInfo($"[look] {_looks} asked, {_threw} not there yet, {_skipped} not asked; by {(_use < 0 ? "none" : _use == 0 ? "data" : "node")} (data {Foretold[0]}/{Agreed[0]}{(Dead[0] ? " wrong" : "")}, node {Foretold[1]}/{Agreed[1]}{(Dead[1] ? " wrong" : "")}); {string.Join(" | ", Kinds)}");
            _looks = _threw = _skipped = 0;
        }
    }
}
