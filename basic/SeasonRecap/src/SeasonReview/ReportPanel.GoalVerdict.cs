using System;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private sealed class GoalVerdict
        {
            internal readonly GoalNameDecision Name = new();
            internal long Serial;
            internal bool Logged, Against;
            internal int Hs, As;
            internal bool Home;
            internal string Fixture, Minute, Assist, OfficialMinute, OfficialAssist;
            internal DateTime At, Since, SlowAt;
            internal FjData Candidate, Feed, FixFrom, Fixed; internal string FixAst;
        }

        private GoalVerdict _goalVerdict;
        private static readonly Func<string, string, bool> SameGoalPlayer = SameScorer;

        // Reject ambiguous match-row identities before resolving aliases through the face cache.
        private string GoalPlayer(string raw)
        {
            raw = LiveHub.FullName(raw);
            if (!ScorerNamed(raw)) return null;
            string key = raw.Trim();
            var m = LiveMatch.MatchNow;
            if (m == null || key == m.home || key == m.away) return null;
            var players = m.mineHome ? m.hMen : m.aMen;
            if (players == null) return NativeScorerName(key);
            int space = key.IndexOf(' ');
            bool initial = space == 1 || (space == 2 && key[1] == '.');
            string last = initial ? key.Substring(space + 1) : key;
            string match = null;
            for (int i = 0; i < players.Count; i++)
            {
                var n = players[i]?.name?.Trim();
                if (string.IsNullOrEmpty(n)) continue;
                if (!string.Equals(key, n, StringComparison.OrdinalIgnoreCase) &&
                    !((space < 0 || initial) && (!initial || char.ToUpperInvariant(key[0]) == char.ToUpperInvariant(n[0])) &&
                      string.Equals(LastPersonToken(n), last, StringComparison.OrdinalIgnoreCase))) continue;
                if (match != null) return null;
                match = n;
            }
            return NativeScorerName(match ?? key);
        }

        private void LogTheirGoal(DateTime now, bool skipped = false)
        {
            var v = _goalVerdict;
            if (v == null || !v.Against || v.Serial != GoalEffectSerial || v.Logged) return;
            // Report the first visible named surface, even when the card was
            // closed independently. A provisional band can still gain a name.
            if (!skipped && v.Name.Source == null && _scorerOn && !_scorerBroken && !_goalPresentation.HasCard(v.Serial)) return;
            v.Logged = true;
            long ms = skipped ? -1 : Math.Max(0L, (long)(now - v.At).TotalMilliseconds);
            try { Plugin.L.LogInfo($"[goal-diag theirs] {v.Hs}-{v.As} source={v.Name.Source ?? "pending"} shown_ms={ms} own={v.Name.OwnGoal}"); }
            catch (Exception) { }
        }

        // Never consult our name/face aliases when resolving an opponent.
        // A complete incident name is usable even when the lineup is late.
        private string OpponentPlayer(string raw, LiveMatch.Detail m)
        {
            if (!ScorerNamed(raw) || raw == m.home || raw == m.away) return null;
            string name = raw.Trim(), found = null;
            int best = 0;
            var men = m.mineHome ? m.aMen : m.hMen;
            if (men != null)
                foreach (var p in men)
                {
                    int quality = FjPersonMatch(p?.name, name);
                    if (quality <= 0 || quality < best || !ScorerNamed(p.name)) continue;
                    found = quality == best ? null : p.name.Trim();
                    best = quality;
                }
            return best == 0 ? name : found;
        }

        // Main thread, only during the existing 250 ms polls. The serial covers the
        // fixture and rollback generation. No match object is held across samples.
        private GoalVerdict ResolveGoalVerdict(DateTime now, bool home, int hs, int away,
            (string Scorer, string Assist, string Min, int Count, bool OwnGoal, bool Done)? info,
            string delta, string scorers, GoalCounts counts, bool theirs = false)
        {
            var m = LiveMatch.MatchNow;
            int ordinal = home ? hs : away;
            if (m == null || home != (theirs ? !m.mineHome : m.mineHome) || (theirs && !_goalTheirs) ||
                Whole(m.hs) != hs || Whole(m.@as) != away) return null;
            var v = _goalVerdict;
            if (v == null || v.Serial != GoalEffectSerial || v.Hs != hs || v.As != away || v.Home != home)
            {
                _goalVerdict = v = new GoalVerdict {
                    Serial = GoalEffectSerial, Home = home, Against = theirs, Hs = hs, As = away, At = now,
                    Since = counts.FeedAfter, Minute = counts.Minute, Fixture = m.date + "|" + m.home + "|" + m.away
                };
            }

            bool record = info is { } r && r.Count == ordinal && counts.Current(r.Scorer, r.Min);
            bool own = record && info.Value.OwnGoal;
            if (theirs)
            {
                string native = NativeScorerNow(ordinal, hs, away, theirs: true);
                if (native != null && !_ngOwnGoal) { KnowTheirMan(native, _ngPlayerId); if (_ngHelper != null) KnowTheirMan(_ngHelper, _ngSecond.Id); }
                string player = !record ? null : own ? GoalPlayer(info.Value.Scorer) : OpponentPlayer(info.Value.Scorer, m);
                v.Name.ObserveOpponent(record, own, player, native, _ngOwnGoal,
                    !record && counts.Current(delta, null) ? OpponentPlayer(delta, m) : null);
                if (record)
                {
                    v.OfficialMinute = string.IsNullOrWhiteSpace(info.Value.Min) ? null : info.Value.Min;
                    v.Assist = own ? null : OpponentPlayer(info.Value.Assist, m);
                }
                else if (!v.Name.Official && native != null)
                    v.Assist = _ngOwnGoal ? null : _ngHelper;
                if (string.Equals(v.Assist, v.Name.Who, StringComparison.OrdinalIgnoreCase)) v.Assist = null;
                return v;
            }
            int ours = ordinal;
            string incident = record && !own ? GoalPlayer(info.Value.Scorer) : null;
            string popup = NativeScorerNow(ours, hs, away);
            bool popupOwn = popup != null && NativeOwnGoalNow(ours, hs, away);
            string ownBy = own ? OpponentPlayer(info.Value.Scorer, m) : popupOwn ? popup : null;   // own-name-v1
            if (popupOwn) popup = null;
            string rows = GoalPlayer(delta);
            var next = InFmFjStore.LatestFor(v.Fixture, v.Since);
            if (next != null && (!GoalReaward || next.Review.HasValue) && !ReferenceEquals(next, v.Candidate) &&
                (!next.GoalNo.HasValue || next.GoalNo == ours) &&
                (next.Card?.Score is { } s
                    ? s.Hs == hs && s.As == away && s.Side == (home ? "h" : "a")
                    : next.GoalNo == ours) && ScorerNamed(next.Who))
                v.Candidate = next;

            string web = GoalPlayer(v.Candidate?.Who);
            string card = null, com = null;
            if (!GoalReaward && (now - v.SlowAt).TotalSeconds >= 0.25)
            {
                v.SlowAt = now;
                card = ScorerFromCard(scorers, counts);
                com = ComScorerOurs(v.At);
            }
            GoalSrcLog(v.At, now, "incident", incident);
            GoalSrcLog(v.At, now, "fm-popup", popup);
            GoalSrcLog(v.At, now, "rows", rows);
            GoalSrcLog(v.At, now, "web", web);
            GoalSrcLog(v.At, now, "card-text", card);
            GoalSrcLog(v.At, now, "commentary", com);
            v.Name.Observe(record, own, incident, popup, rows, web, card, com, SameGoalPlayer, popupOwn, ownBy);
            if (record)
            {
                v.OfficialMinute = info.Value.Min;
                v.OfficialAssist = own ? null : info.Value.Assist?.Trim();
            }
            string who = v.Name.Who;
            v.Feed = who != null && web != null && SameScorer(who, web) &&
                GoalPayloadMatches(v.Candidate, who) ? v.Candidate : null;
            if (v.Name.Official && v.Feed != null)
            {
                // Do not let a stale web assist overwrite the official helper or its removal.
                // scorer-whole-v1: only the helper is put right, everything else the page told about this goal stays.
                string ast = v.Feed.Card?.Ast?.Name ?? v.Feed.Ast;
                if (string.IsNullOrWhiteSpace(ast) != string.IsNullOrWhiteSpace(v.OfficialAssist) ||
                    (!string.IsNullOrWhiteSpace(ast) && !SameScorer(ast.Trim(), v.OfficialAssist)))
                {
                    if (!ReferenceEquals(v.FixFrom, v.Feed) || v.FixAst != v.OfficialAssist)
                    { v.FixFrom = v.Feed; v.FixAst = v.OfficialAssist; v.Fixed = FjStoryKit.WithAssist(v.Feed, v.OfficialAssist); }
                    v.Feed = v.Fixed;
                }
            }
            v.Assist = who == null ? null : v.Name.Official ? v.OfficialAssist :
                v.Feed?.Ast?.Trim() ?? (popup != null && SameScorer(popup, who) ? _ngHelper : null);
            return v;
        }

        // A valid outer name cannot authorize somebody else's portrait, totals or rank.
        private bool GoalPayloadMatches(FjData data, string who)
        {
            var w = data.Card?.Who;
            if (w != null)
            {
                string name = string.IsNullOrWhiteSpace(w.First) ? w.Last : w.First + " " + w.Last;
                if (!ScorerNamed(w.Last) || GoalPlayer(name) is not string person || !SameScorer(person, who)) return false;
            }
            string key = w?.FaceKey ?? data.FaceKey;
            return !ScorerNamed(key) || (GoalPlayer(key) is string face && SameScorer(face, who));
        }
    }
}
