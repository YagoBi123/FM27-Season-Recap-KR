using System;
using System.Collections.Generic;

namespace SeasonReview
{
    // A side's ordinal, not its scorer/minute, owns a celebration. Generation
    // disambiguates a second 1–0 after the first 1–0 was taken back.
    internal readonly record struct GoalEffectKey(long Session, bool Home, int Hs, int Away, int Generation)
    {
        internal int Ordinal => Home ? Hs : Away;
        internal bool HasGoal => Ordinal > 0;
    }

    // One UI-thread observer, independent of whether either goal surface is on.
    // The raw key also labels effects queued behind the delay. Only the published
    // transition advances Serial, so a hidden goal cannot change the verdict.
    internal sealed class GoalEffects
    {
        internal long Session { get; private set; } = -1;
        internal int Hs { get; private set; } = -1;
        internal int Away { get; private set; } = -1;
        internal GoalEffectKey Last { get; private set; }
        internal bool Repeated { get; private set; }
        internal long Serial { get; private set; }
        internal bool Reaward { get; private set; }
        private int _highH, _highA, _generation, _shownH = -1, _shownA = -1;
        private readonly List<(int H, int A)> _cuts = new();
        internal readonly record struct Receipt(bool Caption, string Who, string Line, string Quote, int Minute, int Amount);
        private readonly List<(Receipt Message, GoalEffectKey Key)> _receipts = new();

        internal bool Observe(long session, int hs, int away, int shownH, int shownA, bool replay, bool quiet)
        {
            if (replay || hs < 0 || away < 0) return false;
            if (Session != session)
            {
                Session = session;
                _highH = Hs = hs;
                _highA = Away = away;
                _shownH = shownH;
                _shownA = shownA;
                _generation = 0;
                _cuts.Clear();
                _receipts.Clear();
                Serial++;
                Reaward = Repeated = false;
                Last = default;
                return false; // opening mid-match establishes a baseline
            }
            bool rollback = hs < Hs || away < Away;
            if (rollback)
            {
                ++_generation;
                _cuts.Add((hs, away));
            }
            if (hs != Hs || away != Away || quiet)
            {
                bool home = hs > Hs;
                bool single = home ? hs == Hs + 1 && away == Away : hs == Hs && away == Away + 1;
                Last = !quiet && single ? new GoalEffectKey(session, home, hs, away, _generation) : default;
                Repeated = Last.HasGoal && Last.Ordinal <= (home ? _highH : _highA);
                Hs = hs;
                Away = away;
                _highH = Math.Max(_highH, hs);
                _highA = Math.Max(_highA, away);
            }
            if (shownH >= 0 && shownA >= 0 && (_shownH != shownH || _shownA != shownA))
            {
                _shownH = shownH;
                _shownA = shownA;
                ++Serial;
                Reaward = Repeated && Last.Hs == shownH && Last.Away == shownA;
            }
            return rollback;
        }

        // Legacy senders may retry a goal pin or donation with a new transport
        // id. Remember the original content, including the unmerged coin text.
        // A second valid goal is independent; only a revoked receipt is blocked.
        internal bool WasRevoked(Receipt message)
        {
            if (_cuts.Count == 0) return false;
            for (int i = _receipts.Count - 1; i >= 0; --i)
                if (_receipts[i].Message == message && Revoked(_receipts[i].Key)) return true;
            return false;
        }

        internal void Remember(Receipt message)
        {
            if (!Last.HasGoal) return;
            for (int i = _receipts.Count - 1; i >= 0 && _receipts[i].Key == Last; --i)
                if (_receipts[i].Message == message) return;
            if (_receipts.Count == 64) _receipts.RemoveAt(0);
            _receipts.Add((message, Last));
        }

        internal static bool Celebration(string text)
        {
            if (string.IsNullOrEmpty(text)) return false;
            // Require an exclamation, not a request for a goal or a player's name.
            return text.StartsWith("득점!", StringComparison.Ordinal) ||
                text.StartsWith("골!", StringComparison.Ordinal) ||
                text.StartsWith("골인!", StringComparison.Ordinal) ||
                text.StartsWith("GOAL!", StringComparison.OrdinalIgnoreCase) ||
                text.Contains("동점골!", StringComparison.Ordinal) ||
                text.Contains("역전골!", StringComparison.Ordinal) ||
                text.Contains("선제골!", StringComparison.Ordinal) ||
                text.Contains("추가골!", StringComparison.Ordinal);
        }

        // Called on each downward edge, before any new queue drains. Keep an
        // earlier goal even when a later goal on either side has been revoked.
        internal bool Revoked(GoalEffectKey key)
        {
            if (!key.HasGoal) return false;
            if (key.Session != Session) return true;
            for (int i = key.Generation; i < _cuts.Count; ++i)
                if (key.Ordinal > (key.Home ? _cuts[i].H : _cuts[i].A)) return true;
            return false;
        }
    }
}
