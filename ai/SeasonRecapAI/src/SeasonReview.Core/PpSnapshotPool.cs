using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace SeasonReview
{
    // Keep backing rows even across a short list or a temporary null entry.
    internal sealed class PpRows<T> where T : class, new()
    {
        private readonly List<T> _rows = new(), _spares = new();
        private readonly Action<T, T> _copy;

        internal PpRows(Action<T, T> copy) => _copy = copy;

        internal List<T> Copy(List<T> source)
        {
            _rows.Clear();
            if (source == null) return null;
            int next = 0;
            foreach (var row in source)
            {
                if (row == null) { _rows.Add(null); continue; }
                if (next == _spares.Count) _spares.Add(new T());
                T dst = _spares[next++];
                _copy(row, dst);
                _rows.Add(dst);
            }
            return _rows;
        }
    }

    // Main-thread leases. A discarded sample can still be shaping in the background.
    // Its slot is quarantined until completion, even after a hide, click or match switch.
    internal sealed class PpPool<T> where T : class
    {
        private readonly (T Data, Task<T> Writer)[] _slots = new (T, Task<T>)[2];
        private int _active = -1, _last = -1;
        private readonly Func<T> _create;
        private readonly Action<T> _reset;

        internal PpPool(Func<T> create, Action<T> reset)
        {
            _create = create;
            _reset = reset;
        }

        internal T Rent(T released)
        {
            if (_active >= 0) return null; // includes multi-frame paint after the worker finished
            // pool-alt-v1: start after the last rented slot so the rows still painted
            // from it are not reset while the next sample shapes.
            for (int n = 0; n < _slots.Length; ++n)
            {
                int i = (_last + 1 + n) % _slots.Length;
                ref var slot = ref _slots[i];
                if (released != null && ReferenceEquals(slot.Data, released)) continue;
                if (slot.Writer != null)
                {
                    if (!slot.Writer.IsCompleted) continue;
                    if (slot.Writer.IsFaulted) _ = slot.Writer.Exception;
                    slot.Writer = null;
                }
                if (slot.Data == null) slot.Data = _create();
                else _reset(slot.Data);
                _active = i;
                _last = i;
                return slot.Data;
            }
            return null;
        }

        internal Task<T> Track(Task<T> writer) => _slots[_active].Writer = writer;
        internal void Release() => _active = -1;
    }

    // P4Summary reads five extras and PpFour.Events reads MatchTime. The full
    // PlayerSnap has already been built from the original, unprojected match data.
    internal sealed class PpExtras
    {
        private static readonly string[] Keys = { "MatchTime", "Clearances", "ShotsBlockedDefending",
            "PossessionWon", "CrossesCompleted", "ChancesCreated" };
        private readonly List<Dictionary<string, double>> _pool = new();
        private int _next;
        internal void Begin() => _next = 0;
        internal Dictionary<string, double> Copy(Dictionary<string, double> source)
        {
            if (source == null) return null;
            if (_next == _pool.Count) _pool.Add(null);
            var result = _pool[_next];
            if (result == null || !ReferenceEquals(result.Comparer, source.Comparer))
                _pool[_next] = result = new Dictionary<string, double>(Keys.Length, source.Comparer);
            else result.Clear();
            ++_next;
            foreach (string key in Keys)
                if (source.TryGetValue(key, out double n)) result[key] = n;
            return result;
        }
    }

    // Compare values, not pooled row/dictionary identities. Include the sign of zero
    // in Xg because "0.00" formatting can distinguish it. No probabilistic hashes.
    internal readonly record struct PpSummaryInputs(string Position, bool Came,
        int Shots, int Target, int XgBits, int Passes, int PassesOk, int Aerial, int AerialOk,
        int? Saves, int? Tackles, int? Interceptions, int? Dribbles, int? KeyPasses,
        double Clearances, double Blocks, double Won, double Crosses, double Chances)
    {
        internal static PpSummaryInputs Read(in LiveMatch.PlayerSnap p, LiveMatch.Man m, string position, bool came)
        {
            static double Extra(LiveMatch.Man man, string key) =>
                man?.x != null && man.x.TryGetValue(key, out double n) ? n : 0;
            return new PpSummaryInputs(position, came, p.Shots, p.OnTarget, BitConverter.SingleToInt32Bits(p.Xg),
                p.Passes, p.PassesOk, p.Aerial, p.AerialOk, m?.saves, m?.tackles, m?.interceptions,
                m?.dribbles, m?.keyPasses, Extra(m, "Clearances"), Extra(m, "ShotsBlockedDefending"),
                Extra(m, "PossessionWon"), Extra(m, "CrossesCompleted"), Extra(m, "ChancesCreated"));
        }
    }
}
