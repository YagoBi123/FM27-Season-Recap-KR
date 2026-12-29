using System;

namespace SeasonReview
{
    // One instance per released goal. Rows are an edge and the FM popup is brief.
    // Retain both even when the two overlay polls are out of phase.
    internal sealed class GoalNameDecision
    {
        internal string Who { get; private set; }
        internal bool OwnGoal { get; private set; }
        // own-name-v1 (jacob 12-28 23:10 KST: no card and no film after their own goal): the opponent who put it into his own net. Apart from Who,
        // so that he can never become our scorer.
        internal string OwnBy { get; private set; }
        internal bool Official { get; private set; }
        private string _popup, _rows, _web, _card, _comment;
        private bool _disputed, _popupOwn;

        // The opponent has no FJ envelope. Unlike our celebration, a goal
        // conceded via an own goal keeps the identity of the actual player.
        internal string Source { get; private set; }
        internal void ObserveOpponent(bool record, bool own, string incident, string popup, bool popupOwn, string rows)
        {
            if (record)
            {
                Official = true;
                OwnGoal = own;
                Who = incident;
                Source = "incident";
            }
            else if (!Official && popup != null)
            {
                OwnGoal = popupOwn;
                Who = popup;
                Source = "fm-popup";
            }
            else if (!Official && Who == null && rows != null)
            {
                Who = rows;
                Source = "rows";
            }
        }

        internal void Observe(bool record, bool own, string incident, string popup,
            string rows, string web, string card, string comment, Func<string, string, bool> same, bool popupOwn = false, string ownBy = null)
        {
            if (record)
            {
                // Fable c35 FIX-1. A same-number record wins even over a saved popup.
                // A blank or ambiguous official player never licenses a different name.
                Official = true;
                OwnGoal = own;
                Who = own ? null : incident;
                OwnBy = own ? ownBy : null;
                return;
            }
            if (Official) return;
            // ng-og-v1: FM's popup named an opponent for our goal → own goal until the record says otherwise.
            if (popupOwn) _popupOwn = true;
            if (_popupOwn) { OwnGoal = true; Who = null; OwnBy = ownBy ?? OwnBy; return; }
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
