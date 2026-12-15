using System;

namespace SeasonReview
{
    // One instance per released goal. Rows are an edge and the FM popup is brief.
    // Retain both even when the two overlay polls are out of phase.
    internal sealed class GoalNameDecision
    {
        internal string Who { get; private set; }
        internal bool OwnGoal { get; private set; }
        internal bool Official { get; private set; }
        private string _popup, _rows, _web, _card, _comment;
        private bool _disputed;

        internal void Observe(bool record, bool own, string incident, string popup,
            string rows, string web, string card, string comment, Func<string, string, bool> same)
        {
            if (record)
            {
                // Fable c35 FIX-1. A same-number record wins even over a saved popup.
                // A blank or ambiguous official player never licenses a different name.
                Official = true;
                OwnGoal = own;
                Who = own ? null : incident;
                return;
            }
            if (Official) return;
            if (popup != null) _popup = popup;
            if (rows != null) _rows = rows;
            if (web != null) _web = web;
            if (card != null) _card = card;
            if (comment != null) _comment = comment;
            string first = _rows ?? _web ?? _card ?? _comment;
            if (first != null && (Differs(first, _web, same) || Differs(first, _card, same) ||
                Differs(first, _comment, same))) _disputed = true;
            Who = _popup ?? (_disputed ? null : first);
        }

        private static bool Differs(string first, string other, Func<string, string, bool> same) =>
            other != null && !ReferenceEquals(first, other) && !same(first, other);
    }
}
