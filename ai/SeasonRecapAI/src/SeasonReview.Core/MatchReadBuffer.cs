using System.Collections.Generic;

namespace SeasonReview
{
    // Per-reader scratch, lent to one synchronous flags/tick/full-match callback.
    // No FM wrappers. Track each allocation once because FixtureCore can alias a
    // list between sides. Never traverse or clear arbitrary links in Lists.
    internal sealed class MatchReadBuffer
    {
        private readonly GameRecord[] _records = new GameRecord[192];
        private readonly List<GameRecord>[] _lists = new List<GameRecord>[24];
        private int _used, _listsUsed;

        internal GameRecord Record()
        {
            if (_used == _records.Length) return new GameRecord();
            return _records[_used++] ??= new GameRecord { BorrowedMatchRow = true };
        }

        internal List<GameRecord> Rows()
        {
            if (_listsUsed == _lists.Length) return new List<GameRecord>();
            return _lists[_listsUsed++] ??= new List<GameRecord>();
        }

        internal void Reset()
        {
            while (_used > 0)
            {
                var row = _records[--_used];
                row.Values.Clear();
                row.Lists.Clear();
                row.ListNotes.Clear();
                if (row.Values.EnsureCapacity(0) > 512 || row.Lists.EnsureCapacity(0) > 64 ||
                    row.ListNotes.EnsureCapacity(0) > 64) _records[_used] = null;
            }
            while (_listsUsed > 0)
            {
                var rows = _lists[--_listsUsed];
                rows.Clear();
                if (rows.Capacity > 64) _lists[_listsUsed] = null;
            }
        }
    }
}
